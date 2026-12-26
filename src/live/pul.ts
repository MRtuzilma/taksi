// HISOB: haydovchi balansi, kunlik to'lov va yo'lovchi cashbacki.
// Har bir o'zgarish alohida yozuv bo'lib turadi (ROOT/pul/<kimniki>/<yozuvId>), balans esa ularning yig'indisi.
// Yozuv raqami safar yoki kundan yasaladi: ikki telefon bir vaqtda yozsa ham pul ikki marta qo'shilmaydi.
import type { Money, OrderView, Pul, Tier, VehicleType } from './types';

export const PUL0: Pul = { on: false, cash: false, fee: { damas: 5000, birga: 3000, butun: 2000, komfort: 4000 }, bonus: 1000 };
/** Sozlama hali yozilmagan bo'lsa ham to'liq qiymatlar. Cashback haydovchi hisobisiz ishlamaydi: pul o'sha yerga tushadi */
export function pulOf(p?: Partial<Pul>): Pul {
  return { ...PUL0, ...p, cash: !!p?.on && !!p?.cash, fee: { ...PUL0.fee, ...p?.fee } };
}
const DRIVER = ['top', 'day', 'cash'];
type Wallet = Record<string, Money> | undefined;
const total = (w: Wallet, mine: boolean) => Object.values(w ?? {}).reduce((a, m) => (DRIVER.includes(m.k) === mine ? a + m.n : a), 0);
/** Haydovchi balansi (qarz bo'lsa manfiy) */
export const balance = (w: Wallet) => total(w, true);
/** Yo'lovchi cashbacki */
export const cashback = (w: Wallet) => Math.max(0, total(w, false));

export const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
/** Haydovchi shu safarda qaysi tarifdan foydalandi */
export const tierOf = (v: VehicleType | undefined, o: Pick<OrderView, 'lineId' | 'comfort'>): Tier => (v === 'damas' ? 'damas' : o.comfort ? 'komfort' : o.lineId ? 'birga' : 'butun');
export const TIER_NAME: Record<Tier, string> = { damas: 'Damas', birga: 'Yo‘nalish (Birga)', butun: 'Butun mashina', komfort: 'Komfort' };

type Row = [id: string, m: Money];
/** Kunlik to'lov: har tarif uchun kuniga bir marta, birinchi safar tugaganda */
export function dayFees(w: Wallet, p: Pul, tiers: Tier[], now: number): Row[] {
  if (!p.on) return [];
  return [...new Set(tiers)].filter((t) => p.fee[t] > 0 && !w?.[`k${dayKey(now)}-${t}`]).map((t) => [`k${dayKey(now)}-${t}`, { n: -p.fee[t], k: 'day', ts: now, t }]);
}
/** Safar uchun cashback */
export const bonusRow = (w: Wallet, p: Pul, orderId: string, now: number): Row | null => (p.cash && p.bonus > 0 && !w?.[`b${orderId}`] ? [`b${orderId}`, { n: p.bonus, k: 'bonus', ts: now }] : null);
/** Haydovchi olgandan keyin bekor qilsa, bitta safarning cashbacki qaytadi (borida, qarzga kirmaydi) */
export function fineRow(w: Wallet, p: Pul, o: Pick<OrderView, 'id' | 'state'>, now: number): Row | null {
  const n = Math.min(p.bonus, cashback(w));
  return p.cash && n > 0 && (o.state === 'taken' || o.state === 'arrived') && !w?.[`f${o.id}`] ? [`f${o.id}`, { n: -n, k: 'fine', ts: now }] : null;
}
/** Yo'l haqi to'liq yetsagina cashbackdan to'lanadi */
export const canPay = (w: Wallet, p: Pul, o: Pick<OrderView, 'id' | 'price'>) => p.cash && o.price > 0 && !w?.[`s${o.id}`] && cashback(w) >= o.price;

/** Admin qidiruvi: telefonning oxirgi 4 raqami, avtomobil raqami yoki ism */
export function findDriver<T extends { name: string; plate: string; p4?: string }>(l: T[], q: string): T[] {
  const s = q.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  if (!s) return l;
  return l.filter((d) => (/^\d{4}$/.test(s) && d.p4 === s) || d.plate.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(s) || d.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(s));
}
export const signed = (n: number, som: (n: number) => string) => (n > 0 ? '+' : n < 0 ? '−' : '') + som(Math.abs(n));
export const MONEY_NAME: Record<Money['k'], string> = { top: 'Admin to‘ldirdi', day: 'Kunlik to‘lov', cash: 'Yo‘lovchi cashbackdan to‘ladi', bonus: 'Safar uchun cashback', spend: 'Yo‘l haqi to‘landi', fine: 'Buyurtma bekor qilindi' };
