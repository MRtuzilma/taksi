// HAYDOVCHI: ishga chiqish, taklif, kutayotgan yo'lovchilar (yashil — bo'sh, sariq — boshqasi olgan),
// marshrut, avtomatik "yetib keldim", "Ketdik", yakunlash, yo'ldan o'tirganlar, hisob-kitob.
import { allCams, camAhead } from '../live/cams';
import { SlideCancel, WorkSwitch } from '../components/WorkSwitch';
import { WARN, limitAt, warnSigns, type SignName } from '../live/signs';
import { RainAsk } from '../components/RainAsk';
import { addTrail, addYur, dirtPass, skippedTurn, tookTurn, type Trail } from '../live/learn';
import { MahallaPicker } from '../components/MahallaPicker';
import { billOf, outMeters, clock, startWait, stepMeter, stopWait, waitFee } from '../live/bill';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CallButton, CallScreen, CallSheet, useContacts, type Peer } from '../components/Call';
import { Chat, ChatButton, MsgPop, useUnread } from '../components/Chat';
import { MyStars } from '../components/Rate';
import { LostAlert } from '../components/Lost';
import { WaitButton, WaitList } from '../components/Waiting';
import { LiveMap, type Mark, type NetLine } from '../components/LiveMap';
import { LineNo, LinePicker } from '../components/LinePicker';
import { SeatLegend, SeatMap } from '../components/SeatMap';
import { ConfirmButton, Icon, NightButton, Overlay, Prefs, Sheet, Stars, Stepper, stars, useBack } from '../components/ui';
import { ARRIVE_METERS, OFFER_SECONDS } from '../live/config';
import { missed, seeOf, served, carsOn, giveSeats, isLive, nextTarget, onLine, seatsInUse, seatsTaken } from '../live/dispatch';
import { drive, fmtKm, fmtMin, meters, pointAt, som, type RouteResult } from '../live/geo';
import { alertBeep, ticker, useAwake, useGps } from '../live/location';
import { newId, readJson, useLive } from '../live/LiveStore';
import { DriverPlans } from '../components/Plans';
import { AboutSheet, aboutBack, type AboutPage } from '../components/About';
import { GameLayer, giftOf, useOnAir } from '../components/Game';
import { gameFor, titleOf } from '../live/game';
import { CashbackSheet, DriverWallet, InviteRow, InviteSheet, useCashNews } from '../components/Wallet';
import { balance, bonusRow, dayFees, dayKey, dropRows, pctRow, pulOf, driverCash, tierOf } from '../live/pul';
import { BlackSheet, QueueCard, ShareNote } from '../components/Black';
import { blackCfg, queueOf, canReturn, stepQueue, takeBack, type QState } from '../live/queue';
import { Trips } from '../components/Trips';
import { VERSION } from '../live/version';
import { DriverStops } from '../components/Stops';
import { endOf, FUTURE_STAR, HEAT_STAR, heatOf, round, slotOf } from '../live/forecast';
import { svcOf } from '../live/svc';
import { LockCard } from '../components/Lock';
import { AiButton, LineForecast, RoamForecast, useForecast } from '../components/Forecast';
import { boardStops, canWork, dirAtEnd, moveOn, type Move, linePath, lineNet, lineWay, planSides, lineColor, lineTitle, routeAlong, wayOf } from '../live/lines';
import { planSeats, whenText } from '../live/plans';
import { onRoadText } from '../live/ride';
import { guideStep, makeGuide, turnM, turnText, type Guide } from '../live/guide';
import { useLook } from '../live/look';
import { loadGraph, type Turn } from '../live/offlineRouter';
import { PHRASES, nearStage, say, warmVoice } from '../live/voice';
import { onPath, pathLength, walkToStops } from '../live/walk';
import { open, showPhone } from '../live/contact';
import { describe, mahallaCoord } from '../live/mahallas';
import type { Yur, Ask, Direction, LatLng, Meter, OrderView, Plan } from '../live/types';

const DIR_KEY = 'ug-driver-dir';
const LOG_KEY = 'ug-driver-log';
const OFF_KEY = 'ug-driver-off';
const MudIcon = () => <svg width="34" height="34" viewBox="0 0 32 32" fill="none" strokeLinecap="round" className="flex-none" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#8A5A2B" /><path d="M16 6.500c2.600 3.200 4.200 5.300 4.200 7.300a4.200 4.200 0 0 1-8.400 0c0-2 1.600-4.100 4.200-7.300z" fill="#fff" /><path d="M8.500 22.500c2.500-1.800 5 1.800 7.500 0s5 1.800 7.500 0" stroke="#fff" strokeWidth="2.200" /></svg>;
interface Trip { id: string; name: string; seats: number; price: number; ts: number; from: string; to: string; rating?: number }

