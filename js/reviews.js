/* ============================================================
   상상 쇼핑 — js/reviews.js
   가상 리뷰·별점 · 일일 리뷰 기록 · 리뷰 작성/로그 모달
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ---------- 몰별 가상 리뷰 & 별점 (백화점 dept 제외) ---------- */
const REVIEW_AUTHORS = ['김*연', '이**', '박*진', '최*호', '윤*서', 'w**n_92', 'j**n.k', 'm**o_life', '쇼핑**', 'u***8', '한*림', '오*비', '정*우', '강*민', 's***y_shop', '리뷰왕**', 'b**n_11', 'k**i_home'];

const REVIEW_TEMPLATES = {
  '테크': [
    '{mall}에서 빠르게 받았어요. {feat} 기능이 기대 이상이고 {brand} 믿고 산 보람 있어요.',
    '가격 대비 만족도 최고입니다. 특히 {feat2} 쪽이 실사용에서 확실히 체감돼요.',
    '포장 꼼꼼하게 왔고 작동도 문제없어요. {feat} 설명 그대로입니다.',
    '디자인이 깔끔해서 책상 위에 두기 좋아요. 배송이 하루 늦은 것만 빼면 만족!',
    '재구매했어요. 이전에 쓴 다른 브랜드보다 {feat} 성능이 안정적입니다.',
    '선물용으로 샀는데 받는 분이 아주 좋아하셨어요. 초기 설정도 어렵지 않았습니다.',
    '가성비 따지다가 골랐는데 {feat2} 덕분에 쓸수록 만족스러워요.',
    '무게나 마감이 사진과 거의 같아요. 단점은 설명서가 조금 불친절한 정도?'
  ],
  '패션': [
    '핏이 정말 예쁘고 재질도 기대 이상이에요. {feat} 설명 그대로입니다.',
    '평소 입는 사이즈로 주문했는데 딱 맞아요. {brand} 옷은 역시 실패가 없네요.',
    '세탁 한 번 했는데 보풀 없이 깔끔해요. 오래 입을 수 있을 것 같습니다.',
    '색감이 화면이랑 비슷하고 촉감도 부드러워요. 데일리로 입기 좋아요.',
    '{mall} 배송이 빨라서 주말에 바로 입었어요. {feat2} 포인트도 마음에 듭니다.',
    '마감이 꼼꼼하고 선이 예뻐서 사진보다 실물이 낫다는 말이 맞네요.',
    '가격대가 있지만 그만큼 퀄리티가 좋습니다. 코디하기도 쉬워요.',
    '배송 포장도 깔끔했어요. 한 가지 아쉬운 건 배송이 하루 늦었다는 점뿐입니다.'
  ],
  '식품': [
    '맛있어요. {feat}라서 그런지 부담 없이 잘 먹고 있습니다.',
    '포장도 꼼꼼하고 유통기한도 넉넉해요. 재구매 의사 있어요.',
    '가족들이 다 좋아해서 금방 먹었습니다. 양도 많고 가성비 좋아요.',
    '아침 대용으로 먹기 딱 좋아요. {feat2} 덕분에 씹는 맛도 살아 있습니다.',
    '{mall}에서 사면 배송이 빨라서 편해요. 맛도 깔끔하고 달지 않습니다.',
    '한 번 먹어보고 반해서 두 번째 주문했어요. 포장도 개별 포장이라 위생적이에요.',
    '가격이 부담 없어서 자주 살 것 같아요. 다만 양이 조금 아쉽다는 분도 있을 듯.',
    '선물 세트로도 좋고 집에서 먹기에도 좋습니다. 아이도 잘 먹어요.'
  ],
  '리빙': [
    '조립은 조금 걸렸지만 완성하고 나니 만족스러워요. {feat} 좋습니다.',
    '방 크기에 딱 맞고 디자인도 깔끔해요. {brand} 제품은 마감이 좋네요.',
    '배송 받자마자 써봤는데 사진과 똑같아요. {feat2} 기능이 특히 편해요.',
    '집 분위기가 한층 깔끔해졌어요. 가격 생각하면 꽤 괜찮은 선택이었습니다.',
    '포장이 꼼꼼했고 파손 없이 잘 왔어요. 설명서도 따라 하기 쉽게 되어 있어요.',
    '쓸수록 만족스러워요. 무게감도 적당하고 마감도 튼튼합니다.',
    '가성비 좋은 제품 찾다가 샀는데 기대 이상이에요. 재구매나 선물도 고려 중입니다.',
    '배송은 하루 늦었지만 제품 상태는 아주 좋았어요. 크기 미리 재보고 사길 추천!'
  ],
  '가전': [
    '설치 기사님도 친절하셨고 작동음도 조용해요. {feat} 실사용 만족합니다.',
    '전기세 부담 적고 성능은 기대 이상이에요. {perf} 스펙 그대로입니다.',
    '배송부터 설치까지 빠르게 끝났습니다. {feat2} 기능이 특히 좋아요.',
    '며칠 써보니 확실히 편합니다. {brand} 제품은 AS도 믿음이 가네요.',
    '사이즈가 커서 걱정했는데 오히려 만족도가 더 높아요. 작동 소음도 적습니다.',
    '스펙을 꼼꼼히 비교하고 골랐는데 {feat} 성능이 확실히 체감됩니다.',
    '부모님 댁에 설치해 드렸는데 아주 만족해하세요. 설명도 쉬웠어요.',
    '가격대가 있지만 오래 쓸 거 생각하면 합리적입니다. 에너지 등급도 마음에 들어요.'
  ]
};

