// OVOZLI XABAR: gaplar ilovaning o'zida (Madina va Temur ovozi), internetdan so'ralmaydi.
// Gaplar: phrases.json. O'zgartirilsa, GitHub'dagi «Ovozlar» ishi src/assets/voice.ugv faylini qayta yasaydi.
import url from '../assets/voice.ugv?url';
import text from './phrases.json';
import { alertBeep, audio } from './location';
import { getLook, type Voice } from './look';

export const PHRASES = text;
export type Phrase = keyof typeof text;
type Book = Record<string, Record<string, string>>;
let book: Promise<Book | null> | null = null;
const load = () => (book ??= fetch(url).then((r) => r.json() as Promise<Book>).catch(() => { book = null; return null; }));
const ready = new Map<string, AudioBuffer>();
let until = 0; // oldingi gap tugaguncha keyingisi kutadi

/** Gapni tanlangan ovozda aytadi. Ovoz o'chirilgan yoki ochilmagan bo'lsa, qisqa signal beradi. */
export async function say(k: Phrase, who: Voice = getLook().voice, soft = false) { // soft: yo'l ko'rsatish — titramaydi, ovozsizda signal ham bermaydi
  if (who === 'off') return soft ? undefined : alertBeep();
  if (!soft) try { navigator.vibrate?.([200, 100, 200]); } catch { /* */ }
  try {
    const c = audio(), id = who + k;
    let b = ready.get(id);
    if (!b) {
      const all = (await load())?.[who], raw = all?.[k] ?? (/^t\d/.test(k) ? all?.go_mfy : undefined); // tuman ovozi hali yasalmagan bo'lsa
      if (!raw) return soft ? undefined : alertBeep();
      b = await c.decodeAudioData(Uint8Array.from(atob(raw), (x) => x.charCodeAt(0)).buffer);
      ready.set(id, b);
    }
    const at = Math.max(c.currentTime, Math.min(until, c.currentTime + 8));
    until = at + b.duration + 0.15;
    const s = c.createBufferSource();
    s.buffer = b; s.connect(c.destination); s.start(at);
  } catch { if (!soft) alertBeep(); }
}
/** «Siz ... ketyapsiz» */
export const sayGo = (city: boolean, id?: number) => say(id && `t${id}` in PHRASES ? (`t${id}` as Phrase) : city ? 'go_city' : 'go_mfy');
/** Ovozlar oldindan yuklab qo'yiladi: birinchi gap kechikmasin */
export const warmVoice = () => { void load(); };

/** Masofaga qarab: 200 m qolganda bir marta, yetganda yana bir marta */
export function nearStage(m: number, was: 0 | 1 | 2): 0 | 1 | 2 { return m <= 60 ? 2 : m <= 200 ? (was > 1 ? was : 1) : was; }
