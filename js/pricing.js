/* ============================================================
   상상 쇼핑 — js/pricing.js
   쿠폰 엔진 · offerQuote 단일 가격 계산 · VIP 등급/가격 · 쿠폰 발급 액션
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

function getOffer(product, pid) { return product.offers.find((o) => o.pid === pid) || null; }

/* ---------- 플랫폼 이벤트 쿠폰 발급/적용 (v11: 수동 조합 · 최대할인 한도 · 조건별 차단) ---------- */
function isCouponClaimed(cid) { return !!(state.claimedCoupons && state.claimedCoupons[cid]); }

function platformCouponsFor(pid) { return getPlatformCoupons(pid, state.eventMonth); }

const COUPON_SLOT_ORDER = ['base', 'stack', 'card'];

/* 보상형 광고 해금 쿠폰도 다른 정률 쿠폰처럼 maxDiscount·minOrder를 갖습니다. */
const SECRET_COUPON = {
  id: 'secret15', slot: 'stack', kind: 'secret', type: 'percent', value: 15,
  maxDiscount: 10000, minOrder: 30000,
  label: '🎬 비밀 15% 추가 쿠폰', tag: '비밀',
  desc: '광고 시청 보상 · 최소 30,000원 이상 · 최대 10,000원 할인'
};

/* v13: 몰 판매 페이지 전용 추가 쿠폰 — 그 몰·그 상품에만 적용되는 별도 'mall' 슬롯.
   3만원 이상 상품은 5%(최대 5,000원), 3만원 미만 상품은 1,000원 정액 쿠폰이며
   기존 기본(1) + 중복(1) + 카드(1) 조합 위에 1장 더 겹쳐 적용됩니다. */
function mallCouponFor(product, offer) {
  if (!product || !offer) return null;
  const p = PLATFORMS[offer.pid];
  if (!p || !p.coupon || offer.pid === 'dept') return null;
  const price = Number(offer.price) || 0;
  const id = `mall-${offer.pid}-${product.id}`;
  if (price >= 30000) {
    return {
      id, slot: 'mall', kind: 'mall', type: 'percent', value: 5, maxDiscount: 5000, minOrder: 0,
      pid: offer.pid, productId: product.id,
      label: `${p.name} 판매 페이지 전용 5% 추가 쿠폰`, shortLabel: '5% 할인',
      tag: '몰 전용', desc: `이 몰·이 상품 전용 · 최대 ${won(5000)} 할인 · 다른 쿠폰과 중복 적용`
    };
  }
  return {
    id, slot: 'mall', kind: 'mall', type: 'fixed', value: 1000, maxDiscount: null, minOrder: 0,
    pid: offer.pid, productId: product.id,
    label: `${p.name} 판매 페이지 전용 1,000원 추가 할인 쿠폰`, shortLabel: '1,000원 할인',
    tag: '몰 전용', desc: '이 몰·이 상품 전용 · 1,000원 정액 할인 · 다른 쿠폰과 중복 적용'
  };
}

function couponSlotOf(c) {
  if (c.slot) return c.slot;
  if (c.kind === 'card') return 'card';
  if (c.kind === 'stack' || c.kind === 'secret') return 'stack';
  return 'base';
}

function getCState(productId, offer) {
  if (!state.couponStates[productId]) state.couponStates[productId] = {};
  if (!state.couponStates[productId][offer.pid]) {
    state.couponStates[productId][offer.pid] = {};
  }
  return state.couponStates[productId][offer.pid];
}

/* 상품+플랫폼별 수동 선택 상태: { base: cid|null, stack: cid|null, card: cid|null } — 기본은 전부 미적용 */
function couponPickKey(productId, pid) { return `${pid}|${productId}`; }

