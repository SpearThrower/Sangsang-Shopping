/* ============================================================
   상상 쇼핑 — js/address.js
   배송지 등록/관리 · Daum 우편번호 팝업 시트 · Nominatim 좌표 변환
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   v29: 배송지 등록·관리 — [주소 찾기] 버튼 하나 + Daum 우편번호 팝업 시트
         · 기본 화면: 읽기 전용 우편번호·도로명 주소 칸 + [주소 찾기] CTA
         · 버튼 클릭 시에만 Daum Postcode 스크립트를 지연 로드해 별도 시트(#daum-layer)로 오픈
         · 다크 모드: 시트 헤더/프레임 어둡게 + Daum Postcode 공식 theme 옵션 적용
         · oncomplete 즉시 폼 채움 → 시트 자동 닫힘 → Nominatim 좌표 변환(실패 시 시·군·구 대표좌표 폴백)
         · 좌표 변환 주소 포매팅에서 '서울특별시 종로구 종로구' 같은 연속 중복 토큰 제거
         · 상세주소 · 미니 Leaflet 지도 핀 미리보기 · localStorage shippingAddress
   ============================================================ */
const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';

const ADDRESS_SEARCH_LIMIT = 5;

const DAUM_POSTCODE_SCRIPT_URL = 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

let addressPreviewMap = null;

let daumPostcodePromise = null;

let daumSheetInstance = null;

function currentThemeIsDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

/* v29: Daum Postcode 공식 theme 옵션 — 다크 모드에서만 적용 */
function daumThemeOption() {
  if (!currentThemeIsDark()) return undefined;
  return {
    bgColor: '#141b29', searchBgColor: '#0b0e14', contentBgColor: '#141b29', pageBgColor: '#0b0e14',
    textColor: '#f1f5f9', queryTextColor: '#f1f5f9', postcodeTextColor: '#ff6b81',
    emphTextColor: '#38bdf8', outlineColor: '#283244'
  };
}

function freshAddressDraft(saved) {
  const a = saved && validShippingAddress(saved) ? saved : null;
  return {
    zonecode: a ? (a.zonecode || '') : '',
    roadAddress: a ? (a.roadAddress || '') : '',
    jibunAddress: a ? (a.jibunAddress || '') : '',
    detailAddress: a ? (a.detailAddress || '') : '',
    sido: a ? (a.sido || '') : '',
    sigungu: a ? (a.sigungu || '') : '',
    lat: a ? Number(a.lat) : null,
    lng: a ? Number(a.lng) : null,
    source: a ? 'saved' : '',
    geocodeStatus: a ? 'ok' : 'idle',
    geocodeSource: a ? 'saved' : '',
    error: '',
    findError: ''
  };
}

function openAddressModal(opts = {}) {
  const mode = opts.mode === 'required' ? 'required' : (opts.mode === 'edit' || validShippingAddress(state.shippingAddress)) ? 'edit' : 'onboarding';
  state.addressModal = {
    mode,
    resume: opts.resume || null,
    draft: freshAddressDraft(mode === 'onboarding' ? null : state.shippingAddress)
  };
  renderAddressModal();
}

function maybeOpenAddressOnboarding() {
  if (validShippingAddress(state.shippingAddress)) return;
  if (!state.onboarded) return;
  openAddressModal({ mode: 'onboarding' });
}

/* v25: 주문·결제·배송 추적 진입 전에 배송지가 없으면 등록 모달을 띄우고 막습니다 */
function requireShippingAddress(resume) {
  if (validShippingAddress(state.shippingAddress)) return true;
  state.addressModal = { mode: 'required', resume: resume || null, draft: freshAddressDraft(null) };
  renderAddressModal();
  toast(t('address.requiredToast'), 'info');
  return false;
}

function closeAddressModal() {
  const m = state.addressModal;
  if (!m) return;
  const mode = m.mode;
  closeDaumSheet();
  state.addressModal = null;
  destroyAddressPreviewMap();
  hideLayer('addr-layer');
  if (mode === 'onboarding') toast(t('address.skippedToast'), 'info');
}

