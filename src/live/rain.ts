// YOMG'IR SO'ROG'I: ob-havo xizmati Urganchnigina biladi, odamlar esa o'z mahallasini. Haydovchi va yo'lovchi javoblari
// tekshirib, loy qayerda borligi aniqlanadi. Joy 2 km gacha yaxlitlanadi. Narxga ta'sir qilmaydi.
import { meters } from './geo';
import { mudSince } from './learn';
import type { Config, LatLng, RainRow, Weather, Yog } from './types';

const H = 3600_000, AREA = 9000;
export const LEVELS = ['Juda past', 'Past', 'O‘rtacha', 'Kuchli', 'Juda kuchli'];
/** Yomg'ir kuchiga qarab, tingandan keyin yo'l necha soat loy bo'ladi. Juda past yomg'ir loy qilmaydi */
const LAST = [0, 0, 12, 24, 36, 48];
const RAINY = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
export const rainNow = (w: Weather | null, now: number) => !!w && now - w.ts < 2 * H && (RAINY(w.code) || w.mm > 0);

interface Say extends LatLng { who: string; t: number; l: number }
export const saysOf = (all: Record<string, Yog>, now: number): Say[] => Object.entries(all).flatMap(([who, y]) => (y.r ?? []).filter((r) => Array.isArray(r) && now - r[0] < 50 * H && r[0] < now + 600_000).map(([t, l, lat, lng]) => ({ who, t, l, lat, lng })));
/** Shu vaqt atrofida shu joydagi javoblar: har odamning oxirgisi */
const around = (l: Say[], p: LatLng, from: number, to: number) => { const m = new Map<string, Say>(); for (const s of l) if (s.t >= from && s.t <= to && meters(s, p) < AREA && (m.get(s.who)?.t ?? 0) <= s.t) m.set(s.who, s); return [...m.values()]; };
const mid = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) / 2)];

/** Shu joyda loy qachondan beri (0 — loy yo'q). Kamida ikki kishi aytsa (xizmat ham yog'yapti desa, bittasi yetadi) ishoniladi */
export function mudAtPlace(p: LatLng, w: Weather | null, c: Pick<Config, 'mud' | 'mudAt'>, says: Say[], now: number): number {
  let base = mudSince(w, c, now);
  if (c.mud === 'on' || c.mud === 'off') return base;
  if (base) { // xizmat yog'di deyapti, lekin shu yerdagilar «yo'q» deyapti
    const l = around(says, p, base - 2 * H, base + H), no = l.filter((s) => !s.l).length;
    if (no >= 2 && no > (l.length - no) * 2) base = 0;
  }
  const k = !w || now - w.ts > 6 * H ? 1 : w.temp < -3 ? 0 : w.temp > 26 ? 0.4 : 1;
  let last = base;
  for (const s of says) {
    if (s.l < 2 || s.t <= last || meters(s, p) >= AREA) continue;
    const l = around(says, p, s.t - H, s.t), yes = l.filter((x) => x.l > 0), need = w && Math.abs(w.ts - s.t) < 2 * H && rainNow(w, w.ts) ? 1 : 2;
    if (yes.length >= need && yes.length > l.length - yes.length && now - s.t < LAST[mid(yes.map((x) => x.l))] * H * k) last = s.t;
  }
  return last;
}
/** So'rash kerakmi: xizmat yog'yapti yoki yog'ishi mumkin desa, yoki yaqinda birov «ha» degan bo'lsa. Javob yetarli bo'lsa, boshqalar bezovta qilinmaydi */
export function askRain(p: LatLng, w: Weather | null, says: Say[], me: string, now: number): boolean {
  const mine = says.filter((s) => s.who === me).sort((a, b) => b.t - a.t)[0];
  if (mine && now - mine.t < (mine.l ? 90 : 180) * 60_000) return false;
  const l = around(says, p, now - 45 * 60_000, now);
  if (l.length >= 6) return false;
  return rainNow(w, now) || (!!w && now - w.ts < 2 * H && (w.may ?? 0) >= 40) || l.some((s) => s.l > 0) || !!(mine?.l && now - mine.t < 6 * H);
}
export function addYog(y: Yog | undefined, l: number, p: LatLng, now: number): Yog {
  const r = (n: number) => Math.round(n * 50) / 50; // ~2 km
  return { ts: now, r: [[now, l, r(p.lat), r(p.lng)] as RainRow, ...(y?.r ?? [])].filter((x) => now - x[0] < 50 * H).slice(0, 12) };
}
/** Oxirgi ikki soat bo'yicha admin uchun qisqacha */
export function rainSum(says: Say[], now: number): { yes: number; no: number; level: number } {
  const m = new Map<string, Say>(); for (const s of says) if (now - s.t < 2 * H && (m.get(s.who)?.t ?? 0) <= s.t) m.set(s.who, s);
  const l = [...m.values()], yes = l.filter((s) => s.l > 0);
  return { yes: yes.length, no: l.length - yes.length, level: yes.length ? mid(yes.map((s) => s.l)) : 0 };
}
/** Xarita katakchalari (~5 km): loy qayerda borligi. Kaliti marshrut keshini yangilash uchun ham ishlatiladi */
export const cell = (p: LatLng) => `${Math.round(p.lat / 0.05)},${Math.round(p.lng / 0.05)}`;
const cellAt = (k: string): LatLng => { const [a, b] = k.split(',').map(Number); return { lat: a * 0.05, lng: b * 0.05 }; };
export interface MudMap { base: number; own: Record<string, number>; last: number }
export function mudMap(w: Weather | null, c: Pick<Config, 'mud' | 'mudAt'>, says: Say[], now: number): MudMap {
  const base = mudSince(w, c, now), own: Record<string, number> = {};
  for (const s of says) { const [a, b] = cell(s).split(',').map(Number); for (let x = -2; x <= 2; x++) for (let y = -3; y <= 3; y++) { const k = `${a + x},${b + y}`; own[k] ??= mudAtPlace(cellAt(k), w, c, says, now); } }
  for (const k of Object.keys(own)) if (own[k] === base) delete own[k];
  return { base, own, last: Math.max(base, 0, ...Object.values(own)) };
}
export const sinceAt = (m: MudMap, p: LatLng) => m.own[cell(p)] ?? m.base;
