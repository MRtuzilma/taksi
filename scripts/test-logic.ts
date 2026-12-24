import { bookableCars, RETRY_AUTO, RETRY_REFUSED, WAIT_LIMIT, assignWins, canServe, etaSeconds, giveSeats, isLive, splitPlan, seatsTaken, mergeOrder, nextOfferTarget, nextTarget, seatPrice, yengilPrice, damasPrice, commission } from '../src/live/dispatch';
import { applyMessage } from '../src/live/LiveStore';
import { DEFAULT_CONFIG, SAMPLE_LINES } from '../src/live/config';
import { MAHALLAS, describe, districtAt, guessMahalla, norm } from '../src/live/mahallas';
import { ownFoot, setFoot } from '../src/live/foot';
import { autoStops, addWay, boardStops, cityHalf, dirAt, nearestStop, lanes, lineColor, linesHere, linesNear, snapStop, unspur } from '../src/live/lines';
import { planSeats } from '../src/live/plans';
import { pickOption, turnTo, stepOf, learn, type Option, type Step } from '../src/live/ride';
import { zoomForSpeed } from '../src/live/geo';
import { trimPath } from '../src/live/walk';
import { seatList } from '../src/components/cars';
import type { Assign, Booking, Plan, DriverPresence, Order, OrderView } from '../src/live/types';

let ok = 0;
const check = (name: string, c: boolean) => { if (!c) { console.error('XATO: ' + name); process.exit(1); } ok++; console.log('✓ ' + name); };
const now = 1_000_000;
const drv = (id: string, lat: number, extra: Partial<DriverPresence> = {}): DriverPresence =>
  ({ id, name: id, vehicle: 'damas', plate: '', capacity: 6, free: 6, dir: 'toCity', lineId: 'l1', lat, lng: 60.7, online: true, ts: now, ...extra });
const order: Order = { id: 'o1', pid: 'p', pname: 'Ali', vehicle: 'damas', seats: 3, dir: 'toCity', lineId: 'l1', pickup: { lat: 41.5, lng: 60.7, label: '' }, drop: { lat: 41.55, lng: 60.63, label: '' }, km: 10, price: 24000, status: 'open', ts: now };

const A = drv('A', 41.501), B = drv('B', 41.52), C = drv('C', 41.505, { free: 2 }), D = drv('D', 41.5001, { dir: 'toMahalla' }), E = drv('E', 41.5002, { vehicle: 'yengil' });
const all = [B, A, C, D, E];
check('Eng yaqin mos Damasga birinchi taklif (A)', nextOfferTarget(order, all, [], now)?.id === 'A');
check('A rad etsa — keyingi yaqin (B)', nextOfferTarget(order, all, ['A'], now)?.id === 'B');
check('Hamma Damas rad etsa — yengil avtoga, u ham rad etsa — hech kim', nextOfferTarget(order, all, ['A', 'B'], now)?.id === 'E' && nextOfferTarget(order, all, ['A', 'B', 'E'], now) === null);
check('Joyi yetmagan Damas tanlanmaydi (C: 2 bo‘sh, 3 kishi)', !canServe(C, order));
check('Teskari yo‘nalishdagi Damas tanlanmaydi (D)', !canServe(D, order));
check('Damas bor joyda yengil avtoga Damas buyurtmasi bormaydi (E)', nextOfferTarget(order, all, ['A'], now)?.id !== 'E');
check('Offline/eskirgan haydovchi tanlanmaydi', nextOfferTarget(order, [drv('X', 41.5, { ts: now - 60_000 })], [], now) === null);

const v = (id: string, state: OrderView['state'], ts: number): OrderView => ({ ...order, id, state, declined: [], assign: { orderId: id, driverId: 'A', driverName: 'A', plate: '', vehicle: 'damas', status: 'taken', ts } });
check('Avval olinmagan yo‘lovchiga boradi', nextTarget([v('r', 'riding', 1), v('t', 'taken', 2)])?.order.id === 't');
check('Hammasi mashinada bo‘lsa — manzilga', nextTarget([v('r', 'riding', 1)])?.kind === 'drop');
check('Yengil narx: minimaldan kam emas', yengilPrice(1000, 2500, 10000) === 10000);
check('Yengil narx: 12,5 km × 2500 = 31 500', yengilPrice(12500, 2500, 10000) === 31500);
check('Damas: 3 kishi × 8000 = 24 000', damasPrice(3, 8000) === 24000);
check('Komissiya 5% × 40 000 = 2 000', commission(40000, 5) === 2000);

