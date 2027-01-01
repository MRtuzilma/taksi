// YO'L TARMOG'INI YASASH: OpenStreetMap yo'llaridan src/assets/map/roads.ugr fayli.
// Bir tomonlama yo'llar (qatnov qismlari ajratilgan katta yo'llar ham), aylanma harakat va burilish taqiqlari saqlanadi.
// Ishlatish: node scripts/roads.mjs yollar.opl
//   yollar.opl: osmium tags-filter xo.osm.pbf w/highway r/type=restriction -o r.osm.pbf; osmium cat r.osm.pbf -f opl,add_metadata=false -o yollar.opl
import fs from 'fs';
import zlib from 'zlib';

const SRC = process.argv[2], OUT = new URL('../src/assets/map/roads.ugr', import.meta.url);
if (!SRC) { console.error('Kerak: node scripts/roads.mjs yollar.opl'); process.exit(1); }
const KMH = { motorway: 90, trunk: 75, primary: 65, secondary: 55, tertiary: 45, unclassified: 35, residential: 28, living_street: 25, service: 15 };
// Asfaltsiz yoki buzuq yo'l: sekinroq hisoblanadi, marshrut tekis yo'lni tanlaydi
const ROUGH = new Set(['unpaved', 'gravel', 'ground', 'dirt', 'earth', 'sand', 'mud', 'compacted', 'dirt/sand']), BAD = new Set(['bad', 'very_bad', 'horrible', 'very_horrible', 'impassable']);
const speed = (t) => { const v = KMH[(t.highway ?? '').replace('_link', '')]; return v && v < 55 && (ROUGH.has(t.surface) || BAD.has(t.smoothness)) ? (v >= 45 ? 30 : v >= 35 ? 25 : Math.min(v, 22)) : v; };
// Tuproq yo'l: yomg'irdan keyin loy bo'ladi (shag'al va zichlangan yo'l kirmaydi)
const DIRT = new Set(['unpaved', 'ground', 'dirt', 'earth', 'sand', 'mud', 'dirt/sand']);
// Mashina kirmaydigan joy: ruxsat bilan kiriladigan (shaxsiy) yo'l. Piyoda yuriladi. Ko'p qavatli uylar hovlisi ochiq: taksi eshikkacha boradi.
const NO = new Set(['private', 'permit', 'no', 'delivery', 'military']), INNER = new Set(['emergency_access']);
const shut = (t) => (KMH[t.highway] ?? 99) <= 28 && (INNER.has(t.service) || [t.access, t.vehicle, t.motor_vehicle, t.motorcar].some((x) => NO.has(x)));
const GATE = new Set(['gate', 'lift_gate', 'swing_gate', 'sliding_gate', 'block', 'bollard', 'chain', 'jersey_barrier', 'log', 'sally_port', 'kissing_gate', 'turnstile', 'stile']);
const BOX = [60, 40.95, 61.8, 42.05];
const RAD = Math.PI / 180, R = 6371000, K = Math.cos(41.5 * RAD), M = 1; // birlik — metr
const px = (lng) => (lng - 60.9) * RAD * R * K, py = (lat) => (lat - 41.5) * RAD * R;
const xLng = (x) => x / (RAD * R * K) + 60.9, yLat = (y) => y / (RAD * R) + 41.5;
const TOL = 2.5, CELL = 120;