function settingsAddressCardHtml() {
  const a = state.shippingAddress;
  const has = validShippingAddress(a);
  return `<section class="settings-card settings-address-card" data-testid="settings-address-card">
      <div class="settings-card-head"><h3>📍 ${t('settings.addressTitle')}</h3><span class="settings-current" data-testid="settings-address-status">${has ? t('settings.addressStatusSet') : t('settings.addressStatusEmpty')}</span></div>
      ${has
        ? `<div class="sac-text" data-testid="settings-address-text"><strong>${escHtml(a.roadAddress)}</strong>${a.detailAddress ? `<small>${escHtml(a.detailAddress)}</small>` : ''}<small class="sac-meta">${a.zonecode ? `(${escHtml(a.zonecode)}) ` : ''}${Number(a.lat).toFixed(5)}, ${Number(a.lng).toFixed(5)}</small></div>`
        : `<p class="sac-empty" data-testid="settings-address-empty">${t('address.none')}</p>`}
      <button type="button" class="th-btn sac-edit-btn" data-action="open-address-edit" data-testid="settings-address-edit-btn">${has ? t('address.edit') : t('address.register')}</button>
      <p class="settings-desc">${t('address.privacyShort')}</p>
    </section>`;
}

/* 결제창(단일·장바구니·백화점 VIP)에 표시하는 배송지 행 */
function payAddressHtml() {
  const a = state.shippingAddress;
  const has = validShippingAddress(a);
  if (!has) {
    return `<div class="pay-address pay-address-empty" data-testid="pay-address" data-has-address="false">
        <span class="pa-icon">📍</span>
        <div class="pa-body"><strong>${t('address.none')}</strong><small>${t('address.payRequiredHint')}</small></div>
        <button type="button" class="pa-edit" data-action="open-address-edit" data-testid="pay-address-edit-btn">${t('address.register')}</button>
      </div>`;
  }
  return `<div class="pay-address" data-testid="pay-address" data-has-address="true">
      <span class="pa-icon">📍</span>
      <div class="pa-body">
        <small class="pa-label">${t('address.deliverTo')}</small>
        <strong data-testid="pay-address-road">${escHtml(a.roadAddress)}</strong>
        ${a.detailAddress ? `<small data-testid="pay-address-detail">${escHtml(a.detailAddress)}</small>` : ''}
        <small class="pa-coords">${a.zonecode ? `(${escHtml(a.zonecode)}) ` : ''}${Number(a.lat).toFixed(5)}, ${Number(a.lng).toFixed(5)}</small>
      </div>
      <button type="button" class="pa-edit" data-action="open-address-edit" data-testid="pay-address-edit-btn">${t('address.edit')}</button>
    </div>`;
}

function geocodeStatusHtml(d) {
  if (d.geocodeStatus === 'loading') {
    return `<span class="ag-spinner"></span> ${t('address.geocoding')}`;
  }
  if (d.geocodeStatus === 'error') {
    return `⚠️ ${t('address.geocodeError')}`;
  }
  if (d.lat != null && d.lng != null && Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lng))) {
    const coords = `<b data-testid="address-preview-coords">${Number(d.lat).toFixed(5)}, ${Number(d.lng).toFixed(5)}</b>`;
    if (d.geocodeStatus === 'fallback') {
      return `⚠️ ${t('address.geocodeFallback')} ${coords}`;
    }
    const srcKey = d.geocodeSource === 'nominatim' ? 'address.geocodeOkNominatim' : d.geocodeSource === 'local' ? 'address.geocodeOkLocal' : d.geocodeSource === 'saved' ? 'address.geocodeOkSaved' : 'address.geocodeOkNominatim';
    return `📍 ${t('address.coords')}: ${coords} <small>${t(srcKey)}</small>`;
  }
  return t('address.geocodeIdle');
}

function destroyAddressPreviewMap() {
  if (addressPreviewMap) { try { addressPreviewMap.remove(); } catch (err) { /* noop */ } addressPreviewMap = null; }
}

