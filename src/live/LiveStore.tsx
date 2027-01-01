// JONLI MA'LUMOTLAR OMBORI
// Barcha telefonlar bitta xabar serveriga ulanadi. Har bir yozuv "retained" (server oxirgi holatni eslab qoladi),
// shuning uchun ilovani keyin ochgan haydovchi ham kutayotgan yo'lovchilarni darhol ko'radi.
//
// Mavzular (topic):
//   ROOT/drv/<haydovchiId>          haydovchi joylashuvi va holati
//   ROOT/ord/<buyurtmaId>           yo'lovchi buyurtmasi (faqat yo'lovchi yozadi)
//   ROOT/ofr/<buyurtmaId>           navbatdagi taklif kimga (yo'lovchi ilovasi boshqaradi)
//   ROOT/cam/<id>                   kamera yoki svetofor (admin)
//   ROOT/joy/<joyId>                qo'shilgan joy yoki yo'lovchi taklifi
//   ROOT/mtr/<buyurtmaId>           yurgan masofa va kutish (faqat haydovchi)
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
//   ROOT/lin/<yo'nalishId>         yo'nalish (har biri alohida: bir admin boshqasinikini o'chirib yubormaydi)
//   ROOT/fot/<yo'lakId>             piyodalar yo'lagi
//   ROOT/rod/<id>                  avtomobil yo'li tuzatishi (admin)
//   ROOT/yog/<kim>                 «hozir yomg'ir yog'yaptimi» javoblari (rain.ts), joyi 2 km gacha yaxlitlangan
//   ROOT/yur/<haydovchiId>          o'rganilgan yo'llar: loydan o'tgan bo'laklari va aytilgandan boshqacha yurgan chorrahalari (learn.ts)
//   ROOT/rat/<kimga>/<buyurtmaId>   baho (1-5 yulduz): yo'lovchi haydovchiga, haydovchi yo'lovchiga
//   ROOT/wnt/<id>                  vaqtga yozilish: yo'lovchi yozadi, haydovchi qabul qilsa reysga o'tadi
//   ROOT/use/<yo'lovchiId>          qaysi tarif necha marta chaqirilgani, oylar bo'yicha
//   ROOT/lst/<haydovchiId>/<buyurtmaId>  mashinada qolib ketgan buyum: yo'lovchi yozadi, haydovchi «Xo'p» bosadi
//   ROOT/wx/urganch                hozirgi ob-havo (birinchi bo'lib so'ragan qurilma hammaga tarqatadi)
//   ROOT/act/<haydovchiId>          intizomi: voz kechgan va ketma-ket bajargan safarlari
//   ROOT/pul/<kimniki>/<yozuvId>   hisob yozuvi (pul.ts): o'chirilmaydi, balans ularning yig'indisi
//   ROOT/phn/<belgi>               shu telefon raqami oldin ro'yxatdan o'tgan (raqamning o'zi ham, egasi ham yozilmaydi)
//   ROOT/inv/<belgi>               taklif bilan kelib, raqamini yozgan odam (30 kun): shu raqam ro'yxatdan o'tsa, kim chaqirgani aniq
//   ROOT/ref/<belgi>               do'st taklifi: kim chaqirgani
//   ROOT/gam/<o'yin>/<belgi>        yutuqli o'yin qatnashchisi (o'chirilmaydi)
//   ROOT/gmk/<o'yin>/<belgi>        shu telefon chipta olgan (qaysi chipta ekani yozilmaydi)
//   ROOT/gwn/<o'yin>/<belgi>        g'olib (o'chirilmaydi)
//   ROOT/blk/<haydovchiId>/<kim-kun>  «chorniy»: yo'nalishdagi haydovchi begona mashinaga bosgan (bir kunda bir marta)
//   ROOT/blv/<haydovchiId>/<kim-kun>  chorniydan chiqarishni so'ragan haydovchi
//   ROOT/dmd/<tasodifiy>            bir telefonning bir kunlik talab yozuvlari: kimligi yo'q, joyi 500 m gacha yaxlitlangan. D<kun> — admin jamlagani (62 kun)
//   ROOT/cnt/<haydovchiId>          kuniga nechta safar va odam (oxirgi 35 kun)
//   ROOT/pas/<haydovchiId>/<yo'nalish>  yo'nalishga birinchi qo'shilgan vaqti va parol kiritgani
//   ROOT/reg/<haydovchiId>          haydovchilar ro'yxati (telefonning faqat oxirgi 4 raqami bilan)
//   ROOT/cfg                        admin sozlamalari
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_CONFIG, TOPIC_ROOT } from './config';
import { mineLive, pubDrivers, pubLines, svcOf } from './svc';
import { assignWins, avgStars, driverStars, mergeOrder } from './dispatch';
import { setRoads, setWet } from './offlineRouter';
import { learnedTurns, openDirt, softFix } from './learn';
import { mudMap, saysOf, sinceAt } from './rain';
import { coordFits, setCustomMahallas } from './mahallas';
import { setFoot } from './foot';
import { getKeys, type Keys } from './contact';
import { autoSur, readWeather } from './market';
import { lineDistance } from './lines';
import { planAlive } from './plans';
import { dayKey, giftRow, INV_MAX, inviterOf, invLive, phoneTag, pulOf, refRows } from './pul';
import { connectMqtt, type Connect, type Status, type Transport } from './transport';
import { addRow, compact, DAYS, type Dmd, type History, type Row } from './forecast';
import { lockCfg, lockState, shareWith } from './lock';
import { activeBlacks, blackCfg, blackKey, votersOf } from './queue';
import type { Ask, Black, BlackVote, Carried, Assign, Booking, Cam, Config, Decline, DriverPresence, ExtraStop, FootPath, GameEntry, GameWin, Invite, LatLng, LinePass, Act, Line, Lost, Meter, Money, Msg, Offer, Order, OrderView, Place, Plan, Profile, Reg, Spot, RoadFix, Yog, Yur, Star, Tier, Usage, Want, Weather } from './types';

