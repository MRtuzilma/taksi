// TALAB, TAKLIF VA PROGNOZ KO'RINISHLARI: haydovchi (xarita ustida) va admin (diagrammalar)
import { useMemo } from 'react';
import { useLive } from '../live/LiveStore';
import { isLive } from '../live/dispatch';
import { HALF, histOf, hours, sideOf, verdict, type Ctx, type Side } from '../live/forecast';
import type { Line } from '../live/types';
import type { End } from '../live/queue';
import { H, Icon } from './ui';

/** Prognoz uchun hamma ma'lumot. Tarix va prognoz har daqiqada qayta hisoblanadi */
export function useForecast(): Ctx {
  const live = useLive(), min = Math.floor(live.now / 60_000);
  const n = live.orders.filter((o) => o.state === 'waiting').length;
  return useMemo(() => ({ hist: histOf(live.dmd, live.now), orders: live.orders, drivers: live.drivers.filter((d) => isLive(d, live.now)), wants: live.wants, now: live.now }), [min, n, live.dmd]); // eslint-disable-line react-hooks/exhaustive-deps
}
const clock = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const SIDES: { e: End; ic: string; t: string }[] = [{ e: 'c', ic: 'city', t: 'Shaharda' }, { e: 'a', ic: 'village', t: 'Mahallada' }];
const say = (x: { p: number; s: number }) => { const v = verdict(x); return !x.p && !x.s ? 'Odam ham, mashina ham yo‘q' : v.k === 'odam' ? `${v.n} kishiga joy yetmaydi` : v.k === 'mashina' ? `${v.n} joy ortiqcha` : 'Odam va joy teng'; };

function Bars({ x, max }: { x: { p: number; s: number }; max: number }) {
  const bar = (n: number, u: string, c: string) => <span className="flex items-center gap-2"><span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-soft"><span className={`block h-full rounded-full ${c}`} style={{ width: `${(n / max) * 100}%` }} /></span><b className="w-[58px] flex-none text-right text-[13px] tabular-nums">{n} {u}</b></span>;
  return <span className="flex flex-col gap-1">{bar(x.p, 'kishi', 'bg-[#E0528C]')}{bar(x.s, 'joy', 'bg-brand')}</span>;
}
/** HAYDOVCHI: o'z yo'nalishining ikki uchi, xarita ustida */
export function LineForecast({ line, onClose }: { line: Line; onClose: () => void }) {
  const x = useForecast(), l = SIDES.map((s) => ({ ...s, x: sideOf(line, s.e, x) })), max = Math.max(1, ...l.flatMap(({ x: y }) => [y.next.p, y.next.s]));
  return (
    <div role="region" aria-label="Yarim soatlik prognoz" className="rounded-2xl bg-white p-3 shadow-md">
      <div className="mb-2 flex items-center gap-2"><Icon name="chart" size={19} className="flex-none text-brand-ink" /><b className="min-w-0 flex-1 text-[15px]">Prognoz, soat {clock(x.now + HALF)}</b><button aria-label="Prognozni yopish" onClick={onClose} className="-my-1.5 -mr-1.5 flex h-10 w-10 flex-none items-center justify-center text-ink-2"><Icon name="close" size={18} /></button></div>
      <div className="grid grid-cols-2 gap-3">{l.map((s) => <div key={s.e} className="flex min-w-0 flex-col gap-1.5"><span className="flex items-center gap-1.5 text-[14px] font-extrabold"><Icon name={s.ic} size={20} className="flex-none" />{s.t}</span><Bars x={s.x.next} max={max} /><span className={`text-[13px] font-bold leading-tight ${verdict(s.x.next).k === 'odam' ? 'text-[#B3215F] dark:text-[#FF9CC4]' : 'text-ink-2'}`}>{say(s.x.next)}</span></div>)}</div>
    </div>
  );
}

