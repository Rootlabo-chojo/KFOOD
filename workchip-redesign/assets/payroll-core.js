/* 급여 — 예시 데이터 · 계산 · 확정 상태 (대시보드와 직원 앱이 같은 데이터를 씀, 같은 탭 안에서 sessionStorage로 공유) */
(function () {
  const KEY = 'wc-pay-v1';
  const PEOPLE = [
    { id: 1, n: '송하린', g: '성수점', t: '파트타임', wage: 13000, s: '17:00', e: '23:00' },
    { id: 2, n: '오세린', g: '성수점', t: '파트타임', wage: 11000, s: '11:00', e: '17:00' },
    { id: 3, n: '문하준', g: '성수점', t: '파트타임', wage: null, s: '11:00', e: '17:00' },
    { id: 4, n: '서다은', g: '고잔점', t: '파트타임', wage: 10320, s: '15:00', e: '21:00' },
    { id: 5, n: '배수아', g: '고잔점', t: '파트타임', wage: 12000, s: '15:00', e: '21:00' },
    { id: 6, n: '강하린', g: '구월점', t: '파트타임', wage: 11500, s: '18:00', e: '23:00' },
  ];
  const TODAY = new Date(2026, 9, 27); // 시안 전체 예시 기준일 (대시보드 · 앱과 같음)
  const pad = (n) => String(n).padStart(2, '0');
  const ym = (y, m) => `${y}-${pad(m + 1)}`;
  const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
  const fmt = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
  const DEF = {
    set: { basis: 'actual', inPlan: true, unit: 30, round: 'floor', cut: 'day', weekly: false, ot: 'none', weekStart: 0, autoOn: true, autoDay: 5, autoHold: true, autoNotify: true },
    wage: {}, ovr: {}, conf: { '2026-08': { at: '2026.09.05 00:01', by: '자동' } },
  };
  let st = (() => { try { return { ...DEF, ...JSON.parse(sessionStorage.getItem(KEY)) }; } catch (e) { return JSON.parse(JSON.stringify(DEF)); } })();
  st.set = { ...DEF.set, ...st.set };
  const save = () => sessionStorage.setItem(KEY, JSON.stringify(st));

  /* 그 달의 근무 기록 (예시) */
  function days(p, y, m) {
    const last = new Date(y, m + 1, 0).getDate(), out = [];
    for (let d = 1; d <= last; d++) {
      const dt = new Date(y, m, d); if (dt > TODAY) break;
      if ((p.id * 3 + d) % 7 > 3) continue; // 주 4일 정도
      const seed = (p.id * 11 + d * 7 + m) % 13, ps = toMin(p.s), pe = toMin(p.e);
      const isToday = +dt === +TODAY;
      const inM = ps + [-4, -2, 0, 1, 3, -6, 2, 8, -1, 0, 12, -3, 5][seed];
      const outM = isToday ? null : seed === 4 ? null : pe + [9, 3, -2, 14, 0, 6, 21, -5, 2, 11, 0, 4, 1][seed];
      out.push({ key: `${p.id}:${ym(y, m)}:${d}`, d: dt, ps, pe, in: inM, out: outM, live: isToday });
    }
    return out;
  }
  const roundU = (min) => { const u = st.set.unit, f = { floor: Math.floor, round: Math.round, ceil: Math.ceil }[st.set.round]; return f(min / u) * u; };
  function dayCalc(r) {
    const o = st.ovr[r.key];
    if (o?.k === 'skip') return { rec: 0, raw: 0, note: '이 날 제외', o };
    if (o?.k === 'manual') return { rec: o.min, raw: o.min, note: `직접 입력 ${hm(o.min)}`, o };
    if (r.live) return { rec: 0, raw: 0, note: '근무 중', check: false };
    if (r.out == null && !o) return { rec: 0, raw: 0, note: '퇴근 기록 없음', check: true };
    const plan = r.pe - r.ps;
    if (o?.k === 'plan' || st.set.basis === 'plan') return { rec: plan, raw: plan, note: o?.k === 'plan' ? '계획대로 인정' : '계획 시간', o };
    const a = st.set.inPlan ? Math.max(r.in, r.ps) : r.in, b = st.set.inPlan ? Math.min(r.out, r.pe) : r.out;
    const raw = Math.max(0, b - a), actual = r.out - r.in, cut = actual - raw;
    if (o?.k === 'actual') return { rec: actual, raw: actual, note: '실제 시간 인정', o };
    return { rec: st.set.cut === 'day' ? roundU(raw) : raw, raw, note: cut > 0 ? `계획 밖 ${cut}분 제외` : '', o };
  }
  const hm = (m) => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h}시간 ${r}분` : h ? `${h}시간` : `${r}분`; };
  const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
  function person(p, y, m) {
    const D = days(p, y, m).map((r) => ({ ...r, ...dayCalc(r) }));
    let rec = D.reduce((a, r) => a + r.rec, 0);
    if (st.set.cut === 'month') rec = roundU(rec);
    const actual = D.reduce((a, r) => a + (r.out != null ? r.out - r.in : 0), 0), plan = D.reduce((a, r) => a + (r.pe - r.ps), 0);
    const wage = st.wage[p.id] !== undefined ? st.wage[p.id] : p.wage, check = D.filter((r) => r.check).length;
    const pay = wage ? Math.floor((wage * rec) / 60) : 0;
    const status = conf(y, m) ? 'conf' : !wage ? 'nowage' : check ? 'check' : 'ok';
    return { ...p, wage, D, rec, actual, plan, drop: Math.max(0, actual - rec), pay, check, status, workDays: D.filter((r) => r.out != null || r.live).length };
  }
  const conf = (y, m) => st.conf[ym(y, m)];
  const nextAuto = (y, m) => { // m 달 급여가 자동 확정되는 때 = 다음 달 N일 00:01
    const ny = m === 11 ? y + 1 : y, nm = (m + 1) % 12, last = new Date(ny, nm + 1, 0).getDate();
    const d = st.set.autoDay === 'last' ? last : Math.min(st.set.autoDay, last);
    return new Date(ny, nm, d, 0, 1);
  };
  const kd = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
  const ended = (y, m) => new Date(y, m + 1, 1) <= new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + 1);
  const STAT = { ok: ['계산됨', 'badge-blue'], check: ['확인 필요', 'badge-orange'], nowage: ['시급 없음', 'badge-red'], conf: ['확정', 'badge-green'] };

  /* 아이콘 (컬러 아이콘 세트와 같은 결의 급여 아이콘) */
  const svg = (deep, base, soft, gold) => `<svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="3.2" fill="${soft}"/><rect x="2" y="8.2" width="20" height="2.6" fill="${base}"/><rect x="4.6" y="14" width="6" height="1.8" rx=".9" fill="${base}"/><circle cx="18" cy="17.4" r="4.4" fill="${gold}"/><path d="M16.2 16l.9 3 .9-2.2.9 2.2.9-3" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  window.PAY = {
    held: (y, m) => { const s = st.set; if (st.conf[ym(y, m)] || !s.autoOn || !s.autoHold || nextAuto(y, m) > TODAY) return 0; return PEOPLE.filter((p) => person(p, y, m).check).length; }, // 회사 전체 기준 확인 필요 인원
    PEOPLE, TODAY, st: () => st, save, person, days, dayCalc, conf, nextAuto, kd, hm, won, ym, fmt, ended, STAT,
    list: (y, m, groups) => PEOPLE.filter((p) => !groups || groups.includes(p.g)).map((p) => person(p, y, m)),
    confirm(y, m, by, who) { st.conf[ym(y, m)] = { at: `${TODAY.getFullYear()}.${pad(TODAY.getMonth() + 1)}.${pad(TODAY.getDate())} ${by === '자동' ? '00:01' : '14:20'}`, by, who }; save(); },
    unconfirm(y, m) { delete st.conf[ym(y, m)]; save(); },
    setOvr(key, v) { if (v) st.ovr[key] = v; else delete st.ovr[key]; save(); },
    setWage(id, w) { st.wage[id] = w; save(); },
    setSet(s) { st.set = { ...st.set, ...s }; save(); },
    reset() { st = JSON.parse(JSON.stringify(DEF)); save(); },
  };
})();
