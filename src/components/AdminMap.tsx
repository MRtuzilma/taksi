// ADMIN XARITASI: hamma yo'nalishlar, mashinalar va buyurtma bergan yo'lovchilar.
// Yo'nalish tanlansa, faqat o'sha yo'nalishga tegishlilari qoladi.
import { balance, pulOf } from '../live/pul';
import { useEffect, useMemo, useState } from 'react';
import { isLive } from '../live/dispatch';
import { fmtKm, som } from '../live/geo';
import { useLive } from '../live/LiveStore';
import { boardStops, lineNet, linePath, lineColor } from '../live/lines';
import type { DriverPresence, LatLng, Line, OrderView } from '../live/types';
import { norm } from '../live/mahallas';
import { LiveMap, type Mark } from './LiveMap';
import { LineNo } from './LinePicker';
import { colorName, sideView } from './cars';
import { AiIcon, Icon } from './ui';
import { AdminForecast, useForecast } from './Forecast';
import { heatOf } from '../live/forecast';

const STATE: Record<string, string> = { waiting: 'Mashina kutyapti', taken: 'Mashina yo‘lda', arrived: 'Mashina yetib keldi', riding: 'Mashinada ketyapti' };
const ago = (ms: number) => (ms < 60_000 ? 'hozir' : `${Math.floor(ms / 60_000)} daqiqa oldin`);

