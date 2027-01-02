// RAQAMLI YO'NALISHLAR: bekatlar tartibi, eng yaqin yo'nalish va bekat, yo'nalish bo'ylab marshrut.
import { meters, route, type RouteResult } from './geo';
import { roadVersion } from './offlineRouter';
import { MAHALLAS } from './mahallas';
import { onPath, pathLength } from './walk';
import { pointAt } from './geo';
import type { Direction, LatLng, Line, Loop, Place, Sides, Zone } from './types';
import { edgeM, inside, zoneOf } from './zone';

export const lineTitle = (l: Line) => `${l.no}-yo‘nalish, ${l.name}`;

/** Yo'nalish yo'lining tayanch nuqtalari. Bekatlar bu yerga kirmaydi: ular yo'l yonida belgi xolos. */
export const wayOf = (l: Line): LatLng[] => (l.way?.length ? l.way : l.stops.slice(0, 1));

/** Borib, o'sha yo'ldan qaytib kelgan "shoxcha"larni olib tashlaydi. */
export function unspur(points: LatLng[]): LatLng[] {
  const out: LatLng[] = [];
  for (const p of points) {
    if (out.length && meters(out[out.length - 1], p) < 1) continue;
    while (out.length > 1 && meters(out[out.length - 2], p) < 3) out.pop();
    if (!out.length || meters(out[out.length - 1], p) >= 1) out.push(p);
  }
  return out;
}

const cache = new Map<string, Promise<RouteResult>>();
const ready = new Map<string, LatLng[]>();
const keyOf = (l: Line) => roadVersion + ':' + [...wayOf(l), l.city].map((s) => `${s.lat},${s.lng}`).join('|');
/** Yo'nalishning to'liq yo'li, mahalladan shaharga qarab. Bir marta hisoblanadi. */
export const linePath = (l: Line): Promise<RouteResult> => pathOf(l, false);
/** Shahardan qaytish yo'li (yo'l boshi — shahar): o'rtasi ajratilgan va bir tomonlama yo'llarda boshqa tomondan yuriladi */
async function wayBack(l: Line, at?: LatLng | null, sd?: Sides): Promise<{ points: LatLng[]; meters: number; seconds: number; byRoad: boolean }> {
  const go = await pathOf(l, false), b = await pathOf(l, true);
  // Juda aylanma chiqsa (xaritada xato bo'lishi mumkin), borgan yo'lidan qaytadi
  const r = b.meters > 0 && b.meters < go.meters * 1.2 + 500 ? b : { ...go, points: [...go.points].reverse() };
  if (!l.loops?.length) return r;
  const points = [...bend(l, [...r.points].reverse(), 'toMahalla', at, undefined, sd)].reverse(), m = pathLength(points);
  return { ...r, points, meters: m, seconds: r.meters ? (r.seconds * m) / r.meters : 0 };
}

// AYLANMA YO'L: borishda bir ko'chadan, qaytishda boshqasidan yuriladigan joylar
/** Yo'lning bir bo'lagini ikkinchi yo'lga almashtiradi (ikkalasi ham shaharga qarab chizilgan) */
function splice(path: LatLng[], pts: LatLng[]): LatLng[] {
  if (pts.length < 2 || path.length < 2) return path;
  const a = onPath(path, pts[0]), b = onPath(path, pts[pts.length - 1]);
  return a.done >= b.done || a.m > 120 || b.m > 120 ? path : [...path.slice(0, a.i + 1), ...pts, ...path.slice(b.i + 1)];
}
/** Mashina (yoki odam) aylanma yo'lning odatdagidan boshqa tomonida: shu aylanmalar raqami. max — ko'pi bilan shuncha metr narida */
export function sidesAt(l: Line, path: LatLng[], dir: Direction | undefined, at: LatLng | null | undefined, max = 40): string[] {
  return !at ? [] : (l.loops ?? []).filter((x) => {
    const alt = onPath(x.pts, at).m, main = onPath(path, at).m, [mine, other] = x.dir === dir ? [alt, main] : [main, alt];
    return other < max && other < mine - 25;
  }).map((x) => x.id);
}
/** Shu tomonga yuriladigan yo'l (shaharga qarab chizilgan). at berilsa: mashina boshqa tomondan ketayotgan bo'lsa, yo'l ham o'sha tomondan o'tadi */
export function bend(l: Line, path: LatLng[], dir: Direction | undefined, at?: LatLng | null, max?: number, sd?: Sides): LatLng[] {
  if (!l.loops?.length) return path;
  const flip = sidesAt(l, path, dir, at, max);
  return l.loops.filter((x) => (sd?.[x.id] != null ? sd[x.id] === 1 : (x.dir === dir) !== flip.includes(x.id))).reduce((p, x) => splice(p, x.pts), path);
}
export const lineWay = async (l: Line, dir?: Direction, at?: LatLng | null, max?: number, sd?: Sides): Promise<LatLng[]> => bend(l, (await linePath(l)).points, dir, at, max, sd);

