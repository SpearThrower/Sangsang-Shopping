/* ============================================================
   상상 쇼핑 — 가상 데이터 라이브러리
   (모든 쇼핑몰·브랜드·상품·직업·결제는 100% 가상 시뮬레이션입니다)
   ============================================================ */
(function () {
  'use strict';

  const num = (v) => Number(v).toLocaleString('ko-KR');
  const won = (v) => `${num(Math.round(v))}원`;
  const r100 = (v) => Math.max(100, Math.round(v / 100) * 100);

  /* ---------- 멀티 가상 쇼핑 플랫폼 ---------- */
  const PLATFORM_ORDER = ['coupbang', 'nava', '12st', 'otsinsa', 'alibana'];
  const PLATFORMS = {
    coupbang: {
      id: 'coupbang', name: '쿠빵', en: 'Coupbang', color: '#e11d48', soft: '#fff1f2', dark: '#9f1239',
      tagline: '내일 아침 가상배송', symbol: 'bun'
    },
    nava: {
      id: 'nava', name: '초록장터', en: 'Nava Shop', color: '#03c75a', soft: '#ecfdf3', dark: '#047857',
      tagline: '검색하면 다 나오는 장터', symbol: 'n'
    },
    '12st': {
      id: '12st', name: '12번지', en: '12st', color: '#f97316', soft: '#fff7ed', dark: '#c2410c',
      tagline: '오늘의 특가가 모이는 곳', symbol: '12'
    },
    otsinsa: {
      id: 'otsinsa', name: '옷신사', en: 'Otsinsa', color: '#111827', soft: '#f3f4f6', dark: '#111827',
      tagline: '패션에 진심인 신사', symbol: 'hanger'
    },
    alibana: {
      id: 'alibana', name: '알리바나', en: 'Alibana', color: '#f59e0b', soft: '#fffbeb', dark: '#b45309',
      tagline: '신상이 매일 쏟아지는 글로벌', symbol: 'star'
    },
    dept: {
      id: 'dept', name: '메종 상상 백화점', en: 'Maison Sangsang', color: '#c8a253', soft: '#fbf6e9', dark: '#6b5322',
      tagline: 'VIP 살롱 · 백화점', symbol: 'dept'
    }
  };

  /* 자체 제작 심플 SVG 로고 심볼 (실제 브랜드 로고와 무관) */
  function platformLogoSvg(id, size = 22) {
    const p = PLATFORMS[id];
    const c = p ? p.color : '#111827';
    let inner = '';
    if (id === 'coupbang') {
      inner = `<path d="M10.5 18.6a7.8 7.8 0 1 1 2.8 5.9" stroke="#fff" stroke-width="3.1" fill="none" stroke-linecap="round"/>
               <circle cx="18.2" cy="17.2" r="2.5" fill="#fff"/>`;
    } else if (id === 'nava') {
      inner = `<path d="M10.5 24V10.2L23.3 24V10.2" stroke="#fff" stroke-width="3.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
               <path d="M24 7.5c-3.6.2-5.6 1.8-6 4.9 3.3.3 5.4-1.3 6-4.9z" fill="#fff"/>`;
    } else if (id === '12st') {
      inner = `<text x="17" y="23.4" text-anchor="middle" font-family="Pretendard Variable, Arial, sans-serif" font-size="14.5" font-weight="800" fill="#fff">12</text>`;
    } else if (id === 'otsinsa') {
      inner = `<circle cx="17" cy="9.6" r="2.3" stroke="#fff" stroke-width="2.2" fill="none"/>
               <path d="M17 12.2v2.2M17 14.4l-9.8 6.9h19.6L17 14.4" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (id === 'alibana') {
      inner = `<path d="M17 6.5l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff"/>
               <circle cx="17" cy="17.5" r="2.1" fill="${c}"/>`;
    } else {
      /* 메종 상상 백화점 — 골드 배경에 딥차콜 엠블렘 */
      inner = `<path d="M9.5 24.5V13l7.5 6.5 7.5-6.5v11.5" stroke="#1c1c1f" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
               <path d="M17 5.5l1.7 3.6 3.6 1.7-3.6 1.7-1.7 3.6-1.7-3.6-3.6-1.7 3.6-1.7z" fill="#1c1c1f"/>`;
    }
    return `<svg class="plogo" width="${size}" height="${size}" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="10" fill="${c}"/>${inner}</svg>`;
  }

  /* ---------- 몰별 가격/쿠폰 오퍼 생성 규칙 ---------- */
  /* 기본가 최저 몰(A)이 판매자 쿠폰만 적용하면 1위,
     B몰은 기본가가 조금 더 비싸지만 숨은 중복쿠폰 + 선착순 쿠폰 + 카드할인을
     모두 조합하면 최종 1위로 역전하는 구조. */
  function buildOffers(street, anchorIdx) {
    const P = r100(street);
    const pA = PLATFORM_ORDER[anchorIdx % 5];
    const pB = PLATFORM_ORDER[(anchorIdx + 1) % 5];
    const pC = PLATFORM_ORDER[(anchorIdx + 2) % 5];
    const pD = PLATFORM_ORDER[(anchorIdx + 3) % 5];
    const fixedA = Math.min(2000, Math.max(400, r100(P * 0.045)));
    const fixedB = Math.min(5000, Math.max(500, r100(P * 0.055)));
    const fixedC = Math.min(3000, Math.max(500, r100(P * 0.04)));
    const fixedD = Math.min(2000, Math.max(400, r100(P * 0.035)));

    const offers = [
      {
        pid: pA, price: P, shipping: 0,
        seller: { id: 'seller', kind: 'seller', label: '판매자 2% 쿠폰', type: 'percent', value: 2, cap: r100(P * 0.02), minPrice: 0, tag: '판매자' },
        hidden: [
          { id: 'h1', kind: 'hidden', label: '숨은 중복 2% 쿠폰', type: 'percent', value: 2, cap: Math.min(5000, r100(P * 0.03)), minPrice: 0, tag: '중복' },
          { id: 'h2', kind: 'hidden', label: `숨은 선착순 ${won(fixedA)} 쿠폰`, type: 'fixed', value: fixedA, minPrice: 0, tag: '선착순' }
        ],
        card: { id: 'card', kind: 'card', label: '상상카드 3% 즉시할인', type: 'percent', value: 3, cap: r100(P * 0.03), minPrice: 0, issuer: '상상카드', tag: '카드' }
      },
      {
        pid: pB, price: P + Math.max(2000, r100(P * 0.05)), shipping: 0,
        seller: { id: 'seller', kind: 'seller', label: '판매자 3% 쿠폰', type: 'percent', value: 3, cap: r100(P * 0.03), minPrice: 0, tag: '판매자' },
        hidden: [
          { id: 'h1', kind: 'hidden', label: '숨은 중복 12% 쿠폰', type: 'percent', value: 12, cap: Math.min(15000, r100(P * 0.12)), minPrice: 0, tag: '중복' },
          { id: 'h2', kind: 'hidden', label: `숨은 선착순 ${won(fixedB)} 쿠폰`, type: 'fixed', value: fixedB, minPrice: 0, tag: '선착순' }
        ],
        card: { id: 'card', kind: 'card', label: '상상카드 7% 즉시할인', type: 'percent', value: 7, cap: Math.min(20000, r100(P * 0.08)), minPrice: 0, issuer: '상상카드', tag: '카드' }
      },
      {
        pid: pC, price: P + Math.max(1500, r100(P * 0.025)), shipping: (anchorIdx % 2 === 0) ? 2500 : 0,
        seller: { id: 'seller', kind: 'seller', label: '판매자 2% 쿠폰', type: 'percent', value: 2, cap: r100(P * 0.02), minPrice: 0, tag: '판매자' },
        hidden: [
          { id: 'h1', kind: 'hidden', label: '숨은 중복 6% 쿠폰', type: 'percent', value: 6, cap: Math.min(8000, r100(P * 0.06)), minPrice: 0, tag: '중복' },
          { id: 'h2', kind: 'hidden', label: `숨은 선착순 ${won(fixedC)} 쿠폰`, type: 'fixed', value: fixedC, minPrice: 0, tag: '선착순' }
        ],
        card: { id: 'card', kind: 'card', label: '상상카드 4% 즉시할인', type: 'percent', value: 4, cap: Math.min(10000, r100(P * 0.05)), minPrice: 0, issuer: '상상카드', tag: '카드' }
      },
      {
        pid: pD, price: P + Math.max(3000, r100(P * 0.075)), shipping: 0,
        seller: { id: 'seller', kind: 'seller', label: `판매자 ${won(fixedD)} 쿠폰`, type: 'fixed', value: fixedD, minPrice: 0, tag: '판매자' },
        hidden: [
          { id: 'h1', kind: 'hidden', label: '숨은 중복 5% 쿠폰', type: 'percent', value: 5, cap: Math.min(6000, r100(P * 0.05)), minPrice: 0, tag: '중복' },
          { id: 'h2', kind: 'hidden', label: `숨은 선착순 ${won(fixedD)} 쿠폰`, type: 'fixed', value: fixedD, minPrice: 0, tag: '선착순' }
        ],
        card: { id: 'card', kind: 'card', label: '상상카드 4% 즉시할인', type: 'percent', value: 4, cap: Math.min(10000, r100(P * 0.05)), minPrice: 0, issuer: '상상카드', tag: '카드' }
      }
    ];
    return offers;
  }

  /* ---------- 기본 탑재 가상 브랜드 상품 17종 ---------- */
  const BASE_SPECS = [
    // 테크
    { id: 'p1', photo: 'assets/products/p1.jpg', brand: '아우라랩스', name: '아우라랩스 무선헤드폰', category: '테크', msrp: 159000, street: 109000, shape: 'headphones', palette: ['#6366f1', '#c7d2fe'], tagline: 'ANC 노이즈캔슬링 · 48시간 재생', tags: ['무료배송', '노이즈캔슬링'], badge: '베스트', rating: 4.8, reviews: 2314, anchor: 0 },
    { id: 'p2', photo: 'assets/products/p2.jpg', brand: '펄스메이커', name: '펄스메이커 미니 빔프로젝터', category: '테크', msrp: 279000, street: 189000, shape: 'projector', palette: ['#0284c7', '#bae6fd'], tagline: '120인치 풀HD 캐스트 · 자동초점', tags: ['무료배송', '미러링'], badge: '신상', rating: 4.7, reviews: 842, anchor: 1 },
    { id: 'p3', photo: 'assets/products/p3.jpg', brand: '키위랩스', name: '키위랩스 무선 기계식 키보드', category: '테크', msrp: 139000, street: 89000, shape: 'keyboard', palette: ['#f97316', '#fed7aa'], tagline: '저소음 적축 · 무선 3모드', tags: ['무료배송', '적축'], badge: '인기', rating: 4.9, reviews: 1206, anchor: 2 },
    { id: 'p4', photo: 'assets/products/p4.jpg', brand: '클라우드핏', name: '클라우드핏 스마트워치', category: '테크', msrp: 239000, street: 169000, shape: 'watch', palette: ['#8b5cf6', '#ddd6fe'], tagline: '혈중산소·수면코칭 · 7일 배터리', tags: ['무료배송', 'GPS'], badge: '베스트', rating: 4.6, reviews: 963, anchor: 3 },
    // 패션
    { id: 'p5', photo: 'assets/products/p5.jpg', brand: '옷신사', name: '옷신사 오버핏 후드', category: '패션', msrp: 79000, street: 49000, shape: 'hoodie', palette: ['#10b981', '#a7f3d0'], tagline: '420g 헤비웨이트 · 남녀공용', tags: ['무료배송', '오버핏'], badge: 'MD추천', rating: 4.8, reviews: 3102, anchor: 4 },
    { id: 'p6', photo: 'assets/products/p6.jpg', brand: '벨벳코트', name: '벨벳코트 데님 자켓', category: '패션', msrp: 129000, street: 79000, shape: 'jacket', palette: ['#3b82f6', '#bfdbfe'], tagline: '빈티지 워싱 · 오버핏', tags: ['무료배송', '데님'], badge: '시즌오프', rating: 4.7, reviews: 745, anchor: 0 },
    { id: 'p7', photo: 'assets/products/p7.jpg', brand: '솔라클럽', name: '솔라클럽 캔버스 스니커즈', category: '패션', msrp: 99000, street: 59000, shape: 'sneaker', palette: ['#ef4444', '#fecaca'], tagline: '쿠션 인솔 · 4계절 데일리', tags: ['무료배송', '발편한'], badge: '베스트', rating: 4.8, reviews: 1888, anchor: 1 },
    { id: 'p8', photo: 'assets/products/p8.jpg', brand: '포켓브루', name: '포켓브루 미니 크로스백', category: '패션', msrp: 69000, street: 42000, shape: 'bag', palette: ['#f59e0b', '#fde68a'], tagline: '데일리 나일론 · 3포켓', tags: ['무료배송', '경량'], badge: '신상', rating: 4.7, reviews: 512, anchor: 2 },
    // 식품
    { id: 'p9', photo: 'assets/products/p9.jpg', brand: '바삭팩토리', name: '바삭팩토리 프로틴칩', category: '식품', msrp: 32000, street: 21900, shape: 'chips', palette: ['#f97316', '#fde68a'], tagline: '12봉 박스 세트 · 1봉당 단백질 15g', tags: ['무료배송', '12봉'], badge: '베스트', rating: 4.9, reviews: 4210, anchor: 3 },
    { id: 'p10', photo: 'assets/products/p10.jpg', brand: '그린빈', name: '그린빈 콜드브루 원액 12병', category: '식품', msrp: 39000, street: 24900, shape: 'bottle', palette: ['#92400e', '#e7c9a5'], tagline: '100% 아라비카 · 무가당', tags: ['무료배송', '12병'], badge: '인기', rating: 4.8, reviews: 1530, anchor: 4 },
    { id: 'p11', photo: 'assets/products/p11.jpg', brand: '제로바이트', name: '제로바이트 저당 그래놀라 6팩', category: '식품', msrp: 27000, street: 17900, shape: 'granola', palette: ['#eab308', '#fef08a'], tagline: '당류 2g · 견과 듬뿍', tags: ['무료배송', '6팩'], badge: '다이어트', rating: 4.6, reviews: 680, anchor: 0 },
    { id: 'p12', photo: 'assets/products/p12.jpg', brand: '말차하우스', name: '말차하우스 제주 말차 라떼 20포', category: '식품', msrp: 24000, street: 15900, shape: 'matcha', palette: ['#22c55e', '#bbf7d0'], tagline: '제주 유기농 말차 · 20포', tags: ['무료배송', '20포'], badge: '인기', rating: 4.8, reviews: 1109, anchor: 1 },
    // 리빙
    { id: 'p13', photo: 'assets/products/p13.jpg', brand: '모던웍스', name: '모던웍스 인체공학 의자', category: '리빙', msrp: 359000, street: 239000, shape: 'chair', palette: ['#475569', '#cbd5e1'], tagline: '허리받침 · 4D 팔걸이', tags: ['무료배송', '설치배송'], badge: '베스트', rating: 4.8, reviews: 2875, anchor: 2 },
    { id: 'p14', photo: 'assets/products/p14.jpg', brand: '노르딕홈', name: '노르딕홈 에스프레소 머신', category: '리빙', msrp: 289000, street: 199000, shape: 'espresso', palette: ['#7c3aed', '#ddd6fe'], tagline: '15바 압력 · 밀크프로더 포함', tags: ['무료배송', '15바'], badge: '인기', rating: 4.7, reviews: 1320, anchor: 3 },
    { id: 'p15', photo: 'assets/products/p15.jpg', brand: '루미에어', name: '루미에어 온열 무드등', category: '리빙', msrp: 59000, street: 32000, shape: 'lamp', palette: ['#f59e0b', '#fef3c7'], tagline: '3단계 밝기 · 타이머', tags: ['무료배송', '무드등'], badge: '신상', rating: 4.7, reviews: 394, anchor: 4 },
    { id: 'p16', photo: 'assets/products/p16.jpg', brand: '코지룸', name: '코지룸 호텔급 메모리폼 베개', category: '리빙', msrp: 89000, street: 54000, shape: 'pillow', palette: ['#06b6d4', '#cffafe'], tagline: '체형 맞춤 경추지지', tags: ['무료배송', '호텔급'], badge: 'MD추천', rating: 4.8, reviews: 990, anchor: 0 },
    { id: 'p17', photo: 'assets/products/p17.jpg', brand: '브릭스튜디오', name: '브릭스튜디오 원목 수납 트롤리', category: '리빙', msrp: 79000, street: 49000, shape: 'trolley', palette: ['#84cc16', '#d9f99d'], tagline: '3단 원목 · 바퀴 포함', tags: ['무료배송', '3단'], badge: '인기', rating: 4.6, reviews: 452, anchor: 1 },
    // 테크 (확장 p18~p26)
    { id: 'p18', photo: 'assets/products/p18.jpg', brand: '모노스택', name: '모노스택 알루미늄 노트북 거치대', category: '테크', msrp: 49000, street: 29900, shape: 'laptopstand', palette: ['#64748b', '#cbd5e1'], tagline: '6단 높이조절 · 접이식', tags: ['무료배송', '접이식'], badge: '인기', rating: 4.7, reviews: 842, anchor: 0 },
    { id: 'p19', photo: 'assets/products/p19.jpg', brand: '볼트버드', name: '볼트버드 미니 보조배터리 10000mAh', category: '테크', msrp: 39000, street: 24900, shape: 'powerbank', palette: ['#0ea5e9', '#bae6fd'], tagline: '초고속 30W · 도킹형', tags: ['무료배송', '30W'], badge: '베스트', rating: 4.8, reviews: 1533, anchor: 1 },
    { id: 'p20', photo: 'assets/products/p20.jpg', brand: '글린트랩', name: '글린트랩 무선 마우스', category: '테크', msrp: 35000, street: 19900, shape: 'mouse', palette: ['#a855f7', '#e9d5ff'], tagline: '무소음 클릭 · 듀얼 연결', tags: ['무료배송', '무소음'], badge: '신상', rating: 4.6, reviews: 487, anchor: 2 },
    { id: 'p21', photo: 'assets/products/p21.jpg', brand: '픽셀포지', name: '픽셀포지 스마트 체중계', category: '테크', msrp: 59000, street: 34900, shape: 'scale', palette: ['#14b8a6', '#99f6e4'], tagline: '체성분 12종 측정 · 앱 연동', tags: ['무료배송', '체성분'], badge: '인기', rating: 4.5, reviews: 690, anchor: 3 },
    { id: 'p22', photo: 'assets/products/p22.jpg', brand: '에코펄스', name: '에코펄스 ANC 이어버드', category: '테크', msrp: 149000, street: 89000, shape: 'earbuds', palette: ['#6366f1', '#c7d2fe'], tagline: '액티브 노이즈캔슬링 · 32시간', tags: ['무료배송', 'ANC'], badge: '베스트', rating: 4.8, reviews: 2045, anchor: 4 },
    { id: 'p23', photo: 'assets/products/p23.jpg', brand: '슬림덕', name: '슬림덕 데스크 모니터 라이트', category: '테크', msrp: 49000, street: 27900, shape: 'monitorlight', palette: ['#475569', '#e2e8f0'], tagline: '무단차 조광 · 3가지 색온도', tags: ['무료배송', '눈부심 방지'], badge: 'MD추천', rating: 4.7, reviews: 735, anchor: 0 },
    { id: 'p24', photo: 'assets/products/p24.jpg', brand: '하이프레임', name: '하이프레임 4K 웹캠', category: '테크', msrp: 89000, street: 54900, shape: 'webcam', palette: ['#334155', '#cbd5e1'], tagline: '노이즈 캔슬 마이크 · 자동 초점', tags: ['무료배송', '4K'], badge: '신상', rating: 4.6, reviews: 318, anchor: 1 },
    { id: 'p25', photo: 'assets/products/p25.jpg', brand: '액션볼트', name: '액션볼트 5K 액션캠', category: '테크', msrp: 329000, street: 219000, shape: 'actioncam', palette: ['#f97316', '#fed7aa'], tagline: '손떨림 보정 · 30m 방수', tags: ['무료배송', '방수'], badge: '인기', rating: 4.7, reviews: 954, anchor: 2 },
    { id: 'p26', photo: 'assets/products/p26.jpg', brand: '위글샷', name: '위글샷 미니 블루투스 스피커', category: '테크', msrp: 69000, street: 39900, shape: 'speaker', palette: ['#0ea5e9', '#bae6fd'], tagline: 'IPX7 방수 · 18시간 재생', tags: ['무료배송', '방수'], badge: '인기', rating: 4.7, reviews: 1120, anchor: 3 },
    // 패션 (확장 p27~p35)
    { id: 'p27', photo: 'assets/products/p27.jpg', brand: '베럴하우스', name: '베럴하우스 클래식 트렌치코트', category: '패션', msrp: 199000, street: 129000, shape: 'trench', palette: ['#d6b28a', '#f5e6d3'], tagline: '방수 코튼 · 허리 벨트', tags: ['무료배송', '시즌오프'], badge: '시즌오프', rating: 4.7, reviews: 421, anchor: 4 },
    { id: 'p28', photo: 'assets/products/p28.jpg', brand: '울버드', name: '울버드 캐시미어 블렌드 머플러', category: '패션', msrp: 59000, street: 32900, shape: 'scarf', palette: ['#9f1239', '#fecdd3'], tagline: '극세사 울 70% · 180cm', tags: ['무료배송', '겨울'], badge: 'MD추천', rating: 4.8, reviews: 612, anchor: 0 },
    { id: 'p29', photo: 'assets/products/p29.jpg', brand: '포그라인', name: '포그라인 경량 패딩 점퍼', category: '패션', msrp: 169000, street: 99000, shape: 'padding', palette: ['#111827', '#6b7280'], tagline: '덕다운 80% · 240g 초경량', tags: ['무료배송', '경량'], badge: '베스트', rating: 4.8, reviews: 1780, anchor: 1 },
    { id: 'p30', photo: 'assets/products/p30.jpg', brand: '스트랩원', name: '스트랩원 천연 레더 벨트', category: '패션', msrp: 45000, street: 26900, shape: 'belt', palette: ['#78350f', '#d6b28a'], tagline: '이탈리안 소가죽 · 자동 버클', tags: ['무료배송', '소가죽'], badge: '신상', rating: 4.6, reviews: 288, anchor: 2 },
    { id: 'p31', photo: 'assets/products/p31.jpg', brand: '선셋로드', name: '선셋로드 편광 선글라스', category: '패션', msrp: 79000, street: 39900, shape: 'sunglasses', palette: ['#f59e0b', '#fde68a'], tagline: 'UV400 · 데일리 라운드', tags: ['무료배송', 'UV400'], badge: '인기', rating: 4.7, reviews: 934, anchor: 3 },
    { id: 'p32', photo: 'assets/products/p32.jpg', brand: '캡스톤', name: '캡스톤 워시드 볼캡', category: '패션', msrp: 32000, street: 19900, shape: 'cap', palette: ['#1e3a8a', '#bfdbfe'], tagline: '오염 방수 코팅 · 6패널', tags: ['무료배송', '데일리'], badge: '신상', rating: 4.5, reviews: 356, anchor: 4 },
    { id: 'p33', photo: 'assets/products/p33.jpg', brand: '코튼웨이', name: '코튼웨이 니트 가디건', category: '패션', msrp: 89000, street: 54900, shape: 'cardigan', palette: ['#a16207', '#fde68a'], tagline: '울 30% · 오버핏 라운드', tags: ['무료배송', '가을'], badge: '인기', rating: 4.7, reviews: 823, anchor: 0 },
    { id: 'p34', photo: 'assets/products/p34.jpg', brand: '트레일팩', name: '트레일팩 데일리 백팩', category: '패션', msrp: 89000, street: 49900, shape: 'backpack', palette: ['#0f766e', '#99f6e4'], tagline: '20L 대용량 · 노트북 수납', tags: ['무료배송', '20L'], badge: '베스트', rating: 4.8, reviews: 1467, anchor: 1 },
    { id: 'p35', photo: 'assets/products/p35.jpg', brand: '핏스트라이프', name: '핏스트라이프 조거 팬츠', category: '패션', msrp: 59000, street: 34900, shape: 'jogger', palette: ['#374151', '#d1d5db'], tagline: '4way 신축성 · 밴딩 허리', tags: ['무료배송', '4way'], badge: '인기', rating: 4.6, reviews: 711, anchor: 2 },
    // 식품 (확장 p36~p43)
    { id: 'p36', photo: 'assets/products/p36.jpg', brand: '버블팜', name: '버블팜 유기농 콤부차 12병', category: '식품', msrp: 36000, street: 22900, shape: 'kombucha', palette: ['#f59e0b', '#fde68a'], tagline: '제로 슈거 · 120ml 12병', tags: ['무료배송', '12병'], badge: '베스트', rating: 4.7, reviews: 1012, anchor: 3 },
    { id: 'p37', photo: 'assets/products/p37.jpg', brand: '아몬드웨이', name: '아몬드웨이 아몬드 브리즈 16팩', category: '식품', msrp: 32000, street: 19900, shape: 'almondmilk', palette: ['#fef3c7', '#fde68a'], tagline: '고소한 아몬드 100% · 무첨가', tags: ['무료배송', '16팩'], badge: '인기', rating: 4.8, reviews: 1340, anchor: 4 },
    { id: 'p38', photo: 'assets/products/p38.jpg', brand: '너트데이', name: '너트데이 하루한봉 견과류 30봉', category: '식품', msrp: 39000, street: 24900, shape: 'nuts', palette: ['#a16207', '#fde68a'], tagline: '매일 한 봉 · 25g 30포', tags: ['무료배송', '30봉'], badge: 'MD추천', rating: 4.7, reviews: 845, anchor: 0 },
    { id: 'p39', photo: 'assets/products/p39.jpg', brand: '드립하우스', name: '드립하우스 드립백 30개입', category: '식품', msrp: 33000, street: 20900, shape: 'dripbag', palette: ['#78350f', '#e7c9a5'], tagline: '스페셜티 원두 · 10g 30봉', tags: ['무료배송', '30개입'], badge: '베스트', rating: 4.9, reviews: 2210, anchor: 1 },
    { id: 'p40', photo: 'assets/products/p40.jpg', brand: '빌드업', name: '빌드업 유청 프로틴 쉐이크 20팩', category: '식품', msrp: 49000, street: 30900, shape: 'protein', palette: ['#7c3aed', '#ddd6fe'], tagline: '단백질 27g · 초코맛', tags: ['무료배송', '20팩'], badge: '인기', rating: 4.6, reviews: 654, anchor: 2 },
    { id: 'p41', photo: 'assets/products/p41.jpg', brand: '카카오페어', name: '카카오페어 무설탕 다크초콜릿 12개', category: '식품', msrp: 30000, street: 18900, shape: 'darkchoco', palette: ['#451a03', '#d6b28a'], tagline: '카카오 85% · 말토스 제로', tags: ['무료배송', '무설탕'], badge: '다이어트', rating: 4.7, reviews: 902, anchor: 3 },
    { id: 'p42', photo: 'assets/products/p42.jpg', brand: '스파크린', name: '스파크린 탄산수 20병', category: '식품', msrp: 24000, street: 14900, shape: 'sparkling', palette: ['#38bdf8', '#e0f2fe'], tagline: '제로 칼로리 · 500ml 20병', tags: ['무료배송', '20병'], badge: '인기', rating: 4.5, reviews: 445, anchor: 4 },
    { id: 'p43', photo: 'assets/products/p43.jpg', brand: '흑임자당', name: '흑임자당 흑임자 라떼 20포', category: '식품', msrp: 26000, street: 16900, shape: 'blacksesame', palette: ['#374151', '#d1d5db'], tagline: '국산 흑임자 35% · 무가당', tags: ['무료배송', '20포'], badge: '신상', rating: 4.7, reviews: 377, anchor: 0 },
    // 리빙 (확장 p44~p50)
    { id: 'p44', photo: 'assets/products/p44.jpg', brand: '시더무드', name: '시더무드 우드 디퓨저 200ml', category: '리빙', msrp: 45000, street: 26900, shape: 'diffuser', palette: ['#b45309', '#fde68a'], tagline: '천연 에센셜오일 · 3개월 지속', tags: ['무료배송', '200ml'], badge: '인기', rating: 4.7, reviews: 598, anchor: 1 },
    { id: 'p45', photo: 'assets/products/p45.jpg', brand: '브리즈웍', name: '브리즈웍 스탠드 선풍기', category: '리빙', msrp: 129000, street: 79900, shape: 'fan', palette: ['#94a3b8', '#e2e8f0'], tagline: '무소음 BLDC · 12단 풍량', tags: ['무료배송', '무소음'], badge: '베스트', rating: 4.8, reviews: 1712, anchor: 2 },
    { id: 'p46', photo: 'assets/products/p46.jpg', brand: '클린봇', name: '클린봇 물걸레 로봇청소기', category: '리빙', msrp: 699000, street: 449000, shape: 'robotvacuum', palette: ['#1f2937', '#9ca3af'], tagline: '자동 물걸레 세척 · 5000Pa', tags: ['무료배송', '자동세척'], badge: '베스트', rating: 4.7, reviews: 2211, anchor: 3 },
    { id: 'p47', photo: 'assets/products/p47.jpg', brand: '바른이', name: '바른이 음파 전동 칫솔', category: '리빙', msrp: 69000, street: 39900, shape: 'toothbrush', palette: ['#06b6d4', '#cffafe'], tagline: '분당 4만회 진동 · 무선 충전', tags: ['무료배송', '방수'], badge: '신상', rating: 4.6, reviews: 512, anchor: 4 },
    { id: 'p48', photo: 'assets/products/p48.jpg', brand: '도자기공방', name: '도자기공방 머그컵 4종 세트', category: '리빙', msrp: 59000, street: 34900, shape: 'mugset', palette: ['#f59e0b', '#fef3c7'], tagline: '국내 도예가 제작 · 350ml', tags: ['무료배송', '4개 세트'], badge: 'MD추천', rating: 4.8, reviews: 733, anchor: 0 },
    { id: 'p49', photo: 'assets/products/p49.jpg', brand: '아로마틱', name: '아로마틱 소이 아로마 캔들', category: '리빙', msrp: 39000, street: 22900, shape: 'candle', palette: ['#d97706', '#fef3c7'], tagline: '천연 소이왁스 · 50시간 연소', tags: ['무료배송', '소이왁스'], badge: '인기', rating: 4.7, reviews: 689, anchor: 1 },
    { id: 'p50', photo: 'assets/products/p50.jpg', brand: '클리어웨이', name: '클리어웨이 무선 핸디청소기', category: '리빙', msrp: 149000, street: 89900, shape: 'handvac', palette: ['#0f766e', '#99f6e4'], tagline: '흡입력 15000Pa · 35분 사용', tags: ['무료배송', '무선'], badge: '신상', rating: 4.6, reviews: 401, anchor: 2 }
  ];

  /* ---------- 실사 사진 경로 유틸 (모든 상품 이미지는 assets/products/*.jpg 실사 사진만 사용) ---------- */
  const DEFAULT_PHOTO = 'assets/products/p1.jpg';
  const REAL_PHOTO_RE = /^assets\/products\/[a-z0-9_]+\.jpg$/i;
  function isRealPhoto(src) {
    return typeof src === 'string' && REAL_PHOTO_RE.test(src);
  }

  function hydrateProduct(s) {
    /* SVG 일러스트 폴백 제거 — photo가 없거나 실사 경로가 아니면 기본 실사 사진(p1.jpg)으로 대체 */
    const photo = isRealPhoto(s.photo) ? s.photo : DEFAULT_PHOTO;
    return {
      ...s,
      photo,
      offers: buildOffers(s.street, s.anchor ?? 0),
      img: photo,
      imgWide: photo
    };
  }

  /* ---------- 주간 카탈로그 메타데이터 ---------- */
  const CATALOG_META = {
    weekLabel: '2026년 12월 4주차',
    updatedAt: '2026-12-21',
    note: '50종 실사 카탈로그 · 매주 10%(5종) 신상 교체'
  };

  const BASE_PRODUCTS = BASE_SPECS.map(hydrateProduct);

  /* ---------- 네이티브 광고 유닛 (가상 광고주) ---------- */
  const AD_SPECS = [
    { id: 'ad1', photo: 'assets/products/ad1.jpg', brand: '스파클바이트', name: '스파클바이트 제로탄산 24캔', category: '식품', msrp: 26400, street: 18900, shape: 'can', palette: ['#0ea5e9', '#bae6fd'], tagline: '제로 슈거 · 24캔 박스', tags: ['무료배송', '24캔'], badge: '오늘의 특가', rating: 4.5, reviews: 326, anchor: 4, sponsor: 'coupbang', isAd: true },
    { id: 'ad2', photo: 'assets/products/ad2.jpg', brand: '루미에어', name: '루미에어 미니 가습기', category: '리빙', msrp: 45000, street: 29900, shape: 'humidifier', palette: ['#06b6d4', '#cffafe'], tagline: '무소음 · 500ml 대용량', tags: ['무료배송', '무소음'], badge: '체험 특가', rating: 4.6, reviews: 214, anchor: 0, sponsor: 'nava', isAd: true },
    { id: 'ad3', photo: 'assets/products/ad3.jpg', brand: '클라우드핏', name: '클라우드핏 데일리 러닝화', category: '패션', msrp: 109000, street: 69000, shape: 'sneaker', palette: ['#f43f5e', '#fecdd3'], tagline: '가벼운 쿠셔닝 · 240g', tags: ['무료배송', '러닝화'], badge: '신상 광고', rating: 4.7, reviews: 188, anchor: 1, sponsor: '12st', isAd: true },
    { id: 'ad4', photo: 'assets/products/ad4.jpg', brand: '포켓브루', name: '포켓브루 캡슐커피 30개입', category: '식품', msrp: 24000, street: 14900, shape: 'capsule', palette: ['#7c3aed', '#ddd6fe'], tagline: '3가지 블렌드 · 30캡슐', tags: ['무료배송', '30개입'], badge: '광고 특가', rating: 4.5, reviews: 142, anchor: 2, sponsor: 'alibana', isAd: true }
  ];
  const AD_UNITS = AD_SPECS.map(hydrateProduct);

  /* ---------- 백화점 VIP 등급 & 럭셔리 라인업 ---------- */
  const VIP_TIERS = [
    { id: 'classic', name: 'CLASSIC', min: 0, rate: 0, color: '#bdb6a5',
      perks: ['기본가 구매', '전용 컨시어지 기프트 포장'] },
    { id: 'silver', name: 'SILVER', min: 3000000, rate: 3, color: '#c7ccd6',
      perks: ['상시 3% VIP 우대', '전용 라운지 웰컴 드링크 카드'] },
    { id: 'gold', name: 'GOLD', min: 15000000, rate: 5, color: '#d4af37',
      perks: ['상시 5% VIP 우대', '무료 발렛 · 화이트글러브 전용 배송'] },
    { id: 'platinum', name: 'PLATINUM', min: 40000000, rate: 8, color: '#d9dee7',
      perks: ['상시 8% VIP 우대', '시크릿 프라이빗 상품 구매 해금'] },
    { id: 'royal', name: 'ROYAL BLACK', min: 100000000, rate: 12, color: '#c8a253',
      perks: ['상시 12% VIP 우대', '전담 퍼스널 쇼퍼 배지 · 최우선 단독 배송'] }
  ];

  const LUXURY_SPECS = [
    // 부티크(명품) 6종
    { id: 'lux1', photo: 'assets/products/lux1.jpg', brand: '메종 라벨르', name: '메종 라벨르 악어가죽 토트백', line: 'boutique', price: 18500000, tagline: '하이엔드 악어가죽 · 핸드메이드', tags: ['전용 기프트 포장', '한정판'], badge: 'ICON', rating: 4.9, reviews: 128 },
    { id: 'lux2', photo: 'assets/products/lux2.jpg', brand: '오르벨 스위스', name: '오르벨 투르비용 기계식 시계', line: 'boutique', price: 34000000, tagline: '스위스 투르비용 · 18K 로즈골드', tags: ['한정판', 'VIP 전용'], badge: 'ICON', rating: 4.9, reviews: 96 },
    { id: 'lux3', photo: 'assets/products/lux3.jpg', brand: '노블에센스', name: '노블에센스 니치 오드퍼퓸 100ml', line: 'boutique', price: 480000, tagline: '블랙 트러플 · 우디 앰버', tags: ['전용 포장', '100ml'], badge: 'BEST', rating: 4.8, reviews: 412 },
    { id: 'lux4', photo: 'assets/products/lux4.jpg', brand: '아틀리에 루체', name: '아틀리에 루체 이탈리아 캐시미어 롱코트', line: 'boutique', price: 4200000, tagline: '100% 캐시미어 · 벨트 실루엣', tags: ['전용 포장', '시즌 한정'], badge: 'NEW', rating: 4.8, reviews: 214 },
    { id: 'lux5', photo: 'assets/products/lux5.jpg', brand: '소노르 아트', name: '소노르 아트 진공관 오디오 세트', line: 'boutique', price: 12800000, tagline: '진공관 앰프 · 월넛 스피커', tags: ['발렛 배송', '한정 생산'], badge: 'ICON', rating: 4.9, reviews: 73 },
    { id: 'lux6', photo: 'assets/products/lux6.jpg', brand: '에클라 다이아', name: '에클라 18K 다이아몬드 테니스 브레이슬릿', line: 'boutique', price: 8900000, tagline: '18K 화이트골드 · 52개 다이아', tags: ['전용 포장', '평생 케어'], badge: 'BEST', rating: 4.9, reviews: 161 },
    // 고메(식품관) 5종
    { id: 'lux_food1', photo: 'assets/products/lux_food1.jpg', brand: '라벨르 고메', name: 'A5 미야자키 와규 마블링 로스 세트 1.2kg', line: 'gourmet', price: 520000, tagline: 'A5 등급 · 미야자키 와규 1.2kg', tags: ['프리미엄 보냉배송', '당일 손질'], badge: 'GOURMET', rating: 4.9, reviews: 388 },
    { id: 'lux_food2', photo: 'assets/products/lux_food2.jpg', brand: '서궀포 과수원', name: '제주 서궀포 프리미엄 애플망고 VIP 기프트 6과', line: 'gourmet', price: 280000, tagline: '당도 18브릭스 · 6과 선물상자', tags: ['프리미엄 보냉배송', '산지직송'], badge: 'GOURMET', rating: 4.8, reviews: 522 },
    { id: 'lux_food3', photo: 'assets/products/lux_food3.jpg', brand: '메종 라벨르 파티세리', name: '메종 라벨르 블랙 트러플 가나슈 케이크', line: 'gourmet', price: 198000, tagline: '발로나 초콜릿 · 블랙 트러플 5%', tags: ['냉장 배송', '당일 제조'], badge: 'BEST', rating: 4.9, reviews: 645 },
    { id: 'lux_food4', photo: 'assets/products/lux_food4.jpg', brand: '오세트라 캐비아', name: '임페리얼 오세트라 캐비어 & 블리니 기프트', line: 'gourmet', price: 650000, tagline: '0호 캐비어 30g · 블리니 12개', tags: ['프리미엄 보냉배송', '한정 수입'], badge: 'ICON', rating: 4.8, reviews: 119 },
    { id: 'lux_food5', photo: 'assets/products/lux_food5.jpg', brand: '영동 황금과수원', name: '영동 프리미엄 황금 샤인머스캣 & 멜론 바스켓', line: 'gourmet', price: 190000, tagline: '당도 선별 샤인머스캣 · 머스크멜론', tags: ['프리미엄 보냉배송', '선물 바스켓'], badge: 'GOURMET', rating: 4.8, reviews: 301 }
  ];

  function hydrateLuxury(s) {
    const lineLabel = s.line === 'gourmet' ? '고메 식품관' : '부티크';
    return {
      ...s,
      isLuxury: true,
      lineLabel,
      category: s.line === 'gourmet' ? '고메' : '부티크',
      msrp: s.price,
      street: s.price,
      /* 백화점 상품은 몰별 가격비교·쿠폰 대신 단일 백화점 오퍼 + VIP 등급 우대만 적용 */
      offers: [{ pid: 'dept', price: s.price, shipping: 0, seller: null, hidden: [], card: null }],
      img: s.photo,
      imgWide: s.photo
    };
  }
  const LUXURY_PRODUCTS = LUXURY_SPECS.map(hydrateLuxury);

  /* ---------- 직업 & 세후 월급 계산 (가상 간이 명세서) ---------- */
  const JOBS = [
    { id: 'convenience', name: '편의점 알바', emoji: '🏪', desc: '주 5일 6시간 근무 · 알바의 현실 월급', preTax: 2180000, badge: '출근형' },
    { id: 'newbie', name: '대기업 신입', emoji: '🏢', desc: '대졸 신입 사원 · 세전 380만원', preTax: 3800000, badge: '인기' },
    { id: 'dev', name: '스타트업 개발자', emoji: '💻', desc: '3년차 풀스택 · 스톡옵션은 없다', preTax: 5200000, badge: '추천' },
    { id: 'civil', name: '공무원 7급', emoji: '🏛️', desc: '안정적이지만 짠한 월급', preTax: 2650000, badge: '안정' },
    { id: 'doctor', name: '전문의', emoji: '🩺', desc: '내과 전문의 · 세금이 이렇게 많다고?', preTax: 12800000, badge: '고소득' },
    { id: 'student', name: '백수(월 용돈)', emoji: '🛋️', desc: '부모님께 받는 월 50만원 · 세금 0원', preTax: 500000, taxFree: true, badge: '꿀휴식' },
    { id: 'freelancer', name: '프리랜서 디자이너', emoji: '🎨', desc: '매달 들쭉날쭉하지만 평균은 괜찮음', preTax: 4100000, badge: '자유' }
  ];

  function calcPayroll(gross, taxFree) {
    if (taxFree) {
      return { gross, items: [], totalDeduction: 0, net: gross, deductionRate: 0, taxFree: true };
    }
    const floor10 = (v) => Math.floor(v / 10) * 10;
    const pension = floor10(gross * 0.045);
    const health = floor10(gross * 0.03545);
    const care = floor10(health * 0.1295);
    const employment = floor10(gross * 0.009);
    const annual = gross * 12;
    let workDed;
    if (annual <= 5e6) workDed = annual * 0.7;
    else if (annual <= 15e6) workDed = 3.5e6 + (annual - 5e6) * 0.4;
    else if (annual <= 45e6) workDed = 7.5e6 + (annual - 15e6) * 0.15;
    else if (annual <= 100e6) workDed = 12e6 + (annual - 45e6) * 0.05;
    else workDed = 14.75e6 + (annual - 100e6) * 0.02;
    const taxable = Math.max(0, annual - workDed - 1500000);
    const brackets = [
      [14e6, 0.06, 0], [50e6, 0.15, 1.26e6], [88e6, 0.24, 5.76e6], [150e6, 0.35, 15.44e6],
      [300e6, 0.38, 19.94e6], [500e6, 0.40, 25.94e6], [1e9, 0.42, 35.94e6], [Infinity, 0.45, 65.94e6]
    ];
    let annualTax = 0;
    for (const [limit, rate, progressive] of brackets) {
      if (taxable <= limit) { annualTax = Math.max(0, taxable * rate - progressive); break; }
    }
    const incomeTax = floor10(annualTax / 12);
    const localTax = floor10(incomeTax * 0.1);
    const items = [
      { key: 'pension', label: '국민연금', rate: '4.5%', amount: pension },
      { key: 'health', label: '건강보험', rate: '3.545%', amount: health },
      { key: 'care', label: '장기요양보험', rate: '건강보험료의 12.95%', amount: care },
      { key: 'employment', label: '고용보험', rate: '0.9%', amount: employment },
      { key: 'income', label: '근로소득세', rate: '간이세액', amount: incomeTax },
      { key: 'local', label: '지방소득세', rate: '소득세의 10%', amount: localTax }
    ].filter((i) => i.amount > 0);
    const totalDeduction = items.reduce((s, i) => s + i.amount, 0);
    const net = gross - totalDeduction;
    return { gross, items, totalDeduction, net, deductionRate: Math.round((totalDeduction / gross) * 1000) / 10, taxFree: false };
  }

  const JOBS_WITH_PAY = JOBS.map((j) => ({ ...j, payroll: calcPayroll(j.preTax, !!j.taxFree) }));

  /* ---------- 가상 브랜드 · 신상 생성 엔진 ---------- */
  const GEN_PREFIX = ['네오', '루미', '아우라', '모던', '노르딕', '바삭', '포켓', '클라우드', '벨벳', '키위', '코지', '제로', '마일드', '브릭', '솔라', '펄스', '하이브', '말차', '그린', '벨로', '오로라', '몬드'];
  const GEN_SUFFIX = ['랩스', '웍스', '팩토리', '홈', '스튜디오', '키친', '모먼트', '클럽', '메이커', '리빙', '하우스', '브루', '데이', '룸'];

  /* GEN_ITEMS: 가상 신상 생성 템플릿 50종 — 모두 기본 카탈로그 p1~p50 실사 사진과 1:1 매칭.
     shape는 SVG 일러스트 시절 저장된 기존 생성 상품을 실사 사진으로 마이그레이션할 때의 매칭 키로만 남겨 둔다. */
  const GEN_ITEMS = {
    '테크': [
      { item: '무선헤드폰', shape: 'headphones', photo: 'assets/products/p1.jpg', min: 79000, max: 159000, tagline: '공간음향 · 40시간 재생', tags: ['무료배송', '신제품'] },
      { item: '미니 빔프로젝터', shape: 'projector', photo: 'assets/products/p2.jpg', min: 139000, max: 259000, tagline: '100인치 캐스트 · 자동초점', tags: ['무료배송', '신제품'] },
      { item: '무선 기계식 키보드', shape: 'keyboard', photo: 'assets/products/p3.jpg', min: 69000, max: 139000, tagline: '저소음 스위치 · 무선 3모드', tags: ['무료배송', '신제품'] },
      { item: '스마트워치', shape: 'watch', photo: 'assets/products/p4.jpg', min: 129000, max: 229000, tagline: '수면코칭 · 7일 배터리', tags: ['무료배송', '신제품'] },
      { item: '블루투스 스피커', shape: 'speaker', photo: 'assets/products/p26.jpg', min: 39000, max: 99000, tagline: '360도 사운드 · 방수', tags: ['무료배송', '신제품'] },
      { item: '알루미늄 노트북 거치대', shape: 'laptopstand', photo: 'assets/products/p18.jpg', min: 19900, max: 39900, tagline: '6단 높이조절 · 접이식', tags: ['무료배송', '신제품'] },
      { item: '미니 보조배터리', shape: 'powerbank', photo: 'assets/products/p19.jpg', min: 14900, max: 34900, tagline: '초고속 30W · 도킹형', tags: ['무료배송', '신제품'] },
      { item: '무선 마우스', shape: 'mouse', photo: 'assets/products/p20.jpg', min: 12900, max: 29900, tagline: '무소음 클릭 · 듀얼 연결', tags: ['무료배송', '신제품'] },
      { item: '스마트 체중계', shape: 'scale', photo: 'assets/products/p21.jpg', min: 19900, max: 49900, tagline: '체성분 12종 측정 · 앱 연동', tags: ['무료배송', '신제품'] },
      { item: 'ANC 이어버드', shape: 'earbuds', photo: 'assets/products/p22.jpg', min: 59000, max: 119000, tagline: '액티브 노이즈캔슬링 · 32시간', tags: ['무료배송', '신제품'] },
      { item: '데스크 모니터 라이트', shape: 'monitorlight', photo: 'assets/products/p23.jpg', min: 19900, max: 39900, tagline: '무단차 조광 · 3가지 색온도', tags: ['무료배송', '신제품'] },
      { item: '4K 웹캠', shape: 'webcam', photo: 'assets/products/p24.jpg', min: 39000, max: 79000, tagline: '노이즈 캔슬 마이크 · 자동 초점', tags: ['무료배송', '신제품'] },
      { item: '5K 액션캠', shape: 'actioncam', photo: 'assets/products/p25.jpg', min: 129000, max: 279000, tagline: '손떨림 보정 · 30m 방수', tags: ['무료배송', '신제품'] }
    ],
    '패션': [
      { item: '오버핏 후드', shape: 'hoodie', photo: 'assets/products/p5.jpg', min: 39000, max: 69000, tagline: '420g 헤비웨이트 · 남녀공용', tags: ['무료배송', '신제품'] },
      { item: '데님 자켓', shape: 'jacket', photo: 'assets/products/p6.jpg', min: 59000, max: 99000, tagline: '빈티지 워싱 · 오버핏', tags: ['무료배송', '신제품'] },
      { item: '캔버스 스니커즈', shape: 'sneaker', photo: 'assets/products/p7.jpg', min: 39000, max: 79000, tagline: '쿠션 인솔 · 4계절', tags: ['무료배송', '신제품'] },
      { item: '미니 크로스백', shape: 'bag', photo: 'assets/products/p8.jpg', min: 29000, max: 59000, tagline: '데일리 나일론 · 3포켓', tags: ['무료배송', '신제품'] },
      { item: '클래식 트렌치코트', shape: 'trench', photo: 'assets/products/p27.jpg', min: 79000, max: 159000, tagline: '방수 코튼 · 허리 벨트', tags: ['무료배송', '신제품'] },
      { item: '캐시미어 블렌드 머플러', shape: 'scarf', photo: 'assets/products/p28.jpg', min: 19900, max: 49000, tagline: '극세사 울 70% · 180cm', tags: ['무료배송', '신제품'] },
      { item: '경량 패딩 점퍼', shape: 'padding', photo: 'assets/products/p29.jpg', min: 59000, max: 129000, tagline: '덕다운 80% · 240g 초경량', tags: ['무료배송', '신제품'] },
      { item: '천연 레더 벨트', shape: 'belt', photo: 'assets/products/p30.jpg', min: 15900, max: 39900, tagline: '이탈리안 소가죽 · 자동 버클', tags: ['무료배송', '신제품'] },
      { item: '편광 선글라스', shape: 'sunglasses', photo: 'assets/products/p31.jpg', min: 19900, max: 59900, tagline: 'UV400 · 데일리 라운드', tags: ['무료배송', '신제품'] },
      { item: '워시드 볼캡', shape: 'cap', photo: 'assets/products/p32.jpg', min: 12900, max: 29900, tagline: '오염 방수 코팅 · 6패널', tags: ['무료배송', '신제품'] },
      { item: '니트 가디건', shape: 'cardigan', photo: 'assets/products/p33.jpg', min: 29900, max: 79000, tagline: '울 30% · 오버핏 라운드', tags: ['무료배송', '신제품'] },
      { item: '데일리 백팩', shape: 'backpack', photo: 'assets/products/p34.jpg', min: 29900, max: 69900, tagline: '20L 대용량 · 노트북 수납', tags: ['무료배송', '신제품'] },
      { item: '조거 팬츠', shape: 'jogger', photo: 'assets/products/p35.jpg', min: 19900, max: 49900, tagline: '4way 신축성 · 밴딩 허리', tags: ['무료배송', '신제품'] }
    ],
    '식품': [
      { item: '프로틴칩', shape: 'chips', photo: 'assets/products/p9.jpg', min: 14900, max: 29900, tagline: '박스 세트 · 고단백 스낵', tags: ['무료배송', '신제품'] },
      { item: '콜드브루 원액', shape: 'bottle', photo: 'assets/products/p10.jpg', min: 14900, max: 29900, tagline: '100% 아라비카 · 무가당', tags: ['무료배송', '신제품'] },
      { item: '저당 그래놀라', shape: 'granola', photo: 'assets/products/p11.jpg', min: 12900, max: 24900, tagline: '당류 2g · 견과 듬뿍', tags: ['무료배송', '신제품'] },
      { item: '말차 라떼 믹스', shape: 'matcha', photo: 'assets/products/p12.jpg', min: 11900, max: 22900, tagline: '제주 유기농 말차 · 개별포장', tags: ['무료배송', '신제품'] },
      { item: '유기농 콤부차', shape: 'kombucha', photo: 'assets/products/p36.jpg', min: 14900, max: 29900, tagline: '제로 슈거 · 120ml 12병', tags: ['무료배송', '신제품'] },
      { item: '아몬드 브리즈', shape: 'almondmilk', photo: 'assets/products/p37.jpg', min: 11900, max: 24900, tagline: '고소한 아몬드 100% · 무첨가', tags: ['무료배송', '신제품'] },
      { item: '하루한봉 견과류', shape: 'nuts', photo: 'assets/products/p38.jpg', min: 14900, max: 29900, tagline: '매일 한 봉 · 25g 30포', tags: ['무료배송', '신제품'] },
      { item: '드립백', shape: 'dripbag', photo: 'assets/products/p39.jpg', min: 11900, max: 24900, tagline: '스페셜티 원두 · 10g 30봉', tags: ['무료배송', '신제품'] },
      { item: '유청 프로틴 쉐이크', shape: 'protein', photo: 'assets/products/p40.jpg', min: 19900, max: 39900, tagline: '단백질 27g · 초코맛', tags: ['무료배송', '신제품'] },
      { item: '무설탕 다크초콜릿', shape: 'darkchoco', photo: 'assets/products/p41.jpg', min: 11900, max: 24900, tagline: '카카오 85% · 말토스 제로', tags: ['무료배송', '신제품'] },
      { item: '탄산수', shape: 'sparkling', photo: 'assets/products/p42.jpg', min: 8900, max: 19900, tagline: '제로 칼로리 · 500ml 20병', tags: ['무료배송', '신제품'] },
      { item: '흑임자 라떼', shape: 'blacksesame', photo: 'assets/products/p43.jpg', min: 9900, max: 19900, tagline: '국산 흑임자 35% · 무가당', tags: ['무료배송', '신제품'] }
    ],
    '리빙': [
      { item: '에스프레소 머신', shape: 'espresso', photo: 'assets/products/p14.jpg', min: 149000, max: 259000, tagline: '15바 압력 · 밀크프로더', tags: ['무료배송', '신제품'] },
      { item: '인체공학 의자', shape: 'chair', photo: 'assets/products/p13.jpg', min: 179000, max: 299000, tagline: '허리받침 · 4D 팔걸이', tags: ['무료배송', '신제품'] },
      { item: '무드등', shape: 'lamp', photo: 'assets/products/p15.jpg', min: 22900, max: 49000, tagline: '3단계 밝기 · 타이머', tags: ['무료배송', '신제품'] },
      { item: '메모리폼 베개', shape: 'pillow', photo: 'assets/products/p16.jpg', min: 39000, max: 69000, tagline: '체형 맞춤 경추지지', tags: ['무료배송', '신제품'] },
      { item: '수납 트롤리', shape: 'trolley', photo: 'assets/products/p17.jpg', min: 34900, max: 59000, tagline: '3단 원목 · 바퀴 포함', tags: ['무료배송', '신제품'] },
      { item: '우드 디퓨저', shape: 'diffuser', photo: 'assets/products/p44.jpg', min: 15900, max: 34900, tagline: '천연 에센셜오일 · 3개월 지속', tags: ['무료배송', '신제품'] },
      { item: '스탠드 선풍기', shape: 'fan', photo: 'assets/products/p45.jpg', min: 39900, max: 89900, tagline: '무소음 BLDC · 12단 풍량', tags: ['무료배송', '신제품'] },
      { item: '물걸레 로봇청소기', shape: 'robotvacuum', photo: 'assets/products/p46.jpg', min: 299000, max: 499000, tagline: '자동 물걸레 세척 · 5000Pa', tags: ['무료배송', '신제품'] },
      { item: '음파 전동 칫솔', shape: 'toothbrush', photo: 'assets/products/p47.jpg', min: 19900, max: 49900, tagline: '분당 4만회 진동 · 무선 충전', tags: ['무료배송', '신제품'] },
      { item: '머그컵 4종 세트', shape: 'mugset', photo: 'assets/products/p48.jpg', min: 19900, max: 42900, tagline: '국내 도예가 제작 · 350ml', tags: ['무료배송', '신제품'] },
      { item: '소이 아로마 캔들', shape: 'candle', photo: 'assets/products/p49.jpg', min: 12900, max: 29900, tagline: '천연 소이왁스 · 50시간 연소', tags: ['무료배송', '신제품'] },
      { item: '무선 핸디청소기', shape: 'handvac', photo: 'assets/products/p50.jpg', min: 49900, max: 109000, tagline: '흡입력 15000Pa · 35분 사용', tags: ['무료배송', '신제품'] }
    ]
  };

  const GEN_TEMPLATES = Object.values(GEN_ITEMS).flat();

  function findGenTemplateFor(g) {
    if (!g || typeof g !== 'object') return null;
    const name = typeof g.name === 'string' ? g.name : '';
    if (name) {
      const byItem = GEN_TEMPLATES.find((t) => name === t.item || name.endsWith(' ' + t.item));
      if (byItem) return byItem;
    }
    if (g.shape) {
      const byShape = GEN_TEMPLATES.find((t) => t.shape === g.shape);
      if (byShape) return byShape;
    }
    if (isRealPhoto(g.photo)) {
      const exact = GEN_TEMPLATES.find((t) => t.photo === g.photo);
      if (exact) return exact;
    }
    return null;
  }

  /* 저장된 생성 상품(photo 없음 또는 data:image/svg…)을 GEN_ITEMS 매칭 → 실사 사진 경로로 자동 마이그레이션 */
  function resolveProductPhoto(g) {
    if (g) {
      if (isRealPhoto(g.photo)) return g.photo;
      if (isRealPhoto(g.img)) return g.img;
      if (isRealPhoto(g.imgWide)) return g.imgWide;
    }
    const tpl = findGenTemplateFor(g);
    if (tpl && isRealPhoto(tpl.photo)) return tpl.photo;
    if (g && g.id) {
      const base = BASE_SPECS.find((b) => b.id === g.id);
      if (base && isRealPhoto(base.photo)) return base.photo;
    }
    return DEFAULT_PHOTO;
  }

  function pick(arr, rand = Math.random) { return arr[Math.floor(rand() * arr.length)]; }
  function randInt(min, max, rand = Math.random) { return Math.floor(rand() * (max - min + 1)) + min; }

  let genCounter = 0;
  function generateImaginaryProduct(existingBrands = [], rand = Math.random) {
    const categories = Object.keys(GEN_ITEMS);
    const category = pick(categories, rand);
    const tpl = pick(GEN_ITEMS[category], rand);
    // 브랜드명 조합 (기존 브랜드와 겹치지 않게 최대 20회 시도)
    let brand = '';
    for (let i = 0; i < 25; i++) {
      brand = `${pick(GEN_PREFIX, rand)}${pick(GEN_SUFFIX, rand)}`;
      if (!existingBrands.includes(brand)) break;
    }
    const street = r100(randInt(tpl.min, tpl.max, rand));
    const msrp = r100(street * (1.32 + rand() * 0.28));
    const anchor = randInt(0, 4, rand);
    genCounter += 1;
    const id = `gen-${Date.now()}-${genCounter}`;
    return hydrateProduct({
      id, brand,
      name: `${brand} ${tpl.item}`,
      category, msrp, street,
      photo: tpl.photo,
      tagline: tpl.tagline,
      tags: tpl.tags,
      badge: 'NEW',
      rating: Math.round((4.4 + rand() * 0.5) * 10) / 10,
      reviews: randInt(48, 2400, rand),
      anchor,
      isGenerated: true,
      createdAt: Date.now()
    });
  }

  window.IS = {
    num, won, r100,
    PLATFORMS, PLATFORM_ORDER, platformLogoSvg,
    buildOffers,
    BASE_PRODUCTS, AD_UNITS, CATALOG_META,
    LUXURY_PRODUCTS, LUXURY_SPECS, VIP_TIERS,
    JOBS: JOBS_WITH_PAY, calcPayroll,
    GEN_ITEMS, DEFAULT_PHOTO, isRealPhoto, resolveProductPhoto,
    generateImaginaryProduct
  };
})();
