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
//   ROOT/msg/<buyurtmaId>/<xabarId> yo'lovchi va haydovchi yozishmasi
//   ROOT/pln/<rejaId>               rejali reys (haydovchi yozadi)
//   ROOT/bok/<rejaId>/<yo'lovchiId> rejali reysdan band qilingan joy (yo'lovchi yozadi)
//   ROOT/ask/<so'rovId>             bron so'rovi: yo'lovchi yozadi, haydovchi javob beradi
//   ROOT/tel/<buyurtmaId>/<kim>       shifrlangan telefon raqami
//   ROOT/loc/<buyurtmaId>           yo'lovchining turgan joyi, faqat haydovchisi o'qiy oladi (shifrlangan)
//   ROOT/sig/<buyurtmaId>/<kimga>/<kimdan>  qo'ng'iroq signali (shifrlangan, saqlanmaydi)
//   ROOT/stp/<bekatId>              haydovchi belgilagan bekat
//   ROOT/mst/<mahallaId>            mahallaning asosiy bekati (admin)
//   ROOT/cfg                        admin sozlamalari
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_CONFIG, TOPIC_ROOT } from './config';
import { assignWins, mergeOrder } from './dispatch';
import { coordFits, setCustomMahallas } from './mahallas';
import { setFoot } from './foot';
import { getKeys, type Keys } from './contact';
import { lineDistance } from './lines';
import { planAlive } from './plans';
import { connectMqtt, type Connect, type Status, type Transport } from './transport';
import type { Ask, Assign, Booking, Config, Decline, DriverPresence, ExtraStop, LatLng, Msg, Offer, Order, OrderView, Place, Plan, Profile } from './types';

interface Raw {
  drivers: Record<string, DriverPresence>;
  orders: Record<string, Order>;
  offers: Record<string, Offer>;
  assigns: Record<string, Assign>;
  declines: Record<string, Record<string, Decline>>;
  msgs: Record<string, Record<string, Msg>>;
  tels: Record<string, Record<string, string>>;
  plans: Record<string, Plan>;
  books: Record<string, Record<string, Booking>>;
  asks: Record<string, Ask>;
  mfy: Record<number, LatLng>;
  stops: Record<string, ExtraStop>;
  mains: Record<string, Place>;
  locs: Record<string, string>;
  cfg: Config;
}

const empty: Raw = { drivers: {}, orders: {}, offers: {}, assigns: {}, declines: {}, msgs: {}, tels: {}, plans: {}, books: {}, asks: {}, mfy: {}, stops: {}, mains: {}, locs: {}, cfg: DEFAULT_CONFIG };

/** Telefon xotirasi. Demo sahifada har bir "telefon" o'z nomi bilan saqlaydi va hech narsa brauzerda qolmaydi. */
export interface Kv { get: (k: string) => string | null; set: (k: string, v: string | null) => void }
export const phoneKv: Kv = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* */ } },
};
export const memoryKv = (init: Record<string, string> = {}): Kv => {
  const m = new Map(Object.entries(init));
  return { get: (k) => m.get(k) ?? null, set: (k, v) => { if (v == null) m.delete(k); else m.set(k, v); } };
};
export function readJson<T>(kv: Kv, k: string, d: T): T {
  try { return (JSON.parse(kv.get(k) || 'null') as T) ?? d; } catch { return d; }
}

const PROFILE_KEY = 'urganchga-profile';
const LAST_KEY = 'urganchga-last-'; // chiqib, qayta kirganda ism va mashina ma'lumoti saqlanib qoladi

export function newId(prefix: string) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export interface PhoneProps { connect?: Connect; kv?: Kv; fixedGps?: LatLng | null; demo?: boolean }

