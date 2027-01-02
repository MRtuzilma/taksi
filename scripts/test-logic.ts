import { socialName, socialUrl } from '../src/live/social';
import { carKinds, guideFor, newsFor, privacyFor, pubDrivers, pubLines, slogan, svcOf, type Svc } from '../src/live/svc';
import { GUIDE_D, GUIDE_P, NEWS, PRIVACY, type Part } from '../src/live/about';
import { crosses, insertAt } from '../src/live/zone';
import { CENTERS, goesTo, whereText } from '../src/live/where';
import PHR from '../src/live/phrases.json';
import { driverStars, missed, seeOf, served } from '../src/live/dispatch';
import { balance, bonusRow, canPay, cashback, bornAt, cashStats, cleanLink, cleanStore, inviterOf, storeUrl, inviteUrl, dayFees, pctRow, findDriver, fineRow, giftRow, phoneTag, pulOf, refRows, refSum, tierOf } from '../src/live/pul';
import { fromInput, dayInput, alarmStage, gameFor, gameIcs, leftText, maskPhone, titleOf, units, winPhone, newTicket, pickIndex, pool, ticketNo, tripsIn } from '../src/live/game';
import { pack, toRate, unpack } from '../src/live/cast';
import { makeXlsx } from '../src/live/xlsx';
import { writeFileSync } from 'node:fs';
import { goodPass, leftText as passLeft, lockCfg, lockState, passHash, shareWith } from '../src/live/lock';
import { addRow, balance as scaleOf, basis, compact, dayWeight, isHoliday, heatOf, histOf, hours, sideOf, usual as usualDem, verdict, type History, type Row } from '../src/live/forecast';
import { activeBlacks, BLACK0, blackCfg, byQueue, carried, endAt, canReturn, plateMid, queueOf, shareBy, stepQueue, takeBack, type QState, votersOf, whyNot } from '../src/live/queue';
import { bend, forksNear, makeLoop, planSides, sideClash, sidesAt, canWork, moveOn, type Move, passedBy } from '../src/live/lines';
import type { Black, BlackVote, Money, OrderView, Want, DriverPresence } from '../src/live/types';
import { usual } from '../src/live/plans';
import { autoPick, stopKey } from '../src/live/ride';
import type { Act, Line } from '../src/live/types';
const cfgLine = { id: 'x', no: 1, name: 'x', stops: [] };
import { autoSur, fuelPct, noWeather, withSur } from '../src/live/market';
import { advance, push, shownAt, track } from '../src/live/motion';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { armsAt, findRoute, mudOf, patchGraph, readGraph } from '../src/live/offlineRouter';
import { addYur, dirtPass, learnedTurns, mudSince, openDirt, skippedTurn, soaked, softFix, tookTurn, type Trail } from '../src/live/learn';
import { addYog, askRain, mudAtPlace, mudMap, saysOf, sinceAt } from '../src/live/rain';
import { signsOf, turnSide } from '../src/live/signs';
import { dropRows } from '../src/live/pul';
const placeOn = (l: { lat: number; lng: number }[], m: number) => { for (let i = 1; i < l.length; i++) { const d = meters(l[i - 1], l[i]); if (d >= m) return { lat: l[i - 1].lat + ((l[i].lat - l[i - 1].lat) * m) / (d || 1), lng: l[i - 1].lng + ((l[i].lng - l[i - 1].lng) * m) / (d || 1) }; m -= d; } return l[l.length - 1]; };
import { guideStep, makeGuide } from '../src/live/guide';
import { nearStage } from '../src/live/voice';
import { avgStars, carsOn, isFresh, tierCfg, bookableCars, doorFee, wholePrice, RETRY_AUTO, RETRY_REFUSED, WAIT_LIMIT, assignWins, canServe, etaSeconds, giveSeats, isLive, splitPlan, seatsTaken, mergeOrder, nextOfferTarget, nextTarget, seatPrice, yengilPrice, damasPrice, commission } from '../src/live/dispatch';
import { applyMessage } from '../src/live/LiveStore';
import { DEFAULT_CONFIG, SAMPLE_LINES } from '../src/live/config';
import chegara from '../src/live/mfy-chegara.json';
import { MAHALLAS, describe, districtAt, guessMahalla, norm, mahallaAt, coordFits, mahallasOf } from '../src/live/mahallas';
import { findAddress, readBook, splitHouse, withSpots } from '../src/live/address';
import { allCams, camAhead } from '../src/live/cams';
import { billed, billOf, meterPrice, outMeters, startWait, stepMeter, stopWait, waitFee } from '../src/live/bill';
import { ownFoot, setFoot } from '../src/live/foot';
import { autoStops, addWay, boardStops, dirAtEnd, dirFor, passedBy, nearestStop, lanes, lineColor, linesHere, linesNear, snapStop, unspur } from '../src/live/lines';
import { planSeats } from '../src/live/plans';
import { pickOption, turnTo, stepOf, learn, type Option, type Step } from '../src/live/ride';
import { meters, pointAt, zoomForSpeed } from '../src/live/geo';
import { onPath, pathLength, SegGrid, trimPath } from '../src/live/walk';
import { seatList } from '../src/components/cars';
import type { Config, Weather, LatLng, Assign, Booking, Plan, DriverPresence, Order, OrderView } from '../src/live/types';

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
check('Offline/eskirgan haydovchi tanlanmaydi', nextOfferTarget(order, [drv('X', 41.5, { ts: now - 200_000 })], [], now) === null);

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
check('Haydovchi tomoni yo‘lda o‘zgarmaydi, faqat oxirida', dirAtEnd(path, { lat: 41.45, lng: 60.801 }) === undefined && dirAtEnd(path, { lat: 41.57, lng: 60.801 }) === undefined && dirAtEnd(path, { lat: 41.595, lng: 60.8 }) === 'toMahalla' && dirAtEnd(path, { lat: 41.402, lng: 60.8 }) === 'toCity');
{
  const L = { city: { lat: 41.6, lng: 60.8, label: 'Shahar' } }, me = { lat: 41.56, lng: 60.8 }, car = (lat: number, x = {}) => ({ ...drv('q', lat), lng: 60.8, lineId: 'L', dir: 'toCity' as const, ...x });
  { const C = { lat: 41.6, lng: 60.8, label: 'c' }, at = (km: number, e = 0) => ({ lat: 41.6 + km / 111.2, lng: 60.8 + e / 83.1 }), Z = { id: 'z', n: 'Urganch', pts: [at(-3, -3), at(-3, 3), at(1, 3), at(1, 6), at(5, 6), at(5, -3)] }, f = (p: { lat: number; lng: number }, was?: 'toCity' | 'toMahalla', zs = [Z]) => dirFor({ city: C }, p, was, zs);
    check('Shahar chegarasi: ichida mahallaga, tashqarisida shaharga, o‘yiq joyi ham to‘g‘ri', f(at(4.8)) === 'toMahalla' && f(at(5.2)) === 'toCity' && f(at(3, 5)) === 'toMahalla' && f(at(-1, 5)) === 'toCity' && f(at(2, -3.2)) === 'toCity');
    check('Chegara yo‘q yoki boshqa shaharniki bo‘lsa — bekatdan 2,5 km', f(at(4.8), undefined, []) === 'toCity' && f(at(2), undefined, []) === 'toMahalla' && f(at(2), undefined, [{ ...Z, pts: Z.pts.map((p) => ({ lat: p.lat + 1, lng: p.lng })) }]) === 'toMahalla');
    check('Chegarada GPS sakrasa, tomon almashib turmaydi', f(at(5.05), 'toMahalla') === 'toMahalla' && f(at(4.95), 'toCity') === 'toCity' && f(at(5.2), 'toMahalla') === 'toCity');
    check('O‘zini kesgan chegara bilinadi, nuqta eng yaqin tomoniga qo‘shiladi', !crosses(Z.pts) && crosses([at(0, 0), at(2, 2), at(0, 2), at(2, 0)]) && JSON.stringify(insertAt(Z.pts, at(5.3, 1))[5]) === JSON.stringify(at(5.3, 1)) && insertAt(Z.pts, at(5.3, 1)).length === 7); }
  check('Yo‘lning shaharga yaqin yarmida ham «shaharga» bo‘ladi, shahar bekatida «mahallaga»', dirFor(L, me) === 'toCity' && dirFor(L, { lat: 41.45, lng: 60.8 }) === 'toCity' && dirFor(L, { lat: 41.595, lng: 60.8 }) === 'toMahalla');
  check('O‘tib ketgan mashina chaqirilmaydi, kelayotgani chaqiriladi', passedBy(path, car(41.57), 'L', me) && !passedBy(path, car(41.5), 'L', me) && !passedBy(path, car(41.57, { dir: 'toMahalla' }), 'L', me) && !passedBy(path, car(41.561), 'L', me));
}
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
check('Bitta tumanda bir xil nom ikki marta yozilmagan', (() => { const l = MAHALLAS.filter((m) => !m.o); return new Set(l.map((m) => m.d + norm(m.n).replace(/ mfy$/, ''))).size === l.length; })());
{ // RASMIY CHEGARALAR
  const l = MAHALLAS.filter((m) => !m.o), ofi = Object.keys(chegara).map(Number), at = (n: string, d: number) => l.find((m) => m.d === d && norm(m.n) === norm(n + ' MFY'))!;
  const wrong = ofi.filter((id) => { const m = MAHALLAS.find((x) => x.id === id)!; return mahallaAt({ lat: m.lat!, lng: m.lng! })?.id !== id; }), far = ofi.filter((id) => { const m = MAHALLAS.find((x) => x.id === id)!; return !coordFits(id, { lat: m.lat!, lng: m.lng! }); });
  console.log({ rasmiy: ofi.length, korinadigan: l.length, joysiz: l.filter((m) => m.lat == null).length, ustma_ust: wrong.length, tuman_katagidan_tashqari: far.map((id) => MAHALLAS.find((x) => x.id === id)!.n) });
  check('Mahalla: ro‘yxatdagi hammasining joyi ma’lum, 530 tasi chegarasi bilan', ofi.length >= 525 && l.every((m) => m.lat != null));
  check('Mahalla: admin belgilasa, joyi qabul qilinadi', !far.length);
  check('Mahalla: markazi o‘z chegarasi ichida', wrong.length <= ofi.length * 0.04);
  check('Mahalla: joydan nomi topiladi', ofi.every((id) => { const m = MAHALLAS.find((x) => x.id === id)!, g = guessMahalla({ lat: m.lat!, lng: m.lng! }); return !!g.mahalla && (wrong.includes(id) || (g.mahalla.id === id && g.district.id === m.d)); }));
  check('Mahalla: nomidan joyi topiladi', meters(at('Madaniy yer', 194) as LatLng, { lat: 41.48, lng: 60.79 }) < 6000 && /Gulzor mahallasi, Urganch shahri/.test(describe(at('Gulzor', 191) as LatLng)));
  check('Eski nomlar ro‘yxatda ko‘rinmaydi, lekin raqami saqlangan', MAHALLAS.some((m) => m.o) && !mahallasOf(187).some((m) => m.o));
}
// BEKATLAR
const op = (key: string, m: number, road = false): Option => ({ key, road, at: { lat: 41.5, lng: 60.7, label: key }, w: { at: { lat: 41.5, lng: 60.7 }, m, sec: m / 1.25, points: [] } });
const none = () => undefined;
check('Eng yaqin bekat tanlanadi', pickOption([op('b', 520), op('a', 400), op('road', 300, true)], none)?.o.key === 'a');
check('Odatdagi bekat 20 % gacha uzoq bo‘lsa ham tanlanadi', pickOption([op('a', 400), op('b', 470)], (k) => (k === 'b' ? { n: 1, ts: 1 } : undefined))?.o.key === 'b');
check('Odatdagi bekat juda uzoq bo‘lsa — yaqini', pickOption([op('a', 400), op('b', 600)], (k) => (k === 'b' ? { n: 9, ts: 1 } : undefined))?.o.key === 'a');
check('Ko‘proq tanlangan bekat ustun', pickOption([op('a', 400), op('b', 450), op('c', 460)], (k) => ({ b: { n: 1, ts: 9 }, c: { n: 3, ts: 1 } } as Record<string, { n: number; ts: number }>)[k])?.o.key === 'c');
check('Odat bo‘lmasa, mahallaning asosiy bekati ustun', pickOption([op('a', 400), { ...op('m', 460), main: true }], none)?.o.key === 'm' && pickOption([op('a', 400), { ...op('m', 900), main: true }], none)?.o.key === 'a');
check('Yo‘lga 200 m, bekat 310 m: yo‘lga chiqqan joyida kutadi', pickOption([op('a', 310), op('road', 200, true)], none)?.o.key === 'road');
check('Bekat 300 m dan yaqin bo‘lsa, bekatga chiqadi', pickOption([op('a', 290), op('road', 190, true)], none)?.o.key === 'a');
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

check('Tez yursa xarita uzoqlashadi, to‘xtasa yaqinlashadi', zoomForSpeed(0) === 16.8 && zoomForSpeed(8) > zoomForSpeed(20) && zoomForSpeed(60) >= 15);
check('Bir yo‘ldagi yo‘nalishlar yonma-yon chiziladi', (() => { const a = Array.from({ length: 30 }, (_, i) => P(i * 100)), b = a.slice(5), c = Array.from({ length: 30 }, (_, i) => P(i * 100, 5000)); return lanes([a, b, c]).join() === '0,1,0'; })());
{
  const a = autoStops([P(0), P(10000)], [{ name: 'Yaqin MFY', ...P(3000, 200) }, { name: 'Zich', ...P(3300, 300) }, { name: 'Uzoq', ...P(5000, 3000) }, { name: 'Shaharda', ...P(9800) }], 'Bosh bekati');
  check('Bekatlar o‘zi qo‘yiladi: yaqin qishloqlar, orasi 800 m dan kam emas', a.map((x) => x.label).join() === 'Bosh bekati,Yaqin bekati');
  setFoot([{ pts: [P(0), P(52)] }]);
  check('Admin yo‘lagi har 5 metrda bo‘linadi', ownFoot()[0].length === 12);
  setFoot(undefined);
}
{
  const c = { ...DEFAULT_CONFIG, comePerKm: 1000, yengilPerKm: 2500, yengilMin: 10000, homeStep: 500, homeFee: 2000 };
  check('Butun mashina: kelishi + yo‘li, eng kamidan past emas', wholePrice(10_000, 3000, c) === 28000 && wholePrice(1000, 1000, c) === 10000);
  check('Uydan olib ketish: masofaga qarab', doorFee(40, c) === 0 && doorFee(400, c) === 2000 && doorFee(700, c) === 4000);
  check('Ovoz: 200 m da bir marta, yetganda bir marta', nearStage(500, 0) === 0 && nearStage(180, 0) === 1 && nearStage(150, 1) === 1 && nearStage(40, 1) === 2 && nearStage(100, 2) === 2);
  // Ikki admin: har biri alohida yozadi, eski yozuv yangisini bosib ketmaydi, o'chirilgani qaytmaydi
  const E = { lin: {}, fot: {}, cfg: DEFAULT_CONFIG } as unknown as Parameters<typeof applyMessage>[0], ln = (id: string, v: number, x = {}) => ({ ...SAMPLE_LINES[0], id, v, ...x });
  let r = applyMessage(E, ['lin', 'a'], ln('a', 5), false); r = applyMessage(r, ['lin', 'b'], ln('b', 6), false);
  r = applyMessage(r, ['cfg'], { ...DEFAULT_CONFIG, lines: [], v: 9 }, false);
  check('Ikkinchi admin sozlamani saqlasa, yo‘nalishlar yo‘qolmaydi', Object.keys(r.lin).length === 2);
  r = applyMessage(r, ['lin', 'a'], ln('a', 7, { del: true }), false); r = applyMessage(r, ['lin', 'a'], ln('a', 5), true);
  check('O‘chirilgan yo‘nalish eski nusxadan qaytmaydi', r.lin.a.del === true);
}
check('Uchta yonma-yon yo‘nalish rangi har xil', new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].map((no) => lineColor({ no }))).size === 9);
{
  const me = { lat: 41.47, lng: 60.79 }, y = (id: string, lat: number, x: Partial<DriverPresence>) => drv(id, lat, { lng: 60.79, vehicle: 'yengil', capacity: 4, free: 4, ...x });
  const l = [y('yol', 41.5, { lineId: 'l1', dir: 'toCity' }), y('teskari', 41.471, { lineId: 'l1', dir: 'toMahalla' }), y('erkin', 41.475, { lineId: undefined }), y('uzoq', 41.6, { lineId: undefined }), drv('d', 41.47, { lineId: 'l1', dir: 'toCity' })];
  check('Bron: yo‘nalishdagi va mahalladagi yo‘nalishsiz yengil avtolar', bookableCars('yengil', 'l1', 'toCity', me, l, now).map((d) => d.id).join() === 'erkin,yol');
  check('Bron: Damasda faqat shu yo‘nalishdagilar', bookableCars('damas', 'l1', 'toCity', me, l, now).map((d) => d.id).join() === 'd');
}

