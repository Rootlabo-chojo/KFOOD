/* 워크칩 아이콘 v2 세트에 없는 추가 컬러 아이콘 (같은 3단계 면 · 흰 디테일 문법) — 2026.12.03 */
(function () {
  const I = window.WC_ICONS; if (!I) return;
  const T = {
    light: { deep: '#0A65E8', base: '#4A90F7', soft: '#D3E4FD', gold: '#FFB31F', green: '#2EC28B', w: '#FFFFFF' },
    dark: { deep: '#2778EF', base: '#4A90F7', soft: '#C8D8EF', gold: '#FFB31F', green: '#2EC28B', w: '#F4F6F8' },
  };
  const DEF = {
    // 급여: 카드 + 금화
    'nav-payroll': (c) => `<svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="3.2" fill="${c.soft}"/><rect x="2" y="8.2" width="20" height="2.6" fill="${c.base}"/><rect x="4.6" y="14" width="6" height="1.8" rx=".9" fill="${c.base}"/><circle cx="18" cy="17.4" r="4.4" fill="${c.gold}"/><path d="M16.2 16l.9 3 .9-2.2.9 2.2.9-3" fill="none" stroke="${c.w}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    // 앱 버전: 휴대폰 + 초록 체크 배지 (홈 화면에 추가 · 내 기기와 구분)
    'app-version': (c) => `<svg width="24" height="24" viewBox="0 0 24 24"><rect x="4" y="2" width="12.5" height="20" rx="3" fill="${c.base}"/><rect x="5.9" y="4.6" width="8.7" height="12.4" rx="1.3" fill="${c.soft}"/><path d="M8 8.4h4.6M8 11h3.2" stroke="${c.base}" stroke-width="1.5" stroke-linecap="round"/><rect x="8.7" y="18.7" width="3.1" height="1.1" rx=".55" fill="${c.w}"/><circle cx="18" cy="17.4" r="4.5" fill="${c.green}"/><path d="M16 17.5l1.4 1.4 2.6-2.8" fill="none" stroke="${c.w}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };
  for (const [k, f] of Object.entries(DEF)) { I.light[k] = f(T.light); I.dark[k] = f(T.dark); }
  window.WC_ICONS_EXTRA = Object.keys(DEF);
})();
