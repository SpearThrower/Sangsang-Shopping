# -*- coding: utf-8 -*-
"""상상 쇼핑 상세 설명 이미지용 HTML 템플릿 4종 (패션 에디토리얼 · 뷰티/리빙 · 가전/테크 · 식품/고메)."""
import html

import os as _os
_ROOT = _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
try:
    from . import brand as B  # v23: 가상 브랜드 로고·워드마크·무드 섹션
except Exception:  # 단독 모듈로 로드될 때
    import brand as B
_FONT_PATH = _os.path.join(_ROOT, 'assets', 'fonts', 'PretendardVariable.woff2')
if not _os.path.isfile(_FONT_PATH):
    _FONT_PATH = '/workspace/work/imaginary-shopping/assets/fonts/PretendardVariable.woff2'
FONT_URL = 'file://' + _FONT_PATH

BASE_CSS = """
@font-face { font-family:'Pretendard'; src:url('__FONT_URL__') format('woff2'); font-weight:45 920; font-style:normal; font-display:block; }
*{box-sizing:border-box; -webkit-font-smoothing:antialiased; text-rendering:geometricPrecision;}
html,body{margin:0;padding:0;}
body{font-family:'Pretendard',sans-serif; width:700px; color:#111827; word-break:keep-all; overflow-wrap:anywhere; background:#fff;}
img{display:block;}
.crop{overflow:hidden;position:relative;background:#ececec;}
.crop img{width:100%;height:100%;object-fit:cover;display:block;}
""".replace('__FONT_URL__', FONT_URL)


def esc(s):
    return html.escape(str(s), quote=True)


def crop_img(photo, pos='50% 50%', zoom=1.0, extra=''):
    return f'<div class="crop {extra}"><img src="{photo}" style="object-position:{pos};transform:scale({zoom})"></div>'


def shell(title, css, body):
    return (f'<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>{esc(title)}</title>'
            f'<style>{BASE_CSS}{B.BRAND_CSS}{css}</style></head><body>{body}</body></html>')


