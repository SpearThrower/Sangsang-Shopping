/* ============================================================
   상상 쇼핑 — js/shell.js
   앱 셸 · 헤더/하단 내비 · 레이어/토스트/컨페티 · 테마(라이트/다크) · 언어 전환
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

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
    coupbang: ['🥐 새벽배송', '⚡ 아침특가', '🏆 실시간 랭킹', '🎁 이벤트'],
    nava: ['🌿 검색', '🏪 스토어', '⭐ 리뷰', '🎁 이벤트'],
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
    search = `<div class="nava-search mall-searchbar" data-testid="nava-search" data-search-pid="${pid}" role="search"><span class="ns-ico">🌿</span><input class="ns-input" type="text" value="${searchVal}" placeholder="${t('mall.searchPlaceholder.nava')}" aria-label="${t('mall.searchAria', { name: platformName(pid) })}"><button type="button" class="ns-btn" data-action="do-search" data-pid="${pid}" data-testid="mall-search-btn">${t('mall.searchBtn')}</button></div>`;
  } else if (pid === 'alibana') {
    search = `<div class="ali-searchbar mall-searchbar" data-testid="mall-search" data-search-pid="${pid}" role="search"><span>✈️</span><input type="text" value="${searchVal}" placeholder="${t('mall.searchPlaceholder.alibana')}" aria-label="${t('mall.searchAria', { name: platformName(pid) })}"><button type="button" class="ms-btn" data-action="do-search" data-pid="${pid}" data-testid="mall-search-btn">${t('mall.searchBtn')}</button></div>`;
  } else if (pid === 'lightning') {
    search = `<div class="tech-searchbar mall-searchbar" data-testid="mall-search" data-search-pid="${pid}" role="search"><span>⚡</span><input type="text" value="${searchVal}" placeholder="${t('mall.searchPlaceholder.lightning')}" aria-label="${t('mall.searchAria', { name: platformName(pid) })}"><button type="button" class="ms-btn" data-action="do-search" data-pid="${pid}" data-testid="mall-search-btn">${t('mall.searchBtn')}</button></div>`;
  } else if (pid === 'coupbang') {
    search = `<div class="dawn-searchbar mall-searchbar" data-testid="mall-search" data-search-pid="${pid}" role="search"><span>🥐</span><input type="text" value="${searchVal}" placeholder="${t('mall.searchPlaceholder.coupbang')}" aria-label="${t('mall.searchAria', { name: platformName(pid) })}"><button type="button" class="ms-btn" data-action="do-search" data-pid="${pid}" data-testid="mall-search-btn">${t('mall.searchBtn')}</button></div>`;
  }
  return `<nav class="mall-nav mall-nav-${pid}" data-testid="mall-nav" data-platform="${pid}" aria-label="${t('mall.navAria', { name: platformName(pid) })}">
      ${search}
      <div class="mall-nav-items">${items.map((x, i) => `<span class="mall-nav-item ${i === 0 ? 'active' : ''}">${x}</span>`).join('')}</div>
    </nav>`;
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

/* v36: 앱 메인 브랜드 로고를 v35 앱 아이콘(icons/icon.svg — 흰 배경 #FFFFFF + 딥 블루 #0B2A6B ㅅ 3개 삼각형)으로 통일.
   둥근 사각형 배지·테두리는 CSS(.brand-mark)가 맡고, SVG는 icon.svg와 같은 도형만 그립니다(그라데이션·그림자 0). */
function brandMarkSvg() {
  return `<svg width="32" height="32" viewBox="0 0 512 512" aria-hidden="true" focusable="false">
      <rect width="512" height="512" fill="#FFFFFF"/>
      <g fill="none" stroke="#0B2A6B" stroke-width="34" stroke-linecap="round" stroke-linejoin="round">
        <path d="M208 220 L256 127 L304 230"/>
        <path d="M114 372 L160 273 L206 382"/>
        <path d="M306 372 L352 273 L398 382"/>
      </g>
    </svg>`;
}

