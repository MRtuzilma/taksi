// PIYODA YO'L: yo'lovchi turgan joydan bekatgacha yoki yo'nalish yo'ligacha.
// Faqat ko'chalar va piyodalar uchun kichik yo'llar bo'ylab, ikki tomonga ham yuriladi.
import { meters } from './geo';
import { footVersion, footWays, ownFoot } from './foot';
import { curb, curbs, loadGraph, roadVersion } from './offlineRouter';
/** Ko'cha yoki yo'lak o'zgarsa, piyoda yo'l qayta hisoblanadi */
const ver = () => footVersion * 1000 + roadVersion;
import type { LatLng } from './types';

export const WALK_SPEED = 1.25; // m/s, 4,5 km/soat
/** Shuncha metrdan yaqin yo'lovchi yo'lda turibdi deb hisoblanadi. */
export const AT_ROAD = 150;
const MAX = 2500;
/** Ko'cha yo'nalish yo'lining o'zi deb hisoblanadigan farq (metr) */
const ON = 6;

export interface WalkResult { at: LatLng; m: number; sec: number; points: LatLng[] }

/** Chiziqdagi eng yaqin nuqta va uning chiziq boshidan masofasi. */
export function onPath(path: LatLng[], p: LatLng): { at: LatLng; m: number; done: number; i: number } {
  const k = Math.cos((p.lat * Math.PI) / 180);
  let best = { at: path[0], m: Infinity, done: 0, i: 0 }, acc = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const dx = (b.lng - a.lng) * k, dy = b.lat - a.lat;
    const t = Math.max(0, Math.min(1, ((p.lng - a.lng) * k * dx + (p.lat - a.lat) * dy) / (dx * dx + dy * dy || 1e-12)));
    const at = { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
    const m = meters(p, at), len = meters(a, b);
    if (m < best.m) best = { at, m, done: acc + len * t, i };
    acc += len;
  }
  return best;
}
export const pathLength = (path: LatLng[]) => path.reduce((a, p, i) => (i ? a + meters(path[i - 1], p) : 0), 0);

/** Bosib o'tilgan qismini kesib tashlaydi: chiziq mashinadan boshlanadi. */
export function trimPath(path: LatLng[], car: LatLng): LatLng[] {
  if (path.length < 2) return path;
  const n = onPath(path, car);
  return n.m > 300 ? path : [car, ...path.slice(n.i + 1)];
}

