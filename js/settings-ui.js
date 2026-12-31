/* ============================================================
   상상 쇼핑 — js/settings-ui.js
   마이쇼핑 아래 설정 섹션(테마·언어·배송지·데이터 초기화 · 정보 및 약관 중첩 패널)
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   v24: SETTINGS — 테마 · 언어 · 앱 정보/약관
   v35: 데이터 초기화 카드 + 2단계 확인 모달(계정·기록 삭제 요건)
   v37: 할인 중복 표시 제거 · 해외 직배송 11개국 · 앱 정보 버전/캐시 폴백 v37
   v38: 주간 카탈로그 개편(2026년 12월 5주차 · is-cache-v38)
   v39: 마이쇼핑 탭 통합 — 설정은 마이쇼핑 최하단 섹션, 앱 정보·약관·라이선스는 설정 안 '정보 및 약관' 패널로 중첩
   v36: 앱 정보 카드 상단에 앱 메인 로고(icons/icon.svg · ㅅ 3개 삼각형) 배지 추가
   ============================================================ */
function settingsAccordionHtml(key, title, bodyHtml) {
  const open = !!(state.settingsOpen && state.settingsOpen[key]);
  return `<div class="settings-accordion ${open ? 'open' : ''}" data-testid="settings-accordion-${key}" data-open="${open}">
      <button type="button" class="sa-toggle" data-action="toggle-settings-section" data-section="${key}" data-testid="settings-toggle-${key}" aria-expanded="${open}">
        <span class="sa-title">${title}</span><span class="sa-arrow">${open ? '▴' : '▾'}</span>
      </button>
      <div class="sa-body" data-testid="settings-panel-${key}" ${open ? '' : 'hidden'}>${bodyHtml}</div>
    </div>`;
}