// YO'L TARMOG'I: rasmdagi xato qaytarilmasin (chorrahada burilmay, kvartalni aylanib o'tish)
{
  const f = gunzipSync(readFileSync('src/assets/map/roads.ugr')), g = readGraph(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer)!;
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const cut = (a: LatLng, b: LatLng, c: LatLng, d: LatLng) => { const x = (p: LatLng, q: LatLng, r: LatLng) => (q.lng - p.lng) * (r.lat - p.lat) - (q.lat - p.lat) * (r.lng - p.lng); return x(a, b, c) * x(a, b, d) < -1e-18 && x(c, d, a) * x(c, d, b) < -1e-18; };
  let n = 0, loops = 0, long = 0, ms = 0;
  for (let k = 0; k < 150; k++) {
    const i = Math.floor(rnd() * g.n), a = { lat: g.lat[i] + 0.0003, lng: g.lng[i] + 0.0003 }, b = { lat: a.lat + (rnd() - 0.5) * 0.05, lng: a.lng + (rnd() - 0.5) * 0.06 };
    const t = performance.now(), r = findRoute(g, a, b); ms = Math.max(ms, performance.now() - t);
    if (!r || r.points.length < 5) continue;
    n++;
    const p = r.points.slice(1, -1);
    if (p.some((_, x) => x > 1 && p.slice(0, x - 1).some((_, y) => y > 0 && cut(p[x - 1], p[x], p[y - 1], p[y]))) && !r.turns.some((q) => q.kind === 'back' || q.kind === 'ring')) loops++; // katta yo'lda qayrilib o'tish — qoidaga mos
    const s = findRoute(g, a, b, true)!; if (r.meters > s.meters * 1.35 + 50) long++;
  }
  // Admin yo'l tuzatishi
  const A1 = { lat: 41.4801, lng: 60.7898 }, B1 = { lat: 41.5506, lng: 60.6317 }, r0 = findRoute(g, A1, B1)!;
  const cut0 = r0.points.slice(Math.floor(r0.points.length * 0.4), Math.floor(r0.points.length * 0.6)), on = (r: typeof r0) => cut0.filter((p) => r.points.some((q) => Math.abs(q.lat - p.lat) < 2e-5 && Math.abs(q.lng - p.lng) < 2e-5)).length / cut0.length;
  const rb = findRoute(patchGraph(g, [{ id: 'b', kind: 'ban', pts: cut0 }]), A1, B1)!;
  check('«Bu yo‘ldan yurmasin»: marshrut boshqa yo‘ldan o‘tadi', on(r0) === 1 && on(rb) < 0.5 && rb.meters < r0.meters * 1.6);
  const back = findRoute(patchGraph(patchGraph(g, []), [{ id: 'u', kind: 'use', pts: rb.points.slice(1, -1) }]), A1, B1)!;
  check('«Shu yo‘ldan yursin»: marshrut ko‘rsatilgan yo‘lga o‘tadi', on(back) < 0.5);
  const P1 = { lat: 41.4801, lng: 60.7898 }, P2 = { lat: 41.4851, lng: 60.7958 }, w0 = findRoute(g, P1, P2)!, w1 = findRoute(patchGraph(g, [{ id: 'n', kind: 'add', pts: [w0.points[1], w0.points[w0.points.length - 2]] }]), P1, P2)!;
  check('Yangi yo‘l qo‘shilsa, marshrut qisqaradi', w1.meters < w0.meters - 20);
  console.log(`  ${n} ta yo'l: ${loops} tasi o'zini kesib o'tdi, ${long} tasi eng qisqasidan ancha uzun, eng sekini ${Math.round(ms)} ms`);
  check('Marshrut kvartalni aylanib, o‘zini kesib o‘tmaydi', n > 100 && loops === 0);
  check('Marshrut eng qisqa yo‘ldan 35 % dan uzun bo‘lishi juda kam (3 % gacha)', long <= n * 0.03);
  // Asosiy yo'l: shahar ichidagi safarlarda ikki asosiy yo'l orasida mahalla ichidan kesib o'tilmaydi
  const spd = new Map<string, number>(), nm = (a: LatLng, b: LatLng) => [a.lat, a.lng, b.lat, b.lng].map((x) => x.toFixed(6)).join(), D = (a: LatLng, b: LatLng) => Math.hypot((a.lat - b.lat) * 111320, (a.lng - b.lng) * 83300);
  for (let u = 0; u < g.n; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) { const x = { lat: g.lat[u], lng: g.lng[u] }, y = { lat: g.lat[g.tgt[e]], lng: g.lng[g.tgt[e]] }; spd.set(nm(x, y), (D(x, y) / (g.wt[e] || 1)) * 3.6); }
  let through = 0;
  for (let k = 0; k < 100; k++) {
    const q = () => ({ lat: 41.552 + (rnd() - 0.5) * 0.06, lng: 60.632 + (rnd() - 0.5) * 0.08 }), p = findRoute(g, q(), q())?.points ?? [];
    let seen = false, inner = 0;
    for (let i = 1; i < p.length; i++) { const v = spd.get(nm(p[i - 1], p[i])) ?? 20; if (v > 40) { if (seen && inner > 100) through++; seen = true; inner = 0; } else inner += D(p[i - 1], p[i]); }
  }
  console.log(`  ichkaridan kesib o'tish: ${through} ta (100 yo'lda)`);
  // «O'zim ko'rsatib boraman» va kutish haqi
  {
    const R = { km: 2500, min: 10000, come: 2000 }, o = { meter: R, state: 'riding' }, at = (n: number) => ({ lat: 41.55 + n / 111320, lng: 60.63 });
    check('Masofali narx: eng kamidan past emas, keyin km bo‘yicha', meterPrice(R, 0) === 10000 && meterPrice(R, 3000) === 10000 && meterPrice(R, 10_000) === 27000);
    let m = {}; for (let i = 0; i <= 40; i++) m = stepMeter(m, o, at(i * 50), i * 4000).m;
    check('Masofa: 2 km yurilsa 2 km', Math.abs((m as { run: number }).run - 2000) < 10);
    let q = stepMeter({}, o, at(0), 0).m; for (let i = 1; i < 60; i++) q = stepMeter(q, o, at(i % 2 ? 15 : -8), i * 1000).m;
    check('Masofa: turgan joyida GPS titrashi yozilmaydi', q.run === 0);
    check('Masofa: uzilish bo‘lsa yo‘l bo‘yicha hisoblanadi', !!stepMeter({ run: 5, at: at(0) }, o, at(900), 1).gap);
    let w = startWait({}, 'arrived', at(0), 0); for (let i = 1; i <= 185; i++) w = stepMeter(w, { state: 'arrived' }, at(3), i * 1000).m;
    check('Kutish: 3 daqiqa 5 soniya = 3 daqiqa puli', Math.round(w.w!.n) === 185 && waitFee(w.w!.n, 500) === 1500 && billOf({ price: 12000, wr: 500 }, w).price === 13500);
    const go = stepMeter(w, { state: 'riding' }, at(5), 186_000).m, far = stepMeter(w, { state: 'arrived' }, at(400), 186_000);
    check('Kutish: «Ketdik» yoki mashina yursa o‘zi to‘xtaydi', !go.w!.on && !far.m.w!.on && !!far.stopped && Math.round(stopWait(go, 500_000).w!.n) === 186);
    check('Kutish: yakuniy narx o‘zgarmaydi, narxi yo‘q bo‘lsa pul yozilmaydi', billOf({ price: 1, wr: 500 }, w, 9000).price === 9000 && billOf({ price: 12000 }, w).price === 12000);
  }
  // Kamera ogohlantirishi
  {
    const C = { lat: 41.55, lng: 60.63 }, at = (n: number, e = 0) => ({ lat: C.lat + n / 111320, lng: C.lng + e / 83300 }), cam = { id: 'c', k: 'light' as const, ...C, ts: 1 }, told = new Set<string>(), said: number[] = [];
    for (let m = -900; m <= 900; m += 15) { const r = camAhead([cam], at(m), 0, 12, told); if (r) said.push(m); }
    check('Kamera: yetmasdan bir marta aytiladi', said.length === 1 && said[0] < -100 && said[0] >= -170);
    for (let m = -900; m <= 900; m += 15) { const r = camAhead([cam], at(m), 0, 12, told); if (r) said.push(m); }
    check('Kamera: keyingi o‘tishda yana aytiladi', said.length === 2);
    check('Kamera: orqada, yon ko‘chada yoki kamerasiz svetoforda aytilmaydi', !camAhead([cam], at(100), 0, 12, new Set()) && !camAhead([cam], at(-50, 100), 0, 12, new Set()) && !camAhead([{ ...cam, k: 'lamp' }], at(-100), 0, 12, new Set()));
    check('Kamera: admin o‘chirgani chiqmaydi', allCams({ c: cam }).length === 1 && allCams({ c: { ...cam, del: true } }).length === 0);
  }
  // Shahardan tashqari baravar va shu tomonlik haydovchi
  {
    const C = { lat: 41.5506, lng: 60.6317 }, X = { lat: 41.4746, lng: 60.7768 }, all = Math.hypot((C.lat - X.lat) * 111320, (C.lng - X.lng) * 83300), out = outMeters([C, X]);
    check('Shahardan tashqari: yo‘lning shahar ichidagi qismi oddiy narxda', out > all * 0.4 && out < all * 0.95 && outMeters([C, { lat: 41.552, lng: 60.633 }]) === 0);
    check('Shahardan tashqari: 10 km dan 5 km tashqarida, 1,2 baravar = 11 km', billed(10_000, 5000, 1.2) === 11_000 && billed(10_000, 5000, 1) === 10_000 && meterPrice({ km: 2500, min: 5000, come: 0, mul: 1.2 }, 10_000, 5000) === 27_500);
    const car = (id: string, m: number, x = {}) => ({ id, name: id, vehicle: 'yengil' as const, plate: '', capacity: 4, free: 4, online: true, lat: C.lat + m / 111320, lng: C.lng, ts: 1000, seen: 1000, ...x });
    const o = { id: 'o', pid: 'p', pname: '', vehicle: 'yengil' as const, seats: 4, pickup: { ...C, label: '' }, drop: { ...X, label: '' }, km: 16, price: 40000, status: 'open' as const, ts: 1 }, local = { is: (d: { id: string }) => d.id === 'xonqa', sec: 300 };
    const go = (l: ReturnType<typeof car>[], no: string[] = []) => nextOfferTarget(o, l, no, 1000, [], 20, () => 100, local)?.id;
    check('Shu tomonlik haydovchi: 5 daqiqagacha kech yetsa ham birinchi', go([car('yaqin', 300), car('xonqa', 1800)]) === 'xonqa');
    check('Shu tomonlik haydovchi: juda uzoq bo‘lsa avval yaqiniga, u olmasa unga', go([car('yaqin', 300), car('xonqa', 6000)]) === 'yaqin' && go([car('yaqin', 300), car('xonqa', 6000)], ['yaqin']) === 'xonqa');
    check('Shu tomonlik haydovchi: 2 daqiqada bo‘shaydigani ham hisobga olinadi', go([car('yaqin', 300), car('xonqa', 9000, { lead: 120, end: { lat: C.lat + 0.004, lng: C.lng } })]) === 'xonqa' && go([car('yaqin', 300), car('xonqa', 1800)], ['xonqa']) === 'yaqin');
  }
  // Manzil qidiruvi
  {
    const P1 = [4155550, 6062841] as const, bk = readBook({ s: [['Pahlavon Maxmud ko‘chasi', ...P1, ['2', 0, 100, '3Г', 10, 200, '10', 0, 0, '48/1', 50, 50]], ['Pahlavon Maxmud ko‘chasi 2 yulak', ...P1, ['5', 5, 5]], ['P.Mahmud ko‘chasi', ...P1, []], ['Al-Xorazmiy ko‘chasi', ...P1, ['67', 1, 1]]], p: [['Xalq banki', 'Халк банк', 'bank', ...P1, '']] });
    const top = (q: string) => findAddress(bk, q, null, () => 'Urganch shahri')[0]?.name;
    check('Manzil: «paxlavon maxmud ko’chasi 10-uy» topiladi', top('paxlavon maxmud ko’chasi 10-uy') === 'Pahlavon Maxmud ko‘chasi, 10-uy');
    check('Manzil: kirillcha, qisqartma, harfli va kasrli uy', top('п махмуд 10') === 'Pahlavon Maxmud ko‘chasi, 10-uy' && top('pahlavon mahmud 3-g') === 'Pahlavon Maxmud ko‘chasi, 3Г-uy' && top('Pahlavon Mahmud 48/1') === 'Pahlavon Maxmud ko‘chasi, 48/1-uy');
    check('Manzil: ko‘cha nomidagi son uy raqami emas', top('pahlavon mahmud 2 yulak 5') === 'Pahlavon Maxmud ko‘chasi 2 yulak, 5-uy' && top('al xorazmiy 67') === 'Al-Xorazmiy ko‘chasi, 67-uy' && top('alxorazmiy 67') === 'Al-Xorazmiy ko‘chasi, 67-uy');
    const nb = withSpots(bk, [{ id: 'j1', n: 'Leobar', a: 'kafe', lat: 41.55, lng: 60.63, ok: true, ts: 1 }, { id: 'j2', n: 'Диагностический центр Ал-Хоразмий', lat: 41.55, lng: 60.63, ok: true, ts: 1 }]), one = (q: string) => findAddress(nb, q, null, () => '')[0]?.name;
    check('Joylar: qo‘shilgan joy lotin, kirill va ajratib yozilsa ham topiladi', one('leobar') === 'Leobar' && one('Леобар') === 'Leobar' && one('leo bar') === 'Leobar' && one('Al-Xorazmiy diagnostika') === 'Диагностический центр Ал-Хоразмий');
    check('Manzil: uy yo‘q bo‘lsa eng yaqini, tashkilot ham topiladi', /eng yaqini/.test(findAddress(bk, 'pahlavon mahmud 11', null, () => '')[0].sub) && top('халк банк') === 'Xalq banki' && splitHouse('10') === null);
  }
  // Mashina hovli va darvoza ortidagi yo'lga kirmaydi: chiziq faqat ochiq ko'chada
  const shutAt = new Set<string>(), shutPts: LatLng[] = [];
  for (let u = 0; u < g.n; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.flag[e] & 4) { shutAt.add(nm({ lat: g.lat[u], lng: g.lng[u] }, { lat: g.lat[g.tgt[e]], lng: g.lng[g.tgt[e]] })); if (Math.abs(g.lat[u] - 41.552) < 0.05 && Math.abs(g.lng[u] - 60.632) < 0.06) shutPts.push({ lat: g.lat[u], lng: g.lng[u] }); }
  let into = 0, tried = 0;
  for (let k = 0; k < 40; k++) { const r = findRoute(g, shutPts[Math.floor(rnd() * shutPts.length)], { lat: 41.552, lng: 60.632 }); if (!r) continue; tried++; for (let i = 1; i < r.road.length; i++) if (shutAt.has(nm(r.road[i - 1], r.road[i]))) into++; }
  check('Mashina shaxsiy va darvozali yo‘lga kirmaydi', shutPts.length > 100 && tried > 25 && into === 0);
  check('Mashina asosiy yo‘ldan yuradi, mahalla ichidan kesib o‘tmaydi', through <= 4); // eski hisobda shu yo'llarda 19 ta edi
}

