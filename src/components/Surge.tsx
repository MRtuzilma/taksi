// ADMIN: vaqtincha qo'shimcha haq. Ob-havoni dastur o'zi tekshirib taklif qiladi, admin tasdiqlaydi.
import { useEffect, useState } from 'react';
import { withSur, SUR_NAME, WEATHER, WEATHER_MS, fuelPct, readWeather, surNow, weatherText, weatherTip, type Weather } from '../live/market';
import { som } from '../live/geo';
import { useLive } from '../live/LiveStore';
import type { Sur, SurKind } from '../live/types';
import { Icon } from './ui';

const ICONS: Record<SurKind, string> = { snow: '❄️', rain: '🌧️', cold: '🥶', fuel: '⛽', gas: '🔥' };
let last: { w: Weather | null; t: number } | null = null;
export function useWeather() {
  const [w, setW] = useState<Weather | null | undefined>(last?.w);
  useEffect(() => {
    const go = () => { if (last && Date.now() - last.t < 60_000) { setW(last.w); return; } readWeather().then((x) => { last = { w: x, t: Date.now() }; setW(x); }); };
    go();
    const t = setInterval(go, 15 * 60_000);
    return () => clearInterval(t);
  }, []);
  return w;
}
function useSur() {
  const live = useLive();
  const put = (k: SurKind, s: Omit<Sur, 'k'> | null) => live.patchConfig({ sur: [...surNow(live.cfg, Date.now()).filter((x) => x.k !== k), ...(s ? [{ k, ...s }] : [])] });
  return { live, put, swap: (s: Sur) => live.patchConfig({ sur: [...surNow(live.cfg).filter((x) => !WEATHER.includes(x.k)), s] }) };
}

/** Taklif: hamma bo'limda tepada turadi, admin javob berguncha */
export function SurTip({ say }: { say: (t: string) => void }) {
  const { live, put, swap } = useSur(), w = useWeather(), { cfg, now, kv } = live;
  const [no, setNo] = useState(() => kv.get('ug-tip-no') ?? '');
  const tip = w && live.ready ? weatherTip(w, cfg, now) : null, key = tip ? `${tip.k}${tip.off ? '-' : '+'}` : '';
  const [was, at] = no.split('|');
  if (!tip || !w || (was === key && now - Number(at) < WEATHER_MS)) return null;
  const skip = () => { const v = `${key}|${Date.now()}`; setNo(v); kv.set('ug-tip-no', v); };
  const add = tip.add, how = add && (add.kind === 'pct' ? `${add.n}%` : som(add.n));
  return (
    <div role="alert" className="flex flex-none flex-wrap items-center gap-3 border-b border-line bg-gold-soft px-4 py-3">
      <span className="text-2xl" aria-hidden="true">{ICONS[tip.k]}</span>
      <span className="min-w-[180px] flex-1 leading-snug"><b className="block text-[15px]">{tip.off ? 'Havo yaxshilandi' : SUR_NAME[tip.k]} ({weatherText(w)})</b><span className="text-sm">{tip.off ? 'Ob-havo uchun qo‘shimcha haqni olib tashlaymi?' : `Narxni ${how} qimmat qilaymi? 3 soatdan keyin o‘zi tugaydi.`}</span></span>
      <span className="flex gap-2"><button onClick={skip} className="h-11 rounded-xl border-[1.5px] border-line bg-white px-4 text-sm font-extrabold">Yo‘q</button>
        <button onClick={() => { if (tip.off) { put(tip.k, null); say('Ob-havo uchun qo‘shimcha haq olib tashlandi.'); } else { swap({ k: tip.k, ...add!, till: Date.now() + WEATHER_MS }); say(`Narx ${how} qimmatlashdi. Yo‘lovchilar sababini ko‘radi.`); } }} className="h-11 rounded-xl bg-brand px-4 text-sm font-extrabold text-ink">{tip.off ? 'Olib tashlash' : 'Tasdiqlash'}</button></span>
    </div>
  );
}

