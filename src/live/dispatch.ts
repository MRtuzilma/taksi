// BUYURTMANI HAYDOVCHILARGA TARQATISH QOIDALARI
// Bu funksiyalar "toza": internet yoki xaritaga bog'liq emas, shuning uchun test bilan tekshiriladi.
import { sideClash } from './lines';
import { meters } from './geo';
import { withSur } from './market';
import { billOf } from './bill';
import { blackMeters, byQueue } from './queue';
import type { Act, Assign, Config, Decline, DriverPresence, LatLng, Line, Order, OrderView, TripStatus, VehicleType, Meter } from './types';

/** Javob bermagan haydovchiga shuncha vaqtdan keyin yana taklif boradi. */
export const RETRY_AUTO = 30_000;
/** O'zi rad etgan haydovchiga esa shuncha vaqtdan keyin. */
export const RETRY_REFUSED = 180_000;
/** Hech kim olmagan buyurtma shuncha vaqtdan keyin yopiladi. */
export const WAIT_LIMIT = 40 * 60_000;

/** Haydovchi hozir ishlayaptimi. Aloqa qisqa uzilsa ham mashina xaritadan yo'qolib, yonib-o'chib turmaydi. */
export function isLive(d: DriverPresence, now: number): boolean {
  return d.online && now - (d.seen ?? d.ts) < 150_000;
}
/** Taklif yuborsa bo'ladimi: yaqinda javob bergan haydovchi */
export const isFresh = (d: DriverPresence, now: number) => isLive(d, now) && now - (d.seen ?? d.ts) < 75_000;

/** Haydovchi shu yo'nalishda va shu tomonga ketyaptimi. */
export function onLine(d: { lineId?: string; dir?: string }, o: { lineId?: string; dir?: string }): boolean {
  return d.lineId === o.lineId && (!d.dir || !o.dir || d.dir === o.dir);
}

/** Admin shu yo'nalishga yengil avtolarni qo'shganmi */
export const carsOn = (l?: Pick<Line, 'car'> | null) => l?.car !== false;

/** Yo'nalish belgilamagan yengil avto: yo'lovchi yaqinida (3 km) tursa, uni ham olib keta oladi. */
export const ROAM = 3000;
const roams = (d: DriverPresence, o: { vehicle: VehicleType; pickup?: LatLng }) => o.vehicle === 'yengil' && d.vehicle === 'yengil' && !d.lineId && !!o.pickup && meters(d, o.pickup) < ROAM;

/** Oldindan band qilishda ko'rinadigan mashinalar: shu yo'nalishda shu tomonga ketayotganlari va mahalladagi yo'nalishsiz yengil avtolar, yaqindan uzoqqa. */
export function bookableCars(v: VehicleType, lineId: string, dir: string, from: LatLng, drivers: DriverPresence[], now: number): DriverPresence[] {
  return drivers.filter((d) => isLive(d, now) && d.vehicle === v && (onLine(d, { lineId, dir }) || roams(d, { vehicle: v, pickup: from }))).sort((a, b) => meters(a, from) - meters(b, from));
}

/** Damas buyurtmasini yengil avto ham ola oladi (yo'nalishda Damas bo'lmasa), teskarisi mumkin emas. */
const vehicleFits = (d: DriverPresence, o: Pick<Order, 'vehicle' | 'lineId'>) => d.vehicle === o.vehicle || (o.vehicle === 'damas' && d.vehicle === 'yengil' && !!o.lineId);

/** Shu buyurtmani shu haydovchi ola oladimi: tur, yo'nalish raqami, bo'sh o'rin. */
export function canServe(d: DriverPresence, o: Order): boolean {
  if (!vehicleFits(d, o) || (o.comfort && !d.comfort)) return false;
  if (o.lineId && !onLine(d, o) && !roams(d, o)) return false;
  if (o.lineId && d.lineId === o.lineId && sideClash(d.sd, o.sd)) return false; // ajralgan yo'lning boshqa shoxidan ketyapti
  return d.free >= o.seats;
}

type Want = Pick<Order, 'vehicle' | 'lineId' | 'dir' | 'comfort' | 'sd'> & { pickup?: LatLng };
/** Shu yo'nalishda ishlayotgan mashinalar. Bo'sh joyli Damas bo'lmasa, uning o'rniga yengil avtolar. */
export function carsFor(o: Want, drivers: DriverPresence[], now: number, seats = 1, skip: string[] = []): DriverPresence[] {
  const l = drivers.filter((d) => isLive(d, now) && d.free >= seats && !skip.includes(d.id) && vehicleFits(d, o) && (!o.comfort || d.comfort) && (!o.lineId || (onLine(d, o) && !sideClash(d.sd, o.sd)) || roams(d, o)));
  const own = l.filter((d) => d.vehicle === o.vehicle);
  return own.length ? own : l;
}

