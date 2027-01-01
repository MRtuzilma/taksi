// YO'L BELGILARI: admin qo'yadi (rod/<id>), haydovchi xaritasida ko'rinadi va marshrutga ta'sir qiladi (offlineRouter.ts).
import { meters } from './geo';
import { turnAt } from './offlineRouter';
import type { LatLng, RoadFix } from './types';
import { onPath } from './walk';

export type SignName = 'back' | 'left' | 'right' | 'fwd' | 'ban' | 'one' | 'in' | `v${number}`;
export const SPEEDS = [5, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const ring = (x: string) => `<circle cx="17" cy="17" r="14.5" fill="#fff" stroke="#D63A2C" stroke-width="4"/>${x}`, cross = '<path d="M7.5 7.5l19 19" stroke="#D63A2C" stroke-width="3"/>';
const ink = (d: string) => `<path d="${d}" stroke="#101817" stroke-width="2.6"/>`;
const ART: Record<string, string> = {
  back: ring(ink('M21.5 24v-9a4.5 4.5 0 0 0-9 0v5M15.5 18l-3 3.2-3-3.2') + cross),
  left: ring(ink('M20 24.500v-7a3 3 0 0 0-3-3h-5.500M14.500 11l-3.500 3.500 3.500 3.500') + cross),
  right: ring(ink('M14 24.500v-7a3 3 0 0 1 3-3h5.500M19.500 11l3.500 3.500-3.500 3.500') + cross),
  fwd: ring(ink('M17 25V10.500M13 14l4-4 4 4') + cross),
  ban: ring(''),
  in: '<circle cx="17" cy="17" r="15" fill="#D63A2C" stroke="#fff" stroke-width="2"/><path d="M9.500 17h15" stroke="#fff" stroke-width="5" stroke-linecap="butt"/>',
  one: '<rect x="3" y="3" width="28" height="28" rx="6" fill="#2F6BD8" stroke="#fff" stroke-width="2"/><path d="M17 25.500V9.500M11.500 14.500L17 9l5.500 5.500" stroke="#fff" stroke-width="3.400"/>',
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
export interface SignAt extends LatLng { id: string; n: SignName; /** faqat bir tomonlama yo'l: o'q qaysi tomonga */ rot?: number }
/** Belgi xaritada qayerda turadi: burilishniki chorrahadan oldin, yopiq yo'lniki ikki boshida, bir tomonlamaniki boshida o'q, oxirida «kirish taqiqlangan» */
export function signsOf(list: RoadFix[] | undefined): SignAt[] {
  const out: SignAt[] = [];
  for (const r of list ?? []) {
    if (r.soft || r.del || !r.pts.length) continue;
    const z = r.pts.length - 1, a = r.pts[0], b = r.pts[z], put = (n: SignName, p: LatLng, rot?: number) => out.push({ id: r.id, n, lat: p.lat, lng: p.lng, ...(rot == null ? {} : { rot }) });
    if (r.kind === 'noback') put('back', a);
    else if (r.kind === 'noturn' && z > 1) put(turnSide(r.pts), along(r.pts, turnAt(r.pts), 16, -1));
    else if (r.kind === 'ban' && z) { put('ban', a); put('ban', b); }
    else if (r.kind === 'speed' && z) put(`v${r.kmh ?? 40}`, a), put(`v${r.kmh ?? 40}`, b);
    else if (r.kind === 'one' && z) { const p = along(r.pts, 0, 12, 1); put('one', p, dirOf(p, along(r.pts, 0, 24, 1))); put('in', b); }
  }
  return out;
}
/** Haydovchi turgan joydagi tezlik cheklovi */
export const limitAt = (list: RoadFix[] | undefined, p: LatLng): { id: string; v: number } | null => { for (const r of list ?? []) if (r.kind === 'speed' && r.kmh && r.pts.length > 1 && onPath(r.pts, p).m < 14) return { id: r.id, v: r.kmh }; return null; };