# ===========================================================================
# 1) 패션 에디토리얼 (무신사 스타일) — 일반 패션 · 모노옷장 · 백화점 패션 하우스(다크 아틀리에 변주)
# ===========================================================================
FASHION_CSS = """
.f-wrap{width:700px;background:#fff;color:#111;}
.f-top{display:flex;justify-content:space-between;align-items:flex-end;padding:20px 28px 14px;border-bottom:1px solid #ededed;}
.f-logo{font-size:30px;font-weight:900;letter-spacing:-1.2px;}
.f-logo-sub{display:block;font-size:10px;font-weight:800;letter-spacing:2.4px;color:#6b7280;margin-top:5px;}
.f-top-r{text-align:right;font-size:11.5px;line-height:1.45;color:#6b7280;font-weight:500;}
.f-top-r b{display:block;color:#111;font-weight:800;font-size:12.5px;}
.f-hero{position:relative;height:414px;background:#e9e9ea;overflow:hidden;}
.f-hero img{width:100%;height:100%;object-fit:cover;object-position:50% 44%;}
.f-hero-grad{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 62%,rgba(0,0,0,.34));}
.f-hero-mark{position:absolute;right:26px;bottom:20px;z-index:2;color:#fff;font-size:22px;font-weight:900;letter-spacing:1px;text-shadow:0 1px 10px rgba(0,0,0,.35);}
.f-hero-tag{position:absolute;left:24px;bottom:22px;z-index:2;color:#fff;font-size:12px;font-weight:700;letter-spacing:.2px;opacity:.95;}
.f-caption{display:flex;justify-content:space-between;align-items:center;padding:12px 28px 13px;}
.f-caption strong{font-size:17px;font-weight:900;letter-spacing:-.4px;}
.f-caption span{font-size:11.5px;color:#6b7280;font-weight:600;}
.f-block{margin:0 28px 13px;background:#f6f6f7;border-radius:6px;padding:22px 24px 23px;}
.f-block h2{font-size:23px;font-weight:900;letter-spacing:-.8px;line-height:1.26;margin:0 0 5px;}
.f-sub{font-size:12px;color:#6b7280;font-weight:500;margin:0 0 14px;line-height:1.5;}
.f-style-row{display:flex;gap:18px;align-items:stretch;margin-top:12px;}
.f-style-img{width:162px;height:162px;flex:0 0 162px;border-radius:4px;}
.f-style-img img{object-position:50% 32%;transform:scale(1.35);}
.f-style-txt{flex:1;min-width:0;}
.f-style-tag{font-size:14.5px;font-weight:900;letter-spacing:-.3px;margin-bottom:9px;}
.f-pill{display:inline-block;background:#111;color:#fff;font-size:11px;font-weight:800;padding:5px 11px;border-radius:999px;margin-bottom:9px;}
.f-style-txt p{font-size:12.5px;line-height:1.68;color:#374151;margin:0;font-weight:500;}
.f-style-table{margin-top:14px;background:#fff;border:1px solid #e5e7eb;border-radius:4px;padding:11px 15px;}
.f-style-table-title{font-size:12.5px;font-weight:900;margin-bottom:9px;letter-spacing:-.2px;}
.f-style-row2{display:flex;gap:10px;font-size:11.5px;line-height:1.5;padding:4px 0;border-top:1px solid #f0f0f0;}
.f-style-row2:first-of-type{border-top:0;}
.f-style-row2 span{width:62px;flex:0 0 62px;color:#6b7280;font-weight:700;}
.f-style-row2 b{font-weight:600;color:#111827;flex:1;}
.f-fit-head{display:flex;align-items:baseline;justify-content:space-between;}
.f-fit-row{margin-top:11px;}
.f-fit-label{font-size:12px;font-weight:800;color:#111;margin-bottom:5px;}
.f-fit-label::before{content:'• ';color:#111;}
.f-fit-cells{display:flex;gap:8px;}
.f-fit-cell{flex:1;min-width:0;}
.f-fit-crop{height:104px;border-radius:3px;}
.f-fit-cell:nth-child(1) .crop img{}
.f-fit-cap{height:21px;line-height:21px;text-align:center;background:#7c7f84;color:#fff;font-size:10.5px;font-weight:700;letter-spacing:.2px;border-radius:0 0 3px 3px;margin-top:0;}
.f-fit-note{font-size:11px;color:#4b5563;line-height:1.55;margin:11px 0 0;padding-top:10px;border-top:1px dashed #d1d5db;}
.f-detail-grid{display:flex;gap:10px;margin-top:6px;}
.f-detail-cell{flex:1;min-width:0;}
.f-detail-crop{height:168px;border-radius:3px;}
.f-detail-cell h4{font-size:12.5px;font-weight:900;margin:8px 0 2px;letter-spacing:-.2px;}
.f-detail-cell p{font-size:11.5px;line-height:1.55;color:#4b5563;margin:0;font-weight:500;}
.f-info{margin-top:13px;background:#fff;border:1px solid #e5e7eb;border-radius:4px;padding:2px 15px;}
.f-info-row{display:flex;gap:10px;font-size:11.5px;line-height:1.45;padding:6px 0;border-top:1px solid #f0f0f0;}
.f-info-row:first-child{border-top:0;}
.f-info-row span{width:62px;flex:0 0 62px;color:#6b7280;font-weight:700;}
.f-info-row b{font-weight:600;color:#111827;flex:1;}
.f-foot{display:flex;justify-content:space-between;align-items:center;padding:12px 28px 16px;border-top:1px solid #ededed;font-size:11.5px;color:#6b7280;font-weight:600;}
.f-foot b{color:#111;font-weight:900;font-size:12.5px;}
.f-foot small{display:block;font-size:10px;color:#9ca3af;font-weight:500;margin-top:2px;}

/* 백화점 패션 하우스 — 딥 차콜 / 샴페인 골드 아틀리에 */
.f-wrap.lux{background:#131216;color:#efe7d6;}
.f-wrap.lux .f-top{border-bottom-color:rgba(200,162,83,.3);}
.f-wrap.lux .f-logo{color:#e6cd8a;font-weight:800;letter-spacing:3px;font-size:24px;}
.f-wrap.lux .f-logo-sub{color:#a3906a;}
.f-wrap.lux .f-top-r{color:#a79a80;}
.f-wrap.lux .f-top-r b{color:#efe7d6;}
.f-wrap.lux .f-hero{background:#1b1a20;}
.f-wrap.lux .f-hero-mark{color:#e6cd8a;font-weight:800;letter-spacing:3px;}
.f-wrap.lux .f-caption strong{color:#f6f0e2;}
.f-wrap.lux .f-caption span{color:#a3906a;}
.f-wrap.lux .f-block{background:#1b1a20;border:1px solid rgba(200,162,83,.22);}
.f-wrap.lux .f-block h2{color:#e6cd8a;font-weight:800;letter-spacing:-.3px;}
.f-wrap.lux .f-sub{color:#a79a80;}
.f-wrap.lux .f-pill{background:#c8a253;color:#17140f;}
.f-wrap.lux .f-style-txt p{color:#d8cdb8;}
.f-wrap.lux .f-style-table{background:#15141a;border-color:rgba(200,162,83,.25);}
.f-wrap.lux .f-style-row2{border-top-color:rgba(200,162,83,.14);}
.f-wrap.lux .f-style-row2 span{color:#a3906a;}
.f-wrap.lux .f-style-row2 b{color:#efe7d6;}
.f-wrap.lux .f-fit-label{color:#efe7d6;}
.f-wrap.lux .f-fit-cap{background:#3a3222;color:#e6cd8a;}
.f-wrap.lux .f-fit-note{color:#b7ab93;border-top-color:rgba(200,162,83,.25);}
.f-wrap.lux .f-crop{background:#232128;}
.f-wrap.lux .f-detail-cell h4{color:#e6cd8a;}
.f-wrap.lux .f-detail-cell p{color:#b7ab93;}
.f-wrap.lux .f-info{background:#15141a;border-color:rgba(200,162,83,.25);}
.f-wrap.lux .f-info-row{border-top-color:rgba(200,162,83,.14);}
.f-wrap.lux .f-info-row span{color:#a3906a;}
.f-wrap.lux .f-info-row b{color:#efe7d6;}
.f-wrap.lux .f-foot{border-top-color:rgba(200,162,83,.3);color:#a3906a;}
.f-wrap.lux .f-foot b{color:#e6cd8a;}
.f-wrap.lux .f-foot small{color:#7d735f;}
"""


