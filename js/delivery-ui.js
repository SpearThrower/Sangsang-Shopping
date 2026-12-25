/* ============================================================
   상상 쇼핑 — js/delivery-ui.js
   실시간 배송 추적 지도/타임라인 · 배속 · 광고 건너뛰기 · 정차 대기
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

/* ============================================================
   REAL-TIME DELIVERY MAP TRACKING (Leaflet + OSRM + 폴백)
   ============================================================ */
let trackMap = null;

let trackTimer = null;

let trackView = null;

function routeTypeMeta(type) {
  if (type === 'overseas') return { label: t('track.type.overseas'), cls: 'overseas' };
  if (type === 'boutique') return { label: t('track.type.boutique'), cls: 'boutique' };
  return { label: t('track.type.domestic'), cls: 'domestic' };
}

function trackModeIcon(mode) {
  return mode === 'plane' ? '✈️' : '🚚';
}

function trackLegLabel(route, loc, d) {
  const leg = loc.leg;
  const lastIdx = route.legs.length - 1;
  if (loc.legIndex === lastIdx && loc.t >= 1 - 1e-6) {
    return t('track.arrived', { node: route.nodes[route.nodes.length - 1].name });
  }
  /* v23: 단계별 정차(대기) 중에는 차량이 멈춰 있고 출발까지 남은 시간을 표시 */
  if (d && DELIVERY && DELIVERY.isDwelling && DELIVERY.isDwelling(d)) {
    const node = route.nodes[d.dwellIdx] || route.nodes[0];
    return t('track.dwell', { node: node.name, remaining: fmtDwellRemain(d.dwellLeft) });
  }
  if (leg.mode === 'plane') return t('track.plane', { from: leg.fromName, to: leg.toName });
  if (route.type === 'boutique') {
    if (loc.legIndex === 0) return t('track.boutiquePickup', { from: leg.fromName, to: leg.toName });
    if (loc.legIndex === 1) return t('track.boutiqueGift', { from: leg.fromName, to: leg.toName });
    return t('track.boutiqueDeliver', { from: leg.fromName, to: leg.toName });
  }
  return t('track.move', { from: leg.fromName, to: leg.toName });
}

function markerHtml(mode, icon, loc, dwelling = false, dwellIdx = -1) {
  return `<div class="track-vmark ${mode === 'plane' ? 'mode-plane' : 'mode-truck'}${dwelling ? ' is-dwelling' : ''}" data-testid="delivery-marker" data-mode="${mode}" data-icon="${icon}" data-lat="${loc.pos[0].toFixed(5)}" data-lon="${loc.pos[1].toFixed(5)}" data-leg="${loc.legIndex}" data-progress="${loc.t.toFixed(3)}" data-dwelling="${dwelling ? 'true' : 'false'}" data-dwell-idx="${dwelling ? dwellIdx : ''}"><span class="vm-pulse"></span><span class="vm-emoji">${icon}</span></div>`;
}

function legAheadStyle(leg) {
  return leg.mode === 'plane'
    ? { color: '#38bdf8', weight: 3, opacity: 0.95, dashArray: '5 10', lineCap: 'round', interactive: false }
    : { color: '#94a3b8', weight: 3, opacity: 0.85, dashArray: '2 8', lineCap: 'round', interactive: false };
}

function legPassedStyle(leg) {
  return leg.mode === 'plane'
    ? { color: '#0284c7', weight: 4.5, opacity: 1, dashArray: null, lineCap: 'round', interactive: false }
    : { color: '#e11d48', weight: 4.5, opacity: 1, dashArray: null, lineCap: 'round', interactive: false };
}

function fitTrackBounds(route) {
  if (!trackMap) return;
  const pts = [];
  route.legs.forEach((l) => l.segs.forEach((s) => s.forEach((p) => pts.push(trackMapLL(route, p[0], p[1])))));
  if (!pts.length) return;
  trackMap.fitBounds(L.latLngBounds(pts), { padding: [34, 34], maxZoom: 12 });
}

