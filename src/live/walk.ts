// PIYODA YO'L: yo'lovchi turgan joydan bekatgacha yoki yo'nalish yo'ligacha.
// Faqat ko'chalar va piyodalar uchun kichik yo'llar bo'ylab, ikki tomonga ham yuriladi.
import { meters } from './geo';
import { footVersion, footWays, ownFoot } from './foot';
import { loadGraph, roadVersion } from './offlineRouter';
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

/** Nuqtaga eng yaqin kesma (a-b) va undagi joy */
interface Snap { a: number; b: number; at: LatLng; d: number }
interface Net { v: number; c: LatLng; r: number; pts: LatLng[]; seg: [number, number][]; adj: [number, number][][] }
interface Area { from: LatLng; r: number; pts: LatLng[]; seg: [number, number][]; start: Snap | null; dist: Float64Array; prev: Int32Array }
const between = (p: LatLng, q: LatLng, x: LatLng) => {
  const k = Math.cos((x.lat * Math.PI) / 180), dx = (q.lng - p.lng) * k, dy = q.lat - p.lat;
  const t = Math.max(0, Math.min(1, ((x.lng - p.lng) * k * dx + (x.lat - p.lat) * dy) / (dx * dx + dy * dy || 1e-15)));
  return { lat: p.lat + (q.lat - p.lat) * t, lng: p.lng + (q.lng - p.lng) * t };
};
function snapTo(pts: LatLng[], seg: [number, number][], x: LatLng, ok?: (i: number) => boolean): Snap | null {
  let best: Snap | null = null;
  const lim = 0.004, k = 1.4;
  for (const [a, b] of seg) {
    const p = pts[a], q = pts[b];
    if (Math.min(p.lat, q.lat) - x.lat > lim || x.lat - Math.max(p.lat, q.lat) > lim || Math.min(p.lng, q.lng) - x.lng > lim * k || x.lng - Math.max(p.lng, q.lng) > lim * k) continue;
    if (ok && !ok(a)) continue;
    const at = between(p, q, x), d = meters(at, x);
    if (!best || d < best.d) best = { a, b, at, d };
  }
  return best;
}

let net: Net | null = null;
/** Atrofdagi ko'chalar tarmog'i. Yo'lovchi yurganda qayta tuzilmasligi uchun kengroq olinadi. */
async function streets(from: LatLng, r0: number): Promise<Net | null> {
  if (net && net.v === ver() && meters(net.c, from) + r0 <= net.r) return net;
  const r = r0 + 500;
  const g = await loadGraph();
  if (!g) return null;
  const dy = r / 111000, dx = dy / Math.cos((from.lat * Math.PI) / 180);
  const C = 0.004, near: number[] = [];
  for (let x = Math.floor((from.lat - dy) / C); x <= Math.floor((from.lat + dy) / C); x++)
    for (let y = Math.floor((from.lng - dx) / C); y <= Math.floor((from.lng + dx) / C); y++) {
      const c = g.grid.get(x * 100000 + y);
      if (c) for (const i of c) near.push(i);
    }
  const pts: LatLng[] = near.map((i) => ({ lat: g.lat[i], lng: g.lng[i] }));
  const id = new Map(near.map((n, i) => [n, i]));
  const adj: [number, number][][] = near.map(() => []);
  const seg: [number, number][] = [];
  const link = (i: number, j: number) => { const d = meters(pts[i], pts[j]); adj[i].push([j, d]); adj[j].push([i, d]); };
  const seen = new Set<number>();
  near.forEach((u, i) => { for (let e = g.off[u]; e < g.off[u + 1]; e++) { const j = id.get(g.tgt[e]); if (j == null || j === i) continue; const k = Math.min(i, j) * 1e6 + Math.max(i, j); if (seen.has(k)) continue; seen.add(k); link(i, j); seg.push([i, j]); } });
  // Piyodalar uchun kichik yo'llar (APK yig'ilganda OpenStreetMap'dan qo'shiladi)
  let roads = [...seg];
  const foot = new Map<string, number>(), mine = ownFoot();
  for (const w of [...footWays(), ...mine]) {
    let was = -1;
    if (mine.includes(w)) roads = [...seg]; // admin yo'laklari bir-biriga ham ulanadi
    for (const p of w) {
      if (Math.abs(p.lat - from.lat) > dy || Math.abs(p.lng - from.lng) > dx) { was = -1; continue; }
      const k = `${p.lat},${p.lng}`;
      let i = foot.get(k);
      if (i == null) {
        i = pts.push(p) - 1; adj.push([]); foot.set(k, i);
        const s = snapTo(pts, roads, p); // katta yo'l bilan tutashgan joyi
        if (s && s.d <= 6) { link(i, s.a); link(i, s.b); }
      }
      if (was >= 0 && was !== i) { link(was, i); seg.push([was, i]); }
      was = i;
    }
  }
  return (net = { v: ver(), c: from, r, pts, seg, adj });
}

