'use strict';
/* Yo'l bo'yicha marshrut: graph.bin (uz.pmtiles dan qurilgan) ustida A* */
const fs = require('fs');
class Router {
  constructor(file) {
    const b = fs.readFileSync(file); if (b.readUInt32LE(0) !== 0x55524731) throw new Error('graph.bin noto\'g\'ri');
    const M = (this.M = b.readUInt32LE(4)), E = b.readUInt32LE(8); let p = 16;
    const take = (T, n) => { const a = new T(b.buffer.slice(b.byteOffset + p, b.byteOffset + p + n * T.BYTES_PER_ELEMENT)); p += n * T.BYTES_PER_ELEMENT; return a; };
    this.lo = take(Int32Array, M); this.la = take(Int32Array, M); this.off = take(Uint32Array, M + 1); this.to = take(Uint32Array, E); this.ct = take(Float32Array, E); this.cd = take(Float32Array, E);
    this.G = 0.02; this.grid = new Map();
    for (let i = 0; i < M; i++) { const k = this.cell(this.lo[i] * 1e-5, this.la[i] * 1e-5); let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(i); }
    this.dist = new Float32Array(M).fill(Infinity); this.prev = new Int32Array(M).fill(-1); this.stamp = new Uint32Array(M); this.run = 0;
  }
  cell(x, y) { return Math.floor(x / this.G) * 100000 + Math.floor(y / this.G); }
  near(lng, lat, maxM = 3000) {
    let best = -1, bd = Infinity; const c = Math.cos(lat * Math.PI / 180);
    for (let r = 0; r <= 8 && best < 0; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const a = this.grid.get(this.cell(lng + i * this.G, lat + j * this.G)); if (!a) continue;
      for (const n of a) { const dx = (this.lo[n] * 1e-5 - lng) * c, dy = this.la[n] * 1e-5 - lat, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = n; } }
    }
    return best >= 0 && Math.sqrt(bd) * 111320 <= maxM ? best : -1;
  }
  /** a,b = {lat,lng} -> {km, min, line:[[lat,lng]]} yoki null */
  route(a, b) {
    const s = this.near(a.lng, a.lat), t = this.near(b.lng, b.lat); if (s < 0 || t < 0) return null;
    const { lo, la, off, to, ct, cd, dist, prev, stamp } = this; const run = ++this.run;
    const tx = lo[t] * 1e-5, ty = la[t] * 1e-5, c = Math.cos(ty * Math.PI / 180);
    const h = (n) => Math.hypot((lo[n] * 1e-5 - tx) * c, la[n] * 1e-5 - ty) * 111320 / 27.8; // 100 km/s dan tez emas
    const H = [], push = (f, n) => { let i = H.length; H.push([f, n]); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= f) break; H[i] = H[p]; i = p; } H[i] = [f, n]; };
    const pop = () => { const top = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= H.length) break; if (k + 1 < H.length && H[k + 1][0] < H[k][0]) k++; if (H[k][0] >= l[0]) break; H[i] = H[k]; i = k; } H[i] = l; } return top; };
    stamp[s] = run; dist[s] = 0; prev[s] = -1; push(h(s), s); let found = false;
    while (H.length) {
      const [f, u] = pop(); if (u === t) { found = true; break; } const du = dist[u]; if (f > du + h(u) + 1) continue;
      for (let e = off[u]; e < off[u + 1]; e++) { const v = to[e], nd = du + ct[e]; if (stamp[v] !== run || nd < dist[v]) { stamp[v] = run; dist[v] = nd; prev[v] = u; push(nd + h(v), v); } }
    }
    if (!found) return null;
    const path = []; for (let n = t; n >= 0; n = prev[n]) path.push(n); path.reverse();
    let m = 0; for (let i = 1; i < path.length; i++) { const u = path[i - 1]; for (let e = off[u]; e < off[u + 1]; e++) if (to[e] === path[i]) { m += cd[e]; break; } }
    return { km: +(m / 1000).toFixed(1), min: Math.max(1, Math.round(dist[t] / 60)), line: this.simp(path.map((n) => [la[n] * 1e-5, lo[n] * 1e-5])) };
  }
  simp(p, tol = 0.00003) { // Douglas–Peucker (≈3 m)
    if (p.length < 3) return p; const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
    while (st.length) { const [i, j] = st.pop(); let md = 0, mi = -1; const [y1, x1] = p[i], [y2, x2] = p[j], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
      for (let k = i + 1; k < j; k++) { let u = L ? ((p[k][1] - x1) * dx + (p[k][0] - y1) * dy) / L : 0; u = Math.max(0, Math.min(1, u)); const d = Math.hypot(p[k][1] - (x1 + u * dx), p[k][0] - (y1 + u * dy)); if (d > md) { md = d; mi = k; } }
      if (md > tol && mi > 0) { keep[mi] = 1; st.push([i, mi], [mi, j]); } }
    return p.filter((_, i) => keep[i]);
  }
}
module.exports = Router;
