/* 상상 쇼핑 — 오프라인 앱 셸 캐시 서비스 워커 */
/* v6: 멀티플랫폼 전용 UI·번개전자 20종·월간 이벤트/쿠폰·옷신사 프리미엄 의류·백화점 명품 브랜드관·장바구니·배달비 정책 반영 */
const CACHE_NAME = 'is-cache-v6';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './delivery.js',
  './delivery-data.js',
  './app.js',
  './manifest.json',
  './icons/icon.svg',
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

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  /* 앱 셸·상품 사진(assets/products/*.jpg) 모두 캐시 우선 → 첫 요청 시 런타임 캐시에 저장 */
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
