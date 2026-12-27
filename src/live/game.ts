// YUTUQLI O'YIN: shartini bajargan har bir odamga bitta chipta. Imkoniyat hammada teng: g'olib tasodifiy tanlanadi va natija o'chirilmaydi.
import type { Game, GameEntry, GameWin } from './types';

export type GameRole = 'p' | 'd';
/** Shu rol uchun kerakli safarlar soni; 0 — qatnashmaydi */
export const needOf = (g: Game, r: GameRole) => (r === 'p' ? Math.max(1, g.trips) : g.dtrips);
export const gameFor = (g: Game | undefined, r: GameRole): g is Game => !!g?.on && needOf(g, r) > 0;
export const inTime = (g: Game, t: number) => t >= g.from && t <= g.to;
export const tripsIn = (g: Game, ts: number[]) => ts.filter((t) => inTime(g, t)).length;
/** Chipta raqami tasodifiy (6 ta o'n oltilik belgi, 8 xonali son bo'lib ko'rinadi) */
export function newTicket(has: (id: string) => boolean): string {
  for (;;) { const id = [...crypto.getRandomValues(new Uint8Array(3))].map((x) => x.toString(16).padStart(2, '0')).join(''); if (!has(id)) return id; }
}
/** Qolgan vaqt: "5 kun 10 soat", "10 soat 50 daq", bir soatdan kam qolsa sekundigacha */
export function leftText(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  return d ? `${d} kun ${h} soat` : h ? `${h} soat ${m} daq` : m ? `${m} daq ${s % 60} s` : `${s} soniya`;
}
/** Vaqti belgilangan bo'lsa: hali kutilyaptimi yoki boshlandimi */
export const waiting = (g: Game, now: number) => !!g.at && now < g.at;
export const ticketNo = (tag: string) => String(parseInt(tag, 16)).padStart(8, '0');
/** Hammaga teng imkoniyat: brauzerning himoyalangan tasodifiy soni, qoldiq hisobiga ustunlik bermasdan */
export function pickIndex(n: number, rnd: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0]): number {
  if (n < 1) return -1;
  const top = Math.floor(2 ** 32 / n) * n;
  for (;;) { const x = rnd(); if (x < top) return x % n; }
}
/** Hali yutmagan qatnashchilar, doim bir xil tartibda */
export const pool = (all: Record<string, GameEntry>, wins: GameWin[]) => Object.entries(all).filter(([t]) => !wins.some((w) => w.tag === t)).sort(([a], [b]) => (a < b ? -1 : 1));

export const timeInput = (t: number) => `${dayInput(t)}T${new Date(t).toTimeString().slice(0, 5)}`;
/** "2026-12-31" ↔ kun boshi yoki oxiri */
export const dayInput = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const fromInput = (s: string, end = false) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, end ? 23 : 0, end ? 59 : 0, end ? 59 : 0).getTime(); };
