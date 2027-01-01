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
  /** Har bir bo'lak: 1 — bu tomonga yurish taqiqlangan (bir tomonlama yo'l), 2 — aylanma harakat, 4 — mashina kirmaydi (hovli, darvoza ortidagi yo'l): faqat piyoda, 8 — tuproq yo'l */
  flag: Uint8Array;
  /** Burilish taqiqlari: chorraha → «qayerdan,qayerga» */
  ban: Map<number, Set<string>>;
  /** Har bir bo'lakning teskarisi va boshlanish tuguni (birinchi marshrutda hisoblanadi) */
  /** Admin belgilagan joylar: bu yerda orqaga qayrilib bo'lmaydi */
  noBack?: LatLng[];
  /** Admin taqiqlagan burilishlar: kirib bo'lmaydigan bo'lak → qaysi bo'laklardan, necha metr ichida */
  noTurn?: Map<number, { from: Set<number>; span: number; soft?: boolean }[]>;
  /** Qayrilish joylari: shu yerda orqaga burilsa bo'ladi */
  uturn?: LatLng[];
  /** Asosiy yo'l belgisi bor bo'laklar */
  prior?: Uint8Array;
  /** To'xtab o'tiladigan joy (temir yo'l, STOP): necha soniya */
  wait?: Map<number, number>;
  /** Hozir loy bo'lgan bo'laklar */
  mud?: Uint8Array;
  rev?: Int32Array;
  src?: Uint32Array;
  /** Admin tuzatishlari: har bir bo'lakning "narxi" shuncha barobar (kam — afzal) */
  mul?: Float32Array;
  /** Tezlik cheklovi: bo'lak odatdagidan necha barobar sekin */
  slow?: Float32Array;
  /** Ta'mirdagi yo'l: o'tsa bo'ladi, lekin iloji bo'lsa chetlab o'tiladi */
  works?: Uint8Array;
  minMul?: number;
}

const CELL = 0.004; // ~400 m
const key = (la: number, lo: number) => Math.floor(la / CELL) * 100000 + Math.floor(lo / CELL);

let loading: Promise<Graph | null> | null = null;

