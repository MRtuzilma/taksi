// YO'LOVCHI: qayerdan → qayerga, o'rin tanlash, chaqirish, haydovchini kuzatish, yozishma, "Ketdik", baholash.
// Damas va yengil avto («Birga») admin belgilagan raqamli yo'nalishda yuradi. Yengil avtoning hamma joyi olinsa,
// yo'lovchi xohlagan manziliga ketadi. Sig'adigan mashina bo'lmasa, guruhni ikki mashinaga bo'lish taklif qilinadi.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CallButton, CallScreen, CallSheet, useContacts, type Peer } from '../components/Call';
import { Chat, ChatButton, MsgPop, WaitAsk, useUnread } from '../components/Chat';
import { LiveMap, type Mark, type NetLine } from '../components/LiveMap';
import { MahallaPicker } from '../components/MahallaPicker';
import { colorName, sideView } from '../components/cars';
import { LineNo, LinePicker } from '../components/LinePicker';
import { SeatLegend, SeatMap } from '../components/SeatMap';
import { PlaceSearch } from '../components/PlaceSearch';
import { ConfirmButton, Icon, NightButton, Overlay, Prefs, Sheet, Stars, Stepper, stars, useBack } from '../components/ui';
import { CAPACITY, OFFER_SECONDS } from '../live/config';
import { ADV0, carsFor, carsOn, comeFee, damasPrice, doorFee, tierCfg, wholePrice, etaSeconds, giveSeats, isLive, nextOfferTarget, seatPrice, splitPlan } from '../live/dispatch';
import { advanceAlong, fmtKm, fmtMin, meters, route, som, type RouteResult } from '../live/geo';
import { LINES_MAX, REACH, boardStops, dirFor, passedBy, lineColor, lineDistance, linePath, lineTitle, linesHere, linesNear, routeAlong, wayOf } from '../live/lines';
import { planSeats, usual, whenText } from '../live/plans';
import { CITY_NEAR, ROAD, alightStop, boardOptions, habitKey, learn, rideEnds, stepOf, stopKey, turnTo, type Ends, type Habits, type Option, type Step } from '../live/ride';
import { StopSheet } from '../components/Stops';
import { PHRASES, nearStage, say, warmVoice, type Phrase } from '../live/voice';
import { surNow, surText, withSur } from '../live/market';
import { shortModel } from '../live/models';
import { AT_ROAD, onPath, pathLength, walkToPath, walkToStops, type WalkResult } from '../live/walk';
import { DropAsk } from '../components/DropAsk';
import { RateSheet, average, partsOf } from '../components/Rate';
import { RideDetail, type Past } from '../components/Lost';
import { PassengerPlans } from '../components/Plans';
import { Trips } from '../components/Trips';
import { VERSION } from '../live/version';
import { alertBeep, useAwake, useGps } from '../live/location';
import { cleanPhone, showPhone, seal } from '../live/contact';
import { newId, readJson, useLive } from '../live/LiveStore';
import { DISTRICTS, describe, districtName, mahallaCoord } from '../live/mahallas';
import { inUrganch } from '../live/places';
import { useLook, setLook } from '../live/look';
import { Big, Cap, Choice, Dock, Gap, Off, Plate, Pop, Row, Small } from './YangiOyna';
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
  const { profile, drivers, orders, cfg, now, status, kv } = live;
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
  const [warn, setWarn] = useState(false);
  const [door, setDoor] = useState(false); // «Birga»: uydan olib ketsin
  const [comeM, setComeM] = useState<number | null>(null); // butun mashina: eng yaqin mashina yo'l bo'ylab necha metr narida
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
  const [search, setSearch] = useState<Side | null>(null);
  const [mapPick, setMapPick] = useState<{ side: Side; near: LatLng | null; name?: string } | null>(null);
  const [center, setCenter] = useState<Place | null>(null);
  const [menu, setMenu] = useState(false);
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

  useEffect(() => { if (!profile || profile.role !== 'passenger') nav('/', { replace: true }); }, [profile, nav]);
  // Guruh ikki mashinaga bo'linsa, buyurtma ham ikkita bo'ladi
  const mine = myIds.map((id) => orders.find((o) => o.id === id)).filter((o): o is OrderView => !!o);
  const actives = mine.filter((o) => o.state !== 'cancelled');
  const active = actives.find((o) => o.id === focus) ?? actives.find((o) => o.state !== 'done') ?? actives[0] ?? null;
  const needMahalla = !!profile && !profile.mahalla;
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
  // YANGI KO'RINISH: katta doirali oyna. Keng ekranda (kompyuter) va menyuda «Oldingi» tanlansa — avvalgisi
  const { fresh: freshOn } = useLook();
  const [narrow, setNarrow] = useState(() => innerWidth < 900);
  useEffect(() => { const f = () => setNarrow(innerWidth < 900); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const [pop, setPop] = useState<'car' | 'dest' | null>(null);
  const [viewTold, setViewTold] = useState(() => !!kv.get('ug-view-told'));
  const seenNew = () => { setViewTold(true); kv.set('ug-view-told', '1'); };
  const anyOverlay = !!(pop || search || mapPick || menu || trips || carSel || rateOpen || (chat && active) || editMfy || seatSheet || lineSheet || whoSheet || warn || plansOpen || stopSheet || callPeer);
  useBack(anyOverlay, () => { setPop(null); setSearch(null); setMapPick(null); setMenu(false); if (ride) { setRide(null); return; } setTrips(false); setCarSel(null); setRateOpen(false); setChat(false); setEditMfy(false); setSeatSheet(false); setLineSheet(false); setWhoSheet(false); setWarn(false); setPlansOpen(false); setStopSheet(false); setCallFor(null); }, live.demo);

  // Mahallaning o'zi: qaytishda tushish joyi, GPS bo'lmasa minish joyi sifatida o'zi qo'yiladi
  const village: Place | null = useMemo(() => {
    if (home) return home;
    const c = live.mains[profile?.mahallaId ?? 0] ?? mahallaCoord(profile?.mahallaId, live.mfyCoords);
    return c && profile?.mahalla ? { ...c, label: `${profile.mahalla}, ${districtName(profile.districtId)}` } : null;
  }, [home, profile, live.mfyCoords, live.mains]);
  const here: Place | null = gps.pos ? { ...gps.pos, label: hereLabel ?? describe(gps.pos) } : null;

  const damas = vehicle === 'damas';
  /** Yengil avtoning hamma joyi olindi: yo'nalishsiz, istalgan manzilga */
  const whole = !damas && seats >= CAPACITY.yengil;
  const lux = whole && comfort;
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
    Promise.all(cand.map(async (l) => { const p = (await linePath(l)).points, w = await walkToPath(lineAt, p); return [l.id, w?.m ?? onPath(p, lineAt).m * 1.6] as const; })).then((x) => !off && setFeet(Object.fromEntries(x)));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cand.map((l) => l.id).join(), lineAt?.lat.toFixed(4), lineAt?.lng.toFixed(4), cfg.lines, cfg.foot]);
  // Mashinasi yo'q yo'nalish 400 m uzoqroq deb hisoblanadi: yonidagi mashinasi bori ma'qul
  const hasCar = (l: Line) => carsFor({ vehicle, lineId: l.id, pickup: point ?? undefined }, drivers, now, 1).length > 0;
  const far = (l: Line) => (feet[l.id] ?? 1e6) + (hasCar(l) ? 0 : 400);
  const here2 = [...cand].sort((a, b) => goes(b) - goes(a) || far(a) - far(b)).slice(0, LINES_MAX);
  const line: Line | null = cfg.lines.find((l) => l.id === lineSel && l.stops.length) ?? here2[0] ?? null;
  const variants = line && !here2.includes(line) ? [line, ...here2].slice(0, LINES_MAX) : here2;
  const birga = !line || carsOn(line); // admin shu yo'nalishga yengil avtolarni qo'shganmi
  useEffect(() => { if (!active && !birga && !damas && !whole) { setVehicle('damas'); setPicked([]); } }, [birga, damas, whole, !!active]); // eslint-disable-line react-hooks/exhaustive-deps
  const city: Place = line?.city ?? cfg.lines[0]?.city ?? { lat: 41.5506, lng: 60.6317, label: 'Urganch markaziy bekati' };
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
  const guess = dirFor(line, point);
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
  const effPickup: Place | null = whole ? point : ends?.pickup ?? null;
  const toPick = whole && mapPick?.side === 'drop'; // butun mashina: belgi endi boradigan joyni ko'rsatyapti
  const effDrop: Place | null = whole ? (toPick ? center : drop) : ends?.drop ?? null;
  const walk = ends?.walk;

  // Narx va xaritadagi chiziq uchun yo'l bo'yicha marshrut
  useEffect(() => {
    let off = false;
    setPreview(null);
    if (!effPickup || !effDrop || active) return;
    (line && !whole ? routeAlong(line, dir, effPickup, effDrop) : route(effPickup, effDrop)).then((r) => !off && setPreview(r));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near4(effPickup), near4(effDrop), !!active, line, whole, dir]);

  const showLine = active ? cfg.lines.find((l) => l.id === active.lineId) ?? null : whole ? null : line;
  const one = seatPrice(cfg, vehicle, line);
  const byDoor = !whole && !damas && door && ends?.doorM != null ? { m: Math.round(ends.doorM), fee: doorFee(ends.doorM, cfg) } : null;
  const come = comeFee(comeM ?? 0, cfg);
  const price = whole ? (preview ? wholePrice(preview.meters, comeM ?? 0, tierCfg(cfg, lux)) : null) : line ? damasPrice(seats, one) + (byDoor?.fee ?? 0) : null;
  const least = whole && price === withSur(tierCfg(cfg, lux).yengilMin, cfg) && price > 0; // eng kam narx ishladi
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
  const fits = (v: VehicleType, n: number, fine = lux) => carsFor({ vehicle: v, comfort: fine && v === 'yengil' && n >= CAPACITY.yengil, lineId: v === 'yengil' && n >= CAPACITY.yengil ? undefined : line?.id ?? '-', dir, pickup: point ?? undefined }, drivers, now, n).filter((d) => whole || !gone(d, line?.id, effPickup ?? point)).sort((a, b) => eta(a) - eta(b));
  const nearest = (v: VehicleType, n = 1, fine = lux) => { const d = fits(v, n, fine)[0]; return d && point ? eta(d) : null; };
  // Eng yaqin bo'sh mashina yo'lovchi oldiga necha km yurib keladi: narxga qo'shiladi
  const comer = whole ? fits('yengil', CAPACITY.yengil)[0] : undefined;
  useEffect(() => {
    let off = false;
    if (!comer || !point) { setComeM(null); return; }
    route(comer, point).then((r) => !off && setComeM(r.meters));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comer?.id, comer?.lat.toFixed(3), comer?.lng.toFixed(3), near4(point)]);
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
    if (!profile || !effPickup || !effDrop || price == null) return;
    const id = newId('o');
    live.publishOrder({
      id, pid: profile.id, pname: profile.name, prate: live.ratingOf(profile.id)?.weight, comfort: lux || undefined, vehicle, seats, seatIds: mySeats,
      dir: whole ? undefined : dir, lineId: whole ? undefined : line?.id,
      pickup: clean(effPickup), drop: clean(effDrop),
      walk: !whole && walk ? { m: walk.m, sec: walk.sec } : undefined, door: byDoor && byDoor.fee ? byDoor : undefined, come: whole && come && !least ? come : undefined, forName: who.trim() || undefined, pk: live.pub,
      km: Math.round((preview?.meters ?? meters(effPickup, effDrop) * 1.3) / 100) / 10,
      price, status: 'open', ts: Date.now(),
    });
    if (!whole && line && dir === 'toMahalla' && !drop && !wontOk && !home && !byDoor) setAskDrop(id);
    if (whole ? effDrop : drop) saveRecent((whole ? effDrop : drop)!);
    if (!whole) say(dir === 'toCity' ? 'go_city' : 'go_mfy');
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
  const parked = active || whole ? [] : drivers.filter((d) => d.park && isLive(d, now) && d.vehicle === vehicle && d.lineId === line?.id && d.dir === dir && d.free > 0 && !!point && meters(d, point) < 3000).sort((a, b) => meters(a, point!) - meters(b, point!));
  const carOpen = carSel && !active ? drivers.find((d) => d.id === carSel && d.park && isLive(d, now)) ?? null : null;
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
      const r = await routeAlong(l, d.dir, d, e.drop), id = newId('o');
      live.publishOrder({ id, pid: profile.id, pname: profile.name, prate: live.ratingOf(profile.id)?.weight, vehicle: d.vehicle, seats: k, seatIds: giveSeats(picked, k, d.taken ?? [], d.capacity), dir: d.dir, lineId: l.id, want: d.id,
        pickup: { lat: d.lat, lng: d.lng, label: d.park! }, drop: clean(e.drop), walk: { m: w.m, sec: w.sec }, forName: who.trim() || undefined, pk: live.pub, km: Math.round(r.meters / 100) / 10, price: k * seatPrice(cfg, d.vehicle, l), status: 'open', ts: Date.now() });
      if (who.trim() && cleanPhone(whoPhone)) kv.set('ug-for-phone', JSON.stringify({ [id]: cleanPhone(whoPhone) }));
      setWho(''); setWhoPhone(''); setExpired(false); setCarSel(null); setPicked([]); setStopSel(null); setSwap(null);
      say(d.dir === 'toCity' ? 'go_city' : 'go_mfy');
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
      const target = nextOfferTarget(a, a.door ? drivers : drivers.filter((d) => d.id === a.want || !gone(d, a.lineId, a.pickup)), declined, now, busy, cfg.lines.find((l) => l.id === a.lineId)?.adv ?? ADV0);
      if ((!target && !of?.to) || Date.now() - (lastSent.current[a.id] ?? 0) < 900) continue;
      lastSent.current[a.id] = Date.now();
      live.publishOffer({ orderId: a.id, to: target?.id ?? null, until: Date.now() + OFFER_SECONDS * 1000, ts: Date.now() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, drivers, now, status]);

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
      if (m.state === 'done') hist = [{ id: m.id, from: m.pickup.label, to: m.drop.label, price: m.price, ts: Date.now(), vehicle: m.assign?.vehicle ?? m.vehicle, driver: m.assign?.driverName ?? '', driverId: m.assign?.driverId, plate: m.assign?.plate, model: m.assign?.model, color: m.assign?.color, pk: m.assign?.pk, phone: contacts.phones[m.id], seats: m.seats, lineId: m.lineId, dir: m.dir, on: m.assign?.on, off: m.assign?.off ?? Date.now() }, ...hist.filter((h) => h.id !== m.id)].slice(0, 2000);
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
  const regular = active ? undefined : live.plans.find((p) => p.at > now + 60_000 && usual(history, p, now) && !booked.includes(p) && planSeats(p, live.bookings(p.id)).free > 0 && !(kv.get('ug-trip-told') ?? '').split(',').includes(p.id));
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
    const to = active.state === 'taken' ? active.pickup : active.drop;
    astray.current = 0;
    (showLine && (active.state === 'riding' || !active.door) ? routeAlong(showLine, active.dir ?? 'toCity', driver, to) : route(driver, to)).then((r) => !off && setDriverRoute(r));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, active?.state, active?.pickup.lat, active?.pickup.lng, !!driver?.lead, !!driver, again]);
  // Mashina marshrutdan chiqib ketsagina yo'l qayta hisoblanadi: chiziq har safar yangidan chizilib, sakramaydi
  const carOn = driverRoute && driver && driverRoute.points.length > 1 ? onPath(driverRoute.points, driver) : null;
  useEffect(() => { astray.current = carOn && carOn.m > 60 ? astray.current + 1 : 0; if (astray.current >= 2) setAgain((n) => n + 1); }, [driver?.lat, driver?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const routeLen = useMemo(() => (driverRoute ? pathLength(driverRoute.points) : 0), [driverRoute]);
  const toGo: RouteResult | null = driverRoute && carOn && routeLen ? { ...driverRoute, meters: Math.max(0, routeLen - carOn.done), seconds: driverRoute.seconds * Math.max(0, 1 - carOn.done / routeLen) } : driverRoute;

  // OVOZLI XABAR: mashina yo'lovchiga 200 m qolganda; yo'lda esa tushadigan bekatga 200 m qolganda va yetganda
  const told = useRef<{ key: string; s: 0 | 1 | 2 }>({ key: '', s: 0 });
  const carAt = active?.state === 'riding' ? driver ?? gps.pos : driver;
  const endM = active && carAt ? meters(carAt, active.state === 'riding' ? active.drop : active.pickup) : null;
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
    boardOptions(l, d, p, walking?.pickup).then(async (list) => {
      if (off) return;
      const cur = list.find((o) => o.key === key);
      if (walking && cur) setWalkNow({ id: walking.id, w: cur.w });
      steps.current = [...steps.current.slice(-30), stepOf(Date.now(), p, list)];
      if (walking ? info?.hand || walking.state === 'arrived' : stopSel?.hand) return;
      if (atCity && cur && cur.w.m <= CITY_NEAR) return;
      let ok = list;
      if (walking && driver && !driver.lead) { // mashina o'tib ketgan bekatga almashtirilmaydi
        const path = (await linePath(l)).points, s = d === 'toCity' ? 1 : -1, car = onPath(path, driver).done;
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
  const marks = useMemo<Mark[]>(() => {
    const m: Mark[] = [];
    if (mapPick) return [...(gps.pos ? [{ id: 'me', ...gps.pos, kind: 'me' as const }] : []), ...(mapPick.side === 'drop' && point ? [{ id: 'hail', lat: point.lat, lng: point.lng, kind: 'hail' as const, label: whole ? 'Avtomobil shu yerga keladi' : 'Shu yerdan ketasiz' }] : [])];
    if (gps.pos) m.push({ id: 'me', ...gps.pos, kind: 'me' });
    const ask = active ?? { vehicle, comfort: lux, lineId: whole ? undefined : line?.id ?? '-', dir, pickup: point ?? undefined };
    const shownCars = new Set(carsFor(ask, drivers, now).map((d) => d.id));
    if (asked) shownCars.add(asked.id);
    if (showLine) {
      m.push({ id: 'city', lat: showLine.city.lat, lng: showLine.city.lng, kind: 'city', label: showLine.city.label });
      const tap = !active && !(door && dir === 'toCity');
      boardStops(showLine).forEach((s, i) => m.push({ id: 's' + i, lat: s.lat, lng: s.lng, kind: s.main ? 'main' : 'stop', label: s.label, onClick: tap ? () => setStopSel({ key: stopKey(s), hand: true }) : undefined }));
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
      if (!isStop(active.drop)) m.push({ id: 'dr', lat: active.drop.lat, lng: active.drop.lng, kind: 'drop' });
    } else {
      if (walk && walk.m > 60 && effPickup) m.push({ id: 'road', lat: effPickup.lat, lng: effPickup.lng, kind: 'hail', label: 'Shu yerda minasiz' });
      if (effDrop && (whole || !line || meters(effDrop, line.city) > 80)) m.push({ id: 'dr', lat: effDrop.lat, lng: effDrop.lng, kind: 'drop' });
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gps.pos, drivers, now, active, effPickup?.lat, effPickup?.lng, effDrop?.lat, effDrop?.lng, vehicle, dir, showLine, mapPick, walk, ends?.chosen, asked?.id, lux, whole, point?.lat, point?.lng]);

  // Butun mashina kelayotganda: olib ketish joyidan manzilgacha yo'l uzuk-uzuk chiziqda
  const wholeA = active && !active.lineId && (active.state === 'taken' || active.state === 'arrived') ? active : null;
  const [ahead, setAhead] = useState<LatLng[] | null>(null);
  useEffect(() => {
    let off = false;
    setAhead(null);
    if (wholeA) route(wholeA.pickup, wholeA.drop).then((r) => !off && setAhead(r.points));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wholeA?.id, wholeA?.pickup.lat, wholeA?.pickup.lng, wholeA?.drop.lat, wholeA?.drop.lng]);

  const shown = (mapPick && !toPick) || needMahalla || editMfy ? null : driverRoute ?? (active ? null : preview);
  const homeMap = !active && !mapPick && !needMahalla && !editMfy; // belgi o'rtada turadi, xarita suriladi
  const fitKey = active?.state === 'waiting' ? (seek!.length > 1 ? `${active.id}:waiting:${asked?.id ?? ''}|${seek!.length}` : null) : active ? `${active.id}:${active.state}|${walkNow?.id === active.id ? 1 : 0}:${driverRoute ? 1 : 0}:${Math.round(sheetH / 90)}` : null;
  const fresh = freshOn && narrow;
  /** Xaritadagi yo'nalishlar: tanlangani to'liq, qolgan ikkitasi xiraroq */
  const net = useMemo<NetLine[]>(() => {
    if (active && fresh && showLine && path?.id === showLine.id) return [{ id: showLine.id, pts: active.dir === 'toMahalla' ? [...path.pts].reverse() : path.pts, color: '#0BA496', arrow: true }];
    if (active) return showLine && pts && path?.id === showLine.id ? [{ id: showLine.id, pts, color: lineColor(showLine), no: showLine.no }] : [];
    if (whole) return [];
    if (fresh && line && shapes[line.id]) return [{ id: line.id, pts: dir === 'toCity' ? shapes[line.id] : [...shapes[line.id]].reverse(), color: '#0BA496', arrow: true }]; // yangi ko'rinishda faqat tanlangani, ketish tomoni bilan
    return (mapPick && line ? [line] : variants).filter((l) => shapes[l.id]).map((l) => ({ id: l.id, pts: shapes[l.id], color: lineColor(l), no: l.no, dim: l.id !== line?.id }));
  }, [!!active, showLine, pts, path, whole, varIds, shapes, line, !!mapPick, fresh, dir]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Yo'nalishning ikki uchi: xaritada bosib, tomon tanlanadi */
  const lineEnds = useMemo(() => {
    const path1 = line && shapes[line.id];
    if (!fresh || !homeMap || whole || !line || !path1 || !point) return null;
    return { pts: path1, from: { lat: point.lat, lng: point.lng }, list: [
      { key: 'mfy', to: -1 as const, text: (line.stops[0]?.label ?? 'Mahalla').replace(/ bekati$/, ''), on: dir === 'toMahalla', pick: () => chooseDir('toMahalla') },
      { key: 'city', to: 1 as const, text: 'Shahar', on: dir === 'toCity', pick: () => chooseDir('toCity') }] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, homeMap, whole, line, shapes, point?.lat, point?.lng, dir, drop]);

  /** Yo'lovchi tanlagan yo'nalish joyi o'zgarsa ham turadi. Faqat yangi joydan umuman o'tmasa, yaqini tanlanadi */
  function keepLine(p: LatLng) {
    const l = cfg.lines.find((x) => x.id === lineSel);
    if (l && lineDistance(l, p) >= Math.max(l.reach ?? REACH, 2000)) { setLineSel(null); flash(`Bu joydan ${l.no}-yo‘nalish o‘tmaydi, yaqini tanlandi.`); }
  }
  function pick(side: Side, p: Place | 'gps') {
    const at = p === 'gps' ? gps.pos : p; if (at) keepLine(at);
    if (side === 'pickup') { setPickup(p === 'gps' ? null : p); setJump(jump + 1); }
    else setDrop(p === 'gps' ? here : p);
    setSearch(null);
  }
  if (!profile) return null;
  /** Yo'lda qo'yilgan bo'limli baho */
  const parts = active?.assign ? live.starOf(active.assign.driverId, active.id)?.p : undefined;
  const finishRide = () => { if (active?.assign) live.publishAssign({ ...active.assign, status: 'done', off: Date.now() }); };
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
    forget(active.id); // serverdagi yozuv 1 daqiqadan keyin tozalanadi, haydovchi ko'rib ulguradi
    flash('Buyurtma bekor qilindi.');
  }
  /** Butun mashina: minish joyi belgi turgan joyda qoladi, endi belgi bilan boradigan joy ko'rsatiladi */
  function chooseTo() { if (!point) { setSearch('pickup'); return; } setCenter(null); setMapPick({ side: 'drop', near: null }); }
  function saveHome(p: LatLng) { const h = { lat: p.lat, lng: p.lng, label: `Uy: ${describe(p)}` }; setHome(h); kv.set(HOME, JSON.stringify(h)); }

  // Eng yaqin mashina (va ustidagi bo'sh o'rinlar soni) ekranga sig'adigan masshtab
  const need = whole ? CAPACITY.yengil : 1;
  const near1 = fits(vehicle, need)[0] ?? null;
  if (!active) jump0.current = jump;
  const centerOn = mapPick
    ? { ...(mapPick.near ?? (mapPick.side === 'pickup' ? point : drop ?? point) ?? city), key: 'pick' + mapPick.side + (mapPick.name ?? ''), zoom: mapPick.near ? 13 : toPick ? 14.5 : 16 }
    : homeMap && point ? { lat: point.lat, lng: point.lng, force: `h${jump}`, key: `h${jump}:${pickup ? '' : `${point.lat.toFixed(3)},${point.lng.toFixed(3)}`}:${pickup || !near1 ? '' : near1.vehicle + vehicle}`, zoom: pickup || !near1 ? undefined : zoomFor(meters(point, near1)) }
    : active && jump !== jump0.current ? { ...(driver && active.state === 'riding' ? driver : gps.pos ?? active.pickup), key: 'a' + jump, zoom: 16 }
    : active?.state === 'waiting' ? { lat: active.pickup.lat, lng: active.pickup.lng, key: 'w' + active.id, zoom: 15 }
    : gps.pos && !active ? { ...gps.pos, key: 'first', zoom: 14 } : null;
  const n = nearest(vehicle, need);

  // Tariflar: ilovada ko'p chaqirilgani birinchi turadi (shu va oldingi oy bo'yicha)
  const tiers = ([
    { k: 'damas', v: 'damas', w: false, f: false, t: 'Damas', cost: line ? som(seatPrice(cfg, 'damas', line)) : '' },
    { k: 'birga', v: 'yengil', w: false, f: false, t: 'Birga', cost: line ? som(seatPrice(cfg, 'yengil', line)) : '' },
    { k: 'butun', v: 'yengil', w: true, f: false, t: 'Butun', cost: tier === 'butun' && price != null ? som(price) : 'istalgan joyga' },
    { k: 'komfort', v: 'yengil', w: true, f: true, t: 'Komfort', cost: tier === 'komfort' && price != null ? som(price) : `${som(withSur(cfg.comfortMin, cfg)).replace(' so‘m', '')} dan` },
  ] as { k: Tier; v: VehicleType; w: boolean; f: boolean; t: string; cost: string }[]).filter((x) => x.k !== 'birga' || birga).sort((a, b) => live.tierUse[b.k] - live.tierUse[a.k]);
  /** O'zim belgilagan eng yaqin ketish vaqti */
  /** «Band qilish» yonidagi son: faqat shu yo'nalish va shu tomonga, hali ketmagan, joyi bor reyslar. Oyna ochilganda aynan shular ko'rinadi */
  const ridesNow = whole || !line ? [] : live.plans.filter((p) => p.at > now && p.lineId === line.id && p.dir === dir && !booked.includes(p) && planSeats(p, live.bookings(p.id)).free > 0);
  const ridesOn = ridesNow.length;
  const mineAt = [...live.wants.filter((w) => w.pid === profile.id), ...booked].map((x) => x.at).filter((t) => t > now).sort((a, b) => a - b)[0];
  // YANGI KO'RINISH uchun matnlar
  const oppA = active?.lineId && active.dir ? carsFor({ vehicle: active.vehicle, lineId: active.lineId, dir: active.dir === 'toCity' ? 'toMahalla' : 'toCity' }, drivers, now, 1).filter((d) => d.dir && d.dir !== active.dir).length : 0;
  const offerM = active?.offer?.to ? (() => { const d = drivers.find((x) => x.id === active.offer!.to); return d ? meters(d, active.pickup) : null; })() : null;
  const trip = active ? tripText({ o: active, opposite: oppA, walkNow: walkNow && walkNow.id === active.id ? walkNow.w : null, now, eta: toGo, lead: active.state === 'taken' && driver?.lead ? etaSeconds(driver, active.pickup, startOf(showLine, active.dir)) : null, offerDist: offerM }) : null;
  const stale = !!active?.assign && active.state !== 'done' && !driver;
  const driverStar = live.driverOf(active?.assign?.driverId);
  const dockHome = fresh && homeMap;
  // Ikki mashina, guruhni bo'lish va to'lov oynasi oldingi panelda ko'rsatiladi
  const dockRide = fresh && !mapPick && !!active && actives.length < 2 && !plan && ['waiting', 'taken', 'arrived', 'riding'].includes(active.state) && !(active.state === 'arrived' && active.assign?.park && !trip!.there);
  const coming = active?.state === 'taken' && !driver?.lead;
  const rideT = !active ? '' : active.state === 'waiting' ? 'Mashina qidirilyapti' : coming ? 'Mashina sizga kelyapti' : trip!.t;
  const rideS = !active ? '' : coming && toGo ? (trip!.left && trip!.left.m > 80 ? `${active.pickup.label}gacha ${fmtKm(trip!.left.m)} yuring` : 'Shu yerda kuting') : trip!.d;
  const whoText = who.trim() ? `${who.trim()} ketadi. ` : '';
  const waitText = whole ? (drop && preview ? `${fmtKm(preview.meters)}, ${fmtMin(preview.seconds)}, naqd` : 'Hamma joy sizniki') : !line ? 'Yaqiningizda yo‘nalish yo‘q' : byDoor ? 'Mashina uyingizga keladi' : !ends || !walk ? 'Bekat aniqlanmoqda…'
    : walk.m <= 30 || (ends.chosen === ROAD && walk.m <= AT_ROAD) ? 'Shu yerda, yo‘l bo‘yida kutasiz' : `${ends.chosen === ROAD ? 'Yo‘l bo‘yigacha' : `${ends.pickup.label}gacha`} ${fmtKm(walk.m)}, ${Math.max(1, Math.round(walk.sec / 60))} daqiqa`;
  const notice: { t: string; act?: () => void } | null = !homeMap ? null
    : expired ? { t: 'Haydovchi topilmadi, buyurtma yopildi. Qayta chaqirib ko‘ring.' }
    : booked[0] ? { t: `${whenText(booked[0].at, now)} dagi reysga joyingiz band`, act: () => setPlansOpen(true) }
    : parked[0] ? { t: `Bekatda turibdi: ${parked[0].plate}, ${parked[0].free} joy bo‘sh`, act: () => setCarSel(parked[0].id) }
    : status === 'ulandi' && !whole && line && effPickup && n == null ? { t: noCar(dir, opposite).replace(' Chiqishi bilan buyurtma unga boradi.', '') }
    : !whole && !car && n != null ? { t: `${seats} kishi sig‘adigan mashina hozir yo‘q.` }
    : damas && car?.vehicle === 'yengil' ? { t: 'Hozir Damas yo‘q, shu narxda yengil avto olib ketadi.' }
    : !whole && drop && effDrop && meters(drop, effDrop) > 600 ? { t: `Mashina manzilingizga ${fmtKm(meters(drop, effDrop))} qolganda tushiradi.` }
    : surNow(cfg).length > 0 ? { t: surText(cfg) } : null;
  const callBar = (
    <div className="flex items-center gap-2.5">
      <button onClick={() => setSeatSheet(true)} aria-label={`${seats} kishi, ${mySeats.join(', ')}-joy. O‘rinlarni tanlash`} className="flex h-14 flex-none items-center gap-2 rounded-xl2 border-2 border-brand px-2.5 text-left">
        <MiniSeats v={vehicle} cap={carCap} mine={mySeats} taken={car?.taken ?? []} />
        <span className="leading-tight"><span className="block text-[15px] font-extrabold">{whole ? '4 joy' : `${seats} kishi`}</span><span className="block text-[13px] font-bold text-brand-ink">{whole ? 'Hammasi' : 'Joylar'}</span></span>
      </button>
      <button onClick={() => (!point ? setSearch('pickup') : whole && !drop ? chooseTo() : callCar())} disabled={!!point && !(whole && !drop) && (price == null || !effPickup || !effDrop || status !== 'ulandi' || tooClose)}
        className="flex h-14 min-w-0 flex-1 flex-col items-center justify-center rounded-xl2 bg-brand px-2 leading-tight text-ink disabled:bg-hair disabled:text-ink-2">
        {!point ? <b className="text-base">Qayerdan ketasiz?</b> : whole && !drop ? <b className="text-lg">Qayerga borasiz?</b>
          : !whole && !line ? <b className="text-sm">Yo‘nalish yo‘q</b>
          : status !== 'ulandi' ? <b className="text-sm">Internet kutilmoqda…</b>
          : tooClose ? <b className="text-sm">Manzil juda yaqin</b>
          : price == null || !effPickup || !effDrop ? <b className="text-sm">Hisoblanmoqda…</b>
          : <><b className="text-lg">{damas ? 'Damas chaqirish' : 'Taksi chaqirish'}</b><span className="text-[15px] font-bold">{som(price)}</span></>}
      </button>
    </div>
  );

  return (
    <div className="stage relative h-full w-full overflow-hidden bg-canvas">
      <LiveMap panel ends={lineEnds} pinHail={fresh && homeMap && !(walk && walk.m > 60)} marks={marks} net={needMahalla || editMfy || driverRoute ? undefined : net} onNet={homeMap ? (id) => setLineSel(id) : undefined}
        walk={homeMap && walk && walk.m > 60 ? [walk.points] : walkNow && walkNow.id === walking?.id ? [walkNow.w.points] : null} car={active ? driver : null} route={active || whole ? shown?.points ?? null : null} next={ahead} rough={!!shown && !shown.byRoad} fitKey={fitKey} fitPts={seek} topPad={mapPick ? 0 : homeMap ? (120) : 60} bottomPad={sheetH}
        centerOn={centerOn} follow={active?.state === 'riding' && driver ? driver : null}
        onLocate={gps.pos || active ? () => { if (!active) setPickup(null); setJump(jump + 1); } : undefined}
        pinText={homeMap && n != null ? fmtMin(n) : null} pinLabel={toPick || mapPick?.side === 'drop' ? 'Shu yerga borasiz' : mapPick ? 'Shu yerdan ketasiz' : homeMap && whole ? 'Avtomobil shu yerga keladi' : null}
        onCenter={mapPick ? (p, street) => setCenter({ ...p, label: [street, describe(p)].filter(Boolean).join(', ') })
          : homeMap ? (p, street, byUser) => { const label = [street, describe(p)].filter(Boolean).join(', '); if (byUser) { keepLine(p); setPickup({ ...p, label }); } else if (!pickup) setHereLabel(label); } : undefined} />

      {/* Yuqori panel: qayerdan ketishi */}
      {fresh && homeMap && (
        <div className="topbar absolute top-3 z-[500] flex items-center justify-between gap-2">
          <button aria-label="Menyu" onClick={() => setMenu(true)} className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-white shadow-md"><Icon name="menu" /></button>
          <button onClick={() => setPlansOpen(true)} className="flex h-[52px] flex-none items-center gap-2 rounded-2xl bg-white px-4 text-[15px] font-extrabold shadow-md"><Icon name="clock" size={20} />{mineAt ? <span className="rounded-full bg-brand px-2.5 py-0.5 tabular-nums text-ink">{whenText(mineAt, now).replace('Bugun, ', '')}</span> : 'Band qilish'}{!mineAt && ridesOn > 0 && <span className="flex h-6 items-center rounded-full bg-gold px-2 text-[13px] text-navy">{ridesOn} reys</span>}</button>
        </div>
      )}
      {!mapPick && !(fresh && homeMap) && (
        <div className="topbar absolute top-3 z-[500] flex items-center gap-2">
          <button aria-label="Menyu" onClick={() => setMenu(true)} className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-white shadow-md"><Icon name="menu" /></button>
          <button onClick={() => (homeMap ? setSearch('pickup') : setMenu(true))} className="flex h-[52px] min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white px-3.5 text-left shadow-md">
            {homeMap ? <><span className="h-3.5 w-3.5 flex-none rounded-full border-[4px] border-brand" />
              <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13px] font-semibold text-ink-3">{pickup && gps.pos && meters(pickup, gps.pos) > 50 ? `Qayerdan, sizdan ${fmtKm(meters(pickup, gps.pos))} narida` : gps.pos || pickup ? 'Qayerdan, turgan joyingiz' : 'Qayerdan'}</span><span className="block truncate text-[15px] font-extrabold">{point?.label ?? 'Joyni tanlang'}</span></span></>
              : <><Icon name="home" size={18} className="flex-none text-brand-ink" /><span className="truncate text-[15px] font-bold">{profile.mahalla ?? profile.name}</span></>}
          </button>
          <NightButton className="h-[52px] w-[52px] shadow-md" />
        </div>
      )}
      <div className="topbar pointer-events-none absolute top-[72px] z-[500] flex flex-col gap-2">
        {status !== 'ulandi' && <div className="rounded-xl bg-red-700 px-3 py-2 text-center text-sm font-bold text-white" role="status">{status === 'ulanmoqda' ? 'Serverga ulanmoqda…' : 'Internet yo‘q. Ulanishi bilan davom etadi.'}</div>}
        {gps.error && !pickup && !active && !mapPick && !needMahalla && <div className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink">{gps.error}</div>}
        {homeMap && !fresh && (
          <div className="flex gap-2">
            <button onClick={() => setPlansOpen(true)} className="pointer-events-auto flex h-11 flex-none items-center gap-2 rounded-full bg-white px-4 text-sm font-extrabold shadow-md"><Icon name="clock" size={18} />{mineAt ? <span className="rounded-full bg-brand px-2.5 py-0.5 tabular-nums text-ink">{whenText(mineAt, now).replace('Bugun, ', '')}</span> : 'Band qilish'}{!mineAt && ridesOn > 0 && <span className="flex h-6 items-center justify-center rounded-full bg-gold px-2 text-[13px] text-navy">{ridesOn} reys</span>}</button>
            <button onClick={() => setWhoSheet(true)} className={`pointer-events-auto flex h-11 min-w-0 items-center gap-2 rounded-full px-4 text-sm font-extrabold shadow-md ${who.trim() ? 'bg-gold text-navy' : 'bg-white'}`}><Icon name="user" size={18} className="flex-none" /><span className="truncate">{who.trim() ? `${who.trim()} uchun` : 'O‘zim uchun'}</span></button>
          </div>
        )}
        {swap && <div role="status" className="pointer-events-auto flex items-center gap-3 rounded-xl bg-navy py-2 pl-3 pr-2 text-sm font-bold text-white"><span className="min-w-0 flex-1">Shu tomonga ketyapsiz, bekat almashdi: {swap.to}</span><button onClick={() => { swap.undo(); setSwap(null); }} className="h-10 flex-none rounded-lg bg-white px-3 font-extrabold text-navy">Qaytarish</button></div>}
        {!anyOverlay && <MsgPop rides={actives.filter((o) => o.assign && ['taken', 'arrived', 'riding'].includes(o.state)).map((o) => ({ id: o.id, name: o.assign!.driverName }))} me={profile.id} openId={chat && active ? active.id : null} onOpen={(id) => { setFocus(id); setChat(true); }} />}
        {!dockRide && active?.state === 'riding' && active.assign && !anyOverlay && <button onClick={() => setRateOpen(true)} className="pointer-events-auto flex h-12 items-center gap-2 self-end rounded-full bg-white px-4 text-[15px] font-extrabold shadow-md"><span className="text-xl leading-none text-brand" aria-hidden="true">★</span>{parts ? `Bahoyingiz ${average(parts).toFixed(1).replace('.', ',')}` : 'Baholash'}</button>}
        {toast && <div className="rounded-xl bg-navy px-3 py-2.5 text-center text-sm font-bold text-white" role="status">{toast}</div>}
      </div>

      {/* YANGI KO'RINISH: bosh oyna */}
      {dockHome && (
        <Dock onHeight={setSheetH}>
          {!viewTold ? <div className="pointer-events-auto flex w-full max-w-[460px] items-center gap-2 rounded-2xl bg-navy py-2 pl-3.5 pr-2 text-white"><span className="min-w-0 flex-1 text-[14px] font-bold leading-snug">Bu yangi ko‘rinish. Menyudan oldingisiga qaytsa bo‘ladi.</span><button onClick={() => { seenNew(); setLook({ fresh: false }); }} className="h-11 flex-none rounded-xl px-2 text-[14px] font-extrabold text-[#fff]">Oldingisi</button><button onClick={seenNew} className="h-11 flex-none rounded-xl bg-brand px-3 text-[14px] font-extrabold text-ink">Yaxshi</button></div>
            : notice && (notice.act ? <button onClick={notice.act} className="pointer-events-auto flex min-h-[46px] w-full max-w-[460px] items-center gap-2 rounded-2xl bg-white px-3.5 py-2 text-left text-[14px] font-bold leading-snug shadow-md"><span className="min-w-0 flex-1">{notice.t}</span><Icon name="next" size={18} className="flex-none text-brand-ink" /></button> : <p role="status" className="pointer-events-auto w-full max-w-[460px] rounded-2xl bg-white px-3.5 py-2 text-center text-[14px] font-bold leading-snug text-ink-2 shadow-md">{notice.t}</p>)}
          <div className="flex w-full flex-col items-center">
            <button onClick={() => (whole ? chooseTo() : setPop('dest'))} className="pointer-events-auto flex min-h-[44px] max-w-full items-center gap-1.5 text-[22px] font-extrabold leading-tight"><span className="truncate">{whole ? (drop ? drop.label : 'Istalgan manzilga') : !line ? 'Yo‘nalishni tanlang' : dir === 'toCity' ? 'Siz shaharga ketyapsiz' : 'Siz mahallaga ketyapsiz'}</span><Icon name="next" size={22} className="flex-none rotate-90" /></button>
            <button onClick={() => (!whole && line && !byDoor ? setStopSheet(true) : setPop(whole ? 'car' : 'dest'))} disabled={!whole && !!line && !ends} className="pointer-events-auto -mt-1 min-h-[34px] max-w-full truncate text-[15px] font-bold text-brand-ink">{whoText}{waitText}</button>
          </div>
          <Row>
            <Small label={`Mashinani tanlash. Hozir: ${tiers.find((x) => x.k === tier)?.t ?? ''}`} onClick={() => setPop('car')}><Side v={vehicle} w={56} c={lux ? 'qora' : whole ? 'feruza' : 'oq'} /><span className="mt-0.5">{n != null ? fmtMin(n).replace('daqiqa', 'daq') : tiers.find((x) => x.k === tier)?.t}</span></Small>
            <Big t={!point ? 'Qayerdan?' : whole && !drop ? 'Qayerga?' : !whole && !line ? 'Yo‘nalish yo‘q' : status !== 'ulandi' ? 'Internet yo‘q' : tooClose ? 'Juda yaqin' : price == null || !effPickup || !effDrop ? '…' : 'Chaqirish'} s={price != null && effPickup && effDrop && !tooClose && status === 'ulandi' ? som(price) : undefined}
              onClick={() => (!point ? setSearch('pickup') : whole && !drop ? chooseTo() : !whole && !line ? setLineSheet(true) : callCar())} disabled={!!point && !(whole && !drop) && !(!whole && !line) && (price == null || !effPickup || !effDrop || status !== 'ulandi' || tooClose)} />
            <Small label={`${seats} kishi, ${mySeats.join(', ')}-joy. O‘rinlarni tanlash`} onClick={() => setSeatSheet(true)}><b className="text-[27px] leading-none">{seats}</b><span className="mt-1">kishi</span></Small>
          </Row>
        </Dock>
      )}
      {pop === 'car' && !active && (
        <Pop title="Qaysi mashina?" onClose={() => setPop(null)}>
          {tiers.map(({ k, v, w, f, t, cost }) => { const e = nearest(v, w ? CAPACITY.yengil : 1, f); return (
            <Choice key={k} on={tier === k} onClick={() => { if (tier !== k) { setVehicle(v); setComfort(f); setPicked([]); setSeatsN(w ? CAPACITY.yengil : whole ? 1 : Math.min(seats, v === 'yengil' ? 3 : CAPACITY.damas)); } setPop(null); }}
              left={<Side v={v} w={72} c={f ? 'qora' : w ? 'feruza' : 'oq'} />} t={t} s={k === 'damas' ? 'Yo‘nalish bo‘yicha' : k === 'birga' ? 'Yengil, boshqalar bilan' : k === 'butun' ? 'Yengil, faqat siz uchun' : 'Qulay mashina, faqat siz'}
              right={<span className="flex flex-none flex-col items-end leading-tight"><b className="text-[15px]">{cost || '—'}</b><span className={`text-[14px] font-extrabold ${e != null ? 'text-brand-ink' : 'text-ink-3'}`}>{e != null ? fmtMin(e) : 'hozir yo‘q'}</span></span>} />); })}
          {birga && line && !whole && !damas && (
            <Choice on={door} onClick={() => { setDoor(!door); setStopSel(null); }} left={<Icon name="home" className="flex-none text-brand-ink" />} t={dir === 'toCity' ? 'Uydan olib ketsin' : 'Uygacha olib borsin'} s={door && byDoor ? (byDoor.fee ? `+${som(byDoor.fee)}, yo‘ldan ${fmtKm(byDoor.m)} ichkarida` : 'Yo‘l bo‘yidasiz, qo‘shimcha haq yo‘q') : `Har ${fmtKm(cfg.homeStep)} uchun +${som(cfg.homeFee)}`}
              right={<span className={`flex h-7 w-12 flex-none items-center rounded-full px-0.5 ${door ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span>} />
          )}
        </Pop>
      )}
      {pop === 'dest' && !active && (
        <Pop title="Qayerga ketasiz?" onClose={() => setPop(null)}>
          {line && <><Cap>Shaharda</Cap>
            <Choice on={dir === 'toCity' && !drop} onClick={() => { setDrop(null); chooseDir('toCity'); setPop(null); }} t="Shahar bekati" s={line.city.label} />
            <Cap>Mahallada</Cap>
            {village && <Choice on={dir === 'toMahalla' && !drop} onClick={() => { setDrop(null); chooseDir('toMahalla'); setPop(null); }} t={home ? 'Uyim' : 'Mahallam'} s={village.label.replace(/^Uy: /, '')} />}
            {!village && <Choice on={dir === 'toMahalla' && !drop} onClick={() => { setDrop(null); chooseDir('toMahalla'); setPop(null); }} t={line.stops[0].label} s="Yo‘nalish oxiri" />}</>}
          <Cap>Boshqa</Cap>
          <Choice on={!!drop} onClick={() => { setPop(null); setSearch('drop'); }} left={<Icon name="search" size={20} className="flex-none" />} t={drop ? drop.label : 'Boshqa joyni qidirish'} s={drop ? 'O‘zgartirish uchun bosing' : 'Bekat, mahalla yoki xaritadan'} />
          <Choice onClick={() => { setPop(null); setLineSheet(true); }} left={line ? <LineNo no={line.no} color={lineColor(line)} /> : <Icon name="swap" className="flex-none" />} t={line ? line.name : 'Yo‘nalishni tanlash'} s={variants.length > 1 ? `Yaqiningizda yana ${variants.length - 1} ta yo‘nalish bor` : 'Boshqa yo‘nalishni tanlash'} />
          <Choice onClick={() => { setPop(null); setSearch('pickup'); }} left={<Icon name="pin" size={20} className="flex-none" />} t="Qayerdan ketaman" s={point ? point.label : 'Joyni belgilang'} />
          <Choice onClick={() => { setPop(null); setWhoSheet(true); }} left={<Icon name="user" size={20} className="flex-none" />} t={who.trim() ? `${who.trim()} ketadi` : 'O‘zim ketaman'} s="Boshqa odam uchun chaqirsa ham bo‘ladi" />
        </Pop>
      )}
      {/* YANGI KO'RINISH: safar */}
      {dockRide && active && (
        <Dock onHeight={setSheetH}>
          <div className="flex w-full max-w-[460px] flex-col items-center text-center">
            <h2 role="status" className="text-[22px] font-extrabold leading-tight">{rideT}</h2>
            <p className="mt-0.5 line-clamp-2 text-[15px] font-semibold text-ink-2">{stale ? 'Haydovchi bilan aloqa vaqtincha uzildi.' : rideS}</p>
          </div>
          {active.dir && (active.state === 'waiting' || active.state === 'taken') && <div className="pointer-events-auto flex items-center gap-2.5"><b className="text-[16px] text-brand-ink">Siz {active.dir === 'toCity' ? 'shaharga' : 'mahallaga'} ketyapsiz</b>{active.state === 'waiting' && <button onClick={turnAround} className="h-11 rounded-[14px] bg-brand-soft px-3.5 text-[15px] font-extrabold text-brand-ink">Almashtirish</button>}</div>}
          {active.assign && active.state !== 'riding' && <Plate v={active.assign.vehicle} color={active.assign.color} plate={active.assign.plate} sum={som(active.price)} s={`${colorName(active.assign.vehicle, active.assign.color) ? `${colorName(active.assign.vehicle, active.assign.color)} ` : ''}${active.assign.vehicle === 'damas' ? 'Damas' : shortModel(active.assign.model) || 'avto'}, ${active.assign.driverName}${driverStar ? `, ${stars(driverStar)}` : ''}`} />}
          {(active.state === 'taken') && <div className="pointer-events-auto grid w-full max-w-[460px] grid-cols-2 gap-2 rounded-xl2 bg-white"><WaitAsk orderId={active.id} me={active.pid} />{active.coming ? <p role="status" className="flex h-14 items-center justify-center gap-2 rounded-xl bg-brand-soft text-[15px] font-extrabold text-brand-ink"><Icon name="check" size={18} />Hozir chiqasiz</p> : <button onClick={() => live.publishOrder({ ...strip(active), coming: Date.now() })} className="flex h-14 items-center justify-center gap-2 rounded-xl2 border-2 border-brand text-base font-extrabold"><Icon name="walk" size={20} />Hozir chiqaman</button>}</div>}
          <Row>
            {active.state === 'riding' ? <Small label="Haydovchini baholash" onClick={() => setRateOpen(true)}><span className="text-[26px] leading-none text-brand" aria-hidden="true">★</span><span className="mt-1">{parts ? average(parts).toFixed(1).replace('.', ',') : 'Baho'}</span></Small>
              : active.assign ? <Small label="Haydovchiga qo‘ng‘iroq" onClick={() => setCallFor(active.id)}><Icon name="phone" size={26} /><span className="mt-1">Telefon</span></Small> : <Gap />}
            {active.state === 'waiting' ? <Big tone="wait" pulse t={`${Math.floor(trip!.wait / 60)}:${String(trip!.wait % 60).padStart(2, '0')}`} s="kuting" />
              : active.state === 'taken' ? <Big tone="dark" t={toGo ? fmtMin(toGo.seconds) : 'Yo‘lda'} s={toGo ? fmtKm(toGo.meters) : 'kelyapti'} />
              : active.state === 'arrived' ? <Big t="Ketdik" s="o‘tirdim" onClick={() => active.assign && live.publishAssign({ ...active.assign, status: 'riding', on: Date.now() })} />
              : <Off near={endM != null && endM < 600} onDone={finishRide} />}
            {active.state === 'riding' || !active.assign ? <Gap /> : <Small label="Haydovchiga yozish" dot={unread(active.id)} onClick={() => setChat(true)}><Icon name="chat" size={26} /><span className="mt-1">Yozish</span></Small>}
          </Row>
          {active.state !== 'riding' && <span className="pointer-events-auto w-full max-w-[320px]"><ConfirmButton confirmText="Ha, bekor qilinsin" onConfirm={cancel} className="h-10 w-full rounded-xl text-[15px] font-extrabold text-red-700">Buyurtmani bekor qilish</ConfirmButton></span>}
        </Dock>
      )}

      {/* Pastki panel (oldingi ko'rinish) */}
      {!dockHome && !dockRide && <Sheet onHeight={setSheetH} limit={mapPick ? 0.6 : needMahalla || editMfy ? 0.62 : active ? (active.state === 'done' ? 0.75 : active.state === 'arrived' ? 0.62 : 0.52) : 0.46}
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
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[26px] leading-none">{price != null ? som(price) : '…'}</b><span className="mt-1.5 block text-[13px] font-semibold text-ink-2">{preview ? `${fmtKm(preview.meters)}, ${fmtMin(preview.seconds)}${least ? '. Eng kam narx' : come ? `. Shundan kelishi ${som(come)}` : ''}` : tooClose || !center ? 'Xaritani boradigan joyingizga suring' : 'Hisoblanmoqda…'}</span></span>
              <button onClick={() => { setMapPick(null); setSearch('drop'); }} className="flex h-12 flex-none items-center gap-2 rounded-xl border-[1.5px] border-line px-3 text-sm font-extrabold"><Icon name="search" size={18} />Ro‘yxat</button>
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
            {editMfy && <button onClick={() => setEditMfy(false)} className="mt-2 h-11 w-full text-sm font-bold text-ink-2">Bekor qilish</button>}
          </>
        ) : active ? (
          <>
            {actives.length > 1 && (
              <div className="mb-3 grid grid-cols-2 gap-1 rounded-[14px] bg-soft p-1">
                {actives.map((a, i) => <button key={a.id} aria-pressed={a.id === active.id} onClick={() => setFocus(a.id)} className={`h-11 rounded-[11px] text-sm font-extrabold ${a.id === active.id ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{i + 1}-mashina, {a.seats} kishi{unread(a.id) && a.id !== active.id ? ' •' : ''}</button>)}
              </div>
            )}
            <Active o={active} onTurn={active.state === 'waiting' && active.dir ? turnAround : null} opposite={active.lineId && active.dir ? carsFor({ vehicle: active.vehicle, lineId: active.lineId, dir: active.dir === 'toCity' ? 'toMahalla' : 'toCity' }, drivers, now, 1).filter((d) => d.dir && d.dir !== active.dir).length : 0} line={showLine} split={plan ? { n: plan.n, rest: active.seats - plan.n, eta: etaSeconds(plan.driver, active.pickup, startOf(showLine, active.dir)) } : null} onSplit={split} walkNow={walkNow && walkNow.id === active.id ? walkNow.w : null} now={now} eta={toGo} lead={active.state === 'taken' && driver?.lead ? etaSeconds(driver, active.pickup, startOf(showLine, active.dir)) : null} rating={live.driverOf(active.assign?.driverId)} stale={!!active.assign && active.state !== 'done' && !driver} unread={unread(active.id)}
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
              {([['toCity', 'Shaharga ketaman'], ['toMahalla', 'Mahallaga ketaman']] as const).map(([d, t]) => <button key={d} role="radio" aria-checked={dir === d} onClick={() => chooseDir(d)} className={`h-12 rounded-xl px-1 text-[15px] font-extrabold ${dir === d ? 'bg-brand text-ink shadow-sm' : 'text-ink-2'}`}>{t}</button>)}
            </div>}
            <div className="flex items-center rounded-2xl bg-soft">
              <button onClick={() => (whole ? chooseTo() : setSearch('drop'))} className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 rounded-2xl px-3.5 text-left">
                <span className="h-3.5 w-3.5 flex-none rounded-[4px] bg-navy" />
                {whole && !drop ? <b className="flex-1 text-lg">Qayerga borasiz?</b>
                  : <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13px] font-semibold text-ink-3">Qayerga borasiz?{!drop && wontOk && !whole ? ' Odatdagi joyingiz' : ''}</span><span className="block truncate text-base font-extrabold">{dest?.label ?? 'Manzilni tanlang'}</span></span>}
                {!drop && <Icon name="search" size={20} className="flex-none text-ink-3" />}
              </button>
              {drop && <button aria-label="Manzilni olib tashlash" onClick={() => setDrop(null)} className="flex h-12 w-12 flex-none items-center justify-center text-ink-3"><Icon name="close" size={18} /></button>}
            </div>
            {parked[0] && <button onClick={() => setCarSel(parked[0].id)} className="flex items-center gap-3 rounded-2xl border-2 border-brand px-3 py-2 text-left"><Side v={parked[0].vehicle} c={parked[0].color} w={54} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">Bekatda turibdi, {parked[0].free} joy bo‘sh</b><span className="block text-[13px] text-ink-2">{parked[0].park}. {wayTo(parked[0].id)}</span></span><span className="flex-none text-sm font-extrabold text-brand-ink">Joy olish</span></button>}
            <div role="radiogroup" aria-label="Mashina turi" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
              {tiers.map(({ k, v, w, f, t, cost }) => {
                const on = tier === k, e = nearest(v, w ? CAPACITY.yengil : 1, f);
                return (
                  <button key={k} role="radio" aria-checked={on} onClick={() => { if (on) return; setVehicle(v); setComfort(f); setPicked([]); setSeatsN(w ? CAPACITY.yengil : whole ? 1 : Math.min(seats, v === 'yengil' ? 3 : CAPACITY.damas)); }}
                    className={`flex min-w-[112px] flex-1 flex-col items-start gap-0.5 rounded-2xl border-2 px-2.5 pb-2 pt-1.5 text-left leading-tight ${on ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                    <span className="flex w-full items-center justify-between gap-1"><Side v={v} w={50} c={f ? 'qora' : w ? 'feruza' : 'oq'} /><span className={`whitespace-nowrap text-[13px] font-extrabold ${e != null ? 'text-brand-ink' : 'text-ink-3'}`}>{e != null ? fmtMin(e).replace('daqiqa', 'daq') : 'yo‘q'}</span></span>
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
            {!whole && !line && ready > 0 && cfg.lines.length > 0 && <div className="flex items-center gap-3 rounded-2xl bg-gold-soft px-3 py-2"><p className="min-w-0 flex-1 text-sm font-semibold text-gold-ink">1 km atrofda yo‘nalish yo‘q. Eng yaqinini tanlang yoki «Butun»ni chaqiring.</p><button onClick={() => setLineSheet(true)} className="h-11 flex-none rounded-xl bg-navy px-3 text-sm font-extrabold text-white">Yo‘nalishlar</button></div>}
            {!whole && !line && !cfg.lines.length && <p className="rounded-2xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-gold-ink">Admin hali yo‘nalish tuzmagan. Hozircha «Butun» bilan istalgan manzilga ketsa bo‘ladi.</p>}
            {surNow(cfg).length > 0 && <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink">{surText(cfg)}</p>}
            <p className="-mt-0.5 text-[13px] font-semibold text-ink-2 [@media(max-height:699px)]:line-clamp-2">
              {whole ? <span>{price != null && preview ? `${fmtKm(preview.meters)}, ${fmtMin(preview.seconds)}${least ? '. Eng kam narx' : come ? `. Shundan kelishi ${som(come)}` : ''}. Haydovchi ham shu narxni ko‘radi.`
                : comer && comeM != null ? `Mashina sizdan ${fmtKm(comeM)} narida. Kelishi ${som(come)}, qolgani boradigan joyingizga qarab hisoblanadi.` : 'Belgini mashina keladigan joyga qo‘ying, keyin boradigan joyni ko‘rsating. Narxi o‘zi chiqadi.'}</span>
                : <span className="[@media(max-height:699px)]:hidden">{preview && effDrop ? `${fmtKm(preview.meters)}, ${fmtMin(preview.seconds)}, naqd.` : 'To‘lov naqd.'}</span>}
              {car?.lead && n != null ? ` Mashina hozir safarda, taxminan ${fmtMin(n)}da keladi.` : ''}
              {!whole && drop && effDrop && meters(drop, effDrop) > 600 ? ` Mashina yo‘nalishidan chiqmaydi: manzilingizga ${fmtKm(meters(drop, effDrop))} qolganda tushasiz. Eshikkacha borish uchun «Butun»ni oling.` : ''}
              {!whole && walk && walk.sec > 600 ? (damas ? !birga ? '' : ' Yo‘lgacha uzoq: «Birga»da uydan olib ketishni so‘rasa bo‘ladi.' : ' Yo‘lgacha uzoq: «Kelib, uydan olib ketsin»ni yoqing.') : ''}
              {damas && car?.vehicle === 'yengil' ? ' Hozir Damas yo‘q, shu narxda yengil avto olib ketadi.' : ''}
              {!car && status === 'ulandi' && effPickup && effDrop ? (n == null ? (whole && fits('yengil', 1).length ? ` Yaqindagi mashinada faqat ${fits('yengil', 1)[0].free} joy bo‘sh. Hamma joyi bo‘shagan birinchi mashina keladi.` : whole ? ' Hozir bo‘sh taksi yo‘q, birinchi bo‘shaganiga boradi.' : ` ${noCar(dir, opposite)}`) : ` ${seats} kishi sig‘adigan mashina hozir yo‘q.`) : ''}
            </p>
          </div>
        )}
      </Sheet>}

      {search && (
        <PlaceSearch title={search === 'pickup' ? 'Qayerdan ketasiz?' : 'Qayerga borasiz?'} from={point ?? gps.pos} gps={gps.pos} home={home} recent={recent} stop={city} extra={live.mfyCoords}
          onPick={(p) => pick(search, p)} onMap={(near, name) => { if (search === 'pickup' && !near) { setSearch(null); flash('Xaritani suring, belgi turgan joydan olib ketadi.'); } else { setMapPick({ side: search, near, name }); setSearch(null); } }} onClose={() => setSearch(null)} />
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
      {whoSheet && (
        <Overlay title="Kim ketadi?" onClose={() => setWhoSheet(false)} footer={<button onClick={() => { setWhoSheet(false); if (who.trim()) flash('Xaritani suring va belgini o‘sha odam turgan joyga qo‘ying.'); }} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink">Tayyor</button>}>
          <div className="flex flex-col gap-3">
            <button aria-pressed={!who} onClick={() => { setWho(''); setPickup(null); setJump(jump + 1); setWhoSheet(false); }} className={`flex h-14 items-center gap-3 rounded-2xl border-2 px-4 text-left text-base font-extrabold ${who ? 'border-line' : 'border-brand bg-brand-soft'}`}><Icon name="user" className="text-brand-ink" />O‘zim</button>
            <label className="flex flex-col gap-1.5"><span className="text-[15px] font-bold">Boshqa odam</span>
              <input value={who} maxLength={40} onChange={(e) => setWho(e.target.value)} placeholder="Ismi, masalan: Karim aka" className="h-14 rounded-2xl border-2 border-line px-4 text-base font-semibold outline-none focus:border-brand" /></label>
            <label className="flex flex-col gap-1.5"><span className="text-[15px] font-bold">Uning telefoni (ixtiyoriy)</span>
              <input type="tel" inputMode="tel" value={whoPhone} onChange={(e) => setWhoPhone(e.target.value)} placeholder="90 123 45 67" className="h-14 rounded-2xl border-2 border-line px-4 text-base font-semibold outline-none focus:border-brand" /></label>
            {whoPhone.trim() && !cleanPhone(whoPhone) && <p className="text-sm font-semibold text-red-700">Raqam to‘liq emas. Namuna: 90 123 45 67</p>}
            <p className="text-[15px] text-ink-2">Haydovchi shu ismni ko‘radi. Keyin xaritadagi belgini o‘sha odam turgan joyga suring.</p>
          </div>
        </Overlay>
      )}
      {warn && gps.pos && pickup && (
        <div className="absolute inset-0 z-[900] flex items-end justify-center bg-navy/50 sm:items-center" onClick={() => setWarn(false)}>
          <div role="alertdialog" aria-label="Siz boshqa joydasiz" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-[480px] flex-col gap-3 rounded-t-[26px] bg-white p-5 sm:rounded-[26px]">
            <h2 className="text-xl font-extrabold">Siz hozir u yerda emassiz</h2>
            <p className="text-[15px] text-ink-2">Belgi sizdan {fmtKm(meters(pickup, gps.pos))} narida turibdi. Mashina borganda sizni topa olmaydi. {inCity ? 'Shahardan mahallaga ketish uchun shaharga borganingizda chaqiring.' : 'Mashinani o‘sha yerga borganingizda chaqiring.'}</p>
            <button onClick={() => { setPickup(null); setDrop(null); if (gps.pos) keepLine(gps.pos); setJump(jump + 1); setWarn(false); }} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink">Turgan joyimdan ketaman</button>
            <button onClick={() => { setWarn(false); setPlansOpen(true); }} className="h-12 rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold">Keyinga band qilish</button>
            <button onClick={() => { setWarn(false); setWhoSheet(true); }} className="h-12 rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold">Boshqa odam ketadi</button>
          </div>
        </div>
      )}
      {seatSheet && fresh && !active && (
        <Pop title="Necha kishi?" onClose={() => setSeatSheet(false)} footer={<button onClick={() => setSeatSheet(false)} className="h-[60px] w-full rounded-[20px] bg-brand text-lg font-extrabold text-ink">Tayyor{!whole && line ? `, ${som(damasPrice(seats, one))}` : ''}</button>}>
          <div className="flex items-center justify-center gap-6">
            <button aria-label="Bitta kamaytirish" disabled={seats <= (!damas && !birga ? CAPACITY.yengil : 1)} onClick={() => setSeats(seats - 1)} className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-soft text-3xl font-bold disabled:opacity-35">−</button>
            <b className="w-14 text-center text-[44px] leading-none tabular-nums" aria-live="polite">{seats}</b>
            <button aria-label="Bitta qo‘shish" disabled={seats >= CAPACITY[vehicle]} onClick={() => setSeats(seats + 1)} className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-brand text-3xl font-bold text-ink disabled:opacity-35">+</button>
          </div>
          <SeatMap vehicle={vehicle} color={car?.color} capacity={carCap} taken={car?.taken ?? []} mine={mySeats} onTap={tapSeat} />
          <SeatLegend mine="Sizniki" />
          {!damas && <p className="text-center text-[14px] font-semibold text-ink-2">{whole ? 'Hamma joy sizniki: istalgan manzilga ketasiz.' : 'Hamma joyni olsangiz, istalgan manzilga ketasiz.'}</p>}
        </Pop>
      )}
      {seatSheet && !(fresh && !active) && (
        <Overlay title="Qayerda o‘tirasiz?" onClose={() => setSeatSheet(false)} footer={(
          <div className="flex items-center gap-3">
            <Stepper label="Necha kishi" value={seats} min={!damas && !birga ? CAPACITY.yengil : 1} max={CAPACITY[vehicle]} onChange={setSeats} />
            <button onClick={() => setSeatSheet(false)} className="h-14 min-w-0 flex-1 rounded-xl2 bg-brand px-2 text-base font-extrabold text-ink">Tayyor{!whole && line ? `, ${som(damasPrice(seats, one))}` : ''}</button>
          </div>
        )}>
          <p className="mb-3 text-center text-[15px] text-ink-2">{car ? `Eng yaqin mashina: ${car.plate}. Bo‘sh joylarni bosing.` : fits(vehicle, 1).length ? `${seats} kishi sig‘adigan mashina hozir yo‘q. Joylarni oldindan belgilab qo‘ying.` : 'Hozir mashina yo‘q. Joylarni oldindan belgilab qo‘ying.'}</p>
          <SeatLegend mine="Sizniki" />
          <div className="mt-3"><SeatMap vehicle={vehicle} color={car?.color} capacity={carCap} taken={car?.taken ?? []} mine={mySeats} onTap={tapSeat} /></div>
          {!damas && <p className={`mt-3 rounded-xl px-3 py-2.5 text-center text-sm font-semibold ${whole ? 'bg-brand-soft text-brand-ink' : 'bg-gold-soft text-gold-ink'}`}>{whole ? 'Hamma joy sizniki: xohlagan manzilingizga ketasiz.' : 'Hamma joyni olsangiz, xohlagan manzilingizga ketasiz. Aks holda mashina shahar bekatigacha boradi.'}</p>}
        </Overlay>
      )}
      {chat && active && <Chat orderId={active.id} me={profile.id} role="passenger" title={active.assign?.driverName ?? 'Haydovchi'} onClose={() => setChat(false)} />}
      {carOpen && (
        <div className="absolute inset-0 z-[900] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setCarSel(null)}>
          <div role="dialog" aria-label="Bekatda turgan mashina" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-[480px] flex-col gap-3 rounded-t-[26px] bg-white p-5 sm:rounded-[26px]">
            <div className="flex items-center gap-3"><Side v={carOpen.vehicle} c={carOpen.color} w={76} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-xl tracking-wide">{carOpen.plate}</b><span className="block truncate text-[15px] text-ink-2">{carOpen.name}{live.driverOf(carOpen.id) ? `, ${stars(live.driverOf(carOpen.id))}` : ''}</span></span><b className="flex-none text-base text-brand-ink">{carOpen.free} joy</b></div>
            <p className="rounded-2xl bg-brand-soft p-3.5 text-[15px] font-bold leading-snug text-brand-ink">Mashina {carOpen.park}da turibdi. {wayTo(carOpen.id)}. Bekatga o‘zingiz borasiz.</p>
            {carOpen.free > 0 && <div className="flex items-center justify-between"><span className="text-base font-bold">Necha kishi?</span><Stepper label="Necha kishi" value={Math.min(seats, carOpen.free)} min={1} max={carOpen.vehicle === 'yengil' ? Math.min(3, carOpen.free) : carOpen.free} onChange={setSeats} /></div>}
            <button disabled={!carOpen.free || asking || status !== 'ulandi'} onClick={() => callParked(carOpen)} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:opacity-40">{!carOpen.free ? 'Joy qolmadi' : `Joy buyurtma qilish, ${som(Math.min(seats, carOpen.free) * seatPrice(cfg, carOpen.vehicle, cfg.lines.find((l) => l.id === carOpen.lineId)))}`}</button>
            <button onClick={() => setCarSel(null)} className="h-11 text-[15px] font-extrabold text-ink-2">Yopish</button>
          </div>
        </div>
      )}
      {trips && <Trips onOpen={setRide} now={now} rows={history.map((h) => ({ id: h.id, ts: h.ts, price: h.price, t: `${h.from} → ${h.to}`, s: `${h.vehicle === 'damas' ? 'Damas' : 'Yengil avto'}${h.driver ? `, ${h.driver}` : ''}` }))} onClose={() => setTrips(false)} />}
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
            <div className="flex items-center gap-3 rounded-2xl bg-bg p-4">
              <span className="min-w-0 flex-1"><span className="block text-[13px] font-bold text-ink-3">Mening mahallam</span><span className="block truncate text-base font-extrabold">{profile.mahalla ?? 'Tanlanmagan'}</span><span className="text-[13px] text-ink-2">{districtName(profile.districtId)}</span></span>
              <button disabled={!!active} onClick={() => { setMenu(false); setEditMfy(true); }} className="h-11 rounded-xl bg-brand-soft px-4 text-sm font-extrabold text-brand-ink disabled:opacity-40">O‘zgartirish</button>
            </div>
            <div className="rounded-2xl bg-bg p-4">
              <span className="block text-[13px] font-bold text-ink-3">Uy manzilim</span>
              <span className="block text-base font-extrabold">{home ? home.label.replace(/^Uy: /, '') : 'Kiritilmagan'}</span>
              <div className="mt-3 flex flex-wrap gap-2">
                {gps.pos && <button onClick={() => { saveHome(gps.pos!); flash('Uy manzili saqlandi.'); setMenu(false); }} className="h-11 rounded-xl bg-brand-soft px-4 text-sm font-extrabold text-brand-ink">Hozir turgan joyim — uyim</button>}
                {pickup && <button onClick={() => { saveHome(pickup); flash('Uy manzili saqlandi.'); setMenu(false); }} className="h-11 rounded-xl bg-brand-soft px-4 text-sm font-extrabold text-brand-ink">Tanlangan minish joyi — uyim</button>}
                {home && <button onClick={() => { setHome(null); kv.set(HOME, null); }} className="h-11 rounded-xl px-3 text-sm font-bold text-red-700">O‘chirish</button>}
              </div>
            </div>
            <button disabled={!!active} onClick={() => nav('/kirish/passenger')} className="flex items-center gap-3 rounded-2xl bg-bg p-4 text-left disabled:opacity-60"><span className="min-w-0 flex-1"><span className="block text-[13px] font-bold text-ink-3">Telefon raqamim</span><span className="block text-base font-extrabold">{profile.phone ? showPhone(profile.phone) : 'Kiritilmagan'}</span></span><span className="flex-none text-sm font-extrabold text-brand-ink">O‘zgartirish</span></button>
            {live.ratingOf(profile.id) && <p className="rounded-2xl bg-bg p-4 text-[15px] font-bold">Haydovchilar bahosi: {stars(live.ratingOf(profile.id))}</p>}
            <Prefs view={narrow} />
            <button onClick={() => { setMenu(false); setTrips(true); }} className="flex min-h-14 items-center gap-3 rounded-2xl bg-bg px-4 text-left"><Icon name="list" className="flex-none text-brand-ink" /><span className="min-w-0 flex-1 leading-tight"><b className="block text-base">Safarlar</b><span className="text-[13px] text-ink-2">Bugungi, haftalik, oylik, yillik</span></span><Icon name="next" className="flex-none text-ink-3" /></button>
            {active ? <p className="mt-4 text-sm text-ink-3">Hisobdan chiqish uchun avval buyurtmani yakunlang yoki bekor qiling.</p>
              : <div className="mt-4"><ConfirmButton confirmText="Ha, chiqaman" onConfirm={() => { live.setProfile(null); nav('/', { replace: true }); }} className="h-12 w-full rounded-xl border-[1.5px] border-line text-sm font-extrabold">Hisobdan chiqish</ConfirmButton></div>}
            <p className="text-center text-[13px] text-ink-3">Versiya {VERSION}</p>
          </div>
        </Overlay>
      )}
    </div>
  );
}

const clean = (p: Place): Place => ({ lat: p.lat, lng: p.lng, label: /^Uy/.test(p.label) ? describe(p) : p.label });
const zoomFor = (m: number) => Math.max(12.5, Math.min(16, Math.log2((58_600 * Math.min(130, window.innerWidth * 0.33)) / Math.max(m, 50))));
const strip = ({ state: _s, assign: _a, offer: _o, declined: _d, expired: _e, ...o }: OrderView) => o;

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
/** Safar holati so'z bilan: ikkala ko'rinishda ham bir xil */
function tripText({ o, opposite, walkNow, now, eta, lead, offerDist }: { o: OrderView; opposite: number; walkNow: { m: number; sec: number } | null; now: number; eta: RouteResult | null; lead: number | null; offerDist: number | null }) {
  const wait = Math.max(0, Math.floor((now - o.ts) / 1000));
  const left = walkNow ?? (o.walk && { m: o.walk.m, sec: Math.max(60, o.walk.sec - (now - o.ts) / 1000) });
  const there = !left || left.m <= 80; // bekatga yetib borgan
  const T: Record<string, [string, string]> = {
    waiting: ['Haydovchi qidirilmoqda', o.want && o.offer?.to === o.want ? `${o.pickup.label}da turgan haydovchi javobini kutyapmiz.` : offerDist != null ? `${fmtKm(offerDist)} naridagi haydovchi javobini kutyapmiz.` : o.declined.length ? 'Haydovchilar hozircha olmadi. Birozdan keyin yana so‘raymiz.' : o.dir ? noCar(o.dir, opposite) : 'Hozir bo‘sh haydovchi yo‘q. Chiqishi bilan buyurtma unga boradi.'],
    taken: lead ? [`Taxminan ${fmtMin(lead)}da keladi`, 'Haydovchi hozir oldingi safarini tugatyapti, keyin sizni oladi.'] : [eta ? `${fmtMin(eta.seconds)}da yetib keladi` : 'Haydovchi yo‘lda', eta ? `Sizgacha ${fmtKm(eta.meters)} qoldi.` : 'Haydovchi sizga kelyapti.'],
    arrived: !o.assign?.park ? ['Haydovchi yetib keldi', 'Raqamini tekshirib o‘tiring, keyin «Ketdik»ni bosing.']
      : there ? ['Mashina shu bekatda', 'Raqamini tekshirib o‘tiring, keyin «Ketdik»ni bosing.']
      : ['Siz bekatga borishingiz kerak', `Mashina ${o.pickup.label}da kutyapti${left ? `: ${fmtKm(left.m)}, ${Math.max(1, Math.round(left.sec / 60))} daqiqa piyoda` : ''}.`],
    riding: [eta ? `${fmtMin(eta.seconds)}da yetasiz` : 'Yo‘ldasiz', eta ? `${fmtKm(eta.meters)} qoldi. ${o.drop.label}` : o.drop.label],
    done: ['Yetib keldingiz', 'Haydovchiga naqd to‘lang.'],
  };
  const [t, d] = T[o.state] ?? ['', ''];
  return { wait, left, there, t, d };
}
function Active({ onTurn, opposite, o, line, split, onSplit, walkNow, now, eta, lead, rating, stale, unread, offerDist, onComing, onCall, onChat, onCancel, onGo, onRate, rated, onNew }: {
  rated?: Star['p'];
  onTurn: (() => void) | null; opposite: number;
  onComing: () => void;
  o: OrderView; line: Line | null; split: { n: number; rest: number; eta: number } | null; onSplit: () => void; walkNow: { m: number; sec: number } | null; now: number; eta: RouteResult | null; lead: number | null; rating: { avg: number } | null; stale: boolean; unread: number; offerDist: number | null;
  onCall: () => void; onChat: () => void; onCancel: () => void; onGo: () => void; onRate: (r: number) => void; onNew: () => void;
}) {
  const { wait, there, t, d } = tripText({ o, opposite, walkNow, now, eta, lead, offerDist });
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
        <p className="text-sm font-semibold text-ink-2">{line ? `${lineTitle(line)}. ` : ''}{o.pickup.label} → {o.drop.label}</p>
      )}
      {o.dir && o.state !== 'done' && o.state !== 'riding' && (
        <div className="flex items-center gap-3 rounded-2xl bg-brand-soft py-2 pl-3.5 pr-2">
          <b className="min-w-0 flex-1 text-[17px] text-brand-ink">Siz {o.dir === 'toCity' ? 'shaharga' : 'mahallaga'} ketyapsiz</b>
          {onTurn && <button onClick={onTurn} className="h-11 flex-none rounded-xl bg-white px-3 text-sm font-extrabold">Almashtirish</button>}
        </div>
      )}
      {split && (
        <div className="flex flex-col gap-2.5 rounded-2xl bg-gold-soft p-3.5">
          <p className="text-[15px] font-bold text-gold-ink">{o.seats} kishi birga sig‘adigan mashina hozir yo‘q. {split.n} ta joyi bor mashina {fmtMin(split.eta)} narida. {split.n} kishi shunda ketsin, qolgan {split.rest} kishiga boshqa mashina qidiramizmi?</p>
          <button onClick={onSplit} className="h-12 rounded-xl bg-navy text-[15px] font-extrabold text-white">Ha, {split.n} va {split.rest} kishiga bo‘lish</button>
          <p className="text-[13px] text-gold-ink">Bosmasangiz, hammangiz sig‘adigan mashinani kutamiz.</p>
        </div>
      )}
      {o.state !== 'done' && <div className="flex justify-between text-[15px]"><span className="text-ink-2">{o.seats} kishi{(o.assign?.seatIds ?? o.seatIds)?.length ? `, ${(o.assign?.seatIds ?? o.seatIds)!.join(', ')}-joy` : ''}, naqd</span><b>{som(o.price)}</b></div>}
      {(o.state === 'taken' || o.state === 'arrived') && <div className={o.state === 'taken' ? 'grid grid-cols-2 gap-2' : 'grid'}>{o.state === 'taken' && <WaitAsk orderId={o.id} me={o.pid} />}{!o.assign?.park && (o.coming ? <p role="status" className="flex h-14 items-center justify-center gap-2 rounded-xl bg-brand-soft text-[15px] font-extrabold text-brand-ink"><Icon name="check" size={18} />Hozir chiqasiz</p>
        : <button onClick={onComing} className="flex h-14 items-center justify-center gap-2 rounded-xl2 border-2 border-brand text-base font-extrabold"><Icon name="walk" size={20} />Hozir chiqaman</button>)}</div>}
      {o.state === 'arrived' && (!o.assign?.park || there) && <button onClick={onGo} className="h-[58px] rounded-xl2 bg-brand text-lg font-extrabold text-ink">Ketdik</button>}
      {(o.door || o.come) && o.state !== 'done' && <p className="-mt-1 text-[13px] text-ink-2">{o.door ? `Shundan ${som(o.door.fee)} ${o.dir === 'toMahalla' ? 'uyingizgacha olib borgani' : 'uydan olib ketgani'} uchun.` : `Shundan ${som(o.come!)} mashina kelishi uchun.`}</p>}
      {o.state === 'done' && (
        <>
          <div className="rounded-2xl bg-brand-soft py-4 text-center text-brand-ink"><span className="block text-[15px] font-bold">To‘laysiz</span><b className="block text-[42px] leading-tight">{som(o.price)}</b></div>
          <div className="flex items-center justify-between rounded-2xl bg-bg px-3 py-2">
            <span className="text-[15px] font-bold">{o.assign?.rating ? 'Rahmat!' : 'Haydovchini baholang'}</span>
            {rated ? <b className="py-2 text-lg text-brand-ink">★ {average(rated).toFixed(1).replace('.', ',')}</b> : <Stars value={o.assign?.rating} onPick={onRate} />}
          </div>
          <button onClick={onNew} className="h-[58px] rounded-xl2 bg-brand text-base font-extrabold text-ink">Tayyor</button>
        </>
      )}
      {(o.state === 'waiting' || o.state === 'taken' || o.state === 'arrived') && <ConfirmButton confirmText="Ha, bekor qilinsin" onConfirm={onCancel} className="h-12 w-full rounded-xl text-sm font-extrabold text-red-700">Buyurtmani bekor qilish</ConfirmButton>}
    </div>
  );
}
