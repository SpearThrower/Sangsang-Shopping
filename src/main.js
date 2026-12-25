/* ============================================================
   상상 쇼핑 — Vite / Capacitor 전환 진입점 스켈레톤 (Phase 2 예정)
   ------------------------------------------------------------
   Phase 1(현재 배포)은 빌드 스텝 없이 루트 index.html이 js/*.js 20개를
   클래식 스크립트로 order 순서대로 로드합니다(전역 렉시컬 스코프 공유, file:// 폴백 유지).
   이 파일은 그 로드 순서를 ESM 진입점으로 옮길 자리입니다.
   Phase 2:
     1) js/*.js 각 파일을 ESM export/import로 전환 (모듈 순환 참조는 함수 호출이 런타임에만 일어나므로 안전)
     2) 아래 MODULE_LOAD_ORDER 순서로 import + `import '../styles.css';`
     3) Vite build 산출물(dist/)을 GitHub Pages 또는 Capacitor(android/ios)에 배포
     4) sw.js 프리캐시 목록은 빌드 산출물 기준으로 생성
   로드 순서의 단일 출처(single source of truth)는 src/modules.json 입니다.
   ============================================================ */
export const APP_VERSION = 'v37';
export const MODULE_LOAD_ORDER = [
  'js/state.js',
  'js/pricing.js',
  'js/detail-image.js',
  'js/wallet.js',
  'js/sales.js',
  'js/reviews.js',
  'js/shell.js',
  'js/mall-ui.js',
  'js/catalog-ui.js',
  'js/detail-ui.js',
  'js/pay.js',
  'js/cart.js',
  'js/orders.js',
  'js/address.js',
  'js/settings-ui.js',
  'js/boutique-ui.js',
  'js/delivery-ui.js',
  'js/ads.js',
  'js/actions.js',
  'js/app.js'
];
export default { entry: 'js/app.js', loadOrder: MODULE_LOAD_ORDER };