def fashion_html(p, photo, d):
    typ = d['typ']
    lux = d.get('lux')
    sizes = typ['sizes']
    mode = typ['size_mode']
    short = d['short']
    platform = d['platform']

    top_logo = d['house_en'] if lux else p['brand']
    top_logo_sub = ('MAISON SANGSANG · ATELIER' if lux else f"{d['platform_mark']} EDITION")
    top_right = (f"<b>{d['house_name']} {d['house_en']}</b>" if lux else (f"<b>{p['brand']} 공식 셀렉션</b>" if p['brand'] == platform['name'] else f"<b>{p['brand']} · {platform['name']}</b>"))
    top_right += f"{p['category']} · {d['tagline']}"

    # 핏/사이즈 비교 행
    if mode == 'option':
        head, sub = typ['opt_head'], typ.get('opt_sub', '')
        fit_rows = [(None, sizes)]
    else:
        base_head, base_sub = d['fit_head']
        head = base_head
        sub = base_sub
        fit_rows = [('160cm 미만 · 2가지 핏 적용', [sizes[0], sizes[1]]),
                    ('160cm 초반 · 3가지 핏 적용', sizes),
                    ('160cm 후반 · 2가지 핏 적용', [sizes[1], sizes[2]])]

    fit_html = ''
    for ri, (label, cells) in enumerate(fit_rows):
        cell_html = ''
        n = len(cells)
        for ci, lab in enumerate(cells):
            pos_y = [18, 50, 82][ci % 3] if mode != 'option' else [30, 50, 70][ci % 3]
            zoom = (1.42, 1.68, 1.52)[(ci + ri) % 3] if mode != 'option' else 1.72
            cell_html += (f'<div class="f-fit-cell">{crop_img(photo, f"50% {pos_y}%", zoom, "f-fit-crop")}'
                          f'<div class="f-fit-cap">{esc(lab)}</div></div>')
        lbl_html = f'<div class="f-fit-label">{esc(label)}</div>' if label else ''
        fit_html += f'<div class="f-fit-row">{lbl_html}<div class="f-fit-cells">{cell_html}</div></div>'

    fit_note = ('모든 컷은 실제 상품 사진을 확대한 디테일입니다.' if mode == 'option'
                else f"{d['fit']} · 모델 키 기준이 아닌 상품 실측 기준의 추천 가이드입니다.")
    if mode == 'option':
        fit_head_html = f'<h2>{esc(head)}</h2><p class="f-sub">{esc(sub)}</p>'
    else:
        fit_head_html = f'<h2>{esc(head)}</h2><p class="f-sub">{esc(sub)} · {esc(d["fit"])}</p>'

    brand_block = B.brand_identity_html(p, d.get('brand_id'))
    style_rows = ''.join(f'<div class="f-style-row2"><span>{esc(k)}</span><b>{esc(v)}</b></div>' for k, v in d.get('styling', typ['styling']))
    detail_cells = ''
    for i, (t, desc) in enumerate(d.get('details', typ['details'])):
        pos = '50% 26%' if i == 0 else '50% 74%'
        detail_cells += (f'<div class="f-detail-cell">{crop_img(photo, pos, 1.9, "f-detail-crop")}'
                         f'<h4>{esc(t)}</h4><p>{esc(desc)}</p></div>')

    size_tag = '/'.join(sizes) if mode != 'option' else f"{len(sizes)}가지 옵션"
    info_rows = [('소재', d['fabric']), ('핏 · 사이즈', f"{d['fit']} · {size_tag}"), ('세탁', typ['care'])]
    if lux:
        info_rows.append(('제작', f"{d['house']['name']} {d['house']['en']} · {d['house']['origin']} · {d['house']['founded']}"))
    else:
        info_rows.append(('판매처', f"{platform['name']} · 정가 {d['msrp']:,}원 → {d['price']:,}원"))
    info_html = ''.join(f'<div class="f-info-row"><span>{esc(k)}</span><b>{esc(v)}</b></div>' for k, v in info_rows)

    price_txt = f"정가 {d['msrp']:,}원" if lux else f"정가 {d['msrp']:,}원 → <b>{d['price']:,}원</b>"
    if lux:
        price_txt = f"백화점 정가 {d['msrp']:,}원 · <b>100% 단독 판매</b>"

    body = f"""
<div class="f-wrap {'lux' if lux else ''}">
  <header class="f-top">
    <div><span class="f-logo">{esc(top_logo)}</span><span class="f-logo-sub">{esc(top_logo_sub)}</span></div>
    <div class="f-top-r">{top_right}</div>
  </header>
  {brand_block}
  <section class="f-hero">
    <img src="{photo}" alt="">
    <div class="f-hero-grad"></div>
    <span class="f-hero-tag">{esc(short)} · {esc(d['tagline'])}</span>
    <span class="f-hero-mark">{esc(d['house_en'] if lux else d['platform_mark'])}</span>
  </section>
  <div class="f-caption">
    <strong>{esc(short)}</strong>
    <span>{esc(p['brand'])} · {esc(d['category_label'])}</span>
  </div>
  <section class="f-block f-styling">
    <h2>{'ATELIER STYLING' if lux else f"이 상품과 매칭하는 스타일링"}</h2>
    <p class="f-sub">{esc(d['styling_head'])}</p>
    <div class="f-style-row">
      <div class="crop f-style-img"><img src="{photo}" style="object-position:50% 30%;transform:scale(1.35)"></div>
      <div class="f-style-txt">
        <div class="f-style-tag">[{esc(size_tag)} 선택] {esc(short)}</div>
        <span class="f-pill">{esc(p['brand'])} comment</span>
        <p>{esc(d.get('comment', typ['comment']))}</p>
      </div>
    </div>
    <div class="f-style-table">
      <div class="f-style-table-title">{'Atelier Styling' if lux else 'Styling'}</div>
      {style_rows}
    </div>
  </section>
  <section class="f-block f-fit">
    {fit_head_html}
    {fit_html}
    <p class="f-fit-note">{esc(fit_note)}</p>
  </section>
  <section class="f-block f-detail">
    <h2>{'DETAIL & FABRIC' if lux else '소재와 디테일을 가까이'}</h2>
    <p class="f-sub">{esc(d['fabric'])} 컷을 확대해 봉제와 마감을 확인해 보세요.</p>
    <div class="f-detail-grid">{detail_cells}</div>
    <div class="f-info">{info_html}</div>
  </section>
  <footer class="f-foot">
    <div>{esc(p['brand'])} · {esc(p['name'])}<small>본 상세페이지는 가상 시뮬레이션 상품 설명입니다.</small></div>
    <div>{price_txt}</div>
  </footer>
</div>"""
    return shell(f"{p['name']} 상세", FASHION_CSS, body)


