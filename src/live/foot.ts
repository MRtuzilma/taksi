// PIYODALAR YO'LLARI: so'qmoq, tor ko'cha, dala yo'li (OpenStreetMap). Katta xaritada yo'q, alohida fayldan olinadi.
// Fayl APK yig'ilayotganda yangilanadi: scripts/footpaths.mjs. Bo'sh bo'lsa, faqat ko'chalar bo'ylab yuriladi.
import raw from '../assets/map/foot.json?raw';
import type { LatLng } from './types';

let ways: LatLng[][] | null = null;
/** Har bir yo'l: birinchi nuqta, keyin farqlar (1e-5 gradusda): [lat, lng, dLat, dLng, …] */
export function decodeWays(list: number[][]): LatLng[][] {
  return list.map((w) => { const out: LatLng[] = []; let a = 0, b = 0; for (let i = 0; i + 1 < w.length; i += 2) { a += w[i]; b += w[i + 1]; out.push({ lat: a / 1e5, lng: b / 1e5 }); } return out; });
}
export function footWays(): LatLng[][] {
  if (!ways) { try { ways = decodeWays(JSON.parse(raw)); } catch { ways = []; } }
  return ways;
}

// ADMIN CHIZGAN YO'LAKLAR. Har 5 metrda nuqta qo'yiladi: ko'chani kesib o'tgan joyida unga ulanadi.
let own: LatLng[][] = [], src: unknown = null;
export let footVersion = 0;
export function setFoot(list: { pts: LatLng[] }[] | undefined) {
  if (src === (list ?? null)) return;
  src = list ?? null; footVersion++;
  own = (list ?? []).filter((f) => f.pts.length > 1).map((f) => f.pts.flatMap((p, i) => {
    if (!i) return [p];
    const a = f.pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot((p.lat - a.lat) * 111000, (p.lng - a.lng) * 83000) / 5));
    return Array.from({ length: n }, (_, k) => ({ lat: a.lat + ((p.lat - a.lat) * (k + 1)) / n, lng: a.lng + ((p.lng - a.lng) * (k + 1)) / n }));
  }));
}
export const ownFoot = () => own;
