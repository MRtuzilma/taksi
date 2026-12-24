// Safarning ikki uchi: yo'lovchi qayerda minadi, qayerda tushadi va qancha piyoda yuradi.
import { meters } from './geo';
import { boardStops, linePath } from './lines';
import { describe } from './mahallas';
import type { Direction, LatLng, Line, Place, VehicleType } from './types';
import { AT_ROAD, walkToPath, walkToStops, type WalkResult } from './walk';

/** Yo'lovchi chiqishi mumkin bo'lgan joy: bekat yoki yo'l bo'yidagi eng yaqin nuqta */
export interface Option { key: string; at: Place; w: WalkResult; road?: boolean; main?: boolean }
export interface Ends { pickup: Place; drop: Place; walk?: WalkResult; options?: Option[]; chosen?: string; liked?: boolean }

/** Yo'lovchi ilgari o'zi tanlagan bekatlar: necha marta va oxirgi marta qachon */
export type Habits = Record<string, { n: number; ts: number }>;
export const ROAD = 'road';
export const stopKey = (p: LatLng) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
export const habitKey = (lineId: string, dir: Direction, key: string) => `${lineId}|${dir}|${key}`;
export function learn(h: Habits, k: string, ts: number): Habits {
  const n = { ...h, [k]: { n: (h[k]?.n ?? 0) + 1, ts } };
  return Object.fromEntries(Object.entries(n).sort((a, b) => b[1].ts - a[1].ts).slice(0, 60));
}

/**
 * Qaysi bekatga chiqadi: avval eng yaqin bekat. Ilgari o'zi tanlagan bekati undan ko'pi bilan 20 % (kamida 20 m) uzoq bo'lsa — o'sha.
 * Bekat yo'l bo'yidan 400 m dan ko'proq uzoqlashtirsa yoki yo'lovchi yo'lda turgan bo'lsa — turgan joyidagi yo'l bo'yi.
 */
export function pickOption(list: Option[], liked: (key: string) => { n: number; ts: number } | undefined): { o: Option; liked: boolean } | null {
  if (!list.length) return null;
  const by = [...list].sort((a, b) => a.w.m - b.w.m);
  const road = by.find((o) => o.road), stop = by.find((o) => !o.road);
  const base = !stop ? road! : !road ? stop : stop.w.m <= AT_ROAD ? stop : road.w.m <= AT_ROAD || stop.w.m > road.w.m + 400 ? road : stop;
  const max = Math.max(base.w.m * 1.2, base.w.m + 20);
  const own = by.filter((o) => liked(o.key) && o.w.m <= max).sort((a, b) => liked(b.key)!.n - liked(a.key)!.n || liked(b.key)!.ts - liked(a.key)!.ts)[0];
  if (own) return { o: own, liked: true };
  // Odat bo'lmasa, mahallaning asosiy bekati ustun
  return { o: (base.w.m > 30 && by.find((o) => o.main && o.w.m <= max)) || base, liked: false };
}

/** Yo'nalishdagi chiqish joylari, yaqindan uzoqqa. Damas yo'nalishdan chiqmaydi: yo'lovchi piyoda chiqadi. */
export async function boardOptions(l: Line, dir: Direction, p: LatLng, fixed?: Place): Promise<Option[]> {
  const path = (await linePath(l)).points;
  const stops: (Place & { main?: boolean })[] = [...boardStops(l), ...(dir === 'toMahalla' ? [l.city] : [])];
  if (fixed && !stops.some((s) => stopKey(s) === stopKey(fixed))) stops.push(fixed); // buyurtmadagi joy (yo'l bo'yi)
  const [ws, road] = await Promise.all([walkToStops(p, stops), walkToPath(p, path)]);
  const out: Option[] = stops.map((s, i) => ({ key: stopKey(s), at: clean(s), w: ws[i], main: s.main }));
  if (road && !stops.some((s) => meters(s, road.at) < 60)) out.push({ key: ROAD, at: { ...road.at, label: `${describe(road.at)}, yo‘l bo‘yi` }, w: road, road: true });
  return out.sort((a, b) => a.w.m - b.w.m);
}
const clean = (p: Place): Place => ({ lat: p.lat, lng: p.lng, label: p.label });