/** Mashina yo'lovchiga qancha vaqtda yetadi (soniya). Safarda bo'lsa, avval uni tugatadi. */
export function etaSeconds(d: DriverPresence, p: LatLng, end?: LatLng): number {
  const e = end ?? d.end;
  return d.lead ? d.lead + (e ? meters(e, p) : 0) * 1.3 / 9 : meters(d, p) * 1.3 / 9;
}

/**
 * REYTING (faqat yo'nalishsiz, butun mashina buyurtmasida; yo'nalishda yulduz hisobga olinmaydi): masofaga qo'shiladigan "jarima" (metr). Reytingi baland haydovchi biroz uzoqroqda bo'lsa ham oldinda turadi:
 * odatda 300 m gacha, yo'lovchi reytingi ham yaxshi bo'lsa 500 m, ustiga safar qimmat bo'lsa 800 m gacha ustunlik.
 * Reytingi past yo'lovchiga esa reytingi o'ziga yaqin haydovchi beriladi. Bahosi yo'qlar o'rtacha (4,8) hisoblanadi.
 */
export const RATE0 = 4.8;
export function ratePenalty(driver: number | undefined, passenger: number | undefined, price: number): number {
  const d = driver ?? RATE0, p = passenger ?? RATE0;
  if (p < 4.2) return Math.min(2, Math.abs(d - p) / 0.5) * 250;
  return Math.min(2, Math.max(0, 5 - d) / 0.5) * (300 + (p >= 4.5 ? 200 : 0) + (price >= 40_000 ? 300 : 0));
}
/** O'rtacha baho. Baho kam bo'lsa, bitta yomon baho odamni birdan pastga tushirib yubormaydi. */
export function avgStars(l: number[]): { avg: number; n: number; weight: number } | null {
  if (!l.length) return null;
  const s = l.reduce((a, b) => a + b, 0);
  return { avg: s / l.length, n: l.length, weight: (RATE0 * 3 + s) / (l.length + 3) };
}

/** HAYDOVCHI YULDUZI: 5 dan boshlanadi. Yo'lovchilar bahosi (uchta «5» bilan qo'shib) va intizom ayirmasidan chiqadi. */
export function driverStars(l: number[], act?: Act): { avg: number; n: number; weight: number } | null {
  if (!l.length && !act) return null;
  const v = Math.min(5, Math.max(1, base5(l) + (act?.adj ?? 0)));
  return { avg: v, n: l.length, weight: v };
}
const base5 = (l: number[]) => (15 + l.reduce((a, b) => a + b, 0)) / (l.length + 3);
const r1 = (n: number) => Math.round(n * 100) / 100;
/** Buyurtmani olib, voz kechsa: -0,2, har beshinchisida -0,3 */
export function missed(a: Act | undefined, ts: number): Act {
  const miss = (a?.miss ?? 0) + 1;
  return { miss, run: 0, adj: r1((a?.adj ?? 0) - (miss % 5 ? 0.2 : 0.3)), ts };
}
/** Ketma-ket 5 ta safar: +0,1, keyingi har 5 tasiga +0,5. 5 yulduzdan oshmaydi. */
export function served(a: Act | undefined, l: number[], ts: number): Act {
  const run = (a?.run ?? 0) + 1, add = run % 5 ? 0 : run === 5 ? 0.1 : 0.5;
  return { miss: a?.miss ?? 0, run, adj: r1(Math.min((a?.adj ?? 0) + add, Math.max(a?.adj ?? 0, 5 - base5(l)))), ts };
}
/** YO'NALISHSIZ (butun mashina) buyurtmada haydovchi olishdan oldin nimani ko'radi: yulduzi qancha baland bo'lsa, shuncha ko'p */
export interface See { from: boolean; dist: boolean; to: boolean; sum: boolean }
export function seeOf(o: Pick<Order, 'lineId'>, star: number): See {
  if (o.lineId || star >= 4.7) return { from: true, dist: true, to: true, sum: true };
  if (star >= 4) return { from: true, dist: true, to: false, sum: true };
  if (star >= 2) return { from: true, dist: true, to: false, sum: false };
  return { from: false, dist: false, to: false, sum: true };
}

/**
 * DAMAS USTUNLIGI. Damas yo'lovchisini yo'nalishdagi yengil avto ham olib keta oladi. Kimga berilishi:
 * har mashinaning "narxi" metrda: masofasi. Yulduz hisobga olinmaydi. Yengil avtoga admin belgilagan ustunlik qo'shiladi (1% = 100 m).
 * Uch va undan ko'p kishi bo'lsa Damasga yana 5% qo'shiladi.
 * Shuning uchun 20% da yengil avto Damasdan 2 km dan ko'proq yaqin bo'lsagina oladi. 100%: faqat Damas qolmaganda.
 */
