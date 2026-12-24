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

function nearest(g: Graph, p: LatLng): { i: number; d: number } | null {
  const cx = Math.floor(p.lat / CELL), cy = Math.floor(p.lng / CELL);
  let best = -1, bd = Infinity;
  for (let r = 0; r <= 2 && best < 0; r++) {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      const c = g.grid.get((cx + dx) * 100000 + (cy + dy));
      if (!c) continue;
      for (const i of c) {
        const d = dist(p.lat, p.lng, g.lat[i], g.lng[i]);
        if (d < bd) { bd = d; best = i; }
      }
    }
  }
  return best < 0 ? null : { i: best, d: bd };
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

const MAX_SPEED = 80 / 3.6;

export interface OfflineRoute { points: LatLng[]; meters: number; seconds: number }

/** Yo'l bo'yicha eng tez marshrut. Topilmasa null. */
export async function offlineRoute(from: LatLng, to: LatLng): Promise<OfflineRoute | null> {
  const g = await loadGraph();
  if (!g) return null;
  const a = nearest(g, from), b = nearest(g, to);
  if (!a || !b || a.d > 800 || b.d > 800) return null;
  const dist0 = new Float64Array(g.n).fill(Infinity);
  const prev = new Int32Array(g.n).fill(-1);
  const done = new Uint8Array(g.n);
  const tLat = g.lat[b.i], tLng = g.lng[b.i];
  const h = new Heap();
  dist0[a.i] = 0;
  h.push(0, a.i);
  let steps = 0;
  while (h.size) {
    const u = h.pop();
    if (done[u]) continue;
    done[u] = 1;
    if (u === b.i) break;
    if (++steps > 400000) return null;
    for (let e = g.off[u]; e < g.off[u + 1]; e++) {
      const v = g.tgt[e];
      if (done[v]) continue;
      const nd = dist0[u] + g.wt[e];
      if (nd < dist0[v]) {
        dist0[v] = nd;
        prev[v] = u;
        h.push(nd + dist(g.lat[v], g.lng[v], tLat, tLng) / MAX_SPEED, v);
      }
    }
  }
  if (!Number.isFinite(dist0[b.i])) return null;
  const path: number[] = [];
  for (let u = b.i; u !== -1; u = prev[u]) path.push(u);
  path.reverse();
  const points: LatLng[] = [from, ...path.map((i) => ({ lat: g.lat[i], lng: g.lng[i] })), to];
  let m = 0;
  for (let i = 1; i < points.length; i++) m += dist(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  const walk = (a.d + b.d) / 8; // tarmoqqa yetib borish (sekin)
  return { points, meters: m, seconds: dist0[b.i] + walk };
}