# ===========================================================================
# 2) 뷰티 · 향수 · 리빙·케어 (수려한 보윤 스타일)
# ===========================================================================
BEAUTY_CSS = """
.b-wrap{width:700px;background:#f6f0e7;color:#2a211a;position:relative;overflow:hidden;}
.b-hero{position:relative;padding:44px 0 0;background:linear-gradient(160deg,#f2ede4 0%,#efe4d2 46%,#f8f1e5 100%);overflow:hidden;}
.b-blob{position:absolute;border-radius:50%;filter:blur(2px);opacity:.55;}
.b-blob1{width:320px;height:320px;left:-120px;top:60px;background:radial-gradient(circle,#e8d5b5,rgba(232,213,181,0));}
.b-blob2{width:420px;height:420px;right:-150px;top:120px;background:radial-gradient(circle,#f4e6d0,rgba(244,230,208,0));}
.b-hero-in{position:relative;z-index:2;text-align:center;}
.b-brand{font-size:23px;font-weight:800;letter-spacing:3px;color:#463728;font-family:'Pretendard',sans-serif;}
.b-brand span{font-size:12px;letter-spacing:1px;font-weight:600;color:#9a8b76;margin-left:8px;}
.b-eyebrow{font-size:21px;font-weight:600;letter-spacing:-.4px;margin:28px 0 8px;color:#3d3228;}
.b-big{font-size:62px;font-weight:900;letter-spacing:-2.8px;margin:0;line-height:1.12;color:#231a12;}
.b-en{font-size:13px;font-weight:700;letter-spacing:3.6px;color:#6d5b47;margin-top:14px;}
.b-stage{position:relative;height:474px;margin-top:18px;}
.b-prod{position:absolute;left:50%;top:2px;transform:translateX(-50%);width:434px;height:434px;border-radius:22px;overflow:hidden;box-shadow:0 26px 50px rgba(96,72,40,.26);border:1px solid rgba(255,255,255,.6);}
.b-prod img{width:100%;height:100%;object-fit:cover;}
.b-shadow{position:absolute;left:50%;bottom:2px;transform:translateX(-50%);width:456px;height:38px;border-radius:50%;background:radial-gradient(ellipse,rgba(120,90,50,.30),rgba(120,90,50,0) 70%);}
.b-band{background:#b08a5c;color:#fff;text-align:center;font-size:11.5px;font-weight:700;letter-spacing:2.6px;padding:12px 10px;white-space:nowrap;overflow:hidden;}
.b-check{padding:54px 44px 40px;background:linear-gradient(180deg,#fbf7f0 0%,#f7f1e6 100%);position:relative;}
.b-check::before{content:'BOYUN';position:absolute;left:-10px;top:40px;font-size:120px;font-weight:900;color:rgba(160,130,90,.07);letter-spacing:-4px;}
.b-q{position:relative;z-index:2;text-align:center;font-size:44px;font-weight:900;letter-spacing:-1.8px;line-height:1.25;margin:0 0 30px;color:#1f1710;}
.b-q em{font-style:normal;color:#d9552f;margin-left:8px;}
.b-list{position:relative;z-index:2;}
.b-row{display:flex;align-items:center;min-height:61px;border-bottom:1px solid #d9cfbf;font-size:18.5px;font-weight:600;letter-spacing:-.5px;color:#33291f;}
.b-row:last-child{border-bottom:0;}
.b-row mark{background:linear-gradient(transparent 54%, #f6c7b4 54%);color:inherit;font-weight:800;padding:0 2px;}
.b-info{padding:0 44px 46px;background:#f7f1e6;}
.b-info-kicker{display:inline-block;background:#2a211a;color:#f6e7cf;font-size:11px;font-weight:800;letter-spacing:2.4px;padding:6px 14px;border-radius:999px;margin-bottom:14px;}
.b-info-grid{display:flex;gap:10px;}
.b-info-card{flex:1;background:#fffaf2;border:1px solid #e5d8c3;border-radius:14px;padding:16px 16px 18px;min-width:0;}
.b-info-card b{display:block;font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:#b08a5c;margin-bottom:8px;}
.b-info-card p{margin:0;font-size:13px;line-height:1.55;font-weight:700;color:#33291f;}
.b-foot{display:flex;justify-content:space-between;align-items:center;padding:16px 44px 20px;background:#efe6d6;border-top:1px solid #e0d2bc;font-size:11.5px;color:#7a6a55;font-weight:600;}
.b-foot b{color:#2a211a;font-weight:900;font-size:12.5px;}
.b-foot small{display:block;font-size:10px;color:#a0907a;font-weight:500;margin-top:2px;}

/* 백화점 니치 향수 — 아이보리 & 샴페인 골드 */
.b-wrap.lux{background:#f3ede2;color:#1c1712;}
.b-wrap.lux .b-hero{background:linear-gradient(160deg,#f4efe6 0%,#e9dcc6 48%,#f8f2e7 100%);}
.b-wrap.lux .b-brand{color:#7a6236;letter-spacing:4px;}
.b-wrap.lux .b-big{color:#17130e;letter-spacing:-2px;}
.b-wrap.lux .b-en{color:#8a6f3f;}
.b-wrap.lux .b-band{background:#1c1712;color:#d8b878;}
.b-wrap.lux .b-q em{color:#a9772a;}
.b-wrap.lux .b-row mark{background:linear-gradient(transparent 54%, #e9cf9c 54%);}
.b-wrap.lux .b-info{background:#f5efe5;}
.b-wrap.lux .b-info-card{background:#fbf7ef;border-color:#dccbaa;}
.b-wrap.lux .b-info-card b{color:#9a7a3f;}
.b-wrap.lux .b-foot{background:#e9dfcd;border-top-color:#d6c5a4;color:#7d6a4e;}
.b-wrap.lux .b-foot b{color:#1c1712;}
.b-wrap.lux .b-check::before{content:'MAISON';left:8px;letter-spacing:2px;font-size:96px;}
"""


