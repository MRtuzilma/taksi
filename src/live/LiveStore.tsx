// JONLI MA'LUMOTLAR OMBORI
// Barcha telefonlar bitta xabar serveriga ulanadi. Har bir yozuv "retained" (server oxirgi holatni eslab qoladi),
// shuning uchun ilovani keyin ochgan haydovchi ham kutayotgan yo'lovchilarni darhol ko'radi.
//
// Mavzular (topic):
//   ROOT/drv/<haydovchiId>          haydovchi joylashuvi va holati
//   ROOT/ord/<buyurtmaId>           yo'lovchi buyurtmasi (faqat yo'lovchi yozadi)
//   ROOT/ofr/<buyurtmaId>           navbatdagi taklif kimga (yo'lovchi ilovasi boshqaradi)
//   ROOT/asg/<buyurtmaId>           kim oldi va safar holati (haydovchi va yo'lovchi)
//   ROOT/dec/<buyurtmaId>/<hayd.Id> haydovchi rad etgan
//   ROOT/cfg                        admin sozlamalari
import mqtt, { type MqttClient } from 'mqtt';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_CONFIG, MQTT_URL, TOPIC_ROOT } from './config';
import { mergeOrder } from './dispatch';
import type { Assign, Config, DriverPresence, LatLng, Offer, Order, OrderView, Profile } from './types';

interface Raw {
  drivers: Record<string, DriverPresence>;
  orders: Record<string, Order>;
  offers: Record<string, Offer>;
  assigns: Record<string, Assign>;
  declines: Record<string, string[]>;
  mfy: Record<number, LatLng>;
  cfg: Config;
}

const empty: Raw = { drivers: {}, orders: {}, offers: {}, assigns: {}, declines: {}, mfy: {}, cfg: DEFAULT_CONFIG };

const PROFILE_KEY = 'urganchga-profile';
export function loadProfile(): Profile | null {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch { return null; }
}
export function saveProfile(p: Profile | null) {
  try { if (p) localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); else localStorage.removeItem(PROFILE_KEY); } catch { /* */ }
}
export function newId(prefix: string) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function useLiveValue() {
  const [raw, setRaw] = useState<Raw>(empty);
  const [status, setStatus] = useState<'ulanmoqda' | 'ulandi' | 'uzildi'>('ulanmoqda');
  const [profile, setProfileState] = useState<Profile | null>(loadProfile);
  const [now, setNow] = useState(Date.now());
  const client = useRef<MqttClient | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const c = mqtt.connect(MQTT_URL, {
      clientId: newId('ug_'),
      reconnectPeriod: 3000,
      connectTimeout: 15000,
      clean: true,
    });
    client.current = c;
    c.on('connect', () => {
      setStatus('ulandi');
      c.subscribe(`${TOPIC_ROOT}/#`, { qos: 1 });
    });
    c.on('reconnect', () => setStatus('ulanmoqda'));
    c.on('close', () => setStatus('uzildi'));
    c.on('error', () => setStatus('uzildi'));
    c.on('message', (topic, payload) => {
      const parts = topic.slice(TOPIC_ROOT.length + 1).split('/');
      const text = payload.toString();
      let val: unknown = null;
      if (text) { try { val = JSON.parse(text); } catch { return; } }
      setRaw((r) => applyMessage(r, parts, val));
    });
    return () => { c.end(true); };
  }, []);

  function publish(path: string, value: unknown) {
    const c = client.current;
    const body = value == null ? '' : JSON.stringify(value);
    // O'zimizda darhol ko'rsatamiz (server qaytarishini kutmasdan)
    setRaw((r) => applyMessage(r, path.split('/'), value ?? null));
    c?.publish(`${TOPIC_ROOT}/${path}`, body, { qos: 1, retain: true });
  }

  const orders: OrderView[] = useMemo(() => {
    return Object.values(raw.orders)
      .filter((o) => now - o.ts < 6 * 3600_000)
      .map((o) => mergeOrder(o, raw.assigns[o.id], raw.offers[o.id], raw.declines[o.id] ?? []))
      .sort((a, b) => b.ts - a.ts);
  }, [raw, now]);

  return {
    status,
    now,
    profile,
    setProfile: (p: Profile | null) => { saveProfile(p); setProfileState(p); },
    drivers: Object.values(raw.drivers),
    orders,
    cfg: raw.cfg,
    /** Foydalanuvchilar tasdiqlagan mahalla joylari */
    mfyCoords: raw.mfy,
    publishMfyCoord: (id: number, p: LatLng) => publish(`mfy/${id}`, { lat: Math.round(p.lat * 1e5) / 1e5, lng: Math.round(p.lng * 1e5) / 1e5 }),
    publishDriver: (d: DriverPresence) => publish(`drv/${d.id}`, d),
    publishOrder: (o: Order) => publish(`ord/${o.id}`, o),
    publishOffer: (o: Offer) => publish(`ofr/${o.orderId}`, o),
    publishAssign: (a: Assign) => publish(`asg/${a.orderId}`, a),
    publishDecline: (orderId: string, driverId: string) => publish(`dec/${orderId}/${driverId}`, { ts: Date.now() }),
    publishConfig: (cfg: Config) => publish('cfg', cfg),
    /** Buyurtmaga tegishli hamma yozuvlarni serverdan o'chiradi. */
    clearOrder: (o: OrderView) => {
      publish(`ord/${o.id}`, null);
      publish(`ofr/${o.id}`, null);
      publish(`asg/${o.id}`, null);
      o.declined.forEach((d) => publish(`dec/${o.id}/${d}`, null));
    },
    clearDriver: (id: string) => publish(`drv/${id}`, null),
  };
}

function applyMessage(r: Raw, parts: string[], val: unknown): Raw {
  const [kind, id, sub] = parts;
  const put = <T,>(m: Record<string, T>): Record<string, T> => {
    const n = { ...m };
    if (val == null) delete n[id]; else n[id] = val as T;
    return n;
  };
  switch (kind) {
    case 'drv': return { ...r, drivers: put(r.drivers) };
    case 'ord': return { ...r, orders: put(r.orders) };
    case 'ofr': return { ...r, offers: put(r.offers) };
    case 'asg': return { ...r, assigns: put(r.assigns) };
    case 'dec': {
      const cur = r.declines[id] ?? [];
      const next = val == null ? cur.filter((x) => x !== sub) : cur.includes(sub) ? cur : [...cur, sub];
      return { ...r, declines: { ...r.declines, [id]: next } };
    }
    case 'mfy': {
      const n = { ...r.mfy };
      if (val == null) delete n[Number(id)]; else n[Number(id)] = val as LatLng;
      return { ...r, mfy: n };
    }
    case 'cfg': return { ...r, cfg: val ? { ...DEFAULT_CONFIG, ...(val as Config) } : DEFAULT_CONFIG };
    default: return r;
  }
}

type Live = ReturnType<typeof useLiveValue>;
const Ctx = createContext<Live | null>(null);
export function LiveProvider({ children }: { children: ReactNode }) {
  const v = useLiveValue();
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export function useLive(): Live {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLive faqat LiveProvider ichida');
  return v;
}