function settingsScreenHtml() {
  const theme = THEME_MODES.includes(state.theme) ? state.theme : 'light';
  const pref = (I18N && I18N.getPref) ? I18N.getPref() : 'auto';
  const currentLang = curLang();
  const langLabels = (I18N && I18N.LANG_LABELS) || { ko: '한국어', en: 'English', ja: '日本語', es: 'Español' };
  const themeBtn = (m) => `<button type="button" class="seg-btn ${theme === m ? 'active' : ''}" data-action="set-theme" data-theme-mode="${m}" data-testid="theme-option-${m}" aria-pressed="${theme === m}">${t('settings.theme.' + m)}</button>`;
  const langBtn = (code, label) => `<button type="button" class="seg-btn lang-btn ${pref === code ? 'active' : ''}" data-action="set-lang" data-lang="${code}" data-testid="lang-option-${code}" aria-pressed="${pref === code}">${label}</button>`;
  const appNameLine = curLang() === 'ko' ? '상상 쇼핑 (Sangsang Shopping)' : 'Sangsang Shopping (상상 쇼핑)';
  const infoBody = `
      <div class="settings-app-brand" data-testid="settings-app-brand">
        <span class="brand-mark" aria-hidden="true">${brandMarkSvg()}</span>
        <div class="settings-app-brand-text">
          <strong>${t('app.name')}</strong>
          <span>${t('app.subtitle')}</span>
        </div>
      </div>
      <dl class="settings-info-list" data-testid="settings-app-info">
        <div><dt>${t('settings.infoName')}</dt><dd data-testid="settings-app-name">${appNameLine}</dd></div>
        <div><dt>${t('settings.infoVersion')}</dt><dd data-testid="settings-version">${(I18N && I18N.APP_VERSION) || 'v39'}</dd></div>
        <div><dt>${t('settings.infoCache')}</dt><dd data-testid="settings-cache-version">${(I18N && I18N.CACHE_VERSION) || 'is-cache-v39'}</dd></div>
        <div><dt>${t('settings.infoMode')}</dt><dd>${t('settings.infoModeVal')}</dd></div>
        <div><dt>${t('settings.infoPlatform')}</dt><dd>${t('settings.infoPlatformVal')}</dd></div>
        <div><dt>${t('settings.infoStorage')}</dt><dd>${t('settings.infoStorageVal')}</dd></div>
      </dl>
      <p class="settings-notice" data-testid="settings-about-notice">${t('settings.aboutNotice')}</p>`;
  const accordions = [
    settingsAccordionHtml('info', `ℹ️ ${t('settings.acc.info')}`, infoBody),
    settingsAccordionHtml('terms', `📄 ${t('settings.acc.terms')}`, `<div class="legal-body" data-testid="settings-terms-body">${I18N ? I18N.legal('terms') : ''}</div>`),
    settingsAccordionHtml('privacy', `🔒 ${t('settings.acc.privacy')}`, `<div class="legal-body" data-testid="settings-privacy-body">${I18N ? I18N.legal('privacy') : ''}</div>`),
    settingsAccordionHtml('licenses', `🧩 ${t('settings.acc.licenses')}`, `<div class="legal-body" data-testid="settings-licenses-body">${I18N ? I18N.legal('licenses') : ''}</div>`)
  ].join('');
  const legalOpen = !!(state.settingsOpen && state.settingsOpen.legal);
  return `
      <section class="settings-screen" data-testid="settings-screen" data-theme-mode="${theme}" data-lang="${currentLang}">
        <div class="settings-head">
          <h2 data-testid="settings-title">⚙️ ${t('settings.title')}</h2>
          <span>${t('settings.subtitle')}</span>
        </div>
        <section class="settings-card" data-testid="settings-theme-card">
          <div class="settings-card-head"><h3>${t('settings.theme')}</h3><span class="settings-current" data-testid="theme-current">${t('settings.themeCurrent', { mode: t('settings.theme.' + theme) })}</span></div>
          <div class="segmented theme-seg" role="radiogroup" aria-label="${t('settings.theme')}">${THEME_MODES.map(themeBtn).join('')}</div>
          <p class="settings-desc">${t('settings.themeDesc')}</p>
        </section>
        <section class="settings-card" data-testid="settings-language-card">
          <div class="settings-card-head"><h3>${t('settings.language')}</h3><span class="settings-current" data-testid="settings-current-lang">${t('settings.currentLang', { lang: langLabels[currentLang] || currentLang })}</span></div>
          <div class="segmented lang-seg" role="radiogroup" aria-label="${t('settings.language')}">
            ${langBtn('auto', `🌐 ${t('settings.language.auto')}`)}
            ${['ko', 'en', 'ja', 'es'].map((c) => langBtn(c, langLabels[c])).join('')}
          </div>
          <p class="settings-desc">${t('settings.languageDesc')}</p>
        </section>
        ${settingsAddressCardHtml()}
        <section class="settings-card settings-data-card" data-testid="settings-data-card">
          <div class="settings-card-head"><h3>${t('settings.dataTitle')}</h3></div>
          <p class="settings-desc settings-data-desc">${t('settings.dataDesc')}</p>
          <button type="button" class="settings-reset-btn" data-action="open-reset-modal" data-testid="settings-reset-btn">${t('settings.dataResetBtn')}</button>
          <p class="settings-data-scope" data-testid="settings-data-scope">${t('settings.dataScope')}</p>
        </section>
        <section class="settings-card settings-legal" data-testid="settings-legal-card">
          <button type="button" class="legal-entry-row ${legalOpen ? 'open' : ''}" data-action="toggle-settings-section" data-section="legal" data-testid="settings-legal-entry" aria-expanded="${legalOpen ? 'true' : 'false'}" aria-controls="settings-legal-panel">
            <span class="ler-ico" aria-hidden="true">📑</span>
            <span class="ler-text"><strong>${t('settings.legalEntry')}</strong><small>${t('settings.legalEntrySub')}</small></span>
            <span class="sa-arrow" aria-hidden="true">${legalOpen ? '▴' : '▾'}</span>
          </button>
          <div class="legal-entry-panel" id="settings-legal-panel" data-testid="settings-legal-panel" ${legalOpen ? '' : 'hidden'}>
            <div class="settings-accordions">${accordions}</div>
          </div>
        </section>
        <p class="settings-foot" data-testid="settings-footer">${t('settings.footer', { version: (I18N && I18N.APP_VERSION) || 'v39', cache: (I18N && I18N.CACHE_VERSION) || 'is-cache-v39' })}</p>
      </section>`;
}

