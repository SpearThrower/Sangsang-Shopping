#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""상상 쇼핑 — 주간 AI 카탈로그 자동 업데이트 파이프라인 (GitHub Actions용).

매주 월요일 11:00 KST(.github/workflows/weekly-ai-catalog.yml)에 실행되어
  ① catalog.json 읽기
  ② LLM(OpenAI gpt-4o-mini 또는 Gemini gemini-2.5-flash)으로 주간 변경분 JSON 생성
     - 비전자(패션·식품·리빙, 모노옷장 제외): 약 10% 판매 종료 + 신규 가상 브랜드(1브랜드 1카테고리) 신상품 교체
     - 전자기기(테크·가전, 번개전자 포함): 70% 유지 · 20% 기존 브랜드의 차세대 업그레이드 · 10% 신규 교체
     - 단독판매 비율 유지: 일반 10% · 번개전자 50% · 모노옷장 80%
  ③ 이미지 API(gpt-image-1 또는 Gemini 이미지/Imagen)
     - 신규 상품: 스튜디오 실사 제품 사진 → 720×720 WebP (assets/products/)
     - 전자기기 업그레이드: 기존 제품 사진을 입력으로 넘기는 image-to-image(edit) → 같은 경로에 후속 모델 사진
  ④ tools/generate_details.py(Playwright HTML→WebP)로 신규·업그레이드 상품 상세 설명 이미지 생성 (assets/details/)
  ⑤ catalog.json 갱신 + data.js 내장 폴백 동기화 + sw.js 캐시 버전 범프 + 단종 이미지 정리
  ⑥ python3 tests/test_app.py 자동 검증 → 통과했을 때만 git commit & git push

안전장치
  - OPENAI_API_KEY·GEMINI_API_KEY가 모두 없으면 에러 없이 안내 로그만 남기고 종료 코드 0으로 건너뜁니다(skip).
  - --dry-run: API 키 없이 목(mock) LLM·목 이미지로 전체 파이프라인(규칙 검증 · generate_details 연동)을
    임시 폴더에서 검증합니다. 저장소 파일은 바꾸지 않습니다.

사용 예
  python3 tools/ai_weekly_update.py --dry-run
  python3 tools/ai_weekly_update.py --dry-run --details-sample 2
  OPENAI_API_KEY=... python3 tools/ai_weekly_update.py
  GEMINI_API_KEY=... python3 tools/ai_weekly_update.py --provider gemini
"""
from __future__ import annotations

import argparse
import base64
import copy
import datetime as _dt
import hashlib
import io
import json
import math
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# v33: 직구포트(alibana)는 해외직구(overseas) 전용 몰 — 주간 신규 국내 상품의 단독/공유 입점에서 제외
OPEN_MARKETS = ['coupbang', 'nava', '12st']
OVERSEAS_MARKET = 'alibana'
OVERSEAS_ONLY_MARKETS = ['alibana']
PLATFORM_PROFILES = {
    '테크': ['coupbang', 'nava', '12st', 'alibana'],
    '패션': ['coupbang', 'nava', '12st', 'alibana'],
    '식품': ['coupbang', 'nava', '12st', 'alibana'],
    '리빙': ['coupbang', 'nava', '12st', 'alibana'],
    '가전': ['lightning', 'coupbang', 'nava', '12st', 'alibana'],
}
NON_ELEC_CATS = ['패션', '식품', '리빙']
ELEC_CATS = ['테크', '가전']
PHOTO_RE = re.compile(r'^assets/products/([a-z0-9_]+)\.webp$', re.I)
CACHE_RE = re.compile(r"const CACHE_NAME = 'is-cache-v(\d+)';")


class RuleError(RuntimeError):
    """주간 변경분이 카탈로그 규칙을 어겼을 때."""


def round_half_up(x: float) -> int:
    return int(math.floor(x + 0.5))


def r100(v: float) -> int:
    return max(100, int(round(float(v) / 100.0)) * 100)


def dumps_catalog(catalog: dict) -> str:
    return json.dumps(catalog, ensure_ascii=False, indent=1) + '\n'


# ---------------------------------------------------------------------------
# 1) 플랜(결정적 할당량) 계산 — 규칙을 코드로 고정해 LLM이 개수를 틀려도 검증 가능
# ---------------------------------------------------------------------------
def compute_plan(catalog: dict) -> dict:
    base = catalog.get('baseSpecs') or []
    elec = catalog.get('elecSpecs') or []
    non_elec_pool = [p for p in base if p.get('category') in NON_ELEC_CATS and p.get('brand') != '모노옷장']
    elec_pool = [p for p in base if p.get('category') == '테크'] + [p for p in elec if p.get('category') == '가전']
    retire_n = max(1, round_half_up(len(non_elec_pool) * 0.10))
    upgrade_n = max(1, round_half_up(len(elec_pool) * 0.20))
    new_elec_n = max(1, round_half_up(len(elec_pool) * 0.10))
    retire_n = min(retire_n, len(non_elec_pool) - 1)
    general_excl_new = min(retire_n, max(1, round_half_up(retire_n * 0.10)))
    elec_excl_now = sum(1 for p in elec if p.get('exclusivePlatform') == 'lightning')
    target_elec_excl = round_half_up((len(elec) + new_elec_n) * 0.5)
    elec_excl_new = max(0, min(new_elec_n, target_elec_excl - elec_excl_now))
    ots = [p for p in base if p.get('exclusivePlatform') == 'otsinsa']
    return {
        'nonElecPoolIds': [p['id'] for p in non_elec_pool],
        'elecPoolIds': [p['id'] for p in elec_pool],
        'retireCount': retire_n,
        'generalNewCount': retire_n,
        'generalExclusiveCount': general_excl_new,
        'upgradeCount': upgrade_n,
        'newElectronicsCount': new_elec_n,
        'newElectronicsExclusiveCount': elec_excl_new,
        'elecExclusiveNow': elec_excl_now,
        'elecTotalNow': len(elec),
        'otsCount': len(ots),
        'otsExclusiveCount': sum(1 for p in ots if p.get('exclusivePlatform') == 'otsinsa'),
        'ratios': {
            'nonElectronicsRetire': round(retire_n / max(1, len(non_elec_pool)), 4),
            'electronicsUpgrade': round(upgrade_n / max(1, len(elec_pool)), 4),
            'electronicsNew': round(new_elec_n / max(1, len(elec_pool)), 4),
            'generalExclusive': round(general_excl_new / max(1, retire_n), 4),
            'lightningExclusiveAfter': round((elec_excl_now + elec_excl_new) / max(1, len(elec) + new_elec_n), 4),
        },
    }


# ---------------------------------------------------------------------------
# 2) LLM 프롬프트 · 호출
# ---------------------------------------------------------------------------
def _brief_product(p: dict) -> dict:
    keep = ['id', 'brand', 'name', 'category', 'msrp', 'street', 'tagline', 'specs', 'energy', 'perf',
            'exclusivePlatform', 'platforms', 'overseas', 'shape', 'generation']
    return {k: p[k] for k in keep if k in p}


def build_prompt(catalog: dict, plan: dict, today: _dt.date) -> str:
    base = catalog['baseSpecs']
    elec = catalog['elecSpecs']
    pool_ids = set(plan['nonElecPoolIds'])
    elec_ids = set(plan['elecPoolIds'])
    non_elec = [_brief_product(p) for p in base if p['id'] in pool_ids]
    elec_list = [_brief_product(p) for p in base if p['id'] in elec_ids] + [_brief_product(p) for p in elec if p['id'] in elec_ids]
    meta = catalog.get('meta') or {}
    week_no = today.day // 7 + 1
    return f"""너는 가상 쇼핑몰 '상상 쇼핑'의 주간 카탈로그 편집자다. 아래 현재 카탈로그를 이번 주 규칙대로 갱신할 '주간 변경분 JSON' 하나만 출력하라.

[현재 메타]
weekLabel={meta.get('weekLabel')!r}, updatedAt={meta.get('updatedAt')!r}, note={meta.get('note')!r}
[오늘 날짜] {today.isoformat()} · 이번 주 업데이트 라벨 예시: {today.year}년 {today.month}월 {week_no}주차 · updatedAt은 {today.isoformat()} 형식

[이번 주 필수 규칙 — 개수를 정확히 지켜야 한다]
1. 비전자(패션·식품·리빙, 모노옷장 브랜드 제외):
   - 판매 종료(retire): 정확히 {plan['retireCount']}개 (아래 nonElectronicsPool에서만 선택)
   - 신규 신상품(newProducts): 정확히 {plan['retireCount']}개. 각각 종료된 상품 1개를 대체하며 category는 종료 상품과 동일해야 한다.
   - 신규 브랜드 규칙: '신상품마다 완전히 새로운 가상 브랜드 1개'만 사용(1브랜드=1상품=1카테고리). 기존의 어떤 브랜드·백화점 하우스 이름과도 겹치지 말 것. name은 반드시 '{'{brand} {아이템명}'}' 형태.
   - 단독판매: 신규 일반 신상품 {plan['retireCount']}개 중 정확히 {plan['generalExclusiveCount']}개만 exclusivePlatform에 {OPEN_MARKETS} 중 하나를 넣고, 나머지는 null(여러 몰 입점). {OVERSEAS_MARKET}(직구포트)은 해외직구 전용 몰이므로 신규 국내 상품에 넣지 말 것.
2. 전자기기(테크·가전, 번개전자 포함) — 위 elecPool {len(elec_list)}종 대상:
   - 70% 유지(변경 없음) · 20% 차세대 업그레이드(upgrades) · 10% 신규 교체(newElectronics)
   - upgrades: 정확히 {plan['upgradeCount']}개. elecPool의 기존 상품 id를 그대로 유지하고, 같은 브랜드의 차세대 모델로 이름·태그라인·스펙을 업그레이드한다(name은 기존 브랜드명으로 시작해야 함). 가전(번개전자) 상품은 specs(4개 문자열)·energy·perf를 반드시 포함.
   - newElectronics: 정확히 {plan['newElectronicsCount']}개. category는 반드시 '가전'. 각각 완전히 새로운 가상 브랜드(1브랜드=1상품)를 쓰고 specs(4개)·energy·perf를 포함.
   - 단독판매 비율: 번개전자 전체 {plan['elecTotalNow']}종 중 단독 {plan['elecExclusiveNow']}종(50%). 신규 가전 {plan['newElectronicsCount']}개 중 정확히 {plan['newElectronicsExclusiveCount']}개만 exclusivePlatform='lightning', 나머지는 null(공유 판매).