// --- v0.7 ---
const m = (dec: Record<string, { ts: number; auto?: boolean }>, t: number) => mergeOrder(order, undefined, undefined, dec, t);
check('Javob bermagan haydovchi 30 soniyadan keyin yana navbatda', m({ A: { ts: now, auto: true } }, now + RETRY_AUTO - 1).declined.length === 1 && m({ A: { ts: now, auto: true } }, now + RETRY_AUTO + 1).declined.length === 0);
check('Rad etgan haydovchi 3 daqiqadan keyin yana navbatda', m({ A: { ts: now } }, now + RETRY_REFUSED - 1).declined.length === 1 && m({ A: { ts: now } }, now + RETRY_REFUSED + 1).declined.length === 0);
check('40 daqiqa olinmagan buyurtma yopiladi', m({}, now + WAIT_LIMIT + 1).expired === true && m({}, now + WAIT_LIMIT + 1).state === 'cancelled');
const as = (driverId: string, ts: number, status: Assign['status'] = 'taken'): Assign => ({ orderId: 'o1', driverId, driverName: driverId, plate: '', vehicle: 'damas', status, ts });
check('Ikki haydovchi olsa: oldin bosgani yutadi, tartibdan qat’i nazar', assignWins(as('A', 1), as('B', 2)) && !assignWins(as('B', 2), as('A', 1)));
check('Tugagan safarni boshqa haydovchi o‘zgartira olmaydi', !assignWins(as('B', 0), as('A', 1, 'done')));
check('Eng yaqin yo‘lovchi birinchi olinadi, boshlangan yo‘l saqlanadi', (() => { const f = { ...v('far', 'taken', 1), pickup: { lat: 41.6, lng: 60.7, label: '' } }, n = v('near', 'taken', 2); const p = { lat: 41.5, lng: 60.7 }; return nextTarget([f, n], p)?.order.id === 'near' && nextTarget([f, n], p, 'far')?.order.id === 'far'; })());
check('Yo‘nalish bo‘yicha 1 kishi narxi', seatPrice(DEFAULT_CONFIG, 'damas', { ...SAMPLE_LINES[0], damas: 20000 }) === 20000 && seatPrice(DEFAULT_CONFIG, 'yengil', SAMPLE_LINES[0]) === DEFAULT_CONFIG.yengilSeat);
const raw0 = { drivers: {}, orders: {}, offers: {}, assigns: {}, declines: {}, msgs: {}, tels: {}, plans: {}, books: {}, mfy: {}, cfg: DEFAULT_CONFIG };
check('Telefon soati 10 daqiqa xato bo‘lsa ham haydovchi ko‘rinadi', isLive(applyMessage(raw0, ['drv', 'A'], drv('A', 41.5, { ts: Date.now() - 600_000 }), false).drivers.A, Date.now()));
check('Eskidan qolgan haydovchi yozuvi jonli hisoblanmaydi', !isLive(applyMessage(raw0, ['drv', 'A'], drv('A', 41.5, { ts: Date.now() - 600_000 }), true).drivers.A, Date.now()));
check('Tuman chegarasi: Xonqa, Gurlan, Urganch shahri', districtAt({ lat: 41.48, lng: 60.79 })?.id === 194 && districtAt({ lat: 41.845, lng: 60.39 })?.id === 188 && districtAt({ lat: 41.55, lng: 60.633 })?.id === 191);
check('Yormish nuqtasi: Gurlan, Yormish', (() => { const g = guessMahalla({ lat: 41.85254, lng: 60.41737 }); return g.district.id === 188 && /Yormish/.test(g.mahalla?.n ?? describe({ lat: 41.85254, lng: 60.41737 })); })());
check('Qidiruv kirill va x/h farqisiz', norm('Хонқа') === norm('Xonqa') && norm('Honqa') === norm('Xonqa'));

