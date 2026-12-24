# -*- coding: utf-8 -*-
"""상상 쇼핑 — 가상 브랜드 아이덴티티(로고·모노그램·한/영 워드마크·브랜드 무드) 생성 유틸.

앞으로 새로 만드는 상품의 상세 설명 이미지(HTML→JPEG 템플릿), 동적 상세 캔버스(app.js),
AI 상품 사진 프롬프트(tools/ai_weekly_update.py)에 가상 브랜드의 이미지·로고·무드가
자동으로 포함되도록 하는 단일 공급원입니다.

- 모든 브랜드는 카탈로그의 '가상 브랜드'이며 실존 브랜드·상표·로고를 모방하지 않습니다.
- 같은 브랜드명·카테고리는 언제나 같은 모노그램·영문 워드마크·무드·팔레트를 돌려줍니다(결정적).
"""
import hashlib
import html

# 한글 음절 → 로마자(개정 로마자 표기 간이 규칙)
_HANGUL_INITIAL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h']
_HANGUL_MEDIAL = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i']
_HANGUL_FINAL = ['', 'k', 'k', 'ks', 'n', 'nj', 'nh', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't']

# 카테고리별 브랜드 무드·영문 라인·기본 팔레트
CATEGORY_MOOD = {
    '테크': {'en': 'TECH LAB', 'moods': ['정밀한 기술', '도시적인 미니멀', '스마트한 일상'], 'palette': ['#4f46e5', '#c7d2fe']},
    '가전': {'en': 'HOME APPLIANCE', 'moods': ['깔끔한 성능', '집을 위한 기술', '효율적인 리빙'], 'palette': ['#2563eb', '#bfdbfe']},
    '패션': {'en': 'FASHION HOUSE', 'moods': ['담백한 실루엣', '도시적인 무드', '데일리 컨템포러리'], 'palette': ['#111827', '#e5e7eb']},
    '식품': {'en': 'GOURMET SELECT', 'moods': ['정직한 원료', '산지의 신선함', '한 끼의 품격'], 'palette': ['#b45309', '#fde68a']},
    '리빙': {'en': 'LIVING ATELIER', 'moods': ['차분한 공간', '일상의 온도', '간결한 생활'], 'palette': ['#0f766e', '#ccfbf1']},
    '부티크': {'en': 'MAISON BOUTIQUE', 'moods': ['장인의 손끝', '오래된 우아함', '아틀리에의 디테일'], 'palette': ['#1c1c1f', '#c8a253']},
    '고메': {'en': 'MAISON GOURMET', 'moods': ['미식의 기준', '최상급 원료', '테이블의 품격'], 'palette': ['#7c2d12', '#f5d0a9']},
    '테크·오디오': {'en': 'ATELIER SOUND', 'moods': ['청음의 미학', '정교한 사운드', '아날로그 감성'], 'palette': ['#334155', '#facc15']},
}


def _is_hangul_syllable(ch):
    return '가' <= ch <= '힣'


def _esc(s):
    return html.escape(str(s), quote=True)


def _seed_int(s):
    return int(hashlib.sha1(str(s).encode('utf-8')).hexdigest()[:8], 16)


