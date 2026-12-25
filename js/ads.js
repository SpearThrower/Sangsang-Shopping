/* ============================================================
   상상 쇼핑 — js/ads.js
   합법 광고 4종(인피드/스폰서/하단 배너/보상형/전면 광고 쿨타임)
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   v10: 합법 광고 4종 (AdSense · AdMob 체험 시뮬레이터)
   - 인피드/검색 스폰서 네이티브 · 하단 Adaptive 배너 · 보상형 3곳 · 전면(180초 쿨타임)
   ============================================================ */
const REWARD_DURATION_MS = 5000;

const INTERSTITIAL_COOLDOWN_MS = 180000;

const INTERSTITIAL_SESSION_KEY = 'imaginary-shopping-interstitial-at';

const BOTTOM_AD_SESSION_KEY = 'imaginary-shopping-bottom-ad-closed';

let rewardTimer = null;

let rewardRunId = 0;

let pendingInterstitialOrderId = null;

/* ============================================================
   Phase 2: AdMob 브리지 (Capacitor 네이티브 Android 전용)
   - 웹 브라우저에서는 isNativeAdmob() === false → 지금까지의 모의 광고가 100% 그대로 동작합니다.
   - Capacitor Android(dist/ 빌드 + src/native-bridge.js)에서는 Google 공식 "테스트 광고 단위"로 연결합니다.
   - 출시 직전 실제 AdMob ID로 갈아끼울 곳은 이 한 곳(AD_CONFIG)입니다.
   ============================================================ */
const AD_CONFIG = {
  provider: 'admob',
  testing: true,
  /* Google AdMob 공식 테스트 App ID / 단위 ID — 실제 수익·정책 위반 위험 0 */
  appId: 'ca-app-pub-3940256099942544~3347511713',
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917'
};
const AD_IDS = {
  appId: AD_CONFIG.appId,
  banner: AD_CONFIG.banner,
  interstitial: AD_CONFIG.interstitial,
  rewarded: AD_CONFIG.rewarded
};

function nativeBridge() {
  return (typeof window !== 'undefined' && window.SangsangNative) ? window.SangsangNative : null;
}

function isNativeAdmob() {
  const cap = (typeof window !== 'undefined') ? window.Capacitor : null;
  const nativePlatform = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const bridge = nativeBridge();
  return !!(nativePlatform && bridge && bridge.AdMob);
}

async function cleanupNativeListeners(listeners) {
  for (const h of listeners || []) {
    try { if (h && typeof h.remove === 'function') await h.remove(); } catch (err) { /* noop */ }
  }
}

/* ---------- 네이티브 AdMob 하단 배너 (탭바 위 52dp 고정) ---------- */
let nativeBannerActive = false;
let nativeBannerRequested = false;

function setNativeBannerClass(on) {
  if (app) app.classList.toggle('has-native-banner', !!on);
}

async function showNativeBanner() {
  const bridge = nativeBridge();
  if (!bridge || !bridge.AdMob) return false;
  if (nativeBannerActive) { setNativeBannerClass(true); return true; }
  if (nativeBannerRequested) return nativeBannerActive;
  nativeBannerRequested = true;
  try {
    await bridge.AdMob.showBanner({
      adId: AD_IDS.banner,
      adSize: (bridge.BannerAdSize && bridge.BannerAdSize.ADAPTIVE_BANNER) || 'ADAPTIVE_BANNER',
      position: (bridge.BannerAdPosition && bridge.BannerAdPosition.BOTTOM_CENTER) || 'BOTTOM_CENTER',
      margin: 52,
      isTesting: AD_CONFIG.testing
    });
    nativeBannerActive = true;
    setNativeBannerClass(true);
    return true;
  } catch (err) {
    nativeBannerRequested = false;
    console.warn('[ads] AdMob 배너 로드 실패 → 모의 배너로 대체', err);
    return false;
  }
}

/* ---------- 하단 고정 Adaptive 배너 (탭바 위 52px · 세션 닫기 유지) ---------- */
function bottomAdClosed() {
  try { return sessionStorage.getItem(BOTTOM_AD_SESSION_KEY) === '1'; } catch (err) { return false; }
}

function renderBottomAd() {
  const slot = document.getElementById('bottom-ad-slot');
  if (!slot) return;
  if (isNativeAdmob()) {
    if (bottomAdClosed()) {
      slot.innerHTML = '';
      slot.classList.remove('active');
      setNativeBannerClass(false);
      return;
    }
    slot.innerHTML = '';
    slot.classList.remove('active');
    showNativeBanner().then((ok) => {
      if (!ok) {
        setNativeBannerClass(false);
        renderMockBottomAd(slot);
      }
    });
    return;
  }
  renderMockBottomAd(slot);
}

