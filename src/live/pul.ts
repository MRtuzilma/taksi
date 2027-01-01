// HISOB: haydovchi balansi, kunlik to'lov va yo'lovchi cashbacki.
// Har bir o'zgarish alohida yozuv bo'lib turadi (ROOT/pul/<kimniki>/<yozuvId>), balans esa ularning yig'indisi.
// Yozuv raqami safar yoki kundan yasaladi: ikki telefon bir vaqtda yozsa ham pul ikki marta qo'shilmaydi.
import type { Invite, Money, OrderView, Pct, Pul, Tier, VehicleType } from './types';

export const PUL0: Pul = { on: false, cash: false, fee: { damas: 5000, birga: 3000, butun: 2000, komfort: 4000 }, bonus: 1000, ref: 5000, gift: 0 };
/** Admin sozlamasi to'liq ko'rinishda. Oldingi bitta umumiy tugma (cash) uchala yangi tugmaga o'tadi */
export function pulRaw(p?: Partial<Pul>): Pul & { cbTrip: boolean; cbRef: boolean; cbPay: boolean } {
  const old = !!p?.cash;
  return { ...PUL0, ...p, fee: { ...PUL0.fee, ...p?.fee }, cbTrip: p?.cbTrip ?? old, cbRef: p?.cbRef ?? old, cbPay: p?.cbPay ?? old };
}
/** Ilovada amal qiladigani: o'chirilgan turining summasi 0, shuning uchun hech qayerda ko'rinmaydi va berilmaydi */
export function pulOf(p?: Partial<Pul>): Pul {
  const r = pulRaw(p), bonus = r.cbTrip ? r.bonus : 0, ref = r.cbRef ? r.ref : 0;
  return { ...r, bonus, ref, cash: bonus > 0 || ref > 0 };
}
/** Cashback bo'limi ko'rinadimi: yig'ilyapti yoki yig'ilganini ishlatsa bo'ladi */
export const cashSeen = (p: Pul, have: number) => p.cash || (have > 0 && p.on && !!p.cbPay);
// Hisob egasi yo haydovchi, yo yo'lovchi: do'st cashbacki (ref) qaysi birida bo'lsa, o'shaniki
const NOT_DRIVER = ['bonus', 'spend', 'fine'], NOT_PASS = ['top', 'day', 'cash', 'gift', 'pct'];
type Row = [id: string, m: Money];
type Wallet = Record<string, Money> | undefined;
const total = (w: Wallet, mine: boolean) => Object.values(w ?? {}).reduce((a, m) => ((mine ? NOT_DRIVER : NOT_PASS).includes(m.k) ? a : a + m.n), 0);
/** Haydovchi balansi (qarz bo'lsa manfiy) */
export const balance = (w: Wallet) => total(w, true);
/** Yo'lovchi cashbacki */
export const cashback = (w: Wallet) => Math.max(0, total(w, false));

