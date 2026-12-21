#!/usr/bin/env python3
"""상상 쇼핑 모바일 웹앱(PWA) 프로토타입 — Playwright(390×844) 전체 인터랙션 검증 + 스크린샷 10장.

실사 사진 65종(p1~p50, ad1~ad4, lux1~lux6, lux_food1~lux_food5 → assets/products/*.jpg) 로드 검증,
배송 지도 트래킹(국내 5단계 · 해외 직배송 항공 궤적), 메종 상상 백화점(VIP 등급·고메 식품관) 포함.

실행:
    python3 work/imaginary-shopping/tests/test_app.py

검증 범위
  1) 직업 선택 온보딩 모달(7종) + 세후 월급 계산 + 상상페이 입금
  2) 상품 피드(17종) + 3~4칸마다 네이티브 AD 카드(AD 배지·정보 아이콘·안내 모달)
  3) ✨ 새 가상 브랜드·신상 생성(조합 규칙) → 피드 추가 + 상품 상세 오퍼 생성
  4) 다나와형 몰별 가격비교표 + 숨은 쿠폰 파밍 + 카드할인 체크박스 조합(실시간 최종가/할인율/절약액)
     + 기본가 최저 몰 → 쿠폰 조합 후 최종 1위 몰 역전
  5) 상상페이 가상 결제(할인 내역 확인 → 잔액 차감 → 월급 소진율 → 주문/영수증 localStorage 저장)
  6) 주문내역 탭 + 가상 배송 상태 자동 진행(결제완료 → 상품준비)
  7) 월급·지갑 탭(세전/4대보험·소득세 공제 명세서, 세후 실수령액, 다음 달 월급 받기, 직업 변경·비과세)
  8) 새로고침 후 localStorage 영속성, 잔액 부족 시 결제 차단, 외부 요청 0·콘솔/페이지 에러 0
"""
import functools
import http.server
import json
import os
import sys
import threading
import time
from datetime import datetime

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
REPORT_PATH = os.path.join(ROOT, 'tests', 'last-report.json')
os.makedirs(SHOTS, exist_ok=True)


