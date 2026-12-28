// TALAB VA TAKLIF, YARIM SOATLIK PROGNOZ. Toza qoidalar: internet va xaritaga bog'liq emas, test bilan tekshiriladi.
// Talab  = hozir kutayotganlar + shu vaqtda odatda chiqadigan odam (o'xshash kunlardan, pastda) + vaqt belgilab qo'yganlar.
// Taklif = bekat navbatida turgan mashinalardagi bo'sh joy + yarim soat ichida shu tomonga yetib keladigan mashinalar.
import type { Direction, DriverPresence, LatLng, Line, OrderView, Want } from './types';
import { meters } from './geo';
import { dayKey } from './pul';
import type { End } from './queue';

export const HALF = 30 * 60_000, DAYS = 62;
/** Bitta yozuv: [yarim soat 0-47, yo'nalish ('' — butun mashina), tomon, odam yoki joy soni, 0 — odam / 1 — joy, kenglik, uzunlik]. Kimligi yozilmaydi, joyi ~500 m gacha yaxlitlanadi */
export type Row = [number, string, End | '', number, 0 | 1, number?, number?];
/** Bitta telefonning bir kunlik yozuvlari. Kaliti tasodifiy va har kuni yangi: odamga bog'lanmaydi */
export interface Dmd { d: string; r: Row[] }
export type History = Record<string, Dmd>;

const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const slotOf = (t: number) => { const d = new Date(t); return d.getHours() * 2 + (d.getMinutes() >= 30 ? 1 : 0); };
export const round = (p: LatLng): [number, number] => [Math.round(p.lat * 200) / 200, Math.round(p.lng * 150) / 150];
export const endOf = (dir: Direction): End => (dir === 'toCity' ? 'a' : 'c');
const okRow = (r: unknown): r is Row => Array.isArray(r) && Number.isInteger(r[0]) && r[0] >= 0 && r[0] < 48 && typeof r[1] === 'string' && Number.isFinite(r[3]) && r[3] > 0;
/** Bir kunlik xotiraga yozuv qo'shadi. 20 daqiqa ichida qayta chaqirgan odam ikki marta sanalmaydi (joyi va tomoni bir xil bo'lsa) */
export function addRow(day: Dmd | null, row: Row, now: number, last?: { k: string; t: number }): Dmd | null {
  const k = row.slice(1).join('|');
  if (last && last.k === k && now - last.t < 20 * 60_000) return null;
  const d = dayKey(now), r = day?.d === d ? day.r : [];
  return r.length >= 200 ? null : { d, r: [...r, row] };
}

/** BAYRAMLAR: har yilgi sanalar (MMDD) va har yili o'zgaradiganlari (YYYYMMDD). Hayit sanalari taxminiy, admin o'zgartira oladi */
export const FIXED = ['0101', '0308', '0321', '0509', '0901', '1001', '1208'];
export const HOLIDAYS0 = ['20261231', '20270102', '20270103', '20270309', '20270322', '20270510', '20270516', '20270517'];
export const isHoliday = (d: string, extra: string[] = HOLIDAYS0) => FIXED.includes(d.slice(4)) || extra.includes(d);
const timeOf = (d: string) => new Date(Number(d.slice(0, 4)), Number(d.slice(4, 6)) - 1, Number(d.slice(6, 8))).getTime();
/** O'TGAN KUN BUGUNGA QANCHALIK O'XSHAYDI. Bugun payshanba bo'lsa: o'tgan payshanba 5, undan oldingisi 4, 3, 2; kecha 3; o'tgan oydagi boshqa kunlar oz.
 *  Bayramda — o'tgan bayramlar (bo'lmasa yakshanbalar) hisobga olinadi, oddiy kunda bayramlar hisobga olinmaydi */