function useLiveValue({ connect = connectMqtt, kv = phoneKv, fixedGps = null, demo = false }: PhoneProps) {
  const [raw, setRaw] = useState<Raw>(empty);
  const [status, setStatus] = useState<Status>('ulanmoqda');
  const [profile, setProfileState] = useState<Profile | null>(() => readJson<Profile | null>(kv, PROFILE_KEY, null));
  const [now, setNow] = useState(Date.now());
  const tr = useRef<Transport | null>(null);
  const rawRef = useRef(raw);
  const [keys, setKeys] = useState<Keys | null>(null);
  useEffect(() => { getKeys(kv).then(setKeys); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const listeners = useRef(new Set<(orderId: string, to: string, from: string, body: string) => void>());
  const meRef = useRef(profile);
  meRef.current = profile;

  const apply = (path: string, val: unknown, retained: boolean) => {
    const parts = path.split('/');
    const next = applyMessage(rawRef.current, parts, val, retained);
    if (next !== rawRef.current) { rawRef.current = next; setRaw(next); }
  };

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let got: Set<string> | null = null; // qayta ulanganda kelgan yozuvlar
    let sweep: ReturnType<typeof setTimeout> | undefined;
    let first = true;
    const t = connect({
      onStatus: setStatus,
      onOpen: () => {
        clearTimeout(sweep);
        if (first) { first = false; return; }
        // Aloqa uzilgan paytda o'chirilgan yozuvlar qayta kelmaydi — ularni bu yerda ham olib tashlaymiz
        got = new Set();
        sweep = setTimeout(() => {
          const g = got; got = null;
          if (!g || !g.size) return;
          const r = rawRef.current;
          const keep = <T,>(kind: string, m: Record<string, T>) => Object.fromEntries(Object.entries(m).filter(([id]) => g.has(`${kind}/${id}`))) as Record<string, T>;
          const n = { ...r, drivers: keep('drv', r.drivers), orders: keep('ord', r.orders), offers: keep('ofr', r.offers), assigns: keep('asg', r.assigns), plans: keep('pln', r.plans), asks: keep('ask', r.asks), stops: keep('stp', r.stops), mains: keep('mst', r.mains),
            books: Object.fromEntries(Object.entries(r.books).map(([p, m]) => [p, Object.fromEntries(Object.entries(m).filter(([u]) => g.has(`bok/${p}/${u}`)))])) };
          rawRef.current = n;
          setRaw(n);
        }, 6000);
      },
      onMessage: (path, body, retained) => {
        got?.add(path);
        if (path.startsWith('sig/')) { const [, o, to, from] = path.split('/'); if (!retained && body) listeners.current.forEach((f) => f(o, to, from, body)); return; }
        let val: unknown = null;
        if (body) { try { val = JSON.parse(body); } catch { return; } }
        // Ikki haydovchi bir vaqtda olgan bo'lsa, yo'lovchi telefoni serverda g'olibni tiklab qo'yadi
        const [kind, id] = path.split('/');
        const cur = rawRef.current.assigns[id];
        if (kind === 'asg' && val && cur && !assignWins(val as Assign, cur)) {
          if (rawRef.current.orders[id]?.pid === meRef.current?.id) t.publish(path, JSON.stringify(cur));
          return;
        }
        apply(path, val, retained);
      },
    }, TOPIC_ROOT);
    tr.current = t;
    return () => { clearTimeout(sweep); t.close(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function publish(path: string, value: unknown, live = false) {
    // O'zimizda darhol ko'rsatamiz (server qaytarishini kutmasdan)
    apply(path, value ?? null, false);
    tr.current?.publish(path, value == null ? '' : JSON.stringify(value), live);
  }

  const orders: OrderView[] = useMemo(() => Object.values(raw.orders)
    .filter((o) => now - o.ts < 6 * 3600_000)
    .map((o) => mergeOrder(o, raw.assigns[o.id], raw.offers[o.id], raw.declines[o.id] ?? {}, now))
    .sort((a, b) => b.ts - a.ts), [raw, now]);
  const drivers = useMemo(() => Object.values(raw.drivers), [raw.drivers]);

  // Yo'nalishlarga haydovchilar belgilagan bekatlar qo'shiladi
  const cfg = useMemo<Config>(() => {
    // Mahallaning asosiy bekati: biriktirilgan yoki yaqinidan o'tadigan yo'nalishlarga (yo'ldan uzoqda bo'lsa, boardStops chiqarib tashlaydi)
    const mains = raw.cfg.lines.flatMap((l) => Object.entries(raw.mains).filter(([id, p]) => l.mfy?.includes(Number(id)) || lineDistance(l, p) < 3000).map(([id, p]): ExtraStop => ({ ...p, id: 'm' + id, lineId: l.id, by: 'admin', byName: 'Asosiy bekat', ts: 0, main: true })));
    const by = [...Object.values(raw.stops), ...mains];
    return by.length ? { ...raw.cfg, lines: raw.cfg.lines.map((l) => { const extra = by.filter((s) => s.lineId === l.id); return extra.length ? { ...l, extra } : l; }) } : raw.cfg;
  }, [raw.cfg, raw.stops, raw.mains]);

  setCustomMahallas(raw.cfg.mfyAdd);
  setFoot(raw.cfg.foot);
  const plans = useMemo(() => Object.values(raw.plans).filter((p) => planAlive(p, now)).sort((a, b) => a.at - b.at), [raw.plans, now]);

  const asks = useMemo(() => Object.values(raw.asks).filter((a) => a.at > now).sort((a, b) => a.at - b.at), [raw.asks, now]);

  // Boshqa tumanga tushib qolgan (adashib yuborilgan) nuqtalar hisobga olinmaydi
  const mfyCoords = useMemo(() => Object.fromEntries(Object.entries(raw.mfy).filter(([id, p]) => coordFits(Number(id), p))) as Record<number, LatLng>, [raw.mfy, raw.cfg.mfyAdd]); // eslint-disable-line react-hooks/exhaustive-deps

  function setProfile(p: Profile | null) {
    if (p) kv.set(LAST_KEY + p.role, JSON.stringify(p));
    kv.set(PROFILE_KEY, p ? JSON.stringify(p) : null);
    setProfileState(p);
  }

  return {
    status, now, profile, setProfile, kv, fixedGps, demo,
    lastProfile: (role: Profile['role']) => readJson<Profile | null>(kv, LAST_KEY + role, null),
    drivers, orders,
    cfg,
    /** Foydalanuvchilar tasdiqlagan mahalla joylari */
    mfyCoords,
    keys,
    /** Ochiq kalitim: buyurtma va qabulga qo'shiladi */
    pub: keys?.pub,
    sealedPhone: (orderId: string, who: string) => raw.tels[orderId]?.[who],
    sealedLoc: (orderId: string) => raw.locs[orderId] as string | undefined,
    sendLoc: (orderId: string, s: string | null) => publish(`loc/${orderId}`, s),
    sendPhone: (orderId: string, me: string, s: string) => publish(`tel/${orderId}/${me}`, s),
    sendSignal: (orderId: string, to: string, me: string, s: string) => tr.current?.publish(`sig/${orderId}/${to}/${me}`, s, false, true),
    onSignal: (f: (orderId: string, to: string, from: string, body: string) => void) => { listeners.current.add(f); return () => { listeners.current.delete(f); }; },
    plans,
    asks,
    publishAsk: (a: Ask) => publish(`ask/${a.id}`, a),
    clearAsk: (id: string) => publish(`ask/${id}`, null),
    bookings: (planId: string) => Object.values(raw.books[planId] ?? {}),
    publishPlan: (p: Plan) => publish(`pln/${p.id}`, p),
    clearPlan: (id: string) => { Object.keys(rawRef.current.books[id] ?? {}).forEach((u) => publish(`bok/${id}/${u}`, null)); publish(`pln/${id}`, null); },
    publishBooking: (b: Booking) => publish(`bok/${b.planId}/${b.pid}`, b),
    clearBooking: (planId: string, pid: string) => publish(`bok/${planId}/${pid}`, null),
    messages: (orderId: string) => Object.values(raw.msgs[orderId] ?? {}).sort((a, b) => a.ts - b.ts),
    sendMsg: (orderId: string, from: string, text: string) => { const id = newId('m'); publish(`msg/${orderId}/${id}`, { id, orderId, from, text: text.slice(0, 300), ts: Date.now() } satisfies Msg); },
    publishMfyCoord: (id: number, p: LatLng) => publish(`mfy/${id}`, { lat: Math.round(p.lat * 1e5) / 1e5, lng: Math.round(p.lng * 1e5) / 1e5 }),
    publishDriver: (d: DriverPresence) => publish(`drv/${d.id}`, d, true),
    publishOrder: (o: Order) => publish(`ord/${o.id}`, o),
    publishOffer: (o: Offer) => publish(`ofr/${o.orderId}`, o),
    publishAssign: (a: Assign) => publish(`asg/${a.orderId}`, a),
    publishDecline: (orderId: string, driverId: string, auto = false) => publish(`dec/${orderId}/${driverId}`, { ts: Date.now(), auto }),
    /** Haydovchi olgan buyurtmasidan voz kechdi: buyurtma yana qidiruvga qaytadi. */
    releaseOrder: (o: OrderView, driverId: string) => { if (rawRef.current.locs[o.id]) publish(`loc/${o.id}`, null); Object.keys(rawRef.current.tels[o.id] ?? {}).forEach((m) => publish(`tel/${o.id}/${m}`, null)); Object.keys(rawRef.current.msgs[o.id] ?? {}).forEach((m) => publish(`msg/${o.id}/${m}`, null)); publish(`dec/${o.id}/${driverId}`, { ts: Date.now() }); publish(`ofr/${o.id}`, null); publish(`asg/${o.id}`, null); },
    publishConfig: (c: Config) => publish('cfg', { ...c, lines: c.lines.map(({ extra: _x, ...l }) => l) }),
    /** Mahallalarning asosiy bekatlari */
    mains: raw.mains as Record<string, Place | undefined>,
    publishMain: (id: number, p: Place | null) => publish(`mst/${id}`, p && { lat: p.lat, lng: p.lng, label: p.label }),
    publishStop: (s: ExtraStop) => publish(`stp/${s.id}`, s),
    clearStop: (id: string) => publish(`stp/${id}`, null),
    /** Buyurtmaga tegishli hamma yozuvlarni serverdan o'chiradi. */
    clearOrder: (id: string) => {
      const r = rawRef.current;
      Object.keys(r.declines[id] ?? {}).forEach((d) => publish(`dec/${id}/${d}`, null));
      Object.keys(r.tels[id] ?? {}).forEach((m) => publish(`tel/${id}/${m}`, null));
      Object.keys(r.msgs[id] ?? {}).forEach((m) => publish(`msg/${id}/${m}`, null));
      if (r.locs[id]) publish(`loc/${id}`, null);
      publish(`ofr/${id}`, null);
      publish(`asg/${id}`, null);
      publish(`ord/${id}`, null);
    },
    clearDriver: (id: string) => publish(`drv/${id}`, null),
  };
}

export function applyMessage(r: Raw, parts: string[], val: unknown, retained: boolean): Raw {
  const [kind, id, sub] = parts;
  const put = <T,>(m: Record<string, T>, v: unknown = val): Record<string, T> => {
    const n = { ...m };
    if (v == null) delete n[id]; else n[id] = v as T;
    return n;
  };
  const put2 = <T,>(m: Record<string, Record<string, T>>) => {
    const n = { ...(m[id] ?? {}) };
    if (val == null) delete n[sub]; else n[sub] = val as T;
    return { ...m, [id]: n };
  };
  switch (kind) {
    // Telefon soatlari har xil: "qancha vaqt oldin" ni o'zimizning soatda hisoblaymiz
    case 'drv': return { ...r, drivers: put(r.drivers, val && { ...(val as DriverPresence), seen: retained ? (val as DriverPresence).ts : Date.now() }) };
    case 'ord': return { ...r, orders: put(r.orders) };
    case 'ofr': { const o = val as Offer | null; return { ...r, offers: put(r.offers, o && !retained ? { ...o, until: Date.now() + (o.until - o.ts) } : o) }; }
    case 'asg': return { ...r, assigns: put(r.assigns) };
    case 'dec': return { ...r, declines: put2(r.declines) };
    case 'tel': return { ...r, tels: put2(r.tels) };
    case 'loc': return { ...r, locs: put(r.locs) };
    case 'mst': return { ...r, mains: put(r.mains) };
    case 'stp': return { ...r, stops: put(r.stops) };
    case 'pln': return { ...r, plans: put(r.plans) };
    case 'ask': return { ...r, asks: put(r.asks) };
    case 'bok': return { ...r, books: put2(r.books) };
    case 'msg': return { ...r, msgs: put2(r.msgs) };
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
export function LiveProvider({ children, ...p }: PhoneProps & { children: ReactNode }) {
  const v = useLiveValue(p);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export function useLive(): Live {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLive faqat LiveProvider ichida');
  return v;
}
