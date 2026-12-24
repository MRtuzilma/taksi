// OpenStreetMap'dan piyodalar yo'llarini ajratib oladi: node scripts/footpaths.mjs yo'llar.geojsonseq [chiqish.json]
// Kirish: "osmium export -f geojsonseq" natijasi (har qatorda bitta yo'l).
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const [, , src, out = 'src/assets/map/foot.json'] = process.argv;
const KINDS = new Set(['footway', 'path', 'pedestrian', 'steps', 'track', 'service', 'cycleway', 'bridleway']);
const ways = [], count = {};
for await (const line of createInterface({ input: createReadStream(src) })) {
  const s = line.replace(/^\x1e/, '').trim();
  if (!s) continue;
  const f = JSON.parse(s), p = f.properties ?? {};
  if (f.geometry?.type !== 'LineString' || !KINDS.has(p.highway)) continue;
  if (p.foot === 'no' || ((p.access === 'private' || p.access === 'no') && !['yes', 'designated', 'permissive'].includes(p.foot))) continue;
  const w = [];
  let a = 0, b = 0;
  for (const [lng, lat] of f.geometry.coordinates) {
    const y = Math.round(lat * 1e5), x = Math.round(lng * 1e5);
    if (w.length && y === a && x === b) continue;
    w.push(y - a, x - b); a = y; b = x;
  }
  if (w.length < 4) continue;
  ways.push(w);
  count[p.highway] = (count[p.highway] ?? 0) + 1;
}
writeFileSync(out, JSON.stringify(ways) + '\n');
console.log(`Piyodalar yo'llari: ${ways.length} ta`, count);
