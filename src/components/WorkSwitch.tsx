// ISHGA CHIQISH: chapdan o'ngga surib yoqiladi (bexosdan bosilib ketmaydi), o'chirish esa bir bosishda.
import { useRef, useState } from 'react';
import { Icon } from './ui';

const KNOB = 48, GAP = 4;
export function WorkSwitch({ on, locked, text, note, onChange }: { on: boolean; /** Ikkinchi qator */ note?: string; /** Buyurtma bor: o'chirib bo'lmaydi */ locked: boolean; text: string; onChange: (on: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), from = useRef<{ x: number; w: number } | null>(null);
  const [x, setX] = useState(0), [drag, setDrag] = useState(false), [nudge, setNudge] = useState(0);
  if (on) return (
    <button role="switch" aria-checked disabled={locked} onClick={() => onChange(false)} aria-label="Liniyadasiz, o‘chirish" className={`flex h-12 min-w-0 flex-1 items-center justify-between gap-1.5 rounded-[14px] bg-brand pr-2 text-ink shadow-md ${note ? 'pl-2' : 'pl-4'}`}>
      {note && <span className="ug-pulse" aria-hidden="true"><i /><i /><i /><u /></span>}<span className="min-w-0 flex-1 text-left leading-tight"><b className={`block truncate font-extrabold ${note ? 'text-[14px]' : 'text-base'}`}>{note ?? text}</b>{note && <span className="block truncate text-[13px] font-semibold">{text}</span>}</span>
      <span className="flex h-9 w-[54px] flex-none items-center justify-end rounded-full bg-[#08857A] px-1"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fff] text-[#08857A]"><Icon name="power" size={18} /></span></span>
    </button>
  );
  const end = (go: boolean) => { const f = from.current; from.current = null; setDrag(false); const done = go && !!f && x >= f.w * 0.75; setX(0); if (done) { try { navigator.vibrate?.(40); } catch { /* */ } onChange(true); } };
  return (
    <div ref={box} role="switch" aria-checked={false} tabIndex={0} aria-label="Liniyaga chiqish: o‘ngga suring"
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); onChange(true); } }}
      onClick={(e) => { if (e.detail === 0) onChange(true); /* ekran o'quvchi dastur */ else if (!drag) setNudge((n) => n + 1); }}
      onPointerDown={(e) => { const w = (box.current?.clientWidth ?? 0) - KNOB - GAP * 2; from.current = { x: e.clientX, w }; e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); }}
      onPointerMove={(e) => { const f = from.current; if (f) setX(Math.max(0, Math.min(f.w, e.clientX - f.x))); }}
      onPointerUp={() => end(true)} onPointerCancel={() => end(false)}
      className="ug-off relative h-12 min-w-0 flex-1 cursor-grab touch-none select-none overflow-hidden rounded-[14px] bg-[#D63A2C] text-[#fff] shadow-md">
      <span className="absolute inset-y-0 left-0 bg-brand" style={{ width: x ? x + KNOB + GAP : 0, transition: drag ? 'none' : 'width .25s ease' }} />
      <span className="absolute inset-0 flex items-center justify-center gap-1 pl-[56px] pr-2 text-[15px] font-extrabold" style={{ opacity: from.current ? Math.max(0, 1 - (x / (from.current.w || 1)) * 1.6) : 1 }}><span className="truncate">Ishga chiqish</span><span className="ug-slide flex flex-none" aria-hidden="true"><Icon name="next" size={16} /><Icon name="next" size={16} className="-ml-2" /><Icon name="next" size={16} className="-ml-2" /></span></span>
      <span key={nudge} className={`absolute top-1 flex h-10 w-12 items-center justify-center rounded-[11px] bg-[#fff] text-[#D63A2C] ${nudge && !drag ? 'ug-nudge' : ''}`} style={{ left: GAP, transform: `translateX(${x}px)`, transition: drag ? 'none' : 'transform .25s ease' }}><Icon name="power" size={22} /></span>
    </div>
  );
}