// --- v0.8: yo'nalish raqami, «Birga», o'rinlar ---
const sh: Order = { ...order, vehicle: 'yengil', lineId: 'l1' };
const y = (id: string, lat: number, free: number, x: Partial<DriverPresence> = {}) => drv(id, lat, { vehicle: 'yengil', capacity: 4, free, lineId: 'l1', ...x });
check('Boshqa raqamli yo‘nalishdagi mashina tanlanmaydi', !canServe(y('a', 41.5, 4, { lineId: 'l2' }), sh) && canServe(y('a', 41.5, 4), sh));
check('Butun mashina: yo‘nalishidan qat’i nazar, faqat bo‘m-bo‘sh mashina', canServe(y('a', 41.5, 4, { lineId: 'l7', dir: 'toMahalla' }), { ...sh, lineId: undefined, dir: undefined, seats: 4 }) && !canServe(y('a', 41.5, 3), { ...sh, lineId: undefined, seats: 4 }));
const sv = (x: Partial<OrderView> = {}): OrderView => ({ ...sh, state: 'waiting', declined: [], ...x });
check('3 kishi: 3 joyli mashina bor — bo‘lish taklif qilinmaydi', splitPlan(sv(), [y('a', 41.5, 2), y('b', 41.6, 3)], now) === null);
check('3 kishi: faqat 2 joyli bor — 2 kishiga bo‘lish taklifi', (() => { const p = splitPlan(sv(), [y('a', 41.5, 1), y('b', 41.6, 2)], now); return p?.driver.id === 'b' && p.n === 2; })());
check('Yo‘nalishda mashina umuman yo‘q — taklif yo‘q', splitPlan(sv(), [y('a', 41.5, 2, { lineId: 'l2' })], now) === null);
check('Tanlangan joy bo‘sh bo‘lsa beriladi, band bo‘lsa boshqasi', giveSeats([2, 3], 2, [1], 4).join() === '2,3' && giveSeats([2, 3], 2, [2], 4).join() === '1,3');
check('Tanlagan joyi bo‘sh mashina yaqinroq farqda afzal', nextOfferTarget({ ...sh, seats: 1, seatIds: [1] }, [y('a', 41.501, 2, { taken: [1, 2] }), y('b', 41.506, 2, { taken: [2, 3] })], [], now)?.id === 'b');
check('Javob berayotgan haydovchiga ikkinchi taklif bormaydi', nextOfferTarget(sh, [y('a', 41.5, 4)], [], now, ['a']) === null);
check('Band o‘rindiqlar: yo‘lovchi va yo‘ldan o‘tirgan birga', seatsTaken('A', [{ ...v('x', 'riding', 1), assign: { ...v('x', 'riding', 1).assign!, seatIds: [4, 5] } }], [1]).join() === '1,4,5');
check('Damas 1+3+2, yengil 1+3 o‘rin', seatList('damas', 6).map((q) => q.y).join() === '112,202,202,202,292,292' && seatList('yengil', 4).length === 4);
const L1 = SAMPLE_LINES[0];
check('Eng yaqin yo‘nalish va bekat', linesNear(SAMPLE_LINES, { lat: 41.48, lng: 60.79 })[0].line.no === 1 && nearestStop(L1, { lat: 41.48, lng: 60.79 }).label === 'Xonqa bekati');
const P = (x: number, y = 0) => ({ lat: 41.5 + y / 111000, lng: 60.7 + x / 83300 });
check('Yo‘l chizig‘i bekatga burilib kirmaydi (shoxcha olib tashlanadi)', unspur([P(0), P(100), P(100, 80), P(100), P(300)]).length === 3);
check('Bekat yo‘l yoniga tekislanadi, uzog‘i qabul qilinmaydi', Math.abs(snapStop([P(0), P(1000)], P(400, 90))!.lat - 41.5) < 1e-5 && snapStop([P(0), P(1000)], P(400, 400)) === null);
check('Yo‘l nuqtasi o‘z o‘rniga qo‘yiladi', addWay([P(0), P(800)], [P(0), P(800), P(2000)], P(400, 50))[1].lng === P(400).lng && addWay([P(0)], [P(0), P(800)], P(-300))[0].lng === P(-300).lng);
check('Mahalladan o‘tadigan hamma yo‘nalish variant bo‘ladi', linesHere(linesNear([L1, { ...L1, id: 'x', no: 50 }, { ...SAMPLE_LINES[4], mfy: [77] }, SAMPLE_LINES[6]], { lat: 41.48, lng: 60.77 }, 77)).length === 3);

