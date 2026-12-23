/* ============================================================
   상상 쇼핑 — 모바일 웹앱(PWA) 프로토타입 로직
   모든 쇼핑몰·브랜드·가격·결제는 100% 가상 시뮬레이션입니다.
   ============================================================ */
(function () {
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
    platformLogoSvg, JOBS, generateImaginaryProduct,
    CAREER_LADDER, CAREER_POINTS_PER_LEVEL, CAREER_MAX_LEVEL, CAREER_BASE_SALARY,
    careerSalaryForLevel, careerRaiseForLevel, calcPayroll,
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
  const STAGE_SECONDS = [0, 6, 16, 30];

  const state = {
    tab: 'shop',
    category: '전체',
    activePlatform: 'all',
    platformTab: 'home',
    eventMonth: currentMonthNumber(),
    claimedCoupons: {},
    couponPicks: {},
    jobId: null,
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
    jobModal: null,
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
    addressModal: null
  };

  /* v27: 번개전자(삼성닷컴형) 목록 UI 상태 — 필터 패널 열림·가격대/상품유형 필터·카드 갤러리 슬라이드·가격 안내 펼침 */
  const lcUI = { filterOpen: false, filter: { price: 'all', kind: 'all' }, slide: {}, notes: {} };
  let lcSuppressClick = null;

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
  function shippingAddressText(a) {
    if (!a) return '';
    return [a.roadAddress, a.detailAddress].filter((s) => s && String(s).trim()).join(' ');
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
  function deliveryProgress(order) { return advanceDelivery(order); }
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
      state.jobId = saved.jobId ?? null;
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
          const photo = resolveProductPhoto(g);
          if (!isRealPhoto(g.photo)) migrated = true;
          const info = IS.resolveDetailInfo ? IS.resolveDetailInfo({ ...g, photo }) : { src: detailImgForPhoto(photo), dynamic: false };
          if (info.dynamic) migrated = true;
          return {
            ...g,
            photo,
            offers: g.offers || IS.buildOffers(g.street, g.anchor ?? 0),
            img: photo,
            imgWide: photo,
            detailImg: info.src,
            detailImgDynamic: !!info.dynamic,
            gallery: (Array.isArray(g.gallery) && g.gallery.length) ? g.gallery : (IS.galleryFallbackFor ? IS.galleryFallbackFor(photo) : [photo]),
            colors: Array.isArray(g.colors) ? g.colors : []
          };
        });
      }
      /* 기존 주문 스냅샷에 남아 있는 SVG data URI 썸네일도 실사 사진 경로로 마이그레이션 */
      state.orders = state.orders.map((o) => {
        if (isRealPhoto(o.img)) return o;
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
        jobId: state.jobId,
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
    if (!product) return 'assets/details/p1.jpg';
    if (IS.resolveDetailInfo) return IS.resolveDetailInfo(product).src;
    return product.detailImg || detailImgForPhoto(product.photo || product.img || product.imgWide);
  }
  /* v13: 어떤 파일과도 매칭되지 않는 동적/임의 상품은 상품 대표 사진·카테고리·스펙으로
     오프스크린 캔버스 상세 이미지를 즉시 렌더링해 detailImg가 절대 비지 않게 보장합니다. */
  const detailCanvasCache = new Map();
  function drawCoverImage(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return false;
    const scale = Math.max(w / iw, h / ih);
    const sw = w / scale, sh = h / scale;
    const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    return true;
  }
  /* v23: 가상 브랜드 아이덴티티(로고 모노그램·한/영 워드마크·브랜드 무드) — 동적 상세 캔버스·상세 렌더러 공용 */
  const BRAND_INITIAL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const BRAND_MEDIAL = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  const BRAND_FINAL = ['', 'k', 'k', 'ks', 'n', 'nj', 'nh', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const BRAND_CATEGORY_MOOD = {
    '테크': { en: 'TECH LAB', moods: ['정밀한 기술', '도시적인 미니멀', '스마트한 일상'], palette: ['#4f46e5', '#c7d2fe'] },
    '가전': { en: 'HOME APPLIANCE', moods: ['깨끗한 성능', '집을 위한 기술', '효율적인 리빙'], palette: ['#2563eb', '#bfdbfe'] },
    '패션': { en: 'FASHION HOUSE', moods: ['담백한 실루엣', '도시적인 무드', '데일리 컨템포러리'], palette: ['#111827', '#e5e7eb'] },
    '식품': { en: 'GOURMET SELECT', moods: ['정직한 원료', '산지의 신선함', '한 끼의 품격'], palette: ['#b45309', '#fde68a'] },
    '리빙': { en: 'LIVING ATELIER', moods: ['차분한 공간', '일상의 온도', '간결한 생활'], palette: ['#0f766e', '#ccfbf1'] },
    '부티크': { en: 'MAISON BOUTIQUE', moods: ['장인의 손끝', '오래된 우아함', '아틀리에의 디테일'], palette: ['#1c1c1f', '#c8a253'] },
    '고메': { en: 'MAISON GOURMET', moods: ['미식의 기준', '최상급 원료', '테이블의 품격'], palette: ['#7c2d12', '#f5d0a9'] },
    '테크·오디오': { en: 'ATELIER SOUND', moods: ['청음의 미학', '정교한 사운드', '아날로그 감성'], palette: ['#334155', '#facc15'] },
  };
  function brandSeedHash(s) {
    let h = 2166136261;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function romanizeKoreanBrand(text) {
    let out = '';
    for (const ch of String(text || '')) {
      const code = ch.charCodeAt(0);
      if (code >= 0xAC00 && code <= 0xD7A3) {
        const c = code - 0xAC00;
        out += BRAND_INITIAL[Math.floor(c / 588)] + BRAND_MEDIAL[Math.floor((c % 588) / 28)] + BRAND_FINAL[c % 28];
      } else if (/[A-Za-z0-9]/.test(ch)) out += ch;
      else if (/\s/.test(ch)) out += ' ';
    }
    return out.trim().split(/\s+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  }
  function brandIdentityOf(product) {
    const brand = String((product && product.brand) || '상상 브랜드').trim();
    const category = (product && product.category) || '리빙';
    const meta = BRAND_CATEGORY_MOOD[category] || BRAND_CATEGORY_MOOD['리빙'];
    const seed = brandSeedHash(`${brand}|${category}`);
    const given = (product && Array.isArray(product.palette) ? product.palette : []).filter((c) => typeof c === 'string' && c.charAt(0) === '#');
    const palette = given.concat(meta.palette).slice(0, 2);
    const mood = meta.moods[seed % meta.moods.length];
    const first = Array.from(brand)[0] || 'S';
    const hasHangul = /[가-힣]/.test(brand);
    const monogram = (/[가-힣]/.test(first) || hasHangul) ? first : brand.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'S';
    const roman = romanizeKoreanBrand(brand);
    const brandEn = (!hasHangul && /^[\x20-\x7e]+$/.test(brand)) ? brand : (roman || 'SANGSANG').toUpperCase();
    const lastCh = Array.from(brand).pop() || '';
    const lastCode = lastCh.charCodeAt(0);
    const particle = (lastCode >= 0xAC00 && lastCode <= 0xD7A3) ? (((lastCode - 0xAC00) % 28) ? '은' : '는') : '은';
    const story = `${brand}${particle} '${mood}'의 감성을 담은 가상 ${category} 브랜드입니다.`;
    return { brand, brandEn, monogram, category, categoryEn: meta.en, mood, palette, story };
  }
  if (window.IS) window.IS.brandIdentityOf = brandIdentityOf;
  function buildDynamicDetailImage(product) {
    const key = `${product.id}|${product.photo || product.img || product.imgWide || ''}`;
    if (detailCanvasCache.has(key)) return detailCanvasCache.get(key);
    const promise = new Promise((resolve) => {
      const W = 700, H = 1840;
      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d');
      const pal = Array.isArray(product.palette) && product.palette.length >= 2 ? product.palette : ['#4f46e5', '#e0e7ff'];
      const firstOffer = (product.offers && product.offers[0]) || null;
      const plat = firstOffer ? PLATFORMS[firstOffer.pid] : null;
      const accent = (plat && plat.color) || pal[0] || '#4f46e5';
      const accentDark = (plat && plat.dark) || '#111827';
      const bid = brandIdentityOf(product);
      const bpal = bid.palette;
      const finish = (photoOk) => {
        try {
          ctx.textBaseline = 'alphabetic';
          /* 배경 */
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
          const grad = ctx.createLinearGradient(0, 0, W, 300);
          grad.addColorStop(0, accent); grad.addColorStop(1, accentDark);
          ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 300);
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.beginPath(); ctx.arc(620, 40, 180, 0, Math.PI * 2); ctx.fill();
          /* 상단 라벨 */
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.font = '900 22px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText('DETAIL PAGE', 44, 62);
          const catLabel = `${product.category || '상품'} · ${plat ? plat.name : '상상 쇼핑'}`;
          ctx.font = '800 22px "Pretendard Variable", Arial, sans-serif';
          const cw = ctx.measureText(catLabel).width + 36;
          ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(44, 82, cw, 42);
          ctx.fillStyle = '#ffffff'; ctx.fillText(catLabel, 62, 111);
          ctx.font = '800 26px "Pretendard Variable", Arial, sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(bid.brand, 44, 170);
          const brandW = ctx.measureText(bid.brand).width;
          ctx.font = '800 15px "Pretendard Variable", Arial, sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.84)';
          ctx.fillText(`${bid.brandEn} · ${bid.categoryEn}`, 44 + brandW + 12, 169);
          /* v23: 가상 브랜드 로고 엠블럼(모노그램 배지) */
          const emX = W - 44 - 68, emY = 30;
          const emGrad = ctx.createLinearGradient(emX, emY, emX + 68, emY + 68);
          emGrad.addColorStop(0, bpal[0]); emGrad.addColorStop(1, bpal[bpal.length - 1]);
          ctx.fillStyle = emGrad;
          ctx.beginPath(); ctx.roundRect(emX, emY, 68, 68, 16); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(emX + 4, emY + 4, 60, 60, 13); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = '900 34px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText(bid.monogram, emX + 34, emY + 36);
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.font = '900 40px "Pretendard Variable", Arial, sans-serif';
          const lines1 = [];
          let ln = '';
          for (const ch of Array.from(String(product.name || ''))) {
            if (ctx.measureText(ln + ch).width > W - 88 && ln) { lines1.push(ln); ln = ch; } else ln += ch;
            if (lines1.length >= 2) break;
          }
          if (ln && lines1.length < 2) lines1.push(ln);
          lines1.forEach((t, i) => ctx.fillText(t, 44, 222 + i * 48));
          ctx.font = '600 22px "Pretendard Variable", Arial, sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.86)';
          ctx.fillText(String(product.tagline || '').slice(0, 34), 44, 290);
          /* 상품 사진 */
          if (photoOk) {
            drawCoverImage(ctx, canvas._photoImg, 0, 320, W, 700);
          } else {
            const g2 = ctx.createLinearGradient(0, 320, W, 1020);
            g2.addColorStop(0, pal[1] || '#e0e7ff'); g2.addColorStop(1, pal[0] || '#4f46e5');
            ctx.fillStyle = g2; ctx.fillRect(0, 320, W, 700);
            ctx.fillStyle = 'rgba(17,24,39,0.55)'; ctx.font = '900 40px "Pretendard Variable", Arial, sans-serif';
            ctx.fillText(product.name || '상품', 44, 680);
          }
          /* v23: 브랜드 무드 밴드 — 가상 브랜드 팔레트 그라데이션 + 모노그램 + 무드·스토리 */
          const moodGrad = ctx.createLinearGradient(0, 1020, W, 1084);
          moodGrad.addColorStop(0, bpal[0]); moodGrad.addColorStop(1, bpal[bpal.length - 1]);
          ctx.fillStyle = moodGrad; ctx.fillRect(0, 1020, W, 64);
          ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.beginPath(); ctx.roundRect(36, 1034, 36, 36, 9); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = '900 22px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText(bid.monogram, 54, 1053);
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.font = '800 18px "Pretendard Variable", Arial, sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(`${bid.brandEn} — ${bid.mood}`, 84, 1044);
          ctx.font = '600 13px "Pretendard Variable", Arial, sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.86)';
          ctx.fillText(bid.story.slice(0, 46), 84, 1066);
          bpal.forEach((c, i) => {
            ctx.beginPath(); ctx.arc(W - 44 - (bpal.length - 1 - i) * 24, 1052, 8, 0, Math.PI * 2);
            ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
          });
          /* 가격 박스 */
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 1084, W, 170);
          ctx.fillStyle = '#6b7280'; ctx.font = '700 22px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText('판매가', 44, 1132);
          const price = firstOffer ? firstOffer.price : (product.street || product.msrp || 0);
          ctx.fillStyle = '#111827'; ctx.font = '900 54px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText(`${Number(price).toLocaleString('ko-KR')}원`, 44, 1202);
          if (product.msrp && product.msrp > price) {
            ctx.fillStyle = '#9ca3af'; ctx.font = '600 24px "Pretendard Variable", Arial, sans-serif';
            ctx.fillText(`정가 ${Number(product.msrp).toLocaleString('ko-KR')}원`, 44, 1240);
          }
          /* 카테고리·스펙 포인트 */
          let y = 1300;
          ctx.fillStyle = accentDark; ctx.font = '900 30px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText(product.category === '식품' ? '꼭 확인할 포인트' : '제품 포인트', 44, y);
          y += 26;
          ctx.fillStyle = accent; ctx.fillRect(44, y, 62, 6); y += 54;
          const bullets = [];
          String(product.tagline || '').split('·').forEach((t) => { if (t.trim()) bullets.push(t.trim()); });
          (Array.isArray(product.specs) ? product.specs : []).forEach((t) => bullets.push(t));
          (Array.isArray(product.tags) ? product.tags : []).filter((t) => t !== '무료배송').forEach((t) => bullets.push(t));
          [...new Set(bullets)].slice(0, 8).forEach((b) => {
            ctx.fillStyle = '#f1f5f9'; ctx.fillRect(44, y - 32, W - 88, 58);
            ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(72, y, 8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1f2937'; ctx.font = '700 25px "Pretendard Variable", Arial, sans-serif';
            ctx.fillText(String(b).slice(0, 30), 96, y + 9);
            y += 72;
            if (y > 1690) return;
          });
          ctx.fillStyle = '#9ca3af'; ctx.font = '600 19px "Pretendard Variable", Arial, sans-serif';
          ctx.fillText('본 상품은 가상 시뮬레이션입니다 · 상상 쇼핑', 44, H - 42);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch (err) { resolve(''); }
      };
      const img = new Image();
      canvas._photoImg = img;
      img.onload = () => finish(!!(img.naturalWidth > 0));
      img.onerror = () => finish(false);
      img.src = product.imgWide || product.photo || product.img || IS.DEFAULT_PHOTO;
      if (img.complete && img.naturalWidth > 0) finish(true);
    });
    detailCanvasCache.set(key, promise);
    return promise;
  }
  /* 동적/임의 상품용 캔버스 상세 이미지 렌더러를 테스트·확장에서도 쓸 수 있게 노출 */
  if (window.IS) window.IS.renderDynamicDetail = buildDynamicDetailImage;
  function wireDetailDescImage(product) {
    const img = document.querySelector('#detail-layer.active [data-testid="detail-desc-img"]');
    if (!img) return;
    const swapToCanvas = () => {
      if (img.dataset.canvasFallback === '1') return;
      img.dataset.canvasFallback = '1';
      buildDynamicDetailImage(product).then((url) => {
        if (url && document.body.contains(img)) { img.src = url; img.dataset.dynamic = 'true'; }
      });
    };
    const info = IS.resolveDetailInfo ? IS.resolveDetailInfo(product) : { dynamic: false };
    if (info.dynamic) {
      img.dataset.dynamic = 'true';
      swapToCanvas();
    }
    img.addEventListener('error', swapToCanvas, { once: true });
    if (img.complete && img.naturalWidth === 0) {
      /* 이미 로드 실패한 경우(캐시/즉시 오류)에도 매칭 상세 이미지로 보충 */
      const fallback = info.src || detailImgOf(product);
      if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
      else swapToCanvas();
    }
  }
  /* 상품 상세 모달/판매 페이지 하단 — 카테고리별 세로형 상세 설명 이미지(assets/details/{id}.jpg) */
  function detailDescSectionHtml(product, opts = {}) {
    const src = detailImgOf(product);
    const isLux = !!opts.luxury;
    return `<section class="detail-desc${isLux ? ' luxury-detail-desc' : ''}" data-testid="detail-desc" data-product-id="${product.id}" data-src="${src}">
      <div class="detail-desc-head">
        <h2>${t('detail.descTitle')}</h2>
        <span class="detail-desc-badge" data-testid="detail-desc-badge">${isLux ? 'MAISON SANGSANG · ATELIER DETAIL' : 'DETAIL PAGE'}</span>
      </div>
      <p class="detail-desc-sub">${t('detail.descSub')}</p>
      <figure class="detail-desc-frame" data-testid="detail-desc-frame">
        <img src="${src}" alt="${escHtml(t('detail.descAlt', { name: product.name }))}" loading="lazy" decoding="async" data-testid="detail-desc-img">
      </figure>
    </section>`;
  }
  function currentJob() {
    const e = careerEntry();
    return { id: e.id, name: careerJobName(e), emoji: e.emoji, level: e.level, badge: 'Lv.' + e.level,
      desc: t('career.jobDesc', { salary: won(e.salary) }, `${careerJobName(e)} · 월급 ${won(e.salary)}`) };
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
  function careerEntry(level = state.career.level) {
    return CAREER_LADDER[Math.max(0, Math.min(CAREER_LADDER.length - 1, (Number(level) || 1) - 1))];
  }
  function careerJobName(entry) {
    const e = entry || careerEntry();
    return t(e.nameKey || ('career.job.' + e.id), null, e.name);
  }
  /* 출석 점수 추가 + 30점마다 자동 레벨업(초과분 이월, 최고 Lv.21 이후에는 점수만 계속 누적) */
  function addCareerPoints(points) {
    const c = state.career;
    const prevLevel = c.level;
    const add = Math.max(0, Math.floor(Number(points) || 0));
    c.score += add;
    c.totalScore += add;
    while (c.score >= CAREER_POINTS_PER_LEVEL && c.level < CAREER_MAX_LEVEL) {
      c.score -= CAREER_POINTS_PER_LEVEL;
      c.level += 1;
    }
    if (c.level !== prevLevel) state.monthlyIncome = careerSalaryForLevel(c.level);
    return { prevLevel, level: c.level, leveled: c.level - prevLevel };
  }
  /* v30: 승진(레벨업) 시 새 직업의 월급을 상상페이에 즉시 1회 지급 */
  function payPromotionSalary(res) {
    if (!res || res.leveled <= 0) return 0;
    const c = state.career;
    let paid = 0;
    for (let lv = res.prevLevel + 1; lv <= res.level; lv++) {
      const entry = careerEntry(lv);
      const amount = careerSalaryForLevel(lv);
      state.balance += amount;
      recordWalletHistory('promotion', t('career.promotionHistory', { name: careerJobName(entry) }, `승진 월급 · ${careerJobName(entry)}`), amount);
      paid += amount;
    }
    return paid;
  }
  /* v30: 결근 패널티 — 마지막 출근/정산일과 오늘 사이 빠진 날 하루당 -1점(0점 하한), 연속 출근 0으로 초기화 */
  function applyCareerAbsence(nowDate = todayDateStr()) {
    const c = state.career;
    const today = nowDate;
    if (c.lastWorkDate === today) return null;
    const base = c.lastAccountedDate || c.lastWorkDate;
    if (!base) return null;
    const diff = dateStrDiffDays(base, today);
    const missed = Math.max(0, diff - 1);
    if (missed <= 0) return null;
    if (c.lastPenaltyDate === today) return null;
    const before = c.score;
    c.score = Math.max(0, c.score - missed);
    c.streak = 0;
    c.lastAccountedDate = dateStrAddDays(today, -1);
    c.lastPenaltyDate = today;
    c.lastPenalty = { date: today, missedDays: missed, deducted: before - c.score };
    state.careerNotice = { missedDays: missed, deducted: before - c.score };
    persistCareer();
    return state.careerNotice;
  }
  function doWorkClockIn() {
    const today = todayDateStr();
    const c = state.career;
    applyCareerAbsence(today);
    if (c.lastWorkDate === today) {
      toast(t('career.alreadyWorked', null, '오늘은 이미 출근했어요 · 내일 다시 출근할 수 있어요'), 'info');
      return;
    }
    const yest = dateStrAddDays(today, -1);
    c.streak = c.lastWorkDate === yest ? (c.streak + 1) : 1;
    const points = c.streak;
    const res = addCareerPoints(points);
    c.lastWorkDate = today;
    c.lastAccountedDate = today;
    c.totalWorkDays += 1;
    const paid = payPromotionSalary(res);
    persistCareer();
    persist();
    renderHeader();
    renderNav();
    refreshMainKeepScroll();
    burstConfetti(res.leveled > 0 ? 24 : 12);
    toast(t('career.workToast', { points, streak: c.streak }, `🪪 출근 완료! +${points}점 (${c.streak}연속 출근)`), 'success');
    if (res.leveled > 0) {
      const ne = careerEntry();
      toast(t('career.levelUpToast', { level: ne.level, name: careerJobName(ne), salary: won(ne.salary) }, `🎉 승진! Lv.${ne.level} ${careerJobName(ne)} · 월급 ${won(ne.salary)} 즉시 지급!`), 'success');
    }
  }
  function openRewardForWorkOvertime() {
    openReward({
      kind: 'work-overtime', title: t('career.overtimeTitle', null, '야근 · 하루 더 출근 (광고 +5점)'),
      sponsor: t('career.overtimeSponsor', null, '상상페이 · 가상 리워드 광고'),
      rewardLabel: t('career.overtimeReward', null, '출석 점수 +5점만 지급 (월급은 광고로 지급되지 않음)')
    });
  }
  /* v30: 광고 야근(하루 더 출근) — 출석 점수 +5점만 지급, 돈은 지급하지 않음 */
  function applyWorkOvertimeReward() {
    const c = state.career;
    const res = addCareerPoints(5);
    c.overtimeDays = (c.overtimeDays || 0) + 1;
    const paid = payPromotionSalary(res);
    persistCareer();
    persist();
    renderHeader();
    renderNav();
    refreshMainKeepScroll();
    burstConfetti(res.leveled > 0 ? 24 : 12);
    toast(t('career.overtimeDoneToast', null, '🌙 야근 완료! 출석 점수 +5점 적립 (광고는 점수만 지급)'), 'success');
    if (res.leveled > 0) {
      const ne = careerEntry();
      toast(t('career.levelUpToast', { level: ne.level, name: careerJobName(ne), salary: won(ne.salary) }, `🎉 승진! Lv.${ne.level} ${careerJobName(ne)} · 월급 ${won(ne.salary)} 즉시 지급!`), 'success');
    }
  }
  function getOffer(product, pid) { return product.offers.find((o) => o.pid === pid) || null; }

  /* ---------- 플랫폼 이벤트 쿠폰 발급/적용 (v11: 수동 조합 · 최대할인 한도 · 조건별 차단) ---------- */
  function isCouponClaimed(cid) { return !!(state.claimedCoupons && state.claimedCoupons[cid]); }
  function platformCouponsFor(pid) { return getPlatformCoupons(pid, state.eventMonth); }

  const COUPON_SLOT_ORDER = ['base', 'stack', 'card'];
  const COUPON_SLOT_LABEL = { base: '기본 쿠폰 (택 1)', stack: '중복·보너스 쿠폰 (택 1)', card: '카드 할인 (택 1)' };
  /* 보상형 광고 해금 쿠폰도 다른 정률 쿠폰처럼 maxDiscount·minOrder를 갖습니다. */
  const SECRET_COUPON = {
    id: 'secret15', slot: 'stack', kind: 'secret', type: 'percent', value: 15,
    maxDiscount: 10000, minOrder: 30000,
    label: '🎬 비밀 15% 추가 쿠폰', tag: '비밀',
    desc: '광고 시청 보상 · 최소 30,000원 이상 · 최대 10,000원 할인'
  };

  /* v13: 몰 판매 페이지 전용 추가 쿠폰 — 그 몰·그 상품에만 적용되는 별도 'mall' 슬롯.
     3만원 이상 상품은 5%(최대 5,000원), 3만원 미만 상품은 1,000원 정액 쿠폰이며
     기존 기본(1) + 중복(1) + 카드(1) 조합 위에 1장 더 겹쳐 적용됩니다. */
  function mallCouponFor(product, offer) {
    if (!product || !offer) return null;
    const p = PLATFORMS[offer.pid];
    if (!p || !p.coupon || offer.pid === 'dept') return null;
    const price = Number(offer.price) || 0;
    const id = `mall-${offer.pid}-${product.id}`;
    if (price >= 30000) {
      return {
        id, slot: 'mall', kind: 'mall', type: 'percent', value: 5, maxDiscount: 5000, minOrder: 0,
        pid: offer.pid, productId: product.id,
        label: `${p.name} 판매 페이지 전용 5% 추가 쿠폰`, shortLabel: '5% 할인',
        tag: '몰 전용', desc: `이 몰·이 상품 전용 · 최대 ${won(5000)} 할인 · 다른 쿠폰과 중복 적용`
      };
    }
    return {
      id, slot: 'mall', kind: 'mall', type: 'fixed', value: 1000, maxDiscount: null, minOrder: 0,
      pid: offer.pid, productId: product.id,
      label: `${p.name} 판매 페이지 전용 1,000원 추가 할인 쿠폰`, shortLabel: '1,000원 할인',
      tag: '몰 전용', desc: '이 몰·이 상품 전용 · 1,000원 정액 할인 · 다른 쿠폰과 중복 적용'
    };
  }

  function couponSlotOf(c) {
    if (c.slot) return c.slot;
    if (c.kind === 'card') return 'card';
    if (c.kind === 'stack' || c.kind === 'secret') return 'stack';
    return 'base';
  }

  function getCState(productId, offer) {
    if (!state.couponStates[productId]) state.couponStates[productId] = {};
    if (!state.couponStates[productId][offer.pid]) {
      state.couponStates[productId][offer.pid] = {};
    }
    return state.couponStates[productId][offer.pid];
  }

  /* 상품+플랫폼별 수동 선택 상태: { base: cid|null, stack: cid|null, card: cid|null } — 기본은 전부 미적용 */
  function couponPickKey(productId, pid) { return `${pid}|${productId}`; }
  function getCouponPick(productId, pid) {
    const key = couponPickKey(productId, pid);
    if (!state.couponPicks[key] || typeof state.couponPicks[key] !== 'object') {
      state.couponPicks[key] = { base: null, stack: null, card: null };
    }
    const pick = state.couponPicks[key];
    for (const slot of COUPON_SLOT_ORDER) if (!(slot in pick)) pick[slot] = null;
    if (!('mall' in pick)) pick.mall = null;
    return pick;
  }

  function allCouponsForOffer(product, offer) {
    const list = platformCouponsFor(offer.pid).map((c) => ({ ...c, slot: couponSlotOf(c) }));
    const cs = getCState(product.id, offer);
    if (cs && cs.secretUnlocked) list.push({ ...SECRET_COUPON });
    return list;
  }

  function isCouponOwned(c) {
    return c.kind === 'secret' ? true : isCouponClaimed(c.id);
  }

  /* 조건 판정: 미발급 · 브랜드 전용 · 카테고리 전용 · 최소 주문금액 미달이면 reason을 돌려줍니다. */
  function couponEligibility(c, product, lineAmount) {
    if (!isCouponOwned(c)) return { ok: false, code: 'unclaimed', reason: '미발급' };
    if (c.brand && (!product || product.brand !== c.brand)) return { ok: false, code: 'brand', reason: `${c.brand} 전용` };
    if (c.category && (!product || product.category !== c.category)) return { ok: false, code: 'category', reason: `${c.category} 전용` };
    const minOrder = Number(c.minOrder) || 0;
    if (minOrder > 0 && lineAmount < minOrder) return { ok: false, code: 'min', reason: `최소 ${won(minOrder)} 이상` };
    return { ok: true, code: '', reason: '' };
  }

  /* 실제 할인 계산: 정률은 Math.min(Math.floor(price * rate / 100), maxDiscount) → 10원 단위 정리 */
  function calcCouponAmount(c, lineAmount) {
    if (!c || lineAmount <= 0) return 0;
    let d;
    if (c.type === 'percent') {
      d = Math.floor(lineAmount * Number(c.value) / 100);
      if (c.maxDiscount != null) d = Math.min(d, Number(c.maxDiscount) || 0);
    } else {
      d = Number(c.value) || 0;
    }
    d = Math.min(d, lineAmount);
    return Math.max(0, Math.floor(d / 10) * 10);
  }

  function couponRuleText(c) {
    const parts = [];
    if (c.brand) parts.push(`${c.brand} 전용`);
    if (c.category) parts.push(`${c.category} 전용`);
    if (c.minOrder) parts.push(`최소 ${won(c.minOrder)} 이상`);
    if (c.type === 'percent' && c.maxDiscount != null) parts.push(`최대 ${won(c.maxDiscount)} 할인`);
    if (c.type === 'fixed') parts.push('정액 할인');
    return parts.join(' · ');
  }

  function couponListWithStatus(product, offer, lineAmount) {
    return allCouponsForOffer(product, offer).map((c) => {
      const slot = couponSlotOf(c);
      const status = couponEligibility(c, product, lineAmount);
      return { ...c, slot, ok: status.ok, code: status.code, reason: status.reason,
        amount: status.ok ? calcCouponAmount(c, lineAmount) : 0 };
    });
  }

  /* 발급(보유·해금)된 쿠폰만으로 슬롯별 최대 조합을 계산 — 각 슬롯에서 가장 큰 할인 1장 */
  function maxCouponCombo(product, offer, lineAmount) {
    const list = couponListWithStatus(product, offer, lineAmount).filter((x) => x.ok && x.amount > 0);
    const picks = { base: null, stack: null, card: null };
    const labels = [];
    let amount = 0;
    for (const slot of COUPON_SLOT_ORDER) {
      const best = list.filter((x) => x.slot === slot).sort((a, b) => b.amount - a.amount)[0];
      if (best) { picks[slot] = best.id; amount += best.amount; labels.push(best.label); }
    }
    /* 몰 전용 추가 쿠폰은 발급(다운로드)된 경우에만 최대 조합에 포함됩니다. */
    const mallC = mallCouponFor(product, offer);
    if (mallC && isCouponClaimed(mallC.id)) {
      const mallAmt = calcCouponAmount(mallC, lineAmount);
      if (mallAmt > 0) { picks.mall = mallC.id; amount += mallAmt; labels.push(mallC.label); }
    }
    amount = Math.min(amount, lineAmount);
    return { amount, picks, labels };
  }

  function calcOfferPricing(offer, cs, product, qty = 1) {
    const count = Math.max(1, Number(qty) || 1);
    const lineAmount = offer.price * count;
    const coupons = allCouponsForOffer(product, offer);
    const pick = getCouponPick(product.id, offer.pid);
    const lines = [];
    const applied = { base: null, stack: null, card: null, mall: null };
    let discount = 0;
    for (const slot of COUPON_SLOT_ORDER) {
      const cid = pick[slot];
      if (!cid) continue;
      const c = coupons.find((x) => x.id === cid && couponSlotOf(x) === slot);
      if (!c) continue;
      if (!couponEligibility(c, product, lineAmount).ok) continue;
      const amt = calcCouponAmount(c, lineAmount);
      if (amt <= 0) continue;
      discount += amt;
      applied[slot] = { id: c.id, amount: amt, label: c.label, kind: c.kind, slot };
      lines.push({ id: c.id, slot, kind: c.kind, label: c.label, amount: amt });
    }
    /* v13: 몰 판매 페이지 전용 추가 쿠폰('mall' 슬롯) — 다운로드(발급) + 적용 상태면 기존 조합에 더해 할인 */
    const mallC = mallCouponFor(product, offer);
    if (mallC && pick.mall === mallC.id && isCouponClaimed(mallC.id)) {
      const mallAmt = calcCouponAmount(mallC, lineAmount);
      if (mallAmt > 0) {
        discount += mallAmt;
        applied.mall = { id: mallC.id, amount: mallAmt, label: mallC.label, kind: mallC.kind, slot: 'mall' };
        lines.push({ id: mallC.id, slot: 'mall', kind: mallC.kind, label: mallC.label, amount: mallAmt });
      }
    }
    discount = Math.min(discount, lineAmount);
    const subtotal = lineAmount - discount;
    /* 배달비·무료배송 기준은 상세·장바구니 모두 '쿠폰 할인 전 상품금액' 기준으로 일관 적용합니다. */
    const ship = shippingFor(offer.pid, lineAmount);
    const maxCombo = maxCouponCombo(product, offer, lineAmount);
    return {
      price: offer.price,
      lineAmount,
      qty: count,
      shipping: ship.shipping,
      freeShipping: ship.free,
      freeThreshold: ship.freeThreshold,
      remainingForFree: ship.remaining,
      policyFee: ship.fee,
      subtotal,
      lines,
      applied,
      discounts: discount,
      maxCombo,
      maxDiscountGap: Math.max(0, maxCombo.amount - discount),
      isMaxCombo: maxCombo.amount > 0 && discount >= maxCombo.amount,
      final: subtotal + ship.shipping
    };
  }

  /* ============================================================
     v23: 가격 단일 진실 공급원(Single Source of Truth)
     (상품, 몰) 조합의 모든 공시 가격은 offerQuote() 하나로만 계산하고
     목록 카드 · 가격비교 몰별 행 · 몰 판매 페이지 · 하단 결제 바 · 장바구니 · 결제창이
     같은 필드를 그대로 표시합니다. (1원 단위 일치)
       · msrp        정가(원가)
       · salePrice   쿠폰 전 판매가(상품가)          ← 카드 판매가 · 비교 행 판매가 · 상세 판매가
       · rate        정가 대비 할인% (salePrice 기준) ← 카드 할인% · 상세 할인%
       · discount    현재 적용(선택)된 쿠폰 할인 합  ← 상세 쿠폰 요약 · 장바구니 · 결제창
       · couponPrice 쿠폰 적용가 = salePrice - discount (배송비 별도)
       · maxDiscount 발급 가능 쿠폰 최대 조합 할인액   ← 상세 최대할인가
       · maxPrice    최대할인가 = salePrice - maxDiscount (배송비 별도) ← 비교 행 · 상세 최대할인가
       · shipping    이 몰 배송비 (쿠폰 할인 전 상품금액 기준) ← 카드 · 비교 행 · 상세 · 결제창
       · final       최종 결제금액 = couponPrice + shipping (배송비 포함) ← 비교 행 최종 결제가 · 하단 결제 바 · 결제창
       · maxFinal    최대할인가 + shipping (배송비 포함 최대할인 최종가)
     ============================================================ */
  function offerQuote(product, offer, qty = 1) {
    const count = Math.max(1, Number(qty) || 1);
    const pr = calcOfferPricing(offer, getCState(product.id, offer), product, count);
    const msrp = Number(product.msrp) || 0;
    const salePrice = Number(offer.price) || 0;
    const rate = msrp > 0 ? Math.max(0, Math.round((1 - salePrice / msrp) * 100)) : 0;
    const lineSale = salePrice * count;
    const discount = pr.discounts;
    const couponPrice = Math.max(0, lineSale - discount);
    const maxDiscount = potentialMaxDiscount(product, offer, count);
    const maxPrice = Math.max(0, lineSale - maxDiscount);
    const shipping = pr.shipping;
    return {
      productId: product.id, pid: offer.pid, qty: count,
      msrp, salePrice, rate,
      lineSale, discount, couponPrice,
      maxDiscount, maxPrice,
      shipping, freeShipping: pr.freeShipping, freeThreshold: pr.freeThreshold, remainingForFree: pr.remainingForFree,
      final: couponPrice + shipping,
      maxFinal: maxPrice + shipping,
      pr
    };
  }

  /* 판매가(쿠폰 전) 최저 → 동률이면 플랫폼 순서: 카드 대표 몰 · 가격비교 기본 선택 · 행 정렬에 공통 사용 */
  function offerPriceOrder(a, b) {
    return (a.price - b.price)
      || (PLATFORM_ORDER.indexOf(a.pid) - PLATFORM_ORDER.indexOf(b.pid))
      || (a.pid < b.pid ? -1 : a.pid > b.pid ? 1 : 0);
  }
  function defaultOffer(product) {
    const list = (product && product.offers) || [];
    if (!list.length) return null;
    return list.slice().sort(offerPriceOrder)[0];
  }

  /* v23: 카드의 모든 가격 데이터 속성은 offerQuote()의 같은 필드에서 나옵니다(가격비교 행·몰 판매 페이지와 1원 단위 일치 검증용) */
  function cardQuoteAttrs(card) {
    const q = card.q;
    return `data-price="${q.salePrice}" data-sale-price="${q.salePrice}" data-rate="${q.rate}" data-ship="${q.shipping}" data-free-ship="${q.freeShipping}" data-coupon-price="${q.couponPrice}" data-max-price="${q.maxPrice}" data-final="${q.final}"`;
  }

  function productDisplayBest(product, contextPid = null) {
    if (contextPid) {
      const offer = getOffer(product, contextPid);
      if (offer) return calcOfferPricing(offer, getCState(product.id, offer), product);
    }
    let best = null;
    for (const offer of product.offers) {
      const pr = calcOfferPricing(offer, getCState(product.id, offer), product);
      if (!best || pr.final < best.final) best = pr;
    }
    return best;
  }

  function cheapestBasePid(product) {
    const o = defaultOffer(product);
    return o ? o.pid : product.offers[0].pid;
  }

  function computeOfferEntries(product) {
    const entries = product.offers.map((offer) => {
      const q = offerQuote(product, offer);
      return { offer, q, pr: q.pr };
    });
    /* 최종 1위(👑) = 배송비·적용 쿠폰 포함 최종 결제금액(final) 최저 · 동률이면 판매가 최저 → 플랫폼 순서 */
    let winner = entries[0];
    for (const e of entries) {
      if (e.q.final < winner.q.final - 1e-9) winner = e;
      else if (Math.abs(e.q.final - winner.q.final) < 1e-9 && offerPriceOrder(e.offer, winner.offer) < 0) winner = e;
    }
    return { entries, winnerPid: winner.offer.pid };
  }

  function orderStage(order) {
    /* v23: 결제완료(0) → 상품준비(1: 최초 거점 정차) → 배송중(2: 출발·이동) → 도착완료(3) */
    const p = advanceDelivery(order);
    const d = ensureDelivery(order);
    if (p >= 1 - 1e-6 || d.done) return 3;
    if (d.dwellIdx > 0 || d.dwellLeft <= 1e-6) return 2;
    if (d.dwellIdx === 0) {
      const first = Number(d.dwells && d.dwells[0]) || 0;
      return d.dwellLeft >= first - 0.5 ? 0 : 1;
    }
    return 1;
  }

  /* ---------- 백화점 VIP 등급 유틸 ---------- */
  function vipTierInfo(spent) {
    let idx = 0;
    for (let i = 0; i < VIP_TIERS.length; i++) {
      if (spent >= VIP_TIERS[i].min) idx = i;
    }
    const cur = VIP_TIERS[idx];
    const next = VIP_TIERS[idx + 1] || null;
    const remain = next ? Math.max(0, next.min - spent) : 0;
    const progress = next ? Math.max(0, Math.min(1, (spent - cur.min) / (next.min - cur.min))) : 1;
    return { index: idx, cur, next, remain, progress };
  }
  function vipPrice(price, rate) {
    const v = price * (100 - rate) / 100;
    return Math.round(v / 100) * 100;
  }

  function fmtDate(ts) {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} · ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  /* ============================================================
     v7: 쇼핑몰별 독립 사이트 · 실시간 가상 판매량 랭킹 · 가상 리뷰/별점
     (백화점 dept는 리뷰·별점 시스템에서 완전 제외)
     ============================================================ */
  const RANKED_MALLS = ['coupbang', 'nava', '12st', 'otsinsa', 'alibana', 'lightning'];
  const REVIEW_MALLS = RANKED_MALLS;
  const SALES_TICK_MS = 5000;
  const MALL_LAYOUTS = {
    coupbang: { list: 'rocket-list', label: '1열 로켓 가로형 리스트' },
    nava: { list: 'store-grid', label: '스토어형 2열 카드' },
    '12st': { list: 'timedeal-list', label: '긴급 타임딜 랭킹 카드' },
    otsinsa: { list: 'lookbook-grid', label: '패션 룩북 2열 화보 카드' },
    alibana: { list: 'ali-tile-grid', label: '콤팩트 3열 직구 타일' },
    lightning: { list: 'tech-photo-grid', label: '2열 사진 전용 테크 그리드' }
  };
  const SALES_MALL_MULT = { coupbang: 1.5, nava: 1.25, '12st': 0.95, otsinsa: 0.55, alibana: 1.9, lightning: 0.75 };
  const salesState = { malls: {}, updatedAt: 0, portalRanks: {}, portalMeta: {} };
  let lastMainScrollAt = 0;
  let pendingRankRefreshTimer = null;
  let dealEndsAt = Date.now() + 5 * 60 * 1000 + 23 * 1000;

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

  /* ---------- 몰별 실시간 가상 판매량 & 동적 순위 ---------- */
  function mallProductPool(pid) {
    return allProducts().filter((p) => p.offers.some((o) => o.pid === pid));
  }
  function ensureSalesForMall(pid) {
    if (!RANKED_MALLS.includes(pid)) return null;
    if (!salesState.malls[pid] || typeof salesState.malls[pid] !== 'object') salesState.malls[pid] = {};
    const map = salesState.malls[pid];
    const pool = mallProductPool(pid);
    const fresh = [];
    for (const p of pool) {
      const existing = map[p.id];
      if (existing && typeof existing === 'object' && Number.isFinite(Number(existing.salesCount))) {
        /* 저장된 판매량 상태 복원(새로고침 후에도 누적 판매량·직전 순위 변동 유지) */
        existing.salesCount = Number(existing.salesCount) || 0;
        existing.opening = Number(existing.opening) || existing.salesCount;
        existing.momentum = Number.isFinite(Number(existing.momentum)) ? Number(existing.momentum) : 1;
        existing.baseDelta = Math.max(1, Number(existing.baseDelta) || Math.max(6, Math.round(existing.salesCount * 0.01)));
        existing.recentDelta = Math.max(0, Number(existing.recentDelta) || 0);
        existing.rank = Number(existing.rank) || 0;
        existing.rankDelta = Number(existing.rankDelta) || 0;
        existing.initialized = true;
        continue;
      }
      const r = seeder(hashStr(`${pid}|${p.id}|sales-v1`));
      const mult = SALES_MALL_MULT[pid] || 1;
      const base = Math.round((2800 + r() * 8600) * mult);
      const baseDelta = Math.max(6, Math.round(base * (0.006 + r() * 0.016)));
      const momentum = 0.35 + r() * 1.9;
      const opening = Math.round(base * (0.82 + r() * 0.36));
      const recentDelta = Math.round(baseDelta * (0.7 + r() * 0.9));
      map[p.id] = { salesCount: base, opening, momentum, baseDelta, recentDelta, rank: 0, rankDelta: 0, initialized: false };
      fresh.push(p.id);
    }
    if (fresh.length) {
      const poolIds = new Set(pool.map((p) => p.id));
      const ids = Object.keys(map).filter((id) => poolIds.has(id));
      const bySales = [...ids].sort((a, b) => map[b].salesCount - map[a].salesCount || (a < b ? -1 : 1));
      const byOpen = [...ids].sort((a, b) => map[b].opening - map[a].opening || (a < b ? -1 : 1));
      const openRank = {};
      byOpen.forEach((id, i) => { openRank[id] = i + 1; });
      bySales.forEach((id, i) => {
        const e = map[id];
        if (!e) return;
        const nr = i + 1;
        if (!e.initialized) {
          e.rank = nr;
          e.rankDelta = openRank[id] - nr;
          e.initialized = true;
        }
      });
    }
    return map;
  }
  /* v15: 포털(전체) 메인 피드용 통합 판매량·순위 메타 — 몰별 판매량 합산 + 직전 대비 순위 변동/급상승 표시 */
  function rebuildPortalMeta(prevRanks = null) {
    const prev = prevRanks || salesState.portalRanks || {};
    const items = allProducts().map((p) => {
      let sales = 0;
      let recent = 0;
      for (const o of p.offers) {
        if (!RANKED_MALLS.includes(o.pid)) continue;
        const e = salesState.malls[o.pid] && salesState.malls[o.pid][p.id];
        if (e) {
          sales += Number(e.salesCount) || 0;
          recent += Number(e.recentDelta) || 0;
        }
      }
      return { id: p.id, sales, recent };
    });
    items.sort((a, b) => b.sales - a.sales || (a.id < b.id ? -1 : 1));
    const newRanks = {};
    const meta = {};
    const avgRecent = items.length ? items.reduce((s, x) => s + x.recent, 0) / items.length : 0;
    items.forEach((it, i) => {
      const nr = i + 1;
      newRanks[it.id] = nr;
      const pr = Number(prev[it.id]) || 0;
      const rankDelta = pr ? pr - nr : 0;
      meta[it.id] = {
        sales: it.sales,
        recentDelta: it.recent,
        rank: nr,
        rankDelta,
        hot: rankDelta > 0 || (avgRecent > 0 && it.recent >= avgRecent * 1.15)
      };
    });
    salesState.portalRanks = newRanks;
    salesState.portalMeta = meta;
  }
  function initSalesState() {
    for (const pid of RANKED_MALLS) ensureSalesForMall(pid);
    if (!salesState.portalRanks || typeof salesState.portalRanks !== 'object') salesState.portalRanks = {};
    const prevPortal = { ...salesState.portalRanks };
    const now = Date.now();
    const prevUpdated = Number(salesState.updatedAt) || 0;
    let ticks = 1;
    if (prevUpdated > 0) {
      const elapsed = Math.max(0, now - prevUpdated);
      ticks = Math.floor(elapsed / SALES_TICK_MS);
      /* 앱을 다시 열었을 때 0.5초 이상 지났으면 최소 1틱을 따라잡아 판매량 변동이 체감되도록 */
      if (elapsed >= 500 && ticks < 1) ticks = 1;
      ticks = Math.min(ticks, 240);
    }
    for (let i = 0; i < ticks; i++) applyOneSalesTick(false);
    rebuildPortalMeta(prevPortal);
    salesState.updatedAt = now;
    persist();
  }
  function getSalesInfo(pid, productId) {
    const map = ensureSalesForMall(pid);
    return map ? (map[productId] || null) : null;
  }
  function applyOneSalesTick(manual = false) {
    const r = Math.random;
    for (const pid of RANKED_MALLS) {
      const map = ensureSalesForMall(pid);
      if (!map) continue;
      const prev = {};
      for (const id in map) prev[id] = map[id].rank || 0;
      for (const id in map) {
        const e = map[id];
        let delta = Math.round(e.baseDelta * e.momentum * (0.45 + r() * 1.35));
        if (manual && r() < 0.4) delta += Math.round(e.baseDelta * (2.2 + r() * 4.5));
        delta = Math.max(1, delta);
        e.salesCount += delta;
        e.recentDelta = delta;
      }
      const ids = Object.keys(map);
      const sorted = [...ids].sort((a, b) => map[b].salesCount - map[a].salesCount || (a < b ? -1 : 1));
      sorted.forEach((id, i) => {
        const e = map[id];
        const nr = i + 1;
        e.rankDelta = prev[id] ? prev[id] - nr : 0;
        e.rank = nr;
      });
    }
  }
  function tickSalesRanking(manual = false, opts = {}) {
    const prevPortal = { ...(salesState.portalRanks || {}) };
    applyOneSalesTick(manual);
    rebuildPortalMeta(prevPortal);
    salesState.updatedAt = Date.now();
    if (!opts.silent) {
      persist();
      refreshMallRankingDom(manual);
    }
  }
  function fmtSalesCount(n) {
    const v = Math.max(0, Number(n) || 0);
    if (v >= 10000) return `${(Math.floor(v / 1000) / 10).toFixed(1)}만+개 판매`;
    return `${num(v)}개 판매`;
  }
  function rankBadgeHtml(ri) {
    if (!ri) return '';
    const cls = ri.rank <= 3 ? `rank-top rank-${ri.rank}` : 'rank-normal';
    const deltaCls = ri.rankDelta > 0 ? 'up' : ri.rankDelta < 0 ? 'down' : 'same';
    const deltaTxt = ri.rankDelta > 0 ? `▲${ri.rankDelta}` : ri.rankDelta < 0 ? `▼${Math.abs(ri.rankDelta)}` : '–';
    return `<span class="rank-wrap"><span class="rank-badge ${cls}" data-testid="rank-badge">${ri.rank}위</span><span class="rank-delta ${deltaCls}" data-testid="rank-delta" data-delta="${ri.rankDelta}">${deltaTxt}</span></span>`;
  }
  /* ---------- v15: 정렬 컨트롤(판매량 · 리뷰 수 · 가격 × 내림/오름차순) ---------- */
  function compareSortEntries(a, b, key = state.sortKey, dir = state.sortDir) {
    let diff = 0;
    if (key === 'reviews') diff = (a.reviews || 0) - (b.reviews || 0);
    else if (key === 'price') diff = (a.price || 0) - (b.price || 0);
    else diff = (a.sales || 0) - (b.sales || 0);
    if (dir === 'desc') diff = -diff;
    if (diff !== 0) return diff;
    const tie = (b.sales || 0) - (a.sales || 0);
    if (tie !== 0) return tie;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }
  function portalReviewCount(product) {
    let count = 0;
    for (const offer of product.offers) {
      if (!REVIEW_MALLS.includes(offer.pid)) continue;
      const rs = getMallReviewSummary(offer.pid, product);
      if (rs) count += rs.count;
    }
    return count;
  }
  function portalProductMetrics(product) {
    const pm = (salesState.portalMeta && salesState.portalMeta[product.id]) || null;
    let sales = 0;
    let recentDelta = 0;
    for (const offer of product.offers) {
      if (!RANKED_MALLS.includes(offer.pid)) continue;
      const e = salesState.malls[offer.pid] && salesState.malls[offer.pid][product.id];
      if (e) {
        sales += Number(e.salesCount) || 0;
        recentDelta += Number(e.recentDelta) || 0;
      }
    }
    const bestOffer = defaultOffer(product);
    const bestQ = bestOffer ? offerQuote(product, bestOffer) : null;
    return {
      id: product.id,
      sales,
      recentDelta,
      reviews: portalReviewCount(product),
      /* v23: 카드 표시가·정렬 기준 = 대표 몰의 쿠폰 전 판매가(가격비교 첫 행 판매가와 동일) */
      price: bestQ ? bestQ.salePrice : product.msrp,
      rank: pm ? pm.rank : 9999,
      rankDelta: pm ? pm.rankDelta : 0,
      hot: pm ? !!pm.hot : false
    };
  }
  function portalEnrichedEntries(products) {
    const entries = products.map((p) => {
      const m = portalProductMetrics(p);
      return { id: p.id, metrics: m, product: p };
    });
    entries.sort((a, b) => compareSortEntries(a.metrics, b.metrics));
    return entries;
  }
  function portalFeedInnerHtml(visible) {
    const enriched = portalEnrichedEntries(visible);
    return buildFeedItems(enriched).map((it) => it.type === 'ad' ? adCardHtml(it.product) : productCardHtml(it.product, null, it.metrics)).join('');
  }
  function sortMallProducts(pid, products) {
    const entries = products.map((p) => {
      const ri = getSalesInfo(pid, p.id);
      const rt = mallRatingInfo(pid, p);
      const offer = getOffer(p, pid);
      const q = offer ? offerQuote(p, offer) : null;
      return {
        id: p.id,
        product: p,
        sales: ri ? ri.salesCount : 0,
        recentDelta: ri ? ri.recentDelta : 0,
        reviews: rt ? rt.count : 0,
        price: q ? q.salePrice : p.msrp
      };
    });
    entries.sort((a, b) => compareSortEntries(a, b));
    return entries.map((e) => e.product);
  }
  /* v17: 우측 상단 컴팩트 정렬 드롭다운 — 버튼 클릭 시 6가지 조합(판매량/리뷰 수/가격 × 높은순/낮은순) 팝오버 */
  const SORT_KEY_LABEL = { sales: '판매량', reviews: '리뷰 수', price: '가격' };
  function sortDirLabel(d) { return d === 'asc' ? t('sort.asc') : t('sort.desc'); }
  function sortSummaryLabel() {
    const k = SORT_KEY_LABEL[state.sortKey] ? state.sortKey : 'sales';
    return `${t('sort.' + k)} ${sortDirLabel(state.sortDir)}`;
  }
  function closeSortPopovers() {
    document.querySelectorAll('.sort-dropdown .sort-popover').forEach((p) => p.setAttribute('hidden', ''));
    document.querySelectorAll('.sort-dropdown.open').forEach((d) => d.classList.remove('open'));
    document.querySelectorAll('.sort-toggle').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }
  function sortControlsHtml() {
    const k = state.sortKey;
    const d = state.sortDir;
    const opt = (key, dir, label) => `<button type="button" class="sort-option ${k === key && d === dir ? 'active' : ''}" role="menuitemradio" aria-checked="${k === key && d === dir}" data-action="pick-sort" data-sort-key="${key}" data-sort-dir="${dir}" data-testid="sort-option-${key}-${dir}">${label}</button>`;
    return `<div class="sort-dropdown" data-testid="sort-controls" data-sort-key="${k}" data-sort-dir="${d}" role="group" aria-label="${t('sort.aria')}">
      <button type="button" class="sort-toggle" data-action="toggle-sort-popover" data-testid="sort-toggle" aria-haspopup="menu" aria-expanded="false"><span data-testid="sort-toggle-label">${sortSummaryLabel()}</span><span class="sort-caret">▾</span></button>
      <div class="sort-popover" data-testid="sort-popover" role="menu" aria-label="${t('sort.popAria')}" hidden>
        <div class="sort-pop-title">${t('sort.title')}</div>
        ${opt('sales', 'desc', t('sort.sales.desc'))}
        ${opt('sales', 'asc', t('sort.sales.asc'))}
        ${opt('reviews', 'desc', t('sort.reviews.desc'))}
        ${opt('reviews', 'asc', t('sort.reviews.asc'))}
        ${opt('price', 'desc', t('sort.price.desc'))}
        ${opt('price', 'asc', t('sort.price.asc'))}
      </div>
    </div>`;
  }
  function activeOverlayOpen() {
    return !!(state.detail || state.pay || state.vipPay || state.cartPay || state.tracking || state.jobModal || state.adInfo || state.reviewLogOpen);
  }
  function refreshMallRankingDom(force = false) {
    if (state.tab !== 'shop' || state.platformTab !== 'home') return;
    const pid = state.activePlatform;
    const isPortal = pid === 'all';
    if (!isPortal && !RANKED_MALLS.includes(pid)) return;
    if (activeOverlayOpen()) return;
    if (!force && Date.now() - lastMainScrollAt < 1100) {
      if (!pendingRankRefreshTimer) {
        pendingRankRefreshTimer = setTimeout(() => { pendingRankRefreshTimer = null; refreshMallRankingDom(false); }, 1300);
      }
      return;
    }
    if (isPortal) {
      /* v15: 메인 포털 피드도 판매량 틱마다 현재 정렬 기준에 맞춰 실시간 재배열 */
      const grid = mainEl.querySelector('[data-testid="product-grid"]');
      if (!grid) return;
      const visible = allProducts().filter((x) => state.category === '전체' || x.category === state.category);
      grid.innerHTML = portalFeedInnerHtml(visible);
      grid.classList.remove('ranking-refresh');
      void grid.offsetWidth;
      grid.classList.add('ranking-refresh');
      const upd = mainEl.querySelector('[data-testid="portal-ranking-updated"]');
      if (upd) upd.textContent = `${formatClock(salesState.updatedAt)} 갱신`;
      return;
    }
    const listEl = mainEl.querySelector('[data-testid="product-list"]');
    if (!listEl) return;
    const pool = mallProductPool(pid);
    const cats = ['전체', ...Array.from(new Set(pool.map((x) => x.category)))];
    const activeCat = cats.includes(state.category) ? state.category : '전체';
    let visible = pool.filter((x) => activeCat === '전체' || x.category === activeCat);
    if (pid === 'lightning') visible = lightningFilterProducts(visible);
    listEl.innerHTML = visible.length ? sortMallProducts(pid, visible).map((x) => mallCardHtml(pid, x)).join('') : `<div class="lc-empty" data-testid="lc-empty">${t('lightning.empty')}</div>`;
    listEl.classList.remove('ranking-refresh');
    void listEl.offsetWidth;
    listEl.classList.add('ranking-refresh');
    const upd = mainEl.querySelector('[data-testid="ranking-updated"]');
    if (upd) upd.textContent = `${formatClock(salesState.updatedAt)} 갱신`;
  }
  function fmtMMSS(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  function updateDealTimers() {
    if (Date.now() >= dealEndsAt) dealEndsAt = Date.now() + 5 * 60 * 1000;
    const txt = fmtMMSS(dealEndsAt - Date.now());
    document.querySelectorAll('.js-deal-timer').forEach((el) => { el.textContent = txt; });
  }

  /* ---------- 몰별 가상 리뷰 & 별점 (백화점 dept 제외) ---------- */
  const REVIEW_AUTHORS = ['김*연', '이**', '박*진', '최*호', '윤*서', 'w**n_92', 'j**n.k', 'm**o_life', '쇼핑**', 'u***8', '한*림', '오*비', '정*우', '강*민', 's***y_shop', '리뷰왕**', 'b**n_11', 'k**i_home'];
  const REVIEW_TEMPLATES = {
    '테크': [
      '{mall}에서 빠르게 받았어요. {feat} 기능이 기대 이상이고 {brand} 믿고 산 보람 있어요.',
      '가격 대비 만족도 최고입니다. 특히 {feat2} 쪽이 실사용에서 확실히 체감돼요.',
      '포장 꼼꼼하게 왔고 작동도 문제없어요. {feat} 설명 그대로입니다.',
      '디자인이 깔끔해서 책상 위에 두기 좋아요. 배송이 하루 늦은 것만 빼면 만족!',
      '재구매했어요. 이전에 쓴 다른 브랜드보다 {feat} 성능이 안정적입니다.',
      '선물용으로 샀는데 받는 분이 아주 좋아하셨어요. 초기 설정도 어렵지 않았습니다.',
      '가성비 따지다가 골랐는데 {feat2} 덕분에 쓸수록 만족스러워요.',
      '무게나 마감이 사진과 거의 같아요. 단점은 설명서가 조금 불친절한 정도?'
    ],
    '패션': [
      '핏이 정말 예쁘고 재질도 기대 이상이에요. {feat} 설명 그대로입니다.',
      '평소 입는 사이즈로 주문했는데 딱 맞아요. {brand} 옷은 역시 실패가 없네요.',
      '세탁 한 번 했는데 보풀 없이 깔끔해요. 오래 입을 수 있을 것 같습니다.',
      '색감이 화면이랑 비슷하고 촉감도 부드러워요. 데일리로 입기 좋아요.',
      '{mall} 배송이 빨라서 주말에 바로 입었어요. {feat2} 포인트도 마음에 듭니다.',
      '마감이 꼼꼼하고 선이 예뻐서 사진보다 실물이 낫다는 말이 맞네요.',
      '가격대가 있지만 그만큼 퀄리티가 좋습니다. 코디하기도 쉬워요.',
      '배송 포장도 깔끔했어요. 한 가지 아쉬운 건 배송이 하루 늦었다는 점뿐입니다.'
    ],
    '식품': [
      '맛있어요. {feat}라서 그런지 부담 없이 잘 먹고 있습니다.',
      '포장도 꼼꼼하고 유통기한도 넉넉해요. 재구매 의사 있어요.',
      '가족들이 다 좋아해서 금방 먹었습니다. 양도 많고 가성비 좋아요.',
      '아침 대용으로 먹기 딱 좋아요. {feat2} 덕분에 씹는 맛도 살아 있습니다.',
      '{mall}에서 사면 배송이 빨라서 편해요. 맛도 깔끔하고 달지 않습니다.',
      '한 번 먹어보고 반해서 두 번째 주문했어요. 포장도 개별 포장이라 위생적이에요.',
      '가격이 부담 없어서 자주 살 것 같아요. 다만 양이 조금 아쉽다는 분도 있을 듯.',
      '선물 세트로도 좋고 집에서 먹기에도 좋습니다. 아이도 잘 먹어요.'
    ],
    '리빙': [
      '조립은 조금 걸렸지만 완성하고 나니 만족스러워요. {feat} 좋습니다.',
      '방 크기에 딱 맞고 디자인도 깔끔해요. {brand} 제품은 마감이 좋네요.',
      '배송 받자마자 써봤는데 사진과 똑같아요. {feat2} 기능이 특히 편해요.',
      '집 분위기가 한층 깔끔해졌어요. 가격 생각하면 꽤 괜찮은 선택이었습니다.',
      '포장이 꼼꼼했고 파손 없이 잘 왔어요. 설명서도 따라 하기 쉽게 되어 있어요.',
      '쓸수록 만족스러워요. 무게감도 적당하고 마감도 튼튼합니다.',
      '가성비 좋은 제품 찾다가 샀는데 기대 이상이에요. 재구매나 선물도 고려 중입니다.',
      '배송은 하루 늦었지만 제품 상태는 아주 좋았어요. 크기 미리 재보고 사길 추천!'
    ],
    '가전': [
      '설치 기사님도 친절하셨고 작동음도 조용해요. {feat} 실사용 만족합니다.',
      '전기세 부담 적고 성능은 기대 이상이에요. {perf} 스펙 그대로입니다.',
      '배송부터 설치까지 빠르게 끝났습니다. {feat2} 기능이 특히 좋아요.',
      '며칠 써보니 확실히 편합니다. {brand} 제품은 AS도 믿음이 가네요.',
      '사이즈가 커서 걱정했는데 오히려 만족도가 더 높아요. 작동 소음도 적습니다.',
      '스펙을 꼼꼼히 비교하고 골랐는데 {feat} 성능이 확실히 체감됩니다.',
      '부모님 댁에 설치해 드렸는데 아주 만족해하세요. 설명도 쉬웠어요.',
      '가격대가 있지만 오래 쓸 거 생각하면 합리적입니다. 에너지 등급도 마음에 들어요.'
    ]
  };
  const reviewCache = new Map();
  function generateMallReviews(pid, product) {
    const key = `${pid}|${product.id}`;
    if (reviewCache.has(key)) return reviewCache.get(key);
    const rand = seeder(hashStr(`${pid}|${product.id}|reviews-v1`));
    const mall = PLATFORMS[pid];
    const count = 3 + Math.floor(rand() * 4);
    const cat = REVIEW_TEMPLATES[product.category] ? product.category : '리빙';
    const tpls = REVIEW_TEMPLATES[cat];
    const parts = String(product.tagline || '').split('·').map((s) => s.trim()).filter(Boolean);
    const tokens = {
      feat: parts[0] || product.category || '기본 기능',
      feat2: parts[1] || parts[0] || product.brand || '마감',
      brand: product.brand || '브랜드',
      mall: mall ? mall.name : '상상 쇼핑',
      perf: product.perf || parts[0] || '성능'
    };
    const list = [];
    const used = new Set();
    for (let i = 0; i < count; i++) {
      let idx = Math.floor(rand() * tpls.length);
      let guard = 0;
      while (used.has(idx) && guard < tpls.length) { idx = (idx + 1) % tpls.length; guard++; }
      used.add(idx);
      const roll = rand();
      const rating = roll < 0.70 ? 5 : roll < 0.93 ? 4 : 3;
      const author = REVIEW_AUTHORS[Math.floor(rand() * REVIEW_AUTHORS.length)];
      const month = rand() < 0.35 ? 11 : 12;
      const day = month === 11 ? 10 + Math.floor(rand() * 20) : 1 + Math.floor(rand() * 20);
      const date = `2026.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
      const text = tpls[idx]
        .replace(/\{feat2\}/g, tokens.feat2)
        .replace(/\{feat\}/g, tokens.feat)
        .replace(/\{brand\}/g, tokens.brand)
        .replace(/\{mall\}/g, tokens.mall)
        .replace(/\{perf\}/g, tokens.perf);
      const helpful = Math.floor(rand() * 120 * (rating === 5 ? 1 : 0.45));
      const photo = rand() < 0.34;
      list.push({ id: `${pid}-${product.id}-rv${i}`, author, date, rating, text, helpful, photo, verified: true });
    }
    reviewCache.set(key, list);
    return list;
  }
  function getMallReviewSummary(pid, product) {
    if (!product || pid === 'dept' || !REVIEW_MALLS.includes(pid)) return null;
    const rand = seeder(hashStr(`${pid}|${product.id}|summary-v1`));
    const virtual = generateMallReviews(pid, product);
    const baseAvg = Math.min(4.9, Math.max(3.9, (Number(product.rating) || 4.5) + (rand() * 0.24 - 0.12)));
    const avg0 = Math.round(baseAvg * 10) / 10;
    const scale = 0.32 + rand() * 0.68;
    const baseCount = Math.max(18, Math.round((Number(product.reviews) || 120) * scale));
    const mine = (state.userReviews && state.userReviews[`${pid}|${product.id}`]) || [];
    const extraCount = Math.max(0, Number(state.reviewExtra && state.reviewExtra[`${pid}|${product.id}`]) || 0);
    const totalMineSum = mine.reduce((s, r) => s + (Number(r.rating) || 5), 0);
    const effectiveBase = baseCount + extraCount;
    const totalCount = effectiveBase + mine.length;
    const avg = Math.round(((avg0 * effectiveBase + totalMineSum) / totalCount) * 10) / 10;
    let p5 = Math.max(46, Math.min(88, Math.round(50 + (avg0 - 4.0) * 48 + (rand() * 5 - 2.5))));
    let p4 = Math.max(6, Math.round((100 - p5) * 0.60));
    let p3 = Math.max(1, Math.round((100 - p5 - p4) * 0.62));
    let p2 = Math.max(0, Math.round((100 - p5 - p4 - p3) * 0.58));
    let p1 = Math.max(0, 100 - p5 - p4 - p3 - p2);
    if (mine.length) {
      const counts = [p1, p2, p3, p4, p5].map((pc) => Math.round(pc * effectiveBase / 100));
      mine.forEach((rv) => { const st = Math.max(1, Math.min(5, Number(rv.rating) || 5)); counts[st - 1] += 1; });
      const sum = counts.reduce((a, b) => a + b, 0) || 1;
      const pcts = counts.map((c) => Math.round(c / sum * 100));
      pcts[4] = Math.max(0, pcts[4] + (100 - pcts.reduce((a, b) => a + b, 0)));
      [p1, p2, p3, p4, p5] = pcts;
    }
    const mallName = PLATFORMS[pid] ? PLATFORMS[pid].name : '';
    return {
      pid, avg, count: totalCount, baseCount, extraCount,
      dist: [
        { star: 5, pct: p5 }, { star: 4, pct: p4 }, { star: 3, pct: p3 }, { star: 2, pct: p2 }, { star: 1, pct: p1 }
      ],
      reviews: [
        ...mine.map((r, i) => ({ ...r, id: r.id || `${pid}-${product.id}-mine${i}`, author: '나', mine: true, mallName, photo: !!r.photo, helpful: Number(r.helpful) || 0 })),
        ...virtual.map((r) => ({ ...r, mallName }))
      ],
      virtualReviews: virtual
    };
  }
  function mallRatingInfo(pid, product) {
    const rs = getMallReviewSummary(pid, product);
    return rs ? { avg: rs.avg, count: rs.count } : null;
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
  function reviewDailyDelta(pid, product, dateStr) {
    const r = seeder(hashStr(`${pid}|${product.id}|review-daily-v1|${dateStr}`));
    const info = getSalesInfo(pid, product.id);
    const pop = info ? Math.max(0.6, Math.min(2.4, info.salesCount / 9000)) : 1;
    let d = Math.floor(r() * r() * 5 * pop);
    if (r() < 0.10) d += 1 + Math.floor(r() * 3);
    return Math.max(0, Math.min(12, d));
  }
  function applyReviewDay(dateStr, simulated = false) {
    const addedByProduct = new Map();
    let totalAdded = 0;
    for (const pid of REVIEW_MALLS) {
      const pool = mallProductPool(pid);
      for (const product of pool) {
        const d = reviewDailyDelta(pid, product, dateStr);
        if (d <= 0) continue;
        const key = `${pid}|${product.id}`;
        state.reviewExtra[key] = (Number(state.reviewExtra[key]) || 0) + d;
        totalAdded += d;
        const cur = addedByProduct.get(product.id) || { productId: product.id, name: product.name, added: 0 };
        cur.added += d;
        addedByProduct.set(product.id, cur);
      }
    }
    const top = [...addedByProduct.values()]
      .sort((a, b) => b.added - a.added || (a.name < b.name ? -1 : 1))
      .slice(0, 3);
    const entry = {
      date: dateStr, totalAdded, top,
      productCount: addedByProduct.size, simulated: !!simulated, at: Date.now()
    };
    state.reviewLogs = [entry, ...(state.reviewLogs || [])]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 90);
    state.reviewDay = dateStr;
    return entry;
  }
  function advanceReviewDaysTo(todayStr) {
    if (!state.reviewDay) {
      applyReviewDay(todayStr, false);
      return 1;
    }
    let cursor = state.reviewDay;
    let addedDays = 0;
    while (cursor < todayStr && addedDays < 366) {
      cursor = dateStrAddDays(cursor, 1);
      applyReviewDay(cursor, false);
      addedDays++;
    }
    return addedDays;
  }
  function reviewStarsHtml(rating) {
    const r = Math.round(Number(rating) || 0);
    return `<span class="rv-stars" aria-label="${t('review.starN', { n: r })}">${[1, 2, 3, 4, 5].map((i) => `<span class="${i <= r ? 'on' : 'off'}">★</span>`).join('')}</span>`;
  }
  function reviewSectionHtml(product, offer) {
    const pid = offer.pid;
    const rs = getMallReviewSummary(pid, product);
    if (!rs) return '';
    const p = PLATFORMS[pid];
    const draft = Math.max(1, Math.min(5, Number(state.reviewDraftRating) || 5));
    const items = rs.reviews.map((r) => `<article class="review-item ${r.mine ? 'mine' : ''}" data-testid="review-item" data-rating="${r.rating}" data-mine="${r.mine ? 'true' : 'false'}">
        <div class="rv-head"><span class="rv-avatar" style="background:${r.mine ? '#ff3d71' : p.soft};color:${r.mine ? '#fff' : p.dark}">${r.mine ? t('detail.me').charAt(0) : r.author.charAt(0)}</span><span class="rv-author">${r.author}${r.mine ? ` <em data-testid="review-mine-badge">${t('review.myBadge')}</em>` : ''}</span><span class="rv-date">${r.date}</span></div>
        <div class="rv-sub"><span class="rv-badge" data-testid="review-mall-badge" style="background:${p.soft};color:${p.dark}">${t('review.mallBuy', { name: platformName(pid) })}</span>${reviewStarsHtml(r.rating)}${r.photo ? `<span class="rv-photo-badge" data-testid="review-photo-badge">${t('review.photo')}</span>` : ''}${r.verified ? `<span class="rv-verified">${t('review.verified')}</span>` : ''}</div>
        <p class="rv-text">${r.text}</p>
        <div class="rv-foot"><span data-testid="review-helpful">${t('review.helpful', { n: num(r.helpful) })}</span></div>
      </article>`).join('');
    return `<section class="review-section" data-testid="review-section" data-pid="${pid}" data-product-id="${product.id}">
      <div class="review-head"><h2>${t('review.title')}</h2><span class="review-mall-pill" data-testid="review-mall-pill" style="background:${p.soft};color:${p.dark}">${t('review.mallPill', { name: platformName(pid) })}</span><span class="review-count" data-testid="review-count">${t('detail.reviewTotal', { n: num(rs.count) })}</span></div>
      <div class="review-summary" data-testid="review-summary">
        <div class="review-avg" data-testid="review-avg"><strong>${rs.avg.toFixed(1)}</strong><span>★</span><small>${t('review.avgLabel')}</small></div>
        <div class="review-bars" data-testid="review-dist">${rs.dist.map((d) => `<div class="rb-row" data-testid="review-dist-row" data-star="${d.star}" data-pct="${d.pct}"><span class="rb-star">${t('review.starN', { n: d.star })}</span><div class="rb-track"><i style="width:${d.pct}%"></i></div><span class="rb-pct">${d.pct}%</span></div>`).join('')}</div>
      </div>
      <div class="review-list" data-testid="review-list">${items}</div>
      <div class="review-write" data-testid="review-form">
        <div class="rw-title">${t('review.writeTitle', { name: platformName(pid) })}</div>
        <div class="rw-stars" data-testid="review-star-picker" data-selected="${draft}">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="rw-star ${i <= draft ? 'active' : ''}" data-action="pick-review-star" data-star="${i}" data-testid="review-star" aria-label="${t('review.starN', { n: i })}">★</button>`).join('')}<span class="rw-star-label" data-testid="review-star-label">${t('review.starN', { n: draft })}</span></div>
        <div class="rw-input-row"><input type="text" class="rw-input" data-testid="review-input" maxlength="60" placeholder="${t('review.placeholder')}"><button type="button" class="rw-submit" data-action="submit-review" data-testid="review-submit">${t('review.submit')}</button></div>
        <small class="rw-note">${t('review.note', { name: platformName(pid) })}</small>
      </div>
    </section>`;
  }
  function renderReviewRoot() {
    const d = state.detail;
    const root = document.getElementById('review-root');
    if (!d || !root) return;
    const product = findProduct(d.productId);
    const offer = product ? getOffer(product, d.pid) : null;
    if (!product || !offer || offer.pid === 'dept') { root.innerHTML = ''; return; }
    root.innerHTML = reviewSectionHtml(product, offer);
  }
  function pickReviewStar(n) {
    const star = Math.max(1, Math.min(5, Number(n) || 5));
    state.reviewDraftRating = star;
    document.querySelectorAll('#review-root [data-testid="review-star"]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.star) <= star);
    });
    const picker = document.querySelector('#review-root [data-testid="review-star-picker"]');
    if (picker) picker.dataset.selected = String(star);
    const label = document.querySelector('#review-root [data-testid="review-star-label"]');
    if (label) label.textContent = `${star}점`;
  }
  function submitReview() {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    const offer = product ? getOffer(product, d.pid) : null;
    if (!product || !offer || offer.pid === 'dept') return;
    const input = document.querySelector('#review-root [data-testid="review-input"]');
    const text = input ? String(input.value || '').trim() : '';
    if (!text) { toast(t('review.emptyToast'), 'info'); return; }
    const rating = Math.max(1, Math.min(5, Number(state.reviewDraftRating) || 5));
    const key = `${offer.pid}|${product.id}`;
    if (!state.userReviews[key]) state.userReviews[key] = [];
    state.userReviews[key].unshift({ id: `ur-${Date.now()}`, rating, text: text.slice(0, 60), date: todayDotDate(), helpful: 0, mine: true });
    state.reviewDraftRating = 5;
    persist();
    renderReviewRoot();
    const rs = getMallReviewSummary(offer.pid, product);
    const scoreEl = document.querySelector('[data-testid="detail-rating-score"]');
    const countEl = document.querySelector('[data-testid="detail-rating-count"]');
    if (scoreEl && rs) scoreEl.textContent = `★ ${rs.avg.toFixed(1)}`;
    if (countEl && rs) countEl.textContent = t('detail.reviewCount', { n: num(rs.count) });
    toast(t('review.submitToast', { name: platformName(offer.pid) }), 'success');
  }

  /* ---------- 쇼핑몰별 독립 헤더·내비게이션 ---------- */
  function portalHeaderHtml(showGenerate = false) {
    /* v26: 잔액 필 — BALANCE 라벨·금액 텍스트 제거 · 상상페이 로고 아이콘 전용 버튼 · 잔액은 aria-label로 유지 */
    const walletAria = t('header.walletAria', { amount: won(state.balance) });
    return `
      <button type="button" class="brand" data-action="go-shop" aria-label="${t('app.homeAria')}">
        <span class="brand-mark">${brandMarkSvg()}</span>
        <span class="brand-text">
          <span class="brand-title">${t('app.name')}</span>
          <span class="brand-sub">${t('app.subtitle')}</span>
        </span>
      </button>
      <div class="header-right">
        ${showGenerate ? `<button type="button" class="header-generate-btn" data-action="generate" data-testid="generate-btn" aria-label="${t('header.generateAria')}" title="${t('header.generateAria')}">✨</button>` : ''}
        <button type="button" class="wallet-chip" data-action="go-wallet" data-testid="wallet-chip" aria-label="${walletAria}">
          ${payLogoSvg()}
        </button>
      </div>`;
  }
  function mallHeaderHtml(pid) {
    const p = PLATFORMS[pid];
    return `<div class="mall-header-inner" data-testid="mall-header" data-platform="${pid}">
      <button type="button" class="mall-portal-back" data-action="back-to-portal" data-testid="back-to-portal" aria-label="${t('header.backPortalAria')}">${t('header.backPortal')}</button>
      <span class="mall-header-brand" data-testid="mall-brand">
        <span class="mall-logo">${platformLogoSvg(pid, 28)}</span>
        <span class="mall-names">
          <strong class="mall-name" data-testid="mall-name">${p.emoji} ${platformName(pid)}</strong>
          <small class="mall-en">${p.en}</small>
        </span>
      </span>
      <button type="button" class="wallet-chip mall-wallet-chip" data-action="go-wallet" data-testid="mall-wallet-chip" aria-label="${t('header.walletAria', { amount: won(state.balance) })}">
        ${payLogoSvg()}
      </button>
    </div>`;
  }
  function mallNavHtml(pid) {
    const p = PLATFORMS[pid];
    const navs = {
      coupbang: ['🚀 로켓배송', '⚡ 로켓특가', '🏆 실시간 랭킹', '🎁 이벤트'],
      nava: ['🔎 검색', '🏪 스토어', '⭐ 리뷰', '🎁 이벤트'],
      '12st': ['⏰ 타임딜', '🔥 긴급특가', '🏆 랭킹', '🎁 이벤트'],
      otsinsa: ['LOOKBOOK', 'OUTER', 'KNIT', 'ONLY 단독'],
      alibana: ['✈️ 해외직구', '🔥 초특가', '🏆 랭킹', '🎁 이벤트'],
      lightning: ['⚡ 스펙랩', 'PC·노트북', 'TV·가전', '랭킹'],
      dept: ['패션 하우스', '고메 식품관', '테크·오디오', 'VIP 살롱']
    };
    const items = navs[pid] || [];
    const searchVal = state.search && state.search.pid === pid ? escHtml(state.search.query) : '';
    let search = '';
    if (pid === 'nava') {
      search = `<div class="nava-search mall-searchbar" data-testid="nava-search" data-search-pid="${pid}" role="search"><span class="ns-ico">🔎</span><input class="ns-input" type="text" value="${searchVal}" placeholder="${t('mall.searchPlaceholder.nava')}" aria-label="${t('mall.searchAria', { name: platformName(pid) })}"><button type="button" class="ns-btn" data-action="do-search" data-pid="${pid}" data-testid="mall-search-btn">${t('mall.searchBtn')}</button></div>`;
    } else if (pid === 'alibana') {
      search = `<div class="ali-searchbar mall-searchbar" data-testid="mall-search" data-search-pid="${pid}" role="search"><span>✈️</span><input type="text" value="${searchVal}" placeholder="${t('mall.searchPlaceholder.alibana')}" aria-label="${t('mall.searchAria', { name: platformName(pid) })}"><button type="button" class="ms-btn" data-action="do-search" data-pid="${pid}" data-testid="mall-search-btn">${t('mall.searchBtn')}</button></div>`;
    } else if (pid === 'lightning') {
      search = `<div class="tech-searchbar mall-searchbar" data-testid="mall-search" data-search-pid="${pid}" role="search"><span>⚡</span><input type="text" value="${searchVal}" placeholder="${t('mall.searchPlaceholder.lightning')}" aria-label="${t('mall.searchAria', { name: platformName(pid) })}"><button type="button" class="ms-btn" data-action="do-search" data-pid="${pid}" data-testid="mall-search-btn">${t('mall.searchBtn')}</button></div>`;
    } else if (pid === 'coupbang') {
      search = `<div class="rocket-searchbar mall-searchbar" data-testid="mall-search" data-search-pid="${pid}" role="search"><span>🚀</span><input type="text" value="${searchVal}" placeholder="${t('mall.searchPlaceholder.coupbang')}" aria-label="${t('mall.searchAria', { name: platformName(pid) })}"><button type="button" class="ms-btn" data-action="do-search" data-pid="${pid}" data-testid="mall-search-btn">${t('mall.searchBtn')}</button></div>`;
    }
    return `<nav class="mall-nav mall-nav-${pid}" data-testid="mall-nav" data-platform="${pid}" aria-label="${t('mall.navAria', { name: platformName(pid) })}">
      ${search}
      <div class="mall-nav-items">${items.map((x, i) => `<span class="mall-nav-item ${i === 0 ? 'active' : ''}">${x}</span>`).join('')}</div>
    </nav>`;
  }
  function rankingBarHtml(pid) {
    const updated = salesState.updatedAt ? formatClock(salesState.updatedAt) : formatClock(Date.now());
    return `<div class="ranking-bar" data-testid="ranking-bar" data-platform="${pid}">
      <span class="rb-live" data-testid="live-ranking-indicator"><i class="rb-pulse"></i>🔥 실시간 판매 랭킹 반영 중</span>
      <span class="rb-updated" data-testid="ranking-updated">${updated} 갱신</span>
      <button type="button" class="rb-refresh" data-action="refresh-ranking" data-testid="refresh-ranking-btn">↻ 지금 갱신</button>
    </div>`;
  }
  /* ---------- icons ---------- */
  /* v26: 상상페이/지갑 로고 배지 — 브랜드 그라디언트 배지 + 지갑 클래스프·코인 */
  function payLogoSvg() {
    return `<svg class="pay-logo" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <defs><linearGradient id="spPayLogoG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ff3d71"/><stop offset="1" stop-color="#ff9a3d"/>
      </linearGradient></defs>
      <rect x="0.5" y="0.5" width="23" height="23" rx="7" fill="url(#spPayLogoG)"/>
      <rect x="4.4" y="7.4" width="15.2" height="9.4" rx="2.4" fill="#fff"/>
      <rect x="13.4" y="10.1" width="6.2" height="4" rx="2" fill="#ff4a6c"/>
      <circle cx="16.3" cy="12.1" r="1.05" fill="#fff"/>
    </svg>`;
  }
  function brandMarkSvg() {
    return `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <defs><linearGradient id="bmG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ff3d71"/><stop offset="1" stop-color="#ff9f43"/>
      </linearGradient></defs>
      <rect width="34" height="34" rx="11" fill="url(#bmG)"/>
      <path d="M10.5 14.2h13l-1.25 11.4a2 2 0 0 1-2 1.8h-6.5a2 2 0 0 1-2-1.8L10.5 14.2z" fill="#fff"/>
      <path d="M13.2 14.2v-2.7a3.8 3.8 0 0 1 7.6 0v2.7" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round"/>
      <path d="M25.4 5.4l.85 2.25 2.25.85-2.25.85-.85 2.25-.85-2.25-2.25-.85 2.25-.85z" fill="#fff"/>
    </svg>`;
  }
  const NAV_ICONS = {
    shop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 11a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`,
    wallet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.8" r="1.2" fill="currentColor" stroke="none"/><path d="M6.5 6V5a2 2 0 0 1 2-2h8"/></svg>`,
    orders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5L12 4l8 4.5v8L12 21l-8-4.5v-8z"/><path d="M4 8.5L12 13l8-4.5"/><path d="M12 13v8"/></svg>`,
    cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.1 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 8H6.3"/><circle cx="10" cy="19.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="17.5" cy="19.5" r="1.3" fill="currentColor" stroke="none"/></svg>`,
    dept: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 4l9 5.5"/><path d="M5 10v8M9.7 10v8M14.3 10v8M19 10v8"/><path d="M3 20h18"/></svg>`,
    /* v24: 설정 톱니바퀴 */
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.64 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>`
  };

  /* ---------- layer utilities ---------- */
  function initLayers() {
    overlayRoot.innerHTML = `
      <div id="detail-layer" class="layer detail-layer"></div>
      <div id="pay-layer" class="layer pay-layer"></div>
      <div id="addr-layer" class="layer addr-layer"></div>
      <div id="daum-layer" class="layer daum-layer"></div>
      <div id="track-layer" class="layer track-layer"></div>
      <div id="ad-layer" class="layer ad-layer"></div>
      <div id="reward-layer" class="layer reward-layer"></div>
      <div id="interstitial-layer" class="layer interstitial-layer"></div>
      <div id="reviewlog-layer" class="layer reviewlog-layer"></div>`;
  }

  function showLayer(id, html) {
    const el = document.getElementById(id);
    if (!el) return;
    const wasActive = el.classList.contains('active');
    el.innerHTML = html;
    if (!wasActive) {
      void el.offsetWidth;
      el.classList.add('active');
    }
  }

  function hideLayer(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('active');
    setTimeout(() => {
      if (el && !el.classList.contains('active')) el.innerHTML = '';
    }, 380);
  }

  /* ---------- toast & confetti ---------- */
  function toast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = msg;
    toastRoot.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 280);
    }, 2650);
  }

  function burstConfetti(count = 24) {
    const colors = ['#ff3d71', '#ffb020', '#22c55e', '#3b82f6', '#a855f7', '#f97316'];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i');
      piece.className = 'confetti';
      piece.style.left = `${42 + Math.random() * 16}%`;
      piece.style.top = `${38 + Math.random() * 10}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--dx', `${(Math.random() - 0.5) * 300}px`);
      piece.style.setProperty('--dy', `${-50 - Math.random() * 170}px`);
      piece.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
      piece.style.animationDelay = `${Math.random() * 0.07}s`;
      app.appendChild(piece);
      setTimeout(() => piece.remove(), 1150);
    }
  }

  /* ============================================================
     v24: THEME (light / dark / system) · LANGUAGE CHANGE
     ============================================================ */
  const THEME_MODES = ['light', 'dark', 'system'];
  let themeMediaQuery = null;
  function resolveTheme(mode) {
    if (mode === 'system') {
      const mq = themeMediaQuery || (window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null);
      return mq && mq.matches ? 'dark' : 'light';
    }
    return mode === 'dark' ? 'dark' : 'light';
  }
  function applyTheme(mode, opts = {}) {
    const next = THEME_MODES.includes(mode) ? mode : 'light';
    if (opts.saveState !== false) state.theme = next;
    const resolved = resolveTheme(next);
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-theme-mode', next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0b0d12' : '#ff3d71');
    return resolved;
  }
  function initThemeWatcher() {
    if (!window.matchMedia) return;
    themeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => { if (state.theme === 'system') applyTheme('system', { saveState: false }); };
    if (themeMediaQuery.addEventListener) themeMediaQuery.addEventListener('change', onChange);
    else if (themeMediaQuery.addListener) themeMediaQuery.addListener(onChange);
  }
  function handleLanguageChange() {
    if (!app || !mainEl) return;
    renderHeader();
    renderNav();
    renderMain();
    renderBottomAd();
    if (state.detail) renderDetail();
    if (state.pay) renderPay();
    if (state.cartPay) renderCartPay();
    if (state.vipPay) renderVipPay();
    if (state.addressModal) renderAddressModal();
    if (app) app.setAttribute('data-lang', curLang());
    mainEl.scrollTop = 0;
  }

  /* ============================================================
     HEADER / NAV / MAIN
     ============================================================ */
  function renderHeader() {
    const onShop = state.tab === 'shop';
    const pid = onShop ? state.activePlatform : 'all';
    if (pid !== 'all' && PLATFORMS[pid]) {
      headerEl.classList.add('mall-header');
      headerEl.setAttribute('data-mall', pid);
      headerEl.innerHTML = mallHeaderHtml(pid);
    } else {
      headerEl.classList.remove('mall-header');
      headerEl.removeAttribute('data-mall');
      headerEl.innerHTML = portalHeaderHtml(state.tab === 'shop');
    }
  }

  function renderNav() {
    const onDept = state.tab === 'shop' && state.activePlatform === 'dept';
    /* v26: 지갑 탭을 오른쪽에서 두 번째(설정 바로 왼쪽)로 이동 — 쇼핑·백화점·장바구니·주문내역·월급·지갑·설정 */
    const items = [
      { tab: 'shop', label: t('nav.shop'), icon: NAV_ICONS.shop, active: state.tab === 'shop' && !onDept },
      { tab: 'dept', label: t('nav.dept').replace(/^🏛️\s*/, ''), icon: NAV_ICONS.dept, navLabel: t('nav.dept'), active: onDept },
      { tab: 'cart', label: t('nav.cart').replace(/^🛒\s*/, ''), icon: NAV_ICONS.cart, navLabel: t('nav.cart'), badge: cartCount(), active: state.tab === 'cart' },
      { tab: 'orders', label: t('nav.orders'), icon: NAV_ICONS.orders, badge: state.orders.length, active: state.tab === 'orders' },
      { tab: 'wallet', label: t('nav.wallet'), icon: NAV_ICONS.wallet, active: state.tab === 'wallet' },
      { tab: 'settings', label: t('nav.settings'), icon: NAV_ICONS.settings, active: state.tab === 'settings' }
    ];
    navEl.innerHTML = items.map((it) => `
      <button class="nav-item ${it.active ? 'active' : ''}" data-action="switch-tab" data-tab="${it.tab}" data-testid="nav-${it.tab}">
        <span class="nav-icon">${it.icon}${it.badge ? `<em class="nav-badge" data-testid="nav-${it.tab}-badge">${it.badge}</em>` : ''}</span>
        <span class="nav-label">${it.navLabel || it.label}</span>
      </button>`).join('');
  }

  function renderMain() {
    const inShop = state.tab === 'shop';
    const activePid = inShop ? state.activePlatform : 'all';
    if (app) {
      app.classList.toggle('boutique-mode', inShop && state.activePlatform === 'dept');
      app.classList.toggle('platform-mode', inShop && state.activePlatform !== 'all');
      app.setAttribute('data-platform', activePid);
    }
    if (app) app.setAttribute('data-lang', curLang());
    if (state.tab === 'shop') renderShop();
    else if (state.tab === 'cart') renderCart();
    else if (state.tab === 'wallet') renderWallet();
    else if (state.tab === 'settings') renderSettings();
    else renderOrders();
  }

  function refreshMainKeepScroll() {
    const top = mainEl.scrollTop;
    renderMain();
    mainEl.scrollTop = top;
  }

  function switchTab(tab) {
    if (tab === 'dept') {
      state.tab = 'shop';
      state.activePlatform = 'dept';
      state.platformTab = 'home';
      state.luxuryHouse = null;
      state.category = '전체';
      state.search = null;
    } else if (tab === 'shop') {
      state.tab = 'shop';
      state.activePlatform = 'all';
      state.platformTab = 'home';
      state.luxuryHouse = null;
      state.category = '전체';
      state.search = null;
    } else {
      state.tab = tab;
    }
    if (state.tab === 'wallet') {
      /* v30: 지갑 진입 시 빠진 날만큼 결근 감점 적용(이미 적용한 날은 다시 차감하지 않음) */
      const notice = applyCareerAbsence();
      if (notice) toast(t('career.absenceToast', { days: notice.missedDays, deducted: notice.deducted }, `⚠️ 결근 ${notice.missedDays}일 · 출석 점수 ${notice.deducted}점 감점 (연속 출근 초기화)`), 'info');
    }
    renderHeader();
    renderMain();
    renderNav();
    mainEl.scrollTop = 0;
  }

  function renderApp() {
    renderHeader();
    renderNav();
    renderMain();
  }

  /* ============================================================
     SHOP TAB
     ============================================================ */
  function platformStripHtml() {
    const ap = state.activePlatform;
    return `<div class="platform-strip" data-testid="platform-strip">
      <button class="platform-chip ${ap === 'all' ? 'active' : ''}" data-action="select-platform" data-pid="all" data-testid="platform-chip-all">
        <span class="all-star">✦</span>${t('platform.all')}
      </button>
      ${PLATFORM_ORDER.map((id) => {
        const p = PLATFORMS[id];
        return `<button class="platform-chip ${ap === id ? 'active' : ''}" data-action="select-platform" data-pid="${id}" data-testid="platform-chip" style="--pc:${p.color};--pcs:${p.soft};--pcd:${p.dark}">
          ${platformLogoSvg(id, 18)}<span>${platformName(id)}</span>
        </button>`;
      }).join('')}
      <button class="platform-chip dept-chip ${ap === 'dept' ? 'active' : ''}" data-action="select-platform" data-pid="dept" data-testid="platform-chip-dept" style="--pc:#c8a253;--pcs:#1c1c1f;--pcd:#f3e4b3">
        ${platformLogoSvg('dept', 18)}<span>${t('platform.deptChip')}</span>
      </button>
      <button class="platform-chip lightning-chip ${ap === 'lightning' ? 'active' : ''}" data-action="select-platform" data-pid="lightning" data-testid="platform-chip-lightning" style="--pc:#2563eb;--pcs:#eff6ff;--pcd:#1d4ed8">
        ${platformLogoSvg('lightning', 18)}<span>${t('platform.lightningChip')}</span>
      </button>
    </div>`;
  }

  /* ---------- 플랫폼 전용 헤더 배너 · 내부 탭 · 월간 이벤트 페이지 ---------- */
  function platformBannerHtml(pid) {
    const p = PLATFORMS[pid];
    const extras = {
      coupbang: ['🌅 내일 아침 가상배송', '🆓 전 상품 무료배송', '🔁 간편 반품'],
      nava: ['🔎 검색이 편한 장터', '🏷 스토어 특가', '⭐ 리뷰 실시간'],
      '12st': ['⏰ 오늘의 타임딜', '🔥 매시간 특가', '⚡ 한정 수량'],
      otsinsa: ['🖤 패션 셀렉트샵', '🧥 오늘의 룩', '👗 핏 추천'],
      alibana: ['🌍 글로벌 직구', '✈️ 해외 직배송', '💱 앰버 골드 특가'],
      dept: ['👑 VIP 살롱', '🎁 전용 기프트 포장', '🚙 화이트글러브 배송'],
      lightning: ['⚡ 번개 직배송', '🔋 에너지 1등급', '🛠 AS 3년', '📊 성능 배지']
    };
    const chips = (extras[pid] || []).map((x) => `<span class="pb-chip">${x}</span>`).join('');
    return `<header class="platform-banner pb-${pid}" data-testid="platform-banner" data-platform="${pid}">
      <div class="pb-glow"></div>
      <div class="pb-top">
        <span class="pb-logo">${platformLogoSvg(pid, 42)}</span>
        <div class="pb-title-wrap">
          <span class="pb-eyebrow">${p.en.toUpperCase()}</span>
          <h1 class="pb-title">${p.emoji} ${p.name}</h1>
          <p class="pb-sub">${p.bannerTitle} · ${p.tagline}</p>
        </div>
        ${pid === 'lightning' ? '<span class="pb-bolt" aria-hidden="true">⚡</span>' : `<span class="pb-emoji" aria-hidden="true">${p.emoji}</span>`}
      </div>
      <div class="pb-chips">${chips}</div>
    </header>`;
  }

  function platformTabsHtml(pid) {
    const coupons = platformCouponsFor(pid);
    const unclaimed = coupons.filter((c) => !isCouponClaimed(c.id)).length;
    return `<nav class="platform-tabs" data-testid="platform-tabs" aria-label="플랫폼 내부 메뉴">
      <button class="platform-tab ${state.platformTab !== 'event' ? 'active' : ''}" data-action="platform-tab" data-ptab="home" data-testid="platform-tab-home">홈/상품</button>
      <button class="platform-tab ${state.platformTab === 'event' ? 'active' : ''}" data-action="platform-tab" data-ptab="event" data-testid="platform-tab-event">🎁 이벤트/쿠폰${unclaimed ? `<em class="pt-badge">${unclaimed}</em>` : ''}</button>
    </nav>`;
  }

  function renderEventPageHtml(pid) {
    const p = PLATFORMS[pid];
    const month = state.eventMonth;
    const theme = getMonthTheme(month);
    const big = !!theme.bigSale;
    const coupons = platformCouponsFor(pid);
    const claimedCount = coupons.filter((c) => isCouponClaimed(c.id)).length;
    const slotLabel = { base: '기본 슬롯', stack: '중복 슬롯', card: '카드 슬롯' };
    const quickChips = EVENT_QUICK_MONTHS.map((q) => `<button class="event-month-chip ${q.month === month ? 'active' : ''}" data-action="select-event-month" data-month="${q.month}" data-testid="event-month-chip" data-month-val="${q.month}">${q.label}</button>`).join('');
    const monthOptions = Object.values(MONTH_THEMES).map((t) => `<option value="${t.month}" ${t.month === month ? 'selected' : ''}>${t.month}월 ${t.name}${t.bigSale ? ' 🔥' : ''}</option>`).join('');
    const couponCards = coupons.length ? coupons.map((c) => {
      const claimed = isCouponClaimed(c.id);
      return `<article class="event-coupon-card ${claimed ? 'claimed' : ''} ${big ? 'is-big' : ''}" data-testid="event-coupon-card" data-coupon-id="${c.id}" data-coupon-kind="${c.kind}" data-coupon-slot="${c.slot}" data-coupon-value="${c.value}" data-coupon-max="${c.maxDiscount != null ? c.maxDiscount : ''}" data-coupon-min="${c.minOrder || 0}" data-coupon-brand="${c.brand || ''}" data-coupon-category="${c.category || ''}">
        <div class="ec-value">${c.type === 'percent' ? `${c.value}<small>%</small>` : `${num(c.value)}<small>원</small>`}</div>
        <div class="ec-info">
          <strong>${c.label}</strong>
          <span>${couponRuleText(c)}</span>
          <div class="ec-tags"><em class="ec-tag">${c.tag}</em><em class="ec-tag soft">${slotLabel[c.slot] || c.slot}</em><em class="ec-tag soft">${theme.name}</em></div>
        </div>
        <button class="ec-claim-btn ${claimed ? 'claimed' : ''}" data-action="claim-coupon" data-cid="${c.id}" data-testid="coupon-claim-btn" ${claimed ? 'disabled' : ''}>${claimed ? '발급 완료 ✓' : '받기'}</button>
      </article>`;
    }).join('') : `<div class="event-no-coupon" data-testid="event-no-coupon">🏛️ 메종 상상 백화점은 쿠폰 대신 <b>VIP 등급 우대</b>로 혜택을 드려요. ${month}월 ${theme.name} 시즌 VIP 이벤트가 진행 중입니다.</div>`;
    const bigBanner = big
      ? '🔥 빅세일 시즌! 쿠폰 할인율 5~15% · 최대 할인 한도 상향 · 정액 쿠폰 상향'
      : '평소 이벤트 진행 중 · 쿠폰 할인율 5~12% · 정률 쿠폰 최대 한도 적용';
    const fromCartBar = state.eventFromCart && coupons.length
      ? `<div class="event-from-cart-bar" data-testid="event-from-cart-bar">
          <button type="button" class="event-back-to-cart-btn" data-action="back-to-cart" data-pid="${pid}" data-testid="event-back-to-cart-btn">🛒 장바구니로 돌아가기 · 발급 현황 즉시 반영</button>
          <span data-testid="event-from-cart-info">${cartCount(pid)}개 상품 담김 · 쿠폰 ${claimedCount}/${coupons.length} 발급됨</span>
        </div>` : '';
    return `<section class="event-page event-p-${pid} ${big ? 'big-sale' : 'normal-sale'}" data-testid="event-page" data-month="${month}" data-theme="${theme.name}" data-bigsale="${big}">
      ${fromCartBar}
      <header class="event-hero" data-testid="event-hero">
        <div class="event-eyebrow">${p.en.toUpperCase()} · ${month}월 MONTHLY EVENT</div>
        <div class="event-hero-row">
          <div>
            <h1 class="event-theme-name" data-testid="event-theme-name">${theme.emoji} ${theme.name}</h1>
            <p class="event-theme-sub" data-testid="event-theme-sub">${theme.subtitle}</p>
          </div>
          <span class="event-month-badge" data-testid="event-month-badge">${month}월</span>
        </div>
        <div class="event-bigsale-banner" data-testid="event-bigsale-banner" data-bigsale="${big}">${bigBanner}</div>
      </header>
      <div class="event-month-picker" data-testid="event-month-picker">
        <div class="emp-label">체험용 월 선택기 <small>클릭 한 번으로 빅세일 쿠폰 상승을 체감해 보세요</small></div>
        <div class="event-quick-chips">${quickChips}</div>
        <select class="event-month-select" data-action="change-event-month" data-testid="event-month-select" aria-label="이벤트 월 선택">${monthOptions}</select>
      </div>
      <div class="event-coupon-head"><h2>🎁 ${month}월 ${p.name} 이벤트 쿠폰</h2><span data-testid="event-claim-count">${claimedCount}/${coupons.length} 발급</span></div>
      <div class="event-coupon-list" data-testid="event-coupon-list">${couponCards}</div>
      ${coupons.length ? `<button class="event-claim-all-btn" data-action="claim-all-coupons" data-pid="${pid}" data-testid="coupon-claim-all-btn" ${claimedCount === coupons.length ? 'disabled' : ''}>${claimedCount === coupons.length ? '모든 쿠폰 발급 완료 ✓' : '🎁 이 달의 쿠폰 전체 받기'}</button>` : ''}
      <p class="event-note">쿠폰은 이 이벤트 페이지에서 발급되며, 상품 상세·장바구니에서 직접 골라 조합합니다(기본 1장 + 중복 1장 + 카드 1장).<br>모든 정률 쿠폰에는 최소 주문금액과 최대 할인 한도가 적용됩니다.</p>
    </section>`;
  }

  function scrollPlatformStripToActive() {
    requestAnimationFrame(() => {
      const strip = mainEl.querySelector('.platform-strip');
      if (!strip) return;
      const active = strip.querySelector('.platform-chip.active');
      if (active) strip.scrollLeft = Math.max(0, active.offsetLeft - 110);
    });
  }

  /* ---------- v7: 쇼핑몰별 완전히 다른 상품란 UI & 독립 홈 ---------- */
  function mallHomeTitle(pid) {
    const map = {
      coupbang: '🚀 쿠빵 실시간 랭킹',
      nava: '🏪 초록장터 스토어 상품',
      '12st': '⏰ 12번지 긴급 타임딜 랭킹',
      otsinsa: '🖤 옷신사 룩북 컬렉션',
      alibana: '✈️ 알리바나 해외직구 타일',
      lightning: '⚡ 번개전자 스펙 비교'
    };
    return map[pid] || `${PLATFORMS[pid].name} 전용 홈`;
  }
  function mallHomeSub(pid) {
    const map = {
      coupbang: '판매량순 로켓 랭킹이 실시간으로 바뀌어요',
      nava: '스토어별 인기 상품을 판매량순으로 보여드려요',
      '12st': '남은 시간 안에 담아야 하는 긴급 특가 랭킹',
      otsinsa: '에디토리얼 룩북으로 보는 옷신사 컬렉션',
      alibana: '해외직구 초특가 타일 · 누적 판매량 실시간 반영',
      lightning: '스펙과 성능 점수로 비교하는 번개전자 랭킹'
    };
    return map[pid] || PLATFORMS[pid].tagline;
  }
  function mallSpecialStripHtml(pid, visible) {
    if (pid === 'coupbang') {
      const deals = [...visible].sort((a, b) => {
        const qa = offerQuote(a, getOffer(a, 'coupbang'));
        const qb = offerQuote(b, getOffer(b, 'coupbang'));
        const ra = qa.msrp ? 1 - qa.salePrice / qa.msrp : 0;
        const rb = qb.msrp ? 1 - qb.salePrice / qb.msrp : 0;
        return rb - ra;
      }).slice(0, 5);
      return `<div class="rocket-deal-strip" data-testid="rocket-deal-strip">
        <span class="rocket-deal-chip deal-head">🚀 로켓 특가</span>
        ${deals.map((d) => {
          const o = getOffer(d, 'coupbang');
          const qd = o ? offerQuote(d, o) : null;
          const rt = qd ? qd.rate : 0;
          return `<button type="button" class="rocket-deal-chip" data-action="open-product" data-id="${d.id}" data-ctx-pid="coupbang">${d.name.split(' ').slice(-1)[0]} <small>${rt}%</small></button>`;
        }).join('')}
      </div>`;
    }
    if (pid === '12st') {
      return `<div class="timedeal-bar" data-testid="timedeal-bar">
        <div class="time-deal-row" data-testid="time-deal-row"><span class="td-chip">⏰ 오늘의 특가 타임딜</span><span class="td-note">매시간 새로운 딜이 열려요</span></div>
        <span class="td-caption">종료까지</span><span class="deal-timer js-deal-timer" data-testid="deal-timer">--:--</span>
      </div>`;
    }
    if (pid === 'otsinsa') {
      return `<div class="lookbook-masthead" data-testid="lookbook-masthead"><span>OTSINSA</span><b>WINTER 26 LOOKBOOK</b><small>ONLY 단독 · 에디토리얼 셀렉션</small></div>`;
    }
    if (pid === 'alibana') {
      return `<div class="ali-promo-strip" data-testid="ali-promo-strip"><span>✈️ 해외직구</span><b>초특가 타일</b><small>3열 콤팩트 타일 · 1.4만+개 판매</small></div>`;
    }
    if (pid === 'nava') {
      return `<div class="nava-tag-strip" data-testid="nava-tag-strip"><span>🏪 스토어형 2열 카드</span><span>N+ 가상포인트 적립</span><span>⭐ 리뷰 수 강조</span></div>`;
    }
    if (pid === 'lightning') {
      return `<div class="tech-strip" data-testid="tech-strip"><span>⚡ 번개전자 단독</span><span>📊 성능 점수 바</span><span>🔋 에너지 1등급 배지</span><span>🛠 AS 3년</span></div>`;
    }
    return '';
  }

  /* v18: 목록 카드는 사진 중심 미니멀 카드 — 평점·리뷰·판매량·순위·카테고리·신상/인기 배지 없이
     브랜드·상품명 / 희미한 회색 취소선 원가 / 할인% 가격만 표시한다. 뺀 정보는 상품 상세에서 모두 유지.
     v19: 모든 플랫폼·백화점 카드에서 썸네일/상품란 태그를 전부 제거.
     v20: 취소선 원가는 판매가 바로 윗줄·왼쪽 정렬 단독 라인(.card-price-stack)으로 올리고,
     앞뒤 공백·패딩·~(가격 범위)와 겹침 없이 가격 텍스트에만 가로줄이 그어지도록 trim()한다. */
  function cardOrigHtml(msrp, displayPrice) {
    if (!(displayPrice < msrp)) return '';
    return `<s class="card-orig" data-testid="card-msrp">${won(msrp).trim()}</s>`;
  }

  function coupbangCardHtml(p, card) {
    const { displayPrice, rate, anchorP } = card;
    const ri = card.ri;
    const rt = card.rating;
    return `<article class="product-card rocket-card" data-action="open-product" data-id="${p.id}" data-ctx-pid="coupbang" data-testid="product-card" data-rank="${ri.rank}" data-sales="${ri.salesCount}" data-reviews="${rt ? rt.count : 0}" ${cardQuoteAttrs(card)} data-layout="rocket-line">
      <div class="rocket-thumb">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="rocket-body">
        <div class="card-brand"><i style="background:${anchorP.color}"></i>${p.brand}</div>
        <h3 class="card-title">${p.name}</h3>
        <div class="card-price-stack">${cardOrigHtml(p.msrp, displayPrice)}<div class="rocket-price-row"><span class="rate">${rate}%</span><span class="price">${won(displayPrice)}</span><button type="button" class="rocket-add" data-action="add-cart" data-id="${p.id}" data-pid="coupbang" data-testid="card-add-cart-btn">${t('card.addNow')}</button></div></div>
      </div>
    </article>`;
  }

  function navaCardHtml(p, card) {
    const { displayPrice, rate } = card;
    const ri = card.ri;
    const rt = card.rating;
    return `<article class="product-card store-card" data-action="open-product" data-id="${p.id}" data-ctx-pid="nava" data-testid="product-card" data-rank="${ri.rank}" data-sales="${ri.salesCount}" data-reviews="${rt ? rt.count : 0}" ${cardQuoteAttrs(card)} data-layout="store-card">
      <div class="store-media card-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="card-body">
        <div class="store-name" data-testid="store-name"><i></i>${p.brand}</div>
        <h3 class="card-title">${p.name}</h3>
        <div class="card-price-stack">${cardOrigHtml(p.msrp, displayPrice)}<div class="card-price-row"><span class="rate">${rate}%</span><span class="price">${won(displayPrice)}</span></div></div>
      </div>
    </article>`;
  }

  function timedealCardHtml(p, card) {
    const { displayPrice, rate, anchorP } = card;
    const ri = card.ri;
    const rt = card.rating;
    return `<article class="product-card timedeal-card" data-action="open-product" data-id="${p.id}" data-ctx-pid="12st" data-testid="product-card" data-rank="${ri.rank}" data-sales="${ri.salesCount}" data-reviews="${rt ? rt.count : 0}" ${cardQuoteAttrs(card)} data-layout="timedeal-card">
      <div class="card-media timedeal-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="card-body">
        <div class="card-brand"><i style="background:${anchorP.color}"></i>${p.brand}</div>
        <h3 class="card-title">${p.name}</h3>
        <div class="card-price-stack">${cardOrigHtml(p.msrp, displayPrice)}<div class="card-price-row"><span class="rate">${rate}%</span><span class="price">${won(displayPrice)}</span></div></div>
      </div>
    </article>`;
  }

  function lookbookCardHtml(p, card) {
    const { displayPrice, rate, anchorP, ri } = card;
    const rt = card.rating;
    return `<article class="product-card lookbook-card" data-action="open-product" data-id="${p.id}" data-ctx-pid="otsinsa" data-testid="product-card" data-rank="${ri.rank}" data-sales="${ri.salesCount}" data-reviews="${rt ? rt.count : 0}" ${cardQuoteAttrs(card)} data-layout="lookbook-card">
      <div class="lookbook-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="lookbook-body">
        <div class="lookbook-brand"><b>OTSINSA</b><span class="lookbook-pbrand" style="color:${anchorP.color}">${p.brand}</span></div>
        <h3 class="card-title">${p.name}</h3>
        <div class="card-price-stack">${cardOrigHtml(p.msrp, displayPrice)}<div class="lookbook-price-row"><span class="rate">${rate}%</span><span class="price">${won(displayPrice)}</span></div></div>
      </div>
    </article>`;
  }

  function alibanaCardHtml(p, card) {
    const { displayPrice, rate, ri } = card;
    const rt = card.rating;
    return `<article class="product-card ali-tile" data-action="open-product" data-id="${p.id}" data-ctx-pid="alibana" data-testid="product-card" data-rank="${ri.rank}" data-sales="${ri.salesCount}" data-reviews="${rt ? rt.count : 0}" ${cardQuoteAttrs(card)} data-layout="ali-tile">
      <div class="ali-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="ali-body">
        <div class="ali-brand">${p.brand}</div>
        <h3 class="card-title">${p.name}</h3>
        <div class="card-price-stack">${cardOrigHtml(p.msrp, displayPrice)}<div class="ali-price-row"><span class="rate">${rate}%</span><span class="price">${won(displayPrice)}</span></div></div>
      </div>
    </article>`;
  }

  /* ============================================================
     v27: 번개전자 — 삼성닷컴 모바일 상품 목록 스타일(번개전자 몰 전용)
     · 상단 카테고리 탭 바 · 필터/정렬 바 · 2열 둥근 테두리 카드 그리드
     · 카드: 라벨 → 사진 갤러리(도트/스와이프·색상) → 상품명 → 모델코드 → 별점·리뷰 수 →
       색상명·스와치 → 최대 혜택가(할인%·안내 토글) → 포인트/월 납입 혜택 → 구매하기 버튼
     · 모든 가격은 offerQuote() 단일 공급원(q.maxPrice·q.rate·q.maxDiscount)과 1원 단위 일치
     ============================================================ */
  const LC_BADGE_KEYS = { '베스트': 'lightning.badgeBest', '인기': 'lightning.badgePopular', '신상': 'lightning.badgeNew', '단독특가': 'lightning.badgeExclusive' };
  const LC_PRICE_FILTERS = {
    under50: (v) => v <= 500000,
    '50to100': (v) => v > 500000 && v <= 1000000,
    '100to200': (v) => v > 1000000 && v <= 2000000,
    over200: (v) => v > 2000000
  };
  function lightningFilterOf() {
    if (!lcUI.filter) lcUI.filter = { price: 'all', kind: 'all' };
    return lcUI.filter;
  }
  function lightningFilterActiveCount() {
    const f = lightningFilterOf();
    return (f.price && f.price !== 'all' ? 1 : 0) + (f.kind && f.kind !== 'all' ? 1 : 0);
  }
  function lightningResetFilter(closePanel = true) {
    lcUI.filter = { price: 'all', kind: 'all' };
    if (closePanel) lcUI.filterOpen = false;
  }
  function lightningFilterProducts(list) {
    const f = lightningFilterOf();
    return list.filter((p) => {
      if (f.price && f.price !== 'all') {
        const fn = LC_PRICE_FILTERS[f.price];
        const offer = getOffer(p, 'lightning') || defaultOffer(p);
        const q = offer ? offerQuote(p, offer) : null;
        if (fn && q && !fn(q.maxPrice)) return false;
      }
      if (f.kind === 'exclusive' && p.exclusivePlatform !== 'lightning') return false;
      if (f.kind === 'color' && productColors(p).length === 0) return false;
      return true;
    });
  }
  /* 상품 ID·브랜드 기반 일관된 영문+숫자 모델코드 생성 (예: LE01K4A7) — 원본 데이터에 모델명이 없어 파생 */
  function lightningModelCode(p) {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const n = parseInt(String(p.id).replace(/[^0-9]/g, ''), 10) || 0;
    const h = hashStr(`${p.brand}|${p.id}|lightning-model-v1`);
    return `LE${String(n).padStart(2, '0')}${A[h % A.length]}${(h >>> 5) % 10}${A[(h >>> 9) % A.length]}${(h >>> 13) % 10}`;
  }
  function lightningSlideOf(p) {
    const g = productGallery(p);
    const idx = Number(lcUI.slide[p.id]);
    return Number.isFinite(idx) && idx >= 0 && idx < g.length ? Math.floor(idx) : 0;
  }
  function lightningCardHtml(p, card) {
    const { q, ri } = card;
    const rt = card.rating || { avg: Number(p.rating) || 0, count: Number(p.reviews) || 0 };
    const gallery = productGallery(p);
    const slide = lightningSlideOf(p);
    const imgSrc = gallery[slide] || p.img;
    const colors = productColors(p);
    const selColor = colors.length ? selectedColorOf(p) : null;
    const colorName = selColor ? selColor.name : t('lightning.defaultColor');
    const swatchesHtml = colors.length
      ? colors.map((c) => {
          const on = selColor && c.slug === selColor.slug;
          return `<button type="button" class="lc-swatch ${on ? 'selected' : ''}" style="--sw:${c.swatch || '#cfd5dd'}" data-action="lc-color" data-id="${p.id}" data-slug="${c.slug}" data-testid="lc-swatch" aria-label="${escHtml(c.name)}" aria-pressed="${on ? 'true' : 'false'}"></button>`;
        }).join('')
      : `<span class="lc-swatch lc-swatch-default" style="--sw:#d7dce3" data-testid="lc-swatch-default" aria-hidden="true"></span>`;
    const badgeKey = LC_BADGE_KEYS[p.badge];
    const badgeText = badgeKey ? t(badgeKey) : t('lightning.recommend');
    const model = lightningModelCode(p);
    const points = Math.round(q.maxPrice * 0.01);
    const monthly = Math.round(q.maxPrice / 6 / 10) * 10;
    const noteOpen = !!lcUI.notes[p.id];
    return `<article class="product-card tech-card spec-card lc-card${p.exclusivePlatform === 'lightning' ? ' lc-exclusive' : ''}" data-action="open-product" data-id="${p.id}" data-ctx-pid="lightning" data-testid="product-card" data-lc-card="true" data-rank="${ri.rank}" data-sales="${ri.salesCount}" data-reviews="${rt.count || 0}" ${cardQuoteAttrs(card)} data-layout="tech-photo" data-slide="${slide}">
      <div class="lc-label-row"><span class="lc-label" data-testid="lc-label">${badgeText}</span></div>
      <div class="lc-gallery" data-testid="lc-gallery" data-id="${p.id}" data-count="${gallery.length}" data-index="${slide}">
        <img class="lc-img" data-testid="lc-img" src="${imgSrc}" alt="${escHtml(p.name)}" loading="lazy">
      </div>
      <div class="lc-dots" data-testid="lc-dots" role="tablist" aria-label="${t('lightning.galleryAria')}">
        ${gallery.map((_, i) => `<button type="button" class="lc-dot ${i === slide ? 'on' : ''}" data-action="lc-dot" data-id="${p.id}" data-index="${i}" data-testid="lc-dot" role="tab" aria-selected="${i === slide ? 'true' : 'false'}" aria-label="${t('lightning.slideAria', { n: i + 1, total: gallery.length })}"></button>`).join('')}
      </div>
      <h3 class="lc-name" data-testid="lc-name">${escHtml(p.name)}</h3>
      <div class="lc-model" data-testid="lc-model">${model}</div>
      <div class="lc-rating" data-testid="lc-rating" aria-label="${t('lightning.ratingAria', { avg: rt.avg.toFixed(1), n: num(rt.count) })}"><span class="lc-star" aria-hidden="true">★</span> <b class="lc-score">${rt.avg.toFixed(1)}/5</b> <span class="lc-review-count">(${num(rt.count)})</span></div>
      <div class="lc-colors" data-testid="lc-colors">
        <span class="lc-color-name" data-testid="lc-color-name">${escHtml(colorName)}</span>
        <div class="lc-swatches" data-testid="lc-swatches">${swatchesHtml}</div>
      </div>
      <div class="lc-price-block">
        <div class="lc-benefit-label">${t('lightning.maxBenefit')}</div>
        <div class="lc-price-row">
          <strong class="lc-price" data-testid="lc-price" data-value="${q.maxPrice}">${won(q.maxPrice)}</strong>
          <span class="lc-rate" data-testid="lc-rate">${q.rate}%</span>
          <button type="button" class="lc-note-toggle ${noteOpen ? 'open' : ''}" data-action="lc-note" data-id="${p.id}" data-testid="lc-note-btn" aria-expanded="${noteOpen ? 'true' : 'false'}" aria-label="${t('lightning.priceNoteToggle')}">▾</button>
        </div>
        <p class="lc-note" data-testid="lc-note" ${noteOpen ? '' : 'hidden'}>${t('lightning.priceNote')} <span class="lc-note-extra">${t('lightning.priceNoteExtra', { discount: num(q.maxDiscount) })}</span></p>
      </div>
      <div class="lc-perks" data-testid="lc-perks">
        <div class="lc-perk" data-testid="lc-perk-points">${t('lightning.points', { n: num(points) })}</div>
        <div class="lc-perk" data-testid="lc-perk-monthly">${t('lightning.monthly', { amount: won(monthly) })}</div>
      </div>
      <button type="button" class="lc-buy-btn" data-action="open-product" data-id="${p.id}" data-ctx-pid="lightning" data-testid="lc-buy-btn">${t('lightning.buy')}</button>
    </article>`;
  }
  /* 카드 갤러리 슬라이드 전환 — 도트·색상 스와치·스와이프 공용 (DOM만 갱신, 재렌더 없음) */
  function lightningApplySlide(cardEl, index) {
    if (!cardEl) return null;
    const id = cardEl.dataset.id;
    const product = findProduct(id);
    if (!product) return null;
    const g = productGallery(product);
    const idx = ((Math.floor(Number(index) || 0) % g.length) + g.length) % g.length;
    lcUI.slide[id] = idx;
    cardEl.dataset.slide = String(idx);
    const src = g[idx];
    const gal = cardEl.querySelector('[data-testid="lc-gallery"]');
    if (gal) gal.dataset.index = String(idx);
    const img = cardEl.querySelector('.lc-img');
    if (img && img.getAttribute('src') !== src) img.setAttribute('src', src);
    cardEl.querySelectorAll('[data-testid="lc-dot"]').forEach((d, i) => {
      const on = i === idx;
      d.classList.toggle('on', on);
      d.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    /* 색상 옵션 상품: 색상 이미지 슬라이드로 오면 색상명·스와치 선택·colorPick 동기화 */
    const colors = productColors(product);
    if (colors.length) {
      const hit = colors.find((c) => c.img === src);
      if (hit) {
        if (!state.colorPick || typeof state.colorPick !== 'object') state.colorPick = {};
        if (state.colorPick[id] !== hit.slug) { state.colorPick[id] = hit.slug; persist(); }
        const nameEl = cardEl.querySelector('[data-testid="lc-color-name"]');
        if (nameEl) nameEl.textContent = hit.name;
        cardEl.querySelectorAll('[data-testid="lc-swatch"]').forEach((b) => {
          const on = b.dataset.slug === hit.slug;
          b.classList.toggle('selected', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      }
    }
    return idx;
  }
  function lightningListHeadHtml(cats, activeCat) {
    const f = lightningFilterOf();
    const activeCount = lightningFilterActiveCount();
    const priceOpts = [['all', 'lightning.priceAll'], ['under50', 'lightning.priceUnder50'], ['50to100', 'lightning.price50to100'], ['100to200', 'lightning.price100to200'], ['over200', 'lightning.priceOver200']];
    const kindOpts = [['all', 'lightning.kindAll'], ['exclusive', 'lightning.kindExclusive'], ['color', 'lightning.kindColor']];
    const chip = (group, val, key) => `<button type="button" class="lc-filter-chip ${f[group] === val ? 'active' : ''}" data-action="lc-filter-pick" data-group="${group}" data-val="${val}" data-testid="lc-filter-chip" data-group-val="${group}:${val}" aria-pressed="${f[group] === val ? 'true' : 'false'}">${t(key)}</button>`;
    return `<div class="lc-head" data-testid="lc-head">
      <div class="lc-cat-tabs" role="tablist" data-testid="lc-cat-tabs" aria-label="${t('lightning.catTabsAria')}">
        ${cats.map((c) => `<button type="button" class="lc-cat-tab ${activeCat === c ? 'active' : ''}" data-action="select-category" data-cat="${escHtml(c)}" data-testid="cat-chip" role="tab" aria-selected="${activeCat === c ? 'true' : 'false'}">${catLabel(c)}</button>`).join('')}
      </div>
      <div class="lc-bar" data-testid="mall-toolbar">
        <button type="button" class="lc-filter-btn ${activeCount ? 'active' : ''}" data-action="lc-toggle-filter" data-testid="lc-filter-btn" aria-expanded="${lcUI.filterOpen ? 'true' : 'false'}" aria-controls="lc-filter-panel">
          <svg class="lc-filter-ico" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="16" cy="7" r="2.4" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="8" cy="17" r="2.4" stroke="currentColor" stroke-width="2" fill="none"/></svg>
          <span>${t('lightning.filter')}</span>${activeCount ? `<em class="lc-filter-count" data-testid="lc-filter-count">${activeCount}</em>` : ''}
        </button>
        ${sortControlsHtml()}
      </div>
      ${lcUI.filterOpen ? `<div class="lc-filter-panel" id="lc-filter-panel" data-testid="lc-filter-panel">
        <div class="lc-filter-group">
          <div class="lc-filter-title">${t('lightning.filterPrice')}</div>
          <div class="lc-filter-chips" data-testid="lc-filter-price-chips">${priceOpts.map(([v, k]) => chip('price', v, k)).join('')}</div>
        </div>
        <div class="lc-filter-group">
          <div class="lc-filter-title">${t('lightning.filterKind')}</div>
          <div class="lc-filter-chips" data-testid="lc-filter-kind-chips">${kindOpts.map(([v, k]) => chip('kind', v, k)).join('')}</div>
        </div>
        <div class="lc-filter-actions">
          <button type="button" class="lc-filter-reset" data-action="lc-filter-reset" data-testid="lc-filter-reset">${t('lightning.filterReset')}</button>
          <button type="button" class="lc-filter-apply" data-action="lc-toggle-filter" data-testid="lc-filter-apply">${t('lightning.filterApply')}</button>
        </div>
      </div>` : ''}
    </div>`;
  }

  function mallCardHtml(pid, product) {
    const offer = getOffer(product, pid);
    const useOffer = offer || defaultOffer(product);
    const q = offerQuote(product, useOffer);
    /* v23: 카드 표시가 = 쿠폰 전 판매가(offer.price) · 할인% = 정가 대비 판매가 할인율 — 몰 판매 페이지 상단과 동일 */
    const displayPrice = q.salePrice;
    const rate = q.rate;
    const card = {
      pid, offer: useOffer, displayPrice, rate, q, anchorP: PLATFORMS[pid],
      ri: getSalesInfo(pid, product.id) || { rank: 9999, rankDelta: 0, salesCount: 0, recentDelta: 0 },
      rating: mallRatingInfo(pid, product)
    };
    if (pid === 'coupbang') return coupbangCardHtml(product, card);
    if (pid === 'nava') return navaCardHtml(product, card);
    if (pid === '12st') return timedealCardHtml(product, card);
    if (pid === 'otsinsa') return lookbookCardHtml(product, card);
    if (pid === 'alibana') return alibanaCardHtml(product, card);
    if (pid === 'lightning') return lightningCardHtml(product, card);
    return productCardHtml(product, pid);
  }

  function renderMallHomeHtml(pid, pool, cats, activeCat, visible) {
    const p = PLATFORMS[pid];
    const layout = MALL_LAYOUTS[pid] || { list: 'mall-list', label: '기본 상품 목록' };
    const ranked = sortMallProducts(pid, visible);
    const toolbarHtml = pid === 'lightning'
      ? lightningListHeadHtml(cats, activeCat)
      : `<div class="mall-toolbar" data-testid="mall-toolbar">
        <div class="cat-chips platform-cat-chips">
          ${cats.map((c) => `<button class="cat-chip ${activeCat === c ? 'active' : ''}" data-action="select-category" data-cat="${c}" data-testid="cat-chip">${catLabel(c)}</button>`).join('')}
        </div>
        ${sortControlsHtml()}
      </div>`;
    const emptyHtml = (pid === 'lightning' && !ranked.length) ? `<div class="lc-empty" data-testid="lc-empty">${t('lightning.empty')}</div>` : '';
    return `<section class="platform-home platform-home-${pid}" data-testid="platform-home" data-layout="${layout.list}">
      ${platformBannerHtml(pid)}
      ${toolbarHtml}
      <div class="mall-product-list ${layout.list}" data-testid="product-list" data-layout="${layout.list}" data-platform="${pid}">
        ${emptyHtml}${ranked.map((x) => mallCardHtml(pid, x)).join('')}
      </div>
      <p class="feed-footer-note">${t('mall.footer', { name: platformName(pid), n: visible.length })}</p>
    </section>`;
  }

  function renderPlatformPage(pid) {
    const pool = mallProductPool(pid);
    const cats = ['전체', ...Array.from(new Set(pool.map((x) => x.category)))];
    const activeCat = cats.includes(state.category) ? state.category : '전체';
    let visible = pool.filter((x) => activeCat === '전체' || x.category === activeCat);
    if (pid === 'lightning') visible = lightningFilterProducts(visible);
    let content = '';
    if (state.platformTab === 'event') content = renderEventPageHtml(pid);
    else if (state.search && state.search.pid === pid) content = renderSearchPage(pid, state.search.query);
    else content = renderMallHomeHtml(pid, pool, cats, activeCat, visible);
    mainEl.innerHTML = `<div class="mall-site mall-site-${pid}" data-testid="mall-site" data-platform="${pid}">${mallNavHtml(pid)}${platformTabsHtml(pid)}${content}</div>`;
    updateDealTimers();
  }

  function doSearch(pid, query) {
    const q = String(query || '').trim();
    if (!q) { toast(t('search.emptyQuery'), 'info'); return; }
    if (!PLATFORMS[pid]) return;
    state.search = { pid, query: q };
    state.platformTab = 'home';
    state.luxuryHouse = null;
    state.category = '전체';
    renderMain();
    mainEl.scrollTop = 0;
  }

  function clearSearch() {
    state.search = null;
    renderMain();
    mainEl.scrollTop = 0;
  }

  function renderSearchPage(pid, query) {
    const pool = mallProductPool(pid);
    const q = String(query || '').trim();
    const qLower = q.toLowerCase();
    const matched = pool.filter((p) => [p.name, p.brand, p.tagline, p.category]
      .some((v) => String(v || '').toLowerCase().includes(qLower)));
    const sponsor = AD_UNITS.find((a) => a.sponsor === pid) || AD_UNITS[0];
    return `<section class="search-results-screen" data-testid="search-results-screen" data-platform="${pid}" data-query="${escHtml(q)}">
      <div class="search-head">
        <button type="button" class="search-back-btn" data-action="clear-search" data-testid="clear-search-btn">${t('search.backHome', { name: platformName(pid) })}</button>
        <h2 class="search-title">${t('search.title', { q: escHtml(q) }).replace('<b>', '')} <span data-testid="search-result-count">${t('search.count', { n: matched.length })}</span></h2>
        <p class="search-ad-policy" data-testid="search-ad-policy">${t('search.policy')}</p>
      </div>
      <div class="product-grid search-result-grid" data-testid="search-result-grid">
        ${adCardHtml(sponsor, { context: 'search' })}
        ${matched.map((p) => productCardHtml(p, pid)).join('')}
      </div>
      ${matched.length ? '' : `<div class="search-empty" data-testid="search-empty">${t('search.empty', { q: escHtml(q) })}</div>`}
      <p class="feed-footer-note">${t('search.footer', { name: platformName(pid), n: matched.length })}</p>
    </section>`;
  }

  function buildFeedItems(enriched) {
    const items = [];
    let adIdx = 0;
    let sinceAd = 0;
    enriched.forEach((e) => {
      items.push({ type: 'product', product: e.product, metrics: e.metrics });
      sinceAd++;
      const adEvery = 4; // AdSense 콘텐츠 비율: 상품 4개마다 최대 1개 (광고 유닛 4종까지만 · 백화점 고급관 제외)
      if (sinceAd >= adEvery && adIdx < AD_UNITS.length) {
        items.push({ type: 'ad', product: AD_UNITS[adIdx % AD_UNITS.length] });
        adIdx++;
        sinceAd = 0;
      }
    });
    if (!items.some((it) => it.type === 'ad') && enriched.length > 0) {
      items.push({ type: 'ad', product: AD_UNITS[0] });
    }
    return items;
  }

  /* v18: 메인·검색 카드 — 이미지 위 우상단 찜 하트만 유지, 텍스트는 브랜드·상품명 / 취소선 원가 / 할인% 가격.
     평점·리뷰·판매량·순위·카테고리·신상/인기/단독 배지는 상품을 눌러 연 상세 화면에서 모두 표시합니다. */
  function productCardHtml(p, contextPid = null, preMetrics = null) {
    const offerCtx = contextPid ? getOffer(p, contextPid) : null;
    /* v23: 카드 표시가 = 대표 몰(컨텍스트 몰)의 쿠폰 전 판매가 · 할인% = 정가 대비 판매가 할인율 — 상세/몰 페이지와 동일 */
    const offer = offerCtx || defaultOffer(p);
    const q = offerQuote(p, offer);
    const displayPrice = q.salePrice;
    const rate = q.rate;
    const wished = state.wishlist.includes(p.id);
    const isNew = state.newProductId === p.id;
    const exclusive = p.exclusivePlatform;
    const showRange = !offerCtx && p.offers.length > 1;
    const pm = preMetrics || portalProductMetrics(p);
    const liveRank = pm.rank && pm.rank < 9999 ? pm.rank : null;
    return `<article class="product-card clean-card ${isNew ? 'is-new' : ''} ${exclusive ? 'is-exclusive' : ''}" data-action="open-product" data-id="${p.id}" ${contextPid ? `data-ctx-pid="${contextPid}"` : ''} data-testid="product-card" data-exclusive="${exclusive || ''}" data-pid-offer="${offer.pid}" data-sales="${pm.sales}" data-reviews="${pm.reviews}" ${cardQuoteAttrs({ q })} data-rank="${liveRank || ''}">
      <div class="card-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
        <button class="card-heart ${wished ? 'active' : ''}" data-action="card-wish" data-id="${p.id}" aria-label="${t('detail.wish')}">${wished ? '♥' : '♡'}</button>
      </div>
      <div class="card-body">
        <div class="card-title-wrap"><span class="card-brand">${p.brand}</span> <h3 class="card-title">${p.name}</h3></div>
        <div class="card-price-stack">${cardOrigHtml(p.msrp, displayPrice)}<div class="card-price-row"><span class="rate">${rate}%</span><span class="price">${won(displayPrice)}${showRange ? '~' : ''}</span></div></div>
      </div>
    </article>`;
  }

  function adCardHtml(p, opts = {}) {
    const offer = defaultOffer(p);
    const q = offerQuote(p, offer);
    const rate = q.rate;
    const sponsor = PLATFORMS[p.sponsor];
    const isSearch = opts.context === 'search';
    /* v10: 카드 전체·여백 클릭 금지 — 제목 버튼과 CTA 버튼만 클릭 가능 */
    return `<article class="product-card ad-card" data-testid="${isSearch ? 'search-sponsor-card' : 'ad-card'}" data-ad="true" data-ad-slot="${isSearch ? 'search-top-sponsor' : 'in-feed'}" data-id="${p.id}" ${cardQuoteAttrs({ q })}>
      <div class="card-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
        <div class="ad-top">
          <span class="ad-badge" data-testid="ad-badge">AD</span>
          <button type="button" class="ad-info-btn" data-action="ad-info" data-id="${p.id}" data-testid="ad-info-btn" aria-label="${t('ad.aria')}">ⓘ</button>
        </div>
        <span class="card-badge sponsor-badge">${platformName(p.sponsor)} ${t('ad.sponsored')}</span>
      </div>
      <div class="card-body">
        <div class="card-brand"><i style="background:${sponsor.color}"></i>${p.brand}<span class="sponsored-note">Sponsored</span></div>
        <h3 class="card-title ad-title"><button type="button" class="ad-title-btn" data-action="open-product" data-id="${p.id}" data-testid="ad-title-btn">${p.name}</button></h3>
        <p class="card-tagline">${p.tagline}</p>
        <div class="card-price-stack">${cardOrigHtml(p.msrp, q.salePrice)}<div class="card-price-row"><span class="rate">${rate}%</span><span class="price">${won(q.salePrice)}</span></div></div>
        <button type="button" class="ad-cta-btn" data-action="open-product" data-id="${p.id}" data-testid="ad-cta-btn">${t('ad.viewProduct')}</button>
      </div>
    </article>`;
  }

  function renderShop() {
    if (state.activePlatform === 'dept') {
      if (app) app.classList.add('boutique-mode');
      renderBoutique();
      return;
    }
    if (state.activePlatform !== 'all') {
      if (app) app.classList.remove('boutique-mode');
      renderPlatformPage(state.activePlatform);
      return;
    }
    if (app) app.classList.remove('boutique-mode');
    let visible = allProducts().filter((p) => state.category === '전체' || p.category === state.category);
    /* v15: 기본 판매량 내림차순을 포함해 선택한 정렬 기준·방향으로 즉시 정렬 */
    const enriched = portalEnrichedEntries(visible);
    const feedItems = buildFeedItems(enriched);
    const gridInnerHtml = feedItems.map((it) => it.type === 'ad' ? adCardHtml(it.product) : productCardHtml(it.product, null, it.metrics)).join('');
    const totalOffers = visible.reduce((s, p) => s + p.offers.length, 0);

    /* v17: 메인 포털 첫 화면을 [헤더] + [플랫폼 칩] + [카테고리 칩 · 우측 상단 정렬 ▾] 3줄 이내로 압축.
       피드 히어로·카탈로그 배너·생성 배너·실시간 판매량 바·일일 리뷰 기록 버튼은 제거(각각 헤더 ✨·월급·지갑 탭·상품 상세로 이동). */
    mainEl.innerHTML = `
      ${platformStripHtml()}
      <div class="portal-toolbar" data-testid="portal-toolbar">
        <div class="cat-chips portal-cat-chips">
          ${CATEGORIES.map((c) => `<button class="cat-chip ${state.category === c ? 'active' : ''}" data-action="select-category" data-cat="${c}" data-testid="cat-chip">${catLabel(c)}</button>`).join('')}
        </div>
        ${sortControlsHtml()}
      </div>
      <div class="product-grid" data-testid="product-grid">
        ${gridInnerHtml}
      </div>
      <p class="feed-footer-note"><span data-testid="feed-count">${t('home.feedCount', { n: visible.length, offers: totalOffers })}</span><br>${t('home.feedNote', { ads: feedItems.filter((i) => i.type === 'ad').length, note: CATALOG_META.note })}</p>`;
  }

  /* ============================================================
     DETAIL SHEET
     ============================================================ */
  function productIsExclusive(product) {
    return !!(product && (product.exclusivePlatform || product.offers.length <= 1));
  }

  /* v13: 상품 진입 경로에 따라 초기 뷰를 결정합니다.
     - 단독판매 상품이거나 개별 쇼핑몰 사이트에서 상품을 클릭해 들어온 경우 → 해당 몰 '상품 판매 페이지'로 바로 열림
     - 상상 포털(전체 피드)에서 여러 몰을 비교하는 상품으로 들어온 경우 → '가격비교 · 쿠폰 조합' 뷰 */
  function openProduct(id, preselectPid) {
    if (!state.onboarded) {
      toast('먼저 직업을 골라 세후 월급을 받아 보세요!', 'info');
      return;
    }
    const product = findProduct(id);
    if (!product) return;
    const fromMall = !!(preselectPid && getOffer(product, preselectPid));
    const wantPid = fromMall ? preselectPid : cheapestBasePid(product);
    const offer = getOffer(product, wantPid) || product.offers[0];
    const view = (productIsExclusive(product) || fromMall) ? 'mall' : 'compare';
    state.detail = { productId: product.id, pid: offer.pid, view, isAd: isAdProduct(product.id) };
    state.finding = false;
    state.reviewDraftRating = 5;
    state.detailCouponsOpen = false;
    getCState(product.id, offer);
    state.popCouponIds = new Set();
    renderDetail();
  }

  function closeDetail() {
    state.detail = null;
    state.finding = false;
    hideLayer('detail-layer');
    setTimeout(() => { refreshMallRankingDom(true); }, 80);
  }

  /* 가격비교 뷰의 몰 행을 누르면 해당 몰의 전용 상품 판매 페이지(서브페이지 뷰)로 이동 */
  function openMallSalePage(pid) {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    const offer = product ? getOffer(product, pid) : null;
    if (!offer) {
      const cur = product ? (getOffer(product, d.pid) || product.offers[0]) : null;
      if (!cur) return;
      d.pid = cur.pid;
    } else {
      d.pid = offer.pid;
    }
    d.view = 'mall';
    state.finding = false;
    state.reviewDraftRating = 5;
    const finalOffer = getOffer(product, d.pid) || product.offers[0];
    getCState(product.id, finalOffer);
    renderDetail();
    const sc = document.getElementById('detail-scroll');
    if (sc) sc.scrollTop = 0;
  }

  /* 판매 페이지 상단 '← 가격비교로 돌아가기' → 같은 상품의 가격비교 · 쿠폰 조합 뷰로 복귀 */
  function backToCompareView() {
    const d = state.detail;
    if (!d) return;
    d.view = 'compare';
    state.finding = false;
    renderDetail();
    const sc = document.getElementById('detail-scroll');
    if (sc) sc.scrollTop = 0;
  }

  /* ============================================================
     v21: 상세 갤러리 · 색상 바리에이션 · 네이버+ 스타일 구매 정보
     ============================================================ */
  function productGallery(product) {
    let g = (product && Array.isArray(product.gallery) && product.gallery.length) ? product.gallery.slice() : [(product && (product.img || product.photo)) || ''];
    g = g.filter(Boolean);
    if (!g.length) g = [product ? product.img : ''];
    while (g.length < 2) g.push(g[0]);
    return g;
  }
  function productColors(product) {
    return (product && Array.isArray(product.colors)) ? product.colors.filter((c) => c && c.name && c.img) : [];
  }
  /* 저장된 색상 선택(없으면 첫 번째 색상 = 대표 원본) */
  function selectedColorOf(product) {
    const colors = productColors(product);
    if (!colors.length) return null;
    const slug = state.colorPick && state.colorPick[product.id];
    return colors.find((c) => c.slug === slug) || colors[0];
  }
  function colorOptionLabel(product) {
    const c = selectedColorOf(product);
    return c ? t('detail.colorLabel', { name: c.name }) : '';
  }
  /* 쿠폰을 모두 발급받아 최대 조합으로 적용했을 때의 이론상 최대 할인액(최대할인가 표시용, v23: 수량 대응) */
  function potentialMaxDiscount(product, offer, qty = 1) {
    if (!product || !offer) return 0;
    const lineAmount = (Number(offer.price) || 0) * Math.max(1, Number(qty) || 1);
    const eligible = (c) => {
      if (c.brand && product.brand !== c.brand) return false;
      if (c.category && product.category !== c.category) return false;
      const minOrder = Number(c.minOrder) || 0;
      return !(minOrder > 0 && lineAmount < minOrder);
    };
    const list = allCouponsForOffer(product, offer).map((c) => ({ ...c, slot: couponSlotOf(c) }));
    let total = 0;
    for (const slot of COUPON_SLOT_ORDER) {
      const amounts = list.filter((c) => c.slot === slot && eligible(c)).map((c) => calcCouponAmount(c, lineAmount));
      total += amounts.length ? Math.max(...amounts) : 0;
    }
    const mallC = mallCouponFor(product, offer);
    if (mallC) total += calcCouponAmount(mallC, lineAmount);
    return Math.min(total, lineAmount);
  }
  function deliveryEtaFor(pid) {
    const k = ['coupbang', 'nava', '12st', 'otsinsa', 'alibana', 'lightning', 'dept'].includes(pid) ? pid : 'default';
    return t('eta.' + k);
  }
  /* 같은 브랜드 또는 같은 카테고리 연관 상품 6~8개 (광고 제외) */
  function relatedProductsFor(product) {
    const pool = [...BASE_PRODUCTS, ...ELEC_PRODUCTS].filter((p) => p && p.id !== product.id && !p.isAd && p.offers && p.offers.length);
    const picked = [];
    const push = (p) => { if (p && picked.length < 8 && !picked.some((x) => x.id === p.id)) picked.push(p); };
    pool.filter((p) => p.brand === product.brand).sort((a, b) => (b.reviews || 0) - (a.reviews || 0)).forEach(push);
    pool.filter((p) => p.category === product.category)
      .sort((a, b) => (b.reviews || 0) - (a.reviews || 0)).forEach(push);
    if (picked.length < 8) {
      pool.filter((p) => p.category !== product.category)
        .sort((a, b) => (b.reviews || 0) - (a.reviews || 0)).forEach(push);
    }
    return picked.slice(0, 8);
  }

  function detailGalleryHtml(product, d) {
    const imgs = productGallery(product);
    const colors = productColors(product);
    const colorImgs = new Set(colors.map((c) => c.img));
    const exclusiveId = product.exclusivePlatform || null;
    const isExclusive = productIsExclusive(product) && !(d && d.luxury);
    const slides = imgs.map((src, i) => {
      const kind = i === 0 ? 'original' : colorImgs.has(src) ? 'color' : 'scene';
      const alt = i === 0 ? product.name : colorImgs.has(src)
        ? `${product.name} ${(colors.find((c) => c.img === src) || {}).name || ''} 색상`
        : `${product.name} 라이프스타일 컷`;
      return `<figure class="gallery-slide" data-testid="gallery-slide" data-index="${i}" data-kind="${kind}">
          <img src="${src}" alt="${escHtml(alt)}" draggable="false" ${i === 0 ? '' : 'loading="lazy"'}>
        </figure>`;
    }).join('');
    return `<section class="detail-gallery-wrap" data-testid="detail-gallery" data-index="0" data-count="${imgs.length}">
      <div class="detail-gallery-track" id="detail-gallery-track" data-testid="gallery-track">${slides}</div>
      ${d.isAd ? `<div class="detail-hero-ad"><span class="ad-badge">AD</span><button class="ad-info-btn" data-action="ad-info" data-id="${product.id}">ⓘ</button></div>` : ''}
      ${isExclusive ? `<span class="detail-exclusive-badge" data-testid="detail-exclusive-badge">${exclusiveId === 'lightning' ? `⚡ ${t('detail.exclusiveBadge', { name: platformName(exclusiveId) })}` : t('detail.exclusiveBadge', { name: platformName(exclusiveId) })}</span>` : ''}
      <div class="gallery-count" data-testid="gallery-counter" aria-live="polite"><b id="gallery-current">1</b> / ${imgs.length}</div>
      ${imgs.length > 1 ? `<button type="button" class="gallery-nav prev" data-action="gallery-prev" data-testid="gallery-prev" aria-label="이전 이미지">‹</button>
      <button type="button" class="gallery-nav next" data-action="gallery-next" data-testid="gallery-next" aria-label="다음 이미지">›</button>
      <div class="gallery-dots" data-testid="gallery-dots">${imgs.map((_, i) => `<i class="${i === 0 ? 'on' : ''}" data-index="${i}"></i>`).join('')}</div>` : ''}
    </section>`;
  }

  function colorSwatchHtml(product) {
    const colors = productColors(product);
    if (!colors.length) return '';
    const sel = selectedColorOf(product);
    const gallery = productGallery(product);
    return `<div class="color-swatch-row" data-testid="color-swatches" data-selected="${sel ? sel.slug : ''}">
      <span class="cs-label">${t('detail.colorPick')}</span>
      <div class="cs-list">${colors.map((c) => {
        const on = sel && sel.slug === c.slug;
        const idx = Math.max(0, gallery.indexOf(c.img));
        return `<button type="button" class="color-swatch ${on ? 'selected' : ''}" data-action="pick-color" data-id="${product.id}" data-slug="${c.slug}" data-slide="${idx}" data-testid="color-swatch" data-slug-test="${c.slug}" aria-pressed="${on}"><i style="background:${c.swatch || '#ccc'}"></i><span>${c.name}</span></button>`;
      }).join('')}</div>
      <span class="cs-selected">${t('detail.colorSelected')} <b data-testid="color-selected-name">${sel ? sel.name : ''}</b></span>
    </div>`;
  }

  function detailBenefitTableHtml(product, offer, pr) {
    const p = PLATFORMS[offer.pid];
    const cardPct = p.coupon ? (p.coupon.card || 0) : 0;
    const earnPoints = Math.max(0, Math.floor((pr.subtotal * 0.05) / 10) * 10);
    const benefits = [];
    if (p.coupon) benefits.push(t('detail.benefitCard', { pct: cardPct }));
    benefits.push(offer.price >= 50000 ? t('detail.benefitInstallmentHigh') : t('detail.benefitInstallmentLow'));
    if (p.coupon) benefits.push(t('detail.benefitEventCoupon', { name: platformName(offer.pid), month: state.eventMonth }));
    if (offer.price >= pr.freeThreshold) benefits.push(t('detail.benefitFreeShip'));
    const shipLine = pr.freeShipping ? t('detail.freeShipping') : t('detail.shipLine', { ship: won(pr.shipping), threshold: won(pr.freeThreshold) });
    return `<section class="detail-benefit-table" data-testid="detail-benefit-table">
      <div class="dbt-row" data-testid="benefit-row" data-kind="earn">
        <span class="dbt-label">${t('detail.benefit.earn')}</span>
        <div class="dbt-value">
          <button type="button" class="dbt-link" data-action="open-detail-coupons" data-testid="benefit-earn">${t('detail.earnLink', { points: won(earnPoints) })} <span class="dbt-arrow">›</span></button>
          <small>${t('detail.earnSub', { name: platformName(offer.pid) })}</small>
        </div>
      </div>
      <div class="dbt-row" data-testid="benefit-row" data-kind="benefit">
        <span class="dbt-label">${t('detail.benefit.benefits')}</span>
        <div class="dbt-value">${benefits.map((b) => `<span>${b} <em class="dbt-arrow">›</em></span>`).join('')}</div>
      </div>
      <div class="dbt-row" data-testid="benefit-row" data-kind="shipping">
        <span class="dbt-label">${t('detail.benefit.shipping')}</span>
        <div class="dbt-value">
          <b>${shipLine}</b>
          <span>${deliveryEtaFor(offer.pid)}</span>
          <span>${p.tagline}</span>
        </div>
      </div>
    </section>`;
  }

  function detailReviewSummaryHtml(product, offer) {
    const rs = getMallReviewSummary(offer.pid, product);
    if (!rs) return '';
    const goodPct = rs.dist.filter((x) => x.star >= 4).reduce((s, x) => s + x.pct, 0);
    const cards = rs.reviews.slice(0, 3);
    const thumbPool = productGallery(product);
    const thumb = thumbPool.length > 1 ? thumbPool[1] : product.img;
    return `<section class="detail-review-summary" id="detail-review-summary" data-testid="detail-review-summary" data-good-pct="${goodPct}">
      <div class="drs-head"><h2>${t('detail.reviewSummary', { pct: goodPct })}</h2><span class="drs-count">${t('detail.reviewTotal', { n: num(rs.count) })}</span></div>
      <div class="drs-scroll" data-testid="review-summary-cards">
        ${cards.map((r) => `<article class="drs-card" data-testid="review-summary-card" data-rating="${r.rating}">
          <div class="drs-thumb"><img src="${r.photo ? thumb : product.img}" alt="" loading="lazy"></div>
          <div class="drs-body">
            <div class="drs-stars">${reviewStarsHtml(r.rating)}<b>${r.rating}.0</b></div>
            <div class="drs-meta">${r.mine ? t('detail.me') : r.author} · ${r.date}</div>
            <p class="drs-text">${escHtml(r.text)}</p>
          </div>
        </article>`).join('')}
      </div>
    </section>`;
  }

  function detailRelatedHtml(product, offer) {
    const list = relatedProductsFor(product);
    if (!list.length) return '';
    const cards = list.map((r) => {
      const wished = state.wishlist.includes(r.id);
      const rOffer = getOffer(r, offer.pid);
      const rQ = offerQuote(r, rOffer || defaultOffer(r));
      const price = rOffer ? rQ.salePrice : (r.offers && r.offers[0] ? r.offers[0].price : r.msrp);
      const rate = rOffer ? rQ.rate : Math.max(0, Math.round((1 - price / r.msrp) * 100));
      return `<article class="related-card" data-action="open-related" data-id="${r.id}" data-pid="${rOffer ? offer.pid : ''}" data-testid="related-card" data-id-test="${r.id}">
        <div class="related-media">
          <img src="${r.img}" alt="${escHtml(r.name)}" loading="lazy" draggable="false">
          <button type="button" class="related-wish ${wished ? 'active' : ''}" data-action="related-wish" data-id="${r.id}" data-testid="related-wish-btn" aria-label="${t('detail.wish')}">${wished ? '♥' : '♡'}</button>
        </div>
        <div class="related-body">
          <div class="related-brand">${r.brand}</div>
          <div class="related-name">${r.name}</div>
          <div class="related-price"><span class="rate">${rate}%</span><strong>${won(price)}</strong></div>
        </div>
      </article>`;
    }).join('');
    return `<section class="detail-related" data-testid="detail-related">
      <div class="dr-head"><h2>${t('detail.relatedTitle')}</h2><span>${t('detail.relatedCount', { n: list.length })}</span></div>
      <div class="related-scroll" data-testid="related-carousel">${cards}</div>
    </section>`;
  }

  function updateGalleryCounter(track) {
    if (!track) return;
    const wrap = track.closest('[data-testid="detail-gallery"]');
    if (!wrap) return;
    const count = track.querySelectorAll('.gallery-slide').length || 1;
    const w = track.clientWidth || 1;
    const idx = Math.max(0, Math.min(count - 1, Math.round(track.scrollLeft / w)));
    wrap.dataset.index = String(idx);
    const cur = wrap.querySelector('#gallery-current');
    if (cur) cur.textContent = String(idx + 1);
    wrap.querySelectorAll('.gallery-dots i').forEach((d, i) => d.classList.toggle('on', i === idx));
  }
  function wireDetailGallery() {
    const track = document.getElementById('detail-gallery-track');
    if (!track) return;
    updateGalleryCounter(track);
    let raf = null;
    track.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = null; updateGalleryCounter(track); });
    }, { passive: true });
    /* 저장된 색상 선택이 있으면(기본 첫 색상 제외) 열 때 해당 색상 컷으로 이동 */
    const d = state.detail;
    if (d) {
      const product = findProduct(d.productId);
      const colors = productColors(product);
      const slug = product && state.colorPick && state.colorPick[product.id];
      const sel = colors.find((c) => c.slug === slug);
      if (sel) {
        const idx = productGallery(product).indexOf(sel.img);
        if (idx > 0) {
          requestAnimationFrame(() => {
            if (track.clientWidth) track.scrollLeft = idx * track.clientWidth;
            updateGalleryCounter(track);
          });
        }
      }
    }
  }

  function detailHeadHtml(product, offer, d, quote = null) {
    const platform = PLATFORMS[offer.pid];
    const rs = getMallReviewSummary(offer.pid, product);
    const q = quote || offerQuote(product, offer);
    const pr = q.pr;
    /* v23: 판매가·할인%·최대할인가 모두 offerQuote() 단일 공급원에서 */
    const maxFinal = q.maxPrice;
    const rate = q.rate;
    const colors = productColors(product);
    const ratingHtml = rs
      ? `<button type="button" class="detail-rating-btn" data-action="scroll-to-reviews" data-testid="detail-rating" aria-label="${t('detail.ratingAria')}"><b data-testid="detail-rating-score">★ ${rs.avg.toFixed(1)}</b><span class="dr-sep">·</span><span data-testid="detail-rating-count">${t('detail.reviewCount', { n: num(rs.count) })}</span><span class="dr-arrow">›</span></button>`
      : `<div class="detail-rating" data-testid="detail-rating">${t('detail.deptVip')}</div>`;
    const shipLine = pr.freeShipping ? t('detail.freeShipping') : t('detail.shipLine', { ship: won(pr.shipping), threshold: won(pr.freeThreshold) });
    return `<div class="detail-head">
      <div class="detail-brand-row">
        <span class="detail-brand" style="color:${platform.dark}"><i style="width:7px;height:7px;border-radius:50%;background:${platform.color};display:inline-block"></i>${product.brand}</span>
        <span class="cat-pill" data-testid="detail-category">${catLabel(product.category)}</span>
        ${d.isAd ? `<span class="sponsored-note">${t('detail.adProduct')}</span>` : ''}
        <span class="detail-mall-note">${platformName(offer.pid)}</span>
      </div>
      <h1 class="detail-title">${product.name}</h1>
      <p class="detail-tagline">${product.tagline}</p>
      ${ratingHtml}
      <div class="detail-price-block" data-testid="detail-price-block" data-msrp="${q.msrp}" data-sale-price="${q.salePrice}" data-rate="${q.rate}" data-discount="${q.discount}" data-coupon-price="${q.couponPrice}" data-max-discount="${q.maxDiscount}" data-max-price="${q.maxPrice}" data-ship="${q.shipping}" data-final="${q.final}" data-max-final="${q.maxFinal}">
        <s class="detail-msrp" data-testid="detail-msrp">${won(q.msrp)}</s>
        <div class="detail-price-row">
          <div class="dpr-left">
            <div class="dpr-sale"><span class="dpr-rate" data-testid="detail-rate">${rate}%</span><strong class="dpr-price" data-testid="detail-sale-price" data-value="${q.salePrice}">${won(q.salePrice)}</strong></div>
            <div class="dpr-max" data-testid="detail-max-price-row"><strong data-testid="detail-max-price" data-value="${maxFinal}">${won(maxFinal)}</strong><span data-testid="detail-max-label">${t('detail.maxDiscountLabel')}${q.shipping ? t('detail.shipSeparate') : ''}</span><span class="dpr-arrow">›</span></div>
            ${q.shipping ? `<small class="dpr-max-final" data-testid="detail-max-final">${t('detail.maxWithShip', { ship: won(q.shipping), final: won(q.maxFinal) })}</small>` : ''}
          </div>
          <button type="button" class="detail-coupon-btn" data-action="open-detail-coupons" data-testid="detail-coupon-btn"><span class="dcb-icon">🎟️</span>${t('detail.getCoupon')}</button>
        </div>
      </div>
      <div class="detail-ship-line" data-testid="detail-ship-line"><span>🚚 ${shipLine}</span><span class="dsl-eta">${deliveryEtaFor(offer.pid)}</span></div>
      ${colors.length ? colorSwatchHtml(product) : ''}
    </div>`;
  }

  function detailTopBlocksHtml(product, offer, d) {
    const platform = PLATFORMS[offer.pid];
    const isExclusive = productIsExclusive(product);
    const hasSpecs = Array.isArray(product.specs) && product.specs.length > 0;
    /* v23: 상세 상단 모든 가격은 하나의 offerQuote()에서 */
    const q = offerQuote(product, offer);
    const pr = q.pr;
    return `
          ${detailGalleryHtml(product, d)}
          ${detailHeadHtml(product, offer, d, q)}
          ${d.isAd ? `<div class="ad-disclosure"><span class="ad-badge">AD</span><button type="button" class="ad-info-btn" data-action="ad-info" data-id="${product.id}" aria-label="${t('ad.aria')}">ⓘ</button><span>${t('detail.adDisclosure', { name: platformName(product.sponsor) || '가상' })}</span></div>` : ''}
          ${isExclusive ? `<div class="exclusive-banner" data-testid="exclusive-banner">${t('detail.exclusiveBanner', { name: platformName(offer.pid) })}</div>` : ''}
          ${detailBenefitTableHtml(product, offer, pr)}
          ${hasSpecs ? `<section class="tech-detail-panel" data-testid="tech-detail-panel">
            <div class="tdp-head"><span class="tdp-tag">SPEC</span><span class="tech-energy-badge" data-testid="detail-energy-badge">${product.energy}</span><span class="tech-perf-chip" data-testid="detail-perf-badge">${product.perf}</span></div>
            <div class="spec-grid">${product.specs.map((s) => `<span class="spec-chip" data-testid="spec-chip">${s}</span>`).join('')}</div>
          </section>` : ''}
          ${detailReviewSummaryHtml(product, offer)}
          ${detailRelatedHtml(product, offer)}
          <div id="detail-info-card-wrap"></div>`;
  }

  /* v17: 메인 카드에서 뺀 정보(실시간 판매량·증가분 · 현재 순위 · 급상승 여부 · 몰별 판매량 · 일일 리뷰 갱신 기록)를 상품 상세에서 확인 */
  function detailLiveInfoHtml(product, offer, d) {
    const pm = portalProductMetrics(product);
    const ri = getSalesInfo(offer.pid, product.id) || null;
    const isDept = offer.pid === 'dept';
    const liveRank = pm.rank && pm.rank < 9999 ? pm.rank : null;
    const rankCls = liveRank && liveRank <= 3 ? `rank-top rank-${liveRank}` : 'rank-normal';
    const deltaCls = pm.rankDelta > 0 ? 'up' : pm.rankDelta < 0 ? 'down' : 'same';
    const deltaTxt = pm.rankDelta > 0 ? `▲${pm.rankDelta}` : pm.rankDelta < 0 ? `▼${Math.abs(pm.rankDelta)}` : '–';
    return `<section class="detail-info-card" data-testid="detail-info-card" data-hot="${pm.hot ? 'true' : 'false'}" data-rank="${liveRank || ''}" data-rank-delta="${pm.rankDelta}" data-sales="${pm.sales}" data-recent="${pm.recentDelta}">
      <div class="dic-head"><h2>${t('detail.liveTitle')}</h2><span class="dic-updated">${t('detail.updated', { time: salesState.updatedAt ? formatClock(salesState.updatedAt) : '' })}</span></div>
      <div class="dic-grid">
        <div class="dic-cell" data-testid="detail-sales-cell">
          <span>${t('detail.liveSales')}</span>
          <b><span data-testid="detail-sales-count">${fmtSalesCount(pm.sales)}</span> <em class="sales-delta" data-testid="detail-sales-delta">+${num(pm.recentDelta)}</em></b>
        </div>
        <div class="dic-cell" data-testid="detail-rank-cell">
          <span>${t('detail.currentRank')}</span>
          <b><span class="rank-badge ${rankCls}" data-testid="detail-rank-badge">${liveRank ? t('detail.rankN', { n: liveRank }) : '-'}</span><span class="rank-delta ${deltaCls}" data-testid="detail-rank-delta" data-delta="${pm.rankDelta}">${deltaTxt}</span>${pm.hot ? ` <span class="hot-badge" data-testid="detail-hot-badge">${t('detail.hot')}</span>` : ''}</b>
        </div>
        ${!isDept && ri ? `<div class="dic-cell"><span>${t('detail.mallSales', { name: platformName(offer.pid) })}</span><b><span data-testid="detail-mall-sales">${fmtSalesCount(ri.salesCount)}</span> <em class="dic-sub">${ri.rank ? t('detail.rankN', { n: ri.rank }) : ''}</em></b></div>` : ''}
      </div>
      <div class="dic-actions">
        <button type="button" class="dic-btn" data-action="refresh-ranking" data-testid="detail-refresh-ranking-btn">${t('detail.refreshSales')}</button>
        <button type="button" class="dic-btn" data-action="open-review-log" data-testid="review-log-btn">${t('detail.reviewLogBtn')}</button>
      </div>
    </section>`;
  }

  function detailHeaderHtml(product, mode) {
    const wished = state.wishlist.includes(product.id);
    let title;
    if (mode === 'mall') {
      const pid = state.detail.pid;
      title = t('detail.mallTitle', { name: `${PLATFORMS[pid].emoji} ${platformName(pid)}` });
    }
    else title = productIsExclusive(product) ? t('detail.exclusiveTitle') : t('detail.compareTitle');
    return `<header class="detail-header">
          <button class="icon-btn" data-action="close-detail" aria-label="${t('detail.back')}">←</button>
          <div class="detail-header-title">${title}</div>
          <button class="icon-btn ${wished ? 'wished' : ''}" data-action="detail-wish" id="detail-wish" aria-label="${t('detail.wish')}">${wished ? '♥' : '♡'}</button>
        </header>`;
  }

  /* v17: 쿠폰 조합(이벤트 쿠폰 안내·비밀 쿠폰·기본+중복+카드 선택 박스)은 기본 접힘 — 1줄 요약 행을 누르면 펼쳐집니다. */
  function couponToggleHtml(product, offer, pr) {
    const max = pr.maxCombo ? pr.maxCombo.amount : 0;
    const applied = pr.discounts;
    const open = !!state.detailCouponsOpen;
    let label;
    if (pr.isMaxCombo && applied > 0) label = t('detail.couponMaxHit', { amount: won(applied) });
    else if (applied > 0) label = max > applied ? t('detail.couponAppliedMax', { amount: won(applied), max: won(max) }) : t('detail.couponApplied', { amount: won(applied) });
    else label = max > 0 ? t('detail.couponUpTo', { amount: won(max) }) : t('detail.couponApply');
    return `<button type="button" class="coupon-apply-toggle ${open ? 'open' : ''} ${applied > 0 ? 'applied' : ''}" data-action="toggle-detail-coupons" data-testid="coupon-apply-toggle" aria-expanded="${open}">
      <span class="cat-label" data-testid="coupon-apply-label">${label}</span>
      <span class="cat-arrow">${open ? '▴' : '▾'}</span>
    </button>`;
  }

  function mallPanelHtml() {
    return `<section class="mall-panel" id="mall-panel" data-testid="mall-panel">
            <div class="mall-head" id="mall-head"></div>
            <div id="coupon-toggle-wrap"></div>
            <div class="coupon-collapse" id="coupon-collapse" data-testid="coupon-collapse"></div>
          </section>`;
  }

  function compareSheetHtml(product, offer, d) {
    const isExclusive = productIsExclusive(product);
    const hasSpecs = Array.isArray(product.specs) && product.specs.length > 0;
    return `
      <div class="sheet-backdrop" data-action="close-detail"></div>
      <section class="detail-sheet compare-sheet ${hasSpecs ? 'tech-detail-sheet' : ''}" data-testid="detail-sheet" data-view="compare" data-product-id="${product.id}" data-exclusive="${product.exclusivePlatform || ''}" data-platform="${offer.pid}">
        ${detailHeaderHtml(product, 'compare')}
        <div class="detail-scroll" id="detail-scroll">
          ${detailTopBlocksHtml(product, offer, d)}
          ${mallPanelHtml()}
          <section class="compare-card">
            <div class="section-head"><h2>${isExclusive ? t('compare.headExclusive') : t('compare.head', { n: product.offers.length })}</h2><span class="live-dot">${isExclusive ? t('compare.noOther') : t('compare.liveLowest')}</span></div>
            <div class="compare-table">
              <div class="compare-row compare-head"><span>${t('compare.col.mall')}</span><span>${t('compare.col.sale')}</span><span>${t('compare.col.ship')}</span><span>${t('compare.col.final')}</span></div>
              <div id="compare-body"></div>
            </div>
            <div class="compare-note" id="compare-note" data-testid="compare-note"></div>
          </section>
          <button type="button" class="go-mall-sale-btn" id="go-mall-sale-btn" data-action="open-mall-sale" data-pid="${offer.pid}" data-testid="go-mall-sale-btn">${t('compare.goMall', { name: platformName(offer.pid) })}</button>
          <div class="detail-spacer"></div>
        </div>
        <div class="detail-bottom" id="detail-bottom"></div>
      </section>`;
  }

  function mallSaleSheetHtml(product, offer, d) {
    const p = PLATFORMS[offer.pid];
    return `
      <div class="sheet-backdrop" data-action="close-detail"></div>
      <section class="detail-sheet mall-sale-sheet" data-testid="detail-sheet" data-view="mall" data-product-id="${product.id}" data-exclusive="${product.exclusivePlatform || ''}" data-platform="${offer.pid}" style="--pc:${p.color};--pcs:${p.soft};--pd:${p.dark};--pcdeep:${p.deep || p.dark};--pcaccent:${p.accent || '#fde68a'}">
        ${detailHeaderHtml(product, 'mall')}
        <div class="detail-scroll" id="detail-scroll">
          <div class="mall-sale-page" data-testid="mall-sale-page" data-platform="${offer.pid}" data-product-id="${product.id}">
            <button type="button" class="sale-back-compare" data-action="back-to-compare" data-testid="back-to-compare">${t('mall.backCompare')}</button>
            <div class="sale-mall-header" data-testid="mall-sale-header" data-platform="${offer.pid}">
              <div class="smh-top">
                <span class="smh-logo">${platformLogoSvg(offer.pid, 34)}</span>
                <span class="smh-names"><strong>${p.emoji} ${platformName(offer.pid)}</strong><small>${p.en} · ${p.tagline}</small></span>
                <span class="smh-badge">${t('mall.official')}</span>
              </div>
              <div class="smh-sub">${p.bannerTitle} · ${p.bannerSub}</div>
            </div>
            ${detailTopBlocksHtml(product, offer, d)}
            <section class="mall-exclusive-coupon" id="mall-exclusive-coupon" data-testid="mall-exclusive-coupon" data-pid="${offer.pid}" data-product-id="${product.id}"></section>
            ${mallPanelHtml()}
            ${detailDescSectionHtml(product)}
            <div id="review-root"></div>
            <div class="detail-spacer"></div>
          </div>
        </div>
        <div class="detail-bottom" id="detail-bottom"></div>
      </section>`;
  }

  function renderDetail() {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    if (!product) return;
    const offer = getOffer(product, d.pid) || product.offers[0];
    d.pid = offer.pid;
    const html = d.view === 'mall' ? mallSaleSheetHtml(product, offer, d) : compareSheetHtml(product, offer, d);
    showLayer('detail-layer', html);
    updateDetailAll({ initial: true });
    wireDetailGallery();
  }

  function compareRowsHtml(product, entries, winnerPid) {
    const baseMin = defaultOffer(product);
    const sorted = [...entries].sort((a, b) => offerPriceOrder(a.offer, b.offer));
    return sorted.map(({ offer, q }) => {
      const p = PLATFORMS[offer.pid];
      const selected = offer.pid === state.detail.pid;
      const isWinner = offer.pid === winnerPid;
      const isBaseMin = offer.pid === baseMin.pid;
      const finalNote = `${q.freeShipping ? t('compare.finalFree') : t('compare.finalPaid', { ship: num(q.shipping) })}${q.discount > 0 ? t('compare.couponMinus', { amount: num(q.discount) }) : ''}`;
      return `<button class="compare-row offer-row ${selected ? 'selected' : ''} ${isWinner ? 'winner' : ''}"
          data-action="open-mall-sale" data-pid="${offer.pid}" data-testid="offer-row"
          data-pid-test="${offer.pid}" data-winner="${isWinner}" data-base-min="${isBaseMin}"
          data-msrp="${q.msrp}" data-sale-price="${q.salePrice}" data-rate="${q.rate}"
          data-ship="${q.shipping}" data-free-ship="${q.freeShipping}"
          data-discount="${q.discount}" data-coupon-price="${q.couponPrice}"
          data-max-price="${q.maxPrice}" data-max-final="${q.maxFinal}" data-final="${q.final}"
          aria-label="${t('compare.openAria', { name: platformName(offer.pid) })}"
          style="--pc:${p.color};--pcs:${p.soft}">
        <span class="offer-mall">
          <span class="offer-mall-top">${platformLogoSvg(offer.pid, 20)}<strong>${platformName(offer.pid)}</strong></span>
          <span class="offer-badges">
            ${isWinner ? `<em class="badge-crown" data-testid="winner-badge">${t('compare.winner')}</em>` : ''}
            ${isBaseMin ? `<em class="badge-base">${t('compare.baseLowest')}</em>` : ''}
            ${product.exclusivePlatform === offer.pid ? `<em class="badge-exclusive" data-testid="offer-exclusive">${t('compare.exclusive')}</em>` : ''}
          </span>
        </span>
        <span class="offer-base-wrap">
          <span class="offer-base" data-testid="offer-sale-price" data-value="${q.salePrice}">${num(q.salePrice)}</span>
          <small class="offer-max-price" data-testid="offer-max-price" data-value="${q.maxPrice}">${t('compare.maxPrice', { amount: num(q.maxPrice) })}</small>
        </span>
        <span class="offer-ship" data-testid="offer-shipping" data-value="${q.shipping}" data-free="${q.freeShipping}">${q.shipping ? num(q.shipping) : t('compare.free')}</span>
        <span class="offer-real">
          <strong data-testid="offer-final-price" data-value="${q.final}">${num(q.final)}<em>${t('unit.won').trim()}</em></strong>
          <small class="offer-real-note" data-testid="offer-final-note">${finalNote}</small>
        </span>
      </button>`;
    }).join('');
  }

  function mallHeadHtml(offer, q) {
    const p = PLATFORMS[offer.pid];
    const shipText = q.freeShipping
      ? t('mall.shipFreeOver', { amount: won(q.freeThreshold) })
      : t('mall.shipRemain', { ship: won(q.shipping), rest: won(q.remainingForFree) });
    return `<div class="mall-title">${platformLogoSvg(offer.pid, 30)}<div><strong>${platformName(offer.pid)} <span style="font-size:10px;font-weight:700;color:${p.color}">${p.en}</span></strong><small>${p.tagline}</small></div></div>
      <div class="mall-price">${t('mall.salePrice')} <span data-testid="mall-head-sale-price" data-value="${q.salePrice}">${won(q.salePrice)}</span><span data-testid="mall-ship-policy">${shipText}</span></div>`;
  }

  function couponIssueHtml(product, offer) {
    const p = PLATFORMS[offer.pid];
    const coupons = platformCouponsFor(offer.pid);
    const theme = getMonthTheme(state.eventMonth);
    if (!coupons.length) {
      return `<div class="no-platform-coupon" data-testid="no-platform-coupon">${t('coupon.noDept')}</div>`;
    }
    const claimedN = coupons.filter((c) => isCouponClaimed(c.id)).length;
    const unclaimed = coupons.length - claimedN;
    return `<div class="event-coupon-cta-wrap" data-testid="event-coupon-cta-wrap">
      <div class="event-coupon-cta-info">
        <span class="ecc-month">${state.eventMonth}월 ${theme.emoji} ${theme.name}${theme.bigSale ? ' · 🔥 빅세일' : ''}</span>
        <span class="ecc-count">${t('coupon.eventCount', { name: platformName(offer.pid), claimed: claimedN, total: coupons.length })}</span>
      </div>
      ${unclaimed > 0
        ? `<button class="go-event-coupon-btn" data-action="go-event-coupon" data-pid="${offer.pid}" data-testid="go-event-coupon-btn"><span class="gec-emoji">🎁</span><span class="gec-text">${t('coupon.eventCta', { name: platformName(offer.pid) })}</span><small>${t('coupon.eventCtaUnclaimed', { n: unclaimed })}</small></button>`
        : `<div class="all-claimed-note" data-testid="all-claimed-note">${t('coupon.eventAllClaimed', { month: state.eventMonth, name: platformName(offer.pid) })}</div>`}
    </div>`;
  }

  /* 공용 수동 쿠폰 선택기 — 상세(가격비교)와 장바구니 상품 행 패널 양쪽에서 사용합니다. */
  function couponSlotRowsHtml(product, offer, lineAmount, opts = {}) {
    const context = opts.context || 'detail';
    const qty = opts.qty || 1;
    const pr = opts.pr || offerQuote(product, offer, qty).pr;
    const list = couponListWithStatus(product, offer, lineAmount);
    if (!list.length) return '';
    const platformName = PLATFORMS[offer.pid].name;
    const maxPicks = pr.maxCombo.picks || {};
    let html = '';
    for (const slot of COUPON_SLOT_ORDER) {
      const items = list.filter((c) => c.slot === slot);
      if (!items.length) continue;
      const applied = pr.applied[slot];
      html += `<div class="coupon-slot" data-testid="coupon-slot" data-slot="${slot}">
        <div class="coupon-slot-head"><span>${t('coupon.slot.' + slot)}</span><small>${t('coupon.slotHint.' + slot)}</small></div>`;
      for (const c of items) {
        const selected = !!(applied && applied.id === c.id);
        const isMaxPick = maxPicks[slot] === c.id;
        const rule = couponRuleText(c);
        if (!c.ok && c.code === 'unclaimed') {
          if (context === 'cart') {
            html += `<div class="coupon-item locked cart-claimable" data-testid="locked-coupon" data-coupon-id="${c.id}" data-slot="${slot}" data-coupon-kind="${c.kind}">
              <span class="lock-ico">🔒</span>
              <span class="locked-info"><b>${c.label}</b><small>${rule}</small><span class="coupon-reason" data-testid="coupon-reason">${t('coupon.unclaimed')}</span></span>
              <button type="button" class="coupon-mini-claim" data-action="claim-coupon-cart" data-cid="${c.id}" data-id="${product.id}" data-pid="${offer.pid}" data-testid="cart-coupon-claim-btn">${t('coupon.choose')}</button>
            </div>`;
          } else {
            html += `<div class="coupon-item locked" data-testid="locked-coupon" data-coupon-id="${c.id}" data-slot="${slot}" data-coupon-kind="${c.kind}"><span class="lock-ico">🔒</span><span class="locked-info"><b>${c.label}</b><small>${rule ? `${rule} · ` : ''}${t('coupon.unclaimedAt', { name: platformName })}</small></span></div>`;
          }
          continue;
        }
        if (!c.ok) {
          html += `<button type="button" class="coupon-item disabled" data-testid="coupon-item" data-coupon-id="${c.id}" data-slot="${slot}" data-slot-test="${slot}" data-kind="${c.kind}" data-applicable="false" data-reason="${escHtml(c.reason)}" data-selected="false" disabled>
            <span class="checkbox">✕</span>
            <span class="coupon-info">
              <span class="coupon-title">${c.label}<span class="coupon-tag tag-${c.kind}">${c.tag || c.kind}</span></span>
              <span class="coupon-sub">${rule}</span>
              <span class="coupon-reason" data-testid="coupon-reason">${c.reason}</span>
            </span>
            <span class="coupon-saving">${c.reason}</span>
          </button>`;
          continue;
        }
        const saveTxt = `-${won(c.amount)}`;
        html += `<button type="button" class="coupon-item ${selected ? 'checked' : ''} ${isMaxPick && !selected ? 'max-hint' : ''}" data-action="toggle-coupon-pick" data-cid="${c.id}" data-id="${product.id}" data-pid="${offer.pid}" data-slot="${slot}" data-testid="coupon-item" data-coupon-id="${c.id}" data-slot-test="${slot}" data-kind="${c.kind}" data-applicable="true" data-selected="${selected}" data-amount="${c.amount}" data-max-pick="${isMaxPick}">
          <span class="checkbox">${selected ? '✓' : ''}</span>
          <span class="coupon-info">
            <span class="coupon-title">${c.label}<span class="coupon-tag tag-${c.kind}">${c.tag || c.kind}</span>${isMaxPick ? `<span class="coupon-tag tag-max">${t('coupon.maxCombo')}</span>` : ''}</span>
            <span class="coupon-sub">${rule}</span>
          </span>
          <span class="coupon-saving">${selected ? saveTxt : `${saveTxt} ${t('coupon.apply')}`}</span>
        </button>`;
      }
      html += `</div>`;
    }
    return html;
  }

  /* '내가 고른 조합 vs 최대 가능 조합' 피드백 — 최대 조합 달성 시 도파민 배지 */
  function comboFeedbackHtml(product, offer, pr) {
    const max = pr.maxCombo || { amount: 0, labels: [] };
    const owned = allCouponsForOffer(product, offer).filter(isCouponOwned).length;
    if (max.amount <= 0) {
      return `<div class="combo-feedback idle" data-testid="combo-feedback" data-max="0" data-current="${pr.discounts}" data-max-hit="false">${owned ? t('coupon.comboIdleOwned') : t('coupon.comboIdle')}</div>`;
    }
    if (pr.isMaxCombo) {
      return `<div class="combo-feedback max" data-testid="combo-feedback" data-max="${max.amount}" data-current="${pr.discounts}" data-max-hit="true">${t('coupon.comboMax', { amount: won(pr.discounts) })}</div>`;
    }
    return `<div class="combo-feedback hint" data-testid="combo-feedback" data-max="${max.amount}" data-current="${pr.discounts}" data-max-hit="false">${t('coupon.comboHint', { max: won(max.amount), diff: won(max.amount - pr.discounts), cur: won(pr.discounts) })}</div>`;
  }

  function couponListHtml(product, offer) {
    if (!platformCouponsFor(offer.pid).length) return '';
    const pr = offerQuote(product, offer).pr;
    return `${couponSlotRowsHtml(product, offer, offer.price, { context: 'detail', pr })}${comboFeedbackHtml(product, offer, pr)}`;
  }

  /* v13: 몰 판매 페이지 전용 추가 쿠폰 다운로드 섹션 — 누르면 발급과 동시에 최종 결제금액에 즉시 반영 */
  function mallExclusiveCouponHtml(product, offer) {
    const c = mallCouponFor(product, offer);
    if (!c) return '';
    const p = PLATFORMS[offer.pid];
    const claimed = isCouponClaimed(c.id);
    const pick = getCouponPick(product.id, offer.pid);
    const applied = claimed && pick.mall === c.id;
    const amount = calcCouponAmount(c, offer.price);
    const rule = c.type === 'percent'
      ? t('mall.couponRulePercent', { max: won(c.maxDiscount) })
      : t('mall.couponRuleFixed');
    let btnLabel;
    if (!claimed) btnLabel = t('mall.couponDl', { label: c.shortLabel });
    else if (applied) btnLabel = t('mall.couponAppliedBtn');
    else btnLabel = t('mall.couponApplyBtn');
    const stateTxt = !claimed
      ? t('mall.couponStatusBefore')
      : applied ? t('mall.couponStatusApplied', { amount: won(amount) })
      : t('mall.couponStatusClaimed');
    return `<div class="mec-card" data-testid="mall-coupon-item" data-coupon-id="${c.id}" data-coupon-kind="${c.kind}" data-coupon-type="${c.type}" data-coupon-value="${c.value}" data-claimed="${claimed}" data-applied="${applied}" data-amount="${amount}" style="--pc:${p.color};--pcs:${p.soft};--pd:${p.dark}">
      <div class="mec-head">
        <span class="mec-badge">MALL ONLY</span>
        <h3>${t('mall.couponTitle', { name: platformName(offer.pid) })}</h3>
      </div>
      <div class="mec-ticket">
        <div class="mec-ticket-left"><strong>${c.shortLabel}</strong><small>${rule}</small></div>
        <div class="mec-ticket-right">-${won(amount)}</div>
      </div>
      <p class="mec-desc">${t('mall.couponDesc')}</p>
      <button type="button" class="mec-claim-btn ${claimed ? 'claimed' : ''} ${applied ? 'applied' : ''}" data-action="claim-mall-coupon" data-id="${product.id}" data-pid="${offer.pid}" data-testid="mall-coupon-claim-btn" aria-pressed="${applied}">${btnLabel}</button>
      <div class="mec-status" data-testid="mall-coupon-status">${stateTxt}</div>
    </div>`;
  }

  function secretCouponHtml(product, offer, cs) {
    if (cs && cs.secretUnlocked) {
      return `<div class="secret-coupon unlocked" data-testid="secret-coupon-unlocked">${t('coupon.secretUnlocked')}</div>`;
    }
    return `<div class="secret-coupon-cta" data-testid="secret-coupon-cta">
      <div class="sc-cta-info">
        <strong>${t('coupon.secretTitle')}</strong>
        <small>${t('coupon.secretDesc')}</small>
      </div>
      <button type="button" class="reward-btn" data-action="reward-secret" data-id="${product.id}" data-testid="reward-coupon-btn">${t('coupon.secretBtn')}</button>
    </div>`;
  }

  /* v20: 상품 상세(가격비교·몰 판매 페이지)의 '결제 금액 요약' 카드(정가·몰가·쿠폰·카드 할인·혜택 N개·무료배송 게이지)는
     장바구니와 기능이 겹쳐 삭제 — 하단 1줄 초슬림 결제 바(최종가 + 장바구니 + 결제하기)와 쿠폰 적용 아코디언만 유지한다.
     v23: 표시 금액은 offerQuote().final (쿠폰 적용가 + 배송비, 배송비 포함 최종 결제금액) */
  function bottomSummaryHtml(product, offer, q, bump) {
    return `
      <div class="slim-bar" data-testid="slim-checkout-bar" data-sale-price="${q.salePrice}" data-coupon-price="${q.couponPrice}" data-ship="${q.shipping}" data-final="${q.final}">
        <div class="final-price ${bump ? 'bump' : ''}" id="final-price" data-testid="final-price" data-value="${q.final}" role="status" aria-label="${t('detail.finalAria', { amount: won(q.final) })}">${num(q.final)}<span>${t('unit.won')}</span></div>
        <button class="slim-cart-btn" data-action="add-cart" data-id="${product.id}" data-pid="${offer.pid}" data-testid="detail-add-cart-btn">${t('detail.addCart')}</button>
        <button class="slim-pay-btn" data-action="open-pay" data-testid="checkout-btn">${t('detail.checkout')}</button>
      </div>`;
  }

  function updateDetailAll(opts = {}) {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    if (!product) return;
    const offer = getOffer(product, d.pid) || product.offers[0];
    const compareEl = document.getElementById('compare-body');
    const mallHeadEl = document.getElementById('mall-head');
    if (!compareEl && !mallHeadEl) return;

    const oldFinalEl = document.getElementById('final-price');
    const oldFinal = oldFinalEl ? Number(oldFinalEl.dataset.value) : null;

    const { entries, winnerPid } = computeOfferEntries(product);
    /* v23: 현재 선택된 몰의 모든 가격을 offerQuote() 하나로 통일 */
    const q = offerQuote(product, offer);
    const pr = q.pr;
    const isExclusive = productIsExclusive(product);
    if (compareEl) {
      compareEl.innerHTML = compareRowsHtml(product, entries, winnerPid);
      const noteEl = document.getElementById('compare-note');
      if (noteEl) {
        const shipNote = q.freeShipping
          ? t('compare.shipFree', { name: platformName(offer.pid), threshold: won(q.freeThreshold) })
          : t('compare.shipPaid', { name: platformName(offer.pid), ship: won(q.shipping), rest: won(q.remainingForFree), threshold: won(q.freeThreshold) });
        const guide = t('compare.guide');
        noteEl.innerHTML = t(isExclusive ? 'compare.noteExclusive' : 'compare.note', { guide, ship: shipNote });
      }
      const goBtn = document.getElementById('go-mall-sale-btn');
      if (goBtn) {
        goBtn.setAttribute('data-pid', offer.pid);
        goBtn.innerHTML = t('compare.goMall', { name: platformName(offer.pid) });
      }
    }
    if (mallHeadEl) mallHeadEl.innerHTML = mallHeadHtml(offer, q);
    const csNow = getCState(product.id, offer);
    /* v17: 쿠폰 조합 기본 접힘 — 1줄 요약 행을 누르면 펼침 */
    const toggleEl = document.getElementById('coupon-toggle-wrap');
    if (toggleEl) toggleEl.innerHTML = couponToggleHtml(product, offer, pr);
    const collapseEl = document.getElementById('coupon-collapse');
    if (collapseEl) {
      collapseEl.innerHTML = state.detailCouponsOpen ? `
        <div id="coupon-find">${couponIssueHtml(product, offer)}</div>
        <div id="secret-coupon-box">${secretCouponHtml(product, offer, csNow)}</div>
        <div class="coupon-label"><span>${t('coupon.mine')}</span><span>${t('coupon.mineSub')}</span></div>
        <div class="coupon-list" id="coupon-list">${couponListHtml(product, offer)}</div>` : '';
    }
    const mecEl = document.getElementById('mall-exclusive-coupon');
    if (mecEl) mecEl.innerHTML = mallExclusiveCouponHtml(product, offer);
    const infoWrapEl = document.getElementById('detail-info-card-wrap');
    if (infoWrapEl) infoWrapEl.innerHTML = detailLiveInfoHtml(product, offer, d);

    const bump = oldFinal !== null && oldFinal !== q.final;
    const bottomEl = document.getElementById('detail-bottom');
    if (bottomEl) bottomEl.innerHTML = bottomSummaryHtml(product, offer, q, bump);
    /* v23: 상단 가격 블록의 가격 데이터 속성도 offerQuote() 값으로 동기화(쿠폰 선택·해제 시) */
    const priceBlockEl = document.querySelector('#detail-layer [data-testid="detail-price-block"]');
    if (priceBlockEl) {
      priceBlockEl.dataset.msrp = String(q.msrp);
      priceBlockEl.dataset.salePrice = String(q.salePrice);
      priceBlockEl.dataset.rate = String(q.rate);
      priceBlockEl.dataset.discount = String(q.discount);
      priceBlockEl.dataset.couponPrice = String(q.couponPrice);
      priceBlockEl.dataset.maxDiscount = String(q.maxDiscount);
      priceBlockEl.dataset.maxPrice = String(q.maxPrice);
      priceBlockEl.dataset.ship = String(q.shipping);
      priceBlockEl.dataset.final = String(q.final);
      priceBlockEl.dataset.maxFinal = String(q.maxFinal);
    }

    const rs = getMallReviewSummary(offer.pid, product);
    const ratingEl = document.getElementById('detail-rating');
    if (ratingEl && rs) {
      ratingEl.innerHTML = `<b data-testid="detail-rating-score">★ ${rs.avg.toFixed(1)}</b><span class="dr-sep">·</span><span data-testid="detail-rating-count">${t('detail.reviewCount', { n: num(rs.count) })}</span><span class="dr-arrow">›</span>`;
    }
    if (document.getElementById('review-root')) renderReviewRoot();
    wireDetailDescImage(product);

    state.popCouponIds = new Set();

    if (opts.notifyReversal && opts.prevWinnerPid && winnerPid !== opts.prevWinnerPid) {
      const winEntry = entries.find((e) => e.offer.pid === winnerPid);
      setTimeout(() => {
        toast(`👑 최종 1위 역전! ${PLATFORMS[winnerPid].name} ${won(winEntry.pr.final)}이 제일 싸요!`, 'crown');
      }, opts.toastDelay ?? 720);
    }
  }

  function selectOffer(pid) {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    const offer = getOffer(product, pid);
    if (!offer) return;
    d.pid = offer.pid;
    getCState(product.id, offer);
    updateDetailAll({});
  }


  /* 수동 쿠폰 선택/해제 — 슬롯당 1장만 선택되며, 다른 쿠폰을 누르면 그 슬롯에서 교체됩니다. */
  function toggleCouponPick(productId, pid, cid, slot) {
    const product = findProduct(productId);
    if (!product) return;
    const offer = getOffer(product, pid);
    if (!offer) return;
    const detailOpen = !!(state.detail && state.detail.productId === productId && state.detail.pid === pid);
    const inCart = !detailOpen && state.tab === 'cart';
    let qty = 1;
    if (inCart) {
      const bucket = cartBucket(pid);
      const row = bucket.find((x) => x.productId === productId);
      qty = row ? Math.max(1, Number(row.qty) || 1) : 1;
    }
    const cs = getCState(product.id, offer);
    const beforePr = calcOfferPricing(offer, cs, product, qty);
    const pick = getCouponPick(product.id, pid);
    const coupons = allCouponsForOffer(product, offer);
    const target = coupons.find((c) => c.id === cid);
    if (!target || couponSlotOf(target) !== slot) return;
    const lineAmount = offer.price * qty;
    if (pick[slot] !== cid && !couponEligibility(target, product, lineAmount).ok) return;
    const prevWinner = computeOfferEntries(product).winnerPid;
    pick[slot] = pick[slot] === cid ? null : cid;
    persist();
    const afterPr = calcOfferPricing(offer, cs, product, qty);
    if (detailOpen) updateDetailAll({});
    else if (inCart) renderCartKeepOpen();
    else refreshMainKeepScroll();
    if (afterPr.isMaxCombo && !beforePr.isMaxCombo) {
      burstConfetti(14);
      toast(`🏆 최대 할인 조합 달성! -${won(afterPr.discounts)}`, 'crown');
    }
    if (detailOpen) {
      const newWinner = computeOfferEntries(product).winnerPid;
      if (newWinner !== prevWinner) {
        const winEntry = computeOfferEntries(product).entries.find((e) => e.offer.pid === newWinner);
        setTimeout(() => toast(`👑 최종 1위 역전! ${PLATFORMS[newWinner].name} ${won(winEntry.pr.final)}이 제일 싸요!`, 'crown'), 260);
      }
    }
  }

  /* v13: 몰 판매 페이지 전용 쿠폰 다운로드(발급) + 즉시 적용 / 해제 */
  function claimMallCoupon(productId, pid) {
    const product = findProduct(productId);
    const offer = product ? getOffer(product, pid) : null;
    const c = mallCouponFor(product, offer);
    if (!c) return;
    const pick = getCouponPick(product.id, pid);
    const wasClaimed = isCouponClaimed(c.id);
    const wasApplied = wasClaimed && pick.mall === c.id;
    let msg = '';
    if (!wasClaimed) {
      state.claimedCoupons[c.id] = true;
      pick.mall = c.id;
      msg = `🎟️ ${c.label} 다운로드 완료! 결제 금액에 즉시 적용됐어요`;
    } else if (wasApplied) {
      pick.mall = null;
      msg = `🎟️ ${c.label} 적용을 해제했어요`;
    } else {
      pick.mall = c.id;
      msg = `🎟️ ${c.label} 적용! 최종 결제금액이 바로 할인됐어요`;
    }
    persist();
    if (state.detail) updateDetailAll({});
    else if (state.tab === 'cart' && !state.detail) renderCartKeepOpen();
    if (wasClaimed && wasApplied) { toast(msg, 'info'); }
    else { burstConfetti(12); toast(msg, 'success'); }
  }

  function toggleWish(id) {
    const idx = state.wishlist.indexOf(id);
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
      persist();
      return false;
    }
    state.wishlist.push(id);
    persist();
    return true;
  }

  /* ============================================================
     SANGSSANG PAY
     ============================================================ */
  function openPay() {
    const d = state.detail;
    if (!d || state.finding) return;
    const product = findProduct(d.productId);
    const offer = getOffer(product, d.pid);
    if (!offer) return;
    /* v25: 배송지 미등록 시 결제창 대신 배송지 등록 모달 → 저장 후 결제창 재개 */
    if (!requireShippingAddress({ type: 'pay' })) return;
    state.pay = { productId: product.id, pid: offer.pid, successOrder: null };
    renderPay();
  }

  function closePay() {
    state.pay = null;
    hideLayer('pay-layer');
  }

  function renderPay() {
    const pay = state.pay;
    if (!pay) {
      hideLayer('pay-layer');
      return;
    }
    const product = findProduct(pay.productId);
    const offer = getOffer(product, pay.pid);
    if (!product || !offer) {
      state.pay = null;
      hideLayer('pay-layer');
      return;
    }
    let bodyHtml = '';
    if (pay.successOrder) {
      const o = pay.successOrder;
      bodyHtml = `
        <div class="pay-body">
          <div class="pay-success" data-testid="pay-success">
            <div class="success-check">✓</div>
            <h2>${t('pay.done')}</h2>
            <div class="success-amount" data-testid="success-amount">${won(o.final)}</div>
            <div class="success-save" data-testid="success-save">${t('pay.saved', { amount: won(o.savings), rate: o.rate })}</div>
            <div class="pay-metric" style="text-align:left">
              <div class="pay-metric-head"><span>${t('pay.monthSpent')}</span><strong data-testid="spent-ratio">${o.spentRatio}%</strong></div>
              <div class="pay-meter"><i style="width:${Math.min(100, o.spentRatio)}%"></i></div>
              <small>${t('pay.monthLeft', { income: won(o.monthlyIncome), spent: won(o.spentAfter), balance: won(state.balance) })}</small>
            </div>
            <div class="success-receipt-mini">${t('pay.orderLine', { id: o.id, platform: platformName(o.platform) })}</div>
            <div class="success-actions">
              <button class="primary-btn track-success-btn" data-action="pay-track" data-id="${o.id}" data-testid="pay-track-btn">${t('pay.viewMap')}</button>
              <button class="ghost-btn" data-action="pay-go-orders" data-testid="go-orders-btn">${t('pay.viewOrders')}</button>
              <button class="ghost-btn" data-action="close-all" data-testid="continue-shopping-btn">${t('pay.continue')}</button>
            </div>
          </div>
        </div>`;
    } else {
      /* v23: 결제창도 offerQuote() 단일 공급원의 같은 값 */
      const q = offerQuote(product, offer);
      const pr = q.pr;
      const savings = Math.max(0, product.msrp - pr.subtotal);
      const rate = Math.max(0, Math.round((1 - pr.subtotal / product.msrp) * 100));
      const baseIncome = state.monthlyIncome || 0;
      const submitted = state.spentThisMonth + q.final;
      const afterRatio = baseIncome > 0 ? Math.round((submitted / baseIncome) * 100) : 0;
      const insufficient = state.balance < q.final;
      const shortfall = q.final - state.balance;
      const afterBalance = state.balance - q.final;
      const linesHtml = pr.lines.map((l) => `<div class="minus"><span>${l.label}</span><span>-${won(l.amount)}</span></div>`).join('');
      bodyHtml = `
        <div class="pay-body" id="pay-body" data-sale-price="${q.salePrice}" data-coupon-price="${q.couponPrice}" data-ship="${q.shipping}" data-final="${q.final}">
          <div class="pay-amount-box">
            <div class="pay-merchant">${product.name} · ${platformName(offer.pid)}</div>
            <div class="pay-amount" data-testid="pay-amount" data-value="${q.final}">${won(q.final)}</div>
            <div class="pay-save-pill">${t('pay.saved', { amount: won(savings), rate })}</div>
          </div>
          ${payAddressHtml()}
          <div class="pay-breakdown">
            ${colorOptionLabel(product) ? `<div data-testid="pay-option"><span>${t('pay.option')}</span><span>${colorOptionLabel(product)}</span></div>` : ''}
            <div><span>${t('pay.basePrice', { name: platformName(offer.pid) })}</span><span data-testid="pay-base-price" data-value="${q.salePrice}">${won(q.salePrice)}</span></div>
            <div><span>${t('pay.shipping')} <small>${t('pay.shipFreeOver', { amount: won(q.freeThreshold) })}</small></span><span data-testid="pay-shipping" data-value="${q.shipping}">${q.shipping ? won(q.shipping) : t('pay.freeZero')}</span></div>
            ${q.freeShipping ? '' : `<div class="pay-ship-guide" data-testid="pay-free-ship-guide">${t('pay.freeGuide', { rest: `<b>${won(q.remainingForFree)}</b>`, ship: won(q.shipping) })}</div>`}
            ${linesHtml}
            <div class="total"><span>${t('pay.totalDiscount', { n: pr.lines.length })}</span><span>-${won(q.discount)}</span></div>
          </div>
          <div class="pay-method">
            <span class="pay-method-icon">💳</span>
            <div>
              <strong>${t('pay.method')}</strong>
              <small>${t('pay.balanceAfter', { balance: won(state.balance), after: won(Math.max(0, afterBalance)) })}${insufficient ? t('pay.short', { amount: won(shortfall) }) : ''}</small>
            </div>
            <span class="pay-method-check">✓</span>
          </div>
          <div class="pay-metric">
            <div class="pay-metric-head"><span>${t('pay.afterRatio')}</span><strong data-testid="pay-after-ratio">${afterRatio}%</strong></div>
            <div class="pay-meter"><i style="width:${Math.min(100, afterRatio)}%"></i></div>
            <small>${t('pay.planned', { income: won(baseIncome), spent: won(submitted) })}</small>
          </div>
          ${insufficient ? `<div class="pay-warning" data-testid="pay-insufficient">${t('pay.insufficient', { amount: won(shortfall) })}</div>` : ''}
          <button class="pay-confirm-btn ${insufficient ? 'disabled' : ''}" data-action="${insufficient ? 'go-wallet-from-pay' : 'confirm-pay'}" data-testid="pay-confirm-btn">${insufficient ? t('pay.goWallet') : t('pay.payBtn', { amount: won(q.final) })}</button>
        </div>`;
    }

    const html = `
      <div class="modal-backdrop sheet-backdrop" data-action="close-pay"></div>
      <section class="pay-sheet" data-testid="pay-sheet">
        <div class="sheet-handle"></div>
        <header class="pay-header">
          <div class="pay-brand"><span class="pay-brand-mark">S</span>${t('pay.title')}</div>
          <button class="icon-btn" data-action="${pay.successOrder ? 'close-all' : 'close-pay'}" aria-label="${t('pay.close')}">✕</button>
        </header>
        ${bodyHtml}
      </section>`;
    showLayer('pay-layer', html);
  }

  function confirmPay() {
    if (!state.pay || state.pay.successOrder || state.paying) return;
    const product = findProduct(state.pay.productId);
    const offer = getOffer(product, state.pay.pid);
    const pr = offerQuote(product, offer).pr;
    if (state.balance < pr.final) {
      renderPay();
      return;
    }
    state.paying = true;
    const btn = document.querySelector('#pay-layer [data-action="confirm-pay"]');
    if (btn) {
      btn.classList.add('loading');
      btn.innerHTML = `<span class="btn-spinner"></span> ${t('pay.processing')}`;
    }
    setTimeout(() => {
      completePurchase(product, offer, pr);
    }, 760);
  }

  function completePurchase(product, offer, pr) {
    if (state.balance < pr.final) {
      state.paying = false;
      renderPay();
      return;
    }
    state.balance -= pr.final;
    state.spentThisMonth += pr.final;

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const seq = state.orders.length + 1;
    const order = {
      id: `SS-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${String(seq).padStart(4, '0')}`,
      createdAt: Date.now(),
      productId: product.id,
      name: product.name,
      brand: product.brand,
      img: product.img,
      category: product.category,
      optionName: colorOptionLabel(product),
      isAd: !!product.isAd,
      platform: offer.pid,
      platformName: PLATFORMS[offer.pid].name,
      msrp: product.msrp,
      basePrice: offer.price,
      shipping: pr.shipping,
      freeShipping: pr.freeShipping,
      freeThreshold: pr.freeThreshold,
      discounts: pr.discounts,
      discountLines: pr.lines.map((l) => ({ ...l })),
      final: pr.final,
      savings: Math.max(0, product.msrp - pr.subtotal),
      rate: Math.max(0, Math.round((1 - pr.subtotal / product.msrp) * 100)),
      monthlyIncome: state.monthlyIncome,
      spentAfter: state.spentThisMonth,
      spentRatio: state.monthlyIncome > 0 ? Math.round((state.spentThisMonth / state.monthlyIncome) * 100) : 0,
      method: '상상페이 머니',
      delivery: { progress: 0, at: Date.now(), speed: 1 }
    };
    order.delivery = newDeliveryState(order);
    state.orders.unshift(order);
    state.paying = false;
    state.pay.successOrder = order;
    persist();

    renderHeader();
    renderNav();
    refreshMainKeepScroll();
    renderPay();
    burstConfetti(38);
  }

  /* ============================================================
     WALLET / SALARY TAB
     ============================================================ */
  function renderWallet() {
    const c = state.career;
    const entry = careerEntry();
    const jobName = careerJobName(entry);
    const salary = careerSalaryForLevel(c.level);
    const ratio = salary > 0 ? Math.min(999, Math.round((state.spentThisMonth / salary) * 100)) : 0;
    const today = todayDateStr();
    const workedToday = c.lastWorkDate === today;
    const yest = dateStrAddDays(today, -1);
    const nextStreak = c.lastWorkDate === yest ? c.streak + 1 : 1;
    const isMax = c.level >= CAREER_MAX_LEVEL;
    const nextEntry = isMax ? null : careerEntry(c.level + 1);
    const raise = isMax ? 0 : careerRaiseForLevel(c.level);
    const nextSalary = isMax ? salary : careerSalaryForLevel(c.level + 1);
    const pct = isMax ? 100 : Math.min(100, Math.round((c.score / CAREER_POINTS_PER_LEVEL) * 100));
    const penalty = (c.lastPenalty && c.lastPenalty.date === today) ? c.lastPenalty : null;
    const paidThisMonth = c.lastMonthlyPayMonth === currentMonthKey();
    const histIcon = (type) => type === 'salary' || type === 'promotion' ? '💸' : type === 'work' ? '🪪' : type === 'overtime' ? '🌙' : type === 'bonus' ? '🎬' : type === 'delivery-skip' ? '🚚' : '💳';

    mainEl.innerHTML = `
      <section class="wallet-screen" data-testid="wallet-screen">
        <section class="career-card" data-testid="career-card" data-level="${c.level}" data-score="${c.score}" data-streak="${c.streak}" data-worked-today="${workedToday}" data-paid-month="${paidThisMonth}">
          <div class="cc-top">
            <span class="cc-kicker" data-testid="career-kicker">🪪 ${t('career.kicker', null, '가상 출근')}</span>
            <span class="cc-level" data-testid="career-level">Lv.${c.level}</span>
          </div>
          <div class="cc-job-row">
            <span class="cc-emoji" aria-hidden="true">${entry.emoji}</span>
            <div class="cc-job-text">
              <strong class="cc-job" data-testid="career-name">${escHtml(jobName)}</strong>
              <small class="cc-salary" data-testid="career-salary">${t('career.salary', { amount: won(salary) }, `월급 ${won(salary)}`)}</small>
            </div>
          </div>
          ${isMax
            ? `<div class="cc-next cc-max" data-testid="career-next">${t('career.maxLevel', null, '최고 레벨 달성 · 재벌')}</div>`
            : `<div class="cc-next" data-testid="career-next">${t('career.next', { raise: won(raise), name: escHtml(careerJobName(nextEntry)), salary: won(nextSalary) }, `다음 승진 +${won(raise)} → ${careerJobName(nextEntry)} · 월급 ${won(nextSalary)}`)}</div>`}
          <div class="cc-progress">
            <div class="cc-progress-head"><span>${t('career.scoreLabel', null, '출석 점수')}</span><strong data-testid="career-score">${isMax ? t('career.scoreMax', { score: c.score }, `${c.score}점 · 최고 레벨`) : t('career.scorePct', { score: c.score, max: CAREER_POINTS_PER_LEVEL, pct }, `${c.score} / ${CAREER_POINTS_PER_LEVEL}점 · ${pct}%`)}</strong></div>
            <div class="cc-bar" data-testid="career-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${CAREER_POINTS_PER_LEVEL}" aria-valuenow="${isMax ? CAREER_POINTS_PER_LEVEL : c.score}" data-pct="${pct}"><i data-testid="career-progress-fill" style="width:${pct}%"></i></div>
          </div>
          <div class="cc-meta">
            <span data-testid="career-streak">${t('career.streak', { n: c.streak }, `🔥 연속 출근 ${c.streak}일`)}</span>
            <span data-testid="career-today">${workedToday ? t('career.todayDone', null, '✅ 오늘 출근 완료') : t('career.todayPending', null, '⏳ 오늘 출근 전')}</span>
          </div>
          ${penalty ? `<div class="cc-penalty" data-testid="career-penalty">${t('career.absenceBadge', { days: penalty.missedDays, deducted: penalty.deducted }, `⚠️ 결근 ${penalty.missedDays}일 · 출석 점수 -${penalty.deducted}점`)}</div>` : ''}
          <div class="cc-actions">
            <button type="button" class="cc-work-btn" data-action="work-clock-in" data-testid="work-clock-in-btn" ${workedToday ? 'disabled' : ''}>${workedToday ? t('career.workDoneBtn', null, '✅ 오늘 출근 완료') : t('career.workBtn', { points: nextStreak }, `🪪 출근하기 · +${nextStreak}점`)}</button>
            <button type="button" class="cc-overtime-btn" data-action="work-overtime" data-testid="work-overtime-btn">${t('career.overtimeBtn', null, '🎬 야근 · 하루 더 출근 (광고 +5점)')}</button>
          </div>
          <p class="cc-adnote" data-testid="career-ad-note">${t('career.adNote', null, '광고는 출석 점수 +5점만 지급되며 월급·수당 등 돈은 지급되지 않아요.')}</p>
          <p class="cc-rules" data-testid="career-rules">${t('career.rules', null, '정식 출근은 하루 1회 · 연속 출근일수만큼 점수 적립 · 출석 30점마다 승진하고 승진한 직업의 월급을 즉시 1회 지급 · 월급은 한 달에 한 번만 · 결근 하루 -1점(0점 아래로 내려가지 않음)')}</p>
        </section>

        <div class="wallet-card" data-testid="wallet-card">
          <div class="wc-top"><span>상상페이 머니</span><span class="wc-month">${state.month}개월차</span></div>
          <div class="wc-balance" data-testid="wallet-balance">${won(state.balance)}</div>
          <div class="wc-row"><span>이번 달 월급 ${won(salary)}</span><span>${ratio}% 소진</span></div>
          <div class="wc-bar"><i style="width:${Math.min(100, ratio)}%"></i></div>
          <div class="wc-spent">이번 달 사용 ${won(state.spentThisMonth)} · 월급 기준 ${won(salary)}</div>
        </div>

        <div class="tab-title-row" style="margin-top:16px"><h2>${t('career.title', null, '내 커리어와 월급')}</h2><span>${t('career.sub', null, '출근으로만 승진해요')}</span></div>

        <div class="job-card" data-testid="job-card">
          <div class="job-head">
            <div class="job-emoji">${entry.emoji}</div>
            <div class="job-head-text">
              <div class="job-name" data-testid="job-name">${escHtml(jobName)}<span class="mini-badge" data-testid="job-level-badge">Lv.${c.level}</span></div>
              <div class="job-desc">${t('career.jobDesc', { salary: won(salary) }, `월급 ${won(salary)} · 출석 30점마다 승진`)}</div>
            </div>
          </div>
          <div class="job-net-row"><span>${t('career.salaryLabel', null, '월급')}</span><strong data-testid="net-salary">${won(salary)}</strong></div>
          <button class="salary-btn ${paidThisMonth ? 'is-paid' : ''}" data-action="receive-salary" data-testid="receive-salary-btn" ${paidThisMonth ? 'disabled' : ''}>${paidThisMonth ? t('career.monthlyDoneBtn', null, '✅ 이번 달 월급 지급 완료') : t('career.monthlyBtn', { amount: won(salary) }, `💸 이번 달 월급 받기 · +${won(salary)}`)}</button>
          <p class="mp-note" data-testid="career-monthly-note">${t('career.monthlyNote', null, '월급은 한 달에 한 번만 지급돼요 · 승진하면 새 직업 월급이 즉시 1회 지급돼요')}</p>
        </div>

        <div class="payslip" data-testid="payslip">
          <div class="payslip-title">급여명세서 <span>가상 커리어 월급</span></div>
          <div class="payslip-row"><span>기본급 (월급)</span><strong data-testid="gross-salary">${won(salary)}</strong></div>
          <div class="tax-free-note">🌿 가상 커리어 월급은 세금·4대보험 공제가 없는 가상 금액이에요. 승진하면 새 직업의 월급이 즉시 1회 지급됩니다.</div>
          <div class="payslip-total"><span>실수령액 (월급)</span><strong>${won(salary)}</strong></div>
        </div>

        <section class="career-ladder-card" data-testid="career-ladder" data-open="${state.careerOpen ? 'true' : 'false'}">
          <button type="button" class="cl-toggle" data-action="toggle-career-ladder" data-testid="career-ladder-toggle" aria-expanded="${state.careerOpen ? 'true' : 'false'}" aria-label="${t('career.ladderAria', null, '커리어 계급도 펼치기/접기')}">
            <span class="cl-toggle-title">🏆 ${t('career.ladderTitle', null, '커리어 계급도')}</span>
            <span class="cl-toggle-sub">${t('career.ladderSub', { total: CAREER_LADDER.length, level: c.level }, `전체 ${CAREER_LADDER.length}단계 · 현재 Lv.${c.level}`)}</span>
            <span class="cl-chevron" aria-hidden="true">${state.careerOpen ? '▾' : '▸'}</span>
          </button>
          <ol class="cl-list ${state.careerOpen ? 'open' : ''}" data-testid="career-ladder-list">
            ${CAREER_LADDER.map((e) => {
              const cls = e.level === c.level ? 'current' : (e.level < c.level ? 'passed' : '');
              return `<li class="cl-item ${cls}" data-testid="career-ladder-item" data-level="${e.level}" data-job="${e.id}">
                <span class="cl-lv">Lv.${e.level}</span>
                <span class="cl-emoji" aria-hidden="true">${e.emoji}</span>
                <span class="cl-name">${escHtml(careerJobName(e))}</span>
                <span class="cl-sal">${won(e.salary)}</span>
                ${e.level === c.level ? `<span class="cl-now">${t('career.currentBadge', null, '현재')}</span>` : ''}
              </li>`;
            }).join('')}
          </ol>
        </section>

        <section class="wallet-ledger" data-testid="wallet-ledger">
          <div class="tab-title-row" style="margin-top:16px"><h2>상상페이 입출금 내역</h2><span>${state.walletHistory.length}건</span></div>
          ${state.walletHistory.length
            ? state.walletHistory.slice(0, 12).map((h) => `<div class="ledger-item" data-testid="wallet-history-item" data-type="${h.type}"><span class="li-icon">${histIcon(h.type)}</span><span class="li-body"><strong>${escHtml(h.label)}</strong><small>${fmtDate(h.at)} · 잔액 ${won(h.balanceAfter)}</small></span><span class="li-amount ${h.amount >= 0 ? 'plus' : 'minus'}">${h.amount >= 0 ? '+' : '-'}${won(Math.abs(h.amount))}</span></div>`).join('')
            : '<div class="ledger-empty" data-testid="wallet-history-empty">아직 상상페이 입출금 내역이 없어요.</div>'}
        </section>
        <p class="wallet-tip">※ 가상 커리어 월급은 세금·4대보험 공제가 없는 가상 금액이며, 월급은 한 달에 한 번만 지급돼요. 출근과 광고 야근은 출석 점수만 올리고 돈은 지급되지 않아요. '이번 달 월급 받기'를 누르면 월차가 넘어가고 이번 달 사용액이 초기화돼요.</p>
        <div class="catalog-meta wallet-catalog-meta" data-testid="catalog-meta">
          <div class="catalog-meta-top">
            <span class="catalog-week"><i class="catalog-dot"></i>${CATALOG_META.weekLabel} 카탈로그</span>
            <span class="catalog-updated">${CATALOG_META.updatedAt} 업데이트</span>
          </div>
          <span class="catalog-note">${CATALOG_META.note}</span>
        </div>
        <p class="wallet-disclaimer" data-testid="disclaimer">본 앱의 모든 쇼핑몰·브랜드·결제는 가상 시뮬레이션입니다.</p>
        <button class="reset-link ${state.resetArmed ? 'armed' : ''}" data-action="reset-all" data-testid="reset-btn">${state.resetArmed ? '한 번 더 누르면 모든 가상 데이터가 초기화돼요' : '가상 데이터 초기화'}</button>
      </section>`;
  }

  /* v30: 월급은 한 달에 한 번만 지급 (lastMonthlyPayMonth YYYY-MM) */
  function receiveSalary() {
    const c = state.career;
    const mk = currentMonthKey();
    if (c.lastMonthlyPayMonth === mk) {
      toast(t('career.monthlyDoneToast', null, '이번 달 월급은 이미 지급됐어요 · 다음 달에 다시 받을 수 있어요'), 'info');
      return;
    }
    const amount = careerSalaryForLevel(c.level);
    const prev = state.month;
    c.lastMonthlyPayMonth = mk;
    state.month += 1;
    state.balance += amount;
    state.monthlyIncome = amount;
    state.spentThisMonth = 0;
    recordWalletHistory('salary', t('career.monthlyHistory', { month: state.month }, `💸 ${state.month}개월차 월급 입금`), amount);
    persistCareer();
    persist();
    renderHeader();
    renderNav();
    refreshMainKeepScroll();
    burstConfetti(18);
    toast(t('career.monthlyPaidToast', { amount: won(amount) }, `💸 이번 달 월급 ${won(amount)} 입금! (${prev}개월차 → ${state.month}개월차)`), 'success');
  }

  function handleReset() {
    if (!state.resetArmed) {
      state.resetArmed = true;
      if (state.tab === 'wallet') renderWallet();
      setTimeout(() => {
        if (state.resetArmed) {
          state.resetArmed = false;
          if (state.tab === 'wallet') renderWallet();
        }
      }, 4000);
      return;
    }
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* noop */ }
    /* v30: 커리어 상태도 함께 초기화 */
    try { localStorage.removeItem(CAREER_STORAGE_KEY); } catch (err) { /* noop */ }
    location.reload();
  }

  /* ============================================================
     CART (플랫폼별 분리 장바구니 · 합산 결제 · 배달비 정책)
     ============================================================ */
  const CART_PLATFORMS = [...PLATFORM_ORDER, 'lightning'];
  function cartBucket(pid) {
    if (!state.cart[pid] || !Array.isArray(state.cart[pid])) state.cart[pid] = [];
    return state.cart[pid];
  }
  function cartCount(pid = null) {
    const keys = pid ? [pid] : CART_PLATFORMS;
    let n = 0;
    for (const k of keys) {
      const list = state.cart[k];
      if (Array.isArray(list)) list.forEach((it) => { n += Math.max(0, Number(it.qty) || 0); });
    }
    return n;
  }
  function addToCart(productId, pid, qty = 1) {
    const product = findProduct(productId);
    if (!product) return;
    if (!pid || pid === 'dept' || product.isLuxury || !PLATFORMS[pid]) {
      toast('백화점 상품은 장바구니 대신 VIP 즉시 결제만 이용할 수 있어요', 'info');
      return;
    }
    const offer = getOffer(product, pid);
    if (!offer) {
      toast('이 플랫폼에서는 판매하지 않는 상품이에요', 'info');
      return;
    }
    const bucket = cartBucket(pid);
    const selColor = selectedColorOf(product);
    const found = bucket.find((x) => x.productId === productId);
    if (found) {
      found.qty = Math.min(99, (Number(found.qty) || 0) + qty);
      if (selColor) { found.colorSlug = selColor.slug; found.colorName = selColor.name; }
    } else {
      bucket.push({ productId, qty: Math.max(1, qty), ...(selColor ? { colorSlug: selColor.slug, colorName: selColor.name } : {}) });
    }
    state.cartPlatform = pid;
    persist();
    renderNav();
    refreshMainKeepScroll();
    burstConfetti(8);
    toast(`🛒 ${product.name}${selColor ? ` (${selColor.name})` : ''} · ${PLATFORMS[pid].name} 장바구니에 담았어요`, 'success');
  }
  function changeCartQty(pid, productId, delta) {
    const bucket = cartBucket(pid);
    const idx = bucket.findIndex((x) => x.productId === productId);
    if (idx < 0) return;
    const next = (Number(bucket[idx].qty) || 1) + delta;
    if (next <= 0) bucket.splice(idx, 1);
    else bucket[idx].qty = Math.min(99, next);
    persist();
    renderNav();
    refreshMainKeepScroll();
  }
  function removeCartItem(pid, productId) {
    const bucket = cartBucket(pid);
    const idx = bucket.findIndex((x) => x.productId === productId);
    if (idx < 0) return;
    bucket.splice(idx, 1);
    if (state.cartOpenCouponFor === productId) state.cartOpenCouponFor = null;
    persist();
    renderNav();
    refreshMainKeepScroll();
    toast('장바구니에서 삭제했어요', 'info');
  }

  /* 장바구니 가격: 상품 행마다 수동 선택한 쿠폰(기본 1 + 중복 1 + 카드 1)을 계산해 합산합니다.
     배달비·무료배송 기준은 쿠폰 할인 전 상품 합계(baseTotal) 기준으로 상세와 일관됩니다.
     v23: 라인 금액·할인·쿠폰 적용가 모두 offerQuote() 단일 공급원에서 파생 */
  function calcCartPricing(pid) {
    const bucket = cartBucket(pid);
    const items = [];
    let baseTotal = 0;
    let listTotal = 0;
    let discounts = 0;
    const agg = {};
    for (const it of bucket) {
      const product = findProduct(it.productId);
      const offer = product ? getOffer(product, pid) : null;
      if (!product || !offer) continue;
      const qty = Math.max(1, Number(it.qty) || 1);
      const lineQ = offerQuote(product, offer, qty);
      const linePr = lineQ.pr;
      const lineBase = lineQ.lineSale;
      const lineMsrp = lineQ.msrp * qty;
      const lineDiscount = lineQ.discount;
      const lineSubtotal = lineQ.couponPrice;
      baseTotal += lineBase;
      listTotal += lineMsrp;
      discounts += lineDiscount;
      for (const l of linePr.lines) {
        const key = `${l.slot}:${l.id}`;
        if (!agg[key]) agg[key] = { id: l.id, slot: l.slot, kind: l.kind, label: l.label, amount: 0, count: 0 };
        agg[key].amount += l.amount;
        agg[key].count += 1;
      }
      items.push({ productId: it.productId, qty, product, offer, lineQ, lineBase, lineMsrp, linePr, lineDiscount, lineSubtotal, colorSlug: it.colorSlug || '', colorName: it.colorName || '' });
    }
    discounts = Math.min(discounts, baseTotal);
    const subtotal = baseTotal - discounts;
    const lines = Object.values(agg);
    const ship = shippingFor(pid, baseTotal);
    return {
      pid, items, baseTotal, listTotal, subtotal, lines, discounts,
      shipping: ship.shipping, freeShipping: ship.free, freeThreshold: ship.freeThreshold,
      remainingForFree: ship.remaining, fee: ship.fee, final: subtotal + ship.shipping
    };
  }

  function renderCartKeepOpen() {
    const top = mainEl.scrollTop;
    renderCart();
    mainEl.scrollTop = top;
  }

  /* 장바구니 상품 행 안의 쿠폰 선택기 — 실시간 발급·선택 상태를 그대로 읽어 렌더링합니다. */
  function cartItemCouponHtml(it, pid) {
    const product = it.product;
    const offer = it.offer;
    const pr = it.linePr;
    const open = state.cartOpenCouponFor === product.id;
    const appliedN = pr.lines.length;
    const maxAmt = pr.maxCombo ? pr.maxCombo.amount : 0;
    /* v17: 쿠폰 요약 1줄 기본 접힘 — 누르면 기본+중복+카드 수동 조합 펼침 */
    const badge = pr.isMaxCombo ? t('cart.couponMax', { amount: won(pr.discounts) }) : appliedN ? t('cart.couponApplied', { amount: won(pr.discounts) }) : (maxAmt > 0 ? t('cart.couponUpTo', { amount: won(maxAmt) }) : t('cart.couponNone'));
    const totalCoupons = allCouponsForOffer(product, offer).length;
    const claimedN = allCouponsForOffer(product, offer).filter(isCouponOwned).length;
    return `<div class="ci-coupon-box" data-testid="cart-coupon-box">
      <button type="button" class="ci-coupon-toggle ${open ? 'open' : ''} ${pr.isMaxCombo ? 'is-max' : ''}" data-action="cart-toggle-coupons" data-id="${product.id}" data-pid="${pid}" data-testid="cart-coupon-toggle" data-applied="${appliedN}" data-max-hit="${pr.isMaxCombo}" aria-expanded="${open}">${t('cart.couponToggle', { badge })}<span class="ci-ct-count">${t('cart.couponIssued', { claimed: claimedN, total: totalCoupons })}</span><span class="ci-ct-arrow">${open ? '▲' : '▼'}</span></button>
      ${open ? `<div class="cart-coupon-panel" data-testid="cart-coupon-panel" data-id="${product.id}" data-pid="${pid}">
        <div class="ccp-head"><b>${product.name}</b><span>${t('cart.lineAmount', { amount: won(it.lineBase) })}${it.qty > 1 ? ` (${won(offer.price)} × ${it.qty})` : ''}</span></div>
        ${couponSlotRowsHtml(product, offer, it.lineBase, { context: 'cart', pr, qty: it.qty })}
        ${comboFeedbackHtml(product, offer, pr)}
        <button type="button" class="ccp-event-link" data-action="go-event-coupon" data-pid="${pid}" data-from="cart" data-testid="cart-panel-event-link">${t('cart.moreCoupons', { name: platformName(pid) })}</button>
      </div>` : ''}
    </div>`;
  }

  function renderCart() {
    let current = state.cartPlatform;
    if (!CART_PLATFORMS.includes(current)) current = CART_PLATFORMS[0];
    state.cartPlatform = current;
    const pricing = calcCartPricing(current);
    const totalCount = cartCount();
    const p = PLATFORMS[current];
    const platformCoupons = platformCouponsFor(current);
    const unclaimed = platformCoupons.filter((c) => !isCouponClaimed(c.id)).length;
    const tabsHtml = CART_PLATFORMS.map((pid) => {
      const pl = PLATFORMS[pid];
      const n = cartCount(pid);
      return `<button class="cart-platform-tab ${current === pid ? 'active' : ''}" data-action="select-cart-platform" data-pid="${pid}" data-testid="cart-platform-tab" data-pid-test="${pid}" style="--pc:${pl.color};--pcs:${pl.soft};--pcd:${pl.dark}">${platformLogoSvg(pid, 16)}<span>${platformName(pid)}</span>${n ? `<em class="cpt-badge" data-testid="cart-platform-badge">${n}</em>` : ''}</button>`;
    }).join('');
    let bodyHtml = '';
    if (!pricing.items.length) {
      bodyHtml = `<div class="empty-state" data-testid="cart-empty">
        <div class="empty-emoji">🛒</div>
        <h3>${t('cart.emptyTitle', { name: platformName(current) })}</h3>
        <p>${t('cart.emptyDesc')}</p>
        <button class="primary-btn" data-action="go-shop">${t('cart.goShop')}</button>
      </div>`;
    } else {
      const shipGuide = pricing.freeShipping
        ? `<div class="ship-guide free" data-testid="cart-ship-guide" data-free="true">${t('cart.shipFreeDone', { threshold: won(pricing.freeThreshold) })}</div>`
        : `<div class="ship-guide" data-testid="cart-ship-guide" data-free="false">${t('cart.shipGuide', { rest: `<b data-testid="cart-free-remaining">${won(pricing.remainingForFree)}</b>`, ship: won(pricing.shipping), threshold: won(pricing.freeThreshold) })}</div>`;
      bodyHtml = `
        <div class="cart-platform-head" data-testid="cart-platform-head"><span class="cph-name">${platformLogoSvg(current, 22)}<b>${platformName(current)}</b> ${t('cart.cartOf', { name: '' }).trim()}</span><span>${t('cart.headCount', { qty: pricing.items.reduce((s, x) => s + x.qty, 0), kinds: pricing.items.length })}</span></div>
        <div class="cart-items" data-testid="cart-items">
          ${pricing.items.map((it) => `<article class="cart-item ${it.lineDiscount > 0 ? 'has-discount' : ''}" data-testid="cart-item" data-id="${it.productId}" data-pid-test="${current}" data-qty="${it.qty}" data-sale-price="${it.offer.price}" data-line-base="${it.lineBase}" data-line-discount="${it.lineDiscount}" data-line-final="${it.lineSubtotal}">
            <div class="ci-main">
              <div class="ci-img"><img src="${it.product.img}" alt="${it.product.name}"></div>
              <div class="ci-info">
                <div class="ci-brand">${it.product.brand}</div>
                <div class="ci-name">${it.product.name}</div>
                ${it.colorName ? `<div class="ci-option" data-testid="cart-item-option">${t('detail.colorLabel', { name: it.colorName })}</div>` : ''}
                <div class="ci-price">${won(it.offer.price)}${it.product.exclusivePlatform === current ? `<em class="exclusive-mini">${t('cart.exclusive')}</em>` : ''}</div>
                <div class="ci-qty-row">
                  <div class="qty-stepper">
                    <button data-action="cart-qty" data-id="${it.productId}" data-pid="${current}" data-delta="-1" data-testid="cart-qty-minus" aria-label="${t('cart.qtyMinus')}">−</button>
                    <span data-testid="cart-qty">${it.qty}</span>
                    <button data-action="cart-qty" data-id="${it.productId}" data-pid="${current}" data-delta="1" data-testid="cart-qty-plus" aria-label="${t('cart.qtyPlus')}">+</button>
                  </div>
                  <button class="ci-remove" data-action="cart-remove" data-id="${it.productId}" data-pid="${current}" data-testid="cart-remove-btn">${t('cart.remove')}</button>
                </div>
              </div>
              <div class="ci-line-total-wrap">
                ${it.lineDiscount > 0 ? `<div class="ci-line-base" data-testid="cart-line-base"><s>${won(it.lineBase)}</s></div><div class="ci-line-discount" data-testid="cart-line-discount">-${won(it.lineDiscount)}</div>` : ''}
                <div class="ci-line-total" data-testid="cart-line-total">${won(it.lineSubtotal)}</div>
              </div>
            </div>
            ${cartItemCouponHtml(it, current)}
          </article>`).join('')}
        </div>
        <section class="cart-summary" data-testid="cart-summary">
          <div class="cs-row"><span>${t('cart.sumBase')}</span><span data-testid="cart-base-total">${won(pricing.baseTotal)}</span></div>
          ${pricing.lines.map((l) => `<div class="cs-row minus" data-testid="cart-discount-line" data-coupon-id="${l.id}"><span>${l.label}${l.count > 1 ? ` ×${l.count}` : ''}</span><span>-${won(l.amount)}</span></div>`).join('')}
          ${pricing.lines.length ? `<div class="cs-row discount"><span>${t('cart.sumDiscount')}</span><span data-testid="cart-discount-total">-${won(pricing.discounts)}</span></div>` : ''}
          <div class="cs-row"><span>${t('cart.sumShip')} <small>${t('cart.sumShipSmall', { name: platformName(current), threshold: won(pricing.freeThreshold) })}</small></span><span data-testid="cart-shipping">${pricing.freeShipping ? t('cart.freeZero') : won(pricing.shipping)}</span></div>
          ${shipGuide}
          <div class="cs-row total"><span>${t('cart.sumFinal')}</span><strong data-testid="cart-final-total">${won(pricing.final)}</strong></div>
          ${platformCoupons.length ? `<button class="cart-event-link" data-action="go-event-coupon" data-pid="${current}" data-from="cart" data-testid="cart-event-link">${unclaimed ? t('cart.eventLink', { name: platformName(current), n: unclaimed }) : t('cart.eventLinkDone', { name: platformName(current), n: platformCoupons.length })}</button>` : ''}
          <button class="cart-checkout-btn" data-action="open-cart-pay" data-testid="cart-checkout-btn">${t('cart.checkoutBtn', { name: platformName(current), amount: won(pricing.final) })}</button>
        </section>`;
    }
    /* v26: 상상페이 잔액은 장바구니 탭 본문에서만 표시 — 결제 가능/부족 여부는 현재 몰 장바구니 결제 금액과 연동 */
    const payShort = pricing.items.length > 0 && state.balance < pricing.final;
    const payBalanceHtml = `<div class="cart-pay-balance ${payShort ? 'is-short' : 'is-ok'}" data-testid="cart-pay-balance" data-enough="${payShort ? 'false' : 'true'}">
        <span class="cpb-logo">${payLogoSvg()}</span>
        <span class="cpb-label">${t('cart.payBalance')}</span>
        <strong class="cpb-amount" data-testid="cart-pay-balance-amount">${won(state.balance)}</strong>
        ${pricing.items.length > 0 ? `<span class="cpb-status" data-testid="cart-pay-balance-status">${payShort ? t('cart.payShort', { amount: won(pricing.final - state.balance) }) : t('cart.payEnough')}</span>` : ''}
      </div>`;
    mainEl.innerHTML = `<section class="cart-screen" data-testid="cart-screen">
      <div class="cart-head"><h2>${t('cart.title')}</h2><button type="button" class="cart-info-btn" data-action="toggle-cart-info" data-testid="cart-info-btn" aria-label="${t('cart.infoAria')}" aria-expanded="${!!state.cartInfoOpen}">ⓘ</button><span data-testid="cart-total-count">${t('cart.count', { n: totalCount })}</span></div>
      ${state.cartInfoOpen ? `<p class="cart-note" data-testid="cart-note">${t('cart.note')}</p>` : ''}
      ${payBalanceHtml}
      <div class="cart-platform-tabs" data-testid="cart-platform-tabs">${tabsHtml}</div>
      ${bodyHtml}
    </section>`;
  }

  function openCartPay() {
    const pricing = calcCartPricing(state.cartPlatform);
    if (!pricing.items.length) return;
    if (!requireShippingAddress({ type: 'cartPay' })) return;
    state.cartPay = { platform: state.cartPlatform, successOrder: null };
    renderCartPay();
  }
  function closeCartPay() {
    state.cartPay = null;
    hideLayer('pay-layer');
  }
  function renderCartPay() {
    const cp = state.cartPay;
    if (!cp) { hideLayer('pay-layer'); return; }
    const p = PLATFORMS[cp.platform];
    let bodyHtml = '';
    if (cp.successOrder) {
      const o = cp.successOrder;
      bodyHtml = `<div class="pay-body">
        <div class="pay-success" data-testid="cart-pay-success">
          <div class="success-check">✓</div>
          <h2>${t('pay.cartDone')}</h2>
          <div class="success-amount" data-testid="cart-success-amount">${won(o.final)}</div>
          <div class="success-save">🛒 ${platformName(o.platform)} · ${t('cart.headCount', { qty: o.cartItems.reduce((s, x) => s + x.qty, 0), kinds: o.cartItems.length })} · ${t('pay.shipping')} ${o.shipping ? won(o.shipping) : t('compare.free')}</div>
          <div class="pay-metric" style="text-align:left"><div class="pay-metric-head"><span>${t('pay.monthSpent')}</span><strong>${o.spentRatio}%</strong></div><div class="pay-meter"><i style="width:${Math.min(100, o.spentRatio)}%"></i></div><small>${t('pay.monthLeft', { income: won(o.monthlyIncome), spent: won(o.spentAfter), balance: won(state.balance) })}</small></div>
          <div class="success-receipt-mini">${t('pay.orderLine', { id: o.id, platform: platformName(o.platform) })}</div>
          <div class="success-actions">
            <button class="primary-btn" data-action="pay-go-orders" data-testid="cart-go-orders-btn">${t('pay.viewOrders')}</button>
            <button class="ghost-btn" data-action="close-all" data-testid="cart-continue-btn">${t('pay.continue')}</button>
          </div>
        </div>
      </div>`;
    } else {
      const pricing = calcCartPricing(cp.platform);
      if (!pricing.items.length) { state.cartPay = null; hideLayer('pay-layer'); return; }
      const insufficient = state.balance < pricing.final;
      const shortfall = pricing.final - state.balance;
      const afterBalance = state.balance - pricing.final;
      const baseIncome = state.monthlyIncome || 0;
      const submitted = state.spentThisMonth + pricing.final;
      const afterRatio = baseIncome > 0 ? Math.round((submitted / baseIncome) * 100) : 0;
      const itemsHtml = pricing.items.map((it) => `<div class="cart-pay-item"><span>${it.product.name} × ${it.qty}${it.colorName ? ` (${t('detail.colorLabel', { name: it.colorName })})` : ''}</span><span>${won(it.lineBase)}</span></div>`).join('');
      const linesHtml = pricing.lines.map((l) => `<div class="minus"><span>${l.label}</span><span>-${won(l.amount)}</span></div>`).join('');
      bodyHtml = `<div class="pay-body" id="cart-pay-body">
        <div class="pay-amount-box">
          <div class="pay-merchant">${t('pay.cartMerchant', { name: platformName(cp.platform), n: pricing.items.length })}</div>
          <div class="pay-amount" data-testid="cart-pay-amount">${won(pricing.final)}</div>
          <div class="pay-save-pill">${pricing.lines.length ? t('pay.savedCart', { amount: won(pricing.discounts) }) : ''}${t('pay.shipping')} ${pricing.shipping ? won(pricing.shipping) : t('compare.free')}</div>
        </div>
        ${payAddressHtml()}
        <div class="pay-breakdown cart-pay-breakdown" data-testid="cart-pay-breakdown">
          ${itemsHtml}
          <div><span>${t('cart.sumBase')}</span><span>${won(pricing.baseTotal)}</span></div>
          ${linesHtml}
          <div><span>${t('pay.shipping')} <small>${t('pay.shipFreeOver', { amount: won(pricing.freeThreshold) })}</small></span><span data-testid="cart-pay-shipping">${pricing.shipping ? won(pricing.shipping) : t('pay.freeZero')}</span></div>
          ${pricing.freeShipping ? '' : `<div class="pay-ship-guide" data-testid="cart-pay-free-ship-guide">${t('pay.freeGuide', { rest: `<b>${won(pricing.remainingForFree)}</b>`, ship: won(pricing.shipping) })}</div>`}
          <div class="total"><span>${t('pay.totalDiscount', { n: pricing.lines.length })}</span><span>-${won(pricing.discounts)}</span></div>
        </div>
        <div class="pay-method">
          <span class="pay-method-icon">💳</span>
          <div><strong>${t('pay.method')}</strong><small>${t('pay.balanceAfter', { balance: won(state.balance), after: won(Math.max(0, afterBalance)) })}${insufficient ? t('pay.short', { amount: won(shortfall) }) : ''}</small></div>
          <span class="pay-method-check">✓</span>
        </div>
        <div class="pay-metric"><div class="pay-metric-head"><span>${t('pay.afterRatio')}</span><strong>${afterRatio}%</strong></div><div class="pay-meter"><i style="width:${Math.min(100, afterRatio)}%"></i></div><small>${t('pay.planned', { income: won(baseIncome), spent: won(submitted) })}</small></div>
        ${insufficient ? `<div class="pay-warning" data-testid="cart-pay-insufficient">${t('pay.insufficientCart', { amount: won(shortfall) })}</div>` : ''}
        <button class="pay-confirm-btn ${insufficient ? 'disabled' : ''}" data-action="${insufficient ? 'go-wallet-from-pay' : 'confirm-cart-pay'}" data-testid="cart-pay-confirm-btn">${insufficient ? t('pay.goWallet') : t('pay.cartPayBtn', { name: platformName(cp.platform), amount: won(pricing.final) })}</button>
      </div>`;
    }
    const html = `<div class="modal-backdrop sheet-backdrop" data-action="close-cart-pay"></div>
      <section class="pay-sheet" data-testid="cart-pay-sheet">
        <div class="sheet-handle"></div>
        <header class="pay-header"><div class="pay-brand"><span class="pay-brand-mark">S</span>${t('pay.cartTitle')}</div><button class="icon-btn" data-action="${cp.successOrder ? 'close-all' : 'close-cart-pay'}" aria-label="${t('pay.close')}">✕</button></header>
        ${bodyHtml}
      </section>`;
    showLayer('pay-layer', html);
  }
  function confirmCartPay() {
    if (!state.cartPay || state.cartPay.successOrder || state.paying) return;
    const pid = state.cartPay.platform;
    const pricing = calcCartPricing(pid);
    if (!pricing.items.length) return;
    if (state.balance < pricing.final) { renderCartPay(); return; }
    state.paying = true;
    const btn = document.querySelector('#pay-layer [data-action="confirm-cart-pay"]');
    if (btn) btn.innerHTML = `<span class="btn-spinner"></span> ${t('pay.cartProcessing')}`;
    setTimeout(() => { completeCartPurchase(pid); }, 760);
  }
  function completeCartPurchase(pid) {
    if (!state.cartPay || state.cartPay.successOrder) { state.paying = false; return; }
    const pricing = calcCartPricing(pid);
    if (!pricing.items.length) { state.paying = false; return; }
    if (state.balance < pricing.final) { state.paying = false; renderCartPay(); return; }
    state.balance -= pricing.final;
    state.spentThisMonth += pricing.final;
    const first = pricing.items[0];
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const seq = state.orders.length + 1;
    const totalQty = pricing.items.reduce((s, x) => s + x.qty, 0);
    const order = {
      id: `SS-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${String(seq).padStart(4, '0')}`,
      createdAt: Date.now(),
      productId: first.productId,
      name: first.product.name + (pricing.items.length > 1 ? ` 외 ${pricing.items.length - 1}종` : ` × ${first.qty}`),
      brand: first.product.brand,
      img: first.product.img,
      category: first.product.category,
      isAd: false,
      isCartOrder: true,
      cartItems: pricing.items.map((it) => ({ productId: it.productId, name: it.product.name, brand: it.product.brand, img: it.product.img, qty: it.qty, unitPrice: it.offer.price, lineBase: it.lineBase, colorName: it.colorName || '' })),
      platform: pid,
      platformName: PLATFORMS[pid].name,
      msrp: pricing.listTotal,
      basePrice: pricing.baseTotal,
      shipping: pricing.shipping,
      freeShipping: pricing.freeShipping,
      freeThreshold: pricing.freeThreshold,
      discounts: pricing.discounts,
      discountLines: pricing.lines.map((l) => ({ ...l })),
      final: pricing.final,
      savings: Math.max(0, pricing.listTotal - pricing.subtotal),
      rate: Math.max(0, Math.round((1 - pricing.subtotal / pricing.listTotal) * 100)),
      monthlyIncome: state.monthlyIncome,
      spentAfter: state.spentThisMonth,
      spentRatio: state.monthlyIncome > 0 ? Math.round((state.spentThisMonth / state.monthlyIncome) * 100) : 0,
      method: '상상페이 머니',
      delivery: { progress: 0, at: Date.now(), speed: 1 }
    };
    order.delivery = newDeliveryState(order);
    state.orders.unshift(order);
    state.cart[pid] = [];
    state.paying = false;
    state.cartPay.successOrder = order;
    persist();
    renderHeader();
    renderNav();
    renderMain();
    renderCartPay();
    burstConfetti(34);
  }

  /* ============================================================
     ORDERS TAB
     ============================================================ */
  function orderCardHtml(order) {
    const stage = orderStage(order);
    const stageLabel = t(`orders.stage.${ORDER_STAGES[stage].key}`);
    const stagesHtml = ORDER_STAGES.map((s, i) => {
      const reached = i <= stage;
      const cls = `${reached ? 'reached' : ''} ${i === stage ? 'current' : ''}`;
      const line = i < ORDER_STAGES.length - 1 ? `<div class="stage-line ${i < stage ? 'reached' : ''}"></div>` : '';
      return `<div class="stage ${cls}" data-testid="order-stage" data-stage="${i}"><span>${s.icon}</span><small>${t(`orders.stage.${s.key}`)}</small></div>${line}`;
    }).join('');
    const optionText = order.isLuxury
      ? t('orders.vipLine', { before: order.vipTierBefore || 'CLASSIC', after: order.vipPromoted ? t('orders.vipPromoted', { after: order.vipTierAfter }) : '' })
      : order.isCartOrder
        ? `${t('orders.cartOption', { kinds: order.cartItems.length, qty: order.cartItems.reduce((s, x) => s + x.qty, 0) })}${order.cartItems.some((x) => x.colorName) ? ' · ' + order.cartItems.filter((x) => x.colorName).map((x) => `${x.name} ${x.colorName}`).join(', ') : ''}${order.discountLines && order.discountLines.length ? ' · ' + order.discountLines.map((l) => l.label).join(' + ') : ''}`
        : [order.optionName, order.discountLines && order.discountLines.length ? order.discountLines.map((l) => l.label).join(' + ') : t('orders.defaultBuy')].filter(Boolean).join(' · ');
    const discountRows = (order.discountLines || []).map((l) =>
      `<div class="receipt-row minus"><span>${l.label}</span><span>-${won(l.amount)}</span></div>`
    ).join('');
    const cartItemRows = order.isCartOrder && Array.isArray(order.cartItems)
      ? order.cartItems.map((it) => `<div class="receipt-row cart-receipt-item"><span>${it.name} × ${it.qty}${it.colorName ? ` · ${t('detail.colorLabel', { name: it.colorName })}` : ''}</span><span>${won(it.lineBase)}</span></div>`).join('')
      : '';
    return `<article class="order-card" data-testid="order-card" data-order-id="${order.id}">
      <div class="order-meta">
        <span>${fmtDate(order.createdAt)} · ${t('orders.orderNo')} <b>${order.id}</b></span>
        <span class="order-status-badge stage-${stage}" data-testid="order-status">${stageLabel}</span>
      </div>
      <div class="order-product">
        <img src="${order.img}" alt="${order.name}">
        <div class="op-info">
          <div class="op-mall">${platformLogoSvg(order.platform, 16)}${platformName(order.platform)}${order.isAd ? ` · ${t('orders.adProduct')}` : ''}${order.isLuxury ? ` · ${t('orders.vipSalon')}` : ''}${order.isCartOrder ? ` · ${t('orders.cartOrder')}` : ''}</div>
          <div class="op-name">${order.name}</div>
          <div class="op-opt">${optionText}</div>
        </div>
        <div class="op-price">${won(order.final)}<small>${t('orders.savedVsMsrp', { amount: won(order.savings) })}</small></div>
      </div>
      <div class="order-stages">${stagesHtml}</div>
      <button class="track-open-btn ${order.platform === 'dept' ? 'is-boutique' : order.platform === 'alibana' ? 'is-overseas' : ''}" data-action="open-tracking" data-id="${order.id}" data-testid="track-btn" aria-label="${t('orders.trackTitle', null, '실시간 배송 추적')}">
        <span class="tob-icon">${order.platform === 'dept' ? '🏛️' : order.platform === 'alibana' ? '✈️' : '🚚'}</span>
        <span class="tob-text"><strong data-testid="track-btn-title">${t('orders.trackTitle', null, '실시간 배송 추적')}</strong><small data-testid="track-btn-sub">${order.platform === 'dept' ? t('orders.trackKindBoutique', null, '🏛️ 화이트글러브 프리미엄') : order.platform === 'alibana' ? t('orders.trackKindOverseas', null, '✈️ 해외 직배송') : t('orders.trackKindDomestic', null, '🚚 국내 배송')} · ${t('orders.trackSub')}</small></span>
        <span class="tob-arrow">${t('orders.open')}</span>
      </button>
      <div class="receipt" data-testid="receipt">
        <div class="receipt-title">${t('orders.receipt')} <span>${t('orders.savedVsMsrp', { amount: won(order.savings) })} · ${order.rate}% ${t('common.discountPct')}</span></div>
        <div class="receipt-row"><span>${t('orders.receiptMsrp')}</span><span>${won(order.msrp)}</span></div>
        <div class="receipt-row"><span>${t('orders.receiptBase', { name: platformName(order.platform) })}</span><span>${won(order.basePrice)}</span></div>
        ${cartItemRows}
        <div class="receipt-row"><span>${t('orders.receiptShip')}</span><span>${order.shipping ? won(order.shipping) : t('cart.freeZero')}</span></div>
        ${discountRows}
        <div class="receipt-row final"><span>${t('orders.receiptFinal')}</span><span data-testid="receipt-final">${won(order.final)}</span></div>
        <div class="receipt-row paid"><span>${t('orders.receiptMethod')}</span><span>${t('pay.method')}</span></div>
        <div class="receipt-row"><span>${t('orders.receiptRatio')}</span><span>${order.spentRatio}%</span></div>
        <div class="receipt-note">${t('orders.receiptNote', { saved: won(order.savings), rate: order.rate })}</div>
      </div>
    </article>`;
  }

  /* v25: 주문내역 화면의 배송지 요약 카드 (고정 가상 도착지 선택 → 실제 등록 주소) */
  function orderAddressCardHtml() {
    const a = state.shippingAddress;
    const has = validShippingAddress(a);
    return `<section class="dest-setting orders-address-card" data-testid="dest-setting" data-has-address="${has}">
      <div class="oac-main">
        <span class="dest-setting-label">📍 ${t('orders.dest')}</span>
        ${has
          ? `<strong class="oac-road" data-testid="orders-address-road">${escHtml(a.roadAddress)}</strong>
             ${a.detailAddress ? `<small class="oac-detail" data-testid="orders-address-detail">${escHtml(a.detailAddress)}</small>` : ''}
             <small class="oac-meta">${a.zonecode ? `(${escHtml(a.zonecode)}) ` : ''}${Number(a.lat).toFixed(5)}, ${Number(a.lng).toFixed(5)}</small>`
          : `<small class="oac-empty" data-testid="orders-address-empty">${t('address.none')}</small>`}
      </div>
      <button type="button" class="oac-edit-btn" data-action="open-address-edit" data-testid="orders-address-edit-btn">${has ? t('address.edit') : t('address.register')}</button>
    </section>`;
  }

  function renderOrders() {
    if (!state.orders.length) {
      mainEl.innerHTML = `
        <section class="orders-screen" data-testid="orders-screen">
          <div class="orders-head"><h2>${t('orders.title')}</h2><span>${t('orders.countEmpty')}</span></div>
          ${orderAddressCardHtml()}
          <div class="empty-state">
            <div class="empty-emoji">🧾</div>
            <h3>${t('orders.emptyTitle')}</h3>
            <p>${t('orders.emptyDesc')}</p>
            <button class="primary-btn" data-action="go-shop">${t('orders.goShop')}</button>
          </div>
        </section>`;
      return;
    }
    mainEl.innerHTML = `
      <section class="orders-screen" data-testid="orders-screen">
        <div class="orders-head"><h2>${t('orders.title')}</h2><span>${t('orders.count', { n: state.orders.length })}</span></div>
        ${orderAddressCardHtml()}
        ${state.orders.map(orderCardHtml).join('')}
      </section>`;
  }

  function tickOrders() {
    if (state.tab !== 'orders' || !state.orders.length) return;
    if (state.detail || state.pay || state.vipPay || state.tracking || state.jobModal || state.adInfo) return;
    const sig = state.orders.map((o) => orderStage(o)).join(',');
    if (sig !== lastStageSig) {
      lastStageSig = sig;
      refreshMainKeepScroll();
    }
  }

  /* ============================================================
     v29: 배송지 등록·관리 — [주소 찾기] 버튼 하나 + Daum 우편번호 팝업 시트
           · 기본 화면: 읽기 전용 우편번호·도로명 주소 칸 + [주소 찾기] CTA
           · 버튼 클릭 시에만 Daum Postcode 스크립트를 지연 로드해 별도 시트(#daum-layer)로 오픈
           · 다크 모드: 시트 헤더/프레임 어둡게 + Daum Postcode 공식 theme 옵션 적용
           · oncomplete 즉시 폼 채움 → 시트 자동 닫힘 → Nominatim 좌표 변환(실패 시 시·군·구 대표좌표 폴백)
           · 좌표 변환 주소 포매팅에서 '서울특별시 종로구 종로구' 같은 연속 중복 토큰 제거
           · 상세주소 · 미니 Leaflet 지도 핀 미리보기 · localStorage shippingAddress
     ============================================================ */
  const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
  const ADDRESS_SEARCH_LIMIT = 5;
  const DAUM_POSTCODE_SCRIPT_URL = 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
  let addressPreviewMap = null;
  let daumPostcodePromise = null;
  let daumSheetInstance = null;

  function currentThemeIsDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  /* v29: Daum Postcode 공식 theme 옵션 — 다크 모드에서만 적용 */
  function daumThemeOption() {
    if (!currentThemeIsDark()) return undefined;
    return {
      bgColor: '#141b29', searchBgColor: '#0b0e14', contentBgColor: '#141b29', pageBgColor: '#0b0e14',
      textColor: '#f1f5f9', queryTextColor: '#f1f5f9', postcodeTextColor: '#ff6b81',
      emphTextColor: '#38bdf8', outlineColor: '#283244'
    };
  }

  function freshAddressDraft(saved) {
    const a = saved && validShippingAddress(saved) ? saved : null;
    return {
      zonecode: a ? (a.zonecode || '') : '',
      roadAddress: a ? (a.roadAddress || '') : '',
      jibunAddress: a ? (a.jibunAddress || '') : '',
      detailAddress: a ? (a.detailAddress || '') : '',
      sido: a ? (a.sido || '') : '',
      sigungu: a ? (a.sigungu || '') : '',
      lat: a ? Number(a.lat) : null,
      lng: a ? Number(a.lng) : null,
      source: a ? 'saved' : '',
      geocodeStatus: a ? 'ok' : 'idle',
      geocodeSource: a ? 'saved' : '',
      error: '',
      findError: ''
    };
  }

  function openAddressModal(opts = {}) {
    const mode = opts.mode === 'required' ? 'required' : (opts.mode === 'edit' || validShippingAddress(state.shippingAddress)) ? 'edit' : 'onboarding';
    state.addressModal = {
      mode,
      resume: opts.resume || null,
      draft: freshAddressDraft(mode === 'onboarding' ? null : state.shippingAddress)
    };
    renderAddressModal();
  }

  function maybeOpenAddressOnboarding() {
    if (validShippingAddress(state.shippingAddress)) return;
    if (!state.onboarded || !currentJob()) return;
    openAddressModal({ mode: 'onboarding' });
  }

  /* v25: 주문·결제·배송 추적 진입 전에 배송지가 없으면 등록 모달을 띄우고 막습니다 */
  function requireShippingAddress(resume) {
    if (validShippingAddress(state.shippingAddress)) return true;
    state.addressModal = { mode: 'required', resume: resume || null, draft: freshAddressDraft(null) };
    renderAddressModal();
    toast(t('address.requiredToast'), 'info');
    return false;
  }

  function closeAddressModal() {
    const m = state.addressModal;
    if (!m) return;
    const mode = m.mode;
    closeDaumSheet();
    state.addressModal = null;
    destroyAddressPreviewMap();
    hideLayer('addr-layer');
    if (mode === 'onboarding') toast(t('address.skippedToast'), 'info');
  }

  function settingsAddressCardHtml() {
    const a = state.shippingAddress;
    const has = validShippingAddress(a);
    return `<section class="settings-card settings-address-card" data-testid="settings-address-card">
      <div class="settings-card-head"><h3>📍 ${t('settings.addressTitle')}</h3><span class="settings-current" data-testid="settings-address-status">${has ? t('settings.addressStatusSet') : t('settings.addressStatusEmpty')}</span></div>
      ${has
        ? `<div class="sac-text" data-testid="settings-address-text"><strong>${escHtml(a.roadAddress)}</strong>${a.detailAddress ? `<small>${escHtml(a.detailAddress)}</small>` : ''}<small class="sac-meta">${a.zonecode ? `(${escHtml(a.zonecode)}) ` : ''}${Number(a.lat).toFixed(5)}, ${Number(a.lng).toFixed(5)}</small></div>`
        : `<p class="sac-empty" data-testid="settings-address-empty">${t('address.none')}</p>`}
      <button type="button" class="th-btn sac-edit-btn" data-action="open-address-edit" data-testid="settings-address-edit-btn">${has ? t('address.edit') : t('address.register')}</button>
      <p class="settings-desc">${t('address.privacyShort')}</p>
    </section>`;
  }

  /* 결제창(단일·장바구니·백화점 VIP)에 표시하는 배송지 행 */
  function payAddressHtml() {
    const a = state.shippingAddress;
    const has = validShippingAddress(a);
    if (!has) {
      return `<div class="pay-address pay-address-empty" data-testid="pay-address" data-has-address="false">
        <span class="pa-icon">📍</span>
        <div class="pa-body"><strong>${t('address.none')}</strong><small>${t('address.payRequiredHint')}</small></div>
        <button type="button" class="pa-edit" data-action="open-address-edit" data-testid="pay-address-edit-btn">${t('address.register')}</button>
      </div>`;
    }
    return `<div class="pay-address" data-testid="pay-address" data-has-address="true">
      <span class="pa-icon">📍</span>
      <div class="pa-body">
        <small class="pa-label">${t('address.deliverTo')}</small>
        <strong data-testid="pay-address-road">${escHtml(a.roadAddress)}</strong>
        ${a.detailAddress ? `<small data-testid="pay-address-detail">${escHtml(a.detailAddress)}</small>` : ''}
        <small class="pa-coords">${a.zonecode ? `(${escHtml(a.zonecode)}) ` : ''}${Number(a.lat).toFixed(5)}, ${Number(a.lng).toFixed(5)}</small>
      </div>
      <button type="button" class="pa-edit" data-action="open-address-edit" data-testid="pay-address-edit-btn">${t('address.edit')}</button>
    </div>`;
  }

  function geocodeStatusHtml(d) {
    if (d.geocodeStatus === 'loading') {
      return `<span class="ag-spinner"></span> ${t('address.geocoding')}`;
    }
    if (d.geocodeStatus === 'error') {
      return `⚠️ ${t('address.geocodeError')}`;
    }
    if (d.lat != null && d.lng != null && Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lng))) {
      const coords = `<b data-testid="address-preview-coords">${Number(d.lat).toFixed(5)}, ${Number(d.lng).toFixed(5)}</b>`;
      if (d.geocodeStatus === 'fallback') {
        return `⚠️ ${t('address.geocodeFallback')} ${coords}`;
      }
      const srcKey = d.geocodeSource === 'nominatim' ? 'address.geocodeOkNominatim' : d.geocodeSource === 'local' ? 'address.geocodeOkLocal' : d.geocodeSource === 'saved' ? 'address.geocodeOkSaved' : 'address.geocodeOkNominatim';
      return `📍 ${t('address.coords')}: ${coords} <small>${t(srcKey)}</small>`;
    }
    return t('address.geocodeIdle');
  }

  function destroyAddressPreviewMap() {
    if (addressPreviewMap) { try { addressPreviewMap.remove(); } catch (err) { /* noop */ } addressPreviewMap = null; }
  }

  function initAddressPreviewMap(d) {
    destroyAddressPreviewMap();
    const el = document.getElementById('addr-preview-map');
    if (!el || typeof L === 'undefined' || d.lat == null || d.lng == null) return;
    if (!Number.isFinite(Number(d.lat)) || !Number.isFinite(Number(d.lng))) return;
    try {
      addressPreviewMap = L.map(el, { zoomControl: false, attributionControl: false, scrollWheelZoom: false, dragging: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false })
        .setView([Number(d.lat), Number(d.lng)], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, subdomains: 'abc' }).addTo(addressPreviewMap);
      L.marker([Number(d.lat), Number(d.lng)], { keyboard: false }).addTo(addressPreviewMap).bindTooltip(t('address.previewPinTooltip'), { direction: 'top', offset: [0, -10] });
      setTimeout(() => { if (addressPreviewMap) { try { addressPreviewMap.invalidateSize(); } catch (err) { /* noop */ } } }, 120);
    } catch (err) { destroyAddressPreviewMap(); }
  }

  /* ---------- v29: Daum Postcode 지연 로드 · 팝업 시트 ---------- */
  function ensureDaumPostcode() {
    if (window.daum && window.daum.Postcode) return Promise.resolve(true);
    if (daumPostcodePromise) return daumPostcodePromise;
    daumPostcodePromise = new Promise((resolve) => {
      let script = document.getElementById('daum-postcode-script');
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (script) {
          script.removeEventListener('load', onLoad);
          script.removeEventListener('error', onError);
        }
        resolve(!!ok && !!(window.daum && window.daum.Postcode));
      };
      const onLoad = () => finish(true);
      const onError = () => finish(false);
      if (!script) {
        script = document.createElement('script');
        script.id = 'daum-postcode-script';
        script.async = true;
        script.src = DAUM_POSTCODE_SCRIPT_URL;
        document.head.appendChild(script);
      }
      script.addEventListener('load', onLoad);
      script.addEventListener('error', onError);
      if (window.daum && window.daum.Postcode) finish(true);
    }).then((ok) => {
      if (!ok) daumPostcodePromise = null;
      return ok;
    });
    return daumPostcodePromise;
  }

  function openDaumSearch() {
    const m = state.addressModal;
    if (!m) return;
    const d = m.draft;
    d.findError = '';
    ensureDaumPostcode().then((ok) => {
      if (!state.addressModal || state.addressModal.draft !== d) return;
      if (!ok) {
        d.findError = t('address.daumLoadFail');
        renderAddressModal();
        return;
      }
      renderDaumSheet();
    });
  }

  function renderDaumSheet() {
    const dark = currentThemeIsDark();
    const html = `
      <div class="modal-backdrop daum-backdrop" data-action="close-daum"></div>
      <section class="daum-sheet" data-testid="daum-sheet" data-theme="${dark ? 'dark' : 'light'}" role="dialog" aria-modal="true" aria-label="${t('address.findTitle')}">
        <header class="daum-head">
          <div class="daum-head-text">
            <span class="daum-pill">${t('address.findPill')}</span>
            <h3 data-testid="daum-sheet-title">${t('address.findTitle')}</h3>
          </div>
          <button type="button" class="icon-btn daum-close" data-action="close-daum" data-testid="daum-close-btn" aria-label="${t('address.close')}">✕</button>
        </header>
        <div id="daum-postcode-container" class="daum-embed" data-testid="daum-postcode-container"></div>
      </section>`;
    showLayer('daum-layer', html);
    const container = document.getElementById('daum-postcode-container');
    if (!container || !window.daum || !window.daum.Postcode) return;
    try {
      const opts = { theme: daumThemeOption(), oncomplete: (data) => handleDaumComplete(data) };
      daumSheetInstance = new window.daum.Postcode(opts);
      daumSheetInstance.embed(container);
    } catch (err) {
      closeDaumSheet();
      toast(t('address.daumLoadFail'), 'error');
    }
  }

  function closeDaumSheet() {
    daumSheetInstance = null;
    const el = document.getElementById('daum-layer');
    if (!el) return;
    if (!el.classList.contains('active')) { el.innerHTML = ''; return; }
    hideLayer('daum-layer');
  }

  /* Daum Postcode oncomplete → 폼에 즉시 반영 · 시트 닫기 · Nominatim 좌표 변환 */
  function handleDaumComplete(data) {
    const m = state.addressModal;
    if (!m) { closeDaumSheet(); return; }
    const d = m.draft;
    const rawRoad = String((data && data.roadAddress) || (data && data.address) || '').trim();
    const road = dedupeAddressTokens([rawRoad]);
    const jibun = dedupeAddressTokens([String((data && data.jibunAddress) || '').trim()]);
    const zone = String((data && data.zonecode) || '').trim();
    let sido = String((data && data.sido) || '').trim();
    let sigungu = String((data && data.sigungu) || '').trim();
    const roadTokens = road.split(' ').filter(Boolean);
    if (!sido && roadTokens.length) sido = roadTokens[0];
    if (!sigungu && roadTokens.length > 1) sigungu = roadTokens[1];
    if (!road) {
      closeDaumSheet();
      d.findError = t('address.errNoRoad');
      renderAddressModal();
      return;
    }
    if (d.roadAddress !== road) d.detailAddress = '';
    d.zonecode = zone;
    d.roadAddress = road;
    d.jibunAddress = jibun;
    d.sido = sido;
    d.sigungu = sigungu;
    d.lat = null;
    d.lng = null;
    d.source = 'daum';
    d.geocodeStatus = 'loading';
    d.geocodeSource = '';
    d.error = '';
    d.findError = '';
    closeDaumSheet();
    renderAddressModal();
    geocodeDaumAddress(d);
  }

  async function geocodeDaumAddress(d) {
    const isCurrent = () => state.addressModal && state.addressModal.draft === d;
    const road = String(d.roadAddress || '').trim();
    const jibun = String(d.jibunAddress || '').trim();
    const queries = [road];
    if (jibun && jibun !== road) queries.push(jibun);
    let hit = null;
    for (const q of queries) {
      try {
        const list = await fetchNominatimAddress(q);
        if (!isCurrent()) return;
        const cands = (Array.isArray(list) ? list : [])
          .map((item) => nominatimToCandidate(item, q, { mode: 'geocode', q: q, number: '' }))
          .filter(Boolean);
        if (cands.length) {
          const wantSg = String(d.sigungu || '');
          hit = (wantSg && cands.find((c) => c.sigungu && c.sigungu.includes(wantSg)))
            || cands.find((c) => c.precision === 'building' || c.precision === 'road-segment')
            || cands[0];
          break;
        }
      } catch (err) { /* 다음 쿼리 시도 */ }
      if (!isCurrent()) return;
    }
    if (!isCurrent()) return;
    if (hit) {
      d.lat = hit.lat;
      d.lng = hit.lng;
      d.geocodeStatus = 'ok';
      d.geocodeSource = 'nominatim';
    } else {
      /* 좌표 변환 실패 → 시·군·구 대표좌표 폴백 (delivery.js) */
      const fb = (window.DELIVERY && DELIVERY.fallbackCenterFor)
        ? DELIVERY.fallbackCenterFor({ sido: d.sido, sigungu: d.sigungu, roadAddress: road }) : null;
      if (fb && Number.isFinite(Number(fb.lat)) && Number.isFinite(Number(fb.lng))) {
        d.lat = Number(fb.lat);
        d.lng = Number(fb.lng);
        d.geocodeStatus = 'fallback';
        d.geocodeSource = 'local';
      } else {
        let areaHit = null;
        try {
          const areaQ = [d.sido, d.sigungu].filter(Boolean).join(' ').trim() || road;
          const list = await fetchNominatimAddress(areaQ, 1);
          if (!isCurrent()) return;
          const first = (Array.isArray(list) ? list : [])[0];
          if (first && Number.isFinite(Number(first.lat)) && Number.isFinite(Number(first.lon))) {
            areaHit = { lat: Number(first.lat), lng: Number(first.lon) };
          }
        } catch (err) { /* noop */ }
        if (!isCurrent()) return;
        if (areaHit) {
          d.lat = areaHit.lat;
          d.lng = areaHit.lng;
          d.geocodeStatus = 'fallback';
          d.geocodeSource = 'nominatim';
        } else {
          d.geocodeStatus = 'error';
          d.error = t('address.geocodeError');
        }
      }
    }
    if (!isCurrent()) return;
    renderAddressModal();
  }

  /* v28: Nominatim address → 한국 행정구역(시·도 / 시·군·구).
     도(道) 아래 시·군이 있으면 '성남시 분당구'처럼 합치고, 서울·부산 같은 광역시는 구를 씁니다. */
  function parseNominatimRegion(a) {
    if (!a) return { sido: '', sigungu: '' };
    const province = a.province || a.state || '';
    const cityName = a.city || a.town || a.village || a.municipality || '';
    const sido = province || cityName || '';
    let sigungu = '';
    if (province && cityName && cityName !== province && /(시|군)$/.test(cityName)) {
      const gu = a.borough && /(구)$/.test(a.borough) ? a.borough : '';
      sigungu = gu ? `${cityName} ${gu}` : cityName;
    } else {
      sigungu = a.borough || a.county || '';
      const cd = a.city_district || '';
      if (!sigungu && cd && /(시|군|구)$/.test(cd)) sigungu = cd;
    }
    return { sido, sigungu };
  }

  function normalizeAddressQuery(raw) {
    return String(raw || '').replace(/[\u00a0\t]/g, ' ').replace(/[,·]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  async function fetchNominatimAddress(q, limit) {
    const lim = Number(limit) > 0 ? Number(limit) : ADDRESS_SEARCH_LIMIT;
    const url = `${NOMINATIM_SEARCH_URL}?format=jsonv2&countrycodes=kr&addressdetails=1&limit=${lim}&accept-language=${encodeURIComponent(curLang())}&q=${encodeURIComponent(q)}`;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : null;
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined });
      if (!res.ok) throw new Error('Nominatim HTTP ' + res.status);
      const list = await res.json();
      return Array.isArray(list) ? list : [];
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /* v29: 주소 토큰 연속 중복 제거 — '서울특별시 종로구 종로구' → '서울특별시 종로구'
     (sido·sigungu·dong·road·itemName이 같은 토큰으로 이어지는 경우 한 번만 남깁니다) */
  function dedupeAddressTokens(parts) {
    const out = [];
    (Array.isArray(parts) ? parts : [parts]).forEach((raw) => {
      String(raw == null ? '' : raw).split(/\s+/).forEach((tok) => {
        if (!tok) return;
        if (out.length && out[out.length - 1] === tok) return;
        out.push(tok);
      });
    });
    return out.join(' ');
  }

  /* v28: Nominatim 결과 → 앱 테마 후보 객체(도로명 굵게 + 지번/지역 보조 줄 + 우편번호) */
  function nominatimToCandidate(item, query, step) {
    const lat = Number(item.lat), lng = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const a = item.address || {};
    const { sido, sigungu } = parseNominatimRegion(a);
    const road = a.road || a.pedestrian || a.footway || '';
    const house = a.house_number || '';
    const itemName = String(item.name || '').trim();
    const dong = a.suburb || a.neighbourhood || a.quarter || '';
    const q = normalizeAddressQuery(query);
    const qNumMatch = q.match(/(\d+(?:-\d+)?)\s*$/);
    const queryNum = qNumMatch ? qNumMatch[1] : '';
    const retryNum = step && step.mode === 'base' ? (step.number || '') : '';
    const region = [sido, sigungu].filter(Boolean).join(' ');
    const subParts = [];
    let roadAddress = '';
    let jibunAddress = '';
    let zonecode = String(a.postcode || '').trim();
    let precision = 'place';
    const geocodeStatus = 'ok';
    const geocodeSource = 'nominatim';

    if (road) {
      const num = house || (step && step.mode === 'base' ? retryNum : queryNum);
      roadAddress = dedupeAddressTokens([region, road, num]);
      precision = house ? 'building' : (num ? 'road-segment' : 'road');
      /* v29: 도로 구간을 구분하는 아파트단지·건물명(a.residential 등)을 보조 줄에 포함 */
      const complex = a.residential || a.apartments || a.building || a.commercial || '';
      if (complex && complex !== road) subParts.push(complex);
      if (itemName && itemName !== road && itemName !== complex) subParts.push(itemName);
      if (dong) subParts.push(dong);
      if (precision === 'road-segment') subParts.push(t('address.resultRoadSegment'));
    } else {
      const area = a.quarter || a.suburb || a.legal || itemName || '';
      const isPostcodeArea = String(item.type || '') === 'postcode';
      if (retryNum && area) {
        roadAddress = dedupeAddressTokens([region, area, retryNum]);
        jibunAddress = roadAddress;
        precision = 'jibun-dong';
        subParts.push(t('address.jibunDongNote'));
      } else if (isPostcodeArea) {
        roadAddress = dedupeAddressTokens([region, a.suburb || area]);
        precision = 'postcode';
        subParts.push(t('address.postcodeArea'));
      } else {
        roadAddress = dedupeAddressTokens([region, area]);
        precision = /(동|가|리)$/.test(area) ? 'dong' : 'place';
        if (a.suburb && a.suburb !== area) subParts.push(a.suburb);
        if (itemName && itemName !== area) subParts.push(itemName);
      }
    }
    roadAddress = dedupeAddressTokens([roadAddress]);
    jibunAddress = dedupeAddressTokens([jibunAddress]);
    if (!roadAddress) return null;
    if (zonecode && !/^\d{5}$/.test(zonecode)) zonecode = '';
    return {
      roadAddress, jibunAddress, zonecode, sido, sigungu, lat, lng,
      precision, geocodeStatus, geocodeSource,
      subLabel: subParts.filter((s, i, arr) => s && arr.indexOf(s) === i).join(' · ')
    };
  }

  function saveAddressFromModal() {
    const m = state.addressModal;
    if (!m) return;
    const d = m.draft;
    const detailEl = document.getElementById('addr-detail-input');
    if (detailEl) d.detailAddress = detailEl.value;
    if (!d.roadAddress || !String(d.roadAddress).trim()) { d.error = t('address.errNoRoad'); renderAddressModal(); return; }
    if (d.lat == null || d.lng == null || !Number.isFinite(Number(d.lat)) || !Number.isFinite(Number(d.lng))) {
      d.error = t('address.errNoCoords'); renderAddressModal(); return;
    }
    const addr = {
      zonecode: String(d.zonecode || '').trim(),
      roadAddress: String(d.roadAddress).trim(),
      jibunAddress: String(d.jibunAddress || '').trim(),
      detailAddress: String(d.detailAddress || '').trim(),
      sido: String(d.sido || '').trim(),
      sigungu: String(d.sigungu || '').trim(),
      lat: Number(Number(d.lat).toFixed(6)),
      lng: Number(Number(d.lng).toFixed(6)),
      updatedAt: Date.now()
    };
    state.shippingAddress = addr;
    persist();
    const resume = m.resume;
    const mode = m.mode;
    closeDaumSheet();
    state.addressModal = null;
    destroyAddressPreviewMap();
    hideLayer('addr-layer');
    toast(mode === 'edit' ? t('address.savedToastEdit') : t('address.savedToast'), 'success');
    if (state.pay) renderPay();
    if (state.cartPay) renderCartPay();
    if (state.vipPay) renderVipPay();
    refreshMainKeepScroll();
    if (resume) {
      if (resume.type === 'pay') openPay();
      else if (resume.type === 'cartPay') openCartPay();
      else if (resume.type === 'vipPay') openVipPay();
      else if (resume.type === 'track') openTracking(resume.orderId);
    }
  }

  function renderAddressModal() {
    const m = state.addressModal;
    if (!m) { hideLayer('addr-layer'); return; }
    const d = m.draft;
    const titleKey = `address.title.${m.mode}`;
    const pillKey = `address.pill.${m.mode}`;
    const hasCoords = d.lat != null && d.lng != null && Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lng));
    const hasRoad = !!(d.roadAddress && String(d.roadAddress).trim());
    const canSave = !!(hasRoad && hasCoords && d.geocodeStatus !== 'loading');
    const html = `
      <div class="modal-backdrop" data-action="close-address"></div>
      <section class="addr-modal" data-testid="address-modal" data-mode="${m.mode}" role="dialog" aria-modal="true" aria-label="${t(titleKey)}">
        <div class="sheet-handle"></div>
        <header class="modal-head addr-head">
          <span class="onboard-pill">${t(pillKey)}</span>
          <h2 data-testid="address-title">${t(titleKey)}</h2>
          <p>${t('address.desc')}</p>
          <button type="button" class="icon-btn addr-close" data-action="close-address" data-testid="address-close-btn" aria-label="${t('address.close')}">✕</button>
        </header>
        <div class="addr-body">
          <p class="addr-privacy" data-testid="address-privacy">🔒 ${t('address.privacy')}</p>
          ${m.mode === 'required' ? `<p class="addr-required-note" data-testid="address-required-note">${t('address.requiredNote')}</p>` : ''}
          <div class="addr-section addr-pick-section">
            <div class="addr-section-head"><strong>${t('address.addressSection')}</strong><small>${t('address.addressHint')}</small></div>
            <div class="addr-address-fields" data-testid="address-selected-card" data-empty="${hasRoad ? 'false' : 'true'}" data-zone="${escHtml(d.zonecode || '')}" data-road="${escHtml(d.roadAddress || '')}">
              ${hasRoad
                ? `<div class="addr-field-row">
                    <input class="addr-readonly addr-zone-field" type="text" readonly data-testid="address-selected-zone" value="${escHtml(d.zonecode ? `${t('address.zonecode')} ${d.zonecode}` : t('address.zonecodeEmpty'))}" aria-label="${t('address.zonecode')}">
                    <input class="addr-readonly addr-road-field" type="text" readonly data-testid="address-selected-road" value="${escHtml(d.roadAddress)}" aria-label="${t('address.roadLabel')}">
                  </div>
                  ${d.jibunAddress ? `<small class="addr-selected-sub" data-testid="address-selected-jibun">${t('address.jibun')} ${escHtml(d.jibunAddress)}</small>` : ''}`
                : `<p class="addr-empty-msg" data-testid="address-empty">${t('address.noneSelected')}</p>`}
            </div>
            <button type="button" class="addr-find-btn" data-action="open-daum-search" data-testid="address-find-btn">🔎 ${t('address.find')}</button>
            ${d.findError ? `<p class="addr-error" data-testid="address-find-error">${escHtml(d.findError)}</p>` : ''}
          </div>
          ${hasRoad ? `<div class="addr-section addr-selected">
            <div class="addr-section-head"><strong>${t('address.selectedTitle')}</strong></div>
            <label class="addr-detail-label" for="addr-detail-input">${t('address.detailLabel')}</label>
            <input id="addr-detail-input" class="addr-detail-input" type="text" data-testid="address-detail-input" value="${escHtml(d.detailAddress)}" placeholder="${t('address.detailPlaceholder')}" autocomplete="off">
            <div class="addr-geocode" data-testid="address-geocode-status" data-status="${d.geocodeStatus}" data-source="${d.geocodeSource || ''}">${geocodeStatusHtml(d)}</div>
            ${hasCoords ? `<div id="addr-preview-map" class="addr-preview-map" data-testid="address-preview-map"></div>` : ''}
          </div>` : ''}
          ${d.error ? `<p class="addr-error" data-testid="address-error">${escHtml(d.error)}</p>` : ''}
        </div>
        <div class="addr-bottom">
          ${m.mode === 'onboarding' ? `<button type="button" class="ghost-btn addr-skip-btn" data-action="close-address" data-testid="address-skip-btn">${t('address.skip')}</button>` : ''}
          <button type="button" class="primary-btn addr-save-btn" data-action="save-address" data-testid="address-save-btn" ${canSave ? '' : 'disabled'}>${t('address.save')}</button>
        </div>
      </section>`;
    showLayer('addr-layer', html);
    const di = document.getElementById('addr-detail-input');
    if (di) di.addEventListener('input', () => { if (state.addressModal) state.addressModal.draft.detailAddress = di.value; });
    if (hasCoords) setTimeout(() => { if (state.addressModal && state.addressModal.draft === d) initAddressPreviewMap(d); }, 70);
  }

  /* ============================================================
     v24: SETTINGS TAB — 테마 · 언어 · 앱 정보/약관
     ============================================================ */
  function settingsAccordionHtml(key, title, bodyHtml) {
    const open = !!(state.settingsOpen && state.settingsOpen[key]);
    return `<div class="settings-accordion ${open ? 'open' : ''}" data-testid="settings-accordion-${key}" data-open="${open}">
      <button type="button" class="sa-toggle" data-action="toggle-settings-section" data-section="${key}" data-testid="settings-toggle-${key}" aria-expanded="${open}">
        <span class="sa-title">${title}</span><span class="sa-arrow">${open ? '▴' : '▾'}</span>
      </button>
      <div class="sa-body" data-testid="settings-panel-${key}" ${open ? '' : 'hidden'}>${bodyHtml}</div>
    </div>`;
  }

  function renderSettings() {
    const theme = THEME_MODES.includes(state.theme) ? state.theme : 'light';
    const pref = (I18N && I18N.getPref) ? I18N.getPref() : 'auto';
    const currentLang = curLang();
    const langLabels = (I18N && I18N.LANG_LABELS) || { ko: '한국어', en: 'English', ja: '日本語', es: 'Español' };
    const themeBtn = (m) => `<button type="button" class="seg-btn ${theme === m ? 'active' : ''}" data-action="set-theme" data-theme-mode="${m}" data-testid="theme-option-${m}" aria-pressed="${theme === m}">${t('settings.theme.' + m)}</button>`;
    const langBtn = (code, label) => `<button type="button" class="seg-btn lang-btn ${pref === code ? 'active' : ''}" data-action="set-lang" data-lang="${code}" data-testid="lang-option-${code}" aria-pressed="${pref === code}">${label}</button>`;
    const appNameLine = curLang() === 'ko' ? '상상 쇼핑 (Sangsang Shopping)' : 'Sangsang Shopping (상상 쇼핑)';
    const infoBody = `
      <dl class="settings-info-list" data-testid="settings-app-info">
        <div><dt>${t('settings.infoName')}</dt><dd data-testid="settings-app-name">${appNameLine}</dd></div>
        <div><dt>${t('settings.infoVersion')}</dt><dd data-testid="settings-version">${(I18N && I18N.APP_VERSION) || 'v30'}</dd></div>
        <div><dt>${t('settings.infoCache')}</dt><dd data-testid="settings-cache-version">${(I18N && I18N.CACHE_VERSION) || 'is-cache-v30'}</dd></div>
        <div><dt>${t('settings.infoMode')}</dt><dd>${t('settings.infoModeVal')}</dd></div>
        <div><dt>${t('settings.infoPlatform')}</dt><dd>${t('settings.infoPlatformVal')}</dd></div>
        <div><dt>${t('settings.infoStorage')}</dt><dd>${t('settings.infoStorageVal')}</dd></div>
      </dl>
      <p class="settings-notice" data-testid="settings-about-notice">${t('settings.aboutNotice')}</p>`;
    const accordions = [
      settingsAccordionHtml('info', `ℹ️ ${t('settings.acc.info')}`, infoBody),
      settingsAccordionHtml('terms', `📄 ${t('settings.acc.terms')}`, `<div class="legal-body" data-testid="settings-terms-body">${I18N ? I18N.legal('terms') : ''}</div>`),
      settingsAccordionHtml('privacy', `🔒 ${t('settings.acc.privacy')}`, `<div class="legal-body" data-testid="settings-privacy-body">${I18N ? I18N.legal('privacy') : ''}</div>`),
      settingsAccordionHtml('licenses', `🧩 ${t('settings.acc.licenses')}`, `<div class="legal-body" data-testid="settings-licenses-body">${I18N ? I18N.legal('licenses') : ''}</div>`)
    ].join('');
    mainEl.innerHTML = `
      <section class="settings-screen" data-testid="settings-screen" data-theme-mode="${theme}" data-lang="${currentLang}">
        <div class="settings-head">
          <h2 data-testid="settings-title">⚙️ ${t('settings.title')}</h2>
          <span>${t('settings.subtitle')}</span>
        </div>
        <section class="settings-card" data-testid="settings-theme-card">
          <div class="settings-card-head"><h3>${t('settings.theme')}</h3><span class="settings-current" data-testid="theme-current">${t('settings.themeCurrent', { mode: t('settings.theme.' + theme) })}</span></div>
          <div class="segmented theme-seg" role="radiogroup" aria-label="${t('settings.theme')}">${THEME_MODES.map(themeBtn).join('')}</div>
          <p class="settings-desc">${t('settings.themeDesc')}</p>
        </section>
        <section class="settings-card" data-testid="settings-language-card">
          <div class="settings-card-head"><h3>${t('settings.language')}</h3><span class="settings-current" data-testid="settings-current-lang">${t('settings.currentLang', { lang: langLabels[currentLang] || currentLang })}</span></div>
          <div class="segmented lang-seg" role="radiogroup" aria-label="${t('settings.language')}">
            ${langBtn('auto', `🌐 ${t('settings.language.auto')}`)}
            ${['ko', 'en', 'ja', 'es'].map((c) => langBtn(c, langLabels[c])).join('')}
          </div>
          <p class="settings-desc">${t('settings.languageDesc')}</p>
        </section>
        ${settingsAddressCardHtml()}
        <section class="settings-card settings-legal" data-testid="settings-legal-card">
          <div class="settings-card-head"><h3>${t('settings.legalTitle')}</h3></div>
          <div class="settings-accordions">${accordions}</div>
        </section>
        <p class="settings-foot" data-testid="settings-footer">${t('settings.footer', { version: (I18N && I18N.APP_VERSION) || 'v30', cache: (I18N && I18N.CACHE_VERSION) || 'is-cache-v30' })}</p>
      </section>`;
  }

  /* ============================================================
     NEW IMAGINARY BRAND GENERATION
     ============================================================ */
  function handleGenerate() {
    const existing = allProducts().map((p) => p.brand);
    const product = generateImaginaryProduct(existing);
    /* v13: 새 브랜드·상품 생성 시에도 대표 이미지(img)와 카테고리별 상세 설명 이미지(detailImg)를 반드시 함께 첨부 */
    if (IS.resolveDetailInfo) {
      const info = IS.resolveDetailInfo(product);
      product.detailImg = info.src;
      product.detailImgDynamic = !!info.dynamic;
    } else if (!product.detailImg) {
      product.detailImg = detailImgForPhoto(product.photo || product.img);
    }
    state.generated.unshift(product);
    state.newProductId = product.id;
    state.tab = 'shop';
    state.category = '전체';
    state.activePlatform = 'all';
    state.platformTab = 'home';
    persist();
    renderHeader();
    renderNav();
    renderMain();
    mainEl.scrollTop = 0;
    burstConfetti(26);
    toast(`✨ 새 가상 브랜드 '${product.brand}' 탄생! ${product.name}`, 'success');
    const newId = product.id;
    setTimeout(() => {
      if (state.newProductId === newId) state.newProductId = null;
    }, 6000);
  }

  /* ============================================================
     메종 상상 백화점 (BOUTIQUE · GOURMET · VIP SALON)
     ============================================================ */
  function luxBrandSectionHtml(zoneKey, houseOrder) {
    const z = LUXURY_ZONES[zoneKey];
    return `<section class="lux-houses lux-zone-${zoneKey}" data-testid="luxury-zone-${zoneKey}">
      <div class="section-head lux-houses-head"><h2>${z.title}</h2><span class="live-dot">${z.sub}</span></div>
      <div class="lux-house-grid">
        ${houseOrder.map((hid) => {
          const h = LUXURY_HOUSES[hid];
          const count = LUXURY_PRODUCTS.filter((x) => x.house === hid).length;
          return `<button class="luxury-house-card" data-action="open-luxury-house" data-house="${hid}" data-zone="${h.zone}" data-testid="luxury-house-card" style="--hc:${h.color};--hca:${h.accent};--hcs:${h.soft};--hcd:${h.dark}">
            <span class="lhc-monogram">${h.monogram}</span>
            <span class="lhc-info"><b>${h.name} <em>${h.en}</em></b><small>${h.tagline} · ${h.motif}</small><span class="lhc-cats" data-testid="lux-house-cats">${h.categoryLabel}</span><span>${h.signature} · ${count}개 아이템</span></span>
            <span class="lhc-arrow">→</span>
          </button>`;
        }).join('')}
      </div>
    </section>`;
  }

  function renderBoutique() {
    if (state.platformTab === 'event') {
      mainEl.innerHTML = `<div class="mall-site mall-site-dept" data-testid="mall-site" data-platform="dept">${mallNavHtml('dept')}${platformBannerHtml('dept')}${platformTabsHtml('dept')}${renderEventPageHtml('dept')}</div>`;
      return;
    }
    if (state.luxuryHouse) {
      renderLuxuryHouseHall(state.luxuryHouse);
      return;
    }
    const vip = vipTierInfo(state.vipSpent);
    const filter = state.boutiqueFilter || 'all';
    const items = LUXURY_PRODUCTS.filter((p) => filter === 'all' || p.line === filter);
    mainEl.innerHTML = `<div class="mall-site mall-site-dept" data-testid="mall-site" data-platform="dept">
      ${mallNavHtml('dept')}
      ${platformBannerHtml('dept')}
      ${platformTabsHtml('dept')}
      <section class="boutique" data-testid="boutique-screen">
        <header class="boutique-hero">
          <div class="bh-eyebrow">MAISON SANGSANG · DEPARTMENT STORE</div>
          <h1 class="bh-title">메종 상상 <em>백화점</em></h1>
          <p class="bh-sub">VIP 살롱 전용 컬렉션 · 쿠폰 대신 등급 대우</p>
        </header>
        <section class="vip-card vip-${vip.cur.id}" data-testid="vip-card" data-tier="${vip.cur.id}" style="--tc:${vip.cur.color}">
          <div class="vip-card-top">
            <span class="vip-label">MY VIP TIER</span>
            <span class="vip-tier-badge" data-testid="vip-tier">${vip.cur.name}</span>
          </div>
          <div class="vip-spent-row"><span>백화점 누적 구매 실적</span><strong data-testid="vip-spent-balance">${won(state.vipSpent)}</strong></div>
          <div class="vip-gauge"><i data-testid="vip-gauge" style="width:${Math.round(vip.progress * 100)}%"></i></div>
          <div class="vip-next-row" data-testid="vip-next-row">
            ${vip.next ? `다음 <b>${vip.next.name}</b>까지 <b data-testid="vip-remain">${won(vip.remain)}</b> 남음 · 달성 시 상시 ${vip.next.rate}% 우대` : '최고 등급 ROYAL BLACK 달성 · 전담 퍼스널 쇼퍼 배정'}
          </div>
          <div class="vip-perks">
            <span class="vip-rate-pill" data-testid="vip-rate">상시 ${vip.cur.rate}% VIP 우대</span>
            ${vip.cur.perks.map((x) => `<span class="vip-perk">✦ ${x}</span>`).join('')}
          </div>
          <div class="vip-tiers-row" data-testid="vip-tiers-row">
            ${VIP_TIERS.map((t) => `<span class="vip-step ${t.id === vip.cur.id ? 'active' : ''} ${vip.spent >= t.min ? 'passed' : ''}">${t.name}</span>`).join('')}
          </div>
          <button class="vip-fund-btn" data-action="vip-fund" data-testid="vip-fund-btn">＋ 상상페이 1,000만원 가상 충전</button>
        </section>
        <div data-testid="luxury-houses">
          ${luxBrandSectionHtml('boutique', LUXURY_HOUSE_ORDER)}
          ${luxBrandSectionHtml('gourmet', GOURMET_BRAND_ORDER)}
          ${luxBrandSectionHtml('tech', TECH_BRAND_ORDER)}
        </div>
        <div class="boutique-filter-row">
          <div class="cat-chips lux-filter">
            ${[['all', '전체'], ['boutique', '패션·럭셔리'], ['gourmet', '고메 식품관'], ['tech', '테크·오디오']].map(([k, l]) => `<button class="cat-chip lux-chip ${filter === k ? 'active' : ''}" data-action="lux-filter" data-line="${k}" data-testid="lux-filter-chip">${l}</button>`).join('')}
          </div>
          <span class="lux-count" data-testid="lux-count">${items.length}개 아이템</span>
        </div>
        <div class="product-grid lux-grid" data-testid="lux-grid">
          ${items.map(luxuryCardHtml).join('')}
        </div>
        <p class="feed-footer-note lux-note">메종 상상 백화점은 가상의 럭셔리 백화점 시뮬레이션입니다.<br>패션·럭셔리 4개 하우스 · 고메 식품관 5개 미식 브랜드 · 테크·오디오 1개 브랜드가 각자의 전문 카테고리만 엄격하게 취급합니다.<br>모든 상품은 백화점 100% 단독 판매 · 배달비 10,000원 (400,000원 이상 무료배송) · 쿠폰 대신 VIP 등급 우대가 적용됩니다.</p>
      </section>
    </div>`;
  }

  function renderLuxuryHouseHall(hid) {
    const h = LUXURY_HOUSES[hid];
    if (!h) { state.luxuryHouse = null; renderBoutique(); return; }
    const products = LUXURY_PRODUCTS.filter((p) => p.house === hid);
    mainEl.innerHTML = `<div class="mall-site mall-site-dept" data-testid="mall-site" data-platform="dept">
      ${mallNavHtml('dept')}
      ${platformBannerHtml('dept')}
      ${platformTabsHtml('dept')}
      <section class="house-screen house-${hid}" data-testid="luxury-house-screen" data-house="${hid}" data-zone="${h.zone}" style="--hc:${h.color};--hca:${h.accent};--hcs:${h.soft};--hcd:${h.dark}">
        <header class="house-hero">
          <button class="house-back-btn" data-action="close-luxury-house" data-testid="house-back-btn">← 백화점 홈</button>
          <div class="house-emblem" data-testid="house-monogram">${h.monogram}</div>
          <div class="house-eyebrow">${h.zone === 'gourmet' ? 'GOURMET' : h.zone === 'tech' ? 'TECH ATELIER' : 'MAISON'} ${h.en} · ${h.origin} · ${h.founded}</div>
          <h1 class="house-title" data-testid="house-title">${h.name} <em>${h.en}</em></h1>
          <p class="house-tagline" data-testid="house-tagline">${h.tagline} — ${h.motif}</p>
          <p class="house-history" data-testid="house-history">${h.history}</p>
          <div class="house-cats" data-testid="house-categories" data-zone="${h.zone}"><b>취급 카테고리</b> ${h.categoryLabel}</div>
          <div class="house-meta-row"><span>시그니처 ${h.signature}</span><span>컬렉션 ${products.length}종</span><span>100% 백화점 단독</span></div>
        </header>
        <div class="house-collection-head"><h2>${h.name} 전용 컬렉션</h2><span data-testid="house-product-count">${products.length}개 아이템</span></div>
        <div class="product-grid lux-grid house-grid" data-testid="luxury-house-grid">
          ${products.map(luxuryCardHtml).join('')}
        </div>
        <p class="feed-footer-note lux-note">이 화면은 가상 브랜드 '${h.en}'의 전용 브랜드관입니다. 취급 카테고리: ${h.categoryLabel}.<br>실제 브랜드·로고와 무관하며 모든 상품·가격은 가상 데이터입니다.</p>
      </section>
    </div>`;
  }

  /* v19: 백화점 상품 카드도 사진 중심 미니멀 카드 — 썸네일 위 라인 배지·모노그램·리본, 카테고리 칩·단독 문구·배송 안내 제거.
     브랜드·상품명 / VIP 우대 적용가와 바로 옆 취소선 원가만 표시하고, 뺀 정보는 상품 상세에서 모두 유지. */
  function luxuryCardHtml(p) {
    const vip = vipTierInfo(state.vipSpent);
    const finalPrice = vipPrice(p.price, vip.cur.rate);
    const house = LUXURY_HOUSES[p.house] || LUXURY_HOUSES.belluton;
    return `<article class="product-card lux-card ${p.line}" data-action="open-luxury" data-id="${p.id}" data-testid="luxury-card" data-line="${p.line}" data-house="${p.house}" data-zone="${house.zone}" data-subcategory="${p.subcategory}">
      <div class="card-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="card-body">
        <div class="card-brand lux-brand"><i style="background:${house.accent}"></i>${p.brand} <span class="lux-house-en">${house.en}</span></div>
        <h3 class="card-title">${p.name}</h3>
        <div class="card-price-stack">${cardOrigHtml(p.price, finalPrice)}<div class="lux-price-row">
          <span class="lux-price" data-testid="lux-price">${won(finalPrice)}</span>
        </div></div>
      </div>
    </article>`;
  }

  function openLuxury(id) {
    if (!state.onboarded) {
      toast('먼저 직업을 골라 세후 월급을 받아 보세요!', 'info');
      return;
    }
    const p = LUXURY_PRODUCTS.find((x) => x.id === id);
    if (!p) return;
    state.detail = { productId: id, luxury: true };
    renderLuxuryDetail();
  }

  function renderLuxuryDetail() {
    const d = state.detail;
    if (!d || !d.luxury) return;
    const p = LUXURY_PRODUCTS.find((x) => x.id === d.productId);
    if (!p) return;
    const vip = vipTierInfo(state.vipSpent);
    const finalPrice = vipPrice(p.price, vip.cur.rate);
    const vipDisc = p.price - finalPrice;
    const shipInfo = shippingFor('dept', p.price);
    const totalDue = finalPrice + shipInfo.shipping;
    const house = LUXURY_HOUSES[p.house] || LUXURY_HOUSES.belluton;
    const wished = state.wishlist.includes(p.id);
    const after = vipTierInfo(state.vipSpent + finalPrice);
    const willPromote = after.index > vip.index;
    const nextHint = vip.next
      ? `${vip.next.name} 등급 달성 시 상시 ${vip.next.rate}% 우대${vip.next.perks[1] ? ' + ' + vip.next.perks[1] : ''}`
      : 'ROYAL BLACK 전담 퍼스널 쇼퍼 배지 · 최우선 단독 배송';
    const html = `
      <div class="sheet-backdrop" data-action="close-detail"></div>
      <section class="detail-sheet luxury-sheet" data-testid="luxury-sheet" data-product-id="${p.id}">
        <header class="detail-header luxury-header">
          <button class="icon-btn" data-action="close-detail" aria-label="뒤로">←</button>
          <div class="detail-header-title">${house.name} ${house.en} · 메종 상상 백화점</div>
          <button class="icon-btn ${wished ? 'wished' : ''}" data-action="detail-wish" aria-label="찜하기">${wished ? '♥' : '♡'}</button>
        </header>
        <div class="detail-scroll luxury-scroll" id="detail-scroll">
          <div class="luxury-hero luxury-hero-gallery">
            ${detailGalleryHtml(p, { luxury: true })}
            <span class="luxury-house-tag" data-testid="luxury-detail-house" style="background:${house.color};color:${house.accent};border-color:${house.accent}">${house.monogram} · ${house.en}</span>
            <span class="luxury-ribbon-badge">🎁 ${p.line === 'gourmet' ? '프리미엄 보냉 배송' : p.line === 'tech' ? '발렛 배송' : '전용 기프트 포장'}</span>
            <span class="luxury-line-tag">${p.line === 'gourmet' ? 'GOURMET 고메 식품관' : p.line === 'tech' ? 'TECH 테크·오디오' : 'BOUTIQUE 패션 하우스'}</span>
          </div>
          <div class="luxury-head">
            <div class="luxury-brand">${house.name} ${house.en} · ${p.brand}</div>
            <h1 class="luxury-title">${p.name}</h1>
            <p class="luxury-tagline">${p.tagline}</p>
            <div class="luxury-meta-line">VIP 살롱 한정 · 100% 백화점 단독 · <span data-testid="luxury-detail-subcat">${p.subcategory}</span></div>
            <div class="luxury-cat-line" data-testid="luxury-detail-category">${house.name} 취급 카테고리 · ${house.categoryLabel}</div>
          </div>
          <section class="luxury-vip-card" data-testid="luxury-vip-card" data-tier="${vip.cur.id}" style="--tc:${vip.cur.color}">
            <div class="lvc-top"><span>MY VIP BENEFIT</span><span class="vip-tier-badge" data-testid="luxury-vip-tier">${vip.cur.name}</span></div>
            <div class="lvc-benefit-row"><span>${vip.cur.name} 등급 상시 우대</span><b>${vip.cur.rate}%</b></div>
            <div class="lvc-price-rows">
              <div><span>백화점 정가</span><span>${won(p.price)}</span></div>
              <div class="disc"><span>VIP ${vip.cur.name} ${vip.cur.rate}% 우대</span><span data-testid="luxury-vip-discount">${vipDisc > 0 ? '-' + won(vipDisc) : '-0원'}</span></div>
              <div><span>VIP 우대 적용가</span><strong data-testid="luxury-vip-price" data-value="${finalPrice}">${won(finalPrice)}</strong></div>
              <div><span>배달비 <small>(40만원 이상 무료)</small></span><span data-testid="luxury-shipping">${shipInfo.free ? '0원 (무료배송)' : won(shipInfo.shipping)}</span></div>
              ${shipInfo.free ? '' : `<div class="ship-guide" data-testid="luxury-ship-guide">🚚 <b>${won(shipInfo.remaining)}</b> 더 담으면 무료배송 (배달비 ${won(shipInfo.shipping)})</div>`}
              <div class="total"><span>총 결제금액 (배송비 포함)</span><strong data-testid="luxury-final-price" data-value="${totalDue}">${won(totalDue)}</strong></div>
            </div>
            <div class="lvc-gauge-row"><span>누적 실적 ${won(state.vipSpent)}</span><span>${vip.next ? `${vip.next.name}까지 <b data-testid="luxury-vip-remain">${won(vip.remain)}</b>` : '최고 등급 ROYAL BLACK'}</span></div>
            <div class="vip-gauge"><i data-testid="luxury-vip-gauge" style="width:${Math.round(vip.progress * 100)}%"></i></div>
            <p class="lvc-next-hint">${nextHint}</p>
            <div class="lvc-buy-hint" data-testid="luxury-vip-forecast">이 상품 결제 시 누적 실적 ${won(state.vipSpent + finalPrice)}${willPromote ? ` · 👑 ${after.cur.name} 승급 예정!` : vip.next ? ` · ${vip.next.name}까지 ${won(Math.max(0, vip.next.min - state.vipSpent - finalPrice))} 남음` : ' · ROYAL BLACK 유지'}</div>
          </section>
          <ul class="luxury-perks" data-testid="luxury-perks">${vip.cur.perks.map((x) => `<li>✦ ${x}</li>`).join('')}</ul>
          ${detailDescSectionHtml(p, { luxury: true })}
          <div class="luxury-disclaimer">백화점 상품은 다른 플랫폼에서 판매하지 않는 100% 백화점 단독 상품이며, 가격비교·플랫폼 쿠폰을 사용하지 않습니다. 누적 구매 실적에 따른 VIP 등급 우대와 전용 배송(발렛·화이트글러브), 배달비 10,000원(400,000원 이상 무료배송)이 적용됩니다.</div>
          <div class="detail-spacer"></div>
        </div>
        <div class="luxury-bottom" id="luxury-bottom">
          <div class="luxury-bottom-price"><span>총 결제금액 (VIP 우대 + 배송비)</span><strong data-testid="luxury-bottom-total">${won(totalDue)}</strong></div>
          <button class="luxury-pay-btn" data-action="open-vip-pay" data-id="${p.id}" data-testid="vip-checkout-btn">상상페이 VIP 결제</button>
        </div>
      </section>`;
    showLayer('detail-layer', html);
    wireDetailGallery();
  }

  function openVipPay() {
    const d = state.detail;
    if (!d || !d.luxury) return;
    const p = LUXURY_PRODUCTS.find((x) => x.id === d.productId);
    if (!p) return;
    if (!requireShippingAddress({ type: 'vipPay' })) return;
    state.vipPay = { productId: p.id, successOrder: null };
    renderVipPay();
  }

  function closeVipPay() {
    state.vipPay = null;
    hideLayer('pay-layer');
  }

  function renderVipPay() {
    const vp = state.vipPay;
    if (!vp) { hideLayer('pay-layer'); return; }
    const p = LUXURY_PRODUCTS.find((x) => x.id === vp.productId);
    if (!p) { state.vipPay = null; hideLayer('pay-layer'); return; }
    const vip = vipTierInfo(state.vipSpent);
    const finalPrice = vipPrice(p.price, vip.cur.rate);
    const vipDisc = p.price - finalPrice;
    const shipInfo = shippingFor('dept', p.price);
    const totalDue = finalPrice + shipInfo.shipping;
    let bodyHtml = '';
    if (vp.successOrder) {
      const o = vp.successOrder;
      const after = vipTierInfo(state.vipSpent);
      bodyHtml = `
        <div class="pay-body vip-body">
          <div class="pay-success vip-success" data-testid="vip-pay-success">
            <div class="success-check vip-check">✓</div>
            <h2>VIP 결제 완료</h2>
            <div class="success-amount" data-testid="vip-success-amount">${won(o.final)}</div>
            <div class="success-save vip-save">${o.vipRate > 0 ? `VIP ${o.vipTierBefore} ${o.vipRate}% 우대 ${won(o.savings)} 적용` : 'CLASSIC 기본가 결제 · VIP 실적 적립'} · 배달비 ${o.shipping ? won(o.shipping) : '무료'}</div>
            <div class="vip-result-card" data-testid="vip-result-card">
              <div class="vrc-row"><span>VIP 누적 구매 실적</span><strong data-testid="vip-spent-after">${won(state.vipSpent)}</strong></div>
              <div class="vrc-row"><span>현재 등급</span><span class="vip-tier-badge" data-testid="vip-tier-after" style="--tc:${after.cur.color}">${after.cur.name}</span></div>
              ${o.vipPromoted
                ? `<div class="vrc-promo" data-testid="vip-promo">👑 ${o.vipTierBefore} → ${o.vipTierAfter} 등급 승급! ${after.cur.perks[0]}${after.cur.perks[1] ? ' · ' + after.cur.perks[1] : ''}</div>`
                : `<div class="vrc-next">${after.next ? `${after.next.name}까지 ${won(after.remain)} 남음` : '최고 등급 ROYAL BLACK 달성'}</div>`}
              <div class="vrc-gauge"><i style="width:${Math.round(after.progress * 100)}%"></i></div>
            </div>
            <div class="success-receipt-mini">주문번호 ${o.id} · 메종 상상 백화점 · 상상페이 VIP 결제</div>
            <div class="success-actions">
              <button class="primary-btn vip-track-btn" data-action="pay-track" data-id="${o.id}" data-testid="vip-pay-track-btn">🗺 화이트글러브 배송 지도 보기</button>
              <button class="ghost-btn" data-action="pay-go-orders" data-testid="go-orders-btn">주문내역·영수증 보기</button>
              <button class="ghost-btn" data-action="close-all" data-testid="continue-shopping-btn">계속 쇼핑하기</button>
            </div>
          </div>
        </div>`;
    } else {
      const insufficient = state.balance < totalDue;
      const shortfall = totalDue - state.balance;
      const afterBalance = state.balance - totalDue;
      const after = vipTierInfo(state.vipSpent + finalPrice);
      const willPromote = after.index > vip.index;
      bodyHtml = `
        <div class="pay-body vip-body" id="vip-pay-body">
          <div class="pay-amount-box vip-amount-box">
            <div class="pay-merchant">${p.name} · 메종 상상 백화점</div>
            <div class="pay-amount" data-testid="vip-pay-amount">${won(totalDue)}</div>
            <div class="pay-save-pill vip-pill">${vip.cur.name} 등급 · 상시 ${vip.cur.rate}% VIP 우대</div>
          </div>
          ${payAddressHtml()}
          <div class="pay-breakdown vip-breakdown">
            <div><span>백화점 정가</span><span>${won(p.price)}</span></div>
            <div><span>VIP ${vip.cur.name} ${vip.cur.rate}% 우대</span><span>${vipDisc > 0 ? '-' + won(vipDisc) : '-0원'}</span></div>
            <div><span>배달비 <small>(40만원 이상 무료)</small></span><span data-testid="vip-pay-shipping">${shipInfo.free ? '0원 (무료배송)' : won(shipInfo.shipping)}</span></div>
            ${shipInfo.free ? '' : `<div class="pay-ship-guide" data-testid="vip-pay-free-ship-guide">🚚 <b>${won(shipInfo.remaining)}</b> 더 담으면 무료배송 (배달비 ${won(shipInfo.shipping)})</div>`}
            <div class="total"><span>총 결제금액 (배송비 포함)</span><span>${won(totalDue)}</span></div>
          </div>
          <div class="vip-pay-tier-card" data-testid="vip-pay-tier-card" style="--tc:${vip.cur.color}">
            <div class="vpt-top"><span>MY VIP TIER</span><span class="vip-tier-badge" data-testid="vip-pay-tier">${vip.cur.name}</span></div>
            <div class="vpt-gauge-row"><span>누적 실적 ${won(state.vipSpent)}</span><span>${vip.next ? `${vip.next.name}까지 <b data-testid="vip-pay-remain">${won(vip.remain)}</b>` : '최고 등급'}</span></div>
            <div class="vip-gauge"><i data-testid="vip-pay-gauge" style="width:${Math.round(vip.progress * 100)}%"></i></div>
            <div class="vpt-perks">${vip.cur.perks.map((x) => `<span>✦ ${x}</span>`).join('')}</div>
            <div class="vpt-after" data-testid="vip-pay-after-view">결제 후 실적 ${won(state.vipSpent + finalPrice)}${willPromote ? ` · 👑 ${after.cur.name} 승급 예정!` : vip.next ? ` · ${vip.next.name}까지 ${won(Math.max(0, vip.next.min - state.vipSpent - finalPrice))} 남음` : ''}</div>
          </div>
          <div class="pay-method vip-method">
            <span class="pay-method-icon">💳</span>
            <div>
              <strong>상상페이 머니</strong>
              <small>잔액 ${won(state.balance)} → 결제 후 ${won(Math.max(0, afterBalance))}${insufficient ? ` (${won(shortfall)} 부족)` : ''}</small>
            </div>
            <span class="pay-method-check">✓</span>
          </div>
          ${insufficient ? `<div class="pay-warning" data-testid="vip-pay-insufficient">잔액이 ${won(shortfall)} 부족해요. 아래 버튼으로 가상 충전을 해 주세요.</div>` : ''}
          <button class="pay-confirm-btn vip-confirm-btn ${insufficient ? 'disabled' : ''}" data-action="${insufficient ? 'vip-fund-from-pay' : 'confirm-vip-pay'}" data-testid="vip-pay-confirm-btn">${insufficient ? '잔액 부족 · 1,000만원 가상 충전하기' : `상상페이 VIP 결제 · ${won(totalDue)}`}</button>
        </div>`;
    }
    const html = `
      <div class="modal-backdrop sheet-backdrop" data-action="close-vip-pay"></div>
      <section class="pay-sheet vip-pay-sheet" data-testid="vip-pay-sheet">
        <div class="sheet-handle"></div>
        <header class="pay-header vip-pay-header">
          <div class="pay-brand"><span class="pay-brand-mark vip-brand-mark">V</span>상상페이 VIP 결제</div>
          <button class="icon-btn" data-action="${vp.successOrder ? 'close-all' : 'close-vip-pay'}" aria-label="닫기">✕</button>
        </header>
        ${bodyHtml}
      </section>`;
    showLayer('pay-layer', html);
  }

  function confirmVipPay() {
    if (!state.vipPay || state.vipPay.successOrder || state.paying) return;
    const p = LUXURY_PRODUCTS.find((x) => x.id === state.vipPay.productId);
    if (!p) return;
    const vip = vipTierInfo(state.vipSpent);
    const finalPrice = vipPrice(p.price, vip.cur.rate);
    const totalDue = finalPrice + shippingFor('dept', p.price).shipping;
    if (state.balance < totalDue) { renderVipPay(); return; }
    state.paying = true;
    const btn = document.querySelector('#pay-layer [data-action="confirm-vip-pay"]');
    if (btn) {
      btn.classList.add('loading');
      btn.innerHTML = `<span class="btn-spinner"></span> 상상페이 VIP 결제 진행 중...`;
    }
    setTimeout(() => { completeVipPurchase(); }, 760);
  }

  function completeVipPurchase() {
    if (!state.vipPay || state.vipPay.successOrder) { state.paying = false; return; }
    const p = LUXURY_PRODUCTS.find((x) => x.id === state.vipPay.productId);
    if (!p) { state.paying = false; return; }
    const vip = vipTierInfo(state.vipSpent);
    const finalPrice = vipPrice(p.price, vip.cur.rate);
    const shipInfo = shippingFor('dept', p.price);
    const totalDue = finalPrice + shipInfo.shipping;
    if (state.balance < totalDue) { state.paying = false; renderVipPay(); return; }
    state.balance -= totalDue;
    state.spentThisMonth += totalDue;
    state.vipSpent += finalPrice;
    const after = vipTierInfo(state.vipSpent);
    const vipDisc = p.price - finalPrice;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const seq = state.orders.length + 1;
    const order = {
      id: `SS-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${String(seq).padStart(4, '0')}`,
      createdAt: Date.now(),
      productId: p.id,
      name: p.name,
      brand: p.brand,
      img: p.img,
      category: p.category,
      isAd: false,
      isLuxury: true,
      luxuryLine: p.line,
      platform: 'dept',
      platformName: '메종 상상 백화점',
      msrp: p.price,
      basePrice: p.price,
      shipping: shipInfo.shipping,
      freeShipping: shipInfo.free,
      freeThreshold: shipInfo.freeThreshold,
      house: p.house,
      houseName: p.houseName,
      houseEn: p.houseEn,
      houseZone: p.houseZone,
      subcategory: p.subcategory,
      discounts: vipDisc,
      discountLines: vipDisc > 0 ? [{ id: 'vip', kind: 'vip', label: `VIP ${vip.cur.name} ${vip.cur.rate}% 우대`, amount: vipDisc }] : [],
      final: totalDue,
      savings: vipDisc,
      rate: vip.cur.rate,
      vipTierBefore: vip.cur.name,
      vipTierAfter: after.cur.name,
      vipPromoted: after.index > vip.index,
      vipRate: vip.cur.rate,
      monthlyIncome: state.monthlyIncome,
      spentAfter: state.spentThisMonth,
      spentRatio: state.monthlyIncome > 0 ? Math.round((state.spentThisMonth / state.monthlyIncome) * 100) : 0,
      method: '상상페이 머니 (VIP 결제)',
      delivery: { progress: 0, at: Date.now(), speed: 1 }
    };
    order.delivery = newDeliveryState(order);
    state.orders.unshift(order);
    state.paying = false;
    state.vipPay.successOrder = order;
    persist();
    renderHeader();
    renderNav();
    refreshMainKeepScroll();
    renderVipPay();
    burstConfetti(42);
  }

  function handleVipFund(fromPay) {
    state.balance += 10000000;
    persist();
    renderHeader();
    if (fromPay && state.vipPay) {
      renderVipPay();
      toast('💳 상상페이에 가상 10,000,000원을 충전했어요', 'success');
      return;
    }
    refreshMainKeepScroll();
    burstConfetti(18);
    toast('💳 상상페이에 가상 10,000,000원을 충전했어요 (백화점 VIP 체험용)', 'success');
  }

  /* ============================================================
     REAL-TIME DELIVERY MAP TRACKING (Leaflet + OSRM + 폴백)
     ============================================================ */
  let trackMap = null;
  let trackTimer = null;
  let trackView = null;

  function routeTypeMeta(type) {
    if (type === 'overseas') return { label: t('track.type.overseas'), cls: 'overseas' };
    if (type === 'boutique') return { label: t('track.type.boutique'), cls: 'boutique' };
    return { label: t('track.type.domestic'), cls: 'domestic' };
  }
  function trackModeIcon(mode) {
    return mode === 'plane' ? '✈️' : '🚚';
  }
  function trackLegLabel(route, loc, d) {
    const leg = loc.leg;
    const lastIdx = route.legs.length - 1;
    if (loc.legIndex === lastIdx && loc.t >= 1 - 1e-6) {
      return t('track.arrived', { node: route.nodes[route.nodes.length - 1].name });
    }
    /* v23: 단계별 정차(대기) 중에는 차량이 멈춰 있고 출발까지 남은 시간을 표시 */
    if (d && DELIVERY && DELIVERY.isDwelling && DELIVERY.isDwelling(d)) {
      const node = route.nodes[d.dwellIdx] || route.nodes[0];
      return t('track.dwell', { node: node.name, remaining: fmtDwellRemain(d.dwellLeft) });
    }
    if (leg.mode === 'plane') return t('track.plane', { from: leg.fromName, to: leg.toName });
    if (route.type === 'boutique') {
      if (loc.legIndex === 0) return t('track.boutiquePickup', { from: leg.fromName, to: leg.toName });
      if (loc.legIndex === 1) return t('track.boutiqueGift', { from: leg.fromName, to: leg.toName });
      return t('track.boutiqueDeliver', { from: leg.fromName, to: leg.toName });
    }
    return t('track.move', { from: leg.fromName, to: leg.toName });
  }
  function markerHtml(mode, icon, loc, dwelling = false, dwellIdx = -1) {
    return `<div class="track-vmark ${mode === 'plane' ? 'mode-plane' : 'mode-truck'}${dwelling ? ' is-dwelling' : ''}" data-testid="delivery-marker" data-mode="${mode}" data-icon="${icon}" data-lat="${loc.pos[0].toFixed(5)}" data-lon="${loc.pos[1].toFixed(5)}" data-leg="${loc.legIndex}" data-progress="${loc.t.toFixed(3)}" data-dwelling="${dwelling ? 'true' : 'false'}" data-dwell-idx="${dwelling ? dwellIdx : ''}"><span class="vm-pulse"></span><span class="vm-emoji">${icon}</span></div>`;
  }
  function legAheadStyle(leg) {
    return leg.mode === 'plane'
      ? { color: '#38bdf8', weight: 3, opacity: 0.95, dashArray: '5 10', lineCap: 'round', interactive: false }
      : { color: '#94a3b8', weight: 3, opacity: 0.85, dashArray: '2 8', lineCap: 'round', interactive: false };
  }
  function legPassedStyle(leg) {
    return leg.mode === 'plane'
      ? { color: '#0284c7', weight: 4.5, opacity: 1, dashArray: null, lineCap: 'round', interactive: false }
      : { color: '#e11d48', weight: 4.5, opacity: 1, dashArray: null, lineCap: 'round', interactive: false };
  }
  function fitTrackBounds(route) {
    if (!trackMap) return;
    const pts = [];
    route.legs.forEach((l) => l.segs.forEach((s) => s.forEach((p) => pts.push(p))));
    if (!pts.length) return;
    trackMap.fitBounds(L.latLngBounds(pts), { padding: [34, 34], maxZoom: 12 });
  }
  function syncPolylinePool(pool, segs, style) {
    const valid = (segs || []).filter((s) => s && s.length >= 2);
    for (let i = 0; i < valid.length; i++) {
      if (pool[i]) { pool[i].setLatLngs(valid[i]); pool[i].setStyle(style); }
      else { pool[i] = L.polyline(valid[i], style).addTo(trackMap); }
    }
    while (pool.length > valid.length) {
      const layer = pool.pop();
      if (layer && trackMap) trackMap.removeLayer(layer);
    }
  }
  function initTrackMap(route) {
    const el = document.getElementById('track-map');
    if (!el) return;
    if (typeof L === 'undefined') {
      el.innerHTML = `<div class="track-map-fallback">${t('track.mapLibraryFail')}</div>`;
      return;
    }
    if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; }
    trackMap = L.map(el, { zoomControl: false, attributionControl: true, scrollWheelZoom: false, minZoom: 2 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, subdomains: 'abc', attribution: '&copy; OpenStreetMap contributors'
    }).addTo(trackMap);
    /* v25: 경유지 마커에 tooltip/popup — 특히 도착지(home)는 입력한 도로명+상세주소·좌표 표시 */
    const nodeLayers = route.nodes.map((n) => {
      const isHome = n.role === 'home';
      const marker = L.marker([n.lat, n.lng], {
        icon: L.divIcon({ className: 'track-node-wrap', html: `<div class="track-nmark role-${n.role}" data-testid="track-node-marker" data-node-id="${n.id}" data-role="${n.role}" data-lat="${Number(n.lat).toFixed(5)}" data-lng="${Number(n.lng).toFixed(5)}" title="${escHtml(n.name)}">${n.icon}</div>`, iconSize: isHome ? [34, 34] : [30, 30], iconAnchor: isHome ? [17, 17] : [15, 15] }),
        interactive: true, keyboard: false, zIndexOffset: isHome ? 800 : 500
      }).addTo(trackMap);
      const tip = isHome
        ? `<div class="track-home-tip" data-testid="track-home-tooltip"><b>${escHtml(n.name)}</b><br><small>${Number(n.lat).toFixed(5)}, ${Number(n.lng).toFixed(5)}</small></div>`
        : `<span>${escHtml(n.name)}</span>`;
      marker.bindTooltip(tip, { direction: 'top', offset: [0, isHome ? -18 : -14], className: isHome ? 'track-tip track-tip-home' : 'track-tip' });
      if (isHome) marker.bindPopup(`<div data-testid="track-home-popup"><b>🏠 ${escHtml(n.name)}</b><br><small>📍 ${Number(n.lat).toFixed(5)}, ${Number(n.lng).toFixed(5)}</small></div>`, { offset: [0, -10] });
      return marker;
    });
    const fullLayers = route.legs.map((leg) => leg.segs.filter((s) => s.length >= 2).map((s) => L.polyline(s, legAheadStyle(leg)).addTo(trackMap)));
    trackView = { fullLayers, dynPassed: [], dynAhead: [], nodeLayers, activeLeg: -1, marker: null };
    fitTrackBounds(route);
  }
  function tickTracking() {
    const tr = state.tracking;
    if (!tr || !tr.route) return;
    const order = state.orders.find((o) => o.id === tr.orderId);
    if (!order) return;
    const route = tr.route;
    const prevPhase = tr.phase || '';
    const p = advanceDelivery(order);
    const d = ensureDelivery(order);
    if (p >= 1 - 1e-6 && !d.done) { d.done = true; persist(); }
    const loc = DELIVERY.locate(route, p);
    const icon = trackModeIcon(loc.mode);
    const dwelling = deliveryIsDwelling(order);
    /* v23: 정차→출발 등 단계가 바뀔 때 저장(새로고침 후에도 진행 상태 유지) */
    const phase = `${d.dwellIdx}|${dwelling ? 'dwell' : 'move'}|${d.done ? 'done' : ''}`;
    if (phase !== prevPhase) { tr.phase = phase; persist(); }

    if (trackMap && trackView && typeof L !== 'undefined') {
      if (!trackView.marker) {
        trackView.marker = L.marker(loc.pos, {
          icon: L.divIcon({ className: 'track-vmark-wrap', html: markerHtml(loc.mode, icon, loc, dwelling, d.dwellIdx), iconSize: [46, 46], iconAnchor: [23, 23] }),
          interactive: false, keyboard: false, zIndexOffset: 1000
        }).addTo(trackMap);
      } else {
        trackView.marker.setLatLng(loc.pos);
        const el = trackView.marker.getElement();
        const vm = el && el.querySelector('.track-vmark');
        if (vm) {
          if (vm.dataset.mode !== loc.mode) {
            vm.dataset.mode = loc.mode;
            vm.dataset.icon = icon;
            vm.classList.toggle('mode-plane', loc.mode === 'plane');
            vm.classList.toggle('mode-truck', loc.mode !== 'plane');
            const em = vm.querySelector('.vm-emoji');
            if (em) em.textContent = icon;
          }
          vm.dataset.lat = loc.pos[0].toFixed(5);
          vm.dataset.lon = loc.pos[1].toFixed(5);
          vm.dataset.leg = String(loc.legIndex);
          vm.dataset.progress = loc.t.toFixed(3);
          vm.dataset.dwelling = dwelling ? 'true' : 'false';
          vm.dataset.dwellIdx = dwelling ? String(d.dwellIdx) : '';
          vm.classList.toggle('is-dwelling', dwelling);
        }
      }
      if (trackView.activeLeg !== loc.legIndex) {
        for (let i = 0; i < route.legs.length; i++) {
          const layers = trackView.fullLayers[i] || [];
          if (i < loc.legIndex) {
            layers.forEach((layer) => { layer.setStyle(legPassedStyle(route.legs[i])); if (!trackMap.hasLayer(layer)) layer.addTo(trackMap); });
          } else if (i > loc.legIndex) {
            layers.forEach((layer) => { layer.setStyle(legAheadStyle(route.legs[i])); if (!trackMap.hasLayer(layer)) layer.addTo(trackMap); });
          } else {
            layers.forEach((layer) => { if (trackMap.hasLayer(layer)) trackMap.removeLayer(layer); });
          }
        }
        trackView.activeLeg = loc.legIndex;
      }
      syncPolylinePool(trackView.dynPassed, loc.passed, legPassedStyle(loc.leg));
      syncPolylinePool(trackView.dynAhead, loc.ahead, legAheadStyle(loc.leg));
    }

    const modeEl = document.getElementById('track-mode-icon');
    if (modeEl) {
      modeEl.textContent = icon;
      modeEl.dataset.mode = loc.mode;
      modeEl.dataset.icon = icon;
      modeEl.classList.toggle('is-plane', loc.mode === 'plane');
    }
    const legLabelEl = document.getElementById('track-leg-label');
    if (legLabelEl) legLabelEl.textContent = trackLegLabel(route, loc, d);
    const dwellPill = document.getElementById('track-dwell-pill');
    if (dwellPill) {
      if (dwelling) {
        const node = route.nodes[d.dwellIdx] || route.nodes[0];
        dwellPill.hidden = false;
        dwellPill.dataset.dwelling = 'true';
        dwellPill.dataset.remainingSec = String(Math.round(d.dwellLeft));
        dwellPill.dataset.dwellIdx = String(d.dwellIdx);
        dwellPill.innerHTML = t('track.dwellPill', { node: node.name, remaining: fmtDwellRemain(d.dwellLeft) });
      } else {
        dwellPill.hidden = true;
        dwellPill.dataset.dwelling = 'false';
        dwellPill.dataset.remainingSec = '0';
        dwellPill.textContent = '';
      }
    }
    const metaEl = document.getElementById('track-meta');
    if (metaEl) {
      const leg = loc.leg;
      metaEl.textContent = dwelling
        ? t('track.metaDwell', { name: route.nodes[d.dwellIdx] ? route.nodes[d.dwellIdx].name : '', desc: route.nodes[d.dwellIdx] ? route.nodes[d.dwellIdx].desc : '', remaining: fmtDwellRemain(d.dwellLeft), speed: d.speed })
        : t('track.metaMove', { from: leg.fromName, to: leg.toName, idx: loc.legIndex + 1, total: route.legs.length, mode: leg.mode === 'plane' ? t('track.metaAir') : leg.source === 'osrm' ? t('track.metaOsrm') : t('track.metaPre') });
    }
    const pct = document.getElementById('track-progress-pct');
    if (pct) pct.textContent = `${Math.round(p * 100)}%`;
    const bar = document.getElementById('track-progress-bar');
    if (bar) bar.style.width = `${(p * 100).toFixed(1)}%`;
    const rem = document.getElementById('track-remaining');
    if (rem) rem.textContent = `${Math.max(0, route.totalKm - loc.kmTraveled).toFixed(1)}km`;
    const legPos = document.getElementById('track-leg-pos');
    if (legPos) legPos.textContent = `${loc.legIndex + 1}/${route.legs.length}`;
    /* v29: 배송 완료 시 '다음 구간 (광고)' 버튼 비활성화 */
    const nextBtnEl = document.querySelector('#track-layer [data-testid="track-next-btn"]');
    if (nextBtnEl) {
      const doneNow = p >= 1 - 1e-6;
      if (nextBtnEl.disabled !== doneNow) {
        nextBtnEl.disabled = doneNow;
        nextBtnEl.dataset.done = doneNow ? 'true' : 'false';
        nextBtnEl.classList.toggle('is-done', doneNow);
        nextBtnEl.textContent = doneNow ? t('track.nextDone') : t('track.next');
        const noteEl = document.querySelector('#track-layer [data-testid="track-next-note"]');
        if (noteEl) noteEl.textContent = doneNow ? '' : `🎬 ${t('track.skipHint')}`;
      }
    }
    const logEl = document.getElementById('track-log');
    if (logEl) {
      const done = p >= 1 - 1e-6;
      logEl.textContent = done
        ? t('track.logDone', { node: route.nodes[route.nodes.length - 1].name })
        : dwelling
          ? t('track.logDwell', { node: route.nodes[d.dwellIdx] ? route.nodes[d.dwellIdx].name : '', remaining: fmtDwellRemain(d.dwellLeft) })
          : t('track.logPassed', { mode: loc.mode === 'plane' ? t('track.logMovePlane') : route.type === 'boutique' ? t('track.logMoveBoutique') : t('track.logMoveTruck'), pct: Math.round(loc.t * 100) });
    }
    const items = document.querySelectorAll('#track-timeline [data-testid="track-timeline-item"]');
    items.forEach((item) => {
      const idx = Number(item.dataset.nodeIndex);
      const node = route.nodes[idx];
      let st = 'pending';
      if (dwelling && idx === d.dwellIdx) st = 'dwelling';
      else if (p >= node.arriveProgress - 1e-6) st = 'reached';
      else if (!dwelling && idx === loc.legIndex + 1 && p < 1) st = 'current';
      if (item.dataset.state !== st) {
        item.dataset.state = st;
        item.classList.toggle('reached', st === 'reached');
        item.classList.toggle('current', st === 'current');
        item.classList.toggle('dwelling', st === 'dwelling');
        const badge = item.querySelector('.tn-badge');
        if (badge) badge.textContent = st === 'reached' ? t('track.badgeDone') : st === 'current' ? t('track.badgeCurrent') : st === 'dwelling' ? t('track.badgeDwell') : t('track.badgePending');
      }
      const dwellEl = item.querySelector('[data-testid="timeline-dwell"]');
      if (dwellEl) {
        if (st === 'dwelling') {
          dwellEl.hidden = false;
          dwellEl.dataset.remainingSec = String(Math.round(d.dwellLeft));
          dwellEl.textContent = t('track.dwellOnly', { remaining: fmtDwellRemain(d.dwellLeft) });
        } else if (!dwellEl.hidden) {
          dwellEl.hidden = true;
          dwellEl.textContent = '';
        }
      }
    });
  }
  function startTrackingLoop(orderId) {
    stopTrackingLoop();
    trackTimer = setInterval(() => {
      if (!state.tracking || state.tracking.orderId !== orderId) { stopTrackingLoop(); return; }
      tickTracking();
    }, 90);
  }
  function stopTrackingLoop() {
    if (trackTimer) { clearInterval(trackTimer); trackTimer = null; }
  }
  function renderTrackLoading(order) {
    const html = `
      <div class="sheet-backdrop" data-action="close-track"></div>
      <section class="track-sheet" data-testid="track-sheet" data-loading="true">
        <header class="detail-header track-header">
          <button class="icon-btn" data-action="close-track" aria-label="${t('detail.back')}">←</button>
          <div class="detail-header-title">${t('track.title')}</div>
          <span class="track-type-pill">${t('track.calculating')}</span>
        </header>
        <div class="track-loading" data-testid="track-loading">
          <div class="spinner"></div>
          <p>${t('track.loading')}</p>
          <small>${order.name}</small>
        </div>
      </section>`;
    showLayer('track-layer', html);
  }
  function openTracking(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    /* v25: 배송 지도는 등록된 배송지 좌표로만 열립니다(미등록 시 등록 모달 → 저장 후 자동 재개) */
    if (!requireShippingAddress({ type: 'track', orderId })) return;
    stopTrackingLoop();
    if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; trackView = null; }
    state.tracking = { orderId, loading: true, route: null };
    renderTrackLoading(order);
    DELIVERY.buildRoute(order, deliveryDest()).then((route) => {
      if (!state.tracking || state.tracking.orderId !== orderId) return;
      state.tracking.route = route;
      state.tracking.loading = false;
      renderTracking(order, route);
      startTrackingLoop(orderId);
    }).catch((err) => {
      if (!state.tracking || state.tracking.orderId !== orderId) return;
      closeTracking();
      toast(t('track.routeFail'), 'error');
      console.warn('delivery route failed', err);
    });
  }
  function renderTracking(order, route) {
    const meta = routeTypeMeta(route.type);
    const d = ensureDelivery(order);
    advanceDelivery(order);
    const loc = DELIVERY.locate(route, d.progress);
    const icon = trackModeIcon(loc.mode);
    const dwelling = deliveryIsDwelling(order);
    const isDone = d.progress >= 1 - 1e-6 || !!d.done;
    const osrmCount = route.sources.filter((s) => s === 'osrm').length;
    const truckCount = route.sources.filter((s) => s !== 'great-circle').length;
    const html = `
      <div class="sheet-backdrop" data-action="close-track"></div>
      <section class="track-sheet track-${meta.cls}" data-testid="track-sheet" data-route-type="${route.type}" data-order-id="${order.id}" data-total-km="${route.totalKm.toFixed(1)}">
        <header class="detail-header track-header">
          <button class="icon-btn" data-action="close-track" aria-label="${t('detail.back')}">←</button>
          <div class="detail-header-title">${t('track.title')}</div>
          <span class="track-type-pill" data-testid="track-type">${meta.label}</span>
        </header>
        <div class="track-scroll" id="track-scroll">
          <div class="track-order-line"><span>${order.name}</span><b>${order.id}</b></div>
          <div class="track-map-wrap">
            <div id="track-map" class="track-map" data-testid="track-map"></div>
            <div class="track-map-legend">
              <span><i class="lg-line lg-passed"></i>${t('track.legend.passed')}</span>
              <span><i class="lg-line lg-ahead"></i>${t('track.legend.ahead')}</span>
              ${route.type === 'overseas' ? `<span><i class="lg-line lg-air"></i>${t('track.legend.air')}</span>` : ''}
            </div>
            <div class="track-map-badge" data-testid="track-route-badge" data-dest-address="${escHtml(route.destination.label)}" data-dest-lat="${Number(route.destination.lat).toFixed(5)}" data-dest-lng="${Number(route.destination.lng).toFixed(5)}">${route.type === 'overseas' ? t('track.badge.overseas', { city: route.cityLabel }) : route.type === 'boutique' ? t('track.badge.boutique') : t('track.badge.domestic', { city: route.cityLabel, dest: route.destination.short })}</div>
          </div>
          <div class="track-address-strip" data-testid="track-address-strip">
            <span class="tas-addr">📍 <b data-testid="track-destination-address">${escHtml(route.destination.label)}</b></span>
            ${route.nearestHub ? `<span class="tas-hub">🏬 ${t('track.nearestHubLabel')} <b data-testid="track-hub-name">${escHtml(route.nearestHub.name)}</b></span>` : ''}
            ${route.mainHub ? `<span class="tas-main">🚚 ${t('track.mainHubLabel')} ${escHtml(route.mainHub.name)}</span>` : ''}
          </div>
          <section class="track-status-card" data-testid="track-status">
            <div class="track-status-top">
              <span class="track-mode-icon" id="track-mode-icon" data-testid="track-mode-icon" data-mode="${loc.mode}">${icon}</span>
              <div class="track-status-text">
                <strong id="track-leg-label" data-testid="track-leg-label">${trackLegLabel(route, loc, d)}</strong>
                <small id="track-meta" data-testid="track-meta"></small>
              </div>
            </div>
            <div class="track-dwell-pill" id="track-dwell-pill" data-testid="track-dwell-pill" data-dwelling="${dwelling ? 'true' : 'false'}" data-remaining-sec="${dwelling ? Math.round(d.dwellLeft) : 0}" ${dwelling ? '' : 'hidden'}></div>
            <div class="track-progress"><i id="track-progress-bar" style="width:${(d.progress * 100).toFixed(1)}%"></i></div>
            <div class="track-stats">
              <span>${t('track.progress')} <b id="track-progress-pct" data-testid="track-progress-pct">${Math.round(d.progress * 100)}%</b></span>
              <span>${t('track.remaining')} <b id="track-remaining" data-testid="track-remaining">${Math.max(0, route.totalKm - loc.kmTraveled).toFixed(1)}km</b></span>
              <span>${t('track.leg')} <b id="track-leg-pos" data-testid="track-leg-pos">${loc.legIndex + 1}/${route.legs.length}</b></span>
            </div>
            <div class="track-controls">
              <div class="speed-group" role="group" aria-label="${t('track.speedAria')}">
                ${speedButtonsInnerHtml(d)}
              </div>
              <button class="track-next-btn${isDone ? ' is-done' : ''}" data-action="track-next" data-testid="track-next-btn" data-ad="rewarded" data-done="${isDone ? 'true' : 'false'}" ${isDone ? 'disabled aria-disabled="true"' : ''}>${isDone ? t('track.nextDone') : t('track.next')}</button>
            </div>
            ${isDone ? '' : `<div class="track-next-note" data-testid="track-next-note">🎬 ${t('track.skipHint')}</div>`}
            <div class="track-source-note" data-testid="track-source">${t('track.source', { osrm: osrmCount, truck: truckCount, fallback: truckCount - osrmCount > 0 ? t('track.sourceFallback', { n: truckCount - osrmCount }) : '', km: route.totalKm.toFixed(1), nodes: route.nodes.length })}</div>
          </section>
          <section class="track-timeline-card">
            <div class="track-timeline-head"><h3>${t('track.timeline')}</h3><span id="track-log" class="track-log" data-testid="track-log"></span></div>
            <div class="track-timeline" id="track-timeline" data-testid="track-timeline">
              ${route.nodes.map((n, i) => `<div class="track-node-item" data-testid="track-timeline-item" data-node-id="${n.id}" data-node-index="${i}" data-arrive="${n.arriveProgress}">
                <span class="tn-icon">${n.icon}</span>
                <div class="tn-body"><strong>${n.name}</strong><small>${n.desc}</small><small class="tn-dwell" data-testid="timeline-dwell" hidden></small></div>
                <span class="tn-badge">${t('track.badgePending')}</span>
              </div>`).join('')}
            </div>
          </section>
          <p class="track-note">${t('track.note', { extra: route.type === 'overseas' ? t('track.noteOverseas') : '' })}</p>
        </div>
      </section>`;
    showLayer('track-layer', html);
    trackView = null;
    setTimeout(() => {
      if (!state.tracking || state.tracking.orderId !== order.id || !state.tracking.route) return;
      initTrackMap(route);
      tickTracking();
    }, 60);
    setTimeout(() => {
      if (trackMap && state.tracking && state.tracking.orderId === order.id) {
        trackMap.invalidateSize();
        fitTrackBounds(route);
      }
    }, 430);
  }
  function closeTracking() {
    stopTrackingLoop();
    if (state.tracking && state.tracking.orderId) {
      const o = state.orders.find((x) => x.id === state.tracking.orderId);
      if (o) { advanceDelivery(o); persist(); }
    }
    state.tracking = null;
    if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; }
    trackView = null;
    hideLayer('track-layer');
  }
  /* v29: '다음 구간' — 상상페이 차감 없이 보상형 광고 시청을 완료해야 다음 구간으로 이동.
     버튼 클릭 시 즉시 이동하지 않고 보상형 광고 모달(skip-leg)을 열며,
     광고를 중단/닫으면 구간 유지 · 5초 시청 완료 시에만 다음 구간으로 이동합니다. */
  function trackSkipNext() {
    const tr = state.tracking;
    if (!tr || !tr.route) return;
    const order = state.orders.find((o) => o.id === tr.orderId);
    if (!order) return;
    const d = ensureDelivery(order);
    const p = advanceDelivery(order);
    if (p >= 1 - 1e-6 || d.done) return;
    openReward({
      kind: 'skip-leg', orderId: order.id,
      title: t('track.skipAdTitle'), sponsor: t('track.skipAdSponsor'),
      rewardLabel: t('track.skipAdReward')
    });
  }

  /* v29: 보상형 광고 시청 완료 후 다음 구간 이동(상상페이 잔액·내역 변동 없음) */
  function applyTrackSkipReward(orderId) {
    const tr = state.tracking;
    if (!tr || !tr.route || tr.orderId !== orderId) return false;
    const order = state.orders.find((o) => o.id === tr.orderId);
    if (!order) return false;
    const d = ensureDelivery(order);
    const p = advanceDelivery(order);
    if (p >= 1 - 1e-6 || d.done) return false;
    /* 현재 정차 대기와 건너뛴 거점의 정차를 생략하고 다음 구간 이동을 바로 시작(v23) */
    const nextNode = tr.route.nodes.find((n) => n.arriveProgress > p + 0.002);
    const nextIdx = nextNode ? tr.route.nodes.indexOf(nextNode) : -1;
    if (!nextNode || nextNode.arriveProgress >= 1 - 1e-6) {
      d.progress = 1;
      d.dwellLeft = 0;
      d.dwellIdx = (d.dwells || []).length;
      d.done = true;
    } else {
      d.progress = Math.min(0.999, nextNode.arriveProgress + 0.0015);
      d.dwellIdx = nextIdx >= 0 ? nextIdx : d.dwellIdx;
      d.dwellLeft = 0;
    }
    d.at = Date.now();
    persist();
    tickTracking();
    toast(t('track.skipToast'), 'success');
    return true;
  }
  function speedButtonsInnerHtml(d) {
    const speeds = (DELIVERY && DELIVERY.SPEEDS) || [1, 5, 20];
    const free = (DELIVERY && DELIVERY.FREE_SPEEDS) || [1, 5];
    const paidSpeed = (DELIVERY && DELIVERY.REWARDED_SPEED) || 20;
    let html = free.map((s) => `<button type="button" class="speed-btn ${d.speed === s ? 'active' : ''}" data-action="track-speed" data-speed="${s}" data-testid="track-speed-${s}">${s}x</button>`).join('');
    if (speeds.includes(paidSpeed)) {
      if (state.speedUnlocked) {
        html += `<button type="button" class="speed-btn speed-unlocked ${d.speed === paidSpeed ? 'active' : ''}" data-action="track-speed" data-speed="${paidSpeed}" data-locked="false" data-testid="track-speed-${paidSpeed}">${paidSpeed}x</button>`;
      } else {
        html += `<button type="button" class="speed-btn speed-locked" data-action="unlock-speed-ad" data-speed="${paidSpeed}" data-locked="true" data-testid="track-speed-${paidSpeed}">${t('track.speedLocked', { speed: paidSpeed })}</button>`;
      }
    }
    return html;
  }

  function refreshSpeedGroup() {
    const tr = state.tracking;
    if (!tr) return;
    const order = state.orders.find((o) => o.id === tr.orderId);
    if (!order) return;
    const d = ensureDelivery(order);
    const group = document.querySelector('.speed-group');
    if (group) group.innerHTML = speedButtonsInnerHtml(d);
  }

  function trackSetSpeed(speed) {
    const tr = state.tracking;
    if (!tr || !tr.route) return;
    const order = state.orders.find((o) => o.id === tr.orderId);
    if (!order) return;
    const want = Number(speed);
    const paidSpeed = (DELIVERY && DELIVERY.REWARDED_SPEED) || 20;
    if (want === paidSpeed && !state.speedUnlocked) {
      openRewardForSpeed20();
      return;
    }
    const d = ensureDelivery(order);
    advanceDelivery(order);
    d.speed = [1, 5, 20].includes(want) ? want : 1;
    d.at = Date.now();
    persist();
    refreshSpeedGroup();
    tickTracking();
  }

  /* ============================================================
     v10: 합법 광고 4종 (AdSense · AdMob 체험 시뮬레이터)
     - 인피드/검색 스폰서 네이티브 · 하단 Adaptive 배너 · 보상형 3곳 · 전면(180초 쿨타임)
     ============================================================ */
  const REWARD_DURATION_MS = 5000;
  const INTERSTITIAL_COOLDOWN_MS = 180000;
  const INTERSTITIAL_SESSION_KEY = 'imaginary-shopping-interstitial-at';
  const BOTTOM_AD_SESSION_KEY = 'imaginary-shopping-bottom-ad-closed';
  let rewardTimer = null;
  let rewardRunId = 0;
  let pendingInterstitialOrderId = null;

  /* ---------- 하단 고정 Adaptive 배너 (탭바 위 52px · 세션 닫기 유지) ---------- */
  function bottomAdClosed() {
    try { return sessionStorage.getItem(BOTTOM_AD_SESSION_KEY) === '1'; } catch (err) { return false; }
  }

  function renderBottomAd() {
    const slot = document.getElementById('bottom-ad-slot');
    if (!slot) return;
    if (bottomAdClosed()) {
      slot.innerHTML = '';
      slot.classList.remove('active');
      if (app) app.classList.remove('has-bottom-ad');
      return;
    }
    const ad = AD_UNITS[0];
    const q = offerQuote(ad, defaultOffer(ad));
    slot.innerHTML = `<div class="bottom-ad-banner" data-testid="bottom-ad-banner" role="complementary" aria-label="${t('ad.bannerAria')}">
      <span class="ba-thumb" aria-hidden="true">🥤</span>
      <div class="ba-body">
        <div class="ba-top">
          <span class="ad-badge" data-testid="bottom-ad-badge">AD</span>
          <button type="button" class="ad-info-btn" data-action="ad-info" data-id="${ad.id}" data-testid="bottom-ad-info" aria-label="${t('ad.aria')}">ⓘ</button>
          <span class="ba-sponsored">${t('ad.bottomSponsor')}</span>
        </div>
        <button type="button" class="ba-title-btn" data-action="open-product" data-id="${ad.id}" data-testid="bottom-ad-cta">${ad.name} · ${won(q.salePrice)}~</button>
      </div>
      <button type="button" class="ba-close" data-action="close-bottom-ad" data-testid="bottom-ad-close" aria-label="${t('ad.bottomClose')}">×</button>
    </div>`;
    slot.classList.add('active');
    if (app) app.classList.add('has-bottom-ad');
  }

  function closeBottomAd() {
    try { sessionStorage.setItem(BOTTOM_AD_SESSION_KEY, '1'); } catch (err) { /* noop */ }
    const slot = document.getElementById('bottom-ad-slot');
    if (slot) { slot.innerHTML = ''; slot.classList.remove('active'); }
    if (app) app.classList.remove('has-bottom-ad');
    toast(t('ad.bottomClosedToast'), 'info');
  }

  /* ---------- 보상형 동영상 광고 플레이어 (5초 카운트다운 · 진행바 · 중단 시 보상 없음) ---------- */
  function clearRewardTimer() {
    if (rewardTimer) { clearInterval(rewardTimer); rewardTimer = null; }
  }

  function openReward(reward) {
    clearRewardTimer();
    state.reward = { ...reward, runId: ++rewardRunId, endsAt: Date.now() + REWARD_DURATION_MS };
    renderRewardPlayer();
  }

  function openRewardForSecret() {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    if (!product) return;
    openReward({
      kind: 'secret15', productId: product.id, pid: d.pid, title: product.name,
      sponsor: `${PLATFORMS[d.pid].name} · 가상 리워드 광고`, rewardLabel: '비밀 15% 추가 쿠폰 즉시 적용'
    });
  }

  function openRewardForSpeed20() {
    openReward({
      kind: 'speed20', title: '배송 속도 20배속 해금', sponsor: '상상 배송 지도 · 가상 리워드 광고',
      rewardLabel: '20배속 주행 잠금 해금'
    });
  }

  function renderRewardPlayer() {
    const rw = state.reward;
    if (!rw) { hideLayer('reward-layer'); return; }
    const ad = AD_UNITS.find((x) => x.sponsor === rw.pid) || AD_UNITS[0];
    const html = `
      <div class="modal-backdrop" data-action="reward-cancel"></div>
      <section class="reward-modal" data-testid="reward-player-modal" data-kind="${rw.kind}" data-duration-ms="${REWARD_DURATION_MS}" role="dialog" aria-modal="true" aria-label="보상형 동영상 광고 (가상)">
        <div class="reward-top">
          <span class="ad-badge" data-testid="reward-ad-badge">AD</span>
          <button type="button" class="ad-info-btn" data-action="ad-info" data-id="${ad.id}" data-testid="reward-ad-info" aria-label="AdChoices 광고 정보">ⓘ</button>
          <span class="reward-sponsored">보상형 동영상 광고 (가상)</span>
          <span class="reward-timer" data-testid="reward-countdown">5</span>
        </div>
        <div class="reward-video" data-testid="reward-video">
          <span class="reward-video-art">🎬</span>
          <strong>${rw.title}</strong>
          <span>${rw.sponsor}</span>
        </div>
        <div class="reward-progress"><i data-testid="reward-progress-bar" style="width:0%"></i></div>
        <p class="reward-notice" data-testid="reward-notice">시청 완료 시 앱 내 가상 혜택만 지급 · 자발적 선택 · 중단 시 보상 없음</p>
        <div class="reward-reward-line" data-testid="reward-reward-line">🎁 ${rw.rewardLabel}</div>
        <button type="button" class="reward-cancel-btn" data-action="reward-cancel" data-testid="reward-cancel-btn">중단하고 닫기</button>
      </section>`;
    showLayer('reward-layer', html);
    startRewardTimer();
  }

  function startRewardTimer() {
    clearRewardTimer();
    const rw = state.reward;
    if (!rw) return;
    const tick = () => {
      if (!state.reward || state.reward.runId !== rw.runId) { clearRewardTimer(); return; }
      const remain = Math.max(0, rw.endsAt - Date.now());
      const pct = Math.min(100, ((REWARD_DURATION_MS - remain) / REWARD_DURATION_MS) * 100);
      const cd = document.querySelector('[data-testid="reward-countdown"]');
      if (cd) cd.textContent = String(Math.ceil(remain / 1000));
      const bar = document.querySelector('[data-testid="reward-progress-bar"]');
      if (bar) bar.style.width = `${pct.toFixed(1)}%`;
      if (remain <= 0) completeReward(rw.runId);
    };
    tick();
    rewardTimer = setInterval(tick, 80);
  }

  function cancelReward() {
    const had = !!state.reward;
    clearRewardTimer();
    state.reward = null;
    hideLayer('reward-layer');
    if (had) toast('광고를 중단해 보상을 받지 못했어요.', 'info');
  }

  function completeReward(runId) {
    const rw = state.reward;
    if (!rw || rw.runId !== runId) return;
    clearRewardTimer();
    state.reward = null;
    hideLayer('reward-layer');
    applyReward(rw);
  }

  function applyReward(rw) {
    if (rw.kind === 'skip-leg') {
      /* v29: 보상형 광고 시청 완료 → 상상페이 차감 없이 다음 구간 이동 */
      applyTrackSkipReward(rw.orderId);
      return;
    }
    if (rw.kind === 'secret15') {
      const product = findProduct(rw.productId);
      if (!product) return;
      for (const offer of product.offers) {
        getCState(product.id, offer).secretUnlocked = true;
        /* 광고 시청 보상이므로 해금 직후 중복·보너스 슬롯에 자동 선택(다른 중복 쿠폰이 있으면 교체) */
        getCouponPick(product.id, offer.pid).stack = 'secret15';
      }
      persist();
      if (state.detail && state.detail.productId === product.id) updateDetailAll({});
      burstConfetti(14);
      toast('🎬 비밀 15% 추가 쿠폰 해금! 중복 슬롯에 선택됐어요 (최대 10,000원)', 'success');
      return;
    }
    if (rw.kind === 'work-overtime') {
      /* v30: 광고 야근(하루 더 출근) — 출석 점수 +5점만 지급, 돈은 지급하지 않음(승진 시 승진 월급만 예외) */
      applyWorkOvertimeReward();
      return;
    }
    if (rw.kind === 'speed20') {
      state.speedUnlocked = true;
      if (state.tracking) {
        refreshSpeedGroup();
        trackSetSpeed(20);
      }
      toast('🔓 보상 완료! 배송 20배속이 해금되어 20x 주행을 시작합니다', 'success');
    }
  }

  /* ---------- 전면 광고 (세션/180초 쿨타임당 최대 1회 · 우측 상단 큰 닫기 버튼) ---------- */
  function interstitialLastShownAt() {
    try { return Number(sessionStorage.getItem(INTERSTITIAL_SESSION_KEY)) || 0; } catch (err) { return 0; }
  }

  function maybeShowInterstitial(orderId) {
    const now = Date.now();
    if (now - interstitialLastShownAt() < INTERSTITIAL_COOLDOWN_MS) {
      openTracking(orderId);
      return;
    }
    try { sessionStorage.setItem(INTERSTITIAL_SESSION_KEY, String(now)); } catch (err) { /* noop */ }
    pendingInterstitialOrderId = orderId;
    renderInterstitial(orderId, now);
  }

  function renderInterstitial(orderId, shownAt) {
    const ad = AD_UNITS[1];
    const html = `
      <div class="interstitial-ad-backdrop"></div>
      <section class="interstitial-ad" data-testid="interstitial-ad-modal" data-order-id="${orderId}" data-cooldown-ms="${INTERSTITIAL_COOLDOWN_MS}" data-shown-at="${shownAt}" role="dialog" aria-modal="true" aria-label="전면 광고 (가상)">
        <div class="interstitial-top">
          <span class="ad-badge" data-testid="interstitial-ad-badge">AD</span>
          <button type="button" class="ad-info-btn" data-action="ad-info" data-id="${ad.id}" data-testid="interstitial-ad-info" aria-label="AdChoices 광고 정보">ⓘ</button>
          <span class="interstitial-label">${t('ad.interstitialLabel')}</span>
          <button type="button" class="interstitial-close-btn" data-action="close-interstitial" data-testid="interstitial-close" aria-label="${t('ad.interstitialAria')}">${t('ad.interstitialClose')}</button>
        </div>
        <div class="interstitial-creative">
          <div class="ic-emoji">💧</div>
          <strong>${ad.name}</strong>
          <p>${ad.tagline}</p>
          <div class="ic-price">${won(ad.street)}~</div>
          <small>${t('ad.interstitialSmall')}</small>
        </div>
      </section>`;
    showLayer('interstitial-layer', html);
  }

  function closeInterstitial() {
    const orderId = pendingInterstitialOrderId;
    pendingInterstitialOrderId = null;
    hideLayer('interstitial-layer');
    if (orderId) openTracking(orderId);
  }

  /* ============================================================
     AD INFO
     ============================================================ */
  function openAdInfo(id) {
    const p = findProduct(id);
    state.adInfo = { id };
    const html = `
      <div class="sheet-backdrop" data-action="close-ad-info"></div>
      <div class="ad-info-modal" data-testid="ad-info-modal" role="dialog" aria-modal="true">
        <div class="ad-info-head"><span class="ad-badge">AD</span><h3>네이티브 광고 안내</h3></div>
        <p><b>${p ? p.name : '광고 상품'}</b>은(는) 상상 쇼핑의 가상 광고입니다. 모든 광고 슬롯 상단에 <b>15px 이상 'AD' 배지</b>와 <b>AdChoices(ⓘ) 정보 버튼</b>을 표시하며, ⓘ를 누르면 이 광고·법적 안내가 열립니다.</p>
        <ul>
          <li><b>표시광고법 · AdSense · AdMob 정책</b>을 참고한 체험용 광고 시뮬레이션입니다. 실제 광고주·광고 수익·외부 광고 요청은 없습니다.</li>
          <li><b>인피드/스폰서</b>: 상품 4~5개마다 최대 1개(백화점 고급관 제외), 검색 결과에는 최상단 스폰서 1칸만 배치합니다. 카드 전체·빈 여백은 클릭되지 않고 <b>제목과 CTA 버튼만</b> 클릭 가능합니다.</li>
          <li><b>하단 배너</b>: 탭바 위 50~56px 영역에 고정하고 본문·결제 버튼과 16px 이상 안전 간격을 둡니다. ×를 누르면 세션 동안 다시 표시하지 않습니다.</li>
          <li><b>보상형 광고</b>: 5초 가상 시청 완료 시 앱 내 가상 혜택만 지급합니다. 자발적 선택이며 '중단하고 닫기'를 누르면 보상이 없고, 일반 구매·기존 쿠폰은 광고 없이 이용할 수 있습니다.</li>
          <li><b>전면 광고</b>: 상상페이 결제 완료 후 배송 추적 전환 시 180초 쿨타임당 최대 1회만 표시하며, 우측 상단에 크고 선명한 '닫기 (X)' 버튼을 제공합니다.</li>
          <li>광고주·브랜드·상품·가격은 모두 가상이며 실제 판매·배송·계약은 없습니다.</li>
        </ul>
        <button class="primary-btn" data-action="close-ad-info" data-testid="ad-info-close">확인</button>
      </div>`;
    showLayer('ad-layer', html);
  }

  function closeAdInfo() {
    state.adInfo = null;
    hideLayer('ad-layer');
  }

  /* ============================================================
     v15: 일일 리뷰 갱신 기록 모달 · +1일 시뮬레이션
     ============================================================ */
  function openReviewLog() {
    state.reviewLogOpen = true;
    renderReviewLogModal();
  }
  function closeReviewLog() {
    state.reviewLogOpen = false;
    hideLayer('reviewlog-layer');
    refreshMallRankingDom(true);
  }
  function renderReviewLogModal() {
    const logs = Array.isArray(state.reviewLogs) ? state.reviewLogs : [];
    const totalAll = logs.reduce((s, e) => s + (Number(e.totalAdded) || 0), 0);
    const entries = logs.map((entry) => {
      const top = Array.isArray(entry.top) ? entry.top : [];
      return `<article class="rl-entry ${entry.simulated ? 'simulated' : ''}" data-testid="review-log-entry" data-date="${escHtml(entry.date)}" data-total="${Number(entry.totalAdded) || 0}">
        <div class="rl-entry-head">
          <strong class="rl-date" data-testid="review-log-date">${escHtml(entry.date)}</strong>
          <span class="rl-total" data-testid="review-log-total">+총 ${num(entry.totalAdded || 0)}건 증가</span>
          ${entry.simulated ? '<em class="rl-sim-tag" data-testid="review-log-sim-tag">+1일 시뮬레이션</em>' : ''}
        </div>
        <div class="rl-top" data-testid="review-log-top">
          ${top.length ? top.map((t, i) => `<span class="rl-top-item" data-testid="review-log-top-item"><b>${i + 1}위</b> ${escHtml(t.name)} <em>+${num(t.added || 0)}건</em></span>`).join('') : '<span class="rl-top-empty">증가 상품 없음</span>'}
        </div>
        <small class="rl-foot">리뷰가 늘어난 상품 ${Number(entry.productCount) || 0}종 · 총 ${num(entry.totalAdded || 0)}건 증가</small>
      </article>`;
    }).join('');
    const html = `
      <div class="sheet-backdrop" data-action="close-review-log"></div>
      <div class="reviewlog-sheet" data-testid="review-log-modal" role="dialog" aria-modal="true" aria-label="일일 리뷰 갱신 기록">
        <div class="rl-head">
          <div class="rl-title-wrap"><span class="rl-eyebrow">DAILY REVIEW LOG</span><h3>📈 일일 리뷰 갱신 기록</h3></div>
          <button type="button" class="rl-close" data-action="close-review-log" data-testid="review-log-close" aria-label="닫기">✕</button>
        </div>
        <div class="rl-summary" data-testid="review-log-summary">
          <span>기록 <b>${logs.length}일</b></span><span>누적 <b>+${num(totalAll)}건</b></span><span>기준일 <b data-testid="review-log-day">${escHtml(state.reviewDay || '-')}</b></span>
        </div>
        <div class="rl-actions">
          <button type="button" class="rl-sim-btn" data-action="simulate-next-review-day" data-testid="simulate-next-day-btn">＋1일 시뮬레이션</button>
          <small>하루가 지나면 상품별 리뷰 수가 자연스럽게 늘어나고, 날짜별 기록이 이 브라우저(localStorage)에 저장됩니다.</small>
        </div>
        <div class="rl-list" data-testid="review-log-list">
          ${entries || '<div class="rl-empty">아직 리뷰 갱신 기록이 없습니다.</div>'}
        </div>
        <div class="rl-bottom">
          <button type="button" class="primary-btn" data-action="close-review-log" data-testid="review-log-done">닫기</button>
        </div>
      </div>`;
    showLayer('reviewlog-layer', html);
  }
  function simulateNextReviewDay() {
    const base = state.reviewDay || dateStrOf(new Date());
    const next = dateStrAddDays(base, 1);
    const entry = applyReviewDay(next, true);
    persist();
    if (state.reviewLogOpen) renderReviewLogModal();
    refreshMainKeepScroll();
    toast(`📈 ${next} 일일 리뷰 갱신 시뮬레이션 · +총 ${num(entry.totalAdded)}건`, 'success');
    return entry;
  }

  /* ============================================================
     플랫폼 이벤트 · 쿠폰 발급 · 월 선택
     ============================================================ */
  function findCurrentCoupon(cid) {
    const pids = [...PLATFORM_ORDER, 'lightning'];
    for (const pid of pids) {
      const c = platformCouponsFor(pid).find((x) => x.id === cid);
      if (c) return { pid, coupon: c };
    }
    return null;
  }

  /* 쿠폰 발급 직후 현재 화면(이벤트 페이지 · 장바구니 · 상세 쿠폰 선택기)을 즉시 다시 계산·렌더링 */
  function syncAfterCouponChange() {
    if (state.tab === 'cart' && !state.detail) {
      renderCartKeepOpen();
      renderNav();
    } else {
      refreshMainKeepScroll();
    }
    if (state.detail) updateDetailAll({});
  }

  function claimCoupon(cid) {
    const found = findCurrentCoupon(cid);
    if (!found || isCouponClaimed(cid)) return;
    state.claimedCoupons[cid] = true;
    persist();
    syncAfterCouponChange();
    burstConfetti(10);
    toast(`🎁 ${found.coupon.label} 발급 완료! 상품 상세·장바구니에서 직접 골라 적용하세요`, 'success');
  }

  function claimAllCoupons(pid) {
    const coupons = platformCouponsFor(pid);
    const fresh = coupons.filter((c) => !isCouponClaimed(c.id));
    if (!fresh.length) return;
    fresh.forEach((c) => { state.claimedCoupons[c.id] = true; });
    persist();
    syncAfterCouponChange();
    burstConfetti(20);
    toast(`🎁 ${PLATFORMS[pid].name} ${state.eventMonth}월 쿠폰 ${fresh.length}장 모두 발급! 상세·장바구니에서 조합해 보세요`, 'success');
  }

  function setEventMonth(month) {
    const m = Number(month);
    if (!(m >= 1 && m <= 12)) return;
    state.eventMonth = m;
    persist();
    renderMain();
    mainEl.scrollTop = 0;
    const th = getMonthTheme(m);
    toast(`${th.emoji} ${m}월 ${th.name}${th.bigSale ? ' · 🔥 빅세일 쿠폰 UP' : ''}`, 'info');
  }

  function openPlatformEvent(pid, fromCart = false) {
    if (!PLATFORMS[pid]) return;
    state.detail = null;
    state.finding = false;
    hideLayer('detail-layer');
    state.eventFromCart = !!fromCart;
    if (fromCart) {
      state.cartPlatform = pid;
      state.cartOpenCouponFor = null;
    }
    state.tab = 'shop';
    state.activePlatform = pid;
    state.platformTab = 'event';
    state.luxuryHouse = null;
    state.category = '전체';
    state.search = null;
    renderHeader();
    renderNav();
    renderMain();
    mainEl.scrollTop = 0;
  }

  /* ============================================================
     EVENT DELEGATION
     ============================================================ */
  function handleAction(action, target, event) {
    switch (action) {
      case 'switch-tab':
        switchTab(target.dataset.tab);
        break;
      case 'go-shop':
        switchTab('shop');
        break;
      case 'go-wallet':
        switchTab('wallet');
        break;
      case 'go-orders':
        switchTab('orders');
        break;
      case 'select-platform': {
        state.activePlatform = target.dataset.pid;
        state.platformTab = 'home';
        state.luxuryHouse = null;
        state.category = '전체';
        state.search = null;
        lightningResetFilter(true);
        renderHeader();
        renderNav();
        renderMain();
        mainEl.scrollTop = 0;
        break;
      }
      case 'back-to-portal': {
        state.activePlatform = 'all';
        state.platformTab = 'home';
        state.luxuryHouse = null;
        state.category = '전체';
        state.search = null;
        lightningResetFilter(true);
        renderHeader();
        renderNav();
        renderMain();
        mainEl.scrollTop = 0;
        break;
      }
      case 'refresh-ranking': {
        tickSalesRanking(true);
        if (state.detail) updateDetailAll({});
        break;
      }
      case 'toggle-sort-popover': {
        const dd = target.closest('.sort-dropdown');
        if (!dd) break;
        const pop = dd.querySelector('[data-testid="sort-popover"]');
        const willOpen = !!(pop && pop.hasAttribute('hidden'));
        closeSortPopovers();
        if (pop && willOpen) {
          pop.removeAttribute('hidden');
          dd.classList.add('open');
          target.setAttribute('aria-expanded', 'true');
        }
        break;
      }
      case 'pick-sort': {
        const k = target.dataset.sortKey;
        const sd = target.dataset.sortDir === 'asc' ? 'asc' : 'desc';
        if (['sales', 'reviews', 'price'].includes(k)) {
          const changed = state.sortKey !== k || state.sortDir !== sd;
          state.sortKey = k;
          state.sortDir = sd;
          persist();
          closeSortPopovers();
          if (changed) refreshMainKeepScroll();
        }
        break;
      }
      case 'toggle-detail-coupons': {
        if (!state.detail) break;
        state.detailCouponsOpen = !state.detailCouponsOpen;
        updateDetailAll({});
        break;
      }
      /* v21: [🎟️ 쿠폰 받기] — 쿠폰 조합 아코디언을 열고 해당 위치로 이동 */
      case 'open-detail-coupons': {
        if (!state.detail) break;
        state.detailCouponsOpen = true;
        updateDetailAll({});
        const sc = document.getElementById('detail-scroll');
        const el = document.getElementById('coupon-toggle-wrap');
        if (sc && el) {
          sc.scrollTo({ top: sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 10, behavior: 'smooth' });
        }
        break;
      }
      /* v21: 평점 줄 클릭 → 리뷰 섹션으로 스크롤 */
      case 'scroll-to-reviews': {
        const sc = document.getElementById('detail-scroll');
        if (!sc) break;
        const reviewSec = document.querySelector('#review-root [data-testid="review-section"]');
        const targetEl = reviewSec || document.getElementById('detail-review-summary');
        if (targetEl) {
          sc.scrollTo({ top: sc.scrollTop + targetEl.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: 'smooth' });
        }
        break;
      }
      /* v21: 갤러리 좌/우 버튼 */
      case 'gallery-prev':
      case 'gallery-next': {
        const track = document.getElementById('detail-gallery-track');
        if (!track) break;
        track.scrollBy({ left: (action === 'gallery-next' ? 1 : -1) * track.clientWidth, behavior: 'smooth' });
        break;
      }
      /* v21: 색상 바리에이션 스와치 — 선택 저장 + 해당 색상 사진 슬라이드로 이동 */
      case 'pick-color': {
        const d = state.detail;
        if (!d) break;
        const product = findProduct(d.productId);
        if (!product) break;
        const colors = productColors(product);
        const c = colors.find((x) => x.slug === target.dataset.slug);
        if (!c) break;
        if (!state.colorPick || typeof state.colorPick !== 'object') state.colorPick = {};
        state.colorPick[product.id] = c.slug;
        persist();
        const gallery = productGallery(product);
        const idx = Math.max(0, gallery.indexOf(c.img));
        const track = document.getElementById('detail-gallery-track');
        if (track) track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
        document.querySelectorAll('#detail-layer [data-testid="color-swatch"]').forEach((b) => {
          const on = b.dataset.slug === c.slug;
          b.classList.toggle('selected', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const row = document.querySelector('#detail-layer [data-testid="color-swatches"]');
        if (row) row.dataset.selected = c.slug;
        const nameEl = document.querySelector('#detail-layer [data-testid="color-selected-name"]');
        if (nameEl) nameEl.textContent = c.name;
        break;
      }
      /* v21: 다른 구성 상품 골라 담기 — 카드 탭 → 해당 상품 이동, 하트 → 찜 토글 */
      case 'open-related': {
        const id = target.dataset.id;
        if (id) openProduct(id, target.dataset.pid || null);
        break;
      }
      case 'related-wish': {
        const id = target.dataset.id;
        if (!id) break;
        const on = toggleWish(id);
        target.classList.toggle('active', on);
        target.textContent = on ? '♥' : '♡';
        break;
      }
      case 'toggle-cart-info': {
        state.cartInfoOpen = !state.cartInfoOpen;
        renderCartKeepOpen();
        break;
      }
      case 'set-sort-key': {
        const k = target.dataset.sortKey;
        if (['sales', 'reviews', 'price'].includes(k) && state.sortKey !== k) {
          state.sortKey = k;
          persist();
          refreshMainKeepScroll();
        }
        break;
      }
      case 'set-sort-dir': {
        const d = target.dataset.sortDir === 'asc' ? 'asc' : 'desc';
        if (state.sortDir !== d) {
          state.sortDir = d;
          persist();
          refreshMainKeepScroll();
        }
        break;
      }
      case 'open-review-log':
        openReviewLog();
        break;
      case 'close-review-log':
        closeReviewLog();
        break;
      case 'simulate-next-review-day':
        simulateNextReviewDay();
        break;
      case 'pick-review-star':
        pickReviewStar(target.dataset.star);
        break;
      case 'submit-review':
        submitReview();
        break;
      case 'select-category': {
        state.category = target.dataset.cat;
        renderMain();
        mainEl.scrollTop = 0;
        break;
      }
      /* v27: 번개전자 필터 패널·필터 칩 · 카드 갤러리 도트/색상 스와치 · 가격 안내 펼침 */
      case 'lc-toggle-filter': {
        lcUI.filterOpen = !lcUI.filterOpen;
        refreshMainKeepScroll();
        break;
      }
      case 'lc-filter-pick': {
        const f = lightningFilterOf();
        f[target.dataset.group] = target.dataset.val;
        refreshMainKeepScroll();
        break;
      }
      case 'lc-filter-reset': {
        lightningResetFilter(false);
        refreshMainKeepScroll();
        break;
      }
      case 'lc-dot': {
        const cardEl = target.closest('.lc-card');
        if (cardEl) lightningApplySlide(cardEl, Number(target.dataset.index) || 0);
        break;
      }
      case 'lc-color': {
        const cardEl = target.closest('.lc-card');
        const product = findProduct(target.dataset.id);
        if (!cardEl || !product) break;
        const c = productColors(product).find((x) => x.slug === target.dataset.slug);
        if (!c) break;
        if (!state.colorPick || typeof state.colorPick !== 'object') state.colorPick = {};
        state.colorPick[product.id] = c.slug;
        persist();
        const g = productGallery(product);
        lightningApplySlide(cardEl, Math.max(0, g.indexOf(c.img)));
        break;
      }
      case 'lc-note': {
        const cardEl = target.closest('.lc-card');
        if (!cardEl) break;
        const id = cardEl.dataset.id;
        const note = cardEl.querySelector('[data-testid="lc-note"]');
        const willOpen = note ? note.hasAttribute('hidden') : false;
        if (note) { if (willOpen) note.removeAttribute('hidden'); else note.setAttribute('hidden', ''); }
        target.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        target.classList.toggle('open', willOpen);
        if (willOpen) lcUI.notes[id] = true; else delete lcUI.notes[id];
        break;
      }
      case 'platform-tab': {
        state.platformTab = target.dataset.ptab === 'event' ? 'event' : 'home';
        state.luxuryHouse = null;
        state.search = null;
        renderMain();
        mainEl.scrollTop = 0;
        break;
      }
      case 'do-search': {
        const wrap = target.closest('.mall-searchbar');
        const input = wrap ? wrap.querySelector('input') : null;
        doSearch(target.dataset.pid, input ? input.value : '');
        break;
      }
      case 'clear-search':
        clearSearch();
        break;
      case 'select-event-month':
        setEventMonth(target.dataset.month);
        break;
      case 'go-event-coupon':
        openPlatformEvent(target.dataset.pid, target.dataset.from === 'cart');
        break;
      case 'back-to-cart':
        state.eventFromCart = false;
        state.cartPlatform = target.dataset.pid || state.cartPlatform;
        switchTab('cart');
        break;
      case 'claim-coupon':
        claimCoupon(target.dataset.cid);
        break;
      case 'claim-coupon-cart':
        claimCoupon(target.dataset.cid);
        break;
      case 'claim-all-coupons':
        claimAllCoupons(target.dataset.pid);
        break;
      case 'cart-toggle-coupons': {
        const id = target.dataset.id;
        state.cartOpenCouponFor = state.cartOpenCouponFor === id ? null : id;
        renderCartKeepOpen();
        break;
      }
      case 'toggle-coupon-pick':
        toggleCouponPick(target.dataset.id, target.dataset.pid, target.dataset.cid, target.dataset.slot);
        break;
      case 'generate':
        handleGenerate();
        break;
      case 'card-wish': {
        const id = target.dataset.id;
        const on = toggleWish(id);
        target.classList.toggle('active', on);
        target.textContent = on ? '♥' : '♡';
        break;
      }
      case 'open-product':
        openProduct(target.dataset.id, target.dataset.ctxPid || null);
        break;
      case 'ad-info':
        openAdInfo(target.dataset.id);
        break;
      case 'close-ad-info':
        closeAdInfo();
        break;
      case 'close-bottom-ad':
        closeBottomAd();
        break;
      case 'reward-secret':
        openRewardForSecret();
        break;
      case 'unlock-speed-ad':
        openRewardForSpeed20();
        break;
      case 'reward-cancel':
        cancelReward();
        break;
      case 'close-interstitial':
        closeInterstitial();
        break;
      case 'close-detail':
        closeDetail();
        break;
      case 'detail-wish': {
        if (!state.detail) break;
        const on = toggleWish(state.detail.productId);
        target.classList.toggle('wished', on);
        target.textContent = on ? '♥' : '♡';
        break;
      }
      case 'select-offer':
        selectOffer(target.dataset.pid);
        break;
      case 'open-mall-sale':
        openMallSalePage(target.dataset.pid);
        break;
      case 'back-to-compare':
        backToCompareView();
        break;
      case 'claim-mall-coupon':
        claimMallCoupon(target.dataset.id, target.dataset.pid);
        break;
      case 'toggle-coupon':
        if (state.detail) {
          const product = findProduct(state.detail.productId);
          const offer = product ? getOffer(product, state.detail.pid) : null;
          const c = offer ? allCouponsForOffer(product, offer).find((x) => x.id === target.dataset.cid) : null;
          if (c) toggleCouponPick(product.id, offer.pid, c.id, couponSlotOf(c));
        }
        break;
      case 'open-pay':
        openPay();
        break;
      case 'close-pay':
        closePay();
        break;
      case 'confirm-pay':
        confirmPay();
        break;
      case 'pay-go-orders': {
        state.detail = null;
        state.pay = null;
        state.vipPay = null;
        state.cartPay = null;
        state.finding = false;
        hideLayer('pay-layer');
        hideLayer('detail-layer');
        switchTab('orders');
        break;
      }
      case 'pay-track': {
        const oid = target.dataset.id;
        state.detail = null;
        state.pay = null;
        state.vipPay = null;
        state.cartPay = null;
        state.finding = false;
        hideLayer('pay-layer');
        hideLayer('detail-layer');
        switchTab('orders');
        /* v10: 결제 완료 후 배송 추적 전환 시 180초 쿨타임당 최대 1회 전면 광고 */
        maybeShowInterstitial(oid);
        break;
      }
      case 'close-all': {
        state.detail = null;
        state.pay = null;
        state.vipPay = null;
        state.cartPay = null;
        state.finding = false;
        hideLayer('pay-layer');
        hideLayer('detail-layer');
        state.tab = 'shop';
        state.activePlatform = 'all';
        state.platformTab = 'home';
        state.luxuryHouse = null;
        state.category = '전체';
        renderHeader();
        renderNav();
        renderMain();
        mainEl.scrollTop = 0;
        break;
      }
      case 'go-wallet-from-pay': {
        state.detail = null;
        state.pay = null;
        state.vipPay = null;
        state.cartPay = null;
        state.finding = false;
        hideLayer('pay-layer');
        hideLayer('detail-layer');
        switchTab('wallet');
        toast('💸 월급을 받은 뒤 다시 결제해 주세요', 'info');
        break;
      }
      /* ---- 장바구니 ---- */
      case 'add-cart':
        addToCart(target.dataset.id, target.dataset.pid || state.cartPlatform, 1);
        break;
      case 'select-cart-platform':
        state.cartPlatform = target.dataset.pid;
        state.cartOpenCouponFor = null;
        persist();
        renderMain();
        mainEl.scrollTop = 0;
        break;
      case 'cart-qty':
        changeCartQty(target.dataset.pid, target.dataset.id, Number(target.dataset.delta) || 0);
        break;
      case 'cart-remove':
        removeCartItem(target.dataset.pid, target.dataset.id);
        break;
      case 'open-cart-pay':
        openCartPay();
        break;
      case 'close-cart-pay':
        closeCartPay();
        break;
      case 'confirm-cart-pay':
        confirmCartPay();
        break;
      /* ---- 명품 브랜드관 ---- */
      case 'open-luxury-house':
        state.luxuryHouse = target.dataset.house;
        renderMain();
        mainEl.scrollTop = 0;
        break;
      case 'close-luxury-house':
        state.luxuryHouse = null;
        renderMain();
        mainEl.scrollTop = 0;
        break;
      case 'work-clock-in':
        doWorkClockIn();
        break;
      case 'work-overtime':
        openRewardForWorkOvertime();
        break;
      case 'toggle-career-ladder':
        state.careerOpen = !state.careerOpen;
        refreshMainKeepScroll();
        break;
      case 'receive-salary':
        receiveSalary();
        break;
      case 'reset-all':
        handleReset();
        break;
      /* ---- 배송 지도 트래킹 ---- */
      case 'open-tracking':
        openTracking(target.dataset.id);
        break;
      case 'close-track':
        closeTracking();
        break;
      case 'track-speed':
        trackSetSpeed(target.dataset.speed);
        break;
      case 'track-next':
        trackSkipNext();
        break;
      /* ---- 메종 상상 백화점 ---- */
      case 'open-luxury':
        openLuxury(target.dataset.id);
        break;
      case 'lux-filter':
        state.boutiqueFilter = target.dataset.line || 'all';
        renderBoutique();
        mainEl.scrollTop = 0;
        break;
      case 'open-vip-pay':
        openVipPay();
        break;
      case 'close-vip-pay':
        closeVipPay();
        break;
      case 'confirm-vip-pay':
        confirmVipPay();
        break;
      case 'vip-fund':
        handleVipFund(false);
        break;
      case 'vip-fund-from-pay':
        handleVipFund(true);
        break;
      /* ---- v24: 설정 탭 — 테마 · 언어 · 약관 아코디언 ---- */
      case 'set-theme': {
        const mode = THEME_MODES.includes(target.dataset.themeMode) ? target.dataset.themeMode : 'light';
        applyTheme(mode);
        persist();
        refreshMainKeepScroll();
        break;
      }
      case 'set-lang': {
        const code = target.dataset.lang || 'auto';
        const before = curLang();
        if (I18N && I18N.setPref) I18N.setPref(code);
        if (curLang() === before) refreshMainKeepScroll();
        else toast(t('settings.langChanged', { lang: (I18N && I18N.LANG_LABELS && I18N.LANG_LABELS[curLang()]) || curLang() }), 'success');
        break;
      }
      case 'toggle-settings-section': {
        const sec = target.dataset.section;
        if (sec) {
          if (!state.settingsOpen) state.settingsOpen = {};
          state.settingsOpen[sec] = !state.settingsOpen[sec];
          refreshMainKeepScroll();
        }
        break;
      }
      /* ---- v29: 배송지 등록·관리 · [주소 찾기] → Daum 우편번호 시트 ---- */
      case 'open-address-edit':
        openAddressModal({ mode: 'edit' });
        break;
      case 'close-address':
        closeAddressModal();
        break;
      case 'open-daum-search':
        openDaumSearch();
        break;
      case 'close-daum':
        closeDaumSheet();
        break;
      case 'save-address':
        saveAddressFromModal();
        break;
      default:
        break;
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    app = document.getElementById('app');
    mainEl = document.getElementById('main');
    headerEl = document.getElementById('app-header');
    navEl = document.getElementById('bottom-nav');
    overlayRoot = document.getElementById('overlay-root');
    toastRoot = document.getElementById('toast-root');

    loadState();
    /* v30: 서비스 워커 리로드 가드는 한 번 리로드한 뒤 잠시 후 해제 (이후 새 업데이트도 한 번 더 반영 가능) */
    try {
      if (sessionStorage.getItem('is-sw-reload-guard') === '1') {
        setTimeout(() => { try { sessionStorage.removeItem('is-sw-reload-guard'); } catch (e) { /* noop */ } }, 1500);
      }
    } catch (e) { /* noop */ }
    /* v24: 저장된 테마 적용 · 시스템 테마 변화 감지 · 언어 변경 이벤트 연결 */
    applyTheme(state.theme, { saveState: false });
    initThemeWatcher();
    window.addEventListener('is:langchange', handleLanguageChange);
    initLayers();
    /* v17: 테스트/디버깅용 — 포털 실시간 판매량·순위 메타 조회 */
    if (window.IS) window.IS.portalMetrics = portalProductMetrics;
    if (window.IS) {
      window.IS.addressHelpers = { dedupeAddressTokens, parseNominatimRegion, nominatimToCandidate, daumThemeOption, DAUM_POSTCODE_SCRIPT_URL, ADDRESS_SEARCH_LIMIT };
      /* v30: 테스트/디버깅용 — 커리어(출근) 헬퍼·현재 상태 조회 */
      window.IS.careerHelpers = {
        storageKey: CAREER_STORAGE_KEY, todayDateStr, currentMonthKey, dateStrDiffDays, dateStrAddDays,
        normalizeCareerState, salaryForLevel: careerSalaryForLevel, raiseForLevel: careerRaiseForLevel, pointsPerLevel: CAREER_POINTS_PER_LEVEL,
        getCareer: () => ({ ...state.career })
      };
    }
    /* v15: 저장된 판매량을 복원하고 경과 틱만큼 따라잡은 뒤 첫 화면을 그립니다. */
    initSalesState();
    const reviewDays = advanceReviewDaysTo(dateStrOf(new Date()));
    if (reviewDays > 0) persist();
    /* v30: 출근/결근 정산 — 빠진 날이 있으면 출석 점수 감점 */
    const absenceNotice = applyCareerAbsence();
    renderBottomAd();
    renderApp();

    /* v30: 자유 직업 선택 제거 — 첫 실행에는 커리어 Lv.1 기본값으로 바로 시작하고, 배송지가 없으면 배송지 등록 모달만 띄웁니다 */
    maybeOpenAddressOnboarding();
    if (absenceNotice) {
      toast(t('career.absenceToast', { days: absenceNotice.missedDays, deducted: absenceNotice.deducted }, `⚠️ 결근 ${absenceNotice.missedDays}일 · 출석 점수 ${absenceNotice.deducted}점 감점 (연속 출근 초기화)`), 'info');
    }

    app.addEventListener('click', (e) => {
      /* v27: 번개전자 카드 사진을 좌우로 스와이프한 직후의 클릭은 상세 열림으로 이어지지 않게 억제 */
      if (lcSuppressClick && Date.now() < lcSuppressClick.until && e.target.closest) {
        const sc = e.target.closest('.lc-card');
        if (sc && e.target.closest('.lc-gallery') && sc.dataset.id === lcSuppressClick.id) {
          lcSuppressClick = null;
          e.preventDefault();
          return;
        }
      }
      const target = e.target.closest('[data-action]');
      /* v17: 정렬 팝오버 바깥을 누르면 닫기 */
      if (!e.target.closest('.sort-dropdown')) closeSortPopovers();
      if (!target) return;
      handleAction(target.dataset.action, target, e);
    });

    /* v27: 번개전자 카드 사진 스와이프(좌우 드래그/스와이프)로 갤러리 슬라이드 전환 */
    let lcPointer = null;
    app.addEventListener('pointerdown', (e) => {
      const gal = e.target && e.target.closest ? e.target.closest('.lc-gallery') : null;
      if (gal) lcPointer = { id: gal.dataset.id, x: e.clientX, y: e.clientY };
    });
    app.addEventListener('pointerup', (e) => {
      if (!lcPointer) return;
      const s = lcPointer; lcPointer = null;
      const gal = e.target && e.target.closest ? e.target.closest('.lc-gallery') : null;
      if (!gal || gal.dataset.id !== s.id) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (Math.abs(dx) < 28 || Math.abs(dx) < Math.abs(dy)) return;
      const cardEl = gal.closest('.lc-card');
      const product = findProduct(s.id);
      if (!cardEl || !product) return;
      const g = productGallery(product);
      const cur = Number(cardEl.dataset.slide) || 0;
      const next = ((cur + (dx < 0 ? 1 : -1)) % g.length + g.length) % g.length;
      lightningApplySlide(cardEl, next);
      lcSuppressClick = { id: s.id, until: Date.now() + 400 };
    });
    app.addEventListener('pointercancel', () => { lcPointer = null; });

    app.addEventListener('change', (e) => {
      const evm = e.target && e.target.closest ? e.target.closest('[data-action="change-event-month"]') : null;
      if (evm) { setEventMonth(evm.value); return; }
    });

    app.addEventListener('keydown', (e) => {
      /* v27: 키보드 접근성 — tabindex="0"인 data-action 카드(번개전자 사진 카드)는 Enter/Space로 열기 */
      const actEl = e.target && e.target.closest ? e.target.closest('[data-action][tabindex="0"]') : null;
      if (actEl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); actEl.click(); return; }
      if (e.key !== 'Enter') return;
      const input = e.target && e.target.closest ? e.target.closest('.mall-searchbar input') : null;
      if (!input) return;
      e.preventDefault();
      const wrap = input.closest('.mall-searchbar');
      const pid = wrap && wrap.dataset.searchPid;
      if (pid) doSearch(pid, input.value);
    });

    mainEl.addEventListener('scroll', () => { lastMainScrollAt = Date.now(); }, { passive: true });
    setInterval(tickOrders, 1000);
    setInterval(() => tickSalesRanking(false), SALES_TICK_MS);
    setInterval(updateDealTimers, 1000);

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      const registerSw = () => {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
          /* v30: 새 서비스 워커가 있으면 즉시 업데이트 확인 — 구버전 캐시가 오래 남는 문제 방지 */
          if (reg && typeof reg.update === 'function') reg.update().catch(() => {});
          if (reg && reg.waiting && typeof reg.waiting.postMessage === 'function') reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }).catch(() => {});
      };
      /* v30: 새 서비스 워커가 제어권을 가져가면(구버전 캐시 → 새 캐시 교체) 한 번만 부드럽게 리로드
         - 첫 설치(이전 컨트롤러 없음)에는 리로드하지 않음 · sessionStorage 가드로 무한 리로드 방지 */
      if (navigator.serviceWorker.controller) {
        let swGuarded = false;
        try { swGuarded = sessionStorage.getItem('is-sw-reload-guard') === '1'; } catch (err) { /* noop */ }
        if (!swGuarded) {
          navigator.serviceWorker.addEventListener('controllerchange', () => {
            try {
              if (sessionStorage.getItem('is-sw-reload-guard') === '1') return;
              sessionStorage.setItem('is-sw-reload-guard', '1');
            } catch (err) { /* noop */ }
            window.location.reload();
          });
        }
      }
      /* v17: catalog.json 로드 후 boot가 늦게 돌면 load 이벤트가 이미 끝난 뒤라 등록을 놓치지 않도록 바로 등록 */
      if (document.readyState === 'complete') registerSw();
      else window.addEventListener('load', registerSw);
    }
  }

  function startApp() {
    bindCatalogData();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }

  /* catalog.json 로드(또는 file:// 내장 폴백)가 끝난 뒤에만 카탈로그 기반 화면을 초기화합니다. */
  Promise.resolve(IS.ready).then(startApp).catch(startApp);
})();
