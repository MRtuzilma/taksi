// «Hozir yomg'ir yog'yaptimi?» Haydovchi va yo'lovchidan so'raladi, javobiga qarab tuproq yo'llar chetlab o'tiladi.
import { useEffect, useRef, useState } from 'react';
import { Icon } from './ui';
import { useLive } from '../live/LiveStore';
import { LEVELS, addYog, askRain } from '../live/rain';
import type { LatLng } from '../live/types';

/** Bulut va yomg'ir: kuchli bo'lgan sari bulut to'qroq, tomchi ko'p va uzun, oxirgisida chaqmoq */
const SKY = ['#A9D5E4', '#84BED6', '#5E9FC2', '#44789E', '#33587C'], DROPS = [[[20, 4]], [[14, 5], [25, 5]], [[11, 6], [20, 7], [29, 6]], [[9, 7], [16.5, 9], [24, 9], [31.5, 7]], [[8, 8], [14, 11], [26, 11], [32, 8]]];
function Rain({ n }: { n: number }) {
  return (
    <svg width="44" height="44" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <g stroke="#2F8FC4" strokeWidth={1.9 + n * 0.22} strokeLinecap="round" className="ug-rain" style={{ animationDuration: `${1.5 - n * 0.2}s` }}>{DROPS[n].map(([x, l], i) => <path key={i} d={`M${x + 1} ${24.5 + (i % 2) * 2}l${-l * 0.28} ${l}`} style={{ animationDelay: `${i * 0.17}s` }} />)}</g>
      {n === 4 && <path d="M21.500 21l-4.500 7h4l-2.500 7 7-9h-4.200l2.700-5z" fill="#F4B62B" stroke="#fff" strokeWidth=".8" strokeLinejoin="round" />}
      <path d="M11.500 23.500a7 7 0 0 1-.6-13.970A9.500 9.500 0 0 1 29 11.300a6.200 6.200 0 0 1-.5 12.200z" fill={SKY[n]} /><path d="M12 12.500a7.500 7.500 0 0 1 6.500-5" stroke="#fff" strokeOpacity=".6" strokeWidth="1.800" strokeLinecap="round" />
    </svg>
  );
}
const LATER = 'ug-yog-keyin';
export function RainAsk({ me, pos, quiet }: { me: string; pos: LatLng | null; /** Hozir bezovta qilinmasin: haydayapti, taklif keldi, boshqa oyna ochiq */ quiet: boolean }) {
  const live = useLive(), { now, kv } = live;
  const [open, setOpen] = useState(false), [step, setStep] = useState<'ask' | 'level' | 'done'>('ask'), timer = useRef<ReturnType<typeof setTimeout>>();
  const want = live.ready && !!pos && !quiet && live.cfg.mud === 'auto' && now > Number(kv.get(LATER) ?? 0) && askRain(pos, live.weather, live.says, me, now);
  useEffect(() => { if (!want || open) return; const t = setTimeout(() => { setStep('ask'); setOpen(true); }, 4000); return () => clearTimeout(t); }, [want, open]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const later = () => { kv.set(LATER, String(Date.now() + 2 * 3600_000)); setOpen(false); };
  // Javob berilmasa, o'zi yopiladi
  useEffect(() => { if (!open || step === 'done') return; const t = setTimeout(later, 45_000); return () => clearTimeout(t); }, [open, step]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open || (quiet && step !== 'done') || !pos) return null;
  const send = (l: number) => { live.publishYog(me, addYog(live.yogOf(me), l, pos, Date.now())); setStep('done'); timer.current = setTimeout(() => setOpen(false), 2200); };
  return (
    <div role="dialog" aria-label="Yomg‘ir haqida savol" className="pointer-events-auto rounded-2xl bg-white p-3 shadow-xl">
      {step === 'done' ? <p role="status" className="flex items-center gap-2.5 text-[15px] font-bold"><Icon name="check" size={22} className="flex-none text-brand-ink" />Rahmat! Marshrutlar shunga qarab tuziladi.</p> : <>
        <div className="flex items-center gap-2.5"><Icon name="weather" size={26} className="flex-none text-brand-ink" /><b className="min-w-0 flex-1 text-base leading-tight">{step === 'ask' ? 'Hozir yomg‘ir yog‘yaptimi?' : 'Qanchalik kuchli?'}</b><button aria-label="Yopish" onClick={later} className="-mr-1 -mt-1 flex h-11 w-11 flex-none items-center justify-center text-ink-3"><Icon name="close" size={20} /></button></div>
        {step === 'ask' ? <div className="mt-1 flex gap-2"><button onClick={() => send(0)} className="h-12 flex-1 rounded-xl border-[1.5px] border-line text-base font-extrabold">Yo‘q</button><button onClick={() => setStep('level')} className="h-12 flex-1 rounded-xl bg-brand text-base font-extrabold text-ink">Ha</button></div>
          : <div className="mt-1 grid grid-cols-5 gap-1.5">{LEVELS.map((t, i) => <button key={t} onClick={() => send(i + 1)} className="flex min-h-[74px] flex-col items-center justify-end gap-0.5 rounded-xl bg-brand-soft px-0.5 pb-1.5 pt-1.5 text-[13px] font-extrabold leading-tight text-brand-ink"><Rain n={i} /><span className="flex min-h-[32px] items-center text-center">{t}</span></button>)}</div>}
      </>}
    </div>
  );
}