// YO'L IKKIGA AJRALGAN JOY: yo'lovchi o'ziga yaqin shoxiga chiqadi, mashina yo'lovchisi bor (bo'lmasa, ko'proq odam chaqirayotgan) shoxidan yuradi.
// Admin tanlagan tomon («borishda», «qaytishda») hech kim bo'lmagandagina ishlaydi.
/** Ikki yo'lovchi yoki haydovchi va yo'lovchi boshqa-boshqa shoxda: bitta mashina ikkalasini ololmaydi */
export const sideClash = (a?: Sides, b?: Sides) => !!a && !!b && Object.keys(a).some((k) => b[k] != null && b[k] !== a[k]);
/** Aylanmaning ikki shoxi (shaharga qarab chizilgan): [asosiy, qo'shimcha] */
export const branches = (path: LatLng[], x: Loop): [LatLng[], LatLng[]] => [cut(path, x.pts), x.pts];
const legal = new Map<string, Promise<boolean>>();
/** Shu shoxdan shu tomonga yursa bo'ladimi: bir tomonlama ko'chaga qarshi yurilmaydi */
export function canGo(path: LatLng[], x: Loop, side: 0 | 1, dir: Direction): Promise<boolean> {
  const b = branches(path, x)[side], k = `${roadVersion}|${x.id}|${side}|${dir}|${b.length}|${b[0]?.lat},${b[b.length - 1]?.lng}`;
  let r = legal.get(k);
  if (!r) legal.set(k, r = (async () => {
    const L = pathLength(b), pts = dir === 'toCity' ? b : [...b].reverse(); if (L < 60) return false;
    // Shox bo'laklab tekshiriladi: uzunroq shoxda eng qisqa yo'l boshqa shoxdan o'tib ketadi, bu esa yurib bo'lmaydi degani emas
    const e = Math.min(40, L * 0.15), n = Math.max(1, Math.round((L - 2 * e) / 250)), at = Array.from({ length: n + 1 }, (_, i) => pointAt(pts, e + ((L - 2 * e) * i) / n));
    const qs = await Promise.all(at.slice(1).map((t, i) => route(at[i], t, undefined, { plain: true }))), step = (L - 2 * e) / n;
    return qs.every((q, i) => q.byRoad && q.meters < step * 1.3 + 60 && onPath(q.points, pointAt(pts, e + step * (i + 0.5))).m < 60);
  })());
  return r;
}
/** Shu joy ajralgan yo'lning qaysi shoxlari yonida: masofalari bilan. Umumiy yo'lga yaqin bo'lsa, ro'yxatga kirmaydi */
export function forksNear(l: Line, path: LatLng[], p: LatLng): { x: Loop; main: LatLng[]; m: [number, number] }[] {
  return (l.loops ?? []).flatMap((x) => {
    const [main, alt] = branches(path, x); if (main.length < 2 || alt.length < 2) return [];
    const m: [number, number] = [onPath(main, p).m, onPath(alt, p).m], a = onPath(path, x.pts[0]), b = onPath(path, x.pts[x.pts.length - 1]), out = [[...path.slice(0, a.i + 1), a.at], [b.at, ...path.slice(b.i + 1)]].map((s) => (s.length > 1 ? onPath(s, p).m : Infinity));
    return Math.min(...m) < 4000 && Math.min(...m) < Math.min(...out) - 5 ? [{ x, main, m }] : [];
  });
}
type Rider = { sd?: Sides; pickup?: LatLng; drop?: LatLng };
/** Yo'lovchining shoxi: buyurtmada yozilgani, bo'lmasa (oldindan band qilingan) minish yoki tushish joyi qaysi shox yonida ekani */
const sideOf = (o: Rider, x: Loop, main: LatLng[]): 0 | 1 | undefined => {
  if (o.sd?.[x.id] != null) return o.sd[x.id];
  for (const p of [o.pickup, o.drop]) if (p) { const m = [onPath(main, p).m, onPath(x.pts, p).m]; if (Math.min(...m) < 120 && Math.abs(m[0] - m[1]) > 25) return m[1] < m[0] ? 1 : 0; }
};
/** HAYDOVCHI REJASI. all — hamma ajralgan joyda qaysi shoxdan yuradi, fixed — aniq bo'lganlari (boshqa shoxdagi yo'lovchi endi berilmaydi), n — ko'pchilik tufayli tanlangan shoxda necha kishi kutyapti */
export function planSides(l: Line, path: LatLng[], dir: Direction, pos: LatLng | null, jobs: Rider[], waiting: (Rider & { seats: number })[]): { all: Sides; fixed: Sides; n: Record<string, number> } {
  const all: Sides = {}, fixed: Sides = {}, n: Record<string, number> = {}, at = pos ? onPath(path, pos) : null;
  for (const x of l.loops ?? []) {
    const own: 0 | 1 = x.dir === dir ? 1 : 0; all[x.id] = own;
    const [main, alt] = branches(path, x); if (main.length < 2) continue;
    const a = onPath(path, x.pts[0]).done, b = onPath(path, x.pts[x.pts.length - 1]).done;
    if (pos) {
      const m = [onPath(main, pos).m, onPath(alt, pos).m];
      if (Math.min(...m) < 40 && Math.abs(m[0] - m[1]) > 25) { all[x.id] = fixed[x.id] = m[1] < m[0] ? 1 : 0; continue; }
      if (at!.m < 400 && (dir === 'toCity' ? at!.done > b - 10 : at!.done < a + 10)) continue; // o'tib bo'lgan
    }
    const j = jobs.map((o) => sideOf(o, x, main)).find((s) => s != null);
    if (j != null) { all[x.id] = fixed[x.id] = j; continue; }
    const w = [0, 1].map((s) => waiting.reduce((q, o) => q + (sideOf(o, x, main) === s ? o.seats : 0), 0));
    // Ko'pchilik kutayotgan shox e'lon qilinadi: bitta odam taklifi oldinroq kelib, mashinani kamchilik tomonga burib yubormasin
    if (w[0] !== w[1]) { all[x.id] = fixed[x.id] = w[1] > w[0] ? 1 : 0; n[x.id] = Math.max(...w); }
  }
  return { all, fixed, n };
}
/** Xaritaga: shu tomonning yo'li to'liq, aylanmaning ikkinchi tomoni xiraroq */
export function lineNet<T extends object>(l: Line, path: LatLng[], dir: Direction | undefined, look: T, at?: LatLng | null, sd?: Sides): ({ id: string; pts: LatLng[] } & T)[] {
  const main = bend(l, path, dir, at, undefined, sd), same = (x: Loop) => onPath(main, x.pts[Math.floor(x.pts.length / 2)]).m < 3;
  return [{ ...look, id: l.id, pts: main }, ...(l.loops ?? []).flatMap((x) => {
    const pts = same(x) ? cut(path, x.pts) : x.pts;
    return pts.length > 1 ? [{ ...look, id: `${l.id}~${x.id}`, pts, no: undefined, dim: true }] : [];
  })];
}
/** Asosiy yo'lning aylanma bilan almashadigan bo'lagi */
function cut(path: LatLng[], pts: LatLng[]): LatLng[] {
  const a = onPath(path, pts[0]), b = onPath(path, pts[pts.length - 1]);
  return a.done < b.done ? slice(path, a, b) : [];
}
/**
 * ADMIN ikkinchi yo'lni bosdi: asosiy yo'ldan qayerda ajralib, qayerda qo'shilishi o'zi topiladi.
 * Bosilgan joydan ikki tomonga tobora kengroq qarab, shu joydan o'tadigan eng qisqa aylanma olinadi.
 */
