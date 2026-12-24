// INTERNETSIZ MARSHRUT: Xorazm yo'l tarmog'i ilova ichida (sizning xaritangizdagi yo'llardan yasalgan).
// Eng tez yo'l A* algoritmi bilan telefonning o'zida hisoblanadi.
import graphUrl from '../assets/map/roads.ugr?url'; // gzip bilan siqilgan yo'l tarmog'i
import type { LatLng, RoadFix } from './types';

export interface Graph {
  n: number;
  lat: Float64Array;
  lng: Float64Array;
  off: Uint32Array;
  tgt: Uint32Array;
  wt: Float32Array;
  grid: Map<number, number[]>;
  /** Admin tuzatishlari: har bir bo'lakning "narxi" shuncha barobar (kam — afzal) */
  mul?: Float32Array;
  minMul?: number;
}

const CELL = 0.004; // ~400 m
const key = (la: number, lo: number) => Math.floor(la / CELL) * 100000 + Math.floor(lo / CELL);

let loading: Promise<Graph | null> | null = null;

/** Siqilmagan fayldan tarmoqni o'qiydi */
export function readGraph(b: ArrayBuffer): Graph | null {
  const dv = new DataView(b);
  if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'UGR1') return null;
  const n = dv.getUint32(4, true);
  const m = dv.getUint32(8, true);
  let p = 12;
  const ll = new Int32Array(b.slice(p, p + n * 8)); p += n * 8;
  const off = new Uint32Array(b.slice(p, p + (n + 1) * 4)); p += (n + 1) * 4;
  const tgt = new Uint32Array(b.slice(p, p + m * 4)); p += m * 4;
  const wt = new Float32Array(b.slice(p, p + m * 4));
  const lat = new Float64Array(n), lng = new Float64Array(n);
  const grid = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    lat[i] = ll[2 * i] / 1e6;
    lng[i] = ll[2 * i + 1] / 1e6;
    const k = key(lat[i], lng[i]);
    const c = grid.get(k);
    if (c) c.push(i); else grid.set(k, [i]);
  }
  return { n, lat, lng, off, tgt, wt, grid };
}

async function gunzip(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const ds = new DecompressionStream('gzip');
  const stream = new Blob([buf]).stream().pipeThrough(ds);
  return new Response(stream).arrayBuffer();
}

function baseGraph(): Promise<Graph | null> {
  if (loading) return loading;
  loading = (async () => {
    try {
      const raw = await (await fetch(graphUrl)).arrayBuffer();
      const b = await gunzip(raw);
      return readGraph(b);
    } catch {
      return null;
    }
  })();
  return loading;
}

