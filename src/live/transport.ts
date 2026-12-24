// XABAR TASHISH: haqiqiy ilovada MQTT serveri, demo sahifada esa bitta oynaning ichida.
import mqtt from 'mqtt';
import { MQTT_URL } from './config';

export type Status = 'ulanmoqda' | 'ulandi' | 'uzildi';
export interface Handlers {
  onStatus: (s: Status) => void;
  /** Ulanganda (qayta ulanganda ham) chaqiriladi: server hamma saqlangan yozuvni qaytadan yuboradi. */
  onOpen: () => void;
  onMessage: (path: string, body: string, retained: boolean) => void;
}
export interface Transport {
  /** once=true: server saqlamaydi (qo'ng'iroq signallari). live=true: tez eskiradigan xabar (joylashuv) — internet yo'q paytda navbatga yig'ilmaydi. */
  publish: (path: string, body: string, live?: boolean, once?: boolean) => void;
  close: () => void;
}
export type Connect = (h: Handlers, root: string) => Transport;

export const connectMqtt: Connect = (h, root) => {
  const c = mqtt.connect(MQTT_URL, {
    clientId: 'ug_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    reconnectPeriod: 3000,
    connectTimeout: 15000,
    clean: true,
  });
  c.on('connect', () => { h.onOpen(); h.onStatus('ulandi'); c.subscribe(`${root}/#`, { qos: 1 }); });
  c.on('close', () => h.onStatus('uzildi'));
  c.on('reconnect', () => h.onStatus('ulanmoqda'));
  c.on('error', () => h.onStatus('uzildi'));
  c.on('message', (t, p, pkt) => h.onMessage(t.slice(root.length + 1), p.toString(), !!pkt.retain));
  return {
    publish: (path, body, live, once) => { if (live && !c.connected) return; c.publish(`${root}/${path}`, body, { qos: live ? 0 : 1, retain: !once }); },
    close: () => { c.end(true); },
  };
};

/** Bitta sahifadagi bir nechta "telefon" uchun ichki server. */
export function localBus(init: Record<string, unknown> = {}): Connect {
  const kept = new Map<string, string>(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]));
  const subs = new Set<Handlers>();
  return (h) => {
    subs.add(h);
    const t = setTimeout(() => { h.onOpen(); h.onStatus('ulandi'); kept.forEach((b, p) => h.onMessage(p, b, true)); }, 0);
    return {
      publish: (path, body, _live, once) => {
        if (once) { /* saqlanmaydi */ } else if (body) kept.set(path, body); else kept.delete(path);
        setTimeout(() => subs.forEach((s) => s.onMessage(path, body, false)), 40);
      },
      close: () => { clearTimeout(t); subs.delete(h); },
    };
  };
}
