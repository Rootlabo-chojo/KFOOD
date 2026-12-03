/* 사업자 대시보드 — 근태 › 급여 (월별 정산 · 계산 설정 + 자동 확정). 데이터는 payroll-core.js */
(function () {
  const { $, $$, S, PAGES, ph, tabs, tabOf, render, acts } = A;
  const R = A.ROUTES, li = R.findIndex((r) => r[0] === 'leave');
  R.splice(li + 1, 0, ['payroll', '급여', 'nav-payroll', '근태']);
  const P = window.PAY, hm = P.hm, won = P.won;
  const ui2 = (S.ui.pay = S.ui.pay || { y: 2026, m: 8, f: 'all', q: '', grp: '' });
  const GROUPS = [...new Set(P.PEOPLE.map((p) => p.g))];
  const monthLabel = (y, m) => `${y}년 ${m + 1}월`;

  /* ───────── 월별 정산 ───────── */
  function monthly() {
    const { y, m } = ui2, c = P.conf(y, m), all = P.list(y, m).filter((p) => !ui2.grp || p.g === ui2.grp).filter((p) => !ui2.q || p.n.includes(ui2.q));
    const cnt = (k) => all.filter((p) => (k === 'all' ? 1 : p.status === k)).length;
    const L = all.filter((p) => ui2.f === 'all' || p.status === ui2.f);
    const sum = (k) => all.reduce((a, p) => a + p[k], 0);
    const nx = P.nextAuto(y, m), can = P.ended(y, m), st = P.st().set;
    const banner = c ? `<div class="pay-banner ok">${ic('color/ap-approved')}<div><b>${m + 1}월 급여를 확정했어요</b><small>${c.at} · ${c.by === '자동' ? '자동 확정 (한국 시간)' : `${c.who || '김하늘'}님이 확정`} · 확정한 달은 기록을 고칠 수 없어요</small></div><button class="btn btn-grey btn-sm" data-act="payUnconf">확정 취소</button></div>`
      : P.held(y, m) ? `<div class="pay-banner warn">${ic('color/alert')}<div><b>${P.kd(nx)} 00:01 자동 확정을 미뤘어요</b><small>확인 필요 ${cnt('check')}건이 남아 있어요 · 확인 필요를 고치면 다음 날 00:01에 다시 확정해요 · 지금 직접 확정해도 돼요</small></div><button class="link" data-pf="check">확인 필요 보기</button></div>`
      : st.autoOn ? `<div class="pay-banner">${ic('mono/timer')}<div><b>${P.kd(nx)} 00:01에 자동으로 확정돼요</b><small>한국 시간(Asia/Seoul) 기준 · 매월 ${st.autoDay === 'last' ? '말일' : `${st.autoDay}일`} · 바꾸려면 계산 설정${cnt('check') && st.autoHold ? ` · <em>확인 필요 ${cnt('check')}건이 남아 있으면 미뤄요</em>` : ''}</small></div><button class="link" data-goto="payroll" data-tab="1" onclick="A.S.tab.payroll=1;A.render()">설정</button></div>`
      : `<div class="pay-banner off">${ic('mono/info')}<div><b>자동 확정이 꺼져 있어요</b><small>달이 끝나면 직접 확정해 주세요</small></div><button class="link" onclick="A.S.tab.payroll=1;A.render()">켜기</button></div>`;
    return `<div class="toolbar">
        <div class="datenav"><button class="icon-btn" data-act="payMon" data-d="-1" aria-label="이전 달">${ic('glyph/chevron-left')}</button><b class="tnum">${monthLabel(y, m)}</b><button class="icon-btn" data-act="payMon" data-d="1" aria-label="다음 달" ${y === 2026 && m >= 9 ? 'disabled' : ''}>${ic('glyph/chevron-right')}</button></div>
        <div class="spacer"></div>
        <div class="pay-grp">${ui.select('payGrp', [['', '전체 그룹'], ...GROUPS.map((g) => [g, g])], ui2.grp)}</div>
        <label class="tsearch">${ic('glyph/search')}<input id="payQ" placeholder="이름 찾기" value="${ui2.q}"></label>
        <button class="btn btn-primary" data-act="payConf" ${c || !can ? 'disabled' : ''} title="${!can ? '달이 끝나야 확정할 수 있어요' : ''}">${ic('glyph/check')}${c ? '확정됨' : '이 달 확정'}</button></div>
      ${banner}
      <div class="toolbar"><div class="chips-scroll">${[['all', '전체'], ['ok', '계산됨'], ['check', '확인 필요'], ['nowage', '시급 없음']].map(([k, l]) => `<button class="chip" data-pf="${k}" aria-pressed="${ui2.f === k}">${l} <span class="num tnum">${c && k !== 'all' && k !== 'ok' ? 0 : cnt(c && k === 'ok' ? 'conf' : k)}</span></button>`).join('')}</div></div>
      <div class="kpis pay-kpis"><div class="kpi"><span>대상 아르바이트</span><b class="tnum">${all.length}<small>명</small></b></div><div class="kpi"><span>인정 시간</span><b class="tnum">${hm(sum('rec'))}</b></div><div class="kpi"><span>버린 시간</span><b class="tnum">${hm(sum('drop'))}</b></div><div class="kpi"><span>${c ? '확정 지급액' : '예상 지급액'}</span><b class="tnum blue">${won(sum('pay'))}</b></div></div>
      <div class="table-card"><div class="t-scroll"><table class="t clickable"><thead><tr><th>구성원</th><th class="r">근무일</th><th class="r">계획</th><th class="r">실제</th><th class="r">인정 시간</th><th class="r">시급</th><th class="r">지급액</th><th>상태</th></tr></thead><tbody>
        ${L.map((p) => `<tr data-act="payPerson" data-id="${p.id}"><td>${A.person({ n: p.n }, `${p.g} · ${p.t}`)}</td><td class="r tnum">${p.workDays}일</td><td class="r tnum">${hm(p.plan)}</td><td class="r tnum">${hm(p.actual)}</td><td class="r tnum"><b class="strong">${hm(p.rec)}</b></td><td class="r tnum">${p.wage ? won(p.wage) : '<span class="err">없음</span>'}</td><td class="r tnum"><b class="strong">${p.wage ? won(p.pay) : '—'}</b></td><td><span class="badge ${P.STAT[p.status][1]}">${P.STAT[p.status][0]}</span></td></tr>`).join('') || '<tr><td colspan="8" class="empty-td">해당하는 구성원이 없어요</td></tr>'}
      </tbody></table></div></div>
      <p class="muted-t" style="margin-top:12px">${st.weekly || st.ot !== 'none' ? '' : '주휴수당 · 가산수당 · '}공제는 들어 있지 않아요</p>`;
  }

  /* 사람 한 명 — 날짜별 기록과 수정 */
  function personSheet(id) {
    const { y, m } = ui2; let f = 'all';
    const sh = openSheet({ title: '', size: 'lg', body: '' });
    const draw = () => {
      const p = P.person(P.PEOPLE.find((x) => x.id === id), y, m), c = P.conf(y, m);
      sh.el.querySelector('.layer-h h2').textContent = `${p.n} · ${monthLabel(y, m)}`;
      const D = p.D.filter((r) => f === 'all' || r.check);
      sh.setBody(`<div class="pp-h">${A.person({ n: p.n }, `${p.g} · ${p.t}`)}<label class="pp-wage"><span>시급</span><input class="tnum" id="ppW" inputmode="numeric" value="${p.wage ? p.wage.toLocaleString('ko-KR') : ''}" placeholder="입력" ${c ? 'disabled' : ''}><em>원</em></label><button class="btn btn-primary btn-sm" id="ppWs" disabled>저장</button></div>
        <div class="pp-stats"><div><span>실제</span><b class="tnum">${hm(p.actual)}</b></div><div><span>인정 시간</span><b class="tnum">${hm(p.rec)}</b></div><div><span>지급액</span><b class="tnum blue">${p.wage ? won(p.pay) : '시급 없음'}</b></div></div>
        <div class="chips-scroll"><button class="chip" data-ppf="all" aria-pressed="${f === 'all'}">전체 <span class="num">${p.D.length}</span></button><button class="chip" data-ppf="check" aria-pressed="${f === 'check'}">확인 필요 <span class="num">${p.check}</span></button></div>
        <div class="pp-days">${D.map((r) => `<div class="pp-day ${r.check ? 'warn' : ''}"><b class="tnum">${P.kd(r.d)}</b><span><small class="tnum">계획 ${P.fmt(r.ps)} ~ ${P.fmt(r.pe)}</small><em class="tnum">${P.fmt(r.in)} ~ ${r.live ? '근무 중' : r.out == null ? '<i class="err">퇴근 기록 없음</i>' : P.fmt(r.out)}</em>${r.note ? `<small class="${r.o ? 'ovr' : ''}">${r.o ? '✎ ' : ''}${r.note}</small>` : ''}</span><span class="r"><b class="tnum">${hm(r.rec)}</b><small class="tnum">${p.wage ? won(Math.floor((p.wage * r.rec) / 60)) : '—'}</small>${c || r.live ? '' : `<button class="link" data-ppe="${r.key}">수정</button>`}</span></div>`).join('') || '<div class="none-line">해당하는 날이 없어요</div>'}</div>`);
      const w = sh.$('#ppW'), ws = sh.$('#ppWs');
      w.oninput = () => { const v = w.value.replace(/\D/g, ''); w.value = v ? (+v).toLocaleString('ko-KR') : ''; ws.disabled = !v || +v === p.wage; };
      ws.onclick = () => { P.setWage(id, +w.value.replace(/\D/g, '')); toast('시급을 저장했어요'); draw(); render(); };
      $$('[data-ppf]', sh.el).forEach((b) => (b.onclick = () => { f = b.dataset.ppf; draw(); }));
      $$('[data-ppe]', sh.el).forEach((b) => (b.onclick = () => editDay(p, p.D.find((r) => r.key === b.dataset.ppe), b, () => { draw(); render(); })));
    };
    draw();
  }
  function editDay(p, r, anchor, done) {
    const actual = r.out != null ? r.out - r.in : null, plan = r.pe - r.ps;
    popover(anchor, `<div class="p-sec">급여에 넣을 시간을 정해요</div>
      <button class="p-item" data-k="plan" aria-checked="${r.o?.k === 'plan'}">계획대로 ${hm(plan)}</button>
      ${actual != null ? `<button class="p-item" data-k="actual" aria-checked="${r.o?.k === 'actual'}">${hm(actual)} 인정<span class="end">실제</span></button>` : ''}
      <button class="p-item" data-k="manual" aria-checked="${r.o?.k === 'manual'}">직접 입력</button>
      <button class="p-item danger" data-k="skip" aria-checked="${r.o?.k === 'skip'}">이 날 제외</button>
      ${r.o ? '<hr><button class="p-item" data-k="reset">계산 규칙대로 되돌리기</button>' : ''}`, (el) => {
      $$('[data-k]', el).forEach((x) => (x.onclick = () => {
        const k = x.dataset.k; closePopover();
        if (k === 'manual') {
          const mm = openModal({ title: `${P.kd(r.d)} 인정 시간`, size: 'sm', body: `<div class="row2">${ui.field('시간', ui.stepper('mh', Math.floor((r.rec || plan) / 60), '시간').replace('class="stepper"', 'class="stepper" data-max="24"'))}${ui.field('분', ui.seg([[0, '0분'], [30, '30분']], (r.rec || plan) % 60 >= 30 ? 1 : 0, 'block'))}</div>`, footer: '<button class="btn btn-grey btn-lg" data-close>취소</button><button class="btn btn-primary btn-lg" id="ok">저장</button>' });
          mm.$('#ok').onclick = () => { P.setOvr(r.key, { k: 'manual', min: +mm.$('#mh').textContent * 60 + +segVal(mm.$('.segment')) }); mm.close(); toast('인정 시간을 고쳤어요'); done(); };
          return;
        }
        P.setOvr(r.key, k === 'reset' ? null : { k }); toast(k === 'reset' ? '계산 규칙대로 되돌렸어요' : '고쳤어요'); done();
      }));
    }, { width: 230, align: 'right' });
  }

  /* ───────── 계산 설정 (자동 확정 추가) ───────── */
  function settings() {
    const s = P.st().set, nx = P.nextAuto(ui2.y, ui2.m);
    const row = (t, d, ctl) => `<div class="set-row"><div><b>${t}</b><small>${d}</small></div>${ctl}</div>`;
    const sg = (id, items, v) => ui.seg(items, Math.max(0, items.findIndex((x) => String(x[0]) === String(v)))).replace('class="segment ', `id="${id}" class="segment `);
    const days = [...Array.from({ length: 28 }, (_, i) => [i + 1, `${i + 1}일`]), ['last', '말일']];
    return `<div class="pay-set">
      <section class="card form-card form-sec"><div class="card-h"><h2>계산 기준</h2></div>
        <div class="pick cards pay-basis" id="psB"><button type="button" data-v="actual" aria-pressed="${s.basis === 'actual'}"><span><b>실제 근무시간</b><small>출퇴근 기록으로 계산해요</small></span></button><button type="button" data-v="plan" aria-pressed="${s.basis === 'plan'}"><span><b>스케줄 계획 시간</b><small>퇴근까지 찍은 날을 계획 시간으로 계산해요</small></span></button></div>
        ${row('계획 시간 안에서만 인정', '일찍 출근하거나 늦게 퇴근한 시간은 빼요', ui.switch(s.inPlan, 'psIn'))}</section>
      <section class="card form-card form-sec"><div class="card-h"><h2>계산 단위</h2></div>
        ${row('단위', '이 단위로 시간을 끊어요', sg('psU', [[1, '1분'], [10, '10분'], [15, '15분'], [30, '30분'], [60, '1시간']], s.unit))}
        ${row('남는 시간', '단위에 못 미치는 시간', sg('psR', [['floor', '버림'], ['round', '반올림'], ['ceil', '올림']], s.round))}
        ${row('끊는 시점', '하루씩 끊거나, 한 달을 더한 뒤 한 번만 끊어요', sg('psC', [['day', '하루마다'], ['month', '한 달 합계']], s.cut))}
        <div class="box" id="psPv"></div></section>
      <section class="card form-card form-sec"><div class="card-h"><h2>추가 수당</h2></div>
        ${row('주휴수당', '주 15시간 이상이고 결근이 없는 주에 하루 치를 더해요', ui.switch(s.weekly, 'psW'))}
        ${row('연장수당', '넘은 시간에 시급의 50%를 더해요', sg('psO', [['none', '넣지 않음'], ['w40', '주 40시간 초과'], ['d8', '하루 8시간 · 주 40시간 초과']], s.ot))}
        ${row('주 시작 요일', '주휴·연장을 이 요일부터 7일로 세요', sg('psS', '월화수목금토일'.split('').map((d, i) => [i, d]), s.weekStart))}</section>
      <section class="card form-card form-sec pay-auto"><div class="card-h"><h2>월별 정산 확정 <em class="new">새로 추가</em></h2></div>
        ${row('자동 확정', '정해 둔 날에 지난달 급여를 자동으로 확정해요. 직접 확정도 언제든 할 수 있어요', ui.switch(s.autoOn, 'psA'))}
        <div class="pa-body" ${s.autoOn ? '' : 'hidden'}>
          <div class="pa-when"><span>매월</span>${ui.select('psD', days, s.autoDay)}<span><b class="tnum">00:01</b>에 지난달 급여를 확정</span></div>
          <p class="pa-tz">${ic('mono/globe')}한국 시간 (Asia/Seoul, UTC+9) 기준 · 회사 정보의 시간대를 따라요</p>
          <div class="pa-next">${ic('mono/timer')}<span><small>다음 자동 확정</small><b id="psNext">${P.kd(nx)} 00:01 · ${ui2.m + 1}월분</b></span></div>
          ${row('확인 필요가 남아 있으면 미루기', '퇴근 기록 없음 같은 확인 필요 건이 있으면 확정하지 않고 관리자 · 매니저에게 알려요', ui.switch(s.autoHold, 'psH'))}
          ${row('확정되면 알림', '소유자 · 관리자 · 그룹 매니저에게 앱 알림을 보내요', ui.switch(s.autoNotify, 'psN'))}</div></section>
      <p class="muted-t">저장하면 확정하지 않은 모든 달의 급여가 새 설정으로 계산돼요</p>
      <div class="form-actions"><button class="btn btn-primary btn-lg" id="psSave">저장</button></div></div>`;
  }

  PAGES.payroll = () => ph('급여 <em class="beta">Beta</em>', tabOf('payroll') ? '어떤 시간을 몇 분 단위로 계산하고, 언제 확정할지 정해요' : '아르바이트 근무시간으로 한 달 급여를 계산해요') + tabs(['월별 정산', '계산 설정']) + (tabOf('payroll') ? settings() : monthly());

  A.after.payroll = (p) => {
    if (tabOf('payroll') === 0) {
      $$('[data-pf]', p).forEach((b) => (b.onclick = () => { ui2.f = b.dataset.pf; render(); }));
      $('#payGrp', p).onchange = (e) => { ui2.grp = e.target.value; render(); };
      $('#payQ', p).onkeydown = (e) => { if (e.key === 'Enter') { ui2.q = e.target.value.trim(); render(); } };
      return;
    }
    const v = (id) => segVal($('#' + id, p)), pv = () => {
      if (!$('#psPv', p) || !$('#psU', p)) return;
      const u = +v('psU'), r = v('psR'), f = { floor: Math.floor, round: Math.round, ceil: Math.ceil }[r], m = f(100 / u) * u;
      $('#psPv', p).innerHTML = `<small class="muted">미리 보기 · 시급 10,000원</small><b>1시간 40분 근무 → ${hm(m)} → ${won((10000 * m) / 60)}</b>`;
    };
    pv(); if (!p.dataset.pv) { p.dataset.pv = 1; p.addEventListener('change', pv); p.addEventListener('click', () => setTimeout(pv)); }
    $('#psA', p).onchange = (e) => ($('.pa-body', p).hidden = !e.target.checked);
    $('#psD', p).onchange = (e) => { const old = P.st().set.autoDay; P.st().set.autoDay = e.target.value === 'last' ? 'last' : +e.target.value; $('#psNext', p).textContent = `${P.kd(P.nextAuto(ui2.y, ui2.m))} 00:01 · ${ui2.m + 1}월분`; P.st().set.autoDay = old; };
    $('#psSave', p).onclick = () => {
      P.setSet({ basis: pickVals($('#psB', p))[0], inPlan: $('#psIn', p).checked, unit: +v('psU'), round: v('psR'), cut: v('psC'), weekly: $('#psW', p).checked, ot: v('psO'), weekStart: +v('psS'),
        autoOn: $('#psA', p).checked, autoDay: $('#psD', p).value === 'last' ? 'last' : +$('#psD', p).value, autoHold: $('#psH', p).checked, autoNotify: $('#psN', p).checked });
      const s = P.st().set; toast(s.autoOn ? `저장했어요 · 매월 ${s.autoDay === 'last' ? '말일' : `${s.autoDay}일`} 00:01에 자동 확정돼요` : '저장했어요 · 자동 확정을 껐어요');
    };
  };

  acts.payMon = (b) => { let m = ui2.m + +b.dataset.d, y = ui2.y; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } if (y > 2026 || (y === 2026 && m > 11)) return; Object.assign(ui2, { y, m }); render(); };
  acts.payPerson = (tr) => personSheet(+tr.dataset.id);
  acts.payConf = async () => {
    const { y, m } = ui2, L = P.list(y, m), chk = L.filter((p) => p.status === 'check').length, nw = L.filter((p) => p.status === 'nowage').length;
    if (!(await confirmBox({ title: `${m + 1}월 급여를 확정할까요?`, desc: `${L.length}명 · ${won(L.reduce((a, p) => a + p.pay, 0))}${chk || nw ? ` · 확인 필요 ${chk}명 · 시급 없음 ${nw}명이 남아 있어요` : ''}. 확정하면 이 달 기록은 고칠 수 없어요.`, ok: '확정하기', icon: 'color/ap-approved' }))) return;
    P.confirm(y, m, '수동', '김하늘'); toast(`${m + 1}월 급여를 확정했어요`); render();
  };
  acts.payUnconf = async () => { if (await confirmBox({ title: '확정을 취소할까요?', desc: '취소하면 기록을 다시 고칠 수 있고, 자동 확정 일정이 다시 잡혀요.', ok: '확정 취소', danger: true })) { P.unconfirm(ui2.y, ui2.m); render(); } };
})();