function getCouponPick(productId, pid) {
  const key = couponPickKey(productId, pid);
  if (!state.couponPicks[key] || typeof state.couponPicks[key] !== 'object') {
    state.couponPicks[key] = { base: null, stack: null, card: null };
  }
  const pick = state.couponPicks[key];
  for (const slot of COUPON_SLOT_ORDER) if (!(slot in pick)) pick[slot] = null;
  if (!('mall' in pick)) pick.mall = null;
  return pick;
}

function allCouponsForOffer(product, offer) {
  const list = platformCouponsFor(offer.pid).map((c) => ({ ...c, slot: couponSlotOf(c) }));
  const cs = getCState(product.id, offer);
  if (cs && cs.secretUnlocked) list.push({ ...SECRET_COUPON });
  return list;
}

function isCouponOwned(c) {
  return c.kind === 'secret' ? true : isCouponClaimed(c.id);
}

/* 조건 판정: 미발급 · 브랜드 전용 · 카테고리 전용 · 최소 주문금액 미달이면 reason을 돌려줍니다. */
function couponEligibility(c, product, lineAmount) {
  if (!isCouponOwned(c)) return { ok: false, code: 'unclaimed', reason: '미발급' };
  if (c.brand && (!product || product.brand !== c.brand)) return { ok: false, code: 'brand', reason: `${c.brand} 전용` };
  if (c.category && (!product || product.category !== c.category)) return { ok: false, code: 'category', reason: `${c.category} 전용` };
  const minOrder = Number(c.minOrder) || 0;
  if (minOrder > 0 && lineAmount < minOrder) return { ok: false, code: 'min', reason: `최소 ${won(minOrder)} 이상` };
  return { ok: true, code: '', reason: '' };
}

/* 실제 할인 계산: 정률은 Math.min(Math.floor(price * rate / 100), maxDiscount) → 10원 단위 정리 */
function calcCouponAmount(c, lineAmount) {
  if (!c || lineAmount <= 0) return 0;
  let d;
  if (c.type === 'percent') {
    d = Math.floor(lineAmount * Number(c.value) / 100);
    if (c.maxDiscount != null) d = Math.min(d, Number(c.maxDiscount) || 0);
  } else {
    d = Number(c.value) || 0;
  }
  d = Math.min(d, lineAmount);
  return Math.max(0, Math.floor(d / 10) * 10);
}

function couponRuleText(c) {
  const parts = [];
  if (c.brand) parts.push(`${c.brand} 전용`);
  if (c.category) parts.push(`${c.category} 전용`);
  if (c.minOrder) parts.push(`최소 ${won(c.minOrder)} 이상`);
  if (c.type === 'percent' && c.maxDiscount != null) parts.push(`최대 ${won(c.maxDiscount)} 할인`);
  if (c.type === 'fixed') parts.push('정액 할인');
  return parts.join(' · ');
}

function couponListWithStatus(product, offer, lineAmount) {
  return allCouponsForOffer(product, offer).map((c) => {
    const slot = couponSlotOf(c);
    const status = couponEligibility(c, product, lineAmount);
    return { ...c, slot, ok: status.ok, code: status.code, reason: status.reason,
      amount: status.ok ? calcCouponAmount(c, lineAmount) : 0 };
  });
}

/* 발급(보유·해금)된 쿠폰만으로 슬롯별 최대 조합을 계산 — 각 슬롯에서 가장 큰 할인 1장 */
function maxCouponCombo(product, offer, lineAmount) {
  const list = couponListWithStatus(product, offer, lineAmount).filter((x) => x.ok && x.amount > 0);
  const picks = { base: null, stack: null, card: null };
  const labels = [];
  let amount = 0;
  for (const slot of COUPON_SLOT_ORDER) {
    const best = list.filter((x) => x.slot === slot).sort((a, b) => b.amount - a.amount)[0];
    if (best) { picks[slot] = best.id; amount += best.amount; labels.push(best.label); }
  }
  /* 몰 전용 추가 쿠폰은 발급(다운로드)된 경우에만 최대 조합에 포함됩니다. */
  const mallC = mallCouponFor(product, offer);
  if (mallC && isCouponClaimed(mallC.id)) {
    const mallAmt = calcCouponAmount(mallC, lineAmount);
    if (mallAmt > 0) { picks.mall = mallC.id; amount += mallAmt; labels.push(mallC.label); }
  }
  amount = Math.min(amount, lineAmount);
  return { amount, picks, labels };
}