const reviewCache = new Map();

function generateMallReviews(pid, product) {
  const key = `${pid}|${product.id}`;
  if (reviewCache.has(key)) return reviewCache.get(key);
  const rand = seeder(hashStr(`${pid}|${product.id}|reviews-v1`));
  const mall = PLATFORMS[pid];
  const count = 3 + Math.floor(rand() * 4);
  const cat = REVIEW_TEMPLATES[product.category] ? product.category : '리빙';
  const tpls = REVIEW_TEMPLATES[cat];
  const parts = String(product.tagline || '').split('·').map((s) => s.trim()).filter(Boolean);
  const tokens = {
    feat: parts[0] || product.category || '기본 기능',
    feat2: parts[1] || parts[0] || product.brand || '마감',
    brand: product.brand || '브랜드',
    mall: mall ? mall.name : '상상 쇼핑',
    perf: product.perf || parts[0] || '성능'
  };
  const list = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    let idx = Math.floor(rand() * tpls.length);
    let guard = 0;
    while (used.has(idx) && guard < tpls.length) { idx = (idx + 1) % tpls.length; guard++; }
    used.add(idx);
    const roll = rand();
    const rating = roll < 0.70 ? 5 : roll < 0.93 ? 4 : 3;
    const author = REVIEW_AUTHORS[Math.floor(rand() * REVIEW_AUTHORS.length)];
    const month = rand() < 0.35 ? 11 : 12;
    const day = month === 11 ? 10 + Math.floor(rand() * 20) : 1 + Math.floor(rand() * 20);
    const date = `2026.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
    const text = tpls[idx]
      .replace(/\{feat2\}/g, tokens.feat2)
      .replace(/\{feat\}/g, tokens.feat)
      .replace(/\{brand\}/g, tokens.brand)
      .replace(/\{mall\}/g, tokens.mall)
      .replace(/\{perf\}/g, tokens.perf);
    const helpful = Math.floor(rand() * 120 * (rating === 5 ? 1 : 0.45));
    const photo = rand() < 0.34;
    list.push({ id: `${pid}-${product.id}-rv${i}`, author, date, rating, text, helpful, photo, verified: true });
  }
  reviewCache.set(key, list);
  return list;
}

function getMallReviewSummary(pid, product) {
  if (!product || pid === 'dept' || !REVIEW_MALLS.includes(pid)) return null;
  const rand = seeder(hashStr(`${pid}|${product.id}|summary-v1`));
  const virtual = generateMallReviews(pid, product);
  const baseAvg = Math.min(4.9, Math.max(3.9, (Number(product.rating) || 4.5) + (rand() * 0.24 - 0.12)));
  const avg0 = Math.round(baseAvg * 10) / 10;
  const scale = 0.32 + rand() * 0.68;
  const baseCount = Math.max(18, Math.round((Number(product.reviews) || 120) * scale));
  const mine = (state.userReviews && state.userReviews[`${pid}|${product.id}`]) || [];
  const extraCount = Math.max(0, Number(state.reviewExtra && state.reviewExtra[`${pid}|${product.id}`]) || 0);
  const totalMineSum = mine.reduce((s, r) => s + (Number(r.rating) || 5), 0);
  const effectiveBase = baseCount + extraCount;
  const totalCount = effectiveBase + mine.length;
  const avg = Math.round(((avg0 * effectiveBase + totalMineSum) / totalCount) * 10) / 10;
  let p5 = Math.max(46, Math.min(88, Math.round(50 + (avg0 - 4.0) * 48 + (rand() * 5 - 2.5))));
  let p4 = Math.max(6, Math.round((100 - p5) * 0.60));
  let p3 = Math.max(1, Math.round((100 - p5 - p4) * 0.62));
  let p2 = Math.max(0, Math.round((100 - p5 - p4 - p3) * 0.58));
  let p1 = Math.max(0, 100 - p5 - p4 - p3 - p2);
  if (mine.length) {
    const counts = [p1, p2, p3, p4, p5].map((pc) => Math.round(pc * effectiveBase / 100));
    mine.forEach((rv) => { const st = Math.max(1, Math.min(5, Number(rv.rating) || 5)); counts[st - 1] += 1; });
    const sum = counts.reduce((a, b) => a + b, 0) || 1;
    const pcts = counts.map((c) => Math.round(c / sum * 100));
    pcts[4] = Math.max(0, pcts[4] + (100 - pcts.reduce((a, b) => a + b, 0)));
    [p1, p2, p3, p4, p5] = pcts;
  }
  const mallName = PLATFORMS[pid] ? PLATFORMS[pid].name : '';
  return {
    pid, avg, count: totalCount, baseCount, extraCount,
    dist: [
      { star: 5, pct: p5 }, { star: 4, pct: p4 }, { star: 3, pct: p3 }, { star: 2, pct: p2 }, { star: 1, pct: p1 }
    ],
    reviews: [
      ...mine.map((r, i) => ({ ...r, id: r.id || `${pid}-${product.id}-mine${i}`, author: '나', mine: true, mallName, photo: !!r.photo, helpful: Number(r.helpful) || 0 })),
      ...virtual.map((r) => ({ ...r, mallName }))
    ],
    virtualReviews: virtual
  };
}

function mallRatingInfo(pid, product) {
  const rs = getMallReviewSummary(pid, product);
  return rs ? { avg: rs.avg, count: rs.count } : null;
}

function reviewDailyDelta(pid, product, dateStr) {
  const r = seeder(hashStr(`${pid}|${product.id}|review-daily-v1|${dateStr}`));
  const info = getSalesInfo(pid, product.id);
  const pop = info ? Math.max(0.6, Math.min(2.4, info.salesCount / 9000)) : 1;
  let d = Math.floor(r() * r() * 5 * pop);
  if (r() < 0.10) d += 1 + Math.floor(r() * 3);
  return Math.max(0, Math.min(12, d));
}

function applyReviewDay(dateStr, simulated = false) {
  const addedByProduct = new Map();
  let totalAdded = 0;
  for (const pid of REVIEW_MALLS) {
    const pool = mallProductPool(pid);
    for (const product of pool) {
      const d = reviewDailyDelta(pid, product, dateStr);
      if (d <= 0) continue;
      const key = `${pid}|${product.id}`;
      state.reviewExtra[key] = (Number(state.reviewExtra[key]) || 0) + d;
      totalAdded += d;
      const cur = addedByProduct.get(product.id) || { productId: product.id, name: product.name, added: 0 };
      cur.added += d;
      addedByProduct.set(product.id, cur);
    }
  }
  const top = [...addedByProduct.values()]
    .sort((a, b) => b.added - a.added || (a.name < b.name ? -1 : 1))
    .slice(0, 3);
  const entry = {
    date: dateStr, totalAdded, top,
    productCount: addedByProduct.size, simulated: !!simulated, at: Date.now()
  };
  state.reviewLogs = [entry, ...(state.reviewLogs || [])]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 90);
  state.reviewDay = dateStr;
  return entry;
}

function advanceReviewDaysTo(todayStr) {
  if (!state.reviewDay) {
    applyReviewDay(todayStr, false);
    return 1;
  }
  let cursor = state.reviewDay;
  let addedDays = 0;
  while (cursor < todayStr && addedDays < 366) {
    cursor = dateStrAddDays(cursor, 1);
    applyReviewDay(cursor, false);
    addedDays++;
  }
  return addedDays;
}

function reviewStarsHtml(rating) {
  const r = Math.round(Number(rating) || 0);
  return `<span class="rv-stars" aria-label="${t('review.starN', { n: r })}">${[1, 2, 3, 4, 5].map((i) => `<span class="${i <= r ? 'on' : 'off'}">★</span>`).join('')}</span>`;
}

function reviewSectionHtml(product, offer) {
  const pid = offer.pid;
  const rs = getMallReviewSummary(pid, product);
  if (!rs) return '';
  const p = PLATFORMS[pid];
  const draft = Math.max(1, Math.min(5, Number(state.reviewDraftRating) || 5));
  const items = rs.reviews.map((r) => `<article class="review-item ${r.mine ? 'mine' : ''}" data-testid="review-item" data-rating="${r.rating}" data-mine="${r.mine ? 'true' : 'false'}">
        <div class="rv-head"><span class="rv-avatar" style="background:${r.mine ? '#ff3d71' : p.soft};color:${r.mine ? '#fff' : p.dark}">${r.mine ? t('detail.me').charAt(0) : r.author.charAt(0)}</span><span class="rv-author">${r.author}${r.mine ? ` <em data-testid="review-mine-badge">${t('review.myBadge')}</em>` : ''}</span><span class="rv-date">${r.date}</span></div>
        <div class="rv-sub"><span class="rv-badge" data-testid="review-mall-badge" style="background:${p.soft};color:${p.dark}">${t('review.mallBuy', { name: platformName(pid) })}</span>${reviewStarsHtml(r.rating)}${r.photo ? `<span class="rv-photo-badge" data-testid="review-photo-badge">${t('review.photo')}</span>` : ''}${r.verified ? `<span class="rv-verified">${t('review.verified')}</span>` : ''}</div>
        <p class="rv-text">${r.text}</p>
        <div class="rv-foot"><span data-testid="review-helpful">${t('review.helpful', { n: num(r.helpful) })}</span></div>
      </article>`).join('');
  return `<section class="review-section" data-testid="review-section" data-pid="${pid}" data-product-id="${product.id}">
      <div class="review-head"><h2>${t('review.title')}</h2><span class="review-mall-pill" data-testid="review-mall-pill" style="background:${p.soft};color:${p.dark}">${t('review.mallPill', { name: platformName(pid) })}</span><span class="review-count" data-testid="review-count">${t('detail.reviewTotal', { n: num(rs.count) })}</span></div>
      <div class="review-summary" data-testid="review-summary">
        <div class="review-avg" data-testid="review-avg"><strong>${rs.avg.toFixed(1)}</strong><span>★</span><small>${t('review.avgLabel')}</small></div>
        <div class="review-bars" data-testid="review-dist">${rs.dist.map((d) => `<div class="rb-row" data-testid="review-dist-row" data-star="${d.star}" data-pct="${d.pct}"><span class="rb-star">${t('review.starN', { n: d.star })}</span><div class="rb-track"><i style="width:${d.pct}%"></i></div><span class="rb-pct">${d.pct}%</span></div>`).join('')}</div>
      </div>
      <div class="review-list" data-testid="review-list">${items}</div>
      <div class="review-write" data-testid="review-form">
        <div class="rw-title">${t('review.writeTitle', { name: platformName(pid) })}</div>
        <div class="rw-stars" data-testid="review-star-picker" data-selected="${draft}">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="rw-star ${i <= draft ? 'active' : ''}" data-action="pick-review-star" data-star="${i}" data-testid="review-star" aria-label="${t('review.starN', { n: i })}">★</button>`).join('')}<span class="rw-star-label" data-testid="review-star-label">${t('review.starN', { n: draft })}</span></div>
        <div class="rw-input-row"><input type="text" class="rw-input" data-testid="review-input" maxlength="60" placeholder="${t('review.placeholder')}"><button type="button" class="rw-submit" data-action="submit-review" data-testid="review-submit">${t('review.submit')}</button></div>
        <small class="rw-note">${t('review.note', { name: platformName(pid) })}</small>
      </div>
    </section>`;
}

