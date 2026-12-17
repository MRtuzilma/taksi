/* Chizmalar: mashina, odam, ikonkalar */
(function (g) {
  'use strict';
  const D = '#1E4D38', OR = '#FF9A2E', LN = '#C9D8C6';
  const IC = { back: '<path d="M15 5l-7 7 7 7"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', next: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', car: '<path d="M3 16v-3l2-1 2-5h9l3 5 2 1v3zM6 12h12"/><circle cx="7.500" cy="16.500" r="1.800"/><circle cx="16.500" cy="16.500" r="1.800"/>', van: '<path d="M3 16V7a1 1 0 0 1 1-1h12l4 6v4zM3 12h17M10 6v6"/><circle cx="7.500" cy="16.500" r="1.800"/><circle cx="16.500" cy="16.500" r="1.800"/>', tel: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z"/>', pin: '<path d="M12 21s7-6.500 7-11.500A7 7 0 0 0 5 9.500C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', city: '<path d="M3 21h18M5 21V10l5-4v15M10 21V8h9v13M13 12h3M13 16h3"/>', find: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', aim: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', nav: '<path d="M4 11l16-7-7 16-2-7z"/>', out: '<path d="M14 4h5v16h-5M4 12h10M10 8l4 4-4 4"/>', off: '<path d="M3 3l18 18M5 12.500a10 10 0 0 1 3.500-2.300M19 12.500a10 10 0 0 0-5-2.800M8.500 16a5 5 0 0 1 6-.500M12 19.500h.01"/>' };
  const ic = (n, s = 24, w = 2) => `<svg class="ic" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
  const man = (x, y, c = '#3F7CAC') => `<g transform="translate(${x} ${y})"><ellipse cy="5" rx="19" ry="12" fill="${c}"/><circle r="11.500" fill="#D9A27A"/><rect x="-9" y="-9" width="18" height="18" rx="5" fill="#17201D"/><path d="M-5-5q4 0 4 4q-4 0-4-4M5-5q0 4-4 4q0-4 4-4M-5 5q0-4 4-4q0 4-4 4M5 5q-4 0-4-4q4 0 4 4" fill="#fff"/></g>`;
  const face = (s = 58) => `<svg aria-hidden="true" width="${s}" height="${Math.round(s * .9)}" viewBox="-21 -16 42 38">${man(0, 0)}</svg>`;
  const POS = { yengil: { h: 360, d: [66, 150], s: [[134, 150], [54, 244], [100, 244], [146, 244]] }, damas: { h: 420, d: [64, 112], s: [[136, 112], [54, 208], [100, 208], [146, 208], [64, 310], [136, 310]] } };
  const seat = (x, y, f) => `<rect x="${x - 21}" y="${y - 18}" width="42" height="42" rx="11" fill="${f}" stroke="${D}" stroke-width="2.500"/><rect x="${x - 18}" y="${y + 18}" width="36" height="13" rx="6.500" fill="${f}" stroke="${D}" stroke-width="2.500"/>`;
  const body = (t) => t === 'damas' ? `<path d="M26 70C26 30 50 24 112 24S202 30 202 70V380C202 408 184 418 112 418S26 408 26 380Z" fill="${D}" fill-opacity=".2"/>
<g fill="#22302B"><rect x="4" y="60" width="18" height="48" rx="8"/><rect x="178" y="60" width="18" height="48" rx="8"/><rect x="4" y="306" width="18" height="48" rx="8"/><rect x="178" y="306" width="18" height="48" rx="8"/></g>
<path d="M14 62L0 54C-4 70 2 78 14 78ZM186 62L200 54C204 70 198 78 186 78Z" fill="${OR}" stroke="${D}" stroke-width="2.500"/>
<path d="M14 48C14 16 34 8 100 8S186 16 186 48V376C186 402 168 410 100 410S14 402 14 376Z" fill="#fff" stroke="${D}" stroke-width="4"/>
<path d="M22 34C26 22 36 17 48 16V26C38 28 32 34 30 42ZM178 34C174 22 164 17 152 16V26C162 28 168 34 170 42Z" fill="#FFD56B" stroke="${D}" stroke-width="2"/>
<path d="M28 46C56 32 144 32 172 46L164 78C134 70 66 70 36 78Z" fill="#A9DCE6" stroke="${D}" stroke-width="3"/><path d="M44 48L60 43L54 69L43 71Z" fill="#fff" fill-opacity=".6"/>
<path d="M28 84C62 76 138 76 172 84V364C140 372 60 372 28 364Z" fill="#E9F0E4" stroke="${D}" stroke-width="3"/>
<path d="M21 90V150M179 90V150M21 162V250M179 162V250M21 262V356M179 262V356" stroke="#A9DCE6" stroke-width="7" stroke-linecap="round"/>
<path d="M36 376C66 382 134 382 164 376L166 394C134 402 66 402 34 394Z" fill="#A9DCE6" stroke="${D}" stroke-width="3"/><path d="M16 384h10v14h-6zM184 384h-10v14h6z" fill="#E5402E"/>`
    : `<path d="M26 92C26 34 62 22 110 22S202 34 202 92V300C202 344 174 358 112 358S26 344 26 300Z" fill="${D}" fill-opacity=".2"/>
<g fill="#22302B"><rect x="3" y="66" width="20" height="50" rx="8"/><rect x="177" y="66" width="20" height="50" rx="8"/><rect x="3" y="256" width="20" height="50" rx="8"/><rect x="177" y="256" width="20" height="50" rx="8"/></g>
<path d="M14 112L0 106C-4 118 2 126 14 126ZM186 112L200 106C204 118 198 126 186 126Z" fill="${OR}" stroke="${D}" stroke-width="2.500"/>
<path d="M14 74C14 22 48 6 100 6S186 22 186 74V296C186 338 158 352 100 352S14 338 14 296Z" fill="#fff" stroke="${D}" stroke-width="4"/>
<path d="M52 18L44 74M148 18L156 74" stroke="#C6D3C8" stroke-width="3" stroke-linecap="round"/>
<path d="M24 46C30 28 42 20 56 18L52 32C42 34 36 40 34 50ZM176 46C170 28 158 20 144 18L148 32C158 34 164 40 166 50Z" fill="#FFD56B" stroke="${D}" stroke-width="2"/>
<path d="M30 96C58 76 142 76 170 96L162 122C134 110 66 110 38 122Z" fill="#A9DCE6" stroke="${D}" stroke-width="3"/><path d="M44 95L60 88L52 112L42 115Z" fill="#fff" fill-opacity=".6"/>
<path d="M30 128C64 116 136 116 170 128V290C140 300 60 300 30 290Z" fill="#E9F0E4" stroke="${D}" stroke-width="3"/>
<path d="M22 130V200M178 130V200M22 210V284M178 210V284" stroke="#A9DCE6" stroke-width="7" stroke-linecap="round"/>
<path d="M42 300C68 308 132 308 158 300L162 322C132 332 68 332 38 322Z" fill="#A9DCE6" stroke="${D}" stroke-width="3"/>
<path d="M28 330C34 342 46 347 58 349L60 342C48 340 40 336 36 328ZM172 330C166 342 154 347 142 349L140 342C152 340 160 336 164 328Z" fill="#E5402E"/>`;
  /* f(n) => o'rin rangi; btn(n) => tugma xususiyatlari yoki null */
  const car = (t, f, btn) => { const p = POS[t]; return `<div class="car ${t}"><svg aria-hidden="true" viewBox="0 0 200 ${p.h}">${body(t)}${seat(...p.d, LN)}${man(p.d[0], p.d[1])}${p.s.map(([x, y], i) => seat(x, y, f(i + 1))).join('')}</svg>${btn ? p.s.map(([x, y], i) => { const b = btn(i + 1); return `<button type="button" ${b.attr} class="seat ${b.cls || ''}" style="left:${(x - 23) / 2}%;top:${((y - 20) / p.h * 100).toFixed(2)}%;height:${(54 / p.h * 100).toFixed(2)}%">${b.t ?? i + 1}</button>`; }).join('') : ''}</div>`; };
  const top = `<svg width="30" height="54" viewBox="0 0 200 360">${body('yengil')}<rect x="60" y="150" width="80" height="90" rx="16" fill="${OR}" stroke="${D}" stroke-width="6"/></svg>`;
  const topv = `<svg width="30" height="62" viewBox="0 0 200 420">${body('damas')}<rect x="60" y="130" width="80" height="160" rx="16" fill="${OR}" stroke="${D}" stroke-width="6"/></svg>`;
  const star = (on, s = 44) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.900z" fill="${on ? OR : '#fff'}" stroke="${D}" stroke-width="1.200" stroke-linejoin="round"/></svg>`;
  g.UArt = { ic, car, face, star, top, topv, OR, LN, D };
})(window);
