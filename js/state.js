/* ============================================================
   상상 쇼핑 — js/state.js
   공유 상태 · 로컬스토리지(state/persist) · 카탈로그 바인딩 · 공통 헬퍼
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

const IS = window.IS;

/* 카탈로그(catalog.json)에서 로드되는 값 — IS.ready 이후 bindCatalogData()에서 채웁니다. */
let BASE_PRODUCTS = [], ELEC_PRODUCTS = [], AD_UNITS = [], LUXURY_PRODUCTS = [];

let LUXURY_HOUSES = {}, LUXURY_HOUSE_ORDER = [], GOURMET_BRAND_ORDER = [], TECH_BRAND_ORDER = [], LUXURY_BRAND_ORDER = [], LUXURY_ZONES = {}, VIP_TIERS = [];

let CATALOG_META = IS.CATALOG_META || {
  weekLabel: '2026년 12월 4주차',
  updatedAt: '2026-12-21',
  note: '기본 50 + 번개전자 20 = 70종 실사 카탈로그'
};

/* 엔진 상수·함수(카탈로그와 무관하게 즉시 사용 가능) */
const {
  PLATFORMS, PLATFORM_ORDER, PLATFORM_ALL_ORDER, num, won,
  platformLogoSvg, generateImaginaryProduct,
  CAREER_LADDER, CAREER_POINTS_PER_LEVEL, CAREER_MAX_LEVEL, CAREER_BASE_SALARY,
  careerSalaryForLevel, careerRaiseForLevel,
  resolveProductPhoto, isRealPhoto, detailImgForPhoto,
  MONTH_THEMES, EVENT_QUICK_MONTHS, currentMonthNumber, getMonthTheme, getPlatformCoupons,
  shippingFor, getShippingPolicy
} = IS;

function bindCatalogData() {
  BASE_PRODUCTS = IS.BASE_PRODUCTS || [];
  ELEC_PRODUCTS = IS.ELEC_PRODUCTS || [];
  AD_UNITS = IS.AD_UNITS || [];
  LUXURY_PRODUCTS = IS.LUXURY_PRODUCTS || [];
  LUXURY_HOUSES = IS.LUXURY_HOUSES || {};
  LUXURY_HOUSE_ORDER = IS.LUXURY_HOUSE_ORDER || [];
  GOURMET_BRAND_ORDER = IS.GOURMET_BRAND_ORDER || [];
  TECH_BRAND_ORDER = IS.TECH_BRAND_ORDER || [];
  LUXURY_BRAND_ORDER = IS.LUXURY_BRAND_ORDER || [];
  LUXURY_ZONES = IS.LUXURY_ZONES || {};
  VIP_TIERS = IS.VIP_TIERS || [];
  CATALOG_META = IS.CATALOG_META || CATALOG_META;
}

const DELIVERY = window.DELIVERY;

/* v24: 4개국어(한국어·English·日本語·Español) UI 문구 헬퍼 */
const I18N = window.IS_I18N;

function t(key, vars, fallback) {
  if (I18N && I18N.t) return I18N.t(key, vars, fallback);
  return fallback !== undefined ? fallback : key;
}

function curLang() { return (I18N && I18N.getLang) ? I18N.getLang() : 'ko'; }

function platformName(pid) {
  if (I18N && I18N.platformName) return I18N.platformName(pid);
  return (PLATFORMS[pid] && PLATFORMS[pid].name) || pid;
}

function catLabel(c) { return t('cat.' + c, null, c); }

/* v24: 정차 남은 시간 표기 — 선택 언어 단위(ko 시간/분/초 · en h/m/s · ja 時間/分/秒 · es h/min/s) */
function fmtDwellRemain(sec) {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (curLang() === 'ko') {
    if (h > 0) return `${h}시간 ${m}분`;
    if (m > 0) return `${m}분 ${ss}초`;
    return `${ss}초`;
  }
  if (h > 0) return `${h}${t('time.hour')} ${m}${t('time.minute')}`;
  if (m > 0) return `${m}${t('time.minute')} ${ss}${t('time.second')}`;
  return `${ss}${t('time.second')}`;
}