/* v37: 날짜변경선(태평양) 횡단 대권 항로(LAX/JFK→ICN 등) 지도 표시용 경도 연속 프레임.
   대권 구간이 ±180°에서 잘리면 지구 전체 폭으로 fitBounds되어 지도가 아프리카·유럽을 비추던 문제를 고치고,
   마커·항로·경유지 마커를 하나의 연속 경도 좌표계(한국 쪽을 -360° 프레임으로 이동)로 그립니다. */
function trackLngShift(route) {
  if (!route || !route.legs) return 0;
  const dest = route.destination;
  let planeFrom = null;
  for (const l of route.legs) if (l.mode === 'plane') { planeFrom = (route.nodes || []).find((n) => n.id === l.fromId) || null; break; }
  if (!planeFrom || !dest) return 0;
  const crosses = route.legs.some((l) => l.mode === 'plane' && l.segs.some((s) => s.some((p) => Math.abs(Math.abs(p[1]) - 180) < 0.02)));
  if (!crosses) return 0;
  if (Number(planeFrom.lng) < 0 && Number(dest.lng) > 0) return -360;
  if (Number(planeFrom.lng) > 0 && Number(dest.lng) < 0) return 360;
  return 0;
}
function trackShiftLng(route, lng) {
  const shift = (route && route._lngShift) || 0;
  const x = Number(lng);
  return (shift && x > 0) ? x + shift : x;
}
function trackMapLL(route, lat, lng) { return [Number(lat), trackShiftLng(route, lng)]; }

function syncPolylinePool(pool, segs, style, route) {
  const valid = (segs || []).filter((s) => s && s.length >= 2).map((s) => s.map((p) => trackMapLL(route, p[0], p[1])));
  for (let i = 0; i < valid.length; i++) {
    if (pool[i]) { pool[i].setLatLngs(valid[i]); pool[i].setStyle(style); }
    else { pool[i] = L.polyline(valid[i], style).addTo(trackMap); }
  }
  while (pool.length > valid.length) {
    const layer = pool.pop();
    if (layer && trackMap) trackMap.removeLayer(layer);
  }
}

function initTrackMap(route) {
  const el = document.getElementById('track-map');
  if (!el) return;
  if (typeof L === 'undefined') {
    el.innerHTML = `<div class="track-map-fallback">${t('track.mapLibraryFail')}</div>`;
    return;
  }
  if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; }
  route._lngShift = trackLngShift(route);
  trackMap = L.map(el, { zoomControl: false, attributionControl: true, scrollWheelZoom: false, minZoom: 2 });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, subdomains: 'abc', attribution: '&copy; OpenStreetMap contributors'
  }).addTo(trackMap);
  /* v25: 경유지 마커에 tooltip/popup — 특히 도착지(home)는 입력한 도로명+상세주소·좌표 표시 */
  const nodeLayers = route.nodes.map((n) => {
    const isHome = n.role === 'home';
    const marker = L.marker(trackMapLL(route, n.lat, n.lng), {
      icon: L.divIcon({ className: 'track-node-wrap', html: `<div class="track-nmark role-${n.role}" data-testid="track-node-marker" data-node-id="${n.id}" data-role="${n.role}" data-lat="${Number(n.lat).toFixed(5)}" data-lng="${Number(n.lng).toFixed(5)}" title="${escHtml(n.name)}">${n.icon}</div>`, iconSize: isHome ? [34, 34] : [30, 30], iconAnchor: isHome ? [17, 17] : [15, 15] }),
      interactive: true, keyboard: false, zIndexOffset: isHome ? 800 : 500
    }).addTo(trackMap);
    const tip = isHome
      ? `<div class="track-home-tip" data-testid="track-home-tooltip"><b>${escHtml(n.name)}</b><br><small>${Number(n.lat).toFixed(5)}, ${Number(n.lng).toFixed(5)}</small></div>`
      : `<span>${escHtml(n.name)}</span>`;
    marker.bindTooltip(tip, { direction: 'top', offset: [0, isHome ? -18 : -14], className: isHome ? 'track-tip track-tip-home' : 'track-tip' });
    if (isHome) marker.bindPopup(`<div data-testid="track-home-popup"><b>🏠 ${escHtml(n.name)}</b><br><small>📍 ${Number(n.lat).toFixed(5)}, ${Number(n.lng).toFixed(5)}</small></div>`, { offset: [0, -10] });
    return marker;
  });
  const fullLayers = route.legs.map((leg) => leg.segs.filter((s) => s.length >= 2).map((s) => L.polyline(s.map((p) => trackMapLL(route, p[0], p[1])), legAheadStyle(leg)).addTo(trackMap)));
  trackView = { fullLayers, dynPassed: [], dynAhead: [], nodeLayers, activeLeg: -1, marker: null };
  fitTrackBounds(route);
}