/** Siqilmagan fayldan tarmoqni o'qiydi */
export function readGraph(b: ArrayBuffer): Graph | null {
  const dv = new DataView(b);
  const kind = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (kind !== 'UGR1' && kind !== 'UGR2') return null;
  const n = dv.getUint32(4, true), m = dv.getUint32(8, true), nb = kind === 'UGR2' ? dv.getUint32(12, true) : 0;
  let p = kind === 'UGR2' ? 16 : 12;
  const ll = new Int32Array(b.slice(p, p + n * 8)); p += n * 8;
  const off = new Uint32Array(b.slice(p, p + (n + 1) * 4)); p += (n + 1) * 4;
  const tgt = new Uint32Array(b.slice(p, p + m * 4)); p += m * 4;
  const wt = new Float32Array(b.slice(p, p + m * 4)); p += m * 4;
  const flag = kind === 'UGR2' ? new Uint8Array(b.slice(p, p + m)) : new Uint8Array(m), ban = new Map<number, Set<string>>();
  p += Math.ceil(m / 4) * 4;
  for (let i = 0; i < nb; i++, p += 12) {
    const via = dv.getUint32(p + 4, true), k = `${dv.getUint32(p, true)},${dv.getUint32(p + 8, true)}`;
    (ban.get(via) ?? ban.set(via, new Set()).get(via)!).add(k);
  }
  const lat = new Float64Array(n), lng = new Float64Array(n);
  const grid = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    lat[i] = ll[2 * i] / 1e6;
    lng[i] = ll[2 * i + 1] / 1e6;
    const k = key(lat[i], lng[i]);
    const c = grid.get(k);
    if (c) c.push(i); else grid.set(k, [i]);
  }
  return { n, lat, lng, off, tgt, wt, grid, flag, ban };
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
  const sig = JSON.stringify((list ?? []).map((r) => [r.id, r.v, r.kind, r.kmh, r.dirs, r.pts.length]));
  if (fixSrc === sig || (!fixSrc && !list?.length)) return;
  fixSrc = sig; fixes = (list ?? []).filter((r) => r.pts.length > (r.kind === 'noback' ? 0 : 1)); roadVersion++;
}
export async function loadGraph(): Promise<Graph | null> {
  const g = await baseGraph();
  if (!g || (!fixes.length && !wet.on)) { if (g) g.mud = undefined; return g; }
  if (patched?.v !== roadVersion) { const n = fixes.length ? patchGraph(g, fixes) : g; n.mud = wet.on ? mudOf(n, wet.open, wet.at) : undefined; patched = { v: roadVersion, g: n }; }
  return patched.g;
}
// LOY: yomg'irdan keyin tuproq yo'llar chetlab o'tiladi. Mashinalar o'tib ko'rgan bo'laklar (open) yana ochiladi
type WetAt = (p: LatLng) => boolean;
let wet: { on: boolean; open: Set<string>; sig: string; at?: WetAt } = { on: false, open: new Set(), sig: '' };
/** `at` — shu joyda loymi (yomg'ir hamma tumanga birdek yog'maydi), `zone` — shu taqsimotning nomi */
export function setWet(on: boolean, open: string[], at?: WetAt, zone = '') {
  const sig = on ? '1' + zone + [...open].sort().join() : '';
  if (sig !== wet.sig) { wet = { on, open: new Set(open), sig, at }; roadVersion++; }
}
export const isWet = () => wet.on;
const c36 = (n: number) => Math.round(n * 1e5).toString(36);
/** Yo'l bo'lagining nomi: ikki uchining joyi. Hamma telefonda bir xil, tomoni farqsiz */
export const edgeKey = (g: Graph, u: number, v: number) => { const a = c36(g.lat[u]) + c36(g.lng[u]), b = c36(g.lat[v]) + c36(g.lng[v]); return a < b ? a + b : b + a; };
export function mudOf(g: Graph, open: Set<string>, at?: WetAt): Uint8Array {
  const m = new Uint8Array(g.tgt.length);
  for (let u = 0; u < g.n; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.flag[e] & 8 && !open.has(edgeKey(g, u, g.tgt[e])) && (!at || at({ lat: g.lat[u], lng: g.lng[u] }))) m[e] = 1;
  return m;
}
/** Mashina turgan tuproq yo'l bo'lagi (yonida asfalt yaqinroq bo'lsa, null) */
export function dirtAt(g: Graph, p: LatLng, dir: number): { key: string; len: number } | null {
  const k = Math.cos((p.lat * Math.PI) / 180), cx = Math.floor(p.lat / CELL), cy = Math.floor(p.lng / CELL);
  let best = 15, at: [number, number, number] | null = null;
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const u of g.grid.get(x * 100000 + y) ?? []) for (let e = g.off[u]; e < g.off[u + 1]; e++) {
    const v = g.tgt[e], dx = (g.lng[v] - g.lng[u]) * k, dy = g.lat[v] - g.lat[u], turn = Math.abs(swing((Math.atan2(dx, dy) * 180) / Math.PI, dir));
    if (Math.min(turn, 180 - turn) > 35) continue;
    const t = Math.max(0, Math.min(1, ((p.lng - g.lng[u]) * k * dx + (p.lat - g.lat[u]) * dy) / (dx * dx + dy * dy || 1e-15)));
    const d = dist(p.lat, p.lng, g.lat[u] + dy * t, g.lng[u] + (g.lng[v] - g.lng[u]) * t);
    if (d < best) { best = d; at = [u, v, g.flag[e]]; }
  }
  return at && at[2] & 8 ? { key: edgeKey(g, at[0], at[1]), len: dist(g.lat[at[0]], g.lng[at[0]], g.lat[at[1]], g.lng[at[1]]) } : null;
}
/** Shu nuqtaning o'zi chorrahami (uch va undan ko'p ko'cha) */
export function isCross(g: Graph, p: LatLng): boolean {
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (const u of g.grid.get((Math.floor(p.lat / CELL) + x) * 100000 + Math.floor(p.lng / CELL) + y) ?? []) if (g.off[u + 1] - g.off[u] > 2 && dist(p.lat, p.lng, g.lat[u], g.lng[u]) < 1.5) return true;
  return false;
}
const PREFER = 0.5, PRIOR = 0.85;
/** Belgi oldida to'xtab o'tiladi: soniya. 1 soniya ~ 11 metr yo'lga teng */
const WAIT: Record<string, number> = { rail: 45, stop: 8, bump: 6, kids: 5 };
/** O'rtasi ajratilgan yo'lning qarama-qarshi qatnov qismidagi eng yaqin joy (45 m ichida) */
function twinAt(g: Graph, q: Near): Near | null {
  const k = Math.cos((q.lat * Math.PI) / 180), cx = Math.floor(q.lat / CELL), cy = Math.floor(q.lng / CELL), way = (u: number, v: number) => { for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.tgt[e] === v) return !(g.flag[e] & 1); return false; };
  const [u0, v0] = way(q.u, q.v) ? [q.u, q.v] : [q.v, q.u], dir = bearing({ lat: g.lat[u0], lng: g.lng[u0] }, { lat: g.lat[v0], lng: g.lng[v0] }); let best: Near | null = null;
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const u of g.grid.get(x * 100000 + y) ?? []) for (let e = g.off[u]; e < g.off[u + 1]; e++) {
    const v = g.tgt[e]; if (g.flag[e] & 1 || way(v, u) || (u === u0 && v === v0)) continue;
    if (Math.abs(swing(dir, bearing({ lat: g.lat[u], lng: g.lng[u] }, { lat: g.lat[v], lng: g.lng[v] }))) < 150) continue;
    const dx = (g.lng[v] - g.lng[u]) * k, dy = g.lat[v] - g.lat[u], t = ((q.lng - g.lng[u]) * k * dx + (q.lat - g.lat[u]) * dy) / (dx * dx + dy * dy || 1e-15); if (t < 0 || t > 1) continue;
    const at = { lat: g.lat[u] + dy * t, lng: g.lng[u] + (g.lng[v] - g.lng[u]) * t }, d = dist(q.lat, q.lng, at.lat, at.lng); if (d < 45 && (!best || d < best.d)) best = { u, v, ...at, d };
  }
  return best;
}
export function patchGraph(g: Graph, list: RoadFix[]): Graph {
  const lat = Array.from(g.lat), lng = Array.from(g.lng), extra: [number, number, number, number][] = [];
  const oneOf = (u: number, v: number) => { for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.tgt[e] === v) return g.flag[e] & 1; return 0; };
  const both = (a: number, b: number, kmh: number, ab = 0, ba = 0) => { const s = dist(lat[a], lng[a], lat[b], lng[b]) / (kmh / 3.6); if (a !== b) extra.push([a, b, s, ab], [b, a, s, ba]); };
  for (const r of list) if (r.kind === 'add') {
    let was = -1;
    r.pts.forEach((p, i) => {
      const a = r.pts[i - 1], n = i ? Math.max(1, Math.ceil(dist(a.lat, a.lng, p.lat, p.lng) / 8)) : 1;
      for (let k = i ? 1 : n; k <= n; k++) {
        const q = i ? { lat: a.lat + ((p.lat - a.lat) * k) / n, lng: a.lng + ((p.lng - a.lng) * k) / n } : p, tip = k === n && (i === 0 || i === r.pts.length - 1);
        const e = onEdge(g, q), join = e && e.d <= (tip ? 40 : 4);
        if (!join && k < n) continue; // oraliq nuqta faqat ko'cha bilan kesishgan joyda kerak
        const id = lat.push(q.lat) - 1; lng.push(q.lng);
        if (join) { const uv = oneOf(e.u, e.v), vu = oneOf(e.v, e.u); both(id, e.u, 25, vu, uv); both(id, e.v, 25, uv, vu); } // bir tomonlama yo'l shundayligicha qoladi
        if (was >= 0) both(was, id, 30);
        was = id;
      }
    });
  }
  // Ko'cha o'rtasiga nuqta qo'yish: bo'lakning tezligi va yo'nalishi shundayligicha qoladi
  const edge = (u: number, v: number) => { for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.tgt[e] === v) return e; return -1; };
  const split = (q: Near, sides: 'both' | 'u' | 'v') => {
    const id = lat.push(q.lat) - 1, uv = edge(q.u, q.v), vu = edge(q.v, q.u), L = dist(g.lat[q.u], g.lng[q.u], g.lat[q.v], g.lng[q.v]) || 1; lng.push(q.lng);
    const add = (a: number, e: number, back: number) => { const k = dist(lat[a], lng[a], q.lat, q.lng) / L; if (e >= 0) extra.push([a, id, g.wt[e] * k, g.flag[e]]); if (back >= 0) extra.push([id, a, g.wt[back] * k, g.flag[back]]); };
    if (sides !== 'v') add(q.u, uv, vu); if (sides !== 'u') add(q.v, vu, uv);
    return id;
  };
  const shut: [number, number][] = [];
  for (const r of list) if ((r.kind === 'uturn' || r.kind === 'cut') && r.pts.length) {
    const q = onEdge(g, r.pts[0]); if (!q || q.d > 20) continue;
    if (r.kind === 'cut') { split(q, 'u'); split(q, 'v'); shut.push([q.u, q.v], [q.v, q.u]); continue; }
    const a = split(q, 'both'), e0 = edge(q.u, q.v), one = e0 >= 0 && (g.flag[e0] ^ g.flag[edge(q.v, q.u)]) & 1;
    if (one) { const t = twinAt(g, q); if (t) both(a, split(t, 'both'), 16); } // o'rtasi ajratilgan yo'l: ikki qatnov qismi shu yerda ulanadi
  }
  const n = lat.length, off = new Uint32Array(n + 1), more: [number, number, number][][] = [];
  for (const [a, b, s, no] of extra) (more[a] ??= []).push([b, s, no]);
  for (let i = 0; i < n; i++) off[i + 1] = off[i] + (i < g.n ? g.off[i + 1] - g.off[i] : 0) + (more[i]?.length ?? 0);
  const tgt = new Uint32Array(off[n]), wt = new Float32Array(off[n]), mul = new Float32Array(off[n]).fill(1), flag = new Uint8Array(off[n]);
  for (let i = 0; i < n; i++) {
    let o = off[i];
    if (i < g.n) for (let e = g.off[i]; e < g.off[i + 1]; e++) { tgt[o] = g.tgt[e]; flag[o] = g.flag[e]; wt[o++] = g.wt[e]; }
    for (const [b, s, no] of more[i] ?? []) { tgt[o] = b; flag[o] = no; wt[o++] = s; }
  }
  for (const [u, v] of shut) for (let e = off[u]; e < off[u + 1]; e++) if (tgt[e] === v && e - off[u] < g.off[u + 1] - g.off[u]) flag[e] |= 4;
  const grid = new Map(g.grid);
  for (let i = g.n; i < n; i++) { const k = key(lat[i], lng[i]); grid.set(k, [...(grid.get(k) ?? []), i]); }
  const out: Graph = { n, lat: Float64Array.from(lat), lng: Float64Array.from(lng), off, tgt, wt, grid, flag, ban: g.ban, mul, minMul: 1, noBack: list.filter((r) => r.kind === 'noback').map((r) => r.pts[0]), uturn: list.filter((r) => r.kind === 'uturn').map((r) => r.pts[0]) };
  for (const r of list) { const s = r.kind === 'info' && WAIT[r.s ?? '']; if (s) { const q = onEdge(out, r.pts[0]); if (q && q.d < 20) for (const [u, v] of [[q.u, q.v], [q.v, q.u]]) for (let e = off[u]; e < off[u + 1]; e++) if (tgt[e] === v) (out.wait ??= new Map()).set(e, Math.max(s, out.wait?.get(e) ?? 0)); } }
  for (const r of list) if (r.kind === 'use' || r.kind === 'ban' || r.kind === 'mud' || r.kind === 'one' || r.kind === 'speed' || r.kind === 'works' || r.kind === 'two' || r.kind === 'prior' || r.kind === 'living') {
    // Chiziqning shu joydagi yo'nalishi
    const lineDir = (a: number, b: number) => { let bd = Infinity, at = 0; r.pts.forEach((p, i) => { if (!i) return; const s = r.pts[i - 1], k = Math.cos((a * Math.PI) / 180), dx = (p.lng - s.lng) * k, dy = p.lat - s.lat, t = Math.max(0, Math.min(1, ((b - s.lng) * k * dx + (a - s.lat) * dy) / (dx * dx + dy * dy || 1e-15))), d = dist(a, b, s.lat + dy * t, s.lng + (p.lng - s.lng) * t); if (d < bd && meters0(s, p) > 0.5) { bd = d; at = bearing(s, p); } }); return at; };
    const near = (a: number, b: number) => { // nuqta chizilgan yo'l ustidami (10 m)
      const k = Math.cos((a * Math.PI) / 180);
      return r.pts.some((p, i) => { if (!i) return false; const s = r.pts[i - 1], dx = (p.lng - s.lng) * k, dy = p.lat - s.lat, t = Math.max(0, Math.min(1, ((b - s.lng) * k * dx + (a - s.lat) * dy) / (dx * dx + dy * dy || 1e-15))); return dist(a, b, s.lat + dy * t, s.lng + (p.lng - s.lng) * t) < 10; });
    };
    const la = r.pts.map((p) => p.lat), lo = r.pts.map((p) => p.lng), y0 = Math.min(...la) - 0.0002, y1 = Math.max(...la) + 0.0002, x0 = Math.min(...lo) - 0.0002, x1 = Math.max(...lo) + 0.0002;
    // Belgi uzun bo'lakning faqat bir qismiga qo'yilgan bo'lsa ham, o'sha bo'lak topiladi: chiziqning o'rtalari shu bo'lak ustida
    const whole = r.pts.reduce((a, p, i) => a + (i ? meters0(r.pts[i - 1], p) : 0), 0), mids = [0.3, 0.5, 0.7].map((k) => away(r.pts, 0, whole * k, 1));
    const holds = (u: number, v: number, far = 4) => r.kind !== 'use' && mids.filter((p) => { const k = Math.cos((p.lat * Math.PI) / 180), dx = (out.lng[v] - out.lng[u]) * k, dy = out.lat[v] - out.lat[u], t = Math.max(0, Math.min(1, ((p.lng - out.lng[u]) * k * dx + (p.lat - out.lat[u]) * dy) / (dx * dx + dy * dy || 1e-15))); return dist(p.lat, p.lng, out.lat[u] + dy * t, out.lng[u] + (out.lng[v] - out.lng[u]) * t) < far; }).length >= 2;
    // O'rtasi ajratilgan katta yo'l yopilsa yoki ta'mirlansa, qarama-qarshi qatnov qismi ham
    const twin = (u: number, v: number, e: number, a: number, b: number) => {
      if (!(r.closed || r.kind === 'works') || (dist(out.lat[u], out.lng[u], out.lat[v], out.lng[v]) / (wt[e] || 1)) * 3.6 < 42) return false;
      let bk = 0; for (let q = off[v]; q < off[v + 1]; q++) if (tgt[q] === u) bk = flag[q] & 1;
      if (!(flag[e] & 1) && !bk) return false;
      const k = Math.cos((a * Math.PI) / 180), d = Math.min(...r.pts.slice(1).map((p, i) => { const s = r.pts[i], dx = (p.lng - s.lng) * k, dy = p.lat - s.lat, t = ((b - s.lng) * k * dx + (a - s.lat) * dy) / (dx * dx + dy * dy || 1e-15); return t < 0 || t > 1 ? Infinity : dist(a, b, s.lat + dy * t, s.lng + (p.lng - s.lng) * t); }));
      const w = Math.abs(swing(lineDir(a, b), bearing({ lat: out.lat[u], lng: out.lng[u] }, { lat: out.lat[v], lng: out.lng[v] })));
      return (d < 32 || holds(u, v, 32)) && Math.min(w, 180 - w) < 20;
    };
    for (let x = Math.floor(y0 / CELL) - 1; x <= Math.floor(y1 / CELL) + 1; x++) for (let y = Math.floor(x0 / CELL) - 1; y <= Math.floor(x1 / CELL) + 1; y++) for (const u of grid.get(x * 100000 + y) ?? []) for (let e = off[u]; e < off[u + 1]; e++) {
      const v = tgt[e], ma = (out.lat[u] + out.lat[v]) / 2, mo = (out.lng[u] + out.lng[v]) / 2;
      if (!holds(u, v) && !twin(u, v, e, ma, mo) && (ma < y0 || ma > y1 || mo < x0 || mo > x1 || !near(ma, mo) || !near((out.lat[u] * 3 + out.lat[v]) / 4, (out.lng[u] * 3 + out.lng[v]) / 4) || !near((out.lat[u] + out.lat[v] * 3) / 4, (out.lng[u] + out.lng[v] * 3) / 4))) continue;
      if (r.kind === 'mud') flag[e] |= 8;
      else if (r.kind === 'two') flag[e] &= ~1;
      else if (r.kind === 'prior') { (out.prior ??= new Uint8Array(off[n]))[e] = 1; out.minMul = Math.min(out.minMul ?? 1, PRIOR); }
      else if (r.kind === 'living') { mul[e] *= 3; (out.slow ??= new Float32Array(off[n]).fill(1))[e] *= Math.max(1, ((dist(out.lat[u], out.lng[u], out.lat[v], out.lng[v]) / (wt[e] || 1)) * 3.6) / 20); }
      else if (r.kind === 'works') { (out.works ??= new Uint8Array(off[n]))[e] = 1; (out.slow ??= new Float32Array(off[n]).fill(1))[e] *= 2; }
      else if (r.kind === 'one') { if (Math.abs(swing(lineDir(ma, mo), bearing({ lat: out.lat[u], lng: out.lng[u] }, { lat: out.lat[v], lng: out.lng[v] }))) > 90) flag[e] |= 1; else flag[e] &= ~1; }
      else if (r.kind === 'speed') { const k = ((dist(out.lat[u], out.lng[u], out.lat[v], out.lng[v]) / (wt[e] || 1)) * 3.6) / (r.kmh ?? 40); if (k > 1) { (out.slow ??= new Float32Array(off[n]).fill(1))[e] = k; mul[e] *= Math.min(1.5, k); } }
      else if (r.kind === 'use') { mul[e] = PREFER; flag[e] &= ~12; out.minMul = PREFER; } else flag[e] |= 4; // yurmasin: mashina umuman kirmaydi, faqat boshqa yo'l bo'lmasa
    }
  }
  for (const r of list) if (r.kind === 'noturn') {
    const via = turnAt(r.pts), a = away(r.pts, via, 6, -1), b = away(r.pts, via, 6, 1);
    const from = edgesAt(out, a, bearing(a, r.pts[via])), to = edgesAt(out, b, bearing(r.pts[via], b));
    if (from.length && to.length) for (const e of to) { const m = (out.noTurn ??= new Map()); (m.get(e) ?? m.set(e, []).get(e)!).push({ from: new Set(from), span: 20, soft: r.soft }); }
  }
  // «Faqat shu tomonga»: chorrahadan ruxsat etilmagan tomonga chiqadigan ko'chalar yopiladi (faqat belgi turgan ko'chadan kelganda)
  for (const r of list) if (r.kind === 'must' && r.pts.length > 1) {
    const J = crossOf(out, r.pts); if (J < 0) continue;
    const c = { lat: out.lat[J], lng: out.lng[J] }, a = away(r.pts, r.pts.length - 1, 14, -1), dir = bearing(away(r.pts, r.pts.length - 1, 30, -1), c), from = new Set(edgesAt(out, a, dir)), ok = r.dirs ?? 's';
    if (!from.size) continue;
    const cx = Math.floor(c.lat / CELL), cy = Math.floor(c.lng / CELL), R = 32;
    for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const u of grid.get(x * 100000 + y) ?? []) {
      if (dist(c.lat, c.lng, out.lat[u], out.lng[u]) > R) continue;
      for (let e = off[u]; e < off[u + 1]; e++) {
        const v = tgt[e], to = { lat: out.lat[v], lng: out.lng[v] }; if (meters0(c, to) <= R || from.has(e)) continue;
        const w = swing(dir, bearing({ lat: out.lat[u], lng: out.lng[u] }, to)), side = Math.abs(w) < 35 ? 's' : Math.abs(w) > 150 ? 'b' : w < 0 ? 'l' : 'r';
        if (side === 'b' || !ok.includes(side)) { const m = (out.noTurn ??= new Map()); (m.get(e) ?? m.set(e, []).get(e)!).push({ from, span: 90 }); }
      }
    }
  }
  return out;
}
/** Chiziq oxiridagi chorraha (30 m ichida, eng yaqini), yo'q bo'lsa -1 */
export function crossOf(g: Graph, pts: LatLng[]): number {
  const p = pts[pts.length - 1], cx = Math.floor(p.lat / CELL), cy = Math.floor(p.lng / CELL); let best = -1, bd = 30;
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const u of g.grid.get(x * 100000 + y) ?? []) if (g.off[u + 1] - g.off[u] > 2) { const d = dist(p.lat, p.lng, g.lat[u], g.lng[u]); if (d < bd) { bd = d; best = u; } }
  return best;
}
/** Chorrahaga kiradigan ko'chalar: `into` — shu ko'chadan kelib bo'ladigan joy, `out` — shu ko'chaga chiqib bo'ladigan joy (chorrahadan ~40 m) */
export interface Arm { dir: number; into: LatLng | null; out: LatLng | null }
export function armsAt(g: Graph, p: LatLng, max: number): { at: LatLng; arms: Arm[]; /** chorraha tugunlari */ nodes: LatLng[] } | null {
  const near = (c: LatLng, r: number) => { const o: number[] = [], cx = Math.floor(c.lat / CELL), cy = Math.floor(c.lng / CELL); for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const u of g.grid.get(x * 100000 + y) ?? []) if (dist(c.lat, c.lng, g.lat[u], g.lng[u]) <= r) o.push(u); return o; };
  const d = (u: number) => dist(p.lat, p.lng, g.lat[u], g.lng[u]), cross = near(p, max).filter((u) => g.off[u + 1] - g.off[u] > 2).sort((a, b) => d(a) - d(b));
  // Yaqin turgan chorrahalardan kattarog'i olinadi: hovli yo'li emas
  const best = cross.filter((u) => d(u) <= d(cross[0]) + 12).sort((a, b) => fast(g, b) - fast(g, a))[0]; if (best == null) return null;
  // O'rtasi ajratilgan katta yo'l: ikkala qatnov qismidagi chorrahalar bitta chorraha hisoblanadi
  const c0 = { lat: g.lat[best], lng: g.lng[best] }, set = new Set([best]), todo = [best];
  while (todo.length) { const u = todo.pop()!; for (let e = g.off[u]; e < g.off[u + 1]; e++) { const v = g.tgt[e]; if (set.has(v) || g.off[v + 1] - g.off[v] < 3) continue; const A = { lat: g.lat[v], lng: g.lng[v] }, near1 = meters0(c0, A), one = [u, v].some((w) => { for (let f = g.off[w]; f < g.off[w + 1]; f++) if (g.flag[f] & 1) return true; return false; }); if (near1 <= 14 || (one && near1 <= 52 && dist(g.lat[u], g.lng[u], A.lat, A.lng) <= 45)) { set.add(v); todo.push(v); } } }
  const ids = [...set], at = { lat: ids.reduce((s, u) => s + g.lat[u], 0) / ids.length, lng: ids.reduce((s, u) => s + g.lng[u], 0) / ids.length }, R = Math.max(24, ...ids.map((u) => dist(at.lat, at.lng, g.lat[u], g.lng[u]) + 6)), arms: Arm[] = [];
  for (const u of near(at, R)) for (let e = g.off[u]; e < g.off[u + 1]; e++) {
    const v = g.tgt[e], A = { lat: g.lat[u], lng: g.lng[u] }, B = { lat: g.lat[v], lng: g.lng[v] }; if (meters0(at, B) <= R || g.flag[e] & 4) continue;
    const L = meters0(A, B), k = Math.min(0.9, Math.max(0, R + 14 - meters0(at, A)) / (L || 1)), q = { lat: A.lat + (B.lat - A.lat) * k, lng: A.lng + (B.lng - A.lng) * k }, dir = bearing(at, q);
    let back = -1; for (let f = g.off[v]; f < g.off[v + 1]; f++) if (g.tgt[f] === u) back = f;
    let arm = arms.find((a) => Math.abs(swing(a.dir, dir)) < 32); if (!arm) arms.push(arm = { dir, into: null, out: null });
    if (!(g.flag[e] & 1)) arm.out ??= q; if (back >= 0 && !(g.flag[back] & 1)) arm.into ??= q;
  }
  return arms.length > 2 ? { at, arms, nodes: ids.map((u) => ({ lat: g.lat[u], lng: g.lng[u] })) } : null;
}
const fast = (g: Graph, u: number) => { let m = 0; for (let e = g.off[u]; e < g.off[u + 1]; e++) m = Math.max(m, dist(g.lat[u], g.lng[u], g.lat[g.tgt[e]], g.lng[g.tgt[e]]) / (g.wt[e] || 1)); return m; };
/** Chiziqdagi eng keskin burilgan nuqta: chorraha */
export function turnAt(pts: LatLng[]): number {
  let at = Math.max(0, Math.min(pts.length - 1, 1)), most = -1;
  for (let i = 1; i < pts.length - 1; i++) { const s = Math.abs(swing(bearing(away(pts, i, 15, -1), pts[i]), bearing(pts[i], away(pts, i, 15, 1)))); if (s > most + 1) { most = s; at = i; } }
  return at;
}
/** Shu nuqtadan shu tomonga o'tadigan yo'l bo'laklari (12 m ichida, eng yaqini) */
function edgesAt(g: Graph, p: LatLng, dir: number): number[] {
  const k = Math.cos((p.lat * Math.PI) / 180), cx = Math.floor(p.lat / CELL), cy = Math.floor(p.lng / CELL), all: { e: number; d: number }[] = [];
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const u of g.grid.get(x * 100000 + y) ?? []) for (let e = g.off[u]; e < g.off[u + 1]; e++) {
    const v = g.tgt[e], dx = (g.lng[v] - g.lng[u]) * k, dy = g.lat[v] - g.lat[u], t = Math.max(0, Math.min(1, ((p.lng - g.lng[u]) * k * dx + (p.lat - g.lat[u]) * dy) / (dx * dx + dy * dy || 1e-15)));
    const d = dist(p.lat, p.lng, g.lat[u] + dy * t, g.lng[u] + (g.lng[v] - g.lng[u]) * t), to = (Math.atan2(dx, dy) * 180) / Math.PI;
    if (d <= 12 && Math.abs(swing(to, dir)) < 40) all.push({ e, d });
  }
  const best = Math.min(...all.map((x) => x.d));
  return all.filter((x) => x.d <= best + 1).map((x) => x.e);
}

