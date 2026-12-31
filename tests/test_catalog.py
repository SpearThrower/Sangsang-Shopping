#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""상상 쇼핑 v37 — catalog.json 분리 · 로딩 · 주간 AI 파이프라인(mock/dry-run) · 상세 갤러리/색상 · WebP/모듈 분리 검증 테스트.

tests/test_app.py(966개 스냅샷 회귀)와 별개로, 데이터 분리 아키텍처와
tools/ai_weekly_update.py 의 규칙 검증·파싱·이미지/상세 이미지 연동을 검사합니다.

실행:
  python3 tests/test_catalog.py
"""
import functools
import hashlib
import http.server
import importlib.util
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
TOOL_PATH = os.path.join(ROOT, 'tools', 'ai_weekly_update.py')
CATALOG_PATH = os.path.join(ROOT, 'catalog.json')
sys.path.insert(0, os.path.join(ROOT, 'tools'))

spec = importlib.util.spec_from_file_location('ai_weekly_update', TOOL_PATH)
aiw = importlib.util.module_from_spec(spec)
spec.loader.exec_module(aiw)

results = []
failures = []


def check(cond, label):
    results.append(label)
    if cond:
        print(f'  PASS  {label}')
    else:
        failures.append(label)
        print(f'  FAIL  {label}')


def chromium_env():
    env = dict(os.environ)
    dep_root = '/workspace/tmp/chromedeps/root'
    if os.path.isdir(dep_root):
        dirs = [base for base, _, files in os.walk(dep_root) if 'libnspr4.so' in files]
        if dirs:
            existing = env.get('LD_LIBRARY_PATH', '')
            env['LD_LIBRARY_PATH'] = ':'.join(dirs) + (':' + existing if existing else '')
    return env


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def sha256(path):
    with open(path, 'rb') as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def run_catalog_structure_tests():
    print('\n[1] catalog.json 구조 · 규칙 · 이미지 자산')
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    check(catalog.get('schemaVersion') == 1, 'catalog.json schemaVersion == 1')
    check(len(catalog['baseSpecs']) == 99 and len(catalog['elecSpecs']) == 30, 'baseSpecs 99 + elecSpecs 30')
    check(len(catalog['adSpecs']) == 4 and len(catalog['luxurySpecs']) == 26, 'adSpecs 4 + luxurySpecs 26')
    check(len(catalog['luxuryHouses']) == 10 and catalog['luxuryZones'].get('gourmet', {}).get('label') == '고메 식품관',
          'luxuryHouses 10곳 · luxuryZones 포함')
    problems = aiw.validate_catalog(catalog)
    check(problems == [], f'validate_catalog() 규칙 통과 (문제 {problems[:3]})')
    missing_photo, bad_photo = [], []
    for key in ('baseSpecs', 'elecSpecs', 'adSpecs', 'luxurySpecs'):
        for p in catalog[key]:
            fp = os.path.join(ROOT, p['photo'])
            if not os.path.isfile(fp):
                missing_photo.append(p['id'])
                continue
            with Image.open(fp) as im:
                if im.size != (720, 720):
                    bad_photo.append((p['id'], im.size))
    check(not missing_photo and not bad_photo, f'전 상품 대표 사진 존재·720×720 (누락 {missing_photo[:3]} · 규격 {bad_photo[:3]})')
    detail_missing = [p['id'] for key in ('baseSpecs', 'elecSpecs', 'adSpecs', 'luxurySpecs') for p in catalog[key]
                      if not os.path.isfile(os.path.join(ROOT, 'assets', 'details', f"{p['id']}.webp"))]
    check(not detail_missing, f'v31: 전 상품 상세 설명 이미지(WebP) 존재 (누락 {detail_missing[:3]})')
    meta = catalog['meta']
    check(bool(meta.get('weekLabel')) and bool(meta.get('updatedAt')) and '실사 카탈로그' in meta.get('note', ''),
          f"meta(weekLabel/updatedAt/note) 완비: {meta.get('weekLabel')} · {meta.get('updatedAt')} · {meta.get('note')}")
    # v31: 하드코딩된 구 스냅샷 날짜 대신 동적 스키마 검증(ISO 날짜 · 주차 라벨 · 최신 버전)
    import re as _re
    check(bool(_re.match(r'^\d{4}-\d{2}-\d{2}$', str(meta.get('updatedAt', '')))) and meta.get('catalogVersion') == 'v38'
          and bool(_re.search(r'\d{4}년\s*\d{1,2}월\s*\d{1,2}주차', str(meta.get('weekLabel', '')))),
          f"v31: meta 동적 검증(ISO updatedAt · 주차 라벨 · catalogVersion v38): updatedAt={meta.get('updatedAt')} · {meta.get('weekLabel')} · {meta.get('catalogVersion')}")

    # v22/v31: 전 상품 gallery(>=2) · colors 스키마 + 이미지 파일 존재·720×720 WebP + AI 라이프스타일/색상 컷 수
    gal_missing, gal_bad_schema, gal_bad_img = [], [], []
    life_ids, color_ids, color_files = set(), set(), set()
    for key in ('baseSpecs', 'elecSpecs', 'adSpecs', 'luxurySpecs'):
        for p in catalog[key]:
            g = p.get('gallery')
            cols = p.get('colors')
            if not isinstance(g, list) or len(g) < 2 or g[0] != p['photo'] or not isinstance(cols, list):
                gal_bad_schema.append(p['id'])
                continue
            for srcp in g:
                fp = os.path.join(ROOT, srcp)
                if not os.path.isfile(fp):
                    gal_missing.append((p['id'], srcp))
                    continue
                with Image.open(fp) as im:
                    if im.size != (720, 720) or im.format != 'WEBP':
                        gal_bad_img.append((p['id'], srcp, im.size, im.format))
            for c in cols:
                if not (c.get('name') and c.get('slug') and c.get('img') and c.get('swatch')):
                    gal_bad_schema.append((p['id'], 'color'))
                elif c['img'] not in g:
                    gal_bad_schema.append((p['id'], 'color-not-in-gallery'))
                elif c['img'] != p['photo']:
                    color_files.add(c['img'])
            for s in g:
                if '_life.webp' in s:
                    life_ids.add(p['id'])
                if '_color_' in s:
                    color_ids.add(p['id'])
            if any(c['img'] != p['photo'] for c in cols):
                color_ids.add(p['id'])
    check(not gal_bad_schema, f'v21: 전 상품 gallery(≥2·대표 원본 우선) · colors 스키마 정확 연결 (문제 {gal_bad_schema[:3]})')
    check(not gal_missing and not gal_bad_img, f'v31: 갤러리 이미지 파일 전수 존재 · 720×720 WebP (누락 {gal_missing[:2]} · 규격 {gal_bad_img[:2]})')
    check(len(life_ids) == 159 and len(color_ids) == 7 and len(color_files) == 14,
          f'v22: AI 라이프스타일 컷 전 상품 159종 · 색상 바리에이션 7종 × 추가 2색 = 14장 (life {len(life_ids)} · color products {len(color_ids)} · color files {len(color_files)})')
    bad_second = [p['id'] for key in ('baseSpecs', 'elecSpecs', 'adSpecs', 'luxurySpecs') for p in catalog[key]
                  if p['gallery'][1:2] != [f"assets/gallery/{p['id']}_life.webp"]]
    check(not bad_second, f'v31: 전 상품 gallery 2번째 슬라이드가 assets/gallery/{{id}}_life.webp (불일치 {bad_second[:3]})')
    detail_crops = [p['id'] for key in ('baseSpecs', 'elecSpecs', 'adSpecs', 'luxurySpecs') for p in catalog[key]
                    if any('_detail.' in u for u in p['gallery'])]
    check(len(detail_crops) == 0, f'v22: 갤러리에서 _detail.* 참조 0건 (남은 참조 {detail_crops[:3]})')
    gallery_files = sorted(f for f in os.listdir(os.path.join(ROOT, 'assets', 'gallery')) if f.endswith('.webp'))
    check(len(gallery_files) == 173 and not any('_detail.' in f for f in gallery_files)
          and sum(1 for f in gallery_files if f.endswith('_life.webp')) == 159,
          f'v31: assets/gallery/ = _life.webp 159장 + _color_*.webp 14장 = 173장 (실제 {len(gallery_files)}장)')
    check(all(p.get('gallery') and len(p['gallery']) >= 2 for key in ('baseSpecs', 'elecSpecs', 'adSpecs', 'luxurySpecs') for p in catalog[key]),
          'v22: 전 상품(159종) gallery 최소 2장 보장')


def run_data_js_fallback_tests():
    print('\n[2] data.js 내장 폴백 · sw.js v16 · index.html 로더')
    src = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
    i = src.find('const FALLBACK_CATALOG = ')
    j = src.find(';\n\n  const IS = {', i)
    check(i >= 0 and j > i, 'data.js에 FALLBACK_CATALOG 블록 존재')
    body = src[i + len('const FALLBACK_CATALOG = '):j]
    fallback = json.loads(body)
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    check(fallback == catalog, 'FALLBACK_CATALOG == catalog.json (폴백 스냅샷 동기화 상태)')
    check('fetch(\'catalog.json\'' in src and '__IS_CATALOG_OVERRIDE__' in src, 'data.js가 catalog.json fetch · 오버라이드 주입 지원')
    sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
    check("const CACHE_NAME = 'is-cache-v39';" in sw, 'sw.js CACHE_NAME is-cache-v39 · i18n.js 프리캐시')
    check("'./i18n.js'" in sw, 'sw.js 프리캐시 목록에 i18n.js 포함(v24)')
    check("'./catalog.json'" in sw and 'catalogNetworkFirst' in sw and "endsWith('/catalog.json')" in sw,
          'sw.js catalog.json 네트워크 우선(network-first) 전략 + 앱 셸 목록 포함')
    check(sw.find('catalogNetworkFirst') < sw.find("endsWith('/catalog.json')") + 200 and 'caches.match(CATALOG_URL' in sw,
          'sw.js 오프라인 시 캐시 폴백 경로 존재')
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    check(html.index('data.js') < html.index('js/app.js') and 'catalog.json' not in html,
          'index.html 스크립트 순서(data.js → js/app.js) 유지')
    check('src="i18n.js"' in html and html.index('src="i18n.js"') < html.index('src="data.js"') < html.index('src="js/app.js"'), 'index.html 스크립트 순서(i18n.js → data.js → js/*.js)')
    check('data-theme' in html, 'index.html 첫 페인트 전 테마 적용 스크립트 포함(v24)')
    app_entry = open(os.path.join(ROOT, 'js', 'app.js'), encoding='utf-8').read()
    state_src = open(os.path.join(ROOT, 'js', 'state.js'), encoding='utf-8').read()
    check('IS.ready' in app_entry and 'bindCatalogData' in state_src, 'v31: js/state.js가 카탈로그를 바인딩하고 js/app.js가 IS.ready 이후 시작')
    # v31: 모듈 분리 — 구 단일 app.js 제거 · 20개 역할별 모듈 · index.html/sw.js/src/modules.json 로드 순서 일치
    manifest = json.load(open(os.path.join(ROOT, 'src', 'modules.json'), encoding='utf-8'))
    import re as _re
    html_mods = _re.findall(r'<script src="(js/[a-z0-9-]+\.js)"></script>', html)
    sw_assets_part = sw[sw.find('const ASSETS = ['):sw.find('];', sw.find('const ASSETS = ['))]
    sw_mods = _re.findall(r"'\./(js/[a-z0-9-]+\.js)'", sw_assets_part)
    check(not os.path.isfile(os.path.join(ROOT, 'app.js')),
          'v31: 구 루트 app.js 제거(모듈 분리 완료)')
    check(len(manifest['loadOrder']) == 20 and manifest['loadOrder'] == html_mods == sw_mods,
          f'v31: 로드 순서 3자 일치 — src/modules.json {len(manifest["loadOrder"])}개 == index.html {len(html_mods)}개 == sw.js 프리캐시 {len(sw_mods)}개')
    mod_bad = [m for m in manifest['modules'] if not os.path.isfile(os.path.join(ROOT, m['file']))
               or 'function ' not in open(os.path.join(ROOT, m['file']), encoding='utf-8').read()]
    strict_bad = [m['file'] for m in manifest['modules'] if "'use strict';" not in open(os.path.join(ROOT, m['file']), encoding='utf-8').read()[:400]]
    check(not mod_bad and not strict_bad and all(m['lines'] < 1000 for m in manifest['modules']),
          f'v31: 역할별 모듈 {len(manifest["modules"])}개 존재 · 최대 {max(m["lines"] for m in manifest["modules"])}줄(≤1000) · 구 7,094줄 app.js 해소')
    # v31: 잔재 제거 — JOBS/calcPayroll · 미사용 함수/변수 · jobModal/jobId
    data_src = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
    js_all = '\n'.join(open(os.path.join(ROOT, m['file']), encoding='utf-8').read() for m in manifest['modules'])
    check(_re.search(r'\bJOBS\b', data_src) is None and 'calcPayroll' not in data_src and 'JOBS_WITH_PAY' not in data_src,
          'v31: data.js 구 자유 직업 선택 JOBS·JOBS_WITH_PAY·calcPayroll 제거')
    dead = ['STAGE_SECONDS', 'shippingAddressText', 'deliveryProgress', 'COUPON_SLOT_LABEL', 'productDisplayBest', 'rankBadgeHtml',
            'rankingBarHtml', 'scrollPlatformStripToActive', 'mallHomeTitle', 'mallHomeSub', 'mallSpecialStripHtml', 'currentJob',
            'state.jobId', 'state.jobModal']
    left = [d for d in dead if d in js_all]
    check(left == [], f'v31: 미사용·구버전 잔재 코드 제거(남은 것 {left})')
    # v31: WebP — 자산 491장 전부 .webp · 구 .jpg 잔여 0 · data.js 폴백도 WebP · 썸네일 참조 0건
    asset_exts = {}
    for sub in ('products', 'gallery', 'details'):
        for f in os.listdir(os.path.join(ROOT, 'assets', sub)):
            ext = os.path.splitext(f)[1].lower()
            asset_exts[ext] = asset_exts.get(ext, 0) + 1
    total_webp_mb = sum(os.path.getsize(os.path.join(ROOT, 'assets', sub, f)) for sub in ('products', 'gallery', 'details')
                        for f in os.listdir(os.path.join(ROOT, 'assets', sub)) if f.endswith('.webp')) / 1e6
    check(asset_exts.get('.webp') == 491 and '.jpg' not in asset_exts and total_webp_mb < 30,
          f'v31: 이미지 자산 491장 전부 WebP · 구 JPG 0장 · 이미지 총 용량 {total_webp_mb:.2f}MB(구 44.12MB)')
    check('.jpg' not in open(CATALOG_PATH, encoding='utf-8').read() and '.webp' in data_src
          and _re.search(r'assets/products/[a-z0-9_]+\.jpg', data_src) is None and _re.search(r'assets/(products|gallery|details)/[a-z0-9_]+\.jpg', js_all) is None,
          'v31: catalog.json·data.js·js/*.js 경로 참조 전부 WebP(구 .jpg 잔여 0)')
    check('is-cache-v39' in open(os.path.join(ROOT, 'i18n.js'), encoding='utf-8').read() and "APP_VERSION = 'v39'" in open(os.path.join(ROOT, 'i18n.js'), encoding='utf-8').read(),
          'v31: i18n.js APP_VERSION v39 · CACHE_VERSION is-cache-v39 동기화')


def run_loader_browser_tests():
    print('\n[3] 브라우저 로딩 (HTTP catalog.json fetch · file:// 내장 폴백)')
    from playwright.sync_api import sync_playwright
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=ROOT))
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    catalog_hash = sha256(CATALOG_PATH)
    with sync_playwright() as p:
        browser = p.chromium.launch(env=chromium_env())
        # --- HTTP: catalog.json fetch ---
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        errors, failed, reqs = [], [], []
        page.on('console', lambda m: errors.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        page.on('requestfailed', lambda r: failed.append(r.url))
        page.on('response', lambda r: reqs.append((r.url, r.status)))
        page.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load')
        page.wait_for_function("() => window.IS && document.querySelectorAll('[data-testid=\"product-card\"]').length >= 129", timeout=10000)
        info = page.evaluate("""async () => { await IS.ready; return {
            source: IS.catalogSource, base: IS.BASE_PRODUCTS.length, elec: IS.ELEC_PRODUCTS.length,
            ad: IS.AD_UNITS.length, lux: IS.LUXURY_PRODUCTS.length,
            cards: document.querySelectorAll('[data-testid="product-card"]').length,
            meta: IS.CATALOG_META.weekLabel, jobModal: !!document.querySelector('#job-layer, [data-testid="job-modal"]'), career: !!localStorage.getItem('careerState'),
            firstMeta: IS.CATALOG_META };
        }""")
        cat_reqs = [r for r in reqs if r[0].endswith('/catalog.json')]
        check(info['source'] == 'catalog.json', f"HTTP 로딩 시 IS.catalogSource == 'catalog.json' ({info['source']})")
        check(cat_reqs and all(s == 200 for _, s in cat_reqs), f'catalog.json 요청 200 ({cat_reqs[:2]})')
        check(info['base'] == 99 and info['elec'] == 30 and info['ad'] == 4 and info['lux'] == 26, 'HTTP 로딩 상품 수 99/30/4/26')
        check(info['cards'] == 129 and not info['jobModal'] and info['career'], f"피드 카드 129종 렌더링 · v30 자유 직업 선택 모달 없음 · careerState 기본값 저장 ({info['cards']}, jobModal={info['jobModal']}, career={info['career']})")
        check(info['meta'] == '2026년 12월 5주차', f"카탈로그 메타 표시: {info['meta']}")
        mod_reqs = [r for r in reqs if '/js/' in r[0]]
        check(len(mod_reqs) == 20 and all(s == 200 for _, s in mod_reqs), f'v31: js/*.js 모듈 20개 모두 200 로드 (실제 {len(mod_reqs)}개)')
        webp_info = page.evaluate("() => { const imgs = Array.from(document.querySelectorAll('img')); return { n: imgs.length, broken: imgs.filter(i => i.complete && i.naturalWidth === 0).length, first: (imgs[0] && imgs[0].getAttribute('src')) || '' }; }")
        check(webp_info['broken'] == 0 and webp_info['first'].endswith('.webp'), f"v31 HTTP: 이미지 깨짐 0건 · 첫 상품 사진 WebP: {webp_info}")
        check(not errors and not failed, f'콘솔 에러/경고 0 · 실패 요청 0 (errors={errors[:2]}, failed={failed[:2]})')
        page.close()

        # --- file://: 내장 폴백 ---
        page2 = browser.new_page(viewport={'width': 390, 'height': 844})
        errors2 = []
        page2.on('pageerror', lambda e: errors2.append(str(e)))
        page2.goto('file://' + os.path.join(ROOT, 'index.html'), wait_until='load')
        page2.wait_for_function("() => window.IS && document.querySelectorAll('[data-testid=\"product-card\"]').length >= 129", timeout=10000)
        info2 = page2.evaluate("""async () => { await IS.ready; return {
            source: IS.catalogSource, base: IS.BASE_PRODUCTS.length, elec: IS.ELEC_PRODUCTS.length,
            cards: document.querySelectorAll('[data-testid="product-card\"]').length,
            p1: IS.BASE_PRODUCTS[0].offers.length, luxOrder: IS.LUXURY_BRAND_ORDER.join(',') };
        }""")
        check(info2['source'] == 'embedded-fallback', f"file:// 로딩 시 IS.catalogSource == 'embedded-fallback' ({info2['source']})")
        check(info2['base'] == 99 and info2['elec'] == 30 and info2['cards'] == 129, 'file:// 폴백으로도 카탈로그 129종 렌더링')
        check(info2['luxOrder'] == 'belluton,chanelia,guccio,hermiss,sandomenico,miyazakiprime,tamraorchard,laduel,caspia,bangolson',
              f"폴백에서도 브랜드관 순서 복원: {info2['luxOrder']}")
        check(not errors2, f'file:// 페이지 에러 0 ({errors2[:2]})')
        page2.close()
        browser.close()
    httpd.shutdown()
    httpd.server_close()
    check(sha256(CATALOG_PATH) == catalog_hash, '브라우저 로딩 테스트가 catalog.json을 변경하지 않음')


def run_unit_tests():
    print('\n[4] 파이프라인 단위 테스트 (LLM JSON 파싱 · 플랜 · 변경분 검증)')
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    # JSON 파싱
    check(aiw.parse_llm_json('{"a": 1}') == {'a': 1}, 'parse_llm_json: 순수 JSON')
    check(aiw.parse_llm_json('```json\n{"a": 2}\n```') == {'a': 2}, 'parse_llm_json: 코드블록 JSON')
    check(aiw.parse_llm_json('설명입니다.\n{"a": 3}\n끝') == {'a': 3}, 'parse_llm_json: 앞뒤 설명이 섞여도 첫 JSON 객체 추출')
    bad_ok = False
    try:
        aiw.parse_llm_json('JSON 아님')
    except aiw.RuleError:
        bad_ok = True
    check(bad_ok, 'parse_llm_json: JSON이 아니면 RuleError')
    # 플랜
    plan = aiw.compute_plan(catalog)
    check(plan['retireCount'] == 6 and plan['generalNewCount'] == 6 and plan['generalExclusiveCount'] == 1,
          f"플랜 비전자: 풀 {len(plan['nonElecPoolIds'])}종 → 종료 {plan['retireCount']} · 신규 {plan['generalNewCount']} · 단독 {plan['generalExclusiveCount']}")
    check(plan['upgradeCount'] == 11 and plan['newElectronicsCount'] == 5 and plan['newElectronicsExclusiveCount'] == 3,
          f"플랜 전자기기: 풀 {len(plan['elecPoolIds'])}종 → 업그레이드 {plan['upgradeCount']} · 신규 {plan['newElectronicsCount']} · 번개 단독 {plan['newElectronicsExclusiveCount']}")
    check(0.08 <= plan['ratios']['nonElectronicsRetire'] <= 0.12 and 0.18 <= plan['ratios']['electronicsUpgrade'] <= 0.22
          and 0.08 <= plan['ratios']['electronicsNew'] <= 0.12,
          f"비율: 비전자 종료 {plan['ratios']['nonElectronicsRetire']:.1%} · 전자 업그레이드 {plan['ratios']['electronicsUpgrade']:.1%} · 전자 신규 {plan['ratios']['electronicsNew']:.1%}")
    check(abs(plan['ratios']['lightningExclusiveAfter'] - 0.5) <= 0.03, f"번개전자 단독 비율 목표 50% 유지: {plan['ratios']['lightningExclusiveAfter']:.1%}")
    check(all(not p.startswith('ots') for p in plan['nonElecPoolIds']) and 'p5' not in plan['nonElecPoolIds'],
          '모노옷장 라인(ots·모노옷장 브랜드)은 판매 종료 풀에서 제외(80% 단독 유지)')
    check(any(i.startswith('elec') for i in plan['elecPoolIds']) and 'p1' in plan['elecPoolIds'], '전자기기 풀에 테크 base + 번개전자 elec 포함')

    # 목 변경분 → 정규화 → 규칙 검증
    for date_str in ('2026-12-22', '2027-01-04'):
        import datetime as dt
        today = dt.date.fromisoformat(date_str)
        raw = aiw.mock_weekly_change(catalog, plan, today, seed=7)
        new_cat, applied = aiw.normalize_and_apply(catalog, raw, plan, today, 'mock')
        probs = aiw.validate_after(catalog, new_cat, plan)
        check(probs == [], f'mock 변경분({date_str}) 정규화·규칙 검증 통과 (문제 {probs[:3]})')
        check(len(applied['retired']) == plan['retireCount'] and len(applied['new_general']) == plan['generalNewCount']
              and len(applied['upgrades']) == plan['upgradeCount'] and len(applied['new_elec']) == plan['newElectronicsCount'],
              f'mock({date_str}) 개수: 종료 {len(applied["retired"])} · 신규 {len(applied["new_general"])} · 업그레이드 {len(applied["upgrades"])} · 신규가전 {len(applied["new_elec"])}')
        base_after, elec_after = new_cat['baseSpecs'], new_cat['elecSpecs']
        new_ids = [x['spec']['id'] for x in applied['new_general']] + [x['spec']['id'] for x in applied['new_elec']]
        check(all(re.match(r'^(p|elec)\d+$', i) for i in new_ids), f'mock({date_str}) 신규 id 형식(p/elec 접두 + 숫자): {new_ids}')
        check(len(base_after) == 99 and len(elec_after) == 35 and len(base_after) + len(elec_after) == 134,
              f'mock({date_str}) 갱신 후 수량: base {len(base_after)} · elec {len(elec_after)}')
        elec0 = {p['id']: p for p in catalog['elecSpecs'] + [x for x in catalog['baseSpecs'] if x['category'] == '테크']}
        up_ids = {u['id'] for u in applied['upgrades']}
        after_by_id = {p['id']: p for p in base_after + elec_after}
        # v38: 카탈로그에 이미 차세대(generation) 상품이 있어도 동작하도록 절대값 대신 이번 mock 변경분 기준으로 검사
        unchanged = [pid for pid in elec0 if pid not in up_ids and after_by_id.get(pid) == elec0[pid]]
        check(len(unchanged) == len(elec0) - plan['upgradeCount'],
              f'mock({date_str}) 전자기기 70% 유지: 변경 없음 {len(unchanged)}종 / 업그레이드 {len(up_ids)}종')
        gen_ok = [pid for pid in up_ids if after_by_id[pid].get('generation') == int(elec0[pid].get('generation') or 1) + 1]
        check(len(gen_ok) == plan['upgradeCount'] and all(after_by_id[pid].get('generation') >= 2 for pid in up_ids),
              f'mock({date_str}) 업그레이드 상품에 generation +1 부여({len(gen_ok)}종)')

    # 규칙 위반 거부
    import datetime as dt
    today = dt.date.fromisoformat('2026-12-22')
    raw = aiw.mock_weekly_change(catalog, plan, today, seed=7)
    def expect_rule_error(mutator, label):
        r = json.loads(json.dumps(raw))
        mutator(r)
        try:
            aiw.normalize_and_apply(catalog, r, plan, today, 'mock')
            check(False, f'{label} → RuleError여야 함')
        except aiw.RuleError:
            check(True, f'{label} → RuleError 차단')
    expect_rule_error(lambda r: r['retire'].pop(), '판매 종료 개수 부족')
    expect_rule_error(lambda r: r['newProducts'][0].__setitem__('brand', '아우라랩스'), '기존 브랜드 재사용')
    expect_rule_error(lambda r: [x.__setitem__('brand', '같은새브랜드') for x in r['newProducts'][:2]], '신규 브랜드 중복(1브랜드 1상품 위반)')
    expect_rule_error(lambda r: r['newProducts'][1].__setitem__('exclusivePlatform', 'coupbang') if r['newProducts'][1].get('exclusivePlatform') is None else r['newProducts'][0].__setitem__('exclusivePlatform', None), '일반 신상품 단독판매 개수 불일치')
    expect_rule_error(lambda r: r['upgrades'][0].__setitem__('id', 'lux1'), 'elecPool 밖 상품 업그레이드')
    expect_rule_error(lambda r: r['upgrades'][0].__setitem__('name', '다른브랜드 모델'), '업그레이드 name이 기존 브랜드로 시작하지 않음')
    expect_rule_error(lambda r: r['newElectronics'][0].__setitem__('category', '테크'), "신규 전자기기 category != '가전'")
    expect_rule_error(lambda r: r['newProducts'][0].__setitem__('category', '테크'), '신상품 카테고리가 종료 상품과 다름')


def run_file_op_tests():
    print('\n[5] 파일 유틸 단위 테스트 (폴백 동기화 · sw 범프 · 단종 이미지 정리)')
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    tmp = tempfile.mkdtemp(prefix='is-catalog-util-')
    try:
        # sync_data_js_fallback roundtrip
        djs = os.path.join(tmp, 'data.js')
        shutil.copy(os.path.join(ROOT, 'data.js'), djs)
        cat2 = json.loads(json.dumps(catalog))
        cat2['meta']['weekLabel'] = '테스트 주차'
        aiw.sync_data_js_fallback(djs, cat2)
        src = open(djs, encoding='utf-8').read()
        i = src.find('const FALLBACK_CATALOG = ')
        j = src.find(';\n\n  const IS = {', i)
        check(json.loads(src[i + len('const FALLBACK_CATALOG = '):j]) == cat2, 'sync_data_js_fallback: 폴백 스냅샷 재작성 일치')
        # bump_sw_cache
        swp = os.path.join(tmp, 'sw.js')
        shutil.copy(os.path.join(ROOT, 'sw.js'), swp)
        old, new = aiw.bump_sw_cache(swp, note='테스트 범프')
        swt = open(swp, encoding='utf-8').read()
        check(old == 'is-cache-v39' and new == 'is-cache-v40' and "const CACHE_NAME = 'is-cache-v40';" in swt and '테스트 범프' in swt,
              f'bump_sw_cache: {old} → {new}')
        # clean_unused_images
        fake = os.path.join(tmp, 'repo')
        os.makedirs(os.path.join(fake, 'assets', 'products'))
        os.makedirs(os.path.join(fake, 'assets', 'details'))
        shutil.copy(os.path.join(ROOT, 'data.js'), os.path.join(fake, 'data.js'))
        for stem in ('p1', 'zz99'):
            for sub in ('products', 'details'):
                Image.new('RGB', (8, 8), (200, 100, 50)).save(os.path.join(fake, 'assets', sub, f'{stem}.webp'), 'WEBP')
        deleted = aiw.clean_unused_images(fake, catalog, ['p1', 'zz99'])
        check(sorted(deleted) == ['assets/details/zz99.webp', 'assets/products/zz99.webp'], f'clean_unused_images: 참조 중인 p1은 보존 · 미참조 zz99만 삭제 {deleted}')
        check(os.path.isfile(os.path.join(fake, 'assets', 'products', 'p1.webp')) and not os.path.exists(os.path.join(fake, 'assets', 'products', 'zz99.webp')),
              'clean_unused_images: 파일 존재 상태 확인')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def run_dry_run_and_details_tests():
    print('\n[6] --dry-run 전체 파이프라인 · generate_details.py 연동 · 키 없음 skip')
    catalog_hash = sha256(CATALOG_PATH)
    data_hash = sha256(os.path.join(ROOT, 'data.js'))
    sw_hash = sha256(os.path.join(ROOT, 'sw.js'))
    tmp = tempfile.mkdtemp(prefix='is-dryrun-test-')
    try:
        env = dict(os.environ)
        env['IS_DETAILGEN_TMP'] = os.path.join(tmp, 'detailgen-tmp')
        proc = subprocess.run(
            [sys.executable, TOOL_PATH, '--dry-run', '--details-sample', '4', '--date', '2026-12-22',
             '--seed', '3', '--workdir', tmp],
            capture_output=True, text=True, env=env, timeout=240)
        out = proc.stdout + proc.stderr
        check(proc.returncode == 0, f'--dry-run 종료 코드 0 (rc={proc.returncode}) {out[-300:] if proc.returncode else ""}')
        work = os.path.join(tmp, '2026-12-22')
        report_path = os.path.join(work, 'dry-run-report.json')
        check(os.path.isfile(report_path), '--dry-run 리포트(dry-run-report.json) 생성')
        if os.path.isfile(report_path):
            report = json.load(open(report_path, encoding='utf-8'))
            check(report['dryRun'] is True and report['images'] == 22 and report['detailsChecked'] == 4,
                  f"--dry-run 산출: 이미지 {report['images']}장 · 상세 확인 {report['detailsChecked']}장 · 종료 {len(report['retired'])} · 업글 {len(report['upgrades'])} · 신규가전 {len(report['newElectronics'])}")
            check(len(report['newProducts']) == 6 and len(report['upgrades']) == 11 and len(report['newElectronics']) == 5,
                  '--dry-run 변경 규모: 신규 6 · 업그레이드 11 · 신규 가전 5')
        staged_cat = os.path.join(work, 'catalog.json')
        check(os.path.isfile(staged_cat), '--dry-run 임시 catalog.json 생성')
        if os.path.isfile(staged_cat):
            sc = json.load(open(staged_cat, encoding='utf-8'))
            check(aiw.validate_catalog(sc) == [], '--dry-run 임시 catalog.json 규칙 검증 통과')
            check(sc['meta']['updatedAt'] == '2026-12-22' and sc['meta']['weekLabel'].endswith('주차'), f"--dry-run meta 갱신: {sc['meta']['weekLabel']} · {sc['meta']['updatedAt']}")
            new_ids = report['newProducts'] + report['newElectronics']
            photos = [os.path.join(work, 'products', f'{i}.webp') for i in new_ids + report['upgrades']]
            bad = []
            for fp in set(photos):
                if not os.path.isfile(fp):
                    bad.append(os.path.basename(fp))
                    continue
                with Image.open(fp) as im:
                    if im.size != (720, 720) or im.format != 'WEBP':
                        bad.append((os.path.basename(fp), im.size, im.format))
            check(not bad, f'--dry-run 목 이미지 전부 720×720 WebP (문 {len(set(photos))}장 · 불량 {bad[:3]})')
            details = [os.path.join(work, 'details', f'{i}.webp') for i in report['newProducts'][:4]]
            d_ok = []
            for fp in details:
                if os.path.isfile(fp):
                    with Image.open(fp) as im:
                        d_ok.append((im.width, im.height, im.format))
            check(len(d_ok) == 4 and all(w == 700 and h >= 1200 and fmt == 'WEBP' for w, h, fmt in d_ok),
                  f'--dry-run 상세 설명 이미지 4장(700px 폭 · 세로형 · WebP): {d_ok}')
        check(sha256(CATALOG_PATH) == catalog_hash and sha256(os.path.join(ROOT, 'data.js')) == data_hash and sha256(os.path.join(ROOT, 'sw.js')) == sw_hash,
              '--dry-run은 저장소 파일(catalog.json · data.js · sw.js)을 변경하지 않음')

        # generate_details.py: 새 id(기존 content 사전에 없는 id)도 4개 템플릿 모두 생성되는지
        tmp2 = os.path.join(tmp, 'gen')
        os.makedirs(os.path.join(tmp2, 'photos'))
        cat3 = json.loads(json.dumps(json.load(open(CATALOG_PATH, encoding='utf-8'))))
        synth = [
            {'id': 'p901', 'photo': 'assets/products/p901.webp', 'brand': '테스트웨어', 'name': '테스트웨어 오버핏 셔츠 재킷', 'category': '패션', 'msrp': 129000, 'street': 79000, 'shape': 'jacket', 'palette': ['#64748b', '#e2e8f0'], 'tagline': '코튼 100% · 데일리 재킷', 'tags': ['무료배송', '신상'], 'badge': '신상', 'rating': 4.6, 'reviews': 120, 'anchor': 0, 'src': 'p61'},
            {'id': 'p902', 'photo': 'assets/products/p902.webp', 'brand': '테스트팜', 'name': '테스트팜 유기농 현미칩 12봉', 'category': '식품', 'msrp': 29000, 'street': 17900, 'shape': 'chips', 'palette': ['#f59e0b', '#fde68a'], 'tagline': '현미 100% · 무설탕', 'tags': ['무료배송', '신상'], 'badge': '신상', 'rating': 4.6, 'reviews': 120, 'anchor': 0, 'src': 'p71'},
            {'id': 'p903', 'photo': 'assets/products/p903.webp', 'brand': '테스트홈', 'name': '테스트홈 무선 미니 청소기', 'category': '리빙', 'msrp': 89000, 'street': 55000, 'shape': 'handvac', 'palette': ['#0f766e', '#99f6e4'], 'tagline': '흡입력 12000Pa · 30분', 'tags': ['무료배송', '신상'], 'badge': '신상', 'rating': 4.6, 'reviews': 120, 'anchor': 0, 'src': 'p81'},
            {'id': 'elec901', 'photo': 'assets/products/elec901.webp', 'brand': '테스트전자', 'name': '테스트전자 스마트 공기청정기 60㎡', 'category': '가전', 'msrp': 790000, 'street': 590000, 'tagline': 'H13 헤파필터 · 60㎡ · 25dB', 'specs': ['H13 헤파필터', '60㎡ 커버', '25dB 저소음', 'PM2.5 센서'], 'energy': '에너지 1등급', 'perf': '정화 9.0', 'badge': '신상', 'rating': 4.7, 'reviews': 210, 'exclusivePlatform': 'lightning', 'anchor': 0, 'src': 'elec21'},
        ]
        synth_cat = os.path.join(tmp2, 'catalog.json')
        for s in synth:
            src = s.pop('src')
            shutil.copy(os.path.join(ROOT, 'assets', 'products', f'{src}.webp'), os.path.join(tmp2, 'photos', f"{s['id']}.webp"))
            if s['id'].startswith('elec'):
                cat3['elecSpecs'].append(s)
            else:
                cat3['baseSpecs'].append(s)
        json.dump(cat3, open(synth_cat, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        env2 = dict(env)
        env2['IS_DETAILGEN_TMP'] = os.path.join(tmp2, 'detailgen-tmp')
        gd = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'generate_details.py'), '--only', 'p901,p902,p903,elec901',
                             '--catalog', synth_cat, '--photo-dir', os.path.join(tmp2, 'photos'), '--out', os.path.join(tmp2, 'details'), '--keep-html'],
                            capture_output=True, text=True, env=env2, timeout=180)
        check(gd.returncode == 0, f'generate_details.py 새 id 4종(기존 사전에 없음) 실행 성공 {gd.stderr[-200:] if gd.returncode else ""}')
        fam = {m.group(1): m.group(2) for m in re.finditer(r'\[\s*\d+/\d+\]\s+(\S+)\s+(\S+)', gd.stdout)}
        check(fam.get('p901') == 'fashion' and fam.get('p902') == 'food' and fam.get('p903') == 'beauty' and fam.get('elec901') == 'tech',
              f'generate_details.py 템플릿 폴백 패밀리: {fam}')
        det_ok = all(os.path.isfile(os.path.join(tmp2, 'details', f'{i}.webp')) for i in ('p901', 'p902', 'p903', 'elec901'))
        check(det_ok, 'generate_details.py 새 id 상세 이미지(WebP) 4장 생성')
        # v23: 새로 만드는 상세 설명 이미지 HTML 4개 템플릿 모두 가상 브랜드 로고(엠블럼)·한/영 워드마크·무드 섹션을 포함
        sys.path.insert(0, os.path.join(ROOT, 'tools'))
        from detailgen import brand as _B
        tmpl_dir = os.path.join(tmp2, 'detailgen-tmp')
        brand_probe = {'p901': ('패션', '테스트웨어'), 'p902': ('식품', '테스트팜'), 'p903': ('리빙', '테스트홈'), 'elec901': ('가전', '테스트전자')}
        html_bad = []
        for i, (cat_i, brand_i) in brand_probe.items():
            fp = os.path.join(tmpl_dir, f'{i}.html')
            if not os.path.isfile(fp):
                html_bad.append((i, 'no-html')); continue
            h = open(fp, encoding='utf-8').read()
            bi = _B.brand_identity({'brand': brand_i, 'category': cat_i})
            need = ['data-testid="brand-identity"', 'data-testid="brand-emblem-svg"', 'data-testid="brand-mood-banner"',
                    'data-testid="brand-story"', f'data-brand="{brand_i}"', bi['brand_en'], f'data-monogram="{bi["monogram"]}"']
            if not all(t in h for t in need) or '.brand-id .bid-banner' not in h:
                html_bad.append((i, [t for t in need if t not in h]))
        check(not html_bad, f'v23: generate_details.py 상세 HTML 4종(패션·식품·뷰티/리빙·테크)에 가상 브랜드 로고 엠블럼 SVG·한/영 워드마크·무드 배너·스토리 자동 포함 (문제 {html_bad[:2]})')

        # API 키가 없으면 안내 로그만 남기고 정상 종료(skip)
        env3 = {k: v for k, v in os.environ.items() if k not in ('OPENAI_API_KEY', 'GEMINI_API_KEY')}
        sk = subprocess.run([sys.executable, TOOL_PATH], capture_output=True, text=True, env=env3, timeout=60)
        check(sk.returncode == 0 and '[skip]' in sk.stdout and ('OPENAI_API_KEY' in sk.stdout and 'GEMINI_API_KEY' in sk.stdout),
              f'키 미등록 시 [skip] 안내 후 종료 코드 0: rc={sk.returncode} · {sk.stdout.strip()[:120]}')
        check(sha256(CATALOG_PATH) == catalog_hash, '키 미등록 skip 실행은 저장소를 변경하지 않음')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def run_brand_identity_tests():
    print('\n[7] v23: 가상 브랜드 로고·워드마크·무드 — 상세 이미지 템플릿 · AI 이미지 프롬프트 · 목 이미지 배지')
    import datetime
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    from detailgen import brand as B
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))

    probe = {'brand': '아우라랩스', 'category': '테크', 'palette': ['#4f46e5', '#c7d2fe']}
    bi = B.brand_identity(probe)
    bi2 = B.brand_identity(probe)
    check(bi == bi2 and bi['monogram'] == '아' and bi['brand_en'] == 'AURARAEPSEU' and bi['category_en'] == 'TECH LAB'
          and bi['palette'] == ['#4f46e5', '#c7d2fe'] and bi['mood'] and bi['story'].startswith('아우라랩스는'),
          f"v23: brand_identity 결정적 — 모노그램 '{bi['monogram']}' · 영문 워드마크 {bi['brand_en']} · 무드 '{bi['mood']}' · 팔레트 {bi['palette']}")
    bi_food = B.brand_identity({'brand': '바삭팩토리', 'category': '식품'})
    check(bi_food['monogram'] == '바' and bi_food['brand_en'] == 'BASAKPAEKTORI' and bi_food['category_en'] == 'GOURMET SELECT'
          and bi_food['palette'] == B.CATEGORY_MOOD['식품']['palette'] and bi_food['story'].startswith('바삭팩토리는'),
          f"v23: 팔레트 없는 상품도 카테고리 기본 팔레트·무드 자동 배정: {bi_food['brand_en']} · {bi_food['palette']} · {bi_food['story']}")

    bh = B.brand_identity_html(probe)
    need = ['data-testid="brand-identity"', 'data-testid="brand-emblem-svg"', 'data-testid="brand-mood-banner"',
            'data-testid="brand-story"', 'data-brand="아우라랩스"', 'data-brand-en="AURARAEPSEU"', 'data-monogram="아"',
            'AURARAEPSEU', '#4f46e5', '#c7d2fe', 'bid-palette', 'TECH LAB']
    check(all(t in bh for t in need) and '<svg' in bh and '</svg>' in bh,
          f'v23: brand_identity_html — SVG 로고 엠블럼·모노그램·한/영 워드마크·무드 배너·스토리·팔레트 스와치 포함({len(bh)}자)')
    tpl_src = open(os.path.join(ROOT, 'tools', 'detailgen', 'templates.py'), encoding='utf-8').read()
    check(tpl_src.count("brand_block = B.brand_identity_html(p, d.get('brand_id'))") == 4 and tpl_src.count('{brand_block}') == 4
          and '{BASE_CSS}{B.BRAND_CSS}{css}' in tpl_src,
          'v23: 상세 템플릿 4종(패션·뷰티/리빙·테크·식품) 모두 브랜드 아이덴티티 섹션 + 공용 BRAND_CSS 적용')

    # AI 상품 사진 프롬프트(신규·업그레이드)와 주간 LLM 프롬프트
    pn = aiw.image_prompt_new({'brand': '테스트웨어', 'name': '테스트웨어 오버핏 셔츠 재킷', 'category': '패션', 'tagline': '코튼 100% · 데일리 재킷', 'palette': ['#64748b', '#e2e8f0']})
    pu = aiw.image_prompt_upgrade({'name': '아우라랩스 무선헤드폰 2', 'tagline': 'ANC 2세대'},
                                  {'brand': '아우라랩스', 'name': '아우라랩스 무선헤드폰', 'category': '테크', 'palette': ['#6366f1', '#c7d2fe']})
    check(all(t in pn for t in ['테스트웨어', '#64748b', '#e2e8f0', '모노그램', '워드마크', '실존 브랜드', '무드'])
          and all(t in pu for t in ['아우라랩스', '#6366f1', '모노그램', '워드마크', '실존 브랜드', '무드']),
          'v23: AI 상품 사진 프롬프트(신규·업그레이드)에 가상 브랜드 팔레트·무드·패키징 워드마크/모노그램 로고 방향 포함(실존 브랜드 모방 금지)')
    plan = aiw.compute_plan(catalog)
    weekly = aiw.build_prompt(catalog, plan, datetime.date(2026, 12, 23))
    check('워드마크' in weekly and '모노그램' in weekly and '실존 브랜드' in weekly and '팔레트' in weekly and '브랜드 무드' in weekly,
          'v23: 주간 LLM 프롬프트 규칙 5에 가상 브랜드 워드마크·모노그램·팔레트·무드 지시 반영')

    # --dry-run 목 이미지: brand 지정 시 가상 브랜드 로고 배지(팔레트 모노그램) 그려 넣음
    base = open(os.path.join(ROOT, 'assets', 'products', 'p1.webp'), 'rb').read()
    m_plain = aiw.mock_image(pn, None, 'seed-x', base_photo=base)
    m_brand = aiw.mock_image(pn, None, 'seed-x', base_photo=base, brand={'brand': '테스트웨어', 'category': '패션', 'palette': ['#64748b', '#e2e8f0']})
    raw_b = Image.open(io.BytesIO(m_brand))
    fmt_b, size_b = raw_b.format, raw_b.size
    im_b = raw_b.convert('RGB')
    im_p = Image.open(io.BytesIO(m_plain)).convert('RGB')
    px_b, px_p = im_b.getpixel((32, 32)), im_p.getpixel((32, 32))
    check(size_b == (720, 720) and fmt_b == 'WEBP' and m_brand != m_plain
          and abs(px_b[0] - 100) < 30 and abs(px_b[1] - 116) < 30 and abs(px_b[2] - 139) < 30 and px_p != px_b,
          f'v23: --dry-run 목 이미지도 brand 지정 시 팔레트(#64748b) 모노그램 로고 배지 그려 넣음 (배지 픽셀 {px_b} vs 원본 {px_p})')

    # 실제 카탈로그 상품 아이덴티티가 원가/팔레트와 일관됨
    p1 = next(p for p in catalog['baseSpecs'] if p['id'] == 'p1')
    bi_p1 = B.brand_identity(p1)
    check(bi_p1['brand'] == p1['brand'] and bi_p1['palette'] == (p1.get('palette') or bi_p1['palette'])[:2]
          and bi_p1['monogram'] == p1['brand'][0],
          f"v23: 기존 상품 p1({p1['brand']})도 같은 규칙으로 로고·무드 계산: {bi_p1['monogram']} · {bi_p1['brand_en']} · {bi_p1['mood']}")


def run_rebrand_tests():
    print('\n[8] v32 상표 안전 리브랜딩 — 옛 브랜드/문구 0건 · 새 이름/심볼/모노그램 · 캐시 v32')
    banned = ['쿠빵', 'Coupbang', 'COUPBANG', '초록장터', 'Nava Shop', 'NAVA SHOP', '네이버', '로켓', 'Rocket', 'rocket',
              'ロケット', 'cohete', '12번지', '옷신사', 'Otsinsa', 'OOTSINSA', '알리바나', 'Alibana', 'ALIBANA',
              '벨루통', 'BELLUTON', '샤넬리아', 'CHANELIA', '구치오', 'GUCCIO', '에르미스', 'HERMISS',
              '방앤올슨', 'BANG & OLSON', '라뒤엘', 'LADUEL', '홀스빗', '발로나', '캉봉', '스트루어', '에르블랑']
    files = [os.path.join(ROOT, n) for n in ('catalog.json', 'data.js', 'i18n.js', 'index.html', 'styles.css', 'sw.js', 'README.md')]
    for d in ('js', 'docs', 'src', 'tools', 'tools/detailgen'):
        for n in sorted(os.listdir(os.path.join(ROOT, d))):
            p = os.path.join(ROOT, d, n)
            if os.path.isfile(p) and os.path.splitext(n)[1].lower() in ('.js', '.md', '.py', '.json', '.html'):
                files.append(p)
    hits = []
    for p in files:
        s = open(p, encoding='utf-8', errors='ignore').read()
        # v32 스크린샷 파일명(119-v32-dawnbox-rocket-removed.png)은 계획서 지정 이름이라 검사에서 제외
        s = s.replace('119-v32-dawnbox-rocket-removed.png', '')
        for t in banned:
            if t in s:
                hits.append((os.path.relpath(p, ROOT), t))
    check(hits == [], f'v32: 카탈로그·앱·문서·도구에 옛 상표/문구 0건 (남은 것 {hits[:5]})')
    ih = open(os.path.join(ROOT, 'i18n.js'), encoding='utf-8').read()
    ok_names = all(x in ih for x in ["'platform.coupbang': '새빵'", "'platform.coupbang': 'DawnBox'", "'platform.nava': '풀마켓'",
                                     "'platform.nava': 'Leaf Market'", "'platform.12st': '타임픽'", "'platform.12st': 'TimePick'",
                                     "'platform.otsinsa': '모노옷장'", "'platform.otsinsa': 'MonoCloset'", "'platform.alibana': '직구포트'",
                                     "'platform.alibana': 'JikguPort'"])
    check(ok_names and ih.count("'platform.12st': 'TimePick'") == 3,
          'v32: i18n.js 4개국어 플랫폼 표시명 — 새빵/DawnBox · 풀마켓/Leaf Market · 타임픽/TimePick · 모노옷장/MonoCloset · 직구포트/JikguPort')
    ds = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
    check("symbol: 'bun'" in ds and "emoji: '🥐'" in ds and "symbol: 'leaf'" in ds and "emoji: '🌿'" in ds
          and "symbol: 'clock'" in ds and "symbol: 'plane'" in ds and '>12</text>' not in ds
          and 'M10.5 24V10.2L23.3 24V10.2' not in ds and "name: '새빵'" in ds and "en: 'DawnBox'" in ds
          and "name: '풀마켓'" in ds and "name: '타임픽', en: 'TimePick'" in ds,
          'v33: 로고 — 새빵 빵(bun·🥐) 심볼 복원 · 풀마켓 잎사귀(leaf·🌿) 전용(돋보기·구 N 자형 0) · 타임픽 시계 · 직구포트 비행기')
    check('M8.8 21.6h16.4v5.8H8.8z' not in ds and '<circle cx="14.6" cy="14.6" r="7"' not in ds
          and 'M10.5 18.6a7.8 7.8 0 1 1 2.8 5.9' in ds,
          'v33: v32 해+상자·돋보기 SVG 제거 · v31 빵(bun) SVG 경로 그대로 복원 확인')
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    h = catalog['luxuryHouses']
    houses = {k: (h[k]['name'], h[k]['en'], h[k]['monogram']) for k in ('belluton', 'chanelia', 'guccio', 'hermiss', 'bangolson', 'laduel')}
    exp = {'belluton': ('메종 로르', 'MAISON LAURE', 'L'), 'chanelia': ('아틀리에 느와르', 'ATELIER NOIR', 'A'),
           'guccio': ('벨라 피오레', 'BELLA FIORE', 'F'), 'hermiss': ('살롱 오르', "SALON D'OR", 'O'),
           'bangolson': ('노르드 사운드', 'NORD SOUND', 'N'), 'laduel': ('메종 슈크레', 'MAISON SUCRE', 'S')}
    check(houses == exp, f'v32: 명품관 6곳 오리지널 이름·영문·모노그램 — {houses}')
    lux_names = [p['name'] + '|' + p['brand'] + '|' + p['tagline'] for p in catalog['luxurySpecs']]
    check(all(any(b in n for n in lux_names) for b in ['메종 로르', '아틀리에 느와르', '벨라 피오레', '살롱 오르', '노르드 사운드', '메종 슈크레'])
          and not any(x in ' '.join(lux_names) for x in ['루이비통', '샤넬 ', '구찌', '에르메스', '뱅앤올룹슨']),
          'v32: 명품 26종 상품명·brand·tagline에 새 하우스 이름 일관 반영')
    ots_names = [p['name'] for p in catalog['baseSpecs'] if p.get('brand') == '모노옷장']
    check(len(ots_names) == 15 and all(n.startswith('모노옷장 ') for n in ots_names),
          f'v32: 모노옷장 의류 15종 brand·상품명 접두어 교체 ({len(ots_names)}종)')
    check("const CACHE_NAME = 'is-cache-v39';" in open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
          and catalog['meta']['catalogVersion'] == 'v38' and catalog['meta']['updatedBy'] == 'handoff-v38'
          and catalog['meta']['updatedAt'] == '2026-12-28',
          'v32: sw.js is-cache-v39 · catalog meta v38 / handoff-v38 · updatedAt 2026-12-28')
    monos = [h[k]['monogram'] for k in ('belluton', 'chanelia', 'guccio', 'hermiss', 'bangolson', 'laduel')]
    check(len(set(monos)) == 6, f'v32: 새 명품관 6곳 모노그램 서로 중복 없음 {monos}')


def run_v33_tests():
    print('\n[9] v33 직구포트(alibana) 해외직구 전용화 · 새빵/풀마켓 리네임·로고')
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    specs = catalog['baseSpecs'] + catalog['elecSpecs']
    by_id = {p['id']: p for p in specs}
    resolved = {p['id']: aiw.resolve_platforms_spec(p) for p in specs}
    alibana_ids = sorted(i for i, pl in resolved.items() if 'alibana' in pl)
    overseas_ids = sorted(p['id'] for p in specs if p.get('overseas') is True)
    check(len(alibana_ids) == 41 and set(alibana_ids) == set(overseas_ids),
          f'v33: 직구포트 입점 {len(alibana_ids)}종 == 해외직구(overseas) {len(overseas_ids)}종 (전부 해외직구)')
    non_ov = [i for i in alibana_ids if by_id[i].get('overseas') is not True]
    check(non_ov == [], f'v33: 직구포트(alibana) 입점 상품 중 해외직구가 아닌 것 0건 (위반 {non_ov[:5]})')
    excl_ali = [p['id'] for p in specs if p.get('exclusivePlatform') == 'alibana']
    check(excl_ali == ['p70'] and by_id['p70'].get('overseas') is True,
          f'v33: exclusivePlatform=alibana 상품은 모두 해외직구 (p70 오드트렁크 하드 캐리어): {excl_ali}')
    orphan = [i for i, pl in resolved.items() if not pl]
    check(orphan == [], f'v33: 고아 상품(입점 몰 0개) 0건 (위반 {orphan[:5]})')
    no_other = [i for i, pl in resolved.items() if i not in alibana_ids
                and not any(x in ('coupbang', 'nava', '12st', 'otsinsa', 'lightning', 'dept') for x in pl)]
    check(no_other == [], f'v33: 직구포트 제외 상품은 모두 다른 오픈마켓 1곳 이상 입점 (위반 {no_other[:5]})')
    ban = ['완도', '돌미역', '된장', '닭가슴살', '두유', '누룽지', '블루베리', '제주 말차', '흑임자', '참숯',
           '수건', '수저', '옷걸이', '건조대', '화분', '프라이팬', '머그컵', '인체공학 의자', '트롤리', '선풍기',
           '무드등', '담요', '샤워기', '도예가', '콤부차', '견과류', '드립백', '탄산수']
    domestic_in_ali = [i for i in alibana_ids
                       if any(w in (by_id[i].get('name', '') + ' ' + by_id[i].get('tagline', '')) for w in ban)]
    check(domestic_in_ali == [], f'v33: 직구포트에 국내 특산물·국내 전용 상품 0건 (위반 {domestic_in_ali[:5]})')
    bad_explicit = [p['id'] for p in specs if p.get('overseas') is not True and 'alibana' in (p.get('platforms') or [])]
    check(bad_explicit == [], f'v33: 비해외직구 상품의 platforms에 alibana 0건 (위반 {bad_explicit[:5]})')
    domestic_new = [{'id': f'gen-dom-{k}', 'name': f'새봄 데일리 상품 {k}', 'category': c, 'anchor': k % 4}
                    for k, c in enumerate(['테크', '패션', '식품', '리빙', '가전'] * 10)]
    check(all('alibana' not in aiw.resolve_platforms_spec(s) for s in domestic_new),
          'v33: 실시간 생성(시드 분포) 국내 신상품 50개 시뮬레이션 전부 직구포트 제외')
    sample_over = {'id': 'ov-test', 'name': '해외 직구 테스트 상품', 'category': '테크', 'overseas': True, 'anchor': 0}
    check('alibana' in aiw.resolve_platforms_spec(sample_over), 'v33: overseas 상품은 시드 분포에서도 직구포트에 반드시 입점')
    data_src = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
    check("spec.overseas === true" in data_src and "basePool.filter((id) => id !== 'alibana')" in data_src and 'overseas: false' in data_src,
          'v33: data.js resolvePlatforms — 비해외 상품 alibana 풀 제외 · 생성 상품 overseas=false')
    det_src = open(os.path.join(ROOT, 'js', 'detail-ui.js'), encoding='utf-8').read()
    check('function overseasNoticeHtml' in det_src and 'overseas-notice' in det_src and "offer.pid === 'alibana'" in det_src,
          'v33: 상품 상세에 직구포트 해외직구 안내 카드(overseas-notice)')
    mall_src = open(os.path.join(ROOT, 'js', 'mall-ui.js'), encoding='utf-8').read()
    check('overseas-strip' in mall_src and "pid === 'alibana'" in mall_src,
          'v33: 직구포트 목록 상단 해외직구 전용 안내 스트립(overseas-strip)')
    del_src = open(os.path.join(ROOT, 'delivery.js'), encoding='utf-8').read()
    check('function isOverseasOrder' in del_src and "order.platform === 'alibana'" in del_src
          and "order.routeType === 'overseas'" in del_src and 'isOverseasOrder(order)' in del_src,
          'v33: delivery.js — 직구포트 주문은 항상 해외 경로(항공+통관), routeType/overseas도 동일 처리')
    pay_src = open(os.path.join(ROOT, 'js', 'pay.js'), encoding='utf-8').read()
    cart_src = open(os.path.join(ROOT, 'js', 'cart.js'), encoding='utf-8').read()
    ord_src = open(os.path.join(ROOT, 'js', 'orders.js'), encoding='utf-8').read()
    check("routeType: offer.pid === 'alibana' ? 'overseas' : 'domestic'" in pay_src
          and "routeType: pid === 'alibana' ? 'overseas' : 'domestic'" in cart_src
          and "order.routeType === 'overseas'" in ord_src,
          'v33: 주문 생성 시 routeType/overseas 저장 · 주문내역 해외직배송 배지 연동')
    ih = open(os.path.join(ROOT, 'i18n.js'), encoding='utf-8').read()
    ov_keys = ['overseas.badge', 'overseas.title', 'overseas.item1', 'overseas.item2', 'overseas.item3',
               'overseas.benefit', 'overseas.stripTitle', 'overseas.stripDesc']
    check(all(ih.count(f"'{k}':") == 4 for k in ov_keys), 'v33: i18n.js 해외직구 안내 문구 4개국어(ko/en/ja/es) 완비')
    css = open(os.path.join(ROOT, 'styles.css'), encoding='utf-8').read()
    check('.overseas-notice' in css and '.overseas-strip' in css and 'html[data-theme="dark"] .overseas-notice' in css,
          'v33: 해외직구 안내 카드·스트립 라이트/다크 스타일')
    check('alibana' not in aiw.OPEN_MARKETS and aiw.OVERSEAS_MARKET == 'alibana',
          f'v33: 주간 도구 OPEN_MARKETS(일반 신상품)={aiw.OPEN_MARKETS} — alibana 제외')
    plan = aiw.compute_plan(catalog)
    import datetime as _dt
    mock = aiw.mock_weekly_change(catalog, plan, _dt.date(2026, 12, 28), seed=0)
    new_ali = [x['name'] for x in mock['newProducts'] if x.get('exclusivePlatform') == 'alibana'] \
        + [x['name'] for x in mock['newElectronics'] if 'alibana' in (x.get('platforms') or [])]
    check(new_ali == [], f'v33: 주간 mock 신상품에는 직구포트(alibana) 입점 0건 (위반 {new_ali[:3]})')

    # 새빵/풀마켓 리네임 잔존 0건 (문자열 분할로 테스트 파일 자체는 제외)
    old_names = ['새벽' + '상자', '풀' + '잎' + '마켓', '풀' + '잎']
    files = [os.path.join(ROOT, n) for n in ('catalog.json', 'data.js', 'i18n.js', 'index.html', 'styles.css', 'sw.js', 'README.md')]
    for d in ('js', 'docs', 'src', 'tools', 'tools/detailgen', 'tests'):
        for n in sorted(os.listdir(os.path.join(ROOT, d))):
            p = os.path.join(ROOT, d, n)
            if os.path.isfile(p) and os.path.splitext(n)[1].lower() in ('.js', '.md', '.py', '.json', '.html'):
                files.append(p)
    residual = []
    for p in files:
        s = open(p, encoding='utf-8', errors='ignore').read()
        for t in old_names:
            if t in s:
                residual.append((os.path.relpath(p, ROOT), t))
    check(residual == [], f'v33: 옛 몰 이름 잔존 0건 (남은 것 {residual[:5]})')
    check("'platform.coupbang': '새빵'" in ih and "'platform.nava': '풀마켓'" in ih
          and ih.count("'platform.coupbang': '새빵'") == 1 and ih.count("'platform.nava': '풀마켓'") == 1,
          'v33: i18n.js 한국어 표시명 새빵 · 풀마켓')
    shell_src = open(os.path.join(ROOT, 'js', 'shell.js'), encoding='utf-8').read()
    check("emoji: '🥐'" in data_src and "emoji: '🌿'" in data_src and '🌿' in shell_src and '🥐' in shell_src,
          'v33: 새빵 🥐(복원) · 풀마켓 🌿 이모지 적용')


def run_v35_tests():
    print('\n[10] v35 스토어 출시 전 약관·배너 정리 · 새 앱 아이콘(ㅅ 3개 삼각형)')
    files = [os.path.join(ROOT, n) for n in ('catalog.json', 'data.js', 'i18n.js', 'index.html', 'styles.css', 'sw.js', 'README.md')]
    for d in ('js', 'docs', 'src', 'tools', 'tools/detailgen'):
        for n in sorted(os.listdir(os.path.join(ROOT, d))):
            p = os.path.join(ROOT, d, n)
            if os.path.isfile(p) and os.path.splitext(n)[1].lower() in ('.js', '.md', '.py', '.json', '.html', '.css', '.txt'):
                files.append(p)
    ad_hits, par_hits = [], []
    banned_parody = ['패러디', 'parody', 'Parody', 'パロディ', 'parodia', 'Parodia']
    for p in files:
        s = open(p, encoding='utf-8', errors='ignore').read()
        if 'adchoices' in s.lower():
            ad_hits.append(os.path.relpath(p, ROOT))
        for w in banned_parody:
            if w in s:
                par_hits.append((os.path.relpath(p, ROOT), w))
    check(ad_hits == [], f'v35: 앱·문서·도구에 Google 상표 AdChoices 문구 0건 (남은 파일 {ad_hits[:5]})')
    check(par_hits == [], f'v35: 앱·문서·도구에 패러디/parody 4개국어 문구 0건 (남은 것 {par_hits[:5]})')

    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    check(catalog['luxuryZones']['boutique']['sub'] == '4개 오리지널 메종'
          and catalog['meta']['catalogVersion'] == 'v38' and catalog['meta']['updatedBy'] == 'handoff-v38'
          and catalog['meta']['updatedAt'] == '2026-12-28',
          f"v35/v36: catalog.json luxuryZones.boutique.sub '{catalog['luxuryZones']['boutique']['sub']}' · meta v38/handoff-v38/2026-12-28")

    ih = open(os.path.join(ROOT, 'i18n.js'), encoding='utf-8').read()
    check(ih.count("'dept.zone.boutique.sub':") == 4 and "'dept.zone.boutique.sub': '4개 오리지널 메종'" in ih
          and "'dept.zone.boutique.sub': '4 original maisons'" in ih and "'dept.zone.boutique.sub': '4つのオリジナル・メゾン'" in ih
          and "'dept.zone.boutique.sub': '4 casas originales'" in ih,
          'v35: 4개 오리지널 메종 4개국어 i18n 문구 (ko/en/ja/es)')
    check(all(x in ih for x in ("'ad.aria': '광고 안내'", "'ad.aria': 'Ad info'", "'ad.aria': '広告案内'", "'ad.aria': 'Info anuncio'"))
          and '광고 안내 · 상상 쇼핑 추천 광고' in ih and 'Ad info · Sangsang Shopping recommended ad' in ih
          and '広告案内 · サンサンショッピングのおすすめ広告' in ih and 'Info anuncio · anuncio recomendado de Sangsang Shopping' in ih,
          'v35: 중립 광고 안내 라벨 4개국어 (광고 안내 / Ad info / 広告案内 / Info anuncio)')

    a = ih.index('  const LEGAL = {')
    b = ih.index('  /* ---------- 언어 감지 / 저장 ---------- */')
    legal_block = ih[a:b]
    need = ['Daum', '카카오', 't1.daumcdn.net', 'Nominatim', 'nominatim.openstreetmap.org', 'OSRM', 'router.project-osrm.org',
            'tile.openstreetmap.org', 'OpenStreetMap', 'Leaflet', 'ADID/IDFA', 'Google AdMob', 'localStorage',
            'sessionStorage', 'imaginary-shopping-v1', 'careerState', 'imaginary-shopping-lang', 'imaginary-shopping-osrm-v1',
            '모든 데이터 초기화', '가상 데이터 초기화']
    miss = [k for k in need if k not in legal_block]
    check(miss == [], f'v35: 약관·개인정보처리방침에 실제 외부 API·저장 키·ADID/IDFA·AdMob 고지 (누락 {miss[:5]})')
    check(legal_block.count('v39') == 16 and 'v38' not in legal_block and 'v37' not in legal_block and 'v36' not in legal_block and 'v35' not in legal_block and 'v27' not in legal_block and 'is-cache-v27' not in legal_block
          and '직업 선택' not in legal_block and '직업·테마' not in legal_block,
          f"v35/v36: 법적 문서 12곳 시행일·버전 v39 일괄 갱신 · 구버전 v27·직업 선택 잔재 0 (v39 {legal_block.count('v39')}회)")

    ads_js = open(os.path.join(ROOT, 'js', 'ads.js'), encoding='utf-8').read()
    check(ads_js.count("t('ad.aria')") == 3 and '광고 안내(ⓘ) 버튼' in ads_js and 'ADID/IDFA' in ads_js,
          'v35: ads.js — 보상형·전면 광고 ⓘ aria-label을 t(ad.aria)로 통일 · 광고 안내 모달 ADID/IDFA 미수집 안내')

    aap = os.path.join(ROOT, 'app-ads.txt')
    aat = open(aap, encoding='utf-8').read() if os.path.isfile(aap) else ''
    aalines = [l.strip() for l in aat.splitlines() if l.strip()]
    check(os.path.isfile(aap) and len(aalines) > 0 and all(l.startswith('#') for l in aalines)
          and '# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0' in aat and '상상 쇼핑 app-ads.txt 초안' in aat,
          f'v35: app-ads.txt 주석 템플릿 초안 — 활성 레코드 0건 · 가짜 pub-ID 활성 0건 ({len(aalines)}줄)')

    sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
    need_sw = ['./app-ads.txt', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
               './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './icons/share-thumbnail.png']
    miss_sw = [x for x in need_sw if f"'{x}'" not in sw]
    check(miss_sw == [], f'v35: sw.js 프리캐시에 app-ads.txt·새 아이콘 전부 포함 (누락 {miss_sw})')
    check("const CACHE_NAME = 'is-cache-v39';" in sw, 'v35/v36: sw.js CACHE_NAME is-cache-v39')

    icon_svg = open(os.path.join(ROOT, 'icons', 'icon.svg'), encoding='utf-8').read()
    svg_paths = re.findall(r'<path d="M[^"]+"', icon_svg)
    check(icon_svg.count('#0B2A6B') == 1 and '#FFFFFF' in icon_svg and len(svg_paths) == 3
          and 'stroke-linecap="round"' in icon_svg and 'gradient' not in icon_svg.lower()
          and 'filter' not in icon_svg.lower() and '<text' not in icon_svg,
          f'v35: icon.svg — ㅅ 3개 path({len(svg_paths)}) · 딥 블루 #0B2A6B · 흰 배경 #FFFFFF · 그라데이션/그림자/글자 0')
    sizes = {'icon-192.png': (192, 192), 'icon-512.png': (512, 512), 'icon-maskable-512.png': (512, 512),
             'apple-touch-icon.png': (180, 180), 'favicon-32.png': (32, 32), 'share-thumbnail.png': (1200, 630)}
    bad_icons = []
    for name, sz in sizes.items():
        fp = os.path.join(ROOT, 'icons', name)
        if not os.path.isfile(fp):
            bad_icons.append((name, 'missing')); continue
        with Image.open(fp) as im:
            if im.size != sz:
                bad_icons.append((name, im.size)); continue
            rgb = im.convert('RGB')
            corner = rgb.getpixel((0, 0))
            small = rgb.resize((64, 64))
            px = list(small.getdata())
            blue = sum(1 for r, g, b in px if r < 80 and b > 60 and b > r + 40)
            off = sum(1 for r, g, b in px if not (r <= g + 4 and g <= b + 4))
            if corner != (255, 255, 255) or blue < 10 or off > 0:
                bad_icons.append((name, corner, blue, off))
    check(bad_icons == [], f'v35: 아이콘 PNG 6종 크기·흰 배경·딥 블루 심볼만 사용 (문제 {bad_icons[:4]})')

    manifest = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    icons = {i['src']: i for i in manifest['icons']}
    check('icons/icon.svg' in icons and 'icons/icon-192.png' in icons and 'icons/icon-512.png' in icons
          and any(i.get('purpose') == 'maskable' and 'icon-maskable-512.png' in i['src'] for i in manifest['icons'])
          and icons['icons/icon-192.png']['sizes'] == '192x192' and icons['icons/icon-512.png']['sizes'] == '512x512',
          f'v35: manifest.json icons — SVG + 192 + 512 + maskable 512: {[i["src"] for i in manifest["icons"]]}')
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    check('rel="icon" href="icons/icon.svg"' in html and 'rel="icon" href="icons/favicon-32.png"' in html
          and 'rel="apple-touch-icon" href="icons/apple-touch-icon.png"' in html
          and 'property="og:image"' in html and 'icons/share-thumbnail.png' in html
          and 'name="twitter:image"' in html,
          'v35: index.html — SVG/PNG 파비콘 · apple-touch-icon PNG · og:image·twitter:image 공유 썸네일')

    st = open(os.path.join(ROOT, 'js', 'settings-ui.js'), encoding='utf-8').read()
    ac = open(os.path.join(ROOT, 'js', 'actions.js'), encoding='utf-8').read()
    check('openResetModal' in st and 'nextResetStep' in st and 'resetAllSangsangData' in st
          and 'data-testid="settings-reset-btn"' in st
          and "case 'open-reset-modal'" in ac and "case 'reset-next'" in ac and "case 'reset-confirm'" in ac,
          'v35: 설정 탭 데이터 초기화 버튼 + 2단계 확인 모달(다음 단계·확정) 액션 배선')


def run_v36_tests():
    print('\n[11] v36 상상 쇼핑 내부 메인 로고 적용(ㅅ 3개 삼각형 · 헤더·설정 앱 정보)')
    shell_js = open(os.path.join(ROOT, 'js', 'shell.js'), encoding='utf-8').read()
    a = shell_js.index('function brandMarkSvg()')
    b = shell_js.index('\n}', a)
    bm = shell_js[a:b]
    icon_svg = open(os.path.join(ROOT, 'icons', 'icon.svg'), encoding='utf-8').read()
    icon_paths = re.findall(r'<path d="([^"]+)"', icon_svg)
    bm_paths = re.findall(r'<path d="([^"]+)"', bm)
    check(bm_paths == icon_paths and len(bm_paths) == 3,
          f'v36: brandMarkSvg ㅅ 3개 path가 icons/icon.svg와 동일 {bm_paths}')
    check('#FFFFFF' in bm and '#0B2A6B' in bm and 'viewBox="0 0 512 512"' in bm
          and 'stroke-width="34"' in bm and 'stroke-linecap="round"' in bm,
          'v36: brandMarkSvg — 흰 배경 #FFFFFF · 딥 블루 #0B2A6B · icon.svg 좌표/stroke 34 그대로')
    check('linearGradient' not in bm and 'bmG' not in bm and '#ff3d71' not in bm and '#ff9f43' not in bm
          and 'M10.5 14.2' not in shell_js,
          'v36: 구 주황/핑크 쇼핑백 로고(그라데이션·쇼핑백 path) 완전 제거')
    css = open(os.path.join(ROOT, 'styles.css'), encoding='utf-8').read()
    bm_rule = re.search(r'\.brand-mark \{([^}]+)\}', css)
    bm_css = bm_rule.group(1) if bm_rule else ''
    check('background: #FFFFFF' in bm_css and 'border: 1px solid #E2E8F0' in bm_css and 'border-radius: 10px' in bm_css
          and 'rgba(255, 61, 113, .3)' not in bm_css,
          f'v36: .brand-mark — 흰 배경 배지 · 라이트 1px #E2E8F0 보더 · 둥근 모서리 · 구 핑크 그림자 제거: {bm_css.strip()[:120]}')
    check('html[data-theme="dark"] .brand-mark' in css and 'html[data-theme="dark"] .brand-sub' in css
          and '.settings-app-brand' in css and 'html[data-theme="dark"] .settings-app-brand' in css,
          'v36: 다크 모드 로고 배지·부제·설정 앱 정보 로고 스타일 존재')
    st = open(os.path.join(ROOT, 'js', 'settings-ui.js'), encoding='utf-8').read()
    check('data-testid="settings-app-brand"' in st and 'brandMarkSvg()' in st
          and "'v39'" in st and "'is-cache-v39'" in st
          and "|| 'v37'" not in st and "|| 'is-cache-v37'" not in st,
          'v36: 설정 탭 앱 정보 카드 상단에 앱 로고(settings-app-brand) · 버전 폴백 v37')
    # 개별 입점 몰 로고·하단 탭 쇼핑(장바구니) 아이콘은 건드리지 않음
    data_src = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
    check('function platformLogoSvg' in data_src and "id === '12st'" in data_src and "id === 'lightning'" in data_src
          and 'M10.5 14.2' not in data_src and '#0B2A6B' not in data_src,
          'v36: 개별 입점 몰 로고(platformLogoSvg) 그대로 — 앱 로고로 덮어쓰지 않음')
    check('shop: `<svg viewBox="0 0 24 24"' in shell_js and 'M6 8h12l-1 11a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8L6 8z' in shell_js
          and '#0B2A6B' not in shell_js.split('const NAV_ICONS = {')[1].split('};')[0],
          'v36: 하단 탭 쇼핑(장바구니) 아이콘은 기존 그대로 유지')

    ih = open(os.path.join(ROOT, 'i18n.js'), encoding='utf-8').read()
    sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    src_main = open(os.path.join(ROOT, 'src', 'main.js'), encoding='utf-8').read()
    src_mods = json.load(open(os.path.join(ROOT, 'src', 'modules.json'), encoding='utf-8'))
    check("const APP_VERSION = 'v39';" in ih and "const CACHE_VERSION = 'is-cache-v39';" in ih
          and "const CACHE_NAME = 'is-cache-v39';" in sw and '/* v39:' in sw,
          'v36: sw.js is-cache-v39 · i18n APP_VERSION v39 / CACHE_VERSION is-cache-v39')
    check(catalog['meta']['catalogVersion'] == 'v38' and catalog['meta']['updatedBy'] == 'handoff-v38'
          and catalog['meta']['updatedAt'] == '2026-12-28'
          and "APP_VERSION = 'v39'" in src_main and src_mods.get('version') == 'v39',
          f"v36/v37: catalog meta v38/handoff-v38/2026-12-28 · src/main.js·modules.json v39 (updatedAt {catalog['meta']['updatedAt']})")
    a = ih.index('  const LEGAL = {')
    b = ih.index('  /* ---------- 언어 감지 / 저장 ---------- */')
    legal_block = ih[a:b]
    check(legal_block.count('v39') == 16 and 'v38' not in legal_block and 'v37' not in legal_block and 'v36' not in legal_block and 'v35' not in legal_block
          and legal_block.count('시행일 2026년 12월 30일 · 버전 v39') == 2
          and legal_block.count('Effective December 30, 2026 · Version v39') == 2
          and legal_block.count('施行日 2026年12月30日 · バージョン v39') == 2
          and legal_block.count('30 de diciembre de 2026 · Versión v39') == 2,
          f"v36: 법적 문서 12곳 시행일 2026-12-30·버전 v39 4개국어 일괄 갱신 (v39 {legal_block.count('v39')}회)")
    readme = open(os.path.join(ROOT, 'README.md'), encoding='utf-8').read()
    check('v39' in readme.splitlines()[0] and 'is-cache-v39' in readme and '### 35. v39' in readme,
          'v36/v37: README 제목·캐시 버전·v39 변경 요약 갱신')



def run_v37_tests():
    print('\n[12] v37 할인 중복 표시 제거 · 가격 수학 검증 · 해외 직배송 11개국 15개 공항 · 외곽 랜덤 납품업체/물류창고')
    pricing = open(os.path.join(ROOT, 'js', 'pricing.js'), encoding='utf-8').read()
    cart = open(os.path.join(ROOT, 'js', 'cart.js'), encoding='utf-8').read()
    pay = open(os.path.join(ROOT, 'js', 'pay.js'), encoding='utf-8').read()
    detail = open(os.path.join(ROOT, 'js', 'detail-ui.js'), encoding='utf-8').read()
    css = open(os.path.join(ROOT, 'styles.css'), encoding='utf-8').read()
    ih = open(os.path.join(ROOT, 'i18n.js'), encoding='utf-8').read()
    check('function shouldShowDiscountTotal' in pricing and 'function discountTotalRowHtml' in pricing
          and 'lines.length >= 2' in pricing,
          'v37: pricing.js — 할인 합계 줄은 쿠폰 2장 이상일 때만(shouldShowDiscountTotal)')
    check('function pricingMathErrors' in pricing and 'coupon lines sum' in pricing
          and 'subtotal' in pricing and 'final' in pricing,
          'v37: pricing.js — 가격 수학 불변식 자동 검증 pricingMathErrors')
    check(cart.count('discountTotalRowHtml(') == 2 and "t('cart.sumDiscount')" not in cart
          and 'cart-discount-total' in cart and 'cart-pay-discount-total' in cart,
          'v37: cart.js — 장바구니 요약·장바구니 합산 결제창 모두 discountTotalRowHtml 사용(쿠폰·카드 할인 중복 줄 제거)')
    check(pay.count('discountTotalRowHtml(') == 1 and "t('pay.totalDiscount'" not in pay and 'pay-discount-total' in pay,
          'v37: pay.js — 단일 결제창도 discountTotalRowHtml 사용(중복 합계 줄 제거)')
    check(detail.count('discountTotalRowHtml(') == 1 and 'detail-discount-total' in detail,
          'v37: detail-ui.js — 상세 쿠폰 목록도 쿠폰 2장 이상일 때만 총 할인 합계 소계 표시')
    check('.cs-row.discount-subtotal' in css and '.pay-breakdown .total.discount-subtotal' in css and '.coupon-discount-subtotal' in css
          and 'html[data-theme="dark"] .cs-row.discount-subtotal' in css and 'html[data-theme="dark"] .coupon-discount-subtotal' in css,
          'v37: styles.css — 총 할인 합계 소계(구분선 + 중립/강조) 라이트·다크 스타일')
    check(ih.count("'discount.totalLabel':") == 4 and "'discount.totalLabel': '총 할인 합계'" in ih
          and "'discount.totalLabel': 'Total discount'" in ih and "'discount.totalLabel': '割引合計'" in ih and "'discount.totalLabel': 'Descuento total'" in ih,
          'v37: i18n discount.totalLabel 4개국어')

    dv = open(os.path.join(ROOT, 'delivery.js'), encoding='utf-8').read()
    hubs_src = dv[dv.index('const OVERSEAS_HUBS = ['):dv.index('const OVERSEAS = {};')]
    codes = re.findall(r"airport: \{ id: 'air_[a-z]+', name: '[^']+', code: '([A-Z]{3})'", hubs_src)
    ccs = re.findall(r"countryCode: '([A-Z]{2})'", hubs_src)
    real = {
        'PVG': (31.1434, 121.8050), 'SZX': (22.639474, 113.803262), 'TAO': (36.361953, 120.088171),
        'NRT': (35.76858, 140.388714), 'KIX': (34.427299, 135.244003), 'LAX': (33.942501, -118.407997),
        'JFK': (40.639447, -73.779317), 'FRA': (50.026706, 8.55835), 'CDG': (49.00896, 2.554117),
        'MXP': (45.6306, 8.72811), 'LHR': (51.470748, -0.459909), 'SGN': (10.8188, 106.652),
        'TPE': (25.0777, 121.233002), 'AMS': (52.308601, 4.76389), 'BKK': (13.6811, 100.747002),
    }
    check(len(codes) == 15 and set(codes) == set(real.keys()) and len(set(ccs)) == 11,
          f'v37: 해외 직배송 허브 {len(set(ccs))}개국/{len(codes)}개 국제공항 — {codes}')
    coord_bad = []
    for code, (la, lo) in real.items():
        m = re.search(r"code: '%s', lat: (-?[0-9.]+), lng: (-?[0-9.]+)" % code, hubs_src)
        if not m or abs(float(m.group(1)) - la) > 1e-5 or abs(float(m.group(2)) - lo) > 1e-5:
            coord_bad.append((code, m.groups() if m else None))
    check(coord_bad == [], f'v37: 15개 국제공항 좌표가 OurAirports 실제 위경도와 일치 (불일치 {coord_bad[:3]})')
    check(hubs_src.count('originSector: {') == 15 and hubs_src.count('warehouseSector: {') == 15
          and 'supplierNames:' in hubs_src and 'warehouseNames:' in hubs_src and 'region:' in hubs_src,
          'v37: 15개 허브 모두 육지 방향 섹터(originSector·warehouseSector)·권역·납품업체/물류창고 이름 보유')
    check('function buildOverseasPlan' in dv and 'function resolveOverseasPlan' in dv and 'overseas-v37' in dv
          and 'function pointInSector' in dv and 'function destPoint' in dv and 'function curvedFallbackCoords' in dv
          and 'stateOut.overseas = overseasPlan' in dv,
          'v37: delivery.js — 주문 시드 랜덤 플랜 생성·order.delivery.overseas 고정 저장·곡선 폴백')
    check('선전 외곽 출고지' not in dv and '광저우 외곽 출고지' not in dv and 'org_shenzhen' not in dv
          and 'OVERSEAS_KEYS = [\'shenzhen\'' not in dv,
          'v37: delivery.js — 구 고정 4곳(선전·광저우·오사카·LA) 좌표/코드 완전 제거')
    check('CATEGORY_OVERSEAS_POOLS' in dv and "'테크': ['CN', 'CN', 'VN', 'TW', 'JP', 'US', 'DE', 'NL', 'TH']" in dv
          and "'패션': ['IT', 'FR', 'GB', 'US', 'DE', 'JP', 'NL', 'CN']" in dv,
          'v37: 카테고리별 조달 국가 풀(테크·패션·식품·리빙·가전)로 상품 특성·다양성 배정')
    check("osrmFallback: sources.filter((s) => s === 'fallback' || s === 'waypoint' || s === 'curve')" in dv
          and '사전 계산 목록에서 제외' in dv,
          'v37: 해외 랜덤 외곽 구간은 OSRM 실시간 + 곡선 폴백(사전계산 목록 제외)')


def run_v38_tests():
    print('\n[13] v38 주간 카탈로그 개편(2026년 12월 5주차) — 비전자 10% 교체 · 전자기기 70/20/10 · 메타/이미지')
    catalog = json.load(open(CATALOG_PATH, encoding='utf-8'))
    meta = catalog['meta']
    check(meta.get('weekLabel') == '2026년 12월 5주차' and meta.get('updatedAt') == '2026-12-28'
          and meta.get('catalogVersion') == 'v38' and meta.get('updatedBy') == 'handoff-v38',
          f"v38: meta weekLabel '{meta.get('weekLabel')}' · updatedAt {meta.get('updatedAt')} · {meta.get('catalogVersion')}/{meta.get('updatedBy')}")
    new_ids = meta.get('newItems') or []
    rem_ids = meta.get('removedItems') or []
    up_ids = meta.get('upgradedItems') or []
    check(len(new_ids) == 11 and len(rem_ids) == 11 and len(up_ids) == 11,
          f"v38: CATALOG_META newItems {len(new_ids)} · removedItems {len(rem_ids)} · upgradedItems {len(up_ids)}")
    base, elec = catalog['baseSpecs'], catalog['elecSpecs']
    by_id = {p['id']: p for p in base + elec}
    check(all(i not in by_id for i in rem_ids) and all(i in by_id for i in new_ids + up_ids),
          'v38: 판매 종료 ID 카탈로그에서 제거 · 신규·업그레이드 ID 존재')
    # 비전자 10% (풀 61종 중 6종 ≈ 9.8%) · 전자기기 70/20/10 (풀 53종: 유지 37 · 업그레이드 11 ≈ 20.8% · 신규 5 ≈ 9.4%)
    non_elec_pool = [p for p in base if p.get('category') in ('패션', '식품', '리빙') and p.get('brand') != '모노옷장']
    elec_pool = [p for p in base if p.get('category') == '테크'] + [p for p in elec if p.get('category') == '가전']
    gen2 = [p for p in base + elec if p.get('generation') == 2]
    elec_new = [i for i in new_ids if by_id[i].get('category') == '가전']
    non_elec_new = [i for i in new_ids if by_id[i].get('category') in ('패션', '식품', '리빙')]
    check(len(non_elec_pool) == 61 and len(non_elec_new) == 6 and abs(6 / 61 - 0.10) <= 0.02,
          f'v38: 비전자 풀 61종 중 6종({6 / 61:.1%}) 새 브랜드로 교체')
    check(len(elec_pool) == 53 and len(elec_new) == 5 and len(gen2) == 11
          and abs(11 / 53 - 0.20) <= 0.02 and abs(5 / 53 - 0.10) <= 0.02
          and 53 - 11 - 5 == 37,
          f'v38: 전자기기 풀 53종 — 유지 37(69.8%) · 업그레이드 11({11 / 53:.1%}) · 신규 5({5 / 53:.1%})')
    gen_excl = [i for i in non_elec_new if by_id[i].get('exclusivePlatform') in ('coupbang', 'nava', '12st')]
    elec_excl_new = [i for i in elec_new if by_id[i].get('exclusivePlatform') == 'lightning']
    lightning_excl = sum(1 for p in elec if p.get('exclusivePlatform') == 'lightning')
    check(len(gen_excl) == 1 and len(elec_excl_new) == 3 and lightning_excl == 15 and len(elec) == 30,
          f'v38: 단독판매 비율 — 일반 신규 1/6({gen_excl}) · 신규 가전 단독 3/5({elec_excl_new}) · 번개전자 단독 15/30 {lightning_excl}/30')
    check(all(by_id[i].get('name', '').startswith(by_id[i]['brand'] + ' ') for i in new_ids + up_ids),
          'v38: 신규·업그레이드 상품명이 브랜드 접두 형식 유지')
    check(all(any(k in by_id[i]['name'] for k in ('2세대',)) for i in up_ids),
          f"v38: 업그레이드 11종 모델명 2세대 표기 — {[by_id[i]['name'] for i in up_ids][:3]}")
    used_before = {p['brand'] for p in catalog['luxurySpecs']} | {h['name'] for h in catalog['luxuryHouses'].values()}
    new_brands = [by_id[i]['brand'] for i in new_ids]
    check(len(set(new_brands)) == 11 and not any(b in used_before for b in new_brands),
          f'v38: 신규 브랜드 11개 모두 1브랜드 1상품 · 백화점 하우스 비충돌: {new_brands}')
    # 이미지 자산: 신규·업그레이드 22종 상품 720×720 WebP · 라이프스타일 2번째 컷 · 상세 700px WebP
    img_bad = []
    for i in new_ids + up_ids:
        p = by_id[i]
        for src, kind in ((p['photo'], 'product'), (f'assets/gallery/{i}_life.webp', 'life'), (f'assets/details/{i}.webp', 'detail')):
            fp = os.path.join(ROOT, src)
            if not os.path.isfile(fp):
                img_bad.append((i, kind, 'missing')); continue
            with Image.open(fp) as im:
                if kind != 'detail' and (im.size != (720, 720) or im.format != 'WEBP'):
                    img_bad.append((i, kind, im.size, im.format))
                if kind == 'detail' and (im.width != 700 or im.format != 'WEBP'):
                    img_bad.append((i, kind, im.size, im.format))
    check(img_bad == [], f'v38: 신규·업그레이드 22종 실사(720²)·라이프스타일(720²)·상세(700px) WebP 존재 (문제 {img_bad[:3]})')
    ret_left = [i for i in rem_ids for sub in ('products', 'details') if os.path.isfile(os.path.join(ROOT, 'assets', sub, f'{i}.webp'))]
    ret_left += [i for i in rem_ids if os.path.isfile(os.path.join(ROOT, 'assets', 'gallery', f'{i}_life.webp'))]
    check(ret_left == [], f'v38: 판매 종료 11종 이미지 자산 정리 (남은 것 {ret_left[:3]})')
    data_src = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
    check(all(f'assets/products/{i}.webp' in data_src for i in new_ids) and
          all(f"assets/products/{i}.webp" not in data_src for i in rem_ids),
          'v38: data.js GEN_ITEMS·폴백이 교체 상품 사진을 참조하고 종료 상품 사진 참조 0')
    check('12월 5주차' in open(os.path.join(ROOT, 'js', 'state.js'), encoding='utf-8').read()
          and "period='12월 5주차 · 12/28(월) ~ 1/3(일)'" in open(os.path.join(ROOT, 'tools', 'generate_details.py'), encoding='utf-8').read(),
          'v38: js/state.js 폴백 메타·generate_details.py 기간 표시 12월 5주차')


def main():
    print(f'[catalog tests] root={ROOT}')
    run_catalog_structure_tests()
    run_data_js_fallback_tests()
    run_loader_browser_tests()
    run_unit_tests()
    run_file_op_tests()
    run_dry_run_and_details_tests()
    run_brand_identity_tests()
    run_rebrand_tests()
    run_v33_tests()
    run_v35_tests()
    run_v36_tests()
    run_v37_tests()
    run_v38_tests()
    passed = len(results) - len(failures)
    print(f'\n[catalog tests RESULT] {passed} passed / {len(failures)} failed')
    if failures:
        for f in failures:
            print('  FAILED:', f)
        sys.exit(1)


if __name__ == '__main__':
    main()
