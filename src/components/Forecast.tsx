// TALAB, TAKLIF VA PROGNOZ KO'RINISHLARI: haydovchi (xarita ustida) va admin (diagrammalar)
import { useMemo, useState } from 'react';
import { useLive } from '../live/LiveStore';
import { isLive } from '../live/dispatch';
import { balance, basis, FIXED, HALF, heatOf, histOf, HOLIDAYS0, hours, sideOf, verdict, type Ctx, type Side } from '../live/forecast';
import type { LatLng, Line } from '../live/types';
import type { End } from '../live/queue';
import { describe } from '../live/mahallas';
import { meters } from '../live/geo';
import { fmtKm } from '../live/geo';
import { dayKey } from '../live/pul';
import { AiIcon, Icon } from './ui';

/** Prognoz uchun hamma ma'lumot. Tarix va prognoz har daqiqada qayta hisoblanadi */
export function useForecast(): Ctx {
  const live = useLive(), min = Math.floor(live.now / 60_000);
  const n = live.orders.filter((o) => o.state === 'waiting').length;
  return useMemo(() => ({ hist: histOf(live.dmd, live.now, live.cfg.hol), orders: live.orders, drivers: live.drivers.filter((d) => isLive(d, live.now)), wants: live.wants, now: live.now }), [min, n, live.dmd, live.cfg.hol]); // eslint-disable-line react-hooks/exhaustive-deps
}
const clock = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const SIDES: { e: End; ic: string; t: string }[] = [{ e: 'c', ic: 'city', t: 'Shaharda' }, { e: 'a', ic: 'village', t: 'Mahallada' }];
const say = (x: { p: number; s: number }) => { const v = verdict(x); return !x.p && !x.s ? 'Odam ham, mashina ham yo‘q' : v.k === 'odam' ? `${v.n} kishiga joy yetmaydi` : v.k === 'mashina' ? `${v.n} joy ortiqcha` : 'Odam va joy teng'; };

/** TAROZI: bitta chiziq. Chapdan qizil — odam, o'ngdan yashil — bo'sh joy. Teng bo'lsa o'rtadagi nuqtada uchrashadi, ko'pi ikkinchisini surib boradi */
const WD = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'], MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const dateOf = (d: string) => new Date(Number(d.slice(0, 4)), Number(d.slice(4, 6)) - 1, Number(d.slice(6, 8)));
const dayName = (d: string, now: number) => { const t = dateOf(d); return d === dayKey(now - 86400_000) ? 'kecha' : `${t.getDate()}-${MON[t.getMonth()]}, ${WD[t.getDay()]}`; };
/** Asos: aynan shu yarim soatda o'tgan o'xshash kunlarda haqiqatda nechta odam chiqqan */
function Basis({ x, line, e, max = 4 }: { x: Ctx; line: string; e: End; max?: number }) {
  const l = basis(x.hist, line, e, x.now).slice(0, max);
  return l.length ? <span className="text-[13px] leading-snug text-ink-2">Shu vaqtda: {l.map((b) => `${dayName(b.d, x.now)} – ${b.n} kishi`).join('; ')}</span> : null;
}
const Head = ({ t, onClose }: { t: string; onClose: () => void }) => <div className="mb-2 flex items-center gap-2"><AiIcon size={24} className="flex-none" /><b className="min-w-0 flex-1 text-[15px]">{t}</b><button aria-label="Prognozni yopish" onClick={onClose} className="-my-1.5 -mr-1.5 flex h-10 w-10 flex-none items-center justify-center text-ink-2"><Icon name="close" size={18} /></button></div>;
/** Xaritadagi kichik tugma: faqat belgi */
export const AiButton = ({ on, onClick }: { on: boolean; onClick: () => void }) => <button aria-label="Yarim soatlik prognoz" aria-pressed={on} onClick={onClick} className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px] bg-white shadow-md"><AiIcon size={27} /></button>;
/** YO'NALISHSIZ TAKSI: yarim soatdan keyin talab eng ko'p bo'ladigan joylar */
export function RoamForecast({ x, pos, onClose }: { x: Ctx; pos: LatLng | null; onClose: () => void }) {
  const top: { n: string; w: number; m: number | null }[] = [];
  for (const h of heatOf(x, true).sort((a, b) => b.w - a.w)) { const n = describe(h), c = top.find((y) => y.n === n); if (!c && top.length < 3) top.push({ n, w: h.w, m: pos && meters(pos, h) }); }
  return (
    <div role="region" aria-label="Yarim soatlik prognoz" className="rounded-2xl bg-white p-3 shadow-md">
      <Head t={`Talab ko‘p joylar, soat ${clock(x.now + HALF)}`} onClose={onClose} />
      {top.length ? <div className="flex flex-col gap-2">{top.map((h) => <span key={h.n} className="flex flex-col gap-1"><span className="flex justify-between gap-3 text-[14px]"><b className="truncate">{h.n}</b>{h.m != null && <span className="flex-none text-ink-2">{fmtKm(h.m)}</span>}</span><span className="h-2.5 overflow-hidden rounded-full bg-soft"><span className="block h-full rounded-full bg-[#E0528C]" style={{ width: `${h.w * 100}%` }} /></span></span>)}</div>
        : <p className="text-[14px] text-ink-2">Bu vaqtda talab kutilmayapti yoki tarix hali yig‘ilmagan.</p>}
    </div>
  );
}
function Scale({ x, big }: { x: { p: number; s: number }; big?: boolean }) {
  const k = balance(x) * 100, none = !x.p && !x.s;
  return (
    <span className="flex flex-col gap-1" role="img" aria-label={`${x.p} kishi, ${x.s} bo‘sh joy`}>
      <span className="flex justify-between text-[13px] font-extrabold tabular-nums"><span className="text-[#C22F22] dark:text-[#FF8A7E]">{x.p} kishi</span><span className="text-brand-ink">{x.s} joy</span></span>
      <span className={`relative flex overflow-hidden rounded-full ${none ? 'bg-soft' : 'bg-brand'} ${big ? 'h-4' : 'h-3'}`}>
        {!none && <span className="block h-full bg-[#D63A2C] transition-[width] duration-700" style={{ width: `${k}%` }} />}
        <i className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#066057] bg-[#fff] ${big ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5'}`} />
      </span>
    </span>
  );
}
/** HAYDOVCHI: o'z yo'nalishining ikki uchi, xarita ustida */
export function LineForecast({ line, onClose }: { line: Line; onClose: () => void }) {
  const x = useForecast(), l = SIDES.map((s) => ({ ...s, x: sideOf(line, s.e, x) }));
  return (
    <div role="region" aria-label="Yarim soatlik prognoz" className="rounded-2xl bg-white p-3 shadow-md">
      <Head t={`Prognoz, soat ${clock(x.now + HALF)}`} onClose={onClose} />
      <div className="grid grid-cols-2 gap-3">{l.map((s) => <div key={s.e} className="flex min-w-0 flex-col gap-1.5"><span className="flex items-center gap-1.5 text-[14px] font-extrabold"><Icon name={s.ic} size={20} className="flex-none" />{s.t}</span><Scale x={s.x.next} /><span className={`text-[13px] font-bold leading-tight ${verdict(s.x.next).k === 'odam' ? 'text-[#C22F22] dark:text-[#FF8A7E]' : 'text-ink-2'}`}>{say(s.x.next)}</span></div>)}</div>
      {!x.hist.days && <p className="mt-2 text-[13px] leading-snug text-ink-2">Kunlik tarix hali yig‘ilyapti, prognoz taxminiy.</p>}
    </div>
  );
}

