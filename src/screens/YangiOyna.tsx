// YO'LOVCHI OYNASINING YANGI KO'RINISHI: katta xarita, pastda bitta katta doira. Oldingi ko'rinish ham turadi (menyuda almashtiriladi).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sideView } from '../components/cars';
import { Icon } from '../components/ui';
import type { VehicleType } from '../live/types';

/** Pastdagi qism: xarita uning ustidan so'nib ko'rinadi. Balandligi xaritaga aytiladi */
export function Dock({ onHeight, children }: { onHeight: (h: number) => void; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), tell = useRef(onHeight);
  tell.current = onHeight;
  useEffect(() => {
    const e = el.current!, ro = new ResizeObserver(() => tell.current(e.offsetHeight - 34));
    ro.observe(e); tell.current(e.offsetHeight - 34);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={el} className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex flex-col items-center gap-2.5 px-3.5 pb-[max(16px,env(safe-area-inset-bottom))] pt-14" style={{ background: 'linear-gradient(to bottom, rgb(var(--surface) / 0), rgb(var(--surface)) 54px)' }}>
      {children}
    </div>
  );
}

/** Katta doira — har doim asosiy ish. `onClick` bo'lmasa, faqat holatni ko'rsatadi */
export function Big({ t, s, onClick, disabled, tone = 'brand', pulse }: { t: ReactNode; s?: ReactNode; onClick?: () => void; disabled?: boolean; tone?: 'brand' | 'dark' | 'wait'; pulse?: boolean }) {
  const cls = `relative flex h-[142px] w-[142px] flex-none flex-col items-center justify-center rounded-full border-[7px] border-white px-2 text-center leading-tight shadow-[0_8px_28px_rgba(7,119,107,.38)] [@media(max-height:660px)]:h-[116px] [@media(max-height:660px)]:w-[116px] ${tone === 'dark' ? 'bg-navy text-white' : tone === 'wait' ? 'bg-white text-ink' : 'bg-brand text-ink disabled:bg-hair disabled:text-ink-2 disabled:shadow-md'}`;
  const in2 = <><b className="text-xl leading-tight [@media(max-height:660px)]:text-lg">{t}</b>{s != null && <span className="mt-0.5 text-[15px] font-bold">{s}</span>}</>;
  return (
    <span className="pointer-events-auto relative flex flex-none">
      {pulse && <span className="ug-ring absolute inset-[-12px] rounded-full bg-brand" aria-hidden="true" />}
      {onClick ? <button onClick={onClick} disabled={disabled} className={cls}>{in2}</button> : <span role="status" className={cls}>{in2}</span>}
    </span>
  );
}
export function Small({ label, onClick, children, dot }: { label: string; onClick: () => void; children: ReactNode; dot?: number }) {
  return <button aria-label={label} onClick={onClick} className="pointer-events-auto relative flex h-[82px] w-[82px] flex-none flex-col items-center justify-center rounded-full border-[1.5px] border-line bg-white text-[14px] font-extrabold leading-tight shadow-[0_4px_16px_rgba(16,24,23,.2)]">{children}{!!dot && <span className="absolute right-0 top-0 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1 text-xs text-white">{dot}</span>}</button>;
}
export const Gap = () => <span className="w-[82px] flex-none" aria-hidden="true" />;
export const Row = ({ children }: { children: ReactNode }) => <div className="flex w-full items-center justify-center gap-4">{children}</div>;

/** Pastdan chiqadigan oyna */
export function Pop({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="absolute inset-0 z-[900] flex items-end justify-center bg-black/45" onClick={onClose}>
      <div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} className="flex max-h-[88%] w-full max-w-[520px] flex-col rounded-t-[30px] bg-white pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="flex flex-none items-center justify-between gap-3 px-4 pb-2 pt-4"><h2 className="text-[25px] font-extrabold leading-tight">{title}</h2><button aria-label="Yopish" onClick={onClose} className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-soft"><Icon name="close" /></button></div>
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain px-4 pb-2 pt-1">{children}</div>
        {footer && <div className="flex-none px-4 pt-2">{footer}</div>}
      </div>
    </div>
  );
}
export function Choice({ on, onClick, t, s, left, right, disabled }: { on?: boolean; onClick: () => void; t: ReactNode; s?: ReactNode; left?: ReactNode; right?: ReactNode; disabled?: boolean }) {
  return (
    <button aria-pressed={on} disabled={disabled} onClick={onClick} className={`flex min-h-[66px] w-full items-center gap-3 rounded-[20px] border-[2.5px] px-3.5 py-2 text-left disabled:opacity-45 ${on ? 'border-brand bg-brand-soft' : 'border-line'}`}>
      {left}
      <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[18px] font-extrabold">{t}</span>{s && <span className="mt-0.5 block text-[14px] font-semibold text-ink-2">{s}</span>}</span>
      {right}
    </button>
  );
}
export const Cap = ({ children }: { children: ReactNode }) => <h3 className="mt-1 text-[15px] font-extrabold text-ink-2">{children}</h3>;

export const Side = ({ v, c, w }: { v: VehicleType; c?: string; w: number }) => <span className="flex-none" style={{ width: w, height: (w * 60) / 104 }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: sideView(v, c) }} />;
/** Mashina raqami va haydovchi */
export function Plate({ v, color, plate, s, sum }: { v: VehicleType; color?: string; plate: string; s: string; sum: string }) {
  return (
    <div className="pointer-events-auto flex w-full max-w-[460px] items-center gap-3 rounded-[22px] border-[1.5px] border-line bg-white px-3.5 py-2.5 shadow-[0_4px_16px_rgba(16,24,23,.18)]">
      <Side v={v} c={color} w={66} />
      <span className="min-w-0 flex-1 leading-tight"><b className="block text-[20px] tracking-wide">{plate}</b><span className="block truncate text-[14px] font-semibold text-ink-2">{s}</span></span>
      <b className="flex-none text-[16px]">{sum}</b>
    </div>
  );
}

/** «Yetib keldim»: manzildan uzoqda bo'lsa, tasodifan bosilmasligi uchun ikkinchi marta so'raladi */
export function Off({ near, onDone }: { near: boolean; onDone: () => void }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return; const t = setTimeout(() => setAsk(false), 5000); return () => clearTimeout(t); }, [ask]);
  return <Big t={ask ? 'Ha, tushdim' : 'Yetib keldim'} s={ask ? 'yana bosing' : undefined} onClick={() => (near || ask ? onDone() : setAsk(true))} />;
}
