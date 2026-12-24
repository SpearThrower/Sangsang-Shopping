# 🤖 주간 AI 카탈로그 자동 업데이트 가이드

`상상 쇼핑`의 카탈로그 데이터는 **`catalog.json`** 하나로 분리되어 있고, GitHub Actions가 매주 월요일 11:00 KST에 LLM·이미지 API로 이 파일을 자동 갱신합니다.
기존 앱 동작은 100% 그대로이며(앱은 `fetch('catalog.json')`으로 읽고, `file://`처럼 불러올 수 없는 환경에서만 `data.js` 내장 폴백 스냅샷을 사용), 서비스 워커는 `catalog.json`만 **네트워크 우선(network-first) + 오프라인 캐시 폴백**으로 처리합니다.

- 워크플로 파일: `.github/workflows/weekly-ai-catalog.yml`
- 파이프라인 스크립트: `tools/ai_weekly_update.py`
- 카탈로그 데이터: `catalog.json` (앱 로딩용 폴백은 `data.js`의 `FALLBACK_CATALOG`, 스크립트가 함께 동기화)

---

## 1. 무엇을 하나요? (실행 순서)

| 단계 | 내용 |
|---|---|
| ① | 현재 `catalog.json` 읽기 · 규칙 불변식 사전 검사 |
| ② | LLM 호출(`OPENAI_API_KEY` → `gpt-4o-mini` 우선, 없으면 `GEMINI_API_KEY` → `gemini-2.5-flash`)로 **주간 변경분 JSON** 생성 |
| ③ | 이미지 API(`gpt-image-1` 또는 Gemini 이미지/Imagen)로 이미지 생성 → **720×720 JPEG**로 최적화해 `assets/products/`에 저장 |
| ④ | `tools/generate_details.py`(Playwright HTML→JPEG)로 신규·업그레이드 상품의 **카테고리별 세로형 상세 설명 이미지**를 `assets/details/`에 자동 생성 · v23: 상세 템플릿 상단에 가상 브랜드 `BRAND IDENTITY`(SVG 로고 엠블럼 + 한/영 워드마크 + 무드/스토리 + 팔레트) 자동 포함(`tools/detailgen/brand.py`) |
| ⑤ | `catalog.json` 갱신 + `data.js` 내장 폴백 동기화 + `sw.js` 캐시 버전 자동 범프(`is-cache-v16` → `v17` …) + 단종 이미지 정리 |
| ⑥ | `python3 tests/test_app.py` 전체 회귀 검증 → **통과했을 때만** `git commit` & `git push` |

### 주간 변경 규칙 (스크립트가 개수·비율을 강제하고 위반 시 중단)

- **비전자(패션·식품·리빙, 모노옷장 제외)**: 약 10% 판매 종료 + 종료된 상품 수만큼 **신규 가상 브랜드(1브랜드 = 1상품 = 1카테고리)** 신상품 교체
  - 신상품 중 약 10%(최소 1종)만 한 몰 단독판매, 나머지는 여러 몰 입점
- **전자기기(테크·가전, 번개전자 포함)**: **70% 유지 · 20% 차세대 업그레이드 · 10% 신규 교체**
  - 업그레이드: 기존 상품 id·브랜드 유지, 기존 제품 사진을 **image-to-image(edit) 입력**으로 넘겨 같은 브랜드 디자인·색감의 후속 모델 사진 생성
  - 신규 교체: `가전` 카테고리 + 새 가상 브랜드
  - 번개전자 단독판매 비율 50% 유지 (신규 5종 중 3종 단독 등 총합 50%±3%p)
- **모노옷장**: 이번 자동 갱신에서 건드리지 않음 → 단독판매 80% 그대로 유지
- 모든 신규 브랜드는 기존 브랜드·백화점 하우스 이름과 겹치지 않아야 하며, 브랜드가 두 카테고리에 나타나면 실패 처리

---

## 2. 설정 — GitHub Secrets에 API 키 넣기 (처음 한 번만)

