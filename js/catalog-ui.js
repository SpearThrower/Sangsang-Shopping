/* ============================================================
   상상 쇼핑 — js/catalog-ui.js
   메인 포털 피드 · 상품 카드/광고 카드 · 새 가상 상품 생성
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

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
