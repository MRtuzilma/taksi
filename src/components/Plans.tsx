// REJALI REYSLAR oynalari: yo'lovchi vaqtiga qarab joy band qiladi, haydovchi ketish vaqtini e'lon qiladi.
import { useEffect, useState } from 'react';
import { seatPrice } from '../live/dispatch';
import { fmtKm, som } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { lineTitle } from '../live/lines';
import { planSeats, whenText } from '../live/plans';
import { rideEnds, walkText, type Ends, type Habits } from '../live/ride';
import type { Direction, Line, Place, Plan, Profile } from '../live/types';
import { sideView } from './cars';
import { LineNo } from './LinePicker';
import { StopSheet } from './Stops';
import { SeatLegend, SeatMap } from './SeatMap';
import { ConfirmButton, Icon, Overlay } from './ui';

const Pic = ({ v, c }: { v: Plan['vehicle']; c?: string }) => <span aria-hidden="true" className="block flex-none" style={{ width: 58, height: 34 }} dangerouslySetInnerHTML={{ __html: sideView(v, c) }} />;
const dirText = (d: Direction) => (d === 'toCity' ? 'Shaharga' : 'Mahallaga');
function DirTabs({ dir, onChange }: { dir: Direction; onChange: (d: Direction) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-[#EDF2FA] p-1">
      {(['toCity', 'toMahalla'] as const).map((d) => <button key={d} aria-pressed={dir === d} onClick={() => onChange(d)} className={`h-11 rounded-[11px] text-[15px] font-extrabold ${dir === d ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{dirText(d)}</button>)}
    </div>
  );
}

export function PassengerPlans({ me, point, dest, line, habits, onLearn, dir: dir0, onClose }: { habits: Habits; onLearn: (lineId: string, dir: Direction, key: string) => void; me: Profile; point: Place | null; dest: Place | null; line: Line | null; dir: Direction; onClose: () => void }) {
  const live = useLive();
  const { cfg, now, plans } = live;
  const [dir, setDir] = useState(dir0);
  const [all, setAll] = useState(false);
  const [openId, setOpen] = useState<string | null>(null);
  const [want, setWant] = useState<number[]>([]);
  const [ends, setEnds] = useState<Ends | null>(null);
  const [stop, setStop] = useState<string | null>(null); // o'zi tanlagan bekat
  const [stopSheet, setStopSheet] = useState(false);
  const info = (p: Plan) => { const s = planSeats(p, live.bookings(p.id)); return { ...s, mine: s.list.find((b) => b.pid === me.id) }; };
  const open = plans.find((p) => p.id === openId) ?? null;
  const oLine = cfg.lines.find((l) => l.id === open?.lineId) ?? null;
  useEffect(() => {
    let off = false;
    setEnds(null);
    if (open && oLine && point) rideEnds(oLine, open.dir, open.vehicle, point, dest ?? oLine.stops[0], habits, stop).then((e) => !off && setEnds(e));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id, stop]);
  // To'lgan reys boshqalarga ko'rinmaydi, o'zim yozilganim esa doim ko'rinadi. Hammasi bitta ro'yxatda, vaqti bo'yicha.
  const rows = plans.map((p) => ({ p, i: info(p), l: cfg.lines.find((x) => x.id === p.lineId) })).filter((x) => x.l);
  const mine = rows.filter((x) => x.i.mine);
  const list = rows.filter((x) => !x.i.mine && x.i.free > 0 && x.p.at > now && x.p.dir === dir && (all || !line || x.p.lineId === line.id));
  const others = rows.filter((x) => !x.i.mine && x.i.free > 0 && x.p.at > now && x.p.dir === dir).length - list.length;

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

  if (open && oLine) {
    const i = info(open), one = seatPrice(cfg, open.vehicle, oLine), seats = i.mine ? i.mine.seats : want.filter((s) => !i.taken.includes(s));
    return (
      <Overlay title={whenText(open.at, now)} onClose={() => setOpen(null)} footer={i.mine
        ? <ConfirmButton confirmText="Ha, joyimni bo‘shataman" onConfirm={() => { live.clearBooking(open.id, me.id); setOpen(null); }} className="h-14 w-full rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold text-red-700">Bormayman, joyimni bo‘shatish</ConfirmButton>
        : <button disabled={!seats.length || !ends || live.status !== 'ulandi'} onClick={() => { if (!ends) return; live.publishBooking({ planId: open.id, pid: me.id, name: me.name, pk: live.pub, seatIds: seats, pickup: ends.pickup, drop: ends.drop, walk: ends.walk && { m: ends.walk.m, sec: ends.walk.sec }, price: one * seats.length, ts: Date.now() }); if (stop) onLearn(oLine.id, open.dir, stop); setOpen(null); }} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-white disabled:bg-[#E6ECF5] disabled:text-ink-2">{seats.length ? `${seats.length} joyni band qilish, ${som(one * seats.length)}` : 'Joyni tanlang'}</button>}>
        <div className="flex items-center gap-3 rounded-2xl bg-bg p-3"><LineNo no={oLine.no} /><span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-base">{oLine.name}, {dirText(open.dir).toLowerCase()}</b><span className="text-[13px] text-ink-2">{open.driverName}, {open.plate}</span></span><Pic v={open.vehicle} c={open.color} /></div>
        {ends && <p className="mt-3 text-[15px] text-ink-2">Chiqadigan joyingiz: <b className="text-ink">{(i.mine?.pickup ?? ends.pickup).label}</b>{ends.walk ? ` (${fmtKm(ends.walk.m)}, ${walkText(ends.walk.m, ends.walk.sec)})` : ''}{!i.mine && ends.options && <button onClick={() => setStopSheet(true)} className="ml-1 h-9 px-1 font-extrabold text-brand">O‘zgartirish</button>}</p>}
        {stopSheet && point && <div className="absolute inset-0 z-[960]"><StopSheet line={oLine} dir={open.dir} from={point} pickup={ends?.pickup} habits={habits} onPick={(o) => { setStop(o.key); setStopSheet(false); }} onClose={() => setStopSheet(false)} /></div>}
        {!point && <p className="mt-3 text-[15px] text-red-700">Avval xaritada turgan joyingizni belgilang.</p>}
        <div className="my-3"><SeatLegend mine="Sizniki" /></div>
        <SeatMap vehicle={open.vehicle} color={open.color} capacity={open.capacity} taken={i.taken.filter((s) => !i.mine?.seats.includes(s))} mine={seats} onTap={i.mine ? undefined : (n) => setWant((w) => (w.includes(n) ? w.filter((x) => x !== n) : [...w, n].sort((a, b) => a - b)))} />
      </Overlay>
    );
  }
  return (
    <Overlay title="Rejali reyslar" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {mine.map(card)}
        <DirTabs dir={dir} onChange={setDir} />
        {list.map(card)}
        {!list.length && <p className="py-6 text-center text-[15px] text-ink-2">{others ? `${line ? lineTitle(line) : 'Yo‘nalishingiz'} bo‘yicha rejali reys yo‘q.` : 'Hozircha rejali reys yo‘q. Haydovchi ketish vaqtini belgilasa, shu yerda chiqadi.'}</p>}
        {line && (all || others > 0) && <button onClick={() => setAll(!all)} className="h-12 rounded-xl border-[1.5px] border-line text-[15px] font-extrabold">{all ? `Faqat ${line.no}-yo‘nalish` : `Boshqa yo‘nalishlardagi ${others} ta reys`}</button>}
      </div>
    </Overlay>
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
  const at = (() => { const [h, m] = time.split(':').map(Number); const d = new Date(now); d.setDate(d.getDate() + day); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); })();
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
  const days = [0, 1, 2, 3].map((n) => { const d = new Date(now); d.setDate(d.getDate() + n); return n === 0 ? 'Bugun' : n === 1 ? 'Ertaga' : `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`; });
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
            <span className="flex items-center gap-2.5"><LineNo no={line.no} /><b className="min-w-0 truncate">{line.name}</b></span>
            <DirTabs dir={dir} onChange={setDir} />
            <div className="grid grid-cols-4 gap-2">{days.map((t, n) => <button key={n} aria-pressed={day === n} onClick={() => setDay(n)} className={`h-11 rounded-xl text-sm font-extrabold ${day === n ? 'bg-navy text-white' : 'bg-white'}`}>{t}</button>)}</div>
            <label className="flex items-center justify-between gap-3"><span className="text-[15px] font-bold">Ketish vaqti</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-14 w-44 rounded-xl border-2 border-line bg-white px-3 text-center text-[22px] font-extrabold outline-none focus:border-brand" /></label>
            <button disabled={!!bad} onClick={() => { live.publishPlan({ id: newId('n'), driverId: me.id, driverName: me.name, plate: me.plate ?? '', vehicle: me.vehicle!, color: me.color, capacity: me.capacity ?? 4, lineId: line.id, dir, at, ts: Date.now() }); setForm(false); }} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white disabled:bg-[#E6ECF5] disabled:text-ink-2">{bad ?? `${whenText(at, now)} ga e’lon qilish`}</button>
            <p className="text-[13px] text-ink-2">Yo‘lovchilar reysni ko‘rib, joy band qiladi. Hamma joy to‘lsa, reys boshqalarga ko‘rinmaydi.</p>
          </div>
        )}
      </div>
    </Overlay>
  );
}
