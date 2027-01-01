// YO'L BELGILARI: admin qo'yadi (rod/<id>), haydovchi xaritasida ko'rinadi va marshrutga ta'sir qiladi (offlineRouter.ts).
import { meters } from './geo';
import { turnAt } from './offlineRouter';
import type { LatLng, RoadFix } from './types';
import { onPath } from './walk';

export type Info = 'stop' | 'give' | 'main' | 'nostop' | 'nopass' | 'round' | 'kids' | 'bump' | 'rail' | 'curve' | 'slip';
export type SignName = 'back' | 'left' | 'right' | 'fwd' | 'ban' | 'one' | 'in' | 'closed' | 'works' | 'zebra' | 'zebracam' | 'uturn' | 'cut' | 'two' | 'living' | 'belt' | `m${'s' | 'l' | 'r' | 'sl' | 'sr' | 'lr'}` | Info | `v${number}`;
export const SPEEDS = [5, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const ring = (x: string) => `<circle cx="17" cy="17" r="14.5" fill="#fff" stroke="#D63A2C" stroke-width="4"/>${x}`, cross = '<path d="M7.5 7.5l19 19" stroke="#D63A2C" stroke-width="3"/>';
const ink = (d: string, w = 2.6) => `<path d="${d}" stroke="#101817" stroke-width="${w}"/>`;
const must = (d: string) => `<circle cx="17" cy="17" r="15" fill="#2F6BD8" stroke="#fff" stroke-width="2"/><path d="${d}" stroke="#fff" stroke-width="3"/>`;
const warn = (x: string, fill = '#fff') => `<path d="M17 4.500L31 29H3z" fill="${fill}" stroke="#D63A2C" stroke-width="3.400"/>${x}`;
const walker = (x: number, y: number, k: number, c: string) => `<g transform="translate(${x} ${y}) scale(${k})"><circle cx="6" cy="2" r="2" fill="${c}"/><path d="M6 5.500v6M6 11.500l-3 6M6 11.500l3 6M6 7l-3.500 3M6 7l3.500 2.500" stroke="${c}" stroke-width="2"/></g>`;
const zebra = `<rect x="2.500" y="2.500" width="29" height="29" rx="6" fill="#2F6BD8" stroke="#fff" stroke-width="2"/><path d="M17 6.500L28 26.500H6z" fill="#fff"/>${walker(12.3, 11.2, 0.72, '#101817')}<path d="M10 25h2.500M15.700 25h2.600M21.500 25H24" stroke="#101817" stroke-width="1.800" stroke-linecap="butt"/>`;
const ART: Record<string, string> = {
  back: ring(ink('M21.5 24v-9a4.5 4.5 0 0 0-9 0v5M15.5 18l-3 3.2-3-3.2') + cross),
  left: ring(ink('M20 24.500v-7a3 3 0 0 0-3-3h-5.500M14.500 11l-3.500 3.500 3.500 3.500') + cross),
  right: ring(ink('M14 24.500v-7a3 3 0 0 1 3-3h5.500M19.500 11l3.500 3.500-3.500 3.500') + cross),
  fwd: ring(ink('M17 25V10.500M13 14l4-4 4 4') + cross),
  ban: ring(''),
  in: '<circle cx="17" cy="17" r="15" fill="#D63A2C" stroke="#fff" stroke-width="2"/><path d="M9.500 17h15" stroke="#fff" stroke-width="5" stroke-linecap="butt"/>',
  one: '<rect x="3" y="3" width="28" height="28" rx="6" fill="#2F6BD8" stroke="#fff" stroke-width="2"/><path d="M17 25.500V9.500M11.500 14.500L17 9l5.500 5.500" stroke="#fff" stroke-width="3.400"/>',
  ms: must('M17 25.500V9M11.800 14L17 8.800l5.200 5.200'),
  ml: must('M25.500 17H9M14 11.800L8.800 17l5.200 5.200'),
  mr: must('M8.500 17H25M20 11.800l5.200 5.200-5.200 5.200'),
  msr: must('M13 26V9M9 12.800l4-4 4 4M13 21.500h11M21 17.800l3.700 3.700-3.700 3.700'),
  msl: must('M21 26V9M17 12.800l4-4 4 4M21 21.500H10M13 17.800l-3.700 3.700 3.700 3.700'),
  mlr: must('M17 26v-9.500M8.500 16.500h17M12 12.800l-3.700 3.700 3.700 3.700M22 12.800l3.700 3.700-3.700 3.700'),
  round: must('M12.300 11.200a8 8 0 0 1 11.800 2.400M24.600 9.300l-.3 4.500-4.400-.6M25 18.500a8 8 0 0 1-8.200 6.500M20 28l-3.400-3.100 3-3.200M10.800 22.500A8 8 0 0 1 9.700 14M6.300 16.800L9.800 14l2.400 3.800').replace('stroke-width="3"', 'stroke-width="2.300"'),
  uturn: '<rect x="3" y="3" width="28" height="28" rx="6" fill="#2F6BD8" stroke="#fff" stroke-width="2"/><path d="M21.500 25.500V14a4.700 4.700 0 0 0-9.400 0v8M8.300 18.600l3.800 4 3.800-4" stroke="#fff" stroke-width="3.200"/>',
  cut: '<rect x="3" y="3" width="28" height="28" rx="6" fill="#2F6BD8" stroke="#fff" stroke-width="2"/><path d="M17 27V13.500" stroke="#fff" stroke-width="5" stroke-linecap="butt"/><path d="M9 11h16" stroke="#D63A2C" stroke-width="5.500" stroke-linecap="butt"/>',
  two: '<rect x="3" y="3" width="28" height="28" rx="6" fill="#2F6BD8" stroke="#fff" stroke-width="2"/><path d="M12 25V10M8 13.800L12 9.500l4 4.300M22 9.500V24M18 20.200l4 4.300 4-4.300" stroke="#fff" stroke-width="2.800"/>',
  living: '<rect x="2.500" y="4" width="29" height="26" rx="5" fill="#2F6BD8" stroke="#fff" stroke-width="2"/><path d="M15 25v-8.500l6-5 6 5V25z" fill="#fff"/><path d="M19.500 25v-4.500h3V25" fill="#2F6BD8"/>' + walker(6.300, 11.500, 0.72, '#fff'),
  belt: '<rect x="2.500" y="2.500" width="29" height="29" rx="8" fill="#D63A2C" stroke="#fff" stroke-width="2"/><circle cx="15" cy="10" r="3.600" fill="#fff"/><path d="M8 27v-5.500a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6V27z" fill="#fff"/><path d="M19.500 16L9.500 27" stroke="#101817" stroke-width="2.600"/><rect x="23.300" y="10" width="5" height="9" rx="1.300" fill="#fff"/><path d="M25 17.300h1.600" stroke="#D63A2C" stroke-width="1.200"/>',
  closed: '<path d="M8 21v8M26 21v8" stroke="#5B6664" stroke-width="3"/><rect x="2" y="7" width="30" height="14" rx="3" fill="#fff" stroke="#D63A2C" stroke-width="2.400"/><path d="M6 19.500l6-11h5l-6 11zM16 19.500l6-11h5l-6 11z" fill="#D63A2C"/>',
  works: warn(`<circle cx="15" cy="13.200" r="1.900" fill="#101817"/>${ink('M14.500 16.500l-1.500 4.200-2.500 4.800M13 20.700l3.700 4.800M14.500 17l4.500 2.500M16.500 16l5.500 9', 1.900)}<path d="M20.500 26a3.500 3.500 0 0 1 6.500 0z" fill="#101817"/>`, '#FFD23E'),
  zebra, zebracam: `${zebra}<g><rect x="18.500" y="1.500" width="14" height="10.500" rx="3" fill="#D63A2C" stroke="#fff" stroke-width="1.600"/><circle cx="25.500" cy="6.800" r="2.500" fill="#fff"/></g>`,
  stop: '<path d="M11 2.500h12L31.500 11v12L23 31.500H11L2.500 23V11z" fill="#D63A2C" stroke="#fff" stroke-width="1.800"/><text x="17" y="20.800" text-anchor="middle" font-family="Manrope Variable, Arial, sans-serif" font-weight="800" font-size="10" fill="#fff">STOP</text>',
  give: '<path d="M3 6h28L17 30z" fill="#fff" stroke="#D63A2C" stroke-width="3.800"/>',
  main: '<path d="M17 2.500L31.500 17 17 31.500 2.500 17z" fill="#fff" stroke="#8C9693" stroke-width="1.400"/><path d="M17 8.500l8.500 8.500-8.500 8.500L8.500 17z" fill="#FFC21A"/>',
  nostop: '<circle cx="17" cy="17" r="14" fill="#2F6BD8" stroke="#D63A2C" stroke-width="3.600"/><path d="M8 8l18 18M26 8L8 26" stroke="#D63A2C" stroke-width="3"/>',
  nopass: ring('<path d="M8 20v-3l1.500-3.500h5L16 17v3z" fill="#D63A2C"/><path d="M18 20v-3l1.500-3.500h5L26 17v3z" fill="#101817"/><path d="M9.500 21v1.500M14.500 21v1.500" stroke="#D63A2C" stroke-width="2"/><path d="M19.500 21v1.500M24.500 21v1.500" stroke="#101817" stroke-width="2"/>'),
  kids: warn(walker(8.500, 13, 0.68, '#101817') + walker(16.800, 14.500, 0.6, '#101817')),
  bump: warn('<path d="M9 25c2-5 5-5 7 0 2-5 5-5 7 0z" fill="#101817" stroke="#101817" stroke-width="1.400"/>'),
  rail: warn(ink('M10.500 17v8.500M14.800 17v8.500M19.200 17v8.500M23.500 17v8.500M9 19h16M9 23h16', 1.900)),
  curve: warn(ink('M14 25.500v-3.500c0-2.500 5.500-2.500 5.500-5v-3M16.700 15.700l2.800-2.900 2.800 2.900', 2.200)),
  slip: warn('<path d="M13 13.500h8l1.500 4h-11z" fill="#101817"/>' + ink('M13 20.500c-2 1.500 2 3-.5 5M21 20.500c2 1.500-2 3 .5 5', 1.900)),
};
/** Belgining rasmi (34×34) */
export const signSvg = (n: SignName): string => `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[n] ?? ring(`<text x="17" y="${n.length > 3 ? 21.3 : 22.2}" text-anchor="middle" font-family="Manrope Variable, Arial, sans-serif" font-weight="800" font-size="${n.length > 3 ? 12 : 15}" fill="#101817">${Number(n.slice(1)) || ''}</text>`)}</svg>`;

export const dirOf = (a: LatLng, b: LatLng) => (Math.atan2((b.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180), b.lat - a.lat) * 180) / Math.PI;
/** Chiziq bo'ylab `i` nuqtadan `m` metr narida */
export function along(l: LatLng[], i: number, m: number, step: 1 | -1): LatLng {
  for (let j = i; l[j + step]; j += step) {
    const d = meters(l[j], l[j + step]);
    if (d >= m) { const f = d ? m / d : 0; return { lat: l[j].lat + (l[j + step].lat - l[j].lat) * f, lng: l[j].lng + (l[j + step].lng - l[j].lng) * f }; }
    m -= d;
  }
  return l[step > 0 ? l.length - 1 : 0];
}
/** Taqiqlangan burilish qaysi tomonga */
export function turnSide(pts: LatLng[]): 'left' | 'right' | 'fwd' | 'back' {
  const i = turnAt(pts), a = ((dirOf(pts[i], along(pts, i, 15, 1)) - dirOf(along(pts, i, 15, -1), pts[i]) + 540) % 360) - 180;
  return Math.abs(a) > 150 ? 'back' : a > 30 ? 'right' : a < -30 ? 'left' : 'fwd';
}
export interface SignAt extends LatLng { id: string; n: SignName; /** faqat bir tomonlama yo'l: o'q qaysi tomonga */ rot?: number; /** svetofor yonida turadi */ side?: boolean }
/** Belgi xaritada qayerda turadi: burilishniki chorrahadan oldin, yopiq yo'lniki ikki boshida, bir tomonlamaniki boshida o'q, oxirida «kirish taqiqlangan» */
export function signsOf(list: RoadFix[] | undefined): SignAt[] {
  const out: SignAt[] = [];
  for (const r of list ?? []) {
    if (r.soft || r.del || !r.pts.length) continue;
    if (r.kind === 'info') { if (r.s) out.push({ id: r.id, n: r.s as SignName, lat: r.pts[0].lat, lng: r.pts[0].lng }); continue; }
    const z = r.pts.length - 1, a = r.pts[0], b = r.pts[z], put = (n: SignName, p: LatLng, rot?: number) => out.push({ id: r.id, n, lat: p.lat, lng: p.lng, ...(rot == null ? {} : { rot }) });
    if (r.kind === 'noback') put('back', a);
    else if (r.kind === 'uturn' || r.kind === 'cut') put(r.kind, a);
    else if ((r.kind === 'two' || r.kind === 'living' || r.kind === 'prior') && z) { const n = r.kind === 'prior' ? 'main' : r.kind; put(n, a); put(n, b); }
    else if (r.kind === 'noturn' && z > 1) put(turnSide(r.pts), along(r.pts, turnAt(r.pts), 16, -1));
    else if (r.kind === 'must' && z) put(`m${r.dirs ?? 's'}` as SignName, along(r.pts, z, 14, -1));
    else if ((r.kind === 'ban' || r.kind === 'works') && z) { const n = r.kind === 'works' ? 'works' : r.closed ? 'closed' : 'ban'; put(n, a); put(n, b); }
    else if (r.kind === 'speed' && z) put(`v${r.kmh ?? 40}`, a), put(`v${r.kmh ?? 40}`, b);
    else if (r.kind === 'one' && z) { const p = along(r.pts, 0, 12, 1); put('one', p, dirOf(p, along(r.pts, 0, 24, 1))); put('in', b); }
  }
  return out;
}
/** Haydovchi turgan joydagi tezlik cheklovi */
export const limitAt = (list: RoadFix[] | undefined, p: LatLng): { id: string; v: number } | null => { for (const r of list ?? []) if (r.kind === 'speed' && r.kmh && r.pts.length > 1 && onPath(r.pts, p).m < 14) return { id: r.id, v: r.kmh }; return null; };

/** Haydovchi oldindan ogohlantiriladigan belgilar: kalit — ovoz nomi */
export const WARN: Partial<Record<SignName, string>> = { works: 'Oldinda yo‘l ta’mirlanyapti', stop: 'Oldinda STOP belgisi', kids: 'Oldinda maktab, bolalar o‘tadi', bump: 'Oldinda yo‘l notekis', rail: 'Oldinda temir yo‘l kesishmasi', curve: 'Oldinda xavfli burilish', slip: 'Oldinda yo‘l sirpanchiq', zebra: 'Oldinda piyodalar yo‘lagi bor', zebracam: 'Oldindagi piyodalar yo‘lagi kuzatuvda' };
export const warnSigns = (list: RoadFix[] | undefined) => signsOf(list).filter((s) => WARN[s.n]).map((s, i) => ({ id: `${s.id}~${i}`, k: s.n as string, lat: s.lat, lng: s.lng }));
/** Yopiq va ta'mirdagi yo'llar: xaritada ustiga chiziladi */
export const shutWays = (list: RoadFix[] | undefined) => (list ?? []).filter((r) => (r.kind === 'ban' || r.kind === 'works') && r.pts.length > 1 && !r.del);