function calcOfferPricing(offer, cs, product, qty = 1) {
  const count = Math.max(1, Number(qty) || 1);
  const lineAmount = offer.price * count;
  const coupons = allCouponsForOffer(product, offer);
  const pick = getCouponPick(product.id, offer.pid);
  const lines = [];
  const applied = { base: null, stack: null, card: null, mall: null };
  let discount = 0;
  for (const slot of COUPON_SLOT_ORDER) {
    const cid = pick[slot];
    if (!cid) continue;
    const c = coupons.find((x) => x.id === cid && couponSlotOf(x) === slot);
    if (!c) continue;
    if (!couponEligibility(c, product, lineAmount).ok) continue;
    const amt = calcCouponAmount(c, lineAmount);
    if (amt <= 0) continue;
    discount += amt;
    applied[slot] = { id: c.id, amount: amt, label: c.label, kind: c.kind, slot };
    lines.push({ id: c.id, slot, kind: c.kind, label: c.label, amount: amt });
  }
  /* v13: 몰 판매 페이지 전용 추가 쿠폰('mall' 슬롯) — 다운로드(발급) + 적용 상태면 기존 조합에 더해 할인 */
  const mallC = mallCouponFor(product, offer);
  if (mallC && pick.mall === mallC.id && isCouponClaimed(mallC.id)) {
    const mallAmt = calcCouponAmount(mallC, lineAmount);
    if (mallAmt > 0) {
      discount += mallAmt;
      applied.mall = { id: mallC.id, amount: mallAmt, label: mallC.label, kind: mallC.kind, slot: 'mall' };
      lines.push({ id: mallC.id, slot: 'mall', kind: mallC.kind, label: mallC.label, amount: mallAmt });
    }
  }
  discount = Math.min(discount, lineAmount);
  const subtotal = lineAmount - discount;
  /* 배달비·무료배송 기준은 상세·장바구니 모두 '쿠폰 할인 전 상품금액' 기준으로 일관 적용합니다. */
  const ship = shippingFor(offer.pid, lineAmount);
  const maxCombo = maxCouponCombo(product, offer, lineAmount);
  return {
    price: offer.price,
    lineAmount,
    qty: count,
    shipping: ship.shipping,
    freeShipping: ship.free,
    freeThreshold: ship.freeThreshold,
    remainingForFree: ship.remaining,
    policyFee: ship.fee,
    subtotal,
    lines,
    applied,
    discounts: discount,
    maxCombo,
    maxDiscountGap: Math.max(0, maxCombo.amount - discount),
    isMaxCombo: maxCombo.amount > 0 && discount >= maxCombo.amount,
    final: subtotal + ship.shipping
  };
}

/* v37: 할인 표시 단일 규칙 — 적용 쿠폰이 1장이면 개별 쿠폰 줄만 표시하고,
   2장 이상일 때만 구분선 + '총 할인 합계' 소계 줄을 표시합니다.
   (같은 금액이 개별 줄과 합계 줄에 두 번 표시되던 중복 표시 제거 · 장바구니·결제창·상세 공통) */
function shouldShowDiscountTotal(lines) {
  return Array.isArray(lines) && lines.length >= 2;
}

function discountTotalLabel() {
  return t('discount.totalLabel');
}