export async function makeLoop(path: LatLng[], via: LatLng[], dir: Direction, go: typeof route = route): Promise<{ pts: LatLng[]; dir: Direction } | null> {
  const len = pathLength(path), on = via.map((v) => ({ v, d: onPath(path, v).done })).sort((a, b) => a.d - b.d), lo = on[0].d, hi = on[on.length - 1].d;
  for (const w of [150, 300, 600, 1000, 1600, 2500, 4000]) {
    const a = pointAt(path, Math.max(0, lo - w)), b = pointAt(path, Math.min(len, hi + w));
    for (const d of [dir, dir === 'toCity' ? 'toMahalla' : 'toCity'] as Direction[]) { // bir tomonlama ko'cha bo'lsa, ikkinchi tomon ham sinaladi
      const seq = [a, ...on.map((x) => x.v), b]; if (d === 'toMahalla') seq.reverse();
      let raw: LatLng[] = [];
      for (let i = 1; i < seq.length; i++) { const r = await go(seq[i - 1], seq[i]); if (!r.byRoad) { raw = []; break; } raw.push(...r.points.slice(i > 1 && r.points.length > 3 ? 1 : 0, i < seq.length - 1 && r.points.length > 3 ? -1 : undefined)); }
      let p = unspur(raw); if (d === 'toMahalla') p = [...p].reverse();
      if (p.length < 2 || via.some((v) => onPath(p, v).m > 35)) continue;
      const near = p.map((x) => onPath(path, x)), i0 = near.findIndex((n) => n.m > 10), i1 = near.length - 1 - [...near].reverse().findIndex((n) => n.m > 10);
      if (i0 < 0) continue;
      const s = near[Math.max(0, i0 - 1)], e = near[Math.min(near.length - 1, i1 + 1)];
      if (e.done - s.done < 20) continue;
      const pts = [s.at, ...p.slice(i0, i1 + 1), e.at].map((x) => ({ lat: Math.round(x.lat * 1e5) / 1e5, lng: Math.round(x.lng * 1e5) / 1e5 }));
      // Kirib-chiqish (boshi berk yoki ikki qatorli ko'cha) aylanma emas: uzunligi oralig'iga mos bo'lishi kerak
      if (pathLength(pts) < (e.done - s.done) * 2.5 + 300) return { pts, dir: d };
    }
  }
  return null;
}
function pathOf(l: Line, back: boolean): Promise<RouteResult> {
  const k = keyOf(l) + (back ? '<' : '');
  let r = cache.get(k);
  if (!r) {
    r = (async () => {
      const go = [...wayOf(l), l.city], pts = back ? go.reverse() : go, out: RouteResult = { points: [], meters: 0, seconds: 0, byRoad: true };
      for (let i = 1; i < pts.length; i++) {
        const x = await route(pts[i - 1], pts[i], undefined, { plain: true });
        out.points.push(...x.points.slice(i > 1 && x.points.length > 3 ? 1 : 0, i < pts.length - 1 && x.points.length > 3 ? -1 : undefined)); // oraliq nuqta yo'l chetida bo'lsa, unga kirib chiqilmaydi
        out.meters += x.meters; out.seconds += x.seconds; out.byRoad &&= x.byRoad;
      }
      out.points = unspur(out.points);
      const m = pathLength(out.points);
      out.seconds *= out.meters ? m / out.meters : 1;
      out.meters = m;
      if (out.points.length > 1 && !back) ready.set(k, out.points);
      return out;
    })();
    cache.set(k, r);
  }
  return r;
}
/** Hisoblangan yo'l; hali tayyor bo'lmasa, bekatlar orasidagi to'g'ri chiziq. */
const shape = (l: Line): LatLng[] => ready.get(keyOf(l)) ?? ready.get(keyOf(l).replace(/^\d+/, String(roadVersion - 1))) ?? (l.stops.length ? [...l.stops, l.city] : [...wayOf(l), l.city]);