/** Bosilgan joyga eng yaqin ko'cha yoki yo'lak ustidagi nuqta (`max` metrgacha) */
export async function streetAt(p: LatLng, max: number): Promise<LatLng | null> {
  const n = await streets(p, 300), s = n && snapTo(n.pts, n.seg, p);
  return s && s.d <= max ? { lat: Math.round(s.at.lat * 1e5) / 1e5, lng: Math.round(s.at.lng * 1e5) / 1e5 } : null;
}

let last: Area | null = null, lastV = 0;
/**
 * Turgan joydan atrofdagi hamma chorrahagacha piyoda masofa (Dijkstra). Oxirgi natija eslab qolinadi.
 * FAQAT YO'L BILAN: yo'lovchi eng yaqin ko'chaga chiqadi va ko'cha yoki piyodalar yo'li bo'ylab yuradi. Hovli, dala orqali kesib o'tilmaydi.
 */
async function explore(from: LatLng, r: number): Promise<Area | null> {
  if (last && lastV === ver() && last.r >= r && meters(last.from, from) < 1) return last;
  const n0 = await streets(from, r);
  if (!n0) return null;
  const { pts, seg, adj } = n0;
  let dist = new Float64Array(0), prev = new Int32Array(0), start: Snap | null = null;
  const tried = new Uint8Array(pts.length);
  // Eng yaqin ko'cha boshqa ko'chalarga ulanmagan bo'lak bo'lishi mumkin: unda keyingisi olinadi
  for (let k = 0; k < 6; k++) {
    const s = snapTo(pts, seg, from, (i) => !tried[i]);
    if (!s || (start && s.d > 300)) break;
    const di = new Float64Array(pts.length).fill(Infinity), pr = new Int32Array(pts.length).fill(-1);
    const n = spread(adj, di, pr, [[s.d + meters(s.at, pts[s.a]), s.a], [s.d + meters(s.at, pts[s.b]), s.b]]);
    di.forEach((d, i) => { if (d < Infinity) tried[i] = 1; });
    if (!start || n > 60) { start = s; dist = di; prev = pr; }
    if (n > 60) break;
  }
  lastV = ver();
  return (last = { from, r, pts, seg, start, dist, prev });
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
const result = (at: LatLng, m: number, points: LatLng[]): WalkResult => ({ at, m: Math.round(m), sec: Math.round(m / WALK_SPEED), points });
/** Yurish chizig'i ko'chadan boshlanadi: hovlidan ko'chagacha chizilmaydi */
function trace(a: Area, u: number, at?: LatLng): LatLng[] {
  const pts: LatLng[] = at ? [at] : [];
  for (; u >= 0; u = a.prev[u]) pts.unshift(a.pts[u]);
  return [a.start!.at, ...pts];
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
  if (s.m <= ON) return result(a.start.at, a.start.d, []);
  let m = Infinity, n = -1;
  a.pts.forEach((p, u) => { if (a.dist[u] < m && onPath(path, p).m <= ON) { m = a.dist[u]; n = u; } });
  return n < 0 || m > MAX * 1.6 ? null : result(a.pts[n], m, trace(a, n));
}

/** Har bir bekatgacha piyoda yo'l. Uzoq yoki ko'cha bilan bog'lanmagan bekatga taxminiy masofa, chiziqsiz. */
export async function walkToStops(from: LatLng, stops: LatLng[]): Promise<WalkResult[]> {
  const air = stops.map((s) => meters(from, s));
  const reach = Math.max(0, ...air.filter((d) => d <= MAX));
  const a = reach > 15 ? await explore(from, reach + 900) : null;
  return stops.map((s, i) => {
    if (air[i] <= 15) return result(s, air[i], []);
    const t = a?.start && air[i] <= MAX ? snapTo(a.pts, a.seg, s, (u) => a.dist[u] < Infinity) : null;
    if (!a?.start || !t || t.d > 200) return result(s, air[i] * 1.5, []);
    const st = a.start, same = (st.a === t.a && st.b === t.b) || (st.a === t.b && st.b === t.a);
    if (same) return result(s, st.d + meters(st.at, t.at) + t.d, [st.at, t.at]);
    const viaA = a.dist[t.a] + meters(a.pts[t.a], t.at), viaB = a.dist[t.b] + meters(a.pts[t.b], t.at), u = viaA <= viaB ? t.a : t.b;
    return result(s, Math.min(viaA, viaB) + t.d, trace(a, u, t.at));
  });
}