const meters0 = (a: LatLng, b: LatLng) => dist(a.lat, a.lng, b.lat, b.lng);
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
      if (g.flag[e] & 4) continue;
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

/** Mashina shu nuqtaga eng yaqin qayerda to'xtay oladi (faqat mashina yuradigan ko'cha) */
export async function curb(p: LatLng): Promise<{ at: LatLng; m: number } | null> {
  const g = await loadGraph();
  if (!g) return null;
  if (!g.rev) prepare(g);
  const s = sides(g, p, undefined, false), b = s && s.d <= 800 && s.list.reduce((a, x) => (x.add < a.add ? x : a));
  return s && b ? { at: b.at, m: s.d } : null;
}
/** Atrofdagi (`max` metrgacha) mashina to'xtay oladigan joylar: har bir ochiq ko'chaning eng yaqin nuqtasi va ikki uchi, yaqinidan boshlab */
export async function curbs(p: LatLng, max: number): Promise<LatLng[]> {
  const g = await loadGraph();
  if (!g) return [];
  const k = Math.cos((p.lat * Math.PI) / 180), cx = Math.floor(p.lat / CELL), cy = Math.floor(p.lng / CELL), all: { at: LatLng; d: number }[] = [], seen = new Set<string>();
  const add = (lat: number, lng: number) => { const d = dist(p.lat, p.lng, lat, lng), id = `${lat.toFixed(4)},${lng.toFixed(4)}`; if (d > max || seen.has(id)) return; seen.add(id); all.push({ at: { lat, lng }, d }); };
  for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const u of g.grid.get(x * 100000 + y) ?? []) for (let e = g.off[u]; e < g.off[u + 1]; e++) {
    if (g.flag[e] & 5) continue;
    const v = g.tgt[e], dx = (g.lng[v] - g.lng[u]) * k, dy = g.lat[v] - g.lat[u];
    const t = Math.max(0, Math.min(1, ((p.lng - g.lng[u]) * k * dx + (p.lat - g.lat[u]) * dy) / (dx * dx + dy * dy || 1e-15)));
    add(g.lat[u] + dy * t, g.lng[u] + (g.lng[v] - g.lng[u]) * t); add(g.lat[u], g.lng[u]); add(g.lat[v], g.lng[v]);
  }
  return all.sort((a, b) => a.d - b.d).slice(0, 60).map((x) => x.at);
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
 * Yo'l "narxi": asosiy yo'l — bir barobar, mahalla ichidagi ko'cha esa undan ancha qimmat. Mashina asosiy yo'ldan yuradi,
 * ichki ko'chaga faqat boshida va oxirida yoki juda ko'p yo'l qisqaradigan bo'lsa kiradi. Chegarasi bor: uzoqdan aylanib ketmaydi.
 */