const Key = () => <span className="flex gap-3 text-[13px] text-ink-2"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#E0528C]" />Odam</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-brand" />Bo‘sh joy</span></span>;
const why = (s: Side) => [s.wait ? `${s.wait} kishi kutyapti` : '', s.usual ? `odatda yana ${s.usual} kishi chiqadi` : '', s.asked ? `${s.asked} kishi vaqt belgilagan` : '', s.queued ? `navbatda ${s.queued} joy` : '', s.cars ? `${s.cars} ta mashina kelyapti, ${s.coming} joy` : ''].filter(Boolean).join(', ');
/** ADMIN: tanlangan yo'nalishda talab va taklif — hozir, yarim soatdan keyin va kun bo'yi */
export function AdminForecast({ line }: { line: Line }) {
  const x = useForecast(), l = SIDES.map((s) => ({ ...s, x: sideOf(line, s.e, x), day: hours(x.hist, line.id, s.e) }));
  const max = Math.max(1, ...l.flatMap(({ x: y }) => [y.now.p, y.now.s, y.next.p, y.next.s])), top = Math.max(1, ...l.flatMap((s) => s.day.flatMap((d) => [d.p, d.s]))), h0 = new Date(x.now).getHours(), any = l.some((s) => s.day.some((d) => d.p || d.s));
  const num = (n: number) => (n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : String(Math.round(n)));
  return (
    <section className="flex flex-col gap-3" aria-label="Talab va taklif">
      <div><H icon="chart">Talab va taklif</H><div className="mt-1"><Key /></div></div>
      {l.map((s) => (
        <div key={s.e} className="flex flex-col gap-2.5 rounded-2xl bg-bg p-3">
          <b className="flex items-center gap-2 text-[15px]"><Icon name={s.ic} size={22} className="flex-none" />{s.t}</b>
          {([['Hozir', s.x.now], [`Yarim soatdan keyin, ${clock(x.now + HALF)}`, s.x.next]] as const).map(([t, y]) => <div key={t} className="flex flex-col gap-1"><span className="text-[13px] font-bold text-ink-2">{t}</span><Bars x={y} max={max} /><span className="text-[13px] font-bold">{say(y)}</span></div>)}
          {why(s.x) && <p className="text-[13px] leading-snug text-ink-2">Hisobi: {why(s.x)}.</p>}
          {any && <div>
            <span className="text-[13px] font-bold text-ink-2">{x.hist.days ? 'O‘rtacha kunda, soatma-soat' : 'Bugun, soatma-soat'}</span>
            <div className="mt-1 flex h-[84px] items-end gap-[3px] border-b border-line" role="img" aria-label={s.day.filter((d) => d.p || d.s).map((d) => `${d.h}:00 da ${num(d.p)} kishi, ${num(d.s)} joy`).join('; ')}>
              {s.day.map((d) => <span key={d.h} title={`${d.h}:00 – ${d.h + 1}:00: ${num(d.p)} kishi, ${num(d.s)} joy`} className={`flex h-full min-w-0 flex-1 items-end gap-px rounded-t ${d.h === h0 ? 'bg-soft' : ''}`}><i className="flex-1 rounded-t-sm bg-[#E0528C]" style={{ height: `${(d.p / top) * 100}%` }} /><i className="flex-1 rounded-t-sm bg-brand" style={{ height: `${(d.s / top) * 100}%` }} /></span>)}
            </div>
            <div className="flex gap-[3px] text-[11px] tabular-nums text-ink-2">{s.day.map((d) => <span key={d.h} className="min-w-0 flex-1 text-center">{d.h % 3 === 0 ? d.h : ''}</span>)}</div>
          </div>}
        </div>
      ))}
      <p className="text-[13px] leading-snug text-ink-2">{x.hist.days ? `Prognoz oxirgi ${x.hist.days} kunlik talabga qarab, har daqiqada yangilanadi.` : 'Kunlik tarix hali yig‘ilyapti. Prognoz bugungi oxirgi bir soatga qarab, har daqiqada yangilanadi. Ertadan aniqroq bo‘ladi.'}</p>
    </section>
  );
}
