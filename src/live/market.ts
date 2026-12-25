// VAQTINCHA QO'SHIMCHA HAQ: ob-havo, benzin narxi, metan yo'qligi. Dastur taklif qiladi, admin tasdiqlaydi.
import type { Config, Sur, SurKind } from './types';

export const SUR_NAME: Record<SurKind, string> = { snow: 'Qor yog‘yapti', rain: 'Yomg‘ir yog‘yapti', cold: 'Havo juda sovuq', fuel: 'Benzin qimmatlashdi', gas: 'Metan berilmayapti' };
export const WEATHER: SurKind[] = ['snow', 'rain', 'cold'];
/** Ob-havo ustamasi o'zi tugaydi: admin unutsa ham narx qimmat bo'lib qolib ketmaydi */
export const WEATHER_MS = 3 * 3600_000;

export const surNow = (c: Pick<Config, 'sur'>, now = Date.now()): Sur[] => (c.sur ?? []).filter((s) => s.n > 0 && (!s.till || s.till > now));
/** Narxga ustama qo'shiladi: so'm bo'lsa har kishiga, foiz bo'lsa narxdan. 500 so'mgacha yaxlitlanadi */
export function withSur(price: number, c: Pick<Config, 'sur'>, now = Date.now()): number {
  const l = surNow(c, now);
  if (!l.length || !price) return price;
  const pct = l.filter((s) => s.kind === 'pct').reduce((a, s) => a + s.n, 0), add = l.filter((s) => s.kind === 'som').reduce((a, s) => a + s.n, 0);
  return Math.round((price * (1 + pct / 100) + add) / 500) * 500;
}
/** Oldindan band qilishda ob-havo ustamasi olinmaydi: ertaga havo boshqacha bo'ladi */
export const noWeather = <T extends Pick<Config, 'sur'>>(c: T): T => (c.sur?.length ? { ...c, sur: c.sur.filter((s) => !WEATHER.includes(s.k)) } : c);
export const surText = (c: Pick<Config, 'sur'>, now = Date.now()) => surNow(c, now).map((s) => `${SUR_NAME[s.k]}: +${s.kind === 'pct' ? `${s.n}%` : `${s.n.toLocaleString('ru-RU').replace(/\u00a0|,/g, ' ')} so‘m`}`).join('. ');

export interface Weather { temp: number; code: number; mm: number }
const SNOW = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86, RAIN = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
export const weatherText = (w: Weather) => `${SNOW(w.code) ? 'qor' : RAIN(w.code) ? 'yomg‘ir' : w.code >= 45 && w.code <= 48 ? 'tuman' : w.code <= 1 ? 'ochiq havo' : 'bulutli'}, ${Math.round(w.temp) > 0 ? '+' : ''}${Math.round(w.temp)}°`;
/** Bepul ob-havo xizmati (Open-Meteo), Urganch */
export async function readWeather(): Promise<Weather | null> {
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=41.55&longitude=60.63&current=temperature_2m,precipitation,weather_code');
    const c = (await r.json()).current;
    return typeof c?.temperature_2m === 'number' ? { temp: c.temperature_2m, code: Number(c.weather_code) || 0, mm: Number(c.precipitation) || 0 } : null;
  } catch { return null; }
}

export interface Tip { k: SurKind; add?: Omit<Sur, 'k'>; /** ustama endi kerak emas */ off?: boolean }
/** Adminga taklif: qor 2 000, yomg'ir 1 000 (kuchlisi 2 000), -10° dan sovuq 1 000 (-18° dan 2 000) so'm */
export function weatherTip(w: Weather, c: Pick<Config, 'sur'>, now = Date.now()): Tip | null {
  const on = surNow(c, now).filter((s) => WEATHER.includes(s.k));
  const k: SurKind | null = SNOW(w.code) ? 'snow' : RAIN(w.code) ? 'rain' : w.temp <= -10 ? 'cold' : null;
  if (!k) return on.length ? { k: on[0].k, off: true } : null;
  const same = on.find((s) => s.k === k);
  if (same && (same.till ?? Infinity) - now > 20 * 60_000) return null;
  const n = k === 'snow' ? 2000 : k === 'rain' ? (w.mm >= 2.5 ? 2000 : 1000) : w.temp <= -18 ? 2000 : 1000;
  return { k, add: same ? { kind: same.kind, n: same.n } : { kind: 'som', n } };
}
/** Yo'l haqining taxminan 40 foizi yoqilg'iga ketadi: benzin 10% oshsa, haq 4% oshadi */
export const fuelPct = (base: number, now: number) => (base > 0 && now > base ? Math.min(50, Math.round((now / base - 1) * 40)) : 0);
