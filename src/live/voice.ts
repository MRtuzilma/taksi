// OVOZLI XABAR: telefonda o'zbekcha ovoz bo'lsa — o'sha, bo'lmasa ilova ichidagi yozuv (src/assets/voice.json, mp3).
// Yozuvni almashtirish: shu nomdagi mp3 fayllarni base64 qilib voice.json ga qo'yish kifoya.
import clips from '../assets/voice.json';
import { audio } from './location';

export const PHRASES = {
  near: 'Siz bekatingizga yaqinlashdingiz.',
  here: 'Bekatingizga yetib keldingiz.',
  car: 'Mashina yaqinlashdi, tayyor turing.',
  carhere: 'Mashina yetib keldi.',
  pick: 'Yo‘lovchi bekatiga yaqinlashdingiz.',
  drop: 'Yo‘lovchi tushadigan joyga yaqinlashdingiz.',
} as const;
export type Phrase = keyof typeof PHRASES;

export async function say(k: Phrase) {
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* */ }
  try {
    const v = window.speechSynthesis?.getVoices().find((x) => /^uz/i.test(x.lang));
    if (v) { const u = new SpeechSynthesisUtterance(PHRASES[k]); u.voice = v; u.lang = v.lang; speechSynthesis.speak(u); return; }
  } catch { /* */ }
  try {
    const c = audio(), b = Uint8Array.from(atob((clips as Record<Phrase, string>)[k]), (x) => x.charCodeAt(0));
    const s = c.createBufferSource();
    s.buffer = await c.decodeAudioData(b.buffer);
    s.connect(c.destination); s.start();
  } catch { /* */ }
}

/** Masofaga qarab: 200 m qolganda bir marta, yetganda yana bir marta */
export function nearStage(m: number, was: 0 | 1 | 2): 0 | 1 | 2 { return m <= 60 ? 2 : m <= 200 ? (was > 1 ? was : 1) : was; }