// 1) Tugun va yo'llarni o'qish
const text = (s) => s.replace(/%([0-9a-f]+)%/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
const tags = (s) => Object.fromEntries((s ? s.slice(1).split(',') : []).filter(Boolean).map((t) => t.split('=').map(text)));
const pos = new Map(), ways = [], rules = [], gates = new Set();
for (const line of fs.readFileSync(SRC, 'utf8').split('\n')) {
  if (!line) continue;
  const f = line.split(' '), g = (c) => f.find((x, i) => i && x[0] === c);
  if (line[0] === 'n') {
    pos.set(f[0].slice(1), [px(+g('x').slice(1)), py(+g('y').slice(1))]);
    if (line.includes('barrier=')) { const t = tags(g('T')); if (GATE.has(t.barrier) && ![t.access, t.vehicle, t.motor_vehicle, t.motorcar].includes('yes')) gates.add(f[0].slice(1)); }
  }
  else if (line[0] === 'w') ways.push({ id: f[0].slice(1), t: tags(g('T')), n: (g('N') ?? 'N').slice(1).split(',').filter(Boolean).map((x) => x.slice(1).split('x')[0]) });
  else if (line[0] === 'r') { const t = tags(g('T')); if (t.restriction) rules.push({ kind: t.restriction, m: (g('M') ?? 'M').slice(1).split(',').map((x) => { const [r, role] = x.split('@'); return { type: r[0], ref: r.slice(1), role }; }) }); }
}
const X = [], Y = [], grid = new Map();
const gk = (x, y) => Math.floor(x / TOL) * 1e8 + Math.floor(y / TOL);
/** Shu joydagi tugun (2,5 m ichida bor bo'lsa — o'sha) */
function node(x, y, own = false) {
  if (own) { Y.push(y); return X.push(x) - 1; } // katta yo'l nuqtasi: yonidagi ko'chaga o'zicha ulanmaydi
  let best = -1, bd = TOL;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of grid.get((Math.floor(x / TOL) + i) * 1e8 + Math.floor(y / TOL) + j) ?? []) { const d = Math.hypot(X[n] - x, Y[n] - y); if (d < bd) { bd = d; best = n; } }
  if (best >= 0) return best;
  const n = X.push(x) - 1; Y.push(y);
  const k = gk(x, y); (grid.get(k) ?? grid.set(k, []).get(k)).push(n);
  return n;
}
/** 1 — faqat chizilgan tomonga, -1 — faqat teskari, 0 — ikki tomonga */
const oneWay = (t) => {
  const o = t['oneway:motor_vehicle'] ?? t.oneway;
  if (o === '-1' || o === 'reverse') return -1;
  if (o === 'yes' || o === 'true' || o === '1') return 1;
  return o == null && (t.junction === 'roundabout' || t.junction === 'circular' || t.highway === 'motorway') ? 1 : 0;
};
const edges = new Map(); // "a,b" → { v, way, f: a→b mumkin, r: b→a mumkin }, a < b
const put = (a, c, v, way, one, ring, no, dirt) => {
  if (a === c) return;
  if (a > c) { [a, c] = [c, a]; one = -one; }
  const k = a * 4e6 + c, o = edges.get(k);
  if (o) { o.no &&= no; o.dirt &&= dirt; o.v = Math.max(o.v, v); o.f ||= one >= 0; o.r ||= one <= 0; } else edges.set(k, { v, way, ring, no, dirt, f: one >= 0, r: one <= 0 });
};
// Bir tomonlama va katta yo'llar faqat OpenStreetMap'da ulangan joyida ulanadi: tez yo'l ustidan o'tgan ko'cha chorraha emas
const strict = (v, one) => one !== 0 || v >= 55;
const big = new Set();
for (const w of ways) { const v = KMH[(w.t.highway ?? '').replace('_link', '')]; if (v && strict(v, oneWay(w.t))) for (const n of w.n) big.add(n); }
const lines = [], used = new Map(); // OSM tuguni → bizning tugun
let oneKm = 0;
for (const w of ways) {
  const v = speed(w.t);
  if (!v || w.t.area === 'yes' || w.t.access === 'no' || w.t.motor_vehicle === 'no') continue;
  const no = shut(w.t);
  const one = oneWay(w.t), ring = w.t.junction === 'roundabout' || w.t.junction === 'circular', level = (w.t.bridge && w.t.bridge !== 'no') || (w.t.tunnel && w.t.tunnel !== 'no') ? +(w.t.layer ?? 1) || 1 : 0;
  let was = -1;
  for (const n of w.n) {
    const p = pos.get(n), lng = p && xLng(p[0]), lat = p && yLat(p[1]);
    if (!p || lng < BOX[0] || lng > BOX[2] || lat < BOX[1] || lat > BOX[3]) { was = -1; continue; }
    const i = used.get(n) ?? node(p[0], p[1], big.has(n)); used.set(n, i);
    if (was >= 0 && was !== i) { lines.push([was, i, v, w.id, one, level, ring, no, DIRT.has(w.t.surface)]); if (one) oneKm += Math.hypot(X[i] - X[was], Y[i] - Y[was]) / 1000; }
    was = i;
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
  if (strict(segs[s][2], segs[s][4]) || strict(segs[u][2], segs[u][4])) continue;
  if (segs[s][5] !== segs[u][5]) continue; // ko'prik ustidagi va ostidagi yo'llar ulanmaydi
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
cuts.forEach((l, s) => { l.sort((p, q) => p[0] - q[0]); for (let i = 1; i < l.length; i++) put(l[i - 1][1], l[i][1], segs[s][2], segs[s][3], segs[s][4], segs[s][6], segs[s][7], segs[s][8]); });
// 3) Burilish taqiqlari: qaysi bo'lakdan qaysi bo'lakka o'tib bo'lmaydi
const adj = X.map(() => []); // [qo'shni, km/soat, shu tomonga yurish mumkinmi, OSM yo'li, aylanma harakatmi, mashinaga yopiqmi]
for (const [k, { v, way, ring, f, r, no, dirt }] of edges) { const a = Math.floor(k / 4e6), c = k % 4e6; adj[a].push([c, v, f, way, ring, no, dirt]); adj[c].push([a, v, r, way, ring, no, dirt]); }
// Darvoza yoki to'siq turgan kichik yo'l: mashina undan o'tmaydi
let gated = 0;
for (const o of gates) { const i = used.get(o); if (i == null || !adj[i].length || adj[i].some((q) => q[1] > 28)) continue; gated++; for (const q of adj[i]) { q[5] = true; adj[q[0]].find((x) => x[0] === i)[5] = true; } }
const bans = [];
for (const { kind, m } of rules) {
  const from = m.filter((x) => x.role === 'from').map((x) => x.ref), to = m.filter((x) => x.role === 'to').map((x) => x.ref), via = m.filter((x) => x.role === 'via' && x.type === 'n').map((x) => used.get(x.ref))[0];
  if (via == null || !from.length || !to.length) continue;
  const no = kind.startsWith('no_');
  for (const [a, , , w] of adj[via]) if (from.includes(w)) for (const [c, , , o] of adj[via]) if ((no ? to.includes(o) : !to.includes(o)) && (c !== a || kind === 'no_u_turn')) bans.push([a, via, c]);
}
// To'g'ri yo'ldagi ortiqcha nuqtalar olinadi (0,6 m aniqlik), fayl kichik va hisob tez bo'ladi
const fixed = new Set(bans.flat());
let dropped = 0;
for (let again = true; again;) {
  again = false;
  for (let i = 0; i < X.length; i++) {
    if (adj[i].length !== 2 || fixed.has(i)) continue;
    const [p, q] = adj[i], a = p[0], c = q[0];
    if (a === c || p[1] !== q[1] || p[4] !== q[4] || !p[5] !== !q[5] || !p[6] !== !q[6] || adj[a].some((x) => x[0] === c)) continue;
    const ai = adj[a].find((x) => x[0] === i), ci = adj[c].find((x) => x[0] === i);
    if (ai[2] !== q[2] || ci[2] !== p[2]) continue; // yo'nalishi bir xil bo'lsagina
    const dx = X[c] - X[a], dy = Y[c] - Y[a], L = Math.hypot(dx, dy);
    if (L > 260 || Math.abs((X[i] - X[a]) * dy - (Y[i] - Y[a]) * dx) / L > 0.6) continue;
    ai[0] = c; ci[0] = a; adj[i] = []; dropped++; again = true;
  }
}
// 4) Alohida qolgan bo'laklar: 60 m ichida katta tarmoqqa ulanadi, aks holda tashlanadi
const comp = new Int32Array(X.length).fill(-1), size = [];
for (let i = 0; i < X.length; i++) if (comp[i] < 0 && adj[i].length) { const c = size.length, st = [i]; comp[i] = c; let n = 0; while (st.length) { const u = st.pop(); n++; for (const [o] of adj[u]) if (comp[o] < 0) { comp[o] = c; st.push(o); } } size.push(n); }
const main = size.indexOf(Math.max(...size)), keep = new Set([main]);
const near = new Map(), NC = 60 / M;
for (let i = 0; i < X.length; i++) if (comp[i] === main && adj[i].every((q) => q[1] < 55 && q[2])) { const k = Math.floor(X[i] / NC) * 1e8 + Math.floor(Y[i] / NC); (near.get(k) ?? near.set(k, []).get(k)).push(i); }
const link = new Map();
for (let i = 0; i < X.length; i++) if (comp[i] >= 0 && comp[i] !== main && adj[i].every((q) => q[1] < 55 && q[2])) for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (const n of near.get((Math.floor(X[i] / NC) + x) * 1e8 + Math.floor(Y[i] / NC) + y) ?? []) { const d = Math.hypot(X[i] - X[n], Y[i] - Y[n]); if (d < NC && d < (link.get(comp[i])?.d ?? Infinity)) link.set(comp[i], { d, i, n }); }
for (const [c, l] of link) { keep.add(c); adj[l.i].push([l.n, 10, true]); adj[l.n].push([l.i, 10, true]); }
// Yopiq joy ortida qolgan kichik bo'laklarga ham mashina yetib bora olmaydi: ular ham piyoda
const isle = new Int32Array(X.length).fill(-1), part = [];
for (let i = 0; i < X.length; i++) if (isle[i] < 0 && comp[i] >= 0 && keep.has(comp[i])) { const c = part.length, st = [i]; let km = 0; isle[i] = c; const l = []; while (st.length) { const u = st.pop(); l.push(u); for (const [o, , , , , no] of adj[u]) { if (no) continue; km += Math.hypot(X[u] - X[o], Y[u] - Y[o]) / 2000; if (isle[o] < 0) { isle[o] = c; st.push(o); } } } part.push({ km, l }); }
const top = part.reduce((a, b) => (b.km > a.km ? b : a));
let cut = 0;
for (const q of part) if (q !== top && q.km < 5) { cut += q.km; for (const u of q.l) for (const e of adj[u]) e[5] = true; }
let shutKm = 0; adj.forEach((l, i) => l.forEach((e) => { if (e[5] && comp[i] >= 0 && keep.has(comp[i])) shutKm += Math.hypot(X[i] - X[e[0]], Y[i] - Y[e[0]]) / 2000; }));
console.log({ darvoza: gated, yopiq_km: Math.round(shutKm), ortida_km: Math.round(cut), katta_bolaklar: part.filter((q) => q !== top && q.km >= 5).map((q) => Math.round(q.km)) });
// 5) Yozish: UGR2 — tugunlar, qo'shnilar, vaqt, belgi (1 — taqiqlangan tomon, 2 — aylanma harakat, 4 — mashina kirmaydi, 8 — tuproq yo'l) va burilish taqiqlari
const id = new Int32Array(X.length).fill(-1); let n = 0;
for (let i = 0; i < X.length; i++) if (comp[i] >= 0 && keep.has(comp[i])) id[i] = n++;
const real = [...id.keys()].filter((i) => id[i] >= 0), m = real.reduce((a, i) => a + adj[i].length, 0), turn = bans.filter((b) => b.every((i) => id[i] >= 0));
const pad = Math.ceil(m / 4) * 4, out = Buffer.alloc(16 + n * 8 + (n + 1) * 4 + m * 8 + pad + turn.length * 12);
out.write('UGR2', 0); out.writeUInt32LE(n, 4); out.writeUInt32LE(m, 8); out.writeUInt32LE(turn.length, 12);
let p = 16, e = 0, km = 0;
for (const i of real) { out.writeInt32LE(Math.round(yLat(Y[i]) * 1e6), p); out.writeInt32LE(Math.round(xLng(X[i]) * 1e6), p + 4); p += 8; }
const offs = p, tg = offs + (n + 1) * 4, wt = tg + m * 4, fl = wt + m * 4;
real.forEach((i, k) => { out.writeUInt32LE(e, offs + k * 4); for (const [o, v, ok, , ring, no, dirt] of adj[i]) { const d = Math.hypot(X[i] - X[o], Y[i] - Y[o]) * M; km += d / 2000; out.writeUInt32LE(id[o], tg + e * 4); out.writeFloatLE(d / (v / 3.6), wt + e * 4); out[fl + e] = (ok ? 0 : 1) + (ring ? 2 : 0) + (no ? 4 : 0) + (dirt ? 8 : 0); e++; } });
out.writeUInt32LE(e, offs + n * 4);
turn.flat().forEach((i, k) => out.writeUInt32LE(id[i], fl + pad + k * 4));
fs.writeFileSync(OUT, zlib.gzipSync(out, { level: 9 }));
if (n < 20000 || oneKm < 50) { console.error('Yo\'l tarmog\'i to\'liq emas', { n, oneKm }); process.exit(1); }
console.log({ tugun: n, qirra: m, chorraha: crossings, uzunlik_km: Math.round(km), bir_tomonlama_km: Math.round(oneKm), burilish_taqiqi: turn.length, soddalashdi: dropped, bolaklar: size.length, ulandi: link.size, tashlandi: size.length - keep.size, tashlangan_tugun: size.reduce((a, s, c) => a + (keep.has(c) ? 0 : s), 0), MB: +(fs.statSync(OUT).size / 1e6).toFixed(2) });
