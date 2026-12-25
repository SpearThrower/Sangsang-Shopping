/* ============================================================
   상상 쇼핑 — 가상 배송 경로 · 실시간 지도 트래킹 엔진
   v25: 고정 가상 배송지 제거 · 사용자가 등록한 실제 주소(shippingAddress)의
     정확한 좌표([lat, lng])를 도착지로 사용합니다.
   - 국내 배송: 외곽 출고지 → 대형 물류창고 → 광역 메인 허브(곤지암/대전/옥천 중 최적)
     → 도착지 최근접 전국 지역거점(서브터미널, 전국 30곳) → 입력한 정확한 도착지
   - 해외 직배송(직구포트 등): 해외 출고지 → 해외 물류창고 → 출발 국제공항
     → (Great Circle 항공 궤적) → 인천국제공항 통관 → 도착지 최근접 지역거점 → 도착지
   - 도로 경로: OSRM 공개 라우팅 우선 호출(+ localStorage 캐시),
     실패/오프라인 시 사전 계산된 실제 도로 폴리라인 폴백(delivery-data.js)
   ============================================================ */
(function () {
  'use strict';

  const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving/';
  const OSRM_CACHE_KEY = 'imaginary-shopping-osrm-v1';
  const OSRM_TIMEOUT_MS = 2200;

  /* ---------- v25: 전국 물류 허브 · 지역거점(서브터미널) 30곳 — 실제 위경도 ---------- */
  const REGIONAL_HUBS = [
    { id: 'hub_gangnam', name: '서울 강남 물류센터', lat: 37.4900, lng: 127.0400, area: '서울' },
    { id: 'hub_seoul_gangseo', name: '서울 강서 물류센터', lat: 37.5580, lng: 126.8250, area: '서울' },
    { id: 'hub_seoul_dongbuk', name: '서울 동북 물류센터', lat: 37.5960, lng: 127.0620, area: '서울' },
    { id: 'hub_seoul_seobuk', name: '서울 서북 물류센터', lat: 37.5650, lng: 126.9100, area: '서울' },
    { id: 'hub_goyang', name: '경기 고양 물류센터', lat: 37.6580, lng: 126.8320, area: '경기' },
    { id: 'hub_seongnam', name: '경기 성남 물류센터', lat: 37.4200, lng: 127.1260, area: '경기' },
    { id: 'hub_suwon', name: '경기 남부(수원) 물류센터', lat: 37.2630, lng: 127.0280, area: '경기' },
    { id: 'hub_hwaseong', name: '경기 화성 물류센터', lat: 37.1990, lng: 126.8290, area: '경기' },
    { id: 'hub_incheon', name: '인천 물류센터', lat: 37.4560, lng: 126.7050, area: '인천' },
    { id: 'hub_gonjiam', name: '곤지암 허브 터미널', lat: 37.3500, lng: 127.3450, area: '경기' },
    { id: 'hub_daejeon', name: '대전 허브 터미널', lat: 36.4000, lng: 127.4000, area: '대전' },
    { id: 'hub_okcheon', name: '옥천 허브 터미널', lat: 36.3300, lng: 127.5700, area: '충북' },
    { id: 'hub_sejong', name: '세종 물류센터', lat: 36.4800, lng: 127.2890, area: '세종' },
    { id: 'hub_cheongju', name: '충북 청주 물류센터', lat: 36.6420, lng: 127.4890, area: '충북' },
    { id: 'hub_cheonan', name: '충남 천안 물류센터', lat: 36.8150, lng: 127.1130, area: '충남' },
    { id: 'hub_wonju', name: '강원 원주 물류센터', lat: 37.3420, lng: 127.9200, area: '강원' },
    { id: 'hub_chuncheon', name: '강원 춘천 물류센터', lat: 37.8810, lng: 127.7300, area: '강원' },
    { id: 'hub_gangneung', name: '강원 강릉 물류센터', lat: 37.7520, lng: 128.8760, area: '강원' },
    { id: 'hub_busan', name: '부산 사상 서브터미널', lat: 35.1650, lng: 128.9800, area: '부산' },
    { id: 'hub_busan_dongbu', name: '부산 동부 물류센터', lat: 35.1960, lng: 129.1800, area: '부산' },
    { id: 'hub_daegu', name: '대구 물류센터', lat: 35.8500, lng: 128.6000, area: '대구' },
    { id: 'hub_ulsan', name: '울산 물류센터', lat: 35.5380, lng: 129.3110, area: '울산' },
    { id: 'hub_gumi', name: '경북 구미 물류센터', lat: 36.1190, lng: 128.3440, area: '경북' },
    { id: 'hub_pohang', name: '경북 포항 물류센터', lat: 36.0190, lng: 129.3430, area: '경북' },
    { id: 'hub_changwon', name: '경남 창원 물류센터', lat: 35.2280, lng: 128.6810, area: '경남' },
    { id: 'hub_gimhae', name: '경남 김해 물류센터', lat: 35.2340, lng: 128.8890, area: '경남' },
    { id: 'hub_gwangju', name: '광주 물류센터', lat: 35.1600, lng: 126.8500, area: '광주' },
    { id: 'hub_jeonju', name: '전북 전주 물류센터', lat: 35.8240, lng: 127.1480, area: '전북' },
    { id: 'hub_suncheon', name: '전남 순천 물류센터', lat: 34.9500, lng: 127.4870, area: '전남' },
    { id: 'hub_jeju', name: '제주 물류센터', lat: 33.4890, lng: 126.4930, area: '제주' }
  ];
  const MAIN_HUB_IDS = ['hub_gonjiam', 'hub_daejeon', 'hub_okcheon'];
  const MAIN_HUBS = MAIN_HUB_IDS.map((id) => REGIONAL_HUBS.find((h) => h.id === id));
  const HUB_MERGE_KM = 8;

  /* ---------- v25: 도착지 정규화 — 사용자가 등록한 실제 배송지(객체)만 허용 ---------- */
  function normalizeDestination(dest) {
    if (!dest || typeof dest !== 'object') return null;
    const lat = Number(dest.lat), lng = Number(dest.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const roadAddress = String(dest.roadAddress || dest.label || '').trim();
    if (!roadAddress) return null;
    const detailAddress = String(dest.detailAddress || '').trim();
    const label = [roadAddress, detailAddress].filter(Boolean).join(' ');
    const sido = String(dest.sido || '').trim();
    const sigungu = String(dest.sigungu || '').trim();
    const short = String(dest.short || '').trim() || sigungu || roadAddress.split(/\s+/).slice(-2).join(' ');
    return {
      id: dest.id || `user_${lat.toFixed(5)}_${lng.toFixed(5)}`,
      label, short, roadAddress, jibunAddress: dest.jibunAddress || '', detailAddress,
      zonecode: dest.zonecode || '', sido, sigungu, lat, lng
    };
  }
  function getDestination(dest) { return normalizeDestination(dest); }

  /* v25: 시·군·구/시·도 대표좌표 폴백 (지오코딩 실패 시에만 사용) */
  const SIGUNGU_CENTERS = {
    '강남구': [37.4979, 127.0276], '송파구': [37.5145, 127.1059], '마포구': [37.5663, 126.9019],
    '강서구': [37.5509, 126.8495], '노원구': [37.6542, 127.0568], '성동구': [37.5633, 127.0371],
    '해운대구': [35.1631, 129.1638], '부산진구': [35.1629, 129.0532], '수영구': [35.1459, 129.1132],
    '사상구': [35.1526, 128.9911], '동래구': [35.2045, 129.0838], '강릉시': [37.7519, 128.8761],
    '원주시': [37.3422, 127.9202], '춘천시': [37.8813, 127.7300], '청주시': [36.6424, 127.4890],
    '천안시': [36.8151, 127.1139], '전주시': [35.8242, 127.1480], '순천시': [34.9506, 127.4872],
    '창원시': [35.2281, 128.6811], '김해시': [35.2342, 128.8895], '구미시': [36.1195, 128.3446],
    '포항시': [36.0190, 129.3435], '제주시': [33.4996, 126.5312], '수원시': [37.2636, 127.0286],
    '성남시': [37.4200, 127.1267], '고양시': [37.6584, 126.8320]
  };
  const CITY_CENTERS = {
    '서울': [37.5665, 126.9780], '부산': [35.1796, 129.0756], '대구': [35.8714, 128.6014],
    '인천': [37.4563, 126.7052], '광주': [35.1595, 126.8526], '대전': [36.3504, 127.3845],
    '울산': [35.5384, 129.3114], '세종': [36.4800, 127.2890], '경기': [37.4138, 127.5183],
    '강원': [37.8228, 128.1555], '충북': [36.6357, 127.4917], '충남': [36.5184, 126.8000],
    '전북': [35.7175, 127.1530], '전남': [34.8679, 126.9910], '경북': [36.4919, 128.8889],
    '경남': [35.2377, 128.6924], '제주': [33.4996, 126.5312]
  };
  function fallbackCenterFor(addr) {
    const sigungu = String((addr && addr.sigungu) || '').trim();
    const sido = String((addr && addr.sido) || '').trim();
    const road = String((addr && addr.roadAddress) || '');
    if (sigungu && SIGUNGU_CENTERS[sigungu]) return { lat: SIGUNGU_CENTERS[sigungu][0], lng: SIGUNGU_CENTERS[sigungu][1], label: sigungu };
    const hub = REGIONAL_HUBS.find((h) => sigungu && h.name.includes(sigungu.replace(/(특별시|광역시|특별자치시|시|군|구)$/, '')));
    if (hub) return { lat: hub.lat, lng: hub.lng, label: hub.name };
    for (const key of Object.keys(CITY_CENTERS)) {
      if (sido.includes(key) || road.includes(key + ' ')) return { lat: CITY_CENTERS[key][0], lng: CITY_CENTERS[key][1], label: key };
    }
    for (const key of Object.keys(CITY_CENTERS)) {
      if (road.includes(key)) return { lat: CITY_CENTERS[key][0], lng: CITY_CENTERS[key][1], label: key };
    }
    return { lat: 36.5, lng: 127.5, label: '' };
  }

  /* ---------- 국내 출고지 5곳 (카테고리별 + 주문 해시로 선택) ---------- */
  const HUB_GONJIAM = REGIONAL_HUBS.find((h) => h.id === 'hub_gonjiam');
  const HUB_DAEJEON = REGIONAL_HUBS.find((h) => h.id === 'hub_daejeon');
  const HUB_OKCHEON = REGIONAL_HUBS.find((h) => h.id === 'hub_okcheon');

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

  /* ---------- 해외 직배송 11개국 15개 국제공항 (v37) ----------
     · 공항 좌표: OurAirports 공개 데이터의 실제 위경도
     · 납품업체(출발지)·물류창고: 고정 좌표 없이 주문마다 공항 기준 '육지 방향 섹터'(방위각+반경) 안에서
       면적 균등 랜덤 생성 → 바다·강·호수가 아닌 실제 육지 외곽 산업/물류 권역에만 위치
       (각 섹터는 Natural Earth 50m·10m 육지 + 10m 호수 폴리곤으로 0.5°×0.5km 격자 전수 검증: 수역 0건)
     · 생성 결과는 order.delivery.overseas에 저장 → 재방문·새로고침 후에도 같은 납품업체·물류창고 유지 */
  const OVERSEAS_HUBS = [
    {
      id: 'pvg', countryCode: 'CN', country: '중국', city: '상하이', region: '장강삼각주',
      airport: { id: 'air_pvg', name: '상하이 푸둥 국제공항 (PVG)', code: 'PVG', lat: 31.1434, lng: 121.8050 },
      supplierNames: ['상하이 외곽 납품업체', '장강삼각주 산업단지 납품업체', '쑤저우·자싱 외곽 납품업체'],
      warehouseNames: ['장강삼각주 물류센터', '상하이 외곽 물류허브', '푸둥 외곽 물류창고'],
      originSector: { angle: [225, 295], radius: [26, 55] }, warehouseSector: { angle: [215, 295], radius: [10, 24] }
    },
    {
      id: 'szx', countryCode: 'CN', country: '중국', city: '선전', region: '주강삼각주',
      airport: { id: 'air_szx', name: '선전 바오안 국제공항 (SZX)', code: 'SZX', lat: 22.639474, lng: 113.803262 },
      supplierNames: ['선전 외곽 납품업체', '둥관 외곽 납품업체', '주강삼각주 산업단지 납품업체'],
      warehouseNames: ['선전 외곽 물류센터', '주강삼각주 물류허브', '둥관 물류창고'],
      originSector: { angle: [20, 85], radius: [16, 52] }, warehouseSector: { angle: [10, 85], radius: [6, 22] }
    },
    {
      id: 'tao', countryCode: 'CN', country: '중국', city: '칭다오', region: '산둥',
      airport: { id: 'air_tao', name: '칭다오 자오둥 국제공항 (TAO)', code: 'TAO', lat: 36.361953, lng: 120.088171 },
      supplierNames: ['칭다오 외곽 납품업체', '산둥 산업단지 납품업체', '자오저우 외곽 납품업체'],
      warehouseNames: ['산둥 물류센터', '칭다오 외곽 물류허브', '자오저우 물류창고'],
      originSector: { angle: [195, 330], radius: [20, 55] }, warehouseSector: { angle: [200, 325], radius: [7, 22] }
    },
    {
      id: 'nrt', countryCode: 'JP', country: '일본', city: '도쿄', region: '간토',
      airport: { id: 'air_nrt', name: '도쿄 나리타 국제공항 (NRT)', code: 'NRT', lat: 35.76858, lng: 140.388714 },
      supplierNames: ['나리타 외곽 납품업체', '지바 외곽 납품업체', '간토 산업단지 납품업체'],
      warehouseNames: ['간토 물류센터', '지바 외곽 물류허브', '나리타 물류창고'],
      originSector: { angle: [190, 222], radius: [16, 50] }, warehouseSector: { angle: [195, 220], radius: [6, 21] }
    },
    {
      id: 'kix', countryCode: 'JP', country: '일본', city: '오사카', region: '간사이',
      airport: { id: 'air_kix', name: '오사카 간사이 국제공항 (KIX)', code: 'KIX', lat: 34.427299, lng: 135.244003 },
      supplierNames: ['간사이 외곽 납품업체', '오사카 외곽 납품업체', '와카야마 외곽 납품업체'],
      warehouseNames: ['간사이 물류센터', '한난 외곽 물류허브', '오사카 남부 물류창고'],
      originSector: { angle: [70, 150], radius: [18, 50] }, warehouseSector: { angle: [95, 145], radius: [9, 20] }
    },
    {
      id: 'lax', countryCode: 'US', country: '미국', city: '로스앤젤레스', region: '캘리포니아 남부',
      airport: { id: 'air_lax', name: '로스앤젤레스 국제공항 (LAX)', code: 'LAX', lat: 33.942501, lng: -118.407997 },
      supplierNames: ['LA 외곽 납품업체', '인랜드 엠파이어 납품업체', '캘리포니아 남부 납품업체'],
      warehouseNames: ['LA 외곽 물류센터', '롱비치 외곽 물류허브', '인랜드 엠파이어 물류창고'],
      originSector: { angle: [30, 120], radius: [18, 60] }, warehouseSector: { angle: [35, 115], radius: [6, 24] }
    },
    {
      id: 'jfk', countryCode: 'US', country: '미국', city: '뉴욕', region: '뉴욕주',
      airport: { id: 'air_jfk', name: '뉴욕 JFK 국제공항 (JFK)', code: 'JFK', lat: 40.639447, lng: -73.779317 },
      supplierNames: ['롱아일랜드 외곽 납품업체', '뉴욕 외곽 납품업체', '나소 카운티 납품업체'],
      warehouseNames: ['롱아일랜드 물류센터', '뉴욕 외곽 물류허브', '나소 물류창고'],
      originSector: { angle: [55, 78], radius: [16, 50] }, warehouseSector: { angle: [50, 80], radius: [6, 22] }
    },
    {
      id: 'fra', countryCode: 'DE', country: '독일', city: '프랑크푸르트', region: '헤센',
      airport: { id: 'air_fra', name: '프랑크푸르트 국제공항 (FRA)', code: 'FRA', lat: 50.026706, lng: 8.55835 },
      supplierNames: ['프랑크푸르트 외곽 납품업체', '헤센 산업단지 납품업체', '라인마인 외곽 납품업체'],
      warehouseNames: ['헤센 물류센터', '라인마인 물류허브', '프랑크푸르트 외곽 물류창고'],
      originSector: { angle: [200, 300], radius: [18, 55] }, warehouseSector: { angle: [210, 295], radius: [7, 22] }
    },
    {
      id: 'cdg', countryCode: 'FR', country: '프랑스', city: '파리', region: '일드프랑스',
      airport: { id: 'air_cdg', name: '파리 샤를드골 국제공항 (CDG)', code: 'CDG', lat: 49.00896, lng: 2.554117 },
      supplierNames: ['파리 외곽 납품업체', '일드프랑스 산업단지 납품업체', '마른 계곡 납품업체'],
      warehouseNames: ['일드프랑스 물류센터', '파리 외곽 물류허브', '샤를드골 물류창고'],
      originSector: { angle: [30, 120], radius: [18, 55] }, warehouseSector: { angle: [40, 115], radius: [6, 22] }
    },
    {
      id: 'mxp', countryCode: 'IT', country: '이탈리아', city: '밀라노', region: '롬바르디아',
      airport: { id: 'air_mxp', name: '밀라노 말펜사 국제공항 (MXP)', code: 'MXP', lat: 45.6306, lng: 8.72811 },
      supplierNames: ['밀라노 외곽 납품업체', '롬바르디아 산업단지 납품업체', '노바라 외곽 납품업체'],
      warehouseNames: ['롬바르디아 물류센터', '밀라노 외곽 물류허브', '말펜사 물류창고'],
      originSector: { angle: [175, 250], radius: [18, 55] }, warehouseSector: { angle: [180, 245], radius: [6, 22] }
    },
    {
      id: 'lhr', countryCode: 'GB', country: '영국', city: '런던', region: '템스밸리',
      airport: { id: 'air_lhr', name: '런던 히드로 공항 (LHR)', code: 'LHR', lat: 51.470748, lng: -0.459909 },
      supplierNames: ['런던 외곽 납품업체', '템스밸리 납품업체', '버크셔 외곽 납품업체'],
      warehouseNames: ['템스밸리 물류센터', '런던 서부 물류허브', '히드로 물류창고'],
      originSector: { angle: [215, 300], radius: [18, 55] }, warehouseSector: { angle: [220, 295], radius: [6, 22] }
    },
    {
      id: 'sgn', countryCode: 'VN', country: '베트남', city: '호치민', region: '동남부',
      airport: { id: 'air_sgn', name: '호치민 탄손녓 국제공항 (SGN)', code: 'SGN', lat: 10.8188, lng: 106.652 },
      supplierNames: ['호치민 외곽 납품업체', '동나이 산업단지 납품업체', '빈즈엉 외곽 납품업체'],
      warehouseNames: ['동남부 물류센터', '호치민 외곽 물류허브', '동나이 물류창고'],
      originSector: { angle: [15, 95], radius: [16, 50] }, warehouseSector: { angle: [20, 95], radius: [6, 22] }
    },
    {
      id: 'tpe', countryCode: 'TW', country: '대만', city: '타이베이', region: '타오위안',
      airport: { id: 'air_tpe', name: '타이베이 타오위안 국제공항 (TPE)', code: 'TPE', lat: 25.0777, lng: 121.233002 },
      supplierNames: ['타오위안 외곽 납품업체', '타이베이 외곽 납품업체', '신주 산업단지 납품업체'],
      warehouseNames: ['타오위안 물류센터', '타이베이 외곽 물류허브', '신주 물류창고'],
      originSector: { angle: [95, 215], radius: [14, 55] }, warehouseSector: { angle: [100, 210], radius: [6, 22] }
    },
    {
      id: 'ams', countryCode: 'NL', country: '네덜란드', city: '암스테르담', region: '노르트홀란트',
      airport: { id: 'air_ams', name: '암스테르담 스키폴 국제공항 (AMS)', code: 'AMS', lat: 52.308601, lng: 4.76389 },
      supplierNames: ['암스테르담 외곽 납품업체', '위트레흐트 산업단지 납품업체', '노르트홀란트 납품업체'],
      warehouseNames: ['노르트홀란트 물류센터', '암스테르담 외곽 물류허브', '스키폴 물류창고'],
      originSector: { angle: [120, 200], radius: [15, 50] }, warehouseSector: { angle: [120, 200], radius: [6, 22] }
    },
    {
      id: 'bkk', countryCode: 'TH', country: '태국', city: '방콕', region: '동부경제권',
      airport: { id: 'air_bkk', name: '방콕 수완나품 국제공항 (BKK)', code: 'BKK', lat: 13.6811, lng: 100.747002 },
      supplierNames: ['방콕 외곽 납품업체', '차청사오 납품업체', '파툼타니 산업단지 납품업체'],
      warehouseNames: ['방콕 동부 물류센터', '수완나품 물류허브', '차청사오 물류창고'],
      originSector: { angle: [0, 100], radius: [18, 55] }, warehouseSector: { angle: [0, 95], radius: [6, 22] }
    }
  ];
  const OVERSEAS = {};
  OVERSEAS_HUBS.forEach((h) => { OVERSEAS[h.id] = h; });
  const OVERSEAS_KEYS = OVERSEAS_HUBS.map((h) => h.id);
  const OVERSEAS_BY_COUNTRY = {};
  OVERSEAS_HUBS.forEach((h) => { (OVERSEAS_BY_COUNTRY[h.countryCode] = OVERSEAS_BY_COUNTRY[h.countryCode] || []).push(h); });
  const OVERSEAS_COUNTRY_ORDER = Object.keys(OVERSEAS_BY_COUNTRY);
  /* v37: 카테고리별 조달 국가 풀 — 상품 특성(테크·가전은 아시아/미국/독일, 패션은 이탈리아·프랑스·영국 …)과 다양성 반영 */
  const CATEGORY_OVERSEAS_POOLS = {
    '테크': ['CN', 'CN', 'VN', 'TW', 'JP', 'US', 'DE', 'NL', 'TH'],
    '가전': ['CN', 'JP', 'DE', 'US', 'TH', 'NL', 'IT'],
    '패션': ['IT', 'FR', 'GB', 'US', 'DE', 'JP', 'NL', 'CN'],
    '식품': ['JP', 'US', 'DE', 'FR', 'IT', 'GB', 'VN', 'TW', 'TH', 'NL'],
    '리빙': ['CN', 'DE', 'JP', 'US', 'GB', 'IT', 'FR', 'TW', 'TH', 'NL']
  };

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
  /* v37: 공항 기준 방위각(0=북, 90=동)·거리(km) 지점 → [lat, lng] (구면 지도 투영) */
  function destPoint(lat, lng, bearingDeg, distKm) {
    const R = 6371.0;
    const br = toRad(bearingDeg);
    const d = distKm / R;
    const lat1 = toRad(lat), lon1 = toRad(lng);
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(br));
    const lon2 = lon1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
    return [Number(toDeg(lat2).toFixed(5)), Number(toDeg(lon2).toFixed(5))];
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

  /* v37: OSRM 실패 시 부드러운 곡선 폴백 — 두 점을 잇는 2차 베지어 곡선(직선 길이의 12% 수직 오프셋, 방향은 키 해시로 고정) */
  function curvedFallbackCoords(a, b, key) {
    const lat1 = a.lat, lng1 = a.lng, lat2 = b.lat, lng2 = b.lng;
    const dLat = lat2 - lat1, dLng = lng2 - lng1;
    const len = Math.hypot(dLat, dLng) || 1e-9;
    const sign = (hashStr(String(key || '')) % 2) ? 1 : -1;
    const bend = sign * len * 0.12;
    const cx = (lat1 + lat2) / 2 + (-dLng / len) * bend;
    const cy = (lng1 + lng2) / 2 + (dLat / len) * bend;
    const pts = [];
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const la = u * u * lat1 + 2 * u * t * cx + t * t * lat2;
      const lo = u * u * lng1 + 2 * u * t * cy + t * t * lng2;
      pts.push([Number(la.toFixed(5)), Number(lo.toFixed(5))]);
    }
    return pts;
  }

  function precomputedLeg(key, a, b) {
    const pre = (window.DELIVERY_PRECOMPUTED || {})[key];
    if (pre && Array.isArray(pre.coords) && pre.coords.length > 1) {
      return { coords: pre.coords, km: pre.km || null, source: 'fallback' };
    }
    return { coords: curvedFallbackCoords(a, b, key), km: haversineKm([a.lat, a.lng], [b.lat, b.lng]), source: 'curve' };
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
  /* v37: 해외 직배송 랜덤 플랜 — 주문 시드(order.id·productId·createdAt)로 결정적 생성하고
     결과를 order.delivery.overseas에 고정 저장(재방문·새로고침 후 동일) */
  function pointInSector(airport, sector, rng) {
    const a0 = Number(sector.angle[0]), a1 = Number(sector.angle[1]);
    const r0 = Number(sector.radius[0]), r1 = Number(sector.radius[1]);
    const bearing = a0 + rng() * (a1 - a0);
    const dist = Math.sqrt(r0 * r0 + rng() * (r1 * r1 - r0 * r0)); // 면적 균등 샘플링
    return destPoint(airport.lat, airport.lng, bearing, dist);
  }

  function buildOverseasPlan(order) {
    const o = order || {};
    const seedStr = `${o.id || ''}|${o.productId || o.name || ''}|${o.createdAt || ''}|overseas-v37`;
    const rng = mulberry32(hashStr(seedStr));
    const pool = CATEGORY_OVERSEAS_POOLS[o.category] || OVERSEAS_COUNTRY_ORDER;
    const countryCode = pool[Math.floor(rng() * pool.length)] || OVERSEAS_COUNTRY_ORDER[0];
    const hubs = OVERSEAS_BY_COUNTRY[countryCode] || OVERSEAS_HUBS;
    const hub = hubs[Math.floor(rng() * hubs.length)] || OVERSEAS_HUBS[0];
    const oP = pointInSector(hub.airport, hub.originSector, rng);
    const wP = pointInSector(hub.airport, hub.warehouseSector, rng);
    const supplierName = hub.supplierNames[Math.floor(rng() * hub.supplierNames.length)];
    const warehouseName = hub.warehouseNames[Math.floor(rng() * hub.warehouseNames.length)];
    return {
      version: 'v37', hubId: hub.id, countryCode: hub.countryCode, country: hub.country, city: hub.city, region: hub.region,
      code: hub.airport.code, airportName: hub.airport.name,
      airport: { id: hub.airport.id, name: hub.airport.name, code: hub.airport.code, lat: hub.airport.lat, lng: hub.airport.lng },
      origin: { id: `org_${hub.id}_${oP[0].toFixed(4)}_${oP[1].toFixed(4)}`, name: supplierName, lat: oP[0], lng: oP[1] },
      warehouse: { id: `wh_${hub.id}_${wP[0].toFixed(4)}_${wP[1].toFixed(4)}`, name: warehouseName, lat: wP[0], lng: wP[1] }
    };
  }

  function resolveOverseasPlan(order) {
    const d = order && order.delivery;
    if (d && typeof d === 'object' && d.overseas && typeof d.overseas === 'object'
        && d.overseas.version === 'v37' && d.overseas.airport && d.overseas.origin && d.overseas.warehouse) {
      return d.overseas;
    }
    const plan = buildOverseasPlan(order);
    if (d && typeof d === 'object') d.overseas = plan;
    return plan;
  }

  function pickOverseasCity(order) {
    return resolveOverseasPlan(order).hubId;
  }

  function mkNode(base, role, icon, desc) {
    return { id: base.id, name: base.name, lat: base.lat, lng: base.lng, role, icon, desc, arriveProgress: 0 };
  }

  /* v25: 출고지 창고 ↔ 도착지 사이에서 우회가 가장 적은 광역 메인 허브 선택 */
  function pickMainHub(warehouse, dest) {
    let best = MAIN_HUBS[0], bestScore = Infinity;
    for (const h of MAIN_HUBS) {
      const score = haversineKm([warehouse.lat, warehouse.lng], [h.lat, h.lng]) + haversineKm([h.lat, h.lng], [dest.lat, dest.lng]);
      if (score < bestScore) { bestScore = score; best = h; }
    }
    return best;
  }

  /* v25: 도착지 좌표에서 Haversine 최단거리인 실제 지역거점(서브터미널) 선택.
     직전 허브(메인 허브·공항·아틀리에)와 8km 미만으로 겹치면 중복 경유하지 않도록 null. */
  function nearestRegionalHub(dest, avoidHub) {
    let best = null, bestKm = Infinity;
    for (const h of REGIONAL_HUBS) {
      const km = haversineKm([dest.lat, dest.lng], [h.lat, h.lng]);
      if (km < bestKm) { bestKm = km; best = h; }
    }
    if (!best) return null;
    if (avoidHub && haversineKm([avoidHub.lat, avoidHub.lng], [best.lat, best.lng]) < HUB_MERGE_KM) return null;
    return best;
  }

  /* v33: 직구포트(alibana) 주문은 항상 해외직구 배송 경로(해외 출고지 → 항공 → 인천공항 통관 → 국내 배송).
     주문에 routeType/overseas가 함께 저장된 경우도 동일하게 해외 경로로 처리해 정합성을 보장합니다. */
  function isOverseasOrder(order) {
    return !!order && (order.platform === 'alibana' || order.routeType === 'overseas' || order.overseas === true);
  }
  /* v23/v25: 경로 형태(거점·구간) 결정 — 네트워크 없이 동기적으로 계산
     (buildRoute의 OSRM 조회와 arrivalsFor의 진행률 계산이 같은 스펙을 공유)
     destination은 사용자가 등록한 shippingAddress 객체 { roadAddress, detailAddress, sido, sigungu, lat, lng } */
  function buildRouteSpec(order, destination) {
    const dest = normalizeDestination(destination);
    if (!dest) throw new Error('shipping address required');
    const home = { id: `home_${dest.lat.toFixed(5)}_${dest.lng.toFixed(5)}`, name: dest.label, lat: dest.lat, lng: dest.lng };
    const isBoutique = order.platform === 'dept';
    const overseas = isOverseasOrder(order);
    const nodes = [];
    const rawLegs = []; // { from, to, mode }
    let cityLabel = '';
    let mainHub = null, nearestHub = null;

    if (isBoutique) {
      cityLabel = '청담';
      nodes.push(mkNode(LUX_BOUTIQUE, 'origin', '🏛️', '부티크 아틀리에 · 컨시어지 픽업'));
      nodes.push(mkNode(LUX_ATELIER, 'warehouse', '🎁', 'VIP 전용 기프트 포장'));
      const wgHub = nearestRegionalHub(dest, LUX_ATELIER);
      if (wgHub) {
        nearestHub = wgHub;
        nodes.push(mkNode({ id: `wg_${wgHub.id}`, name: `화이트글러브 전담 거점 (${wgHub.name})`, lat: wgHub.lat, lng: wgHub.lng }, 'hub', '🤵', '전담 기사 인계 · 프리미엄 배송'));
      }
      nodes.push(mkNode(home, 'home', '🏠', '최종 배송 완료'));
      for (let i = 1; i < nodes.length; i++) rawLegs.push({ from: nodes[i - 1], to: nodes[i], mode: 'truck' });
    } else if (overseas) {
      const plan = resolveOverseasPlan(order);
      cityLabel = `${plan.country} ${plan.city}`;
      const originNode = { id: plan.origin.id, name: plan.origin.name, lat: plan.origin.lat, lng: plan.origin.lng };
      const warehouseNode = { id: plan.warehouse.id, name: plan.warehouse.name, lat: plan.warehouse.lat, lng: plan.warehouse.lng };
      const airportNode = { id: plan.airport.id, name: plan.airport.name, code: plan.airport.code, lat: plan.airport.lat, lng: plan.airport.lng };
      nodes.push(mkNode(originNode, 'origin', '🏭', `${plan.country} ${plan.city} 외곽 납품업체 · 상품 출고`));
      nodes.push(mkNode(warehouseNode, 'warehouse', '📦', `${plan.region} 외곽 물류창고 집하`));
      nodes.push(mkNode(airportNode, 'airport', '✈️', `${plan.code} · 항공기 탑재`));
      nodes.push(mkNode(ICN, 'airport', '🛃', 'ICN · 통관 후 국내 배송 전환'));
      const near = nearestRegionalHub(dest, ICN);
      if (near) {
        nearestHub = near;
        nodes.push(mkNode(near, 'hub', '🏬', '도착지 주변 지역거점 도착'));
      }
      nodes.push(mkNode(home, 'home', '🏠', '최종 배송 완료'));
      rawLegs.push({ from: nodes[0], to: nodes[1], mode: 'truck' });
      rawLegs.push({ from: nodes[1], to: nodes[2], mode: 'truck' });
      rawLegs.push({ from: nodes[2], to: nodes[3], mode: 'plane' });
      for (let i = 4; i < nodes.length; i++) rawLegs.push({ from: nodes[i - 1], to: nodes[i], mode: 'truck' });
    } else {
      const cityKey = pickDomesticCity(order);
      const c = DOM_CITIES[cityKey];
      cityLabel = c.city;
      mainHub = pickMainHub(c.warehouse, dest);
      const near = nearestRegionalHub(dest, mainHub);
      nodes.push(mkNode(c.origin, 'origin', '🏭', '도시 외곽 출고지 · 상품 출고'));
      nodes.push(mkNode(c.warehouse, 'warehouse', '📦', '대형 물류창고 입고'));
      nodes.push(mkNode(mainHub, 'hub', '🏢', '광역 메인 허브 터미널 도착'));
      if (near) {
        nearestHub = near;
        nodes.push(mkNode(near, 'hub', '🏬', '도착지 주변 지역거점 도착'));
      }
      nodes.push(mkNode(home, 'home', '🏠', '최종 배송 완료'));
      for (let i = 1; i < nodes.length; i++) rawLegs.push({ from: nodes[i - 1], to: nodes[i], mode: 'truck' });
    }
    const type = isBoutique ? 'boutique' : overseas ? 'overseas' : 'domestic';
    return { type, isBoutique, overseas, dest, cityLabel, nodes, rawLegs, mainHub, nearestHub };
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

  /* v23: 거점 도착 진행률 배열 [0, ..., 1] — route.nodes[i].arriveProgress와 항상 동일 (v25: 배송지 없으면 null) */
  function arrivalsFor(order, destination) {
    const dest = normalizeDestination(destination);
    if (!dest) return null;
    const spec = buildRouteSpec(order, dest);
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

  async function buildRoute(order, destination) {
    const spec = buildRouteSpec(order, destination);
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
      mainHub: spec.mainHub,
      nearestHub: spec.nearestHub,
      nodes, legs, kmBefore,
      totalKm: accKm,
      totalHours,
      osrmLive,
      osrmFallback: sources.filter((s) => s === 'fallback' || s === 'waypoint' || s === 'curve').length,
      sources
    };
  }

  /* ============================================================
     v23: 단계별 정차(대기) 시간 — 주문 ID 기준 랜덤 고정 배정 · localStorage 유지
       · 최초 배송 업체(발송지/출고지/집하처): 10분 ~ 5시간  (600 ~ 18,000초)
       · 물류허브(허브/간선터미널/물류창고/공항): 2시간 ~ 12시간 (7,200 ~ 43,200초)
       · 지역거점(배달캠프/서브터미널/대리점): 1시간 ~ 4시간 (3,600 ~ 14,400초)
     정차 시간은 '시뮬레이션 초' 기준이며 배속(1x/5x/20x)에 비례해 줄어듭니다.
     하단 이동 구간 총 시간(1x): v23 = 기존 30초의 0.05배(600초) → v28 = 차량 이동 속도 0.5배 추가 감속(기존 대비 0.025배 = 1,200초).
     ============================================================ */
  const SPEED_SCALE = 0.05;          // v23: 기존 대비 0.05배 속도
  const SPEED_SCALE_V28 = 0.025;     // v28: v23의 0.5배 속도(이동 소요 시간 2배)
  const LEGACY_BASE_MS = 30000;
  const MOVE_BASE_MS = Math.round(LEGACY_BASE_MS / SPEED_SCALE_V28); // 1,200,000ms (20분)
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

  /* v25: 배송지가 주어지면 실제 경로(구간 수)에 맞춰 정차 그룹을 정합니다.
     첫 구간 = 최초 배송 업체(sender), 마지막 구간 = 지역거점(regional), 중간 = 물류허브(hub). */
  function dwellGroupsForRouteSpec(spec) {
    const legs = spec.rawLegs.length;
    return spec.rawLegs.map((_, i) => (i === 0 ? 'sender' : i === legs - 1 ? 'regional' : 'hub'));
  }
  function dwellGroupsForOrder(order, destination) {
    const dest = normalizeDestination(destination);
    if (dest) {
      try { return dwellGroupsForRouteSpec(buildRouteSpec(order, dest)); }
      catch (err) { /* fall through */ }
    }
    const type = !order ? 'domestic' : order.platform === 'dept' ? 'boutique' : isOverseasOrder(order) ? 'overseas' : 'domestic';
    return DWELL_GROUPS_BY_TYPE[type] || DWELL_GROUPS_BY_TYPE.domestic;
  }
  function destKeyOf(destination) {
    const dest = normalizeDestination(destination);
    return dest ? dest.id : '';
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
  function assignDwells(order, destination) {
    const groups = dwellGroupsForOrder(order, destination);
    const seedStr = `${(order && order.id) || ''}|${(order && (order.productId || order.name)) || ''}|dwell-v23`;
    const rng = mulberry32(hashStr(seedStr));
    return groups.map((g) => {
      const r = DWELL_RANGES[g];
      return r.min + Math.floor(rng() * (r.max - r.min + 1));
    });
  }

  /* v23/v25: 주문 생성 시 초기 배송 상태(정차 시간 포함) — destination은 등록한 배송지 객체 */
  function createDelivery(order, destination, moveBaseMs) {
    const overseasPlan = isOverseasOrder(order) ? resolveOverseasPlan(order) : null;
    const dwells = assignDwells(order, destination);
    let arrivals = arrivalsFor(order, destination);
    if (!Array.isArray(arrivals) || arrivals.length !== dwells.length + 1) {
      arrivals = [0];
      for (let i = 1; i < dwells.length; i++) arrivals.push(i / dwells.length);
      arrivals.push(1);
    }
    const stateOut = {
      progress: 0, at: Date.now(), speed: 1,
      dwells, dwellIdx: 0, dwellLeft: Number(dwells[0]) || 0,
      arrivals, arrivalDest: destKeyOf(destination),
      moveBaseMs: Number(moveBaseMs) > 0 ? Number(moveBaseMs) : MOVE_BASE_MS
    };
    if (overseasPlan) stateOut.overseas = overseasPlan;
    return stateOut;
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

  /* 저장된 배송 상태에 v23 정차 필드를 보장(레거시 주문은 남은 거점부터 적용).
     v25: 배송지가 없으면(레거시) 기존 주문의 정차·진행률 배열을 그대로 유지합니다. */
  function ensureDwellState(order, d, destination, moveBaseMs) {
    const groups = dwellGroupsForOrder(order, destination);
    const destKey = destKeyOf(destination);
    const arr = arrivalsFor(order, destination);
    if (!dwellStateValid(order, d, groups)) {
      d.dwells = assignDwells(order, destination);
      const p = Number(d.progress) || 0;
      let k = 0;
      if (arr && (p > 1e-9 || d.dwellIdx !== undefined)) {
        while (k < groups.length && p >= arr[k + 1] - 1e-9) k++;
      }
      if (k >= groups.length) { d.dwellIdx = groups.length; d.dwellLeft = 0; }
      else if (arr && p > arr[k] + 1e-9) { d.dwellIdx = k; d.dwellLeft = 0; }
      else { d.dwellIdx = k; d.dwellLeft = Number(d.dwells[k]); }
    } else {
      d.dwells = d.dwells.map((v) => Math.round(Number(v)));
    }
    if (!Number.isInteger(d.dwellIdx) || d.dwellIdx < 0 || d.dwellIdx > groups.length) d.dwellIdx = 0;
    if (typeof d.dwellLeft !== 'number' || !Number.isFinite(d.dwellLeft) || d.dwellLeft < 0) {
      d.dwellLeft = d.dwellIdx < groups.length ? Number(d.dwells[d.dwellIdx]) : 0;
    }
    const n = groups.length + 1;
    if (arr && (!Array.isArray(d.arrivals) || d.arrivals.length !== n || d.arrivalDest !== destKey || Math.abs(d.arrivals[n - 1] - 1) > 1e-9)) {
      d.arrivals = arr;
      d.arrivalDest = destKey;
    }
    if (Number(d.progress) >= 1 - 1e-9) { d.progress = 1; d.done = true; d.dwellLeft = 0; d.dwellIdx = groups.length; }
    if (Number(moveBaseMs) > 0) d.moveBaseMs = Number(moveBaseMs);
    if (!(Number(d.moveBaseMs) > 0)) d.moveBaseMs = MOVE_BASE_MS;
    return d;
  }

  /* v23: 시간 진행 — ①현재 거점에 dwellLeft만큼 정차(이동 정지) → ②dwellLeft가 0이 되면 다음 거점까지 이동 →
     도착하면 새 거점의 정차 시간 배정 … 반복. 경과 시간 = 실제 경과 × 배속(speed). */
  function advanceDeliveryState(order, d, now, destination, moveBaseMs) {
    const baseMs = Number(moveBaseMs) > 0 ? Number(moveBaseMs) : MOVE_BASE_MS;
    const prevAt = Number(d.at) || now;
    ensureDwellState(order, d, destination, baseMs);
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
    Object.keys(DOM_CITIES).forEach((k) => {
      const c = DOM_CITIES[k];
      add(c.origin, c.warehouse);
      MAIN_HUBS.forEach((h) => add(c.warehouse, h));
    });
    /* v25: 전국 지역거점 ↔ 광역 메인 허브/공항/아틀리에 간선 구간 (동적 도착지 제외) */
    MAIN_HUBS.forEach((mh) => REGIONAL_HUBS.forEach((rh) => { if (mh.id !== rh.id) add(mh, rh); }));
    REGIONAL_HUBS.forEach((rh) => { add(ICN, rh); add(LUX_ATELIER, rh); });
    /* v37: 해외 직배송은 주문마다 외곽 납품업체·물류창고 좌표가 랜덤 생성되므로
       사전 계산 목록에서 제외(OSRM 실시간 조회 → 실패 시 곡선 폴백). 공항→ICN 구간은 대권 항로 */
    add(LUX_BOUTIQUE, LUX_ATELIER);
    return out;
  }

  /* 배송 배속 옵션: 1x·5x 무료 / 20x는 보상형 광고 해금 후 이용 (v10) */
  const SPEEDS = [1, 5, 20];
  const FREE_SPEEDS = [1, 5];
  const REWARDED_SPEED = 20;

  window.DELIVERY = {
    /* v25: 고정 가상 배송지(DESTINATIONS) 제거 — normalizeDestination(등록 배송지)만 사용 */
    normalizeDestination, getDestination, fallbackCenterFor,
    REGIONAL_HUBS, MAIN_HUBS, MAIN_HUB_IDS, HUB_MERGE_KM, SIGUNGU_CENTERS, CITY_CENTERS,
    pickMainHub, nearestRegionalHub,
    DOM_CITIES, CATEGORY_ORIGINS, OVERSEAS, OVERSEAS_KEYS, ICN,
    OVERSEAS_HUBS, OVERSEAS_BY_COUNTRY, OVERSEAS_COUNTRY_ORDER, CATEGORY_OVERSEAS_POOLS,
    destPoint, pointInSector, buildOverseasPlan, resolveOverseasPlan, curvedFallbackCoords,
    LUX_BOUTIQUE, LUX_ATELIER,
    OSRM_BASE,
    SPEEDS, FREE_SPEEDS, REWARDED_SPEED,
    /* v23: 1x 이동 속도 = 기존의 0.05배(20배 느림) · v28: 그 0.5배 추가 감속(0.025배) · 단계별 정차(대기) 시간 */
    SPEED_SCALE, SPEED_SCALE_V28, LEGACY_BASE_MS, MOVE_BASE_MS,
    DWELL_RANGES, DWELL_GROUPS_BY_TYPE, dwellGroupsForOrder, isOverseasOrder,
    assignDwells, createDelivery, ensureDwellState, advanceDeliveryState, isDwelling, formatDwellRemain,
    buildRouteSpec, arrivalsFor, shapeKmForLeg,
    hashStr, haversineKm, simplifyCoords, greatCircleSegments,
    buildRoute, locate, splitLeg, pickDomesticCity, pickOverseasCity,
    listPrecomputeLegs
  };
})();