const NAV_ICONS = {
  shop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l-1 11a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`,
  wallet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.8" r="1.2" fill="currentColor" stroke="none"/><path d="M6.5 6V5a2 2 0 0 1 2-2h8"/></svg>`,
  orders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5L12 4l8 4.5v8L12 21l-8-4.5v-8z"/><path d="M4 8.5L12 13l8-4.5"/><path d="M12 13v8"/></svg>`,
  cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.1 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 8H6.3"/><circle cx="10" cy="19.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="17.5" cy="19.5" r="1.3" fill="currentColor" stroke="none"/></svg>`,
  dept: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 4l9 5.5"/><path d="M5 10v8M9.7 10v8M14.3 10v8M19 10v8"/><path d="M3 20h18"/></svg>`,
  /* v39: 마이쇼핑 — 사람(계정) 아이콘 */
  my: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>`,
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
      <div id="reset-layer" class="layer reset-layer"></div>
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
  /* v39: 하단 내비게이션 3탭 — 쇼핑 · 장바구니 · 마이쇼핑
     (메종 백화점은 메인 상단 바 버튼으로, 주문내역·월급·지갑·설정은 마이쇼핑 탭 안으로 통합) */
  const items = [
    { tab: 'shop', label: t('nav.shop'), icon: NAV_ICONS.shop, active: state.tab === 'shop' },
    { tab: 'cart', label: t('nav.cart').replace(/^🛒\s*/, ''), icon: NAV_ICONS.cart, navLabel: t('nav.cart'), badge: cartCount(), active: state.tab === 'cart' },
    { tab: 'my', label: t('nav.my'), icon: NAV_ICONS.my, active: state.tab === 'my' }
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
  else renderMy();
}

/* v39: 마이쇼핑 화면 — 계정정보(최상단) → 주문내역(중간) → 설정(아래 · 정보 및 약관은 설정 안) */
function renderMy() {
  mainEl.innerHTML = `<div class="my-screen" data-testid="my-screen">
      ${typeof myAccountSectionHtml === 'function' ? myAccountSectionHtml() : ''}
      ${typeof ordersSectionHtml === 'function' ? ordersSectionHtml() : ''}
      ${typeof settingsSectionHtml === 'function' ? settingsSectionHtml() : ''}
    </div>`;
}

function refreshMainKeepScroll() {
  const top = mainEl.scrollTop;
  renderMain();
  mainEl.scrollTop = top;
}

function switchTab(tab) {
  let focus = null;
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
  } else if (tab === 'wallet') {
    /* v39: 월급·지갑은 마이쇼핑 계정정보로 통합 — 계정정보 상세(커리어·지갑)를 펼쳐서 보여 줍니다 */
    state.tab = 'my';
    state.myAccountOpen = true;
    focus = 'account';
  } else if (tab === 'orders') {
    /* v39: 주문내역은 마이쇼핑 중간 섹션 — 해당 섹션으로 스크롤 */
    state.tab = 'my';
    focus = 'orders';
  } else if (tab === 'settings') {
    /* v39: 설정은 마이쇼핑 아래 섹션 — 해당 섹션으로 스크롤 */
    state.tab = 'my';
    focus = 'settings';
  } else {
    state.tab = tab === 'my' ? 'my' : tab;
  }
  if (state.tab === 'my') {
    /* v30: 마이쇼핑(지갑) 진입 시 빠진 날만큼 결근 감점 적용(이미 적용한 날은 다시 차감하지 않음) */
    const notice = applyCareerAbsence();
    if (notice) toast(t('career.absenceToast', { days: notice.missedDays, deducted: notice.deducted }, `⚠️ 결근 ${notice.missedDays}일 · 출석 점수 ${notice.deducted}점 감점 (연속 출근 초기화)`), 'info');
  }
  renderHeader();
  renderMain();
  renderNav();
  mainEl.scrollTop = 0;
  if (focus && focus !== 'account') {
    const el = mainEl.querySelector(`[data-my-section="${focus}"]`);
    if (el) {
      const delta = el.getBoundingClientRect().top - mainEl.getBoundingClientRect().top;
      mainEl.scrollTop = Math.max(0, mainEl.scrollTop + delta - 6);
    }
  }
}

function renderApp() {
  renderHeader();
  renderNav();
  renderMain();
}
