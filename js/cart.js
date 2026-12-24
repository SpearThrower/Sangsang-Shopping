/* ============================================================
   상상 쇼핑 — js/cart.js
   플랫폼별 장바구니 · 장바구니 합산 결제
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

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
    /* v33: 직구포트(alibana) 장바구니 주문도 항상 해외직구 배송 경로(항공 + 통관) */
    routeType: pid === 'alibana' ? 'overseas' : 'domestic',
    overseas: pid === 'alibana',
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