export async function rideEnds(l: Line, dir: Direction, v: VehicleType, me: Place, dest: Place, habits: Habits = {}, want?: string | null): Promise<Ends> {
  // Shaharga ketayotganda ham yo'l bo'yidagi istalgan joyda tushsa bo'ladi
  const atCity = dir === 'toCity' && meters(dest, l.city) < 80;
  const dropAt = async () => (atCity ? l.city : pickOption(await boardOptions(l, 'toMahalla', dest), () => undefined)!.o.at);
  if (v === 'yengil') return { pickup: me, drop: dir === 'toCity' ? await dropAt() : dest };
  const list = await boardOptions(l, dir, me);
  const auto = pickOption(list, (k) => habits[habitKey(l.id, dir, k)])!;
  const own = want ? list.find((o) => o.key === want) : undefined;
  const o = own ?? auto.o;
  const drop = await dropAt();
  return { pickup: o.at, drop, walk: o.w, options: list, chosen: o.key, liked: !own && auto.liked };
}

/** Yo'lovchi yurayotgandagi o'lchov: har bir bekatgacha qolgan piyoda masofa */
export interface Step { t: number; p: LatLng; m: Record<string, number>; air: Record<string, number> }
export const stepOf = (t: number, p: LatLng, list: Option[]): Step => ({ t, p, m: Object.fromEntries(list.map((o) => [o.key, o.w.m])), air: Object.fromEntries(list.map((o) => [o.key, meters(p, o.at)])) });
/**
 * BOSHQA TOMONGA KETYAPTIMI: 6 soniyadan ko'p (odatda 8-10) davomida tanlangan bekatdan uzoqlashib, boshqasiga yaqinlashsa — o'sha bekat.
 * Ko'cha bo'yicha masofa bilan birga to'g'ri masofa ham qaraladi: odam xaritada yo'q yo'lakdan yurayotgan bo'lishi mumkin.
 * GPS sakrashi adashtirmasligi uchun kamida 10 m siljish va o'lchovlarning to'rtdan uchi bir tomonga bo'lishi kerak.
 */
export function turnTo(steps: Step[], cur: string, list: Option[], liked: (key: string) => { n: number; ts: number } | undefined): Option | null {
  return turn(steps, cur, list, liked, 'm') ?? turn(steps, cur, list, liked, 'air');
}
function turn(steps: Step[], cur: string, list: Option[], liked: (key: string) => { n: number; ts: number } | undefined, by: 'm' | 'air'): Option | null {
  const end = steps[steps.length - 1];
  const w = steps.filter((s) => end.t - s.t <= 30_000 && s[by][cur] != null);
  if (w.length < 4) return null;
  let i = 0;
  w.forEach((s, k) => { if (s[by][cur] <= w[i][by][cur]) i = k; });
  const a = w.slice(i), from = a[0];
  if (a.length < 4 || end.t - from.t < 6000 || end[by][cur] - from[by][cur] < 10 || meters(from.p, end.p) < 10) return null;
  // To'g'ri masofa uzoqlashsa ham, ko'cha bo'yicha yaqinlashayotgan bo'lsa — aylanma yo'ldan boryapti
  if (by === 'air' && end.m[cur] < from.m[cur] - 5) return null;
  const up = a.slice(1).filter((s, k) => s[by][cur] > a[k][by][cur]).length;
  if (up < (a.length - 1) * 0.75) return null;
  const to = list.filter((o) => o.key !== cur && o.w.m < 3000 && from[by][o.key] != null && from[by][o.key] - end[by][o.key] >= 8);
  const stops = to.filter((o) => !o.road);
  return pickOption(stops.length ? stops : to, liked)?.o ?? null;
}

export const walkText = (m: number, sec: number) => (m <= AT_ROAD ? 'yo‘l bo‘yida' : `${Math.max(1, Math.round(sec / 60))} daqiqa piyoda`);
/** Haydovchi uchun: yo'lovchi yo'lga chiqdimi yoki yana qancha yuradi. */
export function onRoadText(o: { walk?: { m: number; sec: number }; ts: number }, now: number): string | null {
  if (!o.walk) return null;
  const left = o.walk.m <= AT_ROAD ? 0 : o.walk.sec - (now - o.ts) / 1000;
  return left <= 0 ? 'Yo‘l bo‘yida kutyapti' : `${Math.max(1, Math.ceil(left / 60))} daqiqada yo‘lga chiqadi`;
}
