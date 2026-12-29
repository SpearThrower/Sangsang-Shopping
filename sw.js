/* 상상 쇼핑 — 오프라인 앱 셸 캐시 서비스 워커 */
/* v39: 메종 백화점 하단 탭 제거 → 메인 상단 바 우측 고정 버튼 · 하단 3탭(쇼핑/장바구니/마이쇼핑) · 마이쇼핑 탭 통합(계정정보 → 주문내역 → 설정 · 정보 및 약관은 설정 안 중첩 패널) · 캐시 is-cache-v39 */
/* v38: 2026-12-28 주간 카탈로그 개편(비전자 6종 교체 · 전자 11종 차세대 업그레이드 · 신규 가전 5종) */
/* v37: 할인 중복 표시 제거(쿠폰 1장은 개별 줄만 · 2장 이상만 '총 할인 합계' 소계) · 가격 수학 불변식 자동 검증 · 해외 직배송 11개국 15개 국제공항 + 외곽 랜덤 납품업체·물류창고 · 캐시 is-cache-v37 */
/* v36: 상상 쇼핑 메인 브랜드 로고를 v35 새 앱 아이콘(ㅅ 3개 삼각형·딥 블루 #0B2A6B/화이트)으로 통일 — 상단 헤더·설정 탭 앱 정보 카드 · 캐시 is-cache-v36 */
/* v35: 스토어 출시 전 약관·배너 정리 — Google 상표 문구 제거(15px+ AD 배지·ⓘ 유지, 광고 안내 라벨) · 백화점 패션 존 라벨을 4개 오리지널 메종(4개국어)으로 정리 · 개인정보처리방침 보강(실제 외부 API: Daum 우편번호·Nominatim·OSRM·OSM 타일, localStorage 항목, ADID/IDFA·AdMob 미수집 고지) · 설정 탭 모든 데이터 초기화 2단계 확인 모달 · app-ads.txt 주석 템플릿 · 새 앱 아이콘(ㅅ 3개 삼각형·딥 블루 #0B2A6B/화이트) + maskable·apple-touch·공유 썸네일 · 캐시 is-cache-v35 */
/* v34: 다크 모드 가독성 전수 수정(개별 몰 헤더·배경·배너·카드·상세·지갑·이벤트 페이지 대비) · 직업별 월급 현실화(세후·월세 제외 평균 가처분 월급, 상위 직급 배당·투자·임대 수익 포함) · 캐시 is-cache-v34 */
/* v33: 직구포트(alibana) 해외직구 전용화 — 해외직구 상품 41종만 입점(국내 일반 상품 26종 제외) · overseas 플래그 + 시드 분포에서 국내 상품 alibana 제외 · 직구포트 상세/목록 해외직구 안내 · 항상 해외 배송 경로(항공+통관) · 캐시 is-cache-v33 */
/* v32: 상표 안전 리브랜딩 — 오픈마켓 5곳(새빵 DawnBox · 풀마켓 Leaf Market · 타임픽 TimePick · 모노옷장 MonoCloset · 직구포트 JikguPort) · 배송/특가 용어(새벽배송·아침특가) · 백화점 명품관 6곳(메종 로르·아틀리에 느와르·벨라 피오레·살롱 오르·노르드 사운드·메종 슈크레) · 캐시 is-cache-v32 */
/* v31: Phase 1 코드·구조 정비 — 거대 app.js(7,094줄)를 역할별 클래식 스크립트 js/*.js 20개로 분리(프리캐시 목록·index.html 로드 순서 일치) · 구 자유 직업 선택(JOBS)·미사용 코드 정리 · 전 상품/갤러리/상세 이미지 WebP 전환(품질 80) · 캐시 is-cache-v31 */
/* v30: 지갑 탭 대개편 — 가상 출근(출석체크) · 커리어 21단계 레벨업(출석 30점당 승진·승진 시 새 직업 월급 즉시 지급·월급은 한 달 1회·광고 야근은 출석 점수 +5점만) · 자유 직업 선택 UI 제거 · 주문내역 배송 추적 버튼 '실시간 배송 추적' 가독성(다크 모드 대비) 수정 · SW 자동 즉시 갱신(controllerchange 리로드 가드) */
/* v29: 배송 '다음 구간' 보상형 광고 시청 전환 — 버튼 '🎬 다음 구간 (광고) →' · 클릭 시 보상형 광고 모달(5초) 오픈(즉시 이동 없음) · 광고 중단/닫기 시 구간 유지 · 시청 완료 시 상상페이 차감 없이 다음 구간 이동(기존 500원 유료 차감·잔액 부족 차단 제거) */
/* v28: 배송지 단일 통합 주소 검색(외부 우편번호 위젯 iframe/스크립트 제거 · 앱 테마 검색창+결과 리스트 · Nominatim 정제/재시도+로컬 폴백) · 배송 '다음 구간' 유료화(상상페이 500원 차감·잔액 부족 차단) · 차량 이동 속도 0.5배 추가 감속(MOVE_BASE_MS 1,200,000) */
/* v27: 번개전자 몰 전용 2열 사진 전용 그리드 — 카드에는 상품 사진만 표시(상품명·가격·할인%·원가·평점·판매량·배지·카테고리·담기 버튼·찜 하트 등 텍스트/오버레이 UI 제거, aria-label·img alt에 상품명 유지) · 클릭 시 기존과 동일하게 번개전자 판매 페이지로 이동 */
/* v26: 상단 헤더 정렬 수정(브랜드 타이틀/부제 왼쪽 정렬·한 줄 고정) · 우측 잔액 필 BALANCE 텍스트 제거 → 상상페이 로고 SVG + 한 줄 금액 */
/* v25: 고정 가상 배송지 제거 · 첫 실행 배송지 등록 모달(도로명/우편번호 검색 + OpenStreetMap Nominatim · 상세주소 · 좌표 확인 미니맵 · localStorage shippingAddress) · 전국 30개 물류 허브/지역거점 데이터셋 · 도착지 최근접 지역거점 경유 실도로(OSRM) 경로 · 설정 탭 배송지 관리 · 결제창/주문내역/배송 지도에 입력 주소 표시 */
/* v24: 설정(Settings) 탭 · 다크 테마(라이트/다크/기기 설정 자동) · 앱 정보/이용약관/개인정보처리방침/라이선스 · 4개국어(한국어/English/日本語/Español) 자동 감지·전환(i18n.js) */
/* v23: 가격 단일 진실 공급원(offerQuote) — 목록 카드·가격비교 몰별 행·몰 판매 페이지·하단 결제 바·장바구니·결제창의 원가/할인%/판매가/쿠폰 적용가/최대할인가/배송비/최종 결제가 1원 단위 일치 (카드=쿠폰 전 판매가, 비교 행=판매가+최대할인가+배송비 포함 최종가) · 실시간 배송 추적 1x 속도 기존 대비 0.05배(20배 느림·전 구간 이동 600초) · 단계별 정차(대기) 시간 주문별 랜덤 배정(최초 거점 10분~5시간 · 물류허브 2~12시간 · 지역거점 1~4시간, 주문 ID 기준 고정 저장) · 정차 중 마커 정지·남은 시간 표시 */
/* v22: 상품 상세 2번째 썸네일 전 상품 159종 AI 실사 라이프스타일 컷(_life.jpg)으로 전수 교체 — 기존 1차 12종 외 147종의 _detail.jpg 삭제(assets/gallery/ = _life.jpg 159장 + _color_*.jpg 14장 = 173장) · catalog.json/data.js gallery 2번째 슬라이드를 assets/gallery/{id}_life.jpg로 통일(기본 [원본, _life.jpg] 2장 + 색상 바리에이션 7종 유지) · meta.updatedAt 2026-12-23 · catalogVersion v22 */
/* v21: 상품 상세(가격비교·몰 판매 페이지) 스토어 스타일 개편 — 풀폭 스와이프 1/1 대형 갤러리(1/N 카운터·좌우 버튼·도트) · 상품당 2장 이상 썸네일(대표 원본 + AI 라이프스타일 컷, 전 상품 디테일 확대 컷) · 12종 AI 라이프스타일 실사 컷 + 7종 색상 바리에이션 컷(각 2색 추가, 총 14장) · 색상 스와치 탭 → 해당 색상 슬라이드 이동·선택 저장·장바구니/결제 옵션명 반영 · 가격 블록(취소선 원가 → 할인% 판매가 + 최대할인가 + 우측 [🎟️ 쿠폰 받기]) · 적립/혜택/배송 2열 표 · 4점 이상 리뷰 OO% 요약 카드 가로 스크롤 · 다른 구성 상품 골라 담기 가로 캐러셀 */
/* v20: 취소선 원가를 판매가 바로 윗줄·왼쪽 정렬 단독 라인(.card-price-stack)으로 이동 — 앞뒤 공백·패딩·~(가격 범위) 없이 가격 텍스트에만 가로줄(줄무늬 잔상 제거) · 상품 상세(가격비교·몰 판매 페이지)의 '결제 금액 요약' 카드 삭제(장바구니와 기능 겹침, 하단 초슬림 결제 바·쿠폰 아코디언·실시간 판매 정보·상세 설명·리뷰는 유지) */
/* v19: 전 몰·백화점·검색 결과 모든 상품 카드에서 썸네일/상품란 태그(신상·인기·베스트·단독·한정·카테고리·스펙·에너지 배지 등) 제거 — 광고 AD·ⓘ·광고 표시, 찜 하트, 새빵/번개전자 담기 버튼만 유지(상세/몰 판매 페이지에는 전부 유지) · 회색 취소선 원가(#9ca3af·10.5~11px)를 판매가 바로 오른쪽 같은 줄에 배치(직구포트 3열만 좁아서 깔끔하게 줄바꿈) */
/* v18: 사진 중심 미니멀 목록 카드 — 평점·리뷰 수·판매량·증가분·순위·카테고리·신상/인기/단독 배지 제거(상품 상세에서는 유지) · 할인 상품에 희미한 회색 취소선 원가 표기 · 메인 2열 4:5 세로형 썸네일·개별 몰 썸네일 120px 확대 · 타임픽 카드 카운트다운 제거 · 광고 카드 AD·ⓘ 유지 */
/* v17: 모바일 UI 간결화 — 하단 고지 띠 제거(월급·지갑 탭으로 이동) · 메인/몰 상단 2~3겹 압축 · 우측 상단 정렬 드롭다운(판매량/리뷰 수/가격 × 높은순/낮은순) · 메인 카드 3줄화(스펙·정가·판매량·순위·급상승은 상품 상세로 이동) · 상세 하단 결제바 1줄 초슬림 + 본문 요약 카드 · 쿠폰 조합 기본 접힘 */
/* v16: 카탈로그 데이터 catalog.json 분리 · catalog.json 네트워크 우선(network-first) + 오프라인 캐시 폴백 · GitHub Actions 주간 AI 카탈로그 자동 업데이트 기반 */
/* v15: 메인 판매량 실시간 재정렬 · 판매량/리뷰 수/가격 × 내림·오름차순 정렬 컨트롤 · 하루 단위 리뷰 수 증가와 일일 리뷰 갱신 기록(localStorage) 모달 · 새로고침 시 경과 틱 따라잡기 */
/* v14: 기존 5개 카테고리(테크·패션·식품·리빙·가전)에 신상품 50종 균등 추가(각 10종) — 신규 AI 실사 사진 50장 + 카테고리별 상세 설명 이미지 50장 */
/* v13: 가격비교 → 쇼핑몰 상품 판매 페이지(전용 서브페이지 뷰) · 몰 전용 추가 쿠폰 다운로드 · 리뷰/상세 이미지 판매 페이지 배치 · 동적 상품 detailImg 자동 생성 */
/* v12: 전 상품 카테고리별 상세 설명 이미지(assets/details/*.jpg 109종) 추가 — 앱 셸과 상품 사진·상세 이미지 모두 캐시 우선 → 첫 요청 시 런타임 캐시 */
/* v11: 수동 쿠폰 조합(기본 1 + 중복 1 + 카드 1) · 최대 할인 한도(maxDiscount) · 장바구니 쿠폰 선택기 */
/* v10: 합법 광고 4종(AdSense·AdMob 체험) — 인피드/검색 스폰서, 하단 Adaptive 배너, 보상형 3곳, 전면 광고 180초 쿨타임 */
const CACHE_NAME = 'is-cache-v39';
const CATALOG_URL = './catalog.json';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './catalog.json',
  './delivery.js',
  './delivery-data.js',
  './i18n.js',
  './js/state.js',
  './js/pricing.js',
  './js/detail-image.js',
  './js/wallet.js',
  './js/sales.js',
  './js/reviews.js',
  './js/shell.js',
  './js/mall-ui.js',
  './js/catalog-ui.js',
  './js/detail-ui.js',
  './js/pay.js',
  './js/cart.js',
  './js/orders.js',
  './js/address.js',
  './js/settings-ui.js',
  './js/boutique-ui.js',
  './js/delivery-ui.js',
  './js/ads.js',
  './js/actions.js',
  './js/app.js',
  './manifest.json',
  './app-ads.txt',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/share-thumbnail.png',
  './assets/fonts/PretendardVariable.woff2',
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/images/marker-icon.png',
  './vendor/leaflet/images/marker-icon-2x.png',
  './vendor/leaflet/images/marker-shadow.png',
  './vendor/leaflet/images/layers.png',
  './vendor/leaflet/images/layers-2x.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* v30: 대기 중인 새 서비스 워커에 즉시 활성화 요청이 오면 바로 교체 */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* catalog.json 전용: 네트워크 우선(network-first) → 성공 시 캐시 갱신, 실패(오프라인) 시 캐시 폴백 */
function catalogNetworkFirst(request) {
  return fetch(request)
    .then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(CATALOG_URL, copy)).catch(() => {});
      }
      return res;
    })
    .catch(() => caches.match(CATALOG_URL, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return caches.match(request, { ignoreSearch: true }).then((c2) => c2 || new Response('', { status: 504, statusText: 'Offline' }));
    }));
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  /* 주간 AI 카탈로그 갱신이 즉시 반영되도록 catalog.json만 네트워크 우선으로 처리 */
  if (url.pathname.endsWith('/catalog.json')) {
    event.respondWith(catalogNetworkFirst(event.request));
    return;
  }

  /* 앱 셸 · 상품 사진(assets/products/*.webp) · 갤러리(assets/gallery/*.webp) · 상세 설명 이미지(assets/details/*.webp) 모두 캐시 우선 → 첫 요청 시 런타임 캐시에 저장 */
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return res;
      }).catch(() => {
        if (event.request.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});
