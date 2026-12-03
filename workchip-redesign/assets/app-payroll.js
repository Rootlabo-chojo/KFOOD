/* 직원 앱 — 매니저 전용 · 전체 › 급여 (월별 정산 보기 · 날짜별 수정 · 확정). 계산 설정은 대시보드에서만 */
(function () {
  const A = window.APP, P = window.PAY, { $$ } = A, hm = P.hm, won = P.won;
  const MY = ['성수점', '고잔점']; // 이 매니저가 권한 있는 그룹 (예시) — 구월점은 보이지 않음
  const V = { y: 2026, m: 8, f: 'all', g: '' };
  const kdS = (d) => `${d.getMonth() + 1}.${d.getDate()} (${'일월화수목금토'[d.getDay()]})`;

  function page() {
    const { y, m } = V, c = P.conf(y, m), all = P.list(y, m, MY).filter((p) => !V.g || p.g === V.g);
    const L = all.filter((p) => V.f === 'all' || p.status === V.f), cnt = (k) => all.filter((p) => p.status === k).length;
    const pay = all.reduce((a, p) => a + p.pay, 0), rec = all.reduce((a, p) => a + p.rec, 0), s = P.st().set, nx = P.nextAuto(y, m), can = P.ended(y, m);
    const state = c ? `<div class="pr-state ok">${ic('color/ap-approved')}<span><b>확정했어요</b><small>${c.at} · ${c.by === '자동' ? '자동 확정' : `${c.who || '매니저'} 확정`}</small></span></div>`
      : !can ? `<div class="pr-state">${ic('mono/timer')}<span><b>이번 달은 아직 정산 중이에요</b><small>달이 끝나면 확정할 수 있어요${s.autoOn ? ` · ${kdS(nx)} 00:01 자동 확정` : ''}</small></span></div>`
      : P.held(y, m) ? `<div class="pr-state warn">${ic('color/alert')}<span><b>${kdS(nx)} 자동 확정을 미뤘어요</b><small>${cnt('check') ? `확인 필요 ${cnt('check')}명을 고치면` : `다른 그룹에 확인 필요 ${P.held(y, m)}명이 있어요 · 관리자가 고치면`} 다음 날 00:01에 다시 확정해요</small></span></div>`
      : s.autoOn ? `<div class="pr-state">${ic('mono/timer')}<span><b>${kdS(nx)} 00:01 자동 확정</b><small>한국 시간 기준${cnt('check') && s.autoHold ? ' · 확인 필요가 남으면 미뤄요' : ' · 그 전에 직접 확정해도 돼요'}</small></span></div>`
      : `<div class="pr-state">${ic('mono/info')}<span><b>직접 확정해 주세요</b><small>자동 확정이 꺼져 있어요</small></span></div>`;
    return `<div class="phone fg pr-page"><header class="bar-top fg-h pr-top"><a class="icon-btn back" href="#/more" aria-label="뒤로">${ic('glyph/chevron-left')}</a><h1>급여</h1>
        <div class="step-pill"><button data-pr="mon" data-v="-1" aria-label="이전 달">${ic('glyph/chevron-left')}</button><b class="tnum">${m + 1}월</b><button data-pr="mon" data-v="1" aria-label="다음 달" ${y === 2026 && m >= 9 ? 'disabled' : ''}>${ic('glyph/chevron-right')}</button></div></header>
      <div class="body fg-body">
        <div class="gchips">${['', ...MY].map((g) => `<button data-pr="grp" data-v="${g}" aria-pressed="${V.g === g}">${g || '내 그룹 전체'}</button>`).join('')}</div>
        <section class="sum-card pr-sum"><div class="sc-row"><span>${y}년 ${m + 1}월 · ${c ? '확정 지급액' : '예상 지급액'}</span></div>
          <p class="big tnum">${Math.round(pay).toLocaleString('ko-KR')}<small>원</small></p>
          <div class="sum-3"><div><span>대상</span><b class="tnum">${all.length}<small>명</small></b></div><div><span>인정 시간</span><b class="tnum">${Math.round(rec / 60)}<small>시간</small></b></div><div><span>확인 필요<i class="odot" ${cnt('check') ? '' : 'hidden'}></i></span><b class="tnum">${cnt('check')}<small>명</small></b></div></div></section>
        ${state}
        <section class="fbox att">
          <div class="chips">${[['all', '전체', all.length], ['check', '확인 필요', cnt('check')], ['nowage', '시급 없음', cnt('nowage')]].map(([k, l, n]) => `<button data-pr="f" data-v="${k}" aria-pressed="${V.f === k}">${l} <b class="tnum">${n}</b></button>`).join('')}</div>
          ${L.map((p) => `<button class="pr-row" data-pr="person" data-v="${p.id}"><span class="avatar">${p.n.slice(-2)}</span><span class="pr-t"><b>${p.n} <small class="gtag">${p.g}</small></b><small class="tnum">${p.workDays}일 · 인정 ${hm(p.rec)}${p.wage ? ` · 시급 ${p.wage.toLocaleString('ko-KR')}` : ''}</small></span>
            <span class="pr-r"><b class="tnum">${p.wage ? won(p.pay) : '—'}</b><em class="badge ${P.STAT[p.status][1]}">${P.STAT[p.status][0]}</em></span></button>`).join('') || '<div class="none">해당하는 사람이 없어요</div>'}
        </section>
        <p class="pr-note">${s.weekly || s.ot !== 'none' ? '' : '주휴수당 · 가산수당 · '}공제는 들어 있지 않아요 · 계산 방법은 사업자 대시보드에서 정해요</p>
      </div>
      ${c ? '' : `<div class="pr-cta"><button class="btn btn-primary btn-lg btn-block" data-pr="confirm" ${can ? '' : 'disabled'}>${can ? `${m + 1}월 급여 확정하기` : '달이 끝나면 확정할 수 있어요'}</button></div>`}
      ${A.tabbar('more')}</div>`;
  }

  function person(id) {
    let f = 'all';
    const s = A.info('', '', '');
    s.el.classList.add('pr-sheet');
    const draw = () => {
      const { y, m } = V, p = P.person(P.PEOPLE.find((x) => x.id === id), y, m), c = P.conf(y, m);
      s.el.querySelector('.layer-h h2').textContent = `${p.n} · ${m + 1}월`;
      const D = p.D.filter((r) => f === 'all' || r.check);
      s.setBody(`<p class="muted sm">${p.g} · ${p.t}</p>
        <div class="pr-wage"><span>시급</span><input class="tnum" id="pw" inputmode="numeric" value="${p.wage ? p.wage.toLocaleString('ko-KR') : ''}" placeholder="시급을 넣어 주세요" ${c ? 'disabled' : ''}><em>원</em><button class="btn btn-primary btn-sm" id="pws" disabled>저장</button></div>
        <div class="pr-stats"><div><span>실제</span><b class="tnum">${hm(p.actual)}</b></div><div><span>인정</span><b class="tnum">${hm(p.rec)}</b></div><div><span>지급액</span><b class="tnum blue">${p.wage ? won(p.pay) : '—'}</b></div></div>
        <div class="chips"><button data-pf="all" aria-pressed="${f === 'all'}">전체 <b>${p.D.length}</b></button><button data-pf="check" aria-pressed="${f === 'check'}">확인 필요 <b>${p.check}</b></button></div>
        <div class="pr-days">${D.map((r) => `<button class="pr-day ${r.check ? 'warn' : ''}" data-pe="${r.key}" ${c || r.live ? 'disabled' : ''}>
          <span class="pd-d"><b class="tnum">${r.d.getDate()}</b><small>${'일월화수목금토'[r.d.getDay()]}</small></span>
          <span class="pd-t"><b class="tnum">${P.fmt(r.in)} ~ ${r.live ? '근무 중' : r.out == null ? '<i>퇴근 기록 없음</i>' : P.fmt(r.out)}</b><small class="tnum">계획 ${P.fmt(r.ps)} ~ ${P.fmt(r.pe)}${r.note ? ` · <span class="${r.o ? 'ovr' : ''}">${r.note}</span>` : ''}</small></span>
          <span class="pd-r"><b class="tnum">${hm(r.rec)}</b>${c || r.live ? '' : `<em>수정${ic('glyph/chevron-right')}</em>`}</span></button>`).join('') || '<div class="none">해당하는 날이 없어요</div>'}</div>`);
      s.setFooter(c ? '<p class="muted sm" style="margin:0;text-align:center;width:100%">확정한 달은 고칠 수 없어요</p>' : '');
      const w = s.$('#pw'), ws = s.$('#pws');
      w.oninput = () => { const v = w.value.replace(/\D/g, ''); w.value = v ? (+v).toLocaleString('ko-KR') : ''; ws.disabled = !v || +v === p.wage; };
      ws.onclick = () => { P.setWage(id, +w.value.replace(/\D/g, '')); toast('시급을 저장했어요'); draw(); A.route(); };
      $$('[data-pf]', s.el).forEach((b) => (b.onclick = () => { f = b.dataset.pf; draw(); }));
      $$('[data-pe]', s.el).forEach((b) => (b.onclick = () => editDay(p, p.D.find((r) => r.key === b.dataset.pe), () => { draw(); A.route(); })));
    };
    draw();
  }
  function editDay(p, r, done) {
    const actual = r.out != null ? r.out - r.in : null, plan = r.pe - r.ps, cur = r.o?.k || '';
    const s = A.info(`${r.d.getMonth() + 1}월 ${r.d.getDate()}일 (${'일월화수목금토'[r.d.getDay()]})`, `<p class="muted sm">${p.n} · 계획 ${P.fmt(r.ps)} ~ ${P.fmt(r.pe)} · 기록 ${P.fmt(r.in)} ~ ${r.out == null ? '없음' : P.fmt(r.out)}</p>
      <p class="sec-t">급여에 넣을 시간을 정해요</p>
      <div class="pick list" id="ek">
        <button type="button" data-v="" aria-pressed="${!cur}">${ic('mono/refresh')}<span><b>계산 규칙대로</b><small>지금 ${hm(cur ? P.dayCalc({ ...r, key: '_' }).rec : r.rec)}${r.check ? ' · 퇴근 기록이 없어 0시간' : ''}</small></span></button>
        <button type="button" data-v="plan" aria-pressed="${cur === 'plan'}">${ic('mono/calendar')}<span><b>계획대로 ${hm(plan)}</b><small>스케줄 시간 그대로</small></span></button>
        ${actual != null ? `<button type="button" data-v="actual" aria-pressed="${cur === 'actual'}">${ic('mono/clock')}<span><b>${hm(actual)} 인정</b><small>실제 출퇴근 시간 그대로</small></span></button>` : ''}
        <button type="button" data-v="manual" aria-pressed="${cur === 'manual'}">${ic('mono/edit')}<span><b>직접 입력</b><small>인정할 시간을 넣어요</small></span></button>
        <button type="button" data-v="skip" aria-pressed="${cur === 'skip'}">${ic('mono/trash')}<span><b>이 날 제외</b><small>급여에서 빼요</small></span></button></div>
      <div id="emn" ${cur === 'manual' ? '' : 'hidden'}><div class="row2">${ui.field('시간', ui.stepper('mh', Math.floor((r.o?.min ?? plan) / 60), '시간').replace('class="stepper"', 'class="stepper" data-max="24"'))}${ui.field('분', ui.seg([[0, '0분'], [30, '30분']], (r.o?.min ?? plan) % 60 >= 30 ? 1 : 0, 'block'))}</div></div>`,
      '<button class="btn btn-primary btn-lg" id="ok">저장</button>');
    bindControls(s.el);
    s.$('#ek').addEventListener('change', () => (s.$('#emn').hidden = pickVals(s.$('#ek'))[0] !== 'manual'));
    s.$('#ok').onclick = () => {
      const k = pickVals(s.$('#ek'))[0];
      P.setOvr(r.key, !k ? null : k === 'manual' ? { k, min: +s.$('#mh').textContent * 60 + +segVal(s.$('#emn .segment')) } : { k });
      s.close(); toast(k ? `${p.n}님 ${r.d.getMonth() + 1}월 ${r.d.getDate()}일을 고쳤어요` : '계산 규칙대로 되돌렸어요'); done();
    };
  }
  async function confirm() {
    const { y, m } = V, L = P.list(y, m, MY), chk = L.filter((p) => p.status === 'check').length, nw = L.filter((p) => p.status === 'nowage').length;
    const s = A.info(null, `<div class="sheet-qr">${A.charImg('working', 'float sm')}<h3>${m + 1}월 급여를 확정할까요?</h3><p>${MY.join(' · ')} · ${L.length}명 · <b>${won(L.reduce((a, p) => a + p.pay, 0))}</b></p></div>
      ${chk || nw ? `<div class="box warnbox">${ic('color/alert')}<div><b>아직 확인할 게 남아 있어요</b><p>확인 필요 ${chk}명 · 시급 없음 ${nw}명 · 확정하면 이 상태로 저장돼요</p></div></div>` : ''}
      <p class="muted sm" style="text-align:center">확정하면 이 달 기록과 시급은 고칠 수 없어요. 취소는 사업자 대시보드에서 할 수 있어요.</p>`,
      `<button class="btn btn-grey btn-lg" data-close>취소</button><button class="btn btn-primary btn-lg" id="ok">확정하기</button>`);
    s.$('#ok').onclick = () => { P.confirm(y, m, '수동', '매니저 김하늘'); s.close(); toast(`${m + 1}월 급여를 확정했어요`); A.route(); };
  }

  const ACT = {
    mon: (b) => { let m = V.m + +b.dataset.v, y = V.y; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } if (y > 2026) return; Object.assign(V, { y, m }); A.route(); },
    grp: (b) => { V.g = b.dataset.v; A.route(); },
    f: (b) => { V.f = b.dataset.v; A.route(); },
    person: (b) => person(+b.dataset.v),
    confirm,
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-pr]'); if (b && ACT[b.dataset.pr]) { e.preventDefault(); ACT[b.dataset.pr](b); } });
  if (window.MGR) window.MGR.pages.payroll = page;
  window.PAYAPP = { status: () => { const c = P.conf(2026, 8); return c ? '9월 확정' : P.held(2026, 8) ? '9월 확정 미룸' : '9월 미확정'; } };
})();