/** Qisqa masofa (bir necha km): `meters` bilan bir xil, lekin ancha tez */
const near = (a: LatLng, b: LatLng) => { const k = Math.cos((a.lat + b.lat) * 0.008726646), y = b.lat - a.lat, x = (b.lng - a.lng) * k; return 111194.93 * Math.sqrt(x * x + y * y); };
/** Nuqtaga eng yaqin kesma (a-b) va undagi joy */
interface Snap { a: number; b: number; at: LatLng; d: number }
interface Net { big: Uint8Array; v: number; c: LatLng; r: number; pts: LatLng[]; grid: SegGrid; adj: [number, number][][] }
interface Area { big: Uint8Array; from: LatLng; r: number; pts: LatLng[]; grid: SegGrid; start: Snap | null; dist: Float64Array; prev: Int32Array }
const between = (p: LatLng, q: LatLng, x: LatLng) => {
  const k = Math.cos((x.lat * Math.PI) / 180), dx = (q.lng - p.lng) * k, dy = q.lat - p.lat;
  const t = Math.max(0, Math.min(1, ((x.lng - p.lng) * k * dx + (x.lat - p.lat) * dy) / (dx * dx + dy * dy || 1e-15)));
  return { lat: p.lat + (q.lat - p.lat) * t, lng: p.lng + (q.lng - p.lng) * t };
};
/** Ko'chalar kataklarga bo'lib qo'yiladi: eng yaqinini topish uchun hammasi emas, atrofdagi bir nechtasi tekshiriladi (shaharda telefon qotardi) */
export class SegGrid {
  static C = 0.001; static K = 1.4;
  private cell = new Map<number, number[]>(); private n = 0;
  constructor(private pts: LatLng[], readonly seg: [number, number][]) { this.sync(); }
  private key = (x: number, y: number) => x * 1e6 + y;
  /** seg ga yangi qo'shilganlarini ham kataklarga kiritadi */
  sync() {
    const { C, K } = SegGrid;
    for (; this.n < this.seg.length; this.n++) {
      const [a, b] = this.seg[this.n], p = this.pts[a], q = this.pts[b];
      for (let x = Math.floor(Math.min(p.lat, q.lat) / C); x <= Math.floor(Math.max(p.lat, q.lat) / C); x++)
        for (let y = Math.floor(Math.min(p.lng, q.lng) / (C * K)); y <= Math.floor(Math.max(p.lng, q.lng) / (C * K)); y++) {
          const k = this.key(x, y), l = this.cell.get(k); if (l) l.push(this.n); else this.cell.set(k, [this.n]);
        }
    }
    return this;
  }
  /** Eng yaqin kesma, `lim` gradus ichida. Halqama-halqa kengayadi, undan yaqini bo'lishi mumkin bo'lmaganda to'xtaydi */
  snap(x: LatLng, ok?: (i: number) => boolean, ok2?: (a: number, b: number) => boolean, lim = 0.004): Snap | null {
    const { C, K } = SegGrid, cx = Math.floor(x.lat / C), cy = Math.floor(x.lng / (C * K)), R = Math.ceil(lim / C);
    let best: Snap | null = null;
    const look = (u: number, v: number) => {
      for (const n of this.cell.get(this.key(u, v)) ?? []) {
        const [a, b] = this.seg[n], p = this.pts[a], q = this.pts[b];
        if (Math.min(p.lat, q.lat) - x.lat > lim || x.lat - Math.max(p.lat, q.lat) > lim || Math.min(p.lng, q.lng) - x.lng > lim * K || x.lng - Math.max(p.lng, q.lng) > lim * K) continue;
        if ((ok && !ok(a)) || (ok2 && !ok2(a, b))) continue;
        const at = between(p, q, x), d = near(at, x);
        if (!best || d < best.d) best = { a, b, at, d };
      }
    };
    for (let r = 0; r <= R; r++) {
      for (let u = -r; u <= r; u++) if (Math.abs(u) === r) for (let v = -r; v <= r; v++) look(cx + u, cy + v); else { look(cx + u, cy - r); if (r) look(cx + u, cy + r); }
      if (best && (best as Snap).d <= r * 105) break;
    }
    return best;
  }
}