// ADMIN YO'L TUZATISHLARI: yangi yo'l qo'shiladi, afzal yoki yurilmaydigan yo'l belgilanadi. Hamma telefonda bir xil.
let fixes: RoadFix[] = [], fixSrc: unknown = null, patched: { v: number; g: Graph | null } | null = null;
export let roadVersion = 0;
export function setRoads(list: RoadFix[] | undefined) {
  const sig = JSON.stringify((list ?? []).map((r) => [r.id, r.v, r.kind, r.pts.length]));
  if (fixSrc === sig || (!fixSrc && !list?.length)) return;
  fixSrc = sig; fixes = (list ?? []).filter((r) => r.pts.length > 1); roadVersion++;
}
export async function loadGraph(): Promise<Graph | null> {
  const g = await baseGraph();
  if (!g || !fixes.length) return g;
  if (patched?.v !== roadVersion) patched = { v: roadVersion, g: patchGraph(g, fixes) };
  return patched.g;
}
const PREFER = 0.5, AVOID = 8;
export function patchGraph(g: Graph, list: RoadFix[]): Graph {
  const lat = Array.from(g.lat), lng = Array.from(g.lng), extra: [number, number, number][] = [];
  const both = (a: number, b: number, kmh: number) => { const s = dist(lat[a], lng[a], lat[b], lng[b]) / (kmh / 3.6); if (a !== b) extra.push([a, b, s], [b, a, s]); };
  for (const r of list) if (r.kind === 'add') {
    let was = -1;
    r.pts.forEach((p, i) => {
      const a = r.pts[i - 1], n = i ? Math.max(1, Math.ceil(dist(a.lat, a.lng, p.lat, p.lng) / 8)) : 1;
      for (let k = i ? 1 : n; k <= n; k++) {
        const q = i ? { lat: a.lat + ((p.lat - a.lat) * k) / n, lng: a.lng + ((p.lng - a.lng) * k) / n } : p, tip = k === n && (i === 0 || i === r.pts.length - 1);
        const e = onEdge(g, q), join = e && e.d <= (tip ? 40 : 4);
        if (!join && k < n) continue; // oraliq nuqta faqat ko'cha bilan kesishgan joyda kerak
        const id = lat.push(q.lat) - 1; lng.push(q.lng);
        if (join) { both(id, e.u, 25); both(id, e.v, 25); }
        if (was >= 0) both(was, id, 30);
        was = id;
      }
    });
  }
  const n = lat.length, off = new Uint32Array(n + 1), more: [number, number][][] = [];
  for (const [a, b, s] of extra) (more[a] ??= []).push([b, s]);
  for (let i = 0; i < n; i++) off[i + 1] = off[i] + (i < g.n ? g.off[i + 1] - g.off[i] : 0) + (more[i]?.length ?? 0);
  const tgt = new Uint32Array(off[n]), wt = new Float32Array(off[n]), mul = new Float32Array(off[n]).fill(1);
  for (let i = 0; i < n; i++) {
    let o = off[i];
    if (i < g.n) for (let e = g.off[i]; e < g.off[i + 1]; e++) { tgt[o] = g.tgt[e]; wt[o++] = g.wt[e]; }
    for (const [b, s] of more[i] ?? []) { tgt[o] = b; wt[o++] = s; }
  }
  const grid = new Map(g.grid);
  for (let i = g.n; i < n; i++) { const k = key(lat[i], lng[i]); grid.set(k, [...(grid.get(k) ?? []), i]); }
  const out: Graph = { n, lat: Float64Array.from(lat), lng: Float64Array.from(lng), off, tgt, wt, grid, mul, minMul: 1 };
  for (const r of list) if (r.kind !== 'add') {
    const near = (a: number, b: number) => { // nuqta chizilgan yo'l ustidami (10 m)
      const k = Math.cos((a * Math.PI) / 180);
      return r.pts.some((p, i) => { if (!i) return false; const s = r.pts[i - 1], dx = (p.lng - s.lng) * k, dy = p.lat - s.lat, t = Math.max(0, Math.min(1, ((b - s.lng) * k * dx + (a - s.lat) * dy) / (dx * dx + dy * dy || 1e-15))); return dist(a, b, s.lat + dy * t, s.lng + (p.lng - s.lng) * t) < 10; });
    };
    const la = r.pts.map((p) => p.lat), lo = r.pts.map((p) => p.lng), y0 = Math.min(...la) - 0.0002, y1 = Math.max(...la) + 0.0002, x0 = Math.min(...lo) - 0.0002, x1 = Math.max(...lo) + 0.0002;
    for (let x = Math.floor(y0 / CELL) - 1; x <= Math.floor(y1 / CELL) + 1; x++) for (let y = Math.floor(x0 / CELL) - 1; y <= Math.floor(x1 / CELL) + 1; y++) for (const u of grid.get(x * 100000 + y) ?? []) for (let e = off[u]; e < off[u + 1]; e++) {
      const v = tgt[e], ma = (out.lat[u] + out.lat[v]) / 2, mo = (out.lng[u] + out.lng[v]) / 2;
      if (ma < y0 || ma > y1 || mo < x0 || mo > x1 || !near(ma, mo) || !near((out.lat[u] * 3 + out.lat[v]) / 4, (out.lng[u] * 3 + out.lng[v]) / 4) || !near((out.lat[u] + out.lat[v] * 3) / 4, (out.lng[u] + out.lng[v] * 3) / 4)) continue;
      mul[e] = r.kind === 'use' ? PREFER : AVOID;
      if (r.kind === 'use') out.minMul = PREFER;
    }
  }
  return out;
}

function dist(aLat: number, aLng: number, bLat: number, bLng: number) {
  const k = Math.cos(((aLat + bLat) / 2) * Math.PI / 180);
  const dx = (bLng - aLng) * k, dy = bLat - aLat;
  return Math.sqrt(dx * dx + dy * dy) * 111320;
}

