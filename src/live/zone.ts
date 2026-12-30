// SHAHAR CHEGARASI: admin chizgan ko'pburchak. Toza hisob, test bilan tekshiriladi.
import { meters } from './geo';
import type { LatLng, Zone } from './types';

export function inside(pts: LatLng[], p: LatLng): boolean {
  let on = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if (a.lat > p.lat !== b.lat > p.lat && p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng) on = !on;
  }
  return on;
}
/** Kesmagacha masofa, metr */
function segM(a: LatLng, b: LatLng, p: LatLng): number {
  const k = Math.cos((p.lat * Math.PI) / 180), ax = (a.lng - p.lng) * k, ay = a.lat - p.lat, dx = (b.lng - a.lng) * k, dy = b.lat - a.lat, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy) * 111_195;
}
/** Chegara chizig'igacha eng yaqin masofa */
export const edgeM = (pts: LatLng[], p: LatLng) => Math.min(...pts.map((a, i) => segM(a, pts[(i + 1) % pts.length], p)));
export const zoneOf = (zones: Zone[], p: LatLng) => zones.find((z) => z.pts.length > 2 && inside(z.pts, p));
/** Tayyor chegaraga yangi nuqta: eng yaqin tomonining o'rtasiga qo'shiladi */
export function insertAt(pts: LatLng[], p: LatLng): LatLng[] {
  let best = 0, d = Infinity;
  pts.forEach((a, i) => { const m = segM(a, pts[(i + 1) % pts.length], p); if (m < d) { d = m; best = i; } });
  return [...pts.slice(0, best + 1), p, ...pts.slice(best + 1)];
}
/** Chiziq o'zini kesib o'tganmi */
export function crosses(pts: LatLng[]): boolean {
  const s = (a: LatLng, b: LatLng, c: LatLng) => Math.sign((b.lng - a.lng) * (c.lat - a.lat) - (b.lat - a.lat) * (c.lng - a.lng)), n = pts.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue;
    const a = pts[i], b = pts[i + 1], c = pts[j], d = pts[(j + 1) % n];
    if (s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0) return true;
  }
  return false;
}
export const nearPt = (pts: LatLng[], p: LatLng, max: number) => { let k = -1, d = max; pts.forEach((x, i) => { const m = meters(x, p); if (m < d) { d = m; k = i; } }); return k; };