/** Bekatning yo'nalish chizig'idan uzoqligi shundan oshmasin */
export const STOP_MAX = 150;
/** Yo'lovchi chiqishi mumkin bo'lgan hamma bekatlar (admin va haydovchilar belgilagani, mahallalarning asosiy bekatlari), mahalladan shaharga qarab. */
export function boardStops(l: Line, dir?: Direction, sd?: Sides): (Place & { main?: boolean })[] {
  const path = shape(l);
  // Aylanma yo'lda: shu tomonga ketayotgan mashina o'tmaydigan bekat ko'rsatilmaydi
  const mine = dir && l.loops?.length ? bend(l, path, dir, undefined, undefined, sd) : null, passes = (p: LatLng) => !mine || onPath(mine, p).m <= STOP_MAX || lineDistance(l, p) > STOP_MAX;
  const all = [...l.stops, ...(l.extra ?? []).filter((p) => !p.main || onPath(path, p).m <= STOP_MAX).map((p) => ({ lat: p.lat, lng: p.lng, label: p.label, main: p.main }))].filter(passes);
  return all.filter((p, i) => !all.some((q, k) => k !== i && (q as { main?: boolean }).main && !(p as { main?: boolean }).main && meters(p, q) < 40)) // asosiy bekat ustidagi oddiysi takrorlanmasin
    .map((p, i) => ({ p, d: onPath(path, p).done + i * 1e-6 })).sort((a, b) => a.d - b.d).map((x) => x.p);
}
/** Bekatni yo'l chetiga tekislaydi. Yo'ldan uzoq bo'lsa null. */
export function snapStop(path: LatLng[], p: LatLng, max = STOP_MAX): LatLng | null {
  const n = onPath(path, p);
  return n.m > max ? null : { lat: Math.round(n.at.lat * 1e5) / 1e5, lng: Math.round(n.at.lng * 1e5) / 1e5 };
}
/** Yangi tayanch nuqta yurish tartibida o'z o'rniga qo'yiladi: yo'l boshidan narida bo'lsa — yangi boshi. */
export function addWay(way: LatLng[], path: LatLng[], p: LatLng): LatLng[] {
  if (!way.length || path.length < 2) return [...way, p];
  const n = onPath(path, p);
  if (n.done < 1 && n.m > 30) return [p, ...way];
  const i = way.filter((w) => onPath(path, w).done <= n.done).length;
  return [...way.slice(0, Math.max(1, i)), p, ...way.slice(Math.max(1, i))];
}

