// GPS: telefonda Capacitor orqali, kompyuter brauzerida oddiy geolocation orqali.
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { useEffect, useState } from 'react';
import { inRegion } from './geo';
import type { LatLng } from './types';

export type GpsState = { pos: LatLng | null; error: string | null; speed?: number | null };

export function useGps(enabled = true, fixed: LatLng | null = null): GpsState {
  const [s, setS] = useState<GpsState>({ pos: null, error: null });
  useEffect(() => {
    if (!enabled) return;
    if (fixed) { setS({ pos: fixed, error: null }); return; }
    let watchId: string | number | null = null;
    let stopped = false;
    const ok = (lat: number, lng: number, speed?: number | null) => !stopped && setS(inRegion({ lat, lng }) ? { pos: { lat, lng }, error: null, speed: speed != null && speed >= 0 ? speed : null } : { pos: null, error: 'Siz Xorazmdan tashqaridasiz. Joyni ro‘yxatdan yoki xaritadan tanlang.' });
    const bad = (e?: unknown) => {
      const code = (e as { code?: number } | undefined)?.code;
      // 3 — vaqtincha signal yo'q: oxirgi ma'lum joy turaveradi
      if (!stopped) setS((o) => (code === 3 && o.pos ? o : { ...o, error: code === 1 ? 'Joylashuvga ruxsat berilmagan. Telefon sozlamasidan ruxsat bering yoki joyni ro‘yxatdan tanlang.' : 'GPS o‘chiq. Uni yoqing yoki joyni ro‘yxatdan tanlang.' }));
    };
    (async () => {
      try {
        if (Capacitor.isNativePlatform()) {
          const perm = await Geolocation.requestPermissions();
          if (perm.location === 'denied') return bad();
          watchId = await Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 20000 }, (p, err) => {
            if (err || !p) return bad();
            ok(p.coords.latitude, p.coords.longitude, p.coords.speed);
          });
        } else if ('geolocation' in navigator) {
          watchId = navigator.geolocation.watchPosition((p) => ok(p.coords.latitude, p.coords.longitude, p.coords.speed), bad, { enableHighAccuracy: true, timeout: 20000, maximumAge: 2000 });
        } else bad();
      } catch { bad(); }
    })();
    return () => {
      stopped = true;
      if (watchId == null) return;
      if (typeof watchId === 'string') Geolocation.clearWatch({ id: watchId });
      else navigator.geolocation.clearWatch(watchId);
    };
  }, [enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return s;
}

/** Oyna orqada qolganda brauzer taymerni sekinlashtiradi va mashina xaritadan yo'qolib qoladi. Worker ichidagi taymer sekinlashmaydi. */
export function ticker(f: () => void, ms: number): () => void {
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' }));
    const w = new Worker(url);
    let ok = false;
    w.onmessage = () => { ok = true; f(); };
    const spare = setInterval(() => { if (!ok) f(); }, ms); // worker taqiqlangan sahifada
    return () => { w.terminate(); URL.revokeObjectURL(url); clearInterval(spare); };
  } catch { const t = setInterval(f, ms); return () => clearInterval(t); }
}
/** Shu nom bilan faqat bitta oyna ishlaydi (birinchi ochilgani). Brauzer bilmasa, doim true. */
export function useOnlyTab(id: string | null): boolean {
  const [own, setOwn] = useState(true);
  useEffect(() => {
    const locks = navigator.locks;
    if (!id || !locks) { setOwn(true); return; }
    let free: () => void = () => {};
    const ctl = new AbortController(), wait = setTimeout(() => setOwn(false), 400);
    locks.request('ug-' + id, { signal: ctl.signal }, () => { clearTimeout(wait); setOwn(true); return new Promise<void>((r) => { free = r; }); }).catch(() => {});
    return () => { clearTimeout(wait); ctl.abort(); free(); };
  }, [id]);
  return own;
}

/** Ish paytida ekran o'chib qolmasin (o'chsa, buyurtma va joylashuv to'xtaydi). */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: { release: () => Promise<void> } | null = null;
    let dead = false;
    const get = async () => {
      if (dead || document.visibilityState !== 'visible') return;
      try { lock = await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* */ }
    };
    get();
    document.addEventListener('visibilitychange', get);
    return () => { dead = true; document.removeEventListener('visibilitychange', get); lock?.release().catch(() => {}); };
  }, [on]);
}

let sound: AudioContext | null = null;
export function audio(): AudioContext {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  sound ??= new Ctx();
  if (sound.state === 'suspended') sound.resume();
  return sound;
}
// Brauzer ovozga faqat ekranga tegilgandan keyin ruxsat beradi: birinchi tegishdayoq tayyorlab qo'yamiz
if (typeof window !== 'undefined') addEventListener('pointerdown', () => { try { audio(); } catch { /* */ } }, { passive: true });
/** Qisqa ovoz va tebranish — yangi buyurtma yoki "yetib keldim" xabari uchun. */
export function alertBeep() {
  try { navigator.vibrate?.([300, 120, 300]); } catch { /* */ }
  try {
    const ctx = audio();
    [0, 0.25].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.22);
    });
  } catch { /* */ }
}
