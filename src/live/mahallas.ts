// VILOYAT → TUMAN → MAHALLA RO'YXATI
// Manba: github.com/kenjebaev/regions (O'zbekiston MFY/QFY ro'yxati, 2025). Hozircha Xorazm viloyati faol.
// Koordinata: 650 tadan 72 tasi xaritadagi nomlar orqali topilgan; qolganlari foydalanuvchilar
// mahallasini GPS bilan tasdiqlaganda serverda avtomatik to'ldiriladi.
import raw from './mahallas.json';
import { meters } from './geo';
import { inUrganch } from './places';
import type { LatLng } from './types';

export interface District { id: number; n: string; lat?: number; lng?: number }
export interface Mahalla { id: number; d: number; n: string; lat?: number; lng?: number }

const data = raw as { regions: string[]; active: string; districts: District[]; mahallas: Mahalla[] };
export const REGIONS = data.regions;
export const ACTIVE_REGION = data.active;
export const DISTRICTS = data.districts;
export const MAHALLAS = data.mahallas;
export const URGANCH_SHAHRI = 191;

export const districtName = (id?: number) => DISTRICTS.find((d) => d.id === id)?.n ?? '';

const norm = (s: string) => s.toLowerCase().replace(/[‘’'`ʻʼ-]/g, '').replace(/\s+/g, ' ').trim();

/** Tumandagi mahallalar, qidiruv bilan. Raqamli MFY'lar (1-MFY, 2-MFY…) oxirida. */
export function mahallasOf(districtId: number, q = ''): Mahalla[] {
  const nq = norm(q);
  return MAHALLAS.filter((m) => m.d === districtId && (!nq || norm(m.n).includes(nq))).sort((a, b) => {
    const an = /^\d/.test(a.n), bn = /^\d/.test(b.n);
    if (an !== bn) return an ? 1 : -1;
    return a.n.localeCompare(b.n, 'uz', { numeric: true });
  });
}

/** Joylashuvga qarab tuman va (ma'lum bo'lsa) mahallani taxmin qiladi. */
export function guessMahalla(p: LatLng, extra: Record<number, LatLng> = {}): { district: District; mahalla: Mahalla | null } {
  const coordOf = (m: Mahalla): LatLng | null => (m.lat != null && m.lng != null ? { lat: m.lat, lng: m.lng! } : extra[m.id] ?? null);
  let district: District | undefined;
  if (inUrganch(p)) district = DISTRICTS.find((d) => d.id === URGANCH_SHAHRI);
  if (!district) {
    // Eng yaqin ma'lum mahalla qaysi tumanda bo'lsa — o'sha tuman
    let best: { m: Mahalla; d: number } | null = null;
    for (const m of MAHALLAS) {
      const c = coordOf(m);
      if (!c) continue;
      const dd = meters(p, c);
      if (!best || dd < best.d) best = { m, d: dd };
    }
    if (best && best.d < 6000) district = DISTRICTS.find((d) => d.id === best!.m.d);
  }
  if (!district) {
    district = [...DISTRICTS].filter((d) => d.lat != null).sort((a, b) => meters(p, a as LatLng) - meters(p, b as LatLng))[0];
  }
  let mahalla: Mahalla | null = null;
  let md = 2500;
  for (const m of MAHALLAS) {
    if (m.d !== district.id) continue;
    const c = coordOf(m);
    if (!c) continue;
    const dd = meters(p, c);
    if (dd < md) { md = dd; mahalla = m; }
  }
  return { district, mahalla };
}
