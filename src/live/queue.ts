// BEKAT NAVBATI va «CHORNIY». Toza qoidalar: internet va xaritaga bog'liq emas, test bilan tekshiriladi.
// Yo'nalish boshida va oxirida mashinalar kelgan tartibida navbatda turadi. Chorniysi ko'p haydovchining odam olish foizi
// kamayadi va u foizi baland haydovchilardan keyinda turadi. Foiz 0 bo'lsa, yo'lovchi umuman berilmaydi.
import type { Black, BlackCfg, BlackVote, Carried, Reg, DriverPresence, Line, LatLng } from './types';
import { meters } from './geo';
import { dayKey } from './pul';

export const WEEK = 7 * 86400_000;
export const BLACK0: BlackCfg = { on: true, from: 5, step: 10, days: 30, votes: 4, auto: false, trust: [], edge: 3 };
export const blackCfg = (c?: Partial<BlackCfg>): BlackCfg => ({ ...BLACK0, ...c });
type Entries = Record<string, Black> | undefined;
/** Oxirgi 7 kundagi, admin bekor qilmagan chorniylar. Eskisi o'zi tushib qoladi */
export const blacksOf = (e: Entries, now: number) => Object.entries(e ?? {}).filter(([, b]) => !b.off && now - b.ts < WEEK).sort((a, b) => b[1].ts - a[1].ts);
type Votes = Record<string, BlackVote> | undefined;
/** Chiqarishni so'raganlar: hozirgi chorniylardan keyin ovoz berganlar, har biri bir marta */
export function votersOf(e: Entries, v: Votes, now: number): BlackVote[] {
  const l = blacksOf(e, now), first = l[l.length - 1]?.[1].ts;
  if (first == null) return [];
  const out = new Map<string, BlackVote>();
  for (const x of Object.values(v ?? {}).sort((a, b) => a.ts - b.ts)) if (x.ts >= first && now - x.ts < WEEK && !out.has(x.by)) out.set(x.by, x);
  return [...out.values()];
}
/** O'zi chiqarish yoqilgan bo'lsa: yetarli odam so'ragan paytgacha bo'lgan chorniylar kechiriladi. Keyingisiga yangidan ovoz kerak */
export function activeBlacks(c: BlackCfg, e: Entries, v: Votes, now: number) {
  const l = blacksOf(e, now);
  if (!c.auto || !l.length) return l;
  let got = new Set<string>(), clear = 0;
  for (const x of Object.values(v ?? {}).filter((y) => now - y.ts < WEEK).sort((a, b) => a.ts - b.ts)) {
    if (!l.some(([, b]) => b.ts <= x.ts && b.ts > clear)) continue;
    got.add(x.by); if (got.size >= c.votes) { clear = x.ts; got = new Set(); }
  }
  return l.filter(([, b]) => b.ts > clear);
}
/** Nega chorniy bosa olmaydi: o'zida chorniy bor, yoki yo'nalishda hali ko'p ishlamagan (qolgan kun). null — bosa oladi */
export function whyNot(c: BlackCfg, id: string, own: number, reg: Pick<Reg, 'since'> | undefined, now: number): 'own' | number | null {
  if (own > 0) return 'own';
  if (c.trust.includes(id)) return null;
  const left = c.days - (reg?.since ? (now - reg.since) / 86400_000 : 0);
  return left > 0 ? Math.ceil(left) : null;
}
/** Oxirgi n kunda nechta odam tashigan */
export const carried = (x: Carried | undefined, n: number, now: number) => Object.entries(x ?? {}).filter(([k]) => k >= dayKey(now - (n - 1) * 86400_000)).reduce((a, [, [t, p]]) => ({ t: a.t + t, p: a.p + p }), { t: 0, p: 0 });

/** ODAM OLISH FOIZI: from ta chorniygacha 100%, undan keyin har biri step foizdan kamaytiradi */
export const shareBy = (c: BlackCfg, n: number) => (c.on ? Math.max(0, 100 - Math.max(0, n - c.from) * c.step) : 100);
/** Bitta haydovchi bitta mashinaga kuniga bir marta bosa oladi */
export const blackKey = (by: string, now: number) => `${by}-${dayKey(now)}`;

/** Avto raqamining o'rtadagi uchta raqami: 90 A 633 GB → 633, 90 633 ABC → 633 */
export const plateMid = (p: string) => /\d{3}/.exec(p.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^\d{2}/, ''))?.[0] ?? '';

/** Navbat zonasi: bekatdan shuncha metr. Chiqib ketgan hisoblanishi uchun uzoqroqqa borishi kerak (GPS sakrashi navbatni buzmasin) */
export const Q_IN = 150, Q_OUT = 260;
export type End = 'a' | 'c'; // a — mahalladagi boshlanish bekati, c — shahar bekati
export function endAt(l: Pick<Line, 'stops' | 'city' | 'way'>, p: LatLng, r: number): End | undefined {
  if (meters(l.city, p) < r) return 'c';
  return [...l.stops.slice(0, 1), ...(l.way ?? []).slice(0, 1)].some((s) => meters(s, p) < r) ? 'a' : undefined;
}