/** Do'st chaqirib yig'gani */
export const refSum = (w: Wallet) => Object.values(w ?? {}).reduce((a, m) => (m.k === 'ref' ? a + m.n : a), 0);
/** Haydovchining cashbacki: yig'gani, o'yin chiptasiga ishlatgani ayirilib */
export const driverCash = (w: Wallet) => Object.values(w ?? {}).reduce((a, m) => (m.k === 'ref' || m.k === 'game' ? a + m.n : a), 0);
/** Foydalanuvchi qachon ro'yxatdan o'tgani: raqami ichida vaqti bor (newId) */
export const bornAt = (id: string) => parseInt(id.slice(1, -5), 36) || 0;
/** Yangi haydovchiga boshlang'ich summa: raqami yangi va qoida yoqilgandan keyin kirgan bo'lsa, bir marta */
export const giftRow = (w: Wallet, p: Pul, id: string, fresh: boolean, now: number): Row | null => (p.on && p.gift > 0 && !!p.giftAt && fresh && bornAt(id) > p.giftAt - 60_000 && !w?.start ? ['start', { n: p.gift, k: 'gift', ts: now }] : null);
/** DO'ST CHAQIRISH: do'stning birinchi safari tugaganda ikkalasiga ham. Chaqirganda yozuv bo'lsa, qayta berilmaydi */
export function refRows(byWallet: Wallet, p: Pul, inv: Invite | undefined, tag: string, friend: string, now: number): [who: string, row: Row][] {
  if (!p.cash || p.ref <= 0 || !inv || inv.no || inv.by === friend || byWallet?.[`r${tag}`]) return [];
  const m: Money = { n: p.ref, k: 'ref', ts: now };
  return [[inv.by, [`r${tag}`, m]], [friend, ['rf', m]]];
}
/** Admin yozgan havola: https yetishmasa qo'shiladi, xato bo'lsa null */
export function cleanLink(s: string): string | null {
  const t = s.trim(); if (!t || /\s/.test(t)) return null;
  try { const u = new URL(/^[a-z]+:/i.test(t) ? t : 'https://' + t); return u.protocol === 'https:' && /\.[a-z]{2,}$/i.test(u.hostname) ? u.href : null; } catch { return null; }
}
/** Shaxsiy havola: kim chaqirgani ichida ketadi */
export function inviteUrl(base: string, me: string): string { const u = new URL(base); u.searchParams.set('do', me); return u.href; }
/** Do'kon sahifasi: faqat rasmiy manzil. Play Market havolasiga kim chaqirgani ham qo'shiladi */
export const cleanStore = (s: string, k: 'play' | 'appstore') => { const u = cleanLink(s); return u && new URL(u).hostname === (k === 'play' ? 'play.google.com' : 'apps.apple.com') ? u : null; };
export function storeUrl(u: string, k: 'play' | 'appstore', by?: string | null): string { const x = new URL(u); if (k === 'play' && by) x.searchParams.set('referrer', `do=${by}`); return x.href; }
/** RAQAM BILAN TAKLIF: shuncha kun kuchda, chaqirgan odam kuniga ko'pi bilan shuncha raqam yozadi */
export const INV_DAYS = 30, INV_MAX = 20;
/** Telegram havola rasmini manziliga qarab eslab qoladi: reklama rasmi almashsa, shu son ham, `index.html`dagi fayl nomi ham o'zgartiriladi */
const AD_VER = '2';
/** Telegramga ketadigan reklama havolasi: kim yuborgani yozilmaydi */
export function adUrl(base: string): string { const u = new URL(base); u.searchParams.set('kanal', 'tg'); u.searchParams.set('r', AD_VER); return u.href; }
export const invLive = (x: Invite | undefined, now: number) => !!x && now - x.ts < INV_DAYS * 86400_000;
/** Kim chaqirgan: raqami bilan yozilgani havoladan ustun (do'kon orqali kelsa, havola yo'qoladi) */
export const inviterOf = (byPhone: Invite | undefined, byLink: string | null | undefined, now: number) => (invLive(byPhone, now) ? byPhone!.by : byLink || null);
/** Telefon belgisi: raqam oldin ro'yxatdan o'tganmi. Atayin qisqa (24 bit): serverda turganidan raqamni bilib bo'lmaydi */
export async function phoneTag(phone?: string): Promise<string | null> {
  if (!phone || !globalThis.crypto?.subtle) return null;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('shaharga|' + phone)));
  return [...h.slice(0, 3)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
/** Haydovchi shu safarda qaysi tarifdan foydalandi */
export const tierOf = (v: VehicleType | undefined, o: Pick<OrderView, 'lineId' | 'comfort'>): Tier => (v === 'damas' ? 'damas' : o.comfort ? 'komfort' : o.lineId ? 'birga' : 'butun');
export const TIER_NAME: Record<Tier, string> = { damas: 'Damas', birga: 'Yo‘nalish (Birga)', butun: 'Butun mashina', komfort: 'Komfort' };

/** Mashina turining foizli tarifi. Yandex Go va inDrive kabi: har tugagan safar narxidan. Boshida o'chiq, 10% */
export const pctOf = (p: Pul, v: VehicleType | undefined): Pct => ({ on: false, n: 10, day: false, ...p.pct?.[v === 'damas' ? 'damas' : 'yengil'] });
/** Shu mashinadan kunlik summa olinadimi: foiz yoqilgan bo'lsa, admin «ikkalasi ham» demaguncha olinmaydi */
export const dailyOn = (p: Pul, v: VehicleType | undefined) => { const x = pctOf(p, v); return !x.on || x.day; };
export const pctSum = (price: number, n: number) => Math.round((price * n) / 100);
/** Foiz: safar tugaganda, har safardan bir marta */
export function pctRow(w: Wallet, p: Pul, v: VehicleType | undefined, o: Pick<OrderView, 'id' | 'price'>, now: number): Row | null {
  const x = pctOf(p, v), n = pctSum(o.price, x.n);
  return p.on && x.on && n > 0 && !w?.[`p${o.id}`] ? [`p${o.id}`, { n: -n, k: 'pct', ts: now, p: x.n }] : null;
}
/** Kunlik to'lov: har tarif uchun kuniga bir marta, birinchi safar tugaganda */
export function dayFees(w: Wallet, p: Pul, tiers: Tier[], now: number): Row[] {
  if (!p.on) return [];
  return [...new Set(tiers)].filter((t) => p.fee[t] > 0 && dailyOn(p, t === 'damas' ? 'damas' : 'yengil') && !w?.[`k${dayKey(now)}-${t}`]).map((t) => [`k${dayKey(now)}-${t}`, { n: -p.fee[t], k: 'day', ts: now, t }]);
}
/** HAYDOVCHI OLGAN BUYURTMASINI BEKOR QILSA: safar tugaganda olinadigan summaning o'zi (foiz va bugun hali olinmagan kunlik to'lov) */
export function dropRows(w: Wallet, p: Pul, v: VehicleType | undefined, o: Pick<OrderView, 'id' | 'price' | 'lineId' | 'comfort'>, now: number): Row[] {
  const r = pctRow(w, p, v, o, now);
  return [...(r && !w?.[`x${o.id}`] ? [[`x${o.id}`, { ...r[1], c: 1 }] as Row] : []), ...dayFees(w, p, [tierOf(v, o)], now).map(([k, m]): Row => [k, { ...m, c: 1 }])];
}
/** Safar uchun cashback */
export const bonusRow = (w: Wallet, p: Pul, orderId: string, now: number): Row | null => (p.cash && p.bonus > 0 && !w?.[`b${orderId}`] ? [`b${orderId}`, { n: p.bonus, k: 'bonus', ts: now }] : null);
/** Haydovchi olgandan keyin bekor qilsa, bitta safarning cashbacki qaytadi (borida, qarzga kirmaydi) */
export function fineRow(w: Wallet, p: Pul, o: Pick<OrderView, 'id' | 'state'>, now: number): Row | null {
  const n = Math.min(p.bonus, cashback(w));
  return p.cash && n > 0 && (o.state === 'taken' || o.state === 'arrived') && !w?.[`f${o.id}`] ? [`f${o.id}`, { n: -n, k: 'fine', ts: now }] : null;
}
/** Yo'l haqi to'liq yetsagina cashbackdan to'lanadi */
export const canPay = (w: Wallet, p: Pul, o: Pick<OrderView, 'id' | 'price'>) => p.on && !!p.cbPay && o.price > 0 && !w?.[`s${o.id}`] && cashback(w) >= o.price;

/** ADMIN HISOBOTI: haydovchilar va yo'lovchilar alohida. from — shu vaqtdan beri */
export interface CashStat { joined: number; called: number; ref: number; bonus: number; fine: number; spend: number; game: number; got: number; have: number }
export function cashStats(all: Record<string, Record<string, Money>>, isDriver: (id: string) => boolean, from: number): { drivers: CashStat; riders: CashStat } {
  const z = (): CashStat => ({ joined: 0, called: 0, ref: 0, bonus: 0, fine: 0, spend: 0, game: 0, got: 0, have: 0 }), out = { drivers: z(), riders: z() };
  for (const [id, w] of Object.entries(all)) {
    const drv = isDriver(id), s = drv ? out.drivers : out.riders;
    s.have += drv ? driverCash(w) : cashback(w);
    for (const [k, m] of Object.entries(w)) {
      if (m.ts < from) continue;
      if (m.k === 'ref') { s.ref += m.n; if (k === 'rf') s.joined++; else s.called++; }
      else if (m.k === 'bonus') s.bonus += m.n;
      else if (m.k === 'fine') s.fine -= m.n;
      else if (m.k === 'spend') s.spend -= m.n;
      else if (m.k === 'game') s.game -= m.n;
      else if (m.k === 'cash') s.got += m.n;
    }
  }
  return out;
}

/** Admin qidiruvi: telefonning oxirgi 4 raqami, avtomobil raqami yoki ism */
export function findDriver<T extends { name: string; plate: string; p4?: string }>(l: T[], q: string): T[] {
  const s = q.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  if (!s) return l;
  return l.filter((d) => (/^\d{4}$/.test(s) && d.p4 === s) || d.plate.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(s) || d.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(s));
}
export const signed = (n: number, som: (n: number) => string) => (n > 0 ? '+' : n < 0 ? '−' : '') + som(Math.abs(n));
export const MONEY_NAME: Record<Money['k'], string> = { top: 'Admin to‘ldirdi', day: 'Kunlik tarif', pct: 'Safardan foiz', cash: 'Yo‘lovchi cashbackdan to‘ladi', bonus: 'Safar uchun cashback', spend: 'Yo‘l haqi to‘landi', fine: 'Buyurtma bekor qilindi', ref: 'Do‘st chaqirish cashbacki', gift: 'Boshlang‘ich summa', game: 'Yutuqli o‘yin chiptasi' };
