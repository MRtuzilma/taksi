// «Hozir yomg'ir yog'yaptimi?» Haydovchi va yo'lovchidan so'raladi, javobiga qarab tuproq yo'llar chetlab o'tiladi.
import { useEffect, useRef, useState } from 'react';
import { Icon } from './ui';
import { useLive } from '../live/LiveStore';
import { LEVELS, addYog, askRain } from '../live/rain';
import type { LatLng } from '../live/types';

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
          : <div className="mt-1 grid grid-cols-5 gap-1.5">{LEVELS.map((t, i) => <button key={t} onClick={() => send(i + 1)} className="flex min-h-[74px] flex-col items-center justify-end gap-1.5 rounded-xl bg-brand-soft px-0.5 pb-2 pt-2 text-[13px] font-extrabold leading-tight text-brand-ink"><span className="flex h-7 items-end gap-[3px]" aria-hidden="true">{LEVELS.map((_, j) => <i key={j} className={`block w-[5px] rounded-full ${j <= i ? 'bg-current' : 'bg-current opacity-20'}`} style={{ height: 8 + j * 5 }} />)}</span><span className="flex min-h-[32px] items-center text-center">{t}</span></button>)}</div>}
      </>}
    </div>
  );
}