function tickTracking() {
  const tr = state.tracking;
  if (!tr || !tr.route) return;
  const order = state.orders.find((o) => o.id === tr.orderId);
  if (!order) return;
  const route = tr.route;
  const prevPhase = tr.phase || '';
  const p = advanceDelivery(order);
  const d = ensureDelivery(order);
  if (p >= 1 - 1e-6 && !d.done) { d.done = true; persist(); }
  const loc = DELIVERY.locate(route, p);
  const icon = trackModeIcon(loc.mode);
  const dwelling = deliveryIsDwelling(order);
  /* v23: 정차→출발 등 단계가 바뀔 때 저장(새로고침 후에도 진행 상태 유지) */
  const phase = `${d.dwellIdx}|${dwelling ? 'dwell' : 'move'}|${d.done ? 'done' : ''}`;
  if (phase !== prevPhase) { tr.phase = phase; persist(); }

  if (trackMap && trackView && typeof L !== 'undefined') {
    if (!trackView.marker) {
      trackView.marker = L.marker(trackMapLL(route, loc.pos[0], loc.pos[1]), {
        icon: L.divIcon({ className: 'track-vmark-wrap', html: markerHtml(loc.mode, icon, loc, dwelling, d.dwellIdx), iconSize: [46, 46], iconAnchor: [23, 23] }),
        interactive: false, keyboard: false, zIndexOffset: 1000
      }).addTo(trackMap);
    } else {
      trackView.marker.setLatLng(trackMapLL(route, loc.pos[0], loc.pos[1]));
      const el = trackView.marker.getElement();
      const vm = el && el.querySelector('.track-vmark');
      if (vm) {
        if (vm.dataset.mode !== loc.mode) {
          vm.dataset.mode = loc.mode;
          vm.dataset.icon = icon;
          vm.classList.toggle('mode-plane', loc.mode === 'plane');
          vm.classList.toggle('mode-truck', loc.mode !== 'plane');
          const em = vm.querySelector('.vm-emoji');
          if (em) em.textContent = icon;
        }
        vm.dataset.lat = loc.pos[0].toFixed(5);
        vm.dataset.lon = loc.pos[1].toFixed(5);
        vm.dataset.leg = String(loc.legIndex);
        vm.dataset.progress = loc.t.toFixed(3);
        vm.dataset.dwelling = dwelling ? 'true' : 'false';
        vm.dataset.dwellIdx = dwelling ? String(d.dwellIdx) : '';
        vm.classList.toggle('is-dwelling', dwelling);
      }
    }
    if (trackView.activeLeg !== loc.legIndex) {
      for (let i = 0; i < route.legs.length; i++) {
        const layers = trackView.fullLayers[i] || [];
        if (i < loc.legIndex) {
          layers.forEach((layer) => { layer.setStyle(legPassedStyle(route.legs[i])); if (!trackMap.hasLayer(layer)) layer.addTo(trackMap); });
        } else if (i > loc.legIndex) {
          layers.forEach((layer) => { layer.setStyle(legAheadStyle(route.legs[i])); if (!trackMap.hasLayer(layer)) layer.addTo(trackMap); });
        } else {
          layers.forEach((layer) => { if (trackMap.hasLayer(layer)) trackMap.removeLayer(layer); });
        }
      }
      trackView.activeLeg = loc.legIndex;
    }
    syncPolylinePool(trackView.dynPassed, loc.passed, legPassedStyle(loc.leg), route);
    syncPolylinePool(trackView.dynAhead, loc.ahead, legAheadStyle(loc.leg), route);
  }

  const modeEl = document.getElementById('track-mode-icon');
  if (modeEl) {
    modeEl.textContent = icon;
    modeEl.dataset.mode = loc.mode;
    modeEl.dataset.icon = icon;
    modeEl.classList.toggle('is-plane', loc.mode === 'plane');
  }
  const legLabelEl = document.getElementById('track-leg-label');
  if (legLabelEl) legLabelEl.textContent = trackLegLabel(route, loc, d);
  const dwellPill = document.getElementById('track-dwell-pill');
  if (dwellPill) {
    if (dwelling) {
      const node = route.nodes[d.dwellIdx] || route.nodes[0];
      dwellPill.hidden = false;
      dwellPill.dataset.dwelling = 'true';
      dwellPill.dataset.remainingSec = String(Math.round(d.dwellLeft));
      dwellPill.dataset.dwellIdx = String(d.dwellIdx);
      dwellPill.innerHTML = t('track.dwellPill', { node: node.name, remaining: fmtDwellRemain(d.dwellLeft) });
    } else {
      dwellPill.hidden = true;
      dwellPill.dataset.dwelling = 'false';
      dwellPill.dataset.remainingSec = '0';
      dwellPill.textContent = '';
    }
  }
  const metaEl = document.getElementById('track-meta');
  if (metaEl) {
    const leg = loc.leg;
    metaEl.textContent = dwelling
      ? t('track.metaDwell', { name: route.nodes[d.dwellIdx] ? route.nodes[d.dwellIdx].name : '', desc: route.nodes[d.dwellIdx] ? route.nodes[d.dwellIdx].desc : '', remaining: fmtDwellRemain(d.dwellLeft), speed: d.speed })
      : t('track.metaMove', { from: leg.fromName, to: leg.toName, idx: loc.legIndex + 1, total: route.legs.length, mode: leg.mode === 'plane' ? t('track.metaAir') : leg.source === 'osrm' ? t('track.metaOsrm') : t('track.metaPre') });
  }
  const pct = document.getElementById('track-progress-pct');
  if (pct) pct.textContent = `${Math.round(p * 100)}%`;
  const bar = document.getElementById('track-progress-bar');
  if (bar) bar.style.width = `${(p * 100).toFixed(1)}%`;
  const rem = document.getElementById('track-remaining');
  if (rem) rem.textContent = `${Math.max(0, route.totalKm - loc.kmTraveled).toFixed(1)}km`;
  const legPos = document.getElementById('track-leg-pos');
  if (legPos) legPos.textContent = `${loc.legIndex + 1}/${route.legs.length}`;
  /* v29: 배송 완료 시 '다음 구간 (광고)' 버튼 비활성화 */
  const nextBtnEl = document.querySelector('#track-layer [data-testid="track-next-btn"]');
  if (nextBtnEl) {
    const doneNow = p >= 1 - 1e-6;
    if (nextBtnEl.disabled !== doneNow) {
      nextBtnEl.disabled = doneNow;
      nextBtnEl.dataset.done = doneNow ? 'true' : 'false';
      nextBtnEl.classList.toggle('is-done', doneNow);
      nextBtnEl.textContent = doneNow ? t('track.nextDone') : t('track.next');
      const noteEl = document.querySelector('#track-layer [data-testid="track-next-note"]');
      if (noteEl) noteEl.textContent = doneNow ? '' : `🎬 ${t('track.skipHint')}`;
    }
  }
  const logEl = document.getElementById('track-log');
  if (logEl) {
    const done = p >= 1 - 1e-6;
    logEl.textContent = done
      ? t('track.logDone', { node: route.nodes[route.nodes.length - 1].name })
      : dwelling
        ? t('track.logDwell', { node: route.nodes[d.dwellIdx] ? route.nodes[d.dwellIdx].name : '', remaining: fmtDwellRemain(d.dwellLeft) })
        : t('track.logPassed', { mode: loc.mode === 'plane' ? t('track.logMovePlane') : route.type === 'boutique' ? t('track.logMoveBoutique') : t('track.logMoveTruck'), pct: Math.round(loc.t * 100) });
  }
  const items = document.querySelectorAll('#track-timeline [data-testid="track-timeline-item"]');
  items.forEach((item) => {
    const idx = Number(item.dataset.nodeIndex);
    const node = route.nodes[idx];
    let st = 'pending';
    if (dwelling && idx === d.dwellIdx) st = 'dwelling';
    else if (p >= node.arriveProgress - 1e-6) st = 'reached';
    else if (!dwelling && idx === loc.legIndex + 1 && p < 1) st = 'current';
    if (item.dataset.state !== st) {
      item.dataset.state = st;
      item.classList.toggle('reached', st === 'reached');
      item.classList.toggle('current', st === 'current');
      item.classList.toggle('dwelling', st === 'dwelling');
      const badge = item.querySelector('.tn-badge');
      if (badge) badge.textContent = st === 'reached' ? t('track.badgeDone') : st === 'current' ? t('track.badgeCurrent') : st === 'dwelling' ? t('track.badgeDwell') : t('track.badgePending');
    }
    const dwellEl = item.querySelector('[data-testid="timeline-dwell"]');
    if (dwellEl) {
      if (st === 'dwelling') {
        dwellEl.hidden = false;
        dwellEl.dataset.remainingSec = String(Math.round(d.dwellLeft));
        dwellEl.textContent = t('track.dwellOnly', { remaining: fmtDwellRemain(d.dwellLeft) });
      } else if (!dwellEl.hidden) {
        dwellEl.hidden = true;
        dwellEl.textContent = '';
      }
    }
  });
}

