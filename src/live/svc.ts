// TAKSI TURLARI: admin yo'nalishli (Damas va «Birga») yoki yo'nalishsiz (butun mashina) taksini alohida o'chiradi.
// O'chirilgan turdan yo'lovchi va haydovchi ilovasida iz qolmaydi: tugma, matn, qo'llanma va yangiliklarda ham.
import type { News, Part } from './about';
import type { Config, DriverPresence, OrderView, VehicleType } from './types';

export interface Svc { line: boolean; free: boolean }
/** Ikkalasi birga o'chmaydi: shunday yozuv kelsa ham ikkalasi yoqiq hisoblanadi */
export const svcOf = (c: Pick<Config, 'off'>): Svc => (c.off?.line && c.off?.free ? { line: true, free: true } : { line: !c.off?.line, free: !c.off?.free });

const LIVE = ['waiting', 'taken', 'arrived', 'riding'];
export const mineLive = (orders: OrderView[], me: string | undefined) => (me ? orders.filter((o) => LIVE.includes(o.state) && (o.pid === me || o.assign?.driverId === me)) : []);
/** Boshlangan safar oxirigacha ko'rinadi: faqat o'sha safarning yo'nalishi va mashinasi qoladi */
export function pubLines<L extends { id: string }>(s: Svc, lines: L[], mine: Pick<OrderView, 'lineId'>[]): L[] {
  if (s.line) return lines;
  return lines.filter((l) => mine.some((o) => o.lineId === l.id));
}
export function pubDrivers(s: Svc, drivers: DriverPresence[], mine: OrderView[], me?: string): DriverPresence[] {
  if (s.line && s.free) return drivers;
  return drivers.filter((d) => d.id === me || mine.some((o) => o.assign?.driverId === d.id) || (s.line ? !!d.lineId : d.vehicle === 'yengil'));
}
/** Ro'yxatdan o'tishda qaysi mashina turlari taklif qilinadi */
export const carKinds = (s: Svc, lines: { car?: boolean }[]): VehicleType[] => (!s.line ? ['yengil'] : !s.free && lines.length && lines.every((l) => l.car === false) ? ['damas'] : ['damas', 'yengil']);

const ROUTE = /yo‘nalish|damas|birga|bekat|navbat|shahar|mahalla|reys|band qil|ketish vaqt|chorniy|tomon/i, FREE = /yo‘nalishsiz|butun mashina|butun|komfort/i;
export const fits = (s: Svc, t: string) => (s.line || !ROUTE.test(t)) && (s.free || !FREE.test(t));
export const newsFor = (s: Svc, l: News[]): News[] => l.map((n) => ({ ...n, all: n.all?.filter((t) => fits(s, t)), p: n.p?.filter((t) => fits(s, t)), dr: n.dr?.filter((t) => fits(s, t)) }));
const ROUTE_PARTS = ['Oldindan joy olish', 'Ketish vaqtini e’lon qilish', 'Bekatda navbat', 'Chorniy'];
export function guideFor(s: Svc, l: Part[]): Part[] {
  if (s.line && s.free) return l;
  const kinds = !s.line ? ['Taksi', 'Komfort'] : ['Damas', 'Birga'];
  return l.filter(([t]) => s.line || !ROUTE_PARTS.includes(t)).map(([t, x]) => [t, x.flatMap((y) => (y.startsWith('Mashina turini') ? [`Mashina turini bosing: ${kinds.join(' yoki ')}.`]
    : !s.line && y.startsWith('Yo‘nalishingizni tanlang') ? ['Tepadagi qizil tugmani yoqing.'] : !s.line && y.startsWith('Shahar (binolar)') ? ['Boradigan joyingizni ko‘rsating.'] : fits(s, y) ? [y] : []))] as Part);
}
export const privacyFor = (s: Svc, l: Part[]): Part[] => (s.line ? l : l.map(([t, x]) => [t, x.map((y) => y.replace(', kuniga nechta odam tashiganini va kim kimga chorniy bosganini ko‘radi', ' va kuniga nechta odam tashiganini ko‘radi'))] as Part));
/** Taklif va kirish matnlari */
export const slogan = (s: Svc) => (!s.line ? 'istalgan manzilga taksi' : 'qishloqdan shaharga Damas va taksi');
