// AQLLI YO'L: ilova haydovchilarning yurishidan o'rganadi.
// 1) Yomg'irdan keyin tuproq yo'l yopiladi. Bir necha mashina o'tsa, o'sha bo'lak yana ochiladi.
// 2) Ilova aytgan burilishni bir necha haydovchi bajarmay, boshqacha yursa, keyingi marshrutlar u joyni chetlab o'tadi.
// Har telefon o'zi hisoblaydi va faqat xulosasini yuboradi (yur/<haydovchi>): qayerda yurgani yozilmaydi.
import { meters } from './geo';
import { dirtAt, isCross, type Graph } from './offlineRouter';
import type { Config, LatLng, RoadFix, Weather, Yur } from './types';
import { onPath } from './walk';

const H = 3600_000, DAY = 24 * H;
/** O'rganilgan chorraha shuncha kun eslab qolinadi: yo'l tuzatilsa, o'zi unutiladi */
export const KEEP = 30;

/** Yer qachon ivigan: kamida bir soat va jami 1 mm yog'gan oxirgi soat. Mayda tomchi hisobga olinmaydi */
export function soaked(t: number[], mm: number[], now: number): number | undefined {
  let last: number | undefined;
  for (let i = 0; i < t.length; i++) {
    if (t[i] * 1000 > now || !(mm[i] >= 0.2)) continue;
    let sum = 0;
    for (let j = i; j >= 0 && j > i - 6; j--) sum += mm[j] || 0;
    if (sum >= 1) last = Math.min(now, (t[i] + 3600) * 1000);
  }
  return last;
}
/** Hozir loymi: qachondan beri, yo'q bo'lsa 0. Yomg'ir tingach yana 36 soat (issiqda 14 soat) turadi, qattiq sovuqda yer muzlab, yuriladi */
export function mudSince(w: Weather | null, c: Pick<Config, 'mud' | 'mudAt'>, now: number): number {
  if (c.mud === 'off') return 0;
  if (c.mud === 'on') return c.mudAt || 1;
  if (!w?.wet || w.temp < -3 || now - w.wet > (w.temp > 26 ? 14 : 36) * H) return 0;
  return w.wet;
}
/** Yomg'irdan keyin yetarlicha mashina o'tgan tuproq yo'l bo'laklari */
export function openDirt(all: Record<string, Yur>, since: number | ((p: LatLng) => number), need: number): string[] {
  const from = new Map<string, number>(), at = (k: string) => { if (typeof since === 'number') return since; let s = from.get(k); if (s == null) from.set(k, s = since({ lat: parseInt(k.slice(0, 5), 36) / 1e5, lng: parseInt(k.slice(5, 10), 36) / 1e5 })); return s; };
  const n = new Map<string, number>();
  for (const y of Object.values(all)) for (const [k, t] of Object.entries(y.m ?? {})) if (t > at(k)) n.set(k, (n.get(k) ?? 0) + 1);
  return [...n].filter(([, c]) => c >= Math.max(1, need)).map(([k]) => k);
}
export interface Learned { id: string; pts: LatLng[]; /** necha haydovchi boshqacha yurgan */ n: number; /** necha haydovchi aytilganidek yurgan */ ok: number; ts: number; on: boolean }
/** Chorrahalar: nechta haydovchi ilova aytgan tomonga burilmagan. Admin hal qilgani (rod/<id>) qaytib chiqmaydi */
export function learnedTurns(all: Record<string, Yur>, need: number, now: number, known: (id: string) => boolean = () => false): Learned[] {
  const m = new Map<string, Learned>();
  for (const y of Object.values(all)) for (const [id, s] of Object.entries(y.s ?? {})) {
    if (now - s.t > KEEP * DAY || s.p?.length !== 3 || known(id)) continue;
    const x = m.get(id) ?? { id, pts: s.p, n: 0, ok: 0, ts: 0, on: false };
    x.n++; x.ts = Math.max(x.ts, s.t); m.set(id, x);
  }
  for (const y of Object.values(all)) for (const [id, t] of Object.entries(y.t ?? {})) { const x = m.get(id); if (x && now - t < KEEP * DAY && t > (y.s?.[id]?.t ?? 0)) x.ok++; }
  // Ko'pchilik aytilganidek yurayotgan bo'lsa (yo'l tuzatilgan), marshrut o'zgarmaydi
  for (const x of m.values()) x.on = need > 0 && x.n >= need && x.ok * 2 < x.n;
  return [...m.values()].sort((a, b) => b.n - a.n || b.ts - a.ts);
}
export const softFix = (l: Learned[]): RoadFix[] => l.filter((x) => x.on).map((x) => ({ id: x.id, kind: 'noturn', pts: x.pts, soft: true, v: 1 }));