function startTrackingLoop(orderId) {
  stopTrackingLoop();
  trackTimer = setInterval(() => {
    if (!state.tracking || state.tracking.orderId !== orderId) { stopTrackingLoop(); return; }
    tickTracking();
  }, 90);
}

function stopTrackingLoop() {
  if (trackTimer) { clearInterval(trackTimer); trackTimer = null; }
}

function renderTrackLoading(order) {
  const html = `
      <div class="sheet-backdrop" data-action="close-track"></div>
      <section class="track-sheet" data-testid="track-sheet" data-loading="true">
        <header class="detail-header track-header">
          <button class="icon-btn" data-action="close-track" aria-label="${t('detail.back')}">←</button>
          <div class="detail-header-title">${t('track.title')}</div>
          <span class="track-type-pill">${t('track.calculating')}</span>
        </header>
        <div class="track-loading" data-testid="track-loading">
          <div class="spinner"></div>
          <p>${t('track.loading')}</p>
          <small>${order.name}</small>
        </div>
      </section>`;
  showLayer('track-layer', html);
}

function openTracking(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return;
  /* v25: 배송 지도는 등록된 배송지 좌표로만 열립니다(미등록 시 등록 모달 → 저장 후 자동 재개) */
  if (!requireShippingAddress({ type: 'track', orderId })) return;
  stopTrackingLoop();
  if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; trackView = null; }
  state.tracking = { orderId, loading: true, route: null };
  renderTrackLoading(order);
  DELIVERY.buildRoute(order, deliveryDest()).then((route) => {
    if (!state.tracking || state.tracking.orderId !== orderId) return;
    state.tracking.route = route;
    state.tracking.loading = false;
    renderTracking(order, route);
    startTrackingLoop(orderId);
  }).catch((err) => {
    if (!state.tracking || state.tracking.orderId !== orderId) return;
    closeTracking();
    toast(t('track.routeFail'), 'error');
    console.warn('delivery route failed', err);
  });
}