function initAddressPreviewMap(d) {
  destroyAddressPreviewMap();
  const el = document.getElementById('addr-preview-map');
  if (!el || typeof L === 'undefined' || d.lat == null || d.lng == null) return;
  if (!Number.isFinite(Number(d.lat)) || !Number.isFinite(Number(d.lng))) return;
  try {
    addressPreviewMap = L.map(el, { zoomControl: false, attributionControl: false, scrollWheelZoom: false, dragging: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false })
      .setView([Number(d.lat), Number(d.lng)], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, subdomains: 'abc' }).addTo(addressPreviewMap);
    L.marker([Number(d.lat), Number(d.lng)], { keyboard: false }).addTo(addressPreviewMap).bindTooltip(t('address.previewPinTooltip'), { direction: 'top', offset: [0, -10] });
    setTimeout(() => { if (addressPreviewMap) { try { addressPreviewMap.invalidateSize(); } catch (err) { /* noop */ } } }, 120);
  } catch (err) { destroyAddressPreviewMap(); }
}

/* ---------- v29: Daum Postcode 지연 로드 · 팝업 시트 ---------- */
function ensureDaumPostcode() {
  if (window.daum && window.daum.Postcode) return Promise.resolve(true);
  if (daumPostcodePromise) return daumPostcodePromise;
  daumPostcodePromise = new Promise((resolve) => {
    let script = document.getElementById('daum-postcode-script');
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      if (script) {
        script.removeEventListener('load', onLoad);
        script.removeEventListener('error', onError);
      }
      resolve(!!ok && !!(window.daum && window.daum.Postcode));
    };
    const onLoad = () => finish(true);
    const onError = () => finish(false);
    if (!script) {
      script = document.createElement('script');
      script.id = 'daum-postcode-script';
      script.async = true;
      script.src = DAUM_POSTCODE_SCRIPT_URL;
      document.head.appendChild(script);
    }
    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);
    if (window.daum && window.daum.Postcode) finish(true);
  }).then((ok) => {
    if (!ok) daumPostcodePromise = null;
    return ok;
  });
  return daumPostcodePromise;
}

function openDaumSearch() {
  const m = state.addressModal;
  if (!m) return;
  const d = m.draft;
  d.findError = '';
  ensureDaumPostcode().then((ok) => {
    if (!state.addressModal || state.addressModal.draft !== d) return;
    if (!ok) {
      d.findError = t('address.daumLoadFail');
      renderAddressModal();
      return;
    }
    renderDaumSheet();
  });
}

function renderDaumSheet() {
  const dark = currentThemeIsDark();
  const html = `
      <div class="modal-backdrop daum-backdrop" data-action="close-daum"></div>
      <section class="daum-sheet" data-testid="daum-sheet" data-theme="${dark ? 'dark' : 'light'}" role="dialog" aria-modal="true" aria-label="${t('address.findTitle')}">
        <header class="daum-head">
          <div class="daum-head-text">
            <span class="daum-pill">${t('address.findPill')}</span>
            <h3 data-testid="daum-sheet-title">${t('address.findTitle')}</h3>
          </div>
          <button type="button" class="icon-btn daum-close" data-action="close-daum" data-testid="daum-close-btn" aria-label="${t('address.close')}">✕</button>
        </header>
        <div id="daum-postcode-container" class="daum-embed" data-testid="daum-postcode-container"></div>
      </section>`;
  showLayer('daum-layer', html);
  const container = document.getElementById('daum-postcode-container');
  if (!container || !window.daum || !window.daum.Postcode) return;
  try {
    const opts = { theme: daumThemeOption(), oncomplete: (data) => handleDaumComplete(data) };
    daumSheetInstance = new window.daum.Postcode(opts);
    daumSheetInstance.embed(container);
  } catch (err) {
    closeDaumSheet();
    toast(t('address.daumLoadFail'), 'error');
  }
}

function closeDaumSheet() {
  daumSheetInstance = null;
  const el = document.getElementById('daum-layer');
  if (!el) return;
  if (!el.classList.contains('active')) { el.innerHTML = ''; return; }
  hideLayer('daum-layer');
}