def chromium_env():
    """번들 Chromium이 필요한 시스템 라이브러리(있으면)를 LD_LIBRARY_PATH에 자동 추가."""
    env = dict(os.environ)
    dep_root = '/workspace/tmp/chromedeps/root'
    if os.path.isdir(dep_root):
        dirs = []
        for base, _, files in os.walk(dep_root):
            if 'libnspr4.so' in files:
                dirs.append(base)
        if dirs:
            existing = env.get('LD_LIBRARY_PATH', '')
            env['LD_LIBRARY_PATH'] = ':'.join(dirs) + (':' + existing if existing else '')
    return env


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def read_offers(page):
    return page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="offer-row"]')).map(r => ({
        pid: r.dataset.pidTest,
        final: Number(r.dataset.final),
        winner: r.dataset.winner === 'true',
        baseMin: r.dataset.baseMin === 'true',
        selected: r.classList.contains('selected'),
        text: r.innerText.replace(/\\s+/g, ' ').trim()
    }))""")


def read_saved(page):
    return page.evaluate("JSON.parse(localStorage.getItem('imaginary-shopping-v1') || 'null')")


def wait_toasts_clear(page, timeout=7000):
    page.wait_for_function("document.querySelectorAll('#toast-root .toast').length === 0", timeout=timeout)


def layer_closed(page, layer_id):
    page.wait_for_function(f"!document.querySelector('#{layer_id}') || !document.querySelector('#{layer_id}').classList.contains('active')", timeout=3000)


def main():
    results = []
    failures = []

    def check(cond, msg):
        if cond:
            print(f'  ✓ {msg}')
            results.append({'ok': True, 'msg': msg})
        else:
            print(f'  ✗ {msg}')
            results.append({'ok': False, 'msg': msg})
            failures.append(msg)
            raise AssertionError(msg)

    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=ROOT))
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = f'http://127.0.0.1:{port}/index.html'
    print(f'[server] {base_url}')

    console_errors = []
    page_errors = []
    failed_requests = []
    requested_urls = []

    with sync_playwright() as p:
        browser = p.chromium.launch(env=chromium_env())
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        page = ctx.new_page()
        page.on('console', lambda m: console_errors.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: page_errors.append(f'pageerror: {e}'))
        page.on('requestfailed', lambda r: failed_requests.append(f'{r.method} {r.url} :: {r.failure}'))
        page.on('request', lambda r: requested_urls.append(r.url))

        # ---------- 1. 첫 방문: 직업 선택 온보딩 ----------
        print('\n[1] 첫 방문 직업 선택 모달 + 세후 월급 입금')
        page.goto(base_url, wait_until='load')
        page.wait_for_selector('#job-layer.active [data-testid="job-modal"]', timeout=5000)
        check(page.viewport_size == {'width': 390, 'height': 844} or (page.viewport_size['width'] == 390 and page.viewport_size['height'] == 844), '뷰포트 390×844 확인')
        check(page.locator('[data-testid="job-option"]').count() == 7, '직업 선택 모달에 7종 직업 표시 (편의점 알바·대기업 신입·스타트업 개발자·공무원 7급·전문의·백수(월 용돈)·프리랜서 디자이너)')
        option_texts = page.locator('[data-testid="job-option"]').all_inner_texts()
        for name in ['편의점 알바', '대기업 신입', '스타트업 개발자', '공무원 7급', '전문의', '백수(월 용돈)', '프리랜서 디자이너']:
            check(any(name in t for t in option_texts), f'직업 옵션 포함: {name}')
        page.click('[data-job-id="newbie"]')
        page.wait_for_timeout(150)
        confirm_txt = page.inner_text('[data-testid="confirm-job-btn"]')
        check('이 직업으로 시작하기' in confirm_txt and '3,117,200원' in confirm_txt, f'온보딩 CTA에 세후 월급 반영: {confirm_txt}')
        page.click('[data-testid="confirm-job-btn"]')
        layer_closed(page, 'job-layer')
        page.wait_for_timeout(500)
        check(page.inner_text('[data-testid="header-balance"]') == '3,117,200원', '세전 3,800,000원 → 세후 3,117,200원 상상페이 입금')
        check(page.inner_text('[data-testid="disclaimer"]') == '본 앱의 모든 쇼핑몰·브랜드·결제는 가상 시뮬레이션입니다.', '하단 가상 시뮬레이션 고지 문구 표시')
        check(page.locator('[data-testid="platform-chip"]').count() == 5, '멀티 가상 쇼핑 플랫폼 5곳(쿠빵·초록장터·12번지·옷신사·알리바나) 칩 표시')
        check(page.locator('.platform-chip .plogo').count() == 6, '플랫폼별 자체 SVG 로고 심볼 6개(오픈마켓 5 + 메종 상상 백화점) 렌더링')
        check(page.locator('[data-testid="platform-chip-dept"]').count() == 1 and '메종 상상' in page.inner_text('[data-testid="platform-chip-dept"]'), '6번째 특수 플랫폼 🏛️ 메종 상상 백화점 탭 표시')

        # ---------- 2. 상품 피드 + 네이티브 AD ----------
        print('\n[2] 상품 피드 50종 + 네이티브 AD 카드')
        page.wait_for_timeout(300)
        product_cards = page.locator('[data-testid="product-card"]')
        ad_cards = page.locator('[data-testid="ad-card"]')
        check(product_cards.count() == 50, '기본 가상 브랜드 상품 50종 렌더링 (p1~p50)')
        check(ad_cards.count() == 4, '네이티브 광고 카드 4개 삽입 (ad1~ad4)')
        check(page.locator('[data-testid="ad-badge"]').count() == 4 and all(t.strip() == 'AD' for t in page.locator('[data-testid="ad-badge"]').all_inner_texts()), '모든 광고 카드 좌상단에 AD 배지 표시')
        check(page.locator('[data-testid="ad-info-btn"]').count() == 4, '모든 광고 카드에 정보 아이콘(ⓘ) 표시')
        seq = page.evaluate("Array.from(document.querySelectorAll('.product-grid > *')).map(n => n.dataset.testid === 'ad-card' ? 'AD' : 'P')")
        ad_idx = [i for i, x in enumerate(seq) if x == 'AD']
        check(ad_idx[0] == 3, f'첫 광고는 상품 3칸 뒤에 배치: {seq[:6]}')
        check(all(ad_idx[i] - ad_idx[i - 1] - 1 == 4 for i in range(1, len(ad_idx))), f'이후 광고는 4칸마다 배치: positions={ad_idx}')
        check(len(ad_idx) == 4, f'광고 카드는 4종(ad1~ad4)만 삽입: {len(ad_idx)}개')
        check(sum(1 for x in seq if x == 'P') == 50, '피드 상품 카드 수(50)와 시퀀스 일치')
        ad_struct = page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="ad-card"]')).map(c => ({
            cls: c.classList.contains('product-card'),
            img: !!c.querySelector('.card-media img'),
            title: !!c.querySelector('.card-title'),
            price: !!c.querySelector('.card-price-row .price'),
            badge: (c.querySelector('.card-badge') || {}).textContent || ''
        }))""")
        check(all(a['cls'] and a['img'] and a['title'] and a['price'] and '광고' in a['badge'] for a in ad_struct), 'AD 카드가 일반 상품 카드와 동일한 구조(이미지·제목·가격·배지) 사용')
        # 주간 카탈로그 메타데이터 UI
        meta_txt = page.inner_text('[data-testid="catalog-meta"]')
        check('2026년 12월 4주차 카탈로그' in meta_txt and '50종 실사 카탈로그 · 매주 10%(5종) 신상 교체' in meta_txt and '2026-12-21 업데이트' in meta_txt, f'주간 카탈로그 메타 표시: {meta_txt!r}')
        meta_overflow = page.evaluate("() => { const w = document.querySelector('[data-testid=\"catalog-meta\"] .catalog-week'); const n = document.querySelector('[data-testid=\"catalog-meta\"] .catalog-note'); return Math.max(w.scrollWidth - w.clientWidth, n.scrollWidth - n.clientWidth); }")
        check(meta_overflow <= 1, f'카탈로그 주차·50종 문구가 잘리지 않고 표시됨 (overflow={meta_overflow}px)')
        check(page.locator('[data-testid="catalog-meta"]').count() == 1, '홈 피드 상단에 카탈로그 주차 배너 1개 표시')

        # 54개 상품·광고 실사 사진 로드 검증 (loading=lazy 트리거를 위해 피드 전체를 스크롤)
        page.evaluate("""async () => {
            const m = document.getElementById('main');
            const step = Math.max(200, Math.floor(m.clientHeight * 0.7));
            for (let y = 0; y <= m.scrollHeight; y += step) {
                m.scrollTop = y;
                await new Promise(r => setTimeout(r, 130));
            }
            m.scrollTop = 0;
        }""")
        page.wait_for_function("[...document.querySelectorAll('.product-grid .card-media img')].every(i => i.complete && i.naturalWidth > 0)", timeout=20000)
        img_stats = page.evaluate("""() => Array.from(document.querySelectorAll('.product-grid .card-media img')).map(i => {
            const card = i.closest('.product-card');
            return { id: card.dataset.id, complete: i.complete, nw: i.naturalWidth, nh: i.naturalHeight,
                     src: i.getAttribute('src'), fit: getComputedStyle(i).objectFit };
        })""")
        check(len(img_stats) == 54, f'피드 상품 50 + 광고 4 = 이미지 54개 (실제 {len(img_stats)}개)')
        check(all(s['complete'] and s['nw'] > 0 for s in img_stats), f'54개 이미지 모두 complete && naturalWidth > 0 (min naturalWidth={min(s["nw"] for s in img_stats)}, size={img_stats[0]["nw"]}x{img_stats[0]["nh"]})')
        expected_img_ids = [f'p{i}' for i in range(1, 51)] + [f'ad{i}' for i in range(1, 5)]
        check(sorted(s['id'] for s in img_stats) == sorted(expected_img_ids), 'p1~p50 + ad1~ad4 이미지 54종이 모두 피드에 포함')
        check(all(s['src'] == f'assets/products/{s["id"]}.jpg' for s in img_stats), '모든 카드 이미지가 assets/products/{id}.jpg 실사 사진 경로를 사용')
        check(all(s['nw'] == 720 and s['nh'] == 720 for s in img_stats), '모든 실사 사진이 720×720 정사각형 해상도')
        check(all(s['fit'] == 'cover' for s in img_stats), '카드 썸네일 이미지 모두 object-fit: cover')
        all_img_srcs = page.evaluate("Array.from(document.querySelectorAll('img')).map(i => i.getAttribute('src') || '')")
        bad_imgs = sum(1 for s in all_img_srcs if not (s.startswith('assets/products/') and s.endswith('.jpg')) or s.startswith('data:image/svg'))
        check(bad_imgs == 0 and len(all_img_srcs) == 54, f'모든 <img> {len(all_img_srcs)}개가 assets/products/*.jpg 실사 사진 (SVG data URI 0건, 외부 이미지 URL 0건): bad={bad_imgs}')

        # 피드 카탈로그 스크린샷 (실사 사진 카드 + AD 카드)
        wait_toasts_clear(page)
        page.evaluate("""() => {
            const m = document.getElementById('main');
            const cards = Array.from(document.querySelectorAll('.product-grid > *'));
            const mRect = m.getBoundingClientRect();
            const firstTopLocal = cards[0].getBoundingClientRect().top - mRect.top + m.scrollTop;
            m.scrollTop = Math.max(0, firstTopLocal - 6);
        }""")
        page.wait_for_timeout(350)
        shot_feed_catalog = os.path.join(SHOTS, '10-feed-catalog.png')
        page.screenshot(path=shot_feed_catalog)
        page.evaluate("document.getElementById('main').scrollTop = 0")
        page.wait_for_timeout(200)

        # 광고 정보 모달
        page.locator('[data-testid="ad-card"]').first.locator('[data-testid="ad-info-btn"]').click()
        page.wait_for_selector('#ad-layer.active [data-testid="ad-info-modal"]')
        ad_modal_txt = page.inner_text('[data-testid="ad-info-modal"]')
        check('네이티브 광고 안내' in ad_modal_txt and '표시광고법' in ad_modal_txt and 'AdMob' in ad_modal_txt, 'AD 정보 아이콘 → 표시광고법·AdMob 준수 안내 모달')
        page.click('[data-testid="ad-info-close"]')
        layer_closed(page, 'ad-layer')
        page.wait_for_timeout(450)

        # ---------- 3. 새 가상 브랜드·신상 생성 ----------
        print('\n[3] ✨ 새 가상 브랜드·신상 생성')
        wait_toasts_clear(page)
        page.click('[data-testid="generate-btn"]')
        page.wait_for_timeout(450)
        check(product_cards.count() == 51, '생성 클릭 시 가상 상품 50 → 51종으로 즉시 증가')
        check(page.inner_text('[data-testid="feed-count"]').startswith('51개 상품'), '피드 카운터 51개 상품으로 갱신')
        toast_texts = page.locator('#toast-root .toast').all_inner_texts()
        check(any('새 가상 브랜드' in t and '탄생' in t for t in toast_texts), f'토스트: {toast_texts[-1] if toast_texts else ""}')
        first_card = page.locator('[data-testid="product-card"]').first
        generated_id = first_card.get_attribute('data-id')
        generated_title = first_card.locator('.card-title').inner_text()
        check(generated_id.startswith('gen-'), f'새 상품이 피드 최상단에 추가됨 (id={generated_id})')
        check(first_card.locator('.card-badge').inner_text() == 'NEW' and '방금 생성' in first_card.inner_text(), '새 상품 카드 NEW + 방금 생성 배지 표시')
        # 생성 상품 카드 이미지가 SVG가 아닌 실사 .jpg 사진인지 검증
        page.wait_for_function("() => { const i = document.querySelector('[data-testid=\"product-card\"] .card-media img'); return i && i.complete && i.naturalWidth > 0; }", timeout=8000)
        gen_card_img = page.evaluate("""() => { const c = document.querySelector('[data-testid="product-card"]'); const i = c.querySelector('.card-media img'); return {src: i.getAttribute('src'), complete: i.complete, nw: i.naturalWidth}; }""")
        check(gen_card_img['src'].startswith('assets/products/p') and gen_card_img['src'].endswith('.jpg') and not gen_card_img['src'].startswith('data:image/svg'), f'방금 생성 상품 카드 이미지가 실사 .jpg 경로 사용: {gen_card_img["src"]}')
        check(gen_card_img['complete'] and gen_card_img['nw'] > 0, f'방금 생성 상품 카드 이미지 로드 완료 (naturalWidth={gen_card_img["nw"]})')
        saved_gen = read_saved(page)
        check(len(saved_gen['generated']) == 1 and saved_gen['generated'][0]['name'] == generated_title, '생성 상품이 localStorage에 저장됨')
        check(saved_gen['generated'][0].get('photo') == gen_card_img['src'], f'생성 상품 photo 필드가 실사 사진 경로로 저장됨: {saved_gen["generated"][0].get("photo")}')
        check(len(saved_gen['generated'][0]['offers']) == 4, '생성 상품에도 몰별 가격·쿠폰 오퍼 4개 자동 생성')
        # 생성 상품 상세 열기
        first_card.click()
        page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]')
        page.wait_for_timeout(350)
        check(page.inner_text('.detail-title') == generated_title, '생성 상품 상세 진입')
        check(page.locator('[data-testid="offer-row"]').count() == 4, '생성 상품 가격비교표 4개 몰 표시')
        page.wait_for_function("() => { const i = document.querySelector('.detail-hero img'); return i && i.complete && i.naturalWidth > 0; }", timeout=8000)
        gen_hero = page.get_attribute('.detail-hero img', 'src')
        check(gen_hero == gen_card_img['src'] and gen_hero.endswith('.jpg') and not gen_hero.startswith('data:image/svg'), f'생성 상품 상세 히어로도 같은 실사 .jpg 사진 사용: {gen_hero}')
        page.click('.detail-header [data-action="close-detail"]')
        layer_closed(page, 'detail-layer')
        page.wait_for_timeout(500)

        # 생성 상품(방금 생성)을 포함한 피드 전체 <img> 재검증 — 51개 상품 + 광고 4개 = 55개
        page.evaluate("""async () => {
            const m = document.getElementById('main');
            const step = Math.max(200, Math.floor(m.clientHeight * 0.7));
            for (let y = 0; y <= m.scrollHeight; y += step) {
                m.scrollTop = y;
                await new Promise(r => setTimeout(r, 120));
            }
            m.scrollTop = 0;
        }""")
        page.wait_for_function("[...document.querySelectorAll('.product-grid .card-media img')].every(i => i.complete && i.naturalWidth > 0)", timeout=20000)
        gen_feed_stats = page.evaluate("""() => Array.from(document.querySelectorAll('.product-grid .card-media img')).map(i => {
            const card = i.closest('.product-card');
            return { id: card.dataset.id, src: i.getAttribute('src'), complete: i.complete, nw: i.naturalWidth };
        })""")
        check(len(gen_feed_stats) == 55, f'생성 상품 포함 피드 이미지 55개(상품 51 + 광고 4) (실제 {len(gen_feed_stats)}개)')
        check(all(s['src'] and s['src'].startswith('assets/products/') and s['src'].endswith('.jpg') and not s['src'].startswith('data:image/svg') for s in gen_feed_stats), '방금 생성 상품을 포함한 피드 모든 <img> src가 .jpg 실사 사진 (SVG data URI 0건)')
        check(all(s['complete'] and s['nw'] > 0 for s in gen_feed_stats), f'방금 생성 상품을 포함한 피드 이미지 55개 모두 naturalWidth > 0 (min={min(s["nw"] for s in gen_feed_stats)})')
        gen_stat = next(s for s in gen_feed_stats if s['id'] == generated_id)
        check(gen_stat['src'] == gen_card_img['src'] and gen_stat['nw'] > 0, f'방금 생성 상품({generated_title}) 이미지 로드 확인: {gen_stat}')
        check(not any((s['src'] or '').startswith('data:image/svg') for s in gen_feed_stats), '피드에 data:image/svg 이미지 0건')

        # ---------- 피드(AD 포함) 스크린샷 ----------
        print('\n[shot 1] 피드(AD 카드 포함)')
        wait_toasts_clear(page)
        page.evaluate("""() => {
            const m = document.getElementById('main');
            const cards = Array.from(document.querySelectorAll('.product-grid > *'));
            const mRect = m.getBoundingClientRect();
            const firstTopLocal = cards[0].getBoundingClientRect().top - mRect.top + m.scrollTop;
            m.scrollTop = Math.max(0, firstTopLocal - 70);
            const adCard = document.querySelector('[data-testid="ad-card"]');
            const adIdx = cards.indexOf(adCard);
            const over = cards[adIdx].getBoundingClientRect().bottom - (mRect.bottom - 3);
            if (over > 0) m.scrollTop += over;
        }""")
        page.wait_for_timeout(350)
        vis = page.evaluate("""() => {
            const m = document.getElementById('main').getBoundingClientRect();
            const cards = Array.from(document.querySelectorAll('.product-grid > *')).slice(0, 4).map(el => {
                const r = el.getBoundingClientRect();
                return {id: el.dataset.id, testid: el.dataset.testid || 'product-card', top: r.top, bottom: r.bottom};
            });
            return {mainTop: m.top, mainBottom: m.bottom, cards};
        }""")
        check(all(c['top'] >= vis['mainTop'] and c['bottom'] <= vis['mainBottom'] for c in vis['cards']), '스크린샷에 첫 줄 2개 상품 + 둘째 줄 AD 카드 전체가 뷰포트 안에 들어옴')
        ad_in_shot = [c for c in vis['cards'] if c['testid'] == 'ad-card']
        check(len(ad_in_shot) == 1, '피드 스크린샷에 AD 카드 포함')
        shot1 = os.path.join(SHOTS, '01-feed-ad.png')
        page.screenshot(path=shot1)

        # ---------- 4. 상품 상세: 가격비교 + 쿠폰 파밍/조합 ----------
        print('\n[4] 다나와형 몰별 가격비교 + 숨은 쿠폰 조합 + 1위 역전')
        page.locator('[data-testid="product-card"][data-id="p1"]').click()
        page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]')
        page.wait_for_timeout(400)
        check(page.inner_text('.detail-title') == '아우라랩스 무선헤드폰', '상품 상세 진입: 아우라랩스 무선헤드폰')
        page.wait_for_function("() => { const i = document.querySelector('.detail-hero img'); return i && i.complete && i.naturalWidth > 0; }", timeout=8000)
        hero = page.evaluate("""() => { const i = document.querySelector('.detail-hero img'); return {src: i.getAttribute('src'), complete: i.complete, nw: i.naturalWidth, fit: getComputedStyle(i).objectFit}; }""")
        check(hero['src'] == 'assets/products/p1.jpg' and hero['complete'] and hero['nw'] > 0, f'상세 모달 히어로 실사 사진 로드: {hero}')
        check(hero['fit'] == 'cover', '상세 모달 히어로 이미지 object-fit: cover')
        wait_toasts_clear(page)
        page.wait_for_timeout(250)
        shot_detail = os.path.join(SHOTS, '09-detail-modal.png')
        page.screenshot(path=shot_detail)
        check(page.locator('[data-testid="offer-row"]').count() == 4, '몰별 가격비교표 4개 몰 표시')
        table_head = page.inner_text('.compare-head').split()
        check(table_head == ['몰', '기본가', '배송비', '실질가'] or all(x in table_head for x in ['몰', '기본가', '배송비', '실질가']), f'가격비교표 컬럼: {table_head}')
        offers = read_offers(page)
        check(offers[0]['pid'] == 'coupbang' and offers[0]['baseMin'] and offers[0]['winner'] and offers[0]['selected'], '초기: 기본가 최저 몰(쿠빵)이 선택 & 최종 1위')
        check(page.inner_text('[data-testid="final-price"]') == '106,820원', '초기 최종 결제금액 106,820원 (판매자 2% 쿠폰 자동 적용)')
        check(page.locator('[data-testid="coupon-item"]').count() == 2 and page.locator('[data-testid="locked-coupon"]').count() == 2, '초기엔 판매자 쿠폰 + 카드 할인 2장 체크 가능, 숨은 쿠폰 2장 잠김')
        check('2장 숨음' in page.inner_text('[data-testid="find-coupon-btn"]'), '🔍 숨은 쿠폰 찾기 버튼에 남은 개수 표시')

        # 기본가가 더 비싼 초록장터 선택
        page.click('[data-testid="offer-row"][data-pid-test="nava"]')
        page.wait_for_timeout(200)
        offers = read_offers(page)
        nava = next(o for o in offers if o['pid'] == 'nava')
        coup = next(o for o in offers if o['pid'] == 'coupbang')
        check(nava['selected'] and nava['final'] == 111200, '초록장터 선택: 몰 기본가 114,500원 → 판매자 3% 쿠폰 실질가 111,200원')
        check(coup['winner'] and coup['baseMin'] and not nava['winner'], '쿠폰 조합 전: 기본가 최저 쿠빵이 여전히 최종 1위')
        check(page.inner_text('[data-testid="final-price"]') == '111,200원', '선택 몰 변경 시 최종 결제금액 실시간 갱신')

        # 숨은 쿠폰 찾기
        page.click('[data-testid="find-coupon-btn"]')
        check('숨은 쿠폰을 뒤지는 중' in page.inner_text('[data-testid="find-coupon-btn"]'), '숨은 쿠폰 탐색 중 스캔 상태 표시')
        page.wait_for_selector('[data-testid="coupon-item"][data-coupon-id="h1"]', timeout=3000)
        page.wait_for_function("document.querySelectorAll('[data-testid=\"coupon-item\"]').length === 4")
        page.wait_for_timeout(250)
        offers = read_offers(page)
        nava = next(o for o in offers if o['pid'] == 'nava')
        coup = next(o for o in offers if o['pid'] == 'coupbang')
        check(page.locator('[data-testid="locked-coupon"]').count() == 0, '잠긴 숨은 쿠폰 2장 모두 해금됨')
        check(page.inner_text('[data-testid="final-price"]') == '93,100원' and nava['final'] == 93100, '숨은 중복 12%(-13,100) + 선착순 5,000원 적용 → 93,100원')
        check(nava['winner'] and not coup['winner'] and coup['baseMin'], '👑 최종 1위 역전: 기본가 최저 쿠빵 → 쿠폰 조합한 초록장터')
        check(page.locator('[data-testid="offer-row"][data-pid-test="nava"] [data-testid="winner-badge"]').count() == 1, '역전된 초록장터 행에 👑 최종 1위 배지 이동')
        coupon_txt = page.inner_text('#coupon-list')
        for tok in ['판매자 3% 쿠폰', '숨은 중복 12% 쿠폰', '숨은 선착순 5,000원 쿠폰', '상상카드 7% 즉시할인', '-3,300원', '-13,100원', '-5,000원']:
            check(tok in coupon_txt, f'쿠폰 목록 표시: {tok}')

        # 가상 카드사 할인 체크
        page.click('[data-testid="coupon-item"][data-coupon-id="card"]')
        page.wait_for_timeout(250)
        offers = read_offers(page)
        nava = next(o for o in offers if o['pid'] == 'nava')
        check(page.inner_text('[data-testid="final-price"]') == '86,590원' and nava['final'] == 86590, '상상카드 7% 즉시할인(-6,510) 체크 → 최종 86,590원')
        check(nava['winner'], '카드 할인까지 겹쳐도 초록장터 최종 1위 유지')
        check('혜택 4개 적용' in page.inner_text('[data-testid="applied-count"]'), '적용 혜택 4개 표시')
        save_txt = page.inner_text('[data-testid="summary-save"]')
        check('46%' in save_txt and '72,410원 절약' in save_txt, f'총 할인율·절약액 강조: {save_txt}')
        check('기본가 대비 추가 27,910원 할인' in page.inner_text('[data-testid="extra-saving"]'), '몰 기본가 대비 추가 할인액 27,910원 표시')

        # 체크박스 토글 실시간 계산 검증
        page.click('[data-testid="coupon-item"][data-coupon-id="h1"]')
        page.wait_for_timeout(150)
        check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '98770', '숨은 중복 쿠폰 체크 해제 → 98,770원으로 실시간 증가')
        page.click('[data-testid="coupon-item"][data-coupon-id="h1"]')
        page.wait_for_timeout(150)
        check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '86590', '숨은 중복 쿠폰 재체크 → 86,590원 복귀')
        page.click('[data-testid="coupon-item"][data-coupon-id="seller"]')
        page.wait_for_timeout(150)
        check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '89660', '판매자 쿠폰 체크 해제 → 89,660원으로 실시간 증가')
        page.click('[data-testid="coupon-item"][data-coupon-id="seller"]')
        page.wait_for_timeout(150)
        check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '86590', '판매자 쿠폰 재체크 → 86,590원 복귀')

        # 역전 토스트 확인 (해금 직후 발생)
        page.wait_for_timeout(500)
        crown_toasts = [t for t in page.locator('#toast-root .toast').all_inner_texts() if '최종 1위 역전' in t]
        check(len(crown_toasts) >= 1, f'역전 토스트 표시: {crown_toasts[0] if crown_toasts else "없음"}')

        # ---------- 스크린샷 2: 가격비교 + 쿠폰 조합 ----------
        print('\n[shot 2] 가격비교 + 쿠폰 조합')
        wait_toasts_clear(page)
        page.evaluate("""() => {
            const sc = document.getElementById('detail-scroll');
            const c = document.querySelector('.compare-card');
            sc.scrollTop += Math.round(c.getBoundingClientRect().top - sc.getBoundingClientRect().top - 6);
        }""")
        page.wait_for_timeout(300)
        geo = page.evaluate("""() => {
            const sc = document.getElementById('detail-scroll').getBoundingClientRect();
            const c = document.querySelector('.compare-card').getBoundingClientRect();
            const m = document.querySelector('.mall-panel').getBoundingClientRect();
            const b = document.getElementById('detail-bottom').getBoundingClientRect();
            const cp = document.getElementById('coupon-list').getBoundingClientRect();
            return {scTop: sc.top, scBottom: sc.bottom, cTop: c.top, mTop: m.top, mBottom: m.bottom, cpBottom: cp.bottom, bTop: b.top};
        }""")
        check(geo['cTop'] >= geo['scTop'] + 1, f'가격비교 카드 상단이 스크롤 뷰포트 안에 보임 (cTop={geo["cTop"]:.0f}, scTop={geo["scTop"]:.0f})')
        check(geo['mBottom'] <= geo['bTop'] + 1 and geo['cpBottom'] <= geo['bTop'] + 1, f'쿠폰 4장 전체가 하단 결제바 위에 보임 (mallBottom={geo["mBottom"]:.0f}, couponBottom={geo["cpBottom"]:.0f}, bottomTop={geo["bTop"]:.0f})')
        shot2 = os.path.join(SHOTS, '02-compare-coupons.png')
        page.screenshot(path=shot2)

        # ---------- 5. 상상페이 결제 ----------
        print('\n[5] 상상페이 가상 결제')
        page.click('[data-testid="checkout-btn"]')
        page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]')
        page.wait_for_timeout(450)
        check(page.inner_text('[data-testid="pay-amount"]') == '86,590원', '상상페이 결제창 금액 86,590원')
        pay_text = page.inner_text('[data-testid="pay-sheet"]')
        expected_pay_tokens = [
            '상상페이', '아우라랩스 무선헤드폰 · 초록장터',
            '몰 기본가 (초록장터)', '114,500원', '0원 (무료배송)',
            '판매자 3% 쿠폰', '-3,300원', '숨은 중복 12% 쿠폰', '-13,100원',
            '숨은 선착순 5,000원 쿠폰', '-5,000원', '상상카드 7% 즉시할인', '-6,510원',
            '총 할인 (4개 혜택)', '-27,910원', '정가 대비 72,410원 절약 · 46% 할인',
            '상상페이 머니', '잔액 3,117,200원 → 결제 후 3,030,610원',
            '이번 달 월급 소진 (결제 후)', '3%', '이번 달 월급 3,117,200원 중 86,590원 사용 예정',
            '86,590원 결제하기'
        ]
        for tok in expected_pay_tokens:
            check(tok in pay_text, f'상상페이 결제창: {tok}')
        wait_toasts_clear(page)
        shot3 = os.path.join(SHOTS, '03-sangssangpay.png')
        page.screenshot(path=shot3)

        # 결제 실행
        page.click('[data-testid="pay-confirm-btn"]')
        page.wait_for_selector('[data-testid="pay-success"]', timeout=4000)
        page.wait_for_timeout(350)
        check(page.inner_text('[data-testid="success-amount"]') == '86,590원', '결제 완료 화면 금액 86,590원')
        success_txt = page.inner_text('[data-testid="pay-success"]')
        check('72,410원 절약' in success_txt and '46% 할인' in success_txt, '결제 완료: 정가 대비 72,410원 절약 · 46% 할인')
        check(page.inner_text('[data-testid="spent-ratio"]') == '3%', '결제 완료: 이번 달 월급 소진 3%')
        check('이번 달 월급 3,117,200원 중 86,590원 사용' in success_txt and '남은 잔액 3,030,610원' in success_txt, '결제 완료: 월급 대비 사용액·남은 잔액 표시')
        check(page.inner_text('[data-testid="header-balance"]') == '3,030,610원', '헤더 잔액 3,117,200 → 3,030,610원 차감')
        saved = read_saved(page)
        check(saved['balance'] == 3030610 and saved['spentThisMonth'] == 86590, 'localStorage 잔액·이번 달 사용액 차감 저장')
        check(len(saved['orders']) == 1, 'localStorage 주문 1건 저장')
        order = saved['orders'][0]
        check(order['id'].startswith('SS-') and order['id'].endswith('-0001'), f'주문번호 생성: {order["id"]}')
        check(order['final'] == 86590 and order['msrp'] == 159000 and order['basePrice'] == 114500 and order['shipping'] == 0, '주문 스냅샷: 정가 159,000 / 기본가 114,500 / 배송비 0 / 최종 86,590')
        check(order['discounts'] == 27910 and len(order['discountLines']) == 4 and order['savings'] == 72410 and order['rate'] == 46, '주문 할인 내역 4줄·절약액 72,410·할인율 46% 저장')
        check(order['platform'] == 'nava' and order['platformName'] == '초록장터' and order['method'] == '상상페이 머니', '결제 몰·수단 저장 (초록장터 · 상상페이 머니)')
        check(order['spentRatio'] == 3 and order['monthlyIncome'] == 3117200, '주문 시 월급 소진율 3% 저장')

        # ---------- 6. 주문내역 + 배송 상태 진행 ----------
        print('\n[6] 주문내역 탭 + 영수증 + 가상 배송 상태')
        page.click('[data-testid="go-orders-btn"]')
        page.wait_for_selector('[data-testid="order-card"]')
        layer_closed(page, 'pay-layer')
        layer_closed(page, 'detail-layer')
        page.wait_for_timeout(450)
        check(page.locator('[data-testid="order-card"]').count() == 1, '주문내역 탭에 주문 1건 표시')
        check('active' in page.locator('[data-testid="nav-orders"]').get_attribute('class'), '주문내역 탭 활성화')
        check(page.inner_text('[data-testid="order-status"]') == '결제완료', '초기 배송 상태: 결제완료')
        stages = page.locator('[data-testid="order-stage"]')
        check(stages.count() == 4 and all(lbl in page.inner_text('.order-stages') for lbl in ['결제완료', '상품준비', '배송중', '도착완료']), '배송 단계 4단계 표시')
        receipt = page.inner_text('[data-testid="receipt"]')
        expected_receipt = [
            '영수증 상세', '정가 대비 72,410원 절약 · 46% 할인', '정가 (소비자가)', '159,000원',
            '초록장터 기본가', '114,500원', '0원 (무료배송)',
            '판매자 3% 쿠폰', '-3,300원', '숨은 중복 12% 쿠폰', '-13,100원', '숨은 선착순 5,000원 쿠폰', '-5,000원',
            '상상카드 7% 즉시할인', '-6,510원', '최종 결제금액', '86,590원', '상상페이 머니', '결제 시 월급 소진율', '3%'
        ]
        for tok in expected_receipt:
            check(tok in receipt, f'영수증 상세: {tok}')
        page.wait_for_function("document.querySelector('[data-testid=\"order-status\"]').textContent.trim() === '상품준비'", timeout=9000)
        check(True, '가상 배송 상태 자동 진행: 결제완료 → 상품준비 (6초 경과)')

        # ---------- 7. 직업·세후 월급 명세서 ----------
        print('\n[7] 월급·지갑 탭: 직업 선택 + 세후 월급 명세서 + 다음 달 월급')
        page.click('[data-testid="nav-wallet"]')
        page.wait_for_selector('[data-testid="wallet-screen"]')
        page.wait_for_timeout(450)
        check(page.inner_text('[data-testid="wallet-balance"]') == '3,030,610원', '지갑 잔액 3,030,610원 표시')
        check(page.inner_text('[data-testid="job-name"]').startswith('대기업 신입'), '현재 직업: 대기업 신입')
        check('3% 소진' in page.inner_text('[data-testid="wallet-card"]'), '이번 달 월급 3% 소진 표시')
        check(page.inner_text('[data-testid="net-salary"]') == '3,117,200원', '세후 실수령액 3,117,200원')
        check(page.inner_text('[data-testid="gross-salary"]') == '3,800,000원', '급여명세서 기본급(세전) 3,800,000원')
        check(page.inner_text('[data-testid="total-deduction"]') == '-682,800원 · 18%', '공제 합계 -682,800원 · 18%')
        payslip_txt = page.inner_text('[data-testid="payslip"]')
        expected_deductions = [
            ('국민연금', '4.5%', '-171,000원'), ('건강보험', '3.545%', '-134,710원'),
            ('장기요양보험', '건강보험료의 12.95%', '-17,440원'), ('고용보험', '0.9%', '-34,200원'),
            ('근로소득세', '간이세액', '-295,870원'), ('지방소득세', '소득세의 10%', '-29,580원')
        ]
        check(page.locator('[data-testid="deduction-item"]').count() == 6, '공제 항목 6개(4대보험·근로소득세·지방소득세) 표시')
        for label, rate, amt in expected_deductions:
            check(label in payslip_txt and rate in payslip_txt and amt in payslip_txt, f'공제 명세: {label} {rate} {amt}')
        check('실수령액 (세후 월급)' in payslip_txt and page.inner_text('.payslip-total').replace('\n', ' ') == '실수령액 (세후 월급) 3,117,200원', '급여명세서 실수령액 3,117,200원')
        check(page.locator('[data-testid="receive-salary-btn"]').inner_text().startswith('💸 다음 달 월급 받기'), '다음 달 월급 받기 버튼 표시')

        # ---------- 스크린샷 4: 직업/세후 월급 명세서 ----------
        print('\n[shot 4] 직업/세후 월급 명세서')
        page.evaluate("document.getElementById('main').scrollTop = 0")
        page.wait_for_timeout(350)
        geo = page.evaluate("""() => {
            const wc = document.querySelector('[data-testid="wallet-card"]').getBoundingClientRect();
            const pt = document.querySelector('.payslip-total').getBoundingClientRect();
            const m = document.getElementById('main').getBoundingClientRect();
            const d = document.querySelector('.disclaimer-bar').getBoundingClientRect();
            return {wcTop: wc.top, ptBottom: pt.bottom, mainTop: m.top, discTop: d.top};
        }""")
        check(geo['wcTop'] >= geo['mainTop'] - 1 and geo['ptBottom'] <= geo['discTop'], f'지갑 카드~명세서 실수령액까지 스크린샷 뷰포트에 포함 (payslipBottom={geo["ptBottom"]:.0f}, disclaimerTop={geo["discTop"]:.0f})')
        shot4 = os.path.join(SHOTS, '04-salary-payslip.png')
        page.screenshot(path=shot4)

        # 다음 달 월급 받기
        page.click('[data-testid="receive-salary-btn"]')
        page.wait_for_timeout(400)
        check(page.inner_text('[data-testid="wallet-balance"]') == '6,147,810원', '다음 달 월급 받기: 잔액 3,030,610 + 3,117,200 = 6,147,810원')
        wallet_txt = page.inner_text('[data-testid="wallet-card"]')
        check('2개월차' in wallet_txt and '0% 소진' in wallet_txt, '월차 2개월차 진행 + 이번 달 사용액 초기화(0% 소진)')
        check(any('2개월차 월급' in t for t in page.locator('#toast-root .toast').all_inner_texts()), '월급 입금 토스트 표시')
        saved = read_saved(page)
        check(saved['month'] == 2 and saved['balance'] == 6147810 and saved['spentThisMonth'] == 0, 'localStorage 월차·잔액·사용액 갱신')
        page.wait_for_timeout(900)

        # 직업 변경: 전문의 / 백수(월 용돈)
        page.click('[data-testid="change-job-btn"]')
        page.wait_for_selector('#job-layer.active [data-testid="job-modal"]')
        check(page.locator('[data-testid="job-option"]').count() == 7, '직업 변경 모달 7종 표시')
        page.click('[data-job-id="doctor"]')
        page.wait_for_timeout(150)
        check('전문의' in page.inner_text('[data-testid="confirm-job-btn"]') and '8,639,380원' in page.inner_text('[data-testid="confirm-job-btn"]'), '직업 변경 CTA: 전문의 세후 8,639,380원')
        page.click('[data-testid="confirm-job-btn"]')
        layer_closed(page, 'job-layer')
        page.wait_for_timeout(500)
        check(page.inner_text('[data-testid="job-name"]').startswith('전문의'), '직업 변경 완료: 전문의')
        check(page.inner_text('[data-testid="gross-salary"]') == '12,800,000원' and page.inner_text('[data-testid="net-salary"]') == '8,639,380원', '전문의 세전 12,800,000원 → 세후 8,639,380원')
        check(page.inner_text('[data-testid="total-deduction"]') == '-4,160,620원 · 32.5%', '전문의 공제 합계 -4,160,620원 · 32.5%')
        page.wait_for_timeout(900)
        page.click('[data-testid="change-job-btn"]')
        page.wait_for_selector('#job-layer.active [data-testid="job-modal"]')
        page.click('[data-job-id="student"]')
        page.wait_for_timeout(150)
        page.click('[data-testid="confirm-job-btn"]')
        layer_closed(page, 'job-layer')
        page.wait_for_timeout(500)
        check(page.inner_text('[data-testid="job-name"]').startswith('백수(월 용돈)'), '비과세 직업 변경: 백수(월 용돈)')
        check(page.inner_text('[data-testid="gross-salary"]') == '500,000원' and page.inner_text('[data-testid="net-salary"]') == '500,000원', '백수(월 용돈) 세전 500,000원 = 세후 500,000원')
        check('비과세' in page.inner_text('[data-testid="payslip"]') and page.locator('[data-testid="deduction-item"]').count() == 0, '비과세 직업은 공제 0원 안내')

        # 원래 대기업 신입으로 복귀 (영속성 확인용 정리)
        page.wait_for_timeout(900)
        page.click('[data-testid="change-job-btn"]')
        page.wait_for_selector('#job-layer.active [data-testid="job-modal"]')
        page.click('[data-job-id="newbie"]')
        page.wait_for_timeout(150)
        page.click('[data-testid="confirm-job-btn"]')
        layer_closed(page, 'job-layer')
        page.wait_for_timeout(500)
        check(page.inner_text('[data-testid="job-name"]').startswith('대기업 신입'), '직업을 다시 대기업 신입으로 복귀')
        page.wait_for_timeout(900)

        # ---------- 8. 필터 + 새로고침 영속성 ----------
        print('\n[8] 카테고리·플랫폼 필터 + 새로고침 영속성')
        page.click('[data-testid="nav-shop"]')
        page.wait_for_selector('[data-testid="product-grid"]')
        page.wait_for_timeout(400)
        page.click('[data-testid="cat-chip"][data-cat="테크"]')
        page.wait_for_timeout(300)
        tech_cats = page.locator('[data-testid="product-card"] .cat-mini').all_inner_texts()
        check(len(tech_cats) >= 4 and all(c == '테크' for c in tech_cats), f'카테고리 필터(테크): {len(tech_cats)}개 모두 테크 상품')
        page.click('[data-testid="cat-chip"][data-cat="전체"]')
        page.wait_for_timeout(250)
        check(page.locator('[data-testid="product-card"]').count() == 51, '전체 카테고리 복귀 시 51개 상품')
        page.click('[data-testid="platform-chip"][data-pid="12st"]')
        page.wait_for_timeout(300)
        check('12번지 인기 상품' in page.inner_text('.feed-title-row h2'), '플랫폼 필터(12번지): 피드 타이틀 변경')
        p12_count = page.locator('[data-testid="product-card"]').count()
        check(40 <= p12_count <= 42, f'12번지 취급 상품만 필터링: {p12_count}개 (50종 중 anchor≠3 41종 + 생성 상품)')
        check('active' in page.locator('[data-testid="platform-chip"][data-pid="12st"]').get_attribute('class'), '선택한 플랫폼 칩 활성 스타일')
        page.click('[data-testid="platform-chip-all"]')
        page.wait_for_timeout(250)
        check(page.locator('[data-testid="product-card"]').count() == 51, '전체 플랫폼 복귀 시 51개 상품')

        # 새로고침 후 영속성
        wait_toasts_clear(page)
        page.reload(wait_until='load')
        page.wait_for_selector('[data-testid="product-grid"]')
        page.wait_for_timeout(600)
        check(page.locator('#job-layer.active').count() == 0, '새로고침 후 온보딩 모달 재등장 없음')
        check(page.inner_text('[data-testid="header-balance"]') == '6,147,810원', '새로고침 후 잔액 6,147,810원 유지')
        check(page.locator('[data-testid="product-card"]').count() == 51, '새로고침 후 생성 가상 브랜드 포함 51개 상품 유지')
        nav_badge = page.locator('[data-testid="nav-orders"] .nav-badge')
        check(nav_badge.count() == 1 and nav_badge.inner_text() == '1', '주문내역 뱃지 1건 유지')
        page.click('[data-testid="nav-orders"]')
        page.wait_for_selector('[data-testid="order-card"]')
        page.wait_for_timeout(350)
        check(page.locator('[data-testid="order-card"]').count() == 1, '새로고침 후 주문내역 1건 유지')
        check('86,590원' in page.inner_text('[data-testid="receipt-final"]'), '주문 영수증 최종 결제금액 86,590원 유지')
        now_status = page.inner_text('[data-testid="order-status"]')
        check(now_status in ('결제완료', '상품준비', '배송중', '도착완료'), f'새로고침 후 배송 상태 표시 유지: {now_status}')
        page.click('[data-testid="nav-wallet"]')
        page.wait_for_selector('[data-testid="wallet-screen"]')
        check(page.inner_text('[data-testid="job-name"]').startswith('대기업 신입'), '새로고침 후 직업(대기업 신입) 유지')
        saved = read_saved(page)
        check(len(saved['orders']) == 1 and len(saved['generated']) == 1 and saved['month'] == 2, 'localStorage에 주문 1·생성 상품 1·2개월차 저장')

        # ---------- 8-2. 기존 SVG 일러스트 저장 생성 상품·주문 썸네일 자동 마이그레이션 ----------
        print('\n[8-2] 기존 저장 SVG 생성 상품 → 실사 사진 자동 마이그레이션')
        page.evaluate("""() => {
            const s = JSON.parse(localStorage.getItem('imaginary-shopping-v1'));
            const legacyLamp = { id: 'gen-legacy-lamp', brand: '그린하우스', name: '그린하우스 무드등', category: '리빙', msrp: 52000, street: 33000, shape: 'lamp', palette: ['#f59e0b', '#fef3c7'], tagline: '3단계 밝기 · 타이머', tags: ['무료배송', '신제품'], badge: 'NEW', rating: 4.7, reviews: 120, anchor: 4, isGenerated: true, createdAt: 1766000000000 };
            const legacyHp = { id: 'gen-legacy-hp', brand: '네오웍스', name: '네오웍스 무선헤드폰', category: '테크', msrp: 139000, street: 99000, shape: 'headphones', palette: ['#6366f1', '#c7d2fe'], tagline: '공간음향 · 40시간 재생', tags: ['무료배송', '신제품'], badge: 'NEW', rating: 4.6, reviews: 240, anchor: 1, isGenerated: true, createdAt: 1766000000001, photo: 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E' };
            s.generated.push(legacyLamp, legacyHp);
            s.orders[0].img = 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E';
            localStorage.setItem('imaginary-shopping-v1', JSON.stringify(s));
        }""")
        page.reload(wait_until='load')
        page.wait_for_selector('[data-testid="product-grid"]')
        page.wait_for_timeout(600)
        check(page.locator('[data-testid="product-card"]').count() == 53, '마이그레이션: 기존 SVG 생성 상품 2건 포함 피드 53개 상품')
        page.wait_for_function("() => ['gen-legacy-hp', 'gen-legacy-lamp'].every(id => { const c = document.querySelector(`[data-testid=\"product-card\"][data-id=\"${id}\"]`); const i = c && c.querySelector('.card-media img'); return i && i.complete && i.naturalWidth > 0; })", timeout=8000)
        legacy_imgs = page.evaluate("""() => ['gen-legacy-hp', 'gen-legacy-lamp'].map(id => {
            const c = document.querySelector(`[data-testid="product-card"][data-id="${id}"]`);
            const i = c.querySelector('.card-media img');
            return { id, title: c.querySelector('.card-title').textContent, src: i.getAttribute('src'), complete: i.complete, nw: i.naturalWidth };
        })""")
        check(legacy_imgs[0]['src'] == 'assets/products/p1.jpg' and legacy_imgs[0]['nw'] > 0, f'photo가 data:image/svg인 기존 생성 상품 → GEN_ITEMS 매칭(p1.jpg) 실사 사진으로 마이그레이션: {legacy_imgs[0]}')
        check(legacy_imgs[1]['src'] == 'assets/products/p15.jpg' and legacy_imgs[1]['nw'] > 0, f'photo가 없는 기존 생성 상품(그린하우스 무드등) → GEN_ITEMS 매칭(p15.jpg) 실사 사진으로 마이그레이션: {legacy_imgs[1]}')
        saved_mig = read_saved(page)
        mig_by_id = {g['id']: g for g in saved_mig['generated']}
        check(mig_by_id['gen-legacy-hp'].get('photo') == 'assets/products/p1.jpg' and mig_by_id['gen-legacy-lamp'].get('photo') == 'assets/products/p15.jpg', '마이그레이션된 photo가 localStorage에 다시 저장됨')
        check(saved_mig['orders'][0]['img'] == 'assets/products/p1.jpg', f'기존 SVG 주문 썸네일도 실사 사진 경로로 마이그레이션: {saved_mig["orders"][0]["img"]}')
        check('data:image/svg' not in json.dumps(saved_mig, ensure_ascii=False), 'localStorage에 data:image/svg 문자열 0건')
        page.click('[data-testid="nav-orders"]')
        page.wait_for_selector('[data-testid="order-card"]')
        page.wait_for_timeout(350)
        order_img = page.evaluate("() => { const i = document.querySelector('.order-product img'); return {src: i.getAttribute('src'), nw: i.naturalWidth}; }")
        check(order_img['src'] == 'assets/products/p1.jpg' and order_img['nw'] > 0, f'주문내역 카드 썸네일 실사 사진 표시: {order_img}')
        page.click('[data-testid="nav-shop"]')
        page.wait_for_selector('[data-testid="product-grid"]')
        page.wait_for_timeout(350)

        # ---------- 9. 잔액 부족 시 결제 차단 ----------
        print('\n[9] 잔액 부족 시 상상페이 결제 차단 + 월급 받으러 가기')
        page.evaluate("""() => {
            const s = JSON.parse(localStorage.getItem('imaginary-shopping-v1'));
            s.balance = 1000;
            localStorage.setItem('imaginary-shopping-v1', JSON.stringify(s));
        }""")
        page.reload(wait_until='load')
        page.wait_for_selector('[data-testid="product-grid"]')
        page.wait_for_timeout(500)
        check(page.inner_text('[data-testid="header-balance"]') == '1,000원', '잔액 1,000원 상태로 재진입')
        page.locator('[data-testid="product-card"][data-id="p1"]').click()
        page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]')
        page.wait_for_timeout(400)
        check(page.inner_text('[data-testid="final-price"]') == '106,820원', '상세 최종가 106,820원')
        page.click('[data-testid="checkout-btn"]')
        page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]')
        page.wait_for_timeout(350)
        check(page.locator('[data-testid="pay-insufficient"]').count() == 1, '잔액 부족 경고 표시')
        insuf_txt = page.inner_text('[data-testid="pay-sheet"]')
        check('잔액이 105,820원 부족해요' in insuf_txt, f'부족 금액 안내: {insuf_txt.splitlines()[3] if len(insuf_txt.splitlines()) > 3 else ""}')
        check(page.inner_text('[data-testid="pay-confirm-btn"]') == '잔액 부족 · 월급 받으러 가기', '결제 버튼이 월급 받으러 가기로 전환')
        page.click('[data-testid="pay-confirm-btn"]')
        page.wait_for_selector('[data-testid="wallet-screen"]')
        layer_closed(page, 'pay-layer')
        layer_closed(page, 'detail-layer')
        page.wait_for_timeout(400)
        check('active' in page.locator('[data-testid="nav-wallet"]').get_attribute('class'), '월급·지갑 탭으로 이동')
        saved = read_saved(page)
        check(saved['balance'] == 1000 and len(saved['orders']) == 1, '차감 없음: 잔액 1,000원 유지, 주문 1건 그대로')
        page.click('[data-testid="receive-salary-btn"]')
        page.wait_for_timeout(400)
        check(page.inner_text('[data-testid="wallet-balance"]') == '3,118,200원', '월급 받으면 잔액 1,000 + 3,117,200 = 3,118,200원 충전')

        # ---------- 10. 배송 지도 트래킹: 국내 배송(5단계) ----------
        print('\n[10] 배송 지도 트래킹 — 국내 배송 5단계 (OSRM 실도로 + 배속/다음 구간)')
        page.click('[data-testid="nav-shop"]')
        page.wait_for_selector('[data-testid="product-grid"]')
        page.wait_for_timeout(400)
        page.click('[data-testid="platform-chip-all"]')
        page.wait_for_timeout(300)
        page.click('[data-testid="cat-chip"][data-cat="전체"]')
        page.wait_for_timeout(300)
        # 저렴한 기본 상품(p9, 21,900원)을 기본 최저가 몰(옷신사)로 구매 → 국내 배송 주문
        wait_toasts_clear(page)
        page.locator('[data-testid="product-card"][data-id="p9"]').click()
        page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]')
        page.wait_for_timeout(400)
        check(page.inner_text('.detail-title') == '바삭팩토리 프로틴칩', '국내 배송 테스트용 상품 상세 진입: 바삭팩토리 프로틴칩')
        dom_offer = page.locator('[data-testid="offer-row"].selected').get_attribute('data-pid-test')
        check(dom_offer == 'otsinsa', f'기본 선택 몰이 옷신사(오픈마켓) → 국내 배송 대상: {dom_offer}')
        page.click('[data-testid="checkout-btn"]')
        page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]')
        page.wait_for_timeout(350)
        dom_pay_amount = page.inner_text('[data-testid="pay-amount"]')
        check('옷신사' in page.inner_text('[data-testid="pay-sheet"]'), f'국내 배송 상품 결제창 금액 {dom_pay_amount}')
        bal_before_dom = read_saved(page)['balance']
        page.click('[data-testid="pay-confirm-btn"]')
        page.wait_for_selector('[data-testid="pay-success"]', timeout=4000)
        page.wait_for_timeout(350)
        check(page.locator('[data-testid="pay-track-btn"]').count() == 1, '결제 완료 화면에 "실시간 배송 지도 보기" 버튼 추가')
        wait_toasts_clear(page)
        page.click('[data-testid="pay-track-btn"]')
        page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=25000)
        page.wait_for_timeout(800)
        check('active' in page.locator('[data-testid="nav-orders"]').get_attribute('class'), '배송 지도 보기 → 주문내역 탭으로 이동 후 추적 모달 오픈')
        check(page.locator('#track-map.leaflet-container').count() == 1, 'Leaflet 지도 컨테이너 렌더링')
        page.wait_for_function("document.querySelectorAll('#track-map .leaflet-overlay-pane path').length >= 2", timeout=8000)
        check(page.get_attribute('[data-testid="track-sheet"]', 'data-route-type') == 'domestic', '국내 배송 루트 타입: domestic')
        check('국내 배송' in page.inner_text('[data-testid="track-type"]'), f'배송 타입 배지: {page.inner_text("[data-testid=\"track-type\"]")}')
        dom_source = page.inner_text('[data-testid="track-source"]')
        check('OSRM 실도로 라우팅 4/4구간' in dom_source, f'국내 4개 도로 구간 모두 OSRM 실도로 라우팅 사용: {dom_source}')
        check(page.locator('[data-testid="track-timeline-item"]').count() == 5, '국내 배송 타임라인 5단계(출고지→물류창고→메인 허브→지역 허브→집)')
        check(page.locator('[data-testid="track-node-marker"]').count() == 5, '지도 위 경유지 마커 5곳 표시')
        dom_nodes = page.locator('[data-testid="track-timeline-item"] .tn-body strong').all_inner_texts()
        check(any('출고지' in n for n in dom_nodes) and any('물류창고' in n for n in dom_nodes) and any('허브' in n for n in dom_nodes) and dom_nodes[-1] == '서울 양천구 우리 집', f'국내 5단계 거점 이름: {dom_nodes}')
        check(page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'truck' and page.inner_text('[data-testid="track-mode-icon"]').strip() == '🚚', '국내 배송 진행 마커: 트럭 아이콘(🚚)으로 시작')
        check(page.locator('[data-testid="track-speed-1"]').count() == 1 and page.locator('[data-testid="track-speed-5"]').count() == 1 and page.locator('[data-testid="track-speed-20"]').count() == 1, '배속 토글 1x/5x/20x 버튼 3종 제공')
        # 다음 구간 버튼으로 허브→지역 허브 구간까지 이동
        for _ in range(5):
            if page.get_attribute('[data-testid="delivery-marker"]', 'data-leg') == '2':
                break
            page.click('[data-testid="track-next-btn"]')
            page.wait_for_timeout(200)
        check(page.get_attribute('[data-testid="delivery-marker"]', 'data-leg') == '2', '다음 구간 버튼으로 3번째 구간(메인 허브→지역 허브) 진입')
        dom_label = page.inner_text('[data-testid="track-leg-label"]')
        check('→' in dom_label and '이동 중' in dom_label and '허브' in dom_label, f'현재 구간 안내 문구: {dom_label}')
        # 마커 이동 검증
        pos1 = (page.get_attribute('[data-testid="delivery-marker"]', 'data-lat'), page.get_attribute('[data-testid="delivery-marker"]', 'data-lon'))
        page.wait_for_timeout(700)
        pos2 = (page.get_attribute('[data-testid="delivery-marker"]', 'data-lat'), page.get_attribute('[data-testid="delivery-marker"]', 'data-lon'))
        check(pos1 != pos2, f'마커가 도로 위를 따라 실시간 이동: {pos1} → {pos2}')
        path_styles = page.evaluate("""() => Array.from(document.querySelectorAll('#track-map .leaflet-overlay-pane path')).map(p => ({
            stroke: (p.getAttribute('stroke') || '').toLowerCase(),
            dash: p.getAttribute('stroke-dasharray') || '',
            width: parseFloat(p.getAttribute('stroke-width') || '0')
        }))""")
        check(any(ps['stroke'] in ('#e11d48', 'rgb(225, 29, 72)') and not ps['dash'] and ps['width'] >= 4 for ps in path_styles), '지나온 경로는 진한 실선(#e11d48)으로 표시')
        check(any(ps['dash'] and ps['width'] >= 2.5 for ps in path_styles), '남은 경로는 점선(dasharray)으로 표시')
        # 지도 타일 로드 확인
        page.wait_for_function("document.querySelectorAll('#track-map img.leaflet-tile-loaded').length > 0", timeout=8000)
        check(True, 'OpenStreetMap 타일 이미지 로드됨')
        # 1x 구간 이동량 측정 → 20x 전환 후 가속 확인
        p_a = float(page.get_attribute('[data-testid="delivery-marker"]', 'data-progress'))
        page.wait_for_timeout(500)
        p_b = float(page.get_attribute('[data-testid="delivery-marker"]', 'data-progress'))
        slow_delta = p_b - p_a
        page.click('[data-testid="track-speed-20"]')
        page.wait_for_timeout(120)
        check('active' in page.locator('[data-testid="track-speed-20"]').get_attribute('class'), '20x 배속 버튼 활성화')
        p_c = float(page.get_attribute('[data-testid="delivery-marker"]', 'data-progress'))
        page.wait_for_timeout(300)
        p_d = float(page.get_attribute('[data-testid="delivery-marker"]', 'data-progress'))
        fast_delta = p_d - p_c if page.get_attribute('[data-testid="delivery-marker"]', 'data-leg') == '2' else 1.0
        check(fast_delta > max(slow_delta, 0.001) * 3, f'20x 배속 시 진행 속도 증가 (1x Δ={slow_delta:.3f} → 20x Δ={fast_delta:.3f})')
        page.click('[data-testid="track-speed-1"]')
        page.wait_for_timeout(200)
        # 스크린샷 05: 국내 배송 (메인 허브 → 지역 허브, 지나온 실선 + 남은 점선)
        wait_toasts_clear(page)
        page.wait_for_timeout(250)
        shot_domestic = os.path.join(SHOTS, '05-delivery-domestic.png')
        page.screenshot(path=shot_domestic)
        # 다음 구간으로 완주 후 도착 상태 및 주문 상태 반영 확인
        for _ in range(6):
            if '도착 완료' in page.inner_text('[data-testid="track-leg-label"]'):
                break
            page.click('[data-testid="track-next-btn"]')
            page.wait_for_timeout(220)
        check('도착 완료' in page.inner_text('[data-testid="track-leg-label"]'), f'다음 구간으로 최종 도착: {page.inner_text("[data-testid=\"track-leg-label\"]")}')
        reached_n = page.locator('[data-testid="track-timeline-item"][data-state="reached"]').count()
        check(reached_n == 5, f'타임라인 5개 거점 모두 완료 상태 ({reached_n}/5)')
        check(page.inner_text('[data-testid="track-progress-pct"]') == '100%', '진행률 100% 표시')
        page.click('.track-header [data-action="close-track"]')
        layer_closed(page, 'track-layer')
        page.wait_for_timeout(1300)
        new_status = page.locator('[data-testid="order-card"]').first.locator('[data-testid="order-status"]').inner_text()
        check(new_status == '도착완료', f'국내 주문 배송 상태가 도착완료로 갱신: {new_status}')
        dom_order = read_saved(page)['orders'][0]
        check(dom_order['delivery']['progress'] >= 0.999 and dom_order['delivery']['speed'] == 1, f'주문 delivery 진행률 100% 저장: {dom_order["delivery"]}')
        check(read_saved(page)['balance'] == bal_before_dom - 21500, f'국내 주문 결제로 잔액 차감: {read_saved(page)["balance"]}')

        # ---------- 11. 배송 지도 트래킹: 해외 직배송 (알리바나, 항공 궤적) ----------
        print('\n[11] 배송 지도 트래킹 — 해외 직배송 (알리바나) 트럭→비행기→트럭')
        page.click('[data-testid="nav-shop"]')
        page.wait_for_selector('[data-testid="product-grid"]')
        page.wait_for_timeout(400)
        page.click('[data-testid="platform-chip-all"]')
        page.wait_for_timeout(300)
        wait_toasts_clear(page)
        page.locator('[data-testid="product-card"][data-id="p3"]').click()
        page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]')
        page.wait_for_timeout(400)
        check(page.inner_text('.detail-title') == '키위랩스 무선 기계식 키보드', '해외 직배송 테스트용 상품 상세 진입: 키위랩스 무선 기계식 키보드')
        page.click('[data-testid="offer-row"][data-pid-test="alibana"]')
        page.wait_for_timeout(250)
        check('selected' in page.locator('[data-testid="offer-row"][data-pid-test="alibana"]').get_attribute('class'), '알리바나(해외직구 플랫폼) 오퍼 선택')
        bal_before_ov = read_saved(page)['balance']
        page.click('[data-testid="checkout-btn"]')
        page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]')
        page.wait_for_timeout(350)
        check('알리바나' in page.inner_text('[data-testid="pay-sheet"]'), '알리바나 결제창 확인')
        page.click('[data-testid="pay-confirm-btn"]')
        page.wait_for_selector('[data-testid="pay-success"]', timeout=4000)
        page.wait_for_timeout(350)
        wait_toasts_clear(page)
        page.click('[data-testid="pay-track-btn"]')
        page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=25000)
        page.wait_for_timeout(800)
        check(page.get_attribute('[data-testid="track-sheet"]', 'data-route-type') == 'overseas', '해외 직배송 루트 타입: overseas')
        check('해외 직배송' in page.inner_text('[data-testid="track-type"]'), f'해외 직배송 배지: {page.inner_text("[data-testid=\"track-type\"]")}')
        ov_source = page.inner_text('[data-testid="track-source"]')
        check('OSRM 실도로 라우팅 4/4구간' in ov_source, f'해외 루트 도로 4구간 OSRM 실도로 + 항공 Great Circle: {ov_source}')
        ov_nodes = page.locator('[data-testid="track-timeline-item"] .tn-body strong').all_inner_texts()
        check(len(ov_nodes) == 6, f'해외 직배송 6거점 타임라인: {ov_nodes}')
        check(any('국제공항' in n for n in ov_nodes) and '인천국제공항 (ICN)' in ov_nodes and ov_nodes[-1] == '서울 양천구 우리 집', '해외 출고지→물류창고→출발공항→인천공항(ICN)→지역허브→집 구성')
        check(page.locator('[data-testid="track-node-marker"]').count() == 6 and page.locator('[data-testid="track-timeline-item"]').count() == 6, '해외 6거점 마커·타임라인 표시')
        check('항공 궤적' in page.inner_text('.track-map-legend') and '인천(ICN)' in page.inner_text('[data-testid="track-route-badge"]'), f'항공 궤적 범례·경로 배지: {page.inner_text("[data-testid=\"track-route-badge\"]")}')
        check(page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'truck', '해외 출고지 구간은 트럭(🚚) 아이콘')
        # 항공 구간 대기 점선(하늘색 파선) 검증
        air_ahead = page.evaluate("""() => Array.from(document.querySelectorAll('#track-map .leaflet-overlay-pane path')).map(p => ({stroke: (p.getAttribute('stroke') || '').toLowerCase(), dash: p.getAttribute('stroke-dasharray') || ''}))""")
        check(any(ps['stroke'] in ('#38bdf8', 'rgb(56, 189, 248)') and ps['dash'] for ps in air_ahead), '항공 구간은 하늘색 파선(#38bdf8 + dasharray)으로 표시')
        gc_check = page.evaluate("""() => {
            const segs = window.DELIVERY.greatCircleSegments({lat: 34.4347, lng: 135.2441}, {lat: 37.4602, lng: 126.4407}, 80);
            const pts = segs.flat();
            return {segs: segs.length, pts: pts.length, maxLat: Math.max(...pts.map(p => p[0]))};
        }""")
        check(gc_check['pts'] >= 70 and gc_check['segs'] >= 1, f'Great Circle 항로 보간 궤적 생성: {gc_check}')
        # 다음 구간으로 출발 공항 → 항공 구간(truck→plane) 진입
        for _ in range(4):
            if page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'plane':
                break
            page.click('[data-testid="track-next-btn"]')
            page.wait_for_timeout(220)
        check(page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'plane', '출발 공항 출발 시 마커 data-mode=plane 전환')
        check(page.inner_text('[data-testid="track-mode-icon"]').strip() == '✈️' and page.get_attribute('[data-testid="track-mode-icon"]', 'data-mode') == 'plane', '트럭(🚚) → 비행기(✈️) 아이콘 전환')
        plane_label = page.inner_text('[data-testid="track-leg-label"]')
        check('비행 중' in plane_label and '→' in plane_label, f'항공 구간 안내 문구: {plane_label}')
        check(page.inner_text('[data-testid="track-type"]').startswith('✈️'), '항공 구간 진행 중 배지 유지')
        # 항공 구간 중간까지 대기 후 마커 이동 확인 + 스크린샷 06
        page.wait_for_function("() => { const m = document.querySelector('[data-testid=\"delivery-marker\"]'); return m && Number(m.dataset.progress) > 0.25 && Number(m.dataset.progress) < 0.85; }", timeout=8000)
        pos1 = (page.get_attribute('[data-testid="delivery-marker"]', 'data-lat'), page.get_attribute('[data-testid="delivery-marker"]', 'data-lon'))
        page.wait_for_timeout(600)
        pos2 = (page.get_attribute('[data-testid="delivery-marker"]', 'data-lat'), page.get_attribute('[data-testid="delivery-marker"]', 'data-lon'))
        check(pos1 != pos2, f'비행기 마커가 항로 위를 이동: {pos1} → {pos2}')
        wait_toasts_clear(page)
        page.wait_for_timeout(200)
        shot_overseas = os.path.join(SHOTS, '06-delivery-overseas.png')
        page.screenshot(path=shot_overseas)
        # 다음 구간: 인천공항 도착 → 트럭 아이콘으로 복귀
        for _ in range(2):
            if page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'truck':
                break
            page.click('[data-testid="track-next-btn"]')
            page.wait_for_timeout(250)
        check(page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'truck', '인천공항 도착 후 마커가 다시 truck 모드로 전환')
        check(page.inner_text('[data-testid="track-mode-icon"]').strip() == '🚚', '비행기(✈️) → 트럭(🚚) 아이콘 재전환')
        after_land = page.inner_text('[data-testid="track-leg-label"]')
        check('인천국제공항' in after_land and '이동 중' in after_land, f'인천공항 통관 후 국내 도로 배송 재개: {after_land}')
        # 20x 배속으로 완주
        page.click('[data-testid="track-speed-20"]')
        page.wait_for_function("document.querySelector('[data-testid=\"track-leg-label\"]').textContent.includes('도착 완료')", timeout=8000)
        check(page.locator('[data-testid="track-timeline-item"][data-state="reached"]').count() == 6, '해외 6거점 모두 완료 상태')
        page.click('.track-header [data-action="close-track"]')
        layer_closed(page, 'track-layer')
        page.wait_for_timeout(500)
        ov_order = read_saved(page)['orders'][0]
        check(ov_order['platform'] == 'alibana' and ov_order['delivery']['progress'] >= 0.999 and ov_order['delivery']['speed'] == 20, f'해외 주문 delivery 100% + 20x 배속 저장: {ov_order["delivery"]}')
        check(read_saved(page)['balance'] == bal_before_ov - 91900, f'해외 주문 결제 금액 91,900원(기본가 91,200 + 배송비 2,500 - 판매자 2% 1,800) 차감 확인: 잔액 {read_saved(page)["balance"]}')

        # ---------- 12. 메종 상상 백화점 (부티크/고메 + VIP 등급·승급) ----------
        print('\n[12] 메종 상상 백화점 — VIP 등급/승급 + 고메 식품관 + VIP 결제')
        page.evaluate("""() => {
            const s = JSON.parse(localStorage.getItem('imaginary-shopping-v1'));
            s.balance = 200000000; s.vipSpent = 0; s.destination = 'yangcheon';
            localStorage.setItem('imaginary-shopping-v1', JSON.stringify(s));
        }""")
        page.reload(wait_until='load')
        page.wait_for_selector('[data-testid="product-grid"]', timeout=5000)
        page.wait_for_timeout(600)
        check(page.inner_text('[data-testid="header-balance"]') == '200,000,000원', '백화점 VIP 테스트용 잔액 2억원 세팅')
        page.click('[data-testid="platform-chip-dept"]')
        page.wait_for_selector('[data-testid="boutique-screen"]', timeout=5000)
        page.wait_for_timeout(500)
        check('boutique-mode' in page.locator('.phone').get_attribute('class'), '백화점 모드: 딥 차콜/블랙 + 골드 테마 클래스 적용')
        phone_bg = page.evaluate("getComputedStyle(document.querySelector('.phone')).backgroundColor")
        check(phone_bg in ('rgb(18, 18, 20)', 'rgb(19, 19, 22)'), f'백화점 모드 배경 딥 차콜 확인: {phone_bg}')
        hero_txt = page.inner_text('.boutique-hero')
        check('메종 상상' in hero_txt and 'MAISON SANGSANG' in hero_txt and 'VIP 살롱' in hero_txt, f'백화점 히어로 문구: {hero_txt!r}')
        check(page.inner_text('[data-testid="vip-tier"]') == 'CLASSIC' and page.inner_text('[data-testid="vip-spent-balance"]') == '0원', '초기 VIP 등급 CLASSIC · 누적 실적 0원')
        check('SILVER' in page.inner_text('[data-testid="vip-next-row"]') and '3,000,000원' in page.inner_text('[data-testid="vip-next-row"]'), f'다음 등급까지 남은 실적 게이지: {page.inner_text("[data-testid=\"vip-next-row\"]")}')
        check('상시 0% VIP 우대' in page.inner_text('[data-testid="vip-rate"]'), 'CLASSIC 등급 우대 0% 표시')
        check(page.locator('[data-testid="vip-tiers-row"] .vip-step').count() == 5, 'VIP 5단계 등급 로드맵(CLASSIC~ROYAL BLACK) 표시')
        check(page.locator('[data-testid="luxury-card"]').count() == 11, '백화점 럭셔리 라인업 11종(부티크 6 + 고메 5) 렌더링')
        check(page.locator('[data-testid="lux-filter-chip"]').count() == 3, '백화점 필터 3종(전체/부티크/고메)')
        # 부티크/고메 필터
        page.click('[data-testid="lux-filter-chip"][data-line="gourmet"]')
        page.wait_for_timeout(300)
        gourmet_cards = page.locator('[data-testid="luxury-card"]')
        check(gourmet_cards.count() == 5 and all(gourmet_cards.nth(i).get_attribute('data-line') == 'gourmet' for i in range(5)), '고메(식품관) 필터: 5종')
        page.click('[data-testid="lux-filter-chip"][data-line="boutique"]')
        page.wait_for_timeout(300)
        boutique_cards = page.locator('[data-testid="luxury-card"]')
        check(boutique_cards.count() == 6 and all(boutique_cards.nth(i).get_attribute('data-line') == 'boutique' for i in range(6)), '부티크(명품) 필터: 6종')
        page.click('[data-testid="lux-filter-chip"][data-line="all"]')
        page.wait_for_timeout(300)
        check(page.locator('[data-testid="luxury-card"]').count() == 11, '전체 필터 복귀: 11종')
        # 11종 사진 로드 검증 (스크롤로 lazy 트리거)
        page.evaluate("""async () => {
            const m = document.getElementById('main');
            const step = Math.max(200, Math.floor(m.clientHeight * 0.6));
            for (let y = 0; y <= m.scrollHeight; y += step) { m.scrollTop = y; await new Promise(r => setTimeout(r, 140)); }
            m.scrollTop = 0;
        }""")
        page.wait_for_function("[...document.querySelectorAll('[data-testid=\"lux-grid\"] .card-media img')].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
        lux_imgs = page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="lux-grid"] .card-media img')).map(i => {
            const c = i.closest('.lux-card'); return {id: c.dataset.id, src: i.getAttribute('src'), nw: i.naturalWidth, nh: i.naturalHeight, fit: getComputedStyle(i).objectFit};
        })""")
        lux_expected = [f'lux{i}' for i in range(1, 7)] + [f'lux_food{i}' for i in range(1, 6)]
        check(len(lux_imgs) == 11 and sorted(x['id'] for x in lux_imgs) == sorted(lux_expected), '백화점 사진 11종(lux1~lux6 + lux_food1~lux_food5) 카드 모두 표시')
        check(all(x['nw'] == 720 and x['nh'] == 720 for x in lux_imgs), '백화점 사진 11종 모두 720×720 로드(naturalWidth > 0)')
        check(all(x['src'] == f'assets/products/{x["id"]}.jpg' for x in lux_imgs), '백화점 사진 경로 assets/products/{id}.jpg 확인')
        check(all(x['fit'] == 'cover' for x in lux_imgs), '백화점 카드 사진 object-fit: cover')
        check(read_saved(page)['vipSpent'] == 0, 'VIP 누적 실적 localStorage 초기 0원')
        # 스크린샷 07: 백화점 (VIP 카드 + 부티크/고메 첫 줄)
        wait_toasts_clear(page)
        page.evaluate("document.getElementById('main').scrollTop = 0")
        page.wait_for_timeout(400)
        shot_boutique = os.path.join(SHOTS, '07-department-boutique.png')
        page.screenshot(path=shot_boutique)
        # 고메 상품 상세 확인 (프리미엄 보냉 배송 배지)
        page.locator('[data-testid="luxury-card"][data-id="lux_food1"]').click()
        page.wait_for_selector('#detail-layer.active [data-testid="luxury-sheet"]', timeout=5000)
        page.wait_for_timeout(400)
        check(page.locator('.luxury-title').inner_text() == 'A5 미야자키 와규 마블링 로스 세트 1.2kg', '고메 식품관 상품 상세 진입: A5 미야자키 와규')
        check('프리미엄 보냉 배송' in page.inner_text('.luxury-ribbon-badge') and '고메 식품관' in page.inner_text('.luxury-line-tag'), '고메 상품 전용 보냉 배송·식품관 배지')
        page.wait_for_function("() => { const i = document.querySelector('.luxury-hero img'); return i && i.complete && i.naturalWidth > 0; }", timeout=8000)
        check(page.evaluate("() => { const i = document.querySelector('.luxury-hero img'); return getComputedStyle(i).objectFit; }") == 'cover', '백화점 상세 히어로 이미지 object-fit: cover')
        check(page.locator('[data-testid="coupon-item"]').count() == 0 and page.locator('[data-testid="find-coupon-btn"]').count() == 0, '백화점 상품에는 가격비교·쿠폰 UI 없음')
        check('VIP 우대' in page.inner_text('[data-testid="luxury-vip-card"]'), '백화점 상세 VIP 등급 카드 표시')
        page.click('.luxury-header [data-action="close-detail"]')
        layer_closed(page, 'detail-layer')
        page.wait_for_timeout(450)
        # 부티크 lux1 상세 → VIP 결제 → CLASSIC→GOLD 승급
        page.locator('[data-testid="luxury-card"][data-id="lux1"]').click()
        page.wait_for_selector('#detail-layer.active [data-testid="luxury-sheet"]', timeout=5000)
        page.wait_for_timeout(450)
        check('악어가죽 토트백' in page.inner_text('.luxury-title'), '부티크 상품 상세: 메종 라벨르 악어가죽 토트백')
        check(page.inner_text('[data-testid="luxury-final-price"]').replace(' ', '') == '18,500,000원' and page.get_attribute('[data-testid="luxury-final-price"]', 'data-value') == '18500000', 'CLASSIC 등급 우대 0% → 적용가 18,500,000원')
        check(page.inner_text('[data-testid="luxury-vip-discount"]') == '-0원' and page.inner_text('[data-testid="luxury-vip-tier"]') == 'CLASSIC', 'VIP 등급 카드: CLASSIC · 우대 -0원')
        check('3,000,000원' in page.inner_text('[data-testid="luxury-vip-card"]') and 'SILVER' in page.inner_text('[data-testid="luxury-vip-card"]'), '다음 등급(SILVER)까지 남은 실적 3,000,000원 게이지')
        forecast_txt = page.inner_text('[data-testid="luxury-vip-forecast"]')
        check('18,500,000원' in forecast_txt and 'GOLD 승급 예정' in forecast_txt, f'결제 후 실적·등급 예고: {forecast_txt}')
        check(len(page.locator('[data-testid="luxury-perks"] li').all_inner_texts()) == 2 and '전용 컨시어지 기프트 포장' in page.inner_text('[data-testid="luxury-perks"]'), '현재 등급 우대 혜택 목록 표시')
        page.click('[data-testid="vip-checkout-btn"]')
        page.wait_for_selector('#pay-layer.active [data-testid="vip-pay-sheet"]', timeout=5000)
        page.wait_for_timeout(500)
        check('상상페이 VIP 결제' in page.inner_text('.vip-pay-header'), '"상상페이 VIP 결제" 결제창 열림')
        check(page.inner_text('[data-testid="vip-pay-amount"]').replace(' ', '') == '18,500,000원', 'VIP 결제창 금액 18,500,000원')
        vip_pay_txt = page.inner_text('[data-testid="vip-pay-sheet"]')
        vip_pay_tokens = ['백화점 정가', '18,500,000원', 'VIP CLASSIC 0% 우대', '-0원', 'MY VIP TIER', 'CLASSIC', 'SILVER까지', '3,000,000원', '전용 컨시어지 기프트 포장', '결제 후 실적 18,500,000원', 'GOLD 승급 예정', '상상페이 머니', '잔액 200,000,000원 → 결제 후 181,500,000원']
        for tok in vip_pay_tokens:
            check(tok in vip_pay_txt, f'VIP 결제창 표시: {tok}')
        wait_toasts_clear(page)
        page.wait_for_timeout(200)
        shot_vip_checkout = os.path.join(SHOTS, '08-department-vip-checkout.png')
        page.screenshot(path=shot_vip_checkout)
        page.click('[data-testid="vip-pay-confirm-btn"]')
        page.wait_for_selector('[data-testid="vip-pay-success"]', timeout=4000)
        page.wait_for_timeout(400)
        check(page.inner_text('[data-testid="vip-success-amount"]').replace(' ', '') == '18,500,000원', 'VIP 결제 완료 금액 18,500,000원')
        check(page.inner_text('[data-testid="vip-spent-after"]') == '18,500,000원', 'VIP 누적 실적 18,500,000원 반영')
        check(page.inner_text('[data-testid="vip-tier-after"]') == 'GOLD', 'VIP 등급 CLASSIC → GOLD 승급')
        check('CLASSIC → GOLD 등급 승급' in page.inner_text('[data-testid="vip-promo"]'), f'등급 승급 배너: {page.inner_text("[data-testid=\"vip-promo\"]")}')
        check(page.inner_text('[data-testid="header-balance"]') == '181,500,000원', '헤더 잔액 200,000,000 → 181,500,000원 차감')
        saved = read_saved(page)
        check(saved['vipSpent'] == 18500000 and saved['balance'] == 181500000, 'localStorage에 VIP 누적 실적 18,500,000 · 잔액 저장')
        vip_order = saved['orders'][0]
        check(vip_order['isLuxury'] and vip_order['platform'] == 'dept' and vip_order['platformName'] == '메종 상상 백화점' and vip_order['final'] == 18500000 and vip_order['vipTierBefore'] == 'CLASSIC' and vip_order['vipTierAfter'] == 'GOLD' and vip_order['vipPromoted'], '백화점 주문 저장: dept · VIP CLASSIC→GOLD · 18,500,000원')
        # 주문내역에서 백화점 주문 확인 + GOLD 우대 재적용
        page.click('[data-testid="vip-pay-success"] [data-testid="go-orders-btn"]')
        layer_closed(page, 'pay-layer')
        layer_closed(page, 'detail-layer')
        page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
        page.wait_for_timeout(400)
        first_order_txt = page.locator('[data-testid="order-card"]').first.inner_text()
        check('메종 상상 백화점' in first_order_txt and 'VIP 살롱' in first_order_txt and 'CLASSIC' in first_order_txt and 'GOLD 승급' in first_order_txt, '주문내역에 백화점 VIP 주문 카드 표시')
        check(page.locator('[data-testid="dest-select"]').count() == 1, '주문내역 상단 가상 배송 도착지 설정 표시')
        # 다시 백화점으로: GOLD 5% 우대가 적용되는지 확인 (lux3 480,000 → 456,000원)
        page.click('[data-testid="nav-shop"]')
        page.wait_for_selector('[data-testid="boutique-screen"]', timeout=5000)
        page.wait_for_timeout(500)
        check(page.inner_text('[data-testid="vip-tier"]') == 'GOLD' and page.inner_text('[data-testid="vip-spent-balance"]') == '18,500,000원', '백화점 상단 VIP 카드 GOLD · 누적 실적 18,500,000원 갱신')
        check('상시 5% VIP 우대' in page.inner_text('[data-testid="vip-rate"]') and 'PLATINUM' in page.inner_text('[data-testid="vip-next-row"]') and '21,500,000원' in page.inner_text('[data-testid="vip-next-row"]'), 'GOLD 상시 5% 우대 · PLATINUM까지 21,500,000원 남음')
        wait_toasts_clear(page)
        page.locator('[data-testid="luxury-card"][data-id="lux3"]').click()
        page.wait_for_selector('#detail-layer.active [data-testid="luxury-sheet"]', timeout=5000)
        page.wait_for_timeout(450)
        check(page.get_attribute('[data-testid="luxury-final-price"]', 'data-value') == '456000' and page.inner_text('[data-testid="luxury-vip-discount"]') == '-24,000원', 'GOLD 5% 우대 적용: 480,000 → 456,000원 (-24,000원)')
        page.click('[data-testid="vip-checkout-btn"]')
        page.wait_for_selector('#pay-layer.active [data-testid="vip-pay-sheet"]', timeout=5000)
        page.wait_for_timeout(400)
        check(page.inner_text('[data-testid="vip-pay-amount"]').replace(' ', '') == '456,000원' and 'VIP GOLD 5% 우대' in page.inner_text('[data-testid="vip-pay-sheet"]') and '-24,000원' in page.inner_text('[data-testid="vip-pay-sheet"]'), 'VIP 결제창에도 GOLD 5% 우대 적용가·할인액 표시')
        page.click('[data-testid="vip-pay-confirm-btn"]')
        page.wait_for_selector('[data-testid="vip-pay-success"]', timeout=4000)
        page.wait_for_timeout(350)
        check(page.inner_text('[data-testid="vip-spent-after"]') == '18,956,000원' and page.inner_text('[data-testid="vip-tier-after"]') == 'GOLD', 'GOLD 유지 · 누적 실적 18,956,000원')
        check(page.locator('[data-testid="vip-promo"]').count() == 0 and '21,044,000원' in page.inner_text('[data-testid="vip-result-card"]'), '승급 아님 · PLATINUM까지 21,044,000원 남음 표시')
        check(page.inner_text('[data-testid="header-balance"]') == '181,044,000원', 'GOLD 우대가 456,000원 차감 → 잔액 181,044,000원')
        # 백화점 화이트글러브 배송 지도 연동
        page.click('[data-testid="vip-pay-success"] [data-testid="go-orders-btn"]')
        layer_closed(page, 'pay-layer')
        layer_closed(page, 'detail-layer')
        page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
        page.wait_for_timeout(400)
        wait_toasts_clear(page)
        page.locator('[data-testid="order-card"]').nth(1).locator('[data-testid="track-btn"]').click()
        page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=25000)
        page.wait_for_timeout(800)
        check(page.get_attribute('[data-testid="track-sheet"]', 'data-route-type') == 'boutique', '백화점 주문 배송 루트 타입: boutique (화이트글러브)')
        check('화이트글러브' in page.inner_text('[data-testid="track-type"]'), f'화이트글러브 프리미엄 배송 배지: {page.inner_text("[data-testid=\"track-type\"]")}')
        bt_nodes = page.locator('[data-testid="track-timeline-item"] .tn-body strong').all_inner_texts()
        check(len(bt_nodes) == 4 and '청담 부티크 아틀리에' in bt_nodes[0] and 'VIP 전용 기프트 아틀리에' in bt_nodes[1] and '화이트글러브' in bt_nodes[2] and bt_nodes[3] == '서울 양천구 우리 집', f'화이트글러브 프리미엄 타임라인: {bt_nodes}')
        bt_source = page.inner_text('[data-testid="track-source"]')
        check('OSRM 실도로 라우팅 3/3구간' in bt_source, f'백화점 배송도 OSRM 실도로 라우팅: {bt_source}')
        check(page.locator('.track-sheet.track-boutique').count() == 1, '백화점 전용 다크+골드 배송 지도 테마 적용')
        # 도착지 설정 변경 → 경로 재계산 확인
        page.click('.track-header [data-action="close-track"]')
        layer_closed(page, 'track-layer')
        page.wait_for_timeout(450)
        page.select_option('[data-testid="dest-select"]', 'gangnam')
        page.wait_for_timeout(300)
        check(read_saved(page)['destination'] == 'gangnam', '가상 배송 도착지 설정 변경(강남구) → localStorage 저장')
        page.locator('[data-testid="order-card"]').nth(1).locator('[data-testid="track-btn"]').click()
        page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=25000)
        page.wait_for_timeout(600)
        bt_nodes2 = page.locator('[data-testid="track-timeline-item"] .tn-body strong').all_inner_texts()
        check(bt_nodes2[-1] == '서울 강남구 역삼동 집', f'도착지 변경 후 배송 타임라인 마지막 거점이 강남구 집으로 변경: {bt_nodes2[-1]}')
        page.click('.track-header [data-action="close-track"]')
        layer_closed(page, 'track-layer')
        page.wait_for_timeout(400)
        page.select_option('[data-testid="dest-select"]', 'yangcheon')
        page.wait_for_timeout(300)

        # ---------- 13. 콘솔/페이지 에러·외부 요청·서비스 워커 캐시 ----------
        print('\n[13] 콘솔/페이지 에러 · 허용 외부 도메인 · 서비스 워커 캐시(v5)')
        page.wait_for_timeout(400)
        check(len(console_errors) == 0, f'콘솔 error/warning 0건 (실제 {len(console_errors)}건): {console_errors[:3]}')
        check(len(page_errors) == 0, f'페이지 에러 0건 (실제 {len(page_errors)}건): {page_errors[:3]}')
        check(len(failed_requests) == 0, f'실패한 네트워크 요청 0건 (실제 {len(failed_requests)}건): {failed_requests[:3]}')
        external = [u for u in requested_urls if not u.startswith(f'http://127.0.0.1:{port}/') and not u.startswith('data:')]
        allowed_hosts = {'router.project-osrm.org', 'tile.openstreetmap.org', 'a.tile.openstreetmap.org', 'b.tile.openstreetmap.org', 'c.tile.openstreetmap.org'}
        ext_hosts = {}
        for u in external:
            h = u.split('/')[2]
            ext_hosts[h] = ext_hosts.get(h, 0) + 1
        check(set(ext_hosts).issubset(allowed_hosts) and 'router.project-osrm.org' in ext_hosts and any('tile.openstreetmap.org' in h for h in ext_hosts), f'외부 요청은 OSRM 라우팅·OSM 타일만 허용: {ext_hosts}')
        page.wait_for_function("async () => (await caches.keys()).includes('is-cache-v5')", timeout=8000)
        sw_info = page.evaluate("""async () => {
            const keys = await caches.keys();
            let photoCount = 0, total = 0, hasDelivery = false, hasLeaflet = false, hasLux = 0;
            if (keys.includes('is-cache-v5')) {
                const c = await caches.open('is-cache-v5');
                const reqs = await c.keys();
                total = reqs.length;
                photoCount = reqs.filter(r => r.url.includes('/assets/products/') && r.url.endsWith('.jpg')).length;
                hasLux = reqs.filter(r => r.url.includes('/assets/products/lux')).length;
                hasDelivery = reqs.some(r => r.url.endsWith('/delivery.js')) && reqs.some(r => r.url.endsWith('/delivery-data.js'));
                hasLeaflet = reqs.some(r => r.url.endsWith('/vendor/leaflet/leaflet.js')) && reqs.some(r => r.url.endsWith('/vendor/leaflet/leaflet.css'));
            }
            return {keys, photoCount, total, hasDelivery, hasLeaflet, hasLux, controlled: !!navigator.serviceWorker.controller};
        }""")
        check('is-cache-v5' in sw_info['keys'] and not any(k in sw_info['keys'] for k in ('imaginary-shopping-v1', 'is-cache-v2', 'is-cache-v3', 'is-cache-v4')), f'서비스 워커 캐시 is-cache-v5 로 교체: {sw_info["keys"]}')

        check(sw_info['hasDelivery'] and sw_info['hasLeaflet'], 'delivery.js·delivery-data.js·Leaflet 자산이 서비스 워커 캐시에 포함')
        check(sw_info['photoCount'] >= 54, f'상품 사진 54장 이상 런타임 캐시 저장 ({sw_info["photoCount"]}장, 백화점 사진 {sw_info["hasLux"]}장, 전체 캐시 항목 {sw_info["total"]}개)')
        check(sw_info['controlled'], '서비스 워커가 페이지를 제어 중 (오프라인 캐시 동작 가능)')

        shots = [shot1, shot2, shot3, shot4, shot_domestic, shot_overseas, shot_boutique, shot_vip_checkout, shot_detail, shot_feed_catalog]
        for s in shots:
            check(os.path.isfile(s) and os.path.getsize(s) > 20000, f'스크린샷 저장 확인: {s} ({os.path.getsize(s) if os.path.isfile(s) else 0} bytes)')
        check(len([f for f in os.listdir(SHOTS) if f.endswith('.png')]) == 10, 'screenshots/ 폴더에 정확히 10장 저장')

        ctx.close()
        browser.close()

    httpd.shutdown()
    httpd.server_close()

    report = {
        'ran_at': datetime.now().isoformat(timespec='seconds'),
        'viewport': '390x844 @2x',
        'checks_passed': len(results) - len(failures),
        'checks_failed': len(failures),
        'console_errors': console_errors,
        'page_errors': page_errors,
        'failed_requests': failed_requests,
        'external_requests_summary': sw_info if 'sw_info' in locals() else None,
        'external_hosts': ext_hosts if 'ext_hosts' in locals() else None,
        'sw_cache': sw_info if 'sw_info' in locals() else None,
        'screenshots': [
            os.path.join('screenshots', '01-feed-ad.png'),
            os.path.join('screenshots', '02-compare-coupons.png'),
            os.path.join('screenshots', '03-sangssangpay.png'),
            os.path.join('screenshots', '04-salary-payslip.png'),
            os.path.join('screenshots', '05-delivery-domestic.png'),
            os.path.join('screenshots', '06-delivery-overseas.png'),
            os.path.join('screenshots', '07-department-boutique.png'),
            os.path.join('screenshots', '08-department-vip-checkout.png'),
            os.path.join('screenshots', '09-detail-modal.png'),
            os.path.join('screenshots', '10-feed-catalog.png')
        ],
        'failures': failures
    }
    with open(REPORT_PATH, 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(f'\n[RESULT] {report["checks_passed"]} passed / {report["checks_failed"]} failed')
    print(f'[REPORT] {REPORT_PATH}')
    if failures:
        print('FAILURES:', failures)
        sys.exit(1)


if __name__ == '__main__':
    main()
