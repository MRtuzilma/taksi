// GPS: telefonda Capacitor orqali, kompyuter brauzerida oddiy geolocation orqali.
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { useEffect, useState } from 'react';
import type { LatLng } from './types';

export type GpsState = { pos: LatLng | null; error: string | null };

export function useGps(enabled = true): GpsState {
  const [s, setS] = useState<GpsState>({ pos: null, error: null });
  useEffect(() => {
    if (!enabled) return;
    let watchId: string | number | null = null;
    let stopped = false;
    const ok = (lat: number, lng: number) => !stopped && setS({ pos: { lat, lng }, error: null });
    const bad = () => !stopped && setS((o) => ({ ...o, error: 'Joylashuv aniqlanmadi. Telefon sozlamalarida GPS va ilovaga ruxsatni yoqing yoki joyni xaritadan belgilang.' }));
    (async () => {
      try {
        if (Capacitor.isNativePlatform()) {
          const perm = await Geolocation.requestPermissions();
          if (perm.location === 'denied') return bad();
          watchId = await Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 20000 }, (p, err) => {
            if (err || !p) return bad();
            ok(p.coords.latitude, p.coords.longitude);
          });
        } else if ('geolocation' in navigator) {
          watchId = navigator.geolocation.watchPosition((p) => ok(p.coords.latitude, p.coords.longitude), bad, { enableHighAccuracy: true, timeout: 20000 });
        } else bad();
      } catch { bad(); }
    })();
    return () => {
      stopped = true;
      if (watchId == null) return;
      if (typeof watchId === 'string') Geolocation.clearWatch({ id: watchId });
      else navigator.geolocation.clearWatch(watchId);
    };
  }, [enabled]);
  return s;
}

/** Qisqa ovoz va tebranish — yangi buyurtma yoki "yetib keldim" xabari uchun. */
export function alertBeep() {
  try { navigator.vibrate?.([300, 120, 300]); } catch { /* */ }
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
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