def beauty_html(p, photo, d):
    c = d['beauty']
    lux = c.get('lux')
    brand_en = c['en']
    brand_kr = p['brand'] if not lux else ''
    checks = ''.join(f'<div class="b-row"><span>{row}</span></div>' for row in c['checks'])
    info_cards = ''.join(f'<div class="b-info-card"><b>{esc(k)}</b><p>{esc(v)}</p></div>' for k, v in c['info'])
    brand_html = f"{esc(brand_en)}" + (f" <span>{esc(p['brand'])}</span>" if brand_kr else "")
    brand_block = B.brand_identity_html(p, d.get('brand_id'))
    price_txt = (f"백화점 정가 {d['msrp']:,}원 · 100% 단독 판매" if lux
                 else f"정가 {d['msrp']:,}원 → <b>{d['price']:,}원</b> · {esc(d['platform']['name'])}")

    body = f"""
<div class="b-wrap {'lux' if lux else ''}">
  <section class="b-hero">
    <div class="b-blob b-blob1"></div><div class="b-blob b-blob2"></div>
    <div class="b-hero-in">
      <div class="b-brand">{brand_html}</div>
      <p class="b-eyebrow">{esc(c['eyebrow'])}</p>
      <h1 class="b-big">{esc(c['big'])}</h1>
      <div class="b-en">{esc(c['en_line'])}</div>
      <div class="b-stage">
        <div class="b-prod"><img src="{photo}" alt=""></div>
        <div class="b-shadow"></div>
      </div>
    </div>
  </section>
  {brand_block}
  <div class="b-band">{esc(c['band'])}</div>
  <section class="b-check">
    <h2 class="b-q">{esc(c['q_black'])} <em>{esc(c['q_accent'])}</em></h2>
    <div class="b-list">{checks}</div>
  </section>
  <section class="b-info">
    <div class="b-info-kicker">{'NOTE & DETAIL' if lux else 'CHECK POINT'}</div>
    <div class="b-info-grid">{info_cards}</div>
  </section>
  <footer class="b-foot">
    <div>{esc(p['brand'])} · {esc(p['name'])}<small>본 상세페이지는 가상 시뮬레이션 상품 설명입니다.</small></div>
    <div>{price_txt}</div>
  </footer>
</div>"""
    return shell(f"{p['name']} 상세", BEAUTY_CSS, body)


