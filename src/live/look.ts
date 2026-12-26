// KO'RINISH VA OVOZ SOZLAMALARI: har kim o'z telefonida tanlaydi.
import { useSyncExternalStore } from 'react';

export type Voice = 'madina' | 'temur' | 'off';
interface Look { dark: boolean; tilt: boolean; voice: Voice; /** Haydovchiga burilishlarni ovozda aytish */ guide: boolean; /** Yo'lovchi oynasi: yangi ko'rinish (katta doira) yoki oldingisi */ fresh: boolean }
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
let look: Look = { dark: get('ug-dark') === '1', tilt: get('ug-3d') === '1', voice: (get('ug-voice') as Voice) || 'madina', guide: get('ug-guide') !== '0', fresh: get('ug-view') !== 'old' };
const subs = new Set<() => void>();
const paint = () => {
  document.documentElement.classList.toggle('dark', look.dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', look.dark ? '#161D1C' : '#FFFFFF');
};
if (typeof document !== 'undefined') paint();
export function setLook(p: Partial<Look>) {
  look = { ...look, ...p };
  try { localStorage.setItem('ug-dark', look.dark ? '1' : '0'); localStorage.setItem('ug-3d', look.tilt ? '1' : '0'); localStorage.setItem('ug-voice', look.voice); localStorage.setItem('ug-guide', look.guide ? '1' : '0'); localStorage.setItem('ug-view', look.fresh ? 'new' : 'old'); } catch { /* */ }
  paint();
  subs.forEach((f) => f());
}
export const getLook = () => look;
export const useLook = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, getLook, getLook);