const STORAGE_KEY = 'imaginary-shopping-v1';

const CATEGORIES = ['전체', '테크', '패션', '식품', '리빙', '가전'];

const ORDER_STAGES = [
  { key: 'paid', label: '결제완료', icon: '💳' },
  { key: 'prep', label: '상품준비', icon: '📦' },
  { key: 'ship', label: '배송중', icon: '🚚' },
  { key: 'done', label: '도착완료', icon: '✅' }
];

const state = {
  tab: 'shop',
  category: '전체',
  activePlatform: 'all',
  platformTab: 'home',
  eventMonth: currentMonthNumber(),
  claimedCoupons: {},
  couponPicks: {},
  /* v30: 가상 출근 커리어 상태 — 별도 localStorage 키 'careerState'에 저장 */
  career: { level: 1, score: 0, streak: 0, lastWorkDate: null, lastAccountedDate: null, lastPenaltyDate: null, lastPenalty: null, lastMonthlyPayMonth: null, totalScore: 0, totalWorkDays: 0, overtimeDays: 0 },
  careerOpen: false,
  careerNotice: null,
  balance: 0,
  monthlyIncome: 0,
  spentThisMonth: 0,
  month: 1,
  generated: [],
  orders: [],
  wishlist: [],
  onboarded: false,
  /* v25: 고정 가상 배송지 제거 — 사용자가 직접 등록한 실제 배송지(도로명·상세주소·좌표) */
  shippingAddress: null,
  vipSpent: 0,
  boutiqueFilter: 'all',
  luxuryHouse: null,
  cart: {},
  cartPlatform: 'coupbang',
  userReviews: {},
  walletHistory: [],
  // ephemeral UI state
  detail: null,
  pay: null,
  vipPay: null,
  cartPay: null,
  tracking: null,
  adInfo: null,
  search: null,
  reward: null,
  speedUnlocked: false,
  couponStates: {},
  popCouponIds: new Set(),
  cartOpenCouponFor: null,
  eventFromCart: false,
  finding: false,
  paying: false,
  newProductId: null,
  resetArmed: false,
  reviewDraftRating: 5,
  /* v15: 정렬(판매량·리뷰 수·가격 × 내림/오름차순) · 하루 단위 리뷰 갱신 기록 */
  sortKey: 'sales',
  sortDir: 'desc',
  reviewExtra: {},
  reviewLogs: [],
  reviewDay: null,
  reviewLogOpen: false,
  /* v17: 상세 쿠폰 조합 접힘 · 장바구니 안내 접힘 */
  detailCouponsOpen: false,
  cartInfoOpen: false,
  /* v21: 상품별 선택 색상(색상 바리에이션 스와치) */
  colorPick: {},
  /* v24: 다크 테마(light·dark·system) · 설정 탭 아코디언 열림 상태 */
  theme: 'light',
  settingsOpen: { info: true },
  /* v25: 배송지 등록/관리 모달 초안·재개 동작 (ephemeral) */
  addressModal: null,
  /* v35: 설정 탭 모든 데이터 초기화 2단계 확인 모달 (ephemeral) */
  resetModal: null
};

let app, mainEl, headerEl, navEl, overlayRoot, toastRoot;

let lastStageSig = '';

/* v23: 배송 시뮬레이션 이동 시간(1x) — 기존 v22의 전 구간 30초에서 0.05배(20배 느림)로 줄여 600초.
   v28: 차량 이동 속도를 v23의 0.5배로 추가 감속 — 전 구간 이동 = 1,200초(20분). 배속(1x·5x·20x)은 이 기준에 비례합니다.
   거점별 정차(대기) 시간은 주문 생성 시 주문 ID 기준 랜덤 배정되어 order.delivery에 저장됩니다. */
const DELIVERY_BASE_MS = (DELIVERY && DELIVERY.MOVE_BASE_MS) || 1200000;

/* v25: 등록 배송지 유효성 검사 · 배송 엔진에 넘길 도착지 객체 */
function validShippingAddress(a) {
  return !!(a && typeof a === 'object' && String(a.roadAddress || '').trim()
    && Number.isFinite(Number(a.lat)) && Number.isFinite(Number(a.lng)));
}