/* v39: 마이쇼핑 최하단 설정 섹션 (정보 및 약관은 설정 안에 중첩) */
function settingsSectionHtml() {
  return `<section class="my-section my-settings-section" data-testid="my-section-settings" data-my-section="settings">
      ${settingsScreenHtml()}
    </section>`;
}

/* ---------- v35: 모든 데이터 초기화 (2단계 확인 모달) ---------- */
const RESET_SESSION_KEYS = ['imaginary-shopping-bottom-ad-closed', 'imaginary-shopping-interstitial-at'];

function resetModalHtml() {
  const m = state.resetModal;
  if (!m) return '';
  const step = m.step === 2 ? 2 : 1;
  const isStep2 = step === 2;
  const title = isStep2 ? t('reset.title2') : t('reset.title1');
  const body = isStep2
    ? `<p class="reset-lead" data-testid="reset-lead">${t('reset.lead2')}</p>
       <p class="reset-note" data-testid="reset-note">${t('reset.note2')}</p>
       <div class="reset-actions">
         <button type="button" class="reset-cancel-btn" data-action="close-reset-modal" data-testid="reset-cancel-btn">${t('reset.cancel')}</button>
         <button type="button" class="reset-confirm-btn" data-action="reset-confirm" data-testid="reset-confirm-btn">${t('reset.confirm')}</button>
       </div>`
    : `<p class="reset-lead" data-testid="reset-lead">${t('reset.lead1')}</p>
       <ul class="reset-scope" data-testid="reset-scope">
         <li>${t('reset.item1')}</li>
         <li>${t('reset.item2')}</li>
         <li>${t('reset.item3')}</li>
         <li>${t('reset.item4')}</li>
       </ul>
       <p class="reset-note" data-testid="reset-note">${t('reset.note1')}</p>
       <div class="reset-actions">
         <button type="button" class="reset-cancel-btn" data-action="close-reset-modal" data-testid="reset-cancel-btn">${t('reset.cancel')}</button>
         <button type="button" class="reset-next-btn" data-action="reset-next" data-testid="reset-next-btn">${t('reset.next')}</button>
       </div>`;
  return `
      <div class="sheet-backdrop" data-action="close-reset-modal"></div>
      <section class="reset-modal" data-testid="reset-modal" data-step="${step}" role="dialog" aria-modal="true" aria-labelledby="reset-modal-title">
        <div class="reset-head">
          <span class="reset-step-badge" data-testid="reset-step-badge">${t('reset.badge', { step })}</span>
          <h3 id="reset-modal-title" data-testid="reset-modal-title">${title}</h3>
        </div>
        ${body}
      </section>`;
}

function renderResetModal() {
  if (!state.resetModal) { hideLayer('reset-layer'); return; }
  showLayer('reset-layer', resetModalHtml());
}

function openResetModal() {
  state.resetModal = { step: 1 };
  renderResetModal();
}

function closeResetModal() {
  state.resetModal = null;
  hideLayer('reset-layer');
}

function nextResetStep() {
  if (!state.resetModal) return;
  state.resetModal.step = 2;
  renderResetModal();
}

/* 상상 쇼핑 관련 localStorage 키 + 세션 기록을 모두 지우고 첫 실행 상태로 새로고침.
   테마·언어 설정('imaginary-shopping-v1'의 theme, 'imaginary-shopping-lang')과 지도 경로 캐시도 포함한다.
   서비스 워커의 정적 파일 캐시(Cache Storage)는 오프라인 실행용이므로 유지한다. */
function resetAllSangsangData() {
  const fixed = [STORAGE_KEY, CAREER_STORAGE_KEY, 'imaginary-shopping-lang', 'imaginary-shopping-osrm-v1'];
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (fixed.includes(k) || k.indexOf('imaginary-shopping') === 0)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch (err) { /* noop */ }
  try { RESET_SESSION_KEYS.forEach((k) => sessionStorage.removeItem(k)); } catch (err) { /* noop */ }
  location.reload();
}
