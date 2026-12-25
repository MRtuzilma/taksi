// OVOZLI YO'L KO'RSATISH: marshrutdagi burilishlar haydovchiga oldindan va joyida aytiladi.
import { fmtKm, meters } from './geo';
import type { Turn } from './offlineRouter';
import type { LatLng } from './types';
import type { Phrase } from './voice';

export interface GuideStep { turn: Turn; at: number }
export interface Guide { points: LatLng[]; steps: GuideStep[]; len: number; done: number; i: number; stage: 0 | 1 | 2; line: number }

/** p nuqtaning yo'l boshidan masofasi; faqat [from, to] oralig'idan qidiriladi: yo'l o'zining yonidan o'tsa, adashmaydi */
function along(points: LatLng[], p: LatLng, from: number, to: number) {
  const k = Math.cos((p.lat * Math.PI) / 180);
  let acc = 0, best = { done: from, m: Infinity };
  for (let i = 1; i < points.length && acc <= to; i++) {
    const a = points[i - 1], b = points[i], len = meters(a, b);
    if (acc + len >= from) {
      const dx = (b.lng - a.lng) * k, dy = b.lat - a.lat, t = Math.max(0, Math.min(1, ((p.lng - a.lng) * k * dx + (p.lat - a.lat) * dy) / (dx * dx + dy * dy || 1e-15)));
      const m = meters(p, { lat: a.lat + dy * t, lng: a.lng + (b.lng - a.lng) * t });
      if (m < best.m - 0.5) best = { done: acc + len * t, m };
    }
    acc += len;
  }
  return best;
}
export function makeGuide(points: LatLng[], turns: Turn[]): Guide {
  const len = points.reduce((a, p, i) => (i ? a + meters(points[i - 1], p) : 0), 0), steps: GuideStep[] = [];
  let was = 0;
  for (const turn of turns) { const at = along(points, turn, was, was + 1e7).done; steps.push({ turn, at }); was = at; }
  return { points, steps, len, done: 0, i: 0, stage: 0, line: -1 };
}

const SIDE = { left: 'l', right: 'r', back: 'b', ring: 'o' } as const;
const FAR = [500, 300, 200, 100] as const;
/** Mashina joyi yangilanganda chaqiriladi. `say` — aytiladigan gap (har biri bir marta), `next` — ekrandagi burilish. */
export function guideStep(g: Guide, pos: LatLng, speed?: number | null): { say?: Phrase; next?: { turn: Turn; m: number } } {
  const on = along(g.points, pos, Math.max(0, g.done - 40), g.done + 1500);
  if (on.m > 60) return {}; // yo'ldan chiqqan: yangi marshrut tuziladi
  g.done = Math.max(g.done, on.done);
  while (g.steps[g.i] && g.done > g.steps[g.i].at + (g.steps[g.i].at < 5 ? 25 : 12)) { g.i++; g.stage = 0; }
  const s = g.steps[g.i], v = speed ?? 11;
  if (!s || s.at - g.done > 1200) { // yaqin orada burilish yo'q
    const say = g.line !== g.i && (s ? s.at : g.len) - g.done > 1200 && g.done > (g.i ? 0 : 15) ? 'n_line' as const : undefined;
    if (say) g.line = g.i;
    return { say, ...(s ? { next: { turn: s.turn, m: s.at - g.done } } : {}) };
  }
  const m = Math.max(0, s.at - g.done), next = { turn: s.turn, m }, now = Math.max(35, Math.min(80, v * 3.5)), k = SIDE[s.turn.kind];
  if (m <= now) {
    if (g.stage === 2) return { next };
    g.stage = 2;
    return { next, say: (k === 'o' ? `n_o${Math.min(4, s.turn.exit ?? 1)}` : `n_${k}`) as Phrase };
  }
  if (g.stage === 0 && m <= (v > 18 ? 520 : 320) && m > now + 45) {
    g.stage = 1;
    const d = FAR.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
    return { next, say: `n${d}_${k}` as Phrase };
  }
  return { next };
}
export const turnText = (t: Turn) => t.kind === 'left' ? 'Chapga qayriling' : t.kind === 'right' ? 'O‘ngga qayriling' : t.kind === 'back' ? 'Ortga qayriling' : `Aylanma harakat, ${t.exit ?? 1}-chiqish`;
export const turnM = (m: number) => (m < 25 ? 'Hozir' : m < 1000 ? `${Math.round(m / 10) * 10} m` : fmtKm(m));
