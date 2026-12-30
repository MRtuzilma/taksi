// INSTAGRAM VA YOUTUBE: qo'llanma va yangilik videolari. Yo'lovchi va haydovchiga alohida havola. Faqat shu ikki saytning havolasi qabul qilinadi.
export type Net = 'ig' | 'yt';
/** p — yo'lovchiga, d — haydovchiga */
export interface Pair { p?: string; d?: string }
/** Nom (@shaharga) yoki havola → to'liq havola. Bo'sh — '', noto'g'ri — null */
export function socialUrl(net: Net, raw: string): string | null {
  const s = raw.trim(); if (!s) return '';
  if (/^@?[A-Za-z0-9._-]{2,60}$/.test(s) && !/\.(com|be|uz|ru|net|org)$/i.test(s)) return net === 'ig' ? (/^@?[A-Za-z0-9._]{1,30}$/.test(s) ? `https://www.instagram.com/${s.replace('@', '')}/` : null) : `https://www.youtube.com/@${s.replace('@', '')}`;
  let u: URL; try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, ''), ok = net === 'ig' ? host === 'instagram.com' : host === 'youtube.com' || host === 'youtu.be';
  if (!ok || u.username || u.port || u.pathname.length < 2) return null;
  // Kuzatuv belgilari (igsh, si, utm) olib tashlanadi, videoga kerakligi qoladi
  const q = new URLSearchParams(); for (const k of ['v', 'list']) { const v = u.searchParams.get(k); if (v) q.set(k, v); }
  return `https://${host === 'youtu.be' ? host : 'www.' + host}${u.pathname}${net === 'yt' && q.size ? '?' + q : ''}`;
}
/** Tugma tagida: @nom yoki oddiy izoh */
export const socialName = (url: string) => { const m = /youtube\.com\/(@[^/?]+)/.exec(url) ?? /instagram\.com\/([A-Za-z0-9._]+)\/?$/.exec(url); return m ? (m[1][0] === '@' ? m[1] : '@' + m[1]) : ''; };