/* Daum Postcode oncomplete → 폼에 즉시 반영 · 시트 닫기 · Nominatim 좌표 변환 */
function handleDaumComplete(data) {
  const m = state.addressModal;
  if (!m) { closeDaumSheet(); return; }
  const d = m.draft;
  const rawRoad = String((data && data.roadAddress) || (data && data.address) || '').trim();
  const road = dedupeAddressTokens([rawRoad]);
  const jibun = dedupeAddressTokens([String((data && data.jibunAddress) || '').trim()]);
  const zone = String((data && data.zonecode) || '').trim();
  let sido = String((data && data.sido) || '').trim();
  let sigungu = String((data && data.sigungu) || '').trim();
  const roadTokens = road.split(' ').filter(Boolean);
  if (!sido && roadTokens.length) sido = roadTokens[0];
  if (!sigungu && roadTokens.length > 1) sigungu = roadTokens[1];
  if (!road) {
    closeDaumSheet();
    d.findError = t('address.errNoRoad');
    renderAddressModal();
    return;
  }
  if (d.roadAddress !== road) d.detailAddress = '';
  d.zonecode = zone;
  d.roadAddress = road;
  d.jibunAddress = jibun;
  d.sido = sido;
  d.sigungu = sigungu;
  d.lat = null;
  d.lng = null;
  d.source = 'daum';
  d.geocodeStatus = 'loading';
  d.geocodeSource = '';
  d.error = '';
  d.findError = '';
  closeDaumSheet();
  renderAddressModal();
  geocodeDaumAddress(d);
}

async function geocodeDaumAddress(d) {
  const isCurrent = () => state.addressModal && state.addressModal.draft === d;
  const road = String(d.roadAddress || '').trim();
  const jibun = String(d.jibunAddress || '').trim();
  const queries = [road];
  if (jibun && jibun !== road) queries.push(jibun);
  let hit = null;
  for (const q of queries) {
    try {
      const list = await fetchNominatimAddress(q);
      if (!isCurrent()) return;
      const cands = (Array.isArray(list) ? list : [])
        .map((item) => nominatimToCandidate(item, q, { mode: 'geocode', q: q, number: '' }))
        .filter(Boolean);
      if (cands.length) {
        const wantSg = String(d.sigungu || '');
        hit = (wantSg && cands.find((c) => c.sigungu && c.sigungu.includes(wantSg)))
          || cands.find((c) => c.precision === 'building' || c.precision === 'road-segment')
          || cands[0];
        break;
      }
    } catch (err) { /* 다음 쿼리 시도 */ }
    if (!isCurrent()) return;
  }
  if (!isCurrent()) return;
  if (hit) {
    d.lat = hit.lat;
    d.lng = hit.lng;
    d.geocodeStatus = 'ok';
    d.geocodeSource = 'nominatim';
  } else {
    /* 좌표 변환 실패 → 시·군·구 대표좌표 폴백 (delivery.js) */
    const fb = (window.DELIVERY && DELIVERY.fallbackCenterFor)
      ? DELIVERY.fallbackCenterFor({ sido: d.sido, sigungu: d.sigungu, roadAddress: road }) : null;
    if (fb && Number.isFinite(Number(fb.lat)) && Number.isFinite(Number(fb.lng))) {
      d.lat = Number(fb.lat);
      d.lng = Number(fb.lng);
      d.geocodeStatus = 'fallback';
      d.geocodeSource = 'local';
    } else {
      let areaHit = null;
      try {
        const areaQ = [d.sido, d.sigungu].filter(Boolean).join(' ').trim() || road;
        const list = await fetchNominatimAddress(areaQ, 1);
        if (!isCurrent()) return;
        const first = (Array.isArray(list) ? list : [])[0];
        if (first && Number.isFinite(Number(first.lat)) && Number.isFinite(Number(first.lon))) {
          areaHit = { lat: Number(first.lat), lng: Number(first.lon) };
        }
      } catch (err) { /* noop */ }
      if (!isCurrent()) return;
      if (areaHit) {
        d.lat = areaHit.lat;
        d.lng = areaHit.lng;
        d.geocodeStatus = 'fallback';
        d.geocodeSource = 'nominatim';
      } else {
        d.geocodeStatus = 'error';
        d.error = t('address.geocodeError');
      }
    }
  }
  if (!isCurrent()) return;
  renderAddressModal();
}

