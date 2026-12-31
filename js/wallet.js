/* ============================================================
   상상 쇼핑 — js/wallet.js
   상상페이 지갑 · 가상 출근(출석체크) · 커리어 21단계 레벨업(별도 키 careerState)
   (v31 Phase 1: app.js에서 역할별로 분리한 클래식 스크립트 · index.html 로드 순서 공유 · 'use strict')
   ============================================================ */
'use strict';

function careerEntry(level = state.career.level) {
  return CAREER_LADDER[Math.max(0, Math.min(CAREER_LADDER.length - 1, (Number(level) || 1) - 1))];
}

function careerJobName(entry) {
  const e = entry || careerEntry();
  return t(e.nameKey || ('career.job.' + e.id), null, e.name);
}

/* 출석 점수 추가 + 30점마다 자동 레벨업(초과분 이월, 최고 Lv.21 이후에는 점수만 계속 누적) */
function addCareerPoints(points) {
  const c = state.career;
  const prevLevel = c.level;
  const add = Math.max(0, Math.floor(Number(points) || 0));
  c.score += add;
  c.totalScore += add;
  while (c.score >= CAREER_POINTS_PER_LEVEL && c.level < CAREER_MAX_LEVEL) {
    c.score -= CAREER_POINTS_PER_LEVEL;
    c.level += 1;
  }
  if (c.level !== prevLevel) state.monthlyIncome = careerSalaryForLevel(c.level);
  return { prevLevel, level: c.level, leveled: c.level - prevLevel };
}

/* v30: 승진(레벨업) 시 새 직업의 월급을 상상페이에 즉시 1회 지급 */
function payPromotionSalary(res) {
  if (!res || res.leveled <= 0) return 0;
  const c = state.career;
  let paid = 0;
  for (let lv = res.prevLevel + 1; lv <= res.level; lv++) {
    const entry = careerEntry(lv);
    const amount = careerSalaryForLevel(lv);
    state.balance += amount;
    recordWalletHistory('promotion', t('career.promotionHistory', { name: careerJobName(entry) }, `승진 월급 · ${careerJobName(entry)}`), amount);
    paid += amount;
  }
  return paid;
}

/* v30: 결근 패널티 — 마지막 출근/정산일과 오늘 사이 빠진 날 하루당 -1점(0점 하한), 연속 출근 0으로 초기화 */
function applyCareerAbsence(nowDate = todayDateStr()) {
  const c = state.career;
  const today = nowDate;
  if (c.lastWorkDate === today) return null;
  const base = c.lastAccountedDate || c.lastWorkDate;
  if (!base) return null;
  const diff = dateStrDiffDays(base, today);
  const missed = Math.max(0, diff - 1);
  if (missed <= 0) return null;
  if (c.lastPenaltyDate === today) return null;
  const before = c.score;
  c.score = Math.max(0, c.score - missed);
  c.streak = 0;
  c.lastAccountedDate = dateStrAddDays(today, -1);
  c.lastPenaltyDate = today;
  c.lastPenalty = { date: today, missedDays: missed, deducted: before - c.score };
  state.careerNotice = { missedDays: missed, deducted: before - c.score };
  persistCareer();
  return state.careerNotice;
}

function doWorkClockIn() {
  const today = todayDateStr();
  const c = state.career;
  applyCareerAbsence(today);
  if (c.lastWorkDate === today) {
    toast(t('career.alreadyWorked', null, '오늘은 이미 출근했어요 · 내일 다시 출근할 수 있어요'), 'info');
    return;
  }
  const yest = dateStrAddDays(today, -1);
  c.streak = c.lastWorkDate === yest ? (c.streak + 1) : 1;
  const points = c.streak;
  const res = addCareerPoints(points);
  c.lastWorkDate = today;
  c.lastAccountedDate = today;
  c.totalWorkDays += 1;
  const paid = payPromotionSalary(res);
  persistCareer();
  persist();
  renderHeader();
  renderNav();
  refreshMainKeepScroll();
  burstConfetti(res.leveled > 0 ? 24 : 12);
  toast(t('career.workToast', { points, streak: c.streak }, `🪪 출근 완료! +${points}점 (${c.streak}연속 출근)`), 'success');
  if (res.leveled > 0) {
    const ne = careerEntry();
    toast(t('career.levelUpToast', { level: ne.level, name: careerJobName(ne), salary: won(ne.salary) }, `🎉 승진! Lv.${ne.level} ${careerJobName(ne)} · 월급 ${won(ne.salary)} 즉시 지급!`), 'success');
  }
}