function renderTracking(order, route) {
  route._lngShift = trackLngShift(route);
  const meta = routeTypeMeta(route.type);
  const d = ensureDelivery(order);
  advanceDelivery(order);
  const loc = DELIVERY.locate(route, d.progress);
  const icon = trackModeIcon(loc.mode);
  const dwelling = deliveryIsDwelling(order);
  const isDone = d.progress >= 1 - 1e-6 || !!d.done;
  const osrmCount = route.sources.filter((s) => s === 'osrm').length;
  const truckCount = route.sources.filter((s) => s !== 'great-circle').length;
  const html = `
      <div class="sheet-backdrop" data-action="close-track"></div>
      <section class="track-sheet track-${meta.cls}" data-testid="track-sheet" data-route-type="${route.type}" data-order-id="${order.id}" data-total-km="${route.totalKm.toFixed(1)}">
        <header class="detail-header track-header">
          <button class="icon-btn" data-action="close-track" aria-label="${t('detail.back')}">←</button>
          <div class="detail-header-title">${t('track.title')}</div>
          <span class="track-type-pill" data-testid="track-type">${meta.label}</span>
        </header>
        <div class="track-scroll" id="track-scroll">
          <div class="track-order-line"><span>${order.name}</span><b>${order.id}</b></div>
          <div class="track-map-wrap">
            <div id="track-map" class="track-map" data-testid="track-map"></div>
            <div class="track-map-legend">
              <span><i class="lg-line lg-passed"></i>${t('track.legend.passed')}</span>
              <span><i class="lg-line lg-ahead"></i>${t('track.legend.ahead')}</span>
              ${route.type === 'overseas' ? `<span><i class="lg-line lg-air"></i>${t('track.legend.air')}</span>` : ''}
            </div>
            <div class="track-map-badge" data-testid="track-route-badge" data-dest-address="${escHtml(route.destination.label)}" data-dest-lat="${Number(route.destination.lat).toFixed(5)}" data-dest-lng="${Number(route.destination.lng).toFixed(5)}">${route.type === 'overseas' ? t('track.badge.overseas', { city: route.cityLabel }) : route.type === 'boutique' ? t('track.badge.boutique') : t('track.badge.domestic', { city: route.cityLabel, dest: route.destination.short })}</div>
          </div>
          <div class="track-address-strip" data-testid="track-address-strip">
            <span class="tas-addr">📍 <b data-testid="track-destination-address">${escHtml(route.destination.label)}</b></span>
            ${route.nearestHub ? `<span class="tas-hub">🏬 ${t('track.nearestHubLabel')} <b data-testid="track-hub-name">${escHtml(route.nearestHub.name)}</b></span>` : ''}
            ${route.mainHub ? `<span class="tas-main">🚚 ${t('track.mainHubLabel')} ${escHtml(route.mainHub.name)}</span>` : ''}
          </div>
          <section class="track-status-card" data-testid="track-status">
            <div class="track-status-top">
              <span class="track-mode-icon" id="track-mode-icon" data-testid="track-mode-icon" data-mode="${loc.mode}">${icon}</span>
              <div class="track-status-text">
                <strong id="track-leg-label" data-testid="track-leg-label">${trackLegLabel(route, loc, d)}</strong>
                <small id="track-meta" data-testid="track-meta"></small>
              </div>
            </div>
            <div class="track-dwell-pill" id="track-dwell-pill" data-testid="track-dwell-pill" data-dwelling="${dwelling ? 'true' : 'false'}" data-remaining-sec="${dwelling ? Math.round(d.dwellLeft) : 0}" ${dwelling ? '' : 'hidden'}></div>
            <div class="track-progress"><i id="track-progress-bar" style="width:${(d.progress * 100).toFixed(1)}%"></i></div>
            <div class="track-stats">
              <span>${t('track.progress')} <b id="track-progress-pct" data-testid="track-progress-pct">${Math.round(d.progress * 100)}%</b></span>
              <span>${t('track.remaining')} <b id="track-remaining" data-testid="track-remaining">${Math.max(0, route.totalKm - loc.kmTraveled).toFixed(1)}km</b></span>
              <span>${t('track.leg')} <b id="track-leg-pos" data-testid="track-leg-pos">${loc.legIndex + 1}/${route.legs.length}</b></span>
            </div>
            <div class="track-controls">
              <div class="speed-group" role="group" aria-label="${t('track.speedAria')}">
                ${speedButtonsInnerHtml(d)}
              </div>
              <button class="track-next-btn${isDone ? ' is-done' : ''}" data-action="track-next" data-testid="track-next-btn" data-ad="rewarded" data-done="${isDone ? 'true' : 'false'}" ${isDone ? 'disabled aria-disabled="true"' : ''}>${isDone ? t('track.nextDone') : t('track.next')}</button>
            </div>
            ${isDone ? '' : `<div class="track-next-note" data-testid="track-next-note">🎬 ${t('track.skipHint')}</div>`}
            <div class="track-source-note" data-testid="track-source">${t('track.source', { osrm: osrmCount, truck: truckCount, fallback: truckCount - osrmCount > 0 ? t('track.sourceFallback', { n: truckCount - osrmCount }) : '', km: route.totalKm.toFixed(1), nodes: route.nodes.length })}</div>
          </section>
          <section class="track-timeline-card">
            <div class="track-timeline-head"><h3>${t('track.timeline')}</h3><span id="track-log" class="track-log" data-testid="track-log"></span></div>
            <div class="track-timeline" id="track-timeline" data-testid="track-timeline">
              ${route.nodes.map((n, i) => `<div class="track-node-item" data-testid="track-timeline-item" data-node-id="${n.id}" data-node-index="${i}" data-arrive="${n.arriveProgress}">
                <span class="tn-icon">${n.icon}</span>
                <div class="tn-body"><strong>${n.name}</strong><small>${n.desc}</small><small class="tn-dwell" data-testid="timeline-dwell" hidden></small></div>
                <span class="tn-badge">${t('track.badgePending')}</span>
              </div>`).join('')}
            </div>
          </section>
          <p class="track-note">${t('track.note', { extra: route.type === 'overseas' ? t('track.noteOverseas') : '' })}</p>
        </div>
      </section>`;
  showLayer('track-layer', html);
  trackView = null;
  setTimeout(() => {
    if (!state.tracking || state.tracking.orderId !== order.id || !state.tracking.route) return;
    initTrackMap(route);
    tickTracking();
  }, 60);
  setTimeout(() => {
    if (trackMap && state.tracking && state.tracking.orderId === order.id) {
      trackMap.invalidateSize();
      fitTrackBounds(route);
    }
  }, 430);
}

