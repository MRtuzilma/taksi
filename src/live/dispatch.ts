// BUYURTMANI HAYDOVCHILARGA TARQATISH QOIDALARI
// Bu funksiyalar "toza": internet yoki xaritaga bog'liq emas, shuning uchun test bilan tekshiriladi.
import { meters } from './geo';
import type { Assign, DriverPresence, Order, OrderView, TripStatus } from './types';

/** Haydovchi hozir ishlayaptimi (oxirgi 45 soniyada xabar bergan va online). */
export function isLive(d: DriverPresence, now: number): boolean {
  return d.online && now - d.ts < 45_000;
}

/** Shu buyurtmani shu haydovchi ola oladimi: tur, yo'nalish (Damas), bo'sh o'rin. */
export function canServe(d: DriverPresence, o: Order): boolean {
  if (d.vehicle !== o.vehicle) return false;
  if (o.vehicle === 'damas' && d.dir && o.dir && d.dir !== o.dir) return false;
  // Damas o'z tumani yo'lovchilarini oladi (Xonqa Damasi — Xonqa tumani yo'lovchisini)
  if (o.vehicle === 'damas' && d.districtId && o.districtId && d.districtId !== o.districtId) return false;
  return d.free >= o.seats;
}

/**
 * Navbatdagi taklif kimga borishini aniqlaydi.
 * Qoida: eng yaqin mos haydovchiga; u rad etsa yoki vaqt tugasa — keyingi eng yaqiniga.
 * Hamma rad etgan bo'lsa — null (buyurtma ochiq qoladi, Damaslar xaritada ko'rishda davom etadi).
 */
export function nextOfferTarget(o: Order, drivers: DriverPresence[], declined: string[], now: number): DriverPresence | null {
  const cands = drivers
    .filter((d) => isLive(d, now) && canServe(d, o) && !declined.includes(d.id))
    .sort((a, b) => meters(a, o.pickup) - meters(b, o.pickup));
  return cands[0] ?? null;
}

/** Haydovchidagi faol yo'lovchilar bo'yicha band o'rinlar. */
export function seatsInUse(driverId: string, orders: OrderView[]): number {
  return orders
    .filter((o) => o.assign?.driverId === driverId && (o.state === 'taken' || o.state === 'arrived' || o.state === 'riding'))
    .reduce((s, o) => s + o.seats, 0);
}

/**
 * Haydovchi navbatdagi qayerga borishi kerak:
 * avval hali olinmagan yo'lovchilar (qabul qilingan tartibda), keyin mashinadagilarning manzili.
 */
export function nextTarget(myJobs: OrderView[]): { order: OrderView; kind: 'pickup' | 'drop' } | null {
  const byTime = [...myJobs].sort((a, b) => (a.assign?.ts ?? 0) - (b.assign?.ts ?? 0));
  const p = byTime.find((o) => o.state === 'taken');
  if (p) return { order: p, kind: 'pickup' };
  const r = byTime.find((o) => o.state === 'riding');
  if (r) return { order: r, kind: 'drop' };
  return null;
}

/** Buyurtma, taklif, olish va rad etishlardan yagona ko'rinish yasaydi. */
export function mergeOrder(o: Order, assign: Assign | undefined, offer: OrderView['offer'], declined: string[]): OrderView {
  let state: OrderView['state'] = 'waiting';
  if (o.status === 'cancelled') state = 'cancelled';
  else if (assign) state = assign.status as TripStatus;
  return { ...o, state, assign, offer, declined };
}

export function damasPrice(seats: number, perSeat: number): number {
  return seats * perSeat;
}
export function yengilPrice(roadMeters: number, perKm: number, min: number): number {
  return Math.ceil(Math.max(min, (roadMeters / 1000) * perKm) / 500) * 500;
}
export function commission(price: number, pct: number): number {
  return Math.round((price * pct) / 100);
}