// YO'L HARAKATI QOIDASI: qarama-qarshi tomondan yurilmaydi, taqiqlangan joyda burilmaydi
{
  const f = gunzipSync(readFileSync('src/assets/map/roads.ugr')), g = readGraph(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer)!;
  const at = new Map<string, number>(), kk = (p: LatLng) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;
  for (let i = 0; i < g.n; i++) at.set(kk({ lat: g.lat[i], lng: g.lng[i] }), i);
  const edge = (u: number, v: number) => { for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.tgt[e] === v) return e; return -1; };
  const one: number[] = []; let km = 0;
  for (let u = 0; u < g.n; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.flag[e] & 1) { one.push(u); km += Math.hypot((g.lat[u] - g.lat[g.tgt[e]]) * 111, (g.lng[u] - g.lng[g.tgt[e]]) * 83); }
  check('Bir tomonlama yo‘llar xaritada bor', km > 300);
  let seed = 11, bad = 0, u180 = 0, n = 0; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let k = 0; k < 300; k++) {
    const i = one[Math.floor(rnd() * one.length)], j = one[Math.floor(rnd() * one.length)], r = findRoute(g, { lat: g.lat[i], lng: g.lng[i] }, { lat: g.lat[j], lng: g.lng[j] });
    if (!r) continue;
    n++;
    const ids = r.points.map((p) => at.get(kk(p)) ?? -1);
    for (let q = 2; q < ids.length - 1; q++) if (ids[q] >= 0 && ids[q - 1] >= 0) { const e = edge(ids[q - 1], ids[q]); if (e >= 0 && g.flag[e] & 1) bad++; if (q > 1 && ids[q] === ids[q - 2] && g.off[ids[q - 1] + 1] - g.off[ids[q - 1]] > 1) u180++; }
  }
  check(`Qarama-qarshi tomondan yurilmaydi (${n} ta yo‘l, katta yo‘llarda)`, n > 250 && bad === 0);
  check('Yo‘l o‘rtasida orqaga qaytilmaydi', u180 === 0);
  // Shaharda: ajratgich uchida keskin qayrilmaydi, tez yo'lga ko'prik ustidan tushib bo'lmaydi, admin taqiqlagan joyda qayrilmaydi
  let hair = 0, backs = 0, city = 0, at0: LatLng | null = null, pair: [LatLng, LatLng] | null = null;
  for (let k = 0; k < 400; k++) {
    const q = () => ({ lat: 41.552 + (rnd() - 0.5) * 0.06, lng: 60.632 + (rnd() - 0.5) * 0.08 }), a = q(), b = q(), r = findRoute(g, a, b);
    if (!r) continue;
    city++;
    const w = r.turns.find((t) => t.kind === 'back'); if (w) { backs++; at0 ??= w; pair ??= [a, b]; }
    for (let i = 2; i < r.points.length - 2; i++) {
      const u = r.points[i - 1], v = r.points[i], z = r.points[i + 1], x1 = (v.lng - u.lng) * 0.75, y1 = v.lat - u.lat, x2 = (z.lng - v.lng) * 0.75, y2 = z.lat - v.lat, i1 = at.get(kk(u)), i2 = at.get(kk(v)), i3 = at.get(kk(z));
      if (i1 == null || i2 == null || i3 == null || (x1 * x2 + y1 * y2) / (Math.hypot(x1, y1) * Math.hypot(x2, y2) || 1) > -0.9) continue;
      const rv = edge(i2, i1); if (rv >= 0 && g.flag[rv] & 1) hair++;
    }
  }
  console.log(`  Shaharda ${city} ta yo'ldan ${backs} tasida ortga qayrilish bor, keskin burchak ${hair} ta`);
  check('Ajratgich uchida keskin qayrilmaydi, ortga qayrilish kam', city > 300 && hair <= 1 && backs / city < 0.08);
  if (at0 && pair) { const r = findRoute(patchGraph(g, [{ id: 'q', kind: 'noback', pts: [{ lat: at0.lat, lng: at0.lng }] }]), pair[0], pair[1]); check('Admin «qayrilmasin» degan joyda qayrilmaydi', !!r && !r.turns.some((t) => t.kind === 'back' && Math.hypot((t.lat - at0!.lat) * 111320, (t.lng - at0!.lng) * 83300) < 30)); }
  // Admin «bu tomonga burilmasin» degan burilish marshrutda ishlatilmaydi, boshqa yo'l topiladi
  {
    let seed = 7, tried = 0, again = 0, lost = 0, same = 0, far = 0;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let k = 0; k < 300 && tried < 60; k++) {
      const q = () => ({ lat: 41.552 + (rnd() - 0.5) * 0.05, lng: 60.632 + (rnd() - 0.5) * 0.07 }), a = q(), b = q(), r = findRoute(g, a, b), t = r?.turns.find((x) => x.kind === 'left');
      if (!r || !t) continue;
      const i = r.road.findIndex((p) => p.lat === t.lat && p.lng === t.lng); if (i < 1) continue;
      const cutTo = (s: 1 | -1) => { const l = []; let d = 0; for (let j = i; r.road[j + s] && d < 40; j += s) { d += Math.hypot((r.road[j].lat - r.road[j + s].lat) * 111320, (r.road[j].lng - r.road[j + s].lng) * 83300); l.push(r.road[j + s]); } return l; };
      const pts = [...cutTo(-1).reverse(), r.road[i], ...cutTo(1)]; if (pts.length < 3) continue;
      tried++;
      const n = findRoute(patchGraph(g, [{ id: 'z', kind: 'noturn', pts }]), a, b);
      if (!n) { lost++; continue; }
      const j = n.road.findIndex((p) => p.lat === t.lat && p.lng === t.lng), eq = (p?: LatLng, q?: LatLng) => !!p && !!q && Math.hypot((p.lat - q.lat) * 111320, (p.lng - q.lng) * 83300) < 1;
      if (j > 0 && eq(n.road[j - 1], r.road[i - 1]) && eq(n.road[j + 1], r.road[i + 1])) again++;
      if (n.meters > r.meters + 3000) far++;
      const back = findRoute(patchGraph(g, [{ id: 'z', kind: 'noturn', pts }]), b, a), was = findRoute(g, b, a); if (back && was && Math.abs(back.meters - was.meters) < 1) same++;
    }
    console.log(`  Chapga burilish taqiqi: ${tried} ta sinov, ${again} tasida baribir burildi, ${lost} tasida yo'l topilmadi, ${far} tasida 3 km dan ortiq uzaydi, teskari yo'l ${same} tasida o'zgarmadi`);
    check('Admin «bu tomonga burilmasin» degan joyda burilmaydi', tried > 40 && again === 0 && lost === 0 && same >= tried * 0.9);
  }
  // Mashina yurayotgan tomoniga qarab boshlaydi
  let turned = 0, tried = 0;
  for (let k = 0; k < 40; k++) {
    const u = one[Math.floor(rnd() * one.length)], e = Array.from({ length: g.off[u + 1] - g.off[u] }, (_, x) => g.off[u] + x).find((x) => !(g.flag[x] & 1));
    if (e == null) continue;
    const v = g.tgt[e], h = (Math.atan2((g.lng[v] - g.lng[u]) * 0.75, g.lat[v] - g.lat[u]) * 180) / Math.PI, r = findRoute(g, { lat: (g.lat[u] + g.lat[v]) / 2, lng: (g.lng[u] + g.lng[v]) / 2 }, { lat: g.lat[u] - (g.lat[v] - g.lat[u]) * 20, lng: g.lng[u] - (g.lng[v] - g.lng[u]) * 20 }, false, h);
    if (!r) continue;
    tried++; if (r.turns[0]?.kind === 'back' && r.turns[0].lat === r.points[0].lat) turned++;
  }
  check('Bir tomonlama yo‘lda ketayotgan mashina joyida ortga qaytarilmaydi', tried > 20 && turned / tried < 0.1); // oldinda chiqish yo‘q (berk) joylar bundan mustasno
  // Yangi yo'l bir tomonlama yo'lga ulansa ham, u bir tomonlamaligicha qoladi
  const gp = patchGraph(g, []); check('Admin tuzatishi bir tomonlama yo‘lni o‘zgartirmaydi', gp.flag.reduce((a, x) => a + (x & 1), 0) === g.flag.reduce((a, x) => a + (x & 1), 0));
}
// OVOZLI YO'L KO'RSATISH: 300 m qolganda, keyin joyida, har biri bir marta
{
  const P = (x: number, y: number) => ({ lat: 41.5 + y / 111320, lng: 60.6 + x / (111320 * Math.cos((41.5 * Math.PI) / 180)) });
  const pts = [P(0, 0), P(0, 1800), P(700, 1800), P(700, 900)], g = makeGuide(pts, [{ ...P(0, 1800), kind: 'right' }, { ...P(700, 1800), kind: 'back' }]);
  const said: string[] = [];
  for (let d = 0; d <= 3400; d += 12) {
    const p = d < 1800 ? P(0, d) : d < 2500 ? P(d - 1800, 1800) : P(700, 1800 - (d - 2500)), s = guideStep(g, p, 12).say;
    if (s) said.push(`${s}@${d}`);
  }
  check('Ovoz tartibi: ' + said.join(' '), said.map((x) => x.split('@')[0]).join() === 'n_line,n300_r,n_r,n300_b,n_b' && Math.abs(+said[1].split('@')[1] - 1490) < 40);
}

// Reyting, komfort va jonlilik
{
  const at = (id: string, lat: number, x: Partial<DriverPresence>) => drv(id, lat, { vehicle: 'yengil', free: 4, lineId: undefined, dir: undefined, ...x });
  const o2: Order = { ...order, vehicle: 'yengil', seats: 4, lineId: undefined, dir: undefined, price: 50_000, prate: 4.9 };
  const low = at('L', 41.503, { rating: 4.3 }), top = at('T', 41.507, { rating: 5 }), far = at('F', 41.53, { rating: 5 });
  check('Reytingi baland haydovchi 450 m uzoqroq bo‘lsa ham birinchi', nextOfferTarget(o2, [low, top], [], now)?.id === 'T');
  check('Juda uzoq bo‘lsa, yaqindagisi oladi', nextOfferTarget(o2, [low, far], [], now)?.id === 'L');
  check('Reytingi past yo‘lovchiga o‘ziga yaqin reytingli haydovchi', nextOfferTarget({ ...o2, prate: 3.5 }, [at('L', 41.503, { rating: 3.8 }), at('T', 41.5025, { rating: 5 })], [], now)?.id === 'L');
  check('Komfortga faqat komfort mashina', nextOfferTarget({ ...o2, comfort: true }, [low, { ...far, comfort: true }], [], now)?.id === 'F' && !canServe(low, { ...o2, comfort: true }));
  check('Komfort narxi alohida', wholePrice(10_000, 0, tierCfg(DEFAULT_CONFIG, true)) === 35_000);
  check('Baholar o‘rtachasi, bitta yomon baho yiqitmaydi', avgStars([1])!.avg === 1 && avgStars([1])!.weight > 3.8 && avgStars([]) === null);
  check('Qisqa uzilishda mashina xaritadan yo‘qolmaydi, lekin taklif bormaydi', isLive({ ...low, ts: now - 100_000 }, now) && !isFresh({ ...low, ts: now - 100_000 }, now));
  const T0 = Date.now(), slow = { ...low, ts: T0 - 300_000 }; // telefon soati 5 daqiqa orqada
  let r1 = applyMessage({ drivers: {} } as never, ['drv', 'L'], slow, false);
  r1 = applyMessage(r1, ['drv', 'L'], { ...slow, ts: slow.ts + 10_000 }, true);
  check('Telefon soati orqada bo‘lsa ham mashina o‘chib-yonmaydi', isLive(r1.drivers.L, Date.now()));
}

{ // Bitta haydovchi ikki oynada: eski oynaning joyi mashinani orqaga sakratmaydi
  const T0 = Date.now(), mk = (boot: number, ts: number, lat: number) => ({ ...drv('Z', lat), boot, ts });
  let q = applyMessage({ drivers: {} } as never, ['drv', 'Z'], mk(100, T0, 41.5), false);
  q = applyMessage(q, ['drv', 'Z'], mk(200, T0 + 1000, 41.6), false);
  q = applyMessage(q, ['drv', 'Z'], mk(100, T0 + 2000, 41.5), false);
  check('Eski oynadan kelgan joy hisobga olinmaydi', q.drivers.Z.lat === 41.6);
  q = applyMessage(q, ['drv', 'Z'], mk(200, T0 + 500, 41.55), false);
  check('Kechikkan eski xabar mashinani orqaga qaytarmaydi', q.drivers.Z.lat === 41.6);
  const loop = [{ lat: 41.5, lng: 60.7 }, { lat: 41.51, lng: 60.7 }, { lat: 41.5, lng: 60.7 }, { lat: 41.5, lng: 60.71 }];
  check('Yo‘l o‘z ustidan qaytsa ham oldinga yuriladi', Math.abs(pointAt(loop, 1500).lat - 41.5065) < 0.001 && pointAt(loop, 9e9).lng === 60.71);
}

{ // Mashina xaritada to'xtamay, orqaga qaytmay yuradi: xabarlar 1-3,5 soniyada, notekis keladi
  const way = [{ lat: 41.5, lng: 60.7 }, { lat: 41.51, lng: 60.7 }, { lat: 41.51, lng: 60.72 }], L = pathLength(way), V = 12;
  const k = track(way[0], 0), gaps = [1000, 3100, 900, 2600, 3400, 1200, 2900, 3000, 1100, 3300];
  let next = 1000, g = 0, prev = 0, stops = 0, back = 0, lead = 0, off = 0, lagMax = 0;
  for (let t = 16; t < 100_000; t += 16) {
    if (t >= next) { push(k, pointAt(way, (V * t) / 1000), t, [way]); next = t + gaps[g++ % gaps.length]; }
    advance(k, t, 0.016);
    const p = shownAt(k), on = onPath(way, p);
    if (t > 12_000) { const v = (on.done - prev) / 0.016; if (v < 3) stops++; if (v < -0.5) back++; lead = Math.max(lead, on.done - (V * t) / 1000); lagMax = Math.max(lagMax, (V * t) / 1000 - on.done); off = Math.max(off, on.m); }
    prev = on.done;
  }
  check('Mashina to‘xtab-to‘xtab yurmaydi', stops === 0 && back === 0 && L > 1500);
  check('Mashina yo‘l ustida yuradi, haqiqiy joyidan oldinga o‘tib ketmaydi', off < 1 && lead < 12 && lagMax < 70);
  for (let t = 100_016; t < 115_000; t += 16) { if (t % 3000 < 16) push(k, pointAt(way, V * 100), t, [way]); advance(k, t, 0.016); }
  check('To‘xtagan mashina o‘z joyida turadi', meters(shownAt(k), pointAt(way, V * 100)) < 15 && k.vs < 0.5);
}
{ // Bekatda turgan mashinaga buyurtma va yengil avto qo'shilmagan yo'nalish
  check('Buyurtma avval tanlangan mashinaga boradi', nextOfferTarget({ ...order, want: 'uzoq' }, [drv('yaqin', 41.501), drv('uzoq', 41.52)], [], now)?.id === 'uzoq');
  check('U rad etsa, boshqasiga o‘tadi', nextOfferTarget({ ...order, want: 'uzoq' }, [drv('yaqin', 41.501), drv('uzoq', 41.52)], ['uzoq'], now)?.id === 'yaqin');
  check('Yengil avto yo‘nalishga qo‘shilgan yoki olingan', carsOn({}) && carsOn({ car: true }) && !carsOn({ car: false }));
}

{ // Damas ustunligi va qo'shimcha haq
  const y = (id: string, lat: number, x: Partial<DriverPresence> = {}) => drv(id, lat, { vehicle: 'yengil', free: 3, ...x }), who = (adv: number, l: DriverPresence[], o: Partial<Order> = {}) => nextOfferTarget({ ...order, seats: 1, prate: undefined, ...o }, l, [], now, [], adv)?.id;
  check('20%: Damas 1 km uzoqroqda bo‘lsa ham oladi', who(20, [drv('D', 41.51), y('Y', 41.501)]) === 'D');
  check('20%: 2 km dan ko‘p farqda yengil avto oladi', who(20, [drv('D', 41.53), y('Y', 41.501)]) === 'Y');
  check('Yo‘nalishda yulduz ta’sir qilmaydi: yaqini oladi, yulduzi 3 bo‘lsa ham', who(20, [drv('past', 41.503, { rating: 3 }), drv('baland', 41.504, { rating: 5 })]) === 'past' && who(20, [drv('past', 41.503, { rating: 3 }), drv('baland', 41.504, { rating: 5 })], { price: 60_000, prate: 5 }) === 'past' && who(20, [drv('past', 41.503, { rating: 5 }), drv('uxshash', 41.504, { rating: 3.5 })], { prate: 3.5 }) === 'past');
  check('Butun mashinada esa yulduz avvalgidek ta’sir qiladi', nextOfferTarget({ ...order, vehicle: 'yengil', seats: 4, lineId: undefined, dir: undefined }, [y('past', 41.503, { rating: 3, free: 4, lineId: undefined }), y('baland', 41.504, { rating: 5, free: 4, lineId: undefined })], [], now)?.id === 'baland');
  check('Yengil avtoning reytingi 5 bo‘lsa ham 20% ustunlik kuchli', who(20, [drv('D', 41.505, { rating: 4.5 }), y('Y', 41.503, { rating: 5 })]) === 'D');
  check('0%: yaqini oladi; 100%: Damas bo‘lsa doim Damas', who(0, [drv('D', 41.51), y('Y', 41.501)]) === 'Y' && who(100, [drv('D', 41.6), y('Y', 41.501)]) === 'D');
  check('Birga buyurtmasi Damasga bormaydi', who(20, [drv('D', 41.501), y('Y', 41.51)], { vehicle: 'yengil' }) === 'Y');
  const T = Date.now(), H = 3600_000, D = 24 * H, sky = (x: Partial<Weather>): Weather => ({ ts: T, temp: 5, code: 2, mm: 0, ...x }), R = (n: number, since = 0, days?: number) => ({ on: true, kind: 'som' as const, n, since, days });
  const auto = { rain: R(1000), snow: R(2000, 0, 2), cold: R(1000) }, n = (w: Weather, a: Config['auto'] = auto, t = T) => autoSur(w, a, t)[0]?.n ?? 0;
  check('Yomg‘ir yog‘sa narx o‘zi ko‘tariladi, tinsa o‘zi tushadi', n(sky({ code: 61 })) === 1000 && n(sky({ code: 1 })) === 0);
  check('Qor tingach ham aytilgan kuncha turadi, keyin tushadi', n(sky({ snow: T - D })) === 2000 && n(sky({ snow: T - 2 * D - H })) === 0 && n(sky({ snow: T - 2.5 * D }), { snow: R(2000, 0, 3) }) === 2000);
  check('O‘chirib qayta yoqilsa, oldingi qor hisobga olinmaydi, keyingisi olinadi', n(sky({ snow: T - H }), { snow: R(2000, T - 60_000, 2) }) === 0 && n(sky({ ts: T + D, snow: T + D }), { snow: R(2000, T - 60_000, 2) }, T + D) === 2000);
  check('O‘chirilgan qoida ishlamaydi, qor bilan sovuq qo‘shilib ketmaydi', n(sky({ code: 61 }), { rain: { ...R(1000), on: false } }) === 0 && n(sky({ code: 73, temp: -15 })) === 2000 && n(sky({ temp: -15 })) === 1000);
  check('Eski ob-havo ma’lumotiga ishonilmaydi', n(sky({ code: 61 }), auto, T + 3 * H) === 0);
  check('Ustama narxga qo‘shiladi', withSur(8000, { sur: [{ k: 'rain', kind: 'som', n: 1000 }] }) === 9000 && withSur(8000, { sur: [{ k: 'fuel', kind: 'pct', n: 10 }] }) === 9000 && withSur(8000, {}) === 8000);
  check('Ertangi reysga bugungi ob-havo haqi qo‘shilmaydi', noWeather({ sur: [{ k: 'rain', kind: 'som', n: 1000 }] }).sur!.length === 0 && fuelPct(13000, 14300) === 4 && fuelPct(13000, 12000) === 0);
}

