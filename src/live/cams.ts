// SVETOFOR VA KAMERALAR. Asosi ochiq xaritadan (scripts/lights.mjs), qolganini admin belgilaydi (cam/<id>).
import lightsRaw from '../assets/map/svetofor.json?raw';
import camsRaw from '../assets/map/kamera.json?raw';
import walksRaw from '../assets/map/piyoda.json?raw';
import { meters } from './geo';
import type { Cam, LatLng } from './types';

export const LIGHTS: LatLng[] = (JSON.parse(lightsRaw || '[]') as [number, number][]).map(([y, x]) => ({ lat: y / 1e5, lng: x / 1e5 }));
const BASE: Cam[] = (JSON.parse(camsRaw || '[]') as [number, number, number][]).map(([y, x, v]) => ({ id: `o${y}_${x}`, k: 'speed', lat: y / 1e5, lng: x / 1e5, v: v || undefined, ts: 0 }));
/** Xaritadagi piyodalar yo'laklari. Admin kamerasi bor-yo'qligini belgilasa, shu nomdagi yozuv ustiga tushadi */
export const WALKS: Cam[] = (JSON.parse(walksRaw || '[]') as [number, number][]).map(([y, x]) => ({ id: `z${y}_${x}`, k: 'zebra', lat: y / 1e5, lng: x / 1e5, ts: 0 }));
/** Xaritadagi va admin qo'shgan belgilar; admin o'chirgani chiqmaydi */
export const allCams = (own: Record<string, Cam>): Cam[] => [...BASE.filter((c) => !own[c.id]), ...WALKS.filter((c) => !own[c.id]), ...Object.values(own).filter((c) => !c.del)];
/** Svetoforlar: xaritadagilar va admin qo'shganlari (kamerali svetofor ham svetofor) */
export const allLights = (cams: Cam[]): LatLng[] => [...LIGHTS, ...cams.filter((c) => (c.k === 'light' || c.k === 'lamp') && !LIGHTS.some((l) => meters(l, c) < 50))];

/** Oldinda, haydash tomonida turgan kamera: bir o'tishda bir marta aytiladi. told — aytilganlari (uzoqlashsa unutiladi) */
export function camAhead<T extends LatLng & { id: string; k: string }>(cams: T[], pos: LatLng, dir: number | undefined, speed: number, told: Set<string>): { c: T; m: number } | null {
  const reach = Math.max(150, Math.min(350, speed * 14));
  let best: { c: T; m: number } | null = null;
  for (const c of cams) {
    if (c.k === 'lamp') continue;
    const m = meters(pos, c);
    if (m > 600) { told.delete(c.id); continue; }
    if (dir == null || told.has(c.id) || m > reach || m < 15) continue;
    const to = (Math.atan2((c.lng - pos.lng) * Math.cos((pos.lat * Math.PI) / 180), c.lat - pos.lat) * 180) / Math.PI;
    const side = Math.abs(((to - dir + 540) % 360) - 180);
    // Yonma-yon ko'chadagisi aytilmaydi: yo'nalishdan 35 metrdan ortiq chetda bo'lmasin
    if (side < 35 && Math.sin((side * Math.PI) / 180) * m < 35 + m * 0.12 && (!best || m < best.m)) best = { c, m };
  }
  if (best) told.add(best.c.id);
  return best;
}
