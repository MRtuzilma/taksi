// TALAB VA TAKLIF, YARIM SOATLIK PROGNOZ. Toza qoidalar: internet va xaritaga bog'liq emas, test bilan tekshiriladi.
// Talab  = hozir kutayotganlar + shu vaqtda har kuni chiqadigan odam (oxirgi 14 kun) + vaqt belgilab qo'yganlar.
// Taklif = bekat navbatida turgan mashinalardagi bo'sh joy + yarim soat ichida shu tomonga yetib keladigan mashinalar.
import type { Direction, DriverPresence, LatLng, Line, OrderView, Want } from './types';
import { meters } from './geo';
import { dayKey } from './pul';
import type { End } from './queue';

export const HALF = 30 * 60_000, DAYS = 14;
/** Bitta yozuv: [yarim soat 0-47, yo'nalish ('' — butun mashina), tomon, odam yoki joy soni, 0 — odam / 1 — joy, kenglik, uzunlik]. Kimligi yozilmaydi, joyi ~500 m gacha yaxlitlanadi */
export type Row = [number, string, End | '', number, 0 | 1, number?, number?];
/** Bitta telefonning bir kunlik yozuvlari. Kaliti tasodifiy va har kuni yangi: odamga bog'lanmaydi */
export interface Dmd { d: string; r: Row[] }
export type History = Record<string, Dmd>;

const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const slotOf = (t: number) => { const d = new Date(t); return d.getHours() * 2 + (d.getMinutes() >= 30 ? 1 : 0); };
export const round = (p: LatLng): [number, number] => [Math.round(p.lat * 200) / 200, Math.round(p.lng * 150) / 150];
export const endOf = (dir: Direction): End => (dir === 'toCity' ? 'a' : 'c');
const okRow = (r: unknown): r is Row => Array.isArray(r) && Number.isInteger(r[0]) && r[0] >= 0 && r[0] < 48 && typeof r[1] === 'string' && Number.isFinite(r[3]) && r[3] > 0 && r[3] <= 8;
/** Bir kunlik xotiraga yozuv qo'shadi. 20 daqiqa ichida qayta chaqirgan odam ikki marta sanalmaydi (joyi va tomoni bir xil bo'lsa) */
export function addRow(day: Dmd | null, row: Row, now: number, last?: { k: string; t: number }): Dmd | null {
  const k = row.slice(1).join('|');
  if (last && last.k === k && now - last.t < 20 * 60_000) return null;
  const d = dayKey(now), r = day?.d === d ? day.r : [];
  return r.length >= 200 ? null : { d, r: [...r, row] };
}

/** Tarix yig'indisi: bugungacha bo'lgan kunlar o'rtachasi va bugungi yozuvlar alohida */
export interface Hist { days: number; past: Row[]; today: Row[] }
export function histOf(h: History, now: number): Hist {
  const t0 = midnight(now), from = dayKey(t0 - DAYS * 86400_000 + 3600_000), to = dayKey(now), past: Row[] = [], today: Row[] = []; let first = to;
  for (const x of Object.values(h)) {
    if (!x || !Array.isArray(x.r) || typeof x.d !== 'string' || x.d < from || x.d > to) continue;
    if (x.d === to) today.push(...x.r.filter(okRow)); else { past.push(...x.r.filter(okRow)); if (x.d < first) first = x.d; }
  }
  const f = new Date(Number(first.slice(0, 4)), Number(first.slice(4, 6)) - 1, Number(first.slice(6, 8))).getTime();
  return { days: Math.round((t0 - f) / 86400_000), past, today };
}
type Pick1 = (r: Row) => boolean;
const sum = (l: Row[], f: Pick1) => l.reduce((a, r) => a + (f(r) ? r[3] : 0), 0);
/** Shu vaqtdan boshlab yarim soatda odatda nechta: ikki bo'lakka tushsa, ulushiga qarab qo'shiladi */
function around(t: number): (r: Row) => number {
  const s = slotOf(t), k = ((t - midnight(t)) % HALF) / HALF, n = (s + 1) % 48;
  return (r) => (r[0] === s ? 1 - k : r[0] === n ? k : 0);
}
/** Odatdagi kunda [t, t+30 daqiqa) ichida chiqadigan odam. Tarix hali yo'q bo'lsa, bugungi oxirgi bir soatdan olinadi */
export function usual(h: Hist, f: Pick1, t: number, now: number): number {
  const w = around(t);
  if (h.days > 0) {
    const avg = h.past.reduce((a, r) => a + (f(r) ? r[3] * w(r) : 0), 0) / h.days;
    // Bugun odatdagidan gavjum yoki sokin: oxirgi 2 soatga qarab 0,5 dan 2 baravargacha tuzatiladi
    const s = slotOf(now), near: Pick1 = (r) => f(r) && r[0] >= s - 4 && r[0] < s, was = sum(h.past, near) / h.days;
    return avg * (was >= 3 ? Math.max(0.5, Math.min(2, sum(h.today, near) / was)) : 1);
  }
  const s = slotOf(now);
  return sum(h.today, (r) => f(r) && r[0] >= s - 2 && r[0] < s) / 2;
}