export function Surge({ say }: { say: (t: string) => void }) {
  const { live, put } = useSur(), w = useWeather(), { cfg, now } = live, on = surNow(cfg, now);
  const [base, setBase] = useState(''), [today, setToday] = useState('');
  useEffect(() => { setBase(cfg.fuel?.base ? String(cfg.fuel.base) : ''); setToday(cfg.fuel?.now ? String(cfg.fuel.now) : ''); }, [cfg.fuel?.ts]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = fuelPct(Number(base), Number(today));
  const clock = (t: number) => new Date(t).toTimeString().slice(0, 5);
  const row = (k: SurKind) => {
    const s = on.find((x) => x.k === k), kind = s?.kind ?? 'som', step = kind === 'pct' ? 5 : 500, max = kind === 'pct' ? 50 : 5000;
    const set = (x: Partial<Sur>) => put(k, { kind, n: s?.n ?? 1000, till: WEATHER.includes(k) ? Date.now() + WEATHER_MS : undefined, ...x });
    const pm = 'flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-xl font-extrabold disabled:opacity-30';
    return (
      <div key={k} className="border-b border-hair py-2.5 last:border-0">
        <button role="switch" aria-checked={!!s} disabled={!live.ready} onClick={() => (s ? put(k, null) : set(k === 'fuel' && pct ? { kind: 'pct', n: pct } : {}))} className="flex min-h-11 w-full items-center gap-3 text-left">
          <span className="text-xl" aria-hidden="true">{ICONS[k]}</span><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{SUR_NAME[k]}</b>{s?.till && <span className="text-[13px] text-ink-2">{clock(s.till)} da o‘zi tugaydi</span>}</span>
          <span className={`flex h-7 w-12 flex-none items-center rounded-full px-0.5 ${s ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span></button>
        {s && <div className="mt-2 flex flex-wrap items-center gap-2 pl-9">
          <button aria-label="Kamaytirish" disabled={s.n <= (kind === 'pct' ? 1 : step)} onClick={() => set({ n: Math.max(kind === 'pct' ? 1 : step, s.n - step) })} className={pm}>−</button>
          <b className="min-w-[92px] text-center text-[17px]">+{kind === 'pct' ? `${s.n}%` : som(s.n)}</b>
          <button aria-label="Ko‘paytirish" disabled={s.n >= max} onClick={() => set({ n: Math.min(max, s.n + step) })} className={pm}>+</button>
          <span className="flex gap-1 rounded-xl bg-soft p-1">{(['som', 'pct'] as const).map((x) => <button key={x} aria-pressed={kind === x} onClick={() => kind !== x && set({ kind: x, n: x === 'pct' ? 10 : 1000 })} className={`h-9 rounded-lg px-3 text-sm font-extrabold ${kind === x ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{x === 'som' ? 'so‘m' : '%'}</button>)}</span>
        </div>}
        {k === 'fuel' && <div className="mt-2 flex flex-wrap items-end gap-2 pl-9 text-sm">
          <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Odatdagi litri</span><input type="number" step={100} value={base} onChange={(e) => setBase(e.target.value)} placeholder="13000" className="h-11 w-28 rounded-xl border-[1.5px] border-line px-3 font-bold" /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Bugungi litri</span><input type="number" step={100} value={today} onChange={(e) => setToday(e.target.value)} placeholder="14500" className="h-11 w-28 rounded-xl border-[1.5px] border-line px-3 font-bold" /></label>
          <button disabled={!live.ready || !(Number(base) > 0 && Number(today) > 0)} onClick={() => { live.patchConfig({ fuel: { base: Number(base), now: Number(today), ts: Date.now() }, sur: [...on.filter((x) => x.k !== 'fuel'), ...(pct ? [{ k: 'fuel' as const, kind: 'pct' as const, n: pct }] : [])] }); say(pct ? `Benzin uchun narx ${pct}% oshirildi.` : 'Benzin uchun qo‘shimcha haq kerak emas.'); }} className="h-11 rounded-xl bg-brand px-4 font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{pct ? `+${pct}% qo‘yish` : 'Saqlash'}</button>
          <a href="https://www.goldenpages.uz/uz/benzin-cena/" target="_blank" rel="noopener noreferrer" className="flex h-11 items-center gap-1 font-bold underline">Bugungi narxlar</a>
        </div>}
      </div>
    );
  };
  return (
    <section className="flex flex-col gap-1 rounded-2xl bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-extrabold">Qo‘shimcha haq</h2><span className="text-sm text-ink-2">{w ? `Urganchda hozir: ${weatherText(w)}` : w === null ? 'Ob-havoni olib bo‘lmadi' : 'Ob-havo tekshirilmoqda…'}</span></div>
      <p className="rounded-xl bg-brand-soft px-3 py-2.5 text-[15px] font-bold text-brand-ink">{on.length ? `Damasda 1 kishi: ${som(cfg.damasSeat)} o‘rniga ${som(withSur(cfg.damasSeat, cfg, now))}` : 'Hozir qo‘shimcha haq yo‘q. Narxlar odatdagidek.'}</p>
      {(['rain', 'snow', 'cold', 'fuel', 'gas'] as SurKind[]).map(row)}
      <p className="pt-1 text-[13px] text-ink-3"><Icon name="clock" size={14} className="mr-1 inline" />Ob-havo: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">Open-Meteo</a>. Taklif admin sahifasi ochiq turganda chiqadi.</p>
    </section>
  );
}