{ // Haydovchi yulduzi
  let a: Act | undefined; const v = (l: number[] = []) => +driverStars(l, a)!.avg.toFixed(2);
  a = missed(a, 1); check('Olib, voz kechsa 0,2 kamayadi', v() === 4.8);
  a = missed(a, 1); a = missed(a, 1); a = missed(a, 1); a = missed(a, 1); check('Beshinchi voz kechishda 0,3 kamayadi', v() === 3.9);
  for (let k = 0; k < 5; k++) a = served(a, [], 1); check('Ketma-ket 5 safar 0,1 qaytaradi', v() === 4);
  for (let k = 0; k < 5; k++) a = served(a, [], 1); check('Yana 5 safar 0,5 qo‘shadi', v() === 4.5);
  for (let k = 0; k < 20; k++) a = served(a, [], 1); check('5 yulduzdan oshmaydi', v() === 5 && a!.adj === 0);
  a = missed(a, 1); check('Voz kechsa ketma-ketlik noldan boshlanadi', a.run === 0);
  a = undefined; check('Yo‘lovchi bahosi yulduzga ta’sir qiladi', v([1]) === 4 && v([5, 5]) === 5 && driverStars([], undefined) === null);
  const S = (x: number, l?: string) => { const k = seeOf({ lineId: l }, x); return `${+k.from}${+k.dist}${+k.to}${+k.sum}`; };
  check('Yulduziga qarab ko‘radi: 5, 4,6, 3,9, 1,9', S(5) === '1111' && S(4.7) === '1111' && S(4.6) === '1101' && S(3.9) === '1100' && S(1.9) === '0001');
  check('Yo‘nalishli buyurtmada hammasi ko‘rinadi', S(1.5, 'l1') === '1111');
}
{ // Shahar bekati va odatiy vaqt
  const L = { ...cfgLine, city: { lat: 41.55, lng: 60.63, label: 'Shahar' } } as Line, c = { ...op(stopKey(L.city), 700) }, r = op('road', 40, true);
  check('Shaharda bekatdan 1 km gacha bo‘lsa, bekatda minadi', autoPick(L, 'toMahalla', [r, c], none)?.o.key === c.key && autoPick(L, 'toMahalla', [r, { ...c, w: { ...c.w, m: 1200 } }], none)?.o.key === 'road' && autoPick(L, 'toCity', [r, c], none)?.o.key === 'road');
  const D = (d: number, h: number, m = 0) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, m, 0, 0); return x.getTime(); }, ride = (d: number, h: number, m = 0) => ({ lineId: 'a', dir: 'toCity', ts: 0, on: D(d, h, m) }), p = { lineId: 'a', dir: 'toCity' as const, at: D(-1, 6) };
  check('6 da ikki marta ketganga eslatma boradi', usual([ride(2, 6, 10), ride(3, 5, 50)], p) && !usual([ride(2, 6)], p) && !usual([ride(2, 9), ride(3, 9)], p) && !usual([ride(2, 6), ride(3, 6)], { ...p, dir: 'toMahalla' }));
}

{ // NAVBAT, CHORNIY va AYLANMA YO'L
  const t = 1_800_000_000_000, D = 86400_000, share = (m: Record<string, number>) => (id: string) => m[id] ?? 100;
  const car = (id: string, at: number, x: Partial<DriverPresence> = {}) => ({ ...drv(id, 41.5), lineId: 'l1', dir: 'toCity' as const, q: { e: 'a' as const, t: at }, ...x });
  const l = [car('uch', 3), car('bir', 1), car('ikki', 2)], ids = (x: { id: string }[]) => x.map((d) => d.id).join();
  check('Navbat: oldin kelgani oldin', ids(queueOf(l[0], l, share({}))) === 'bir,ikki,uch');
  check('Chorniysi bor doim oxirida, foizi pastroq undan ham keyin', ids(queueOf(l[0], [...l, car('tort', 4)], share({ bir: 80, ikki: 90 }))) === 'uch,tort,ikki,bir');
  check('To‘lgan mashina va foizi 0 navbatda yo‘q, boshqa bekat va yo‘nalish aralashmaydi', ids(queueOf(l[0], [car('a', 1, { free: 0 }), car('b', 2), car('c', 1, { q: { e: 'c', t: 1 } }), car('d', 1, { lineId: 'l2' }), car('e', 0, { vehicle: 'yengil' })], share({ b: 0 }))) === '');
  const o: Order = { ...order, lineId: 'l1', dir: 'toCity', seats: 1, seatIds: undefined, want: undefined, pickup: { ...order.pickup, lat: 41.5, lng: drv('z', 41.5).lng } };
  const near = [car('yaqin', 5, { ts: now, lat: 41.5001 }), car('birinchi', 1, { ts: now, lat: 41.501 })];
  check('Taklif bekatda yaqiniga emas, birinchi kelganiga boradi', nextOfferTarget(o, near, [], now)?.id === 'birinchi' && nextOfferTarget(o, near, ['birinchi'], now)?.id === 'yaqin');
  check('Birinchi turgan chorniy bo‘lsa, orqasidagiga; boshqa mashina bo‘lmasa, o‘ziga; 0% ga hech qachon', nextOfferTarget(o, near, [], now, [], 100, share({ birinchi: 50 }))?.id === 'yaqin' && nextOfferTarget(o, [near[1]], [], now, [], 100, share({ birinchi: 10 }))?.id === 'birinchi' && nextOfferTarget(o, [near[1]], [], now, [], 100, share({ birinchi: 0 })) === null);
  check('Yo‘lovchi tanlagan mashina navbatdan ustun', nextOfferTarget({ ...o, want: 'yaqin' }, near, [], now)?.id === 'yaqin' && byQueue(undefined, [], share({})) === undefined);
  const c = blackCfg();
  check('Foiz: 5 tagacha 100, 6 ta 90, 10 ta 50, 15 ta 0', [5, 6, 10, 15, 40].map((n) => shareBy(c, n)).join() === '100,90,50,0,0' && shareBy({ ...c, on: false }, 40) === 100);
  const b = (by: string, ago: number, off?: boolean): Black => ({ by, n: by, ts: t - ago * D, off }), v = (by: string, ago: number): BlackVote => ({ by, n: by, ts: t - ago * D });
  const bs = { a: b('a', 1), b: b('b', 3), c: b('c', 8), d: b('d', 2, true) };
  check('Chorniy 7 kundan keyin o‘chadi, admin bekor qilgani hisoblanmaydi', activeBlacks(c, bs, undefined, t).length === 2);
  const vs = { p: v('p', 2.5), q: v('q', 2), q2: v('q', 1.9), r: v('r', 0.5), z: v('z', 5) };
  check('Ovoz: chorniydan keyin berilgani, har kim bir marta', votersOf(bs, vs, t).map((x) => x.by).join() === 'p,q,r');
  check('O‘zi chiqish: yetsa oldingilari kechiriladi, keyingi chorniy qoladi', activeBlacks({ ...c, auto: true, votes: 2 }, bs, vs, t).map(([k]) => k).join() === 'a' && activeBlacks({ ...c, auto: true, votes: 5 }, bs, vs, t).length === 2);
  check('Kim bosa oladi: chorniysi bor — yo‘q, 30 kun to‘lmagan — qolgan kun, ishonchli — ha', whyNot(c, 'x', 1, { since: 1 }, t) === 'own' && whyNot(c, 'x', 0, { since: t - 10 * D }, t) === 20 && whyNot(c, 'x', 0, undefined, t) === 30 && whyNot(c, 'x', 0, { since: t - 31 * D }, t) === null && whyNot({ ...BLACK0, trust: ['x'] }, 'x', 0, undefined, t) === null);
  check('Avto raqamining o‘rtasi', ['90 A 633 GB', '90 633 ABC', '90a633gb', '01 777 AAA'].map(plateMid).join() === '633,633,633,777');
  const dk = (n: number) => { const x = new Date(t - n * D); return `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`; };
  check('Bir kunlik va 30 kunlik odam', (() => { const x = { [dk(0)]: [2, 5], [dk(29)]: [1, 3], [dk(30)]: [9, 9] } as Record<string, [number, number]>; return carried(x, 1, t).p === 5 && carried(x, 30, t).p === 8 && carried(undefined, 1, t).p === 0; })());
  // Aylanma: asosiy yo'l gorizontal, 2 km va 3 km orasida 300 m shimolda ikkinchi ko'cha
  const P = (x: number, y: number): LatLng => ({ lat: 41.5 + y / 111.2, lng: 60.6 + x / (111.2 * Math.cos((41.5 * Math.PI) / 180)) });
  const main = Array.from({ length: 11 }, (_, i) => P(i / 2, 0)), V = P(2.5, 0.3), top = (p: LatLng) => p.lat > 41.501;
  const go = async (a: LatLng, z: LatLng) => { const pts = top(a) === top(z) ? [a, z] : top(z) ? (a.lng < z.lng ? [a, P(2, 0), P(2, 0.3), z] : [a, P(3, 0), P(3, 0.3), z]) : z.lng > a.lng ? [a, P(3, 0.3), P(3, 0), z] : [a, P(2, 0.3), P(2, 0), z]; return { points: pts, meters: pathLength(pts), seconds: 60, byRoad: true }; };
  const lp = await makeLoop(main, [V], 'toMahalla', go), L = { id: 'l', no: 1, name: '', stops: [{ ...main[0], label: 'a' }], city: { ...main[10], label: 'c' }, loops: lp ? [{ id: 'y', via: [V], ...lp }] : [] } as Line;
  check('Aylanma o‘zi topiladi: 2 km da ajralib, 3 km da qo‘shiladi', !!lp && lp.dir === 'toMahalla' && meters(lp.pts[0], P(2, 0)) < 5 && meters(lp.pts[lp.pts.length - 1], P(3, 0)) < 5);
  check('Borishda asosiy yo‘l, qaytishda aylanma', onPath(bend(L, main, 'toCity'), V).m > 250 && onPath(bend(L, main, 'toMahalla'), V).m < 5 && Math.abs(pathLength(bend(L, main, 'toMahalla')) - 5600) < 30);
  check('Mashina boshqa tomondan ketsa, yo‘nalish o‘sha tomonga o‘tadi', sidesAt(L, main, 'toCity', V).join() === 'y' && onPath(bend(L, main, 'toCity', V), V).m < 5 && onPath(bend(L, main, 'toMahalla', P(2.5, 0)), V).m > 250 && !sidesAt(L, main, 'toCity', P(1, 0)).length);
  // Yo'l ikkiga ajralgan joy: y = 0,3 km da qo'shimcha (qaytish) yo'li
  const S0 = { y: 0 as const }, S1 = { y: 1 as const }, nomi = (d: Direction, pos: LatLng | null, jobs: object[], w: object[]) => planSides(L, main, d, pos, jobs as never[], w as never[]);
  check('Ajralgan yo‘l: yaqinida turgan odamga ikkala shox ham ko‘rinadi, umumiy yo‘ldagiga yo‘q', forksNear(L, main, P(2.5, 0.25)).length === 1 && forksNear(L, main, P(2.5, 0.25))[0].m[1] < 60 && !forksNear(L, main, P(0.5, 0.1)).length);
  check('Ajralgan yo‘l: tanlangan shoxdan o‘tadi, ikkala tomonga ham', onPath(bend(L, main, 'toCity', null, undefined, S1), V).m < 5 && onPath(bend(L, main, 'toMahalla', null, undefined, S0), V).m > 250);
  check('Haydovchi: hech kim bo‘lmasa, admin tanlagan tomondan', nomi('toCity', P(0, 0), [], []).all.y === 0 && nomi('toMahalla', P(5, 0), [], []).all.y === 1 && !Object.keys(nomi('toCity', P(0, 0), [], []).fixed).length);
  check('Haydovchi: ko‘proq odam chaqirayotgan shoxdan yuradi', (() => { const r = nomi('toCity', P(0, 0), [], [{ sd: S1, seats: 2 }, { sd: S0, seats: 1 }]), q = nomi('toMahalla', P(5, 0), [], [{ sd: S1, seats: 1 }, { sd: S0, seats: 3 }]); return r.all.y === 1 && r.n.y === 2 && r.fixed.y === 1 && q.all.y === 0 && !('y' in nomi('toCity', P(0, 0), [], [{ sd: S1, seats: 1 }, { sd: S0, seats: 1 }]).fixed); })());
  check('Haydovchi: olgan yo‘lovchisi bor shox ustun va boshqa shoxdagisi unga berilmaydi', (() => { const r = nomi('toCity', P(0, 0), [{ sd: S0 }], [{ sd: S1, seats: 4 }]); return r.all.y === 0 && r.fixed.y === 0 && sideClash(r.fixed, S1) && !sideClash(r.fixed, S0) && !sideClash(undefined, S1); })());
  check('Haydovchi: shoxga kirib bo‘lgan bo‘lsa, o‘sha; o‘tib ketgan bo‘lsa, hisobga olinmaydi', nomi('toCity', V, [], [{ sd: S0, seats: 4 }]).fixed.y === 1 && nomi('toCity', P(2.5, 0), [], [{ sd: S1, seats: 4 }]).fixed.y === 0 && nomi('toCity', P(4, 0), [], [{ sd: S1, seats: 4 }]).all.y === 0);
  check('Haydovchi: oldindan band qilganning shoxi joyidan topiladi', nomi('toCity', P(0, 0), [{ pickup: P(2.5, 0.31), drop: P(5, 0) }], []).fixed.y === 1);
  check('Taklif: boshqa shoxdan ketayotgan mashinaga bormaydi', (() => { const d = { ...drv('a', 41.5), lineId: 'l', dir: 'toCity' as const, online: true, free: 4, ts: t, seen: t }, o = { id: 'x', vehicle: d.vehicle, seats: 1, lineId: 'l', dir: 'toCity' as const, pickup: { ...V, label: '' } } as unknown as Order; return canServe({ ...d, sd: S1 }, { ...o, sd: S1 }) && !canServe({ ...d, sd: S0 }, { ...o, sd: S1 }) && canServe(d, { ...o, sd: S1 }); })());
  check('Navbat zonasi: mahalla va shahar bekati', endAt(L, P(0.1, 0), 150) === 'a' && endAt(L, P(4.9, 0), 150) === 'c' && endAt(L, P(2, 0), 150) === undefined);
  // Birinchi mashina: 1 km gacha birinchi, mahallada qaytsa — so'raladi. x — bekatdan km
  const run = (l: [number, number, { first?: boolean; full?: boolean }?][], st0: QState = { cur: null, was: null }) => l.reduce((st, [x, min, o]) => stepQueue(st, { line: L, pos: P(x, 0), still: t + min * 60_000 - 20_000, now: t + min * 60_000, first: o?.first ?? true, full: !!o?.full, edge: 3000 }), st0);
  const f0: [number, number][] = [[0, 0], [0, 1], [0.5, 2], [0.95, 3]];
  check('Birinchi mashina 1 km uzoqlashguncha navbatda, 1 km dan keyin yo‘q', run(f0).cur?.t === t - 20_000 && !run(f0).was && !run([...f0, [1.1, 4]]).cur && !!run([...f0, [1.1, 4]]).was);
  check('Ikkinchi turgan mashina bekatdan chiqsa, navbati darhol tugaydi', (() => { const r = run([[0, 0, { first: false }], [0, 1, { first: false }], [0.5, 2, { first: false }]]); return !r.cur && !r.was; })());
  const home = run([...f0, [1.1, 4], [2, 6], [1, 9], [0.15, 11]]);
  check('To‘lmay, mahalladan chiqmay qaytsa: 200 m da so‘raladi, «Ha» eski o‘rnini qaytaradi', canReturn(home, L, P(0.15, 0)) && !canReturn(home, L, P(0.4, 0)) && takeBack(home, t).cur?.t === t - 20_000 && !takeBack(home, t).was);
  check('To‘lsa, 3 km dan chiqsa yoki 1 soatdan ko‘p yursa, so‘ralmaydi', !run([...f0, [1.1, 4], [1.5, 5, { full: true }], [0.1, 9]]).was && !run([...f0, [1.1, 4], [3.2, 6], [0.1, 12]]).was && !run([...f0, [1.1, 4], [0.1, 70]]).was);
  check('Yo‘lda to‘lsa, navbat keyingisiga o‘tadi', (() => { const r = run([[0, 0], [0, 1], [0.5, 2, { full: true }]]); return !r.cur && !r.was; })());
  check('Boshidagi mashina bekatdan 900 m ketgan bo‘lsa ham o‘tib ketgan hisoblanmaydi', !passedBy(main, { ...P(0.9, 0), dir: 'toCity', lineId: 'l', q: { e: 'a', t: 1 } }, 'l', P(0, 0)) && passedBy(main, { ...P(0.9, 0), dir: 'toCity', lineId: 'l' }, 'l', P(0, 0)));
  // Narigi tomon: uzunligi 10 km yo'l
  check('Mahallada turib shahardagini olib bo‘lmaydi, shahardan mahalladagini ham', !canWork('toMahalla', 200, 10000) && canWork('toCity', 200, 10000) && !canWork('toCity', 9900, 10000) && canWork('toMahalla', 9900, 10000) && !canWork('toMahalla', 3000, 10000, 'toCity'));
  check('Yo‘l o‘rtasida rostdan orqaga burilgan bo‘lsa, oladi', canWork('toMahalla', 4500, 10000, 'toMahalla') && !canWork('toMahalla', 4500, 10000));
  const mv = [0, 300, 600, 900, 700, 500, 350].reduce<Move | null>((m, d) => moveOn(m, d), null), mv2 = [0, 600, 900, 700].reduce<Move | null>((m, d) => moveOn(m, d), null);
  check('Yurish tomoni 500 m dan keyin almashadi, sakrashda almashmaydi', mv?.dir === 'toMahalla' && mv2?.dir === 'toCity');
}