function closeTracking() {
  stopTrackingLoop();
  if (state.tracking && state.tracking.orderId) {
    const o = state.orders.find((x) => x.id === state.tracking.orderId);
    if (o) { advanceDelivery(o); persist(); }
  }
  state.tracking = null;
  if (trackMap) { try { trackMap.remove(); } catch (err) { /* noop */ } trackMap = null; }
  trackView = null;
  hideLayer('track-layer');
}

/* v29: '다음 구간' — 상상페이 차감 없이 보상형 광고 시청을 완료해야 다음 구간으로 이동.
   버튼 클릭 시 즉시 이동하지 않고 보상형 광고 모달(skip-leg)을 열며,
   광고를 중단/닫으면 구간 유지 · 5초 시청 완료 시에만 다음 구간으로 이동합니다. */
function trackSkipNext() {
  const tr = state.tracking;
  if (!tr || !tr.route) return;
  const order = state.orders.find((o) => o.id === tr.orderId);
  if (!order) return;
  const d = ensureDelivery(order);
  const p = advanceDelivery(order);
  if (p >= 1 - 1e-6 || d.done) return;
  openReward({
    kind: 'skip-leg', orderId: order.id,
    title: t('track.skipAdTitle'), sponsor: t('track.skipAdSponsor'),
    rewardLabel: t('track.skipAdReward')
  });
}

