#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""상상 쇼핑 — 전 상품 카테고리별 상세 설명 이미지 생성기.

상품 데이터는 catalog.json에서 읽습니다(기본값: 저장소 루트 catalog.json, --catalog 로 지정 가능).

각 상품의 실제 대표 사진(assets/products/{stem}.webp)을 히어로·확대 크롭·비교 컷에 그대로 활용해
제품 일관성을 유지하고, 카테고리마다 다른 4가지 상세페이지 템플릿(패션 에디토리얼 · 뷰티/리빙 ·
가전/테크 · 식품/고메)을 HTML/CSS로 조판한 뒤 Playwright(Chromium)로 700px 폭 WebP(v31)를 렌더링합니다.

사용 예:
  python3 tools/generate_details.py --all
  python3 tools/generate_details.py --only p5,elec1,lux1,lux_food1
  python3 tools/generate_details.py --all --quality 82
  python3 tools/generate_details.py --only p1,elec2 --catalog catalog.json --out assets/details
"""
import argparse
import json
import os
import re
import sys
import tempfile
import time

from PIL import Image
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from detailgen import brand as B  # noqa: E402  v23: 가상 브랜드 로고·워드마크·무드 섹션
from detailgen import content as C  # noqa: E402
from detailgen import templates as T  # noqa: E402

TMP = os.environ.get('IS_DETAILGEN_TMP') or os.path.join(tempfile.gettempdir(), 'detailgen')
OUT_DIR = os.path.join(ROOT, 'assets', 'details')
FONT_PATH = os.path.join(ROOT, 'assets', 'fonts', 'PretendardVariable.woff2')
WIDTH = 700


def chromium_env():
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


def load_products(catalog_path=None):
    """catalog.json을 앱에 주입(window.__IS_CATALOG_OVERRIDE__)해 실제 하이드레이션 결과를 그대로 읽습니다.
    file:// 에서도 동작하도록 index.html을 열고 IS.ready(오버라이드 즉시 적용)를 기다립니다."""
    catalog_path = os.path.abspath(catalog_path or os.path.join(ROOT, 'catalog.json'))
    with open(catalog_path, encoding='utf-8') as fh:
        catalog = json.load(fh)
    with sync_playwright() as p:
        browser = p.chromium.launch(env=chromium_env())
        page = browser.new_page()
        page.add_init_script('window.__IS_CATALOG_OVERRIDE__ = ' + json.dumps(catalog, ensure_ascii=False) + ';')
        page.goto('file://' + os.path.join(ROOT, 'index.html'), wait_until='load')
        page.wait_for_function("() => window.IS && IS.BASE_PRODUCTS && IS.BASE_PRODUCTS.length > 0", timeout=15000)
        page.wait_for_timeout(150)
        data = page.evaluate("""() => {
          const clean = (arr) => arr.map((p) => ({ ...p }));
          return {
            base: clean(IS.BASE_PRODUCTS), elec: clean(IS.ELEC_PRODUCTS),
            ad: clean(IS.AD_UNITS), lux: clean(IS.LUXURY_PRODUCTS),
            houses: IS.LUXURY_HOUSES, platforms: IS.PLATFORMS,
            gen: IS.GEN_ITEMS, meta: IS.CATALOG_META
          };
        }""")
        browser.close()
    return data


def family_for(p):
    if p.get('isLuxury'):
        line = p.get('line')
        if line == 'gourmet':
            return 'food'
        if line == 'tech':
            return 'tech'
        if p.get('subcategory') in ('니치 향수', '향수'):
            return 'beauty'
        return 'lux_fashion'
    cat = p.get('category')
    if cat == '패션':
        return 'fashion'
    if cat == '식품':
        return 'food'
    if cat in ('가전', '테크'):
        return 'tech'
    if cat == '리빙':
        return 'tech' if p['id'] in ('p14', 'f45', 'p45', 'p46', 'p50') else 'beauty'
    return 'fashion'


def prefixless(name, brand):
    if name.startswith(brand + ' '):
        return name[len(brand) + 1:]
    return name