const kmhOf = (m: number, sec: number) => (m / (sec || 1)) * 3.6;
/** Necha barobar qimmat: tuman yo'li, mahallalararo yo'l, ichki ko'cha, tuproq yo'l. `enter` — asosiy yo'ldan ichkariga kirish */
interface Taste { mid: number; small: number; inner: number; rough: number; enter: number }
const MAIN_ROADS: Taste = { mid: 1.2, small: 2, inner: 3, rough: 3.6, enter: 3 };
/** Asosiy yo'l juda uzoqdan aylantirsa: yumshoqroq hisob */
const SOFT: Taste = { mid: 1.15, small: 1.35, inner: 1.55, rough: 1.9, enter: 1 };
const classCost = (v: number, q: Taste) => (v > 50 ? 1 : v > 40 ? q.mid : v > 31 ? q.small : v > 26 ? q.inner : q.rough);
/** Asosiy yo'l: shaharlararo, tuman va mahallalarni bog'laydigan yo'llar */
const isMain = (v: number) => v > 40;
const roadCost0 = (m: number, sec: number, q: Taste) => (m / BEST) * classCost(kmhOf(m, sec), q);
const BEST = 30 + 0.45 * 90;

/** Yo'ldagi burilish: haydovchiga ovoz bilan aytiladi. `exit` — aylanma harakatdan nechanchi chiqish. */
export interface Turn { lat: number; lng: number; kind: 'left' | 'right' | 'back' | 'ring'; exit?: number }
/** `road` — faqat mashina yuradigan qismi: nuqtadan ko'chagacha bo'lgan joysiz */
export interface OfflineRoute { points: LatLng[]; road: LatLng[]; meters: number; seconds: number; turns: Turn[]; /** loy bo'lishi mumkin bo'lgan qismlari */ mud?: LatLng[][] }
/** `plain` — admin chizgan yo'nalish uchun: loy ham, o'rganilgan chetlab o'tishlar ham hisobga olinmaydi. `mud` — loydan qo'rqmaydi: haydovchi o'zi tanlagan qisqa yo'l */
export interface Way { plain?: boolean; mud?: boolean; /** admin chizyapti: ko'cha bo'ylab eng qisqasi, bir tomonlama yoki yopiqligidan qat'i nazar */ draw?: boolean }

