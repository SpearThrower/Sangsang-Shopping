/* ============================================================
   상상 쇼핑 — vite.config.js (Phase 2 · Vite + Capacitor Android)
   ------------------------------------------------------------
   · GitHub Pages 무빌드 루트(index.html · js/*.js · styles.css · data.js …)는
     한 글자도 건드리지 않습니다. Vite는 Capacitor용 dist/ 산출물만 만듭니다.
   · 루트 index.html의 클래식 스크립트 20개는 전역 렉시컬 스코프를 공유하는 구조라
     번들(target: module)로 묶지 않고, `vite-ignore`로 표시해 원본 파일을 dist/에
     그대로 복사합니다(경로·로드 순서 100% 동일 · GitHub Pages와 같은 동작).
   · Vite가 번들하는 것은 Capacitor 네이티브 브리지(src/native-bridge.js —
     @capacitor-community/admob · status-bar · splash-screen ESM) 하나뿐입니다.
   · 빌드 후 dist/index.html에만 <script type="module" src="assets/native-bridge-*.js">
     가 주입되며, 루트 index.html에는 들어가지 않습니다.
   ============================================================ */
import { defineConfig } from 'vite';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(ROOT, 'dist');

/* dist/로 원본 그대로 복사할 정적 파일·폴더 (루트 index.html이 참조하는 전부) */
const STATIC_ENTRIES = [
  'styles.css',
  'data.js',
  'i18n.js',
  'delivery.js',
  'delivery-data.js',
  'catalog.json',
  'manifest.json',
  'app-ads.txt',
  'sw.js',
  'js',
  'assets',
  'icons',
  'vendor'
];

/** 루트 index.html의 클래식 스크립트·정적 링크를 Vite 번들 대상에서 제외하고, 네이티브 브리지만 주입 */
function sangsangLegacyHtml() {
  return {
    name: 'sangsang-legacy-html',
    apply: 'build',
    enforce: 'pre',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          /* 클래식 스크립트(전역 렉시컬 스코프 공유) — 번들하지 않고 원본 js/*.js를 그대로 복사 */
          .replace(/<script src=/g, '<script vite-ignore src=')
          /* 정적 링크도 원본 파일 경로 그대로 (해시 파일명으로 바뀌면 sw.js 프리캐시·catalog.json 경로가 어긋남) */
          .replace(/<link rel="manifest" href=/g, '<link rel="manifest" vite-ignore href=')
          .replace(/<link rel="icon" href=/g, '<link rel="icon" vite-ignore href=')
          .replace(/<link rel="apple-touch-icon" href=/g, '<link rel="apple-touch-icon" vite-ignore href=')
          .replace(/<link rel="stylesheet" href=/g, '<link rel="stylesheet" vite-ignore href=')
          /* Capacitor 네이티브 브리지(ESM 번들 — Vite가 해시 파일명으로 산출)를 body 끝에 주입 */
          .replace('</body>', '  <script type="module" crossorigin src="./src/native-bridge.js"></script>\n</body>');
      }
    },
    closeBundle() {
      for (const entry of STATIC_ENTRIES) {
        const src = resolve(ROOT, entry);
        if (!existsSync(src)) throw new Error(`[sangsang-static-copy] 누락된 정적 자산: ${entry}`);
        cpSync(src, resolve(OUT_DIR, entry), { recursive: true });
      }
      /* 혹시 있을 중첩 dist 사본 제거 */
      const nested = resolve(OUT_DIR, 'dist');
      if (existsSync(nested)) rmSync(nested, { recursive: true, force: true });
    }
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  logLevel: 'info',
  plugins: [sangsangLegacyHtml()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false
  }
});
