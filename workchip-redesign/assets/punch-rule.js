/* 출퇴근 시간 표시 규칙 — 사업자 대시보드(설정 · 판정)와 직원 앱(표시)이 함께 씀. 2026-12-03
   view: 'plan' 스케줄 기준으로 보여주기(기본) | 'all' 찍은 시각 그대로 보여주기
   관리자 화면은 설정과 관계없이 항상 실제로 찍은 시각을 보여줘요. */
(function () {
  const KEY = 'wc-punch-rule';
  const DEF = { view: 'plan', late: 5, early: 0 };
  const get = () => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { return { ...DEF }; } };
  const set = (p) => { const v = { ...get(), ...p }; localStorage.setItem(KEY, JSON.stringify(v)); return v; };
  const m = (t) => { const [h, mi] = t.split(':').map(Number); return h * 60 + mi; };
  const hm = (x) => { x = ((x % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const dur = (x) => (x <= 0 ? '0분' : `${Math.floor(x / 60) ? Math.floor(x / 60) + '시간' : ''}${x % 60 ? (Math.floor(x / 60) ? ' ' : '') + (x % 60) + '분' : ''}`);

  /* plan: { s:'10:00', e:'19:00', brk:60 } | null(스케줄 없음) · inT/outT: 'HH:MM' | null */
  function judge(plan, inT, outT, c = get()) {
    const r = { hasPlan: !!plan, inSt: null, outSt: null, lateMin: 0, earlyMin: 0, overMin: 0, beforeMin: 0 };
    if (!plan) { r.inSt = inT ? 'noplan' : null; r.outSt = outT ? 'noplan' : null; return r; }
    const s = m(plan.s); let e = m(plan.e); if (e <= s) e += 1440;
    if (inT) { const i = m(inT), d = i - s; if (d > c.late) { r.inSt = 'late'; r.lateMin = d; } else { r.inSt = 'ok'; r.beforeMin = Math.max(0, -d); } }
    if (outT) { let o = m(outT); if (o < s - 360) o += 1440; const d = e - o; if (d > c.early) { r.outSt = 'early'; r.earlyMin = d; } else { r.outSt = 'ok'; r.overMin = Math.max(0, -d); } }
    return r;
  }

  /* 근로자에게 보이는 값 */
  function staff(plan, inT, outT, c = get()) {
    const j = judge(plan, inT, outT, c), all = c.view === 'all';
    const x = { j, in: null, out: null, inTag: '', outTag: '', dur: '', timeless: false };
    if (!plan) {
      if (all) { x.in = inT; x.out = outT; } else x.timeless = true;
      x.inTag = inT ? '출근 완료' : ''; x.outTag = outT ? '퇴근 완료' : '';
      if (all && inT && outT) x.dur = dur(m(outT) - m(inT) + (m(outT) < m(inT) ? 1440 : 0));
      return x;
    }
    if (inT) { x.in = j.inSt === 'late' || all ? inT : plan.s; x.inTag = j.inSt === 'late' ? `지각 ${dur(j.lateMin)}` : '정상 출근'; }
    if (outT) { x.out = j.outSt === 'early' || all ? outT : plan.e; x.outTag = j.outSt === 'early' ? `조퇴 ${dur(j.earlyMin)}` : '정상 퇴근'; }
    if (x.in && x.out) { let a = m(x.in), b = m(x.out); if (b <= a) b += 1440; x.dur = dur(b - a - (plan.brk ?? 60)); }
    return x;
  }

  /* 관리자에게 보이는 판정 메모 (항상 실제 시각 기준) */
  function note(plan, inT, outT, c = get()) {
    const j = judge(plan, inT, outT, c);
    const i = !inT ? '' : j.inSt === 'noplan' ? '예정 없는 출근' : j.inSt === 'late' ? `지각 ${dur(j.lateMin)}` : j.beforeMin ? `정시 ${dur(j.beforeMin)} 전` : '정상';
    const o = !outT ? '' : j.outSt === 'noplan' ? '예정 없는 퇴근' : j.outSt === 'early' ? `조퇴 ${dur(j.earlyMin)}` : j.overMin ? `정시 ${dur(j.overMin)} 후` : '정상';
    return { j, i, o };
  }

  window.PR = { KEY, get, set, judge, staff, note, dur, m, hm };
})();