/** Yo'l bo'yicha marshrut. Topilmasa null. `heading` — mashina hozir qaysi tomonga yurayotgani (0 — shimol, 90 — sharq). */
export async function offlineRoute(from: LatLng, to: LatLng, heading?: number, way?: Way): Promise<OfflineRoute | null> {
  const g = await loadGraph();
  return g && findRoute(g, from, to, false, heading, way);
}

const bearing = (a: LatLng, b: LatLng) => (Math.atan2((b.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180), b.lat - a.lat) * 180) / Math.PI;
/** Ikki yo'nalish farqi: −180…180, musbat — o'ngga */
const swing = (a: number, b: number) => ((b - a + 540) % 360) - 180;
function prepare(g: Graph) {
  const m = g.tgt.length, src = new Uint32Array(m), rev = new Int32Array(m).fill(-1);
  for (let u = 0; u < g.n; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) src[e] = u;
  for (let e = 0; e < m; e++) for (let f = g.off[g.tgt[e]]; f < g.off[g.tgt[e] + 1]; f++) if (g.tgt[f] === src[e]) { rev[e] = f; break; }
  g.src = src; g.rev = rev;
}

/** Marshrut boshlanadigan yoki tugaydigan bo'lak: `e` bo'yicha yurilganda, boshidan `m` metrda */
interface Side { e: number; at: LatLng; m: number; len: number; add: number }
/**
 * Nuqta yonidagi yo'l bo'laklari. O'rtasi ajratilgan katta yo'lda ikkala qatnov qismi ham olinadi: yo'lovchi yo'lning
 * narigi tomoniga o'ta oladi, mashina esa o'zi yurayotgan tomondan chiqadi.
 */