function renderReviewRoot() {
  const d = state.detail;
  const root = document.getElementById('review-root');
  if (!d || !root) return;
  const product = findProduct(d.productId);
  const offer = product ? getOffer(product, d.pid) : null;
  if (!product || !offer || offer.pid === 'dept') { root.innerHTML = ''; return; }
  root.innerHTML = reviewSectionHtml(product, offer);
}

function pickReviewStar(n) {
  const star = Math.max(1, Math.min(5, Number(n) || 5));
  state.reviewDraftRating = star;
  document.querySelectorAll('#review-root [data-testid="review-star"]').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.star) <= star);
  });
  const picker = document.querySelector('#review-root [data-testid="review-star-picker"]');
  if (picker) picker.dataset.selected = String(star);
  const label = document.querySelector('#review-root [data-testid="review-star-label"]');
  if (label) label.textContent = `${star}점`;
}

function submitReview() {
  const d = state.detail;
  if (!d) return;
  const product = findProduct(d.productId);
  const offer = product ? getOffer(product, d.pid) : null;
  if (!product || !offer || offer.pid === 'dept') return;
  const input = document.querySelector('#review-root [data-testid="review-input"]');
  const text = input ? String(input.value || '').trim() : '';
  if (!text) { toast(t('review.emptyToast'), 'info'); return; }
  const rating = Math.max(1, Math.min(5, Number(state.reviewDraftRating) || 5));
  const key = `${offer.pid}|${product.id}`;
  if (!state.userReviews[key]) state.userReviews[key] = [];
  state.userReviews[key].unshift({ id: `ur-${Date.now()}`, rating, text: text.slice(0, 60), date: todayDotDate(), helpful: 0, mine: true });
  state.reviewDraftRating = 5;
  persist();
  renderReviewRoot();
  const rs = getMallReviewSummary(offer.pid, product);
  const scoreEl = document.querySelector('[data-testid="detail-rating-score"]');
  const countEl = document.querySelector('[data-testid="detail-rating-count"]');
  if (scoreEl && rs) scoreEl.textContent = `★ ${rs.avg.toFixed(1)}`;
  if (countEl && rs) countEl.textContent = t('detail.reviewCount', { n: num(rs.count) });
  toast(t('review.submitToast', { name: platformName(offer.pid) }), 'success');
}

