#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""상상 쇼핑 Phase 2 — Capacitor Android 런처 아이콘·스플래시 생성기.

원본 로고: icons/icon.svg (순백 #FFFFFF 배경 + 딥 블루 #0B2A6B `ㅅ` 3개 삼각형)
  · path1 (208,220) → (256,127) → (304,230)   상단
  · path2 (114,372) → (160,273) → (206,382)    좌하
  · path3 (306,372) → (352,273) → (398,382)    우하
  stroke-width 34 · round cap/join

생성 대상 (android/app/src/main/res):
  · mipmap-*/ic_launcher.png          (48 / 72 / 96 / 144 / 192)   흰 배경 + 심볼 (full-bleed)
  · mipmap-*/ic_launcher_round.png    (원형 마스크, 바깥 투명)
  · mipmap-*/ic_launcher_foreground.png (108dp 적응형 전경: 투명 배경 + 안전 영역 중앙 심볼)
  · drawable*/splash.png              (기존 템플릿 크기 그대로 흰 배경 + 중앙 로고)

실행: python3 tools/android_assets.py
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
PREVIEW = os.path.join(ROOT, 'tmp', 'android-assets-preview.png')

BLUE = (11, 42, 107)      # #0B2A6B
WHITE = (255, 255, 255)   # #FFFFFF

# icon.svg 좌표계(512×512)
SVG_SIZE = 512.0
STROKE = 34.0
PATHS = [
    [(208.0, 220.0), (256.0, 127.0), (304.0, 230.0)],
    [(114.0, 372.0), (160.0, 273.0), (206.0, 382.0)],
    [(306.0, 372.0), (352.0, 273.0), (398.0, 382.0)],
]
# 스트로크 캡(반지름 17) 포함 심볼 경계 상자
BBOX = (97.0, 110.0, 415.0, 399.0)   # left, top, right, bottom
BBOX_CX = (BBOX[0] + BBOX[2]) / 2.0
BBOX_CY = (BBOX[1] + BBOX[3]) / 2.0
BBOX_W = BBOX[2] - BBOX[0]
BBOX_H = BBOX[3] - BBOX[1]

SS = 4  # 슈퍼샘플링 배율


def _draw_symbol(draw, scale, ox, oy, color=BLUE):
    """512 좌표계의 심볼을 (scale, ox, oy) 변환으로 그린다. 좌표: X = x*scale + ox."""
    sw = max(1, int(round(STROKE * scale)))
    r = STROKE * scale / 2.0
    for path in PATHS:
        pts = [(x * scale + ox, y * scale + oy) for (x, y) in path]
        draw.line(pts, fill=color, width=sw, joint='curve')
        for (px, py) in pts:
            draw.ellipse((px - r, py - r, px + r, py + r), fill=color)


def make_symbol_layer(size, symbol_fraction=1.0, bg=None, circle=False):
    """size×size RGBA 이미지. symbol_fraction: 심볼 너비 / 캔버스 너비."""
    w = h = size
    big = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    if bg is not None:
        if circle:
            d.ellipse((0, 0, w * SS - 1, h * SS - 1), fill=bg)
        else:
            d.rectangle((0, 0, w * SS - 1, h * SS - 1), fill=bg)
    # 심볼을 symbol_fraction 만큼 채우고 정중앙 배치
    target_w = (w * SS) * symbol_fraction
    scale = target_w / BBOX_W
    ox = (w * SS) / 2.0 - BBOX_CX * scale
    oy = (h * SS) / 2.0 - BBOX_CY * scale
    _draw_symbol(d, scale, ox, oy)
    return big.resize((w, h), Image.LANCZOS)


def save(img, rel_path):
    path = os.path.join(RES, rel_path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, optimize=True)
    return path


def main():
    density_px = {
        'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192,
    }
    fg_dp108_px = {
        'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432,
    }
    previews = []

    for dens, px in density_px.items():
        # 1) 기본 런처 아이콘 — 흰 배경 full-bleed + 심볼 72%
        square = make_symbol_layer(px, symbol_fraction=0.72, bg=WHITE, circle=False)
        save(square, f'mipmap-{dens}/ic_launcher.png')
        # 2) 원형 런처 아이콘 — 원형 흰 배경 + 심볼 62% (원 안에 여유)
        rnd = make_symbol_layer(px, symbol_fraction=0.62, bg=WHITE, circle=True)
        save(rnd, f'mipmap-{dens}/ic_launcher_round.png')
        # 3) 적응형 아이콘 전경 — 투명 배경 + 108dp 캔버스 안전영역(72dp)에 들어가게 심볼 56%
        fg = make_symbol_layer(fg_dp108_px[dens], symbol_fraction=0.56, bg=None, circle=False)
        save(fg, f'mipmap-{dens}/ic_launcher_foreground.png')
        if dens == 'xxxhdpi':
            previews.append(('legacy', square))
            previews.append(('round', rnd))
            previews.append(('foreground', fg))

    # 4) 스플래시 — 기존 템플릿과 같은 크기의 흰 배경 + 중앙 심볼(짧은 변의 30%)
    splash_files = []
    for dirpath, _, files in os.walk(RES):
        for fn in files:
            if fn == 'splash.png' and 'splash' in os.path.basename(dirpath) or fn == 'splash.png':
                splash_files.append(os.path.join(dirpath, fn))
    splash_files = sorted(set(splash_files))
    for sp in splash_files:
        with Image.open(sp) as old:
            w, h = old.size
        big = Image.new('RGB', (w * SS, h * SS), WHITE)
        d = ImageDraw.Draw(big)
        frac = 0.36
        target_w = min(w * SS, h * SS) * frac
        scale = target_w / BBOX_W
        ox = (w * SS) / 2.0 - BBOX_CX * scale
        oy = (h * SS) / 2.0 - BBOX_CY * scale
        _draw_symbol(d, scale, ox, oy)
        img = big.resize((w, h), Image.LANCZOS)
        img.save(sp, optimize=True)
        if 'port-xxxhdpi' in sp or sp.endswith(os.path.join('drawable', 'splash.png')):
            previews.append((os.path.basename(os.path.dirname(sp)), img))
    print(f'splash.png {len(splash_files)}개 갱신')

    # 미리보기 (검증용 · repo tmp/ 는 gitignore)
    os.makedirs(os.path.dirname(PREVIEW), exist_ok=True)
    cell = 220
    strip = Image.new('RGB', (cell * len(previews), cell + 22), (235, 238, 243))
    pd = ImageDraw.Draw(strip)
    for i, (label, im) in enumerate(previews):
        thumb = im.copy().convert('RGBA')
        thumb.thumbnail((cell - 20, cell - 20), Image.LANCZOS)
        checker = Image.new('RGBA', thumb.size, (225, 229, 235, 255))
        checker.alpha_composite(thumb)
        x = i * cell + (cell - thumb.width) // 2
        y = (cell - thumb.height) // 2
        strip.paste(checker.convert('RGB'), (x, y))
        pd.text((i * cell + 8, cell + 4), f'{label}', fill=(30, 35, 45))
    strip.save(PREVIEW)
    print('미리보기:', PREVIEW)


if __name__ == '__main__':
    main()
