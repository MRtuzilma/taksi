import { svcOf } from '../live/svc';
import { useLive } from '../live/LiveStore';
// SAFARNI BAHOLASH (yo'lovchi, ixtiyoriy) va haydovchining yulduzlari hisobi.
import { useState } from 'react';
import type { Act, RatePart, Star, VehicleType } from '../live/types';
import { StarBar, Icon, Overlay, Stars } from './ui';

const PART: Record<RatePart, { t: string; ic: string; w: [string, string, string, string, string] }> = {
  clean: { t: 'Mashina ozodaligi', ic: 'drop', w: ['Juda iflos', 'Iflos', 'O‘rtacha', 'Toza', 'Juda toza'] },
  manner: { t: 'Haydovchi muomalasi', ic: 'smile', w: ['Juda qo‘pol', 'Qo‘pol', 'O‘rtacha', 'Yaxshi', 'Juda yaxshi'] },
  comfort: { t: 'Komfortga mosligi', ic: 'sparkle', w: ['Umuman mos emas', 'Mos emas', 'O‘rtacha', 'Mos', 'To‘liq mos'] },
  trunk: { t: 'Yukxonasi bo‘shligi', ic: 'trunk', w: ['To‘la edi', 'Joy kam edi', 'Yarmi bo‘sh', 'Deyarli bo‘sh', 'Butunlay bo‘sh'] },
};
export const partsOf = (v: VehicleType, comfort?: boolean): RatePart[] => ['clean', 'manner', ...(comfort ? ['comfort' as const] : []), ...(v === 'yengil' ? ['trunk' as const] : [])];
export const average = (p: Star['p']) => { const l = Object.values(p ?? {}); return l.length ? Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 10) / 10 : 0; };

export function RateSheet({ parts, value, onSave, onClose }: { parts: RatePart[]; value?: Star['p']; onSave: (p: NonNullable<Star['p']>) => void; onClose: () => void }) {
  const [p, setP] = useState<NonNullable<Star['p']>>(value ?? {});
  const [open, setOpen] = useState<RatePart | null>(null);
  const n = Object.keys(p).length;
  return (
    <Overlay title="Safarni baholang" onClose={onClose} footer={<button disabled={!n} onClick={() => { onSave(p); onClose(); }} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{n ? `Yuborish, ★ ${average(p).toFixed(1).replace('.', ',')}` : 'Bo‘limni tanlang'}</button>}>
      <div className="flex flex-col gap-2.5">
        <p className="text-[15px] text-ink-2">Majburiy emas. Xohlagan bo‘limingizni bosing.</p>
        {parts.map((k) => { const on = open === k, r = p[k]; return (
          <div key={k} className={`rounded-2xl border-2 ${on ? 'border-brand' : 'border-line'}`}>
            <button aria-expanded={on} onClick={() => setOpen(on ? null : k)} className="flex min-h-[58px] w-full items-center gap-3 px-3.5 text-left"><Icon name={PART[k].ic} size={20} className="flex-none text-brand-ink" /><b className="min-w-0 flex-1 text-base">{PART[k].t}</b>{r ? <b className="flex-none text-base text-brand-ink">★ {r}</b> : <Icon name="next" size={18} className={`flex-none text-ink-3 ${on ? '-rotate-90' : 'rotate-90'}`} />}</button>
            {on && <div className="flex flex-col items-center gap-1 px-2 pb-3"><Stars size={36} value={r} onPick={(x) => setP({ ...p, [k]: x })} /><span className="h-5 text-[15px] font-bold text-ink-2">{r ? PART[k].w[r - 1] : 'Yulduzni bosing'}</span></div>}
          </div>); })}
      </div>
    </Overlay>
  );
}

/** Haydovchi menyusida: yulduzi nimadan tashkil topgani */
export function MyStars({ score, list, act }: { score: { avg: number; n: number } | null; list: Star[]; act?: Act }) {
  const by = (k: RatePart) => { const l = list.map((s) => s.p?.[k]).filter((x): x is number => !!x); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; };
  const f = (x: number) => x.toFixed(1).replace('.', ',');
  const s = score?.avg ?? 5, left = 5 - ((act?.run ?? 0) % 5);
  const [open, setOpen] = useState(false), v = svcOf(useLive().cfg);
  return (
    <div className="rounded-2xl bg-bg px-3.5">
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[52px] w-full items-center gap-2.5 text-left"><b className="min-w-0 flex-1 text-[15px]">Yulduzim</b><StarBar value={s} size={20} /><b className="w-8 text-right text-lg tabular-nums">{f(s)}</b><Icon name="next" size={16} className={`flex-none text-ink-3 ${open ? '-rotate-90' : 'rotate-90'}`} /></button>
      {open && <div className="border-t border-hair pb-3 pt-2.5">
        <div className="flex flex-col gap-1.5 text-[15px]">
          {(['clean', 'manner', 'comfort', 'trunk'] as RatePart[]).map((k) => by(k) != null && <span key={k} className="flex items-center justify-between gap-3"><span className="text-ink-2">{PART[k].t}</span><span className="flex items-center gap-2"><StarBar value={by(k)!} size={15} /><b className="w-7 text-right">{f(by(k)!)}</b></span></span>)}
          <span className="flex justify-between gap-3"><span className="text-ink-2">Olib, voz kechganlaringiz</span><b>{act?.miss ?? 0} ta</b></span>
          <span className="flex justify-between gap-3"><span className="text-ink-2">Ketma-ket bajarganlaringiz</span><b>{act?.run ?? 0} ta</b></span>
        </div>
        <p className="mt-2 text-[13px] leading-snug text-ink-2">{s < 5 ? `Yana ${left} ta safarni bajarsangiz, yulduz ${act && act.run >= 5 ? '0,5' : '0,1'} ga oshadi. ` : ''}{!v.line ? 'Manzil 4,7 dan, narx 4,0 dan baland yulduzda oldindan ko‘rinadi.' : !v.free ? '' : 'Yo‘nalishda yulduz navbatga ta’sir qilmaydi. Butun mashina buyurtmasida manzil 4,7 dan, narx 4,0 dan baland yulduzda oldindan ko‘rinadi.'}</p>
      </div>}
    </div>
  );
}