STAT_RE = re.compile(r'(\d[\d,.]*\s?(?:코어|GB|TB|kg|K|L|인치|형|Hz|시간|W|Pa|dB|㎡|베이|안시|ms|일|년|mAh|채널|게이지|종|단|바|mm|%))')


def extract_stats(p):
    text = ' '.join([p.get('name', ''), p.get('tagline', '')] + list(p.get('specs') or []))
    toks = []
    for m in STAT_RE.finditer(text):
        t = m.group(1).replace(' ', '')
        if t not in toks:
            toks.append(t)
    return toks


FASHION_TYPE_GUESS = {
    'hoodie': 'hoodie', 'hoodies': 'hoodie', 'jacket': 'denim_jacket', 'sneaker': 'sneaker', 'shoes': 'sneaker',
    'sandal': 'sandal', 'bag': 'crossbag', 'crossbag': 'crossbag', 'shoulderbag': 'shoulderbag', 'backpack': 'backpack',
    'trench': 'trench', 'coat': 'coat', 'scarf': 'scarf', 'padding': 'padding', 'belt': 'belt',
    'sunglasses': 'sunglasses', 'cap': 'cap', 'beanie': 'beanie', 'cardigan': 'cardigan', 'knit': 'knit',
    'slacks': 'slacks', 'jogger': 'slacks', 'skirt': 'skirt', 'dress': 'dress', 'suit': 'suit', 'blazer': 'blazer',
    'watch': 'analogwatch', 'analogwatch': 'analogwatch', 'glasses': 'glasses', 'cardwallet': 'cardwallet',
    'necklace': 'necklace', 'gloves': 'gloves', 'socks': 'socks', 'carryon': 'carryon', 'tote': 'tote',
    'trunk': 'trunk', 'bracelet': 'bracelet', 'loafer': 'loafer', 'leather': 'leather',
}
FASHION_KEYWORDS = [
    ('코트', 'coat'), ('블레이저', 'blazer'), ('재킷', 'denim_jacket'), ('자켓', 'denim_jacket'), ('수트', 'suit'),
    ('가디건', 'cardigan'), ('니트', 'knit'), ('드레스', 'dress'), ('스커트', 'skirt'), ('슬랙스', 'slacks'),
    ('팬츠', 'slacks'), ('후드', 'hoodie'), ('패딩', 'padding'), ('스니커즈', 'sneaker'), ('샌들', 'sandal'),
    ('신발', 'sneaker'), ('부츠', 'sneaker'), ('백팩', 'backpack'), ('가방', 'crossbag'), ('머플러', 'scarf'),
    ('스카프', 'scarf'), ('벨트', 'belt'), ('선글라스', 'sunglasses'), ('안경', 'glasses'), ('모자', 'cap'),
    ('비니', 'beanie'), ('양말', 'socks'), ('장갑', 'gloves'), ('시계', 'analogwatch'), ('목걸이', 'necklace'),
    ('지갑', 'cardwallet'), ('캐리어', 'carryon'), ('트렁크', 'trunk'), ('토트', 'tote'), ('로퍼', 'loafer'),
]


def fashion_item_for(p):
    """카탈로그에 새로 추가된 상품(기존 FASHION_ITEMS에 없는 id)도 상세 이미지를 만들 수 있게 하는 범용 폴백."""
    if p['id'] in C.FASHION_ITEMS:
        return C.FASHION_ITEMS[p['id']]
    typ_key = FASHION_TYPE_GUESS.get(str(p.get('shape') or '').lower(), '')
    if typ_key not in C.FASHION_TYPES:
        nm = p.get('name', '')
        typ_key = next((tk for kw, tk in FASHION_KEYWORDS if kw in nm), 'hoodie')
    if typ_key not in C.FASHION_TYPES:
        typ_key = 'hoodie'
    short = prefixless(p.get('name', ''), p.get('brand', ''))
    fabric = p.get('tagline') or ' · '.join(p.get('tags') or ['프리미엄 소재'])
    return (typ_key, short, fabric, '레귤러 핏 · 데일리')