function deliveryDest() {
  const a = state.shippingAddress;
  if (!validShippingAddress(a)) return null;
  return { ...a, lat: Number(a.lat), lng: Number(a.lng) };
}

function normalizeStoredAddress(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const lat = Number(raw.lat), lng = Number(raw.lng);
  const roadAddress = String(raw.roadAddress || '').trim();
  if (!roadAddress || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    zonecode: String(raw.zonecode || '').trim(),
    roadAddress,
    jibunAddress: String(raw.jibunAddress || '').trim(),
    detailAddress: String(raw.detailAddress || '').trim(),
    sido: String(raw.sido || '').trim(),
    sigungu: String(raw.sigungu || '').trim(),
    lat, lng,
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

function newDeliveryState(order) {
  const base = { progress: 0, at: Date.now(), speed: 1 };
  if (DELIVERY && DELIVERY.createDelivery) {
    return Object.assign(base, DELIVERY.createDelivery(order, deliveryDest(), DELIVERY_BASE_MS));
  }
  return base;
}

function ensureDelivery(order) {
  if (!order.delivery || typeof order.delivery !== 'object') {
    order.delivery = newDeliveryState(order);
  }
  const d = order.delivery;
  const sp = Number(d.speed);
  if (![1, 5, 20].includes(sp)) d.speed = 1;
  if (typeof d.progress !== 'number' || !Number.isFinite(d.progress)) d.progress = 0;
  if (!d.at) d.at = order.createdAt || Date.now();
  if (DELIVERY && DELIVERY.ensureDwellState) DELIVERY.ensureDwellState(order, d, deliveryDest(), DELIVERY_BASE_MS);
  return d;
}

function advanceDelivery(order, now = Date.now()) {
  const d = ensureDelivery(order);
  if (DELIVERY && DELIVERY.advanceDeliveryState) {
    DELIVERY.advanceDeliveryState(order, d, now, deliveryDest(), DELIVERY_BASE_MS);
  } else if (d.progress < 1) {
    const dur = DELIVERY_BASE_MS / (Number(d.speed) || 1);
    const dt = Math.max(0, now - d.at);
    d.progress = Math.min(1, d.progress + dt / dur);
    d.at = now;
  }
  return d.progress;
}

function deliveryIsDwelling(order) {
  const d = ensureDelivery(order);
  return DELIVERY && DELIVERY.isDwelling ? DELIVERY.isDwelling(d) : false;
}

/* ---------- storage ---------- */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      state.onboarded = true;
      loadCareer();
      state.monthlyIncome = careerSalaryForLevel(state.career.level);
      return;
    }
    const saved = JSON.parse(raw);
    state.balance = Number(saved.balance) || 0;
    state.monthlyIncome = Number(saved.monthlyIncome) || 0;
    state.spentThisMonth = Number(saved.spentThisMonth) || 0;
    state.month = Number(saved.month) || 1;
    state.orders = Array.isArray(saved.orders) ? saved.orders : [];
    state.wishlist = Array.isArray(saved.wishlist) ? saved.wishlist : [];
    state.onboarded = !!saved.onboarded;
    state.shippingAddress = normalizeStoredAddress(saved.shippingAddress);
    /* v30: 자유 직업 선택 제거 — 커리어는 출근 레벨업으로만 성장하므로 항상 시작 가능 */
    state.onboarded = true;
    state.vipSpent = Number(saved.vipSpent) || 0;
    state.claimedCoupons = saved.claimedCoupons && typeof saved.claimedCoupons === 'object' ? saved.claimedCoupons : {};
    state.couponPicks = saved.couponPicks && typeof saved.couponPicks === 'object' && !Array.isArray(saved.couponPicks) ? saved.couponPicks : {};
    const sm = Number(saved.eventMonth);
    state.eventMonth = (sm >= 1 && sm <= 12) ? sm : currentMonthNumber();
    state.cart = saved.cart && typeof saved.cart === 'object' ? saved.cart : {};
    const cp = saved.cartPlatform;
    state.cartPlatform = ([...PLATFORM_ORDER, 'lightning'].includes(cp)) ? cp : 'coupbang';
    state.userReviews = saved.userReviews && typeof saved.userReviews === 'object' && !Array.isArray(saved.userReviews) ? saved.userReviews : {};
    state.walletHistory = Array.isArray(saved.walletHistory) ? saved.walletHistory.slice(0, 60) : [];
    /* v30: 커리어 상태(별도 키 careerState) 복원 + 월급 기준을 현재 직급 월급으로 동기화 */
    loadCareer();
    state.monthlyIncome = careerSalaryForLevel(state.career.level);
    state.sortKey = ['sales', 'reviews', 'price'].includes(saved.sortKey) ? saved.sortKey : 'sales';
    state.sortDir = (saved.sortDir === 'asc' || saved.sortDir === 'desc') ? saved.sortDir : 'desc';
    state.reviewExtra = saved.reviewExtra && typeof saved.reviewExtra === 'object' && !Array.isArray(saved.reviewExtra) ? saved.reviewExtra : {};
    state.reviewLogs = Array.isArray(saved.reviewLogs) ? saved.reviewLogs.slice(0, 90) : [];
    state.reviewDay = (typeof saved.reviewDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.reviewDay)) ? saved.reviewDay : null;
    state.colorPick = saved.colorPick && typeof saved.colorPick === 'object' && !Array.isArray(saved.colorPick) ? saved.colorPick : {};
    state.theme = (saved.theme === 'dark' || saved.theme === 'system' || saved.theme === 'light') ? saved.theme : 'light';
    /* v15: 실시간 판매량 상태와 포털 순위를 저장값에서 복원(새로고침 시 경과 틱만큼 이어서 증가) */
    if (saved.sales && typeof saved.sales === 'object') {
      if (saved.sales.malls && typeof saved.sales.malls === 'object' && !Array.isArray(saved.sales.malls)) salesState.malls = saved.sales.malls;
      salesState.updatedAt = Number(saved.sales.updatedAt) || 0;
      if (saved.sales.portalRanks && typeof saved.sales.portalRanks === 'object' && !Array.isArray(saved.sales.portalRanks)) salesState.portalRanks = saved.sales.portalRanks;
    }
    let migrated = false;
    /* v31: WebP 전환 이전 저장 데이터(구버전 .jpg 경로) 호환 — 사진·갤러리·색상·주문 썸네일 경로를 .webp로 정규화 */
    const normPath = IS.normalizePhotoPath || ((s) => s);
    /* v13: 기존 저장 생성 상품(generated) + 레거시 customProducts 키까지 합쳐 마이그레이션하고,
       상세 설명 이미지(detailImg)를 전수 재확정합니다(깨진 경로/누락 0건 보장). */
    const legacyCustom = Array.isArray(saved.customProducts) ? saved.customProducts : [];
    const storedGen = Array.isArray(saved.generated) ? saved.generated : [];
    const seenGen = new Set();
    const genSource = [...storedGen, ...legacyCustom].filter((g) => {
      if (!g || typeof g !== 'object') return false;
      if (g.id && seenGen.has(g.id)) return false;
      if (g.id) seenGen.add(g.id);
      return true;
    });
    if (genSource.length) {
      if (legacyCustom.length) migrated = true;
      state.generated = genSource.map((g) => {
        const normG = {
          ...g,
          photo: normPath(g.photo),
          detailImg: normPath(g.detailImg),
          gallery: Array.isArray(g.gallery) ? g.gallery.map(normPath) : g.gallery,
          colors: Array.isArray(g.colors) ? g.colors.map((c) => (c && c.img ? { ...c, img: normPath(c.img) } : c)) : g.colors
        };
        if (normG.photo !== g.photo || normG.detailImg !== g.detailImg) migrated = true;
        const photo = resolveProductPhoto(normG);
        if (!isRealPhoto(normG.photo)) migrated = true;
        const info = IS.resolveDetailInfo ? IS.resolveDetailInfo({ ...normG, photo }) : { src: detailImgForPhoto(photo), dynamic: false };
        if (info.dynamic) migrated = true;
        return {
          ...normG,
          photo,
          /* Phase 2 회귀 확인 중 수정: 레거시 customProducts 마이그레이션도 카테고리 spec을 넘겨야 일반 생성 상품과 같은 몰 풀로 배정됨(누락 시 PLATFORM_ORDER 전체가 붙어 모노옷장 카드가 1장 늘어남) */
          offers: normG.offers || IS.buildOffers(normG.street, normG.anchor ?? 0, normG),
          img: photo,
          imgWide: photo,
          detailImg: info.src,
          detailImgDynamic: !!info.dynamic,
          gallery: (Array.isArray(normG.gallery) && normG.gallery.length) ? normG.gallery : (IS.galleryFallbackFor ? IS.galleryFallbackFor(photo) : [photo]),
          colors: Array.isArray(normG.colors) ? normG.colors : []
        };
      });
    }
    /* 기존 주문 스냅샷에 남아 있는 SVG data URI 썸네일·구버전 .jpg 경로도 실사 WebP 사진 경로로 마이그레이션 */
    state.orders = state.orders.map((o) => {
      const fixedImg = normPath(o.img);
      if (fixedImg !== o.img) migrated = true;
      if (isRealPhoto(fixedImg)) return fixedImg === o.img ? o : { ...o, img: fixedImg };
      migrated = true;
      const p = state.generated.find((x) => x.id === o.productId)
        || BASE_PRODUCTS.find((x) => x.id === o.productId)
        || ELEC_PRODUCTS.find((x) => x.id === o.productId)
        || AD_UNITS.find((x) => x.id === o.productId)
        || LUXURY_PRODUCTS.find((x) => x.id === o.productId);
      const photo = p ? (p.photo || p.img) : resolveProductPhoto(o);
      return { ...o, img: photo };
    });
    if (migrated) persist();
  } catch (err) {
    console.warn('저장된 가상 데이터를 읽지 못했어요.', err);
  }
}