export function dayWeight(d: string, now: number, extra?: string[]): number {
  const t = timeOf(d), t0 = midnight(now), n = Math.round((t0 - t) / 86400_000), hol = isHoliday(dayKey(now), extra);
  if (n < 1) return 0;
  const late = n > 31 ? 0.5 : 1;
  if (hol) return (isHoliday(d, extra) ? 5 : new Date(t).getDay() === 0 ? 1 : 0.2) * late;
  if (isHoliday(d, extra)) return 0;
  if (n % 7 === 0) return [5, 4, 3, 2][n / 7 - 1] ?? 1;
  return n === 1 ? 3 : n === 2 ? 1.5 : n < 7 ? 0.7 : 0.25 * late;
}
/** Tarix: o'tgan kunlar o'z og'irligi bilan va bugungi yozuvlar */
export interface Day { d: string; w: number; r: Row[] }
export interface Hist { days: number; past: Day[]; today: Row[]; holiday: boolean }
export function histOf(h: History, now: number, extra?: string[]): Hist {
  const from = dayKey(midnight(now) - DAYS * 86400_000 + 3600_000), to = dayKey(now), m = new Map<string, Row[]>(), today: Row[] = [];
  for (const [k, x] of Object.entries(h)) {
    if (!x || !Array.isArray(x.r) || typeof x.d !== 'string' || x.d < from || x.d > to) continue;
    const r = x.r.filter((y) => okRow(y) && y[3] <= (k[0] === 'D' ? 2000 : 8)); // D — admin yig'gan kunlik yozuv
    if (x.d === to) today.push(...r); else m.set(x.d, [...(m.get(x.d) ?? []), ...r]);
  }
  const past = [...m].map(([d, r]) => ({ d, r, w: dayWeight(d, now, extra) })).filter((x) => x.w > 0).sort((a, b) => (a.d < b.d ? 1 : -1));
  return { days: past.length, past, today, holiday: isHoliday(to, extra) };
}
/** KUNLIK YIG'MA: kecha emas, undan oldingi kunlarning telefonlardan kelgan mayda yozuvlari bitta yozuvga jamlanadi. Qaytaradi: yoziladigan va o'chiriladigan kalitlar */
export function compact(h: History, now: number): { put: History; drop: string[] } {
  const to = dayKey(midnight(now) - 86400_000 + 3600_000), min = dayKey(midnight(now) - (DAYS + 1) * 86400_000), put: History = {}, drop: string[] = [], by = new Map<string, string[]>();
  for (const [k, x] of Object.entries(h)) {
    if (!x || typeof x.d !== 'string' || x.d < min || !Array.isArray(x.r)) drop.push(k);
    else if (k[0] !== 'D' && x.d < to) by.set(x.d, [...(by.get(x.d) ?? []), k]);
  }
  for (const [d, ks] of by) {
    const m = new Map<string, Row>();
    for (const r of [...(h['D' + d]?.r ?? []), ...ks.flatMap((k) => h[k].r.filter((y) => okRow(y) && y[3] <= 8))]) { const k = [r[0], r[1], r[2], r[4], r[5], r[6]].join('|'), c = m.get(k); if (c) c[3] += r[3]; else m.set(k, [...r] as Row); }
    put['D' + d] = { d, r: [...m.values()] }; drop.push(...ks);
  }
  return { put, drop };
}
type Pick1 = (r: Row) => boolean;
const sum = (l: Row[], f: Pick1) => l.reduce((a, r) => a + (f(r) ? r[3] : 0), 0);
/** O'xshash kunlarning og'irlikli o'rtachasi */
const mean = (h: Hist, val: (r: Row[]) => number) => { let a = 0, w = 0; for (const x of h.past) { a += x.w * val(x.r); w += x.w; } return w ? a / w : 0; };
/** Shu vaqtdan boshlab yarim soat: ikki bo'lakka tushsa, ulushiga qarab qo'shiladi */
function around(t: number): (r: Row) => number {
  const s = slotOf(t), k = ((t - midnight(t)) % HALF) / HALF, n = (s + 1) % 48;
  return (r) => (r[0] === s ? 1 - k : r[0] === n ? k : 0);
}
/** Shunday kunda [t, t+30 daqiqa) ichida chiqadigan odam. Tarix hali yo'q bo'lsa, bugungi oxirgi bir soatdan olinadi */
export function usual(h: Hist, f: Pick1, t: number, now: number): number {
  const w = around(t), s = slotOf(now);
  if (!h.days) return sum(h.today, (r) => f(r) && r[0] >= s - 2 && r[0] < s) / 2;
  const avg = mean(h, (l) => l.reduce((a, r) => a + (f(r) ? r[3] * w(r) : 0), 0));
  return avg * paceOf(h, f, now);
}
/** Bugun odatdagidan gavjum yoki sokin: oxirgi 2 soatga qarab 0,5 dan 2 baravargacha */
export function paceOf(h: Hist, f: Pick1, now: number): number {
  const s = slotOf(now), near: Pick1 = (r) => f(r) && r[0] >= s - 4 && r[0] < s, was = mean(h, (l) => sum(l, near));
  return was >= 3 ? Math.max(0.5, Math.min(2, sum(h.today, near) / was)) : 1;
}
/** ASOS: prognoz qaysi kunlardagi haqiqiy sonlardan chiqqani (eng muhimlari) */
export function basis(h: Hist, line: string, e: End, now: number): { d: string; n: number }[] {
  const w = around(now), f: Pick1 = (r) => r[1] === line && r[2] === e && r[4] === 0;
  return [...h.past].sort((a, b) => b.w - a.w).slice(0, 4).filter((x) => x.w >= 1).map((x) => ({ d: x.d, n: Math.round(x.r.reduce((a, r) => a + (f(r) ? r[3] * w(r) : 0), 0)) }));
}