/* v29: 보상형 광고 시청 완료 후 다음 구간 이동(상상페이 잔액·내역 변동 없음) */
function applyTrackSkipReward(orderId) {
  const tr = state.tracking;
  if (!tr || !tr.route || tr.orderId !== orderId) return false;
  const order = state.orders.find((o) => o.id === tr.orderId);
  if (!order) return false;
  const d = ensureDelivery(order);
  const p = advanceDelivery(order);
  if (p >= 1 - 1e-6 || d.done) return false;
  /* 현재 정차 대기와 건너뛴 거점의 정차를 생략하고 다음 구간 이동을 바로 시작(v23) */
  const nextNode = tr.route.nodes.find((n) => n.arriveProgress > p + 0.002);
  const nextIdx = nextNode ? tr.route.nodes.indexOf(nextNode) : -1;
  if (!nextNode || nextNode.arriveProgress >= 1 - 1e-6) {
    d.progress = 1;
    d.dwellLeft = 0;
    d.dwellIdx = (d.dwells || []).length;
    d.done = true;
  } else {
    d.progress = Math.min(0.999, nextNode.arriveProgress + 0.0015);
    d.dwellIdx = nextIdx >= 0 ? nextIdx : d.dwellIdx;
    d.dwellLeft = 0;
  }
  d.at = Date.now();
  persist();
  tickTracking();
  toast(t('track.skipToast'), 'success');
  return true;
}

