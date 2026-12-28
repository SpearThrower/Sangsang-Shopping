/* ============================================================
   상상 쇼핑 — 가상 데이터 라이브러리
   (모든 쇼핑몰·브랜드·상품·직업·결제는 100% 가상 시뮬레이션입니다)
   ============================================================ */
(function () {
  'use strict';

  const num = (v) => Number(v).toLocaleString('ko-KR');
  /* v24: 선택 언어에 맞춰 화폐 단위 표기 (ko 원 · en/es KRW · ja ウォン) */
  const won = (v) => {
    const L = (typeof window !== 'undefined' && window.IS_I18N && window.IS_I18N.getLang) ? window.IS_I18N.getLang() : 'ko';
    if (L === 'en' || L === 'es') return `${num(Math.round(v))} KRW`;
    if (L === 'ja') return `${num(Math.round(v))}ウォン`;
    return `${num(Math.round(v))}원`;
  };
  const r100 = (v) => Math.max(100, Math.round(v / 100) * 100);

  /* ---------- 카탈로그 데이터 상태 (원본: catalog.json — 실패 시 내장 FALLBACK_CATALOG 사용) ---------- */
  let BASE_SPECS = [];
  let ELEC_SPECS = [];
  let AD_SPECS = [];
  let LUXURY_SPECS = [];
  let BASE_PRODUCTS = [];
  let ELEC_PRODUCTS = [];
  let AD_UNITS = [];
  let LUXURY_PRODUCTS = [];
  let CATALOG_META = { weekLabel: '', updatedAt: '', note: '' };
  let LUXURY_HOUSES = {};
  let LUXURY_HOUSE_ORDER = [];
  let GOURMET_BRAND_ORDER = [];
  let TECH_BRAND_ORDER = [];
  let LUXURY_BRAND_ORDER = [];
  let LUXURY_ZONES = {};

  /* ---------- 멀티 가상 쇼핑 플랫폼 (오픈마켓 5 + 백화점 + 번개전자) ---------- */
  const PLATFORM_ORDER = ['coupbang', 'nava', '12st', 'otsinsa', 'alibana'];
  const PLATFORM_ALL_ORDER = ['coupbang', 'nava', '12st', 'otsinsa', 'alibana', 'dept', 'lightning'];
  const PLATFORMS = {
    coupbang: {
      id: 'coupbang', name: '새빵', en: 'DawnBox', color: '#e11d48', soft: '#fff1f2', dark: '#9f1239',
      tagline: '내일 아침 가상배송', symbol: 'bun', emoji: '🥐',
      bannerTitle: '내일 아침 문 앞 도착', bannerSub: '로즈 레드 특가 · 아침 배송 특화 장터',
      coupon: { pct: 8, fixed: 3000, card: 5 }
    },
    nava: {
      id: 'nava', name: '풀마켓', en: 'Leaf Market', color: '#03c75a', soft: '#ecfdf3', dark: '#047857',
      tagline: '검색하면 다 나오는 장터', symbol: 'leaf', emoji: '🌿',
      bannerTitle: '검색하면 다 나오는 풀마켓', bannerSub: '산뜻한 그린 무드 · 스토어 마켓',
      coupon: { pct: 7, fixed: 2000, card: 4 }
    },
    '12st': {
      id: '12st', name: '타임픽', en: 'TimePick', color: '#f97316', soft: '#fff7ed', dark: '#c2410c',
      tagline: '오늘의 특가가 모이는 곳', symbol: 'clock', emoji: '⏰',
      bannerTitle: '오늘의 특가 타임딜', bannerSub: '오렌지 무드 · 매시간 바뀌는 타임딜',
      coupon: { pct: 9, fixed: 4000, card: 6 }
    },
    otsinsa: {
      id: 'otsinsa', name: '모노옷장', en: 'MonoCloset', color: '#111827', soft: '#f3f4f6', dark: '#111827',
      tagline: '패션에 진심인 신사', symbol: 'hanger', emoji: '🖤',
      bannerTitle: '모노옷장 패션 셀렉트샵', bannerSub: '모노 블랙 무드 · 오늘의 룩 셀렉션',
      coupon: { pct: 10, fixed: 3000, card: 5 }
    },
    alibana: {
      id: 'alibana', name: '직구포트', en: 'JikguPort', color: '#f59e0b', soft: '#fffbeb', dark: '#b45309',
      tagline: '해외직구 전용 · 글로벌 직배송', symbol: 'plane', emoji: '🌍',
      bannerTitle: '글로벌 직구 특가', bannerSub: '앰버 골드 무드 · 해외직구 전용관',
      coupon: { pct: 8, fixed: 5000, card: 7 }
    },
    dept: {
      id: 'dept', name: '메종 상상 백화점', en: 'Maison Sangsang', color: '#c8a253', soft: '#fbf6e9', dark: '#6b5322',
      tagline: 'VIP 살롱 · 백화점', symbol: 'dept', emoji: '🏛️',
      bannerTitle: 'MAISON SANGSANG VIP 살롱', bannerSub: '딥 차콜 & 샴페인 골드 · VIP 등급 우대',
      coupon: null
    },
    lightning: {
      id: 'lightning', name: '번개전자', en: 'Lightning Electronics', color: '#2563eb', soft: '#eff6ff', dark: '#1d4ed8',
      deep: '#0284c7', accent: '#facc15',
      tagline: '전자기기·가전 단독 초특가', symbol: 'bolt', emoji: '⚡',
      bannerTitle: '⚡ 번개전자 테크 스토어', bannerSub: '블루 클린 테크 UI · 에너지/성능 배지 · 전자기기·가전 전용',
      onlyCategory: '가전',
      coupon: { pct: 10, fixed: 5000, card: 7 }
    }
  };

  /* ---------- 12개월 월별 이벤트 테마 & 빅세일 쿠폰 계산 ---------- */
  const MONTH_THEMES = {
    1: { month: 1, name: '신년 프레시 스타트', en: 'FRESH START', emoji: '🌱', subtitle: '새해 첫 쇼핑을 가볍게! 신년 맞이 쿠폰으로 시작해요.', bigSale: false, accent: '#10b981' },
    2: { month: 2, name: '스위트 밸런타인 페스타', en: 'SWEET VALENTINE', emoji: '💝', subtitle: '선물할 때 더 커지는 달콤한 밸런타인 쿠폰', bigSale: false, accent: '#ec4899' },
    3: { month: 3, name: '봄맞이 리프레시 세일', en: 'SPRING REFRESH', emoji: '🌸', subtitle: '봄옷·봄가전 새로고침, 봄맞이 쿠폰', bigSale: false, accent: '#f472b6' },
    4: { month: 4, name: '체리블라썸 스프링 페스타', en: 'CHERRY BLOSSOM', emoji: '🌷', subtitle: '피크닉 준비는 스프링 페스타 쿠폰과 함께', bigSale: false, accent: '#fb7185' },
    5: { month: 5, name: '가정의 달 빅찬스', en: 'FAMILY MONTH BIG CHANCE', emoji: '🎁', subtitle: '가정의 달 선물·효도 쇼핑을 위한 빅찬스 쿠폰', bigSale: true, accent: '#f59e0b' },
    6: { month: 6, name: '썸머 워터 페스타', en: 'SUMMER WATER FESTA', emoji: '💦', subtitle: '무더위 사냥 준비, 시원한 썸머 쿠폰', bigSale: false, accent: '#0ea5e9' },
    7: { month: 7, name: '핫 썸머 빅세일', en: 'HOT SUMMER BIG SALE', emoji: '🔥', subtitle: '한여름 최대 할인! 빅세일 쿠폰이 터져요', bigSale: true, accent: '#f97316' },
    8: { month: 8, name: '한여름 미드나잇 세일', en: 'MIDNIGHT SUMMER SALE', emoji: '🌙', subtitle: '밤에 더 뜨거운 한여름 미드나잇 쿠폰', bigSale: false, accent: '#6366f1' },
    9: { month: 9, name: '추석 선물 대전', en: 'CHUSEOK GIFT FESTA', emoji: '🌕', subtitle: '마음을 전하는 추석 선물 준비 쿠폰', bigSale: false, accent: '#d97706' },
    10: { month: 10, name: '가을 쇼핑 페스타', en: 'AUTUMN SHOPPING FESTA', emoji: '🍁', subtitle: '가을 감성 듬뿍, 알찬 가을 쿠폰', bigSale: false, accent: '#ea580c' },
    11: { month: 11, name: '블랙프라이데이 메가세일', en: 'BLACK FRIDAY MEGA SALE', emoji: '🖤', subtitle: '1년에 단 한 번! 블랙프라이데이 최대 쿠폰 폭탄', bigSale: true, accent: '#111827' },
    12: { month: 12, name: '윈터 홀리데이 페스타', en: 'WINTER HOLIDAY FESTA', emoji: '🎄', subtitle: '연말 빅세일! 윈터 홀리데이 쿠폰으로 한 해를 마무리해요', bigSale: true, accent: '#e11d48' }
  };
  const EVENT_QUICK_MONTHS = [
    { month: 8, label: '8월 일반월' },
    { month: 11, label: '11월 블랙프라이데이' },
    { month: 12, label: '12월 연말 빅세일' }
  ];
  function currentMonthNumber() { return new Date().getMonth() + 1; }
  function getMonthTheme(month) {
    const m = Number(month);
    return MONTH_THEMES[m] || MONTH_THEMES[currentMonthNumber()];
  }
  /* ---------- 플랫폼별 현실적 쿠폰 세트 (v11) ----------
     - 모든 정률(%) 쿠폰에는 maxDiscount(최대 할인 한도)와 minOrder(최소 주문 금액)를 반드시 둡니다.
     - 슬롯: base(기본 1장 — 플랫폼 %·정액·카테고리·브랜드 중 택 1) + stack(중복 1장) + card(카드 할인 1장)
     - 평소 5~12% / 빅세일 7~15%, 정액 2,000~10,000원, 최대 할인 한도 3,000~15,000원 */
  const PLATFORM_COUPON_SPECS = {
    coupbang: {
      platform: { pct: 10, bigPct: 12, minOrder: 30000, max: 5000, bigMax: 10000 },
      fixed: { value: 3000, bigValue: 5000, minOrder: 30000 },
      category: { category: '테크', pct: 7, bigPct: 10, minOrder: 30000, max: 5000, bigMax: 10000 },
      brand: { brand: '아우라랩스', pct: 12, minOrder: 50000, max: 10000 },
      stack: { pct: 5, bigPct: 7, minOrder: 10000, max: 3000, bigMax: 5000 },
      card: { pct: 5, minOrder: 0, max: 5000 }
    },
    nava: {
      platform: { pct: 7, bigPct: 10, minOrder: 20000, max: 3000, bigMax: 5000 },
      fixed: { value: 2000, bigValue: 3000, minOrder: 20000 },
      category: { category: '식품', pct: 10, bigPct: 12, minOrder: 15000, max: 5000, bigMax: 10000 },
      brand: { brand: '바삭팩토리', pct: 12, minOrder: 15000, max: 3000 },
      stack: { pct: 5, bigPct: 7, minOrder: 10000, max: 3000, bigMax: 5000 },
      card: { pct: 5, minOrder: 0, max: 3000 }
    },
    '12st': {
      platform: { pct: 7, bigPct: 10, minOrder: 30000, max: 5000, bigMax: 10000 },
      fixed: { value: 3000, bigValue: 5000, minOrder: 30000 },
      category: { category: '리빙', pct: 7, bigPct: 10, minOrder: 20000, max: 5000, bigMax: 10000 },
      brand: { brand: '키위랩스', pct: 12, minOrder: 20000, max: 5000 },
      stack: { pct: 5, bigPct: 7, minOrder: 10000, max: 3000, bigMax: 5000 },
      card: { pct: 7, minOrder: 0, max: 5000 }
    },
    otsinsa: {
      platform: { pct: 10, bigPct: 12, minOrder: 50000, max: 10000, bigMax: 15000 },
      fixed: { value: 5000, bigValue: 10000, minOrder: 50000 },
      category: { category: '패션', pct: 10, bigPct: 12, minOrder: 50000, max: 10000, bigMax: 15000 },
      brand: { brand: '모노옷장', pct: 15, minOrder: 50000, max: 15000, label: '모노옷장 아우터·패션 전용 15% 쿠폰' },
      stack: { pct: 5, bigPct: 7, minOrder: 10000, max: 3000, bigMax: 5000 },
      card: { pct: 5, minOrder: 0, max: 10000 }
    },
    alibana: {
      platform: { pct: 7, bigPct: 10, minOrder: 30000, max: 5000, bigMax: 10000 },
      fixed: { value: 3000, bigValue: 5000, minOrder: 30000 },
      category: { category: '테크', pct: 7, bigPct: 10, minOrder: 30000, max: 5000, bigMax: 10000 },
      brand: { brand: '에어북', pct: 12, minOrder: 100000, max: 10000 },
      stack: { pct: 5, bigPct: 7, minOrder: 10000, max: 3000, bigMax: 5000 },
      card: { pct: 7, minOrder: 0, max: 5000 }
    },
    lightning: {
      platform: { pct: 7, bigPct: 10, minOrder: 100000, max: 10000, bigMax: 15000 },
      fixed: { value: 5000, bigValue: 10000, minOrder: 300000 },
      category: { category: '가전', pct: 7, bigPct: 10, minOrder: 100000, max: 10000, bigMax: 15000 },
      brand: { brand: '볼트코어', pct: 12, minOrder: 300000, max: 15000 },
      stack: { pct: 5, bigPct: 7, minOrder: 10000, max: 3000, bigMax: 5000 },
      card: { pct: 7, minOrder: 0, max: 10000 }
    }
  };
  function getPlatformCoupons(pid, month) {
    const p = PLATFORMS[pid];
    const theme = getMonthTheme(month);
    const spec = PLATFORM_COUPON_SPECS[pid];
    if (!p || !p.coupon || !spec) return [];
    const big = !!theme.bigSale;
    const m = Number(month);
    const out = [];

    const pl = spec.platform;
    const plPct = big ? pl.bigPct : pl.pct;
    const plMax = big ? pl.bigMax : pl.max;
    out.push({
      id: `${pid}-${m}-platform`, slot: 'base', kind: 'platform', type: 'percent', value: plPct,
      maxDiscount: plMax, minOrder: pl.minOrder,
      label: `${big ? '빅세일 ' : ''}${p.name} ${plPct}% 할인 쿠폰`, tag: big ? '빅세일' : '상시',
      desc: `플랫폼 전체 · 최소 ${won(pl.minOrder)} 이상 · 최대 ${won(plMax)} 할인`
    });

    const fx = spec.fixed;
    const fxVal = big ? fx.bigValue : fx.value;
    out.push({
      id: `${pid}-${m}-fixed`, slot: 'base', kind: 'fixed', type: 'fixed', value: fxVal,
      maxDiscount: null, minOrder: fx.minOrder,
      label: `${p.name} 선착순 ${won(fxVal)} 쿠폰`, tag: big ? '빅세일 정액' : '선착순',
      desc: `플랫폼 전체 · 최소 ${won(fx.minOrder)} 이상 · ${won(fxVal)} 정액 할인`
    });

    const ct = spec.category;
    const ctPct = big ? ct.bigPct : ct.pct;
    const ctMax = big ? ct.bigMax : ct.max;
    out.push({
      id: `${pid}-${m}-category`, slot: 'base', kind: 'category', type: 'percent', value: ctPct,
      maxDiscount: ctMax, minOrder: ct.minOrder, category: ct.category,
      label: `${big ? '빅세일 ' : ''}${ct.category} 전용 ${ctPct}% 쿠폰`, tag: '카테고리',
      desc: `${ct.category} 카테고리 전용 · 최소 ${won(ct.minOrder)} 이상 · 최대 ${won(ctMax)} 할인`
    });

    const br = spec.brand;
    out.push({
      id: `${pid}-${m}-brand`, slot: 'base', kind: 'brand', type: 'percent', value: br.pct,
      maxDiscount: br.max, minOrder: br.minOrder, brand: br.brand,
      label: br.label || `${br.brand} 전용 ${br.pct}% 쿠폰`, tag: '브랜드',
      desc: `${br.brand} 브랜드 전용 · 최소 ${won(br.minOrder)} 이상 · 최대 ${won(br.max)} 할인`
    });

    const st = spec.stack;
    const stPct = big ? st.bigPct : st.pct;
    const stMax = big ? st.bigMax : st.max;
    out.push({
      id: `${pid}-${m}-stack`, slot: 'stack', kind: 'stack', type: 'percent', value: stPct,
      maxDiscount: stMax, minOrder: st.minOrder,
      label: `${big ? '빅세일 ' : ''}중복 가능 ${stPct}% 추가 쿠폰`, tag: '중복',
      desc: `기본 쿠폰과 1장 더 중복 가능 · 최소 ${won(st.minOrder)} 이상 · 최대 ${won(stMax)} 할인`
    });

    const cd = spec.card;
    out.push({
      id: `${pid}-${m}-card`, slot: 'card', kind: 'card', type: 'percent', value: cd.pct,
      maxDiscount: cd.max, minOrder: cd.minOrder, issuer: '상상카드',
      label: `상상카드 ${cd.pct}% 즉시할인`, tag: '카드',
      desc: `상상페이 결제 시 즉시할인 · 최대 ${won(cd.max)} 할인${cd.minOrder ? ` · 최소 ${won(cd.minOrder)} 이상` : ' · 최소 금액 없음'}`
    });
    return out;
  }

  /* 자체 제작 심플 SVG 로고 심볼 (실제 브랜드 로고와 무관) */
  function platformLogoSvg(id, size = 22) {
    const p = PLATFORMS[id];
    const c = p ? p.color : '#111827';
    let inner = '';
    if (id === 'coupbang') {
      /* v33: 새빵 — v31 이전 빵(bun) 심볼 복원 (해+상자 심볼 제거) */
      inner = `<path d="M10.5 18.6a7.8 7.8 0 1 1 2.8 5.9" stroke="#fff" stroke-width="3.1" fill="none" stroke-linecap="round"/>
               <circle cx="18.2" cy="17.2" r="2.5" fill="#fff"/>`;
    } else if (id === 'nava') {
      /* v33: 풀마켓 — 잎사귀(leaf) 전용 심볼 (돋보기 제거) */
      inner = `<path d="M25.6 8.4C17.2 8.6 11 13 11 19.4c0 2 .5 3.5 1.4 4.8 1.2-3.7 3.6-6.5 7.3-8.5-2.4 2.6-4 5.4-4.7 8.4 1.1.4 2.2.6 3.4.6 6.2 0 10.3-5.4 10.5-13.7-1.2-.9-2.5-1.7-4.3-2.6z" fill="#fff"/>
               <path d="M12.9 24.4 10.6 27.1" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>`;
    } else if (id === '12st') {
      /* v32: 타임픽 — 시계(clock) 심볼 (구 '12' 텍스트 제거) */
      inner = `<circle cx="17" cy="17" r="9.1" stroke="#fff" stroke-width="2.8" fill="none"/>
               <path d="M17 11.5V17l3.9 2.4" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (id === 'otsinsa') {
      inner = `<circle cx="17" cy="9.6" r="2.3" stroke="#fff" stroke-width="2.2" fill="none"/>
               <path d="M17 12.2v2.2M17 14.4l-9.8 6.9h19.6L17 14.4" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (id === 'alibana') {
      /* v32: 직구포트 — 종이비행기 심볼 */
      inner = `<path d="M6.8 16.9 27.4 7.6l-6 19.1-4.6-7.3-6.2-1.5z" stroke="#fff" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
               <path d="M16.8 19.4 27.4 7.6" stroke="#fff" stroke-width="2.4"/>`;
    } else if (id === 'lightning') {
      /* 번개전자 — 블루 배경에 노란 번개 심볼 */
      inner = `<path d="M19.4 4.8 10.6 18.4h4.7l-1.9 10.8 9.3-14.2h-4.8z" fill="#facc15" stroke="#facc15" stroke-width="1.1" stroke-linejoin="round"/>`;
    } else {
      /* 메종 상상 백화점 — 골드 배경에 딥차콜 엠블렘 */
      inner = `<path d="M9.5 24.5V13l7.5 6.5 7.5-6.5v11.5" stroke="#1c1c1f" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
               <path d="M17 5.5l1.7 3.6 3.6 1.7-3.6 1.7-1.7 3.6-1.7-3.6-3.6-1.7 3.6-1.7z" fill="#1c1c1f"/>`;
    }
    if (id === 'lightning') {
      return `<svg class="plogo" width="${size}" height="${size}" viewBox="0 0 34 34" aria-hidden="true">
        <defs><linearGradient id="boltG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563eb"/><stop offset="1" stop-color="#0284c7"/></linearGradient></defs>
        <rect width="34" height="34" rx="10" fill="url(#boltG)"/>${inner}</svg>`;
    }
    return `<svg class="plogo" width="${size}" height="${size}" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="10" fill="${c}"/>${inner}</svg>`;
  }

  /* ---------- 배달료 및 무료배송 기준 ---------- */
  /* 일반 쇼핑몰 4곳: 3,000원 / 40,000원 이상 무료 · 모노옷장·번개전자: 5,000원 / 100,000원 이상 무료 · 백화점: 10,000원 / 400,000원 이상 무료 */
  const SHIPPING_POLICIES = {
    coupbang: { fee: 3000, freeThreshold: 40000 },
    nava: { fee: 3000, freeThreshold: 40000 },
    '12st': { fee: 3000, freeThreshold: 40000 },
    alibana: { fee: 3000, freeThreshold: 40000 },
    otsinsa: { fee: 5000, freeThreshold: 100000 },
    lightning: { fee: 5000, freeThreshold: 100000 },
    dept: { fee: 10000, freeThreshold: 400000 }
  };
  function getShippingPolicy(pid) {
    return SHIPPING_POLICIES[pid] || { fee: 3000, freeThreshold: 40000 };
  }
  function shippingFor(pid, amount) {
    const policy = getShippingPolicy(pid);
    const eligible = Math.max(0, policy.freeThreshold - Math.max(0, Number(amount) || 0));
    return {
      fee: policy.fee,
      freeThreshold: policy.freeThreshold,
      free: eligible <= 0,
      shipping: eligible <= 0 ? 0 : policy.fee,
      remaining: eligible
    };
  }

  /* ---------- 상품별 입점 플랫폼 분포 (1~4개 몰만 취급 · 시드 기반 결정적 분포) ---------- */
  /* 모노옷장는 의류 전용이므로 모노옷장 라인업(패션 의류)에만 명시적으로 입점합니다.
     비의류 패션 잡화(신발·가방·모자·액세서리)는 새빵·풀마켓·타임픽·직구포트에서만 판매합니다. */
  const PLATFORM_PROFILES = {
    '테크': ['coupbang', 'nava', '12st', 'alibana'],
    '패션': ['coupbang', 'nava', '12st', 'alibana'],
    '식품': ['coupbang', 'nava', '12st', 'alibana'],
    '리빙': ['coupbang', 'nava', '12st', 'alibana'],
    '가전': ['lightning', 'coupbang', 'nava', '12st', 'alibana']
  };
  function hashString(str) {
    let h = 2166136261;
    const s = String(str);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(seed) {
    return function () {
      let t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function seededShuffle(arr, seed) {
    const rand = mulberry32(seed);
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  /* v33: 직구포트(alibana)는 해외직구(overseas === true) 전용 몰입니다.
     - exclusivePlatform === 'alibana'는 overseas 상품만 허용
     - 명시 platforms 배열에 alibana가 있으면 overseas 상품만 유지(국내 상품은 제거)
     - 시드 해시 분포에서도 국내 상품은 alibana 후보 풀에서 제외 — 새로 생성되는 상품이
       무작위로 직구포트에 입점하지 않습니다. */
  const OVERSEAS_ONLY_MARKETS = ['alibana'];
  function isOverseasSpec(spec) { return !!(spec && spec.overseas === true); }
  function resolvePlatforms(spec = {}) {
    const overseas = isOverseasSpec(spec);
    if (spec.exclusivePlatform) {
      if (!(OVERSEAS_ONLY_MARKETS.includes(spec.exclusivePlatform) && !overseas)) return [spec.exclusivePlatform];
      /* 국내 상품이 직구포트 단독으로 지정된 경우 일반 몰 풀로 재배정(고아 방지) */
    }
    if (Array.isArray(spec.platforms) && spec.platforms.length) {
      const plats = spec.platforms.filter((pid, i, a) => PLATFORMS[pid] && a.indexOf(pid) === i)
        .filter((pid) => overseas || pid !== 'alibana').slice(0, 4);
      if (plats.length) return plats;
    }
    const basePool = (PLATFORM_PROFILES[spec.category] || PLATFORM_ORDER).filter((id) => id !== 'lightning');
    const pool = overseas ? basePool.slice() : basePool.filter((id) => id !== 'alibana');
    const seed = hashString(`${spec.id || ''}|${spec.name || ''}|${spec.category || ''}`);
    const rand = mulberry32(seed);
    const shuffled = seededShuffle(pool, seed);
    const must = pool[0];
    const rest = shuffled.filter((id) => id !== must);
    const maxN = Math.min(4, pool.length);
    const r = rand();
    const count = maxN <= 2 ? maxN : (r < 0.30 ? 2 : r < 0.75 ? 3 : maxN);
    let chosen = [must, ...rest.slice(0, count - 1)];
    /* 해외직구 상품은 직구포트에 반드시 입점 */
    if (overseas && !chosen.includes('alibana')) chosen = [...chosen.slice(0, Math.max(1, chosen.length - 1)), 'alibana'];
    const anchorPos = Math.max(0, (spec.anchor ?? 0) % chosen.length);
    return [...chosen.slice(anchorPos), ...chosen.slice(0, anchorPos)];
  }

  /* ---------- 몰별 가격 오퍼 생성 ----------
     상품마다 1~4개 몰만 입점하며, 첫 번째 몰이 기본가 최저가.
     단독판매(exclusivePlatform) 상품은 해당 몰 1곳에서만 구매할 수 있습니다.
     쿠폰은 상품별이 아니라 각 플랫폼 이벤트 페이지에서 발급한 플랫폼 쿠폰으로 적용됩니다. */
  function buildOffers(street, anchorIdx, spec = {}) {
    const P = r100(street);
    const platforms = resolvePlatforms({ ...spec, anchor: spec.anchor ?? anchorIdx ?? 0 });
    const bumpRates = [0, 0.02, 0.035, 0.055];
    const bumpMin = [0, 1000, 1500, 2500];
    return platforms.map((pid, i) => {
      const price = i === 0 ? P : P + Math.max(bumpMin[i], r100(P * bumpRates[i]));
      /* 배달비는 오퍼에 고정하지 않고 플랫폼별 배달료 정책(getShippingPolicy)으로 결제 시점 금액에 따라 계산합니다. */
      return { pid, price, shipping: 0 };
    });
  }

  /* ---------- 실사 사진 경로 유틸 (모든 상품 이미지는 assets/products/*.webp 실사 사진만 사용) ---------- */
  const DEFAULT_PHOTO = 'assets/products/p1.webp';
  const REAL_PHOTO_RE = /^assets\/products\/[a-z0-9_]+\.webp$/i;
  function isRealPhoto(src) {
    return typeof src === 'string' && REAL_PHOTO_RE.test(src);
  }

  /* 실사 사진 경로(assets/products/{stem}.webp) → 카테고리별 상세 설명 이미지(assets/details/{stem}.webp) */
  function photoStem(src) {
    if (typeof src !== 'string') return '';
    const m = src.match(/assets\/(?:products|details)\/([a-z0-9_]+)\.(?:jpe?g|webp)(?:[?#].*)?$/i);
    return m ? m[1].toLowerCase() : '';
  }
  function detailImgForPhoto(photo) {
    /* 파일명은 항상 소문자 stems(assets/details/*.webp)와 1:1 대응 — 대소문자 차이로 인한 누락 방지 */
    const stem = photoStem(photo) || 'p1';
    return `assets/details/${stem}.webp`;
  }

  /* v13: 상세 이미지 전수 점검 유틸 — 카탈로그(일반·번개전자·광고·백화점) + GEN_ITEMS 템플릿의
     모든 대표 사진 stem이 assets/details/*.webp와 1:1로 존재하는지 런타임에 대조합니다. */
  let _detailStems = null;
  function knownDetailStems() {
    if (_detailStems) return _detailStems;
    const set = new Set(['p1']);
    const add = (arr) => (arr || []).forEach((s) => {
      const st = photoStem(s && (s.photo || s.img));
      if (st) set.add(st);
    });
    add(BASE_SPECS); add(ELEC_SPECS); add(AD_SPECS); add(LUXURY_SPECS);
    if (typeof GEN_ITEMS !== 'undefined' && GEN_ITEMS) {
      Object.values(GEN_ITEMS).flat().forEach((t) => { const st = photoStem(t && t.photo); if (st) set.add(st); });
    }
    _detailStems = set;
    return set;
  }
  function hasDetailAsset(photo) {
    const st = photoStem(photo);
    return !!st && knownDetailStems().has(st);
  }
  /* 카테고리별 대표 상세 이미지(알 수 없는 커스텀 상품의 즉시 표시용 폴백) */
  const DETAIL_FALLBACK_BY_CAT = {
    '테크': 'p1', '패션': 'p5', '식품': 'p9', '리빙': 'p44', '가전': 'elec1',
    '부티크': 'lux9', '고메': 'lux_food1', '테크·오디오': 'lux5'
  };
  /* 상품 1건의 상세 설명 이미지 경로를 항상 확정합니다.
     - 자체 detailImg/photo가 assets/details 파일과 매칭되면 그 파일 사용(dynamic:false)
     - GEN_ITEMS 템플릿과 매칭되면 템플릿 사진의 상세 파일 사용(dynamic:false)
     - 어떤 파일과도 매칭되지 않는 동적/임의 상품은 카테고리 대표 이미지를 우선 표시하고
       app.js가 상품 대표 사진·카테고리·스펙으로 캔버스 상세 이미지를 즉시 렌더링합니다(dynamic:true) */
  function resolveDetailInfo(product) {
    const p = product || {};
    const stems = knownDetailStems();
    const matchSrc = (src) => {
      const st = photoStem(src);
      return (st && stems.has(st)) ? `assets/details/${st}.webp` : '';
    };
    for (const cand of [p.detailImg, p.photo, p.img, p.imgWide]) {
      const hit = matchSrc(cand);
      if (hit) return { src: hit, dynamic: false, matched: 'self' };
    }
    if (typeof findGenTemplateFor === 'function') {
      const tpl = findGenTemplateFor(p);
      if (tpl) {
        const hit = matchSrc(tpl.photo);
        if (hit) return { src: hit, dynamic: false, matched: 'gen-template' };
      }
    }
    const fbStem = DETAIL_FALLBACK_BY_CAT[p.category] || DETAIL_FALLBACK_BY_CAT[p.line] || 'p1';
    return { src: `assets/details/${fbStem}.webp`, dynamic: true, matched: 'category-fallback', fallbackStem: fbStem };
  }

  /* ---------- v21: 상세 갤러리(스와이프 썸네일) · 색상 바리에이션 ----------
     gallery: [대표 원본, 라이프스타일(또는 디테일 확대), ...색상 cut]
     colors: [{ name, slug, img, swatch }] — 탭하면 해당 색상 사진 슬라이드로 이동 */
  let _galleryByPhoto = {};
  function rebuildGalleryIndex() {
    _galleryByPhoto = {};
    const add = (arr) => (arr || []).forEach((s) => {
      if (s && s.photo && Array.isArray(s.gallery) && s.gallery.length) {
        _galleryByPhoto[s.photo] = { gallery: s.gallery.slice(), colors: Array.isArray(s.colors) ? s.colors.slice() : [] };
      }
    });
    add(BASE_SPECS); add(ELEC_SPECS); add(AD_SPECS); add(LUXURY_SPECS);
  }
  function galleryFallbackFor(photo) {
    const hit = _galleryByPhoto[photo];
    if (hit && hit.gallery.length) return hit.gallery.slice();
    const stem = photoStem(photo);
    if (stem) return [photo, detailImgForPhoto(photo)];
    return [photo];
  }

  function hydrateProduct(s) {
    /* SVG 일러스트 폴백 제거 — photo가 없거나 실사 경로가 아니면 기본 실사 사진(p1.webp)으로 대체 */
    const photo = isRealPhoto(s.photo) ? s.photo : DEFAULT_PHOTO;
    const offers = buildOffers(s.street, s.anchor ?? 0, s);
    const exclusivePlatform = s.exclusivePlatform || (offers.length === 1 ? offers[0].pid : null);
    const gallery = (Array.isArray(s.gallery) && s.gallery.length) ? s.gallery.slice() : galleryFallbackFor(photo);
    const colors = Array.isArray(s.colors) ? s.colors : [];
    return {
      ...s,
      photo,
      /* v33: 직구포트 전용화 — 해외직구(글로벌 직배송) 상품 플래그 */
      overseas: s.overseas === true,
      exclusivePlatform: exclusivePlatform || null,
      offers,
      img: photo,
      imgWide: photo,
      detailImg: detailImgForPhoto(photo),
      gallery,
      colors
    };
  }

  /* ---------- 백화점 VIP 등급 & 럭셔리 라인업 ---------- */
  const VIP_TIERS = [
    { id: 'classic', name: 'CLASSIC', min: 0, rate: 0, color: '#bdb6a5',
      perks: ['기본가 구매', '전용 컨시어지 기프트 포장'] },
    { id: 'silver', name: 'SILVER', min: 3000000, rate: 3, color: '#c7ccd6',
      perks: ['상시 3% VIP 우대', '전용 라운지 웰컴 드링크 카드'] },
    { id: 'gold', name: 'GOLD', min: 15000000, rate: 5, color: '#d4af37',
      perks: ['상시 5% VIP 우대', '무료 발렛 · 화이트글러브 전용 배송'] },
    { id: 'platinum', name: 'PLATINUM', min: 40000000, rate: 8, color: '#d9dee7',
      perks: ['상시 8% VIP 우대', '시크릿 프라이빗 상품 구매 해금'] },
    { id: 'royal', name: 'ROYAL BLACK', min: 100000000, rate: 12, color: '#c8a253',
      perks: ['상시 12% VIP 우대', '전담 퍼스널 쇼퍼 배지 · 최우선 단독 배송'] }
  ];

  function hydrateLuxury(s) {
    const lineLabel = s.line === 'gourmet' ? '고메 식품관' : s.line === 'tech' ? '테크·오디오' : '패션 하우스';
    const house = LUXURY_HOUSES[s.house] || LUXURY_HOUSES.belluton;
    return {
      ...s,
      isLuxury: true,
      exclusivePlatform: 'dept',
      house: house.id,
      houseName: house.name,
      houseEn: house.en,
      houseColor: house.color,
      houseAccent: house.accent,
      houseZone: house.zone || 'fashion',
      lineLabel,
      category: s.line === 'gourmet' ? '고메' : s.line === 'tech' ? '테크·오디오' : '부티크',
      msrp: s.price,
      street: s.price,
      /* 백화점 상품은 몰별 가격비교·쿠폰 없이 단일 백화점 오퍼 + VIP 등급 우대만 적용 (100% 백화점 단독) */
      offers: [{ pid: 'dept', price: s.price, shipping: 0 }],
      img: s.photo,
      imgWide: s.photo,
      detailImg: detailImgForPhoto(s.photo),
      gallery: (Array.isArray(s.gallery) && s.gallery.length) ? s.gallery.slice() : galleryFallbackFor(s.photo),
      colors: Array.isArray(s.colors) ? s.colors : []
    };
  }
  /* ---------- v34: 가상 출근 커리어 사다리(21단계) · 현실적인 세후 · 월세 제외 가처분 월급 ----------
     - 직업은 자유 선택이 아니라 출근(출석체크) 레벨업으로만 올라갑니다. 순서 고정.
     - 각 직급의 현실적인 한국 세후 근로소득(net)에서 주거비(rent)를 뺀 '세후 · 월세 제외 평균 가처분 월급'(salary)으로 단조 증가.
     - 상위 임원·자산가(상무~재벌)는 근로소득에 더해 배당·금융/주식 투자·부동산 임대(월세) 수익(extra)까지 합산해
       주거·유지비를 뺀 현실적인 가처분 소득으로 책정합니다. (salary = net + extra - rent)
     - v30 규칙 유지: 출근·광고 야근에는 돈이 지급되지 않습니다. 월급은 한 달에 1회만,
       그리고 승진(레벨업) 시에는 새 직업의 월급이 즉시 1회 지급됩니다. */
  const CAREER_POINTS_PER_LEVEL = 30;
  const CAREER_BASE_SALARY = 1650000;
  const CAREER_SALARY_TABLE = [
    { level: 1, id: 'construction', name: '건설 막노동', emoji: '🧱', net: 2200000, rent: 550000, extra: 0 },
    { level: 2, id: 'delivery', name: '배달기사', emoji: '🛵', net: 2400000, rent: 550000, extra: 0 },
    { level: 3, id: 'factory', name: '중소기업 공장노동자', emoji: '🏭', net: 2450000, rent: 500000, extra: 0 },
    { level: 4, id: 'sme-contract', name: '중소기업 비정규직', emoji: '📄', net: 2500000, rent: 450000, extra: 0 },
    { level: 5, id: 'sme-regular', name: '중소기업 정규직', emoji: '💼', net: 2650000, rent: 450000, extra: 0 },
    { level: 6, id: 'good-sme-contract', name: '좋소기업 비정규직', emoji: '📋', net: 2800000, rent: 450000, extra: 0 },
    { level: 7, id: 'good-sme-regular', name: '좋소기업 정규직', emoji: '🏢', net: 2950000, rent: 450000, extra: 0 },
    { level: 8, id: 'big-contract', name: '대기업 비정규직', emoji: '📑', net: 3100000, rent: 450000, extra: 0 },
    { level: 9, id: 'big-intern', name: '대기업 정규직 인턴', emoji: '🪪', net: 3300000, rent: 550000, extra: 0 },
    { level: 10, id: 'big-staff', name: '대기업 사원', emoji: '👔', net: 3400000, rent: 600000, extra: 0 },
    { level: 11, id: 'big-assistant', name: '대기업 대리', emoji: '🗂️', net: 3900000, rent: 700000, extra: 0 },
    { level: 12, id: 'big-manager', name: '대기업 과장', emoji: '📊', net: 4500000, rent: 800000, extra: 0 },
    { level: 13, id: 'big-deputy', name: '대기업 차장', emoji: '📈', net: 5200000, rent: 900000, extra: 0 },
    { level: 14, id: 'big-director', name: '대기업 부장', emoji: '🏅', net: 6200000, rent: 1000000, extra: 0 },
    { level: 15, id: 'big-executive', name: '대기업 이사', emoji: '🎖️', net: 7500000, rent: 1000000, extra: 0 },
    { level: 16, id: 'big-senior', name: '대기업 상무', emoji: '💠', net: 9000000, rent: 1000000, extra: 4000000 },
    { level: 17, id: 'big-vp-senior', name: '대기업 전무', emoji: '🔷', net: 11000000, rent: 1000000, extra: 12000000 },
    { level: 18, id: 'big-vicepresident', name: '대기업 부사장', emoji: '💎', net: 15000000, rent: 2000000, extra: 27000000 },
    { level: 19, id: 'big-president', name: '대기업 사장', emoji: '🏆', net: 22000000, rent: 2000000, extra: 60000000 },
    { level: 20, id: 'chairman', name: '회장', emoji: '👑', net: 30000000, rent: 5000000, extra: 275000000 },
    { level: 21, id: 'chaebol', name: '재벌', emoji: '💰', net: 40000000, rent: 40000000, extra: 2000000000 }
  ];
  const CAREER_LADDER = CAREER_SALARY_TABLE.map((e) => Object.assign({}, e, { salary: e.net + (e.extra || 0) - e.rent }));
  const CAREER_MAX_LEVEL = CAREER_LADDER.length;
  function careerSalaryForLevel(level) {
    const n = Math.max(1, Math.min(CAREER_MAX_LEVEL, Math.floor(Number(level) || 1)));
    return CAREER_LADDER[n - 1].salary;
  }
  function careerRaiseForLevel(level) {
    const n = Math.max(1, Math.floor(Number(level) || 1));
    if (n >= CAREER_MAX_LEVEL) return 0;
    return CAREER_LADDER[n].salary - CAREER_LADDER[n - 1].salary;
  }
  function careerDailyWageForLevel(level) {
    return Math.round(careerSalaryForLevel(level) / 20);
  }
  function careerIsAssetTier(level) {
    const n = Math.max(1, Math.min(CAREER_MAX_LEVEL, Math.floor(Number(level) || 1)));
    return (CAREER_LADDER[n - 1].extra || 0) > 0;
  }
  CAREER_LADDER.forEach((e) => {
    e.nameKey = 'career.job.' + e.id;
    e.salary = careerSalaryForLevel(e.level);
    e.raise = careerRaiseForLevel(e.level);
  });

  /* ---------- 가상 브랜드 · 신상 생성 엔진 ---------- */
  /* 카테고리별 전용 브랜드 접두사·접미사 풀 — 한 브랜드가 서로 무관한 카테고리를 팔지 않도록
     카테고리마다 다른 풀만 조합합니다. (예: 식품 → ~키친/~팩토리/~농원/~로스터스, 테크 → ~랩스/~테크/~펄스,
     패션 → ~웨어/~테일러/~아틀리에, 리빙 → ~홈/~리빙/~우드) */
  const GEN_BRANDS_BY_CAT = {
    '테크': { prefixes: ['네오', '아우라', '키위', '하이브', '오로라', '몬드', '벨로', '네온'], suffixes: ['랩스', '테크', '펄스'] },
    '패션': { prefixes: ['벨벳', '솔라', '노르딕', '몬드', '벨로', '오로라', '스트라이드', '밀라노'], suffixes: ['웨어', '테일러', '아틀리에'] },
    '식품': { prefixes: ['마일드', '바삭', '그린', '제로', '말차', '햇살', '포켓', '들꽃'], suffixes: ['키친', '팩토리', '농원', '로스터스'] },
    '리빙': { prefixes: ['모던', '노르딕', '코지', '브릭', '루미', '시더', '아로마', '네오'], suffixes: ['홈', '리빙', '우드'] }
  };

  /* GEN_ITEMS: 가상 신상 생성 템플릿 50종 — 모두 기본 카탈로그 p1~p50 실사 사진과 1:1 매칭.
     shape는 SVG 일러스트 시절 저장된 기존 생성 상품을 실사 사진으로 마이그레이션할 때의 매칭 키로만 남겨 둔다. */
  const GEN_ITEMS = {
    '테크': [
      { item: '무선헤드폰', shape: 'headphones', photo: 'assets/products/p1.webp', min: 79000, max: 159000, tagline: '공간음향 · 40시간 재생', tags: ['무료배송', '신제품'] },
      { item: '미니 빔프로젝터', shape: 'projector', photo: 'assets/products/p2.webp', min: 139000, max: 259000, tagline: '100인치 캐스트 · 자동초점', tags: ['무료배송', '신제품'] },
      { item: '무선 기계식 키보드', shape: 'keyboard', photo: 'assets/products/p3.webp', min: 69000, max: 139000, tagline: '저소음 스위치 · 무선 3모드', tags: ['무료배송', '신제품'] },
      { item: '스마트워치', shape: 'watch', photo: 'assets/products/p4.webp', min: 129000, max: 229000, tagline: '수면코칭 · 7일 배터리', tags: ['무료배송', '신제품'] },
      { item: '블루투스 스피커', shape: 'speaker', photo: 'assets/products/p26.webp', min: 39000, max: 99000, tagline: '360도 사운드 · 방수', tags: ['무료배송', '신제품'] },
      { item: '알루미늄 노트북 거치대', shape: 'laptopstand', photo: 'assets/products/p18.webp', min: 19900, max: 39900, tagline: '6단 높이조절 · 접이식', tags: ['무료배송', '신제품'] },
      { item: '미니 보조배터리', shape: 'powerbank', photo: 'assets/products/p19.webp', min: 14900, max: 34900, tagline: '초고속 30W · 도킹형', tags: ['무료배송', '신제품'] },
      { item: '무선 마우스', shape: 'mouse', photo: 'assets/products/p20.webp', min: 12900, max: 29900, tagline: '무소음 클릭 · 듀얼 연결', tags: ['무료배송', '신제품'] },
      { item: '스마트 체중계', shape: 'scale', photo: 'assets/products/p21.webp', min: 19900, max: 49900, tagline: '체성분 12종 측정 · 앱 연동', tags: ['무료배송', '신제품'] },
      { item: 'ANC 이어버드', shape: 'earbuds', photo: 'assets/products/p22.webp', min: 59000, max: 119000, tagline: '액티브 노이즈캔슬링 · 32시간', tags: ['무료배송', '신제품'] },
      { item: '데스크 모니터 라이트', shape: 'monitorlight', photo: 'assets/products/p23.webp', min: 19900, max: 39900, tagline: '무단차 조광 · 3가지 색온도', tags: ['무료배송', '신제품'] },
      { item: '4K 웹캠', shape: 'webcam', photo: 'assets/products/p24.webp', min: 39000, max: 79000, tagline: '노이즈 캔슬 마이크 · 자동 초점', tags: ['무료배송', '신제품'] },
      { item: '5K 액션캠', shape: 'actioncam', photo: 'assets/products/p25.webp', min: 129000, max: 279000, tagline: '손떨림 보정 · 30m 방수', tags: ['무료배송', '신제품'] }
    ],
    '패션': [
      { item: '오버핏 후드', shape: 'hoodie', photo: 'assets/products/p5.webp', min: 39000, max: 69000, tagline: '420g 헤비웨이트 · 남녀공용', tags: ['무료배송', '신제품'] },
      { item: '데님 자켓', shape: 'jacket', photo: 'assets/products/p6.webp', min: 59000, max: 99000, tagline: '빈티지 워싱 · 오버핏', tags: ['무료배송', '신제품'] },
      { item: '캔버스 스니커즈', shape: 'sneaker', photo: 'assets/products/p91.webp', min: 39000, max: 79000, tagline: '쿠션 인솔 · 4계절', tags: ['무료배송', '신제품'] },
      { item: '미니 크로스백', shape: 'bag', photo: 'assets/products/p8.webp', min: 29000, max: 59000, tagline: '데일리 나일론 · 3포켓', tags: ['무료배송', '신제품'] },
      { item: '클래식 트렌치코트', shape: 'trench', photo: 'assets/products/p27.webp', min: 79000, max: 159000, tagline: '방수 코튼 · 허리 벨트', tags: ['무료배송', '신제품'] },
      { item: '캐시미어 블렌드 머플러', shape: 'scarf', photo: 'assets/products/p92.webp', min: 19900, max: 49000, tagline: '극세사 울 70% · 180cm', tags: ['무료배송', '신제품'] },
      { item: '경량 패딩 점퍼', shape: 'padding', photo: 'assets/products/p29.webp', min: 59000, max: 129000, tagline: '덕다운 80% · 240g 초경량', tags: ['무료배송', '신제품'] },
      { item: '천연 레더 벨트', shape: 'belt', photo: 'assets/products/p30.webp', min: 15900, max: 39900, tagline: '이탈리안 소가죽 · 자동 버클', tags: ['무료배송', '신제품'] },
      { item: '편광 선글라스', shape: 'sunglasses', photo: 'assets/products/p31.webp', min: 19900, max: 59900, tagline: 'UV400 · 데일리 라운드', tags: ['무료배송', '신제품'] },
      { item: '워시드 볼캡', shape: 'cap', photo: 'assets/products/p32.webp', min: 12900, max: 29900, tagline: '오염 방수 코팅 · 6패널', tags: ['무료배송', '신제품'] },
      { item: '니트 가디건', shape: 'cardigan', photo: 'assets/products/p33.webp', min: 29900, max: 79000, tagline: '울 30% · 오버핏 라운드', tags: ['무료배송', '신제품'] },
      { item: '데일리 백팩', shape: 'backpack', photo: 'assets/products/p34.webp', min: 29900, max: 69900, tagline: '20L 대용량 · 노트북 수납', tags: ['무료배송', '신제품'] },
      { item: '조거 팬츠', shape: 'jogger', photo: 'assets/products/p35.webp', min: 19900, max: 49900, tagline: '4way 신축성 · 밴딩 허리', tags: ['무료배송', '신제품'] }
    ],
    '식품': [
      { item: '프로틴칩', shape: 'chips', photo: 'assets/products/p9.webp', min: 14900, max: 29900, tagline: '박스 세트 · 고단백 스낵', tags: ['무료배송', '신제품'] },
      { item: '콜드브루 원액', shape: 'bottle', photo: 'assets/products/p10.webp', min: 14900, max: 29900, tagline: '100% 아라비카 · 무가당', tags: ['무료배송', '신제품'] },
      { item: '저당 그래놀라', shape: 'granola', photo: 'assets/products/p11.webp', min: 12900, max: 24900, tagline: '당류 2g · 견과 듬뿍', tags: ['무료배송', '신제품'] },
      { item: '말차 라떼 믹스', shape: 'matcha', photo: 'assets/products/p12.webp', min: 11900, max: 22900, tagline: '제주 유기농 말차 · 개별포장', tags: ['무료배송', '신제품'] },
      { item: '유기농 콤부차', shape: 'kombucha', photo: 'assets/products/p93.webp', min: 14900, max: 29900, tagline: '제로 슈거 · 120ml 12병', tags: ['무료배송', '신제품'] },
      { item: '아몬드 브리즈', shape: 'almondmilk', photo: 'assets/products/p37.webp', min: 11900, max: 24900, tagline: '고소한 아몬드 100% · 무첨가', tags: ['무료배송', '신제품'] },
      { item: '하루한봉 견과류', shape: 'nuts', photo: 'assets/products/p38.webp', min: 14900, max: 29900, tagline: '매일 한 봉 · 25g 30포', tags: ['무료배송', '신제품'] },
      { item: '드립백', shape: 'dripbag', photo: 'assets/products/p39.webp', min: 11900, max: 24900, tagline: '스페셜티 원두 · 10g 30봉', tags: ['무료배송', '신제품'] },
      { item: '유청 프로틴 쉐이크', shape: 'protein', photo: 'assets/products/p40.webp', min: 19900, max: 39900, tagline: '단백질 27g · 초코맛', tags: ['무료배송', '신제품'] },
      { item: '무설탕 다크초콜릿', shape: 'darkchoco', photo: 'assets/products/p94.webp', min: 11900, max: 24900, tagline: '카카오 85% · 말토스 제로', tags: ['무료배송', '신제품'] },
      { item: '탄산수', shape: 'sparkling', photo: 'assets/products/p42.webp', min: 8900, max: 19900, tagline: '제로 칼로리 · 500ml 20병', tags: ['무료배송', '신제품'] },
      { item: '흑임자 라떼', shape: 'blacksesame', photo: 'assets/products/p43.webp', min: 9900, max: 19900, tagline: '국산 흑임자 35% · 무가당', tags: ['무료배송', '신제품'] }
    ],
    '리빙': [
      { item: '에스프레소 머신', shape: 'espresso', photo: 'assets/products/p14.webp', min: 149000, max: 259000, tagline: '15바 압력 · 밀크프로더', tags: ['무료배송', '신제품'] },
      { item: '인체공학 의자', shape: 'chair', photo: 'assets/products/p13.webp', min: 179000, max: 299000, tagline: '허리받침 · 4D 팔걸이', tags: ['무료배송', '신제품'] },
      { item: '무드등', shape: 'lamp', photo: 'assets/products/p15.webp', min: 22900, max: 49000, tagline: '3단계 밝기 · 타이머', tags: ['무료배송', '신제품'] },
      { item: '메모리폼 베개', shape: 'pillow', photo: 'assets/products/p16.webp', min: 39000, max: 69000, tagline: '체형 맞춤 경추지지', tags: ['무료배송', '신제품'] },
      { item: '수납 트롤리', shape: 'trolley', photo: 'assets/products/p17.webp', min: 34900, max: 59000, tagline: '3단 원목 · 바퀴 포함', tags: ['무료배송', '신제품'] },
      { item: '우드 디퓨저', shape: 'diffuser', photo: 'assets/products/p44.webp', min: 15900, max: 34900, tagline: '천연 에센셜오일 · 3개월 지속', tags: ['무료배송', '신제품'] },
      { item: '스탠드 선풍기', shape: 'fan', photo: 'assets/products/p45.webp', min: 39900, max: 89900, tagline: '무소음 BLDC · 12단 풍량', tags: ['무료배송', '신제품'] },
      { item: '물걸레 로봇청소기', shape: 'robotvacuum', photo: 'assets/products/p46.webp', min: 299000, max: 499000, tagline: '자동 물걸레 세척 · 5000Pa', tags: ['무료배송', '신제품'] },
      { item: '음파 전동 칫솔', shape: 'toothbrush', photo: 'assets/products/p47.webp', min: 19900, max: 49900, tagline: '분당 4만회 진동 · 무선 충전', tags: ['무료배송', '신제품'] },
      { item: '머그컵 4종 세트', shape: 'mugset', photo: 'assets/products/p95.webp', min: 19900, max: 42900, tagline: '국내 도예가 제작 · 350ml', tags: ['무료배송', '신제품'] },
      { item: '소이 아로마 캔들', shape: 'candle', photo: 'assets/products/p96.webp', min: 12900, max: 29900, tagline: '천연 소이왁스 · 50시간 연소', tags: ['무료배송', '신제품'] },
      { item: '무선 핸디청소기', shape: 'handvac', photo: 'assets/products/p50.webp', min: 49900, max: 109000, tagline: '흡입력 15000Pa · 35분 사용', tags: ['무료배송', '신제품'] }
    ]
  };

  const GEN_TEMPLATES = Object.values(GEN_ITEMS).flat();

  function findGenTemplateFor(g) {
    if (!g || typeof g !== 'object') return null;
    const name = typeof g.name === 'string' ? g.name : '';
    if (name) {
      const byItem = GEN_TEMPLATES.find((t) => name === t.item || name.endsWith(' ' + t.item));
      if (byItem) return byItem;
    }
    if (g.shape) {
      const byShape = GEN_TEMPLATES.find((t) => t.shape === g.shape);
      if (byShape) return byShape;
    }
    if (isRealPhoto(g.photo)) {
      const exact = GEN_TEMPLATES.find((t) => t.photo === g.photo);
      if (exact) return exact;
    }
    return null;
  }

  /* 저장된 생성 상품(photo 없음 또는 data:image/svg…)을 GEN_ITEMS 매칭 → 실사 사진 경로로 자동 마이그레이션 */
  /* v31: WebP 전환 이전 저장 데이터(구버전 .jpg 경로) 호환 — 같은 stem의 .webp 경로로 정규화 */
  function normalizePhotoPath(src) {
    return typeof src === 'string'
      ? src.replace(/^(assets\/(?:products|gallery|details)\/[a-z0-9_]+)\.jpe?g((?:[?#].*)?)$/i, '$1.webp$2')
      : src;
  }
  function resolveProductPhoto(g) {
    if (g) {
      if (isRealPhoto(normalizePhotoPath(g.photo))) return normalizePhotoPath(g.photo);
      if (isRealPhoto(normalizePhotoPath(g.img))) return normalizePhotoPath(g.img);
      if (isRealPhoto(normalizePhotoPath(g.imgWide))) return normalizePhotoPath(g.imgWide);
    }
    const tpl = findGenTemplateFor(g);
    if (tpl && isRealPhoto(tpl.photo)) return tpl.photo;
    if (g && g.id) {
      const base = BASE_SPECS.find((b) => b.id === g.id);
      if (base && isRealPhoto(base.photo)) return base.photo;
    }
    return DEFAULT_PHOTO;
  }

  function pick(arr, rand = Math.random) { return arr[Math.floor(rand() * arr.length)]; }
  function randInt(min, max, rand = Math.random) { return Math.floor(rand() * (max - min + 1)) + min; }

  let genCounter = 0;
  function generateImaginaryProduct(existingBrands = [], rand = Math.random) {
    const categories = Object.keys(GEN_ITEMS);
    const category = pick(categories, rand);
    const tpl = pick(GEN_ITEMS[category], rand);
    /* 카테고리 전용 접두사·접미사 풀에서만 브랜드명 조합 (기존 브랜드와 겹치지 않게 최대 40회 시도) */
    const catBrands = GEN_BRANDS_BY_CAT[category] || GEN_BRANDS_BY_CAT['리빙'];
    let brand = '';
    for (let i = 0; i < 40; i++) {
      brand = `${pick(catBrands.prefixes, rand)}${pick(catBrands.suffixes, rand)}`;
      if (!existingBrands.includes(brand)) break;
    }
    const street = r100(randInt(tpl.min, tpl.max, rand));
    const msrp = r100(street * (1.32 + rand() * 0.28));
    const anchor = randInt(0, 4, rand);
    genCounter += 1;
    const id = `gen-${Date.now()}-${genCounter}`;
    return hydrateProduct({
      id, brand,
      name: `${brand} ${tpl.item}`,
      category, msrp, street,
      photo: tpl.photo,
      tagline: tpl.tagline,
      tags: tpl.tags,
      badge: 'NEW',
      rating: Math.round((4.4 + rand() * 0.5) * 10) / 10,
      reviews: randInt(48, 2400, rand),
      anchor,
      /* v33: 실시간 생성 상품은 국내 상품 — overseas=false로 직구포트 입점을 막습니다 */
      overseas: false,
      isGenerated: true,
      createdAt: Date.now()
    });
  }


  /* ---------- 카탈로그 로딩 (catalog.json → hydrate) ---------- */
  /* 원본 데이터는 저장소 루트의 catalog.json 하나입니다. HTTP(S)에서는 fetch('catalog.json')로 읽고,
     file:// 처럼 fetch가 막힌 환경이나 네트워크 실패 시에는 아래 내장 FALLBACK_CATALOG 스냅샷을 사용합니다.
     tools/ai_weekly_update.py는 catalog.json을 갱신할 때 이 폴백 스냅샷도 함께 최신화합니다. */
  function applyCatalog(cat, source) {
    if (!cat || typeof cat !== 'object' || !Array.isArray(cat.baseSpecs) || !Array.isArray(cat.elecSpecs)) {
      throw new Error('invalid catalog');
    }
    LUXURY_HOUSES = (cat.luxuryHouses && typeof cat.luxuryHouses === 'object') ? cat.luxuryHouses : {};
    LUXURY_ZONES = (cat.luxuryZones && typeof cat.luxuryZones === 'object') ? cat.luxuryZones : {};
    const houseKeys = Object.keys(LUXURY_HOUSES);
    LUXURY_HOUSE_ORDER = houseKeys.filter((k) => (LUXURY_HOUSES[k].zone || 'fashion') === 'fashion');
    GOURMET_BRAND_ORDER = houseKeys.filter((k) => LUXURY_HOUSES[k].zone === 'gourmet');
    TECH_BRAND_ORDER = houseKeys.filter((k) => LUXURY_HOUSES[k].zone === 'tech');
    LUXURY_BRAND_ORDER = [...LUXURY_HOUSE_ORDER, ...GOURMET_BRAND_ORDER, ...TECH_BRAND_ORDER];
    BASE_SPECS = cat.baseSpecs;
    ELEC_SPECS = cat.elecSpecs;
    AD_SPECS = Array.isArray(cat.adSpecs) ? cat.adSpecs : [];
    LUXURY_SPECS = Array.isArray(cat.luxurySpecs) ? cat.luxurySpecs : [];
    CATALOG_META = (cat.meta && typeof cat.meta === 'object') ? cat.meta : CATALOG_META;
    _detailStems = null;
    rebuildGalleryIndex();
    BASE_PRODUCTS = BASE_SPECS.map(hydrateProduct);
    ELEC_PRODUCTS = ELEC_SPECS.map(hydrateProduct);
    AD_UNITS = AD_SPECS.map(hydrateProduct);
    LUXURY_PRODUCTS = LUXURY_SPECS.map(hydrateLuxury);
    _catalogSource = source || 'unknown';
    _catalogSchema = cat.schemaVersion || 1;
    return cat;
  }
  let _catalogSource = 'none';
  let _catalogSchema = 1;
  let _readyResolve = null;
  const ready = new Promise((resolve) => { _readyResolve = resolve; });
  let _loadPromise = null;
  function finishReady(cat) {
    if (_readyResolve) { const r = _readyResolve; _readyResolve = null; r(cat); }
    return cat;
  }
  function applyFallback() {
    applyCatalog(FALLBACK_CATALOG, 'embedded-fallback');
    return FALLBACK_CATALOG;
  }
  function loadCatalog(opts) {
    const force = !!(opts && opts.force);
    if (_loadPromise && !force) return _loadPromise;
    /* 테스트 / 상세 이미지 생성기가 주입하는 카탈로그 오버라이드 (window.__IS_CATALOG_OVERRIDE__) */
    const override = (typeof window !== 'undefined') ? window.__IS_CATALOG_OVERRIDE__ : null;
    if (override && typeof override === 'object') {
      try {
        const cat = applyCatalog(override, 'override');
        _loadPromise = Promise.resolve(finishReady(cat));
      } catch (err) {
        _loadPromise = Promise.resolve(finishReady(applyFallback()));
      }
      return _loadPromise;
    }
    const isFile = (typeof location !== 'undefined' && location.protocol === 'file:');
    if (isFile || typeof fetch !== 'function') {
      _loadPromise = Promise.resolve(finishReady(applyFallback()));
      return _loadPromise;
    }
    _loadPromise = fetch('catalog.json', { cache: 'no-store' })
      .then((res) => {
        if (!res || !res.ok) throw new Error('catalog HTTP ' + (res && res.status));
        return res.json();
      })
      .then((cat) => finishReady(applyCatalog(cat, 'catalog.json')))
      .catch(() => finishReady(applyFallback()));
    return _loadPromise;
  }

  /* ---------- 내장 카탈로그 폴백 (catalog.json을 불러오지 못한 file:// · 오프라인 전용) ----------
     원본은 catalog.json이며 아래 블록은 tools/ai_weekly_update.py가 catalog.json과 함께 자동 동기화합니다. */
  const FALLBACK_CATALOG = {
   "schemaVersion": 1,
   "meta": {
    "weekLabel": "2026년 12월 5주차",
    "updatedAt": "2026-12-28",
    "note": "기본 99 + 번개전자 30 = 129종 실사 카탈로그",
    "catalogVersion": "v38",
    "updatedBy": "handoff-v38",
    "week": "2026-12-28",
    "newItems": [
     "p91",
     "p92",
     "p93",
     "p94",
     "p95",
     "p96",
     "elec31",
     "elec32",
     "elec33",
     "elec34",
     "elec35"
    ],
    "removedItems": [
     "p7",
     "p28",
     "p36",
     "p41",
     "p48",
     "p49",
     "elec8",
     "elec9",
     "elec15",
     "elec16",
     "elec18"
    ],
    "upgradedItems": [
     "elec1",
     "elec3",
     "elec4",
     "elec5",
     "elec7",
     "elec10",
     "elec11",
     "elec13",
     "elec14",
     "elec17",
     "elec19"
    ]
   },
   "luxuryHouses": {
    "belluton": {
     "id": "belluton",
     "name": "메종 로르",
     "en": "MAISON LAURE",
     "monogram": "L",
     "founded": "1892",
     "origin": "파리",
     "color": "#4c1d95",
     "accent": "#d4af37",
     "soft": "#f5f3ff",
     "dark": "#2e1065",
     "motif": "모노그램 캔버스",
     "tagline": "파리 모노그램 메종",
     "zone": "fashion",
     "line": "boutique",
     "categories": [
      "가방",
      "트렁크",
      "트렌치코트",
      "가죽 액세서리"
     ],
     "categoryLabel": "가방 · 트렁크 · 트렌치코트 · 가죽 액세서리",
     "signature": "모노그램 하드 트렁크 & 트렌치 코트",
     "history": "1892년 파리 생토노레 거리의 작은 트렁크 공방에서 시작된 가상 메종. 반복되는 L 모노그램 캔버스와 금장 하드웨어로 사랑받으며, 오늘날에는 하드 트렁크, 트렌치 코트, 가죽 액세서리의 대명사가 되었습니다."
    },
    "chanelia": {
     "id": "chanelia",
     "name": "아틀리에 느와르",
     "en": "ATELIER NOIR",
     "monogram": "A",
     "founded": "1926",
     "origin": "파리",
     "color": "#111827",
     "accent": "#d9c7a3",
     "soft": "#faf7f0",
     "dark": "#000000",
     "motif": "트위드 & 퀼팅",
     "tagline": "트위드와 퀼팅의 메종",
     "zone": "fashion",
     "line": "boutique",
     "categories": [
      "트위드 자켓",
      "캐시미어 코트",
      "드레스",
      "니치 향수",
      "18K 주얼리"
     ],
     "categoryLabel": "트위드 자켓 · 캐시미어 코트 · 드레스 · 니치 향수 · 18K 주얼리",
     "signature": "트위드 자켓 & 18K 퀼팅 주얼리",
     "history": "1926년 파리 리볼리 거리에서 시작된 가상 꾸튀르 하우스. 몸판을 자유롭게 움직이게 만든 트위드 자켓과 다이아몬드 퀼팅 패턴으로 100년 넘게 여성복의 문법을 바꿔 왔습니다. 블랙과 크림의 대비, 퀼팅 18K 주얼리와 니치 향수가 시그니처입니다."
    },
    "guccio": {
     "id": "guccio",
     "name": "벨라 피오레",
     "en": "BELLA FIORE",
     "monogram": "F",
     "founded": "1921",
     "origin": "피렌체",
     "color": "#14532d",
     "accent": "#b91c1c",
     "soft": "#f0fdf4",
     "dark": "#052e16",
     "motif": "이탈리안 헤리티지",
     "tagline": "피렌체 헤리티지 하우스",
     "zone": "fashion",
     "line": "boutique",
     "categories": [
      "이탈리안 수트",
      "벨벳 블레이저",
      "드레스",
      "가죽 잡화"
     ],
     "categoryLabel": "이탈리안 수트 · 벨벳 블레이저 · 드레스 · 가죽 잡화",
     "signature": "캐시미어 수트 & 벨벳 블레이저",
     "history": "1921년 피렌체의 가죽 공방에서 출발한 가상 이탈리아 메종. 에메랄드 그린과 버건디 컬러, 승마 안장에서 영감을 받은 금장 디테일이 상징입니다. 테일러링 수트와 벨벳 블레이저, 드레스, 가죽 잡화로 이탈리안 장인 정신을 이어 갑니다."
    },
    "hermiss": {
     "id": "hermiss",
     "name": "살롱 오르",
     "en": "SALON D'OR",
     "monogram": "O",
     "founded": "1837",
     "origin": "파리",
     "color": "#f97316",
     "accent": "#7c2d12",
     "soft": "#fff7ed",
     "dark": "#9a3412",
     "motif": "오렌지 & 레더",
     "tagline": "오렌지와 가죽의 메종",
     "zone": "fashion",
     "line": "boutique",
     "categories": [
      "케이프 코트",
      "실크 드레스",
      "레더백",
      "투르비용 워치",
      "향수"
     ],
     "categoryLabel": "패션(케이프 코트·실크 드레스·레더백) · 시계(투르비용 워치) · 향수",
     "signature": "케이프 코트 & 실크 드레스",
     "history": "1837년 파리에서 가죽 공방으로 출발한 가상 메종. 앰버 오렌지 컬러와 안장 바느질에서 영감을 받은 O 모티프가 상징입니다. 케이프 코트, 실크 드레스, 레더백, 투르비용 워치, 향수까지 장인 정신을 담은 오브제를 선보입니다."
    },
    "sandomenico": {
     "id": "sandomenico",
     "name": "산도메니코",
     "en": "SAN DOMENICO",
     "monogram": "S",
     "founded": "1968",
     "origin": "시칠리아",
     "color": "#166534",
     "accent": "#e6c56b",
     "soft": "#f0fdf4",
     "dark": "#14532d",
     "motif": "시칠리아 올리브 과수원",
     "tagline": "시칠리아 프리미엄 미식 하우스",
     "zone": "gourmet",
     "line": "gourmet",
     "categories": [
      "이탈리안 올리브오일",
      "화이트 트러플 오일"
     ],
     "categoryLabel": "이탈리안 올리브오일 · 화이트 트러플 오일 미식",
     "signature": "시칠리아 엑스트라 버진 올리브오일 & 화이트 트러플 오일",
     "history": "1968년 시칠리아 남서부의 올리브 과수원에서 시작된 가상 미식 하우스. 지중해 햇살을 머금은 콜드프레스 엑스트라 버진 올리브오일과 화이트 트러플 오일만을 고메 식품관에서 선보입니다."
    },
    "miyazakiprime": {
     "id": "miyazakiprime",
     "name": "미야자키 프라임",
     "en": "MIYAZAKI PRIME",
     "monogram": "M",
     "founded": "2016",
     "origin": "미야자키",
     "color": "#7f1d1d",
     "accent": "#e8c17a",
     "soft": "#fef2f2",
     "dark": "#450a0a",
     "motif": "A5 와규 마블링",
     "tagline": "미야자키 A5 와규 전문",
     "zone": "gourmet",
     "line": "gourmet",
     "categories": [
      "A5 와규"
     ],
     "categoryLabel": "A5 미야자키 와규 · 프리미엄 정육",
     "signature": "A5 미야자키 와규 마블링 로스 세트",
     "history": "미야자키의 지정 목장에서 키운 A5 등급 와규만을 취급하는 가상 정육 브랜드. 섬세한 마블링과 당일 손질한 로스·스테이크 부위를 프리미엄 보냉배송으로 선보입니다."
    },
    "tamraorchard": {
     "id": "tamraorchard",
     "name": "탐라과원",
     "en": "TAMRA ORCHARD",
     "monogram": "T",
     "founded": "1998",
     "origin": "제주 서귀포",
     "color": "#c2410c",
     "accent": "#f7d78a",
     "soft": "#fffbeb",
     "dark": "#78350f",
     "motif": "제주 탐라 과수원",
     "tagline": "제주 탐라 과수원 직송",
     "zone": "gourmet",
     "line": "gourmet",
     "categories": [
      "제주 애플망고",
      "제주 과일"
     ],
     "categoryLabel": "제주 서귀포 애플망고 · 제주 프리미엄 과일",
     "signature": "제주 서귀포 프리미엄 애플망고 VIP 기프트",
     "history": "1998년 제주 서귀포에서 시작된 가상 과수원 브랜드. 당도 선별 애플망고와 제주 한라봉·감귤만을 산지직송 선물 상자로 보내 드립니다."
    },
    "laduel": {
     "id": "laduel",
     "name": "메종 슈크레",
     "en": "MAISON SUCRE",
     "monogram": "S",
     "founded": "1994",
     "origin": "파리",
     "color": "#3f1d2e",
     "accent": "#e8c17a",
     "soft": "#fdf6f0",
     "dark": "#2a1220",
     "motif": "블랙 트러플 가나슈",
     "tagline": "파리지앵 파티세리",
     "zone": "gourmet",
     "line": "gourmet",
     "categories": [
      "파티세리 케이크"
     ],
     "categoryLabel": "프렌치 파티세리 · 블랙 트러플 가나슈 케이크",
     "signature": "블랙 트러플 가나슈 케이크",
     "history": "1994년 파리 마레 지구에 문을 연 가상 파티세리. 프렌치 다크 초콜릿과 블랙 트러플로 만든 가나슈 케이크 한 가지에만 집중해 당일 제조·냉장 배송합니다."
    },
    "caspia": {
     "id": "caspia",
     "name": "카스피아",
     "en": "CASPIA",
     "monogram": "C",
     "founded": "1991",
     "origin": "파리",
     "color": "#1e293b",
     "accent": "#d7dee7",
     "soft": "#f8fafc",
     "dark": "#0f172a",
     "motif": "임페리얼 오세트라 캐비어",
     "tagline": "캐비어 하우스",
     "zone": "gourmet",
     "line": "gourmet",
     "categories": [
      "캐비어"
     ],
     "categoryLabel": "임페리얼 캐비어 · 블리니 기프트",
     "signature": "임페리얼 오세트라 캐비어 & 블리니",
     "history": "1991년 파리에서 시작된 가상 캐비어 하우스. 0호 임페리얼 오세트라 캐비어와 블리니, 자개 스푼을 한정 수입 기프트 세트로 선보입니다."
    },
    "bangolson": {
     "id": "bangolson",
     "name": "노르드 사운드",
     "en": "NORD SOUND",
     "monogram": "N",
     "founded": "1925",
     "origin": "코펜하겐",
     "color": "#0c4a6e",
     "accent": "#f59e0b",
     "soft": "#f0f9ff",
     "dark": "#082f49",
     "motif": "진공관 & 월넛 사운드",
     "tagline": "하이엔드 오디오 아틀리에",
     "zone": "tech",
     "line": "tech",
     "categories": [
      "하이엔드 오디오"
     ],
     "categoryLabel": "하이엔드 오디오 · 진공관 사운드",
     "signature": "빈티지 진공관 오디오 세트",
     "history": "1925년 덴마크 코펜하겐에서 시작된 가상 하이엔드 오디오 아틀리에. 진공관 앰프와 월넛 스피커로 음악 본연의 질감을 재현하며, 백화점 테크·오디오 전문관에서만 선보입니다."
    }
   },
   "luxuryZones": {
    "boutique": {
     "label": "패션·럭셔리",
     "title": "🏛️ 패션·럭셔리 하우스",
     "sub": "4개 오리지널 메종"
    },
    "gourmet": {
     "label": "고메 식품관",
     "title": "🍽️ 고메 식품관 브랜드",
     "sub": "5개 가상 미식 브랜드"
    },
    "tech": {
     "label": "테크·오디오",
     "title": "🎧 테크·오디오 브랜드",
     "sub": "하이엔드 오디오 전문"
    }
   },
   "baseSpecs": [
    {
     "id": "p1",
     "photo": "assets/products/p1.webp",
     "brand": "아우라랩스",
     "name": "아우라랩스 무선헤드폰",
     "category": "테크",
     "msrp": 159000,
     "street": 109000,
     "shape": "headphones",
     "palette": [
      "#6366f1",
      "#c7d2fe"
     ],
     "tagline": "ANC 노이즈캔슬링 · 48시간 재생",
     "tags": [
      "무료배송",
      "노이즈캔슬링"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 2314,
     "anchor": 0,
     "platforms": [
      "coupbang",
      "nava",
      "12st"
     ],
     "gallery": [
      "assets/products/p1.webp",
      "assets/gallery/p1_life.webp",
      "assets/gallery/p1_color_black.webp",
      "assets/gallery/p1_color_silver.webp"
     ],
     "colors": [
      {
       "name": "네이비",
       "slug": "navy",
       "img": "assets/products/p1.webp",
       "swatch": "#2f3f5c"
      },
      {
       "name": "블랙",
       "slug": "black",
       "img": "assets/gallery/p1_color_black.webp",
       "swatch": "#1b1b1d"
      },
      {
       "name": "실버",
       "slug": "silver",
       "img": "assets/gallery/p1_color_silver.webp",
       "swatch": "#b9bdc4"
      }
     ]
    },
    {
     "id": "p2",
     "photo": "assets/products/p2.webp",
     "brand": "펄스메이커",
     "name": "펄스메이커 미니 빔프로젝터",
     "category": "테크",
     "msrp": 279000,
     "street": 189000,
     "shape": "projector",
     "palette": [
      "#0284c7",
      "#bae6fd"
     ],
     "tagline": "120인치 풀HD 캐스트 · 자동초점",
     "tags": [
      "무료배송",
      "미러링"
     ],
     "badge": "신상",
     "rating": 4.7,
     "reviews": 842,
     "anchor": 1,
     "gallery": [
      "assets/products/p2.webp",
      "assets/gallery/p2_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p3",
     "photo": "assets/products/p3.webp",
     "brand": "키위랩스",
     "name": "키위랩스 무선 기계식 키보드",
     "category": "테크",
     "msrp": 139000,
     "street": 89000,
     "shape": "keyboard",
     "palette": [
      "#f97316",
      "#fed7aa"
     ],
     "tagline": "저소음 적축 · 무선 3모드",
     "tags": [
      "무료배송",
      "적축"
     ],
     "badge": "인기",
     "rating": 4.9,
     "reviews": 1206,
     "anchor": 2,
     "platforms": [
      "12st",
      "coupbang",
      "alibana"
     ],
     "gallery": [
      "assets/products/p3.webp",
      "assets/gallery/p3_life.webp"
     ],
     "colors": [],
     "overseas": true
    },
    {
     "id": "p4",
     "photo": "assets/products/p4.webp",
     "brand": "클라우드핏",
     "name": "클라우드핏 스마트워치",
     "category": "테크",
     "msrp": 239000,
     "street": 169000,
     "shape": "watch",
     "palette": [
      "#8b5cf6",
      "#ddd6fe"
     ],
     "tagline": "혈중산소·수면코칭 · 7일 배터리",
     "tags": [
      "무료배송",
      "GPS"
     ],
     "badge": "베스트",
     "rating": 4.6,
     "reviews": 963,
     "anchor": 3,
     "gallery": [
      "assets/products/p4.webp",
      "assets/gallery/p4_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "alibana",
      "12st"
     ]
    },
    {
     "id": "p5",
     "photo": "assets/products/p5.webp",
     "brand": "모노옷장",
     "name": "모노옷장 프리미엄 헤비 후드",
     "category": "패션",
     "msrp": 229000,
     "street": 159000,
     "shape": "hoodie",
     "palette": [
      "#10b981",
      "#a7f3d0"
     ],
     "tagline": "480g 헤비웨이트 · 프리미엄 면 100%",
     "tags": [
      "프리미엄",
      "오버핏"
     ],
     "badge": "MD추천",
     "rating": 4.8,
     "reviews": 3102,
     "anchor": 4,
     "platforms": [
      "otsinsa",
      "coupbang",
      "nava"
     ],
     "gallery": [
      "assets/products/p5.webp",
      "assets/gallery/p5_life.webp",
      "assets/gallery/p5_color_black.webp",
      "assets/gallery/p5_color_cream.webp"
     ],
     "colors": [
      {
       "name": "세이지 그린",
       "slug": "sage",
       "img": "assets/products/p5.webp",
       "swatch": "#8d9b84"
      },
      {
       "name": "블랙",
       "slug": "black",
       "img": "assets/gallery/p5_color_black.webp",
       "swatch": "#222224"
      },
      {
       "name": "크림",
       "slug": "cream",
       "img": "assets/gallery/p5_color_cream.webp",
       "swatch": "#e9e2d1"
      }
     ]
    },
    {
     "id": "p6",
     "photo": "assets/products/p6.webp",
     "brand": "모노옷장",
     "name": "모노옷장 셀비지 데님 트러커 자켓",
     "category": "패션",
     "msrp": 419000,
     "street": 289000,
     "shape": "jacket",
     "palette": [
      "#3b82f6",
      "#bfdbfe"
     ],
     "tagline": "13oz 셀비지 데님 · 빈티지 워싱",
     "tags": [
      "프리미엄",
      "데님"
     ],
     "badge": "시즌오프",
     "rating": 4.7,
     "reviews": 745,
     "anchor": 0,
     "platforms": [
      "otsinsa",
      "coupbang",
      "nava"
     ],
     "gallery": [
      "assets/products/p6.webp",
      "assets/gallery/p6_life.webp",
      "assets/gallery/p6_color_black.webp",
      "assets/gallery/p6_color_ecru.webp"
     ],
     "colors": [
      {
       "name": "워시드 블루",
       "slug": "blue",
       "img": "assets/products/p6.webp",
       "swatch": "#6f8fb0"
      },
      {
       "name": "워시드 블랙",
       "slug": "black",
       "img": "assets/gallery/p6_color_black.webp",
       "swatch": "#3c3d40"
      },
      {
       "name": "에크루",
       "slug": "ecru",
       "img": "assets/gallery/p6_color_ecru.webp",
       "swatch": "#e4dccb"
      }
     ]
    },
    {
     "id": "p8",
     "photo": "assets/products/p8.webp",
     "brand": "노매드백",
     "name": "노매드백 미니 크로스백",
     "category": "패션",
     "msrp": 69000,
     "street": 42000,
     "shape": "bag",
     "palette": [
      "#f59e0b",
      "#fde68a"
     ],
     "tagline": "데일리 나일론 · 3포켓",
     "tags": [
      "무료배송",
      "경량"
     ],
     "badge": "신상",
     "rating": 4.7,
     "reviews": 512,
     "anchor": 2,
     "gallery": [
      "assets/products/p8.webp",
      "assets/gallery/p8_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "coupbang",
      "nava"
     ]
    },
    {
     "id": "p9",
     "photo": "assets/products/p9.webp",
     "brand": "바삭팩토리",
     "name": "바삭팩토리 프로틴칩",
     "category": "식품",
     "msrp": 32000,
     "street": 21900,
     "shape": "chips",
     "palette": [
      "#f97316",
      "#fde68a"
     ],
     "tagline": "12봉 박스 세트 · 1봉당 단백질 15g",
     "tags": [
      "무료배송",
      "12봉"
     ],
     "badge": "베스트",
     "rating": 4.9,
     "reviews": 4210,
     "anchor": 3,
     "platforms": [
      "coupbang",
      "nava",
      "12st"
     ],
     "gallery": [
      "assets/products/p9.webp",
      "assets/gallery/p9_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p10",
     "photo": "assets/products/p10.webp",
     "brand": "그린빈",
     "name": "그린빈 콜드브루 원액 12병",
     "category": "식품",
     "msrp": 39000,
     "street": 24900,
     "shape": "bottle",
     "palette": [
      "#92400e",
      "#e7c9a5"
     ],
     "tagline": "100% 아라비카 · 무가당",
     "tags": [
      "무료배송",
      "12병"
     ],
     "badge": "인기",
     "rating": 4.8,
     "reviews": 1530,
     "anchor": 4,
     "gallery": [
      "assets/products/p10.webp",
      "assets/gallery/p10_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p11",
     "photo": "assets/products/p11.webp",
     "brand": "제로바이트",
     "name": "제로바이트 저당 그래놀라 6팩",
     "category": "식품",
     "msrp": 27000,
     "street": 17900,
     "shape": "granola",
     "palette": [
      "#eab308",
      "#fef08a"
     ],
     "tagline": "당류 2g · 견과 듬뿍",
     "tags": [
      "무료배송",
      "6팩"
     ],
     "badge": "다이어트",
     "rating": 4.6,
     "reviews": 680,
     "anchor": 0,
     "gallery": [
      "assets/products/p11.webp",
      "assets/gallery/p11_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p12",
     "photo": "assets/products/p12.webp",
     "brand": "말차하우스",
     "name": "말차하우스 제주 말차 라떼 20포",
     "category": "식품",
     "msrp": 24000,
     "street": 15900,
     "shape": "matcha",
     "palette": [
      "#22c55e",
      "#bbf7d0"
     ],
     "tagline": "제주 유기농 말차 · 20포",
     "tags": [
      "무료배송",
      "20포"
     ],
     "badge": "인기",
     "rating": 4.8,
     "reviews": 1109,
     "anchor": 1,
     "gallery": [
      "assets/products/p12.webp",
      "assets/gallery/p12_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p13",
     "photo": "assets/products/p13.webp",
     "brand": "모던웍스",
     "name": "모던웍스 인체공학 의자",
     "category": "리빙",
     "msrp": 359000,
     "street": 239000,
     "shape": "chair",
     "palette": [
      "#475569",
      "#cbd5e1"
     ],
     "tagline": "허리받침 · 4D 팔걸이",
     "tags": [
      "무료배송",
      "설치배송"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 2875,
     "anchor": 2,
     "gallery": [
      "assets/products/p13.webp",
      "assets/gallery/p13_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p14",
     "photo": "assets/products/p14.webp",
     "brand": "노르딕홈",
     "name": "노르딕홈 에스프레소 머신",
     "category": "리빙",
     "msrp": 289000,
     "street": 199000,
     "shape": "espresso",
     "palette": [
      "#7c3aed",
      "#ddd6fe"
     ],
     "tagline": "15바 압력 · 밀크프로더 포함",
     "tags": [
      "무료배송",
      "15바"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 1320,
     "anchor": 3,
     "gallery": [
      "assets/products/p14.webp",
      "assets/gallery/p14_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p15",
     "photo": "assets/products/p15.webp",
     "brand": "루미에어",
     "name": "루미에어 온열 무드등",
     "category": "리빙",
     "msrp": 59000,
     "street": 32000,
     "shape": "lamp",
     "palette": [
      "#f59e0b",
      "#fef3c7"
     ],
     "tagline": "3단계 밝기 · 타이머",
     "tags": [
      "무료배송",
      "무드등"
     ],
     "badge": "신상",
     "rating": 4.7,
     "reviews": 394,
     "anchor": 4,
     "gallery": [
      "assets/products/p15.webp",
      "assets/gallery/p15_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p16",
     "photo": "assets/products/p16.webp",
     "brand": "코지룸",
     "name": "코지룸 호텔급 메모리폼 베개",
     "category": "리빙",
     "msrp": 89000,
     "street": 54000,
     "shape": "pillow",
     "palette": [
      "#06b6d4",
      "#cffafe"
     ],
     "tagline": "체형 맞춤 경추지지",
     "tags": [
      "무료배송",
      "호텔급"
     ],
     "badge": "MD추천",
     "rating": 4.8,
     "reviews": 990,
     "anchor": 0,
     "gallery": [
      "assets/products/p16.webp",
      "assets/gallery/p16_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p17",
     "photo": "assets/products/p17.webp",
     "brand": "브릭스튜디오",
     "name": "브릭스튜디오 원목 수납 트롤리",
     "category": "리빙",
     "msrp": 79000,
     "street": 49000,
     "shape": "trolley",
     "palette": [
      "#84cc16",
      "#d9f99d"
     ],
     "tagline": "3단 원목 · 바퀴 포함",
     "tags": [
      "무료배송",
      "3단"
     ],
     "badge": "인기",
     "rating": 4.6,
     "reviews": 452,
     "anchor": 1,
     "gallery": [
      "assets/products/p17.webp",
      "assets/gallery/p17_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p18",
     "photo": "assets/products/p18.webp",
     "brand": "모노스택",
     "name": "모노스택 알루미늄 노트북 거치대",
     "category": "테크",
     "msrp": 49000,
     "street": 29900,
     "shape": "laptopstand",
     "palette": [
      "#64748b",
      "#cbd5e1"
     ],
     "tagline": "6단 높이조절 · 접이식",
     "tags": [
      "무료배송",
      "접이식"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 842,
     "anchor": 0,
     "gallery": [
      "assets/products/p18.webp",
      "assets/gallery/p18_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "nava",
      "alibana"
     ]
    },
    {
     "id": "p19",
     "photo": "assets/products/p19.webp",
     "brand": "볼트버드",
     "name": "볼트버드 미니 보조배터리 10000mAh",
     "category": "테크",
     "msrp": 39000,
     "street": 24900,
     "shape": "powerbank",
     "palette": [
      "#0ea5e9",
      "#bae6fd"
     ],
     "tagline": "초고속 30W · 도킹형",
     "tags": [
      "무료배송",
      "30W"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1533,
     "anchor": 1,
     "gallery": [
      "assets/products/p19.webp",
      "assets/gallery/p19_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "nava",
      "coupbang"
     ]
    },
    {
     "id": "p20",
     "photo": "assets/products/p20.webp",
     "brand": "글린트랩",
     "name": "글린트랩 무선 마우스",
     "category": "테크",
     "msrp": 35000,
     "street": 19900,
     "shape": "mouse",
     "palette": [
      "#a855f7",
      "#e9d5ff"
     ],
     "tagline": "무소음 클릭 · 듀얼 연결",
     "tags": [
      "무료배송",
      "무소음"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 487,
     "anchor": 2,
     "gallery": [
      "assets/products/p20.webp",
      "assets/gallery/p20_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "12st",
      "alibana",
      "coupbang",
      "nava"
     ]
    },
    {
     "id": "p21",
     "photo": "assets/products/p21.webp",
     "brand": "픽셀포지",
     "name": "픽셀포지 스마트 체중계",
     "category": "테크",
     "msrp": 59000,
     "street": 34900,
     "shape": "scale",
     "palette": [
      "#14b8a6",
      "#99f6e4"
     ],
     "tagline": "체성분 12종 측정 · 앱 연동",
     "tags": [
      "무료배송",
      "체성분"
     ],
     "badge": "인기",
     "rating": 4.5,
     "reviews": 690,
     "anchor": 3,
     "gallery": [
      "assets/products/p21.webp",
      "assets/gallery/p21_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p22",
     "photo": "assets/products/p22.webp",
     "brand": "에코펄스",
     "name": "에코펄스 ANC 이어버드",
     "category": "테크",
     "msrp": 149000,
     "street": 89000,
     "shape": "earbuds",
     "palette": [
      "#6366f1",
      "#c7d2fe"
     ],
     "tagline": "액티브 노이즈캔슬링 · 32시간",
     "tags": [
      "무료배송",
      "ANC"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 2045,
     "anchor": 4,
     "gallery": [
      "assets/products/p22.webp",
      "assets/gallery/p22_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p23",
     "photo": "assets/products/p23.webp",
     "brand": "슬림덕",
     "name": "슬림덕 데스크 모니터 라이트",
     "category": "테크",
     "msrp": 49000,
     "street": 27900,
     "shape": "monitorlight",
     "palette": [
      "#475569",
      "#e2e8f0"
     ],
     "tagline": "무단차 조광 · 3가지 색온도",
     "tags": [
      "무료배송",
      "눈부심 방지"
     ],
     "badge": "MD추천",
     "rating": 4.7,
     "reviews": 735,
     "anchor": 0,
     "gallery": [
      "assets/products/p23.webp",
      "assets/gallery/p23_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "alibana"
     ]
    },
    {
     "id": "p24",
     "photo": "assets/products/p24.webp",
     "brand": "하이프레임",
     "name": "하이프레임 4K 웹캠",
     "category": "테크",
     "msrp": 89000,
     "street": 54900,
     "shape": "webcam",
     "palette": [
      "#334155",
      "#cbd5e1"
     ],
     "tagline": "노이즈 캔슬 마이크 · 자동 초점",
     "tags": [
      "무료배송",
      "4K"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 318,
     "anchor": 1,
     "gallery": [
      "assets/products/p24.webp",
      "assets/gallery/p24_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "12st",
      "nava",
      "alibana",
      "coupbang"
     ]
    },
    {
     "id": "p25",
     "photo": "assets/products/p25.webp",
     "brand": "액션볼트",
     "name": "액션볼트 5K 액션캠",
     "category": "테크",
     "msrp": 329000,
     "street": 219000,
     "shape": "actioncam",
     "palette": [
      "#f97316",
      "#fed7aa"
     ],
     "tagline": "손떨림 보정 · 30m 방수",
     "tags": [
      "무료배송",
      "방수"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 954,
     "anchor": 2,
     "gallery": [
      "assets/products/p25.webp",
      "assets/gallery/p25_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p26",
     "photo": "assets/products/p26.webp",
     "brand": "위글샷",
     "name": "위글샷 미니 블루투스 스피커",
     "category": "테크",
     "msrp": 69000,
     "street": 39900,
     "shape": "speaker",
     "palette": [
      "#0ea5e9",
      "#bae6fd"
     ],
     "tagline": "IPX7 방수 · 18시간 재생",
     "tags": [
      "무료배송",
      "방수"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 1120,
     "anchor": 3,
     "gallery": [
      "assets/products/p26.webp",
      "assets/gallery/p26_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p27",
     "photo": "assets/products/p27.webp",
     "brand": "모노옷장",
     "name": "모노옷장 클래식 캐시미어 트렌치코트",
     "category": "패션",
     "msrp": 890000,
     "street": 590000,
     "shape": "trench",
     "palette": [
      "#d6b28a",
      "#f5e6d3"
     ],
     "tagline": "캐시미어 블렌드 · 허리 벨트",
     "tags": [
      "프리미엄",
      "트렌치"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 421,
     "anchor": 4,
     "platforms": [
      "otsinsa",
      "nava",
      "12st"
     ],
     "gallery": [
      "assets/products/p27.webp",
      "assets/gallery/p27_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p29",
     "photo": "assets/products/p29.webp",
     "brand": "모노옷장",
     "name": "모노옷장 프리미엄 구스다운 패딩",
     "category": "패션",
     "msrp": 990000,
     "street": 690000,
     "shape": "padding",
     "palette": [
      "#111827",
      "#6b7280"
     ],
     "tagline": "헝가리 구스다운 90% · 방풍",
     "tags": [
      "프리미엄",
      "구스다운"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1780,
     "anchor": 1,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/p29.webp",
      "assets/gallery/p29_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p30",
     "photo": "assets/products/p30.webp",
     "brand": "스트랩원",
     "name": "스트랩원 천연 레더 벨트",
     "category": "패션",
     "msrp": 45000,
     "street": 26900,
     "shape": "belt",
     "palette": [
      "#78350f",
      "#d6b28a"
     ],
     "tagline": "이탈리안 소가죽 · 자동 버클",
     "tags": [
      "무료배송",
      "소가죽"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 288,
     "anchor": 2,
     "gallery": [
      "assets/products/p30.webp",
      "assets/gallery/p30_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "coupbang",
      "12st"
     ]
    },
    {
     "id": "p31",
     "photo": "assets/products/p31.webp",
     "brand": "선셋로드",
     "name": "선셋로드 편광 선글라스",
     "category": "패션",
     "msrp": 79000,
     "street": 39900,
     "shape": "sunglasses",
     "palette": [
      "#f59e0b",
      "#fde68a"
     ],
     "tagline": "UV400 · 데일리 라운드",
     "tags": [
      "무료배송",
      "UV400"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 934,
     "anchor": 3,
     "gallery": [
      "assets/products/p31.webp",
      "assets/gallery/p31_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p32",
     "photo": "assets/products/p32.webp",
     "brand": "캡스톤",
     "name": "캡스톤 워시드 볼캡",
     "category": "패션",
     "msrp": 32000,
     "street": 19900,
     "shape": "cap",
     "palette": [
      "#1e3a8a",
      "#bfdbfe"
     ],
     "tagline": "오염 방수 코팅 · 6패널",
     "tags": [
      "무료배송",
      "데일리"
     ],
     "badge": "신상",
     "rating": 4.5,
     "reviews": 356,
     "anchor": 4,
     "gallery": [
      "assets/products/p32.webp",
      "assets/gallery/p32_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "12st",
      "nava",
      "alibana"
     ]
    },
    {
     "id": "p33",
     "photo": "assets/products/p33.webp",
     "brand": "모노옷장",
     "name": "모노옷장 캐시미어 블렌드 가디건",
     "category": "패션",
     "msrp": 459000,
     "street": 329000,
     "shape": "cardigan",
     "palette": [
      "#a16207",
      "#fde68a"
     ],
     "tagline": "캐시미어 40% · 오버핏 라운드",
     "tags": [
      "프리미엄",
      "가디건"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 823,
     "anchor": 0,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/p33.webp",
      "assets/gallery/p33_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p34",
     "photo": "assets/products/p34.webp",
     "brand": "트레일팩",
     "name": "트레일팩 데일리 백팩",
     "category": "패션",
     "msrp": 89000,
     "street": 49900,
     "shape": "backpack",
     "palette": [
      "#0f766e",
      "#99f6e4"
     ],
     "tagline": "20L 대용량 · 노트북 수납",
     "tags": [
      "무료배송",
      "20L"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1467,
     "anchor": 1,
     "gallery": [
      "assets/products/p34.webp",
      "assets/gallery/p34_life.webp",
      "assets/gallery/p34_color_black.webp",
      "assets/gallery/p34_color_grey.webp"
     ],
     "colors": [
      {
       "name": "틸",
       "slug": "teal",
       "img": "assets/products/p34.webp",
       "swatch": "#2f6f7e"
      },
      {
       "name": "블랙",
       "slug": "black",
       "img": "assets/gallery/p34_color_black.webp",
       "swatch": "#1e1e20"
      },
      {
       "name": "그레이",
       "slug": "grey",
       "img": "assets/gallery/p34_color_grey.webp",
       "swatch": "#a5a7ab"
      }
     ],
     "overseas": true,
     "platforms": [
      "alibana",
      "coupbang"
     ]
    },
    {
     "id": "p35",
     "photo": "assets/products/p35.webp",
     "brand": "모노옷장",
     "name": "모노옷장 테일러드 울 트라우저",
     "category": "패션",
     "msrp": 379000,
     "street": 249000,
     "shape": "jogger",
     "palette": [
      "#374151",
      "#d1d5db"
     ],
     "tagline": "이탈리안 울 100% · 테이퍼드 핏",
     "tags": [
      "프리미엄",
      "울"
     ],
     "badge": "인기",
     "rating": 4.6,
     "reviews": 711,
     "anchor": 2,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/p35.webp",
      "assets/gallery/p35_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p37",
     "photo": "assets/products/p37.webp",
     "brand": "아몬드웨이",
     "name": "아몬드웨이 아몬드 브리즈 16팩",
     "category": "식품",
     "msrp": 32000,
     "street": 19900,
     "shape": "almondmilk",
     "palette": [
      "#fef3c7",
      "#fde68a"
     ],
     "tagline": "고소한 아몬드 100% · 무첨가",
     "tags": [
      "무료배송",
      "16팩"
     ],
     "badge": "인기",
     "rating": 4.8,
     "reviews": 1340,
     "anchor": 4,
     "gallery": [
      "assets/products/p37.webp",
      "assets/gallery/p37_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p38",
     "photo": "assets/products/p38.webp",
     "brand": "너트데이",
     "name": "너트데이 하루한봉 견과류 30봉",
     "category": "식품",
     "msrp": 39000,
     "street": 24900,
     "shape": "nuts",
     "palette": [
      "#a16207",
      "#fde68a"
     ],
     "tagline": "매일 한 봉 · 25g 30포",
     "tags": [
      "무료배송",
      "30봉"
     ],
     "badge": "MD추천",
     "rating": 4.7,
     "reviews": 845,
     "anchor": 0,
     "gallery": [
      "assets/products/p38.webp",
      "assets/gallery/p38_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p39",
     "photo": "assets/products/p39.webp",
     "brand": "드립하우스",
     "name": "드립하우스 드립백 30개입",
     "category": "식품",
     "msrp": 33000,
     "street": 20900,
     "shape": "dripbag",
     "palette": [
      "#78350f",
      "#e7c9a5"
     ],
     "tagline": "스페셜티 원두 · 10g 30봉",
     "tags": [
      "무료배송",
      "30개입"
     ],
     "badge": "베스트",
     "rating": 4.9,
     "reviews": 2210,
     "anchor": 1,
     "gallery": [
      "assets/products/p39.webp",
      "assets/gallery/p39_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p40",
     "photo": "assets/products/p40.webp",
     "brand": "빌드업",
     "name": "빌드업 유청 프로틴 쉐이크 20팩",
     "category": "식품",
     "msrp": 49000,
     "street": 30900,
     "shape": "protein",
     "palette": [
      "#7c3aed",
      "#ddd6fe"
     ],
     "tagline": "단백질 27g · 초코맛",
     "tags": [
      "무료배송",
      "20팩"
     ],
     "badge": "인기",
     "rating": 4.6,
     "reviews": 654,
     "anchor": 2,
     "gallery": [
      "assets/products/p40.webp",
      "assets/gallery/p40_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p42",
     "photo": "assets/products/p42.webp",
     "brand": "스파크린",
     "name": "스파크린 탄산수 20병",
     "category": "식품",
     "msrp": 24000,
     "street": 14900,
     "shape": "sparkling",
     "palette": [
      "#38bdf8",
      "#e0f2fe"
     ],
     "tagline": "제로 칼로리 · 500ml 20병",
     "tags": [
      "무료배송",
      "20병"
     ],
     "badge": "인기",
     "rating": 4.5,
     "reviews": 445,
     "anchor": 4,
     "gallery": [
      "assets/products/p42.webp",
      "assets/gallery/p42_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p43",
     "photo": "assets/products/p43.webp",
     "brand": "흑임자당",
     "name": "흑임자당 흑임자 라떼 20포",
     "category": "식품",
     "msrp": 26000,
     "street": 16900,
     "shape": "blacksesame",
     "palette": [
      "#374151",
      "#d1d5db"
     ],
     "tagline": "국산 흑임자 35% · 무가당",
     "tags": [
      "무료배송",
      "20포"
     ],
     "badge": "신상",
     "rating": 4.7,
     "reviews": 377,
     "anchor": 0,
     "gallery": [
      "assets/products/p43.webp",
      "assets/gallery/p43_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p44",
     "photo": "assets/products/p44.webp",
     "brand": "시더무드",
     "name": "시더무드 우드 디퓨저 200ml",
     "category": "리빙",
     "msrp": 45000,
     "street": 26900,
     "shape": "diffuser",
     "palette": [
      "#b45309",
      "#fde68a"
     ],
     "tagline": "천연 에센셜오일 · 3개월 지속",
     "tags": [
      "무료배송",
      "200ml"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 598,
     "anchor": 1,
     "gallery": [
      "assets/products/p44.webp",
      "assets/gallery/p44_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p45",
     "photo": "assets/products/p45.webp",
     "brand": "브리즈웍",
     "name": "브리즈웍 스탠드 선풍기",
     "category": "리빙",
     "msrp": 129000,
     "street": 79900,
     "shape": "fan",
     "palette": [
      "#94a3b8",
      "#e2e8f0"
     ],
     "tagline": "무소음 BLDC · 12단 풍량",
     "tags": [
      "무료배송",
      "무소음"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1712,
     "anchor": 2,
     "gallery": [
      "assets/products/p45.webp",
      "assets/gallery/p45_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p46",
     "photo": "assets/products/p46.webp",
     "brand": "클린봇",
     "name": "클린봇 물걸레 로봇청소기",
     "category": "리빙",
     "msrp": 699000,
     "street": 449000,
     "shape": "robotvacuum",
     "palette": [
      "#1f2937",
      "#9ca3af"
     ],
     "tagline": "자동 물걸레 세척 · 5000Pa",
     "tags": [
      "무료배송",
      "자동세척"
     ],
     "badge": "베스트",
     "rating": 4.7,
     "reviews": 2211,
     "anchor": 3,
     "gallery": [
      "assets/products/p46.webp",
      "assets/gallery/p46_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "nava",
      "alibana"
     ]
    },
    {
     "id": "p47",
     "photo": "assets/products/p47.webp",
     "brand": "바른이",
     "name": "바른이 음파 전동 칫솔",
     "category": "리빙",
     "msrp": 69000,
     "street": 39900,
     "shape": "toothbrush",
     "palette": [
      "#06b6d4",
      "#cffafe"
     ],
     "tagline": "분당 4만회 진동 · 무선 충전",
     "tags": [
      "무료배송",
      "방수"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 512,
     "anchor": 4,
     "gallery": [
      "assets/products/p47.webp",
      "assets/gallery/p47_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "12st",
      "nava",
      "alibana"
     ]
    },
    {
     "id": "p50",
     "photo": "assets/products/p50.webp",
     "brand": "클리어웨이",
     "name": "클리어웨이 무선 핸디청소기",
     "category": "리빙",
     "msrp": 149000,
     "street": 89900,
     "shape": "handvac",
     "palette": [
      "#0f766e",
      "#99f6e4"
     ],
     "tagline": "흡입력 15000Pa · 35분 사용",
     "tags": [
      "무료배송",
      "무선"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 401,
     "anchor": 2,
     "gallery": [
      "assets/products/p50.webp",
      "assets/gallery/p50_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "coupbang",
      "nava"
     ]
    },
    {
     "id": "ots1",
     "photo": "assets/products/ots1.webp",
     "brand": "모노옷장",
     "name": "모노옷장 더블브레스트 캐시미어 코트",
     "category": "패션",
     "msrp": 1190000,
     "street": 850000,
     "shape": "coat",
     "palette": [
      "#b45309",
      "#fde68a"
     ],
     "tagline": "몽골 캐시미어 100% · 더블버튼 롱코트",
     "tags": [
      "프리미엄",
      "캐시미어"
     ],
     "badge": "플래그십",
     "rating": 4.9,
     "reviews": 412,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots1.webp",
      "assets/gallery/ots1_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ots2",
     "photo": "assets/products/ots2.webp",
     "brand": "모노옷장",
     "name": "모노옷장 이탈리안 울 블레이저",
     "category": "패션",
     "msrp": 649000,
     "street": 459000,
     "shape": "blazer",
     "palette": [
      "#1e3a8a",
      "#bfdbfe"
     ],
     "tagline": "비탈레 울 · 테일러드 싱글 블레이저",
     "tags": [
      "프리미엄",
      "블레이저"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 608,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots2.webp",
      "assets/gallery/ots2_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ots3",
     "photo": "assets/products/ots3.webp",
     "brand": "모노옷장",
     "name": "모노옷장 몽골 캐시미어 터틀넥 니트",
     "category": "패션",
     "msrp": 399000,
     "street": 279000,
     "shape": "knit",
     "palette": [
      "#374151",
      "#d1d5db"
     ],
     "tagline": "캐시미어 100% · 12게이지 터틀넥",
     "tags": [
      "프리미엄",
      "니트"
     ],
     "badge": "인기",
     "rating": 4.8,
     "reviews": 934,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots3.webp",
      "assets/gallery/ots3_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ots4",
     "photo": "assets/products/ots4.webp",
     "brand": "모노옷장",
     "name": "모노옷장 테일러드 울 수트 세트",
     "category": "패션",
     "msrp": 1090000,
     "street": 790000,
     "shape": "suit",
     "palette": [
      "#111827",
      "#9ca3af"
     ],
     "tagline": "자켓+슬랙스 세트 · 이탈리안 울",
     "tags": [
      "프리미엄",
      "수트"
     ],
     "badge": "플래그십",
     "rating": 4.9,
     "reviews": 287,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots4.webp",
      "assets/gallery/ots4_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ots5",
     "photo": "assets/products/ots5.webp",
     "brand": "모노옷장",
     "name": "모노옷장 실크 샤틴 미디 드레스",
     "category": "패션",
     "msrp": 549000,
     "street": 389000,
     "shape": "dress",
     "palette": [
      "#047857",
      "#a7f3d0"
     ],
     "tagline": "100% 실크 샤틴 · 슬립 미디",
     "tags": [
      "프리미엄",
      "실크"
     ],
     "badge": "신상",
     "rating": 4.8,
     "reviews": 356,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots5.webp",
      "assets/gallery/ots5_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ots6",
     "photo": "assets/products/ots6.webp",
     "brand": "모노옷장",
     "name": "모노옷장 프리미엄 램스킨 레더 자켓",
     "category": "패션",
     "msrp": 1190000,
     "street": 850000,
     "shape": "leather",
     "palette": [
      "#111827",
      "#6b7280"
     ],
     "tagline": "이탈리아 램스킨 · 무스탕 카라",
     "tags": [
      "프리미엄",
      "레더"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 219,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots6.webp",
      "assets/gallery/ots6_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ots7",
     "photo": "assets/products/ots7.webp",
     "brand": "모노옷장",
     "name": "모노옷장 플리츠 울 미디 스커트",
     "category": "패션",
     "msrp": 329000,
     "street": 229000,
     "shape": "skirt",
     "palette": [
      "#78350f",
      "#e7c9a5"
     ],
     "tagline": "하이웨이스트 · 햇빛 주름 플리츠",
     "tags": [
      "프리미엄",
      "스커트"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 455,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots7.webp",
      "assets/gallery/ots7_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ots8",
     "photo": "assets/products/ots8.webp",
     "brand": "모노옷장",
     "name": "모노옷장 하이웨이스트 와이드 슬랙스",
     "category": "패션",
     "msrp": 269000,
     "street": 189000,
     "shape": "slacks",
     "palette": [
      "#4b5563",
      "#e5e7eb"
     ],
     "tagline": "울 블렌드 · 와이드 핏 슬랙스",
     "tags": [
      "프리미엄",
      "슬랙스"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 733,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots8.webp",
      "assets/gallery/ots8_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ots9",
     "photo": "assets/products/ots9.webp",
     "brand": "모노옷장",
     "name": "모노옷장 벨기에 캐시미어 롱 코트",
     "category": "패션",
     "msrp": 1150000,
     "street": 820000,
     "shape": "longcoat",
     "palette": [
      "#6b7280",
      "#e5e7eb"
     ],
     "tagline": "벨기에 캐시미어 · 벨트 롱코트",
     "tags": [
      "프리미엄",
      "캐시미어"
     ],
     "badge": "플래그십",
     "rating": 4.9,
     "reviews": 198,
     "exclusivePlatform": "otsinsa",
     "gallery": [
      "assets/products/ots9.webp",
      "assets/gallery/ots9_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p51",
     "photo": "assets/products/p51.webp",
     "brand": "나노포지",
     "name": "나노포지 휴대용 문서 스캐너",
     "category": "테크",
     "msrp": 89000,
     "street": 59000,
     "shape": "scanner",
     "palette": [
      "#0ea5e9",
      "#bae6fd"
     ],
     "tagline": "A4 무선 스캔 · 900dpi · 앱 연동",
     "tags": [
      "무료배송",
      "900dpi"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 318,
     "anchor": 0,
     "gallery": [
      "assets/products/p51.webp",
      "assets/gallery/p51_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "12st",
      "nava",
      "alibana"
     ]
    },
    {
     "id": "p52",
     "photo": "assets/products/p52.webp",
     "brand": "코드프리",
     "name": "코드프리 3in1 무선 충전 스탠드",
     "category": "테크",
     "msrp": 59000,
     "street": 34900,
     "shape": "chargerdock",
     "palette": [
      "#6366f1",
      "#c7d2fe"
     ],
     "tagline": "폰·워치·이어버드 동시 충전 · 접이식",
     "tags": [
      "무료배송",
      "3in1"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 742,
     "anchor": 1,
     "gallery": [
      "assets/products/p52.webp",
      "assets/gallery/p52_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "12st",
      "alibana",
      "coupbang"
     ]
    },
    {
     "id": "p53",
     "photo": "assets/products/p53.webp",
     "brand": "링크포드",
     "name": "링크포드 8in1 USB-C 멀티허브",
     "category": "테크",
     "msrp": 69000,
     "street": 41900,
     "shape": "usbhub",
     "palette": [
      "#334155",
      "#cbd5e1"
     ],
     "tagline": "4K HDMI · 100W PD · 기가비트랜",
     "tags": [
      "무료배송",
      "8in1"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1204,
     "anchor": 2,
     "exclusivePlatform": "coupbang",
     "gallery": [
      "assets/products/p53.webp",
      "assets/gallery/p53_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p54",
     "photo": "assets/products/p54.webp",
     "brand": "포켓피디",
     "name": "포켓피디 클립형 무선 마이크",
     "category": "테크",
     "msrp": 129000,
     "street": 79000,
     "shape": "lavmic",
     "palette": [
      "#111827",
      "#9ca3af"
     ],
     "tagline": "노이즈캔슬링 · 24시간 · 리시버 포함",
     "tags": [
      "무료배송",
      "무선마이크"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 289,
     "anchor": 3,
     "gallery": [
      "assets/products/p54.webp",
      "assets/gallery/p54_life.webp",
      "assets/gallery/p54_color_white.webp",
      "assets/gallery/p54_color_silver.webp"
     ],
     "colors": [
      {
       "name": "블랙",
       "slug": "black",
       "img": "assets/products/p54.webp",
       "swatch": "#1b1b1d"
      },
      {
       "name": "화이트",
       "slug": "white",
       "img": "assets/gallery/p54_color_white.webp",
       "swatch": "#eef0ee"
      },
      {
       "name": "실버",
       "slug": "silver",
       "img": "assets/gallery/p54_color_silver.webp",
       "swatch": "#a2a7ac"
      }
     ],
     "overseas": true,
     "platforms": [
      "alibana",
      "coupbang"
     ]
    },
    {
     "id": "p55",
     "photo": "assets/products/p55.webp",
     "brand": "하늘누리",
     "name": "하늘누리 미니 카메라 드론",
     "category": "테크",
     "msrp": 349000,
     "street": 239000,
     "shape": "drone",
     "palette": [
      "#64748b",
      "#e2e8f0"
     ],
     "tagline": "4K 카메라 · 30분 비행 · 자동 회피",
     "tags": [
      "무료배송",
      "4K"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 532,
     "anchor": 4,
     "gallery": [
      "assets/products/p55.webp",
      "assets/gallery/p55_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "nava",
      "coupbang"
     ]
    },
    {
     "id": "p56",
     "photo": "assets/products/p56.webp",
     "brand": "클릭웍",
     "name": "클릭웍 프레젠테이션 리모컨",
     "category": "테크",
     "msrp": 39000,
     "street": 22900,
     "shape": "presenter",
     "palette": [
      "#f97316",
      "#fed7aa"
     ],
     "tagline": "레이저 포인터 · 100m 무선 · 슬라이드",
     "tags": [
      "무료배송",
      "레이저포인터"
     ],
     "badge": "MD추천",
     "rating": 4.5,
     "reviews": 411,
     "anchor": 0,
     "gallery": [
      "assets/products/p56.webp",
      "assets/gallery/p56_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "nava",
      "alibana"
     ]
    },
    {
     "id": "p57",
     "photo": "assets/products/p57.webp",
     "brand": "사운드립",
     "name": "사운드립 넥밴드 스피커",
     "category": "테크",
     "msrp": 89000,
     "street": 54900,
     "shape": "neckspeaker",
     "palette": [
      "#8b5cf6",
      "#ddd6fe"
     ],
     "tagline": "IPX5 방수 · 16시간 재생 · 3D 사운드",
     "tags": [
      "무료배송",
      "넥밴드"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 367,
     "anchor": 1,
     "gallery": [
      "assets/products/p57.webp",
      "assets/gallery/p57_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "nava",
      "alibana",
      "coupbang"
     ]
    },
    {
     "id": "p58",
     "photo": "assets/products/p58.webp",
     "brand": "트래킷",
     "name": "트래킷 스마트 태그 4팩",
     "category": "테크",
     "msrp": 59000,
     "street": 36900,
     "shape": "smarttag",
     "palette": [
      "#14b8a6",
      "#99f6e4"
     ],
     "tagline": "블루투스 추적 · 1년 배터리 · 방수",
     "tags": [
      "무료배송",
      "4팩"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 845,
     "anchor": 2,
     "gallery": [
      "assets/products/p58.webp",
      "assets/gallery/p58_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "12st",
      "coupbang",
      "alibana"
     ]
    },
    {
     "id": "p59",
     "photo": "assets/products/p59.webp",
     "brand": "플로우키",
     "name": "플로우키 스마트 플러그 4구",
     "category": "테크",
     "msrp": 45000,
     "street": 26900,
     "shape": "smartplug",
     "palette": [
      "#22c55e",
      "#bbf7d0"
     ],
     "tagline": "앱 원격 제어 · 전력량 측정 · 타이머",
     "tags": [
      "무료배송",
      "4구"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 512,
     "anchor": 3,
     "gallery": [
      "assets/products/p59.webp",
      "assets/gallery/p59_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "alibana",
      "nava"
     ]
    },
    {
     "id": "p60",
     "photo": "assets/products/p60.webp",
     "brand": "잉크웨이",
     "name": "잉크웨이 정전식 스타일러스 펜",
     "category": "테크",
     "msrp": 49000,
     "street": 29900,
     "shape": "stylus",
     "palette": [
      "#0f766e",
      "#99f6e4"
     ],
     "tagline": "팜 리젝션 · 4096 필압 · 12시간",
     "tags": [
      "무료배송",
      "4096필압"
     ],
     "badge": "MD추천",
     "rating": 4.5,
     "reviews": 298,
     "anchor": 4,
     "gallery": [
      "assets/products/p60.webp",
      "assets/gallery/p60_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "12st",
      "nava",
      "alibana"
     ]
    },
    {
     "id": "p61",
     "photo": "assets/products/p61.webp",
     "brand": "데일리로프",
     "name": "데일리로프 캔버스 숄더백",
     "category": "패션",
     "msrp": 69000,
     "street": 39900,
     "shape": "shoulderbag",
     "palette": [
      "#d6b28a",
      "#f5e6d3"
     ],
     "tagline": "데일리 캔버스 · 3포켓 · 조절 스트랩",
     "tags": [
      "무료배송",
      "데일리"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 934,
     "anchor": 0,
     "gallery": [
      "assets/products/p61.webp",
      "assets/gallery/p61_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "alibana"
     ]
    },
    {
     "id": "p62",
     "photo": "assets/products/p62.webp",
     "brand": "스텝클라우드",
     "name": "스텝클라우드 경량 트레킹 샌들",
     "category": "패션",
     "msrp": 99000,
     "street": 59900,
     "shape": "sandal",
     "palette": [
      "#0f766e",
      "#99f6e4"
     ],
     "tagline": "쿠션 미드솔 · 280g · 4계절",
     "tags": [
      "무료배송",
      "경량"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 412,
     "anchor": 1,
     "gallery": [
      "assets/products/p62.webp",
      "assets/gallery/p62_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "nava",
      "coupbang"
     ]
    },
    {
     "id": "p63",
     "photo": "assets/products/p63.webp",
     "brand": "무드프레임",
     "name": "무드프레임 블루라이트 안경",
     "category": "패션",
     "msrp": 59000,
     "street": 32900,
     "shape": "glasses",
     "palette": [
      "#334155",
      "#cbd5e1"
     ],
     "tagline": "블루라이트 52% 차단 · TR90 경량",
     "tags": [
      "무료배송",
      "블루라이트차단"
     ],
     "badge": "인기",
     "rating": 4.5,
     "reviews": 720,
     "anchor": 2,
     "gallery": [
      "assets/products/p63.webp",
      "assets/gallery/p63_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "12st",
      "coupbang",
      "alibana"
     ]
    },
    {
     "id": "p64",
     "photo": "assets/products/p64.webp",
     "brand": "타임핏",
     "name": "타임핏 클래식 메탈 손목시계",
     "category": "패션",
     "msrp": 189000,
     "street": 109000,
     "shape": "analogwatch",
     "palette": [
      "#64748b",
      "#e2e8f0"
     ],
     "tagline": "스테인리스 스틸 · 5ATM 방수 · 사파이어",
     "tags": [
      "무료배송",
      "5ATM"
     ],
     "badge": "MD추천",
     "rating": 4.6,
     "reviews": 356,
     "anchor": 3,
     "gallery": [
      "assets/products/p64.webp",
      "assets/gallery/p64_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "coupbang",
      "nava",
      "12st"
     ]
    },
    {
     "id": "p65",
     "photo": "assets/products/p65.webp",
     "brand": "코튼탭",
     "name": "코튼탭 골지 니트 비니",
     "category": "패션",
     "msrp": 39000,
     "street": 22900,
     "shape": "beanie",
     "palette": [
      "#9f1239",
      "#fecdd3"
     ],
     "tagline": "메리노울 블렌드 · 골지 니트 · 프리사이즈",
     "tags": [
      "무료배송",
      "겨울"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 287,
     "anchor": 4,
     "gallery": [
      "assets/products/p65.webp",
      "assets/gallery/p65_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "12st",
      "alibana",
      "coupbang"
     ]
    },
    {
     "id": "p66",
     "photo": "assets/products/p66.webp",
     "brand": "링크레더",
     "name": "링크레더 슬림 카드지갑",
     "category": "패션",
     "msrp": 49000,
     "street": 29900,
     "shape": "cardwallet",
     "palette": [
      "#78350f",
      "#d6b28a"
     ],
     "tagline": "이탈리안 소가죽 · 6카드 · 슬림",
     "tags": [
      "무료배송",
      "카드지갑"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 645,
     "anchor": 0,
     "gallery": [
      "assets/products/p66.webp",
      "assets/gallery/p66_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p67",
     "photo": "assets/products/p67.webp",
     "brand": "주얼모먼트",
     "name": "주얼모먼트 스털링 실버 체인 목걸이",
     "category": "패션",
     "msrp": 79000,
     "street": 45900,
     "shape": "necklace",
     "palette": [
      "#94a3b8",
      "#e2e8f0"
     ],
     "tagline": "925 실버 · 45cm · 변색 방지 코팅",
     "tags": [
      "무료배송",
      "925실버"
     ],
     "badge": "MD추천",
     "rating": 4.5,
     "reviews": 233,
     "anchor": 1,
     "gallery": [
      "assets/products/p67.webp",
      "assets/gallery/p67_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "12st",
      "alibana",
      "coupbang"
     ]
    },
    {
     "id": "p68",
     "photo": "assets/products/p68.webp",
     "brand": "레슬리브",
     "name": "레슬리브 터치패드 방한 장갑",
     "category": "패션",
     "msrp": 45000,
     "street": 26900,
     "shape": "gloves",
     "palette": [
      "#111827",
      "#6b7280"
     ],
     "tagline": "발열 원사 · 터치패드 · 방풍",
     "tags": [
      "무료배송",
      "방한"
     ],
     "badge": "신상",
     "rating": 4.5,
     "reviews": 199,
     "anchor": 2,
     "gallery": [
      "assets/products/p68.webp",
      "assets/gallery/p68_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p69",
     "photo": "assets/products/p69.webp",
     "brand": "워머웍스",
     "name": "워머웍스 캐시미어 양말 5종 세트",
     "category": "패션",
     "msrp": 35000,
     "street": 19900,
     "shape": "socks",
     "palette": [
      "#374151",
      "#d1d5db"
     ],
     "tagline": "캐시미어 30% · 5켤레 · 무지",
     "tags": [
      "무료배송",
      "5종세트"
     ],
     "badge": "인기",
     "rating": 4.6,
     "reviews": 512,
     "anchor": 3,
     "gallery": [
      "assets/products/p69.webp",
      "assets/gallery/p69_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "alibana",
      "12st"
     ]
    },
    {
     "id": "p70",
     "photo": "assets/products/p70.webp",
     "brand": "오드트렁크",
     "name": "오드트렁크 하드 캐리어 20인치",
     "category": "패션",
     "msrp": 219000,
     "street": 139000,
     "shape": "carryon",
     "palette": [
      "#1e3a8a",
      "#bfdbfe"
     ],
     "tagline": "PC 소재 · 20인치 기내용 · 360° 바퀴",
     "tags": [
      "무료배송",
      "20인치"
     ],
     "badge": "베스트",
     "rating": 4.7,
     "reviews": 843,
     "anchor": 4,
     "exclusivePlatform": "alibana",
     "gallery": [
      "assets/products/p70.webp",
      "assets/gallery/p70_life.webp"
     ],
     "colors": [],
     "overseas": true
    },
    {
     "id": "p71",
     "photo": "assets/products/p71.webp",
     "brand": "바다결",
     "name": "바다결 완도 돌미역 200g",
     "category": "식품",
     "msrp": 29000,
     "street": 17900,
     "shape": "seaweed",
     "palette": [
      "#0f766e",
      "#99f6e4"
     ],
     "tagline": "완도산 햇미역 · 200g · 8~10인분",
     "tags": [
      "무료배송",
      "완도산"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1240,
     "anchor": 0,
     "gallery": [
      "assets/products/p71.webp",
      "assets/gallery/p71_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p72",
     "photo": "assets/products/p72.webp",
     "brand": "헤이베리",
     "name": "헤이베리 냉동 블루베리 1kg",
     "category": "식품",
     "msrp": 32900,
     "street": 19900,
     "shape": "frozenberry",
     "palette": [
      "#4338ca",
      "#c7d2fe"
     ],
     "tagline": "100% 국산 냉동 · 무설탕 · 1kg",
     "tags": [
      "무료배송",
      "냉동"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 876,
     "anchor": 1,
     "gallery": [
      "assets/products/p72.webp",
      "assets/gallery/p72_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p73",
     "photo": "assets/products/p73.webp",
     "brand": "올리브픽",
     "name": "올리브픽 그린 올리브 절임 500g",
     "category": "식품",
     "msrp": 19900,
     "street": 11900,
     "shape": "olives",
     "palette": [
      "#65a30d",
      "#d9f99d"
     ],
     "tagline": "스페인산 그린 올리브 · 씨 제거 · 500g",
     "tags": [
      "무료배송",
      "500g"
     ],
     "badge": "MD추천",
     "rating": 4.6,
     "reviews": 432,
     "anchor": 2,
     "gallery": [
      "assets/products/p73.webp",
      "assets/gallery/p73_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "coupbang",
      "12st"
     ]
    },
    {
     "id": "p74",
     "photo": "assets/products/p74.webp",
     "brand": "소바로",
     "name": "소바로 메밀 소바 건면 10인분",
     "category": "식품",
     "msrp": 25900,
     "street": 14900,
     "shape": "sobamen",
     "palette": [
      "#a16207",
      "#fde68a"
     ],
     "tagline": "메밀 70% · 10인분 · 냉소바용",
     "tags": [
      "무료배송",
      "10인분"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 518,
     "anchor": 3,
     "gallery": [
      "assets/products/p74.webp",
      "assets/gallery/p74_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "coupbang",
      "12st",
      "alibana"
     ]
    },
    {
     "id": "p75",
     "photo": "assets/products/p75.webp",
     "brand": "하루유",
     "name": "하루유 검은콩 두유 24팩",
     "category": "식품",
     "msrp": 31900,
     "street": 19900,
     "shape": "soymilk",
     "palette": [
      "#374151",
      "#d1d5db"
     ],
     "tagline": "검은콩 100% · 무가당 · 190ml 24팩",
     "tags": [
      "무료배송",
      "24팩"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1420,
     "anchor": 4,
     "gallery": [
      "assets/products/p75.webp",
      "assets/gallery/p75_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p76",
     "photo": "assets/products/p76.webp",
     "brand": "스푼밀",
     "name": "스푼밀 현미 누룽지 20봉",
     "category": "식품",
     "msrp": 26900,
     "street": 15900,
     "shape": "nurungji",
     "palette": [
      "#d97706",
      "#fef3c7"
     ],
     "tagline": "국산 현미 100% · 20g 20봉 · 무첨가",
     "tags": [
      "무료배송",
      "20봉"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 689,
     "anchor": 0,
     "gallery": [
      "assets/products/p76.webp",
      "assets/gallery/p76_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p77",
     "photo": "assets/products/p77.webp",
     "brand": "장독대",
     "name": "장독대 3년 숙성 재래식 된장 1kg",
     "category": "식품",
     "msrp": 28900,
     "street": 17900,
     "shape": "doenjang",
     "palette": [
      "#78350f",
      "#e7c9a5"
     ],
     "tagline": "국산 대두 100% · 3년 항아리 숙성",
     "tags": [
      "무료배송",
      "3년숙성"
     ],
     "badge": "MD추천",
     "rating": 4.8,
     "reviews": 503,
     "anchor": 1,
     "gallery": [
      "assets/products/p77.webp",
      "assets/gallery/p77_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p78",
     "photo": "assets/products/p78.webp",
     "brand": "크래커하우스",
     "name": "크래커하우스 통곡물 크래커 12봉",
     "category": "식품",
     "msrp": 23900,
     "street": 13900,
     "shape": "crackers",
     "palette": [
      "#b45309",
      "#fde68a"
     ],
     "tagline": "통곡물 100% · 무설탕 · 12봉",
     "tags": [
      "무료배송",
      "12봉"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 398,
     "anchor": 2,
     "exclusivePlatform": "12st",
     "gallery": [
      "assets/products/p78.webp",
      "assets/gallery/p78_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p79",
     "photo": "assets/products/p79.webp",
     "brand": "초록잎",
     "name": "초록잎 유기농 보이차 30티백",
     "category": "식품",
     "msrp": 29900,
     "street": 16900,
     "shape": "teabags",
     "palette": [
      "#15803d",
      "#bbf7d0"
     ],
     "tagline": "운남성 보이차 · 무농약 · 30티백",
     "tags": [
      "무료배송",
      "30티백"
     ],
     "badge": "인기",
     "rating": 4.5,
     "reviews": 267,
     "anchor": 3,
     "gallery": [
      "assets/products/p79.webp",
      "assets/gallery/p79_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "platforms": [
      "alibana",
      "coupbang",
      "nava",
      "12st"
     ]
    },
    {
     "id": "p80",
     "photo": "assets/products/p80.webp",
     "brand": "단백한끼",
     "name": "단백한끼 닭가슴살 스테이크 10팩",
     "category": "식품",
     "msrp": 42900,
     "street": 27900,
     "shape": "chickensteak",
     "palette": [
      "#dc2626",
      "#fecaca"
     ],
     "tagline": "단백질 23g · 저당 · 100g 10팩",
     "tags": [
      "무료배송",
      "10팩"
     ],
     "badge": "베스트",
     "rating": 4.7,
     "reviews": 1130,
     "anchor": 4,
     "gallery": [
      "assets/products/p80.webp",
      "assets/gallery/p80_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p81",
     "photo": "assets/products/p81.webp",
     "brand": "솜구름",
     "name": "솜구름 극세사 담요 150×200",
     "category": "리빙",
     "msrp": 49000,
     "street": 28900,
     "shape": "blanket",
     "palette": [
      "#a78bfa",
      "#ede9fe"
     ],
     "tagline": "극세사 300g · 150×200cm · 먼지 적은",
     "tags": [
      "무료배송",
      "극세사"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1523,
     "anchor": 0,
     "gallery": [
      "assets/products/p81.webp",
      "assets/gallery/p81_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p82",
     "photo": "assets/products/p82.webp",
     "brand": "키친메이트",
     "name": "키친메이트 논스틱 프라이팬 28cm",
     "category": "리빙",
     "msrp": 59000,
     "street": 32900,
     "shape": "frypan",
     "palette": [
      "#334155",
      "#cbd5e1"
     ],
     "tagline": "PFOA-free 코팅 · IH 인덕션 호환 · 28cm",
     "tags": [
      "무료배송",
      "IH호환"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 861,
     "anchor": 1,
     "gallery": [
      "assets/products/p82.webp",
      "assets/gallery/p82_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p83",
     "photo": "assets/products/p83.webp",
     "brand": "모던플로",
     "name": "모던플로 샤워기 필터 헤드",
     "category": "리빙",
     "msrp": 45000,
     "street": 24900,
     "shape": "showerhead",
     "palette": [
      "#0ea5e9",
      "#bae6fd"
     ],
     "tagline": "세디멘트 필터 · 고압 절수 · 1년 구성",
     "tags": [
      "무료배송",
      "필터"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 467,
     "anchor": 2,
     "gallery": [
      "assets/products/p83.webp",
      "assets/gallery/p83_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p84",
     "photo": "assets/products/p84.webp",
     "brand": "행잉가든",
     "name": "행잉가든 자동 급수 화분",
     "category": "리빙",
     "msrp": 39000,
     "street": 21900,
     "shape": "planter",
     "palette": [
      "#22c55e",
      "#bbf7d0"
     ],
     "tagline": "2주 자동 급수 · 사각 세라믹 · 실내용",
     "tags": [
      "무료배송",
      "자동급수"
     ],
     "badge": "MD추천",
     "rating": 4.6,
     "reviews": 312,
     "anchor": 3,
     "gallery": [
      "assets/products/p84.webp",
      "assets/gallery/p84_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p85",
     "photo": "assets/products/p85.webp",
     "brand": "슬림정리",
     "name": "슬림정리 진공 압축 팩 10매",
     "category": "리빙",
     "msrp": 29900,
     "street": 15900,
     "shape": "vacuumbag",
     "palette": [
      "#475569",
      "#e2e8f0"
     ],
     "tagline": "핸드펌프 포함 · 10매 · 이불·겨울옷",
     "tags": [
      "무료배송",
      "10매"
     ],
     "badge": "인기",
     "rating": 4.5,
     "reviews": 947,
     "anchor": 4,
     "exclusivePlatform": "nava",
     "gallery": [
      "assets/products/p85.webp",
      "assets/gallery/p85_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p86",
     "photo": "assets/products/p86.webp",
     "brand": "폭신공방",
     "name": "폭신공방 호텔 수건 10장 세트",
     "category": "리빙",
     "msrp": 42900,
     "street": 24900,
     "shape": "towels",
     "palette": [
      "#f59e0b",
      "#fef3c7"
     ],
     "tagline": "40수 코마사 · 450g · 10장",
     "tags": [
      "무료배송",
      "10장세트"
     ],
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1782,
     "anchor": 0,
     "gallery": [
      "assets/products/p86.webp",
      "assets/gallery/p86_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p87",
     "photo": "assets/products/p87.webp",
     "brand": "정갈수저",
     "name": "정갈수저 스테인리스 수저 세트 4벌",
     "category": "리빙",
     "msrp": 39900,
     "street": 22900,
     "shape": "cutlery",
     "palette": [
      "#64748b",
      "#e2e8f0"
     ],
     "tagline": "18-10 스테인리스 · 4벌 · 수저집 포함",
     "tags": [
      "무료배송",
      "4벌세트"
     ],
     "badge": "MD추천",
     "rating": 4.6,
     "reviews": 422,
     "anchor": 1,
     "gallery": [
      "assets/products/p87.webp",
      "assets/gallery/p87_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p88",
     "photo": "assets/products/p88.webp",
     "brand": "우디행거",
     "name": "우디행거 원목 옷걸이 20개 세트",
     "category": "리빙",
     "msrp": 34900,
     "street": 19900,
     "shape": "hangers",
     "palette": [
      "#b45309",
      "#fde68a"
     ],
     "tagline": "미끄럼 방지 · 20개 · 매끈한 원목",
     "tags": [
      "무료배송",
      "20개세트"
     ],
     "badge": "인기",
     "rating": 4.5,
     "reviews": 356,
     "anchor": 2,
     "gallery": [
      "assets/products/p88.webp",
      "assets/gallery/p88_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p89",
     "photo": "assets/products/p89.webp",
     "brand": "바람결",
     "name": "바람결 접이식 빨래 건조대",
     "category": "리빙",
     "msrp": 59000,
     "street": 34900,
     "shape": "dryingrack",
     "palette": [
      "#94a3b8",
      "#e2e8f0"
     ],
     "tagline": "스테인리스 · 3단 폴딩 · 15kg 지지",
     "tags": [
      "무료배송",
      "접이식"
     ],
     "badge": "인기",
     "rating": 4.7,
     "reviews": 831,
     "anchor": 3,
     "gallery": [
      "assets/products/p89.webp",
      "assets/gallery/p89_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p90",
     "photo": "assets/products/p90.webp",
     "brand": "숯마루",
     "name": "숯마루 냄새제거 참숯 패키지",
     "category": "리빙",
     "msrp": 25900,
     "street": 14900,
     "shape": "charcoal",
     "palette": [
      "#1f2937",
      "#9ca3af"
     ],
     "tagline": "국산 참숯 2kg · 냄새·습기 흡착 · 3개월",
     "tags": [
      "무료배송",
      "참숯"
     ],
     "badge": "신상",
     "rating": 4.5,
     "reviews": 271,
     "anchor": 4,
     "gallery": [
      "assets/products/p90.webp",
      "assets/gallery/p90_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p91",
     "photo": "assets/products/p91.webp",
     "brand": "버크로드",
     "name": "버크로드 캔버스 스니커즈",
     "category": "패션",
     "msrp": 109000,
     "street": 69000,
     "shape": "sneaker",
     "palette": [
      "#0f766e",
      "#99f6e4"
     ],
     "tagline": "12온스 캔버스 · 쿠션 인솔",
     "tags": [
      "무료배송",
      "신상"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 312,
     "anchor": 0,
     "platforms": [
      "alibana",
      "12st",
      "coupbang"
     ],
     "gallery": [
      "assets/products/p91.webp",
      "assets/gallery/p91_life.webp"
     ],
     "colors": [],
     "overseas": true
    },
    {
     "id": "p92",
     "photo": "assets/products/p92.webp",
     "brand": "헤이븐울",
     "name": "헤이븐울 캐시미어 블렌드 머플러",
     "category": "패션",
     "msrp": 72000,
     "street": 42900,
     "shape": "scarf",
     "palette": [
      "#9a3412",
      "#fed7aa"
     ],
     "tagline": "램스울 70% · 180cm",
     "tags": [
      "무료배송",
      "신상"
     ],
     "badge": "신상",
     "rating": 4.7,
     "reviews": 208,
     "anchor": 2,
     "exclusivePlatform": "12st",
     "gallery": [
      "assets/products/p92.webp",
      "assets/gallery/p92_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p93",
     "photo": "assets/products/p93.webp",
     "brand": "발효정원",
     "name": "발효정원 유기농 콤부차 12병",
     "category": "식품",
     "msrp": 39000,
     "street": 24900,
     "shape": "kombucha",
     "palette": [
      "#ea580c",
      "#ffedd5"
     ],
     "tagline": "제로 슈거 · 120ml 12병",
     "tags": [
      "무료배송",
      "신상"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 514,
     "anchor": 1,
     "gallery": [
      "assets/products/p93.webp",
      "assets/gallery/p93_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p94",
     "photo": "assets/products/p94.webp",
     "brand": "다크가든",
     "name": "다크가든 무설탕 다크초콜릿 12개",
     "category": "식품",
     "msrp": 32000,
     "street": 19900,
     "shape": "darkchoco",
     "palette": [
      "#451a03",
      "#d6b28a"
     ],
     "tagline": "카카오 85% · 말토스 제로",
     "tags": [
      "무료배송",
      "신상"
     ],
     "badge": "신상",
     "rating": 4.7,
     "reviews": 376,
     "anchor": 3,
     "gallery": [
      "assets/products/p94.webp",
      "assets/gallery/p94_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p95",
     "photo": "assets/products/p95.webp",
     "brand": "흙빛공방",
     "name": "흙빛공방 머그컵 4종 세트",
     "category": "리빙",
     "msrp": 62000,
     "street": 36900,
     "shape": "mugset",
     "palette": [
      "#b45309",
      "#fef3c7"
     ],
     "tagline": "국내 도예가 제작 · 350ml",
     "tags": [
      "무료배송",
      "신상"
     ],
     "badge": "신상",
     "rating": 4.8,
     "reviews": 289,
     "anchor": 0,
     "gallery": [
      "assets/products/p95.webp",
      "assets/gallery/p95_life.webp"
     ],
     "colors": []
    },
    {
     "id": "p96",
     "photo": "assets/products/p96.webp",
     "brand": "촛불결",
     "name": "촛불결 소이 아로마 캔들",
     "category": "리빙",
     "msrp": 42000,
     "street": 25900,
     "shape": "candle",
     "palette": [
      "#d97706",
      "#fef3c7"
     ],
     "tagline": "천연 소이왁스 · 50시간 연소",
     "tags": [
      "무료배송",
      "신상"
     ],
     "badge": "신상",
     "rating": 4.6,
     "reviews": 431,
     "anchor": 4,
     "gallery": [
      "assets/products/p96.webp",
      "assets/gallery/p96_life.webp"
     ],
     "colors": []
    }
   ],
   "elecSpecs": [
    {
     "id": "elec1",
     "photo": "assets/products/elec1.webp",
     "brand": "볼트코어",
     "name": "볼트코어 오리진 데스크탑 PC 2세대",
     "category": "가전",
     "msrp": 1890000,
     "street": 1390000,
     "tagline": "24코어 CPU · RTX 차세대 그래픽 · 64GB DDR5",
     "specs": [
      "24코어 CPU",
      "64GB DDR5",
      "2TB NVMe",
      "RTX 차세대 그래픽"
     ],
     "energy": "에너지 1등급",
     "perf": "성능 9.6",
     "badge": "신상",
     "rating": 4.9,
     "reviews": 1287,
     "platforms": [
      "lightning",
      "coupbang",
      "nava"
     ],
     "gallery": [
      "assets/products/elec1.webp",
      "assets/gallery/elec1_life.webp"
     ],
     "colors": [],
     "generation": 2
    },
    {
     "id": "elec2",
     "photo": "assets/products/elec2.webp",
     "brand": "네온포지",
     "name": "네온포지 게이밍 마스터 PC",
     "category": "가전",
     "msrp": 3290000,
     "street": 2490000,
     "tagline": "RTX 5080 · 240Hz 게이밍 · 수랭 쿨러",
     "specs": [
      "RTX 5080",
      "32GB DDR5",
      "2TB NVMe",
      "수랭 쿨러"
     ],
     "energy": "에너지 1등급",
     "perf": "퍼포먼스 9.9",
     "badge": "단독특가",
     "rating": 4.9,
     "reviews": 842,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec2.webp",
      "assets/gallery/elec2_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec3",
     "photo": "assets/products/elec3.webp",
     "brand": "에어북",
     "name": "에어북 프로 16 2세대",
     "category": "가전",
     "msrp": 2290000,
     "street": 1690000,
     "tagline": "16인치 3K 120Hz · 1.1kg 초경량 · 40시간 배터리",
     "specs": [
      "16인치 3K 120Hz",
      "1.1kg 초경량",
      "32GB RAM",
      "배터리 40시간"
     ],
     "energy": "에너지 1등급",
     "perf": "성능 9.4",
     "badge": "신상",
     "rating": 4.9,
     "reviews": 1602,
     "platforms": [
      "lightning",
      "nava",
      "alibana"
     ],
     "gallery": [
      "assets/products/elec3.webp",
      "assets/gallery/elec3_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "generation": 2
    },
    {
     "id": "elec4",
     "photo": "assets/products/elec4.webp",
     "brand": "프로스트킹",
     "name": "프로스트킹 900L 양문형 냉장고 2세대",
     "category": "가전",
     "msrp": 3090000,
     "street": 2290000,
     "tagline": "900L 대용량 · AI 도어쿨링 · 1등급",
     "specs": [
      "900L 대용량",
      "4도어 양문형",
      "AI 도어쿨링",
      "정온 모드"
     ],
     "energy": "에너지 1등급",
     "perf": "용량 9.4",
     "badge": "신상",
     "rating": 4.8,
     "reviews": 2173,
     "platforms": [
      "lightning",
      "coupbang",
      "12st"
     ],
     "gallery": [
      "assets/products/elec4.webp",
      "assets/gallery/elec4_life.webp"
     ],
     "colors": [],
     "generation": 2
    },
    {
     "id": "elec5",
     "photo": "assets/products/elec5.webp",
     "brand": "루멘시네",
     "name": "루멘시네 65인치 4K OLED TV 2세대",
     "category": "가전",
     "msrp": 4590000,
     "street": 3490000,
     "tagline": "65형 4K OLED · 165Hz · 돌비비전 2",
     "specs": [
      "65인치 OLED",
      "4K 165Hz",
      "돌비비전 2",
      "α13 AI 화질"
     ],
     "energy": "에너지 1등급",
     "perf": "화질 9.9",
     "badge": "신상",
     "rating": 4.9,
     "reviews": 1021,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec5.webp",
      "assets/gallery/elec5_life.webp"
     ],
     "colors": [],
     "generation": 2
    },
    {
     "id": "elec6",
     "photo": "assets/products/elec6.webp",
     "brand": "클린오토",
     "name": "클린오토 X9 물걸레 로봇청소기",
     "category": "가전",
     "msrp": 1490000,
     "street": 1090000,
     "tagline": "자동 물걸레 세척 · 12,000Pa · 자동먼지비움",
     "specs": [
      "12,000Pa 흡입",
      "자동 물걸레 세척",
      "자동먼지비움",
      "LiDAR 지도"
     ],
     "energy": "에너지 1등급",
     "perf": "성능 9.3",
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 2601,
     "platforms": [
      "lightning",
      "coupbang",
      "nava"
     ],
     "gallery": [
      "assets/products/elec6.webp",
      "assets/gallery/elec6_life.webp",
      "assets/gallery/elec6_color_white.webp",
      "assets/gallery/elec6_color_silver.webp"
     ],
     "colors": [
      {
       "name": "블랙",
       "slug": "black",
       "img": "assets/products/elec6.webp",
       "swatch": "#1b1b1d"
      },
      {
       "name": "화이트",
       "slug": "white",
       "img": "assets/gallery/elec6_color_white.webp",
       "swatch": "#f1f1ef"
      },
      {
       "name": "실버",
       "slug": "silver",
       "img": "assets/gallery/elec6_color_silver.webp",
       "swatch": "#b6bac0"
      }
     ]
    },
    {
     "id": "elec7",
     "photo": "assets/products/elec7.webp",
     "brand": "워시플로우",
     "name": "워시플로우 세탁건조기 27kg 2세대",
     "category": "가전",
     "msrp": 4090000,
     "street": 3090000,
     "tagline": "27kg 세탁 · 16kg 건조 · AI 코스",
     "specs": [
      "27kg 세탁건조",
      "히트펌프 건조",
      "AI 코스",
      "스팀 살균"
     ],
     "energy": "에너지 1등급",
     "perf": "용량 9.7",
     "badge": "신상",
     "rating": 4.8,
     "reviews": 769,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec7.webp",
      "assets/gallery/elec7_life.webp"
     ],
     "colors": [],
     "generation": 2
    },
    {
     "id": "elec10",
     "photo": "assets/products/elec10.webp",
     "brand": "픽셀볼트",
     "name": "픽셀볼트 32인치 4K 게이밍 모니터 2세대",
     "category": "가전",
     "msrp": 1790000,
     "street": 1290000,
     "tagline": "4K 260Hz · 0.5ms · HDR1000",
     "specs": [
      "32인치 4K",
      "260Hz 주사율",
      "0.5ms 응답",
      "HDR1000"
     ],
     "energy": "에너지 1등급",
     "perf": "응답 9.9",
     "badge": "신상",
     "rating": 4.9,
     "reviews": 1154,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec10.webp",
      "assets/gallery/elec10_life.webp"
     ],
     "colors": [],
     "generation": 2
    },
    {
     "id": "elec11",
     "photo": "assets/products/elec11.webp",
     "brand": "웨이브사운드",
     "name": "웨이브사운드 7.1.6 사운드바 2세대",
     "category": "가전",
     "msrp": 1490000,
     "street": 1090000,
     "tagline": "7.1.6 채널 · 580W · 돌비 애트모스",
     "specs": [
      "7.1.6 채널",
      "580W 출력",
      "돌비 애트모스",
      "HDMI 2.1"
     ],
     "energy": "에너지 2등급",
     "perf": "사운드 9.6",
     "badge": "신상",
     "rating": 4.8,
     "reviews": 657,
     "platforms": [
      "lightning",
      "12st",
      "alibana"
     ],
     "gallery": [
      "assets/products/elec11.webp",
      "assets/gallery/elec11_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "generation": 2
    },
    {
     "id": "elec12",
     "photo": "assets/products/elec12.webp",
     "brand": "슬림패드",
     "name": "슬림패드 프로 13 태블릿",
     "category": "가전",
     "msrp": 1390000,
     "street": 1090000,
     "tagline": "13인치 120Hz · 512GB · 전용 펜 포함",
     "specs": [
      "13인치 120Hz",
      "512GB 저장",
      "12GB RAM",
      "전용 펜 포함"
     ],
     "energy": "에너지 1등급",
     "perf": "성능 9.2",
     "badge": "신상",
     "rating": 4.7,
     "reviews": 512,
     "platforms": [
      "lightning",
      "nava",
      "alibana"
     ],
     "gallery": [
      "assets/products/elec12.webp",
      "assets/gallery/elec12_life.webp",
      "assets/gallery/elec12_color_spacegray.webp",
      "assets/gallery/elec12_color_rosegold.webp"
     ],
     "colors": [
      {
       "name": "실버",
       "slug": "silver",
       "img": "assets/products/elec12.webp",
       "swatch": "#c9ccd2"
      },
      {
       "name": "스페이스 그레이",
       "slug": "spacegray",
       "img": "assets/gallery/elec12_color_spacegray.webp",
       "swatch": "#4b4d52"
      },
      {
       "name": "로즈 골드",
       "slug": "rosegold",
       "img": "assets/gallery/elec12_color_rosegold.webp",
       "swatch": "#e6b3b8"
      }
     ],
     "overseas": true
    },
    {
     "id": "elec13",
     "photo": "assets/products/elec13.webp",
     "brand": "큐브미니",
     "name": "큐브미니 미니PC 2세대",
     "category": "가전",
     "msrp": 990000,
     "street": 749000,
     "tagline": "0.5L 초소형 · 32GB RAM · 1TB SSD",
     "specs": [
      "0.5L 초소형",
      "32GB RAM",
      "1TB SSD",
      "4K 쿼드 출력"
     ],
     "energy": "에너지 1등급",
     "perf": "성능 9.2",
     "badge": "신상",
     "rating": 4.8,
     "reviews": 873,
     "platforms": [
      "lightning",
      "12st",
      "coupbang"
     ],
     "gallery": [
      "assets/products/elec13.webp",
      "assets/gallery/elec13_life.webp"
     ],
     "colors": [],
     "generation": 2
    },
    {
     "id": "elec14",
     "photo": "assets/products/elec14.webp",
     "brand": "데이터하이브",
     "name": "데이터하이브 6베이 NAS 2세대",
     "category": "가전",
     "msrp": 1390000,
     "street": 990000,
     "tagline": "6베이 · 최대 120TB · 2.5GbE 듀얼랜",
     "specs": [
      "6베이 확장",
      "최대 120TB",
      "2.5GbE 듀얼랜",
      "RAID 지원"
     ],
     "energy": "에너지 2등급",
     "perf": "저장 9.3",
     "badge": "신상",
     "rating": 4.8,
     "reviews": 391,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec14.webp",
      "assets/gallery/elec14_life.webp"
     ],
     "colors": [],
     "generation": 2
    },
    {
     "id": "elec17",
     "photo": "assets/products/elec17.webp",
     "brand": "바리스타랩",
     "name": "바리스타랩 에스프레소 머신 2세대",
     "category": "가전",
     "msrp": 1390000,
     "street": 990000,
     "tagline": "19바 압력 · 듀얼 보일러 · 터치 디스플레이",
     "specs": [
      "19바 이탈리아 펌프",
      "자동 우유 거품",
      "그라인더 일체형",
      "터치 디스플레이"
     ],
     "energy": "에너지 2등급",
     "perf": "추출 9.6",
     "badge": "신상",
     "rating": 4.8,
     "reviews": 428,
     "platforms": [
      "lightning",
      "nava",
      "alibana"
     ],
     "gallery": [
      "assets/products/elec17.webp",
      "assets/gallery/elec17_life.webp"
     ],
     "colors": [],
     "overseas": true,
     "generation": 2
    },
    {
     "id": "elec19",
     "photo": "assets/products/elec19.webp",
     "brand": "스톰핏",
     "name": "스톰핏 무선 핸디스틱청소기 2세대",
     "category": "가전",
     "msrp": 1090000,
     "street": 749000,
     "tagline": "흡입력 280W · 70분 사용 · 자동먼지비움",
     "specs": [
      "흡입력 280W",
      "70분 사용",
      "자동먼지비움",
      "헤파필터"
     ],
     "energy": "에너지 1등급",
     "perf": "흡입 9.6",
     "badge": "신상",
     "rating": 4.8,
     "reviews": 998,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec19.webp",
      "assets/gallery/elec19_life.webp"
     ],
     "colors": [],
     "generation": 2
    },
    {
     "id": "elec20",
     "photo": "assets/products/elec20.webp",
     "brand": "가디언락",
     "name": "가디언락 스마트 도어락",
     "category": "가전",
     "msrp": 590000,
     "street": 390000,
     "tagline": "지문·비밀번호·카드 · 원격 잠금 · 배터리 12개월",
     "specs": [
      "지문 인식",
      "비밀번호 키패드",
      "원격 잠금",
      "12개월 배터리"
     ],
     "energy": "에너지 1등급",
     "perf": "보안 9.6",
     "badge": "단독특가",
     "rating": 4.8,
     "reviews": 412,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec20.webp",
      "assets/gallery/elec20_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec21",
     "photo": "assets/products/elec21.webp",
     "brand": "오븐큐브",
     "name": "오븐큐브 에어프라이어 오븐 25L",
     "category": "가전",
     "msrp": 399000,
     "street": 279000,
     "tagline": "25L 대용량 · 1800W · 오일 프리",
     "specs": [
      "25L 대용량",
      "1800W 히터",
      "오일 프리",
      "디지털 터치"
     ],
     "energy": "에너지 1등급",
     "perf": "조리 9.2",
     "badge": "단독특가",
     "rating": 4.8,
     "reviews": 932,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec21.webp",
      "assets/gallery/elec21_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec22",
     "photo": "assets/products/elec22.webp",
     "brand": "블렌드맥스",
     "name": "블렌드맥스 초고속 진공 블렌더",
     "category": "가전",
     "msrp": 459000,
     "street": 319000,
     "tagline": "2200W 모터 · 진공 산화 방지 · 6프리셋",
     "specs": [
      "2200W 모터",
      "진공 블렌딩",
      "6가지 프리셋",
      "1.8L 용기"
     ],
     "energy": "에너지 1등급",
     "perf": "성능 9.1",
     "badge": "인기",
     "rating": 4.7,
     "reviews": 512,
     "platforms": [
      "lightning",
      "coupbang",
      "nava"
     ],
     "anchor": 1,
     "gallery": [
      "assets/products/elec22.webp",
      "assets/gallery/elec22_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec23",
     "photo": "assets/products/elec23.webp",
     "brand": "스팀보일",
     "name": "스팀보일 듀얼 스팀 핸디다리미",
     "category": "가전",
     "msrp": 169000,
     "street": 119000,
     "tagline": "15초 예열 · 120g 강력 스팀 · 3단 온도",
     "specs": [
      "15초 예열",
      "120g 스팀",
      "3단 온도",
      "0.3L 물통"
     ],
     "energy": "에너지 2등급",
     "perf": "스팀 9.0",
     "badge": "신상",
     "rating": 4.6,
     "reviews": 288,
     "platforms": [
      "lightning",
      "12st",
      "alibana"
     ],
     "anchor": 2,
     "gallery": [
      "assets/products/elec23.webp",
      "assets/gallery/elec23_life.webp"
     ],
     "colors": [],
     "overseas": true
    },
    {
     "id": "elec24",
     "photo": "assets/products/elec24.webp",
     "brand": "순환바람",
     "name": "순환바람 BLDC 공기순환 서큘레이터",
     "category": "가전",
     "msrp": 189000,
     "street": 129000,
     "tagline": "BLDC 모터 · 20m 직진풍 · 12단 풍량",
     "specs": [
      "BLDC 모터",
      "20m 직진풍",
      "12단 풍량",
      "360° 회전"
     ],
     "energy": "에너지 1등급",
     "perf": "풍량 9.2",
     "badge": "베스트",
     "rating": 4.8,
     "reviews": 1340,
     "platforms": [
      "lightning",
      "coupbang",
      "nava"
     ],
     "anchor": 3,
     "gallery": [
      "assets/products/elec24.webp",
      "assets/gallery/elec24_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec25",
     "photo": "assets/products/elec25.webp",
     "brand": "퓨어워시",
     "name": "퓨어워시 스마트 비데 리모컨형",
     "category": "가전",
     "msrp": 329000,
     "street": 229000,
     "tagline": "온수 세정 · 자동 탈취 · IPX6 방수",
     "specs": [
      "온수 세정",
      "자동 탈취",
      "IPX6 방수",
      "무선 리모컨"
     ],
     "energy": "에너지 1등급",
     "perf": "세정 9.3",
     "badge": "단독특가",
     "rating": 4.8,
     "reviews": 421,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec25.webp",
      "assets/gallery/elec25_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec26",
     "photo": "assets/products/elec26.webp",
     "brand": "웜슬립",
     "name": "웜슬립 탄소열 전기매트",
     "category": "가전",
     "msrp": 159000,
     "street": 99000,
     "tagline": "탄소섬유 열선 · 9단 온도 · 12시간 타이머",
     "specs": [
      "탄소섬유 열선",
      "9단 온도",
      "12시간 타이머",
      "안전 차단"
     ],
     "energy": "에너지 1등급",
     "perf": "온도 8.9",
     "badge": "인기",
     "rating": 4.7,
     "reviews": 705,
     "platforms": [
      "lightning",
      "nava",
      "12st"
     ],
     "anchor": 4,
     "gallery": [
      "assets/products/elec26.webp",
      "assets/gallery/elec26_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec27",
     "photo": "assets/products/elec27.webp",
     "brand": "에어드라이",
     "name": "에어드라이 20L 인버터 제습기",
     "category": "가전",
     "msrp": 549000,
     "street": 389000,
     "tagline": "20L/일 제습 · 인버터 컴프레서 · 36dB",
     "specs": [
      "20L 제습",
      "인버터 컴프레서",
      "36dB 저소음",
      "6L 물통"
     ],
     "energy": "에너지 1등급",
     "perf": "제습 9.1",
     "badge": "단독특가",
     "rating": 4.8,
     "reviews": 366,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec27.webp",
      "assets/gallery/elec27_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec28",
     "photo": "assets/products/elec28.webp",
     "brand": "홈가드",
     "name": "홈가드 2K 실내 홈캠",
     "category": "가전",
     "msrp": 119000,
     "street": 79000,
     "tagline": "2K QHD · 360° 회전 · AI 사람 감지",
     "specs": [
      "2K QHD",
      "360° 회전",
      "AI 감지",
      "양방향 오디오"
     ],
     "energy": "에너지 1등급",
     "perf": "화질 8.8",
     "badge": "신상",
     "rating": 4.6,
     "reviews": 289,
     "platforms": [
      "lightning",
      "coupbang",
      "alibana"
     ],
     "anchor": 1,
     "gallery": [
      "assets/products/elec28.webp",
      "assets/gallery/elec28_life.webp"
     ],
     "colors": [],
     "overseas": true
    },
    {
     "id": "elec29",
     "photo": "assets/products/elec29.webp",
     "brand": "온수온",
     "name": "온수온 1.7L 무선 전기포트",
     "category": "가전",
     "msrp": 89000,
     "street": 54900,
     "tagline": "1.7L 대용량 · 3분 급속 · 이중 안전",
     "specs": [
      "1.7L 대용량",
      "3분 급속",
      "스테인리스 내부",
      "이중 안전 차단"
     ],
     "energy": "에너지 1등급",
     "perf": "속도 9.0",
     "badge": "단독특가",
     "rating": 4.7,
     "reviews": 542,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec29.webp",
      "assets/gallery/elec29_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec30",
     "photo": "assets/products/elec30.webp",
     "brand": "클린싱크",
     "name": "클린싱크 음식물처리기 4L",
     "category": "가전",
     "msrp": 699000,
     "street": 499000,
     "tagline": "4L 대용량 · 건조 분쇄 · 탈취 필터",
     "specs": [
      "4L 대용량",
      "건조 분쇄",
      "탈취 필터",
      "자동 세척"
     ],
     "energy": "에너지 1등급",
     "perf": "처리 9.0",
     "badge": "단독특가",
     "rating": 4.7,
     "reviews": 233,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec30.webp",
      "assets/gallery/elec30_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec31",
     "photo": "assets/products/elec31.webp",
     "brand": "오브룸",
     "name": "오브룸 스마트 의류관리기",
     "category": "가전",
     "msrp": 1490000,
     "street": 990000,
     "tagline": "4벌 수용 · 스팀 살균 99.9%",
     "specs": [
      "4벌 수용",
      "스팀 살균 99.9%",
      "45분 쾌속 케어",
      "38dB 저소음"
     ],
     "energy": "에너지 1등급",
     "perf": "케어 9.2",
     "badge": "신상",
     "rating": 4.7,
     "reviews": 412,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec31.webp",
      "assets/gallery/elec31_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec32",
     "photo": "assets/products/elec32.webp",
     "brand": "워터핀",
     "name": "워터핀 스마트 제빙기",
     "category": "가전",
     "msrp": 590000,
     "street": 390000,
     "tagline": "24시간 12kg 제빙 · 자동 세척",
     "specs": [
      "24시간 12kg 제빙",
      "노터치 자동 세척",
      "4.5L 물통",
      "UV 살균"
     ],
     "energy": "에너지 1등급",
     "perf": "제빙 9.1",
     "badge": "신상",
     "rating": 4.6,
     "reviews": 287,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec32.webp",
      "assets/gallery/elec32_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec33",
     "photo": "assets/products/elec33.webp",
     "brand": "루미가든",
     "name": "루미가든 스마트 식물재배기",
     "category": "가전",
     "msrp": 490000,
     "street": 319000,
     "tagline": "12구 수경재배 · LED 생장등",
     "specs": [
      "12구 수경재배",
      "LED 생장등 3단",
      "자동 급수",
      "앱 알림"
     ],
     "energy": "에너지 1등급",
     "perf": "재배 9.0",
     "badge": "신상",
     "rating": 4.6,
     "reviews": 198,
     "exclusivePlatform": "lightning",
     "anchor": 0,
     "gallery": [
      "assets/products/elec33.webp",
      "assets/gallery/elec33_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec34",
     "photo": "assets/products/elec34.webp",
     "brand": "크리스탈포그",
     "name": "크리스탈포그 무선 미스트 가습기",
     "category": "가전",
     "msrp": 159000,
     "street": 99000,
     "tagline": "4.5L 대용량 · 40시간 가습",
     "specs": [
      "4.5L 대용량",
      "40시간 가습",
      "UV 무균수 살균",
      "28dB 저소음"
     ],
     "energy": "에너지 1등급",
     "perf": "가습 9.0",
     "badge": "신상",
     "rating": 4.7,
     "reviews": 624,
     "platforms": [
      "lightning",
      "coupbang",
      "nava"
     ],
     "anchor": 1,
     "gallery": [
      "assets/products/elec34.webp",
      "assets/gallery/elec34_life.webp"
     ],
     "colors": []
    },
    {
     "id": "elec35",
     "photo": "assets/products/elec35.webp",
     "brand": "밀로웍스",
     "name": "밀로웍스 스마트 IH 압력밥솥 6인용",
     "category": "가전",
     "msrp": 459000,
     "street": 309000,
     "tagline": "6인용 IH 압력 · 무세척 스팀",
     "specs": [
      "6인용 IH 압력",
      "무세척 스팀 세정",
      "12가지 쿠킹",
      "예약 타이머"
     ],
     "energy": "에너지 1등급",
     "perf": "조리 9.2",
     "badge": "신상",
     "rating": 4.7,
     "reviews": 509,
     "platforms": [
      "lightning",
      "12st",
      "nava"
     ],
     "anchor": 2,
     "gallery": [
      "assets/products/elec35.webp",
      "assets/gallery/elec35_life.webp"
     ],
     "colors": []
    }
   ],
   "adSpecs": [
    {
     "id": "ad1",
     "photo": "assets/products/ad1.webp",
     "brand": "스파클바이트",
     "name": "스파클바이트 제로탄산 24캔",
     "category": "식품",
     "msrp": 26400,
     "street": 18900,
     "shape": "can",
     "palette": [
      "#0ea5e9",
      "#bae6fd"
     ],
     "tagline": "제로 슈거 · 24캔 박스",
     "tags": [
      "무료배송",
      "24캔"
     ],
     "badge": "오늘의 특가",
     "rating": 4.5,
     "reviews": 326,
     "anchor": 4,
     "sponsor": "coupbang",
     "isAd": true,
     "gallery": [
      "assets/products/ad1.webp",
      "assets/gallery/ad1_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ad2",
     "photo": "assets/products/ad2.webp",
     "brand": "루미에어",
     "name": "루미에어 미니 가습기",
     "category": "리빙",
     "msrp": 45000,
     "street": 29900,
     "shape": "humidifier",
     "palette": [
      "#06b6d4",
      "#cffafe"
     ],
     "tagline": "무소음 · 500ml 대용량",
     "tags": [
      "무료배송",
      "무소음"
     ],
     "badge": "체험 특가",
     "rating": 4.6,
     "reviews": 214,
     "anchor": 0,
     "sponsor": "nava",
     "isAd": true,
     "gallery": [
      "assets/products/ad2.webp",
      "assets/gallery/ad2_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ad3",
     "photo": "assets/products/ad3.webp",
     "brand": "스트라이드웨어",
     "name": "스트라이드웨어 데일리 러닝화",
     "category": "패션",
     "msrp": 109000,
     "street": 69000,
     "shape": "sneaker",
     "palette": [
      "#f43f5e",
      "#fecdd3"
     ],
     "tagline": "가벼운 쿠셔닝 · 240g",
     "tags": [
      "무료배송",
      "러닝화"
     ],
     "badge": "신상 광고",
     "rating": 4.7,
     "reviews": 188,
     "anchor": 1,
     "sponsor": "12st",
     "isAd": true,
     "gallery": [
      "assets/products/ad3.webp",
      "assets/gallery/ad3_life.webp"
     ],
     "colors": []
    },
    {
     "id": "ad4",
     "photo": "assets/products/ad4.webp",
     "brand": "포켓브루",
     "name": "포켓브루 캡슐커피 30개입",
     "category": "식품",
     "msrp": 24000,
     "street": 14900,
     "shape": "capsule",
     "palette": [
      "#7c3aed",
      "#ddd6fe"
     ],
     "tagline": "3가지 블렌드 · 30캡슐",
     "tags": [
      "무료배송",
      "30개입"
     ],
     "badge": "광고 특가",
     "rating": 4.5,
     "reviews": 142,
     "anchor": 2,
     "sponsor": "alibana",
     "isAd": true,
     "gallery": [
      "assets/products/ad4.webp",
      "assets/gallery/ad4_life.webp"
     ],
     "colors": []
    }
   ],
   "luxurySpecs": [
    {
     "id": "lux1",
     "photo": "assets/products/lux1.webp",
     "house": "belluton",
     "brand": "메종 로르",
     "name": "메종 로르 모노그램 악어가죽 토트백",
     "subcategory": "가방",
     "line": "boutique",
     "price": 18500000,
     "tagline": "모노그램 캔버스 · 핸드메이드 악어가죽",
     "tags": [
      "전용 기프트 포장",
      "한정판"
     ],
     "badge": "ICON",
     "rating": 4.9,
     "reviews": 128,
     "gallery": [
      "assets/products/lux1.webp",
      "assets/gallery/lux1_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux7",
     "photo": "assets/products/lux7.webp",
     "house": "belluton",
     "brand": "메종 로르",
     "name": "메종 로르 오뜨꾸뛰르 모노그램 트렌치 코트",
     "subcategory": "트렌치코트",
     "line": "boutique",
     "price": 4900000,
     "tagline": "오뜨꾸뛰르 실루엣 · L 모노그램 자수",
     "tags": [
      "오뜨꾸뛰르",
      "한정 제작"
     ],
     "badge": "COUTURE",
     "rating": 4.9,
     "reviews": 84,
     "gallery": [
      "assets/products/lux7.webp",
      "assets/gallery/lux7_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux8",
     "photo": "assets/products/lux8.webp",
     "house": "belluton",
     "brand": "메종 로르",
     "name": "메종 로르 모노그램 하드 트렁크 55",
     "subcategory": "트렁크",
     "line": "boutique",
     "price": 6800000,
     "tagline": "모노그램 캔버스 · 황동 잠금장치 · 캐리어 트렁크",
     "tags": [
      "트래블",
      "한정 제작"
     ],
     "badge": "ICON",
     "rating": 4.9,
     "reviews": 67,
     "gallery": [
      "assets/products/lux8.webp",
      "assets/gallery/lux8_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux3",
     "photo": "assets/products/lux3.webp",
     "house": "belluton",
     "brand": "메종 로르",
     "name": "메종 로르 모노그램 레더 벨트",
     "subcategory": "가죽 액세서리",
     "line": "boutique",
     "price": 480000,
     "tagline": "모노그램 캔버스 · 골드 버클 · 이탈리안 레더",
     "tags": [
      "전용 포장",
      "가죽 액세서리"
     ],
     "badge": "BEST",
     "rating": 4.8,
     "reviews": 412,
     "gallery": [
      "assets/products/lux3.webp",
      "assets/gallery/lux3_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux9",
     "photo": "assets/products/lux9.webp",
     "house": "chanelia",
     "brand": "아틀리에 느와르",
     "name": "아틀리에 느와르 오뜨꾸뛰르 트위드 자켓",
     "subcategory": "트위드 자켓",
     "line": "boutique",
     "price": 5200000,
     "tagline": "핸드우븐 트위드 · A 엠블럼 버튼",
     "tags": [
      "오뜨꾸뛰르",
      "트위드"
     ],
     "badge": "COUTURE",
     "rating": 4.9,
     "reviews": 102,
     "gallery": [
      "assets/products/lux9.webp",
      "assets/gallery/lux9_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux4",
     "photo": "assets/products/lux4.webp",
     "house": "chanelia",
     "brand": "아틀리에 느와르",
     "name": "아틀리에 느와르 이탈리아 캐시미어 롱코트",
     "subcategory": "캐시미어 코트",
     "line": "boutique",
     "price": 4200000,
     "tagline": "100% 캐시미어 · A 엠블럼 벨트",
     "tags": [
      "전용 포장",
      "시즌 한정"
     ],
     "badge": "NEW",
     "rating": 4.8,
     "reviews": 214,
     "gallery": [
      "assets/products/lux4.webp",
      "assets/gallery/lux4_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux10",
     "photo": "assets/products/lux10.webp",
     "house": "chanelia",
     "brand": "아틀리에 느와르",
     "name": "아틀리에 느와르 실크 미디 드레스",
     "subcategory": "드레스",
     "line": "boutique",
     "price": 3800000,
     "tagline": "100% 실크 · 퀼팅 A 벨트",
     "tags": [
      "오뜨꾸뛰르",
      "실크"
     ],
     "badge": "NEW",
     "rating": 4.8,
     "reviews": 76,
     "gallery": [
      "assets/products/lux10.webp",
      "assets/gallery/lux10_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux15",
     "photo": "assets/products/lux15.webp",
     "house": "chanelia",
     "brand": "아틀리에 느와르",
     "name": "아틀리에 느와르 니치 오드퍼퓸 100ml",
     "subcategory": "니치 향수",
     "line": "boutique",
     "price": 520000,
     "tagline": "블랙 트러플 · 아이리스 · A 엠블럼 캡",
     "tags": [
      "전용 포장",
      "100ml"
     ],
     "badge": "NEW",
     "rating": 4.8,
     "reviews": 154,
     "gallery": [
      "assets/products/lux15.webp",
      "assets/gallery/lux15_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux6",
     "photo": "assets/products/lux6.webp",
     "house": "chanelia",
     "brand": "아틀리에 느와르",
     "name": "아틀리에 느와르 18K 퀼팅 다이아 브레이슬릿",
     "subcategory": "18K 주얼리",
     "line": "boutique",
     "price": 8900000,
     "tagline": "18K 화이트골드 · 52개 다이아 · 퀼팅 체인",
     "tags": [
      "전용 포장",
      "평생 케어"
     ],
     "badge": "BEST",
     "rating": 4.9,
     "reviews": 161,
     "gallery": [
      "assets/products/lux6.webp",
      "assets/gallery/lux6_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux11",
     "photo": "assets/products/lux11.webp",
     "house": "guccio",
     "brand": "벨라 피오레",
     "name": "벨라 피오레 이탈리안 캐시미어 수트",
     "subcategory": "이탈리안 수트",
     "line": "boutique",
     "price": 5900000,
     "tagline": "피렌체 테일러링 · F 자수 엠블럼",
     "tags": [
      "오뜨꾸뛰르",
      "수트"
     ],
     "badge": "ICON",
     "rating": 4.9,
     "reviews": 91,
     "gallery": [
      "assets/products/lux11.webp",
      "assets/gallery/lux11_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux12",
     "photo": "assets/products/lux12.webp",
     "house": "guccio",
     "brand": "벨라 피오레",
     "name": "벨라 피오레 실크 벨벳 블레이저",
     "subcategory": "벨벳 블레이저",
     "line": "boutique",
     "price": 4200000,
     "tagline": "버건디 실크 벨벳 · 금장 F 버튼",
     "tags": [
      "오뜨꾸뛰르",
      "벨벳"
     ],
     "badge": "BEST",
     "rating": 4.8,
     "reviews": 58,
     "gallery": [
      "assets/products/lux12.webp",
      "assets/gallery/lux12_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux16",
     "photo": "assets/products/lux16.webp",
     "house": "guccio",
     "brand": "벨라 피오레",
     "name": "벨라 피오레 이탈리안 실크 드레스",
     "subcategory": "드레스",
     "line": "boutique",
     "price": 4100000,
     "tagline": "에메랄드 실크 · 승마 안장 금장 디테일",
     "tags": [
      "오뜨꾸뛰르",
      "실크"
     ],
     "badge": "NEW",
     "rating": 4.8,
     "reviews": 72,
     "gallery": [
      "assets/products/lux16.webp",
      "assets/gallery/lux16_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux17",
     "photo": "assets/products/lux17.webp",
     "house": "guccio",
     "brand": "벨라 피오레",
     "name": "벨라 피오레 말굽 레더 로퍼",
     "subcategory": "가죽 잡화",
     "line": "boutique",
     "price": 1290000,
     "tagline": "이탈리안 송아지 가죽 · 골드 말굽",
     "tags": [
      "수제화",
      "가죽 잡화"
     ],
     "badge": "BEST",
     "rating": 4.8,
     "reviews": 113,
     "gallery": [
      "assets/products/lux17.webp",
      "assets/gallery/lux17_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux13",
     "photo": "assets/products/lux13.webp",
     "house": "hermiss",
     "brand": "살롱 오르",
     "name": "살롱 오르 오뜨꾸뛰르 케이프 코트",
     "subcategory": "케이프 코트",
     "line": "boutique",
     "price": 9500000,
     "tagline": "코냑 오렌지 울 · 안장 바느질 O 엠블럼",
     "tags": [
      "오뜨꾸뛰르",
      "한정 제작"
     ],
     "badge": "COUTURE",
     "rating": 4.9,
     "reviews": 43,
     "gallery": [
      "assets/products/lux13.webp",
      "assets/gallery/lux13_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux14",
     "photo": "assets/products/lux14.webp",
     "house": "hermiss",
     "brand": "살롱 오르",
     "name": "살롱 오르 실크 시프트 드레스",
     "subcategory": "실크 드레스",
     "line": "boutique",
     "price": 3500000,
     "tagline": "오렌지 O 모노그램 실크 · 미디 기장",
     "tags": [
      "오뜨꾸뛰르",
      "실크"
     ],
     "badge": "NEW",
     "rating": 4.8,
     "reviews": 64,
     "gallery": [
      "assets/products/lux14.webp",
      "assets/gallery/lux14_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux18",
     "photo": "assets/products/lux18.webp",
     "house": "hermiss",
     "brand": "살롱 오르",
     "name": "살롱 오르 O 레더 토트백",
     "subcategory": "레더백",
     "line": "boutique",
     "price": 12800000,
     "tagline": "코냑 오렌지 토고 레더 · 안장 바느질 O 잠금",
     "tags": [
      "한정판",
      "전용 기프트 포장"
     ],
     "badge": "ICON",
     "rating": 4.9,
     "reviews": 87,
     "gallery": [
      "assets/products/lux18.webp",
      "assets/gallery/lux18_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux2",
     "photo": "assets/products/lux2.webp",
     "house": "hermiss",
     "brand": "살롱 오르",
     "name": "살롱 오르 투르비용 기계식 워치",
     "subcategory": "투르비용 워치",
     "line": "boutique",
     "price": 34000000,
     "tagline": "스위스 투르비용 · 18K 로즈골드 · 오렌지 다이얼",
     "tags": [
      "한정판",
      "VIP 전용"
     ],
     "badge": "ICON",
     "rating": 4.9,
     "reviews": 96,
     "gallery": [
      "assets/products/lux2.webp",
      "assets/gallery/lux2_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux19",
     "photo": "assets/products/lux19.webp",
     "house": "hermiss",
     "brand": "살롱 오르",
     "name": "살롱 오르 오렌지 블로섬 오드퍼퓸 100ml",
     "subcategory": "향수",
     "line": "boutique",
     "price": 620000,
     "tagline": "오렌지 블로섬 · 앰버 우디 · O 모노그램 캡",
     "tags": [
      "전용 포장",
      "100ml"
     ],
     "badge": "NEW",
     "rating": 4.8,
     "reviews": 136,
     "gallery": [
      "assets/products/lux19.webp",
      "assets/gallery/lux19_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux5",
     "photo": "assets/products/lux5.webp",
     "house": "bangolson",
     "brand": "노르드 사운드",
     "name": "노르드 사운드 빈티지 진공관 오디오 세트",
     "subcategory": "하이엔드 오디오",
     "line": "tech",
     "price": 12800000,
     "tagline": "진공관 앰프 · 월넛 스피커 · 스튜디오 사운드",
     "tags": [
      "발렛 배송",
      "한정 생산"
     ],
     "badge": "ICON",
     "rating": 4.9,
     "reviews": 73,
     "gallery": [
      "assets/products/lux5.webp",
      "assets/gallery/lux5_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux_food6",
     "photo": "assets/products/lux_food6.webp",
     "house": "sandomenico",
     "brand": "산도메니코",
     "name": "산도메니코 시칠리아 엑스트라 버진 올리브오일 500ml",
     "subcategory": "이탈리안 올리브오일",
     "line": "gourmet",
     "price": 89000,
     "tagline": "시칠리아 100% 콜드프레스 · 그린 올리브 · S 엠블럼",
     "tags": [
      "프리미엄 직수입",
      "500ml"
     ],
     "badge": "GOURMET",
     "rating": 4.9,
     "reviews": 214,
     "gallery": [
      "assets/products/lux_food6.webp",
      "assets/gallery/lux_food6_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux_food7",
     "photo": "assets/products/lux_food7.webp",
     "house": "sandomenico",
     "brand": "산도메니코",
     "name": "산도메니코 화이트 트러플 오일 기프트 세트",
     "subcategory": "화이트 트러플 오일",
     "line": "gourmet",
     "price": 168000,
     "tagline": "화이트 트러플 5% · 엑스트라 버진 올리브오일 250ml · 선물 상자",
     "tags": [
      "기프트박스",
      "한정 수입"
     ],
     "badge": "BEST",
     "rating": 4.9,
     "reviews": 168,
     "gallery": [
      "assets/products/lux_food7.webp",
      "assets/gallery/lux_food7_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux_food1",
     "photo": "assets/products/lux_food1.webp",
     "house": "miyazakiprime",
     "brand": "미야자키 프라임",
     "name": "A5 미야자키 와규 마블링 로스 세트 1.2kg",
     "subcategory": "A5 와규",
     "line": "gourmet",
     "price": 520000,
     "tagline": "A5 등급 · 미야자키 와규 1.2kg · M 셰프 시그니처",
     "tags": [
      "프리미엄 보냉배송",
      "당일 손질"
     ],
     "badge": "GOURMET",
     "rating": 4.9,
     "reviews": 388,
     "gallery": [
      "assets/products/lux_food1.webp",
      "assets/gallery/lux_food1_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux_food2",
     "photo": "assets/products/lux_food2.webp",
     "house": "tamraorchard",
     "brand": "탐라과원",
     "name": "제주 서귀포 프리미엄 애플망고 VIP 기프트 6과",
     "subcategory": "제주 애플망고",
     "line": "gourmet",
     "price": 280000,
     "tagline": "당도 18브릭스 · 6과 선물상자 · T 리본",
     "tags": [
      "프리미엄 보냉배송",
      "산지직송"
     ],
     "badge": "GOURMET",
     "rating": 4.8,
     "reviews": 522,
     "gallery": [
      "assets/products/lux_food2.webp",
      "assets/gallery/lux_food2_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux_food5",
     "photo": "assets/products/lux_food5.webp",
     "house": "tamraorchard",
     "brand": "탐라과원",
     "name": "탐라과원 제주 한라봉 & 감귤 VIP 바스켓",
     "subcategory": "제주 과일",
     "line": "gourmet",
     "price": 190000,
     "tagline": "제주 한라봉·노지 감귤 선별 · T 리본 바스켓",
     "tags": [
      "프리미엄 보냉배송",
      "선물 바스켓"
     ],
     "badge": "GOURMET",
     "rating": 4.8,
     "reviews": 301,
     "gallery": [
      "assets/products/lux_food5.webp",
      "assets/gallery/lux_food5_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux_food3",
     "photo": "assets/products/lux_food3.webp",
     "house": "laduel",
     "brand": "메종 슈크레",
     "name": "메종 슈크레 블랙 트러플 가나슈 케이크",
     "subcategory": "파티세리 케이크",
     "line": "gourmet",
     "price": 198000,
     "tagline": "프렌치 다크 초콜릿 · 블랙 트러플 5% · S 엠블럼",
     "tags": [
      "냉장 배송",
      "당일 제조"
     ],
     "badge": "BEST",
     "rating": 4.9,
     "reviews": 645,
     "gallery": [
      "assets/products/lux_food3.webp",
      "assets/gallery/lux_food3_life.webp"
     ],
     "colors": []
    },
    {
     "id": "lux_food4",
     "photo": "assets/products/lux_food4.webp",
     "house": "caspia",
     "brand": "카스피아",
     "name": "카스피아 임페리얼 오세트라 캐비어 & 블리니 기프트",
     "subcategory": "캐비어",
     "line": "gourmet",
     "price": 650000,
     "tagline": "0호 캐비어 30g · 블리니 12개 · C 엠블럼",
     "tags": [
      "프리미엄 보냉배송",
      "한정 수입"
     ],
     "badge": "ICON",
     "rating": 4.8,
     "reviews": 119,
     "gallery": [
      "assets/products/lux_food4.webp",
      "assets/gallery/lux_food4_life.webp"
     ],
     "colors": []
    }
   ]
  };

  const IS = {
    num, won, r100,
    PLATFORMS, PLATFORM_ORDER, PLATFORM_ALL_ORDER, PLATFORM_PROFILES, platformLogoSvg,
    SHIPPING_POLICIES, getShippingPolicy, shippingFor,
    MONTH_THEMES, EVENT_QUICK_MONTHS, currentMonthNumber, getMonthTheme, getPlatformCoupons,
    resolvePlatforms, buildOffers, isOverseasSpec,
    get BASE_PRODUCTS() { return BASE_PRODUCTS; },
    get ELEC_PRODUCTS() { return ELEC_PRODUCTS; },
    get ELEC_SPECS() { return ELEC_SPECS; },
    get AD_UNITS() { return AD_UNITS; },
    get AD_SPECS() { return AD_SPECS; },
    get BASE_SPECS() { return BASE_SPECS; },
    get CATALOG_META() { return CATALOG_META; },
    get LUXURY_HOUSES() { return LUXURY_HOUSES; },
    get LUXURY_HOUSE_ORDER() { return LUXURY_HOUSE_ORDER; },
    get GOURMET_BRAND_ORDER() { return GOURMET_BRAND_ORDER; },
    get TECH_BRAND_ORDER() { return TECH_BRAND_ORDER; },
    get LUXURY_BRAND_ORDER() { return LUXURY_BRAND_ORDER; },
    get LUXURY_ZONES() { return LUXURY_ZONES; },
    get LUXURY_PRODUCTS() { return LUXURY_PRODUCTS; },
    get LUXURY_SPECS() { return LUXURY_SPECS; },
    VIP_TIERS,
    CAREER_LADDER, CAREER_SALARY_TABLE, CAREER_POINTS_PER_LEVEL, CAREER_BASE_SALARY, CAREER_MAX_LEVEL,
    careerSalaryForLevel, careerRaiseForLevel, careerDailyWageForLevel, careerIsAssetTier,
    GEN_ITEMS, GEN_BRANDS_BY_CAT, DEFAULT_PHOTO, isRealPhoto, resolveProductPhoto, normalizePhotoPath, detailImgForPhoto,
    photoStem, knownDetailStems, hasDetailAsset, resolveDetailInfo, DETAIL_FALLBACK_BY_CAT,
    galleryFallbackFor,
    generateImaginaryProduct,
    ready, loadCatalog, applyCatalog,
    get catalogSource() { return _catalogSource; },
    get catalogSchema() { return _catalogSchema; }
  };
  window.IS = IS;
  loadCatalog();
})();