const Key = () => <span className="flex gap-3 text-[13px] text-ink-2"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#D63A2C]" />Odam (talab)</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-brand" />Bo‘sh joy (taklif)</span></span>;
const pace = (p: number) => (Math.abs(p - 1) < 0.15 ? '' : p < 1 ? ` (bugun oxirgi 2 soatda odam odatdagidan ${p <= 0.5 ? 'ancha ' : ''}kam, shunga qarab kamaytirildi)` : ` (bugun oxirgi 2 soatda odam odatdagidan ${p >= 1.8 ? 'ancha ' : ''}ko‘p, shunga qarab oshirildi)`);
const why = (s: Side) => [s.wait ? `${s.wait} kishi kutyapti` : '', s.usual ? `yana ${s.usual} kishi chiqishi kutiladi${pace(s.pace)}` : '', s.asked ? `${s.asked} kishi vaqt belgilagan` : '', s.queued ? `navbatda ${s.queued} joy` : '', s.cars ? `${s.cars} ta mashina kelyapti, ${s.coming} joy` : ''].filter(Boolean).join(', ');
/** ADMIN: tanlangan yo'nalishda talab va taklif — hozir, yarim soatdan keyin va kun bo'yi */
export function AdminForecast({ line }: { line: Line }) {
  const x = useForecast(), l = SIDES.map((s) => ({ ...s, x: sideOf(line, s.e, x), day: hours(x.hist, line.id, s.e) }));
  const top = Math.max(1, ...l.flatMap((s) => s.day.map((d) => Math.abs(d.p - d.s)))), h0 = new Date(x.now).getHours(), any = l.some((s) => s.day.some((d) => d.p || d.s));
  const num = (n: number) => (n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : String(Math.round(n)));
  return (
    <section className="flex flex-col gap-3" aria-label="Talab va taklif">
      <div><div className="flex items-center gap-2"><AiIcon size={26} className="flex-none" /><b className="text-[17px]">Talab va taklif</b></div><div className="mt-1"><Key /></div></div>
      {l.map((s) => (
        <div key={s.e} className="flex flex-col gap-2.5 rounded-2xl bg-bg p-3">
          <b className="flex items-center gap-2 text-[15px]"><Icon name={s.ic} size={22} className="flex-none" />{s.t}</b>
          {([['Hozir', s.x.now], [`Yarim soatdan keyin, ${clock(x.now + HALF)}`, s.x.next]] as const).map(([t, y]) => <div key={t} className="flex flex-col gap-1"><span className="text-[13px] font-bold text-ink-2">{t}</span><Scale x={y} big /><span className="text-[13px] font-bold">{say(y)}</span></div>)}
          <Basis x={x} line={line.id} e={s.e} />
          {why(s.x) && <p className="text-[13px] leading-snug text-ink-2">Hisobi: {why(s.x)}.</p>}
          {any && <div>
            <span className="text-[13px] font-bold text-ink-2">{x.hist.days ? `${x.hist.holiday ? 'Bayramda' : WD[new Date(x.now).getDay()][0].toUpperCase() + WD[new Date(x.now).getDay()].slice(1) + ' kuni'}, soatma-soat farqi` : 'Bugun, soatma-soat farqi'}</span>
            <div className="mt-1 relative flex h-[92px] items-stretch gap-[3px]" role="img" aria-label={s.day.filter((d) => d.p || d.s).map((d) => `${d.h}:00 da ${num(d.p)} kishi, ${num(d.s)} joy`).join('; ')}>
              {s.day.map((d) => <span key={d.h} title={`${d.h}:00 – ${d.h + 1}:00: ${num(d.p)} kishi, ${num(d.s)} joy`} className={`relative min-w-0 flex-1 rounded ${d.h === h0 ? 'bg-soft' : ''}`}><i className={`absolute inset-x-0 ${d.p >= d.s ? 'bottom-1/2 rounded-t bg-[#D63A2C]' : 'top-1/2 rounded-b bg-brand'}`} style={{ height: `${(Math.abs(d.p - d.s) / top) * 50}%` }} /></span>)}
              <i className="absolute inset-x-0 top-1/2 h-px bg-ink-3" />
            </div>
            <div className="flex gap-[3px] text-[11px] tabular-nums text-ink-2">{s.day.map((d) => <span key={d.h} className="min-w-0 flex-1 text-center">{d.h % 3 === 0 ? d.h : ''}</span>)}</div>
            <span className="text-[12px] text-ink-2">Tepaga qizil: odam ko‘p. Pastga yashil: mashina ko‘p.</span>
          </div>}
        </div>
      ))}
      <p className="text-[13px] leading-snug text-ink-2">{x.hist.days ? `Prognoz ${x.hist.days} kunlik haqiqiy talabdan chiqadi. Eng ko‘p o‘tgan haftalardagi shu hafta kuni, keyin kecha, keyin o‘tgan oy hisobga olinadi. Har daqiqada yangilanadi.` : 'Kunlik tarix hali yig‘ilyapti. Prognoz bugungi oxirgi bir soatga qarab, har daqiqada yangilanadi. Ertadan aniqroq bo‘ladi.'}</p>
      <Holidays />
    </section>
  );
}