function sides(g: Graph, p: LatLng, heading: number | undefined, wrong: boolean): { list: Side[]; d: number } | null {
  const k = Math.cos((p.lat * Math.PI) / 180), cx = Math.floor(p.lat / CELL), cy = Math.floor(p.lng / CELL);
  const all: { e: number; t: number; d: number; at: LatLng; dir: number }[] = [];
  let bd = Infinity;
  for (let r = 1; r <= 3 && !(bd < (r - 1) * 300); r++) {
    all.length = 0; bd = Infinity;
    for (let x = cx - r; x <= cx + r; x++) for (let y = cy - r; y <= cy + r; y++) for (const u of g.grid.get(x * 100000 + y) ?? []) for (let e = g.off[u]; e < g.off[u + 1]; e++) {
      if (g.flag[e] & 4 && !wrong) continue;
      const v = g.tgt[e], dx = (g.lng[v] - g.lng[u]) * k, dy = g.lat[v] - g.lat[u];
      const t = Math.max(0, Math.min(1, ((p.lng - g.lng[u]) * k * dx + (p.lat - g.lat[u]) * dy) / (dx * dx + dy * dy || 1e-15)));
      const at = { lat: g.lat[u] + dy * t, lng: g.lng[u] + (g.lng[v] - g.lng[u]) * t }, d = dist(p.lat, p.lng, at.lat, at.lng);
      if (d < bd) bd = d;
      if (d <= bd + 35) all.push({ e, t, d, at, dir: (Math.atan2(dx, dy) * 180) / Math.PI });
    }
  }
  if (!all.length) return null;
  // Uzun ko'chaning narigi uchi qidiruv katagidan tashqarida bo'lsa, teskari tomoni topilmay qolardi
  const got = new Set(all.map((c) => c.e));
  for (const c of [...all]) { const q = g.rev![c.e]; if (q >= 0 && !got.has(q) && (wrong || !(g.flag[q] & 4))) { got.add(q); all.push({ ...c, e: q, t: 1 - c.t, dir: swing(0, c.dir + 180) }); } }
  const main = all.reduce((a, b) => (b.d < a.d ? b : a)), list: Side[] = [];
  for (const c of all) {
    if (g.flag[c.e] & 1 && !wrong) continue;
    const turn = Math.abs(swing(main.dir, c.dir)), along = Math.min(turn, 180 - turn);
    const twin = c.d <= bd + 35 && along < 25 && c.t > 0 && c.t < 1; // yonma-yon qatnov qismi
    if (c.d > bd + 2 && !twin) continue;
    const len = dist(g.lat[g.src![c.e]], g.lng[g.src![c.e]], g.lat[g.tgt[c.e]], g.lng[g.tgt[c.e]]);
    let add = Math.max(0, c.d - bd) * (heading == null ? 8 : 3);
    if (heading != null && Math.abs(swing(heading, c.dir)) > 110) { // orqaga: katta yo'lda qayrilish qiyin va xavfli
      const kmh = (len / (g.wt[c.e] || 1)) * 3.6;
      add += g.flag[g.rev![c.e]] & 1 ? 6000 : kmh > 50 ? 1200 : 350;
    }
    list.push({ e: c.e, at: c.at, m: len * c.t, len, add });
  }
  return { list, d: bd };
}