1. GitHub에서 **`SpearThrower/Sangsang-Shopping`** 저장소를 엽니다.
2. 상단 **`Settings`** → 왼쪽 메뉴 **`Secrets and variables`** → **`Actions`**.
3. 오른쪽 **`New repository secret`** 버튼을 누릅니다.
4. 아래 둘 중 **하나만** 넣으면 됩니다.
   - **OpenAI를 쓸 경우**
     - Name: `OPENAI_API_KEY`
     - Secret: OpenAI Platform(https://platform.openai.com/api-keys)에서 발급한 `sk-...` 키
   - **Google Gemini를 쓸 경우**
     - Name: `GEMINI_API_KEY`
     - Secret: Google AI Studio(https://aistudio.google.com/apikey)에서 발급한 키
5. **`Add secret`**을 누르면 등록 완료. (저장소에는 키가 절대 저장되지 않고 Actions 실행 시에만 주입됩니다.)

> 두 키가 모두 있으면 **OPENAI_API_KEY를 우선** 사용합니다. Gemini를 쓰고 싶으면 키를 하나만 두거나, 수동 실행에서 `provider`를 `gemini`로 고르세요.
>
> **키가 하나도 없어도 워크플로는 실패하지 않습니다.** 실행 로그에 `주간 AI 카탈로그 건너뜀 (Secrets 미등록)` 안내만 남기고 정상 종료(성공)합니다.

### 선택: 모델 바꾸기 (Secrets and variables → Actions → **Variables** 탭)

| Variable 이름 | 기본값 | 설명 |
|---|---|---|
| `OPENAI_LLM_MODEL` | `gpt-4o-mini` | 변경분 JSON을 만드는 OpenAI 모델 |
| `OPENAI_IMAGE_MODEL` | `gpt-image-1` | 이미지 생성·편집 모델 |
| `GEMINI_LLM_MODEL` | `gemini-2.5-flash` | 변경분 JSON을 만드는 Gemini 모델 |
| `GEMINI_IMAGE_MODEL` | `gemini-2.5-flash-image` | 이미지 생성·편집(참고 이미지 입력) 모델 |
| `GEMINI_IMAGEN_MODEL` | `imagen-3.0-generate-002` | Gemini 이미지 모델을 못 쓸 때의 Imagen 3 텍스트→이미지 폴백 |

---

## 3. 수동 테스트 (`workflow_dispatch`) 방법

1. 저장소 상단 **`Actions`** 탭 → 왼쪽에서 **`Weekly AI Catalog Update`** 선택.
2. **`Run workflow`** 버튼 → 오른쪽 드롭다운에서 브랜치(`main`) 확인.
3. 옵션 선택
   - **가상 브랜드 로고·무드(v23)**: 신규·업그레이드 상품 이미지 프롬프트(`image_prompt_new`/`image_prompt_upgrade`, 주간 LLM 프롬프트 규칙 5)에 가상 브랜드 팔레트·무드·패키징 워드마크/모노그램 로고 방향이 자동 포함됩니다(실존 브랜드·상표 모방 금지). `--dry-run` 목 이미지에도 브랜드 배지를 그립니다.
  - **`dry_run` 체크(권장 첫 테스트)**: API 키 없이 **목(mock) LLM·목 이미지**로 전체 파이프라인(규칙 검증 → 이미지 720×720 → `generate_details.py` 상세 이미지 → 임시 `catalog.json` 검증)만 돌려봅니다. **저장소 파일은 바뀌지 않습니다.** 결과 파일은 Actions 실행 페이지 아래 **Artifacts → `ai-weekly-dryrun`**에서 내려받을 수 있습니다.
   - **`dry_run` 해제**: 실제 API 키로 이번 주 변경분을 만들고, 회귀 테스트를 통과하면 `main`에 커밋·푸시합니다. `provider`는 `auto`(기본) / `openai` / `gemini` 중 선택.
4. **`Run workflow`** 클릭 → 실행 로그에서 `[plan]`, `[llm]`, `[image]`, `[details]`, `[tests]`, `[done]` 단계를 확인합니다.

### 로컬에서 미리 돌려보기

```bash
cd work/imaginary-shopping

# 1) API 키 없이 전체 파이프라인 목 검증 (저장소 미변경, 임시 폴더에 산출물)
python3 tools/ai_weekly_update.py --dry-run

# 2) 상세 이미지 샘플만 빠르게 확인
python3 tools/ai_weekly_update.py --dry-run --details-sample 4

# 3) 실제 키로 실행 (로컬 git push까지 하려면 --no-commit 빼기)
OPENAI_API_KEY=sk-... python3 tools/ai_weekly_update.py --no-commit
GEMINI_API_KEY=...     python3 tools/ai_weekly_update.py --provider gemini --no-commit
```

| 옵션 | 설명 |
|---|---|
| `--dry-run` | 목 LLM·목 이미지로 전체 파이프라인 검증. 저장소 파일 미변경 |
| `--provider auto\|openai\|gemini` | 사용할 API (기본 `auto`: OPENAI 우선) |
| `--details-sample N` | `--dry-run`에서 `generate_details.py`로 만들 상세 이미지 샘플 수 |
| `--workdir PATH` | `--dry-run` 산출물 폴더 |
| `--date YYYY-MM-DD` | 기준 날짜 고정(주차 라벨·`updatedAt`) |
| `--seed N` | 목(mock) 랜덤 시드 |
| `--no-commit` | 저장소에 변경은 반영하되 git commit/push는 하지 않음 |
| `--skip-tests` | 회귀 검증 건너뜀(디버깅용, 커밋 안 함) |

---

## 4. 자동 실행 일정

```yaml
on:
  schedule:
    - cron: '0 2 * * 1'   # 매주 월요일 11:00 KST (02:00 UTC)
  workflow_dispatch:
```

- `permissions: contents: write` — 스크립트가 검증 통과 후 `main`에 직접 커밋·푸시합니다.
- `concurrency: weekly-ai-catalog` — 이전 실행이 끝나지 않았으면 겹쳐 돌지 않습니다.
- GitHub Actions cron은 부하에 따라 몇 분에서 수십 분 늦게 시작될 수 있습니다.

---

## 5. 안전장치 & 검증

- **키 미등록 시 skip**: 워크플로 게이트 단계와 스크립트(`detect_provider`) 모두에서 키가 없으면 안내 로그만 남기고 종료 코드 0으로 끝납니다.
- **스크립트 규칙 검증**: `normalize_and_apply` → `validate_after`가 개수·비율·신규 브랜드(1브랜드 1카테고리·기존 브랜드 충돌 금지)·단독판매 비율·가격·specs를 검사하고, 어긋나면 커밋 전에 실패합니다.
- **이미지 규격**: 생성한 모든 대표 사진은 720×720 WebP(품질 82)로 변환·검증하고, 상세 설명 이미지는 700px 폭 세로형 WebP인지 확인합니다(v31).
- **회귀 테스트 게이트**: `python3 tests/test_app.py`가 실패하면 커밋/푸시하지 않고 변경 파일을 작업 트리에만 남깁니다.
- **단종 이미지 정리**: 판매 종료 상품은 `assets/products/{id}.webp`·`assets/details/{id}.webp`를 다른 상품·`GEN_ITEMS` 템플릿·카테고리 폴백에서 참조하지 않을 때만 삭제합니다.
- **분리 구조 테스트**: `python3 tests/test_catalog.py` — `catalog.json` 구조·규칙, `data.js` 폴백 동기화, HTTP 로딩(`fetch('catalog.json')`)과 `file://` 폴백 로딩, LLM JSON 파싱, mock 변경분 검증, `generate_details.py`의 새 id 폴백, `--dry-run` 전체 파이프라인, 키 미등록 skip까지 106개 항목을 검사합니다(v31 모듈 분리·WebP 검증 포함).

### ⚠️ 꼭 알아둘 점 — 회귀 테스트 게이트의 스냅샷 고정

`tests/test_app.py`(966 checks)는 **v16 카탈로그 스냅샷을 그대로 고정 검증**합니다: 상품 129종(기본 99 + 번개전자 30), v14 신상품 `p51~p90`/`elec21~elec30`, 모노옷장 15종, 카탈로그 메타 문구(`2026년 12월 4주차`·`2026-12-21 업데이트`)와 특정 상품의 가격·할인·상세 이미지 등입니다.

그래서 **실제 API 키로 주간 AI 변경을 실행하면** 위 ⑥ 게이트에서 이 스냅샷 항목들이 달라져 `tests/test_app.py`가 실패하고, 스크립트는 안전하게 **커밋·푸시를 하지 않고 멈춥니다.** (dry-run 파이프라인 자체와 `tests/test_catalog.py` 76개는 통과합니다.)

- 지금 상태의 워크플로는 **"자동 생성 → 규칙 검증 → 회귀 검증 → 실패 시 절대 배포 안 함"**까지 안전하게 동작합니다.
- 매주 자동으로 카탈로그가 바뀐 채 배포되게 하려면, `tests/test_app.py`의 스냅샷 고정 항목(개수·메타 날짜·특정 상품 id 등)을 카탈로그 기반 기대값으로 한 번 바꿔 주어야 합니다. (이 작업에서는 "기존 966개 테스트 무손상" 요구 때문에 스냅샷을 그대로 유지했습니다.)
- 실제 키를 넣기 전에 Actions에서 `dry_run`으로 먼저 확인하는 것을 권장합니다.

---

## 6. 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| Actions 로그에 `주간 AI 카탈로그 건너뜀 (Secrets 미등록)` | `OPENAI_API_KEY` 또는 `GEMINI_API_KEY` Secret이 없음 → 위 2번 단계로 등록 |
| `[skip] ... 건너뜁니다` | 로컬/워크플로에 키가 비어 있음(정상 안전장치) |
| `[error] 주간 변경분이 규칙을 어겼습니다: ...` | LLM 응답이 개수·비율·브랜드 규칙을 어김 → 같은 실행을 다시 돌리면 새로 생성 (규칙은 `tools/ai_weekly_update.py`의 `compute_plan` / `validate_after`) |
| `[error] LLM JSON 파싱 실패` | 모델이 JSON 대신 설명을 섞어 출력 → 재실행, 또는 `OPENAI_LLM_MODEL`/`GEMINI_LLM_MODEL`을 상위 모델로 |
| `[tests] tests/test_app.py 실패 — 커밋/푸시하지 않았습니다` | 위 ⚠️ 스냅샷 고정 또는 실제 회귀 확인 → Actions는 작업 트리만 남기고 push하지 않음. 로그에서 실패 항목 확인 |
| 이미지가 이상하게 나옴 | `--dry-run`은 목 이미지(기존 사진 변주)이므로 실제 키로 실행해야 실사 생성. 업그레이드가 브랜드와 달라 보이면 Gemini는 `gemini-2.5-flash-image`(이미지 입력 지원) 사용 확인 |
| 서비스 워커 캐시가 안 바뀜 | `catalog.json`은 network-first라 바로 최신 반영, 앱 셸은 `sw.js`의 `is-cache-vN`이 올라가면 자동 교체 |

---

## 7. 파일 한눈에 보기

```
catalog.json                        # 카탈로그 원본 (meta · luxuryHouses · luxuryZones · baseSpecs · elecSpecs · adSpecs · luxurySpecs)
data.js                             # 앱 엔진 + FALLBACK_CATALOG(내장 폴백) + loadCatalog(fetch → 폴백)
js/*.js (20개 모듈 · src/modules.json)  # state · pricing · detail-image · wallet · sales · reviews · shell · mall-ui · catalog-ui · detail-ui · pay · cart · orders · address · settings-ui · boutique-ui · delivery-ui · ads · actions · app
sw.js                               # is-cache-v31 · js/*.js 프리캐시 · catalog.json network-first + 오프라인 캐시 폴백
.github/workflows/weekly-ai-catalog.yml  # 매주 월 11:00 KST + workflow_dispatch · contents: write · 키 없으면 skip
tools/ai_weekly_update.py           # ①~⑥ 파이프라인 · --dry-run(mock) · 규칙 검증
tools/generate_details.py           # 상세 설명 이미지 생성기 (--catalog · --photo-dir · --out, 새 id 폴백 지원)
tests/test_catalog.py               # catalog.json 분리 · 로딩 · 파이프라인(mock/dry-run) · v31 모듈/WebP 106 checks
tests/test_app.py                   # 기존 전체 회귀 966 checks (is-cache-v16 반영)
docs/AI_WEEKLY_AUTOMATION.md        # 이 문서
```
