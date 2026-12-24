/* ============================================================
   상상 쇼핑 — js/settings-ui.js
   설정 탭(앱 정보·약관·개인정보·라이선스·테마·언어·배송지)
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   v24: SETTINGS TAB — 테마 · 언어 · 앱 정보/약관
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

function renderSettings() {
  const theme = THEME_MODES.includes(state.theme) ? state.theme : 'light';
  const pref = (I18N && I18N.getPref) ? I18N.getPref() : 'auto';
  const currentLang = curLang();
  const langLabels = (I18N && I18N.LANG_LABELS) || { ko: '한국어', en: 'English', ja: '日本語', es: 'Español' };
  const themeBtn = (m) => `<button type="button" class="seg-btn ${theme === m ? 'active' : ''}" data-action="set-theme" data-theme-mode="${m}" data-testid="theme-option-${m}" aria-pressed="${theme === m}">${t('settings.theme.' + m)}</button>`;
  const langBtn = (code, label) => `<button type="button" class="seg-btn lang-btn ${pref === code ? 'active' : ''}" data-action="set-lang" data-lang="${code}" data-testid="lang-option-${code}" aria-pressed="${pref === code}">${label}</button>`;
  const appNameLine = curLang() === 'ko' ? '상상 쇼핑 (Sangsang Shopping)' : 'Sangsang Shopping (상상 쇼핑)';
  const infoBody = `
      <dl class="settings-info-list" data-testid="settings-app-info">
        <div><dt>${t('settings.infoName')}</dt><dd data-testid="settings-app-name">${appNameLine}</dd></div>
        <div><dt>${t('settings.infoVersion')}</dt><dd data-testid="settings-version">${(I18N && I18N.APP_VERSION) || 'v31'}</dd></div>
        <div><dt>${t('settings.infoCache')}</dt><dd data-testid="settings-cache-version">${(I18N && I18N.CACHE_VERSION) || 'is-cache-v31'}</dd></div>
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
  mainEl.innerHTML = `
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
        <section class="settings-card settings-legal" data-testid="settings-legal-card">
          <div class="settings-card-head"><h3>${t('settings.legalTitle')}</h3></div>
          <div class="settings-accordions">${accordions}</div>
        </section>
        <p class="settings-foot" data-testid="settings-footer">${t('settings.footer', { version: (I18N && I18N.APP_VERSION) || 'v31', cache: (I18N && I18N.CACHE_VERSION) || 'is-cache-v31' })}</p>
      </section>`;
}
