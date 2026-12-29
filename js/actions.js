/* ============================================================
   상상 쇼핑 — js/actions.js
   이벤트 위임 디스패처(handleAction) — 모든 [data-action] 라우팅
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   EVENT DELEGATION
   ============================================================ */
function handleAction(action, target, event) {
  switch (action) {
    case 'switch-tab':
      switchTab(target.dataset.tab);
      break;
    case 'go-shop':
      switchTab('shop');
      break;
    case 'go-wallet':
      switchTab('wallet');
      break;
    case 'go-orders':
      switchTab('orders');
      break;
    case 'select-platform': {
      state.activePlatform = target.dataset.pid;
      state.platformTab = 'home';
      state.luxuryHouse = null;
      state.category = '전체';
      state.search = null;
      lightningResetFilter(true);
      renderHeader();
      renderNav();
      renderMain();
      mainEl.scrollTop = 0;
      break;
    }
    case 'back-to-portal': {
      state.activePlatform = 'all';
      state.platformTab = 'home';
      state.luxuryHouse = null;
      state.category = '전체';
      state.search = null;
      lightningResetFilter(true);
      renderHeader();
      renderNav();
      renderMain();
      mainEl.scrollTop = 0;
      break;
    }
    case 'refresh-ranking': {
      tickSalesRanking(true);
      if (state.detail) updateDetailAll({});
      break;
    }
    case 'toggle-sort-popover': {
      const dd = target.closest('.sort-dropdown');
      if (!dd) break;
      const pop = dd.querySelector('[data-testid="sort-popover"]');
      const willOpen = !!(pop && pop.hasAttribute('hidden'));
      closeSortPopovers();
      if (pop && willOpen) {
        pop.removeAttribute('hidden');
        dd.classList.add('open');
        target.setAttribute('aria-expanded', 'true');
      }
      break;
    }
    case 'pick-sort': {
      const k = target.dataset.sortKey;
      const sd = target.dataset.sortDir === 'asc' ? 'asc' : 'desc';
      if (['sales', 'reviews', 'price'].includes(k)) {
        const changed = state.sortKey !== k || state.sortDir !== sd;
        state.sortKey = k;
        state.sortDir = sd;
        persist();
        closeSortPopovers();
        if (changed) refreshMainKeepScroll();
      }
      break;
    }
    case 'toggle-detail-coupons': {
      if (!state.detail) break;
      state.detailCouponsOpen = !state.detailCouponsOpen;
      updateDetailAll({});
      break;
    }
    /* v21: [🎟️ 쿠폰 받기] — 쿠폰 조합 아코디언을 열고 해당 위치로 이동 */
    case 'open-detail-coupons': {
      if (!state.detail) break;
      state.detailCouponsOpen = true;
      updateDetailAll({});
      const sc = document.getElementById('detail-scroll');
      const el = document.getElementById('coupon-toggle-wrap');
      if (sc && el) {
        sc.scrollTo({ top: sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 10, behavior: 'smooth' });
      }
      break;
    }
    /* v21: 평점 줄 클릭 → 리뷰 섹션으로 스크롤 */
    case 'scroll-to-reviews': {
      const sc = document.getElementById('detail-scroll');
      if (!sc) break;
      const reviewSec = document.querySelector('#review-root [data-testid="review-section"]');
      const targetEl = reviewSec || document.getElementById('detail-review-summary');
      if (targetEl) {
        sc.scrollTo({ top: sc.scrollTop + targetEl.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: 'smooth' });
      }
      break;
    }
    /* v21: 갤러리 좌/우 버튼 */
    case 'gallery-prev':
    case 'gallery-next': {
      const track = document.getElementById('detail-gallery-track');
      if (!track) break;
      track.scrollBy({ left: (action === 'gallery-next' ? 1 : -1) * track.clientWidth, behavior: 'smooth' });
      break;
    }
    /* v21: 색상 바리에이션 스와치 — 선택 저장 + 해당 색상 사진 슬라이드로 이동 */
    case 'pick-color': {
      const d = state.detail;
      if (!d) break;
      const product = findProduct(d.productId);
      if (!product) break;
      const colors = productColors(product);
      const c = colors.find((x) => x.slug === target.dataset.slug);
      if (!c) break;
      if (!state.colorPick || typeof state.colorPick !== 'object') state.colorPick = {};
      state.colorPick[product.id] = c.slug;
      persist();
      const gallery = productGallery(product);
      const idx = Math.max(0, gallery.indexOf(c.img));
      const track = document.getElementById('detail-gallery-track');
      if (track) track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
      document.querySelectorAll('#detail-layer [data-testid="color-swatch"]').forEach((b) => {
        const on = b.dataset.slug === c.slug;
        b.classList.toggle('selected', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      const row = document.querySelector('#detail-layer [data-testid="color-swatches"]');
      if (row) row.dataset.selected = c.slug;
      const nameEl = document.querySelector('#detail-layer [data-testid="color-selected-name"]');
      if (nameEl) nameEl.textContent = c.name;
      break;
    }
    /* v21: 다른 구성 상품 골라 담기 — 카드 탭 → 해당 상품 이동, 하트 → 찜 토글 */
    case 'open-related': {
      const id = target.dataset.id;
      if (id) openProduct(id, target.dataset.pid || null);
      break;
    }
    case 'related-wish': {
      const id = target.dataset.id;
      if (!id) break;
      const on = toggleWish(id);
      target.classList.toggle('active', on);
      target.textContent = on ? '♥' : '♡';
      break;
    }
    case 'toggle-cart-info': {
      state.cartInfoOpen = !state.cartInfoOpen;
      renderCartKeepOpen();
      break;
    }
    case 'set-sort-key': {
      const k = target.dataset.sortKey;
      if (['sales', 'reviews', 'price'].includes(k) && state.sortKey !== k) {
        state.sortKey = k;
        persist();
        refreshMainKeepScroll();
      }
      break;
    }
    case 'set-sort-dir': {
      const d = target.dataset.sortDir === 'asc' ? 'asc' : 'desc';
      if (state.sortDir !== d) {
        state.sortDir = d;
        persist();
        refreshMainKeepScroll();
      }
      break;
    }
    case 'open-review-log':
      openReviewLog();
      break;
    case 'close-review-log':
      closeReviewLog();
      break;
    case 'simulate-next-review-day':
      simulateNextReviewDay();
      break;
    case 'pick-review-star':
      pickReviewStar(target.dataset.star);
      break;
    case 'submit-review':
      submitReview();
      break;
    case 'select-category': {
      state.category = target.dataset.cat;
      renderMain();
      mainEl.scrollTop = 0;
      break;
    }
    /* v27: 번개전자 필터 패널·필터 칩 · 카드 갤러리 도트/색상 스와치 · 가격 안내 펼침 */
    case 'lc-toggle-filter': {
      lcUI.filterOpen = !lcUI.filterOpen;
      refreshMainKeepScroll();
      break;
    }
    case 'lc-filter-pick': {
      const f = lightningFilterOf();
      f[target.dataset.group] = target.dataset.val;
      refreshMainKeepScroll();
      break;
    }
    case 'lc-filter-reset': {
      lightningResetFilter(false);
      refreshMainKeepScroll();
      break;
    }
    case 'lc-dot': {
      const cardEl = target.closest('.lc-card');
      if (cardEl) lightningApplySlide(cardEl, Number(target.dataset.index) || 0);
      break;
    }
    case 'lc-color': {
      const cardEl = target.closest('.lc-card');
      const product = findProduct(target.dataset.id);
      if (!cardEl || !product) break;
      const c = productColors(product).find((x) => x.slug === target.dataset.slug);
      if (!c) break;
      if (!state.colorPick || typeof state.colorPick !== 'object') state.colorPick = {};
      state.colorPick[product.id] = c.slug;
      persist();
      const g = productGallery(product);
      lightningApplySlide(cardEl, Math.max(0, g.indexOf(c.img)));
      break;
    }
    case 'lc-note': {
      const cardEl = target.closest('.lc-card');
      if (!cardEl) break;
      const id = cardEl.dataset.id;
      const note = cardEl.querySelector('[data-testid="lc-note"]');
      const willOpen = note ? note.hasAttribute('hidden') : false;
      if (note) { if (willOpen) note.removeAttribute('hidden'); else note.setAttribute('hidden', ''); }
      target.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      target.classList.toggle('open', willOpen);
      if (willOpen) lcUI.notes[id] = true; else delete lcUI.notes[id];
      break;
    }
    case 'platform-tab': {
      state.platformTab = target.dataset.ptab === 'event' ? 'event' : 'home';
      state.luxuryHouse = null;
      state.search = null;
      renderMain();
      mainEl.scrollTop = 0;
      break;
    }
    case 'do-search': {
      const wrap = target.closest('.mall-searchbar');
      const input = wrap ? wrap.querySelector('input') : null;
      doSearch(target.dataset.pid, input ? input.value : '');
      break;
    }
    case 'clear-search':
      clearSearch();
      break;
    case 'select-event-month':
      setEventMonth(target.dataset.month);
      break;
    case 'go-event-coupon':
      openPlatformEvent(target.dataset.pid, target.dataset.from === 'cart');
      break;
    case 'back-to-cart':
      state.eventFromCart = false;
      state.cartPlatform = target.dataset.pid || state.cartPlatform;
      switchTab('cart');
      break;
    case 'claim-coupon':
      claimCoupon(target.dataset.cid);
      break;
    case 'claim-coupon-cart':
      claimCoupon(target.dataset.cid);
      break;
    case 'claim-all-coupons':
      claimAllCoupons(target.dataset.pid);
      break;
    case 'cart-toggle-coupons': {
      const id = target.dataset.id;
      state.cartOpenCouponFor = state.cartOpenCouponFor === id ? null : id;
      renderCartKeepOpen();
      break;
    }
    case 'toggle-coupon-pick':
      toggleCouponPick(target.dataset.id, target.dataset.pid, target.dataset.cid, target.dataset.slot);
      break;
    case 'generate':
      handleGenerate();
      break;
    case 'card-wish': {
      const id = target.dataset.id;
      const on = toggleWish(id);
      target.classList.toggle('active', on);
      target.textContent = on ? '♥' : '♡';
      break;
    }
    case 'open-product':
      openProduct(target.dataset.id, target.dataset.ctxPid || null);
      break;
    case 'ad-info':
      openAdInfo(target.dataset.id);
      break;
    case 'close-ad-info':
      closeAdInfo();
      break;
    case 'close-bottom-ad':
      closeBottomAd();
      break;
    case 'reward-secret':
      openRewardForSecret();
      break;
    case 'unlock-speed-ad':
      openRewardForSpeed20();
      break;
    case 'reward-cancel':
      cancelReward();
      break;
    case 'close-interstitial':
      closeInterstitial();
      break;
    case 'close-detail':
      closeDetail();
      break;
    case 'detail-wish': {
      if (!state.detail) break;
      const on = toggleWish(state.detail.productId);
      target.classList.toggle('wished', on);
      target.textContent = on ? '♥' : '♡';
      break;
    }
    case 'select-offer':
      selectOffer(target.dataset.pid);
      break;
    case 'open-mall-sale':
      openMallSalePage(target.dataset.pid);
      break;
    case 'back-to-compare':
      backToCompareView();
      break;
    case 'claim-mall-coupon':
      claimMallCoupon(target.dataset.id, target.dataset.pid);
      break;
    case 'toggle-coupon':
      if (state.detail) {
        const product = findProduct(state.detail.productId);
        const offer = product ? getOffer(product, state.detail.pid) : null;
        const c = offer ? allCouponsForOffer(product, offer).find((x) => x.id === target.dataset.cid) : null;
        if (c) toggleCouponPick(product.id, offer.pid, c.id, couponSlotOf(c));
      }
      break;
    case 'open-pay':
      openPay();
      break;
    case 'close-pay':
      closePay();
      break;
    case 'confirm-pay':
      confirmPay();
      break;
    case 'pay-go-orders': {
      state.detail = null;
      state.pay = null;
      state.vipPay = null;
      state.cartPay = null;
      state.finding = false;
      hideLayer('pay-layer');
      hideLayer('detail-layer');
      switchTab('orders');
      break;
    }
    case 'pay-track': {
      const oid = target.dataset.id;
      state.detail = null;
      state.pay = null;
      state.vipPay = null;
      state.cartPay = null;
      state.finding = false;
      hideLayer('pay-layer');
      hideLayer('detail-layer');
      switchTab('orders');
      /* v10: 결제 완료 후 배송 추적 전환 시 180초 쿨타임당 최대 1회 전면 광고 */
      maybeShowInterstitial(oid);
      break;
    }
    case 'close-all': {
      state.detail = null;
      state.pay = null;
      state.vipPay = null;
      state.cartPay = null;
      state.finding = false;
      hideLayer('pay-layer');
      hideLayer('detail-layer');
      state.tab = 'shop';
      state.activePlatform = 'all';
      state.platformTab = 'home';
      state.luxuryHouse = null;
      state.category = '전체';
      renderHeader();
      renderNav();
      renderMain();
      mainEl.scrollTop = 0;
      break;
    }
    case 'go-wallet-from-pay': {
      state.detail = null;
      state.pay = null;
      state.vipPay = null;
      state.cartPay = null;
      state.finding = false;
      hideLayer('pay-layer');
      hideLayer('detail-layer');
      switchTab('wallet');
      toast('💸 월급을 받은 뒤 다시 결제해 주세요', 'info');
      break;
    }
    /* ---- 장바구니 ---- */
    case 'add-cart':
      addToCart(target.dataset.id, target.dataset.pid || state.cartPlatform, 1);
      break;
    case 'select-cart-platform':
      state.cartPlatform = target.dataset.pid;
      state.cartOpenCouponFor = null;
      persist();
      renderMain();
      mainEl.scrollTop = 0;
      break;
    case 'cart-qty':
      changeCartQty(target.dataset.pid, target.dataset.id, Number(target.dataset.delta) || 0);
      break;
    case 'cart-remove':
      removeCartItem(target.dataset.pid, target.dataset.id);
      break;
    case 'open-cart-pay':
      openCartPay();
      break;
    case 'close-cart-pay':
      closeCartPay();
      break;
    case 'confirm-cart-pay':
      confirmCartPay();
      break;
    /* ---- 명품 브랜드관 ---- */
    case 'open-luxury-house':
      state.luxuryHouse = target.dataset.house;
      renderMain();
      mainEl.scrollTop = 0;
      break;
    case 'close-luxury-house':
      state.luxuryHouse = null;
      renderMain();
      mainEl.scrollTop = 0;
      break;
    case 'work-clock-in':
      doWorkClockIn();
      break;
    case 'work-overtime':
      openRewardForWorkOvertime();
      break;
    case 'toggle-career-ladder':
      state.careerOpen = !state.careerOpen;
      refreshMainKeepScroll();
      break;
    case 'receive-salary':
      receiveSalary();
      break;
    case 'reset-all':
      handleReset();
      break;
    /* ---- 배송 지도 트래킹 ---- */
    case 'open-tracking':
      openTracking(target.dataset.id);
      break;
    case 'close-track':
      closeTracking();
      break;
    case 'track-speed':
      trackSetSpeed(target.dataset.speed);
      break;
    case 'track-next':
      trackSkipNext();
      break;
    /* ---- 메종 상상 백화점 ---- */
    case 'open-luxury':
      openLuxury(target.dataset.id);
      break;
    case 'lux-filter':
      state.boutiqueFilter = target.dataset.line || 'all';
      renderBoutique();
      mainEl.scrollTop = 0;
      break;
    case 'open-vip-pay':
      openVipPay();
      break;
    case 'close-vip-pay':
      closeVipPay();
      break;
    case 'confirm-vip-pay':
      confirmVipPay();
      break;
    case 'vip-fund':
      handleVipFund(false);
      break;
    case 'vip-fund-from-pay':
      handleVipFund(true);
      break;
    /* ---- v24: 설정 탭 — 테마 · 언어 · 약관 아코디언 ---- */
    case 'set-theme': {
      const mode = THEME_MODES.includes(target.dataset.themeMode) ? target.dataset.themeMode : 'light';
      applyTheme(mode);
      persist();
      refreshMainKeepScroll();
      break;
    }
    case 'set-lang': {
      const code = target.dataset.lang || 'auto';
      const before = curLang();
      if (I18N && I18N.setPref) I18N.setPref(code);
      if (curLang() === before) refreshMainKeepScroll();
      else toast(t('settings.langChanged', { lang: (I18N && I18N.LANG_LABELS && I18N.LANG_LABELS[curLang()]) || curLang() }), 'success');
      break;
    }
    case 'toggle-settings-section': {
      const sec = target.dataset.section;
      if (sec) {
        if (!state.settingsOpen) state.settingsOpen = {};
        state.settingsOpen[sec] = !state.settingsOpen[sec];
        refreshMainKeepScroll();
      }
      break;
    }
    /* v39: 마이쇼핑 계정정보 — 커리어·지갑 상세 펼침/접힘 */
    case 'toggle-my-account': {
      state.myAccountOpen = !state.myAccountOpen;
      refreshMainKeepScroll();
      break;
    }
    /* ---- v35: 설정 탭 모든 데이터 초기화 (2단계 확인) ---- */
    case 'open-reset-modal':
      openResetModal();
      break;
    case 'close-reset-modal':
      closeResetModal();
      break;
    case 'reset-next':
      nextResetStep();
      break;
    case 'reset-confirm':
      resetAllSangsangData();
      break;
    /* ---- v29: 배송지 등록·관리 · [주소 찾기] → Daum 우편번호 시트 ---- */
    case 'open-address-edit':
      openAddressModal({ mode: 'edit' });
      break;
    case 'close-address':
      closeAddressModal();
      break;
    case 'open-daum-search':
      openDaumSearch();
      break;
    case 'close-daum':
      closeDaumSheet();
      break;
    case 'save-address':
      saveAddressFromModal();
      break;
    default:
      break;
  }
}
