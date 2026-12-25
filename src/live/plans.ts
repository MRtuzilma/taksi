// REJALI REYSLAR: joylar kimga tegishi. Hamma telefonda natija bir xil chiqadi: oldin yozilgan oldin oladi.
import { giveSeats } from './dispatch';
import type { Booking, Plan } from './types';

export interface SeatedBooking extends Booking { seats: number[]; wanted: number }

export function planSeats(plan: Plan, bookings: Booking[]): { list: SeatedBooking[]; taken: number[]; free: number } {
  const taken = [...(plan.block ?? [])];
  const list = [...bookings].sort((a, b) => a.ts - b.ts || (a.pid < b.pid ? -1 : 1)).map((b) => {
    const seats = giveSeats(b.seatIds, b.seatIds.length, taken, plan.capacity);
    taken.push(...seats);
    return { ...b, seats, wanted: b.seatIds.length };
  });
  return { list, taken: [...new Set(taken)].sort((a, b) => a - b), free: Math.max(0, plan.capacity - new Set(taken).size) };
}
/** Ketish vaqtidan 30 daqiqa o'tgan reja ko'rsatilmaydi. */
export const planAlive = (p: Plan, now: number) => p.at > now - 30 * 60_000;

const z = (n: number) => String(n).padStart(2, '0');
export function whenText(ts: number, now = Date.now()): string {
  const d = new Date(ts), t = `${z(d.getHours())}:${z(d.getMinutes())}`;
  const day = (x: number) => new Date(new Date(x).setHours(0, 0, 0, 0)).getTime();
  const n = Math.round((day(ts) - day(now)) / 86400_000);
  return n === 0 ? `Bugun, ${t}` : n === 1 ? `Ertaga, ${t}` : `${z(d.getDate())}.${z(d.getMonth() + 1)}, ${t}`;
}

/** ODATIY VAQT: oxirgi 30 kunda shu yo'nalishda, shu tomonga, shu soatlarda (45 daqiqa farq bilan) kamida ikki marta ketgan */
export function usual(rides: { lineId?: string; dir?: string; on?: number; ts: number }[], p: Pick<Plan, 'lineId' | 'dir' | 'at'>, now = Date.now()): boolean {
  const min = (t: number) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
  return rides.filter((r) => { const t = r.on ?? r.ts, x = Math.abs(min(t) - min(p.at)); return r.lineId === p.lineId && r.dir === p.dir && now - t < 30 * 86400_000 && Math.min(x, 1440 - x) <= 45; }).length >= 2;
}
