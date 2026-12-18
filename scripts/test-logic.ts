import { canServe, nextOfferTarget, nextTarget, yengilPrice, damasPrice, commission } from '../src/live/dispatch';
import type { DriverPresence, Order, OrderView } from '../src/live/types';

let ok = 0;
const check = (name: string, c: boolean) => { if (!c) { console.error('XATO: ' + name); process.exit(1); } ok++; console.log('✓ ' + name); };
const now = 1_000_000;
const drv = (id: string, lat: number, extra: Partial<DriverPresence> = {}): DriverPresence =>
  ({ id, name: id, vehicle: 'damas', plate: '', capacity: 6, free: 6, dir: 'toCity', lat, lng: 60.7, online: true, ts: now, ...extra });
const order: Order = { id: 'o1', pid: 'p', pname: 'Ali', vehicle: 'damas', seats: 3, dir: 'toCity', pickup: { lat: 41.5, lng: 60.7, label: '' }, drop: { lat: 41.55, lng: 60.63, label: '' }, km: 10, price: 24000, status: 'open', ts: now };

const A = drv('A', 41.501), B = drv('B', 41.52), C = drv('C', 41.505, { free: 2 }), D = drv('D', 41.5001, { dir: 'toMahalla' }), E = drv('E', 41.5002, { vehicle: 'yengil' });
const all = [B, A, C, D, E];
check('Eng yaqin mos Damasga birinchi taklif (A)', nextOfferTarget(order, all, [], now)?.id === 'A');
check('A rad etsa — keyingi yaqin (B)', nextOfferTarget(order, all, ['A'], now)?.id === 'B');
check('Hamma rad etsa — hech kim (buyurtma ochiq qoladi)', nextOfferTarget(order, all, ['A', 'B'], now) === null);
check('Joyi yetmagan Damas tanlanmaydi (C: 2 bo‘sh, 3 kishi)', !canServe(C, order));
check('Teskari yo‘nalishdagi Damas tanlanmaydi (D)', !canServe(D, order));
check('Yengil avto Damas buyurtmasini olmaydi (E)', !canServe(E, order));
check('Offline/eskirgan haydovchi tanlanmaydi', nextOfferTarget(order, [drv('X', 41.5, { ts: now - 60_000 })], [], now) === null);

const v = (id: string, state: OrderView['state'], ts: number): OrderView => ({ ...order, id, state, declined: [], assign: { orderId: id, driverId: 'A', driverName: 'A', plate: '', vehicle: 'damas', status: 'taken', ts } });
check('Avval olinmagan yo‘lovchiga boradi', nextTarget([v('r', 'riding', 1), v('t', 'taken', 2)])?.order.id === 't');
check('Hammasi mashinada bo‘lsa — manzilga', nextTarget([v('r', 'riding', 1)])?.kind === 'drop');
check('Yengil narx: minimaldan kam emas', yengilPrice(1000, 2500, 10000) === 10000);
check('Yengil narx: 12,5 km × 2500 = 31 500', yengilPrice(12500, 2500, 10000) === 31500);
check('Damas: 3 kishi × 8000 = 24 000', damasPrice(3, 8000) === 24000);
check('Komissiya 5% × 40 000 = 2 000', commission(40000, 5) === 2000);
console.log(`\nHammasi to‘g‘ri: ${ok} ta tekshiruv.`);
// (qo'shimcha) sinov harakati marshrut bo'ylab oldinga siljiydi