/** Navbat boshidagi mashina joyi bor holda yo'lga chiqsa, bekatdan shuncha uzoqlashguncha birinchi bo'lib turadi */
export const Q_FAR = 1000;
/** Qaytib kelganda shu masofada «1-navbat berilsinmi?» deb so'raladi, va shuncha vaqt ichida qaytsa */
export const Q_ASK = 200, Q_BACK = 3600_000;
const toEndStop = (l: Pick<Line, 'stops' | 'city' | 'way'>, p: LatLng, e: End) => Math.min(...(e === 'c' ? [l.city] : [...l.stops.slice(0, 1), ...(l.way ?? []).slice(0, 1)]).map((s) => meters(s, p)));
/** cur — hozirgi navbati (t — kelgan vaqti, s — oxirgi marta navbatda ko'ringani, first — birinchi edi), was — birinchi bo'lib ketgan, to'lmagan va mahalladan chiqmagan */
export interface Place { l: string; e: End; t: number; s: number; first?: boolean }
export interface QState { cur: Place | null; was: Place | null }
/** NAVBATNING BIR QADAMI. still — shu joyda qachondan beri turibdi, first — hozir navbat boshidami, full — bo'sh joy qolmagan, edge — mahalla chegarasi (metr) */
export function stepQueue(st: QState, x: { line: Pick<Line, 'id' | 'stops' | 'city' | 'way'> | null; pos: LatLng; still: number; now: number; first: boolean; full: boolean; edge: number }): QState {
  const { line, pos, now, full } = x;
  if (!line) return { cur: null, was: null };
  let { cur, was } = st;
  if (cur) {
    const d = toEndStop(line, pos, cur.e), ok = cur.l === line.id && now - cur.s < 10 * 60_000;
    if (ok && d < Q_OUT) cur = { ...cur, s: now, first: x.first && !full };
    else if (ok && cur.first && !full && d < Q_FAR) cur = { ...cur, s: now };
    else { if (ok && cur.first && !full) was = { ...cur, s: now }; cur = null; }
  }
  // Mashinasi to'ldi, mahalladan chiqdi yoki ko'p vaqt o'tdi: birinchilik huquqi tugaydi. Navbat boshida turgan bo'lsa, so'rash kerak emas
  if (was && (full || was.l !== line.id || now - was.s > Q_BACK || toEndStop(line, pos, was.e) > x.edge || cur?.first)) was = null;
  if (!cur && now - x.still > 10_000) { const e = endAt(line, pos, Q_IN); if (e) cur = { l: line.id, e, t: x.still, s: now }; }
  return { cur, was };
}
/** Birinchi bo'lib ketgan mashina bekatga qaytib keldi: navbatini qaytarishni so'raymiz */
export const canReturn = (st: QState, line: Pick<Line, 'id' | 'stops' | 'city' | 'way'> | null, pos: LatLng | null) => !!line && !!pos && !!st.was && st.was.l === line.id && toEndStop(line, pos, st.was.e) < Q_ASK;
/** «Ha»: eski kelgan vaqti qaytadi, shuning uchun keyin kelganlarning hammasidan oldinda turadi */
export const takeBack = (st: QState, now: number): QState => (st.was ? { cur: { ...st.was, s: now, first: true }, was: null } : st);

type Share = (id: string) => number;
type Q = Pick<DriverPresence, 'id' | 'lineId' | 'vehicle' | 'q'>;
const sameQ = (a: Q, b: Q) => !!a.q && !!b.q && a.q.e === b.q.e && a.lineId === b.lineId && a.vehicle === b.vehicle;
/** Navbat tartibi: avval foizi balandi, foizi teng bo'lsa — oldin kelgani */
export const qOrder = (share: Share) => (a: Q, b: Q) => share(b.id) - share(a.id) || a.q!.t - b.q!.t || (a.id < b.id ? -1 : 1);
/** Shu mashina turgan navbat, boshidan oxirigacha. Joyi to'lgan mashina navbatdan chiqadi */
export function queueOf<T extends Q & { free: number }>(d: Q, all: T[], share: Share): T[] {
  return all.filter((x) => sameQ(x, d) && x.free > 0 && share(x.id) > 0).sort(qOrder(share));
}
/** Taklif navbatdagi mashinalardan biriga tushsa, navbat boshidagisiga beriladi */
export function byQueue<T extends Q>(best: T | undefined, cands: T[], share: Share): T | undefined {
  return best?.q ? cands.filter((x) => sameQ(x, best)).sort(qOrder(share))[0] : best;
}
/** Yo'lda: har bir kamaygan foiz mashinani 60 m uzoqroqda deb hisoblatadi (50% — 3 km) */
export const blackMeters = (share: number) => (100 - share) * 60;