export interface Side { now: { p: number; s: number }; next: { p: number; s: number }; wait: number; usual: number; pace: number; asked: number; queued: number; coming: number; cars: number }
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
  const f: Pick1 = (r) => r[1] === line.id && r[2] === e && r[4] === 0, u = usual(x.hist, f, now, now);
  return { now: { p: wait, s: queued }, next: { p: Math.round(wait + u + asked), s: queued + coming }, wait, usual: Math.round(u), pace: paceOf(x.hist, f, now), asked, queued, coming, cars };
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
  const f = (i: number, kind: 0 | 1) => { const g: Pick1 = (r) => r[1] === line && r[2] === e && r[4] === kind && r[0] >> 1 === i; return h.days ? mean(h, (l) => sum(l, g)) : sum(h.today, g); };
  return Array.from({ length: 18 }, (_, i) => ({ h: i + 5, p: f(i + 5, 0), s: f(i + 5, 1) }));
}

export interface Heat extends LatLng { w: number }
/** PUSHTI XARITA: qayerda talab ko'p. later — yarim soatdan keyingi holat. Butun mashina buyurtmasi ikki baravar og'ir. w: 0 dan 1 gacha */
export function heatOf(x: Pick<Ctx, 'orders' | 'wants' | 'hist' | 'now'>, later: boolean): Heat[] {
  const m = new Map<string, Heat>(), { now } = x, t = now + (later ? HALF : 0);
  const add = (la: number, ln: number, w: number) => { if (!(w > 0) || !Number.isFinite(la) || !Number.isFinite(ln)) return; const k = la.toFixed(3) + ln.toFixed(3), c = m.get(k); if (c) c.w += w; else m.set(k, { lat: la, lng: ln, w }); };
  for (const o of x.orders) if (o.state === 'waiting') { const [a, b] = round(o.pickup); add(a, b, (o.lineId ? o.seats : 2) * (later ? 0.5 : 1)); }
  for (const w of x.wants) if (w.at >= t - HALF / 2 && w.at < t + HALF) { const [a, b] = round(w.pickup); add(a, b, w.seats); }
  const f = around(t), W = x.hist.past.reduce((a, d) => a + d.w, 0), put = (r: Row, k: number) => { if (r[4] === 0 && r[5] != null) add(r[5], r[6]!, r[3] * (r[1] ? 1 : 2) * k); };
  if (W) for (const d of x.hist.past) for (const r of d.r) put(r, (f(r) * d.w) / W);
  else for (const r of x.hist.today.slice(-60)) put(r, 0.25);
  const top = Math.max(4, ...[...m.values()].map((c) => c.w));
  return [...m.values()].map((c) => ({ ...c, w: Math.max(0.15, c.w / top) }));
}
/** Yo'nalishsiz haydovchi: pushti xarita 4 yulduzdan, prognoz tugmasi 4,5 yulduzdan */
export const HEAT_STAR = 4, FUTURE_STAR = 4.5;