/* v28: Nominatim address → 한국 행정구역(시·도 / 시·군·구).
   도(道) 아래 시·군이 있으면 '성남시 분당구'처럼 합치고, 서울·부산 같은 광역시는 구를 씁니다. */
function parseNominatimRegion(a) {
  if (!a) return { sido: '', sigungu: '' };
  const province = a.province || a.state || '';
  const cityName = a.city || a.town || a.village || a.municipality || '';
  const sido = province || cityName || '';
  let sigungu = '';
  if (province && cityName && cityName !== province && /(시|군)$/.test(cityName)) {
    const gu = a.borough && /(구)$/.test(a.borough) ? a.borough : '';
    sigungu = gu ? `${cityName} ${gu}` : cityName;
  } else {
    sigungu = a.borough || a.county || '';
    const cd = a.city_district || '';
    if (!sigungu && cd && /(시|군|구)$/.test(cd)) sigungu = cd;
  }
  return { sido, sigungu };
}

function normalizeAddressQuery(raw) {
  return String(raw || '').replace(/[\u00a0\t]/g, ' ').replace(/[,·]/g, ' ').replace(/\s+/g, ' ').trim();
}

async function fetchNominatimAddress(q, limit) {
  const lim = Number(limit) > 0 ? Number(limit) : ADDRESS_SEARCH_LIMIT;
  const url = `${NOMINATIM_SEARCH_URL}?format=jsonv2&countrycodes=kr&addressdetails=1&limit=${lim}&accept-language=${encodeURIComponent(curLang())}&q=${encodeURIComponent(q)}`;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : null;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined });
    if (!res.ok) throw new Error('Nominatim HTTP ' + res.status);
    const list = await res.json();
    return Array.isArray(list) ? list : [];
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/* v29: 주소 토큰 연속 중복 제거 — '서울특별시 종로구 종로구' → '서울특별시 종로구'
   (sido·sigungu·dong·road·itemName이 같은 토큰으로 이어지는 경우 한 번만 남깁니다) */
function dedupeAddressTokens(parts) {
  const out = [];
  (Array.isArray(parts) ? parts : [parts]).forEach((raw) => {
    String(raw == null ? '' : raw).split(/\s+/).forEach((tok) => {
      if (!tok) return;
      if (out.length && out[out.length - 1] === tok) return;
      out.push(tok);
    });
  });
  return out.join(' ');
}

/* v28: Nominatim 결과 → 앱 테마 후보 객체(도로명 굵게 + 지번/지역 보조 줄 + 우편번호) */
function nominatimToCandidate(item, query, step) {
  const lat = Number(item.lat), lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const a = item.address || {};
  const { sido, sigungu } = parseNominatimRegion(a);
  const road = a.road || a.pedestrian || a.footway || '';
  const house = a.house_number || '';
  const itemName = String(item.name || '').trim();
  const dong = a.suburb || a.neighbourhood || a.quarter || '';
  const q = normalizeAddressQuery(query);
  const qNumMatch = q.match(/(\d+(?:-\d+)?)\s*$/);
  const queryNum = qNumMatch ? qNumMatch[1] : '';
  const retryNum = step && step.mode === 'base' ? (step.number || '') : '';
  const region = [sido, sigungu].filter(Boolean).join(' ');
  const subParts = [];
  let roadAddress = '';
  let jibunAddress = '';
  let zonecode = String(a.postcode || '').trim();
  let precision = 'place';
  const geocodeStatus = 'ok';
  const geocodeSource = 'nominatim';

  if (road) {
    const num = house || (step && step.mode === 'base' ? retryNum : queryNum);
    roadAddress = dedupeAddressTokens([region, road, num]);
    precision = house ? 'building' : (num ? 'road-segment' : 'road');
    /* v29: 도로 구간을 구분하는 아파트단지·건물명(a.residential 등)을 보조 줄에 포함 */
    const complex = a.residential || a.apartments || a.building || a.commercial || '';
    if (complex && complex !== road) subParts.push(complex);
    if (itemName && itemName !== road && itemName !== complex) subParts.push(itemName);
    if (dong) subParts.push(dong);
    if (precision === 'road-segment') subParts.push(t('address.resultRoadSegment'));
  } else {
    const area = a.quarter || a.suburb || a.legal || itemName || '';
    const isPostcodeArea = String(item.type || '') === 'postcode';
    if (retryNum && area) {
      roadAddress = dedupeAddressTokens([region, area, retryNum]);
      jibunAddress = roadAddress;
      precision = 'jibun-dong';
      subParts.push(t('address.jibunDongNote'));
    } else if (isPostcodeArea) {
      roadAddress = dedupeAddressTokens([region, a.suburb || area]);
      precision = 'postcode';
      subParts.push(t('address.postcodeArea'));
    } else {
      roadAddress = dedupeAddressTokens([region, area]);
      precision = /(동|가|리)$/.test(area) ? 'dong' : 'place';
      if (a.suburb && a.suburb !== area) subParts.push(a.suburb);
      if (itemName && itemName !== area) subParts.push(itemName);
    }
  }
  roadAddress = dedupeAddressTokens([roadAddress]);
  jibunAddress = dedupeAddressTokens([jibunAddress]);
  if (!roadAddress) return null;
  if (zonecode && !/^\d{5}$/.test(zonecode)) zonecode = '';
  return {
    roadAddress, jibunAddress, zonecode, sido, sigungu, lat, lng,
    precision, geocodeStatus, geocodeSource,
    subLabel: subParts.filter((s, i, arr) => s && arr.indexOf(s) === i).join(' · ')
  };
}