def romanize_korean(text):
    """가상 브랜드 한글명 → 영문 워드마크용 간이 로마자(결정적)."""
    out = []
    for ch in str(text or ''):
        if _is_hangul_syllable(ch):
            code = ord(ch) - 0xAC00
            out.append(_HANGUL_INITIAL[code // 588] + _HANGUL_MEDIAL[(code % 588) // 28] + _HANGUL_FINAL[code % 28])
        elif ch.isalnum() or ch in '-.':
            out.append(ch)
        elif ch.isspace():
            out.append(' ')
    s = ''.join(out).strip()
    return ''.join(part[:1].upper() + part[1:] for part in s.split())


def monogram_for(brand):
    b = str(brand or '상상').strip()
    if not b:
        return 'S'
    if _is_hangul_syllable(b[0]):
        return b[0]
    letters = [c for c in b if c.isalnum()]
    return ''.join(letters[:2]).upper() or 'S'


def brand_identity(product):
    """상품(또는 신규 상품 스펙)에서 가상 브랜드 아이덴티티를 결정적으로 만든다."""
    brand = str(product.get('brand') or '상상 브랜드').strip()
    category = product.get('category') or product.get('line') or '리빙'
    meta = CATEGORY_MOOD.get(category, CATEGORY_MOOD['리빙'])
    seed = _seed_int(f"{brand}|{category}")
    pal = [c for c in (product.get('palette') or []) if isinstance(c, str) and c.startswith('#')]
    pal = (pal + meta['palette'])[:2]
    mood = meta['moods'][seed % len(meta['moods'])]
    has_hangul = any(_is_hangul_syllable(c) for c in brand)
    en = brand.upper() if (not has_hangul and brand.isascii()) else (romanize_korean(brand) or 'SANGSANG')
    return {
        'brand': brand,
        'brand_en': en.upper() if has_hangul else en,
        'monogram': monogram_for(brand),
        'category': category,
        'category_en': meta['en'],
        'mood': mood,
        'palette': pal,
        'story': f"{brand}{_particle(brand)} '{mood}'의 감성을 담은 가상 {category} 브랜드입니다.",
        'seed': seed,
    }


def emblem_svg(identity, size=64):
    """가상 브랜드 로고 배지(SVG) — 그라데이션 라운드 스퀘어 + 모노그램 + 링."""
    mono = _esc(identity['monogram'])
    c1, c2 = identity['palette'][0], identity['palette'][-1]
    gid = f"bg{identity['seed'] % 100000}"
    label = _esc(f"{identity['brand']} 로고")
    return (
        f'<svg data-testid="brand-emblem-svg" class="brand-emblem-svg" width="{size}" height="{size}" '
        f'viewBox="0 0 64 64" role="img" aria-label="{label}">'
        f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient></defs>'
        f'<rect x="2" y="2" width="60" height="60" rx="16" fill="url(#{gid})"/>'
        f'<rect x="7" y="7" width="50" height="50" rx="12" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.6"/>'
        f'<text x="32" y="41" text-anchor="middle" font-family="Pretendard, Arial, sans-serif" font-size="28" '
        f'font-weight="900" fill="#ffffff">{mono}</text></svg>'
    )


def brand_identity_html(product, identity=None):
    """상세 설명 이미지(HTML→JPEG)용 브랜드 아이덴티티 섹션 — 무드 배너 + 로고·한/영 워드마크·스토리·팔레트."""
    ident = identity or brand_identity(product)
    c1, c2 = ident['palette'][0], ident['palette'][-1]
    svg_big = emblem_svg(ident, 72)
    svg_small = emblem_svg(ident, 40)
    dots = ''.join(f'<i style="background:{c}"></i>' for c in ident['palette'])
    return (
        f'<section class="brand-id" data-testid="brand-identity" data-brand="{_esc(ident["brand"])}" '
        f'data-brand-en="{_esc(ident["brand_en"])}" data-monogram="{_esc(ident["monogram"])}" data-mood="{_esc(ident["mood"])}">'
        f'<div class="bid-banner" data-testid="brand-mood-banner" style="background:linear-gradient(120deg,{c1} 0%,{c2} 100%)">'
        f'<div class="bid-banner-glow"></div>'
        f'<div class="bid-emblem">{svg_big}</div>'
        f'<div class="bid-wordmark"><span class="bid-cat">{_esc(ident["category_en"])} · VIRTUAL BRAND</span>'
        f'<strong>{_esc(ident["brand"])}</strong><em>{_esc(ident["brand_en"])}</em>'
        f'<span class="bid-mood">“{_esc(ident["mood"])}”</span></div>'
        f'</div>'
        f'<div class="bid-strip" data-testid="brand-story">'
        f'<span class="bid-badge">{svg_small}</span>'
        f'<p>{_esc(ident["story"])}</p>'
        f'<span class="bid-palette" aria-label="브랜드 컬러">{dots}</span>'
        f'</div>'
        f'</section>'
    )


def _particle(brand):
    """은/는 조사 선택(가상 브랜드명 끝 글자 받침 기준)."""
    b = str(brand or '').strip()
    if not b:
        return '은'
    ch = b[-1]
    if _is_hangul_syllable(ch):
        return '은' if (ord(ch) - 0xAC00) % 28 else '는'
    if ch.isdigit():
        return '은'
    return '은'


# 상세 이미지 템플릿 공용 브랜드 아이덴티티 CSS
BRAND_CSS = """
.brand-id{width:700px;margin:0;padding:0;background:#fff;}
.brand-id .bid-banner{position:relative;display:flex;align-items:center;gap:18px;padding:20px 28px;color:#fff;overflow:hidden;}
.brand-id .bid-banner-glow{position:absolute;right:-60px;top:-80px;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,.16);}
.brand-id .bid-emblem{flex:0 0 auto;position:relative;z-index:1;line-height:0;filter:drop-shadow(0 4px 10px rgba(0,0,0,.22));}
.brand-id .bid-wordmark{position:relative;z-index:1;display:flex;flex-direction:column;min-width:0;}
.brand-id .bid-cat{font-size:9.5px;font-weight:800;letter-spacing:2.2px;opacity:.82;}
.brand-id .bid-wordmark strong{font-size:25px;font-weight:900;letter-spacing:-.6px;line-height:1.2;}
.brand-id .bid-wordmark em{font-style:normal;font-size:12px;font-weight:800;letter-spacing:2.6px;opacity:.9;margin-top:2px;}
.brand-id .bid-mood{font-size:11.5px;font-weight:700;opacity:.95;margin-top:5px;}
.brand-id .bid-strip{display:flex;align-items:center;gap:12px;padding:12px 28px;background:#f8f8f9;border-bottom:1px solid #ececee;}
.brand-id .bid-badge{flex:0 0 auto;line-height:0;}
.brand-id .bid-strip p{flex:1;min-width:0;margin:0;font-size:11.5px;line-height:1.55;color:#4b5563;font-weight:600;}
.brand-id .bid-palette{flex:0 0 auto;display:flex;gap:4px;}
.brand-id .bid-palette i{display:block;width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.12);}
"""
