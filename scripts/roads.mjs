// YO'L TARMOG'INI YASASH: xaritadagi (xorazm.pmtiles) yo'llardan src/assets/map/roads.ugr fayli.
// Kesishgan yo'llar chorrahada bir-biriga ulanadi, xarita kataklari chetidagi takrorlar olib tashlanadi.
// Ishlatish: node scripts/roads.mjs
import fs from 'fs';
import zlib from 'zlib';
import { VectorTile } from '@mapbox/vector-tile';
import * as pbf from 'pbf';
import { PMTiles } from 'pmtiles';

const Pbf = pbf.PbfReader ?? pbf.default;
const MAP = new URL('../src/assets/map/xorazm.pmtiles', import.meta.url), OUT = new URL('../src/assets/map/roads.ugr', import.meta.url);
const KMH = { motorway: 90, trunk: 75, primary: 65, secondary: 55, tertiary: 45, unclassified: 35, residential: 28, living_street: 25, service: 15 };
const Z = 14, E = 4096, W = 2 ** Z * E;
const b = fs.readFileSync(MAP);
const pm = new PMTiles({ getKey: () => 'x', getBytes: async (o, l) => ({ data: b.buffer.slice(b.byteOffset + o, b.byteOffset + o + l) }) });
const h = await pm.getHeader();
const lngX = (l) => ((l + 180) / 360) * W, latY = (l) => { const r = (l * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * W; };
const xLng = (x) => (x / W) * 360 - 180, yLat = (y) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / W))) * 180) / Math.PI;
const M = (40075016.686 * Math.cos((41.5 * Math.PI) / 180)) / W; // 1 birlik necha metr (~0,45)
const TOL = 2.5 / M, CELL = 120 / M;