// Shahar va mahalla navbat bilan so'raladi: ikkalasi ham eslab qolinadi, har safar qayta tuzilmaydi
const nets: Net[] = [];
const keep = <T,>(l: T[], x: T): T => { const i = l.indexOf(x); if (i >= 0) l.splice(i, 1); l.unshift(x); l.length = Math.min(l.length, 4); return x; };
/** Atrofdagi ko'chalar tarmog'i. Yo'lovchi yurganda qayta tuzilmasligi uchun kengroq olinadi. */
async function streets(from: LatLng, r0: number): Promise<Net | null> {
  const had = nets.find((n) => n.v === ver() && meters(n.c, from) + r0 <= n.r);
  if (had) return keep(nets, had);
  const r = r0 + 500;
  const g = await loadGraph();
  if (!g) return null;
  const dy = r / 111000, dx = dy / Math.cos((from.lat * Math.PI) / 180);
  const C = 0.004, nodes: number[] = [];
  for (let x = Math.floor((from.lat - dy) / C); x <= Math.floor((from.lat + dy) / C); x++)
    for (let y = Math.floor((from.lng - dx) / C); y <= Math.floor((from.lng + dx) / C); y++) {
      const c = g.grid.get(x * 100000 + y);
      if (c) for (const i of c) nodes.push(i);
    }
  const pts: LatLng[] = nodes.map((i) => ({ lat: g.lat[i], lng: g.lng[i] }));
  const id = new Map(nodes.map((n, i) => [n, i]));
  const adj: [number, number][][] = nodes.map(() => []);
  const seg: [number, number][] = [];
  const link = (i: number, j: number) => { const d = near(pts[i], pts[j]); adj[i].push([j, d]); adj[j].push([i, d]); };
  // Qatnov qismlari ajratilgan yo'l: narigi tomoniga ham piyoda o'tiladi
  const twin = nodes.map((u) => { for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.flag[e] & 1) return true; return false; });
  const seen = new Set<number>();
  nodes.forEach((u, i) => { for (let e = g.off[u]; e < g.off[u + 1]; e++) { const j = id.get(g.tgt[e]); if (j == null || j === i) continue; const k = Math.min(i, j) * 1e6 + Math.max(i, j); if (seen.has(k)) continue; seen.add(k); link(i, j); seg.push([i, j]); } });
  // Ko'chaning uchi katta yo'lga 15 m yetmay chizilgan bo'lsa, piyoda uchun ulanadi
  const ends = nodes.map((_, i) => i).filter((i) => adj[i].length === 1);
  const grid = new SegGrid(pts, seg);
  for (const i of ends) { const s = grid.snap(pts[i], undefined, (a, b) => a !== i && b !== i && adj[i][0][0] !== a && adj[i][0][0] !== b, 0.0002); if (s && s.d <= 15) { link(i, s.a); link(i, s.b); } }
  // Piyodalar uchun kichik yo'llar (APK yig'ilganda OpenStreetMap'dan qo'shiladi)
  const foot = new Map<string, number>(), mine = ownFoot();
  for (const w of [...footWays(), ...mine]) {
    let was = -1;
    if (mine.includes(w)) grid.sync(); // admin yo'laklari bir-biriga ham ulanadi
    for (const p of w) {
      if (Math.abs(p.lat - from.lat) > dy || Math.abs(p.lng - from.lng) > dx) { was = -1; continue; }
      const k = `${p.lat},${p.lng}`;
      let i = foot.get(k);
      if (i == null) {
        i = pts.push(p) - 1; adj.push([]); foot.set(k, i);
        const s = grid.snap(p); // katta yo'l bilan tutashgan joyi
        if (s && s.d <= 6) { link(i, s.a); link(i, s.b); }
      }
      if (was >= 0 && was !== i) { link(was, i); seg.push([was, i]); }
      was = i;
    }
  }
  const big = new Uint8Array(pts.length); twin.forEach((t, i) => { if (t) big[i] = 1; });
  return keep(nets, { big, v: ver(), c: from, r, pts, grid: grid.sync(), adj });
}

/** Bosilgan joyga eng yaqin ko'cha yoki yo'lak ustidagi nuqta (`max` metrgacha) */
export async function streetAt(p: LatLng, max: number): Promise<LatLng | null> {
  const n = await streets(p, 300), s = n && n.grid.snap(p);
  return s && s.d <= max ? { lat: Math.round(s.at.lat * 1e5) / 1e5, lng: Math.round(s.at.lng * 1e5) / 1e5 } : null;
}

const areas: (Area & { v: number })[] = [];
/**
 * Turgan joydan atrofdagi hamma chorrahagacha piyoda masofa (Dijkstra). Oxirgi natija eslab qolinadi.
 * FAQAT YO'L BILAN: yo'lovchi eng yaqin ko'chaga chiqadi va ko'cha yoki piyodalar yo'li bo'ylab yuradi. Hovli, dala orqali kesib o'tilmaydi.
 */