def beauty_item_for(p):
    if p['id'] in C.BEAUTY_ITEMS:
        return C.BEAUTY_ITEMS[p['id']]
    tag = p.get('tagline', '')
    parts = [x.strip() for x in tag.split('·') if x.strip()]
    key1 = parts[0] if parts else p.get('name', '')
    key2 = parts[1] if len(parts) > 1 else '매일 편안하게'
    en = C.BRAND_EN.get(p.get('brand', ''), p.get('brand', '').upper())
    nm = prefixless(p.get('name', ''), p.get('brand', ''))
    return dict(
        en=en, eyebrow=f'{key1}, 매일 써도 좋은 이유', big=nm, en_line=f'{en} {nm}',
        band=f'{en} · {key1} · EVERY DAY',
        q_black=f'{nm}이 궁금한가요?', q_accent=key2,
        checks=[f'<mark>{key1}</mark>가 필요한 분', f'<mark>{key2}</mark>를 원하는 분',
                f'<mark>{p.get("category", "")} 데일리</mark> 아이템을 찾는 분',
                f'<mark>가볍고 실용적인</mark> 구성을 원하는 분', f'<mark>매일 반복해서 써도</mark> 부담 없는 분',
                f'<mark>선물·집들이용</mark>으로도 좋은 분'],
        info=[('KEY', tag or nm), ('HOW TO', '간단한 사용법으로 매일 편하게'), ('CARE', '사용 설명서 기준으로 관리')],
    )


def food_item_for(p):
    if p['id'] in C.FOOD_ITEMS:
        return C.FOOD_ITEMS[p['id']]
    tag = p.get('tagline', '')
    parts = [x.strip() for x in tag.split('·') if x.strip()]
    nm = prefixless(p.get('name', ''), p.get('brand', ''))
    grade = tag or nm
    return dict(
        kicker=tag or nm, q_tail=f'{nm}일까요?', grade=grade, origin=parts[0] if parts else nm,
        storage='직사광선을 피해 서늘한 곳 보관 · 개봉 후 냉장',
        claim=f'{p.get("brand", "")}의 {nm}. {tag}.',
        closeup=tag or nm, flow='factory',
        docs=[('원산지 증명서', parts[0] if parts else nm), ('품질 검사 성적서', '검사 합격')],
        old_steps=['원료 수집', '대형 공장', '대량 생산', '유통 창고', '마트 진열', '최종 소비자'],
        our_steps=['산지 직계약', '소량 생산 · 검수', '직송'],
        gourmet=bool(p.get('isLuxury')),
    )


