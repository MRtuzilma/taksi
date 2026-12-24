// REJALI REYSLAR oynalari: yo'lovchi vaqtiga qarab joy band qiladi, haydovchi ketish vaqtini e'lon qiladi.
import { useEffect, useMemo, useState } from 'react';
import { bookableCars, seatPrice } from '../live/dispatch';
import { fmtKm, meters, som } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { LINES_MAX, lineColor, linePath, lineTitle, linesHere, linesNear } from '../live/lines';
import { describe } from '../live/mahallas';
import { planSeats, whenText } from '../live/plans';
import { rideEnds, walkText, type Ends, type Habits } from '../live/ride';
import type { Direction, LatLng, Line, Place, Plan, Profile, VehicleType } from '../live/types';
import { sideView } from './cars';
import { LineNo, LinePicker } from './LinePicker';
import { LiveMap, type Mark } from './LiveMap';
import { StopSheet } from './Stops';
import { SeatLegend, SeatMap } from './SeatMap';
import { ConfirmButton, Icon, Overlay, Stepper } from './ui';

const Pic = ({ v, c }: { v: Plan['vehicle']; c?: string }) => <span aria-hidden="true" className="block flex-none" style={{ width: 58, height: 34 }} dangerouslySetInnerHTML={{ __html: sideView(v, c) }} />;
const dirText = (d: Direction) => (d === 'toCity' ? 'Shaharga' : 'Mahallaga');
function DirTabs({ dir, onChange }: { dir: Direction; onChange: (d: Direction) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-[#EDF2FA] p-1">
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
      <Overlay title={title} onClose={onClose} footer={<div className="flex flex-col gap-2.5"><b className="truncate text-lg">{c?.label ?? '…'}</b><button disabled={!c} onClick={() => c && onPick(c)} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white disabled:opacity-50">Shu joyni tanlash</button></div>}>
        <div className="relative -mx-4 -mb-6 h-[calc(100%+24px)] min-h-[260px] overflow-hidden">
          <LiveMap marks={marks} net={net} centerOn={{ ...(n && gps ? gps : at), key: 'p' + n, zoom: 16 }} onLocate={gps ? () => setN(n + 1) : undefined}
            onCenter={(p, street) => setC({ ...p, label: [street, describe(p)].filter(Boolean).join(', ') })} />
        </div>
      </Overlay>
    </div>
  );
}

/** OLDINDAN BAND QILISH: qayerdan chiqib, qayerda tushishini belgilaydi, keyin reys yoki shu yo'nalishdagi mashinani tanlaydi. */
export function PassengerPlans({ me, point, gps, inCity, village, line: line0, vehicle: v0, habits, onLearn, onClose }: { habits: Habits; onLearn: (lineId: string, dir: Direction, key: string) => void; me: Profile; point: Place | null; gps: LatLng | null; inCity: boolean; village: Place | null; line: Line | null; vehicle: VehicleType; onClose: () => void }) {
  const live = useLive();
  const { cfg, now, plans, drivers } = live;
  const [dir, setDir] = useState<Direction>(inCity ? 'toMahalla' : 'toCity');
  const [vehicle, setVehicle] = useState(v0);
  const [home, setHome] = useState<Place | null>(inCity ? village : point ?? village); // mahalla tomondagi joy
  const [town, setTown] = useState<Place | null>(inCity ? point : null); // shahar tomondagi joy (tanlanmasa, shahar bekati)
  const [lineId, setLineId] = useState(line0?.id);
  const [pick, setPick] = useState<'home' | 'town' | null>(null);
  const [lineSheet, setLineSheet] = useState(false);
  const [openId, setOpen] = useState<string | null>(null);
  const [carId, setCar] = useState<string | null>(null);
  const [want, setWant] = useState<number[]>([]);
  const [n, setN] = useState(1);
  const [day, setDay] = useState(new Date().getHours() < 17 ? 0 : 1);
  const [time, setTime] = useState(() => { const h = new Date().getHours(); return h < 17 ? `${String(h + 2).padStart(2, '0')}:00` : '08:00'; });
  const [ends, setEnds] = useState<Ends | null>(null);
  const [stop, setStop] = useState<string | null>(null); // o'zi tanlagan bekat
  const [stopSheet, setStopSheet] = useState(false);
  const near = linesHere(linesNear(cfg.lines, home, me.mahallaId)).map((x) => x.line).slice(0, LINES_MAX);
  const line = cfg.lines.find((l) => l.id === lineId) ?? near[0] ?? null;
  const a: Place | null = dir === 'toCity' ? home : town ?? line?.city ?? null, b: Place | null = dir === 'toCity' ? town ?? line?.city ?? null : home;
  const info = (p: Plan) => { const s = planSeats(p, live.bookings(p.id)); return { ...s, mine: s.list.find((x) => x.pid === me.id) }; };
  const open = plans.find((p) => p.id === openId) ?? null;
  const oLine = open ? cfg.lines.find((l) => l.id === open.lineId) ?? null : line;
  const kind = open?.vehicle ?? vehicle, way = open?.dir ?? dir;
  const sig = (p: LatLng | null) => (p ? `${p.lat.toFixed(5)},${p.lng.toFixed(5)}` : '');
  useEffect(() => {
    let off = false;
    setEnds(null);
    if ((open || carId) && oLine && a && b) rideEnds(oLine, way, kind, a, b, habits, stop).then((e) => !off && setEnds(e));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id, carId, stop, sig(a), sig(b), oLine?.id, way, kind]);
  // To'lgan reys boshqalarga ko'rinmaydi, o'zim yozilganim esa doim ko'rinadi. Vaqti bo'yicha.
  const rows = plans.map((p) => ({ p, i: info(p), l: cfg.lines.find((x) => x.id === p.lineId) })).filter((x) => x.l);
  const mine = rows.filter((x) => x.i.mine), asks = live.asks.filter((x) => x.pid === me.id && x.state === 'sent');
  const list = rows.filter((x) => !x.i.mine && x.i.free > 0 && x.p.at > now && x.p.dir === dir && x.p.vehicle === vehicle && x.p.lineId === line?.id);
  const cars = line && a ? bookableCars(vehicle, line.id, dir, a, drivers, now) : [];
  const car = cars.find((d) => d.id === carId) ?? drivers.find((d) => d.id === carId) ?? null;

  const card = ({ p, i, l }: (typeof rows)[number]) => (
    <button key={p.id} onClick={() => { setOpen(p.id); setWant([]); setStop(null); }} className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left ${i.mine ? 'border-green-700 bg-green-50' : 'border-line'}`}>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[19px] font-extrabold">{whenText(p.at, now)}</span>
        <span className="mt-1 block truncate text-[15px] font-bold">{l!.no}-yo‘nalish, {dirText(p.dir).toLowerCase()}</span>
        <span className="block truncate text-[13px] text-ink-2">{p.driverName}, {p.plate}</span>
        {i.mine && <span className="mt-1 block text-[13px] font-extrabold text-green-800">Sizniki: {i.mine.seats.join(', ')}-joy</span>}
      </span>
      <span className="flex flex-none flex-col items-end gap-1"><Pic v={p.vehicle} c={p.color} /><span className="text-[13px] font-extrabold">{i.free ? `${i.free} joy bo‘sh` : 'To‘ldi'}</span><span className="text-[13px] text-ink-2">{som(seatPrice(cfg, p.vehicle, l))}</span></span>
    </button>
  );
  /** Qayerdan chiqib, qayerda tushadi. Bosilsa, xaritadan o'zgartiriladi. */
  const points = (
    <div className="overflow-hidden rounded-2xl border-[1.5px] border-line">
      {([[a, 'Qayerdan chiqasiz?', dir === 'toCity' ? 'home' : 'town'], [b, 'Qayerda tushasiz?', dir === 'toCity' ? 'town' : 'home']] as const).map(([p, t, k], i) => (
        <button key={k} onClick={() => setPick(k)} className={`flex min-h-[56px] w-full items-center gap-3 px-3.5 text-left ${i ? 'border-t border-line' : ''}`}>
          <span className={`h-3.5 w-3.5 flex-none ${i ? 'rounded-[4px] bg-navy' : 'rounded-full border-[4px] border-brand'}`} />
          <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13px] font-semibold text-ink-3">{t}</span><span className="block truncate text-[15px] font-extrabold">{p?.label ?? 'Xaritadan belgilang'}</span></span>
          <span className="flex flex-none items-center gap-1 text-sm font-extrabold text-brand"><Icon name="map" size={18} />Xarita</span>
        </button>
      ))}
    </div>
  );
  const board = ends && ends.walk ? (
    <button onClick={() => setStopSheet(true)} className="mt-3 flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-brand-soft px-3.5 py-2 text-left"><Icon name="pin" size={20} className="flex-none text-brand" /><span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-extrabold">{ends.pickup.label}</span><span className="text-[13px] text-ink-2">Shu yerda minasiz: {fmtKm(ends.walk.m)}, {walkText(ends.walk.m, ends.walk.sec)}</span></span><span className="flex-none text-sm font-extrabold text-brand">Bekatlar</span></button>
  ) : null;
  const sheets = (
    <>
      {pick && <PointPick title={(pick === 'home') === (dir === 'toCity') ? 'Qayerdan chiqasiz?' : 'Qayerda tushasiz?'} gps={gps} line={oLine} at={(pick === 'home' ? home : town ?? oLine?.city) ?? gps ?? { lat: 41.55, lng: 60.63 }} onClose={() => setPick(null)} onPick={(p) => { if (pick === 'home') { setHome(p); if (!open && !carId) setLineId(undefined); } else setTown(p); setStop(null); setPick(null); }} />}
      {stopSheet && a && oLine && <div className="absolute inset-0 z-[960]"><StopSheet line={oLine} dir={way} from={a} pickup={ends?.pickup} habits={habits} onPick={(o) => { setStop(o.key); setStopSheet(false); }} onClose={() => setStopSheet(false)} /></div>}
      {lineSheet && <div className="absolute inset-0 z-[960]"><LinePicker title="Yo‘nalishlar" lines={cfg.lines} at={home} mfy={me.mahallaId} current={line?.id} onPick={(l) => { setLineId(l.id); setLineSheet(false); }} onClose={() => setLineSheet(false)} /></div>}
    </>
  );

  if (open && oLine) {
    const i = info(open), one = seatPrice(cfg, open.vehicle, oLine), seats = i.mine ? i.mine.seats : want.filter((s) => !i.taken.includes(s));
    return (<>
      <Overlay title={whenText(open.at, now)} onClose={() => setOpen(null)} footer={i.mine
        ? <ConfirmButton confirmText="Ha, joyimni bo‘shataman" onConfirm={() => { live.clearBooking(open.id, me.id); setOpen(null); }} className="h-14 w-full rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold text-red-700">Bormayman, joyimni bo‘shatish</ConfirmButton>
        : <button disabled={!seats.length || !ends || live.status !== 'ulandi'} onClick={() => { if (!ends) return; live.publishBooking({ planId: open.id, pid: me.id, name: me.name, pk: live.pub, seatIds: seats, pickup: ends.pickup, drop: ends.drop, walk: ends.walk && { m: ends.walk.m, sec: ends.walk.sec }, price: one * seats.length, ts: Date.now() }); if (stop) onLearn(oLine.id, open.dir, stop); setOpen(null); }} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-white disabled:bg-[#E6ECF5] disabled:text-ink-2">{!a || !b ? 'Chiqadigan joyni belgilang' : seats.length ? `${seats.length} joyni band qilish, ${som(one * seats.length)}` : 'Joyni tanlang'}</button>}>
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-bg p-3"><LineNo no={oLine.no} color={lineColor(oLine)} /><span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-base">{oLine.name}, {dirText(open.dir).toLowerCase()}</b><span className="text-[13px] text-ink-2">{open.driverName}, {open.plate}</span></span><Pic v={open.vehicle} c={open.color} /></div>
        {i.mine ? <p className="text-[15px] text-ink-2">Chiqadigan joyingiz: <b className="text-ink">{i.mine.pickup.label}</b>. Tushadigan joyingiz: <b className="text-ink">{i.mine.drop.label}</b>.</p> : <>{points}{board}</>}
        <div className="my-3"><SeatLegend mine="Sizniki" /></div>
        <SeatMap vehicle={open.vehicle} color={open.color} capacity={open.capacity} taken={i.taken.filter((s) => !i.mine?.seats.includes(s))} mine={seats} onTap={i.mine ? undefined : (x) => setWant((w) => (w.includes(x) ? w.filter((y) => y !== x) : [...w, x].sort((y, z) => y - z)))} />
      </Overlay>{sheets}</>
    );
  }
  if (car && line) {
    const one = seatPrice(cfg, vehicle, line), at = atOf(now, day, time), cap = car.capacity;
    const bad = !time ? 'Vaqtni tanlang' : at < now + 10 * 60_000 ? 'Kamida 10 daqiqadan keyingi vaqtni tanlang' : !a || !b ? 'Chiqadigan joyni belgilang' : !ends ? 'Hisoblanmoqda…' : live.status !== 'ulandi' ? 'Internet kutilmoqda…' : null;
    return (<>
      <Overlay title="Bron so‘rovi" onClose={() => setCar(null)} footer={<button disabled={!!bad} onClick={() => {
        if (bad || !ends) return;
        live.publishAsk({ id: newId('a'), pid: me.id, pname: me.name, pk: live.pub, driverId: car.id, driverName: car.name, plate: car.plate, vehicle, color: car.color, lineId: line.id, dir, seats: n, pickup: ends.pickup, drop: ends.drop, walk: ends.walk && { m: ends.walk.m, sec: ends.walk.sec }, price: one * n, at, state: 'sent', ts: Date.now() });
        setCar(null);
      }} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-white disabled:bg-[#E6ECF5] disabled:text-ink-2">{bad ?? `Haydovchidan so‘rash, ${som(one * n)}`}</button>}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 rounded-2xl bg-bg p-3"><Pic v={car.vehicle} c={car.color} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-lg">{car.plate}</b><span className="text-[13px] text-ink-2">{car.name}{car.rating ? `, ★ ${car.rating.toFixed(1).replace('.', ',')}` : ''}. {line.no}-yo‘nalish, {dirText(dir).toLowerCase()}</span></span></div>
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
        {asks.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-2xl bg-gold-soft p-3">
            <Pic v={x.vehicle} c={x.color} /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[17px]">{whenText(x.at, now)}</b><span className="block truncate text-[13px] text-gold-ink">{x.plate}, haydovchi javobi kutilyapti</span></span>
            <button onClick={() => live.clearAsk(x.id)} className="h-11 flex-none rounded-xl bg-white px-3 text-sm font-extrabold shadow-md">Bekor</button>
          </div>
        ))}
        <DirTabs dir={dir} onChange={setDir} />
        {points}
        {line ? <button onClick={() => setLineSheet(true)} className="flex min-h-[52px] items-center gap-2.5 rounded-2xl border-[1.5px] border-line px-2.5 text-left"><LineNo no={line.no} color={lineColor(line)} /><b className="min-w-0 flex-1 truncate text-[15px]">{line.name}</b><span className="flex flex-none items-center gap-1 text-sm font-extrabold text-brand">Yo‘nalishlar<Icon name="next" size={16} className="rotate-90" /></span></button>
          : <p className="rounded-2xl bg-gold-soft px-3.5 py-3 text-[15px] font-semibold text-gold-ink">{cfg.lines.length ? 'Bu joydan 1 km atrofda yo‘nalish o‘tmaydi. Xaritadan yo‘lga yaqinroq joyni belgilang.' : 'Admin hali yo‘nalish tuzmagan.'}</p>}
        <div role="radiogroup" aria-label="Mashina turi" className="grid grid-cols-2 gap-2">
          {(['damas', 'yengil'] as const).map((v) => <button key={v} role="radio" aria-checked={vehicle === v} onClick={() => setVehicle(v)} className={`flex min-h-[56px] items-center gap-2 rounded-2xl border-2 px-2.5 text-left ${vehicle === v ? 'border-brand bg-brand-soft' : 'border-line'}`}><Pic v={v} /><b className="text-[15px]">{v === 'damas' ? 'Damas' : 'Yengil'}</b></button>)}
        </div>
        {line && <>
          <h2 className="mt-1 text-lg font-extrabold">Vaqti e’lon qilingan reyslar</h2>
          {list.map(card)}
          {!list.length && <p className="text-[15px] text-ink-2">Hozircha yo‘q. Quyidagi mashinalardan birini kerakli vaqtga so‘rang.</p>}
          <h2 className="mt-1 text-lg font-extrabold">Hozir ishlayotgan mashinalar</h2>
          {cars.map((d) => (
            <button key={d.id} disabled={asks.some((x) => x.driverId === d.id)} onClick={() => { setCar(d.id); setStop(null); setN(1); }} className="flex w-full items-center gap-3 rounded-2xl border-2 border-line p-3 text-left disabled:opacity-50">
              <Pic v={d.vehicle} c={d.color} />
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-[17px]">{d.plate}</b><span className="block truncate text-[13px] text-ink-2">{d.name}{d.rating ? `, ★ ${d.rating.toFixed(1).replace('.', ',')}` : ''}. {d.lineId ? `${dirText(d.dir ?? dir)} ketyapti` : 'Yo‘nalish belgilamagan'}</span></span>
              <span className="flex-none text-right text-[13px] font-extrabold leading-tight">{a ? fmtKm(meters(d, a)) : ''}<span className="block font-semibold text-ink-2">{som(seatPrice(cfg, vehicle, line))}</span></span>
            </button>
          ))}
          {!cars.length && <p className="text-[15px] text-ink-2">Hozir {dirText(dir).toLowerCase()} ketadigan {vehicle === 'damas' ? 'Damas' : 'yengil avto'} yo‘q.</p>}
        </>}
      </div>
    </Overlay>{sheets}</>
  );
}

export function DriverPlans({ me, line, dir: dir0, busy, onStart, onClose }: { me: Profile; line: Line | null; dir: Direction; busy: boolean; onStart: (p: Plan) => void; onClose: () => void }) {
  const live = useLive();
  const { now, cfg } = live;
  const mine = live.plans.filter((p) => p.driverId === me.id);
  const [form, setForm] = useState(!mine.length);
  const [dir, setDir] = useState(dir0);
  const [day, setDay] = useState(new Date().getHours() < 12 ? 0 : 1);
  const [time, setTime] = useState(new Date().getHours() < 12 ? '12:00' : '06:00');
  const [openId, setOpen] = useState<string | null>(null);
  const at = atOf(now, day, time);
  const clash = mine.some((p) => Math.abs(p.at - at) < 20 * 60_000);
  const bad = !time ? 'Vaqtni tanlang' : at < now ? 'Bu vaqt o‘tib ketgan' : clash ? 'Bu vaqtga yaqin rejangiz bor' : null;
  const open = mine.find((p) => p.id === openId);
  if (open) {
    const i = planSeats(open, live.bookings(open.id)), l = cfg.lines.find((x) => x.id === open.lineId);
    return (
      <Overlay title={whenText(open.at, now)} onClose={() => setOpen(null)} footer={<button disabled={busy} onClick={() => onStart(open)} className="h-14 w-full rounded-xl2 bg-[#15803D] text-lg font-extrabold text-white disabled:opacity-40">{busy ? 'Avval hozirgi safarni tugating' : 'Yo‘lga chiqdim'}</button>}>
        <p className="text-[15px] text-ink-2">{l ? lineTitle(l) : ''}, {dirText(open.dir).toLowerCase()}. {i.free ? `${i.free} joy bo‘sh.` : 'Hamma joy band.'} Telefon qilganlarning joyini o‘zingiz bosib band qiling.</p>
        <div className="my-3"><SeatLegend mine="O‘zim band qilganim" /></div>
        <SeatMap vehicle={open.vehicle} color={open.color} capacity={open.capacity} taken={i.taken.filter((s) => !open.block?.includes(s))} mine={open.block ?? []} onTap={(n) => { const b = open.block ?? []; live.publishPlan({ ...open, block: b.includes(n) ? b.filter((x) => x !== n) : [...b, n].sort((x, y) => x - y) }); }} />
        <h2 className="mt-4 text-lg font-extrabold">Yozilganlar</h2>
        {!i.list.length && <p className="text-[15px] text-ink-3">Hali hech kim yozilmadi.</p>}
        {i.list.map((b) => <div key={b.pid} className="border-b border-[#E6ECF5] py-2.5"><div className="flex justify-between gap-3 text-[15px] font-extrabold"><span className="min-w-0 truncate">{b.name}, {b.seats.length ? `${b.seats.join(', ')}-joy` : 'joy yetmadi'}</span><span className="flex-none">{som(b.price)}</span></div><div className="text-[13px] text-ink-2">{b.pickup.label}{b.walk ? `, ${walkText(b.walk.m, b.walk.sec)}` : ''}</div></div>)}
        <div className="mt-4"><ConfirmButton confirmText="Ha, reys bekor" onConfirm={() => { live.clearPlan(open.id); setOpen(null); }} className="h-12 w-full rounded-xl text-sm font-extrabold text-red-700">Reysni bekor qilish</ConfirmButton></div>
      </Overlay>
    );
  }
  return (
    <Overlay title="Rejali reyslarim" onClose={onClose}>
      <div className="flex flex-col gap-3">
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
            <button disabled={!!bad} onClick={() => { live.publishPlan({ id: newId('n'), driverId: me.id, driverName: me.name, plate: me.plate ?? '', vehicle: me.vehicle!, color: me.color, capacity: me.capacity ?? 4, lineId: line.id, dir, at, ts: Date.now() }); setForm(false); }} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white disabled:bg-[#E6ECF5] disabled:text-ink-2">{bad ?? `${whenText(at, now)} ga e’lon qilish`}</button>
            <p className="text-[13px] text-ink-2">Yo‘lovchilar reysni ko‘rib, joy band qiladi. Hamma joy to‘lsa, reys boshqalarga ko‘rinmaydi.</p>
          </div>
        )}
      </div>
    </Overlay>
  );
}