# ===========================================================================
# 3) 가전 · 테크 · 주방/생활 (테팔×지마켓 / IT 스펙 스타일)
# ===========================================================================
TECH_CSS = """
.t-wrap{width:700px;background:#fff8e2;color:#171717;}
.t-hero{position:relative;padding:26px 0 0;overflow:hidden;background:linear-gradient(160deg,#6d0b18 0%,#b3162a 44%,#e11d48 76%,#f59e0b 128%);}
.t-hero::before{content:'';position:absolute;inset:0;background:radial-gradient(circle at 50% 18%,rgba(255,255,255,.20),rgba(255,255,255,0) 55%);}
.t-top{position:relative;z-index:2;text-align:center;}
.t-partner{display:inline-flex;align-items:center;gap:8px;background:#fff;color:#111;font-size:15px;font-weight:900;letter-spacing:-.3px;padding:9px 24px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.16);}
.t-partner em{font-style:normal;color:#e11d48;font-weight:900;}
.t-kicker{position:relative;z-index:2;text-align:center;font-size:23px;font-weight:800;letter-spacing:-.6px;margin-top:22px;color:#fff3c4;}
.t-title{position:relative;z-index:2;text-align:center;font-size:52px;font-weight:900;letter-spacing:-2.4px;line-height:1.14;margin:8px 20px 0;color:#ffd81f;text-shadow:0 3px 0 rgba(0,0,0,.18);}
.t-period{position:relative;z-index:2;text-align:center;font-size:18px;font-weight:800;letter-spacing:.2px;color:#fff;margin-top:12px;}
.t-stage{position:relative;z-index:2;height:392px;margin-top:-2px;}
.t-prod{position:absolute;left:50%;top:26px;transform:translateX(-50%);width:360px;height:360px;border-radius:28px;overflow:hidden;background:#fff;box-shadow:0 22px 44px rgba(0,0,0,.32);border:5px solid #fff;}
.t-prod img{width:100%;height:100%;object-fit:cover;}
.t-float{position:absolute;border-radius:999px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-weight:900;box-shadow:0 8px 18px rgba(0,0,0,.25);}
.t-f1{left:26px;bottom:22px;background:#111;color:#fff;padding:0 18px;min-width:124px;height:66px;}
.t-f1 b{font-size:19px;letter-spacing:-.6px;line-height:1.1;}
.t-f1 span{font-size:9.5px;letter-spacing:1.2px;opacity:.75;margin-top:2px;}
.t-f2{right:26px;top:52px;background:#fff;color:#e11d48;min-width:96px;height:96px;border-radius:50%;flex-direction:column;}
.t-f2 b{font-size:27px;line-height:1;letter-spacing:-1px;}
.t-f2 span{font-size:9.5px;font-weight:800;letter-spacing:1.4px;color:#111;margin-top:3px;}
.t-points{padding:8px 30px 20px;background:#ffd84d;}
.t-points-title{text-align:center;font-size:14px;font-weight:900;letter-spacing:3px;color:#7a2e00;margin-bottom:12px;}
.t-points-title em{font-style:normal;background:#7a2e00;color:#ffe98a;padding:3px 9px;border-radius:999px;margin-left:6px;letter-spacing:1.5px;}
.t-point-card{display:flex;gap:14px;align-items:center;background:#fff;border-radius:18px;padding:16px 18px;margin-bottom:10px;box-shadow:0 3px 0 rgba(122,46,0,.14);}
.t-num{flex:0 0 54px;width:54px;height:54px;border-radius:16px;background:#e11d48;color:#fff;display:flex;align-items:center;justify-content:center;font-size:21px;font-weight:900;letter-spacing:-.5px;}
.t-point-card h3{margin:0 0 4px;font-size:19px;font-weight:900;letter-spacing:-.6px;color:#171717;}
.t-point-card p{margin:0;font-size:12.5px;line-height:1.5;color:#4b5563;font-weight:600;}
.t-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:12px;}
.t-chip{background:#fff;border:1.5px solid #7a2e00;color:#7a2e00;font-size:11.5px;font-weight:800;padding:6px 12px;border-radius:999px;}
.t-sec{margin:18px 30px 0;background:#fff;border-radius:18px;padding:20px 22px 22px;border:1px solid #f0dfae;}
.t-sec h2{font-size:19px;font-weight:900;letter-spacing:-.6px;margin:0 0 12px;display:flex;align-items:center;gap:8px;}
.t-sec h2::before{content:'';width:6px;height:19px;background:#e11d48;border-radius:3px;display:inline-block;}
.t-box ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;}
.t-box li{font-size:12.5px;font-weight:700;color:#374151;display:flex;align-items:center;gap:7px;}
.t-box li::before{content:'✓';color:#e11d48;font-weight:900;}
.t-table table{width:100%;border-collapse:collapse;font-size:12.5px;}
.t-table th{width:112px;text-align:left;color:#6b7280;font-weight:700;padding:9px 8px;border-top:1px solid #f2e6c4;vertical-align:top;font-size:11.5px;}
.t-table td{color:#111827;font-weight:700;padding:9px 6px;border-top:1px solid #f2e6c4;line-height:1.5;}
.t-table tr:first-child th,.t-table tr:first-child td{border-top:0;}
.t-price{color:#e11d48;font-weight:900;}
.t-caution{margin:18px 30px 0;background:#fff1c2;border:1px dashed #b45309;border-radius:14px;padding:16px 20px 18px;}
.t-caution h2{font-size:14px;font-weight:900;margin:0 0 8px;color:#7a2e00;letter-spacing:-.3px;}
.t-caution li{font-size:11px;line-height:1.65;color:#5c3b12;font-weight:600;margin-left:14px;}
.t-foot{display:flex;justify-content:space-between;align-items:center;margin-top:20px;padding:16px 30px 20px;border-top:1px solid #ecd89b;font-size:11.5px;color:#6b5a35;font-weight:600;background:#fff3cc;}
.t-foot b{color:#171717;font-weight:900;font-size:12.5px;}
.t-foot small{display:block;font-size:10px;color:#9a875e;font-weight:500;margin-top:2px;}

/* 번개전자 — 일렉트릭 블루 */
.t-wrap.lightning{background:#eef6ff;}
.t-wrap.lightning .t-hero{background:linear-gradient(160deg,#081a3f 0%,#123c9a 46%,#1d4ed8 78%,#0284c7 100%);}
.t-wrap.lightning .t-partner em{color:#1d4ed8;}
.t-wrap.lightning .t-kicker{color:#bfdbfe;}
.t-wrap.lightning .t-title{color:#fff;}
.t-wrap.lightning .t-period{color:#dbeafe;}
.t-wrap.lightning .t-f2{color:#1d4ed8;}
.t-wrap.lightning .t-points{background:#ffd84d;}
.t-wrap.lightning .t-num{background:#1d4ed8;}
.t-wrap.lightning .t-chip{border-color:#1d4ed8;color:#1d4ed8;}
.t-wrap.lightning .t-sec{border-color:#dbeafe;}
.t-wrap.lightning .t-sec h2::before{background:#1d4ed8;}
.t-wrap.lightning .t-box li::before{color:#1d4ed8;}
.t-wrap.lightning .t-table th,.t-wrap.lightning .t-table td{border-top-color:#e3eefc;}
.t-wrap.lightning .t-price{color:#1d4ed8;}
.t-wrap.lightning .t-caution{background:#e8f1ff;border-color:#2563eb;}
.t-wrap.lightning .t-caution h2{color:#1e3a8a;}
.t-wrap.lightning .t-caution li{color:#1e3a8a;}
.t-wrap.lightning .t-foot{background:#e6f0ff;border-top-color:#cfe0fb;color:#47618f;}
.t-wrap.lightning .t-foot small{color:#7a8fb5;}

/* 노르드 사운드 하이엔드 오디오 — 딥 네이비 & 골드 */
.t-wrap.audio{background:#0c1726;color:#f2ead8;}
.t-wrap.audio .t-hero{background:linear-gradient(160deg,#06121f 0%,#0c2a4a 58%,#12406e 100%);}
.t-wrap.audio .t-partner em{color:#c8a253;}
.t-wrap.audio .t-kicker{color:#c8a253;letter-spacing:2px;font-size:19px;}
.t-wrap.audio .t-title{color:#f2ead8;text-shadow:none;letter-spacing:-1px;}
.t-wrap.audio .t-period{color:#c8a253;}
.t-wrap.audio .t-f2{color:#c8a253;}
.t-wrap.audio .t-points{background:#e9dcbf;}
.t-wrap.audio .t-point-card{background:#fffaf0;}
.t-wrap.audio .t-num{background:#0c2a4a;color:#e6cd8a;}
.t-wrap.audio .t-sec{background:#10233a;border-color:rgba(200,162,83,.3);}
.t-wrap.audio .t-sec h2{color:#e6cd8a;}
.t-wrap.audio .t-sec h2::before{background:#c8a253;}
.t-wrap.audio .t-box li{color:#d8cdb8;}
.t-wrap.audio .t-box li::before{color:#c8a253;}
.t-wrap.audio .t-table th{color:#a79a80;}
.t-wrap.audio .t-table td{color:#f2ead8;border-top-color:rgba(200,162,83,.18);}
.t-wrap.audio .t-table th{border-top-color:rgba(200,162,83,.18);}
.t-wrap.audio .t-price{color:#e6cd8a;}
.t-wrap.audio .t-caution{background:#10233a;border-color:#c8a253;}
.t-wrap.audio .t-caution h2{color:#e6cd8a;}
.t-wrap.audio .t-caution li{color:#c9bda4;}
.t-wrap.audio .t-foot{background:#0a1a2c;border-top-color:rgba(200,162,83,.3);color:#a79a80;}
.t-wrap.audio .t-foot b{color:#e6cd8a;}
.t-wrap.audio .t-foot small{color:#7d735f;}
"""