/* ============================================================
   v15: 일일 리뷰 갱신 기록 모달 · +1일 시뮬레이션
   ============================================================ */
function openReviewLog() {
  state.reviewLogOpen = true;
  renderReviewLogModal();
}

function closeReviewLog() {
  state.reviewLogOpen = false;
  hideLayer('reviewlog-layer');
  refreshMallRankingDom(true);
}

function renderReviewLogModal() {
  const logs = Array.isArray(state.reviewLogs) ? state.reviewLogs : [];
  const totalAll = logs.reduce((s, e) => s + (Number(e.totalAdded) || 0), 0);
  const entries = logs.map((entry) => {
    const top = Array.isArray(entry.top) ? entry.top : [];
    return `<article class="rl-entry ${entry.simulated ? 'simulated' : ''}" data-testid="review-log-entry" data-date="${escHtml(entry.date)}" data-total="${Number(entry.totalAdded) || 0}">
        <div class="rl-entry-head">
          <strong class="rl-date" data-testid="review-log-date">${escHtml(entry.date)}</strong>
          <span class="rl-total" data-testid="review-log-total">+총 ${num(entry.totalAdded || 0)}건 증가</span>
          ${entry.simulated ? '<em class="rl-sim-tag" data-testid="review-log-sim-tag">+1일 시뮬레이션</em>' : ''}
        </div>
        <div class="rl-top" data-testid="review-log-top">
          ${top.length ? top.map((t, i) => `<span class="rl-top-item" data-testid="review-log-top-item"><b>${i + 1}위</b> ${escHtml(t.name)} <em>+${num(t.added || 0)}건</em></span>`).join('') : '<span class="rl-top-empty">증가 상품 없음</span>'}
        </div>
        <small class="rl-foot">리뷰가 늘어난 상품 ${Number(entry.productCount) || 0}종 · 총 ${num(entry.totalAdded || 0)}건 증가</small>
      </article>`;
  }).join('');
  const html = `
      <div class="sheet-backdrop" data-action="close-review-log"></div>
      <div class="reviewlog-sheet" data-testid="review-log-modal" role="dialog" aria-modal="true" aria-label="일일 리뷰 갱신 기록">
        <div class="rl-head">
          <div class="rl-title-wrap"><span class="rl-eyebrow">DAILY REVIEW LOG</span><h3>📈 일일 리뷰 갱신 기록</h3></div>
          <button type="button" class="rl-close" data-action="close-review-log" data-testid="review-log-close" aria-label="닫기">✕</button>
        </div>
        <div class="rl-summary" data-testid="review-log-summary">
          <span>기록 <b>${logs.length}일</b></span><span>누적 <b>+${num(totalAll)}건</b></span><span>기준일 <b data-testid="review-log-day">${escHtml(state.reviewDay || '-')}</b></span>
        </div>
        <div class="rl-actions">
          <button type="button" class="rl-sim-btn" data-action="simulate-next-review-day" data-testid="simulate-next-day-btn">＋1일 시뮬레이션</button>
          <small>하루가 지나면 상품별 리뷰 수가 자연스럽게 늘어나고, 날짜별 기록이 이 브라우저(localStorage)에 저장됩니다.</small>
        </div>
        <div class="rl-list" data-testid="review-log-list">
          ${entries || '<div class="rl-empty">아직 리뷰 갱신 기록이 없습니다.</div>'}
        </div>
        <div class="rl-bottom">
          <button type="button" class="primary-btn" data-action="close-review-log" data-testid="review-log-done">닫기</button>
        </div>
      </div>`;
  showLayer('reviewlog-layer', html);
}

function simulateNextReviewDay() {
  const base = state.reviewDay || dateStrOf(new Date());
  const next = dateStrAddDays(base, 1);
  const entry = applyReviewDay(next, true);
  persist();
  if (state.reviewLogOpen) renderReviewLogModal();
  refreshMainKeepScroll();
  toast(`📈 ${next} 일일 리뷰 갱신 시뮬레이션 · +총 ${num(entry.totalAdded)}건`, 'success');
  return entry;
}
