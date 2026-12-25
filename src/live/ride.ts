// Safarning ikki uchi: yo'lovchi qayerda minadi, qayerda tushadi va qancha piyoda yuradi.
import { meters, route } from './geo';
import { boardStops, linePath } from './lines';
import { describe } from './mahallas';
import type { Direction, LatLng, Line, Place, VehicleType } from './types';
import { AT_ROAD, onPath, walkToPath, walkToStops, type WalkResult } from './walk';

/** Yo'lovchi chiqishi mumkin bo'lgan joy: bekat yoki yo'l bo'yidagi eng yaqin nuqta */
export interface Option { key: string; at: Place; w: WalkResult; road?: boolean; main?: boolean }
export interface Ends { pickup: Place; drop: Place; walk?: WalkResult; options?: Option[]; chosen?: string; liked?: boolean;
  /** Uydan olib ketish (yoki uygacha olib borish): yo'nalishdan ichkariga necha metr */
  doorM?: number }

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
 * Yo'lgacha 200 m gacha bo'lib, bekat 300 m dan uzoq bo'lsa — bekatga borish shart emas: ko'chasi yo'lga chiqqan joyda kutadi.
 * Bekat yo'l bo'yidan 120 m dan ko'proq uzoqlashtirsa yoki yo'lovchi yo'lda turgan bo'lsa — turgan joyidagi yo'l bo'yi.
 */
export const NEAR_ROAD = 200, FAR_STOP = 300;
export function pickOption(list: Option[], liked: (key: string) => { n: number; ts: number } | undefined): { o: Option; liked: boolean } | null {
  if (!list.length) return null;
  const by = [...list].sort((a, b) => a.w.m - b.w.m);
  const road = by.find((o) => o.road), stop = by.find((o) => !o.road);
  const base = !stop ? road! : !road ? stop : stop.w.m <= AT_ROAD ? stop : road.w.m <= AT_ROAD || (road.w.m <= NEAR_ROAD && stop.w.m > FAR_STOP) || stop.w.m > road.w.m + 120 ? road : stop;
  const max = Math.max(base.w.m * 1.2, base.w.m + 20);
  const own = by.filter((o) => liked(o.key) && o.w.m <= max).sort((a, b) => liked(b.key)!.n - liked(a.key)!.n || liked(b.key)!.ts - liked(a.key)!.ts)[0];
  if (own) return { o: own, liked: true };
  // Odat bo'lmasa, mahallaning asosiy bekati ustun
  return { o: (base.w.m > 30 && by.find((o) => o.main && o.w.m <= max)) || base, liked: false };
}

/** SHAHAR BEKATI: Damaslar shu yerda navbatda turadi. Shaharda undan 1 km gacha joyda turgan yo'lovchi yo'l chetida emas, bekatning o'zida minadi. */
export const CITY_NEAR = 1000;
export function autoPick(l: Line, dir: Direction, list: Option[], liked: (key: string) => { n: number; ts: number } | undefined): { o: Option; liked: boolean } | null {
  const c = dir === 'toMahalla' ? list.find((o) => o.key === stopKey(l.city) && o.w.m <= CITY_NEAR) : undefined;
  return c ? { o: c, liked: false } : pickOption(list, liked);
}
/** Yo'lovchi haqiqatda tushgan joy: yaqinida bekat bo'lsa, o'sha bekat */
export function alightStop(l: Line, p: LatLng): Place {
  const s = [...boardStops(l), l.city].map((x) => ({ x, m: meters(x, p) })).sort((a, b) => a.m - b.m)[0];
  return s && s.m < 300 ? clean(s.x) : { lat: p.lat, lng: p.lng, label: `${describe(p)}, yo‘l bo‘yi` };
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

export async function rideEnds(l: Line, dir: Direction, v: VehicleType, me: Place, dest: Place, habits: Habits = {}, want?: string | null, door = false): Promise<Ends> {
  // Shaharga ketayotganda ham yo'l bo'yidagi istalgan joyda tushsa bo'ladi
  const atCity = dir === 'toCity' && meters(dest, l.city) < 80;
  const dropAt = async () => (atCity ? l.city : pickOption(await boardOptions(l, 'toMahalla', dest), () => undefined)!.o.at);
  // Yengil avto («Birga») ham yo'nalish bo'ylab yuradi: yo'lovchi yo'lga chiqadi. door — haydovchi yo'ldan chiqib, uyidan oladi yoki uyigacha olib boradi.
  const inside = async (p: LatLng) => { const n = onPath((await linePath(l)).points, p); return n.m < 30 ? 0 : (await route(n.at, p)).meters; };
  if (v === 'yengil' && door && dir === 'toCity') return { pickup: me, drop: await dropAt(), doorM: await inside(me) };
  const list = await boardOptions(l, dir, me);
  const auto = autoPick(l, dir, list, (k) => habits[habitKey(l.id, dir, k)])!;
  const own = want ? list.find((o) => o.key === want) : undefined;
  const o = own ?? auto.o;
  const home = v === 'yengil' && door;
  const drop = home ? dest : await dropAt();
  return { ...(home ? { doorM: await inside(dest) } : {}), pickup: o.at, drop, walk: o.w, options: list, chosen: o.key, liked: !own && auto.liked };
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
  const byRoad = to.some((o) => o.road && o.w.m <= NEAR_ROAD) && !stops.some((o) => o.w.m <= FAR_STOP);
  return pickOption(stops.length && !byRoad ? stops : to, liked)?.o ?? null;
}

export const walkText = (m: number, sec: number) => (m <= AT_ROAD ? 'yo‘l bo‘yida' : `${Math.max(1, Math.round(sec / 60))} daqiqa piyoda`);
/** Haydovchi uchun: yo'lovchi yo'lga chiqdimi yoki yana qancha yuradi. */
export function onRoadText(o: { walk?: { m: number; sec: number }; ts: number }, now: number): string | null {
  if (!o.walk) return null;
  const left = o.walk.m <= AT_ROAD ? 0 : o.walk.sec - (now - o.ts) / 1000;
  return left <= 0 ? 'Yo‘l bo‘yida kutyapti' : `${Math.max(1, Math.ceil(left / 60))} daqiqada yo‘lga chiqadi`;
}