interface Raw {
  drivers: Record<string, DriverPresence>;
  orders: Record<string, Order>;
  offers: Record<string, Offer>;
  assigns: Record<string, Assign>;
  mets: Record<string, Meter>;
  yurs: Record<string, Yur>;
  yogs: Record<string, Yog>;
  spots: Record<string, Spot>;
  cams: Record<string, Cam>;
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
  lin: Record<string, Line>;
  fot: Record<string, FootPath>;
  rod: Record<string, RoadFix>;
  rats: Record<string, Record<string, Star>>;
  uses: Record<string, Usage>;
  wants: Record<string, Want>;
  acts: Record<string, Act>;
  losts: Record<string, Record<string, Lost>>;
  wx: Record<string, Weather>;
  pul: Record<string, Record<string, Money>>;
  reg: Record<string, Reg>;
  blk: Record<string, Record<string, Black>>;
  blv: Record<string, Record<string, BlackVote>>;
  cnt: Record<string, Carried>;
  dmd: History;
  pas: Record<string, Record<string, LinePass>>;
  phn: Record<string, { ts: number }>;
  ref: Record<string, Invite>;
  inv: Record<string, Invite>;
  gam: Record<string, Record<string, GameEntry>>;
  gwn: Record<string, Record<string, GameWin>>;
  gmk: Record<string, Record<string, { k: 1 }>>;
  cfg: Config;
}

const empty: Raw = { drivers: {}, orders: {}, offers: {}, assigns: {}, mets: {}, yurs: {}, yogs: {}, spots: {}, cams: {}, declines: {}, msgs: {}, tels: {}, plans: {}, books: {}, asks: {}, mfy: {}, stops: {}, mains: {}, locs: {}, lin: {}, fot: {}, rod: {}, rats: {}, uses: {}, wants: {}, acts: {}, losts: {}, wx: {}, pul: {}, reg: {}, blk: {}, blv: {}, cnt: {}, dmd: {}, pas: {}, phn: {}, ref: {}, inv: {}, gam: {}, gwn: {}, gmk: {}, cfg: DEFAULT_CONFIG };

