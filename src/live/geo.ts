// Masofa, marshrut va harakat hisoblari.
import { ROUTER_URL } from './config';
import { offlineRoute, roadVersion, type Turn, type Way } from './offlineRouter';
import type { LatLng } from './types';

/** Ikki nuqta orasidagi to'g'ri masofa (metr) — faqat "kim yaqinroq" ni tanlash uchun. */
export function meters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface RouteResult {
  points: LatLng[];
  /** Faqat mashina yuradigan qismi */
  road?: LatLng[];
  meters: number;
  seconds: number;
  turns?: Turn[]; // burilishlar: ovozli yo'l ko'rsatish uchun
  mud?: LatLng[][]; // loy bo'lishi mumkin bo'lgan qismlari
  byRoad: boolean; // false bo'lsa — yo'l serveri javob bermadi, to'g'ri chiziq
}

/** Xarita hozircha Xorazm uchun: nuqta shu hududdami. */
export function inRegion(p: LatLng): boolean {
  return p.lat > 40.75 && p.lat < 42.25 && p.lng > 59.7 && p.lng < 62.1;
}

const cache = new Map<string, RouteResult>();

/**
 * MASHINA YO'LI: chiziq ko'chada boshlanadi va ko'chada tugaydi. Mashina kira olmaydigan joygacha (hovli, bozor ichi) chizilmaydi,
 * u yerdan yo'lovchi piyoda yuradi. `car` — chiziq mashinaning o'zidan boshlansin.
 */
export async function drive(from: LatLng, to: LatLng, heading?: number, car = false, way?: Way): Promise<RouteResult> {
  const r = await route(from, to, heading, way);
  if (!r.road?.length) return r;
  const points = car && meters(from, r.road[0]) > 1 ? [from, ...r.road] : r.road.length > 1 ? r.road : [r.road[0], r.road[0]];
  let m = 0;
  for (let i = 1; i < points.length; i++) m += meters(points[i - 1], points[i]);
  return { ...r, points, meters: m };
}

/** Yo'l bo'yicha marshrut. Narx ham shu masofadan hisoblanadi (to'g'ri chiziqdan emas). */
export async function route(from: LatLng, to: LatLng, heading?: number, way?: Way): Promise<RouteResult> { // heading: mashina yurayotgan tomon, orqaga keskin qaytmasligi uchun
  const key = roadVersion + (way?.draw ? 'd' : way?.plain ? 'p' : way?.mud ? 'm' : '') + ':' + [from.lat, from.lng, to.lat, to.lng].map((n) => n.toFixed(heading == null ? 4 : 5)).join(',') + (heading == null ? '' : `@${Math.round(heading / 20)}`);
  const hit = cache.get(key);
  if (hit) return hit;
  // 1) Internetsiz: ilova ichidagi yo'l tarmog'i
  try {
    const off = await offlineRoute(from, to, heading, way);
    if (off) {
      const out: RouteResult = { ...off, byRoad: true };
      if (cache.size > 200) cache.clear();
      cache.set(key, out);
      return out;
    }
  } catch { /* keyingi usul */ }
  // 2) Internet orqali (Xorazmdan tashqari)
  try {
    const url = `${ROUTER_URL}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(url, { signal: ctl.signal });
    clearTimeout(timer);
    const j = await res.json();
    const r = j.routes?.[0];
    if (!r) throw new Error('marshrut yo‘q');
    const out: RouteResult = {
      points: (r.geometry.coordinates as [number, number][]).map(([lng, lat]) => ({ lat, lng })),
      meters: r.distance,
      seconds: r.duration,
      byRoad: true,
    };
    if (cache.size > 200) cache.clear();
    cache.set(key, out);
    return out;
  } catch {
    const d = meters(from, to);
    // Yo'l serveri bo'lmasa: taxminan yo'l to'g'ri chiziqdan 1.3 marta uzun, 40 km/soat.
    return { points: [from, to], meters: d * 1.3, seconds: (d * 1.3) / 11, byRoad: false };
  }
}

/** Marshrut bo'ylab "step" metr oldinga siljitadi (sinov rejimidagi harakat uchun). */
export function advanceAlong(points: LatLng[], pos: LatLng, step: number): LatLng {
  if (points.length < 2) return pos;
  // Joriy nuqtaga eng yaqin bo'lak (segment)ni topamiz
  let seg = 0;
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const dx = b.lng - a.lng, dy = b.lat - a.lat;
    const len2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((pos.lng - a.lng) * dx + (pos.lat - a.lat) * dy) / len2));
    const d = meters(pos, { lat: a.lat + dy * t, lng: a.lng + dx * t });
    if (d < best) { best = d; seg = i; }
  }
  let cur: LatLng = { lat: pos.lat, lng: pos.lng };
  let left = step;
  for (let i = seg + 1; i < points.length && left > 0; i++) {
    const d = meters(cur, points[i]);
    if (d <= left) { left -= d; cur = { lat: points[i].lat, lng: points[i].lng }; }
    else {
      const f = left / d;
      cur = { lat: cur.lat + (points[i].lat - cur.lat) * f, lng: cur.lng + (points[i].lng - cur.lng) * f };
      left = 0;
    }
  }
  return cur;
}

/** Yo'l boshidan m metr naridagi nuqta */
export function pointAt(points: LatLng[], m: number): LatLng {
  for (let i = 1; i < points.length; i++) {
    const d = meters(points[i - 1], points[i]);
    if (m <= d) { const f = d ? Math.max(0, m) / d : 0; return { lat: points[i - 1].lat + (points[i].lat - points[i - 1].lat) * f, lng: points[i - 1].lng + (points[i].lng - points[i - 1].lng) * f }; }
    m -= d;
  }
  const l = points[points.length - 1]; return { lat: l.lat, lng: l.lng };
}

export function fmtKm(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}
export function fmtMin(s: number): string {
  const m = Math.max(1, Math.round(s / 60));
  return m < 60 ? `${m} daqiqa` : `${Math.floor(m / 60)} soat${m % 60 ? ` ${m % 60} daqiqa` : ''}`;
}
export function som(n: number): string {
  return Math.round(n).toLocaleString('ru-RU').replace(/\u00a0|,/g, ' ') + ' so‘m';
}

/** Tezlikka mos masshtab: to'xtaganda yaqin, tez yurganda sal uzoqroq. Juda uzoqlashib ketmaydi. */
export function zoomForSpeed(ms: number): number {
  const k = ms * 3.6, T = [[0, 16.8], [20, 16.5], [45, 16], [70, 15.6], [100, 15.3], [150, 15.1]];
  if (k >= 150) return 15.1;
  const i = T.findIndex((t) => t[0] > k), [a, b] = [T[i - 1], T[i]];
  return a[1] + ((b[1] - a[1]) * (k - a[0])) / (b[0] - a[0]);
}
