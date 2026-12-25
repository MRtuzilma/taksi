// MASHINA HARAKATI: joylashuv 1-3 soniyada bir keladi, ba'zan kechikadi. Mashina esa xaritada to'xtamay, bir tekis yurishi kerak.
// Buning uchun mashina bitta xabar oralig'icha orqadan ko'rsatiladi: keyingi xabar kelguncha yuradigan yo'li doim oldinda bo'ladi.
// Xabar kechiksa, yo'nalish chizig'i bo'ylab yana 1,5 soniya oldinga yuradi. Hech qachon orqaga qaytmaydi.
import { meters } from './geo';
import { onPath } from './walk';
import type { LatLng } from './types';

export interface Track {
  /** Oldidagi yo'l va boshidan masofalar */
  p: LatLng[]; d: number[];
  /** Hozir ko'rsatilgan joy, oxirgi xabardagi joy (metr, yo'l boshidan) */
  s: number; to: number;
  /** Mashinaning tezligi va ekrandagi tezligi (m/s) */
  v: number; vs: number;
  /** Xabarlar orasi (soniya), oxirgi xabar vaqti (ms) */
  gap: number; last: number;
  deg: number;
}
const AHEAD = 140, SNAP = 30;
const len = (p: LatLng[]) => { const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + meters(p[i - 1], p[i])); return d; };
export const track = (at: LatLng, t: number): Track => ({ p: [{ lat: at.lat, lng: at.lng }], d: [0], s: 0, to: 0, v: 0, vs: 0, gap: 1.5, last: t, deg: 0 });

export function placeAt(p: LatLng[], d: number[], s: number): LatLng {
  if (p.length < 2 || s <= 0) return p[0];
  let i = 1; while (i < d.length - 1 && d[i] < s) i++;
  const l = d[i] - d[i - 1], k = l ? Math.min(1, (s - d[i - 1]) / l) : 1, a = p[i - 1], b = p[i];
  return { lat: a.lat + (b.lat - a.lat) * k, lng: a.lng + (b.lng - a.lng) * k };
}
export const shownAt = (k: Track) => placeAt(k.p, k.d, k.s);

/** Ikkala joy ham chiziq ustida bo'lsa: shu chiziq bo'ylab yo'l (qaysi tomonga yurishidan qat'i nazar) va undan keyingi bo'lagi */
function along(ways: LatLng[][], from: LatLng, to: LatLng, air: number): { p: LatLng[]; to: number } | null {
  for (const w0 of ways) {
    if (w0.length < 2) continue;
    let w = w0, a = onPath(w, from), b = onPath(w, to);
    if (a.m > SNAP || b.m > SNAP) continue;
    if (b.done - a.done < -60) { w = [...w0].reverse(); a = onPath(w, from); b = onPath(w, to); }
    const m = b.done - a.done;
    if (m > air * 3 + 60) continue;
    const p = [from], end = Math.max(0, m) + AHEAD; let acc = 0, last: LatLng = a.at;
    for (let i = a.i + 1; i < w.length && acc < end; i++) { acc += meters(last, w[i]); p.push(w[i]); last = w[i]; }
    // Chiziqdan chetroqdan qo'shilsa, masofa biroz uzayadi
    return { p, to: m + (p.length > 1 ? meters(from, p[1]) - meters(a.at, p[1]) : 0) };
  }
  return null;
}

/** Yangi joy keldi */
export function push(k: Track, to: LatLng, t: number, ways: LatLng[][] = []): void {
  const from = shownAt(k), dt = Math.max(0.3, Math.min(8, (t - k.last) / 1000)), left = k.to - k.s, air = meters(from, to);
  const w = along(ways, from, to, air), p = w?.p ?? [from, { lat: to.lat, lng: to.lng }], d = len(p), goal = w?.to ?? d[1];
  const v = Math.min(45, Math.max(0, goal - left) / dt);
  k.v = k.v ? k.v * 0.45 + v * 0.55 : v; if (k.v < 0.2) k.v = 0;
  k.gap = Math.max(0.8, Math.min(3.5, k.gap * 0.7 + dt * 0.3));
  k.p = p; k.d = d; k.s = 0; k.to = goal; k.last = t;
}

/** Bir kadr: qayerga va qaysi tomonga qarab turishi. false: yurib bo'ldi */
export function advance(k: Track, t: number, dt: number): boolean {
  const age = (t - k.last) / 1000, late = age > k.gap + 1.5, end = k.d[k.d.length - 1];
  const goal = Math.min(end, k.to + k.v * (Math.min(age, k.gap + 1.5) - k.gap)), err = goal - k.s;
  const want = Math.max(0, Math.min(Math.max(15, k.v * 2.5), (late ? 0 : k.v) + err * 1.1));
  k.vs += (want - k.vs) * Math.min(1, dt * 4);
  const s0 = k.s; k.s = Math.min(end, k.s + k.vs * dt);
  if (end > 1.5) {
    const a = placeAt(k.p, k.d, Math.max(0, Math.min(k.s, end - 3))), b = placeAt(k.p, k.d, Math.min(end, k.s + 5));
    if (meters(a, b) > 1 && (k.vs > 0.4 || k.deg === 0)) {
      const h = (Math.atan2((b.lng - a.lng) * Math.cos((b.lat * Math.PI) / 180), b.lat - a.lat) * 180) / Math.PI;
      const turn = (((h - k.deg) % 360) + 540) % 360 - 180;
      k.deg += k.deg === 0 ? turn : turn * Math.min(1, dt * 7);
    }
  }
  return k.s > s0 + 0.002 || !late || (err > 0.3 && k.s < end);
}
