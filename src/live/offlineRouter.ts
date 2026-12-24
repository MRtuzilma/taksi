// INTERNETSIZ MARSHRUT: Xorazm yo'l tarmog'i ilova ichida (sizning xaritangizdagi yo'llardan yasalgan).
// Eng tez yo'l A* algoritmi bilan telefonning o'zida hisoblanadi.
import graphUrl from '../assets/map/roads.ugr?url'; // gzip bilan siqilgan yo'l tarmog'i
import type { LatLng } from './types';

export interface Graph {
  n: number;
  lat: Float64Array;
  lng: Float64Array;
  off: Uint32Array;
  tgt: Uint32Array;
  wt: Float32Array;
  grid: Map<number, number[]>;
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

export function loadGraph(): Promise<Graph | null> {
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
    const h = new Heap(), guess = (i: number) => dist(g.lat[i], g.lng[i], B.lat, B.lng) / BEST;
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
        const nd = cost[u] + roadCost(len(u, v), g.wt[e]);
        if (nd < cost[v]) { cost[v] = nd; prev[v] = u; h.push(nd + guess(v), v); }
      }
    }
    if (end < 0) return null;
    for (let u = end; u !== -1; u = prev[u]) path.push(u);
    path = path.reverse();
    seconds = dist(A.lat, A.lng, g.lat[path[0]], g.lng[path[0]]) * pa.s + dist(B.lat, B.lng, g.lat[end], g.lng[end]) * pb.s;
    for (let i = 1; i < path.length; i++) seconds += sec(path[i - 1], path[i]);
  }
  const points: LatLng[] = [from, A, ...path.map((i) => ({ lat: g.lat[i], lng: g.lng[i] })), B, to].filter((p, i, l) => !i || dist(p.lat, p.lng, l[i - 1].lat, l[i - 1].lng) > 0.5);
  if (points.length < 2) points.push(to);
  let m = 0;
  for (let i = 1; i < points.length; i++) m += dist(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  return { points, meters: m, seconds: seconds + (a.d + b.d) / 8 };
}
