/* ============================================================
   상상 쇼핑 — js/detail-ui.js
   상품 상세(가격비교·몰 판매 페이지) · 스와이프 갤러리 · 쿠폰 수동 조합 UI · 찜
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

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
   v21: 상세 갤러리 · 색상 바리에이션 · 스토어 스타일 구매 정보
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

function overseasNoticeHtml() {
  /* v33: 직구포트(alibana) 해외직구 상품 안내 — 항공 직배송 + 인천공항 통관 */
  return `<section class="overseas-notice" data-testid="overseas-notice" data-kind="overseas">
      <div class="on-head"><span class="on-badge">✈️ ${t('overseas.badge')}</span><b>${t('overseas.title')}</b></div>
      <ul class="on-list">
        <li>${t('overseas.item1')}</li>
        <li>${t('overseas.item2')}</li>
        <li>${t('overseas.item3')}</li>
      </ul>
    </section>`;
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
          ${offer.pid === 'alibana' ? `<span data-testid="benefit-overseas">${t('overseas.benefit')}</span>` : ''}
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
      <div class="detail-ship-line" data-testid="detail-ship-line"><span>${offer.pid === 'alibana' ? '✈️' : '🚚'} ${shipLine}</span><span class="dsl-eta">${deliveryEtaFor(offer.pid)}</span></div>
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
          ${offer.pid === 'alibana' ? overseasNoticeHtml() : ''}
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
  /* v37: 쿠폰 1장은 개별 줄만, 2장 이상은 구분선 + '총 할인 합계' 소계 줄 */
  return `${couponSlotRowsHtml(product, offer, offer.price, { context: 'detail', pr })}${discountTotalRowHtml(pr.lines, pr.discounts, { className: 'coupon-discount-subtotal', testid: 'detail-discount-total' })}${comboFeedbackHtml(product, offer, pr)}`;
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
