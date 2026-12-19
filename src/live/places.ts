// QISHLOQ / MAHALLA RO'YXATI
// Hozircha sizning xaritangizdagi aholi punktlari nomlaridan olingan (Urganch va Xonqa atrofi, 119 ta).
// Rasmiy MFY ro'yxati keyin boshqa manbadan qo'shiladi.
import raw from './places.json';
import { meters } from './geo';
import type { Direction, LatLng } from './types';

export interface PlaceInfo { name: string; kind: string; lat: number; lng: number }
export const PLACES: PlaceInfo[] = (raw as PlaceInfo[]).filter((p) => /[a-zA-Zʻ'‘’]/.test(p.name));

export const URGANCH = PLACES.find((p) => p.name === 'Urganch') ?? { name: 'Urganch', kind: 'city', lat: 41.5518, lng: 60.6313 };

/** Urganch shahri ichidami (markazdan ~5,5 km). */
export function inUrganch(p: LatLng): boolean {
  return meters(p, URGANCH) < 5500;
}

/** Joylashuvga qarab Damas yo'nalishi: shaharda bo'lsa — mahallaga, mahallada bo'lsa — Urganchga. */
export function autoDirection(p: LatLng): Direction {
  return inUrganch(p) ? 'toMahalla' : 'toCity';
}

/** Eng yaqin qishloq / mahalla nomi. */
export function nearestPlace(p: LatLng): { place: PlaceInfo; meters: number } | null {
  let best: PlaceInfo | null = null;
  let d = Infinity;
  for (const x of PLACES) {
    if (x.kind === 'city') continue;
    const m = meters(p, x);
    if (m < d) { d = m; best = x; }
  }
  return best ? { place: best, meters: d } : null;
}

/** Joylashuvga yaqinlik bo'yicha saralangan ro'yxat (tanlash uchun). */
export function placesByDistance(p: LatLng | null): PlaceInfo[] {
  const list = PLACES.filter((x) => x.kind !== 'city');
  if (!p) return [...list].sort((a, b) => a.name.localeCompare(b.name));
  return [...list].sort((a, b) => meters(p, a) - meters(p, b));
}

export function whereLabel(p: LatLng): string {
  if (inUrganch(p)) return 'Urganch shahri';
  const n = nearestPlace(p);
  return n ? n.place.name : 'Noma’lum joy';
}