// 1) Kataklardan yo'l bo'laklari, katak chegarasida kesilgan
const X = [], Y = [], grid = new Map();
const gk = (x, y) => Math.floor(x / TOL) * 1e8 + Math.floor(y / TOL);
/** Shu joydagi tugun (2,5 m ichida bor bo'lsa — o'sha) */
function node(x, y) {
  let best = -1, bd = TOL;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of grid.get((Math.floor(x / TOL) + i) * 1e8 + Math.floor(y / TOL) + j) ?? []) { const d = Math.hypot(X[n] - x, Y[n] - y); if (d < bd) { bd = d; best = n; } }
  if (best >= 0) return best;
  const n = X.push(x) - 1; Y.push(y);
  const k = gk(x, y); (grid.get(k) ?? grid.set(k, []).get(k)).push(n);
  return n;
}
const edges = new Map(); // "a,b" → km/soat
const put = (a, c, v) => { if (a === c) return; const k = a < c ? a * 4e6 + c : c * 4e6 + a; edges.set(k, Math.max(edges.get(k) ?? 0, v)); };
const clip = (a, c, x0, y0) => {
  let t0 = 0, t1 = 1; const dx = c.x - a.x, dy = c.y - a.y;
  for (const [p, q] of [[-dx, a.x - x0], [dx, x0 + E - a.x], [-dy, a.y - y0], [dy, y0 + E - a.y]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [{ x: a.x + t0 * dx, y: a.y + t0 * dy }, { x: a.x + t1 * dx, y: a.y + t1 * dy }];
};
const lines = [];
for (let tx = Math.floor(lngX(h.minLon) / E); tx <= lngX(h.maxLon) / E; tx++) for (let ty = Math.floor(latY(h.maxLat) / E); ty <= latY(h.minLat) / E; ty++) {
  const t = await pm.getZxy(Z, tx, ty), l = t && new VectorTile(new Pbf(new Uint8Array(t.data))).layers.roads;
  if (!l) continue;
  for (let i = 0; i < l.length; i++) {
    const f = l.feature(i), v = KMH[f.properties.kind];
    if (!v) continue;
    for (const ring of f.loadGeometry()) for (let k = 1; k < ring.length; k++) {
      const s = clip({ x: ring[k - 1].x + tx * E, y: ring[k - 1].y + ty * E }, { x: ring[k].x + tx * E, y: ring[k].y + ty * E }, tx * E, ty * E);
      if (s && Math.hypot(s[0].x - s[1].x, s[0].y - s[1].y) > 0) lines.push([node(s[0].x, s[0].y), node(s[1].x, s[1].y), v]);
    }
  }
}
// 2) Chorrahalar: kesishgan va tutashgan joylarida bo'linadi
const segs = lines.filter(([a, c]) => a !== c), cells = new Map();
const each = (x0, y0, x1, y1, f) => { for (let x = Math.floor(Math.min(x0, x1) / CELL); x <= Math.floor(Math.max(x0, x1) / CELL); x++) for (let y = Math.floor(Math.min(y0, y1) / CELL); y <= Math.floor(Math.max(y0, y1) / CELL); y++) f(x * 1e8 + y); };
segs.forEach(([a, c], s) => each(X[a] - TOL, Y[a] - TOL, X[c] + (X[c] > X[a] ? TOL : 0), Y[c] + (Y[c] > Y[a] ? TOL : 0), (k) => (cells.get(k) ?? cells.set(k, []).get(k)).push(s)));
const cuts = segs.map(([a, c]) => [[0, a], [1, c]]);
let crossings = 0;
const done = new Set();
for (const list of cells.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
  const s = Math.min(list[i], list[j]), u = Math.max(list[i], list[j]), id = s * 1e6 + u;
  if (done.has(id)) continue; done.add(id);
  const [a, c] = segs[s], [d, e] = segs[u];
  const rx = X[c] - X[a], ry = Y[c] - Y[a], sx = X[e] - X[d], sy = Y[e] - Y[d], q = rx * sy - ry * sx;
  // uchlari boshqasining ustida (2,5 m)
  for (const [n, z] of [[d, s], [e, s], [a, u], [c, u]]) {
    const [p, o] = segs[z]; if (n === p || n === o) continue;
    const dx = X[o] - X[p], dy = Y[o] - Y[p], t = ((X[n] - X[p]) * dx + (Y[n] - Y[p]) * dy) / (dx * dx + dy * dy);
    if (t > 0 && t < 1 && Math.hypot(X[n] - X[p] - t * dx, Y[n] - Y[p] - t * dy) < TOL) cuts[z].push([t, n]);
  }
  if (a === d || a === e || c === d || c === e || Math.abs(q) < 1e-9) continue;
  const t = ((X[d] - X[a]) * sy - (Y[d] - Y[a]) * sx) / q, w = ((X[d] - X[a]) * ry - (Y[d] - Y[a]) * rx) / q;
  if (t > 0 && t < 1 && w > 0 && w < 1) { const n = node(X[a] + t * rx, Y[a] + t * ry); cuts[s].push([t, n]); cuts[u].push([w, n]); crossings++; }
}
cuts.forEach((l, s) => { l.sort((p, q) => p[0] - q[0]); for (let i = 1; i < l.length; i++) put(l[i - 1][1], l[i][1], segs[s][2]); });
// 3) Alohida qolgan bo'laklar: 60 m ichida katta tarmoqqa ulanadi, aks holda tashlanadi
const adj = X.map(() => []);
for (const [k, v] of edges) { const a = Math.floor(k / 4e6), c = k % 4e6; adj[a].push([c, v]); adj[c].push([a, v]); }
const comp = new Int32Array(X.length).fill(-1), size = [];
for (let i = 0; i < X.length; i++) if (comp[i] < 0 && adj[i].length) { const c = size.length, st = [i]; comp[i] = c; let n = 0; while (st.length) { const u = st.pop(); n++; for (const [o] of adj[u]) if (comp[o] < 0) { comp[o] = c; st.push(o); } } size.push(n); }
const main = size.indexOf(Math.max(...size)), keep = new Set([main]);
const near = new Map(), NC = 60 / M;
for (let i = 0; i < X.length; i++) if (comp[i] === main) { const k = Math.floor(X[i] / NC) * 1e8 + Math.floor(Y[i] / NC); (near.get(k) ?? near.set(k, []).get(k)).push(i); }
const link = new Map();
for (let i = 0; i < X.length; i++) if (comp[i] >= 0 && comp[i] !== main) for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (const n of near.get((Math.floor(X[i] / NC) + x) * 1e8 + Math.floor(Y[i] / NC) + y) ?? []) { const d = Math.hypot(X[i] - X[n], Y[i] - Y[n]); if (d < NC && d < (link.get(comp[i])?.d ?? Infinity)) link.set(comp[i], { d, i, n }); }
for (const [c, l] of link) { keep.add(c); adj[l.i].push([l.n, 10]); adj[l.n].push([l.i, 10]); }
// 4) Yozish
const id = new Int32Array(X.length).fill(-1); let n = 0;
for (let i = 0; i < X.length; i++) if (comp[i] >= 0 && keep.has(comp[i])) id[i] = n++;
const real = [...id.keys()].filter((i) => id[i] >= 0), m = real.reduce((a, i) => a + adj[i].length, 0);
const out = Buffer.alloc(12 + n * 8 + (n + 1) * 4 + m * 8);
out.write('UGR1', 0); out.writeUInt32LE(n, 4); out.writeUInt32LE(m, 8);
let p = 12, e = 0, km = 0;
for (const i of real) { out.writeInt32LE(Math.round(yLat(Y[i]) * 1e6), p); out.writeInt32LE(Math.round(xLng(X[i]) * 1e6), p + 4); p += 8; }
const offs = p, tg = offs + (n + 1) * 4, wt = tg + m * 4;
real.forEach((i, k) => { out.writeUInt32LE(e, offs + k * 4); for (const [o, v] of adj[i]) { const d = Math.hypot(X[i] - X[o], Y[i] - Y[o]) * M; km += d / 2000; out.writeUInt32LE(id[o], tg + e * 4); out.writeFloatLE(d / (v / 3.6), wt + e * 4); e++; } });
out.writeUInt32LE(e, offs + n * 4);
fs.writeFileSync(OUT, zlib.gzipSync(out, { level: 9 }));
console.log({ tugun: n, qirra: m, chorraha: crossings, uzunlik_km: Math.round(km), bolaklar: size.length, ulandi: link.size, tashlandi: size.length - keep.size, tashlangan_tugun: size.reduce((a, s, c) => a + (keep.has(c) ? 0 : s), 0), MB: +(fs.statSync(OUT).size / 1e6).toFixed(2) });