/** ADMIN: bayram kunlari. Bayramda talab boshqacha: o'tgan bayramlarga qarab hisoblanadi */
function Holidays() {
  const live = useLive(), l = [...(live.cfg.hol ?? HOLIDAYS0)].sort(), [open, setOpen] = useState(false), [v, setV] = useState(''), to = dayKey(live.now), put = (x: string[]) => live.patchConfig({ hol: x });
  const nm = (d: string) => { const t = dateOf(d); return `${t.getDate()}-${MON[t.getMonth()]} ${t.getFullYear()}`; }, k = v.replace(/-/g, '');
  return (
    <div className="rounded-2xl bg-bg px-3">
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-12 w-full items-center gap-2 text-left"><Icon name="calendar" size={20} className="flex-none text-brand-ink" /><b className="flex-1 text-[15px]">Bayram kunlari</b><Icon name="next" size={16} className={open ? '-rotate-90' : 'rotate-90'} /></button>
      {open && <div className="flex flex-col gap-2 pb-3">
        <p className="text-[13px] leading-snug text-ink-2">Har yili o‘zi hisobga olinadi: {FIXED.map((d) => `${Number(d.slice(2))}-${MON[Number(d.slice(0, 2)) - 1]}`).join(', ')}. Hayit va qo‘shimcha dam olish kunlarini shu yerga yozing (hozirgi hayit sanalari taxminiy).</p>
        <div className="flex flex-wrap gap-1.5">{l.filter((d) => d >= to).map((d) => <button key={d} aria-label={`${nm(d)} ni olib tashlash`} disabled={!live.ready} onClick={() => put(l.filter((x) => x !== d))} className="flex h-10 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-bold">{nm(d)}<Icon name="close" size={14} /></button>)}</div>
        <div className="flex gap-2"><input type="date" aria-label="Bayram sanasi" value={v} onChange={(e) => setV(e.target.value)} className="h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-line bg-white px-2 text-[15px] font-bold" /><button disabled={k.length !== 8 || l.includes(k) || !live.ready} onClick={() => { put([...l, k]); setV(''); }} className="h-11 flex-none rounded-xl bg-brand px-4 text-sm font-extrabold text-ink disabled:opacity-40">Qo‘shish</button></div>
      </div>}
    </div>
  );
}
