// MAXFIY ALOQA: telefon raqami va qo'ng'iroq ma'lumoti ochiq serverda o'qilmasligi uchun shifrlanadi.
// Har bir telefonning o'z kaliti bor (ECDH P-256); umumiy kalitni faqat shu yo'lovchi va shu haydovchi hisoblay oladi.
import type { Kv } from './LiveStore';

const KEY = 'ug-key';
const b64 = (b: ArrayBuffer | Uint8Array) => { let s = ''; for (const x of new Uint8Array(b as ArrayBuffer)) s += String.fromCharCode(x); return btoa(s); };
const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' };

export interface Keys { priv: CryptoKey; pub: string }
export async function getKeys(kv: Kv): Promise<Keys | null> {
  if (!globalThis.crypto?.subtle) return null;
  try {
    const saved = kv.get(KEY);
    if (saved) { const { jwk, pub } = JSON.parse(saved); return { priv: await crypto.subtle.importKey('jwk', jwk, EC, false, ['deriveKey']), pub }; }
    const p = await crypto.subtle.generateKey(EC, true, ['deriveKey']);
    const pub = b64(await crypto.subtle.exportKey('raw', p.publicKey));
    kv.set(KEY, JSON.stringify({ jwk: await crypto.subtle.exportKey('jwk', p.privateKey), pub }));
    return { priv: p.privateKey, pub };
  } catch { return null; }
}
const shared = new Map<string, Promise<CryptoKey>>();
function sharedKey(k: Keys, peer: string) {
  const id = k.pub + peer;
  let s = shared.get(id);
  if (!s) { s = crypto.subtle.importKey('raw', raw(peer), EC, false, []).then((p) => crypto.subtle.deriveKey({ name: 'ECDH', public: p }, k.priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])); shared.set(id, s); }
  return s;
}
export async function seal(k: Keys, peer: string, data: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sharedKey(k, peer), new TextEncoder().encode(JSON.stringify(data)));
  return b64(iv) + '.' + b64(c);
}
export async function open<T>(k: Keys, peer: string, s: string): Promise<T | null> {
  try {
    const [iv, c] = s.split('.');
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(iv) }, await sharedKey(k, peer), raw(c))));
  } catch { return null; }
}

/** "90 123 45 67" → "+998901234567"; noto'g'ri bo'lsa null. */
export function cleanPhone(s: string): string | null {
  const d = s.replace(/\D/g, '');
  if (d.length === 9) return '+998' + d;
  if (d.length === 12 && d.startsWith('998')) return '+' + d;
  return null;
}
export const showPhone = (p: string) => p.replace(/^\+998(\d\d)(\d{3})(\d\d)(\d\d)$/, '+998 $1 $2 $3 $4');