function saveAddressFromModal() {
  const m = state.addressModal;
  if (!m) return;
  const d = m.draft;
  const detailEl = document.getElementById('addr-detail-input');
  if (detailEl) d.detailAddress = detailEl.value;
  if (!d.roadAddress || !String(d.roadAddress).trim()) { d.error = t('address.errNoRoad'); renderAddressModal(); return; }
  if (d.lat == null || d.lng == null || !Number.isFinite(Number(d.lat)) || !Number.isFinite(Number(d.lng))) {
    d.error = t('address.errNoCoords'); renderAddressModal(); return;
  }
  const addr = {
    zonecode: String(d.zonecode || '').trim(),
    roadAddress: String(d.roadAddress).trim(),
    jibunAddress: String(d.jibunAddress || '').trim(),
    detailAddress: String(d.detailAddress || '').trim(),
    sido: String(d.sido || '').trim(),
    sigungu: String(d.sigungu || '').trim(),
    lat: Number(Number(d.lat).toFixed(6)),
    lng: Number(Number(d.lng).toFixed(6)),
    updatedAt: Date.now()
  };
  state.shippingAddress = addr;
  persist();
  const resume = m.resume;
  const mode = m.mode;
  closeDaumSheet();
  state.addressModal = null;
  destroyAddressPreviewMap();
  hideLayer('addr-layer');
  toast(mode === 'edit' ? t('address.savedToastEdit') : t('address.savedToast'), 'success');
  if (state.pay) renderPay();
  if (state.cartPay) renderCartPay();
  if (state.vipPay) renderVipPay();
  refreshMainKeepScroll();
  if (resume) {
    if (resume.type === 'pay') openPay();
    else if (resume.type === 'cartPay') openCartPay();
    else if (resume.type === 'vipPay') openVipPay();
    else if (resume.type === 'track') openTracking(resume.orderId);
  }
}