async function explore(from: LatLng, r: number): Promise<Area | null> {
  const had = areas.find((a) => a.v === ver() && a.r >= r && meters(a.from, from) < 1);
  if (had) return keep(areas, had);
  const n0 = await streets(from, r);
  if (!n0) return null;
  const { pts, grid, adj, big } = n0;
  let dist = new Float64Array(0), prev = new Int32Array(0), start: Snap | null = null;
  const tried = new Uint8Array(pts.length);
  // Eng yaqin ko'cha boshqa ko'chalarga ulanmagan bo'lak bo'lishi mumkin: unda keyingisi olinadi
  for (let k = 0; k < 6; k++) {
    const s = grid.snap(from, (i) => !tried[i]);
    if (!s || (start && s.d > 300)) break;
    const di = new Float64Array(pts.length).fill(Infinity), pr = new Int32Array(pts.length).fill(-1);
    const n = spread(adj, di, pr, [[s.d + meters(s.at, pts[s.a]), s.a], [s.d + meters(s.at, pts[s.b]), s.b]]);
    di.forEach((d, i) => { if (d < Infinity) tried[i] = 1; });
    if (!start || n > 60) { start = s; dist = di; prev = pr; }
    if (n > 60) break;
  }
  return keep(areas, { v: ver(), big, from, r, pts, grid, start, dist, prev });
}
/** Dijkstra; nechta nuqtaga yetib borilganini qaytaradi */
function spread(adj: [number, number][][], dist: Float64Array, prev: Int32Array, from: [number, number][]): number {
  const heap: [number, number][] = [];
  let n = 0;
  const push = (d: number, i: number) => { let c = heap.push([d, i]) - 1; while (c && heap[(c - 1) >> 1][0] > d) { heap[c] = heap[(c - 1) >> 1]; c = (c - 1) >> 1; } heap[c] = [d, i]; };
  const pop = () => {
    const top = heap[0], x = heap.pop()!;
    if (heap.length) { let c = 0; for (;;) { let m = 2 * c + 1; if (m >= heap.length) break; if (m + 1 < heap.length && heap[m + 1][0] < heap[m][0]) m++; if (heap[m][0] >= x[0]) break; heap[c] = heap[m]; c = m; } heap[c] = x; }
    return top;
  };
  for (const [d, i] of from) if (d < dist[i]) { dist[i] = d; push(d, i); }
  while (heap.length) {
    const [d, u] = pop();
    if (d > dist[u]) continue;
    n++;
    for (const [v, w] of adj[u]) if (d + w < dist[v]) { dist[v] = d + w; prev[v] = u; push(dist[v], v); }
  }
  return n;
}
/** Bundan uzoq bo'lsa, piyoda qismi alohida ko'rsatiladi (metr) */
export const ON_FOOT = 25;
/** Yo'lak xaritada bo'lmasa, odam to'g'ri kesib o'tadi. Orada suv yoki devor bo'lishi mumkin, shuning uchun qimmatroq hisoblanadi */
const direct = (air: number) => air * 2.2 + 40;
/** Turgan joydan mashina to'xtaydigan ko'chagacha piyoda: yo'lak bo'lsa yo'lakdan, bo'lmasa to'g'ri. Yaqin bo'lsa null */
export async function footLeg(from: LatLng, stop: LatLng): Promise<{ points: LatLng[]; m: number } | null> {
  const air = meters(from, stop);
  if (air <= ON_FOOT) return null;
  const [w] = await walkToStops(from, [stop]), ok = w.points.length > 1 && w.m <= direct(air);
  return ok ? { points: [from, ...w.points, stop], m: w.m } : { points: [from, stop], m: Math.round(air * 1.2) };
}
/**
 * ESHIKKACHA: mashina to'xtaydigan joylar ichidan eng kam PIYODA yuriladigani. Havodan yaqin, lekin aylanib boriladigan ko'cha emas.
 */
export async function carStop(p: LatLng): Promise<LatLng | null> {
  const c = await curb(p);
  if (!c || c.m <= ON_FOOT) return c && c.at;
  const list = await curbs(p, Math.min(700, c.m * 2 + 150));
  if (!list.length) return c.at;
  const w = await walkToStops(p, [c.at, ...list]);
  const cost = (at: LatLng, x: WalkResult) => { const air = meters(p, at); return air <= ON_FOOT ? air : Math.min(x.points.length ? x.m : Infinity, direct(air)); };
  let best = c.at, m = cost(c.at, w[0]);
  list.forEach((at, i) => { const n = cost(at, w[i + 1]); if (n < m - 5) { best = at; m = n; } });
  return best;
}
const result = (at: LatLng, m: number, points: LatLng[]): WalkResult => ({ at, m: Math.round(m), sec: Math.round(m / WALK_SPEED), points });
/** Yurish chizig'i ko'chadan boshlanadi: hovlidan ko'chagacha chizilmaydi */
function trace(a: Area, u: number, at?: LatLng): LatLng[] {
  const pts: LatLng[] = at ? [at] : [];
  for (; u >= 0; u = a.prev[u]) pts.unshift(a.pts[u]);
  return [a.start!.at, ...pts];
}