/* opts: { className, testid } — 각 화면의 기존 컨테이너 클래스/테스트 ID에 맞춰 재사용 */
function discountTotalRowHtml(lines, total, opts = {}) {
  if (!shouldShowDiscountTotal(lines)) return '';
  const cls = opts.className || 'discount-subtotal';
  const testid = opts.testid || 'discount-total';
  /* data-testid는 금액 <span>에 둠(기존 cart-discount-total 어서션 호환) · 줄 전체는 data-discount-row="total" */
  return `<div class="${cls}" data-discount-row="total" data-count="${lines.length}"><span>${discountTotalLabel()}</span><span data-testid="${testid}">-${won(total)}</span></div>`;
}

/* v37: 가격 수학 불변식 자동 검증 — 1원 오차도 허용하지 않습니다.
   · 상품 합계 − 실제 적용된 각 쿠폰 줄 합 === 할인 후 소계
   · 할인 후 소계 + 배송비 === 최종 결제금액
   · 줄 합계 === pricing.discounts, subtotal === couponPrice, 줄별 amount > 0, 할인 <= 상품 합계 */
function pricingMathErrors(product, offer, qty = 1) {
  const errors = [];
  if (!product || !offer) return ['missing product/offer'];
  let q, pr;
  try {
    q = offerQuote(product, offer, qty);
    pr = q.pr;
  } catch (err) {
    return [`throw: ${err && err.message ? err.message : err}`];
  }
  const lineSum = pr.lines.reduce((s, l) => s + Number(l.amount || 0), 0);
  const tag = `${product.id}/${offer.pid} x${qty}`;
  if (lineSum !== pr.discounts) errors.push(`${tag}: coupon lines sum ${lineSum} != discounts ${pr.discounts}`);
  if (q.lineSale - lineSum !== q.couponPrice) errors.push(`${tag}: lineSale ${q.lineSale} - lines ${lineSum} != couponPrice ${q.couponPrice}`);
  if (q.lineSale - pr.discounts !== pr.subtotal) errors.push(`${tag}: lineSale ${q.lineSale} - discounts ${pr.discounts} != subtotal ${pr.subtotal}`);
  if (pr.subtotal !== q.couponPrice) errors.push(`${tag}: subtotal ${pr.subtotal} != couponPrice ${q.couponPrice}`);
  if (pr.subtotal + pr.shipping !== pr.final) errors.push(`${tag}: subtotal ${pr.subtotal} + shipping ${pr.shipping} != final ${pr.final}`);
  if (q.couponPrice + q.shipping !== q.final) errors.push(`${tag}: couponPrice ${q.couponPrice} + shipping ${q.shipping} != final ${q.final}`);
  if (pr.shipping !== (pr.freeShipping ? 0 : pr.policyFee)) errors.push(`${tag}: shipping ${pr.shipping} != policy ${pr.freeShipping ? 0 : pr.policyFee}`);
  if (pr.discounts < 0 || pr.discounts > q.lineSale) errors.push(`${tag}: discounts ${pr.discounts} out of range (0..${q.lineSale})`);
  if (pr.subtotal < 0 || pr.final < 0) errors.push(`${tag}: negative subtotal/final`);
  if (pr.lines.length > 3 + 1) errors.push(`${tag}: too many coupon lines ${pr.lines.length}`);
  const seenSlots = new Set();
  for (const l of pr.lines) {
    if (!(Number(l.amount) > 0)) errors.push(`${tag}: non-positive line amount ${l.id}=${l.amount}`);
    if (seenSlots.has(l.slot)) errors.push(`${tag}: duplicate slot ${l.slot}`);
    seenSlots.add(l.slot);
  }
  return errors;
}