function openRewardForWorkOvertime() {
  openReward({
    kind: 'work-overtime', title: t('career.overtimeTitle', null, '야근 · 하루 더 출근 (광고 +5점)'),
    sponsor: t('career.overtimeSponsor', null, '상상페이 · 가상 리워드 광고'),
    rewardLabel: t('career.overtimeReward', null, '출석 점수 +5점만 지급 (월급은 광고로 지급되지 않음)')
  });
}

/* v30: 광고 야근(하루 더 출근) — 출석 점수 +5점만 지급, 돈은 지급하지 않음 */
function applyWorkOvertimeReward() {
  const c = state.career;
  const res = addCareerPoints(5);
  c.overtimeDays = (c.overtimeDays || 0) + 1;
  const paid = payPromotionSalary(res);
  persistCareer();
  persist();
  renderHeader();
  renderNav();
  refreshMainKeepScroll();
  burstConfetti(res.leveled > 0 ? 24 : 12);
  toast(t('career.overtimeDoneToast', null, '🌙 야근 완료! 출석 점수 +5점 적립 (광고는 점수만 지급)'), 'success');
  if (res.leveled > 0) {
    const ne = careerEntry();
    toast(t('career.levelUpToast', { level: ne.level, name: careerJobName(ne), salary: won(ne.salary) }, `🎉 승진! Lv.${ne.level} ${careerJobName(ne)} · 월급 ${won(ne.salary)} 즉시 지급!`), 'success');
  }
}

/* ============================================================
   v39: MY SHOPPING — 계정정보 섹션(최상단)
   프로필 요약 + 상상페이 잔액·커리어 요약 카드 → 펼치면 기존 커리어·지갑 전체 화면(wallet-screen)
   ============================================================ */
function myAccountSectionHtml() {
  const c = state.career;
  const entry = careerEntry();
  const jobName = careerJobName(entry);
  const salary = careerSalaryForLevel(c.level);
  const ratio = salary > 0 ? Math.min(999, Math.round((state.spentThisMonth / salary) * 100)) : 0;
  const today = todayDateStr();
  const workedToday = c.lastWorkDate === today;
  const isMax = c.level >= CAREER_MAX_LEVEL;
  const pct = isMax ? 100 : Math.min(100, Math.round((c.score / CAREER_POINTS_PER_LEVEL) * 100));
  const open = !!state.myAccountOpen;
  return `<section class="my-section my-account-section" data-testid="my-section-account" data-my-section="account">
      <div class="my-section-head" data-testid="my-account-head">
        <h2>${t('my.account')}</h2><span>${t('my.accountSub')}</span>
      </div>
      <div class="my-profile-card" data-testid="my-profile-card">
        <div class="mpc-top">
          <span class="mpc-avatar" aria-hidden="true">${brandMarkSvg()}</span>
          <div class="mpc-id">
            <strong class="mpc-name" data-testid="my-profile-name">${t('my.profileName')}</strong>
            <span class="mpc-sub" data-testid="my-profile-job">Lv.${c.level} ${escHtml(jobName)} · ${workedToday ? t('career.todayDone') : t('career.todayPending')}</span>
          </div>
          <span class="mpc-level" data-testid="my-profile-level">Lv.${c.level}</span>
        </div>
        <div class="mpc-wallet" data-testid="my-wallet-summary">
          <div class="mpc-bal-row">
            <span class="mpc-bal-label">${t('my.balanceLabel')}</span>
            <strong class="mpc-balance" data-testid="my-balance">${won(state.balance)}</strong>
          </div>
          <div class="mpc-meta-row">
            <span>${t('my.salaryThisMonth', { amount: won(salary) })}</span>
            <span data-testid="my-spent-pct">${t('my.spentPct', { pct: ratio })}</span>
          </div>
          <div class="wc-bar"><i style="width:${Math.min(100, ratio)}%"></i></div>
          <div class="mpc-stats">
            <span data-testid="my-streak">${t('career.streak', { n: c.streak })}</span>
            <span data-testid="my-score">${t('career.scorePct', { score: c.score, max: CAREER_POINTS_PER_LEVEL, pct }, `${c.score} / ${CAREER_POINTS_PER_LEVEL}점 · ${pct}%`)}</span>
          </div>
        </div>
        <button type="button" class="my-account-toggle ${open ? 'open' : ''}" data-action="toggle-my-account" data-testid="my-account-toggle" aria-expanded="${open ? 'true' : 'false'}">
          <span class="mat-label">${open ? t('my.detailHide') : t('my.detailShow')}</span>
          <span class="mat-arrow" aria-hidden="true">${open ? '▴' : '▾'}</span>
        </button>
      </div>
      ${open ? `<div class="my-account-detail" data-testid="my-account-detail">${walletScreenHtml()}</div>` : ''}
    </section>`;
}

