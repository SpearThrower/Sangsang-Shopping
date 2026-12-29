/* ============================================================
   상상 쇼핑 — js/orders.js
   주문내역 카드 · 실시간 배송 추적 진입 · 주문 상태 틱
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   ORDERS TAB
   ============================================================ */
function orderCardHtml(order) {
  const stage = orderStage(order);
  /* v33: 직구포트 주문은 항상 해외직구 배송 — platform·routeType·overseas 중 하나라도 해외면 해외 배송으로 표시 */
  const isOverseas = order.platform === 'alibana' || order.routeType === 'overseas' || order.overseas === true;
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
      <button class="track-open-btn ${order.platform === 'dept' ? 'is-boutique' : isOverseas ? 'is-overseas' : ''}" data-action="open-tracking" data-id="${order.id}" data-testid="track-btn" aria-label="${t('orders.trackTitle', null, '실시간 배송 추적')}">
        <span class="tob-icon">${order.platform === 'dept' ? '🏛️' : isOverseas ? '✈️' : '🚚'}</span>
        <span class="tob-text"><strong data-testid="track-btn-title">${t('orders.trackTitle', null, '실시간 배송 추적')}</strong><small data-testid="track-btn-sub">${order.platform === 'dept' ? t('orders.trackKindBoutique', null, '🏛️ 화이트글러브 프리미엄') : isOverseas ? t('orders.trackKindOverseas', null, '✈️ 해외 직배송') : t('orders.trackKindDomestic', null, '🚚 국내 배송')} · ${t('orders.trackSub')}</small></span>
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

function ordersScreenHtml() {
  if (!state.orders.length) {
    return `
        <section class="orders-screen" data-testid="orders-screen">
          <div class="orders-head"><h2>${t('orders.title')}</h2><span data-testid="orders-count">${t('orders.countEmpty')}</span></div>
          ${orderAddressCardHtml()}
          <div class="empty-state">
            <div class="empty-emoji">🧾</div>
            <h3>${t('orders.emptyTitle')}</h3>
            <p>${t('orders.emptyDesc')}</p>
            <button class="primary-btn" data-action="go-shop">${t('orders.goShop')}</button>
          </div>
        </section>`;
  }
  return `
      <section class="orders-screen" data-testid="orders-screen">
        <div class="orders-head"><h2>${t('orders.title')}</h2><span data-testid="orders-count">${t('orders.count', { n: state.orders.length })}</span></div>
        ${orderAddressCardHtml()}
        ${state.orders.map(orderCardHtml).join('')}
      </section>`;
}

/* v39: 마이쇼핑 중간 섹션 — 주문내역 */
function ordersSectionHtml() {
  return `<section class="my-section my-orders-section" data-testid="my-section-orders" data-my-section="orders">
      ${ordersScreenHtml()}
    </section>`;
}

function tickOrders() {
  if (state.tab !== 'my' || !state.orders.length) return;
  if (state.detail || state.pay || state.vipPay || state.tracking || state.adInfo) return;
  const sig = state.orders.map((o) => orderStage(o)).join(',');
  if (sig !== lastStageSig) {
    lastStageSig = sig;
    refreshMainKeepScroll();
  }
}