export function nearestIndex(list: LatLng[], p: LatLng): number {
  let b = 0;
  list.forEach((s, i) => { if (meters(s, p) < meters(list[b], p)) b = i; });
  return b;
}
export const nearestStop = (l: Line, p: LatLng): Place => l.stops[nearestIndex(l.stops, p)];

/** Yo'nalish yo'li va joy orasidagi masofa. */
export const lineDistance = (l: Line, p: LatLng) => (l.stops.length ? Math.min(onPath(shape(l), p).m, ...(l.loops ?? []).map((x) => onPath(x.pts, p).m)) : Infinity);

/** Yo'nalishlar: avval o'z mahallasi biriktirilganlari, keyin joyga yaqinlari. */
export function linesNear(lines: Line[], p: LatLng | null, mfy?: number): { line: Line; m: number; mine: boolean }[] {
  return lines.filter((l) => l.stops.length)
    .map((line) => ({ line, m: p ? lineDistance(line, p) : 0, mine: !!mfy && !!line.mfy?.includes(mfy) }))
    .sort((a, b) => Number(b.mine) - Number(a.mine) || a.m - b.m || a.line.no - b.line.no);
}
/** Yo'nalish chegarasi, admin o'zgartirmagan bo'lsa (metr) */
export const REACH = 1000;
/** Ekranda bir vaqtda ko'pi bilan shuncha yo'nalish ko'rsatiladi */
export const LINES_MAX = 3;
/** Bir-biridan yaxshi farqlanadigan ranglar: yo'nalish raqami bo'yicha beriladi */
export const LINE_COLORS = ['#00897D', '#D4574E', '#4A6BC8', '#8A5DB8', '#B8701F', '#3D8556', '#B84A7E', '#7A5C42', '#4A5A9E', '#71802A', '#9E443D', '#536168'];
/** v0.17 gacha saqlangan to'q ranglar: o'rniga yangi yumshoq rang ko'rsatiladi */
const OLD_COLORS = ['#1E6BFF', '#D91E48', '#15803D', '#9333EA', '#D9480F', '#0E7490', '#BE185D', '#7A4B0C', '#3730A3', '#4D7C0F', '#991B1B', '#475569'];
export const lineColor = (l: { no: number; color?: string }) => {
  const old = l.color ? OLD_COLORS.indexOf(l.color.toUpperCase()) : -1;
  return old >= 0 ? LINE_COLORS[old] : l.color ?? LINE_COLORS[(Math.max(1, l.no) - 1) % LINE_COLORS.length];
};
/** Mahalladan (yoki belgilangan joydan) o'tadigan hamma yo'nalishlar */
export const linesHere = (list: ReturnType<typeof linesNear>) => list.filter((x) => x.mine || x.m < (x.line.reach ?? REACH));

