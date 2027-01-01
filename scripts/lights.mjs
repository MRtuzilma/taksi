// SVETOFORLAR: OpenStreetMap'dan (opl) chorraha bo'yicha bitta belgi qilib src/assets/map/svetofor.json ga yozadi.
// Ishga tushirish: node scripts/lights.mjs yollar.opl [chiqish]
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const [, , src, out = 'src/assets/map/svetofor.json'] = process.argv, NEAR = 50;
const all = [], cams = [];
for await (const l of createInterface({ input: createReadStream(src) })) {
  if (l[0] === 'n' && /[T,]highway=speed_camera(,| |$)/.test(l)) {
    const x = l.match(/ x(-?[\d.]+) y(-?[\d.]+)/), v = +(l.match(/[T,]maxspeed=(\d+)/)?.[1] ?? 0);
    // Ikki tomonga qaragan kamera bitta belgi
    if (x && !cams.some((c) => Math.hypot((c[0] / 1e5 - +x[2]) * 111320, (c[1] / 1e5 - +x[1]) * 83300) < 50)) cams.push([Math.round(+x[2] * 1e5), Math.round(+x[1] * 1e5), v]);
  }
  if (l[0] !== 'n' || !/[T,](highway|crossing)=traffic_signals(,| |$)/.test(l)) continue;
  const x = l.match(/ x(-?[\d.]+) y(-?[\d.]+)/);
  if (x) all.push([+x[2], +x[1]]);
}
// Chorrahaning har tomonidagi svetoforlar (orasi 50 m gacha) bitta belgi bo'ladi
const d = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 83300), used = new Set(), one = [];
all.forEach((p, i) => {
  if (used.has(i)) return;
  const g = [i]; used.add(i);
  for (let k = 0; k < g.length; k++) all.forEach((q, j) => { if (!used.has(j) && d(all[g[k]], q) < NEAR) { used.add(j); g.push(j); } });
  one.push([0, 1].map((c) => Math.round((g.reduce((s, j) => s + all[j][c], 0) / g.length) * 1e5)));
});
console.log(`Svetofor: ${all.length} ta belgi, ${one.length} ta chorraha. Tezlik kamerasi: ${cams.length}`);
if (one.length < 40) { console.error('Svetoforlar juda kam: eskisi qoldirildi'); process.exit(1); }
writeFileSync(out, JSON.stringify(one.sort((a, b) => a[0] - b[0] || a[1] - b[1])) + '\n');
writeFileSync(out.replace('svetofor', 'kamera'), JSON.stringify(cams.sort((a, b) => a[0] - b[0])) + '\n');
