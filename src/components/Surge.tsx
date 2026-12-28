// ADMIN: qo'shimcha haq. Ob-havo qoidasi yoqib qo'yilsa, narx o'zi ko'tariladi va havo yaxshilansa o'zi tushadi.
import { H } from './ui';
import { useEffect, useState } from 'react';
import { RULE0, SUR_NAME, WEATHER, active, fuelPct, surNow, weatherText, withSur, type WKind } from '../live/market';
import { som } from '../live/geo';
import { useLive } from '../live/LiveStore';
import type { Rule, Sur, SurKind } from '../live/types';

const ICONS: Record<SurKind, string> = { snow: '❄️', rain: '🌧️', cold: '🥶', fuel: '⛽', gas: '🔥' };
const AUTO: Record<WKind, string> = { rain: 'Yomg‘ir yog‘sa', snow: 'Qor yog‘sa', cold: 'Havo −10° dan sovuq bo‘lsa' };
const how = (s: { kind: Sur['kind']; n: number }) => (s.kind === 'pct' ? `${s.n}%` : som(s.n));

/** Ob-havo yomonlashdi, qoidasi esa hali yoqilmagan: admin bir bosishda yoqadi */
export function SurTip({ say }: { say: (t: string) => void }) {
  const live = useLive(), { cfg, now, kv, weather: w } = live;
  const [no, setNo] = useState(() => kv.get('ug-tip-no') ?? '');
  const k = live.ready && w ? WEATHER.find((x) => !cfg.auto?.[x] && active(x, w, { since: 0, days: 1 }, now)) : undefined;
  if (!k || !w || no.split(',').includes(k)) return null;
  const skip = () => { const v = [no, k].filter(Boolean).join(','); setNo(v); kv.set('ug-tip-no', v); };
  return (
    <div role="alert" className="flex flex-none flex-wrap items-center gap-3 border-b border-line bg-gold-soft px-4 py-3">
      <span className="text-2xl" aria-hidden="true">{ICONS[k]}</span>
      <span className="min-w-[180px] flex-1 leading-snug"><b className="block text-[15px]">{SUR_NAME[k]} ({weatherText(w)})</b><span className="text-sm">Bunday paytda narx o‘zi {how(RULE0[k])} qimmatlashib, keyin o‘zi tushsinmi?</span></span>
      <span className="flex gap-2"><button onClick={skip} className="h-11 rounded-xl border-[1.5px] border-line bg-white px-4 text-sm font-extrabold">Yo‘q</button>
        <button onClick={() => { live.patchConfig({ auto: { ...cfg.auto, [k]: { ...RULE0[k], on: true, since: 0 } } }); say(`Yoqildi: ${AUTO[k].toLowerCase()}, narx ${how(RULE0[k])} qimmatlashadi.`); }} className="h-11 rounded-xl bg-brand px-4 text-sm font-extrabold text-ink">Tasdiqlash</button></span>
    </div>
  );
}