export interface Side { now: { p: number; s: number }; next: { p: number; s: number }; wait: number; usual: number; asked: number; queued: number; coming: number; cars: number }
export interface Ctx { orders: OrderView[]; drivers: DriverPresence[]; wants: Want[]; hist: Hist; now: number }
/** Yo'nalishning bir uchi: a — mahalla (shaharga ketadiganlar), c — shahar (mahallaga ketadiganlar) */
export function sideOf(line: Pick<Line, 'id' | 'stops' | 'city'>, e: End, x: Ctx): Side {
  const dir: Direction = e === 'a' ? 'toCity' : 'toMahalla', at: LatLng = e === 'c' ? line.city : line.stops[0] ?? line.city, { now } = x;
  const wait = x.orders.filter((o) => o.state === 'waiting' && o.lineId === line.id && o.dir === dir).reduce((a, o) => a + o.seats, 0);
  const asked = x.wants.filter((w) => w.lineId === line.id && w.dir === dir && w.at >= now && w.at < now + HALF).reduce((a, w) => a + w.seats, 0);
  let queued = 0, coming = 0, cars = 0;
  for (const d of x.drivers) {
    if (d.lineId !== line.id) continue;
    if (d.q?.e === e) queued += Math.max(0, d.free);
    // Shu tomonga kelyapti: yo'lda, bekatda turgani yo'q. Yetib kelgach hamma tushadi, joyi bo'shaydi
    else if (!d.q && !d.park) {
      const back = d.lead != null && d.dir === dir, here = back || (!!d.dir && d.dir !== dir && d.lead == null);
      if (here && (back ? d.lead! * 1000 : (meters(d, at) * 1.3 * 1000) / 9) <= HALF) { coming += back ? Math.max(0, d.free) : d.capacity; cars++; }
    }
  }
  const u = usual(x.hist, (r) => r[1] === line.id && r[2] === e && r[4] === 0, now, now);
  return { now: { p: wait, s: queued }, next: { p: Math.round(wait + u + asked), s: queued + coming }, wait, usual: Math.round(u), asked, queued, coming, cars };
}
/** Xulosa: odam ko'pmi, mashina ko'pmi */
export function verdict(x: { p: number; s: number }): { k: 'odam' | 'mashina' | 'teng'; n: number } {
  const n = x.p - x.s;
  return n > 0 ? { k: 'odam', n } : n < 0 ? { k: 'mashina', n: -n } : { k: 'teng', n: 0 };
}
/** Tarozi: talabning ulushi, 0 dan 1 gacha. 0,5 — teng. Hech narsa bo'lmasa ham 0,5 */
export const balance = (x: { p: number; s: number }) => (x.p + x.s > 0 ? x.p / (x.p + x.s) : 0.5);
/** Kun bo'yi soatma-soat: odam va bekatga kelgan bo'sh joy. Tarix bo'lsa — o'rtacha kun, bo'lmasa — bugun */
export function hours(h: Hist, line: string, e: End): { h: number; p: number; s: number }[] {
  const l = h.days ? h.past : h.today, k = h.days || 1;
  const f = (i: number, kind: 0 | 1) => sum(l, (r) => r[1] === line && r[2] === e && r[4] === kind && r[0] >> 1 === i) / k;
  return Array.from({ length: 18 }, (_, i) => ({ h: i + 5, p: f(i + 5, 0), s: f(i + 5, 1) }));
}

export interface Heat extends LatLng { w: number }
/** PUSHTI XARITA: qayerda talab ko'p. later — yarim soatdan keyingi holat. Butun mashina buyurtmasi ikki baravar og'ir. w: 0 dan 1 gacha */
export function heatOf(x: Pick<Ctx, 'orders' | 'wants' | 'hist' | 'now'>, later: boolean): Heat[] {
  const m = new Map<string, Heat>(), { now } = x, t = now + (later ? HALF : 0);
  const add = (la: number, ln: number, w: number) => { if (!(w > 0) || !Number.isFinite(la) || !Number.isFinite(ln)) return; const k = la.toFixed(3) + ln.toFixed(3), c = m.get(k); if (c) c.w += w; else m.set(k, { lat: la, lng: ln, w }); };
  for (const o of x.orders) if (o.state === 'waiting') { const [a, b] = round(o.pickup); add(a, b, (o.lineId ? o.seats : 2) * (later ? 0.5 : 1)); }
  for (const w of x.wants) if (w.at >= t - HALF / 2 && w.at < t + HALF) { const [a, b] = round(w.pickup); add(a, b, w.seats); }
  const f = x.hist.days ? around(t) : () => 1, l = x.hist.days ? x.hist.past : x.hist.today.slice(-60), k = x.hist.days || 4;
  for (const r of l) if (r[4] === 0 && r[5] != null) add(r[5], r[6]!, (r[3] * (r[1] ? 1 : 2) * f(r)) / k);
  const top = Math.max(4, ...[...m.values()].map((c) => c.w));
  return [...m.values()].map((c) => ({ ...c, w: Math.max(0.15, c.w / top) }));
}
/** Yo'nalishsiz haydovchi: pushti xarita 4 yulduzdan, prognoz tugmasi 4,5 yulduzdan */
export const HEAT_STAR = 4, FUTURE_STAR = 4.5;
