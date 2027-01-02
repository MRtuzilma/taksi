// YO'LOVCHI: qayerdan → qayerga, o'rin tanlash, chaqirish, haydovchini kuzatish, yozishma, "Ketdik", baholash.
// Damas va yengil avto («Birga») admin belgilagan raqamli yo'nalishda yuradi. Yengil avtoning hamma joyi olinsa,
// yo'lovchi xohlagan manziliga ketadi. Sig'adigan mashina bo'lmasa, guruhni ikki mashinaga bo'lish taklif qilinadi.
import { flushSync } from 'react-dom';
import { noBreak } from '../live/address';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CallButton, CallScreen, CallSheet, useContacts, type Peer } from '../components/Call';
import { RainAsk } from '../components/RainAsk';
import { Chat, ChatButton, MsgPop, WaitAsk, useUnread } from '../components/Chat';
import { LiveMap, type Mark, type NetLine } from '../components/LiveMap';
import { MahallaPicker } from '../components/MahallaPicker';
import { colorName, sideView } from '../components/cars';
import { LineNo, LinePicker } from '../components/LinePicker';
import { SeatLegend, SeatMap } from '../components/SeatMap';
import { PlaceSearch } from '../components/PlaceSearch';
import { ConfirmButton, Icon, NightButton, Overlay, Prefs, Sheet, Stars, Stepper, stars, useBack, Row, SectionLabel } from '../components/ui';
import { CAPACITY, OFFER_SECONDS } from '../live/config';
import { SpotBadge } from '../components/spots';
import { ADV0, carsFor, carsOn, comeFee, damasPrice, doorFee, tierCfg, wholePrice, etaSeconds, giveSeats, isLive, nextOfferTarget, seatPrice, splitPlan } from '../live/dispatch';
import { advanceAlong, drive, fmtKm, fmtMin, meters, som, type RouteResult } from '../live/geo';
import { endOf, round, slotOf } from '../live/forecast';
import { LINES_MAX, REACH, boardStops, dirFor, passedBy, lineColor, lineDistance, lineNet, linePath, lineWay, lineTitle, linesHere, linesNear, routeAlong, wayOf } from '../live/lines';
import { qOrder, queueOf } from '../live/queue';
import { planSeats, usual, whenText } from '../live/plans';
import { CITY_NEAR, ROAD, alightStop, boardOptions, habitKey, learn, rideEnds, stepOf, stopKey, turnTo, type Ends, type Habits, type Option, type Step } from '../live/ride';
import { StopSheet } from '../components/Stops';
import { sayGo, PHRASES, nearStage, say, warmVoice, type Phrase } from '../live/voice';
import { svcOf } from '../live/svc';
import { goesTo, whereText } from '../live/where';
import { surNow, surText, withSur } from '../live/market';
import { shortModel } from '../live/models';
import { AT_ROAD, carStop, footLeg, ON_FOOT, onPath, pathLength, walkToPath, walkToStops, type WalkResult } from '../live/walk';
import { AboutSheet, aboutBack, type AboutPage } from '../components/About';
import { GameLayer, giftOf, useOnAir } from '../components/Game';
import { gameFor, titleOf } from '../live/game';
import { DropAsk } from '../components/DropAsk';
import { RateSheet, average, partsOf } from '../components/Rate';
import { RideDetail, type Past } from '../components/Lost';
import { PassengerPlans } from '../components/Plans';
import { CashAsk, CashbackSheet, InviteRow, InviteSheet, useCashNews } from '../components/Wallet';
import { bonusRow, canPay, cashSeen, cashback, fineRow, pulOf } from '../live/pul';
import { Trips } from '../components/Trips';
import { VERSION } from '../live/version';
import { alertBeep, useAwake, useGps } from '../live/location';
import { cleanPhone, showPhone, seal } from '../live/contact';
import { newId, readJson, useLive } from '../live/LiveStore';
import { DISTRICTS, describe, districtName, mahallaCoord } from '../live/mahallas';
import { inUrganch } from '../live/places';
import { billed, outMeters } from '../live/bill';
import type { Direction, DriverPresence, LatLng, Line, OrderView, Place, Star, Tier, VehicleType } from '../live/types';

const MY_ORDER = 'ug-my-order';
const HOME = 'ug-home';
const RECENT = 'ug-recent';
const HISTORY = 'ug-history';
const DROPS = 'ug-drops';
type Side = 'pickup' | 'drop';

