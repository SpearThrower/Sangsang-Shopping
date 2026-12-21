/* ============================================================
   상상 쇼핑 — 모바일 웹앱(PWA) 프로토타입 로직
   모든 쇼핑몰·브랜드·가격·결제는 100% 가상 시뮬레이션입니다.
   ============================================================ */
(function () {
  'use strict';

  const IS = window.IS;
  const {
    PLATFORMS, PLATFORM_ORDER, num, won,
    platformLogoSvg, BASE_PRODUCTS, AD_UNITS, JOBS, generateImaginaryProduct,
    LUXURY_PRODUCTS, VIP_TIERS, resolveProductPhoto, isRealPhoto
  } = IS;
  const DELIVERY = window.DELIVERY;
  const CATALOG_META = IS.CATALOG_META || {
    weekLabel: '2026년 12월 4주차',
    updatedAt: '2026-12-21',
    note: '50종 실사 카탈로그 · 매주 10%(5종) 신상 교체'
  };

  const STORAGE_KEY = 'imaginary-shopping-v1';
  const CATEGORIES = ['전체', '테크', '패션', '식품', '리빙'];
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
    platformFilter: 'all',
    jobId: null,
    balance: 0,
    monthlyIncome: 0,
    spentThisMonth: 0,
    month: 1,
    generated: [],
    orders: [],
    wishlist: [],
    onboarded: false,
    destination: 'yangcheon',
    vipSpent: 0,
    boutiqueFilter: 'all',
    // ephemeral UI state
    detail: null,
    pay: null,
    vipPay: null,
    tracking: null,
    jobModal: null,
    adInfo: null,
    couponStates: {},
    popCouponIds: new Set(),
    finding: false,
    paying: false,
    newProductId: null,
    resetArmed: false
  };

  let app, mainEl, headerEl, navEl, overlayRoot, toastRoot;
  let lastStageSig = '';

  /* 배송 시뮬레이션 기본 시간(1x: 결제 후 30초에 전 구간 완주) */
  const DELIVERY_BASE_MS = 30000;

  function ensureDelivery(order) {
    if (!order.delivery || typeof order.delivery !== 'object') {
      order.delivery = { progress: 0, at: order.createdAt || Date.now(), speed: 1 };
    }
    const sp = Number(order.delivery.speed);
    if (![1, 5, 20].includes(sp)) order.delivery.speed = 1;
    if (typeof order.delivery.progress !== 'number') order.delivery.progress = 0;
    if (!order.delivery.at) order.delivery.at = order.createdAt || Date.now();
    return order.delivery;
  }
  function advanceDelivery(order, now = Date.now()) {
    const d = ensureDelivery(order);
    if (d.progress < 1) {
      const dur = DELIVERY_BASE_MS / d.speed;
      const dt = Math.max(0, now - d.at);
      d.progress = Math.min(1, d.progress + dt / dur);
    }
    d.at = now;
    return d.progress;
  }
  function deliveryProgress(order) { return advanceDelivery(order); }

  /* ---------- storage ---------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      state.jobId = saved.jobId ?? null;
      state.balance = Number(saved.balance) || 0;
      state.monthlyIncome = Number(saved.monthlyIncome) || 0;
      state.spentThisMonth = Number(saved.spentThisMonth) || 0;
      state.month = Number(saved.month) || 1;
      state.orders = Array.isArray(saved.orders) ? saved.orders : [];
      state.wishlist = Array.isArray(saved.wishlist) ? saved.wishlist : [];
      state.onboarded = !!saved.onboarded;
      state.destination = typeof saved.destination === 'string' ? saved.destination : 'yangcheon';
      state.vipSpent = Number(saved.vipSpent) || 0;
      let migrated = false;
      if (Array.isArray(saved.generated)) {
        /* 기존 저장 생성 상품(photo 없음 · data:image/svg…)도 GEN_ITEMS 매칭으로 실사 사진 경로에 자동 마이그레이션 */
        state.generated = saved.generated.map((g) => {
          const photo = resolveProductPhoto(g);
          if (!isRealPhoto(g.photo)) migrated = true;
          return {
            ...g,
            photo,
            offers: g.offers || IS.buildOffers(g.street, g.anchor ?? 0),
            img: photo,
            imgWide: photo
          };
        });
      }
      /* 기존 주문 스냅샷에 남아 있는 SVG data URI 썸네일도 실사 사진 경로로 마이그레이션 */
      state.orders = state.orders.map((o) => {
        if (isRealPhoto(o.img)) return o;
        migrated = true;
        const p = state.generated.find((x) => x.id === o.productId)
          || BASE_PRODUCTS.find((x) => x.id === o.productId)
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
        destination: state.destination,
        vipSpent: state.vipSpent,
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
  function allProducts() { return [...state.generated, ...BASE_PRODUCTS]; }
  function findProduct(id) {
    return state.generated.find((p) => p.id === id)
      || BASE_PRODUCTS.find((p) => p.id === id)
      || AD_UNITS.find((p) => p.id === id)
      || LUXURY_PRODUCTS.find((p) => p.id === id)
      || null;
  }
  function isAdProduct(id) { return AD_UNITS.some((p) => p.id === id); }
  function currentJob() { return JOBS.find((j) => j.id === state.jobId) || null; }
  function getOffer(product, pid) { return product.offers.find((o) => o.pid === pid) || null; }

  function getCState(productId, offer) {
    if (!state.couponStates[productId]) state.couponStates[productId] = {};
    if (!state.couponStates[productId][offer.pid]) {
      state.couponStates[productId][offer.pid] = { unlocked: [], checked: { seller: true } };
    }
    return state.couponStates[productId][offer.pid];
  }

  function calcOfferPricing(offer, cs) {
    const checked = (cs && cs.checked) || { seller: true };
    const unlocked = (cs && cs.unlocked) || [];
    let subtotal = offer.price;
    const lines = [];
    const applyCoupon = (coupon, kind) => {
      if (!coupon || subtotal <= 0) return;
      if (coupon.minPrice && offer.price < coupon.minPrice) return;
      let d = coupon.type === 'percent'
        ? Math.floor(subtotal * coupon.value / 100)
        : coupon.value;
      if (coupon.cap != null) d = Math.min(d, coupon.cap);
      d = Math.min(d, subtotal);
      d = Math.floor(d / 10) * 10;
      if (d <= 0) return;
      subtotal -= d;
      lines.push({ id: coupon.id, kind, label: coupon.label, amount: d });
    };
    if (offer.seller && checked.seller) applyCoupon(offer.seller, 'seller');
    for (const h of (offer.hidden || [])) {
      if (unlocked.includes(h.id) && checked[h.id]) applyCoupon(h, 'hidden');
    }
    if (offer.card && checked.card) applyCoupon(offer.card, 'card');
    const discounts = offer.price - subtotal;
    return {
      price: offer.price,
      shipping: offer.shipping,
      subtotal,
      lines,
      discounts,
      final: subtotal + offer.shipping
    };
  }

  function fullStackCState(offer) {
    const checked = { seller: true, card: true };
    const unlocked = [];
    for (const h of (offer.hidden || [])) {
      unlocked.push(h.id);
      checked[h.id] = true;
    }
    return { unlocked, checked };
  }

  function productDisplayBest(product) {
    let best = null;
    for (const offer of product.offers) {
      const pr = calcOfferPricing(offer, fullStackCState(offer));
      if (!best || pr.final < best.final) best = pr;
    }
    return best;
  }

  function cheapestBasePid(product) {
    let best = product.offers[0];
    for (const o of product.offers) if (o.price < best.price) best = o;
    return best.pid;
  }

  function computeOfferEntries(product) {
    const entries = product.offers.map((offer) => ({
      offer,
      pr: calcOfferPricing(offer, getCState(product.id, offer))
    }));
    let winner = entries[0];
    for (const e of entries) if (e.pr.final < winner.pr.final) winner = e;
    return { entries, winnerPid: winner.offer.pid };
  }

  function orderStage(order) {
    /* 배송 진행률(VIP 배속·다음 구간 반영) 기준: 1x에서는 결제 후 0/6/16/30초와 동일 */
    const p = advanceDelivery(order);
    if (p >= 1 - 1e-6) return 3;
    if (p >= 16 / 30) return 2;
    if (p >= 6 / 30) return 1;
    return 0;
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
  /* ---------- icons ---------- */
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
    orders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5L12 4l8 4.5v8L12 21l-8-4.5v-8z"/><path d="M4 8.5L12 13l8-4.5"/><path d="M12 13v8"/></svg>`
  };

  /* ---------- layer utilities ---------- */
  function initLayers() {
    overlayRoot.innerHTML = `
      <div id="detail-layer" class="layer detail-layer"></div>
      <div id="job-layer" class="layer job-layer"></div>
      <div id="pay-layer" class="layer pay-layer"></div>
      <div id="track-layer" class="layer track-layer"></div>
      <div id="ad-layer" class="layer ad-layer"></div>`;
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
     HEADER / NAV / MAIN
     ============================================================ */
  function renderHeader() {
    headerEl.innerHTML = `
      <button class="brand" data-action="go-shop" aria-label="상상 쇼핑 홈">
        <span class="brand-mark">${brandMarkSvg()}</span>
        <span class="brand-text">
          <span class="brand-title">상상 쇼핑</span>
          <span class="brand-sub">가상 멀티플랫폼</span>
        </span>
      </button>
      <button class="wallet-chip" data-action="go-wallet" data-testid="wallet-chip">
        <span class="wallet-chip-label">상상페이 잔액</span>
        <span class="wallet-chip-balance" data-testid="header-balance">${won(state.balance)}</span>
      </button>`;
  }

  function renderNav() {
    const items = [
      { tab: 'shop', label: '쇼핑', icon: NAV_ICONS.shop },
      { tab: 'wallet', label: '월급·지갑', icon: NAV_ICONS.wallet },
      { tab: 'orders', label: '주문내역', icon: NAV_ICONS.orders, badge: state.orders.length }
    ];
    navEl.innerHTML = items.map((it) => `
      <button class="nav-item ${state.tab === it.tab ? 'active' : ''}" data-action="switch-tab" data-tab="${it.tab}" data-testid="nav-${it.tab}">
        <span class="nav-icon">${it.icon}${it.badge ? `<em class="nav-badge">${it.badge}</em>` : ''}</span>
        <span class="nav-label">${it.label}</span>
      </button>`).join('');
  }

  function renderMain() {
    if (app) app.classList.toggle('boutique-mode', state.tab === 'shop' && state.platformFilter === 'dept');
    if (state.tab === 'shop') renderShop();
    else if (state.tab === 'wallet') renderWallet();
    else renderOrders();
  }

  function refreshMainKeepScroll() {
    const top = mainEl.scrollTop;
    renderMain();
    mainEl.scrollTop = top;
  }

  function switchTab(tab) {
    state.tab = tab;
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
    return `<div class="platform-strip" data-testid="platform-strip">
      <button class="platform-chip ${state.platformFilter === 'all' ? 'active' : ''}" data-action="select-platform" data-pid="all" data-testid="platform-chip-all">
        <span class="all-star">✦</span>전체
      </button>
      ${PLATFORM_ORDER.map((id) => {
        const p = PLATFORMS[id];
        return `<button class="platform-chip ${state.platformFilter === id ? 'active' : ''}" data-action="select-platform" data-pid="${id}" data-testid="platform-chip" style="--pc:${p.color};--pcs:${p.soft};--pcd:${p.dark}">
          ${platformLogoSvg(id, 18)}<span>${p.name}</span>
        </button>`;
      }).join('')}
      <button class="platform-chip dept-chip ${state.platformFilter === 'dept' ? 'active' : ''}" data-action="select-platform" data-pid="dept" data-testid="platform-chip-dept" style="--pc:#c8a253;--pcs:#1c1c1f;--pcd:#f3e4b3">
        ${platformLogoSvg('dept', 18)}<span>🏛️ 메종 상상</span>
      </button>
    </div>`;
  }

  function buildFeedItems(products) {
    const items = [];
    let adIdx = 0;
    let sinceAd = 0;
    products.forEach((p) => {
      items.push({ type: 'product', product: p });
      sinceAd++;
      const adEvery = adIdx === 0 ? 3 : 4; // 첫 광고는 3칸 뒤, 이후 4칸마다 (광고 유닛 4종까지만)
      if (sinceAd >= adEvery && adIdx < AD_UNITS.length) {
        items.push({ type: 'ad', product: AD_UNITS[adIdx % AD_UNITS.length] });
        adIdx++;
        sinceAd = 0;
      }
    });
    if (!items.some((it) => it.type === 'ad') && products.length > 0) {
      items.push({ type: 'ad', product: AD_UNITS[0] });
    }
    return items;
  }

  function productCardHtml(p) {
    const best = productDisplayBest(p);
    const rate = Math.max(0, Math.round((1 - best.final / p.msrp) * 100));
    const anchorP = PLATFORMS[p.offers[0].pid];
    const wished = state.wishlist.includes(p.id);
    const isNew = state.newProductId === p.id;
    return `<article class="product-card ${isNew ? 'is-new' : ''}" data-action="open-product" data-id="${p.id}" data-testid="product-card">
      <div class="card-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
        <span class="card-badge">${p.badge}</span>
        <button class="card-heart ${wished ? 'active' : ''}" data-action="card-wish" data-id="${p.id}" aria-label="찜하기">${wished ? '♥' : '♡'}</button>
        ${isNew ? '<span class="new-flag">✨ 방금 생성</span>' : ''}
      </div>
      <div class="card-body">
        <div class="card-brand"><i style="background:${anchorP.color}"></i>${p.brand}<span class="cat-mini">${p.category}</span></div>
        <h3 class="card-title">${p.name}</h3>
        <p class="card-tagline">${p.tagline}</p>
        <div class="card-price-row"><span class="rate">${rate}%</span><span class="price">${won(best.final)}~</span></div>
        <div class="card-subrow"><span class="msrp">정가 ${won(p.msrp)}</span><span class="compare-pill">${p.offers.length}개 몰 비교</span></div>
        <div class="card-meta"><span class="star">★ ${p.rating}</span><span>(${num(p.reviews)})</span></div>
      </div>
    </article>`;
  }

  function adCardHtml(p) {
    const best = productDisplayBest(p);
    const rate = Math.max(0, Math.round((1 - best.final / p.msrp) * 100));
    const sponsor = PLATFORMS[p.sponsor];
    return `<article class="product-card ad-card" data-action="open-product" data-id="${p.id}" data-testid="ad-card" data-ad="true">
      <div class="card-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
        <div class="ad-top">
          <span class="ad-badge" data-testid="ad-badge">AD</span>
          <button class="ad-info-btn" data-action="ad-info" data-id="${p.id}" data-testid="ad-info-btn" aria-label="광고 정보">ⓘ</button>
        </div>
        <span class="card-badge sponsor-badge">${sponsor.name} 광고</span>
      </div>
      <div class="card-body">
        <div class="card-brand"><i style="background:${sponsor.color}"></i>${p.brand}<span class="sponsored-note">Sponsored</span></div>
        <h3 class="card-title">${p.name}</h3>
        <p class="card-tagline">${p.tagline}</p>
        <div class="card-price-row"><span class="rate">${rate}%</span><span class="price">${won(best.final)}~</span></div>
        <div class="card-subrow"><span class="msrp">정가 ${won(p.msrp)}</span><span class="compare-pill">${sponsor.name} 광고</span></div>
        <div class="card-meta"><span class="star">★ ${p.rating}</span><span>(${num(p.reviews)})</span></div>
      </div>
    </article>`;
  }

  function renderShop() {
    if (state.platformFilter === 'dept') {
      if (app) app.classList.add('boutique-mode');
      renderBoutique();
      return;
    }
    if (app) app.classList.remove('boutique-mode');
    const job = currentJob();
    const net = state.monthlyIncome || (job ? job.payroll.net : 0);
    const ratio = net > 0 ? Math.round((state.spentThisMonth / net) * 100) : 0;
    let visible = allProducts().filter((p) => state.category === '전체' || p.category === state.category);
    if (state.platformFilter !== 'all') {
      visible = visible.filter((p) => p.offers.some((o) => o.pid === state.platformFilter));
    }
    const feedItems = buildFeedItems(visible);
    const activePlatform = state.platformFilter !== 'all' ? PLATFORMS[state.platformFilter] : null;
    const totalOffers = visible.reduce((s, p) => s + p.offers.length, 0);

    mainEl.innerHTML = `
      ${platformStripHtml()}
      <section class="feed-hero" data-testid="feed-hero">
        <div class="hero-top">
          <div class="hero-job">${job ? `${job.emoji} ${job.name}` : '🎓 직업 미선택'}<span>${job ? `세후 ${won(net)}` : ''}</span></div>
          <button class="hero-pay-btn" data-action="receive-salary" data-testid="hero-salary-btn">💸 월급 받기</button>
        </div>
        <div class="hero-metrics">
          <div>
            <span class="hm-label">상상페이 잔액</span>
            <strong class="hm-value" data-testid="hero-balance">${won(state.balance)}</strong>
          </div>
          <div class="hm-right">
            <span class="hm-label">이번 달 월급 소진</span>
            <strong class="hm-spent" data-testid="hero-ratio">${ratio}%</strong>
          </div>
        </div>
        <div class="hero-bar"><i style="width:${Math.min(100, ratio)}%"></i></div>
      </section>

      <button class="generate-btn" data-action="generate" data-testid="generate-btn">
        <span class="gen-icon">✨</span>
        <span class="gen-text">
          <strong>새 가상 브랜드·신상 생성</strong>
          <small>조합 규칙으로 브랜드·상품·몰별 가격·쿠폰 즉시 생성</small>
        </span>
        <span class="gen-arrow">→</span>
      </button>

      <div class="feed-toolbar">
        <div class="feed-title-row">
          <h2>${activePlatform ? `${activePlatform.name} 인기 상품` : '오늘의 가상 쇼핑 피드'}</h2>
          <span class="feed-count" data-testid="feed-count">${visible.length}개 상품 · ${totalOffers}개 몰 비교</span>
        </div>
        <div class="catalog-meta" data-testid="catalog-meta">
          <div class="catalog-meta-top">
            <span class="catalog-week"><i class="catalog-dot"></i>${CATALOG_META.weekLabel} 카탈로그</span>
            <span class="catalog-updated">${CATALOG_META.updatedAt} 업데이트</span>
          </div>
          <span class="catalog-note">${CATALOG_META.note}</span>
        </div>
        <div class="cat-chips">
          ${CATEGORIES.map((c) => `<button class="cat-chip ${state.category === c ? 'active' : ''}" data-action="select-category" data-cat="${c}" data-testid="cat-chip">${c}</button>`).join('')}
        </div>
      </div>

      <div class="product-grid" data-testid="product-grid">
        ${feedItems.map((it) => it.type === 'ad' ? adCardHtml(it.product) : productCardHtml(it.product)).join('')}
      </div>
      <p class="feed-footer-note">${visible.length}개 가상 브랜드 상품 · 5개 가상 몰 비교 · ${feedItems.filter((i) => i.type === 'ad').length}개 네이티브 광고(AD)<br>${CATALOG_META.note} · 모든 가격·할인·재고는 재미를 위한 가상 데이터입니다.</p>`;
  }

  /* ============================================================
     DETAIL SHEET
     ============================================================ */
  function openProduct(id, preselectPid) {
    if (!state.onboarded) {
      toast('먼저 직업을 골라 세후 월급을 받아 보세요!', 'info');
      return;
    }
    const product = findProduct(id);
    if (!product) return;
    const wantPid = preselectPid && getOffer(product, preselectPid) ? preselectPid : cheapestBasePid(product);
    const offer = getOffer(product, wantPid) || product.offers[0];
    state.detail = { productId: product.id, pid: offer.pid, isAd: isAdProduct(product.id) };
    state.finding = false;
    getCState(product.id, offer);
    state.popCouponIds = new Set();
    renderDetail();
  }

  function closeDetail() {
    state.detail = null;
    state.finding = false;
    hideLayer('detail-layer');
  }

  function renderDetail() {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    if (!product) return;
    const offer = getOffer(product, d.pid) || product.offers[0];
    const platform = PLATFORMS[offer.pid];
    const best = productDisplayBest(product);
    const bestRate = Math.max(0, Math.round((1 - best.final / product.msrp) * 100));
    const wished = state.wishlist.includes(product.id);

    const html = `
      <div class="sheet-backdrop" data-action="close-detail"></div>
      <section class="detail-sheet" data-testid="detail-sheet" data-product-id="${product.id}">
        <header class="detail-header">
          <button class="icon-btn" data-action="close-detail" aria-label="뒤로">←</button>
          <div class="detail-header-title">가격비교 · 쿠폰 조합</div>
          <button class="icon-btn ${wished ? 'wished' : ''}" data-action="detail-wish" id="detail-wish" aria-label="찜하기">${wished ? '♥' : '♡'}</button>
        </header>
        <div class="detail-scroll" id="detail-scroll">
          <div class="detail-hero">
            <img src="${product.imgWide || product.img}" alt="${product.name}">
            ${d.isAd ? `<div class="detail-hero-ad"><span class="ad-badge">AD</span><button class="ad-info-btn" data-action="ad-info" data-id="${product.id}">ⓘ</button></div>` : ''}
            <span class="detail-hero-tag" id="detail-hero-tag">최대 ${bestRate}% 쿠폰가 · ${product.offers.length}개 몰 비교</span>
          </div>
          <div class="detail-head">
            <div class="detail-brand" style="color:${platform.dark}"><i style="width:7px;height:7px;border-radius:50%;background:${platform.color};display:inline-block"></i>${product.brand} <span class="cat-pill">${product.category}</span>${d.isAd ? '<span class="sponsored-note">광고 상품</span>' : ''}</div>
            <h1 class="detail-title">${product.name}</h1>
            <p class="detail-tagline">${product.tagline}</p>
            <div class="detail-rating"><b>★ ${product.rating}</b> · 리뷰 ${num(product.reviews)}개 · ${product.offers.length}개 몰 실시간 비교</div>
            <div class="msrp-line"><span>정가 <s>${won(product.msrp)}</s></span><span class="msrp-save" id="msrp-save">최대 ${bestRate}% 할인 · ${won(Math.max(0, product.msrp - best.final))} 절약</span></div>
          </div>
          ${d.isAd ? `<div class="ad-disclosure"><span class="ad-badge">AD</span><span><b>${PLATFORMS[product.sponsor]?.name || '가상'} 광고 상품</b> · 상품 피드와 같은 카드 톤을 유지하되 좌상단 'AD' 배지와 정보 아이콘으로 광고임을 명시합니다. 가상의 광고이며 실제 판매·배송은 없습니다.</span></div>` : ''}
          <section class="compare-card">
            <div class="section-head"><h2>몰별 가격비교</h2><span class="live-dot">실시간 최저가</span></div>
            <div class="compare-table">
              <div class="compare-row compare-head"><span>몰</span><span>기본가</span><span>배송비</span><span>실질가</span></div>
              <div id="compare-body"></div>
            </div>
            <div class="compare-note">💡 <b>기본가 최저</b> 몰이 쿠폰·카드 조합 후 <b>최종 1위</b>에서 밀려날 수 있어요!</div>
          </section>
          <section class="mall-panel" id="mall-panel" data-testid="mall-panel">
            <div class="mall-head" id="mall-head"></div>
            <div id="coupon-find"></div>
            <div class="coupon-label"><span>쿠폰 · 카드 할인 조합</span><span>체크할수록 가격이 내려가요</span></div>
            <div class="coupon-list" id="coupon-list"></div>
          </section>
          <div class="detail-spacer"></div>
        </div>
        <div class="detail-bottom" id="detail-bottom"></div>
      </section>`;
    showLayer('detail-layer', html);
    updateDetailAll({ initial: true });
  }

  function compareRowsHtml(product, entries, winnerPid) {
    const baseMin = product.offers.reduce((a, b) => (b.price < a.price ? b : a));
    const sorted = [...entries].sort((a, b) =>
      (a.offer.price - b.offer.price) || (PLATFORM_ORDER.indexOf(a.offer.pid) - PLATFORM_ORDER.indexOf(b.offer.pid))
    );
    return sorted.map(({ offer, pr }) => {
      const p = PLATFORMS[offer.pid];
      const selected = offer.pid === state.detail.pid;
      const isWinner = offer.pid === winnerPid;
      const isBaseMin = offer.pid === baseMin.pid;
      return `<button class="compare-row offer-row ${selected ? 'selected' : ''} ${isWinner ? 'winner' : ''}"
          data-action="select-offer" data-pid="${offer.pid}" data-testid="offer-row"
          data-pid-test="${offer.pid}" data-winner="${isWinner}" data-base-min="${isBaseMin}" data-final="${pr.final}"
          style="--pc:${p.color};--pcs:${p.soft}">
        <span class="offer-mall">
          <span class="offer-mall-top">${platformLogoSvg(offer.pid, 20)}<strong>${p.name}</strong></span>
          <span class="offer-badges">
            ${isWinner ? '<em class="badge-crown" data-testid="winner-badge">👑 최종 1위</em>' : ''}
            ${isBaseMin ? '<em class="badge-base">기본가 최저</em>' : ''}
          </span>
        </span>
        <span class="offer-base">${num(offer.price)}</span>
        <span class="offer-ship">${offer.shipping ? num(offer.shipping) : '무료'}</span>
        <span class="offer-real">
          <strong>${num(pr.final)}<em>원</em></strong>
          ${pr.discounts > 0 ? `<small>-${num(pr.discounts)}원</small>` : ''}
        </span>
      </button>`;
    }).join('');
  }

  function mallHeadHtml(offer) {
    const p = PLATFORMS[offer.pid];
    return `<div class="mall-title">${platformLogoSvg(offer.pid, 30)}<div><strong>${p.name} <span style="font-size:10px;font-weight:700;color:${p.color}">${p.en}</span></strong><small>${p.tagline}</small></div></div>
      <div class="mall-price">기본가 ${won(offer.price)}<span>배송비 ${offer.shipping ? `+${won(offer.shipping)}` : '무료배송'}</span></div>`;
  }

  function findWrapHtml(product, offer) {
    const cs = getCState(product.id, offer);
    const hidden = offer.hidden || [];
    const remaining = hidden.filter((h) => !cs.unlocked.includes(h.id));
    const allFound = remaining.length === 0;
    const scanning = !!state.finding;
    const label = allFound
      ? `✓ 숨은 쿠폰 ${hidden.length}장 모두 찾음`
      : scanning
        ? `<span class="spinner"></span> 숨은 쿠폰을 뒤지는 중...`
        : `🔍 숨은 쿠폰 찾기 <span class="remain">${remaining.length}장 숨음</span>`;
    return `<button class="find-coupon-btn ${allFound ? 'done' : ''} ${scanning ? 'scanning' : ''}" data-action="find-coupon" data-testid="find-coupon-btn" ${allFound || scanning ? 'disabled' : ''}>${label}</button>`;
  }

  function couponItemHtml(c, kind, cs, pr, pop) {
    const checked = !!cs.checked[c.id];
    const line = pr.lines.find((l) => l.id === c.id);
    const saved = line ? `-${won(line.amount)}` : '-0원';
    const sub = kind === 'seller'
      ? '판매자 제공 · 언제든 적용 가능'
      : kind === 'card'
        ? `${c.issuer || '가상 카드'} 제휴 · 상상페이 결제 시 즉시할인`
        : '숨은 쿠폰 해금 완료 · 중복 적용 가능';
    return `<button class="coupon-item ${checked ? 'checked' : ''} ${pop ? 'pop' : ''}" data-action="toggle-coupon" data-cid="${c.id}" data-testid="coupon-item" data-coupon-id="${c.id}" data-kind="${kind}">
      <span class="checkbox">${checked ? '✓' : ''}</span>
      <span class="coupon-info">
        <span class="coupon-title">${c.label}<span class="coupon-tag tag-${kind}">${c.tag || kind}</span></span>
        <span class="coupon-sub">${sub}</span>
      </span>
      <span class="coupon-saving">${checked ? saved : '적용 안함'}</span>
    </button>`;
  }

  function couponListHtml(product, offer) {
    const cs = getCState(product.id, offer);
    const pr = calcOfferPricing(offer, cs);
    const popIds = state.popCouponIds || new Set();
    let html = '';
    if (offer.seller) html += couponItemHtml(offer.seller, 'seller', cs, pr, popIds.has(offer.seller.id));
    for (const h of (offer.hidden || [])) {
      if (cs.unlocked.includes(h.id)) {
        html += couponItemHtml(h, 'hidden', cs, pr, popIds.has(h.id));
      } else {
        html += `<div class="coupon-item locked" data-testid="locked-coupon"><span class="lock-ico">🔒</span><span>숨은 쿠폰 <span class="coupon-tag tag-hidden">???</span> — 위 버튼을 눌러 해금</span></div>`;
      }
    }
    if (offer.card) html += couponItemHtml(offer.card, 'card', cs, pr, popIds.has(offer.card.id));
    return html;
  }

  function bottomSummaryHtml(product, offer, pr, bump) {
    const savings = Math.max(0, product.msrp - pr.final);
    const rate = Math.max(0, Math.round((1 - pr.final / product.msrp) * 100));
    const extra = Math.max(0, offer.price + offer.shipping - pr.final);
    return `
      <div class="summary-top">
        <span class="summary-label">최종 결제금액</span>
        <span class="summary-save" data-testid="summary-save"><b>${rate}%</b> ${won(savings)} 절약</span>
      </div>
      <div class="summary-price-row">
        <div class="final-price ${bump ? 'bump' : ''}" id="final-price" data-testid="final-price" data-value="${pr.final}">${num(pr.final)}<span>원</span></div>
        <div class="summary-sub">정가 <s>${num(product.msrp)}원</s><br>몰가 ${num(offer.price)}원${offer.shipping ? ` + 배송 ${num(offer.shipping)}원` : ''}<br><b>쿠폰·카드 -${num(pr.discounts)}원</b></div>
      </div>
      <div class="saving-meter"><i style="width:${Math.min(100, rate)}%"></i></div>
      <div class="summary-tags">
        <span data-testid="extra-saving">기본가 대비 추가 ${won(extra)} 할인</span>
        <span data-testid="applied-count">혜택 ${pr.lines.length}개 적용</span>
      </div>
      <button class="pay-cta" data-action="open-pay" data-testid="checkout-btn">
        <span>상상페이로 결제하기</span><strong>${num(pr.final)}원</strong>
      </button>`;
  }

  function updateDetailAll(opts = {}) {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    if (!product) return;
    const offer = getOffer(product, d.pid) || product.offers[0];
    const compareEl = document.getElementById('compare-body');
    if (!compareEl) return;

    const oldFinalEl = document.getElementById('final-price');
    const oldFinal = oldFinalEl ? Number(oldFinalEl.dataset.value) : null;

    const { entries, winnerPid } = computeOfferEntries(product);
    compareEl.innerHTML = compareRowsHtml(product, entries, winnerPid);
    document.getElementById('mall-head').innerHTML = mallHeadHtml(offer);
    document.getElementById('coupon-find').innerHTML = findWrapHtml(product, offer);
    document.getElementById('coupon-list').innerHTML = couponListHtml(product, offer);

    const pr = calcOfferPricing(offer, getCState(product.id, offer));
    const bump = oldFinal !== null && oldFinal !== pr.final;
    document.getElementById('detail-bottom').innerHTML = bottomSummaryHtml(product, offer, pr, bump);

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

  function toggleCoupon(cid) {
    const d = state.detail;
    if (!d) return;
    const product = findProduct(d.productId);
    const offer = getOffer(product, d.pid);
    const cs = getCState(product.id, offer);
    if (cid !== 'seller' && cid !== 'card' && !cs.unlocked.includes(cid)) return;
    cs.checked[cid] = !cs.checked[cid];
    updateDetailAll({});
  }

  function findHiddenCoupons() {
    const d = state.detail;
    if (!d || state.finding) return;
    const product = findProduct(d.productId);
    const offer = getOffer(product, d.pid);
    const cs = getCState(product.id, offer);
    const remaining = (offer.hidden || []).filter((h) => !cs.unlocked.includes(h.id));
    if (!remaining.length) return;
    const prevWinnerPid = computeOfferEntries(product).winnerPid;
    const targetProductId = product.id;
    const targetPid = offer.pid;

    state.finding = true;
    updateDetailAll({});

    setTimeout(() => {
      remaining.forEach((h) => {
        if (!cs.unlocked.includes(h.id)) cs.unlocked.push(h.id);
        cs.checked[h.id] = true;
      });
      state.finding = false;
      const stillOpen = state.detail && state.detail.productId === targetProductId && state.detail.pid === targetPid;
      if (stillOpen) {
        state.popCouponIds = new Set(remaining.map((h) => h.id));
        updateDetailAll({ prevWinnerPid, notifyReversal: true, toastDelay: 750 });
        burstConfetti(22);
        toast(`🔍 숨은 쿠폰 ${remaining.length}장 발견! 바로 적용됐어요`, 'success');
      }
    }, 620);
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
            <h2>결제 완료!</h2>
            <div class="success-amount" data-testid="success-amount">${won(o.final)}</div>
            <div class="success-save" data-testid="success-save">🎉 정가 대비 ${won(o.savings)} 절약 · ${o.rate}% 할인</div>
            <div class="pay-metric" style="text-align:left">
              <div class="pay-metric-head"><span>이번 달 월급 소진</span><strong data-testid="spent-ratio">${o.spentRatio}%</strong></div>
              <div class="pay-meter"><i style="width:${Math.min(100, o.spentRatio)}%"></i></div>
              <small>이번 달 월급 ${won(o.monthlyIncome)} 중 ${won(o.spentAfter)} 사용 · 남은 잔액 ${won(state.balance)}</small>
            </div>
            <div class="success-receipt-mini">주문번호 ${o.id} · ${o.platformName} · 상상페이 머니</div>
            <div class="success-actions">
              <button class="primary-btn track-success-btn" data-action="pay-track" data-id="${o.id}" data-testid="pay-track-btn">🗺 실시간 배송 지도 보기</button>
              <button class="ghost-btn" data-action="pay-go-orders" data-testid="go-orders-btn">주문내역·영수증 보기</button>
              <button class="ghost-btn" data-action="close-all" data-testid="continue-shopping-btn">계속 쇼핑하기</button>
            </div>
          </div>
        </div>`;
    } else {
      const cs = getCState(product.id, offer);
      const pr = calcOfferPricing(offer, cs);
      const savings = Math.max(0, product.msrp - pr.final);
      const rate = Math.max(0, Math.round((1 - pr.final / product.msrp) * 100));
      const baseIncome = state.monthlyIncome || 0;
      const submitted = state.spentThisMonth + pr.final;
      const afterRatio = baseIncome > 0 ? Math.round((submitted / baseIncome) * 100) : 0;
      const insufficient = state.balance < pr.final;
      const shortfall = pr.final - state.balance;
      const afterBalance = state.balance - pr.final;
      const linesHtml = pr.lines.map((l) => `<div class="minus"><span>${l.label}</span><span>-${won(l.amount)}</span></div>`).join('');
      bodyHtml = `
        <div class="pay-body" id="pay-body">
          <div class="pay-amount-box">
            <div class="pay-merchant">${product.name} · ${PLATFORMS[offer.pid].name}</div>
            <div class="pay-amount" data-testid="pay-amount">${won(pr.final)}</div>
            <div class="pay-save-pill">정가 대비 ${won(savings)} 절약 · ${rate}% 할인</div>
          </div>
          <div class="pay-breakdown">
            <div><span>몰 기본가 (${PLATFORMS[offer.pid].name})</span><span>${won(offer.price)}</span></div>
            <div><span>배송비</span><span>${offer.shipping ? won(offer.shipping) : '0원 (무료배송)'}</span></div>
            ${linesHtml}
            <div class="total"><span>총 할인 (${pr.lines.length}개 혜택)</span><span>-${won(pr.discounts)}</span></div>
          </div>
          <div class="pay-method">
            <span class="pay-method-icon">💳</span>
            <div>
              <strong>상상페이 머니</strong>
              <small>잔액 ${won(state.balance)} → 결제 후 ${won(Math.max(0, afterBalance))}${insufficient ? ` (${won(shortfall)} 부족)` : ''}</small>
            </div>
            <span class="pay-method-check">✓</span>
          </div>
          <div class="pay-metric">
            <div class="pay-metric-head"><span>이번 달 월급 소진 (결제 후)</span><strong data-testid="pay-after-ratio">${afterRatio}%</strong></div>
            <div class="pay-meter"><i style="width:${Math.min(100, afterRatio)}%"></i></div>
            <small>이번 달 월급 ${won(baseIncome)} 중 ${won(submitted)} 사용 예정</small>
          </div>
          ${insufficient ? `<div class="pay-warning" data-testid="pay-insufficient">잔액이 ${won(shortfall)} 부족해요. 다음 달 월급을 받은 뒤 다시 결제해 주세요.</div>` : ''}
          <button class="pay-confirm-btn ${insufficient ? 'disabled' : ''}" data-action="${insufficient ? 'go-wallet-from-pay' : 'confirm-pay'}" data-testid="pay-confirm-btn">${insufficient ? '잔액 부족 · 월급 받으러 가기' : `${won(pr.final)} 결제하기`}</button>
        </div>`;
    }

    const html = `
      <div class="modal-backdrop sheet-backdrop" data-action="close-pay"></div>
      <section class="pay-sheet" data-testid="pay-sheet">
        <div class="sheet-handle"></div>
        <header class="pay-header">
          <div class="pay-brand"><span class="pay-brand-mark">S</span>상상페이</div>
          <button class="icon-btn" data-action="${pay.successOrder ? 'close-all' : 'close-pay'}" aria-label="닫기">✕</button>
        </header>
        ${bodyHtml}
      </section>`;
    showLayer('pay-layer', html);
  }

  function confirmPay() {
    if (!state.pay || state.pay.successOrder || state.paying) return;
    const product = findProduct(state.pay.productId);
    const offer = getOffer(product, state.pay.pid);
    const cs = getCState(product.id, offer);
    const pr = calcOfferPricing(offer, cs);
    if (state.balance < pr.final) {
      renderPay();
      return;
    }
    state.paying = true;
    const btn = document.querySelector('#pay-layer [data-action="confirm-pay"]');
    if (btn) {
      btn.classList.add('loading');
      btn.innerHTML = `<span class="btn-spinner"></span> 상상페이 결제 진행 중...`;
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
      isAd: !!product.isAd,
      platform: offer.pid,
      platformName: PLATFORMS[offer.pid].name,
      msrp: product.msrp,
      basePrice: offer.price,
      shipping: offer.shipping,
      discounts: pr.discounts,
      discountLines: pr.lines.map((l) => ({ ...l })),
      final: pr.final,
      savings: Math.max(0, product.msrp - pr.final),
      rate: Math.max(0, Math.round((1 - pr.final / product.msrp) * 100)),
      monthlyIncome: state.monthlyIncome,
      spentAfter: state.spentThisMonth,
      spentRatio: state.monthlyIncome > 0 ? Math.round((state.spentThisMonth / state.monthlyIncome) * 100) : 0,
      method: '상상페이 머니',
      delivery: { progress: 0, at: Date.now(), speed: 1 }
    };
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
    const job = currentJob();
    if (!job) {
      mainEl.innerHTML = `<section class="wallet-screen"><div class="empty-state"><div class="empty-emoji">💼</div><h3>직업을 먼저 선택해 주세요</h3><p>직업을 고르면 세후 월급 명세서가 만들어져요.</p><button class="primary-btn" data-action="open-jobs">직업 선택하기</button></div></section>`;
      return;
    }
    const p = job.payroll;
    const net = state.monthlyIncome || p.net;
    const ratio = net > 0 ? Math.min(999, Math.round((state.spentThisMonth / net) * 100)) : 0;

    mainEl.innerHTML = `
      <section class="wallet-screen" data-testid="wallet-screen">
        <div class="wallet-card" data-testid="wallet-card">
          <div class="wc-top"><span>상상페이 머니</span><span class="wc-month">${state.month}개월차</span></div>
          <div class="wc-balance" data-testid="wallet-balance">${won(state.balance)}</div>
          <div class="wc-row"><span>이번 달 월급 ${won(net)}</span><span>${ratio}% 소진</span></div>
          <div class="wc-bar"><i style="width:${Math.min(100, ratio)}%"></i></div>
          <div class="wc-spent">이번 달 사용 ${won(state.spentThisMonth)} · 월급 기준 ${won(net)}</div>
        </div>

        <div class="tab-title-row" style="margin-top:16px"><h2>내 직업과 월급</h2><span>가상 급여명세서</span></div>

        <div class="job-card" data-testid="job-card">
          <div class="job-head">
            <div class="job-emoji">${job.emoji}</div>
            <div class="job-head-text">
              <div class="job-name" data-testid="job-name">${job.name}<span class="mini-badge">${job.badge}</span></div>
              <div class="job-desc">${job.desc}</div>
            </div>
            <button class="small-btn" data-action="open-jobs" data-testid="change-job-btn">직업 바꾸기</button>
          </div>
          <div class="job-net-row"><span>세후 실수령액</span><strong data-testid="net-salary">${won(p.net)}</strong></div>
          <button class="salary-btn" data-action="receive-salary" data-testid="receive-salary-btn">💸 다음 달 월급 받기 · +${won(p.net)}</button>
        </div>

        <div class="payslip" data-testid="payslip">
          <div class="payslip-title">급여명세서 <span>가상 간이계산 · 2026년 요율</span></div>
          <div class="payslip-row"><span>기본급 (세전 월급)</span><strong data-testid="gross-salary">${won(p.gross)}</strong></div>
          ${p.taxFree
            ? `<div class="tax-free-note">🌿 비과세 용돈이라 4대보험·소득세 공제가 없어요. 세전 = 세후 ${won(p.gross)}</div>`
            : `<div class="payslip-divider"><span>공제 내역 (${p.items.length}항목)</span><span data-testid="total-deduction">-${won(p.totalDeduction)} · ${p.deductionRate}%</span></div>
               ${p.items.map((it) => `<div class="payslip-item" data-testid="deduction-item"><span class="pi-label">${it.label}<span>${it.rate}</span></span><span class="pi-amt">-${won(it.amount)}</span></div>`).join('')}`}
          <div class="payslip-total"><span>실수령액 (세후 월급)</span><strong>${won(p.net)}</strong></div>
        </div>
        <p class="wallet-tip">※ 위 세금·4대보험은 실제 요율을 참고한 가상 간이 계산이며, 실제 급여·세무와 다를 수 있습니다. '다음 달 월급 받기'를 누르면 월차가 넘어가고 이번 달 사용액이 초기화돼요.</p>
        <button class="reset-link ${state.resetArmed ? 'armed' : ''}" data-action="reset-all" data-testid="reset-btn">${state.resetArmed ? '한 번 더 누르면 모든 가상 데이터가 초기화돼요' : '가상 데이터 초기화'}</button>
      </section>`;
  }

  function startWithJob(jobId) {
    const job = JOBS.find((j) => j.id === jobId) || JOBS[0];
    state.jobId = job.id;
    state.onboarded = true;
    state.month = 1;
    state.balance = job.payroll.net;
    state.monthlyIncome = job.payroll.net;
    state.spentThisMonth = 0;
    persist();
  }

  function receiveSalary() {
    const job = currentJob();
    if (!job) {
      state.jobModal = { mode: 'onboarding', selectedId: 'newbie' };
      renderJobModal();
      return;
    }
    const net = job.payroll.net;
    const prev = state.month;
    state.month += 1;
    state.balance += net;
    state.monthlyIncome = net;
    state.spentThisMonth = 0;
    persist();
    renderHeader();
    renderNav();
    refreshMainKeepScroll();
    burstConfetti(18);
    toast(`💸 ${state.month}개월차 월급 ${won(net)} 입금! (${prev}개월차 → ${state.month}개월차)`, 'success');
  }

  function renderJobModal() {
    const jm = state.jobModal;
    if (!jm) {
      hideLayer('job-layer');
      return;
    }
    const onboarding = jm.mode === 'onboarding';
    const selJob = JOBS.find((j) => j.id === jm.selectedId) || JOBS[1];
    const html = `
      ${onboarding ? '' : '<div class="sheet-backdrop" data-action="close-jobs"></div>'}
      <section class="job-modal" data-testid="job-modal">
        <div class="sheet-handle"></div>
        <header class="modal-head">
          ${onboarding ? '<span class="onboard-pill">첫 방문 · 직업 선택</span>' : ''}
          <h2>${onboarding ? '직업을 골라 상상 월급 받기' : '직업 선택'}</h2>
          <p>직업별 <b>4대보험·근로소득세</b> 공제 내역과 <b>세후 실월급</b>을 명세서로 보여드려요.${onboarding ? ' 고른 직업의 세후 월급이 첫 달 상상페이에 바로 입금됩니다.' : ' 변경한 직업의 세후 월급은 다음 월급부터 적용돼요.'}</p>
        </header>
        <div class="job-options">
          ${JOBS.map((j) => {
            const selected = j.id === jm.selectedId;
            const p = j.payroll;
            return `<button class="job-option ${selected ? 'selected' : ''}" data-action="pick-job" data-job="${j.id}" data-testid="job-option" data-job-id="${j.id}">
              <span class="jo-emoji">${j.emoji}</span>
              <span class="jo-main">
                <strong>${j.name}<span class="mini-badge">${j.badge}</span></strong>
                <small>세전 ${won(j.preTax)} · 공제 ${p.taxFree ? '0원(비과세)' : won(p.totalDeduction)}</small>
              </span>
              <span class="jo-net"><strong>${won(p.net)}</strong><small>세후 월급</small></span>
              <span class="jo-radio">✓</span>
            </button>`;
          }).join('')}
        </div>
        <div class="job-modal-bottom">
          <button class="primary-btn" data-action="confirm-job" data-testid="confirm-job-btn">${onboarding ? `이 직업으로 시작하기 · ${won(selJob.payroll.net)} 받기` : `이 직업으로 변경하기 · ${selJob.name} 세후 ${won(selJob.payroll.net)}`}</button>
        </div>
      </section>`;
    showLayer('job-layer', html);
  }

  function confirmJob() {
    const jm = state.jobModal;
    if (!jm) return;
    const job = JOBS.find((j) => j.id === jm.selectedId);
    if (!job) return;
    if (jm.mode === 'onboarding') {
      startWithJob(job.id);
      state.jobModal = null;
      hideLayer('job-layer');
      renderApp();
      mainEl.scrollTop = 0;
      burstConfetti(28);
      toast(`🎉 ${job.name} 시작! 세후 월급 ${won(job.payroll.net)} 입금 완료`, 'success');
    } else {
      state.jobId = job.id;
      state.monthlyIncome = job.payroll.net;
      state.jobModal = null;
      persist();
      hideLayer('job-layer');
      renderApp();
      toast(`직업 변경 완료 · ${job.name} (다음 월급부터 세후 ${won(job.payroll.net)})`, 'info');
    }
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
    location.reload();
  }

  /* ============================================================
     ORDERS TAB
     ============================================================ */
  function orderCardHtml(order) {
    const stage = orderStage(order);
    const stageLabel = ORDER_STAGES[stage].label;
    const stagesHtml = ORDER_STAGES.map((s, i) => {
      const reached = i <= stage;
      const cls = `${reached ? 'reached' : ''} ${i === stage ? 'current' : ''}`;
      const line = i < ORDER_STAGES.length - 1 ? `<div class="stage-line ${i < stage ? 'reached' : ''}"></div>` : '';
      return `<div class="stage ${cls}" data-testid="order-stage" data-stage="${i}"><span>${s.icon}</span><small>${s.label}</small></div>${line}`;
    }).join('');
    const optionText = order.isLuxury
      ? `VIP ${order.vipTierBefore || 'CLASSIC'} 결제${order.vipPromoted ? ` → ${order.vipTierAfter} 승급` : ''}`
      : order.discountLines && order.discountLines.length
        ? order.discountLines.map((l) => l.label).join(' + ')
        : '기본가 구매';
    const discountRows = (order.discountLines || []).map((l) =>
      `<div class="receipt-row minus"><span>${l.label}</span><span>-${won(l.amount)}</span></div>`
    ).join('');
    return `<article class="order-card" data-testid="order-card" data-order-id="${order.id}">
      <div class="order-meta">
        <span>${fmtDate(order.createdAt)} · 주문번호 <b>${order.id}</b></span>
        <span class="order-status-badge stage-${stage}" data-testid="order-status">${stageLabel}</span>
      </div>
      <div class="order-product">
        <img src="${order.img}" alt="${order.name}">
        <div class="op-info">
          <div class="op-mall">${platformLogoSvg(order.platform, 16)}${order.platformName}${order.isAd ? ' · 광고 상품' : ''}${order.isLuxury ? ' · VIP 살롱' : ''}</div>
          <div class="op-name">${order.name}</div>
          <div class="op-opt">${optionText}</div>
        </div>
        <div class="op-price">${won(order.final)}<small>정가 대비 ${won(order.savings)} 절약</small></div>
      </div>
      <div class="order-stages">${stagesHtml}</div>
      <button class="track-open-btn ${order.platform === 'dept' ? 'is-boutique' : order.platform === 'alibana' ? 'is-overseas' : ''}" data-action="open-tracking" data-id="${order.id}" data-testid="track-btn">
        <span class="tob-icon">${order.platform === 'dept' ? '🏛️' : order.platform === 'alibana' ? '✈️' : '🚚'}</span>
        <span class="tob-text"><strong>${order.platform === 'dept' ? '화이트글러브 프리미엄 배송 지도' : order.platform === 'alibana' ? '해외 직배송 항공 추적 지도' : '실시간 배송 지도 추적'}</strong><small>OSRM 실도로 경로 · 1x/5x/20x 배속</small></span>
        <span class="tob-arrow">열기 →</span>
      </button>
      <div class="receipt" data-testid="receipt">
        <div class="receipt-title">영수증 상세 <span>정가 대비 ${won(order.savings)} 절약 · ${order.rate}% 할인</span></div>
        <div class="receipt-row"><span>정가 (소비자가)</span><span>${won(order.msrp)}</span></div>
        <div class="receipt-row"><span>${order.platformName} 기본가</span><span>${won(order.basePrice)}</span></div>
        <div class="receipt-row"><span>배송비</span><span>${order.shipping ? won(order.shipping) : '0원 (무료배송)'}</span></div>
        ${discountRows}
        <div class="receipt-row final"><span>최종 결제금액</span><span data-testid="receipt-final">${won(order.final)}</span></div>
        <div class="receipt-row paid"><span>결제수단</span><span>${order.method}</span></div>
        <div class="receipt-row"><span>결제 시 월급 소진율</span><span>${order.spentRatio}%</span></div>
        <div class="receipt-note">절약액 ${won(order.savings)} · 총 할인율 ${order.rate}% · 가상 결제 영수증</div>
      </div>
    </article>`;
  }

  function destSettingHtml() {
    return `<label class="dest-setting" data-testid="dest-setting">
      <span class="dest-setting-label">🏠 가상 배송 도착지</span>
      <select class="dest-select" data-action="change-dest" data-testid="dest-select" aria-label="가상 배송 도착지">
        ${DELIVERY.DESTINATIONS.map((d) => `<option value="${d.id}" ${state.destination === d.id ? 'selected' : ''}>${d.label}</option>`).join('')}
      </select>
    </label>`;
  }

  function renderOrders() {
    if (!state.orders.length) {
      mainEl.innerHTML = `
        <section class="orders-screen" data-testid="orders-screen">
          <div class="orders-head"><h2>주문내역</h2><span>0건</span></div>
          ${destSettingHtml()}
          <div class="empty-state">
            <div class="empty-emoji">🧾</div>
            <h3>아직 주문이 없어요</h3>
            <p>마음에 드는 상상을 골라 쿠폰을 조합하고<br>상상페이로 결제해 보세요.</p>
            <button class="primary-btn" data-action="go-shop">쇼핑하러 가기</button>
          </div>
        </section>`;
      return;
    }
    mainEl.innerHTML = `
      <section class="orders-screen" data-testid="orders-screen">
        <div class="orders-head"><h2>주문내역</h2><span>${state.orders.length}건 · 상상페이 가상 결제</span></div>
        ${destSettingHtml()}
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
     NEW IMAGINARY BRAND GENERATION
     ============================================================ */
  function handleGenerate() {
    const existing = allProducts().map((p) => p.brand);
    const product = generateImaginaryProduct(existing);
    state.generated.unshift(product);
    state.newProductId = product.id;
    state.tab = 'shop';
    state.category = '전체';
    state.platformFilter = 'all';
    persist();
    renderHeader();
    renderNav();
    renderShop();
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
  function renderBoutique() {
    const vip = vipTierInfo(state.vipSpent);
    const filter = state.boutiqueFilter || 'all';
    const items = LUXURY_PRODUCTS.filter((p) => filter === 'all' || p.line === filter);
    mainEl.innerHTML = `
      ${platformStripHtml()}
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
        <div class="boutique-filter-row">
          <div class="cat-chips lux-filter">
            ${[['all', '전체'], ['boutique', '부티크(명품)'], ['gourmet', '고메(식품관)']].map(([k, l]) => `<button class="cat-chip lux-chip ${filter === k ? 'active' : ''}" data-action="lux-filter" data-line="${k}" data-testid="lux-filter-chip">${l}</button>`).join('')}
          </div>
          <span class="lux-count" data-testid="lux-count">${items.length}개 아이템</span>
        </div>
        <div class="product-grid lux-grid" data-testid="lux-grid">
          ${items.map(luxuryCardHtml).join('')}
        </div>
        <p class="feed-footer-note lux-note">메종 상상 백화점은 가상의 럭셔리 백화점 시뮬레이션입니다.<br>모든 브랜드·가격·재고는 가상 데이터이며 쿠폰 대신 VIP 등급 우대가 적용됩니다.</p>
      </section>`;
    requestAnimationFrame(() => {
      const strip = mainEl.querySelector('.platform-strip');
      if (strip) strip.scrollLeft = strip.scrollWidth;
    });
  }

  function luxuryCardHtml(p) {
    const vip = vipTierInfo(state.vipSpent);
    const finalPrice = vipPrice(p.price, vip.cur.rate);
    return `<article class="product-card lux-card ${p.line}" data-action="open-luxury" data-id="${p.id}" data-testid="luxury-card" data-line="${p.line}">
      <div class="card-media">
        <img src="${p.img}" alt="${p.name}" loading="lazy">
        <span class="lux-line-badge">${p.line === 'gourmet' ? '고메 식품관' : '부티크'}</span>
        <span class="lux-ribbon">🎁</span>
      </div>
      <div class="card-body">
        <div class="card-brand lux-brand"><i></i>${p.brand}</div>
        <h3 class="card-title">${p.name}</h3>
        <p class="card-tagline">${p.tagline}</p>
        <div class="lux-price-row">
          ${vip.cur.rate > 0 ? `<span class="lux-orig">${won(p.price)}</span>` : ''}
          <span class="lux-price" data-testid="lux-price">${won(finalPrice)}</span>
        </div>
        <div class="lux-meta"><span>${vip.cur.rate > 0 ? `VIP ${vip.cur.name} ${vip.cur.rate}% 우대 적용가` : 'CLASSIC 기본가 · 등급 달성 시 우대'}</span><span class="lux-star">★ ${p.rating}</span></div>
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
          <div class="detail-header-title">메종 상상 백화점 · VIP 살롱</div>
          <button class="icon-btn ${wished ? 'wished' : ''}" data-action="detail-wish" aria-label="찜하기">${wished ? '♥' : '♡'}</button>
        </header>
        <div class="detail-scroll luxury-scroll" id="detail-scroll">
          <div class="luxury-hero">
            <img src="${p.imgWide || p.img}" alt="${p.name}">
            <span class="luxury-ribbon-badge">🎁 ${p.line === 'gourmet' ? '프리미엄 보냉 배송' : '전용 기프트 포장'}</span>
            <span class="luxury-line-tag">${p.line === 'gourmet' ? 'GOURMET 고메 식품관' : 'BOUTIQUE 부티크'}</span>
          </div>
          <div class="luxury-head">
            <div class="luxury-brand">${p.brand}</div>
            <h1 class="luxury-title">${p.name}</h1>
            <p class="luxury-tagline">${p.tagline}</p>
            <div class="luxury-rating">★ ${p.rating} · 리뷰 ${num(p.reviews)}개 · VIP 살롱 한정</div>
          </div>
          <section class="luxury-vip-card" data-testid="luxury-vip-card" data-tier="${vip.cur.id}" style="--tc:${vip.cur.color}">
            <div class="lvc-top"><span>MY VIP BENEFIT</span><span class="vip-tier-badge" data-testid="luxury-vip-tier">${vip.cur.name}</span></div>
            <div class="lvc-benefit-row"><span>${vip.cur.name} 등급 상시 우대</span><b>${vip.cur.rate}%</b></div>
            <div class="lvc-price-rows">
              <div><span>백화점 정가</span><span>${won(p.price)}</span></div>
              <div class="disc"><span>VIP ${vip.cur.name} ${vip.cur.rate}% 우대</span><span data-testid="luxury-vip-discount">${vipDisc > 0 ? '-' + won(vipDisc) : '-0원'}</span></div>
              <div class="total"><span>VIP 우대 적용가</span><strong data-testid="luxury-final-price" data-value="${finalPrice}">${won(finalPrice)}</strong></div>
            </div>
            <div class="lvc-gauge-row"><span>누적 실적 ${won(state.vipSpent)}</span><span>${vip.next ? `${vip.next.name}까지 <b data-testid="luxury-vip-remain">${won(vip.remain)}</b>` : '최고 등급 ROYAL BLACK'}</span></div>
            <div class="vip-gauge"><i data-testid="luxury-vip-gauge" style="width:${Math.round(vip.progress * 100)}%"></i></div>
            <p class="lvc-next-hint">${nextHint}</p>
            <div class="lvc-buy-hint" data-testid="luxury-vip-forecast">이 상품 결제 시 누적 실적 ${won(state.vipSpent + finalPrice)}${willPromote ? ` · 👑 ${after.cur.name} 승급 예정!` : vip.next ? ` · ${vip.next.name}까지 ${won(Math.max(0, vip.next.min - state.vipSpent - finalPrice))} 남음` : ' · ROYAL BLACK 유지'}</div>
          </section>
          <ul class="luxury-perks" data-testid="luxury-perks">${vip.cur.perks.map((x) => `<li>✦ ${x}</li>`).join('')}</ul>
          <div class="luxury-disclaimer">백화점 상품은 가격비교·숨은 쿠폰·선착순 쿠폰을 사용하지 않습니다. 누적 구매 실적에 따른 VIP 등급 우대와 전용 배송(발렛·화이트글러브)만 적용됩니다.</div>
          <div class="detail-spacer"></div>
        </div>
        <div class="luxury-bottom" id="luxury-bottom">
          <div class="luxury-bottom-price"><span>VIP 우대 적용가</span><strong>${won(finalPrice)}</strong></div>
          <button class="luxury-pay-btn" data-action="open-vip-pay" data-id="${p.id}" data-testid="vip-checkout-btn">상상페이 VIP 결제</button>
        </div>
      </section>`;
    showLayer('detail-layer', html);
  }

  function openVipPay() {
    const d = state.detail;
    if (!d || !d.luxury) return;
    const p = LUXURY_PRODUCTS.find((x) => x.id === d.productId);
    if (!p) return;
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
            <div class="success-save vip-save">${o.vipRate > 0 ? `VIP ${o.vipTierBefore} ${o.vipRate}% 우대 ${won(o.savings)} 적용` : 'CLASSIC 기본가 결제 · VIP 실적 적립'}</div>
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
      const insufficient = state.balance < finalPrice;
      const shortfall = finalPrice - state.balance;
      const afterBalance = state.balance - finalPrice;
      const after = vipTierInfo(state.vipSpent + finalPrice);
      const willPromote = after.index > vip.index;
      bodyHtml = `
        <div class="pay-body vip-body" id="vip-pay-body">
          <div class="pay-amount-box vip-amount-box">
            <div class="pay-merchant">${p.name} · 메종 상상 백화점</div>
            <div class="pay-amount" data-testid="vip-pay-amount">${won(finalPrice)}</div>
            <div class="pay-save-pill vip-pill">${vip.cur.name} 등급 · 상시 ${vip.cur.rate}% VIP 우대</div>
          </div>
          <div class="pay-breakdown vip-breakdown">
            <div><span>백화점 정가</span><span>${won(p.price)}</span></div>
            <div><span>VIP ${vip.cur.name} ${vip.cur.rate}% 우대</span><span>${vipDisc > 0 ? '-' + won(vipDisc) : '-0원'}</span></div>
            <div class="total"><span>VIP 우대 적용가</span><span>${won(finalPrice)}</span></div>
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
          <button class="pay-confirm-btn vip-confirm-btn ${insufficient ? 'disabled' : ''}" data-action="${insufficient ? 'vip-fund-from-pay' : 'confirm-vip-pay'}" data-testid="vip-pay-confirm-btn">${insufficient ? '잔액 부족 · 1,000만원 가상 충전하기' : `상상페이 VIP 결제 · ${won(finalPrice)}`}</button>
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
    if (state.balance < finalPrice) { renderVipPay(); return; }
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
    if (state.balance < finalPrice) { state.paying = false; renderVipPay(); return; }
    state.balance -= finalPrice;
    state.spentThisMonth += finalPrice;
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
      shipping: 0,
      discounts: vipDisc,
      discountLines: vipDisc > 0 ? [{ id: 'vip', kind: 'vip', label: `VIP ${vip.cur.name} ${vip.cur.rate}% 우대`, amount: vipDisc }] : [],
      final: finalPrice,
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
    if (type === 'overseas') return { label: '✈️ 해외 직배송', cls: 'overseas' };
    if (type === 'boutique') return { label: '🏛️ 화이트글러브 프리미엄', cls: 'boutique' };
    return { label: '🚚 국내 배송', cls: 'domestic' };
  }
  function trackModeIcon(mode) {
    return mode === 'plane' ? '✈️' : '🚚';
  }
  function trackLegLabel(route, loc) {
    const leg = loc.leg;
    const lastIdx = route.legs.length - 1;
    if (loc.legIndex === lastIdx && loc.t >= 1 - 1e-6) {
      return `🏠 도착 완료 · ${route.nodes[route.nodes.length - 1].name}`;
    }
    if (leg.mode === 'plane') return `✈️ ${leg.fromName} → ${leg.toName} 비행 중`;
    if (route.type === 'boutique') {
      if (loc.legIndex === 0) return `🏛️ ${leg.fromName} → ${leg.toName} 픽업 이동 중`;
      if (loc.legIndex === 1) return `🎁 ${leg.fromName} → ${leg.toName} 기프트 포장 이동 중`;
      return `🤵 ${leg.fromName} → ${leg.toName} 화이트글러브 전담 배송 중`;
    }
    return `🚚 ${leg.fromName} → ${leg.toName} 이동 중`;
  }
  function markerHtml(mode, icon, loc) {
    return `<div class="track-vmark ${mode === 'plane' ? 'mode-plane' : 'mode-truck'}" data-testid="delivery-marker" data-mode="${mode}" data-icon="${icon}" data-lat="${loc.pos[0].toFixed(5)}" data-lon="${loc.pos[1].toFixed(5)}" data-leg="${loc.legIndex}" data-progress="${loc.t.toFixed(3)}"><span class="vm-pulse"></span><span class="vm-emoji">${icon}</span></div>`;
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
    trackMap.fitBounds(L.latLngBounds(pts), { padding: [20, 20], maxZoom: 12 });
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
      el.innerHTML = '<div class="track-map-fallback">지도 라이브러리를 불러오지 못했어요.</div>';
      return;
    }
    if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; }
    trackMap = L.map(el, { zoomControl: false, attributionControl: true, scrollWheelZoom: false, minZoom: 2 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, subdomains: 'abc', attribution: '&copy; OpenStreetMap contributors'
    }).addTo(trackMap);
    const nodeLayers = route.nodes.map((n) => L.marker([n.lat, n.lng], {
      icon: L.divIcon({ className: 'track-node-wrap', html: `<div class="track-nmark role-${n.role}" data-testid="track-node-marker" data-node-id="${n.id}" title="${n.name}">${n.icon}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }),
      interactive: false, keyboard: false, zIndexOffset: 500
    }).addTo(trackMap));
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
    const p = advanceDelivery(order);
    const d = ensureDelivery(order);
    if (p >= 1 - 1e-6 && !d.done) { d.done = true; persist(); }
    const loc = DELIVERY.locate(route, p);
    const icon = trackModeIcon(loc.mode);

    if (trackMap && trackView && typeof L !== 'undefined') {
      if (!trackView.marker) {
        trackView.marker = L.marker(loc.pos, {
          icon: L.divIcon({ className: 'track-vmark-wrap', html: markerHtml(loc.mode, icon, loc), iconSize: [46, 46], iconAnchor: [23, 23] }),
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
    if (legLabelEl) legLabelEl.textContent = trackLegLabel(route, loc);
    const metaEl = document.getElementById('track-meta');
    if (metaEl) {
      const leg = loc.leg;
      metaEl.textContent = `${leg.fromName} 출발 · ${leg.toName} 방향 · 구간 ${loc.legIndex + 1}/${route.legs.length}${leg.mode === 'plane' ? ' · Great Circle 항로' : leg.source === 'osrm' ? ' · OSRM 실도로' : ' · 사전계산 도로'}`;
    }
    const pct = document.getElementById('track-progress-pct');
    if (pct) pct.textContent = `${Math.round(p * 100)}%`;
    const bar = document.getElementById('track-progress-bar');
    if (bar) bar.style.width = `${(p * 100).toFixed(1)}%`;
    const rem = document.getElementById('track-remaining');
    if (rem) rem.textContent = `${Math.max(0, route.totalKm - loc.kmTraveled).toFixed(1)}km`;
    const legPos = document.getElementById('track-leg-pos');
    if (legPos) legPos.textContent = `${loc.legIndex + 1}/${route.legs.length}`;
    const logEl = document.getElementById('track-log');
    if (logEl) {
      const done = p >= 1 - 1e-6;
      logEl.textContent = done
        ? `✓ ${route.nodes[route.nodes.length - 1].name} 도착 완료`
        : `${loc.mode === 'plane' ? '✈️ 항공 운송' : route.type === 'boutique' ? '🤵 화이트글러브' : '🚚 도로 배송'} · ${Math.round(loc.t * 100)}% 구간 통과`;
    }
    const items = document.querySelectorAll('#track-timeline [data-testid="track-timeline-item"]');
    items.forEach((item) => {
      const idx = Number(item.dataset.nodeIndex);
      const node = route.nodes[idx];
      let st = 'pending';
      if (p >= node.arriveProgress - 1e-6) st = 'reached';
      else if (idx === loc.legIndex + 1 && p < 1) st = 'current';
      if (item.dataset.state !== st) {
        item.dataset.state = st;
        item.classList.toggle('reached', st === 'reached');
        item.classList.toggle('current', st === 'current');
        const badge = item.querySelector('.tn-badge');
        if (badge) badge.textContent = st === 'reached' ? '완료 ✓' : st === 'current' ? '진행 중' : '대기';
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
          <button class="icon-btn" data-action="close-track" aria-label="뒤로">←</button>
          <div class="detail-header-title">실시간 배송 추적</div>
          <span class="track-type-pill">경로 계산 중</span>
        </header>
        <div class="track-loading" data-testid="track-loading">
          <div class="spinner"></div>
          <p>OSRM 실제 도로 경로를 불러오는 중…</p>
          <small>${order.name}</small>
        </div>
      </section>`;
    showLayer('track-layer', html);
  }
  function openTracking(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    stopTrackingLoop();
    if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; trackView = null; }
    state.tracking = { orderId, loading: true, route: null };
    renderTrackLoading(order);
    DELIVERY.buildRoute(order, state.destination).then((route) => {
      if (!state.tracking || state.tracking.orderId !== orderId) return;
      state.tracking.route = route;
      state.tracking.loading = false;
      renderTracking(order, route);
      startTrackingLoop(orderId);
    }).catch((err) => {
      if (!state.tracking || state.tracking.orderId !== orderId) return;
      closeTracking();
      toast('배송 경로를 불러오지 못했어요.', 'error');
      console.warn('delivery route failed', err);
    });
  }
  function renderTracking(order, route) {
    const meta = routeTypeMeta(route.type);
    const d = ensureDelivery(order);
    const loc = DELIVERY.locate(route, d.progress);
    const icon = trackModeIcon(loc.mode);
    const osrmCount = route.sources.filter((s) => s === 'osrm').length;
    const truckCount = route.sources.filter((s) => s !== 'great-circle').length;
    const html = `
      <div class="sheet-backdrop" data-action="close-track"></div>
      <section class="track-sheet track-${meta.cls}" data-testid="track-sheet" data-route-type="${route.type}" data-order-id="${order.id}" data-total-km="${route.totalKm.toFixed(1)}">
        <header class="detail-header track-header">
          <button class="icon-btn" data-action="close-track" aria-label="뒤로">←</button>
          <div class="detail-header-title">실시간 배송 추적</div>
          <span class="track-type-pill" data-testid="track-type">${meta.label}</span>
        </header>
        <div class="track-scroll" id="track-scroll">
          <div class="track-order-line"><span>${order.name}</span><b>${order.id}</b></div>
          <div class="track-map-wrap">
            <div id="track-map" class="track-map" data-testid="track-map"></div>
            <div class="track-map-legend">
              <span><i class="lg-line lg-passed"></i>지나온 경로</span>
              <span><i class="lg-line lg-ahead"></i>남은 경로</span>
              ${route.type === 'overseas' ? '<span><i class="lg-line lg-air"></i>항공 궤적</span>' : ''}
            </div>
            <div class="track-map-badge" data-testid="track-route-badge">${route.type === 'overseas' ? `✈️ ${route.cityLabel} → 인천(ICN) 항공 직배송` : route.type === 'boutique' ? '🏛️ 청담 부티크 → 화이트글러브 전용 배송' : `🚚 ${route.cityLabel} 출고 → ${route.destination.short}`}</div>
          </div>
          <section class="track-status-card" data-testid="track-status">
            <div class="track-status-top">
              <span class="track-mode-icon" id="track-mode-icon" data-testid="track-mode-icon" data-mode="${loc.mode}">${icon}</span>
              <div class="track-status-text">
                <strong id="track-leg-label" data-testid="track-leg-label">${trackLegLabel(route, loc)}</strong>
                <small id="track-meta" data-testid="track-meta"></small>
              </div>
            </div>
            <div class="track-progress"><i id="track-progress-bar" style="width:${(d.progress * 100).toFixed(1)}%"></i></div>
            <div class="track-stats">
              <span>진행률 <b id="track-progress-pct" data-testid="track-progress-pct">${Math.round(d.progress * 100)}%</b></span>
              <span>남은 거리 <b id="track-remaining" data-testid="track-remaining">${Math.max(0, route.totalKm - loc.kmTraveled).toFixed(1)}km</b></span>
              <span>구간 <b id="track-leg-pos" data-testid="track-leg-pos">${loc.legIndex + 1}/${route.legs.length}</b></span>
            </div>
            <div class="track-controls">
              <div class="speed-group" role="group" aria-label="배속 조절">
                ${[1, 5, 20].map((s) => `<button class="speed-btn ${d.speed === s ? 'active' : ''}" data-action="track-speed" data-speed="${s}" data-testid="track-speed-${s}">${s}x</button>`).join('')}
              </div>
              <button class="track-next-btn" data-action="track-next" data-testid="track-next-btn">다음 구간 →</button>
            </div>
            <div class="track-source-note" data-testid="track-source">경로 출처: OSRM 실도로 라우팅 ${osrmCount}/${truckCount}구간${truckCount - osrmCount > 0 ? ` · 사전계산 폴백 ${truckCount - osrmCount}구간` : ''} · 총 ${route.totalKm.toFixed(1)}km · 경유 ${route.nodes.length}곳</div>
          </section>
          <section class="track-timeline-card">
            <div class="track-timeline-head"><h3>배송 타임라인</h3><span id="track-log" class="track-log" data-testid="track-log"></span></div>
            <div class="track-timeline" id="track-timeline" data-testid="track-timeline">
              ${route.nodes.map((n, i) => `<div class="track-node-item" data-testid="track-timeline-item" data-node-id="${n.id}" data-node-index="${i}" data-arrive="${n.arriveProgress}">
                <span class="tn-icon">${n.icon}</span>
                <div class="tn-body"><strong>${n.name}</strong><small>${n.desc}</small></div>
                <span class="tn-badge">대기</span>
              </div>`).join('')}
            </div>
          </section>
          <p class="track-note">모든 경로·배송 상태는 가상 시뮬레이션입니다.${route.type === 'overseas' ? ' 국내 도착 후 실제 도로(OSRM)를 따라 배송됩니다.' : ''}</p>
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
    state.tracking = null;
    if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; }
    trackView = null;
    hideLayer('track-layer');
  }
  function trackSkipNext() {
    const tr = state.tracking;
    if (!tr || !tr.route) return;
    const order = state.orders.find((o) => o.id === tr.orderId);
    if (!order) return;
    const d = ensureDelivery(order);
    const p = advanceDelivery(order);
    if (p >= 1 - 1e-6) return;
    const nextNode = tr.route.nodes.find((n) => n.arriveProgress > p + 0.002);
    if (!nextNode || nextNode.arriveProgress >= 1 - 1e-6) d.progress = 1;
    else d.progress = Math.min(0.999, nextNode.arriveProgress + 0.0015);
    d.at = Date.now();
    persist();
    tickTracking();
  }
  function trackSetSpeed(speed) {
    const tr = state.tracking;
    if (!tr || !tr.route) return;
    const order = state.orders.find((o) => o.id === tr.orderId);
    if (!order) return;
    const d = ensureDelivery(order);
    advanceDelivery(order);
    d.speed = [1, 5, 20].includes(Number(speed)) ? Number(speed) : 1;
    d.at = Date.now();
    persist();
    document.querySelectorAll('.speed-btn').forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.speed) === d.speed));
    tickTracking();
  }
  function changeDestination(destId) {
    state.destination = destId;
    persist();
    if (state.tracking && state.tracking.orderId) {
      const oid = state.tracking.orderId;
      closeTracking();
      openTracking(oid);
    }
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
        <p><b>${p ? p.name : '광고 상품'}</b>은(는) 상상 쇼핑의 가상 네이티브 광고입니다. 일반 상품 카드와 같은 톤·레이아웃을 따르되, 좌상단에 <b>'AD' 배지와 정보 아이콘(ⓘ)</b>을 항상 표시합니다.</p>
        <ul>
          <li>표시광고법·AdMob 네이티브 광고 정책을 참고한 상업화 모델 시연용 카드입니다.</li>
          <li>광고주·브랜드·상품·가격은 모두 가상이며 실제 판매·배송은 없습니다.</li>
          <li>결제 시에도 일반 상품과 동일하게 '가상 시뮬레이션'으로 처리됩니다.</li>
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
        state.platformFilter = target.dataset.pid;
        renderShop();
        mainEl.scrollTop = 0;
        break;
      }
      case 'select-category': {
        state.category = target.dataset.cat;
        renderShop();
        mainEl.scrollTop = 0;
        break;
      }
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
        openProduct(target.dataset.id);
        break;
      case 'ad-info':
        openAdInfo(target.dataset.id);
        break;
      case 'close-ad-info':
        closeAdInfo();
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
      case 'find-coupon':
        findHiddenCoupons();
        break;
      case 'toggle-coupon':
        toggleCoupon(target.dataset.cid);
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
        state.finding = false;
        hideLayer('pay-layer');
        hideLayer('detail-layer');
        switchTab('orders');
        openTracking(oid);
        break;
      }
      case 'close-all': {
        state.detail = null;
        state.pay = null;
        state.vipPay = null;
        state.finding = false;
        hideLayer('pay-layer');
        hideLayer('detail-layer');
        renderHeader();
        renderNav();
        refreshMainKeepScroll();
        break;
      }
      case 'go-wallet-from-pay': {
        state.detail = null;
        state.pay = null;
        state.finding = false;
        hideLayer('pay-layer');
        hideLayer('detail-layer');
        switchTab('wallet');
        toast('💸 월급을 받은 뒤 다시 결제해 주세요', 'info');
        break;
      }
      case 'open-jobs':
        state.jobModal = { mode: 'change', selectedId: state.jobId || 'newbie' };
        renderJobModal();
        break;
      case 'close-jobs':
        if (state.jobModal && state.jobModal.mode === 'onboarding') break;
        state.jobModal = null;
        hideLayer('job-layer');
        break;
      case 'pick-job':
        if (!state.jobModal) break;
        state.jobModal.selectedId = target.dataset.job;
        renderJobModal();
        break;
      case 'confirm-job':
        confirmJob();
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
    initLayers();
    renderApp();

    if (!state.onboarded || !currentJob()) {
      state.jobModal = { mode: 'onboarding', selectedId: 'newbie' };
      renderJobModal();
    }

    app.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      handleAction(target.dataset.action, target, e);
    });

    app.addEventListener('change', (e) => {
      const t = e.target && e.target.closest ? e.target.closest('[data-action="change-dest"]') : null;
      if (t) changeDestination(t.value);
    });

    setInterval(tickOrders, 1000);

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