{ // TALAB, TAKLIF, PROGNOZ
  const at = (h: number, m = 0, d = 0) => new Date(2026, 11, 29 - d, h, m).getTime(), n = at(8), dk = (d: number) => { const x = new Date(2026, 11, 29 - d); return `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`; };
  const p = (slot: number, k: number, e: 'a' | 'c' = 'a', l = 'l'): Row => [slot, l, e, k, 0, 41.5, 60.7];
  const h: History = { a: { d: dk(1), r: [p(16, 4), p(17, 2), p(16, 3, 'c')] }, b: { d: dk(7), r: [p(16, 6), [16, 'l', 'a', 6, 1]] }, old: { d: dk(70), r: [p(16, 8)] }, bad: { d: dk(1), r: [[99, 'l', 'a', 5, 0], [16, 'l', 'a', 500, 0], 'x'] as unknown as Row[] }, now: { d: dk(0), r: [p(14, 2)] } }, H = histOf(h, n);
  const f = (r: Row) => r[1] === 'l' && r[2] === 'a' && r[4] === 0;
  check('Tarix: 62 kundan eskisi va buzuq yozuv hisobga olinmaydi', H.days === 2 && H.past.flatMap((x) => x.r).length === 5 && H.today.length === 1);
  check('Talab: kecha 4 (og‘irligi 3), o‘tgan seshanba 6 (og‘irligi 5) — 5,25', usualDem(H, f, n, n) === 5.25 && usualDem(H, f, at(8, 15), at(8, 15)) === 3);
  check('Tarix yo‘q kunda bugungi oxirgi soatdan olinadi', usualDem(histOf({ now: { d: dk(0), r: [p(14, 2), p(15, 4), p(10, 8)] } }, n), f, n, n) === 3 && usualDem(histOf({}, n), f, n, n) === 0);
  check('Bugun gavjum bo‘lsa, prognoz oshadi, lekin 2 baravardan ko‘p emas', usualDem(histOf({ a: { d: dk(1), r: [p(13, 4), p(16, 4)] }, b: { d: dk(0), r: Array.from({ length: 5 }, () => p(13, 6)) } }, n), f, n, n) === 8);
  const W = (d: string, t: number) => dayWeight(d, t), T = (y: number, m: number, d: number) => new Date(y, m - 1, d, 9).getTime();
  check('Og‘irlik: o‘tgan shu hafta kuni > undan oldingisi > kecha > boshqa kunlar > o‘tgan oy', (() => { const t = T(2026, 12, 24), l = ['20261217', '20261210', '20261223', '20261221', '20261211', '20261110'].map((d) => W(d, t)); return l.join() === '5,4,3,0.7,0.25,0.125' && W('20261224', t) === 0; })());
  check('Oddiy kunda bayram hisobga olinmaydi, bayramda esa o‘tgan bayram va yakshanba muhim', W('20261208', T(2026, 12, 15)) === 0 && W('20270101', T(2027, 1, 2)) === 5 && W('20270214', T(2027, 3, 8)) === 1 && W('20270215', T(2027, 3, 8)) === 0.2);
  check('Bayram ro‘yxati: har yilgi, hayit va admin qo‘shgani', isHoliday('20280321') && isHoliday('20270309') && !isHoliday('20270310') && isHoliday('20270310', ['20270310']) && !isHoliday('20270309', []));
  check('Asos: haqiqiy sonlar, eng muhim kun birinchi', JSON.stringify(basis(H, 'l', 'a', n)) === JSON.stringify([{ d: dk(7), n: 6 }, { d: dk(1), n: 4 }]));
  check('Kunlik yig‘ma: soni saqlanadi, kechagi va bugungisiga tegilmaydi, takrorlansa o‘zgarmaydi', (() => { const g: History = { x: { d: dk(7), r: [p(16, 6)] }, y: { d: dk(7), r: [p(16, 5), p(17, 1)] }, k: { d: dk(1), r: [p(16, 4)] }, z: { d: dk(90), r: [] } }, c = compact(g, n), h2 = { k: g.k, ...c.put }, H2 = histOf(h2, n); return c.drop.sort().join() === 'x,y,z' && c.put['D' + dk(7)].r.length === 2 && usualDem(H2, f, n, n) === usualDem(histOf(g, n), f, n, n) && !compact(h2, n).drop.length; })());
  const L = { id: 'l', stops: [{ lat: 41.4746, lng: 60.7769, label: 'a' }], city: { lat: 41.5518, lng: 60.6313, label: 'c' } }, car = (id: string, x: Partial<DriverPresence>) => ({ ...drv(id, 41.5), lineId: 'l', capacity: 6, free: 6, ...x });
  const o = { ...order, id: 'w', lineId: 'l', dir: 'toCity', seats: 3, state: 'waiting' } as unknown as OrderView;
  const cars = [car('q', { dir: 'toCity', q: { e: 'a', t: 1 }, free: 4 }), car('keladi', { dir: 'toMahalla', lat: 41.5, lng: 60.72 }), car('uzoqda', { dir: 'toMahalla', lat: 41.9, lng: 60.2 }), car('ketyapti', { dir: 'toCity', lat: 41.49, lng: 60.75 }), car('boshqa', { lineId: 'x', dir: 'toMahalla', lat: 41.48, lng: 60.77 }), car('shaharda', { dir: 'toMahalla', q: { e: 'c', t: 1 } }), car('yetdi', { dir: 'toCity', lead: 300, free: 5, lat: 41.48, lng: 60.77 })];
  const ctx = { orders: [o, { ...o, id: 'w2', state: 'taken' as const }], drivers: cars, wants: [{ lineId: 'l', dir: 'toCity', at: n + 600_000, seats: 2 }, { lineId: 'l', dir: 'toCity', at: n + 3 * 3600_000, seats: 5 }] as unknown as Want[], hist: H, now: n }, S = sideOf(L, 'a', ctx);
  check('Mahalla hozir: 3 kishi, navbatdagi mashinada 4 joy', S.now.p === 3 && S.now.s === 4);
  check('Mahalla yarim soatdan keyin: 3 + 5 + 2 kishi; navbat 4 + kelayotgan 6 + yetib kelgan 5 joy', S.next.p === 10 && S.next.s === 15 && S.cars === 2);
  check('Shahar tomoni alohida', (() => { const c = sideOf(L, 'c', ctx); return c.now.s === 6 && c.next.p === 1 && c.wait === 0; })());
  check('Xulosa', verdict({ p: 9, s: 4 }).k === 'odam' && verdict({ p: 9, s: 4 }).n === 5 && verdict({ p: 1, s: 6 }).n === 5 && verdict({ p: 2, s: 2 }).k === 'teng');
  check('Tarozi: teng — o‘rtada, odam ko‘p — qizil, joy ko‘p — yashil tomonga', scaleOf({ p: 4, s: 4 }) === 0.5 && scaleOf({ p: 0, s: 0 }) === 0.5 && scaleOf({ p: 6, s: 2 }) === 0.75 && scaleOf({ p: 2, s: 6 }) === 0.25 && scaleOf({ p: 5, s: 0 }) === 1);
  check('Soatma-soat o‘rtacha kun', (() => { const d = hours(H, 'l', 'a').find((x) => x.h === 8)!; return d.p === 6 && d.s === 3.75; })());
  const hot = (l: [string, number, number, Partial<OrderView>?][], cars: DriverPresence[] = []) => heatOf({ ...ctx, drivers: cars, wants: [], orders: l.map(([id, la, min, x]) => ({ ...o, id, pid: id, lineId: undefined, seats: 1, ts: n - min * 60_000, pickup: { ...o.pickup, lat: la, lng: 60.6 }, ...x }) as OrderView) }, false), max = (w: { w: number }[]) => Math.max(0, ...w.map((x) => x.w));
  check('Pushti xarita: bitta buyurtma bilan joy bo‘yalmaydi, bitta odam ikki marta chaqirsa ham', !hot([['a', 41.6, 5]]).length && !hot([['a', 41.6, 5], ['a', 41.601, 5]]).length && !hot([['a', 41.6, 5], ['b', 41.7, 5]]).length);
  check('Pushti xarita: yaqinda ikki kishi mashina topolmasa, bo‘yaladi; ko‘paysa va uzoq kutsa to‘qroq', (() => { const a = max(hot([['a', 41.6, 2], ['b', 41.601, 2]])), b = max(hot([['a', 41.6, 14], ['b', 41.601, 14]])), c = max(hot(['a', 'b', 'c', 'd', 'e'].map((x) => [x, 41.6, 14]))); return a > 0 && b > a && c > b && c <= 1; })());
  check('Pushti xarita: endigina chaqirgan yoki mashina topilgan hisobga kirmaydi, mashinasiz qolgan kiradi', !hot([['a', 41.6, 0.3], ['b', 41.6, 0.3]]).length && hot([['a', 41.6, 0.6], ['b', 41.6, 0.6]]).length > 0 && !hot([['a', 41.6, 5], ['b', 41.6, 5, { state: 'taken' }]]).length && hot([['a', 41.6, 5], ['b', 41.6, 40, { state: 'cancelled', expired: true }]]).length > 0 && !hot([['a', 41.6, 5], ['b', 41.6, 5, { state: 'cancelled' }]]).length);
  check('Pushti xarita: mashina uzoqdan kelyapti va yaqinda bo‘sh mashina yo‘q bo‘lsa ham bo‘yaladi', (() => { const D = (id: string, la: number, free: number) => ({ ...drv(id, la), lng: 60.6, free, ts: n, seen: n, online: true }) as DriverPresence, t = (id: string, d: string) => ({ state: 'taken', assign: { driverId: d } }) as unknown as Partial<OrderView>, l: [string, number, number, Partial<OrderView>?][] = [['a', 41.6, 5, t('a', 'u1')], ['b', 41.601, 5, t('b', 'u2')]];
    return hot(l, [D('u1', 41.65, 0), D('u2', 41.66, 0)]).length > 0 && !hot(l, [D('u1', 41.65, 0), D('u2', 41.66, 0), D('yaqin', 41.605, 4)]).length && !hot(l, [D('u1', 41.61, 0), D('u2', 41.61, 0)]).length; })());
  const d1 = addRow(null, p(16, 1), n)!, k = p(16, 1).slice(1).join('|');
  check('20 daqiqada qayta chaqirgan ikki marta sanalmaydi, yangi kunda yangidan', d1.r.length === 1 && addRow(d1, p(16, 1), n, { k, t: n - 60_000 }) === null && addRow(d1, p(16, 1), n, { k, t: n - 25 * 60_000 })!.r.length === 2 && addRow(d1, p(1, 1), n + 86400_000)!.r.length === 1);
}

{ // YO'NALISH PAROLI
  const D = 86400_000, t = 1_800_000_000_000, c = { days: 2, n: 5, l: { l1: { s: 'x', h: 'h', v: t - 10 * D } } }, b = blackCfg(), st = (p: { f: number; v?: number } | undefined, x = c) => lockState(x, 'l1', p, t);
  check('Parolsiz yo‘nalish va yo‘nalishsiz haydovchidan so‘ralmaydi', lockState(c, 'l2', { f: 0 }, t).k === 'none' && lockState(c, undefined, undefined, t).k === 'none' && lockCfg({}).days === 2);
  check('2 kun muhlat, keyin muddati o‘tadi, kiritsa — to‘g‘ri', st({ f: t - D }).k === 'wait' && st({ f: t - D }).left === D && st({ f: t - 2 * D }).k === 'late' && st({ f: t - 5 * D, v: t - 10 * D }).k === 'ok');
  check('Admin muhlatni ko‘paytirsa, yana vaqt beriladi', st({ f: t - 3 * D }, { ...c, days: 5 }).k === 'wait');
  check('Parol yangi qo‘yilsa yoki almashsa, muhlat o‘sha kundan', st({ f: t - 50 * D, v: t - 10 * D }, { ...c, l: { l1: { s: 'x', h: 'h', v: t - D } } }).left === D);
  check('Jarima: 5 ta chorniydek — 50%, haqiqiy chorniy bilan qo‘shiladi, chorniy o‘chiq bo‘lsa ham ishlaydi', shareWith(b, 0, true, 5) === 50 && shareWith(b, 0, true, 4) === 60 && shareWith(b, 7, true, 5) === 30 && shareWith(b, 0, false, 5) === 100 && shareWith({ ...b, on: false }, 9, true, 5) === 50 && shareWith(b, 12, true, 9) === 0);
  check('Parol izi: katta-kichik harf va bo‘sh joy farqsiz, boshqa parol va boshqa yo‘nalish — boshqa', await passHash(' Xonqa 24 ', 'a') === await passHash('xonqa 24', 'a') && await passHash('xonqa 25', 'a') !== await passHash('xonqa 24', 'a') && await passHash('xonqa 24', 'b') !== await passHash('xonqa 24', 'a') && !goodPass(' 12 ') && goodPass('1234'));
  check('Qolgan vaqt matni', passLeft(29 * 3600_000) === '1 kun 5 soat' && passLeft(90 * 60_000) === '1 soat 30 daqiqa' && passLeft(1000) === '1 daqiqa');
}

{ // TUMAN MARKAZI
  const X = { lat: 41.47462, lng: 60.77685, label: 'x' }, U = { lat: 41.5506, lng: 60.6317, label: 'u' }, B = { lat: 41.35724, lng: 60.81851, label: 'b' }, l = { stops: [X], city: U }, mid = { lat: 41.51, lng: 60.70 };
  check('Xonqa markaziga borsa — tuman nomi, shaharga — «shaharga», yo‘ldagi mahallaga — «mahallaga»', whereText('toMahalla', goesTo(l, 'toMahalla', X)) === 'Xonqa tuman markaziga' && whereText('toMahalla', goesTo(l, 'toMahalla')) === 'Xonqa tuman markaziga' && whereText('toCity', goesTo(l, 'toCity', U)) === 'shaharga' && whereText('toMahalla', goesTo(l, 'toMahalla', mid)) === 'mahallaga');
  check('Oxiri tuman markazi bo‘lgan yo‘nalish va yo‘l ustidagi tuman', whereText('toCity', goesTo({ stops: [B], city: X }, 'toCity', mid)) === 'Xonqa tuman markaziga' && whereText('toCity', goesTo({ stops: [B], city: U }, 'toCity', X)) === 'Xonqa tuman markaziga');
  check('Admin tanlagani ustun', goesTo({ ...l, ends: { a: 0 } }, 'toMahalla', X) === undefined && goesTo({ ...l, ends: { c: 192 } }, 'toCity', U) === 192);
  check('Har bir tuman uchun ovoz gapi bor', CENTERS.length === 10 && CENTERS.every((c) => (PHR as Record<string, string>)[`t${c.id}`] === `Siz ${c.n} tuman markaziga ketyapsiz.`));
}