/* ============================================================
   WALLET / SALARY (마이쇼핑 계정정보 안 · 펼침 상세)
   ============================================================ */
function walletScreenHtml() {
  const c = state.career;
  const entry = careerEntry();
  const jobName = careerJobName(entry);
  const salary = careerSalaryForLevel(c.level);
  const ratio = salary > 0 ? Math.min(999, Math.round((state.spentThisMonth / salary) * 100)) : 0;
  const today = todayDateStr();
  const workedToday = c.lastWorkDate === today;
  const yest = dateStrAddDays(today, -1);
  const nextStreak = c.lastWorkDate === yest ? c.streak + 1 : 1;
  const isMax = c.level >= CAREER_MAX_LEVEL;
  const nextEntry = isMax ? null : careerEntry(c.level + 1);
  const raise = isMax ? 0 : careerRaiseForLevel(c.level);
  const nextSalary = isMax ? salary : careerSalaryForLevel(c.level + 1);
  const pct = isMax ? 100 : Math.min(100, Math.round((c.score / CAREER_POINTS_PER_LEVEL) * 100));
  const penalty = (c.lastPenalty && c.lastPenalty.date === today) ? c.lastPenalty : null;
  const paidThisMonth = c.lastMonthlyPayMonth === currentMonthKey();
  const basisHigh = (entry.extra || 0) > 0;
  const basisNote = basisHigh
    ? t('career.salaryBasisHigh', null, '상위 직급: 세후 근로 + 배당·투자·임대 수익 − 주거비 (평균)')
    : t('career.salaryBasis', null, '세후 · 월세 제외 평균 가처분 월급');
  const payslipNote = basisHigh
    ? t('career.payslipBasisHigh', null, '상위 직급 월급에는 세후 근로소득뿐 아니라 배당·금융/주식 투자·부동산 임대(월세) 수익까지 포함해 주거·유지비를 뺀 금액을 반영했어요.')
    : t('career.payslipBasis', null, '가상 커리어 월급은 실제 한국의 세후 근로소득에서 월세·주거비를 뺀 평균 가처분 소득을 바탕으로 한 가상 금액이에요.');
  const histIcon = (type) => type === 'salary' || type === 'promotion' ? '💸' : type === 'work' ? '🪪' : type === 'overtime' ? '🌙' : type === 'bonus' ? '🎬' : type === 'delivery-skip' ? '🚚' : '💳';

  return `
      <section class="wallet-screen" data-testid="wallet-screen">
        <section class="career-card" data-testid="career-card" data-level="${c.level}" data-score="${c.score}" data-streak="${c.streak}" data-worked-today="${workedToday}" data-paid-month="${paidThisMonth}">
          <div class="cc-top">
            <span class="cc-kicker" data-testid="career-kicker">🪪 ${t('career.kicker', null, '가상 출근')}</span>
            <span class="cc-level" data-testid="career-level">Lv.${c.level}</span>
          </div>
          <div class="cc-job-row">
            <span class="cc-emoji" aria-hidden="true">${entry.emoji}</span>
            <div class="cc-job-text">
              <strong class="cc-job" data-testid="career-name">${escHtml(jobName)}</strong>
              <small class="cc-salary" data-testid="career-salary">${t('career.salary', { amount: won(salary) }, `월급 ${won(salary)}`)}</small>
              <span class="cc-salary-basis" data-testid="career-salary-basis">${basisNote}</span>
            </div>
          </div>
          ${isMax
            ? `<div class="cc-next cc-max" data-testid="career-next">${t('career.maxLevel', null, '최고 레벨 달성 · 재벌')}</div>`
            : `<div class="cc-next" data-testid="career-next">${t('career.next', { raise: won(raise), name: escHtml(careerJobName(nextEntry)), salary: won(nextSalary) }, `다음 승진 +${won(raise)} → ${careerJobName(nextEntry)} · 월급 ${won(nextSalary)}`)}</div>`}
          <div class="cc-progress">
            <div class="cc-progress-head"><span>${t('career.scoreLabel', null, '출석 점수')}</span><strong data-testid="career-score">${isMax ? t('career.scoreMax', { score: c.score }, `${c.score}점 · 최고 레벨`) : t('career.scorePct', { score: c.score, max: CAREER_POINTS_PER_LEVEL, pct }, `${c.score} / ${CAREER_POINTS_PER_LEVEL}점 · ${pct}%`)}</strong></div>
            <div class="cc-bar" data-testid="career-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${CAREER_POINTS_PER_LEVEL}" aria-valuenow="${isMax ? CAREER_POINTS_PER_LEVEL : c.score}" data-pct="${pct}"><i data-testid="career-progress-fill" style="width:${pct}%"></i></div>
          </div>
          <div class="cc-meta">
            <span data-testid="career-streak">${t('career.streak', { n: c.streak }, `🔥 연속 출근 ${c.streak}일`)}</span>
            <span data-testid="career-today">${workedToday ? t('career.todayDone', null, '✅ 오늘 출근 완료') : t('career.todayPending', null, '⏳ 오늘 출근 전')}</span>
          </div>
          ${penalty ? `<div class="cc-penalty" data-testid="career-penalty">${t('career.absenceBadge', { days: penalty.missedDays, deducted: penalty.deducted }, `⚠️ 결근 ${penalty.missedDays}일 · 출석 점수 -${penalty.deducted}점`)}</div>` : ''}
          <div class="cc-actions">
            <button type="button" class="cc-work-btn" data-action="work-clock-in" data-testid="work-clock-in-btn" ${workedToday ? 'disabled' : ''}>${workedToday ? t('career.workDoneBtn', null, '✅ 오늘 출근 완료') : t('career.workBtn', { points: nextStreak }, `🪪 출근하기 · +${nextStreak}점`)}</button>
            <button type="button" class="cc-overtime-btn" data-action="work-overtime" data-testid="work-overtime-btn">${t('career.overtimeBtn', null, '🎬 야근 · 하루 더 출근 (광고 +5점)')}</button>
          </div>
          <p class="cc-adnote" data-testid="career-ad-note">${t('career.adNote', null, '광고는 출석 점수 +5점만 지급되며 월급·수당 등 돈은 지급되지 않아요.')}</p>
          <p class="cc-rules" data-testid="career-rules">${t('career.rules', null, '정식 출근은 하루 1회 · 연속 출근일수만큼 점수 적립 · 출석 30점마다 승진하고 승진한 직업의 월급을 즉시 1회 지급 · 월급은 한 달에 한 번만 · 결근 하루 -1점(0점 아래로 내려가지 않음)')}</p>
        </section>

        <div class="wallet-card" data-testid="wallet-card">
          <div class="wc-top"><span>상상페이 머니</span><span class="wc-month">${state.month}개월차</span></div>
          <div class="wc-balance" data-testid="wallet-balance">${won(state.balance)}</div>
          <div class="wc-row"><span>이번 달 월급 ${won(salary)}</span><span>${ratio}% 소진</span></div>
          <div class="wc-bar"><i style="width:${Math.min(100, ratio)}%"></i></div>
          <div class="wc-spent">이번 달 사용 ${won(state.spentThisMonth)} · 월급 기준 ${won(salary)}</div>
        </div>

        <div class="tab-title-row" style="margin-top:16px"><h2>${t('career.title', null, '내 커리어와 월급')}</h2><span>${t('career.sub', null, '출근으로만 승진해요')}</span></div>

        <div class="job-card" data-testid="job-card">
          <div class="job-head">
            <div class="job-emoji">${entry.emoji}</div>
            <div class="job-head-text">
              <div class="job-name" data-testid="job-name">${escHtml(jobName)}<span class="mini-badge" data-testid="job-level-badge">Lv.${c.level}</span></div>
              <div class="job-desc">${t('career.jobDesc', { salary: won(salary) }, `월급 ${won(salary)} · 출석 30점마다 승진`)}</div>
            </div>
          </div>
          <div class="job-net-row"><span>${t('career.salaryLabel', null, '월급')}</span><strong data-testid="net-salary">${won(salary)}</strong></div>
          <div class="job-basis-note" data-testid="career-basis-note">${basisNote}</div>
          <button class="salary-btn ${paidThisMonth ? 'is-paid' : ''}" data-action="receive-salary" data-testid="receive-salary-btn" ${paidThisMonth ? 'disabled' : ''}>${paidThisMonth ? t('career.monthlyDoneBtn', null, '✅ 이번 달 월급 지급 완료') : t('career.monthlyBtn', { amount: won(salary) }, `💸 이번 달 월급 받기 · +${won(salary)}`)}</button>
          <p class="mp-note" data-testid="career-monthly-note">${t('career.monthlyNote', null, '월급은 한 달에 한 번만 지급돼요 · 승진하면 새 직업 월급이 즉시 1회 지급돼요')}</p>
        </div>

        <div class="payslip" data-testid="payslip">
          <div class="payslip-title">급여명세서 <span>가상 커리어 월급</span></div>
          <div class="payslip-row"><span>기본급 (월급)</span><strong data-testid="gross-salary">${won(salary)}</strong></div>
          <div class="tax-free-note" data-testid="career-payslip-note">🌿 ${payslipNote}</div>
          <div class="payslip-total"><span>실수령액 (월급)</span><strong>${won(salary)}</strong></div>
        </div>

        <section class="career-ladder-card" data-testid="career-ladder" data-open="${state.careerOpen ? 'true' : 'false'}">
          <button type="button" class="cl-toggle" data-action="toggle-career-ladder" data-testid="career-ladder-toggle" aria-expanded="${state.careerOpen ? 'true' : 'false'}" aria-label="${t('career.ladderAria', null, '커리어 계급도 펼치기/접기')}">
            <span class="cl-toggle-title">🏆 ${t('career.ladderTitle', null, '커리어 계급도')}</span>
            <span class="cl-toggle-sub">${t('career.ladderSub', { total: CAREER_LADDER.length, level: c.level }, `전체 ${CAREER_LADDER.length}단계 · 현재 Lv.${c.level}`)}</span>
            <span class="cl-chevron" aria-hidden="true">${state.careerOpen ? '▾' : '▸'}</span>
          </button>
          <ol class="cl-list ${state.careerOpen ? 'open' : ''}" data-testid="career-ladder-list">
            ${CAREER_LADDER.map((e) => {
              const cls = e.level === c.level ? 'current' : (e.level < c.level ? 'passed' : '');
              return `<li class="cl-item ${cls}" data-testid="career-ladder-item" data-level="${e.level}" data-job="${e.id}">
                <span class="cl-lv">Lv.${e.level}</span>
                <span class="cl-emoji" aria-hidden="true">${e.emoji}</span>
                <span class="cl-name">${escHtml(careerJobName(e))}</span>
                <span class="cl-sal">${won(e.salary)}</span>
                ${e.level === c.level ? `<span class="cl-now">${t('career.currentBadge', null, '현재')}</span>` : ''}
              </li>`;
            }).join('')}
          </ol>
        </section>

        <section class="wallet-ledger" data-testid="wallet-ledger">
          <div class="tab-title-row" style="margin-top:16px"><h2>상상페이 입출금 내역</h2><span>${state.walletHistory.length}건</span></div>
          ${state.walletHistory.length
            ? state.walletHistory.slice(0, 12).map((h) => `<div class="ledger-item" data-testid="wallet-history-item" data-type="${h.type}"><span class="li-icon">${histIcon(h.type)}</span><span class="li-body"><strong>${escHtml(h.label)}</strong><small>${fmtDate(h.at)} · 잔액 ${won(h.balanceAfter)}</small></span><span class="li-amount ${h.amount >= 0 ? 'plus' : 'minus'}">${h.amount >= 0 ? '+' : '-'}${won(Math.abs(h.amount))}</span></div>`).join('')
            : '<div class="ledger-empty" data-testid="wallet-history-empty">아직 상상페이 입출금 내역이 없어요.</div>'}
        </section>
        <p class="wallet-tip">※ 가상 커리어 월급은 실제 한국의 세후 근로소득(상위 직급은 배당·투자·임대 수익 포함)에서 월세·주거비를 뺀 평균 가처분 소득을 바탕으로 한 가상 금액이며, 월급은 한 달에 한 번만 지급돼요. 출근과 광고 야근은 출석 점수만 올리고 돈은 지급되지 않아요. '이번 달 월급 받기'를 누르면 월차가 넘어가고 이번 달 사용액이 초기화돼요.</p>
        <div class="catalog-meta wallet-catalog-meta" data-testid="catalog-meta">
          <div class="catalog-meta-top">
            <span class="catalog-week"><i class="catalog-dot"></i>${CATALOG_META.weekLabel} 카탈로그</span>
            <span class="catalog-updated">${CATALOG_META.updatedAt} 업데이트</span>
          </div>
          <span class="catalog-note">${CATALOG_META.note}</span>
        </div>
        <p class="wallet-disclaimer" data-testid="disclaimer">본 앱의 모든 쇼핑몰·브랜드·결제는 가상 시뮬레이션입니다.</p>
        <button class="reset-link ${state.resetArmed ? 'armed' : ''}" data-action="reset-all" data-testid="reset-btn">${state.resetArmed ? '한 번 더 누르면 모든 가상 데이터가 초기화돼요' : '가상 데이터 초기화'}</button>
      </section>`;
}