/** Ajratilgan yo'lning ikki tomoni orasi (metr) */
const TWIN = 40;
const cells = new WeakMap<LatLng[], Set<number>>();
/** Nuqta yo'l chizig'i yonidagi kataklardami (tez, taxminiy tekshiruv) */
function beside(path: LatLng[]): (p: LatLng) => boolean {
  const C = 0.0006, key = (x: number, y: number) => x * 1e6 + y;
  let set = cells.get(path);
  if (!set) {
    set = new Set();
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], n = Math.max(1, Math.ceil(meters(a, b) / 25));
      for (let j = 0; j <= n; j++) { const x = Math.floor((a.lat + ((b.lat - a.lat) * j) / n) / C), y = Math.floor((a.lng + ((b.lng - a.lng) * j) / n) / C); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) set.add(key(x + u, y + v)); }
    }
    cells.set(path, set);
  }
  return (p) => set!.has(key(Math.floor(p.lat / C), Math.floor(p.lng / C)));
}
/** Yo'nalish yo'ligacha piyoda eng qisqa yo'l. Juda uzoq bo'lsa yoki ko'cha topilmasa null. */
export async function walkToPath(from: LatLng, path: LatLng[]): Promise<WalkResult | null> {
  if (path.length < 2) return null;
  const direct = onPath(path, from);
  if (direct.m <= 25) return result(direct.at, direct.m, []);
  if (direct.m > MAX) return null;
  const a = await explore(from, direct.m + 900);
  if (!a?.start) return null;
  const s = onPath(path, a.start.at);
  const twinAt = a.big[a.start.a] && a.big[a.start.b];
  if (s.m <= (twinAt ? TWIN : ON)) return result(s.at, a.start.d + s.m, []);
  // Yo'l yonidagi nuqtalargina o'lchanadi: hamma ko'chani tekshirish telefonni qotirardi
  const by = beside(path);
  let m = Infinity, n = -1, at: LatLng | null = null;
  a.pts.forEach((p, u) => {
    if (a.dist[u] >= m || !by(p)) return;
    const o = onPath(path, p);
    if (o.m <= (a.big[u] ? TWIN : ON) && a.dist[u] + o.m < m) { m = a.dist[u] + o.m; n = u; at = o.at; }
  });
  return n < 0 || m > MAX * 1.6 ? null : result(at!, m, [...trace(a, n), at!]);
}

/** Har bir bekatgacha piyoda yo'l. Uzoq yoki ko'cha bilan bog'lanmagan bekatga taxminiy masofa, chiziqsiz. */
export async function walkToStops(from: LatLng, stops: LatLng[]): Promise<WalkResult[]> {
  const air = stops.map((s) => meters(from, s));
  const reach = Math.max(0, ...air.filter((d) => d <= MAX));
  const a = reach > 15 ? await explore(from, reach + 900) : null;
  return stops.map((s, i) => {
    if (air[i] <= 15) return result(s, air[i], []);
    const t = a?.start && air[i] <= MAX ? a.grid.snap(s, (u) => a.dist[u] < Infinity) : null;
    if (!a?.start || !t || t.d > 200) return result(s, air[i] * 1.5, []);
    const st = a.start, same = (st.a === t.a && st.b === t.b) || (st.a === t.b && st.b === t.a);
    if (same) return result(s, st.d + meters(st.at, t.at) + t.d, [st.at, t.at]);
    const viaA = a.dist[t.a] + meters(a.pts[t.a], t.at), viaB = a.dist[t.b] + meters(a.pts[t.b], t.at), u = viaA <= viaB ? t.a : t.b;
    return result(s, Math.min(viaA, viaB) + t.d, trace(a, u, t.at));
  });
}