let mode: Way = {}; // shu hisob uchun (hisob uzilmay bajariladi)
const MUDDY = 8; // loy yo'l shuncha barobar qimmat: boshqa yo'l bo'lmasagina
/** O'rganilgan chorraha: shu tomonga burilish taxminan 2 km ortiq yo'lga teng */
const SOFT_TURN = 28;
/** shortest=true: faqat masofa bo'yicha (tekshirish uchun) */
export function findRoute(g: Graph, from: LatLng, to: LatLng, shortest = false, heading?: number, way?: Way): OfflineRoute | null {
  const r = bestRoute(g, from, to, shortest, heading, way);
  if (!r || !g.mud || shortest || way?.mud || way?.plain || way?.draw) return r;
  // Loyni aylanib o'tish juda uzoq bo'lsa (ikki barobardan va 2 km dan ko'p), yo'l qisqasidan tuziladi, haydovchi ogohlantiriladi
  const q = bestRoute(g, from, to, false, heading, { mud: true });
  if (q && r.meters > q.meters * 2 && r.meters > q.meters + 2000) return q;
  return r;
}
function bestRoute(g: Graph, from: LatLng, to: LatLng, shortest = false, heading?: number, way?: Way): OfflineRoute | null {
  mode = way ?? {};
  if (way?.draw) { if (!g.rev) prepare(g); return search(g, from, to, true, undefined, true, true); }
  if (!g.rev) prepare(g);
  // Avval qoida bo'yicha; topilmasa — keskin qayrilish bilan; u ham bo'lmasa (xarita xatosi) — taqiqlangan bo'lakdan (juda qimmat)
  if (!shortest) {
    // Asosiy yo'l afzal, lekin eng qisqa yo'ldan 30 % (kamida 300 m) dan ortiq uzaytirmaydi: narx ham, vaqt ham oshib ketmasin
    const r = search(g, from, to, false, heading, false, false);
    const s = r && search(g, from, to, true, heading, false, false);
    if (r && s && r.meters > Math.max(s.meters * 1.3, s.meters + 300)) { const c = search(g, from, to, false, heading, false, false, SOFT); return c && c.meters < r.meters * 0.93 ? c : r; }
    if (r) return r;
  }
  return search(g, from, to, shortest, heading, false, false) ?? search(g, from, to, shortest, heading, false, true) ?? search(g, from, to, shortest, heading, true, true);
}
function search(g: Graph, from: LatLng, to: LatLng, shortest: boolean, heading: number | undefined, wrong: boolean, loose: boolean, taste = MAIN_ROADS): OfflineRoute | null {
  const A = sides(g, from, heading, wrong), B = sides(g, to, undefined, wrong);
  if (!A || !B || A.d > 800 || B.d > 800 || !A.list.length || !B.list.length) return null;
  const { off, tgt, wt, flag, lat, lng } = g, src = g.src!, rev = g.rev!, m = tgt.length;
  const elen = (e: number) => dist(lat[src[e]], lng[src[e]], lat[tgt[e]], lng[tgt[e]]);
  const liked = (e: number) => !!g.mul && g.mul[e] < 0.76; // admin «shu yo'ldan yursin» degan yo'l: turi qanday bo'lsa ham eng afzal
  const price = (e: number, len: number) => (shortest ? len / BEST : liked(e) ? (len / BEST) * PREFER : g.prior?.[e] ? (len / BEST) * PRIOR * Math.max(1, g.mul?.[e] ?? 1) : roadCost0(len, wt[e], taste) * (g.mul?.[e] ?? 1) * (len / (wt[e] || 1) < 4.3 ? 2.2 : 1)) * (flag[e] & 5 && !mode.draw ? 25 : 1) * muddy(e) * (g.works?.[e] && !mode.plain && !mode.draw && !shortest ? 3 : 1); // hovli va yoqilg'i shoxobchasi orqali kesib o'tilmaydi
  const muddy = (e: number) => (g.mud?.[e] && !mode.mud && !mode.plain && !shortest ? MUDDY : 1);
  const part = (s: Side, len: number) => (s.len ? (price(s.e, s.len) * len) / s.len : 0);
  const cost = new Float64Array(m).fill(Infinity), prev = new Int32Array(m).fill(-1), done = new Uint8Array(m), first = new Map<number, Side>(), goal = new Map<number, Side[]>();
  const h = new Heap(), guess = (i: number) => (Math.max(0, dist(lat[i], lng[i], to.lat, to.lng) - B.d - 45) / BEST) * (shortest ? 1 : g.minMul ?? 1);
  let best = Infinity, last = -1, fin: Side | null = null, head: Side | null = null; // last = -1: boshlangan bo'lakning o'zida tugaydi
  for (const b of B.list) (goal.get(src[b.e]) ?? goal.set(src[b.e], []).get(src[b.e])!).push(b);
  for (const a of A.list) {
    for (const b of B.list) if (a.e === b.e && b.m >= a.m) { const c = part(a, b.m - a.m) + (a.add + b.add) / 50; if (c < best) { best = c; last = -1; fin = b; head = a; } }
    const c = part(a, a.len - a.m) + a.add / 50;
    if (c < cost[a.e]) { cost[a.e] = c; first.set(a.e, a); h.push(c + guess(tgt[a.e]), a.e); }
  }
  const dirOf = (e: number) => (Math.atan2((lng[tgt[e]] - lng[src[e]]) * Math.cos((lat[src[e]] * Math.PI) / 180), lat[tgt[e]] - lat[src[e]]) * 180) / Math.PI;
  /**
   * ORQAGA QAYRILISH: oxirgi 60 metr ichida mashina teskari tomonga buriladimi. Navigatorlardagidek:
   * ajratgich tugagan yoki yo'llar qo'shilgan joyda keskin qayrilib bo'lmaydi; ajratgich oralig'idan yoki chorrahadan mumkin, lekin faqat boshqa qulay yo'l bo'lmasa.
   */
  const back = (e: number, f: number): number => {
    const df = dirOf(f), v = tgt[e];
    if (g.uturn?.some((b) => dist(b.lat, b.lng, lat[v], lng[v]) < 55)) return 2;
    let p = e, mid = 0, mild = Math.abs(swing(dirOf(e), df));
    if (mild > 150) mid = -1;
    else for (;;) {
      if (elen(p) > 60 - mid) break;
      mid += elen(p);
      const q = prev[p];
      if (q < 0 || first.has(p)) return 0;
      mild = Math.max(mild, Math.abs(swing(dirOf(q), dirOf(p)))); p = q;
      if (Math.abs(swing(dirOf(p), df)) > 150) break;
      if (mid >= 60) return 0;
    }
    if (mid >= 0 && Math.abs(swing(dirOf(p), df)) <= 150) return 0;
    if (g.noBack?.some((b) => dist(b.lat, b.lng, lat[v], lng[v]) < 65)) return loose ? 150 : Infinity;
    const slow = (x: number) => (elen(x) / (wt[x] || 1)) * 3.6 < 40 && !(flag[rev[x]] & 1);
    if (mid < 0 || mild > 125) return slow(e) && slow(f) ? 12 : loose ? 100 : Infinity; // keskin burchak: faqat kichik ko'chada
    return 14; // ajratgich oralig'i yoki chorraha: 1 km cha ortiq yo'lga teng
  };
  /** Safar shu boshi berk ko'chaning o'zida boshlanganmi: shundagina undan qaytib chiqiladi. Burilib olish uchun boshi berk ko'chaga atay kirilmaydi */
  const stuck = (e: number) => { for (let p = e; ; p = prev[p]) { if (first.has(p) || prev[p] < 0) return true; if (off[src[p] + 1] - off[src[p]] > 2) return false; } };
  /** e dan f ga o'tish narxi; mumkin bo'lmasa cheksiz */
  const turnCost = (e: number, f: number) => {
    const v = tgt[e], deg = off[v + 1] - off[v];
    if (flag[f] & 5 && !wrong) return Infinity;
    if (f === rev[e] && g.uturn?.some((b) => dist(b.lat, b.lng, lat[v], lng[v]) < 22)) return 3; // «qayrilish joyi» belgisi
    if (f === rev[e]) return deg === 1 ? (stuck(e) ? 4 : 30) : wrong ? 4 : Infinity; // yo'l o'rtasida yoki chorrahada orqaga qaytilmaydi, faqat boshi berk joyda
    if (g.ban.size && g.ban.get(v)?.has(`${src[e]},${tgt[f]}`)) return wrong ? 20 : Infinity;
    const bans = g.noTurn?.get(f); let learned = 0;
    if (bans) for (const b of bans) if (!b.soft || (!mode.plain && !shortest)) for (let p = e, mid = 0; ;) { // admin: shu ko'chadan kelib bu yerga burilib bo'lmaydi
      if (b.from.has(p)) { if (b.soft) { learned = SOFT_TURN; break; } return wrong ? 20 : Infinity; }
      mid += elen(p);
      if (mid > b.span || first.has(p) || prev[p] < 0) break;
      p = prev[p];
    }
    if (learned) return learned;
    if (deg < 3 || shortest) return 0;
    const k = Math.cos((lat[v] * Math.PI) / 180), ax = (lng[v] - lng[src[e]]) * k, ay = lat[v] - lat[src[e]], bx = (lng[tgt[f]] - lng[v]) * k, by = lat[tgt[f]] - lat[v];
    const cos = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1e-12);
    return cos > 0.75 ? 0 : cos < -0.8 ? 2.5 : ax * by - ay * bx > 0 ? 0.8 : 0.4; // chapga burilish o'ngga qaraganda qiyinroq
  };
  /** Asosiy yo'ldan ichki ko'chaga burilish: ikki asosiy yo'l orasida ichkaridan «kesib o'tish» shunga arzimasa, qilinmaydi */
  const leave = (e: number, f: number) => (isMain(kmhOf(elen(e), wt[e])) && !isMain(kmhOf(elen(f), wt[f])) && !liked(f) ? taste.enter : 0);
  const pass = (e: number, f: number) => { const t = turnCost(e, f); if (t === Infinity || shortest || f === rev[e]) return t; const n = off[tgt[e] + 1] - off[tgt[e]]; return n < 3 && elen(e) > 60 ? t : t + back(e, f) + leave(e, f); };
  let steps = 0;
  while (h.size) {
    if (h.k[0] >= best) break;
    const e = h.pop();
    if (done[e]) continue;
    done[e] = 1;
    if (++steps > 900000) return null;
    const v = tgt[e];
    for (const b of goal.get(v) ?? []) { const c = cost[e] + pass(e, b.e) + part(b, b.m) + b.add / 50; if (c < best) { best = c; last = e; fin = b; } }
    for (let f = off[v]; f < off[v + 1]; f++) {
      if (done[f]) continue;
      const t = pass(e, f);
      if (t === Infinity) continue;
      const nd = cost[e] + t + price(f, elen(f)) + (shortest || !g.wait ? 0 : (g.wait.get(f) ?? 0) * 0.16);
      if (nd < cost[f]) { cost[f] = nd; prev[f] = e; first.delete(f); h.push(nd + guess(tgt[f]), f); }
    }
  }
  if (!fin) return null;
  const path: number[] = [];
  if (last >= 0) { for (let e = last; e !== -1; e = first.has(e) ? -1 : prev[e]) path.push(e); path.reverse(); head = first.get(path[0])!; }
  const start = head!, end = fin, P = (i: number) => ({ lat: lat[i], lng: lng[i] });
  const road = [start.at, ...path.map((e) => P(tgt[e])), end.at];
  const wt1 = (e: number) => wt[e] * (g.slow?.[e] ?? 1);
  let seconds = path.length ? (wt1(start.e) * (start.len - start.m)) / (start.len || 1) + (wt1(end.e) * end.m) / (end.len || 1) : (wt1(start.e) * (end.m - start.m)) / (start.len || 1);
  path.forEach((e, i) => { if (i) seconds += wt1(e); });
  if (g.wait) for (const e of new Set([...path, end.e])) seconds += g.wait.get(e) ?? 0;
  const points: LatLng[] = [{ lat: from.lat, lng: from.lng }, ...road, { lat: to.lat, lng: to.lng }].filter((p, i, l) => !i || dist(p.lat, p.lng, l[i - 1].lat, l[i - 1].lng) > 0.5);
  if (points.length < 2) points.push({ lat: to.lat, lng: to.lng });
  let len = 0;
  for (let i = 1; i < points.length; i++) len += dist(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  const mud: LatLng[][] = [];
  if (g.mud && !mode.plain) { let was = false; (path.length ? [...path, end.e] : [start.e]).forEach((e, i) => { const now = !!g.mud![e]; if (now) { if (!was) mud.push([road[i]]); mud[mud.length - 1].push(road[i + 1]); } was = now; }); }
  const turns = path.length ? turnsOf(g, [...path, end.e], road) : [];
  if (heading != null && road.length > 1) {
    const next = road.find((p) => dist(p.lat, p.lng, road[0].lat, road[0].lng) > 3);
    if (next && Math.abs(swing(heading, bearing(road[0], next))) > 130) turns.unshift({ ...road[0], kind: 'back' });
  }
  return { points, road: road.filter((p, i, l) => !i || dist(p.lat, p.lng, l[i - 1].lat, l[i - 1].lng) > 0.5), meters: len, seconds: seconds + (Math.min(A.d, 800) + Math.min(B.d, 800)) / 8, turns, ...(mud.length ? { mud } : {}) };
}