export function AdminMap({ onEdit, onAdd }: { onEdit: (l: Line) => void; onAdd: () => void }) {
  const [open, setOpen] = useState(false); // yo'nalishlar ro'yxati yig'ilib turadi
  const [q, setQ] = useState('');
  const live = useLive(), { cfg, drivers, orders, now } = live, money = pulOf(cfg.pul).on;
  /** Haydovchi balansi: hisob yoqilgan bo'lsa ko'rinadi */
  const bal = (id: string) => { const b = balance(live.walletOf(id)); return <b className={b < 0 ? 'text-red-700' : ''}>{som(b).replace('-', '−')}</b>; };
  const [sel, setSel] = useState<string>('all'); // 'all' | 'none' | yo'nalish raqami
  const [show, setShow] = useState({ damas: true, yengil: true, pass: true });
  const [pick, setPick] = useState<string | null>(null);
  const [go, setGo] = useState<(LatLng & { key: string; zoom?: number }) | null>(null);
  const [paths, setPaths] = useState<Record<string, LatLng[]>>({});
  useEffect(() => {
    let off = false;
    (async () => { const o: Record<string, LatLng[]> = {}; for (const l of cfg.lines) if (l.stops.length) { o[l.id] = (await linePath(l)).points; if (off) return; } setPaths(o); })();
    return () => { off = true; };
  }, [cfg.lines]);

  useEffect(() => { if (!live.ready) return; const t = setTimeout(() => live.sweepDemand(), 20_000); return () => clearTimeout(t); }, [live.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  // Talab xaritasi: o'chiq → hozir → yarim soatdan keyin
  const [hot, setHot] = useState<0 | 1 | 2>(0), fx = useForecast(), heat = useMemo(() => (hot ? heatOf(fx, hot === 2) : null), [hot, fx]);
  const cars = useMemo(() => drivers.filter((d) => isLive(d, now)), [drivers, now]);
  const active = useMemo(() => orders.filter((o) => o.state !== 'done' && o.state !== 'cancelled'), [orders]);
  const lineOfCar = (d: DriverPresence) => (cfg.lines.some((l) => l.id === d.lineId) ? d.lineId! : 'none');
  /** Buyurtma yo'nalishi. Butun mashina olgan yo'lovchi uni olgan haydovchining yo'nalishida ko'rinadi. */
  const lineOf = (o: OrderView) => { const d = o.lineId ? null : cars.find((c) => c.id === o.assign?.driverId); return o.lineId ?? (d ? lineOfCar(d) : 'none'); };
  const inSel = (id: string) => sel === 'all' || sel === id;
  const myCars = cars.filter((d) => inSel(lineOfCar(d)) && show[d.vehicle]);
  const people = active.filter((o) => inSel(lineOf(o)) && show.pass);
  const line = cfg.lines.find((l) => l.id === sel) ?? null;
  const count = (id: string) => ({ d: cars.filter((c) => (id === 'all' || lineOfCar(c) === id) && c.vehicle === 'damas').length, y: cars.filter((c) => (id === 'all' || lineOfCar(c) === id) && c.vehicle === 'yengil').length, p: active.filter((o) => id === 'all' || lineOf(o) === id).length });
  const none = count('none');

  const car = myCars.find((d) => d.id === pick) ?? null;
  const man = people.find((o) => o.id === pick) ?? null;
  const show1 = (id: string, at: LatLng | null) => { setPick(id); if (at) setGo({ lat: at.lat, lng: at.lng, key: id + Date.now(), zoom: 15 }); };
  const where = (o: OrderView): LatLng => (o.state === 'riding' ? cars.find((d) => d.id === o.assign?.driverId) ?? o.pickup : o.pickup);
  const choose = (id: string) => { setSel(id); setPick(null); setGo(null); };

  const net = useMemo(() => cfg.lines.filter((l) => paths[l.id] && (sel === 'all' || sel === l.id)).flatMap((l) => lineNet(l, paths[l.id], 'toCity', { color: lineColor(l), no: l.no })), [cfg.lines, paths, sel]);
  const marks = useMemo<Mark[]>(() => {
    const m: Mark[] = [];
    if (line) { boardStops(line).forEach((s, i) => m.push({ id: 's' + i, lat: s.lat, lng: s.lng, kind: s.main ? 'main' : 'stop', label: s.label })); m.push({ id: 'city', lat: line.city.lat, lng: line.city.lng, kind: 'city', label: line.city.label }); }
    for (const d of myCars) m.push({ id: d.id, lat: d.lat, lng: d.lng, kind: d.vehicle, color: d.color, label: String(d.freeNow ?? d.free), onClick: () => setPick(d.id) });
    for (const o of people) if (o.state !== 'riding') m.push({ id: o.id, lat: o.pickup.lat, lng: o.pickup.lng, kind: o.state === 'waiting' ? 'pass-green' : 'pass-yellow', label: String(o.seats), onClick: () => setPick(o.id) });
    if (man && !man.meter) m.push({ id: 'drop', lat: man.drop.lat, lng: man.drop.lng, kind: 'drop' });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line, sel, pick, show, cars, active, cfg.lines]);

  const chip = (k: keyof typeof show, t: string, n: number) => (
    <button aria-pressed={show[k]} onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))} className={`flex h-11 flex-none items-center gap-2 rounded-xl px-3 text-sm font-bold shadow-md ${show[k] ? 'bg-white' : 'bg-white/80 text-ink-3 line-through'}`}>{t}<b className="tabular-nums">{n}</b></button>
  );
  const row = (id: string, no: number | null, name: string, color?: string) => {
    const c = count(id), on = sel === id;
    return (
      <button key={id} aria-pressed={on} onClick={() => { choose(id); setOpen(false); }} className={`flex w-full flex-none items-center gap-2.5 rounded-xl px-2 py-2 text-left ${on ? 'bg-brand-soft' : 'hover:bg-canvas'}`}>
        {no != null ? <LineNo no={no} color={color} /> : <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-hair"><Icon name={id === 'all' ? 'swap' : 'user'} size={18} /></span>}
        <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-bold">{name}</span><span className="block whitespace-nowrap text-[13px] text-ink-2">{c.d} Damas, {c.y} yengil, {c.p} buyurtma</span></span>
      </button>
    );
  };
  const nameOf = (id: string) => { const l = cfg.lines.find((x) => x.id === id); return l ? `${l.no}. ${l.name}` : 'yo‘nalishsiz'; };
  /** Hozir qaysi tomonga ketyapti: yarim yo'ldan keyin ham mashinadagilar tushguncha eski tomon */
  const heads = (d: DriverPresence) => (!d.dir ? '' : (d.dir === 'toCity') !== (d.lead != null) ? 'shaharga' : 'mahallaga');
  const seatsText = (d: DriverPresence) => { const free = d.freeNow ?? d.free, held = Math.max(0, d.capacity - free - (d.inside ?? 0)); return [d.inside ? `Mashinada ${d.inside} kishi` : held ? 'Hali hech kim o‘tirmagan' : 'Mashina bo‘sh', held ? `${held} joy band qilingan` : '', `${free} joy bo‘sh`].filter(Boolean).join(', '); };
  const riders = (d: DriverPresence) => active.filter((o) => o.assign?.driverId === d.id);

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <div className="relative min-h-0 flex-1">
        <LiveMap cams heat={heat} marks={marks} net={net} onNet={sel === 'all' ? choose : undefined} fitKey={net.length ? 'n' + sel : null} centerOn={go} follow={car ? { lat: car.lat, lng: car.lng } : null} followMoving topPad={50} />
        <div className="absolute left-3 right-3 top-3 z-[500] flex gap-2 overflow-x-auto pb-2">
          <button aria-expanded={open} onClick={() => { setQ(''); setOpen(!open); }} className="flex h-11 flex-none items-center gap-2 rounded-xl bg-white pl-3 pr-2.5 text-sm font-extrabold shadow-md">
            {line && <span style={{ background: lineColor(line) }} className="flex h-7 min-w-7 items-center justify-center rounded-lg px-1 tabular-nums ring-2 ring-white">{line.no}</span>}<span className="max-w-[150px] truncate">{line ? line.name : sel === 'none' ? 'Yo‘nalishsiz' : 'Yo‘nalishlar'}</span><Icon name="next" size={16} className={open ? '-rotate-90' : 'rotate-90'} />
          </button>
          {chip('damas', 'Damas', cars.filter((d) => d.vehicle === 'damas' && inSel(lineOfCar(d))).length)}
          {chip('yengil', 'Yengil avto', cars.filter((d) => d.vehicle === 'yengil' && inSel(lineOfCar(d))).length)}
          {chip('pass', 'Yo‘lovchilar', active.filter((o) => inSel(lineOf(o))).length)}
          <button aria-pressed={hot > 0} onClick={() => setHot(hot === 0 ? 1 : hot === 1 ? 2 : 0)} className={`flex h-11 flex-none items-center gap-2 rounded-xl px-3 text-sm font-bold shadow-md bg-white ${hot ? 'ring-2 ring-[#8B45F5]' : ''}`}><AiIcon size={22} />{hot === 0 ? 'Talab xaritasi' : hot === 1 ? 'Talab: hozir' : 'Talab: yarim soatdan keyin'}</button>
        </div>
        {open && (
          <>
            <button aria-label="Ro‘yxatni yopish" onClick={() => setOpen(false)} className="absolute inset-0 z-[505] cursor-default" />
            <div role="dialog" aria-label="Yo‘nalishlar" className="absolute left-3 top-[62px] z-[510] flex max-h-[calc(100%-76px)] w-[min(330px,calc(100%-24px))] flex-col rounded-2xl bg-white p-2 shadow-xl">
              {cfg.lines.length > 6 && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Raqami yoki nomi" aria-label="Yo‘nalish qidirish" className="mb-1 h-11 flex-none rounded-xl border-[1.5px] border-line px-3 font-semibold outline-none focus:border-brand" />}
              <div className="min-h-0 overflow-y-auto">
                {!q && row('all', null, 'Hamma yo‘nalishlar')}
                {[...cfg.lines].sort((a, b) => a.no - b.no).filter((l) => !q || String(l.no) === q.trim() || norm(l.name).includes(norm(q))).map((l) => row(l.id, l.no, l.name, lineColor(l)))}
                {!q && (none.d + none.y + none.p > 0 || sel === 'none') && row('none', null, 'Yo‘nalishsiz')}
              </div>
              <button onClick={() => { setOpen(false); onAdd(); }} className="mt-1 h-11 flex-none rounded-xl bg-brand-soft text-sm font-extrabold text-brand-ink"><span className="flex items-center justify-center gap-2"><Icon name="route" size={20} />Yangi yo‘nalish chizish</span></button>
            </div>
          </>
        )}
        {!cfg.lines.length && !open && <div className="absolute left-1/2 top-1/2 z-[500] flex w-[min(340px,90%)] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-2xl bg-white p-4 text-center shadow-xl"><b className="text-lg">Hali yo‘nalish yo‘q</b><span className="text-[15px] text-ink-2">Xaritada boshlanish va tugash joyini bosib, o‘zingiz chizasiz.</span><button onClick={onAdd} className="h-12 rounded-xl bg-brand font-extrabold text-ink">Birinchi yo‘nalishni chizish</button></div>}
      </div>

      {/* Tafsilot va ro'yxat */}
      <aside aria-label="Mashinalar va yo‘lovchilar" className="flex max-h-[42%] flex-none flex-col gap-4 overflow-y-auto border-line bg-white p-4 max-lg:border-t lg:max-h-none lg:w-[330px] lg:border-l">
        {line && <div className="flex items-center gap-3"><LineNo no={line.no} color={lineColor(line)} /><span className="min-w-0 flex-1 leading-tight"><b className="block truncate">{line.name}</b><span className="text-[13px] text-ink-2">{line.stops.length + (line.extra?.length ?? 0) + 1} bekat</span></span><button onClick={() => onEdit(line)} className="h-11 flex-none rounded-xl bg-soft px-3 text-sm font-extrabold text-brand-ink">Tahrirlash</button></div>}
        {line && <AdminForecast line={line} />}
        {car && (
          <div className="rounded-2xl bg-brand-soft p-3.5">
            <div className="flex items-center gap-3"><span aria-hidden="true" className="block h-[42px] w-[72px] flex-none" dangerouslySetInnerHTML={{ __html: sideView(car.vehicle, car.color) }} /><span className="min-w-0 leading-tight"><b className="block text-lg">{car.plate}</b><span className="text-sm text-ink-2">{car.name}. {[colorName(car.vehicle, car.color), car.vehicle === 'damas' ? 'Damas' : 'yengil avto'].filter(Boolean).join(' ')}</span></span></div>
            <p className="mt-2 text-sm font-semibold">{nameOf(lineOfCar(car))}{heads(car) ? `, ${heads(car)} ketyapti` : ''}.</p>
            <p className="mt-0.5 text-[15px] font-extrabold">{seatsText(car)}</p>
            {money && <p className="mt-0.5 text-[15px]">Balansi: {bal(car.id)}</p>}
            {car.lead != null && <p className="text-[13px] text-ink-2">Yetib boryapti, qaytishga {car.free} joyga odam qidiryapti.</p>}
            {riders(car).map((o) => <button key={o.id} onClick={() => show1(o.id, where(o))} className="mt-1 block min-h-9 text-left text-sm font-bold text-brand-ink">{o.forName ?? o.pname}, {o.seats} kishi: {STATE[o.state].toLowerCase()}</button>)}
          </div>
        )}
        {man && (
          <div className="flex flex-col gap-1 rounded-2xl bg-brand-soft p-3.5 text-sm">
            <div className="flex items-baseline justify-between gap-2"><b className="truncate text-lg">{man.forName ?? man.pname}, {man.seats} kishi</b><b className="flex-none">{som(man.price)}</b></div>
            <span className="font-bold text-brand-ink">{STATE[man.state]}, {ago(now - man.ts)} chaqirgan</span>
            <span>{man.pickup.label} → {man.drop.label}</span>
            <span className="text-ink-2">{man.lineId ? nameOf(man.lineId) : 'Butun mashina'}, {fmtKm(man.km * 1000)}</span>
            {man.assign && <button onClick={() => show1(man.assign!.driverId, cars.find((d) => d.id === man.assign!.driverId) ?? null)} className="min-h-9 text-left font-bold text-brand-ink">{man.assign.plate}, {man.assign.driverName}</button>}
          </div>
        )}
        <section>
          <h2 className="mb-1 font-extrabold">Yo‘lovchilar ({people.length})</h2>
          {people.map((o) => (
            <button key={o.id} aria-pressed={pick === o.id} onClick={() => show1(o.id, where(o))} className="flex w-full items-center gap-3 border-b border-hair py-2 text-left">
              <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full font-extrabold ${o.state === 'waiting' ? 'bg-brand text-ink' : 'bg-gold text-ink'}`}>{o.seats}</span>
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-bold">{o.forName ?? o.pname}</span><span className="block truncate text-[13px] text-ink-2">{STATE[o.state]}. {o.pickup.label}</span></span>
            </button>
          ))}
          {!people.length && <p className="text-sm text-ink-2">{show.pass ? 'Hozir buyurtma yo‘q.' : 'Yo‘lovchilar yashirilgan.'}</p>}
        </section>
        <section>
          <h2 className="mb-1 font-extrabold">Mashinalar ({myCars.length})</h2>
          {myCars.map((d) => (
            <button key={d.id} aria-pressed={pick === d.id} onClick={() => show1(d.id, d)} className="flex w-full items-center gap-3 border-b border-hair py-2 text-left">
              <span aria-hidden="true" className="block h-[28px] w-[48px] flex-none" dangerouslySetInnerHTML={{ __html: sideView(d.vehicle, d.color) }} />
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[15px] font-bold">{d.plate}</span><span className="block truncate text-[13px] text-ink-2">{d.name}. {sel === 'all' ? nameOf(lineOfCar(d)) : `${heads(d) || 'yo‘nalishsiz'}${heads(d) ? ' ketyapti' : ''}`}</span></span>
              <span className="flex-none text-right text-sm leading-tight"><b className="block">{d.freeNow ?? d.free} joy bo‘sh</b>{!!d.inside && <span className="block text-[13px] text-ink-2">{d.inside} kishi bor</span>}{money && <span className="block text-[13px]">{bal(d.id)}</span>}</span>
            </button>
          ))}
          {!myCars.length && <p className="text-sm text-ink-2">Hozir ishda mashina yo‘q.</p>}
        </section>
      </aside>
    </div>
  );
}