/** Bitta yo'ldan o'tadigan yo'nalishlar ustma-ust tushmasin: har biriga alohida qator (0, 1, -1, 2, …) beriladi. */
export function lanes(list: LatLng[][]): number[] {
  const share = (a: LatLng[], b: LatLng[]) => { const step = Math.max(1, Math.floor(a.length / 40)); let n = 0, hit = 0; for (let i = 0; i < a.length; i += step) { n++; if (onPath(b, a[i]).m < 40) hit++; } return hit >= Math.max(2, n * 0.06); };
  const out: number[] = [];
  list.forEach((a, i) => {
    const used = new Set(out.filter((_, k) => share(a, list[k]) || share(list[k], a)));
    out[i] = [0, 1, -1, 2, -2, 3, -3].find((x) => !used.has(x)) ?? 0;
  });
  return out;
}

/** Bekatlarni o'zi qo'yadi: yo'l boshi va yo'l yonidagi qishloq, mahallalar yonida. Orasi kamida 800 m. */
export function autoStops(path: LatLng[], places: { name: string; lat: number; lng: number }[], startName: string): Place[] {
  if (path.length < 2) return [];
  const len = pathLength(path), name = (n: string) => `${n.replace(/ (MFY|QFY|SHFY|FY)$/, '')} bekati`;
  const near = places.map((p) => ({ p, on: onPath(path, p) })).filter((x) => x.on.m < 600 && x.on.done > 800 && x.on.done < len - 800).sort((a, b) => a.on.m - b.on.m);
  const got: { d: number; s: Place }[] = [{ d: 0, s: { ...path[0], label: startName } }];
  for (const { p, on } of near) if (got.length < 14 && got.every((g) => Math.abs(g.d - on.done) > 800 && g.s.label !== name(p.name))) got.push({ d: on.done, s: { lat: Math.round(on.at.lat * 1e5) / 1e5, lng: Math.round(on.at.lng * 1e5) / 1e5, label: name(p.name) } });
  return got.sort((a, b) => a.d - b.d).map((x) => x.s);
}

/** Yo'lning bir bo'lagi: a dan b gacha (yo'l boshidan metrda) */
function slice(path: LatLng[], a: ReturnType<typeof onPath>, b: ReturnType<typeof onPath>): LatLng[] {
  return [a.at, ...path.slice(a.i + 1, b.i + 1), b.at];
}
/** Yo'nalish bo'ylab marshrut: yo'ldan chiqmaydi, bekatlarga burilib kirmaydi. */
export async function routeAlong(l: Line, dir: Direction, from: LatLng, to: LatLng, sd?: Sides): Promise<RouteResult> {
  const full = dir === 'toCity' ? await linePath(l) : await wayBack(l, from, sd), path = dir === 'toCity' ? bend(l, full.points, dir, from, undefined, sd) : full.points;
  if (path.length < 2) return route(from, to);
  const a = onPath(path, from), b = onPath(path, to);
  if (a.done >= b.done) return route(from, to);
  const head = a.m > STOP_MAX ? await route(from, a.at) : null, tail = b.m > STOP_MAX ? await route(b.at, to) : null;
  const points = unspur([...(head?.points ?? []), ...slice(path, a, b), ...(tail?.points ?? [])]);
  const mid = b.done - a.done;
  const out = { points, meters: Math.round(mid + (head?.meters ?? 0) + (tail?.meters ?? 0)), seconds: Math.round((full.seconds * mid) / (full.meters || 1) + (head?.seconds ?? 0) + (tail?.seconds ?? 0)), byRoad: full.byRoad };
  // Yo'nalishga chiqish uchun ko'p aylanib o'tish kerak bo'lsa — to'g'ri yo'l
  if (!head && !tail) return out;
  const direct = await route(from, to);
  return a.m > 600 && direct.meters < out.meters * 0.8 ? direct : out;
}