def build_content(p, data, stem, photo):
    platforms = data['platforms']
    offers = p.get('offers') or []
    pid0 = offers[0]['pid'] if offers else ('dept' if p.get('isLuxury') else 'coupbang')
    platform = platforms.get(pid0) or {'id': pid0, 'name': pid0, 'en': pid0}
    price = p['price'] if p.get('isLuxury') else (offers[0]['price'] if offers else p.get('street', p['msrp']))
    msrp = p['msrp']
    rate = max(1, round((1 - price / msrp) * 100)) if msrp else 0
    fam = family_for(p)
    d = dict(
        family=fam, stem=stem, photo=photo, platform=platform, platform_pid=pid0,
        platform_mark=C.PLATFORM_MARK.get(pid0, platform.get('en', pid0).upper()),
        price=price, msrp=msrp, rate=rate,
        gen_template=(p.get('photo') or '') if p.get('isGenerated') else '',
        brand_id=B.brand_identity(p),  # v23: 가상 브랜드 로고·모노그램·한/영 워드마크·무드(상세 이미지 상단 브랜드 섹션)
    )
    # v32: 백화점 명품관 하우스는 하우스 공식 영문명·모노그램·시그니처 컬러를 브랜드 아이덴티티에 사용
    if p.get('house') and p['house'] in data.get('houses', {}):
        _h = data['houses'][p['house']]
        _bi = d['brand_id']
        d['brand_id'] = dict(_bi, brand_en=_h.get('en') or _bi['brand_en'],
                             monogram=_h.get('monogram') or _bi['monogram'],
                             palette=[_h.get('color') or _bi['palette'][0], _h.get('accent') or _bi['palette'][-1]])

    if fam in ('fashion', 'lux_fashion'):
        item = fashion_item_for(p)
        typ_key, short, fabric, fit = item
        typ = C.FASHION_TYPES[typ_key]
        lux = fam == 'lux_fashion'
        house = data['houses'].get(p.get('house')) if lux else None
        d.update(short=short, fabric=fabric, fit=fit, typ=typ, lux=lux, house=house, house_en=house['en'] if house else '',
                 house_name=house['name'] if house else '', tagline=p['tagline'],
                 platform_mark=C.PLATFORM_MARK.get(pid0, platform.get('en', pid0).upper()))
        mode = typ['size_mode']
        d['fit_head'] = C.FIT_HEAD.get(mode, C.FIT_HEAD['top'])
        ov = C.FASHION_OVERRIDES.get(p['id'], {})
        d['comment'] = ov.get('comment', typ['comment'])
        d['details'] = ov.get('details', typ['details'])
        if lux:
            d['styling_head'] = '메종의 시그니처와 함께 코디해 보세요.'
            d['styling'] = LUX_STYLING[house['id']]
            d['category_label'] = f"{house['name']} {house['en']} · {house['categoryLabel']}"
        else:
            d['styling_head'] = '오늘의 룩을 완성하는 매칭 아이템을 제안합니다.'
            d['styling'] = typ['styling']
            d['category_label'] = f"{p['category']} · {platform['name']}"
        return d

    if fam == 'beauty':
        d['beauty'] = beauty_item_for(p)
        return d

    if fam == 'tech':
        theme = 'audio' if p['id'] == 'lux5' else ('lightning' if pid0 == 'lightning' or any(o['pid'] == 'lightning' for o in offers) else 'red')
        short = C.TECH_SHORT.get(p['id']) or prefixless(p['name'], p['brand'])
        specs = p.get('specs') or []
        tags = [t for t in (p.get('tags') or []) if t != '무료배송']
        parts = [x.strip() for x in p['tagline'].split('·') if x.strip()]
        if p['id'] in C.TECH_POINTS:
            points = [C.TECH_POINTS[p['id']], C.TECH_POINTS2.get(p['id'], (
                f"{specs[2]} · {p.get('perf', '')} · {p.get('energy', '')}".strip(' ·') if specs else
                f"{parts[1]}까지 갖춘 {p['brand']} {short}." if len(parts) > 1 else f"{p['tagline']}을 담은 {short}."))]
        elif specs:
            points = [
                (parts[0], f"{specs[0]} · {specs[1]} · {specs[3]} 탑재"),
                (parts[1] if len(parts) > 1 else specs[2], f"{specs[2]} · {p.get('perf', '')} · {p.get('energy', '')}"),
            ]
        else:
            points = [(parts[0], f"{parts[1] if len(parts) > 1 else p['tagline']}을(를) 갖춘 {p['brand']} {short}."),
                      (parts[1] if len(parts) > 1 else '데일리 스펙', p['tagline'])]
        stats = extract_stats(p)
        stat1 = stats[0] if stats else (parts[0] if parts else '프리미엄')
        chips = []
        for c in (specs[:] if specs else (parts + tags)):
            if c not in chips:
                chips.append(c)
        chips = chips[:4]
        is_lux = bool(p.get('isLuxury'))
        if is_lux:
            sale_big, sale_small = '단독', 'EXCLUSIVE'
            price_cell = f'<span class="t-price">{price:,}원</span> <span style="color:#6b7280;font-weight:600">(백화점 정가 · VIP 우대 별도)</span>'
            ship_line = f"백화점 정가 {msrp:,}원 · 100% 단독 판매"
        else:
            sale_big, sale_small = f"{rate}%", 'SALE'
            price_cell = f'<span class="t-price">{price:,}원</span> <span style="color:#6b7280;font-weight:600">(정가 {msrp:,}원 · {rate}% 할인)</span>'
            ship_line = f"정가 {msrp:,}원 → {price:,}원 · {rate}% 할인"
        if theme == 'audio':
            kicker = 'ATELIER SOUND COLLECTION'
        elif theme == 'lightning':
            kicker = '올해 마지막 성능 특가'
        else:
            kicker = '생활을 바꾸는 한 가지 특가'
        ship_pol = {'lightning': (5000, 100000), 'dept': (10000, 400000), 'otsinsa': (5000, 100000)}.get(pid0, (3000, 40000))
        ship_text = f"배달비 {ship_pol[0]:,}원 · {ship_pol[1]:,}원 이상 구매 시 무료배송"
        if pid0 == 'dept':
            ship_text = "메종 상상 백화점 발렛 배송 · 배달비 10,000원 (400,000원 이상 무료)"
        all_plats = ' · '.join(platforms[o['pid']]['name'] for o in offers) if offers else platform['name']
        box_items = C.TECH_BOX.get(p['id'], ['본체', '전원 케이블', '사용 설명서', '보증서'])
        spec_rows = [
            ('제품명', T.esc(p['name'])),
            ('브랜드', T.esc(p['brand'])),
            ('카테고리', T.esc(p['category'] + (' · 메종 상상 백화점' if p.get('isLuxury') else ''))),
            ('주요 스펙', T.esc(' · '.join(specs) if specs else p['tagline'])),
            ('에너지 · 성능' if p.get('energy') else '주요 특징', T.esc(f"{p.get('energy', '')} {p.get('perf', '')}".strip() or (' · '.join(tags) if tags else '—'))),
            ('판매가', price_cell),
            ('배송 · 판매처', T.esc(f"{ship_text} · {all_plats}")),
        ]
        install_ids = {'elec4', 'elec5', 'elec7', 'elec8', 'elec15', 'elec16', 'p13'}
        cautions = [
            '본 상품은 가상 시뮬레이션으로 실제 판매·배송·A/S는 없습니다.',
            f"{platform['name']} 배송 정책: {ship_text}.",
            '설치가 필요한 상품은 전문 기사가 방문해 설치합니다(가상).' if p['id'] in install_ids else '결제 후 평균 1~3일 이내 출고됩니다(가상).',
            'A/S 보증 1년 · 소모품 제외(가상).',
            '에너지 등급·성능 지표는 가상 수치이며 실제 제품과 무관합니다.',
            '구성품·디자인은 제조사 사정에 따라 변경될 수 있습니다(가상).',
        ]
        d.update(theme=theme, short=short, kicker=kicker, period='12월 4주차 · 12/21(월) ~ 12/27(일)',
                 points=points, chips=chips, stat1=stat1, box_items=box_items, spec_rows=spec_rows,
                 cautions=cautions, shipping_line=ship_line, sale_big=sale_big, sale_small=sale_small,
                 platform_short=platform['name'])
        return d

    if fam == 'food':
        f = food_item_for(p)
        d['food'] = f
        d['brand_point'] = '검증된 산지와 등급' if f.get('gourmet') else '검증된 원료'
        q_tail = f['q_tail']
        stem_q = q_tail[:-4] if q_tail.endswith('일까요?') else q_tail.rstrip('?')
        d['q_html'] = f"{T.esc(stem_q)}<em>일까요?</em>"
        d['q_prefix'] = '백화점에서 산' if f.get('gourmet') else '시중에서 산'
        d['isLux'] = bool(p.get('isLuxury'))
        return d

    raise ValueError(f"unknown family for {p['id']}: {fam}")


