// TALAB, TAKLIF VA PROGNOZ KO'RINISHLARI: haydovchi (xarita ustida) va admin (diagrammalar)
import { useMemo } from 'react';
import { useLive } from '../live/LiveStore';
import { isLive } from '../live/dispatch';
import { balance, HALF, histOf, hours, sideOf, verdict, type Ctx, type Side } from '../live/forecast';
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

/** TAROZI: bitta chiziq. Chapdan qizil — odam, o'ngdan yashil — bo'sh joy. Teng bo'lsa o'rtadagi nuqtada uchrashadi, ko'pi ikkinchisini surib boradi */
function Scale({ x, big }: { x: { p: number; s: number }; big?: boolean }) {
  const k = balance(x) * 100, none = !x.p && !x.s;
  return (
    <span className="flex flex-col gap-1" role="img" aria-label={`${x.p} kishi, ${x.s} bo‘sh joy`}>
      <span className="flex justify-between text-[13px] font-extrabold tabular-nums"><span className="text-[#C22F22] dark:text-[#FF8A7E]">{x.p} kishi</span><span className="text-brand-ink">{x.s} joy</span></span>
      <span className={`relative flex overflow-hidden rounded-full ${none ? 'bg-soft' : 'bg-brand'} ${big ? 'h-4' : 'h-3'}`}>
        {!none && <span className="block h-full bg-[#D63A2C] transition-[width] duration-700" style={{ width: `${k}%` }} />}
        <i className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#101817] bg-[#fff] ${big ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5'}`} />
      </span>
    </span>
  );
}
/** HAYDOVCHI: o'z yo'nalishining ikki uchi, xarita ustida */
export function LineForecast({ line, onClose }: { line: Line; onClose: () => void }) {
  const x = useForecast(), l = SIDES.map((s) => ({ ...s, x: sideOf(line, s.e, x) }));
  return (
    <div role="region" aria-label="Yarim soatlik prognoz" className="rounded-2xl bg-white p-3 shadow-md">
      <div className="mb-2 flex items-center gap-2"><Icon name="chart" size={19} className="flex-none text-brand-ink" /><b className="min-w-0 flex-1 text-[15px]">Prognoz, soat {clock(x.now + HALF)}</b><button aria-label="Prognozni yopish" onClick={onClose} className="-my-1.5 -mr-1.5 flex h-10 w-10 flex-none items-center justify-center text-ink-2"><Icon name="close" size={18} /></button></div>
      <div className="grid grid-cols-2 gap-3">{l.map((s) => <div key={s.e} className="flex min-w-0 flex-col gap-1.5"><span className="flex items-center gap-1.5 text-[14px] font-extrabold"><Icon name={s.ic} size={20} className="flex-none" />{s.t}</span><Scale x={s.x.next} /><span className={`text-[13px] font-bold leading-tight ${verdict(s.x.next).k === 'odam' ? 'text-[#C22F22] dark:text-[#FF8A7E]' : 'text-ink-2'}`}>{say(s.x.next)}</span></div>)}</div>
    </div>
  );
}

const Key = () => <span className="flex gap-3 text-[13px] text-ink-2"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#D63A2C]" />Odam (talab)</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-brand" />Bo‘sh joy (taklif)</span></span>;
const why = (s: Side) => [s.wait ? `${s.wait} kishi kutyapti` : '', s.usual ? `odatda yana ${s.usual} kishi chiqadi` : '', s.asked ? `${s.asked} kishi vaqt belgilagan` : '', s.queued ? `navbatda ${s.queued} joy` : '', s.cars ? `${s.cars} ta mashina kelyapti, ${s.coming} joy` : ''].filter(Boolean).join(', ');
/** ADMIN: tanlangan yo'nalishda talab va taklif — hozir, yarim soatdan keyin va kun bo'yi */
export function AdminForecast({ line }: { line: Line }) {
  const x = useForecast(), l = SIDES.map((s) => ({ ...s, x: sideOf(line, s.e, x), day: hours(x.hist, line.id, s.e) }));
  const top = Math.max(1, ...l.flatMap((s) => s.day.map((d) => Math.abs(d.p - d.s)))), h0 = new Date(x.now).getHours(), any = l.some((s) => s.day.some((d) => d.p || d.s));
  const num = (n: number) => (n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : String(Math.round(n)));
  return (
    <section className="flex flex-col gap-3" aria-label="Talab va taklif">
      <div><H icon="chart">Talab va taklif</H><div className="mt-1"><Key /></div></div>
      {l.map((s) => (
        <div key={s.e} className="flex flex-col gap-2.5 rounded-2xl bg-bg p-3">
          <b className="flex items-center gap-2 text-[15px]"><Icon name={s.ic} size={22} className="flex-none" />{s.t}</b>
          {([['Hozir', s.x.now], [`Yarim soatdan keyin, ${clock(x.now + HALF)}`, s.x.next]] as const).map(([t, y]) => <div key={t} className="flex flex-col gap-1"><span className="text-[13px] font-bold text-ink-2">{t}</span><Scale x={y} big /><span className="text-[13px] font-bold">{say(y)}</span></div>)}
          {why(s.x) && <p className="text-[13px] leading-snug text-ink-2">Hisobi: {why(s.x)}.</p>}
          {any && <div>
            <span className="text-[13px] font-bold text-ink-2">{x.hist.days ? 'O‘rtacha kunda, soatma-soat farqi' : 'Bugun, soatma-soat farqi'}</span>
            <div className="mt-1 relative flex h-[92px] items-stretch gap-[3px]" role="img" aria-label={s.day.filter((d) => d.p || d.s).map((d) => `${d.h}:00 da ${num(d.p)} kishi, ${num(d.s)} joy`).join('; ')}>
              {s.day.map((d) => <span key={d.h} title={`${d.h}:00 – ${d.h + 1}:00: ${num(d.p)} kishi, ${num(d.s)} joy`} className={`relative min-w-0 flex-1 rounded ${d.h === h0 ? 'bg-soft' : ''}`}><i className={`absolute inset-x-0 ${d.p >= d.s ? 'bottom-1/2 rounded-t bg-[#D63A2C]' : 'top-1/2 rounded-b bg-brand'}`} style={{ height: `${(Math.abs(d.p - d.s) / top) * 50}%` }} /></span>)}
              <i className="absolute inset-x-0 top-1/2 h-px bg-ink-3" />
            </div>
            <div className="flex gap-[3px] text-[11px] tabular-nums text-ink-2">{s.day.map((d) => <span key={d.h} className="min-w-0 flex-1 text-center">{d.h % 3 === 0 ? d.h : ''}</span>)}</div>
            <span className="text-[12px] text-ink-2">Tepaga qizil: odam ko‘p. Pastga yashil: mashina ko‘p.</span>
          </div>}
        </div>
      ))}
      <p className="text-[13px] leading-snug text-ink-2">{x.hist.days ? `Prognoz oxirgi ${x.hist.days} kunlik talabga qarab, har daqiqada yangilanadi.` : 'Kunlik tarix hali yig‘ilyapti. Prognoz bugungi oxirgi bir soatga qarab, har daqiqada yangilanadi. Ertadan aniqroq bo‘ladi.'}</p>
    </section>
  );
}
