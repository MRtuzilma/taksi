// VAQTINCHA QO'SHIMCHA HAQ: ob-havo, benzin narxi, metan yo'qligi. Ob-havo qoidasini admin yoqadi, keyin narx o'zi ko'tarilib, o'zi tushadi.
import { soaked } from './learn';
import type { Config, Rule, Sur, SurKind, Weather } from './types';

export const SUR_NAME: Record<SurKind, string> = { snow: 'Qor yog‘yapti', rain: 'Yomg‘ir yog‘yapti', cold: 'Havo juda sovuq', fuel: 'Benzin qimmatlashdi', gas: 'Metan berilmayapti' };
export const WEATHER: WKind[] = ['snow', 'rain', 'cold'];
export type WKind = 'snow' | 'rain' | 'cold';
export const RULE0: Record<WKind, Omit<Rule, 'since' | 'on'>> = { rain: { kind: 'som', n: 1000 }, snow: { kind: 'som', n: 2000, days: 2 }, cold: { kind: 'som', n: 1000 } };

export const surNow = (c: Pick<Config, 'sur'>): Sur[] => (c.sur ?? []).filter((s) => s.n > 0);
/** Narxga ustama qo'shiladi: so'm bo'lsa har kishiga, foiz bo'lsa narxdan. 500 so'mgacha yaxlitlanadi */
export function withSur(price: number, c: Pick<Config, 'sur'>): number {
  const l = surNow(c);
  if (!l.length || !price) return price;
  const pct = l.filter((s) => s.kind === 'pct').reduce((a, s) => a + s.n, 0), add = l.filter((s) => s.kind === 'som').reduce((a, s) => a + s.n, 0);
  return Math.round((price * (1 + pct / 100) + add) / 500) * 500;
}
/** Oldindan band qilishda ob-havo ustamasi olinmaydi: ertaga havo boshqacha bo'ladi */
export const noWeather = <T extends Pick<Config, 'sur'>>(c: T): T => (c.sur?.length ? { ...c, sur: c.sur.filter((s) => !(WEATHER as SurKind[]).includes(s.k)) } : c);
export const surText = (c: Pick<Config, 'sur'>) => { const l = surNow(c); return !l.length ? '' : l.some((s) => (WEATHER as SurKind[]).includes(s.k)) ? 'Ob-havo yomonlashgani sababli yo‘l haqi biroz qimmatlashgan bo‘lishi mumkin.' : 'Yo‘l haqi vaqtincha biroz qimmatlashgan bo‘lishi mumkin.'; };

const SNOW = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86, RAIN = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
export const weatherText = (w: Weather) => `${SNOW(w.code) ? 'qor' : RAIN(w.code) ? 'yomg‘ir' : w.code >= 45 && w.code <= 48 ? 'tuman' : w.code <= 1 ? 'ochiq havo' : 'bulutli'}, ${Math.round(w.temp) > 0 ? '+' : ''}${Math.round(w.temp)}°`;
/** Bepul ob-havo xizmati (Open-Meteo), Urganch: hozirgi holat va oxirgi 3 kundagi qor */
export async function readWeather(): Promise<Weather | null> {
  try {
    const j = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=41.55&longitude=60.63&current=temperature_2m,precipitation,weather_code&hourly=snowfall,precipitation,precipitation_probability&past_days=3&forecast_days=1&timeformat=unixtime')).json(), c = j.current, now = Date.now();
    if (typeof c?.temperature_2m !== 'number') return null;
    const t: number[] = j.hourly?.time ?? [], s: number[] = j.hourly?.snowfall ?? [], last = t.reduce((a, x, i) => (x * 1000 <= now && s[i] >= 0.1 ? x * 1000 : a), 0);
    return { ts: now, temp: c.temperature_2m, code: Number(c.weather_code) || 0, mm: Number(c.precipitation) || 0, snow: last || undefined, wet: soaked(t, j.hourly?.precipitation ?? [], now), may: Math.max(0, ...t.map((x, i) => (Math.abs(x * 1000 + 1800_000 - now) < 5400_000 ? Number(j.hourly?.precipitation_probability?.[i]) || 0 : 0))) };
  } catch { return null; }
}

const DAY = 86400_000;
/** Hozir qaysi ob-havo qoidasi ishlashi kerak. Qor to'xtasa ham yo'l sirpanchiq: ta'siri admin aytgan kuncha (1-3) turadi */
export function active(k: WKind, w: Weather | null, r: Pick<Rule, 'since' | 'days'>, now: number): boolean {
  if (!w) return false;
  if (k === 'snow') { const last = Math.max(w.snow ?? 0, SNOW(w.code) ? w.ts : 0); return last >= r.since && last > 0 && now - last < (r.days ?? 2) * DAY; }
  if (now - w.ts > 2 * 3600_000 || w.ts < r.since) return false; // eski ma'lumotga ishonilmaydi
  return k === 'rain' ? RAIN(w.code) : w.temp <= -10;
}
/** Yoqilgan qoidalardan bittasi (eng kattasi) qo'yiladi: qor bilan sovuq ustma-ust qo'shilmaydi */
export function autoSur(w: Weather | null, auto: Config['auto'], now: number): Sur[] {
  const l = WEATHER.flatMap((k): Sur[] => { const r = auto?.[k]; return r?.on && active(k, w, r, now) ? [{ k, kind: r.kind, n: r.n, auto: true }] : []; });
  return l.sort((a, b) => (b.kind === 'pct' ? b.n * 100 : b.n) - (a.kind === 'pct' ? a.n * 100 : a.n)).slice(0, 1);
}
/** Yo'l haqining taxminan 40 foizi yoqilg'iga ketadi: benzin 10% oshsa, haq 4% oshadi */
export const fuelPct = (base: number, now: number) => (base > 0 && now > base ? Math.min(50, Math.round((now / base - 1) * 40)) : 0);