// --- v0.9 ---
const dOrd: Order = { ...order, seats: 2 };
check('Damas yo‘q bo‘lsa, Damas buyurtmasi yengil avtoga boradi', nextOfferTarget(dOrd, [y('e', 41.5, 3)], [], now)?.id === 'e' && nextOfferTarget(dOrd, [y('e', 41.5, 3), drv('dm', 41.6)], [], now)?.id === 'dm');
check('Yengil buyurtmasi Damasga bormaydi', !canServe(drv('dm', 41.5), sh));
const path = [{ lat: 41.4, lng: 60.8 }, { lat: 41.5, lng: 60.8 }, { lat: 41.6, lng: 60.8 }];
check('Yarim yo‘ldan keyin tomon almashadi', dirAt(cityHalf(path, { lat: 41.45, lng: 60.801 })) === 'toCity' && dirAt(cityHalf(path, { lat: 41.55, lng: 60.801 })) === 'toMahalla');
check('Yarmi atrofida tomon sakramaydi', cityHalf(path, { lat: 41.503, lng: 60.8 }, false) === false && cityHalf(path, { lat: 41.497, lng: 60.8 }, true) === true);
check('Bosib o‘tilgan yo‘l kesiladi', (() => { const t = trimPath(path, { lat: 41.55, lng: 60.8 }); return t.length === 2 && t[0].lat === 41.55 && t[1].lat === 41.6; })());
check('Safardagi mashinaning vaqti: avval safarini tugatadi', etaSeconds(drv('q', 41.5, { lead: 600 }), { lat: 41.55, lng: 60.7 }, { lat: 41.55, lng: 60.7 }) === 600);
const pl: Plan = { id: 'r1', driverId: 'A', driverName: 'A', plate: '', vehicle: 'damas', capacity: 6, lineId: 'l1', dir: 'toCity', at: now, block: [1], ts: now };
const bk = (pid: string, seatIds: number[], ts: number): Booking => ({ planId: 'r1', pid, name: pid, seatIds, pickup: order.pickup, drop: order.drop, price: 0, ts });
check('Rejali reys: bir joyni ikki kishi bossa, oldin yozgani oladi, ikkinchisiga boshqa joy', (() => { const r = planSeats(pl, [bk('b', [2, 3], 5), bk('a', [2], 4)]); return r.list[0].pid === 'a' && r.list[0].seats.join() === '2' && r.list[1].seats.join() === '3,4' && r.free === 2; })());
check('Rejali reys to‘lsa, bo‘sh joy 0', planSeats(pl, [bk('a', [2, 3, 4], 4), bk('b', [5, 6], 5)]).free === 0);
check('Yo‘nalishlar o‘zidan-o‘zi chiqmaydi, admin tuzadi', DEFAULT_CONFIG.lines.length === 0);
{
  const at = { lat: 41.47, lng: 60.79 }, m = linesNear([L1], at)[0].m;
  check('Admin chegarasi: ichida taklif qilinadi, tashqarida yo‘q', linesHere(linesNear([{ ...L1, reach: m + 50 }], at)).length === 1 && linesHere(linesNear([{ ...L1, reach: Math.max(1, m - 50) }], at)).length === 0);
}
check('Mahalla biriktirilgan yo‘nalish birinchi chiqadi', linesNear([L1, { ...SAMPLE_LINES[4], mfy: [77] }], { lat: 41.48, lng: 60.79 }, 77)[0].line.no === 5);
check('Eski ro‘yxatdagi mahallalar joyida', ['Sayot', 'Madaniy yer', 'Hurriyat', 'Iftixor', 'Chatko‘pir'].every((q) => MAHALLAS.some((x) => norm(x.n).startsWith(norm(q)))) && MAHALLAS.length >= 730);
check('Bitta tumanda bir xil nom ikki marta yozilmagan', new Set(MAHALLAS.map((m) => m.d + norm(m.n))).size === MAHALLAS.length);
// BEKATLAR
const op = (key: string, m: number, road = false): Option => ({ key, road, at: { lat: 41.5, lng: 60.7, label: key }, w: { at: { lat: 41.5, lng: 60.7 }, m, sec: m / 1.25, points: [] } });
const none = () => undefined;
check('Eng yaqin bekat tanlanadi', pickOption([op('b', 520), op('a', 400), op('road', 300, true)], none)?.o.key === 'a');
check('Odatdagi bekat 20 % gacha uzoq bo‘lsa ham tanlanadi', pickOption([op('a', 400), op('b', 470)], (k) => (k === 'b' ? { n: 1, ts: 1 } : undefined))?.o.key === 'b');
check('Odatdagi bekat juda uzoq bo‘lsa — yaqini', pickOption([op('a', 400), op('b', 600)], (k) => (k === 'b' ? { n: 9, ts: 1 } : undefined))?.o.key === 'a');
check('Ko‘proq tanlangan bekat ustun', pickOption([op('a', 400), op('b', 450), op('c', 460)], (k) => ({ b: { n: 1, ts: 9 }, c: { n: 3, ts: 1 } } as Record<string, { n: number; ts: number }>)[k])?.o.key === 'c');
check('Odat bo‘lmasa, mahallaning asosiy bekati ustun', pickOption([op('a', 400), { ...op('m', 460), main: true }], none)?.o.key === 'm' && pickOption([op('a', 400), { ...op('m', 900), main: true }], none)?.o.key === 'a');
check('Yo‘l bo‘yida turgan, bekat uzoq — shu yerda', pickOption([op('a', 900), op('road', 90, true)], none)?.o.key === 'road');
const go = (secs: number, east: number, jit = 0): Step[] => Array.from({ length: secs + 1 }, (_, i) => { const x = i * 1.3 * east + (i % 2 ? jit : 0); return stepOf(i * 1000, { lat: 41.5, lng: 60.7 + x / 83000 }, [op('sharq', 300 - x), op('garb', 340 + x)]); });
const both = [op('sharq', 300), op('garb', 340)];
check('G‘arbga 9 soniya yursa — g‘arbdagi bekat', turnTo(go(9, -1), 'sharq', both, none)?.key === 'garb');
check('4 soniyada hali almashtirmaydi', turnTo(go(4, -1), 'sharq', both, none) === null);
check('Tanlangan bekatga ketayotgan bo‘lsa — almashmaydi', turnTo(go(20, 1), 'sharq', both, none) === null);
check('Joyida turganda GPS sakrashi almashtirmaydi', turnTo(go(20, 0, 12), 'sharq', both, none) === null);
check('Tanlov eslab qolinadi', learn(learn({}, 'x', 1), 'x', 2).x.n === 2);
const mid = { lat: (L1.stops[0].lat + L1.stops[1].lat) / 2, lng: (L1.stops[0].lng + L1.stops[1].lng) / 2 };
check('Haydovchi bekati tartibda o‘z o‘rnida', boardStops({ ...L1, extra: [{ ...mid, id: 'e', lineId: 'l1', label: 'O‘rta', by: 'd', byName: 'D', ts: 1 }] }).some((x, i, a) => x.label === 'O‘rta' && i > 0 && i < a.length));

