/* ============================================================
   상상 쇼핑 — js/sales.js
   몰별 실시간 가상 판매량 · 랭킹/정렬 · 타임딜 타이머
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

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
  return !!(state.detail || state.pay || state.vipPay || state.cartPay || state.tracking || state.adInfo || state.reviewLogOpen);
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