3. 모노옷장(브랜드 '모노옷장' · ots*)는 이번 변경에서 건드리지 않는다(단독 80% 유지).
4. 모든 가격은 100원 단위 정수, 0 < street < msrp. rating은 4.0~5.0, reviews는 50~3000 정수, badge는 '신상' 권장.
5. imagePrompt: 각 신규 상품·신규 가전·업그레이드마다 이미지 생성용 한국어 프롬프트 — 제품 외형·소재·색상·구도, 1:1 스튜디오 실사. 반드시 가상 브랜드의 팔레트 색상(신규 상품은 palette 2색 지정)과 브랜드 무드·스토리를 한 줄 포함하고, 제품 또는 패키징·라벨에 가상 브랜드 워드마크(브랜드명)와 모노그램 심볼이 브랜드 로고처럼 자연스럽게 보이도록 지시할 것(실존 브랜드·상표·실제 로고·유명 캐릭터는 절대 모방 금지, 실존 인물 없음). 업그레이드는 기존 제품 사진을 참고 이미지로 넣어 같은 브랜드 디자인·색감·로고 방향을 유지하는 후속 모델임을 명시.
6. 출력은 아래 스키마의 **순수 JSON 객체 하나만** (코드블록·설명 금지).

[출력 JSON 스키마]
{{
  "weekLabel": "{today.year}년 {today.month}월 {week_no}주차",
  "updatedAt": "{today.isoformat()}",
  "note": "기본 {len(base)} + 번개전자 {len(elec) + plan['newElectronicsCount']} = {len(base) + len(elec) + plan['newElectronicsCount']}종 실사 카탈로그",
  "retire": ["종료할 비전자 상품 id ... {plan['retireCount']}개"],
  "newProducts": [
    {{"replaces": "종료 id", "category": "패션|식품|리빙", "brand": "새 가상 브랜드", "name": "브랜드 아이템명",
      "msrp": 89000, "street": 59000, "shape": "jacket", "palette": ["#64748b", "#e2e8f0"],
      "tagline": "핵심 특징 · 두 번째 특징", "tags": ["무료배송", "신상"], "badge": "신상",
      "exclusivePlatform": null, "imagePrompt": "..."}}
  ],
  "upgrades": [
    {{"id": "기존 elecPool id", "name": "브랜드 차세대 모델명", "tagline": "핵심 스펙 · 두 번째 특징",
      "specs": ["스펙1", "스펙2", "스펙3", "스펙4"], "energy": "에너지 1등급", "perf": "성능 9.5",
      "msrp": 189000, "street": 129000, "badge": "신상", "imagePrompt": "..."}}
  ],
  "newElectronics": [
    {{"category": "가전", "brand": "새 가상 브랜드", "name": "브랜드 제품명", "msrp": 590000, "street": 390000,
      "tagline": "핵심 스펙 · 두 번째 특징", "specs": ["스펙1", "스펙2", "스펙3", "스펙4"],
      "energy": "에너지 1등급", "perf": "성능 9.0", "badge": "신상", "exclusivePlatform": "lightning" 또는 null,
      "imagePrompt": "..."}}
  ]
}}

[기존 브랜드 목록 — 신규 브랜드는 여기서 절대 고르지 말 것]
{json.dumps(sorted({p.get('brand') for p in base + elec + (catalog.get('adSpecs') or []) + (catalog.get('luxurySpecs') or []) if p.get('brand')}), ensure_ascii=False)}

[비전자 후보 nonElectronicsPool ({len(non_elec)}종)]
{json.dumps(non_elec, ensure_ascii=False)}

