/* ============================================================
   상상 쇼핑 — 가상 배송 경로 · 실시간 지도 트래킹 엔진
   - 국내 배송 5단계: 외곽 출고지 → 대형 물류창고 → 메인 허브 → 지역 허브 → 우리 집
   - 해외 직배송(알리바나 등): 해외 출고지 → 해외 물류창고 → 출발 국제공항
     → (Great Circle 항공 궤적) → 인천국제공항 통관 → 국내 지역 허브 → 우리 집
   - 도로 경로: OSRM 공개 라우팅 우선 호출(+ localStorage 캐시),
     실패/오프라인 시 사전 계산된 실제 도로 폴리라인 폴백(delivery-data.js)
   ============================================================ */
(function () {
  'use strict';

  const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving/';
  const OSRM_CACHE_KEY = 'imaginary-shopping-osrm-v1';
  const OSRM_TIMEOUT_MS = 2200;

  /* ---------- 사용자 가상 도착지(설정에서 변경) ---------- */
  const DESTINATIONS = [
    { id: 'yangcheon', label: '서울 양천구 우리 집', short: '양천구', lat: 37.5270, lng: 126.8560,
      hub: { id: 'hub_yangcheon', name: '양천·구로 서브허브', lat: 37.5080, lng: 126.8600 } },
    { id: 'gangnam', label: '서울 강남구 역삼동 집', short: '강남구', lat: 37.4979, lng: 127.0276,
      hub: { id: 'hub_gangnam', name: '강남 서브허브', lat: 37.4900, lng: 127.0400 } },
    { id: 'haeundae', label: '부산 해운대구 집', short: '해운대', lat: 35.1631, lng: 129.1638,
      hub: { id: 'hub_busan', name: '부산 사상 서브허브', lat: 35.1650, lng: 128.9800 } },
    { id: 'yuseong', label: '대전 유성구 집', short: '유성구', lat: 36.3622, lng: 127.3560,
      hub: { id: 'hub_yuseong', name: '대전 유성 서브허브', lat: 36.3700, lng: 127.3400 } }
  ];

  function getDestination(id) {
    return DESTINATIONS.find((d) => d.id === id) || DESTINATIONS[0];
  }
  function homeNode(dest) {
    return { id: `home_${dest.id}`, name: dest.label, lat: dest.lat, lng: dest.lng };
  }

  /* ---------- 국내 출고지 5곳 (카테고리별 + 주문 해시로 선택) ---------- */
  const HUB_GONJIAM = { id: 'hub_gonjiam', name: '곤지암 허브 터미널', lat: 37.3500, lng: 127.3450 };
  const HUB_DAEJEON = { id: 'hub_daejeon', name: '대전 허브 터미널', lat: 36.4000, lng: 127.4000 };
  const HUB_OKCHEON = { id: 'hub_okcheon', name: '옥천 허브 터미널', lat: 36.3300, lng: 127.5700 };

  const DOM_CITIES = {
    icheon: {
      city: '이천',
      origin: { id: 'org_icheon', name: '이천 외곽 출고지', lat: 37.2400, lng: 127.4300 },
      warehouse: { id: 'wh_icheon', name: '이천 대형 물류창고', lat: 37.2650, lng: 127.4000 },
      mainHub: HUB_GONJIAM
    },
    yongin: {
      city: '용인',
      origin: { id: 'org_yongin', name: '용인 외곽 출고지', lat: 37.2050, lng: 127.2400 },
      warehouse: { id: 'wh_yongin', name: '용인 대형 물류창고', lat: 37.2350, lng: 127.2050 },
      mainHub: HUB_GONJIAM
    },
    pyeongtaek: {
      city: '평택',
      origin: { id: 'org_pyeongtaek', name: '평택 외곽 출고지', lat: 36.9900, lng: 127.1500 },
      warehouse: { id: 'wh_pyeongtaek', name: '평택 대형 물류창고', lat: 37.0150, lng: 127.0950 },
      mainHub: HUB_DAEJEON
    },
    anseong: {
      city: '안성',
      origin: { id: 'org_anseong', name: '안성 외곽 출고지', lat: 37.0400, lng: 127.3000 },
      warehouse: { id: 'wh_anseong', name: '안성 대형 물류창고', lat: 37.0200, lng: 127.2700 },
      mainHub: HUB_GONJIAM
    },
    cheonan: {
      city: '천안',
      origin: { id: 'org_cheonan', name: '천안 외곽 출고지', lat: 36.8500, lng: 127.1500 },
      warehouse: { id: 'wh_cheonan', name: '천안 대형 물류창고', lat: 36.8800, lng: 127.1200 },
      mainHub: HUB_OKCHEON
    }
  };

  const CATEGORY_ORIGINS = {
    '테크': ['icheon', 'yongin', 'cheonan'],
    '패션': ['yongin', 'anseong', 'icheon'],
    '식품': ['pyeongtaek', 'anseong', 'cheonan'],
    '리빙': ['anseong', 'icheon', 'cheonan']
  };

  /* ---------- 해외 직배송 출고지 4곳 ---------- */
  const ICN = { id: 'air_icn', name: '인천국제공항 (ICN)', code: 'ICN', lat: 37.4602, lng: 126.4407 };

  /* ---------- 백화점 전용 화이트글러브 프리미엄 배송 거점 ---------- */
  const LUX_BOUTIQUE = { id: 'lux_cheongdam', name: '메종 상상 청담 부티크 아틀리에', lat: 37.5245, lng: 127.0470 };
  const LUX_ATELIER = { id: 'lux_atelier', name: 'VIP 전용 기프트 아틀리에 (성수)', lat: 37.5445, lng: 127.0560 };

  const OVERSEAS = {
    shenzhen: {
      city: '선전',
      origin: { id: 'org_shenzhen', name: '선전 외곽 출고지', lat: 22.7600, lng: 114.0500 },
      warehouse: { id: 'wh_shenzhen', name: '선전 물류창고', lat: 22.6800, lng: 113.9500 },
      airport: { id: 'air_szx', name: '선전 바오안 국제공항 (SZX)', code: 'SZX', lat: 22.6393, lng: 113.8107 }
    },
    guangzhou: {
      city: '광저우',
      origin: { id: 'org_guangzhou', name: '광저우 외곽 출고지', lat: 23.3000, lng: 113.4500 },
      warehouse: { id: 'wh_guangzhou', name: '광저우 물류허브', lat: 23.3500, lng: 113.3000 },
      airport: { id: 'air_can', name: '광저우 바이윈 국제공항 (CAN)', code: 'CAN', lat: 23.3924, lng: 113.2988 }
    },
    osaka: {
      city: '오사카',
      origin: { id: 'org_osaka', name: '오사카 외곽 출고지', lat: 34.7800, lng: 135.7000 },
      warehouse: { id: 'wh_osaka', name: '오사카 물류센터', lat: 34.6800, lng: 135.5500 },
      airport: { id: 'air_kix', name: '간사이 국제공항 (KIX)', code: 'KIX', lat: 34.4347, lng: 135.2441 }
    },
    la: {
      city: 'LA',
      origin: { id: 'org_la', name: 'LA 외곽 출고지', lat: 34.0800, lng: -118.1500 },
      warehouse: { id: 'wh_la', name: '롱비치 물류허브', lat: 33.9500, lng: -118.2200 },
      airport: { id: 'air_lax', name: '로스앤젤레스 국제공항 (LAX)', code: 'LAX', lat: 33.9416, lng: -118.4085 }
    }
  };
  const OVERSEAS_KEYS = ['shenzhen', 'guangzhou', 'osaka', 'la'];

  /* ---------- 수학 유틸 ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function toRad(d) { return d * Math.PI / 180; }
  function toDeg(r) { return r * 180 / Math.PI; }
  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function haversineKm(a, b) {
    const lat1 = toRad(a[0]), lon1 = toRad(a[1]), lat2 = toRad(b[0]), lon2 = toRad(b[1]);
    const dLat = lat2 - lat1, dLon = lon2 - lon1;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }

  /* ---------- 폴리라인 단순화 (Ramer–Douglas–Peucker, 경도/위도 평면 기준) ---------- */
  function rdp(pts, tol) {
    if (pts.length <= 2) return pts.slice();
    const keep = new Array(pts.length).fill(false);
    keep[0] = keep[pts.length - 1] = true;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [s, e] = stack.pop();
      const ax = pts[s][1], ay = pts[s][0], bx = pts[e][1], by = pts[e][0];
      const dx = bx - ax, dy = by - ay;
      const den = Math.hypot(dx, dy) || 1e-12;
      let maxD = -1, idx = -1;
      for (let i = s + 1; i < e; i++) {
        const px = pts[i][1], py = pts[i][0];
        const d = Math.abs(dy * px - dx * py + bx * ay - by * ax) / den;
        if (d > maxD) { maxD = d; idx = i; }
      }
      if (maxD > tol && idx > s && idx < e) {
        keep[idx] = true;
        stack.push([s, idx], [idx, e]);
      }
    }
    const out = [];
    for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
    return out;
  }
  function simplifyCoords(coords, tol = 0.0006, maxPts = 260) {
    let out = rdp(coords, tol);
    if (out.length > maxPts) {
      const step = (out.length - 1) / (maxPts - 1);
      const sampled = [];
      for (let i = 0; i < maxPts; i++) sampled.push(out[Math.round(i * step)]);
      out = sampled;
    }
    return out;
  }

  /* ---------- Great Circle 항공 궤적 (구면 선형보간 + 날짜변경선 분할) ---------- */
  function greatCircleSegments(from, to, steps = 80) {
    const lat1 = toRad(from.lat), lon1 = toRad(from.lng);
    const lat2 = toRad(to.lat), lon2 = toRad(to.lng);
    const v1 = [Math.cos(lat1) * Math.cos(lon1), Math.cos(lat1) * Math.sin(lon1), Math.sin(lat1)];
    const v2 = [Math.cos(lat2) * Math.cos(lon2), Math.cos(lat2) * Math.sin(lon2), Math.sin(lat2)];
    const dot = clamp(v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2], -1, 1);
    const omega = Math.acos(dot);
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let x, y, z;
      if (omega < 1e-6) {
        x = v1[0] * (1 - t) + v2[0] * t;
        y = v1[1] * (1 - t) + v2[1] * t;
        z = v1[2] * (1 - t) + v2[2] * t;
      } else {
        const s1 = Math.sin((1 - t) * omega) / Math.sin(omega);
        const s2 = Math.sin(t * omega) / Math.sin(omega);
        x = s1 * v1[0] + s2 * v2[0];
        y = s1 * v1[1] + s2 * v2[1];
        z = s1 * v1[2] + s2 * v2[2];
      }
      const lat = toDeg(Math.atan2(z, Math.hypot(x, y)));
      let lon = toDeg(Math.atan2(y, x));
      pts.push([lat, lon]);
    }
    // 경도를 연속값으로 펼쳐 날짜변경선(±180°) 교차 시 세그먼트 분리
    const unwrapped = [[pts[0][0], pts[0][1]]];
    for (let i = 1; i < pts.length; i++) {
      let lon = pts[i][1];
      const prev = unwrapped[i - 1][1];
      while (lon - prev > 180) lon -= 360;
      while (lon - prev < -180) lon += 360;
      unwrapped.push([pts[i][0], lon]);
    }
    const segs = [];
    let cur = [unwrapped[0]];
    for (let i = 1; i < unwrapped.length; i++) {
      const a = unwrapped[i - 1], b = unwrapped[i];
      const boundaryA = Math.floor((a[1] + 180) / 360);
      const boundaryB = Math.floor((b[1] + 180) / 360);
      if (boundaryA !== boundaryB) {
        const boundary = boundaryB > boundaryA ? boundaryA * 360 + 180 : boundaryB * 360 + 180;
        const span = (b[1] - a[1]) || 1e-12;
        const f = clamp((boundary - a[1]) / span, 0, 1);
        const latC = a[0] + (b[0] - a[0]) * f;
        cur.push([latC, boundary]);
        if (cur.length >= 2) segs.push(cur);
        cur = [[latC, boundary === 180 ? -180 : 180]];
        cur.push([b[0], b[1] - (boundaryB > boundaryA ? 360 : -360)]);
      } else {
        cur.push([b[0], b[1] - boundaryB * 360]);
      }
    }
    if (cur.length >= 2) segs.push(cur);
    return segs.map((seg) => seg.map((p) => [Number(p[0].toFixed(5)), Number(p[1].toFixed(5))]));
  }

  /* ---------- 도로 경로: OSRM 우선 호출 + 사전계산 폴백 ---------- */
  function legKey(a, b) { return `${a.id}>${b.id}`; }

  function readOsrmCache() {
    try { return JSON.parse(localStorage.getItem(OSRM_CACHE_KEY) || '{}') || {}; }
    catch (err) { return {}; }
  }
  function writeOsrmCache(cache) {
    try { localStorage.setItem(OSRM_CACHE_KEY, JSON.stringify(cache)); } catch (err) { /* noop */ }
  }

  function precomputedLeg(key, a, b) {
    const pre = (window.DELIVERY_PRECOMPUTED || {})[key];
    if (pre && Array.isArray(pre.coords) && pre.coords.length > 1) {
      return { coords: pre.coords, km: pre.km || null, source: 'fallback' };
    }
    return { coords: [[a.lat, a.lng], [b.lat, b.lng]], km: haversineKm([a.lat, a.lng], [b.lat, b.lng]), source: 'waypoint' };
  }

  async function fetchOsrmLeg(key, a, b) {
    const cache = readOsrmCache();
    if (cache[key] && Array.isArray(cache[key].coords) && cache[key].coords.length > 1) {
      return { coords: cache[key].coords, km: cache[key].km || null, source: 'osrm', cached: true };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), OSRM_TIMEOUT_MS);
    try {
      const coordsStr = `${a.lng.toFixed(5)},${a.lat.toFixed(5)};${b.lng.toFixed(5)},${b.lat.toFixed(5)}`;
      const url = `${OSRM_BASE}${coordsStr}?overview=full&geometries=geojson`;
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const route = data && data.routes && data.routes[0];
      if (!data || data.code !== 'Ok' || !route || !route.geometry || !Array.isArray(route.geometry.coordinates)) {
        throw new Error('OSRM no route');
      }
      const coords = simplifyCoords(route.geometry.coordinates.map((c) => [c[1], c[0]]));
      if (coords.length < 2) throw new Error('OSRM empty geometry');
      const entry = { coords, km: route.distance / 1000 };
      const fresh = readOsrmCache();
      fresh[key] = entry;
      writeOsrmCache(fresh);
      return { coords, km: entry.km, source: 'osrm', cached: false };
    } catch (err) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------- 구간(leg) 구성 ---------- */
  function computeSegCum(seg) {
    const cum = [0];
    for (let i = 1; i < seg.length; i++) cum.push(cum[i - 1] + haversineKm(seg[i - 1], seg[i]));
    return cum;
  }

  function makeLeg(index, from, to, mode, segs, kmOverride, source, hoursKm) {
    if (!segs || !segs.length) segs = [[[from.lat, from.lng], [to.lat, to.lng]]];
    const segCums = segs.map(computeSegCum);
    let km = 0;
    for (const c of segCums) km += c[c.length - 1];
    if (!km || km < 0.01) km = kmOverride || haversineKm([from.lat, from.lng], [to.lat, to.lng]);
    /* v23: 구간 시간 비율(hours)은 사전계산 거리 기준으로 고정 → OSRM 실시간 응답과 무관하게
       도착 진행률(nodes[i].arriveProgress)이 항상 같아 단계별 정차 상태가 어긋나지 않습니다. */
    const shapeKm = Number(hoursKm) > 0 ? Number(hoursKm) : km;
    const hours = mode === 'plane' ? Math.max(1.6, shapeKm / 780) : Math.max(0.05, shapeKm / 45);
    return {
      index, fromId: from.id, toId: to.id, fromName: from.name, toName: to.name,
      mode, segs, segCums, km, hours, source: source || (mode === 'plane' ? 'great-circle' : 'waypoint'),
      pStart: 0, pEnd: 1
    };
  }

  /* ---------- 구간 내 위치/진행 폴리라인 분할 ---------- */
  function lastPoint(segs) {
    const s = segs[segs.length - 1];
    return s[s.length - 1];
  }
  function splitLeg(leg, t) {
    t = clamp(t, 0, 1);
    const total = leg.km || 1e-9;
    const target = t * total;
    const passed = [];
    const ahead = [];
    let acc = 0;
    let done = false;
    for (let s = 0; s < leg.segs.length; s++) {
      const seg = leg.segs[s];
      const cum = leg.segCums[s];
      const segKm = cum[cum.length - 1];
      if (done) { if (seg.length >= 2) ahead.push(seg); continue; }
      if (acc + segKm <= target + 1e-9) {
        if (seg.length >= 2) passed.push(seg);
        acc += segKm;
        continue;
      }
      let i = 1;
      while (i < seg.length && cum[i] < (target - acc)) i++;
      const lo = Math.max(0, i - 1);
      const hi = Math.min(seg.length - 1, i);
      const segTarget = clamp(target - acc, 0, segKm);
      const span = (cum[hi] - cum[lo]) || 1e-12;
      const f = clamp((segTarget - cum[lo]) / span, 0, 1);
      const pLo = seg[lo], pHi = seg[hi];
      const pos = [pLo[0] + (pHi[0] - pLo[0]) * f, pLo[1] + (pHi[1] - pLo[1]) * f];
      const pPart = seg.slice(0, lo + 1).concat([pos]);
      const aPart = [pos].concat(seg.slice(hi));
      if (pPart.length >= 2) passed.push(pPart);
      if (aPart.length >= 2) ahead.push(aPart);
      acc += segKm;
      done = true;
    }
    let pos;
    if (t >= 1) pos = lastPoint(leg.segs);
    else if (passed.length) pos = lastPoint(passed);
    else if (ahead.length) pos = ahead[0][0];
    else pos = [leg.segs[0][0][0], leg.segs[0][0][1]];
    return { pos, passed, ahead };
  }

  function locate(route, progress) {
    const p = clamp(progress, 0, 1);
    const legs = route.legs;
    let idx = legs.length - 1;
    for (let i = 0; i < legs.length; i++) {
      if (p <= legs[i].pEnd + 1e-9 || i === legs.length - 1) { idx = i; break; }
    }
    const leg = legs[idx];
    const span = (leg.pEnd - leg.pStart) || 1e-9;
    const t = clamp((p - leg.pStart) / span, 0, 1);
    const split = splitLeg(leg, t);
    return {
      legIndex: idx, t, leg, mode: leg.mode, pos: split.pos,
      passed: split.passed, ahead: split.ahead,
      kmTraveled: route.kmBefore[idx] + t * leg.km
    };
  }

  /* ---------- 주문별 경로 결정 ---------- */
  function pickDomesticCity(order) {
    const list = CATEGORY_ORIGINS[order.category] || Object.keys(DOM_CITIES);
    const h = hashStr(`${order.id}|${order.productId || order.name}|${order.category || ''}`);
    return list[h % list.length];
  }
  function pickOverseasCity(order) {
    const h = hashStr(`${order.id}|${order.productId || order.name}|overseas`);
    return OVERSEAS_KEYS[h % OVERSEAS_KEYS.length];
  }

  function mkNode(base, role, icon, desc) {
    return { id: base.id, name: base.name, lat: base.lat, lng: base.lng, role, icon, desc, arriveProgress: 0 };
  }

  /* v23: 경로 형태(거점·구간) 결정 — 네트워크 없이 동기적으로 계산
     (buildRoute의 OSRM 조회와 arrivalsFor의 진행률 계산이 같은 스펙을 공유) */
  function buildRouteSpec(order, destinationId) {
    const dest = getDestination(destinationId);
    const home = homeNode(dest);
    const isBoutique = order.platform === 'dept';
    const overseas = order.platform === 'alibana';
    const nodes = [];
    const rawLegs = []; // { from, to, mode }
    let cityLabel = '';

    if (isBoutique) {
      cityLabel = '청담';
      nodes.push(mkNode(LUX_BOUTIQUE, 'origin', '🏛️', '부티크 아틀리에 · 컨시어지 픽업'));
      nodes.push(mkNode(LUX_ATELIER, 'warehouse', '🎁', 'VIP 전용 기프트 포장'));
      nodes.push(mkNode({ ...dest.hub, name: `화이트글러브 전담 거점 (${dest.hub.name})` }, 'hub', '🤵', '전담 기사 인계 · 프리미엄 배송'));
      nodes.push(mkNode(home, 'home', '🏠', '최종 배송 완료'));
      rawLegs.push({ from: nodes[0], to: nodes[1], mode: 'truck' });
      rawLegs.push({ from: nodes[1], to: nodes[2], mode: 'truck' });
      rawLegs.push({ from: nodes[2], to: nodes[3], mode: 'truck' });
    } else if (overseas) {
      const cityKey = pickOverseasCity(order);
      const c = OVERSEAS[cityKey];
      cityLabel = c.city;
      nodes.push(mkNode(c.origin, 'origin', '🏭', '해외 출고지 · 상품 출고'));
      nodes.push(mkNode(c.warehouse, 'warehouse', '📦', '해외 물류창고 입고'));
      nodes.push(mkNode(c.airport, 'airport', '✈️', `${c.city} ${c.airport.code} · 항공기 탑재`));
      nodes.push(mkNode(ICN, 'airport', '🛃', 'ICN · 통관 후 국내 배송 전환'));
      nodes.push(mkNode(dest.hub, 'hub', '🏢', '국내 지역 허브 도착'));
      nodes.push(mkNode(home, 'home', '🏠', '최종 배송 완료'));
      rawLegs.push({ from: nodes[0], to: nodes[1], mode: 'truck' });
      rawLegs.push({ from: nodes[1], to: nodes[2], mode: 'truck' });
      rawLegs.push({ from: nodes[2], to: nodes[3], mode: 'plane' });
      rawLegs.push({ from: nodes[3], to: nodes[4], mode: 'truck' });
      rawLegs.push({ from: nodes[4], to: nodes[5], mode: 'truck' });
    } else {
      const cityKey = pickDomesticCity(order);
      const c = DOM_CITIES[cityKey];
      cityLabel = c.city;
      nodes.push(mkNode(c.origin, 'origin', '🏭', '도시 외곽 출고지 · 상품 출고'));
      nodes.push(mkNode(c.warehouse, 'warehouse', '📦', '대형 물류창고 입고'));
      nodes.push(mkNode(c.mainHub, 'hub', '🏢', '메인 허브 터미널 도착'));
      nodes.push(mkNode(dest.hub, 'hub', '🏢', '지역 서브허브 도착'));
      nodes.push(mkNode(home, 'home', '🏠', '최종 배송 완료'));
      rawLegs.push({ from: nodes[0], to: nodes[1], mode: 'truck' });
      rawLegs.push({ from: nodes[1], to: nodes[2], mode: 'truck' });
      rawLegs.push({ from: nodes[2], to: nodes[3], mode: 'truck' });
      rawLegs.push({ from: nodes[3], to: nodes[4], mode: 'truck' });
    }
    const type = isBoutique ? 'boutique' : overseas ? 'overseas' : 'domestic';
    return { type, isBoutique, overseas, dest, cityLabel, nodes, rawLegs };
  }

  /* v23: 구간 시간 비율 계산용 거리 — 모든 트럭 구간은 사전계산 거리(DELIVERY_PRECOMPUTED)로 고정,
     항공 구간은 대권 궤적 합과 동일한 결정적 거리. */
  function shapeKmForLeg(leg) {
    if (leg.mode === 'plane') {
      const segs = greatCircleSegments(leg.from, leg.to, 80);
      let km = 0;
      for (const seg of segs) {
        const cum = computeSegCum(seg);
        km += cum[cum.length - 1];
      }
      return km > 0 ? km : haversineKm([leg.from.lat, leg.from.lng], [leg.to.lat, leg.to.lng]);
    }
    const key = legKey(leg.from, leg.to);
    const pre = (window.DELIVERY_PRECOMPUTED || {})[key];
    if (pre && Number(pre.km) > 0) return Number(pre.km);
    return haversineKm([leg.from.lat, leg.from.lng], [leg.to.lat, leg.to.lng]);
  }

  /* v23: 거점 도착 진행률 배열 [0, ..., 1] — route.nodes[i].arriveProgress와 항상 동일 */
  function arrivalsFor(order, destinationId) {
    const spec = buildRouteSpec(order, destinationId);
    const hours = spec.rawLegs.map((leg) => {
      const km = shapeKmForLeg(leg);
      return leg.mode === 'plane' ? Math.max(1.6, km / 780) : Math.max(0.05, km / 45);
    });
    const total = hours.reduce((s, h) => s + h, 0) || 1;
    const arrivals = [0];
    let acc = 0;
    for (let i = 0; i < hours.length; i++) {
      acc += hours[i];
      arrivals.push(i === hours.length - 1 ? 1 : acc / total);
    }
    return arrivals;
  }

  async function buildRoute(order, destinationId) {
    const spec = buildRouteSpec(order, destinationId);
    const { dest, isBoutique, overseas, cityLabel, nodes, rawLegs } = spec;
    const legs = [];
    let osrmDown = false;
    let osrmLive = 0;
    for (let i = 0; i < rawLegs.length; i++) {
      const { from, to, mode } = rawLegs[i];
      if (mode === 'plane') {
        const segs = greatCircleSegments(from, to, 80);
        legs.push(makeLeg(i, from, to, 'plane', segs, null, 'great-circle'));
        continue;
      }
      const key = legKey(from, to);
      let res = null;
      if (!osrmDown) {
        res = await fetchOsrmLeg(key, from, to);
        if (!res) {
          /* 공개 OSRM 서버 일시 혼잡(429 등) 대비 0.5초 후 1회 재시도 */
          await new Promise((r) => setTimeout(r, 500));
          res = await fetchOsrmLeg(key, from, to);
        }
        if (res) { osrmLive += res.source === 'osrm' ? 1 : 0; }
        else { osrmDown = true; }
      }
      if (!res) res = precomputedLeg(key, from, to);
      /* v23: 구간 시간 비율은 사전계산 거리(고정) 기준 → arrivalsFor와 1:1 일치 */
      legs.push(makeLeg(i, from, to, mode, [res.coords], res.km, res.source, shapeKmForLeg({ from, to, mode })));
    }

    const totalHours = legs.reduce((s, l) => s + l.hours, 0) || 1;
    const kmBefore = [];
    let accH = 0, accKm = 0;
    for (let i = 0; i < legs.length; i++) {
      const l = legs[i];
      l.pStart = i === 0 ? 0 : legs[i - 1].pEnd;
      accH += l.hours;
      l.pEnd = i === legs.length - 1 ? 1 : accH / totalHours;
      kmBefore.push(accKm);
      accKm += l.km;
    }
    nodes[0].arriveProgress = 0;
    for (let i = 1; i < nodes.length; i++) nodes[i].arriveProgress = legs[i - 1].pEnd;

    const sources = legs.map((l) => l.source);
    return {
      type: spec.type,
      orderId: order.id,
      cityLabel,
      destination: dest,
      nodes, legs, kmBefore,
      totalKm: accKm,
      totalHours,
      osrmLive,
      osrmFallback: sources.filter((s) => s === 'fallback' || s === 'waypoint').length,
      sources
    };
  }

  /* ============================================================
     v23: 단계별 정차(대기) 시간 — 주문 ID 기준 랜덤 고정 배정 · localStorage 유지
       · 최초 배송 업체(발송지/출고지/집하처): 10분 ~ 5시간  (600 ~ 18,000초)
       · 물류허브(허브/간선터미널/물류창고/공항): 2시간 ~ 12시간 (7,200 ~ 43,200초)
       · 지역거점(배달캠프/서브터미널/대리점): 1시간 ~ 4시간 (3,600 ~ 14,400초)
     정차 시간은 '시뮬레이션 초' 기준이며 배속(1x/5x/20x)에 비례해 줄어듭니다.
     하단 이동 구간 총 시간(1x)은 기존 30초의 0.05배 = 600초.
     ============================================================ */
  const SPEED_SCALE = 0.05;
  const LEGACY_BASE_MS = 30000;
  const MOVE_BASE_MS = Math.round(LEGACY_BASE_MS / SPEED_SCALE); // 600,000ms (10분)
  const DWELL_RANGES = {
    sender:   { min: 600,   max: 18000, label: '최초 배송 업체' },
    hub:      { min: 7200,  max: 43200, label: '물류허브' },
    regional: { min: 3600,  max: 14400, label: '지역거점' }
  };
  const DWELL_GROUPS_BY_TYPE = {
    domestic: ['sender', 'hub', 'hub', 'regional'],
    overseas: ['sender', 'hub', 'hub', 'hub', 'regional'],
    boutique: ['sender', 'hub', 'regional']
  };

  function dwellGroupsForOrder(order) {
    const type = !order ? 'domestic' : order.platform === 'dept' ? 'boutique' : order.platform === 'alibana' ? 'overseas' : 'domestic';
    return DWELL_GROUPS_BY_TYPE[type] || DWELL_GROUPS_BY_TYPE.domestic;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* 주문 ID 기반 결정적 랜덤 배정 — 같은 주문은 항상 같은 정차 시간(새로고침 후에도 유지) */
  function assignDwells(order) {
    const groups = dwellGroupsForOrder(order);
    const seedStr = `${(order && order.id) || ''}|${(order && (order.productId || order.name)) || ''}|dwell-v23`;
    const rng = mulberry32(hashStr(seedStr));
    return groups.map((g) => {
      const r = DWELL_RANGES[g];
      return r.min + Math.floor(rng() * (r.max - r.min + 1));
    });
  }

  /* v23: 주문 생성 시 초기 배송 상태(정차 시간 포함) */
  function createDelivery(order, destinationId, moveBaseMs) {
    const dwells = assignDwells(order);
    const arrivals = arrivalsFor(order, destinationId);
    return {
      progress: 0, at: Date.now(), speed: 1,
      dwells, dwellIdx: 0, dwellLeft: Number(dwells[0]) || 0,
      arrivals, arrivalDest: destinationId || '',
      moveBaseMs: Number(moveBaseMs) > 0 ? Number(moveBaseMs) : MOVE_BASE_MS
    };
  }

  function dwellStateValid(order, d, groups) {
    if (!Array.isArray(d.dwells) || d.dwells.length !== groups.length) return false;
    for (let i = 0; i < groups.length; i++) {
      const r = DWELL_RANGES[groups[i]];
      const v = Number(d.dwells[i]);
      if (!Number.isFinite(v) || v < r.min || v > r.max) return false;
    }
    return true;
  }

  /* 저장된 배송 상태에 v23 정차 필드를 보장(레거시 주문은 남은 거점부터 적용) */
  function ensureDwellState(order, d, destinationId, moveBaseMs) {
    const groups = dwellGroupsForOrder(order);
    if (!dwellStateValid(order, d, groups)) {
      d.dwells = assignDwells(order);
      const p = Number(d.progress) || 0;
      let k = 0;
      let arr = null;
      if (p > 1e-9 || d.dwellIdx !== undefined) {
        arr = arrivalsFor(order, destinationId);
        while (k < groups.length && p >= arr[k + 1] - 1e-9) k++;
      }
      if (k >= groups.length) { d.dwellIdx = groups.length; d.dwellLeft = 0; }
      else if (p > (arr ? arr[k] : 0) + 1e-9) { d.dwellIdx = k; d.dwellLeft = 0; }
      else { d.dwellIdx = k; d.dwellLeft = Number(d.dwells[k]); }
    } else {
      d.dwells = d.dwells.map((v) => Math.round(Number(v)));
    }
    if (!Number.isInteger(d.dwellIdx) || d.dwellIdx < 0 || d.dwellIdx > groups.length) d.dwellIdx = 0;
    if (typeof d.dwellLeft !== 'number' || !Number.isFinite(d.dwellLeft) || d.dwellLeft < 0) {
      d.dwellLeft = d.dwellIdx < groups.length ? Number(d.dwells[d.dwellIdx]) : 0;
    }
    const n = groups.length + 1;
    if (!Array.isArray(d.arrivals) || d.arrivals.length !== n || d.arrivalDest !== (destinationId || '') || Math.abs(d.arrivals[n - 1] - 1) > 1e-9) {
      d.arrivals = arrivalsFor(order, destinationId);
      d.arrivalDest = destinationId || '';
    }
    if (Number(d.progress) >= 1 - 1e-9) { d.progress = 1; d.done = true; d.dwellLeft = 0; d.dwellIdx = groups.length; }
    if (Number(moveBaseMs) > 0) d.moveBaseMs = Number(moveBaseMs);
    if (!(Number(d.moveBaseMs) > 0)) d.moveBaseMs = MOVE_BASE_MS;
    return d;
  }

  /* v23: 시간 진행 — ①현재 거점에 dwellLeft만큼 정차(이동 정지) → ②dwellLeft가 0이 되면 다음 거점까지 이동 →
     도착하면 새 거점의 정차 시간 배정 … 반복. 경과 시간 = 실제 경과 × 배속(speed). */
  function advanceDeliveryState(order, d, now, destinationId, moveBaseMs) {
    const baseMs = Number(moveBaseMs) > 0 ? Number(moveBaseMs) : MOVE_BASE_MS;
    const prevAt = Number(d.at) || now;
    ensureDwellState(order, d, destinationId, baseMs);
    const dt = Math.max(0, now - prevAt);
    d.at = now;
    if (d.done || d.progress >= 1 - 1e-9) { d.progress = 1; d.done = true; return d.progress; }
    let sim = dt * (Number(d.speed) || 1) / 1000; // 시뮬레이션 초
    const moveSimSec = baseMs / 1000;
    const arrivals = d.arrivals;
    const lastIdx = arrivals.length - 1;
    let guard = 0;
    while (sim > 1e-9 && guard++ < 64) {
      if (d.dwellIdx >= lastIdx) break;
      /* 1) 정차 대기: dwellLeft가 0이 될 때까지 차량은 현재 거점에 머뭅니다 */
      if (d.dwellLeft > 1e-9) {
        const use = Math.min(sim, d.dwellLeft);
        d.dwellLeft = Math.max(0, d.dwellLeft - use);
        sim -= use;
        if (d.dwellLeft > 1e-9 || sim <= 1e-9) break;
      }
      /* 2) 다음 거점까지 이동 */
      const nextArr = arrivals[Math.min(d.dwellIdx + 1, lastIdx)];
      const span = Math.max(0, nextArr - d.progress);
      const simToNext = span * moveSimSec;
      if (sim < simToNext - 1e-12) {
        d.progress = Math.min(nextArr, d.progress + sim / moveSimSec);
        sim = 0;
        break;
      }
      d.progress = nextArr;
      sim -= simToNext;
      const arrivedIdx = d.dwellIdx + 1;
      if (arrivedIdx >= lastIdx) { d.progress = 1; d.done = true; break; }
      d.dwellIdx = arrivedIdx;
      d.dwellLeft = Number(d.dwells[arrivedIdx]) || 0;
    }
    if (d.progress >= 1 - 1e-9) { d.progress = 1; d.done = true; d.dwellLeft = 0; d.dwellIdx = lastIdx; }
    return d.progress;
  }

  function isDwelling(d) {
    if (!d || d.done || Number(d.progress) >= 1 - 1e-9) return false;
    if (!Array.isArray(d.dwells) || !(d.dwellIdx >= 0 && d.dwellIdx < d.dwells.length)) return false;
    return Number(d.dwellLeft) > 1e-6;
  }

  /* 남은 정차 시간 표기: 1시간 이상 'O시간 O분', 1분 이상 'O분 O초', 그 외 'O초' */
  function formatDwellRemain(sec) {
    const s = Math.max(0, Math.ceil(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    if (h > 0) return `${h}시간 ${m}분`;
    if (m > 0) return `${m}분 ${ss}초`;
    return `${ss}초`;
  }

  /* ---------- 사전 계산 대상 구간 목록 (빌드 타임 스크립트용) ---------- */
  function listPrecomputeLegs() {
    const out = [];
    const seen = new Set();
    const add = (a, b) => {
      const key = legKey(a, b);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ key, a: [a.lat, a.lng], b: [b.lat, b.lng] });
    };
    const mainHubs = {};
    Object.keys(DOM_CITIES).forEach((k) => {
      const c = DOM_CITIES[k];
      add(c.origin, c.warehouse);
      add(c.warehouse, c.mainHub);
      mainHubs[c.mainHub.id] = c.mainHub;
    });
    DESTINATIONS.forEach((d) => {
      Object.keys(mainHubs).forEach((hid) => add(mainHubs[hid], d.hub));
      add(d.hub, homeNode(d));
      add(ICN, d.hub);
    });
    Object.keys(OVERSEAS).forEach((k) => {
      const c = OVERSEAS[k];
      add(c.origin, c.warehouse);
      add(c.warehouse, c.airport);
    });
    add(LUX_BOUTIQUE, LUX_ATELIER);
    DESTINATIONS.forEach((d) => add(LUX_ATELIER, d.hub));
    return out;
  }

  /* 배송 배속 옵션: 1x·5x 무료 / 20x는 보상형 광고 해금 후 이용 (v10) */
  const SPEEDS = [1, 5, 20];
  const FREE_SPEEDS = [1, 5];
  const REWARDED_SPEED = 20;

  window.DELIVERY = {
    DESTINATIONS, getDestination,
    DOM_CITIES, CATEGORY_ORIGINS, OVERSEAS, OVERSEAS_KEYS, ICN,
    LUX_BOUTIQUE, LUX_ATELIER,
    OSRM_BASE,
    SPEEDS, FREE_SPEEDS, REWARDED_SPEED,
    /* v23: 1x 이동 속도 = 기존의 0.05배(20배 느림) · 단계별 정차(대기) 시간 */
    SPEED_SCALE, LEGACY_BASE_MS, MOVE_BASE_MS,
    DWELL_RANGES, DWELL_GROUPS_BY_TYPE, dwellGroupsForOrder,
    assignDwells, createDelivery, ensureDwellState, advanceDeliveryState, isDwelling, formatDwellRemain,
    buildRouteSpec, arrivalsFor, shapeKmForLeg,
    hashStr, haversineKm, simplifyCoords, greatCircleSegments,
    buildRoute, locate, splitLeg, pickDomesticCity, pickOverseasCity,
    listPrecomputeLegs
  };
})();
