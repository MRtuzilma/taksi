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
/** G'olibning e'lon qilinadigan telefoni: o'rtadagi uch raqami yashirin */
export const maskPhone = (p?: string) => p?.replace(/^\+998(\d\d)\d{3}(\d\d)(\d\d)$/, '+998 $1 XXX-$2-$3');
export const winPhone = (w: { ph?: string; p4?: string }) => w.ph ?? (w.p4 ? `+998 XX XXX-${w.p4.slice(0, 2)}-${w.p4.slice(2)}` : undefined);
/** Admin ogohlantirishi: 0 — kerak emas, 1 — bir kun ichida, 2 — 10 daqiqa ichida, 3 — vaqti bo'ldi */
export function alarmStage(g: Game | undefined, wins: number, now: number): 0 | 1 | 2 | 3 {
  if (!g?.on || !g.at || wins) return 0;
  const left = g.at - now;
  return left <= 0 ? 3 : left <= 600_000 ? 2 : left <= 86400_000 ? 1 : 0;
}
/** Telefon kalendari uchun eslatma: bir soat va 10 daqiqa oldin, sahifa yopiq bo'lsa ham chalinadi */
export function gameIcs(g: Game, url: string): string {
  const z = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, ''), x = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const bell = (m: number) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x('Yutuqli o‘yin: ' + titleOf(g))}`, `TRIGGER:-PT${m}M`, 'END:VALARM'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shaharga//Yutuqli oyin//UZ', 'BEGIN:VEVENT', `UID:${g.id}@shaharga`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(g.at!)}`, `DTEND:${z(g.at! + 1800_000)}`, `SUMMARY:${x('Shaharga: yutuqli o‘yin, ' + titleOf(g))}`, `DESCRIPTION:${x('Lototronni aylantirish vaqti. Admin paneli: ' + url)}`, ...bell(60), ...bell(10), ...bell(0), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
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
/** Hamma yutuqlar bittadan yoyilgan ro'yxatda; won — o'ynalib bo'lgani */
export function units(g: Game, wins: GameWin[]): { k: string; n: string; won: boolean }[] {
  const gone = new Map<string, number>(); for (const w of wins) if (w.pz) { const id = w.pz.k + '|' + w.pz.n; gone.set(id, (gone.get(id) ?? 0) + 1); }
  return (g.prizes ?? []).flatMap((p) => Array.from({ length: Math.max(1, p.q) }, (_, i) => ({ k: p.k, n: p.n, won: i < (gone.get(p.k + '|' + p.n) ?? 0) })));
}
/** O'yin nomi; yozilmagan bo'lsa yutuqlar nomidan */
export function titleOf(g: Game): string {
  const p = g.prizes ?? []; if (g.title.trim() || !p.length) return g.title;
  return p.slice(0, 2).map((x) => x.n).join(', ') + (p.length > 2 ? ` va yana ${p.length - 2} xil yutuq` : '');
}
/** Hali yutmagan qatnashchilar, doim bir xil tartibda */
export const pool = (all: Record<string, GameEntry>, wins: GameWin[]) => Object.entries(all).filter(([t]) => !wins.some((w) => w.tag === t)).sort(([a], [b]) => (a < b ? -1 : 1));

export const timeInput = (t: number) => `${dayInput(t)}T${new Date(t).toTimeString().slice(0, 5)}`;
/** "2026-12-31" ↔ kun boshi yoki oxiri */
export const dayInput = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const fromInput = (s: string, end = false) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, end ? 23 : 0, end ? 59 : 0, end ? 59 : 0).getTime(); };