/** `max` metrgacha ko'cha ustidagi nuqta. Katta yo'l afzal: xarita uzoqdan bosilganda yonidagi tor ko'chaga tushib qolmaydi. */
export async function roadAt(p: LatLng, max: number): Promise<LatLng | null> {
  const g = await loadGraph();
  if (!g) return null;
  const k = Math.cos((p.lat * Math.PI) / 180), cx = Math.floor(p.lat / CELL), cy = Math.floor(p.lng / CELL);
  let best: LatLng | null = null, bs = Infinity;
  for (let x = cx - 3; x <= cx + 3; x++) for (let y = cy - 3; y <= cy + 3; y++) for (const i of g.grid.get(x * 100000 + y) ?? []) {
    for (let e = g.off[i]; e < g.off[i + 1]; e++) {
      const j = g.tgt[e], dx = (g.lng[j] - g.lng[i]) * k, dy = g.lat[j] - g.lat[i];
      const t = Math.max(0, Math.min(1, ((p.lng - g.lng[i]) * k * dx + (p.lat - g.lat[i]) * dy) / (dx * dx + dy * dy || 1e-15)));
      const lat = g.lat[i] + dy * t, lng = g.lng[i] + (g.lng[j] - g.lng[i]) * t, d = dist(p.lat, p.lng, lat, lng);
      if (d > max) continue;
      const kmh = (dist(g.lat[i], g.lng[i], g.lat[j], g.lng[j]) / (g.wt[e] || 1)) * 3.6;
      const s = d + (Math.max(0, 60 - kmh) / 60) * max * 1.2;
      if (s < bs) { bs = s; best = { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 }; }
    }
  }
  return best;
}

/** Kichik ikkilik uyum (eng kichik ustuvorlik birinchi). */
class Heap {
  k: number[] = []; v: number[] = [];
  push(key: number, val: number) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop(): number {
    const k = this.k, v = this.v, top = v[0], lk = k.pop()!, lv = v.pop()!;
    if (k.length) {
      let i = 0; const n = k.length;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; }
      k[i] = lk; v[i] = lv;
    }
    return top;
  }
  get size() { return this.k.length; }
}

/** Nuqtaga eng yaqin yo'l bo'lagi (u-v) va undagi joy. Ko'cha uzun bo'lsa ham o'rtasidan chiqiladi, chorrahagacha qaytilmaydi. */
interface Near { u: number; v: number; lat: number; lng: number; d: number }
function onEdge(g: Graph, p: LatLng): Near | null {
  const k = Math.cos((p.lat * Math.PI) / 180), cx = Math.floor(p.lat / CELL), cy = Math.floor(p.lng / CELL);
  let best: Near | null = null;
  for (let r = 1; r <= 3 && !(best && best.d < (r - 1) * 300); r++) for (let x = cx - r; x <= cx + r; x++) for (let y = cy - r; y <= cy + r; y++) for (const u of g.grid.get(x * 100000 + y) ?? []) {
    for (let e = g.off[u]; e < g.off[u + 1]; e++) {
      const v = g.tgt[e], dx = (g.lng[v] - g.lng[u]) * k, dy = g.lat[v] - g.lat[u];
      const t = Math.max(0, Math.min(1, ((p.lng - g.lng[u]) * k * dx + (p.lat - g.lat[u]) * dy) / (dx * dx + dy * dy || 1e-15)));
      const lat = g.lat[u] + dy * t, lng = g.lng[u] + (g.lng[v] - g.lng[u]) * t, d = dist(p.lat, p.lng, lat, lng);
      if (!best || d < best.d) best = { u, v, lat, lng, d };
    }
  }
  return best;
}
/**
 * Yo'l "narxi": eng qisqa yo'l asosiy, katta yo'l esa ko'pi bilan 1,5 barobar afzal. Shunda mashina tezroq asosiy yo'lga chiqadi,
 * lekin tez yo'l deb uzoqdan aylanib ketmaydi.
 */
const roadCost0 = (m: number, sec: number) => m / (30 + 0.45 * Math.min(90, (m / (sec || 1)) * 3.6));
const BEST = 30 + 0.45 * 90;