function renderMockBottomAd(slot) {
  if (!slot) return;
  if (bottomAdClosed()) {
    slot.innerHTML = '';
    slot.classList.remove('active');
    if (app) app.classList.remove('has-bottom-ad');
    return;
  }
  const ad = AD_UNITS[0];
  const q = offerQuote(ad, defaultOffer(ad));
  slot.innerHTML = `<div class="bottom-ad-banner" data-testid="bottom-ad-banner" role="complementary" aria-label="${t('ad.bannerAria')}">
      <span class="ba-thumb" aria-hidden="true">🥤</span>
      <div class="ba-body">
        <div class="ba-top">
          <span class="ad-badge" data-testid="bottom-ad-badge">AD</span>
          <button type="button" class="ad-info-btn" data-action="ad-info" data-id="${ad.id}" data-testid="bottom-ad-info" aria-label="${t('ad.aria')}">ⓘ</button>
          <span class="ba-sponsored">${t('ad.bottomSponsor')}</span>
        </div>
        <button type="button" class="ba-title-btn" data-action="open-product" data-id="${ad.id}" data-testid="bottom-ad-cta">${ad.name} · ${won(q.salePrice)}~</button>
      </div>
      <button type="button" class="ba-close" data-action="close-bottom-ad" data-testid="bottom-ad-close" aria-label="${t('ad.bottomClose')}">×</button>
    </div>`;
  slot.classList.add('active');
  if (app) app.classList.add('has-bottom-ad');
}

function closeBottomAd() {
  try { sessionStorage.setItem(BOTTOM_AD_SESSION_KEY, '1'); } catch (err) { /* noop */ }
  const slot = document.getElementById('bottom-ad-slot');
  if (slot) { slot.innerHTML = ''; slot.classList.remove('active'); }
  if (app) app.classList.remove('has-bottom-ad');
  toast(t('ad.bottomClosedToast'), 'info');
}

/* ---------- 보상형 동영상 광고 플레이어 (5초 카운트다운 · 진행바 · 중단 시 보상 없음) ---------- */
function clearRewardTimer() {
  if (rewardTimer) { clearInterval(rewardTimer); rewardTimer = null; }
}

/* 보상형 진입점 — 네이티브면 AdMob 보상형, 웹이면 기존 모의 플레이어 */
function openReward(reward) {
  if (isNativeAdmob()) { openNativeReward(reward); return; }
  openMockReward(reward);
}

function openMockReward(reward) {
  clearRewardTimer();
  state.reward = { ...reward, runId: ++rewardRunId, endsAt: Date.now() + REWARD_DURATION_MS };
  renderRewardPlayer();
}

/* ---------- 네이티브 AdMob 보상형 광고 (Rewarded 콜백이 실제 발생한 뒤에만 보상 지급) ---------- */
let nativeRewardBusy = false;

async function openNativeReward(reward) {
  const bridge = nativeBridge();
  if (!bridge || !bridge.AdMob) { openMockReward(reward); return; }
  if (nativeRewardBusy) return;
  nativeRewardBusy = true;
  const AdMob = bridge.AdMob;
  const events = bridge.RewardAdPluginEvents || {};
  const listeners = [];
  let rewarded = false;
  let failedToShow = false;
  let doneResolved = false;
  let resolveDone = null;
  const donePromise = new Promise((res) => { resolveDone = res; });
  const finish = () => {
    if (doneResolved) return;
    doneResolved = true;
    if (resolveDone) { const r = resolveDone; resolveDone = null; r(); }
  };
  try {
    if (events.Rewarded) listeners.push(await AdMob.addListener(events.Rewarded, () => { rewarded = true; }));
    if (events.Dismissed) listeners.push(await AdMob.addListener(events.Dismissed, () => { finish(); }));
    if (events.FailedToShow) listeners.push(await AdMob.addListener(events.FailedToShow, () => { failedToShow = true; finish(); }));
    await AdMob.prepareRewardVideoAd({ adId: AD_IDS.rewarded, isTesting: AD_CONFIG.testing });
    Promise.resolve(AdMob.showRewardVideoAd())
      .then((item) => { if (item) rewarded = true; })
      .catch((err) => { failedToShow = true; console.warn('[ads] AdMob 보상형 광고 표시 실패', err); finish(); });
    await Promise.race([donePromise, new Promise((res) => setTimeout(res, 120000))]);
  } catch (err) {
    console.warn('[ads] AdMob 보상형 광고 로드 실패 → 모의 보상형 광고로 대체', err);
    await cleanupNativeListeners(listeners);
    nativeRewardBusy = false;
    openMockReward(reward);
    return;
  }
  await cleanupNativeListeners(listeners);
  nativeRewardBusy = false;
  if (rewarded) {
    applyReward(reward);
  } else if (failedToShow) {
    /* 광고 표시 자체가 실패하면 크래시 대신 기존 모의 모달로 안전하게 안내 */
    openMockReward(reward);
  } else {
    toast('광고를 중단해 보상을 받지 못했어요.', 'info');
  }
}