function renderAddressModal() {
  const m = state.addressModal;
  if (!m) { hideLayer('addr-layer'); return; }
  const d = m.draft;
  const titleKey = `address.title.${m.mode}`;
  const pillKey = `address.pill.${m.mode}`;
  const hasCoords = d.lat != null && d.lng != null && Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lng));
  const hasRoad = !!(d.roadAddress && String(d.roadAddress).trim());
  const canSave = !!(hasRoad && hasCoords && d.geocodeStatus !== 'loading');
  const html = `
      <div class="modal-backdrop" data-action="close-address"></div>
      <section class="addr-modal" data-testid="address-modal" data-mode="${m.mode}" role="dialog" aria-modal="true" aria-label="${t(titleKey)}">
        <div class="sheet-handle"></div>
        <header class="modal-head addr-head">
          <span class="onboard-pill">${t(pillKey)}</span>
          <h2 data-testid="address-title">${t(titleKey)}</h2>
          <p>${t('address.desc')}</p>
          <button type="button" class="icon-btn addr-close" data-action="close-address" data-testid="address-close-btn" aria-label="${t('address.close')}">✕</button>
        </header>
        <div class="addr-body">
          <p class="addr-privacy" data-testid="address-privacy">🔒 ${t('address.privacy')}</p>
          ${m.mode === 'required' ? `<p class="addr-required-note" data-testid="address-required-note">${t('address.requiredNote')}</p>` : ''}
          <div class="addr-section addr-pick-section">
            <div class="addr-section-head"><strong>${t('address.addressSection')}</strong><small>${t('address.addressHint')}</small></div>
            <div class="addr-address-fields" data-testid="address-selected-card" data-empty="${hasRoad ? 'false' : 'true'}" data-zone="${escHtml(d.zonecode || '')}" data-road="${escHtml(d.roadAddress || '')}">
              ${hasRoad
                ? `<div class="addr-field-row">
                    <input class="addr-readonly addr-zone-field" type="text" readonly data-testid="address-selected-zone" value="${escHtml(d.zonecode ? `${t('address.zonecode')} ${d.zonecode}` : t('address.zonecodeEmpty'))}" aria-label="${t('address.zonecode')}">
                    <input class="addr-readonly addr-road-field" type="text" readonly data-testid="address-selected-road" value="${escHtml(d.roadAddress)}" aria-label="${t('address.roadLabel')}">
                  </div>
                  ${d.jibunAddress ? `<small class="addr-selected-sub" data-testid="address-selected-jibun">${t('address.jibun')} ${escHtml(d.jibunAddress)}</small>` : ''}`
                : `<p class="addr-empty-msg" data-testid="address-empty">${t('address.noneSelected')}</p>`}
            </div>
            <button type="button" class="addr-find-btn" data-action="open-daum-search" data-testid="address-find-btn">🔎 ${t('address.find')}</button>
            ${d.findError ? `<p class="addr-error" data-testid="address-find-error">${escHtml(d.findError)}</p>` : ''}
          </div>
          ${hasRoad ? `<div class="addr-section addr-selected">
            <div class="addr-section-head"><strong>${t('address.selectedTitle')}</strong></div>
            <label class="addr-detail-label" for="addr-detail-input">${t('address.detailLabel')}</label>
            <input id="addr-detail-input" class="addr-detail-input" type="text" data-testid="address-detail-input" value="${escHtml(d.detailAddress)}" placeholder="${t('address.detailPlaceholder')}" autocomplete="off">
            <div class="addr-geocode" data-testid="address-geocode-status" data-status="${d.geocodeStatus}" data-source="${d.geocodeSource || ''}">${geocodeStatusHtml(d)}</div>
            ${hasCoords ? `<div id="addr-preview-map" class="addr-preview-map" data-testid="address-preview-map"></div>` : ''}
          </div>` : ''}
          ${d.error ? `<p class="addr-error" data-testid="address-error">${escHtml(d.error)}</p>` : ''}
        </div>
        <div class="addr-bottom">
          ${m.mode === 'onboarding' ? `<button type="button" class="ghost-btn addr-skip-btn" data-action="close-address" data-testid="address-skip-btn">${t('address.skip')}</button>` : ''}
          <button type="button" class="primary-btn addr-save-btn" data-action="save-address" data-testid="address-save-btn" ${canSave ? '' : 'disabled'}>${t('address.save')}</button>
        </div>
      </section>`;
  showLayer('addr-layer', html);
  const di = document.getElementById('addr-detail-input');
  if (di) di.addEventListener('input', () => { if (state.addressModal) state.addressModal.draft.detailAddress = di.value; });
  if (hasCoords) setTimeout(() => { if (state.addressModal && state.addressModal.draft === d) initAddressPreviewMap(d); }, 70);
}