{ // TAKSI TURLARI: o'chirilganidan iz qolmaydi
  const all = svcOf({}), noFree = svcOf({ off: { free: true } }), noLine = svcOf({ off: { line: true } }), ALL = (l: Part[]) => l.flatMap(([t, x]) => [t, ...x]), news = (s: Svc) => newsFor(s, NEWS).flatMap((n) => [...(n.all ?? []), ...(n.p ?? []), ...(n.dr ?? [])]);
  check('Taksi turlari: ikkalasi birga o‘chmaydi', all.line && all.free && !noFree.free && noFree.line && !noLine.line && svcOf({ off: { line: true, free: true } }).line);
  const R = /yo‘nalish|damas|birga|bekat|navbat|reys|chorniy/i, F = /butun|komfort|yo‘nalishsiz/i;
  const textL = [...news(noLine), ...ALL(guideFor(noLine, GUIDE_P)), ...ALL(guideFor(noLine, GUIDE_D)), ...ALL(privacyFor(noLine, PRIVACY)), slogan(noLine)], textF = [...news(noFree), ...ALL(guideFor(noFree, GUIDE_P)), ...ALL(guideFor(noFree, GUIDE_D)), slogan(noFree)];
  check('Yo‘nalishli o‘chiq: matnlarda iz yo‘q ' + textL.filter((t) => R.test(t)).join(' | '), !textL.some((t) => R.test(t)) && ALL(guideFor(noLine, GUIDE_D)).length > 6);
  check('Yo‘nalishsiz o‘chiq: matnlarda iz yo‘q ' + textF.filter((t) => F.test(t)).join(' | '), !textF.some((t) => F.test(t)) && textF.some((t) => t === 'Mashina turini bosing: Damas yoki Birga.'));
  check('Qo‘llanmada bo‘sh bo‘lim qolmaydi, ikkalasi yoqiq bo‘lsa matn o‘zgarmaydi', [noLine, noFree].every((s) => [...guideFor(s, GUIDE_P), ...guideFor(s, GUIDE_D)].every(([, x]) => x.length > 0)) && guideFor(all, GUIDE_P) === GUIDE_P && news(all).length === NEWS.flatMap((n) => [...(n.all ?? []), ...(n.p ?? []), ...(n.dr ?? [])]).length);
  const D = [{ ...drv('damas', 41.5), lineId: 'l' }, { ...y('erkin', 41.5), lineId: undefined }, { ...y('birga', 41.5), lineId: 'l' }], ids = (s: Svc, m: OrderView[] = []) => pubDrivers(s, D, m, 'men').map((d) => d.id).join();
  check('Mashinalar: faqat yoqiq turdagisi ko‘rinadi, boshlangan safardagisi qoladi', ids(all) === 'damas,erkin,birga' && ids(noFree) === 'damas,birga' && ids(noLine) === 'erkin,birga' && ids(noLine, [{ ...order, state: 'taken', assign: { driverId: 'damas' } } as unknown as OrderView]) === 'damas,erkin,birga');
  check('Yo‘nalishlar: boshlangan safarniki tugaguncha qoladi', pubLines(noLine, [{ id: 'l' }, { id: 'k' }], []).length === 0 && pubLines(noLine, [{ id: 'l' }, { id: 'k' }], [{ lineId: 'k' }])[0].id === 'k' && pubLines(noFree, [{ id: 'l' }], []).length === 1);
  check('Ro‘yxatdan o‘tishda mashina turi', carKinds(noLine, []).join() === 'yengil' && carKinds(noFree, [{ car: false }]).join() === 'damas' && carKinds(noFree, [{ car: false }, {}]).length === 2 && carKinds(all, [{ car: false }]).length === 2);
}

{ // INSTAGRAM VA YOUTUBE HAVOLALARI
  const Y = (s: string) => socialUrl('yt', s), I = (s: string) => socialUrl('ig', s);
  check('Havola: nomdan ham, to‘liq manzildan ham', Y('@shaharga') === 'https://www.youtube.com/@shaharga' && I('shaharga.uz_1') === 'https://www.instagram.com/shaharga.uz_1/' && I('instagram.com/shaharga?igsh=abc') === 'https://www.instagram.com/shaharga' && Y('https://m.youtube.com/watch?v=abc123&si=x') === 'https://www.youtube.com/watch?v=abc123' && Y('youtu.be/abc?si=1') === 'https://youtu.be/abc' && Y('youtube.com/playlist?list=PL1') === 'https://www.youtube.com/playlist?list=PL1' && Y('  ') === '');
  check('Begona sayt, soxta manzil va adashgan maydon qabul qilinmaydi', [Y('https://evil.com/@shaharga'), Y('https://youtube.com.evil.uz/@a'), Y('https://a@youtube.com:81/x'), Y('javascript:alert(1)'), Y('youtube.com'), I('https://youtube.com/@shaharga'), I('instagram.com')].every((x) => x === null));
  check('Havola nomi', socialName('https://www.youtube.com/@shaharga') === '@shaharga' && socialName('https://www.instagram.com/shaharga/') === '@shaharga' && socialName('https://youtu.be/abc') === '');
}

{ // HISOB va cashback
  const t = new Date(2026, 11, 27, 9).getTime(), P = pulOf({ on: true, cash: true, bonus: 1000 }), add = (w: Record<string, Money>, l: ([string, Money] | null)[]) => ({ ...w, ...Object.fromEntries(l.filter((x) => !!x)) });
  check('Hisob o‘chiq bo‘lsa hech narsa yechilmaydi, cashback ham yonmaydi', !dayFees({}, pulOf(), ['damas'], t).length && !pulOf().cash && !bonusRow({}, pulOf({ on: true }), 'o1', t));
  let d = add({ a: { n: 20000, k: 'top', ts: t } }, dayFees({}, P, ['damas', 'damas'], t));
  check('Damas kuniga bir marta 5 000', balance(d) === 15000 && !dayFees(d, P, ['damas'], t + 3600_000).length && dayFees(d, P, ['damas'], t + 86400_000).length === 1);
  d = add({}, dayFees({}, P, ['birga', 'butun', 'komfort'], t));
  check('Yengil avto: har tarif alohida, qarz manfiy chiqadi', balance(d) === -9000);
  check('Tarif safarga qarab topiladi', tierOf('damas', { lineId: 'l' }) === 'damas' && tierOf('yengil', { lineId: 'l' }) === 'birga' && tierOf('yengil', {}) === 'butun' && tierOf('yengil', { comfort: true }) === 'komfort');
  const F = pulOf({ on: true, pct: { damas: { on: true, n: 7.5, day: false } } }), o1 = { id: 'o1', price: 8000 };
  let f = add({}, [...dayFees({}, F, ['damas'], t), pctRow({}, F, 'damas', o1, t)]);
  check('Foizli tarif: 8 000 dan 7,5% = 600, kunlik yechilmaydi, safardan bir marta', balance(f) === -600 && !pctRow(f, F, 'damas', o1, t) && balance(add(f, [pctRow(f, F, 'damas', { id: 'o2', price: 8000 }, t)])) === -1200 && cashback(f) === 0);
  check('Yengilga foiz alohida, o‘chiq bo‘lsa faqat kunlik', !pctRow({}, F, 'yengil', o1, t) && dayFees({}, F, ['birga', 'butun'], t).length === 2);
  f = add({}, dayFees({}, pulOf({ on: true, pct: { yengil: { on: true, n: 10, day: true } } }), ['birga', 'butun'], t));
  check('Ikkalasi birga yoqilsa, kunlik ham yechiladi: 3 000 + 2 000', balance(f) === -5000 && !pctRow({}, pulOf({ pct: F.pct }), 'damas', o1, t));
  let w: Record<string, Money> = {};
  for (let i = 0; i < 8; i++) { w = add(w, [bonusRow(w, P, 'o' + i, t)]); w = add(w, [bonusRow(w, P, 'o' + i, t)]); }
  check('Har safar uchun bir marta cashback', cashback(w) === 8000);
  check('Yo‘l haqiga yetsagina to‘lanadi', canPay(w, P, { id: 'z', price: 8000 }) && !canPay(w, P, { id: 'z', price: 8500 }) && !canPay(w, pulOf({ on: true }), { id: 'z', price: 8000 }));
  check('Haydovchi olgandan keyin bekor qilsa qaytadi, mashina topilmasidan oldin yo‘q', fineRow(w, P, { id: 'z', state: 'taken' }, t)?.[1].n === -1000 && !fineRow(w, P, { id: 'z', state: 'waiting' }, t));
  w = add(w, [['sz', { n: -7600, k: 'spend', ts: t }]]);
  check('Qaytarish bor cashbackdan oshmaydi', fineRow(w, P, { id: 'y', state: 'arrived' }, t)?.[1].n === -400 && !fineRow({}, P, { id: 'y', state: 'taken' }, t));
  const l = [{ name: 'Sardor', plate: '90 A 111 BC', p4: '4567' }, { name: 'Aziz', plate: '90 Y 456 AA', p4: '1111' }];
  check('Admin telefon oxiri yoki avto raqami bilan topadi', findDriver(l, '4567')[0].name === 'Sardor' && findDriver(l, '90y456').length === 1 && findDriver(l, '90 a 111 bc')[0].name === 'Sardor' && findDriver(l, '456').length === 1 && !findDriver(l, '9999').length);
  const C = pulOf({ cash: true, ref: 5000 }), inv = { by: 'pinviter', ts: t }, two = refRows({}, C, inv, 'aabbcc', 'pfriend', t);
  check('Cashback hisob yoqilmasa ham yig‘iladi, lekin undan to‘lab bo‘lmaydi', !!bonusRow({}, C, 'o', t) && !canPay(w, C, { id: 'q', price: 100 }));
  check('Do‘st chaqirish: ikkalasiga ham bir marta', two.length === 2 && two.every(([, r]) => r[1].n === 5000) && !refRows({ [two[0][1][0]]: two[0][1][1] }, C, inv, 'aabbcc', 'pfriend', t).length);
  check('O‘zini chaqirsa, taklifsiz bo‘lsa yoki o‘chiq bo‘lsa berilmaydi', !refRows({}, C, inv, 'a', 'pinviter', t).length && !refRows({}, C, undefined, 'a', 'x', t).length && !refRows({}, pulOf(), inv, 'a', 'x', t).length && !refRows({}, { ...C, ref: 0 }, inv, 'a', 'x', t).length);
  const rw: Record<string, Money> = { rf: two[1][1][1] };
  check('Do‘st cashbacki haydovchida balansga, yo‘lovchida cashbackka qo‘shiladi', balance({ ...rw, a: { n: 1000, k: 'top', ts: t } }) === 6000 && cashback({ ...rw, b: { n: 1000, k: 'bonus', ts: t } }) === 6000 && refSum(rw) === 5000);
  const st = cashStats({ d1: { raa: { n: 5000, k: 'ref', ts: t }, c1: { n: 8000, k: 'cash', ts: t }, top: { n: 9, k: 'top', ts: t } }, p1: { rf: { n: 5000, k: 'ref', ts: t }, b1: { n: 1000, k: 'bonus', ts: t - 9e8 }, s1: { n: -4000, k: 'spend', ts: t } } }, (id) => id[0] === 'd', t - 1000);
  check('Admin hisoboti haydovchi va yo‘lovchini ajratadi', st.drivers.called === 1 && !st.drivers.joined && st.drivers.ref === 5000 && st.drivers.got === 8000 && st.riders.joined === 1 && st.riders.bonus === 0 && st.riders.spend === 4000 && st.riders.have === 2000);
  check('Cashback o‘chiq paytda chaqirilganga keyin ham berilmaydi', !refRows({}, C, { ...inv, no: true }, 'a', 'x', t).length);
  check('Raqam bilan taklif havoladan ustun, 30 kundan keyin o‘chadi', inviterOf({ by: 'a', ts: 1000 }, 'b', 2000) === 'a' && inviterOf({ by: 'a', ts: 0 }, 'b', 31 * 86400_000) === 'b' && inviterOf(undefined, null, 1) === null);
  check('Do‘kon havolasi: faqat rasmiy sahifa, Play Market’ga kim chaqirgani qo‘shiladi', !!cleanStore('play.google.com/store/apps/details?id=uz.a', 'play') && !cleanStore('https://evil.uz/play.google.com', 'play') && !cleanStore('https://play.google.com/x', 'appstore') && storeUrl('https://play.google.com/store/apps/details?id=uz.a', 'play', 'p1').endsWith('referrer=do%3Dp1') && storeUrl('https://apps.apple.com/app/id1', 'appstore', 'p1') === 'https://apps.apple.com/app/id1');
  check('Admin havolasi tekshiriladi, chaqirgan odam qo‘shiladi', cleanLink('shaharga.uz') === 'https://shaharga.uz/' && !cleanLink('salom dunyo') && !cleanLink('javascript:alert(1)') && !cleanLink('shaharga') && inviteUrl('https://a.uz/x?id=1', 'p1') === 'https://a.uz/x?id=1&do=p1');
  const only = pulOf({ on: true, cbRef: true, ref: 5000, bonus: 1000 });
  check('Faqat do‘st cashbacki yoqilsa, safar uchun berilmaydi va ayirilmaydi', only.cash && only.ref === 5000 && only.bonus === 0 && !bonusRow({}, only, 'o', t) && !fineRow(w, only, { id: 'q', state: 'taken' }, t) && !canPay(w, only, { id: 'q', price: 100 }));
  check('Faqat safar cashbacki yoqilsa, do‘st uchun berilmaydi', !refRows({}, pulOf({ cbTrip: true, bonus: 1000 }), inv, 'a', 'x', t).length && !pulOf({ on: true }).cash);
  const nid = 'd' + (t + 60_000).toString(36) + 'abcde', G = pulOf({ on: true, gift: 50000, giftAt: t });
  check('Yangi haydovchiga boshlang‘ich summa: faqat yangi raqam, keyin kirgan, bir marta', bornAt(nid) === t + 60_000 && giftRow({}, G, nid, true, t)?.[1].n === 50000 && !giftRow({}, G, nid, false, t) && !giftRow({}, G, 'd' + (t - 3600_000).toString(36) + 'abcde', true, t) && !giftRow({ start: rw.rf }, G, nid, true, t) && !giftRow({}, { ...G, on: false }, nid, true, t));
  phoneTag('+998901234567').then((x) => { if (!/^[0-9a-f]{6}$/.test(x ?? '')) { console.error('XATO: telefon belgisi'); process.exit(1); } });
  const raw = applyMessage(applyMessage({ pul: {} } as never, ['pul', 'u', 'x'], { n: 5, k: 'top', ts: 1 }, false), ['pul', 'u', 'x'], { n: 500, k: 'top', ts: 2 }, false);
  check('Yozilgan pul yozuvi o‘zgarmaydi va o‘chmaydi', raw.pul.u.x.n === 5 && applyMessage(raw, ['pul', 'u', 'x'], null, false) === raw);
}

