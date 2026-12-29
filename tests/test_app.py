#!/usr/bin/env python3
"""상상 쇼핑 모바일 웹앱(PWA) v39 — Playwright(390×844) 전체 검증 + 스크린샷 147장.

v31 Phase 1: 거대 app.js → js/*.js 20개 모듈 분리 · 구 자유 직업 선택(JOBS) 잔재 제거 · 이미지 491장 WebP 전환 · is-cache-v39.
v35: 약관·배너 정리(광고 안내 라벨·4개 오리지널 메종) · 설정 탭 모든 데이터 초기화 2단계 모달 · app-ads.txt · ㅅ 3개 삼각형 새 앱 아이콘.
v36: 내부 메인 브랜드 로고를 새 앱 아이콘(ㅅ 3개 삼각형 #0B2A6B/화이트)으로 교체 — 상단 헤더 · 설정 탭 앱 정보 카드 · 라이트 #E2E8F0 1px 보더/다크 흰 배지.
v37: 할인 중복 표시 제거(쿠폰 1장은 개별 줄만 · 2장 이상만 총 할인 합계 소계) · 가격 수학 불변식 자동 검증 · 해외 직배송 11개국 15개 국제공항 + 외곽 랜덤 납품업체·물류창고 · 스크린샷 144~147.
v38: 주간 카탈로그 개편(2026년 12월 5주차) — 비전자 6종 교체 · 전자기기 11종 차세대 업그레이드 · 신규 가전 5종 · is-cache-v38.
v39: UI 개편 — 메종 백화점 하단 탭 제거 → 메인 상단 바 고정 버튼 · 하단 3탭(쇼핑/장바구니/마이쇼핑) · 마이쇼핑 통합(계정정보 → 주문내역 → 설정 · 정보 및 약관은 설정 안 중첩) · is-cache-v39.
소스 문자열 검증은 src/modules.json loadOrder 모듈을 합쳐서 검사합니다.

검증 범위
  1) 직업 선택 온보딩(7종) · 세후 월급 · 하단 내비게이션 6탭(쇼핑/🏛️ 백화점/🛒 장바구니/주문내역/월급·지갑/설정 · v26 지갑 탭이 오른쪽에서 두 번째)
  2) 데이터 불변식: 상품별 1~4개 몰 입점, 번개전자 30종(15종 50% 단독), 모노옷장 의류 전용 15종(80% 단독),
     백화점 100% 단독 26종(패션·럭셔리 하우스 4곳 + 고메 식품관 미식 브랜드 5곳 + 테크·오디오 브랜드 1곳),
     전 브랜드 전문 카테고리 엄격 분리, 배달비 정책, 12개월 테마/빅세일 쿠폰
  3) 피드 129종 + 네이티브 AD 4종 + 카탈로그 메타 + 전체 실사 사진 159종 naturalWidth>0 & 720×720
  4) 7개 플랫폼 전용 UI 전환(헤더 배너 · data-platform CSS 변수 · 홈/상품 · 🎁 이벤트/쿠폰 탭)
  5) ✨ 새 가상 브랜드 생성
  6) 월간 이벤트 페이지(12월 윈터 홀리데이 페스타 · 11월 블랙프라이데이 · 8월 일반월) · 빅세일 쿠폰 상향
  7) 이벤트 페이지에서만 쿠폰 발급 → 상품 상세 자동/선택 적용 · 미발급 시 이벤트 페이지 이동 CTA
  8) 단독판매 상세(타 몰 없음) · 번개전자 스펙/에너지/성능 배지 · 모노옷장 단독판매
  9) 백화점 VIP · 브랜드관 10곳 별도 UI(시그니처 컬러·히스토리·취급 카테고리·전용 컬렉션) · 명품 배달비(10,000원/40만원 무료)
 10) 플랫폼별 분리 장바구니(6개 서브탭 · 수량 조절 · 배지 · 백화점 제외) · 합산 결제 · 배달비 3천/4만·5천/10만
 11) 단일 결제 · 상상페이 · 주문/영수증 · 국내/해외 배송 지도 · 월급·지갑 · 잔액 부족 차단 · 새로고침 영속성
 12) 콘솔/페이지 에러 0 · 실패 요청 0 · 서비스 워커 is-cache-v14

v7 추가 검증
 13) 포털(전체) ↔ 개별 쇼핑몰 독립 사이트 전환(← 상상 포털 · 몰 전용 상단바/내비 · 포털 칩 제거 · 테마 배경)
 14) 몰별 완전히 다른 상품란 레이아웃(새빵 1열 새벽 리스트 · 풀마켓 스토어 2열 · 타임픽 타임딜 · 모노옷장 3:4 룩북 ·
     직구포트 3열 콤팩트 타일 · 번개전자 2열 사진 전용 그리드(v27))
 15) 몰별 독립 가상 판매량과 실시간 랭킹(5초 자동 갱신 · ↻ 지금 갱신 · 1위/2위/3위 · ▲▼ 순위 변동 · 모달 열림 시 갱신 유지)
 16) 가상 리뷰·별점 시스템(몰별로 다른 평균/분포/리뷰 3~6개 · 별점 선택 + 한줄 리뷰 작성 localStorage 저장)
 17) 백화점(dept) 카드·브랜드관·상세에 별점/리뷰 0건(완전 제외)

v8 추가 검증
 18) 백화점 명품 하우스 vs 고메 브랜드 엄격 분리: 패션 하우스 4곳(가방·트렁크·트렌치코트·가죽 액세서리 /
     트위드·캐시미어 코트·드레스·니치 향수·18K 주얼리 / 이탈리안 수트·벨벳 블레이저·드레스·가죽 잡화 /
     패션·시계·향수)은 식품 0건, 고메 식품관 5개 브랜드(산도메니코·미야자키 프라임·탐라과원·메종 슈크레·카스피아)는
     식품만, 테크·오디오 브랜드(노르드 사운드)는 하이엔드 오디오만 취급
 19) 오픈마켓·번개전자·광고의 모든 브랜드가 단일 카테고리 원칙 준수(포켓브루=식품, 클라우드핏=테크 등)
 20) 실시간 생성 엔진(GEN_BRANDS_BY_CAT): 카테고리별 전용 접미사 풀만 사용(식품 ~키친/팩토리/농원/로스터스 등)

v10 추가 검증 (합법 광고 4종 · AdSense·AdMob 체험)
 21) 인피드 광고: 상품 4개마다 최대 1개 · 15px+ AD 배지 · 광고 안내(ⓘ) · 카드 전체/여백 비클릭(제목·CTA만 클릭)
 22) 검색 결과: 최상단 스폰서 1칸만 노출 · 추가 인피드 광고 없음
 23) 하단 Adaptive 배너: 탭바 위 50~56px · 본문/결제 버튼과 16px+ 안전 간격 · × 닫기 세션 유지
 24) 보상형 플레이어 모달(5초 카운트다운·진행바·사전 고지·중단하고 닫기) → 상세 비밀 15% 쿠폰 · 월급·지갑 +500,000원·내역 · 20배속 해금
 25) 전면 광고: 결제 후 배송 추적 전환 시 180초 쿨타임당 최대 1회 · 우측 상단 큰 닫기 (X) 버튼

v11 추가 검증 (수동 쿠폰 조합 · 최대 할인 한도 · 장바구니 버그 수정)
 26) 쿠폰 현실화: 정률 5·7·10·12·15% + 모든 정률 쿠폰 maxDiscount(3천/5천/1만/1.5만)·minOrder,
     정액 2,000/3,000/5,000/10,000원, 플랫폼·정액·카테고리·브랜드(base 1택)·중복(stack 1택)·카드(card 1택) 6종
 27) 상세 쿠폰 수동 선택: 기본 미적용 → 직접 클릭해 기본 1 + 중복 1 + 카드 1 조합, 같은 슬롯 교체 규칙,
     maxDiscount 클램핑(109,000의 12%=13,080 → 10,000원), '내 조합 vs 최대 가능 조합' 피드백·최대 할인 달성 배지
 28) 조건부 차단 사유 표시: 브랜드 전용('아우라랩스 전용') · 카테고리 전용('테크 전용') · 최소 주문금액('최소 30,000원 이상')
 29) 장바구니 상품 행 쿠폰 선택기: 행 내부 발급(받기) 즉시 잠금→쿠폰 전환·재렌더링, 기본/중복/카드 선택 즉시
     라인 할인·상품 합계·쿠폰 할인·최종 결제금액 갱신, 무료배송 기준은 상세·장바구니 모두 쿠폰 할인 전 금액으로 일관
 30) 장바구니 ↔ 이벤트 페이지 왕복(돌아가기 바) 발급 현황 100% 동기화 · 수량 변경 시 쿠폰 재계산 · 서비스 워커 is-cache-v12

v12 추가 검증 (전 상품 카테고리별 상세 설명 이미지 · 109종)
 31) 일반 79 + 광고 4 + 백화점 26 = 109종 전 상품에 detailImg(assets/details/{stem}.webp) 연결 · 700px 폭 세로형 JPEG 109장 존재·용량 관리
 32) GEN_ITEMS 실시간 생성 템플릿 50종 photo → detailImg 매칭 · 생성 상품 상세 모달에서 매칭 상세 이미지 로드
 33) 상세 모달 구매·쿠폰 영역(mall-panel) 아래 '상품 상세 설명' 섹션 · 모달 폭에 여백 없이 꽉 차게 표시(naturalWidth=700 · 가로 넘침 0)
 34) 카테고리별 로드 확인: 모노옷장 패션(ots1) · 리빙·케어(p44) · 번개전자(elec2) · 테크(p1) · 식품(p9) · 광고(ad1) · 백화점 패션(lux9) · 고메(lux_food1) · 향수(lux15) · 노르드 사운드(lux5)
 35) 서비스 워커 is-cache-v12 런타임 캐시에 상세 설명 이미지 저장 · 스크린샷 36~40 상세 설명 화면

v13 추가 검증 (가격비교 → 쇼핑몰 상품 판매 페이지 · 몰 전용 추가 쿠폰 · 리뷰/상세 이미지 배치 · detailImg 전수)
 36) 가격비교 뷰(compare)는 비교·몰 선택 진입에 집중하고 리뷰·상품 설명 이미지는 몰 판매 페이지(mall)에 배치
 37) 가격비교 몰 행/버튼 클릭 → 브랜드 컬러·헤더가 적용된 해당 몰 상품 판매 페이지(서브페이지)로 이동 · ← 가격비교로 돌아가기
 38) 판매 페이지 내 몰 전용 추가 쿠폰(3만원 이상 5% 최대 5,000원 / 3만원 미만 1,000원) 다운로드 → 즉시 적용 · 기존 조합과 중복
 39) 판매 페이지 리뷰·별점·작성 폼 + 상품 설명 이미지(naturalWidth 700) 표시 · 단독판매/몰 사이트 진입은 판매 페이지 바로 열림
 40) 일반 79 + 광고 4 + 백화점 26 + 실시간 생성 + 레거시 customProducts 전수 detailImg 확정·로드 에러 0 · 캔버스 동적 상세 렌더러 보장 · is-cache-v13

v14 추가 검증 (기존 5개 카테고리 균등 +50종 신상품 · AI 실사 사진 50장 · 카테고리별 상세 설명 이미지 50장)
 41) 기존 카테고리 체계(테크·패션·식품·리빙·가전) 그대로 유지 — 각 카테고리에 정확히 +10종씩 균등 추가(총 129종)
 42) 신규 가상 브랜드 50개 전부 기존 브랜드와 중복 없음 · 1브랜드 = 1카테고리 원칙(신상품 50종 = 신규 브랜드 50개)
 43) 일반 쇼핑몰 신상품 40종 중 4종(10%) 한 몰 단독판매(새빵 p53 · 직구포트 p70 · 타임픽 p78 · 풀마켓 p85) · 번개전자 신상품 5종 단독/5종 공유 → 30종 중 15종(50%) 단독
 44) 신상품 AI 실사 사진 50장(720×720 JPEG) + 카테고리별 상세 설명 이미지 50장(700px 폭) 전부 존재·로드 · 전 상품 detailImg 100% 매칭
 45) 신상품 판매 페이지·리뷰·쿠폰·실시간 랭킹 연동 · 서비스 워커 is-cache-v14

v15 추가 검증 (메인 판매량 실시간 재정렬 · 정렬 컨트롤 · 하루 단위 리뷰 수 증가와 일일 갱신 기록)
 46) 메인 포털 피드 기본 판매량 내림차순 정렬 · 실시간 판매량 증가(↻ 지금 갱신·5초 자동 타이머)에 따라 배열 순서 변동 · ▲ 상승/급상승 배지
 47) 앱 새로고침 시 저장된 판매량을 복원하고 경과 틱만큼 따라잡아 판매량·배열 변동 체감
 48) 정렬 컨트롤: 판매량·리뷰 수·가격 × 내림차순/오름차순 6가지 조합 메인 피드 + 개별 쇼핑몰(새빵) 모두 정확 · 선택 상태 localStorage 저장
 49) 하루 단위 리뷰 수 증가(+1일 시뮬레이션) · 날짜별 일일 리뷰 갱신 기록(날짜·+총 N건 증가·상위 증가 상품 TOP 3) localStorage 저장/모달 열람 · 날짜 경과 백필 · 서비스 워커 is-cache-v16


v17 추가 검증 (모바일 UI 간결화)
 50) 하단 고정 고지 띠 제거 → 월급·지갑 탭 하단 1회 표시 · 카탈로그 메타 월급·지갑 탭으로 이동 · 개발/메타 알약 태그 제거
 51) 메인 포털 3겹 이내 압축(헤더·플랫폼 칩·카테고리+정렬) · 첫 화면 상품 4개 통째로 노출 · 카드 3줄(브랜드·상품명 / 할인% 가격 / ★평점 (리뷰) · N개 몰) · 이미지 위 배지 1개+하트만
 52) 우측 상단 컴팩트 정렬 드롭다운(판매량/리뷰 수/가격 × 높은순/낮은순 6조합) — 메인·개별 몰 모두 · 바깥 클릭 닫힘 · localStorage 저장
 53) 카드에서 뺀 정보(정가·카테고리·스펙·실시간 판매량/증가분·현재 순위·▲ 급상승·일일 리뷰 갱신 기록)를 상품 상세에서 모두 확인 · 상세 ↻ 판매량 지금 갱신
 54) 개별 몰 히어로 배너 40~50% 축소 · 랭킹 바/특가 태그 줄/메타 알약/리뷰 기록 버튼 제거 · 백그라운드 5초 틱 유지
 55) 상세 하단 1줄 초슬림 결제 바(가격+장바구니+결제하기, 약 6%) · 본문 결제 금액 요약 카드 · 쿠폰 조합 기본 접힘 → 탭 시 수동 조합 그대로 동작 · 장바구니 안내 ⓘ·쿠폰 요약 1줄 접힘 · 서비스 워커 is-cache-v17

v18 추가 검증 (사진 중심 미니멀 목록 카드 · 취소선 원가 · 썸네일 확대)
 56) 메인 포털·6개 몰 목록 카드에서 평점·리뷰 수·판매량·증가분·순위·카테고리·신상/인기/단독 배지 0건 (이미지 위엔 찜 하트만, 광고 카드 AD·ⓘ 유지) · 타임픽 카드 카운트다운 제거
 57) 할인 상품마다 희미한 회색(#9ca3af)·취소선·11px 원가(정가) 표시 · 메인 2열 카드 4:5 세로형 썸네일(≥200px) · 개별 몰 썸네일 120px 확대
 58) 상품 클릭 상세(가격비교·몰 판매 페이지)에는 뺀 정보(평점·리뷰 수·판매량·증가분·순위·카테고리·스펙·일일 리뷰 기록) 모두 유지 · 서비스 워커 is-cache-v18 · v18 스크린샷 60~62

v19 추가 검증 (전 몰 태그 제거 · 취소선 원가 판매가 바로 옆 배치)
 59) 메인 포털·6개 몰(새빵·풀마켓·타임픽·모노옷장·직구포트·번개전자)·검색 결과·백화점(메인/브랜드관/상품 목록)의 모든 상품 카드에서 썸네일 배지·카테고리 태그·신상/인기/베스트/단독/단독판매/한정·스펙/에너지 배지 0건 (광고 AD·ⓘ·광고 표시, 찜 하트, 새빵/번개전자 담기 버튼만 유지) · 백화점 카드의 라인 배지·모노그램·리본·카테고리 칩·단독/배송 문구 제거(상세에는 유지)
 60) 회색 취소선 원가가 판매가 바로 오른쪽 같은 줄에 배치(희미한 회색 #9ca3af · line-through · 10.5~11px) — 메인 2열·새빵 1열·풀마켓 2열·타임픽 2열·모노옷장 2열·번개전자 1열·백화점 2열(VIP 우대 상품) 전수 한 줄, 직구포트 3열만 좁아서 깔끔하게 줄바꿈 · 가로 넘침 0
 61) 서비스 워커 is-cache-v19 · v19 스크린샷 63~66 (백화점 VIP 우대 원가 증빙 67 포함)

v20 추가 검증 (원가 판매가 바로 윗줄·왼쪽 정렬 · 줄무늬 제거 · 상세 결제 금액 요약 카드 삭제)
 62) 모든 상품 카드(메인 포털·검색 결과·광고 카드·새빵·풀마켓·타임픽·모노옷장·직구포트·번개전자·백화점 VIP)에서 회색 취소선 원가가 판매가 바로 윗줄·왼쪽 정렬(.card-price-stack) — 원가 줄바꿈 간격 1px 이내, 가로 넘침 0, 앞뒤 공백·패딩·border·~(가격 범위) 없이 가격 텍스트에만 가로줄(줄무늬 잔상 0)
 63) 상품 상세(가격비교·몰 판매 페이지)의 '결제 금액 요약' 카드(정가·몰가·쿠폰·카드 할인·혜택 N개 적용·무료배송 게이지·절약 pill) 삭제 · 하단 초슬림 결제 바·쿠폰 적용 접힘 아코디언·실시간 판매 정보 카드·상세 설명 이미지·리뷰·정가 취소선 유지 · 상세 취소선에도 앞뒤 공백/패딩/~ 없음
 64) 모든 목록 카드 태그 0건 · 광고 AD·ⓘ·광고 표시 유지 · 서비스 워커 is-cache-v20 · v20 스크린샷 68~71

v21 추가 검증 (스토어 스타일 상세 · 풀폭 스와이프 갤러리 · 색상 바리에이션 · 라이프스타일 컷)
 65) 상품 상세(가격비교·몰 판매 페이지) 풀폭(390px) 1:1 대형 스와이프 갤러리(scroll-snap x mandatory · 1/N 카운터 · 좌우 버튼 · 도트)
     · 상품당 2장 이상 갤러리(대표 원본 → AI 라이프스타일 컷 12종 → 색상 컷 / 나머지 147종은 디테일 확대 컷) · 전 상품 159종 갤러리 이미지 720×720 로드
 66) 색상 바리에이션 7종(테크 4: p1 p54 elec6 elec12 · 패션 3: p5 p6 p34) 각 2색 추가 컷(총 14장) · 색상 스와치 탭 → 해당 색상 슬라이드 즉시 이동 · 선택 상태 저장·복원
     · 장바구니/결제 옵션명 반영
 67) 스토어 정보 배치: 브랜드·상품명 → ★평점·N건 리뷰(클릭 시 리뷰 섹션 스크롤) → 취소선 원가 → 할인% 판매가 + 빨간 최대할인가 + 우측 [🎟️ 쿠폰 받기]
     → 🚚 무료배송/도착 예정 → 적립·혜택·배송 2열 표 → '4점 이상 리뷰가 OO%예요' 가로 스크롤 리뷰 요약 카드 → 다른 구성 상품 골라 담기 가로 캐러셀(8개 · 하트/담기 · 탭 시 이동)
 68) 기존 실시간 판매 정보·몰별 가격비교·상세 설명·리뷰 전체·하단 초슬림 결제 바 유지(결제 금액 요약 카드 없음) · 서비스 워커 is-cache-v21 · v21 스크린샷 72~75

v22 추가 검증 (전 상품 159종 AI 실사 라이프스타일 컷 전수 교체 · _detail.webp 삭제)
 69) 전 상품 159종 gallery 2번째 슬라이드가 assets/gallery/{id}_life.webp · _detail.webp 참조 0건 · assets/gallery/ = _life.webp 159 + _color_*.webp 14 = 173장
     · 백화점 럭셔리 상세도 풀폭 스와이프 갤러리(2 / N) · 서비스 워커 is-cache-v22 · v22 스크린샷 76~79

v23 추가 검증 (가격 단일 진실 공급원 · 배송 추적 0.05배 속도 · 단계별 정차 대기)
 70) offerQuote() 단일 계산 — 목록 카드(쿠폰 전 판매가·정가 대비 할인%) ↔ 가격비교 몰별 행(판매가 · 최대할인가 · 배송비 · 배송비 포함 최종 결제가)
     ↔ 몰 판매 페이지 상단(판매가·최대할인가) ↔ 하단 결제 바 ↔ 결제창 ↔ 장바구니가 상품 25종 · 몰 행 30개+에서 1원 단위 일치 · 쿠폰 발급 전/후·최대 조합 == 최대할인가 · 색상 선택 · 스크린샷 80~81
 71) 실시간 배송 추적 1x 속도 = 기존(30초)의 0.05배(전 구간 이동 600초 · 20배 느림) · 단계별 정차 시간(최초 거점 10분~5시간 · 물류허브 2~12시간 · 지역거점 1~4시간)
     주문 ID 기준 랜덤 배정·localStorage 유지 · 정차 중 차량 정지·‘정차 대기 중 · 출발까지 OO 남음’ 표시·0이 되면 출발 · 서비스 워커 is-cache-v23 · 스크린샷 82
 72) 동적 상세 캔버스(IS.renderDynamicDetail) 가상 브랜드 아이덴티티(IS.brandIdentityOf) — 로고 엠블럼 배지(우상단)·한/영 워드마크·브랜드 무드 밴드(팔레트·스토리) 자동 렌더

v24 추가 검증 (설정 탭 · 다크 테마 · 앱 정보/약관 · 4개국어 자동 감지/전환)
 73) 하단 내비게이션 6탭(설정 추가) · 설정 탭에서 테마(라이트/다크/기기 설정 자동) 전환·localStorage 유지·새로고침 후 유지 ·
     다크 테마에서 주요 화면 대비/에러 0
 74) 설정 탭 앱 정보(앱 이름·버전 v29·캐시 is-cache-v29·가상 플랫폼/결제/배송 안내) · 이용약관 · 개인정보처리방침 · 오픈소스/라이선스/문의 열람
 75) 4개국어(ko·en·ja·es) 선택 즉시 화면 전환(새로고침 없음)·document.documentElement.lang 갱신 · 기기 언어 자동 감지(ja-JP→ja · en-US→en · es-ES→es · fr-FR→ko)
     · 서비스 워커 is-cache-v24 · v24 스크린샷 83~86

v25 추가 검증 (고정 가상 배송지 제거 · 첫 실행 배송지 등록 · 실제 주소 검색/상세주소 · 주변 물류센터 실도로 경로)
 76) 고정 가상 배송지(서울 양천구 우리 집 · DELIVERY.DESTINATIONS) 제거 · localStorage shippingAddress 저장 ·
     첫 실행(배송지 없음) 시 배송지 등록 모달 자동 표시 · 건너뛰기 후 주문/결제/배송 추적 진입 시 등록 필수 안내
 77) 실제 주소 검색: 단일 통합 검색 입력창(OpenStreetMap Nominatim + 검색어 정제/재시도 + 로컬 폴백) → 후보 선택 → 상세주소 입력 →
     좌표 확인(미니맵 핀) → 저장 · 새로고침 유지 · 설정 탭 '배송지 관리'에서 변경
 78) 서로 다른 지역(부산 해운대구 vs 강원 강릉시 vs 서울 송파구): 도착지 마커 좌표 == 등록 주소 좌표 ·
     Haversine 최단거리 지역거점(부산 동부 / 강원 강릉 / 서울 강남) 자동 선택 · 타임라인 최종 단계에 도로명+상세주소 ·
     상태 배지/주소 스트립에 입력 주소·주변 물류센터명 표시 · 지도 도착지 핀 tooltip/popup
 79) 결제창(단일·장바구니·VIP)에 배송지 표시 · 다크 테마 + English/日本語 주소 등록/수정 화면 호환 · 콘솔 에러 0 ·
     서비스 워커 is-cache-v25 · v25 스크린샷 87~90

v26 추가 검증 (상단 헤더 정렬 수정 · 잔액 로고 아이콘 버튼 · 장바구니 탭 잔액 · 하단 탭 순서)
 80) 360px·390px(·430px) × 4개국어(ko/en/ja/es) × 라이트/다크 상단 헤더: 브랜드 타이틀/부제 text-align: left·1줄(클리핑 0)·
     헤더 가로 넘침 0 · 우측 잔액 버튼은 상상페이 로고 SVG 아이콘만(가시 금액/BALANCE 텍스트 0 · 원형 · aria-label에 잔액) · 겹침 0
 81) 하단 내비게이션 탭 순서: 쇼핑 | 백화점 | 장바구니 | 주문내역 | 월급·지갑 | 설정 (지갑 탭이 오른쪽에서 두 번째) · 4개국어 라벨
 82) 장바구니 탭 본문에만 상상페이 잔액 한 줄 카드(로고 + 잔액 + 결제 가능/부족 배지) — 쇼핑·백화점·주문내역·설정 탭 및 상단 헤더에는 금액 0 ·
     서비스 워커 is-cache-v26 · v26 스크린샷 91~95

v27 추가 검증 (번개전자 삼성닷컴형 2열 테두리 카드 그리드)
 83) 번개전자 몰 목록: 상단 가로 스크롤 카테고리 탭 바(선택 굵게 + 하단 밑줄) · [필터] 버튼 + 우측 정렬 드롭다운 ·
     필터 패널(가격대 4구간 + 상품 유형 단독판매/색상 선택) 즉시 필터·초기화·적용 ·
     가로 2열 둥근 테두리 카드(#007d94 틸 보더 · 동일 높이 · 구매하기 버튼 margin-top:auto 하단 정렬) ·
     카드 내부: 라벨(틸) → 사진 갤러리(갤러리 수만큼 도트·도트/스와치/스와이프 전환) → 상품명 → 모델코드(LE+영숫자, 30종 중복 0) →
     별점·리뷰 수(몰 리뷰 요약과 일치) → 색상명·원형 스와치(색상 옵션 상품 elec6·elec12 실제 전환) →
     최대 혜택가(offerQuote maxPrice·rate·▾ 안내 토글) → 포인트/월 납입 혜택 라인 → 구매하기 버튼 ·
     카드 이미지·제목·가격·구매하기 클릭 → 번개전자 판매 페이지(data-view=mall) 이동 ·
     목록 카드 ↔ 상세 판매 페이지 ↔ 가격비교 행 maxPrice·salePrice·rate 1원 단위 일치 ·
     4개국어(ko/en/ja/es) i18n + 다크 테마(딥 네이비 카드·톤 다운 틸 보더·구매하기 반전) ·
     타 플랫폼(포털·새빵·풀마켓·타임픽·모노옷장·직구포트·백화점) 카드 레이아웃 무영향 ·
     서비스 워커 is-cache-v27 · v27 스크린샷 96~98

v28 추가 검증 (차량 이동 속도 0.5배 — v29에서 배송지 UI·건너뛰기는 아래 v29로 대체)
 84) (v28) 단일 통합 주소 검색 UI → v29에서 [주소 찾기] Daum 우편번호 팝업 시트로 대체 · 500원 유료 건너뛰기 → v29 광고 시청으로 대체
 85) 차량 이동 속도 v23의 0.5배 추가 감속(MOVE_BASE_MS 600,000 → 1,200,000 · 전 구간 1,200초) · 서비스 워커 is-cache-v28 · v28 스크린샷 99~102

v29 추가 검증 (이동 건너뛰기 → 보상형 광고 시청 전환 · 배송지 [주소 찾기] → Daum 우편번호 팝업 시트 · 주소 중복 토큰 제거)
 86) 배송 추적 '다음 구간' 보상형 광고 전환 — 버튼 '🎬 다음 구간 (광고) →' · 안내 '보상형 광고 시청 후 다음 구간으로 이동'(500원 문구 0) ·
     클릭 시 즉시 이동 없이 보상형 광고 모달(data-kind="skip-leg", 5초 카운트다운) 오픈 · 중도 닫기/취소 시 구간 유지 ·
     시청 완료 시 상상페이 잔액 0원 변동·거래내역 추가 없이 다음 구간 이동 + 토스트 '🎬 광고 시청 완료 · 다음 구간으로 이동했어요' ·
     잔액 0원이어도 차단 없음 · 배송 완료 시 비활성(🏠 배송 완료) · 과거 delivery-skip 내역 표시 호환 · 4개국어 · 다크/라이트 · 콘솔/페이지 에러 0
 87) 배송지 등록/관리 모달 단순화 — 기본 화면은 읽기 전용 우편번호·도로명 주소 칸(또는 미등록 안내) + [주소 찾기] 버튼 하나 ·
     검색 입력창·빠른 칩·상시 Daum iframe/스크립트 0(클릭 시 지연 로드) · 선택 후 상세주소 입력란 + 미니 Leaflet 지도 핀 + [이 배송지로 저장] ·
     [주소 찾기] → 별도 Daum 우편번호 팝업 시트(닫기 ×, 다크 테마에서 헤더/프레임 다크 + Daum theme 옵션 전달) ·
     oncomplete 즉시 도로명·우편번호·지번·시도·시군구 채움 + 시트 자동 닫힘 → Nominatim 좌표 변환(실패 시 시·군·구 대표좌표 폴백) ·
     '서울특별시 종로구 종로구' 같은 연속 중복 토큰 제거 · 4개국어 · v29 스크린샷 103~106
 88) 서비스 워커 is-cache-v29 · i18n APP_VERSION v29/CACHE_VERSION is-cache-v29 · 콘솔/페이지 에러 0

v30 추가 검증 (가상 출근·커리어 21단계 레벨업 지갑 · 월급 한 달 1회 · 광고 야근은 점수만 · 주문내역 '실시간 배송 추적' 가독성 · SW 즉시 갱신)
 89) 지갑 탭 최상단 가상 출근 카드(현재 레벨·직업명·월급·다음 승진 월급 증가액·다음 직급 미리보기) · 자유 직업 선택 UI/구버전 광고 월급 버튼 완전 제거(0건)
     · 출석 점수 가로 진행률 바(transition width 0.5s · 그라데이션 · N / 30점 · P%) · 커리어 계급도 21단계 아코디언(기본 접힘·현재 위치)
 90) CAREER_LADDER 21단계 순서(건설 막노동 → … → 회장 → 재벌) · v34 현실화 월급 Lv.1 1,650,000 → Lv.2 1,850,000(+200,000) → Lv.3 1,950,000(+100,000) → Lv.4 2,050,000(+100,000) → Lv.5 2,200,000(+150,000) … Lv.21 2,000,000,000 (세후·월세 제외, 상위 직급 배당·투자·임대 포함)
     · 4개국어 명칭 · 광고는 점수만 지급 문구
 91) 정식 출근 하루 1회(중복 차단) · 연속 출근 +streak(5연속 +5점) · 출근 시 잔액·거래내역 변동 0 · 출근 직후 가로 바 증가 · 결근 하루 -1점(0점 하한)·연속 초기화·같은 날 중복 감점 없음
 92) 출석 30점 자동 승진 + 초과분 이월 · 승진 시 새 직업 월급 즉시 1회 지급('승진 월급 · {새 직업명}') · 월급은 한 달 1회(lastMonthlyPayMonth YYYY-MM) · 다음 달 재수령
 93) 광고 야근(kind=work-overtime) 5초 완주 → 출석 점수 +5점만(돈 0원) · 중도 닫기 지급 없음 · 승진 시 승진 월급만 정상 지급
 94) 주문내역 '실시간 배송 추적' 버튼(제목+국내/해외·OSRM·배속+열기 →) 라이트/다크 대비 4.5:1 이상 · 해외 직배송 배너 포함
 95) 서비스 워커 is-cache-v39 · skipWaiting/clients.claim/SKIP_WAITING · reg.update()/controllerchange 1회 리로드 가드 · 배송 추적 500원 차감 0건 · 보상형 광고 건너뛰기 유지 · v30 스크린샷 107~110

참고: 실행 시간이 긴 회귀는 env로 나눠 실행할 수 있습니다.
  IS_TEST_SPLIT_PART=1 IS_TEST_SPLIT_STATE=tests/_split_state.json python3 tests/test_app.py
  IS_TEST_SPLIT_PART=2 IS_TEST_SPLIT_STATE=tests/_split_state.json IS_TEST_CHECKPOINT_V29=1 python3 tests/test_app.py   (v23~v27까지)
  IS_TEST_SPLIT_PART=2 IS_TEST_SPLIT_STATE=tests/_split_state.json IS_TEST_RESUME_V29=1 python3 tests/test_app.py      (v29·v30·[17])
"""
import functools
import http.server
import json
import os
import re
import sys
import threading
from datetime import datetime, timedelta

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SHOTS = os.path.join(ROOT, 'screenshots')
REPORT_PATH = os.path.join(ROOT, 'tests', 'last-report.json')
os.makedirs(SHOTS, exist_ok=True)


def chromium_env():
    env = dict(os.environ)
    dep_root = '/workspace/tmp/chromedeps/root'
    if os.path.isdir(dep_root):
        dirs = []
        for base, _, files in os.walk(dep_root):
            if 'libnspr4.so' in files:
                dirs.append(base)
        if dirs:
            existing = env.get('LD_LIBRARY_PATH', '')
            env['LD_LIBRARY_PATH'] = ':'.join(dirs) + (':' + existing if existing else '')
    return env


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def read_saved(page):
    return page.evaluate("JSON.parse(localStorage.getItem('imaginary-shopping-v1') || 'null')")


def wait_toasts_clear(page, timeout=7000):
    # v21: 토스트 자동 소멸(2.65s)을 기다리지 않고 즉시 제거해 테스트 실행 시간을 줄입니다(토스트 내용 검증은 별도로 수행).
    page.evaluate("() => document.querySelectorAll('#toast-root .toast').forEach((t) => t.remove())")
    page.wait_for_function("document.querySelectorAll('#toast-root .toast').length === 0", timeout=timeout)


# v25: 기존 v1~v24 회귀 흐름용 테스트 초기 배송지 fixture.
# (v25 전용 컨텍스트는 fixture 없이 새로 시작해 첫 실행 배송지 등록 모달을 검증합니다.)
FIXTURE_ADDRESS = {
    'zonecode': '08050',
    'roadAddress': '서울 양천구 신정로 123',
    'jibunAddress': '서울 양천구 신정동 123',
    'detailAddress': '101동 1203호',
    'sido': '서울특별시',
    'sigungu': '양천구',
    'lat': 37.527,
    'lng': 126.856,
    'updatedAt': 1766000000000,
}
FIXTURE_ADDRESS_TEXT = FIXTURE_ADDRESS['roadAddress'] + ' ' + FIXTURE_ADDRESS['detailAddress']
FIXTURE_BALANCE = 3117200  # v30: 기존 v29 사용자 잔액(3,117,200원) 호환 fixture — 자유 직업 선택이 사라져 첫 입금이 없습니다
MAIN_FIXTURE_BALANCE = 6234400  # v30: 메인 회귀 컨텍스트(다수 결제)용 — 기존 v29 잔액 3,117,200 + 첫 월급 3,117,200 상당


def _fixture_script(balance):
    return "try { const k='imaginary-shopping-v1'; const saved=JSON.parse(localStorage.getItem(k)||'{}'); if (!saved.shippingAddress) { saved.shippingAddress=%s; } if (saved.balance === undefined) { saved.balance=%d; } localStorage.setItem(k, JSON.stringify(saved)); } catch (e) {}" % (json.dumps(FIXTURE_ADDRESS, ensure_ascii=False), balance)


FIXTURE_ADDRESS_SCRIPT = _fixture_script(FIXTURE_BALANCE)
BALANCE_ONLY_SCRIPT = "try { const k='imaginary-shopping-v1'; const saved=JSON.parse(localStorage.getItem(k)||'{}'); if (saved.balance === undefined) { saved.balance=%d; localStorage.setItem(k, JSON.stringify(saved)); } } catch (e) {}" % FIXTURE_BALANCE


def add_fixture_address(ctx, balance=FIXTURE_BALANCE):
    ctx.add_init_script(_fixture_script(balance))


def seed_balance(ctx):
    """v30: 배송지 없이 잔액만 채워 주는 fixture (v25/v29 첫 실행 배송지 온보딩 컨텍스트용)"""
    ctx.add_init_script(BALANCE_ONLY_SCRIPT)


def wait_app_ready(page, timeout=8000):
    """v30: 자유 직업 선택 모달이 없어져 첫 화면(상품 그리드)이 바로 뜹니다."""
    page.wait_for_selector('[data-testid="product-grid"], [data-testid="boutique-screen"]', timeout=timeout)
    page.wait_for_timeout(320)


def header_wallet_aria(page):
    """v26: 상단 헤더 잔액 버튼(포털 wallet-chip / 몰 mall-wallet-chip)의 aria-label — 아이콘 버튼이 잔액을 접근성 라벨로 가집니다."""
    el = page.locator('[data-testid="wallet-chip"], [data-testid="mall-wallet-chip"]').first
    return el.get_attribute('aria-label') or ''


def layer_closed(page, layer_id):
    page.wait_for_function(
        f"!document.querySelector('#{layer_id}') || !document.querySelector('#{layer_id}').classList.contains('active')",
        timeout=4000,
    )


MOCK_DAUM_SCRIPT = """
(function () {
  function Postcode(opts) {
    window.__lastDaumOptions = opts || {};
    this.embed = function (el) {
      window.__daumEmbedded = true;
      var t = (opts && opts.theme) || null;
      var searchBg = t ? t.searchBgColor : '#ffffff';
      var contentBg = t ? t.contentBgColor : '#f8fafc';
      var text = t ? t.textColor : '#111827';
      var queryText = t ? t.queryTextColor : '#111827';
      var outline = t ? t.outlineColor : '#d1d5db';
      var postcodeColor = t ? t.postcodeTextColor : '#be123c';
      var emphColor = t ? t.emphTextColor : '#2563eb';
      el.innerHTML = '<div data-testid="mock-daum-embed" data-theme="' + (t ? 'dark' : 'light') + '" style="padding:14px;font-family:inherit;">' +
        '<div style="background:' + searchBg + ';border:1.5px solid ' + outline + ';border-radius:12px;padding:11px 12px;color:' + queryText + ';font-size:12px;font-weight:700;">도로명·지번·건물명으로 검색 (Mock Daum Postcode)</div>' +
        '<div style="margin-top:10px;padding:11px 12px;border-radius:12px;background:' + contentBg + ';color:' + text + ';font-size:11px;line-height:1.6;">' +
        '<div style="font-weight:800;margin-bottom:3px;">' + (t ? 'Daum theme 옵션 · 다크 모드 적용' : '라이트 모드 · theme 옵션 없음') + '</div>' +
        '<div>우편번호 <b style="color:' + postcodeColor + ';">03154</b> · 도로명 <b style="color:' + emphColor + ';">종로</b> · 100건 결과</div>' +
        '</div></div>';
    };
    this.open = function () {};
  }
  window.daum = window.daum || {};
  window.daum.Postcode = Postcode;
})();
"""


def mock_daum(ctx):
    """v29: Daum Postcode 스크립트를 mock으로 대체 — 지연 로드·theme 옵션·embed·oncomplete 흐름을 결정적으로 검증."""
    ctx.route('**/postcode.v2.js', lambda route: route.fulfill(status=200, content_type='application/javascript', body=MOCK_DAUM_SCRIPT))


def complete_daum(page, data):
    """v29: [주소 찾기] → Daum 우편번호 시트(mock) → oncomplete 호출."""
    page.wait_for_selector('#daum-layer.active [data-testid="daum-sheet"]', timeout=4000)
    page.wait_for_timeout(150)
    page.evaluate("(d) => { const o = window.__lastDaumOptions; if (!o || !o.oncomplete) throw new Error('no daum oncomplete'); o.oncomplete(d); }", data)


def skip_leg_via_ad(page, timeout=9000):
    """v29: '다음 구간 (광고)' 클릭 → 보상형 광고 모달 오픈 → 5초 시청 완료(모달 자동 닫힘) 대기."""
    page.click('[data-testid="track-next-btn"]')
    page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"][data-kind="skip-leg"]', timeout=4000)
    page.wait_for_function("() => !document.querySelector('#reward-layer').classList.contains('active')", timeout=timeout)
    page.wait_for_timeout(150)


def open_platform(page, pid):
    # v7: 개별 쇼핑몰은 독립 사이트(포털 칩 없음) → 포털로 먼저 복귀
    if page.locator('[data-testid="mall-header"]').count() > 0:
        page.locator('[data-testid="back-to-portal"]').click()
        page.wait_for_timeout(200)
    if pid == 'all':
        page.locator('[data-testid="platform-chip-all"]').click()
    elif pid == 'dept':
        page.locator('[data-testid="top-tab-dept"]').click()
    elif pid == 'lightning':
        page.locator('[data-testid="platform-chip-lightning"]').click()
    else:
        page.locator(f'[data-testid="platform-chip"][data-pid="{pid}"]').click()
    page.wait_for_timeout(180)


def open_dept(page):
    """v39: 메종 백화점 — 포털로 복원한 뒤 메인 상단 바의 메종 백화점 버튼(top-tab-dept) 클릭."""
    if page.locator('[data-testid="mall-header"]').count() > 0:
        page.locator('[data-testid="back-to-portal"]').first.click()
        page.wait_for_timeout(200)
    page.locator('[data-testid="top-tab-dept"]').click()
    page.wait_for_timeout(180)


def open_my_account(page, timeout=5000):
    """v39: 마이쇼핑 탭 → 계정정보 상세(커리어·지갑) 펼침 → wallet-screen."""
    page.locator('[data-testid="nav-my"]').click()
    page.wait_for_selector('[data-testid="my-screen"]', timeout=timeout)
    page.wait_for_timeout(100)
    if page.locator('[data-testid="wallet-screen"]').count() == 0:
        page.locator('[data-testid="my-account-toggle"]').click()
    page.wait_for_selector('[data-testid="wallet-screen"]', timeout=timeout)


def open_my_settings(page, timeout=5000):
    """v39: 마이쇼핑 탭 → 최하단 설정 섹션으로 스크롤."""
    page.locator('[data-testid="nav-my"]').click()
    page.wait_for_selector('[data-testid="settings-screen"]', timeout=timeout)
    page.wait_for_timeout(80)
    page.evaluate("document.querySelector('[data-testid=\"my-section-settings\"]').scrollIntoView({block:'start'})")
    page.wait_for_timeout(100)


def open_my_orders(page, timeout=5000):
    """v39: 마이쇼핑 탭 → 중간 주문내역 섹션으로 스크롤."""
    page.locator('[data-testid="nav-my"]').click()
    page.wait_for_selector('[data-testid="my-section-orders"]', timeout=timeout)
    page.wait_for_timeout(80)
    page.evaluate("document.querySelector('[data-testid=\"my-section-orders\"]').scrollIntoView({block:'start'})")
    page.wait_for_timeout(100)


def open_my_legal(page, timeout=4000):
    """v39: 설정 안 '정보 및 약관' 진입 행 → 중첩 패널 펼치기."""
    if page.locator('[data-testid="settings-legal-panel"]:not([hidden])').count() == 0:
        page.locator('[data-testid="settings-legal-entry"]').scroll_into_view_if_needed()
        page.wait_for_timeout(80)
        page.locator('[data-testid="settings-legal-entry"]').click()
    page.wait_for_selector('[data-testid="settings-legal-panel"]:not([hidden])', timeout=timeout)
    page.wait_for_timeout(180)


def expand_detail_coupons(page):
    """v17: 상세 쿠폰 조합은 기본 접힘 → 테스트에서 쿠폰 선택기를 쓰기 전 1줄 요약 행을 눌러 펼칩니다."""
    tog = page.locator('#detail-layer.active [data-testid="coupon-apply-toggle"]')
    if tog.count() > 0 and page.locator('#detail-layer.active [data-testid="coupon-collapse"] #coupon-list').count() == 0:
        tog.first.click()
        page.wait_for_timeout(140)


def open_product_detail(page, product_id):
    card = page.locator(f'[data-testid="product-card"][data-id="{product_id}"]').first
    title = card.locator('.card-title')
    if title.count() > 0:
        title.first.click()
    else:
        # v27: 번개전자 삼성닷컴형 카드(.card-title 없음) — 사진(.lc-img)을 탭해 상세로 이동
        img = card.locator('.lc-img')
        if img.count() > 0:
            img.first.click()
        else:
            card.click()
    page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
    page.wait_for_timeout(280)
    expand_detail_coupons(page)


def close_detail(page):
    page.locator('.detail-header [data-action="close-detail"]').first.click()
    layer_closed(page, 'detail-layer')
    page.wait_for_timeout(300)


def open_luxury_detail(page, product_id):
    page.locator(f'[data-testid="luxury-card"][data-id="{product_id}"] .card-title').first.click()
    page.wait_for_selector('#detail-layer.active [data-testid="luxury-sheet"]', timeout=5000)
    page.wait_for_timeout(280)


def main():
    results = []
    failures = []
    import time as _time
    _t0 = _time.time()

    def check(cond, msg):
        if cond:
            print(f'  ✓ {msg}')
            results.append({'ok': True, 'msg': msg})
        else:
            print(f'  ✗ {msg}')
            results.append({'ok': False, 'msg': msg})
            failures.append(msg)
            raise AssertionError(msg)
        if len(results) % 20 == 0:
            print(f'    [t={_time.time() - _t0:.1f}s checks={len(results)}]', flush=True)

    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('IS_TEST_PORT', '0') or 0)), functools.partial(QuietHandler, directory=ROOT))
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = f'http://127.0.0.1:{port}/index.html'
    print(f'[server] {base_url}')

    console_errors = []
    page_errors = []
    failed_requests = []
    requested_urls = []
    shots_to_verify = []

    # 대형 Playwright 회귀를 두 프로세스로 나눠 실행할 수 있습니다(기본값은 한 번에 전체 실행).
    # 사용: IS_TEST_SPLIT_PART=1 IS_TEST_SPLIT_STATE=tests/_split_state.json python3 tests/test_app.py
    _split_state = os.environ.get('IS_TEST_SPLIT_STATE', '')
    _split_part = os.environ.get('IS_TEST_SPLIT_PART', '')

    with sync_playwright() as p:
        browser = p.chromium.launch(env=chromium_env())
        if _split_part == '2' and _split_state and os.path.isfile(_split_state):
            ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR', storage_state=_split_state)
        else:
            ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(ctx, MAIN_FIXTURE_BALANCE)
        page = ctx.new_page()
        page.on('console', lambda m: console_errors.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: page_errors.append(f'pageerror: {e}'))
        page.on('requestfailed', lambda r: failed_requests.append(f'{r.method} {r.url} :: {r.failure}'))
        page.on('request', lambda r: requested_urls.append(r.url))

        if _split_part != '2':
            # ------------------------------------------------------------
            print('\n[1] v30/v39 첫 실행 · 자유 직업 선택 제거 · 커리어 Lv.1 기본값 · 하단 내비게이션 3탭 · 상단 메종 백화점 버튼')
            page.goto(base_url, wait_until='load')
            page.wait_for_selector('[data-testid="product-grid"]', timeout=8000)
            page.wait_for_timeout(320)
            check(page.viewport_size['width'] == 390 and page.viewport_size['height'] == 844, '뷰포트 390×844 확인')
            check(page.locator('#job-layer, [data-testid="job-modal"], [data-testid="job-option"], [data-testid="confirm-job-btn"]').count() == 0,
                  'v30: 자유 직업 선택 모달·직업 옵션 완전 제거 — 온보딩 직업 선택 없이 바로 시작')
            career0 = page.evaluate("JSON.parse(localStorage.getItem('careerState'))")
            check(career0 and career0['level'] == 1 and career0['score'] == 0 and career0['streak'] == 0 and career0['lastWorkDate'] is None
                  and career0['lastMonthlyPayMonth'] is None,
                  f'v30: 커리어 기본값(별도 키 careerState) — Lv.1 건설 막노동 · score 0 · streak 0 · lastWorkDate null: {career0}')
            check(header_wallet_aria(page) == '상상페이 잔액 6,234,400원' and page.inner_text('[data-testid="wallet-chip"]') == ''
                  and page.locator('[data-testid="wallet-chip"] svg.pay-logo').count() == 1,
                  'v30: 기존 v29 사용자 잔액 픽스처 6,234,400원 그대로 유지(호환) · v26 헤더 아이콘 전용 버튼 · 잔액은 aria-label')
            check(page.locator('[data-testid="disclaimer"]').count() == 0 and page.locator('.disclaimer-bar').count() == 0,
                  'v17: 쇼핑 화면 하단 고정 검은 고지 띠 제거 (월급·지갑 탭 하단 안내로 이동)')

            nav_items = page.locator('.nav-item')
            check(nav_items.count() == 3, 'v39: 하단 내비게이션 바 3탭 구성(쇼핑·장바구니·마이쇼핑)')
            nav_texts = [t.replace('\n', ' ') for t in nav_items.all_inner_texts()]
            check(nav_texts == ['쇼핑', '🛒 장바구니', '마이쇼핑'], f'v39: 3탭 라벨 순서(쇼핑·장바구니·마이쇼핑): {nav_texts}')
            check(page.locator('[data-testid="nav-my"]').count() == 1 and page.locator('[data-testid="nav-dept"], [data-testid="nav-orders"], [data-testid="nav-wallet"], [data-testid="nav-settings"]').count() == 0,
                  'v39: 하단 탭에서 백화점·주문내역·월급·지갑·설정 제거 → 마이쇼핑 탭 하나로 통합')
            nav_metrics = page.evaluate("""() => {
                const nav = document.querySelector('.bottom-nav');
                const items = Array.from(nav.querySelectorAll('.nav-item'));
                return {navOverflow: nav.scrollWidth - nav.clientWidth,
                        items: items.map(el => {
                            const lab = el.querySelector('.nav-label');
                            const cs = getComputedStyle(lab);
                            return {sw: lab.scrollWidth, cw: lab.clientWidth, ws: cs.whiteSpace, text: lab.textContent};
                        })};
            }""")
            check(nav_metrics['navOverflow'] <= 1, f'하단바 가로 넘침 없음 (overflow={nav_metrics["navOverflow"]}px)')
            check(all(i['sw'] <= i['cw'] + 1 and i['ws'] == 'nowrap' for i in nav_metrics['items']),
                  f'3개 탭 라벨 줄바꿈/잘림 없음: {[(i["text"], i["sw"], i["cw"]) for i in nav_metrics["items"]]}')
            check(page.locator('[data-testid="nav-cart"]').count() == 1 and page.locator('[data-testid="nav-shop"]').count() == 1,
                  '쇼핑 · 장바구니 · 마이쇼핑 탭 버튼 존재')
            top_dept_geo = page.evaluate("""() => {
                const b = document.querySelector('[data-testid="main-top-bar"] [data-testid="top-tab-dept"]');
                if (!b) return null;
                const r = b.getBoundingClientRect();
                const bar = document.querySelector('[data-testid="main-top-bar"]').getBoundingClientRect();
                return {text: b.innerText.trim(), inBottom: !!b.closest('#bottom-nav'), inTopBar: !!b.closest('[data-testid="main-top-bar"]'),
                        h: Math.round(r.height), w: Math.round(r.width), r: Math.round(r.right), t: Math.round(r.top), barTop: Math.round(bar.top),
                        overflow: b.scrollWidth - b.clientWidth, stripChips: document.querySelectorAll('[data-testid="platform-strip"] .platform-chip').length};
            }""")
            check(top_dept_geo is not None and top_dept_geo['inTopBar'] and not top_dept_geo['inBottom'] and '메종 백화점' in top_dept_geo['text']
                  and top_dept_geo['overflow'] <= 1 and top_dept_geo['h'] >= 30 and top_dept_geo['r'] <= 390 - 8 and top_dept_geo['stripChips'] == 7,
                  f'v39: 메종 백화점 버튼은 하단 내비게이션이 아닌 메인 상단 바 우측 고정 버튼(플랫폼 스트립 7칩) — {top_dept_geo}')

            # ------------------------------------------------------------
            print('\n[2] 데이터 불변식 (입점 분포 · 단독판매 · 번개전자 · 모노옷장 · 백화점 · 배달비 · 월 테마)')
            inv = page.evaluate("""() => {
                const base = IS.BASE_PRODUCTS, elec = IS.ELEC_PRODUCTS, lux = IS.LUXURY_PRODUCTS;
                const all = [...base, ...elec];
                const offerCounts = all.map(p => p.offers.length);
                const dist = {};
                offerCounts.forEach(c => { dist[c] = (dist[c] || 0) + 1; });
                const signatures = new Set(all.map(p => p.offers.map(o => o.pid).join('+')));
                const ots = all.filter(p => p.offers.some(o => o.pid === 'otsinsa'));
                const otsExcl = ots.filter(p => p.exclusivePlatform === 'otsinsa');
                const light = elec.filter(p => p.offers.some(o => o.pid === 'lightning'));
                const lightExcl = elec.filter(p => p.exclusivePlatform === 'lightning');
                const lightShared = light.filter(p => !p.exclusivePlatform);
                const allowedOther = ['coupbang', 'nava', '12st', 'alibana'];
                const luxHouses = {};
                IS.LUXURY_HOUSE_ORDER.forEach(h => { luxHouses[h] = lux.filter(x => x.house === h).length; });
                const luxClothes = ['lux7','lux8','lux9','lux10','lux11','lux12','lux13','lux14'].map(id => lux.find(x => x.id === id)).filter(Boolean);
                const brandCats = {};
                [...base, ...elec, ...IS.AD_UNITS].forEach(p => { (brandCats[p.brand] = brandCats[p.brand] || new Set()).add(p.category); });
                const multiCatBrands = Object.entries(brandCats).filter(([, st]) => st.size > 1).map(([b, st]) => [b, [...st]]);
                const brandCatMap = Object.fromEntries(Object.entries(brandCats).map(([b, st]) => [b, [...st]]));
                const spotBrands = ['포켓브루','클라우드핏','노매드백','스트라이드웨어','아우라랩스','펄스메이커','키위랩스','바삭팩토리','그린빈','제로바이트','말차하우스','모던웍스','루미에어','코지룸','브릭스튜디오'];
                const deptRules = {
                    fashionCount: lux.filter(p => IS.LUXURY_HOUSE_ORDER.includes(p.house)).length,
                    fashionFood: lux.filter(p => IS.LUXURY_HOUSE_ORDER.includes(p.house) && p.category !== '부티크').length,
                    fashionLineOk: lux.filter(p => IS.LUXURY_HOUSE_ORDER.includes(p.house)).every(p => p.line === 'boutique' && p.offers.length === 1 && p.offers[0].pid === 'dept'),
                    gourmetOnlyFood: IS.GOURMET_BRAND_ORDER.every(h => lux.filter(p => p.house === h).length >= 1 && lux.filter(p => p.house === h).every(p => p.line === 'gourmet' && p.category === '고메')),
                    techOnly: IS.TECH_BRAND_ORDER.every(h => lux.filter(p => p.house === h).length >= 1 && lux.filter(p => p.house === h).every(p => p.line === 'tech' && p.category === '테크·오디오')),
                    subcatAllowed: IS.LUXURY_BRAND_ORDER.every(h => lux.filter(p => p.house === h).every(p => IS.LUXURY_HOUSES[h].categories.includes(p.subcategory))),
                    counts: Object.fromEntries(IS.LUXURY_BRAND_ORDER.map(h => [h, lux.filter(p => p.house === h).length])),
                    labels: Object.fromEntries(IS.LUXURY_BRAND_ORDER.map(h => [h, IS.LUXURY_HOUSES[h].categoryLabel])),
                    zones: Object.fromEntries(IS.LUXURY_BRAND_ORDER.map(h => [h, IS.LUXURY_HOUSES[h].zone])),
                    sandomenico: lux.filter(p => p.house === 'sandomenico').map(p => [p.name, p.subcategory, p.photo]),
                    gourmetNames: IS.GOURMET_BRAND_ORDER.map(h => [IS.LUXURY_HOUSES[h].name, IS.LUXURY_HOUSES[h].en]),
                    techNames: IS.TECH_BRAND_ORDER.map(h => [IS.LUXURY_HOUSES[h].name, IS.LUXURY_HOUSES[h].en])
                };
                const genPools = Object.fromEntries(Object.keys(IS.GEN_BRANDS_BY_CAT).map(c => [c, IS.GEN_BRANDS_BY_CAT[c].suffixes]));
                const shipTests = ['coupbang','nava','12st','alibana','otsinsa','lightning','dept'].map(pid => {
                    const pol = IS.getShippingPolicy(pid);
                    return { pid, fee: pol.fee, threshold: pol.freeThreshold,
                             below: IS.shippingFor(pid, pol.freeThreshold - 1).shipping,
                             at: IS.shippingFor(pid, pol.freeThreshold).shipping,
                             remain: IS.shippingFor(pid, pol.freeThreshold - 1000).remaining };
                });
                const byKind = (list) => Object.fromEntries(list.map(c => [c.kind, c]));
                const bigChecks = ['coupbang','nava','12st','otsinsa','alibana','lightning'].map(pid => {
                    const n = byKind(IS.getPlatformCoupons(pid, 8));
                    const b = byKind(IS.getPlatformCoupons(pid, 11));
                    return { pid, normalPct: n.platform.value, bigPct: b.platform.value,
                             normalFixed: n.fixed.value, bigFixed: b.fixed.value,
                             normalCard: n.card.value, bigCard: b.card.value,
                             normalStack: n.stack.value, bigStack: b.stack.value,
                             kinds: Object.keys(n), slots: Object.fromEntries(Object.entries(n).map(([k, c]) => [k, c.slot])) };
                });
                const couponAudit = ['coupbang','nava','12st','otsinsa','alibana','lightning'].flatMap(pid =>
                    [1,2,3,4,5,6,7,8,9,10,11,12].flatMap(m => IS.getPlatformCoupons(pid, m).map(c => ({
                        pid, m, kind: c.kind, type: c.type, value: c.value, maxDiscount: c.maxDiscount ?? null,
                        minOrder: c.minOrder, slot: c.slot, brand: c.brand || null, category: c.category || null, label: c.label
                    })))
                );
                return {
                    baseCount: base.length, elecCount: elec.length, total: all.length, dist, signatureCount: signatures.size,
                    ots: { count: ots.length, excl: otsExcl.length, ratio: otsExcl.length / ots.length,
                           nonFashion: ots.filter(p => p.category !== '패션').length,
                           minStreet: Math.min(...ots.map(p => p.street)), maxStreet: Math.max(...ots.map(p => p.street)),
                           names: ots.map(p => p.name) },
                    baseOnMonoCloset: base.filter(p => p.offers.some(o => o.pid === 'otsinsa')).length,
                    light: { count: light.length, excl: lightExcl.length, shared: lightShared.length,
                             ids: elec.map(p => p.id),
                             allCategory: light.every(p => p.category === '가전'),
                             sharedOthersOk: lightShared.every(p => p.offers.length >= 2 && p.offers.some(o => o.pid === 'lightning') && p.offers.filter(o => o.pid !== 'lightning').every(o => allowedOther.includes(o.pid))),
                             photoOk: elec.every(p => p.photo === `assets/products/${p.id}.webp`),
                             baseLeak: base.filter(p => p.offers.some(o => o.pid === 'lightning')).length },
                    deptLeak: all.filter(p => p.offers.some(o => o.pid === 'dept')).length,
                    luxury: { count: lux.length, allDept: lux.every(x => x.offers.length === 1 && x.offers[0].pid === 'dept' && x.exclusivePlatform === 'dept'),
                              houses: luxHouses, clothesCount: luxClothes.length,
                              clothesPrices: luxClothes.map(x => x.price), houseKeys: IS.LUXURY_HOUSE_ORDER,
                              brandOrder: IS.LUXURY_BRAND_ORDER },
                    multiCatBrands, brandCatMap, spotBrands, deptRules, genPools, totalBrands: Object.keys(brandCats).length,
                    shipTests, bigChecks, couponAudit,
                    themes: Object.keys(IS.MONTH_THEMES).map(Number),
                    themeNames: { 1: IS.getMonthTheme(1).name, 5: IS.getMonthTheme(5).name, 11: IS.getMonthTheme(11).name, 12: IS.getMonthTheme(12).name },
                    bigFlags: { m8: IS.getMonthTheme(8).bigSale, m11: IS.getMonthTheme(11).bigSale, m12: IS.getMonthTheme(12).bigSale, m5: IS.getMonthTheme(5).bigSale }
                };
            }""")
            check(inv['baseCount'] == 99 and inv['elecCount'] == 30 and inv['total'] == 129, f"상품 총 129종(기본 99 + 번개전자 30): {inv['baseCount']}+{inv['elecCount']}")
            check(all(1 <= k <= 4 for k in [int(x) for x in inv['dist']]) and set(int(x) for x in inv['dist']) == {1, 2, 3, 4},
                  f"상품별 입점 몰 수 1~4개 분포: {inv['dist']}")
            check(inv['signatureCount'] >= 8, f"상품마다 입점 플랫폼 조합이 제각각 (고유 조합 {inv['signatureCount']}가지)")
            check(inv['ots']['count'] == 15 and inv['ots']['nonFashion'] == 0, "모노옷장 판매 상품 15종 모두 패션(의류) 전용")
            check(abs(inv['ots']['ratio'] - 0.8) < 1e-9, f"모노옷장 단독판매 12/15 = 정확히 80% ({inv['ots']['excl']}/{inv['ots']['count']})")
            check(inv['ots']['minStreet'] >= 150000 and inv['ots']['maxStreet'] <= 850000, f"모노옷장 가격대 15만~85만원: {inv['ots']['minStreet']:,}~{inv['ots']['maxStreet']:,}원")
            check(all(any(k in n for k in ['코트', '자켓', '후드', '패딩', '가디건', '트라우저', '블레이저', '니트', '수트', '드레스', '스커트', '슬랙스']) for n in inv['ots']['names']),
                  '모노옷장 15종 모두 의류 품목(코트·블레이저·니트·수트·드레스 등)')
            check(inv['light']['count'] == 30 and inv['light']['allCategory'] and len(inv['light']['ids']) == 30 and all(i.startswith('elec') for i in inv['light']['ids']),
                  f"번개전자 전용 전자기기·가전 30종(elec·v38 주간 개편 반영: {sorted(inv['light']['ids'], key=lambda x: int(x[4:]))[:4]}…)")
            check(inv['light']['excl'] == 15 and inv['light']['shared'] == 15, f"번개전자 30종 중 정확히 50%(15종) 단독판매")
            check(inv['light']['sharedOthersOk'] and inv['light']['photoOk'], '번개전자 나머지 15종은 새빵/풀마켓/타임픽/직구포트와 일부 겹침 · elec 사진 경로 일치')
            # v33: 직구포트(alibana) 해외직구 전용화 — 입점 상품 전수 해외직구 · 고아 상품 0건
            ali_inv = page.evaluate("""() => {
                const all = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS];
                const ali = all.filter(p => p.offers.some(o => o.pid === 'alibana'));
                return { count: ali.length, bad: ali.filter(p => p.overseas !== true).map(p => p.id),
                         orphan: all.filter(p => !p.offers || !p.offers.length).map(p => p.id),
                         domesticHash: all.filter(p => p.overseas !== true && (p.platforms || []).includes('alibana')).map(p => p.id) };
            }""")
            check(ali_inv['count'] == 41 and ali_inv['bad'] == [] and ali_inv['orphan'] == [] and ali_inv['domesticHash'] == [],
                  f"v33: 직구포트 입점 {ali_inv['count']}종 전수 overseas=true · 비직구 alibana 0건 · 고아 상품 0건: {ali_inv}")
            check(inv['light']['baseLeak'] == 0 and inv['deptLeak'] == 0, '일반 상품은 번개전자·백화점에서 판매하지 않음(가전 전용 · 백화점 100% 단독)')
            check(inv['luxury']['count'] == 26 and inv['luxury']['allDept'], '백화점 럭셔리 26종 모두 백화점(dept) 100% 단독판매')
            # v8: 전 브랜드 전문 카테고리 엄격 분리
            check(len(inv['multiCatBrands']) == 0, f"오픈마켓·번개전자·광고 모든 브랜드({inv['totalBrands']}개)가 단일 카테고리만 취급: 위반 {inv['multiCatBrands']}")
            exp_spot = {'포켓브루': ['식품'], '클라우드핏': ['테크'], '노매드백': ['패션'], '스트라이드웨어': ['패션'], '아우라랩스': ['테크'], '펄스메이커': ['테크'], '키위랩스': ['테크'], '바삭팩토리': ['식품'], '그린빈': ['식품'], '제로바이트': ['식품'], '말차하우스': ['식품'], '모던웍스': ['리빙'], '루미에어': ['리빙'], '코지룸': ['리빙'], '브릭스튜디오': ['리빙']}
            check(all(inv['brandCatMap'].get(b) == c for b, c in exp_spot.items()), f"브랜드별 단일 카테고리 확인(포켓브루=식품 · 클라우드핏=테크 · 노매드백/스트라이드웨어=패션 등): {[(b, inv['brandCatMap'].get(b)) for b in ['포켓브루','클라우드핏','노매드백','스트라이드웨어']]}")
            dr = inv['deptRules']
            check(dr['fashionCount'] == 18 and dr['fashionFood'] == 0 and dr['fashionLineOk'], f"패션·럭셔리 하우스 4곳 18종 모두 부티크 · 백화점 단독 · 식품 0건: {dr['fashionCount']}종/{dr['fashionFood']}건")
            check(dr['gourmetOnlyFood'], '고메 식품관 미식 브랜드 5곳은 식품(고메)만 취급')
            check(dr['techOnly'], '테크·오디오 브랜드(노르드 사운드)는 하이엔드 오디오만 취급')
            check(dr['subcatAllowed'], '모든 백화점 상품의 카테고리가 소속 브랜드의 취급 카테고리 목록 안에 있음')
            check(dr['counts'] == {'belluton': 4, 'chanelia': 5, 'guccio': 4, 'hermiss': 5, 'sandomenico': 2, 'miyazakiprime': 1, 'tamraorchard': 2, 'laduel': 1, 'caspia': 1, 'bangolson': 1},
                  f"백화점 브랜드별 상품 수: {dr['counts']}")
            check(dr['zones']['sandomenico'] == 'gourmet' and dr['zones']['bangolson'] == 'tech' and all(dr['zones'][h] == 'fashion' for h in ['belluton','chanelia','guccio','hermiss']),
                  f"브랜드 존 구분: {dr['zones']}")
            check(dr['labels']['belluton'] == '가방 · 트렁크 · 트렌치코트 · 가죽 액세서리'
                  and dr['labels']['chanelia'] == '트위드 자켓 · 캐시미어 코트 · 드레스 · 니치 향수 · 18K 주얼리'
                  and dr['labels']['guccio'] == '이탈리안 수트 · 벨벳 블레이저 · 드레스 · 가죽 잡화'
                  and dr['labels']['hermiss'] == '패션(케이프 코트·실크 드레스·레더백) · 시계(투르비용 워치) · 향수',
                  '패션 하우스 4곳 취급 카테고리 라벨 확인')
            check(dr['labels']['sandomenico'] == '이탈리안 올리브오일 · 화이트 트러플 오일 미식' and dr['labels']['bangolson'] == '하이엔드 오디오 · 진공관 사운드',
                  '산도메니코·노르드 사운드 취급 카테고리 라벨 확인')
            check(len(dr['sandomenico']) == 2 and any('시칠리아 엑스트라 버진 올리브오일' in x[0] and x[1] == '이탈리안 올리브오일' for x in dr['sandomenico'])
                  and any('화이트 트러플 오일 기프트' in x[0] and x[1] == '화이트 트러플 오일' for x in dr['sandomenico'])
                  and all(x[2].startswith('assets/products/') and x[2].endswith('.webp') for x in dr['sandomenico']),
                  f"산도메니코: 이탈리안 올리브오일 + 화이트 트러플 오일 기프트 2종(신규 실사 사진): {dr['sandomenico']}")
            check(['미야자키 프라임','MIYAZAKI PRIME'] in dr['gourmetNames'] and ['탐라과원','TAMRA ORCHARD'] in dr['gourmetNames']
                  and ['메종 슈크레','MAISON SUCRE'] in dr['gourmetNames'] and ['카스피아','CASPIA'] in dr['gourmetNames'] and ['산도메니코','SAN DOMENICO'] in dr['gourmetNames'],
                  f"고메 미식 브랜드 5곳: {dr['gourmetNames']}")
            check(['노르드 사운드','NORD SOUND'] in dr['techNames'], f"테크·오디오 브랜드: {dr['techNames']}")
            check(inv['genPools'] == {'테크': ['랩스','테크','펄스'], '패션': ['웨어','테일러','아틀리에'], '식품': ['키친','팩토리','농원','로스터스'], '리빙': ['홈','리빙','우드']},
                  f"GEN_BRANDS_BY_CAT 카테고리별 전용 접미사 풀: {inv['genPools']}")
            check(len(inv['luxury']['houseKeys']) == 4 and all(v >= 4 for v in inv['luxury']['houses'].values()),
                  f"명품 브랜드관 4곳 소속 상품: {inv['luxury']['houses']}")
            check(inv['luxury']['clothesCount'] == 8 and all(2500000 <= pr <= 9500000 for pr in inv['luxury']['clothesPrices']),
                  f"백화점 명품 의류 8종 가격 250만~950만원대: {inv['luxury']['clothesPrices']}")
            for s in inv['shipTests']:
                exp = (3000, 40000) if s['pid'] in ('coupbang', 'nava', '12st', 'alibana') else ((5000, 100000) if s['pid'] in ('otsinsa', 'lightning') else (10000, 400000))
                check(s['fee'] == exp[0] and s['threshold'] == exp[1] and s['below'] == exp[0] and s['at'] == 0 and s['remain'] == 1000,
                      f"배달비 정책 {s['pid']}: {s['fee']:,}원 / {s['threshold']:,}원 이상 무료 · 미만 가산 · 안내 잔액 {s['remain']:,}원")
            for b in inv['bigChecks']:
                check(5 <= b['normalPct'] <= 12 and 5 <= b['bigPct'] <= 15 and b['bigPct'] >= b['normalPct']
                      and b['normalFixed'] in (2000,3000,5000,10000) and b['bigFixed'] in (2000,3000,5000,10000) and b['bigFixed'] >= b['normalFixed']
                      and b['normalCard'] in (5,7,10) and b['normalStack'] in (5,7) and b['bigStack'] >= b['normalStack'],
                      f"현실적 쿠폰 상향 {b['pid']}: 플랫폼 {b['normalPct']}%→{b['bigPct']}% · 정액 {b['normalFixed']:,}→{b['bigFixed']:,}원 · 카드 {b['normalCard']}% · 중복 {b['normalStack']}%→{b['bigStack']}%")
                check(set(b['kinds']) == {'platform','fixed','category','brand','stack','card'}
                      and b['slots'] == {'platform': 'base', 'fixed': 'base', 'category': 'base', 'brand': 'base', 'stack': 'stack', 'card': 'card'},
                      f"{b['pid']}: 6종 쿠폰 슬롯 구성(base 4·stack 1·card 1)")
            ca = inv['couponAudit']
            pct_cps = [c for c in ca if c['type'] == 'percent']
            fix_cps = [c for c in ca if c['type'] == 'fixed']
            check(len(ca) == 6 * 12 * 6, f'전 플랫폼×12개월 쿠폰 감사: {len(ca)}건')
            check(all(c['value'] in (5, 7, 10, 12, 15) for c in pct_cps), '모든 정률 쿠폰 할인율이 현실 수준(5·7·10·12·15%)')
            check(all(c['maxDiscount'] in (3000, 5000, 10000, 15000) for c in pct_cps), '모든 정률 쿠폰에 maxDiscount(최대 할인 한도 3천/5천/1만/1.5만) 존재')
            check(all(c['minOrder'] is not None and c['minOrder'] >= 0 for c in pct_cps) and all(c['minOrder'] > 0 for c in pct_cps if c['kind'] != 'card'),
                  '모든 정률 쿠폰에 minOrder(최소 주문 금액) 존재 · 카드 외 전부 0원 초과')
            check(all(c['value'] in (2000, 3000, 5000, 10000) for c in fix_cps), '정액 쿠폰 금액이 2,000·3,000·5,000·10,000원 범위')
            check(any(c['pid'] == 'coupbang' and c['kind'] == 'brand' and c['brand'] == '아우라랩스' and c['value'] == 12 and c['maxDiscount'] == 10000 for c in ca),
                  '브랜드 전용 예시: 아우라랩스 전용 12% (최대 10,000원)')
            check(any(c['pid'] == 'otsinsa' and c['kind'] == 'brand' and c['brand'] == '모노옷장' and c['value'] == 15 and c['maxDiscount'] == 15000 for c in ca),
                  '브랜드 전용 예시: 모노옷장 아우터·패션 전용 15% (최대 15,000원)')
            check(all(c['kind'] == 'category' and c['category'] in ('테크','가전','패션','식품','리빙') for c in ca if c['kind'] == 'category'),
                  '카테고리 전용 쿠폰은 테크·가전·패션·식품·리빙 중 하나에만 조건부 적용')
            check(all(c['kind'] == 'stack' and c['slot'] == 'stack' for c in ca if c['kind'] == 'stack') and all(c['kind'] == 'card' and c['slot'] == 'card' for c in ca if c['kind'] == 'card'),
                  '중복·보너스 쿠폰은 stack 슬롯 · 카드 할인은 card 슬롯')
            check(inv['themes'] == list(range(1, 13)), '12개월 이벤트 테마 12개 정의')
            tn = inv['themeNames']
            check(tn['12'] == '윈터 홀리데이 페스타' and tn['11'] == '블랙프라이데이 메가세일' and tn['1'] == '신년 프레시 스타트' and tn['5'] == '가정의 달 빅찬스',
                  f"월별 테마명 확인: {tn}")
            check(inv['bigFlags']['m11'] and inv['bigFlags']['m12'] and inv['bigFlags']['m5'] and not inv['bigFlags']['m8'], f"빅세일 월 플래그: {inv['bigFlags']}")

            photo_check = page.evaluate("""async () => {
                const products = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS, ...IS.AD_UNITS, ...IS.LUXURY_PRODUCTS];
                const photos = [...new Set(products.map(p => p.photo))];
                const loadOne = (src) => new Promise((resolve) => {
                    const img = new Image();
                    img.onload = () => resolve({src, ok: true, w: img.naturalWidth, h: img.naturalHeight});
                    img.onerror = () => resolve({src, ok: false, w: 0, h: 0});
                    img.src = src;
                });
                const loaded = await Promise.all(photos.map(loadOne));
                return {count: photos.length, bad: loaded.filter(x => !x.ok || x.w !== 720 || x.h !== 720)};
            }""")
            check(photo_check['count'] == 159 and len(photo_check['bad']) == 0,
                  f"전체 실사 사진 159종 로드 완료 · 모두 720×720 (실패 {len(photo_check['bad'])})")

            # ------------------------------------------------------------
            print('\n[3] 상품 피드 129종 + 네이티브 AD 4종 + 카탈로그 메타')
            wait_toasts_clear(page)
            check(page.locator('[data-testid="product-card"]').count() == 129, '전체 피드 상품 카드 129종 렌더링')
            check(page.locator('[data-testid="ad-card"]').count() == 4, '네이티브 광고 카드 4종 삽입')
            check(page.locator('[data-testid="ad-badge"]').count() == 4 and all(t.strip() == 'AD' for t in page.locator('[data-testid="ad-badge"]').all_inner_texts()), '광고 카드 좌상단 AD 배지 4개')
            check(page.locator('[data-testid="ad-info-btn"]').count() == 4, '광고 카드 정보 아이콘(ⓘ) 4개')
            check(page.locator('[data-testid="ad-card"] [data-testid="ad-badge"]').count() == 4 and page.locator('[data-testid="ad-card"] [data-testid="ad-info-btn"]').count() == 4
                  and all(t.strip() == 'AD' for t in page.locator('[data-testid="ad-card"] [data-testid="ad-badge"]').all_inner_texts()),
                  'v18: 광고 카드 AD·광고 안내(ⓘ) 배지는 그대로 유지 (법적 필수)')
            seq = page.evaluate("Array.from(document.querySelectorAll('.product-grid > *')).map(n => n.dataset.testid === 'ad-card' ? 'AD' : 'P')")
            ad_idx = [i for i, x in enumerate(seq) if x == 'AD']
            check(ad_idx[0] == 4 and len(ad_idx) == 4 and all(ad_idx[i] - ad_idx[i-1] - 1 == 4 for i in range(1, len(ad_idx))), f'광고 배치: 상품 4개마다 최대 1개(첫 광고 4칸 뒤) {ad_idx}')
            check(sum(1 for x in seq if x == 'P') == 129, '피드 상품 카드 수 129개')
            grid_cards_probe = page.evaluate("""() => {
                const cards = Array.from(document.querySelectorAll('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad])'));
                let withMsrp = 0, discounted = 0, origOk = 0;
                const badTexts = [];
                for (const c of cards) {
                    const txt = c.innerText.replace(/\\s+/g, ' ');
                    if (/★|리뷰|개 판매|급상승/.test(txt)) badTexts.push([c.dataset.id, txt.slice(0, 80)]);
                    const o = c.querySelector('[data-testid="card-msrp"]');
                    if (o) {
                        withMsrp++;
                        const cs = getComputedStyle(o);
                        const ofs = parseFloat(cs.fontSize);
                        if (cs.textDecorationLine.includes('line-through') && ofs >= 10.5 && ofs <= 11 && cs.color === 'rgb(156, 163, 175)') origOk++;
                    }
                    const rateTxt = (c.querySelector('.rate') || {}).innerText || '';
                    if (parseInt(rateTxt, 10) > 0) discounted++;
                }
                return {cards: cards.length, withMsrp, discounted, origOk, badTexts: badTexts.slice(0, 3),
                        badges: document.querySelectorAll('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad]) .card-badge, [data-testid="product-grid"] .exclusive-badge, [data-testid="product-grid"] .tech-energy-badge, [data-testid="product-grid"] .new-flag').length,
                        metaLines: document.querySelectorAll('[data-testid="product-grid"] .card-meta-line, [data-testid="product-grid"] .sales-meta, [data-testid="product-grid"] [data-testid="card-rating"], [data-testid="product-grid"] [data-testid="portal-review-count"]').length,
                        catMinis: document.querySelectorAll('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad]) .cat-mini').length,
                        ranks: document.querySelectorAll('[data-testid="product-grid"] [data-testid="rank-badge"], [data-testid="product-grid"] [data-testid="rank-delta"]').length,
                        sales: document.querySelectorAll('[data-testid="product-grid"] [data-testid="sales-count"], [data-testid="product-grid"] [data-testid="sales-delta"]').length};
            }""")
            check(grid_cards_probe['badges'] == 0 and grid_cards_probe['metaLines'] == 0 and grid_cards_probe['catMinis'] == 0
                  and grid_cards_probe['ranks'] == 0 and grid_cards_probe['sales'] == 0 and not grid_cards_probe['badTexts'],
                  f'v18: 메인 포털 목록 카드에 평점·리뷰·판매량·순위·카테고리·신상/인기/단독 배지 0건: {grid_cards_probe["badTexts"]}')
            check(grid_cards_probe['withMsrp'] == grid_cards_probe['discounted'] and grid_cards_probe['withMsrp'] >= 1
                  and grid_cards_probe['origOk'] == grid_cards_probe['withMsrp'],
                  f'v18: 할인 상품마다 희미한 회색(#9ca3af) 취소선 원가 11px 표시 ({grid_cards_probe["withMsrp"]}/{grid_cards_probe["discounted"]} · 스타일 일치 {grid_cards_probe["origOk"]})')
            check(page.locator('[data-testid="product-grid"] [data-testid="tech-energy-badge"]').count() == 0
                  and page.locator('[data-testid="product-grid"] [data-testid="tech-spec-row"]').count() == 0
                  and page.locator('[data-testid="product-grid"] [data-testid="tech-perf-badge"]').count() == 0,
                  'v17: 메인 카드에서 스펙 줄·에너지/성능 배지 제거 (상세 tech-detail-panel로 이동)')
            check(page.locator('.feed-hero').count() == 0 and page.locator('.catalog-meta').count() == 0 and page.locator('.generate-btn').count() == 0
                  and page.locator('[data-testid="portal-ranking-bar"]').count() == 0 and page.locator('.review-log-btn').count() == 0
                  and page.locator('[data-testid="catalog-meta"]').count() == 0,
                  'v17: 메인 포털에서 피드 히어로·카탈로그 배너·생성 배너·실시간 판매량 바·일일 리뷰 기록 버튼 제거 (카탈로그 메타는 월급·지갑 탭으로 이동)')
            check(page.locator('[data-testid="portal-toolbar"] [data-testid="sort-controls"]').count() == 1
                  and page.locator('.header-generate-btn[data-testid="generate-btn"]').count() == 1,
                  'v17: 메인 포털 2~3겹 압축 — 카테고리 칩 행 우측 상단 정렬 · 생성은 헤더 ✨ 버튼')
            toolbar_geo = page.evaluate("""() => {
                const t = document.querySelector('[data-testid="portal-toolbar"] [data-testid="sort-toggle"]').getBoundingClientRect();
                const grid = document.querySelector('[data-testid="product-grid"]').getBoundingClientRect();
                const layers = Array.from(document.querySelectorAll('#app-header, .platform-strip, [data-testid="portal-toolbar"]')).map(e => Math.round(e.getBoundingClientRect().height));
                return {sortRight: Math.round(390 - t.right), sortTop: Math.round(t.top), gridTop: Math.round(grid.top), layers};
            }""")
            check(4 <= toolbar_geo['sortRight'] <= 18 and toolbar_geo['sortTop'] < 140,
                  f'v17: 정렬 버튼이 화면 오른쪽 상단에 위치 (right 여백 {toolbar_geo["sortRight"]}px · top {toolbar_geo["sortTop"]}px)')
            check(toolbar_geo['gridTop'] <= 145 and len(toolbar_geo['layers']) == 3,
                  f'v17: 상단 3겹(헤더·플랫폼 칩·카테고리+정렬) 이내로 압축 — 상품 그리드 시작 y={toolbar_geo["gridTop"]}px · 층 높이 {toolbar_geo["layers"]}')
            check(page.locator('[data-testid="sort-toggle"]').inner_text().strip().startswith('판매량 높은순'),
                  f'v17: 정렬 버튼 라벨 표시: {page.locator("[data-testid=\"sort-toggle\"]").inner_text()!r}')
            check(page.locator('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad]) [data-testid="card-add-cart-btn"]').count() == 0
                  and page.locator('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad]) [data-testid="portal-sales-meta"]').count() == 0
                  and page.locator('[data-testid="product-grid"] [data-testid="hot-badge"]').count() == 0
                  and page.locator('[data-testid="product-grid"] [data-testid="rank-badge"]').count() == 0
                  and page.locator('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad]) .card-subrow').count() == 0
                  and page.locator('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad]) .cat-mini').count() == 0,
                  'v17: 메인 카드에서 스펙·정가·카테고리 알약·판매량/증가분·급상승·순위·장바구니 원형 버튼 제거')
            card_struct = page.evaluate("""() => {
                const cards = Array.from(document.querySelectorAll('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad])'));
                return cards.slice(0, 12).map(c => ({
                    id: c.dataset.id,
                    badgeCount: c.querySelectorAll('.card-media .card-badge, .card-media .exclusive-badge, .card-media .tech-energy-badge, .card-media .new-flag').length,
                    hearts: c.querySelectorAll('.card-media .card-heart').length,
                    mediaButtons: c.querySelectorAll('.card-media button').length,
                    lines: Array.from(c.querySelector('.card-body').children).map(x => x.className),
                    titleH: Math.round(c.querySelector('.card-title-wrap').getBoundingClientRect().height),
                    orig: (c.querySelector('[data-testid="card-msrp"]') || {}).innerText || '',
                    price: (c.querySelector('.card-price-row') || {}).innerText || '',
                    title: (c.querySelector('.card-title-wrap') || {}).innerText || '',
                    mediaW: Math.round(c.querySelector('.card-media').getBoundingClientRect().width),
                    mediaH: Math.round(c.querySelector('.card-media').getBoundingClientRect().height),
                }));
            }""")
            check(all(s['badgeCount'] == 0 and s['hearts'] == 1 and s['mediaButtons'] == 1 for s in card_struct),
                  f'v18: 이미지 위엔 우상단 하트 1개만 (배지 {sum(s["badgeCount"] for s in card_struct)}개 · 버튼 {card_struct[0]["mediaButtons"]}개)')
            check(all('card-title-wrap' in s['lines'][0] and 'card-price-stack' in s['lines'][1] and len(s['lines']) == 2 for s in card_struct),
                  f'v20: 카드 텍스트 구조(브랜드·상품명 / 가격 스택: 원가 윗줄 + 할인% 가격): {card_struct[0]["lines"]}')
            check(all(re.match(r'^[\d,]+원$', s['orig']) for s in card_struct) and all('%' in s['price'] and '원' in s['price'] for s in card_struct) and all(s['titleH'] <= 35 for s in card_struct),
                  f'v18: 카드 원가·할인% 가격 형식 · 제목 최대 2줄: orig={card_struct[0]["orig"]!r} price={card_struct[0]["price"]!r} (titleH={card_struct[0]["titleH"]}px)')
            check(all(abs(s['mediaW'] / s['mediaH'] - 0.8) < 0.05 and s['mediaH'] >= 200 for s in card_struct),
                  f'v18: 메인 2열 카드 썸네일 4:5 세로형 확대 ({card_struct[0]["mediaW"]}×{card_struct[0]["mediaH"]}px · ratio={card_struct[0]["mediaW"]/card_struct[0]["mediaH"]:.3f})')
            # v18: 세로형 썸네일 확대로 첫 화면에 첫 줄 카드(2개)가 통째로 크게 보이는지
            visible_cards = page.evaluate("""() => {
                const vh = window.innerHeight;
                const nav = document.querySelector('.bottom-nav').getBoundingClientRect().top;
                const adTop = document.querySelector('#bottom-ad-slot.active .bottom-ad-banner');
                const limit = Math.min(vh, nav, adTop ? adTop.getBoundingClientRect().top : vh);
                return Array.from(document.querySelectorAll('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad])'))
                    .filter(c => c.getBoundingClientRect().bottom <= limit).map(c => c.dataset.id);
            }""")
            check(len(visible_cards) >= 2, f'v18: 메인 포털 첫 화면에 상품 카드 통째로 노출: {visible_cards}')
            meta_in_footer = page.inner_text('.feed-footer-note')
            check('129종 실사 카탈로그' in meta_in_footer, f'v17: 카탈로그 안내는 피드 하단 작은 문구로 유지: {meta_in_footer[:80]!r}')
            cat_labels = page.locator('[data-testid="cat-chip"]').all_inner_texts()
            check(all(x in cat_labels for x in ['전체', '테크', '패션', '식품', '리빙', '가전']), f'카테고리 필터 6종(가전 포함): {cat_labels}')

            # 피드 전체 이미지 로드 검증
            page.evaluate("""async () => {
                const m = document.getElementById('main');
                const step = Math.max(220, Math.floor(m.clientHeight * 0.65));
                for (let y = 0; y <= m.scrollHeight; y += step) { m.scrollTop = y; await new Promise(r => setTimeout(r, 90)); }
                m.scrollTop = 0;
            }""")
            page.wait_for_function("[...document.querySelectorAll('.product-grid .card-media img')].every(i => i.complete && i.naturalWidth > 0)", timeout=25000)
            img_stats = page.evaluate("""() => Array.from(document.querySelectorAll('.product-grid .card-media img')).map(i => {
                const card = i.closest('.product-card');
                return {id: card.dataset.id, complete: i.complete, nw: i.naturalWidth, nh: i.naturalHeight, src: i.getAttribute('src'), fit: getComputedStyle(i).objectFit};
            })""")
            check(len(img_stats) == 133, f'피드 상품 129 + 광고 4 = 이미지 133개 (실제 {len(img_stats)}개)')
            check(all(s['complete'] and s['nw'] == 720 and s['nh'] == 720 for s in img_stats), f'133개 이미지 모두 naturalWidth>0 · 720×720 (min={min(s["nw"] for s in img_stats)})')
            expected_img_ids = [f'p{i}' for i in range(1, 51)] + [f'p{i}' for i in range(51, 51)]  # placeholder
            ids = sorted(s['id'] for s in img_stats if not s['id'].startswith('ad'))
            check(len(ids) == 129 and all(i.startswith('p') or i.startswith('ots') or i.startswith('elec') for i in ids), '피드 상품 ID 구성(p·ots·elec) 확인')
            check(all(s['src'] == f'assets/products/{s["id"]}.webp' for s in img_stats), '모든 카드 이미지가 assets/products/{id}.webp 실사 경로')
            check(all(s['fit'] == 'cover' for s in img_stats), '카드 썸네일 object-fit: cover')
            all_img_srcs = page.evaluate("Array.from(document.querySelectorAll('img')).map(i => i.getAttribute('src') || '')")
            bad_imgs = sum(1 for s in all_img_srcs if not (s.startswith('assets/products/') and s.endswith('.webp')))
            check(bad_imgs == 0 and len(all_img_srcs) == 133, f'모든 <img> {len(all_img_srcs)}개가 로컬 실사 .webp (비정상 {bad_imgs})')

            # 스크린샷: 피드(AD 포함) + 카탈로그
            wait_toasts_clear(page)
            page.evaluate("""() => {
                const m = document.getElementById('main');
                const cards = Array.from(document.querySelectorAll('.product-grid > *'));
                const mRect = m.getBoundingClientRect();
                const firstTop = cards[0].getBoundingClientRect().top - mRect.top + m.scrollTop;
                m.scrollTop = Math.max(0, firstTop - 6);
            }""")
            page.wait_for_timeout(300)
            shot_feed = os.path.join(SHOTS, '10-feed-catalog.png')
            page.screenshot(path=shot_feed)
            shots_to_verify.append(shot_feed)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(200)
            shot1 = os.path.join(SHOTS, '01-feed-ad.png')
            page.screenshot(path=shot1)
            shots_to_verify.append(shot1)

            # 광고 정보 모달
            page.locator('[data-testid="ad-card"]').first.locator('[data-testid="ad-info-btn"]').click()
            page.wait_for_selector('#ad-layer.active [data-testid="ad-info-modal"]')
            ad_modal_txt = page.inner_text('[data-testid="ad-info-modal"]')
            check('네이티브 광고 안내' in ad_modal_txt and '표시광고법' in ad_modal_txt and 'AdMob' in ad_modal_txt, 'AD 정보 아이콘 → 광고 안내 모달')
            page.click('[data-testid="ad-info-close"]')
            layer_closed(page, 'ad-layer')
            page.wait_for_timeout(350)

            # ------------------------------------------------------------
            print('\n[4] 7개 플랫폼 전용 UI 전환 (배너 · data-platform CSS 변수 · 홈/상품 · 🎁 이벤트/쿠폰)')
            platform_counts = page.evaluate("""() => {
                const all = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS];
                const out = {};
                ['coupbang','nava','12st','otsinsa','alibana','lightning'].forEach(pid => { out[pid] = all.filter(p => p.offers.some(o => o.pid === pid)).length; });
                return out;
            }""")
            platform_meta = page.evaluate("""() => Object.fromEntries(['coupbang','nava','12st','otsinsa','alibana','dept','lightning'].map(pid => [pid, {name: IS.PLATFORMS[pid].name, color: IS.PLATFORMS[pid].color}]))""")
            check(page.locator('.platform-chip').count() == 8, '상단 플랫폼 칩 8개(전체 + 7개 플랫폼)')
            check(page.locator('.platform-chip .plogo').count() == 7, '7개 플랫폼 자체 SVG 로고 심볼 렌더링')
            platform_ids_seen = {}
            mall_orders_seen = {}
            mall_nav_sigs = {}
            layout_expect = {
                'coupbang': 'dawn-list', 'nava': 'store-grid', '12st': 'timedeal-list',
                'otsinsa': 'lookbook-grid', 'alibana': 'ali-tile-grid', 'lightning': 'tech-photo-grid',
            }
            for pid in ['coupbang', 'nava', '12st', 'otsinsa', 'alibana', 'dept', 'lightning']:
                open_platform(page, pid)
                meta = platform_meta[pid]
                check(page.get_attribute('#app', 'data-platform') == pid, f'{pid}: #app data-platform={pid}')
                # v7: 진짜 별도 쇼핑몰 홈페이지 진입 (포털 상단바·플랫폼 칩 완전히 사라짐)
                check(page.locator('[data-testid="mall-header"]').count() == 1 and page.get_attribute('[data-testid="mall-header"]', 'data-platform') == pid,
                      f'{pid}: 독립 몰 전용 상단바(mall-header) 표시')
                check(page.locator('[data-testid="back-to-portal"]').count() == 1 and '상상 포털' in page.inner_text('[data-testid="back-to-portal"]'),
                      f'{pid}: ← 상상 포털 복귀 버튼 표시')
                check(meta['name'] in page.inner_text('[data-testid="mall-name"]') and page.locator('[data-testid="mall-brand"] .plogo').count() == 1,
                      f'{pid}: 몰 로고 + 브랜드명 {meta["name"]} 표시')
                check(page.locator('#app-header .brand').count() == 0 and page.locator('[data-testid="platform-strip"]').count() == 0 and page.locator('.platform-chip').count() == 0,
                      f'{pid}: 포털 "상상 쇼핑" 상단바·플랫폼 칩 사라짐')
                check(page.locator('[data-testid="mall-nav"]').count() == 1 and page.get_attribute('[data-testid="mall-nav"]', 'data-platform') == pid,
                      f'{pid}: 몰 고유 내비게이션(mall-nav) 표시')
                mall_nav_sigs[pid] = '|'.join(page.locator('[data-testid="mall-nav"] .mall-nav-item').all_inner_texts())
                check(page.locator('[data-testid="mall-site"]').count() == 1 and page.get_attribute('[data-testid="mall-site"]', 'data-platform') == pid,
                      f'{pid}: 독립 몰 페이지 래퍼(mall-site) data-platform={pid}')
                banner = page.locator(f'[data-testid="platform-banner"][data-platform="{pid}"]')
                check(banner.count() == 1 and meta['name'] in banner.inner_text(), f'{pid}: 전용 헤더 배너에 {meta["name"]} 표시')
                plat_var = page.evaluate("getComputedStyle(document.getElementById('app')).getPropertyValue('--plat').trim()")
                check(plat_var.lower() == meta['color'].lower(), f'{pid}: 테마 CSS 변수 --plat={plat_var}')
                app_bg = page.evaluate("getComputedStyle(document.getElementById('app')).backgroundColor")
                check(app_bg not in ('rgba(0, 0, 0, 0)', 'rgb(243, 244, 246)'), f'{pid}: 몰 테마 전체 배경 적용 ({app_bg})')
                check(page.locator('[data-testid="platform-tabs"]').count() == 1 and page.locator('[data-testid="platform-tab-home"]').count() == 1 and page.locator('[data-testid="platform-tab-event"]').count() == 1,
                      f'{pid}: 플랫폼 내부 탭(홈/상품 · 🎁 이벤트/쿠폰) 존재')
                if pid == 'dept':
                    check(page.locator('[data-testid="boutique-screen"]').count() == 1 and page.locator('[data-testid="vip-card"]').count() == 1, 'dept: 메종 상상 백화점 VIP 카드 화면')
                    check(page.locator('[data-testid="luxury-house-card"]').count() == 10 and page.locator('[data-testid="luxury-card"]').count() == 26, 'dept: 브랜드관 10곳(패션 4·고메 5·테크 1) + 럭셔리 26종')
                    check(page.locator('[data-testid="luxury-card"] [data-testid="card-add-cart-btn"]').count() == 0, 'dept: 백화점 카드는 장바구니 담기 버튼 없음')
                    check(page.locator('[data-testid="luxury-card"] .lux-star').count() == 0 and page.locator('[data-testid="luxury-card"] [data-testid="card-rating"]').count() == 0
                          and all('★' not in t and '리뷰' not in t for t in page.locator('[data-testid="luxury-card"]').all_inner_texts()),
                          'dept: 백화점 카드에 별점·리뷰 표시 0건 (완전 제외)')
                    check('active' in page.locator('[data-testid="nav-shop"]').get_attribute('class') and page.locator('[data-testid="back-to-portal"]').count() == 1,
                          'dept/v39: 메종 백화점 화면 — 하단 쇼핑 탭 활성 · ← 상상 포털 복귀 버튼')
                else:
                    expected_layout = layout_expect[pid]
                    plist = page.locator('[data-testid="product-list"]')
                    check(plist.count() == 1 and plist.get_attribute('data-layout') == expected_layout and plist.get_attribute('data-platform') == pid,
                          f'{pid}: 몰 전용 상품란 레이아웃 data-layout={expected_layout}')
                    cards = page.locator('[data-testid="platform-home"] [data-testid="product-card"]').count()
                    check(cards == platform_counts[pid], f'{pid}: 전용 상품 목록 {cards}종 (데이터 기준 {platform_counts[pid]}종)')
                    check(page.locator('[data-testid="ranking-bar"]').count() == 0 and page.locator('[data-testid="platform-metrics-row"]').count() == 0
                          and page.locator('[data-testid="platform-home-head"]').count() == 0 and page.locator('.review-log-btn').count() == 0
                          and page.locator('[data-testid="platform-home"] .dawn-deal-strip, [data-testid="platform-home"] .timedeal-bar, [data-testid="platform-home"] .lookbook-masthead, [data-testid="platform-home"] .ali-promo-strip, [data-testid="platform-home"] .nava-tag-strip, [data-testid="platform-home"] .tech-strip').count() == 0,
                          f'{pid}: v17 — 실시간 랭킹 바·특가 태그 줄·리뷰 기록 버튼·테마/레이아웃 알약 메타 전부 제거')
                    mtool = page.locator('[data-testid="mall-toolbar"]')
                    msort = page.evaluate("""() => {
                        const t = document.querySelector('[data-testid="mall-toolbar"] [data-testid="sort-toggle"]');
                        if (!t) return null;
                        const r = t.getBoundingClientRect();
                        const chipsEl = document.querySelector('[data-testid="mall-toolbar"] .cat-chips') || document.querySelector('[data-testid="lc-cat-tabs"]');
                        const chips = chipsEl.getBoundingClientRect();
                        const flt = document.querySelector('[data-testid="mall-toolbar"] [data-testid="lc-filter-btn"]');
                        return {right: Math.round(390 - r.right), top: Math.round(r.top), chipsTop: Math.round(chips.top), label: t.innerText.trim(),
                                filterBtn: !!flt, filterLeft: flt ? Math.round(flt.getBoundingClientRect().left) : null,
                                filterSameRow: flt ? Math.abs(flt.getBoundingClientRect().top - r.top) <= 4 : null};
                    }""")
                    if pid == 'lightning':
                        check(mtool.count() == 1 and msort is not None and 4 <= msort['right'] <= 18 and msort['label'].startswith('판매량 높은순')
                              and msort['filterBtn'] and 8 <= msort['filterLeft'] <= 22 and msort['filterSameRow'],
                              f'{pid}: v27 — 필터 버튼(좌) + 정렬 드롭다운(우) 한 줄 바: {msort}')
                    else:
                        check(mtool.count() == 1 and msort is not None and 4 <= msort['right'] <= 18 and abs(msort['top'] - msort['chipsTop']) <= 12 and msort['label'].startswith('판매량 높은순'),
                              f'{pid}: v17 — 카테고리 칩 행 우측 상단 컴팩트 정렬 버튼: {msort}')
                    check(page.locator('[data-testid="platform-banner"]').evaluate("e => Math.round(e.getBoundingClientRect().height)") <= 68,
                          f'{pid}: v17 — 히어로 배너 높이 40~50% 축소 ({page.locator("[data-testid=\"platform-banner\"]").evaluate("e => Math.round(e.getBoundingClientRect().height)")}px)')
                    list_probe = page.evaluate("""() => {
                        const list = document.querySelector('[data-testid="product-list"]');
                        const cards = Array.from(list.querySelectorAll('[data-testid="product-card"]'));
                        let withMsrp = 0, discounted = 0, origOk = 0;
                        for (const c of cards) {
                            const o = c.querySelector('[data-testid="card-msrp"]');
                            if (o) { withMsrp++; const cs = getComputedStyle(o); const ofs = parseFloat(cs.fontSize); if (cs.textDecorationLine.includes('line-through') && ofs >= 10.5 && ofs <= 11 && cs.color === 'rgb(156, 163, 175)') origOk++; }
                            const r = (c.querySelector('.rate') || {}).innerText || '';
                            if (parseInt(r, 10) > 0) discounted++;
                        }
                        const banned = list.querySelectorAll('.card-badge, [data-testid="exclusive-badge"], [data-testid="rank-badge"], [data-testid="rank-delta"], [data-testid="sales-count"], [data-testid="sales-delta"], [data-testid="card-rating"], [data-testid="card-review"], [data-testid="card-review-count"], .cat-mini, [data-testid="dawn-badge"], [data-testid="nplus-badge"], [data-testid="tech-energy-badge"], [data-testid="tech-perf-badge"], [data-testid="perf-bar"], [data-testid="tech-spec-row"], [data-testid="card-deal-timer"], .td-rate-big, [data-testid="lookbook-exclusive-tag"], [data-testid="ali-overseas-badge"], .lookbook-meta, .sales-meta, .store-review-row, .ali-meta, .tech-spec-chip, .star').length;
                        const txtBad = cards.filter(c => /★|리뷰 |개 판매|급상승/.test(c.innerText.replace(/\\s+/g, ' '))).map(c => c.dataset.id);
                        return {cards: cards.length, withMsrp, discounted, origOk, banned, txtBad: txtBad.slice(0, 3),
                                ranks: cards.map(c => Number(c.dataset.rank)), sales: cards.map(c => Number(c.dataset.sales))};
                    }""")
                    check(list_probe['ranks'][:3] == [1, 2, 3] and all(list_probe['sales'][i] >= list_probe['sales'][i+1] for i in range(len(list_probe['sales'])-1)),
                          f'{pid}: 판매량 내림차순 정렬 데이터(상위 3위 {list_probe["ranks"][:3]}) — 순위 배지는 카드에서 제거')
                    if pid == 'lightning':
                        # v27: 번개전자 삼성닷컴형 카드 — 평점·리뷰 수는 카드에 표시(상세 검증은 [16i]) · 원가 취소선 없음
                        check(list_probe['withMsrp'] == 0 and list_probe['discounted'] == 0,
                              f'lightning: v27 — 카드 구조가 바뀌어 기존 원가 취소선(msrp)·rate 텍스트 없음 (msrp {list_probe["withMsrp"]} · rate {list_probe["discounted"]})')
                    else:
                        check(list_probe['banned'] == 0 and not list_probe['txtBad'],
                              f'{pid}: v18 — 목록 카드에 평점·리뷰·판매량·순위·카테고리·신상/인기/단독 배지 0건 (banned={list_probe["banned"]} · {list_probe["txtBad"]})')
                        check(list_probe['withMsrp'] == list_probe['discounted'] and list_probe['withMsrp'] >= 1 and list_probe['origOk'] == list_probe['withMsrp'],
                              f'{pid}: v18 — 할인 상품마다 희미한 회색 취소선 원가 11px ({list_probe["withMsrp"]}/{list_probe["discounted"]} · 스타일 일치 {list_probe["origOk"]})')
                    if pid == 'coupbang':
                        check(page.locator('.dawn-card').count() == cards, 'coupbang: 1열 가로형 새벽 리스트 카드')
                        check(page.evaluate("getComputedStyle(document.querySelector('[data-testid=\"product-list\"]')).flexDirection") == 'column',
                              'coupbang: 1열 세로 새벽 리스트')
                        check(page.locator('.dawn-card [data-testid="dawn-badge"]').count() == 0 and page.locator('.dawn-card .card-badge').count() == 0,
                              'coupbang: v18 — 카드의 내일 아침 가상배송·신상 배지 제거 (몰 배너에만 유지)')
                        card_geo = page.evaluate("() => { const c = document.querySelector('.dawn-card'); const r = c.getBoundingClientRect(); return {w: r.width, h: r.height, thumb: c.querySelector('.dawn-thumb').getBoundingClientRect().width}; }")
                        check(116 <= card_geo['thumb'] <= 124 and card_geo['w'] > card_geo['thumb'] * 2, f'coupbang: v18 — 좌측 썸네일 120px로 확대 + 우측 정보 가로 배치 {card_geo}')
                        check(page.locator('.dawn-add').count() == cards and '내일 아침' in banner.inner_text(), 'coupbang: 바로 담기 버튼 · 내일 아침 가상배송 특화 배너')
                    elif pid == 'nava':
                        check(page.locator('.store-card').count() == cards and page.locator('[data-testid="nplus-badge"]').count() == 0 and page.locator('[data-testid="store-name"]').count() == cards,
                              'nava: 스토어형 2열 카드(스토어명 유지 · N+ 적립 배지 제거)')
                        cols = page.evaluate("getComputedStyle(document.querySelector('[data-testid=\"product-list\"]')).gridTemplateColumns.split(' ').length")
                        check(cols == 2, f'nava: 상품란 2열 그리드 (columns={cols})')
                        check(page.locator('[data-testid="nava-search"]').count() == 1 and page.locator('[data-testid="nava-search"] input').count() == 1, 'nava: 상단 큼직한 산뜻한 그린 검색바 UI')
                        check(page.locator('[data-testid="card-review-count"]').count() == 0 and page.locator('.store-review-row').count() == 0, 'nava: v18 — 카드 리뷰 수 강조 제거')
                    elif pid == '12st':
                        check(page.locator('.timedeal-card').count() == cards, '12st: 2열 타임딜 카드')
                        cols = page.evaluate("getComputedStyle(document.querySelector('[data-testid=\"product-list\"]')).gridTemplateColumns.split(' ').length")
                        check(cols == 2, f'12st: 긴급 특가 카드 2열 그리드 (columns={cols})')
                        check(page.locator('.timedeal-card [data-testid="card-deal-timer"]').count() == 0 and page.locator('.timedeal-card .td-rate-big').count() == 0,
                              '12st: v18 — 카드 타임딜 카운트다운·할인율 배지 제거 (가격 행에 할인% 표시)')
                    elif pid == 'otsinsa':
                        check(page.locator('.lookbook-card').count() == cards, 'otsinsa: 패션 룩북형 화보 카드')
                        cols = page.evaluate("getComputedStyle(document.querySelector('[data-testid=\"product-list\"]')).gridTemplateColumns.split(' ').length")
                        check(cols == 2, f'otsinsa: 룩북 2열 그리드 (columns={cols})')
                        ratio = page.evaluate("() => { const r = document.querySelector('.lookbook-media').getBoundingClientRect(); return r.width / r.height; }")
                        check(abs(ratio - 0.75) < 0.03, f'otsinsa: 3:4 비율 세로 화보 사진 (ratio={ratio:.3f})')
                        ots_cats = page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="product-list"] [data-testid="product-card"]')).map(c => ({id: c.dataset.id, cat: ([...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS].find(p => p.id === c.dataset.id) || {}).category}))""")
                        check(all(x['cat'] == '패션' for x in ots_cats) and len(ots_cats) == cards and page.locator('[data-testid="product-list"] .cat-mini').count() == 0,
                              'otsinsa: 모든 상품 패션(의류) 전용 · 카테고리 태그 제거')
                        check(page.locator('[data-testid="exclusive-badge"]').count() == 0 and page.locator('[data-testid="lookbook-exclusive-tag"]').count() == 0,
                              'otsinsa: v18 — 단독 배지 12종 제거 (상세에서 유지)')
                        check(page.locator('.lookbook-brand b').count() == cards and all(t == 'OTSINSA' for t in page.locator('.lookbook-brand b').all_inner_texts()),
                              'otsinsa: 영문/한글 브랜드 타이포그래피')
                        wait_toasts_clear(page)
                        shot_ot = os.path.join(SHOTS, '14-otsinsa-exclusive.png')
                        page.screenshot(path=shot_ot)
                        shots_to_verify.append(shot_ot)
                    elif pid == 'alibana':
                        check(page.locator('.ali-tile').count() == cards and page.locator('[data-testid="ali-overseas-badge"]').count() == 0, 'alibana: v18 — 해외직구 배지 없는 콤팩트 타일')
                        ali_cards_ov = page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="product-list"] [data-testid="product-card"]')).every(c => { const p = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS].find(x => x.id === c.dataset.id); return !!p && p.overseas === true; })""")
                        check(ali_cards_ov and page.locator('[data-testid="overseas-strip"]').count() == 1 and '해외직구' in page.inner_text('[data-testid="overseas-strip"]'),
                              'v33: 직구포트 목록 카드 전수 해외직구(overseas) · 해외직구 전용 안내 스트립 표시')
                        cols = page.evaluate("getComputedStyle(document.querySelector('[data-testid=\"product-list\"]')).gridTemplateColumns.split(' ').length")
                        check(cols == 3, f'alibana: 3열 콤팩트 직구 타일 그리드 (columns={cols})')
                        check(page.locator('[data-testid="product-list"] .ali-sales').count() == 0 and page.locator('[data-testid="product-list"] .ali-meta').count() == 0,
                              'alibana: v18 — 누적 판매량·평점 줄 제거 (상세에서 유지)')
                        check('글로벌 직구' in banner.inner_text(), 'alibana: 글로벌 직구 특가 배너')
                    elif pid == 'lightning':
                        check('번개전자' in page.inner_text('[data-testid="platform-banner"]') and '번개전자' in page.inner_text('[data-testid="mall-name"]'), 'lightning: 번개전자 전용 홈')
                        check(cards == 30, 'lightning: 전자기기·가전 30종만 취급')
                        light_ids = page.locator('[data-testid="product-list"] [data-testid="product-card"]').evaluate_all("els => els.map(e => e.dataset.id)")
                        light_cats = page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="product-list"] [data-testid="product-card"]')).map(c => ([...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS].find(p => p.id === c.dataset.id) || {}).category)""")
                        check(all(c == '가전' for c in light_cats) and len(light_ids) == 30 and page.locator('[data-testid="product-list"] .cat-mini').count() == 0,
                              'lightning: 모든 상품 가전(전자기기) · 카테고리 태그 제거')
                        check(page.locator('.spec-card.tech-card.lc-card').count() == 30 and page.locator('[data-testid="tech-energy-badge"]').count() == 0
                              and page.locator('[data-testid="tech-perf-badge"]').count() == 0 and page.locator('[data-testid="perf-bar"]').count() == 0
                              and page.locator('[data-testid="tech-spec-row"]').count() == 0 and page.locator('[data-testid="exclusive-badge"]').count() == 0,
                              'lightning: v27 — 삼성닷컴형 2열 카드 30종 · 스펙/에너지/성능/단독 배지 제거 (상세 tech-detail-panel로 유지)')
                        l_geo = page.evaluate("""() => {
                            const list = document.querySelector('[data-testid="product-list"]');
                            const cards = Array.from(list.querySelectorAll('.lc-card'));
                            const r0 = cards[0].getBoundingClientRect(), r1 = cards[1].getBoundingClientRect(), r2 = cards[2].getBoundingClientRect();
                            const cs = getComputedStyle(cards[0]);
                            return {cards: cards.length, cols: getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length,
                              sameRow: Math.abs(r0.top - r1.top) < 2 && r1.left > r0.right && Math.abs(r2.left - r0.left) < 2,
                              w: Math.round(r0.width), h: Math.round(r0.height), radius: Math.round(parseFloat(cs.borderRadius)),
                              border: cs.borderTopColor, borderW: parseFloat(cs.borderTopWidth),
                              labels: cards[0].querySelector('[data-testid="lc-label"]').innerText.trim(),
                              names: cards.filter(c => c.querySelector('[data-testid="lc-name"]')).length,
                              models: cards.filter(c => c.querySelector('[data-testid="lc-model"]')).length,
                              prices: cards.filter(c => c.querySelector('[data-testid="lc-price"]')).length,
                              buys: cards.filter(c => c.querySelector('[data-testid="lc-buy-btn"]')).length,
                              tabs: document.querySelectorAll('[data-testid="lc-cat-tabs"] .lc-cat-tab').length,
                              filterBtn: !!document.querySelector('[data-testid="lc-filter-btn"]')};
                        }""")
                        check(l_geo['cards'] == 30 and l_geo['cols'] == 2 and l_geo['sameRow'] and l_geo['tabs'] == 2 and l_geo['filterBtn'],
                              f"lightning: v27 — 가로 2열 카드 그리드 + 카테고리 탭 2개 + 필터 버튼(columns={l_geo['cols']} · 카드 {l_geo['w']}×{l_geo['h']}px)")
                        check(l_geo['border'] == 'rgb(0, 125, 148)' and 1 <= l_geo['borderW'] <= 2 and l_geo['radius'] >= 14,
                              f"lightning: v27 — 둥근 틸 테두리 카드(테두리 {l_geo['border']} · 라운드 {l_geo['radius']}px)")
                        check(l_geo['names'] == 30 and l_geo['models'] == 30 and l_geo['prices'] == 30 and l_geo['buys'] == 30 and l_geo['labels'],
                              f"lightning: v27 — 카드마다 라벨·상품명·모델코드·최대 혜택가·구매하기 버튼(예: 라벨 {l_geo['labels']!r})")
                        check('⚡' in banner.inner_text() and '번개전자' in banner.inner_text(), 'lightning: 번개 심볼·블루 테마 배너')
                        wait_toasts_clear(page)
                        shot_lh = os.path.join(SHOTS, '11-lightning-home.png')
                        page.screenshot(path=shot_lh)
                        shots_to_verify.append(shot_lh)
                    platform_ids_seen[pid] = page.locator('[data-testid="platform-home"] [data-testid="product-card"]').evaluate_all("els => els.map(e => e.dataset.id)")
                    mall_orders_seen[pid] = page.locator('[data-testid="product-list"] [data-testid="product-card"]').evaluate_all("els => els.map(e => e.dataset.id)")
                # 이벤트/쿠폰 탭 확인
                page.locator('[data-testid="platform-tab-event"]').click()
                page.wait_for_timeout(260)
                ev = page.locator('[data-testid="event-page"]')
                check(ev.count() == 1 and ev.get_attribute('data-month') == '12', f'{pid}: 🎁 이벤트/쿠폰 탭 → 12월 월간 이벤트 페이지(기본=현재 달)')
                if pid == 'dept':
                    check(page.locator('[data-testid="event-no-coupon"]').count() == 1, 'dept: 쿠폰 대신 VIP 등급 우대 안내')
                else:
                    check(page.locator('[data-testid="event-coupon-card"]').count() == 6, f'{pid}: 12월 이벤트 쿠폰 6종 표시')
                page.locator('[data-testid="platform-tab-home"]').click()
                page.wait_for_timeout(240)
            check(len(set(tuple(sorted(v)) for v in platform_ids_seen.values())) >= 6, '플랫폼마다 고유 상품 목록(입점 상품 구성이 서로 다름)')
            check(len(set(tuple(v) for v in mall_orders_seen.values())) >= 5, '몰마다 초기 상품 노출 순서(판매량 랭킹)가 서로 다름')
            check(len(set(mall_nav_sigs.values())) == 7, f'몰마다 고유 내비게이션 구성 7종: {mall_nav_sigs}')
            page.locator('[data-testid="back-to-portal"]').click()
            page.wait_for_timeout(340)
            check(page.locator('#app-header .brand-title').inner_text() == '상상 쇼핑' and page.locator('[data-testid="mall-header"]').count() == 0 and page.locator('.platform-chip').count() == 8,
                  '← 상상 포털 복귀: 포털 상단바·플랫폼 칩 8개 복원 · 몰 헤더 사라짐')
            check(page.locator('[data-testid="product-card"]').count() == 129 and page.locator('[data-testid="platform-banner"]').count() == 0, '전체 피드 복귀: 129종 · 플랫폼 배너 없음')

            # ------------------------------------------------------------
            print('\n[5] ✨ 새 가상 브랜드·신상 생성')
            wait_toasts_clear(page)
            page.click('[data-testid="generate-btn"]')
            page.wait_for_timeout(300)
            check(page.locator('[data-testid="product-card"]').count() == 130, '생성 클릭 시 가상 상품 129 → 130종')
            check(page.inner_text('[data-testid="feed-count"]').startswith('130개 상품'), '피드 카운터 130개 상품 갱신')
            toast_texts = page.locator('#toast-root .toast').all_inner_texts()
            check(any('새 가상 브랜드' in t and '탄생' in t for t in toast_texts), '새 가상 브랜드 탄생 토스트')
            # v18: 생성 상품은 이미지 배지 없이 is-new 테두리 강조로 피드에 추가됩니다.
            gen_card = page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id^="gen-"]').first
            generated_id = gen_card.get_attribute('data-id')
            generated_title = gen_card.locator('.card-title').inner_text()
            check(generated_id.startswith('gen-') and 'is-new' in (gen_card.get_attribute('class') or '') and gen_card.locator('.card-badge').count() == 0,
                  f'새 상품이 피드에 추가 (id={generated_id} · NEW 배지 없이 is-new 강조)')
            # v17: 카드가 짧아져 생성 상품이 피드 아래쪽(지연 로딩 구간)에 배치됨 → 카드 위치로 스크롤한 뒤 이미지 로드 확인
            page.evaluate("() => { const c = document.querySelector('[data-testid=\"product-card\"][data-id^=\"gen-\"]'); if (c) c.scrollIntoView({block: 'center'}); }")
            page.wait_for_timeout(300)
            page.wait_for_function("() => { const i = document.querySelector('[data-testid=\"product-card\"][data-id^=\"gen-\"] .card-media img'); return i && i.complete && i.naturalWidth > 0; }", timeout=8000)
            gen_img = page.evaluate("() => { const i = document.querySelector('[data-testid=\"product-card\"][data-id^=\"gen-\"] .card-media img'); return {src: i.getAttribute('src'), nw: i.naturalWidth}; }")
            check(gen_img['src'].startswith('assets/products/') and gen_img['src'].endswith('.webp') and gen_img['nw'] > 0, f'생성 상품 실사 .webp 이미지 로드: {gen_img}')
            saved_gen = read_saved(page)
            check(len(saved_gen['generated']) == 1 and saved_gen['generated'][0]['name'] == generated_title, '생성 상품 localStorage 저장')
            check(1 <= len(saved_gen['generated'][0]['offers']) <= 4, f'생성 상품도 1~4개 몰 오퍼 생성 ({len(saved_gen["generated"][0]["offers"])}개)')
            gen_inv = page.evaluate("""() => {
                const IS = window.IS;
                const pools = Object.fromEntries(Object.keys(IS.GEN_BRANDS_BY_CAT).map(c => [c, IS.GEN_BRANDS_BY_CAT[c].suffixes]));
                const bad = [];
                for (let i = 0; i < 400; i++) {
                    const g = IS.generateImaginaryProduct([]);
                    if (!pools[g.category].some(sf => g.brand.endsWith(sf))) bad.push([g.name, g.category, g.brand]);
                }
                const saved = JSON.parse(localStorage.getItem('imaginary-shopping-v1')).generated[0];
                return {bad, pools, savedCat: saved.category, savedBrand: saved.brand};
            }""")
            check(len(gen_inv['bad']) == 0, f"실시간 생성 400회 모두 카테고리 전용 브랜드 접미사만 사용(부조화 0건): {gen_inv['bad'][:3]}")
            check(any(gen_inv['savedBrand'].endswith(sf) for sf in gen_inv['pools'][gen_inv['savedCat']]),
                  f"방금 생성된 '{gen_inv['savedBrand']}'({gen_inv['savedCat']})도 카테고리 전용 풀 사용: {gen_inv['pools'][gen_inv['savedCat']]}")
            check(gen_inv['pools']['식품'] == ['키친','팩토리','농원','로스터스']
                  and all(x not in gen_inv['pools']['식품'] for x in ['랩스','테크','펄스','웨어','테일러','아틀리에','홈','리빙','우드']),
                  f"식품 생성 브랜드 풀에는 식품 전용 접미사만(테크/패션/리빙 접미사 미포함): {gen_inv['pools']['식품']}")

            # ------------------------------------------------------------
            print('\n[6] 월간 이벤트 테마 · 체험용 월 선택기 · 빅세일 쿠폰 상향')
            open_platform(page, 'coupbang')
            page.locator('[data-testid="platform-tab-event"]').click()
            page.wait_for_timeout(300)
            ev = page.locator('[data-testid="event-page"]')
            check(ev.get_attribute('data-month') == '12' and ev.get_attribute('data-theme') == '윈터 홀리데이 페스타' and ev.get_attribute('data-bigsale') == 'true', '기본 이벤트: 12월 윈터 홀리데이 페스타(빅세일)')
            check('5~15%' in page.inner_text('[data-testid="event-bigsale-banner"]') and '최대 할인 한도 상향' in page.inner_text('[data-testid="event-bigsale-banner"]'), f'12월 빅세일 배너: {page.inner_text("[data-testid=\"event-bigsale-banner\"]")}')
            vals12 = [c.get_attribute('data-coupon-value') for c in page.locator('[data-testid="event-coupon-card"]').all()]
            check(vals12 == ['12', '5000', '10', '12', '7', '5'], f'12월 새빵 빅세일 쿠폰 값(플랫폼·정액·카테고리·브랜드·중복·카드): {vals12}')
            check(page.locator('[data-testid="event-month-chip"]').count() == 3, '체험용 월 선택기 빠른 칩 3종(일반월·블랙프라이데이·연말 빅세일)')
            check(all(k in page.inner_text('[data-testid="event-month-picker"]') for k in ['8월 일반월', '11월 블랙프라이데이', '12월 연말 빅세일']), '월 선택기 라벨 확인')

            page.locator('[data-testid="event-month-chip"][data-month="8"]').click()
            page.wait_for_timeout(320)
            check(ev.get_attribute('data-month') == '8' and ev.get_attribute('data-theme') == '한여름 미드나잇 세일' and ev.get_attribute('data-bigsale') == 'false', '8월 일반월 테마 전환')
            vals8 = [c.get_attribute('data-coupon-value') for c in page.locator('[data-testid="event-coupon-card"]').all()]
            check(vals8 == ['10', '3000', '7', '12', '5', '5'], f'8월 평소 쿠폰(플랫폼 10%·정액 3,000·카테고리 7%·브랜드 12%·중복 5%·카드 5%): {vals8}')
            check('5~12%' in page.inner_text('[data-testid="event-bigsale-banner"]'), '일반월 배너에 평소 할인율 안내')

            page.locator('[data-testid="event-month-chip"][data-month="11"]').click()
            page.wait_for_timeout(320)
            check(ev.get_attribute('data-month') == '11' and ev.get_attribute('data-theme') == '블랙프라이데이 메가세일' and ev.get_attribute('data-bigsale') == 'true', '11월 블랙프라이데이 메가세일 테마 전환')
            vals11 = [c.get_attribute('data-coupon-value') for c in page.locator('[data-testid="event-coupon-card"]').all()]
            check(vals11 == ['12', '5000', '10', '12', '7', '5'] and int(vals11[0]) > int(vals8[0]) and int(vals11[1]) > int(vals8[1]) and int(vals11[4]) > int(vals8[4]), f'블랙프라이데이 쿠폰 상향(현실 범위 내): {vals8} → {vals11}')
            wait_toasts_clear(page)
            shot_ev = os.path.join(SHOTS, '12-platform-event-blfp.png')
            page.screenshot(path=shot_ev)
            shots_to_verify.append(shot_ev)
            # 드롭다운 선택기로도 월 전환
            page.select_option('[data-testid="event-month-select"]', '12')
            page.wait_for_timeout(260)
            check(ev.get_attribute('data-month') == '12', '드롭다운 월 선택기로 12월 전환')
            page.select_option('[data-testid="event-month-select"]', '11')
            page.wait_for_timeout(260)
            check(ev.get_attribute('data-month') == '11', '드롭다운 월 선택기로 11월 복귀')

            # ------------------------------------------------------------
            print('\n[7] 이벤트 페이지에서만 쿠폰 발급 → 상세 수동 조합(기본 1 + 중복 1 + 카드 1) · 조건 차단 · 최대할인 한도')
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(320)
            open_product_detail(page, 'p1')
            check(page.locator('[data-testid="find-coupon-btn"]').count() == 0, '상세 모달에 숨은 쿠폰 파밍 버튼 없음(발급 위치 변경)')
            check(page.locator('[data-testid="coupon-item"]').count() == 0 and page.locator('[data-testid="locked-coupon"]').count() == 6, '미발급 상태: 발급 쿠폰 0 · 미발급 잠금 6')
            cta_text = page.locator('[data-testid="go-event-coupon-btn"]').inner_text().replace('\n', ' ')
            check('새빵 이벤트 페이지에서 쿠폰 받기 →' in cta_text and '6장 미발급' in cta_text, f'미발급 안내 CTA: {cta_text}')
            check(page.inner_text('[data-testid="final-price"]') == '109,000원', '미발급 상태 최종가 109,000원(기본가)')
            check('40,000원 이상 무료' in page.inner_text('[data-testid="compare-note"]') or '배달비 무료' in page.inner_text('[data-testid="compare-note"]'), '가격비교 영역 배달비 정책 안내')
            check('배송비는 쿠폰 할인 전 금액 기준' in page.inner_text('[data-testid="compare-note"]'), '상세 배달비 기준: 쿠폰 할인 전 금액 명시')

            page.locator('[data-testid="go-event-coupon-btn"]').click()
            page.wait_for_timeout(360)
            check(page.locator('[data-testid="event-page"]').count() == 1 and page.get_attribute('#app', 'data-platform') == 'coupbang' and page.locator('[data-testid="event-page"]').get_attribute('data-month') == '11',
                  'CTA 클릭 → 새빵 11월 이벤트 페이지로 바로 이동')
            ev_cards = page.locator('[data-testid="event-coupon-card"]')
            check(ev_cards.count() == 6, '11월 새빵 이벤트 쿠폰 6종(플랫폼·정액·카테고리·브랜드·중복·카드)')
            ev_kinds = [c.get_attribute('data-coupon-kind') for c in ev_cards.all()]
            ev_slots = [c.get_attribute('data-coupon-slot') for c in ev_cards.all()]
            check(ev_kinds == ['platform', 'fixed', 'category', 'brand', 'stack', 'card'] and ev_slots == ['base', 'base', 'base', 'base', 'stack', 'card'],
                  f'쿠폰 종류·슬롯 구성: {list(zip(ev_kinds, ev_slots))}')
            ev_meta = page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid=\"event-coupon-card\"]')).map(c => ({
                kind: c.dataset.couponKind, type: c.dataset.couponKind === 'fixed' ? 'fixed' : 'percent', value: c.dataset.couponValue,
                max: c.dataset.couponMax, min: c.dataset.couponMin, brand: c.dataset.couponBrand, category: c.dataset.couponCategory, text: c.innerText.split(String.fromCharCode(10)).join(' ')
            }))""")
            check(all(m['max'] != '' and int(m['max']) in (3000, 5000, 10000, 15000) and m['min'] != '' for m in ev_meta if m['type'] == 'percent'),
                  f"모든 정률 쿠폰에 maxDiscount·minOrder 표시: {[(m['kind'], m['value'], m['max'], m['min']) for m in ev_meta]}")
            check(ev_meta[3]['brand'] == '아우라랩스' and ev_meta[3]['value'] == '12' and ev_meta[3]['max'] == '10000' and '아우라랩스 전용 12% 쿠폰' in ev_meta[3]['text'] and '최대 10,000원 할인' in ev_meta[3]['text'],
                  f"브랜드 전용 예시: 아우라랩스 12% (최대 10,000원) — {ev_meta[3]['text'][:80]}")
            check(ev_meta[2]['category'] == '테크' and ev_meta[0]['min'] == '30000' and ev_meta[4]['text'].find('최대 5,000원 할인') >= 0,
                  '카테고리(테크) 전용 · 플랫폼 최소 30,000원 · 중복 쿠폰 최대 한도 표시')
            check(page.locator('[data-testid="coupon-claim-btn"]').count() == 6 and all(not b.is_disabled() for b in page.locator('[data-testid="coupon-claim-btn"]').all()), '이벤트 페이지 쿠폰 받기 버튼 6개 활성')
            page.locator('[data-testid="coupon-claim-all-btn"]').click()
            page.wait_for_timeout(270)
            check(page.inner_text('[data-testid="event-claim-count"]') == '6/6 발급', '전체 쿠폰 받기 → 6/6 발급')
            check(all(b.is_disabled() and '발급 완료' in b.inner_text() for b in page.locator('[data-testid="coupon-claim-btn"]').all()), '발급 완료 버튼 비활성 + 발급 완료 표시')
            saved_claim = read_saved(page)
            check(len(saved_claim.get('claimedCoupons', {})) == 6, '발급 쿠폰 localStorage 저장(6건)')

            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(320)
            open_product_detail(page, 'p1')
            check(page.locator('[data-testid="coupon-item"]').count() == 6 and page.locator('[data-testid="locked-coupon"]').count() == 0, '이미 발급받은 쿠폰 6장이 상세 선택기에 표시')
            check(page.locator('[data-testid="go-event-coupon-btn"]').count() == 0 and page.locator('[data-testid="all-claimed-note"]').count() == 1, '전부 발급되면 이벤트 CTA 대신 발급 완료 안내')
            check(page.locator('[data-testid="coupon-slot"]').count() == 3 and page.locator('[data-testid="coupon-slot"][data-slot="base"] [data-testid="coupon-item"]').count() == 4, '상세 쿠폰 선택기: 기본 4장 · 중복 1장 · 카드 1장 슬롯 구성')
            # 기본 상태는 미적용 — 사용자가 직접 눌러 조합
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '109000' and page.inner_text('[data-testid="final-price"]') == '109,000원', '수동 선택 기본 상태: 미적용 최종가 109,000원')
            check(page.locator('#detail-layer.active [data-testid="detail-summary"]').count() == 0
                  and '결제 금액 요약' not in page.inner_text('#detail-layer.active')
                  and '적용 중' not in page.inner_text('[data-testid="coupon-apply-label"]'),
                  'v20: 결제 금액 요약 카드 삭제 · 기본 상태 쿠폰 미적용(쿠폰 요약 행에 적용 중 없음)')
            check(page.get_attribute('[data-testid="combo-feedback"]', 'data-max') == '20000' and page.get_attribute('[data-testid="combo-feedback"]', 'data-max-hit') == 'false', '최대 가능 조합 힌트: 최대 -20,000원(미달성)')
            cpn_txt = page.inner_text('#coupon-list')
            for tok in ['빅세일 새빵 12% 할인 쿠폰', '새빵 선착순 5,000원 쿠폰', '빅세일 테크 전용 10% 쿠폰', '아우라랩스 전용 12% 쿠폰', '빅세일 중복 가능 7% 추가 쿠폰', '상상카드 5% 즉시할인']:
                check(tok in cpn_txt, f'상세 쿠폰 목록 표시: {tok}')

            def coupon_click(kind):
                page.locator(f'#coupon-list [data-testid="coupon-item"][data-kind="{kind}"]').click()
                page.wait_for_timeout(220)

            # 1) 브랜드 전용 12% → 109,000의 13,080원이 아니라 maxDiscount 10,000원으로 클램핑
            coupon_click('brand')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '99000' and page.inner_text('[data-testid="final-price"]') == '99,000원', '아우라랩스 브랜드 쿠폰 선택 → 12%(13,080원)가 최대 10,000원으로 클램핑되어 99,000원')
            brand_btn = page.locator('#coupon-list [data-testid="coupon-item"][data-kind="brand"]')
            check(brand_btn.get_attribute('data-amount') == '10000' and brand_btn.get_attribute('data-selected') == 'true' and '-10,000원' in brand_btn.inner_text(), '브랜드 쿠폰 적용 금액 -10,000원 표시')
            check(page.get_attribute('[data-testid="combo-feedback"]', 'data-current') == '10000' and page.get_attribute('[data-testid="combo-feedback"]', 'data-max-hit') == 'false' and '10,000원 더 절약 가능' in page.inner_text('[data-testid="combo-feedback"]'), '내 조합 vs 최대 조합 피드백: 10,000원 더 절약 가능')
            # 2) 중복 슬롯 7% 최대 5,000원 추가
            coupon_click('stack')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '94000', '중복 7% 쿠폰(최대 5,000원) 추가 → 94,000원')
            # 3) 카드 5% 최대 5,000원 추가 → 최대 조합 달성 배지
            coupon_click('card')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '89000' and page.inner_text('[data-testid="final-price"]') == '89,000원', '카드 5% 쿠폰(최대 5,000원) 추가 → 최종 89,000원')
            check(page.get_attribute('[data-testid="combo-feedback"]', 'data-max-hit') == 'true' and '최대 할인 조합 달성' in page.inner_text('[data-testid="combo-feedback"]'), '최대 할인 조합 달성 배지 표시')
            check(int(page.get_attribute('[data-testid="final-price"]', 'data-value')) == 109000 - 20000
                  and '최대 -20,000' in page.inner_text('[data-testid="coupon-apply-label"]'),
                  'v20: 3개 쿠폰 조합(-20,000원) 최종가 반영 · 쿠폰 요약 행 라벨 최대 달성')
            check('배달비 무료' in page.inner_text('[data-testid="compare-note"]'), '배달비: 40,000원 이상 무료배송 안내(가격비교 안내 줄)')
            # 4) 같은 슬롯 교체 규칙: 기본 슬롯에서 카테고리 → 플랫폼 → 브랜드 순서로 눌러도 항상 1장만 선택
            coupon_click('category')
            selected_base = page.locator('#coupon-list [data-testid="coupon-item"][data-slot-test="base"][data-selected="true"]')
            check(selected_base.count() == 1 and selected_base.first.get_attribute('data-kind') == 'category' and page.get_attribute('[data-testid="final-price"]', 'data-value') == '89000',
                  '기본 슬롯 교체: 카테고리 쿠폰 선택 시 브랜드 자동 해제(기본 슬롯 1장, 89,000원 유지)')
            coupon_click('platform')
            selected_base = page.locator('#coupon-list [data-testid="coupon-item"][data-slot-test="base"][data-selected="true"]')
            check(selected_base.count() == 1 and selected_base.first.get_attribute('data-kind') == 'platform', '기본 슬롯 교체: 플랫폼 쿠폰 선택 시 카테고리 자동 해제')
            coupon_click('brand')
            # 5) 브랜드 해제 → 최대 조합 미달로 전환
            coupon_click('brand')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '99000' and page.get_attribute('[data-testid="combo-feedback"]', 'data-max-hit') == 'false', '브랜드 쿠폰 해제 → 99,000원 · 최대 조합 배지 해제')
            coupon_click('brand')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '89000' and page.get_attribute('[data-testid="combo-feedback"]', 'data-max-hit') == 'true', '브랜드 쿠폰 재선택 → 89,000원 최대 조합 복귀')
            # 6) 다른 몰(풀마켓) 미발급 CTA
            page.locator('[data-testid="offer-row"][data-pid-test="nava"]').click()
            page.wait_for_timeout(320)
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'nava',
                  'v13: 가격비교 몰 행 클릭 → 풀마켓 상품 판매 페이지로 이동')
            check('풀마켓 이벤트 페이지에서 쿠폰 받기 →' in page.locator('[data-testid="go-event-coupon-btn"]').inner_text().replace('\n', ' ') and page.locator('[data-testid="locked-coupon"]').count() == 6 and page.locator('[data-testid="coupon-item"]').count() == 0,
                  '다른 몰 판매 페이지에서도 해당 몰 이벤트 페이지 CTA + 잠금 6장')
            page.locator('[data-testid="back-to-compare"]').click()
            page.wait_for_timeout(320)
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'compare', '← 가격비교로 돌아가기 → 가격비교 뷰 복귀')
            page.locator('[data-testid="offer-row"][data-pid-test="coupbang"]').click()
            page.wait_for_timeout(300)
            page.locator('[data-testid="back-to-compare"]').click()
            page.wait_for_timeout(300)
            # 상세 스크린샷 (새빵 선택된 가격비교 뷰)
            wait_toasts_clear(page)
            shot_detail = os.path.join(SHOTS, '09-detail-modal.png')
            page.screenshot(path=shot_detail)
            shots_to_verify.append(shot_detail)
            page.evaluate("""() => {
                const sc = document.getElementById('detail-scroll');
                const c = document.querySelector('.mall-panel');
                sc.scrollTop += Math.round(c.getBoundingClientRect().top - sc.getBoundingClientRect().top - 6);
            }""")
            page.wait_for_timeout(280)
            shot_compare = os.path.join(SHOTS, '02-compare-coupons.png')
            page.screenshot(path=shot_compare)
            shots_to_verify.append(shot_compare)
            close_detail(page)

            # 7) 조건 미달 쿠폰 비활성 + 사유 표시 (p9 새빵: 식품/바삭팩토리/21,900원)
            open_product_detail(page, 'p9')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '24900', 'p9 새빵 기본가 21,900 + 배달비 3,000 = 24,900원')
            disabled_cps = page.locator('#coupon-list [data-testid="coupon-item"][data-applicable="false"]')
            check(disabled_cps.count() == 4 and all(b.is_disabled() for b in disabled_cps.all()), 'p9 새빵: 조건 미달 쿠폰 4장 비활성화')
            disable_map = {b.get_attribute('data-kind'): (b.get_attribute('data-reason'), b.inner_text().replace('\n', ' ')) for b in disabled_cps.all()}
            check(disable_map['category'][0] == '테크 전용' and disable_map['brand'][0] == '아우라랩스 전용' and disable_map['platform'][0] == '최소 30,000원 이상' and disable_map['fixed'][0] == '최소 30,000원 이상',
                  f'비활성 사유 표시: {[(k, v[0]) for k, v in disable_map.items()]}')
            check(all(v[0] in v[1] for v in disable_map.values()), '비활성 쿠폰 카드에 사유 문구("테크 전용"·"최소 30,000원 이상"·"아우라랩스 전용") 노출')
            applicable_cps = page.locator('#coupon-list [data-testid="coupon-item"][data-applicable="true"]')
            check(applicable_cps.count() == 2 and page.locator('#coupon-list [data-testid="coupon-item"][data-kind="stack"]').get_attribute('data-amount') == '1530' and page.locator('#coupon-list [data-testid="coupon-item"][data-kind="card"]').get_attribute('data-amount') == '1090',
                  'p9 새빵 적용 가능: 중복 7%(1,530원 클램핑 전 1,533→10원 정리) · 카드 5%(1,090원)')
            check(page.get_attribute('[data-testid="combo-feedback"]', 'data-max') == '2620', 'p9 새빵 최대 가능 조합 = 2,620원')
            coupon_click('stack')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '23370', 'p9 중복 쿠폰 선택 → 21,900 - 1,530 + 배송 3,000 = 23,370원')
            coupon_click('stack')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '24900', 'p9 중복 쿠폰 해제 → 24,900원 복귀')
            close_detail(page)

            # ------------------------------------------------------------
            print('\n[8] 단독판매 상세 · 번개전자 스펙 배지 · 모노옷장 의류 전용')
            open_platform(page, 'otsinsa')
            open_product_detail(page, 'ots1')
            check('모노옷장 단독판매' in page.inner_text('[data-testid="detail-exclusive-badge"]') and page.locator('[data-testid="exclusive-banner"]').count() == 1, '모노옷장 단독판매 상세 배지·배너')
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'otsinsa',
                  'v13: 단독판매 상품(ots1)은 모노옷장 상품 판매 페이지로 바로 진입')
            check('← 가격비교로 돌아가기' in page.inner_text('[data-testid="back-to-compare"]') and page.locator('[data-testid="detail-desc"]').count() == 1 and page.locator('[data-testid="review-section"]').count() == 1,
                  '판매 페이지: ← 가격비교로 돌아가기 버튼 + 상품 설명 이미지 + 리뷰 표시')
            check('모노옷장 아우터·패션 전용 15% 쿠폰' in page.inner_text('#coupon-list') and '최대 15,000원 할인' in page.inner_text('#coupon-list'), '모노옷장 이벤트 쿠폰: 아우터·패션 브랜드 전용 15% (최대 15,000원) 문구 확인')
            page.locator('[data-testid="back-to-compare"]').click()
            page.wait_for_timeout(320)
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'compare', '← 가격비교로 돌아가기 → 단독판매 가격비교 뷰')
            check(page.locator('[data-testid="offer-row"]').count() == 1 and page.locator('[data-testid="offer-exclusive"]').count() == 1, '단독판매 상품은 가격비교 타 몰 없이 1개 몰만 표시')
            check('단독판매 플랫폼' in page.inner_text('.compare-card .section-head') and '타 몰 없음' in page.inner_text('.compare-card .section-head'), '가격비교 섹션: 단독판매 플랫폼 · 타 몰 없음')
            page.locator('[data-testid="offer-row"]').click()
            page.wait_for_timeout(300)
            check(page.locator('[data-testid="detail-add-cart-btn"]').count() == 1, '모노옷장 상품 판매 페이지 장바구니 담기 버튼 지원')
            close_detail(page)
            open_product_detail(page, 'p5')
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'otsinsa' and page.locator('[data-testid="exclusive-banner"]').count() == 0,
                  'v13: 모노옷장 사이트에서 상품 클릭 → 모노옷장 판매 페이지로 바로 열림(공유 상품 p5)')
            page.locator('[data-testid="back-to-compare"]').click()
            page.wait_for_timeout(320)
            check(page.locator('[data-testid="offer-row"]').count() == 3 and page.locator('[data-testid="exclusive-banner"]').count() == 0, 'p5는 3개 몰 비교 · 단독판매 아님')
            close_detail(page)

            open_platform(page, 'lightning')
            open_product_detail(page, 'elec2')
            check('번개전자 단독판매' in page.inner_text('[data-testid="detail-exclusive-badge"]') and page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'lightning',
                  'v13: 번개전자 단독판매(elec2) → 번개전자 상품 판매 페이지 바로 진입')
            check(page.locator('[data-testid="tech-detail-panel"]').count() == 1 and page.locator('[data-testid="spec-chip"]').count() == 4, '번개전자 상세 스펙 태그 4종 패널')
            check(page.locator('[data-testid="detail-energy-badge"]').count() == 1 and page.locator('[data-testid="detail-perf-badge"]').count() == 1, '번개전자 상세 에너지·성능 배지')
            check(page.locator('[data-testid="detail-add-cart-btn"]').count() == 1, '번개전자 상품 상세 장바구니 담기 지원')
            wait_toasts_clear(page)
            shot_ld = os.path.join(SHOTS, '13-lightning-detail.png')
            page.screenshot(path=shot_ld)
            shots_to_verify.append(shot_ld)
            page.locator('[data-testid="back-to-compare"]').click()
            page.wait_for_timeout(320)
            check(page.locator('[data-testid="offer-row"]').count() == 1, '번개전자 단독판매(elec2) 가격비교: 1개 몰만')
            close_detail(page)
            open_product_detail(page, 'elec1')
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'lightning' and page.locator('[data-testid="exclusive-banner"]').count() == 0,
                  'v13: 번개전자 사이트에서 공유 상품 elec1 클릭 → 번개전자 판매 페이지로 바로 열림')
            page.locator('[data-testid="back-to-compare"]').click()
            page.wait_for_timeout(320)
            check(page.locator('[data-testid="offer-row"]').count() == 3 and page.locator('[data-testid="exclusive-banner"]').count() == 0, '번개전자 공유 상품 elec1은 3개 몰 비교')
            offer_pids = [r.get_attribute('data-pid-test') for r in page.locator('[data-testid="offer-row"]').all()]
            check('lightning' in offer_pids and all(pid in ['lightning', 'coupbang', 'nava', '12st', 'alibana'] for pid in offer_pids) and 'otsinsa' not in offer_pids,
                  f'elec1 입점 몰 구성: {offer_pids}')
            close_detail(page)

            # ------------------------------------------------------------
            print('\n[9] 백화점 VIP · 브랜드관 10곳 별도 UI · 브랜드별 취급 카테고리 · 명품 배달비')
            open_dept(page)
            page.wait_for_timeout(350)
            check(page.locator('[data-testid="boutique-screen"]').count() == 1 and page.locator('[data-testid="vip-card"]').count() == 1, '🏛️ 백화점 탭 → 메종 상상 백화점 즉시 진입')
            check(page.locator('[data-testid="vip-tier"]').inner_text() == 'CLASSIC' and page.inner_text('[data-testid="vip-spent-balance"]') == '0원', 'VIP 초기 등급 CLASSIC · 누적 실적 0원')
            house_cards = page.locator('[data-testid="luxury-house-card"]')
            check(house_cards.count() == 10, '브랜드관 10곳 카드 표시 (패션 4 + 고메 5 + 테크·오디오 1)')
            house_texts = house_cards.all_inner_texts()
            for nm in ['메종 로르', 'MAISON LAURE', '아틀리에 느와르', 'ATELIER NOIR', '벨라 피오레', 'BELLA FIORE', '살롱 오르', "SALON D'OR",
                       '산도메니코', 'SAN DOMENICO', '미야자키 프라임', 'MIYAZAKI PRIME', '탐라과원', 'TAMRA ORCHARD',
                       '메종 슈크레', 'MAISON SUCRE', '카스피아', 'CASPIA', '노르드 사운드', 'NORD SOUND']:
                check(any(nm in t for t in house_texts), f'브랜드관 카드 포함: {nm}')
            check(page.locator('[data-testid="luxury-zone-boutique"] [data-testid="luxury-house-card"]').count() == 4
                  and page.locator('[data-testid="luxury-zone-gourmet"] [data-testid="luxury-house-card"]').count() == 5
                  and page.locator('[data-testid="luxury-zone-tech"] [data-testid="luxury-house-card"]').count() == 1,
                  '브랜드관 3개 존 분리: 패션·럭셔리 4 / 고메 식품관 5 / 테크·오디오 1')
            check(page.locator('[data-testid="lux-house-cats"]').count() == 10
                  and all(t.strip() for t in page.locator('[data-testid="lux-house-cats"]').all_inner_texts()),
                  '브랜드관 카드 10곳 모두 취급 카테고리 표시')
            check('가방 · 트렁크 · 트렌치코트 · 가죽 액세서리' in page.locator('[data-testid="luxury-house-card"][data-house="belluton"] [data-testid="lux-house-cats"]').inner_text()
                  and '트위드 자켓 · 캐시미어 코트 · 드레스 · 니치 향수 · 18K 주얼리' in page.locator('[data-testid="luxury-house-card"][data-house="chanelia"] [data-testid="lux-house-cats"]').inner_text()
                  and '패션(케이프 코트·실크 드레스·레더백) · 시계(투르비용 워치) · 향수' in page.locator('[data-testid="luxury-house-card"][data-house="hermiss"] [data-testid="lux-house-cats"]').inner_text()
                  and '이탈리안 올리브오일 · 화이트 트러플 오일 미식' in page.locator('[data-testid="luxury-house-card"][data-house="sandomenico"] [data-testid="lux-house-cats"]').inner_text(),
                  '브랜드별 취급 카테고리 문구 표시(메종 로르·아틀리에 느와르·살롱 오르·산도메니코)')
            check(page.locator('[data-testid="luxury-card"]').count() == 26, '백화점 럭셔리 컬렉션 26종 렌더링')
            check(page.locator('[data-testid="luxury-card"] [data-testid="lux-subcat"]').count() == 0
                  and page.locator('[data-testid="luxury-card"] .lux-cat-row, [data-testid="luxury-card"] .lux-line-badge, [data-testid="luxury-card"] .lux-house-emblem, [data-testid="luxury-card"] .lux-ribbon').count() == 0
                  and page.locator('[data-testid="luxury-card"][data-subcategory]').count() == 26,
                  'v19: 백화점 상품 카드 26종에서 카테고리 칩·라인 배지·모노그램·리본 제거 (data-subcategory 데이터는 유지, 상세에서 표시)')
            check(page.locator('[data-testid="lux-filter-chip"]').count() == 4 and [c.inner_text() for c in page.locator('[data-testid="lux-filter-chip"]').all()] == ['전체', '패션·럭셔리', '고메 식품관', '테크·오디오'],
                  '백화점 필터 4종(전체/패션·럭셔리/고메 식품관/테크·오디오)')
            check(page.locator('[data-testid="luxury-card"] [data-testid="card-add-cart-btn"]').count() == 0, '백화점 상품 카드에는 장바구니 버튼 없음')
            fashion_subcats = page.locator('[data-testid="luxury-card"][data-zone="fashion"]').evaluate_all("els => els.map(e => e.dataset.subcategory)")
            allowed_fashion = ['가방','트렁크','트렌치코트','가죽 액세서리','트위드 자켓','캐시미어 코트','드레스','니치 향수','18K 주얼리','이탈리안 수트','벨벳 블레이저','가죽 잡화','케이프 코트','실크 드레스','레더백','투르비용 워치','향수']
            check(len(fashion_subcats) == 18 and all(c in allowed_fashion for c in fashion_subcats) and not any('식품' in c or '올리브' in c or '와규' in c or '케이크' in c for c in fashion_subcats),
                  f'패션 하우스 18종 카테고리 칩 전부 패션·향수·시계·주얼리(식품 0건): {sorted(set(fashion_subcats))}')
            check(page.locator('[data-testid="luxury-card"][data-line="gourmet"]').count() == 7
                  and page.locator('[data-testid="luxury-card"] .lux-line-badge').count() == 0,
                  'v19: 고메 식품관 7종은 data-line으로 유지 · 카드 라인 배지 0건 (상세에서 고메 표시)')
            check(page.locator('[data-testid="luxury-card"][data-line="tech"]').count() == 1
                  and page.locator('[data-testid="luxury-card"][data-house="bangolson"]').count() == 1,
                  '테크·오디오(노르드 사운드) 1종 분리')
            wait_toasts_clear(page)
            shot_dept = os.path.join(SHOTS, '07-department-boutique.png')
            page.screenshot(path=shot_dept)
            shots_to_verify.append(shot_dept)

            # 백화점 카테고리 필터: 고메 7종 / 테크·오디오 1종 / 패션·럭셔리 18종만 노출
            page.locator('[data-testid="lux-filter-chip"][data-line="gourmet"]').click()
            page.wait_for_timeout(300)
            check(page.locator('[data-testid="luxury-card"]').count() == 7
                  and all(x == 'gourmet' for x in page.locator('[data-testid="luxury-card"]').evaluate_all("els => els.map(e => e.dataset.line)")),
                  '고메 식품관 필터: 고메 7종만 노출')
            page.locator('[data-testid="lux-filter-chip"][data-line="tech"]').click()
            page.wait_for_timeout(300)
            check(page.locator('[data-testid="luxury-card"]').count() == 1 and page.locator('[data-testid="luxury-card"][data-house="bangolson"]').count() == 1,
                  '테크·오디오 필터: 노르드 사운드 1종만 노출')
            page.locator('[data-testid="lux-filter-chip"][data-line="boutique"]').click()
            page.wait_for_timeout(300)
            check(page.locator('[data-testid="luxury-card"]').count() == 18
                  and all(x == 'boutique' for x in page.locator('[data-testid="luxury-card"]').evaluate_all("els => els.map(e => e.dataset.line)")),
                  '패션·럭셔리 필터: 패션 하우스 18종만 노출(식품 0건)')
            page.locator('[data-testid="lux-filter-chip"][data-line="all"]').click()
            page.wait_for_timeout(300)
            check(page.locator('[data-testid="luxury-card"]').count() == 26, '전체 필터 복귀: 26종')

            house_info = page.evaluate("""() => Object.fromEntries(IS.LUXURY_BRAND_ORDER.map(h => [h, {
                name: IS.LUXURY_HOUSES[h].name, en: IS.LUXURY_HOUSES[h].en, monogram: IS.LUXURY_HOUSES[h].monogram, color: IS.LUXURY_HOUSES[h].color,
                zone: IS.LUXURY_HOUSES[h].zone, cats: IS.LUXURY_HOUSES[h].categoryLabel, allowed: IS.LUXURY_HOUSES[h].categories,
                count: IS.LUXURY_PRODUCTS.filter(p => p.house === h).length,
                clothes: IS.LUXURY_PRODUCTS.filter(p => p.house === h && ['lux7','lux8','lux9','lux10','lux11','lux12','lux13','lux14'].includes(p.id)).length
            }]))""")
            for hid in ['belluton', 'chanelia', 'guccio', 'hermiss']:
                hi = house_info[hid]
                page.locator(f'[data-testid="luxury-house-card"][data-house="{hid}"]').click()
                page.wait_for_timeout(360)
                screen = page.locator(f'[data-testid="luxury-house-screen"][data-house="{hid}"]')
                check(screen.count() == 1 and screen.get_attribute('data-zone') == 'fashion', f'{hid}: 패션 하우스 별도 브랜드관 홈페이지 진입')
                title = page.inner_text('[data-testid="house-title"]')
                check(hi['name'] in title and hi['en'] in title, f'{hid}: 브랜드관 타이틀 {hi["name"]} {hi["en"]}')
                check(page.inner_text('[data-testid="house-monogram"]').strip() == hi['monogram'], f'{hid}: 브랜드 모노그램 {hi["monogram"]}')
                check(len(page.inner_text('[data-testid="house-history"]')) > 30, f'{hid}: 브랜드 히스토리 표시')
                check(page.locator('[data-testid="house-categories"]').count() == 1 and hi['cats'] in page.inner_text('[data-testid="house-categories"]'),
                      f'{hid}: 브랜드관 화면에 취급 카테고리 표시 — {hi["cats"]}')
                hc = page.evaluate(f"getComputedStyle(document.querySelector('[data-testid=\"luxury-house-screen\"]')).getPropertyValue('--hc').trim()")
                check(hc.lower() == hi['color'].lower(), f'{hid}: 시그니처 컬러 --hc={hc}')
                check(page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').count() == hi['count'], f'{hid}: 전용 컬렉션 {hi["count"]}종')
                check(page.locator(f'[data-testid="luxury-house-grid"] [data-testid="luxury-card"][data-house="{hid}"]').count() == hi['count'], f'{hid}: 다른 하우스 상품 미노출')
                house_subs = page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').evaluate_all("els => els.map(e => e.dataset.subcategory)")
                check(len(house_subs) == hi['count'] and all(sub in hi['allowed'] for sub in house_subs)
                      and page.locator('[data-testid="luxury-house-grid"] [data-testid="lux-subcat"]').count() == 0,
                      f'{hid}: 전용 컬렉션 카테고리(data-subcategory)가 모두 브랜드 취급 카테고리 안에 있음 {house_subs}')
                h_ids = page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').evaluate_all("els => els.map(e => e.dataset.id)")
                check(any(i in h_ids for i in ['lux7','lux8','lux9','lux10','lux11','lux12','lux13','lux14']) and hi['clothes'] >= 1, f'{hid}: 명품 의류 라인업 포함')
                if hid == 'chanelia':
                    wait_toasts_clear(page)
                    shot_house = os.path.join(SHOTS, '15-luxury-house-chanelia.png')
                    page.screenshot(path=shot_house)
                    shots_to_verify.append(shot_house)
                page.locator('[data-testid="house-back-btn"]').click()
                page.wait_for_timeout(300)
                check(page.locator('[data-testid="boutique-screen"]').count() == 1, f'{hid}: 백화점 홈 복귀')

            # 고메 식품관 브랜드관 · 테크·오디오 브랜드관 (v8)
            for hid, shot_name in [('sandomenico', '27-dept-gourmet-sandomenico.png'), ('bangolson', '28-dept-audio-bangolson.png')]:
                hi = house_info[hid]
                page.locator(f'[data-testid="luxury-house-card"][data-house="{hid}"]').click()
                page.wait_for_timeout(270)
                screen = page.locator(f'[data-testid="luxury-house-screen"][data-house="{hid}"]')
                check(screen.count() == 1 and screen.get_attribute('data-zone') == hi['zone'], f'{hid}: {hi["zone"]} 존 별도 브랜드관 홈페이지 진입')
                title = page.inner_text('[data-testid="house-title"]')
                check(hi['name'] in title and hi['en'] in title and page.inner_text('[data-testid="house-monogram"]').strip() == hi['monogram'], f'{hid}: 브랜드관 타이틀·모노그램 {hi["name"]} {hi["en"]}')
                check(page.locator('[data-testid="house-categories"]').count() == 1 and hi['cats'] in page.inner_text('[data-testid="house-categories"]'),
                      f'{hid}: 취급 카테고리 표시 — {hi["cats"]}')
                subs = page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').evaluate_all("els => els.map(e => e.dataset.subcategory)")
                check(page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').count() == hi['count'] and len(subs) == hi['count']
                      and all(sub in hi['allowed'] for sub in subs) and page.locator('[data-testid="luxury-house-grid"] [data-testid="lux-subcat"]').count() == 0,
                      f'{hid}: 전용 컬렉션 {hi["count"]}종 · 카테고리 {subs} (카드 태그 없음)')
                if hid == 'sandomenico':
                    grid_txt = page.locator('[data-testid="luxury-house-grid"]').inner_text()
                    check('산도메니코 시칠리아 엑스트라 버진 올리브오일 500ml' in grid_txt and '산도메니코 화이트 트러플 오일 기프트 세트' in grid_txt,
                          '산도메니코 브랜드관: 시칠리아 엑스트라 버진 올리브오일 + 화이트 트러플 오일 기프트 2종')
                    check(all(x == 'gourmet' for x in page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').evaluate_all("els => els.map(e => e.dataset.line)"))
                          and page.locator('[data-testid="luxury-house-grid"] .lux-line-badge').count() == 0,
                          '산도메니코 상품은 모두 고메 식품관(식품) 전용 · 카드 라인 배지 없음')
                else:
                    check('노르드 사운드 빈티지 진공관 오디오 세트' in page.locator('[data-testid="luxury-house-grid"]').inner_text()
                          and all(x == 'tech' for x in page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').evaluate_all("els => els.map(e => e.dataset.line)"))
                          and page.locator('[data-testid="luxury-house-grid"] .lux-line-badge').count() == 0,
                          '노르드 사운드 브랜드관: 하이엔드 오디오 전용 · 카드 라인 배지 없음')
                wait_toasts_clear(page)
                shot_z = os.path.join(SHOTS, shot_name)
                page.screenshot(path=shot_z)
                shots_to_verify.append(shot_z)
                page.locator('[data-testid="house-back-btn"]').click()
                page.wait_for_timeout(300)
                check(page.locator('[data-testid="boutique-screen"]').count() == 1, f'{hid}: 백화점 홈 복귀')

            # 명품 의류 상세 (lux9 5,200,000원 · 무료배송)
            open_luxury_detail(page, 'lux9')
            check('트위드 자켓' in page.inner_text('.luxury-title') and 'ATELIER NOIR' in page.inner_text('[data-testid="luxury-detail-house"]'), 'lux9 명품 트위드 자켓 · ATELIER NOIR 하우스 태그')
            check(page.inner_text('[data-testid="luxury-detail-subcat"]') == '트위드 자켓'
                  and '트위드 자켓 · 캐시미어 코트 · 드레스 · 니치 향수 · 18K 주얼리' in page.inner_text('[data-testid="luxury-detail-category"]'),
                  'lux9 상세: 상품 카테고리 칩 + 아틀리에 느와르 취급 카테고리 표시')
            check(page.locator('[data-testid="detail-add-cart-btn"]').count() == 0 and page.locator('.luxury-sheet [data-testid="checkout-btn"]').count() == 0, '백화점 상세: 장바구니 담기 버튼 없음(VIP 즉시 결제만)')
            check(page.get_attribute('[data-testid="luxury-final-price"]', 'data-value') == '5200000' and page.inner_text('[data-testid="luxury-shipping"]').startswith('0원'), 'lux9 5,200,000원 · 40만원 이상 무료배송')
            page.locator('.luxury-header [data-action="close-detail"]').click()
            layer_closed(page, 'detail-layer')
            page.wait_for_timeout(300)

            # 명품 배달비 10,000원 부과 (lux_food3 198,000원 < 400,000원)
            open_luxury_detail(page, 'lux_food3')
            check(page.inner_text('[data-testid="luxury-vip-price"]') == '198,000원', 'lux_food3 VIP 적용가 198,000원 (CLASSIC 0%)')
            check(page.inner_text('[data-testid="luxury-shipping"]') == '10,000원', '백화점 배달비 10,000원 자동 가산 (40만원 미만)')
            sg = page.inner_text('[data-testid="luxury-ship-guide"]').replace('\n', ' ')
            check('202,000원 더 담으면 무료배송' in sg and '배달비 10,000원' in sg, f'백화점 무료배송 안내: {sg}')
            check(page.get_attribute('[data-testid="luxury-final-price"]', 'data-value') == '208000', '백화점 총 결제금액 208,000원(상품 198,000 + 배달 10,000)')
            page.locator('[data-testid="vip-checkout-btn"]').click()
            page.wait_for_selector('#pay-layer.active [data-testid="vip-pay-sheet"]', timeout=5000)
            page.wait_for_timeout(310)
            vip_pay_txt = ' '.join(page.inner_text('[data-testid="vip-pay-sheet"]').split())
            for tok in ['상상페이 VIP 결제', '208,000원', '백화점 정가', '198,000원', '배달비', '10,000원', '202,000원 더 담으면 무료배송', '총 결제금액 (배송비 포함)']:
                check(tok in vip_pay_txt, f'VIP 결제창 표시: {tok}')
            wait_toasts_clear(page)
            shot_vip = os.path.join(SHOTS, '08-department-vip-checkout.png')
            page.screenshot(path=shot_vip)
            shots_to_verify.append(shot_vip)
            bal_before_vip = read_saved(page)['balance']
            page.click('[data-testid="vip-pay-confirm-btn"]')
            page.wait_for_selector('[data-testid="vip-pay-success"]', timeout=5000)
            page.wait_for_timeout(290)
            check(page.inner_text('[data-testid="vip-success-amount"]').replace(' ', '') == '208,000원', 'VIP 결제 완료 금액 208,000원(배달비 포함)')
            check(page.inner_text('[data-testid="vip-spent-after"]') == '198,000원', 'VIP 누적 실적은 상품가 198,000원 반영(배달비 제외)')
            check(header_wallet_aria(page) == f'상상페이 잔액 {bal_before_vip - 208000:,}원', '잔액 208,000원 차감(v26: 헤더 아이콘 aria-label)')
            saved = read_saved(page)
            vip_order = saved['orders'][0]
            check(vip_order['platform'] == 'dept' and vip_order['platformName'] == '메종 상상 백화점' and vip_order['isLuxury'] and vip_order['house'] == 'laduel' and vip_order['subcategory'] == '파티세리 케이크' and vip_order['houseZone'] == 'gourmet',
                  '백화점 주문 저장: dept · laduel 고메 브랜드 · 파티세리 케이크')
            check(vip_order['shipping'] == 10000 and vip_order['final'] == 208000 and vip_order['basePrice'] == 198000, f'백화점 주문 스냅샷 배달비 10,000 · 최종 208,000: {vip_order["shipping"]}/{vip_order["final"]}')
            check(page.locator('[data-testid="vip-pay-track-btn"]').count() == 1, '백화점 주문 화이트글러브 배송 지도 버튼 제공')
            page.click('[data-testid="vip-pay-success"] [data-action="close-all"]')
            layer_closed(page, 'pay-layer')
            layer_closed(page, 'detail-layer')
            page.wait_for_timeout(300)

            # ------------------------------------------------------------
            print('\n[10] 플랫폼별 분리 장바구니 · 수량 조절 · 배지 · 합산 결제 · 배달비')
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(320)
            # nava 장바구니에 p9 담기 (상세에서 풀마켓 선택 후 담기)
            open_product_detail(page, 'p9')
            page.locator('[data-testid="offer-row"][data-pid-test="nava"]').click()
            page.wait_for_timeout(230)
            check(page.inner_text('[data-testid="final-price"]') == '25,900원', 'p9 풀마켓 기본가 22,900 + 배달비 3,000 = 25,900원')
            check(page.locator('#detail-layer.active [data-testid="detail-summary"]').count() == 0
                  and page.locator('#detail-layer.active .summary-card').count() == 0
                  and '결제 금액 요약' not in page.inner_text('#detail-layer.active'),
                  'v20: p9 몰 판매 페이지에도 결제 금액 요약 카드 없음(최종가에 배달비 3,000원 포함 확인)')
            page.locator('[data-testid="detail-add-cart-btn"]').click()
            page.wait_for_timeout(280)
            check(page.locator('[data-testid="nav-cart"] .nav-badge').inner_text() == '1', '장바구니 담기 → 하단 🛒 장바구니 배지 1')
            close_detail(page)

            # v27: 번개전자 사진 카드는 담기 버튼이 없으므로 사진 클릭 → 판매 페이지에서 elec20 담기
            open_platform(page, 'lightning')
            check(page.locator('[data-testid="product-card"][data-id="elec20"] [data-testid="card-add-cart-btn"]').count() == 0,
                  'v27: 번개전자 사진 카드에는 담기 버튼 없음(사진만 표시)')
            page.locator('[data-testid="product-card"][data-id="elec20"] img').click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_timeout(280)
            page.locator('#detail-layer.active [data-testid="detail-add-cart-btn"]').click()
            page.wait_for_timeout(280)
            check(page.locator('[data-testid="nav-cart"] .nav-badge').inner_text() == '2', 'v27: 번개전자 사진(카드) 클릭 → 판매 페이지에서 elec20 담기 → 장바구니 배지 2')
            close_detail(page)

            page.locator('[data-testid="nav-cart"]').click()
            page.wait_for_timeout(270)
            check(page.locator('[data-testid="cart-screen"]').count() == 1, '🛒 장바구니 탭 화면 진입')
            tabs = page.locator('[data-testid="cart-platform-tab"]')
            check(tabs.count() == 6, '장바구니 플랫폼 서브탭 6개(새빵·풀마켓·타임픽·모노옷장·직구포트·번개전자)')
            check([tabs.nth(i).get_attribute('data-pid-test') for i in range(6)] == ['coupbang', 'nava', '12st', 'otsinsa', 'alibana', 'lightning'], '장바구니 서브탭 순서 확인')
            check(page.locator('[data-testid="cart-platform-tab"][data-pid-test="nava"] [data-testid="cart-platform-badge"]').inner_text() == '1'
                  and page.locator('[data-testid="cart-platform-tab"][data-pid-test="lightning"] [data-testid="cart-platform-badge"]').inner_text() == '1',
                  '플랫폼별 담긴 수량 배지: 풀마켓 1 · 번개전자 1')
            # 현재 선택은 마지막 담은 번개전자 → 번개전자 상품만 표시
            check(page.locator('[data-testid="cart-item"]').count() == 1 and page.locator('[data-testid="cart-item"]').first.get_attribute('data-id') == 'elec20', '현재 번개전자 장바구니에는 elec20만 표시(플랫폼 분리)')
            check(page.locator('[data-testid="cart-final-total"]').inner_text() == '390,000원' and page.locator('[data-testid="cart-shipping"]').inner_text() == '0원 (무료배송)', '번개전자 390,000원 · 100,000원 이상 무료배송')
            # 풀마켓 서브탭 → p9만 표시 + 배달비 3,000원
            page.locator('[data-testid="cart-platform-tab"][data-pid-test="nava"]').click()
            page.wait_for_timeout(320)
            check(page.locator('[data-testid="cart-item"]').count() == 1 and page.locator('[data-testid="cart-item"]').first.get_attribute('data-id') == 'p9', '풀마켓 서브탭에는 p9만 표시(합산/분리 확인)')
            check(page.locator('[data-testid="cart-base-total"]').inner_text() == '22,900원' and page.locator('[data-testid="cart-shipping"]').inner_text() == '3,000원'
                  and page.locator('[data-testid="cart-final-total"]').inner_text() == '25,900원', '풀마켓 장바구니: 22,900 + 배달비 3,000 = 25,900원')
            cg = page.inner_text('[data-testid="cart-ship-guide"]').replace('\n', ' ')
            check('17,100원 더 담으면 무료배송' in cg and '배달비 3,000원' in cg, f'장바구니 무료배송 안내: {cg}')
            # 수량 조절 +1 → 2개 45,800원 무료배송
            page.locator('[data-testid="cart-qty-plus"]').click()
            page.wait_for_timeout(260)
            check(page.inner_text('[data-testid="cart-qty"]') == '2' and page.locator('[data-testid="cart-base-total"]').inner_text() == '45,800원'
                  and page.locator('[data-testid="cart-shipping"]').inner_text() == '0원 (무료배송)' and page.locator('[data-testid="cart-final-total"]').inner_text() == '45,800원',
                  '수량 +1 → 2개 45,800원 · 40,000원 이상 무료배송 자동 전환')
            check('무료배송 기준 충족' in page.inner_text('[data-testid="cart-ship-guide"]'), '무료배송 기준 충족 안내')
            check(page.locator('[data-testid="cart-platform-tab"][data-pid-test="nava"] [data-testid="cart-platform-badge"]').inner_text() == '2'
                  and page.locator('[data-testid="nav-cart"] .nav-badge').inner_text() == '3', '수량 +1 → 풀마켓 배지 2 · 전체 장바구니 배지 3')
            # 수량 -1 → 1개 다시 배달비
            page.locator('[data-testid="cart-qty-minus"]').click()
            page.wait_for_timeout(240)
            check(page.inner_text('[data-testid="cart-qty"]') == '1' and page.locator('[data-testid="cart-shipping"]').inner_text() == '3,000원', '수량 -1 → 1개 3,000원 배달비 복귀')
            page.locator('[data-testid="cart-qty-plus"]').click()
            page.wait_for_timeout(240)
            check(page.inner_text('[data-testid="cart-qty"]') == '2' and page.locator('[data-testid="cart-shipping"]').inner_text() == '0원 (무료배송)', '수량 다시 +1 → 2개 무료배송')

            # 풀마켓 장바구니에 p1 추가 (상세에서 풀마켓 선택 후 담기)
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(320)
            open_product_detail(page, 'p1')
            page.locator('[data-testid="offer-row"][data-pid-test="nava"]').click()
            page.wait_for_timeout(230)
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '111200', 'p1 풀마켓 기본가 111,200원(쿠폰 미발급)')
            page.locator('[data-testid="detail-add-cart-btn"]').click()
            page.wait_for_timeout(260)
            check(page.locator('[data-testid="nav-cart"] .nav-badge').inner_text() == '4', 'p1 풀마켓 담기 → 전체 장바구니 배지 4(풀마켓 3 + 번개전자 1)')
            close_detail(page)

            page.locator('[data-testid="nav-cart"]').click()
            page.wait_for_timeout(360)
            # addToCart가 cartPlatform= nava로 설정 → 풀마켓 선택 상태
            check(page.locator('[data-testid="cart-item"]').count() == 2, '풀마켓 장바구니 2종(p9×2, p1×1) 합산 표시')
            check(page.locator('[data-testid="cart-base-total"]').inner_text() == '157,000원' and page.locator('[data-testid="cart-shipping"]').inner_text() == '0원 (무료배송)' and page.locator('[data-testid="cart-final-total"]').inner_text() == '157,000원',
                  '풀마켓 합산: 45,800 + 111,200 = 157,000원 무료배송')
            check(page.locator('[data-testid="cart-event-link"]').count() == 1, '미발급 쿠폰 안내: 이벤트 페이지에서 쿠폰 받기 링크 표시')
            wait_toasts_clear(page)
            shot_cart = os.path.join(SHOTS, '16-cart-platforms.png')
            page.screenshot(path=shot_cart)
            shots_to_verify.append(shot_cart)

            page.locator('[data-testid="cart-checkout-btn"]').click()
            page.wait_for_selector('#pay-layer.active [data-testid="cart-pay-sheet"]', timeout=5000)
            page.wait_for_timeout(290)
            check(page.inner_text('[data-testid="cart-pay-amount"]') == '157,000원' and page.locator('[data-testid="cart-pay-breakdown"] .cart-pay-item').count() == 2, '장바구니 합산 결제창: 157,000원 · 2종 항목')
            check(page.locator('[data-testid="cart-pay-shipping"]').inner_text() == '0원 (무료배송)' and page.locator('[data-testid="cart-pay-free-ship-guide"]').count() == 0, '합산 결제창: 40,000원 기준 충족으로 무료배송')
            wait_toasts_clear(page)
            shot_cartpay = os.path.join(SHOTS, '17-cart-checkout.png')
            page.screenshot(path=shot_cartpay)
            shots_to_verify.append(shot_cartpay)
            bal_before_cart = read_saved(page)['balance']
            page.locator('[data-testid="cart-pay-confirm-btn"]').click()
            page.wait_for_selector('[data-testid="cart-pay-success"]', timeout=5000)
            page.wait_for_timeout(290)
            check(page.inner_text('[data-testid="cart-success-amount"]') == '157,000원', '장바구니 합산 결제 완료 금액 157,000원')
            check(header_wallet_aria(page) == f'상상페이 잔액 {bal_before_cart - 157000:,}원', '잔액 157,000원 차감(v26: 헤더 아이콘 aria-label)')
            saved = read_saved(page)
            cart_order = saved['orders'][0]
            check(cart_order.get('isCartOrder') and cart_order['platform'] == 'nava' and cart_order['platformName'] == '풀마켓', '합산 주문 저장: 풀마켓 장바구니 주문')
            check(len(cart_order['cartItems']) == 2 and cart_order['cartItems'][0]['qty'] == 2 and cart_order['final'] == 157000 and cart_order['shipping'] == 0,
                  f'합산 주문 스냅샷: 2종 · p9×2 · 최종 157,000 · 배송 0')
            check(len(saved['cart'].get('nava', [])) == 0 and len(saved['cart'].get('lightning', [])) == 1, '합산 결제 후 풀마켓 장바구니만 비움 · 번개전자 장바구니는 그대로')
            check(page.locator('[data-testid="nav-cart"] .nav-badge').inner_text() == '1', '결제 후 하단 장바구니 배지 1(번개전자 elec20 유지)')
            page.locator('[data-testid="cart-go-orders-btn"]').click()
            layer_closed(page, 'pay-layer')
            page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
            page.wait_for_timeout(290)
            order_txt = page.locator('[data-testid="order-card"]').first.inner_text()
            check('풀마켓' in order_txt and '장바구니 합산' in order_txt and '157,000원' in order_txt and '바삭팩토리 프로틴칩 × 2' in order_txt and '아우라랩스 무선헤드폰 × 1' in order_txt,
                  '주문내역 카드·영수증에 장바구니 합산 2종 항목 표시')

            # ------------------------------------------------------------
            print('\n[11] 단일 결제 · 상상페이 · 국내/해외 배송 지도')
            # p9 단일 결제 (배달비 3,000원 포함)
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(320)
            open_product_detail(page, 'p9')
            page.locator('[data-testid="offer-row"][data-pid-test="nava"]').click()
            page.wait_for_timeout(230)
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '25900', 'p9 상세 최종가 25,900원(배달비 3,000 포함)')
            page.click('[data-testid="checkout-btn"]')
            page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
            page.wait_for_timeout(300)
            pay_txt = ' '.join(page.inner_text('[data-testid="pay-sheet"]').split())
            for tok in ['25,900원', '몰 기본가 (풀마켓)', '22,900원', '배달비', '3,000원', '17,100원 더 담으면 무료배송']:
                check(tok in pay_txt, f'상상페이 결제창(배달비 포함): {tok}')
            check(page.locator('#pay-layer [data-discount-row="total"]').count() == 0 and '총 할인' not in pay_txt,
                  'v37: 쿠폰 0장 결제창 — 빈 할인 합계 줄 없음')
            wait_toasts_clear(page)
            shot_pay = os.path.join(SHOTS, '03-sangssangpay.png')
            page.screenshot(path=shot_pay)
            shots_to_verify.append(shot_pay)
            bal_before_p9 = read_saved(page)['balance']
            page.click('[data-testid="pay-confirm-btn"]')
            page.wait_for_selector('[data-testid="pay-success"]', timeout=5000)
            page.wait_for_timeout(270)
            check(page.inner_text('[data-testid="success-amount"]') == '25,900원', 'p9 결제 완료 25,900원')
            check(header_wallet_aria(page) == f'상상페이 잔액 {bal_before_p9 - 25900:,}원', 'p9 결제 잔액 차감(v26: 헤더 아이콘 aria-label)')
            saved = read_saved(page)
            p9_order = saved['orders'][0]
            check(p9_order['platform'] == 'nava' and p9_order['final'] == 25900 and p9_order['basePrice'] == 22900 and p9_order['shipping'] == 3000 and p9_order['discounts'] == 0,
                  f'p9 주문 스냅샷: 기본 22,900 + 배송 3,000 = 25,900 · 할인 0: {p9_order}')
            wait_toasts_clear(page)
            page.click('[data-testid="pay-track-btn"]')
            page.wait_for_selector('#interstitial-layer.active [data-testid="interstitial-ad-modal"]', timeout=5000)
            check(page.get_attribute('[data-testid="interstitial-ad-modal"]', 'data-cooldown-ms') == '180000', 'v10: 결제 완료 후 배송 추적 전환 → 전면 광고 1회 표시 (180초 쿨타임)')
            check('닫기 (X)' in page.inner_text('[data-testid="interstitial-close"]'), 'v10: 전면 광고 우측 상단 닫기 (X) 버튼')
            page.click('[data-testid="interstitial-close"]')
            layer_closed(page, 'interstitial-layer')
            page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            page.wait_for_timeout(610)
            check(page.locator('#track-map.leaflet-container').count() == 1 and page.get_attribute('[data-testid="track-sheet"]', 'data-route-type') == 'domestic', 'p9 주문 실시간 배송 지도: 국내 배송 루트')
            check(page.locator('[data-testid="track-timeline-item"]').count() == 5 and page.locator('[data-testid="track-node-marker"]').count() == 5, '국내 배송 5단계 타임라인·경유지 마커')
            check('OSRM 실도로 라우팅' in page.inner_text('[data-testid="track-source"]'), f'배송 경로 출처: {page.inner_text("[data-testid=\"track-source\"]")}')
            page.wait_for_function("document.querySelectorAll('#track-map .leaflet-overlay-pane path').length >= 2", timeout=8000)
            check(page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'truck', '국내 배송 트럭(🚚) 마커')
            for _ in range(5):
                if page.get_attribute('[data-testid="delivery-marker"]', 'data-leg') == '2':
                    break
                skip_leg_via_ad(page)
            check(page.get_attribute('[data-testid="delivery-marker"]', 'data-leg') == '2', 'v29: 다음 구간 (광고) 시청 완료로 3번째 구간 진입')
            pos1 = (page.get_attribute('[data-testid="delivery-marker"]', 'data-lat'), page.get_attribute('[data-testid="delivery-marker"]', 'data-lon'))
            page.wait_for_timeout(430)
            pos2 = (page.get_attribute('[data-testid="delivery-marker"]', 'data-lat'), page.get_attribute('[data-testid="delivery-marker"]', 'data-lon'))
            check(pos1 != pos2, '마커가 도로 위를 따라 실시간 이동')
            wait_toasts_clear(page)
            shot_dom = os.path.join(SHOTS, '05-delivery-domestic.png')
            page.screenshot(path=shot_dom)
            shots_to_verify.append(shot_dom)
            for _ in range(6):
                if '도착 완료' in page.inner_text('[data-testid="track-leg-label"]'):
                    break
                skip_leg_via_ad(page)
            check('도착 완료' in page.inner_text('[data-testid="track-leg-label"]') and page.inner_text('[data-testid="track-progress-pct"]') == '100%', '국내 배송 최종 도착 100%')
            page.click('.track-header [data-action="close-track"]')
            layer_closed(page, 'track-layer')
            page.wait_for_timeout(290)

            # p1 단일 결제 (새빵 11월 빅세일 쿠폰 수동 조합: 브랜드 10,000 + 중복 5,000 + 카드 5,000 = 20,000 → 89,000원)
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(320)
            open_product_detail(page, 'p1')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '89000', 'p1 수동 조합 쿠폰 적용 최종가 89,000원')
            check(page.get_attribute('[data-testid="combo-feedback"]', 'data-max-hit') == 'true', 'p1 상세: 최대 할인 조합 달성 상태 유지')
            page.click('[data-testid="checkout-btn"]')
            page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
            page.wait_for_timeout(300)
            p1_pay_txt = ' '.join(page.inner_text('[data-testid="pay-sheet"]').split())
            for tok in ['89,000원', '아우라랩스 무선헤드폰 · 새빵', '109,000원', '아우라랩스 전용 12% 쿠폰', '-10,000원', '빅세일 중복 가능 7% 추가 쿠폰', '상상카드 5% 즉시할인', '총 할인 합계', '-20,000원', '0원 (무료배송)']:
                check(tok in p1_pay_txt, f'p1 결제창 표시: {tok}')
            check(page.locator('#pay-layer [data-discount-row="total"]').count() == 1 and page.inner_text('#pay-layer [data-testid="pay-discount-total"]') == '-20,000원',
                  'v37: 쿠폰 3장 결제창 — 구분선 + 총 할인 합계 소계 -20,000원')
            bal_before_p1 = read_saved(page)['balance']
            page.click('[data-testid="pay-confirm-btn"]')
            page.wait_for_selector('[data-testid="pay-success"]', timeout=5000)
            page.wait_for_timeout(270)
            check(page.inner_text('[data-testid="success-amount"]') == '89,000원', 'p1 결제 완료 89,000원')
            p1_order = read_saved(page)['orders'][0]
            check(p1_order['platform'] == 'coupbang' and p1_order['final'] == 89000 and p1_order['discounts'] == 20000 and len(p1_order['discountLines']) == 3 and p1_order['shipping'] == 0 and p1_order['msrp'] == 159000,
                  'p1 주문 스냅샷: 새빵 · 쿠폰 3줄 -20,000 · 최종 89,000 · 무료배송')
            check(read_saved(page)['balance'] == bal_before_p1 - 89000, 'p1 결제 잔액 차감')
            page.click('[data-testid="pay-success"] [data-testid="go-orders-btn"]')
            layer_closed(page, 'pay-layer')
            layer_closed(page, 'detail-layer')
            page.wait_for_timeout(350)

            # p3 해외 직배송(직구포트) 단일 결제 + 항공 궤적
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(320)
            open_product_detail(page, 'p3')
            page.locator('[data-testid="offer-row"][data-pid-test="alibana"]').click()
            page.wait_for_timeout(230)
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '92100', 'p3 직구포트 최종가 92,100원(기본 92,100 · 40,000원 이상 무료배송)')
            check(page.locator('#detail-layer [data-testid="overseas-notice"]').count() == 1 and '해외직구' in page.inner_text('#detail-layer [data-testid="overseas-notice"]') and '통관' in page.inner_text('#detail-layer [data-testid="overseas-notice"]'),
                  'v33: 직구포트 상품 상세 — 해외직구 안내 카드(항공 직배송·인천공항 통관) 표시')
            page.click('[data-testid="checkout-btn"]')
            page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
            page.wait_for_timeout(270)
            check('92,100원' in page.inner_text('[data-testid="pay-sheet"]') and '직구포트' in page.inner_text('[data-testid="pay-sheet"]'), 'p3 직구포트 결제창 92,100원')
            bal_before_p3 = read_saved(page)['balance']
            page.click('[data-testid="pay-confirm-btn"]')
            page.wait_for_selector('[data-testid="pay-success"]', timeout=5000)
            page.wait_for_timeout(360)
            check(page.inner_text('[data-testid="success-amount"]') == '92,100원' and read_saved(page)['balance'] == bal_before_p3 - 92100, 'p3 결제 완료·잔액 차감')
            wait_toasts_clear(page)
            page.click('[data-testid="pay-track-btn"]')
            page.wait_for_timeout(180)
            check(page.locator('#interstitial-layer.active').count() == 0, 'v10: 180초 쿨타임 중에는 전면 광고 없이 바로 배송 지도로 이동')
            page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            page.wait_for_timeout(610)
            check(page.get_attribute('[data-testid="track-sheet"]', 'data-route-type') == 'overseas' and '해외 직배송' in page.inner_text('[data-testid="track-type"]'), 'p3 직구포트 주문: 해외 직배송 루트')
            ov_nodes = page.locator('[data-testid="track-timeline-item"] .tn-body strong').all_inner_texts()
            check(len(ov_nodes) == 6 and '인천국제공항 (ICN)' in ov_nodes and ov_nodes[-1] == FIXTURE_ADDRESS_TEXT, f'해외 직배송 6거점 타임라인: {ov_nodes}')
            for _ in range(4):
                if page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'plane':
                    break
                skip_leg_via_ad(page)
            check(page.get_attribute('[data-testid="delivery-marker"]', 'data-mode') == 'plane' and page.inner_text('[data-testid="track-mode-icon"]').strip() == '✈️', '출발 공항 출발 → 마커 비행기(✈️) 전환')
            check('비행 중' in page.inner_text('[data-testid="track-leg-label"]'), '항공 구간 안내 문구')
            # v23: 1x 이동 속도가 기존의 0.05배로 느려져 5x로 전환한 뒤 비행 구간 진행 확인
            page.click('[data-testid="track-speed-5"]')
            page.wait_for_timeout(150)
            page.wait_for_function("() => { const m = document.querySelector('[data-testid=\"delivery-marker\"]'); return m && Number(m.dataset.progress) > 0.15 && Number(m.dataset.progress) < 0.9; }", timeout=45000)
            wait_toasts_clear(page)
            shot_ov = os.path.join(SHOTS, '06-delivery-overseas.png')
            page.screenshot(path=shot_ov)
            shots_to_verify.append(shot_ov)
            page.click('.track-header [data-action="close-track"]')
            layer_closed(page, 'track-layer')
            page.wait_for_timeout(290)
            check(read_saved(page)['orders'][0]['platform'] == 'alibana' and read_saved(page)['orders'][0]['final'] == 92100, 'p3 해외 주문 저장 확인')

            # ------------------------------------------------------------
            print('\n[12] 월급·지갑 · 급여명세서 · 직업 변경 · 새로고침 영속성 · 잔액 부족')
            open_my_account(page)
            page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
            page.wait_for_timeout(290)
            check(page.inner_text('[data-testid="net-salary"]') == '1,650,000원' and page.inner_text('[data-testid="gross-salary"]') == '1,650,000원'
                  and page.locator('[data-testid="deduction-item"]').count() == 0 and '세후 근로소득에서 월세·주거비를 뺀 평균 가처분 소득' in page.inner_text('[data-testid="payslip"]'),
                  'v34 급여명세서: 커리어 Lv.1 월급 1,650,000원(세후·월세 제외 평균) · 공제 항목 0')
            check(page.inner_text('[data-testid="disclaimer"]') == '본 앱의 모든 쇼핑몰·브랜드·결제는 가상 시뮬레이션입니다.',
                  'v17: 가상 시뮬레이션 고지 문구는 월급·지갑 탭 하단에 1회 표시')
            meta_txt = page.inner_text('[data-testid="catalog-meta"]')
            # v31: 하드코딩 날짜 대신 페이지의 카탈로그 메타(updatedAt/weekLabel/note)와 동적 대조
            catalog_meta = page.evaluate("() => ({ weekLabel: IS.CATALOG_META.weekLabel, updatedAt: IS.CATALOG_META.updatedAt, note: IS.CATALOG_META.note })")
            check(f"{catalog_meta['weekLabel']} 카탈로그" in meta_txt and catalog_meta['note'] in meta_txt and f"{catalog_meta['updatedAt']} 업데이트" in meta_txt,
                  f'v17: 카탈로그 메타는 월급·지갑 탭 정보란에 표시: {meta_txt!r}')
            meta_overflow = page.evaluate("() => { const w = document.querySelector('[data-testid=\"catalog-meta\"] .catalog-week'); const n = document.querySelector('[data-testid=\"catalog-meta\"] .catalog-note'); return Math.max(w.scrollWidth - w.clientWidth, n.scrollWidth - n.clientWidth); }")
            check(meta_overflow <= 1, f'카탈로그 문구 잘림 없음 (overflow={meta_overflow}px)')
            check(page.locator('[data-testid="receive-salary-btn"]').inner_text().startswith('💸 이번 달 월급 받기'), 'v30: 월급은 한 달에 한 번 — 이번 달 월급 받기 버튼')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(250)
            shot_salary = os.path.join(SHOTS, '04-salary-payslip.png')
            page.screenshot(path=shot_salary)
            shots_to_verify.append(shot_salary)
            bal_before_salary = read_saved(page)['balance']
            page.click('[data-testid="receive-salary-btn"]')
            page.wait_for_timeout(350)
            check(read_saved(page)['balance'] == bal_before_salary + 1650000 and read_saved(page)['month'] == 2, 'v34: 이번 달 월급 받기 → 잔액 +1,650,000원(Lv.1 세후·월세 제외 월급) · 2개월차')
            check(page.get_attribute('[data-testid="receive-salary-btn"]', 'disabled') is not None
                  and page.inner_text('[data-testid="receive-salary-btn"]') == '✅ 이번 달 월급 지급 완료',
                  'v30: 월급은 한 달에 한 번만 — 수령 후 이번 달 월급 지급 완료로 비활성')
            career_month = page.evaluate("JSON.parse(localStorage.getItem('careerState')).lastMonthlyPayMonth")
            check(isinstance(career_month, str) and len(career_month) == 7 and career_month[4] == '-', f'v30: lastMonthlyPayMonth(YYYY-MM) 저장: {career_month}')
            check(page.locator('[data-testid="change-job-btn"], [data-testid="job-option"], [data-testid="job-modal"]').count() == 0,
                  'v30: 자유 직업 선택 UI 완전 제거(직업 바꾸기 버튼·직업 모달 0)')
            check(page.inner_text('[data-testid="job-name"]').startswith('건설 막노동') and page.inner_text('[data-testid="job-level-badge"]') == 'Lv.1',
                  'v30: 직업은 출근 레벨업으로만 상승 — 현재 Lv.1 건설 막노동')

            # 새로고침 영속성
            wait_toasts_clear(page)
            page.reload(wait_until='load')
            page.wait_for_selector('[data-testid="product-grid"]', timeout=6000)
            page.wait_for_timeout(400)
            check(page.locator('#job-layer.active').count() == 0, '새로고침 후 온보딩 모달 재등장 없음')
            check(page.locator('[data-testid="product-card"]').count() == 130, '새로고침 후 생성 상품 포함 130종 유지')
            cart_badge_after_reload = page.locator('[data-testid="nav-cart"] .nav-badge').inner_text()
            open_my_orders(page)
            my_orders_count_after_reload = page.inner_text('[data-testid="orders-count"]')
            check(cart_badge_after_reload == '1' and my_orders_count_after_reload.startswith('5건') and page.locator('[data-testid="order-card"]').count() == 5,
                  f'v39: 새로고침 후 장바구니 배지 1 · 마이쇼핑 주문내역 섹션 5건(주문 카드 5) 유지: {my_orders_count_after_reload!r}')
            saved = read_saved(page)
            check(len(saved['orders']) == 5 and len(saved['generated']) == 1 and saved['month'] == 2 and saved['eventMonth'] == 11 and len(saved['claimedCoupons']) == 6,
                  '새로고침 후 주문 5 · 생성 상품 1 · 2개월차 · 이벤트 11월 · 발급 쿠폰 6건 유지')
            check(saved.get('couponPicks', {}).get('coupbang|p1', {}).get('base') == 'coupbang-11-brand' or saved.get('couponPicks', {}).get('coupbang|p1', {}).get('base') == 'coupbang-11-category',
                  f"수동 선택 상태(couponPicks)도 새로고침 후 유지: {saved.get('couponPicks', {}).get('coupbang|p1')}")

            # 잔액 부족 시 결제 차단
            page.evaluate("""() => {
                const s = JSON.parse(localStorage.getItem('imaginary-shopping-v1'));
                s.balance = 1000;
                localStorage.setItem('imaginary-shopping-v1', JSON.stringify(s));
            }""")
            page.reload(wait_until='load')
            page.wait_for_selector('[data-testid="product-grid"]', timeout=6000)
            page.wait_for_timeout(320)
            check(header_wallet_aria(page) == '상상페이 잔액 1,000원', '잔액 1,000원 상태로 재진입(v26: 헤더 아이콘 aria-label)')
            open_product_detail(page, 'p1')
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '89000', '상세 최종가 89,000원')
            page.click('[data-testid="checkout-btn"]')
            page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
            page.wait_for_timeout(350)
            check(page.locator('[data-testid="pay-insufficient"]').count() == 1 and '잔액이 88,000원 부족해요' in page.inner_text('[data-testid="pay-sheet"]'), '잔액 부족 경고(88,000원 부족) 표시')
            check(page.inner_text('[data-testid="pay-confirm-btn"]') == '잔액 부족 · 월급 받으러 가기', '결제 버튼이 월급 받으러 가기로 전환')
            page.click('[data-testid="pay-confirm-btn"]')
            page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
            layer_closed(page, 'pay-layer')
            layer_closed(page, 'detail-layer')
            page.wait_for_timeout(350)
            saved = read_saved(page)
            check(saved['balance'] == 1000 and len(saved['orders']) == 5, '결제 차단: 잔액 1,000원 유지 · 주문 5건 그대로')
            # v30: 구버전 광고 월급(+500,000원) 버튼이 사라져 이후 결제 테스트 자금이 부족하므로 테스트 픽스처로 잔액만 보충(앱 기능 아님)
            page.evaluate("""() => { const k = 'imaginary-shopping-v1'; const s = JSON.parse(localStorage.getItem(k)); s.balance = 501000; localStorage.setItem(k, JSON.stringify(s)); }""")
            page.reload(wait_until='load')
            wait_app_ready(page)
            check(read_saved(page)['balance'] == 501000, f"v30: 이후 결제 테스트용 잔액 픽스처 보충 → {read_saved(page)['balance']:,}원")

            # ------------------------------------------------------------
            print('\n[12b] v11: 장바구니 수동 쿠폰 조합 · 발급 즉시 동기화 · maxDiscount 클램핑 · 배무료 기준 일관성')
            # 타임픽 · 11월 빅세일 기준: p9(식품·바삭팩토리) 타임픽 23,400원을 장바구니에 담기
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(320)
            open_product_detail(page, 'p9')
            page.locator('[data-testid="offer-row"][data-pid-test="12st"]').click(); page.wait_for_timeout(230)
            check(page.get_attribute('[data-testid="final-price"]', 'data-value') == '26400', 'p9 타임픽 기본가 23,400 + 배달비 3,000 = 26,400원')
            page.locator('[data-testid="detail-add-cart-btn"]').click(); page.wait_for_timeout(260)
            close_detail(page)
            page.locator('[data-testid="nav-cart"]').click(); page.wait_for_timeout(350)
            check(page.locator('[data-testid="cart-platform-tab"].active').get_attribute('data-pid-test') == '12st', '장바구니: 마지막 담은 타임픽 서브탭 활성')
            check(page.inner_text('[data-testid="cart-base-total"]') == '23,400원' and page.inner_text('[data-testid="cart-shipping"]') == '3,000원' and page.inner_text('[data-testid="cart-final-total"]') == '26,400원',
                  '장바구니 p9×1: 기본 23,400 + 배달비 3,000 = 26,400원 (쿠폰 미적용 기본)')
            check(page.locator('[data-testid="cart-discount-total"]').count() == 0, '수동 쿠폰 기본 상태: 할인 행 없음')
            ev_link_txt = page.inner_text('[data-testid="cart-event-link"]')
            check('타임픽 이벤트 페이지에서 쿠폰 받기 →' in ev_link_txt and '6장 미발급' in ev_link_txt, f'장바구니 이벤트 페이지 이동 링크: {ev_link_txt}')
            # 상품 행 쿠폰 선택기 열기 — 미발급 6장 실시간 표시
            page.locator('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-coupon-toggle"]').click(); page.wait_for_timeout(250)
            check(page.locator('[data-testid="cart-coupon-panel"]').count() == 1 and page.locator('[data-testid="cart-coupon-panel"] [data-testid="locked-coupon"]').count() == 6
                  and page.locator('[data-testid="cart-coupon-claim-btn"]').count() == 6,
                  '장바구니 상품 행 쿠폰 패널: 미발급 6장 + 받기 버튼 6개 실시간 표시')
            # 장바구니 안에서 바로 발급 → 즉시 재렌더링(패널 유지)
            page.locator('[data-testid="cart-coupon-panel"] [data-testid="locked-coupon"][data-coupon-kind="stack"] [data-testid="cart-coupon-claim-btn"]').click()
            page.wait_for_timeout(300)
            check(page.locator('[data-testid="cart-coupon-panel"]').count() == 1 and page.locator('[data-testid="cart-coupon-panel"] [data-testid="locked-coupon"]').count() == 5
                  and page.locator('[data-testid="cart-coupon-panel"] [data-testid="coupon-item"][data-kind="stack"]').count() == 1,
                  '장바구니 내 발급 즉시: 패널 유지 · 잠금 6→5 · 중복 슬롯 쿠폰 활성')
            saved_claim12 = read_saved(page).get('claimedCoupons', {})
            check(saved_claim12.get('12st-11-stack') is True, '장바구니에서 받은 쿠폰이 localStorage에 즉시 저장')
            check(page.inner_text('[data-testid="cart-final-total"]') == '26,400원', '발급만 한 상태에서는 자동 적용되지 않음(수동 선택 유지)')
            page.locator('[data-testid="cart-coupon-panel"] [data-testid="coupon-item"][data-kind="stack"]').click(); page.wait_for_timeout(260)
            check(page.locator('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-line-discount"]').inner_text() == '-1,630원'
                  and page.locator('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-line-total"]').inner_text() == '21,770원'
                  and page.locator('[data-testid="cart-discount-total"]').count() == 0
                  and page.locator('[data-testid="cart-summary"] [data-testid="cart-discount-line"]').count() == 1
                  and page.inner_text('[data-testid="cart-summary"]').count('-1,630원') == 1,
                  'v37: 쿠폰 1장 장바구니 — 개별 쿠폰 줄만 표시(중복 합계 줄 숨김 · 단일 쿠폰 줄 1회) · 라인 합계 21,770원 즉시 갱신')
            check(page.inner_text('[data-testid="cart-shipping"]') == '3,000원' and page.inner_text('[data-testid="cart-final-total"]') == '24,770원',
                  '무료배송 기준은 쿠폰 할인 전 금액: 할인 후 21,770원이어도 배달비 3,000원 유지 · 최종 24,770원')
            sg = page.inner_text('[data-testid="cart-ship-guide"]').replace('\n', ' ')
            check('16,600원 더 담으면 무료배송' in sg and '쿠폰 할인 전 금액 기준' in sg, f'무료배송 잔액도 할인 전 23,400 기준 16,600원: {sg}')
            # 카테고리(리빙)·플랫폼(최소 30,000) 조건 차단 사유가 장바구니에서도 즉시 표시
            page.locator('[data-testid="cart-coupon-panel"] [data-testid="locked-coupon"][data-coupon-kind="category"] [data-testid="cart-coupon-claim-btn"]').click(); page.wait_for_timeout(260)
            page.locator('[data-testid="cart-coupon-panel"] [data-testid="locked-coupon"][data-coupon-kind="platform"] [data-testid="cart-coupon-claim-btn"]').click(); page.wait_for_timeout(260)
            cat_dis = page.locator('[data-testid="cart-coupon-panel"] [data-testid="coupon-item"][data-kind="category"]')
            plat_dis = page.locator('[data-testid="cart-coupon-panel"] [data-testid="coupon-item"][data-kind="platform"]')
            check(cat_dis.get_attribute('data-applicable') == 'false' and cat_dis.is_disabled() and '리빙 전용' in cat_dis.inner_text()
                  and plat_dis.get_attribute('data-applicable') == 'false' and plat_dis.is_disabled() and '최소 30,000원 이상' in plat_dis.inner_text(),
                  '장바구니 패널에도 조건 미달 쿠폰 비활성 + 사유(리빙 전용 · 최소 30,000원 이상) 실시간 표시')
            # 카드 쿠폰 발급 + 선택 → p9 최대 조합 달성
            page.locator('[data-testid="cart-coupon-panel"] [data-testid="locked-coupon"][data-coupon-kind="card"] [data-testid="cart-coupon-claim-btn"]').click(); page.wait_for_timeout(260)
            page.locator('[data-testid="cart-coupon-panel"] [data-testid="coupon-item"][data-kind="card"]').click(); page.wait_for_timeout(260)
            check(page.inner_text('[data-testid="cart-discount-total"]') == '-3,260원' and page.inner_text('[data-testid="cart-final-total"]') == '23,140원',
                  '카드 7% 쿠폰(최대 5,000) 선택 → 총 할인 3,260원 · 최종 23,140원 즉시 갱신')
            check(page.get_attribute('[data-testid="cart-coupon-panel"] [data-testid="combo-feedback"]', 'data-max-hit') == 'true'
                  and '최대 할인 조합 달성' in page.inner_text('[data-testid="cart-coupon-panel"] [data-testid="combo-feedback"]')
                  and '🏆 최대 할인' in page.inner_text('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-coupon-toggle"]'),
                  '장바구니에서도 최대 할인 조합 달성 배지 표시')
            # p3(테크·키위랩스) 추가 → 타임픽 장바구니 2종
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(320)
            open_product_detail(page, 'p3')
            page.locator('[data-testid="offer-row"][data-pid-test="12st"]').click(); page.wait_for_timeout(230)
            p3_12_price = int(page.get_attribute('[data-testid="final-price"]', 'data-value'))
            check(p3_12_price == 89000, f'p3 타임픽 기본가 89,000원(무료배송): {p3_12_price}')
            page.locator('[data-testid="detail-add-cart-btn"]').click(); page.wait_for_timeout(260)
            close_detail(page)
            page.locator('[data-testid="nav-cart"]').click(); page.wait_for_timeout(350)
            check(page.locator('[data-testid="cart-item"]').count() == 2 and page.inner_text('[data-testid="cart-base-total"]') == '112,400원'
                  and page.inner_text('[data-testid="cart-discount-total"]') == '-3,260원' and page.inner_text('[data-testid="cart-shipping"]') == '0원 (무료배송)'
                  and page.inner_text('[data-testid="cart-final-total"]') == '109,140원',
                  '타임픽 2종 합산: 23,400+89,000=112,400 · p9 선택 할인 -3,260 유지 · 40,000 이상 무료배송 · 최종 109,140원')
            check('무료배송 기준 충족' in page.inner_text('[data-testid="cart-ship-guide"]').replace('\n', ' '), '합산 112,400원(할인 전) 기준 무료배송 충족 안내')
            # 장바구니 → 이벤트 페이지(돌아가기 바) → 전체 발급 → 장바구니 복귀 시 100% 동기화
            page.locator('[data-testid="cart-event-link"]').click(); page.wait_for_timeout(270)
            check(page.locator('[data-testid="event-page"]').count() == 1 and page.get_attribute('#app', 'data-platform') == '12st'
                  and page.locator('[data-testid="event-from-cart-bar"]').count() == 1 and page.locator('[data-testid="event-back-to-cart-btn"]').count() == 1,
                  '장바구니에서 이벤트 페이지 이동: 타임픽 이벤트 + 장바구니 복귀 바 표시')
            check(page.inner_text('[data-testid="event-claim-count"]') == '4/6 발급', '장바구니에서 받은 4장이 이벤트 페이지에도 즉시 반영(4/6)')
            page.locator('[data-testid="coupon-claim-all-btn"]').click(); page.wait_for_timeout(320)
            check(page.inner_text('[data-testid="event-claim-count"]') == '6/6 발급', '이벤트 페이지에서 남은 2장 전체 발급 → 6/6')
            page.locator('[data-testid="event-back-to-cart-btn"]').click(); page.wait_for_timeout(350)
            check(page.locator('[data-testid="cart-screen"]').count() == 1 and page.locator('[data-testid="cart-platform-tab"].active').get_attribute('data-pid-test') == '12st'
                  and page.inner_text('[data-testid="cart-final-total"]') == '109,140원',
                  '장바구니로 복귀: 타임픽 탭 유지 · 선택 조합·금액 그대로(109,140원)')
            check('발급 완료 ✓' in page.inner_text('[data-testid="cart-event-link"]'), '장바구니 이벤트 링크에도 6장 발급 완료 즉시 반영')
            page.locator('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-coupon-toggle"]').click(); page.wait_for_timeout(250)
            check(page.locator('[data-testid="cart-coupon-panel"] [data-testid="locked-coupon"]').count() == 0
                  and page.locator('[data-testid="cart-coupon-panel"] [data-testid="coupon-item"]').count() == 6
                  and page.locator('[data-testid="cart-coupon-panel"] [data-testid="coupon-item"][data-applicable="false"]').count() == 4,
                  '이벤트 페이지 발급 직후 쿠폰 패널 재오픈: 잠금 0 → 쿠폰 6장(비활성 4·적용 가능 2) 100% 동기화')
            # p3 상품 행 쿠폰 패널: 플랫폼 10%(8,900) + 중복 5,000 + 카드 5,000 = 18,900 최대 조합
            page.locator('[data-testid="cart-item"][data-id="p3"] [data-testid="cart-coupon-toggle"]').click(); page.wait_for_timeout(250)
            p3_panel = page.locator('[data-testid="cart-item"][data-id="p3"] [data-testid="cart-coupon-panel"]')
            check(p3_panel.locator('[data-testid="coupon-item"][data-kind="brand"]').get_attribute('data-amount') == '5000'
                  and p3_panel.locator('[data-testid="coupon-item"][data-kind="platform"]').get_attribute('data-amount') == '8900',
                  'p3 브랜드 12%(10,680→최대 5,000 클램핑) · 플랫폼 10%(8,900) 금액 표시')
            p3_panel.locator('[data-testid="coupon-item"][data-kind="platform"]').click(); page.wait_for_timeout(220)
            p3_panel.locator('[data-testid="coupon-item"][data-kind="stack"]').click(); page.wait_for_timeout(220)
            p3_panel.locator('[data-testid="coupon-item"][data-kind="card"]').click(); page.wait_for_timeout(250)
            check(p3_panel.locator('[data-testid="combo-feedback"]').get_attribute('data-max-hit') == 'true'
                  and p3_panel.locator('[data-testid="combo-feedback"]').get_attribute('data-max') == '18900',
                  'p3 최대 조합(-18,900원) 달성: 플랫폼 8,900 + 중복 5,000 + 카드 5,000')
            check(page.inner_text('[data-testid="cart-discount-total"]') == '-22,160원' and page.inner_text('[data-testid="cart-final-total"]') == '90,240원',
                  '2종 선택 합산 할인 -22,160원 · 최종 90,240원 즉시 갱신')
            # 수량 +1 → 라인 금액 46,800 기준으로 쿠폰 재계산 + 즉시 갱신
            page.locator('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-qty-plus"]').click(); page.wait_for_timeout(280)
            check(page.locator('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-qty"]').inner_text() == '2'
                  and page.locator('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-line-total"]').inner_text() == '40,260원',
                  'p9 수량 +1: 라인 46,800 · 중복 7%(3,270) + 카드 7%(3,270) = 6,540 할인 → 40,260원')
            check(page.inner_text('[data-testid="cart-base-total"]') == '135,800원' and page.inner_text('[data-testid="cart-discount-total"]') == '-25,440원'
                  and page.inner_text('[data-testid="cart-final-total"]') == '110,360원',
                  '수량 변경 즉시 합산 재계산: 135,800 - 25,440 = 110,360원')
            page.locator('[data-testid="cart-item"][data-id="p9"] [data-testid="cart-qty-minus"]').click(); page.wait_for_timeout(280)
            check(page.inner_text('[data-testid="cart-final-total"]') == '90,240원', '수량 -1 복귀 → 90,240원')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(200)
            shot_cart = os.path.join(SHOTS, '16-cart-platforms.png')
            page.screenshot(path=shot_cart)
            shots_to_verify.append(shot_cart)

            # ------------------------------------------------------------
            print('\n[13] v7: 몰별 독립 사이트 · 실시간 판매 랭킹 · 가상 리뷰/별점(백화점 제외)')
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(340)
            check(page.locator('#app-header .brand-title').inner_text() == '상상 쇼핑' and page.locator('[data-testid="platform-strip"]').count() == 1,
                  '쇼핑 탭 복귀 → 상상 포털(상상 쇼핑 상단바·플랫폼 칩·통합 피드) 표시')

            # --- 몰별 독립 가상 판매량 · 상품 순서 + 이미지 로드 + 스크린샷 ---
            sales_probe = {}
            for pid, shot_name in [
                ('coupbang', '18-coupbang-site.png'),
                ('nava', '23-nava-store.png'),
                ('12st', '24-12st-timedeal.png'),
                ('otsinsa', '19-otsinsa-lookbook.png'),
                ('alibana', '20-alibana-site.png'),
                ('lightning', '25-lightning-tech.png'),
            ]:
                open_platform(page, pid)
                wait_toasts_clear(page)
                page.evaluate("document.getElementById('main').scrollTop = 0")
                page.wait_for_timeout(180)
                info = page.evaluate("""(pid) => {
                    const cards = Array.from(document.querySelectorAll('[data-testid="product-list"] [data-testid="product-card"]'));
                    const firstImg = cards[0].querySelector('img');
                    return {
                        pid,
                        count: cards.length,
                        order: cards.map(c => c.dataset.id),
                        ranks: cards.slice(0, 5).map(c => Number(c.dataset.rank)),
                        sales: cards.slice(0, 5).map(c => Number(c.dataset.sales)),
                        rankBadges: document.querySelectorAll('[data-testid="product-list"] [data-testid="rank-badge"], [data-testid="product-list"] [data-testid="rank-delta"]').length,
                        salesLabels: document.querySelectorAll('[data-testid="product-list"] [data-testid="sales-count"]').length,
                        all: cards.map(c => [c.dataset.id, Number(c.dataset.sales)]),
                        firstImgOk: firstImg.complete && firstImg.naturalWidth > 0,
                        toolbarSort: !!document.querySelector('[data-testid="mall-toolbar"] [data-testid="sort-toggle"]'),
                    };
                }""", pid)
                sales_probe[pid] = info
                check(info['count'] > 0 and info['ranks'][:3] == [1, 2, 3] and all(info['sales'][i] >= info['sales'][i+1] for i in range(4)),
                      f"{pid}: 판매량순 랭킹 데이터 상위 3개 1~3위 {info['ranks'][:3]} · 매출 내림차순")
                check(info['rankBadges'] == 0 and info['salesLabels'] == 0,
                      f"{pid}: v18 — 순위 배지·판매량 라벨은 목록 카드에서 제거 (데이터는 유지)")
                check(info['toolbarSort'], f"{pid}: v17 상단 툴바 우측 상단 정렬 버튼 표시")
                page.evaluate("""async () => {
                    const m = document.getElementById('main');
                    const step = Math.max(260, Math.floor(m.clientHeight * 0.7));
                    const end = m.scrollHeight;
                    for (let y = 0; y <= end; y += step) { m.scrollTop = y; await new Promise(r => setTimeout(r, 60)); }
                    m.scrollTop = 0; await new Promise(r => setTimeout(r, 160));
                }""")
                page.wait_for_function("[...document.querySelectorAll('[data-testid=\"product-list\"] img')].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
                img_res = page.evaluate("""() => {
                    const imgs = Array.from(document.querySelectorAll('[data-testid="product-list"] img'));
                    return {count: imgs.length, bad: imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src'))};
                }""")
                check(img_res['count'] == info['count'] and len(img_res['bad']) == 0, f"{pid}: 상품 이미지 {img_res['count']}개 모두 naturalWidth>0")
                wait_toasts_clear(page)
                page.wait_for_timeout(150)
                shot_path = os.path.join(SHOTS, shot_name)
                page.screenshot(path=shot_path)
                shots_to_verify.append(shot_path)

            cb_map = dict(sales_probe['coupbang']['all'])
            nv_map = dict(sales_probe['nava']['all'])
            common_ids = [k for k in cb_map if k in nv_map]
            # v27: 실시간 틱이 누적되며 두 몰의 판매량 정수가 우연히 같아지는 경우가 드물게 있어(1~2건) 허용하고, 사실상 전부 다르면 통과
            diff_sales = [k for k in common_ids if cb_map[k] != nv_map[k]]
            check(len(common_ids) >= 3 and len(diff_sales) >= max(3, len(common_ids) - 2),
                  f'같은 상품이라도 몰마다 독립된 가상 판매량: {[(k, cb_map[k], nv_map[k]) for k in common_ids[:3]]} (다름 {len(diff_sales)}/{len(common_ids)})')
            check(len(set(tuple(v['order']) for v in sales_probe.values())) == 6, '6개 몰의 초기 판매량 랭킹 순서가 모두 다름')

            # --- ↻ 지금 갱신 수동 버튼: 실시간 순위 역전/변동 ---
            open_platform(page, 'coupbang')
            wait_toasts_clear(page)
            def coup_snapshot():
                return page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="product-list"] [data-testid="product-card"]')).map(c => ({
                    id: c.dataset.id,
                    rank: Number(c.dataset.rank),
                    sales: Number(c.dataset.sales),
                }))""")
            before = coup_snapshot()
            changed = False
            changed_delta = False
            for attempt in range(10):
                # v17: 풀폭 실시간 랭킹 바는 제거 → 수동 갱신은 상품 상세의 '↻ 판매량 지금 갱신' 버튼으로
                page.locator('[data-testid="product-list"] [data-testid="product-card"]').first.locator('.card-title').click()
                page.wait_for_selector('#detail-layer.active [data-testid="detail-info-card"]', timeout=5000)
                page.wait_for_timeout(160)
                page.locator('[data-testid="detail-refresh-ranking-btn"]').click()
                page.wait_for_timeout(180)
                page.locator('.detail-header [data-action="close-detail"]').first.click()
                layer_closed(page, 'detail-layer')
                page.wait_for_timeout(300)
                now = coup_snapshot()
                if [x['id'] for x in now] != [x['id'] for x in before]:
                    changed = True
                before_ranks = {x['id']: x['rank'] for x in before}
                if any(before_ranks.get(x['id']) is not None and before_ranks[x['id']] != x['rank'] for x in now):
                    changed_delta = True
                if changed and changed_delta:
                    break
            check(changed, f'↻ 지금 갱신(상세 버튼) → 새빵 상품 노출 순서 실시간 변경 (시도 {attempt + 1}회)')
            check(changed_delta, '↻ 지금 갱신(상세 버튼) → 카드 판매 순위 데이터(rank) 갱신')
            after = now
            before_map = {x['id']: x['sales'] for x in before}
            after_map = {x['id']: x['sales'] for x in after}
            check(all(after_map[k] > before_map[k] for k in after_map if k in before_map), '갱신 시 모든 상품의 가상 판매량이 증가')
            ranks_now = page.evaluate("Array.from(document.querySelectorAll('[data-testid=\"product-list\"] [data-testid=\"product-card\"]')).map(c => Number(c.dataset.rank))")
            check(ranks_now[:5] == [1, 2, 3, 4, 5], f'갱신 후 DOM 순서 = 판매량 순위 1..5위 {ranks_now[:5]}')
            check(all(a['sales'] >= b['sales'] for a, b in zip(after, after[1:])), '갱신 후 카드가 판매량 내림차순으로 재정렬됨')

            # --- 5초 자동 타이머 실시간 갱신 (v17: 랭킹 바 없이도 백그라운드 틱 유지) ---
            sales1 = page.evaluate("Number(document.querySelector('[data-testid=\"product-list\"] [data-testid=\"product-card\"]').dataset.sales)")
            page.wait_for_function("(prev) => Number(document.querySelector('[data-testid=\"product-list\"] [data-testid=\"product-card\"]').dataset.sales) > prev", arg=sales1, timeout=8000)
            sales2 = page.evaluate("Number(document.querySelector('[data-testid=\"product-list\"] [data-testid=\"product-card\"]').dataset.sales)")
            check(sales2 > sales1 and page.locator('[data-testid="ranking-bar"]').count() == 0, f'5초 자동 타이머: 랭킹 바 없이도 백그라운드 판매량 틱 갱신 {sales1:,} → {sales2:,}')

            # --- 상세 모달 열림 중에는 목록이 튀지 않도록 갱신 보류 ---
            modal_pid = after[0]['id']
            open_product_detail(page, modal_pid)
            order_in_modal = page.evaluate("Array.from(document.querySelectorAll('[data-testid=\"product-list\"] [data-testid=\"product-card\"]')).map(c => c.dataset.id)")
            page.wait_for_timeout(5400)
            order_after_wait = page.evaluate("Array.from(document.querySelectorAll('[data-testid=\"product-list\"] [data-testid=\"product-card\"]')).map(c => c.dataset.id)")
            check(order_after_wait == order_in_modal and page.locator('#detail-layer.active [data-testid="detail-sheet"]').count() == 1,
                  '상세 모달 열림 중에는 상품 목록 순서가 튀지 않음(갱신 보류)')
            close_detail(page)
            page.wait_for_timeout(300)

            # --- 가상 리뷰 & 별점 (오픈마켓 + 번개전자) ---
            open_platform(page, 'coupbang')
            wait_toasts_clear(page)
            # v14: 신상품이 새빵 실시간 1위로 올라올 수 있으므로, 상위 카드 중 포토리뷰가 있는 상품을 골라 검증
            cb_candidates = page.locator('[data-testid="product-list"] [data-testid="product-card"]').evaluate_all("els => els.slice(0, 10).map(e => e.dataset.id)")
            cb_id = None
            for cid in cb_candidates:
                page.locator(f'[data-testid="product-list"] [data-testid="product-card"][data-id="{cid}"] .card-title').first.click()
                page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
                page.wait_for_timeout(300)
                if page.locator('[data-testid="review-photo-badge"]').count() >= 1:
                    cb_id = cid
                    break
                close_detail(page)
                page.wait_for_timeout(220)
            check(cb_id is not None, f'새빵 상위 카드 중 포토리뷰 포함 상품 확인: {cb_id}')
            check(page.locator('[data-testid="review-section"]').count() == 1 and page.get_attribute('[data-testid="review-section"]', 'data-pid') == 'coupbang',
                  f'새빵 상품 상세({cb_id}): 리뷰·별점 섹션 표시')
            avg_cb = page.inner_text('[data-testid="review-avg"] strong')
            count_cb = page.inner_text('[data-testid="review-count"]')
            n_items_cb = page.locator('[data-testid="review-item"]').count()
            check(re.match(r'^\d\.\d$', avg_cb) is not None and 3.5 <= float(avg_cb) <= 5.0, f'별점 평균 표시: {avg_cb}')
            check(3 <= n_items_cb <= 6, f'가상 리뷰 3~6개 표시 ({n_items_cb}개)')
            check(page.locator('[data-testid="review-dist-row"]').count() == 5, '5점~1점 분포 바 5단계 표시')
            dist_sum = page.evaluate("Array.from(document.querySelectorAll('[data-testid=\"review-dist-row\"]')).reduce((s, r) => s + Number(r.dataset.pct), 0)")
            check(97 <= dist_sum <= 103, f'별점 분포 합계 ≈ 100% ({dist_sum}%)')
            check(page.locator('[data-testid="review-mall-badge"]').count() == n_items_cb and page.locator('[data-testid="review-helpful"]').count() == n_items_cb
                  and all('새빵 구매' in t for t in page.locator('[data-testid="review-mall-badge"]').all_inner_texts()),
                  '리뷰 카드: 작성자·날짜·구매몰·도움됨 👍 카운터 표시 (모두 새빵 구매)')
            first_rv_txt = page.locator('[data-testid="review-item"]').first.inner_text()
            check('도움돼요' in first_rv_txt and re.search(r'2026\.(11|12)\.\d{2}', first_rv_txt) is not None, '리뷰 날짜·도움돼요 카운터 표시')
            check(page.locator('[data-testid="review-photo-badge"]').count() >= 1, '포토리뷰 배지 포함')

            page.locator('[data-testid="review-star"][data-star="4"]').click()
            page.wait_for_timeout(120)
            check(page.locator('[data-testid="review-star-picker"]').get_attribute('data-selected') == '4' and page.inner_text('[data-testid="review-star-label"]') == '4점'
                  and page.locator('[data-testid="review-star"].active').count() == 4, '별점 선택기: 4점 선택 반영(활성 별 4개)')
            review_msg = '배송 빠르고 상품 상태 아주 좋아요!'
            page.fill('#review-root [data-testid="review-input"]', review_msg)
            page.locator('[data-testid="review-submit"]').click()
            page.wait_for_timeout(290)
            check(page.locator('[data-testid="review-item"]').count() == n_items_cb + 1 and page.locator('[data-testid="review-item"][data-mine="true"]').count() == 1,
                  '별점 선택 + 한줄 리뷰 작성 → 내 리뷰 추가')
            mine = page.locator('[data-testid="review-item"][data-mine="true"]').first
            check(review_msg in mine.inner_text() and '내가 쓴 리뷰' in mine.inner_text() and mine.get_attribute('data-rating') == '4',
                  '내 리뷰 카드: 내용·내가 쓴 리뷰 배지·선택 별점 4')
            saved = read_saved(page)
            rk = f'coupbang|{cb_id}'
            check(rk in saved.get('userReviews', {}) and saved['userReviews'][rk][0]['text'] == review_msg and saved['userReviews'][rk][0]['rating'] == 4,
                  f'작성 리뷰 localStorage 저장 ({rk})')
            check(page.inner_text('[data-testid="review-count"]') != count_cb, f'작성 후 리뷰 수 증가 {count_cb} → {page.inner_text("[data-testid=review-count]")}')
            page.evaluate("""() => {
                const sc = document.getElementById('detail-scroll');
                const sec = document.querySelector('[data-testid="review-section"]');
                sc.scrollTop += Math.round(sec.getBoundingClientRect().top - sc.getBoundingClientRect().top - 4);
            }""")
            page.wait_for_timeout(360)
            wait_toasts_clear(page)
            shot_rev = os.path.join(SHOTS, '21-product-reviews.png')
            page.screenshot(path=shot_rev)
            shots_to_verify.append(shot_rev)
            close_detail(page)

            def read_review_section():
                return page.evaluate("""() => ({
                    pid: document.querySelector('[data-testid="review-section"]').dataset.pid,
                    avg: document.querySelector('[data-testid="review-avg"] strong').textContent.trim(),
                    count: document.querySelector('[data-testid="review-count"]').textContent.trim(),
                    texts: Array.from(document.querySelectorAll('[data-testid="review-item"] .rv-text')).map(e => e.textContent),
                    mallBadges: Array.from(document.querySelectorAll('[data-testid="review-mall-badge"]')).map(e => e.textContent),
                })""")
            open_platform(page, 'coupbang')
            page.locator('[data-testid="product-list"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_timeout(270)
            p1_cb = read_review_section()
            check(p1_cb['pid'] == 'coupbang' and all('새빵' in m for m in p1_cb['mallBadges']), 'p1 새빵 상세: 새빵 리뷰 표시')
            close_detail(page)
            open_platform(page, 'nava')
            page.locator('[data-testid="product-list"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_timeout(270)
            p1_nv = read_review_section()
            check(p1_nv['pid'] == 'nava' and all('풀마켓' in m for m in p1_nv['mallBadges']), 'p1 풀마켓 상세: 풀마켓 리뷰 표시')
            check(p1_cb['texts'] != p1_nv['texts'] and (p1_cb['avg'] != p1_nv['avg'] or p1_cb['count'] != p1_nv['count']),
                  f'같은 상품 p1도 몰마다 리뷰·별점이 다름 (새빵 {p1_cb["avg"]}/{p1_cb["count"]} vs 풀마켓 {p1_nv["avg"]}/{p1_nv["count"]})')
            close_detail(page)

            open_platform(page, 'lightning')
            page.locator('[data-testid="product-list"] [data-testid="product-card"][data-id="elec2"] img').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_timeout(270)
            check(page.locator('[data-testid="review-section"]').count() == 1 and page.get_attribute('[data-testid="review-section"]', 'data-pid') == 'lightning' and page.locator('[data-testid="review-item"]').count() >= 3,
                  '번개전자 상품(elec2) 상세에도 별점·리뷰 3~6개 표시')
            check('번개전자' in page.inner_text('[data-testid="review-mall-pill"]'), '번개전자 리뷰 배지 표시')
            close_detail(page)

            # --- 백화점(dept)은 리뷰·별점 완전 제외 ---
            open_dept(page)
            page.wait_for_timeout(360)
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(200)
            check(page.locator('[data-testid="mall-header"]').count() == 1 and '메종 상상 백화점' in page.inner_text('[data-testid="mall-name"]'),
                  '백화점 탭 → 독립 메종 상상 백화점 사이트')
            check(page.locator('[data-testid="luxury-card"] [data-testid="card-rating"]').count() == 0 and page.locator('[data-testid="luxury-card"] .lux-star').count() == 0,
                  '백화점 상품 카드 별점·리뷰 0건')
            check(all('★' not in t and '리뷰' not in t for t in page.locator('[data-testid="luxury-card"]').all_inner_texts()), '백화점 카드 텍스트에 ★·리뷰 없음')
            page.evaluate("""() => {
                const m = document.getElementById('main');
                const grid = document.querySelector('[data-testid="lux-grid"]');
                if (grid) m.scrollTop += Math.round(grid.getBoundingClientRect().top - m.getBoundingClientRect().top - 70);
            }""")
            page.wait_for_timeout(320)
            shot_dept2 = os.path.join(SHOTS, '22-dept-no-reviews.png')
            page.screenshot(path=shot_dept2)
            shots_to_verify.append(shot_dept2)
            page.locator('[data-testid="luxury-house-card"][data-house="chanelia"]').click()
            page.wait_for_timeout(270)
            check(page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').count() >= 4
                  and all('★' not in t and '리뷰' not in t for t in page.locator('[data-testid="luxury-house-grid"] [data-testid="luxury-card"]').all_inner_texts())
                  and page.locator('[data-testid="luxury-house-grid"] [data-testid="card-rating"]').count() == 0,
                  '백화점 명품 브랜드관 카드도 별점·리뷰 0건')
            page.locator('[data-testid="house-back-btn"]').click()
            page.wait_for_timeout(340)
            open_luxury_detail(page, 'lux9')
            sheet_txt = page.inner_text('[data-testid="luxury-sheet"]')
            check(page.locator('[data-testid="review-section"]').count() == 0 and page.locator('[data-testid="review-avg"]').count() == 0 and page.locator('[data-testid="review-form"]').count() == 0,
                  '백화점 상품 상세: 리뷰·별점·리뷰 작성 영역 0건')
            check('★' not in sheet_txt and '리뷰' not in sheet_txt and '별점' not in sheet_txt, '백화점 상세 텍스트에 별점/리뷰 문구 없음')
            wait_toasts_clear(page)
            shot_dept_detail = os.path.join(SHOTS, '26-dept-detail-clean.png')
            page.screenshot(path=shot_dept_detail)
            shots_to_verify.append(shot_dept_detail)
            page.locator('.luxury-header [data-action="close-detail"]').click()
            layer_closed(page, 'detail-layer')
            page.wait_for_timeout(300)
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(340)

            # ------------------------------------------------------------
            print('\n[13-1] v10: 합법 광고 4종 (AdSense·AdMob 체험) — 인피드/검색 스폰서/하단 배너/보상형 3곳/전면 광고')
            wait_toasts_clear(page)
            page.wait_for_timeout(200)
            feed_ad = page.evaluate("""() => {
                const cards = Array.from(document.querySelectorAll('.product-grid > *'));
                const seq = cards.map(n => n.dataset.testid === 'ad-card' ? 'AD' : 'P');
                const adIdx = seq.map((x, i) => x === 'AD' ? i : -1).filter(i => i >= 0);
                const adCard = document.querySelector('[data-testid="ad-card"]');
                const badge = adCard.querySelector('[data-testid="ad-badge"]');
                const info = adCard.querySelector('[data-testid="ad-info-btn"]');
                const bs = getComputedStyle(badge);
                return {
                    adIdx, adCount: adIdx.length,
                    badgeText: badge.textContent.trim(), badgeFont: parseFloat(bs.fontSize),
                    badgeH: badge.getBoundingClientRect().height,
                    infoW: info.getBoundingClientRect().width, infoH: info.getBoundingClientRect().height,
                    cardAction: adCard.getAttribute('data-action'),
                    cursor: getComputedStyle(adCard).cursor,
                    titleAction: adCard.querySelector('.ad-title-btn') ? adCard.querySelector('.ad-title-btn').dataset.action : null,
                    ctaAction: adCard.querySelector('[data-testid="ad-cta-btn"]') ? adCard.querySelector('[data-testid="ad-cta-btn"]').dataset.action : null,
                    mediaAction: adCard.querySelector('.card-media').getAttribute('data-action'),
                    bodyAction: adCard.querySelector('.card-body').getAttribute('data-action'),
                    adId: adCard.dataset.id,
                };
            }""")
            check(feed_ad['adCount'] == 4 and feed_ad['adIdx'][0] == 4 and all(feed_ad['adIdx'][i] - feed_ad['adIdx'][i-1] - 1 == 4 for i in range(1, 4)),
                  f"인피드 광고는 상품 4개마다 최대 1개: {feed_ad['adIdx']}")
            check(feed_ad['badgeText'] == 'AD' and feed_ad['badgeFont'] >= 15 and feed_ad['badgeH'] >= 15,
                  f"인피드 광고 AD 배지 최소 15px: font={feed_ad['badgeFont']}px height={feed_ad['badgeH']}px")
            check(feed_ad['infoW'] >= 22 and feed_ad['infoH'] >= 22, f"광고 안내(ⓘ) 버튼 표시: {feed_ad['infoW']}x{feed_ad['infoH']}")
            check(feed_ad['cardAction'] is None and feed_ad['mediaAction'] is None and feed_ad['bodyAction'] is None and feed_ad['cursor'] == 'default',
                  '광고 카드 전체·이미지·여백은 클릭 불가(cursor default, data-action 없음)')
            check(feed_ad['titleAction'] == 'open-product' and feed_ad['ctaAction'] == 'open-product', '광고 카드 제목·CTA 버튼만 클릭 가능')

            ad_card = page.locator('[data-testid="ad-card"]').first
            ad_card.scroll_into_view_if_needed()
            page.wait_for_timeout(180)
            ad_card.locator('.card-tagline').click()
            page.wait_for_timeout(260)
            check(page.locator('#detail-layer.active').count() == 0, '광고 카드 빈 여백(태그라인) 클릭 → 상세 열리지 않음(오인 클릭 방지)')
            ad_card.locator('.card-media img').click()
            page.wait_for_timeout(260)
            check(page.locator('#detail-layer.active').count() == 0, '광고 카드 이미지 클릭 → 상세 열리지 않음')
            wait_toasts_clear(page)
            shot29 = os.path.join(SHOTS, '29-feed-ad-banner.png')
            page.screenshot(path=shot29)
            shots_to_verify.append(shot29)
            ad_card.locator('[data-testid="ad-cta-btn"]').click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_timeout(320)
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-product-id') == feed_ad['adId'], f"광고 CTA 클릭 → 광고 상품({feed_ad['adId']}) 상세 열림")
            check(page.locator('.detail-hero-ad .ad-badge').count() == 1 and page.locator('.ad-disclosure .ad-badge').count() == 1, '광고 상품 상세에 AD 배지·광고 고지 표시')
            close_detail(page)

            # --- 검색 결과: 최상단 스폰서 1칸만 노출 ---
            open_platform(page, 'nava')
            wait_toasts_clear(page)
            page.fill('[data-testid="nava-search"] input', '헤드폰')
            page.press('[data-testid="nava-search"] input', 'Enter')
            page.wait_for_selector('[data-testid="search-results-screen"]', timeout=4000)
            page.wait_for_timeout(320)
            search_info = page.evaluate("""() => {
                const grid = document.querySelector('[data-testid="search-result-grid"]');
                const kids = Array.from(grid.children);
                const first = kids[0];
                const badge = first.querySelector('[data-testid="ad-badge"]');
                const info = first.querySelector('[data-testid="ad-info-btn"]');
                return {
                    total: kids.length, firstTestid: first.dataset.testid, firstSlot: first.dataset.adSlot,
                    sponsorCount: grid.querySelectorAll('[data-ad="true"]').length,
                    feedAdCount: grid.querySelectorAll('[data-testid="ad-card"]').length,
                    productCount: grid.querySelectorAll('[data-testid="product-card"]').length,
                    badgeFont: parseFloat(getComputedStyle(badge).fontSize), badgeText: badge.textContent.trim(),
                    infoOk: info.getBoundingClientRect().width >= 22,
                    titleBtn: !!first.querySelector('.ad-title-btn'), ctaBtn: !!first.querySelector('[data-testid="ad-cta-btn"]'),
                    firstAction: first.getAttribute('data-action'),
                    headline: document.querySelector('.search-title').textContent.replace(/\s+/g, ' ').trim(),
                    policy: document.querySelector('[data-testid="search-ad-policy"]').textContent.trim(),
                };
            }""")
            check(search_info['sponsorCount'] == 1 and search_info['firstTestid'] == 'search-sponsor-card' and search_info['firstSlot'] == 'search-top-sponsor',
                  f"검색 결과 최상단 스폰서 1칸에만 노출: {search_info['firstTestid']} / {search_info['firstSlot']}")
            check(search_info['feedAdCount'] == 0 and search_info['productCount'] >= 1, f"검색 결과에 추가 인피드 광고 없음 · 상품 {search_info['productCount']}개")
            check(search_info['badgeText'] == 'AD' and search_info['badgeFont'] >= 15 and search_info['infoOk'] and search_info['titleBtn'] and search_info['ctaBtn'],
                  '검색 스폰서: 15px+ AD 배지 · 광고 안내(ⓘ) · 제목/CTA만 클릭')
            check(search_info['firstAction'] is None and '최상단 스폰서 1칸만' in search_info['policy'], f"스폰서 카드 전체 비클릭 · 안내문: {search_info['policy']}")
            wait_toasts_clear(page)
            shot30 = os.path.join(SHOTS, '30-search-sponsor.png')
            page.screenshot(path=shot30)
            shots_to_verify.append(shot30)
            page.click('[data-testid="clear-search-btn"]')
            page.wait_for_selector('[data-testid="platform-home"]', timeout=4000)
            page.wait_for_timeout(220)

            # --- 하단 Adaptive 배너: 탭바 위 52px · 안전 간격 16px+ · × 세션 유지 ---
            page.locator('[data-testid="nav-cart"]').click()
            page.wait_for_selector('[data-testid="cart-screen"]', timeout=5000)
            page.wait_for_timeout(320)
            banner_info = page.evaluate("""() => {
                const banner = document.querySelector('[data-testid="bottom-ad-banner"]');
                const nav = document.getElementById('bottom-nav');
                const br = banner.getBoundingClientRect(), nr = nav.getBoundingClientRect();
                const badge = banner.querySelector('[data-testid="bottom-ad-badge"]');
                const info = banner.querySelector('[data-testid="bottom-ad-info"]');
                const close = banner.querySelector('[data-testid="bottom-ad-close"]');
                const main = document.getElementById('main');
                return {
                    h: br.height, gapToNav: Math.round(nr.top - br.bottom),
                    badgeText: badge.textContent.trim(), badgeFont: parseFloat(getComputedStyle(badge).fontSize),
                    infoOk: !!info && info.getBoundingClientRect().width >= 22, closeText: close.textContent.trim(),
                    mainPadBottom: parseFloat(getComputedStyle(main).paddingBottom),
                };
            }""")
            check(50 <= banner_info['h'] <= 56, f"하단 배너 높이 50~56px: {banner_info['h']}px")
            check(abs(banner_info['gapToNav']) <= 1, f"하단 배너가 5탭 네비게이션 바로 위에 고정: gap={banner_info['gapToNav']}px")
            check(banner_info['badgeText'] == 'AD' and banner_info['badgeFont'] >= 15 and banner_info['infoOk'] and banner_info['closeText'] == '×',
                  '하단 배너 상단 AD 배지(15px+) · 광고 안내(ⓘ) · × 닫기 버튼')
            check(banner_info['mainPadBottom'] >= 16, f"본문 하단 padding-bottom ≥ 16px: {banner_info['mainPadBottom']}px")
            page.locator('[data-testid="cart-platform-tab"][data-pid-test="lightning"]').click()
            page.wait_for_timeout(300)
            page.evaluate("document.getElementById('main').scrollTop = document.getElementById('main').scrollHeight")
            page.wait_for_timeout(260)
            gap_info = page.evaluate("""() => {
                const btn = document.querySelector('[data-testid="cart-checkout-btn"]');
                const banner = document.querySelector('[data-testid="bottom-ad-banner"]');
                const b = btn.getBoundingClientRect(), a = banner.getBoundingClientRect();
                return { gap: Math.round(a.top - b.bottom), btnBottom: Math.round(b.bottom), bannerTop: Math.round(a.top) };
            }""")
            check(gap_info['gap'] >= 16, f"결제 버튼과 하단 배너 사이 안전 간격 ≥ 16px: {gap_info['gap']}px (btn {gap_info['btnBottom']} / banner {gap_info['bannerTop']})")
            wait_toasts_clear(page)
            shot36 = os.path.join(SHOTS, '36-bottom-banner-cart-safe.png')
            page.screenshot(path=shot36)
            shots_to_verify.append(shot36)
            page.click('[data-testid="bottom-ad-close"]')
            page.wait_for_timeout(260)
            check(page.locator('[data-testid="bottom-ad-banner"]').count() == 0, '× 닫기 → 하단 배너 숨김')
            check(page.evaluate("sessionStorage.getItem('imaginary-shopping-bottom-ad-closed')") == '1', '하단 배너 닫힘 상태 sessionStorage 저장')
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(240)
            page.locator('[data-testid="nav-cart"]').click(); page.wait_for_timeout(240)
            check(page.locator('[data-testid="bottom-ad-banner"]').count() == 0, '세션 동안(탭 이동 후에도) 하단 배너 재노출 없음')

            # --- 보상형 1) 상세/가격비교: 비밀 15% 추가 쿠폰 ---
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(300)
            open_product_detail(page, 'p1')
            reward_btn_txt = page.inner_text('[data-testid="reward-coupon-btn"]').strip()
            check(reward_btn_txt == '🎬 5초 광고 보고 비밀 15% 추가 쿠폰 해금', f"상세 보상형 버튼 문구: {reward_btn_txt}")
            price_before = int(page.get_attribute('[data-testid="final-price"]', 'data-value'))
            check(page.locator('[data-testid="checkout-btn"]').count() == 1 and page.locator('[data-testid="detail-add-cart-btn"]').count() == 1,
                  '해금 전에도 일반 구매·기존 쿠폰 정상 이용 가능')
            page.click('[data-testid="reward-coupon-btn"]')
            page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"]', timeout=4000)
            page.wait_for_timeout(1100)
            reward_info = page.evaluate("""() => {
                const modal = document.querySelector('[data-testid="reward-player-modal"]');
                const badge = modal.querySelector('[data-testid="reward-ad-badge"]');
                const info = modal.querySelector('[data-testid="reward-ad-info"]');
                const cd = modal.querySelector('[data-testid="reward-countdown"]');
                const bar = modal.querySelector('[data-testid="reward-progress-bar"]');
                const notice = modal.querySelector('[data-testid="reward-notice"]');
                const cancel = modal.querySelector('[data-testid="reward-cancel-btn"]');
                return {
                    kind: modal.dataset.kind, badgeText: badge.textContent.trim(), badgeFont: parseFloat(getComputedStyle(badge).fontSize),
                    infoOk: info.getBoundingClientRect().width >= 22, countdown: cd.textContent.trim(),
                    barWidth: parseFloat(bar.style.width), notice: notice.textContent.trim(), cancelText: cancel.textContent.trim(),
                };
            }""")
            check(reward_info['kind'] == 'secret15' and reward_info['badgeText'] == 'AD' and reward_info['badgeFont'] >= 15 and reward_info['infoOk'],
                  '보상형 플레이어 상단 AD 배지(15px+) · 광고 안내(ⓘ)')
            check(reward_info['notice'] == '시청 완료 시 앱 내 가상 혜택만 지급 · 자발적 선택 · 중단 시 보상 없음', f"사전 고지 문구: {reward_info['notice']}")
            check(reward_info['countdown'] in ('3', '4', '5') and 0 < reward_info['barWidth'] < 100, f"5초 카운트다운·진행바: {reward_info['countdown']}초 / {reward_info['barWidth']}%")
            check(reward_info['cancelText'] == '중단하고 닫기', '명확한 중단하고 닫기 버튼')
            wait_toasts_clear(page)
            shot31 = os.path.join(SHOTS, '31-reward-player.png')
            page.screenshot(path=shot31)
            shots_to_verify.append(shot31)
            page.click('[data-testid="reward-cancel-btn"]')
            layer_closed(page, 'reward-layer')
            page.wait_for_timeout(260)
            check(page.locator('[data-testid="reward-coupon-btn"]').count() == 1 and int(page.get_attribute('[data-testid="final-price"]', 'data-value')) == price_before,
                  '광고 중단 시 보상 없음 · 가격 변동 없음')
            page.click('[data-testid="reward-coupon-btn"]')
            page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"]', timeout=4000)
            page.wait_for_timeout(5250)
            page.wait_for_selector('[data-testid="secret-coupon-unlocked"]', timeout=3000)
            page.wait_for_timeout(240)
            price_after = int(page.get_attribute('[data-testid="final-price"]', 'data-value'))
            secret_btn = page.locator('#coupon-list [data-testid="coupon-item"][data-coupon-id="secret15"]')
            check(secret_btn.count() == 1 and secret_btn.get_attribute('data-slot-test') == 'stack' and secret_btn.get_attribute('data-selected') == 'true'
                  and secret_btn.get_attribute('data-amount') == '10000',
                  '비밀 15% 쿠폰이 중복·보너스 슬롯에 자동 선택 · 109,000의 15%(16,350원)가 최대 10,000원으로 클램핑')
            check(price_before - price_after == 5000 and price_after == 84000,
                  f"5초 시청 완료 → 기존 중복 5,000원이 비밀 15%(최대 10,000원)로 교체되어 89,000 → 84,000원 (-5,000원)")
            unlocked_txt = page.inner_text('[data-testid="secret-coupon-unlocked"]')
            check('15%' in unlocked_txt and '최대 10,000원' in unlocked_txt and '최소 30,000원 이상' in unlocked_txt,
                  f"비밀 쿠폰 안내에 15% · 최대 10,000원 · 최소 30,000원 조건 표시: {unlocked_txt}")
            check(page.get_attribute('[data-testid="combo-feedback"]', 'data-max') == '25000' and page.get_attribute('[data-testid="combo-feedback"]', 'data-max-hit') == 'true',
                  '비밀 쿠폰 포함 최대 조합 25,000원 달성')
            page.evaluate("""() => {
                const sc = document.getElementById('detail-scroll');
                const el = document.querySelector('[data-testid="secret-coupon-unlocked"]');
                if (sc && el) sc.scrollTop += Math.round(el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 80);
            }""")
            page.wait_for_timeout(320)
            wait_toasts_clear(page)
            shot32 = os.path.join(SHOTS, '32-secret-coupon-unlocked.png')
            page.screenshot(path=shot32)
            shots_to_verify.append(shot32)
            close_detail(page)

            # --- 보상형 2) v30: 구버전 '광고 보고 월급/야근 보너스' 버튼 제거 · 광고 야근은 출석 점수 +5점만 ---
            open_my_account(page)
            page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
            page.wait_for_timeout(360)
            check(page.locator('[data-testid="reward-bonus-btn"], [data-testid="reward-bonus-card"]').count() == 0
                  and '야근 보너스' not in page.inner_text('[data-testid="wallet-screen"]') and '500,000원 받기' not in page.inner_text('[data-testid="wallet-screen"]'),
                  'v30: 구버전 광고 월급/야근 보너스 버튼 완전 제거 — 월급은 광고로 지급되지 않음')
            bal_before_bonus = read_saved(page)['balance']
            hist_before_bonus = len(read_saved(page).get('walletHistory', []))
            career_before_bonus = page.evaluate("JSON.parse(localStorage.getItem('careerState'))")
            ov_btn_txt = page.inner_text('[data-testid="work-overtime-btn"]').strip()
            check(ov_btn_txt == '🎬 야근 · 하루 더 출근 (광고 +5점)', f"v30: 지갑 상단 광고 야근 버튼 문구: {ov_btn_txt}")
            page.click('[data-testid="work-overtime-btn"]')
            page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"][data-kind="work-overtime"]', timeout=4000)
            page.wait_for_timeout(300)
            check(page.inner_text('[data-testid="reward-notice"]') == '시청 완료 시 앱 내 가상 혜택만 지급 · 자발적 선택 · 중단 시 보상 없음', '지갑 보상형에도 사전 고지 문구 표시')
            check('출석 점수 +5점만 지급' in page.inner_text('[data-testid="reward-reward-line"]') and '월급은 광고로 지급되지 않음' in page.inner_text('[data-testid="reward-reward-line"]'),
                  f"v30: 광고 야근 보상 문구 — 점수만 지급 명시: {page.inner_text('[data-testid="reward-reward-line"]')}")
            page.wait_for_timeout(5100)
            page.wait_for_function("() => !document.querySelector('#reward-layer').classList.contains('active')", timeout=4000)
            page.wait_for_timeout(320)
            career_after_bonus = page.evaluate("JSON.parse(localStorage.getItem('careerState'))")
            bal_after_bonus = read_saved(page)['balance']
            check(career_after_bonus['score'] == career_before_bonus['score'] + 5 and career_after_bonus['overtimeDays'] == career_before_bonus['overtimeDays'] + 1,
                  f"v30: 광고 야근 완료 → 출석 점수 +5점 ({career_before_bonus['score']} → {career_after_bonus['score']})")
            check(bal_after_bonus == bal_before_bonus and len(read_saved(page).get('walletHistory', [])) == hist_before_bonus,
                  f"v30: 광고 야근은 돈을 지급하지 않음 — 잔액 {bal_before_bonus:,}원 유지 · 거래내역 추가 0건")
            page.wait_for_timeout(280)
            wait_toasts_clear(page)
            shot33 = os.path.join(SHOTS, '33-wallet-bonus.png')
            page.screenshot(path=shot33)
            shots_to_verify.append(shot33)

            # --- 보상형 3) 배송 지도: 20배속 기본 잠금 → 광고 해금 ---
            open_my_orders(page)
            page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
            page.wait_for_timeout(360)
            page.locator('[data-testid="track-btn"]').first.click()
            page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            page.wait_for_timeout(610)
            speed_info = page.evaluate("""() => {
                const b1 = document.querySelector('[data-testid="track-speed-1"]');
                const b5 = document.querySelector('[data-testid="track-speed-5"]');
                const b20 = document.querySelector('[data-testid="track-speed-20"]');
                return { b1: b1.textContent.trim(), b5: b5.textContent.trim(), b20: b20.textContent.trim(),
                         b1action: b1.dataset.action, b5action: b5.dataset.action,
                         b20action: b20.dataset.action, b20locked: b20.dataset.locked };
            }""")
            check(speed_info['b1'] == '1x' and speed_info['b5'] == '5x' and speed_info['b1action'] == 'track-speed' and speed_info['b5action'] == 'track-speed', '1x·5x는 광고 없이 무료 이용 가능')
            check(speed_info['b20'] == '🔒 20x (광고 해금)' and speed_info['b20action'] == 'unlock-speed-ad' and speed_info['b20locked'] == 'true',
                  f"20배속 버튼 기본 잠금 상태: {speed_info['b20']}")
            page.click('[data-testid="track-speed-5"]')
            page.wait_for_timeout(240)
            check(page.locator('#reward-layer.active').count() == 0 and read_saved(page)['orders'][0]['delivery']['speed'] == 5,
                  '5x 클릭 → 광고 없이 바로 5배속 주행')
            page.click('[data-testid="track-speed-20"]')
            page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"][data-kind="speed20"]', timeout=4000)
            page.wait_for_timeout(240)
            check(page.inner_text('[data-testid="reward-notice"]') == '시청 완료 시 앱 내 가상 혜택만 지급 · 자발적 선택 · 중단 시 보상 없음', '20배속 해금에도 사전 고지 문구 표시')
            page.click('[data-testid="reward-cancel-btn"]')
            layer_closed(page, 'reward-layer')
            page.wait_for_timeout(240)
            check(page.get_attribute('[data-testid="track-speed-20"]', 'data-locked') == 'true' and read_saved(page)['orders'][0]['delivery']['speed'] == 5,
                  '광고 중단 시 20배속 잠금 유지·보상 없음')
            page.click('[data-testid="track-speed-20"]')
            page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"]', timeout=4000)
            page.wait_for_timeout(5250)
            page.wait_for_selector('#track-layer.active [data-testid="track-speed-20"][data-locked="false"]', timeout=3000)
            page.wait_for_timeout(300)
            check(page.inner_text('[data-testid="track-speed-20"]').strip() == '20x' and page.get_attribute('[data-testid="track-speed-20"]', 'data-action') == 'track-speed',
                  '5초 완료 → 20배속 잠금 해금(20x 버튼)')
            check(read_saved(page)['orders'][0]['delivery']['speed'] == 20, '20배속 주행 활성화(주문 배속 20 저장)')
            wait_toasts_clear(page)
            shot34 = os.path.join(SHOTS, '34-delivery-20x-unlocked.png')
            page.screenshot(path=shot34)
            shots_to_verify.append(shot34)
            page.click('.track-header [data-action="close-track"]')
            layer_closed(page, 'track-layer')
            page.wait_for_timeout(360)

            # --- 전면 광고: 180초 쿨타임 만료 후 재표시·우측 상단 큰 닫기 (X) ---
            page.evaluate("sessionStorage.setItem('imaginary-shopping-interstitial-at', String(Date.now() - 181000))")
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(300)
            open_product_detail(page, 'p9')
            page.locator('[data-testid="offer-row"][data-pid-test="nava"]').click()
            page.wait_for_timeout(240)
            page.click('[data-testid="checkout-btn"]')
            page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
            page.wait_for_timeout(270)
            page.click('[data-testid="pay-confirm-btn"]')
            page.wait_for_selector('[data-testid="pay-success"]', timeout=5000)
            page.wait_for_timeout(270)
            page.click('[data-testid="pay-track-btn"]')
            page.wait_for_selector('#interstitial-layer.active [data-testid="interstitial-ad-modal"]', timeout=5000)
            page.wait_for_timeout(280)
            inter_info = page.evaluate("""() => {
                const modal = document.querySelector('[data-testid="interstitial-ad-modal"]');
                const close = modal.querySelector('[data-testid="interstitial-close"]');
                const badge = modal.querySelector('[data-testid="interstitial-ad-badge"]');
                const info = modal.querySelector('[data-testid="interstitial-ad-info"]');
                const phone = document.getElementById('app');
                const cr = close.getBoundingClientRect(), pr = phone.getBoundingClientRect();
                return { cooldown: modal.dataset.cooldownMs, badgeText: badge.textContent.trim(), badgeFont: parseFloat(getComputedStyle(badge).fontSize),
                         infoOk: info.getBoundingClientRect().width >= 22, closeText: close.textContent.trim(),
                         closeW: cr.width, closeH: cr.height,
                         closeTopRight: (pr.right - cr.right) < 70 && (cr.top - pr.top) < 90 };
            }""")
            check(inter_info['cooldown'] == '180000', '전면 광고 쿨타임 180초(180000ms) 설정')
            check('닫기' in inter_info['closeText'] and '(X)' in inter_info['closeText'] and inter_info['closeW'] >= 90 and inter_info['closeH'] >= 40 and inter_info['closeTopRight'],
                  f"크고 선명한 닫기 (X) 버튼이 우측 상단에 배치: {inter_info['closeText']} {inter_info['closeW']:.0f}x{inter_info['closeH']:.0f}px")
            check(inter_info['badgeText'] == 'AD' and inter_info['badgeFont'] >= 15 and inter_info['infoOk'], '전면 광고 상단 AD 배지(15px+) · 광고 안내(ⓘ)')
            wait_toasts_clear(page)
            shot35 = os.path.join(SHOTS, '35-interstitial-ad.png')
            page.screenshot(path=shot35)
            shots_to_verify.append(shot35)
            page.click('[data-testid="interstitial-close"]')
            layer_closed(page, 'interstitial-layer')
            page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            check(page.locator('#track-layer.active').count() == 1, '전면 광고 닫기 → 배송 지도로 이동')
            page.click('.track-header [data-action="close-track"]')
            layer_closed(page, 'track-layer')
            page.wait_for_timeout(360)

            # ------------------------------------------------------------
            print('\n[14b] v12: 전 상품 카테고리별 상세 설명 이미지(assets/details/*.webp) · 상세 모달 첨부 · 생성 상품 연결')
            desc_info = page.evaluate("""() => {
                const all = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS, ...IS.AD_UNITS, ...IS.LUXURY_PRODUCTS];
                const genPhotos = IS.GEN_ITEMS ? Object.values(IS.GEN_ITEMS).flat().map(t => t.photo) : [];
                return {
                    total: all.length,
                    items: all.map(p => ({ id: p.id, photo: p.photo, detailImg: p.detailImg || '', cat: p.category, line: p.line || '', lux: !!p.isLuxury })),
                    genPhotos: Array.from(new Set(genPhotos)).map(ph => ({ photo: ph, detailImg: IS.detailImgForPhoto ? IS.detailImgForPhoto(ph) : '' }))
                };
            }""")
            check(desc_info['total'] == 159, f"전 상품 159종(일반 129 + 광고 4 + 백화점 26) 데이터 확인: {desc_info['total']}")
            bad_detail = [x for x in desc_info['items'] if x['detailImg'] != f"assets/details/{os.path.splitext(os.path.basename(x['photo']))[0]}.webp"]
            check(len(bad_detail) == 0, f"모든 상품 detailImg가 assets/details/{{stem}}.webp 규칙과 일치 (불일치 {len(bad_detail)})")
            missing_detail = [x['id'] for x in desc_info['items'] if not os.path.isfile(os.path.join(ROOT, x['detailImg']))]
            check(len(missing_detail) == 0, f"assets/details/ 이미지 파일 159장 존재 (누락 {missing_detail[:5]})")
            from PIL import Image as _PILImage
            dims_bad = []
            sizes_kb = []
            for x in desc_info['items']:
                fp = os.path.join(ROOT, x['detailImg'])
                with _PILImage.open(fp) as im:
                    w, h = im.size
                sizes_kb.append(os.path.getsize(fp) / 1024)
                if w != 700 or not (1500 <= h <= 2400):
                    dims_bad.append((x['id'], w, h))
            check(len(dims_bad) == 0, f"상세 이미지 159장 모두 700px 폭 세로형(1500~2400px) (이탈 {dims_bad[:5]})")
            check(sum(sizes_kb) < 30 * 1024 and max(sizes_kb) < 600, f"상세 이미지 총 용량 {sum(sizes_kb)/1024:.1f}MB · 최대 {max(sizes_kb):.0f}KB (경량 JPEG)")
            gen_missing = [g for g in desc_info['genPhotos'] if not os.path.isfile(os.path.join(ROOT, g['detailImg']))]
            check(len(gen_missing) == 0 and len(desc_info['genPhotos']) >= 40, f"GEN_ITEMS 실시간 생성 템플릿 {len(desc_info['genPhotos'])}종의 photo → detailImg 매칭 파일 존재")
            cat_counts = {}
            for x in desc_info['items']:
                key = x['line'] if x['lux'] else x['cat']
                cat_counts[key] = cat_counts.get(key, 0) + 1
            check(cat_counts == {'테크': 23, '패션': 33, '식품': 24, '리빙': 23, '가전': 30, 'boutique': 18, 'tech': 1, 'gourmet': 7},
                  f"카테고리 분포(합 159): {cat_counts}")

            def desc_ui_state():
                return page.evaluate("""() => {
                    const sec = document.querySelector('#detail-layer.active [data-testid="detail-desc"]');
                    const img = sec ? sec.querySelector('[data-testid="detail-desc-img"]') : null;
                    const frame = sec ? sec.querySelector('[data-testid="detail-desc-frame"]') : null;
                    const sc = document.getElementById('detail-scroll');
                    if (!sec || !img || !frame) return {exists: false};
                    const before = sec.previousElementSibling;
                    const h2 = sec.querySelector('.detail-desc-head h2');
                    return {
                        exists: true, src: img.getAttribute('src'), complete: img.complete, nw: img.naturalWidth, nh: img.naturalHeight,
                        cw: img.clientWidth, ch: img.clientHeight, fw: frame.clientWidth, sw: sc.scrollWidth, scw: sc.clientWidth,
                        productId: sec.dataset.productId, h2: h2 ? h2.textContent.trim() : '',
                        badge: sec.querySelector('[data-testid="detail-desc-badge"]').textContent.trim(),
                        prevClass: before ? before.className : '', prevId: before ? (before.id || '') : '',
                        luxury: sec.classList.contains('luxury-detail-desc'), alt: img.getAttribute('alt') || ''
                    };
                }""")

            def check_desc(product_id, shot_name=None, luxury=False, exp_src=None):
                exp = exp_src or f'assets/details/{product_id}.webp'
                # v13: 가격비교 뷰에서 열린 상품은 몰 행을 눌러 판매 페이지로 들어간 뒤 상세 설명 이미지를 확인
                if not luxury and page.locator('#detail-layer.active [data-testid="detail-sheet"][data-view="compare"]').count() > 0:
                    page.locator('#detail-layer.active [data-testid="offer-row"]').first.click()
                    page.wait_for_timeout(360)
                page.wait_for_selector('#detail-layer.active [data-testid="detail-desc"]', timeout=4000)
                page.evaluate("""() => { const sec = document.querySelector('#detail-layer.active [data-testid="detail-desc"]'); if (sec) sec.scrollIntoView({block:'start'}); }""")
                page.wait_for_function("() => { const i = document.querySelector('#detail-layer.active [data-testid=\"detail-desc-img\"]'); return i && i.complete && i.naturalWidth > 0; }", timeout=8000)
                page.wait_for_timeout(240)
                st = desc_ui_state()
                check(st['exists'] and st['productId'] == product_id and st['src'] == exp, f"{product_id}: 상품 상세 설명 섹션 · 이미지 경로 {st.get('src')}")
                check(st['h2'] == '상품 상세 설명' and st['alt'].endswith('상품 상세 설명') and len(st['alt']) > 10, f"{product_id}: '상품 상세 설명' 제목 + 대체 텍스트({st['alt']})")
                check(st['complete'] and st['nw'] == 700 and st['nh'] >= 1500, f"{product_id}: 상세 설명 이미지 naturalWidth={st['nw']} · 높이 {st['nh']}px 로드")
                check(abs(st['cw'] - st['scw']) <= 1 and abs(st['fw'] - st['scw']) <= 1 and st['sw'] <= st['scw'] + 1,
                      f"{product_id}: 상세 설명 이미지가 모달 폭에 여백 없이 꽉 차게 표시 (img {st['cw']}px · frame {st['fw']}px · 모달 {st['scw']}px · 가로 넘침 {st['sw'] - st['scw']}px)")
                check(st['luxury'] == luxury, f"{product_id}: 백화점 상세 변주 클래스 {'적용' if luxury else '미적용'}")
                if shot_name:
                    wait_toasts_clear(page)
                    page.evaluate("""() => { const sc = document.getElementById('detail-scroll'); const sec = document.querySelector('#detail-layer.active [data-testid="detail-desc"]'); if (sc && sec) sc.scrollTop += Math.round(sec.getBoundingClientRect().top - sc.getBoundingClientRect().top) - 8; }""")
                    page.wait_for_timeout(320)
                    pth = os.path.join(SHOTS, shot_name)
                    page.screenshot(path=pth)
                    shots_to_verify.append(pth)
                return st

            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(320)
            open_platform(page, 'all')
            open_product_detail(page, 'ots1')
            st = check_desc('ots1', '36-detail-desc-fashion-otsinsa.png')
            check(st['prevId'] == 'mall-panel' or 'mall-panel' in st['prevClass'], f"모노옷장 패션 상세: 구매·쿠폰 영역(mall-panel) 바로 아래에 상세 설명 배치 (이전 형제: {st['prevId'] or st['prevClass']})")
            close_detail(page)
            open_product_detail(page, 'p44')
            check_desc('p44', '37-detail-desc-beauty-living.png')
            close_detail(page)
            open_product_detail(page, 'elec2')
            check_desc('elec2', '38-detail-desc-tech-lightning.png')
            close_detail(page)
            open_product_detail(page, 'p1')
            check_desc('p1')
            close_detail(page)
            open_product_detail(page, 'p9')
            check_desc('p9')
            close_detail(page)
            page.locator('[data-testid="ad-card"][data-id="ad1"] [data-testid="ad-cta-btn"]').click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_timeout(270)
            check_desc('ad1')
            close_detail(page)

            open_dept(page); page.wait_for_timeout(320)
            open_luxury_detail(page, 'lux_food1')
            st = check_desc('lux_food1', '39-detail-desc-gourmet.png', luxury=True)
            check('luxury-perks' in st['prevClass'] or st['prevId'] == 'luxury-perks', f"백화점 고메상품: VIP 혜택 아래에 상세 설명 배치 (이전 형제: {st['prevClass']})")
            check('ATELIER DETAIL' in st['badge'], f"백화점 상세 설명 배지: {st['badge']}")
            close_detail(page)
            open_luxury_detail(page, 'lux9')
            check_desc('lux9', '40-detail-desc-luxury-fashion.png', luxury=True)
            close_detail(page)
            open_luxury_detail(page, 'lux15')
            check_desc('lux15', luxury=True)
            close_detail(page)
            open_luxury_detail(page, 'lux5')
            check_desc('lux5', luxury=True)
            close_detail(page)

            saved_gen = read_saved(page).get('generated') or []
            check(len(saved_gen) >= 1, f"저장된 실시간 생성 상품 {len(saved_gen)}종 확인")
            gen_item = saved_gen[0]
            gen_stem = os.path.splitext(os.path.basename(gen_item.get('photo') or gen_item.get('imgWide') or 'p1.webp'))[0]
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(320)
            open_platform(page, 'all')
            open_product_detail(page, gen_item['id'])
            check_desc(gen_item['id'], exp_src=f'assets/details/{gen_stem}.webp')
            close_detail(page)

            # ------------------------------------------------------------
            # ------------------------------------------------------------
            print('\n[14c] v13: 가격비교 → 쇼핑몰 상품 판매 페이지 · 몰 전용 쿠폰(5%·1,000원) 즉시 할인 · 리뷰/상세 이미지 · 전 상품 detailImg 전수')
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(320)
            open_platform(page, 'all')
            # (1) 가격비교 화면: 비교와 몰 선택 진입에 집중 (리뷰·상세 설명 이미지는 판매 페이지에서)
            open_product_detail(page, 'p1')
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'compare', 'p1: 상상 포털에서 열면 가격비교 뷰(data-view=compare)')
            check(page.locator('[data-testid="offer-row"]').count() == 3, 'p1: 몰별 가격비교 3개 몰 행 표시')
            check(page.locator('[data-testid="detail-desc"]').count() == 0 and page.locator('[data-testid="review-section"]').count() == 0,
                  '가격비교 뷰에는 리뷰·상품 설명 이미지를 두지 않음(몰 판매 페이지로 이동)')
            check(page.locator('[data-testid="go-mall-sale-btn"]').count() == 1 and '판매 페이지로 이동' in page.inner_text('[data-testid="go-mall-sale-btn"]'),
                  '가격비교 뷰에 선택 몰 판매 페이지 이동 버튼 표시')
            wait_toasts_clear(page)
            page.evaluate("""() => { const sc = document.getElementById('detail-scroll'); const c = document.querySelector('.compare-card'); if (sc && c) sc.scrollTop += Math.round(c.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8); }""")
            page.wait_for_timeout(300)
            shot_cmp = os.path.join(SHOTS, '41-v13-compare-to-mall.png')
            page.screenshot(path=shot_cmp)
            shots_to_verify.append(shot_cmp)
            # (2) 몰 행 클릭 → 새빵 전용 상품 판매 페이지 (브랜드 컬러/헤더 · ← 가격비교로 돌아가기)
            page.locator('[data-testid="offer-row"][data-pid-test="coupbang"]').click()
            page.wait_for_timeout(290)
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'coupbang',
                  '새빵 몰 행 클릭 → 새빵 상품 판매 페이지(data-view=mall) 진입')
            check(page.inner_text('[data-testid="back-to-compare"]').strip() == '← 가격비교로 돌아가기', '판매 페이지 상단 ← 가격비교로 돌아가기 버튼 포함')
            check(page.locator('[data-testid="mall-sale-header"]').count() == 1 and '새빵' in page.inner_text('.mall-sale-sheet .detail-header-title') and '판매 페이지' in page.inner_text('.mall-sale-sheet .detail-header-title'),
                  f"판매 페이지 전용 헤더: {page.inner_text('.mall-sale-sheet .detail-header-title')}")
            brand_style = page.evaluate("""() => {
                const sh = document.querySelector('.mall-sale-sheet');
                const hd = sh.querySelector('.detail-header');
                const sb = sh.querySelector('[data-testid="mall-sale-header"]');
                return { pc: getComputedStyle(sh).getPropertyValue('--pc').trim(), hdImg: getComputedStyle(hd).backgroundImage,
                         titleColor: getComputedStyle(hd.querySelector('.detail-header-title')).color,
                         sbImg: getComputedStyle(sb).backgroundImage, plat: sh.dataset.platform };
            }""")
            check(brand_style['plat'] == 'coupbang' and brand_style['pc'].lower() == '#e11d48' and 'gradient' in brand_style['hdImg'] and 'gradient' in brand_style['sbImg'] and brand_style['titleColor'] == 'rgb(255, 255, 255)',
                  f"새빵 브랜드 컬러/헤더 적용: {brand_style}")
            # (3) 판매 페이지 리뷰·상품 설명 이미지 표시
            check(page.locator('[data-testid="review-section"]').count() == 1 and page.get_attribute('[data-testid="review-section"]', 'data-pid') == 'coupbang'
                  and page.locator('[data-testid="review-item"]').count() >= 3 and page.locator('[data-testid="review-form"]').count() == 1,
                  '판매 페이지에 새빵 리뷰·별점·작성 폼 표시')
            page.wait_for_function("() => { const i = document.querySelector('#detail-layer.active [data-testid=\"detail-desc-img\"]'); return i && i.complete && i.naturalWidth > 0; }", timeout=8000)
            desc_state = page.evaluate("""() => { const i = document.querySelector('#detail-layer.active [data-testid="detail-desc-img"]'); const sec = i.closest('[data-testid="detail-desc"]'); return {nw: i.naturalWidth, nh: i.naturalHeight, src: i.getAttribute('src'), pid: sec.dataset.productId}; }""")
            check(desc_state['nw'] == 700 and desc_state['nh'] >= 1500 and desc_state['src'] == 'assets/details/p1.webp' and desc_state['pid'] == 'p1',
                  f"판매 페이지 상품 설명 이미지 정상 로드: {desc_state}")
            # (4) 몰 전용 추가 쿠폰(5% · 최대 5,000원) 다운로드 → 즉시 적용 할인
            mec_info = page.evaluate("""() => { const m = document.querySelector('[data-testid="mall-coupon-item"]'); const b = m.querySelector('[data-testid="mall-coupon-claim-btn"]'); return {type: m.dataset.couponType, value: m.dataset.couponValue, amount: m.dataset.amount, claimed: m.dataset.claimed, applied: m.dataset.applied, btn: b.innerText.trim(), id: m.dataset.couponId}; }""")
            price_before = int(page.get_attribute('[data-testid="final-price"]', 'data-value'))
            check(mec_info['id'] == 'mall-coupbang-p1' and mec_info['type'] == 'percent' and mec_info['value'] == '5' and mec_info['amount'] == '5000' and mec_info['claimed'] == 'false' and '다운로드' in mec_info['btn'],
                  f"p1 새빵 판매 페이지 전용 5% 추가 쿠폰(최대 5,000원) 다운로드 버튼: {mec_info}")
            check(price_before == 84000, f"기존 기본+중복(비밀 15%)+카드 조합(-25,000원) 적용 상태 유지: {price_before}원")
            wait_toasts_clear(page)
            page.evaluate("() => { const sc = document.getElementById('detail-scroll'); if (sc) sc.scrollTop = 0; }")
            page.wait_for_timeout(340)
            shot_sale = os.path.join(SHOTS, '42-v13-mall-sale-page.png')
            page.screenshot(path=shot_sale)
            shots_to_verify.append(shot_sale)
            page.evaluate("""() => { const sc = document.getElementById('detail-scroll'); const el = document.querySelector('[data-testid="mall-exclusive-coupon"]'); if (sc && el) sc.scrollTop += Math.round(el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8); }""")
            page.wait_for_timeout(300)
            page.locator('[data-testid="mall-coupon-claim-btn"]').click()
            page.wait_for_timeout(320)
            price_after = int(page.get_attribute('[data-testid="final-price"]', 'data-value'))
            check(price_before - price_after == 5000 and price_after == 79000, f"5% 몰 전용 쿠폰 다운로드 → 즉시 -5,000원 적용: {price_before:,} → {price_after:,}원")
            check(page.locator('#detail-layer.active [data-testid="detail-summary"]').count() == 0
                  and '쿠폰 적용' in page.inner_text('[data-testid="coupon-apply-label"]'),
                  'v20: 몰 전용 쿠폰 적용 후에도 결제 금액 요약 카드 없음 · 쿠폰 요약 행 유지')
            mec_after = page.evaluate("""() => { const m = document.querySelector('[data-testid="mall-coupon-item"]'); return {claimed: m.dataset.claimed, applied: m.dataset.applied, btn: m.querySelector('[data-testid="mall-coupon-claim-btn"]').innerText.trim(), status: m.querySelector('[data-testid="mall-coupon-status"]').innerText.trim()}; }""")
            check(mec_after['claimed'] == 'true' and mec_after['applied'] == 'true' and '적용 중' in mec_after['btn'] and '-5,000원' in mec_after['status'], f"몰 전용 쿠폰 발급·즉시 적용 상태 표시: {mec_after}")
            saved_mec = read_saved(page)
            check(saved_mec['claimedCoupons'].get('mall-coupbang-p1') is True and saved_mec.get('couponPicks', {}).get('coupbang|p1', {}).get('mall') == 'mall-coupbang-p1',
                  '몰 전용 쿠폰 발급·적용 상태 localStorage 저장')
            wait_toasts_clear(page)
            shot_applied = os.path.join(SHOTS, '43-v13-mall-coupon-applied.png')
            page.screenshot(path=shot_applied)
            shots_to_verify.append(shot_applied)
            # (5) 판매 페이지에서 리뷰·상세 설명 이미지 배치 스크린샷
            page.evaluate("""() => { const sc = document.getElementById('detail-scroll'); const el = document.querySelector('#detail-layer.active [data-testid="detail-desc"]'); if (sc && el) sc.scrollTop += Math.round(el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 6); }""")
            page.wait_for_timeout(360)
            wait_toasts_clear(page)
            shot_desc = os.path.join(SHOTS, '44-v13-sale-reviews-desc.png')
            page.screenshot(path=shot_desc)
            shots_to_verify.append(shot_desc)
            # 가격비교로 돌아가면 몰 전용 쿠폰 할인도 그대로 반영
            page.locator('[data-testid="back-to-compare"]').click()
            page.wait_for_timeout(350)
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'compare' and int(page.get_attribute('[data-testid="final-price"]', 'data-value')) == 79000,
                  '← 가격비교로 돌아가기 → 가격비교 뷰에서도 몰 전용 쿠폰 할인 유지(79,000원)')
            close_detail(page)
            # (6) 3만원 미만 상품은 1,000원 정액 몰 전용 쿠폰 (p9 새빵 21,900원)
            open_product_detail(page, 'p9')
            page.locator('[data-testid="offer-row"][data-pid-test="coupbang"]').click()
            page.wait_for_timeout(290)
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'coupbang', 'p9 새빵 판매 페이지 진입')
            mec9 = page.evaluate("""() => { const m = document.querySelector('[data-testid="mall-coupon-item"]'); return {type: m.dataset.couponType, value: m.dataset.couponValue, amount: m.dataset.amount, btn: m.querySelector('[data-testid="mall-coupon-claim-btn"]').innerText.trim()}; }""")
            check(mec9['type'] == 'fixed' and mec9['value'] == '1000' and mec9['amount'] == '1000' and '1,000원' in mec9['btn'], f"p9(21,900원) 판매 페이지 전용 1,000원 정액 쿠폰 표시: {mec9}")
            p9_before = int(page.get_attribute('[data-testid="final-price"]', 'data-value'))
            page.locator('[data-testid="mall-coupon-claim-btn"]').click()
            page.wait_for_timeout(300)
            p9_after = int(page.get_attribute('[data-testid="final-price"]', 'data-value'))
            check(p9_before == 24900 and p9_after == 23900 and p9_before - p9_after == 1000, f"p9 1,000원 몰 전용 쿠폰 다운로드 → 즉시 할인 {p9_before:,} → {p9_after:,}원")
            check(page.locator('[data-testid="review-section"]').count() == 1 and page.get_attribute('[data-testid="review-section"]', 'data-pid') == 'coupbang', 'p9 판매 페이지에도 새빵 리뷰 표시')
            close_detail(page)
            # (7) 단독판매·개별 몰 사이트 진입은 판매 페이지 바로 열림
            open_product_detail(page, 'elec2')
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'lightning' and page.locator('[data-testid="review-section"]').count() == 1 and page.locator('[data-testid="detail-desc"]').count() == 1,
                  '단독판매 상품(elec2)은 포털에서도 번개전자 판매 페이지로 바로 열려 리뷰·상세 이미지 표시')
            close_detail(page)
            open_platform(page, 'nava')
            page.locator('[data-testid="product-list"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_timeout(290)
            check(page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall' and page.get_attribute('[data-testid="mall-sale-page"]', 'data-platform') == 'nava'
                  and page.get_attribute('[data-testid="review-section"]', 'data-pid') == 'nava',
                  '개별 몰 사이트(풀마켓)에서 상품 클릭 → 풀마켓 판매 페이지로 바로 열림 + 풀마켓 리뷰')
            nava_mec = page.evaluate("""() => { const m = document.querySelector('[data-testid="mall-coupon-item"]'); return {id: m.dataset.couponId, type: m.dataset.couponType, value: m.dataset.couponValue}; }""")
            check(nava_mec['id'] == 'mall-nava-p1' and nava_mec['type'] == 'percent' and nava_mec['value'] == '5', f"풀마켓 p1 판매 페이지 전용 쿠폰도 몰·상품별 별도 발급: {nava_mec}")
            close_detail(page)
            # (8) 전 상품(일반 79 + 광고 4 + 백화점 26 + 실시간 생성 + 레거시 customProducts) detailImg 전수 확인 및 로드 에러 0
            detail_all = page.evaluate("""() => {
                const all = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS, ...IS.AD_UNITS, ...IS.LUXURY_PRODUCTS];
                const gen = IS.generateImaginaryProduct([]);
                const stored = (JSON.parse(localStorage.getItem('imaginary-shopping-v1') || '{}').generated) || [];
                const items = [...all, ...stored, gen].map((p) => {
                    const info = IS.resolveDetailInfo(p);
                    return { id: p.id, src: info.src, dynamic: !!info.dynamic, detailImg: p.detailImg || '', gen: !!p.isGenerated };
                });
                const genTpl = Object.values(IS.GEN_ITEMS).flat().map((t) => ({ photo: t.photo, src: IS.resolveDetailInfo({ category: '리빙', photo: t.photo }).src, ok: IS.hasDetailAsset(t.photo) }));
                return { items, genTpl, totalCatalog: all.length, genSample: { id: gen.id, detailImg: gen.detailImg || '', photo: gen.photo } };
            }""")
            check(detail_all['totalCatalog'] == 159, f"카탈로그 전 상품 159종(일반 129 + 광고 4 + 백화점 26) 확인: {detail_all['totalCatalog']}")
            bad_src = [x for x in detail_all['items'] if not re.match(r'^assets/details/[a-z0-9_]+\.webp$', x['src']) or x['dynamic']]
            check(len(detail_all['items']) >= 161 and len(bad_src) == 0, f"일반·광고·백화점·실시간 생성·저장 생성 전부 detailImg 확정(동적 폴백 0): {len(detail_all['items'])}종")
            uniq_srcs = sorted(set(x['src'] for x in detail_all['items']))
            missing_files = [s for s in uniq_srcs if not os.path.isfile(os.path.join(ROOT, s))]
            check(len(missing_files) == 0, f"전 상품 detailImg {len(uniq_srcs)}개 파일 디스크 존재(누락 {missing_files[:5]})")
            check(all(g['ok'] and g['src'].startswith('assets/details/') for g in detail_all['genTpl']) and len(detail_all['genTpl']) == 50, 'GEN_ITEMS 실시간 생성 템플릿 50종 photo ↔ assets/details 1:1 매칭')
            check(detail_all['genSample']['detailImg'].startswith('assets/details/') and detail_all['genSample']['photo'].startswith('assets/products/'), f"새로 생성한 상품도 대표 이미지+detailImg 동시 첨부: {detail_all['genSample']}")
            load_res = page.evaluate("""async () => {
                const all = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS, ...IS.AD_UNITS, ...IS.LUXURY_PRODUCTS];
                const urls = Array.from(new Set(all.map((p) => IS.resolveDetailInfo(p).src)));
                const bad = [];
                await Promise.all(urls.map((u) => new Promise((res) => {
                    const im = new Image();
                    im.onload = () => { if (!(im.naturalWidth > 0)) bad.push(u); res(); };
                    im.onerror = () => { bad.push(u); res(); };
                    im.src = u;
                })));
                return { count: urls.length, bad };
            }""")
            check(load_res['count'] == 159 and len(load_res['bad']) == 0, f"전 상품 159종 detailImg 브라우저 로드 성공·로드 에러 0건 (실패 {len(load_res['bad'])})")
            # 매칭 불가한 임의 동적 상품: 카테고리 폴백 + 캔버스 상세 이미지 즉시 생성
            dyn = page.evaluate("""async () => {
                const probe = { id: 'custom-probe', brand: '커스텀브랜드', name: '커스텀 임의 상품', category: '리빙', tagline: '가벼운 데일리 소품 · 접이식', tags: ['무료배송', '신제품'], specs: ['접이식', '경량'], msrp: 39000, street: 29000, palette: ['#0ea5e9', '#bae6fd'], offers: [{ pid: 'coupbang', price: 29000 }], photo: '' };
                const info = IS.resolveDetailInfo(probe);
                const url = await IS.renderDynamicDetail(probe);
                const bid = IS.brandIdentityOf ? IS.brandIdentityOf(probe) : null;
                const p1 = IS.BASE_PRODUCTS.find((p) => p.id === 'p1');
                const bid1 = IS.brandIdentityOf ? IS.brandIdentityOf(p1) : null;
                const bidAgain = IS.brandIdentityOf ? IS.brandIdentityOf(probe) : null;
                return { info, dynamic: !!info.dynamic, prefix: url.slice(0, 23), len: url.length, bid, bid1, deterministic: JSON.stringify(bid) === JSON.stringify(bidAgain) };
            }""")
            check(dyn['dynamic'] is True and dyn['info']['src'] == 'assets/details/p44.webp' and dyn['prefix'].startswith('data:image/jpeg') and dyn['len'] > 15000,
                  f"매칭 불가한 임의 동적 상품: 카테고리 폴백(p44) + 캔버스 상세 이미지 즉시 생성({dyn['prefix']}…, {dyn['len']}자)")
            bid = dyn.get('bid') or {}
            bid1 = dyn.get('bid1') or {}
            check(bool(bid) and dyn['deterministic'] and bid.get('brand') == '커스텀브랜드' and bid.get('monogram') == '커'
                  and bid.get('brandEn') == 'KEOSEUTEOMBEURAENDEU' and bid.get('categoryEn') == 'LIVING ATELIER'
                  and bid.get('palette') == ['#0ea5e9', '#bae6fd'] and bid.get('mood') and bid.get('story', '').startswith('커스텀브랜드는')
                  and bid1.get('monogram') == '아' and bid1.get('brandEn') == 'AURARAEPSEU' and bid1.get('categoryEn') == 'TECH LAB'
                  and bid1.get('palette') == ['#6366f1', '#c7d2fe'] and bid1.get('story', '').startswith('아우라랩스는'),
                  f"v23: 동적 상세 렌더러 가상 브랜드 로고·워드마크·무드(IS.brandIdentityOf) — 커스텀브랜드 모노그램 '{bid.get('monogram')}' · {bid.get('brandEn')} · '{bid.get('mood')}' · 팔레트 {bid.get('palette')} / p1 {bid1.get('monogram')}·{bid1.get('brandEn')}·{bid1.get('palette')}")
            canvas_px = page.evaluate("""async () => {
                const probe = { id: 'custom-probe', brand: '커스텀브랜드', name: '커스텀 임의 상품', category: '리빙', tagline: '가벼운 데일리 소품 · 접이식', tags: ['무료배송', '신제품'], specs: ['접이식', '경량'], msrp: 39000, street: 29000, palette: ['#0ea5e9', '#bae6fd'], offers: [{ pid: 'coupbang', price: 29000 }], photo: '' };
                const url = await IS.renderDynamicDetail(probe);
                const im = new Image();
                await new Promise((res) => { im.onload = res; im.src = url; });
                const cv = document.createElement('canvas'); cv.width = 700; cv.height = 1840;
                const cx = cv.getContext('2d', {willReadFrequently: true}); cx.drawImage(im, 0, 0);
                const emblem = cx.getImageData(700 - 44 - 68 + 6, 30 + 6, 1, 1).data;
                const band = cx.getImageData(8, 1020 + 8, 1, 1).data;
                const head = cx.getImageData(8, 8, 1, 1).data;
                return {emblem: Array.from(emblem), band: Array.from(band), head: Array.from(head)};
            }""")
            def _near(rgb, hex_c, tol=34):
                h = hex_c.lstrip('#'); t = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
                return all(abs(rgb[i] - t[i]) <= tol for i in range(3))
            def _in_gradient(rgb, hex1, hex2, tol=30):
                c1 = [int(hex1.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]
                c2 = [int(hex2.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]
                return any(all(abs(rgb[k] - (c1[k] + (c2[k] - c1[k]) * t / 10)) <= tol for k in range(3)) for t in range(11))
            check(_in_gradient(canvas_px['emblem'], '#0ea5e9', '#bae6fd') and _in_gradient(canvas_px['band'], '#0ea5e9', '#bae6fd') and _near(canvas_px['head'], '#e11d48', 48),
                  f"v23: 동적 상세 캔버스에 브랜드 엠블럼 배지(우상단)·브랜드 무드 밴드(사진 아래)가 팔레트 색으로 실제 그려짐: 엠블럼 {canvas_px['emblem']} · 밴드 {canvas_px['band']} · 헤더 {canvas_px['head']}")
            # 레거시 localStorage customProducts 키도 generated로 마이그레이션 + detailImg 확정
            page.evaluate("""() => {
                const s = JSON.parse(localStorage.getItem('imaginary-shopping-v1'));
                s.customProducts = [{ id: 'custom-legacy-1', brand: '레거시브랜드', name: '레거시브랜드 데일리 파우치', category: '패션', msrp: 49000, street: 32900, tagline: '가벼운 데일리 · 방수', tags: ['무료배송'], rating: 4.5, reviews: 30, anchor: 0, photo: 'assets/products/p8.webp' }];
                localStorage.setItem('imaginary-shopping-v1', JSON.stringify(s));
            }""")
            page.reload(wait_until='load')
            page.wait_for_selector('[data-testid="product-grid"]', timeout=6000)
            page.wait_for_timeout(400)
            custom_check = page.evaluate("""() => {
                const s = JSON.parse(localStorage.getItem('imaginary-shopping-v1') || '{}');
                const g = (s.generated || []).find((x) => x.id === 'custom-legacy-1');
                const info = g ? IS.resolveDetailInfo(g) : null;
                return { found: !!g, photo: g && g.photo, detailImg: g && g.detailImg, src: info && info.src, dynamic: info && info.dynamic, legacyKeyRemoved: !('customProducts' in s) };
            }""")
            check(custom_check['found'] and custom_check['src'] == 'assets/details/p8.webp' and custom_check['legacyKeyRemoved'], f"레거시 customProducts → generated 마이그레이션·detailImg 확정: {custom_check}")

            # ------------------------------------------------------------
            print('\n[14d] v14: 기존 5개 카테고리 균등 +50종 신상품 · 신규 브랜드 · AI 실사 50장 · 상세 이미지 50장')
            v14 = page.evaluate("""() => {
                const base = IS.BASE_PRODUCTS, elec = IS.ELEC_PRODUCTS, ad = IS.AD_UNITS, lux = IS.LUXURY_PRODUCTS;
                const newBaseIds = Array.from({length: 40}, (_, i) => 'p' + (51 + i));
                const newElecIds = Array.from({length: 10}, (_, i) => 'elec' + (21 + i));
                const newIds = [...newBaseIds, ...newElecIds];
                const newSet = new Set(newIds);
                const all = [...base, ...elec];
                const oldProducts = [...all.filter(p => !newSet.has(p.id)), ...ad, ...lux];
                const oldBrands = new Set(oldProducts.map(p => p.brand));
                const newProducts = newIds.map(id => all.find(p => p.id === id)).filter(Boolean);
                const newBrands = newProducts.map(p => p.brand);
                const brandCountsAll = {};
                [...all, ...ad].forEach(p => { brandCountsAll[p.brand] = (brandCountsAll[p.brand] || 0) + 1; });
                const brandCats = {};
                [...all, ...ad].forEach(p => { (brandCats[p.brand] = brandCats[p.brand] || new Set()).add(p.category); });
                const added = {};
                newProducts.forEach(p => { added[p.category] = (added[p.category] || 0) + 1; });
                const cats = Array.from(new Set(all.map(p => p.category))).sort();
                const newByCat = {};
                newProducts.forEach(p => { (newByCat[p.category] = newByCat[p.category] || []).push(p.id); });
                return {
                    newCount: newProducts.length, missing: newIds.filter(id => !all.some(p => p.id === id)),
                    added, cats, newBrands, newBrandUnique: new Set(newBrands).size,
                    newBrandOldCollision: newBrands.filter(b => oldBrands.has(b)),
                    newBrandReuse: newBrands.filter(b => brandCountsAll[b] !== 1),
                    newBrandMultiCat: newBrands.filter(b => brandCats[b] && brandCats[b].size > 1),
                    photoBad: newProducts.filter(p => p.photo !== `assets/products/${p.id}.webp`).map(p => p.id),
                    detailBad: newProducts.filter(p => p.detailImg !== `assets/details/${p.id}.webp`).map(p => p.id),
                    newGeneralExcl: newProducts.filter(p => p.offers.length === 1 && p.exclusivePlatform !== 'lightning').map(p => [p.id, p.exclusivePlatform]),
                    newGeneralCount: newProducts.filter(p => p.category !== '가전').length,
                    newElecExcl: newProducts.filter(p => p.category === '가전' && p.exclusivePlatform === 'lightning').map(p => p.id),
                    newElecShared: newProducts.filter(p => p.category === '가전' && !p.exclusivePlatform).map(p => p.id),
                    newElecSharedOk: newProducts.filter(p => p.category === '가전' && !p.exclusivePlatform).every(p => p.offers.length >= 2 && p.offers.some(o => o.pid === 'lightning') && p.offers.filter(o => o.pid !== 'lightning').every(o => ['coupbang', 'nava', '12st', 'alibana'].includes(o.pid))),
                    newByCat, ids: newIds
                };
            }""")
            check(v14['newCount'] == 50 and len(v14['missing']) == 0, f"v14 신상품 50종(p51~p90 · elec21~elec30) 존재 확인 (누락 {v14['missing'][:5]})")
            check(v14['added'] == {'테크': 10, '패션': 10, '식품': 10, '리빙': 10, '가전': 10},
                  f"기존 카테고리 체계 유지 — 테크·패션·식품·리빙·가전 각 정확히 +10종 균등 추가: {v14['added']}")
            check(v14['cats'] == sorted(['테크', '패션', '식품', '리빙', '가전']), f"카테고리 체계는 기존 그대로(신규 카테고리 0): {v14['cats']}")
            check(v14['newBrandUnique'] == 50 and len(v14['newBrandOldCollision']) == 0 and len(v14['newBrandReuse']) == 0 and len(v14['newBrandMultiCat']) == 0,
                  f"신규 가상 브랜드 50개 전부 새 이름(기존 충돌 {v14['newBrandOldCollision'][:3]}) · 1브랜드=1상품=1카테고리 (재사용 {v14['newBrandReuse'][:3]} · 다카테고리 {v14['newBrandMultiCat'][:3]})")
            gen_excl = sorted((x[0], x[1]) for x in v14['newGeneralExcl'])
            check(gen_excl == sorted([('p53', 'coupbang'), ('p70', 'alibana'), ('p78', '12st'), ('p85', 'nava')]) and v14['newGeneralCount'] == 40,
                  f"일반 쇼핑몰 신상품 40종 중 4종(10%)만 한 몰 단독판매(새빵·직구포트·타임픽·풀마켓 각 1종): {gen_excl}")
            check(len(v14['newElecExcl']) == 5 and len(v14['newElecShared']) == 5 and v14['newElecSharedOk'],
                  f"번개전자 신상품 10종 중 5종 단독·5종 공유(공유 상품은 번개전자 포함 2~4몰) → 기존 포함 30종 중 15종(50%) 단독: excl={v14['newElecExcl']}")
            check(len(v14['photoBad']) == 0 and len(v14['detailBad']) == 0,
                  f"신상품 50종 대표 사진(assets/products/{{id}}.webp) · detailImg(assets/details/{{id}}.webp) 100% 규칙 일치 (사진 불일치 {len(v14['photoBad'])} · 상세 불일치 {len(v14['detailBad'])})")
            from PIL import Image as _PILI
            new_photo_bad = [pid for pid in v14['ids'] if not os.path.isfile(os.path.join(ROOT, 'assets', 'products', f'{pid}.webp'))]
            new_detail_bad = []
            for pid in v14['ids']:
                fp = os.path.join(ROOT, 'assets', 'details', f'{pid}.webp')
                if not os.path.isfile(fp):
                    new_detail_bad.append((pid, 'missing'))
                    continue
                with _PILI.open(fp) as im:
                    w, h = im.size
                if w != 700 or not (1500 <= h <= 2400):
                    new_detail_bad.append((pid, w, h))
            check(len(new_photo_bad) == 0 and len(new_detail_bad) == 0,
                  f"신상품 AI 실사 사진 50장 · 카테고리별 상세 설명 이미지 50장 디스크 존재(상세 전부 700px 폭 세로형): 사진 누락 {new_photo_bad[:3]} · 상세 이상 {new_detail_bad[:3]}")
            new_load = page.evaluate("""async () => {
                const ids = [...Array(40)].map((_, i) => 'p' + (51 + i)).concat([...Array(10)].map((_, i) => 'elec' + (21 + i)));
                const badP = [], badD = [];
                await Promise.all(ids.map((id) => new Promise((res) => {
                    const ip = new Image();
                    ip.onload = () => { if (!(ip.naturalWidth === 720 && ip.naturalHeight === 720)) badP.push([id, ip.naturalWidth, ip.naturalHeight]); res(); };
                    ip.onerror = () => { badP.push([id, 'error']); res(); };
                    ip.src = `assets/products/${id}.webp`;
                })));
                await Promise.all(ids.map((id) => new Promise((res) => {
                    const id2 = new Image();
                    id2.onload = () => { if (!(id2.naturalWidth === 700 && id2.naturalHeight >= 1500)) badD.push([id, id2.naturalWidth, id2.naturalHeight]); res(); };
                    id2.onerror = () => { badD.push([id, 'error']); res(); };
                    id2.src = `assets/details/${id}.webp`;
                })));
                return { photoOk: ids.length - badP.length, detailOk: ids.length - badD.length, badP, badD };
            }""")
            check(new_load['photoOk'] == 50 and new_load['detailOk'] == 50,
                  f"신상품 실사 사진 50장(720×720) · 상세 설명 이미지 50장(700px 폭) 브라우저 로드 성공: 사진 {new_load['photoOk']}/50, 상세 {new_load['detailOk']}/50 (불량 {new_load['badP'][:2]}{new_load['badD'][:2]})")

            # 카테고리 필터별 신상품 +10종 노출 확인
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(320)
            open_platform(page, 'all')
            for cname, exp_ids in [('테크', [f'p{i}' for i in range(51, 61)]), ('패션', [f'p{i}' for i in range(61, 71)]),
                                    ('식품', [f'p{i}' for i in range(71, 81)]), ('리빙', [f'p{i}' for i in range(81, 91)]),
                                    ('가전', [f'elec{i}' for i in range(21, 31)])]:
                page.locator(f'[data-testid="cat-chip"][data-cat="{cname}"]').click()
                page.wait_for_timeout(280)
                ids_in_cat = page.evaluate("Array.from(document.querySelectorAll('[data-testid=\"product-grid\"] [data-testid=\"product-card\"]')).map(c => c.dataset.id)")
                got_new = [x for x in exp_ids if x in ids_in_cat]
                check(len(got_new) == 10, f"카테고리 '{cname}' 필터에 v14 신상품 10종 모두 노출 ({len(got_new)}/10)")
            # 신상품 피드 스크린샷 (테크 필터 · p51~p60)
            page.locator('[data-testid="cat-chip"][data-cat="테크"]').click()
            page.wait_for_timeout(320)
            page.evaluate("""() => {
                const m = document.getElementById('main');
                const card = document.querySelector('[data-testid="product-grid"] [data-testid="product-card"][data-id="p51"]');
                if (m && card) m.scrollTop = Math.max(0, card.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 8);
            }""")
            page.wait_for_function("[...document.querySelectorAll('[data-testid=\"product-grid\"] [data-id] .card-media img')].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
            page.wait_for_timeout(320)
            wait_toasts_clear(page)
            shot_nf = os.path.join(SHOTS, '46-v14-new-products-feed.png')
            page.screenshot(path=shot_nf)
            shots_to_verify.append(shot_nf)
            check(page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p51"]').count() == 1 and page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p60"]').count() == 1,
                  '테크 신상품 피드 카드(p51~p60) 렌더링 확인')
            page.locator('[data-testid="cat-chip"][data-cat="전체"]').click()
            page.wait_for_timeout(300)

            # 카테고리별 신상품 판매 페이지·리뷰·상세 설명 이미지 (5개 카테고리)
            open_product_detail(page, 'p61')
            st = check_desc('p61', '47-v14-new-fashion-detail.png')
            check(page.locator('#detail-layer.active [data-testid="review-section"]').count() == 1 and page.locator('#detail-layer.active [data-testid="mall-coupon-item"]').count() == 1,
                  '신상품 패션(p61) 판매 페이지: 리뷰·별점 섹션 + 몰 전용 추가 쿠폰 표시')
            close_detail(page)
            open_product_detail(page, 'p71')
            check_desc('p71', '48-v14-new-food-detail.png')
            close_detail(page)
            open_product_detail(page, 'p81')
            check_desc('p81')
            close_detail(page)
            open_product_detail(page, 'p51')
            check_desc('p51')
            close_detail(page)
            open_product_detail(page, 'elec21')
            st = check_desc('elec21', '49-v14-new-lightning-detail.png')
            check(page.locator('#detail-layer.active [data-testid="review-section"]').count() == 1 and page.locator('#detail-layer.active [data-testid="mall-coupon-item"]').count() == 1,
                  '신상품 가전(elec21) 번개전자 판매 페이지: 리뷰·별점 + 몰 전용 추가 쿠폰 표시')
            check('번개전자' in page.get_attribute('[data-testid="detail-sheet"]', 'data-view') or page.get_attribute('[data-testid="detail-sheet"]', 'data-view') == 'mall',
                  '번개전자 단독 신상품(elec21)은 판매 페이지(mall 뷰)로 바로 진입')
            close_detail(page)

            # 신상품 실시간 랭킹·쿠폰 연동(신상품도 몰별 판매량/순위 데이터 유지 · v18 목록 카드에는 표시 안 함)
            page.locator('[data-testid="nav-shop"]').click(); page.wait_for_timeout(280)
            open_platform(page, 'lightning')
            l_new = page.evaluate("""() => {
                const cards = Array.from(document.querySelectorAll('[data-testid="product-list"] [data-testid="product-card"]'));
                const newIds = Array.from({length: 10}, (_, i) => 'elec' + (21 + i));
                return cards.filter(c => newIds.includes(c.dataset.id)).map(c => ({ id: c.dataset.id, sales: Number(c.dataset.sales), rank: Number(c.dataset.rank), badge: !!c.querySelector('[data-testid="rank-badge"]'), name: (c.querySelector('[data-testid="lc-name"]') || {}).innerText || '', price: (c.querySelector('[data-testid="lc-price"]') || {}).dataset ? c.querySelector('[data-testid="lc-price"]').dataset.value : '', model: (c.querySelector('[data-testid="lc-model"]') || {}).innerText || '', buy: (c.querySelector('[data-testid="lc-buy-btn"]') || {}).innerText || '' }));
            }""")
            check(len(l_new) == 10 and all(x['sales'] > 0 and 1 <= x['rank'] <= 30 and not x['badge'] and x['name'] and x['price'] and x['model'].startswith('LE') and x['buy'] == '구매하기' for x in l_new),
                  f"번개전자 신상품 10종 실시간 판매량·순위 데이터 연동(v27: 삼성닷컴형 카드 · 상품명·모델코드·최대 혜택가·구매하기): {[(x['id'], x['sales'], x['rank']) for x in l_new[:3]]}")
            main_orders = read_saved(page).get('orders', [])
            rg_map = {'sender': (600, 18000), 'hub': (7200, 43200), 'regional': (3600, 14400)}
            bad_dwells = []
            for o in main_orders:
                dv = (o.get('delivery') or {})
                dvals = dv.get('dwells')
                plat = o.get('platform')
                groups = ['sender', 'hub', 'regional'] if plat == 'dept' else (['sender', 'hub', 'hub', 'hub', 'regional'] if plat == 'alibana' else ['sender', 'hub', 'hub', 'regional'])
                if not isinstance(dvals, list) or len(dvals) != len(groups) or any(not (isinstance(v, int) and rg_map[g][0] <= v <= rg_map[g][1]) for g, v in zip(groups, dvals)):
                    bad_dwells.append([o.get('id'), plat, dvals])
            check(len(main_orders) >= 5 and not bad_dwells,
                  f"v23: 본 테스트 주문 {len(main_orders)}건 전부 단계별 정차 시간이 범위 내 정수로 저장됨(국내 4·해외 5·백화점 3): 위반 {bad_dwells[:3]}")

            if _split_part == '1':
                _sw1 = page.evaluate("""async () => {
                    const keys = await caches.keys();
                    const out = {keys, photoCount: 0, detailCount: 0, galleryCount: 0, total: 0, hasDelivery: false, hasLeaflet: false, hasElec: 0, hasLux: 0, hasOts: 0, controlled: !!navigator.serviceWorker.controller};
                    for (const k of keys) {
                        if (!k.startsWith('is-cache-v')) continue;
                        const c = await caches.open(k);
                        const reqs = await c.keys();
                        out.total = Math.max(out.total, reqs.length);
                        out.photoCount = Math.max(out.photoCount, reqs.filter(r => r.url.includes('/assets/products/') && r.url.endsWith('.webp')).length);
                        out.detailCount = Math.max(out.detailCount, reqs.filter(r => r.url.includes('/assets/details/') && r.url.endsWith('.webp')).length);
                        out.galleryCount = Math.max(out.galleryCount, reqs.filter(r => r.url.includes('/assets/gallery/') && r.url.endsWith('.webp')).length);
                        out.hasElec = Math.max(out.hasElec, reqs.filter(r => r.url.includes('/assets/products/elec')).length);
                        out.hasLux = Math.max(out.hasLux, reqs.filter(r => r.url.includes('/assets/products/lux')).length);
                        out.hasOts = Math.max(out.hasOts, reqs.filter(r => r.url.includes('/assets/products/ots')).length);
                        out.hasDelivery = out.hasDelivery || (reqs.some(r => r.url.endsWith('/delivery.js')) && reqs.some(r => r.url.endsWith('/delivery-data.js')));
                        out.hasLeaflet = out.hasLeaflet || (reqs.some(r => r.url.endsWith('/vendor/leaflet/leaflet.js')) && reqs.some(r => r.url.endsWith('/vendor/leaflet/leaflet.css')));
                    }
                    return out;
                }""")
                ctx.storage_state(path=_split_state)
                with open(_split_state + '.meta.json', 'w', encoding='utf-8') as _mf:
                    json.dump({'results': results, 'shots_to_verify': shots_to_verify, 'console_errors': console_errors,
                               'page_errors': page_errors, 'failed_requests': failed_requests, 'sw_info_part1': _sw1}, _mf, ensure_ascii=False)
                print(f'\n[SPLIT] part 1 완료: {len(results)} checks · state → {_split_state}', flush=True)
                ctx.close()
                browser.close()
                httpd.shutdown()
                httpd.server_close()
                return
            # ------------------------------------------------------------
            # ------------------------------------------------------------
            print('\n[14] v17: UI 간결화 — 우측 상단 정렬 드롭다운(6조합) · 카드 3줄 · 상세 정보 복원 · 초슬림 결제바 · 접힌 쿠폰 · v17 스크린샷')
            page.wait_for_timeout(300)
            open_platform(page, 'all')
            wait_toasts_clear(page)
            check(page.locator('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad])').count() >= 129,
                  '메인 포털 피드 상품 카드 복귀(신상품 포함 130종)')
            check(page.locator('[data-testid="portal-toolbar"] [data-testid="sort-controls"]').count() == 1
                  and page.get_attribute('[data-testid="sort-controls"]', 'data-sort-key') == 'sales'
                  and page.get_attribute('[data-testid="sort-controls"]', 'data-sort-dir') == 'desc',
                  'v17: 메인 포털 우측 상단 정렬 드롭다운 표시 · 기본값 판매량 내림차순')
            check(page.get_attribute('[data-testid="sort-popover"]', 'hidden') is not None,
                  'v17: 정렬 팝오버는 기본 닫힘 상태')
            check(page.locator('[data-testid="sort-option-sales-desc"]').count() == 1 and page.locator('[data-testid="sort-option-sales-asc"]').count() == 1
                  and page.locator('[data-testid="sort-option-reviews-desc"]').count() == 1 and page.locator('[data-testid="sort-option-reviews-asc"]').count() == 1
                  and page.locator('[data-testid="sort-option-price-desc"]').count() == 1 and page.locator('[data-testid="sort-option-price-asc"]').count() == 1,
                  'v17: 정렬 팝오버에 판매량/리뷰 수/가격 × 높은순/낮은순 6개 선택지')
            check('active' in (page.get_attribute('[data-testid="sort-option-sales-desc"]', 'class') or ''),
                  'v17: 기본 활성 선택지 = 판매량 높은순')

            def main_grid_snapshot():
                return page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad])')).map(c => ({
                    id: c.dataset.id,
                    sales: Number(c.dataset.sales),
                    reviews: Number(c.dataset.reviews),
                    price: Number(c.dataset.price),
                    rank: Number(c.dataset.rank),
                    text: c.innerText,
                }))""")

            def mall_grid_snapshot():
                return page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="product-list"] [data-testid="product-card"]')).map(c => ({
                    id: c.dataset.id,
                    sales: Number(c.dataset.sales),
                    reviews: Number(c.dataset.reviews),
                    price: Number(c.dataset.price),
                }))""")

            snap0 = main_grid_snapshot()
            check(len(snap0) >= 129 and all(x['sales'] > 0 for x in snap0), f'메인 카드 판매량 데이터({len(snap0)}종) 모두 존재')
            check(all(a['sales'] >= b['sales'] for a, b in zip(snap0, snap0[1:])), f'메인 피드 초기 배열 = 판매량 내림차순 ({snap0[0]["sales"]:,} → {snap0[-1]["sales"]:,})')
            check(snap0[0]['rank'] == 1 and snap0[-1]['rank'] == len(snap0), f'메인 카드 판매량 순위 데이터 1위~{len(snap0)}위')
            check(not any('개 판매' in x['text'] or '급상승' in x['text'] or '정가' in x['text'] or '★' in x['text'] or '리뷰' in x['text'] for x in snap0[:20]),
                  'v18: 메인 카드에는 판매량·급상승·평점·리뷰·스펙 등 뺀 정보가 노출되지 않음')

            # v17 스크린샷 55 — 메인 포털 첫 화면 (v18: 4:5 썸네일 확대로 카드가 커져 첫 줄 2개 완전 노출)
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(350)
            shot55 = os.path.join(SHOTS, '55-v17-main-clean.png')
            page.screenshot(path=shot55)
            shots_to_verify.append(shot55)
            v17_first = page.evaluate("""() => {
                const navTop = document.querySelector('.bottom-nav').getBoundingClientRect().top;
                const adTop = document.querySelector('#bottom-ad-slot.active .bottom-ad-banner');
                const limit = Math.min(window.innerHeight, navTop, adTop ? adTop.getBoundingClientRect().top : window.innerHeight);
                const cards = Array.from(document.querySelectorAll('[data-testid="product-grid"] [data-testid="product-card"]:not([data-ad])'));
                const img = cards[0].querySelector('.card-media').getBoundingClientRect();
                return {visible: cards.filter(c => c.getBoundingClientRect().bottom <= limit).map(c => c.dataset.id), gridTop: Math.round(document.querySelector('[data-testid="product-grid"]').getBoundingClientRect().top), imgH: Math.round(img.height), imgW: Math.round(img.width)};
            }""")
            check(len(v17_first['visible']) >= 2 and v17_first['imgH'] >= 200 and abs(v17_first['imgW'] / v17_first['imgH'] - 0.8) < 0.05,
                  f'v18 스크린샷 55: 메인 포털 첫 화면 상품 카드 {v17_first["visible"]} 완전 노출 · 썸네일 {v17_first["imgW"]}×{v17_first["imgH"]}px (그리드 시작 y={v17_first["gridTop"]}px)')

            # v17 스크린샷 56 — 정렬 팝오버 열린 상태
            page.locator('[data-testid="sort-toggle"]').click()
            page.wait_for_timeout(240)
            check(page.get_attribute('[data-testid="sort-popover"]', 'hidden') is None and page.locator('[data-testid="sort-popover"]').is_visible(),
                  'v17: 정렬 버튼 클릭 → 팝오버 열림')
            shot56 = os.path.join(SHOTS, '56-v17-sort-popover.png')
            page.screenshot(path=shot56)
            shots_to_verify.append(shot56)
            page.locator('.feed-footer-note').click()
            page.wait_for_timeout(220)
            check(page.get_attribute('[data-testid="sort-popover"]', 'hidden') is not None, 'v17: 정렬 팝오버 바깥 클릭 시 닫힘')

            # 정렬 6가지 조합 — 메인 피드 (팝오버에서 한 번에 선택)
            for key, field, label in [('sales', 'sales', '판매량'), ('reviews', 'reviews', '리뷰 수'), ('price', 'price', '가격')]:
                for direction in ['desc', 'asc']:
                    if page.get_attribute('[data-testid="sort-popover"]', 'hidden') is not None:
                        page.locator('[data-testid="sort-toggle"]').click()
                        page.wait_for_timeout(140)
                    page.locator(f'[data-testid="sort-option-{key}-{direction}"]').click()
                    page.wait_for_timeout(200)
                    arr = main_grid_snapshot()
                    ok = all((a[field] >= b[field]) if direction == 'desc' else (a[field] <= b[field]) for a, b in zip(arr, arr[1:]))
                    dlabel = '높은순' if direction == 'desc' else '낮은순'
                    check(ok and len(arr) >= 129, f'메인 정렬 {label} {dlabel}: {arr[0][field]:,} → {arr[-1][field]:,} ({len(arr)}종)')
                    check(page.get_attribute('[data-testid="sort-controls"]', 'data-sort-key') == key and page.get_attribute('[data-testid="sort-controls"]', 'data-sort-dir') == direction
                          and 'active' in (page.get_attribute(f'[data-testid="sort-option-{key}-{direction}"]', 'class') or '')
                          and page.inner_text('[data-testid="sort-toggle-label"]').strip() == f'{label} {dlabel}'
                          and page.get_attribute('[data-testid="sort-popover"]', 'hidden') is not None,
                          f'정렬 선택 반영·팝오버 닫힘: 버튼 라벨 "{label} {dlabel}"')
            saved_sort = read_saved(page)
            check(saved_sort.get('sortKey') == 'price' and saved_sort.get('sortDir') == 'asc', f'정렬 선택 localStorage 저장: {saved_sort.get("sortKey")}/{saved_sort.get("sortDir")}')
            # 판매량 높은순 복귀
            page.locator('[data-testid="sort-toggle"]').click(); page.wait_for_timeout(140)
            page.locator('[data-testid="sort-option-sales-desc"]').click(); page.wait_for_timeout(260)

            # v17: 메인에서 뺀 실시간 판매량·증가분·순위·급상승은 상품을 눌러 연 상세에서 확인
            top_id = main_grid_snapshot()[0]['id']
            page.locator(f'[data-testid="product-grid"] [data-testid="product-card"][data-id="{top_id}"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-info-card"]', timeout=5000)
            page.wait_for_timeout(290)
            info_card0 = page.evaluate("""() => {
                const el = document.querySelector('[data-testid="detail-info-card"]');
                return {
                    sales: el.querySelector('[data-testid="detail-sales-count"]').innerText.trim(),
                    delta: el.querySelector('[data-testid="detail-sales-delta"]').innerText.trim(),
                    rank: el.querySelector('[data-testid="detail-rank-badge"]').innerText.trim(),
                    rankDelta: el.querySelector('[data-testid="detail-rank-delta"]').innerText.trim(),
                    hot: el.querySelector('[data-testid="detail-hot-badge"]') ? el.querySelector('[data-testid="detail-hot-badge"]').innerText.trim() : '',
                    dataSales: Number(el.dataset.sales), dataRank: el.dataset.rank, dataHot: el.dataset.hot,
                    category: document.querySelector('[data-testid="detail-category"]').innerText.trim(),
                    msrp: document.querySelector('[data-testid="detail-msrp"]').innerText.trim(),
                    reviewLogBtn: !!el.querySelector('[data-testid="review-log-btn"]'),
                };
            }""")
            check('판매' in info_card0['sales'] and info_card0['delta'].startswith('+') and info_card0['rank'] == '1위'
                  and info_card0['dataSales'] > 0 and info_card0['dataRank'] == '1',
                  f'v17: 상세 실시간 판매 정보 — 판매량 {info_card0["sales"]} {info_card0["delta"]} · 현재 순위 {info_card0["rank"]} ({info_card0["rankDelta"]})')
            check((info_card0['hot'] != '') == (info_card0['dataHot'] == 'true') and (info_card0['hot'] == '' or '급상승' in info_card0['hot']),
                  f'v17: 상세 급상승 배지 표시 규칙(data-hot={info_card0["dataHot"]} · badge={info_card0["hot"]!r})')
            check(info_card0['category'] != '' and info_card0['msrp'].endswith('원') and info_card0['reviewLogBtn'],
                  f'v17: 상세에 카테고리({info_card0["category"]})·정가({info_card0["msrp"]})·일일 리뷰 갱신 기록 버튼 표시')
            close_detail(page)
            page.wait_for_timeout(240)

            # 급상승·순위 상승 상품의 상세 배지 확인
            hot_info = page.evaluate("""() => {
                const all = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS];
                const rows = all.map(p => Object.assign({ id: p.id }, IS.portalMetrics(p)));
                return {hot: rows.find(x => x.hot) || null, rise: rows.find(x => x.rankDelta > 0) || null};
            }""")
            check(hot_info['hot'] is not None or hot_info['rise'] is not None, f'v17: 급상승/순위 상승 상품 존재 확인: hot={bool(hot_info["hot"])} rise={bool(hot_info["rise"])}')
            probe_id = (hot_info['hot'] or hot_info['rise'])['id']
            open_product_detail(page, probe_id)
            probe_card = page.evaluate("""() => {
                const el = document.querySelector('[data-testid="detail-info-card"]');
                return {hot: el.querySelector('[data-testid="detail-hot-badge"]') ? el.querySelector('[data-testid="detail-hot-badge"]').innerText.trim() : '',
                        rank: el.querySelector('[data-testid="detail-rank-badge"]').innerText.trim(),
                        delta: el.querySelector('[data-testid="detail-rank-delta"]').innerText.trim(),
                        deltaAttr: el.dataset.rankDelta, hotAttr: el.dataset.hot};
            }""")
            check((probe_card['delta'].startswith('▲') == (int(probe_card['deltaAttr']) > 0)) and (probe_card['hot'] != '') == (probe_card['hotAttr'] == 'true'),
                  f'v17: 상세에서 순위 변동(▲)과 ▲ 급상승 배지 확인: {probe_card}')
            close_detail(page)
            page.wait_for_timeout(260)

            # ↻ 판매량 지금 갱신(상세 버튼) — 판매량 증가 + 닫으면 메인 목록 순서 변동
            before = main_grid_snapshot()
            main_changed = False
            for attempt in range(8):
                open_product_detail(page, top_id)
                before_detail = page.evaluate("Number(document.querySelector('[data-testid=\"detail-info-card\"]').dataset.sales)")
                page.locator('[data-testid="detail-refresh-ranking-btn"]').click()
                page.wait_for_timeout(220)
                after_detail = page.evaluate("Number(document.querySelector('[data-testid=\"detail-info-card\"]').dataset.sales)")
                if attempt == 0:
                    check(after_detail > before_detail, f'v17: 상세 ↻ 판매량 지금 갱신 → 실시간 판매량 증가 {before_detail:,} → {after_detail:,}')
                close_detail(page)
                page.wait_for_timeout(280)
                now = main_grid_snapshot()
                if [x['id'] for x in now] != [x['id'] for x in before]:
                    main_changed = True
                    before = now
                    break
                before = now
            check(main_changed, f'v17: 상세 ↻ 지금 갱신 반복 → 메인 피드 배열 순서 실시간 변경 (시도 {attempt + 1}회)')
            check(all(a['sales'] >= b['sales'] for a, b in zip(now, now[1:])), '갱신 후 메인 피드도 판매량 내림차순 유지')

            # 5초 자동 타이머 (랭킹 바 없이도 백그라운드 틱 유지)
            sum1 = sum(x['sales'] for x in main_grid_snapshot())
            page.wait_for_function("(prev) => Array.from(document.querySelectorAll('[data-testid=\"product-grid\"] [data-testid=\"product-card\"]')).reduce((s, c) => s + Number(c.dataset.sales || 0), 0) > prev", arg=sum1, timeout=8000)
            snap_timer = main_grid_snapshot()
            sum2 = sum(x['sales'] for x in snap_timer)
            check(sum2 > sum1 and page.locator('[data-testid="portal-ranking-bar"]').count() == 0,
                  f'v17: 5초 자동 타이머 — 풀폭 바 없이도 메인 판매량 백그라운드 갱신 {sum1:,} → {sum2:,}')
            check(all(a['sales'] >= b['sales'] for a, b in zip(snap_timer, snap_timer[1:])), '5초 자동 갱신 후에도 판매량 내림차순 배열 유지')

            # 새로고침: 저장된 판매량 복원 + 경과 틱 따라잡기
            page.wait_for_timeout(1100)
            sum_before_reload = sum(x['sales'] for x in main_grid_snapshot())
            page.reload(wait_until='load')
            page.wait_for_selector('[data-testid="product-grid"] [data-testid="product-card"]', timeout=8000)
            page.wait_for_timeout(500)
            snap_reload = main_grid_snapshot()
            sum_after_reload = sum(x['sales'] for x in snap_reload)
            check(len(snap_reload) >= 129 and sum_after_reload > sum_before_reload,
                  f'새로고침 시 경과 틱 따라잡기: 판매량 합계 {sum_before_reload:,} → {sum_after_reload:,}')
            check(all(a['sales'] >= b['sales'] for a, b in zip(snap_reload, snap_reload[1:])), '새로고침 후에도 메인 피드 판매량 내림차순 정렬 유지')

            # v17 스크린샷 57 — 새빵 몰 첫 화면 (축소 배너 + 카테고리 칩·정렬 + 상품 목록)
            open_platform(page, 'coupbang')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(300)
            shot57 = os.path.join(SHOTS, '57-v17-coupbang-clean.png')
            page.screenshot(path=shot57)
            shots_to_verify.append(shot57)
            cb_geo = page.evaluate("""() => {
                const b = document.querySelector('[data-testid="platform-banner"]').getBoundingClientRect();
                const t = document.querySelector('[data-testid="mall-toolbar"]').getBoundingClientRect();
                const first = document.querySelector('[data-testid="product-list"] [data-testid="product-card"], [data-testid="product-list"] .dawn-card').getBoundingClientRect();
                return {bannerH: Math.round(b.height), toolbarTop: Math.round(t.top), firstCardTop: Math.round(first.top)};
            }""")
            check(cb_geo['bannerH'] <= 68 and cb_geo['toolbarTop'] < cb_geo['firstCardTop'] and page.locator('[data-testid="ranking-bar"]').count() == 0,
                  f'v17 스크린샷 57: 새빵 몰 간소화 첫 화면 — 배너 {cb_geo["bannerH"]}px · 툴바 {cb_geo["toolbarTop"]}px · 상품 시작 {cb_geo["firstCardTop"]}px')

            # 정렬 6가지 조합 — 개별 쇼핑몰(새빵) 우측 상단 드롭다운
            check(page.locator('[data-testid="platform-home"] [data-testid="sort-controls"]').count() == 1
                  and page.get_attribute('[data-testid="sort-controls"]', 'data-sort-key') == 'sales'
                  and page.get_attribute('[data-testid="sort-controls"]', 'data-sort-dir') == 'desc',
                  '개별 쇼핑몰(새빵) 홈에도 우측 상단 정렬 드롭다운 · 기본 판매량 높은순')
            for key, field, label in [('sales', 'sales', '판매량'), ('reviews', 'reviews', '리뷰 수'), ('price', 'price', '가격')]:
                for direction in ['desc', 'asc']:
                    if page.get_attribute('[data-testid="sort-popover"]', 'hidden') is not None:
                        page.locator('[data-testid="sort-toggle"]').click()
                        page.wait_for_timeout(130)
                    page.locator(f'[data-testid="sort-option-{key}-{direction}"]').click()
                    page.wait_for_timeout(190)
                    arr = mall_grid_snapshot()
                    ok = all((a[field] >= b[field]) if direction == 'desc' else (a[field] <= b[field]) for a, b in zip(arr, arr[1:]))
                    dlabel = '높은순' if direction == 'desc' else '낮은순'
                    check(ok and len(arr) > 20, f'새빵 정렬 {label} {dlabel}: {arr[0][field]:,} → {arr[-1][field]:,} ({len(arr)}종)')
            page.locator('[data-testid="sort-toggle"]').click(); page.wait_for_timeout(130)
            page.locator('[data-testid="sort-option-sales-desc"]').click(); page.wait_for_timeout(220)

            # v17 스크린샷 58 — 가격비교 페이지 (뺀 정보 표시 + 초슬림 결제바 + 접힌 쿠폰)
            open_platform(page, 'all')
            wait_toasts_clear(page)
            page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="compare"]', timeout=5000)
            page.wait_for_timeout(320)
            check(page.locator('#detail-layer.active [data-testid="detail-info-card"]').count() == 1 and page.locator('#detail-layer.active [data-testid="detail-msrp"]').count() == 1
                  and page.locator('#detail-layer.active [data-testid="detail-category"]').count() == 1 and page.locator('#detail-layer.active [data-testid="review-log-btn"]').count() == 1,
                  'v17: 상품 상세에 정가·카테고리·실시간 판매 정보·일일 리뷰 기록 버튼 표시')
            check(page.locator('#detail-layer.active [data-testid="coupon-apply-toggle"]').count() == 1
                  and page.locator('#detail-layer.active [data-testid="coupon-collapse"] #coupon-list').count() == 0
                  and page.locator('#detail-layer.active [data-testid="coupon-item"]').count() == 0
                  and page.locator('#detail-layer.active [data-testid="secret-coupon-cta"]').count() == 0,
                  'v17: 쿠폰 조합(이벤트 안내·비밀 쿠폰·기본/중복/카드 선택 박스)은 기본 접힘 — 1줄 요약 행만 표시')
            toggle_label = page.inner_text('#detail-layer.active [data-testid="coupon-apply-label"]')
            check('쿠폰 적용' in toggle_label and ('최대 -' in toggle_label or '적용 중' in toggle_label),
                  f'v17: 접힌 쿠폰 요약 행 라벨: {toggle_label!r}')
            slim = page.evaluate("""() => {
                const b = document.getElementById('detail-bottom'); const r = b.getBoundingClientRect();
                const fp = document.getElementById('final-price').getBoundingClientRect();
                const cart = document.querySelector('[data-testid="detail-add-cart-btn"]');
                const pay = document.querySelector('[data-testid="checkout-btn"]');
                const cr = cart.getBoundingClientRect(); const pr = pay.getBoundingClientRect();
                return {h: Math.round(r.height), ratio: Math.round(r.height / window.innerHeight * 100),
                        sameRow: Math.abs(fp.top - pr.top) < 24 && Math.abs(cr.top - pr.top) < 14,
                        price: document.getElementById('final-price').innerText.trim(), cart: cart.innerText.trim(), pay: pay.innerText.trim()};
            }""")
            check(slim['h'] <= 84 and slim['ratio'] <= 11 and slim['sameRow'],
                  f'v17: 하단 고정 결제 바 1줄 초슬림 ({slim["h"]}px · 화면의 {slim["ratio"]}%) — 가격+장바구니+결제하기 한 줄')
            fp_val = page.get_attribute('#detail-layer.active [data-testid="final-price"]', 'data-value')
            check(slim['price'] == f'{int(fp_val):,}원' and '장바구니' in slim['cart'] and slim['pay'] == '결제하기',
                  f'v17: 슬림 결제 바 구성(가격 · 장바구니 · 결제하기): {slim}')
            check(page.locator('#detail-layer.active [data-testid="detail-summary"]').count() == 0
                  and page.locator('#detail-layer.active .summary-card').count() == 0
                  and '결제 금액 요약' not in page.inner_text('#detail-layer.active'),
                  'v20: 상세의 결제 금액 요약 카드 삭제(장바구니와 기능 겹침) — 쿠폰 아코디언·실시간 판매 정보·슬림 결제 바는 유지')
            check(page.locator('#detail-layer.active [data-testid="detail-info-card"]').count() == 1
                  and page.locator('#detail-layer.active [data-testid="coupon-apply-toggle"]').count() == 1
                  and page.locator('#detail-layer.active [data-testid="slim-checkout-bar"]').count() == 1,
                  'v20: 상세 유지 요소 — 실시간 판매 정보 카드 · 쿠폰 적용 아코디언 · 하단 초슬림 결제 바')
            wait_toasts_clear(page)
            # 뺀 정보 카드(실시간 판매 정보) · 결제 요약 · 접힌 쿠폰 행 · 슬림 결제바가 한 화면에 오도록 스크롤 위치 조정
            page.evaluate("""() => {
                const sc = document.getElementById('detail-scroll');
                const t = document.querySelector('[data-testid="coupon-apply-toggle"]');
                const b = document.getElementById('detail-bottom').getBoundingClientRect();
                sc.scrollTop += Math.round(t.getBoundingClientRect().bottom - (b.top - 12));
            }""")
            page.wait_for_timeout(320)
            shot58 = os.path.join(SHOTS, '58-v17-compare-clean.png')
            page.screenshot(path=shot58)
            shots_to_verify.append(shot58)
            snap58 = page.evaluate("""() => {
                const sc = document.getElementById('detail-scroll').getBoundingClientRect();
                const info = document.querySelector('[data-testid="detail-info-card"]').getBoundingClientRect();
                const t = document.querySelector('[data-testid="coupon-apply-toggle"]').getBoundingClientRect();
                const b = document.getElementById('detail-bottom').getBoundingClientRect();
                return {infoTop: Math.round(info.top), infoVisible: info.top >= sc.top - 1 && info.bottom <= b.top,
                        toggleVisible: t.top >= sc.top && t.bottom <= b.top && t.bottom <= window.innerHeight, toggleText: document.querySelector('[data-testid="coupon-apply-label"]').innerText.trim(),
                        slimRatio: Math.round(b.height / window.innerHeight * 100)};
            }""")
            check(snap58['infoVisible'] and snap58['toggleVisible'] and snap58['slimRatio'] <= 11,
                  f'v17 스크린샷 58: 뺀 정보 카드 + 접힌 쿠폰 행 + 슬림 결제바가 한 화면에 보임(결제 요약 카드 없음): {snap58}')
            # 접힌 쿠폰 행을 탭하면 펼쳐져 기존 수동 조합(기본 1 + 중복 1 + 카드 1) 그대로 동작
            page.locator('#detail-layer.active [data-testid="coupon-apply-toggle"]').click()
            page.wait_for_timeout(300)
            check(page.locator('#detail-layer.active [data-testid="coupon-collapse"] #coupon-list').count() == 1
                  and page.locator('#detail-layer.active [data-testid="coupon-slot"]').count() == 3
                  and page.locator('#detail-layer.active [data-testid="combo-feedback"]').count() == 1,
                  'v17: 접힌 쿠폰 행 탭 → 펼쳐서 기본/중복/카드 슬롯 선택기·최대 할인 피드백 표시')
            # 각 슬롯의 '최대 조합' 쿠폰을 선택해 최대 할인 조합(기본 1 + 중복 1 + 카드 1) 달성
            for slot in ['base', 'stack', 'card']:
                sel = page.locator(f'#detail-layer.active #coupon-list [data-testid="coupon-item"][data-slot-test="{slot}"][data-selected="true"]')
                want = page.locator(f'#detail-layer.active #coupon-list [data-testid="coupon-item"][data-slot-test="{slot}"][data-max-pick="true"]')
                if want.count() == 0:
                    continue
                if sel.count() == 1 and sel.first.get_attribute('data-coupon-id') == want.first.get_attribute('data-coupon-id'):
                    continue
                want.first.click()
                page.wait_for_timeout(240)
            final_after = page.get_attribute('#detail-layer.active [data-testid="final-price"]', 'data-value')
            max_hit = page.get_attribute('#detail-layer.active [data-testid="combo-feedback"]', 'data-max-hit')
            max_amt = int(page.get_attribute('#detail-layer.active [data-testid="combo-feedback"]', 'data-max'))
            toggle_after = page.inner_text('#detail-layer.active [data-testid="coupon-apply-label"]')
            check(int(final_after) == 109000 - max_amt and max_hit == 'true' and '최대' in toggle_after,
                  f'v17: 펼친 쿠폰 수동 조합 그대로 동작 — 최대 조합 {max_amt:,}원 할인 → {int(final_after):,}원 · 요약 행 라벨: {toggle_after!r}')
            close_detail(page)
            page.wait_for_timeout(260)

            # 일일 리뷰 갱신 기록 — 메인/몰이 아닌 상품 상세 안 버튼에서 열기
            rev_sum_before = sum(x['reviews'] for x in main_grid_snapshot())
            open_product_detail(page, 'p1')
            check(page.locator('[data-testid="portal-toolbar"] [data-testid="review-log-btn"]').count() == 0 and page.locator('[data-testid="product-grid"] [data-testid="review-log-btn"]').count() == 0,
                  'v17: 메인·개별 몰에서 일일 리뷰 갱신 기록 풀폭 버튼 제거 (상품 상세 안으로 이동)')
            page.locator('#detail-layer.active [data-testid="review-log-btn"]').click()
            page.wait_for_selector('#reviewlog-layer.active [data-testid="review-log-modal"]', timeout=4000)
            page.wait_for_timeout(320)
            check(page.locator('#reviewlog-layer.active [data-testid="review-log-modal"]').count() == 1, '상세 안 버튼 → 일일 리뷰 갱신 기록 모달 열림')
            entries0 = page.locator('[data-testid="review-log-entry"]').count()
            check(entries0 >= 1, f'일일 리뷰 갱신 기록 항목 표시 ({entries0}일)')
            dates0 = page.locator('[data-testid="review-log-date"]').all_inner_texts()
            totals0 = page.locator('[data-testid="review-log-total"]').all_inner_texts()
            check(all(re.match(r'^\d{4}-\d{2}-\d{2}$', d.strip()) for d in dates0), f'날짜별 리뷰 갱신 기록 날짜 형식: {dates0[:3]}')
            check(all(('+총' in t and '건 증가' in t) for t in totals0), f'날짜별 +총 N건 증가 표시: {totals0[:2]}')
            check(page.locator('[data-testid="review-log-entry"]').first.locator('[data-testid="review-log-top-item"]').count() == 3,
                  '최신 갱신 기록 상위 증가 상품 TOP 3 표시')
            top_first_txt = page.locator('[data-testid="review-log-entry"]').first.locator('[data-testid="review-log-top-item"]').first.inner_text()
            check('1위' in top_first_txt and '건' in top_first_txt, f'TOP 3 항목 내용: {top_first_txt!r}')
            saved_log0 = read_saved(page)
            check(isinstance(saved_log0.get('reviewLogs'), list) and len(saved_log0['reviewLogs']) == entries0 and len(saved_log0.get('reviewExtra', {})) > 0,
                  f'일일 리뷰 갱신 기록·상품별 증가량 localStorage 저장 (로그 {len(saved_log0.get("reviewLogs", []))}건 · 증가 키 {len(saved_log0.get("reviewExtra", {}))}개)')

            # +1일 시뮬레이션 → 리뷰 수 증가 + 새 날짜 기록
            page.locator('[data-testid="simulate-next-day-btn"]').click()
            page.wait_for_timeout(470)
            entries1 = page.locator('[data-testid="review-log-entry"]').count()
            dates1 = [d.strip() for d in page.locator('[data-testid="review-log-date"]').all_inner_texts()]
            prev_date = dates0[0].strip()
            expected_next = (datetime.strptime(prev_date, '%Y-%m-%d') + timedelta(days=1)).strftime('%Y-%m-%d')
            check(entries1 == entries0 + 1 and dates1[0] == expected_next, f'+1일 시뮬레이션 → 새 날짜 기록 추가 {prev_date} → {dates1[0]} ({entries1}일)')
            new_total_txt = page.locator('[data-testid="review-log-entry"]').first.locator('[data-testid="review-log-total"]').inner_text()
            new_total = int(re.sub(r'[^0-9]', '', new_total_txt))
            check(new_total > 0, f'+1일 시뮬레이션 새 기록 +총 {new_total}건 증가')
            check(page.locator('[data-testid="review-log-entry"]').first.locator('[data-testid="review-log-top-item"]').count() == 3 and page.locator('[data-testid="review-log-entry"]').first.locator('[data-testid="review-log-sim-tag"]').count() == 1,
                  '+1일 시뮬레이션 기록: 상위 증가 상품 TOP 3 + 시뮬레이션 태그')
            rev_sum_after = sum(x['reviews'] for x in main_grid_snapshot())
            check(rev_sum_after > rev_sum_before, f'하루 단위 리뷰 수 증가: 상품 리뷰 수 합계 {rev_sum_before:,} → {rev_sum_after:,}')
            saved_log1 = read_saved(page)
            check(len(saved_log1.get('reviewLogs', [])) == entries1 and saved_log1.get('reviewDay') == expected_next
                  and sum(saved_log1.get('reviewExtra', {}).values()) > sum(saved_log0.get('reviewExtra', {}).values()),
                  '시뮬레이션 후 일일 리뷰 기록·증가량 localStorage 저장 증가')
            wait_toasts_clear(page)
            page.wait_for_timeout(350)
            shot_review_log = os.path.join(SHOTS, '54-v15-review-daily-log.png')
            page.screenshot(path=shot_review_log)
            shots_to_verify.append(shot_review_log)
            page.locator('[data-testid="review-log-close"]').click()
            layer_closed(page, 'reviewlog-layer')
            page.wait_for_timeout(350)
            check(page.locator('#reviewlog-layer.active').count() == 0, '일일 리뷰 갱신 기록 모달 닫기 확인')
            close_detail(page)
            page.wait_for_timeout(260)

            # v17 스크린샷 59 — 장바구니 (안내 문구 접힘 · 쿠폰 요약 1줄 기본 접힘)
            page.locator('[data-testid="nav-cart"]').click()
            page.wait_for_timeout(300)
            check(page.locator('[data-testid="cart-info-btn"]').count() == 1 and page.locator('[data-testid="cart-note"]').count() == 0,
                  'v17: 장바구니 상단 4줄 안내문 삭제 — ⓘ 버튼만 표시')
            page.locator('[data-testid="cart-info-btn"]').click()
            page.wait_for_timeout(220)
            check(page.locator('[data-testid="cart-note"]').count() == 1, 'v17: 장바구니 ⓘ 버튼 탭 → 안내 문구 펼침')
            page.locator('[data-testid="cart-info-btn"]').click()
            page.wait_for_timeout(220)
            check(page.locator('[data-testid="cart-note"]').count() == 0, 'v17: ⓘ 다시 탭 → 안내 문구 접힘')
            check(page.locator('[data-testid="cart-coupon-panel"]').count() == 0 and page.locator('[data-testid="cart-coupon-toggle"]').count() >= 1
                  and page.locator('[data-testid="cart-applied-chips"]').count() == 0,
                  'v17: 장바구니 상품 카드 쿠폰 요약 1줄 기본 접힘(펼침 패널·적용 칩 숨김)')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(300)
            shot59 = os.path.join(SHOTS, '59-v17-cart-clean.png')
            page.screenshot(path=shot59)
            shots_to_verify.append(shot59)
            page.locator('[data-testid="cart-item"] [data-testid="cart-coupon-toggle"]').first.click()
            page.wait_for_timeout(260)
            check(page.locator('[data-testid="cart-coupon-panel"]').count() == 1, 'v17: 장바구니 쿠폰 요약 행 탭 → 수동 조합 패널 펼침')
            page.locator('[data-testid="cart-item"] [data-testid="cart-coupon-toggle"]').first.click()
            page.wait_for_timeout(220)
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(300)

            # ------------------------------------------------------------
            print('\n[15] v18: 사진 중심 미니멀 목록 카드 · 취소선 원가 · 썸네일 확대 · 상세 정보 유지 · v18 스크린샷')
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(320)
            open_platform(page, 'all')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(340)

            # 1) 메인 포털 — 평점·리뷰·판매량·순위·카테고리·배지 0건 · 취소선 원가 · 4:5 썸네일
            v18_main = page.evaluate("""() => {
                const grid = document.querySelector('[data-testid="product-grid"]');
                const cards = Array.from(grid.querySelectorAll('[data-testid="product-card"]:not([data-ad])'));
                const first = cards[0];
                const orig = first.querySelector('[data-testid="card-msrp"]');
                const ocs = orig ? getComputedStyle(orig) : null;
                const media = first.querySelector('.card-media').getBoundingClientRect();
                const banned = grid.querySelectorAll('[data-testid="product-card"]:not([data-ad]) .card-badge, [data-testid="product-card"]:not([data-ad]) [data-testid="exclusive-badge"], [data-testid="rank-badge"], [data-testid="rank-delta"], [data-testid="sales-count"], [data-testid="sales-delta"], [data-testid="card-rating"], [data-testid="card-review"], [data-testid="portal-review-count"], .card-meta-line, .cat-mini, [data-testid="product-card"]:not([data-ad]) .star, .new-flag').length;
                const txtBad = cards.filter(c => /★|리뷰|개 판매|급상승|\\d+위/.test(c.innerText.replace(/\\s+/g, ' '))).map(c => c.dataset.id);
                return {cards: cards.length, banned, txtBad: txtBad.slice(0, 3),
                        heartOnly: cards.every(c => c.querySelectorAll('.card-media button').length === 1 && c.querySelectorAll('.card-media .card-heart').length === 1),
                        origText: orig ? orig.innerText.trim() : '',
                        origStyle: ocs ? {dec: ocs.textDecorationLine, size: ocs.fontSize, color: ocs.color} : null,
                        origMissing: cards.filter(c => parseInt(((c.querySelector('.rate') || {}).innerText || '0'), 10) > 0 && !c.querySelector('[data-testid="card-msrp"]')).length,
                        ratio: +(media.width / media.height).toFixed(3), mediaH: Math.round(media.height),
                        adBadges: grid.querySelectorAll('[data-testid="ad-card"] [data-testid="ad-badge"]').length,
                        adInfos: grid.querySelectorAll('[data-testid="ad-card"] [data-testid="ad-info-btn"]').length};
            }""")
            check(v18_main['banned'] == 0 and not v18_main['txtBad'] and v18_main['heartOnly'],
                  f'v18: 메인 포털 목록 카드 평점·리뷰·판매량·순위·카테고리·신상/인기 배지 0건 · 이미지 위 찜 하트만 (banned={v18_main["banned"]} · {v18_main["txtBad"]})')
            check(v18_main['origText'].endswith('원') and v18_main['origStyle'] and 'line-through' in v18_main['origStyle']['dec']
                  and v18_main['origStyle']['color'] == 'rgb(156, 163, 175)' and 10.5 <= float(v18_main['origStyle']['size'].replace('px', '')) <= 11 and v18_main['origMissing'] == 0,
                  f'v19: 원가(정가) 희미한 회색 취소선 10.5~11px + 할인 상품 누락 0건: {v18_main["origText"]!r} {v18_main["origStyle"]}')
            check(abs(v18_main['ratio'] - 0.8) < 0.05 and v18_main['mediaH'] >= 200,
                  f'v18: 메인 2열 카드 썸네일 4:5 세로형으로 확대 (ratio={v18_main["ratio"]} · 높이 {v18_main["mediaH"]}px)')
            check(v18_main['adBadges'] == 4 and v18_main['adInfos'] == 4,
                  f'v18: 광고 카드 AD·광고 안내(ⓘ)는 제거하지 않음 (AD {v18_main["adBadges"]} · ⓘ {v18_main["adInfos"]})')
            shot60 = os.path.join(SHOTS, '60-v18-main-photo-focus.png')
            page.screenshot(path=shot60)
            shots_to_verify.append(shot60)

            # 2) 새빵 몰 — 큰 썸네일 + 미니멀 텍스트 + 취소선 원가
            open_platform(page, 'coupbang')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(270)
            v18_cb = page.evaluate("""() => {
                const list = document.querySelector('[data-testid="product-list"]');
                const cards = Array.from(list.querySelectorAll('.dawn-card'));
                const first = cards[0];
                const thumb = first.querySelector('.dawn-thumb').getBoundingClientRect();
                const orig = first.querySelector('[data-testid="card-msrp"]');
                const ocs = orig ? getComputedStyle(orig) : null;
                const banned = list.querySelectorAll('.card-badge, [data-testid="exclusive-badge"], [data-testid="rank-badge"], [data-testid="sales-count"], [data-testid="card-rating"], .cat-mini, [data-testid="dawn-badge"]').length;
                return {cards: cards.length, thumbW: Math.round(thumb.width), thumbH: Math.round(thumb.height), banned,
                        orig: orig ? orig.innerText.trim() : '', origLine: ocs ? ocs.textDecorationLine : '',
                        text: first.innerText.replace(/\\s+/g, ' '), add: list.querySelectorAll('[data-testid="card-add-cart-btn"]').length};
            }""")
            check(v18_cb['cards'] >= 20 and v18_cb['banned'] == 0 and 116 <= v18_cb['thumbW'] <= 124 and v18_cb['thumbW'] == v18_cb['thumbH'],
                  f'v18: 새빵 몰 카드 — 평점·판매량·순위·카테고리·배지 0건 · 썸네일 {v18_cb["thumbW"]}×{v18_cb["thumbH"]}px 확대')
            check(v18_cb['orig'].endswith('원') and 'line-through' in v18_cb['origLine'] and '%' in v18_cb['text'] and v18_cb['add'] == v18_cb['cards'],
                  f'v18: 새빵 카드 원가 취소선 + 할인% 가격 + 바로 담기 유지: {v18_cb["text"][:80]!r}')
            # 타임픽 타임딜 카드 카운트다운 제거 확인
            open_platform(page, '12st')
            wait_toasts_clear(page)
            check(page.locator('.timedeal-card [data-testid="card-deal-timer"]').count() == 0 and page.locator('.timedeal-card').count() >= 10,
                  'v18: 타임픽 타임딜 카드 카운트다운 텍스트 줄 제거')
            open_platform(page, 'coupbang')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(270)
            shot61 = os.path.join(SHOTS, '61-v18-coupbang-clean.png')
            page.screenshot(path=shot61)
            shots_to_verify.append(shot61)

            # 3) 상품 클릭 상세(가격비교) — 뺀 정보 모두 유지 + v18 스크린샷 62
            open_platform(page, 'all')
            wait_toasts_clear(page)
            page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="compare"]', timeout=5000)
            page.wait_for_timeout(350)
            v18_detail = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                const info = root.querySelector('[data-testid="detail-info-card"]');
                return {
                    rating: (root.querySelector('[data-testid="detail-rating-score"]') || {}).innerText || '',
                    ratingCount: (root.querySelector('[data-testid="detail-rating-count"]') || {}).innerText || '',
                    category: (root.querySelector('[data-testid="detail-category"]') || {}).innerText || '',
                    msrp: (root.querySelector('[data-testid="detail-msrp"]') || {}).innerText || '',
                    sales: info ? info.querySelector('[data-testid="detail-sales-count"]').innerText.trim() : '',
                    delta: info ? info.querySelector('[data-testid="detail-sales-delta"]').innerText.trim() : '',
                    rank: info ? info.querySelector('[data-testid="detail-rank-badge"]').innerText.trim() : '',
                    rankDelta: info ? info.querySelector('[data-testid="detail-rank-delta"]').innerText.trim() : '',
                    hotAttr: info ? info.dataset.hot : '',
                    reviewLog: !!root.querySelector('[data-testid="review-log-btn"]'),
                };
            }""")
            check('★' in v18_detail['rating'] and '리뷰' in v18_detail['ratingCount'] and v18_detail['category'] != '' and v18_detail['msrp'].endswith('원'),
                  f'v18: 상세에 평점·리뷰 수·카테고리·정가 유지: {v18_detail["rating"]} {v18_detail["ratingCount"]} · {v18_detail["category"]} · 정가 {v18_detail["msrp"]}')
            check('판매' in v18_detail['sales'] and v18_detail['delta'].startswith('+') and v18_detail['rank'].endswith('위') and v18_detail['reviewLog'],
                  f'v18: 상세에 실시간 판매량·증가분·현재 순위·일일 리뷰 기록 버튼 유지: {v18_detail["sales"]} {v18_detail["delta"]} · {v18_detail["rank"]} ({v18_detail["rankDelta"]})')
            shot62 = os.path.join(SHOTS, '62-v18-compare-detail.png')
            page.screenshot(path=shot62)
            shots_to_verify.append(shot62)
            close_detail(page)
            page.wait_for_timeout(280)

            # 4) 번개전자 상품 상세 — 스펙·에너지·성능 배지가 상세에 유지
            open_platform(page, 'lightning')
            wait_toasts_clear(page)
            page.locator('[data-testid="product-list"] [data-testid="product-card"]').first.locator('img').click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_timeout(300)
            check(page.locator('#detail-layer.active [data-testid="tech-detail-panel"]').count() == 1
                  and page.locator('#detail-layer.active [data-testid="spec-chip"]').count() >= 1
                  and page.locator('#detail-layer.active [data-testid="detail-energy-badge"]').count() == 1
                  and page.locator('#detail-layer.active [data-testid="detail-perf-badge"]').count() == 1,
                  'v18: 번개전자 몰 판매 페이지에 스펙·에너지·성능 배지 유지 (목록 카드에서 제거한 정보)')
            check(page.locator('#detail-layer.active [data-testid="detail-rating-score"]').count() == 1
                  and page.locator('#detail-layer.active [data-testid="review-section"]').count() == 1
                  and page.locator('#detail-layer.active [data-testid="detail-info-card"]').count() == 1,
                  'v18: 몰 판매 페이지에도 평점·리뷰·실시간 판매 정보 유지')
            close_detail(page)
            page.wait_for_timeout(240)
            open_platform(page, 'all')
            wait_toasts_clear(page)

            # ------------------------------------------------------------
            # ------------------------------------------------------------
            print('\n[16] v20: 취소선 원가 판매가 바로 윗줄·왼쪽 정렬 · 전 몰 태그 0건 · 상세 결제 금액 요약 카드 삭제 · v20 스크린샷 68~71')

            def card_audit(scope_sel, card_sel, price_sel, require_orig=False):
                return page.evaluate("""([scopeSel, cardSel, priceSel, requireOrig]) => {
                    const scope = document.querySelector(scopeSel);
                    const cards = scope ? Array.from(scope.querySelectorAll(cardSel)) : [];
                    const bannedSel = '.card-badge, .exclusive-badge, .exclusive-inline, .lookbook-exclusive, .lookbook-badge, .cat-mini, .lux-line-badge, .lux-house-emblem, .lux-ribbon, .lux-subcat, .lux-cat-row, .lux-meta, .lux-vip-note, .lux-ship-note, .tech-energy-badge, .tech-spec-row, .tech-perf-badge, .perf-bar, .new-flag, .nplus-badge, .ali-overseas, .dawn-delivery-badge, .td-rate-big, .td-card-timer, .card-deal-timer, .rank-badge, .rank-delta, .card-meta-line, .store-review-row, .ali-meta, .sales-meta, .exclusive-mini';
                    const rowSel = '.card-price-row, .dawn-price-row, .lookbook-price-row, .ali-price-row, .spec-price-row, .lux-price-row';
                    let banned = 0, badText = [], withOrig = 0, above = 0, leftAligned = 0, tight = 0, noStripe = 0, missingOrig = 0, overflow = 0, badStyle = 0, stacked = 0, badPos = [], badStripe = [];
                    let maxGap = 0;
                    for (const c of cards) {
                        banned += c.querySelectorAll(bannedSel).length;
                        const txt = c.innerText.replace(/\\s+/g, ' ');
                        if (/신상|인기|베스트|단독|한정|패션 하우스|고메 식품관|테크·오디오|급상승|★|개 판매|\\d+위/.test(txt)) badText.push([c.dataset.id, txt.slice(0, 70)]);
                        const rateEl = c.querySelector('.rate');
                        const discounted = rateEl ? parseInt(rateEl.innerText, 10) > 0 : requireOrig;
                        const o = c.querySelector('[data-testid="card-msrp"]');
                        const pr = c.querySelector(priceSel);
                        if (!o) { if (discounted) missingOrig++; continue; }
                        withOrig++;
                        if (!pr) { missingOrig++; continue; }
                        const stack = o.parentElement;
                        const row = o.nextElementSibling;
                        if (stack && stack.classList.contains('card-price-stack') && stack.firstElementChild === o && row && row.matches(rowSel)) stacked++;
                        if (!stack || !row) { badPos.push([c.dataset.id, 'no-stack']); continue; }
                        const or_ = o.getBoundingClientRect(), rr = row.getBoundingClientRect(), pr_ = pr.getBoundingClientRect();
                        if (rr.scrollWidth > rr.clientWidth + 1 || stack.scrollWidth > stack.clientWidth + 1 || c.scrollWidth > c.clientWidth + 1) overflow++;
                        const gap = rr.top - or_.bottom;
                        if (or_.bottom <= rr.top + 0.5 && or_.top < pr_.top && gap >= -0.5) { above++; maxGap = Math.max(maxGap, gap); if (gap <= 3.5) tight++; }
                        const leftDiff = Math.abs(or_.left - rr.left);
                        if (leftDiff <= 1) leftAligned++; else badPos.push([c.dataset.id, Math.round(or_.left), Math.round(rr.left)]);
                        const cs = getComputedStyle(o);
                        const ofs = parseFloat(cs.fontSize);
                        if (!cs.textDecorationLine.includes('line-through') || cs.color !== 'rgb(156, 163, 175)' || ofs < 10.5 - 0.01 || ofs > 11 + 0.01
                            || parseFloat(cs.lineHeight) / ofs > 1.25) badStyle++;
                        const rg = document.createRange(); rg.selectNodeContents(o);
                        const tr = rg.getBoundingClientRect();
                        const pL = parseFloat(cs.paddingLeft), pR = parseFloat(cs.paddingRight);
                        const before = getComputedStyle(o, '::before').content;
                        const stripeOk = o.textContent === o.textContent.trim() && /^\\d[\\d,]*원$/.test(o.textContent)
                            && o.children.length === 0 && o.firstChild && o.firstChild.nodeType === 3 && o.firstChild.textContent === o.textContent
                            && pL === 0 && pR === 0 && parseFloat(cs.marginLeft) === 0 && parseFloat(cs.borderLeftWidth) === 0
                            && (before === 'none' || before === 'normal')
                            && Math.abs(tr.left - or_.left) <= 0.6 && Math.abs(tr.width - or_.width) <= 0.6
                            && Math.abs(or_.left - rr.left) <= 1;
                        if (stripeOk) noStripe++; else badStripe.push([c.dataset.id, o.textContent, pL, pR, +(tr.left - or_.left).toFixed(1), +(tr.width - or_.width).toFixed(1)]);
                    }
                    return {cards: cards.length, banned, badText: badText.slice(0, 4), withOrig, above, leftAligned, tight, noStripe, stacked,
                            missingOrig, overflow, badStyle, maxGap: +maxGap.toFixed(2), badPos: badPos.slice(0, 4), badStripe: badStripe.slice(0, 4)};
                }""", [scope_sel, card_sel, price_sel, require_orig])

            def audit_msg(label, a):
                return f"{label}: cards={a['cards']} banned={a['banned']} badText={a['badText']} orig={a['withOrig']} above={a['above']} left={a['leftAligned']} tight={a['tight']} noStripe={a['noStripe']} stacked={a['stacked']} maxGap={a['maxGap']} overflow={a['overflow']} badStyle={a['badStyle']} badPos={a['badPos']} badStripe={a['badStripe']}"

            def orig_ok(a):
                return (a['withOrig'] >= 1 and a['above'] == a['withOrig'] and a['leftAligned'] == a['withOrig']
                        and a['tight'] == a['withOrig'] and a['noStripe'] == a['withOrig'] and a['stacked'] == a['withOrig']
                        and a['overflow'] == 0 and a['badStyle'] == 0 and a['missingOrig'] == 0 and not a['badPos'] and not a['badStripe'])

            # 1) 메인 포털 — 태그 0건 · 전수 취소선 원가가 판매가 바로 윗줄·왼쪽 정렬 · 앞뒤 공백/패딩/줄무늬 없음
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(300)
            open_platform(page, 'all')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(340)
            a_main = card_audit('[data-testid="product-grid"]', '[data-testid="product-card"]:not([data-ad])', '.price')
            check(a_main['cards'] >= 129 and a_main['banned'] == 0 and not a_main['badText'],
                  f'v20: 메인 포털 모든 상품 카드 태그 0건 — {audit_msg("main", a_main)}')
            check(a_main['withOrig'] >= 129 and orig_ok(a_main),
                  f'v20: 메인 2열 카드 전수 원가가 판매가 바로 윗줄·왼쪽 정렬 · 앞뒤 공백/패딩/줄무늬 없음 · 가로 넘침 0 — {audit_msg("main", a_main)}')
            ad_audit = page.evaluate("""() => {
                const ads = Array.from(document.querySelectorAll('[data-testid="product-grid"] [data-testid="ad-card"]'));
                let adBadge = 0, info = 0, sponsor = 0, orig = 0, above = 0, left = 0;
                for (const a of ads) {
                    adBadge += a.querySelectorAll('[data-testid="ad-badge"]').length;
                    info += a.querySelectorAll('[data-testid="ad-info-btn"]').length;
                    const sb = a.querySelector('.sponsor-badge');
                    if (sb && /광고/.test(sb.innerText)) sponsor++;
                    const o = a.querySelector('[data-testid="card-msrp"]'), p = a.querySelector('.price');
                    const row = a.querySelector('.card-price-row');
                    if (o && p && row) {
                        orig++;
                        const or_ = o.getBoundingClientRect(), rr = row.getBoundingClientRect(), pr = p.getBoundingClientRect();
                        if (or_.bottom <= rr.top + 0.5 && or_.top < pr.top) above++;
                        if (Math.abs(or_.left - rr.left) <= 1) left++;
                    }
                }
                return {ads: ads.length, adBadge, info, sponsor, orig, above, left};
            }""")
            check(ad_audit['ads'] == 4 and ad_audit['adBadge'] == 4 and ad_audit['info'] == 4 and ad_audit['sponsor'] == 4,
                  f'v20: 광고 카드 법적 필수 표시(AD·광고 안내 ⓘ·광고 표시)는 유지: {ad_audit}')
            check(ad_audit['orig'] == 4 and ad_audit['above'] == 4 and ad_audit['left'] == 4,
                  f'v20: 광고 카드 원가도 판매가 바로 윗줄·왼쪽 정렬: {ad_audit}')
            shot68 = os.path.join(SHOTS, '68-v20-main-orig-above.png')
            page.screenshot(path=shot68)
            shots_to_verify.append(shot68)

            # 2) 새빵 — 1열 카드 전수 태그 0건 · 원가 판매가 윗줄 · 왼쪽 정렬 · 바로 담기 유지 · 스크린샷 69
            open_platform(page, 'coupbang')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(340)
            a_cb = card_audit('[data-testid="product-list"]', '.dawn-card', '.price')
            check(a_cb['cards'] >= 20 and a_cb['banned'] == 0 and not a_cb['badText'],
                  f'v20: 새빵 몰 카드 태그 0건 — {audit_msg("coupbang", a_cb)}')
            check(a_cb['withOrig'] == a_cb['cards'] and orig_ok(a_cb),
                  f'v20: 새빵 1열 카드 전수 원가가 판매가 바로 윗줄·왼쪽 정렬 — {audit_msg("coupbang", a_cb)}')
            check(page.locator('.dawn-card [data-testid="card-add-cart-btn"]').count() == a_cb['cards']
                  and all(t.strip() == '바로 담기' for t in page.locator('.dawn-card [data-testid="card-add-cart-btn"]').all_inner_texts()),
                  'v20: 새빵 바로 담기 버튼 유지')
            shot69 = os.path.join(SHOTS, '69-v20-coupbang-orig-above.png')
            page.screenshot(path=shot69)
            shots_to_verify.append(shot69)

            # 3) 모노옷장 — 15종 전수 태그 0건 · 원가 판매가 윗줄 · 왼쪽 정렬 · 스크린샷 70
            open_platform(page, 'otsinsa')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(340)
            a_ots = card_audit('[data-testid="product-list"]', '.lookbook-card', '.price')
            check(a_ots['cards'] == 15 and a_ots['banned'] == 0 and not a_ots['badText'],
                  f'v20: 모노옷장 룩북 카드 15종 태그 0건 — {audit_msg("otsinsa", a_ots)}')
            check(a_ots['withOrig'] == 15 and orig_ok(a_ots),
                  f'v20: 모노옷장 2열 카드 전수 원가가 판매가 바로 윗줄·왼쪽 정렬 — {audit_msg("otsinsa", a_ots)}')
            shot70 = os.path.join(SHOTS, '70-v20-otsinsa-orig-above.png')
            page.screenshot(path=shot70)
            shots_to_verify.append(shot70)

            # 4) 번개전자 — v27: 삼성닷컴형 2열 테두리 카드(상세 구조·가격 일치·상호작용은 [16i]에서 검증)
            open_platform(page, 'lightning')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(340)
            a_lt = page.evaluate("""() => {
                const list = document.querySelector('[data-testid="product-list"]');
                const cards = Array.from(list.querySelectorAll('.lc-card'));
                return {cards: cards.length, cols: getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length,
                        namedCards: cards.filter(c => c.querySelector('.lc-name') && c.querySelector('.lc-model') && c.querySelector('.lc-price') && c.querySelector('.lc-buy-btn')).length,
                        legacyTags: list.querySelectorAll('[data-testid="card-msrp"], .card-orig, .card-badge, [data-testid="exclusive-badge"], [data-testid="rank-badge"], [data-testid="sales-count"], [data-testid="card-add-cart-btn"], .card-heart, [data-testid="tech-energy-badge"], .tech-spec-chip').length};
            }""")
            check(a_lt['cards'] == 30 and a_lt['cols'] == 2 and a_lt['namedCards'] == 30 and a_lt['legacyTags'] == 0,
                  f'v27: 번개전자 2열 테두리 카드 30종 — 상품명·모델코드·최대 혜택가·구매하기 버튼(기존 태그·취소선 원가·담기 버튼 0): {a_lt}')

            # 5) 풀마켓 · 타임픽 — 태그 0건 · 원가 판매가 윗줄 · 왼쪽 정렬
            open_platform(page, 'nava')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(320)
            a_nv = card_audit('[data-testid="product-list"]', '.store-card', '.price')
            check(a_nv['cards'] >= 20 and a_nv['banned'] == 0 and not a_nv['badText'],
                  f'v20: 풀마켓 스토어 카드 태그 0건 — {audit_msg("nava", a_nv)}')
            check(a_nv['withOrig'] == a_nv['cards'] and orig_ok(a_nv),
                  f'v20: 풀마켓 2열 카드 전수 원가가 판매가 바로 윗줄·왼쪽 정렬 — {audit_msg("nava", a_nv)}')
            open_platform(page, '12st')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(320)
            a_12 = card_audit('[data-testid="product-list"]', '.timedeal-card', '.price')
            check(a_12['cards'] >= 20 and a_12['banned'] == 0 and not a_12['badText'],
                  f'v20: 타임픽 타임딜 카드 태그 0건 — {audit_msg("12st", a_12)}')
            check(a_12['withOrig'] == a_12['cards'] and orig_ok(a_12),
                  f'v20: 타임픽 2열 카드 전수 원가가 판매가 바로 윗줄·왼쪽 정렬 — {audit_msg("12st", a_12)}')

            # 6) 직구포트 3열 — 태그 0건 · 좌표가 좁아도 원가는 판매가 바로 윗줄·왼쪽 정렬로 통일
            open_platform(page, 'alibana')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('main').scrollTop = 0")
            page.wait_for_timeout(320)
            a_ali = card_audit('[data-testid="product-list"]', '.ali-tile', '.price')
            check(a_ali['cards'] >= 20 and a_ali['banned'] == 0 and not a_ali['badText'],
                  f'v20: 직구포트 3열 타일 카드 태그 0건 — {audit_msg("alibana", a_ali)}')
            check(a_ali['withOrig'] == a_ali['cards'] and orig_ok(a_ali),
                  f'v20: 직구포트 3열도 원가가 판매가 바로 윗줄·왼쪽 정렬 · 넘침 0 — {audit_msg("alibana", a_ali)}')

            # 7) 검색 결과 — 상품 카드 태그 0건 · 원가 판매가 윗줄 · 스폰서는 법적 광고 표시 유지
            open_platform(page, 'nava')
            wait_toasts_clear(page)
            page.fill('[data-testid="nava-search"] input', '헤드폰')
            page.press('[data-testid="nava-search"] input', 'Enter')
            page.wait_for_selector('[data-testid="search-results-screen"]', timeout=4000)
            page.wait_for_timeout(320)
            a_sr = card_audit('[data-testid="search-result-grid"]', '[data-testid="product-card"]:not([data-ad])', '.price')
            check(a_sr['cards'] >= 1 and a_sr['banned'] == 0 and not a_sr['badText'],
                  f'v20: 검색 결과 상품 카드 태그 0건 — {audit_msg("search", a_sr)}')
            check(a_sr['withOrig'] >= 1 and orig_ok(a_sr),
                  f'v20: 검색 결과 카드도 원가가 판매가 바로 윗줄·왼쪽 정렬 — {audit_msg("search", a_sr)}')
            sr_ad = page.evaluate("""() => {
                const a = document.querySelector('[data-testid="search-sponsor-card"]');
                return {ad: a ? a.querySelectorAll('[data-testid="ad-badge"]').length : 0,
                        info: a ? a.querySelectorAll('[data-testid="ad-info-btn"]').length : 0,
                        sponsor: !!(a && a.querySelector('.sponsor-badge'))};
            }""")
            check(sr_ad['ad'] == 1 and sr_ad['info'] == 1 and sr_ad['sponsor'] == 1,
                  f'v20: 검색 스폰서 카드도 AD·ⓘ·광고 표시 유지: {sr_ad}')
            page.click('[data-testid="clear-search-btn"]')
            page.wait_for_selector('[data-testid="platform-home"]', timeout=4000)
            page.wait_for_timeout(220)

            # 8) 백화점 — 메인/브랜드관 상품 카드 태그 0건 · VIP 우대 적용 시 취소선 원가가 판매가 바로 윗줄·왼쪽 정렬
            open_platform(page, 'dept')
            wait_toasts_clear(page)
            page.evaluate("document.querySelector('[data-testid=\"lux-grid\"]').scrollIntoView()")
            page.wait_for_timeout(360)
            a_dept = card_audit('[data-testid="lux-grid"]', '.lux-card', '.lux-price')
            check(a_dept['cards'] == 26 and a_dept['banned'] == 0 and not a_dept['badText'],
                  f'v20: 백화점 메인 상품 카드 26종 태그 0건 (라인 배지·모노그램·리본·카테고리 칩·단독 문구 제거) — {audit_msg("dept", a_dept)}')
            check(page.locator('[data-testid="luxury-card"] .lux-line-badge, [data-testid="luxury-card"] .lux-house-emblem, [data-testid="luxury-card"] .lux-ribbon, [data-testid="luxury-card"] [data-testid="lux-subcat"], [data-testid="luxury-card"] .lux-cat-row, [data-testid="luxury-card"] .lux-meta, [data-testid="luxury-card"] .lux-ship-note, [data-testid="luxury-card"] .card-tagline').count() == 0,
                  'v20: 백화점 상품 카드에서 썸네일 배지·카테고리 칩·단독/배송 문구·태그라인 제거')
            page.locator('[data-testid="luxury-house-card"][data-house="chanelia"]').click()
            page.wait_for_timeout(270)
            a_house = card_audit('[data-testid="luxury-house-grid"]', '.lux-card', '.lux-price')
            check(a_house['cards'] == 5 and a_house['banned'] == 0 and not a_house['badText'],
                  f'v20: 백화점 브랜드관(아틀리에 느와르) 상품 카드 태그 0건 — {audit_msg("dept-house", a_house)}')
            page.locator('[data-testid="house-back-btn"]').click()
            page.wait_for_timeout(320)

            saved_before_vip = read_saved(page)
            page.evaluate("""() => { const s = JSON.parse(localStorage.getItem('imaginary-shopping-v1')); s.vipSpent = 20000000; localStorage.setItem('imaginary-shopping-v1', JSON.stringify(s)); }""")
            page.reload(wait_until='load')
            page.wait_for_selector('[data-testid="product-grid"], [data-testid="boutique-screen"]', timeout=8000)
            page.wait_for_timeout(360)
            check(page.locator('#job-layer, [data-testid="job-modal"]').count() == 0, 'v30: 새로고침 후에도 직업 선택 모달 없음')
            open_platform(page, 'dept')
            wait_toasts_clear(page)
            page.evaluate("document.querySelector('[data-testid=\"lux-grid\"]').scrollIntoView()")
            page.wait_for_timeout(270)
            a_dept_vip = card_audit('[data-testid="lux-grid"]', '.lux-card', '.lux-price', True)
            check(a_dept_vip['cards'] == 26 and a_dept_vip['banned'] == 0 and a_dept_vip['withOrig'] == 26 and orig_ok(a_dept_vip),
                  f'v20: 백화점 VIP 우대 상품 26종도 취소선 원가가 판매가 바로 윗줄·왼쪽 정렬 — {audit_msg("dept-vip", a_dept_vip)}')
            # VIP 실적 원복 후 메인 포털로 복귀
            page.evaluate("""(saved) => localStorage.setItem('imaginary-shopping-v1', JSON.stringify(saved))""", saved_before_vip)
            page.reload(wait_until='load')
            page.wait_for_selector('[data-testid="product-grid"], [data-testid="boutique-screen"]', timeout=8000)
            page.wait_for_timeout(360)
            check(page.locator('#job-layer, [data-testid="job-modal"]').count() == 0, 'v30: 새로고침 후에도 직업 선택 모달 없음')
            open_platform(page, 'all')
            wait_toasts_clear(page)

            # 9) v20: 상품 상세에서 '결제 금액 요약' 카드 삭제 (가격비교·몰 판매 페이지) · 유지 요소 확인 · 스크린샷 71
            page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="compare"]', timeout=5000)
            page.wait_for_timeout(330)
            v20_detail = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                const sum = root.querySelector('[data-testid="detail-summary"], .summary-card, #detail-summary');
                const strike = Array.from(root.querySelectorAll('*')).filter(el => getComputedStyle(el).textDecorationLine.includes('line-through'));
                const badStrike = [];
                for (const el of strike) {
                    const cs = getComputedStyle(el);
                    const txt = el.textContent;
                    if (txt !== txt.trim() || /~/.test(txt) || parseFloat(cs.paddingLeft) > 0 || parseFloat(cs.paddingRight) > 0) badStrike.push([el.tagName, txt]);
                }
                return {
                    hasSummary: !!sum, summaryText: root.innerText.includes('결제 금액 요약'),
                    slim: !!root.querySelector('[data-testid="slim-checkout-bar"]'),
                    toggle: !!root.querySelector('[data-testid="coupon-apply-toggle"]'),
                    info: !!root.querySelector('[data-testid="detail-info-card"]'),
                    msrp: (root.querySelector('[data-testid="detail-msrp"]') || {}).innerText || '',
                    reviewLog: !!root.querySelector('[data-testid="review-log-btn"]'),
                    strikes: strike.map(e => e.textContent), badStrike,
                    summaryCount: root.querySelectorAll('[data-testid="detail-summary"], .summary-card, [data-testid="summary-discount"], [data-testid="extra-saving"], [data-testid="applied-count"], [data-testid="ship-guide"], [data-testid="summary-save"]').length
                };
            }""")
            check(not v20_detail['hasSummary'] and not v20_detail['summaryText'] and v20_detail['summaryCount'] == 0,
                  f'v20: 가격비교 상세의 결제 금액 요약 카드(정가·몰가·쿠폰·카드 할인·혜택 N개·무료배송 게이지) 삭제: {v20_detail["summaryCount"]}건 · hasSummary={v20_detail["hasSummary"]}')
            check(v20_detail['slim'] and v20_detail['toggle'] and v20_detail['info'] and v20_detail['reviewLog'] and v20_detail['msrp'].endswith('원'),
                  'v20: 상세 유지 요소 — 하단 초슬림 결제 바 · 쿠폰 적용 접힘 아코디언 · 실시간 판매 정보 카드 · 정가 표시 · 일일 리뷰 기록 버튼')
            check(len(v20_detail['badStrike']) == 0 and any(v20_detail['msrp'] == s for s in v20_detail['strikes']),
                  f'v20: 상세 취소선(정가)도 앞뒤 공백·패딩·~ 없이 가격에만 적용: strikes={v20_detail["strikes"]} bad={v20_detail["badStrike"]}')
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('detail-scroll').scrollTop = 0")
            page.wait_for_timeout(280)
            shot71 = os.path.join(SHOTS, '71-v20-compare-no-summary.png')
            page.screenshot(path=shot71)
            shots_to_verify.append(shot71)
            page.locator('[data-testid="offer-row"][data-pid-test="coupbang"]').click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="mall"]', timeout=5000)
            page.wait_for_timeout(300)
            v20_mall = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                return {summary: root.querySelectorAll('[data-testid="detail-summary"], .summary-card').length,
                        summaryText: root.innerText.includes('결제 금액 요약'),
                        toggle: !!root.querySelector('[data-testid="coupon-apply-toggle"]'),
                        mallCoupon: !!root.querySelector('[data-testid="mall-coupon-item"]'),
                        desc: !!root.querySelector('[data-testid="detail-desc"]'),
                        review: !!root.querySelector('[data-testid="review-section"]'),
                        slim: !!root.querySelector('[data-testid="slim-checkout-bar"]')};
            }""")
            check(v20_mall['summary'] == 0 and not v20_mall['summaryText'] and v20_mall['toggle'] and v20_mall['mallCoupon']
                  and v20_mall['desc'] and v20_mall['review'] and v20_mall['slim'],
                  f'v20: 몰 판매 페이지에서도 결제 금액 요약 카드 삭제 · 쿠폰 아코디언·몰 전용 쿠폰·상세 설명 이미지·리뷰·슬림 결제 바 유지: {v20_mall}')
            close_detail(page)
            page.wait_for_timeout(260)

            # ------------------------------------------------------------
            print('\n[16b] v21: 스토어 스타일 상세 — 풀폭 스와이프 갤러리 · 색상 스와치 · 가격/쿠폰 받기 · 적립/혜택/배송 · 리뷰 요약 · 골라 담기')
            open_platform(page, 'all')
            wait_toasts_clear(page)
            page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="compare"]', timeout=5000)
            page.wait_for_timeout(400)
            v21_top = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                const g = root.querySelector('[data-testid="detail-gallery"]');
                const track = root.querySelector('[data-testid="gallery-track"]');
                const slides = Array.from(root.querySelectorAll('[data-testid="gallery-slide"]'));
                const gRect = g.getBoundingClientRect();
                const sRect = slides[0].getBoundingClientRect();
                const imgs = slides.map(s => { const im = s.querySelector('img'); return {src: im.getAttribute('src'), nw: im.naturalWidth, alt: im.alt}; });
                const swatches = Array.from(root.querySelectorAll('[data-testid="color-swatch"]')).map(b => ({slug: b.dataset.slug, text: b.innerText.trim(), sel: b.classList.contains('selected'), pressed: b.getAttribute('aria-pressed')}));
                const msrpEl = root.querySelector('[data-testid="detail-msrp"]');
                const msrpStyle = getComputedStyle(msrpEl);
                const couponBtn = root.querySelector('[data-testid="detail-coupon-btn"]');
                const priceBlock = root.querySelector('[data-testid="detail-price-block"]').getBoundingClientRect();
                const couponRect = couponBtn.getBoundingClientRect();
                const benefit = root.querySelector('[data-testid="detail-benefit-table"]');
                const bRows = Array.from(benefit.querySelectorAll('[data-testid="benefit-row"]')).map(r => ({kind: r.dataset.kind, label: r.querySelector('.dbt-label').innerText.trim(), text: r.innerText.replace(/\\s+/g, ' ')}));
                const rs = root.querySelector('[data-testid="detail-review-summary"]');
                const rel = root.querySelector('[data-testid="detail-related"]');
                const relScroll = root.querySelector('[data-testid="related-carousel"]');
                const info = root.querySelector('[data-testid="detail-info-card"]');
                return {
                  view: root.querySelector('[data-testid="detail-sheet"]').dataset.view,
                  count: g.dataset.count, counter: root.querySelector('[data-testid="gallery-counter"]').innerText.replace(/\\s+/g, ' '),
                  slides: slides.length, kinds: slides.map(s => s.dataset.kind), imgs,
                  gRect: {x: gRect.x, w: gRect.width, h: gRect.height}, sRect: {x: sRect.x, w: sRect.width, h: sRect.height},
                  scrollSnap: getComputedStyle(track).scrollSnapType, overflowX: getComputedStyle(track).overflowX,
                  swatches, selected: root.querySelector('[data-testid="color-selected-name"]').innerText.trim(),
                  msrp: msrpEl.innerText.trim(), msrpLine: msrpStyle.textDecorationLine,
                  msrpPad: parseFloat(msrpStyle.paddingLeft) + parseFloat(msrpStyle.paddingRight),
                  rate: root.querySelector('.dpr-rate').innerText.trim(), sale: root.querySelector('[data-testid="detail-sale-price"]').innerText.trim(),
                  max: root.querySelector('[data-testid="detail-max-price"]').innerText.trim(),
                  couponBtn: couponBtn.innerText.replace(/\\s+/g, ' '), couponRight: couponRect.right, priceRight: priceBlock.right, couponX: couponRect.x,
                  ship: root.querySelector('[data-testid="detail-ship-line"]').innerText.replace(/\\s+/g, ' '),
                  bRows, reviewHead: rs ? rs.querySelector('h2').innerText.replace(/\\s+/g, ' ') : '',
                  reviewCards: rs ? rs.querySelectorAll('[data-testid="review-summary-card"]').length : 0,
                  relatedHead: rel ? rel.querySelector('h2').innerText.trim() : '',
                  relatedCards: rel ? rel.querySelectorAll('[data-testid="related-card"]').length : 0,
                  relatedHearts: rel ? rel.querySelectorAll('[data-testid="related-wish-btn"]').length : 0,
                  relScrollable: relScroll ? relScroll.scrollWidth > relScroll.clientWidth : false,
                  info: !!info, offers: root.querySelectorAll('[data-testid="offer-row"]').length,
                  toggle: !!root.querySelector('[data-testid="coupon-apply-toggle"]'), slim: !!root.querySelector('[data-testid="slim-checkout-bar"]'),
                  hasSummary: !!root.querySelector('[data-testid="detail-summary"], .summary-card'),
                  order: {
                    galleryTop: gRect.top, galleryBottom: gRect.bottom, headTop: root.querySelector('.detail-head').getBoundingClientRect().top,
                    benefitTop: benefit.getBoundingClientRect().top, reviewTop: rs.getBoundingClientRect().top,
                    relatedTop: rel.getBoundingClientRect().top, infoTop: info.getBoundingClientRect().top
                  }
                };
            }""")
            check(v21_top['view'] == 'compare' and v21_top['count'] == '4' and v21_top['slides'] == 4 and v21_top['counter'] == '1 / 4',
                  f"v21: p1 상세 갤러리 4장 슬라이드 · 카운터 1 / 4: count={v21_top['count']} counter={v21_top['counter']!r}")
            check(abs(v21_top['gRect']['x']) <= 0.5 and round(v21_top['gRect']['w']) == 390 and round(v21_top['gRect']['h']) == 390 and round(v21_top['sRect']['w']) == 390 and round(v21_top['sRect']['h']) == 390,
                  f"v21: 풀폭 1:1 대형 갤러리(좌우 여백 0 · 390×390): gallery={v21_top['gRect']} slide={v21_top['sRect']}")
            check('mandatory' in v21_top['scrollSnap'] and v21_top['overflowX'] == 'auto',
                  f"v21: 가로 스와이프 스크롤 스냅(scroll-snap-type x mandatory · overflow-x auto): {v21_top['scrollSnap']} / {v21_top['overflowX']}")
            check(v21_top['kinds'] == ['original', 'scene', 'color', 'color'] and v21_top['imgs'][0]['src'] == 'assets/products/p1.webp'
                  and v21_top['imgs'][1]['src'] == 'assets/gallery/p1_life.webp' and v21_top['imgs'][2]['src'] == 'assets/gallery/p1_color_black.webp'
                  and v21_top['imgs'][3]['src'] == 'assets/gallery/p1_color_silver.webp' and v21_top['imgs'][0]['nw'] == 720,
                  f"v21: 갤러리 순서 [대표 원본 → 라이프스타일 → 색상 블랙 → 색상 실버]: {[x['src'] for x in v21_top['imgs']]}")
            check([x['text'] for x in v21_top['swatches']] == ['네이비', '블랙', '실버'] and v21_top['swatches'][0]['sel'] and v21_top['selected'] == '네이비'
                  and v21_top['swatches'][0]['pressed'] == 'true',
                  f"v21: 색상 바리에이션 스와치 3종(네이비/블랙/실버) · 기본 선택 네이비: {v21_top['swatches']}")
            check(v21_top['msrp'] == '159,000원' and 'line-through' in v21_top['msrpLine'] and v21_top['msrpPad'] == 0
                  and v21_top['rate'] == '31%' and v21_top['sale'] == '109,000원' and v21_top['max'].endswith('원') and v21_top['max'] == '84,000원',
                  f"v21: 가격 블록 — 취소선 원가 {v21_top['msrp']} → {v21_top['rate']} {v21_top['sale']} + 빨간 최대할인가 {v21_top['max']}")
            check('쿠폰 받기' in v21_top['couponBtn'] and abs(v21_top['couponRight'] - v21_top['priceRight']) <= 2 and v21_top['couponX'] > 250,
                  f"v21: 우측 끝 [🎟️ 쿠폰 받기] 버튼: {v21_top['couponBtn']!r} (x={v21_top['couponX']:.0f} · right={v21_top['couponRight']:.0f}/{v21_top['priceRight']:.0f})")
            check('무료배송' in v21_top['ship'] and '도착' in v21_top['ship'], f"v21: 🚚 무료배송·도착 예정 한 줄: {v21_top['ship']!r}")
            b_labels = [r['label'] for r in v21_top['bRows']]
            b_map = {r['kind']: r['text'] for r in v21_top['bRows']}
            check(b_labels == ['적립', '혜택', '배송'] and '멤버십 최대 적립 포인트' in b_map.get('earn', '') and '원' in b_map.get('earn', '')
                  and '상상페이 카드' in b_map.get('benefit', '') and '무이자 할부' in b_map.get('benefit', '')
                  and '무료배송' in b_map.get('shipping', '') and '도착' in b_map.get('shipping', ''),
                  f"v21: 적립·혜택·배송 2열 라벨-값 표: {b_map}")
            check(re.match(r'^4점 이상 리뷰가 \d+%예요$', v21_top['reviewHead']) and v21_top['reviewCards'] >= 2,
                  f"v21: '4점 이상 리뷰가 OO%예요' 헤더 + 가로 스크롤 리뷰 요약 카드 {v21_top['reviewCards']}장: {v21_top['reviewHead']!r}")
            check(v21_top['relatedHead'] == '다른 구성 상품 골라 담기' and 6 <= v21_top['relatedCards'] <= 8 and v21_top['relatedHearts'] == v21_top['relatedCards'] and v21_top['relScrollable'],
                  f"v21: 다른 구성 상품 골라 담기 가로 스크롤 캐러셀 {v21_top['relatedCards']}개 · 하트 버튼 {v21_top['relatedHearts']} · 가로 스크롤={v21_top['relScrollable']}")
            check(v21_top['info'] and v21_top['offers'] == 3 and v21_top['toggle'] and v21_top['slim'] and not v21_top['hasSummary'],
                  'v21: 기존 유지 요소 — 실시간 판매 정보 카드 · 몰별 가격비교 3몰 · 쿠폰 접힘 아코디언 · 초슬림 결제 바 (결제 금액 요약 카드 없음)')
            o = v21_top['order']
            check(o['galleryBottom'] <= o['headTop'] + 1 and o['benefitTop'] < o['reviewTop'] < o['relatedTop'] < o['infoTop'],
                  f"v21: 세로 배치 순서 갤러리 → 상품 정보 → 적립/혜택/배송 → 리뷰 요약 → 골라 담기 → 실시간 판매 정보: {o}")

            # 평점 줄 클릭 → 리뷰 요약 섹션으로 스크롤
            page.locator('[data-testid="detail-rating"]').click()
            page.wait_for_function("() => document.getElementById('detail-scroll').scrollTop > 300", timeout=3000)
            page.wait_for_timeout(200)
            scroll_after_rating = page.evaluate("document.getElementById('detail-scroll').scrollTop")
            check(scroll_after_rating > 300, f'v21: 평점 줄(★ 4.8 · N건 리뷰) 클릭 → 리뷰 섹션으로 스크롤 (scrollTop={scroll_after_rating})')

            # 스크린샷 72: 상세 상단 풀폭 갤러리 + 가격 + 우측 쿠폰 버튼
            wait_toasts_clear(page)
            page.evaluate("document.getElementById('detail-scroll').scrollTop = 0")
            page.wait_for_timeout(320)
            shot72 = os.path.join(SHOTS, '72-v21-detail-gallery-top.png')
            page.screenshot(path=shot72)
            shots_to_verify.append(shot72)

            # 슬라이드 2: 라이프스타일 컷 (좌/우 버튼 클릭) → 2 / 4
            page.locator('[data-testid="gallery-next"]').click()
            page.wait_for_function("() => document.getElementById('gallery-current').innerText.trim() === '2'", timeout=3000)
            page.wait_for_timeout(240)
            v21_slide2 = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                const slides = Array.from(root.querySelectorAll('[data-testid="gallery-slide"]'));
                const im = slides[1].querySelector('img');
                return {counter: root.querySelector('[data-testid="gallery-counter"]').innerText.replace(/\\s+/g, ' '),
                        index: root.querySelector('[data-testid="detail-gallery"]').dataset.index,
                        scrollLeft: document.getElementById('detail-gallery-track').scrollLeft,
                        nw: im.naturalWidth, alt: im.alt,
                        dotsOn: Array.from(root.querySelectorAll('.gallery-dots i')).findIndex(d => d.classList.contains('on'))};
            }""")
            check(v21_slide2['counter'] == '2 / 4' and v21_slide2['index'] == '1' and round(v21_slide2['scrollLeft']) == 390 and v21_slide2['nw'] == 720 and v21_slide2['dotsOn'] == 1,
                  f"v21: 갤러리 다음 버튼 → 슬라이드 2(라이프스타일 컷) · 카운터 2 / 4 · 도트 갱신: {v21_slide2}")
            wait_toasts_clear(page)
            shot73 = os.path.join(SHOTS, '73-v21-detail-lifestyle-slide2.png')
            page.screenshot(path=shot73)
            shots_to_verify.append(shot73)

            # 색상 스와치 클릭 → 해당 색상 슬라이드(3번째)로 이동 + 선택 저장 + 스와치 선택 상태
            page.locator('#detail-layer [data-testid="color-swatch"][data-slug-test="black"]').click()
            page.wait_for_function("() => Math.abs(document.getElementById('detail-gallery-track').scrollLeft - document.getElementById('detail-gallery-track').clientWidth * 2) < 3", timeout=3000)
            page.wait_for_timeout(200)
            v21_color = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                const sw = Array.from(root.querySelectorAll('[data-testid="color-swatch"]')).map(b => ({slug: b.dataset.slug, sel: b.classList.contains('selected'), pressed: b.getAttribute('aria-pressed')}));
                const saved = JSON.parse(localStorage.getItem('imaginary-shopping-v1') || '{}');
                return {counter: root.querySelector('[data-testid="gallery-counter"]').innerText.replace(/\\s+/g, ' '),
                        selected: root.querySelector('[data-testid="color-selected-name"]').innerText.trim(),
                        sw, savedPick: (saved.colorPick || {}).p1 || ''};
            }""")
            check(v21_color['counter'] == '3 / 4' and v21_color['selected'] == '블랙'
                  and [x for x in v21_color['sw'] if x['sel']] == [{'slug': 'black', 'sel': True, 'pressed': 'true'}] and v21_color['savedPick'] == 'black',
                  f"v21: 색상 스와치 '블랙' 탭 → 색상 컷 슬라이드(3 / 4) 이동 · 선택 상태 저장: {v21_color}")
            wait_toasts_clear(page)
            shot74 = os.path.join(SHOTS, '74-v21-detail-color-swatch.png')
            page.screenshot(path=shot74)
            shots_to_verify.append(shot74)

            # [🎟️ 쿠폰 받기] 버튼 → 쿠폰 접힘 아코디언 열림 + 해당 위치로 이동
            page.evaluate("document.getElementById('detail-scroll').scrollTop = 0")
            page.wait_for_timeout(220)
            page.locator('#detail-layer [data-testid="detail-coupon-btn"]').click()
            page.wait_for_function("() => !!document.querySelector('#coupon-collapse #coupon-list') && document.getElementById('detail-scroll').scrollTop > 500", timeout=3000)
            page.wait_for_timeout(200)
            v21_coupon = page.evaluate("""() => ({
                list: !!document.querySelector('#coupon-collapse #coupon-list'),
                toggleOpen: (document.querySelector('[data-testid="coupon-apply-toggle"]') || {}).classList ? document.querySelector('[data-testid="coupon-apply-toggle"]').classList.contains('open') : false,
                scrollTop: document.getElementById('detail-scroll').scrollTop,
                expand: document.querySelector('[data-testid="coupon-apply-toggle"]').getAttribute('aria-expanded')
            })""")
            check(v21_coupon['list'] and v21_coupon['toggleOpen'] and v21_coupon['scrollTop'] > 500 and v21_coupon['expand'] == 'true',
                  f"v21: [🎟️ 쿠폰 받기] 클릭 → 쿠폰 조합 아코디언 열림·쿠폰 위치로 이동: {v21_coupon}")

            # 스크린샷 75: 적립/혜택/배송 + 리뷰 요약 + 다른 구성 상품 골라 담기
            wait_toasts_clear(page)
            page.evaluate("""() => { const sc = document.getElementById('detail-scroll'); const el = document.querySelector('[data-testid="detail-benefit-table"]'); sc.scrollTop += Math.round(el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 10); }""")
            page.wait_for_timeout(320)
            shot75 = os.path.join(SHOTS, '75-v21-detail-benefits-carousel.png')
            page.screenshot(path=shot75)
            shots_to_verify.append(shot75)

            # 장바구니 옵션명 반영 (선택 색상 '블랙')
            page.locator('#detail-layer [data-testid="detail-add-cart-btn"]').click()
            page.wait_for_timeout(300)
            cart_pick = page.evaluate("""() => {
                const saved = JSON.parse(localStorage.getItem('imaginary-shopping-v1') || '{}');
                const out = [];
                Object.keys(saved.cart || {}).forEach(pid => (saved.cart[pid] || []).forEach(it => { if (it.productId === 'p1') out.push({pid, colorName: it.colorName || '', colorSlug: it.colorSlug || '', qty: it.qty}); }));
                return out;
            }""")
            check(any(c['colorName'] == '블랙' and c['colorSlug'] == 'black' for c in cart_pick),
                  f"v21: 장바구니 항목에 선택 옵션명 저장(색상: 블랙): {cart_pick}")
            wait_toasts_clear(page)
            close_detail(page)
            page.wait_for_timeout(260)
            # 장바구니 화면에서도 옵션명 표시
            page.locator('[data-testid="nav-cart"]').click()
            page.wait_for_timeout(360)
            page.locator('[data-testid="cart-platform-tab"][data-pid-test="coupbang"]').click()
            page.wait_for_timeout(360)
            cart_opt_txt = page.locator('[data-testid="cart-item"][data-id="p1"] [data-testid="cart-item-option"]').first.inner_text().strip() if page.locator('[data-testid="cart-item"][data-id="p1"]').count() > 0 else ''
            check(cart_opt_txt == '색상: 블랙', f"v21: 장바구니 화면 상품 행에 옵션명 표시: {cart_opt_txt!r}")

            # 저장된 색상 선택이 상세 재오픈 시 복원 (블랙 슬라이드 3 / 4 · 스와치 선택)
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(260)
            open_platform(page, 'all')
            wait_toasts_clear(page)
            page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            page.wait_for_function("() => document.getElementById('gallery-current') && document.getElementById('gallery-current').innerText.trim() === '3'", timeout=3000)
            page.wait_for_timeout(240)
            v21_reopen = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                const sw = root.querySelector('[data-testid="color-swatch"].selected');
                return {counter: root.querySelector('[data-testid="gallery-counter"]').innerText.replace(/\\s+/g, ' '),
                        selected: root.querySelector('[data-testid="color-selected-name"]').innerText.trim(),
                        sw: sw ? sw.dataset.slug : ''};
            }""")
            check(v21_reopen['counter'] == '3 / 4' and v21_reopen['selected'] == '블랙' and v21_reopen['sw'] == 'black',
                  f"v21: 상세 재오픈 시 저장된 색상 선택·사진 슬라이드 복원: {v21_reopen}")

            # 몰 판매 페이지(mall)에서도 동일 갤러리·스와치·혜택 표·리뷰 요약·골라 담기 적용
            page.locator('#detail-layer [data-testid="offer-row"][data-pid-test="coupbang"]').click()
            page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="mall"]', timeout=5000)
            page.wait_for_timeout(400)
            v21_mall = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                const g = root.querySelector('[data-testid="detail-gallery"]');
                return {view: root.querySelector('[data-testid="detail-sheet"]').dataset.view,
                        slides: root.querySelectorAll('[data-testid="gallery-slide"]').length,
                        counter: root.querySelector('[data-testid="gallery-counter"]').innerText.replace(/\\s+/g, ' '),
                        swatches: root.querySelectorAll('[data-testid="color-swatch"]').length,
                        benefits: root.querySelectorAll('[data-testid="benefit-row"]').length,
                        reviewCards: root.querySelectorAll('[data-testid="review-summary-card"]').length,
                        related: root.querySelectorAll('[data-testid="related-card"]').length,
                        reviewSec: !!root.querySelector('[data-testid="review-section"]'),
                        desc: !!root.querySelector('[data-testid="detail-desc"]'),
                        gW: Math.round(g.getBoundingClientRect().width)};
            }""")
            check(v21_mall['view'] == 'mall' and v21_mall['slides'] == 4 and v21_mall['swatches'] == 3 and v21_mall['benefits'] == 3
                  and v21_mall['reviewCards'] >= 2 and 6 <= v21_mall['related'] <= 8 and v21_mall['reviewSec'] and v21_mall['desc'] and v21_mall['gW'] == 390,
                  f"v21: 몰 판매 페이지에도 풀폭 갤러리·색상 스와치·혜택 표·리뷰 요약·골라 담기 + 기존 리뷰 전체·상세 설명 유지: {v21_mall}")
            close_detail(page)
            page.wait_for_timeout(260)

            # v22: 모든 상품 2번째 슬라이드는 AI 실사 라이프스타일 컷(대표 원본 + _life.webp 2장, 1 / 2)
            open_product_detail(page, 'p2')
            page.wait_for_function("() => { const s = document.querySelectorAll('#detail-layer.active [data-testid=\\\"gallery-slide\\\"]'); return s.length === 2 && Array.from(s).every(f => { const i = f.querySelector('img'); return i && i.complete && i.naturalWidth > 0; }); }", timeout=8000)
            v21_p2 = page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                const slides = Array.from(root.querySelectorAll('[data-testid="gallery-slide"]'));
                return {counter: root.querySelector('[data-testid="gallery-counter"]').innerText.replace(/\\s+/g, ' '),
                        srcs: slides.map(s => s.querySelector('img').getAttribute('src')),
                        kinds: slides.map(s => s.dataset.kind),
                        nw: slides.map(s => s.querySelector('img').naturalWidth),
                        swatches: root.querySelectorAll('[data-testid="color-swatches"]').length};
            }""")
            check(v21_p2['counter'] == '1 / 2' and v21_p2['srcs'] == ['assets/products/p2.webp', 'assets/gallery/p2_life.webp']
                  and v21_p2['kinds'] == ['original', 'scene'] and v21_p2['nw'] == [720, 720] and v21_p2['swatches'] == 0,
                  f"v22: 일반 상품(p2) — 대표 원본 + AI 실사 라이프스타일 컷(_life.webp) 2장(1 / 2) · 색상 스와치 없음: {v21_p2}")
            close_detail(page)
            page.wait_for_timeout(240)

            # 올라간 골라 담기 카드 탭 → 해당 상품 상세로 이동, 하트 버튼 → 찜 토글
            open_product_detail(page, 'p1')
            rel_first = page.locator('#detail-layer [data-testid="related-card"]').first
            rel_id = rel_first.get_attribute('data-id-test')
            rel_wish_before = read_saved(page).get('wishlist', [])
            page.locator('#detail-layer [data-testid="related-wish-btn"]').first.click()
            page.wait_for_timeout(180)
            rel_wish_after = read_saved(page).get('wishlist', [])
            check(rel_first.locator('[data-testid="related-wish-btn"]').evaluate("el => el.classList.contains('active')") and (rel_id in rel_wish_after) != (rel_id in rel_wish_before),
                  f"v21: 골라 담기 카드 하트 버튼 → 찜 토글 ({rel_id})")
            rel_first.locator('.related-name').click()
            page.wait_for_function("(relId) => { const sh = document.querySelector('#detail-layer.active [data-testid=\"detail-sheet\"]'); return sh && sh.dataset.productId === relId; }", arg=rel_id, timeout=3000)
            page.wait_for_timeout(240)
            v21_rel_nav = page.evaluate("() => { const sh = document.querySelector('#detail-layer.active [data-testid=\\\"detail-sheet\\\"]'); return {id: sh.dataset.productId, view: sh.dataset.view, gallery: sh.querySelectorAll('[data-testid=\\\"gallery-slide\\\"]').length}; }")
            check(v21_rel_nav['id'] == rel_id and v21_rel_nav['gallery'] >= 2,
                  f"v21: 골라 담기 카드 탭 → 해당 상품({rel_id}) 상세 이동: {v21_rel_nav}")
            close_detail(page)
            page.wait_for_timeout(260)

            # 전 상품(159종) 갤러리·색상 스키마 및 이미지 파일 로드 전수 검증
            gal_all = page.evaluate("""async () => {
                const all = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS, ...IS.AD_UNITS, ...IS.LUXURY_PRODUCTS];
                const bad = [];
                const urls = new Set();
                let lifeN = 0, colorN = 0, colorProd = 0, detailN = 0, lifeSecondBad = 0;
                for (const p of all) {
                    if (!Array.isArray(p.gallery) || p.gallery.length < 2) bad.push([p.id, 'len']);
                    else {
                        for (const u of p.gallery) urls.add(u);
                        if (p.gallery.some(u => u.includes('_life.webp'))) lifeN++;
                        if (p.gallery.some(u => u.includes('_detail.webp'))) detailN++;
                        if (p.gallery[1] !== `assets/gallery/${p.id}_life.webp`) lifeSecondBad++;
                    }
                    const cols = Array.isArray(p.colors) ? p.colors : [];
                    if (cols.length) { colorProd++; colorN += cols.filter(c => c.img !== p.photo).length; }
                    for (const c of cols) if (!p.gallery.includes(c.img)) bad.push([p.id, 'color-not-in-gallery']);
                }
                const missing = [];
                await Promise.all(Array.from(urls).map(u => new Promise(res => { const im = new Image(); im.onload = () => { if (!(im.naturalWidth === 720 && im.naturalHeight === 720)) missing.push([u, im.naturalWidth + 'x' + im.naturalHeight]); res(); }; im.onerror = () => { missing.push([u, 'error']); res(); }; im.src = u; })));
                const gen = IS.generateImaginaryProduct([]);
                return {total: all.length, urls: urls.size, bad, missing, lifeN, colorProd, colorN, detailN, lifeSecondBad,
                        genGallery: (gen.gallery || []).length, genColors: (gen.colors || []).length};
            }""")
            check(gal_all['total'] == 159 and len(gal_all['bad']) == 0 and len(gal_all['missing']) == 0 and gal_all['urls'] == 332,
                  f"v22: 전 상품 159종 gallery(≥2)·colors 연결 · 갤러리 이미지 {gal_all['urls']}개 전부 720×720 로드 (문제 {gal_all['bad'][:3]} · 누락 {gal_all['missing'][:3]})")
            check(gal_all['lifeN'] == 159 and gal_all['lifeSecondBad'] == 0 and gal_all['detailN'] == 0 and gal_all['colorProd'] == 7 and gal_all['colorN'] == 14,
                  f"v22: 전 상품 159종 AI 실사 라이프스타일 컷(_life.webp) 2번째 슬라이드 · _detail.webp 0건 · 색상 7종×2색=14장 = life {gal_all['lifeN']} / secondBad {gal_all['lifeSecondBad']} / detail {gal_all['detailN']} / color {gal_all['colorProd']}·{gal_all['colorN']}")
            check(gal_all['genGallery'] >= 2 and gal_all['genColors'] == 0,
                  f"v22: 실시간 생성 상품도 gallery(≥2장) 상속: {gal_all['genGallery']}장")

            # ------------------------------------------------------------
            print('\n[16c] v22: 전 상품 159종 AI 실사 라이프스타일 컷(_life.webp) 전수 교체 — 2번째 슬라이드 2 / N · 스크린샷 76~79')
            def v22_life_slide2(pid, shot_name, luxury=False):
                if luxury:
                    open_luxury_detail(page, pid)
                else:
                    open_product_detail(page, pid)
                page.wait_for_function("() => document.querySelectorAll('#detail-layer.active [data-testid=\"gallery-slide\"]').length === 2", timeout=8000)
                page.evaluate("document.getElementById('detail-scroll').scrollTop = 0")
                wait_toasts_clear(page)
                page.wait_for_timeout(220)
                page.locator('#detail-layer.active [data-testid="gallery-next"]').click()
                page.wait_for_function("() => document.getElementById('gallery-current').innerText.trim() === '2'", timeout=3000)
                page.wait_for_function("() => { const s = document.querySelectorAll('#detail-layer.active [data-testid=\"gallery-slide\"]'); const im = s[1] && s[1].querySelector('img'); return im && im.complete && im.naturalWidth === 720; }", timeout=8000)
                page.wait_for_timeout(240)
                info = page.evaluate("""() => {
                    const root = document.querySelector('#detail-layer.active');
                    const slides = Array.from(root.querySelectorAll('[data-testid="gallery-slide"]'));
                    const im = slides[1].querySelector('img');
                    const g = root.querySelector('[data-testid="detail-gallery"]');
                    const tag = root.querySelector('[data-testid="luxury-detail-house"]');
                    return {counter: root.querySelector('[data-testid="gallery-counter"]').innerText.replace(/\\s+/g, ' '),
                            index: g.dataset.index, count: g.dataset.count,
                            scrollLeft: document.getElementById('detail-gallery-track').scrollLeft,
                            src: im.getAttribute('src'), alt: im.alt, nw: im.naturalWidth, nh: im.naturalHeight,
                            kind: slides[1].dataset.kind, luxuryTag: tag ? tag.innerText.trim() : ''};
                }""")
                shot = os.path.join(SHOTS, shot_name)
                page.screenshot(path=shot)
                shots_to_verify.append(shot)
                check(info['counter'] == '2 / 2' and info['index'] == '1' and info['count'] == '2' and round(info['scrollLeft']) == 390
                      and info['src'] == f'assets/gallery/{pid}_life.webp' and info['kind'] == 'scene'
                      and info['nw'] == 720 and info['nh'] == 720 and '라이프스타일 컷' in info['alt']
                      and (not luxury or bool(info['luxuryTag'])),
                      f"v22: {pid} 2번째 슬라이드 AI 실사 라이프스타일 컷({shot_name}) · 2 / 2 · 390px 스크롤 · 720×720: {info}")
                close_detail(page)
                page.wait_for_timeout(240)

            open_platform(page, 'all')
            wait_toasts_clear(page)
            page.wait_for_timeout(200)
            v22_life_slide2('p72', '76-v22-life-p72.png')
            v22_life_slide2('elec13', '78-v22-life-elec13.png')
            open_dept(page)
            page.wait_for_timeout(360)
            v22_life_slide2('lux_food5', '77-v22-life-lux-food5.png', luxury=True)
            v22_life_slide2('lux1', '79-v22-life-lux1.png', luxury=True)
            page.locator('[data-testid="nav-shop"]').click()
            page.wait_for_timeout(300)

        else:
            _meta = json.load(open(_split_state + '.meta.json', encoding='utf-8'))
            results.extend(_meta.get('results', []))
            shots_to_verify.extend(_meta.get('shots_to_verify', []))
            console_errors.extend(_meta.get('console_errors', []))
            page_errors.extend(_meta.get('page_errors', []))
            failed_requests.extend(_meta.get('failed_requests', []))
            requested_urls.extend(re.sub(r'^http://127\.0\.0\.1:\d+/', f'http://127.0.0.1:{port}/', u) for u in _meta.get('requested_urls', []))
            page.goto(base_url, wait_until='load')
            page.wait_for_timeout(400)
        # ------------------------------------------------------------
        if os.environ.get('IS_TEST_RESUME_V29') != '1':
            print('\n[16d] v23: 가격 단일 진실 공급원 — 카드 ↔ 가격비교 몰별 행 ↔ 몰 판매 페이지 ↔ 하단 결제 바 ↔ 결제창 1원 단위 일치')
            v23_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
            add_fixture_address(v23_ctx)
            v23_errors = []
            v23_page = v23_ctx.new_page()
            v23_page.on('pageerror', lambda e: v23_errors.append(f'pageerror: {e}'))
            v23_page.on('console', lambda m: v23_errors.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            v23_page.goto(base_url, wait_until='load')
            wait_app_ready(v23_page)

            def v23_read_card(pid):
                return v23_page.evaluate("""(id) => {
                    const c = document.querySelector(`[data-testid="product-grid"] [data-testid="product-card"][data-id="${id}"]`);
                    if (!c) return null;
                    const orig = c.querySelector('[data-testid="card-msrp"]');
                    return {price: Number(c.dataset.price), sale: Number(c.dataset.salePrice), rate: Number(c.dataset.rate),
                            ship: Number(c.dataset.ship), freeShip: c.dataset.freeShip === 'true', maxPrice: Number(c.dataset.maxPrice),
                            final: Number(c.dataset.final), priceText: c.querySelector('.price').innerText.trim(),
                            rateText: (c.querySelector('.rate') || {}).innerText || '', origText: orig ? orig.innerText.trim() : '',
                            offerPid: c.dataset.pidOffer || ''};
                }""", pid)

            def v23_read_detail():
                return v23_page.evaluate("""() => {
                    const root = document.querySelector('#detail-layer.active');
                    if (!root) return null;
                    const sheet = root.querySelector('[data-testid="detail-sheet"]');
                    const block = root.querySelector('[data-testid="detail-price-block"]');
                    const rows = Array.from(root.querySelectorAll('[data-testid="offer-row"]')).map(r => ({
                        pid: r.dataset.pidTest, msrp: Number(r.dataset.msrp), sale: Number(r.dataset.salePrice), rate: Number(r.dataset.rate),
                        ship: Number(r.dataset.ship), freeShip: r.dataset.freeShip === 'true', discount: Number(r.dataset.discount),
                        couponPrice: Number(r.dataset.couponPrice), maxPrice: Number(r.dataset.maxPrice), maxFinal: Number(r.dataset.maxFinal), final: Number(r.dataset.final),
                        saleText: r.querySelector('.offer-base').innerText.trim(),
                        maxText: r.querySelector('[data-testid="offer-max-price"]').innerText.trim(),
                        shipText: r.querySelector('[data-testid="offer-shipping"]').innerText.trim(),
                        finalText: r.querySelector('[data-testid="offer-final-price"]').innerText.trim(),
                        noteText: r.querySelector('[data-testid="offer-final-note"]').innerText.trim(),
                        winner: r.dataset.winner === 'true'}));
                    return {view: sheet.dataset.view, platform: sheet.dataset.platform, exclusive: sheet.dataset.exclusive || '',
                        block: block ? {msrp: Number(block.dataset.msrp), sale: Number(block.dataset.salePrice), rate: Number(block.dataset.rate), discount: Number(block.dataset.discount),
                            couponPrice: Number(block.dataset.couponPrice), maxDiscount: Number(block.dataset.maxDiscount), maxPrice: Number(block.dataset.maxPrice), ship: Number(block.dataset.ship),
                            final: Number(block.dataset.final), maxFinal: Number(block.dataset.maxFinal)} : null,
                        msrpText: root.querySelector('[data-testid="detail-msrp"]').innerText.trim(),
                        saleText: root.querySelector('[data-testid="detail-sale-price"]').innerText.trim(),
                        rateText: root.querySelector('[data-testid="detail-rate"]').innerText.trim(),
                        maxText: root.querySelector('[data-testid="detail-max-price"]').innerText.trim(),
                        maxLabel: root.querySelector('[data-testid="detail-max-label"]').innerText.trim(),
                        maxFinalText: (root.querySelector('[data-testid="detail-max-final"]') || {}).innerText || '',
                        finalVal: Number(root.querySelector('[data-testid="final-price"]').dataset.value),
                        finalText: root.querySelector('[data-testid="final-price"]').innerText.trim(),
                        shipLine: root.querySelector('[data-testid="detail-ship-line"]').innerText.replace(/\\s+/g, ' ').trim(),
                        mallHeadSale: root.querySelector('[data-testid="mall-head-sale-price"]') ? Number(root.querySelector('[data-testid="mall-head-sale-price"]').dataset.value) : null,
                        mallHeadText: (root.querySelector('#mall-head') || {}).innerText || '',
                        compareNote: (root.querySelector('[data-testid="compare-note"]') || {}).innerText || '',
                        rows};
                }""")

            def v23_read_pay():
                return v23_page.evaluate("""() => {
                    const sheet = document.querySelector('#pay-layer.active [data-testid="pay-sheet"]');
                    if (!sheet) return null;
                    const body = sheet.querySelector('#pay-body');
                    const amt = sheet.querySelector('[data-testid="pay-amount"]');
                    const base = sheet.querySelector('[data-testid="pay-base-price"]');
                    const ship = sheet.querySelector('[data-testid="pay-shipping"]');
                    return {amountVal: Number(amt.dataset.value), amountText: amt.innerText.trim(),
                        baseVal: Number(base.dataset.value), baseText: base.innerText.trim(),
                        shipVal: Number(ship.dataset.value), shipText: ship.innerText.trim(),
                        bodyFinal: Number(body.dataset.final), bodySale: Number(body.dataset.salePrice), bodyCoupon: Number(body.dataset.couponPrice), bodyShip: Number(body.dataset.ship)};
                }""")

            V23_IDS = ['p1', 'p3', 'p5', 'p6', 'p9', 'p13', 'p14', 'p26', 'p31', 'p34', 'p44', 'p47', 'p54', 'p61', 'p71', 'p72',
                       'p53', 'p78', 'elec1', 'elec2', 'elec6', 'elec12', 'elec13', 'elec26', 'elec28']
            v23_bad = []
            v23_row_count = 0
            v23_pay_count = 0
            v23_compare_products = 0
            v23_exclusive_products = 0
            for pid in V23_IDS:
                card = v23_read_card(pid)
                if not card:
                    v23_bad.append([pid, 'no-card'])
                    continue
                v23_page.locator(f'[data-testid="product-grid"] [data-testid="product-card"][data-id="{pid}"] .card-title').first.click()
                v23_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
                v23_page.wait_for_timeout(200)
                det = v23_read_detail()
                rows = det['rows']
                if det['view'] == 'compare' and rows:
                    v23_compare_products += 1
                    r0 = rows[0]
                    if not (card['sale'] == r0['sale'] == card['price'] and card['rate'] == r0['rate'] and card['ship'] == r0['ship']
                            and card['maxPrice'] == r0['maxPrice'] and card['final'] == r0['final']
                            and card['priceText'] == f"{r0['sale']:,}원~" and card['rateText'] == f"{r0['rate']}%" and card['origText'] == f"{r0['msrp']:,}원"):
                        v23_bad.append([pid, 'card!=compare-first-row', card, r0])
                    if [r['sale'] for r in rows] != sorted([r['sale'] for r in rows]):
                        v23_bad.append([pid, 'rows-not-sorted-by-sale'])
                    for r in rows:
                        if not (r['couponPrice'] == r['sale'] - r['discount'] and r['final'] == r['couponPrice'] + r['ship']
                                and r['maxPrice'] <= r['sale'] and r['maxFinal'] == r['maxPrice'] + r['ship']
                                and r['saleText'] == f"{r['sale']:,}" and r['maxText'] == f"최대할인가 {r['maxPrice']:,}"
                                and r['shipText'] == (f"{r['ship']:,}" if r['ship'] else '무료') and r['finalText'] == f"{r['final']:,}원"
                                and r['noteText'] == (('배송비 포함 · 무료배송' if r['freeShip'] else f"배송비 포함 (+{r['ship']:,})") + (f" · 쿠폰 -{r['discount']:,}" if r['discount'] > 0 else ''))):
                            v23_bad.append([pid, 'row-arithmetic/text', r])
                    sel = [r for r in rows if r['pid'] == det['platform']][0]
                    b = det['block']
                    if not (b['sale'] == sel['sale'] and b['rate'] == sel['rate'] and b['ship'] == sel['ship'] and b['final'] == sel['final']
                            and b['maxPrice'] == sel['maxPrice'] and b['couponPrice'] == sel['couponPrice'] and b['discount'] == sel['discount']
                            and det['saleText'] == f"{sel['sale']:,}원" and det['rateText'] == f"{sel['rate']}%"
                            and det['maxText'] == f"{sel['maxPrice']:,}원" and det['finalVal'] == sel['final'] and det['finalText'] == f"{sel['final']:,}원"
                            and det['mallHeadSale'] == sel['sale'] and det['msrpText'] == f"{sel['msrp']:,}원"
                            and '판매가=쿠폰 전 상품가' in det['compareNote'] and '최대할인가=발급 가능 쿠폰 최대 조합 적용가(배송비 별도)' in det['compareNote']
                            and '최종 결제가=쿠폰 적용가+배송비(배송비 포함)' in det['compareNote']):
                        v23_bad.append([pid, 'head!=selected-row', det, sel])
                else:
                    v23_exclusive_products += 1
                    b = det['block']
                    if not (card['sale'] == b['sale'] and card['rate'] == b['rate'] and card['ship'] == b['ship'] and card['final'] == b['final']
                            and card['maxPrice'] == b['maxPrice'] and det['finalVal'] == b['final'] and det['mallHeadSale'] == b['sale']
                            and det['saleText'] == f"{b['sale']:,}원" and det['rateText'] == f"{b['rate']}%"):
                        v23_bad.append([pid, 'exclusive-card!=mall', card, b])
                for ri, rr in enumerate(rows):
                    v23_page.locator(f'#detail-layer.active [data-testid="offer-row"][data-pid-test="{rr["pid"]}"]').click()
                    v23_page.wait_for_function("(pid) => { const s = document.querySelector('#detail-layer.active [data-testid=\"detail-sheet\"]'); return s && s.dataset.view === 'mall' && s.dataset.platform === pid; }", arg=rr['pid'], timeout=5000)
                    v23_page.wait_for_timeout(130)
                    m = v23_read_detail()
                    mb = m['block']
                    exp_ship_text = f"{rr['ship']:,}원" if rr['ship'] else '무료배송'
                    if not (m['view'] == 'mall' and m['platform'] == rr['pid'] and mb['sale'] == rr['sale'] and mb['rate'] == rr['rate']
                            and mb['ship'] == rr['ship'] and mb['final'] == rr['final'] and mb['maxPrice'] == rr['maxPrice']
                            and mb['couponPrice'] == rr['couponPrice'] and mb['discount'] == rr['discount'] and mb['msrp'] == rr['msrp']
                            and m['saleText'] == f"{rr['sale']:,}원" and m['rateText'] == f"{rr['rate']}%" and m['maxText'] == f"{rr['maxPrice']:,}원"
                            and m['finalVal'] == rr['final'] and m['finalText'] == f"{rr['final']:,}원" and m['mallHeadSale'] == rr['sale']
                            and m['msrpText'] == f"{rr['msrp']:,}원" and exp_ship_text in m['shipLine']
                            and ('배송비 별도' in m['maxLabel'] if rr['ship'] else '배송비 별도' not in m['maxLabel'])):
                        v23_bad.append([pid, rr['pid'], 'row!=mall', rr, mb, m['saleText'], m['maxText'], m['finalVal'], m['maxLabel'], m['shipLine']])
                    v23_page.click('#detail-layer.active [data-testid="checkout-btn"]')
                    v23_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
                    v23_page.wait_for_timeout(110)
                    pay = v23_read_pay()
                    v23_pay_count += 1
                    if not (pay and pay['amountVal'] == rr['final'] and pay['amountText'] == f"{rr['final']:,}원" and pay['baseVal'] == rr['sale']
                            and pay['shipVal'] == rr['ship'] and pay['bodyFinal'] == rr['final'] and pay['bodySale'] == rr['sale'] and pay['bodyCoupon'] == rr['couponPrice']):
                        v23_bad.append([pid, rr['pid'], 'pay!=row', rr, pay])
                    v23_page.click('#pay-layer.active .pay-header [data-action="close-pay"]')
                    v23_page.wait_for_timeout(110)
                    v23_row_count += 1
                    if det['view'] == 'compare' and ri < len(rows) - 1:
                        v23_page.locator('#detail-layer.active [data-testid="back-to-compare"]').click()
                        v23_page.wait_for_function("() => { const s = document.querySelector('#detail-layer.active [data-testid=\"detail-sheet\"]'); return s && s.dataset.view === 'compare'; }", timeout=5000)
                        v23_page.wait_for_timeout(110)
                close_detail(v23_page)
                v23_page.wait_for_timeout(120)
            check(v23_compare_products >= 20 and v23_exclusive_products >= 1 and v23_row_count >= 30 and v23_pay_count == v23_row_count and not v23_bad,
                  f"v23: 상품 {len(V23_IDS)}종(일반·전자·단독·무료/유료배송·색상 보유 포함) · 몰 행 {v23_row_count}개 · 결제창 {v23_pay_count}건 — 카드/가격비교 행/몰 판매 페이지/하단 바/결제창 1원 단위 전수 일치(문제 {len(v23_bad)}건: {v23_bad[:2]})")

            v23_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
            v23_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="compare"]', timeout=5000)
            v23_page.wait_for_timeout(260)
            wait_toasts_clear(v23_page)
            v23_page.evaluate("document.querySelector('.compare-card').scrollIntoView({block: 'center'})")
            v23_page.wait_for_timeout(320)
            shot80 = os.path.join(SHOTS, '80-v23-compare-prices.png')
            v23_page.screenshot(path=shot80)
            shots_to_verify.append(shot80)
            v23_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="coupbang"]').click()
            v23_page.wait_for_function("() => { const s = document.querySelector('#detail-layer.active [data-testid=\"detail-sheet\"]'); return s && s.dataset.view === 'mall' && s.dataset.platform === 'coupbang'; }", timeout=5000)
            v23_page.wait_for_timeout(280)
            wait_toasts_clear(v23_page)
            v23_page.evaluate("document.getElementById('detail-scroll').scrollTop = 0")
            v23_page.wait_for_timeout(220)
            shot81 = os.path.join(SHOTS, '81-v23-mall-price-match.png')
            v23_page.screenshot(path=shot81)
            shots_to_verify.append(shot81)
            shot_check = v23_page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active');
                return {sale: root.querySelector('[data-testid="detail-sale-price"]').innerText.trim(), max: root.querySelector('[data-testid="detail-max-price"]').innerText.trim(),
                        final: root.querySelector('[data-testid="final-price"]').innerText.trim(), ship: root.querySelector('[data-testid="detail-ship-line"]').innerText.replace(/\\s+/g, ' ').trim()};
            }""")
            check(shot_check['sale'] == '21,900원' and shot_check['max'] == '18,280원' and shot_check['final'] == '24,900원' and '3,000원' in shot_check['ship'],
                  f"v23 스크린샷 80·81: p9 몰 판매 페이지 — 판매가 {shot_check['sale']} · 최대할인가 {shot_check['max']} · 최종 {shot_check['final']} (가격비교 행과 동일): {shot_check}")
            close_detail(v23_page)
            v23_page.wait_for_timeout(200)

            # ------------------------------------------------------------
            print('\n[16e] v23: 장바구니·결제창 일치 · 쿠폰 발급 후 최대 조합 == 최대할인가 · 색상 선택')
            def v23_cart_roundtrip(pid):
                v23_page.locator(f'[data-testid="product-grid"] [data-testid="product-card"][data-id="{pid}"] .card-title').first.click()
                v23_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
                v23_page.wait_for_timeout(200)
                det = v23_read_detail()
                rr = det['rows'][0]
                v23_page.locator(f'#detail-layer.active [data-testid="offer-row"][data-pid-test="{rr["pid"]}"]').click()
                v23_page.wait_for_function("(pid) => { const s = document.querySelector('#detail-layer.active [data-testid=\"detail-sheet\"]'); return s && s.dataset.view === 'mall' && s.dataset.platform === pid; }", arg=rr['pid'], timeout=5000)
                v23_page.wait_for_timeout(140)
                v23_page.locator('#detail-layer.active [data-testid="detail-add-cart-btn"]').click()
                v23_page.wait_for_timeout(180)
                close_detail(v23_page)
                v23_page.locator('[data-testid="nav-cart"]').click()
                v23_page.wait_for_timeout(260)
                v23_page.locator(f'[data-testid="cart-platform-tab"][data-pid-test="{rr["pid"]}"]').click()
                v23_page.wait_for_timeout(220)
                cart = v23_page.evaluate("""() => {
                    const item = document.querySelector('[data-testid="cart-item"]');
                    const num = (sel) => { const el = document.querySelector(sel); return el ? Number(el.innerText.replace(/[^0-9]/g, '')) : null; };
                    return {id: item ? item.dataset.id : null, sale: item ? Number(item.dataset.salePrice) : null, lineBase: item ? Number(item.dataset.lineBase) : null,
                        lineDiscount: item ? Number(item.dataset.lineDiscount) : null, lineFinal: item ? Number(item.dataset.lineFinal) : null,
                        baseTotal: num('[data-testid="cart-base-total"]'), shipping: num('[data-testid="cart-shipping"]'), finalTotal: num('[data-testid="cart-final-total"]')};
                }""")
                ok = (cart['id'] == pid and cart['sale'] == rr['sale'] and cart['lineBase'] == rr['sale'] and cart['lineDiscount'] == rr['discount']
                      and cart['lineFinal'] == rr['couponPrice'] and cart['baseTotal'] == rr['sale'] and cart['shipping'] == rr['ship'] and cart['finalTotal'] == rr['final'])
                v23_page.locator('[data-testid="cart-remove-btn"]').first.click()
                v23_page.wait_for_timeout(140)
                v23_page.locator('[data-testid="nav-shop"]').click()
                v23_page.wait_for_timeout(220)
                return ok, pid, rr['pid'], rr, cart

            cart_bad = []
            for pid in ['p1', 'p9', 'p44', 'p54', 'p71', 'elec13']:
                ok, pid, rowpid, rr, cart = v23_cart_roundtrip(pid)
                if not ok:
                    cart_bad.append([pid, rowpid, rr, cart])
            check(not cart_bad, f"v23: 장바구니 라인 금액·배송비·최종 결제금액이 가격비교 행·몰 판매 페이지와 1원 일치(6개 상품): 문제 {cart_bad[:2]}")

            v23_page.locator('[data-testid="platform-chip"][data-pid="coupbang"]').click()
            v23_page.wait_for_timeout(240)
            v23_page.locator('[data-testid="platform-tab-event"]').click()
            v23_page.wait_for_timeout(240)
            v23_page.locator('[data-testid="coupon-claim-all-btn"]').click()
            v23_page.wait_for_timeout(220)
            v23_page.locator('[data-testid="nav-shop"]').click()
            v23_page.wait_for_timeout(240)
            open_platform(v23_page, 'all')
            v23_page.wait_for_timeout(200)
            v23_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p1"] .card-title').first.click()
            v23_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="compare"]', timeout=5000)
            v23_page.wait_for_timeout(200)
            expand_detail_coupons(v23_page)
            picks = v23_page.locator('#detail-layer.active [data-testid="coupon-item"][data-max-pick="true"]')
            v23_page.wait_for_timeout(150)
            for i in range(picks.count()):
                v23_page.locator('#detail-layer.active [data-testid="coupon-item"][data-max-pick="true"]').nth(i).click()
                v23_page.wait_for_timeout(160)
            before_mall = v23_read_detail()
            row_cb = [r for r in before_mall['rows'] if r['pid'] == 'coupbang'][0]
            check(row_cb['discount'] > 0 and row_cb['final'] == row_cb['couponPrice'] + row_cb['ship'] and row_cb['maxPrice'] < row_cb['sale'],
                  f"v23: 쿠폰 발급·최대 조합 선택 후 가격비교 행(새빵) — 판매가 {row_cb['sale']:,} · 쿠폰 적용가 {row_cb['couponPrice']:,} · 최대할인가 {row_cb['maxPrice']:,} · 최종 {row_cb['final']:,}")
            v23_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="coupbang"]').click()
            v23_page.wait_for_function("() => { const s = document.querySelector('#detail-layer.active [data-testid=\"detail-sheet\"]'); return s && s.dataset.view === 'mall' && s.dataset.platform === 'coupbang'; }", timeout=5000)
            v23_page.wait_for_timeout(160)
            m_before = v23_read_detail()
            check(m_before['block']['couponPrice'] == row_cb['couponPrice'] and m_before['block']['final'] == row_cb['final'] and m_before['block']['discount'] == row_cb['discount'],
                  f"v23: 쿠폰 적용 상태 몰 판매 페이지 == 가격비교 행(쿠폰 적용가 {row_cb['couponPrice']:,} · 최종 {row_cb['final']:,})")
            v23_page.locator('#detail-layer.active [data-testid="mall-coupon-claim-btn"]').click()
            v23_page.wait_for_timeout(220)
            m_after = v23_read_detail()
            max_combo_ok = (m_after['block']['couponPrice'] == m_after['block']['maxPrice'] and m_after['block']['final'] == m_after['block']['maxPrice'] + m_after['block']['ship']
                            and m_after['finalVal'] == m_after['block']['final'] and m_after['saleText'] == '109,000원' and m_after['maxText'] == '84,000원')
            v23_page.locator('#detail-layer.active [data-testid="color-swatch"][data-slug-test="black"]').click()
            v23_page.wait_for_timeout(200)
            m_color = v23_read_detail()
            check(m_color['block']['couponPrice'] == m_after['block']['couponPrice'] and m_color['block']['final'] == m_after['block']['final'],
                  'v23: 색상(블랙) 선택 후에도 가격 블록·하단 결제 바 금액 불변')
            v23_page.click('#detail-layer.active [data-testid="checkout-btn"]')
            v23_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
            v23_page.wait_for_timeout(120)
            pay_after = v23_read_pay()
            check(pay_after['amountVal'] == m_after['block']['final'] and pay_after['baseVal'] == 109000 and pay_after['bodyCoupon'] == m_after['block']['couponPrice'],
                  f"v23: 쿠폰 최대 조합 후 결제창 금액 == 최대할인가+배송비 {m_after['block']['final']:,}원 (결제창 {pay_after['amountVal']:,}원)")
            v23_page.click('#pay-layer.active .pay-header [data-action="close-pay"]')
            v23_page.wait_for_timeout(120)
            v23_page.locator('#detail-layer.active [data-testid="detail-add-cart-btn"]').click()
            v23_page.wait_for_timeout(180)
            close_detail(v23_page)
            v23_page.locator('[data-testid="nav-cart"]').click()
            v23_page.wait_for_timeout(260)
            v23_page.locator('[data-testid="cart-platform-tab"][data-pid-test="coupbang"]').click()
            v23_page.wait_for_timeout(220)
            cart_after = v23_page.evaluate("""() => {
                const item = document.querySelector('[data-testid="cart-item"]');
                const num = (sel) => { const el = document.querySelector(sel); return el ? Number(el.innerText.replace(/[^0-9]/g, '')) : null; };
                return {lineFinal: item ? Number(item.dataset.lineFinal) : null, lineDiscount: item ? Number(item.dataset.lineDiscount) : null,
                        option: (item.querySelector('[data-testid="cart-item-option"]') || {}).innerText || '',
                        baseTotal: num('[data-testid="cart-base-total"]'), shipping: num('[data-testid="cart-shipping"]'), finalTotal: num('[data-testid="cart-final-total"]')};
            }""")
            check(cart_after['lineFinal'] == m_after['block']['couponPrice'] and cart_after['baseTotal'] == 109000 and cart_after['shipping'] == m_after['block']['ship']
                  and cart_after['finalTotal'] == m_after['block']['final'] and cart_after['option'] == '색상: 블랙',
                  f"v23: 쿠폰 최대 조합·색상 블랙 장바구니 라인 == 몰 판매 페이지(쿠폰 적용가 {m_after['block']['couponPrice']:,} · 최종 {m_after['block']['final']:,} · {cart_after['option']}): {cart_after}")
            v23_page.locator('[data-testid="cart-checkout-btn"]').click()
            v23_page.wait_for_selector('#pay-layer.active [data-testid="cart-pay-sheet"]', timeout=5000)
            v23_page.wait_for_timeout(140)
            cart_pay_amt = v23_page.inner_text('[data-testid="cart-pay-amount"]')
            check(cart_pay_amt == f"{m_after['block']['final']:,}원", f"v23: 장바구니 결제창 금액 == 몰 판매 페이지 최종 금액 {cart_pay_amt}")
            v23_page.locator('#pay-layer.active .pay-header [data-action="close-cart-pay"]').click()
            v23_page.wait_for_timeout(160)
            v23_page.locator('[data-testid="cart-remove-btn"]').first.click()
            v23_page.wait_for_timeout(160)
            v23_page.locator('[data-testid="nav-shop"]').click()
            v23_page.wait_for_timeout(240)
            check(max_combo_ok, f"v23: 모든 쿠폰(기본+중복+카드+몰 전용) 최대 조합 적용가 == 최대할인가 84,000원 · 최종 {m_after['block']['final']:,}원")

            # ------------------------------------------------------------
            print('\n[16f] v23: 실시간 배송 추적 — 1x 속도 0.05배(20배 느림) · 단계별 정차(대기) 시간 랜덤 배정·저장·표시')
            del_info = v23_page.evaluate("""() => {
                const D = window.DELIVERY;
                return {scale: D.SPEED_SCALE, scaleV28: D.SPEED_SCALE_V28, move: D.MOVE_BASE_MS, legacy: D.LEGACY_BASE_MS, speeds: D.SPEEDS, ranges: D.DWELL_RANGES, groups: D.DWELL_GROUPS_BY_TYPE};
            }""")
            check(del_info['scale'] == 0.05 and del_info['scaleV28'] == 0.025 and del_info['move'] == 1200000 and del_info['legacy'] == 30000
                  and del_info['move'] == round(del_info['legacy'] / del_info['scale']) * 2 and del_info['move'] == round(del_info['legacy'] / del_info['scaleV28'])
                  and del_info['ranges']['sender']['min'] == 600 and del_info['ranges']['sender']['max'] == 18000
                  and del_info['ranges']['hub']['min'] == 7200 and del_info['ranges']['hub']['max'] == 43200
                  and del_info['ranges']['regional']['min'] == 3600 and del_info['ranges']['regional']['max'] == 14400,
                  f"v23/v28: 1x 이동 속도 = 기존 30초 × 0.05배(v23) × 0.5배(v28 추가 감속) = 전 구간 이동 1,200초(MOVE_BASE_MS {del_info['move']:,}) · 정차 범위 최초 10분~5시간 / 물류허브 2~12시간 / 지역거점 1~4시간 유지")
            speed_probe = v23_page.evaluate("""() => {
                const D = window.DELIVERY;
                const DEST = {roadAddress: '서울 양천구 신정로 123', detailAddress: '101동 1203호', sido: '서울특별시', sigungu: '양천구', lat: 37.527, lng: 126.856};
                const mk = () => { const o = {id: 'SS-20261223-0099', productId: 'p9', category: '식품', platform: 'nava', name: 'x'}; return {o, d: D.createDelivery(o, DEST, D.MOVE_BASE_MS)}; };
                const out = {};
                for (const sp of [1, 5, 20]) {
                    const {o, d} = mk();
                    d.speed = sp; d.dwellLeft = 0; d.at = 1000;
                    D.advanceDeliveryState(o, d, 1600, DEST, D.MOVE_BASE_MS);
                    out['p' + sp] = d.progress;
                }
                const {o, d} = mk();
                const t0 = d.dwells[0];
                const t = d.at;
                const halfMs = Math.round(t0 * 500);
                D.advanceDeliveryState(o, d, t + halfMs, DEST, D.MOVE_BASE_MS);
                out.mid = {progress: d.progress, left: d.dwellLeft};
                D.advanceDeliveryState(o, d, t + halfMs + halfMs + 600, DEST, D.MOVE_BASE_MS);
                out.after = {progress: d.progress, left: d.dwellLeft, idx: d.dwellIdx};
                out.arrivals = d.arrivals;
                return out;
            }""")
            p1s, p5s, p20s = speed_probe['p1'], speed_probe['p5'], speed_probe['p20']
            check(abs(p1s - 0.0005) < 1e-7 and abs(p5s - 0.0025) < 1e-7 and abs(p20s - 0.01) < 1e-7 and abs(p20s / p1s - 20) < 1e-6 and abs(p1s - (0.6 / 30) / 40) < 1e-7,
                  f"v23/v28: 0.6초 주행 진행률 1x={p1s:.6f} · 5x={p5s:.6f} · 20x={p20s:.6f} — v23(0.05배)에서 다시 0.5배 감속한 0.025배(40배 느림·5x·20x 비례 유지)")
            check(speed_probe['mid']['progress'] == 0 and speed_probe['mid']['left'] > 0
                  and speed_probe['after']['progress'] > 0 and speed_probe['after']['left'] == 0 and speed_probe['after']['idx'] == 0,
                  f"v23: 최초 거점 정차 중(절반 경과) 진행률 0·남은 {round(speed_probe['mid']['left'])}초 → 정차 종료 후 {speed_probe['after']['progress']:.6f} 이동 시작")

            assign_info = v23_page.evaluate("""() => {
                const D = window.DELIVERY;
                const rows = [];
                for (let i = 0; i < 60; i++) {
                    const plat = ['nava', 'coupbang', 'alibana', 'dept'][i % 4];
                    const o = {id: `SS-20261223-${String(i).padStart(4, '0')}`, productId: 'p9', category: '식품', platform: plat, name: 'test'};
                    rows.push({platform: plat, dwells: D.assignDwells(o)});
                }
                const bad = [];
                for (const r of rows) {
                    const groups = D.dwellGroupsForOrder({platform: r.platform});
                    if (r.dwells.length !== groups.length) bad.push([r.platform, 'len']);
                    r.dwells.forEach((v, k) => { const rg = D.DWELL_RANGES[groups[k]]; if (!Number.isInteger(v) || v < rg.min || v > rg.max) bad.push([r.platform, k, v]); });
                }
                const o1 = {id: 'SS-20261223-0007', productId: 'p9', platform: 'nava'};
                const a = JSON.stringify(D.assignDwells(o1));
                const b = JSON.stringify(D.assignDwells(o1));
                const uniq = new Set(rows.map(r => r.dwells.join(','))).size;
                return {bad, deterministic: a === b, uniq, first: rows.slice(0, 4)};
            }""")
            check(not assign_info['bad'] and assign_info['deterministic'] and assign_info['uniq'] >= 55,
                  f"v23: 주문 60건 정차 시간 랜덤 배정 — 범위 위반 0 · 주문 ID 기준 고정(다시 계산해도 동일) · 서로 다른 조합 {assign_info['uniq']}/60: {assign_info['first'][:2]}")

            v23_page.locator('[data-testid="nav-shop"]').click()
            v23_page.wait_for_timeout(240)
            open_platform(v23_page, 'all')
            v23_page.wait_for_timeout(200)
            v23_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
            v23_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"][data-view="compare"]', timeout=5000)
            v23_page.wait_for_timeout(220)
            v23_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="coupbang"]').click()
            v23_page.wait_for_timeout(200)
            v23_page.click('#detail-layer.active [data-testid="checkout-btn"]')
            v23_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
            v23_page.wait_for_timeout(200)
            v23_page.click('[data-testid="pay-confirm-btn"]')
            v23_page.wait_for_selector('[data-testid="pay-success"]', timeout=5000)
            v23_page.wait_for_timeout(220)
            v23_page.click('[data-testid="pay-track-btn"]')
            v23_page.wait_for_timeout(250)
            if v23_page.locator('#interstitial-layer.active').count() > 0:
                v23_page.click('[data-testid="interstitial-close"]')
            v23_page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            v23_page.wait_for_timeout(650)
            dw = v23_page.evaluate("""() => {
                const m = document.querySelector('[data-testid="delivery-marker"]');
                const pill = document.querySelector('[data-testid="track-dwell-pill"]');
                const tl0 = document.querySelector('[data-testid="track-timeline-item"][data-node-index="0"]');
                const saved = JSON.parse(localStorage.getItem('imaginary-shopping-v1'));
                const o = saved.orders[0];
                return {dwelling: m.dataset.dwelling, idx: m.dataset.dwellIdx, lat: m.dataset.lat, lon: m.dataset.lon, progress: m.dataset.progress,
                    pillHidden: pill.hidden, pillText: pill.textContent, rem: Number(pill.dataset.remainingSec),
                    label: document.getElementById('track-leg-label').textContent, log: document.getElementById('track-log').textContent,
                    tl0state: tl0.dataset.state, tl0badge: tl0.querySelector('.tn-badge').textContent, tl0dwell: tl0.querySelector('[data-testid="timeline-dwell"]').textContent,
                    dwells: o.delivery.dwells, dwellIdx: o.delivery.dwellIdx, speed: o.delivery.speed};
            }""")
            check(dw['dwelling'] == 'true' and dw['pillHidden'] is False and '정차 대기 중' in dw['pillText'] and '출발까지' in dw['pillText'] and '남음' in dw['pillText']
                  and '정차 대기 중' in dw['label'] and '출발' in dw['label'] and dw['tl0state'] == 'dwelling' and dw['tl0badge'] == '정차 중' and '출발까지' in dw['tl0dwell']
                  and dw['idx'] == '0' and dw['progress'] == '0.000' and dw['speed'] == 1,
                  f"v23: 최초 거점 정차 상태 — 상태 배지·타임라인 '정차 대기 중 · 출발까지 OO 남음': pill={dw['pillText']!r} · tl0={dw['tl0state']}/{dw['tl0badge']}/{dw['tl0dwell']!r}")
            check(len(dw['dwells']) == 4 and 600 <= dw['dwells'][0] <= 18000 and 7200 <= dw['dwells'][1] <= 43200 and 7200 <= dw['dwells'][2] <= 43200 and 3600 <= dw['dwells'][3] <= 14400
                  and dw['dwellIdx'] == 0 and 0 < dw['rem'] <= dw['dwells'][0],
                  f"v23: 주문에 저장된 정차 시간(국내 4단계: 최초·허브·허브·지역거점) {dw['dwells']} · 표시 남은 시간 {dw['rem']}초")
            wait_toasts_clear(v23_page)
            v23_page.wait_for_timeout(200)
            shot82 = os.path.join(SHOTS, '82-v23-delivery-dwell.png')
            v23_page.screenshot(path=shot82)
            shots_to_verify.append(shot82)
            v23_page.wait_for_timeout(1300)
            dw2 = v23_page.evaluate("""() => {
                const m = document.querySelector('[data-testid="delivery-marker"]');
                const pill = document.querySelector('[data-testid="track-dwell-pill"]');
                return {dwelling: m.dataset.dwelling, lat: m.dataset.lat, lon: m.dataset.lon, progress: m.dataset.progress, rem: Number(pill.dataset.remainingSec), text: pill.textContent};
            }""")
            check(dw2['lat'] == dw['lat'] and dw2['lon'] == dw['lon'] and dw2['progress'] == '0.000' and dw2['dwelling'] == 'true' and 0.4 <= (dw['rem'] - dw2['rem']) <= 3.0,
                  f"v23: 정차 중 차량 마커 위치 고정({dw['lat']},{dw['lon']}) · 남은 시간 {dw['rem']}→{dw2['rem']}초로 줄어듦(1x)")
            dwells_before = dw['dwells']
            v23_page.click('.track-header [data-action="close-track"]')
            layer_closed(v23_page, 'track-layer')
            v23_page.wait_for_timeout(200)
            v23_page.reload(wait_until='load')
            v23_page.wait_for_timeout(520)
            after_reload = read_saved(v23_page)['orders'][0]['delivery']
            open_my_orders(v23_page)
            v23_page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
            v23_page.wait_for_timeout(240)
            v23_page.locator('[data-testid="track-btn"]').first.click()
            v23_page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            v23_page.wait_for_timeout(400)
            reopen = v23_page.evaluate("""() => {
                const pill = document.querySelector('[data-testid="track-dwell-pill"]');
                const m = document.querySelector('[data-testid="delivery-marker"]');
                return {hidden: pill.hidden, rem: Number(pill.dataset.remainingSec), text: pill.textContent, dwelling: m.dataset.dwelling, idx: m.dataset.dwellIdx};
            }""")
            check(after_reload['dwells'] == dwells_before and reopen['hidden'] is False and reopen['dwelling'] == 'true' and reopen['idx'] == '0' and 0 < reopen['rem'] <= dwells_before[0],
                  f"v23: 새로고침 후에도 정차 시간 {dwells_before} 유지 · 추적 재진입 시 같은 거점 정차 대기({reopen['rem']}초 남음)")

            v23_page.click('.track-header [data-action="close-track"]')
            layer_closed(v23_page, 'track-layer')
            v23_page.wait_for_timeout(200)
            v23_page.evaluate("""() => {
                const key = 'imaginary-shopping-v1';
                const saved = JSON.parse(localStorage.getItem(key));
                const d = saved.orders[0].delivery;
                d.dwellLeft = 1.5; d.dwellIdx = 0; d.progress = 0; d.done = false; d.at = Date.now();
                localStorage.setItem(key, JSON.stringify(saved));
            }""")
            v23_page.reload(wait_until='load')
            v23_page.wait_for_timeout(500)
            open_my_orders(v23_page)
            v23_page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
            v23_page.wait_for_timeout(240)
            v23_page.locator('[data-testid="track-btn"]').first.click()
            v23_page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            v23_page.wait_for_function("() => { const m = document.querySelector('[data-testid=\"delivery-marker\"]'); return m && m.dataset.dwelling === 'false' && Number(m.dataset.progress) > 0; }", timeout=15000)
            v23_page.wait_for_timeout(260)
            moving = v23_page.evaluate("""() => {
                const m = document.querySelector('[data-testid="delivery-marker"]');
                const pill = document.querySelector('[data-testid="track-dwell-pill"]');
                const saved = JSON.parse(localStorage.getItem('imaginary-shopping-v1')).orders[0].delivery;
                return {dwelling: m.dataset.dwelling, progress: Number(m.dataset.progress), pillHidden: pill.hidden, label: document.getElementById('track-leg-label').textContent,
                        dwells: saved.dwells, dwellLeft: saved.dwellLeft, dwellIdx: saved.dwellIdx};
            }""")
            check(moving['dwelling'] == 'false' and moving['progress'] > 0 and moving['pillHidden'] is True and '이동 중' in moving['label'] and moving['dwells'] == dwells_before,
                  f"v23: 정차 시간 0 → 자동으로 다음 구간 이동 시작(정지 배지 숨김 · 진행률 {moving['progress']:.3f} · {moving['label']!r})")
            v23_page.click('.track-header [data-action="close-track"]')
            layer_closed(v23_page, 'track-layer')
            check(not v23_errors, f'v23 전용 페이지 콘솔/페이지 에러 0건: {v23_errors[:3]}')
            v23_ctx.close()


            # ------------------------------------------------------------
            print('\n[16e] v24: 설정 탭 · 다크 테마 · 앱 정보/약관 · 4개국어 자동 감지/전환')
            v24_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
            add_fixture_address(v24_ctx)
            v24_errors = []
            v24_page = v24_ctx.new_page()
            v24_page.on('pageerror', lambda e: v24_errors.append(f'pageerror: {e}'))
            v24_page.on('console', lambda m: v24_errors.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            v24_page.goto(base_url, wait_until='load')
            v24_page.wait_for_selector('[data-testid="product-grid"]', timeout=8000)
            v24_page.wait_for_timeout(120)
            check(v24_page.evaluate("document.documentElement.lang") == 'ko', 'v24: ko-KR 기기에서 자동 감지 → html lang="ko"')
            check(v24_page.evaluate("localStorage.getItem('imaginary-shopping-lang')") is None, 'v24: 수동 언어 기록 없음(자동 감지 상태) — localStorage 기록은 수동 선택 시에만 저장')
            wait_toasts_clear(v24_page)

            check(v24_page.locator('[data-testid="nav-my"]').count() == 1 and v24_page.locator('[data-testid="nav-settings"]').count() == 0, 'v39: 설정은 하단 탭이 아니라 마이쇼핑 탭 안(아래 섹션)')
            open_my_settings(v24_page)
            v24_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000)
            v24_page.wait_for_timeout(320)
            my_order_v24 = v24_page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid=\"my-screen\"] [data-my-section]')).map((e) => e.getAttribute('data-my-section'))""")
            check(my_order_v24 == ['account', 'orders', 'settings'], f'v39: 마이쇼핑 DOM 순서 계정정보 → 주문내역 → 설정: {my_order_v24}')
            my_tops_v24 = v24_page.evaluate("""() => { const m = document.getElementById('main'); const o = {}; for (const e of document.querySelectorAll('[data-testid=\"my-screen\"] [data-my-section]')) o[e.getAttribute('data-my-section')] = Math.round(e.getBoundingClientRect().top + m.scrollTop); return o; }""")
            check(my_tops_v24['account'] < my_tops_v24['orders'] < my_tops_v24['settings'],
                  f'v39: 마이쇼핑 수직 배치 — 계정정보({my_tops_v24["account"]}px) → 주문내역({my_tops_v24["orders"]}px) → 설정({my_tops_v24["settings"]}px)')
            check(not v24_page.locator('[data-testid="settings-legal-panel"]').is_visible() and not v24_page.locator('[data-testid="settings-app-info"]').is_visible()
                  and v24_page.locator('[data-testid="settings-legal-entry"]').is_visible(),
                  'v39: 설정 안 정보 및 약관은 진입 행 뒤로 중첩(기본 접힘) — 앱 정보·약관 본문이 설정 기본 화면·마이쇼핑 최상위에 바로 노출되지 않음')
            open_my_legal(v24_page)
            v39_nested = v24_page.evaluate("""() => { const screen = document.querySelector('[data-testid="settings-screen"]'); const card = document.querySelector('[data-testid="settings-legal-card"]'); const panel = document.querySelector('[data-testid="settings-legal-panel"]'); const info = document.querySelector('[data-testid="settings-app-info"]'); const terms = document.querySelector('[data-testid="settings-terms-body"]'); const privacy = document.querySelector('[data-testid="settings-privacy-body"]'); return { inSettings: !!(card && card.closest('[data-testid="settings-screen"]') === screen && panel && panel.closest('[data-testid="settings-legal-card"]') === card), infoInPanel: !!(info && panel && panel.contains(info)), termsInPanel: !!(terms && panel && panel.contains(terms)), privacyInPanel: !!(privacy && panel && panel.contains(privacy)), notInAccount: !!(card && !card.closest('[data-testid="my-section-account"]')), notInOrders: !!(card && !card.closest('[data-testid="my-section-orders"]')) }; }""")
            check(v39_nested['inSettings'] and v39_nested['infoInPanel'] and v39_nested['termsInPanel'] and v39_nested['privacyInPanel'] and v39_nested['notInAccount'] and v39_nested['notInOrders'],
                  f'v39: 앱 정보·이용약관·개인정보처리방침·라이선스는 설정 안 정보 및 약관 패널에 중첩(계정·주문 섹션에 없음) — {v39_nested}')
            check(v24_page.inner_text('[data-testid="settings-title"]') == '⚙️ 설정' and v24_page.locator('[data-testid="settings-theme-card"]').count() == 1 and v24_page.locator('[data-testid="settings-language-card"]').count() == 1 and v24_page.locator('[data-testid="settings-legal-card"]').count() == 1,
                  'v24: 설정 탭 — 테마·언어·앱 정보/약관 섹션 표시')
            check(all(v24_page.locator(f'[data-testid="theme-option-{m}"]').count() == 1 for m in ('light', 'dark', 'system')), 'v24: 테마 옵션 3종(라이트/다크/기기 설정 자동)')
            check(v24_page.get_attribute('[data-testid="theme-option-light"]', 'aria-pressed') == 'true' and v24_page.evaluate("document.documentElement.dataset.theme") == 'light',
                  'v24: 기본 테마 라이트(html data-theme="light")')
            check(all(v24_page.locator(f'[data-testid="lang-option-{c}"]').count() == 1 for c in ('auto', 'ko', 'en', 'ja', 'es')), 'v24: 언어 옵션 5종(기기 언어 자동 + 한국어/English/日本語/Español)')
            check(v24_page.get_attribute('[data-testid="lang-option-auto"]', 'aria-pressed') == 'true' and '한국어' in v24_page.inner_text('[data-testid="settings-current-lang"]'),
                  f"v24: 기본은 기기 언어 자동(현재 한국어): {v24_page.inner_text('[data-testid=\"settings-current-lang\"]')!r}")

            info = v24_page.inner_text('[data-testid="settings-app-info"]')
            notice = v24_page.inner_text('[data-testid="settings-about-notice"]')
            check(v24_page.locator('[data-testid="settings-panel-info"]').is_visible() and '상상 쇼핑' in info and 'Sangsang Shopping' in info and 'v39' in info and 'is-cache-v39' in info
                  and '100% 가상' in info and '가상 플랫폼' in info and 'localStorage' in info,
                  f'v24/v31: 앱 정보 — 앱 이름(상상 쇼핑/Sangsang Shopping)·버전 v39·캐시 is-cache-v39·가상 플랫폼·저장 위치: {info.replace(chr(10), " | ")[:120]}')
            check('실제 금전 결제' in notice and '가상' in notice and '배송' in notice and '상상페이' in notice, 'v24: 앱 정보 — 실제 금전 결제·배송 없음 가상 시뮬레이션 안내(가상 플랫폼·결제·배송)')
            v24_page.click('[data-testid="settings-toggle-terms"]'); v24_page.wait_for_timeout(260)
            terms = v24_page.inner_text('[data-testid="settings-terms-body"]')
            check(v24_page.locator('[data-testid="settings-panel-terms"]').is_visible() and '이용약관' in terms and '가상' in terms and '금전 결제' in terms and len(terms) > 300,
                  f'v24: 이용약관 아코디언 열림 — 제목·가상 서비스 조항 표시({len(terms)}자)')
            check(v24_page.get_attribute('[data-testid="settings-toggle-terms"]', 'aria-expanded') == 'true' and v24_page.get_attribute('[data-testid="settings-accordion-terms"]', 'data-open') == 'true', 'v24: 이용약관 아코디언 aria-expanded·data-open=true')
            v24_page.click('[data-testid="settings-toggle-privacy"]'); v24_page.wait_for_timeout(260)
            privacy = v24_page.inner_text('[data-testid="settings-privacy-body"]')
            check(v24_page.locator('[data-testid="settings-panel-privacy"]').is_visible() and '개인정보처리방침' in privacy and 'localStorage' in privacy and '외부 서버' in privacy and '제3자' in privacy and '전송' in privacy,
                  'v24: 개인정보처리방침 — localStorage 저장 항목·외부 서버 전송 없음·제3자 제공 없음 명시')
            v24_page.click('[data-testid="settings-toggle-licenses"]'); v24_page.wait_for_timeout(260)
            lic = v24_page.inner_text('[data-testid="settings-licenses-body"]')
            check(v24_page.locator('[data-testid="settings-panel-licenses"]').is_visible() and 'Pretendard' in lic and 'Leaflet' in lic and 'OpenStreetMap' in lic and 'Issues' in lic and 'SpearThrower/Sangsang-Shopping' in lic,
                  'v24: 오픈소스·라이선스·문의 — Pretendard/Leaflet/OSM/저장소 Issues 안내')
            for sec in ('terms', 'privacy', 'licenses'):
                v24_page.click(f'[data-testid="settings-toggle-{sec}"]'); v24_page.wait_for_timeout(120)
            check(not v24_page.locator('[data-testid="settings-panel-terms"]').is_visible() and v24_page.get_attribute('[data-testid="settings-toggle-terms"]', 'aria-expanded') == 'false',
                  'v24: 아코디언 토글 닫힘 동작')
            wait_toasts_clear(v24_page); v24_page.wait_for_timeout(180)
            shot83 = os.path.join(SHOTS, '83-v24-settings-light.png')
            v24_page.evaluate("document.querySelector('[data-testid=\"my-section-settings\"]').scrollIntoView({block:'start'})")
            v24_page.wait_for_timeout(160)
            v24_page.screenshot(path=shot83); shots_to_verify.append(shot83)

            # 다크 테마 전환 · 저장 · 새로고침 유지 · 기기 설정 자동
            v24_page.click('[data-testid="theme-option-dark"]'); v24_page.wait_for_timeout(300)
            th1 = v24_page.evaluate("({theme: document.documentElement.dataset.theme, mode: document.documentElement.dataset.themeMode, saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')).theme, bg: getComputedStyle(document.querySelector('.phone')).backgroundColor, press: document.querySelector('[data-testid=\"theme-option-dark\"]').getAttribute('aria-pressed')})")
            check(th1['theme'] == 'dark' and th1['mode'] == 'dark' and th1['saved'] == 'dark' and th1['press'] == 'true' and th1['bg'] == 'rgb(11, 14, 20)',
                  f"v24: 다크 테마 전환 — html data-theme=dark · localStorage 저장 · 버튼 활성 · .phone 배경 {th1['bg']}: {th1}")

            contrast_js = """(sels) => {
                function parse(c){const m=c.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};}
                function lum(c){const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b);}
                function ratio(a,b){const l1=lum(a),l2=lum(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);}
                function effBg(el){let n=el;while(n&&n.nodeType===1){const bi=getComputedStyle(n).backgroundImage;if(bi&&bi!=='none'){const cols=bi.match(/rgba?\\([^)]+\\)/g);if(cols&&cols.length){const c=parse(cols[0]);if(c&&c.a>.5)return c;}}const c=parse(getComputedStyle(n).backgroundColor);if(c&&c.a>.5)return c;n=n.parentElement;}return {r:13,g:17,b:23,a:1};}
                const out=[];
                for(const sel of sels){const el=document.querySelector(sel); if(!el) continue; const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden') continue; const fg=parse(cs.color), bg=effBg(el); const r=ratio(fg,bg); const fs=parseFloat(cs.fontSize); const large=fs>=18||(fs>=14&&parseInt(cs.fontWeight)>=700); const need=large?3:4.5; out.push({sel, ratio:Math.round(r*100)/100, need, ok:r>=need});}
                return out;
            }"""
            c_set = v24_page.evaluate(contrast_js, ['.brand-title', '[data-testid="settings-title"]', '.settings-card h3', '.sa-toggle .sa-title', '.sa-body .settings-info-list dd', '.settings-info-list dt', '.settings-notice', '.segmented .seg-btn.active', '.segmented .seg-btn:not(.active)', '.nav-item.active', '.nav-item:not(.active)'])
            bad = [c for c in c_set if not c['ok']]
            check(len(c_set) >= 10 and not bad, f'v24: 다크 테마 설정 화면 주요 텍스트 대비 기준 충족({len(c_set)}개 요소, 4.5/3.0): 실패 {bad}')

            # 다크 메인 포털 · 상세 대비 확인
            v24_page.click('[data-testid="nav-shop"]'); v24_page.wait_for_timeout(380)
            c_main = v24_page.evaluate(contrast_js, ['.card-title', '.card-price-row .price', '.card-price-row .rate', '.feed-footer-note', '.platform-chip:not(.active)', '.platform-chip.active', '.cat-chip:not(.active)', '.sort-toggle', '.ba-title-btn', '.ba-sponsored', '.brand-title'])
            bad_m = [c for c in c_main if not c['ok']]
            check(len(c_main) >= 10 and not bad_m, f'v24: 다크 테마 메인 포털 주요 텍스트 대비 충족({len(c_main)}개 요소): 실패 {bad_m}')
            v24_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
            v24_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            v24_page.wait_for_timeout(420)
            c_det = v24_page.evaluate(contrast_js, ['.detail-header-title', '.detail-title', '.detail-tagline', '[data-testid="detail-sale-price"]', '[data-testid="detail-max-price"]', '[data-testid="detail-max-label"]', '.detail-coupon-btn', '.dbt-label', '.dbt-link', '.dbt-value b', '.final-price', '.slim-cart-btn', '.detail-ship-line'])
            bad_d = [c for c in c_det if not c['ok']]
            check(len(c_det) >= 10 and not bad_d, f'v24: 다크 테마 상품 상세 주요 텍스트 대비 충족({len(c_det)}개 요소): 실패 {bad_d}')
            v24_page.locator('.detail-header [data-action="close-detail"]').first.click(); v24_page.wait_for_timeout(420)

            v24_page.reload(wait_until='load'); v24_page.wait_for_timeout(520)
            check(v24_page.evaluate("document.documentElement.dataset.theme") == 'dark' and v24_page.evaluate("document.documentElement.dataset.themeMode") == 'dark',
                  'v24: 새로고침 후에도 다크 테마 유지(html data-theme=dark)')
            open_my_settings(v24_page); v24_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v24_page.wait_for_timeout(260)
            check(v24_page.get_attribute('[data-testid="theme-option-dark"]', 'aria-pressed') == 'true', 'v24: 새로고침 후 설정 탭의 다크 버튼 활성 유지')
            v24_page.click('[data-testid="theme-option-system"]'); v24_page.wait_for_timeout(240)
            check(v24_page.evaluate("document.documentElement.dataset.themeMode") == 'system' and v24_page.evaluate("document.documentElement.dataset.theme") == 'light', 'v24: 기기 설정 자동 선택 — 시스템 라이트면 data-theme=light')
            v24_page.emulate_media(color_scheme='dark'); v24_page.wait_for_timeout(300)
            check(v24_page.evaluate("document.documentElement.dataset.theme") == 'dark' and v24_page.evaluate("document.documentElement.dataset.themeMode") == 'system', 'v24: 기기 설정 자동 — prefers-color-scheme: dark 자동 반영(data-theme=dark)')
            v24_page.emulate_media(color_scheme='light'); v24_page.wait_for_timeout(260)
            check(v24_page.evaluate("document.documentElement.dataset.theme") == 'light', 'v24: prefers-color-scheme: light → data-theme=light 자동 복귀')
            v24_page.click('[data-testid="theme-option-dark"]'); v24_page.wait_for_timeout(260)

            # 언어 전환: ko → en (다크 설정 화면 스크린샷)
            v24_page.evaluate("window.__v24Marker = 'same-document'")
            v24_page.click('[data-testid="lang-option-en"]'); v24_page.wait_for_timeout(420)
            check(v24_page.evaluate("window.__v24Marker") == 'same-document' and v24_page.evaluate("document.documentElement.lang") == 'en', 'v24: English 선택 즉시 전환(새로고침 없음) · html lang="en"')
            check(v24_page.inner_text('[data-testid="settings-title"]') == '⚙️ Settings' and 'Theme' in v24_page.inner_text('[data-testid="settings-theme-card"]') and 'Language' in v24_page.inner_text('[data-testid="settings-language-card"]')
                  and 'Info & Terms' in v24_page.inner_text('[data-testid="settings-legal-card"]') and 'App info' in v24_page.inner_text('[data-testid="settings-legal-card"]')
                  and v24_page.evaluate("localStorage.getItem('imaginary-shopping-lang')") == 'en',
                  f"v24: 설정 탭 전체가 English로 즉시 전환·수동 선택 저장: title={v24_page.inner_text('[data-testid=\"settings-title\"]')!r}")
            check(v24_page.evaluate("document.documentElement.dataset.theme") == 'dark' and v24_page.get_attribute('[data-testid="theme-option-dark"]', 'aria-pressed') == 'true', 'v24: 언어 전환 후에도 다크 테마 유지')
            wait_toasts_clear(v24_page); v24_page.wait_for_timeout(200)
            v24_page.evaluate("document.getElementById('main').scrollTop = 0"); v24_page.wait_for_timeout(180)
            shot84 = os.path.join(SHOTS, '84-v24-settings-dark-en.png')
            v24_page.evaluate("document.querySelector('[data-testid=\"my-section-settings\"]').scrollIntoView({block:'start'})"); v24_page.wait_for_timeout(160)
            v24_page.screenshot(path=shot84); shots_to_verify.append(shot84)

            # English UI 범위: 포털·상세·장바구니·결제창
            v24_page.click('[data-testid="nav-shop"]'); v24_page.wait_for_timeout(380)
            en_chips = v24_page.locator('[data-testid="cat-chip"]').all_inner_texts()
            en_plat = v24_page.locator('[data-testid="platform-chip-all"]').inner_text().strip()
            en_meta = v24_page.evaluate("""() => ({brand: document.querySelector('.brand-title').innerText.trim(), sub: document.querySelector('.brand-sub').innerText.trim(),
                sort: document.querySelector('[data-testid="sort-toggle-label"]').innerText.trim(), footer: document.querySelector('.feed-footer-note').innerText,
                price: document.querySelector('[data-testid="product-card"] .price').innerText.trim(), wallet: document.querySelector('[data-testid="wallet-chip"]').getAttribute('aria-label').trim(),
                nav: Array.from(document.querySelectorAll('.nav-item .nav-label')).map(e => e.innerText.trim())})""")
            check(en_meta['brand'] == 'Sangsang Shopping' and en_meta['sub'] == 'Virtual Multi-Platform' and 'All' in en_plat and en_chips == ['All', 'Tech', 'Fashion', 'Food', 'Living', 'Appliances'],
                  f"v24 EN: 헤더·플랫폼 칩·카테고리 칩 전환: brand={en_meta['brand']!r} platform={en_plat!r} cats={en_chips}")
            check(en_meta['sort'] == 'Sales High to low' and 'native ads' in en_meta['footer'] and 'virtual data' in en_meta['footer'] and en_meta['price'].endswith('KRW~') and '원' not in en_meta['price'],
                  f"v24 EN: 정렬 드롭다운·피드 안내·통화 단위(KRW) 전환: sort={en_meta['sort']!r} price={en_meta['price']!r}")
            check(en_meta['wallet'].startswith('Sangsang Pay balance ') and 'KRW' in en_meta['wallet'] and en_meta['nav'] == ['Shop', '🛒 Cart', 'My Shopping'], f"v24/v39 EN: 헤더 지갑 버튼 aria-label·하단 3탭 라벨 전환: {en_meta['wallet']!r} / {en_meta['nav']}")
            v24_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
            v24_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000); v24_page.wait_for_timeout(420)
            en_det = v24_page.evaluate("""() => ({title: document.querySelector('#detail-layer .detail-header-title').innerText.trim(),
                couponBtn: document.querySelector('[data-testid="detail-coupon-btn"]').innerText.replace(/\\s+/g,' ').trim(),
                labels: Array.from(document.querySelectorAll('[data-testid="detail-benefit-table"] .dbt-label')).map(e => e.innerText.trim()),
                related: (document.querySelector('[data-testid="detail-related"] h2') || {}).innerText || '',
                compareHead: Array.from(document.querySelectorAll('.compare-head span')).map(e => e.innerText.trim()),
                addCart: document.querySelector('[data-testid="detail-add-cart-btn"]').innerText.trim(), checkout: document.querySelector('[data-testid="checkout-btn"]').innerText.trim(),
                maxLabel: document.querySelector('[data-testid="detail-max-label"]').innerText.trim()})""")
            check(en_det['title'] == 'Price comparison · Coupon combo' and 'Get coupons' in en_det['couponBtn'] and en_det['labels'] == ['Points', 'Benefits', 'Shipping']
                  and en_det['related'] == 'Pick more from this selection' and en_det['compareHead'] == ['Store', 'Price', 'Shipping', 'Final total']
                  and 'Cart' in en_det['addCart'] and en_det['checkout'] == 'Pay now' and 'Max discount price' in en_det['maxLabel'],
                  f"v24 EN: 가격비교/상세 UI 라벨(쿠폰 받기·적립/혜택/배송·다른 구성 상품·가격비교 표 헤더·장바구니/결제하기) 전환: {en_det}")
            v24_page.click('#detail-layer.active [data-testid="detail-add-cart-btn"]'); v24_page.wait_for_timeout(260)
            v24_page.locator('.detail-header [data-action="close-detail"]').first.click(); v24_page.wait_for_timeout(420)
            v24_page.click('[data-testid="nav-cart"]'); v24_page.wait_for_timeout(420)
            en_cart = v24_page.evaluate("""() => ({title: document.querySelector('.cart-head h2').innerText.trim(), finalLabel: document.querySelector('[data-testid="cart-summary"] .cs-row.total span').innerText.trim(),
                checkout: document.querySelector('[data-testid="cart-checkout-btn"]').innerText.replace(/\\s+/g,' ').trim(), remove: document.querySelector('[data-testid="cart-remove-btn"]').innerText.trim()})""")
            check(en_cart['title'] == '🛒 Cart' and en_cart['finalLabel'] == 'Final total' and 'Check out' in en_cart['checkout'] and en_cart['remove'] == 'Remove',
                  f'v24 EN: 장바구니 UI 라벨 전환(최종 결제금액·합산 결제·삭제): {en_cart}')
            v24_page.click('[data-testid="cart-checkout-btn"]'); v24_page.wait_for_selector('#pay-layer.active [data-testid="cart-pay-sheet"]', timeout=4000); v24_page.wait_for_timeout(360)
            en_pay = v24_page.evaluate("""() => ({brand: document.querySelector('#pay-layer .pay-brand').innerText.trim(), confirm: document.querySelector('#pay-layer [data-testid="cart-pay-confirm-btn"]').innerText.trim()})""")
            check('Sangsang Pay' in en_pay['brand'] and 'Pay' in en_pay['confirm'], f'v24 EN: 결제창 라벨 전환: {en_pay}')
            v24_page.locator('#pay-layer .pay-header button[data-action="close-cart-pay"]').click(); v24_page.wait_for_timeout(320)
            v24_page.click('[data-testid="cart-remove-btn"]'); v24_page.wait_for_timeout(320)
            check('empty' in v24_page.inner_text('[data-testid="cart-empty"]').lower(), 'v24 EN: 장바구니 비움(빈 상태 문구도 English)')

            # 언어 전환: en → ja (다크 메인 화면 스크린샷)
            open_my_settings(v24_page); v24_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v24_page.wait_for_timeout(260)
            v24_page.click('[data-testid="lang-option-ja"]'); v24_page.wait_for_timeout(420)
            check(v24_page.evaluate("document.documentElement.lang") == 'ja' and v24_page.inner_text('[data-testid="settings-title"]') == '⚙️ 設定', 'v24: 日本語 선택 즉시 전환 · html lang="ja" · 설정 제목 設定')
            v24_page.click('[data-testid="nav-shop"]'); v24_page.wait_for_timeout(420)
            ja = v24_page.evaluate("""() => ({brand: document.querySelector('.brand-title').innerText.trim(), sub: document.querySelector('.brand-sub').innerText.trim(),
                all: document.querySelector('[data-testid="platform-chip-all"]').innerText.replace(/\\s+/g,' ').trim(), cats: Array.from(document.querySelectorAll('[data-testid="cat-chip"]')).map(e => e.innerText.trim()),
                sort: document.querySelector('[data-testid="sort-toggle-label"]').innerText.trim(), footer: document.querySelector('.feed-footer-note').innerText,
                price: document.querySelector('[data-testid="product-card"] .price').innerText.trim(), nav: Array.from(document.querySelectorAll('.nav-item .nav-label')).map(e => e.innerText.trim()),
                ad: document.querySelector('.ba-sponsored').innerText.trim()})""")
            check(ja['brand'] == 'サンサンショッピング' and ja['sub'] == '仮想マルチプラットフォーム' and 'すべて' in ja['all'] and ja['cats'] == ['すべて', 'テック', 'ファッション', '食品', 'リビング', '家電'],
                  f"v24 JA: 헤더·플랫폼/카테고리 칩 전환: {ja['brand']!r} / {ja['cats']}")
            check(ja['sort'] == '販売量 高い順' and '仮想データ' in ja['footer'] and 'ネイティブ広告' in ja['footer'] and ja['price'].endswith('ウォン~') and '원' not in ja['price']
                  and ja['nav'] == ['ショップ', '🛒 カート', 'マイショッピング'] and 'サンサンショッピング' in ja['ad'],
                  f"v24 JA: 정렬·피드 안내·통화 단위(ウォン)·하단 탭·하단 광고 문구 전환: sort={ja['sort']!r} price={ja['price']!r} ad={ja['ad']!r}")
            wait_toasts_clear(v24_page); v24_page.wait_for_timeout(200)
            v24_page.evaluate("document.getElementById('main').scrollTop = 0"); v24_page.wait_for_timeout(180)
            shot85 = os.path.join(SHOTS, '85-v24-main-dark-ja.png')
            v24_page.screenshot(path=shot85); shots_to_verify.append(shot85)
            v24_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
            v24_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000); v24_page.wait_for_timeout(320)
            ja_det = v24_page.evaluate("""() => ({title: document.querySelector('#detail-layer .detail-header-title').innerText.trim(), add: document.querySelector('[data-testid="detail-add-cart-btn"]').innerText.trim(),
                pay: document.querySelector('[data-testid="checkout-btn"]').innerText.trim(), get: document.querySelector('[data-testid="detail-coupon-btn"]').innerText.replace(/\\s+/g,' ').trim()})""")
            check(ja_det['title'] == '価格比較・クーポン組み合わせ' and 'カート' in ja_det['add'] and ja_det['pay'] == '支払う' and 'クーポンを受け取る' in ja_det['get'],
                  f'v24 JA: 상품 상세 버튼·제목 전환: {ja_det}')
            v24_page.locator('.detail-header [data-action="close-detail"]').first.click(); v24_page.wait_for_timeout(380)

            # 언어 전환: ja → es (약관 스크린샷)
            open_my_settings(v24_page); v24_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v24_page.wait_for_timeout(240)
            v24_page.click('[data-testid="lang-option-es"]'); v24_page.wait_for_timeout(420)
            check(v24_page.evaluate("document.documentElement.lang") == 'es' and v24_page.inner_text('[data-testid="settings-title"]') == '⚙️ Ajustes', 'v24: Español 선택 즉시 전환 · html lang="es" · 설정 제목 Ajustes')
            open_my_legal(v24_page)
            v24_page.click('[data-testid="settings-toggle-terms"]'); v24_page.wait_for_timeout(280)
            es_terms = v24_page.inner_text('[data-testid="settings-terms-body"]')
            check('Términos de servicio' in es_terms and 'simulación' in es_terms and 'pago' in es_terms and len(es_terms) > 300, f'v24 ES: 이용약관 본문이 Español로 전환({len(es_terms)}자)')
            wait_toasts_clear(v24_page); v24_page.wait_for_timeout(160)
            v24_page.evaluate("document.querySelector('[data-testid=\"settings-legal-card\"]').scrollIntoView({block:'start'})"); v24_page.wait_for_timeout(220)
            shot86 = os.path.join(SHOTS, '86-v24-terms-es.png')
            v24_page.screenshot(path=shot86); shots_to_verify.append(shot86)
            v24_page.click('[data-testid="nav-shop"]'); v24_page.wait_for_timeout(360)
            es = v24_page.evaluate("""() => ({cats: Array.from(document.querySelectorAll('[data-testid="cat-chip"]')).map(e => e.innerText.trim()),
                sort: document.querySelector('[data-testid="sort-toggle-label"]').innerText.trim(), footer: document.querySelector('.feed-footer-note').innerText,
                price: document.querySelector('[data-testid="product-card"] .price').innerText.trim(), nav: Array.from(document.querySelectorAll('.nav-item .nav-label')).map(e => e.innerText.trim())})""")
            check(es['cats'] == ['Todo', 'Tecnología', 'Moda', 'Comida', 'Hogar', 'Electrodomésticos'] and es['sort'] == 'Ventas Mayor a menor' and 'datos virtuales' in es['footer']
                  and es['price'].endswith('KRW~') and es['nav'] == ['Tienda', '🛒 Carrito', 'Mi compras'],
                  f"v24 ES: 카테고리 칩·정렬·피드 안내·통화 단위·하단 탭 전환: sort={es['sort']!r} nav={es['nav']}")

            # es → ko 수동 전환 · 기기 언어 자동 초기화
            open_my_settings(v24_page); v24_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v24_page.wait_for_timeout(240)
            v24_page.click('[data-testid="lang-option-ko"]'); v24_page.wait_for_timeout(420)
            check(v24_page.evaluate("document.documentElement.lang") == 'ko' and v24_page.inner_text('[data-testid="settings-title"]') == '⚙️ 설정' and v24_page.evaluate("localStorage.getItem('imaginary-shopping-lang')") == 'ko',
                  'v24: 한국어 수동 선택 즉시 전환 · localStorage 수동 선택 기록 ko')
            v24_page.click('[data-testid="lang-option-auto"]'); v24_page.wait_for_timeout(320)
            check(v24_page.evaluate("document.documentElement.lang") == 'ko' and v24_page.evaluate("localStorage.getItem('imaginary-shopping-lang')") == 'auto' and v24_page.get_attribute('[data-testid="lang-option-auto"]', 'aria-pressed') == 'true',
                  'v24: 기기 언어 자동(Auto) 초기화 — ko-KR 기기 → ko · localStorage=auto')

            # i18n 사전 스팟 체크(배송 추적 배지·정차 대기 등 4개국어)
            i18n_probe = v24_page.evaluate("""() => {
                const out = {};
                for (const code of ['ko','en','ja','es']) { IS_I18N.setPref(code); out[code] = {dwell: IS_I18N.t('track.dwell', {node:'Hub', remaining:'5m'}), pill: IS_I18N.t('track.dwellPill', {node:'Hub', remaining:'5m'}), pay: IS_I18N.t('detail.checkout'), terms: IS_I18N.legal('terms').slice(0, 40)}; }
                IS_I18N.setPref('auto');
                return out;
            }""")
            check('정차 대기 중' in i18n_probe['ko']['dwell'] and '출발까지' in i18n_probe['ko']['dwell'] and 'Waiting at' in i18n_probe['en']['dwell'] and 'departs in' in i18n_probe['en']['dwell']
                  and '停車待機中' in i18n_probe['ja']['dwell'] and 'Esperando en' in i18n_probe['es']['dwell'] and 'sale en' in i18n_probe['es']['dwell']
                  and 'Términos de servicio' in i18n_probe['es']['terms'] and i18n_probe['en']['pay'] == 'Pay now' and i18n_probe['ja']['pay'] == '支払う',
                  f"v24 i18n: 배송 추적 정차 배지·결제 버튼·약관 4개국어 사전 확인: {[(k, v['dwell']) for k, v in i18n_probe.items()]}")
            check(not v24_errors, f'v24 전용 메인 페이지 콘솔/페이지 에러 0건: {v24_errors[:3]}')
            v24_ctx.close()

            # 기기 언어 자동 감지 (navigator.language / navigator.languages mock)
            auto_cases = [('ja-JP', 'ja', '⚙️ 設定', 'ショップ', '建設現場の日雇い労働'), ('en-US', 'en', '⚙️ Settings', 'Shop', 'Construction day laborer'), ('es-ES', 'es', '⚙️ Ajustes', 'Tienda', 'Jornalero de construcción'), ('fr-FR', 'ko', '⚙️ 설정', '쇼핑', '건설 막노동')]
            auto_results = []
            for (loc_tag, exp_lang, exp_title, exp_nav, exp_job) in auto_cases:
                a_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
                add_fixture_address(a_ctx)
                a_ctx.add_init_script("Object.defineProperty(navigator,'language',{get:()=>'%s'}); Object.defineProperty(navigator,'languages',{get:()=>['%s']});" % (loc_tag, loc_tag))
                a_err = []
                a_page = a_ctx.new_page()
                a_page.on('pageerror', lambda e: a_err.append(f'pageerror: {e}'))
                a_page.on('console', lambda m: a_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
                a_page.goto(base_url, wait_until='load')
                a_page.wait_for_selector('[data-testid="product-grid"]', timeout=8000)
                a_page.wait_for_timeout(220)
                got = a_page.evaluate("({lang: document.documentElement.lang, htmlLang: document.documentElement.getAttribute('lang'), stored: localStorage.getItem('imaginary-shopping-lang'), nav: document.querySelector('[data-testid=\"nav-shop\"] .nav-label').innerText.trim(), title: document.title})")
                open_my_account(a_page); a_page.wait_for_selector('[data-testid="career-name"]', timeout=5000); a_page.wait_for_timeout(200)
                jtitle = a_page.inner_text('[data-testid="career-name"]')
                open_my_settings(a_page); a_page.wait_for_timeout(320)
                st = a_page.evaluate("({title: document.querySelector('[data-testid=\"settings-title\"]').innerText.trim(), autoOn: document.querySelector('[data-testid=\"lang-option-auto\"]').getAttribute('aria-pressed'), optCount: document.querySelectorAll('.lang-seg .seg-btn').length})")
                auto_results.append({'loc': loc_tag, 'exp': exp_lang, 'lang': got['lang'], 'nav': got['nav'], 'stTitle': st['title'], 'stored': got['stored'], 'autoOn': st['autoOn'], 'err': a_err})
                check(got['lang'] == exp_lang and got['htmlLang'] == exp_lang and got['stored'] is None and got['nav'] == exp_nav and st['title'] == exp_title and st['autoOn'] == 'true' and st['optCount'] == 5 and jtitle == exp_job and not a_err,
                      f"v24/v30 기기 언어 자동 감지: navigator.language='{loc_tag}' → {got['lang']} (기대 {exp_lang}) · html lang='{got['htmlLang']}' · 커리어 Lv.1 직업명 {jtitle!r} · 하단 탭 {got['nav']!r} · 설정 {st['title']!r} · auto 활성={st['autoOn']} · 저장 없음={got['stored'] is None} · 에러 {a_err[:1]}")
                a_ctx.close()
            check(len(auto_results) == 4 and [r['lang'] for r in auto_results] == ['ja', 'en', 'es', 'ko'], f"v24 기기 언어 자동 감지 결과 요약: {[(r['loc'], r['lang']) for r in auto_results]}")

            # ------------------------------------------------------------
            print('\n[16g] v25: 고정 가상 배송지 제거 · 첫 실행 배송지 등록 · 실제 주소 검색/좌표 · 주변 물류센터 실도로 경로')
            v25_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
            mock_daum(v25_ctx)
            seed_balance(v25_ctx)
            v25_errors = []
            v25_page = v25_ctx.new_page()

            def _v25_console(m):
                if m.type not in ('error', 'warning'):
                    return
                v25_errors.append(f'console.{m.type}: {m.text}')

            v25_page.on('console', _v25_console)
            v25_page.on('pageerror', lambda e: v25_errors.append(f'pageerror: {e}'))
            v25_page.goto(base_url, wait_until='load')
            v25_page.wait_for_selector('#addr-layer.active [data-testid="address-modal"]', timeout=8000)
            v25_page.wait_for_timeout(240)
            check(read_saved(v25_page) is None or read_saved(v25_page).get('shippingAddress') is None,
                  'v25: 첫 실행 — 저장된 배송지(shippingAddress) 없음(고정 가상 배송지 없음)')
            check(v25_page.locator('#job-layer, [data-testid="job-modal"]').count() == 0
                  and v25_page.locator('#addr-layer.active [data-testid="address-modal"]').count() == 1
                  and v25_page.get_attribute('[data-testid="address-modal"]', 'data-mode') == 'onboarding',
                  'v25/v30: 자유 직업 선택 없이 첫 실행 배송지 등록 모달 자동 표시(onboarding)')
            v25_title = v25_page.inner_text('[data-testid="address-title"]')
            v25_privacy = v25_page.inner_text('[data-testid="address-privacy"]')
            check(v25_title == '배송지 등록' and 'localStorage' in v25_privacy and '외부 서버 계정' in v25_privacy
                  and 'Nominatim' in v25_privacy and 'Daum' in v25_privacy,
                  f'v25/v29: 배송지 등록 모달 제목·프라이버시 고지(localStorage만 저장·주소 찾기 Daum 우편번호·좌표 확인 Nominatim): {v25_title!r}')
            v25_meta = v25_page.evaluate("""async () => {
                const dv = await (await fetch('delivery.js')).text();
                const ap = (await Promise.all((await (await fetch('src/modules.json')).json()).loadOrder.map((f) => fetch(f).then((r) => r.text())))).join(String.fromCharCode(10));
                const D = window.DELIVERY;
                return {hasDests: Object.prototype.hasOwnProperty.call(D, 'DESTINATIONS'), hubCount: D.REGIONAL_HUBS.length,
                        mainHubs: D.MAIN_HUBS.map(h => h.name), oldHome: dv.includes('서울 양천구 우리 집') || ap.includes('우리 집'),
                        oldDefault: dv.includes("destination: 'yangcheon'") || ap.includes("destination: 'yangcheon'")};
            }""")
            check(v25_meta['hasDests'] is False and v25_meta['hubCount'] >= 25 and v25_meta['mainHubs']
                  and v25_meta['oldHome'] is False and v25_meta['oldDefault'] is False,
                  f"v25: 고정 가상 배송지 제거 — DELIVERY.DESTINATIONS 없음 · '우리 집'/'yangcheon' 하드코딩 없음 · 전국 물류 허브 {v25_meta['hubCount']}곳 · 광역 메인 허브 {v25_meta['mainHubs']}")
            wait_toasts_clear(v25_page); v25_page.wait_for_timeout(160)
            shot87 = os.path.join(SHOTS, '87-v25-address-onboarding.png')
            v25_page.screenshot(path=shot87); shots_to_verify.append(shot87)

            # 건너뛰기 후에도 주문·결제 진입 전에는 반드시 배송지 등록을 안내
            v25_page.click('[data-testid="address-skip-btn"]'); layer_closed(v25_page, 'addr-layer'); v25_page.wait_for_timeout(240)
            check(v25_page.locator('#addr-layer.active').count() == 0 and (read_saved(v25_page) or {}).get('shippingAddress') is None,
                  'v25: 배송지 등록 모달 건너뛰기(나중에) — 저장 없이 닫힘')
            v25_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
            v25_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000); v25_page.wait_for_timeout(240)
            v25_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="nava"]').click(); v25_page.wait_for_timeout(200)
            v25_page.click('#detail-layer.active [data-testid="checkout-btn"]'); v25_page.wait_for_timeout(420)
            check(v25_page.locator('#addr-layer.active [data-testid="address-modal"]').count() == 1
                  and v25_page.get_attribute('[data-testid="address-modal"]', 'data-mode') == 'required'
                  and v25_page.locator('#pay-layer.active').count() == 0
                  and '배송지를 먼저 등록' in v25_page.inner_text('[data-testid="address-required-note"]'),
                  'v25: 배송지 없이 결제 진입 → 결제창 대신 배송지 등록 필수 모달(required) · 결제창 열림 차단')

            # v29: 모달 기본 화면은 읽기 전용 주소 칸 + [주소 찾기] 버튼 하나 — 검색 입력창·빠른 칩·상시 Daum iframe/스크립트 0
            v25_unified = v25_page.evaluate("""() => ({
                iframes: document.querySelectorAll('#addr-layer iframe').length,
                daumScript: !!document.querySelector('script[src*="postcode"], script[src*="daum"]'),
                daumGlobal: typeof window.daum !== 'undefined',
                oldInput: !!document.querySelector('[data-testid="address-search-input"]'),
                oldSubmit: !!document.querySelector('[data-testid="address-search-submit"]'),
                quick: document.querySelectorAll('[data-testid="address-quick-chip"]').length,
                findBtn: !!document.querySelector('[data-testid="address-find-btn"]'),
                findText: (document.querySelector('[data-testid="address-find-btn"]') || {innerText: ''}).innerText.trim(),
                emptyMsg: !!document.querySelector('[data-testid="address-empty"]'),
                saveDisabled: document.querySelector('[data-testid="address-save-btn"]').disabled
            })""")
            check(v25_unified['iframes'] == 0 and not v25_unified['daumScript'] and not v25_unified['daumGlobal']
                  and not v25_unified['oldInput'] and not v25_unified['oldSubmit'] and v25_unified['quick'] == 0
                  and v25_unified['findBtn'] and '주소 찾기' in v25_unified['findText'] and v25_unified['emptyMsg'] and v25_unified['saveDisabled'],
                  f"v25/v29: 배송지 모달 단순화 — 검색 입력창·빠른 칩·상시 Daum iframe/스크립트 0 · [주소 찾기] 버튼 하나·미등록 안내·저장 비활성: {v25_unified}")

            # v29: [주소 찾기] → Daum 우편번호 팝업 시트(mock) → oncomplete → 좌표 확인 → 상세주소 → 저장 (부산 해운대구)
            v25_page.click('[data-testid="address-find-btn"]')
            complete_daum(v25_page, {'zonecode': '48058', 'roadAddress': '부산광역시 해운대구 해운대로 620', 'jibunAddress': '부산광역시 해운대구 우동 1408-1', 'sido': '부산광역시', 'sigungu': '해운대구'})
            v25_page.wait_for_timeout(300)
            check(v25_page.locator('#daum-layer.active').count() == 0 and v25_page.locator('#addr-layer.active [data-testid="address-modal"]').count() == 1,
                  'v29: Daum 우편번호 oncomplete → 시트 자동 닫힘 · 배송지 모달 폼 반영')
            v25_page.wait_for_function("() => { const e = document.querySelector('[data-testid=\"address-geocode-status\"]'); return e && e.dataset.status === 'ok'; }", timeout=15000)
            v25_page.wait_for_timeout(260)
            v25_sel_road = v25_page.input_value('[data-testid="address-selected-road"]')
            v25_geo_status = v25_page.get_attribute('[data-testid="address-geocode-status"]', 'data-status')
            v25_geo_text = v25_page.inner_text('[data-testid="address-geocode-status"]')
            v25_zone = v25_page.input_value('[data-testid="address-selected-zone"]') if v25_page.locator('[data-testid="address-selected-zone"]').count() else ''
            check('부산광역시 해운대구 해운대로 620' == v25_sel_road and v25_geo_status == 'ok' and '35.16298, 129.15844' in v25_geo_text and '48058' in v25_zone,
                  f'v25/v29: Daum 주소 선택 → 도로명·우편번호·Nominatim 좌표 확인: {v25_sel_road} / {v25_zone} / {v25_geo_text}')
            v25_page.fill('[data-testid="address-detail-input"]', '101동 1203호'); v25_page.wait_for_timeout(260)
            check(v25_page.locator('#addr-preview-map.leaflet-container').count() == 1
                  and v25_page.locator('#addr-preview-map .leaflet-marker-icon').count() == 1
                  and v25_page.get_attribute('[data-testid="address-save-btn"]', 'disabled') is None,
                  'v25: 상세주소 입력 + 미니맵 좌표 핀 미리보기 + 저장 버튼 활성')
            v25_page.evaluate("document.querySelector('.addr-body').scrollTop = 9999")
            wait_toasts_clear(v25_page); v25_page.wait_for_timeout(260)
            shot88 = os.path.join(SHOTS, '88-v25-address-detail-filled.png')
            v25_page.screenshot(path=shot88); shots_to_verify.append(shot88)
            v25_page.click('[data-testid="address-save-btn"]'); v25_page.wait_for_timeout(620)
            v25_busan = read_saved(v25_page)['shippingAddress']
            check(v25_page.locator('#addr-layer.active').count() == 0 and v25_page.locator('#pay-layer.active [data-testid="pay-sheet"]').count() == 1,
                  'v25: 배송지 저장 → 자동으로 상품 결제창 재개')
            check(set(['zonecode', 'roadAddress', 'jibunAddress', 'detailAddress', 'sido', 'sigungu', 'lat', 'lng', 'updatedAt']).issubset(set(v25_busan.keys()))
                  and v25_busan['zonecode'] == '48058' and v25_busan['roadAddress'] == '부산광역시 해운대구 해운대로 620'
                  and v25_busan['detailAddress'] == '101동 1203호' and v25_busan['sido'] == '부산광역시' and v25_busan['sigungu'] == '해운대구'
                  and abs(v25_busan['lat'] - 35.16298) < 0.001 and abs(v25_busan['lng'] - 129.15844) < 0.001 and v25_busan['updatedAt'] > 0,
                  f'v25: localStorage shippingAddress 스키마 저장: {{zonecode:{v25_busan["zonecode"]}, road:{v25_busan["roadAddress"]}, detail:{v25_busan["detailAddress"]}, sido:{v25_busan["sido"]}, sigungu:{v25_busan["sigungu"]}, lat:{v25_busan["lat"]}, lng:{v25_busan["lng"]}}}')
            v25_pay_addr = v25_page.inner_text('[data-testid="pay-address"]').replace('\n', ' | ')
            check('부산광역시 해운대구 해운대로 620' in v25_pay_addr and '101동 1203호' in v25_pay_addr and '48058' in v25_pay_addr,
                  f'v25: 결제창에 입력 배송지(도로명+상세주소+우편번호) 표시: {v25_pay_addr[:110]}')

            # 새로고침 후 배송지 유지 · 첫 실행 모달 다시 안 뜸 · 설정 탭 배송지 관리에서 확인
            v25_page.reload(wait_until='load'); v25_page.wait_for_timeout(620)
            check(v25_page.locator('#addr-layer.active').count() == 0 and read_saved(v25_page)['shippingAddress']['roadAddress'] == '부산광역시 해운대구 해운대로 620',
                  'v25: 새로고침 후 배송지 유지 · 온보딩 모달 재표시 없음')
            open_my_settings(v25_page); v25_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v25_page.wait_for_timeout(320)
            v25_set_card = v25_page.inner_text('[data-testid="settings-address-card"]').replace('\n', ' | ')
            check('배송지 관리' in v25_set_card and '부산광역시 해운대구 해운대로 620' in v25_set_card and '101동 1203호' in v25_set_card
                  and v25_page.locator('[data-testid="settings-address-edit-btn"]').count() == 1,
                  f'v25: 설정 탭 배송지 관리 카드에 등록 주소 표시: {v25_set_card[:120]}')

            # 부산 주소로 주문 → 배송 지도: 정확한 도착지 좌표 · 최근접 지역거점(부산 동부) · 실도로 경로
            v25_page.locator('[data-testid="nav-shop"]').click(); v25_page.wait_for_timeout(360)
            v25_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
            v25_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000); v25_page.wait_for_timeout(240)
            v25_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="nava"]').click(); v25_page.wait_for_timeout(200)
            v25_page.click('#detail-layer.active [data-testid="checkout-btn"]')
            v25_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000); v25_page.wait_for_timeout(260)
            v25_page.click('[data-testid="pay-confirm-btn"]'); v25_page.wait_for_selector('[data-testid="pay-success"]', timeout=5000); v25_page.wait_for_timeout(320)
            v25_page.click('[data-testid="pay-track-btn"]'); v25_page.wait_for_timeout(420)
            if v25_page.locator('#interstitial-layer.active').count() > 0:
                v25_page.click('[data-testid="interstitial-close"]'); v25_page.wait_for_timeout(220)
            v25_page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            v25_page.wait_for_timeout(720)
            busan_label = '부산광역시 해운대구 해운대로 620 101동 1203호'
            busan_nodes = v25_page.locator('[data-testid="track-timeline-item"] .tn-body strong').all_inner_texts()
            busan_hub = v25_page.inner_text('[data-testid="track-hub-name"]') if v25_page.locator('[data-testid="track-hub-name"]').count() else ''
            busan_badge_addr = v25_page.get_attribute('[data-testid="track-route-badge"]', 'data-dest-address')
            busan_badge_lat = v25_page.get_attribute('[data-testid="track-route-badge"]', 'data-dest-lat')
            busan_badge_lng = v25_page.get_attribute('[data-testid="track-route-badge"]', 'data-dest-lng')
            busan_home = v25_page.evaluate("""() => { const el = document.querySelector('[data-testid="track-node-marker"][data-role="home"]'); return el ? {lat: el.dataset.lat, lng: el.dataset.lng, title: el.title} : null; }""")
            busan_strip = v25_page.inner_text('[data-testid="track-address-strip"]').replace('\n', ' | ')
            busan_nearest = v25_page.evaluate("""(addr) => {
                const D = window.DELIVERY; let best = null, km = 1e9;
                D.REGIONAL_HUBS.forEach(h => { const d = D.haversineKm([addr.lat, addr.lng], [h.lat, h.lng]); if (d < km) { km = d; best = h; } });
                return {name: best.name, km: Math.round(km * 10) / 10};
            }""", {'lat': v25_busan['lat'], 'lng': v25_busan['lng']})
            check(len(busan_nodes) == 5 and busan_nodes[-1] == busan_label and busan_nodes[2] in ('곤지암 허브 터미널', '대전 허브 터미널', '옥천 허브 터미널'),
                  f'v25 부산: 타임라인 5단계 — 출고지→물류창고→광역 메인 허브→지역거점→입력 주소(도로명+상세주소): {busan_nodes}')
            check(busan_hub == busan_nearest['name'] and busan_hub == busan_nodes[3] and '부산 동부 물류센터' == busan_hub,
                  f"v25 부산: Haversine 최단거리 주변 물류센터 자동 선택 — {busan_hub} ({busan_nearest['km']}km) == 타임라인 4번째")
            check(busan_badge_addr == busan_label and busan_badge_lat == f"{v25_busan['lat']:.5f}" and busan_badge_lng == f"{v25_busan['lng']:.5f}"
                  and busan_home and busan_home['lat'] == f"{v25_busan['lat']:.5f}" and busan_home['lng'] == f"{v25_busan['lng']:.5f}" and busan_home['title'] == busan_label,
                  f"v25 부산: 지도 도착지 마커/상태 배지 좌표 == 등록 주소 좌표 ({busan_home['lat'] if busan_home else None}, {busan_home['lng'] if busan_home else None}) · 배지 주소 {busan_badge_addr}")
            check(busan_label in busan_strip and busan_hub in busan_strip and '광역 메인 허브' in busan_strip,
                  f'v25 부산: 지도 하단 주소·물류센터 스트립: {busan_strip[:120]}')
            v25_page.hover('.track-nmark.role-home'); v25_page.wait_for_timeout(320)
            tip_txt = ' '.join(v25_page.locator('.leaflet-tooltip').first.inner_text().split()) if v25_page.locator('.leaflet-tooltip').count() else ''
            check('부산광역시 해운대구 해운대로 620' in tip_txt and '101동 1203호' in tip_txt and f"{v25_busan['lat']:.5f}" in tip_txt,
                  f'v25 부산: 도착지 핀 툴팁에 입력 주소·좌표 표시: {tip_txt[:100]}')
            v25_page.click('.track-nmark.role-home'); v25_page.wait_for_timeout(260)
            check(v25_page.locator('[data-testid="track-home-popup"]').count() == 1 and '부산광역시 해운대구 해운대로 620' in v25_page.inner_text('[data-testid="track-home-popup"]'),
                  'v25 부산: 도착지 핀 클릭 팝업에 입력 주소 표시')
            v25_source_txt = v25_page.inner_text('[data-testid="track-source"]')
            check('OSRM 실도로 라우팅' in v25_source_txt
                  and v25_page.locator('#track-map .leaflet-overlay-pane path').count() >= 2,
                  f'v25 부산: OSRM 실도로 경로 렌더링 — {v25_source_txt[:80]}')
            if v25_page.locator('.leaflet-popup-close-button').count() > 0:
                v25_page.locator('.leaflet-popup-close-button').first.click(); v25_page.wait_for_timeout(220)
            wait_toasts_clear(v25_page); v25_page.wait_for_timeout(180)
            shot89 = os.path.join(SHOTS, '89-v25-delivery-busan-route.png')
            v25_page.screenshot(path=shot89); shots_to_verify.append(shot89)
            v25_page.click('.track-header [data-action="close-track"]'); layer_closed(v25_page, 'track-layer'); v25_page.wait_for_timeout(260)

            # 설정 탭 다크 테마 + 배송지 카드 (스크린샷 90)
            open_my_settings(v25_page); v25_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v25_page.wait_for_timeout(260)
            v25_page.click('[data-testid="theme-option-dark"]'); v25_page.wait_for_timeout(320)
            wait_toasts_clear(v25_page); v25_page.evaluate("document.getElementById('main').scrollTop = 0"); v25_page.wait_for_timeout(200)
            v25_addr_card_bg = v25_page.evaluate("getComputedStyle(document.querySelector('[data-testid=\"settings-address-card\"]')).backgroundColor")
            check(v25_page.evaluate("document.documentElement.dataset.theme") == 'dark'
                  and 'rgb(21, 26, 36)' == v25_addr_card_bg,
                  'v25: 설정 탭 다크 테마에서 배송지 관리 카드(var(--card) #151a24) 표시')
            shot90 = os.path.join(SHOTS, '90-v25-settings-address-dark.png')
            v25_page.screenshot(path=shot90); shots_to_verify.append(shot90)

            # 배송지 변경: 강원 강릉시 → 같은 주문의 배송 경로가 강릉 최근접 거점으로 재계산
            v25_page.click('[data-testid="settings-address-edit-btn"]')
            v25_page.wait_for_selector('#addr-layer.active [data-testid="address-modal"]', timeout=4000); v25_page.wait_for_timeout(240)
            check(v25_page.get_attribute('[data-testid="address-modal"]', 'data-mode') == 'edit' and v25_page.inner_text('[data-testid="address-title"]') == '배송지 관리'
                  and '부산광역시 해운대구 해운대로 620' == v25_page.input_value('[data-testid="address-selected-road"]'),
                  'v25: 설정 탭 배송지 변경 모달(edit) — 현재 저장 주소 프리필')
            v25_page.click('[data-testid="address-find-btn"]')
            complete_daum(v25_page, {'zonecode': '25538', 'roadAddress': '강원특별자치도 강릉시 경강로 2050', 'jibunAddress': '강원특별자치도 강릉시 교동 1-1', 'sido': '강원특별자치도', 'sigungu': '강릉시'})
            v25_page.wait_for_function("() => { const e = document.querySelector('[data-testid=\"address-geocode-status\"]'); return e && e.dataset.status === 'ok'; }", timeout=15000)
            v25_page.wait_for_timeout(260)
            gang_cand = v25_page.input_value('[data-testid="address-selected-road"]')
            gang_sel = v25_page.input_value('[data-testid="address-selected-road"]')
            v25_page.fill('[data-testid="address-detail-input"]', '2층'); v25_page.wait_for_timeout(120)
            v25_page.click('[data-testid="address-save-btn"]'); v25_page.wait_for_timeout(560)
            v25_gang = read_saved(v25_page)['shippingAddress']
            check(gang_sel == '강원특별자치도 강릉시 경강로 2050' and v25_gang['roadAddress'] == gang_sel and v25_gang['sigungu'] == '강릉시'
                  and v25_gang['sido'] == '강원특별자치도' and v25_gang['detailAddress'] == '2층' and v25_gang['zonecode'] == '25538'
                  and abs(v25_gang['lat'] - 37.75188) < 0.001 and abs(v25_gang['lng'] - 128.89254) < 0.001,
                  f"v25: 강릉 주소(경강로 2050) 검색·시군구 정규화·상세주소 저장: {gang_cand[:70]} → sigungu={v25_gang['sigungu']}, sido={v25_gang['sido']}, lat={v25_gang['lat']}, lng={v25_gang['lng']}")
            open_my_orders(v25_page); v25_page.wait_for_selector('[data-testid="order-card"]', timeout=5000); v25_page.wait_for_timeout(300)
            ord_addr = v25_page.inner_text('[data-testid="dest-setting"]').replace('\n', ' | ')
            check('강원특별자치도 강릉시 경강로 2050' in ord_addr and '2층' in ord_addr and v25_page.locator('[data-testid="orders-address-edit-btn"]').count() == 1,
                  f'v25: 주문내역 배송지 카드도 변경된 주소로 갱신: {ord_addr[:90]}')
            v25_page.locator('[data-testid="track-btn"]').first.click()
            v25_page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            v25_page.wait_for_timeout(680)
            gangue_label = '강원특별자치도 강릉시 경강로 2050 2층'
            gang_nodes = v25_page.locator('[data-testid="track-timeline-item"] .tn-body strong').all_inner_texts()
            gang_hub = v25_page.inner_text('[data-testid="track-hub-name"]') if v25_page.locator('[data-testid="track-hub-name"]').count() else ''
            gang_home = v25_page.evaluate("""() => { const el = document.querySelector('[data-testid="track-node-marker"][data-role="home"]'); return el ? {lat: el.dataset.lat, lng: el.dataset.lng, title: el.title} : null; }""")
            gang_nearest = v25_page.evaluate("""(addr) => {
                const D = window.DELIVERY; let best = null, km = 1e9;
                D.REGIONAL_HUBS.forEach(h => { const d = D.haversineKm([addr.lat, addr.lng], [h.lat, h.lng]); if (d < km) { km = d; best = h; } });
                return {name: best.name, km: Math.round(km * 10) / 10};
            }""", {'lat': v25_gang['lat'], 'lng': v25_gang['lng']})
            check(gang_nodes[-1] == gangue_label and gang_hub == gang_nearest['name'] == '강원 강릉 물류센터' and gang_hub != busan_hub
                  and gang_home and gang_home['lat'] == f"{v25_gang['lat']:.5f}" and gang_home['lng'] == f"{v25_gang['lng']:.5f}",
                  f"v25 강릉: 배송지 변경 후 같은 주문 경로 재계산 — {gang_nodes} · 최근접 {gang_hub}({gang_nearest['km']}km) · 도착지 마커 {gang_home['lat'] if gang_home else None},{gang_home['lng'] if gang_home else None} · 부산 거점({busan_hub})과 다름")
            v25_page.click('.track-header [data-action="close-track"]'); layer_closed(v25_page, 'track-layer'); v25_page.wait_for_timeout(240)

            # 세 번째 지역(서울 송파구) API 검증 — 지역마다 최단거리 거점이 서로 다름
            v25_songpa = v25_page.evaluate("""() => {
                const D = window.DELIVERY;
                const a = {roadAddress: '서울특별시 송파구 올림픽로 300', detailAddress: '', sido: '서울특별시', sigungu: '송파구', lat: 37.5125537, lng: 127.1026790};
                const o = {id: 'SS-20261223-0500', productId: 'p9', category: '식품', platform: 'nava', name: 'x'};
                const spec = D.buildRouteSpec(o, a);
                return {nodes: spec.nodes.map(n => n.name), hub: spec.nearestHub && spec.nearestHub.name, main: spec.mainHub && spec.mainHub.name};
            }""")
            check(v25_songpa['hub'] == '서울 강남 물류센터' and v25_songpa['hub'] not in (busan_hub, gang_hub) and v25_songpa['nodes'][-1] == '서울특별시 송파구 올림픽로 300',
                  f"v25: 세 번째 지역 서울 송파구(롯데월드타워 37.51255,127.10268) → 최근접 지역거점 {v25_songpa['hub']} · 경로 {v25_songpa['nodes']}")
            # 거점 근접 시 중복 경유 생략 확인 (대전 도착지: 광역 메인 허브 == 최근접 → 지역거점 중복 생략)
            v25_merge = v25_page.evaluate("""() => {
                const D = window.DELIVERY;
                const a = {roadAddress: '대전광역시 유성구 대덕대로 100', detailAddress: '', sido: '대전광역시', sigungu: '유성구', lat: 36.3622, lng: 127.3560};
                const o = {id: 'SS-20261223-0501', productId: 'p9', category: '식품', platform: 'nava', name: 'x'};
                const spec = D.buildRouteSpec(o, a);
                return {nodes: spec.nodes.map(n => n.name), hub: spec.nearestHub && spec.nearestHub.name, main: spec.mainHub && spec.mainHub.name};
            }""")
            check(v25_merge['hub'] is None and v25_merge['main'] == '대전 허브 터미널' and len(v25_merge['nodes']) == 4,
                  f"v25: 도착지가 메인 허브와 가까우면(대전 유성구) 중복 경유 생략 — {v25_merge['nodes']}")

            # 다크 테마 + English / 日本語 주소 등록·수정 화면 호환
            open_my_settings(v25_page); v25_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v25_page.wait_for_timeout(240)
            v25_page.click('[data-testid="lang-option-en"]'); v25_page.wait_for_timeout(420)
            en_addr_card = v25_page.inner_text('[data-testid="settings-address-card"]').replace('\n', ' | ')
            check('Delivery address' in en_addr_card and 'Registered' in en_addr_card and '강원특별자치도 강릉시 경강로 2050' in en_addr_card
                  and 'Change' in en_addr_card,
                  f'v25 EN: 설정 배송지 관리 카드 English 전환: {en_addr_card[:110]}')
            v25_page.click('[data-testid="settings-address-edit-btn"]')
            v25_page.wait_for_selector('#addr-layer.active [data-testid="address-modal"]', timeout=4000); v25_page.wait_for_timeout(280)
            en_modal = v25_page.evaluate("""() => {
                const b = document.querySelector('.addr-body'); const m = document.querySelector('.addr-modal');
                return {title: document.querySelector('[data-testid="address-title"]').innerText.trim(),
                        privacy: document.querySelector('[data-testid="address-privacy"]').innerText,
                        bodyOverflow: b.scrollWidth - b.clientWidth, modalW: Math.round(m.getBoundingClientRect().width),
                        bg: getComputedStyle(m).backgroundColor,
                        btn: document.querySelector('[data-testid="address-find-btn"]').innerText.trim(),
                        empty: !!document.querySelector('[data-testid="address-empty"]'),
                        save: document.querySelector('[data-testid="address-save-btn"]').innerText.trim()};
            }""")
            check(en_modal['title'] == 'Manage delivery address' and 'localStorage' in en_modal['privacy'] and 'Nominatim' in en_modal['privacy'] and 'Daum' in en_modal['privacy']
                  and en_modal['bodyOverflow'] <= 1 and en_modal['modalW'] <= 390 and en_modal['bg'] == 'rgb(19, 25, 35)'
                  and 'Find address' in en_modal['btn'] and 'Save' in en_modal['save'],
                  f"v25/v29 EN+다크: 주소 수정 모달 English 전환·다크 배경 {en_modal['bg']}·가로 넘침 0({en_modal['bodyOverflow']}px)·버튼 {en_modal['btn']!r}/{en_modal['save']!r}")
            v25_page.click('[data-testid="address-close-btn"]'); layer_closed(v25_page, 'addr-layer'); v25_page.wait_for_timeout(220)
            v25_page.click('[data-testid="lang-option-ja"]'); v25_page.wait_for_timeout(420)
            ja_addr_card = v25_page.inner_text('[data-testid="settings-address-card"]').replace('\n', ' | ')
            v25_page.click('[data-testid="settings-address-edit-btn"]')
            v25_page.wait_for_selector('#addr-layer.active [data-testid="address-modal"]', timeout=4000); v25_page.wait_for_timeout(260)
            ja_modal = v25_page.evaluate("""() => {
                const b = document.querySelector('.addr-body');
                return {title: document.querySelector('[data-testid="address-title"]').innerText.trim(),
                        overflow: b.scrollWidth - b.clientWidth,
                        btn: document.querySelector('[data-testid="address-find-btn"]').innerText.trim()};
            }""")
            check('お届け先' in ja_addr_card and ja_modal['title'] == 'お届け先の管理' and ja_modal['overflow'] <= 1 and '住所を探す' in ja_modal['btn'],
                  f"v25/v29 JA: 주소 관리 카드·모달 日本語 전환·가로 넘침 0({ja_modal['overflow']}px): {ja_modal['title']!r} / {ja_modal['btn']!r}")
            v25_page.click('[data-testid="address-close-btn"]'); layer_closed(v25_page, 'addr-layer'); v25_page.wait_for_timeout(200)
            check(not v25_errors, f'v25 전용 페이지 콘솔/페이지 에러 0건: {v25_errors[:3]}')
            v25_ctx.close()

            # ------------------------------------------------------------
            print('\n[16h] v26: 상단 헤더 정렬 수정 · 잔액 로고 아이콘 버튼(금액 제거) · 장바구니 탭 잔액 · 하단 탭 순서')
            V26_NAMES = {'ko': '상상 쇼핑', 'en': 'Sangsang Shopping', 'ja': 'サンサンショッピング', 'es': 'Sangsang Shopping'}
            V26_SUBS = {'ko': '가상 멀티플랫폼', 'en': 'Virtual Multi-Platform', 'ja': '仮想マルチプラットフォーム', 'es': 'Multiplataforma virtual'}
            V26_NAV = {
                'ko': ['쇼핑', '🛒 장바구니', '마이쇼핑'],
                'en': ['Shop', '🛒 Cart', 'My Shopping'],
                'ja': ['ショップ', '🛒 カート', 'マイショッピング'],
                'es': ['Tienda', '🛒 Carrito', 'Mi compras'],
            }
            V26_ARIA = {
                'ko': '상상페이 잔액 3,117,200원',
                'en': 'Sangsang Pay balance 3,117,200 KRW',
                'ja': 'サンサンペイ残高 3,117,200ウォン',
                'es': 'Saldo de Sangsang Pay 3,117,200 KRW',
            }
            V26_SHOTS = {
                (390, 'en', 'dark'): '91-v26-header-en-dark.png',
                (390, 'ko', 'light'): '92-v26-header-ko-light.png',
                (390, 'ja', 'dark'): '93-v26-header-ja-dark.png',
                (390, 'es', 'dark'): '94-v26-header-es-dark.png',
            }
            v26_header_js = """() => {
                const h = document.getElementById('app-header');
                const hr = h.getBoundingClientRect();
                const brand = document.querySelector('.brand');
                const gen = document.querySelector('[data-testid="generate-btn"]');
                const chip = document.querySelector('[data-testid="wallet-chip"]');
                const ti = document.querySelector('.brand-title'), su = document.querySelector('.brand-sub');
                const svg = chip.querySelector('svg.pay-logo');
                const cs = (el) => getComputedStyle(el);
                const rect = (el) => { const r = el.getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height}; };
                const lines = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return rg.getClientRects().length; };
                const rb = rect(brand), rs = rect(chip), rsvg = svg ? rect(svg) : null;
                return {
                    headerSW: h.scrollWidth, headerCW: h.clientWidth, headerH: hr.height,
                    titleTA: cs(ti).textAlign, subTA: cs(su).textAlign, titleFS: cs(ti).fontSize, subFS: cs(su).fontSize,
                    titleWS: cs(ti).whiteSpace,
                    titleSW: ti.scrollWidth, titleCW: ti.clientWidth, subSW: su.scrollWidth, subCW: su.clientWidth,
                    titleLines: lines(ti), subLines: lines(su), titleText: ti.innerText.trim(), subText: su.innerText.trim(),
                    brandLeft: rb.l, titleLeft: rect(ti).l, subLeft: rect(su).l,
                    chipText: chip.innerText.trim(), chipSVG: chip.querySelectorAll('svg.pay-logo').length,
                    chipW: rs.w, chipH: rs.h, svgW: rsvg ? rsvg.w : 0, svgH: rsvg ? rsvg.h : 0,
                    chipSW: chip.scrollWidth, chipCW: chip.clientWidth, chipSH: chip.scrollHeight, chipCH: chip.clientHeight,
                    chipAria: chip.getAttribute('aria-label'), chipRadius: cs(chip).borderRadius,
                    chipInHeader: rs.l >= hr.left - 0.5 && rs.r <= hr.right + 0.5 && rs.t >= hr.top - 0.5 && rs.b <= hr.bottom + 0.5,
                    chipCenterDy: Math.abs((rs.t + rs.b) / 2 - (hr.top + hr.bottom) / 2),
                    brandCenterDy: Math.abs((rb.t + rb.b) / 2 - (hr.top + hr.bottom) / 2),
                    gapBrandGen: gen ? rect(gen).l - rb.r : 999,
                    gapGenChip: gen ? rs.l - rect(gen).r : rs.l - rb.r,
                    headerText: h.innerText.trim(),
                    nav: Array.from(document.querySelectorAll('.nav-item .nav-label')).map(e => e.innerText.trim()),
                    navIds: Array.from(document.querySelectorAll('.nav-item')).map(e => e.getAttribute('data-testid')),
                };
            }"""
            v26_matrix = [(vp, lang, theme) for vp in (360, 390) for lang in ('ko', 'en', 'ja', 'es') for theme in ('light', 'dark')]
            for (vp, lang, theme) in v26_matrix:
                v26_ctx = browser.new_context(viewport={'width': vp, 'height': 844}, device_scale_factor=2, locale='ko-KR')
                add_fixture_address(v26_ctx)
                v26_err = []
                v26_page = v26_ctx.new_page()
                v26_page.on('pageerror', lambda e, _err=v26_err: _err.append(f'pageerror: {e}'))
                v26_page.on('console', lambda m, _err=v26_err: _err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
                v26_page.goto(base_url, wait_until='load')
                wait_app_ready(v26_page)
                open_my_settings(v26_page); v26_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v26_page.wait_for_timeout(120)
                if lang != 'ko':
                    v26_page.click(f'[data-testid="lang-option-{lang}"]'); v26_page.wait_for_timeout(200)
                if theme == 'dark':
                    v26_page.click('[data-testid="theme-option-dark"]'); v26_page.wait_for_timeout(160)
                v26_page.click('[data-testid="nav-shop"]'); v26_page.wait_for_timeout(300)
                wait_toasts_clear(v26_page); v26_page.wait_for_timeout(60)
                hdr = v26_page.evaluate(v26_header_js)
                tag = f'{vp}px {lang} {theme}'
                check(hdr['headerSW'] <= hdr['headerCW'] and abs(hdr['headerH'] - 54) <= 1
                      and hdr['titleTA'] == 'left' and hdr['subTA'] == 'left' and hdr['titleWS'] == 'nowrap'
                      and hdr['titleLines'] == 1 and hdr['subLines'] == 1
                      and hdr['titleSW'] <= hdr['titleCW'] + 1 and hdr['subSW'] <= hdr['subCW'] + 1
                      and hdr['titleText'] == V26_NAMES[lang] and hdr['subText'] == V26_SUBS[lang]
                      and hdr['titleLeft'] >= hdr['brandLeft'] and abs(hdr['titleLeft'] - hdr['subLeft']) <= 0.5,
                      f"v26 헤더 {tag}: 타이틀·부제 왼쪽 정렬(text-align: left)·1줄·클리핑 0 — title {hdr['titleFS']} ({hdr['titleSW']}/{hdr['titleCW']}), sub {hdr['subFS']} ({hdr['subSW']}/{hdr['subCW']}), header {hdr['headerSW']}/{hdr['headerCW']}, 높이 {hdr['headerH']}px")
                check(hdr['chipText'] == '' and hdr['chipSVG'] == 1 and hdr['svgW'] >= 17 and hdr['svgH'] >= 17
                      and abs(hdr['chipW'] - hdr['chipH']) <= 1 and hdr['chipH'] >= 30 and hdr['chipRadius'] == '50%'
                      and hdr['chipAria'] == V26_ARIA[lang] and hdr['chipInHeader']
                      and hdr['chipSW'] <= hdr['chipCW'] and hdr['chipSH'] <= hdr['chipCH']
                      and hdr['chipCenterDy'] <= 1.2 and hdr['brandCenterDy'] <= 1.2,
                      f"v26 헤더 {tag}: 우측 잔액 버튼은 상상페이 로고 SVG 아이콘만(원형 {hdr['chipW']:.0f}×{hdr['chipH']:.0f} · svg {hdr['svgW']:.0f}px · 가시 텍스트 {hdr['chipText']!r}) · aria-label {hdr['chipAria']!r} · 헤더 안 · 수직 중앙")
                hdr_low = hdr['headerText'].lower()
                hdr_digits = re.findall(r'\d', hdr['headerText'])
                check(all(tok not in hdr_low for tok in ('balance', '잔액', '残高', 'saldo')) and not hdr_digits,
                      f"v26 헤더 {tag}: 상단 헤더 가시 텍스트에 BALANCE/잔액/残高/Saldo·금액 숫자 0 — {hdr['headerText'].replace(chr(10), ' | ')!r}")
                check(hdr['gapBrandGen'] >= -0.5 and hdr['gapGenChip'] >= -0.5 and hdr['gapGenChip'] >= 0,
                      f"v26 헤더 {tag}: 요소 겹침 0 — brand→✨ {hdr['gapBrandGen']:.1f}px · ✨→잔액 아이콘 {hdr['gapGenChip']:.1f}px")
                check(hdr['nav'] == V26_NAV[lang] and hdr['navIds'] == ['nav-shop', 'nav-cart', 'nav-my'],
                      f"v39 하단 3탭 순서 {tag}: {hdr['nav']} (쇼핑·장바구니·마이쇼핑)")
                shot_name = V26_SHOTS.get((vp, lang, theme))
                if shot_name:
                    wait_toasts_clear(v26_page); v26_page.wait_for_timeout(140)
                    shot_path = os.path.join(SHOTS, shot_name)
                    v26_page.screenshot(path=shot_path); shots_to_verify.append(shot_path)
                if (vp, lang, theme) == (390, 'ko', 'light'):
                    # 헤더 잔액 아이콘 버튼 클릭 → 마이쇼핑(계정정보 상세 펼침) 이동
                    v26_page.click('[data-testid="wallet-chip"]'); v26_page.wait_for_timeout(300)
                    check('active' in (v26_page.get_attribute('[data-testid="nav-my"]', 'class') or '')
                          and v26_page.locator('[data-testid="wallet-screen"]').count() == 1
                          and v26_page.inner_text('[data-testid="wallet-balance"]') == '3,117,200원'
                          and v26_page.evaluate("document.querySelectorAll('#app-header svg.pay-logo').length") == 1,
                          'v39: 헤더 잔액 아이콘 버튼 클릭 → 마이쇼핑 탭 이동 · 계정정보 상세(지갑) 펼침 · 잔액 표시(기존 클릭 동작 유지)')
                    check('3,117,200' not in v26_page.inner_text('#app-header'),
                          'v39: 마이쇼핑에서도 상단 헤더에는 금액 텍스트 없음')
                check(not v26_err, f'v26 헤더 {tag}: 콘솔/페이지 에러 0건: {v26_err[:2]}')
                v26_ctx.close()

            # 430px 넓은 모바일 폭에서도 English/日本語 헤더 정렬·1줄 확인
            for (lang430, theme430) in (('en', 'dark'), ('ja', 'light')):
                w430_ctx = browser.new_context(viewport={'width': 430, 'height': 844}, device_scale_factor=2, locale='ko-KR')
                add_fixture_address(w430_ctx)
                w430_page = w430_ctx.new_page()
                w430_page.goto(base_url, wait_until='load')
                wait_app_ready(w430_page)
                open_my_settings(w430_page); w430_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); w430_page.wait_for_timeout(120)
                w430_page.click(f'[data-testid="lang-option-{lang430}"]'); w430_page.wait_for_timeout(200)
                if theme430 == 'dark':
                    w430_page.click('[data-testid="theme-option-dark"]'); w430_page.wait_for_timeout(160)
                w430_page.click('[data-testid="nav-shop"]'); w430_page.wait_for_timeout(280)
                h430 = w430_page.evaluate(v26_header_js)
                check(h430['headerSW'] <= h430['headerCW'] and h430['titleLines'] == 1 and h430['subLines'] == 1
                      and h430['titleSW'] <= h430['titleCW'] + 1 and h430['subSW'] <= h430['subCW'] + 1
                      and h430['titleTA'] == 'left' and h430['chipText'] == '' and h430['chipAria'] == V26_ARIA[lang430],
                      f"v26 헤더 430px {lang430} {theme430}: 가로 넘침 0 · 타이틀 {h430['titleFS']} 1줄 · 아이콘 전용 버튼({h430['chipW']:.0f}px)")
                w430_ctx.close()

            # 장바구니 탭 본문 상상페이 잔액 카드 + 다른 탭 금액 비노출 + 결제 가능/부족 연동 · 스크린샷 95
            v26c_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
            add_fixture_address(v26c_ctx)
            v26c_err = []
            v26c_page = v26c_ctx.new_page()
            v26c_page.on('pageerror', lambda e: v26c_err.append(f'pageerror: {e}'))
            v26c_page.on('console', lambda m: v26c_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            v26c_page.goto(base_url, wait_until='load')
            wait_app_ready(v26c_page)
            wait_toasts_clear(v26c_page); v26c_page.wait_for_timeout(80)

            # 1) 상품 상세 → 장바구니 담기
            v26c_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
            v26c_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000); v26c_page.wait_for_timeout(240)
            v26c_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="nava"]').click(); v26c_page.wait_for_timeout(200)
            v26c_page.click('#detail-layer.active [data-testid="detail-add-cart-btn"]'); v26c_page.wait_for_timeout(240)
            v26c_page.locator('.detail-header [data-action="close-detail"]').first.click(); v26c_page.wait_for_timeout(240)
            wait_toasts_clear(v26c_page); v26c_page.wait_for_timeout(80)

            v26c_page.click('[data-testid="nav-cart"]'); v26c_page.wait_for_timeout(360)
            v26c_cart_js = """() => {
                const c = document.querySelector('[data-testid="cart-pay-balance"]');
                if (!c) return null;
                const r = c.getBoundingClientRect();
                const cs = getComputedStyle(c);
                const amt = c.querySelector('[data-testid="cart-pay-balance-amount"]');
                const label = c.querySelector('.cpb-label');
                const st = c.querySelector('[data-testid="cart-pay-balance-status"]');
                const rs = c.querySelector('svg.pay-logo').getBoundingClientRect();
                return {text: c.innerText.replace(/\\n/g, ' | ').trim(), w: r.width, sw: c.scrollWidth, cw: c.clientWidth, h: r.height,
                        enough: c.getAttribute('data-enough'), bg: cs.backgroundColor, bi: cs.backgroundImage,
                        amount: amt.innerText.trim(), amountColor: getComputedStyle(amt).color,
                        amountSW: amt.scrollWidth, amountCW: amt.clientWidth, labelSW: label.scrollWidth, labelCW: label.clientWidth,
                        status: st ? st.innerText.trim() : '', statusColor: st ? getComputedStyle(st).color : '',
                        svg: c.querySelectorAll('svg.pay-logo').length, svgW: rs.width, svgH: rs.height};
            }"""
            v26c = v26c_page.evaluate(v26c_cart_js)
            v26c_final = v26c_page.inner_text('[data-testid="cart-final-total"]')
            check(v26c is not None and '상상페이 잔액' in v26c['text'] and v26c['amount'] == '3,117,200원' and v26c['svg'] == 1 and v26c['svgW'] >= 18
                  and v26c['enough'] == 'true' and v26c['status'] == '결제 가능' and v26c['text'] == '상상페이 잔액 | 3,117,200원 | 결제 가능'
                  and v26c['sw'] <= v26c['cw'] and v26c['amountSW'] <= v26c['amountCW'] and v26c['labelSW'] <= v26c['labelCW'],
                  f"v26 장바구니: 본문 상단에 상상페이 잔액 한 줄 카드(로고 SVG {v26c['svgW']:.0f}px + 라벨 + 3,117,200원 + 결제 가능 배지) · 장바구니 결제금액 {v26c_final} 대비 잔액 충분: {v26c['text']}")
            check(v26c_page.inner_text('[data-testid="wallet-chip"]') == '' and v26c_page.locator('[data-testid="wallet-chip"] svg.pay-logo').count() == 1
                  and '3,117,200' not in v26c_page.inner_text('#app-header'),
                  'v26 장바구니 탭에서도 상단 헤더는 로고 아이콘만(금액 텍스트 0) — 금액은 장바구니 본문에만 표시')

            # 2) 다크 테마 장바구니 잔액 카드 + 스크린샷 95
            open_my_settings(v26c_page); v26c_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v26c_page.wait_for_timeout(180)
            v26c_page.click('[data-testid="theme-option-dark"]'); v26c_page.wait_for_timeout(220)
            check('잔액' not in v26c_page.inner_text('[data-testid="settings-screen"]') and '3,117,200' not in v26c_page.inner_text('[data-testid="settings-screen"]'),
                  'v39 설정 섹션: 상상페이 잔액 금액·잔액 문구 노출 0 (잔액은 마이쇼핑 최상단 계정정보에만)')
            v26c_page.click('[data-testid="nav-cart"]'); v26c_page.wait_for_timeout(340)
            v26c_dark = v26c_page.evaluate(v26c_cart_js)
            check(v26c_page.evaluate("document.documentElement.dataset.theme") == 'dark' and v26c_dark is not None
                  and v26c_dark['bg'] == 'rgb(23, 30, 43)' and v26c_dark['text'] == '상상페이 잔액 | 3,117,200원 | 결제 가능',
                  f"v26 장바구니 다크: 잔액 카드 다크 배경 {v26c_dark['bg']} · 텍스트 {v26c_dark['text']}")
            wait_toasts_clear(v26c_page); v26c_page.wait_for_timeout(140)
            shot95 = os.path.join(SHOTS, '95-v26-cart-balance-dark.png')
            v26c_page.screenshot(path=shot95); shots_to_verify.append(shot95)

            # 3) English(가장 긴 라벨) 390px·360px 에서도 잔액 카드 한 줄·넘침 0
            open_my_settings(v26c_page); v26c_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v26c_page.wait_for_timeout(160)
            v26c_page.click('[data-testid="lang-option-en"]'); v26c_page.wait_for_timeout(220)
            v26c_page.click('[data-testid="nav-cart"]'); v26c_page.wait_for_timeout(320)
            v26c_en390 = v26c_page.evaluate(v26c_cart_js)
            v26c_page.set_viewport_size({'width': 360, 'height': 844}); v26c_page.wait_for_timeout(220)
            v26c_en360 = v26c_page.evaluate(v26c_cart_js)
            check(v26c_en390['text'] == 'Pay balance | 3,117,200 KRW | Ready to pay' and v26c_en390['sw'] <= v26c_en390['cw']
                  and v26c_en360['sw'] <= v26c_en360['cw'] and v26c_en360['amountSW'] <= v26c_en360['amountCW'] and v26c_en360['labelSW'] <= v26c_en360['labelCW'] + 1
                  and 'Pay balance' in v26c_en360['text'] and '3,117,200 KRW' in v26c_en360['text'],
                  f"v26 장바구니 EN 390/360: 잔액 카드 한 줄 넘침 0 — 390 {v26c_en390['text']} · 360 {v26c_en360['text']}")
            v26c_page.set_viewport_size({'width': 390, 'height': 844}); v26c_page.wait_for_timeout(160)
            open_my_settings(v26c_page); v26c_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v26c_page.wait_for_timeout(140)
            v26c_page.click('[data-testid="lang-option-ko"]'); v26c_page.wait_for_timeout(200)
            v26c_page.click('[data-testid="nav-shop"]'); v26c_page.wait_for_timeout(260)

            # 4) v39: 상상페이 잔액은 마이쇼핑 계정정보(최상단)·장바구니 잔액 카드에서만 — 쇼핑·메종 백화점·주문내역 섹션·설정 섹션 본문에는 0
            v26_leak = {}
            v26_leak['shop'] = '3,117,200' in v26c_page.inner_text('#app')
            open_dept(v26c_page); v26c_page.wait_for_timeout(300)
            v26_leak['dept'] = '3,117,200' in v26c_page.inner_text('#app')
            open_my_orders(v26c_page); v26c_page.wait_for_timeout(300)
            v26_leak['my_orders_section'] = '3,117,200' in v26c_page.inner_text('[data-testid="my-section-orders"]')
            v26c_page.locator('[data-testid="nav-my"]').click(); v26c_page.wait_for_timeout(300)
            v26_leak['settings_section'] = ('3,117,200' in v26c_page.inner_text('[data-testid="settings-screen"]') or '잔액' in v26c_page.inner_text('[data-testid="settings-screen"]'))
            v26_leak['my_account_top'] = '3,117,200' in v26c_page.inner_text('[data-testid="my-section-account"]')
            v26_my_sections = v26c_page.evaluate("() => Array.from(document.querySelectorAll('[data-testid=\"my-screen\"] [data-my-section]')).map((e) => e.getAttribute('data-my-section'))")
            check(not v26_leak['shop'] and not v26_leak['dept'] and not v26_leak['my_orders_section'] and not v26_leak['settings_section']
                  and v26_leak['my_account_top'] and v26_my_sections == ['account', 'orders', 'settings']
                  and v26c_page.locator('[data-testid="wallet-chip"] svg.pay-logo').count() == 1,
                  f"v39: 쇼핑·메종 백화점·주문내역 섹션·설정 섹션에 상상페이 잔액 0 · 마이쇼핑 계정정보(최상단)에만 잔액 표시 · 순서 {v26_my_sections} (노출 {v26_leak}) · 헤더는 아이콘만")
            open_my_account(v26c_page); v26c_page.wait_for_timeout(300)
            v26_wallet_txt = v26c_page.inner_text('[data-testid="wallet-balance"]')
            check(v26_wallet_txt == '3,117,200원', f'v39: 마이쇼핑 계정정보 상세 펼침 — 지갑 잔액 {v26_wallet_txt} 유지')

            # 5) 잔액 부족 시 장바구니 잔액 카드가 '부족' 배지로 연동
            v26c_page.evaluate("""() => { const k = 'imaginary-shopping-v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.balance = 1000; localStorage.setItem(k, JSON.stringify(s)); }""")
            v26c_page.reload(wait_until='load'); v26c_page.wait_for_timeout(520)
            if v26c_page.locator('#addr-layer.active').count() > 0:
                v26c_page.click('[data-testid="address-skip-btn"]'); v26c_page.wait_for_timeout(200)
            v26c_page.click('[data-testid="nav-cart"]'); v26c_page.wait_for_timeout(340)
            v26c_short = v26c_page.evaluate(v26c_cart_js)
            v26c_final_short = v26c_page.inner_text('[data-testid="cart-final-total"]')
            check(v26c_short['enough'] == 'false' and v26c_short['amount'] == '1,000원' and '부족' in v26c_short['status']
                  and v26c_short['amountColor'] != v26c_dark['amountColor'] and v26c_short['sw'] <= v26c_short['cw'],
                  f"v26 장바구니 잔액 부족 연동: 잔액 {v26c_short['amount']} < 결제금액 {v26c_final_short} → 배지 {v26c_short['status']!r} · 금액 강조색 변경 {v26c_short['amountColor']}")
            check(v26c_page.get_attribute('[data-testid="wallet-chip"]', 'aria-label') == '상상페이 잔액 1,000원' and v26c_page.inner_text('[data-testid="wallet-chip"]') == '',
                  'v26: 잔액 변경 후 헤더 아이콘 버튼은 금액 없이 aria-label만 1,000원으로 갱신')
            check(not v26c_err, f'v26 장바구니 잔액 컨텍스트 콘솔/페이지 에러 0건: {v26c_err[:2]}')
            v26c_ctx.close()

            # ------------------------------------------------------------
            print('\n[16i] v27: 번개전자 삼성닷컴형 2열 테두리 카드 그리드 — 카테고리 탭·필터/정렬·카드 구조·갤러리·가격 일치·4개국어·다크·타 플랫폼 무영향')
            v27_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
            add_fixture_address(v27_ctx)
            v27_err = []
            v27_page = v27_ctx.new_page()
            v27_page.on('pageerror', lambda e: v27_err.append(f'pageerror: {e}'))
            v27_page.on('console', lambda m: v27_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            v27_page.goto(base_url, wait_until='load')
            wait_app_ready(v27_page)
            check(v27_page.evaluate("() => IS_I18N && IS_I18N.APP_VERSION === 'v39' && IS_I18N.CACHE_VERSION === 'is-cache-v39'"),
                  f"v31: i18n.js APP_VERSION·CACHE_VERSION 동기화: {v27_page.evaluate('() => [IS_I18N.APP_VERSION, IS_I18N.CACHE_VERSION]')}")

            # 4개국어(ko/en/ja/es) 번개전자 문구 — 키 존재·번역·보간 확인
            v27_i18n = v27_page.evaluate("""() => {
                const keys = ['lightning.filter','lightning.buy','lightning.maxBenefit','lightning.priceNote','lightning.points','lightning.monthly','lightning.defaultColor','lightning.badgeBest','lightning.filterPrice','lightning.kindExclusive','lightning.slideAria','lightning.ratingAria','lightning.empty','lightning.filterApply'];
                const out = {};
                for (const code of ['ko','en','ja','es']) { IS_I18N.setPref(code); out[code] = Object.fromEntries(keys.map(k => [k, IS_I18N.t(k, { n: '1,000', amount: '10,000원', discount: '5,000', avg: '4.8', total: '4' })])); }
                IS_I18N.setPref('ko');
                return out;
            }""")
            v27_langs = ['ko', 'en', 'ja', 'es']
            check(all(all(v27_i18n[c][k] and not v27_i18n[c][k].startswith('lightning.') for k in v27_i18n[c]) for c in v27_langs)
                  and v27_i18n['ko']['lightning.buy'] == '구매하기' and v27_i18n['en']['lightning.buy'] == 'Buy now' and v27_i18n['ja']['lightning.buy'] == '購入する' and v27_i18n['es']['lightning.buy'] == 'Comprar'
                  and len({v27_i18n[c]['lightning.maxBenefit'] for c in v27_langs}) == 4
                  and '1,000P' in v27_i18n['en']['lightning.points'] and '10,000원' in v27_i18n['ko']['lightning.monthly']
                  and '{' not in v27_i18n['ko']['lightning.priceNote'] and '{' not in v27_i18n['en']['lightning.ratingAria'] and '{' not in v27_i18n['ja']['lightning.slideAria'],
                  f"v27: 4개국어(ko/en/ja/es) 번개전자 문구 완비 — 구매하기 {[v27_i18n[c]['lightning.buy'] for c in v27_langs]} · 최대 혜택가 {[v27_i18n[c]['lightning.maxBenefit'] for c in v27_langs]}")
            v27_page.wait_for_timeout(280)

            v27_page.locator('[data-testid="platform-chip-lightning"]').click()
            v27_page.wait_for_timeout(420)
            wait_toasts_clear(v27_page)
            v27_page.evaluate("document.getElementById('main').scrollTop = 0")
            v27_page.wait_for_timeout(180)

            # 1) 상단 카테고리 탭 바 — 가로 스크롤 텍스트 탭 · 선택 굵게 + 하단 밑줄
            tabs = v27_page.evaluate("""() => {
                const bar = document.querySelector('[data-testid="lc-cat-tabs"]');
                if (!bar) return null;
                const bs = Array.from(bar.querySelectorAll('.lc-cat-tab'));
                const act = bs.find(b => b.classList.contains('active'));
                const inact = bs.find(b => !b.classList.contains('active'));
                const cs = getComputedStyle(bar), ca = getComputedStyle(act), ci = inact ? getComputedStyle(inact) : null;
                return {count: bs.length, labels: bs.map(b => b.innerText.trim()), overflowX: cs.overflowX, whiteSpace: getComputedStyle(bs[0]).whiteSpace,
                    active: act ? act.innerText.trim() : '', activeWeight: Number(ca.fontWeight), inactiveWeight: ci ? Number(ci.fontWeight) : null,
                    activeBorderW: parseFloat(ca.borderBottomWidth), activeBorderColor: ca.borderBottomColor, activeBorderStyle: ca.borderBottomStyle,
                    inactiveBorderColor: ci ? ci.borderBottomColor : null,
                    roles: bar.getAttribute('role') === 'tablist' && bs.every(b => b.getAttribute('role') === 'tab' && b.hasAttribute('aria-selected'))};
            }""")
            check(tabs is not None and tabs['count'] == 2 and tabs['labels'] == ['전체', '가전'] and tabs['overflowX'] == 'auto' and tabs['whiteSpace'] == 'nowrap'
                  and tabs['active'] == '전체' and tabs['roles'] and tabs['activeWeight'] >= 700 and tabs['inactiveWeight'] < tabs['activeWeight']
                  and tabs['activeBorderW'] >= 2 and tabs['activeBorderStyle'] == 'solid' and tabs['activeBorderColor'] == 'rgb(17, 24, 39)' and tabs['inactiveBorderColor'] == 'rgba(0, 0, 0, 0)',
                  f"v27: 상단 가로 스크롤 카테고리 탭 바 — {tabs['labels']} · 선택 '{tabs['active']}' 굵기 {tabs['activeWeight']}(비활성 {tabs['inactiveWeight']}) + 하단 밑줄 {tabs['activeBorderW']}px {tabs['activeBorderColor']}")
            v27_page.locator('[data-testid="lc-cat-tabs"] .lc-cat-tab', has_text='가전').click(); v27_page.wait_for_timeout(280)
            tab_after = v27_page.evaluate("""() => { const bs = Array.from(document.querySelectorAll('[data-testid="lc-cat-tabs"] .lc-cat-tab')); return {active: bs.filter(b => b.classList.contains('active')).map(b => b.innerText.trim()), selected: bs.filter(b => b.getAttribute('aria-selected') === 'true').map(b => b.innerText.trim()), cards: document.querySelectorAll('[data-testid="product-list"] .lc-card').length}; }""")
            check(tab_after['active'] == ['가전'] and tab_after['selected'] == ['가전'] and tab_after['cards'] == 30,
                  f"v27: 카테고리 탭(가전) 클릭 → 선택 상태 이동 · 가전 상품 30종 유지: {tab_after}")
            v27_page.locator('[data-testid="lc-cat-tabs"] .lc-cat-tab', has_text='전체').click(); v27_page.wait_for_timeout(280)

            # 2) 필터·정렬 바 — 좌측 둥근 테두리 [필터] 버튼 · 우측 정렬 드롭다운
            fbar = v27_page.evaluate("""() => {
                const btn = document.querySelector('[data-testid="lc-filter-btn"]');
                const bar = document.querySelector('[data-testid="mall-toolbar"]');
                const sort = bar ? bar.querySelector('[data-testid="sort-toggle"]') : null;
                if (!btn || !sort) return null;
                const b = btn.getBoundingClientRect(), s = sort.getBoundingClientRect(), cs = getComputedStyle(btn);
                return {text: btn.innerText.trim(), hasIco: !!btn.querySelector('svg'), radius: Math.round(parseFloat(cs.borderRadius)), borderW: parseFloat(cs.borderTopWidth),
                    btnLeft: Math.round(b.left), sortRight: Math.round(390 - s.right), sameRow: Math.abs(b.top - s.top) <= 4, sortLabel: sort.innerText.trim(),
                    expanded: btn.getAttribute('aria-expanded'), panel: !!document.querySelector('[data-testid="lc-filter-panel"]')};
            }""")
            check(fbar is not None and fbar['text'] == '필터' and fbar['hasIco'] and fbar['radius'] >= 8 and fbar['borderW'] >= 1
                  and 8 <= fbar['btnLeft'] <= 22 and 4 <= fbar['sortRight'] <= 18 and fbar['sameRow'] and fbar['sortLabel'].startswith('판매량 높은순')
                  and fbar['expanded'] == 'false' and not fbar['panel'],
                  f"v27: 필터·정렬 바 — 좌측 둥근 테두리 [필터] 버튼(라운드 {fbar['radius']}px) + 우측 정렬 드롭다운 '{fbar['sortLabel']}' 한 줄 배치: {fbar}")

            all_probe = v27_page.evaluate("""() => Array.from(document.querySelectorAll('[data-testid="product-list"] .lc-card')).map(c => {
                const p = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS].find(x => x.id === c.dataset.id) || {};
                return {id: c.dataset.id, maxPrice: Number(c.dataset.maxPrice), salePrice: Number(c.dataset.salePrice), rate: Number(c.dataset.rate),
                        exclusive: p.exclusivePlatform === 'lightning', colors: (p.colors || []).length, gallery: (p.gallery || []).length, name: p.name || '', badge: p.badge || ''};
            })""")
            all_ids = [x['id'] for x in all_probe]
            check(len(all_probe) == 30 and all(x['maxPrice'] > 0 and x['maxPrice'] <= x['salePrice'] and x['salePrice'] < 5000000 for x in all_probe),
                  f"v27: 번개전자 30종 카드 가격 데이터(maxPrice ≤ salePrice) — 예: {[(x['id'], x['salePrice'], x['maxPrice'], x['rate']) for x in all_probe[:3]]}")

            # 필터 패널 열기 → 가격대/상품 유형 칩
            v27_page.locator('[data-testid="lc-filter-btn"]').click(); v27_page.wait_for_timeout(260)
            fpanel = v27_page.evaluate("""() => {
                const p = document.querySelector('[data-testid="lc-filter-panel"]');
                if (!p) return null;
                const priceChips = Array.from(p.querySelectorAll('[data-testid="lc-filter-price-chips"] [data-testid="lc-filter-chip"]'));
                const kindChips = Array.from(p.querySelectorAll('[data-testid="lc-filter-kind-chips"] [data-testid="lc-filter-chip"]'));
                return {priceLabels: priceChips.map(c => c.innerText.trim()), kindLabels: kindChips.map(c => c.innerText.trim()),
                    priceActive: priceChips.filter(c => c.classList.contains('active')).map(c => c.dataset.val),
                    kindActive: kindChips.filter(c => c.classList.contains('active')).map(c => c.dataset.val),
                    reset: !!p.querySelector('[data-testid="lc-filter-reset"]'), apply: !!p.querySelector('[data-testid="lc-filter-apply"]'),
                    expanded: document.querySelector('[data-testid="lc-filter-btn"]').getAttribute('aria-expanded'),
                    btnActive: document.querySelector('[data-testid="lc-filter-btn"]').classList.contains('active')};
            }""")
            check(fpanel is not None and fpanel['priceLabels'] == ['전체', '50만원 이하', '50만~100만원', '100만~200만원', '200만원 이상']
                  and fpanel['kindLabels'] == ['전체', '단독판매', '색상 선택'] and fpanel['priceActive'] == ['all'] and fpanel['kindActive'] == ['all']
                  and fpanel['reset'] and fpanel['apply'] and fpanel['expanded'] == 'true' and not fpanel['btnActive'],
                  f"v27: 필터 버튼 클릭 → 필터 패널(가격대 5택 · 상품 유형 3택 · 초기화 · 적용) 열림: {fpanel}")

            def v27_card_ids():
                return v27_page.locator('[data-testid="product-list"] .lc-card').evaluate_all("els => els.map(e => e.dataset.id)")

            def v27_pick_filter(group, val):
                v27_page.locator(f'[data-testid="lc-filter-chip"][data-group-val="{group}:{val}"]').click()
                v27_page.wait_for_timeout(260)

            # 가격대 [50만원 이하]
            v27_pick_filter('price', 'under50')
            ids_u50 = v27_card_ids()
            exp_u50 = [x['id'] for x in all_probe if x['maxPrice'] <= 500000]
            chk_u50 = v27_page.evaluate("""() => ({cards: document.querySelectorAll('[data-testid="product-list"] .lc-card').length,
                buyBtns: document.querySelectorAll('[data-testid="product-list"] .lc-buy-btn').length,
                count: (document.querySelector('[data-testid="lc-filter-count"]') || {}).innerText || '',
                btnActive: document.querySelector('[data-testid="lc-filter-btn"]').classList.contains('active'),
                priceChip: Array.from(document.querySelectorAll('[data-testid="lc-filter-price-chips"] [data-testid="lc-filter-chip"].active')).map(c => c.dataset.val),
                footer: document.querySelector('.feed-footer-note').innerText})""")
            check(ids_u50 == exp_u50 and len(ids_u50) >= 1 and len(ids_u50) < 30 and chk_u50['buyBtns'] == len(ids_u50) == chk_u50['cards']
                  and chk_u50['count'] == '1' and chk_u50['btnActive'] and chk_u50['priceChip'] == ['under50'] and f"{len(exp_u50)}종" in chk_u50['footer'],
                  f"v27: 필터 [50만원 이하] — {len(ids_u50)}종 표시 · 필터 버튼 활성·카운트 배지 {chk_u50['count']} · 카드 레이아웃 유지(구매하기 {chk_u50['buyBtns']}개) · 푸터 '{chk_u50['footer'][:36]}': {ids_u50[:5]}")
            # 조합: 가격대 [50만원 이하] + 상품 유형 [단독판매]
            v27_pick_filter('kind', 'exclusive')
            ids_combo = v27_card_ids()
            exp_combo = [x['id'] for x in all_probe if x['maxPrice'] <= 500000 and x['exclusive']]
            chk_combo = v27_page.evaluate("""() => ({count: (document.querySelector('[data-testid="lc-filter-count"]') || {}).innerText || '',
                kindActive: Array.from(document.querySelectorAll('[data-testid="lc-filter-kind-chips"] [data-testid="lc-filter-chip"].active')).map(c => c.dataset.val)})""")
            check(ids_combo == exp_combo and len(exp_combo) >= 1 and chk_combo['count'] == '2' and chk_combo['kindActive'] == ['exclusive'],
                  f"v27: 필터 조합 [50만원 이하 + 단독판매] — {len(ids_combo)}종 표시 · 카운트 배지 {chk_combo['count']}: {ids_combo}")
            # 초기화 → 30종 복귀
            v27_page.locator('[data-testid="lc-filter-reset"]').click(); v27_page.wait_for_timeout(260)
            reset_probe = v27_page.evaluate("""() => ({cards: document.querySelectorAll('[data-testid="product-list"] .lc-card').length,
                count: (document.querySelector('[data-testid="lc-filter-count"]') || {}).innerText || '',
                btnActive: document.querySelector('[data-testid="lc-filter-btn"]').classList.contains('active'),
                priceActive: Array.from(document.querySelectorAll('[data-testid="lc-filter-price-chips"] [data-testid="lc-filter-chip"].active')).map(c => c.dataset.val),
                kindActive: Array.from(document.querySelectorAll('[data-testid="lc-filter-kind-chips"] [data-testid="lc-filter-chip"].active')).map(c => c.dataset.val)})""")
            check(sorted(v27_card_ids()) == sorted(all_ids) and reset_probe['count'] == '' and not reset_probe['btnActive'] and reset_probe['priceActive'] == ['all'] and reset_probe['kindActive'] == ['all'],
                  f"v27: 필터 초기화 → 30종·모든 칩 전체 복귀 · 카운트 배지 제거: {reset_probe}")
            # 상품 유형 [색상 선택] → 색상 옵션 상품(elec6·elec12)
            v27_pick_filter('kind', 'color')
            ids_color = v27_card_ids()
            check(set(ids_color) == {'elec6', 'elec12'} and len(ids_color) == 2
                  and v27_page.locator('[data-testid="product-list"] .lc-swatch').count() >= 6,
                  f"v27: 필터 [색상 선택] — 색상 스와치가 있는 elec6·elec12 2종만 표시: {ids_color}")
            # 적용 → 패널 닫힘 · 전체 복귀
            v27_page.locator('[data-testid="lc-filter-reset"]').click(); v27_page.wait_for_timeout(220)
            v27_page.locator('[data-testid="lc-filter-apply"]').click(); v27_page.wait_for_timeout(240)
            check(len(v27_card_ids()) == 30 and v27_page.locator('[data-testid="lc-filter-panel"]').count() == 0
                  and v27_page.get_attribute('[data-testid="lc-filter-btn"]', 'aria-expanded') == 'false',
                  'v27: 필터 초기화·적용 → 패널 닫힘 · 30종 복귀')

            # 3) 정렬 드롭다운 — 가격 낮은순
            before_sort = v27_page.locator('[data-testid="product-list"] .lc-card').evaluate_all("els => els.map(e => Number(e.dataset.price))")
            v27_page.locator('[data-testid="mall-toolbar"] [data-testid="sort-toggle"]').click(); v27_page.wait_for_timeout(160)
            v27_page.locator('[data-testid="sort-option-price-asc"]').click(); v27_page.wait_for_timeout(300)
            after_sort = v27_page.locator('[data-testid="product-list"] .lc-card').evaluate_all("els => els.map(e => Number(e.dataset.price))")
            check(len(after_sort) == 30 and all(a <= b for a, b in zip(after_sort, after_sort[1:])) and before_sort != after_sort
                  and v27_page.locator('[data-testid="product-list"] .lc-buy-btn').count() == 30,
                  f"v27: 정렬 드롭다운(가격 낮은순) — 카드 30종 재정렬({after_sort[0]:,} → {after_sort[-1]:,}원) · 삼성형 카드 유지")
            v27_page.locator('[data-testid="mall-toolbar"] [data-testid="sort-toggle"]').click(); v27_page.wait_for_timeout(140)
            v27_page.locator('[data-testid="sort-option-sales-desc"]').click(); v27_page.wait_for_timeout(280)
            sales_desc = v27_page.locator('[data-testid="product-list"] .lc-card').evaluate_all("els => els.map(e => Number(e.dataset.sales))")
            check(len(sales_desc) == 30 and all(a >= b for a, b in zip(sales_desc, sales_desc[1:])) and v27_card_ids()[:1] and set(v27_card_ids()) == set(all_ids),
                  f"v27: 판매량 높은순 복귀 — 30종 판매량 내림차순 재정렬(최댓값 {sales_desc[0]:,})")

            # 4) 2열 둥근 테두리 카드 그리드 · 카드 내부 구조·내용 전수(30종)
            v27_page.evaluate("""async () => { const m = document.getElementById('main'); const step = Math.max(260, Math.floor(m.clientHeight * 0.7)); for (let y = 0; y <= m.scrollHeight; y += step) { m.scrollTop = y; await new Promise(r => setTimeout(r, 45)); } m.scrollTop = 0; await new Promise(r => setTimeout(r, 180)); }""")
            v27_page.wait_for_function("[...document.querySelectorAll('[data-testid=\"product-list\"] img')].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
            v27_page.wait_for_timeout(160)
            g = v27_page.evaluate("""() => {
                const list = document.querySelector('[data-testid="product-list"]');
                const cards = Array.from(list.querySelectorAll('.lc-card'));
                const rects = cards.map(c => c.getBoundingClientRect());
                const rowMap = {};
                rects.forEach((b, i) => { const k = Math.round(b.top); (rowMap[k] = rowMap[k] || []).push(i); });
                const rowVals = Object.values(rowMap);
                const sameRowHeights = rowVals.every(idx => idx.length === 2 && Math.abs(rects[idx[0]].height - rects[idx[1]].height) <= 1);
                const buyBottomsAligned = rowVals.every(idx => idx.length === 2 && Math.abs(cards[idx[0]].querySelector('.lc-buy-btn').getBoundingClientRect().bottom - cards[idx[1]].querySelector('.lc-buy-btn').getBoundingClientRect().bottom) <= 1.2);
                const bad = [];
                const models = new Set();
                const details = cards.map(c => {
                    const id = c.dataset.id;
                    const p = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS].find(x => x.id === id);
                    const q = { maxPrice: Number(c.dataset.maxPrice), sale: Number(c.dataset.salePrice), rate: Number(c.dataset.rate) };
                    const nameEl = c.querySelector('[data-testid="lc-name"]'), modelEl = c.querySelector('[data-testid="lc-model"]'), ratingEl = c.querySelector('[data-testid="lc-rating"]');
                    const colorNameEl = c.querySelector('[data-testid="lc-color-name"]');
                    const swatches = Array.from(c.querySelectorAll('.lc-swatch'));
                    const dots = Array.from(c.querySelectorAll('[data-testid="lc-dot"]'));
                    const priceEl = c.querySelector('[data-testid="lc-price"]'), rateEl = c.querySelector('[data-testid="lc-rate"]');
                    const noteEl = c.querySelector('[data-testid="lc-note"]'), noteBtn = c.querySelector('[data-testid="lc-note-btn"]');
                    const perks = c.querySelector('[data-testid="lc-perks"]');
                    const buy = c.querySelector('[data-testid="lc-buy-btn"]');
                    const img = c.querySelector('.lc-img');
                    const galleryLen = Math.max(2, (p.gallery || []).length);
                    const colors = (p.colors || []);
                    const badgeText = c.querySelector('[data-testid="lc-label"]').innerText.trim();
                    const priceNum = Number(String(priceEl.innerText).replace(/[^0-9]/g, ''));
                    if (String(priceEl.dataset.value) !== String(q.maxPrice) || priceNum !== q.maxPrice) bad.push([id, 'price', priceNum, q.maxPrice]);
                    if (rateEl.innerText.trim() !== q.rate + '%') bad.push([id, 'rate', rateEl.innerText, q.rate]);
                    if (nameEl.innerText.trim() !== p.name) bad.push([id, 'name']);
                    if (!/^LE[0-9]{2}[A-Z][0-9][A-Z][0-9]$/.test(modelEl.innerText.trim())) bad.push([id, 'model', modelEl.innerText]);
                    if (!/^[0-9]\\.[0-9]\\/5$/.test(ratingEl.querySelector('.lc-score').innerText.trim())) bad.push([id, 'ratingAvg', ratingEl.querySelector('.lc-score').innerText]);
                    const countNum = Number(String(ratingEl.querySelector('.lc-review-count').innerText).replace(/[^0-9]/g, ''));
                    if (countNum !== Number(c.dataset.reviews)) bad.push([id, 'reviews', countNum, c.dataset.reviews]);
                    if (dots.length !== galleryLen) bad.push([id, 'dots', dots.length, galleryLen]);
                    if (dots.filter(d => d.classList.contains('on')).length !== 1 || !dots[0].classList.contains('on')) bad.push([id, 'dotActive']);
                    const expSw = colors.length ? colors.length : 1;
                    if (swatches.length !== expSw) bad.push([id, 'swatches', swatches.length, expSw]);
                    if (!colors.length && colorNameEl.innerText.trim() !== '기본 컬러') bad.push([id, 'defaultColor', colorNameEl.innerText]);
                    if (colors.length && colorNameEl.innerText.trim() !== colors[0].name) bad.push([id, 'colorName', colorNameEl.innerText, colors[0].name]);
                    if (badgeText !== p.badge) bad.push([id, 'label', badgeText, p.badge]);
                    if (!noteEl.hasAttribute('hidden') || noteBtn.getAttribute('aria-expanded') !== 'false') bad.push([id, 'noteInit']);
                    const pts = Math.round(q.maxPrice * 0.01), monthly = Math.round(q.maxPrice / 6 / 10) * 10;
                    if (!perks.innerText.includes(pts.toLocaleString('ko-KR') + 'P')) bad.push([id, 'points', perks.innerText, pts]);
                    if (!perks.innerText.includes(monthly.toLocaleString('ko-KR') + '원')) bad.push([id, 'monthly', perks.innerText, monthly]);
                    if (buy.innerText.trim() !== '구매하기') bad.push([id, 'buyText', buy.innerText]);
                    if (!img.complete || img.naturalWidth === 0) bad.push([id, 'img']);
                    if (img.getAttribute('src') !== (p.gallery || [])[0]) bad.push([id, 'imgSrc', img.getAttribute('src')]);
                    if (img.alt !== p.name) bad.push([id, 'alt']);
                    models.add(modelEl.innerText.trim());
                    return {id, swatchNames: swatches.map(s => s.getAttribute('aria-label')), colorName: colorNameEl.innerText.trim(), badge: badgeText, model: modelEl.innerText.trim(), dots: dots.length};
                });
                const first = cards[0];
                const order = ['[data-testid="lc-label"]', '[data-testid="lc-gallery"]', '[data-testid="lc-dots"]', '[data-testid="lc-name"]', '[data-testid="lc-model"]', '[data-testid="lc-rating"]', '[data-testid="lc-colors"]', '[data-testid="lc-price"]', '[data-testid="lc-perks"]', '[data-testid="lc-buy-btn"]']
                    .map(s => Math.round(first.querySelector(s).getBoundingClientRect().top));
                const orderOk = order.every((v, i) => i === 0 || v >= order[i - 1] - 1);
                const cs0 = getComputedStyle(first), buyCs = getComputedStyle(first.querySelector('.lc-buy-btn'));
                const g0 = first.querySelector('.lc-gallery').getBoundingClientRect();
                const buyRect = first.querySelector('.lc-buy-btn').getBoundingClientRect(), cRect = first.getBoundingClientRect();
                return {cards: cards.length, cols: getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length,
                    cardW: Math.round(rects[0].width), cardH: Math.round(rects[0].height), rowCount: rowVals.length, rowsOfTwo: rowVals.every(idx => idx.length === 2),
                    sameRowHeights, buyBottomsAligned, overflowX: list.scrollWidth > list.clientWidth + 1,
                    display: cs0.display, flexDir: cs0.flexDirection, borderColor: cs0.borderTopColor, borderW: parseFloat(cs0.borderTopWidth), radius: Math.round(parseFloat(cs0.borderRadius)), bg: cs0.backgroundColor,
                    galleryW: Math.round(g0.width), galleryH: Math.round(g0.height), galleryRatio: +(g0.width / g0.height).toFixed(3),
                    buyW: Math.round(buyRect.width), buyH: Math.round(buyRect.height), buyRadius: parseFloat(buyCs.borderTopLeftRadius), buyBg: buyCs.backgroundColor, buyColor: buyCs.color,
                    buyBottomGap: Math.round(cRect.bottom - buyRect.bottom),
                    nameWeight: Number(getComputedStyle(first.querySelector('.lc-name')).fontWeight), nameClamp: getComputedStyle(first.querySelector('.lc-name')).webkitLineClamp,
                    labelColor: getComputedStyle(first.querySelector('[data-testid="lc-label"]')).color, rateColor: getComputedStyle(first.querySelector('.lc-rate')).color,
                    count: details.length, bad, uniqueModels: models.size, orderOk,
                    elec6: details.find(d => d.id === 'elec6'), elec12: details.find(d => d.id === 'elec12'), dotsSample: details.slice(0, 3).map(d => [d.id, d.dots])};
            }""")
            check(g['cards'] == 30 and g['cols'] == 2 and g['rowsOfTwo'] and g['rowCount'] == 15 and not g['overflowX'] and 170 <= g['cardW'] <= 186,
                  f"v27: 2열 그리드 — 30종이 15행(행당 2개 · 카드 폭 {g['cardW']}px) · 가로 넘침 0")
            check(g['sameRowHeights'] and g['buyBottomsAligned'] and g['display'] == 'flex' and g['flexDir'] == 'column' and g['nameClamp'] == '3' and g['nameWeight'] >= 700,
                  f"v27: 카드 동일 높이 정렬 — 같은 행 높이·구매하기 버튼 하단 정렬 일치(flex column · 상품명 굵기 {g['nameWeight']} · 3줄 클램프) · 카드 높이 {g['cardH']}px")
            check(g['borderColor'] == 'rgb(0, 125, 148)' and 1 <= g['borderW'] <= 2 and g['radius'] >= 14 and g['bg'] == 'rgb(255, 255, 255)'
                  and g['labelColor'] == 'rgb(0, 125, 148)' and g['rateColor'] == 'rgb(0, 125, 148)',
                  f"v27: 라이트 테마 — 흰 카드 배경 + 둥근 틸 테두리 {g['borderColor']} {g['borderW']}px(라운드 {g['radius']}px) · 틸 라벨·할인%")
            check(abs(g['galleryRatio'] - 1) <= 0.03 and g['galleryW'] >= 140 and g['galleryW'] == g['galleryH'],
                  f"v27: 카드 상품 이미지 영역 — 정사각 {g['galleryW']}×{g['galleryH']}px, 사진 30/30 로드")
            check(g['buyW'] >= g['cardW'] - 30 and 33 <= g['buyH'] <= 40 and g['buyRadius'] >= 18 and g['buyBg'] == 'rgb(17, 24, 39)' and g['buyColor'] == 'rgb(255, 255, 255)' and 8 <= g['buyBottomGap'] <= 16,
                  f"v27: 하단 풀폭 알약형 구매하기 버튼 — {g['buyW']}×{g['buyH']}px · 라운드 {g['buyRadius']}px · 검정 배경/흰 글씨 · 카드 하단 여백 {g['buyBottomGap']}px")
            check(g['orderOk'] and g['count'] == 30 and not g['bad'] and g['uniqueModels'] == 30,
                  f"v27: 카드 내부 순서(라벨→사진→도트→상품명→모델코드→별점→색상→가격→혜택→구매하기) · 30종 전수 값 일치 · 모델코드 30종 중복 0 (문제 {g['bad'][:3]})")
            check(g['elec6'] is not None and g['elec6']['swatchNames'] == ['블랙', '화이트', '실버'] and g['elec6']['dots'] == 4 and g['elec6']['colorName'] == '블랙'
                  and g['elec12'] is not None and g['elec12']['swatchNames'] == ['실버', '스페이스 그레이', '로즈 골드'] and g['elec12']['dots'] == 4 and g['elec12']['colorName'] == '실버'
                  and g['dotsSample'][0][1] == 2,
                  f"v27: 색상 옵션 상품 — elec6 {g['elec6']} · elec12 {{swatches: {g['elec12']['swatchNames'] if g['elec12'] else None}, dots: {g['elec12']['dots'] if g['elec12'] else None}}} · 기본 상품은 2개 도트: {g['dotsSample']}")

            # 5) 갤러리 도트·색상 스와치·스와이프 상호작용(elec6)
            e6_gallery = v27_page.evaluate("""() => { const p = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS].find(x => x.id === 'elec6'); return {gallery: p.gallery, colors: p.colors.map(c => ({slug: c.slug, name: c.name, img: c.img}))}; }""")
            elec6_card = v27_page.locator('[data-testid="product-list"] .lc-card[data-id="elec6"]')
            elec6_card.scroll_into_view_if_needed(); v27_page.wait_for_timeout(220)
            elec6_card.locator('[data-testid="lc-dot"]').nth(1).click(); v27_page.wait_for_timeout(180)
            s1 = elec6_card.evaluate("""c => ({src: c.querySelector('.lc-img').getAttribute('src'), slide: c.dataset.slide, on: Array.from(c.querySelectorAll('.lc-dot')).findIndex(d => d.classList.contains('on')), color: c.querySelector('.lc-color-name').innerText})""")
            check(s1['src'] == e6_gallery['gallery'][1] and s1['slide'] == '1' and s1['on'] == 1 and s1['color'] == e6_gallery['colors'][0]['name'],
                  f"v27: elec6 도트 2번 클릭 → 갤러리 2번째(라이프스타일 컷) 전환 · 색상명 유지: {s1}")
            elec6_card.locator('[data-testid="lc-dot"]').nth(2).click(); v27_page.wait_for_timeout(200)
            s2 = elec6_card.evaluate("""c => ({src: c.querySelector('.lc-img').getAttribute('src'), slide: c.dataset.slide, color: c.querySelector('.lc-color-name').innerText, pressed: c.querySelector('[data-testid="lc-swatch"][data-slug="white"]').getAttribute('aria-pressed'), sel: c.querySelector('[data-testid="lc-swatch"].selected').getAttribute('data-slug')})""")
            check(s2['src'] == 'assets/gallery/elec6_color_white.webp' and s2['slide'] == '2' and s2['color'] == '화이트' and s2['pressed'] == 'true' and s2['sel'] == 'white',
                  f"v27: elec6 도트 3번(화이트 색상 컷) → 색상명 '화이트'·스와치 white 선택 동기화: {s2}")
            elec6_card.locator('[data-testid="lc-swatch"][data-slug="silver"]').click(); v27_page.wait_for_timeout(200)
            s3 = elec6_card.evaluate("""c => ({src: c.querySelector('.lc-img').getAttribute('src'), slide: c.dataset.slide, color: c.querySelector('.lc-color-name').innerText, sel: c.querySelector('[data-testid="lc-swatch"].selected').getAttribute('data-slug'), stored: (JSON.parse(localStorage.getItem('imaginary-shopping-v1') || '{}').colorPick || {}).elec6})""")
            check(s3['src'] == 'assets/gallery/elec6_color_silver.webp' and s3['slide'] == '3' and s3['color'] == '실버' and s3['sel'] == 'silver' and s3['stored'] == 'silver',
                  f"v27: elec6 색상 스와치 [실버] 클릭 → 실버 사진 전환·색상명 '실버'·선택 저장(colorPick): {s3}")
            sbox = elec6_card.locator('.lc-gallery').bounding_box()
            v27_page.mouse.move(sbox['x'] + sbox['width'] * 0.72, sbox['y'] + sbox['height'] * 0.5)
            v27_page.mouse.down()
            v27_page.mouse.move(sbox['x'] + sbox['width'] * 0.25, sbox['y'] + sbox['height'] * 0.5, steps=4)
            v27_page.mouse.up()
            v27_page.wait_for_timeout(220)
            s4 = elec6_card.evaluate("""c => ({src: c.querySelector('.lc-img').getAttribute('src'), slide: c.dataset.slide, color: c.querySelector('.lc-color-name').innerText, detailOpen: document.querySelector('#detail-layer').classList.contains('active')})""")
            check(s4['slide'] == '0' and s4['src'] == e6_gallery['gallery'][0] and s4['color'] == '블랙' and not s4['detailOpen'],
                  f"v27: elec6 사진 좌로 스와이프 → 다음 슬라이드(랩 0=블랙) 전환 · 상세 안 열림(스와이프 직후 클릭 억제): {s4}")

            # 6) 최대 혜택가 ▾ 안내 토글
            first_card = v27_page.locator('[data-testid="product-list"] .lc-card').first
            first_card.scroll_into_view_if_needed(); v27_page.wait_for_timeout(180)
            note0 = first_card.evaluate("c => ({hidden: c.querySelector('[data-testid=\"lc-note\"]').hasAttribute('hidden'), exp: c.querySelector('[data-testid=\"lc-note-btn\"]').getAttribute('aria-expanded')})")
            first_card.locator('[data-testid="lc-note-btn"]').click(); v27_page.wait_for_timeout(180)
            note1 = first_card.evaluate("""c => { const n = c.querySelector('[data-testid="lc-note"]'); const sale = Number(c.dataset.salePrice), max = Number(c.dataset.maxPrice); return {hidden: n.hasAttribute('hidden'), exp: c.querySelector('[data-testid="lc-note-btn"]').getAttribute('aria-expanded'), text: n.innerText.trim(), maxDiscount: sale - max, open: c.querySelector('[data-testid="lc-note-btn"]').classList.contains('open')}; }""")
            check(note0['hidden'] and note0['exp'] == 'false' and not note1['hidden'] and note1['exp'] == 'true' and note1['open']
                  and '쿠폰 적용 예상가' in note1['text'] and '카드사별 결제 혜택' in note1['text'] and f"{note1['maxDiscount']:,}원" in note1['text'],
                  f"v27: 최대 혜택가 ▾ 토글 → 쿠폰·카드 혜택 안내 펼침(최대 쿠폰 할인 {note1['maxDiscount']:,}원 표시): {note1['text'][:72]!r}")
            first_card.locator('[data-testid="lc-note-btn"]').click(); v27_page.wait_for_timeout(160)
            note2 = first_card.evaluate("c => ({hidden: c.querySelector('[data-testid=\"lc-note\"]').hasAttribute('hidden'), exp: c.querySelector('[data-testid=\"lc-note-btn\"]').getAttribute('aria-expanded')})")
            check(note2['hidden'] and note2['exp'] == 'false', 'v27: ▾ 다시 클릭 → 혜택 안내 접힘(aria-expanded=false)')

            # 라이트 모드 스크린샷 96
            v27_page.evaluate("document.getElementById('main').scrollTop = 0")
            wait_toasts_clear(v27_page); v27_page.wait_for_timeout(200)
            shot96 = os.path.join(SHOTS, '96-v27-lightning-grid-light.png')
            v27_page.screenshot(path=shot96); shots_to_verify.append(shot96)

            # 7) 카드 사진 클릭 → 번개전자 판매 페이지 (스크린샷 98) · 목록↔상세↔가격비교 가격 1원 일치
            first_card = v27_page.locator('[data-testid="product-list"] .lc-card').first
            first_id = first_card.get_attribute('data-id')
            card_data = first_card.evaluate("""c => ({id: c.dataset.id, name: c.querySelector('.lc-name').innerText.trim(), sale: c.dataset.salePrice, max: c.dataset.maxPrice, rate: c.dataset.rate, maxPrice: c.querySelector('.lc-price').dataset.value, model: c.querySelector('.lc-model').innerText.trim(), priceText: c.querySelector('.lc-price').innerText.trim()})""")
            first_card.locator('.lc-img').click()
            v27_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
            v27_page.wait_for_timeout(460)
            det = v27_page.evaluate("""() => {
                const root = document.querySelector('#detail-layer.active'); const sh = root.querySelector('[data-testid="detail-sheet"]');
                const blk = root.querySelector('[data-testid="detail-price-block"]');
                const mx = root.querySelector('[data-testid="detail-max-price"]');
                return {view: sh.dataset.view, platform: sh.dataset.platform, productId: sh.dataset.productId, title: (root.querySelector('.detail-title') || {}).innerText || '',
                    tech: !!root.querySelector('[data-testid="tech-detail-panel"]'), add: !!root.querySelector('[data-testid="detail-add-cart-btn"]'), review: !!root.querySelector('[data-testid="review-section"]'),
                    blk: blk ? {sale: blk.dataset.salePrice, max: blk.dataset.maxPrice, rate: blk.dataset.rate, msrp: blk.dataset.msrp} : null,
                    maxText: mx ? mx.innerText.trim() : '', maxVal: mx ? mx.dataset.value : ''};
            }""")
            check(det['view'] == 'mall' and det['platform'] == 'lightning' and det['productId'] == first_id and card_data['name'] in det['title']
                  and det['tech'] and det['add'] and det['review'],
                  f"v27: 카드 사진 클릭 → 번개전자 판매 페이지(product {first_id} · {det['title']!r} · 스펙 패널·담기·리뷰)")
            check(det['blk'] is not None and det['blk']['max'] == card_data['max'] and det['blk']['sale'] == card_data['sale'] and det['blk']['rate'] == card_data['rate'] and det['maxVal'] == card_data['maxPrice'],
                  f"v27: 목록 카드 ↔ 몰 판매 페이지 가격 1원 일치 — 카드 최대 혜택가 {card_data['priceText']}({card_data['maxPrice']})·sale {card_data['sale']}·rate {card_data['rate']}% == 상세 max {det['maxVal']}·sale {det['blk']['sale'] if det['blk'] else ''}·rate {det['blk']['rate'] if det['blk'] else ''}")
            wait_toasts_clear(v27_page); v27_page.wait_for_timeout(160)
            shot98 = os.path.join(SHOTS, '98-v27-lightning-detail.png')
            v27_page.screenshot(path=shot98); shots_to_verify.append(shot98)
            v27_page.locator('[data-testid="back-to-compare"]').click(); v27_page.wait_for_timeout(340)
            row = v27_page.evaluate("""() => { const r = document.querySelector('#detail-layer.active [data-testid="offer-row"][data-pid-test="lightning"]'); const p = document.querySelector('#detail-layer.active [data-testid="offer-max-price"]'); if (!r) return null; return {sale: r.dataset.salePrice, max: r.dataset.maxPrice, rate: r.dataset.rate, maxTextVal: p ? p.dataset.value : null, view: document.querySelector('#detail-layer.active [data-testid="detail-sheet"]').dataset.view}; }""")
            check(row is not None and row['view'] == 'compare' and row['sale'] == card_data['sale'] and row['max'] == card_data['max'] and row['rate'] == card_data['rate'] and row['maxTextVal'] == card_data['maxPrice'],
                  f"v27: 목록 카드 ↔ 가격비교 행 1원 일치 — sale {row['sale']} · max {row['max']} · rate {row['rate']}% · 최대할인가 표시값 {row['maxTextVal']}")
            close_detail(v27_page)
            v27_page.wait_for_timeout(240)

            # 카드 제목·가격·구매하기 버튼 클릭도 각각 번개전자 판매 페이지로 이동
            click_results = []
            for target_sel, label in [('.lc-name', '제목'), ('.lc-price', '가격'), ('[data-testid="lc-buy-btn"]', '구매하기 버튼')]:
                v27_page.locator(f'[data-testid="product-list"] .lc-card[data-id="{first_id}"] {target_sel}').click()
                v27_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
                v27_page.wait_for_timeout(260)
                click_results.append((label, v27_page.get_attribute('#detail-layer.active [data-testid="detail-sheet"]', 'data-platform'), v27_page.get_attribute('#detail-layer.active [data-testid="detail-sheet"]', 'data-product-id')))
                close_detail(v27_page)
                v27_page.wait_for_timeout(220)
            check(all(pid == 'lightning' and pcode == first_id for _, pid, pcode in click_results),
                  f"v27: 카드 제목·가격·구매하기 버튼 클릭 → 각각 번개전자 판매 페이지({first_id}) 이동: {click_results}")

            # 8) 다크 테마 — 딥 네이비 카드 · 톤 다운 틸 보더 · 구매하기 반전 고대비 · 스크린샷 97
            open_my_settings(v27_page); v27_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v27_page.wait_for_timeout(180)
            v27_page.click('[data-testid="theme-option-dark"]'); v27_page.wait_for_timeout(220)
            v27_page.click('[data-testid="nav-shop"]'); v27_page.wait_for_timeout(280)
            v27_page.locator('[data-testid="platform-chip-lightning"]').click(); v27_page.wait_for_timeout(420)
            wait_toasts_clear(v27_page)
            v27_page.evaluate("""async () => { const m = document.getElementById('main'); const step = Math.max(260, Math.floor(m.clientHeight * 0.7)); for (let y = 0; y <= m.scrollHeight; y += step) { m.scrollTop = y; await new Promise(r => setTimeout(r, 45)); } m.scrollTop = 0; await new Promise(r => setTimeout(r, 180)); }""")
            v27_page.wait_for_function("[...document.querySelectorAll('[data-testid=\"product-list\"] img')].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
            v27_page.wait_for_timeout(140)
            dark = v27_page.evaluate("""() => {
                const parse = (c) => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map(Number); return {r:p[0], g:p[1], b:p[2], a: p.length > 3 ? p[3] : 1}; };
                const lum = (c) => { const v = parse(c); if (!v) return 0; const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(v.r) + 0.7152 * f(v.g) + 0.0722 * f(v.b); };
                const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); };
                const list = document.querySelector('[data-testid="product-list"]');
                const cards = Array.from(list.querySelectorAll('.lc-card'));
                const c0 = cards[0], cs = getComputedStyle(c0);
                const buy = getComputedStyle(c0.querySelector('[data-testid="lc-buy-btn"]'));
                const nm = getComputedStyle(c0.querySelector('[data-testid="lc-name"]'));
                const price = getComputedStyle(c0.querySelector('[data-testid="lc-price"]'));
                const label = getComputedStyle(c0.querySelector('[data-testid="lc-label"]'));
                const rate = getComputedStyle(c0.querySelector('[data-testid="lc-rate"]'));
                const gal = getComputedStyle(c0.querySelector('.lc-gallery'));
                const dot = getComputedStyle(c0.querySelector('.lc-dot:not(.on)'));
                const tabAct = getComputedStyle(document.querySelector('.lc-cat-tab.active'));
                const fbtn = getComputedStyle(document.querySelector('[data-testid="lc-filter-btn"]'));
                const phoneBg = getComputedStyle(document.querySelector('.phone')).backgroundColor;
                return {theme: document.documentElement.dataset.theme, cards: cards.length, cols: getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length, phoneBg,
                    bg: cs.backgroundColor, border: cs.borderTopColor, buyBg: buy.backgroundColor, buyColor: buy.color, nameColor: nm.color, priceColor: price.color,
                    labelColor: label.color, rateColor: rate.color, galBg: gal.backgroundColor, dotBg: dot.backgroundColor, tabColor: tabAct.color, tabFw: Number(tabAct.fontWeight),
                    filterBg: fbtn.backgroundColor, filterColor: fbtn.color,
                    buyContrast: ratio(buy.backgroundColor, buy.color), nameContrast: ratio(cs.backgroundColor, nm.color), priceContrast: ratio(cs.backgroundColor, price.color),
                    labelContrast: ratio(cs.backgroundColor, label.color), rateContrast: ratio(cs.backgroundColor, rate.color)};
            }""")
            check(dark['theme'] == 'dark' and dark['cards'] == 30 and dark['cols'] == 2 and dark['phoneBg'] == 'rgb(11, 14, 20)' and dark['bg'] == 'rgb(20, 27, 41)' and dark['border'] == 'rgb(47, 132, 148)'
                  and dark['buyBg'] == 'rgb(241, 245, 249)' and dark['buyColor'] == 'rgb(11, 14, 20)' and dark['galBg'] == 'rgb(15, 22, 36)'
                  and dark['buyContrast'] >= 7 and dark['nameContrast'] >= 7 and dark['priceContrast'] >= 7 and dark['labelContrast'] >= 4.5 and dark['rateContrast'] >= 4.5
                  and dark['tabFw'] >= 700,
                  f"v27 다크: 번개전자 2열 카드 — 다크 배경 {dark['phoneBg']} · 딥 네이비 카드 {dark['bg']} · 톤 다운 틸 보더 {dark['border']} · 구매하기 반전 {dark['buyBg']}/{dark['buyColor']} (대비 {dark['buyContrast']}:1 · 텍스트 {dark['nameContrast']}:1 · 라벨 {dark['labelContrast']}:1 · 할인% {dark['rateContrast']}:1)")
            v27_page.wait_for_timeout(140)
            shot97 = os.path.join(SHOTS, '97-v27-lightning-grid-dark.png')
            v27_page.screenshot(path=shot97); shots_to_verify.append(shot97)

            # 9) English UI 확인 후 한국어 복귀
            open_my_settings(v27_page); v27_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v27_page.wait_for_timeout(160)
            v27_page.click('[data-testid="lang-option-en"]'); v27_page.wait_for_timeout(240)
            v27_page.click('[data-testid="theme-option-light"]'); v27_page.wait_for_timeout(220)
            v27_page.click('[data-testid="nav-shop"]'); v27_page.wait_for_timeout(300)
            v27_page.locator('[data-testid="platform-chip-lightning"]').click(); v27_page.wait_for_timeout(420)
            v27_page.wait_for_timeout(160)
            en = v27_page.evaluate("""() => { const c = document.querySelector('[data-testid="product-list"] .lc-card'); return {buy: c.querySelector('[data-testid="lc-buy-btn"]').innerText.trim(), max: c.querySelector('.lc-benefit-label').innerText.trim(), filter: document.querySelector('[data-testid="lc-filter-btn"]').innerText.trim(), price: c.querySelector('[data-testid="lc-price"]').innerText.trim(), label: c.querySelector('[data-testid="lc-label"]').innerText.trim(), perks: c.querySelector('.lc-perks').innerText.split(String.fromCharCode(10)).join(' | '), tabs: Array.from(document.querySelectorAll('.lc-cat-tab')).map(t => t.innerText.trim())}; }""")
            check(en['buy'] == 'Buy now' and en['max'] == 'Best price' and en['filter'] == 'Filter' and 'KRW' in en['price'] and en['label'] in ('Popular', 'Best', 'New', 'Exclusive deal', 'Recommended') and 'P' in en['perks'] and len(en['tabs']) == 2,
                  f"v27: English UI — 필터 '{en['filter']}' · 최대 혜택가 '{en['max']}' · 구매하기 '{en['buy']}' · 가격 '{en['price']}' · 라벨 '{en['label']}' · 혜택 '{en['perks']}' · 탭 {en['tabs']}")
            open_my_settings(v27_page); v27_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v27_page.wait_for_timeout(160)
            v27_page.click('[data-testid="lang-option-ko"]'); v27_page.wait_for_timeout(240)
            v27_page.click('[data-testid="nav-shop"]'); v27_page.wait_for_timeout(280)

            # 10) 타 플랫폼 카드 무영향 — 포털·새빵·풀마켓·타임픽·모노옷장·직구포트·백화점
            portal_probe = v27_page.evaluate("""() => {
                const g = document.querySelector('[data-testid="product-grid"]');
                const cards = Array.from(g.querySelectorAll('[data-testid="product-card"]:not([data-ad])'));
                const elec = cards.find(c => c.dataset.id.startsWith('elec'));
                return {cards: cards.length, cols: getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length,
                    withTitle: cards.filter(c => c.querySelector('.card-title') && c.querySelector('.price')).length,
                    elecHasText: elec ? elec.innerText.trim().length > 0 : false, ads: g.querySelectorAll('[data-testid="ad-card"]').length};
            }""")
            check(portal_probe['cards'] >= 129 and portal_probe['cols'] == 2 and portal_probe['withTitle'] == portal_probe['cards'] and portal_probe['elecHasText'] and portal_probe['ads'] == 4,
                  f"v27: 메인 포털 피드는 무영향 — 2열 카드 {portal_probe['cards']}종 전부 상품명·가격 유지(번개전자 상품 카드 포함) · 인피드 광고 {portal_probe['ads']}개")

            other_malls = [('coupbang', '.dawn-card', 'dawn-list', 1, '1열 가로형 새벽 리스트'),
                           ('nava', '.store-card', 'store-grid', 2, '스토어형 2열 카드'),
                           ('12st', '.timedeal-card', 'timedeal-list', 2, '긴급 타임딜 2열 카드'),
                           ('otsinsa', '.lookbook-card', 'lookbook-grid', 2, '패션 룩북 2열 카드'),
                           ('alibana', '.ali-tile', 'ali-tile-grid', 3, '3열 콤팩트 타일')]
            for pid, sel, layout, cols, label in other_malls:
                open_platform(v27_page, pid)
                v27_page.wait_for_timeout(260)
                op = v27_page.evaluate("""([sel, layout, cols]) => {
                    const list = document.querySelector('[data-testid="product-list"]');
                    const cards = Array.from(list.querySelectorAll(sel));
                    return {layout: list.dataset.layout, cols: getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length,
                        cards: cards.length, textCards: cards.filter(c => c.querySelector('.card-title') && c.querySelector('.price') && c.querySelector('.card-price-stack') && c.innerText.trim() !== '').length,
                        lcCards: list.querySelectorAll('.lc-card').length};
                }""", [sel, layout, cols])
                check(op['layout'] == layout and op['cols'] == cols and op['cards'] >= 10 and op['textCards'] == op['cards'] and op['lcCards'] == 0,
                      f"v27: {pid}({label}) 카드 레이아웃·텍스트 무영향 — data-layout={op['layout']} · {op['cols']}열 · {op['cards']}종 전부 상품명·가격 표시")

            open_platform(v27_page, 'nava')
            v27_page.wait_for_timeout(240)
            v27_leak = v27_page.evaluate("""() => { const c = Array.from(document.querySelectorAll('[data-testid="product-list"] [data-testid="product-card"]')).find(x => x.dataset.id.startsWith('elec')); return c ? {id: c.dataset.id, text: c.innerText.trim().length, hasPrice: !!c.querySelector('.price'), lcCard: c.classList.contains('lc-card')} : null; }""")
            check(v27_leak is not None and v27_leak['text'] > 0 and v27_leak['hasPrice'] and not v27_leak['lcCard'],
                  f"v27: 번개전자 공유 상품도 풀마켓 카드에서는 기존처럼 상품명·가격 표시(변경은 번개전자 몰 전용): {v27_leak}")

            v27_page.locator('[data-testid="back-to-portal"]').click(); v27_page.wait_for_timeout(260)
            v27_page.locator('[data-testid="top-tab-dept"]').click(); v27_page.wait_for_timeout(380)
            dept_probe = v27_page.evaluate("""() => { const cards = Array.from(document.querySelectorAll('[data-testid="luxury-card"]')); return {cards: cards.length, textCards: cards.filter(c => c.querySelector('.lux-price') && c.innerText.trim() !== '').length}; }""")
            check(dept_probe['cards'] == 26 and dept_probe['textCards'] == 26,
                  f"v27: 백화점 럭셔리 카드 무영향 — 26종 전부 기존 가격·텍스트 유지: {dept_probe}")
            check(not v27_err, f'v27 컨텍스트 콘솔/페이지 에러 0건: {v27_err[:2]}')
            v27_ctx.close()

        # ------------------------------------------------------------
        # v30: 한 호출(최대 300초)을 넘기지 않도록 v29·v30 블록 전에 체크포인트를 저장하고 종료합니다.
        if os.environ.get('IS_TEST_CHECKPOINT_V29') == '1':
            ctx.storage_state(path=_split_state)
            with open(_split_state + '.meta.json', 'w', encoding='utf-8') as _mf:
                json.dump({'results': results, 'shots_to_verify': shots_to_verify, 'console_errors': console_errors,
                           'page_errors': page_errors, 'failed_requests': failed_requests, 'requested_urls': requested_urls,
                           'sw_info_part1': _meta.get('sw_info_part1') if '_meta' in locals() else None}, _mf, ensure_ascii=False)
            print(f'\n[SPLIT] part 2a 완료: {len(results)} checks · state → {_split_state}', flush=True)
            ctx.close()
            browser.close()
            httpd.shutdown()
            httpd.server_close()
            return

        print('\n[16j] v29: 배송 이동 건너뛰기 → 보상형 광고 시청 전환 · 배송지 [주소 찾기] → Daum 우편번호 팝업 시트 · 주소 중복 토큰 제거')
        v29_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        mock_daum(v29_ctx)
        seed_balance(v29_ctx)
        v29_err = []
        v29_page = v29_ctx.new_page()
        v29_page.on('pageerror', lambda e: v29_err.append(f'pageerror: {e}'))
        v29_page.on('console', lambda m: v29_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v29_page.goto(base_url, wait_until='load')
        v29_page.wait_for_selector('#addr-layer.active [data-testid="address-modal"]', timeout=8000)
        v29_page.wait_for_timeout(360)
        check(v29_page.locator('#job-layer, [data-testid="job-modal"]').count() == 0
              and v29_page.locator('#addr-layer.active [data-testid="address-modal"]').count() == 1
              and v29_page.get_attribute('[data-testid="address-modal"]', 'data-mode') == 'onboarding',
              'v29/v30: 첫 실행 배송지 등록 모달 — 자유 직업 선택 없이 단순 [주소 찾기] 버튼 온보딩')

        # 1) 소스: Daum 스크립트 지연 로드 · 다크 theme 옵션 · 중복 토큰 제거 · 기존 검색 UI 제거 · sw is-cache-v29
        v29_src = v29_page.evaluate("""async () => {
            const ap = (await Promise.all((await (await fetch('src/modules.json')).json()).loadOrder.map((f) => fetch(f).then((r) => r.text())))).join(String.fromCharCode(10));
            const ih = await (await fetch('i18n.js')).text();
            const sw = await (await fetch('sw.js')).text();
            return {hasDaumUrl: /t1\\.daumcdn\\.net\\/mapjsapi\\/bundle\\/postcode\\/prod\\/postcode\\.v2\\.js/.test(ap),
                    onDemand: /function ensureDaumPostcode/.test(ap) && /function openDaumSearch/.test(ap) && /function handleDaumComplete/.test(ap),
                    hasTheme: /bgColor: '#141b29'/.test(ap) && /searchBgColor: '#0b0e14'/.test(ap) && /contentBgColor: '#141b29'/.test(ap) && /pageBgColor: '#0b0e14'/.test(ap) && /postcodeTextColor: '#ff6b81'/.test(ap) && /emphTextColor: '#38bdf8'/.test(ap) && /outlineColor: '#283244'/.test(ap),
                    oldSearch: /searchAddressUnified|address-search-input|address-quick-chip|ADDRESS_QUICK_QUERIES/.test(ap) || /address\\.searchPlaceholder/.test(ih),
                    dedupe: /dedupeAddressTokens/.test(ap),
                    hasCache: /const CACHE_NAME = 'is-cache-v39'/.test(sw),
                    appVersion: /const APP_VERSION = 'v39'/.test(ih) && /const CACHE_VERSION = 'is-cache-v39'/.test(ih)};
        }""")
        check(v29_src['hasDaumUrl'] and v29_src['onDemand'] and v29_src['hasTheme'] and not v29_src['oldSearch']
              and v29_src['dedupe'] and v29_src['hasCache'] and v29_src['appVersion'],
              f"v29/v30: 소스 — Daum Postcode 지연 로드·다크 theme 옵션·중복 토큰 제거 · 기존 Nominatim 검색 UI 코드 제거 · sw is-cache-v39/i18n v38: {v29_src}")

        # 2) 주소 중복 토큰 제거 헬퍼 — '서울특별시 종로구 종로구' → '서울특별시 종로구'
        v29_dedupe = v29_page.evaluate("""() => {
            const H = IS.addressHelpers;
            const cand = H.nominatimToCandidate({lat: '37.5735', lon: '126.979', type: 'administrative', name: '종로구', address: {borough: '종로구', city: '서울특별시'}}, '종로구', {mode: 'geocode'});
            const cand2 = H.nominatimToCandidate({lat: '37.5735', lon: '126.979', type: 'administrative', name: '종로구', address: {borough: '종로구', city: '서울특별시'}}, '종로구', {mode: 'geocode'});
            return {d1: H.dedupeAddressTokens(['서울특별시 종로구', '종로구']),
                    d2: H.dedupeAddressTokens('서울특별시 종로구 종로구 종로 1'),
                    d3: H.dedupeAddressTokens(['서울특별시', '종로구', '종로구', '삼청동']),
                    candRoad: cand ? cand.roadAddress : '', candSigungu: cand ? cand.sigungu : '',
                    url: H.DAUM_POSTCODE_SCRIPT_URL};
        }""")
        check(v29_dedupe['d1'] == '서울특별시 종로구' and v29_dedupe['d2'] == '서울특별시 종로구 종로 1' and v29_dedupe['d3'] == '서울특별시 종로구 삼청동'
              and v29_dedupe['candRoad'] == '서울특별시 종로구' and v29_dedupe['candSigungu'] == '종로구'
              and v29_dedupe['url'] == 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js',
              f"v29: 주소 토큰 연속 중복 제거 — '서울특별시 종로구 종로구' → '{v29_dedupe['d1']}' · Nominatim 포매팅 '{v29_dedupe['candRoad']}' · Daum 스크립트 URL")

        # 3) 모달 기본 화면 — 검색 입력창/빠른 칩/상시 Daum iframe 0 · [주소 찾기] 버튼 하나 · 미등록 안내 · 저장 비활성
        v29_default = v29_page.evaluate("""() => ({
            iframes: document.querySelectorAll('#addr-layer iframe').length,
            searchInput: !!document.querySelector('[data-testid="address-search-input"]'),
            quick: document.querySelectorAll('[data-testid="address-quick-chip"]').length,
            daumScript: !!document.querySelector('#daum-postcode-script'),
            daumGlobal: typeof window.daum !== 'undefined',
            findBtn: document.querySelectorAll('[data-testid="address-find-btn"]').length,
            findText: document.querySelector('[data-testid="address-find-btn"]').innerText.trim(),
            empty: (document.querySelector('[data-testid="address-empty"]') || {innerText: ''}).innerText.trim(),
            saveDisabled: document.querySelector('[data-testid="address-save-btn"]').disabled
        })""")
        check(v29_default['iframes'] == 0 and not v29_default['searchInput'] and v29_default['quick'] == 0
              and not v29_default['daumScript'] and not v29_default['daumGlobal']
              and v29_default['findBtn'] == 1 and '주소 찾기' in v29_default['findText']
              and '아직 선택한 주소가 없어요' in v29_default['empty'] and v29_default['saveDisabled'],
              f"v29: 배송지 모달 기본 화면 단순화 — [주소 찾기] 버튼 1개·검색창/칩/상시 iframe 0·미등록 안내·저장 비활성: {v29_default}")

        # 4) 다크 모드 + 단일 [주소 찾기] 버튼 화면 (스크린샷 105)
        v29_page.click('[data-testid="address-skip-btn"]'); layer_closed(v29_page, 'addr-layer'); v29_page.wait_for_timeout(240)
        open_my_settings(v29_page); v29_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000); v29_page.wait_for_timeout(280)
        v29_page.click('[data-testid="theme-option-dark"]'); v29_page.wait_for_timeout(300)
        v29_page.click('[data-testid="settings-address-edit-btn"]')
        v29_page.wait_for_selector('#addr-layer.active [data-testid="address-modal"]', timeout=4000); v29_page.wait_for_timeout(320)
        v29_dark = v29_page.evaluate("""() => {
            const modal = document.querySelector('.addr-modal');
            const fields = document.querySelector('.addr-address-fields');
            const btn = document.querySelector('[data-testid="address-find-btn"]');
            const body = document.querySelector('.addr-body');
            return {theme: document.documentElement.dataset.theme, modalBg: getComputedStyle(modal).backgroundColor,
                    fieldsBg: getComputedStyle(fields).backgroundColor, btnBg: getComputedStyle(btn).backgroundImage,
                    btnColor: getComputedStyle(btn).color, btnH: Math.round(btn.getBoundingClientRect().height),
                    overflow: body.scrollWidth - body.clientWidth,
                    findText: btn.innerText.trim(), iframes: document.querySelectorAll('#addr-layer iframe').length,
                    readonly: document.querySelectorAll('.addr-readonly').length,
                    saveText: document.querySelector('[data-testid="address-save-btn"]').innerText.trim()};
        }""")
        check(v29_dark['theme'] == 'dark' and v29_dark['modalBg'] == 'rgb(19, 25, 35)' and v29_dark['fieldsBg'] == 'rgb(26, 33, 48)'
              and 'gradient' in v29_dark['btnBg'] and v29_dark['btnColor'] == 'rgb(255, 255, 255)' and v29_dark['btnH'] >= 40
              and v29_dark['overflow'] <= 1 and v29_dark['findText'] == '🔎 주소 찾기' and v29_dark['iframes'] == 0
              and '이 배송지로 저장' in v29_dark['saveText'],
              f"v29 다크: 단일 [주소 찾기] 버튼 화면 — 모달 {v29_dark['modalBg']} · 주소 칸 {v29_dark['fieldsBg']} · CTA {v29_dark['btnH']}px · 가로 넘침 {v29_dark['overflow']}px · iframe {v29_dark['iframes']} · 저장 버튼 '{v29_dark['saveText']}'")
        wait_toasts_clear(v29_page); v29_page.wait_for_timeout(160)
        shot105 = os.path.join(SHOTS, '105-v29-address-button-dark.png')
        v29_page.screenshot(path=shot105); shots_to_verify.append(shot105)

        # 5) [주소 찾기] → Daum 우편번호 팝업 시트(다크 theme 옵션) — 스크린샷 106
        v29_page.click('[data-testid="address-find-btn"]')
        v29_page.wait_for_selector('#daum-layer.active [data-testid="daum-sheet"]', timeout=4000); v29_page.wait_for_timeout(240)
        v29_sheet = v29_page.evaluate("""() => {
            const sheet = document.querySelector('[data-testid="daum-sheet"]');
            const head = document.querySelector('.daum-head');
            const opts = window.__lastDaumOptions || {};
            const t = opts.theme || null;
            return {layerActive: !!document.querySelector('#daum-layer.active'), sheetTheme: sheet.dataset.theme,
                    sheetBg: getComputedStyle(sheet).backgroundColor, headBg: getComputedStyle(head).backgroundColor,
                    embedded: !!document.querySelector('#daum-postcode-container [data-testid="mock-daum-embed"]'),
                    theme: t, kill: !!document.querySelector('[data-testid="daum-close-btn"]'),
                    title: document.querySelector('[data-testid="daum-sheet-title"]').innerText.trim(),
                    scriptLoaded: !!document.querySelector('#daum-postcode-script'),
                    scriptSrc: (document.querySelector('#daum-postcode-script') || {src: ''}).src};
        }""")
        v29_theme = v29_sheet['theme'] or {}
        check(v29_sheet['layerActive'] and v29_sheet['sheetTheme'] == 'dark' and v29_sheet['sheetBg'] == 'rgb(20, 27, 41)'
              and v29_sheet['headBg'] == 'rgb(20, 27, 41)' and v29_sheet['embedded'] and v29_sheet['kill']
              and v29_sheet['title'] == '주소 찾기' and v29_sheet['scriptLoaded']
              and v29_sheet['scriptSrc'].endswith('/postcode.v2.js')
              and v29_theme.get('bgColor') == '#141b29' and v29_theme.get('searchBgColor') == '#0b0e14'
              and v29_theme.get('contentBgColor') == '#141b29' and v29_theme.get('pageBgColor') == '#0b0e14'
              and v29_theme.get('textColor') == '#f1f5f9' and v29_theme.get('queryTextColor') == '#f1f5f9'
              and v29_theme.get('postcodeTextColor') == '#ff6b81' and v29_theme.get('emphTextColor') == '#38bdf8'
              and v29_theme.get('outlineColor') == '#283244',
              f"v29 다크: [주소 찾기] → Daum 우편번호 팝업 시트 — 시트 {v29_sheet['sheetBg']} · 헤더 {v29_sheet['headBg']} · theme 옵션 {v29_theme} · 닫기 × · 지연 로드 스크립트")
        wait_toasts_clear(v29_page); v29_page.wait_for_timeout(160)
        shot106 = os.path.join(SHOTS, '106-v29-daum-sheet-dark.png')
        v29_page.screenshot(path=shot106); shots_to_verify.append(shot106)

        # 6) 시트 닫기 × → 주소 미선택 유지 → 다시 열어 oncomplete(중복 토큰 포함) → 중복 제거·자동 닫힘·우편번호/지번/좌표/미니맵
        v29_page.click('[data-testid="daum-close-btn"]'); layer_closed(v29_page, 'daum-layer'); v29_page.wait_for_timeout(260)
        check(v29_page.locator('#daum-layer.active').count() == 0 and v29_page.locator('[data-testid="address-empty"]').count() == 1
              and v29_page.locator('[data-testid="address-selected-road"]').count() == 0,
              'v29: Daum 시트 닫기(×) → 주소 미선택 상태 유지')
        v29_page.click('[data-testid="address-find-btn"]')
        complete_daum(v29_page, {'zonecode': '03154', 'roadAddress': '서울특별시 종로구 종로구 종로 1', 'jibunAddress': '서울특별시 종로구 종로1가 1', 'sido': '서울특별시', 'sigungu': '종로구'})
        v29_page.wait_for_timeout(300)
        check(v29_page.locator('#daum-layer.active').count() == 0,
              'v29: Daum 우편번호 oncomplete → 시트 자동 닫힘')
        v29_page.wait_for_function("() => { const e = document.querySelector('[data-testid=\"address-geocode-status\"]'); return e && e.dataset.status === 'ok'; }", timeout=15000)
        v29_page.wait_for_timeout(320)
        v29_sel = v29_page.evaluate("""() => ({
            road: document.querySelector('[data-testid="address-selected-road"]').value,
            zone: document.querySelector('[data-testid="address-selected-zone"]').value,
            jibun: (document.querySelector('[data-testid="address-selected-jibun"]') || {innerText: ''}).innerText.trim(),
            detail: !!document.querySelector('[data-testid="address-detail-input"]'),
            map: !!document.querySelector('#addr-preview-map.leaflet-container'),
            marker: document.querySelectorAll('#addr-preview-map .leaflet-marker-icon').length,
            geo: document.querySelector('[data-testid="address-geocode-status"]').innerText.trim(),
            geoStatus: document.querySelector('[data-testid="address-geocode-status"]').dataset.status,
            saveDisabled: document.querySelector('[data-testid="address-save-btn"]').disabled,
            boxRoad: document.querySelector('[data-testid="address-selected-card"]').dataset.road
        })""")
        check(v29_sel['road'] == '서울특별시 종로구 종로 1' and '종로구 종로구' not in v29_sel['road']
              and v29_sel['zone'] == '우편번호 03154' and '지번' in v29_sel['jibun'] and v29_sel['detail']
              and v29_sel['map'] and v29_sel['marker'] == 1 and v29_sel['geoStatus'] == 'ok'
              and 'OpenStreetMap 좌표 확인 완료' in v29_sel['geo'] and not v29_sel['saveDisabled']
              and v29_sel['boxRoad'] == '서울특별시 종로구 종로 1',
              f"v29: oncomplete 즉시 반영 — 도로명 '{v29_sel['road']}'(중복 토큰 제거) · {v29_sel['zone']} · 상세주소 입력란 · 미니 지도 핀 {v29_sel['marker']}개 · {v29_sel['geo']}")

        # 7) 상세주소 입력 + [이 배송지로 저장] → localStorage shippingAddress · 새로고침 유지
        v29_page.fill('[data-testid="address-detail-input"]', '101동 1203호'); v29_page.wait_for_timeout(220)
        v29_page.click('[data-testid="address-save-btn"]'); v29_page.wait_for_timeout(560)
        v29_saved = read_saved(v29_page)['shippingAddress']
        check(v29_page.locator('#addr-layer.active').count() == 0
              and v29_saved['roadAddress'] == '서울특별시 종로구 종로 1' and v29_saved['detailAddress'] == '101동 1203호'
              and v29_saved['zonecode'] == '03154' and v29_saved['sido'] == '서울특별시' and v29_saved['sigungu'] == '종로구'
              and v29_saved['jibunAddress'] == '서울특별시 종로구 종로1가 1'
              and abs(v29_saved['lat'] - 37.57) < 0.03 and abs(v29_saved['lng'] - 126.98) < 0.05,
              f"v29: [이 배송지로 저장] → localStorage.shippingAddress — {v29_saved['roadAddress']} {v29_saved['detailAddress']} ({v29_saved['zonecode']}) · 좌표 {v29_saved['lat']},{v29_saved['lng']}")

        # 8) 라이트 모드 — 저장 주소 프리필 + [주소 찾기] 시트 라이트(theme 없음)
        v29_page.click('[data-testid="theme-option-light"]'); v29_page.wait_for_timeout(300)
        v29_page.click('[data-testid="settings-address-edit-btn"]')
        v29_page.wait_for_selector('#addr-layer.active [data-testid="address-modal"]', timeout=4000); v29_page.wait_for_timeout(320)
        v29_light = v29_page.evaluate("""() => {
            const modal = document.querySelector('.addr-modal');
            const fields = document.querySelector('.addr-address-fields');
            return {theme: document.documentElement.dataset.theme, modalBg: getComputedStyle(modal).backgroundColor,
                    fieldsBg: getComputedStyle(fields).backgroundColor,
                    road: document.querySelector('[data-testid="address-selected-road"]').value,
                    detail: document.querySelector('[data-testid="address-detail-input"]').value};
        }""")
        v29_page.click('[data-testid="address-find-btn"]')
        v29_page.wait_for_selector('#daum-layer.active [data-testid="daum-sheet"]', timeout=4000); v29_page.wait_for_timeout(220)
        v29_light_sheet = v29_page.evaluate("""() => {
            const sheet = document.querySelector('[data-testid="daum-sheet"]');
            const opts = window.__lastDaumOptions || {};
            return {sheetTheme: sheet.dataset.theme, hasTheme: ('theme' in opts) && !!opts.theme,
                    themeVal: opts.theme === undefined ? 'undefined' : String(opts.theme),
                    sheetBg: getComputedStyle(sheet).backgroundColor,
                    headBg: getComputedStyle(document.querySelector('.daum-head')).backgroundColor};
        }""")
        check(v29_light['theme'] == 'light' and v29_light['modalBg'] == 'rgb(255, 255, 255)' and v29_light['fieldsBg'] == 'rgb(248, 250, 252)'
              and v29_light['road'] == '서울특별시 종로구 종로 1' and v29_light['detail'] == '101동 1203호'
              and v29_light_sheet['sheetTheme'] == 'light' and not v29_light_sheet['hasTheme'] and v29_light_sheet['themeVal'] == 'undefined'
              and v29_light_sheet['sheetBg'] == 'rgb(255, 255, 255)' and v29_light_sheet['headBg'] == 'rgb(255, 255, 255)',
              f"v29 라이트: 저장 주소 프리필('{v29_light['road']}' {v29_light['detail']}) · 모달 {v29_light['modalBg']}/주소 칸 {v29_light['fieldsBg']} · Daum 시트 {v29_light_sheet['sheetBg']} · theme 옵션 {v29_light_sheet['themeVal']}")
        v29_page.click('[data-testid="daum-close-btn"]'); layer_closed(v29_page, 'daum-layer'); v29_page.wait_for_timeout(220)
        v29_page.click('[data-testid="address-close-btn"]'); layer_closed(v29_page, 'addr-layer'); v29_page.wait_for_timeout(240)

        # 9) 배송 추적 '다음 구간 (광고)' — 버튼 문구·광고 모달·즉시 미이동·중도 닫기 유지·시청 완료 이동·잔액 0원 변동 (스크린샷 103·104)
        v29_page.click('[data-testid="theme-option-dark"]'); v29_page.wait_for_timeout(280)
        v29_page.locator('[data-testid="nav-shop"]').click(); v29_page.wait_for_timeout(340)
        v29_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
        v29_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000); v29_page.wait_for_timeout(240)
        v29_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="nava"]').click(); v29_page.wait_for_timeout(220)
        v29_page.click('#detail-layer.active [data-testid="checkout-btn"]')
        v29_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000); v29_page.wait_for_timeout(260)
        v29_page.click('[data-testid="pay-confirm-btn"]'); v29_page.wait_for_selector('[data-testid="pay-success"]', timeout=5000); v29_page.wait_for_timeout(260)
        v29_page.click('[data-testid="pay-track-btn"]'); v29_page.wait_for_timeout(340)
        if v29_page.locator('#interstitial-layer.active').count() > 0:
            v29_page.click('[data-testid="interstitial-close"]'); v29_page.wait_for_timeout(200)
        v29_page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
        v29_page.wait_for_timeout(700)
        v29_page.locator('[data-testid="track-next-btn"]').scroll_into_view_if_needed(); v29_page.wait_for_timeout(200)
        v29_btn = v29_page.evaluate("""() => {
            const b = document.querySelector('[data-testid="track-next-btn"]');
            const n = document.querySelector('[data-testid="track-next-note"]');
            const txt = b.innerText + (n ? n.innerText : '');
            return {text: b.innerText.trim(), ad: b.dataset.ad, price: b.dataset.price || '', disabled: b.disabled,
                    hint: n ? n.innerText.trim() : '', bg: getComputedStyle(b).backgroundImage,
                    has500: txt.includes('500') || txt.includes('원')};
        }""")
        check(v29_btn['text'] == '🎬 다음 구간 (광고) →' and v29_btn['ad'] == 'rewarded' and v29_btn['price'] == ''
              and not v29_btn['disabled'] and v29_btn['hint'] == '🎬 보상형 광고 시청 후 다음 구간으로 이동'
              and not v29_btn['has500'] and 'gradient' in v29_btn['bg'],
              f"v29: '다음 구간' 버튼 — '{v29_btn['text']}' · 안내 '{v29_btn['hint']}' · data-ad={v29_btn['ad']} · 500원 문구 제거")
        wait_toasts_clear(v29_page); v29_page.wait_for_timeout(160)
        shot103 = os.path.join(SHOTS, '103-v29-delivery-ad-skip-btn.png')
        v29_page.screenshot(path=shot103); shots_to_verify.append(shot103)

        v29_before = read_saved(v29_page)
        v29_bal0 = v29_before['balance']; v29_spent0 = v29_before['spentThisMonth']; v29_hist0 = len(v29_before['walletHistory'])
        v29_prog0 = v29_before['orders'][0]['delivery']['progress']
        v29_leg0 = v29_page.inner_text('[data-testid="track-leg-pos"]')
        v29_page.click('[data-testid="track-next-btn"]')
        v29_page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"][data-kind="skip-leg"]', timeout=4000)
        v29_page.wait_for_timeout(260)
        v29_modal = v29_page.evaluate("""() => {
            const m = document.querySelector('[data-testid="reward-player-modal"]');
            const badge = m.querySelector('[data-testid="reward-ad-badge"]');
            return {kind: m.dataset.kind, dur: m.dataset.durationMs, badge: badge.textContent.trim(),
                    badgeFont: parseFloat(getComputedStyle(badge).fontSize),
                    countdown: m.querySelector('[data-testid="reward-countdown"]').textContent.trim(),
                    bar: parseFloat(m.querySelector('[data-testid="reward-progress-bar"]').style.width),
                    notice: m.querySelector('[data-testid="reward-notice"]').textContent.trim(),
                    reward: m.querySelector('[data-testid="reward-reward-line"]').textContent.trim(),
                    cancel: m.querySelector('[data-testid="reward-cancel-btn"]').textContent.trim()};
        }""")
        v29_mid = read_saved(v29_page)
        check(v29_modal['kind'] == 'skip-leg' and v29_modal['dur'] == '5000' and v29_modal['badge'] == 'AD' and v29_modal['badgeFont'] >= 15
              and v29_modal['countdown'] in ('4', '5') and 0 <= v29_modal['bar'] < 100
              and v29_modal['notice'] == '시청 완료 시 앱 내 가상 혜택만 지급 · 자발적 선택 · 중단 시 보상 없음'
              and '보상형 광고 시청 후 다음 구간으로 이동' in v29_modal['reward'] and v29_modal['cancel'] == '중단하고 닫기'
              and abs(v29_mid['orders'][0]['delivery']['progress'] - v29_prog0) < 0.002
              and v29_page.inner_text('[data-testid="track-leg-pos"]') == v29_leg0
              and v29_mid['balance'] == v29_bal0 and len(v29_mid['walletHistory']) == v29_hist0,
              f"v29: '다음 구간' 클릭 → 즉시 이동 없이 보상형 광고 모달(kind=skip-leg·5초 카운트다운 '{v29_modal['countdown']}'·진행바 {v29_modal['bar']}%) · 안내 '{v29_modal['reward']}'")
        wait_toasts_clear(v29_page); v29_page.wait_for_timeout(140)
        shot104 = os.path.join(SHOTS, '104-v29-delivery-ad-modal.png')
        v29_page.screenshot(path=shot104); shots_to_verify.append(shot104)

        v29_page.click('[data-testid="reward-cancel-btn"]'); layer_closed(v29_page, 'reward-layer'); v29_page.wait_for_timeout(260)
        v29_after_cancel = read_saved(v29_page)
        v29_cancel_toast = ' '.join(v29_page.locator('#toast-root .toast').all_inner_texts())
        v29_cancel_delta = abs(v29_after_cancel['orders'][0]['delivery']['progress'] - v29_prog0)
        check(v29_cancel_delta < 0.006
              and v29_page.inner_text('[data-testid="track-leg-pos"]') == v29_leg0
              and v29_after_cancel['balance'] == v29_bal0 and len(v29_after_cancel['walletHistory']) == v29_hist0
              and '광고를 중단해' in v29_cancel_toast,
              f"v29: 광고 중도 닫기(중단) → 다음 구간으로 이동하지 않음(구간 {v29_leg0} 유지·진행률 변화 {v29_cancel_delta:.4f}) · 잔액 {v29_after_cancel['balance']:,}원 유지 · 토스트 '{v29_cancel_toast[:40]}'")

        wait_toasts_clear(v29_page)
        v29_prog_before = v29_after_cancel['orders'][0]['delivery']['progress']
        v29_page.click('[data-testid="track-next-btn"]')
        v29_page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"][data-kind="skip-leg"]', timeout=4000)
        v29_page.wait_for_function("() => !document.querySelector('#reward-layer').classList.contains('active')", timeout=9000)
        v29_page.wait_for_timeout(320)
        v29_after_ad = read_saved(v29_page)
        v29_ad_toast = ' '.join(v29_page.locator('#toast-root .toast').all_inner_texts())
        v29_prog_after = v29_after_ad['orders'][0]['delivery']['progress']
        check(v29_prog_after > v29_prog_before + 0.02
              and v29_after_ad['balance'] == v29_bal0 and v29_after_ad['spentThisMonth'] == v29_spent0
              and len(v29_after_ad['walletHistory']) == v29_hist0
              and '🎬 광고 시청 완료 · 다음 구간으로 이동했어요' in v29_ad_toast,
              f"v29: 5초 광고 시청 완료 → 상상페이 잔액 0원 변동({v29_bal0:,} → {v29_after_ad['balance']:,})·거래내역 추가 0건으로 다음 구간 이동(진행률 {v29_prog_before:.3f} → {v29_prog_after:.3f}) · 토스트 '{v29_ad_toast[:50]}'")

        for _ in range(8):
            if v29_page.locator('[data-testid="track-next-btn"]').is_disabled():
                break
            skip_leg_via_ad(v29_page)
        v29_done = v29_page.evaluate("""() => { const b = document.querySelector('[data-testid="track-next-btn"]'); const n = document.querySelector('[data-testid="track-next-note"]'); return {text: b.innerText.trim(), disabled: b.disabled, done: b.dataset.done, pct: document.querySelector('[data-testid="track-progress-pct"]').innerText.trim(), note: n ? n.innerText.trim() : ''}; }""")
        check(v29_done['disabled'] and v29_done['done'] == 'true' and v29_done['text'] == '🏠 배송 완료' and v29_done['pct'] == '100%' and v29_done['note'] == '',
              f"v29: 배송 완료(100%) → '다음 구간' 버튼 비활성 유지({v29_done['text']!r} · disabled={v29_done['disabled']} · 진행률 {v29_done['pct']})")
        v29_page.click('.track-header [data-action="close-track"]'); layer_closed(v29_page, 'track-layer'); v29_page.wait_for_timeout(280)
        open_my_account(v29_page); v29_page.wait_for_timeout(360)
        v29_final = read_saved(v29_page)
        v29_skip_hist = [h for h in v29_final['walletHistory'] if h.get('type') == 'delivery-skip']
        v29_bal_txt = v29_page.inner_text('[data-testid="wallet-balance"]')
        check(v29_final['balance'] == v29_bal0 and v29_final['spentThisMonth'] == v29_spent0 and len(v29_skip_hist) == 0
              and v29_bal_txt == f'{v29_final["balance"]:,}원',
              f"v29: 광고 건너뛰기 반복 후에도 상상페이 잔액·지출 누계 변동 0 · delivery-skip 거래내역 추가 0건 (잔액 {v29_final['balance']:,}원)")

        # 10) 잔액 0원이어도 차단 없음 + 과거 delivery-skip 내역 표시 호환
        v29_page.evaluate("""() => {
            const k = 'imaginary-shopping-v1';
            const s = JSON.parse(localStorage.getItem(k));
            s.balance = 0;
            s.walletHistory.unshift({type: 'delivery-skip', label: '배송 구간 건너뛰기', amount: -500, balanceAfter: 0, at: Date.now() - 86400000});
            const d = s.orders[0].delivery;
            d.progress = 0; d.done = false; d.dwellIdx = 0; d.dwellLeft = 0; d.at = Date.now();
            localStorage.setItem(k, JSON.stringify(s));
        }""")
        v29_page.reload(wait_until='load'); v29_page.wait_for_timeout(560)
        open_my_orders(v29_page); v29_page.wait_for_selector('[data-testid="order-card"]', timeout=5000); v29_page.wait_for_timeout(280)
        v29_page.locator('[data-testid="track-btn"]').first.click()
        v29_page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000); v29_page.wait_for_timeout(620)
        v29_zero_disabled = v29_page.locator('[data-testid="track-next-btn"]').is_disabled()
        v29_zero_prog0 = read_saved(v29_page)['orders'][0]['delivery']['progress']
        check(not v29_zero_disabled and read_saved(v29_page)['balance'] == 0
              and v29_page.inner_text('[data-testid="track-next-btn"]').strip() == '🎬 다음 구간 (광고) →',
              'v29: 잔액 0원이어도 [🎬 다음 구간 (광고) →] 버튼 활성(잔액 부족 차단 제거)')
        skip_leg_via_ad(v29_page)
        v29_zero_after = read_saved(v29_page)
        check(v29_zero_after['orders'][0]['delivery']['progress'] > v29_zero_prog0 + 0.02 and v29_zero_after['balance'] == 0
              and len([h for h in v29_zero_after['walletHistory'] if h.get('type') == 'delivery-skip']) == 1,
              f"v29: 잔액 0원에서 광고 시청 완료 → 다음 구간 이동({v29_zero_prog0:.3f} → {v29_zero_after['orders'][0]['delivery']['progress']:.3f}) · 잔액 0원 유지")
        v29_page.click('.track-header [data-action="close-track"]'); layer_closed(v29_page, 'track-layer'); v29_page.wait_for_timeout(280)
        open_my_account(v29_page); v29_page.wait_for_timeout(360)
        v29_hist_row = v29_page.locator('[data-testid="wallet-history-item"][data-type="delivery-skip"]').first.inner_text().replace('\n', ' | ')
        check('배송 구간 건너뛰기' in v29_hist_row and '-500원' in v29_hist_row,
              f"v29: 과거 delivery-skip 거래내역 표시 호환(🚚 '배송 구간 건너뛰기 -500원'): {v29_hist_row[:90]}")

        # 11) 4개국어(ko/en/ja/es) — 광고 건너뛰기·주소 찾기 문구
        v29_i18n = v29_page.evaluate("""() => {
            const keys = ['address.find','address.findTitle','address.findPill','address.findHint','address.noneSelected','address.daumLoadFail','address.geocodeError','address.detailLabel','track.next','track.skipHint','track.skipToast','track.skipAdTitle','track.skipAdSponsor','track.skipAdReward','track.nextDone'];
            const out = {};
            for (const code of ['ko','en','ja','es']) { IS_I18N.setPref(code); out[code] = Object.fromEntries(keys.map(k => [k, IS_I18N.t(k)])); }
            IS_I18N.setPref('ko');
            return out;
        }""")
        v29_langs = ['ko', 'en', 'ja', 'es']
        check(all(all(v29_i18n[c][k] and not v29_i18n[c][k].startswith(('address.', 'track.')) for k in v29_i18n[c]) for c in v29_langs)
              and all(len({v29_i18n[c][k] for c in v29_langs}) == 4 for k in ('address.find', 'track.next', 'track.skipHint', 'track.skipToast', 'track.skipAdTitle', 'track.skipAdReward'))
              and v29_i18n['ko']['address.find'] == '주소 찾기' and v29_i18n['en']['address.find'] == 'Find address'
              and v29_i18n['ja']['address.find'] == '住所を探す' and v29_i18n['es']['address.find'] == 'Buscar dirección'
              and v29_i18n['ko']['track.next'] == '🎬 다음 구간 (광고) →' and v29_i18n['ko']['track.skipHint'] == '보상형 광고 시청 후 다음 구간으로 이동'
              and v29_i18n['ko']['track.skipToast'] == '🎬 광고 시청 완료 · 다음 구간으로 이동했어요'
              and all('500' not in v29_i18n[c][k] and '원' not in v29_i18n[c][k] for c in v29_langs for k in ('track.next', 'track.skipHint', 'track.skipToast', 'track.skipAdTitle', 'track.skipAdReward')),
              f"v29 4개국어 — 주소 찾기 {[v29_i18n[c]['address.find'] for c in v29_langs]} · 다음 구간 {[v29_i18n[c]['track.next'] for c in v29_langs]} · 토스트 {[v29_i18n[c]['track.skipToast'] for c in v29_langs]}")

        # 12) 차량 이동 속도 0.5배 추가 감속 확인 (v28 유지)
        v29_speed = v29_page.evaluate("""() => {
            const D = window.DELIVERY;
            return {move: D.MOVE_BASE_MS, legacy: D.LEGACY_BASE_MS, scale: D.SPEED_SCALE, scale28: D.SPEED_SCALE_V28,
                    expected: Math.round(D.LEGACY_BASE_MS / 0.025), v23: Math.round(D.LEGACY_BASE_MS / 0.05)};
        }""")
        check(v29_speed['move'] == 1200000 and v29_speed['v23'] == 600000 and v29_speed['move'] == v29_speed['v23'] * 2
              and v29_speed['expected'] == 1200000 and v29_speed['scale28'] == 0.025,
              f"v28/v29: MOVE_BASE_MS {v29_speed['v23']:,} → {v29_speed['move']:,}ms (전 구간 1x 이동 1,200초 · v23 대비 정확히 0.5배 속도 유지)")
        check(not v29_err, f'v29 컨텍스트 콘솔/페이지 에러 0건: {v29_err[:3]}')
        v29_ctx.close()

        # 13) 좌표 변환 실패 → 시·군·구 대표좌표 폴백 (Nominatim 빈 응답 컨텍스트)
        v29fb_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        mock_daum(v29fb_ctx)
        v29fb_ctx.route(re.compile(r'.*nominatim\.openstreetmap\.org.*'), lambda route: route.fulfill(status=200, content_type='application/json', body='[]'))
        v29fb_err = []
        v29fb_page = v29fb_ctx.new_page()
        v29fb_page.on('pageerror', lambda e: v29fb_err.append(f'pageerror: {e}'))
        v29fb_page.on('console', lambda m: v29fb_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v29fb_page.goto(base_url, wait_until='load')
        v29fb_page.wait_for_selector('#addr-layer.active [data-testid="address-modal"]', timeout=8000)
        v29fb_page.wait_for_timeout(360)
        v29fb_page.click('[data-testid="address-find-btn"]')
        complete_daum(v29fb_page, {'zonecode': '48058', 'roadAddress': '부산광역시 해운대구 해운대로 620', 'jibunAddress': '부산광역시 해운대구 우동 1408-1', 'sido': '부산광역시', 'sigungu': '해운대구'})
        v29fb_page.wait_for_function("() => { const e = document.querySelector('[data-testid=\"address-geocode-status\"]'); return e && e.dataset.status === 'fallback'; }", timeout=12000)
        v29fb_page.wait_for_timeout(320)
        v29fb = v29fb_page.evaluate("""() => {
            const e = document.querySelector('[data-testid="address-geocode-status"]');
            return {status: e.dataset.status, source: e.dataset.source, text: e.innerText.trim(),
                    coords: (document.querySelector('[data-testid="address-preview-coords"]') || {innerText: ''}).innerText.trim(),
                    marker: document.querySelectorAll('#addr-preview-map .leaflet-marker-icon').length,
                    saveDisabled: document.querySelector('[data-testid="address-save-btn"]').disabled};
        }""")
        check(v29fb['status'] == 'fallback' and v29fb['source'] == 'local' and '대표좌표' in v29fb['text']
              and '35.16310, 129.16380' in v29fb['coords'] and v29fb['marker'] == 1 and not v29fb['saveDisabled'],
              f"v29: Nominatim 좌표 변환 실패 → 해운대구 대표좌표 폴백({v29fb['coords']}) · 지도 핀 {v29fb['marker']}개 · 저장 활성 · '{v29fb['text'][:50]}'")
        check(not v29fb_err, f'v29 폴백 컨텍스트 콘솔/페이지 에러 0건: {v29fb_err[:3]}')
        v29fb_ctx.close()

        # ------------------------------------------------------------
        print('\n[16k] v30: 가상 출근·커리어 21단계 레벨업(출석 30점 승진) · 월급 한 달 1회 · 광고 야근 +5점만 · 주문내역 실시간 배송 추적 가독성 · SW 자동 갱신')
        v30_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v30_ctx)
        v30_err = []
        v30_page = v30_ctx.new_page()
        v30_page.on('pageerror', lambda e: v30_err.append(f'pageerror: {e}'))
        v30_page.on('console', lambda m: v30_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v30_page.goto(base_url, wait_until='load')
        wait_app_ready(v30_page)

        # 1) 소스 검증 — SW v30·즉시 갱신·자유 직업 선택/구버전 광고 월급 제거
        v30_src = v30_page.evaluate("""async () => {
            const ap = (await Promise.all((await (await fetch('src/modules.json')).json()).loadOrder.map((f) => fetch(f).then((r) => r.text())))).join(String.fromCharCode(10));
            const ih = await (await fetch('i18n.js')).text();
            const sw = await (await fetch('sw.js')).text();
            return {
                cacheV30: /const CACHE_NAME = 'is-cache-v39'/.test(sw),
                skipWaiting: /self\\.skipWaiting\\(\\)/.test(sw),
                claim: /self\\.clients\\.claim\\(\\)/.test(sw),
                skipMsg: /SKIP_WAITING/.test(sw),
                appUpdate: /reg\\.update\\(\\)/.test(ap) && /controllerchange/.test(ap) && /is-sw-reload-guard/.test(ap) && /updateViaCache/.test(ap),
                appV30: /const APP_VERSION = 'v39'/.test(ih) && /const CACHE_VERSION = 'is-cache-v39'/.test(ih),
                hasCareerKey: /CAREER_STORAGE_KEY = 'careerState'/.test(ap),
                noLegacyAdSalary: !/openRewardForWalletBonus|reward-wallet-bonus|wallet-bonus|야근 보너스/.test(ap),
                noJobSelect: !/renderJobModal|confirm-job|open-jobs|job-layer|job-option/.test(ap),
                noPaidSkip: !/500원/.test(ap) && !/skipLegPrice|trackSkipPrice|paidSkip/.test(ap),
                skipLegAd: /kind: 'skip-leg'/.test(ap),
                skipI18n: ['ko', 'en', 'ja', 'es'].every(c => { const d = IS_I18N; d.setPref(c); const s1 = d.t('track.next'); const s2 = d.t('track.skipHint'); return s1 && s2 && !/500/.test(s1 + s2); }),
                skipI18nKoAd: (() => { IS_I18N.setPref('ko'); return IS_I18N.t('track.next').includes('광고') && IS_I18N.t('track.skipHint').includes('보상형 광고'); })(),
            };
        }""")
        check(v30_src['cacheV30'] and v30_src['skipWaiting'] and v30_src['claim'] and v30_src['skipMsg'],
              f"v31: sw.js is-cache-v39 · self.skipWaiting() · clients.claim() · SKIP_WAITING 메시지: {v30_src}")
        check(v30_src['appUpdate'], 'v31: js/app.js 서비스 워커 자동 즉시 갱신 — register(updateViaCache:none) + reg.update() + controllerchange 1회 리로드 + sessionStorage 무한 리로드 가드')
        check(v30_src['appV30'] and v30_src['hasCareerKey'], 'v31: i18n APP_VERSION v38 / CACHE_VERSION is-cache-v39 · 커리어 별도 키 careerState')
        check(v30_src['noLegacyAdSalary'] and v30_src['noJobSelect'], 'v30: 구버전 광고 월급(야근 보너스 +500,000원) 완전 제거 · 자유 직업 선택(직업 모달·open-jobs·job-layer) 코드 제거')
        check(v30_src['noPaidSkip'] and v30_src['skipLegAd'] and v30_src['skipI18n'] and v30_src['skipI18nKoAd'],
              f"v30: 배송 추적 500원 차감 코드 0건 · 보상형 광고 건너뛰기(kind=skip-leg · 4개국어 '🎬 다음 구간 (광고) →' 문구) 유지: {[v30_src['noPaidSkip'], v30_src['skipLegAd'], v30_src['skipI18n'], v30_src['skipI18nKoAd']]}")

        # 2) CAREER_LADDER 21단계 · 월급 상승 공식 · 4개국어 명칭
        v30_ladder = v30_page.evaluate("""() => {
            const L = IS.CAREER_LADDER;
            const names = {};
            for (const c of ['ko', 'en', 'ja', 'es']) { IS_I18N.setPref(c); names[c] = L.map(e => IS_I18N.t(e.nameKey)); }
            IS_I18N.setPref('ko');
            return {
                len: L.length, ko: L.map(e => e.name), ids: L.map(e => e.id),
                salaries: L.map(e => e.salary), raises: L.map(e => e.raise), levels: L.map(e => e.level), names,
                formulaOk: L.every((e) => e.salary === e.net + (e.extra || 0) - e.rent),
                monotonic: L.every((e, i) => i === 0 || e.salary > L[i - 1].salary),
                raiseOk: L.every((e, i) => (i < L.length - 1 ? e.raise === L[i + 1].salary - e.salary : e.raise === 0)),
                assetLevels: L.filter(e => (e.extra || 0) > 0).map(e => e.level),
                rents: L.map(e => e.rent), nets: L.map(e => e.net), extras: L.map(e => e.extra || 0),
                pts: IS.CAREER_POINTS_PER_LEVEL, base: IS.CAREER_BASE_SALARY, max: IS.CAREER_MAX_LEVEL
            };
        }""")
        v30_expected_ladder = ['건설 막노동', '배달기사', '중소기업 공장노동자', '중소기업 비정규직', '중소기업 정규직', '좋소기업 비정규직', '좋소기업 정규직',
                               '대기업 비정규직', '대기업 정규직 인턴', '대기업 사원', '대기업 대리', '대기업 과장', '대기업 차장', '대기업 부장', '대기업 이사', '대기업 상무',
                               '대기업 전무', '대기업 부사장', '대기업 사장', '회장', '재벌']
        check(v30_ladder['len'] == 21 and v30_ladder['ko'] == v30_expected_ladder and v30_ladder['levels'] == list(range(1, 22)),
              f"v30: CAREER_LADDER 21단계 순서 고정(건설 막노동 → … → 회장 → 재벌): {v30_ladder['ko']}")
        check(v30_ladder['salaries'][:5] == [1650000, 1850000, 1950000, 2050000, 2200000]
              and v30_ladder['raises'][:4] == [200000, 100000, 100000, 150000] and v30_ladder['salaries'][-1] == 2000000000
              and v30_ladder['formulaOk'] and v30_ladder['monotonic'] and v30_ladder['raiseOk']
              and v30_ladder['assetLevels'] == [16, 17, 18, 19, 20, 21]
              and v30_ladder['pts'] == 30 and v30_ladder['max'] == 21,
              f"v34: 현실화 월급 — Lv.1 1,650,000 → Lv.2 1,850,000(+200,000) → Lv.3 1,950,000(+100,000) → Lv.4 2,050,000(+100,000) → Lv.5 2,200,000(+150,000) … Lv.21 {v30_ladder['salaries'][-1]:,}원 · 단조 증가 · 상위 직급(16~21) extra(배당·투자·임대) 반영 · salary=net+extra-rent")
        v30_i18n_jobs = v30_ladder['names']
        check(all(len(set(v30_i18n_jobs[c])) == 21 and all(x and x.strip() for x in v30_i18n_jobs[c]) for c in ('ko', 'en', 'ja', 'es'))
              and sum(1 for a, b in zip(v30_i18n_jobs['ko'], v30_i18n_jobs['en']) if a != b) == 21
              and sum(1 for a, b in zip(v30_i18n_jobs['ko'], v30_i18n_jobs['ja']) if a != b) == 21
              and sum(1 for a, b in zip(v30_i18n_jobs['ko'], v30_i18n_jobs['es']) if a != b) == 21,
              f"v30: 커리어 21단계 4개국어 명칭 완비 — en 예: {v30_i18n_jobs['en'][:3]} · ja: {v30_i18n_jobs['ja'][:3]} · es: {v30_i18n_jobs['es'][:3]}")
        v30_i18n_ui = v30_page.evaluate("""() => {
            const keys = ['career.kicker','career.overtimeBtn','career.monthlyBtn','career.adNote','career.levelUpToast','career.absenceToast','career.salaryBasis','career.salaryBasisHigh','career.payslipBasis','career.payslipBasisHigh'];
            const out = {};
            for (const c of ['ko', 'en', 'ja', 'es']) { IS_I18N.setPref(c); out[c] = Object.fromEntries(keys.map(k => [k, IS_I18N.t(k, { points: 5, amount: '50,000원', days: 2, deducted: 2, level: 2, name: 'x', salary: '100,000원' })])); }
            IS_I18N.setPref('ko');
            return out;
        }""")
        check(all(v30_i18n_ui[c]['career.overtimeBtn'] and v30_i18n_ui[c]['career.adNote'] and v30_i18n_ui[c]['career.kicker'] for c in ('ko', 'en', 'ja', 'es'))
              and '광고' in v30_i18n_ui['ko']['career.adNote'] and '월급' in v30_i18n_ui['ko']['career.adNote'] and '지급되지 않' in v30_i18n_ui['ko']['career.adNote'],
              f"v30: 커리어 UI 4개국어 — 광고는 점수만 지급 문구: {v30_i18n_ui['ko']['career.adNote']}")
        check(all(v30_i18n_ui[c]['career.salaryBasis'] and v30_i18n_ui[c]['career.salaryBasisHigh'] and v30_i18n_ui[c]['career.payslipBasisHigh'] for c in ('ko', 'en', 'ja', 'es'))
              and '세후' in v30_i18n_ui['ko']['career.salaryBasis'] and '월세 제외' in v30_i18n_ui['ko']['career.salaryBasis']
              and '배당' in v30_i18n_ui['ko']['career.salaryBasisHigh'] and '임대' in v30_i18n_ui['ko']['career.salaryBasisHigh']
              and v30_i18n_ui['en']['career.salaryBasis'] != v30_i18n_ui['ko']['career.salaryBasis'] and v30_i18n_ui['ja']['career.salaryBasis'] != v30_i18n_ui['ko']['career.salaryBasis'] and v30_i18n_ui['es']['career.salaryBasis'] != v30_i18n_ui['ko']['career.salaryBasis'],
              f"v34: 월급 기준 안내 문구 4개국어(세후·월세 제외 / 상위 직급 배당·투자·임대 포함) — ko: {v30_i18n_ui['ko']['career.salaryBasis']} / {v30_i18n_ui['ko']['career.salaryBasisHigh']}")

        # 3) 지갑 탭 상단 출근 카드 · 자유 직업 선택 제거 · 커리어 계급도 아코디언 (라이트)
        open_my_account(v30_page)
        v30_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30_page.wait_for_timeout(450)
        w30 = v30_page.evaluate("""() => {
            const q = (s) => document.querySelector(s);
            const card = q('[data-testid="career-card"]'), wcard = q('[data-testid="wallet-card"]');
            const cr = card.getBoundingClientRect(), wr = wcard.getBoundingClientRect();
            const fill = q('[data-testid="career-progress-fill"]');
            const fcs = getComputedStyle(fill);
            return {
                cardBeforeWallet: !!(card.compareDocumentPosition(wcard) & Node.DOCUMENT_POSITION_FOLLOWING) && cr.top < wr.top,
                level: q('[data-testid="career-level"]').innerText.trim(),
                name: q('[data-testid="career-name"]').innerText.trim(),
                salary: q('[data-testid="career-salary"]').innerText.trim(),
                salaryBasis: (q('[data-testid="career-salary-basis"]') || {innerText: ''}).innerText.trim(),
                basisNote: (q('[data-testid="career-basis-note"]') || {innerText: ''}).innerText.trim(),
                payslipNote: (q('[data-testid="career-payslip-note"]') || {innerText: ''}).innerText.trim(),
                next: q('[data-testid="career-next"]').innerText.trim(),
                score: q('[data-testid="career-score"]').innerText.trim(),
                streak: q('[data-testid="career-streak"]').innerText.trim(),
                today: q('[data-testid="career-today"]').innerText.trim(),
                workBtn: q('[data-testid="work-clock-in-btn"]').innerText.trim(),
                workDisabled: q('[data-testid="work-clock-in-btn"]').disabled,
                ovBtn: q('[data-testid="work-overtime-btn"]').innerText.trim(),
                adNote: q('[data-testid="career-ad-note"]').innerText.trim(),
                rules: q('[data-testid="career-rules"]').innerText.trim(),
                fillW: fill.getBoundingClientRect().width,
                barW: q('[data-testid="career-progress-bar"]').getBoundingClientRect().width,
                transitionDur: fcs.transitionDuration, transitionProp: fcs.transitionProperty, fillBg: fcs.backgroundImage,
                ladderCount: document.querySelectorAll('[data-testid="career-ladder-item"]').length,
                ladderVisible: q('[data-testid="career-ladder-item"]').getClientRects().length > 0,
                ladderNames: Array.from(document.querySelectorAll('[data-testid="career-ladder-item"] .cl-name')).map(e => e.innerText.trim()),
                ladderCur: (q('[data-testid="career-ladder-item"].current .cl-name') || {innerText: ''}).innerText.trim(),
                oldJobUI: document.querySelectorAll('[data-testid="change-job-btn"], [data-testid="job-option"], [data-testid="job-modal"], [data-testid="reward-bonus-btn"], [data-testid="reward-bonus-card"], [data-action="open-jobs"], [data-action="reward-wallet-bonus"]').length,
                legacyText: /야근 보너스|500,000원 받기|직업 바꾸기/.test(document.querySelector('[data-testid="wallet-screen"]').innerText),
                walletBalance: q('[data-testid="wallet-balance"]').innerText.trim(),
                netSalary: q('[data-testid="net-salary"]').innerText.trim(),
                deductItems: document.querySelectorAll('[data-testid="deduction-item"]').length,
                scrollTop: q('#main').scrollTop
            };
        }""")
        check(w30['cardBeforeWallet'] and w30['level'] == 'Lv.1' and w30['name'] == '건설 막노동' and w30['salary'] == '월급 1,650,000원'
              and '다음 승진 +200,000원 → 배달기사 · 월급 1,850,000원' in w30['next']
              and '세후 · 월세 제외 평균' in w30['salaryBasis'] and '세후 · 월세 제외 평균' in w30['basisNote']
              and '세후 근로소득에서 월세·주거비를 뺀 평균 가처분 소득' in w30['payslipNote'],
              f"v34: 지갑 탭 최상단 출근·커리어 카드 — {w30['level']} {w30['name']} · {w30['salary']} · {w30['next']} · 기준 '{w30['salaryBasis']}'")
        check(w30['score'] == '0 / 30점 · 0%' and w30['fillW'] <= 0.5 and w30['transitionDur'] == '0.5s' and 'width' in w30['transitionProp'] and 'gradient' in w30['fillBg']
              and w30['streak'] == '🔥 연속 출근 0일' and w30['today'] == '⏳ 오늘 출근 전',
              f"v30: 출석 점수 가로 진행률 바 — '{w30['score']}' · 채움 {w30['fillW']:.1f}px · transition {w30['transitionDur']} {w30['transitionProp']} · 그라데이션 채움 · 연속 {w30['streak']}")
        check(w30['workBtn'] == '🪪 출근하기 · +1점' and not w30['workDisabled'] and w30['ovBtn'] == '🎬 야근 · 하루 더 출근 (광고 +5점)'
              and '광고는 출석 점수 +5점만 지급' in w30['adNote'] and '월급·수당 등 돈은 지급되지 않아요' in w30['adNote'],
              f"v30: 출근 버튼 '{w30['workBtn']}' · 광고 야근 버튼 '{w30['ovBtn']}' · 광고는 점수만 지급 명시: {w30['adNote']}")
        check(w30['oldJobUI'] == 0 and not w30['legacyText'], 'v30: 자유 직업 선택 UI·구버전 광고 월급 버튼 완전 제거(0건) · 직업 바꾸기/야근 보너스 문구 0건')
        check(w30['walletBalance'] == '3,117,200원' and w30['netSalary'] == '1,650,000원' and w30['deductItems'] == 0,
              f"v34: 지갑 잔액 {w30['walletBalance']} · 커리어 Lv.1 월급 {w30['netSalary']} · 공제 항목 0")
        check(w30['ladderCount'] == 21 and not w30['ladderVisible'] and w30['ladderNames'] == v30_expected_ladder and w30['ladderCur'] == '건설 막노동',
              'v30: 커리어 계급도 아코디언 — 기본 접힘 · 21단계 순서 일치 · 현재 Lv.1 건설 막노동 표시')
        v30_page.click('[data-testid="career-ladder-toggle"]')
        v30_page.wait_for_timeout(420)
        v30_ladder_open = v30_page.evaluate("""() => {
            const items = Array.from(document.querySelectorAll('[data-testid="career-ladder-item"]'));
            const cur = document.querySelector('[data-testid="career-ladder-item"].current');
            return {visible: items[0].getClientRects().length > 0 && items[20].getClientRects().length > 0,
                    aria: document.querySelector('[data-testid="career-ladder-toggle"]').getAttribute('aria-expanded'),
                    curLevel: cur ? cur.dataset.level : '', curText: cur ? cur.innerText.replace(/\\n/g, ' ').trim() : '',
                    itemCount: items.length, open: document.querySelector('[data-testid="career-ladder-card"], [data-testid="career-ladder"]').dataset.open};
        }""")
        check(v30_ladder_open['visible'] and v30_ladder_open['aria'] == 'true' and v30_ladder_open['itemCount'] == 21
              and v30_ladder_open['curLevel'] == '1' and '건설 막노동' in v30_ladder_open['curText'] and '1,650,000원' in v30_ladder_open['curText'],
              f"v30: 커리어 계급도 펼침 — 21단계 전부 표시 · 현재 Lv.1 '{v30_ladder_open['curText']}'")
        # 라이트 모드 지갑 탭 상단(출근 카드) + 계급도 — 스크린샷 109
        v30_page.evaluate("""() => {
            const card = document.querySelector('[data-testid="career-card"]');
            const sheet = document.querySelector('[data-testid="career-ladder"]');
            const main = document.getElementById('main');
            main.scrollTop = 0;
            window.__v30shot = {cardH: card.getBoundingClientRect().height, ladderTop: sheet.getBoundingClientRect().top + main.scrollTop};
        }""")
        v30_page.wait_for_timeout(260)
        wait_toasts_clear(v30_page)
        # 109: 라이트 모드 — 출근 카드(상단)와 커리어 계급도를 함께 보여 주기 위해 계급도 위치로 스크롤
        v30_page.evaluate("""() => { const main = document.getElementById('main'); const el = document.querySelector('[data-testid="career-ladder"]'); main.scrollTop = Math.max(0, el.getBoundingClientRect().top + main.scrollTop - 12); }""")
        v30_page.wait_for_timeout(360)
        shot109 = os.path.join(SHOTS, '109-v30-wallet-career-light.png')
        v30_page.screenshot(path=shot109)
        shots_to_verify.append(shot109)

        # 4) 다크 모드 지갑 상단 출근 카드 대비 + 스크린샷 108
        open_my_settings(v30_page)
        v30_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000)
        v30_page.wait_for_timeout(200)
        v30_page.click('[data-testid="theme-option-dark"]')
        v30_page.wait_for_timeout(260)
        open_my_account(v30_page)
        v30_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30_page.wait_for_timeout(420)
        v30_dark = v30_page.evaluate("""() => {
            const parse = (s) => { const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return p.length > 3 && p[3] < 0.05 ? null : p.slice(0, 3); };
            const lum = (c) => { const a = c.map(v => { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
            const cr = (fg, bg) => { const a = lum(fg), b = lum(bg); const hi = Math.max(a, b), lo = Math.min(a, b); return (hi + 0.05) / (lo + 0.05); };
            const q = (s) => document.querySelector(s);
            const card = q('[data-testid="career-card"]');
            const cardBg = getComputedStyle(card).backgroundColor;
            const cardGrad = (getComputedStyle(card).backgroundImage.match(/rgba?\\([^)]+\\)/g) || []).map(parse).filter(Boolean);
            const bgList = cardGrad.length ? cardGrad : [parse(cardBg) || [23, 30, 43]];
            const colors = [q('[data-testid="career-name"]'), q('[data-testid="career-salary"]'), q('[data-testid="career-score"]'), q('[data-testid="career-streak"]'), q('[data-testid="career-rules"]')]
                .map(el => ({ txt: el.innerText.slice(0, 14), color: getComputedStyle(el).color, c: Math.min(...bgList.map(b => cr(parse(getComputedStyle(el).color), b))) }));
            const bar = q('[data-testid="career-progress-bar"]');
            return {theme: document.documentElement.dataset.theme, cardBg, cardBgImg: getComputedStyle(card).backgroundImage.slice(0, 60),
                    colors, barBg: getComputedStyle(bar).backgroundColor, workBtnBg: getComputedStyle(q('[data-testid="work-clock-in-btn"]')).backgroundImage.slice(0, 60),
                    ovBg: getComputedStyle(q('[data-testid="work-overtime-btn"]')).backgroundColor, ovColor: getComputedStyle(q('[data-testid="work-overtime-btn"]')).color,
                    mainScroll: document.getElementById('main').scrollTop};
        }""")
        check(v30_dark['theme'] == 'dark' and all(c['c'] >= 4.5 for c in v30_dark['colors']),
              f"v30 다크: 지갑 상단 출근 카드 텍스트 대비 4.5:1 이상 — {[(c['txt'], round(c['c'], 2)) for c in v30_dark['colors']]}")
        v30_page.evaluate("document.getElementById('main').scrollTop = 0")
        v30_page.wait_for_timeout(320)
        wait_toasts_clear(v30_page)
        shot108 = os.path.join(SHOTS, '108-v30-wallet-career-top-dark.png')
        v30_page.screenshot(path=shot108)
        shots_to_verify.append(shot108)
        check(not v30_err, f'v30 지갑 컨텍스트 콘솔/페이지 에러 0건: {v30_err[:3]}')
        v30_ctx.close()

        # 5) 정식 출근(하루 1회) · 연속 출근 보너스 · 광고 야근(점수만) · 진행률 바 증가 — 새 컨텍스트
        v30w_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v30w_ctx)
        v30w_err = []
        v30w_page = v30w_ctx.new_page()
        v30w_page.on('pageerror', lambda e: v30w_err.append(f'pageerror: {e}'))
        v30w_page.on('console', lambda m: v30w_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v30w_page.goto(base_url, wait_until='load')
        wait_app_ready(v30w_page)
        open_my_account(v30w_page)
        v30w_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30w_page.wait_for_timeout(420)
        v30w_today = v30w_page.evaluate("IS.careerHelpers.todayDateStr()")
        v30w_before = v30w_page.evaluate("""() => ({saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')), fill: document.querySelector('[data-testid="career-progress-fill"]').getBoundingClientRect().width, bar: document.querySelector('[data-testid="career-progress-bar"]').getBoundingClientRect().width})""")
        v30w_page.click('[data-testid="work-clock-in-btn"]')
        v30w_page.wait_for_timeout(900)
        v30w_after = v30w_page.evaluate("""() => ({saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')), career: JSON.parse(localStorage.getItem('careerState')),
            fill: document.querySelector('[data-testid="career-progress-fill"]').getBoundingClientRect().width, bar: document.querySelector('[data-testid="career-progress-bar"]').getBoundingClientRect().width,
            scoreTxt: document.querySelector('[data-testid="career-score"]').innerText.trim(), todayTxt: document.querySelector('[data-testid="career-today"]').innerText.trim(),
            btnTxt: document.querySelector('[data-testid="work-clock-in-btn"]').innerText.trim(), btnDisabled: document.querySelector('[data-testid="work-clock-in-btn"]').disabled,
            streakTxt: document.querySelector('[data-testid="career-streak"]').innerText.trim(), toast: document.getElementById('toast-root').innerText})""")
        check(v30w_after['career']['score'] == 1 and v30w_after['career']['streak'] == 1 and v30w_after['career']['lastWorkDate'] == v30w_today
              and v30w_after['career']['totalWorkDays'] == 1 and v30w_after['career']['level'] == 1,
              f"v30: 정식 출근 → 연속 1일 · 출석 점수 +1 · lastWorkDate {v30w_today} · Lv.1 유지: {v30w_after['career']}")
        check(v30w_after['saved']['balance'] == v30w_before['saved']['balance'] and len(v30w_after['saved']['walletHistory']) == len(v30w_before['saved']['walletHistory']),
              f"v30: 정식 출근은 돈을 지급하지 않음 — 잔액 {v30w_before['saved']['balance']:,}원 그대로 · 거래내역 변동 0")
        check(v30w_after['fill'] > v30w_before['fill'] + 1 and abs(v30w_after['bar'] - v30w_before['bar']) < 1
              and abs(v30w_after['fill'] - v30w_after['bar'] / 30) < 2 and v30w_after['scoreTxt'] == '1 / 30점 · 3%',
              f"v30: 출근 직후 가로 진행률 바 증가 {v30w_before['fill']:.1f}px → {v30w_after['fill']:.1f}px (바 전체 {v30w_after['bar']:.1f}px의 1/30) · '{v30w_after['scoreTxt']}'")
        check(v30w_after['btnDisabled'] and v30w_after['btnTxt'] == '✅ 오늘 출근 완료' and v30w_after['todayTxt'] == '✅ 오늘 출근 완료' and v30w_after['streakTxt'] == '🔥 연속 출근 1일',
              f"v30: 하루 1회 정식 출근 제한 — {v30w_after['btnTxt']} (disabled={v30w_after['btnDisabled']}) · {v30w_after['todayTxt']} · {v30w_after['streakTxt']}")
        # 같은 날 다시 출근 시도(강제 클릭·함수 직접 호출) → 중복 적립 없음
        v30w_page.evaluate("""() => { document.querySelector('[data-testid="work-clock-in-btn"]').click(); const ev = new MouseEvent('click', {bubbles: true}); document.querySelector('[data-testid="work-clock-in-btn"]').dispatchEvent(ev); }""")
        v30w_page.wait_for_timeout(260)
        v30w_dup = v30w_page.evaluate("JSON.parse(localStorage.getItem('careerState'))")
        check(v30w_dup['score'] == 1 and v30w_dup['streak'] == 1 and v30w_dup['totalWorkDays'] == 1, f"v30: 같은 날 중복 출근 차단 — 점수 1 · 연속 1 · 출근일 1 유지: {v30w_dup['score']}/{v30w_dup['streak']}/{v30w_dup['totalWorkDays']}")

        # 광고 야근 — 중도 닫기 시 지급 없음, 5초 완주 시 출석 점수 +5점만(돈 0원)
        wait_toasts_clear(v30w_page)
        v30w_ov0 = v30w_page.evaluate("({saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')), career: JSON.parse(localStorage.getItem('careerState')), fill: document.querySelector('[data-testid=\"career-progress-fill\"]').getBoundingClientRect().width})")
        v30w_page.click('[data-testid="work-overtime-btn"]')
        v30w_page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"][data-kind="work-overtime"]', timeout=4000)
        v30w_page.wait_for_timeout(320)
        v30w_modal = v30w_page.evaluate("""() => { const m = document.querySelector('[data-testid="reward-player-modal"]'); return {kind: m.dataset.kind, line: m.querySelector('[data-testid="reward-reward-line"]').innerText.trim(), notice: m.querySelector('[data-testid="reward-notice"]').innerText.trim()}; }""")
        check(v30w_modal['kind'] == 'work-overtime' and '출석 점수 +5점만 지급' in v30w_modal['line'] and '월급은 광고로 지급되지 않음' in v30w_modal['line'],
              f"v30: 광고 야근 모달(kind=work-overtime) — '{v30w_modal['line']}'")
        v30w_page.click('[data-testid="reward-cancel-btn"]')
        layer_closed(v30w_page, 'reward-layer')
        v30w_page.wait_for_timeout(280)
        v30w_cancel = v30w_page.evaluate("({saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')), career: JSON.parse(localStorage.getItem('careerState'))})")
        check(v30w_cancel['career']['score'] == v30w_ov0['career']['score'] and v30w_cancel['career']['overtimeDays'] == v30w_ov0['career']['overtimeDays']
              and v30w_cancel['saved']['balance'] == v30w_ov0['saved']['balance'],
              'v30: 광고 야근 중도 닫기 → 출석 점수·잔액 지급 없음')
        wait_toasts_clear(v30w_page)
        v30w_page.click('[data-testid="work-overtime-btn"]')
        v30w_page.wait_for_selector('#reward-layer.active [data-testid="reward-player-modal"][data-kind="work-overtime"]', timeout=4000)
        v30w_page.wait_for_function("() => !document.querySelector('#reward-layer').classList.contains('active')", timeout=9000)
        v30w_page.wait_for_timeout(420)
        v30w_ov1 = v30w_page.evaluate("""() => ({saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')), career: JSON.parse(localStorage.getItem('careerState')),
            fill: document.querySelector('[data-testid="career-progress-fill"]').getBoundingClientRect().width, scoreTxt: document.querySelector('[data-testid="career-score"]').innerText.trim(), toast: document.getElementById('toast-root').innerText})""")
        check(v30w_ov1['career']['score'] == 6 and v30w_ov1['career']['overtimeDays'] == 1 and v30w_ov1['career']['level'] == 1,
              f"v30: 광고 야근 5초 시청 완료 → 출석 점수 +5점 (1 → {v30w_ov1['career']['score']}) · 레벨업 없음(6 < 30)")
        check(v30w_ov1['saved']['balance'] == v30w_ov0['saved']['balance'] and len(v30w_ov1['saved']['walletHistory']) == len(v30w_ov0['saved']['walletHistory']),
              f"v30: 광고 야근은 직접 돈을 지급하지 않음 — 잔액 {v30w_ov0['saved']['balance']:,}원 유지 · 거래내역 추가 0건")
        check(v30w_ov1['fill'] > v30w_ov0['fill'] + 5 and v30w_ov1['scoreTxt'] == '6 / 30점 · 20%' and '야근 완료' in v30w_ov1['toast'],
              f"v30: 광고 야근 후 가로 진행률 바 증가 {v30w_ov0['fill']:.1f}px → {v30w_ov1['fill']:.1f}px · '{v30w_ov1['scoreTxt']}' · 토스트 '{v30w_ov1['toast'][:40]}'")
        check(not v30w_err, f'v30 출근 컨텍스트 콘솔/페이지 에러 0건: {v30w_err[:3]}')
        v30w_ctx.close()

        # 6) 승진(30점) — 초과분 이월 · 새 직업 월급 즉시 지급 · 월급 한 달 1회 제한 · 5연속 출근 +5점 — 새 컨텍스트
        v30l_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v30l_ctx)
        v30l_err = []
        v30l_page = v30l_ctx.new_page()
        v30l_page.on('pageerror', lambda e: v30l_err.append(f'pageerror: {e}'))
        v30l_page.on('console', lambda m: v30l_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v30l_page.goto(base_url, wait_until='load')
        wait_app_ready(v30l_page)
        v30l_today = v30l_page.evaluate("IS.careerHelpers.todayDateStr()")
        v30l_yest = v30l_page.evaluate("IS.careerHelpers.dateStrAddDays(IS.careerHelpers.todayDateStr(), -1)")
        v30l_page.evaluate("""() => {
            const s = JSON.parse(localStorage.getItem('imaginary-shopping-v1'));
            s.balance = 1000000; s.spentThisMonth = 0; s.month = 1; s.orders = []; s.walletHistory = [];
            localStorage.setItem('imaginary-shopping-v1', JSON.stringify(s));
            localStorage.setItem('careerState', JSON.stringify({level: 1, score: 29, streak: 0, lastWorkDate: null, lastAccountedDate: null, lastPenaltyDate: null, lastPenalty: null, lastMonthlyPayMonth: null, totalScore: 29, totalWorkDays: 29, overtimeDays: 0}));
        }""")
        v30l_page.reload(wait_until='load')
        wait_app_ready(v30l_page)
        open_my_account(v30l_page)
        v30l_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30l_page.wait_for_timeout(420)
        wait_toasts_clear(v30l_page)
        v30l_page.click('[data-testid="work-clock-in-btn"]')
        v30l_page.wait_for_timeout(1000)
        v30l_lv = v30l_page.evaluate("""() => ({career: JSON.parse(localStorage.getItem('careerState')), saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')),
            level: document.querySelector('[data-testid="career-level"]').innerText.trim(), name: document.querySelector('[data-testid="career-name"]').innerText.trim(),
            salary: document.querySelector('[data-testid="career-salary"]').innerText.trim(), next: document.querySelector('[data-testid="career-next"]').innerText.trim(),
            scoreTxt: document.querySelector('[data-testid="career-score"]').innerText.trim(), toast: document.getElementById('toast-root').innerText,
            hist: Array.from(document.querySelectorAll('[data-testid="wallet-history-item"]')).slice(0, 1).map(e => ({type: e.dataset.type, text: e.innerText.replace(/\\n/g, ' ').trim()}))})""")
        check(v30l_lv['career']['level'] == 2 and v30l_lv['career']['score'] == 0 and v30l_lv['career']['streak'] == 1 and v30l_lv['career']['lastWorkDate'] == v30l_today,
              f"v30: 출석 30점 도달 → 자동 승진 Lv.2 · 초과분(29+1-30=0) 이월 · 연속 1일: {v30l_lv['career']}")
        check(v30l_lv['saved']['balance'] == 1000000 + 1850000 and v30l_lv['hist'] and v30l_lv['hist'][0]['type'] == 'promotion'
              and '승진 월급 · 배달기사' in v30l_lv['hist'][0]['text'] and '+1,850,000원' in v30l_lv['hist'][0]['text'],
              f"v34: 승진 시 새 직업(Lv.2 배달기사) 월급 1,850,000원 즉시 지급 · 거래내역 '승진 월급 · 배달기사' +1,850,000원 — 잔액 {v30l_lv['saved']['balance']:,}원 ({v30l_lv['hist']})")
        check(v30l_lv['level'] == 'Lv.2' and v30l_lv['name'] == '배달기사' and v30l_lv['salary'] == '월급 1,850,000원'
              and '다음 승진 +100,000원 → 중소기업 공장노동자 · 월급 1,950,000원' in v30l_lv['next'] and v30l_lv['scoreTxt'] == '0 / 30점 · 0%',
              f"v34: 승진 후 UI — {v30l_lv['level']} {v30l_lv['name']} · {v30l_lv['salary']} · {v30l_lv['next']} · {v30l_lv['scoreTxt']}")
        check('승진' in v30l_lv['toast'] and '1,850,000원' in v30l_lv['toast'], f"v34: 승진 토스트: {v30l_lv['toast'][:70]!r}")

        # 월급 한 달 1회 제한 — 이번 달 첫 수령 · 재수령 차단 · 새로고침 유지 · 다음 달 재수령 가능
        wait_toasts_clear(v30l_page)
        v30l_page.click('[data-testid="receive-salary-btn"]')
        v30l_page.wait_for_timeout(500)
        v30l_ms = v30l_page.evaluate("""() => ({career: JSON.parse(localStorage.getItem('careerState')), saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')),
            btn: document.querySelector('[data-testid="receive-salary-btn"]').innerText.trim(), disabled: document.querySelector('[data-testid="receive-salary-btn"]').disabled,
            month: document.querySelector('.wc-month').innerText.trim()})""")
        v30l_curmonth = v30l_today[:7]
        check(v30l_ms['career']['lastMonthlyPayMonth'] == v30l_curmonth and v30l_ms['saved']['balance'] == 2850000 + 1850000 and v30l_ms['saved']['month'] == 2
              and v30l_ms['disabled'] and v30l_ms['btn'] == '✅ 이번 달 월급 지급 완료',
              f"v34: 이번 달 월급 1,850,000원 1회 지급 — lastMonthlyPayMonth {v30l_ms['career']['lastMonthlyPayMonth']} · 잔액 {v30l_ms['saved']['balance']:,}원 · 버튼 '{v30l_ms['btn']}'")
        v30l_page.evaluate("""() => { const b = document.querySelector('[data-testid="receive-salary-btn"]'); b.click(); b.dispatchEvent(new MouseEvent('click', {bubbles: true})); }""")
        v30l_page.wait_for_timeout(260)
        v30l_dup = v30l_page.evaluate("JSON.parse(localStorage.getItem('imaginary-shopping-v1'))")
        check(v30l_dup['balance'] == v30l_ms['saved']['balance'] and v30l_dup['month'] == 2, 'v30: 같은 달 월급 중복 수령 차단 — 잔액·월차 변동 없음')
        v30l_page.reload(wait_until='load')
        wait_app_ready(v30l_page)
        open_my_account(v30l_page)
        v30l_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30l_page.wait_for_timeout(380)
        v30l_reload = v30l_page.evaluate("""() => ({disabled: document.querySelector('[data-testid="receive-salary-btn"]').disabled, btn: document.querySelector('[data-testid="receive-salary-btn"]').innerText.trim(), saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1'))})""")
        check(v30l_reload['disabled'] and v30l_reload['btn'] == '✅ 이번 달 월급 지급 완료' and v30l_reload['saved']['balance'] == v30l_ms['saved']['balance'],
              'v30: 새로고침 후에도 이번 달 월급 지급 완료 유지 · 잔액 변동 없음')
        # 다음 달 시뮬레이션 — lastMonthlyPayMonth를 이전 달로 바꾸면 다시 수령 가능
        v30l_page.evaluate("""() => { const c = JSON.parse(localStorage.getItem('careerState')); c.lastMonthlyPayMonth = '2000-01'; localStorage.setItem('careerState', JSON.stringify(c)); }""")
        v30l_page.reload(wait_until='load')
        wait_app_ready(v30l_page)
        open_my_account(v30l_page)
        v30l_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30l_page.wait_for_timeout(380)
        v30l_enabled = v30l_page.evaluate("({disabled: document.querySelector('[data-testid=\"receive-salary-btn\"]').disabled, btn: document.querySelector('[data-testid=\"receive-salary-btn\"]').innerText.trim()})")
        check(not v30l_enabled['disabled'] and v30l_enabled['btn'] == '💸 이번 달 월급 받기 · +1,850,000원', f"v34: 다음 달이 되면 월급 버튼 다시 활성 — '{v30l_enabled['btn']}'")
        v30l_page.click('[data-testid="receive-salary-btn"]')
        v30l_page.wait_for_timeout(460)
        v30l_next = v30l_page.evaluate("JSON.parse(localStorage.getItem('imaginary-shopping-v1'))")
        check(v30l_next['balance'] == v30l_ms['saved']['balance'] + 1850000 and v30l_next['month'] == 3, f"v34: 다음 달 월급 재수령 — 잔액 +1,850,000원 ({v30l_next['balance']:,}원) · 3개월차")

        # 5연속 출근 +5점 · 초과분 이월 (Lv.2 score 28 + 5 = 33 → Lv.3 score 3) · 승진 월급 1,950,000원 즉시 지급
        v30l_bal_before_streak = v30l_next['balance']
        wait_toasts_clear(v30l_page)
        v30l_page.evaluate("""(y) => {
            const c = JSON.parse(localStorage.getItem('careerState'));
            const b = JSON.parse(localStorage.getItem('imaginary-shopping-v1')).balance;
            window.__v30lBal = b;
            localStorage.setItem('careerState', JSON.stringify({level: 2, score: 28, streak: 4, lastWorkDate: y, lastAccountedDate: y, lastPenaltyDate: null, lastPenalty: null, lastMonthlyPayMonth: IS.careerHelpers.currentMonthKey(), totalScore: 58, totalWorkDays: 33, overtimeDays: 0}));
        }""", v30l_yest)
        v30l_page.reload(wait_until='load')
        wait_app_ready(v30l_page)
        open_my_account(v30l_page)
        v30l_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30l_page.wait_for_timeout(420)
        v30l_pre = v30l_page.evaluate("""() => ({career: JSON.parse(localStorage.getItem('careerState')), btn: document.querySelector('[data-testid="work-clock-in-btn"]').innerText.trim(), streak: document.querySelector('[data-testid="career-streak"]').innerText.trim()})""")
        check(v30l_pre['btn'] == '🪪 출근하기 · +5점' and v30l_pre['streak'] == '🔥 연속 출근 4일' and v30l_pre['career']['score'] == 28,
              f"v30: 어제 출근(연속 4일) → 오늘 출근 예고 +5점 · '{v30l_pre['btn']}' · '{v30l_pre['streak']}' (결근 감점 없음)")
        wait_toasts_clear(v30l_page)
        v30l_page.click('[data-testid="work-clock-in-btn"]')
        v30l_page.wait_for_timeout(1000)
        v30l_co = v30l_page.evaluate("""() => ({career: JSON.parse(localStorage.getItem('careerState')), saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')),
            level: document.querySelector('[data-testid="career-level"]').innerText.trim(), name: document.querySelector('[data-testid="career-name"]').innerText.trim(),
            scoreTxt: document.querySelector('[data-testid="career-score"]').innerText.trim(), fill: document.querySelector('[data-testid="career-progress-fill"]').getBoundingClientRect().width,
            bar: document.querySelector('[data-testid="career-progress-bar"]').getBoundingClientRect().width, toast: document.getElementById('toast-root').innerText})""")
        check(v30l_co['career']['streak'] == 5 and v30l_co['career']['level'] == 3 and v30l_co['career']['score'] == 3,
              f"v30: 5연속 출근 → +5점(28+5=33) → 승진 Lv.3 · 초과분 3점 이월: {v30l_co['career']}")
        check(v30l_co['saved']['balance'] == v30l_bal_before_streak + 1950000,
              f"v34: 승진 Lv.3 즉시 새 직업 월급 1,950,000원 지급 — 잔액 {v30l_bal_before_streak:,} → {v30l_co['saved']['balance']:,}원")
        v30l_hist0 = v30l_page.evaluate("JSON.parse(localStorage.getItem('imaginary-shopping-v1')).walletHistory[0]")
        check(v30l_hist0['type'] == 'promotion' and '승진 월급 · 중소기업 공장노동자' in v30l_hist0['label'] and v30l_hist0['amount'] == 1950000,
              f"v34: Lv.3 승진 월급 거래내역 — {v30l_hist0}")
        check(v30l_co['level'] == 'Lv.3' and v30l_co['name'] == '중소기업 공장노동자' and v30l_co['scoreTxt'] == '3 / 30점 · 10%'
              and abs(v30l_co['fill'] - v30l_co['bar'] * 0.1) < 2,
              f"v30: 승진 후 진행률 바 — {v30l_co['scoreTxt']} · 채움 {v30l_co['fill']:.1f}px / {v30l_co['bar']:.1f}px")
        check('+5점' in v30l_co['toast'] and '승진' in v30l_co['toast'],
              f"v30: 연속 출근 + 승진 토스트: {v30l_co['toast'][:90]!r}")
        # 스크린샷 110 — 정식 출근 완료 · 점수/잔액 반영 상태
        wait_toasts_clear(v30l_page)
        v30l_page.evaluate("document.getElementById('main').scrollTop = 0")
        v30l_page.wait_for_timeout(320)
        shot110 = os.path.join(SHOTS, '110-v30-wallet-levelup-checked.png')
        v30l_page.screenshot(path=shot110)
        shots_to_verify.append(shot110)
        check(not v30l_err, f'v30 승진 컨텍스트 콘솔/페이지 에러 0건: {v30l_err[:3]}')
        v30l_ctx.close()

        # 7) 결근 패널티 — 하루당 -1점(0점 하한) · 연속 출근 초기화 · 같은 날 중복 감점 없음
        v30a_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v30a_ctx)
        v30a_err = []
        v30a_page = v30a_ctx.new_page()
        v30a_page.on('pageerror', lambda e: v30a_err.append(f'pageerror: {e}'))
        v30a_page.on('console', lambda m: v30a_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v30a_page.goto(base_url, wait_until='load')
        wait_app_ready(v30a_page)
        v30a_page.evaluate("""() => {
            const d = (n) => IS.careerHelpers.dateStrAddDays(IS.careerHelpers.todayDateStr(), n);
            localStorage.setItem('careerState', JSON.stringify({level: 2, score: 10, streak: 5, lastWorkDate: d(-3), lastAccountedDate: d(-3), lastPenaltyDate: null, lastPenalty: null, lastMonthlyPayMonth: null, totalScore: 40, totalWorkDays: 30, overtimeDays: 0}));
        }""")
        v30a_page.reload(wait_until='load')
        v30a_page.wait_for_selector('[data-testid="product-grid"]', timeout=8000)
        v30a_page.wait_for_timeout(900)
        open_my_account(v30a_page)
        v30a_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30a_page.wait_for_timeout(420)
        v30a_abs = v30a_page.evaluate("""() => ({career: JSON.parse(localStorage.getItem('careerState')),
            badge: (document.querySelector('[data-testid="career-penalty"]') || {innerText: ''}).innerText.trim(),
            streak: document.querySelector('[data-testid="career-streak"]').innerText.trim(),
            scoreTxt: document.querySelector('[data-testid="career-score"]').innerText.trim(),
            btn: document.querySelector('[data-testid="work-clock-in-btn"]').innerText.trim()})""")
        check(v30a_abs['career']['score'] == 8 and v30a_abs['career']['streak'] == 0 and v30a_abs['career']['level'] == 2
              and v30a_abs['career']['lastPenalty']['missedDays'] == 2 and v30a_abs['career']['lastPenalty']['deducted'] == 2,
              f"v30: 3일 전 출근 후 결근 2일 → 출석 점수 10 → 8 (-2) · 연속 출근 0 리셋 · 레벨 유지: {v30a_abs['career']}")
        check('결근 2일' in v30a_abs['badge'] and '-2점' in v30a_abs['badge'] and v30a_abs['streak'] == '🔥 연속 출근 0일'
              and v30a_abs['scoreTxt'] == '8 / 30점 · 27%' and v30a_abs['btn'] == '🪪 출근하기 · +1점',
              f"v30: 결근 감점 배지 '{v30a_abs['badge']}' · {v30a_abs['scoreTxt']} · {v30a_abs['btn']}")
        # 같은 날 새로고침 반복 — 중복 감점 없음
        v30a_page.reload(wait_until='load')
        wait_app_ready(v30a_page)
        open_my_account(v30a_page)
        v30a_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v30a_page.wait_for_timeout(380)
        v30a_again = v30a_page.evaluate("JSON.parse(localStorage.getItem('careerState'))")
        check(v30a_again['score'] == 8 and v30a_again['lastPenalty']['missedDays'] == 2, f"v30: 같은 날 재진입 → 결근 감점 중복 없음(score 8 유지): {v30a_again['score']}")
        # 0점 하한 — score 1에서 4일 결근 → score 0 (음수 없음)
        v30a_page.evaluate("""() => {
            const d = (n) => IS.careerHelpers.dateStrAddDays(IS.careerHelpers.todayDateStr(), n);
            localStorage.setItem('careerState', JSON.stringify({level: 1, score: 1, streak: 2, lastWorkDate: d(-5), lastAccountedDate: d(-5), lastPenaltyDate: null, lastPenalty: null, lastMonthlyPayMonth: null, totalScore: 1, totalWorkDays: 1, overtimeDays: 0}));
        }""")
        v30a_page.reload(wait_until='load')
        wait_app_ready(v30a_page)
        v30a_zero = v30a_page.evaluate("JSON.parse(localStorage.getItem('careerState'))")
        check(v30a_zero['score'] == 0 and v30a_zero['lastPenalty']['missedDays'] == 4 and v30a_zero['lastPenalty']['deducted'] == 1,
              f"v30: 결근 4일 · 출석 점수 1 → 0 (0점 아래로 내려가지 않음): {v30a_zero}")
        check(not v30a_err, f'v30 결근 컨텍스트 콘솔/페이지 에러 0건: {v30a_err[:3]}')
        v30a_ctx.close()

        # 8) 주문내역 '실시간 배송 추적' 버튼 — 다크/라이트 대비 4.5:1 이상 · 텍스트 명확화 · 스크린샷 107
        v30b_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v30b_ctx)
        v30b_err = []
        v30b_page = v30b_ctx.new_page()
        v30b_page.on('pageerror', lambda e: v30b_err.append(f'pageerror: {e}'))
        v30b_page.on('console', lambda m: v30b_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v30b_page.goto(base_url, wait_until='load')
        wait_app_ready(v30b_page)
        v30b_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p9"] .card-title').first.click()
        v30b_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
        v30b_page.wait_for_timeout(240)
        v30b_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="nava"]').click()
        v30b_page.wait_for_timeout(220)
        v30b_page.click('#detail-layer.active [data-testid="checkout-btn"]')
        v30b_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
        v30b_page.wait_for_timeout(260)
        v30b_page.click('[data-testid="pay-confirm-btn"]')
        v30b_page.wait_for_selector('[data-testid="pay-success"]', timeout=5000)
        v30b_page.wait_for_timeout(260)
        v30b_page.click('[data-testid="go-orders-btn"]')
        layer_closed(v30b_page, 'pay-layer')
        v30b_page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
        v30b_page.wait_for_timeout(360)

        def v30_banner_contrast(pg):
            return pg.evaluate("""() => {
                const parseA = (s) => { const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return {rgb: p.slice(0, 3), a: p.length > 3 ? p[3] : 1}; };
                const parse = (s) => { const o = parseA(s); return o ? o.rgb : null; };
                const lum = (c) => { const a = c.map(v => { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
                const cr = (fg, bg) => { const a = lum(fg), b = lum(bg); const hi = Math.max(a, b), lo = Math.min(a, b); return (hi + 0.05) / (lo + 0.05); };
                const btn = document.querySelector('[data-testid="order-card"] [data-testid="track-btn"]');
                const bs = getComputedStyle(btn);
                const bgs = (bs.backgroundImage.match(/rgba?\\([^)]+\\)/g) || []).map(parse).filter(Boolean);
                const bc = parseA(bs.backgroundColor);
                if (bc && bc.a > 0.05) bgs.push(bc.rgb);
                const parts = { title: btn.querySelector('[data-testid="track-btn-title"]'), sub: btn.querySelector('[data-testid="track-btn-sub"]'), arrow: btn.querySelector('.tob-arrow') };
                const out = {theme: document.documentElement.dataset.theme, bg: bs.backgroundImage.slice(0, 70), bgs: bgs.length};
                for (const k of ['title', 'sub', 'arrow']) {
                    const el = parts[k]; const col = getComputedStyle(el).color;
                    out[k] = {text: el.innerText.trim(), color: col, contrast: Math.min(...bgs.map(b => cr(parse(col), b)))};
                }
                const r = btn.getBoundingClientRect();
                out.box = {h: r.height, w: r.width, visible: r.top >= 0 && r.bottom <= window.innerHeight + 40 ? true : (r.height > 0)};
                out.allText = btn.innerText.replace(/\\n/g, ' | ').trim();
                return out;
            }""")

        v30b_light = v30_banner_contrast(v30b_page)
        check(v30b_light['title']['text'] == '실시간 배송 추적' and '국내 배송' in v30b_light['sub']['text']
              and 'OSRM 실도로 경로 · 1x/5x/20x 배속' in v30b_light['sub']['text'] and v30b_light['arrow']['text'] == '열기 →',
              f"v30 라이트: 주문내역 배송 추적 버튼 — 제목 '{v30b_light['title']['text']}' · 보조 '{v30b_light['sub']['text']}' · '{v30b_light['arrow']['text']}'")
        check(v30b_light['title']['contrast'] >= 4.5 and v30b_light['sub']['contrast'] >= 4.5 and v30b_light['arrow']['contrast'] >= 4.5,
              f"v30 라이트: 배송 추적 버튼 대비 — 제목 {v30b_light['title']['contrast']:.2f}:1 · 보조 {v30b_light['sub']['contrast']:.2f}:1 · 열기 {v30b_light['arrow']['contrast']:.2f}:1")

        # 다크 모드 전환 후 대비 측정 (흰 배경+흰 글씨 버그 수정 확인)
        open_my_settings(v30b_page)
        v30b_page.wait_for_selector('[data-testid="settings-screen"]', timeout=4000)
        v30b_page.wait_for_timeout(200)
        v30b_page.click('[data-testid="theme-option-dark"]')
        v30b_page.wait_for_timeout(260)
        open_my_orders(v30b_page)
        v30b_page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
        v30b_page.wait_for_timeout(420)
        v30b_dark = v30_banner_contrast(v30b_page)
        check(v30b_dark['theme'] == 'dark' and v30b_dark['title']['text'] == '실시간 배송 추적'
              and v30b_dark['title']['contrast'] >= 4.5 and v30b_dark['sub']['contrast'] >= 4.5 and v30b_dark['arrow']['contrast'] >= 4.5,
              f"v30 다크: 주문내역 '실시간 배송 추적' 버튼 가독성 수정 — 배경 {v30b_dark['bg']} · 제목 {v30b_dark['title']['contrast']:.2f}:1 · 보조 {v30b_dark['sub']['contrast']:.2f}:1 · 열기 {v30b_dark['arrow']['contrast']:.2f}:1")
        check('실시간 배송 추적' in v30b_dark['allText'] and 'OSRM 실도로 경로' in v30b_dark['allText'], f"v30 다크: 버튼 텍스트 전체 '{v30b_dark['allText']}'")
        v30b_page.evaluate("""() => { const main = document.getElementById('main'); const btn = document.querySelector('[data-testid="order-card"] [data-testid="track-btn"]'); main.scrollTop += Math.max(0, btn.getBoundingClientRect().top - 300); }""")
        v30b_page.wait_for_timeout(320)
        wait_toasts_clear(v30b_page)
        shot107 = os.path.join(SHOTS, '107-v30-orders-tracking-btn-dark.png')
        v30b_page.screenshot(path=shot107)
        shots_to_verify.append(shot107)
        # 해외 직배송(직구포트) 주문 배너 문구도 '실시간 배송 추적' + 해외 직배송
        v30b_page.locator('[data-testid="nav-shop"]').click()
        v30b_page.wait_for_timeout(320)
        v30b_page.locator('[data-testid="product-grid"] [data-testid="product-card"][data-id="p3"] .card-title').first.click()
        v30b_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=5000)
        v30b_page.wait_for_timeout(240)
        if v30b_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="alibana"]').count() > 0:
            v30b_page.locator('#detail-layer.active [data-testid="offer-row"][data-pid-test="alibana"]').click()
            v30b_page.wait_for_timeout(200)
        v30b_page.click('#detail-layer.active [data-testid="checkout-btn"]')
        v30b_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
        v30b_page.wait_for_timeout(260)
        v30b_page.click('[data-testid="pay-confirm-btn"]')
        v30b_page.wait_for_selector('[data-testid="pay-success"]', timeout=5000)
        v30b_page.wait_for_timeout(240)
        v30b_page.click('[data-testid="go-orders-btn"]')
        layer_closed(v30b_page, 'pay-layer')
        v30b_page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
        v30b_page.wait_for_timeout(360)
        v30b_ov = v30_banner_contrast(v30b_page)
        check(v30b_ov['title']['text'] == '실시간 배송 추적' and '해외 직배송' in v30b_ov['sub']['text'] and v30b_ov['title']['contrast'] >= 4.5
              and v30b_ov['sub']['contrast'] >= 4.5 and v30b_ov['arrow']['contrast'] >= 4.5,
              f"v30 다크: 해외 직배송 주문 배너 — '{v30b_ov['allText']}' · 제목 {v30b_ov['title']['contrast']:.2f}:1 · 보조 {v30b_ov['sub']['contrast']:.2f}:1")
        check(not v30b_err, f'v30 주문내역 컨텍스트 콘솔/페이지 에러 0건: {v30b_err[:3]}')
        v30b_ctx.close()

        # 9) 서비스 워커 자동 갱신 가드 — controllerchange 1회 리로드 · sessionStorage 가드
        v30sw_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v30sw_ctx)
        v30sw_page = v30sw_ctx.new_page()
        v30sw_page.goto(base_url, wait_until='load')
        wait_app_ready(v30sw_page)
        v30sw_page.wait_for_function("async () => (await caches.keys()).includes('is-cache-v39')", timeout=12000)
        v30sw = v30sw_page.evaluate("""async () => {
            const keys = await caches.keys();
            const reg = await navigator.serviceWorker.ready;
            const sw = await (await fetch('sw.js')).text();
            return {keys, active: !!reg.active, controlled: !!navigator.serviceWorker.controller, hasGuard: /is-sw-reload-guard/.test((await Promise.all((await (await fetch('src/modules.json')).json()).loadOrder.map((f) => fetch(f).then((r) => r.text())))).join(String.fromCharCode(10))), skipWaiting: /self\\.skipWaiting\\(\\)/.test(sw), claim: /clients\\.claim\\(\\)/.test(sw)};
        }""")
        check('is-cache-v39' in v30sw['keys'] and not any(k.startswith('is-cache-v') and k != 'is-cache-v39' for k in v30sw['keys']) and v30sw['active'] and v30sw['controlled'] and v30sw['hasGuard'] and v30sw['skipWaiting'] and v30sw['claim'],
              f"v30: 서비스 워커 is-cache-v39 활성·제어 중 · skipWaiting/clients.claim · controllerchange 리로드 가드: {v30sw}")
        v30sw_ctx.close()


        # ------------------------------------------------------------
        print('\n[16l] v34: 다크 모드 가독성 전수 수정(실효 배경 WCAG 대비 감사) · 직업별 월급 현실화(세후·월세 제외, 상위 직급 배당·투자·임대 포함) · 스크린샷 127~132')
        v34_css = open(os.path.join(ROOT, 'styles.css'), encoding='utf-8').read()
        v34_data = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
        v34_i18n = open(os.path.join(ROOT, 'i18n.js'), encoding='utf-8').read()
        v34_src_ok = all(k in v34_css for k in (
            'html[data-theme="dark"] .phone.platform-mode[data-platform="coupbang"]',
            'html[data-theme="dark"] .phone.platform-mode[data-platform="nava"]',
            'html[data-theme="dark"] .app-header.mall-header[data-mall="nava"]',
            'html[data-theme="dark"] .store-name', 'html[data-theme="dark"] .lookbook-brand b',
            'html[data-theme="dark"] .platform-banner[data-platform="lightning"]',
            'html[data-theme="dark"] .event-page .event-hero', 'html[data-theme="dark"] .ledger-empty')) \
            and 'CAREER_SALARY_TABLE' in v34_data and 'careerIsAssetTier' in v34_data \
            and all(k in v34_i18n for k in ("'career.salaryBasis'", "'career.salaryBasisHigh'", "'career.payslipBasis'", "'career.payslipBasisHigh'")) \
            and v34_i18n.count("'career.salaryBasis':") == 4 and v34_i18n.count("'career.salaryBasisHigh':") == 4
        check(v34_src_ok, 'v34 소스: 다크 모드 개별 몰 헤더·배경·배너·카드·이벤트·지갑 오버라이드 · CAREER_SALARY_TABLE(현실 월급) · 월급 기준 4개국어 문구 존재')

        v34_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v34_ctx, MAIN_FIXTURE_BALANCE)
        v34_ctx.add_init_script("try { const k='imaginary-shopping-v1'; const s=JSON.parse(localStorage.getItem(k)||'{}'); s.theme='dark'; localStorage.setItem(k, JSON.stringify(s)); } catch (e) {}")
        v34_err = []
        v34_page = v34_ctx.new_page()
        v34_page.on('pageerror', lambda e: v34_err.append(f'pageerror: {e}'))
        v34_page.on('console', lambda m: v34_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v34_audit = "(label) => {\n  const parse = (s) => {\n    if (!s) return null;\n    const m = String(s).match(/rgba?\\(([^)]+)\\)/);\n    if (!m) return null;\n    const p = m[1].split(/[,\\s\\/]+/).filter(Boolean).map(Number);\n    if (p.length < 3 || p.some((x) => Number.isNaN(x))) return null;\n    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];\n  };\n  const over = (fg, bg) => { const a = fg[3]; return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1]; };\n  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };\n  const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };\n  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');\n  const bgStops = (bi) => {\n    if (!bi || bi === 'none' || !/gradient\\(/.test(bi)) return null;\n    const out = []; const re = /rgba?\\([^)]+\\)/g; let m;\n    while ((m = re.exec(bi))) { const c = parse(m[0]); if (c && c[3] > 0.02) out.push(c); }\n    if (!out.length) return null;\n    const picks = [out[0], out[out.length - 1]];\n    if (out.length > 2) picks.push(out[Math.floor(out.length / 2)]);\n    return picks;\n  };\n  const selOf = (el) => {\n    if (!el || el.nodeType !== 1) return '';\n    let s = el.tagName.toLowerCase();\n    if (el.id) s += '#' + el.id;\n    const cls = (el.getAttribute('class') || '').split(/\\s+/).filter(Boolean);\n    if (cls.length) s += '.' + cls.slice(0, 3).join('.');\n    const tid = el.getAttribute('data-testid'); if (tid) s += '[' + tid + ']';\n    const pid = el.getAttribute('data-pid') || el.getAttribute('data-platform') || el.getAttribute('data-mall');\n    if (pid) s += '[pid=' + pid + ']';\n    return s;\n  };\n  const results = [];\n  try { document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} }); } catch (e) {}\n  const dl = document.querySelector('#detail-layer');\n  const root = (dl && dl.classList.contains('active')) ? dl : document.body;\n  for (const el of root.querySelectorAll('*')) {\n    const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim().length > 0);\n    if (!own.length) continue;\n    const rawTxt = own.map((n) => n.textContent.trim()).join(' ');\n    const meaningful = rawTxt.replace(/[\\s\\p{P}\\p{S}\\p{Extended_Pictographic}\\uFE0F\\u200D]/gu, '');\n    if (!meaningful) continue;\n    const cs = getComputedStyle(el);\n    if (cs.display === 'none' || cs.visibility === 'hidden') continue;\n    const r = el.getBoundingClientRect();\n    if (r.width < 1 || r.height < 1) continue;\n    let hidden = false, op = 1;\n    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {\n      const acs = getComputedStyle(a);\n      if (acs.display === 'none' || acs.visibility === 'hidden' || parseFloat(acs.opacity) === 0) { hidden = true; break; }\n      op *= parseFloat(acs.opacity);\n      if (a.id === 'detail-layer' && !a.classList.contains('active')) { hidden = true; break; }\n    }\n    if (hidden || op < 0.05) continue;\n    const chain = [];\n    for (let a = el; a && a.nodeType === 1; a = a.parentElement) chain.push(a);\n    chain.reverse();\n    let poss = [[255, 255, 255, 1]];\n    for (const a of chain) {\n      const acs = getComputedStyle(a);\n      const bc = parse(acs.backgroundColor);\n      if (bc && bc[3] > 0.001) poss = poss.map((p) => over(bc, p));\n      const stops = bgStops(acs.backgroundImage);\n      if (stops) { const next = []; for (const p of poss) for (const s of stops) next.push(over(s, p)); poss = next.slice(0, 9); }\n    }\n    const seen = new Set();\n    poss = poss.filter((p) => { const k = hex(p); if (seen.has(k)) return false; seen.add(k); return true; });\n    const fgRaw = parse(cs.color); if (!fgRaw) continue;\n    const fs = parseFloat(cs.fontSize); const fw = parseInt(cs.fontWeight, 10) || 400;\n    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);\n    const need = large ? 3.0 : 4.5;\n    let worst = null;\n    for (const bg of poss) {\n      let fg = fgRaw;\n      if (op < 1) fg = [fg[0] * op + bg[0] * (1 - op), fg[1] * op + bg[1] * (1 - op), fg[2] * op + bg[2] * (1 - op), 1];\n      else fg = over(fgRaw, bg);\n      const cr = ratio(fg, bg);\n      if (!worst || cr < worst.cr) worst = { cr, fg, bg };\n    }\n    if (worst && worst.cr < need) {\n      const text = own.map((n) => n.textContent.trim()).join(' ').replace(/\\s+/g, ' ').slice(0, 46);\n      results.push({ screen: label, sel: selOf(el), text, fg: hex(worst.fg), bg: hex(worst.bg), ratio: Math.round(worst.cr * 100) / 100, need });\n    }\n  }\n  return results;\n}"
        v34_violations = {}

        def v34_settle(ms=300):
            v34_page.wait_for_timeout(ms)
            v34_page.evaluate("() => Promise.all(Array.from(document.images).filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 800); })))")
            v34_page.wait_for_timeout(80)

        def v34_check_contrast(label):
            res = v34_page.evaluate(v34_audit, label)
            v34_violations[label] = res
            sample = [(x['sel'], x['text'], x['fg'], x['bg'], x['ratio']) for x in res[:3]]
            check(len(res) == 0, f'v34 다크 대비 [{label}] 저대비 텍스트 0건 (위반 {len(res)}건) {sample if res else ""}')

        def v34_shot(name, full=False):
            sp = os.path.join(SHOTS, name)
            v34_page.screenshot(path=sp, full_page=full)
            shots_to_verify.append(sp)
            check(os.path.isfile(sp) and os.path.getsize(sp) > 20000, f'v34 스크린샷 {name} ({os.path.getsize(sp) if os.path.isfile(sp) else 0} bytes)')
            return sp

        v34_page.goto(base_url, wait_until='load')
        wait_app_ready(v34_page)
        v34_settle(450)
        check(v34_page.evaluate("document.documentElement.dataset.theme") == 'dark', 'v34: 다크 모드 컨텍스트(data-theme=dark)')
        v34_check_contrast('portal')

        v34_malls = [('coupbang', '새빵'), ('nava', '풀마켓'), ('12st', '타임픽'), ('otsinsa', '모노옷장'), ('alibana', '직구포트'), ('dept', '메종 상상 백화점'), ('lightning', '번개전자')]
        for pid, kname in v34_malls:
            if pid == 'dept':
                open_dept(v34_page)
            else:
                v34_page.locator('[data-testid="back-to-portal"]').first.click() if v34_page.locator('[data-testid="back-to-portal"]').count() else None
                v34_page.wait_for_timeout(220)
                v34_page.locator('[data-testid="nav-shop"]').click()
                v34_page.wait_for_selector('[data-testid="product-grid"]', timeout=6000)
                v34_page.locator('[data-testid="platform-chip-lightning"]' if pid == 'lightning' else f'[data-testid="platform-chip"][data-pid="{pid}"]').click()
            v34_page.wait_for_selector(f'[data-testid="mall-site"][data-platform="{pid}"]', timeout=6000)
            v34_settle(320)
            v34_check_contrast(f'mall:{pid}')
            if pid in ('nava', 'coupbang', 'alibana'):
                # 헤더 배경이 다크(흰색 고정 해소)인지 직접 확인
                hdr = v34_page.evaluate("() => { const h = document.querySelector('#app-header'); const cs = getComputedStyle(h); return {mall: h.getAttribute('data-mall'), bg: cs.backgroundImage + '|' + cs.backgroundColor, theme: document.documentElement.dataset.theme}; }")
                check(hdr['mall'] == pid and hdr['theme'] == 'dark' and 'rgb(255, 255, 255)' not in hdr['bg'].split('|')[1], f"v34: {kname} 몰 헤더 다크 배경 적용: {hdr['bg'][:90]}")
            # 이벤트/쿠폰 페이지 대비
            evb = v34_page.locator('[data-testid="platform-tab-event"]')
            if evb.count():
                evb.click(); v34_page.wait_for_timeout(320); v34_settle(200)
                v34_check_contrast(f'event:{pid}')
                v34_page.locator('[data-testid="platform-tab-home"]').click(); v34_page.wait_for_timeout(220)

        # 상세 · 장바구니 · 주문내역 · 월급·지갑 · 설정
        v34_page.locator('[data-testid="back-to-portal"]').first.click() if v34_page.locator('[data-testid="back-to-portal"]').count() else None
        v34_page.wait_for_timeout(220)
        v34_page.locator('[data-testid="nav-shop"]').click()
        v34_page.wait_for_selector('[data-testid="product-grid"]', timeout=6000)
        v34_page.locator('[data-testid="product-card"]').first.click()
        v34_page.wait_for_selector('#detail-layer.active [data-testid="detail-sheet"]', timeout=6000)
        v34_settle(320)
        v34_check_contrast('detail')
        v34_page.evaluate("() => { const sc = document.getElementById('detail-scroll'); if (sc) sc.scrollTop = sc.scrollHeight; }")
        v34_page.wait_for_timeout(220)
        v34_check_contrast('detail:bottom')
        v34_page.locator('#detail-layer .icon-btn[data-action="close-detail"]').first.click()
        v34_page.wait_for_timeout(280)
        v34_page.locator('[data-testid="nav-cart"]').click()
        v34_page.wait_for_timeout(320); v34_settle(180)
        v34_check_contrast('cart')
        open_my_orders(v34_page); v34_page.wait_for_timeout(320); v34_settle(180)
        v34_check_contrast('my_orders')
        open_my_account(v34_page); v34_page.wait_for_timeout(320); v34_settle(180)
        v34_check_contrast('wallet')
        open_my_settings(v34_page); v34_page.wait_for_timeout(320); v34_settle(180)
        v34_check_contrast('settings')
        open_my_legal(v34_page); v34_page.wait_for_timeout(320); v34_settle(180)
        v34_check_contrast('settings_legal')
        v34_total = sum(len(v) for v in v34_violations.values())
        check(v34_total == 0, f'v34: 다크 모드 전 화면 실효 배경 WCAG 대비 감사 — {len(v34_violations)}개 화면/상태 저대비 0건')
        check(not v34_err, f'v34 다크 감사 컨텍스트 콘솔/페이지 에러 0건: {v34_err[:3]}')

        # 스크린샷 127~132 (390×844 · 다크 중심 + 라이트 회귀 + 지갑 월급)
        v34_page.locator('[data-testid="nav-shop"]').click()
        v34_page.wait_for_selector('[data-testid="product-grid"]', timeout=6000)
        v34_settle(300)
        # 130 메인 포털 다크
        v34_page.evaluate("document.getElementById('main').scrollTop = 0")
        v34_page.wait_for_timeout(240)
        v34_shot('130-v34-main-dark-fixed.png')
        # 127 풀마켓 다크 (사용자가 짚은 화면)
        v34_page.locator('[data-testid="platform-chip"][data-pid="nava"]').click()
        v34_page.wait_for_selector('[data-testid="mall-site"][data-platform="nava"]', timeout=6000)
        v34_settle(450)
        v34_shot('127-v34-pulmarket-dark-fixed.png')
        # 128 새빵 다크
        v34_page.locator('[data-testid="back-to-portal"]').first.click(); v34_page.wait_for_timeout(260)
        v34_page.locator('[data-testid="platform-chip"][data-pid="coupbang"]').click()
        v34_page.wait_for_selector('[data-testid="mall-site"][data-platform="coupbang"]', timeout=6000)
        v34_settle(420)
        v34_shot('128-v34-saebbang-dark-fixed.png')
        # 129 직구포트 다크 (해외직구 스트립 포함)
        v34_page.locator('[data-testid="back-to-portal"]').first.click(); v34_page.wait_for_timeout(260)
        v34_page.locator('[data-testid="platform-chip"][data-pid="alibana"]').click()
        v34_page.wait_for_selector('[data-testid="mall-site"][data-platform="alibana"]', timeout=6000)
        v34_settle(420)
        v34_shot('129-v34-jikguport-dark-fixed.png')
        # 132 지갑/커리어 다크 — 새 월급(1,650,000원) + 기준 문구
        open_my_account(v34_page)
        v34_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v34_settle(360)
        v34_page.evaluate("document.getElementById('main').scrollTop = 0")
        v34_page.wait_for_timeout(220)
        w34_sal = v34_page.evaluate("() => ({salary: document.querySelector('[data-testid=\\\"career-salary\\\"]').innerText.trim(), basis: document.querySelector('[data-testid=\\\"career-salary-basis\\\"]').innerText.trim(), net: document.querySelector('[data-testid=\\\"net-salary\\\"]').innerText.trim()})")
        check(w34_sal['salary'] == '월급 1,650,000원' and w34_sal['net'] == '1,650,000원' and '세후 · 월세 제외 평균' in w34_sal['basis'],
              f"v34: 지갑 다크 — 새 월급 표기 {w34_sal}")
        v34_shot('132-v34-wallet-salaries-dark.png')
        # 131 라이트 모드 풀마켓 회귀 확인
        open_my_settings(v34_page); v34_page.wait_for_timeout(300)
        v34_page.click('[data-testid="theme-option-light"]'); v34_page.wait_for_timeout(240)
        v34_page.locator('[data-testid="nav-shop"]').click(); v34_page.wait_for_timeout(240)
        v34_page.locator('[data-testid="platform-chip"][data-pid="nava"]').click()
        v34_page.wait_for_selector('[data-testid="mall-site"][data-platform="nava"]', timeout=6000)
        v34_settle(400)
        l31 = v34_page.evaluate("() => { const h = document.querySelector('#app-header'); const cs = getComputedStyle(h); return {theme: document.documentElement.dataset.theme, bgImg: cs.backgroundImage, name: (document.querySelector('[data-testid=\\\"mall-name\\\"]') || {innerText: ''}).innerText.trim()}; }")
        check(l31['theme'] == 'light' and 'rgb(255, 255, 255)' in l31['bgImg'] and '풀마켓' in l31['name'], f"v34: 라이트 모드 풀마켓 헤더 회귀 없음(흰 그라데이션 유지): {l31}")
        v34_shot('131-v34-pulmarket-light-check.png')

        # 최상위 직급(Lv.21 재벌 2,000,000,000원) 숫자 오버플로·레이아웃 확인
        v34_page.evaluate("() => { localStorage.setItem('careerState', JSON.stringify({level: 21, score: 0, streak: 0, lastWorkDate: null, lastAccountedDate: null, lastPenaltyDate: null, lastPenalty: null, lastMonthlyPayMonth: null, totalScore: 630, totalWorkDays: 630, overtimeDays: 0})); }")
        v34_page.reload(wait_until='load')
        wait_app_ready(v34_page)
        open_my_account(v34_page)
        v34_page.wait_for_selector('[data-testid="wallet-screen"]', timeout=5000)
        v34_settle(320)
        v34_page.locator('[data-testid="career-ladder-toggle"]').click(); v34_page.wait_for_timeout(260)
        v34_big = v34_page.evaluate("""() => {
            const main = document.getElementById('main');
            const q = (s) => document.querySelector(s);
            const ov = (el) => el ? Math.max(0, el.scrollWidth - el.clientWidth) : 0;
            return {level: q('[data-testid="career-level"]').innerText.trim(), name: q('[data-testid="career-name"]').innerText.trim(),
                    salary: q('[data-testid="career-salary"]').innerText.trim(), basis: q('[data-testid="career-salary-basis"]').innerText.trim(),
                    net: q('[data-testid="net-salary"]').innerText.trim(),
                    mainOverflow: main.scrollWidth - main.clientWidth,
                    salaryOverflow: ov(q('[data-testid="career-salary"]')), basisOverflow: ov(q('[data-testid="career-salary-basis"]')),
                    netOverflow: ov(q('[data-testid="net-salary"]')), ladderSalOverflow: Math.max(...Array.from(document.querySelectorAll('.cl-sal')).map(ov)),
                    lastLadder: (q('[data-testid="career-ladder-item"][data-level="21"]') || {innerText: ''}).innerText.replace(/\\n/g, ' ').trim()};
        }""")
        check(v34_big['level'] == 'Lv.21' and v34_big['name'] == '재벌' and v34_big['salary'] == '월급 2,000,000,000원' and v34_big['net'] == '2,000,000,000원'
              and '배당·투자·임대' in v34_big['basis'] and v34_big['mainOverflow'] <= 1 and v34_big['salaryOverflow'] <= 1
              and v34_big['basisOverflow'] <= 1 and v34_big['netOverflow'] <= 1 and v34_big['ladderSalOverflow'] <= 1
              and '재벌' in v34_big['lastLadder'] and '2,000,000,000원' in v34_big['lastLadder'],
              f"v34: 최상위 Lv.21 재벌 2,000,000,000원 — 숫자 잘림·가로 넘침 0 ({v34_big})")
        high_v = v34_page.evaluate(v34_audit, 'wallet:lv21')
        check(len(high_v) == 0, f'v34 다크 대비 [wallet:lv21] 저대비 텍스트 0건 (위반 {len(high_v)}건)')
        check(not v34_err, f'v34 스크린샷·Lv.21 컨텍스트 콘솔/페이지 에러 0건: {v34_err[:3]}')
        v34_ctx.close()

        # ------------------------------------------------------------
        print('\n[16m] v35: 약관·배너 정리 · 설정 데이터 초기화(2단계) · app-ads.txt · 새 앱 아이콘 · 스크린샷 133~140')
        v35_files = [os.path.join(ROOT, n) for n in ('catalog.json', 'data.js', 'i18n.js', 'index.html', 'styles.css', 'sw.js', 'README.md', 'app-ads.txt')]
        for d in ('js', 'docs', 'src', 'tools'):
            for n in sorted(os.listdir(os.path.join(ROOT, d))):
                p = os.path.join(ROOT, d, n)
                if os.path.isfile(p) and os.path.splitext(n)[1].lower() in ('.js', '.md', '.py', '.json', '.html', '.txt'):
                    v35_files.append(p)
        v35_ad, v35_par = [], []
        for fp in v35_files:
            txt = open(fp, encoding='utf-8', errors='ignore').read()
            if 'adchoices' in txt.lower():
                v35_ad.append(os.path.relpath(fp, ROOT))
            for w in ('패러디', 'parody', 'パロディ', 'parodia'):
                if w in txt:
                    v35_par.append((os.path.relpath(fp, ROOT), w))
        check(v35_ad == [], f'v35: 소스·문서에 AdChoices 0건 {v35_ad[:3]}')
        check(v35_par == [], f'v35: 소스·문서에 패러디/parody 문구 0건 {v35_par[:3]}')
        aat_path = os.path.join(ROOT, 'app-ads.txt')
        aat_txt = open(aat_path, encoding='utf-8').read() if os.path.isfile(aat_path) else ''
        check(os.path.isfile(aat_path) and len(aat_txt.splitlines()) >= 3
              and all(l.strip().startswith('#') for l in aat_txt.splitlines() if l.strip())
              and '# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0' in aat_txt,
              'v35: app-ads.txt — 전부 주석 처리된 템플릿(활성 가짜 pub-ID 0건)')

        V35_AUDIT = r"""(sels) => {
  const parse = (s) => {
    if (!s) return null;
    const m = String(s).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s\/]+/).filter(Boolean).map(Number);
    if (p.length < 3 || p.some((x) => Number.isNaN(x))) return null;
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  };
  const over = (fg, bg) => { const a = fg[3]; return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const bgStops = (bi) => {
    if (!bi || bi === 'none' || !/gradient\(/.test(bi)) return null;
    const out = []; const re = /rgba?\([^)]+\)/g; let m;
    while ((m = re.exec(bi))) { const c = parse(m[0]); if (c && c[3] > 0.02) out.push(c); }
    if (!out.length) return null;
    return out.length > 2 ? [out[0], out[Math.floor(out.length / 2)], out[out.length - 1]] : out;
  };
  const results = [];
  for (const sel of sels) {
    for (const el of document.querySelectorAll(sel)) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const rr = el.getBoundingClientRect();
      if (rr.width < 1 || rr.height < 1) continue;
      const rawTxt = (el.textContent || '').trim();
      if (!rawTxt) continue;
      let hidden = false, op = 1;
      for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
        const acs = getComputedStyle(a);
        if (acs.display === 'none' || acs.visibility === 'hidden' || parseFloat(acs.opacity) === 0) { hidden = true; break; }
        op *= parseFloat(acs.opacity);
      }
      if (hidden || op < 0.05) continue;
      const chain = [];
      for (let a = el; a && a.nodeType === 1; a = a.parentElement) chain.push(a);
      chain.reverse();
      let poss = [[255, 255, 255, 1]];
      for (const a of chain) {
        const acs = getComputedStyle(a);
        const bc = parse(acs.backgroundColor);
        if (bc && bc[3] > 0.001) poss = poss.map((p) => over(bc, p));
        const stops = bgStops(acs.backgroundImage);
        if (stops) { const next = []; for (const p of poss) for (const s of stops) next.push(over(s, p)); poss = next.slice(0, 9); }
      }
      const fgRaw = parse(cs.color); if (!fgRaw) continue;
      const fs = parseFloat(cs.fontSize); const fw = parseInt(cs.fontWeight, 10) || 400;
      const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
      const need = large ? 3.0 : 4.5;
      let worst = null;
      for (const bg of poss) {
        let fg = fgRaw;
        if (op < 1) fg = [fg[0] * op + bg[0] * (1 - op), fg[1] * op + bg[1] * (1 - op), fg[2] * op + bg[2] * (1 - op), 1];
        else fg = over(fgRaw, bg);
        const cr = ratio(fg, bg);
        if (!worst || cr < worst.cr) worst = { cr, fg, bg };
      }
      if (worst && worst.cr < need) results.push({ sel, text: rawTxt.replace(/\s+/g, ' ').slice(0, 42), fg: hex(worst.fg), bg: hex(worst.bg), ratio: Math.round(worst.cr * 100) / 100, need });
    }
  }
  return results;
}"""
        V35_SELS = ['.settings-data-card h3', '.settings-data-desc', '.settings-data-scope', '.settings-reset-btn',
                    '.settings-accordion.open .sa-toggle', '.legal-body h4', '.legal-body .legal-meta', '.legal-body li', '.legal-body b',
                    '.reset-step-badge', '.reset-head h3', '.reset-lead', '.reset-scope li', '.reset-note',
                    '.reset-cancel-btn', '.reset-next-btn', '.reset-confirm-btn']

        def v35_shot(pg, name, full=False):
            sp = os.path.join(SHOTS, name)
            pg.screenshot(path=sp, full_page=full)
            shots_to_verify.append(sp)
            check(os.path.isfile(sp) and os.path.getsize(sp) > 20000, f'v35 스크린샷 {name} ({os.path.getsize(sp) if os.path.isfile(sp) else 0} bytes)')
            return sp

        # ---------- 라이트 컨텍스트: 메인 배너 · 백화점 · 설정/초기화 · 초기화 실행 ----------
        v35_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        v35_err = []
        v35_page = v35_ctx.new_page()
        v35_page.on('pageerror', lambda e: v35_err.append(f'pageerror: {e}'))
        v35_page.on('console', lambda m: v35_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v35_page.goto(base_url, wait_until='load')
        wait_app_ready(v35_page)
        v35_seed_js = """() => {
            const k = 'imaginary-shopping-v1';
            const s = JSON.parse(localStorage.getItem(k) || '{}');
            s.balance = 1234567; s.month = 4; s.shippingAddress = __FIXTURE__; s.wishlist = ['p1']; s.orders = []; s.cart = {}; s.theme = 'light'; s.onboarded = true;
            localStorage.setItem(k, JSON.stringify(s));
            localStorage.setItem('careerState', JSON.stringify({ level: 5, score: 12, streak: 3, lastWorkDate: '2026-12-24', lastAccountedDate: '2026-12-24', lastPenaltyDate: null, lastPenalty: null, lastMonthlyPayMonth: null, totalScore: 42, totalWorkDays: 7, overtimeDays: 1 }));
            localStorage.setItem('imaginary-shopping-lang', 'ko');
            localStorage.setItem('imaginary-shopping-osrm-v1', JSON.stringify({ test: { coords: [[37.5, 126.9], [37.6, 127.0]], km: 1.2 } }));
        }""".replace('__FIXTURE__', json.dumps(FIXTURE_ADDRESS, ensure_ascii=False))
        v35_page.evaluate(v35_seed_js)
        v35_page.reload(wait_until='load'); wait_app_ready(v35_page); wait_toasts_clear(v35_page)
        pre35 = v35_page.evaluate("() => ({saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1')), career: JSON.parse(localStorage.getItem('careerState')), lang: localStorage.getItem('imaginary-shopping-lang'), osrm: !!localStorage.getItem('imaginary-shopping-osrm-v1')})")
        check(pre35['saved']['balance'] == 1234567 and pre35['career']['level'] == 5 and pre35['lang'] == 'ko' and pre35['osrm'],
              f"v35: 초기화 전 심은 데이터 확인 — 잔액 {pre35['saved']['balance']:,} · 커리어 Lv.{pre35['career']['level']} · lang ko · OSRM 캐시")

        # 133 메인 화면: 하단 배너 AD + 광고 안내
        v35_page.evaluate("document.getElementById('main').scrollTop = 0"); v35_page.wait_for_timeout(260)
        banner35 = v35_page.evaluate("""() => {
            const banner = document.querySelector('[data-testid="bottom-ad-banner"]');
            const badge = banner.querySelector('[data-testid="bottom-ad-badge"]');
            const info = banner.querySelector('[data-testid="bottom-ad-info"]');
            const sponsor = banner.querySelector('.ba-sponsored');
            return { badgeText: badge.textContent.trim(), badgeFont: parseFloat(getComputedStyle(badge).fontSize), badgeH: badge.getBoundingClientRect().height,
                     infoAria: info.getAttribute('aria-label'), infoSize: Math.round(info.getBoundingClientRect().width),
                     sponsor: sponsor.textContent.trim(), bodyHasAdChoices: /adchoices/i.test(document.body.innerText) };
        }""")
        check(banner35['badgeText'] == 'AD' and banner35['badgeFont'] >= 15 and banner35['badgeH'] >= 15,
              f"v35: 하단 배너 15px 이상 AD 배지 유지: font={banner35['badgeFont']}px height={banner35['badgeH']}px")
        check(banner35['infoAria'] == '광고 안내' and banner35['infoSize'] >= 22 and banner35['sponsor'] == '광고 안내 · 상상 쇼핑 추천 광고' and not banner35['bodyHasAdChoices'],
              f"v35: 하단 배너 ⓘ aria-label '광고 안내' · 라벨 '광고 안내 · 상상 쇼핑 추천 광고' · 화면 AdChoices 0건: {banner35}")
        v35_shot(v35_page, '133-v35-main-ad-banner.png')

        # 134 백화점: 4개 오리지널 메종 (4개국어)
        open_dept(v35_page)
        v35_page.wait_for_selector('[data-testid="boutique-screen"]', timeout=6000)
        v35_page.wait_for_timeout(320)
        sub_ko = v35_page.inner_text('[data-testid="luxury-zone-sub-boutique"]').strip()
        body_ko = v35_page.inner_text('#main')
        check(sub_ko == '4개 오리지널 메종' and '패러디' not in body_ko,
              f"v35: 백화점 패션 존 라벨 '{sub_ko}' · 패러디 0건")
        v35_page.evaluate("() => IS_I18N.setPref('en')"); v35_page.wait_for_timeout(460)
        sub_en = v35_page.inner_text('[data-testid="luxury-zone-sub-boutique"]').strip()
        check(sub_en == '4 original maisons', f"v35: English 전환 시 '{sub_en}'")
        v35_page.evaluate("() => IS_I18N.setPref('ja')"); v35_page.wait_for_timeout(460)
        sub_ja = v35_page.inner_text('[data-testid="luxury-zone-sub-boutique"]').strip()
        v35_page.evaluate("() => IS_I18N.setPref('es')"); v35_page.wait_for_timeout(460)
        sub_es = v35_page.inner_text('[data-testid="luxury-zone-sub-boutique"]').strip()
        check(sub_ja == '4つのオリジナル・メゾン' and sub_es == '4 casas originales', f"v35: 4개국어 대응 — ja '{sub_ja}' · es '{sub_es}'")
        v35_page.evaluate("() => IS_I18N.setPref('ko')"); v35_page.wait_for_timeout(460)
        v35_page.evaluate("document.querySelector('[data-testid=\"luxury-zone-boutique\"]').scrollIntoView({block:'start'})"); v35_page.wait_for_timeout(220)
        v35_shot(v35_page, '134-v35-boutique-original-maisons.png')

        # 설정 탭: 보강된 개인정보처리방침 · 데이터 초기화 카드
        open_my_settings(v35_page)
        v35_page.wait_for_selector('[data-testid="settings-screen"]', timeout=5000)
        v35_page.wait_for_timeout(320)
        open_my_legal(v35_page)
        v35_page.click('[data-testid="settings-toggle-privacy"]'); v35_page.wait_for_timeout(260)
        privacy35 = v35_page.inner_text('[data-testid="settings-privacy-body"]')
        need_p = ['개인정보처리방침', 'Daum', '카카오', 't1.daumcdn.net', 'Nominatim', 'nominatim.openstreetmap.org', 'OSRM', 'router.project-osrm.org',
                  'tile.openstreetmap.org', 'OpenStreetMap', 'Leaflet', 'ADID/IDFA', 'Google AdMob', 'localStorage', 'sessionStorage',
                  'imaginary-shopping-v1', 'careerState', 'imaginary-shopping-lang', 'imaginary-shopping-osrm-v1', '모든 데이터 초기화', '가상 데이터 초기화']
        miss_p = [x for x in need_p if x not in privacy35]
        check(v35_page.locator('[data-testid="settings-panel-privacy"]').is_visible() and miss_p == [],
              f'v35: 개인정보처리방침 — 실제 외부 API 4종·저장 키·ADID/IDFA·AdMob 고지 노출 (누락 {miss_p[:4]} · {len(privacy35)}자)')
        v35_page.click('[data-testid="settings-toggle-terms"]'); v35_page.wait_for_timeout(260)
        terms35 = v35_page.inner_text('[data-testid="settings-terms-body"]')
        check('이용약관' in terms35 and 'v39' in terms35 and '2026년 12월 30일' in terms35 and '버전 v27' not in terms35 and '직업 선택' not in terms35,
              f'v35/v36: 이용약관 — 시행일 2026-12-30·v39 · 구버전(v27·직업 선택) 잔재 0 ({len(terms35)}자)')
        data_cell = v35_page.evaluate("""() => ({
            btn: (document.querySelector('[data-testid="settings-reset-btn"]') || {innerText: ''}).innerText.trim(),
            scope: (document.querySelector('[data-testid="settings-data-scope"]') || {innerText: ''}).innerText.trim(),
            version: (document.querySelector('[data-testid="settings-version"]') || {innerText: ''}).innerText.trim(),
            cache: (document.querySelector('[data-testid="settings-cache-version"]') || {innerText: ''}).innerText.trim(),
        })""")
        check(data_cell['btn'] == '모든 데이터 초기화 (기록 삭제)' and '테마·언어 설정' in data_cell['scope'] and '라이트' in data_cell['scope']
              and data_cell['version'] == 'v39' and data_cell['cache'] == 'is-cache-v39',
              f"v35/v36: 설정 탭 데이터 초기화 버튼·범위 안내(테마·언어 포함)·버전 v39 표시: {data_cell['btn']!r}")
        v35_audit_l = v35_page.evaluate(V35_AUDIT, V35_SELS)
        check(v35_audit_l == [], f'v35 라이트 설정/약관/개인정보 저대비 0건 (위반 {len(v35_audit_l)}건) {v35_audit_l[:3]}')
        v35_page.evaluate("document.querySelector('[data-testid=\"settings-accordion-privacy\"]').scrollIntoView({block:'start'})"); v35_page.wait_for_timeout(240)
        v35_shot(v35_page, '135-v35-settings-privacy-light.png')

        # 초기화 2단계 모달 — 1단계 취소 → 2단계 취소 → 확정
        def v35_open_reset():
            v35_page.locator('[data-testid="settings-reset-btn"]').scroll_into_view_if_needed()
            v35_page.wait_for_timeout(120)
            v35_page.click('[data-testid="settings-reset-btn"]')
            v35_page.wait_for_selector('#reset-layer.active [data-testid="reset-modal"]', timeout=4000)
            v35_page.wait_for_timeout(240)

        def v35_modal_info():
            return v35_page.evaluate("""() => {
                const m = document.querySelector('[data-testid="reset-modal"]');
                return { step: m.dataset.step, badge: m.querySelector('[data-testid="reset-step-badge"]').innerText.trim(),
                         title: m.querySelector('[data-testid="reset-modal-title"]').innerText.trim(),
                         lead: (m.querySelector('[data-testid="reset-lead"]') || {innerText: ''}).innerText.trim(),
                         note: (m.querySelector('[data-testid="reset-note"]') || {innerText: ''}).innerText.trim(),
                         scopeLi: Array.from(m.querySelectorAll('[data-testid="reset-scope"] li')).map(x => x.innerText.trim()),
                         btns: Array.from(m.querySelectorAll('.reset-actions button')).map(b => b.innerText.trim()),
                         layerActive: document.getElementById('reset-layer').classList.contains('active') };
            }""")

        def v35_keys():
            return v35_page.evaluate("() => ({saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1') || 'null'), career: JSON.parse(localStorage.getItem('careerState') || 'null'), lang: localStorage.getItem('imaginary-shopping-lang'), osrm: !!localStorage.getItem('imaginary-shopping-osrm-v1'), sess: sessionStorage.getItem('imaginary-shopping-bottom-ad-closed')})")

        v35_open_reset()
        m1 = v35_modal_info()
        check(m1['step'] == '1' and m1['badge'] == '1 / 2 단계' and m1['title'] == '모든 데이터 초기화' and len(m1['scopeLi']) == 4
              and any('테마·언어 설정' in x for x in m1['scopeLi']) and '되돌릴 수 없습니다' in m1['note']
              and m1['btns'] == ['취소', '다음 단계'],
              f'v35: 초기화 모달 1단계 — 제목·범위 4항목(테마·언어 포함)·되돌릴 수 없음·[취소, 다음 단계]: {m1}')
        am1 = v35_page.evaluate(V35_AUDIT, V35_SELS)
        check(am1 == [], f'v35 라이트 초기화 모달 1단계 저대비 0건 (위반 {len(am1)}건) {am1[:3]}')
        v35_shot(v35_page, '136-v35-reset-modal-light.png')
        v35_page.click('[data-testid="reset-cancel-btn"]'); v35_page.wait_for_timeout(480)
        k_after_c1 = v35_keys()
        check(not v35_page.locator('#reset-layer.active [data-testid="reset-modal"]').count() and k_after_c1['saved'] and k_after_c1['saved']['balance'] == 1234567
              and k_after_c1['career']['level'] == 5 and k_after_c1['lang'] == 'ko' and k_after_c1['osrm'],
              'v35: 1단계 취소 → 모달 닫힘 · 데이터 그대로 유지')

        v35_open_reset()
        v35_page.click('[data-testid="reset-next-btn"]'); v35_page.wait_for_timeout(300)
        m2 = v35_modal_info()
        check(m2['step'] == '2' and m2['badge'] == '2 / 2 단계' and m2['title'] == '정말 모든 데이터를 삭제할까요?' and '되돌릴 수 없습니다' in m2['note']
              and m2['btns'] == ['취소', '모든 데이터 삭제'],
              f'v35: 초기화 모달 2단계 — 최종 확인·[취소, 모든 데이터 삭제]: {m2}')
        am2 = v35_page.evaluate(V35_AUDIT, V35_SELS)
        check(am2 == [], f'v35 라이트 초기화 모달 2단계 저대비 0건 (위반 {len(am2)}건) {am2[:3]}')
        v35_page.click('[data-testid="reset-cancel-btn"]'); v35_page.wait_for_timeout(480)
        k_after_c2 = v35_keys()
        check(not v35_page.locator('#reset-layer.active [data-testid="reset-modal"]').count() and k_after_c2['saved'] and k_after_c2['saved']['balance'] == 1234567
              and k_after_c2['career']['level'] == 5 and k_after_c2['lang'] == 'ko',
              'v35: 2단계 취소 → 모달 닫힘 · 데이터 그대로 유지')

        # 세션 광고 기록까지 채운 뒤 확정 실행
        v35_page.evaluate("() => { sessionStorage.setItem('imaginary-shopping-bottom-ad-closed', '1'); sessionStorage.setItem('imaginary-shopping-interstitial-at', '12345'); }")
        k_before_run = v35_keys()
        check(k_before_run['sess'] == '1', 'v35: 확정 전 세션 광고 닫기 기록 존재')
        v35_open_reset()
        v35_page.click('[data-testid="reset-next-btn"]'); v35_page.wait_for_timeout(260)
        v35_page.click('[data-testid="reset-confirm-btn"]')
        v35_page.wait_for_timeout(900)
        v35_page.wait_for_load_state('load')
        wait_app_ready(v35_page)
        k_reset = v35_page.evaluate("() => ({saved: JSON.parse(localStorage.getItem('imaginary-shopping-v1') || 'null'), career: JSON.parse(localStorage.getItem('careerState') || 'null'), lang: localStorage.getItem('imaginary-shopping-lang'), osrm: localStorage.getItem('imaginary-shopping-osrm-v1'), sess: sessionStorage.getItem('imaginary-shopping-bottom-ad-closed'), sess2: sessionStorage.getItem('imaginary-shopping-interstitial-at'), theme: document.documentElement.dataset.theme})")
        rs = k_reset['saved'] or {}
        check(rs.get('balance') == 0 and rs.get('month') == 1 and rs.get('wishlist') == [] and rs.get('orders') == [] and rs.get('cart') == {}
              and rs.get('shippingAddress') is None and rs.get('theme') == 'light'
              and k_reset['lang'] is None and k_reset['osrm'] is None and k_reset['sess'] is None and k_reset['sess2'] is None
              and k_reset['career'] and k_reset['career']['level'] == 1 and k_reset['career']['score'] == 0 and k_reset['theme'] == 'light',
              f"v35: 모든 데이터 삭제 확정 → 잔액 0·장바구니/찜/주문/배송지 초기화 · language·OSRM 캐시·세션 기록 삭제 · 커리어 Lv.1 기본값 · 라이트 테마: saved={str(rs)[:120]} langs={k_reset['lang']} osrm={k_reset['osrm']} career={k_reset['career']}")
        check(header_wallet_aria(v35_page) == '상상페이 잔액 0원',
              f"v35: 초기화 후 잔액 0원 첫 상태 복구: {header_wallet_aria(v35_page)!r}")
        if v35_page.locator('[data-testid="address-skip-btn"]').count():
            v35_page.click('[data-testid="address-skip-btn"]'); v35_page.wait_for_timeout(380)
        wait_toasts_clear(v35_page)
        v35_page.evaluate("document.getElementById('main').scrollTop = 0"); v35_page.wait_for_timeout(220)
        v35_shot(v35_page, '140-v35-after-reset.png')

        # app-ads.txt 정적 배포 · manifest/icons/og 메타 브라우저 확인
        v35_assets = v35_page.evaluate("""async () => {
            const r = await fetch('app-ads.txt'); const t = await r.text();
            const man = await (await fetch('manifest.json')).json();
            const img = new Image(); img.src = 'icons/icon-512.png'; await img.decode();
            const mask = new Image(); mask.src = 'icons/icon-maskable-512.png'; await mask.decode();
            const links = Array.from(document.querySelectorAll('link[rel*="icon"]')).map(l => l.getAttribute('href'));
            const og = (document.querySelector('meta[property="og:image"]') || {}).content || '';
            const tw = (document.querySelector('meta[name="twitter:image"]') || {}).content || '';
            return { status: r.status, adsTxt: t, manifestIcons: man.icons.map(i => [i.src, i.sizes, i.purpose || '']),
                     imgW: img.naturalWidth, imgH: img.naturalHeight, maskW: mask.naturalWidth, maskH: mask.naturalHeight, links, og, tw };
        }""")
        ads_lines = [l.strip() for l in v35_assets['adsTxt'].splitlines() if l.strip()]
        check(v35_assets['status'] == 200 and len(ads_lines) > 0 and all(l.startswith('#') for l in ads_lines)
              and 'google.com, pub-XXXXXXXXXXXXXXXX' in v35_assets['adsTxt'],
              f"v35: app-ads.txt 정적 경로 200 응답 · 전부 주석 템플릿({len(ads_lines)}줄)")
        check(v35_assets['imgW'] == 512 and v35_assets['imgH'] == 512 and v35_assets['maskW'] == 512 and v35_assets['maskH'] == 512
              and any(i[0] == 'icons/icon-maskable-512.png' and i[2] == 'maskable' for i in v35_assets['manifestIcons'])
              and any(i[0] == 'icons/icon-192.png' and i[1] == '192x192' for i in v35_assets['manifestIcons'])
              and any(i[0] == 'icons/icon-512.png' and i[1] == '512x512' for i in v35_assets['manifestIcons'])
              and 'icons/icon.svg' in v35_assets['links'] and 'icons/favicon-32.png' in v35_assets['links']
              and 'icons/apple-touch-icon.png' in v35_assets['links']
              and v35_assets['og'].endswith('icons/share-thumbnail.png') and v35_assets['tw'].endswith('icons/share-thumbnail.png'),
              f"v35: 새 아이콘 배포 확인 — 512/maskable 512 로드 · manifest {len(v35_assets['manifestIcons'])}종 · link {v35_assets['links']} · og:image {v35_assets['og'][-40:]}")
        check(not v35_err, f'v35 라이트 컨텍스트 콘솔/페이지 에러 0건: {v35_err[:3]}')
        v35_ctx.close()

        # ---------- 다크 컨텍스트: 설정 탭·개인정보·초기화 모달 대비 ----------
        v35d_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v35d_ctx, MAIN_FIXTURE_BALANCE)
        v35d_ctx.add_init_script("try { const k='imaginary-shopping-v1'; const s=JSON.parse(localStorage.getItem(k)||'{}'); s.theme='dark'; localStorage.setItem(k, JSON.stringify(s)); } catch (e) {}")
        v35d_err = []
        v35d_page = v35d_ctx.new_page()
        v35d_page.on('pageerror', lambda e: v35d_err.append(f'pageerror: {e}'))
        v35d_page.on('console', lambda m: v35d_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v35d_page.goto(base_url, wait_until='load')
        wait_app_ready(v35d_page); wait_toasts_clear(v35d_page)
        open_my_settings(v35d_page)
        v35d_page.wait_for_selector('[data-testid="settings-screen"]', timeout=5000)
        v35d_page.wait_for_timeout(340)
        check(v35d_page.evaluate("document.documentElement.dataset.theme") == 'dark', 'v35: 다크 모드 컨텍스트 확인')
        open_my_legal(v35d_page)
        v35d_page.click('[data-testid="settings-toggle-privacy"]'); v35d_page.wait_for_timeout(280)
        ad_dark1 = v35d_page.evaluate(V35_AUDIT, V35_SELS)
        check(ad_dark1 == [], f'v35 다크 설정/개인정보/초기화 버튼 저대비 0건 (위반 {len(ad_dark1)}건) {ad_dark1[:3]}')
        v35d_page.evaluate("document.querySelector('[data-testid=\"settings-data-card\"]').scrollIntoView({block:'start'})"); v35d_page.wait_for_timeout(240)
        v35_shot(v35d_page, '137-v35-settings-data-dark.png')
        v35d_page.evaluate("document.querySelector('[data-testid=\"settings-accordion-privacy\"]').scrollIntoView({block:'start'})"); v35d_page.wait_for_timeout(240)
        v35_shot(v35d_page, '138-v35-settings-privacy-dark.png')
        v35d_page.locator('[data-testid="settings-reset-btn"]').scroll_into_view_if_needed(); v35d_page.wait_for_timeout(160)
        v35d_page.click('[data-testid="settings-reset-btn"]')
        v35d_page.wait_for_selector('#reset-layer.active [data-testid="reset-modal"]', timeout=4000)
        v35d_page.wait_for_timeout(260)
        ad_dark2 = v35d_page.evaluate(V35_AUDIT, V35_SELS)
        check(ad_dark2 == [], f'v35 다크 초기화 모달 1단계 저대비 0건 (위반 {len(ad_dark2)}건) {ad_dark2[:3]}')
        v35_shot(v35d_page, '139-v35-reset-modal-dark.png')
        v35d_page.click('[data-testid="reset-next-btn"]'); v35d_page.wait_for_timeout(300)
        ad_dark3 = v35d_page.evaluate(V35_AUDIT, V35_SELS)
        check(ad_dark3 == [], f'v35 다크 초기화 모달 2단계 저대비 0건 (위반 {len(ad_dark3)}건) {ad_dark3[:3]}')
        v35d_page.click('[data-testid="reset-cancel-btn"]'); v35d_page.wait_for_timeout(420)
        check(not v35d_err, f'v35 다크 컨텍스트 콘솔/페이지 에러 0건: {v35d_err[:3]}')
        v35d_ctx.close()

        # ------------------------------------------------------------
        print('\n[16n] v36: 상상 쇼핑 내부 메인 로고 적용 — 상단 헤더·설정 탭 앱 정보 · ㅅ 3개 삼각형 #0B2A6B/화이트 · 스크린샷 141~143')
        v36_shell = open(os.path.join(ROOT, 'js', 'shell.js'), encoding='utf-8').read()
        v36_icon = open(os.path.join(ROOT, 'icons', 'icon.svg'), encoding='utf-8').read()
        v36_bm_a = v36_shell.index('function brandMarkSvg()')
        v36_bm = v36_shell[v36_bm_a:v36_shell.index('\n}', v36_bm_a)]
        v36_paths = re.findall(r'<path d="([^"]+)"', v36_bm)
        v36_icon_paths = re.findall(r'<path d="([^"]+)"', v36_icon)
        check(v36_paths == v36_icon_paths and len(v36_paths) == 3 and '#0B2A6B' in v36_bm and '#FFFFFF' in v36_bm,
              f'v36: 소스 — brandMarkSvg ㅅ 3개 path가 icons/icon.svg와 일치 · 흰 배경 #FFFFFF / 딥 블루 #0B2A6B: {v36_paths}')
        check('linearGradient' not in v36_bm and 'bmG' not in v36_bm and '#ff3d71' not in v36_bm and '#ff9f43' not in v36_bm
              and 'M10.5 14.2' not in v36_shell,
              'v36: 소스 — 구 주황/핑크 쇼핑백 로고(그라데이션·쇼핑백 path) 완전 제거')

        V36_LOGO_JS = r"""() => {
            const mark = document.querySelector('#app-header .brand-mark');
            const svg = mark ? mark.querySelector('svg') : null;
            if (!mark || !svg) return { exists: false };
            const rect = svg.querySelector('rect');
            const paths = Array.from(svg.querySelectorAll('path'));
            const g = svg.querySelector('g');
            const cs = getComputedStyle(mark);
            const ps = paths[0] ? getComputedStyle(paths[0]) : null;
            return {
                exists: true,
                rectFill: rect ? rect.getAttribute('fill') : null,
                stroke: g ? g.getAttribute('stroke') : null,
                strokeStyle: ps ? ps.stroke : null,
                strokeW: g ? g.getAttribute('stroke-width') : null,
                paths: paths.map((p) => p.getAttribute('d')),
                bg: cs.backgroundColor, radius: cs.borderTopLeftRadius,
                borderW: cs.borderTopWidth, borderC: cs.borderTopColor,
                w: Math.round(mark.getBoundingClientRect().width), h: Math.round(mark.getBoundingClientRect().height),
                hasGradient: !!svg.querySelector('linearGradient, radialGradient'),
                title: (document.querySelector('#app-header .brand-title') || { innerText: '' }).innerText.trim(),
                sub: (document.querySelector('#app-header .brand-sub') || { innerText: '' }).innerText.trim(),
                navShopBag: (() => { const p = document.querySelector('[data-testid="nav-shop"] .nav-icon path'); return p ? p.getAttribute('d') : null; })(),
            };
        }"""

        V36_CONTRAST_JS = r"""([fg, bg]) => {
            const parse = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
            const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
            const a = parse(fg), b = parse(bg); const la = lum(a), lb = lum(b);
            return Math.round(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)) * 100) / 100;
        }"""

        def v36_shot(pg, name, full=False):
            sp = os.path.join(SHOTS, name)
            pg.screenshot(path=sp, full_page=full)
            shots_to_verify.append(sp)
            check(os.path.isfile(sp) and os.path.getsize(sp) > 20000, f'v36 스크린샷 {name} ({os.path.getsize(sp) if os.path.isfile(sp) else 0} bytes)')
            return sp

        # ---------- 라이트: 메인 헤더 로고 · 설정 앱 정보 카드 로고 · 몰 로고 무영향 ----------
        v36_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v36_ctx, MAIN_FIXTURE_BALANCE)
        v36_err = []
        v36_page = v36_ctx.new_page()
        v36_page.on('pageerror', lambda e: v36_err.append(f'pageerror: {e}'))
        v36_page.on('console', lambda m: v36_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v36_page.goto(base_url, wait_until='load')
        wait_app_ready(v36_page); wait_toasts_clear(v36_page)
        v36_page.evaluate("document.getElementById('main').scrollTop = 0"); v36_page.wait_for_timeout(240)

        lg36 = v36_page.evaluate(V36_LOGO_JS)
        check(lg36.get('exists') and lg36['rectFill'] == '#FFFFFF' and lg36['stroke'] == '#0B2A6B' and lg36['strokeStyle'] == 'rgb(11, 42, 107)'
              and lg36['paths'] == v36_icon_paths and not lg36['hasGradient'] and lg36['title'] == '상상 쇼핑' and lg36['sub'] == '가상 멀티플랫폼',
              f"v36 라이트: 헤더 로고 — 흰 배경 #FFFFFF · 딥 블루 #0B2A6B({lg36.get('strokeStyle')}) ㅅ 3개(icon.svg 동일) · 그라데이션 0 · 제목/부제 유지: {lg36}")
        check(lg36['bg'] == 'rgb(255, 255, 255)' and lg36['borderW'] == '1px' and '226, 232, 240' in (lg36['borderC'] or '')
              and lg36['radius'] == '10px' and lg36['w'] >= 30 and lg36['h'] >= 30,
              f"v36 라이트: .brand-mark 흰 배지 · 둥근 모서리 {lg36['radius']} · 1px #E2E8F0 보더 · {lg36['w']}×{lg36['h']}: bg={lg36['bg']} border={lg36['borderW']} {lg36['borderC']}")
        lg36_ratio = v36_page.evaluate(V36_CONTRAST_JS, ['rgb(11, 42, 107)', 'rgb(255, 255, 255)'])
        check(lg36_ratio >= 4.5, f'v36 라이트: 로고 심볼 #0B2A6B / #FFFFFF 대비 {lg36_ratio}:1 (≥4.5)')
        check(lg36['navShopBag'] and lg36['navShopBag'].startswith('M6 8h12l-1 11'),
              f"v36: 하단 탭 쇼핑(장바구니) 아이콘은 기존 그대로 유지: {lg36['navShopBag']}")
        v36_audit_l = v36_page.evaluate(V35_AUDIT, ['.brand-title', '.brand-sub'])
        check(v36_audit_l == [], f'v36 라이트 헤더 브랜드 텍스트 저대비 0건 (위반 {len(v36_audit_l)}건) {v36_audit_l[:3]}')
        v36_shot(v36_page, '141-v36-main-logo-light.png')

        # 설정 탭 앱 정보 카드 로고 (라이트) — v39: 설정 안 '정보 및 약관' 패널 → 앱 정보 아코디언
        open_my_settings(v36_page)
        v36_page.wait_for_selector('[data-testid="settings-screen"]', timeout=5000)
        v36_page.wait_for_timeout(320)
        open_my_legal(v36_page)
        set36_l = v36_page.evaluate("""() => {
            const box = document.querySelector('[data-testid="settings-app-brand"]');
            if (!box) return { exists: false };
            const svg = box.querySelector('.brand-mark svg');
            const mark = box.querySelector('.brand-mark');
            const cs = mark ? getComputedStyle(mark) : null;
            return { exists: true, visible: !!(box.offsetWidth && box.offsetHeight),
                     rectFill: svg && svg.querySelector('rect') ? svg.querySelector('rect').getAttribute('fill') : null,
                     stroke: svg && svg.querySelector('g') ? svg.querySelector('g').getAttribute('stroke') : null,
                     paths: svg ? svg.querySelectorAll('path').length : 0,
                     bg: cs ? cs.backgroundColor : null, w: mark ? Math.round(mark.getBoundingClientRect().width) : 0,
                     text: box.innerText.replace(/\\s+/g, ' ').trim(),
                     insideInfo: !!box.closest('[data-testid="settings-panel-info"]') };
        }""")
        check(set36_l.get('exists') and set36_l['visible'] and set36_l['rectFill'] == '#FFFFFF' and set36_l['stroke'] == '#0B2A6B'
              and set36_l['paths'] == 3 and set36_l['bg'] == 'rgb(255, 255, 255)' and set36_l['w'] >= 36
              and '상상 쇼핑' in set36_l['text'] and '가상 멀티플랫폼' in set36_l['text'] and set36_l['insideInfo'],
              f"v36 라이트: 설정 탭 앱 정보 카드 상단 앱 로고(settings-app-brand) — 흰 배지·#0B2A6B ㅅ 3개·{set36_l.get('w')}px: {set36_l}")

        # 개별 입점 몰 로고는 그대로 (새빵 등) · 포털 로고로 덮이지 않음
        v36_page.locator('[data-testid="nav-shop"]').click(); v36_page.wait_for_timeout(320)
        v36_page.locator('[data-testid="platform-chip"][data-pid="coupbang"]').click(); v36_page.wait_for_timeout(360)
        mall36 = v36_page.evaluate("""() => {
            const logo = document.querySelector('#app-header.mall-header .mall-logo .plogo');
            if (!logo) return { exists: false };
            return { exists: true, hasAppBlue: /0B2A6B/i.test(logo.outerHTML), html: logo.outerHTML.slice(0, 160), cls: logo.getAttribute('class') };
        }""")
        check(mall36.get('exists') and not mall36['hasAppBlue'] and mall36['cls'] == 'plogo',
              f"v36: 개별 몰(새빵) 헤더 로고는 기존 몰 로고 그대로(.plogo · 앱 딥 블루 0): {mall36}")
        v36_page.locator('[data-testid="back-to-portal"]').click(); v36_page.wait_for_timeout(320)
        check(not v36_err, f'v36 라이트 컨텍스트 콘솔/페이지 에러 0건: {v36_err[:3]}')
        v36_ctx.close()

        # ---------- 다크: 메인 헤더 로고 · 설정 탭 앱 정보 로고 ----------
        v36d_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v36d_ctx, MAIN_FIXTURE_BALANCE)
        v36d_ctx.add_init_script("try { const k='imaginary-shopping-v1'; const s=JSON.parse(localStorage.getItem(k)||'{}'); s.theme='dark'; localStorage.setItem(k, JSON.stringify(s)); } catch (e) {}")
        v36d_err = []
        v36d_page = v36d_ctx.new_page()
        v36d_page.on('pageerror', lambda e: v36d_err.append(f'pageerror: {e}'))
        v36d_page.on('console', lambda m: v36d_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v36d_page.goto(base_url, wait_until='load')
        wait_app_ready(v36d_page); wait_toasts_clear(v36d_page)
        v36d_page.evaluate("document.getElementById('main').scrollTop = 0"); v36d_page.wait_for_timeout(240)
        check(v36d_page.evaluate("document.documentElement.dataset.theme") == 'dark', 'v36: 다크 모드 컨텍스트 확인')
        d36 = v36d_page.evaluate(V36_LOGO_JS)
        check(d36.get('exists') and d36['rectFill'] == '#FFFFFF' and d36['stroke'] == '#0B2A6B' and d36['strokeStyle'] == 'rgb(11, 42, 107)'
              and d36['paths'] == v36_icon_paths and not d36['hasGradient'] and d36['bg'] == 'rgb(255, 255, 255)' and d36['w'] >= 30,
              f"v36 다크: 헤더 로고 — 다크 헤더 위 흰 배지(rgb 255,255,255) · 딥 블루 #0B2A6B ㅅ 3개 또렷 · {d36.get('w')}×{d36.get('h')}: border={d36.get('borderC')}")
        d36_ratio = v36d_page.evaluate(V36_CONTRAST_JS, ['rgb(11, 42, 107)', 'rgb(255, 255, 255)'])
        d36_audit = v36d_page.evaluate(V35_AUDIT, ['.brand-title', '.brand-sub'])
        check(d36_ratio >= 4.5 and d36_audit == [],
              f'v36 다크: 로고 대비 {d36_ratio}:1 · 헤더 브랜드 텍스트 저대비 {len(d36_audit)}건 {d36_audit[:2]}')
        v36_shot(v36d_page, '142-v36-main-logo-dark.png')

        open_my_settings(v36d_page)
        v36d_page.wait_for_selector('[data-testid="settings-screen"]', timeout=5000)
        v36d_page.wait_for_timeout(340)
        open_my_legal(v36d_page)
        v36d_page.evaluate("document.querySelector('[data-testid=\"settings-accordion-info\"]').scrollIntoView({block:'start'})"); v36d_page.wait_for_timeout(260)
        set36_d = v36d_page.evaluate("""() => {
            const box = document.querySelector('[data-testid="settings-app-brand"]');
            if (!box) return { exists: false };
            const svg = box.querySelector('.brand-mark svg');
            const mark = box.querySelector('.brand-mark');
            const cs = mark ? getComputedStyle(mark) : null;
            const rr = box.getBoundingClientRect();
            return { exists: true, visible: !!(box.offsetWidth && box.offsetHeight) && rr.bottom > 60 && rr.top < window.innerHeight,
                     rectFill: svg && svg.querySelector('rect') ? svg.querySelector('rect').getAttribute('fill') : null,
                     stroke: svg && svg.querySelector('g') ? svg.querySelector('g').getAttribute('stroke') : null,
                     paths: svg ? svg.querySelectorAll('path').length : 0,
                     bg: cs ? cs.backgroundColor : null, w: mark ? Math.round(mark.getBoundingClientRect().width) : 0,
                     text: box.innerText.replace(/\\s+/g, ' ').trim(),
                     boxBg: getComputedStyle(box).backgroundColor };
        }""")
        check(set36_d.get('exists') and set36_d['visible'] and set36_d['rectFill'] == '#FFFFFF' and set36_d['stroke'] == '#0B2A6B'
              and set36_d['paths'] == 3 and set36_d['bg'] == 'rgb(255, 255, 255)' and set36_d['w'] >= 36
              and '상상 쇼핑' in set36_d['text'] and '가상 멀티플랫폼' in set36_d['text'],
              f"v36 다크: 설정 탭 앱 정보 로고 — 흰 배지·#0B2A6B ㅅ 3개·{set36_d.get('w')}px · 박스 배경 {set36_d.get('boxBg')}: {set36_d}")
        set36_audit = v36d_page.evaluate(V35_AUDIT, ['.brand-title', '.brand-sub', '.settings-app-brand-text strong', '.settings-app-brand-text span'])
        check(set36_audit == [], f'v36 다크 설정 앱 정보 로고 텍스트 저대비 0건 (위반 {len(set36_audit)}건) {set36_audit[:3]}')
        v36_shot(v36d_page, '143-v36-settings-logo-dark.png')
        check(not v36d_err, f'v36 다크 컨텍스트 콘솔/페이지 에러 0건: {v36d_err[:3]}')
        v36d_ctx.close()

        # ------------------------------------------------------------
        print('\n[16o] v37: 할인 중복 표시 제거 · 가격 수학 불변식 · 해외 직배송 11개국 15개 공항 · 외곽 랜덤 납품업체·물류창고 · 스크린샷 144~147')
        v37_pricing = open(os.path.join(ROOT, 'js', 'pricing.js'), encoding='utf-8').read()
        v37_delivery = open(os.path.join(ROOT, 'delivery.js'), encoding='utf-8').read()
        check('function shouldShowDiscountTotal' in v37_pricing and 'function discountTotalRowHtml' in v37_pricing
              and 'function pricingMathErrors' in v37_pricing,
              'v37 소스: 할인 합계 2장 이상 규칙 + 가격 수학 불변식 검증 함수')
        check(v37_delivery.count("countryCode: '") == 15 and 'overseas-v37' in v37_delivery
              and 'originSector' in v37_delivery and 'warehouseSector' in v37_delivery,
              'v37 소스: 해외 직배송 15개 공항 허브 + 육지 방향 섹터 + 주문 시드 랜덤 플랜')

        def v37_shot(pg, name, full=False):
            sp = os.path.join(SHOTS, name)
            pg.screenshot(path=sp, full_page=full)
            shots_to_verify.append(sp)
            check(os.path.isfile(sp) and os.path.getsize(sp) > 20000, f'v37 스크린샷 {name} ({os.path.getsize(sp) if os.path.isfile(sp) else 0} bytes)')
            return sp

        # ---------- A. 장바구니 단일 쿠폰(직구포트 몰 전용 5%) — 중복 표시 없음 · 스크린샷 144 ----------
        v37_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v37_ctx, MAIN_FIXTURE_BALANCE)
        v37_err = []
        v37_page = v37_ctx.new_page()
        v37_page.on('pageerror', lambda e: v37_err.append(f'pageerror: {e}'))
        v37_page.on('console', lambda m: v37_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v37_page.goto(base_url, wait_until='load')
        wait_app_ready(v37_page); wait_toasts_clear(v37_page)

        open_product_detail(v37_page, 'p8')
        v37_page.locator('[data-testid="offer-row"][data-pid-test="alibana"]').click()
        v37_page.wait_for_selector('#detail-layer.active [data-testid="mall-sale-page"]', timeout=5000)
        v37_page.wait_for_timeout(360)
        check(v37_page.get_attribute('[data-testid="final-price"]', 'data-value') == '42000', 'v37: p8 노매드백 직구포트 기본 42,000원')
        v37_page.locator('[data-testid="mall-coupon-claim-btn"]').click()
        v37_page.wait_for_timeout(360)
        check(v37_page.get_attribute('[data-testid="final-price"]', 'data-value') == '39900'
              and v37_page.locator('#detail-layer [data-testid="detail-discount-total"]').count() == 0
              and '판매 페이지 전용 추가 쿠폰' in v37_page.inner_text('[data-testid="mall-coupon-item"]')
              and '5% 할인' in v37_page.inner_text('[data-testid="mall-coupon-item"]')
              and '-2,100원' in v37_page.inner_text('[data-testid="mall-coupon-item"]'),
              'v37: 몰 전용 5% 쿠폰 적용 → 최종 39,900원 · 상세 쿠폰 요약에 중복 합계 줄 없음(1장)')
        v37_page.locator('[data-testid="detail-add-cart-btn"]').click(); v37_page.wait_for_timeout(300)
        close_detail(v37_page)
        v37_page.locator('[data-testid="nav-cart"]').click()
        v37_page.wait_for_selector('[data-testid="cart-screen"]', timeout=5000)
        v37_page.wait_for_timeout(420)
        cart1 = v37_page.evaluate(r"""() => ({
            lines: Array.from(document.querySelectorAll('[data-testid="cart-summary"] [data-testid="cart-discount-line"]')).map(e => e.innerText.replace(/\s+/g, ' ')),
            totalCount: document.querySelectorAll('[data-testid="cart-discount-total"]').length,
            totalRowCount: document.querySelectorAll('[data-testid="cart-summary"] [data-discount-row="total"]').length,
            summaryText: document.querySelector('[data-testid="cart-summary"]').innerText,
            base: document.querySelector('[data-testid="cart-base-total"]').innerText,
            final: document.querySelector('[data-testid="cart-final-total"]').innerText,
            ship: document.querySelector('[data-testid="cart-shipping"]').innerText,
            activeTab: (document.querySelector('[data-testid="cart-platform-tab"].active') || {}).dataset ? document.querySelector('[data-testid="cart-platform-tab"].active').dataset.pidTest : ''
        })""")
        check(len(cart1['lines']) == 1 and '직구포트 판매 페이지 전용 5% 추가 쿠폰' in cart1['lines'][0] and '-2,100원' in cart1['lines'][0]
              and cart1['totalCount'] == 0 and cart1['totalRowCount'] == 0 and cart1['summaryText'].count('-2,100원') == 1
              and cart1['base'] == '42,000원' and cart1['final'] == '39,900원' and cart1['ship'] == '0원 (무료배송)',
              f"v37: 장바구니 쿠폰 1장 — 개별 쿠폰 줄만 표시(동일 금액 두 줄 중복 0) · 42,000-2,100=39,900원: {cart1}")
        wait_toasts_clear(v37_page)
        v37_page.evaluate("document.getElementById('main').scrollTop = 0"); v37_page.wait_for_timeout(220)
        v37_shot(v37_page, '144-v37-cart-no-dup-discount.png')

        v37_page.locator('[data-testid="cart-checkout-btn"]').click()
        v37_page.wait_for_selector('#pay-layer.active [data-testid="cart-pay-sheet"]', timeout=5000)
        v37_page.wait_for_timeout(360)
        cp1 = v37_page.evaluate(r"""() => ({
            minus: Array.from(document.querySelectorAll('[data-testid="cart-pay-breakdown"] .minus')).map(e => e.innerText.replace(/\s+/g, ' ')),
            total: document.querySelectorAll('[data-testid="cart-pay-discount-total"]').length,
            rows: document.querySelectorAll('[data-testid="cart-pay-breakdown"] [data-discount-row="total"]').length,
            text: document.querySelector('[data-testid="cart-pay-breakdown"]').innerText
        })""")
        check(len(cp1['minus']) == 1 and '-2,100원' in cp1['minus'][0] and cp1['total'] == 0 and cp1['rows'] == 0
              and cp1['text'].count('-2,100원') == 1 and '총 할인' not in cp1['text'],
              f"v37: 장바구니 합산 결제창 쿠폰 1장 — 개별 줄 1회·합계 줄 숨김: {cp1['text'].replace(chr(10), ' | ')}")
        v37_page.locator('.pay-header [data-action="close-cart-pay"]').click()
        layer_closed(v37_page, 'pay-layer'); v37_page.wait_for_timeout(260)

        v37_page.locator('[data-testid="nav-shop"]').click(); v37_page.wait_for_timeout(320)
        open_product_detail(v37_page, 'p8')
        v37_page.locator('[data-testid="offer-row"][data-pid-test="alibana"]').click(); v37_page.wait_for_timeout(390)
        v37_page.click('#detail-layer.active [data-testid="checkout-btn"]')
        v37_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
        v37_page.wait_for_timeout(340)
        pay1 = v37_page.evaluate(r"""() => {
            const bd = document.querySelector('#pay-layer .pay-breakdown');
            return { minus: Array.from(bd.querySelectorAll('.minus')).map(e => e.innerText.replace(/\s+/g, ' ')),
                     total: document.querySelectorAll('#pay-layer [data-testid="pay-discount-total"]').length,
                     rows: bd.querySelectorAll('[data-discount-row="total"]').length, text: bd.innerText };
        }""")
        check(len(pay1['minus']) == 1 and '-2,100원' in pay1['minus'][0] and pay1['total'] == 0 and pay1['rows'] == 0
              and pay1['text'].count('-2,100원') == 1 and '총 할인' not in pay1['text'],
              f"v37: 단일 결제창 쿠폰 1장 — 개별 줄 1회·합계 줄 숨김: {pay1['text'].replace(chr(10), ' | ')}")
        v37_page.locator('.pay-header [data-action="close-pay"]').click()
        layer_closed(v37_page, 'pay-layer'); v37_page.wait_for_timeout(220)
        close_detail(v37_page)

        # ---------- B. 복수 쿠폰(2장 이상) — 상세·장바구니·결제창에 '총 할인 합계' 소계 표시 ----------
        p1_setup = v37_page.evaluate(r"""() => {
            const p = findProduct('p1');
            const off = getOffer(p, 'coupbang');
            allCouponsForOffer(p, off).forEach(c => { state.claimedCoupons[c.id] = true; });
            const list = couponListWithStatus(p, off, off.price);
            const pick = getCouponPick(p.id, 'coupbang');
            pick.base = null; pick.stack = null; pick.card = null; pick.mall = null;
            for (const slot of ['base', 'stack', 'card']) {
                const best = list.filter(x => x.ok && x.amount > 0 && x.slot === slot).sort((a, b) => b.amount - a.amount)[0];
                if (best) pick[slot] = best.id;
            }
            const mc = mallCouponFor(p, off);
            if (mc) { state.claimedCoupons[mc.id] = true; pick.mall = mc.id; }
            persist();
            const q = offerQuote(p, off);
            return { price: off.price, pick: { ...pick }, lines: q.pr.lines.map(l => ({ slot: l.slot, label: l.label, amount: l.amount })),
                     discount: q.discount, final: q.final, lineSale: q.lineSale };
        }""")
        check(len(p1_setup['lines']) >= 2 and p1_setup['discount'] == sum(l['amount'] for l in p1_setup['lines'])
              and p1_setup['lineSale'] - p1_setup['discount'] + (p1_setup['final'] - (p1_setup['lineSale'] - p1_setup['discount'])) == p1_setup['final'],
              f"v37: p1 복수 쿠폰 조합 준비 — {len(p1_setup['lines'])}줄 · 할인 {p1_setup['discount']:,}원 · 최종 {p1_setup['final']:,}원")
        v37_page.reload(wait_until='load'); wait_app_ready(v37_page); wait_toasts_clear(v37_page)
        open_product_detail(v37_page, 'p1')
        v37_page.locator('[data-testid="offer-row"][data-pid-test="coupbang"]').click(); v37_page.wait_for_timeout(380)
        expand_detail_coupons(v37_page)
        v37_page.wait_for_timeout(260)
        det_b = v37_page.evaluate(r"""() => {
            const row = document.querySelector('#detail-layer [data-testid="detail-discount-total"]');
            const wrap = row ? row.closest('[data-discount-row="total"]') : null;
            return { count: document.querySelectorAll('#detail-layer [data-testid="detail-discount-total"]').length,
                     text: row ? row.innerText : '', label: wrap ? wrap.children[0].innerText : '',
                     borderStyle: wrap ? getComputedStyle(wrap).borderTopStyle : '', borderW: wrap ? getComputedStyle(wrap).borderTopWidth : '',
                     selected: document.querySelectorAll('#detail-layer [data-testid="coupon-item"][data-selected="true"]').length };
        }""")
        check(det_b['count'] == 1 and det_b['selected'] >= 2 and det_b['label'] == '총 할인 합계'
              and det_b['text'] == f"-{p1_setup['discount']:,}원" and det_b['borderStyle'] == 'dashed' and det_b['borderW'] != '0px',
              f"v37: 상세 쿠폰 요약 — 2장 이상일 때만 구분선 + 총 할인 합계 소계: {det_b}")
        v37_page.locator('[data-testid="detail-add-cart-btn"]').click(); v37_page.wait_for_timeout(300)
        close_detail(v37_page)
        v37_page.locator('[data-testid="nav-cart"]').click()
        v37_page.wait_for_selector('[data-testid="cart-screen"]', timeout=5000)
        v37_page.wait_for_timeout(380)
        if v37_page.locator('[data-testid="cart-platform-tab"][data-pid-test="coupbang"]').count() and \
                v37_page.locator('[data-testid="cart-platform-tab"].active').get_attribute('data-pid-test') != 'coupbang':
            v37_page.locator('[data-testid="cart-platform-tab"][data-pid-test="coupbang"]').click(); v37_page.wait_for_timeout(340)
        cart_b = v37_page.evaluate(r"""() => {
            const tot = document.querySelector('[data-testid="cart-summary"] [data-testid="cart-discount-total"]');
            const wrap = tot ? tot.closest('[data-discount-row="total"]') : null;
            const sm = document.querySelector('[data-testid="cart-summary"]');
            return { lines: document.querySelectorAll('[data-testid="cart-summary"] [data-testid="cart-discount-line"]').length,
                     totalCount: document.querySelectorAll('[data-testid="cart-discount-total"]').length,
                     text: tot ? tot.innerText : '', label: wrap ? wrap.children[0].innerText : '',
                     borderStyle: wrap ? getComputedStyle(wrap).borderTopStyle : '', borderW: wrap ? getComputedStyle(wrap).borderTopWidth : '',
                     summary: sm ? sm.innerText : '', bg: sm ? getComputedStyle(sm).backgroundColor : '',
                     labelColor: wrap ? getComputedStyle(wrap.children[0]).color : '', amountColor: tot ? getComputedStyle(tot).color : '' };
        }""")
        check(cart_b['lines'] >= 2 and cart_b['totalCount'] == 1 and cart_b['label'] == '총 할인 합계'
              and cart_b['text'] == f"-{p1_setup['discount']:,}원" and cart_b['borderStyle'] == 'dashed' and cart_b['borderW'] != '0px',
              f"v37: 장바구니 복수 쿠폰({cart_b['lines']}줄) — 구분선 + 총 할인 합계 소계 {cart_b['text']}: {cart_b['label']}")
        v37_light_ratio = v37_page.evaluate(V36_CONTRAST_JS, [cart_b['labelColor'], cart_b['bg']])
        v37_light_ratio2 = v37_page.evaluate(V36_CONTRAST_JS, [cart_b['amountColor'], cart_b['bg']])
        check(v37_light_ratio >= 4.5 and v37_light_ratio2 >= 4.5,
              f'v37 라이트: 총 할인 합계 소계 라벨 {v37_light_ratio}:1 · 금액 {v37_light_ratio2}:1 (≥4.5)')
        v37_b_audit = v37_page.evaluate(V35_AUDIT, ['.cs-row.discount-subtotal span'])
        check(v37_b_audit == [], f'v37 라이트: 총 할인 합계 소계 저대비 0건 (위반 {len(v37_b_audit)}건) {v37_b_audit[:2]}')

        v37_page.locator('[data-testid="cart-checkout-btn"]').click()
        v37_page.wait_for_selector('#pay-layer.active [data-testid="cart-pay-sheet"]', timeout=5000)
        v37_page.wait_for_timeout(340)
        cpb = v37_page.evaluate(r"""() => {
            const tot = document.querySelector('#pay-layer [data-testid="cart-pay-discount-total"]');
            const wrap = tot ? tot.closest('[data-discount-row="total"]') : null;
            return { totalCount: document.querySelectorAll('#pay-layer [data-testid="cart-pay-discount-total"]').length,
                     rows: document.querySelectorAll('#pay-layer [data-testid="cart-pay-breakdown"] [data-discount-row="total"]').length,
                     text: tot ? tot.innerText : '', label: wrap ? wrap.children[0].innerText : '',
                     borderStyle: wrap ? getComputedStyle(wrap).borderTopStyle : '',
                     minus: document.querySelectorAll('#pay-layer [data-testid="cart-pay-breakdown"] .minus').length };
        }""")
        check(cpb['totalCount'] == 1 and cpb['rows'] == 1 and cpb['minus'] == cart_b['lines'] and cpb['label'] == '총 할인 합계'
              and cpb['text'] == f"-{p1_setup['discount']:,}원" and cpb['borderStyle'] == 'dashed',
              f"v37: 장바구니 합산 결제창 복수 쿠폰 — 구분선 + 총 할인 합계 소계: {cpb}")
        v37_page.locator('.pay-header [data-action="close-cart-pay"]').click()
        layer_closed(v37_page, 'pay-layer'); v37_page.wait_for_timeout(240)

        v37_page.locator('[data-testid="nav-shop"]').click(); v37_page.wait_for_timeout(320)
        open_product_detail(v37_page, 'p1')
        v37_page.locator('[data-testid="offer-row"][data-pid-test="coupbang"]').click(); v37_page.wait_for_timeout(380)
        v37_page.click('#detail-layer.active [data-testid="checkout-btn"]')
        v37_page.wait_for_selector('#pay-layer.active [data-testid="pay-sheet"]', timeout=5000)
        v37_page.wait_for_timeout(340)
        payb = v37_page.evaluate(r"""() => {
            const tot = document.querySelector('#pay-layer [data-testid="pay-discount-total"]');
            const wrap = tot ? tot.closest('[data-discount-row="total"]') : null;
            return { totalCount: document.querySelectorAll('#pay-layer [data-testid="pay-discount-total"]').length,
                     rows: document.querySelectorAll('#pay-layer .pay-breakdown [data-discount-row="total"]').length,
                     text: tot ? tot.innerText : '', label: wrap ? wrap.children[0].innerText : '',
                     borderStyle: wrap ? getComputedStyle(wrap).borderTopStyle : '',
                     minus: document.querySelectorAll('#pay-layer .pay-breakdown .minus').length };
        }""")
        check(payb['totalCount'] == 1 and payb['rows'] == 1 and payb['minus'] == cart_b['lines'] and payb['label'] == '총 할인 합계'
              and payb['text'] == f"-{p1_setup['discount']:,}원" and payb['borderStyle'] == 'dashed',
              f"v37: 단일 결제창 복수 쿠폰 — 구분선 + 총 할인 합계 소계: {payb}")
        v37_page.locator('.pay-header [data-action="close-pay"]').click()
        layer_closed(v37_page, 'pay-layer'); v37_page.wait_for_timeout(220)
        close_detail(v37_page)

        # ---------- C. 가격 수학 불변식 전수 자동 검증 (pricing.js pricingMathErrors) ----------
        math_audit = v37_page.evaluate(r"""() => {
            const oldClaimed = JSON.parse(JSON.stringify(state.claimedCoupons || {}));
            const oldPicks = JSON.parse(JSON.stringify(state.couponPicks || {}));
            const oldStates = JSON.parse(JSON.stringify(state.couponStates || {}));
            const products = [...IS.BASE_PRODUCTS, ...IS.ELEC_PRODUCTS];
            const errors = [];
            let combos = 0, offersN = 0, withMulti = 0, withMall = 0, withFixed = 0, withPercent = 0, freeBoundary = 0, maxLines = 0;
            for (const p of products) {
                for (const off of p.offers) {
                    platformCouponsFor(off.pid).forEach(c => { state.claimedCoupons[c.id] = true; });
                    const cs = getCState(p.id, off); if (cs) cs.secretUnlocked = true;
                    const mc = mallCouponFor(p, off); if (mc) state.claimedCoupons[mc.id] = true;
                }
            }
            const slotIds = (p, off, amt) => {
                const list = allCouponsForOffer(p, off).filter(c => couponEligibility(c, p, amt).ok && calcCouponAmount(c, amt) > 0);
                const pick = { base: null, stack: null, card: null, mall: null };
                for (const slot of ['base', 'stack', 'card']) {
                    const best = list.filter(c => couponSlotOf(c) === slot).sort((a, b) => calcCouponAmount(b, amt) - calcCouponAmount(a, amt))[0];
                    if (best) pick[slot] = best.id;
                }
                const mall = mallCouponFor(p, off);
                if (mall && calcCouponAmount(mall, amt) > 0) pick.mall = mall.id;
                return pick;
            };
            const combosOf = (full) => {
                const keys = ['base', 'stack', 'card', 'mall'];
                const zero = { base: null, stack: null, card: null, mall: null };
                const out = [Object.assign({}, zero)];
                for (const k of keys) if (full[k]) out.push(Object.assign({}, zero, { [k]: full[k] }));
                for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
                    if (full[keys[i]] && full[keys[j]]) out.push(Object.assign({}, zero, { [keys[i]]: full[keys[i]], [keys[j]]: full[keys[j]] }));
                }
                out.push(Object.assign({}, full));
                return out;
            };
            for (const p of products) {
                for (const off of p.offers) {
                    offersN++;
                    const price = Number(off.price) || 0;
                    const th = shippingFor(off.pid, 0).freeThreshold;
                    const qs = new Set([1, 2, 3]);
                    if (price > 0 && th > 0) {
                        const qBelow = Math.max(1, Math.floor((th - 1) / price));
                        const qAt = Math.ceil(th / price);
                        [qBelow, qBelow + 1, qAt, qAt + 1].forEach(q => { if (q >= 1 && q <= 99) qs.add(q); });
                    }
                    const pickState = getCouponPick(p.id, off.pid);
                    for (const qty of [...qs]) {
                        const amt = price * qty;
                        const full = slotIds(p, off, amt);
                        for (const combo of combosOf(full)) {
                            pickState.base = combo.base; pickState.stack = combo.stack; pickState.card = combo.card; pickState.mall = combo.mall;
                            combos++;
                            const q = offerQuote(p, off, qty);
                            const errs = pricingMathErrors(p, off, qty);
                            if (errs.length && errors.length < 20) errors.push(...errs);
                            // 무료배송 경계: 쿠폰 할인 전 상품금액 기준
                            const policyFree = amt >= q.freeThreshold;
                            if (q.freeShipping !== policyFree || q.shipping !== (policyFree ? 0 : q.pr.policyFee)) {
                                if (errors.length < 20) errors.push(`${p.id}/${off.pid} x${qty}: ship boundary mismatch (free=${q.freeShipping}, amt=${amt}, th=${q.freeThreshold})`);
                            }
                            if (policyFree) freeBoundary++;
                            if (q.pr.lines.length >= 2) withMulti++;
                            if (q.pr.lines.some(l => l.slot === 'mall')) withMall++;
                            if (q.pr.lines.some(l => l.kind === 'fixed')) withFixed++;
                            if (q.pr.lines.some(l => l.kind === 'platform' || l.kind === 'stack' || l.kind === 'card' || l.kind === 'secret' || l.kind === 'brand' || l.kind === 'category')) withPercent++;
                            if (q.pr.lines.length > maxLines) maxLines = q.pr.lines.length;
                        }
                    }
                    pickState.base = null; pickState.stack = null; pickState.card = null; pickState.mall = null;
                }
            }
            state.claimedCoupons = oldClaimed; state.couponPicks = oldPicks; state.couponStates = oldStates; persist();
            return { products: products.length, offers: offersN, combos, errCount: errors.length, errors: errors.slice(0, 12),
                     withMulti, withMall, withFixed, withPercent, freeBoundary, maxLines };
        }""")
        check(math_audit['errCount'] == 0 and math_audit['combos'] >= 5000 and math_audit['withMulti'] >= 100
              and math_audit['withMall'] >= 100 and math_audit['withFixed'] >= 50 and math_audit['withPercent'] >= 100
              and math_audit['freeBoundary'] >= 50 and math_audit['maxLines'] >= 3,
              f"v37: 가격 수학 불변식 전수 검증 — {math_audit['products']}종·{math_audit['offers']}몰×수량·{math_audit['combos']}조합 오차 0건 "
              f"(복수 {math_audit['withMulti']}·몰전용 {math_audit['withMall']}·정액 {math_audit['withFixed']}·정률 {math_audit['withPercent']}·무료배송경계 {math_audit['freeBoundary']}·최대줄 {math_audit['maxLines']}) errs={math_audit['errors']}")
        check(not v37_err, f'v37 라이트 컨텍스트 콘솔/페이지 에러 0건: {v37_err[:3]}')
        v37_ctx.close()

        # ---------- D. 해외 직배송 다국가 분산·외곽 랜덤 좌표·경로 스크린샷 145~147 ----------
        v37d_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v37d_ctx, MAIN_FIXTURE_BALANCE)
        v37d_err = []
        v37d_page = v37d_ctx.new_page()
        v37d_page.on('pageerror', lambda e: v37d_err.append(f'pageerror: {e}'))
        v37d_page.on('console', lambda m: v37d_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v37d_page.goto(base_url, wait_until='load')
        wait_app_ready(v37d_page); wait_toasts_clear(v37d_page)

        sim = v37d_page.evaluate(r"""() => {
            const D = window.DELIVERY;
            const bearingDeg = (lat1, lng1, lat2, lng2) => {
                const r1 = lat1 * Math.PI / 180, r2 = lat2 * Math.PI / 180, dl = (lng2 - lng1) * Math.PI / 180;
                const y = Math.sin(dl) * Math.cos(r2), x = Math.cos(r1) * Math.sin(r2) - Math.sin(r1) * Math.cos(r2) * Math.cos(dl);
                return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
            };
            const cats = ['테크', '패션', '식품', '리빙', '가전'];
            const plans = [];
            const sectorBad = [];
            const byHub = {};
            for (let i = 0; i < 10; i++) {
                const order = { id: `SS-20261226-${String(i + 1).padStart(4, '0')}`, productId: 'p' + (i + 1), category: cats[i % cats.length],
                                name: 'sim' + i, createdAt: 1766700000000 + i * 60000, platform: 'alibana', overseas: true };
                const plan = D.buildOverseasPlan(order);
                const hub = D.OVERSEAS_BY_COUNTRY[plan.countryCode].find(h => h.id === plan.hubId);
                const chk = (pt, sec, tag) => {
                    const b = bearingDeg(hub.airport.lat, hub.airport.lng, pt.lat, pt.lng);
                    const km = D.haversineKm([hub.airport.lat, hub.airport.lng], [pt.lat, pt.lng]);
                    if (!(b >= sec.angle[0] - 0.05 && b <= sec.angle[1] + 0.05 && km >= sec.radius[0] - 0.05 && km <= sec.radius[1] + 0.05)) {
                        sectorBad.push({ code: plan.code, tag, b, km, sec });
                    }
                };
                chk(plan.origin, hub.originSector, 'origin');
                chk(plan.warehouse, hub.warehouseSector, 'warehouse');
                if (plan.airport.lat !== hub.airport.lat || plan.airport.lng !== hub.airport.lng) sectorBad.push({ code: plan.code, tag: 'airport' });
                plans.push({ id: order.id, cat: order.category, cc: plan.countryCode, code: plan.code, hub: plan.hubId, country: plan.country, city: plan.city,
                             origin: [plan.origin.lat, plan.origin.lng, plan.origin.name], warehouse: [plan.warehouse.lat, plan.warehouse.lng, plan.warehouse.name],
                             airport: [plan.airport.lat, plan.airport.lng] });
                (byHub[plan.hubId] = byHub[plan.hubId] || []).push(plan);
            }
            const sameHub = Object.entries(byHub).filter(([, v]) => v.length > 1).map(([k, v]) => ({
                hub: k, n: v.length,
                distinctOrigin: new Set(v.map(x => x.origin.lat + ',' + x.origin.lng)).size,
                distinctWarehouse: new Set(v.map(x => x.warehouse.lat + ',' + x.warehouse.lng)).size
            }));
            const o0 = { id: 'SS-20261226-0001', productId: 'p1', category: '테크', name: 'sim0', createdAt: 1766700000000, platform: 'alibana', overseas: true };
            const a = D.buildOverseasPlan(o0), b = D.buildOverseasPlan(o0);
            // createDelivery 저장 + buildRouteSpec 일치
            const dest = { roadAddress: '서울 양천구 신정로 123', detailAddress: '101동 1203호', sido: '서울특별시', sigungu: '양천구', lat: 37.527, lng: 126.856 };
            const ord = Object.assign({}, o0, { delivery: { progress: 0, at: Date.now(), speed: 1 } });
            ord.delivery = D.createDelivery(ord, dest, D.MOVE_BASE_MS);
            const stored = !!(ord.delivery.overseas && ord.delivery.overseas.version === 'v37' && ord.delivery.overseas.code === a.code
                              && ord.delivery.overseas.origin.lat === a.origin.lat && ord.delivery.overseas.warehouse.lng === a.warehouse.lng);
            const spec = D.buildRouteSpec(ord, dest);
            const nodeCheck = spec.nodes.length === 6 && spec.nodes[0].lat === a.origin.lat && spec.nodes[0].lng === a.origin.lng
                              && spec.nodes[1].lat === a.warehouse.lat && spec.nodes[1].lng === a.warehouse.lng
                              && spec.nodes[2].lat === a.airport.lat && spec.nodes[2].lng === a.airport.lng
                              && spec.nodes[3].name === '인천국제공항 (ICN)' && spec.nodes[5].name === dest.roadAddress + ' ' + dest.detailAddress
                              && spec.rawLegs.map(l => l.mode).join(',') === 'truck,truck,plane,truck,truck';
            return { nCountries: new Set(plans.map(x => x.cc)).size, countries: [...new Set(plans.map(x => x.country))],
                     hubs: plans.map(x => x.code), plans, sectorBad, sameHub, deterministic: JSON.stringify(a) === JSON.stringify(b),
                     stored, nodeCheck, nodes: spec.nodes.map(n => ({ role: n.role, name: n.name, lat: n.lat, lng: n.lng })),
                     legs: spec.rawLegs.map(l => l.mode), cityLabel: spec.cityLabel };
        }""")
        check(sim['nCountries'] >= 5 and len(set(sim['hubs'])) >= 5 and sim['sectorBad'] == [],
              f"v37: 주문 10건 시뮬레이션 — {sim['nCountries']}개국 {len(set(sim['hubs']))}개 공항으로 분산 {sim['countries']} · 공항 {sim['hubs']} · 섹터 위반 0 {sim['sectorBad'][:2]}")
        check(all(x['distinctOrigin'] == x['n'] and x['distinctWarehouse'] == x['n'] for x in sim['sameHub']) and len(sim['sameHub']) >= 1,
              f"v37: 같은 나라·같은 공항이라도 주문마다 외곽 납품업체·물류창고 좌표가 다름: {sim['sameHub']}")
        check(sim['deterministic'] and sim['stored'] and sim['nodeCheck'],
              f"v37: 주문 시드 결정적 플랜 · order.delivery.overseas 고정 저장 · 6거점 경로(납품업체→물류창고→해외공항→ICN→지역거점→배송지): {sim['cityLabel']} · {sim['nodes'][:3]}")
        sample = next((x for x in sim['plans'] if x['code'] == 'FRA'), sim['plans'][0])
        check(any(x['code'] == 'FRA' for x in sim['plans']) or any(x['code'] in ('CDG', 'MXP', 'LHR', 'AMS') for x in sim['plans']),
              f"v37: 유럽발 직배송 공항 포함: {sample['code']} {sample['country']} {sample['city']} 외곽 ({sample['origin'][0]}, {sample['origin'][1]}) → {sample['airport']}")

        # 스크린샷용: FRA(EU) · US(LAX/JFK) · JP(NRT/KIX) 시드 3건을 실제 플랜으로 생성해 주문 주입
        inject = v37d_page.evaluate(r"""() => {
            const D = window.DELIVERY;
            const findSeed = (wants, cats) => {
                for (let i = 0; i < 8000; i++) {
                    const category = cats[i % cats.length];
                    const order = { id: `SS-20261226-V${i}`, productId: 'p8', category, name: '노매드백 미니 크로스백', createdAt: 1766800000000 + i * 1000,
                                    platform: 'alibana', overseas: true };
                    const plan = D.buildOverseasPlan(order);
                    if (wants.includes(plan.code)) return { order, plan };
                }
                return null;
            };
            const picks = [
                ['eu', findSeed(['FRA', 'CDG', 'AMS', 'MXP', 'LHR'], ['패션', '가전', '리빙'])],
                ['us', findSeed(['LAX', 'JFK'], ['테크', '패션', '가전'])],
                ['jp', findSeed(['NRT', 'KIX'], ['테크', '가전', '식품'])]
            ];
            const made = [];
            for (const [tag, s] of picks) {
                if (!s) { made.push({ tag, missing: true }); continue; }
                const so = s.order;
                const order = {
                    id: so.id, createdAt: so.createdAt, productId: 'p8', name: '노매드백 미니 크로스백', brand: '노매드백',
                    img: 'assets/products/p8.webp', category: so.category, isAd: false, platform: 'alibana', platformName: '직구포트',
                    routeType: 'overseas', overseas: true, msrp: 59000, basePrice: 42000, shipping: 0, freeShipping: true, freeThreshold: 40000,
                    discounts: 2100, discountLines: [{ id: 'mall-alibana-p8', slot: 'mall', kind: 'mall', label: '직구포트 판매 페이지 전용 5% 추가 쿠폰', amount: 2100 }],
                    final: 39900, savings: 0, rate: 0, monthlyIncome: 1650000, spentAfter: 0, spentRatio: 0, method: '상상페이 머니',
                    delivery: { progress: 0, at: Date.now(), speed: 1 }
                };
                order.delivery = newDeliveryState(order);
                const ov = order.delivery.overseas;
                state.orders.unshift(order);
                made.push({ tag, id: order.id, code: ov.code, country: ov.country, city: ov.city, region: ov.region,
                            origin: ov.origin, warehouse: ov.warehouse, airport: ov.airport });
            }
            persist(); renderNav(); renderMain();
            return made;
        }""")
        check(all(not m.get('missing') for m in inject) and len(inject) == 3,
              f"v37: 스크린샷용 해외 주문 3건(EU/US/JP) 생성 — {[(m.get('tag'), m.get('code'), m.get('country'), m.get('city')) for m in inject]}")

        v37_route_summaries = {}
        for tag, shot_name in [('eu', '145-v37-overseas-route-eu.png'), ('us', '146-v37-overseas-route-us-jp.png'), ('jp', '147-v37-overseas-route-jp.png')]:
            mk = next(m for m in inject if m.get('tag') == tag)
            open_my_orders(v37d_page)
            v37d_page.wait_for_selector('[data-testid="order-card"]', timeout=5000)
            v37d_page.wait_for_timeout(320)
            v37d_page.locator(f'[data-testid="track-btn"][data-id="{mk["id"]}"]').click()
            v37d_page.wait_for_selector('#track-layer.active [data-testid="track-sheet"]:not([data-loading])', timeout=30000)
            v37d_page.wait_for_timeout(700)
            v37d_page.wait_for_function("document.querySelectorAll('#track-map .leaflet-overlay-pane path').length >= 2", timeout=12000)
            rt_info = v37d_page.evaluate(r"""(id) => {
                const order = state.orders.find(o => o.id === id);
                const route = state.tracking.route;
                const plane = route.legs.find(l => l.mode === 'plane');
                const d = order.delivery;
                d.progress = (plane.pStart + plane.pEnd) / 2;
                d.dwellIdx = route.legs.indexOf(plane);
                d.dwellLeft = 0; d.at = Date.now();
                persist(); tickTracking();
                return { routeType: route.type, cityLabel: route.cityLabel, totalKm: Math.round(route.totalKm),
                         nodes: route.nodes.map(n => ({ role: n.role, name: n.name, lat: n.lat, lng: n.lng })),
                         legs: route.legs.map(l => ({ mode: l.mode, from: l.fromName, to: l.toName, source: l.source, segs: l.segs.map(s => s.length) })),
                         sources: route.sources, ov: order.delivery.overseas && { code: order.delivery.overseas.code, origin: order.delivery.overseas.origin, warehouse: order.delivery.overseas.warehouse, airport: order.delivery.overseas.airport } };
            }""", mk['id'])
            map_info = v37d_page.evaluate("() => { const c = trackMap.getCenter(); const b = trackMap.getBounds(); return { shift: state.tracking.route._lngShift || 0, centerLng: Math.round(c.lng * 10) / 10, centerLat: Math.round(c.lat * 10) / 10, west: Math.round(b.getWest() * 10) / 10, east: Math.round(b.getEast() * 10) / 10 }; }")
            v37d_page.wait_for_timeout(320)
            wait_toasts_clear(v37d_page)
            v37d_page.wait_for_timeout(200)
            if tag == 'us':
                check(map_info['shift'] == -360 and -260 < map_info['centerLng'] < -100 and map_info['east'] <= 0,
                      f"v37 US 태평양 횡단 지도 — 날짜변경선 연속 프레임(shift -360°)으로 태평양 중심 표시: {map_info}")
            elif tag == 'eu':
                check(map_info['shift'] == 0 and map_info['west'] < 0 < map_info['east'] and 30 < map_info['centerLng'] < 100,
                      f"v37 EU 지도 — 날짜변경선 미횡단(shift 0) · 유라시아 프레임 그대로: {map_info}")
            else:
                check(map_info['shift'] == 0 and 100 < map_info['centerLng'] < 145,
                      f"v37 JP 지도 — 날짜변경선 미횡단(shift 0) · 동아시아 프레임 그대로: {map_info}")
            ov_n = len(rt_info['nodes'])
            ov_names = [n['name'] for n in rt_info['nodes']]
            ov_legs = [l['mode'] for l in rt_info['legs']]
            check(rt_info['routeType'] == 'overseas' and ov_n == 6 and '인천국제공항 (ICN)' in ov_names and ov_legs == ['truck', 'truck', 'plane', 'truck', 'truck']
                  and rt_info['sources'][2] == 'great-circle'
                  and all(l['source'] in ('osrm', 'curve', 'fallback') for i, l in enumerate(rt_info['legs']) if l['mode'] == 'truck')
                  and rt_info['nodes'][0]['lat'] == rt_info['ov']['origin']['lat'] and rt_info['nodes'][0]['lng'] == rt_info['ov']['origin']['lng']
                  and rt_info['nodes'][1]['lat'] == rt_info['ov']['warehouse']['lat'] and rt_info['nodes'][2]['name'] == rt_info['ov']['airport']['name'],
                  f"v37 {tag.upper()} 경로: {mk['country']} {mk['city']} {mk['code']} — 외곽 납품업체→외곽 물류창고→해외공항→ICN(대권)→지역거점→배송지 · 지상 구간 OSRM/곡선 폴백 · {rt_info['cityLabel']} {rt_info['totalKm']}km · {ov_names} · {rt_info['legs'][:2]}")
            v37d_page.wait_for_timeout(260)
            v37_shot(v37d_page, shot_name)
            v37_route_summaries[tag] = rt_info
            v37d_page.click('.track-header [data-action="close-track"]')
            layer_closed(v37d_page, 'track-layer'); v37d_page.wait_for_timeout(260)

        # 새로고침 후에도 order.delivery.overseas 고정 유지 + buildRouteSpec 동일 좌표
        before_reload = v37d_page.evaluate("() => JSON.parse(localStorage.getItem('imaginary-shopping-v1')).orders.slice(0, 3).map(o => ({ id: o.id, code: o.delivery.overseas && o.delivery.overseas.code, o: o.delivery.overseas && [o.delivery.overseas.origin.lat, o.delivery.overseas.origin.lng], w: o.delivery.overseas && [o.delivery.overseas.warehouse.lat, o.delivery.overseas.warehouse.lng] }))")
        v37d_page.reload(wait_until='load'); wait_app_ready(v37d_page)
        after_reload = v37d_page.evaluate(r"""() => {
            const D = window.DELIVERY;
            const dest = deliveryDest();
            return JSON.parse(localStorage.getItem('imaginary-shopping-v1')).orders.slice(0, 3).map(o => {
                const spec = D.buildRouteSpec(o, dest);
                return { id: o.id, code: o.delivery.overseas && o.delivery.overseas.code, o: o.delivery.overseas && [o.delivery.overseas.origin.lat, o.delivery.overseas.origin.lng],
                         w: o.delivery.overseas && [o.delivery.overseas.warehouse.lat, o.delivery.overseas.warehouse.lng],
                         specO: [spec.nodes[0].lat, spec.nodes[0].lng], specW: [spec.nodes[1].lat, spec.nodes[1].lng] };
            });
        }""")
        check(before_reload == [{'id': a['id'], 'code': a['code'], 'o': a['o'], 'w': a['w']} for a in after_reload]
              and all(a['o'] == a['specO'] and a['w'] == a['specW'] for a in after_reload),
              f"v37: 새로고침 후에도 order.delivery.overseas(국가·공항·납품업체·물류창고 좌표) 그대로 유지 · 재방문 경로 동일: {after_reload}")
        check(not v37d_err, f'v37 해외 경로 컨텍스트 콘솔/페이지 에러 0건: {v37d_err[:3]}')
        v37d_ctx.close()

        # ---------- E. OSRM 실패 시 부드러운 곡선 폴백 (해외 외곽 동적 구간) ----------
        v37f_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
        add_fixture_address(v37f_ctx, MAIN_FIXTURE_BALANCE)
        v37f_ctx.route(re.compile(r'.*router\.project-osrm\.org.*'), lambda route: route.abort())
        v37f_page = v37f_ctx.new_page()
        v37f_page.goto(base_url, wait_until='load')
        wait_app_ready(v37f_page); wait_toasts_clear(v37f_page)
        fb = v37f_page.evaluate(r"""async () => {
            const D = window.DELIVERY;
            const dest = { roadAddress: '서울 양천구 신정로 123', detailAddress: '101동 1203호', sido: '서울특별시', sigungu: '양천구', lat: 37.527, lng: 126.856 };
            const order = { id: 'SS-20261226-0005', productId: 'p5', category: '가전', name: 'test', createdAt: 1766700000000 + 4 * 60000, platform: 'alibana', overseas: true, delivery: { progress: 0, at: Date.now(), speed: 1 } };
            order.delivery = D.createDelivery(order, dest, D.MOVE_BASE_MS);
            const route = await D.buildRoute(order, dest);
            const trucks = route.legs.filter(l => l.mode === 'truck');
            const curved = trucks.filter(l => l.source === 'curve');
            const dev = curved.map(l => {
                const seg = l.segs[0]; const a = seg[0], b = seg[seg.length - 1], m = seg[Math.floor(seg.length / 2)];
                // 직선 중점과 곡선 중점의 거리(km)
                return D.haversineKm([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m);
            });
            return { code: order.delivery.overseas.code, sources: route.sources, curvedCount: curved.length,
                     segLens: curved.map(l => l.segs[0].length), devKm: dev.map(x => Math.round(x * 100) / 100), osrmFallback: route.osrmFallback };
        }""")
        check(fb['curvedCount'] >= 2 and all(n >= 10 for n in fb['segLens']) and all(d > 0.05 for d in fb['devKm']) and fb['osrmFallback'] >= 2,
              f"v37: OSRM 실패 시 해외 외곽 지상 구간 곡선 폴백(2차 베지어 {fb['segLens']}점 · 직선 이탈 {fb['devKm']}km · {fb['code']}): {fb['sources']}")
        v37f_ctx.close()

        # ---------- F. 다크 모드 총 할인 합계 소계 대비 ----------
        v37k_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
        add_fixture_address(v37k_ctx, MAIN_FIXTURE_BALANCE)
        v37k_ctx.add_init_script("try { const k='imaginary-shopping-v1'; const s=JSON.parse(localStorage.getItem(k)||'{}'); s.theme='dark'; localStorage.setItem(k, JSON.stringify(s)); } catch (e) {}")
        v37k_err = []
        v37k_page = v37k_ctx.new_page()
        v37k_page.on('pageerror', lambda e: v37k_err.append(f'pageerror: {e}'))
        v37k_page.on('console', lambda m: v37k_err.append(f'console.{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        v37k_page.goto(base_url, wait_until='load')
        wait_app_ready(v37k_page); wait_toasts_clear(v37k_page)
        v37k_page.evaluate(r"""() => {
            const p = findProduct('p1');
            const off = getOffer(p, 'coupbang');
            allCouponsForOffer(p, off).forEach(c => { state.claimedCoupons[c.id] = true; });
            const list = couponListWithStatus(p, off, off.price);
            const pick = getCouponPick(p.id, 'coupbang');
            for (const slot of ['base', 'stack', 'card']) {
                const best = list.filter(x => x.ok && x.amount > 0 && x.slot === slot).sort((a, b) => b.amount - a.amount)[0];
                if (best) pick[slot] = best.id;
            }
            const mc = mallCouponFor(p, off);
            if (mc) { state.claimedCoupons[mc.id] = true; pick.mall = mc.id; }
            addToCart('p1', 'coupbang');
            state.tab = 'cart'; state.detail = null; hideLayer('detail-layer');
            renderHeader(); renderNav(); renderMain();
        }""")
        v37k_page.wait_for_selector('[data-testid="cart-screen"]', timeout=5000)
        v37k_page.wait_for_timeout(420)
        if v37k_page.locator('[data-testid="cart-platform-tab"][data-pid-test="coupbang"]').count() and \
                v37k_page.locator('[data-testid="cart-platform-tab"].active').get_attribute('data-pid-test') != 'coupbang':
            v37k_page.locator('[data-testid="cart-platform-tab"][data-pid-test="coupbang"]').click(); v37k_page.wait_for_timeout(340)
        dk = v37k_page.evaluate(r"""() => {
            const tot = document.querySelector('[data-testid="cart-summary"] [data-testid="cart-discount-total"]');
            const wrap = tot ? tot.closest('[data-discount-row="total"]') : null;
            const sm = document.querySelector('[data-testid="cart-summary"]');
            return { theme: document.documentElement.dataset.theme,
                     exists: !!tot, label: wrap ? wrap.children[0].innerText : '', text: tot ? tot.innerText : '',
                     borderStyle: wrap ? getComputedStyle(wrap).borderTopStyle : '',
                     bg: sm ? getComputedStyle(sm).backgroundColor : '',
                     labelColor: wrap ? getComputedStyle(wrap.children[0]).color : '',
                     amountColor: tot ? getComputedStyle(tot).color : '' };
        }""")
        dk_l = v37k_page.evaluate(V36_CONTRAST_JS, [dk['labelColor'], dk['bg']]) if dk['exists'] else 0
        dk_a = v37k_page.evaluate(V36_CONTRAST_JS, [dk['amountColor'], dk['bg']]) if dk['exists'] else 0
        check(dk['theme'] == 'dark' and dk['exists'] and dk['label'] == '총 할인 합계' and dk['borderStyle'] == 'dashed'
              and dk_l >= 4.5 and dk_a >= 4.5,
              f"v37 다크: 총 할인 합계 소계 — 라벨 {dk_l}:1 · 금액 {dk_a}:1 (≥4.5) · dashed 구분선 · {dk['text']}: {dk}")
        v37k_audit = v37k_page.evaluate(V35_AUDIT, ['.cs-row.discount-subtotal span'])
        check(v37k_audit == [], f'v37 다크: 총 할인 합계 소계 저대비 0건 (위반 {len(v37k_audit)}건) {v37k_audit[:2]}')
        check(not v37k_err, f'v37 다크 컨텍스트 콘솔/페이지 에러 0건: {v37k_err[:3]}')
        v37k_ctx.close()

        # ------------------------------------------------------------
        print('\n[17] 콘솔/페이지 에러 · 외부 요청 · 서비스 워커 캐시(v31) · 스크린샷')
        page.wait_for_timeout(290)
        check(len(console_errors) == 0, f'콘솔 error/warning 0건 (실제 {len(console_errors)}건): {console_errors[:3]}')
        check(len(page_errors) == 0, f'페이지 에러 0건 (실제 {len(page_errors)}건): {page_errors[:3]}')
        check(len(failed_requests) == 0, f'실패한 네트워크 요청 0건 (실제 {len(failed_requests)}건): {failed_requests[:3]}')
        external = [u for u in requested_urls if not u.startswith(f'http://127.0.0.1:{port}/') and not u.startswith('data:')]
        allowed_hosts = {'router.project-osrm.org', 'tile.openstreetmap.org', 'a.tile.openstreetmap.org', 'b.tile.openstreetmap.org', 'c.tile.openstreetmap.org', 'nominatim.openstreetmap.org'}
        ext_hosts = {}
        for u in external:
            h = u.split('/')[2]
            ext_hosts[h] = ext_hosts.get(h, 0) + 1
        check(set(ext_hosts).issubset(allowed_hosts), f'외부 요청은 OSRM 라우팅·OSM 타일·주소 검색(Nominatim)만 허용(외부 우편번호·Daum 호스트 0): {ext_hosts}')

        page.wait_for_function("async () => (await caches.keys()).includes('is-cache-v39')", timeout=8000)
        sw_info = page.evaluate("""async () => {
            const keys = await caches.keys();
            let photoCount = 0, detailCount = 0, galleryCount = 0, total = 0, hasDelivery = false, hasLeaflet = false, hasElec = 0, hasLux = 0, hasOts = 0;
            if (keys.includes('is-cache-v39')) {
                const c = await caches.open('is-cache-v39');
                const reqs = await c.keys();
                total = reqs.length;
                photoCount = reqs.filter(r => r.url.includes('/assets/products/') && r.url.endsWith('.webp')).length;
                detailCount = reqs.filter(r => r.url.includes('/assets/details/') && r.url.endsWith('.webp')).length;
                galleryCount = reqs.filter(r => r.url.includes('/assets/gallery/') && r.url.endsWith('.webp')).length;
                hasElec = reqs.filter(r => r.url.includes('/assets/products/elec')).length;
                hasLux = reqs.filter(r => r.url.includes('/assets/products/lux')).length;
                hasOts = reqs.filter(r => r.url.includes('/assets/products/ots')).length;
                hasDelivery = reqs.some(r => r.url.endsWith('/delivery.js')) && reqs.some(r => r.url.endsWith('/delivery-data.js'));
                hasLeaflet = reqs.some(r => r.url.endsWith('/vendor/leaflet/leaflet.js')) && reqs.some(r => r.url.endsWith('/vendor/leaflet/leaflet.css'));
            }
            return {keys, photoCount, detailCount, galleryCount, total, hasDelivery, hasLeaflet, hasElec, hasLux, hasOts, controlled: !!navigator.serviceWorker.controller};
        }""")
        if _split_part == '2' and '_meta' in locals() and _meta.get('sw_info_part1'):
            _s1 = _meta['sw_info_part1']
            sw_info = {'keys': sorted(set(_s1.get('keys', [])) | set(sw_info.get('keys', []))),
                       'photoCount': max(_s1.get('photoCount', 0), sw_info.get('photoCount', 0)),
                       'detailCount': max(_s1.get('detailCount', 0), sw_info.get('detailCount', 0)),
                       'galleryCount': max(_s1.get('galleryCount', 0), sw_info.get('galleryCount', 0)),
                       'total': max(_s1.get('total', 0), sw_info.get('total', 0)),
                       'hasElec': max(_s1.get('hasElec', 0), sw_info.get('hasElec', 0)),
                       'hasLux': max(_s1.get('hasLux', 0), sw_info.get('hasLux', 0)),
                       'hasOts': max(_s1.get('hasOts', 0), sw_info.get('hasOts', 0)),
                       'hasDelivery': bool(_s1.get('hasDelivery') or sw_info.get('hasDelivery')),
                       'hasLeaflet': bool(_s1.get('hasLeaflet') or sw_info.get('hasLeaflet')),
                       'controlled': bool(_s1.get('controlled') or sw_info.get('controlled'))}
        check('is-cache-v39' in sw_info['keys'] and not any(k in sw_info['keys'] for k in ('is-cache-v37', 'is-cache-v35', 'is-cache-v34', 'is-cache-v33', 'is-cache-v30', 'is-cache-v29', 'is-cache-v28', 'is-cache-v27', 'is-cache-v26', 'is-cache-v25', 'is-cache-v24', 'is-cache-v23', 'is-cache-v22', 'is-cache-v21', 'is-cache-v20', 'is-cache-v19', 'is-cache-v18', 'is-cache-v17', 'is-cache-v16', 'is-cache-v15', 'is-cache-v14', 'is-cache-v13', 'is-cache-v12', 'is-cache-v11', 'is-cache-v10', 'is-cache-v9', 'is-cache-v8', 'is-cache-v7', 'is-cache-v6', 'is-cache-v5', 'is-cache-v4', 'is-cache-v3')), f'서비스 워커 캐시 is-cache-v37 교체: {sw_info["keys"]}')
        check(sw_info['hasDelivery'] and sw_info['hasLeaflet'], 'delivery.js·delivery-data.js·Leaflet 자산 SW 캐시 포함')
        check(sw_info['photoCount'] >= 40 and sw_info['hasElec'] >= 5 and sw_info['hasOts'] >= 1 and sw_info['hasLux'] >= 1,
              f"상품 사진 런타임 캐시 {sw_info['photoCount']}장(번개전자 {sw_info['hasElec']} · 모노옷장 {sw_info['hasOts']} · 백화점 {sw_info['hasLux']}) · 전체 {sw_info['total']}항목")
        check(sw_info['detailCount'] >= 8, f"상세 설명 이미지 런타임 캐시 {sw_info['detailCount']}장(연 상품 상세 설명 전부 캐시됨)")
        check(sw_info['galleryCount'] >= 20, f"v22: 상세 갤러리 이미지(AI 실사 라이프스타일·색상 컷) 런타임 캐시 {sw_info['galleryCount']}장")
        check(sw_info['controlled'], '서비스 워커가 페이지 제어 중')

        # v31: Phase 1 코드·구조 정비 — WebP 이미지 깨짐 0 · 모듈 20개 전부 로드 · 구 루트 app.js 요청 0
        v31_info = page.evaluate("""async () => {
            const broken = Array.from(document.querySelectorAll('img')).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src);
            const srcs = Array.from(document.querySelectorAll('img')).map((i) => i.getAttribute('src') || '');
            const mods = (await (await fetch('src/modules.json')).json()).loadOrder;
            const res = performance.getEntriesByType('resource').map((e) => e.name);
            const oldApp = res.some((n) => { try { const p = new URL(n).pathname; return p.endsWith('/app.js') && !p.endsWith('/js/app.js'); } catch (e) { return false; } });
            return { broken, jpg: srcs.filter((s) => /\\.jpg(\\?|$)/.test(s)), webp: srcs.filter((s) => /assets\\/(products|gallery|details)\\/.*\\.webp/.test(s)).length,
                     mods: mods.length, loaded: mods.filter((m) => res.some((n) => n.endsWith(m))).length, oldApp };
        }""")
        check(len(v31_info['broken']) == 0 and len(v31_info['jpg']) == 0 and v31_info['webp'] > 0,
              f"v31: 현재 화면 이미지 깨짐 0건 · WebP {v31_info['webp']}장 · 구 .jpg 경로 0건: broken={v31_info['broken'][:2]} jpg={v31_info['jpg'][:2]}")
        check(v31_info['mods'] == 20 and v31_info['loaded'] == 20 and not v31_info['oldApp'],
              f"v31: js/*.js 모듈 20개 전부 로드 · 구 루트 app.js 요청 0건: {v31_info['loaded']}/{v31_info['mods']} oldApp={v31_info['oldApp']}")

        # 스크린샷 저장 확인
        for s in shots_to_verify:
            check(os.path.isfile(s) and os.path.getsize(s) > 20000, f'스크린샷 저장 확인: {os.path.relpath(s, ROOT)} ({os.path.getsize(s) if os.path.isfile(s) else 0} bytes)')
        pngs = sorted(f for f in os.listdir(SHOTS) if f.endswith('.png'))
        check(len(pngs) >= 60 and all(os.path.isfile(s) for s in shots_to_verify), f'screenshots/ 폴더에 스크린샷 60장 이상 저장(테스트 생성분 전부 존재): {len(pngs)}장')

        ctx.close()
        browser.close()

    httpd.shutdown()
    httpd.server_close()

    report = {
        'ran_at': datetime.now().isoformat(timespec='seconds'),
        'viewport': '390x844 @2x',
        'checks_passed': len(results) - len(failures),
        'checks_failed': len(failures),
        'console_errors': console_errors,
        'page_errors': page_errors,
        'failed_requests': failed_requests,
        'external_hosts': ext_hosts if 'ext_hosts' in locals() else None,
        'sw_cache': sw_info if 'sw_info' in locals() else None,
        'screenshots': [os.path.relpath(s, ROOT) for s in shots_to_verify],
        'failures': failures,
    }
    with open(REPORT_PATH, 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(f'\n[RESULT] {report["checks_passed"]} passed / {report["checks_failed"]} failed')
    print(f'[REPORT] {REPORT_PATH}')
    if failures:
        print('FAILURES:', failures)
        sys.exit(1)


if __name__ == '__main__':
    main()