function persist() {
  try {
    const payload = {
      balance: state.balance,
      monthlyIncome: state.monthlyIncome,
      spentThisMonth: state.spentThisMonth,
      month: state.month,
      orders: state.orders,
      wishlist: state.wishlist,
      onboarded: state.onboarded,
      shippingAddress: state.shippingAddress,
      vipSpent: state.vipSpent,
      eventMonth: state.eventMonth,
      claimedCoupons: state.claimedCoupons,
      couponPicks: state.couponPicks,
      cart: state.cart,
      cartPlatform: state.cartPlatform,
      userReviews: state.userReviews,
      walletHistory: state.walletHistory,
      sortKey: state.sortKey,
      sortDir: state.sortDir,
      reviewExtra: state.reviewExtra,
      reviewLogs: state.reviewLogs,
      reviewDay: state.reviewDay,
      colorPick: state.colorPick,
      theme: state.theme,
      sales: {
        malls: salesState.malls,
        updatedAt: salesState.updatedAt,
        portalRanks: salesState.portalRanks || {}
      },
      generated: state.generated.map((g) => {
        const copy = { ...g };
        delete copy.img;
        delete copy.imgWide;
        return copy;
      })
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('가상 데이터를 저장하지 못했어요.', err);
  }
}

/* ---------- helpers ---------- */
function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function recordWalletHistory(type, label, amount) {
  state.walletHistory.unshift({ type, label, amount, at: Date.now(), balanceAfter: state.balance });
  if (state.walletHistory.length > 60) state.walletHistory.length = 60;
}

function allProducts() { return [...state.generated, ...BASE_PRODUCTS, ...ELEC_PRODUCTS]; }

function findProduct(id) {
  return state.generated.find((p) => p.id === id)
    || BASE_PRODUCTS.find((p) => p.id === id)
    || ELEC_PRODUCTS.find((p) => p.id === id)
    || AD_UNITS.find((p) => p.id === id)
    || LUXURY_PRODUCTS.find((p) => p.id === id)
    || null;
}

function isAdProduct(id) { return AD_UNITS.some((p) => p.id === id); }

function detailImgOf(product) {
  if (!product) return 'assets/details/p1.webp';
  if (IS.resolveDetailInfo) return IS.resolveDetailInfo(product).src;
  return product.detailImg || detailImgForPhoto(product.photo || product.img || product.imgWide);
}

/* ============================================================
   v30: 가상 출근(출석체크) · 커리어 레벨업
   - 정식 출근: 하루 1회, 연속 출근일수만큼 출석 점수(+streak) · 돈은 지급하지 않음
   - 광고 야근(하루 더 출근): 출석 점수 +5점만 지급 · 돈은 지급하지 않음
   - 출석 30점마다 승진(초과분 이월) — 승진 시 새 직업 월급을 상상페이에 즉시 1회 지급
   - 월급은 한 달에 한 번만 (lastMonthlyPayMonth YYYY-MM)
   - 결근: 빠진 날 하루당 -1점(0점 하한), 연속 출근 초기화
   ============================================================ */
const CAREER_STORAGE_KEY = 'careerState';

function todayDateStr() { return dateStrOf(new Date()); }

function currentMonthKey() { return todayDateStr().slice(0, 7); }

function dateStrDiffDays(a, b) {
  const pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
  return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
}

function defaultCareerState() {
  return { level: 1, score: 0, streak: 0, lastWorkDate: null, lastAccountedDate: null, lastPenaltyDate: null, lastPenalty: null, lastMonthlyPayMonth: null, totalScore: 0, totalWorkDays: 0, overtimeDays: 0 };
}

function normalizeCareerState(raw) {
  const d = defaultCareerState();
  if (!raw || typeof raw !== 'object') return d;
  const lv = Math.floor(Number(raw.level) || 1);
  d.level = Math.max(1, Math.min(CAREER_MAX_LEVEL, lv));
  d.score = Math.max(0, Math.floor(Number(raw.score) || 0));
  d.streak = Math.max(0, Math.floor(Number(raw.streak) || 0));
  const okDate = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : null;
  d.lastWorkDate = okDate(raw.lastWorkDate);
  d.lastAccountedDate = okDate(raw.lastAccountedDate) || d.lastWorkDate;
  d.lastPenaltyDate = okDate(raw.lastPenaltyDate);
  d.lastPenalty = (raw.lastPenalty && okDate(raw.lastPenalty.date))
    ? { date: raw.lastPenalty.date, missedDays: Math.max(0, Math.floor(Number(raw.lastPenalty.missedDays) || 0)), deducted: Math.max(0, Math.floor(Number(raw.lastPenalty.deducted) || 0)) }
    : null;
  d.lastMonthlyPayMonth = (typeof raw.lastMonthlyPayMonth === 'string' && /^\d{4}-\d{2}$/.test(raw.lastMonthlyPayMonth)) ? raw.lastMonthlyPayMonth : null;
  d.totalScore = Math.max(0, Math.floor(Number(raw.totalScore) || 0));
  d.totalWorkDays = Math.max(0, Math.floor(Number(raw.totalWorkDays) || 0));
  d.overtimeDays = Math.max(0, Math.floor(Number(raw.overtimeDays) || 0));
  return d;
}

function loadCareer() {
  try {
    const raw = localStorage.getItem(CAREER_STORAGE_KEY);
    state.career = normalizeCareerState(raw ? JSON.parse(raw) : null);
    /* 첫 실행이면 기본값(Lv.1 건설 막노동 · score 0 · streak 0 · lastWorkDate null)을 별도 키 careerState에 바로 기록 */
    if (!raw) persistCareer();
  } catch (err) { state.career = defaultCareerState(); }
  return state.career;
}

function persistCareer() {
  try { localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(state.career)); } catch (err) { /* noop */ }
}

function fmtDate(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} · ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function hashStr(s) {
  let h = 2166136261;
  const str = String(s);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function seeder(seed) {
  return function () {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function formatClock(ts) {
  const d = new Date(ts || Date.now());
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function todayDotDate() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

/* ---------- v15: 하루 단위 리뷰 수 증가 · 일일 리뷰 갱신 기록(localStorage) ---------- */
function dateStrOf(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dateStrAddDays(dateStr, n) {
  const parts = String(dateStr).split('-').map(Number);
  const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  dt.setDate(dt.getDate() + n);
  return dateStrOf(dt);
}