check('Tez yursa xarita uzoqlashadi, to‘xtasa yaqinlashadi', zoomForSpeed(0) === 17 && zoomForSpeed(8) > zoomForSpeed(20) && zoomForSpeed(60) === 13.4);
check('Bir yo‘ldagi yo‘nalishlar yonma-yon chiziladi', (() => { const a = Array.from({ length: 30 }, (_, i) => P(i * 100)), b = a.slice(5), c = Array.from({ length: 30 }, (_, i) => P(i * 100, 5000)); return lanes([a, b, c]).join() === '0,1,0'; })());
{
  const a = autoStops([P(0), P(10000)], [{ name: 'Yaqin MFY', ...P(3000, 200) }, { name: 'Zich', ...P(3300, 300) }, { name: 'Uzoq', ...P(5000, 3000) }, { name: 'Shaharda', ...P(9800) }], 'Bosh bekati');
  check('Bekatlar o‘zi qo‘yiladi: yaqin qishloqlar, orasi 800 m dan kam emas', a.map((x) => x.label).join() === 'Bosh bekati,Yaqin bekati');
  setFoot([{ pts: [P(0), P(52)] }]);
  check('Admin yo‘lagi har 5 metrda bo‘linadi', ownFoot()[0].length === 12);
  setFoot(undefined);
}
check('Uchta yonma-yon yo‘nalish rangi har xil', new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].map((no) => lineColor({ no }))).size === 9);
{
  const me = { lat: 41.47, lng: 60.79 }, y = (id: string, lat: number, x: Partial<DriverPresence>) => drv(id, lat, { lng: 60.79, vehicle: 'yengil', capacity: 4, free: 4, ...x });
  const l = [y('yol', 41.5, { lineId: 'l1', dir: 'toCity' }), y('teskari', 41.471, { lineId: 'l1', dir: 'toMahalla' }), y('erkin', 41.475, { lineId: undefined }), y('uzoq', 41.6, { lineId: undefined }), drv('d', 41.47, { lineId: 'l1', dir: 'toCity' })];
  check('Bron: yo‘nalishdagi va mahalladagi yo‘nalishsiz yengil avtolar', bookableCars('yengil', 'l1', 'toCity', me, l, now).map((d) => d.id).join() === 'erkin,yol');
  check('Bron: Damasda faqat shu yo‘nalishdagilar', bookableCars('damas', 'l1', 'toCity', me, l, now).map((d) => d.id).join() === 'd');
}

console.log(`\nHammasi to‘g‘ri: ${ok} ta tekshiruv.`);
// (qo'shimcha) sinov harakati marshrut bo'ylab oldinga siljiydi
