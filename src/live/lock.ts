// YO'NALISH PAROLI. Admin har bir yo'nalishga parol qo'yadi. Yo'nalishni tanlagan haydovchi bir necha kun 100% da ishlaydi,
// shu muddatda parolni kiritmasa, foizi bir nechta chorniy olgandek kamayadi. Kiritsa, darhol tiklanadi.
import type { BlackCfg, Config, LinePass, LockCfg } from './types';
import { shareBy } from './queue';

export const LOCK0: LockCfg = { days: 2, n: 5, l: {} };
export const lockCfg = (c: Pick<Config, 'lpw'>): LockCfg => ({ ...LOCK0, ...c.lpw });
export const MIN_PASS = 4;
const DAY = 86400_000;

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const clean = (s: string) => s.trim().toLowerCase().replace(/[‘’'`ʻʼ]/g, '').replace(/\s+/g, ' ');
/** Parolning o'zi hech qayerga yozilmaydi, faqat izi (sekin hisoblanadi, tanlab topish qiyin bo'lsin) */
export async function passHash(pass: string, salt: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clean(pass)), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('shaharga|' + salt), iterations: 150_000 }, k, 256));
}
export const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(8)).buffer);
export const goodPass = (s: string) => clean(s).length >= MIN_PASS;

/** none — parol kerak emas, ok — kiritgan, wait — muhlat bor (left ms), late — muddati o'tgan */
export interface LockState { k: 'none' | 'ok' | 'wait' | 'late'; left: number }
export function lockState(c: LockCfg, lineId: string | undefined, p: LinePass | undefined, now: number): LockState {
  const x = lineId ? c.l[lineId] : undefined;
  if (!x) return { k: 'none', left: 0 };
  if (p?.v === x.v) return { k: 'ok', left: 0 };
  // Muhlat yo'nalishga birinchi qo'shilgan kundan: chiqib, qayta kirsa yangidan boshlanmaydi. Parol keyin qo'yilgan bo'lsa — o'sha kundan
  const left = Math.max(p?.f ?? now, x.v) + c.days * DAY - now;
  return left > 0 ? { k: 'wait', left } : { k: 'late', left: 0 };
}
/** Odam olish foizi: haqiqiy chorniylar va parol kiritmagani uchun jarima birga. Jarima chorniyning kechiriladigan sonidan tashqari sanaladi, shuning uchun foiz albatta kamayadi */
export const shareWith = (b: BlackCfg, blacks: number, late: boolean, n: number) => (late ? Math.max(0, shareBy(b, blacks) - n * b.step) : shareBy(b, blacks));
/** "1 kun 5 soat" */
export function leftText(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60_000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d} kun${h ? ` ${h} soat` : ''}` : h ? `${h} soat${m % 60 ? ` ${m % 60} daqiqa` : ''}` : `${m} daqiqa`;
}
