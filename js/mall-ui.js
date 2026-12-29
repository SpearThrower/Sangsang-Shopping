/* ============================================================
   상상 쇼핑 — js/mall-ui.js
   개별 쇼핑몰 페이지(새빵·풀마켓·타임픽·모노옷장·직구포트·번개전자) · 검색 · 이벤트 페이지
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* v27: 번개전자(삼성닷컴형) 목록 UI 상태 — 필터 패널 열림·가격대/상품유형 필터·카드 갤러리 슬라이드·가격 안내 펼침 */
const lcUI = { filterOpen: false, filter: { price: 'all', kind: 'all' }, slide: {}, notes: {} };

let lcSuppressClick = null;

/* ============================================================
   SHOP TAB
   ============================================================ */
function platformStripHtml() {
  const ap = state.activePlatform;
  /* v39: 메종 백화점은 하단 탭에서 빠져 메인 상단 바 우측의 고정 버튼으로 분리(골드 럭셔리 버튼, 스트립과 함께 상단 바에 고정) */
  return `<div class="platform-topbar" data-testid="main-top-bar">
      <div class="platform-strip" data-testid="platform-strip">
        <button class="platform-chip ${ap === 'all' ? 'active' : ''}" data-action="select-platform" data-pid="all" data-testid="platform-chip-all">
          <span class="all-star">✦</span>${t('platform.all')}
        </button>
        ${PLATFORM_ORDER.map((id) => {
          const p = PLATFORMS[id];
          return `<button class="platform-chip ${ap === id ? 'active' : ''}" data-action="select-platform" data-pid="${id}" data-testid="platform-chip" style="--pc:${p.color};--pcs:${p.soft};--pcd:${p.dark}">
            ${platformLogoSvg(id, 18)}<span>${platformName(id)}</span>
          </button>`;
        }).join('')}
        <button class="platform-chip lightning-chip ${ap === 'lightning' ? 'active' : ''}" data-action="select-platform" data-pid="lightning" data-testid="platform-chip-lightning" style="--pc:#2563eb;--pcs:#eff6ff;--pcd:#1d4ed8">
          ${platformLogoSvg('lightning', 18)}<span>${t('platform.lightningChip')}</span>
        </button>
      </div>
      <button type="button" class="platform-chip dept-chip top-dept-btn ${ap === 'dept' ? 'active' : ''}" data-action="select-platform" data-pid="dept" data-testid="top-tab-dept" aria-label="${t('topbar.deptAria')}">
        ${platformLogoSvg('dept', 18)}<span>${t('topbar.dept')}</span>
      </button>
    </div>`;
}

/* ---------- 플랫폼 전용 헤더 배너 · 내부 탭 · 월간 이벤트 페이지 ---------- */
function platformBannerHtml(pid) {
  const p = PLATFORMS[pid];
  const extras = {
    coupbang: ['🥐 내일 아침 빵배송', '🆓 전 상품 무료배송', '🔁 간편 반품'],
    nava: ['🌿 잎사귀 마켓', '🏷 스토어 특가', '⭐ 리뷰 실시간'],
    '12st': ['⏰ 오늘의 타임딜', '🔥 매시간 특가', '⚡ 한정 수량'],
    otsinsa: ['🖤 패션 셀렉트샵', '🧥 오늘의 룩', '👗 핏 추천'],
    alibana: ['✈️ 해외직구 전용관', '🛃 인천공항 통관', '💱 앰버 골드 특가'],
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
  return `<article class="product-card dawn-card" data-action="open-product" data-id="${p.id}" data-ctx-pid="coupbang" data-testid="product-card" data-rank="${ri.rank}" data-sales="${ri.salesCount}" data-reviews="${rt ? rt.count : 0}" ${cardQuoteAttrs(card)} data-layout="dawn-line">
      <div class="dawn-thumb">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="dawn-body">
        <div class="card-brand"><i style="background:${anchorP.color}"></i>${p.brand}</div>
        <h3 class="card-title">${p.name}</h3>
        <div class="card-price-stack">${cardOrigHtml(p.msrp, displayPrice)}<div class="dawn-price-row"><span class="rate">${rate}%</span><span class="price">${won(displayPrice)}</span><button type="button" class="dawn-add" data-action="add-cart" data-id="${p.id}" data-pid="coupbang" data-testid="card-add-cart-btn">${t('card.addNow')}</button></div></div>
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
        <div class="lookbook-brand"><b>OTSINSA</b><span class="lookbook-pbrand" style="--pb-color:${anchorP.color}">${p.brand}</span></div>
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
  /* v33: 직구포트는 해외직구 전용 몰 — 전 상품 해외 출고지 항공 직배송 + 인천공항 통관 안내 */
  const overseasStrip = pid === 'alibana'
    ? `<div class="overseas-strip" data-testid="overseas-strip" data-kind="overseas-specialty"><b>✈️ ${t('overseas.stripTitle')}</b><span>${t('overseas.stripDesc')}</span></div>`
    : '';
  return `<section class="platform-home platform-home-${pid}" data-testid="platform-home" data-layout="${layout.list}">
      ${platformBannerHtml(pid)}
      ${overseasStrip}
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