export const ADV0 = 20;
export function advMeters(adv: number, o: Pick<Order, 'seats'>): number {
  if (adv >= 100) return 1e6;
  return Math.max(0, adv + (o.seats >= 3 ? 5 : 0)) * 100;
}

/**
 * Navbatdagi taklif kimga borishini aniqlaydi.
 * Qoida: eng yaqin mos haydovchiga (reyting ustunligi bilan); u rad etsa yoki vaqt tugasa — keyingisiga.
 * Hamma rad etgan bo'lsa — null (buyurtma ochiq qoladi, Damaslar xaritada ko'rishda davom etadi).
 */
export function nextOfferTarget(o: Order, drivers: DriverPresence[], declined: string[], now: number, busy: string[] = [], adv = 100, share: (id: string) => number = () => 100, local?: { is: (d: DriverPresence) => boolean; sec: number }): DriverPresence | null {
  // Yo'lovchi tanlagan o'rindiqlari bo'sh mashina 1,5 km gacha uzoqroq bo'lsa ham afzal
  const cost = (d: DriverPresence) => (d.id === o.want ? -1e6 : 0) + (d.lead ? d.lead * 9 + (d.end ? meters(d.end, o.pickup) : 0) : meters(d, o.pickup)) + (o.seatIds?.some((s) => d.taken?.includes(s)) ? 1500 : 0) + (o.lineId ? 0 : ratePenalty(d.rating, o.prate, o.price)) + (d.vehicle !== o.vehicle ? advMeters(adv, o) : 0) + blackMeters(share(d.id));
  const skip = [...declined, ...busy], ok = drivers.filter((d) => isFresh(d, now) && !skip.includes(d.id) && share(d.id) > 0);
  const cands = ok.filter((d) => canServe(d, o)).sort((a, b) => cost(a) - cost(b));
  // BUTUN MASHINA MAHALLAGA: shu tomonda yashaydigan yoki ishlaydigan haydovchi sal kechroq yetsa ham birinchi unga. U olmasa — boshqalarga
  if (!o.lineId && local && local.sec > 0 && cands.length && cands[0].id !== o.want) {
    const first = Math.min(...cands.map((d) => etaSeconds(d, o.pickup))), own = cands.find((d) => local.is(d) && etaSeconds(d, o.pickup) <= first + local.sec);
    if (own) return own;
  }
  // Bekatda navbat bor: taklif eng yaqiniga emas, navbat boshidagisiga boradi
  return (cands[0]?.id === o.want ? cands[0] : byQueue(cands[0], cands, share)) ?? null;
}

/** Haydovchidagi faol yo'lovchilar bo'yicha band o'rinlar. */
export function seatsInUse(driverId: string, orders: OrderView[]): number {
  return orders
    .filter((o) => o.assign?.driverId === driverId && (o.state === 'taken' || o.state === 'arrived' || o.state === 'riding'))
    .reduce((s, o) => s + o.seats, 0);
}

/** Haydovchidagi yo'lovchilar egallagan o'rindiqlar raqami. */
export function seatsTaken(driverId: string, orders: OrderView[], street: number[] = []): number[] {
  const out = new Set(street);
  for (const o of orders) if (o.assign?.driverId === driverId && (o.state === 'taken' || o.state === 'arrived' || o.state === 'riding')) o.assign.seatIds?.forEach((s) => out.add(s));
  return [...out].sort((a, b) => a - b);
}

/** Tanlangan o'rindiqlardan bo'shlarini beradi, yetmaganini boshqa bo'sh o'rindiqdan to'ldiradi. */
export function giveSeats(want: number[] | undefined, n: number, taken: number[], capacity: number): number[] {
  const free = Array.from({ length: capacity }, (_, i) => i + 1).filter((s) => !taken.includes(s));
  const got = (want ?? []).filter((s) => free.includes(s)).slice(0, n);
  for (const s of free) if (got.length < n && !got.includes(s)) got.push(s);
  return got.sort((a, b) => a - b);
}

/**
 * Hamma birga sig'adigan mashina bo'lmasa: eng ko'p odam sig'adigani qaysi va necha kishi ketadi.
 * Sig'adigan mashina bor bo'lsa — null (uni kutamiz).
 */
export function splitPlan(o: Pick<OrderView, 'seats' | 'vehicle' | 'lineId' | 'dir' | 'sd' | 'pickup' | 'declined'>, drivers: DriverPresence[], now: number): { driver: DriverPresence; n: number } | null {
  if (o.seats < 2 || !o.lineId) return null;
  if (carsFor(o, drivers, now, o.seats, o.declined).length) return null;
  const l = carsFor(o, drivers, now, 1, o.declined);
  if (!l.length) return null;
  const best = l.sort((a, b) => b.free - a.free || meters(a, o.pickup) - meters(b, o.pickup))[0];
  return { driver: best, n: best.free };
}

