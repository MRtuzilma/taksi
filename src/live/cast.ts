// JONLI EFIR: adminning ovozi va kichik videosi lototronni ko'rib turgan hammaga boradi.
// Ovoz 16 kHz, 4 bitli ADPCM (sekundiga 8 KB), video 176×176 JPEG kadrlar. Hamma brauzerda, iPhone'da ham kodeksiz ochiladi,
// serverning o'zi hammaga tarqatadi: telefonlar bir-biriga ulanishi shart emas. Saqlanmaydi.
import { audio } from './location';

const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const NEXT = [-1, -1, -1, -1, 2, 4, 6, 8];
export interface Adpcm { p: number; i: number }
const move = (s: Adpcm, n: number) => { const q = STEP[s.i]; let d = q >> 3; if (n & 4) d += q; if (n & 2) d += q >> 1; if (n & 1) d += q >> 2; s.p = Math.max(-32768, Math.min(32767, s.p + (n & 8 ? -d : d))); s.i = Math.max(0, Math.min(88, s.i + NEXT[n & 7])); };
/** Har bir bo'lak o'zi mustaqil ochiladi: boshida holati yozilgan, yo'qolgani keyingisini buzmaydi */
export function pack(x: Float32Array, s: Adpcm): Uint8Array {
  const out = new Uint8Array(3 + (x.length >> 1)); out[0] = s.p & 255; out[1] = (s.p >> 8) & 255; out[2] = s.i;
  for (let k = 0; k + 1 < x.length; k += 2) { let b = 0; for (let j = 0; j < 2; j++) { const v = Math.max(-1, Math.min(1, x[k + j])) * 32767; let d = v - s.p, n = 0, q = STEP[s.i]; if (d < 0) { n = 8; d = -d; } if (d >= q) { n |= 4; d -= q; } q >>= 1; if (d >= q) { n |= 2; d -= q; } q >>= 1; if (d >= q) n |= 1; move(s, n); b |= n << (j * 4); } out[3 + (k >> 1)] = b; }
  return out;
}
export function unpack(b: Uint8Array): Float32Array {
  const s: Adpcm = { p: ((b[0] | (b[1] << 8)) << 16) >> 16, i: Math.min(88, b[2]) }, out = new Float32Array((b.length - 3) * 2);
  for (let k = 3; k < b.length; k++) { move(s, b[k] & 15); out[(k - 3) * 2] = s.p / 32768; move(s, b[k] >> 4); out[(k - 3) * 2 + 1] = s.p / 32768; }
  return out;
}
/** Istalgan tezlikdan 16 kHz ga: oraliqdagi namunalar o'rtachasi olinadi */
export function toRate(x: Float32Array, from: number, to = RATE): Float32Array {
  const r = from / to, out = new Float32Array(Math.floor(x.length / r));
  for (let i = 0; i < out.length; i++) { const a = i * r, b = Math.max(a + 1, (i + 1) * r); let s = 0, n = 0; for (let k = Math.floor(a); k < b && k < x.length; k++) { s += x[k]; n++; } out[i] = n ? s / n : 0; }
  return out;
}
export const RATE = 16_000;
const CHUNK = 3200; // 0,2 soniya

export interface Wire { send: (path: string, data: Uint8Array) => void; listen: (path: string, f: (sub: string, data: Uint8Array) => void) => () => void }

const TAP = `registerProcessor('ug-tap',class extends AudioWorkletProcessor{process(i){const c=i[0][0];if(c)this.port.postMessage(c.slice(0));return true}})`;
/** ADMIN: mikrofon. Qaytargani — to'xtatish */
export async function startMic(send: (d: Uint8Array) => void): Promise<() => void> {
  const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const c = audio(), src = c.createMediaStreamSource(st), mute = c.createGain(), s: Adpcm = { p: 0, i: 0 };
  let raw: Float32Array[] = [], n = 0, quiet = 0; const need = Math.round((CHUNK * c.sampleRate) / RATE);
  const eat = (x: Float32Array) => {
    raw.push(x); n += x.length;
    while (n >= need) {
      const all = new Float32Array(n); let o = 0; for (const r of raw) { all.set(r, o); o += r.length; }
      raw = [all.slice(need)]; n -= need;
      const y = toRate(all.subarray(0, need), c.sampleRate); let e = 0; for (const v of y) e += v * v;
      quiet = Math.sqrt(e / y.length) < 0.004 ? quiet + 1 : 0;
      const d = pack(y.length % 2 ? y.subarray(0, y.length - 1) : y, s); if (quiet < 6) send(d); // uzoq jimlikda trafik ketmaydi
    }
  };
  let node: AudioNode;
  try {
    const u = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); await c.audioWorklet.addModule(u); URL.revokeObjectURL(u);
    const w = new AudioWorkletNode(c, 'ug-tap'); w.port.onmessage = (e) => eat(e.data as Float32Array); node = w;
  } catch { const p = c.createScriptProcessor(4096, 1, 1); p.onaudioprocess = (e) => eat(new Float32Array(e.inputBuffer.getChannelData(0))); node = p; }
  mute.gain.value = 0; src.connect(node); node.connect(mute).connect(c.destination);
  return () => { src.disconnect(); node.disconnect(); mute.disconnect(); st.getTracks().forEach((t) => t.stop()); };
}
/** ADMIN: kamera. Kichik kvadrat kadrlar, sekundiga 6 ta */
export async function startCam(el: HTMLVideoElement, send: (d: Uint8Array) => void): Promise<() => void> {
  const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } } });
  el.srcObject = st; el.muted = true; await el.play().catch(() => {});
  const cv = document.createElement('canvas'), g = cv.getContext('2d')!; cv.width = cv.height = 176; let busy = false;
  const t = setInterval(() => {
    const w = el.videoWidth, h = el.videoHeight, m = Math.min(w, h); if (busy || !m) return; busy = true;
    g.drawImage(el, (w - m) / 2, (h - m) / 2, m, m, 0, 0, 176, 176);
    cv.toBlob((b) => { if (!b) { busy = false; return; } void b.arrayBuffer().then((a) => { busy = false; send(new Uint8Array(a)); }); }, 'image/jpeg', 0.55);
  }, 165);
  return () => { clearInterval(t); st.getTracks().forEach((x) => x.stop()); el.srcObject = null; };
}
/** TOMOSHABIN: ovoz bo'laklari ketma-ket, uzilishsiz qo'yiladi; tarmoq sakrasa 0,4 soniya zaxira */
export function speaker(): { play: (d: Uint8Array) => void; stop: () => void } {
  const c = audio(), out = c.createGain(); let at = 0; out.gain.value = 1.25; out.connect(c.destination);
  return {
    play: (d) => { if (d.length < 5 || d.length > 9000) return; const x = unpack(d), b = c.createBuffer(1, x.length, RATE); b.getChannelData(0).set(x); if (at < c.currentTime + 0.02) at = c.currentTime + 0.4; else if (at > c.currentTime + 1.6) return; const s = c.createBufferSource(); s.buffer = b; s.connect(out); s.start(at); at += b.duration; },
    stop: () => out.disconnect(),
  };
}