const dirOf = (a: LatLng, b: LatLng) => (Math.atan2((b.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180), b.lat - a.lat) * 180) / Math.PI;
const gap = (a: number, b: number) => Math.abs(((b - a + 540) % 360) - 180);
/** Chiziq bo'ylab `i` nuqtadan `m` metr narida */
function along(l: LatLng[], i: number, m: number, step: 1 | -1): LatLng {
  for (let j = i; l[j + step]; j += step) {
    const d = meters(l[j], l[j + step]);
    if (d >= m) { const f = d ? m / d : 0; return { lat: l[j].lat + (l[j + step].lat - l[j].lat) * f, lng: l[j].lng + (l[j + step].lng - l[j].lng) * f }; }
    m -= d;
  }
  return l[step > 0 ? l.length - 1 : 0];
}
const r6 = (p: LatLng) => ({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
/** Mashina izi: oxirgi nuqtalar (telefonning o'zida, yuborilmaydi) */
export type Trail = (LatLng & { t: number })[];
export function addTrail(l: Trail, p: LatLng, t: number): Trail {
  const w = l[l.length - 1];
  if (w && meters(w, p) < 6) return l;
  return w && (meters(w, p) > 250 || t - w.t > 60_000) ? [{ ...p, t }] : [...l.slice(-39), { ...p, t }];
}
/**
 * YO'LDAN CHIQDI: qaysi chorrahada ilova aytganidek yurmadi. Undan oldin kamida 40 metr marshrut bo'ylab kelgan bo'lishi kerak.
 * Topilmasa null (to'xtab turibdi, hovliga kirdi, GPS adashdi).
 */
export function skippedTurn(g: Graph, route: LatLng[], trail: Trail): { id: string; p: LatLng[] } | null {
  if (route.length < 3 || trail.length < 4) return null;
  const on = trail.map((p) => onPath(route, p)), end = trail[trail.length - 1];
  let k = -1;
  for (let i = trail.length - 1; i >= 0; i--) if (on[i].m < 18) { k = i; break; }
  if (k < 1 || on[trail.length - 1].m < 45) return null;
  let j = k; while (j > 0 && on[j - 1].m < 18 && on[j - 1].done <= on[j].done + 5) j--;
  if (on[k].done - on[j].done < 40) return null;
  let best: { i: number; d: number } | null = null, run = 0;
  for (let i = 0; i < route.length; i++) {
    if (i) run += meters(route[i - 1], route[i]);
    if (!i || i === route.length - 1 || run < on[j].done + 15 || run > on[k].done + 45 || run < on[k].done - 45) continue;
    const d = onPath(trail.slice(Math.max(0, k - 1)), route[i]).m;
    if (d < 25 && isCross(g, route[i]) && (!best || d < best.d)) best = { i, d };
  }
  if (!best) return null;
  const J = route[best.i], a = along(route, best.i, 15, -1), b = along(route, best.i, 15, 1), want = dirOf(J, along(route, best.i, 40, 1));
  // Mashina haqiqatan boshqa tomonga ketgan, orqaga qaytmagan
  if (meters(J, end) < 40 || gap(dirOf(J, end), want) < 35 || gap(dirOf(J, end), dirOf(J, along(route, best.i, 40, -1))) < 30) return null;
  const s = (x: LatLng) => Math.round(((dirOf(J, x) + 360) % 360) / 30) % 12;
  return { id: `o${Math.round(J.lat * 1e5).toString(36)}${Math.round(J.lng * 1e5).toString(36)}${s(a).toString(36)}${s(b).toString(36)}`, p: [a, J, b].map(r6) };
}
/** Mashina shu chorrahadan ilova aytgan tomonga o'tdimi */
export function tookTurn(pts: LatLng[], trail: Trail): boolean {
  const [a, J, b] = pts, near = (p: LatLng, from: number) => { let at = -1, bd = 14; for (let i = from; i < trail.length; i++) { const seg = i ? [trail[i - 1], trail[i]] : [trail[0], trail[0]], d = onPath(seg, p).m; if (d < bd) { bd = d; at = i; } } return at; };
  const far = (p: LatLng) => ({ lat: J.lat + (p.lat - J.lat) * 2.4, lng: J.lng + (p.lng - J.lng) * 2.4 }); // chorrahadan 36 m: yonma-yon ko'chalar adashmasin
  const i = near(a, 0); if (i < 0) return false;
  const j = near(J, i); if (j < 0) return false;
  return near(b, j) >= 0 && onPath(trail.slice(j - 1 < 0 ? 0 : j - 1), far(b)).m < 18;
}
/** Ikki nuqta orasida yurilgan tuproq yo'l: bo'lakning yarmi (kamida 15 m) o'tilsa, «o'tdi» hisoblanadi. `sum` chaqiruvlar orasida saqlanadi */
export function dirtPass(g: Graph, a: LatLng, b: LatLng, sum: Map<string, number>): string[] {
  const d = meters(a, b), out: string[] = [];
  if (d < 4 || d > 120) return out;
  const n = Math.ceil(d / 6), dir = dirOf(a, b);
  for (let i = 1; i <= n; i++) {
    const e = dirtAt(g, { lat: a.lat + ((b.lat - a.lat) * i) / n, lng: a.lng + ((b.lng - a.lng) * i) / n }, dir);
    if (!e) continue;
    const was = sum.get(e.key) ?? 0, need = Math.max(Math.min(15, e.len * 0.8), Math.min(e.len * 0.5, 150));
    sum.set(e.key, was + d / n);
    if (was < need && was + d / n >= need) out.push(e.key);
  }
  return out;
}
/** O'z yozuviga qo'shish va eskisini tozalash */
export function addYur(y: Yur | undefined, x: Omit<Yur, 'ts'>, now: number): Yur {
  const cut = <T,>(m: Record<string, T>, t: (v: T) => number, from: number, max: number) => Object.fromEntries(Object.entries(m).filter(([, v]) => t(v) > from).sort((a, b) => t(b[1]) - t(a[1])).slice(0, max));
  const old = now - KEEP * DAY;
  return { ts: now, m: cut({ ...y?.m, ...x.m }, (v) => v, now - 7 * DAY, 200), s: cut({ ...y?.s, ...x.s }, (v) => v.t, old, 60), t: cut({ ...y?.t, ...x.t }, (v) => v, old, 60) };
}