def tech_html(p, photo, d):
    theme = d['theme']
    short = d['short']
    rate = d['rate']
    stat1 = d['stat1']
    stat2 = d.get('stat2', '')
    points = d['points']
    chips = d['chips']
    box_items = d['box_items']
    spec_rows = d['spec_rows']
    cautions = d['cautions']
    shipping_line = d['shipping_line']

    chips_html = ''.join(f'<span class="t-chip">{esc(c)}</span>' for c in chips)
    box_html = ''.join(f'<li>{esc(x)}</li>' for x in box_items)
    spec_html = ''.join(f'<tr><th>{esc(k)}</th><td>{v}</td></tr>' for k, v in spec_rows)
    caution_html = ''.join(f'<li>{esc(x)}</li>' for x in cautions)
    brand_block = B.brand_identity_html(p, d.get('brand_id'))

    body = f"""
<div class="t-wrap {theme}">
  <section class="t-hero">
    <div class="t-top"><span class="t-partner">{esc(d['platform_short'])} <em>×</em> {esc(p['brand'])}</span></div>
    <div class="t-kicker">{esc(d['kicker'])}</div>
    <h1 class="t-title">{esc(short)}</h1>
    <div class="t-period">{esc(d['period'])}</div>
    <div class="t-stage">
      <div class="t-prod"><img src="{photo}" alt=""></div>
      <div class="t-float t-f1"><b>{esc(stat1)}</b><span>KEY SPEC</span></div>
      <div class="t-float t-f2"><b>{esc(d['sale_big'])}</b><span>{esc(d['sale_small'])}</span></div>
    </div>
  </section>
  {brand_block}
  <section class="t-points">
    <div class="t-points-title">POINT <em>01 · 02</em></div>
    <div class="t-point-card"><div class="t-num">01</div><div><h3>{esc(points[0][0])}</h3><p>{esc(points[0][1])}</p></div></div>
    <div class="t-point-card"><div class="t-num">02</div><div><h3>{esc(points[1][0])}</h3><p>{esc(points[1][1])}</p></div></div>
    <div class="t-chips">{chips_html}</div>
  </section>
  <section class="t-sec t-box">
    <h2>구성품 안내</h2>
    <ul>{box_html}</ul>
  </section>
  <section class="t-sec t-table">
    <h2>사양 요약표</h2>
    <table>{spec_html}</table>
  </section>
  <section class="t-caution">
    <h2>구매 · A/S 유의사항</h2>
    <ul>{caution_html}</ul>
  </section>
  <footer class="t-foot">
    <div>{esc(p['brand'])} · {esc(p['name'])}<small>본 상세페이지는 가상 시뮬레이션 상품 설명입니다.</small></div>
    <div>{esc(shipping_line)}</div>
  </footer>
</div>"""
    return shell(f"{p['name']} 상세", TECH_CSS, body)


# ===========================================================================
# 4) 식품 · 고메 (엄마네한우 스타일)
# ===========================================================================
FOOD_CSS = """
.d-wrap{width:700px;background:#f5f1ea;color:#241f1a;}
.d-dark{background:#211d1a;color:#f3ece0;padding:44px 44px 0;text-align:center;position:relative;}
.d-top{font-size:15px;font-weight:600;letter-spacing:-.2px;color:#cbbfa9;}
.d-brand{font-size:46px;font-weight:900;letter-spacing:-1.8px;margin:4px 0 18px;color:#fff;}
.d-brand em{font-style:normal;color:#e3b25c;}
.d-line{width:1px;height:38px;background:rgba(255,255,255,.35);margin:0 auto 20px;}
.d-prelude{font-size:13px;line-height:1.7;color:#b9ac95;font-weight:500;margin:0 auto 18px;max-width:560px;}
.d-question{font-size:37px;font-weight:900;letter-spacing:-1.4px;line-height:1.28;margin:0 0 16px;color:#fff;}
.d-question em{font-style:normal;color:#e3b25c;}
.d-desc{font-size:14px;line-height:1.72;color:#cfc3ae;font-weight:500;margin:0 auto;max-width:570px;}
.d-docs{display:flex;gap:14px;justify-content:center;margin-top:24px;padding-bottom:26px;position:relative;}
.d-doc{position:relative;flex:1;max-width:268px;background:#fbf8f2;color:#2a2420;border-radius:4px;padding:14px 16px 15px;text-align:left;box-shadow:0 10px 22px rgba(0,0,0,.35);transform:rotate(-1.2deg);}
.d-doc:nth-child(2){transform:rotate(1.1deg);}
.d-doc-head{font-size:13px;font-weight:900;letter-spacing:-.3px;border-bottom:1.5px solid #2a2420;padding-bottom:6px;margin-bottom:7px;}
.d-doc p{font-size:10.5px;line-height:1.5;color:#5b5248;margin:0;font-weight:600;}
.d-stamp{position:absolute;right:10px;bottom:8px;width:58px;height:58px;border:2.5px solid #c0392b;border-radius:50%;color:#c0392b;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;transform:rotate(-12deg);letter-spacing:-.3px;opacity:.9;text-align:center;line-height:1.15;}
.d-arrow{position:absolute;left:50%;bottom:-1px;transform:translateX(-50%);width:0;height:0;border-left:14px solid transparent;border-right:14px solid transparent;border-top:14px solid #211d1a;}
.d-cream{padding:38px 44px 8px;text-align:center;}
.d-cream h2{font-size:30px;font-weight:900;letter-spacing:-1.1px;line-height:1.3;margin:0 0 10px;color:#241f1a;}
.d-cream h2 em{font-style:normal;color:#b3271e;}
.d-cream .d-claim{font-size:13.5px;line-height:1.65;color:#5d5348;font-weight:600;margin:0 auto 20px;max-width:570px;}
.d-closeup{height:330px;border-radius:10px;overflow:hidden;box-shadow:0 12px 26px rgba(60,40,20,.18);}
.d-closeup img{object-position:50% 50%;transform:scale(1.92);}
.d-closeup-cap{font-size:12px;font-weight:700;color:#6b5e4f;margin:10px 0 0;}
.d-cert-row{display:flex;gap:10px;justify-content:center;margin-top:18px;}
.d-cert{flex:1;background:#fff;border:1px solid #ded3c2;border-radius:8px;padding:11px 8px;font-size:11.5px;font-weight:800;color:#463b2e;letter-spacing:-.2px;}
.d-cert b{display:block;color:#b3271e;font-size:15px;font-weight:900;margin-bottom:2px;}
.d-check{margin:26px 44px 0;background:#fbf8f3;border:1px solid #e2d7c5;border-radius:14px;padding:26px 26px 24px;text-align:center;}
.d-pill{display:inline-block;background:#211d1a;color:#f3ece0;font-size:11.5px;font-weight:800;letter-spacing:2.2px;padding:6px 16px;border-radius:999px;}
.d-check h3{font-size:25px;font-weight:900;letter-spacing:-.9px;line-height:1.32;margin:12px 0 18px;color:#241f1a;}
.d-flow{display:flex;gap:16px;justify-content:center;align-items:stretch;text-align:center;}
.d-flow-col{flex:1;min-width:0;}
.d-flow-col h4{font-size:13.5px;font-weight:900;margin:0 0 10px;display:inline-flex;align-items:center;gap:6px;}
.d-flow-col.old h4{color:#6b7280;}
.d-flow-col.our h4{color:#b3271e;}
.d-step{background:#ece7df;color:#5f574d;border-radius:6px;font-size:11.5px;font-weight:700;padding:7px 6px;margin:0 auto;max-width:200px;}
.d-flow-col.our .d-step{background:#211d1a;color:#f6efe2;font-weight:800;}
.d-arrowdown{font-size:10px;color:#a59a89;line-height:1;margin:3px 0;}
.d-flow-note{font-size:12.5px;font-weight:700;color:#463b2e;margin:16px 0 0;line-height:1.55;}
.d-foot{display:flex;justify-content:space-between;align-items:center;margin-top:24px;padding:16px 44px 20px;background:#211d1a;color:#b9ac95;font-size:11.5px;font-weight:600;letter-spacing:-.1px;}
.d-foot b{color:#e3b25c;font-weight:900;font-size:12.5px;}
.d-foot small{display:block;font-size:10px;color:#8b7f6c;font-weight:500;margin-top:2px;}
"""