/** Shaharga ketayotgan mashina shaharga shuncha metr qolganda qaytishga odam qidira boshlaydi (qisqa yo'lda — oxirgi 15 %) */
export const END_ZONE = 1500;
/** HAYDOVCHI TOMONI: faqat yo'l oxirida almashadi. Yo'lda ketayotganda o'zgarmaydi (undefined), shuning uchun yo'ldagi hamma odamni oladi. */
export function dirAtEnd(path: LatLng[], p: LatLng): Direction | undefined {
  const len = pathLength(path), done = onPath(path, p).done, z = Math.min(END_ZONE, len * 0.15);
  return done > len - z ? 'toMahalla' : done < z ? 'toCity' : undefined;
}
/** Haydovchi oxirgi marta qaysi tomonga yurgani: teskariga 500 m yurmaguncha o'zgarmaydi (GPS sakrashi va bekat atrofida aylanish hisobga olinmaydi) */
export interface Move { at: number; dir?: Direction }
export function moveOn(m: Move | null, done: number): Move {
  if (!m) return { at: done };
  const d = done - m.at;
  if (m.dir && (m.dir === 'toCity' ? d > 0 : d < 0)) return { at: done, dir: m.dir };
  return Math.abs(d) >= 500 ? { at: done, dir: d > 0 ? 'toCity' : 'toMahalla' } : m;
}
/** Haydovchi shu tomonga rostdan ishlay oladimi, yoki faqat ko'radimi. Mahallada turib shahardagi yo'lovchini olib bo'lmaydi va teskarisi */
export function canWork(d: Direction, done: number, len: number, moved?: Direction): boolean {
  const z = Math.min(END_ZONE, len * 0.15), end = done > len - z ? 'toMahalla' : done < z ? 'toCity' : undefined;
  return end ? end === d : moved === d || (d === 'toCity' ? done : len - done) < len * 0.35;
}
/** YO'LOVCHI TOMONI (o'zi tanlamagan bo'lsa): shahar bekati atrofida turgan — mahallaga, qolgan hamma — shaharga */
export const CITY_DIR = 2500;
/** was — hozirgi tomon: chegarada turganda GPS sakrab, tomon almashib turmasligi uchun 100 m zaxira.
 *  Yo'nalishning shahar bekati admin chizgan chegara ichida bo'lsa — o'sha chegara, bo'lmasa bekatdan 2,5 km */
export function dirFor(l: Pick<Line, 'city'> | null, p: LatLng | null, was?: Direction, zones: Zone[] = []): Direction {
  if (!l || !p) return 'toCity';
  const z = zoneOf(zones, l.city), edge = z ? edgeM(z.pts, p) : Math.abs(meters(p, l.city) - CITY_DIR);
  if (was && edge < 100) return was;
  return (z ? inside(z.pts, p) : meters(p, l.city) < CITY_DIR) ? 'toMahalla' : 'toCity';
}
/** Mashina yo'lovchidan o'tib ketganmi: yo'nalishda shu tomonga ketyapti-yu, minish joyidan 250 metrdan ko'p o'tgan */
export function passedBy(path: LatLng[], d: LatLng & { dir?: Direction; lineId?: string; lead?: number; park?: string; q?: unknown }, lineId: string, at: LatLng): boolean {
  if (d.lineId !== lineId || !d.dir || d.lead || d.park || d.q) return false; // navbat boshidagi mashina bekatdan 1 km gacha uzoqlashsa ham o'tib ketgan emas
  const c = onPath(path, d);
  return c.m < 400 && (c.done - onPath(path, at).done) * (d.dir === 'toCity' ? 1 : -1) > 250;
}

/** Yo'nalishning qisqa nomlari: bekatlar va biriktirilgan mahallalar. */
export function lineNames(l: Line): string[] {
  const s = l.stops.map((x) => x.label.replace(/ bekati$/, ''));
  const m = (l.mfy ?? []).map((id) => MAHALLAS.find((x) => x.id === id)?.n.replace(/ (MFY|QFY|SHFY)$/, '')).filter((x): x is string => !!x && !s.includes(x));
  return [...s, ...m];
}