export function Surge({ say }: { say: (t: string) => void }) {
  const live = useLive(), { cfg, now, weather: w } = live, on = surNow(cfg);
  const [base, setBase] = useState(''), [today, setToday] = useState('');
  useEffect(() => { setBase(cfg.fuel?.base ? String(cfg.fuel.base) : ''); setToday(cfg.fuel?.now ? String(cfg.fuel.now) : ''); }, [cfg.fuel?.ts]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = fuelPct(Number(base), Number(today));
  const hand = (k: SurKind, s: Omit<Sur, 'k'> | null) => live.patchConfig({ sur: [...on.filter((x) => !x.auto && x.k !== k), ...(s ? [{ k, ...s }] : [])] });
  const pm = 'flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-soft text-xl font-extrabold disabled:opacity-30';
  const amount = (s: { kind: Sur['kind']; n: number }, set: (x: { kind: Sur['kind']; n: number }) => void) => { const p = s.kind === 'pct', step = p ? 5 : 500, min = p ? 1 : 500, max = p ? 50 : 5000; return <>
    <button aria-label="Kamaytirish" disabled={s.n <= min} onClick={() => set({ kind: s.kind, n: Math.max(min, s.n - step) })} className={pm}>−</button>
    <b className="min-w-[92px] text-center text-[17px]">+{how(s)}</b>
    <button aria-label="Ko‘paytirish" disabled={s.n >= max} onClick={() => set({ kind: s.kind, n: Math.min(max, s.n + step) })} className={pm}>+</button>
    <span className="flex gap-1 rounded-xl bg-soft p-1">{(['som', 'pct'] as const).map((x) => <button key={x} aria-pressed={s.kind === x} onClick={() => s.kind !== x && set({ kind: x, n: x === 'pct' ? 10 : 1000 })} className={`h-9 rounded-lg px-3 text-sm font-extrabold ${s.kind === x ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{x === 'som' ? 'so‘m' : '%'}</button>)}</span></>; };
  const head = (k: SurKind, t: string, s: string, lit: boolean, tap: () => void) => (
    <button role="switch" aria-checked={lit} disabled={!live.ready} onClick={tap} className="flex min-h-11 w-full items-center gap-3 text-left">
      <span className="text-xl" aria-hidden="true">{ICONS[k]}</span><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{t}</b><span className="text-[13px] text-ink-2">{s}</span></span>
      <span className={`flex h-7 w-12 flex-none items-center rounded-full px-0.5 ${lit ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span></button>
  );
  const rule = (k: WKind) => {
    const r = cfg.auto?.[k], lit = !!r?.on, works = !!r && lit && active(k, w, r, now);
    const set = (x: Partial<Rule>) => live.patchConfig({ auto: { ...cfg.auto, [k]: { ...RULE0[k], on: true, since: 0, ...r, ...x } } });
    return (
      <div key={k} className="border-b border-hair py-2.5">
        {head(k, AUTO[k], !lit ? 'O‘chiq' : works ? 'Hozir ishlayapti' : 'Yoqilgan, kutib turibdi', lit, () => set(lit ? { on: false } : { on: true, since: Date.now() }))}
        {r && lit && <div className="mt-2 flex flex-wrap items-center gap-2 pl-9">{amount(r, set)}</div>}
        {r && lit && k === 'snow' && <div className="mt-2 flex flex-wrap items-center gap-2 pl-9 text-sm"><b>Qor tingach yana</b><span role="radiogroup" aria-label="Necha kun" className="flex gap-1 rounded-xl bg-soft p-1">{[1, 2, 3].map((d) => <button key={d} role="radio" aria-checked={(r.days ?? 2) === d} onClick={() => set({ days: d })} className={`h-9 rounded-lg px-3 font-extrabold ${(r.days ?? 2) === d ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{d} kun</button>)}</span><b>turadi</b></div>}
      </div>
    );
  };
  const fuel = on.find((x) => x.k === 'fuel'), gas = on.find((x) => x.k === 'gas');
  return (
    <section className="flex flex-col gap-1 rounded-2xl bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><H icon="weather">Qo‘shimcha haq</H><span className="text-sm text-ink-2">{w ? `Urganchda hozir: ${weatherText(w)}` : 'Ob-havo hali kelmadi'}</span></div>
      <p className="rounded-xl bg-brand-soft px-3 py-2.5 text-[15px] font-bold text-brand-ink">{on.length ? `Narx hozir qimmat: masalan, ${som(cfg.damasSeat)} o‘rniga ${som(withSur(cfg.damasSeat, cfg))}` : 'Hozir qo‘shimcha haq yo‘q. Narxlar odatdagidek.'}</p>
      <h3 className="mt-2 text-[15px] font-extrabold">Ob-havo bo‘yicha o‘zi</h3>
      <p className="text-[13px] text-ink-2">Yoqib qo‘ysangiz, narx o‘zi ko‘tariladi va havo yaxshilansa o‘zi tushadi. O‘chirsangiz, darhol tushadi; qayta yoqsangiz, keyingi yog‘ingarchilikni kutadi.</p>
      {(['rain', 'snow', 'cold'] as WKind[]).map(rule)}
      <h3 className="mt-3 text-[15px] font-extrabold">Yoqilg‘i bo‘yicha</h3>
      <div className="border-b border-hair py-2.5">
        {head('gas', SUR_NAME.gas, gas ? 'Yoqilgan. Gaz berilgach o‘chiring' : 'O‘chiq', !!gas, () => hand('gas', gas ? null : { kind: 'som', n: 1000 }))}
        {gas && <div className="mt-2 flex flex-wrap items-center gap-2 pl-9">{amount(gas, (x) => hand('gas', x))}</div>}
      </div>
      <div className="py-2.5">
        {head('fuel', SUR_NAME.fuel, fuel ? 'Yoqilgan' : 'O‘chiq', !!fuel, () => hand('fuel', fuel ? null : pct ? { kind: 'pct', n: pct } : { kind: 'som', n: 1000 }))}
        {fuel && <div className="mt-2 flex flex-wrap items-center gap-2 pl-9">{amount(fuel, (x) => hand('fuel', x))}</div>}
        <div className="mt-2 flex flex-wrap items-end gap-2 pl-9 text-sm">
          <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Odatdagi litri</span><input type="number" step={100} value={base} onChange={(e) => setBase(e.target.value)} placeholder="13000" className="h-11 w-28 rounded-xl border-[1.5px] border-line px-3 font-bold" /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Bugungi litri</span><input type="number" step={100} value={today} onChange={(e) => setToday(e.target.value)} placeholder="14500" className="h-11 w-28 rounded-xl border-[1.5px] border-line px-3 font-bold" /></label>
          <button disabled={!live.ready || !(Number(base) > 0 && Number(today) > 0)} onClick={() => { live.patchConfig({ fuel: { base: Number(base), now: Number(today), ts: Date.now() }, sur: [...on.filter((x) => !x.auto && x.k !== 'fuel'), ...(pct ? [{ k: 'fuel' as const, kind: 'pct' as const, n: pct }] : [])] }); say(pct ? `Benzin uchun narx ${pct}% oshirildi.` : 'Benzin uchun qo‘shimcha haq kerak emas.'); }} className="h-11 rounded-xl bg-brand px-4 font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{pct ? `+${pct}% qo‘yish` : 'Hisoblash'}</button>
          <a href="https://www.goldenpages.uz/uz/benzin-cena/" target="_blank" rel="noopener noreferrer" className="flex h-11 items-center font-bold underline">Bugungi narxlar</a>
        </div>
      </div>
      <p className="pt-1 text-[13px] text-ink-3">Ob-havo: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">Open-Meteo</a></p>
    </section>
  );
}