[전자기기 후보 elecPool ({len(elec_list)}종)]
{json.dumps(elec_list, ensure_ascii=False)}
"""


def _http_json(url: str, payload: dict, headers: dict, timeout: int = 180) -> dict:
    req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'), headers={'Content-Type': 'application/json', **headers}, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return json.loads(res.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', 'replace')[:800]
        raise RuntimeError(f'HTTP {e.code} from {url.split("?")[0]}: {body}') from e


def call_openai_llm(prompt: str, api_key: str, model: str) -> str:
    data = _http_json(
        'https://api.openai.com/v1/chat/completions',
        {
            'model': model,
            'messages': [
                {'role': 'system', 'content': 'You are a catalog editor. Reply with one JSON object only.'},
                {'role': 'user', 'content': prompt},
            ],
            'response_format': {'type': 'json_object'},
            'temperature': 0.4,
        },
        {'Authorization': f'Bearer {api_key}'},
        timeout=180,
    )
    return data['choices'][0]['message']['content']


def call_gemini_llm(prompt: str, api_key: str, model: str) -> str:
    data = _http_json(
        f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
        {
            'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
            'generationConfig': {'temperature': 0.4, 'responseMimeType': 'application/json'},
        },
        {'x-goog-api-key': api_key},
        timeout=180,
    )
    parts = data['candidates'][0]['content']['parts']
    return ''.join(p.get('text', '') for p in parts)


def parse_llm_json(text: str) -> dict:
    """LLM 응답 문자열에서 첫 JSON 객체를 꺼내 파싱한다(코드블록·설명 방어)."""
    if not isinstance(text, str) or not text.strip():
        raise RuleError('LLM 응답이 비어 있습니다.')
    cleaned = text.strip()
    if cleaned.startswith('```'):
        cleaned = re.sub(r'^```[a-zA-Z]*\s*', '', cleaned)
        cleaned = re.sub(r'\s*```$', '', cleaned)
    try:
        obj = json.loads(cleaned)
    except json.JSONDecodeError:
        start = cleaned.find('{')
        end = cleaned.rfind('}')
        if start < 0 or end <= start:
            raise RuleError(f'LLM 응답에서 JSON 객체를 찾지 못했습니다: {text[:200]!r}')
        try:
            obj = json.loads(cleaned[start:end + 1])
        except json.JSONDecodeError as e:
            raise RuleError(f'LLM JSON 파싱 실패: {e}: {text[start:start + 300]!r}') from e
    if not isinstance(obj, dict):
        raise RuleError('LLM 응답 JSON이 객체가 아닙니다.')
    return obj


# ---------------------------------------------------------------------------
# 3) 목(mock) LLM — --dry-run 및 단위 테스트용 결정적 변경분 생성
# ---------------------------------------------------------------------------
MOCK_BRAND_POOLS = {
    '패션': (['솔라', '벨벳', '노르딕', '밀라노', '오로라', '스트라이드', '몬드', '벨로', '하이브', '루미'], ['웨어', '테일러', '아틀리에']),
    '식품': (['마일드', '햇살', '들꽃', '그린', '바삭', '제로', '말차', '포켓', '아침', '소담'], ['키친', '팩토리', '농원', '로스터스']),
    '리빙': (['모던', '코지', '브릭', '시더', '아로마', '네오', '다정', '포근'], ['홈', '리빙', '우드']),
    '테크': (['네온', '하이브', '오로라', '펄스', '노바', '비트', '클릭', '링크'], ['랩스', '테크', '펄스']),
    '가전': (['클린', '프레시', '쉐프', '웜', '쿨', '스팀', '에어', '퓨어'], ['테크', '전자', '홈']),
}
MOCK_ITEMS = {
    '패션': [('오버핏 후드', 'hoodie', ['#10b981', '#a7f3d0']), ('데님 자켓', 'jacket', ['#3b82f6', '#bfdbfe']),
             ('캔버스 스니커즈', 'sneaker', ['#ef4444', '#fecaca']), ('미니 크로스백', 'bag', ['#f59e0b', '#fde68a']),
             ('경량 패딩 점퍼', 'padding', ['#111827', '#6b7280']), ('천연 레더 벨트', 'belt', ['#78350f', '#d6b28a']),
             ('데일리 백팩', 'backpack', ['#0f766e', '#99f6e4']), ('니트 가디건', 'cardigan', ['#a16207', '#fde68a'])],
    '식품': [('프로틴칩', 'chips', ['#f97316', '#fde68a']), ('콜드브루 원액', 'bottle', ['#92400e', '#e7c9a5']),
             ('저당 그래놀라', 'granola', ['#eab308', '#fef08a']), ('유기농 콤부차', 'kombucha', ['#f59e0b', '#fde68a']),
             ('드립백', 'dripbag', ['#78350f', '#e7c9a5']), ('무설탕 다크초콜릿', 'darkchoco', ['#451a03', '#d6b28a']),
             ('탄산수', 'sparkling', ['#38bdf8', '#e0f2fe']), ('하루한봉 견과류', 'nuts', ['#a16207', '#fde68a'])],
    '리빙': [('우드 디퓨저', 'diffuser', ['#b45309', '#fde68a']), ('스탠드 선풍기', 'fan', ['#94a3b8', '#e2e8f0']),
             ('음파 전동 칫솔', 'toothbrush', ['#06b6d4', '#cffafe']), ('머그컵 4종 세트', 'mugset', ['#f59e0b', '#fef3c7']),
             ('소이 아로마 캔들', 'candle', ['#d97706', '#fef3c7']), ('무선 핸디청소기', 'handvac', ['#0f766e', '#99f6e4']),
             ('극세사 담요', 'blanket', ['#a78bfa', '#ede9fe']), ('논스틱 프라이팬', 'frypan', ['#334155', '#cbd5e1'])],
    '가전': [('공기청정기 60㎡', 'H13 헤파필터 · 60㎡ · 24dB', ['H13 헤파필터', '60㎡ 커버', '24dB 무소음', 'PM2.5 센서'], '정화 9.1'),
             ('무선 청소기', '흡입력 220W · 55분 사용', ['흡입력 220W', '55분 사용', '자동먼지비움', '헤파필터'], '흡입 9.3'),
             ('에어프라이어 오븐 30L', '30L 대용량 · 1900W', ['30L 대용량', '1900W 히터', '오일 프리', '디지털 터치'], '조리 9.2'),
             ('스팀 청소기', '120℃ 고온 스팀 · 30분', ['120℃ 스팀', '30분 사용', '자동 살균', '이중 탱크'], '세척 9.0'),
             ('스마트 제습기 15L', '15L/일 제습 · 34dB', ['15L 제습', '인버터 컴프레서', '34dB 저소음', '5L 물통'], '제습 9.1'),
             ('무선 전기포트 1.8L', '1.8L 대용량 · 2분 급속', ['1.8L 대용량', '2분 급속', '스테인리스 내부', '이중 안전 차단'], '속도 9.0')],
}


def _used_brands(catalog: dict) -> set:
    brands = set()
    for k in ('baseSpecs', 'elecSpecs', 'adSpecs', 'luxurySpecs'):
        for p in catalog.get(k) or []:
            if p.get('brand'):
                brands.add(p['brand'])
    for h in (catalog.get('luxuryHouses') or {}).values():
        brands.add(h.get('name'))
        brands.add(h.get('en'))
    return {b for b in brands if b}


def mock_weekly_change(catalog: dict, plan: dict, today: _dt.date, seed: int = 0) -> dict:
    rnd = random.Random(f'{today.isoformat()}|{seed}')
    used = _used_brands(catalog)
    base = catalog['baseSpecs']
    by_id = {p['id']: p for p in base + catalog['elecSpecs']}
    pool = [p for p in base if p['id'] in set(plan['nonElecPoolIds'])]
    retired = rnd.sample(pool, plan['retireCount'])

    def new_brand(cat: str) -> str:
        pre, suf = MOCK_BRAND_POOLS.get(cat, MOCK_BRAND_POOLS['리빙'])
        for _ in range(200):
            b = rnd.choice(pre) + rnd.choice(suf)
            if b not in used:
                used.add(b)
                return b
        base_b = '새봄' + str(rnd.randint(100, 999))
        used.add(base_b)
        return base_b

    new_products = []
    used_items = set()
    for i, old in enumerate(retired):
        cat = old.get('category', '리빙')
        brand = new_brand(cat)
        choices = [c for c in MOCK_ITEMS[cat] if (cat, c[0]) not in used_items] or MOCK_ITEMS[cat]
        item, shape, palette = rnd.choice(choices)
        used_items.add((cat, item))
        street = r100(rnd.randint(15000, 120000) if cat != '패션' else rnd.randint(25000, 150000))
        msrp = r100(street * rnd.uniform(1.35, 1.75))
        excl = OPEN_MARKETS[i % len(OPEN_MARKETS)] if i < plan['generalExclusiveCount'] else None
        new_products.append({
            'replaces': old['id'], 'category': cat, 'brand': brand, 'name': f'{brand} {item}',
            'msrp': msrp, 'street': street, 'shape': shape, 'palette': palette,
            'tagline': f'{item} · 데일리 신상', 'tags': ['무료배송', '신상'], 'badge': '신상',
            'exclusivePlatform': excl,
            'imagePrompt': f'{brand} {item} 스튜디오 실사 제품 사진, 밝은 회백색 배경, 부드러운 그림자, 로고·글자 없음, 1:1',
        })

    elec_pool = [by_id[i] for i in plan['elecPoolIds'] if i in by_id]
    picked = rnd.sample(elec_pool, plan['upgradeCount'] + plan['newElectronicsCount'])
    upgrade_items, new_elec_src = picked[:plan['upgradeCount']], picked[plan['upgradeCount']:]
    upgrades = []
    for old in upgrade_items:
        brand = old.get('brand', '')
        nm = old.get('name', '')
        short = nm[len(brand) + 1:] if nm.startswith(brand + ' ') else nm
        specs = old.get('specs')
        if specs:
            new_specs = []
            for s in specs[:4]:
                m = re.search(r'(\d[\d,]*(?:\.\d+)?)', s)
                if m:
                    num = float(m.group(1).replace(',', ''))
                    bumped = num * 1.15
                    txt = f'{bumped:.1f}' if ('.' in m.group(1) or num < 10) else f'{bumped:.0f}'
                    new_specs.append(s[:m.start(1)] + txt + s[m.end(1):])
                else:
                    new_specs.append(s)
        elif old.get('category') == '가전':
            new_specs = [x.strip() for x in old.get('tagline', '').split('·')][:4]
            new_specs += ['스마트 제어'] * (4 - len(new_specs))
        else:
            new_specs = None
        perf = old.get('perf')
        if perf:
            m = re.search(r'(\d+(?:\.\d+)?)', perf)
            if m:
                perf = perf[:m.start(1)] + f'{min(9.9, float(m.group(1)) + 0.2):.1f}' + perf[m.end(1):]
        up = {
            'id': old['id'], 'name': f'{brand} {short} 2세대',
            'tagline': (old.get('tagline', '') + ' · 차세대 업그레이드').strip(' ·'),
            'msrp': r100(old.get('msrp', 100000) * 1.05), 'street': r100(old.get('street', 80000) * 1.05),
            'badge': '신상',
            'imagePrompt': f'{brand} {short} 차세대 모델, 기존 제품 사진과 같은 브랜드 디자인·색감 유지, 스튜디오 실사, 로고·글자 없음, 1:1',
        }
        if new_specs is not None:
            up['specs'] = new_specs
        if old.get('energy'):
            up['energy'] = old['energy']
        if perf:
            up['perf'] = perf
        upgrades.append(up)

    new_electronics = []
    for i in range(plan['newElectronicsCount']):
        brand = new_brand('가전')
        choices = [c for c in MOCK_ITEMS['가전'] if ('가전', c[0]) not in used_items] or MOCK_ITEMS['가전']
        item, tagline, specs, perf = rnd.choice(choices)
        used_items.add(('가전', item))
        street = r100(rnd.randint(149000, 990000))
        msrp = r100(street * rnd.uniform(1.3, 1.6))
        excl = 'lightning' if i < plan['newElectronicsExclusiveCount'] else None
        new_electronics.append({
            'category': '가전', 'brand': brand, 'name': f'{brand} {item}', 'msrp': msrp, 'street': street,
            'tagline': tagline, 'specs': specs, 'energy': '에너지 1등급', 'perf': f'성능 {perf.split()[-1]}',
            'badge': '신상', 'exclusivePlatform': excl,
            'imagePrompt': f'{brand} {item} 스튜디오 실사 제품 사진, 밝은 회백색 배경, 로고·글자 없음, 1:1',
        })

    total_elec_after = len(catalog['elecSpecs']) + plan['newElectronicsCount']
    return {
        'weekLabel': f'{today.year}년 {today.month}월 {today.day // 7 + 1}주차',
        'updatedAt': today.isoformat(),
        'note': f"기본 {len(base)} + 번개전자 {total_elec_after} = {len(base) + total_elec_after}종 실사 카탈로그",
        'retire': [p['id'] for p in retired],
        'newProducts': new_products,
        'upgrades': upgrades,
        'newElectronics': new_electronics,
    }


# ---------------------------------------------------------------------------
# 4) 변경분 정규화 · 적용 (LLM 출력 검증 + id/사진/플랫폼 등 시스템 필드 보정)
# ---------------------------------------------------------------------------
def _next_id(existing_ids, prefix: str) -> str:
    nums = [int(m.group(1)) for i in existing_ids for m in [re.match(rf'^{prefix}(\d+)$', i)] if m]
    return f'{prefix}{max(nums or [0]) + 1}'


def _hash_int(s: str) -> int:
    return int(hashlib.sha256(s.encode('utf-8')).hexdigest()[:8], 16)


def normalize_and_apply(catalog: dict, raw: dict, plan: dict, today: _dt.date, provider: str):
    """LLM 변경분(raw)을 검증·정규화해 새 catalog 를 돌려준다. 반환: (new_catalog, applied)."""
    if not isinstance(raw, dict):
        raise RuleError('변경분이 JSON 객체가 아닙니다.')
    new_cat = copy.deepcopy(catalog)
    base = new_cat['baseSpecs']
    elec = new_cat['elecSpecs']
    base_by_id = {p['id']: p for p in base}
    elec_by_id = {p['id']: p for p in elec}
    all_by_id = {**base_by_id, **elec_by_id}

    # --- meta ---
    meta = new_cat.setdefault('meta', {})
    if raw.get('weekLabel'):
        meta['weekLabel'] = str(raw['weekLabel']).strip()
    meta['updatedAt'] = str(raw.get('updatedAt') or today.isoformat()).strip()
    meta['updatedBy'] = provider
    meta['week'] = today.isoformat()

    # --- retire (비전자) ---
    retire = raw.get('retire') or []
    if not isinstance(retire, list) or any(not isinstance(x, str) for x in retire):
        raise RuleError('retire는 문자열 id 배열이어야 합니다.')
    if len(set(retire)) != len(retire):
        raise RuleError(f'retire에 중복 id가 있습니다: {retire}')
    if len(retire) != plan['retireCount']:
        raise RuleError(f"판매 종료 개수가 규칙과 다릅니다: {len(retire)} != {plan['retireCount']}")
    pool = set(plan['nonElecPoolIds'])
    bad = [i for i in retire if i not in pool]
    if bad:
        raise RuleError(f'판매 종료 후보가 아닌 id: {bad}')
    retired_specs = {i: base_by_id[i] for i in retire}

    # --- newProducts (비전자 신상품) ---
    new_raw = raw.get('newProducts') or []
    if not isinstance(new_raw, list) or len(new_raw) != plan['generalNewCount']:
        raise RuleError(f"신규 비전자 상품 개수가 규칙과 다릅니다: {len(new_raw)} != {plan['generalNewCount']}")
    used_brands = _used_brands(catalog)
    new_brand_set = set()
    new_general = []
    seen_replaces = set()
    excl_new_general = []
    next_p_existing = [p['id'] for p in base + elec if p['id'].startswith('p')]
    for i, item in enumerate(new_raw):
        if not isinstance(item, dict):
            raise RuleError('newProducts 항목이 객체가 아닙니다.')
        rep = item.get('replaces')
        if rep not in retired_specs or rep in seen_replaces:
            raise RuleError(f'newProducts.replaces가 판매 종료 목록과 1:1로 맞지 않습니다: {rep!r}')
        seen_replaces.add(rep)
        old = retired_specs[rep]
        cat = item.get('category')
        if cat != old.get('category') or cat not in NON_ELEC_CATS:
            raise RuleError(f'신상품 카테고리는 종료 상품과 같아야 합니다: {rep}({old.get("category")}) vs {cat}')
        brand = str(item.get('brand') or '').strip()
        if not brand or brand in used_brands or brand in new_brand_set:
            raise RuleError(f'신규 상품 브랜드가 기존/중복 브랜드입니다: {brand!r}')
        new_brand_set.add(brand)
        name = str(item.get('name') or '').strip()
        if not name.startswith(brand + ' '):
            raise RuleError(f'신상품 name은 "{brand} 아이템" 형태여야 합니다: {name!r}')
        msrp, street = int(item.get('msrp') or 0), int(item.get('street') or 0)
        if not (0 < street < msrp):
            raise RuleError(f'신상품 가격이 올바르지 않습니다: msrp={msrp}, street={street}')
        excl = item.get('exclusivePlatform') or None
        if excl is not None and excl not in OPEN_MARKETS:
            raise RuleError(f'일반 신상품의 exclusivePlatform은 {OPEN_MARKETS} 또는 null이어야 합니다(v33: 직구포트 alibana는 해외직구 전용): {excl!r}')
        if excl:
            excl_new_general.append(rep)
        pid = _next_id(next_p_existing, 'p')
        next_p_existing.append(pid)
        shape = str(item.get('shape') or old.get('shape') or 'box')
        palette = item.get('palette') if isinstance(item.get('palette'), list) and item.get('palette') else (old.get('palette') or ['#64748b', '#cbd5e1'])
        tags = item.get('tags') if isinstance(item.get('tags'), list) and item.get('tags') else ['무료배송', '신상']
        spec = {
            'id': pid, 'photo': f'assets/products/{pid}.webp', 'brand': brand, 'name': name,
            'category': cat, 'msrp': r100(msrp), 'street': r100(street), 'shape': shape, 'palette': [str(c) for c in palette[:2]],
            'tagline': str(item.get('tagline') or f'{name} · 주간 신상품'),
            'tags': [str(t) for t in tags], 'badge': str(item.get('badge') or '신상'),
            'rating': round(min(5.0, max(4.0, float(item.get('rating') or 4.6))), 1),
            'reviews': int(item.get('reviews') or (200 + _hash_int(pid) % 900)),
            'anchor': int(item.get('anchor') if item.get('anchor') is not None else _hash_int(pid) % 5),
        }
        if excl:
            spec['exclusivePlatform'] = excl
        new_general.append({'spec': spec, 'imagePrompt': str(item.get('imagePrompt') or ''), 'replaces': rep})
    if len(excl_new_general) != plan['generalExclusiveCount']:
        raise RuleError(f"일반 신상품 단독판매 개수가 규칙과 다릅니다: {len(excl_new_general)} != {plan['generalExclusiveCount']}")

    # --- upgrades (전자기기 20% 차세대) ---
    up_raw = raw.get('upgrades') or []
    if not isinstance(up_raw, list) or len(up_raw) != plan['upgradeCount']:
        raise RuleError(f"업그레이드 개수가 규칙과 다릅니다: {len(up_raw)} != {plan['upgradeCount']}")
    elec_pool = set(plan['elecPoolIds'])
    seen_up = set()
    upgrades = []
    for item in up_raw:
        if not isinstance(item, dict):
            raise RuleError('upgrades 항목이 객체가 아닙니다.')
        pid = item.get('id')
        if pid not in elec_pool or pid in seen_up:
            raise RuleError(f'업그레이드 대상이 elecPool에 없거나 중복입니다: {pid!r}')
        seen_up.add(pid)
        old = all_by_id[pid]
        brand = old.get('brand', '')
        name = str(item.get('name') or '').strip()
        if not name or not name.startswith(brand):
            raise RuleError(f'업그레이드 name은 기존 브랜드({brand})로 시작해야 합니다: {name!r}')
        msrp, street = int(item.get('msrp') or old.get('msrp') or 0), int(item.get('street') or old.get('street') or 0)
        if not (0 < street < msrp):
            raise RuleError(f'업그레이드 가격이 올바르지 않습니다: msrp={msrp}, street={street}')
        patch = {
            'name': name,
            'tagline': str(item.get('tagline') or old.get('tagline') or name),
            'msrp': r100(msrp), 'street': r100(street),
            'badge': str(item.get('badge') or '신상'),
            'generation': int(old.get('generation') or 1) + 1,
        }
        if old.get('category') == '가전':
            specs = item.get('specs')
            if not isinstance(specs, list) or len([s for s in specs if str(s).strip()]) < 4:
                raise RuleError(f'가전 업그레이드는 specs 4개가 필요합니다: {pid}')
            patch['specs'] = [str(s).strip() for s in specs][:4]
            patch['energy'] = str(item.get('energy') or old.get('energy') or '에너지 1등급')
            patch['perf'] = str(item.get('perf') or old.get('perf') or '성능 9.0')
        else:
            if isinstance(item.get('specs'), list) and item.get('specs'):
                patch['specs'] = [str(s).strip() for s in item['specs']]
            if item.get('energy'):
                patch['energy'] = str(item['energy'])
            if item.get('perf'):
                patch['perf'] = str(item['perf'])
        if item.get('rating') is not None:
            patch['rating'] = round(min(5.0, max(4.0, float(item['rating']))), 1)
        if item.get('reviews') is not None:
            patch['reviews'] = int(item['reviews'])
        upgrades.append({'id': pid, 'patch': patch, 'old_name': old.get('name'), 'imagePrompt': str(item.get('imagePrompt') or ''), 'line': 'elec' if pid in elec_by_id else 'base'})

    # --- newElectronics (전자기기 10% 신규 교체) ---
    nel_raw = raw.get('newElectronics') or []
    if not isinstance(nel_raw, list) or len(nel_raw) != plan['newElectronicsCount']:
        raise RuleError(f"신규 가전 개수가 규칙과 다릅니다: {len(nel_raw)} != {plan['newElectronicsCount']}")
    next_e_existing = [p['id'] for p in elec]
    new_elec = []
    excl_new_elec = 0
    for item in nel_raw:
        if not isinstance(item, dict):
            raise RuleError('newElectronics 항목이 객체가 아닙니다.')
        if item.get('category') != '가전':
            raise RuleError(f"신규 전자기기 category는 '가전'이어야 합니다: {item.get('category')!r}")
        brand = str(item.get('brand') or '').strip()
        if not brand or brand in used_brands or brand in new_brand_set:
            raise RuleError(f'신규 가전 브랜드가 기존/중복 브랜드입니다: {brand!r}')
        new_brand_set.add(brand)
        name = str(item.get('name') or '').strip()
        if not name.startswith(brand + ' '):
            raise RuleError(f'신규 가전 name은 "{brand} 아이템" 형태여야 합니다: {name!r}')
        msrp, street = int(item.get('msrp') or 0), int(item.get('street') or 0)
        if not (0 < street < msrp):
            raise RuleError(f'신규 가전 가격이 올바르지 않습니다: msrp={msrp}, street={street}')
        specs = item.get('specs')
        if not isinstance(specs, list) or len([s for s in specs if str(s).strip()]) < 4:
            raise RuleError(f'신규 가전은 specs 4개가 필요합니다: {name}')
        excl = item.get('exclusivePlatform') or None
        if excl not in (None, 'lightning'):
            raise RuleError(f"신규 가전 exclusivePlatform은 'lightning' 또는 null이어야 합니다: {excl!r}")
        if excl == 'lightning':
            excl_new_elec += 1
        eid = _next_id(next_e_existing, 'elec')
        next_e_existing.append(eid)
        h = _hash_int(eid)
        shared = [OPEN_MARKETS[(h + k) % len(OPEN_MARKETS)] for k in range(2)]
        spec = {
            'id': eid, 'photo': f'assets/products/{eid}.webp', 'brand': brand, 'name': name, 'category': '가전',
            'msrp': r100(msrp), 'street': r100(street),
            'tagline': str(item.get('tagline') or f'{name} · 가전 신상품'),
            'specs': [str(s).strip() for s in specs][:4],
            'energy': str(item.get('energy') or '에너지 1등급'),
            'perf': str(item.get('perf') or '성능 9.0'),
            'badge': str(item.get('badge') or '신상'),
            'rating': round(min(5.0, max(4.0, float(item.get('rating') or 4.7))), 1),
            'reviews': int(item.get('reviews') or (150 + h % 800)),
            'anchor': 0 if excl == 'lightning' else (h % 4) + 1,
        }
        if excl == 'lightning':
            spec['exclusivePlatform'] = 'lightning'
        else:
            spec['platforms'] = ['lightning'] + shared
        new_elec.append({'spec': spec, 'imagePrompt': str(item.get('imagePrompt') or '')})
    if excl_new_elec != plan['newElectronicsExclusiveCount']:
        raise RuleError(f"신규 가전 단독판매 개수가 규칙과 다릅니다: {excl_new_elec} != {plan['newElectronicsExclusiveCount']}")

    # --- 적용 ---
    new_base = [p for p in base if p['id'] not in retired_specs] + [x['spec'] for x in new_general]
    for up in upgrades:
        target = base_by_id.get(up['id']) or elec_by_id.get(up['id'])
        target.update(up['patch'])
    new_elec_specs = elec + [x['spec'] for x in new_elec]
    new_cat['baseSpecs'] = new_base
    new_cat['elecSpecs'] = new_elec_specs
    total_base, total_elec = len(new_base), len(new_elec_specs)
    meta['note'] = f'기본 {total_base} + 번개전자 {total_elec} = {total_base + total_elec}종 실사 카탈로그'
    meta['lastUpdate'] = {
        'date': today.isoformat(),
        'provider': provider,
        'retired': [p['id'] for p in retired_specs.values()],
        'addedBase': [x['spec']['id'] for x in new_general],
        'upgraded': [u['id'] for u in upgrades],
        'addedElec': [x['spec']['id'] for x in new_elec],
        'replaces': {x['spec']['id']: x['replaces'] for x in new_general},
    }

    applied = {
        'retired': list(retire),
        'retired_specs': retired_specs,
        'new_general': new_general,
        'upgrades': upgrades,
        'new_elec': new_elec,
    }
    return new_cat, applied


# ---------------------------------------------------------------------------
# 5) 규칙 검증 (apply 후 카탈로그 전체 불변식)
# ---------------------------------------------------------------------------
def _fnv1a32(text: str) -> int:
    h = 2166136261
    for ch in str(text):
        h ^= ord(ch)
        h = (h * 16777619) & 0xffffffff
    return h


def _mulberry32(seed: int):
    a = seed & 0xffffffff

    def _next():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xffffffff
        t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xffffffff
        t = (t + (((t ^ (t >> 7)) * (t | 61)) & 0xffffffff)) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296

    return _next


def resolve_platforms_spec(spec: dict) -> list:
    """data.js resolvePlatforms(v33)의 파이썬 미러 — 정적 불변식 검사용."""
    overseas = spec.get('overseas') is True
    excl = spec.get('exclusivePlatform')
    if excl:
        if not (excl in OVERSEAS_ONLY_MARKETS and not overseas):
            return [excl]
    plats = spec.get('platforms')
    if isinstance(plats, list) and plats:
        out = []
        for pid in plats:
            if pid in PLATFORM_PROFILES['가전'] and pid not in out and (overseas or pid != OVERSEAS_MARKET):
                out.append(pid)
        if out:
            return out[:4]
    base_pool = [x for x in PLATFORM_PROFILES.get(spec.get('category') or '', ['coupbang', 'nava', '12st', 'otsinsa', 'alibana']) if x != 'lightning']
    pool = base_pool[:] if overseas else [x for x in base_pool if x != OVERSEAS_MARKET]
    seed = _fnv1a32(f"{spec.get('id', '')}|{spec.get('name', '')}|{spec.get('category', '')}")
    rand = _mulberry32(seed)
    shuffled = pool[:]
    for i in range(len(shuffled) - 1, 0, -1):
        j = int(rand() * (i + 1))
        shuffled[i], shuffled[j] = shuffled[j], shuffled[i]
    must = pool[0]
    rest = [x for x in shuffled if x != must]
    max_n = min(4, len(pool))
    r = rand()
    count = max_n if max_n <= 2 else (2 if r < 0.30 else (3 if r < 0.75 else max_n))
    chosen = [must] + rest[:count - 1]
    if overseas and OVERSEAS_MARKET not in chosen:
        chosen = chosen[:max(1, len(chosen) - 1)] + [OVERSEAS_MARKET]
    anchor_pos = max(0, int(spec.get('anchor') or 0) % len(chosen))
    return chosen[anchor_pos:] + chosen[:anchor_pos]


def validate_catalog(catalog: dict) -> list:
    """카탈로그 전체 불변식을 검사해 문제 목록을 돌려준다(빈 리스트 = 통과)."""
    problems = []
    base = catalog.get('baseSpecs') or []
    elec = catalog.get('elecSpecs') or []
    ad = catalog.get('adSpecs') or []
    lux = catalog.get('luxurySpecs') or []
    if catalog.get('schemaVersion') != 1:
        problems.append('schemaVersion != 1')
    for key, arr in (('baseSpecs', base), ('elecSpecs', elec), ('adSpecs', ad), ('luxurySpecs', lux)):
        if not arr:
            problems.append(f'{key} 비어 있음')
    ids = [p.get('id') for p in base + elec + ad + lux]
    if len(ids) != len(set(ids)):
        problems.append('상품 id 중복')
    for key, arr in (('baseSpecs', base), ('elecSpecs', elec)):
        for p in arr:
            pid = p.get('id', '?')
            if not PHOTO_RE.match(p.get('photo') or '') or p['photo'] != f"assets/products/{pid}.webp":
                problems.append(f'{pid}: photo 경로가 assets/products/{{id}}.webp 형식이 아님')
            if not p.get('brand') or not p.get('name') or not str(p.get('name', '')).startswith(p.get('brand', '') + ' '):
                problems.append(f'{pid}: name이 "{p.get("brand")} ..." 형태가 아님')
            if not (isinstance(p.get('msrp'), int) and isinstance(p.get('street'), int) and 0 < p['street'] < p['msrp']):
                problems.append(f'{pid}: 가격(msrp/street) 오류')
            if not (p.get('category') in NON_ELEC_CATS + ELEC_CATS):
                problems.append(f'{pid}: 알 수 없는 카테고리 {p.get("category")!r}')
            if not isinstance(p.get('tagline'), str) or not p['tagline'].strip():
                problems.append(f'{pid}: tagline 없음')
            # v33: 직구포트(alibana) 해외직구 전용화 불변식
            plats = resolve_platforms_spec(p)
            if not plats:
                problems.append(f'{pid}: 입점 몰이 0개(고아 상품)')
            if OVERSEAS_MARKET in plats and p.get('overseas') is not True:
                problems.append(f'{pid}: 직구포트({OVERSEAS_MARKET}) 입점 상품이 해외직구(overseas)가 아님')
            if p.get('overseas') is True and OVERSEAS_MARKET not in plats:
                problems.append(f'{pid}: overseas 상품이 직구포트에 입점하지 않음')
            if p.get('exclusivePlatform') == OVERSEAS_MARKET and p.get('overseas') is not True:
                problems.append(f'{pid}: 직구포트 단독판매 상품이 해외직구(overseas)가 아님')
    for p in elec:
        if p.get('category') != '가전':
            problems.append(f"{p['id']}: 번개전자 상품 카테고리가 '가전'이 아님")
        if not isinstance(p.get('specs'), list) or len(p.get('specs') or []) < 4:
            problems.append(f"{p['id']}: specs 4개 필요")
    for p in base:
        if p.get('category') not in NON_ELEC_CATS + ELEC_CATS:
            problems.append(f"{p['id']}: 알 수 없는 카테고리")
    # 브랜드 1카테고리 원칙 (base+elec+ad)
    brand_cats = {}
    for p in base + elec + ad:
        brand_cats.setdefault(p.get('brand'), set()).add(p.get('category'))
    for b, cs in brand_cats.items():
        if len(cs) > 1:
            problems.append(f'브랜드 {b}가 여러 카테고리 취급: {sorted(cs)}')
    # 모노옷장 80% 단독 유지
    ots = [p for p in base if p.get('brand') == '모노옷장' or p.get('exclusivePlatform') == 'otsinsa']
    if ots:
        ots_excl = sum(1 for p in ots if p.get('exclusivePlatform') == 'otsinsa')
        if abs(ots_excl / len(ots) - 0.8) > 1e-9:
            problems.append(f'모노옷장 단독 비율이 80%가 아님: {ots_excl}/{len(ots)}')
    # 번개전자 단독 50% (±3%p)
    if elec:
        le = sum(1 for p in elec if p.get('exclusivePlatform') == 'lightning')
        ratio = le / len(elec)
        if abs(ratio - 0.5) > 0.03:
            problems.append(f'번개전자 단독 비율이 50%±3%p를 벗어남: {le}/{len(elec)} = {ratio:.3f}')
        for p in elec:
            if p.get('exclusivePlatform') != 'lightning':
                plats = p.get('platforms') or []
                if 'lightning' not in plats or len(plats) < 2:
                    problems.append(f"{p['id']}: 공유 가전은 lightning 포함 2몰 이상 platforms 필요")
    # 일반 상품은 번개전자·백화점에서 판매하지 않음 / 백화점 100% 단독
    for p in lux:
        if p.get('line') not in ('boutique', 'gourmet', 'tech'):
            problems.append(f"{p.get('id')}: luxury line 오류")
    houses = catalog.get('luxuryHouses') or {}
    for p in lux:
        h = houses.get(p.get('house'))
        if not h:
            problems.append(f"{p.get('id')}: 알 수 없는 luxury house {p.get('house')!r}")
        elif p.get('subcategory') not in (h.get('categories') or []):
            problems.append(f"{p.get('id')}: {h.get('name')} 취급 카테고리({p.get('subcategory')}) 위반")
    return problems


def validate_after(before: dict, after: dict, plan: dict) -> list:
    """주간 변경 직후 추가로 확인하는 비율·개수 규칙."""
    problems = validate_catalog(after)
    base0, elec0 = before['baseSpecs'], before['elecSpecs']
    base1, elec1 = after['baseSpecs'], after['elecSpecs']
    if len(base1) != len(base0):
        problems.append(f'기본 상품 수가 바뀜: {len(base0)} → {len(base1)}')
    if len(elec1) != len(elec0) + plan['newElectronicsCount']:
        problems.append(f"번개전자 상품 수 예상과 다름: {len(elec0)}+{plan['newElectronicsCount']} vs {len(elec1)}")
    if len(base1) + len(elec1) != len(base0) + len(elec0) + plan['newElectronicsCount']:
        problems.append('전체 상품 수 예상과 다름')
    ids0 = {p['id'] for p in base0 + elec0}
    ids1 = {p['id'] for p in base1 + elec1}
    # 신규 브랜드: 기존에 없던 이름, 1브랜드 1상품 1카테고리
    before_brands = _used_brands(before)
    new_products = [p for p in base1 + elec1 if p['id'] not in ids0]
    new_brands = [p['brand'] for p in new_products]
    if len(new_brands) != len(set(new_brands)):
        problems.append('신규 상품 브랜드가 서로 중복됨(1브랜드 1상품 원칙 위반)')
    collide = [b for b in new_brands if b in before_brands]
    if collide:
        problems.append(f'신규 상품이 기존 브랜드를 재사용함: {collide[:3]}')
    counts = {}
    for p in new_products:
        counts[p['brand']] = counts.get(p['brand'], 0) + 1
    if any(c != 1 for c in counts.values()):
        problems.append('신규 브랜드가 2개 이상 상품에 쓰임')
    cat_counts = {}
    for p in new_products:
        cat_counts[p['category']] = cat_counts.get(p['category'], 0) + 1
    # 일반 신규 단독 10% (±)
    general_new = [p for p in new_products if p['category'] in NON_ELEC_CATS]
    if general_new:
        g_excl = sum(1 for p in general_new if p.get('exclusivePlatform') in OPEN_MARKETS)
        if abs(g_excl / len(general_new) - 0.10) > 0.10 + 1e-9:
            problems.append(f'일반 신규 상품 단독 비율이 약 10% 범위 밖: {g_excl}/{len(general_new)}')
        if g_excl < 1:
            problems.append('일반 신규 상품에 단독판매가 1개도 없음')
    # 번개전자 신규 50% (±)
    new_elec = [p for p in new_products if p['category'] == '가전']
    if new_elec:
        e_excl = sum(1 for p in new_elec if p.get('exclusivePlatform') == 'lightning')
        if abs(e_excl / len(new_elec) - 0.5) > 0.1 + 1e-9:
            problems.append(f'신규 가전 단독 비율이 50% 범위 밖: {e_excl}/{len(new_elec)}')
    # 업그레이드: 기존 id 유지, 브랜드 불변, 20%±2%p
    unchanged_brand_bad = []
    for p in base1 + elec1:
        if p['id'] in ids0:
            old = next((x for x in base0 + elec0 if x['id'] == p['id']), None)
            if old and (old.get('brand') != p.get('brand') or old.get('category') != p.get('category')):
                unchanged_brand_bad.append(p['id'])
    if unchanged_brand_bad:
        problems.append(f'기존 상품의 브랜드/카테고리가 바뀜: {unchanged_brand_bad[:3]}')
    # 카테고리별 최소 수량
    for cat in NON_ELEC_CATS + ELEC_CATS:
        if sum(1 for p in base1 + elec1 if p.get('category') == cat) < 5:
            problems.append(f'카테고리 {cat} 상품이 5종 미만')
    return problems


# ---------------------------------------------------------------------------
# 6) 이미지 API · 720×720 JPEG 최적화
# ---------------------------------------------------------------------------
def _brand_brief(item: dict) -> dict:
    """v23: 가상 브랜드 아이덴티티(팔레트·모노그램·영문 워드마크·무드) — 이미지 프롬프트 공용."""
    try:
        from detailgen import brand as _brand
        return _brand.brand_identity(item)
    except Exception:
        pal = [c for c in (item.get('palette') or []) if isinstance(c, str) and c.startswith('#')] or ['#4f46e5', '#c7d2fe']
        return {'brand': item.get('brand', ''), 'brand_en': '', 'monogram': (item.get('brand') or 'S')[:1], 'mood': '', 'palette': pal[:2]}


def _brand_direction(item: dict) -> str:
    bi = _brand_brief(item)
    pal = ' · '.join(bi.get('palette') or [])
    mood = bi.get('mood') or '브랜드 고유의 감성'
    return (f"가상 브랜드 '{bi.get('brand', '')}'의 브랜드 컬러({pal})와 무드('{mood}')를 패키징·라벨·소품에 반영하고, "
            f"제품 또는 패키지에 가상 브랜드 워드마크 '{bi.get('brand', '')}'와 모노그램 '{bi.get('monogram', '')}' 심볼을 "
            f"브랜드 로고처럼 자연스럽게 배치(실존 브랜드·상표·실제 로고·유명 캐릭터 모방 금지, 가상 브랜드 전용).")


def image_prompt_new(item: dict) -> str:
    return (f"상상 쇼핑 카탈로그용 스튜디오 실사 제품 사진. '{item['brand']} {item['name']}' — {item.get('tagline', '')}. "
            f"{item.get('category', '')} 카테고리의 신상품. {_brand_direction(item)} "
            f"밝은 회백색 스튜디오 배경, 부드러운 그림자, 정면 3/4 구도, "
            f"선명한 고해상도 커머스 사진, 사람 없음, 1:1 정사각형.")


def image_prompt_upgrade(patch: dict, old: dict) -> str:
    brand = old.get('brand', '')
    merged = {**old, **patch, 'brand': brand}
    return (f"제공된 기존 제품 사진의 브랜드({brand}) 디자인 정체성과 색감을 그대로 유지하면서 차세대 모델로 업그레이드된 제품 사진. "
            f"'{patch.get('name', old.get('name', ''))}' — {patch.get('tagline', '')}. 기존 제품의 실루엣과 컬러 포인트를 계승하되 마감과 디테일을 더 세련되게. "
            f"{_brand_direction(merged)} "
            f"스튜디오 실사 제품 사진, 밝은 회백색 배경, 부드러운 그림자, 정면 3/4 구도, 사람 없음, 1:1 정사각형.")


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode('ascii')


def openai_generate_image(prompt: str, api_key: str, model: str, ref_bytes: bytes | None = None, timeout: int = 240) -> bytes:
    if ref_bytes is None:
        payload = {'model': model, 'prompt': prompt, 'size': '1024x1024', 'quality': 'medium', 'n': 1, 'output_format': 'jpeg', 'background': 'opaque'}
        try:
            data = _http_json('https://api.openai.com/v1/images/generations', payload, {'Authorization': f'Bearer {api_key}'}, timeout=timeout)
        except RuntimeError:
            payload = {'model': model, 'prompt': prompt, 'size': '1024x1024', 'n': 1}
            data = _http_json('https://api.openai.com/v1/images/generations', payload, {'Authorization': f'Bearer {api_key}'}, timeout=timeout)
        d = data['data'][0]
        return base64.b64decode(d['b64_json']) if d.get('b64_json') else urllib.request.urlopen(d['url'], timeout=timeout).read()
    # image-to-image(edit): 멀티파트 form-data
    boundary = '----isweekly' + uuid.uuid4().hex
    fields = {'model': model, 'prompt': prompt, 'size': '1024x1024', 'quality': 'medium', 'n': '1'}
    body = io.BytesIO()
    for k, v in fields.items():
        body.write(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode('utf-8'))
    body.write(f'--{boundary}\r\nContent-Disposition: form-data; name="image[]"; filename="reference.jpg"\r\nContent-Type: image/jpeg\r\n\r\n'.encode('utf-8'))
    body.write(ref_bytes)
    body.write(f'\r\n--{boundary}--\r\n'.encode('utf-8'))
    req = urllib.request.Request(
        'https://api.openai.com/v1/images/edits', data=body.getvalue(),
        headers={'Authorization': f'Bearer {api_key}', 'Content-Type': f'multipart/form-data; boundary={boundary}'}, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            data = json.loads(res.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        raise RuntimeError(f'HTTP {e.code} from images/edits: {e.read().decode("utf-8", "replace")[:600]}') from e
    d = data['data'][0]
    return base64.b64decode(d['b64_json']) if d.get('b64_json') else urllib.request.urlopen(d['url'], timeout=timeout).read()


def gemini_generate_image(prompt: str, api_key: str, model: str, ref_bytes: bytes | None = None, imagen_model: str = 'imagen-3.0-generate-002', timeout: int = 240) -> bytes:
    parts = [{'text': prompt}]
    if ref_bytes is not None:
        parts.append({'inline_data': {'mime_type': 'image/jpeg', 'data': _b64(ref_bytes)}})
    payload = {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE']}}
    try:
        data = _http_json(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', payload, {'x-goog-api-key': api_key}, timeout=timeout)
        for cand in data.get('candidates', []):
            for part in (cand.get('content') or {}).get('parts', []):
                inline = part.get('inlineData') or part.get('inline_data')
                if inline and inline.get('data'):
                    return base64.b64decode(inline['data'])
        raise RuntimeError('Gemini 이미지 응답에 inlineData가 없습니다.')
    except RuntimeError as e:
        if ref_bytes is not None and 'HTTP 404' not in str(e) and 'HTTP 400' not in str(e):
            raise
        # 폴백: Imagen 3 text-to-image (참고 이미지 미지원 시 프롬프트만으로 생성)
        payload = {'instances': [{'prompt': prompt}], 'parameters': {'sampleCount': 1, 'aspectRatio': '1:1'}}
        data = _http_json(f'https://generativelanguage.googleapis.com/v1beta/models/{imagen_model}:predict', payload, {'x-goog-api-key': api_key}, timeout=timeout)
        pred = data['predictions'][0]
        return base64.b64decode(pred.get('bytesBase64Encoded') or pred.get('bytes_base64_encoded'))


def _hex_rgb(h, default=(79, 70, 229)):
    try:
        h = str(h).lstrip('#')
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    except Exception:
        return default


def mock_image(prompt: str, ref_bytes: bytes | None, seed: str, base_photo: bytes | None = None, brand: str | None = None) -> bytes:
    """--dry-run용 목 이미지: 기존 상품 사진에 색조·크롭 변주를 입혀 새 스튜디오 사진처럼 만든다.
    v23: brand가 있으면 가상 브랜드 로고 배지(팔레트 + 모노그램 + 영문 워드마크)를 함께 그려 넣는다."""
    from PIL import Image, ImageEnhance, ImageDraw
    src = ref_bytes or base_photo
    if src is None:
        raise RuntimeError('mock_image: 원본 이미지가 없습니다.')
    im = Image.open(io.BytesIO(src)).convert('RGB')
    w, h = im.size
    side = min(w, h)
    rnd = random.Random(seed)
    left = (w - side) // 2 + rnd.randint(-side // 20, side // 20)
    top = (h - side) // 2 + rnd.randint(-side // 20, side // 20)
    left = max(0, min(w - side, left))
    top = max(0, min(h - side, top))
    im = im.crop((left, top, left + side, top + side)).resize((720, 720), Image.LANCZOS)
    im = ImageEnhance.Color(im).enhance(0.7 if ref_bytes is None else 1.05)
    im = ImageEnhance.Brightness(im).enhance(rnd.uniform(0.96, 1.06))
    if ref_bytes is None:
        # 신규 상품 목 이미지: 하단에 카테고리 색 띠를 살짝 넣어 기존 사진과 구분되게
        band = Image.new('RGB', (720, 14), tuple(int(rnd.randint(40, 200)) for _ in range(3)))
        im.paste(band, (0, 706))
    if brand:
        try:
            bi = _brand_brief(brand if isinstance(brand, dict) else {'brand': brand})
            c1 = _hex_rgb(bi['palette'][0]) if bi.get('palette') else (79, 70, 229)
            d = ImageDraw.Draw(im)
            try:
                from PIL import ImageFont
                font_big = ImageFont.load_default(size=30)
                font_small = ImageFont.load_default(size=16)
            except Exception:
                font_big = font_small = None
            d.rounded_rectangle((22, 22, 86, 86), radius=18, fill=c1)
            mono = ((bi.get('brand_en') or 'S')[:1] or 'S').upper()
            d.text((54, 52), mono, fill=(255, 255, 255), anchor='mm', font=font_big)
            en = (bi.get('brand_en') or '')[:14]
            if en:
                tw = int(13 * len(en)) + 24
                d.rounded_rectangle((96, 34, 96 + tw, 74), radius=12, fill=(255, 255, 255))
                d.text((96 + 12, 53), en, fill=c1, anchor='lm', font=font_small)
        except Exception:
            pass
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=90, method=6)
    return buf.getvalue()


def save_720_webp(data: bytes, out_path: str, quality: int = 82) -> tuple:
    """어떤 비율의 이미지든 중앙 크롭 후 720×720 WebP로 저장한다(v31)."""
    from PIL import Image
    im = Image.open(io.BytesIO(data)).convert('RGB')
    w, h = im.size
    side = min(w, h)
    left, top = (w - side) // 2, (h - side) // 2
    im = im.crop((left, top, left + side, top + side)).resize((720, 720), Image.LANCZOS)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    im.save(out_path, 'WEBP', quality=quality, method=6)
    return im.size


def generate_all_images(provider: str, applied: dict, before: dict, out_products_dir: str, dry_run: bool, seed: str = '') -> list:
    """신규 상품(신규 브랜드) · 신규 가전 · 전자기기 업그레이드(기존 사진 입력) 이미지를 생성해 720×720 WebP로 저장."""
    from PIL import Image
    api_key = os.environ.get('OPENAI_API_KEY' if provider == 'openai' else 'GEMINI_API_KEY', '')
    openai_img_model = os.environ.get('OPENAI_IMAGE_MODEL', 'gpt-image-1')
    gemini_img_model = os.environ.get('GEMINI_IMAGE_MODEL', 'gemini-2.5-flash-image')
    gemini_imagen_model = os.environ.get('GEMINI_IMAGEN_MODEL', 'imagen-3.0-generate-002')
    root = ROOT
    old_by_id = {p['id']: p for p in before['baseSpecs'] + before['elecSpecs']}
    results = []

    def real_or_mock(prompt, ref_bytes, base_photo, key, brand=None):
        if dry_run or not api_key:
            return mock_image(prompt, ref_bytes, seed + '|' + key, base_photo=base_photo, brand=brand)
        if provider == 'openai':
            return openai_generate_image(prompt, api_key, openai_img_model, ref_bytes=ref_bytes)
        return gemini_generate_image(prompt, api_key, gemini_img_model, ref_bytes=ref_bytes, imagen_model=gemini_imagen_model)

    def base_bytes_for(cat: str, pid: str = '') -> bytes:
        """목 이미지용 소스로 쓸 기존 실사 사진(카테고리 대표 상품)."""
        cand = pid or {'패션': 'p5', '식품': 'p9', '리빙': 'p13', '가전': 'elec21', '테크': 'p1'}.get(cat, 'p1')
        for pid2 in (cand, 'p1'):
            fp = os.path.join(root, 'assets', 'products', f'{pid2}.webp')
            if os.path.isfile(fp):
                with open(fp, 'rb') as fh:
                    return fh.read()
        raise RuntimeError('목 이미지 소스가 될 기존 상품 사진이 없습니다.')

    # 신규 일반 상품
    for entry in applied['new_general']:
        spec = entry['spec']
        prompt = entry['imagePrompt'] or image_prompt_new(spec)
        src = base_bytes_for(spec['category'], entry.get('replaces', ''))
        raw = real_or_mock(prompt, None, src, spec['id'], brand=spec)
        out_path = os.path.join(out_products_dir, f"{spec['id']}.webp")
        size = save_720_webp(raw, out_path)
        results.append({'id': spec['id'], 'kind': 'new', **({'prompt': prompt} if dry_run else {}), 'size': size, 'path': out_path})

    # 신규 가전
    for entry in applied['new_elec']:
        spec = entry['spec']
        prompt = entry['imagePrompt'] or image_prompt_new(spec)
        src = base_bytes_for('가전', 'elec21')
        raw = real_or_mock(prompt, None, src, spec['id'], brand=spec)
        out_path = os.path.join(out_products_dir, f"{spec['id']}.webp")
        size = save_720_webp(raw, out_path)
        results.append({'id': spec['id'], 'kind': 'new-elec', **({'prompt': prompt} if dry_run else {}), 'size': size, 'path': out_path})

    # 전자기기 업그레이드 (image-to-image: 기존 제품 사진을 입력으로)
    for up in applied['upgrades']:
        pid = up['id']
        old = old_by_id[pid]
        old_photo = os.path.join(root, 'assets', 'products', f'{pid}.webp')
        ref_bytes = None
        if os.path.isfile(old_photo):
            with open(old_photo, 'rb') as fh:
                ref_bytes = fh.read()
        if ref_bytes is None:
            raise RuleError(f'업그레이드 원본 사진이 없습니다: {old_photo}')
        prompt = up['imagePrompt'] or image_prompt_upgrade(up['patch'], old)
        raw = real_or_mock(prompt, ref_bytes, ref_bytes, pid, brand=old)
        out_path = os.path.join(out_products_dir, f'{pid}.webp')
        size = save_720_webp(raw, out_path)
        results.append({'id': pid, 'kind': 'upgrade', **({'prompt': prompt} if dry_run else {}), 'size': size, 'path': out_path})
    return results


# ---------------------------------------------------------------------------
# 7) 상세 설명 이미지(generate_details.py) · 폴백 동기화 · sw 범프 · 이미지 정리
# ---------------------------------------------------------------------------
def run_details_generator(catalog_path: str, photo_dir: str, out_dir: str, ids: list, sample: int = 0) -> bool:
    """tools/generate_details.py 를 호출해 신규·업그레이드 상품 상세 이미지를 만든다."""
    if not ids:
        return True
    todo = ids[:sample] if sample and sample > 0 else ids
    env = dict(os.environ)
    env.setdefault('IS_DETAILGEN_TMP', os.path.join(tempfile.gettempdir(), 'detailgen'))
    cmd = [sys.executable, os.path.join(ROOT, 'tools', 'generate_details.py'),
           '--only', ','.join(todo), '--catalog', catalog_path, '--out', out_dir]
    if photo_dir:
        cmd += ['--photo-dir', photo_dir]
    print('[details]', ' '.join(cmd), flush=True)
    proc = subprocess.run(cmd, env=env)
    return proc.returncode == 0


def sync_data_js_fallback(data_js_path: str, catalog: dict) -> bool:
    """data.js 내장 FALLBACK_CATALOG 스냅샷을 catalog.json 내용과 동일하게 다시 쓴다."""
    with open(data_js_path, encoding='utf-8') as fh:
        src = fh.read()
    start_marker = '  const FALLBACK_CATALOG = '
    end_marker = ';\n\n  const IS = {'
    i = src.find(start_marker)
    j = src.find(end_marker, i)
    if i < 0 or j < 0:
        raise RuleError('data.js에서 FALLBACK_CATALOG 블록을 찾지 못했습니다.')
    body = json.dumps(catalog, ensure_ascii=False, indent=1)
    body = '\n'.join('  ' + line for line in body.split('\n'))
    new_src = src[:i] + start_marker + body.lstrip() + src[j:]
    with open(data_js_path, 'w', encoding='utf-8') as fh:
        fh.write(new_src)
    return True


def bump_sw_cache(sw_path: str, note: str = '') -> tuple:
    with open(sw_path, encoding='utf-8') as fh:
        src = fh.read()
    m = CACHE_RE.search(src)
    if not m:
        raise RuleError('sw.js에서 CACHE_NAME(is-cache-vN)을 찾지 못했습니다.')
    old = f'is-cache-v{m.group(1)}'
    new = f'is-cache-v{int(m.group(1)) + 1}'
    src = src.replace(m.group(0), f"const CACHE_NAME = '{new}';", 1)
    line1 = '/* 상상 쇼핑 — 오프라인 앱 셸 캐시 서비스 워커 */'
    if src.startswith(line1) and note:
        src = line1 + '\n/* ' + note + ' */' + src[len(line1):]
    with open(sw_path, 'w', encoding='utf-8') as fh:
        fh.write(src)
    return old, new


def referenced_image_stems(catalog: dict, data_js_text: str) -> set:
    stems = set()
    for key in ('baseSpecs', 'elecSpecs', 'adSpecs', 'luxurySpecs'):
        for p in catalog.get(key) or []:
            m = PHOTO_RE.match(p.get('photo') or '')
            if m:
                stems.add(m.group(1).lower())
    # data.js 의 GEN_ITEMS 템플릿 · 상세 폴백 · 기타 참조 사진도 모두 보호
    for m in re.finditer(r'assets/products/([a-z0-9_]+)\.webp', data_js_text, re.I):
        stems.add(m.group(1).lower())
    return stems


def clean_unused_images(root: str, catalog: dict, retired_ids: list) -> list:
    """단종 상품 이미지 정리 — 어느 상품·템플릿·폴백에서도 참조하지 않는 파일만 삭제."""
    data_js_path = os.path.join(root, 'data.js')
    with open(data_js_path, encoding='utf-8') as fh:
        data_js_text = fh.read()
    refs = referenced_image_stems(catalog, data_js_text)
    deleted = []
    for stem in sorted({s.lower() for s in retired_ids}):
        if stem in refs:
            continue
        for sub in ('products', 'details'):
            for ext in ('webp', 'jpg'):  # v31: WebP 기준 정리 + 구버전 JPG 잔여물도 함께 정리
                fp = os.path.join(root, 'assets', sub, f'{stem}.{ext}')
                if os.path.isfile(fp):
                    os.remove(fp)
                    deleted.append(os.path.relpath(fp, root))
    return deleted


def run_full_tests(root: str) -> bool:
    print('[tests] python3 tests/test_app.py 실행…', flush=True)
    proc = subprocess.run([sys.executable, os.path.join(root, 'tests', 'test_app.py')], cwd=root)
    return proc.returncode == 0


def git_commit_push(root: str, message: str) -> bool:
    def run(args):
        return subprocess.run(['git', '-C', root] + args, capture_output=True, text=True)
    if run(['config', 'user.name']).returncode != 0 or not run(['config', 'user.name']).stdout.strip():
        run(['config', 'user.email', 'github-actions[bot]@users.noreply.github.com'])
        run(['config', 'user.name', 'github-actions[bot]'])
    run(['add', '-A'])
    diff = run(['diff', '--cached', '--quiet'])
    if diff.returncode == 0:
        print('[git] 커밋할 변경 사항이 없습니다.')
        return False
    c = run(['commit', '-m', message])
    print(c.stdout.strip() or c.stderr.strip())
    if c.returncode != 0:
        return False
    p = run(['push'])
    print(p.stdout.strip() or p.stderr.strip())
    return p.returncode == 0


# ---------------------------------------------------------------------------
# 8) 메인 파이프라인
# ---------------------------------------------------------------------------
def detect_provider(forced: str | None = None) -> str | None:
    has_openai = bool(os.environ.get('OPENAI_API_KEY', '').strip())
    has_gemini = bool(os.environ.get('GEMINI_API_KEY', '').strip())
    if forced in (None, '', 'auto'):
        if has_openai:
            return 'openai'
        if has_gemini:
            return 'gemini'
        return None
    if forced == 'openai':
        return 'openai' if has_openai else None
    if forced == 'gemini':
        return 'gemini' if has_gemini else None
    raise RuleError(f'알 수 없는 provider: {forced}')


def run_pipeline(args) -> int:
    root = os.path.abspath(args.root)
    catalog_path = os.path.join(root, 'catalog.json')
    data_js_path = os.path.join(root, 'data.js')
    sw_path = os.path.join(root, 'sw.js')
    today = _dt.date.fromisoformat(args.date) if args.date else _dt.date.today()
    dry = bool(args.dry_run)

    provider = 'mock' if dry else detect_provider(args.provider)
    if not dry and provider is None:
        print('[skip] OPENAI_API_KEY 또는 GEMINI_API_KEY Secret이 등록되지 않아 주간 AI 카탈로그 자동 업데이트를 건너뜁니다. '
              'README / docs/AI_WEEKLY_AUTOMATION.md 의 Secrets 설정 안내를 참고하세요.', flush=True)
        return 0
    if not dry and provider == 'openai' and not os.environ.get('OPENAI_API_KEY', '').strip():
        print('[skip] OPENAI_API_KEY가 비어 있어 건너뜁니다.', flush=True)
        return 0
    if not dry and provider == 'gemini' and not os.environ.get('GEMINI_API_KEY', '').strip():
        print('[skip] GEMINI_API_KEY가 비어 있어 건너뜁니다.', flush=True)
        return 0

    with open(catalog_path, encoding='utf-8') as fh:
        catalog = json.load(fh)
    plan = compute_plan(catalog)
    print(f"[plan] provider={provider} dry_run={dry} date={today.isoformat()}", flush=True)
    print(f"[plan] 비전자 풀 {len(plan['nonElecPoolIds'])}종 → 판매종료 {plan['retireCount']}종·신규 {plan['generalNewCount']}종(단독 {plan['generalExclusiveCount']})", flush=True)
    print(f"[plan] 전자기기 풀 {len(plan['elecPoolIds'])}종 → 유지 {len(plan['elecPoolIds']) - plan['upgradeCount'] - plan['newElectronicsCount']}종·업그레이드 {plan['upgradeCount']}종·신규 {plan['newElectronicsCount']}종(번개 단독 {plan['newElectronicsExclusiveCount']})", flush=True)
    problems0 = validate_catalog(catalog)
    if problems0:
        raise RuleError('현재 catalog.json이 규칙을 어깁니다: ' + '; '.join(problems0[:5]))

    # ② LLM 변경분 JSON
    if dry:
        raw = mock_weekly_change(catalog, plan, today, seed=args.seed)
        print(f"[llm] mock 변경분 생성: retire={len(raw['retire'])} newProducts={len(raw['newProducts'])} upgrades={len(raw['upgrades'])} newElectronics={len(raw['newElectronics'])}", flush=True)
    else:
        prompt = build_prompt(catalog, plan, today)
        if provider == 'openai':
            model = os.environ.get('OPENAI_LLM_MODEL', 'gpt-4o-mini')
            llm_text = call_openai_llm(prompt, os.environ['OPENAI_API_KEY'], model)
        else:
            model = os.environ.get('GEMINI_LLM_MODEL', 'gemini-2.5-flash')
            llm_text = call_gemini_llm(prompt, os.environ['GEMINI_API_KEY'], model)
        raw = parse_llm_json(llm_text)
        provider = f'{provider}:{model}'

    # 검증·정규화
    new_catalog, applied = normalize_and_apply(catalog, raw, plan, today, provider)
    after_problems = validate_after(catalog, new_catalog, plan)
    if after_problems:
        raise RuleError('주간 변경분이 규칙을 어겼습니다: ' + '; '.join(after_problems[:8]))
    print('[validate] 변경분 규칙 검증 통과 (수량·비율·신규 브랜드·단독판매 비율)', flush=True)

    work = root
    if dry:
        work = os.path.join(args.workdir or tempfile.mkdtemp(prefix='ai-weekly-dryrun-'), today.isoformat())
        os.makedirs(work, exist_ok=True)
        products_dir = os.path.join(work, 'products')
        details_dir = os.path.join(work, 'details')
    else:
        products_dir = os.path.join(root, 'assets', 'products')
        details_dir = os.path.join(root, 'assets', 'details')

    # ③ 이미지 생성
    print(f"[image] {len(applied['new_general']) + len(applied['new_elec']) + len(applied['upgrades'])}장 생성 ({'mock' if dry else provider})", flush=True)
    img_results = generate_all_images('openai' if provider.startswith('openai') else ('gemini' if provider.startswith('gemini') else 'mock'),
                                      applied, catalog, products_dir, dry_run=dry, seed=f'{today.isoformat()}|{args.seed}')
    from PIL import Image
    for r in img_results:
        with Image.open(r['path']) as im:
            if im.size != (720, 720):
                raise RuleError(f"이미지 크기가 720×720이 아닙니다: {r['path']} {im.size}")
    print(f"[image] {len(img_results)}장 720×720 WebP 저장 완료 → {products_dir}", flush=True)

    # 카탈로그 파일 기록 (dry-run은 임시 폴더)
    out_catalog_path = os.path.join(work, 'catalog.json') if dry else catalog_path
    with open(out_catalog_path, 'w', encoding='utf-8') as fh:
        fh.write(dumps_catalog(new_catalog))

    # ④ 상세 설명 이미지
    detail_ids = [x['spec']['id'] for x in applied['new_general']] + [x['spec']['id'] for x in applied['new_elec']] + [u['id'] for u in applied['upgrades']]
    sample = args.details_sample if dry else 0
    ok = run_details_generator(out_catalog_path, products_dir, details_dir, detail_ids, sample=sample)
    if not ok:
        raise RuleError('generate_details.py 실행이 실패했습니다.')
    checked = detail_ids[:sample] if (sample and sample > 0) else detail_ids
    missing_details = []
    for pid in checked:
        fp = os.path.join(details_dir, f'{pid}.webp')
        if not os.path.isfile(fp):
            missing_details.append(pid)
            continue
        with Image.open(fp) as im:
            if im.width != 700:
                missing_details.append(f'{pid}:{im.size}')
    if missing_details:
        raise RuleError(f'상세 설명 이미지 누락/규격 오류: {missing_details[:5]}')
    print(f"[details] 상세 설명 이미지 {len(checked)}장 확인 완료 → {details_dir}", flush=True)

    if dry:
        summary = {
            'dryRun': True, 'workdir': work, 'weekLabel': new_catalog['meta'].get('weekLabel'),
            'updatedAt': new_catalog['meta'].get('updatedAt'), 'provider': provider,
            'retired': applied['retired'],
            'newProducts': [x['spec']['id'] for x in applied['new_general']],
            'upgrades': [u['id'] for u in applied['upgrades']],
            'newElectronics': [x['spec']['id'] for x in applied['new_elec']],
            'images': len(img_results), 'detailsChecked': len(checked),
            'plan': plan,
        }
        with open(os.path.join(work, 'dry-run-report.json'), 'w', encoding='utf-8') as fh:
            json.dump(summary, fh, ensure_ascii=False, indent=2)
        print('[dry-run] 완료 — 저장소 파일은 변경하지 않았습니다.', flush=True)
        print(json.dumps({k: summary[k] for k in ('weekLabel', 'retired', 'newProducts', 'upgrades', 'newElectronics', 'images', 'detailsChecked', 'workdir')}, ensure_ascii=False), flush=True)
        return 0

    # ⑤ data.js 폴백 동기화 · sw.js 캐시 범프 · 단종 이미지 정리
    sync_data_js_fallback(data_js_path, new_catalog)
    old_cache, new_cache = bump_sw_cache(sw_path, note=f"{today.isoformat()} 주간 AI 카탈로그 갱신 자동 범프")
    deleted = clean_unused_images(root, new_catalog, applied['retired'])
    print(f"[finalize] data.js 폴백 동기화 · sw.js {old_cache} → {new_cache} · 단종 이미지 {len(deleted)}장 정리 {deleted[:5]}", flush=True)
    with open(catalog_path, encoding='utf-8') as fh:
        final_catalog = json.load(fh)
    final_problems = validate_catalog(final_catalog)
    if final_problems:
        raise RuleError('최종 catalog.json 검증 실패: ' + '; '.join(final_problems[:5]))

    # ⑥ 전체 회귀 테스트 → 통과 시에만 커밋·푸시
    if args.skip_tests:
        print('[tests] --skip-tests 지정으로 회귀 검증을 건너뜁니다(커밋은 하지 않음).', flush=True)
        return 2
    if not run_full_tests(root):
        print('[tests] tests/test_app.py 실패 — 커밋/푸시하지 않았습니다. 변경 파일은 작업 트리에 남아 있습니다.', flush=True)
        return 1
    print('[tests] tests/test_app.py 통과', flush=True)
    if args.no_commit:
        print('[git] --no-commit 지정으로 커밋을 건너뜁니다.', flush=True)
        return 0
    msg = (f"주간 AI 카탈로그 자동 갱신 ({new_catalog['meta'].get('weekLabel')} · {today.isoformat()})\n\n"
           f"- 판매 종료 {len(applied['retired'])}종: {', '.join(applied['retired'])}\n"
           f"- 신규 신상품 {len(applied['new_general'])}종: {', '.join(x['spec']['id'] for x in applied['new_general'])}\n"
           f"- 차세대 업그레이드 {len(applied['upgrades'])}종: {', '.join(u['id'] for u in applied['upgrades'])}\n"
           f"- 신규 가전 {len(applied['new_elec'])}종: {', '.join(x['spec']['id'] for x in applied['new_elec'])}\n"
           f"- sw.js {old_cache} → {new_cache} · provider={provider}")
    pushed = git_commit_push(root, msg)
    if not pushed:
        print('[git] 커밋/푸시할 변경이 없거나 푸시에 실패했습니다.', flush=True)
        return 1
    print('[done] 주간 AI 카탈로그 갱신 완료', flush=True)
    return 0


def build_arg_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(description='상상 쇼핑 주간 AI 카탈로그 자동 업데이트')
    ap.add_argument('--dry-run', action='store_true', help='API 키 없이 목(mock)으로 전체 파이프라인 검증(저장소 미변경)')
    ap.add_argument('--provider', default='auto', choices=['auto', 'openai', 'gemini'], help='사용할 LLM/이미지 API (auto: OPENAI_API_KEY 우선, 없으면 GEMINI_API_KEY)')
    ap.add_argument('--root', default=ROOT, help='저장소 루트 (기본: 이 스크립트 상위 폴더)')
    ap.add_argument('--date', default='', help='기준 날짜 YYYY-MM-DD (기본: 오늘)')
    ap.add_argument('--seed', type=int, default=0, help='목(mock) 랜덤 시드')
    ap.add_argument('--workdir', default='', help='--dry-run 산출물을 둘 상위 폴더 (기본: 시스템 임시 폴더)')
    ap.add_argument('--details-sample', type=int, default=0, help='--dry-run에서 generate_details.py로 만들 상세 이미지 샘플 수 (0=전부)')
    ap.add_argument('--no-commit', action='store_true', help='변경은 저장하되 git commit/push는 하지 않음')
    ap.add_argument('--skip-tests', action='store_true', help='tests/test_app.py 검증을 건너뜀(디버깅용, 커밋 안 함)')
    return ap


def main(argv=None) -> int:
    args = build_arg_parser().parse_args(argv)
    try:
        return run_pipeline(args)
    except RuleError as e:
        print(f'[error] {e}', file=sys.stderr, flush=True)
        return 1
    except Exception as e:  # noqa: BLE001
        print(f'[error] 예상치 못한 실패: {type(e).__name__}: {e}', file=sys.stderr, flush=True)
        return 1


if __name__ == '__main__':
    sys.exit(main())