def food_html(p, photo, d):
    f = d['food']
    docs = ''
    for i, (title, line) in enumerate(f['docs']):
        stamp = ('검사필' if i == 1 else '정품')
        docs += (f'<div class="d-doc"><div class="d-doc-head">{esc(title)}</div><p>품목 : {esc(p["name"])}<br>'
                 f'내용 : {esc(line)}<br>발급 : {esc(p["brand"])} 품질관리팀</p><span class="d-stamp">{stamp}</span></div>')

    def flow_col(cls, title, steps):
        inner = '<div class="d-arrowdown">▼</div>'.join(f'<div class="d-step">{esc(s)}</div>' for s in steps)
        return f'<div class="d-flow-col {cls}"><h4>{esc(title)}</h4>{inner}</div>'

    our_title = f"{p['brand']} 직송" if f['flow'] == 'farm' else f"{p['brand']} 출고"
    flow_html = flow_col('old', '기존 유통', f['old_steps']) + flow_col('our', our_title, f['our_steps'])
    if d.get('isLux'):
        certs = f'<div class="d-cert-row"><div class="d-cert"><b>{esc(f["grade"].split("·")[0].strip())}</b>{esc(f["origin"])}</div><div class="d-cert"><b>100% 단독 판매</b>백화점 정가 {d["msrp"]:,}원</div></div>'
        price_html = f'<div>백화점 정가 {d["msrp"]:,}원 · <b>단독 판매</b></div>'
    else:
        certs = f'<div class="d-cert-row"><div class="d-cert"><b>{esc(f["grade"].split("·")[0].strip())}</b>{esc(f["origin"])}</div><div class="d-cert"><b>{esc(d["rate"])}% 절약</b>정가 {d["msrp"]:,}원 → {d["price"]:,}원</div></div>'
        price_html = f'<div>정가 {d["msrp"]:,}원 → <b>{d["price"]:,}원</b></div>'

    doc_head = ('1++ 등급만 고집하는' if f.get('gourmet') else '원산지부터 다른').strip()
    brand_html = p['brand']
    q_html = d['q_html']
    q_prefix = d.get('q_prefix', '시중에서 산')
    brand_block = B.brand_identity_html(p, d.get('brand_id'))

    body = f"""
<div class="d-wrap">
  <section class="d-dark">
    <div class="d-top">{esc(doc_head)}</div>
    <h1 class="d-brand">{esc(brand_html)}<em>의 철학</em></h1>
    <div class="d-line"></div>
    <p class="d-prelude">‘{esc(f['kicker'])}’ — {esc(doc_head)}<br>‘{esc(f['grade'])}’</p>
    <h2 class="d-question">{esc(q_prefix)} {q_html}</h2>
    <p class="d-desc">여러 등급의 제품을 섞어 팔거나, 오래된 재고를 섞어 보내는 경우가 있습니다.<br>저희는 <b style="color:#fff">{esc(d['brand_point'])}</b>만을 고집합니다.</p>
    <div class="d-docs">{docs}</div>
    <div class="d-arrow"></div>
  </section>
  {brand_block}
  <section class="d-cream">
    <h2>{esc(p['brand'])}은 <em>{esc(f['grade'].split('·')[0].strip())}</em>만을 고집합니다.</h2>
    <p class="d-claim">{esc(f['claim'])}</p>
    {crop_img(photo, '50% 50%', 1.92, 'd-closeup')}
    <p class="d-closeup-cap">{esc(f['closeup'])}</p>
    {certs}
  </section>
  <section class="d-check">
    <span class="d-pill">CHECK POINT</span>
    <h3>불필요한 유통 과정은 줄이고,<br>품질과 신선도는 UP</h3>
    <div class="d-flow">{flow_html}</div>
    <p class="d-flow-note">중간 유통과정을 간소화하여 합리적인 가격에 제공합니다.</p>
  </section>
  <footer class="d-foot">
    <div>{esc(p['brand'])} · {esc(p['name'])}<small>원산지 {esc(f['origin'])} · 보관 {esc(f['storage'])} · 가상 시뮬레이션</small></div>
    {price_html}
  </footer>
</div>"""
    return shell(f"{p['name']} 상세", FOOD_CSS, body)
