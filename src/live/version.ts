// VERSIYA: ochiq qolgan eski oyna yangi versiya bilan aralashib ketmasin. Sayt yangilangan bo'lsa, tugma chiqadi, oyna orqada turgan bo'lsa o'zi yangilanadi.
import { useEffect, useState } from 'react';
export const VERSION = __VER__;
const BUILD = __BUILD__;
export function useNewVersion(busy: boolean): boolean {
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (import.meta.env.VITE_DEMO || import.meta.env.DEV) return;
    const look = () => fetch(`version.json?${Date.now()}`, { cache: 'no-store' }).then((r) => r.json()).then((x: { build: string }) => { if (x.build && x.build !== BUILD) setFresh(true); }).catch(() => {});
    look();
    const t = setInterval(look, 120_000), f = () => { if (!document.hidden) look(); };
    document.addEventListener('visibilitychange', f);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); };
  }, []);
  useEffect(() => {
    if (!fresh || busy) return;
    if (document.hidden) { location.reload(); return; }
    const f = () => { if (document.hidden) location.reload(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [fresh, busy]);
  return fresh;
}