/* ============================================================
   v23: 가격 단일 진실 공급원(Single Source of Truth)
   (상품, 몰) 조합의 모든 공시 가격은 offerQuote() 하나로만 계산하고
   목록 카드 · 가격비교 몰별 행 · 몰 판매 페이지 · 하단 결제 바 · 장바구니 · 결제창이
   같은 필드를 그대로 표시합니다. (1원 단위 일치)
     · msrp        정가(원가)
     · salePrice   쿠폰 전 판매가(상품가)          ← 카드 판매가 · 비교 행 판매가 · 상세 판매가
     · rate        정가 대비 할인% (salePrice 기준) ← 카드 할인% · 상세 할인%
     · discount    현재 적용(선택)된 쿠폰 할인 합  ← 상세 쿠폰 요약 · 장바구니 · 결제창
     · couponPrice 쿠폰 적용가 = salePrice - discount (배송비 별도)
     · maxDiscount 발급 가능 쿠폰 최대 조합 할인액   ← 상세 최대할인가
     · maxPrice    최대할인가 = salePrice - maxDiscount (배송비 별도) ← 비교 행 · 상세 최대할인가
     · shipping    이 몰 배송비 (쿠폰 할인 전 상품금액 기준) ← 카드 · 비교 행 · 상세 · 결제창
     · final       최종 결제금액 = couponPrice + shipping (배송비 포함) ← 비교 행 최종 결제가 · 하단 결제 바 · 결제창
     · maxFinal    최대할인가 + shipping (배송비 포함 최대할인 최종가)
   ============================================================ */
function offerQuote(product, offer, qty = 1) {
  const count = Math.max(1, Number(qty) || 1);
  const pr = calcOfferPricing(offer, getCState(product.id, offer), product, count);
  const msrp = Number(product.msrp) || 0;
  const salePrice = Number(offer.price) || 0;
  const rate = msrp > 0 ? Math.max(0, Math.round((1 - salePrice / msrp) * 100)) : 0;
  const lineSale = salePrice * count;
  const discount = pr.discounts;
  const couponPrice = Math.max(0, lineSale - discount);
  const maxDiscount = potentialMaxDiscount(product, offer, count);
  const maxPrice = Math.max(0, lineSale - maxDiscount);
  const shipping = pr.shipping;
  return {
    productId: product.id, pid: offer.pid, qty: count,
    msrp, salePrice, rate,
    lineSale, discount, couponPrice,
    maxDiscount, maxPrice,
    shipping, freeShipping: pr.freeShipping, freeThreshold: pr.freeThreshold, remainingForFree: pr.remainingForFree,
    final: couponPrice + shipping,
    maxFinal: maxPrice + shipping,
    pr
  };
}

/* 판매가(쿠폰 전) 최저 → 동률이면 플랫폼 순서: 카드 대표 몰 · 가격비교 기본 선택 · 행 정렬에 공통 사용 */
function offerPriceOrder(a, b) {
  return (a.price - b.price)
    || (PLATFORM_ORDER.indexOf(a.pid) - PLATFORM_ORDER.indexOf(b.pid))
    || (a.pid < b.pid ? -1 : a.pid > b.pid ? 1 : 0);
}

function defaultOffer(product) {
  const list = (product && product.offers) || [];
  if (!list.length) return null;
  return list.slice().sort(offerPriceOrder)[0];
}

/* v23: 카드의 모든 가격 데이터 속성은 offerQuote()의 같은 필드에서 나옵니다(가격비교 행·몰 판매 페이지와 1원 단위 일치 검증용) */
function cardQuoteAttrs(card) {
  const q = card.q;
  return `data-price="${q.salePrice}" data-sale-price="${q.salePrice}" data-rate="${q.rate}" data-ship="${q.shipping}" data-free-ship="${q.freeShipping}" data-coupon-price="${q.couponPrice}" data-max-price="${q.maxPrice}" data-final="${q.final}"`;
}

function cheapestBasePid(product) {
  const o = defaultOffer(product);
  return o ? o.pid : product.offers[0].pid;
}