{ // KO'CHA TOPISH: katakli tez qidiruv hammasini tekshirgandagi bilan bir xil natija beradi
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const pts = Array.from({ length: 3000 }, () => ({ lat: 41.54 + rnd() * 0.03, lng: 60.61 + rnd() * 0.04 })), seg = pts.map((p, i): [number, number] => { let b = -1, m = 1e9; for (let k = 0; k < 40; k++) { const j = Math.floor(rnd() * pts.length), d = meters(p, pts[j]); if (j !== i && d < m) { m = d; b = j; } } return [i, b]; });
  const gr = new SegGrid(pts, seg); let same = true;
  for (let i = 0; i < 300; i++) {
    const x = { lat: 41.535 + rnd() * 0.04, lng: 60.605 + rnd() * 0.05 }, l = 0.004, ok = (a: number) => a % 3 !== i % 3;
    let m = Infinity; for (const [a, b] of seg) { const p = pts[a], q = pts[b]; if (!ok(a) || Math.min(p.lat, q.lat) - x.lat > l || x.lat - Math.max(p.lat, q.lat) > l || Math.min(p.lng, q.lng) - x.lng > l * 1.4 || x.lng - Math.max(p.lng, q.lng) > l * 1.4) continue; m = Math.min(m, onPath([p, q], x).m); }
    if (Math.abs((gr.snap(x, ok)?.d ?? Infinity) - m) > 0.01 && m !== (gr.snap(x, ok)?.d ?? Infinity)) same = false;
  }
  check('Eng yaqin ko‘cha tez qidiruvda ham aynan o‘zi topiladi', same);
}
{ // YUTUQLI O'YIN
  const g = { id: 'y1', on: true, title: 'TV', terms: '', from: fromInput('2026-12-01'), to: fromInput('2026-12-31', true), trips: 10, dtrips: 0, price: 0 };
  check('O‘yin kunlari boshidan oxirigacha hisoblanadi', dayInput(g.to) === '2026-12-31' && tripsIn(g, [g.from, g.to, g.from - 1, g.to + 1]) === 2);
  check('Haydovchi uchun shart qo‘yilmasa, unga ko‘rinmaydi; o‘chirilsa hech kimga', gameFor(g, 'p') && !gameFor(g, 'd') && gameFor({ ...g, dtrips: 5 }, 'd') && !gameFor({ ...g, on: false }, 'p') && !gameFor(undefined, 'p'));
  const cnt = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < 70_000; i++) cnt[pickIndex(7)]++;
  check('Lototron: imkoniyat hammada teng', cnt.every((x) => Math.abs(x - 10_000) < 500));
  let k = 0; check('Lototron: qoldiq birinchilarga ustunlik bermaydi', pickIndex(3, () => [4294967295, 5][k++]) === 2 && k === 2 && pickIndex(0) === -1);
  check('Qolgan vaqt yozuvi', leftText((5 * 24 + 10) * 3600_000) === '5 kun 10 soat' && leftText((10 * 60 + 50) * 60_000) === '10 soat 50 daq' && leftText(140_000) === '2 daq 20 s' && leftText(20_000) === '20 soniya');
  check('G‘olib telefoni rasmiy ko‘rinishda, o‘rtasi yashirin', maskPhone('+998901234321') === '+998 90 XXX-43-21' && winPhone({ p4: '4321' }) === '+998 XX XXX-43-21' && !maskPhone(undefined));
  const ga = { ...g, at: 1e12 };
  check('Admin ogohlantirishi: bir kun, 10 daqiqa va vaqti bo‘lganda', alarmStage(ga, 0, 1e12 - 9e7) === 0 && alarmStage(ga, 0, 1e12 - 8e7) === 1 && alarmStage(ga, 0, 1e12 - 5e5) === 2 && alarmStage(ga, 0, 1e12) === 3 && alarmStage(ga, 1, 1e12) === 0 && alarmStage({ ...ga, on: false }, 0, 1e12) === 0);
  check('Kalendar eslatmasi', /DTSTART:20010909T014640Z\r\n/.test(gameIcs(ga, 'x')) && gameIcs(ga, 'x').split('BEGIN:VALARM').length === 4);
  const wave = Float32Array.from({ length: 3200 }, (_, i) => Math.sin(i / 9) * 0.5), back = unpack(pack(wave, { p: 0, i: 0 }));
  let er = 0; for (let i = 200; i < 3200; i++) er += (back[i] - wave[i]) ** 2;
  check('Jonli ovoz siqilib, qayta ochilganda buzilmaydi', back.length === 3200 && Math.sqrt(er / 3000) < 0.03 && pack(wave, { p: 0, i: 0 }).length === 1603 && toRate(new Float32Array(9600), 48000).length === 3200);
  const gp = { ...g, title: '', prizes: [{ k: 'tv', n: 'Televizor', q: 2 }, { k: 'iron', n: 'Dazmol', q: 1 }, { k: 'x', n: 'Kitob', q: 1 }] };
  check('Yutuqlar: soni yoyiladi, o‘ynalgani belgilanadi', units(gp, [{ tag: 'a', n: 'A', ts: 1, of: 1, pz: { k: 'tv', n: 'Televizor' } }]).map((u) => +u.won).join('') === '1000' && titleOf(gp) === 'Televizor, Dazmol va yana 1 xil yutuq' && titleOf(g) === 'TV');
  let c = 0; check('Band chipta raqami qayta berilmaydi', /^[0-9a-f]{6}$/.test(newTicket(() => c++ < 3)) && c === 4);
  const e = (n: string) => ({ n, r: 'p' as const, h: 'trip' as const, t: 10, ts: 1 });
  check('Yutgan odam qayta tanlanmaydi', pool({ b: e('B'), a: e('A') }, [{ tag: 'a', n: 'A', ts: 1, of: 2 }]).map(([t]) => t).join() === 'b' && ticketNo('0000ff') === '00000255');
  const z = applyMessage(applyMessage({ gwn: {} } as never, ['gwn', 'y', 'a'], { tag: 'a', n: 'A', ts: 1, of: 2 }, false), ['gwn', 'y', 'a'], null, false);
  check('G‘olib yozuvi o‘chmaydi', z.gwn.y.a.n === 'A');
  if (process.env.XLSX) writeFileSync(process.env.XLSX, makeXlsx('Ro\'yxat', ['№', 'Ism', 'Telefon'], [[1, 'O‘tkir & <b>', '+998 90 111 22 33'], [2, '=1+1', '']], [6, 20, 20]));
}

