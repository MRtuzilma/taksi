// REJALI REYSLAR oynalari: yo'lovchi vaqtiga qarab joy band qiladi, haydovchi ketish vaqtini e'lon qiladi.
import { useEffect, useMemo, useState } from 'react';
import { bookableCars, carsOn, giveSeats, seatPrice } from '../live/dispatch';
import { fmtKm, meters, som } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { LINES_MAX, lineColor, linePath, lineTitle, linesHere, linesNear } from '../live/lines';
import { describe } from '../live/mahallas';
import { noWeather } from '../live/market';
import { planSeats, whenText } from '../live/plans';
import { rideEnds, walkText, type Ends, type Habits } from '../live/ride';
import type { Booking, Direction, LatLng, Line, Place, Plan, Profile, VehicleType, Want } from '../live/types';
import { sideView } from './cars';
import { LineNo, LinePicker } from './LinePicker';
import { LiveMap, type Mark } from './LiveMap';
import { StopSheet } from './Stops';
import { SeatLegend, SeatMap } from './SeatMap';
import { ConfirmButton, Icon, Overlay, Stepper, stars } from './ui';

const Pic = ({ v, c }: { v: Plan['vehicle']; c?: string }) => <span aria-hidden="true" className="block flex-none" style={{ width: 58, height: 34 }} dangerouslySetInnerHTML={{ __html: sideView(v, c) }} />;
const dirText = (d: Direction) => (d === 'toCity' ? 'Shaharga' : 'Mahallaga');
function DirTabs({ dir, onChange }: { dir: Direction; onChange: (d: Direction) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-soft p-1">
      {(['toCity', 'toMahalla'] as const).map((d) => <button key={d} aria-pressed={dir === d} onClick={() => onChange(d)} className={`h-11 rounded-[11px] text-[15px] font-extrabold ${dir === d ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{dirText(d)}</button>)}
    </div>
  );
}

const DAYS = (now: number) => [0, 1, 2, 3].map((n) => { const d = new Date(now); d.setDate(d.getDate() + n); return n === 0 ? 'Bugun' : n === 1 ? 'Ertaga' : `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`; });
const atOf = (now: number, day: number, time: string) => { const [h, m] = time.split(':').map(Number); const d = new Date(now); d.setDate(d.getDate() + day); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); };
/** Kun va soat tanlash */
function When({ now, day, time, onDay, onTime }: { now: number; day: number; time: string; onDay: (n: number) => void; onTime: (t: string) => void }) {
  return (
    <>
      <div className="grid grid-cols-4 gap-2">{DAYS(now).map((t, n) => <button key={n} aria-pressed={day === n} onClick={() => onDay(n)} className={`h-11 rounded-xl text-sm font-extrabold ${day === n ? 'bg-navy text-white' : 'border-[1.5px] border-line'}`}>{t}</button>)}</div>
      <label className="flex items-center justify-between gap-3"><span className="text-[15px] font-bold">Ketish vaqti</span><input type="time" value={time} onChange={(e) => onTime(e.target.value)} className="h-14 w-44 rounded-xl border-2 border-line bg-white px-3 text-center text-[22px] font-extrabold outline-none focus:border-brand" /></label>
    </>
  );
}

/** Yarim soatlik vaqtlar: 5:00 dan 21:30 gacha, o'tib ketgani chiqmaydi */
const slots = (now: number, day: number) => Array.from({ length: 34 }, (_, i) => atOf(now, day, `${5 + Math.floor(i / 2)}:${i % 2 ? '30' : '00'}`)).filter((t) => t > now + 15 * 60_000);
const clock = (t: number) => whenText(t).split(', ')[1];
/** Yozilgan yo'lovchining joyi va telefoni ketishga shuncha qolganda ochiladi */
export const REVEAL = 30 * 60_000;

/** Joyni xaritadan belgilash: belgi o'rtada turadi, xarita suriladi. O'zi turgan joy ko'k nuqta bo'lib ko'rinib turadi. */
function PointPick({ title, at, gps, line, onPick, onClose }: { title: string; at: LatLng; gps: LatLng | null; line: Line | null; onPick: (p: Place) => void; onClose: () => void }) {
  const [c, setC] = useState<Place | null>(null);
  const [pts, setPts] = useState<LatLng[] | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => { let off = false; if (line) linePath(line).then((r) => !off && setPts(r.points)); return () => { off = true; }; }, [line]);
  const net = useMemo(() => (line && pts ? [{ id: line.id, pts, color: lineColor(line), no: line.no }] : []), [line, pts]);
  const marks = useMemo<Mark[]>(() => (gps ? [{ id: 'me', ...gps, kind: 'me' }] : []), [gps?.lat, gps?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="absolute inset-0 z-[960]">
      <Overlay title={title} onClose={onClose} footer={<div className="flex flex-col gap-2.5"><b className="truncate text-lg">{c?.label ?? '…'}</b><button disabled={!c} onClick={() => c && onPick(c)} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:opacity-50">Shu joyni tanlash</button></div>}>
        <div className="relative -mx-4 -mb-6 h-[calc(100%+24px)] min-h-[260px] overflow-hidden">
          <LiveMap marks={marks} net={net} centerOn={{ ...(n && gps ? gps : at), key: 'p' + n, zoom: 16 }} onLocate={gps ? () => setN(n + 1) : undefined}
            onCenter={(p, street) => setC({ ...p, label: [street, describe(p)].filter(Boolean).join(', ') })} />
        </div>
      </Overlay>
    </div>
  );
}

/** OLDINDAN BAND QILISH: qayerdan chiqib, qayerda tushishini belgilaydi, keyin reys yoki shu yo'nalishdagi mashinani tanlaydi. */
export function PassengerPlans({ dir0, rides: hasRides, me, point, gps, inCity, village, line: line0, vehicle: v0, habits, onLearn, onCall, start, onClose }: { dir0: Direction; rides: VehicleType | null; onCall: (p: Plan) => void; habits: Habits; onLearn: (lineId: string, dir: Direction, key: string) => void; me: Profile; point: Place | null; gps: LatLng | null; inCity: boolean; village: Place | null; line: Line | null; vehicle: VehicleType; /** darhol ochiladigan reys */ start?: string | null; onClose: () => void }) {
  const live = useLive();
  const { cfg, now } = live, plans = live.plans.filter((p) => live.shareOf(p.driverId) > 0 || live.bookings(p.id).some((b) => b.pid === me.id)), drivers = live.drivers.filter((d) => live.shareOf(d.id) > 0);
  const [dir, setDir] = useState<Direction>(dir0);
  const [vehicle, setVehicle] = useState(hasRides ?? v0);
  const [home, setHome] = useState<Place | null>(inCity && dir0 === 'toMahalla' ? village : point ?? village); // mahalla tomondagi joy
  const [town, setTown] = useState<Place | null>(inCity && dir0 === 'toMahalla' ? point : null); // shahar tomondagi joy (tanlanmasa, shahar bekati)
  const [lineId, setLineId] = useState(line0?.id);
  const [pick, setPick] = useState<'home' | 'town' | null>(null);
  const [lineSheet, setLineSheet] = useState(false);
  const [openId, setOpen] = useState<string | null>(start ?? null);
  const [carId, setCar] = useState<string | null>(null);
  const [want, setWant] = useState<number[]>([]);
  const [n, setN] = useState(1);
  const [day, setDay] = useState(new Date().getHours() < 17 ? 0 : 1);
  const [time, setTime] = useState(() => { const h = new Date().getHours(); return h < 17 ? `${String(h + 2).padStart(2, '0')}:00` : '08:00'; });
  const [ends, setEnds] = useState<Ends | null>(null);
  const [stop, setStop] = useState<string | null>(null); // o'zi tanlagan bekat
  const [stopSheet, setStopSheet] = useState(false);
  const [wDay, setWDay] = useState(() => (slots(Date.now(), 0).length ? 0 : 1));
  const [sent, setSent] = useState(false);
  const [slot, setSlot] = useState<number | null>(null);
  const [part, setPart] = useState(0); // ertalab, kunduzi, kechqurun
  const [kindW, setKindW] = useState<VehicleType | null>(null); // farqi yo'q, Damas yoki yengil
  const [tab, setTab] = useState<'vaqt' | 'reys'>('reys'); // avval haydovchilar tuzgan tayyor reyslar
  const near = linesHere(linesNear(cfg.lines, home, me.mahallaId)).map((x) => x.line).slice(0, LINES_MAX);
  const line = cfg.lines.find((l) => l.id === lineId) ?? near[0] ?? null;
  useEffect(() => { if (line && !carsOn(line)) { setVehicle('damas'); setKindW('damas'); } else setKindW(null); }, [line?.id, line?.car]); // admin yengil avtolarni bu yo'nalishga qo'shmagan
  const a: Place | null = dir === 'toCity' ? home : town ?? line?.city ?? null, b: Place | null = dir === 'toCity' ? town ?? line?.city ?? null : home;
  const info = (p: Plan) => { const s = planSeats(p, live.bookings(p.id)); return { ...s, mine: s.list.find((x) => x.pid === me.id) }; };
  const open = plans.find((p) => p.id === openId) ?? null;
  const oLine = open ? cfg.lines.find((l) => l.id === open.lineId) ?? null : line;
  const kind = open?.vehicle ?? vehicle, way = open?.dir ?? dir;
  const sig = (p: LatLng | null) => (p ? `${p.lat.toFixed(5)},${p.lng.toFixed(5)}` : '');
  useEffect(() => {
    let off = false;
    setEnds(null);
    if ((open || carId || slot) && oLine && a && b) rideEnds(oLine, way, kind, a, b, habits, stop).then((e) => !off && setEnds(e));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id, carId, !!slot, stop, sig(a), sig(b), oLine?.id, way, kind]);
  // To'lgan reys boshqalarga ko'rinmaydi, o'zim yozilganim esa doim ko'rinadi. Vaqti bo'yicha.
  const rows = plans.map((p) => ({ p, i: info(p), l: cfg.lines.find((x) => x.id === p.lineId) })).filter((x) => x.l);
  const mine = rows.filter((x) => x.i.mine), asks = live.asks.filter((x) => x.pid === me.id && x.state === 'sent');
  // Vaqtga yozilganlar: necha kishi ekani hammaga, kimligi faqat qabul qilgan haydovchiga
  const PARTS = [['Ertalab', 5, 11], ['Kunduzi', 12, 16], ['Kechqurun', 17, 21]] as const;
  const inPart = (k: number) => slots(now, wDay).filter((t) => { const h = new Date(t).getHours(); return h >= PARTS[k][1] && h <= PARTS[k][2]; });
  const partNow = inPart(part).length ? part : [0, 1, 2].find((k) => inPart(k).length) ?? 0;
  const pickBtn = (on: boolean) => `h-12 rounded-xl border-2 text-[15px] font-extrabold disabled:opacity-40 ${on ? 'border-brand bg-brand-soft' : 'border-line'}`;
  const free = rows.filter((x) => !x.i.mine && x.i.free > 0 && x.p.at > now && x.p.dir === dir && x.p.lineId === line?.id), list0 = free.length;
  /** Tanlangan vaqtga yaqin (20 daqiqa) tayyor reyslar */
const closeTo = (t: number, l: string | undefined, d: Direction, v?: VehicleType | null) => rows.filter((x) => !x.i.mine && x.i.free > 0 && x.p.at > now && x.p.lineId === l && x.p.dir === d && Math.abs(x.p.at - t) <= 20 * 60_000 && (!v || x.p.vehicle === v)).sort((x, y) => Math.abs(x.p.at - t) - Math.abs(y.p.at - t) || Number(y.p.vehicle === 'damas') - Number(x.p.vehicle === 'damas'));
  const rides = slot ? closeTo(slot, line?.id, dir) : [];
  // Taklif ekrandan pastda qolib ketmasin
  useEffect(() => { if (slot) document.getElementById('ug-taklif')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [slot]);
  /** Reysni ochadi: kerakli joylar oldindan belgilangan bo'ladi */
  const take = (p: Plan, k: number) => { const i = info(p); setOpen(p.id); setStop(null); setWant(Array.from({ length: p.capacity }, (_, x) => x + 1).filter((x) => !i.taken.includes(x)).slice(0, k)); };
  /** TAKLIF: tanlangan vaqtda haydovchi o'zi reys qo'ygan bo'lsa */
  const offer = ({ p, i }: (typeof rows)[number], k: number) => (
    <div key={'t' + p.id} className="flex flex-col gap-2.5 rounded-2xl border-2 border-brand bg-brand-soft p-3">
      <div className="flex items-center gap-3"><Pic v={p.vehicle} c={p.color} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[17px]">{clock(p.at)} da {p.vehicle === 'damas' ? 'Damas' : 'yengil avto'} ketadi</b><span className="mt-0.5 block text-[15px] font-extrabold text-brand-ink">{i.free} ta bo‘sh joy bor</span><span className="block truncate text-[13px] text-ink-2">{p.driverName}, {p.plate}</span></span></div>
      <button onClick={() => take(p, Math.min(k, i.free))} className="h-12 rounded-xl bg-brand text-[15px] font-extrabold text-ink">{i.free < k ? `${i.free} kishiga joy olish` : 'Shu mashinadan joy olish'}</button>
    </div>
  );
  const myWants = live.wants.filter((w) => w.pid === me.id);
  const heads = (t: number) => live.wants.filter((w) => w.at === t && w.lineId === line?.id && w.dir === dir).reduce((x, w) => x + w.seats, 0);
  const cars = line && a ? bookableCars(vehicle, line.id, dir, a, drivers, now) : [];
  const car = cars.find((d) => d.id === carId) ?? drivers.find((d) => d.id === carId) ?? null;

  const card = ({ p, i, l }: (typeof rows)[number]) => (
    <button key={p.id} onClick={() => { setOpen(p.id); setWant([]); setStop(null); }} className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left ${i.mine ? 'border-brand bg-brand-soft' : 'border-line'}`}>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[19px] font-extrabold">{whenText(p.at, now)}</span>
        <span className="mt-1 block truncate text-[15px] font-bold">{l!.no}-yo‘nalish, {dirText(p.dir).toLowerCase()}</span>
        <span className="block truncate text-[13px] text-ink-2">{p.driverName}, {p.plate}</span>
        {i.mine && <span className="mt-1 block text-[13px] font-extrabold text-brand-ink">Sizniki: {i.mine.seats.join(', ')}-joy</span>}
      </span>
      <span className="flex flex-none flex-col items-end gap-1"><Pic v={p.vehicle} c={p.color} /><span className="text-[13px] font-extrabold">{i.free ? `${i.free} joy bo‘sh` : 'To‘ldi'}</span><span className="text-[13px] text-ink-2">{som(seatPrice(noWeather(cfg), p.vehicle, l))}</span></span>
    </button>
  );
  /** Qayerdan chiqib, qayerda tushadi. Bosilsa, xaritadan o'zgartiriladi. */
  const points = (
    <div className="overflow-hidden rounded-2xl border-[1.5px] border-line">
      {([[a, 'Qayerdan chiqasiz?', dir === 'toCity' ? 'home' : 'town'], [b, 'Qayerda tushasiz?', dir === 'toCity' ? 'town' : 'home']] as const).map(([p, t, k], i) => (
        <button key={k} onClick={() => setPick(k)} className={`flex min-h-[56px] w-full items-center gap-3 px-3.5 text-left ${i ? 'border-t border-line' : ''}`}>
          <span className={`h-3.5 w-3.5 flex-none ${i ? 'rounded-[4px] bg-navy' : 'rounded-full border-[4px] border-brand'}`} />
          <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13px] font-semibold text-ink-3">{t}</span><span className="block truncate text-[15px] font-extrabold">{p?.label ?? 'Xaritadan belgilang'}</span></span>
          <span className="flex flex-none items-center gap-1 text-sm font-extrabold text-brand-ink"><Icon name="map" size={18} />Xarita</span>
        </button>
      ))}
    </div>
  );
  const board = ends && ends.walk ? (
    <button onClick={() => setStopSheet(true)} className="mt-3 flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-brand-soft px-3.5 py-2 text-left"><Icon name="pin" size={20} className="flex-none text-brand-ink" /><span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-extrabold">{ends.pickup.label}</span><span className="text-[13px] text-ink-2">Shu yerda minasiz: {fmtKm(ends.walk.m)}, {walkText(ends.walk.m, ends.walk.sec)}</span></span><span className="flex-none text-sm font-extrabold text-brand-ink">Bekatlar</span></button>
  ) : null;
  const sheets = (
    <>
      {pick && <PointPick title={(pick === 'home') === (dir === 'toCity') ? 'Qayerdan chiqasiz?' : 'Qayerda tushasiz?'} gps={gps} line={oLine} at={(pick === 'home' ? home : town ?? oLine?.city) ?? gps ?? { lat: 41.55, lng: 60.63 }} onClose={() => setPick(null)} onPick={(p) => { if (pick === 'home') { setHome(p); if (!open && !carId) setLineId(undefined); } else setTown(p); setStop(null); setPick(null); }} />}
      {stopSheet && a && oLine && <div className="absolute inset-0 z-[960]"><StopSheet line={oLine} dir={way} from={a} pickup={ends?.pickup} habits={habits} onPick={(o) => { setStop(o.key); setStopSheet(false); }} onClose={() => setStopSheet(false)} /></div>}
      {lineSheet && <div className="absolute inset-0 z-[960]"><LinePicker title="Yo‘nalishlar" lines={cfg.lines} at={home} mfy={me.mahallaId} current={line?.id} onPick={(l) => { setLineId(l.id); setLineSheet(false); }} onClose={() => setLineSheet(false)} /></div>}
    </>
  );

  if (open && oLine) {
    const i = info(open), one = seatPrice(noWeather(cfg), open.vehicle, oLine), seats = i.mine ? i.mine.seats : want.filter((s) => !i.taken.includes(s));
    return (<>
      <Overlay title={whenText(open.at, now)} onClose={() => setOpen(null)} footer={i.mine
        ? <ConfirmButton confirmText="Ha, joyimni bo‘shataman" onConfirm={() => { live.clearBooking(open.id, me.id); setOpen(null); }} className="h-14 w-full rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold text-red-700">Bormayman, joyimni bo‘shatish</ConfirmButton>
        : <button disabled={!seats.length || !ends || live.status !== 'ulandi'} onClick={() => { if (!ends) return; live.wants.filter((w) => w.pid === me.id && w.lineId === open.lineId && w.dir === open.dir && Math.abs(w.at - open.at) <= 20 * 60_000).forEach((w) => live.clearWant(w.id)); /* o'zi yozilgan so'rov endi kerak emas */ live.publishBooking({ planId: open.id, pid: me.id, name: me.name, pk: live.pub, seatIds: seats, pickup: ends.pickup, drop: ends.drop, walk: ends.walk && { m: ends.walk.m, sec: ends.walk.sec }, price: one * seats.length, ts: Date.now() }); if (stop) onLearn(oLine.id, open.dir, stop); setOpen(null); }} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{!a || !b ? 'Chiqadigan joyni belgilang' : seats.length ? `${seats.length} joyni band qilish, ${som(one * seats.length)}` : 'Joyni tanlang'}</button>}>
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-bg p-3"><LineNo no={oLine.no} color={lineColor(oLine)} /><span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-base">{oLine.name}, {dirText(open.dir).toLowerCase()}</b><span className="text-[13px] text-ink-2">{open.driverName}, {open.plate}</span></span><Pic v={open.vehicle} c={open.color} /></div>
        {i.mine && open.note && <p className="mb-3 rounded-2xl bg-brand-soft p-3.5 text-[15px] font-bold">{open.driverName}: {open.note.text}</p>}
        {i.mine && open.pk && <button onClick={() => onCall(open)} className="mb-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-line text-[15px] font-extrabold"><Icon name="phone" size={18} />Haydovchiga qo‘ng‘iroq</button>}
        {i.mine ? <p className="text-[15px] text-ink-2">Chiqadigan joyingiz: <b className="text-ink">{i.mine.pickup.label}</b>. Tushadigan joyingiz: <b className="text-ink">{i.mine.drop.label}</b>.</p> : <>{points}{board}</>}
        <div className="my-3"><SeatLegend mine="Sizniki" /></div>
        <SeatMap vehicle={open.vehicle} color={open.color} capacity={open.capacity} taken={i.taken.filter((s) => !i.mine?.seats.includes(s))} mine={seats} onTap={i.mine ? undefined : (x) => setWant((w) => (w.includes(x) ? w.filter((y) => y !== x) : [...w, x].sort((y, z) => y - z)))} />
      </Overlay>{sheets}</>
    );
  }
  if (car && line) {
    const one = seatPrice(noWeather(cfg), vehicle, line), at = atOf(now, day, time), cap = car.capacity;
    const bad = !time ? 'Vaqtni tanlang' : at < now + 10 * 60_000 ? 'Kamida 10 daqiqadan keyingi vaqtni tanlang' : !a || !b ? 'Chiqadigan joyni belgilang' : !ends ? 'Hisoblanmoqda…' : live.status !== 'ulandi' ? 'Internet kutilmoqda…' : null;
    return (<>
      <Overlay title="Bron so‘rovi" onClose={() => setCar(null)} footer={<button disabled={!!bad} onClick={() => {
        if (bad || !ends) return;
        live.publishAsk({ id: newId('a'), pid: me.id, pname: me.name, pk: live.pub, driverId: car.id, driverName: car.name, plate: car.plate, vehicle, color: car.color, lineId: line.id, dir, seats: n, pickup: ends.pickup, drop: ends.drop, walk: ends.walk && { m: ends.walk.m, sec: ends.walk.sec }, price: one * n, at, state: 'sent', ts: Date.now() });
        setCar(null);
      }} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{bad ?? `Haydovchidan so‘rash, ${som(one * n)}`}</button>}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 rounded-2xl bg-bg p-3"><Pic v={car.vehicle} c={car.color} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-lg">{car.plate}</b><span className="text-[13px] text-ink-2">{car.name}{live.driverOf(car.id) ? `, ${stars(live.driverOf(car.id))}` : ''}. {line.no}-yo‘nalish, {dirText(dir).toLowerCase()}</span></span></div>
          <h2 className="text-lg font-extrabold">Qachon ketasiz?</h2>
          <When now={now} day={day} time={time} onDay={setDay} onTime={setTime} />
          <div className="flex items-center justify-between"><span className="text-[15px] font-bold">Necha kishi</span><Stepper label="Necha kishi" value={n} min={1} max={cap} onChange={setN} /></div>
          {points}
        </div>
        {board}
        <p className="mt-3 text-[15px] text-ink-2">Haydovchi rozi bo‘lsa, joyingiz band bo‘ladi va xabar keladi.</p>
      </Overlay>{sheets}</>
    );
  }
  return (<>
    <Overlay title="Oldindan band qilish" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {mine.map(card)}
        {myWants.map((w) => { const x = closeTo(w.at, w.lineId, w.dir, w.v)[0]; return (<div key={w.id} className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3 rounded-2xl border-2 border-brand bg-brand-soft p-3">
            <span className="min-w-0 flex-1 leading-tight"><b className="block text-[19px]">{whenText(w.at, now)}</b><span className="block text-[13px] text-ink-2">{w.seats} kishi, {dirText(w.dir).toLowerCase()}{w.v ? `, ${w.v === 'damas' ? 'Damas' : 'yengil avto'}` : ''}. Haydovchi kutilyapti</span></span>
            <button onClick={() => live.clearWant(w.id)} className="h-11 flex-none rounded-xl bg-white px-3 text-sm font-extrabold shadow-md">Bekor</button>
          </div>
          {x && offer(x, w.seats)}
        </div>); })}
        {asks.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-2xl bg-gold-soft p-3">
            <Pic v={x.vehicle} c={x.color} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[17px]">{whenText(x.at, now)}</b><span className="block truncate text-[13px] text-gold-ink">{x.plate}, haydovchi javobi kutilyapti</span></span>
            <button onClick={() => live.clearAsk(x.id)} className="h-11 flex-none rounded-xl bg-white px-3 text-sm font-extrabold shadow-md">Bekor</button>
          </div>
        ))}
        {sent && myWants.length > 0 && <p role="status" className="text-[15px] font-bold text-brand-ink">Yozildingiz. Haydovchi qabul qilsa, xabar beramiz.</p>}
        <div role="tablist" className="grid grid-cols-2 gap-2">{([['reys', 'Tayyor reyslar', list0 ? `${list0} ta reys bor` : 'Haydovchi e’lon qilgan'], ['vaqt', 'O‘zingiz belgilang', 'Vaqtni o‘zingiz tanlaysiz']] as const).map(([k, t, x]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex min-h-[60px] flex-col items-center justify-center rounded-2xl border-2 leading-tight ${tab === k ? 'border-brand bg-brand-soft' : 'border-line'}`}><b className="text-[15px]">{t}</b><span className="text-[13px] text-ink-2">{x}</span></button>)}</div>
        <DirTabs dir={dir} onChange={setDir} />
        {/* Joyi o'zi olinadi (turgan joyi va mahallasi). Faqat aniqlanmagan bo'lsa so'raladi */}
        {(!a || !b) && points}
        {line ? <button onClick={() => setLineSheet(true)} className="flex min-h-[52px] items-center gap-2.5 rounded-2xl border-[1.5px] border-line px-2.5 text-left"><LineNo no={line.no} color={lineColor(line)} /><b className="min-w-0 flex-1 truncate text-[15px]">{line.name}</b><span className="flex flex-none items-center gap-1 text-sm font-extrabold text-brand-ink">Yo‘nalishlar<Icon name="next" size={16} className="rotate-90" /></span></button>
          : <p className="rounded-2xl bg-gold-soft px-3.5 py-3 text-[15px] font-semibold text-gold-ink">{cfg.lines.length ? 'Bu joydan 1 km atrofda yo‘nalish o‘tmaydi. Xaritadan yo‘lga yaqinroq joyni belgilang.' : 'Admin hali yo‘nalish tuzmagan.'}</p>}
        {line && tab === 'vaqt' && (
          <section className="flex flex-col gap-3">
            <h2 className="mt-1 text-lg font-extrabold">1. Qaysi kuni?</h2>
            <div className="grid grid-cols-2 gap-2">{['Bugun', 'Ertaga'].map((t, k) => <button key={t} disabled={!slots(now, k).length} aria-pressed={wDay === k} onClick={() => { setWDay(k); setSlot(null); }} className={pickBtn(wDay === k)}>{t}</button>)}</div>
            <h2 className="mt-1 text-lg font-extrabold">2. Soat nechada?</h2>
            <div className="grid grid-cols-3 gap-1 rounded-[14px] bg-soft p-1">{PARTS.map(([t, h0, h1], k) => <button key={t} disabled={!inPart(k).length} aria-pressed={partNow === k} onClick={() => { setPart(k); setSlot(null); }} className={`flex min-h-12 flex-col items-center justify-center rounded-[11px] leading-tight disabled:opacity-40 ${partNow === k ? 'bg-white shadow-sm' : 'text-ink-2'}`}><b className="text-[15px]">{t}</b><span className="text-[12px]">{h0}:00 – {h1}:30</span></button>)}</div>
            <div role="radiogroup" aria-label="Ketish vaqti" className="grid grid-cols-4 gap-2">
              {inPart(partNow).map((t) => { const h = heads(t); return <button key={t} role="radio" aria-checked={slot === t} onClick={() => setSlot(slot === t ? null : t)} className={`flex h-14 flex-col items-center justify-center rounded-xl border-2 leading-tight ${slot === t ? 'border-brand bg-brand text-ink' : 'border-line'}`}><b className="text-[17px]">{clock(t)}</b>{closeTo(t, line.id, dir).some((x) => Math.abs(x.p.at - t) < 15 * 60_000) ? <span className={`text-[12px] font-extrabold ${slot === t ? '' : 'text-brand-ink'}`}>reys bor</span> : h > 0 && <span className={`text-[12px] font-bold ${slot === t ? '' : 'text-brand-ink'}`}>{h} kishi</span>}</button>; })}
            </div>
            {!slot ? <p className="text-[15px] text-ink-2">Vaqtni bosing. «reys bor» — shu vaqtda ketadigan mashina bor, son esa shu vaqtga yozilgan odamlar.</p> : <>
              {rides.length > 0 && <><b className="mt-1 text-[15px]">Shu vaqtda tayyor mashina bor:</b><div id="ug-taklif" className="flex flex-col gap-2.5">{rides.map((x) => offer(x, n))}</div><p className="text-[15px] font-bold">Yoki boshqa mashina kutib, o‘zingiz yoziling:</p></>}
              <h2 className="mt-1 text-lg font-extrabold">3. Qaysi mashinada?</h2>
              <div role="radiogroup" aria-label="Qaysi mashinada" className="grid grid-cols-3 gap-2">{([[null, 'Farqi yo‘q', 'tezroq topiladi'], ['damas', 'Damas', som(seatPrice(noWeather(cfg), 'damas', line))], ['yengil', 'Yengil', som(seatPrice(noWeather(cfg), 'yengil', line))]] as [VehicleType | null, string, string][]).filter(([v]) => carsOn(line) || v === 'damas').map(([v, t, x]) => <button key={t} role="radio" aria-checked={kindW === v} onClick={() => setKindW(v)} className={`flex min-h-[56px] flex-col items-center justify-center rounded-2xl border-2 leading-tight ${kindW === v ? 'border-brand bg-brand-soft' : 'border-line'}`}><b className="text-[15px]">{t}</b><span className="text-[13px] text-ink-2">{x}</span></button>)}</div>
              <div className="flex items-center justify-between"><span className="text-lg font-extrabold">4. Necha kishi?</span><Stepper label="Necha kishi" value={n} min={1} max={kindW === 'damas' ? 6 : 4} onChange={setN} /></div>
              {board && <div className="-mt-3">{board}</div>}
              <button disabled={!ends || live.status !== 'ulandi' || myWants.some((w) => w.at === slot)} onClick={() => { if (!ends) return; live.publishWant({ id: newId('w'), pid: me.id, name: me.name, pk: live.pub, v: kindW ?? undefined, lineId: line.id, dir, at: slot, seats: n, pickup: ends.pickup, drop: ends.drop, walk: ends.walk && { m: ends.walk.m, sec: ends.walk.sec }, ts: Date.now() }); setSlot(null); setN(1); setSent(true); }} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{myWants.some((w) => w.at === slot) ? 'Bu vaqtga yozilgansiz' : !ends ? 'Hisoblanmoqda…' : `${whenText(slot, now)} ga yozilish`}</button>
              <p className="text-[13px] text-ink-2">Haydovchi qabul qilsa, sizga xabar keladi. Ismingizni faqat qabul qilgan haydovchi, joyingiz va telefoningizni esa ketishga 30 daqiqa qolganda ko‘radi.</p>
            </>}
          </section>
        )}
        {tab === 'reys' && <>
        {line && <>
          <h2 className="mt-1 text-lg font-extrabold">Haydovchilar tuzgan reyslar</h2>
          {free.map(card)}
          {!free.length && <div className="flex flex-col gap-2.5 rounded-2xl bg-soft p-3.5"><p className="text-[15px] font-semibold">Hozircha {dirText(dir).toLowerCase()} reys e’lon qilinmagan.</p><button onClick={() => setTab('vaqt')} className="h-12 rounded-xl bg-brand text-[15px] font-extrabold text-ink">O‘zingiz vaqt belgilang</button></div>}
          <h2 className="mt-1 text-lg font-extrabold">Hozir ishlayotgan mashinalar</h2>
        <div role="radiogroup" aria-label="Mashina turi" className="grid grid-cols-2 gap-2">
          {(['damas', 'yengil'] as const).filter((v) => v === 'damas' || carsOn(line)).map((v) => <button key={v} role="radio" aria-checked={vehicle === v} onClick={() => setVehicle(v)} className={`flex min-h-[56px] items-center gap-2 rounded-2xl border-2 px-2.5 text-left ${vehicle === v ? 'border-brand bg-brand-soft' : 'border-line'}`}><Pic v={v} /><b className="text-[15px]">{v === 'damas' ? 'Damas' : 'Yengil'}</b></button>)}
        </div>
          {cars.map((d) => (
            <button key={d.id} disabled={asks.some((x) => x.driverId === d.id)} onClick={() => { setCar(d.id); setStop(null); setN(1); }} className="flex w-full items-center gap-3 rounded-2xl border-2 border-line p-3 text-left disabled:opacity-50">
              <Pic v={d.vehicle} c={d.color} />
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[17px]">{d.plate}</b><span className="block truncate text-[13px] text-ink-2">{d.name}{live.driverOf(d.id) ? `, ${stars(live.driverOf(d.id))}` : ''}. {d.lineId ? `${dirText(d.dir ?? dir)} ketyapti` : 'Yo‘nalish belgilamagan'}</span></span>
              <span className="flex-none text-right text-[13px] font-extrabold leading-tight">{a ? fmtKm(meters(d, a)) : ''}<span className="block font-semibold text-ink-2">{som(seatPrice(noWeather(cfg), vehicle, line))}</span></span>
            </button>
          ))}
          {!cars.length && <p className="text-[15px] text-ink-2">Hozir {dirText(dir).toLowerCase()} ketadigan {vehicle === 'damas' ? 'Damas' : 'yengil avto'} yo‘q.</p>}
        </>}
        </>}
      </div>
    </Overlay>{sheets}</>
  );
}

/** Qabul qilingan yo'lovchilar: ismi darhol, joyi va telefoni 30 daqiqa qolganda. Hammasiga bitta xabar yozish mumkin. */
function Crew({ plan, list, onCall }: { plan: Plan; list: ReturnType<typeof planSeats>['list']; onCall: (b: Booking) => void }) {
  const live = useLive(), shown = plan.at - live.now < REVEAL;
  const [text, setText] = useState('');
  const send = (t: string) => { const x = t.trim().slice(0, 160); if (x) { live.publishPlan({ ...plan, note: { text: x, ts: Date.now() } }); setText(''); } };
  return (
    <>
      <h2 className="mt-4 text-lg font-extrabold">Yozilganlar</h2>
      {!list.length && <p className="text-[15px] text-ink-3">Hali hech kim yozilmadi.</p>}
      {list.some((b) => b.want) && !shown && <p className="mt-1 rounded-xl bg-soft px-3 py-2.5 text-sm font-semibold">Joyi va telefoni {clock(plan.at - REVEAL)} da ochiladi.</p>}
      {list.map((b) => (
        <div key={b.pid} className="flex items-center gap-3 border-b border-hair py-2.5">
          <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[15px]">{b.name}, {b.seats.length ? `${b.seats.join(', ')}-joy` : 'joy yetmadi'}</b>{(!b.want || shown) && <span className="block text-[13px] text-ink-2">{b.pickup.label}{b.walk ? `, ${walkText(b.walk.m, b.walk.sec)}` : ''}</span>}<span className="block text-[13px] font-bold">{som(b.price)}</span></span>
          {(!b.want || shown) && b.pk && <button aria-label={`${b.name}ga qo‘ng‘iroq`} onClick={() => onCall(b)} className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand text-ink"><Icon name="phone" size={20} /></button>}
        </div>
      ))}
      {list.length > 0 && <div className="mt-4 flex flex-col gap-2 rounded-2xl bg-bg p-3.5">
        <b className="text-[15px]">Hammasiga xabar yozish</b>
        {plan.note && <p className="text-sm text-ink-2">Yuborilgan: {plan.note.text}</p>}
        <div className="flex flex-wrap gap-2">{[`${clock(plan.at)} da yo‘lga chiqaman`, 'Bekatda tayyor turing', '10 daqiqa kechikaman'].map((t) => <button key={t} onClick={() => send(t)} className="h-10 rounded-full bg-brand-soft px-3.5 text-sm font-bold text-brand-ink">{t}</button>)}</div>
        <div className="flex gap-2"><input value={text} maxLength={160} onChange={(e) => setText(e.target.value)} placeholder="Masalan: 6:30 da haydayman" aria-label="Xabar matni" className="h-12 min-w-0 flex-1 rounded-xl border-[1.5px] border-line px-3 text-[15px] font-semibold outline-none focus:border-brand" /><button disabled={!text.trim() || live.status !== 'ulandi'} onClick={() => send(text)} aria-label="Yuborish" className="flex h-12 w-14 flex-none items-center justify-center rounded-xl bg-brand text-ink disabled:opacity-40"><Icon name="send" size={20} /></button></div>
      </div>}
    </>
  );
}

/** Band o'rindiq egasi: ismi, minadigan bekati va xaritadagi joyi */
function SeatWho({ b, plan, line, onCall, onClose }: { b: ReturnType<typeof planSeats>['list'][number]; plan: Plan; line: Line | null; onCall: () => void; onClose: () => void }) {
  const live = useLive(), shown = !b.want || plan.at - live.now < REVEAL;
  const [pts, setPts] = useState<LatLng[] | null>(null);
  useEffect(() => { let off = false; if (line) linePath(line).then((r) => !off && setPts(r.points)); return () => { off = true; }; }, [line]);
  const net = useMemo(() => (line && pts ? [{ id: line.id, pts, color: lineColor(line), no: line.no }] : []), [line, pts]);
  const marks = useMemo<Mark[]>(() => [{ id: 'pk', lat: b.pickup.lat, lng: b.pickup.lng, kind: 'hail', label: b.pickup.label }], [b.pickup.lat, b.pickup.lng, b.pickup.label]);
  return (
    <div className="absolute inset-0 z-[960]">
      <Overlay title={`${b.seats.join(', ')}-joy`} onClose={onClose} footer={shown && b.pk ? <button onClick={onCall} className="flex h-14 w-full items-center justify-center gap-2.5 rounded-xl2 bg-brand text-base font-extrabold text-ink"><Icon name="phone" size={20} />Qo‘ng‘iroq qilish</button> : null}>
        <div className="flex h-full flex-col gap-3">
          <div><b className="block text-xl">{b.forName ?? b.name}, {b.seats.length} kishi</b><span className="text-[15px] text-ink-2">{som(b.price)}</span></div>
          {shown ? <>
            <div className="flex items-center gap-3 rounded-2xl bg-brand-soft p-3.5"><Icon name="pin" size={20} className="flex-none text-brand-ink" /><span className="min-w-0 leading-tight"><span className="block text-[13px] text-ink-2">Shu yerda minadi</span><b className="block text-base">{b.pickup.label}</b><span className="block text-[13px] text-ink-2">Tushadi: {b.drop.label}</span></span></div>
            <div className="relative min-h-[280px] flex-1 overflow-hidden rounded-2xl"><LiveMap marks={marks} net={net} centerOn={{ lat: b.pickup.lat, lng: b.pickup.lng, key: 'w' + b.pid, zoom: 15.5 }} /></div>
          </> : <p className="rounded-2xl bg-soft p-3.5 text-[15px] font-semibold">Minadigan bekati {clock(plan.at - REVEAL)} da ochiladi.</p>}
        </div>
      </Overlay>
    </div>
  );
}

export function DriverPlans({ me, line, dir: dir0, busy, onStart, onCall, onClose }: { onCall: (p: Plan, b: Booking) => void; me: Profile; line: Line | null; dir: Direction; busy: boolean; onStart: (p: Plan) => void; onClose: () => void }) {
  const live = useLive();
  const { now, cfg } = live;
  const mine = live.plans.filter((p) => p.driverId === me.id);
  const [form, setForm] = useState(!mine.length && !live.wants.some((w) => w.lineId === line?.id));
  const [fresh, setFresh] = useState<string | null>(null); // hozirgina qabul qilingan reys
  const [dir, setDir] = useState(dir0);
  const [day, setDay] = useState(new Date().getHours() < 12 ? 0 : 1);
  const [time, setTime] = useState(new Date().getHours() < 12 ? '12:00' : '06:00');
  const [openId, setOpen] = useState<string | null>(null);
  const [seat, setSeat] = useState<number | null>(null); // bosilgan band o'rindiq
  const at = atOf(now, day, time);
  const clash = mine.some((p) => Math.abs(p.at - at) < 20 * 60_000);
  const bad = !time ? 'Vaqtni tanlang' : at < now ? 'Bu vaqt o‘tib ketgan' : clash ? 'Bu vaqtga yaqin rejangiz bor' : null;
  const open = mine.find((p) => p.id === openId);
  // Yo'lovchilar belgilagan vaqtlar: faqat soni ko'rinadi
  const groups = Object.values(live.wants.filter((w) => w.lineId === line?.id && (!w.v || w.v === me.vehicle)).reduce<Record<string, Want[]>>((o, w) => { (o[`${w.at}${w.dir}`] ??= []).push(w); return o; }, {}));
  const cap = me.capacity ?? 4;
  /** Shu vaqtdagi yo'lovchilar reysimga yoziladi: sig'gani olinadi, qolgani boshqa haydovchiga qoladi */
  function take(g: Want[]) {
    const w0 = g[0], same = mine.find((p) => p.at === w0.at && p.dir === w0.dir && p.lineId === w0.lineId);
    const plan: Plan = same ?? { id: newId('n'), driverId: me.id, driverName: me.name, plate: me.plate ?? '', vehicle: me.vehicle!, color: me.color, model: me.model, capacity: cap, lineId: w0.lineId, dir: w0.dir, at: w0.at, pk: live.pub, ts: Date.now() };
    const l = cfg.lines.find((x) => x.id === w0.lineId), one = seatPrice(noWeather(cfg), me.vehicle!, l), taken = [...planSeats(plan, live.bookings(plan.id)).taken];
    if (!same) live.publishPlan(plan);
    for (const w of g) {
      const seats = giveSeats(undefined, w.seats, taken, plan.capacity);
      if (seats.length < w.seats) continue;
      taken.push(...seats);
      live.publishBooking({ planId: plan.id, pid: w.pid, name: w.name, pk: w.pk, seatIds: seats, pickup: w.pickup, drop: w.drop, walk: w.walk, price: one * w.seats, want: true, ts: Date.now() });
      live.clearWant(w.id);
    }
    setOpen(plan.id); setFresh(plan.id);
  }
  if (open) {
    const i = planSeats(open, live.bookings(open.id)), l = cfg.lines.find((x) => x.id === open.lineId);
    const who = seat != null ? i.list.find((b) => b.seats.includes(seat)) : undefined;
    return (<>
      <Overlay title={whenText(open.at, now)} onClose={() => setOpen(null)} footer={<button disabled={busy} onClick={() => onStart(open)} className="h-14 w-full rounded-xl2 bg-brand text-lg font-extrabold text-ink disabled:opacity-40">{busy ? 'Avval hozirgi safarni tugating' : 'Yo‘lga chiqdim'}</button>}>
        <p className="text-[15px] text-ink-2">{l ? lineTitle(l) : ''}, {dirText(open.dir).toLowerCase()}. {i.free ? `${i.free} joy bo‘sh.` : 'Hamma joy band.'}</p>
        {fresh === open.id && <p role="status" className="mt-3 rounded-2xl bg-brand-soft p-3.5 text-[15px] font-bold">Rejangizga qo‘shildi: {whenText(open.at, now)}. {i.free ? `Qolgan ${i.free} joy boshqa yo‘lovchilarga ochiq, ular o‘zlari yozila oladi.` : 'Hamma joy to‘ldi.'}</p>}
        <Crew plan={open} list={i.list} onCall={(b) => onCall(open, b)} />
        <h2 className="mt-4 text-lg font-extrabold">Joylar</h2>
        <p className="text-[15px] text-ink-2">Band joyni bossangiz, kim va qaysi bekatda minishi ko‘rinadi. Telefon qilganlarga bo‘sh joyni o‘zingiz bosib band qiling.</p>
        <div className="my-3"><SeatLegend mine="O‘zim band qilganim" /></div>
        <SeatMap vehicle={open.vehicle} color={open.color} capacity={open.capacity} taken={i.taken.filter((s) => !open.block?.includes(s))} mine={open.block ?? []} onBusy={setSeat} onTap={(n) => { const b = open.block ?? []; live.publishPlan({ ...open, block: b.includes(n) ? b.filter((x) => x !== n) : [...b, n].sort((x, y) => x - y) }); }} />
        <div className="mt-4"><ConfirmButton confirmText="Ha, reys bekor" onConfirm={() => { live.clearPlan(open.id, true); setOpen(null); }} className="h-12 w-full rounded-xl text-sm font-extrabold text-red-700">Reysni bekor qilish</ConfirmButton></div>
      </Overlay>
      {who && <SeatWho b={who} plan={open} line={l ?? null} onCall={() => onCall(open, who)} onClose={() => setSeat(null)} />}</>
    );
  }
  return (
    <Overlay title="Rejali reyslarim" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {groups.length > 0 && <h2 className="text-lg font-extrabold">Yo‘lovchilar belgilagan vaqtlar</h2>}
        {groups.map((g) => { const n = g.reduce((x, w) => x + w.seats, 0), p = mine.find((x) => Math.abs(x.at - g[0].at) < 20 * 60_000), same = p && p.at === g[0].at && p.dir === g[0].dir, room = same ? planSeats(p, live.bookings(p.id)).free : p ? 0 : cap; return (
          <div key={g[0].id} className="flex items-center gap-3 rounded-2xl bg-brand-soft p-3">
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-brand text-xl font-extrabold text-ink">{n}</span>
            <span className="min-w-0 flex-1 leading-tight"><b className="block text-[19px]">{whenText(g[0].at, now)}</b><span className="block text-[13px] text-ink-2">{n} yo‘lovchi, {dirText(g[0].dir).toLowerCase()}{n > room && room > 0 ? `. Sizga ${room} tasi sig‘adi` : ''}</span></span>
            <button disabled={!room || !g.some((w) => w.seats <= room) || live.status !== 'ulandi'} onClick={() => take(g)} className="h-12 flex-none rounded-xl bg-brand px-3.5 text-[15px] font-extrabold text-ink disabled:opacity-40">{room ? 'Qabul qilish' : 'Bandsiz'}</button>
          </div>); })}
        {mine.length > 0 && <h2 className="mt-1 text-lg font-extrabold">Mening reyslarim</h2>}
        {mine.map((p) => { const i = planSeats(p, live.bookings(p.id)); return (
          <button key={p.id} onClick={() => setOpen(p.id)} className="flex items-center gap-3 rounded-2xl border-2 border-line p-3 text-left">
            <span className="min-w-0 flex-1 leading-tight"><span className="block text-[19px] font-extrabold">{whenText(p.at, now)}</span><span className="block text-[15px] text-ink-2">{dirText(p.dir)}. {i.taken.length} joy band, {i.free ? `${i.free} bo‘sh` : 'to‘ldi'}</span></span><Icon name="next" className="flex-none text-ink-3" />
          </button>); })}
        {!form ? <button onClick={() => setForm(true)} className="h-14 rounded-xl2 bg-navy text-base font-extrabold text-white">Yangi reys belgilash</button> : !line ? <p className="rounded-xl bg-gold-soft px-3 py-3 text-[15px] font-semibold text-gold-ink">Avval yo‘nalish raqamini tanlang.</p> : (
          <div className="flex flex-col gap-3 rounded-2xl bg-bg p-3.5">
            <h2 className="text-lg font-extrabold">Qachon ketasiz?</h2>
            <span className="flex items-center gap-2.5"><LineNo no={line.no} color={lineColor(line)} /><b className="min-w-0 truncate">{line.name}</b></span>
            <DirTabs dir={dir} onChange={setDir} />
            <When now={now} day={day} time={time} onDay={setDay} onTime={setTime} />
            <button disabled={!!bad} onClick={() => { live.publishPlan({ id: newId('n'), driverId: me.id, driverName: me.name, plate: me.plate ?? '', vehicle: me.vehicle!, color: me.color, model: me.model, capacity: cap, lineId: line.id, dir, at, pk: live.pub, ts: Date.now() }); setForm(false); }} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{bad ?? `${whenText(at, now)} ga e’lon qilish`}</button>
            <p className="text-[13px] text-ink-2">Yo‘lovchilar reysni ko‘rib, joy band qiladi. Hamma joy to‘lsa, reys boshqalarga ko‘rinmaydi.</p>
          </div>
        )}
      </div>
    </Overlay>
  );
}