function openRewardForSecret() {
  const d = state.detail;
  if (!d) return;
  const product = findProduct(d.productId);
  if (!product) return;
  openReward({
    kind: 'secret15', productId: product.id, pid: d.pid, title: product.name,
    sponsor: `${PLATFORMS[d.pid].name} · 가상 리워드 광고`, rewardLabel: '비밀 15% 추가 쿠폰 즉시 적용'
  });
}

function openRewardForSpeed20() {
  openReward({
    kind: 'speed20', title: '배송 속도 20배속 해금', sponsor: '상상 배송 지도 · 가상 리워드 광고',
    rewardLabel: '20배속 주행 잠금 해금'
  });
}

function renderRewardPlayer() {
  const rw = state.reward;
  if (!rw) { hideLayer('reward-layer'); return; }
  const ad = AD_UNITS.find((x) => x.sponsor === rw.pid) || AD_UNITS[0];
  const html = `
      <div class="modal-backdrop" data-action="reward-cancel"></div>
      <section class="reward-modal" data-testid="reward-player-modal" data-kind="${rw.kind}" data-duration-ms="${REWARD_DURATION_MS}" role="dialog" aria-modal="true" aria-label="보상형 동영상 광고 (가상)">
        <div class="reward-top">
          <span class="ad-badge" data-testid="reward-ad-badge">AD</span>
          <button type="button" class="ad-info-btn" data-action="ad-info" data-id="${ad.id}" data-testid="reward-ad-info" aria-label="${t('ad.aria')}">ⓘ</button>
          <span class="reward-sponsored">보상형 동영상 광고 (가상)</span>
          <span class="reward-timer" data-testid="reward-countdown">5</span>
        </div>
        <div class="reward-video" data-testid="reward-video">
          <span class="reward-video-art">🎬</span>
          <strong>${rw.title}</strong>
          <span>${rw.sponsor}</span>
        </div>
        <div class="reward-progress"><i data-testid="reward-progress-bar" style="width:0%"></i></div>
        <p class="reward-notice" data-testid="reward-notice">시청 완료 시 앱 내 가상 혜택만 지급 · 자발적 선택 · 중단 시 보상 없음</p>
        <div class="reward-reward-line" data-testid="reward-reward-line">🎁 ${rw.rewardLabel}</div>
        <button type="button" class="reward-cancel-btn" data-action="reward-cancel" data-testid="reward-cancel-btn">중단하고 닫기</button>
      </section>`;
  showLayer('reward-layer', html);
  startRewardTimer();
}

function startRewardTimer() {
  clearRewardTimer();
  const rw = state.reward;
  if (!rw) return;
  const tick = () => {
    if (!state.reward || state.reward.runId !== rw.runId) { clearRewardTimer(); return; }
    const remain = Math.max(0, rw.endsAt - Date.now());
    const pct = Math.min(100, ((REWARD_DURATION_MS - remain) / REWARD_DURATION_MS) * 100);
    const cd = document.querySelector('[data-testid="reward-countdown"]');
    if (cd) cd.textContent = String(Math.ceil(remain / 1000));
    const bar = document.querySelector('[data-testid="reward-progress-bar"]');
    if (bar) bar.style.width = `${pct.toFixed(1)}%`;
    if (remain <= 0) completeReward(rw.runId);
  };
  tick();
  rewardTimer = setInterval(tick, 80);
}

function cancelReward() {
  const had = !!state.reward;
  clearRewardTimer();
  state.reward = null;
  hideLayer('reward-layer');
  if (had) toast('광고를 중단해 보상을 받지 못했어요.', 'info');
}

function completeReward(runId) {
  const rw = state.reward;
  if (!rw || rw.runId !== runId) return;
  clearRewardTimer();
  state.reward = null;
  hideLayer('reward-layer');
  applyReward(rw);
}