/** Yo'l chizig'ida `i` nuqtadan `m` metr oldingi yoki keyingi joy */
function away(road: LatLng[], i: number, m: number, step: 1 | -1): LatLng {
  let left = m;
  for (let j = i; road[j + step]; j += step) {
    const a = road[j], b = road[j + step], d = dist(a.lat, a.lng, b.lat, b.lng);
    if (d >= left) { const f = d ? left / d : 0; return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f }; }
    left -= d;
  }
  return road[step > 0 ? road.length - 1 : 0];
}
/** Burilishlar: faqat chorrahada. Yo'lning o'zi egilgan joyda «buriling» deyilmaydi. road[i+1] — list[i] bo'lakning oxiri. */
function turnsOf(g: Graph, list: number[], road: LatLng[]): Turn[] {
  const raw: (Turn & { a: number; done: number; i: number })[] = [], src = g.src!;
  let done = 0, ring: (Turn & { a: number; done: number; i: number }) | null = null;
  for (let i = 0; i + 1 < list.length; i++) {
    const p = road[i + 1], v = g.tgt[list[i]];
    done += dist(road[i].lat, road[i].lng, p.lat, p.lng);
    const inRing = !!(g.flag[list[i]] & 2), toRing = !!(g.flag[list[i + 1]] & 2);
    if (toRing && !inRing) { ring = { ...p, kind: 'ring', exit: 0, a: 0, done, i: i + 1 }; raw.push(ring); continue; }
    if (inRing) { // chiqishlar sanaladi
      if (ring) for (let e = g.off[v]; e < g.off[v + 1]; e++) if (!(g.flag[e] & 3)) { ring.exit!++; break; }
      if (!toRing) ring = null;
      continue;
    }
    let ways = 0;
    for (let e = g.off[v]; e < g.off[v + 1]; e++) if (g.tgt[e] !== src[list[i]] && !(g.flag[e] & 1)) ways++;
    const near = Math.min(18, Math.max(6, dist(p.lat, p.lng, road[i + 2].lat, road[i + 2].lng)));
    const a = swing(bearing(away(road, i + 1, 18, -1), p), bearing(p, away(road, i + 1, near, 1)));
    if (g.off[v + 1] - g.off[v] < 3 && Math.abs(a) < 150) continue;
    if (ways < 2 && Math.abs(a) < 60) continue; // boshqa yo'l yo'q, shunchaki egilgan
    if (Math.abs(a) < 38) continue;
    raw.push({ ...p, kind: Math.abs(a) > 150 ? 'back' : a > 0 ? 'right' : 'left', a, done, i: i + 1 });
  }
  // O'rtasi ajratilgan yo'lda qayrilish: ketma-ket ikki marta bir tomonga — bu «ortga qayrilish»
  const out: typeof raw = [];
  for (const t of raw) {
    const w = out[out.length - 1], gap = w ? t.done - w.done : Infinity;
    if (w && gap < 60 && t.kind !== 'ring' && w.kind !== 'ring') {
      // Ikkala nuqtadan oldingi va keyingi tomon solishtiriladi: 90° bo'lsa — oddiy burilish, 180° ga yaqin bo'lsagina — qayrilish
      const all = swing(bearing(away(road, w.i, 18, -1), road[w.i]), bearing(road[t.i], away(road, t.i, 18, 1)));
      if (Math.abs(all) > 150 && (w.kind === t.kind || w.kind === 'back' || t.kind === 'back')) { out[out.length - 1] = { ...w, kind: 'back', a: all }; continue; }
      if (gap < 28) { out.pop(); if (Math.abs(all) >= 38) out.push({ ...w, i: w.i, kind: all > 0 ? 'right' : 'left', a: all }); continue; }
    }
    out.push(t);
  }
  return out.map(({ lat, lng, kind, exit }) => ({ lat, lng, kind, ...(kind === 'ring' ? { exit: Math.max(1, exit ?? 1) } : {}) }));
}