/* v30: 월급은 한 달에 한 번만 지급 (lastMonthlyPayMonth YYYY-MM) */
function receiveSalary() {
  const c = state.career;
  const mk = currentMonthKey();
  if (c.lastMonthlyPayMonth === mk) {
    toast(t('career.monthlyDoneToast', null, '이번 달 월급은 이미 지급됐어요 · 다음 달에 다시 받을 수 있어요'), 'info');
    return;
  }
  const amount = careerSalaryForLevel(c.level);
  const prev = state.month;
  c.lastMonthlyPayMonth = mk;
  state.month += 1;
  state.balance += amount;
  state.monthlyIncome = amount;
  state.spentThisMonth = 0;
  recordWalletHistory('salary', t('career.monthlyHistory', { month: state.month }, `💸 ${state.month}개월차 월급 입금`), amount);
  persistCareer();
  persist();
  renderHeader();
  renderNav();
  refreshMainKeepScroll();
  burstConfetti(18);
  toast(t('career.monthlyPaidToast', { amount: won(amount) }, `💸 이번 달 월급 ${won(amount)} 입금! (${prev}개월차 → ${state.month}개월차)`), 'success');
}

function handleReset() {
  if (!state.resetArmed) {
    state.resetArmed = true;
    if (state.tab === 'my') refreshMainKeepScroll();
    setTimeout(() => {
      if (state.resetArmed) {
        state.resetArmed = false;
        if (state.tab === 'my') refreshMainKeepScroll();
      }
    }, 4000);
    return;
  }
  try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* noop */ }
  /* v30: 커리어 상태도 함께 초기화 */
  try { localStorage.removeItem(CAREER_STORAGE_KEY); } catch (err) { /* noop */ }
  location.reload();
}
