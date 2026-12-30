// VILOYAT → TUMAN → MAHALLA RO'YXATI
// Manba: github.com/kenjebaev/regions (MFY/QFY ro'yxati, 2025), ilovaning eski ro'yxati va O'zbekiston xaritangizdagi qishloqlar
// (scripts/merge-mahallas.mjs). Hozircha Xorazm viloyati faol.
// Koordinatasi bor mahallalar tuman chegarasi bilan tekshirilgan (scripts/check-coords.mjs). Qolganlari odamlar
// «Ha, shu yerdaman» deganda yoki Damaschi bekatini belgilaganda to'ldiriladi.
import raw from './mahallas.json';
import grid from './districts.json';
import { meters } from './geo';
import { inUrganch, nearestPlace } from './places';
import type { LatLng } from './types';

export interface District { id: number; n: string; lat?: number; lng?: number }
export interface Mahalla { id: number; d: number; n: string; lat?: number; lng?: number }

const data = raw as { regions: string[]; active: string; districts: District[]; mahallas: Mahalla[] };
export const REGIONS = data.regions;
export const ACTIVE_REGION = data.active;
export const ALL_DISTRICTS = data.districts;
export const DISTRICTS = data.districts.filter((d) => data.mahallas.some((m) => m.d === d.id));
export let MAHALLAS = data.mahallas;
/** Admin qo'shgan mahallalar umumiy ro'yxatga qo'shiladi. */
export function setCustomMahallas(list: Mahalla[] = []) { MAHALLAS = list.length ? [...data.mahallas, ...list] : data.mahallas; }
/** Admin yoki odamlar belgilagan joy asosiy, bo'lmasa — xaritadan olingani. */
export const coordOf = (m: Mahalla, extra: Record<number, LatLng>): LatLng | null => extra[m.id] ?? (m.lat != null ? { lat: m.lat, lng: m.lng! } : null);
export const URGANCH_SHAHRI = 191;

export const districtName = (id?: number) => DISTRICTS.find((d) => d.id === id)?.n ?? '';

const CYR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
/** Qidiruv uchun: kirill ham, lotin ham, x/h farqisiz topiladi. */
export const norm = (s: string) => s.toLowerCase().replace(/[а-яёўқғҳ]/g, (c) => CYR[c] ?? c).replace(/x/g, 'h').replace(/[‘’'`ʻʼ-]/g, '').replace(/\s+/g, ' ').trim();

// TUMAN CHEGARALARI: O'zbekiston xaritangizdagi chegaralardan olingan katak (taxminan 165 m aniqlik).
// Tuproqqal'a mahallalari ro'yxatda Hazorasp tarkibida, shuning uchun u ham Hazorasp hisoblanadi.
const G = grid as { w: number; n: number; sx: number; sy: number; rows: string[] };
function cell(x: number, y: number): number {
  const r = G.rows[y];
  if (!r || x < 0) return 0;
  let at = 0;
  for (const [, id, len] of r.matchAll(/([A-Z.])([0-9a-z]+)/g)) {
    at += parseInt(len, 36);
    if (x < at) return id === '.' ? 0 : id.charCodeAt(0) - 65 + 187;
  }
  return 0;
}
/** Tuman raqami. Chegaradan 1,5 km gacha tashqariga tushgan nuqta yaqin tumanga beriladi. */
export function districtIdAt(p: LatLng): number {
  const x = Math.floor((p.lng - G.w) / G.sx), y = Math.floor((G.n - p.lat) / G.sy);
  for (let r = 0; r <= 9; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const id = cell(x + dx, y + dy);
    if (id) return id;
  }
  return 0;
}
export function districtAt(p: LatLng): District | null {
  const id = inUrganch(p) ? URGANCH_SHAHRI : districtIdAt(p);
  return DISTRICTS.find((d) => d.id === id) ?? null;
}

/** Nuqta shu mahallaning tumani ichidami. */
export function coordFits(id: number, p: LatLng): boolean {
  const d = MAHALLAS.find((m) => m.id === id)?.d;
  return !!d && (d === URGANCH_SHAHRI ? inUrganch(p) : districtIdAt(p) === d);
}

/** Mahallaning xaritadagi joyi (ma'lum bo'lsa). */
export function mahallaCoord(id: number | undefined, extra: Record<number, LatLng>): LatLng | null {
  const m = MAHALLAS.find((x) => x.id === id);
  return m ? coordOf(m, extra) : null;
}

/** Haydovchi tushunadigan joy nomi: "Navxos yaqinida, Xonqa tumani". */
export function describe(p: LatLng): string {
  const d = districtAt(p);
  if (d?.id === URGANCH_SHAHRI) return 'Urganch shahri';
  const n = nearestPlace(p);
  const near = n && n.meters < 3000 ? (n.meters < 700 ? n.place.name : `${n.place.name} yaqinida`) : null;
  return [near, d?.n].filter(Boolean).join(', ') || 'Belgilangan joy';
}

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
  let district: District | undefined = districtAt(p) ?? undefined;
  if (!district) {
    // Eng yaqin ma'lum mahalla qaysi tumanda bo'lsa — o'sha tuman
    let best: { m: Mahalla; d: number } | null = null;
    for (const m of MAHALLAS) {
      const c = coordOf(m, extra);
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
    const c = coordOf(m, extra);
    if (!c) continue;
    const dd = meters(p, c);
    if (dd < md) { md = dd; mahalla = m; }
  }
  return { district, mahalla };
}
