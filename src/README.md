# 상상 쇼핑 — 소스 구조 (v31 Phase 1)

2026-12-24 v31 Phase 1에서 7,094줄짜리 단일 `app.js`(IIFE)를 **역할별 클래식 스크립트 20개(`js/*.js`)** 로 분리하고,
이미지 자산 491장을 **WebP(품질 80)** 로 전환했다. 빌드 스텝 없이 GitHub Pages 정적 호스팅과 `file://` 내장 폴백
로딩이 그대로 동작한다.

## 로드 구조

```
index.html
  ├─ vendor/leaflet/leaflet.js, leaflet.css
  ├─ delivery-data.js · delivery.js      (배송 엔진/허브 데이터, window.DELIVERY)
  ├─ i18n.js                             (4개국어 사전, window.IS_I18N)
  ├─ data.js                             (카탈로그 로더·가상 생성 엔진, window.IS)
  └─ js/*.js × 20                        (아래 순서, 전역 렉시컬 스코프 공유 · 각 파일 'use strict')
```

- 로드 순서의 단일 출처는 [`src/modules.json`](modules.json) 이며, `index.html`의 `<script>` 순서와
  `sw.js`의 `ASSETS` 프리캐시 목록이 이 순서와 일치한다(테스트로 검증).
- 클래식 스크립트의 최상위 `const`/`let`/`function`은 **전역 렉시컬 환경**을 공유하므로, 기존 IIFE(단일 클로저)와
  동일하게 `let app`·`let lastMainScrollAt` 같은 바인딩의 실시간 공유가 그대로 유지된다.

## 모듈 맵 (`js/`)

| # | 파일 | 역할 |
|---|------|------|
| 1 | `state.js` | 공유 `state`·로컬스토리지 `loadState`/`persist`·카탈로그 바인딩(`bindCatalogData`)·공통 헬퍼·`careerState` 저장·날짜/해시 유틸 |
| 2 | `pricing.js` | 쿠폰 엔진·`offerQuote` 단일 가격 계산·VIP 등급/가격·쿠폰 발급 액션 |
| 3 | `detail-image.js` | 동적 상세 설명 캔버스(`IS.renderDynamicDetail`)·가상 브랜드 아이덴티티(`IS.brandIdentityOf`) |
| 4 | `wallet.js` | 상상페이 지갑·가상 출근(출석체크)·커리어 21단계 레벨업(`careerState`) |
| 5 | `sales.js` | 몰별 실시간 가상 판매량·랭킹/정렬·타임딜 타이머 |
| 6 | `reviews.js` | 가상 리뷰·별점·일일 리뷰 기록·리뷰 작성/로그 모달 |
| 7 | `shell.js` | 앱 셸·헤더/하단 내비·레이어/토스트/컨페티·테마(라이트/다크)·언어 전환 |
| 8 | `mall-ui.js` | 개별 쇼핑몰 페이지(쿠빵·초록장터·12번지·옷신사·알리바나·번개전자 2열)·검색·이벤트 페이지 |
| 9 | `catalog-ui.js` | 메인 포털 피드·상품 카드/광고 카드·새 가상 상품 생성 |
| 10 | `detail-ui.js` | 상품 상세(가격비교·몰 판매 페이지)·스와이프 갤러리·쿠폰 수동 조합 UI·찜 |
| 11 | `pay.js` | 단일 결제·백화점 VIP 결제 |
| 12 | `cart.js` | 플랫폼별 장바구니·장바구니 합산 결제 |
| 13 | `orders.js` | 주문내역 카드·실시간 배송 추적 진입·주문 상태 틱 |
| 14 | `address.js` | 배송지 등록/관리·Daum 우편번호 팝업 시트·Nominatim 좌표 변환 |
| 15 | `settings-ui.js` | 설정 탭(앱 정보·약관·개인정보·라이선스·테마·언어·배송지) |
| 16 | `boutique-ui.js` | 메종 상상 백화점(브랜드관 10곳·럭셔리 상세) |
| 17 | `delivery-ui.js` | 실시간 배송 추적 지도/타임라인·배속·광고 건너뛰기·정차 대기 |
| 18 | `ads.js` | 합법 광고 4종(인피드/스폰서/하단 배너/보상형/전면 광고 쿨다운) |
| 19 | `actions.js` | 이벤트 위임 디스패처(`handleAction`) — 모든 `[data-action]` 라우팅 |
| 20 | `app.js` | `boot()`·서비스 워커 등록·시작점(`IS.ready → startApp`) |

각 모듈의 실제 줄 수와 런타임 호출 의존 관계(`dependsOn`)는 [`modules.json`](modules.json) 에 있다.
호출 그래프에 순환 참조가 있어도, 최상위(로드 시점) 평가는 같은 파일·앞선 모듈의 바인딩만 참조하도록
순서를 잡았고 모든 함수 호출은 `IS.ready` 이후(런타임)에만 일어난다.

## 자산 (v31 WebP)

- `assets/products/*.webp` 159장 (720×720), `assets/gallery/*.webp` 173장 (720×720),
  `assets/details/*.webp` 159장 (700px 폭 세로형) — 구버전 `.jpg`는 제거(44.12MB → 23.77MB, 53.9%).
- `assets/fonts/PretendardVariable.woff2`, `icons/` PWA 아이콘(PNG/SVG)·`vendor/` Leaflet PNG는 그대로 유지.
- 저장된 사용자 데이터(`imaginary-shopping-v1`)의 구버전 `.jpg` 경로는
  `IS.normalizePhotoPath()` + `loadState()` 마이그레이션으로 `.webp`로 자동 정규화된다.

## Phase 2 — Vite / Capacitor 전환 계획

1. `js/*.js` 각 파일을 ESM(`export`/`import`)으로 전환한다. 최상위 `let` 공유 바인딩(`app`, `mainEl`,
   `BASE_PRODUCTS` 등)은 소유 모듈에서 `export let` + setter 함수로 옮긴다.
2. [`src/main.js`](main.js) 에서 `MODULE_LOAD_ORDER` 순서로 import + `import '../styles.css';` (Vite 진입점).
3. `vite build` → `dist/` 산출물을 GitHub Pages에 배포하거나 `npx cap add android` / `ios` 로 Capacitor 래핑.
4. `sw.js` 프리캐시 목록은 `dist/` 기준으로 생성, `CACHE_NAME`은 빌드 시 범프.
5. 루트 `index.html`·`data.js`·`i18n.js`·`delivery.js`는 Phase 1 동안 그대로 유지(무빌드 정적 배포).