# 백화점 패션 하우스 스타일링(같은 하우스 아이템으로 매칭)
LUX_STYLING = {
    'belluton': [('Outer', '메종 로르 오뜨꾸뛰르 모노그램 트렌치 코트'), ('Acc', '메종 로르 모노그램 레더 벨트'), ('Travel', '메종 로르 모노그램 하드 트렁크 55')],
    'chanelia': [('Outer', '아틀리에 느와르 이탈리아 캐시미어 롱코트'), ('Jewelry', '아틀리에 느와르 18K 퀼팅 다이아 브레이슬릿'), ('Perfume', '아틀리에 느와르 니치 오드퍼퓸 100ml')],
    'guccio': [('Outer', '벨라 피오레 이탈리안 캐시미어 수트'), ('Top', '벨라 피오레 실크 벨벳 블레이저'), ('Shoes', '벨라 피오레 말굽 레더 로퍼')],
    'hermiss': [('Outer', '살롱 오르 오뜨꾸뛰르 케이프 코트'), ('Bag', '살롱 오르 O 레더 토트백'), ('Watch', '살롱 오르 투르비용 기계식 워치')],
}


def render_html(d):
    p = d['product']
    photo = d['photo']
    if d['family'] in ('fashion', 'lux_fashion'):
        return T.fashion_html(p, photo, d)
    if d['family'] == 'beauty':
        return T.beauty_html(p, photo, d)
    if d['family'] == 'tech':
        return T.tech_html(p, photo, d)
    if d['family'] == 'food':
        return T.food_html(p, photo, d)
    raise ValueError(d['family'])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--quality', type=int, default=82)
    ap.add_argument('--out', default=OUT_DIR)
    ap.add_argument('--catalog', default=os.path.join(ROOT, 'catalog.json'))
    ap.add_argument('--photo-dir', default='')
    ap.add_argument('--keep-html', action='store_true')
    args = ap.parse_args()

    os.makedirs(TMP, exist_ok=True)
    os.makedirs(args.out, exist_ok=True)
    data = load_products(args.catalog)
    json.dump(data, open(os.path.join(TMP, 'products.json'), 'w'), ensure_ascii=False, indent=1)

    all_products = data['base'] + data['elec'] + data['ad'] + data['lux']
    only = [x.strip() for x in args.only.split(',') if x.strip()]
    if only:
        all_products = [p for p in all_products if p['id'] in only]
    elif not args.all:
        ap.error('--all 또는 --only id,id 를 지정하세요.')

    jobs = []
    for p in all_products:
        stem = os.path.splitext(os.path.basename(p['photo']))[0]
        photo = 'file://' + (os.path.join(os.path.abspath(args.photo_dir), os.path.basename(p['photo'])) if args.photo_dir else os.path.join(ROOT, p['photo']))
        d = build_content(p, data, stem, photo)
        d['product'] = p
        d['id'] = p['id']
        html = render_html(d)
        html_path = os.path.join(TMP, f"{p['id']}.html")
        with open(html_path, 'w', encoding='utf-8') as fh:
            fh.write(html)
        jobs.append((p, d, html_path))

    t0 = time.time()
    report = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(env=chromium_env())
        ctx = browser.new_context(viewport={'width': WIDTH, 'height': 1000}, device_scale_factor=1, locale='ko-KR')
        page = ctx.new_page()
        for i, (p, d, html_path) in enumerate(jobs, 1):
            page.goto('file://' + html_path, wait_until='load')
            page.wait_for_function("document.fonts.status === 'loaded'", timeout=15000)
            page.wait_for_function("[...document.images].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
            page.wait_for_timeout(120)
            h = page.evaluate("Math.ceil(document.documentElement.getBoundingClientRect().height)")
            png_tmp = os.path.join(TMP, f"{p['id']}.shot.jpg")
            page.screenshot(path=png_tmp, full_page=True, type='jpeg', quality=95)
            im = Image.open(png_tmp).convert('RGB')
            out_path = os.path.join(args.out, f"{p['id']}.webp")
            im.save(out_path, 'WEBP', quality=args.quality, method=6)
            sz = os.path.getsize(out_path)
            report.append(dict(id=p['id'], family=d['family'], w=im.width, h=im.height, bytes=sz))
            print(f"[{i:3d}/{len(jobs)}] {p['id']:9s} {d['family']:11s} {im.width}x{im.height}  {sz/1024:6.1f}KB", flush=True)
        ctx.close()
        browser.close()
    total = sum(r['bytes'] for r in report)
    print(f"\n완료: {len(report)}장 · 총 {total/1024/1024:.1f}MB · {time.time()-t0:.1f}s")
    json.dump(report, open(os.path.join(TMP, 'render-report.json'), 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
