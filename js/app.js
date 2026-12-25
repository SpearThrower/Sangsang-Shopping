/* ============================================================
   상상 쇼핑 — js/app.js
   부트스트랩(boot) · 서비스 워커 등록 · 시작점
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ---------- boot ---------- */
function boot() {
  app = document.getElementById('app');
  mainEl = document.getElementById('main');
  headerEl = document.getElementById('app-header');
  navEl = document.getElementById('bottom-nav');
  overlayRoot = document.getElementById('overlay-root');
  toastRoot = document.getElementById('toast-root');

  loadState();
  /* v30: 서비스 워커 리로드 가드는 한 번 리로드한 뒤 잠시 후 해제 (이후 새 업데이트도 한 번 더 반영 가능) */
  try {
    if (sessionStorage.getItem('is-sw-reload-guard') === '1') {
      setTimeout(() => { try { sessionStorage.removeItem('is-sw-reload-guard'); } catch (e) { /* noop */ } }, 1500);
    }
  } catch (e) { /* noop */ }
  /* v24: 저장된 테마 적용 · 시스템 테마 변화 감지 · 언어 변경 이벤트 연결 */
  applyTheme(state.theme, { saveState: false });
  initThemeWatcher();
  window.addEventListener('is:langchange', handleLanguageChange);
  initLayers();
  /* v17: 테스트/디버깅용 — 포털 실시간 판매량·순위 메타 조회 */
  if (window.IS) window.IS.portalMetrics = portalProductMetrics;
  if (window.IS) {
    window.IS.addressHelpers = { dedupeAddressTokens, parseNominatimRegion, nominatimToCandidate, daumThemeOption, DAUM_POSTCODE_SCRIPT_URL, ADDRESS_SEARCH_LIMIT };
    /* v30: 테스트/디버깅용 — 커리어(출근) 헬퍼·현재 상태 조회 */
    window.IS.careerHelpers = {
      storageKey: CAREER_STORAGE_KEY, todayDateStr, currentMonthKey, dateStrDiffDays, dateStrAddDays,
      normalizeCareerState, salaryForLevel: careerSalaryForLevel, raiseForLevel: careerRaiseForLevel, pointsPerLevel: CAREER_POINTS_PER_LEVEL,
      getCareer: () => ({ ...state.career })
    };
  }
  /* v15: 저장된 판매량을 복원하고 경과 틱만큼 따라잡은 뒤 첫 화면을 그립니다. */
  initSalesState();
  const reviewDays = advanceReviewDaysTo(dateStrOf(new Date()));
  if (reviewDays > 0) persist();
  /* v30: 출근/결근 정산 — 빠진 날이 있으면 출석 점수 감점 */
  const absenceNotice = applyCareerAbsence();
  renderBottomAd();
  renderApp();

  /* v30: 자유 직업 선택 제거 — 첫 실행에는 커리어 Lv.1 기본값으로 바로 시작하고, 배송지가 없으면 배송지 등록 모달만 띄웁니다 */
  maybeOpenAddressOnboarding();
  if (absenceNotice) {
    toast(t('career.absenceToast', { days: absenceNotice.missedDays, deducted: absenceNotice.deducted }, `⚠️ 결근 ${absenceNotice.missedDays}일 · 출석 점수 ${absenceNotice.deducted}점 감점 (연속 출근 초기화)`), 'info');
  }

  app.addEventListener('click', (e) => {
    /* v27: 번개전자 카드 사진을 좌우로 스와이프한 직후의 클릭은 상세 열림으로 이어지지 않게 억제 */
    if (lcSuppressClick && Date.now() < lcSuppressClick.until && e.target.closest) {
      const sc = e.target.closest('.lc-card');
      if (sc && e.target.closest('.lc-gallery') && sc.dataset.id === lcSuppressClick.id) {
        lcSuppressClick = null;
        e.preventDefault();
        return;
      }
    }
    const target = e.target.closest('[data-action]');
    /* v17: 정렬 팝오버 바깥을 누르면 닫기 */
    if (!e.target.closest('.sort-dropdown')) closeSortPopovers();
    if (!target) return;
    handleAction(target.dataset.action, target, e);
  });

  /* v27: 번개전자 카드 사진 스와이프(좌우 드래그/스와이프)로 갤러리 슬라이드 전환 */
  let lcPointer = null;
  app.addEventListener('pointerdown', (e) => {
    const gal = e.target && e.target.closest ? e.target.closest('.lc-gallery') : null;
    if (gal) lcPointer = { id: gal.dataset.id, x: e.clientX, y: e.clientY };
  });
  app.addEventListener('pointerup', (e) => {
    if (!lcPointer) return;
    const s = lcPointer; lcPointer = null;
    const gal = e.target && e.target.closest ? e.target.closest('.lc-gallery') : null;
    if (!gal || gal.dataset.id !== s.id) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) < 28 || Math.abs(dx) < Math.abs(dy)) return;
    const cardEl = gal.closest('.lc-card');
    const product = findProduct(s.id);
    if (!cardEl || !product) return;
    const g = productGallery(product);
    const cur = Number(cardEl.dataset.slide) || 0;
    const next = ((cur + (dx < 0 ? 1 : -1)) % g.length + g.length) % g.length;
    lightningApplySlide(cardEl, next);
    lcSuppressClick = { id: s.id, until: Date.now() + 400 };
  });
  app.addEventListener('pointercancel', () => { lcPointer = null; });

  app.addEventListener('change', (e) => {
    const evm = e.target && e.target.closest ? e.target.closest('[data-action="change-event-month"]') : null;
    if (evm) { setEventMonth(evm.value); return; }
  });

  app.addEventListener('keydown', (e) => {
    /* v27: 키보드 접근성 — tabindex="0"인 data-action 카드(번개전자 사진 카드)는 Enter/Space로 열기 */
    const actEl = e.target && e.target.closest ? e.target.closest('[data-action][tabindex="0"]') : null;
    if (actEl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); actEl.click(); return; }
    if (e.key !== 'Enter') return;
    const input = e.target && e.target.closest ? e.target.closest('.mall-searchbar input') : null;
    if (!input) return;
    e.preventDefault();
    const wrap = input.closest('.mall-searchbar');
    const pid = wrap && wrap.dataset.searchPid;
    if (pid) doSearch(pid, input.value);
  });

  mainEl.addEventListener('scroll', () => { lastMainScrollAt = Date.now(); }, { passive: true });
  setInterval(tickOrders, 1000);
  setInterval(() => tickSalesRanking(false), SALES_TICK_MS);
  setInterval(updateDealTimers, 1000);

  /* Phase 2: Capacitor 네이티브 앱(Android WebView)에서는 서비스 워커 대신 로컬 dist/ 자산을 직접 사용 */
  const isCapacitorNative = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !isCapacitorNative) {
    const registerSw = () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        /* v30: 새 서비스 워커가 있으면 즉시 업데이트 확인 — 구버전 캐시가 오래 남는 문제 방지 */
        if (reg && typeof reg.update === 'function') reg.update().catch(() => {});
        if (reg && reg.waiting && typeof reg.waiting.postMessage === 'function') reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }).catch(() => {});
    };
    /* v30: 새 서비스 워커가 제어권을 가져가면(구버전 캐시 → 새 캐시 교체) 한 번만 부드럽게 리로드
       - 첫 설치(이전 컨트롤러 없음)에는 리로드하지 않음 · sessionStorage 가드로 무한 리로드 방지 */
    if (navigator.serviceWorker.controller) {
      let swGuarded = false;
      try { swGuarded = sessionStorage.getItem('is-sw-reload-guard') === '1'; } catch (err) { /* noop */ }
      if (!swGuarded) {
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          try {
            if (sessionStorage.getItem('is-sw-reload-guard') === '1') return;
            sessionStorage.setItem('is-sw-reload-guard', '1');
          } catch (err) { /* noop */ }
          window.location.reload();
        });
      }
    }
    /* v17: catalog.json 로드 후 boot가 늦게 돌면 load 이벤트가 이미 끝난 뒤라 등록을 놓치지 않도록 바로 등록 */
    if (document.readyState === 'complete') registerSw();
    else window.addEventListener('load', registerSw);
  }
}

function startApp() {
  bindCatalogData();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}

/* catalog.json 로드(또는 file:// 내장 폴백)가 끝난 뒤에만 카탈로그 기반 화면을 초기화합니다. */
Promise.resolve(IS.ready).then(startApp).catch(startApp);