function computeOfferEntries(product) {
  const entries = product.offers.map((offer) => {
    const q = offerQuote(product, offer);
    return { offer, q, pr: q.pr };
  });
  /* 최종 1위(👑) = 배송비·적용 쿠폰 포함 최종 결제금액(final) 최저 · 동률이면 판매가 최저 → 플랫폼 순서 */
  let winner = entries[0];
  for (const e of entries) {
    if (e.q.final < winner.q.final - 1e-9) winner = e;
    else if (Math.abs(e.q.final - winner.q.final) < 1e-9 && offerPriceOrder(e.offer, winner.offer) < 0) winner = e;
  }
  return { entries, winnerPid: winner.offer.pid };
}

function orderStage(order) {
  /* v23: 결제완료(0) → 상품준비(1: 최초 거점 정차) → 배송중(2: 출발·이동) → 도착완료(3) */
  const p = advanceDelivery(order);
  const d = ensureDelivery(order);
  if (p >= 1 - 1e-6 || d.done) return 3;
  if (d.dwellIdx > 0 || d.dwellLeft <= 1e-6) return 2;
  if (d.dwellIdx === 0) {
    const first = Number(d.dwells && d.dwells[0]) || 0;
    return d.dwellLeft >= first - 0.5 ? 0 : 1;
  }
  return 1;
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

/* ============================================================
   플랫폼 이벤트 · 쿠폰 발급 · 월 선택
   ============================================================ */
function findCurrentCoupon(cid) {
  const pids = [...PLATFORM_ORDER, 'lightning'];
  for (const pid of pids) {
    const c = platformCouponsFor(pid).find((x) => x.id === cid);
    if (c) return { pid, coupon: c };
  }
  return null;
}

/* 쿠폰 발급 직후 현재 화면(이벤트 페이지 · 장바구니 · 상세 쿠폰 선택기)을 즉시 다시 계산·렌더링 */
function syncAfterCouponChange() {
  if (state.tab === 'cart' && !state.detail) {
    renderCartKeepOpen();
    renderNav();
  } else {
    refreshMainKeepScroll();
  }
  if (state.detail) updateDetailAll({});
}

function claimCoupon(cid) {
  const found = findCurrentCoupon(cid);
  if (!found || isCouponClaimed(cid)) return;
  state.claimedCoupons[cid] = true;
  persist();
  syncAfterCouponChange();
  burstConfetti(10);
  toast(`🎁 ${found.coupon.label} 발급 완료! 상품 상세·장바구니에서 직접 골라 적용하세요`, 'success');
}

function claimAllCoupons(pid) {
  const coupons = platformCouponsFor(pid);
  const fresh = coupons.filter((c) => !isCouponClaimed(c.id));
  if (!fresh.length) return;
  fresh.forEach((c) => { state.claimedCoupons[c.id] = true; });
  persist();
  syncAfterCouponChange();
  burstConfetti(20);
  toast(`🎁 ${PLATFORMS[pid].name} ${state.eventMonth}월 쿠폰 ${fresh.length}장 모두 발급! 상세·장바구니에서 조합해 보세요`, 'success');
}

function setEventMonth(month) {
  const m = Number(month);
  if (!(m >= 1 && m <= 12)) return;
  state.eventMonth = m;
  persist();
  renderMain();
  mainEl.scrollTop = 0;
  const th = getMonthTheme(m);
  toast(`${th.emoji} ${m}월 ${th.name}${th.bigSale ? ' · 🔥 빅세일 쿠폰 UP' : ''}`, 'info');
}

function openPlatformEvent(pid, fromCart = false) {
  if (!PLATFORMS[pid]) return;
  state.detail = null;
  state.finding = false;
  hideLayer('detail-layer');
  state.eventFromCart = !!fromCart;
  if (fromCart) {
    state.cartPlatform = pid;
    state.cartOpenCouponFor = null;
  }
  state.tab = 'shop';
  state.activePlatform = pid;
  state.platformTab = 'event';
  state.luxuryHouse = null;
  state.category = '전체';
  state.search = null;
  renderHeader();
  renderNav();
  renderMain();
  mainEl.scrollTop = 0;
}
