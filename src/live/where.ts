// QAYERGA KETYAPTI: tuman markaziga borsa, «mahallaga» emas, tuman nomi aytiladi va yoziladi
import { ALL_DISTRICTS } from './mahallas';
import { meters } from './geo';
import { inUrganch } from './places';
import type { Direction, LatLng, Line } from './types';

/** Markazi alohida aytiladigan tumanlar. Urganch — «shaharga» */
export const CENTERS = ALL_DISTRICTS.filter((d) => !/^Urganch/.test(d.n) && d.lat != null).map((d) => ({ id: d.id, n: d.n.replace(/ (tumani|shahri)$/, ''), lat: d.lat!, lng: d.lng! }));
const R = 1500;
export function centerAt(p: LatLng): number | undefined {
  if (inUrganch(p)) return undefined;
  const c = CENTERS.map((x) => ({ id: x.id, m: meters(x, p) })).sort((a, b) => a.m - b.m)[0];
  return c && c.m < R ? c.id : undefined;
}
/** Boradigan tuman markazi. Yo'nalishning uchiga borsa: admin tanlagani (0 — markaz emas), bo'lmasa joyiga qarab */
export function goesTo(line: Pick<Line, 'stops' | 'city' | 'ends'> | null | undefined, dir: Direction, drop?: LatLng | null): number | undefined {
  const e = dir === 'toCity' ? 'c' : 'a', end = !line ? undefined : e === 'c' ? line.city : line.stops[0];
  if (drop && (!end || meters(drop, end) >= R)) { const c = centerAt(drop); if (c || e === 'a' || !end) return c; }
  const set = line?.ends?.[e];
  return set != null ? set || undefined : end && centerAt(end);
}
/** «Xonqa tuman markaziga», «shaharga» yoki «mahallaga» */
export const whereText = (dir: Direction, id?: number) => { const c = CENTERS.find((x) => x.id === id); return c ? `${c.n} tuman markaziga` : dir === 'toCity' ? 'shaharga' : 'mahallaga'; };