export default function Yolovchi() {
  const nav = useNavigate();
  const live = useLive();
  const { profile, orders, cfg, now, status, kv } = live;
  const realGps = useGps(true, live.fixedGps);
  const [demoAt, setDemoAt] = useState<LatLng | null>(null); // sinov sahifasida yo'lovchi bekatga o'zi yuradi
  const gps = demoAt ? { ...realGps, pos: demoAt } : realGps;

  const [vehicle, setVehicle] = useState<VehicleType>(() => (kv.get('ug-vehicle') as VehicleType) || 'damas');
  const [seats, setSeatsN] = useState(1);
  const [comfort, setComfort] = useState(false); // butun mashina: faqat komfort model
  const [picked, setPicked] = useState<number[]>([]); // yo'lovchi o'zi bosgan o'rindiqlar
  const [seatSheet, setSeatSheet] = useState(false);
  const [lineSheet, setLineSheet] = useState(false);
  const [lineSel, setLineSel] = useState<string | null>(null);
  const [path, setPath] = useState<{ id: string; pts: LatLng[] } | null>(null); // yo'nalishning to'liq chizig'i
  const [endsRaw, setEnds] = useState<(Ends & { of: { at: LatLng; line: string; dir: Direction } }) | null>(null);
  const [hereLabel, setHereLabel] = useState<string | null>(null);
  const [jump, setJump] = useState(0);
  const jump0 = useRef(0); // buyurtmadan keyin «mening joyim» bosildimi
  const [who, setWho] = useState(''); // boshqa odam uchun: uning ismi
  const [whoPhone, setWhoPhone] = useState('');
  const [whoSheet, setWhoSheet] = useState(false);
  const [whoTry, setWhoTry] = useState({ n: '', p: '', bad: '' }); // oynada yozilayotgani, tasdiqlanguncha buyurtmaga o'tmaydi
  const openWho = () => { setWhoTry({ n: who, p: whoPhone, bad: '' }); setWhoSheet(true); };
  const takeWho = () => {
    const n = whoTry.n.trim(), p = cleanPhone(whoTry.p);
    if (n.length < 2) return setWhoTry({ ...whoTry, bad: 'Ismini yozing.' });
    if (!p) return setWhoTry({ ...whoTry, bad: 'Telefon raqamini to‘liq yozing. Namuna: 90 123 45 67' });
    if (locked) dropOff(); // boshqa odamning minish joyi qaytadan belgilanadi
    setWho(n); setWhoPhone(whoTry.p); setWhoSheet(false); flash(`Endi xaritani suring: belgi ${n} turgan joyda bo‘lsin.`);
  };
  const [warn, setWarn] = useState(false);
  const [door, setDoor] = useState(false); // «Birga»: uydan olib ketsin
  const [comeAt, setComeAt] = useState<{ at: string; m: number } | null>(null); // butun mashina: eng yaqin mashina yo'l bo'ylab necha metr narida
  const [drops, setDrops] = useState<Record<string, Place>>(() => readJson(kv, DROPS, {})); // yo'nalish va tomon bo'yicha odatda tushadigan joyi
  const [plansOpen, setPlansOpen] = useState(false);
  // Chiqadigan bekat: hand — yo'lovchi o'zi tanlagan (dastur uni almashtirmaydi)
  const [stopSel, setStopSel] = useState<{ key: string; hand: boolean } | null>(null);
  const [stopSheet, setStopSheet] = useState(false);
  const [habits, setHabits] = useState<Habits>(() => readJson<Habits>(kv, 'ug-stops', {}));
  const [walkNow, setWalkNow] = useState<{ id: string; w: WalkResult } | null>(null); // yo'lda: bekatgacha qolgani
  const [swap, setSwap] = useState<{ to: string; undo: () => void } | null>(null);
  const [expired, setExpired] = useState(false);
  const setSeats = (n: number) => { setSeatsN(n); setPicked((p) => p.slice(0, n)); };
  const [pickup, setPickup] = useState<Place | null>(null);
  const [drop, setDrop] = useState<Place | null>(null);
  const [guideOn, setGuideOn] = useState(false); // «O'zim ko'rsatib boraman»
  const held = useRef(false); // minish joyi «Qayerga borasiz?» bosilganda turgan joyida qotirilgan
  const [search, setSearch] = useState<Side | null>(null);
  const [mapPick, setMapPick] = useState<{ side: Side; near: LatLng | null; name?: string; add?: boolean } | null>(null);
  const [center, setCenter] = useState<Place | null>(null);
  const [menu, setMenu] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [about, setAbout] = useState<AboutPage | null>(null);
  const [gameOpen, setGameOpen] = useState(false), onAir = useOnAir(cfg.game);
  const [homeEdit, setHomeEdit] = useState(false);
  const gameOn = gameFor(cfg.game, 'p');
  // Chorniysi ko'pligidan foizi 0 bo'lgan mashina yo'lovchiga ko'rinmaydi (o'zini olib ketayotgani bundan mustasno)
  const drivers = useMemo(() => live.drivers.filter((d) => live.shareOf(d.id) > 0 || orders.some((o) => o.pid === profile?.id && o.assign?.driverId === d.id)), [live.drivers, live.blacks, live.passes, cfg.lpw, cfg.blk, orders, profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const pul = pulOf(cfg.pul), wallet = live.walletOf(profile?.id);
  const [trips, setTrips] = useState(false);
  const [ride, setRide] = useState<string | null>(null); // tarixdan ochilgan safar
  const [carSel, setCarSel] = useState<string | null>(null); // bekatda turgan, bosilgan mashina
  const [news, setNews] = useState<{ t: string; s: string; k?: string; plan?: string } | null>(null); // o'qilguncha turadigan xabar
  const [rateOpen, setRateOpen] = useState(false);
  const [startPlan, setStartPlan] = useState<string | null>(null); // eslatmadan ochilgan reys
  const [askDrop, setAskDropS] = useState<string | null>(() => kv.get('ug-ask-drop')); // bekati noma'lum safar: o'tirgach so'raladi
  const setAskDrop = (v: string | null) => { setAskDropS(v); kv.set('ug-ask-drop', v); };
  const [chat, setChat] = useState(false);
  const [editMfy, setEditMfy] = useState(false);
  const [preview, setPreview] = useState<RouteResult | null>(null);
  const [driverRoute, setDriverRoute] = useState<RouteResult | null>(null);
  const [myIds, setMyIdsState] = useState<string[]>(() => { const v = kv.get(MY_ORDER); return !v ? [] : v[0] === '[' ? readJson<string[]>(kv, MY_ORDER, []) : [v]; });
  const [focus, setFocus] = useState<string | null>(null);
  const [home, setHome] = useState<Place | null>(() => readJson<Place | null>(kv, HOME, null));
  const [recent, setRecent] = useState<Place[]>(() => readJson<Place[]>(kv, RECENT, []));
  const [history, setHistory] = useState<Past[]>(() => readJson<Past[]>(kv, HISTORY, []));
  const [toast, setToast] = useState<string | null>(null);
  const [sheetH, setSheetH] = useState(260);
  useEffect(warmVoice, []);
  const setMyIds = (f: (l: string[]) => string[]) => setMyIdsState((l) => { const n = f(l); kv.set(MY_ORDER, n.length ? JSON.stringify(n) : null); return n; });
  const forget = (id: string) => { setMyIds((l) => l.filter((x) => x !== id)); setFocus(null); };
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast((x) => (x === t ? null : x)), 4500); };

  useCashNews(profile?.id, false, flash);
  useEffect(() => { if (!profile || profile.role !== 'passenger') nav('/', { replace: true }); }, [profile, nav]);
  // Guruh ikki mashinaga bo'linsa, buyurtma ham ikkita bo'ladi
  const mine = myIds.map((id) => orders.find((o) => o.id === id)).filter((o): o is OrderView => !!o);
  const actives = mine.filter((o) => o.state !== 'cancelled');
  const active = actives.find((o) => o.id === focus) ?? actives.find((o) => o.state !== 'done') ?? actives[0] ?? null;
  const unread = useUnread(actives.map((o) => o.id), profile?.id ?? '', chat && active ? active.id : null);

  const booked = live.plans.filter((p) => live.bookings(p.id).some((b) => b.pid === profile?.id));
  // Bekatda turgan mashinaga buyurtma: haydovchi raqamimni taklif bilan birga ko'radi
  const wantCar = active?.state === 'waiting' && active.want && active.offer?.to === active.want ? drivers.find((d) => d.id === active.want) : undefined;
  useAwake(!!active && active.state !== 'done'); // ekran o'chsa, ogohlantirish eshitilmaydi
  const peers: Peer[] = [...(wantCar?.pk ? [{ orderId: active!.id, id: wantCar.id, name: wantCar.name, pk: wantCar.pk }] : []), ...actives.filter((o) => o.assign && o.state !== 'done').map((o) => ({ orderId: o.id, id: o.assign!.driverId, name: o.assign!.driverName, pk: o.assign!.pk })),
    ...booked.filter((p) => p.pk).map((p) => ({ orderId: `p${p.id}${profile!.id}`, id: p.driverId, name: p.driverName, pk: p.pk }))]; // yozilgan reysim haydovchisi
  // Boshqa odam uchun chaqirilgan bo'lsa, haydovchi o'sha odamning raqamini ko'radi
  const contacts = useContacts(peers, (id) => readJson<Record<string, string>>(kv, 'ug-for-phone', {})[id] ?? profile?.phone);
  const [callFor, setCallFor] = useState<string | null>(null);
  const callPeer = peers.find((p) => p.orderId === callFor);
  const anyOverlay = !!(cashOpen || inviteOpen || about || gameOpen || search || mapPick || menu || trips || carSel || rateOpen || (chat && active) || editMfy || seatSheet || lineSheet || whoSheet || warn || plansOpen || stopSheet || callPeer);
  useBack(anyOverlay, () => { if (about) { setAbout(aboutBack(about)); return; } setGameOpen(false); if (inviteOpen) { setInviteOpen(false); return; } setCashOpen(false); setSearch(null); setMapPick(null); setMenu(false); if (ride) { setRide(null); return; } setTrips(false); setCarSel(null); setRateOpen(false); setChat(false); setEditMfy(false); setSeatSheet(false); setLineSheet(false); setWhoSheet(false); setWarn(false); setPlansOpen(false); setStopSheet(false); setCallFor(null); }, live.demo);

  // Mahallaning o'zi: qaytishda tushish joyi, GPS bo'lmasa minish joyi sifatida o'zi qo'yiladi
  const village: Place | null = useMemo(() => {
    if (home) return home;
    const c = live.mains[profile?.mahallaId ?? 0] ?? mahallaCoord(profile?.mahallaId, live.mfyCoords);
    return c && profile?.mahalla ? { ...c, label: `${profile.mahalla}, ${districtName(profile.districtId)}` } : null;
  }, [home, profile, live.mfyCoords, live.mains]);
  const here: Place | null = gps.pos ? { ...gps.pos, label: hereLabel ?? describe(gps.pos) } : null;

  const damas = vehicle === 'damas', svc = svcOf(cfg);
  /** Yengil avtoning hamma joyi olindi: yo'nalishsiz, istalgan manzilga */
  const whole = svc.free && !damas && seats >= CAPACITY.yengil;
  const lux = whole && comfort;
  // MAHALLA faqat yo'nalishli mashina uchun kerak. Shaharda birinchi marta kirgan odam butun mashinadan boshlaydi va undan so'ralmaydi
  const [gpsLate, setGpsLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGpsLate(true), 6000); return () => clearTimeout(t); }, []);
  const newInCity = !!profile && !profile.mahalla && svc.free && !!gps.pos && inUrganch(gps.pos), started = useRef(false);
  const goWhole = () => { setVehicle('yengil'); setComfort(false); setPicked([]); setSeatsN(CAPACITY.yengil); };
  useEffect(() => { if (newInCity && !started.current) { started.current = true; goWhole(); } }, [newInCity]); // eslint-disable-line react-hooks/exhaustive-deps
  const needMahalla = !!profile && !profile.mahalla && svc.line && !whole && (!!gps.pos || !!gps.error || gpsLate) && !(newInCity && !started.current);
  const tier: Tier = damas ? 'damas' : !whole ? 'birga' : lux ? 'komfort' : 'butun';
  /** Minish joyi: xaritadagi belgi turgan joy (belgilanmagan bo'lsa — GPS) */
  const point: Place | null = pickup ?? here ?? village;
  const inCity = !!point && inUrganch(point);
  // Yo'nalish: avval o'z mahallasiga biriktirilgani, keyin yaqini. Shaharda turgan bo'lsa, boradigan mahallasi bo'yicha.
  const ds = DISTRICTS.find((x) => x.id === profile?.districtId);
  const lineAt = inCity ? drop ?? village ?? (ds?.lat != null ? { lat: ds.lat, lng: ds.lng! } : point) : point;
  const [ready, setReady] = useState(0); // hamma yo'nalish yo'li hisoblangach, masofalar aniqlashadi
  useEffect(() => { let off = false; (async () => { for (const l of cfg.lines) { await linePath(l); if (off) return; } setReady((n) => n + 1); })(); return () => { off = true; }; }, [cfg.lines]);
  const inMfy = (whole ? undefined : drop?.mfy) ?? (inCity ? undefined : pickup?.mfy) ?? (drop && inCity ? undefined : !pickup || inCity || (village && meters(village, pickup) < 1500) ? profile?.mahallaId : undefined);
  // Safar paytida hisoblanmaydi, har soniyada emas: telefon qotmasligi uchun
  const lines = useMemo(() => (active ? [] : linesNear(cfg.lines, lineAt, inMfy)), [!!active, cfg.lines, lineAt?.lat.toFixed(4), lineAt?.lng.toFixed(4), inMfy, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Shu mahalladan o'tadigan hamma yo'nalishlar (admin belgilagan chegarada): variant qilib ko'rsatiladi */
  const goes = (l: Line) => (drop && !inCity ? Number(lineDistance(l, drop) < (l.reach ?? REACH)) : 0); // boradigan joyidan ham o'tadigani oldinda
  // Qaysi yo'nalishga chiqish yaqin: to'g'ri chiziqda emas, ko'cha bo'ylab piyoda masofa bo'yicha
  const [feet, setFeet] = useState<Record<string, number>>({});
  const cand = active ? [] : linesHere(lines).slice(0, 6).map((x) => x.line);
  useEffect(() => {
    let off = false;
    if (!lineAt) return;
    Promise.all(cand.map(async (l) => { const p = await lineWay(l, undefined, lineAt, Infinity), w = await walkToPath(lineAt, p); return [l.id, w?.m ?? onPath(p, lineAt).m * 1.6] as const; })).then((x) => !off && setFeet(Object.fromEntries(x)));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cand.map((l) => l.id).join(), lineAt?.lat.toFixed(4), lineAt?.lng.toFixed(4), cfg.lines, cfg.foot]);
  // Mashinasi yo'q yo'nalish 400 m uzoqroq deb hisoblanadi: yonidagi mashinasi bori ma'qul
  const hasCar = (l: Line) => carsFor({ vehicle, lineId: l.id, pickup: point ?? undefined }, drivers, now, 1).length > 0;
  const far = (l: Line) => (feet[l.id] ?? 1e6) + (hasCar(l) ? 0 : 400);
  const here2 = [...cand].sort((a, b) => goes(b) - goes(a) || far(a) - far(b)).slice(0, LINES_MAX);
  const line: Line | null = cfg.lines.find((l) => l.id === lineSel && l.stops.length) ?? here2[0] ?? null;
  const variants = line && !here2.includes(line) ? [line, ...here2].slice(0, LINES_MAX) : here2;
  const birga = svc.line && (!line || carsOn(line)); // admin shu yo'nalishga yengil avtolarni qo'shganmi
  useEffect(() => {
    if (active) return;
    if (!svc.line) { if (!whole) { setVehicle('yengil'); setPicked([]); setSeatsN(CAPACITY.yengil); } } else if (!birga && !damas && !whole) { setVehicle('damas'); setPicked([]); }
  }, [birga, damas, whole, svc.line, !!active]); // eslint-disable-line react-hooks/exhaustive-deps
  const city: Place = line?.city ?? cfg.lines[0]?.city ?? { lat: 41.5506, lng: 60.6317, label: svc.line ? 'Urganch markaziy bekati' : 'Urganch markazi' };
  useEffect(() => {
    let off = false;
    if (line) linePath(line).then((r) => !off && setPath({ id: line.id, pts: r.points }));
    return () => { off = true; };
  }, [line]);
  const pts = line && path?.id === line.id ? path.pts : null;

  // Yaqindagi (ko'pi bilan uchta) yo'nalishlar xaritada o'z rangida ko'rinadi
  const [shapes, setShapes] = useState<Record<string, LatLng[]>>({});
  const varIds = variants.map((l) => l.id).join();
  useEffect(() => {
    let off = false;
    Promise.all(variants.map(async (l) => [l.id, (await linePath(l)).points] as const)).then((x) => !off && setShapes(Object.fromEntries(x)));
    return () => { off = true; };
  }, [varIds, cfg.lines]); // eslint-disable-line react-hooks/exhaustive-deps

  // TOMON: yo'lovchining o'zi tanlaydi. Tanlamagan bo'lsa — boradigan joyiga qarab, u ham bo'lmasa: shahar bekati yonida
  // turgan mahallaga, qolgan hamma shaharga. Yo'lning o'rtasiga qarab taxmin qilinmaydi.
  const [dirSel, setDirSel] = useState<Direction | null>(null);
  const from1 = pts && point ? onPath(pts, point).done : null, to1 = pts && drop ? onPath(pts, drop).done : null;
  const byDrop: Direction | null = from1 != null && to1 != null && Math.abs(to1 - from1) > 300 ? (to1 > from1 ? 'toCity' : 'toMahalla') : null;
  const guessWas = useRef<{ l: string; d: Direction } | null>(null);
  const guess = dirFor(line, point, line && guessWas.current?.l === line.id ? guessWas.current.d : undefined, cfg.zones);
  guessWas.current = line && point ? { l: line.id, d: guess } : null;
  useEffect(() => { if (drop) setDirSel(null); }, [drop]);
  useEffect(() => { setDirSel(null); }, [guess]); // shaharga kirdi yoki chiqdi
  const dir: Direction = whole ? 'toCity' : dirSel ?? byDrop ?? guess;
  const chooseDir = (d: Direction) => { if (byDrop && byDrop !== d) setDrop(null); setDirSel(d); };

  /** Boradigan joy: o'zi tanlagani; tanlamagan bo'lsa — shahar bekati yoki o'z mahallasi */
  const wont: Place | null = line ? drops[`${line.id}|${dir}`] ?? null : null; // oldingi safarlarda tushgan joyi
  const wontOk = !!wont && !!pts && from1 != null && onPath(pts, wont).m < 1500 && (onPath(pts, wont).done - from1) * (dir === 'toCity' ? 1 : -1) > 300;
  // Mahallaga: o'z mahallasi yo'lning davomida bo'lsa — o'sha, bo'lmasa — yo'nalishning oxirgi bekati
  const back1 = (p?: LatLng | null) => !!p && !!pts && from1 != null && onPath(pts, p).m < 4000 && from1 - onPath(pts, p).done > 300;
  const dest: Place | null = drop ?? (wontOk ? wont : dir === 'toCity' ? line?.city : !pts || back1(village) || inCity ? village ?? line?.stops[0] : line?.stops[0]) ?? null;
  // Boshqa joy tanlangan bo'lsa, eski joyning bekati bir lahza ham ko'rsatilmaydi va u bilan chaqirib bo'lmaydi
  const ends: Ends | null = endsRaw && point && endsRaw.of.line === line?.id && endsRaw.of.dir === dir && meters(endsRaw.of.at, point) < 60 ? endsRaw : null;
  const [endsFor, setEndsFor] = useState<Direction | null>(null);
  const near4 = (p: LatLng | null) => (p ? `${p.lat.toFixed(4)},${p.lng.toFixed(4)}` : '');
  useEffect(() => {
    let off = false;
    if (whole || !line || !point || !dest) { setEnds(null); return; }
    rideEnds(line, dir, vehicle, point, dest, habits, stopSel?.key, door).then((e) => { if (!off) { setEnds({ ...e, of: { at: point, line: line.id, dir } }); setEndsFor(dir); } });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line, dir, vehicle, whole, near4(point), near4(dest), point?.label, stopSel?.key, habits, door, cfg.foot]);
  useEffect(() => { setStopSel(null); }, [line?.id, dir, pickup]);
  const guide = whole && guideOn && !drop;
  const effPickup: Place | null = whole ? point : ends?.pickup ?? null;
  const mySpots = useMemo(() => live.spots.filter((x) => x.ok || x.by === profile?.id), [live.spots, profile?.id]);
  const toPick = whole && mapPick?.side === 'drop'; // butun mashina: belgi endi boradigan joyni ko'rsatyapti
  const effDrop: Place | null = whole ? (toPick ? center : drop) : ends?.drop ?? null;
  const walk = ends?.walk;

  // MASHINA KIRA OLMAYDIGAN JOY (butun mashina): mashina eng yaqin ko'chada to'xtaydi, qolgani piyoda, uzuk chiziqda ko'rinadi
  const [near0, setNear0] = useState<{ k: string; at: LatLng } | null>(null);
  useEffect(() => {
    if (!whole || active || !point) return;
    let off = false;
    carStop(point).then((at) => !off && at && setNear0({ k: near4(point), at }));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [whole, !!active, near4(point), cfg.roads]);

  // Narx va xaritadagi chiziq uchun yo'l bo'yicha marshrut
  useEffect(() => {
    let off = false;
    setPreview(null);
    if (!effPickup || !effDrop || active) return;
    (line && !whole ? routeAlong(line, dir, effPickup, effDrop, ends?.sd) : Promise.all([carStop(effPickup), carStop(effDrop)]).then(([a, b]) => drive(a ?? effPickup, b ?? effDrop))).then((r) => !off && setPreview(r));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near4(effPickup), near4(effDrop), !!active, line, whole, dir]);
  const byCar = whole && !active && preview?.road?.length ? preview.points : null;
  const stopA: LatLng | null = byCar ? byCar[0] : whole && !active && near0 && near0.k === near4(point) ? near0.at : null, stopB: LatLng | null = byCar ? byCar[byCar.length - 1] : null;
  const riding = active?.state === 'riding' || active?.state === 'done';
  const legA = useLeg(active ? (riding ? null : active.onFoot?.from ?? null) : whole ? point : null, active ? active.pickup : stopA);
  const legB = useLeg(active ? active.onFoot?.to ?? null : whole ? effDrop : null, active ? active.drop : stopB);
  const feetPts = useMemo(() => [legA?.points, legB && [...legB.points].reverse()].filter((x): x is LatLng[] => !!x), [legA, legB]);
  const feetSay = [legA && `mashinagacha ${fmtKm(legA.m)}`, legB && `tushgach ${fmtKm(legB.m)}`].filter(Boolean).join(', ');

  const showLine = active ? cfg.lines.find((l) => l.id === active.lineId) ?? null : whole ? null : line;
  const one = seatPrice(cfg, vehicle, line);
  const byDoor = !whole && !damas && door && ends?.doorM != null ? { m: Math.round(ends.doorM), fee: doorFee(ends.doorM, cfg) } : null;
  const tooClose = !!effPickup && !!effDrop && meters(effPickup, effDrop) < 150;

  const startOf = (l: Line | null, d?: Direction) => (l ? (d === 'toMahalla' ? l.city : wayOf(l)[0] as Place) : undefined);
  // O'tib ketgan mashinaga taklif bormaydi va yaqin mashina deb ko'rsatilmaydi
  const shape = (id?: string) => (id && path?.id === id ? path.pts : id ? shapes[id] : undefined);
  const gone = (d: DriverPresence, id: string | undefined, at: LatLng | null) => { const s = shape(id); return !!s && !!id && !!at && passedBy(s, d, id, at); };
  /** Boshqa tomonga ketayotgan bo'sh mashinalar: «nega yo'q» degan savolga javob */
  const other: Direction = dir === 'toCity' ? 'toMahalla' : 'toCity';
  const opposite = line && !whole ? carsFor({ vehicle, lineId: line.id, dir: other }, drivers, now, 1).filter((d) => d.dir === other).length : 0;
  const eta = (d: DriverPresence) => (point ? etaSeconds(d, effPickup ?? point, startOf(line, dir)) : 0);
  /** Yaqindan uzoqqa. Damas bo'lmasa, uning o'rniga shu yo'nalishdagi yengil avtolar. */
  const fits = (v: VehicleType, n: number, fine = lux) => carsFor({ vehicle: v, comfort: fine && v === 'yengil' && n >= CAPACITY.yengil, lineId: svc.free && v === 'yengil' && n >= CAPACITY.yengil ? undefined : line?.id ?? '-', dir, sd: ends?.sd, pickup: point ?? undefined }, drivers, now, n).filter((d) => whole || !gone(d, line?.id, effPickup ?? point)).sort((a, b) => eta(a) - eta(b));
  const nearest = (v: VehicleType, n = 1, fine = lux) => { const d = fits(v, n, fine)[0]; return d && point ? eta(d) : null; };
  // Eng yaqin bo'sh mashina yo'lovchi oldiga necha km yurib keladi: narxga qo'shiladi
  const comer = whole ? fits('yengil', CAPACITY.yengil)[0] : undefined;
  useEffect(() => {
    let off = false;
    if (!comer || !point) { setComeAt(null); return; }
    drive(comer.end ?? comer, point, undefined, true).then((r) => !off && setComeAt({ at: near4(point), m: r.meters }));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comer?.id, comer?.lat.toFixed(3), comer?.lng.toFixed(3), near4(point)]);
  // Kelish masofasi hisoblanmaguncha narx chiqmaydi: aks holda kelishi qo'shilmagan arzon narx ketib qolardi
  const comeM = comeAt && comeAt.at === near4(point) ? comeAt.m : null;
  const come = comeFee(comeM ?? 0, cfg);
  const rate = tierCfg(cfg, lux);
  // Shahardan chiqqach 1 km narxi admin belgilagan baravar: haydovchi ko'pincha bo'sh qaytadi
  const mul = whole && effPickup && inUrganch(effPickup) ? Math.max(1, cfg.outMul ?? 1) : 1;
  const outM = useMemo(() => (mul > 1 && preview ? outMeters(preview.road ?? preview.points) : 0), [preview, mul]);
  const price = guide ? (comeM != null || !comer ? wholePrice(0, comeM ?? 0, rate) : null) : whole ? (preview && (comeM != null || !comer) ? wholePrice(billed(preview.meters, outM, mul), comeM ?? 0, tierCfg(cfg, lux)) : null) : line ? damasPrice(seats, one) + (byDoor?.fee ?? 0) : null;
  const least = whole && !guide && price === withSur(tierCfg(cfg, lux).yengilMin, cfg) && price > 0; // eng kam narx ishladi
  // O'rin tanlash oynasida shu guruh sig'adigan eng yaqin mashina ko'rsatiladi
  const car = fits(vehicle, seats)[0] ?? null;
  const carCap = car?.capacity ?? CAPACITY[vehicle];
  const mySeats = giveSeats(picked, seats, car?.taken ?? [], carCap);
  function tapSeat(n: number) {
    if (!damas && !birga) return; // faqat butun mashina
    const has = mySeats.includes(n);
    if (has && mySeats.length === 1) return;
    const next = has ? mySeats.filter((x) => x !== n) : [...mySeats, n];
    setPicked(next); setSeatsN(next.length);
  }

  /** O'zi boshqa joyda turib (masalan, mahallada) uzoqdan (shahardan) mashina chaqiryapti: haydovchi borganda uni topa olmaydi */
  const away = !!gps.pos && !!pickup && !who.trim() && meters(pickup, gps.pos) > 3000;
  function callCar() {
    if (away) { setWarn(true); return; }
    // Manzilsiz safar: tushadigan joy o'rnida minish joyi turadi, haydovchiga ko'rsatilmaydi
    const goal: Place | null = guide && effPickup ? { ...effPickup, label: 'Yo‘lni yo‘lovchi ko‘rsatadi' } : effDrop;
    if (!profile || !effPickup || !goal || price == null) return;
    const id = newId('o');
    live.publishOrder({
      id, ref: live.refTag, pid: profile.id, pname: profile.name, prate: live.ratingOf(profile.id)?.weight, comfort: lux || undefined, vehicle, seats, seatIds: mySeats,
      dir: whole ? undefined : dir, lineId: whole ? undefined : line?.id, sd: !whole && ends?.sd && Object.keys(ends.sd).length ? ends.sd : undefined,
      pickup: clean(stopA && meters(stopA, effPickup) > ON_FOOT ? { ...effPickup, ...stopA } : effPickup), drop: clean(!guide && stopB && meters(stopB, goal) > ON_FOOT ? { ...goal, ...stopB } : goal),
      meter: guide ? { km: rate.yengilPerKm, min: rate.yengilMin, come, ...(mul > 1 ? { mul } : {}), ...(cfg.sur?.length ? { sur: cfg.sur } : {}) } : undefined, wr: (whole ? cfg.waitFree : cfg.waitLine) || undefined,
      onFoot: footOf(effPickup, stopA, guide ? effPickup : goal, guide ? null : stopB),
      walk: !whole && walk ? { m: walk.m, sec: walk.sec } : undefined, door: byDoor && byDoor.fee ? byDoor : undefined, come: whole && !guide && come && !least ? come : undefined, forName: who.trim() || undefined, pk: live.pub,
      km: guide ? 0 : Math.round((preview?.meters ?? meters(effPickup, goal) * 1.3) / 100) / 10,
      price, status: 'open', ts: Date.now(),
    });
    live.noteDemand([slotOf(Date.now()), whole ? '' : line?.id ?? '', whole ? '' : endOf(dir), seats, 0, ...round(effPickup)]);
    if (!whole && line && dir === 'toMahalla' && !drop && !wontOk && !home && !byDoor) setAskDrop(id);
    if (toPick && mapPick?.add && mapPick.name && center) live.saveSpot({ id: newId('j'), n: mapPick.name, lat: center.lat, lng: center.lng, by: profile.id, byName: profile.name, ts: Date.now() });
    if (guide) setGuideOn(false); else if (whole ? effDrop : drop) saveRecent((whole ? effDrop : drop)!);
    if (!whole) sayGo(dir === 'toCity', goesTo(line, dir, goal));
    if (held.current) { held.current = false; setPickup(null); }
    setMapPick(null);
    live.countTier(profile.id, tier);
    if (who.trim() && cleanPhone(whoPhone)) kv.set('ug-for-phone', JSON.stringify({ [id]: cleanPhone(whoPhone) }));
    setWho(''); setWhoPhone('');
    kv.set('ug-vehicle', vehicle);
    setExpired(false);
    if (!whole && point) keepStop(id, point, !!stopSel?.hand);
    if (!whole && line && stopSel?.hand) learnStop(line.id, dir, stopSel.key);
    setStopSel(null); setSwap(null);
    setPicked([]);
    setMyIds(() => [id]);
    setFocus(null);
  }
  // BEKATDA TURGAN MASHINA: yo'lovchi aynan shunga joy buyurtma qiladi va bekatga o'zi boradi
  const parked = active || whole ? [] : drivers.filter((d) => d.park && isLive(d, now) && d.vehicle === vehicle && d.lineId === line?.id && d.dir === dir && d.free > 0 && !!point && meters(d, point) < 3000).sort((a, b) => (a.q && b.q && a.q.e === b.q.e ? qOrder(live.shareOf)(a, b) : meters(a, point!) - meters(b, point!)));
  // Bekatda navbat bor: qaysi biri bosilsa ham, navbat boshidagi mashina ochiladi
  const carTap = carSel && !active ? drivers.find((d) => d.id === carSel && d.park && isLive(d, now)) ?? null : null;
  const carOpen = carTap?.q ? queueOf(carTap, drivers.filter((d) => d.park && isLive(d, now)), live.shareOf)[0] ?? carTap : carTap;
  const [carWalk, setCarWalk] = useState<{ id: string; m: number; sec: number } | null>(null);
  const lookId = carOpen?.id ?? parked[0]?.id, look = drivers.find((d) => d.id === lookId);
  useEffect(() => {
    let off = false;
    if (!look || !point) return;
    walkToStops(point, [look]).then(([w]) => !off && setCarWalk({ id: look.id, m: w.m, sec: w.sec }));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookId, look?.lat.toFixed(4), look?.lng.toFixed(4), near4(point)]);
  const wayTo = (id: string) => (carWalk?.id === id ? (carWalk.m <= 40 ? 'Shu yerda' : `Sizdan ${fmtKm(carWalk.m)}, ${Math.max(1, Math.round(carWalk.sec / 60))} daqiqa piyoda`) : '…');
  const [asking, setAsking] = useState(false);
  async function callParked(d: DriverPresence) {
    const l = cfg.lines.find((x) => x.id === d.lineId);
    if (!profile || !point || !l || !d.dir || asking) return;
    if (away) { setCarSel(null); setWarn(true); return; }
    const k = Math.min(seats, d.free);
    setAsking(true);
    try {
      const goal = drop ?? (l.id === line?.id && d.dir === dir ? dest : d.dir === 'toCity' ? l.city : village ?? l.stops[0]) ?? l.city;
      const e = await rideEnds(l, d.dir, d.vehicle, point, goal, habits), [w] = await walkToStops(point, [d]);
      if (meters(d, e.drop) < 150) { flash('Boradigan joyingiz shu bekatning o‘zi. Avval manzilni tanlang.'); setCarSel(null); return; }
      const r = await routeAlong(l, d.dir, d, e.drop, e.to), id = newId('o');
      live.publishOrder({ id, ref: live.refTag, pid: profile.id, pname: profile.name, prate: live.ratingOf(profile.id)?.weight, vehicle: d.vehicle, seats: k, seatIds: giveSeats(picked, k, d.taken ?? [], d.capacity), dir: d.dir, lineId: l.id, sd: e.to && Object.keys(e.to).length ? e.to : undefined, want: d.id,
        pickup: { lat: d.lat, lng: d.lng, label: d.park! }, drop: clean(e.drop), walk: { m: w.m, sec: w.sec }, forName: who.trim() || undefined, pk: live.pub, km: Math.round(r.meters / 100) / 10, price: k * seatPrice(cfg, d.vehicle, l), status: 'open', ts: Date.now() });
      live.noteDemand([slotOf(Date.now()), l.id, endOf(d.dir), k, 0, ...round(d)]);
      if (who.trim() && cleanPhone(whoPhone)) kv.set('ug-for-phone', JSON.stringify({ [id]: cleanPhone(whoPhone) }));
      setWho(''); setWhoPhone(''); setExpired(false); setCarSel(null); setPicked([]); setStopSel(null); setSwap(null);
      sayGo(d.dir === 'toCity', goesTo(l, d.dir, e.drop));
      live.countTier(profile.id, d.vehicle === 'damas' ? 'damas' : 'birga');
      if (d.dir === 'toMahalla' && !drop && !home && !drops[`${l.id}|toMahalla`]) setAskDrop(id);
      keepStop(id, point, true);
      setMyIds(() => [id]); setFocus(null);
    } finally { setAsking(false); }
  }
  /** Buyurtma qayerdan berilgani va bekatni kim tanlagani (telefon qayta ochilsa ham eslab qoladi) */
  const [stopInfo, setStopInfo] = useState<{ id: string; from: LatLng; hand: boolean } | null>(() => readJson(kv, 'ug-stop-info', null));
  function keepStop(id: string, from: LatLng, hand: boolean) { const v = { id, from: { lat: from.lat, lng: from.lng }, hand }; setStopInfo(v); kv.set('ug-stop-info', JSON.stringify(v)); }
  function learnStop(lineId: string, d: Direction, key: string) { const h = learn(habits, habitKey(lineId, d, key), Date.now()); setHabits(h); kv.set('ug-stops', JSON.stringify(h)); }
  function saveRecent(p: Place) {
    if (/^Uy/.test(p.label)) return;
    const l = [p, ...recent.filter((r) => meters(r, p) > 100)].slice(0, 4);
    setRecent(l);
    kv.set(RECENT, JSON.stringify(l));
  }

  // NAVBAT BILAN TAKLIF: eng yaqin mos haydovchiga, rad etsa yoki javob bermasa — keyingisiga.
  // Hammasi javob bermasa, 30 soniyadan keyin yana birinchisidan boshlanadi.
  const lastSent = useRef<Record<string, number>>({});
  useEffect(() => {
    if (status !== 'ulandi') return;
    for (const a of actives) {
      if (a.state !== 'waiting') continue;
      const of = a.offer;
      const declined = [...a.declined];
      if (of?.to && now >= of.until && !declined.includes(of.to)) {
        live.publishDecline(a.id, of.to, true);
        declined.push(of.to);
      }
      const cur = of?.to ? drivers.find((d) => d.id === of.to) : null;
      if (cur && now < (of?.until ?? 0) && !declined.includes(cur.id) && isLive(cur, now) && cur.free >= a.seats) continue;
      // Hozir boshqa taklifga javob berayotgan haydovchi bezovta qilinmaydi
      const busy = orders.filter((o) => o.id !== a.id && o.state === 'waiting' && o.offer?.to && now < o.offer.until).map((o) => o.offer!.to!);
      const target = nextOfferTarget(a, a.door ? drivers : drivers.filter((d) => d.id === a.want || !gone(d, a.lineId, a.pickup)), declined, now, busy, cfg.lines.find((l) => l.id === a.lineId)?.adv ?? ADV0, live.shareOf, a.lineId || a.meter || inUrganch(a.drop) || meters(a.pickup, a.drop) < 5000 ? undefined : { is: (d) => fromThere(d.id, a.drop), sec: (cfg.localMin ?? 0) * 60 });
      if ((!target && !of?.to) || Date.now() - (lastSent.current[a.id] ?? 0) < 900) continue;
      lastSent.current[a.id] = Date.now();
      live.publishOffer({ orderId: a.id, to: target?.id ?? null, until: Date.now() + OFFER_SECONDS * 1000, ts: Date.now() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, drivers, now, status]);

  /** Haydovchi yo'lovchi boradigan tomonlik: uyi 4 km ichida yoki shu yerdan o'tadigan yo'nalishda ishlagan */
  function fromThere(id: string, to: LatLng) {
    const h = mahallaCoord(live.regs[id]?.mh, live.mfyCoords), ran = live.linesOf(id);
    return (!!h && meters(h, to) < 4000) || cfg.lines.some((l) => ran.includes(l.id) && lineDistance(l, to) < 2500);
  }

  // Guruhni ikki mashinaga bo'lish: n kishi bor mashinada, qolganiga yangi qidiruv
  const plan = active?.state === 'waiting' && now - active.ts > 3000 ? splitPlan(active, drivers, now) : null;
  function split() {
    if (!active || !plan) return;
    const per = active.price / active.seats, rest = active.seats - plan.n, id = newId('o');
    const a = strip(active);
    live.publishOrder({ ...a, seats: plan.n, seatIds: a.seatIds?.slice(0, plan.n), price: per * plan.n });
    // Bo'sh joyi bor mashina darhol shu guruhga band qilinadi, qolganlar boshqasini kutadi
    lastSent.current[active.id] = Date.now();
    live.publishOffer({ orderId: active.id, to: plan.driver.id, until: Date.now() + OFFER_SECONDS * 1000, ts: Date.now() });
    live.publishOrder({ ...a, id, seats: rest, seatIds: undefined, price: per * rest, ts: Date.now() });
    setMyIds((l) => [...l, id]);
    setFocus(active.id);
  }

  // Holat o'zgarganda xabar berish
  const prev = useRef<Record<string, string>>({});
  useEffect(() => {
    let hist = history;
    for (const m of mine) {
      const was = prev.current[m.id];
      prev.current[m.id] = m.state;
      if (m.expired) { forget(m.id); setExpired(true); continue; }
      if (!was || was === m.state) continue;
      if (['taken', 'arrived', 'done'].includes(m.state)) { if (m.state === 'done') alertBeep(); else say(m.assign?.park ? 'gostop' : m.state === 'taken' ? 'taken' : m.assign?.vehicle === 'damas' ? 'damashere' : 'taxihere'); setFocus(m.id); }
      // Keyingi safar shu bekatlar o'zi taklif qilinadi
      if (m.state === 'done' && m.lineId && m.dir) {
        if (m.walk) learnStop(m.lineId, m.dir, stopKey(m.pickup));
        // Bekati noma'lum bo'lsa, mashina to'xtagan joydan o'rganiladi (safar kamida 1 km yurgan bo'lsa)
        const ask = !!askDrop?.endsWith(m.id), l = cfg.lines.find((x) => x.id === m.lineId), car = drivers.find((d) => d.id === m.assign?.driverId && isLive(d, now));
        const real = !ask || m.door ? clean(m.drop) : l && car && meters(car, m.pickup) > 1000 ? alightStop(l, car) : null;
        if (ask) setAskDrop(null);
        if (real) setDrops((x) => { const n = { ...x, [`${m.lineId}|${m.dir}`]: real }; kv.set(DROPS, JSON.stringify(n)); return n; });
      }
      if (m.state === 'taken' && m.seatIds && m.assign?.seatIds && m.seatIds.some((x) => !m.assign!.seatIds!.includes(x))) flash(`Tanlagan joyingiz band ekan. Sizga ${m.assign.seatIds.join(', ')}-joy berildi.`);
      if (m.state === 'waiting') { say('lost'); setChat(false); flash('Haydovchi kela olmaydigan bo‘ldi. Boshqasini qidiryapmiz.'); }
      if (m.state === 'cancelled') setChat(false);
      if (m.state === 'done' || m.state === 'cancelled') setNews((x) => (x?.k === m.id ? null : x));
      if (m.state === 'done' && profile) { live.pay(profile.id, bonusRow(wallet, pul, m.id, Date.now())); live.awardRef(live.refTag, profile.id); }
      if (m.state === 'done') hist = [{ id: m.id, from: m.pickup.label, to: m.meter ? (gps.pos ? describe(gps.pos) : 'O‘zim ko‘rsatgan joy') : m.drop.label, price: m.price, ts: Date.now(), vehicle: m.assign?.vehicle ?? m.vehicle, driver: m.assign?.driverName ?? '', driverId: m.assign?.driverId, plate: m.assign?.plate, model: m.assign?.model, color: m.assign?.color, pk: m.assign?.pk, phone: contacts.phones[m.id], seats: m.seats, lineId: m.lineId, dir: m.dir, on: m.assign?.on, off: m.assign?.off ?? Date.now() }, ...hist.filter((h) => h.id !== m.id)].slice(0, 2000);
    }
    if (hist !== history) { setHistory(hist); kv.set(HISTORY, JSON.stringify(hist)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine.map((m) => m.id + m.state + !!m.expired).join()]);

  // Oldingi (yopilgan) buyurtmalarim serverda qolib ketmasin
  useEffect(() => {
    if (status !== 'ulandi' || !profile) return;
    for (const o of orders) if (o.pid === profile.id && !myIds.includes(o.id) && now - o.ts > 60_000) {
      if (o.state === 'waiting') live.publishOrder({ ...strip(o), status: 'cancelled' });
      else if (o.state === 'done' || o.state === 'cancelled') live.clearOrder(o.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, orders.length, Math.floor(now / 20000)]);

  // Rejali reysim yo'lga chiqdi: haydovchi mening nomimga buyurtma ochadi
  const fromPlan = orders.filter((o) => o.pid === profile?.id && o.id.startsWith('r') && !myIds.includes(o.id) && ['taken', 'arrived', 'riding'].includes(o.state));
  useEffect(() => {
    if (!fromPlan.length) return;
    setMyIds((l) => [...l, ...fromPlan.map((o) => o.id)]);
    setFocus(fromPlan[0].id); setPlansOpen(false);
    alertBeep(); flash('Rejali mashinangiz yo‘lga chiqdi!');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromPlan.map((o) => o.id).join()]);
  // ODATIY VAQTIGA REYS QO'YILDI: shu soatda ikki martadan ko'p ketgan yo'lovchiga alohida eslatma
  const regular = active ? undefined : live.plans.find((p) => p.at > now + 60_000 && live.shareOf(p.driverId) > 0 && usual(history, p, now) && !booked.includes(p) && planSeats(p, live.bookings(p.id)).free > 0 && !(kv.get('ug-trip-told') ?? '').split(',').includes(p.id));
  useEffect(() => {
    if (!regular || news) return;
    kv.set('ug-trip-told', [...(kv.get('ug-trip-told') ?? '').split(',').filter(Boolean).slice(-20), regular.id].join());
    const l = cfg.lines.find((x) => x.id === regular.lineId);
    say('trip');
    setNews({ t: `${whenText(regular.at)} ga reys qo‘yildi`, s: `Siz odatda shu vaqtda ketasiz. ${l ? `${lineTitle(l)}, ` : ''}${regular.dir === 'toCity' ? 'shaharga' : 'mahallaga'}. ${regular.driverName}, ${regular.plate}, ${planSeats(regular, live.bookings(regular.id)).free} joy bo‘sh.`, plan: regular.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regular?.id, !!news]);
  // Birinchi safar: mashina yurgach, tushadigan bekati so'raladi
  const dropAsk = active?.state === 'riding' && active.id === askDrop && showLine ? showLine : null;
  useEffect(() => { if (dropAsk) say('whichstop'); }, [!!dropAsk]);
  // Bron so'roviga haydovchi javob berdi
  const answered = live.asks.filter((a) => a.pid === profile?.id && a.state !== 'sent');
  useEffect(() => {
    for (const a of answered) {
      alertBeep();
      flash(a.state === 'yes' ? `${a.plate} haydovchisi rozi bo‘ldi: ${whenText(a.at)}` : `${a.plate} haydovchisi ${whenText(a.at)} ga bora olmaydi. Boshqasini so‘rang.`);
      live.clearAsk(a.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered.map((a) => a.id).join()]);
  // Haydovchi rejani bekor qilsa yoki vaqti yaqinlashsa — xabar
  // Vaqtga yozilganimni haydovchi qabul qildi yoki hammaga xabar yozdi
  const [notes, setNotes] = useState<Record<string, number>>(() => readJson(kv, 'ug-notes', {}));
  useEffect(() => {
    const n = { ...notes }; let ch = false;
    for (const p of booked) {
      const b = live.bookings(p.id).find((x) => x.pid === profile?.id);
      if (!(p.id in n)) { n[p.id] = 0; ch = true; if (b?.want) { say('booked'); setNews({ t: 'Ketish vaqtingiz qabul qilindi', s: `${whenText(p.at)}. ${p.plate} raqamli ${p.vehicle === 'damas' ? 'Damas' : shortModel(p.model) || 'yengil avto'} haydovchisi ${p.driverName} sizni oladi.${p.note ? ` Eslatmasi: «${p.note.text}»` : ''}` }); if (p.note) n[p.id] = p.note.ts; } }
      if (p.note && p.note.ts > n[p.id]) { n[p.id] = p.note.ts; ch = true; say('note'); setNews({ t: `${p.driverName} xabar qoldirdi`, s: `«${p.note.text}» (${whenText(p.at)}, ${p.plate})` }); }
    }
    if (ch) { setNotes(n); kv.set('ug-notes', JSON.stringify(Object.fromEntries(Object.entries(n).slice(-20)))); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booked.map((p) => p.id + (p.note?.ts ?? '')).join()]);
  const seen = useRef<Record<string, { t: string; told?: boolean }>>({});
  useEffect(() => {
    if (status !== 'ulandi') return;
    for (const p of booked) {
      const was = (seen.current[p.id] ??= { t: whenText(p.at) });
      if (!was.told && p.at - now < 15 * 60_000 && p.at > now) { was.told = true; alertBeep(); flash(`${whenText(p.at)} dagi mashinangizga 15 daqiqadan kam qoldi.`); }
    }
    for (const id of Object.keys(seen.current)) if (!booked.some((p) => p.id === id)) {
      const { t } = seen.current[id]; delete seen.current[id];
      if (!live.plans.some((p) => p.id === id) && !orders.some((o) => o.id.startsWith('r' + id))) { alertBeep(); flash(`${t} dagi reys bekor qilindi.`); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booked.map((p) => p.id).join(), Math.floor(now / 30000), status]);

  const astray = useRef(0);
  const [again, setAgain] = useState(0);
  // Haydovchi qayerga ketyapti: menga (olib ketish) yoki manzilga
  const driver = active?.assign ? drivers.find((d) => d.id === active.assign!.driverId) : undefined;
  useEffect(() => {
    let off = false;
    if (!active || !driver || (driver.lead && active.state === 'taken') || !(active.state === 'taken' || active.state === 'riding')) { setDriverRoute(null); return; }
    if (active.meter && active.state === 'riding') { setDriverRoute(null); return; } // yo'lni yo'lovchi ko'rsatadi
    const to = active.state === 'taken' ? active.pickup : active.drop;
    astray.current = 0;
    (showLine && (active.state === 'riding' || !active.door) ? routeAlong(showLine, active.dir ?? 'toCity', driver, to, { ...live.drivers.find((x) => x.id === active.assign?.driverId)?.sd, ...active.sd }) : drive(driver, to, undefined, true)).then((r) => !off && setDriverRoute(r));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, active?.state, active?.pickup.lat, active?.pickup.lng, !!driver?.lead, !!driver, again]);
  // Mashina marshrutdan chiqib ketsagina yo'l qayta hisoblanadi: chiziq har safar yangidan chizilib, sakramaydi
  const carOn = driverRoute && driver && driverRoute.points.length > 1 ? onPath(driverRoute.points, driver) : null;
  useEffect(() => { astray.current = carOn && carOn.m > 60 ? astray.current + 1 : 0; if (astray.current >= 2) setAgain((n) => n + 1); }, [driver?.lat, driver?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const routeLen = useMemo(() => (driverRoute ? pathLength(driverRoute.points) : 0), [driverRoute]);
  const toGo: RouteResult | null = driverRoute && carOn && routeLen ? { ...driverRoute, meters: Math.max(0, routeLen - carOn.done), seconds: driverRoute.seconds * Math.max(0, 1 - carOn.done / routeLen) } : driverRoute;

  // Haydovchi «Kutish»ni bosdi: yo'lovchi darhol biladi
  useEffect(() => { if (active?.waiting) { alertBeep(); flash(`Haydovchi sizni kutyapti. Daqiqasi ${som(active.wr ?? 0)}`); } }, [active?.id, active?.waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  const [cashNo, setCashNo] = useState<string | null>(() => kv.get('ug-cash-no')); // «naqd to'layman» degan safari
  // OVOZLI XABAR: mashina yo'lovchiga 200 m qolganda; yo'lda esa tushadigan bekatga 200 m qolganda va yetganda
  const told = useRef<{ key: string; s: 0 | 1 | 2 }>({ key: '', s: 0 });
  const carAt = active?.state === 'riding' ? driver ?? gps.pos : driver;
  const endM = active && carAt && !(active.meter && active.state === 'riding') ? meters(carAt, active.state === 'riding' ? active.drop : active.pickup) : null;
  useEffect(() => {
    if (!active || endM == null || !(active.state === 'riding' || (active.state === 'taken' && !driver?.lead))) return;
    const key = active.id + active.state;
    if (told.current.key !== key) told.current = { key, s: 0 };
    const s = nearStage(endM, told.current.s);
    if (s <= told.current.s) return;
    told.current.s = s;
    const p: Phrase | null = active.state === 'riding' ? (active.lineId && !active.door ? (s === 2 ? 'stophere' : 'stopnear') : s === 2 ? 'endhere' : 'endnear') : s === 1 ? (active.assign?.vehicle === 'damas' ? 'damasnear' : 'taxinear') : null;
    if (p) { say(p); if (active.state === 'riding' && s === 1) setNews({ k: active.id, t: active.lineId && !active.door ? 'Siz tushadigan bekatingizga yaqinlashdingiz' : 'Siz tushadigan joyga yaqinlashdingiz', s: `${active.drop.label}. ${Math.max(10, Math.round(endM / 10) * 10)} metr qoldi.` }); else flash(PHRASES[p]); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, active?.state, endM]);

  // BEKATGA YURISH NAZORATI: yo'lovchi dastur tanlagan bekatdan boshqa tomonga ketayotgan bo'lsa (6-10 soniya),
  // ketayotgan tomonidagi bekat qo'yiladi. O'zi tanlagan bekat almashtirilmaydi.
  const walking = active && active.walk && !active.forName && ['waiting', 'taken', 'arrived'].includes(active.state) ? active : null;
  const homeWalk = !active && !whole && !door && !pickup && !who.trim() && !plansOpen ? ends?.chosen ?? null : null;
  const info = stopInfo && stopInfo.id === active?.id ? stopInfo : null;
  const steps = useRef<Step[]>([]);
  const lastStep = useRef(0);
  const curKey = walking ? stopKey(walking.pickup) : homeWalk;
  const walkRef = useRef(walkNow);
  walkRef.current = walkNow;
  const lastKey = useRef('');
  useEffect(() => { steps.current = []; lastStep.current = 0; setWalkNow(null); }, [walking?.id, curKey, showLine?.id]);
  useEffect(() => { if (!swap) return; const t = setTimeout(() => setSwap(null), 12_000); return () => clearTimeout(t); }, [swap]);
  function moveStop(o: OrderView, at: Place, w: { m: number; sec: number }) {
    const a = orders.find((x) => x.id === o.id);
    if (!a || !(a.state === 'waiting' || a.state === 'taken')) return;
    live.publishOrder({ ...strip(a), pickup: clean(at), walk: { m: w.m, sec: Math.round(w.sec + (Date.now() - a.ts) / 1000) } });
  }
  useEffect(() => {
    const p = gps.pos, l = showLine, key = curKey;
    if (!p || !l || !key || Date.now() - lastStep.current < 900) return;
    lastStep.current = Date.now();
    let off = false;
    const d = walking?.dir ?? dir;
    const atCity = d === 'toMahalla' && key === stopKey(l.city); // shahar bekatiga ketyapti: boshqasiga almashtirilmaydi
    boardOptions(l, d, p, walking?.pickup, walking?.sd).then(async (list) => {
      if (off) return;
      const cur = list.find((o) => o.key === key);
      if (walking && cur) setWalkNow({ id: walking.id, w: cur.w });
      steps.current = [...steps.current.slice(-30), stepOf(Date.now(), p, list)];
      if (walking ? info?.hand || walking.state === 'arrived' : stopSel?.hand) return;
      if (atCity && cur && cur.w.m <= CITY_NEAR) return;
      let ok = list;
      if (walking && driver && !driver.lead) { // mashina o'tib ketgan bekatga almashtirilmaydi
        const path = await lineWay(l, d, driver, undefined, walking.sd), s = d === 'toCity' ? 1 : -1, car = onPath(path, driver).done;
        ok = list.filter((o) => (onPath(path, o.at).done - car) * s > -100);
      }
      const to = turnTo(steps.current, key, ok, (k) => habits[habitKey(l.id, d, k)]);
      if (!to || off) return;
      steps.current = [];
      alertBeep();
      if (walking) {
        const was = walking.pickup, w = cur?.w ?? walking.walk!, from = info?.from ?? p;
        moveStop(walking, to.at, to.w);
        setSwap({ to: to.at.label, undo: () => { moveStop(walking, was, w); keepStop(walking.id, from, true); } });
      } else {
        setStopSel({ key: to.key, hand: false });
        setSwap({ to: to.at.label, undo: () => setStopSel({ key, hand: true }) });
      }
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gps.pos, walking?.id, curKey]);
  // SINOV SAHIFASI: buyurtma olingach yo'lovchi bekatga tezlashtirilgan holda yuradi
  const demoPath = useRef<{ key: string; path: LatLng[] } | null>(null);
  const demoGo = live.demo && (active?.state === 'taken' || active?.state === 'arrived') && active.walk && !active.forName ? active.id + stopKey(active.pickup) : null;
  useEffect(() => {
    if (!demoGo) { demoPath.current = null; return; }
    const t = setInterval(() => {
      if (demoPath.current?.key !== demoGo) { const w = walkRef.current; if (w && w.w.points.length > 1) demoPath.current = { key: demoGo, path: w.w.points }; return; }
      setDemoAt((at) => advanceAlong(demoPath.current!.path, at ?? demoPath.current!.path[0], 14));
    }, 1000);
    return () => clearInterval(t);
  }, [demoGo]);
  useEffect(() => { if (!active) setDemoAt(null); }, [!active]); // eslint-disable-line react-hooks/exhaustive-deps

  // TURGAN JOYIM HAYDOVCHIGA: mashina olingandan minguncha. Faqat shu haydovchi o'qiy oladi (shifrlangan).
  // Hali olinmagan bo'lsa — hozir taklif ko'rib turgan haydovchi ham ko'radi: yo'lovchi qayerda va qaysi bekatga chiqadi.
  const asked = active?.state === 'waiting' && active.offer?.to && now < active.offer.until ? drivers.find((d) => d.id === active.offer!.to) : undefined;
  const rcv = active && (active.state === 'taken' || active.state === 'arrived') && active.assign?.pk ? { to: active.assign.driverId, pk: active.assign.pk } : asked?.pk ? { to: asked.id, pk: asked.pk } : null;
  const shareTo = active && rcv ? active : null;
  const shareAt: LatLng | null = shareTo ? (shareTo.forName ? info?.from ?? null : gps.pos ?? info?.from ?? null) : null;
  const lastShare = useRef<{ id: string; at: LatLng; t: number } | null>(null);
  useEffect(() => {
    const l = lastShare.current;
    if (!shareTo || !rcv) { if (l && active?.state !== 'waiting') { lastShare.current = null; live.sendLoc(l.id, null); } return; }
    if (!shareAt || !live.keys) return;
    const key = shareTo.id + rcv.to;
    if (l && l.id === shareTo.id && lastKey.current === key && (Date.now() - l.t < 2500 || (meters(l.at, shareAt) < 4 && Date.now() - l.t < 20_000))) return;
    lastKey.current = key;
    lastShare.current = { id: shareTo.id, at: shareAt, t: Date.now() };
    const id = shareTo.id;
    seal(live.keys, rcv.pk, { lat: +shareAt.lat.toFixed(5), lng: +shareAt.lng.toFixed(5), ts: Date.now() }).then((s) => { if (lastShare.current?.id === id) live.sendLoc(id, s); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareTo?.id, active?.state, rcv?.to, shareAt?.lat, shareAt?.lng, live.keys, Math.floor(now / 3000)]);
  function chooseStop(o: Option) {
    setStopSheet(false); setSwap(null);
    if (!walking && !(active && active.walk)) { setStopSel({ key: o.key, hand: true }); return; }
    if (!active || !showLine) return;
    moveStop(active, o.at, o.w);
    keepStop(active.id, info?.from ?? gps.pos ?? o.at, true);
    learnStop(showLine.id, active.dir ?? 'toCity', o.key);
  }

  // Chaqirilgach: minish joyim va yaqin mashinalar (taklif ketgani to'lqinli) bitta ekranda ko'rinadi
  const seek = active?.state === 'waiting' ? [active.pickup, ...(asked ? [asked] : carsFor(active, drivers, now).sort((a, b) => meters(a, active.pickup) - meters(b, active.pickup)).slice(0, 3))].map((p) => ({ lat: p.lat, lng: p.lng })) : null;
  const homeMap = !active && !mapPick && !needMahalla && !editMfy; // belgi o'rtada turadi, xarita suriladi
  // Manzil tanlangach minish joyi qulflanadi: xarita surilsa ham belgi joyidan qo'zg'almaydi. Manzil olib tashlansa, ochiladi
  const locked = homeMap && whole && (!!drop || guide) && !!pickup;
  useEffect(() => {
    if (active) return;
    if (whole && (drop || guideOn) && !pickup && point) hold();
    else if (!whole && held.current) { held.current = false; setPickup(null); }
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const marks = useMemo<Mark[]>(() => {
    const m: Mark[] = [];
    if (mapPick) return [...(gps.pos ? [{ id: 'me', ...gps.pos, kind: 'me' as const }] : []), ...(legB && stopB ? [{ id: 'halt', ...stopB, kind: 'halt' as const, label: legB.m >= 80 ? 'Shu yerda tushasiz' : undefined }] : []), ...(mapPick.side === 'drop' && point ? [{ id: 'hail', ...only(legA && stopA ? stopA : point), kind: 'hail' as const, label: whole ? 'Avtomobil shu yerga keladi' : 'Shu yerdan ketasiz' }] : [])];
    if (gps.pos) m.push({ id: 'me', ...gps.pos, kind: 'me' });
    const ask = active ?? { vehicle, comfort: lux, lineId: whole ? undefined : line?.id ?? '-', dir, pickup: point ?? undefined };
    const shownCars = new Set(carsFor(ask, drivers, now).map((d) => d.id));
    if (asked) shownCars.add(asked.id);
    if (showLine) {
      m.push({ id: 'city', lat: showLine.city.lat, lng: showLine.city.lng, kind: 'city', label: showLine.city.label });
      const tap = !active && !(door && dir === 'toCity');
      boardStops(showLine, active?.dir ?? dir, active ? active.sd : ends?.sd).forEach((s, i) => m.push({ id: 's' + i, lat: s.lat, lng: s.lng, kind: s.main ? 'main' : 'stop', label: s.label, onClick: tap ? () => setStopSel({ key: stopKey(s), hand: true }) : undefined }));
    }
    for (const d of drivers) {
      // Yo'nalishsiz (butun mashina): 1 km atrofdagi hamma yengil avto ko'rinadi, bo'shi ham, odamlisi ham
      const from = active?.pickup ?? point, about = active ? !active.lineId : whole;
      if (!isLive(d, now) || (active?.assign ? active.assign.driverId !== d.id : about ? asked?.id !== d.id && (d.vehicle !== 'yengil' || !from || meters(d, from) > 1000) : !shownCars.has(d.id))) continue;
      m.push({ id: 'd' + d.id, lat: d.lat, lng: d.lng, kind: d.vehicle, color: d.color, label: active?.assign || (about && !(d.freeNow ?? d.free)) ? undefined : String(about ? d.freeNow ?? d.free : d.free), ring: asked?.id === d.id, onClick: !active && d.park ? () => setCarSel(d.id) : undefined });
    }
    if (active) {
      const isStop = (p: LatLng) => !!showLine && meters(p, showLine.city) < 30;
      if (active.state !== 'riding' && active.state !== 'done') m.push({ id: 'pk', lat: active.pickup.lat, lng: active.pickup.lng, kind: active.state === 'waiting' ? 'pass-green' : 'hail', label: active.state === 'waiting' ? String(active.seats) : 'Shu yerda minasiz' });
      if (!isStop(active.drop) && !active.meter) m.push({ id: 'dr', lat: active.drop.lat, lng: active.drop.lng, kind: 'drop', label: 'Shu yerda tushasiz' });
      if (active.onFoot?.to) m.push({ id: 'end', ...active.onFoot.to, kind: 'halt' });
      if (active.onFoot?.from && active.forName && !riding) m.push({ id: 'who', ...active.onFoot.from, kind: 'halt' });
    } else {
      if (locked && pickup) { m.push({ id: 'hail', ...only(legA && stopA ? stopA : pickup), kind: 'hail', label: 'Avtomobil shu yerga keladi' }); if (legA) m.push({ id: 'halt', ...only(pickup), kind: 'halt' }); }
      else if (whole && legA && stopA) m.push({ id: 'halt', ...stopA, kind: 'halt', label: 'Avtomobil shu yerga keladi' });
      if (whole && legB && effDrop) m.push({ id: 'end', ...only(effDrop), kind: 'halt' });
      if (walk && walk.m > 60 && effPickup) m.push({ id: 'road', lat: effPickup.lat, lng: effPickup.lng, kind: 'hail', label: 'Shu yerda minasiz' });
      if (effDrop && (whole || !line || meters(effDrop, line.city) > 80)) m.push({ id: 'dr', ...only(legB && stopB ? stopB : effDrop), kind: 'drop', label: 'Shu yerda tushasiz' });
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked, pickup, gps.pos, drivers, now, active, effPickup?.lat, effPickup?.lng, effDrop?.lat, effDrop?.lng, vehicle, dir, showLine, mapPick, walk, ends?.chosen, asked?.id, lux, whole, point?.lat, point?.lng, legA, legB, stopA?.lat, stopA?.lng, stopB?.lat, stopB?.lng]);

  // Butun mashina kelayotganda: olib ketish joyidan manzilgacha yo'l uzuk-uzuk chiziqda
  const wholeA = active && !active.lineId && !active.meter && (active.state === 'taken' || active.state === 'arrived') ? active : null;
  const [ahead, setAhead] = useState<LatLng[] | null>(null);
  useEffect(() => {
    let off = false;
    setAhead(null);
    if (wholeA) drive(wholeA.pickup, wholeA.drop).then((r) => !off && setAhead(r.points));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wholeA?.id, wholeA?.pickup.lat, wholeA?.pickup.lng, wholeA?.drop.lat, wholeA?.drop.lng]);

  const shown = (mapPick && !toPick) || needMahalla || editMfy ? null : driverRoute ?? (active ? null : preview);
  const fitKey = active?.state === 'waiting' ? (seek!.length > 1 ? `${active.id}:waiting:${asked?.id ?? ''}|${seek!.length}` : null) : active ? `${active.id}:${active.state}|${walkNow?.id === active.id ? 1 : 0}:${driverRoute ? 1 : 0}:${Math.round(sheetH / 90)}` : locked && drop && preview ? `q${drop.lat},${drop.lng}|${pickup!.lat}:${Math.round(sheetH / 90)}` : null;
  /** Xaritadagi yo'nalishlar: tanlangani to'liq, qolgan ikkitasi xiraroq */
  const net = useMemo<NetLine[]>(() => {
    if (active) return showLine && pts && path?.id === showLine.id ? lineNet(showLine, pts, active.dir, { color: lineColor(showLine), no: showLine.no } as Partial<NetLine>, undefined, active.sd) : [];
    if (whole) return [];
    return (mapPick && line ? [line] : variants).filter((l) => shapes[l.id]).flatMap((l) => lineNet(l, shapes[l.id], dir, { color: lineColor(l), no: l.no, dim: l.id !== line?.id } as Partial<NetLine>, undefined, l.id === line?.id ? ends?.sd : undefined));
  }, [!!active, dir, active?.dir, showLine, pts, path, whole, varIds, shapes, line, !!mapPick]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Yo'lovchi tanlagan yo'nalish joyi o'zgarsa ham turadi. Faqat yangi joydan umuman o'tmasa, yaqini tanlanadi */
  function keepLine(p: LatLng) {
    const l = cfg.lines.find((x) => x.id === lineSel);
    if (l && lineDistance(l, p) >= Math.max(l.reach ?? REACH, 2000)) { setLineSel(null); flash(`Bu joydan ${l.no}-yo‘nalish o‘tmaydi, yaqini tanlandi.`); }
  }
  function pick(side: Side, p: Place | 'gps') {
    const at = p === 'gps' ? gps.pos : p; if (at) keepLine(at);
    if (side === 'pickup') { setPickup(p === 'gps' ? null : p); setJump(jump + 1); }
    else { setGuideOn(false); setDrop(p === 'gps' ? here : p); }
    setSearch(null);
  }
  /** Qidiruv darhol klaviatura bilan ochiladi: iPhone klaviaturani faqat bosilgan zahoti chizilgan maydonga chiqaradi */
  const openSearch = (s: Side) => flushSync(() => setSearch(s));
  if (!profile) return null;
  /** Yo'lda qo'yilgan bo'limli baho */
  const parts = active?.assign ? live.starOf(active.assign.driverId, active.id)?.p : undefined;
  const finishRide = () => { if (active?.assign) live.publishAssign({ ...active.assign, status: 'done', off: Date.now(), fin: active.price }); };

  const back = active ? fineRow(wallet, pul, active, now) : null; // bekor qilsa qaytariladigan cashback
  const cashAsk = active && active.assign && !active.waiting && !active.cash && !active.assign.got && cashNo !== active.id && canPay(wallet, pul, active) && (active.state === 'done' || (active.state === 'riding' && endM != null && endM <= 200)) ? active : null;
  useEffect(() => { if (cashAsk) say('cashask'); }, [cashAsk?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const closeOrder = () => { if (active) { const { id, state } = active; setTimeout(() => live.clearOrder(id), state === 'done' ? 30_000 : 0); forget(id); } setDriverRoute(null); };
  // TOMONNI ALMASHTIRISH: mashina topilguncha. Eski buyurtma yopiladi, yangi tomonga o'zi qayta chaqiriladi.
  const [flip, setFlip] = useState<Direction | null>(null);
  function turnAround() {
    if (!active || active.state !== 'waiting' || !active.dir) return;
    const d: Direction = active.dir === 'toCity' ? 'toMahalla' : 'toCity';
    live.publishOrder({ ...strip(active), status: 'cancelled' });
    forget(active.id);
    chooseDir(d); setFlip(d);
  }
  useEffect(() => {
    if (!flip || active || dir !== flip || !ends || endsFor !== flip || !preview || !effPickup || !effDrop || price == null || tooClose) return;
    if (meters(preview.points[0], effPickup) > 400 || meters(preview.points[preview.points.length - 1], effDrop) > 400) return; // hali eski tomonning yo'li
    setFlip(null); callCar();
  }); // yangi tomonning bekati va narxi hisoblanishi bilan
  useEffect(() => { if (!flip) return; const t = setTimeout(() => setFlip(null), 8000); return () => clearTimeout(t); }, [flip]);
  function cancel() {
    if (!active) return;
    live.publishOrder({ ...strip(active), status: 'cancelled' });
    live.pay(profile!.id, back);
    forget(active.id); // serverdagi yozuv 1 daqiqadan keyin tozalanadi, haydovchi ko'rib ulguradi
    flash(back ? `Buyurtma bekor qilindi, ${som(-back[1].n)} cashback ayirildi.` : 'Buyurtma bekor qilindi.');
  }
  /** Minish joyi belgi turgan joyda saqlanadi. Tepadagi tugma qidiruvni, pastdagisi xaritani ochadi */
  function chooseTo(map = false) {
    if (!point) { openSearch('pickup'); return; }
    hold();
    if (map) { setCenter(null); setMapPick({ side: 'drop', near: null }); } else openSearch('drop');
  }
  /** Yo'lovchi manzil qidirguncha minish joyi siljib ketmaydi */
  function hold() { if (whole && !pickup && point) { held.current = true; setPickup(point); } }
  function dropOff() { setDrop(null); setGuideOn(false); if (held.current) { held.current = false; setPickup(null); } }
  function saveHome(p: LatLng) { const h = { lat: p.lat, lng: p.lng, label: `Uy: ${describe(p)}` }; setHome(h); kv.set(HOME, JSON.stringify(h)); }

  // Eng yaqin mashina (va ustidagi bo'sh o'rinlar soni) ekranga sig'adigan masshtab
  const need = whole ? CAPACITY.yengil : 1;
  const near1 = fits(vehicle, need)[0] ?? null;
  if (!active && !locked) jump0.current = jump;
  const centerOn = mapPick
    ? { ...(mapPick.near ?? (mapPick.side === 'pickup' ? point : drop ?? point) ?? city), key: 'pick' + mapPick.side + (mapPick.name ?? ''), zoom: mapPick.near ? 13 : toPick ? 14.5 : 16 }
    : locked ? (jump !== jump0.current && gps.pos ? { ...gps.pos, key: 'l' + jump, zoom: 16 } : guide ? { lat: pickup!.lat, lng: pickup!.lng, key: 'lg', zoom: 16 } : null)
    : homeMap && point ? { lat: point.lat, lng: point.lng, force: `h${jump}`, key: `h${jump}:${pickup ? '' : `${point.lat.toFixed(3)},${point.lng.toFixed(3)}`}:${pickup || !near1 ? '' : near1.vehicle + vehicle}`, zoom: pickup || !near1 ? undefined : zoomFor(meters(point, near1)) }
    : active && jump !== jump0.current ? { ...(driver && active.state === 'riding' ? driver : gps.pos ?? active.pickup), key: 'a' + jump, zoom: 16 }
    : active?.state === 'waiting' ? { lat: active.pickup.lat, lng: active.pickup.lng, key: 'w' + active.id, zoom: 15 }
    : gps.pos && !active ? { ...gps.pos, key: 'first', zoom: 14 } : null;
  const n = nearest(vehicle, need);

  // Tariflar: ilovada ko'p chaqirilgani birinchi turadi (shu va oldingi oy bo'yicha)
  // «Birga» doim Damasning yonida turadi
  const use = (k: Tier) => (k === 'damas' || k === 'birga' ? Math.max(live.tierUse.damas, live.tierUse.birga) + 0.5 : live.tierUse[k]);
  const tiers = ([
    { k: 'damas', v: 'damas', w: false, f: false, t: 'Damas', cost: line ? som(seatPrice(cfg, 'damas', line)) : '' },
    { k: 'birga', v: 'yengil', w: false, f: false, t: 'Birga', cost: line ? som(seatPrice(cfg, 'yengil', line)) : '' },
    { k: 'butun', v: 'yengil', w: true, f: false, t: svc.line ? 'Butun' : 'Taksi', cost: tier === 'butun' && price != null ? (guide ? `${som(price).replace(' so‘m', '')} dan` : som(price)) : 'istalgan joyga' },
    { k: 'komfort', v: 'yengil', w: true, f: true, t: 'Komfort', cost: tier === 'komfort' && price != null ? (guide ? `${som(price).replace(' so‘m', '')} dan` : som(price)) : `${som(withSur(cfg.comfortMin, cfg)).replace(' so‘m', '')} dan` },
  ] as { k: Tier; v: VehicleType; w: boolean; f: boolean; t: string; cost: string }[]).filter((x) => (x.k === 'damas' ? svc.line : x.k === 'birga' ? birga : svc.free)).sort((a, b) => use(b.k) - use(a.k) || Number(a.k === 'birga') - Number(b.k === 'birga'));
  /** O'zim belgilagan eng yaqin ketish vaqti */
  /** «Band qilish» yonidagi son: faqat shu yo'nalish va shu tomonga, hali ketmagan, joyi bor reyslar. Oyna ochilganda aynan shular ko'rinadi */
  const ridesNow = whole || !line ? [] : live.plans.filter((p) => p.at > now && live.shareOf(p.driverId) > 0 && p.lineId === line.id && p.dir === dir && !booked.includes(p) && planSeats(p, live.bookings(p.id)).free > 0);
  const ridesOn = ridesNow.length;
  const mineAt = [...live.wants.filter((w) => w.pid === profile.id), ...booked].map((x) => x.at).filter((t) => t > now).sort((a, b) => a - b)[0];
  const callBar = (
    <div className="flex items-center gap-2.5">
      <button onClick={() => setSeatSheet(true)} aria-label={`${seats} kishi, ${mySeats.join(', ')}-joy. O‘rinlarni tanlash`} className="flex h-14 flex-none items-center gap-2 rounded-xl2 border-2 border-brand px-2.5 text-left">
        <MiniSeats v={vehicle} cap={carCap} mine={mySeats} taken={car?.taken ?? []} />
        <span className="leading-tight"><span className="block text-[15px] font-extrabold">{whole ? '4 joy' : `${seats} kishi`}</span><span className="block text-[13px] font-bold text-brand-ink">{whole ? 'Hammasi' : 'Joylar'}</span></span>
      </button>
      <button onClick={() => (!point ? setSearch('pickup') : whole && !drop && !guide ? chooseTo(true) : callCar())} disabled={!!point && !(whole && !drop && !guide) && (price == null || !effPickup || (!effDrop && !guide) || status !== 'ulandi' || tooClose)}
        className="flex h-14 min-w-0 flex-1 flex-col items-center justify-center rounded-xl2 bg-brand px-2 leading-tight text-ink disabled:bg-hair disabled:text-ink-2">
        {!point ? <b className="text-base">Qayerdan ketasiz?</b> : whole && !drop && !guide ? <><b className="text-lg">Qayerga borasiz?</b><span className="text-[13px] font-bold">Xaritadan ko‘rsatish</span></>
          : !whole && !line ? <b className="text-sm">Yo‘nalish yo‘q</b>
          : status !== 'ulandi' ? <b className="text-sm">Internet kutilmoqda…</b>
          : tooClose ? <b className="text-sm">Manzil juda yaqin</b>
          : price == null || !effPickup || (!effDrop && !guide) ? <b className="text-sm">Hisoblanmoqda…</b>
          : <><b className="text-lg">{damas ? 'Damas chaqirish' : 'Taksi chaqirish'}</b><span className="text-[15px] font-bold">{guide ? 'Haqi safar oxirida' : som(price)}</span></>}
      </button>
    </div>
  );

  return (
    <div className="stage relative h-full w-full overflow-hidden bg-canvas">
      <LiveMap panel marks={marks} net={needMahalla || editMfy || driverRoute ? undefined : net} onNet={homeMap ? (id) => setLineSel(id) : undefined} gift={gameOn && homeMap ? giftOf(cfg.game, now, live.winsOf(cfg.game?.id).length, () => setGameOpen(true), onAir.on) : undefined}
        walk={homeMap && walk && walk.m > 60 ? [walk.points] : walkNow && walkNow.id === walking?.id ? [walkNow.w.points] : feetPts.length ? feetPts : null} car={active ? driver : null} route={active || whole ? shown?.points ?? null : null} next={ahead} rough={!!shown && !shown.byRoad} fitKey={fitKey} fitPts={seek} topPad={mapPick ? 0 : homeMap ? (120) : 60} bottomPad={sheetH}
        centerOn={centerOn} follow={active?.state === 'riding' && driver ? driver : null}
        onLocate={gps.pos || active ? () => { if (!active && !locked) setPickup(null); setJump(jump + 1); } : undefined}
        pinKind={mapPick?.side ?? 'pickup'}
        pinText={homeMap && !locked && n != null ? fmtMin(n) : null} pinLabel={toPick || mapPick?.side === 'drop' ? 'Shu yerga borasiz' : mapPick ? 'Shu yerdan ketasiz' : homeMap && !locked && whole ? (legA ? (who.trim() ? `${who.trim()} shu yerda` : 'Siz shu yerdasiz') : 'Avtomobil shu yerga keladi') : null}
        onCenter={mapPick ? (p, street) => setCenter({ ...p, label: mapPick.add && mapPick.name ? mapPick.name : [street, describe(p)].filter(Boolean).join(', ') })
          : homeMap && !locked ? (p, street, byUser) => { const label = [street, describe(p)].filter(Boolean).join(', '); if (byUser) { held.current = false; keepLine(p); setPickup({ ...p, label }); } else if (!pickup) setHereLabel(label); } : undefined} />

      {/* Yuqori panel: qayerdan ketishi */}
      {!mapPick && (
        <div className="topbar absolute top-3 z-[500] flex items-center gap-2">
          <button aria-label="Menyu" onClick={() => setMenu(true)} className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-white shadow-md"><Icon name="menu" /></button>
          <button onClick={() => (locked ? flash('Minish joyi saqlangan. O‘zgartirish uchun avval manzilni ✕ bilan olib tashlang.') : homeMap ? openSearch('pickup') : setMenu(true))} className="flex h-[52px] min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white px-3.5 text-left shadow-md">
            {homeMap ? <><SpotBadge k="pickup" />
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-semibold text-ink-3">{pickup && gps.pos && meters(pickup, gps.pos) > 50 ? `Sizdan ${fmtKm(meters(pickup, gps.pos))} narida` : gps.pos || pickup ? 'Qayerdan, turgan joyingiz' : 'Qayerdan'}</span><span className="block truncate text-[15px] font-extrabold">{point?.label ?? 'Joyni tanlang'}</span></span>{locked && <Icon name="lock" size={17} className="flex-none text-ink-3" />}</>
              : <><Icon name="home" size={18} className="flex-none text-brand-ink" /><span className="truncate text-[15px] font-bold">{profile.mahalla ?? profile.name}</span></>}
          </button>
          <NightButton className="h-[52px] w-[52px] shadow-md" />
        </div>
      )}
      <div className="topbar pointer-events-none absolute top-[72px] z-[500] flex flex-col gap-2">
        {status !== 'ulandi' && <div className="rounded-xl bg-red-700 px-3 py-2 text-center text-sm font-bold text-white" role="status">{status === 'ulanmoqda' ? 'Serverga ulanmoqda…' : 'Internet yo‘q. Ulanishi bilan davom etadi.'}</div>}
        {gps.error && !pickup && !active && !mapPick && !needMahalla && <div className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink">{gps.error}</div>}
        {homeMap && (
          <div className="hush flex gap-2">
            {svc.line && <button onClick={() => setPlansOpen(true)} className="pointer-events-auto flex h-11 flex-none items-center gap-2 rounded-full bg-white px-4 text-sm font-extrabold shadow-md"><Icon name="calendar" size={19} className="flex-none text-brand-ink" />{mineAt ? <span className="rounded-full bg-brand px-2.5 py-0.5 tabular-nums text-ink">{whenText(mineAt, now).replace('Bugun, ', '')}</span> : 'Band qilish'}{!mineAt && ridesOn > 0 && <span className="flex h-6 items-center justify-center rounded-full bg-gold px-2 text-[13px] text-ink">{ridesOn} reys</span>}</button>}
            <button onClick={openWho} className={`pointer-events-auto flex h-11 min-w-0 items-center gap-2 rounded-full px-4 text-sm font-extrabold shadow-md ${who.trim() ? 'bg-gold text-ink' : 'bg-white'}`}><Icon name="user" size={18} className="flex-none" /><span className="truncate">{who.trim() ? `${who.trim()} uchun` : 'Boshqaga chaqirish'}</span></button>
          </div>
        )}
        {homeMap && cashSeen(pul, cashback(wallet)) && <button onClick={() => setCashOpen(true)} className="hush pointer-events-auto flex h-11 items-center gap-2 self-start rounded-full bg-white px-4 text-sm font-extrabold shadow-md"><Icon name="coins" size={20} className="flex-none text-brand-ink" /><span className="font-semibold text-ink-2">Cashback</span>{som(cashback(wallet))}</button>}
        {swap && <div role="status" className="pointer-events-auto flex items-center gap-3 rounded-xl bg-navy py-2 pl-3 pr-2 text-sm font-bold text-white"><span className="min-w-0 flex-1">Shu tomonga ketyapsiz, bekat almashdi: {swap.to}</span><button onClick={() => { swap.undo(); setSwap(null); }} className="h-10 flex-none rounded-lg bg-white px-3 font-extrabold text-navy">Qaytarish</button></div>}
        <RainAsk me={profile.id} pos={gps.pos} quiet={anyOverlay || !homeMap} />
        {!anyOverlay && <MsgPop rides={actives.filter((o) => o.assign && ['taken', 'arrived', 'riding'].includes(o.state)).map((o) => ({ id: o.id, name: o.assign!.driverName }))} me={profile.id} openId={chat && active ? active.id : null} onOpen={(id) => { setFocus(id); setChat(true); }} />}
        {active?.state === 'riding' && active.assign && !anyOverlay && <button onClick={() => setRateOpen(true)} className="pointer-events-auto flex h-12 items-center gap-2 self-end rounded-full bg-white px-4 text-[15px] font-extrabold shadow-md"><span className="text-xl leading-none text-brand" aria-hidden="true">★</span>{parts ? `Bahoyingiz ${average(parts).toFixed(1).replace('.', ',')}` : 'Baholash'}</button>}
        {toast && <div className="rounded-xl bg-navy px-3 py-2.5 text-center text-sm font-bold text-white" role="status">{toast}</div>}
      </div>

      {/* Pastki panel */}
      <Sheet onHeight={setSheetH} limit={mapPick ? 0.6 : needMahalla || editMfy ? 0.62 : active ? (active.state === 'done' ? 0.75 : active.state === 'arrived' ? 0.62 : 0.52) : 0.46}
        mode={mapPick ? 'pick' : active ? active.id + (active.state === 'done' || active.state === 'arrived' ? active.state : '') : needMahalla || editMfy ? 'mfy' : 'home'}
        watch={mapPick ? 'pick' : active ? active.state : `${tier}|${line?.id ?? ''}|${whole ? '' : variants.length}|${booked.length}`}
        footer={homeMap ? callBar : !mapPick && active?.state === 'riding' ? <Leave near={endM != null && endM < 600} onDone={finishRide} /> : null}>
        {mapPick ? (
          <div className="flex flex-col gap-3">
            <span>
              <span className="block text-[15px] font-bold text-ink-2">{mapPick.side === 'pickup' ? 'Qayerdan ketasiz?' : 'Qayerga borasiz?'} Xaritani suring</span>
              <span className="block truncate text-xl font-extrabold">{mapPick.name ?? (center?.label ?? '…')}</span>
            </span>
            {toPick && <div className="flex items-center gap-3 rounded-2xl bg-soft px-3.5 py-2.5">
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[26px] leading-none">{price != null ? som(price) : '…'}</b><span className="mt-1.5 block text-[13px] font-semibold text-ink-2">{preview ? `${fmtKm(preview.meters)}, ${fmtMin(preview.seconds)}${least ? '. Eng kam narx' : come ? `. Shundan kelishi ${som(come)}` : ''}${feetSay ? `. Piyoda: ${feetSay}` : ''}` : tooClose || !center ? 'Xaritani boradigan joyingizga suring' : 'Hisoblanmoqda…'}</span></span>
              <button onClick={() => flushSync(() => { setMapPick(null); setSearch('drop'); })} className="flex h-12 flex-none items-center gap-2 rounded-xl border-[1.5px] border-line px-3 text-sm font-extrabold"><Icon name="search" size={18} />{whole ? 'Qidirish' : 'Ro‘yxat'}</button>
            </div>}
            {toPick ? <div className="flex gap-2">
              <button onClick={() => setMapPick(null)} className="h-14 flex-1 rounded-xl2 border-[1.5px] border-line font-extrabold">Orqaga</button>
              <button disabled={price == null || tooClose || status !== 'ulandi'} onClick={callCar} className="h-14 flex-[2] rounded-xl2 bg-brand text-lg font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{status !== 'ulandi' ? 'Internet kutilmoqda…' : 'Taksi chaqirish'}</button>
            </div> : <div className="flex gap-2">
              <button onClick={() => setMapPick(null)} className="h-14 flex-1 rounded-xl2 border-[1.5px] border-line font-extrabold">Bekor</button>
              <button disabled={!center} onClick={() => { if (center) pick(mapPick.side, { ...center, label: mapPick.name ?? center.label }); setMapPick(null); }} className="h-14 flex-[2] rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:opacity-50">Shu joyni tanlash</button>
            </div>}
          </div>
        ) : (needMahalla || editMfy) && !active ? (
          <>
            <MahallaPicker gps={gps.pos} gpsError={gps.error} extra={live.mfyCoords} onPick={(d, m, sure) => {
              live.setProfile({ ...profile, mahalla: m.n, mahallaId: m.id, districtId: d.id });
              if (sure && gps.pos) live.publishMfyCoord(m.id, gps.pos);
              setEditMfy(false);
            }} />
            {/* Shaharda Damas yoki «Birga»ni bosib kelgan: orqaga, butun mashinaga */ !editMfy && svc.free && started.current && <button onClick={goWhole} className="mt-2 h-12 w-full text-[15px] font-bold text-ink-2">Orqaga</button>}
            {editMfy && <button onClick={() => setEditMfy(false)} className="mt-2 h-11 w-full text-sm font-bold text-ink-2">Bekor qilish</button>}
          </>
        ) : active ? (
          <>
            {actives.length > 1 && (
              <div className="mb-3 grid grid-cols-2 gap-1 rounded-[14px] bg-soft p-1">
                {actives.map((a, i) => <button key={a.id} aria-pressed={a.id === active.id} onClick={() => setFocus(a.id)} className={`h-11 rounded-[11px] text-sm font-extrabold ${a.id === active.id ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{i + 1}-mashina, {a.seats} kishi{unread(a.id) && a.id !== active.id ? ' •' : ''}</button>)}
              </div>
            )}
            <Active bonus={pul.bonus} fine={back ? -back[1].n : 0} o={active} onTurn={active.state === 'waiting' && active.dir ? turnAround : null} opposite={active.lineId && active.dir ? carsFor({ vehicle: active.vehicle, lineId: active.lineId, dir: active.dir === 'toCity' ? 'toMahalla' : 'toCity' }, drivers, now, 1).filter((d) => d.dir && d.dir !== active.dir).length : 0} line={showLine} split={plan ? { n: plan.n, rest: active.seats - plan.n, eta: etaSeconds(plan.driver, active.pickup, startOf(showLine, active.dir)) } : null} onSplit={split} walkNow={walkNow && walkNow.id === active.id ? walkNow.w : null} now={now} eta={toGo} lead={active.state === 'taken' && driver?.lead ? etaSeconds(driver, active.pickup, startOf(showLine, active.dir)) : null} rating={live.driverOf(active.assign?.driverId)} stale={!!active.assign && active.state !== 'done' && !driver} unread={unread(active.id)}
            offerDist={active.offer?.to ? (() => { const d = drivers.find((x) => x.id === active.offer!.to); return d ? meters(d, active.pickup) : null; })() : null}
            onCall={() => setCallFor(active.id)} onChat={() => setChat(true)} onCancel={cancel}
            onGo={() => active.assign && live.publishAssign({ ...active.assign, status: 'riding', on: Date.now() })}
            onComing={() => live.publishOrder({ ...strip(active), coming: Date.now() })}
            onRate={(r) => { if (!active.assign) return; live.publishAssign({ ...active.assign, rating: r }); live.rate(active.assign.driverId, active.id, r); }} rated={parts} onNew={closeOrder} />
          </>
        ) : (
          <div className="flex flex-col gap-2.5">
            {booked[0] && (() => { const p = booked[0]; return <button onClick={() => setPlansOpen(true)} className="flex items-center gap-3 rounded-2xl bg-brand-soft px-3.5 py-2.5 text-left"><Icon name="clock" size={20} className="flex-none text-brand-ink" /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{whenText(p.at, now)}, {p.plate}</b><span className="block truncate text-[13px] text-ink-2">{p.note ? `${p.driverName}: ${p.note.text}` : `${p.driverName} sizni oladi`}</span></span><Icon name="next" size={18} className="flex-none text-ink-3" /></button>; })()}
            {expired && <p className="rounded-xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-gold-ink">Uzoq vaqt haydovchi topilmadi, buyurtma yopildi. Qayta chaqirib ko‘ring yoki boshqa mashina turini tanlang.</p>}
            {!whole && line && <div role="radiogroup" aria-label="Qayerga ketasiz" className="grid grid-cols-2 gap-1 rounded-2xl bg-soft p-1">
              {([['toCity', 'Shaharga', 'city'], ['toMahalla', 'Mahallaga', 'village']] as const).map(([d, t, ic]) => <button key={d} role="radio" aria-checked={dir === d} aria-label={`${t} ketaman`} onClick={() => chooseDir(d)} className={`flex h-[52px] items-center justify-center gap-2.5 rounded-xl px-1 text-base font-extrabold ${dir === d ? 'bg-brand text-ink shadow-sm' : 'text-ink-2'}`}><Icon name={ic} size={27} className="flex-none" />{t}</button>)}
            </div>}
            <div className="flex items-center rounded-2xl bg-soft">
              <button onClick={() => (whole ? chooseTo() : openSearch('drop'))} className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 rounded-2xl px-3.5 text-left">
                <SpotBadge k="drop" />
                {guide ? <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13px] font-semibold text-ink-3">Qayerga borasiz?</span><span className="block truncate text-base font-extrabold">O‘zim ko‘rsatib boraman</span></span>
                  : whole && !drop ? <b className="flex-1 text-lg">Qayerga borasiz?</b>
                  : <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13px] font-semibold text-ink-3">Qayerga borasiz?{!drop && wontOk && !whole ? ' Odatdagi joyingiz' : ''}</span><span className={`block font-extrabold ${(dest?.label?.length ?? 0) > 26 ? 'line-clamp-2 text-[15px]' : 'truncate text-base'}`}>{noBreak(dest?.label ?? 'Manzilni tanlang')}</span></span>}
                {!drop && !guide && <Icon name="search" size={20} className="flex-none text-ink-3" />}
              </button>
              {(drop || guide) && <button aria-label="Manzilni olib tashlash" onClick={dropOff} className="flex h-12 w-12 flex-none items-center justify-center text-ink-3"><Icon name="close" size={18} /></button>}
            </div>
            {parked[0] && <button onClick={() => setCarSel(parked[0].id)} className="flex items-center gap-3 rounded-2xl border-2 border-brand px-3 py-2 text-left"><Side v={parked[0].vehicle} c={parked[0].color} w={54} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">Bekatda turibdi, {parked[0].free} joy bo‘sh</b><span className="block text-[13px] text-ink-2">{parked[0].park}. {wayTo(parked[0].id)}</span></span><span className="flex-none text-sm font-extrabold text-brand-ink">Joy olish</span></button>}
            <div role="radiogroup" aria-label="Mashina turi" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
              {tiers.map(({ k, v, w, f, t, cost }) => {
                const on = tier === k, e = nearest(v, w ? CAPACITY.yengil : 1, f);
                return (
                  <button key={k} role="radio" aria-checked={on} onClick={() => { if (on) return; setVehicle(v); setComfort(f); setPicked([]); setSeatsN(w ? CAPACITY.yengil : whole ? 1 : Math.min(seats, v === 'yengil' ? (svc.free ? 3 : CAPACITY.yengil) : CAPACITY.damas)); }}
                    className={`flex min-w-[112px] flex-1 flex-col items-start gap-0.5 rounded-2xl border-2 px-2.5 pb-2 pt-1.5 text-left leading-tight ${on ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                    <span className="flex w-full items-center justify-between gap-1"><Side v={v} w={50} c={w ? 'taksi' : 'oq'} /><span className={`whitespace-nowrap text-[13px] font-extrabold ${e != null ? 'text-brand-ink' : 'text-ink-3'}`}>{e != null ? fmtMin(e).replace('daqiqa', 'daq') : 'yo‘q'}</span></span>
                    <span className="mt-0.5 block text-[14px] font-extrabold">{t}</span>
                    <span className="block whitespace-nowrap text-[13px] font-semibold text-ink-2">{cost || '—'}</span>
                  </button>
                );
              })}
            </div>
            {!whole && line && (
              <div className="overflow-hidden rounded-2xl border-[1.5px] border-line [@media(max-height:699px)]:flex">
                <button onClick={() => setLineSheet(true)} className="flex min-h-[50px] w-full min-w-0 items-center gap-2.5 px-2.5 text-left">
                  <LineNo no={line.no} color={lineColor(line)} />
                  <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-extrabold">{line.name}</span>{variants.length > 1 && <span className="block truncate text-[13px] text-ink-2">Yana {variants.length - 1} ta yo‘nalish bor</span>}</span>
                  <span className="flex flex-none items-center gap-1 text-sm font-extrabold text-brand-ink"><span className="[@media(max-height:699px)]:hidden">Yo‘nalishlar</span><Icon name="next" size={16} className="rotate-90" /></span>
                </button>
                {!(byDoor && dir === 'toCity') && (
                  <button disabled={!ends} onClick={() => setStopSheet(true)} className="flex min-h-[50px] w-full min-w-0 items-center gap-2.5 border-t border-line px-2.5 text-left [@media(max-height:699px)]:border-l [@media(max-height:699px)]:border-t-0">
                    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink [@media(max-height:699px)]:hidden"><Icon name="pin" size={20} /></span>
                    <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-extrabold">{!ends || !walk ? 'Bekat aniqlanmoqda…' : ends.chosen === ROAD ? (walk.m <= AT_ROAD ? 'Yo‘l bo‘yidasiz, shu yerda kuting' : 'Eng yaqin yo‘l bo‘yi') : ends.pickup.label}</span>
                      {walk && <span className="block truncate text-[13px] text-ink-2">{walk.m <= 30 ? 'Shu yerda' : `${fmtKm(walk.m)}, ${Math.max(1, Math.round(walk.sec / 60))} daqiqa piyoda`}{ends?.liked ? ', odatdagi bekatingiz' : ''}</span>}</span>
                    <span className="flex-none text-sm font-extrabold text-brand-ink [@media(max-height:699px)]:hidden">Bekatlar</span>
                  </button>
                )}
              </div>
            )}
            {!whole && line && n == null && (() => {
              const o = variants.map((l) => ({ l, d: carsFor({ vehicle, lineId: l.id, dir, pickup: point ?? undefined }, drivers, now, 1)[0] })).find((x) => x.d && x.l.id !== line.id);
              return o && <button onClick={() => setLineSel(o.l.id)} className="flex min-h-[48px] items-center gap-2.5 rounded-2xl bg-gold-soft px-2.5 py-1.5 text-left"><LineNo no={o.l.no} color={lineColor(o.l)} /><span className="min-w-0 flex-1 text-sm font-bold leading-tight text-gold-ink">{o.l.no}-yo‘nalishda mashina bor{feet[o.l.id] ? `, yo‘liga ${fmtKm(feet[o.l.id])}` : ''}</span><span className="flex-none text-sm font-extrabold text-brand-ink">Tanlash</span></button>;
            })()}
            {!whole && !damas && line && (
              <button role="switch" aria-checked={door} onClick={() => { setDoor(!door); setStopSel(null); }} className={`flex min-h-[52px] items-center gap-3 rounded-2xl border-2 px-3 text-left ${door ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                <Icon name="home" className="flex-none text-brand-ink" />
                <span className="min-w-0 flex-1 leading-tight"><span className="block text-[15px] font-extrabold">{dir === 'toCity' ? 'Kelib, uydan olib ketsin' : 'Uyimgacha olib borsin'}</span><span className="block text-[13px] text-ink-2">{door ? (byDoor ? (byDoor.fee ? `+${som(byDoor.fee)}, yo‘ldan ${fmtKm(byDoor.m)} ichkarida` : 'Yo‘l bo‘yidasiz, qo‘shimcha haq yo‘q') : 'Hisoblanmoqda…') : `Har ${fmtKm(cfg.homeStep)} uchun +${som(cfg.homeFee)}`}</span></span>
                <span className={`flex h-7 w-12 flex-none items-center rounded-full px-0.5 ${door ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-white shadow" /></span>
              </button>
            )}
            {!whole && !line && ready > 0 && cfg.lines.length > 0 && <div className="flex items-center gap-3 rounded-2xl bg-gold-soft px-3 py-2"><p className="min-w-0 flex-1 text-sm font-semibold text-gold-ink">1 km atrofda yo‘nalish yo‘q. Eng yaqinini tanlang{svc.free ? ' yoki «Butun»ni chaqiring' : ''}.</p><button onClick={() => setLineSheet(true)} className="h-11 flex-none rounded-xl bg-brand px-3 text-sm font-extrabold text-ink">Yo‘nalishlar</button></div>}
            {svc.line && !whole && !line && !cfg.lines.length && <p className="rounded-2xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-gold-ink">Admin hali yo‘nalish tuzmagan.{svc.free ? ' Hozircha «Butun» bilan istalgan manzilga ketsa bo‘ladi.' : ''}</p>}
            {surNow(cfg).length > 0 && <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink">{surText(cfg)}</p>}
            <p className="-mt-0.5 text-[13px] font-semibold text-ink-2 [@media(max-height:699px)]:line-clamp-2">
              {guide ? <span>1 km {som(rate.yengilPerKm)}, eng kami {som(withSur(rate.yengilMin, cfg))}{come ? `. Mashina kelishi ${som(come)} hisobga kiradi` : ''}. Yo‘lni haydovchiga o‘zingiz ko‘rsatasiz, haqi safar oxirida yurgan masofaga qarab chiqadi.</span>
                : whole ? <span>{price != null && preview ? `${fmtKm(preview.meters)}, ${fmtMin(preview.seconds)}${least ? '. Eng kam narx' : come ? `. Shundan kelishi ${som(come)}` : ''}. ${feetSay ? `Piyoda: ${feetSay}.` : 'Haydovchi ham shu narxni ko‘radi.'}`
                : comer && comeM != null ? `Mashina sizdan ${fmtKm(comeM)} narida. Kelishi ${som(come)}, qolgani boradigan joyingizga qarab hisoblanadi.${legA ? ` Mashinagacha ${fmtKm(legA.m)} piyoda.` : ''}` : 'Belgini mashina keladigan joyga qo‘ying, keyin boradigan joyni ko‘rsating. Narxi o‘zi chiqadi.'}</span>
                : <span className="[@media(max-height:699px)]:hidden">{preview && effDrop ? `${fmtKm(preview.meters)}, ${fmtMin(preview.seconds)}, naqd.` : 'To‘lov naqd.'}</span>}
              {mul > 1 && (guide || outM > 300) ? ` Shahardan chiqqach 1 km narxi ${String(mul).replace('.', ',')} baravar.` : ''}
              {(whole ? cfg.waitFree : cfg.waitLine) > 0 ? ` Haydovchi sizni kutib qolsa, daqiqasi ${som(whole ? cfg.waitFree : cfg.waitLine)}.` : ''}
              {car?.lead && n != null ? ` Mashina hozir safarda, taxminan ${fmtMin(n)}da keladi.` : ''}
              {!whole && drop && effDrop && meters(drop, effDrop) > 600 ? ` Mashina yo‘nalishidan chiqmaydi: manzilingizga ${fmtKm(meters(drop, effDrop))} qolganda tushasiz.${svc.free ? ' Eshikkacha borish uchun «Butun»ni oling.' : ''}` : ''}
              {!whole && walk && walk.sec > 600 ? (damas ? !birga ? '' : ' Yo‘lgacha uzoq: «Birga»da uydan olib ketishni so‘rasa bo‘ladi.' : ' Yo‘lgacha uzoq: «Kelib, uydan olib ketsin»ni yoqing.') : ''}
              {damas && car?.vehicle === 'yengil' ? ' Hozir Damas yo‘q, shu narxda yengil avto olib ketadi.' : ''}
              {!car && status === 'ulandi' && effPickup && (effDrop || guide) ? (n == null ? (whole && fits('yengil', 1).length ? ` Yaqindagi mashinada faqat ${fits('yengil', 1)[0].free} joy bo‘sh. Hamma joyi bo‘shagan birinchi mashina keladi.` : whole ? ' Hozir bo‘sh taksi yo‘q, birinchi bo‘shaganiga boradi.' : ` ${noCar(dir, opposite)}`) : ` ${seats} kishi sig‘adigan mashina hozir yo‘q.`) : ''}
            </p>
          </div>
        )}
      </Sheet>

      {search && (
        <PlaceSearch addr={whole} spots={mySpots} onNew={whole && search === 'drop' ? (name) => { setCenter(null); setMapPick({ side: 'drop', near: null, name, add: true }); setSearch(null); } : undefined} onGuide={whole && search === 'drop' ? () => { setDrop(null); setGuideOn(true); setSearch(null); } : undefined} title={search === 'pickup' ? 'Qayerdan ketasiz?' : 'Qayerga borasiz?'} from={point ?? gps.pos} gps={gps.pos} home={home} recent={svc.line ? recent : recent.filter((r) => !/bekat/i.test(r.label))} stop={city} extra={live.mfyCoords}
          onPick={(p) => pick(search, p)} onMap={(near, name) => { if (search === 'pickup' && !near) { setSearch(null); flash('Xaritani suring, belgi turgan joydan olib ketadi.'); } else { setCenter(null); setMapPick({ side: search, near, name }); setSearch(null); } }} onClose={() => setSearch(null)} />
      )}
      {lineSheet && (
        <LinePicker title="Yo‘nalishlar" note={(l) => { const d = carsFor({ vehicle, lineId: l.id, dir, pickup: point ?? undefined }, drivers, now, 1).sort((a, b) => eta(a) - eta(b))[0]; return d ? `Mashina ${fmtMin(eta(d))}da, ${d.free} joy bo‘sh` : 'Mashina hozir yo‘q'; }} lines={cfg.lines} at={lineAt} current={line?.id} mfy={inMfy} onPick={(l) => { setLineSel(l.id); setLineSheet(false); }} onClose={() => setLineSheet(false)} />
      )}
      {stopSheet && showLine && (point || active) && <StopSheet line={showLine} dir={active?.dir ?? dir} from={active ? (active.forName ? info?.from : gps.pos ?? info?.from) ?? active.pickup : point!} pickup={active?.pickup ?? ends?.pickup} habits={habits} onPick={chooseStop} onClose={() => setStopSheet(false)} />}
      {callPeer && <CallSheet peer={callPeer} c={contacts} onClose={() => setCallFor(null)} />}
      <CallScreen c={contacts} />
      {plansOpen && <PassengerPlans dir0={dir} rides={mineAt || !ridesOn ? null : ridesNow.some((p) => p.vehicle === vehicle) ? vehicle : ridesNow[0].vehicle} onCall={(p) => { setPlansOpen(false); setCallFor(`p${p.id}${profile.id}`); }} habits={habits} onLearn={learnStop} me={profile} point={point} gps={gps.pos} inCity={inCity} village={village} line={line} vehicle={vehicle} start={startPlan} onClose={() => { setPlansOpen(false); setStartPlan(null); }} />}
      {rateOpen && active?.assign && <RateSheet parts={partsOf(active.assign.vehicle, active.comfort)} value={parts} onClose={() => setRateOpen(false)} onSave={(p) => { const a = active.assign!, r = average(p); live.publishAssign({ ...a, rating: r }); live.rate(a.driverId, active.id, r, p); flash('Rahmat! Bahoyingiz haydovchiga qo‘shildi.'); }} />}
      {dropAsk && active && !rateOpen && <DropAsk line={dropAsk} car={driver ?? null} near={village ?? active.drop} onSkip={() => setAskDrop('?' + active.id)} onPick={(p) => { live.publishOrder({ ...strip(active), drop: p }); setDrops((x) => { const n = { ...x, [`${dropAsk.id}|toMahalla`]: p }; kv.set(DROPS, JSON.stringify(n)); return n; }); setAskDrop(null); flash(`Tushadigan bekatingiz: ${p.label}`); }} />}
      {about && <AboutSheet page={about} setPage={setAbout} driver={false} />}
      <GameLayer role="p" trips={history.map((h) => h.ts)} flash={flash} opened={gameOpen} onAir={onAir} free={homeMap && !anyOverlay} onOpen={() => setGameOpen(true)} onClose={() => setGameOpen(false)} onPhone={() => nav('/kirish/passenger')} />
      {inviteOpen && <InviteSheet me={profile.id} phone={profile.phone ?? ''} onClose={() => setInviteOpen(false)} />}
      {cashOpen && !inviteOpen && <CashbackSheet me={profile.id} onInvite={() => setInviteOpen(true)} onClose={() => setCashOpen(false)} />}
      {cashAsk && <CashAsk o={cashAsk} have={cashback(wallet)} onNo={() => { setCashNo(cashAsk.id); kv.set('ug-cash-no', cashAsk.id); }} onYes={() => {
        const ts = Date.now();
        live.pay(profile.id, [`s${cashAsk.id}`, { n: -cashAsk.price, k: 'spend', ts }]);
        live.pay(cashAsk.assign!.driverId, [`c${cashAsk.id}`, { n: cashAsk.price, k: 'cash', ts }]);
        live.publishOrder({ ...strip(cashAsk), cash: ts });
        say('cashpaid'); flash('Yo‘l haqi cashbackdan to‘landi. Haydovchiga aytildi.');
      }} />}
      {whoSheet && (
        <Overlay title="Boshqa odamga taksi" onClose={() => setWhoSheet(false)} footer={<div className="flex flex-col gap-2">
          <button onClick={takeWho} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink">Davom etish</button>
          {who && <button onClick={() => { setWho(''); setWhoPhone(''); setPickup(null); setJump(jump + 1); setWhoSheet(false); }} className="h-12 w-full rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold">Yo‘q, o‘zim ketaman</button>}
        </div>}>
          <div className="flex flex-col gap-3">
            <p className="text-[15px] text-ink-2">Mashina siz yozgan odamni olib ketadi. Haydovchi uning ismini ko‘radi va unga qo‘ng‘iroq qila oladi.</p>
            <label className="flex flex-col gap-1.5"><span className="text-[15px] font-bold">Kim ketadi?</span>
              <input value={whoTry.n} maxLength={40} onChange={(e) => setWhoTry({ ...whoTry, n: e.target.value, bad: '' })} placeholder="Ismi, masalan: Karim aka" className="h-14 rounded-2xl border-2 border-line px-4 text-base font-semibold outline-none focus:border-brand" /></label>
            <label className="flex flex-col gap-1.5"><span className="text-[15px] font-bold">Uning telefoni</span>
              <input type="tel" inputMode="tel" value={whoTry.p} onChange={(e) => setWhoTry({ ...whoTry, p: e.target.value, bad: '' })} placeholder="90 123 45 67" className="h-14 rounded-2xl border-2 border-line px-4 text-base font-semibold outline-none focus:border-brand" /></label>
            {whoTry.bad && <p role="alert" className="text-sm font-semibold text-red-700">{whoTry.bad}</p>}
          </div>
        </Overlay>
      )}
      {warn && gps.pos && pickup && (
        <div className="absolute inset-0 z-[900] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setWarn(false)}>
          <div role="alertdialog" aria-label="Siz boshqa joydasiz" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-[480px] flex-col gap-3 rounded-t-[26px] bg-white p-5 sm:rounded-[26px]">
            <h2 className="text-xl font-extrabold">Siz hozir u yerda emassiz</h2>
            <p className="text-[15px] text-ink-2">Belgi sizdan {fmtKm(meters(pickup, gps.pos))} narida turibdi. Mashina borganda sizni topa olmaydi. {inCity ? 'Shahardan mahallaga ketish uchun shaharga borganingizda chaqiring.' : 'Mashinani o‘sha yerga borganingizda chaqiring.'}</p>
            <button onClick={() => { setPickup(null); setDrop(null); if (gps.pos) keepLine(gps.pos); setJump(jump + 1); setWarn(false); }} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink">Turgan joyimdan ketaman</button>
            {svc.line && <button onClick={() => { setWarn(false); setPlansOpen(true); }} className="h-12 rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold">Keyinga band qilish</button>}
            <button onClick={() => { setWarn(false); openWho(); }} className="h-12 rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold">Boshqa odam ketadi</button>
          </div>
        </div>
      )}
      {seatSheet && (
        <Overlay title="Qayerda o‘tirasiz?" onClose={() => setSeatSheet(false)} footer={(
          <div className="flex items-center gap-3">
            <Stepper label="Necha kishi" value={seats} min={!damas && !birga ? CAPACITY.yengil : 1} max={CAPACITY[vehicle]} onChange={setSeats} />
            <button onClick={() => setSeatSheet(false)} className="h-14 min-w-0 flex-1 rounded-xl2 bg-brand px-2 text-base font-extrabold text-ink">Tayyor{!whole && line ? `, ${som(damasPrice(seats, one))}` : ''}</button>
          </div>
        )}>
          <p className="mb-3 text-center text-[15px] text-ink-2">{car ? `Eng yaqin mashina: ${car.plate}. Bo‘sh joylarni bosing.` : fits(vehicle, 1).length ? `${seats} kishi sig‘adigan mashina hozir yo‘q. Joylarni oldindan belgilab qo‘ying.` : 'Hozir mashina yo‘q. Joylarni oldindan belgilab qo‘ying.'}</p>
          <SeatLegend mine="Sizniki" />
          <div className="mt-3"><SeatMap vehicle={vehicle} color={car?.color} capacity={carCap} taken={car?.taken ?? []} mine={mySeats} onTap={tapSeat} /></div>
          {!damas && svc.free && <p className={`mt-3 rounded-xl px-3 py-2.5 text-center text-sm font-semibold ${whole ? 'bg-brand-soft text-brand-ink' : 'bg-gold-soft text-gold-ink'}`}>{whole ? 'Hamma joy sizniki: xohlagan manzilingizga ketasiz.' : 'Hamma joyni olsangiz, xohlagan manzilingizga ketasiz. Aks holda mashina shahar bekatigacha boradi.'}</p>}
        </Overlay>
      )}
      {chat && active && <Chat orderId={active.id} me={profile.id} role="passenger" title={active.assign?.driverName ?? 'Haydovchi'} onClose={() => setChat(false)} />}
      {carOpen && (
        <div className="absolute inset-0 z-[900] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setCarSel(null)}>
          <div role="dialog" aria-label="Bekatda turgan mashina" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-[480px] flex-col gap-3 rounded-t-[26px] bg-white p-5 sm:rounded-[26px]">
            <div className="flex items-center gap-3"><Side v={carOpen.vehicle} c={carOpen.color} w={76} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-xl tracking-wide">{carOpen.plate}</b><span className="block truncate text-[15px] text-ink-2">{carOpen.name}{live.driverOf(carOpen.id) ? `, ${stars(live.driverOf(carOpen.id))}` : ''}</span></span><b className="flex-none text-base text-brand-ink">{carOpen.free} joy</b></div>
            <p className="rounded-2xl bg-brand-soft p-3.5 text-[15px] font-bold leading-snug text-brand-ink">Mashina {carOpen.park}da turibdi. {wayTo(carOpen.id)}. Bekatga o‘zingiz borasiz.{carTap?.id !== carOpen.id ? ' Navbatda birinchi turgani shu.' : ''}</p>
            {carOpen.free > 0 && <div className="flex items-center justify-between"><span className="text-base font-bold">Necha kishi?</span><Stepper label="Necha kishi" value={Math.min(seats, carOpen.free)} min={1} max={carOpen.vehicle === 'yengil' && svc.free ? Math.min(3, carOpen.free) : carOpen.free} onChange={setSeats} /></div>}
            <button disabled={!carOpen.free || asking || status !== 'ulandi'} onClick={() => callParked(carOpen)} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:opacity-40">{!carOpen.free ? 'Joy qolmadi' : `Joy buyurtma qilish, ${som(Math.min(seats, carOpen.free) * seatPrice(cfg, carOpen.vehicle, cfg.lines.find((l) => l.id === carOpen.lineId)))}`}</button>
            <button onClick={() => setCarSel(null)} className="h-11 text-[15px] font-extrabold text-ink-2">Yopish</button>
          </div>
        </div>
      )}
      {trips && <Trips onOpen={setRide} now={now} rows={history.map((h) => ({ id: h.id, ts: h.ts, price: h.price, t: `${h.from} → ${h.to}`, s: [h.vehicle === 'damas' ? (svc.line ? 'Damas' : '') : 'Yengil avto', h.driver].filter(Boolean).join(', ') }))} onClose={() => setTrips(false)} />}
      {ride && history.some((h) => h.id === ride) && <div className="absolute inset-0 z-[910]"><RideDetail r={history.find((h) => h.id === ride)!} onClose={() => setRide(null)} /></div>}
      {news && (
        <div className="absolute inset-0 z-[945] flex items-center justify-center bg-black/50 p-5">
          <div role="alertdialog" aria-label={news.t} className="flex w-full max-w-[420px] flex-col items-center gap-3 rounded-[26px] bg-white p-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-ink"><Icon name={news.k ? 'pin' : 'check'} size={30} /></span>
            <h2 className="text-xl font-extrabold leading-tight">{news.t}</h2><p className="text-base leading-snug text-ink-2">{news.s}</p>
            {news.plan && <button onClick={() => { setStartPlan(news.plan!); setNews(null); setPlansOpen(true); }} className="mt-2 h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink">Joy band qilish</button>}
            <button onClick={() => setNews(null)} className={news.plan ? 'h-11 w-full text-[15px] font-extrabold text-ink-2' : 'mt-2 h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink'}>{news.plan ? 'Kerak emas' : 'Tushunarli'}</button>
          </div>
        </div>
      )}
      {menu && (
        <Overlay title={profile.name} onClose={() => setMenu(false)}>
          <div className="flex flex-col gap-3">
            <button disabled={!!active} onClick={() => nav('/kirish/passenger')} className="flex items-center gap-3 rounded-2xl bg-bg p-4 text-left disabled:opacity-60">
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-brand text-ink"><Icon name="user" size={24} /></span>
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{profile.phone ? showPhone(profile.phone) : 'Telefon kiritilmagan'}</b><span className="text-[13px] text-ink-2">{live.ratingOf(profile.id) ? `Haydovchilar bahosi: ${stars(live.ratingOf(profile.id))}` : 'Ism va telefon'}</span></span>
              <span className="flex-none text-sm font-extrabold text-brand-ink">O‘zgartirish</span>
            </button>
            <div className="flex flex-col">
              <Row icon="history" t="Safarlarim" s="Bugungi, haftalik, oylik, yillik" onClick={() => { setMenu(false); setTrips(true); }} />
              {cashSeen(pul, cashback(wallet)) && <Row icon="coins" t="Cashback" s="Yig‘ilgani va tarixi" v={som(cashback(wallet))} onClick={() => { setMenu(false); setCashOpen(true); }} />}
              {gameOn && <Row icon="gift" t="Yutuqli o‘yin" s={titleOf(cfg.game!)} onClick={() => { setMenu(false); setGameOpen(true); }} />}
            </div>
            <div><SectionLabel>MANZILLARIM</SectionLabel><div className="flex flex-col">
              <Row icon="pin" t="Mahallam" s={[profile.mahalla ?? 'Tanlanmagan', districtName(profile.districtId)].filter(Boolean).join(', ')} off={!!active} onClick={() => { setMenu(false); setEditMfy(true); }} />
              <Row icon="home" t="Uyim" s={home ? home.label.replace(/^Uy: /, '') : 'Kiritilmagan'} open={homeEdit} onClick={() => setHomeEdit(!homeEdit)} />
              {homeEdit && <div className="flex flex-wrap gap-2 py-3">
                {gps.pos && <button onClick={() => { saveHome(gps.pos!); flash('Uy manzili saqlandi.'); setMenu(false); }} className="h-11 rounded-xl bg-brand-soft px-4 text-sm font-extrabold text-brand-ink">Hozir turgan joyim uyim</button>}
                {pickup && <button onClick={() => { saveHome(pickup); flash('Uy manzili saqlandi.'); setMenu(false); }} className="h-11 rounded-xl bg-brand-soft px-4 text-sm font-extrabold text-brand-ink">Xaritadagi belgi uyim</button>}
                {home && <button onClick={() => { setHome(null); kv.set(HOME, null); }} className="h-11 rounded-xl px-3 text-sm font-bold text-red-700">O‘chirish</button>}
                {!gps.pos && !pickup && !home && <p className="text-[15px] text-ink-2">Avval xaritada uyingizni belgilang, keyin shu yerga qayting.</p>}
              </div>}
            </div></div>
            <Prefs />
            <InviteRow onClick={() => { setMenu(false); setInviteOpen(true); }} />
            <div className="flex flex-col">
              <Row icon="help" t="Yordam markazi" s="Savol yoki muammo bo‘lsa" onClick={() => { setMenu(false); setAbout('help'); }} />
              <Row icon="info" t="Ilova haqida" s="Yangiliklar, qo‘llanma, maxfiylik" onClick={() => { setMenu(false); setAbout('about'); }} />
            </div>
            {active ? <p className="mt-4 text-sm text-ink-3">Hisobdan chiqish uchun avval buyurtmani yakunlang yoki bekor qiling.</p>
              : <div className="mt-4"><ConfirmButton confirmText="Ha, chiqaman" onConfirm={() => { live.setProfile(null); nav('/', { replace: true }); }} className="h-12 w-full rounded-xl border-[1.5px] border-line text-sm font-extrabold">Hisobdan chiqish</ConfirmButton></div>}
            <p className="text-center text-[13px] text-ink-3">Versiya {VERSION}</p>
          </div>
        </Overlay>
      )}
    </div>
  );
}

const only = (p: LatLng): LatLng => ({ lat: p.lat, lng: p.lng });
/** Mashina to'xtaydigan ko'chadan uzoqroq bo'lsa, asl joy ham yoziladi */
const footOf = (a: LatLng, sa: LatLng | null, b: LatLng, sb: LatLng | null): OrderView['onFoot'] => {
  const from = sa && meters(sa, a) > ON_FOOT ? only(a) : undefined, to = sb && meters(sb, b) > ON_FOOT ? only(b) : undefined;
  return from || to ? { from, to } : undefined;
};
/** Piyoda qismi: joydan mashina to'xtaydigan ko'chagacha */
function useLeg(from: LatLng | null, stop: LatLng | null): { points: LatLng[]; m: number } | null {
  const k = from && stop ? [from.lat, from.lng, stop.lat, stop.lng].map((n) => n.toFixed(5)).join() : '';
  const [leg, setLeg] = useState<{ k: string; points: LatLng[]; m: number } | null>(null);
  useEffect(() => {
    if (!from || !stop) return;
    let off = false;
    footLeg(from, stop).then((l) => !off && setLeg(l && { k, ...l }));
    return () => { off = true; };
  }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  return leg && leg.k === k ? leg : null;
}
const clean = (p: Place): Place => ({ lat: p.lat, lng: p.lng, label: /^Uy/.test(p.label) ? describe(p) : p.label });
const zoomFor = (m: number) => Math.max(12.5, Math.min(16, Math.log2((58_600 * Math.min(130, window.innerWidth * 0.33)) / Math.max(m, 50))));
const strip = ({ state: _s, assign: _a, offer: _o, declined: _d, expired: _e, run: _r, waitSec: _w, waitFee: _f, waiting: _g, price: _p, base, ...o }: OrderView) => ({ ...o, price: base });

const Side = ({ v, w, c }: { v: VehicleType; w: number; c?: string }) => <span className="block" style={{ width: w, height: w * 0.577 }} dangerouslySetInnerHTML={{ __html: sideView(v, c) }} />;

/** Tugmadagi kichik chizma: qaysi joylar olingani bir qarashda ko'rinadi. */
function MiniSeats({ v, cap, mine, taken }: { v: VehicleType; cap: number; mine: number[]; taken: number[] }) {
  const rows = v === 'damas' ? [[0, 1], [2, 3, 4], [5, 6]] : [[0, 1], [2, 3, 4]];
  return (
    <span aria-hidden="true" className="flex h-11 w-8 flex-col items-center justify-center gap-[3px] rounded-lg bg-soft">
      {rows.map((r, i) => <span key={i} className="flex gap-[2px]">{r.map((n) => <span key={n} className={`h-[7px] w-[7px] rounded-[2px] ${n === 0 ? 'bg-navy' : mine.includes(n) ? 'bg-brand' : taken.includes(n) || n > cap ? 'bg-mute' : 'border border-brand bg-white'}`} />)}</span>)}
    </span>
  );
}

/** Safar oxiri: manzilga yaqinlashganda bitta bosish yetadi, uzoqda tasodifan bosilmasligi uchun so'raladi */
function Leave({ near, onDone }: { near: boolean; onDone: () => void }) {
  const [close, setClose] = useState(near);
  useEffect(() => { if (near) setClose(true); }, [near]); // bir marta yaqinlashgach tugma almashib turmaydi
  return close ? <button onClick={onDone} className="h-[58px] w-full rounded-xl2 bg-brand text-lg font-extrabold text-ink">Yetib keldim, tushdim</button>
    : <ConfirmButton confirmText="Ha, tushdim" onConfirm={onDone} className="h-[52px] w-full rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold">Yetib keldim, tushdim</ConfirmButton>;
}

/** Mashina yo'q bo'lsa, sababi bilan aytiladi */
const noCar = (dir: Direction, other: number) => `${dir === 'toCity' ? 'Shaharga' : 'Mahallaga'} ketayotgan bo‘sh mashina hozir yo‘q.${other ? ` ${dir === 'toCity' ? 'Mahallaga' : 'Shaharga'} ketayotgan ${other} ta bor.` : ''} Chiqishi bilan buyurtma unga boradi.`;
function Active({ bonus, fine, onTurn, opposite, o, line, split, onSplit, walkNow, now, eta, lead, rating, stale, unread, offerDist, onComing, onCall, onChat, onCancel, onGo, onRate, rated, onNew }: {
  rated?: Star['p'];
  /** Shu safar uchun beriladigan va bekor qilsa qaytariladigan cashback */
  bonus: number; fine: number;
  onTurn: (() => void) | null; opposite: number;
  onComing: () => void;
  o: OrderView; line: Line | null; split: { n: number; rest: number; eta: number } | null; onSplit: () => void; walkNow: { m: number; sec: number } | null; now: number; eta: RouteResult | null; lead: number | null; rating: { avg: number } | null; stale: boolean; unread: number; offerDist: number | null;
  onCall: () => void; onChat: () => void; onCancel: () => void; onGo: () => void; onRate: (r: number) => void; onNew: () => void;
}) {
  const wait = Math.max(0, Math.floor((now - o.ts) / 1000));
  const left = walkNow ?? (o.walk && { m: o.walk.m, sec: Math.max(60, o.walk.sec - (now - o.ts) / 1000) });
  const there = !left || left.m <= 80; // bekatga yetib borgan
  const T: Record<string, [string, string]> = {
    waiting: ['Haydovchi qidirilmoqda', o.want && o.offer?.to === o.want ? `${o.pickup.label}da turgan haydovchi javobini kutyapmiz.` : offerDist != null ? `${fmtKm(offerDist)} naridagi haydovchi javobini kutyapmiz.` : o.declined.length ? 'Haydovchilar hozircha olmadi. Birozdan keyin yana so‘raymiz.' : o.dir ? noCar(o.dir, opposite) : 'Hozir bo‘sh haydovchi yo‘q. Chiqishi bilan buyurtma unga boradi.'],
    taken: lead ? [`Taxminan ${fmtMin(lead)}da keladi`, 'Haydovchi hozir oldingi safarini tugatyapti, keyin sizni oladi.'] : [eta ? `${fmtMin(eta.seconds)}da yetib keladi` : 'Haydovchi yo‘lda', eta ? `Sizgacha ${fmtKm(eta.meters)} qoldi.` : 'Haydovchi sizga kelyapti.'],
    arrived: !o.assign?.park ? ['Haydovchi yetib keldi', 'Raqamini tekshirib o‘tiring, keyin «Ketdik»ni bosing.']
      : there ? ['Mashina shu bekatda', 'Raqamini tekshirib o‘tiring, keyin «Ketdik»ni bosing.']
      : ['Siz bekatga borishingiz kerak', `Mashina ${o.pickup.label}da kutyapti${left ? `: ${fmtKm(left.m)}, ${Math.max(1, Math.round(left.sec / 60))} daqiqa piyoda` : ''}.`],
    riding: o.meter ? ['Yo‘ldasiz', `Haydovchiga yo‘lni o‘zingiz ko‘rsating. ${fmtKm(o.run)} yurildi.`] : [eta ? `${fmtMin(eta.seconds)}da yetasiz` : 'Yo‘ldasiz', eta ? `${fmtKm(eta.meters)} qoldi. ${o.drop.label}` : o.drop.label],
    done: ['Yetib keldingiz', o.cash ? 'Yo‘l haqi cashbackdan to‘langan.' : 'Haydovchiga naqd to‘lang.'],
  };
  const [t, d] = T[o.state] ?? ['', ''];
  const step = ['waiting', 'taken', 'arrived', 'riding', 'done'].indexOf(o.state);
  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="flex items-baseline justify-between gap-3"><h2 className={`text-[22px] font-extrabold leading-tight ${o.state === 'arrived' ? 'text-brand-ink' : ''}`} role="status">{t}</h2>
          {o.state === 'waiting' && <span className="text-base font-bold tabular-nums text-ink-3">{Math.floor(wait / 60)}:{String(wait % 60).padStart(2, '0')}</span>}</div>
        <p className="mt-1 text-[15px] text-ink-2">{stale ? 'Haydovchi bilan aloqa vaqtincha uzildi. U ulanishi bilan xaritada ko‘rinadi.' : split ? 'Hammangiz sig‘adigan mashina kutilmoqda.' : d}</p>
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 rounded-full ${i < step ? 'bg-brand' : i === step ? 'animate-pulse bg-brand' : 'bg-hair'}`} />)}</div>
      {/* Yo'lga chiqqach mashina raqami, qo'ng'iroq va xat kerak emas: safardan keyin «Safarlar»da turadi */}
      {o.assign && (o.state === 'riding' || o.state === 'done') ? null : o.assign ? (
        <div className="flex items-center gap-3 rounded-2xl bg-bg p-3">
          <span className="flex-none" aria-hidden="true"><Side v={o.assign.vehicle} c={o.assign.color} w={62} /></span>
          <span className="flex min-w-0 flex-1 flex-col"><span className="text-lg font-extrabold leading-tight tracking-wide">{o.assign.plate}</span><span className="truncate text-sm text-ink-2">{colorName(o.assign.vehicle, o.assign.color) ? `${colorName(o.assign.vehicle, o.assign.color)} ${o.assign.vehicle === 'damas' ? 'Damas' : shortModel(o.assign.model) || 'avto'}, ` : ''}{o.assign.driverName}{rating ? `, ${stars(rating)}` : ''}</span></span>
          <CallButton onClick={onCall} />
          <ChatButton n={unread} onClick={onChat} className="bg-white" />
        </div>
      ) : (
        <p className="text-sm font-semibold text-ink-2">{line ? `${lineTitle(line)}. ` : ''}{o.pickup.label} → {o.meter ? 'O‘zim ko‘rsatib boraman' : o.drop.label}</p>
      )}
      {o.waiting && <div role="status" className="flex items-center gap-3 rounded-2xl bg-gold-soft px-3.5 py-3 text-gold-ink"><Icon name="clock" size={22} className="flex-none" /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[16px]">Haydovchi sizni kutyapti</b><span className="block text-[14px]">{Math.floor(o.waitSec / 60)} daqiqa bo‘ldi, daqiqasi {som(o.wr ?? 0)}</span></span><b className="flex-none text-lg">+{som(o.waitFee)}</b></div>}
      {o.dir && o.state !== 'done' && o.state !== 'riding' && (
        <div className="flex items-center gap-3 rounded-2xl bg-brand-soft py-2 pl-3.5 pr-2">
          <b className="min-w-0 flex-1 text-[17px] text-brand-ink">Siz {whereText(o.dir, goesTo(line, o.dir, o.drop))} ketyapsiz</b>
          {onTurn && <button onClick={onTurn} className="h-11 flex-none rounded-xl bg-white px-3 text-sm font-extrabold">Almashtirish</button>}
        </div>
      )}
      {split && (
        <div className="flex flex-col gap-2.5 rounded-2xl bg-gold-soft p-3.5">
          <p className="text-[15px] font-bold text-gold-ink">{o.seats} kishi birga sig‘adigan mashina hozir yo‘q. {split.n} ta joyi bor mashina {fmtMin(split.eta)} narida. {split.n} kishi shunda ketsin, qolgan {split.rest} kishiga boshqa mashina qidiramizmi?</p>
          <button onClick={onSplit} className="h-12 rounded-xl bg-brand text-[15px] font-extrabold text-ink">Ha, {split.n} va {split.rest} kishiga bo‘lish</button>
          <p className="text-[13px] text-gold-ink">Bosmasangiz, hammangiz sig‘adigan mashinani kutamiz.</p>
        </div>
      )}
      {o.state !== 'done' && <div className="flex justify-between text-[15px]"><span className="text-ink-2">{o.seats} kishi{(o.assign?.seatIds ?? o.seatIds)?.length ? `, ${(o.assign?.seatIds ?? o.seatIds)!.join(', ')}-joy` : ''}, {o.cash ? 'cashbackdan to‘landi' : 'naqd'}</span><b>{som(o.price)}{o.meter && o.state !== 'riding' ? ' dan' : ''}</b></div>}
      {o.state !== 'done' && o.meter && <p className="-mt-1 text-[13px] text-ink-2">1 km {som(o.meter.km)}. Haqi yurgan masofaga qarab safar oxirida chiqadi.</p>}
      {o.state !== 'done' && !o.waiting && o.waitFee > 0 && <p className="-mt-1 text-[13px] text-ink-2">Shundan {som(o.waitFee)} kutish uchun, {Math.floor(o.waitSec / 60)} daqiqa.</p>}
      {o.state === 'arrived' && !o.assign?.park && !o.waiting && !!o.wr && <p className="-mt-1 text-[13px] text-ink-2">Haydovchi kutishni yoqsa, har daqiqasi {som(o.wr)}.</p>}
      {(o.state === 'taken' || o.state === 'arrived') && <div className={o.state === 'taken' ? 'grid grid-cols-2 gap-2' : 'grid'}>{o.state === 'taken' && <WaitAsk orderId={o.id} me={o.pid} />}{!o.assign?.park && (o.coming ? <p role="status" className="flex h-14 items-center justify-center gap-2 rounded-xl bg-brand-soft text-[15px] font-extrabold text-brand-ink"><Icon name="check" size={18} />Hozir chiqasiz</p>
        : <button onClick={onComing} className="flex h-14 items-center justify-center gap-2 rounded-xl2 border-2 border-brand text-base font-extrabold"><Icon name="walk" size={20} />Hozir chiqaman</button>)}</div>}
      {o.state === 'arrived' && (!o.assign?.park || there) && <button onClick={onGo} className="h-[58px] rounded-xl2 bg-brand text-lg font-extrabold text-ink">Ketdik</button>}
      {(o.door || o.come) && o.state !== 'done' && <p className="-mt-1 text-[13px] text-ink-2">{o.door ? `Shundan ${som(o.door.fee)} ${o.dir === 'toMahalla' ? 'uyingizgacha olib borgani' : 'uydan olib ketgani'} uchun.` : `Shundan ${som(o.come!)} mashina kelishi uchun.`}</p>}
      {o.state === 'done' && (
        <>
          <div className="rounded-2xl bg-brand-soft py-4 text-center text-brand-ink"><span className="block text-[15px] font-bold">{o.cash ? 'Cashbackdan to‘landi' : 'To‘laysiz'}</span><b className="block text-[42px] leading-tight">{som(o.price)}</b>{(o.meter || o.waitFee > 0) && <span className="block text-[15px]">{[o.meter && `${fmtKm(o.run)} yurildi`, o.waitFee > 0 && `kutish ${Math.floor(o.waitSec / 60)} daqiqa, ${som(o.waitFee)}`].filter(Boolean).join(', ')}</span>}{bonus > 0 && <span className="block text-[15px] font-bold">+{som(bonus)} cashback qo‘shildi</span>}</div>
          <div className="flex items-center justify-between rounded-2xl bg-bg px-3 py-2">
            <span className="text-[15px] font-bold">{o.assign?.rating ? 'Rahmat!' : 'Haydovchini baholang'}</span>
            {rated ? <b className="py-2 text-lg text-brand-ink">★ {average(rated).toFixed(1).replace('.', ',')}</b> : <Stars value={o.assign?.rating} onPick={onRate} />}
          </div>
          <button onClick={onNew} className="h-[58px] rounded-xl2 bg-brand text-base font-extrabold text-ink">Tayyor</button>
        </>
      )}
      {(o.state === 'waiting' || o.state === 'taken' || o.state === 'arrived') && <ConfirmButton confirmText={fine ? `Ha, ${som(fine)} cashback ayirilsin` : 'Ha, bekor qilinsin'} onConfirm={onCancel} className="h-12 w-full rounded-xl border-[1.5px] border-red-700/40 bg-white text-[15px] font-extrabold text-red-700">Buyurtmani bekor qilish</ConfirmButton>}
    </div>
  );
}
