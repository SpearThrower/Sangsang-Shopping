/* ============================================================
   상상 쇼핑 — js/pay.js
   단일 결제 · 백화점 VIP 결제
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   SANGSSANG PAY
   ============================================================ */
function openPay() {
  const d = state.detail;
  if (!d || state.finding) return;
  const product = findProduct(d.productId);
  const offer = getOffer(product, d.pid);
  if (!offer) return;
  /* v25: 배송지 미등록 시 결제창 대신 배송지 등록 모달 → 저장 후 결제창 재개 */
  if (!requireShippingAddress({ type: 'pay' })) return;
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
            <h2>${t('pay.done')}</h2>
            <div class="success-amount" data-testid="success-amount">${won(o.final)}</div>
            <div class="success-save" data-testid="success-save">${t('pay.saved', { amount: won(o.savings), rate: o.rate })}</div>
            <div class="pay-metric" style="text-align:left">
              <div class="pay-metric-head"><span>${t('pay.monthSpent')}</span><strong data-testid="spent-ratio">${o.spentRatio}%</strong></div>
              <div class="pay-meter"><i style="width:${Math.min(100, o.spentRatio)}%"></i></div>
              <small>${t('pay.monthLeft', { income: won(o.monthlyIncome), spent: won(o.spentAfter), balance: won(state.balance) })}</small>
            </div>
            <div class="success-receipt-mini">${t('pay.orderLine', { id: o.id, platform: platformName(o.platform) })}</div>
            <div class="success-actions">
              <button class="primary-btn track-success-btn" data-action="pay-track" data-id="${o.id}" data-testid="pay-track-btn">${t('pay.viewMap')}</button>
              <button class="ghost-btn" data-action="pay-go-orders" data-testid="go-orders-btn">${t('pay.viewOrders')}</button>
              <button class="ghost-btn" data-action="close-all" data-testid="continue-shopping-btn">${t('pay.continue')}</button>
            </div>
          </div>
        </div>`;
  } else {
    /* v23: 결제창도 offerQuote() 단일 공급원의 같은 값 */
    const q = offerQuote(product, offer);
    const pr = q.pr;
    const savings = Math.max(0, product.msrp - pr.subtotal);
    const rate = Math.max(0, Math.round((1 - pr.subtotal / product.msrp) * 100));
    const baseIncome = state.monthlyIncome || 0;
    const submitted = state.spentThisMonth + q.final;
    const afterRatio = baseIncome > 0 ? Math.round((submitted / baseIncome) * 100) : 0;
    const insufficient = state.balance < q.final;
    const shortfall = q.final - state.balance;
    const afterBalance = state.balance - q.final;
    const linesHtml = pr.lines.map((l) => `<div class="minus"><span>${l.label}</span><span>-${won(l.amount)}</span></div>`).join('');
    bodyHtml = `
        <div class="pay-body" id="pay-body" data-sale-price="${q.salePrice}" data-coupon-price="${q.couponPrice}" data-ship="${q.shipping}" data-final="${q.final}">
          <div class="pay-amount-box">
            <div class="pay-merchant">${product.name} · ${platformName(offer.pid)}</div>
            <div class="pay-amount" data-testid="pay-amount" data-value="${q.final}">${won(q.final)}</div>
            <div class="pay-save-pill">${t('pay.saved', { amount: won(savings), rate })}</div>
          </div>
          ${payAddressHtml()}
          <div class="pay-breakdown">
            ${colorOptionLabel(product) ? `<div data-testid="pay-option"><span>${t('pay.option')}</span><span>${colorOptionLabel(product)}</span></div>` : ''}
            <div><span>${t('pay.basePrice', { name: platformName(offer.pid) })}</span><span data-testid="pay-base-price" data-value="${q.salePrice}">${won(q.salePrice)}</span></div>
            <div><span>${t('pay.shipping')} <small>${t('pay.shipFreeOver', { amount: won(q.freeThreshold) })}</small></span><span data-testid="pay-shipping" data-value="${q.shipping}">${q.shipping ? won(q.shipping) : t('pay.freeZero')}</span></div>
            ${q.freeShipping ? '' : `<div class="pay-ship-guide" data-testid="pay-free-ship-guide">${t('pay.freeGuide', { rest: `<b>${won(q.remainingForFree)}</b>`, ship: won(q.shipping) })}</div>`}
            ${linesHtml}
            <div class="total"><span>${t('pay.totalDiscount', { n: pr.lines.length })}</span><span>-${won(q.discount)}</span></div>
          </div>
          <div class="pay-method">
            <span class="pay-method-icon">💳</span>
            <div>
              <strong>${t('pay.method')}</strong>
              <small>${t('pay.balanceAfter', { balance: won(state.balance), after: won(Math.max(0, afterBalance)) })}${insufficient ? t('pay.short', { amount: won(shortfall) }) : ''}</small>
            </div>
            <span class="pay-method-check">✓</span>
          </div>
          <div class="pay-metric">
            <div class="pay-metric-head"><span>${t('pay.afterRatio')}</span><strong data-testid="pay-after-ratio">${afterRatio}%</strong></div>
            <div class="pay-meter"><i style="width:${Math.min(100, afterRatio)}%"></i></div>
            <small>${t('pay.planned', { income: won(baseIncome), spent: won(submitted) })}</small>
          </div>
          ${insufficient ? `<div class="pay-warning" data-testid="pay-insufficient">${t('pay.insufficient', { amount: won(shortfall) })}</div>` : ''}
          <button class="pay-confirm-btn ${insufficient ? 'disabled' : ''}" data-action="${insufficient ? 'go-wallet-from-pay' : 'confirm-pay'}" data-testid="pay-confirm-btn">${insufficient ? t('pay.goWallet') : t('pay.payBtn', { amount: won(q.final) })}</button>
        </div>`;
  }

  const html = `
      <div class="modal-backdrop sheet-backdrop" data-action="close-pay"></div>
      <section class="pay-sheet" data-testid="pay-sheet">
        <div class="sheet-handle"></div>
        <header class="pay-header">
          <div class="pay-brand"><span class="pay-brand-mark">S</span>${t('pay.title')}</div>
          <button class="icon-btn" data-action="${pay.successOrder ? 'close-all' : 'close-pay'}" aria-label="${t('pay.close')}">✕</button>
        </header>
        ${bodyHtml}
      </section>`;
  showLayer('pay-layer', html);
}

function confirmPay() {
  if (!state.pay || state.pay.successOrder || state.paying) return;
  const product = findProduct(state.pay.productId);
  const offer = getOffer(product, state.pay.pid);
  const pr = offerQuote(product, offer).pr;
  if (state.balance < pr.final) {
    renderPay();
    return;
  }
  state.paying = true;
  const btn = document.querySelector('#pay-layer [data-action="confirm-pay"]');
  if (btn) {
    btn.classList.add('loading');
    btn.innerHTML = `<span class="btn-spinner"></span> ${t('pay.processing')}`;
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
    optionName: colorOptionLabel(product),
    isAd: !!product.isAd,
    platform: offer.pid,
    platformName: PLATFORMS[offer.pid].name,
    /* v33: 직구포트(alibana) 주문은 항상 해외직구 배송 경로(항공 + 통관) */
    routeType: offer.pid === 'alibana' ? 'overseas' : 'domestic',
    overseas: offer.pid === 'alibana',
    msrp: product.msrp,
    basePrice: offer.price,
    shipping: pr.shipping,
    freeShipping: pr.freeShipping,
    freeThreshold: pr.freeThreshold,
    discounts: pr.discounts,
    discountLines: pr.lines.map((l) => ({ ...l })),
    final: pr.final,
    savings: Math.max(0, product.msrp - pr.subtotal),
    rate: Math.max(0, Math.round((1 - pr.subtotal / product.msrp) * 100)),
    monthlyIncome: state.monthlyIncome,
    spentAfter: state.spentThisMonth,
    spentRatio: state.monthlyIncome > 0 ? Math.round((state.spentThisMonth / state.monthlyIncome) * 100) : 0,
    method: '상상페이 머니',
    delivery: { progress: 0, at: Date.now(), speed: 1 }
  };
  order.delivery = newDeliveryState(order);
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

function openVipPay() {
  const d = state.detail;
  if (!d || !d.luxury) return;
  const p = LUXURY_PRODUCTS.find((x) => x.id === d.productId);
  if (!p) return;
  if (!requireShippingAddress({ type: 'vipPay' })) return;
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
  const shipInfo = shippingFor('dept', p.price);
  const totalDue = finalPrice + shipInfo.shipping;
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
            <div class="success-save vip-save">${o.vipRate > 0 ? `VIP ${o.vipTierBefore} ${o.vipRate}% 우대 ${won(o.savings)} 적용` : 'CLASSIC 기본가 결제 · VIP 실적 적립'} · 배달비 ${o.shipping ? won(o.shipping) : '무료'}</div>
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
    const insufficient = state.balance < totalDue;
    const shortfall = totalDue - state.balance;
    const afterBalance = state.balance - totalDue;
    const after = vipTierInfo(state.vipSpent + finalPrice);
    const willPromote = after.index > vip.index;
    bodyHtml = `
        <div class="pay-body vip-body" id="vip-pay-body">
          <div class="pay-amount-box vip-amount-box">
            <div class="pay-merchant">${p.name} · 메종 상상 백화점</div>
            <div class="pay-amount" data-testid="vip-pay-amount">${won(totalDue)}</div>
            <div class="pay-save-pill vip-pill">${vip.cur.name} 등급 · 상시 ${vip.cur.rate}% VIP 우대</div>
          </div>
          ${payAddressHtml()}
          <div class="pay-breakdown vip-breakdown">
            <div><span>백화점 정가</span><span>${won(p.price)}</span></div>
            <div><span>VIP ${vip.cur.name} ${vip.cur.rate}% 우대</span><span>${vipDisc > 0 ? '-' + won(vipDisc) : '-0원'}</span></div>
            <div><span>배달비 <small>(40만원 이상 무료)</small></span><span data-testid="vip-pay-shipping">${shipInfo.free ? '0원 (무료배송)' : won(shipInfo.shipping)}</span></div>
            ${shipInfo.free ? '' : `<div class="pay-ship-guide" data-testid="vip-pay-free-ship-guide">🚚 <b>${won(shipInfo.remaining)}</b> 더 담으면 무료배송 (배달비 ${won(shipInfo.shipping)})</div>`}
            <div class="total"><span>총 결제금액 (배송비 포함)</span><span>${won(totalDue)}</span></div>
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
          <button class="pay-confirm-btn vip-confirm-btn ${insufficient ? 'disabled' : ''}" data-action="${insufficient ? 'vip-fund-from-pay' : 'confirm-vip-pay'}" data-testid="vip-pay-confirm-btn">${insufficient ? '잔액 부족 · 1,000만원 가상 충전하기' : `상상페이 VIP 결제 · ${won(totalDue)}`}</button>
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
  const totalDue = finalPrice + shippingFor('dept', p.price).shipping;
  if (state.balance < totalDue) { renderVipPay(); return; }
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
  const shipInfo = shippingFor('dept', p.price);
  const totalDue = finalPrice + shipInfo.shipping;
  if (state.balance < totalDue) { state.paying = false; renderVipPay(); return; }
  state.balance -= totalDue;
  state.spentThisMonth += totalDue;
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
    routeType: 'boutique',
    overseas: false,
    msrp: p.price,
    basePrice: p.price,
    shipping: shipInfo.shipping,
    freeShipping: shipInfo.free,
    freeThreshold: shipInfo.freeThreshold,
    house: p.house,
    houseName: p.houseName,
    houseEn: p.houseEn,
    houseZone: p.houseZone,
    subcategory: p.subcategory,
    discounts: vipDisc,
    discountLines: vipDisc > 0 ? [{ id: 'vip', kind: 'vip', label: `VIP ${vip.cur.name} ${vip.cur.rate}% 우대`, amount: vipDisc }] : [],
    final: totalDue,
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
  order.delivery = newDeliveryState(order);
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