function applyReward(rw) {
  if (rw.kind === 'skip-leg') {
    /* v29: 보상형 광고 시청 완료 → 상상페이 차감 없이 다음 구간 이동 */
    applyTrackSkipReward(rw.orderId);
    return;
  }
  if (rw.kind === 'secret15') {
    const product = findProduct(rw.productId);
    if (!product) return;
    for (const offer of product.offers) {
      getCState(product.id, offer).secretUnlocked = true;
      /* 광고 시청 보상이므로 해금 직후 중복·보너스 슬롯에 자동 선택(다른 중복 쿠폰이 있으면 교체) */
      getCouponPick(product.id, offer.pid).stack = 'secret15';
    }
    persist();
    if (state.detail && state.detail.productId === product.id) updateDetailAll({});
    burstConfetti(14);
    toast('🎬 비밀 15% 추가 쿠폰 해금! 중복 슬롯에 선택됐어요 (최대 10,000원)', 'success');
    return;
  }
  if (rw.kind === 'work-overtime') {
    /* v30: 광고 야근(하루 더 출근) — 출석 점수 +5점만 지급, 돈은 지급하지 않음(승진 시 승진 월급만 예외) */
    applyWorkOvertimeReward();
    return;
  }
  if (rw.kind === 'speed20') {
    state.speedUnlocked = true;
    if (state.tracking) {
      refreshSpeedGroup();
      trackSetSpeed(20);
    }
    toast('🔓 보상 완료! 배송 20배속이 해금되어 20x 주행을 시작합니다', 'success');
  }
}

/* ---------- 전면 광고 (세션/180초 쿨타임당 최대 1회 · 우측 상단 큰 닫기 버튼) ---------- */
function interstitialLastShownAt() {
  try { return Number(sessionStorage.getItem(INTERSTITIAL_SESSION_KEY)) || 0; } catch (err) { return 0; }
}

/* ---------- 네이티브 AdMob 전면 광고 (닫힘 이벤트 후 배송 추적 진입 · 실패 시 모의 전면광고로 대체) ---------- */
let nativeInterstitialBusy = false;

async function showNativeInterstitial(orderId) {
  const bridge = nativeBridge();
  if (!bridge || !bridge.AdMob) return false;
  if (nativeInterstitialBusy) return false;
  nativeInterstitialBusy = true;
  const AdMob = bridge.AdMob;
  const events = bridge.InterstitialAdPluginEvents || {};
  const listeners = [];
  let resolveDismiss = null;
  let dismissed = false;
  const dismissedPromise = new Promise((res) => { resolveDismiss = res; });
  const finish = () => {
    if (dismissed) return;
    dismissed = true;
    if (resolveDismiss) { const r = resolveDismiss; resolveDismiss = null; r(); }
  };
  try {
    if (events.Dismissed) listeners.push(await AdMob.addListener(events.Dismissed, () => { finish(); }));
    if (events.FailedToShow) listeners.push(await AdMob.addListener(events.FailedToShow, () => { finish(); }));
    await AdMob.prepareInterstitial({ adId: AD_IDS.interstitial, isTesting: AD_CONFIG.testing });
    await AdMob.showInterstitial();
    await Promise.race([dismissedPromise, new Promise((res) => setTimeout(res, 90000))]);
  } catch (err) {
    console.warn('[ads] AdMob 전면광고 실패 → 모의 전면광고로 대체', err);
    await cleanupNativeListeners(listeners);
    nativeInterstitialBusy = false;
    return false;
  }
  await cleanupNativeListeners(listeners);
  nativeInterstitialBusy = false;
  openTracking(orderId);
  return true;
}

async function maybeShowInterstitial(orderId) {
  const now = Date.now();
  if (now - interstitialLastShownAt() < INTERSTITIAL_COOLDOWN_MS) {
    openTracking(orderId);
    return;
  }
  try { sessionStorage.setItem(INTERSTITIAL_SESSION_KEY, String(now)); } catch (err) { /* noop */ }
  if (isNativeAdmob()) {
    const shown = await showNativeInterstitial(orderId);
    if (shown) return;
    pendingInterstitialOrderId = orderId;
    renderInterstitial(orderId, now);
    return;
  }
  pendingInterstitialOrderId = orderId;
  renderInterstitial(orderId, now);
}

