// 3D BINOLAR: OpenStreetMap binolarini kichik bo'laklarga (z14 katak) ajratadi. Ilova faqat ekrandagi bo'laklarni yuklaydi.
// Ishlatish: node scripts/buildings.mjs binolar.geojsonseq [public/bino]
// Bo'lak: [[balandlik (0,1 m), lng, lat, dLng, dLat, ...], ...], sonlar 1e-6 gradusda, birinchi nuqtadan keyin farqlar.
import { createReadStream, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
const [, , src, out = 'public/bino'] = process.argv, Z = 2 ** 14;
const tiles = new Map(); let n = 0;
const X = (l) => Math.floor(((l + 180) / 360) * Z), Y = (l) => { const r = (l * Math.PI) / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * Z); };
for await (const line of createInterface({ input: createReadStream(src) })) {
  const s = line.replace(/^\x1e/, '').trim();
  if (!s) continue;
  const f = JSON.parse(s), g = f.geometry, p = f.properties ?? {};
  if (!p.building || p.building === 'no') continue;
  const h = parseFloat(p.height) || (parseFloat(p['building:levels']) || (/^(apartments|hotel|hospital|office|dormitory)$/.test(p.building) ? 4 : /^(school|kindergarten|university|college|public|retail|commercial|mosque|train_station)$/.test(p.building) ? 2 : 1)) * 3.1;
  for (const poly of g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []) {
    const r = poly[0]; if (!r || r.length < 4) continue;
    const o = [Math.round(Math.min(90, Math.max(2.6, h)) * 10)]; let a = 0, b = 0;
    for (const [lng, lat] of r.slice(0, -1)) { const x = Math.round(lng * 1e6), y = Math.round(lat * 1e6); o.push(x - a, y - b); a = x; b = y; }
    const k = `${X(r[0][0])}_${Y(r[0][1])}`; (tiles.get(k) ?? tiles.set(k, []).get(k)).push(o); n++;
  }
}
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
let bytes = 0;
for (const [k, l] of tiles) { const s = JSON.stringify(l); bytes += s.length; writeFileSync(`${out}/${k}.json`, s); }
writeFileSync(`${out}/index.json`, JSON.stringify([...tiles.keys()]));
console.log(`Binolar: ${n} ta, ${tiles.size} bo'lak, ${(bytes / 1e6).toFixed(1)} MB`);
