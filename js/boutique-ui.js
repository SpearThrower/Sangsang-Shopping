/* ============================================================
   상상 쇼핑 — js/boutique-ui.js
   메종 상상 백화점(브랜드관 10곳 · 럭셔리 상세)
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   메종 상상 백화점 (BOUTIQUE · GOURMET · VIP SALON)
   ============================================================ */
function luxBrandSectionHtml(zoneKey, houseOrder) {
  const z = LUXURY_ZONES[zoneKey];
  const subText = t('dept.zone.' + zoneKey + '.sub', null, z.sub);
  return `<section class="lux-houses lux-zone-${zoneKey}" data-testid="luxury-zone-${zoneKey}">
      <div class="section-head lux-houses-head"><h2>${z.title}</h2><span class="live-dot" data-testid="luxury-zone-sub-${zoneKey}">${subText}</span></div>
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
