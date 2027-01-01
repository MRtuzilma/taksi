// SAFAR HISOBI: «O'zim ko'rsatib boraman»da yurgan masofa, kutish (ajidaniya) puli. Hisobni haydovchi telefoni yuritadi (mtr/<buyurtma>).
import { withSur } from './market';
import { meters } from './geo';
import { inUrganch } from './places';
import type { LatLng, Meter, MeterRate, Order } from './types';

/** Yurgan masofaga qarab narx: kelishi + yo'l, eng kam narxdan past emas. 500 so'mgacha yuqoriga yaxlitlanadi */
export const meterPrice = (r: MeterRate, run: number, out = 0) => withSur(Math.max(r.min, r.come + Math.ceil(((billed(run, out, r.mul) / 1000) * r.km) / 500) * 500), r);
/** Haqi olinadigan metr: shahar tashqarisidagi qismi `mul` baravar hisoblanadi */
export const billed = (all: number, out: number, mul = 1) => all + out * Math.max(0, mul - 1);
/** Yo'lning shahardan tashqaridagi qismi, metr */
export function outMeters(pts: LatLng[]): number {
  let out = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = meters(a, b), n = Math.max(1, Math.ceil(d / 150));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; if (!inUrganch({ lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t })) out += d / n; }
  }
  return out;
}
/** Faqat to'liq o'tgan daqiqalar hisoblanadi */
export const waitFee = (sec: number, perMin = 0) => Math.floor(sec / 60) * perMin;
export interface Bill { base: number; run: number; waitSec: number; waitFee: number; waiting: boolean; price: number }
/** fin — safar tugaganda yozilgan yakuniy narx: ikki telefonda bir xil chiqadi */
export function billOf(o: Pick<Order, 'price' | 'meter' | 'wr'>, m?: Meter, fin?: number): Bill {
  const run = m?.run ?? 0, sec = m?.w?.n ?? 0, w = waitFee(sec, o.wr);
  return { base: o.price, run, waitSec: sec, waitFee: w, waiting: !!m?.w?.on, price: fin ?? (o.meter ? meterPrice(o.meter, run, m?.out) : o.price) + w };
}

const STEP = 25, GAP = 250, ROLL = 120;
/** Bir qadam: riding — yo'lda, state — buyurtma holati. gap — orada uzilish bo'lgan (telefon uxlagan): masofa yo'l bo'yicha hisoblanadi */
export function stepMeter(m: Meter, o: { meter?: MeterRate; state: string }, pos: LatLng | null, t: number): { m: Meter; gap?: [LatLng, LatLng]; stopped?: boolean } {
  let n = m, stopped = false;
  const at = pos && { lat: pos.lat, lng: pos.lng };
  if (n.w?.on) {
    const w = n.w, dt = Math.max(0, (t - w.t) / 1000), moved = !!at && !!w.at && meters(w.at, at) > ROLL;
    if (w.s !== o.state || moved) { stopped = moved; n = { ...n, w: { ...w, n: w.n + (moved && dt > 30 ? 0 : dt), t, on: false } }; }
    else n = { ...n, w: { ...w, n: w.n + dt, t, at: w.at ?? at ?? undefined } };
  }
  if (!o.meter || o.state !== 'riding' || !at || n.w?.on) return { m: n, stopped };
  if (!n.at) return { m: { ...n, run: n.run ?? 0, at }, stopped };
  const d = meters(n.at, at);
  if (d < STEP) return { m: n, stopped };
  if (d > GAP) return { m: { ...n, at }, gap: [n.at, at], stopped };
  return { m: { ...n, run: (n.run ?? 0) + d, out: (n.out ?? 0) + (inUrganch(at) ? 0 : d), at }, stopped };
}
export const startWait = (m: Meter, state: string, pos: LatLng | null, t: number): Meter => ({ ...m, w: { n: m.w?.n ?? 0, t, on: true, s: state, at: pos ? { lat: pos.lat, lng: pos.lng } : undefined } });
export const stopWait = (m: Meter, t: number): Meter => (m.w?.on ? { ...m, w: { ...m.w, n: m.w.n + Math.max(0, (t - m.w.t) / 1000), t, on: false } } : m);
/** 3:05 */
export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