// ---- v0.54: loy, o'rganish, bekor qilish ----
{
  const f = gunzipSync(readFileSync('src/assets/map/roads.ugr')), g = readGraph(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer)!;
  const now = Date.now(), h = (n: number) => Math.floor(now / 1000 / 3600) * 3600 - n * 3600, T = [5, 4, 3, 2, 1, 0].map(h);
  check('Loy: 10 daqiqalik tomchi hisobga olinmaydi', soaked(T, [0, 0, 0.3, 0, 0, 0], now) === undefined);
  check('Loy: 1 soat yomg‘ir (1,5 mm) yerni ivitadi', soaked(T, [0, 0, 1.5, 0, 0, 0], now) === (h(3) + 3600) * 1000);
  const W = (wet: number, temp = 8) => ({ ts: now, temp, code: 3, mm: 0, wet });
  check('Loy: ertasiga ham turadi, ikki kundan keyin yo‘q', mudSince(W(now - 30 * 3600_000), { mud: 'auto' }, now) > 0 && mudSince(W(now - 40 * 3600_000), { mud: 'auto' }, now) === 0);
  check('Loy: issiqda tez quriydi, sovuqda muzlaydi, admin o‘chira oladi', !mudSince(W(now - 20 * 3600_000, 32), { mud: 'auto' }, now) && !mudSince(W(now - 3600_000, -8), { mud: 'auto' }, now) && !mudSince(W(now - 3600_000), { mud: 'off' }, now));
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // Loy: tuproq yo'ldan o'tadigan marshrutlar
  const dirty: number[] = []; for (let u = 0; u < g.n; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.flag[e] & 8) dirty.push(u);
  const len = (r: { mud?: { lat: number; lng: number }[][] } | null) => (r?.mud ?? []).reduce((a, w) => a + w.reduce((q, p, i) => q + (i ? meters(w[i - 1], p) : 0), 0), 0);
  g.mud = mudOf(g, new Set());
  let n = 0, a0 = 0, a1 = 0, longer = 0, clean = 0, worst = 0, lost = 0; const openKeys = new Set<string>(); let pick: { a: { lat: number; lng: number }; b: { lat: number; lng: number } } | null = null;
  for (let k = 0; k < 1500 && n < 60; k++) {
    const u = dirty[Math.floor(rnd() * dirty.length)], an = rnd() * 6.28, R = 0.006 + rnd() * 0.01, a = { lat: g.lat[u] + Math.sin(an) * R, lng: g.lng[u] + Math.cos(an) * R * 1.33 }, b = { lat: g.lat[u] - Math.sin(an) * R, lng: g.lng[u] - Math.cos(an) * R * 1.33 };
    const q = findRoute(g, a, b, false, undefined, { mud: true }); if (!q || len(q) < 120) continue; if (q.mud!.some((w) => w.some((p) => meters(p, q.road[0]) < 40 || meters(p, q.road[q.road.length - 1]) < 40))) continue; // boshi yoki oxiri tuproq yo'lda: iloji yo'q
    const r = findRoute(g, a, b); n++; if (!r) { lost++; continue; }
    a0 += len(q); a1 += len(r); if (len(r) < 20) clean++; longer += r.meters - q.meters; worst = Math.max(worst, r.meters / q.meters); if (!pick && len(r) < 5 && r.meters > q.meters + 300) pick = { a, b };
  }
  console.log({ marshrut: n, loy_oldin: Math.round(a0), loy_keyin: Math.round(a1), loysiz: clean, ortiq_m: Math.round(longer / n), eng_uzun: +worst.toFixed(2), topilmadi: lost });
  check('Loy: marshrutlar tuproq yo‘lni chetlab o‘tadi, hech biri yo‘qolmaydi', n > 20 && !lost && a1 < a0 * 0.8 && clean >= n * 0.3);
  check('Loy: tekshirish uchun yo‘l topildi', !!pick);
  if (pick) {
    // Mashina qisqa (loy) yo'ldan har 11 metrda nuqta qoldirib o'tadi
    const q = findRoute(g, pick.a, pick.b, false, undefined, { mud: true })!, way = q.road, sum = new Map<string, number>(), keys: string[] = []; let s = 0; const L = pathLength(way); let was = way[0];
    for (s = 11; s < L; s += 11) { const p = placeOn(way, s), w = { lat: p.lat + (rnd() - 0.5) * 0.00005, lng: p.lng + (rnd() - 0.5) * 0.00005 }; keys.push(...dirtPass(g, was, w, sum)); was = w; }
    const y = (d: number) => Object.fromEntries(Array.from({ length: d }, (_, i) => ['d' + i, addYur(undefined, { m: Object.fromEntries(keys.map((k) => [k, now])) }, now)]));
    check('Loy: 4 mashina o‘tsa yo‘l hali yopiq, 5-sidan keyin ochiladi', !openDirt(y(4), now - 3600_000, 5).length && openDirt(y(5), now - 3600_000, 5).length === new Set(keys).size);
    g.mud = mudOf(g, new Set(openDirt(y(5), now - 3600_000, 5)));
    const r = findRoute(g, pick.a, pick.b)!; console.log({ loy_yol: Math.round(q.meters), ochilgach: Math.round(r.meters) });
    check('Loy: ochilgach marshrut yana qisqa yo‘ldan', Math.abs(r.meters - q.meters) < 40);
    check('Loy: qayta yomg‘ir yog‘sa, yana yopiladi', !openDirt(y(5), now + 1, 5).length);
  }
  g.mud = undefined;
  // O'RGANISH: haydovchi ilova aytgan tomonga burilmay, boshqa yo'ldan boradi
  let tried = 0, found = 0, right = 0, same = 0, took = 0, falseTook = 0, silent = 0;
  for (let k = 0; k < 400 && tried < 40; k++) {
    const a = { lat: 41.535 + rnd() * 0.04, lng: 60.6 + rnd() * 0.06 }, b = { lat: 41.535 + rnd() * 0.04, lng: 60.6 + rnd() * 0.06 }; if (meters(a, b) < 1500) continue;
    const r = findRoute(g, a, b); if (!r || r.turns.length < 2) continue;
    const c = r.turns[0], J = r.road.findIndex((p) => meters(p, c) < 2); if (J < 2 || c.kind === 'ring' || c.kind === 'back' || pathLength(r.road.slice(0, J + 1)) < 90) continue;
    const d1 = pathLength(r.road.slice(0, J + 1)), cut = [placeOn(r.road, d1 - 15), r.road[J], placeOn(r.road, d1 + 15)];
    const other = findRoute(patchGraph(g, [{ id: 'z', kind: 'noturn', pts: cut }]), a, b); if (!other) continue;
    // Haydovchi marshrut bo'ylab kelib, shu chorrahada boshqacha ketgan bo'lsa
    const part = (w: { lat: number; lng: number }[]) => { const L = pathLength(w), o: Trail = []; for (let s = 0; s < L; s += 12) { const p = placeOn(w, s); o.push({ lat: p.lat + (rnd() - 0.5) * 0.00006, lng: p.lng + (rnd() - 0.5) * 0.00006, t: now }); } return o; };
    const tr = part(other.road), at = tr.findIndex((p) => meters(p, r.road[J]) < 15); if (at < 6 || tr.slice(0, at).some((p) => onPath(r.road, p).m > 18)) continue;
    let end = at; while (end < tr.length && onPath(r.road, tr[end]).m < 62) end++; if (end + 1 >= tr.length || end - at > 25) continue;
    if (other.meters > r.meters + 1900 || tookTurn([cut[0], r.road[J], cut[2]], tr)) continue; // boshi berk ko'chada aylanib, baribir shu yerdan burilgan: haydovchi bunday yurmaydi
    tried++;
    const x = skippedTurn(g, r.points, tr.slice(Math.max(0, end - 35), end + 2));
    if (x) { found++; if (meters(x.p[1], r.road[J]) < 30) right++;
      const all = Object.fromEntries([1, 2, 3].map((i) => ['d' + i, addYur(undefined, { s: { [x.id]: { t: now, p: x.p } } }, now)])), l3 = learnedTurns(all, 3, now), two = learnedTurns({ a: all.d1, b: all.d2 }, 3, now);
      if (l3[0].on && !two[0].on) { const nw = findRoute(patchGraph(g, softFix(l3)), a, b)!; if (!tookTurn(x.p, part(nw.road))) same++; }
      if (tookTurn(x.p, part(r.road))) took++; if (tookTurn(x.p, tr)) falseTook++;
    }
    if (!skippedTurn(g, r.points, part(r.road).slice(0, 38))) silent++;
  }
  console.log({ tried, found, right, same, took, falseTook, silent });
  check('O‘rganish: burilmagan chorraha topiladi', tried > 12 && found >= tried * 0.7 && right >= found * 0.9);
  check('O‘rganish: 3 haydovchidan keyin marshrut u yerdan burilmaydi (2 tasida hali yo‘q)', same >= found * 0.8);
  check('O‘rganish: aytilganidek yurgani taniladi, adashmaydi', took >= found * 0.8 && falseTook <= 1 && silent === tried);
  const z = { t: now, p: [{ lat: 41.55, lng: 60.63 }, { lat: 41.5501, lng: 60.63 }, { lat: 41.5501, lng: 60.6302 }] }, three = { a: { ts: now, s: { q: z } }, b: { ts: now, s: { q: z } }, c: { ts: now, s: { q: z } } };
  check('O‘rganish: yo‘l tuzatilsa (boshqalar aytilganidek yursa), o‘zi bekor bo‘ladi', learnedTurns(three, 3, now)[0].on && !learnedTurns({ ...three, d: { ts: now, t: { q: now } }, e: { ts: now, t: { q: now } } }, 3, now)[0].on);
  check('O‘rganish: 30 kundan keyin unutiladi, admin hal qilgani chiqmaydi', !learnedTurns(three, 3, now + 31 * 86400_000).length && !learnedTurns(three, 3, now, () => true).length);
  // YOMG'IR SO'ROG'I
  const U = { lat: 41.55, lng: 60.63 }, far = { lat: 41.35, lng: 61.0 }, dry = { ts: now, temp: 8, code: 3, mm: 0 }, rainy = { ...dry, code: 61, mm: 1 }, au = { mud: 'auto' as const }, H1 = 3600_000;
  const says = (l: [string, number, number][], p = U) => saysOf(Object.fromEntries(l.map(([w, t, v]) => [w, addYog(undefined, v, p, now - t * H1)])), now);
  check('Yomg‘ir so‘rovi: bitta odamga ishonilmaydi, ikkitasi yetadi', !mudAtPlace(U, dry, au, says([['a', 1, 3]]), now) && !!mudAtPlace(U, dry, au, says([['a', 1, 3], ['b', 1.2, 4]]), now));
  check('Yomg‘ir so‘rovi: xizmat ham yog‘yapti desa, bittasi yetadi', !!mudAtPlace(U, rainy, au, says([['a', 0.5, 3]]), now));
  check('Yomg‘ir so‘rovi: ko‘pchilik «yo‘q» desa, loy yo‘q', !mudAtPlace(U, { ...dry, wet: now - H1 }, au, says([['a', 1, 0], ['b', 1.1, 0], ['c', 1.2, 0]]), now) && !mudAtPlace(U, dry, au, says([['a', 1, 3], ['b', 1, 3], ['c', 1, 0], ['d', 1, 0]]), now));
  const two = (t: number, v: number) => !!mudAtPlace(U, dry, au, says([['a', t, v], ['b', t, v]]), now);
  check('Yomg‘ir so‘rovi: kuchiga qarab: juda past — yo‘q, past — 12 soat, juda kuchli — 2 kun', !two(1, 1) && two(11, 2) && !two(13, 2) && two(23, 3) && !two(25, 3) && two(47, 5));
  const mm = mudMap(dry, au, says([['a', 1, 4], ['b', 1, 4]]), now);
  check('Yomg‘ir so‘rovi: faqat shu atrofda, boshqa tumanda yo‘l yopilmaydi', sinceAt(mm, U) > 0 && !sinceAt(mm, far) && mm.last > 0);
  check('So‘rash: ochiq havoda so‘ralmaydi, yomg‘ir ehtimolida so‘raladi, javob bergan qayta bezovta qilinmaydi', !askRain(U, dry, [], 'me', now) && askRain(U, { ...dry, may: 60 }, [], 'me', now) && askRain(U, rainy, [], 'me', now) && !askRain(U, rainy, says([['me', 1, 3]]), 'me', now) && askRain(U, rainy, says([['me', 1.6, 3]]), 'me', now));
  check('So‘rash: 6 kishi javob bersa, boshqalardan so‘ralmaydi', !askRain(U, rainy, says(['a', 'b', 'c', 'd', 'e', 'f'].map((x) => [x, 0.3, 2])), 'me', now));
  // YO'L BELGILARI
  {
    let n1 = 0, obey = 0, back1 = 0, sp = 0, slow = 0, sides = 0, shut = 0, shutOk = 0; let sd2 = 11; const rn = () => (sd2 = (sd2 * 48271) % 2147483647) / 2147483647;
    const sub = (w: LatLng[], a: number, b: number) => { const o = [placeOn(w, a)]; let d = 0; for (let i = 1; i < w.length; i++) { d += meters(w[i - 1], w[i]); if (d > a && d < b) o.push(w[i]); } o.push(placeOn(w, b)); return o; };
    const uses = (w: LatLng[], p: LatLng[]) => { const L = pathLength(p); let hit = 0; for (const k of [0.3, 0.5, 0.7]) { const q = placeOn(p, L * k), h = onPath(w, q); if (h.m < 3) { const a = placeOn(w, Math.max(0, h.done - 5)), b = placeOn(w, h.done + 5), c = placeOn(p, L * k + 5), d = placeOn(p, L * k - 5); if ((b.lat - a.lat) * (c.lat - d.lat) + (b.lng - a.lng) * (c.lng - d.lng) * 0.56 > 0) hit++; } } return hit >= 2; };
    for (let k = 0; k < 300 && n1 < 40; k++) {
      const a = { lat: 41.535 + rn() * 0.04, lng: 60.6 + rn() * 0.06 }, b = { lat: 41.535 + rn() * 0.04, lng: 60.6 + rn() * 0.06 }, r = findRoute(g, a, b); if (!r || r.meters < 2000) continue;
      const M = pathLength(r.road) / 2, seg = sub(r.road, M - 60, M + 60); if (Math.abs(meters(seg[0], seg[seg.length - 1]) - 120) > 4) continue;
      n1++;
      const one = patchGraph(g, [{ id: 'z', kind: 'one', pts: [...seg].reverse() }]), x = findRoute(one, a, b), y = findRoute(one, b, a);
      if (x && !uses(x.road, seg)) obey++; if (y) back1++;
      const v = patchGraph(g, [{ id: 'z', kind: 'speed', kmh: 10, pts: seg }]), z = findRoute(v, a, b)!; if (z.seconds > r.seconds + 1 || !uses(z.road, seg)) slow++; sp++;
      const c = findRoute(patchGraph(g, [{ id: 'z', kind: 'ban', pts: seg }]), a, b); shut++; if (c && !uses(c.road, seg)) shutOk++;
    }
    console.log({ n1, obey, back1, sp, slow, shut, shutOk });
    check('Belgi: bir tomonlama yo‘lga (kirish taqiqlangan) qarshi kirilmaydi, teskarisi ochiq', n1 > 25 && obey >= n1 * 0.95 && back1 === n1);
    check('Belgi: harakat taqiqlangan yo‘ldan yurilmaydi', shutOk >= shut * 0.95);
    check('Belgi: tezlik cheklovida vaqt uzayadi yoki boshqa yo‘l tanlanadi', slow >= sp * 0.9);
    // «Faqat shu tomonga», yo'l yopiq va ta'mir
    { let t1 = 0, good = 0, other = 0, keep = 0, cl = 0, clOk = 0, wk = 0, wkOk = 0;
      for (let k = 0; k < 600 && t1 < 40; k++) {
        const a = { lat: 41.535 + rn() * 0.04, lng: 60.6 + rn() * 0.06 }, b = { lat: 41.535 + rn() * 0.04, lng: 60.6 + rn() * 0.06 }, r = findRoute(g, a, b), c = r?.turns.find((q) => q.kind === 'left' || q.kind === 'right'); if (!r || !c || r.meters < 1200) continue;
        const J = r.road.findIndex((p) => meters(p, c) < 2), d = pathLength(r.road.slice(0, J + 1)); if (J < 1 || d < 80 || pathLength(r.road) - d < 80) continue;
        const ap = sub(r.road, d - 60, d - 0.5), turnPts = sub(r.road, d - 20, d + 45), dirs = c.kind === 'left' ? 'sr' : 'sl', same = c.kind === 'left' ? 'l' : 'r';
        t1++;
        const x = findRoute(patchGraph(g, [{ id: 'z', kind: 'must', dirs, pts: ap }]), a, b); if (x && !(uses(x.road, turnPts.slice(0, 2)) && uses(x.road, turnPts.slice(-2)) && onPath(x.road, placeOn(turnPts, 20)).m < 2 && x.meters === r.meters)) good++;
        const y = findRoute(patchGraph(g, [{ id: 'z', kind: 'must', dirs: same, pts: ap }]), a, b); if (y && Math.abs(y.meters - r.meters) < 5) keep++; if (y) other++;
      }
      const main: number[] = []; for (let u = 0; u < g.n; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.flag[e] & 1 && g.wt[e] > 0 && g.lat[u] > 41.53 && g.lat[u] < 41.58 && g.lng[u] > 60.58 && g.lng[u] < 60.68) { const q = { lat: g.lat[u], lng: g.lng[u] }, w = { lat: g.lat[g.tgt[e]], lng: g.lng[g.tgt[e]] }; if (meters(q, w) > 70 && meters(q, w) / g.wt[e] * 3.6 > 42) main.push(e); }
      for (let k = 0; k < 400 && cl < 25; k++) { // katta yo'lning bir qismi yopiladi: ikkala qatnov qismi ham
        const e = main[Math.floor(rn() * main.length)]; let u = 0; while (g.off[u + 1] <= e) u++; const B = { lat: g.lat[u], lng: g.lng[u] }, A = { lat: g.lat[g.tgt[e]], lng: g.lng[g.tgt[e]] }, seg = [placeOn([A, B], 15), placeOn([A, B], meters(A, B) - 15)], out = (p: LatLng, q: LatLng, m: number) => ({ lat: p.lat + ((p.lat - q.lat) / meters(p, q)) * m, lng: p.lng + ((p.lng - q.lng) / meters(p, q)) * m });
        const a = out(A, B, 700), b = out(B, A, 700), r = findRoute(g, a, b), q = findRoute(g, b, a); if (!r || !q || !uses(r.road, seg)) continue; cl++;
        const G = patchGraph(g, [{ id: 'z', kind: 'ban', closed: true, pts: seg }]), x = findRoute(G, a, b), y = findRoute(G, b, a), mid = placeOn(seg, pathLength(seg) / 2);
        if (x && y && !uses(x.road, seg) && (onPath(q.road, mid).m > 32 || onPath(y.road, mid).m > 32 || onPath(y.road, mid).m < 0)) clOk++;
        const W = findRoute(patchGraph(g, [{ id: 'z', kind: 'works', pts: seg }]), a, b); wk++; if (W && (W.seconds > r.seconds + 1 || !uses(W.road, seg))) wkOk++;
      }
      console.log({ t1, good, keep, other, main: main.length, cl, clOk, wk, wkOk });
      check('Belgi: «faqat shu tomonga» boshqa tomonga burdirmaydi, ruxsat etilgan burilish esa qoladi', t1 > 20 && good >= t1 * 0.9 && keep >= t1 * 0.85 && other >= t1 * 0.95);
      check('Belgi: katta yo‘l yopilsa, ikkala qatnov qismi ham yopiladi', cl > 10 && clOk >= cl * 0.8);
      check('Belgi: ta’mirdagi yo‘l sekinroq hisoblanadi yoki chetlab o‘tiladi', wkOk >= wk * 0.9); }
    // Qayrilish joyi, to'siq, ikki tomonlama, asosiy yo'l, turar joy, temir yo'l
    { let u1 = 0, uOk = 0, d1 = 0, dOk = 0, c1 = 0, cOk = 0, w1 = 0, wOk = 0, o1 = 0, oOk = 0, l1 = 0, lOk = 0, r1 = 0, rOk = 0;
      for (let k = 0; k < 500 && u1 < 40; k++) {
        const a = { lat: 41.535 + rn() * 0.04, lng: 60.6 + rn() * 0.06 }, b = { lat: 41.535 + rn() * 0.04, lng: 60.6 + rn() * 0.06 }, r = findRoute(g, a, b); if (!r || r.meters < 1800) continue;
        const M = pathLength(r.road) / 2, mid = placeOn(r.road, M), ahead = placeOn(r.road, M + 20), behind = placeOn(r.road, M - 250), h = (Math.atan2((ahead.lng - mid.lng) * 0.75, ahead.lat - mid.lat) * 180) / Math.PI, seg = sub(r.road, M - 60, M + 60);
        u1++;
        const from = placeOn(r.road, M - 150), was = findRoute(g, from, behind, false, h), now2 = findRoute(patchGraph(g, [{ id: 'z', kind: 'uturn', pts: [mid] }]), from, behind, false, h); if (was && now2) { if (now2.meters <= was.meters * 1.1 + 5 || onPath(now2.road, mid).m < 25) uOk++; if (now2.meters < was.meters - 100) d1++; }
        const C = findRoute(patchGraph(g, [{ id: 'z', kind: 'cut', pts: [mid] }]), a, b); c1++; if (C && onPath(C.road, mid).m > 1.5) cOk++;
        const P2 = patchGraph(g, [{ id: 'z', kind: 'living', pts: seg }]), L = findRoute(P2, a, b); l1++; if (L && (L.seconds > r.seconds + 1 || !uses(L.road, seg))) lOk++;
        const T = findRoute(patchGraph(g, [{ id: 'z', kind: 'info', s: 'rail', pts: [mid] }]), a, b); r1++; if (T && (T.seconds > r.seconds + 40 || onPath(T.road, mid).m > 5)) rOk++;
        const s = findRoute(g, a, b, true)!, sm = placeOn(s.road, pathLength(s.road) / 2); if (onPath(r.road, sm).m > 60) { w1++; const q = findRoute(patchGraph(g, [{ id: 'z', kind: 'prior', pts: s.road }]), a, b); if (q && onPath(q.road, sm).m < 5) wOk++; }
      }
      const ones: number[] = []; for (let u = 0; u < g.n; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) if (g.flag[e] & 1 && meters({ lat: g.lat[u], lng: g.lng[u] }, { lat: g.lat[g.tgt[e]], lng: g.lng[g.tgt[e]] }) > 90) ones.push(e);
      for (let k = 0; k < 40; k++) { const e = ones[Math.floor(rn() * ones.length)]; let u = 0; while (g.off[u + 1] <= e) u++; const A = { lat: g.lat[u], lng: g.lng[u] }, B = { lat: g.lat[g.tgt[e]], lng: g.lng[g.tgt[e]] }, p = placeOn([A, B], 15), q = placeOn([A, B], meters(A, B) - 15); o1++; const x = findRoute(patchGraph(g, [{ id: 'z', kind: 'two', pts: [A, B] }]), p, q); if (x && x.meters < meters(p, q) * 1.1 + 5) oOk++; }
      console.log({ u1, uOk, qisqardi: d1, c1, cOk, l1, lOk, r1, rOk, w1, wOk, o1, oOk }); void dOk;
      check('Belgi: qayrilish joyida orqaga burilinadi, yo‘l qisqaradi', uOk >= u1 * 0.9 && d1 >= 3);
      check('Belgi: to‘siq qo‘yilgan joydan o‘tilmaydi', cOk >= c1 * 0.95);
      check('Belgi: turar joy va temir yo‘l vaqtni uzaytiradi yoki chetlab o‘tiladi', lOk >= l1 * 0.9 && rOk >= r1 * 0.9);
      check('Belgi: asosiy yo‘l afzal bo‘ladi', w1 > 3 && wOk >= w1 * 0.4);
      check('Belgi: ikki tomonlama yo‘lda qarshi tomonga ham yuriladi', oOk >= o1 * 0.95);
      let t3 = 0, a3 = 0, both3 = 0; for (let k = 0; k < 300 && t3 < 60; k++) { const r = findRoute(g, { lat: 41.535 + rn() * 0.04, lng: 60.6 + rn() * 0.06 }, { lat: 41.535 + rn() * 0.04, lng: 60.6 + rn() * 0.06 }), c = r?.turns.find((q) => q.kind === 'left' || q.kind === 'right'); if (!c) continue; t3++; const x = armsAt(g, { lat: c.lat + 5e-5, lng: c.lng }, 60); if (x && x.arms.length >= 3 && x.arms.length <= 6) a3++; if (x && x.arms.filter((q) => q.into).length >= 2 && x.arms.filter((q) => q.out).length >= 2) both3++; }
      console.log({ t3, a3, both3 }); check('Belgi: chorraha bosilsa, unga kiradigan ko‘chalar topiladi', a3 >= t3 * 0.9 && both3 >= t3 * 0.9); }
    // Uzun qishloq ko'chasi: o'rtasidan ikkala tomonga ham to'g'ri chiqiladi, narigi uchigacha borib qaytilmaydi
    let long = 0, straight = 0;
    for (let u = 0; u < g.n && long < 60; u++) for (let e = g.off[u]; e < g.off[u + 1]; e++) { const v = g.tgt[e], A = { lat: g.lat[u], lng: g.lng[u] }, B = { lat: g.lat[v], lng: g.lng[v] }, L = meters(A, B); if (L < 900 || u > v || g.flag[e] & 5) continue; const at = (k: number) => ({ lat: A.lat + (B.lat - A.lat) * k, lng: A.lng + (B.lng - A.lng) * k }); const x = findRoute(g, at(0.3), at(0.1)), y = findRoute(g, at(0.7), at(0.9)); long++; if (x && y && x.meters < L * 0.25 && y.meters < L * 0.25) straight++; }
    console.log({ uzun: long, togri: straight }); check('Uzun qishloq ko‘chasida ikkala tomonga ham to‘g‘ri chiqiladi', long > 0 && straight >= long * 0.95);
    const P = (la: number, ln: number) => ({ lat: 41.55 + la / 1e4, lng: 60.63 + ln / 1e4 });
    check('Belgi: chap, o‘ng va to‘g‘ri to‘g‘ri aniqlanadi', turnSide([P(0, 0), P(5, 0), P(5, -6)]) === 'left' && turnSide([P(0, 0), P(5, 0), P(5, 6)]) === 'right' && turnSide([P(0, 0), P(5, 0), P(10, 0)]) === 'fwd');
    const S = signsOf([{ id: 'a', kind: 'one', pts: [P(0, 0), P(0, 20)] }, { id: 'b', kind: 'noback', pts: [P(0, 0)] }, { id: 'c', kind: 'noturn', soft: true, pts: [P(0, 0), P(5, 0), P(5, 6)] }, { id: 'd', kind: 'mud', pts: [P(0, 0), P(5, 0)] }]);
    check('Belgi: o‘rganilgan va tuproq yo‘l belgi bo‘lib chiqmaydi', S.map((q) => q.n).join() === 'one,in,back' && Math.round(S[0].rot!) === 90); void sides;
  }
  // BEKOR QILISH
  const P = pulOf({ on: true, pct: { yengil: { on: true, n: 10, day: false } } }), o = { id: 'o1', price: 15000, lineId: undefined, comfort: false }, d1 = dropRows({}, P, 'yengil', o, now);
  check('Bekor qilish: safar foizining o‘zi, bir marta', d1.length === 1 && d1[0][1].n === -1500 && !dropRows({ xo1: d1[0][1] }, P, 'yengil', o, now).length);
  const D = pulOf({ on: true }), dd = dropRows({}, D, 'yengil', o, now);
  check('Bekor qilish: kunlik tarifda o‘sha kunlik to‘lov, keyin qayta olinmaydi', dd.length === 1 && dd[0][1].n === -2000 && !dropRows({ [dd[0][0]]: dd[0][1] }, D, 'yengil', o, now).length);
  check('Bekor qilish: hisob o‘chiq bo‘lsa, pul olinmaydi', !dropRows({}, pulOf({}), 'yengil', o, now).length);
}

console.log(`\nHammasi to‘g‘ri: ${ok} ta tekshiruv.`);
// (qo'shimcha) sinov harakati marshrut bo'ylab oldinga siljiydi