export interface OfflineRoute { points: LatLng[]; meters: number; seconds: number }

/** Yo'l bo'yicha marshrut. Topilmasa null. */
export async function offlineRoute(from: LatLng, to: LatLng): Promise<OfflineRoute | null> {
  const g = await loadGraph();
  return g && findRoute(g, from, to);
}
/** shortest=true: faqat masofa bo'yicha (tekshirish uchun) */
export function findRoute(g: Graph, from: LatLng, to: LatLng, shortest = false): OfflineRoute | null {
  const roadCost = shortest ? (m: number, _s: number) => m / BEST : roadCost0;
  const a = onEdge(g, from), b = onEdge(g, to);
  if (!a || !b || a.d > 800 || b.d > 800) return null;
  const len = (i: number, j: number) => dist(g.lat[i], g.lng[i], g.lat[j], g.lng[j]);
  const sec = (i: number, j: number) => { for (let e = g.off[i]; e < g.off[i + 1]; e++) if (g.tgt[e] === j) return g.wt[e]; return len(i, j) / 8; };
  const A = { lat: a.lat, lng: a.lng }, B = { lat: b.lat, lng: b.lng };
  const pace = (n: Near) => { const m = len(n.u, n.v); return m ? { c: roadCost(m, sec(n.u, n.v)) / m, s: sec(n.u, n.v) / m } : { c: 1 / 40, s: 1 / 8 }; };
  const pa = pace(a), pb = pace(b);
  const same = (a.u === b.u && a.v === b.v) || (a.u === b.v && a.v === b.u);
  let path: number[] = [], seconds = 0;
  if (same) seconds = dist(A.lat, A.lng, B.lat, B.lng) * pa.s;
  else {
    const cost = new Float64Array(g.n).fill(Infinity), prev = new Int32Array(g.n).fill(-1), done = new Uint8Array(g.n);
    const h = new Heap(), guess = (i: number) => (dist(g.lat[i], g.lng[i], B.lat, B.lng) / BEST) * (shortest ? 1 : g.minMul ?? 1);
    for (const n of [a.u, a.v]) { const c = dist(A.lat, A.lng, g.lat[n], g.lng[n]) * pa.c; if (c < cost[n]) { cost[n] = c; h.push(c + guess(n), n); } }
    let end = -1, best = Infinity, steps = 0;
    while (h.size) {
      if (h.k[0] >= best) break;
      const u = h.pop();
      if (done[u]) continue;
      done[u] = 1;
      if (u === b.u || u === b.v) { const c = cost[u] + dist(B.lat, B.lng, g.lat[u], g.lng[u]) * pb.c; if (c < best) { best = c; end = u; } }
      if (++steps > 400000) return null;
      for (let e = g.off[u]; e < g.off[u + 1]; e++) {
        const v = g.tgt[e];
        if (done[v]) continue;
        const nd = cost[u] + roadCost(len(u, v), g.wt[e]) * (shortest ? 1 : g.mul?.[e] ?? 1);
        if (nd < cost[v]) { cost[v] = nd; prev[v] = u; h.push(nd + guess(v), v); }
      }
    }
    if (end < 0) return null;
    for (let u = end; u !== -1; u = prev[u]) path.push(u);
    path = path.reverse();
    seconds = dist(A.lat, A.lng, g.lat[path[0]], g.lng[path[0]]) * pa.s + dist(B.lat, B.lng, g.lat[end], g.lng[end]) * pb.s;
    for (let i = 1; i < path.length; i++) seconds += sec(path[i - 1], path[i]);
  }
  const points: LatLng[] = [{ lat: from.lat, lng: from.lng }, A, ...path.map((i) => ({ lat: g.lat[i], lng: g.lng[i] })), B, { lat: to.lat, lng: to.lng }].filter((p, i, l) => !i || dist(p.lat, p.lng, l[i - 1].lat, l[i - 1].lng) > 0.5);
  if (points.length < 2) points.push({ lat: to.lat, lng: to.lng });
  let m = 0;
  for (let i = 1; i < points.length; i++) m += dist(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  return { points, meters: m, seconds: seconds + (a.d + b.d) / 8 };
}