export default function Haydovchi() {
  const nav = useNavigate();
  const live = useLive();
  const { profile, orders, drivers, cfg, now, status, kv } = live;
  const gps = useGps(true, live.fixedGps);
  // Ilova yopilib, qayta ochilsa liniya o'chiq turadi: haydovchi o'zi yoqadi. Sahifa shunchaki yangilansa, yoqilganicha qoladi
  const [online, setOnline] = useState(() => { try { return sessionStorage.getItem(ON_KEY) === '1'; } catch { return false; } });
  useEffect(() => { try { sessionStorage.setItem(ON_KEY, online ? '1' : '0'); } catch { /* */ } }, [online]);
  const [dir, setDirState] = useState<Direction>((kv.get(DIR_KEY) as Direction) || 'toCity');
  const [peek, setPeek] = useState(false); // narigi tomonni faqat ko'ryapti
  const [autoDir, setAutoDir] = useState(kv.get('ug-driver-autodir') !== '0');
  const [streetBy, setStreetBy] = useState<Record<Direction, number[]>>({ toCity: [], toMahalla: [] }); // yo'ldan o'tirganlar band qilgan o'rindiqlar
  const [seatSheet, setSeatSheet] = useState(false);
  const [lineSheet, setLineSheet] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [stopsOpen, setStopsOpen] = useState(false);
  const [path, setPath] = useState<{ id: string; pts: LatLng[]; base: LatLng[] } | null>(null);
  const [blackOpen, setBlackOpen] = useState(false);
  const [sim, setSim] = useState(live.demo);
  const [simPos, setSimPos] = useState<LatLng | null>(null);
  const [placing, setPlacing] = useState<'car' | null>(null);
  const [center, setCenter] = useState<LatLng | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [rt, setRt] = useState<RouteResult | null>(null);
  const [centerKey, setCenterKey] = useState(0);
  const [menu, setMenu] = useState(false);
  const [trips, setTrips] = useState(false);
  const [wallet, setWallet] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [about, setAbout] = useState<AboutPage | null>(null);
  const [gameOpen, setGameOpen] = useState(false), onAir = useOnAir(cfg.game);
  const gameOn = gameFor(cfg.game, 'd');
  const pul = pulOf(cfg.pul);
  const [waitOpen, setWaitOpen] = useState(false); // kutayotganlar ro'yxati
  const [chat, setChat] = useState<string | null>(null);
  const [log, setLog] = useState<Trip[]>(() => readJson<Trip[]>(kv, LOG_KEY, []));
  const [callFor, setCallFor] = useState<string | null>(null);
  const [sheetH, setSheetH] = useState(260);
  useEffect(warmVoice, []);

  useEffect(() => { if (!profile || profile.role !== 'driver') nav('/', { replace: true }); }, [profile, nav]);
  const me = profile!;
  const [homeAsk, setHomeAsk] = useState(false); // uyi qaysi mahallada
  const isDamas = me?.vehicle === 'damas', svc = svcOf(cfg);
  const pos: LatLng | null = sim ? simPos ?? gps.pos : gps.pos;
  const capacity = me?.capacity ?? 6;
  const setDir = (d: Direction) => { setDirState(d); kv.set(DIR_KEY, d); };
  const flash = (t: string, ms = 4000) => { setToast(t); setTimeout(() => setToast((x) => (x === t ? null : x)), ms); };

  useCashNews(me?.id, true, (t) => flash(t, 8000));
  const jobs = orders.filter((o) => o.assign?.driverId === me?.id && (o.state === 'taken' || o.state === 'arrived' || o.state === 'riding'));
  // YO'NALISHDAN CHIQISH (yengil avto): o'zi chiqqan (manual) yoki butun mashina buyurtmasini olgani uchun (auto)
  const [off, setOffState] = useState<'' | 'manual' | 'auto'>((kv.get(OFF_KEY) as 'manual' | 'auto' | null) ?? '');
  const setOff = (v: '' | 'manual' | 'auto') => { setOffState(v); kv.set(OFF_KEY, v || null); };
  const [pay, setPay] = useState<{ who: { pid: string; id: string; price: number; name: string }[] } | null>(null); // safar tugadi: olinadigan pul katta ko'rinadi
  // Admin yengil avtolarni qo'shmagan yo'nalishda yengil avto faqat butun mashina bo'lib ishlaydi
  const myLines = isDamas ? cfg.lines : cfg.lines.filter(carsOn);
  const home = myLines.find((l) => l.id === me?.lineId && l.stops.length) ?? null;
  const line = off && !isDamas && svc.free ? null : home;
  const street = streetBy[dir];
  const setStreet = (f: (l: number[]) => number[]) => setStreetBy((x) => ({ ...x, [dir]: f(x[dir]) }));
  // Bo'sh joy hozirgi tomon bo'yicha: eski tomondagilar unga yetguncha tushib bo'ladi. Butun mashina olingan bo'lsa, joy yo'q.
  // BUTUN MASHINA SAFARI TUGAY DEB QOLDI: manziliga bir necha daqiqa qolsa, keyingi buyurtma beriladi. Avval mashinadagisi yetkaziladi
  const wholeIn = jobs.filter((j) => !j.lineId && j.state === 'riding'), last = wholeIn.length === 1 && !wholeIn[0].meter ? wholeIn[0] : null;
  const endSec = last && pos ? Math.round((meters(pos, last.drop) * 1.3) / 9) : 0, soon = !!last && endSec <= Math.max(1, cfg.localMin ?? 0) * 60 && (cfg.localMin ?? 0) > 0;
  const here = orders.filter((o) => (!line || !o.lineId || o.dir === dir) && !(soon && o.id === last!.id));
  const taken = seatsTaken(me?.id ?? '', here, street);
  const free = Math.max(0, capacity - Math.max(taken.length, seatsInUse(me?.id ?? '', here) + street.length));
  const pts = line && path?.id === line.id ? path.pts : null;
  // YO'L IKKIGA AJRALGAN JOY: o'tirgan yoki kutayotgan yo'lovchisi qaysi shoxda bo'lsa, o'shandan; bo'lmasa, ko'proq odam chaqirayotganidan yuradi
  const plan = line?.loops?.length && path?.id === line.id ? planSides(line, path.base, dir, pos, jobs.filter((j) => j.lineId === line.id && j.dir === dir), orders.filter((o) => o.state === 'waiting' && o.lineId === line.id && o.dir === dir && !o.declined.includes(me?.id ?? '') && o.seats <= free && (!o.comfort || comfort) && (o.vehicle === me?.vehicle || o.vehicle === 'damas'))) : null;
  const side = plan ? JSON.stringify(plan.all) : '', sdKey = plan && Object.keys(plan.fixed).length ? JSON.stringify(plan.fixed) : '';
  const many = plan ? Object.entries(plan.n).map(([k, n]) => `${k}${plan.all[k]}:${n}`).join() : '', manyWas = useRef('');
  useEffect(() => { // ko'proq odam kutayotgan shoxga o'tdi
    const s = many.replace(/:\d+/g, ''); if (online && s && s !== manyWas.current) { const n = Math.max(...Object.values(plan!.n)); flash(`Yo‘l ajralgan joyda ${n} kishi kutayotgan tomondan yuring`, 6000); }
    manyWas.current = online ? s : '';
  }, [many, online]); // eslint-disable-line react-hooks/exhaustive-deps
  // YO'L OXIRI: shaharga yetay deb qolganda (1,5 km), tomon almashadi va qaytishga odam qidiradi.
  // Mashinadagi (eski tomondagi) yo'lovchilar avval manziliga yetkaziladi.
  const now2 = line ? jobs.filter((o) => !o.lineId || o.dir !== dir) : wholeIn;
  const phase = now2.length ? now2 : jobs;
  const back: Direction = dir === 'toCity' ? 'toMahalla' : 'toCity';
  // Hozir mashinada nima bor: tomon almashsa ham o'tirganlar tushmaguncha joyi band turadi
  const streetAll = [...street, ...streetBy[back]], inside = jobs.filter((j) => j.state === 'riding').reduce((a, j) => a + j.seats, 0) + streetAll.length;
  const takenNow = seatsTaken(me?.id ?? '', phase, streetAll), freeNow = Math.max(0, capacity - Math.max(takenNow.length, seatsInUse(me?.id ?? '', phase) + streetAll.length));
  const progress = pts && pos ? onPath(pts, pos).done : 0;
  const toEnd = pts ? (back === 'toCity' ? pathLength(pts) - progress : progress) : 0; // eski safar oxirigacha
  const oldTrip = now2.length > 0 || streetBy[back].length > 0;
  const lead = soon ? Math.max(30, endSec) : oldTrip && toEnd > 300 ? Math.round(toEnd / 11) : undefined;
  const lastTarget = useRef<string | undefined>(undefined), [, setBump] = useState(0);
  const target = nextTarget(phase, pos, lastTarget.current);
  lastTarget.current = target?.order.id;

  useAwake(online);
  // Yo'lovchisi bor haydovchi liniyadan tushib qolmaydi
  useEffect(() => { if (jobs.length && !online) setOnline(true); }, [jobs.length, online]);
  // Bitta haydovchi ikki joyda ochilsa, faqat oxirgi ochilgani joylashuv yuboradi
  const [boot, setBoot] = useState(Date.now);
  const only = live.bootOf(me?.id) <= boot;
  const unread = useUnread(jobs.map((j) => j.id), me?.id ?? '', chat);

  useEffect(() => {
    let off = false;
    if (line) Promise.all([linePath(line), lineWay(line, dir, undefined, undefined, plan?.all)]).then(([r, p]) => !off && setPath({ id: line.id, pts: p, base: r.points }));
    return () => { off = true; };
  }, [line, dir, side]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tomon faqat yo'l oxirida o'zi almashadi: yo'l bo'yi shaharga (yoki mahallaga) ketayotganlarni olib ketaveradi
  const end = pts && pos ? dirAtEnd(pts, pos) : undefined;
  // «O'zi almashsin» o'chiq bo'lsa ham, bo'sh mashina yo'l oxirida faqat shu yerdagi odamni oladi: tanlagan tomoni ko'rish uchun qoladi
  const empty = !jobs.length && !street.length;
  useEffect(() => { if (end && end !== dir && (autoDir || empty)) { setDir(end); setPeek(!autoDir); } }, [end, line?.id, empty]); // eslint-disable-line react-hooks/exhaustive-deps
  // KO'RISH: narigi tomondagi yo'lovchilar ko'rinadi, lekin berilmaydi. O'sha tomonga rostdan yursa yoki yetib borsa, ish tomoni almashadi
  const baseLen = line && path?.id === line.id ? pathLength(path.base) : 0, baseAt = baseLen && pos ? onPath(path!.base, pos) : null;
  const move = useRef<(Move & { l: string }) | null>(null);
  if (line && baseAt && baseAt.m < 1500) move.current = { ...moveOn(move.current?.l === line.id ? move.current : null, baseAt.done), l: line.id };
  const moved = move.current?.dir;
  useEffect(() => { if (peek && !end && moved === back) { setDir(back); setPeek(false); } }, [peek, end, moved]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = peek && !oldTrip ? back : dir;
  function choose(d: Direction) {
    setSel(null);
    if (d === dir) return setPeek(false);
    if (baseAt && !canWork(d, baseAt.done, baseLen, moved)) return setPeek(true);
    setPeek(false); setDir(d);
  }
  // Safar oxiriga yetganda yo'ldan o'tirganlar tushgan hisoblanadi
  const atEnd = !!pts && toEnd < 400;
  useEffect(() => { if (atEnd && streetBy[back].length && !now2.length) setStreetBy((x) => ({ ...x, [back]: [] })); }, [atEnd, now2.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // BEKATDA TURIBDI: yo'nalish boshida yoki shahar bekatida 10 soniyadan ko'p bir joyda tursa
  const still = useRef<{ at: LatLng; t: number } | null>(null);
  if (pos && (!still.current || meters(still.current.at, pos) > 40)) still.current = { at: pos, t: Date.now() };
  const ends: { lat: number; lng: number; label: string }[] = line ? [line.city, ...line.stops.slice(0, 1), ...wayOf(line).slice(0, 1).map((p) => ({ ...p, label: line.stops[0]?.label ?? describe(p) }))] : [];
  const endStop = pos && online ? ends.find((e) => meters(e, pos) < 130) : undefined;
  const park = endStop && still.current && now - still.current.t > 10_000 ? endStop.label : undefined;

  // BEKAT NAVBATI: kelgan vaqti eslab qolinadi. Sahifa yangilansa yoki aloqa uzilsa ham navbat yo'qolmaydi
  const share = live.shareOf(me?.id ?? ''), blk = blackCfg(cfg.blk), front = useRef(false);
  const inQ = useRef<QState>((() => { const v = readJson<QState | null>(kv, 'ug-queue', null); return v && 'was' in v ? v : { cur: null, was: null }; })());
  if (pos && online) {
    // Yo'nalishlar hali yuklanmagan bo'lsa, eslab qolingan navbat o'chirilmaydi
    if (line || off || live.ready) inQ.current = stepQueue(inQ.current, { line, pos, still: still.current?.t ?? Date.now(), now: Date.now(), first: front.current, full: free <= 0, edge: blk.edge * 1000 });
  }
  const comeBack = online && canReturn(inQ.current, line, pos), spot = inQ.current.cur;
  const qe = online && line ? spot?.e : undefined, qt = qe ? spot!.t : 0, q = useMemo(() => (qe ? { e: qe, t: qt } : undefined), [qe, qt]);
  useEffect(() => { if (online) kv.set('ug-queue', JSON.stringify(inQ.current)); }, [qe, qt, online, !!inQ.current.was, spot?.first, Math.floor(now / 60_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const meQ = me && pos && q ? { id: me.id, name: me.name, vehicle: me.vehicle!, plate: me.plate ?? '', capacity, free, lineId: line!.id, lat: pos.lat, lng: pos.lng, online, ts: now, q } : null;
  const lead1 = meQ ? queueOf(meQ, [...drivers.filter((d) => d.id !== me.id && isLive(d, now)), meQ], live.shareOf)[0]?.id : undefined, second = !!meQ && lead1 !== me.id;
  front.current = !!meQ && lead1 === me.id;
  /** Yo'lovchi hozir navbati oldinroq haydovchiga taklif qilinyapti: undan oldin olib bo'lmaydi */
  const notMine = (o: OrderView) => !!o.lineId && o.offer?.to !== me.id && (second || share < 100) && (o.offer?.to ? now < o.offer.until : now - o.ts < 5000);
  // Tarix: yo'ldan o'tirganlar ham talab, bekatga bo'sh kelgan mashina — taklif
  const street0 = useRef(streetAll.length);
  useEffect(() => {
    const n = streetAll.length; if (n <= street0.current) { street0.current = n; return; }
    const t = setTimeout(() => { if (line && pos) live.noteDemand([slotOf(Date.now()), line.id, endOf(dir), n - street0.current, 0, ...round(pos)]); street0.current = n; }, 45_000); // adashib bosilgani hisobga kirmaydi
    return () => clearTimeout(t);
  }, [streetAll.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const qNoted = useRef(kv.get('ug-qnote') ?? '');
  useEffect(() => { const k = `${line?.id}|${qe}|${qt}`; if (!line || !qe || free <= 0 || qNoted.current === k) return; const t = setTimeout(() => { qNoted.current = k; kv.set('ug-qnote', k); live.noteDemand([slotOf(Date.now()), line.id, qe, free, 1]); }, 60_000); return () => clearTimeout(t); }, [line?.id, qe, qt, free > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  // Menga chorniy bosildi
  const blackN = live.blackList(me?.id).length, blackWas = useRef<number | null>(null);
  useEffect(() => { if (!live.ready) return; const was = blackWas.current; blackWas.current = blackN; if (blk.on && was != null && blackN > was) flash(`Sizga chorniy bosildi. Bu hafta ${blackN} ta${share < 100 ? `, odam olish foizingiz ${share}%` : ''}`, 8000); }, [live.ready, blackN]); // eslint-disable-line react-hooks/exhaustive-deps

  const score = live.driverOf(me?.id), rating = score?.weight;
  const see = (o: Pick<OrderView, 'lineId'>) => seeOf(o, rating ?? 5); // yo'nalishsiz buyurtmada yulduziga qarab ko'rsatiladi
  // PROGNOZ: yo'nalishdagi haydovchi o'z yo'nalishining ikki uchini, yo'nalishsiz taksi esa pushti talab xaritasini ko'radi
  const [ahead, setAhead] = useState(false), fx = useForecast(), star = rating ?? 5, roam = svc.free && !line && !isDamas && star >= HEAT_STAR, canAhead = !!line || (roam && star >= FUTURE_STAR);
  const heat = useMemo(() => (roam ? heatOf(fx, ahead && canAhead) : null), [roam, fx, ahead, canAhead]);
  const comfort = !isDamas && !!me?.model && cfg.comfort.includes(me.model);
  // Joylashuvni serverga yuborish (har 3 soniyada)
  useEffect(() => {
    if (!me || !pos || !only) return;
    const send = () => live.publishDriver({ id: me.id, name: me.name, vehicle: me.vehicle!, color: me.color, model: me.model, comfort, plate: me.plate ?? '', capacity, free, freeNow, inside, park, q, taken, dir: line ? dir : undefined, lineId: line?.id, sd: sdKey ? plan!.fixed : undefined, lead, end: soon ? { lat: +last!.drop.lat.toFixed(3), lng: +last!.drop.lng.toFixed(3) } : undefined, pk: live.pub, lat: pos.lat, lng: pos.lng, online, boot, rating, ts: Date.now() });
    send();
    return ticker(send, 3000); // oyna orqada qolsa ham to'xtamaydi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id, line?.id, taken.join(), freeNow, inside, park, q, pos?.lat, pos?.lng, online, free, dir, rating, !!lead, live.pub, only, boot, comfort, sdKey]);

  // Menga kelgan taklif
  const offered = online ? orders.find((o) => o.state === 'waiting' && o.offer?.to === me?.id && now < (o.offer?.until ?? 0) && !o.declined.includes(me.id)) : undefined;
  const beeped = useRef(0);
  const seenOffers = useRef(new Set<string>()); // menga taklif qilinganlar: rad etsam ham ro'yxatda turadi
  useEffect(() => {
    const u = offered?.offer?.ts ?? 0;
    if (offered && beeped.current !== u) { beeped.current = u; setWaitOpen(false); seenOffers.current.add(offered.id); setPeek(false); say(offered.want === me.id || (park && pos && meters(pos, offered.pickup) < 160) ? 'one' : 'order'); setSel(offered.id); setMenu(false); }
  }, [offered?.id, offered?.offer?.ts]);

  // Mashina hozir qaysi tomonga yurayotgani: yangi marshrut orqaga keskin qaytarmasligi uchun
  const track = useRef<{ at: LatLng; dir?: number; t: number } | null>(null);
  if (pos && !track.current) track.current = { at: pos, t: Date.now() };
  else if (pos && track.current && meters(track.current.at, pos) > 12) {
    const a = track.current.at;
    track.current = { at: pos, t: Date.now(), dir: meters(a, pos) > 1500 ? undefined : (Math.atan2((pos.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180), pos.lat - a.lat) * 180) / Math.PI };
  }
  const heading = () => (track.current && Date.now() - track.current.t < 20_000 ? track.current.dir : undefined);
  const { guide: guideOn } = useLook();
  const guide = useRef<Guide | null>(null);
  const [turn, setTurn] = useState<{ turn: Turn; m: number } | null>(null);
  const [again, setAgain] = useState(0);
  const astray = useRef(0);
  // LOY: marshrut tuproq yo'lni chetlab o'tadi. Qisqasi ham ko'rsatiladi, haydovchi xohlasa o'shani tanlaydi
  const [alt, setAlt] = useState<{ points: LatLng[]; mud: LatLng[][]; save: number } | null>(null), [muddy, setMuddy] = useState<string | null>(null);
  // Marshrut: keyingi yo'lovchiga yoki manzilga
  const roadSig = useMemo(() => (cfg.roads ?? []).map((r) => r.id + r.v).sort().join(), [cfg.roads]); // admin yo'lni yopsa, yo'ldagi marshrut ham qayta tuziladi
  const tgtKey = target ? `${target.order.id}:${target.kind}` : '';
  const tgt = target ? (target.kind === 'pickup' ? target.order.pickup : target.order.drop) : null;
  useEffect(() => {
    let off = false;
    if (!pos || !tgt) { guide.current = null; setTurn(null); setRt(null); setAlt(null); return; }
    // Damas doim yo'nalish bo'ylab yuradi. Yengil avto yo'lovchiga to'g'ri boradi, keyin yo'nalish bo'ylab ketadi.
    const along = line && target?.order.lineId === line.id && (isDamas || !target.order.door || target.kind === 'drop');
    (along ? routeAlong(line, target.order.dir ?? dir, pos, tgt, target.order.dir === dir ? { ...plan?.all, ...target.order.sd } : target.order.sd) : drive(pos, tgt, heading(), true, muddy === tgtKey ? { mud: true } : undefined)).then((r) => {
      if (off) return;
      setAlt(null);
      if (!along && live.mudAt && muddy !== tgtKey) drive(pos, tgt, heading(), true, { mud: true }).then((q) => { const save = r.meters - q.meters; if (!off && q.mud?.length && save > Math.max(250, r.meters * 0.08)) setAlt({ points: q.points, mud: q.mud, save }); });
      // Burilishlar yo'nalishsiz safarda va yo'lovchining uyiga borayotganda aytiladi: yo'nalish yo'lini haydovchi biladi
      const was = guide.current;
      guide.current = !along && r.turns ? makeGuide(r.points, r.turns) : null;
      if (was && guide.current && astray.current && guideOn) say('n_new', undefined, true);
      astray.current = 0;
      if (!guide.current) setTurn(null);
      setRt(r);
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.order.id, target?.kind, tgt?.lat, tgt?.lng, again, !!pos, muddy, !!live.mudAt, roadSig]);
  // AQLLI YO'L: haydovchi qayerda ilova aytganidan boshqacha yurdi va qaysi tuproq yo'ldan o'tdi (learn.ts). Iz telefondan chiqmaydi
  const trail = useRef<Trail>([]), dirt = useRef(new Map<string, number>()), skips = useRef<{ key: string; s: NonNullable<Yur['s']> }>({ key: '', s: {} });
  const note = (x: Omit<Yur, 'ts'>) => me && live.publishYur(me.id, addYur(live.yurOf(me.id), x, Date.now()));
  async function learnSkip() {
    // Loy paytida chetlab o'tish burilish xatosi emas: o'rganilmaydi
    if (sim || !rt?.byRoad || !guide.current || live.mudAt) return;
    const key = tgtKey, l = trail.current, way = rt.points, g = await loadGraph(), s = g && skippedTurn(g, way, l);
    if (s) skips.current = { key, s: { ...(skips.current.key === key ? skips.current.s : {}), [s.id]: { t: Date.now(), p: s.p } } };
  }
  useEffect(() => {
    if (!pos || sim || !online) return;
    const was = trail.current, now1 = Date.now();
    trail.current = addTrail(was, pos, now1);
    if (trail.current === was) return;
    const a = was[was.length - 1], l = trail.current;
    if (live.mudAt && a && l.length > 1) loadGraph().then((g) => { const k = g ? dirtPass(g, a, pos, dirt.current) : []; if (k.length) note({ m: Object.fromEntries(k.map((x) => [x, now1])) }); });
    const mine = live.yurOf(me!.id), ok = live.learned.filter((x) => now1 - (mine?.t?.[x.id] ?? 0) > 6 * 3600_000 && meters(x.pts[1], pos) < 150 && tookTurn(x.pts, l));
    if (ok.length) note({ t: Object.fromEntries(ok.map((x) => [x.id, now1])) });
    // Manziliga yetib bordi: demak, tanlagan yo'li to'g'ri chiqdi
    if (skips.current.key && skips.current.key === tgtKey && tgt && meters(pos, tgt) < 90) { note({ s: skips.current.s }); skips.current = { key: '', s: {} }; }
  }, [pos?.lat, pos?.lng, tgtKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { dirt.current.clear(); }, [live.mudAt]);
  // Yo'ldan chiqib ketsagina qayta hisoblanadi: chiziq bekorga yangilanib, sakramaydi
  useEffect(() => { astray.current = rt && pos && rt.points.length > 1 && onPath(rt.points, pos).m > 60 ? astray.current + 1 : 0; if (astray.current >= 2) learnSkip(); if (astray.current >= 2) setAgain((n) => n + 1); }, [pos?.lat, pos?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  // KAMERA: svetoforda yoki yo'lda kamera bo'lsa, yetmasdan ovoz bilan ogohlantiriladi (faqat haydovchiga)
  const limTold = useRef('');
  useEffect(() => { // tezlik belgisi: shu yerda oshirsa, bir marta eslatiladi
    const l = pos && !sim ? limitAt(cfg.roads, pos) : null;
    if (!l) { limTold.current = ''; return; }
    if (limTold.current !== l.id && (gps.speed ?? 0) * 3.6 > l.v + 5) { limTold.current = l.id; flash(`Bu yerda ${l.v} km/soatdan oshirmang`, 5000); }
  }, [pos?.lat, pos?.lng, cfg.roads]); // eslint-disable-line react-hooks/exhaustive-deps
  const cams = useMemo(() => [...allCams(live.camsRaw), ...warnSigns(cfg.roads)], [live.camsRaw, cfg.roads]), camTold = useRef(new Set<string>());
  useEffect(() => {
    if (!pos || !track.current || Date.now() - track.current.t > 8000) return;
    const c = camAhead(cams, pos, track.current.dir, gps.speed ?? 11, camTold.current);
    if (!c) return;
    const far = `${Math.max(50, Math.round(c.m / 50) * 50)} metrdan keyin`;
    const belt = c.c.k === 'belt' || ('b' in c.c && !!c.c.b);
    if (belt && c.c.k !== 'zebracam') { if (guideOn) say('cambelt', undefined, true); flash(`${far.replace(' keyin', '')}: kamera kamar va telefonni ham tekshiradi${'v' in c.c && c.c.v ? `, ${c.c.v} km/soat` : ''}`, 6000); return; }
    if (c.c.k !== 'speed' && c.c.k !== 'light') { if (guideOn) say(`w_${c.c.k}` as Parameters<typeof say>[0], undefined, true); flash(`${WARN[c.c.k as SignName]}, ${far.replace(' keyin', '')}`, 6000); return; }
    if (guideOn) say(c.c.k === 'speed' ? 'camspeed' : 'cam', undefined, true);
    flash(c.c.k === 'speed' ? `${far} tezlik kamerasi${'v' in c.c && c.c.v ? `, ${c.c.v} km/soat` : ''}` : `${far} svetoforda kamera bor`, 6000);
  }, [pos?.lat, pos?.lng, cams]); // eslint-disable-line react-hooks/exhaustive-deps
  const mudWays = useMemo(() => { if (!rt?.mud?.length || !pos) return []; const at = onPath(rt.points, pos).done; return rt.mud.filter((w) => w.length > 1 && onPath(rt.points, w[w.length - 1]).done > at + 15); }, [rt, pos?.lat, pos?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const mudM = mudWays.reduce((a, w) => a + pathLength(w), 0), mudSig = mudWays.length, mudMap = useMemo(() => (mudWays.length || alt ? { ways: [...mudWays, ...(alt?.mud ?? [])], alt: alt?.points } : null), [mudSig, rt, alt]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = rt && pos && tgt ? remaining(rt, pos) : null;
  // OVOZLI YO'L KO'RSATISH: 300 metr qolganda va burilish joyida aytiladi
  useEffect(() => {
    if (!guide.current || !pos) return;
    const { say: k, next } = guideStep(guide.current, pos, sim ? null : gps.speed);
    if (k && guideOn && !(left != null && left < 60)) say(k, undefined, true);
    setTurn(next && next.m < 5000 ? next : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos?.lat, pos?.lng, rt]);

  // Butun mashina: olib ketish joyidan boradigan joyigacha yo'l ham ko'rinadi (taklif kelganda ham, borayotganda ham)
  const wholeO = offered && !offered.lineId && !offered.meter && see(offered).to ? offered : target?.kind === 'pickup' && !target.order.lineId && !target.order.meter ? target.order : null;
  const [trip, setTrip] = useState<LatLng[] | null>(null);
  useEffect(() => {
    let dead = false;
    if (!wholeO) { setTrip(null); return; }
    drive(wholeO.pickup, wholeO.drop).then((r) => !dead && setTrip(r.points));
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wholeO?.id, wholeO?.drop.lat]);
  // Ovozli xabar: yo'lovchiga yoki tushadigan joyga 200 m qolganda
  const told = useRef<{ key: string; s: 0 | 1 | 2 }>({ key: '', s: 0 });
  const tgtM = pos && tgt ? meters(pos, tgt) : null;
  useEffect(() => {
    if (!target || tgtM == null) return;
    const key = target.order.id + target.kind;
    if (told.current.key !== key) told.current = { key, s: 0 };
    const s = nearStage(tgtM, told.current.s);
    if (s > told.current.s) { const first = told.current.s === 0; told.current.s = s; if (s === 2 && target.kind === 'drop') { say('drophere'); flash(PHRASES.drophere); } else if (first && s === 1) { const p = target.kind === 'pickup' ? 'picknear' : 'dropnear'; say(p); flash(PHRASES[p]); } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.order.id, target?.kind, tgtM]);

  // Yo'lovchi boshqa bekatga chiqadigan bo'lsa — haydovchiga xabar
  const spots = useRef<Record<string, string>>({});
  const spotSig = jobs.map((j) => `${j.id}:${j.pickup.lat},${j.pickup.lng},${j.drop.lat},${j.drop.lng}`).join('|');
  useEffect(() => {
    for (const j of jobs) {
      const s = `${j.pickup.lat},${j.pickup.lng}`, was = spots.current[j.id];
      spots.current[j.id] = s;
      const to = `${j.drop.lat},${j.drop.lng}`, was2 = spots.current['d' + j.id];
      spots.current['d' + j.id] = to;
      if (was2 && was2 !== to && j.state === 'riding') { alertBeep(); flash(`${j.forName ?? j.pname} shu bekatda tushadi: ${j.drop.label}`, 8000); }
      if (was && was !== s && j.state === 'taken') { alertBeep(); flash(`${j.forName ?? j.pname} endi shu yerda chiqadi: ${j.pickup.label}`, 10_000); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotSig]);

  // Yo'lovchilar turgan joyi va bekatgacha yo'li (minguncha)
  const [people, setPeople] = useState<Record<string, { at: LatLng; m: number; sec: number; points: LatLng[] }>>({});
  const waitFor = [...jobs.filter((j) => j.state === 'taken' || j.state === 'arrived'), ...(offered ? [offered] : [])]; // taklif kelgan yo'lovchi ham ko'rinadi
  const locSig = waitFor.map((j) => `${j.id}:${j.pickup.lat},${j.pickup.lng}:${live.sealedLoc(j.id) ?? ''}`).join('|');
  useEffect(() => {
    let off = false;
    (async () => {
      const out: typeof people = {};
      for (const j of waitFor) {
        const s = live.sealedLoc(j.id);
        if (!s || !live.keys || !j.pk) continue;
        const p = await open<LatLng & { ts: number }>(live.keys, j.pk, s);
        if (!p) continue;
        const [w] = await walkToStops(p, [j.pickup]);
        out[j.id] = { at: { lat: p.lat, lng: p.lng }, m: w.m, sec: w.sec, points: w.points };
      }
      if (!off) setPeople(out);
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locSig, live.keys]);
  const walks = useMemo(() => Object.values(people).map((p) => p.points), [people]);

  // Avtomatik "Yetib keldim": yo'lovchiga 70 m qolganda
  const jobSig = jobs.map((j) => j.id + j.state).join();
  useEffect(() => {
    if (!pos) return;
    for (const j of phase) if (j.state === 'taken' && meters(pos, j.pickup) < ARRIVE_METERS && j.assign) {
      live.publishAssign({ ...j.assign, status: 'arrived', here: Date.now() });
      say('pickhere');
      flash(`${j.pname}ga yetib kelganingiz aytildi`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos?.lat, pos?.lng, jobSig]);

  // Yo'lovchi «Hozir chiqaman»ni bosdi
  const came = useRef<Set<string>>(new Set());
  useEffect(() => { for (const j of jobs) if (j.coming && j.state !== 'riding' && !came.current.has(j.id)) { came.current.add(j.id); if (Date.now() - j.coming < 120_000) say('coming'); } }, [jobs.map((j) => j.id + (j.coming ?? '')).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // Yo'lovchi bekor qilsa yoki boshqa haydovchi oldinroq olgan bo'lsa — xabar
  const prev = useRef<Map<string, string>>(new Map());
  const left0 = useRef<Set<string>>(new Set()); // o'zim yakunlagan yoki voz kechganlarim
  useEffect(() => {
    if (status !== 'ulandi') return;
    const cur = new Map(jobs.map((j) => [j.id, j.pname]));
    prev.current.forEach((name, id) => {
      if (cur.has(id) || left0.current.has(id)) return;
      const o = orders.find((x) => x.id === id);
      if (o?.state === 'done') { book([o]); return; } // yo'lovchi o'zi «tushdim»ni bosdi
      if (o?.assign && o.assign.driverId !== me.id) alertBeep(); else say('cancel');
      flash(o?.assign && o.assign.driverId !== me.id ? `${name}ni boshqa haydovchi oldinroq oldi` : `${name} buyurtmani bekor qildi`);
      setChat((c) => (c === id ? null : c));
    });
    prev.current = cur;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobSig, status]);

  const peers: Peer[] = [...[...jobs, ...(offered?.want === me?.id && offered ? [offered] : [])].map((j) => ({ orderId: j.id, id: j.pid, name: j.forName ?? j.pname, pk: j.pk })),
    ...live.plans.filter((p) => p.driverId === me?.id).flatMap((p) => live.bookings(p.id).filter((b) => b.pk).map((b) => ({ orderId: `p${p.id}${b.pid}`, id: b.pid, name: b.name, pk: b.pk })))]; // reysga yozilganlar
  const contacts = useContacts(peers, () => me?.phone);
  const callPeer = peers.find((p) => p.orderId === callFor);

  useBack(!!(homeAsk || menu || blackOpen || cashOpen || inviteOpen || about || gameOpen || wallet || waitOpen || trips || chat || placing || seatSheet || lineSheet || plansOpen || stopsOpen || callPeer), () => { if (about) { setAbout(aboutBack(about)); return; } setGameOpen(false); if (inviteOpen) { setInviteOpen(false); return; } setHomeAsk(false); setBlackOpen(false); setCashOpen(false); setWaitOpen(false); setWallet(false); setTrips(false); setStopsOpen(false); setCallFor(null); setPlansOpen(false); setMenu(false); setSeatSheet(false); setLineSheet(false); setChat(null); setPlacing(null); }, live.demo);
  // Kuniga nechta odam tashigani adminga boradi: shu telefondagi safarlar tarixidan, oxirgi 35 kun
  useEffect(() => {
    if (!live.ready || !me) return;
    const old = live.carriedOf(me.id) ?? {}, from = dayKey(Date.now() - 34 * 86400_000), days: Record<string, [number, number]> = {};
    for (const t of log) { const k = dayKey(t.ts); if (k >= from) days[k] = [(days[k]?.[0] ?? 0) + 1, (days[k]?.[1] ?? 0) + t.seats]; }
    for (const [k, x] of Object.entries(old)) if (k >= from && x[0] > (days[k]?.[0] ?? 0)) days[k] = x;
    if (Object.keys(days).length) live.publishCarried(me.id, Object.fromEntries(Object.entries(days).sort()));
  }, [live.ready, log.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // Yo'lovchi qo'ygan baho
  useEffect(() => {
    let ch = false;
    const l = log.map((t) => { const r = orders.find((o) => o.id === t.id)?.assign?.rating; if (r && r !== t.rating) { ch = true; return { ...t, rating: r }; } return t; });
    if (ch) save(l);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);
  function save(l: Trip[]) { const x = l.slice(0, 3000); setLog(x); kv.set(LOG_KEY, JSON.stringify(x)); }

  // SINOV: mashina marshrut bo'ylab o'zi yuradi (uydan turib sinash uchun)
  // Bosib o'tilgan metr eslab qolinadi: yo'l o'zining yonidan o'tsa ham mashina orqaga qaytib ketmaydi
  const gpsRef = useRef(gps.pos); gpsRef.current = gps.pos;
  const rtRef = useRef(rt); rtRef.current = rt;
  const run = useRef<{ r: RouteResult; m: number } | null>(null), simRt = useRef<RouteResult | null>(null);
  useEffect(() => {
    if (!sim) { run.current = null; return; }
    const t = setInterval(() => {
      const r = rtRef.current ?? simRt.current;
      if (!r || r.points.length < 2) { setSimPos((p) => p ?? gpsRef.current); return; }
      if (run.current?.r !== r) run.current = { r, m: 0 };
      run.current.m = Math.min(r.meters, run.current.m + Math.max(30, Math.min(r.meters / 50, (r.meters - run.current.m) * 0.3)));
      setSimPos(pointAt(r.points, run.current.m));
    }, 1000);
    return () => clearInterval(t);
  }, [sim]);

  // HISOB: manzilsiz safarda yurgan masofa va kutish vaqti. Alohida yoziladi, holat bilan aralashmaydi. Sahifa yangilansa, davom etadi
  const mets = useRef<Record<string, { m: Meter; sent: number; sentRun: number }>>({});
  const metOf = (id: string) => {
    const x = (mets.current[id] ??= { m: {}, sent: 0, sentRun: 0 }), s = live.meterOf(id);
    // Sahifa qayta ochilganda serverdagi hisob kechroq keladi: ko'prog'i olinadi
    if (s && x.m !== s && ((s.run ?? 0) > (x.m.run ?? 0) + 1 || (s.w?.n ?? 0) > (x.m.w?.n ?? 0) + 1 || (s.w && !x.m.w))) x.m = s;
    return x;
  };
  const sendMet = (id: string) => { const x = metOf(id); x.sent = Date.now(); x.sentRun = x.m.run ?? 0; live.publishMeter(id, { ...x.m, run: x.m.run && Math.round(x.m.run), out: x.m.out && Math.round(x.m.out) }); };
  function countUp(j: OrderView) {
    const x = metOf(j.id), was = x.m, r = stepMeter(was, j, pos, Date.now());
    x.m = r.m;
    // Telefon uxlab qolgan bo'lsa, oradagi masofa yo'l bo'yicha hisoblanadi
    if (r.gap) { const [a, b] = r.gap, air = meters(a, b); drive(a, b, undefined, true).then((q) => { x.m = { ...x.m, run: (x.m.run ?? 0) + Math.max(air, Math.min(q.meters, air * 3)), out: (x.m.out ?? 0) + Math.min(outMeters(q.road ?? q.points), air * 3) }; }); }
    if (r.stopped) flash('Mashina yurdi, kutish to‘xtadi');
    const turned = !!was.w?.on !== !!x.m.w?.on, news = x.m !== was || (x.m.run ?? 0) !== x.sentRun;
    if (turned || (news && ((x.m.run ?? 0) - x.sentRun >= 100 || Date.now() - x.sent >= 10_000))) sendMet(j.id);
  }
  useEffect(() => { for (const j of jobs) if (j.meter || metOf(j.id).m.w?.on) countUp(j); }, [now, pos?.lat, pos?.lng, jobSig]); // eslint-disable-line react-hooks/exhaustive-deps
  function toggleWait(j: OrderView) { const x = metOf(j.id); x.m = x.m.w?.on ? stopWait(x.m, Date.now()) : startWait(x.m, j.state, pos, Date.now()); sendMet(j.id); }
  /** Oxirgi soniyagacha hisoblangan narxi bilan */
  function closed(j: OrderView): OrderView { if (!j.meter && !metOf(j.id).m.w) return j; countUp(j); const x = metOf(j.id); x.m = stopWait(x.m, Date.now()); sendMet(j.id); return { ...j, ...billOf({ price: j.base, meter: j.meter, wr: j.wr }, x.m) }; }
  // SINOV mashinasi manzilsiz safarda ham yuradi: shahar bo'ylab
  const led = sim ? jobs.find((j) => j.meter && j.state === 'riding' && !j.waiting)?.id : undefined;
  useEffect(() => {
    if (!led || !pos) return;
    let dead = false; const c = { lat: 41.5506, lng: 60.6317 };
    drive(pos, meters(pos, c) > 1500 ? c : { lat: 41.569, lng: 60.603 }).then((r) => { if (!dead) simRt.current = r; });
    return () => { dead = true; simRt.current = null; };
  }, [led]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Rejali reys boshlandi: yozilganlar oddiy buyurtmaga aylanadi */
  function startPlan(p: Plan) {
    const { list } = planSeats(p, live.bookings(p.id)), ts = Date.now();
    for (const b of list) {
      if (!b.seats.length) continue;
      const id = `r${p.id}${b.pid}`;
      live.publishAssign({ orderId: id, driverId: me.id, driverName: me.name, plate: me.plate ?? '', vehicle: me.vehicle!, color: me.color, model: me.model, status: 'taken', seatIds: b.seats, pk: live.pub, ts });
      live.publishOrder({ id, pid: b.pid, pname: b.name, vehicle: p.vehicle, seats: b.seats.length, seatIds: b.seats, dir: p.dir, lineId: p.lineId, pickup: b.pickup, drop: b.drop, walk: b.walk, forName: b.forName, pk: b.pk, km: Math.round(meters(b.pickup, b.drop) / 100) / 10, price: Math.round(b.price / b.wanted) * b.seats.length, wr: cfg.waitLine || undefined, status: 'open', ts });
    }
    if (p.lineId !== me.lineId) live.setProfile({ ...me, lineId: p.lineId });
    setDir(p.dir); setPeek(false);
    setStreetBy((x) => ({ ...x, [p.dir]: p.block ?? [] }));
    live.clearPlan(p.id);
    setOnline(true); setPlansOpen(false);
    flash(list.length ? `${list.length} ta yozilgan yo‘lovchiga xabar bordi` : 'Yo‘lga chiqdingiz');
  }
  const myPlans = live.plans.filter((p) => p.driverId === me?.id);
  const due = myPlans.find((p) => p.at - now < 10 * 60_000);
  // Yangi yozilgan yo'lovchi haqida xabar
  const books = myPlans.flatMap((p) => live.bookings(p.id)).map((b) => b.planId + b.pid);
  const knownBooks = useRef<string[] | null>(null);
  useEffect(() => {
    if (status !== 'ulandi') return;
    const add = knownBooks.current && books.filter((x) => !knownBooks.current!.includes(x));
    knownBooks.current = books;
    if (add?.length) { alertBeep(); flash('Rejali reysingizga yangi yo‘lovchi yozildi'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [books.join(), status]);

  const setSt = (l: OrderView[], s: 'arrived' | 'riding') => l.forEach((j) => j.assign && live.publishAssign({ ...j.assign, status: s, ...(s === 'riding' ? { on: Date.now() } : { here: Date.now() }) }));
  /** Narigi tomondagi yo'lovchi: faqat ko'rinadi */
  const far = (o: Pick<OrderView, 'lineId' | 'dir'>) => !!o.lineId && !!line && o.dir !== dir;
  function accept(o: OrderView) {
    if (far(o) && o.id !== offered?.id) return flash(`${o.dir === 'toMahalla' ? 'Shaharga' : 'Mahallaga'} yaqinlashganda olasiz`);
    if (share <= 0) return flash('Odam olish foizingiz 0%, hozir yo‘lovchi berilmaydi');
    if (notMine(o)) return flash('Bu yo‘lovchi navbatda sizdan oldin turgan haydovchiga taklif qilindi. U olmasa, sizga o‘tadi.', 6000);
    if (o.seats > free) return flash(`Joy yetmaydi: ${o.seats} kishi, sizda ${free} bo‘sh o‘rin`);
    left0.current.delete(o.id); setWaitOpen(false);
    const here = !!park && !!pos && !!o.lineId && meters(pos, o.pickup) < 160; // bekatda turibman: yo'lovchi o'zi keladi
    live.publishAssign({ orderId: o.id, driverId: me.id, driverName: me.name, plate: me.plate ?? '', vehicle: me.vehicle!, color: me.color, model: me.model, status: here ? 'arrived' : 'taken', here: here ? Date.now() : undefined, park: here || undefined, seatIds: giveSeats(o.seatIds, o.seats, taken, capacity), pk: live.pub, ts: Date.now() });
    setSel(null);
    if (!o.lineId && line) setOff('auto'); // butun mashina: endi faqat shu yo'lovchi aytgan joyga yuriladi
  }
  function finish(open: OrderView[]) {
    const l = open.map(closed);
    l.forEach((o) => { left0.current.add(o.id); if (o.assign) live.publishAssign({ ...o.assign, status: 'done', off: Date.now(), fin: o.price }); });
    book(l);
  }
  /** Tugagan safar hisobga yoziladi va summasi katta ko'rsatiladi */
  function book(l: OrderView[]) {
    const t = Date.now(), fresh = l.filter((o) => !log.some((x) => x.id === o.id)).length;
    if (fresh) { // ketma-ket bajarilgan safarlar yulduzni qaytaradi
      const was = live.actOf(me.id), r = live.starsOf(me.id).map((x) => x.r); let a = was;
      for (let i = 0; i < fresh; i++) a = served(a, r, t);
      live.publishAct(me.id, a!);
      const up = a!.adj - (was?.adj ?? 0); if (up > 0.001) flash(`Ketma-ket ${a!.run} ta safar: yulduzingiz ${up.toFixed(1).replace('.', ',')} ga oshdi`, 6000);
    }
    save([...l.map((o) => ({ id: o.id, name: o.pname, seats: o.seats, price: o.price, ts: t, from: o.pickup.label, to: o.meter ? (pos ? describe(pos) : 'Yo‘lovchi ko‘rsatgan joy') : o.drop.label })), ...log.filter((x) => !l.some((o) => o.id === x.id))]);
    setPay({ who: l.map((o) => ({ pid: o.pid, id: o.id, price: o.price, name: o.forName ?? o.pname })) });
    // Kunlik tarif, foizli tarif va yo'lovchi cashbacki (yo'lovchi telefoni ham yozadi, raqami bir xil bo'lgani uchun ikki marta qo'shilmaydi)
    dayFees(live.walletOf(me.id), pul, l.map((o) => tierOf(me.vehicle, o)), t).forEach((r) => live.pay(me.id, r));
    l.forEach((o) => live.pay(me.id, pctRow(live.walletOf(me.id), pul, me.vehicle, o, t)));
    l.forEach((o) => { live.pay(o.pid, bonusRow(live.walletOf(o.pid), pul, o.id, t)); live.awardRef(o.ref, o.pid); });
    live.awardRef(live.refTag, me.id);
    if (off === 'auto') setOff('');
  }
  // CASHBACKDAN TO'LANDI: ovoz bilan aytiladi, olinadigan naqd puldan ayiriladi
  const [cashed, setCashed] = useState<string[]>([]);
  const cashNow = orders.filter((o) => o.cash && o.assign?.driverId === me?.id && !cashed.includes(o.id));
  useEffect(() => {
    if (!cashNow.length) return;
    setCashed((l) => [...l, ...cashNow.map((o) => o.id)]);
    const l = cashNow.filter((o) => now - o.cash! < 120_000);
    if (l.length) { say('cashpaid'); flash(`${l.map((o) => o.forName ?? o.pname).join(', ')}: yo‘l haqi cashbackdan to‘landi, hisobingizga ${som(l.reduce((a, o) => a + o.price, 0))} tushdi`, 8000); }
  }, [cashNow.map((o) => o.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  // Admin hisobni to'ldirdi
  const tops = Object.entries(live.walletOf(me?.id) ?? {}).filter(([, m]) => m.k === 'top' || m.k === 'gift'), topSeen = useRef<number | null>(null);
  useEffect(() => {
    if (!live.ready) return;
    const was = topSeen.current; topSeen.current = tops.length;
    const last = tops.map(([, m]) => m).sort((a, b) => b.ts - a.ts)[0];
    if (pul.on && was != null && tops.length > was && last.n > 0) { say('topup'); flash(`Hisobingizga ${som(last.n)} tushdi`, 7000); }
  }, [live.ready, tops.length]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Naqd pul olindi: yo'lovchidan endi cashback so'ralmaydi */
  function gotCash() { pay?.who.forEach((w) => { const o = orders.find((x) => x.id === w.id); if (o?.assign && !o.cash) live.publishAssign({ ...o.assign, got: Date.now() }); }); setPay(null); }
  /** Voz kechsa yulduzi kamayadimi: yo'nalishsiz buyurtmada ha. Kelib 5 daqiqa kutgan bo'lsa (yo'lovchi chiqmadi), yo'q */
  const noShow = (o: OrderView) => o.state === 'arrived' && !!o.assign?.here && now - o.assign.here > 5 * 60_000;
  /** Bekor qilsa hisobidan yechiladigan summa: safar tugaganda olinadigan pulning o'zi. Yo'lovchi chiqmagan bo'lsa, olinmaydi */
  const cutOf = (o: OrderView) => (noShow(o) ? [] : dropRows(live.walletOf(me.id), pul, me.vehicle, o, now));
  const cutSum = (o: OrderView) => -cutOf(o).reduce((a, [, m]) => a + m.n, 0);
  const fine = (o: OrderView) => (o.lineId || noShow(o) ? 0 : ((live.actOf(me.id)?.miss ?? 0) + 1) % 5 ? 0.2 : 0.3);
  function release(o: OrderView) {
    const f = fine(o), cut = cutOf(o), sum = cutSum(o);
    cut.forEach((r) => live.pay(me.id, r));
    left0.current.add(o.id); live.releaseOrder(o, me.id);
    if (f) live.publishAct(me.id, missed(live.actOf(me.id), Date.now()));
    flash(['Buyurtma bekor qilindi', sum > 0 ? `hisobingizdan ${som(sum)} yechildi` : '', f ? `yulduzingiz ${String(f).replace('.', ',')} ga kamaydi` : ''].filter(Boolean).join(', '), 6000);
  }
  function goOffline() { if (me && pos) live.publishDriver({ id: me.id, name: me.name, vehicle: me.vehicle!, color: me.color, plate: me.plate ?? '', capacity, free, lat: pos.lat, lng: pos.lng, online: false, ts: Date.now() }); }

  // Kutayotganlar: haydovchi o'z yo'nalishidagi hammani ko'radi; butun mashina so'ralsa, faqat o'ziga kelgan taklifni
  const waiting = orders.filter((o) => {
    if (!online || share <= 0 || o.assign?.driverId === me?.id) return false;
    // Damas buyurtmasi yengil avtoga faqat Damas qolmaganda (taklif bo'lib) keladi
    if (o.vehicle !== me?.vehicle || !o.lineId) return o.id === offered?.id || (o.state === 'waiting' && seenOffers.current.has(o.id));
    return (o.state === 'waiting' || o.state === 'taken' || o.state === 'arrived') && !!line && (o.id === offered?.id || onLine({ lineId: line.id, dir: view }, o));
  }).sort((a, b) => Number(a.state !== 'waiting') - Number(b.state !== 'waiting') || (pos ? meters(pos, a.pickup) - meters(pos, b.pickup) : 0));

  // Ishda, bo'sh joy bor, taklif kelmagan: ilova odam qidiryapti
  const seeking = online && only && free > 0 && !offered && status === 'ulandi';
  const marks = useMemo<Mark[]>(() => {
    const m: Mark[] = [];
    if (pos) m.push({ id: 'me', lat: pos.lat, lng: pos.lng, kind: me?.vehicle ?? 'damas', color: me?.color, seek: seeking });
    if (placing) return m;
    if (line) {
      m.push({ id: 'city', lat: line.city.lat, lng: line.city.lng, kind: 'city', label: line.city.label });
      boardStops(line, view, view === dir ? plan?.all : undefined).forEach((s, i) => m.push({ id: 's' + i, lat: s.lat, lng: s.lng, kind: s.main ? 'main' : 'stop', label: s.label }));
    }
    for (const o of jobs) {
      if (o.state !== 'riding') m.push({ id: 'o' + o.id, lat: o.pickup.lat, lng: o.pickup.lng, kind: 'pass-blue', label: String(o.seats) });
      else if (!o.meter && (!line || meters(o.drop, line.city) > 30)) m.push({ id: 'drop' + o.id, lat: o.drop.lat, lng: o.drop.lng, kind: 'drop' });
    }
    for (const o of [...jobs, ...(offered ? [offered] : [])]) { const p = people[o.id]; if (p && o.state !== 'riding' && (jobs.includes(o) || see(o).from) && meters(p.at, o.pickup) > 15) m.push({ id: 'p' + o.id, ...p.at, kind: 'walker', label: o.forName ?? o.pname }); }
    const go = waiting.find((o) => !o.lineId && !o.meter && see(o).to && (o.id === sel || (o.offer?.to === me?.id && now < o.offer!.until)));
    if (go || wholeO) m.push({ id: 'manzil', lat: (go ?? wholeO)!.drop.lat, lng: (go ?? wholeO)!.drop.lng, kind: 'drop' }); // butun mashina: qayerga borishi oldindan ko'rinadi
    for (const o of waiting) if (see(o).from) m.push({ id: 'o' + o.id, lat: o.pickup.lat, lng: o.pickup.lng, kind: o.state === 'waiting' ? 'pass-green' : 'pass-yellow', label: String(o.seats), onClick: () => setSel(o.id) });
    mudMap?.ways.forEach((w, i) => { if (pathLength(w) > 30) { const p = w[Math.floor(w.length / 2)], q = w.length === 2 ? { lat: (w[0].lat + w[1].lat) / 2, lng: (w[0].lng + w[1].lng) / 2 } : p; m.push({ id: 'loy' + i, ...q, kind: 'mud' }); } });
    for (const d of drivers) if (d.id !== me?.id && isLive(d, now) && d.vehicle === me?.vehicle) m.push({ id: 'dv' + d.id, lat: d.lat, lng: d.lng, kind: d.vehicle, color: d.color });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, jobSig, spotSig, people, offered?.id, wholeO?.id, waiting.map((o) => o.id + o.state).join(), drivers, now, view, placing, line, mudMap]);

  const net = useMemo<NetLine[]>(() => (line && pts ? lineNet(line, path!.base, dir, { color: lineColor(line), no: line.no } as Partial<NetLine>, undefined, plan?.all) : []), [line, pts]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Taklif kelganda: mashina, yo'lovchi va u chiqadigan bekat bitta ekranga sig'adi */
  const seeNew = offered && see(offered).from && !target && pos ? [pos, offered.pickup, ...(offered.lineId || offered.meter || !see(offered).to ? [] : [offered.drop]), ...(people[offered.id] ? [people[offered.id].at] : [])] : null;
  // Bron so'rovlari
  const asks = live.asks.filter((a) => a.driverId === me?.id && a.state === 'sent');
  const askSeen = useRef<string[]>([]);
  useEffect(() => {
    if (asks.some((a) => !askSeen.current.includes(a.id))) { alertBeep(); flash('Yangi bron so‘rovi keldi'); }
    askSeen.current = asks.map((a) => a.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asks.map((a) => a.id).join()]);
  function answer(a: Ask, yes: boolean) {
    if (yes) {
      const close = myPlans.filter((p) => Math.abs(p.at - a.at) < 20 * 60_000);
      const same = close.find((p) => p.lineId === a.lineId && p.dir === a.dir);
      if (close.length && !same) return flash('Bu vaqtga yaqin boshqa rejangiz bor. Avval uni bekor qiling yoki so‘rovni rad eting.', 7000);
      if (same && planSeats(same, live.bookings(same.id)).free < a.seats) return flash(`Bu reysda ${planSeats(same, live.bookings(same.id)).free} joy qolgan, ${a.seats} kishi sig‘maydi.`, 6000);
      const plan: Plan = same ?? { id: newId('n'), driverId: me.id, driverName: me.name, plate: me.plate ?? '', vehicle: me.vehicle!, color: me.color, capacity, lineId: a.lineId, dir: a.dir, at: a.at, pk: live.pub, model: me.model, ts: Date.now() };
      if (!same) live.publishPlan(plan);
      const taken = planSeats(plan, live.bookings(plan.id)).taken;
      live.publishBooking({ planId: plan.id, pid: a.pid, name: a.pname, pk: a.pk, seatIds: giveSeats(undefined, a.seats, taken, capacity), pickup: a.pickup, drop: a.drop, walk: a.walk, price: a.price, ts: Date.now() });
      flash(`${a.pname} ${whenText(a.at)} ga yozildi`);
    }
    live.publishAsk({ ...a, state: yes ? 'yes' : 'no' });
  }

  if (!me) return null;
  // Vaqtga yozilgan yo'lovchilar: yo'nalishim bo'yicha
  const wantAll = live.wants.filter((w) => w.lineId === home?.id && (!w.v || w.v === me.vehicle)), wantN = wantAll.reduce((a, w) => a + w.seats, 0);
  const wantFirst = wantAll[0], wantAt = wantFirst ? wantAll.filter((w) => w.at === wantFirst.at && w.dir === wantFirst.dir).reduce((a, w) => a + w.seats, 0) : 0;
  const chosen = offered ?? waiting.find((o) => o.id === sel) ?? null;
  const secs = offered ? Math.max(0, Math.ceil(((offered.offer?.until ?? 0) - now) / 1000)) : 0;
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const today = log.filter((t) => t.ts >= start.getTime());
  const sum = (l: Trip[]) => l.reduce((a, t) => a + t.price, 0);
  const arrived = phase.filter((j) => j.state === 'arrived');
  const riding = phase.filter((j) => j.state === 'riding');
  const near = riding.filter((j) => !target || meters(j.drop, riding[0].drop) < 100);
  const list = waiting.filter((o) => o.id !== offered?.id && o.state === 'waiting');

  return (
    <div className="stage relative h-full w-full overflow-hidden bg-canvas">
      <LiveMap cams heat={heat} panel gift={gameOn && !placing && !jobs.length ? giftOf(cfg.game, now, live.winsOf(cfg.game?.id).length, () => setGameOpen(true), onAir.on) : undefined} marks={marks} walk={walks} net={placing || rt || trip ? undefined : net} next={placing ? null : trip} mud={placing ? null : mudMap} fitPts={seeNew} speed={sim ? null : gps.speed} followMoving={!target} car={target ? pos : null} route={placing ? null : rt?.points ?? null} rough={!!rt && !rt.byRoad} topPad={(line ? 175 : 125) + (pul.on && !jobs.length ? 50 : 0)} bottomPad={sheetH}
        fitKey={placing ? null : target ? `${target.order.id}:${target.kind}${target.kind === 'pickup' && people[target.order.id] ? '|p' : ''}` : seeNew ? `of${offered!.id}|${seeNew.length}` : walks.some((w) => w.length > 1) ? 'w' + waitFor.map((j) => j.id).join() : line ? `line:${line.id}` : null} follow={!placing && !offered && pos ? pos : null} onLocate={!placing && pos ? () => setCenterKey(Date.now()) : undefined}
        onCenter={placing ? setCenter : undefined}
        centerOn={placing ? { ...(pos ?? cfg.lines[0]?.city ?? { lat: 41.55, lng: 60.63 }), key: 'pl' + placing, zoom: 15 } : pos && (centerKey || !line) ? { ...pos, key: centerKey || 'first', zoom: centerKey ? 16 : 13 } : null} />

      {!placing && (
        <div className="topbar absolute top-3 z-[500] flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <button aria-label="Menyu" onClick={() => setMenu(true)} className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-white shadow-md"><Icon name="menu" /></button>
            <WorkSwitch on={online} note={seeking ? 'Odam qidirilyapti' : undefined} locked={jobs.length > 0} text={seeking && !freeNow ? 'Keyingi buyurtma uchun' : freeNow ? `${freeNow} joy bo‘sh` : 'Joy to‘ldi'} onChange={(v) => { if (!v) goOffline(); setOnline(v); }} />
            <NightButton className="hush h-12 w-12 shadow-md" />
          </div>
          {!svc.line && !line ? null : off && !isDamas && svc.free && home ? (
            <div className="flex min-h-12 items-center gap-2.5 rounded-[14px] bg-white py-1.5 pl-3 pr-1.5 shadow-md">
              <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[15px]">Yo‘nalishdan chiqqansiz</b><span className="block text-[13px]">{off === 'auto' ? 'Yo‘lovchi aytgan joyga borasiz' : 'Faqat butun mashina buyurtmasi keladi'}</span></span>
              {!jobs.length && <button onClick={() => setOff('')} className="h-10 flex-none rounded-xl bg-brand-soft px-3 text-sm font-extrabold text-brand-ink">{home.no}-yo‘nalishga qaytish</button>}
            </div>
          ) : <button disabled={jobs.length > 0 || !myLines.length} onClick={() => setLineSheet(true)} className="flex h-12 items-center gap-2.5 rounded-[14px] bg-white px-1.5 text-left shadow-md">
            {line ? <LineNo no={line.no} color={lineColor(line)} /> : <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold text-ink"><Icon name="swap" size={20} /></span>}
            <span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{line ? line.name : myLines.length ? 'Yo‘nalish raqamini tanlang' : svc.free ? 'Faqat butun mashina' : 'Yo‘nalish tanlanmagan'}</span>
            {!jobs.length && <Icon name="next" className="mr-1 flex-none text-ink-3" />}
          </button>}
          {line && (
            <div className="hush grid grid-cols-2 gap-1 rounded-[14px] bg-white p-1 shadow-md">
              {([['toCity', 'Shaharga', 'city'], ['toMahalla', 'Mahallaga', 'village']] as const).map(([d, l, ic]) => (
                <button key={d} disabled={oldTrip} aria-pressed={(oldTrip ? back : view) === d} onClick={() => choose(d)} className={`flex h-11 items-center justify-center gap-2 rounded-[11px] text-[15px] font-extrabold ${(oldTrip ? back : view) === d ? (view === dir ? 'bg-brand text-ink' : 'bg-brand-soft text-brand-ink') : 'text-ink-2'}`}><Icon name={ic} size={25} className="flex-none" />{l}</button>
              ))}
            </div>
          )}
          {line && ahead && !offered && <LineForecast line={line} onClose={() => setAhead(false)} />}
          {!line && canAhead && ahead && !offered && <RoamForecast x={fx} pos={pos} onClose={() => setAhead(false)} />}
          {((pul.on && !jobs.length) || (canAhead && !ahead)) && <div className="flex gap-2">
            {pul.on && !jobs.length && <button onClick={() => setWallet(true)} className={`hush flex h-11 min-w-0 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-extrabold shadow-md ${balance(live.walletOf(me.id)) < 0 ? 'text-red-700' : ''}`}><Icon name="wallet" size={20} className="flex-none text-brand-ink" /><span className="font-semibold text-ink-2">Hisob</span>{som(balance(live.walletOf(me.id))).replace('-', '−')}</button>}
            {canAhead && !ahead && <span className="hush"><AiButton on={false} onClick={() => setAhead(true)} /></span>}
          </div>}
          {view !== dir && !jobs.length && <div role="status" className="rounded-xl bg-white px-3 py-2 text-sm font-bold leading-snug shadow-md">{view === 'toMahalla' ? 'Shahardagi' : 'Mahalladagi'} yo‘lovchilarni faqat ko‘ryapsiz. {view === 'toMahalla' ? 'Shaharga' : 'Mahallaga'} yaqinlashganda ular sizga beriladi.</div>}
          {soon && jobs.length > 1 && <div className="rounded-xl bg-white px-3 py-2 text-sm font-bold shadow-md">Keyingi yo‘lovchi sizni kutyapti. Avval mashinadagini yetkazing.</div>}
          {lead != null && !soon && <div className="rounded-xl bg-white px-3 py-2 text-sm font-bold shadow-md">Yetib boryapsiz: {dir === 'toMahalla' ? 'mahallaga qaytishga' : 'shaharga qaytishga'} odam qidirilyapti, {free} joy.</div>}
          {!only && <div className="rounded-xl bg-navy px-3 py-2 text-center text-sm font-bold text-white" role="status">Siz boshqa oynada ham ishdasiz. Yo‘lovchilar o‘sha oynadagi joyingizni ko‘radi.<button onClick={() => { setSimPos(null); setBoot(Math.max(Date.now(), live.bootOf(me.id) + 1)); }} className="ml-2 h-9 rounded-lg bg-brand px-3 font-extrabold text-ink">Shu yerda ishlash</button></div>}
          {status !== 'ulandi' && <div className="rounded-xl bg-red-700 px-3 py-2 text-center text-sm font-bold text-white" role="status">{status === 'ulanmoqda' ? 'Serverga ulanmoqda…' : 'Internet yo‘q. Buyurtmalar kelmaydi.'}</div>}
          {gps.error && !sim && <button onClick={() => setPlacing('car')} className="rounded-xl bg-gold-soft px-3 py-2 text-left text-sm font-semibold text-gold-ink">{gps.error} <u>Joyimni xaritada ko‘rsatish</u></button>}
          {jobs.filter((j) => j.coming && j.state !== 'riding').map((j) => <div key={j.id} role="status" className="flex min-h-12 items-center gap-2.5 rounded-[14px] bg-brand px-4 py-2 text-base font-extrabold text-ink shadow-md"><Icon name="walk" size={22} className="flex-none" /><span className="min-w-0 truncate">{j.forName ?? j.pname}: hozir chiqaman</span></div>)}
          <RainAsk me={me.id} pos={pos} quiet={!!offered || menu || !!chat || !!callPeer || sim || (gps.speed ?? 0) > 2 || jobs.length > 0} />
          {!menu && !chat && <MsgPop rides={jobs.map((j) => ({ id: j.id, name: j.forName ?? j.pname }))} me={me.id} openId={chat} onOpen={setChat} sec={(id) => { const j = jobs.find((x) => x.id === id); if (!j || !pos || j.state !== 'taken') return null; return target?.order.id === id && rt && left != null && rt.meters ? rt.seconds * (left / rt.meters) : (meters(pos, j.pickup) * 1.3) / 10; }} />}
          {toast && <div className="rounded-xl bg-navy px-3 py-2.5 text-center text-sm font-bold text-white" role="status">{toast}</div>}
        </div>
      )}

      <Sheet onHeight={setSheetH} limit={0.52} mode={placing ? 'pl' : chosen?.id ?? target?.order.id ?? ''} watch={`${chosen?.id ?? ''}|${jobSig}|${jobs.map((j) => j.coming ?? '').join()}|${list.length}|${asks.length}|${wantN}`} footer={!placing && online && !offered && list.length ? <WaitButton list={list} onClick={() => setWaitOpen(true)} /> : null}><div className="flex flex-col gap-3">
        {placing ? (
          <>
            <span><span className="block text-sm font-bold text-ink-3">Mashina turgan joy: xaritani suring</span><span className="block truncate text-lg font-extrabold">{center ? describe(center) : '…'}</span></span>
            <div className="flex gap-2">
              <button onClick={() => setPlacing(null)} className="h-14 flex-1 rounded-xl2 border-[1.5px] border-line font-extrabold">Bekor</button>
              <button disabled={!center} onClick={() => {
                if (!center) return;
                setSimPos(center); setSim(true);
                setPlacing(null);
              }} className="h-14 flex-[2] rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:opacity-50">Shu joyni saqlash</button>
            </div>
          </>
        ) : (
          <>
            {!offered && (() => {
              const inCar = jobs.filter((j) => j.state === 'riding'), wait = jobs.length - inCar.length, back0 = streetBy[back].length, n = inside;
              const setN = (k: number) => setStreet((l) => (k > l.length ? giveSeats(l, k, [...taken, ...takenNow].filter((x) => !l.includes(x)), capacity) : l.slice(0, k)));
              return (
                <div className={`flex flex-none flex-col gap-2 rounded-2xl border-[1.5px] border-line p-3 ${target ? 'order-1' : ''}`}>
                  <button onClick={() => setSeatSheet(true)} className="flex items-center gap-3 text-left">
                    <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-full text-xl font-extrabold ${n ? 'bg-brand text-ink' : 'bg-soft text-ink-2'}`}>{n}</span>
                    <span className="min-w-0 flex-1 leading-tight"><b className="block text-[16px]">{n ? `Mashinada ${n} kishi` : wait ? 'Hali hech kim o‘tirmagan' : 'Mashina bo‘sh'}</b><span className="block text-[13px] text-ink-2">{freeNow} joy bo‘sh{wait ? `, ${wait} ta buyurtma kutyapti` : ''}{inCar.length ? `. ${inCar.map((j) => `${j.forName ?? j.pname} (${j.seats})`).join(', ')}` : ''}</span></span>
                    <span className="flex-none text-sm font-extrabold text-brand-ink">Joylar</span>
                  </button>
                  <div className="flex items-center justify-between gap-2 border-t border-hair pt-2"><span className="text-[15px] font-bold">Yo‘ldan o‘tirganlar</span><Stepper label="Yo‘ldan o‘tirganlar" value={street.length} min={0} max={street.length + Math.min(free, freeNow)} onChange={setN} /></div>
                  {back0 > 0 && <div className="flex items-center justify-between gap-2"><span className="text-[15px]">Oldingi tomondan {back0} kishi hali mashinada</span><button onClick={() => setStreetBy((x) => ({ ...x, [back]: [] }))} className="h-10 flex-none rounded-xl bg-brand-soft px-3 text-sm font-extrabold text-brand-ink">Tushdi</button></div>}
                </div>
              );
            })()}
            {!offered && line && live.ready && <LockCard me={me.id} line={line} onDone={flash} />}
            {!offered && share < 100 && <ShareNote id={me.id} />}
            {comeBack && (
              <div role="alertdialog" aria-label="Navbat" className="flex flex-none flex-col gap-3 rounded-2xl border-2 border-brand bg-brand-soft p-3.5">
                <span className="leading-snug"><b className="block text-lg">Sizga 1-navbat berilsinmi?</b><span className="text-[15px] text-ink-2">Siz birinchi bo‘lib ketgan edingiz, mashina to‘lmay qaytdingiz.</span></span>
                <div className="flex gap-2"><button onClick={() => { inQ.current = { ...inQ.current, was: null }; setBump((n) => n + 1); }} className="h-12 flex-1 rounded-xl bg-white text-base font-extrabold">Yo‘q</button><button onClick={() => { inQ.current = takeBack(inQ.current, Date.now()); setBump((n) => n + 1); }} className="h-12 flex-[1.7] rounded-xl bg-brand text-base font-extrabold text-ink">Ha, berilsin</button></div>
              </div>
            )}
            {!offered && meQ && <QueueCard me={meQ} place={qe === 'c' ? line!.city.label : line!.stops[0]?.label ?? ''} onBlack={blk.on && !blackN ? () => setBlackOpen(true) : undefined} />}
            {due && !jobs.length && !chosen && (
              <div className="flex flex-none flex-col gap-2 rounded-2xl bg-gold-soft p-3.5"><b className="text-gold-ink">{whenText(due.at, now)} reysingiz vaqti yaqinlashdi, {planSeats(due, live.bookings(due.id)).list.length} kishi yozilgan.</b><button onClick={() => startPlan(due)} className="h-12 rounded-xl bg-brand text-[15px] font-extrabold text-ink">Yo‘lga chiqdim</button></div>
            )}
            {asks.map((a) => (
              <div key={a.id} className="flex flex-none flex-col gap-1.5 rounded-2xl bg-brand-soft p-3.5">
                <div className="flex items-baseline justify-between gap-2"><span className="text-[13px] font-extrabold text-gold-ink">Bron so‘rovi</span><b className="text-xl">{som(a.price)}</b></div>
                <b className="text-lg leading-tight">{whenText(a.at, now)}, {a.pname}, {a.seats} kishi</b>
                <span className="text-[15px] text-ink-2">{(() => { const l = cfg.lines.find((x) => x.id === a.lineId); return l ? `${l.no}-yo‘nalish, ` : ''; })()}{a.dir === 'toCity' ? 'shaharga' : 'mahallaga'}. {a.pickup.label} → {a.drop.label}</span>
                <div className="mt-1 flex gap-2"><button onClick={() => answer(a, false)} className="h-12 flex-1 rounded-xl border-[1.5px] border-line text-[15px] font-extrabold">Yo‘q</button><button disabled={status !== 'ulandi'} onClick={() => answer(a, true)} className="h-12 flex-[1.7] rounded-xl bg-brand text-base font-extrabold text-ink disabled:opacity-40">Roziman</button></div>
              </div>
            ))}
            {chosen && (chosen.state === 'waiting' ? (
              <div className={`flex flex-col gap-2 rounded-2xl p-3.5 ${offered ? 'bg-brand-soft' : 'bg-brand-soft'}`}>
                {offered && <div className="h-2 overflow-hidden rounded-full bg-white" aria-hidden="true"><div className="h-full rounded-full bg-gold transition-[width] duration-1000 ease-linear" style={{ width: `${(secs / OFFER_SECONDS) * 100}%` }} /></div>}
                <div className="flex items-baseline justify-between gap-2"><span className="text-[13px] font-extrabold text-ink-2">{offered ? `Sizga taklif, ${secs} soniya` : 'Kutayotgan yo‘lovchi'}</span><span className="text-xl font-extrabold">{see(chosen).sum ? som(chosen.price) + (chosen.meter ? ' dan' : '') : ''}</span></div>
                <span className="text-lg font-extrabold leading-tight">{chosen.forName ?? chosen.pname}{live.ratingOf(chosen.pid) ? ` ${stars(live.ratingOf(chosen.pid))}` : ''}, {chosen.seats} kishi{pos && see(chosen).dist ? `, ${fmtKm(meters(pos, chosen.pickup) * 1.3)} narida` : ''}</span>
                <span className="text-[15px] text-ink-2">{chosen.lineId ? '' : <b className="text-ink">{chosen.comfort ? 'Komfort' : svc.line ? 'Butun mashina' : 'Taksi'}{see(chosen).to && !chosen.meter ? `, ${fmtKm(chosen.km * 1000)}` : ''}. </b>}{chosen.meter ? <b className="text-ink">Yo‘lni yo‘lovchi ko‘rsatadi, 1 km {som(chosen.meter.km)}. </b> : ''}{chosen.door ? <b className="text-ink">{chosen.dir === 'toMahalla' ? 'Uyigacha olib borasiz' : 'Uyidan olib ketasiz'}: yo‘ldan {fmtKm(chosen.door.m)} ichkarida, +{som(chosen.door.fee)}. </b> : ''}{chosen.vehicle !== me.vehicle ? 'Damas yo‘lovchisi, yo‘l bo‘yida oladi. ' : ''}{chosen.forName ? `${chosen.pname} chaqirdi. ` : ''}{see(chosen).from ? chosen.pickup.label : ''}{see(chosen).to && !chosen.meter ? ` → ${chosen.drop.label}` : ''}</span>
                {!see(chosen).to && !(chosen.meter && see(chosen).from && see(chosen).sum) && <span className="text-[13px] font-semibold text-ink-2">Yulduzingiz ★ {(rating ?? 5).toFixed(1).replace('.', ',')}. {!see(chosen).from ? 'Yo‘lovchi joyi' : !see(chosen).sum ? 'Narx va manzil' : 'Manzil'} olganingizdan keyin ochiladi.</span>}
                {contacts.phones[chosen.id] && <b className="text-lg tracking-wide">{showPhone(contacts.phones[chosen.id])}</b>}
                {!see(chosen).from ? null : people[chosen.id] && people[chosen.id].m > 30 ? <span className="text-[15px] font-bold text-brand-ink">Yo‘lovchi bekatdan {fmtKm(people[chosen.id].m)} narida, {Math.max(1, Math.ceil(people[chosen.id].sec / 60))} daqiqada {chosen.want === me.id ? 'yetib keladi' : 'chiqadi'}</span> : onRoadText(chosen, now) && <span className="text-[15px] font-bold text-brand-ink">{onRoadText(chosen, now)}</span>}
                {now2.length > 0 && chosen.dir === dir && <span className="text-sm font-bold text-ink-2">Hozirgi yo‘lovchilaringizni tushirgandan keyin olasiz.</span>}
                {chosen.seats > free && <span className="text-sm font-bold text-red-700">Sig‘maydi: sizda {free} joy bo‘sh</span>}
                <div className="mt-1 flex gap-2">
                  <button onClick={() => { if (offered) live.publishDecline(chosen.id, me.id); setSel(null); }} className="h-14 flex-1 rounded-xl2 bg-white font-extrabold">{offered ? 'Rad etish' : 'Yopish'}</button>
                  {!offered && far(chosen) ? <span className="flex h-14 flex-[1.7] items-center justify-center rounded-xl2 bg-white/60 px-2 text-center text-[13px] font-bold leading-tight text-ink-2">{chosen.dir === 'toMahalla' ? 'Shaharga' : 'Mahallaga'} yaqinlashganda olasiz</span> : <button onClick={() => accept(chosen)} disabled={chosen.seats > free || status !== 'ulandi'} className="h-14 flex-[1.7] rounded-xl2 bg-brand text-lg font-extrabold text-ink disabled:opacity-40">Qabul qilish</button>}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-gold-soft px-3.5 py-3"><span className="text-[15px] font-bold">{chosen.pname}ni boshqa haydovchi olgan</span><button onClick={() => setSel(null)} className="h-11 px-2 text-sm font-extrabold underline">Yopish</button></div>
            ))}

            {target && turn && !(left != null && left < 60) && (
              <div className="flex flex-none items-center gap-3 rounded-2xl bg-navy px-3.5 py-2.5 text-white">
                <TurnArrow kind={turn.turn.kind} />
                <span className="min-w-0 leading-tight"><b className="block text-xl">{turnM(turn.m)}</b><span className="block truncate text-[15px] font-bold">{turnText(turn.turn)}</span></span>
              </div>
            )}
            {target && (
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0"><span className="block text-[13px] font-bold text-brand-ink">{target.kind === 'pickup' ? 'Yo‘lovchiga boring' : 'Manzilga boring'}</span><span className="block truncate text-lg font-extrabold">{target.kind === 'pickup' ? target.order.pickup.label : target.order.drop.label}</span></span>
                {rt && left != null && left < 60 ? <span className="flex-none text-base font-extrabold text-brand-ink">Yetib keldingiz</span> : rt && left != null && <span className="flex-none text-right leading-tight"><b className="text-lg">{fmtKm(left)}</b><br /><span className="text-sm text-ink-2">{fmtMin(rt.meters ? rt.seconds * (left / rt.meters) : 0)}</span></span>}
              </div>
            )}
            {target && alt && <div className="flex flex-none items-center gap-2.5 rounded-2xl bg-[#F4EBE1] py-2 pl-3 pr-2 text-[#5B3A18]"><MudIcon /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{fmtKm(alt.save)} qisqa yo‘l</b><span className="block text-[13px] font-semibold">Tuproq, loy bo‘lishi mumkin</span></span><button onClick={() => setMuddy(tgtKey)} className="h-12 flex-none rounded-xl bg-[#fff] px-3.5 text-[15px] font-extrabold text-[#5B3A18]">Shu yo‘ldan</button></div>}
            {target && !alt && mudM > 30 && <div className="flex flex-none items-center gap-2.5 rounded-2xl bg-[#F4EBE1] py-2 pl-3 pr-2 text-[#5B3A18]"><MudIcon /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]"><span className="whitespace-nowrap">{fmtKm(mudM)}</span> tuproq yo‘l</b><span className="block text-[13px] font-semibold">Loy bo‘lishi mumkin</span></span>{muddy === tgtKey && <button onClick={() => setMuddy(null)} className="h-12 flex-none rounded-xl bg-[#fff] px-3.5 text-[15px] font-extrabold text-[#5B3A18]">Aylanib o‘tish</button>}</div>}
            {arrived.length > 1 && <button onClick={() => setSt(arrived, 'riding')} className="h-14 flex-none rounded-xl2 bg-brand text-lg font-extrabold text-ink">Hammasi o‘tirdi, ketdik</button>}
            {near.length > 1 && !phase.some((j) => j.state !== 'riding') && <button onClick={() => finish(near)} className="h-14 flex-none rounded-xl2 bg-brand text-lg font-extrabold text-ink">Hammasi tushdi, {som(near.reduce((a, o) => a + o.price, 0))}</button>}
            {[...phase, ...jobs.filter((j) => !phase.includes(j))].map((j) => {
              const at = !j.meter && !!pos && meters(pos, j.drop) < 200, secW = j.waitSec + (j.waiting ? Math.max(0, (now - (live.meterOf(j.id)?.w?.t ?? now)) / 1000) : 0);
              return (
                <div key={j.id} className="flex flex-none flex-col gap-2.5 rounded-2xl border-[1.5px] border-line p-3">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1"><span className="block truncate text-base font-extrabold">{j.forName ?? j.pname}, {j.seats} kishi</span><span className="block truncate text-sm text-ink-2">{j.assign?.seatIds?.length ? `${j.assign.seatIds.join(', ')}-joy, ` : ''}{som(j.price)}{j.cash ? <b className="text-brand-ink">, cashbackdan to‘landi</b> : ''}</span>{j.door && <span className="block truncate text-[13px] font-bold">{j.dir === 'toMahalla' ? 'Uyigacha olib boring' : 'Uyidan olib keting'}: {fmtKm(j.door.m)} ichkarida</span>}{!j.lineId && <span className="block truncate text-[13px] font-bold">{j.meter ? (j.state === 'riding' ? `Yo‘lni yo‘lovchi ko‘rsatadi. ${fmtKm(j.run)} yurildi` : 'Yo‘lni yo‘lovchi ko‘rsatadi') : `Butun mashina, ${fmtKm(j.km * 1000)}: ${j.drop.label}`}</span>}{!j.waiting && j.waitFee > 0 && <span className="block text-[13px] font-bold">Kutish {Math.floor(j.waitSec / 60)} daqiqa, {som(j.waitFee)} qo‘shilgan</span>}{(j.state === 'taken' || (j.state === 'arrived' && (people[j.id] || j.assign?.park))) && <span className="block text-[13px] font-bold text-brand-ink">{!phase.includes(j) ? j.lineId ? 'Qaytishda olasiz' : 'Shu safardan keyin olasiz' : people[j.id] ? (people[j.id].m <= 30 ? (j.lineId && !j.door ? 'Bekatda kutyapti' : 'Shu yerda kutyapti') : j.assign?.park ? `${Math.max(1, Math.ceil(people[j.id].sec / 60))} daqiqada yetib keladi, ${fmtKm(people[j.id].m)} qoldi` : `Bekatgacha ${fmtKm(people[j.id].m)}, ${Math.max(1, Math.ceil(people[j.id].sec / 60))} daqiqa piyoda`) : onRoadText(j, now)}</span>}</span>
                    {j.state !== 'riding' && <><CallButton onClick={() => setCallFor(j.id)} />
                    <ChatButton n={unread(j.id)} onClick={() => setChat(j.id)} /></>}
                  </div>
                  {j.state !== 'riding' && contacts.phones[j.id] && <a href={`tel:${contacts.phones[j.id]}`} className="-mt-1 text-lg font-extrabold tracking-wide underline decoration-brand decoration-2 underline-offset-4">{showPhone(contacts.phones[j.id])}</a>}
                  {j.state === 'taken' && <button onClick={() => setSt([j], 'arrived')} className="h-12 rounded-xl bg-brand-soft text-[15px] font-extrabold text-brand-ink">Yetib keldim</button>}
                  {!!j.wr && !j.cash && !j.assign?.park && (j.state === 'arrived' || j.state === 'riding') && (j.waiting
                    ? <div className="flex items-center gap-3 rounded-xl bg-gold-soft py-2 pl-3.5 pr-2 text-gold-ink"><span className="min-w-0 flex-1 leading-tight" role="timer"><b className="block text-[22px] tabular-nums leading-none">{clock(secW)}</b><span className="mt-1 block text-[13px] font-bold">Kutilyapti, +{som(waitFee(secW, j.wr))}</span></span><button onClick={() => toggleWait(j)} className="h-12 flex-none rounded-xl bg-white px-4 text-[15px] font-extrabold text-ink">To‘xtatish</button></div>
                    : <button onClick={() => toggleWait(j)} className="flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-line text-[15px] font-extrabold"><Icon name="clock" size={19} className="text-brand-ink" />Kutish, daqiqasi {som(j.wr)}</button>)}
                  {j.state === 'arrived' && <button onClick={() => setSt([j], 'riding')} className="h-14 rounded-xl bg-brand text-lg font-extrabold text-ink">Ketdik</button>}
                  {j.state === 'riding' && (at ? <button onClick={() => finish([j])} className="h-14 rounded-xl bg-brand text-lg font-extrabold text-ink">Manzilga yetib keldim, {som(j.price)}</button>
                    : <ConfirmButton confirmText="Ha, tushdi" onConfirm={() => finish([j])} className={j.meter ? 'h-14 rounded-xl bg-brand text-lg font-extrabold text-ink' : 'h-12 rounded-xl bg-brand-soft text-[15px] font-extrabold text-brand-ink'}>{j.meter ? `Safar tugadi, ${som(j.price)}` : 'Yetib keldim, yo‘lovchi tushdi'}</ConfirmButton>)}
                  {j.state !== 'riding' && <SlideCancel onDone={() => release(j)} note={[cutSum(j) > 0 ? `hisobingizdan ${som(cutSum(j))} yechiladi` : '', fine(j) ? `yulduzingiz ${String(fine(j)).replace('.', ',')} ga kamayadi` : ''].filter(Boolean).join(', ')} />}
                </div>
              );
            })}

            {svc.line && !line && !cfg.lines.length && !chosen && !jobs.length && <p className="rounded-2xl bg-gold-soft p-3.5 text-[15px] font-semibold text-gold-ink">Admin hali yo‘nalish tuzmagan. Tuzgach, shu yerda tanlaysiz.</p>}
            {!line && !off && !!cfg.lines.length && !myLines.length && !chosen && !jobs.length && <p className="rounded-2xl bg-gold-soft p-3.5 text-[15px] font-semibold text-gold-ink">{svc.free ? 'Admin yengil avtolarni yo‘nalishga qo‘shmagan. Sizga butun mashina buyurtmalari keladi.' : 'Yengil avtolar uchun yo‘nalish hali ochilmagan.'}</p>}
            {!line && (!off || !svc.free) && !!myLines.length && !chosen && !jobs.length && (
              <div className="flex flex-col gap-2 rounded-2xl bg-gold-soft p-3.5">
                <span className="text-base font-extrabold text-gold-ink">Qaysi yo‘nalishda yurasiz?</span>
                <span className="text-sm text-gold-ink">{isDamas || !svc.free ? 'Yo‘nalish raqamini tanlasangiz, shu yo‘nalishdagi yo‘lovchilar ko‘rinadi.' : 'Yo‘nalishsiz faqat butun mashinani olganlar keladi. Birga ketadiganlar uchun raqam tanlang.'}</span>
                <button onClick={() => setLineSheet(true)} className="h-12 rounded-xl bg-brand text-[15px] font-extrabold text-ink">Yo‘nalishni tanlash</button>
              </div>
            )}

            {!jobs.length && !chosen && !list.length && (line || off || !online || !svc.line) && (
              <p className="text-[15px] text-ink-2">{!online ? 'Liniya o‘chiq, buyurtma kelmaydi. Tepadagi qizil tugmani o‘ngga suring.' : !pos ? 'Joylashuvingiz aniqlanmoqda…' : line ? `${line.no}-yo‘nalishda ${view === 'toCity' ? 'shaharga' : 'mahallaga'} ketadigan yo‘lovchi hozircha yo‘q. Chaqirsa, ovoz chiqadi.` : 'Buyurtma kutilmoqda.'}</p>
            )}
            {!chosen && !jobs.length && (
              <>
              {wantFirst && <button onClick={() => setPlansOpen(true)} className="flex min-h-14 flex-none items-center gap-3 rounded-2xl py-2 bg-brand-soft px-3 text-left"><span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-brand text-xl font-extrabold text-ink">{wantAt}</span><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{whenText(wantFirst.at, now)} ga {wantAt} yo‘lovchi bor</b><span className="block text-[13px] text-ink-2">{wantN > wantAt ? `Hammasi bo‘lib ${wantN} kishi vaqt belgilagan` : 'Ko‘rish va qabul qilish'}</span></span><Icon name="next" className="flex-none text-ink-3" /></button>}
              {svc.line && (isDamas || home || myPlans.length > 0) && <button onClick={() => setPlansOpen(true)} className="flex min-h-14 flex-none items-center gap-3 rounded-2xl py-2 border-[1.5px] border-line px-3 text-left">
                <span className="min-w-0 flex-1 leading-tight"><span className="block text-[15px] font-bold">{myPlans[0] ? `Reja: ${whenText(myPlans[0].at, now)}` : 'Ketish vaqtini e’lon qilish'}</span><span className="text-[13px] text-ink-2">{myPlans[0] ? `${planSeats(myPlans[0], live.bookings(myPlans[0].id)).taken.length} joy band, ${planSeats(myPlans[0], live.bookings(myPlans[0].id)).free} bo‘sh${myPlans.length > 1 ? `. Yana ${myPlans.length - 1} ta reja` : ''}` : 'Masalan, ertalab 6:00. Yo‘lovchilar joy band qiladi'}</span></span>
                <Icon name="clock" className="flex-none text-brand-ink" />
              </button>}
              </>
            )}
            {svc.free && !isDamas && home && !off && !chosen && !jobs.some((j) => j.lineId) && (
              <button onClick={() => { setOff('manual'); flash('Yo‘nalishdan chiqdingiz. Istalgan tomonga yurishingiz mumkin.'); }} className="h-12 flex-none rounded-2xl border-[1.5px] border-line text-[15px] font-extrabold">Yo‘nalishdan chiqdim</button>
            )}
          </>
        )}
      </div></Sheet>

      <LostAlert me={me.id} />
      {waitOpen && <WaitList far={far} list={list} pos={pos} free={free} busy={status !== 'ulandi'} see={see} rating={(id) => (live.ratingOf(id) ? ` ${stars(live.ratingOf(id))}` : '')} onAccept={accept} onClose={() => setWaitOpen(false)} />}
      {pay && (() => { const naqd = pay.who.filter((w) => !cashed.includes(w.id)), cb = pay.who.filter((w) => cashed.includes(w.id)), sum1 = (l: typeof naqd) => l.reduce((a, w) => a + w.price, 0); return (
        <div className="absolute inset-0 z-[940] flex items-end justify-center bg-black/50 sm:items-center">
          <div role="alertdialog" aria-label="Safar tugadi" className="flex w-full max-w-[460px] flex-col gap-4 rounded-t-[26px] bg-white p-5 text-center sm:rounded-[26px]">
            <span className="text-lg font-extrabold">Manzilga yetib keldingiz</span>
            <div className="rounded-2xl bg-brand-soft py-5 text-brand-ink">{naqd.length > 0 && <><span className="block text-[15px] font-bold">Olasiz</span><b className="block text-[46px] leading-tight">{som(sum1(naqd))}</b><span className="block truncate px-3 text-[15px]">{naqd.map((w) => w.name).join(', ')}, naqd</span></>}{cb.length > 0 && <div className={naqd.length ? 'mt-3 border-t border-line px-3 pt-3' : 'px-3'}><b className="block text-lg">Cashbackdan to‘landi: {som(sum1(cb))}</b><span className="block truncate text-[15px]">{cb.map((w) => w.name).join(', ')}. Pul hisobingizga tushdi</span></div>}</div>
            <div className="flex flex-col items-center"><span className="text-[15px] font-bold">Yo‘lovchini baholang</span><Stars size={38} onPick={(x) => { pay.who.forEach((w) => live.rate(w.pid, w.id, x)); gotCash(); flash(naqd.length ? 'Pul olindi, baho qo‘yildi' : 'Baho qo‘yildi'); }} />{naqd.length > 0 && <span className="text-[13px] text-ink-2">Yulduzni bossangiz, pul olingan hisoblanadi.</span>}</div>
            <button onClick={gotCash} className="h-[58px] rounded-xl2 bg-brand text-lg font-extrabold text-ink">{naqd.length ? 'Pulni oldim' : 'Tayyor'}</button>
          </div>
        </div>
      ); })()}
      {about && <AboutSheet page={about} setPage={setAbout} driver />}
      <GameLayer role="d" trips={log.map((t) => t.ts)} flash={flash} opened={gameOpen} onAir={onAir} free={!online && !jobs.length} onOpen={() => setGameOpen(true)} onClose={() => setGameOpen(false)} onPhone={() => nav('/kirish/driver')} />
      {inviteOpen && <InviteSheet me={me.id} phone={me.phone ?? ''} onClose={() => setInviteOpen(false)} />}
      {cashOpen && !inviteOpen && <CashbackSheet driver me={me.id} onInvite={() => setInviteOpen(true)} onClose={() => setCashOpen(false)} />}
      {wallet && <DriverWallet me={me.id} vehicle={me.vehicle!} comfort={comfort} onClose={() => setWallet(false)} />}
      {chat && jobs.some((j) => j.id === chat) && <Chat orderId={chat} me={me.id} role="driver" title={jobs.find((j) => j.id === chat)!.pname} onClose={() => setChat(null)} />}
      {seatSheet && (
        <Overlay title="Mashinadagi joylar" onClose={() => setSeatSheet(false)} footer={<button onClick={() => setSeatSheet(false)} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink">Tayyor, {freeNow} joy bo‘sh</button>}>
          <p className="mb-3 text-center text-[15px] text-ink-2">Ilovasiz odam o‘tirsa, joyini bosing. Tushsa, yana bosing.</p>
          <SeatLegend mine="Yo‘ldan o‘tirgan" />
          <div className="mt-3"><SeatMap vehicle={me.vehicle!} color={me.color} capacity={capacity} taken={[...new Set([...taken, ...takenNow])].filter((x) => !street.includes(x))} mine={street} onTap={(n) => setStreet((l) => (l.includes(n) ? l.filter((x) => x !== n) : [...l, n].sort((a, b) => a - b)))} /></div>
          {jobs.length > 0 && <div className="mt-3 flex flex-col gap-1 text-[15px]">{jobs.map((j) => <span key={j.id}><b>{j.assign?.seatIds?.join(', ')}-joy</b>: {j.pname}</span>)}</div>}
        </Overlay>
      )}
      {callPeer && <CallSheet peer={callPeer} c={contacts} onClose={() => setCallFor(null)} />}
      <CallScreen c={contacts} />
      {stopsOpen && line && <DriverStops me={me} line={line} pos={pos} onClose={() => setStopsOpen(false)} />}
      {blackOpen && line && <BlackSheet me={{ id: me.id, plate: me.plate ?? '', vehicle: me.vehicle! }} line={line} onDone={(t) => { setBlackOpen(false); flash(t, 5000); }} onClose={() => setBlackOpen(false)} />}
      {plansOpen && share <= 0 && <Overlay title="Rejali reyslar" onClose={() => setPlansOpen(false)}><ShareNote id={me.id} /></Overlay>}
      {plansOpen && share > 0 && <DriverPlans onCall={(p, b) => { setPlansOpen(false); setCallFor(`p${p.id}${b.pid}`); }} me={me} line={line ?? home} dir={dir} busy={jobs.length > 0} onStart={startPlan} onClose={() => setPlansOpen(false)} />}
      {homeAsk && <Overlay title="Uyim qaysi mahallada" onClose={() => setHomeAsk(false)}><MahallaPicker gps={gps.pos} gpsError={gps.error} extra={live.mfyCoords} onPick={(d, m) => { live.setProfile({ ...me, mahalla: m.n, mahallaId: m.id, districtId: d.id }); setHomeAsk(false); flash(`${m.n} saqlandi`); }} /></Overlay>}
      {lineSheet && <LinePicker title="Qaysi yo‘nalishda yurasiz?" lines={myLines} at={mahallaCoord(me.mahallaId, live.mfyCoords) ?? pos} mfy={me.mahallaId} current={line?.id} onPick={(l) => { live.setProfile({ ...me, lineId: l.id }); setOff(''); setLineSheet(false); }} onClose={() => setLineSheet(false)} />}
      {trips && <Trips earn now={now} rows={log.map((t) => ({ id: t.id, ts: t.ts, price: t.price, t: `${t.name}, ${t.seats} kishi${t.rating ? `, ★ ${t.rating}` : ''}`, s: `${t.from} → ${t.to}` }))} onClose={() => setTrips(false)} />}
      {menu && (
        <Overlay title={me.name} onClose={() => setMenu(false)}>
          <div className="flex flex-col gap-2.5">
            <p className="text-[15px] text-ink-2">{isDamas ? (svc.line ? 'Damas, ' : '') : 'Yengil avto, '}{me.plate}{line ? `. ${lineTitle(line)}` : ''}{me.model ? `. ${me.model}${comfort && svc.free ? ', Komfort' : ''}` : ''}{score ? `. ${stars(score)} (${score.n} ta baho)` : ''}</p>
            <button onClick={() => { setMenu(false); setTrips(true); }} className="flex items-center gap-3 rounded-2xl bg-brand-soft px-3.5 py-3 text-left"><span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand text-ink"><Icon name="chart" size={24} /></span><span className="min-w-0 flex-1 leading-tight"><span className="block text-[13px] font-bold text-ink-2">Bugungi tushum, {today.length} ta safar</span><b className="block text-2xl text-brand-ink">{som(sum(today))}</b></span><Icon name="next" size={18} className="flex-none text-ink-3" /></button>
            <MyStars score={score} list={live.starsOf(me.id)} act={live.actOf(me.id)} />
            <button onClick={() => { setMenu(false); setHomeAsk(true); }} className="flex items-center gap-3 rounded-2xl bg-bg px-3.5 py-3 text-left"><span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name="home" size={22} /></span><span className="min-w-0 flex-1 leading-tight"><span className="block text-[13px] font-bold text-ink-2">Uyim qaysi mahallada</span><b className="block truncate text-base">{me.mahalla ?? 'Tanlanmagan'}</b><span className="block text-[13px] text-ink-2">Shu tomonga ketadigan yo‘lovchi birinchi sizga taklif qilinadi</span></span><Icon name="next" size={18} className="flex-none text-ink-3" /></button>
            <Prefs driver />
            {pul.on ? <button onClick={() => { setMenu(false); setWallet(true); }} className="flex items-center justify-between gap-3 rounded-2xl bg-bg px-3.5 py-2.5 text-left"><span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name="wallet" size={24} /></span><span className="min-w-0 flex-1 leading-tight"><span className="block text-sm font-bold text-ink-2">Hisobim</span><b className={`text-2xl ${balance(live.walletOf(me.id)) < 0 ? 'text-red-700' : ''}`}>{som(balance(live.walletOf(me.id))).replace('-', '−')}</b></span><span className="flex items-center gap-1 text-sm font-extrabold text-brand-ink">Batafsil<Icon name="next" size={18} /></span></button>
            : pul.ref > 0 || driverCash(live.walletOf(me.id)) > 0 ? <button onClick={() => { setMenu(false); setCashOpen(true); }} className="flex items-center justify-between gap-3 rounded-2xl bg-bg px-3.5 py-2.5 text-left"><span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name="coins" size={24} /></span><span className="min-w-0 flex-1 leading-tight"><span className="block text-sm font-bold text-ink-2">Cashback</span><b className="text-2xl">{som(driverCash(live.walletOf(me.id)))}</b></span><span className="flex items-center gap-1 text-sm font-extrabold text-brand-ink">Batafsil<Icon name="next" size={18} /></span></button> : null}
            <div className="flex flex-col">
              <MenuRow icon="history" t="Safarlar" s={`Bugun ${today.length} ta. Haftalik, oylik, yillik hisob`} onClick={() => { setMenu(false); setTrips(true); }} />
              {svc.line && <MenuRow icon="calendar" t="Rejali reyslarim" s={myPlans.length ? `${myPlans.length} ta reja` : 'Ketish vaqtini oldindan e’lon qilish'} onClick={() => { setMenu(false); setPlansOpen(true); }} />}
              {svc.line && <MenuRow icon="route" t="Yo‘nalishim" s={line ? lineTitle(line) : 'Tanlanmagan'} off={jobs.length > 0 || !myLines.length} onClick={() => { setMenu(false); setLineSheet(true); }} />}
              {line && <MenuRow icon="stop" t="Yo‘nalish bekatlari" s={`${boardStops(line).length + 1} ta bekat. Yangisini belgilash`} onClick={() => { setMenu(false); setStopsOpen(true); }} />}
              {line && blk.on && <MenuRow icon="ban" t="Chorniy" s="Begona mashinani belgilash yoki chiqarishni so‘rash" onClick={() => { setMenu(false); setBlackOpen(true); }} />}
              {svc.line && <MenuRow icon="swap" t="Tomon o‘zi almashsin" s={autoDir ? 'Yoqilgan: yo‘l oxirida almashadi' : 'O‘chirilgan: o‘zingiz tanlaysiz'} onClick={() => { setAutoDir(!autoDir); kv.set('ug-driver-autodir', autoDir ? '0' : '1'); }} />}
              <MenuRow icon="user" t="Ism, telefon va mashina" s="Ma’lumotlarni o‘zgartirish" off={jobs.length > 0} onClick={() => { goOffline(); nav('/kirish/driver'); }} />
              <MenuRow icon="locate" t="Joyimni qo‘lda ko‘rsatish" s="GPS ishlamasa yoki uydan sinash uchun" onClick={() => { setMenu(false); setPlacing('car'); }} />
              <MenuRow icon="play" t="Sinov harakati" s={sim ? 'Yoqilgan: mashina marshrut bo‘ylab o‘zi yuradi' : 'O‘chirilgan: haqiqiy GPS ishlaydi'} onClick={() => { setSim(!sim); if (sim) setSimPos(null); }} />
            </div>
            {gameOn && <MenuRow icon="gift" t="Yutuqli o‘yin" s={titleOf(cfg.game!)} onClick={() => { setMenu(false); setGameOpen(true); }} />}
            <InviteRow onClick={() => { setMenu(false); setInviteOpen(true); }} />
            <div className="flex flex-col">
              <MenuRow icon="help" t="Yordam markazi" s="Savol yoki muammo bo‘lsa" onClick={() => { setMenu(false); setAbout('help'); }} />
              <MenuRow icon="info" t="Ilova haqida" s="Yangiliklar, qo‘llanma, maxfiylik" onClick={() => { setMenu(false); setAbout('about'); }} />
            </div>
            {jobs.length ? <p className="text-sm text-ink-3">Hisobdan chiqish uchun avval safarlarni tugating.</p>
              : <ConfirmButton confirmText="Ha, chiqaman" onConfirm={() => { goOffline(); live.setProfile(null); nav('/', { replace: true }); }} className="h-12 w-full rounded-xl border-[1.5px] border-line text-sm font-extrabold">Hisobdan chiqish</ConfirmButton>}
            <p className="text-center text-[13px] text-ink-3">Versiya {VERSION}</p>
          </div>
        </Overlay>
      )}
    </div>
  );
}

/** Marshrutning qolgan qismi (metr). */
function remaining(r: RouteResult, p: LatLng): number {
  let b = 0, bd = Infinity;
  r.points.forEach((q, i) => { const d = meters(p, q); if (d < bd) { bd = d; b = i; } });
  let m = bd;
  for (let i = b + 1; i < r.points.length; i++) m += meters(r.points[i - 1], r.points[i]);
  return m;
}

const ARROWS: Record<Turn['kind'], string> = {
  left: 'M17 20v-7a3 3 0 0 0-3-3H5M9.5 5.500 5 10l4.500 4.500', right: 'M7 20v-7a3 3 0 0 1 3-3h9M14.500 5.500 19 10l-4.500 4.500',
  back: 'M17 20V9a5 5 0 0 0-10 0v8M3 13l4 4 4-4', ring: 'M12 21v-5M12 16a4.500 4.500 0 1 1 4.500-4.500M16.500 11.500V4M13.500 7l3-3 3 3',
};
function TurnArrow({ kind }: { kind: Turn['kind'] }) {
  return <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#12CDBB" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none"><path d={ARROWS[kind]} /></svg>;
}

const ON_KEY = 'ug-liniya';
function MenuRow({ icon, t, s, onClick, off }: { icon: string; t: string; s: string; onClick: () => void; off?: boolean }) {
  return (
    <button disabled={off} onClick={onClick} className="flex items-center gap-3 border-b border-hair py-3 text-left disabled:opacity-40">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name={icon} size={20} /></span>
      <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold">{t}</span><span className="block text-[13px] text-ink-2">{s}</span></span>
      <Icon name="next" className="flex-none text-ink-3" />
    </button>
  );
}