/** Telefon xotirasi. Demo sahifada har bir "telefon" o'z nomi bilan saqlaydi va hech narsa brauzerda qolmaydi. */
export interface Kv { get: (k: string) => string | null; set: (k: string, v: string | null) => void }
// Kim bo'lib kirgani har bir oynada alohida: bitta brauzerda yo'lovchi, Damas va taksi yonma-yon ochilsa ham aralashmaydi
const TAB = new Set(['urganchga-profile', 'ug-my-order', 'ug-driver-dir', 'ug-driver-off', 'ug-vehicle', 'ug-stop-info', 'ug-for-phone']);
export const phoneKv: Kv = {
  get: (k) => { try { return (TAB.has(k) ? sessionStorage.getItem(k) : null) ?? localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { for (const s of TAB.has(k) ? [sessionStorage, localStorage] : [localStorage]) if (v == null) s.removeItem(k); else s.setItem(k, v); } catch { /* */ } },
};
export const memoryKv = (init: Record<string, string> = {}): Kv => {
  const m = new Map(Object.entries(init));
  return { get: (k) => m.get(k) ?? null, set: (k, v) => { if (v == null) m.delete(k); else m.set(k, v); } };
};
export function readJson<T>(kv: Kv, k: string, d: T): T {
  try { return (JSON.parse(kv.get(k) || 'null') as T) ?? d; } catch { return d; }
}

const NET_KEY = 'ug-net'; // yo'nalishlar va narxlar nusxasi: internet kelguncha ham, server yo'qotib qo'ysa ham ishlaydi
const PROFILE_KEY = 'urganchga-profile';
const REF_KEY = 'ug-ref';
const LAST_KEY = 'urganchga-last-'; // chiqib, qayta kirganda ism va mashina ma'lumoti saqlanib qoladi

const NONE = {};
/** "2026-12": n oy oldingi */
const month = (n: number) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export function newId(prefix: string) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export interface PhoneProps { connect?: Connect; kv?: Kv; fixedGps?: LatLng | null; demo?: boolean }

function useLiveValue({ connect = connectMqtt, kv = phoneKv, fixedGps = null, demo = false }: PhoneProps) {
  const [raw, setRaw] = useState<Raw>(() => { const c = readJson<Partial<Pick<Raw, 'lin' | 'fot' | 'rod' | 'mfy' | 'cfg' | 'spots' | 'cams'>>>(kv, NET_KEY, {}); return { ...empty, lin: c.lin ?? {}, fot: c.fot ?? {}, rod: c.rod ?? {}, spots: c.spots ?? {}, cams: c.cams ?? {}, mfy: c.mfy ?? {}, cfg: { ...DEFAULT_CONFIG, ...c.cfg } }; });
  // DO'ST TAKLIFI: havola (?do=<raqam>) orqali birinchi marta kirgan qurilmada eslab qolinadi
  useState(() => { try { const by = new URLSearchParams(location.search).get('do'); if (!demo && by && /^[a-z0-9]{8,24}$/.test(by) && !kv.get(PROFILE_KEY) && !kv.get(LAST_KEY + 'driver') && !kv.get(LAST_KEY + 'passenger')) kv.set(REF_KEY, by); } catch { /* */ } });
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

  const heard = useRef(new Set<string>()); // serverdan kelgan yozuvlar
  const [ready, setReady] = useState(false); // serverdagi hamma yozuv kelib bo'ldi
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
    let sweep: ReturnType<typeof setTimeout> | undefined, calm: ReturnType<typeof setTimeout> | undefined;
    let first = true;
    const t = connect({
      onStatus: setStatus,
      onOpen: () => {
        clearTimeout(sweep);
        // Qayta ulanganda ham tekshiriladi: server yozuvlarni yo'qotgan bo'lsa, admin sahifasi tiklaydi
        heard.current.clear(); setReady(false);
        clearTimeout(calm); calm = setTimeout(() => setReady(true), 3500);
        if (first) { first = false; return; }
        // Aloqa uzilgan paytda o'chirilgan yozuvlar qayta kelmaydi — ularni bu yerda ham olib tashlaymiz
        got = new Set();
        sweep = setTimeout(() => {
          const g = got; got = null;
          if (!g || !g.size) return;
          const r = rawRef.current;
          const keep = <T,>(kind: string, m: Record<string, T>) => Object.fromEntries(Object.entries(m).filter(([id]) => g.has(`${kind}/${id}`))) as Record<string, T>;
          const n = { ...r, drivers: keep('drv', r.drivers), orders: keep('ord', r.orders), offers: keep('ofr', r.offers), assigns: keep('asg', r.assigns), mets: keep('mtr', r.mets), plans: keep('pln', r.plans), asks: keep('ask', r.asks), wants: keep('wnt', r.wants), stops: keep('stp', r.stops), mains: keep('mst', r.mains),
            books: Object.fromEntries(Object.entries(r.books).map(([p, m]) => [p, Object.fromEntries(Object.entries(m).filter(([u]) => g.has(`bok/${p}/${u}`)))])) };
          rawRef.current = n;
          setRaw(n);
        }, 6000);
      },
      onMessage: (path, body, retained) => {
        got?.add(path); heard.current.add(path);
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
        // Serverda bizdagidan eski yozuv turibdi: admin tiklaganda yangisi yuborilsin
        if ((kind === 'lin' || kind === 'fot' || kind === 'rod') && val && ((val as Line).v ?? 0) < (rawRef.current[kind][id]?.v ?? 0)) heard.current.delete(path);
      },
    }, TOPIC_ROOT);
    tr.current = t;
    return () => { clearTimeout(sweep); clearTimeout(calm); t.close(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function publish(path: string, value: unknown, live = false) {
    // O'zimizda darhol ko'rsatamiz (server qaytarishini kutmasdan)
    apply(path, value ?? null, false);
    tr.current?.publish(path, value == null ? '' : JSON.stringify(value), live);
  }

  // Yo'nalish, yo'lak va narxlar nusxasi shu qurilmada saqlanadi
  useEffect(() => { const t = setTimeout(() => kv.set(NET_KEY, JSON.stringify({ lin: raw.lin, fot: raw.fot, rod: raw.rod, mfy: raw.mfy, spots: raw.spots, cams: raw.cams, cfg: { ...raw.cfg, splash: undefined } })), 500); return () => clearTimeout(t); }, [raw.lin, raw.fot, raw.rod, raw.mfy, raw.spots, raw.cams, raw.cfg]); // eslint-disable-line react-hooks/exhaustive-deps
  // HISOB NUSXASI: server yozuvni yo'qotsa ham pul yo'qolmaydi. Har kim o'zinikini, admin hammanikini saqlaydi va yo'qolganini tiklaydi
  const [boss, setBoss] = useState(false);
  const pulKey = boss ? 'ug-pul-all' : profile ? 'ug-pul-' + profile.id : null;
  const pulMine = boss ? raw.pul : profile ? raw.pul[profile.id] : undefined;
  useEffect(() => {
    if (!ready || !pulKey) return;
    const old = boss ? readJson<Raw['pul']>(kv, pulKey, {}) : { [profile!.id]: readJson<Record<string, Money>>(kv, pulKey, {}) };
    for (const [u, w] of Object.entries(old)) for (const [id, m] of Object.entries(w)) if (!rawRef.current.pul[u]?.[id]) publish(`pul/${u}/${id}`, m);
  }, [ready, pulKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!ready || !pulKey || !pulMine) return; const t = setTimeout(() => kv.set(pulKey, JSON.stringify(pulMine)), 400); return () => clearTimeout(t); }, [ready, pulKey, pulMine]); // eslint-disable-line react-hooks/exhaustive-deps
  // RAQAM YANGIMI: taklif va boshlang'ich summa faqat birinchi marta ro'yxatdan o'tgan telefon raqamiga beriladi
  const [tag, setTag] = useState<string | null>(null), [invited, setInvited] = useState<'new' | 'old' | null>(null);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!ready || !profile) return;
    let off = false;
    phoneTag(profile.phone).then((t) => {
      if (off) return;
      setTag(t);
      if (!t) return;
      const key = 'ug-join-' + profile.id, had = !!rawRef.current.phn[t], known = kv.get(key), isNew = known ? known === 'new' : !had;
      if (!had) publish(`phn/${t}`, { ts: Date.now() });
      setFresh(isNew);
      if (known) return;
      kv.set(key, isNew ? 'new' : 'old');
      const by = inviterOf(rawRef.current.inv[t], kv.get(REF_KEY), Date.now());
      if (!by) return;
      kv.set(REF_KEY, null);
      if (isNew && by !== profile.id) { const p = pulOf(rawRef.current.cfg.pul); publish(`ref/${t}`, { by, ts: Date.now(), ...(p.cash && p.ref > 0 ? {} : { no: true }) } satisfies Invite); };
      setInvited(isNew && by !== profile.id ? 'new' : 'old');
    });
    return () => { off = true; };
  }, [ready, profile?.id, profile?.phone]); // eslint-disable-line react-hooks/exhaustive-deps
  // Yangi haydovchiga admin belgilagan summa o'zi tushadi
  useEffect(() => {
    if (!ready || profile?.role !== 'driver') return;
    const row = giftRow(rawRef.current.pul[profile.id], pulOf(rawRef.current.cfg.pul), profile.id, fresh, Date.now());
    if (row) publish(`pul/${profile.id}/${row[0]}`, row[1]);
  }, [ready, fresh, profile?.id, raw.cfg.pul]); // eslint-disable-line react-hooks/exhaustive-deps
  // Haydovchi ro'yxatda turadi: ishda bo'lmasa ham admin topib, hisobini to'ldiradi
  useEffect(() => {
    if (!ready || profile?.role !== 'driver') return;
    // Shu yo'nalishda qachondan beri ishlayotgani: yo'nalish almashsa, qaytadan sanaladi. Nusxasi telefonda ham turadi
    const old = rawRef.current.reg[profile.id], mine = readJson<{ l?: string; t: number }>(kv, 'ug-line-since-' + profile.id, { t: 0 });
    const since = !profile.lineId ? undefined : old?.lineId === profile.lineId && old.since ? old.since : mine.l === profile.lineId && mine.t ? mine.t : Date.now();
    if (since) kv.set('ug-line-since-' + profile.id, JSON.stringify({ l: profile.lineId, t: since }));
    const r: Reg = { since, id: profile.id, name: profile.name, plate: profile.plate ?? '', vehicle: profile.vehicle!, model: profile.model, color: profile.color, p4: profile.phone?.slice(-4), lineId: profile.lineId, mh: profile.mahallaId, ts: Date.now() }, was = rawRef.current.reg[profile.id];
    if (r.lineId && !rawRef.current.pas[r.id]?.[r.lineId]) { const k = `ug-pas-${r.id}-${r.lineId}`, p = readJson<LinePass>(kv, k, { f: since ?? Date.now() }); kv.set(k, JSON.stringify(p)); publish(`pas/${r.id}/${r.lineId}`, p); } // telefondagi nusxa: server kech javob bersa, kiritilgan parol o'chib ketmaydi
    if (!was || r.ts - was.ts > 12 * 3600_000 || (Object.keys({ ...was, ...r }) as (keyof Reg)[]).some((k) => k !== 'ts' && r[k] !== was[k])) publish(`reg/${r.id}`, r);
  }, [ready, profile]); // eslint-disable-line react-hooks/exhaustive-deps
  /** ADMIN ochilganda: serverda yo'qolgan yoki eskirgan yo'nalishlar shu nusxadan tiklanadi, eski ko'rinishdagilari yangisiga o'tkaziladi */
  function heal() {
    setBoss(true);
    const r = rawRef.current;
    for (const l of r.cfg.lines) if (!r.lin[l.id]) publish(`lin/${l.id}`, { ...l, v: 1 });
    for (const f of r.cfg.foot ?? []) if (!r.fot[f.id]) publish(`fot/${f.id}`, { ...f, v: 1 });
    for (const [k, m] of [['lin', r.lin], ['fot', r.fot], ['rod', r.rod], ['mfy', r.mfy], ['joy', r.spots], ['cam', r.cams]] as const) for (const [id, x] of Object.entries(m)) if (!heard.current.has(`${k}/${id}`)) publish(`${k}/${id}`, x);
    for (const [d, m] of Object.entries(r.blk)) for (const [k, b] of Object.entries(m)) if (Date.now() - b.ts > 30 * 86400_000) publish(`blk/${d}/${k}`, null); // eski chorniylar
    for (const x of Object.values(r.rod)) if (!x.del && x.till && Date.now() > x.till + 86400_000) publish(`rod/${x.id}`, { id: x.id, kind: 'add', pts: [], del: true, v: Date.now() } satisfies RoadFix);
    for (const [d, y] of Object.entries(r.yogs)) if (Date.now() - y.ts > 3 * 86400_000) publish(`yog/${d}`, null);
    for (const [t, x] of Object.entries(r.inv)) if (!invLive(x, Date.now())) publish(`inv/${t}`, null);
    for (const [d, m] of Object.entries(r.blv)) for (const [k, b] of Object.entries(m)) if (Date.now() - b.ts > 30 * 86400_000) publish(`blv/${d}/${k}`, null);
    if (r.cfg.lines.length || r.cfg.foot?.length || (r.cfg.v && !heard.current.has('cfg'))) publish('cfg', { ...r.cfg, lines: [], foot: undefined, roads: undefined, v: r.cfg.v ?? 1 });
  }

  const orders: OrderView[] = useMemo(() => Object.values(raw.orders)
    .filter((o) => now - o.ts < 6 * 3600_000)
    .map((o) => mergeOrder(o, raw.assigns[o.id], raw.offers[o.id], raw.declines[o.id] ?? {}, now, raw.mets[o.id]))
    .sort((a, b) => b.ts - a.ts), [raw, now]);
  const drivers = useMemo(() => Object.values(raw.drivers), [raw.drivers]);

  // Yo'nalishlarga haydovchilar belgilagan bekatlar qo'shiladi
  // Yo'nalishlar: alohida saqlanganlari, ustiga eski ko'rinishda (sozlama ichida) turganlari
  // OB-HAVO: 20 daqiqadan eskirgan bo'lsa, birinchi ulgurgan qurilma so'rab, hammaga tarqatadi
  useEffect(() => {
    if (!ready || demo) return;
    const look = () => { if (document.hidden || Date.now() - (rawRef.current.wx.urganch?.ts ?? 0) < 20 * 60_000) return; readWeather().then((w) => { if (w && w.ts - (rawRef.current.wx.urganch?.ts ?? 0) > 15 * 60_000) publish('wx/urganch', w); }); };
    const a = setTimeout(look, 500 + Math.random() * 4000), t = setInterval(look, 120_000 + Math.random() * 60_000);
    return () => { clearTimeout(a); clearInterval(t); };
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const weather = raw.wx.urganch && raw.wx.urganch.ts < now + 600_000 ? raw.wx.urganch : null;
  const sky = JSON.stringify(autoSur(weather, raw.cfg.auto, now)); // o'zgargandagina qayta hisoblanadi
  const gone = Object.values(raw.rod).filter((x) => x.till && x.till <= now).map((x) => x.id).sort().join(); // vaqti tugagan belgilar o'zi yo'qoladi
  const net = useMemo<Config>(() => ({
    ...raw.cfg,
    sur: [...(raw.cfg.sur ?? []).filter((s) => s.k === 'fuel' || s.k === 'gas'), ...JSON.parse(sky)],
    lines: [...raw.cfg.lines.filter((l) => !raw.lin[l.id]), ...Object.values(raw.lin).filter((l) => !l.del)].sort((a, b) => a.no - b.no),
    foot: [...(raw.cfg.foot ?? []).filter((f) => !raw.fot[f.id]), ...Object.values(raw.fot).filter((f) => !f.del)],
    roads: Object.values(raw.rod).filter((x) => !x.del && !gone.split(',').includes(x.id)),
  }), [raw.cfg, raw.lin, raw.fot, raw.rod, gone, sky]);
  // AQLLI YO'L: haydovchilar yurishidan o'rganilgan chorrahalar va yomg'irdan keyingi loy. Ikkalasi ham hamma telefonda bir xil chiqadi
  const slot = Math.floor(now / 300_000), learned = useMemo(() => learnedTurns(raw.yurs, raw.cfg.learnCars, now, (id) => !!raw.rod[id]), [raw.yurs, raw.cfg.learnCars, raw.rod, slot]); // eslint-disable-line react-hooks/exhaustive-deps
  const says = useMemo(() => saysOf(raw.yogs, now), [raw.yogs, slot]); // eslint-disable-line react-hooks/exhaustive-deps
  const mud = useMemo(() => mudMap(weather, raw.cfg, says, now), [weather, raw.cfg.mud, raw.cfg.mudAt, says, slot]); // eslint-disable-line react-hooks/exhaustive-deps
  const mudAt = mud.last, mudZone = useMemo(() => Object.entries(mud.own).map(([k, t]) => k + (t ? '+' : '-')).sort().join(' ') + (mud.base ? '*' : ''), [mud]), opened = useMemo(() => (mudAt ? openDirt(raw.yurs, (p) => sinceAt(mud, p), raw.cfg.mudCars) : []), [raw.yurs, mud, raw.cfg.mudCars]); // eslint-disable-line react-hooks/exhaustive-deps
  const roadsAll = useMemo(() => [...(net.roads ?? []), ...softFix(learned)], [net.roads, learned]);
  setRoads(roadsAll); // yo'nalish chiziqlari ham yangi yo'llar bilan qayta hisoblanadi
  setWet(!!mudAt, opened, (p) => sinceAt(mud, p) > 0, mudZone);
  const cfg = useMemo<Config>(() => {
    // Mahallaning asosiy bekati: biriktirilgan yoki yaqinidan o'tadigan yo'nalishlarga (yo'ldan uzoqda bo'lsa, boardStops chiqarib tashlaydi)
    const mains = net.lines.flatMap((l) => Object.entries(raw.mains).filter(([id, p]) => l.mfy?.includes(Number(id)) || lineDistance(l, p) < 3000).map(([id, p]): ExtraStop => ({ ...p, id: 'm' + id, lineId: l.id, by: 'admin', byName: 'Asosiy bekat', ts: 0, main: true })));
    const by = [...Object.values(raw.stops), ...mains];
    return by.length ? { ...net, lines: net.lines.map((l) => { const extra = by.filter((s) => s.lineId === l.id); return extra.length ? { ...l, extra } : l; }) } : net;
  }, [net, raw.stops, raw.mains]);

  setCustomMahallas(raw.cfg.mfyAdd);
  setFoot(net.foot);
  const plans = useMemo(() => Object.values(raw.plans).filter((p) => planAlive(p, now)).sort((a, b) => a.at - b.at), [raw.plans, now]);

  const asks = useMemo(() => Object.values(raw.asks).filter((a) => a.at > now).sort((a, b) => a.at - b.at), [raw.asks, now]);

  const wants = useMemo(() => Object.values(raw.wants).filter((w) => w.at > now).sort((a, b) => a.at - b.at || a.ts - b.ts), [raw.wants, now]);

  // Boshqa tumanga tushib qolgan (adashib yuborilgan) nuqtalar hisobga olinmaydi
  const mfyCoords = useMemo(() => Object.fromEntries(Object.entries(raw.mfy).filter(([id, p]) => coordFits(Number(id), p))) as Record<number, LatLng>, [raw.mfy, raw.cfg.mfyAdd]); // eslint-disable-line react-hooks/exhaustive-deps

  const tierUse = useMemo(() => {
    const out: Record<Tier, number> = { damas: 0, birga: 0, butun: 0, komfort: 0 };
    for (const u of Object.values(raw.uses)) for (const m of [month(0), month(1)]) for (const [t, n] of Object.entries(u?.[m] ?? {})) if (t in out) out[t as Tier] += n ?? 0;
    return out;
  }, [raw.uses]);

  function setProfile(p: Profile | null) {
    if (p) kv.set(LAST_KEY + p.role, JSON.stringify(p));
    kv.set(PROFILE_KEY, p ? JSON.stringify(p) : null);
    setProfileState(p);
  }

  return {
    status, now, profile, setProfile, kv, fixedGps, demo,
    lastProfile: (role: Profile['role']) => readJson<Profile | null>(kv, LAST_KEY + role, null),
    drivers, orders,
    bootOf: (id?: string) => raw.drivers[id ?? '']?.boot ?? 0,
    cfg, weather, learned, mudAt, says, opened: opened.length,
    yogOf: (id: string): Yog | undefined => rawRef.current.yogs[id],
    publishYog: (id: string, y: Yog) => publish(`yog/${id}`, y),
    yurOf: (id: string): Yur | undefined => rawRef.current.yurs[id],
    publishYur: (id: string, y: Yur) => publish(`yur/${id}`, y),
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
    wants,
    publishWant: (w: Want) => publish(`wnt/${w.id}`, w),
    clearWant: (id: string) => publish(`wnt/${id}`, null),
    publishAsk: (a: Ask) => publish(`ask/${a.id}`, a),
    clearAsk: (id: string) => publish(`ask/${id}`, null),
    bookings: (planId: string) => Object.values(raw.books[planId] ?? {}),
    publishPlan: (p: Plan) => publish(`pln/${p.id}`, p),
    /** back: haydovchi reysni bekor qildi, vaqtga yozilganlar ro'yxatga qaytadi */
    clearPlan: (id: string, back = false) => {
      const p = rawRef.current.plans[id];
      for (const [u, b] of Object.entries(rawRef.current.books[id] ?? {})) {
        if (back && b.want && p && p.at > Date.now()) publish(`wnt/w${id}${u}`, { id: `w${id}${u}`, pid: b.pid, name: b.name, pk: b.pk, lineId: p.lineId, dir: p.dir, at: p.at, seats: b.seatIds.length, pickup: b.pickup, drop: b.drop, walk: b.walk, ts: b.ts } satisfies Want);
        publish(`bok/${id}/${u}`, null);
        for (const m of Object.keys(rawRef.current.tels[`p${id}${u}`] ?? {})) publish(`tel/p${id}${u}/${m}`, null);
      }
      publish(`pln/${id}`, null); },
    publishBooking: (b: Booking) => publish(`bok/${b.planId}/${b.pid}`, b),
    clearBooking: (planId: string, pid: string) => publish(`bok/${planId}/${pid}`, null),
    messages: (orderId: string) => Object.values(raw.msgs[orderId] ?? {}).sort((a, b) => a.ts - b.ts),
    sendMsg: (orderId: string, from: string, text: string, q?: string) => { const id = newId('m'); publish(`msg/${orderId}/${id}`, { id, orderId, from, text: text.slice(0, 300), ts: Date.now(), q } satisfies Msg); },
    /** Admin belgilagan kamera va svetoforlar */
    camsRaw: raw.cams,
    saveCam: (c: Cam) => publish(`cam/${c.id}`, { ...c, lat: Math.round(c.lat * 1e5) / 1e5, lng: Math.round(c.lng * 1e5) / 1e5 } satisfies Cam),
    dropCam: (c: Cam) => publish(`cam/${c.id}`, { ...c, del: true } satisfies Cam),
    /** Qo'shilgan joylar: do'kon, shifoxona, maktab */
    spots: Object.values(raw.spots).filter((s) => !s.del),
    saveSpot: (s: Spot) => publish(`joy/${s.id}`, { ...s, n: s.n.trim().slice(0, 60), a: s.a?.trim().slice(0, 120) || undefined, lat: Math.round(s.lat * 1e5) / 1e5, lng: Math.round(s.lng * 1e5) / 1e5 } satisfies Spot),
    dropSpot: (s: Spot) => publish(`joy/${s.id}`, { ...s, del: true } satisfies Spot),
    publishMfyCoord: (id: number, p: LatLng) => publish(`mfy/${id}`, { lat: Math.round(p.lat * 1e5) / 1e5, lng: Math.round(p.lng * 1e5) / 1e5 }),
    publishDriver: (d: DriverPresence) => publish(`drv/${d.id}`, d, true),
    publishOrder: (o: Order) => publish(`ord/${o.id}`, o),
    publishOffer: (o: Offer) => publish(`ofr/${o.orderId}`, o),
    publishAssign: (a: Assign) => publish(`asg/${a.orderId}`, a),
    /** Haydovchi hisobi: yurgan masofa va kutish */
    meterOf: (id: string) => rawRef.current.mets[id],
    publishMeter: (id: string, m: Meter) => publish(`mtr/${id}`, m),
    publishDecline: (orderId: string, driverId: string, auto = false) => publish(`dec/${orderId}/${driverId}`, { ts: Date.now(), auto }),
    /** Haydovchi olgan buyurtmasidan voz kechdi: buyurtma yana qidiruvga qaytadi. */
    releaseOrder: (o: OrderView, driverId: string) => { if (rawRef.current.locs[o.id]) publish(`loc/${o.id}`, null); Object.keys(rawRef.current.tels[o.id] ?? {}).forEach((m) => publish(`tel/${o.id}/${m}`, null)); Object.keys(rawRef.current.msgs[o.id] ?? {}).forEach((m) => publish(`msg/${o.id}/${m}`, null)); if (rawRef.current.mets[o.id]) publish(`mtr/${o.id}`, null); publish(`dec/${o.id}/${driverId}`, { ts: Date.now() }); publish(`ofr/${o.id}`, null); publish(`asg/${o.id}`, null); },
    /** Serverdagi yozuvlar kelib bo'ldimi: admin shundan keyin o'zgartira oladi */
    ready: ready && status === 'ulandi',
    heal,
    /** Faqat berilgan qismi o'zgaradi: boshqa admin o'zgartirgani joyida qoladi */
    patchConfig: (p: Partial<Config>) => { const { lines: _l, foot: _f, roads: _r, ...rest } = p; const r = rawRef.current.cfg; publish('cfg', { ...r, ...rest, v: Math.max(Date.now(), (r.v ?? 0) + 1) }); },
    saveLine: ({ extra: _x, del: _d, ...l }: Line) => publish(`lin/${l.id}`, { ...l, v: Date.now() }),
    dropLine: (id: string) => publish(`lin/${id}`, { id, no: 0, name: '', stops: [], city: { lat: 0, lng: 0, label: '' }, del: true, v: Date.now() } satisfies Line),
    saveFoot: (f: FootPath) => publish(`fot/${f.id}`, { ...f, v: Date.now() }),
    dropFoot: (id: string) => publish(`fot/${id}`, { id, pts: [], del: true, v: Date.now() } satisfies FootPath),
    saveRoad: (x: RoadFix) => publish(`rod/${x.id}`, { ...x, v: Date.now() }),
    dropRoad: (id: string) => publish(`rod/${id}`, { id, kind: 'add', pts: [], del: true, v: Date.now() } satisfies RoadFix),
    /** Reyting: olgan hamma baholari o'rtachasi */
    ratingOf: (id?: string) => avgStars(Object.values(raw.rats[id ?? ''] ?? {}).map((x) => x.r)),
    rate: (who: string, orderId: string, r: number, p?: Star['p']) => publish(`rat/${who}/${orderId}`, { r, ts: Date.now(), p } satisfies Star),
    /** Haydovchi yulduzi: yo'lovchilar bahosi va intizomi */
    driverOf: (id?: string) => driverStars(Object.values(raw.rats[id ?? ''] ?? {}).map((x) => x.r), raw.acts[id ?? '']),
    starOf: (id: string, orderId: string): Star | undefined => raw.rats[id]?.[orderId],
    starsOf: (id?: string) => Object.values(raw.rats[id ?? ''] ?? {}),
    actOf: (id?: string) => rawRef.current.acts[id ?? ''],
    publishAct: (id: string, a: Act) => publish(`act/${id}`, a),
    /** Tariflar qancha chaqirilgani: hamma yo'lovchilar bo'yicha shu va oldingi oy */
    tierUse,
    countTier: (pid: string, t: Tier) => { const k = month(0), u = rawRef.current.uses[pid] ?? {}, keep = Object.fromEntries(Object.entries(u).filter(([m]) => m >= month(3))); publish(`use/${pid}`, { ...keep, [k]: { ...u[k], [t]: (u[k]?.[t] ?? 0) + 1 } }); },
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
      if (rawRef.current.mets[id]) publish(`mtr/${id}`, null);
      publish(`ord/${id}`, null);
    },
    /** CHORNIY yozuvlari va odam olish foizi (100 — kamaymagan) */
    blacks: raw.blk,
    blackList: (id?: string) => activeBlacks(blackCfg(raw.cfg.blk), raw.blk[id ?? ''], raw.blv[id ?? ''], now),
    /** Odam olish foizi: chorniylar va muddati o'tgan yo'nalish paroli birga. Yo'nalishdan chiqqan haydovchida parol so'ralmaydi */
    shareOf: (id: string) => {
      const c = blackCfg(raw.cfg.blk), k = lockCfg(raw.cfg), d = raw.drivers[id], l = d ? d.lineId : raw.reg[id]?.lineId, late = lockState(k, l, raw.pas[id]?.[l ?? ''], now).k === 'late';
      return raw.blk[id] || late ? shareWith(c, raw.blk[id] ? activeBlacks(c, raw.blk[id], raw.blv[id], now).length : 0, late, k.n) : 100;
    },
    /** Haydovchi ishlagan hamma yo'nalishlar */
    linesOf: (id: string) => [...new Set([...Object.keys(raw.pas[id] ?? {}), raw.reg[id]?.lineId, raw.drivers[id]?.lineId].filter(Boolean) as string[])],
    passOf: (id: string, line: string) => raw.pas[id]?.[line] as LinePass | undefined,
    passes: raw.pas,
    passLine: (id: string, line: string, v: number) => { const p: LinePass = { f: rawRef.current.pas[id]?.[line]?.f ?? Date.now(), v }; kv.set(`ug-pas-${id}-${line}`, JSON.stringify(p)); publish(`pas/${id}/${line}`, p); },
    votersOf: (id: string) => votersOf(raw.blk[id], raw.blv[id], now),
    voteOut: (target: string, by: { id: string; plate: string }) => publish(`blv/${target}/${blackKey(by.id, Date.now())}`, { by: by.id, n: by.plate, ts: Date.now() } satisfies BlackVote),
    /** Admin: o'zi chorniy qo'shadi yoki hammasini bekor qiladi */
    adminBlack: (target: string) => publish(`blk/${target}/admin-${Date.now().toString(36)}`, { by: 'admin', n: 'Admin', ts: Date.now() } satisfies Black),
    clearBlacks: (target: string) => { for (const [k, b] of Object.entries(rawRef.current.blk[target] ?? {})) if (!b.off) publish(`blk/${target}/${k}`, { ...b, off: true } satisfies Black); },
    dmd: raw.dmd,
    /** Talab (odam) yoki taklif (bekatga kelgan bo'sh joy) tarixga yoziladi. Prognoz shundan chiqadi */
    noteDemand: (row: Row) => {
      const t = Date.now(), s = readJson<{ k: string; day: Dmd | null; last?: { k: string; t: number }; old: { k: string; d: string }[] }>(kv, 'ug-dmd', { k: newId('t'), day: null, old: [] });
      const day = addRow(s.day, row, t, row[4] ? undefined : s.last); if (!day) return;
      if (s.day && s.day.d !== day.d) { s.old.push({ k: s.k, d: s.day.d }); s.k = newId('t'); }
      const min = dayKey(t - (DAYS + 1) * 86400_000);
      for (const o of s.old) if (o.d < min) publish(`dmd/${o.k}`, null);
      kv.set('ug-dmd', JSON.stringify({ k: s.k, day, last: row[4] ? s.last : { k: row.slice(1).join('|'), t }, old: s.old.filter((o) => o.d >= min) }));
      publish(`dmd/${s.k}`, day);
    },
    /** Admin oynasi mayda yozuvlarni kunlik bitta yozuvga jamlaydi, eskirganini o'chiradi */
    sweepDemand: () => { const c = compact(rawRef.current.dmd, Date.now()); for (const [k, x] of Object.entries(c.put)) publish(`dmd/${k}`, x); for (const k of c.drop) publish(`dmd/${k}`, null); },
    carriedOf: (id: string) => raw.cnt[id] as Carried | undefined,
    publishCarried: (id: string, c: Carried) => { if (JSON.stringify(rawRef.current.cnt[id]) !== JSON.stringify(c)) publish(`cnt/${id}`, c); },
    blackOut: (target: string, by: { id: string; plate: string; lineId?: string }) => publish(`blk/${target}/${blackKey(by.id, Date.now())}`, { by: by.id, n: by.plate, l: by.lineId, ts: Date.now() } satisfies Black),
    dropBlack: (target: string, key: string) => { const b = rawRef.current.blk[target]?.[key]; if (b) publish(`blk/${target}/${key}`, { ...b, off: true } satisfies Black); },
    lostsOf: (driverId: string) => Object.values(raw.losts[driverId] ?? {}).sort((a, b) => b.ts - a.ts),
    publishLost: (l: Lost) => publish(`lst/${l.driverId}/${l.id}`, l),
    /** Hisob yozuvlari (balance va cashback bilan yig'iladi) */
    walletOf: (id?: string): Record<string, Money> | undefined => raw.pul[id ?? ''],
    wallets: raw.pul,
    pay: (who: string, row: [id: string, m: Money] | null) => { if (row) publish(`pul/${who}/${row[0]}`, row[1]); },
    /** Taklif bilan kirdi: new — hisoblanadi, old — raqami oldin ro'yxatdan o'tgan */
    invited, clearInvited: () => setInvited(null),
    /** Havola orqali kirgan, hali ro'yxatdan o'tmagan (yoki telefonini yozmagan) */
    refWaits: () => !!kv.get(REF_KEY),
    /** Do'stning raqami: QR kod bilan kelgan odam o'zi yozadi, uzoqdagisini chaqirgan odam yozadi. Shu raqam bilan kirsa, kim chaqirgani aniq.
        Serverga raqam emas, belgisi boradi */
    inviteByPhone: async (by: string, phone: string, mine?: string): Promise<'ok' | 'old' | 'mine' | 'taken' | 'many' | 'off'> => {
      const t = status === 'ulandi' ? await phoneTag(phone) : null, r = rawRef.current, n = Date.now();
      if (!t) return 'off';
      if (phone === mine) return 'mine';
      if (r.phn[t]) return 'old';
      if (invLive(r.inv[t], n)) return r.inv[t].by === by ? 'ok' : 'taken';
      if (mine !== undefined && Object.values(r.inv).filter((x) => x.by === by && n - x.ts < 86400_000).length >= INV_MAX) return 'many';
      publish(`inv/${t}`, { by, ts: n } satisfies Invite);
      return 'ok';
    },
    /** Mening taklifim hali hisoblanmagan bo'lsa, buyurtmaga qo'shiladi */
    refTag: tag && raw.ref[tag] && !raw.ref[tag].no && !raw.pul[raw.ref[tag].by]?.[`r${tag}`] ? tag : undefined,
    /** Jonli efir yo'li (sinov sahifasida yo'q) */
    air: () => tr.current?.cast,
    myTag: tag,
    entriesOf: (g?: string): Record<string, GameEntry> => raw.gam[g ?? ''] ?? NONE,
    winsOf: (g?: string) => Object.values(raw.gwn[g ?? ''] ?? {}).sort((a, b) => a.ts - b.ts),
    /** Shu telefon raqamiga chipta berilganmi */
    gotTicket: (g?: string) => !!tag && !!raw.gmk[g ?? '']?.[tag],
    enterGame: (g: string, id: string, e: GameEntry) => { if (tag) publish(`gmk/${g}/${tag}`, { k: 1 }); publish(`gam/${g}/${id}`, e); },
    addWin: (g: string, w: GameWin) => publish(`gwn/${g}/${w.tag}`, w),
    /** Do'stning birinchi safari tugadi: ikkalasiga ham cashback */
    awardRef: (t: string | undefined, friend: string) => { if (!t) return; const inv = rawRef.current.ref[t]; for (const [who, r] of refRows(rawRef.current.pul[inv?.by ?? ''], pulOf(rawRef.current.cfg.pul), inv, t, friend, Date.now())) publish(`pul/${who}/${r[0]}`, r[1]); },
    /** Men chaqirgan, lekin hali birinchi safarini qilmagan do'stlar */
    friendsWait: (me: string) => Object.entries(raw.ref).filter(([t, x]) => x.by === me && !x.no && !raw.pul[me]?.[`r${t}`]).length,
    /** Havola orqali kelganlar: meniki (me) yoki hammasi */
    friendsOf: (me?: string) => Object.values(raw.ref).filter((x) => !me || x.by === me).length,
    /** Havoladan ro'yxatdan o'tgan, birinchi safarini hali qilmaganlar (hammasi) */
    invitesWait: Object.entries(raw.ref).filter(([t, x]) => !x.no && !raw.pul[x.by]?.[`r${t}`]).length,
    regs: raw.reg,
    dropReg: (id: string) => publish(`reg/${id}`, null),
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
  const put2 = <T,>(m: Record<string, Record<string, T>>, v: unknown = val) => {
    const n = { ...(m[id] ?? {}) };
    if (v == null) delete n[sub]; else n[sub] = v as T;
    return { ...m, [id]: n };
  };
  switch (kind) {
    // Telefon soatlari har xil: "qancha vaqt oldin" ni o'zimizning soatda hisoblaymiz
    // Avval ko'rilgan haydovchidan yangiroq xabar kelsa, u hozir aloqada: soatlar farqi mashinani o'chirib-yoqmaydi
    case 'drv': {
      const d = val as DriverPresence | null, was = r.drivers[id];
      if (d && was && (d.boot ?? 0) < (was.boot ?? 0) && Date.now() - (was.seen ?? 0) < 25_000) return r; // eski oynadan kelgan joy
      if (d && was && (d.boot ?? 0) === (was.boot ?? 0) && d.ts < was.ts) return r;
      return { ...r, drivers: put(r.drivers, d && { ...d, seen: !retained || (was && d.ts > was.ts) ? Date.now() : was?.ts === d.ts ? was.seen : Math.min(d.ts, Date.now()) }) };
    }
    case 'ord': return { ...r, orders: put(r.orders) };
    case 'ofr': { const o = val as Offer | null; return { ...r, offers: put(r.offers, o && !retained ? { ...o, until: Date.now() + (o.until - o.ts) } : o) }; }
    case 'cam': return { ...r, cams: put(r.cams) };
    case 'joy': return { ...r, spots: put(r.spots) };
    case 'yog': return val && ((val as Yog).ts ?? 0) < (r.yogs[id]?.ts ?? 0) ? r : { ...r, yogs: put(r.yogs) };
    case 'yur': return val && ((val as Yur).ts ?? 0) < (r.yurs[id]?.ts ?? 0) ? r : { ...r, yurs: put(r.yurs) };
    case 'mtr': return { ...r, mets: put(r.mets) };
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
    // Yangisi eskisini almashtiradi; kechikib kelgan eski yozuv hisobga olinmaydi
    case 'lin': return !val || ((val as Line).v ?? 0) < (r.lin[id]?.v ?? 0) ? r : { ...r, lin: put(r.lin) };
    case 'fot': return !val || ((val as FootPath).v ?? 0) < (r.fot[id]?.v ?? 0) ? r : { ...r, fot: put(r.fot) };
    case 'rod': return !val || ((val as RoadFix).v ?? 0) < (r.rod[id]?.v ?? 0) ? r : { ...r, rod: put(r.rod) };
    case 'act': return { ...r, acts: put(r.acts) };
    case 'rat': return { ...r, rats: put2(r.rats) };
    case 'wx': return !val || ((val as Weather).ts ?? 0) <= (r.wx[id]?.ts ?? 0) ? r : { ...r, wx: put(r.wx) };
    // Hisob yozuvi o'chirilmaydi va o'zgarmaydi: birinchi kelgani qoladi
    case 'pul': return !val || !Number.isFinite((val as Money).n) || r.pul[id]?.[sub] ? r : { ...r, pul: put2(r.pul) };
    case 'gam': return !val || r.gam[id]?.[sub] ? r : { ...r, gam: put2(r.gam) };
    case 'gmk': return !val || r.gmk[id]?.[sub] ? r : { ...r, gmk: put2(r.gmk) };
    case 'gwn': return !val || r.gwn[id]?.[sub] ? r : { ...r, gwn: put2(r.gwn) };
    case 'phn': return !val || r.phn[id] ? r : { ...r, phn: put(r.phn) };
    case 'inv': return val && invLive(r.inv[id], (val as Invite).ts) ? r : { ...r, inv: put(r.inv) };
    case 'ref': return !val || r.ref[id] ? r : { ...r, ref: put(r.ref) }; // birinchi taklif qoladi
    case 'reg': return { ...r, reg: put(r.reg) };
    // Birinchi yozuv qoladi, faqat admin bekor qilgani o'tadi
    case 'blk': return val && r.blk[id]?.[sub] && !(val as Black).off ? r : { ...r, blk: put2(r.blk) };
    case 'blv': return { ...r, blv: put2(r.blv) };
    // Birinchi qo'shilgan vaqti orqaga surilmaydi: eng eskisi qoladi
    case 'pas': { const was = r.pas[id]?.[sub], x = val as LinePass | null; return !x || !Number.isFinite(x.f) ? r : { ...r, pas: put2(r.pas, { ...x, f: Math.min(x.f, was?.f ?? x.f) }) }; }
    case 'dmd': return { ...r, dmd: put(r.dmd) };
    case 'cnt': return { ...r, cnt: put(r.cnt) };
    case 'lst': return { ...r, losts: put2(r.losts) };
    case 'wnt': return { ...r, wants: put(r.wants) };
    case 'use': return { ...r, uses: put(r.uses) };
    case 'cfg': return !val || ((val as Config).v ?? 0) < (r.cfg.v ?? 0) ? r : { ...r, cfg: { ...DEFAULT_CONFIG, ...(val as Config) } };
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
/** YO'LOVCHI VA HAYDOVCHI OYNASI: admin o'chirgan taksi turi sozlama, mashina va reyslardan olib tashlanadi. Admin oynasi to'lig'ini ko'radi */
export function PublicLive({ children }: { children: ReactNode }) {
  const v = useLive(), s = svcOf(v.cfg), mine = mineLive(v.orders, v.profile?.id), all = s.line && s.free, key = mine.map((o) => `${o.id}${o.lineId ?? ''}${o.assign?.driverId ?? ''}`).join();
  const cfg = useMemo(() => (all ? v.cfg : { ...v.cfg, lines: pubLines(s, v.cfg.lines, mine) }), [v.cfg, all, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const drivers = useMemo(() => pubDrivers(s, v.drivers, mine, v.profile?.id), [v.drivers, s.line, s.free, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const out = useMemo<Live>(() => (all ? v : { ...v, cfg, drivers, ...(s.line ? {} : { plans: [], wants: [], asks: [] }) }), [v, cfg, drivers, all, s.line]);
  return <Ctx.Provider value={out}>{children}</Ctx.Provider>;
}