/**
 * Haydovchi navbatdagi qayerga borishi kerak:
 * avval hali olinmagan yo'lovchilar (eng yaqini birinchi), keyin mashinadagilarning manzili.
 */
export function nextTarget(myJobs: OrderView[], pos: LatLng | null = null, keepId?: string): { order: OrderView; kind: 'pickup' | 'drop' } | null {
  const pick = (state: OrderView['state'], at: (o: OrderView) => LatLng) => {
    const l = myJobs.filter((o) => o.state === state && !(state === 'riding' && o.meter)); // «o'zim ko'rsataman»: manzili yo'q
    // Yo'lda manzil almashib turmasligi uchun boshlangan yo'nalish saqlanadi
    const keep = l.find((o) => o.id === keepId);
    if (keep) return keep;
    return l.sort((a, b) => (pos ? meters(pos, at(a)) - meters(pos, at(b)) : (a.assign?.ts ?? 0) - (b.assign?.ts ?? 0)))[0];
  };
  const p = pick('taken', (o) => o.pickup);
  if (p) return { order: p, kind: 'pickup' };
  const r = pick('riding', (o) => o.drop);
  if (r) return { order: r, kind: 'drop' };
  return null;
}

/** Buyurtma, taklif, olish va rad etishlardan yagona ko'rinish yasaydi. */
export function mergeOrder(o: Order, assign: Assign | undefined, offer: OrderView['offer'], declines: Record<string, Decline>, now: number, meter?: Meter): OrderView {
  const declined = Object.keys(declines).filter((d) => now - declines[d].ts < (declines[d].auto ? RETRY_AUTO : RETRY_REFUSED));
  let state: OrderView['state'] = 'waiting';
  if (o.status === 'cancelled') state = 'cancelled';
  else if (assign) state = assign.status as TripStatus;
  const expired = state === 'waiting' && now - o.ts > WAIT_LIMIT;
  if (expired) state = 'cancelled';
  return { ...o, ...billOf(o, meter, assign?.fin), state, assign, offer, declined, expired };
}

/** Ikki haydovchi bir vaqtda olsa: oldin bosgani yutadi. Hamma telefonda natija bir xil chiqadi. */
export function assignWins(next: Assign, cur: Assign | undefined): boolean {
  if (!cur || cur.driverId === next.driverId) return true;
  if (cur.status === 'done') return false;
  return next.ts < cur.ts || (next.ts === cur.ts && next.driverId < cur.driverId);
}

/** Yo'nalishda 1 kishi narxi. */
export function seatPrice(cfg: Config, vehicle: VehicleType, line?: Line | null): number {
  return withSur(vehicle === 'damas' ? line?.damas || cfg.damasSeat : line?.yengil || cfg.yengilSeat, cfg);
}
export function damasPrice(seats: number, perSeat: number): number {
  return seats * perSeat;
}
export function yengilPrice(roadMeters: number, perKm: number, min: number): number {
  return Math.ceil(Math.max(min, (roadMeters / 1000) * perKm) / 500) * 500;
}
/** Butun mashina yo'lovchi oldiga kelishi uchun haq (500 so'mgacha yaxlitlanadi) */
export function comeFee(m: number, cfg: Pick<Config, 'comePerKm'>): number {
  return Math.round(((m / 1000) * cfg.comePerKm) / 500) * 500;
}
/** Butun mashina narxi: kelishi + yo'l, eng kam narxdan past emas */
export function wholePrice(tripM: number, comeM: number, cfg: Pick<Config, 'comePerKm' | 'yengilPerKm' | 'yengilMin' | 'sur'>): number {
  return withSur(Math.max(cfg.yengilMin, comeFee(comeM, cfg) + yengilPrice(tripM, cfg.yengilPerKm, 0)), cfg);
}
/** Komfort tarifida 1 km va eng kam narx boshqa */
export const tierCfg = <T extends Pick<Config, 'yengilPerKm' | 'yengilMin' | 'comfortPerKm' | 'comfortMin'>>(cfg: T, comfort: boolean): T => (comfort ? { ...cfg, yengilPerKm: cfg.comfortPerKm, yengilMin: cfg.comfortMin } : cfg);
/** Yo'nalishdan ichkariga kirib olib ketish haqi: har homeStep metr uchun homeFee */
export function doorFee(m: number, cfg: Pick<Config, 'homeStep' | 'homeFee'>): number {
  return m <= 60 ? 0 : Math.ceil(m / Math.max(50, cfg.homeStep)) * cfg.homeFee;
}
export function commission(price: number, pct: number): number {
  return Math.round((price * pct) / 100);
}