function renderInterstitial(orderId, shownAt) {
  const ad = AD_UNITS[1];
  const html = `
      <div class="interstitial-ad-backdrop"></div>
      <section class="interstitial-ad" data-testid="interstitial-ad-modal" data-order-id="${orderId}" data-cooldown-ms="${INTERSTITIAL_COOLDOWN_MS}" data-shown-at="${shownAt}" role="dialog" aria-modal="true" aria-label="전면 광고 (가상)">
        <div class="interstitial-top">
          <span class="ad-badge" data-testid="interstitial-ad-badge">AD</span>
          <button type="button" class="ad-info-btn" data-action="ad-info" data-id="${ad.id}" data-testid="interstitial-ad-info" aria-label="${t('ad.aria')}">ⓘ</button>
          <span class="interstitial-label">${t('ad.interstitialLabel')}</span>
          <button type="button" class="interstitial-close-btn" data-action="close-interstitial" data-testid="interstitial-close" aria-label="${t('ad.interstitialAria')}">${t('ad.interstitialClose')}</button>
        </div>
        <div class="interstitial-creative">
          <div class="ic-emoji">💧</div>
          <strong>${ad.name}</strong>
          <p>${ad.tagline}</p>
          <div class="ic-price">${won(ad.street)}~</div>
          <small>${t('ad.interstitialSmall')}</small>
        </div>
      </section>`;
  showLayer('interstitial-layer', html);
}

function closeInterstitial() {
  const orderId = pendingInterstitialOrderId;
  pendingInterstitialOrderId = null;
  hideLayer('interstitial-layer');
  if (orderId) openTracking(orderId);
}

/* ============================================================
   AD INFO
   ============================================================ */
function openAdInfo(id) {
  const p = findProduct(id);
  state.adInfo = { id };
  const html = `
      <div class="sheet-backdrop" data-action="close-ad-info"></div>
      <div class="ad-info-modal" data-testid="ad-info-modal" role="dialog" aria-modal="true">
        <div class="ad-info-head"><span class="ad-badge">AD</span><h3>네이티브 광고 안내</h3></div>
        <p><b>${p ? p.name : '광고 상품'}</b>은(는) 상상 쇼핑의 가상 광고입니다. 모든 광고 슬롯 상단에 <b>15px 이상 'AD' 배지</b>와 <b>광고 안내(ⓘ) 버튼</b>을 표시하며, ⓘ를 누르면 이 광고·법적 안내가 열립니다.</p>
        <ul>
          <li><b>표시광고법 · AdSense · AdMob 정책</b>을 참고한 체험용 광고 시뮬레이션입니다. ${isNativeAdmob() ? 'Android 앱에서는 Google AdMob 공식 테스트 광고 단위(배너·전면·보상형)로 실제 광고를 요청하며, 테스트 광고는 광고 수익이 발생하지 않습니다.' : '실제 광고주·광고 수익·외부 광고 요청은 없으며, 현재 웹 버전은 자체 모의 광고만 표시하고 광고 식별자(ADID/IDFA)를 수집하지 않습니다.'}</li>
          <li><b>인피드/스폰서</b>: 상품 4~5개마다 최대 1개(백화점 고급관 제외), 검색 결과에는 최상단 스폰서 1칸만 배치합니다. 카드 전체·빈 여백은 클릭되지 않고 <b>제목과 CTA 버튼만</b> 클릭 가능합니다.</li>
          <li><b>하단 배너</b>: 탭바 위 50~56px 영역에 고정하고 본문·결제 버튼과 16px 이상 안전 간격을 둡니다. ×를 누르면 세션 동안 다시 표시하지 않습니다.</li>
          <li><b>보상형 광고</b>: 5초 가상 시청 완료 시 앱 내 가상 혜택만 지급합니다. 자발적 선택이며 '중단하고 닫기'를 누르면 보상이 없고, 일반 구매·기존 쿠폰은 광고 없이 이용할 수 있습니다.</li>
          <li><b>전면 광고</b>: 상상페이 결제 완료 후 배송 추적 전환 시 180초 쿨타임당 최대 1회만 표시하며, 우측 상단에 크고 선명한 '닫기 (X)' 버튼을 제공합니다.</li>
          <li>광고주·브랜드·상품·가격은 모두 가상이며 실제 판매·배송·계약은 없습니다.</li>
        </ul>
        <button class="primary-btn" data-action="close-ad-info" data-testid="ad-info-close">확인</button>
      </div>`;
  showLayer('ad-layer', html);
}

function closeAdInfo() {
  state.adInfo = null;
  hideLayer('ad-layer');
}

/* Capacitor 네이티브 브리지가 준비되면 하단 배너를 네이티브 AdMob 배너로 다시 그림 */
if (typeof window !== 'undefined') {
  window.addEventListener('sangsang:native-ready', () => {
    if (isNativeAdmob()) renderBottomAd();
  });
}
