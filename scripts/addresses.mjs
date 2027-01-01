// MANZILLAR: ko'cha va uy raqamlari, tashkilotlar. OpenStreetMap'dan (osmium export -f geojsonseq) src/assets/map/manzil.ugr yasaydi.
// Ishga tushirish: node scripts/addresses.mjs manzil.geojsonseq [chiqish]
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { gzipSync } from 'node:zlib';

const [, , src, out = 'src/assets/map/manzil.ugr'] = process.argv;
const KEYS = ['amenity', 'shop', 'tourism', 'leisure', 'healthcare', 'office', 'historic', 'railway', 'aeroway', 'craft', 'club', 'emergency', 'building', 'landuse'];
const SKIP = new Set(['fountain', 'toilets', 'bench', 'parking', 'parking_space', 'atm', 'bureau_de_change', 'waste_basket', 'waste_disposal', 'drinking_water', 'vending_machine', 'payment_terminal', 'shelter', 'no', 'vacant', 'pitch', 'garden', 'grave_yard', 'memorial', 'information', 'swimming_pool', 'telephone', 'post_box']);
// Nomi bor bino va hududlardan faqat odam boradiganlari
const HOMES = new Set(['house', 'detached', 'residential', 'apartments', 'garage', 'garages', 'shed', 'farm', 'farm_auxiliary', 'terrace', 'hut', 'roof']), LAND = new Set(['commercial', 'retail', 'industrial', 'education', 'religious']);
const dist = (a, b, c, d) => Math.hypot((a - c) * 111320, (b - d) * 111320 * Math.cos((a * Math.PI) / 180));
/** Yozuvni tartibga keltirish: BOSH HARFLI nomlar, har xil apostroflar */
const tidy = (s) => {
  s = s.replace(/\s+/g, ' ').replace(/[ʻʼ`´’']/g, '‘').trim().slice(0, 70);
  if (s.length > 4 && s === s.toUpperCase() && /[A-ZА-Я]{4}/.test(s)) s = s.toLowerCase().replace(/(^|[\s(«"-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/ Ko‘?cha(si)?\b/g, ' ko‘cha$1');
  return s.replace(/‘(?=\s|$)/g, '');
};
const mid = (g) => { let a = 90, b = 180, c = -90, d = -180; const go = (x) => { if (typeof x[0] === 'number') { a = Math.min(a, x[1]); c = Math.max(c, x[1]); b = Math.min(b, x[0]); d = Math.max(d, x[0]); } else x.forEach(go); }; go(g.coordinates); return [(a + c) / 2, (b + d) / 2]; };

const streets = new Map(), pois = [], seen = new Set();
let houses = 0;
/** Bir nomli ko'cha har xil qishloqda bo'lishi mumkin: 3 km dan uzog'i alohida ko'cha */
const street = (name, lat, lng) => {
  const n = tidy(name), k = n.toLowerCase();
  let l = streets.get(k); if (!l) streets.set(k, l = []);
  let s = l.find((x) => x.at.some(([a, b]) => dist(a, b, lat, lng) < 3000));
  if (!s) l.push(s = { n, at: [], h: [] });
  if (!s.at.some(([a, b]) => dist(a, b, lat, lng) < 400)) s.at.push([lat, lng]);
  return s;
};
for await (const line of createInterface({ input: createReadStream(src) })) {
  const t = line.replace(/^\x1e/, '').trim();
  if (!t) continue;
  const f = JSON.parse(t), p = f.properties ?? {};
  if (!f.geometry) continue;
  const [lat, lng] = mid(f.geometry);
  if (p.highway && p.name && f.geometry.type === 'LineString') { const c = f.geometry.coordinates, m = c[c.length >> 1]; street(p.name, m[1], m[0]); continue; }
  const no = p['addr:housenumber']?.trim(), st = p['addr:street']?.trim();
  if (no && st && /\d/.test(no) && no.length < 12) {
    const k = `${st}|${no}|${lat.toFixed(4)}|${lng.toFixed(4)}`;
    if (!seen.has(k)) { seen.add(k); street(st, lat, lng).h.push([no.replace(/\s+/g, ''), lat, lng]); houses++; }
  }
  const key = KEYS.find((x) => p[x] && !SKIP.has(p[x]) && !(x === 'building' && HOMES.has(p[x])) && !(x === 'landuse' && !LAND.has(p[x])) && !(x === 'emergency' && p[x] === 'fire_hydrant')), name = p['name:uz'] ?? p.name;
  if (key && name && (key !== 'railway' || p.railway === 'station') && (key !== 'aeroway' || /aerodrome|terminal/.test(p.aeroway))) {
    const alt = [p.name, p['name:ru'], p['name:en'], p.alt_name].filter((x, i, l) => x && x !== name && l.indexOf(x) === i).map((x) => tidy(x)).join('; ').slice(0, 120);
    const k = `${tidy(name)}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
    if (!seen.has(k)) { seen.add(k); pois.push([tidy(name), alt, p[key] === 'yes' ? (key === 'building' ? 'building' : '') : p[key], Math.round(lat * 1e5), Math.round(lng * 1e5), no && st ? `${tidy(st)} ${no}` : '']); }
  }
}
const s = [];
for (const l of streets.values()) for (const x of l) {
  const [la, ln] = x.at[x.at.length >> 1], y0 = Math.round(la * 1e5), x0 = Math.round(ln * 1e5);
  x.h.sort((a, b) => parseInt(a[0]) - parseInt(b[0]) || (a[0] < b[0] ? -1 : 1));
  s.push([x.n, y0, x0, x.h.flatMap(([n, a, b]) => [n, Math.round(a * 1e5) - y0, Math.round(b * 1e5) - x0])]);
}
s.sort((a, b) => (a[0] < b[0] ? -1 : 1));
const buf = gzipSync(JSON.stringify({ v: 1, s, p: pois }), { level: 9 });
console.log({ kocha: s.length, uyli_kocha: s.filter((x) => x[3].length).length, uy: houses, tashkilot: pois.length, KB: Math.round(buf.length / 1024) });
if (houses < Number(process.env.MIN_UY ?? 0)) { console.error('Uy raqamlari juda kam'); process.exit(1); }
// Ma'lumot to'satdan kamayib ketsa (yuklab olish chala bo'lsa), eskisi saqlanadi
let had = 0; try { had = readFileSync(out).length; } catch { /* birinchi marta */ }
if (buf.length < had * 0.6) { console.error('Manzillar juda kam: eskisi qoldirildi'); process.exit(1); }
writeFileSync(out, buf);
