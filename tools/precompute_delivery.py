#!/usr/bin/env python3
"""delivery.js의 사전계산 대상 도로 구간을 OSRM 공개 라우팅으로 받아 delivery-data.js 생성."""
import functools
import http.server
import json
import os
import sys
import threading
import time
import urllib.request
import urllib.error

from playwright.sync_api import sync_playwright

WS = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(WS, 'work', 'imaginary-shopping', 'delivery-data.js')
OSRM = 'https://router.project-osrm.org/route/v1/driving/'
UA = 'PickleImaginaryShoppingDemo/1.0 (one-off precompute)'


def chromium_env():
    env = dict(os.environ)
    dep_root = '/workspace/tmp/chromedeps/root'
    if os.path.isdir(dep_root):
        dirs = [b for b, _, files in os.walk(dep_root) if 'libnspr4.so' in files]
        if dirs:
            cur = env.get('LD_LIBRARY_PATH', '')
            env['LD_LIBRARY_PATH'] = ':'.join(dirs) + (':' + cur if cur else '')
    return env


def rdp(pts, tol):
    if len(pts) <= 2:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        s, e = stack.pop()
        ax, ay = pts[s][1], pts[s][0]
        bx, by = pts[e][1], pts[e][0]
        dx, dy = bx - ax, by - ay
        den = (dx * dx + dy * dy) ** 0.5 or 1e-12
        maxd, idx = -1, -1
        for i in range(s + 1, e):
            px, py = pts[i][1], pts[i][0]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / den
            if d > maxd:
                maxd, idx = d, i
        if maxd > tol and s < idx < e:
            keep[idx] = True
            stack.append((s, idx))
            stack.append((idx, e))
    return [p for i, p in enumerate(pts) if keep[i]]


def simplify(coords, tol=0.0012, max_pts=150):
    out = rdp(coords, tol)
    if len(out) > max_pts:
        step = (len(out) - 1) / (max_pts - 1)
        out = [out[round(i * step)] for i in range(max_pts)]
    return [[round(p[0], 5), round(p[1], 5)] for p in out]


def fetch_osrm(a, b):
    # a, b are [lat, lng]; OSRM wants lon,lat;lon,lat
    url = f'{OSRM}{a[1]:.5f},{a[0]:.5f};{b[1]:.5f},{b[0]:.5f}?overview=full&geometries=geojson'
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=25) as res:
        return json.loads(res.read().decode('utf-8'))


def main():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=WS))
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch(env=chromium_env())
        page = browser.new_page()
        page.goto(f'http://127.0.0.1:{port}/work/imaginary-shopping/tools/legdump.html', wait_until='load')
        legs = page.evaluate('window.__LEGS')
        browser.close()
    httpd.shutdown()

    print(f'[legs] {len(legs)}')
    data = {}
    failures = []
    for i, leg in enumerate(legs):
        ok = False
        for attempt in range(4):
            try:
                res = fetch_osrm(leg['a'], leg['b'])
                route = res['routes'][0]
                coords = [[c[1], c[0]] for c in route['geometry']['coordinates']]
                simp = simplify(coords)
                data[leg['key']] = {'km': round(route['distance'] / 1000, 2), 'coords': simp}
                print(f'  [{i+1:02d}/{len(legs)}] {leg["key"]}: {len(coords)} -> {len(simp)} pts, {route["distance"]/1000:.1f} km')
                ok = True
                break
            except urllib.error.HTTPError as e:
                print(f'  [{i+1:02d}] {leg["key"]} HTTP {e.code} (attempt {attempt+1}), waiting...')
                time.sleep(2.5 * (attempt + 1))
            except Exception as e:
                print(f'  [{i+1:02d}] {leg["key"]} ERR {e} (attempt {attempt+1}), waiting...')
                time.sleep(1.5 * (attempt + 1))
        if not ok:
            failures.append(leg['key'])
        time.sleep(0.6)
    if failures:
        print('FAILURES:', failures)
        sys.exit(1)
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('/* 상상 쇼핑 — 사전 계산된 실제 도로 경로 폴백 폴리라인\n'
                '   출처: OpenStreetMap 도로망 기반 OSRM 공개 라우팅(router.project-osrm.org) 1회 사전 계산\n'
                '   좌표 형식: [lat, lng] · 네트워크 오류/오프라인 시 delivery.js가 이 폴백을 사용합니다. */\n')
        f.write('window.DELIVERY_PRECOMPUTED = ' + body + ';\n')
    print(f'[saved] {OUT} ({os.path.getsize(OUT)//1024} KB, {len(data)} legs)')


if __name__ == '__main__':
    main()