function speedButtonsInnerHtml(d) {
  const speeds = (DELIVERY && DELIVERY.SPEEDS) || [1, 5, 20];
  const free = (DELIVERY && DELIVERY.FREE_SPEEDS) || [1, 5];
  const paidSpeed = (DELIVERY && DELIVERY.REWARDED_SPEED) || 20;
  let html = free.map((s) => `<button type="button" class="speed-btn ${d.speed === s ? 'active' : ''}" data-action="track-speed" data-speed="${s}" data-testid="track-speed-${s}">${s}x</button>`).join('');
  if (speeds.includes(paidSpeed)) {
    if (state.speedUnlocked) {
      html += `<button type="button" class="speed-btn speed-unlocked ${d.speed === paidSpeed ? 'active' : ''}" data-action="track-speed" data-speed="${paidSpeed}" data-locked="false" data-testid="track-speed-${paidSpeed}">${paidSpeed}x</button>`;
    } else {
      html += `<button type="button" class="speed-btn speed-locked" data-action="unlock-speed-ad" data-speed="${paidSpeed}" data-locked="true" data-testid="track-speed-${paidSpeed}">${t('track.speedLocked', { speed: paidSpeed })}</button>`;
    }
  }
  return html;
}

function refreshSpeedGroup() {
  const tr = state.tracking;
  if (!tr) return;
  const order = state.orders.find((o) => o.id === tr.orderId);
  if (!order) return;
  const d = ensureDelivery(order);
  const group = document.querySelector('.speed-group');
  if (group) group.innerHTML = speedButtonsInnerHtml(d);
}

function trackSetSpeed(speed) {
  const tr = state.tracking;
  if (!tr || !tr.route) return;
  const order = state.orders.find((o) => o.id === tr.orderId);
  if (!order) return;
  const want = Number(speed);
  const paidSpeed = (DELIVERY && DELIVERY.REWARDED_SPEED) || 20;
  if (want === paidSpeed && !state.speedUnlocked) {
    openRewardForSpeed20();
    return;
  }
  const d = ensureDelivery(order);
  advanceDelivery(order);
  d.speed = [1, 5, 20].includes(want) ? want : 1;
  d.at = Date.now();
  persist();
  refreshSpeedGroup();
  tickTracking();
}
