// Umumiy kichik komponentlar: logotip, belgilar, tugmalar, ekran qobig'i, pastki menyu.
import { WORD } from './word';
import { useCallback, useEffect, useRef, useState, type ReactNode, useId } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { setLook, useLook, type Voice } from '../live/look';
import { say } from '../live/voice';

export function Screen({ children, className = '' }: { children: ReactNode; className?: string }) {
  // Telefon kengligidagi ustun; kompyuterda o'rtada turadi.
  return (
    <div className="h-full min-h-full overflow-y-auto bg-slate-200/60">
      <div className={`relative mx-auto flex min-h-full w-full max-w-[520px] flex-col bg-white shadow-xl ${className}`}>{children}</div>
    </div>
  );
}

/** Logotip: «S» harfi yo'l bo'lib, uydagi nuqtadan shaharga ketadi. `tile` — ilova belgisi ko'rinishida. */
export function Logo({ size = 64, tile = false, still = false, className = '' }: { size?: number; tile?: boolean; /** Qimirlamasin */ still?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Shaharga logotipi" className={`flex-none ${className}`}>
      {tile && <rect width="100" height="100" rx="24" fill="#12CDBB" />}
      <g transform={tile ? 'translate(16 16) scale(.68)' : undefined}>
        <path className={still ? undefined : 'logo-road'} pathLength={100} d="M49 76H57.500a13 13 0 0 0 0-26H42.500a13 13 0 0 1 0-26H73" fill="none" stroke={tile ? '#101817' : '#12CDBB'} strokeWidth="16" strokeLinecap="round" />
        <circle cx="27" cy="76" r="9" fill={tile ? '#FFFFFF' : 'currentColor'} />
      </g>
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <svg role="img" aria-label="Shaharga" viewBox={`0 0 ${WORD.w} ${WORD.h}`} className={`word inline-block ${className}`} style={{ width: `${WORD.w / 2000}em`, height: `${WORD.h / 2000}em`, verticalAlign: '-0.26em' }}>
      <g fill="currentColor"><path d={WORD.body} /><path className="word-top" d={WORD.top} /><path className="word-tail" d={WORD.tail} /></g>
      <g className="word-ga">{WORD.ga.map((d) => <path key={d.length} d={d} />)}</g>
    </svg>
  );
}

export function DemoBadge({ children = 'DEMO' }: { children?: ReactNode }) {
  return (
    <span className="inline-block rounded-full border border-gold bg-gold-soft px-2.5 py-1 text-[11px] font-extrabold text-gold-ink">{children}</span>
  );
}

export function BackButton({ to, light = false }: { to?: string; light?: boolean }) {
  const nav = useNavigate();
  return (
    <button
      aria-label="Orqaga"
      onClick={() => (to ? nav(to) : nav(-1))}
      className={`flex h-11 w-11 flex-none items-center justify-center rounded-[14px] ${light ? 'bg-white shadow-md' : 'bg-soft'}`}
    >
      <Icon name="back" />
    </button>
  );
}

export function Header({ title, back }: { title: string; back?: string }) {
  return (
    <div className="flex items-center gap-3">
      <BackButton to={back} />
      <h1 className="text-[22px] font-extrabold text-ink">{title}</h1>
    </div>
  );
}

export function PrimaryButton({ children, onClick, disabled, to }: { children: ReactNode; onClick?: () => void; disabled?: boolean; to?: string }) {
  const cls = `flex h-14 w-full items-center justify-center gap-2 rounded-xl2 text-base font-extrabold ${
    disabled ? 'bg-hair text-ink-2' : 'bg-brand text-ink active:scale-[0.99]'
  }`;
  if (to && !disabled) return <Link to={to} className={cls}>{children}</Link>;
  return (
    <button className={cls} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Chip({ active, children, onClick, className = '' }: { active: boolean; children: ReactNode; onClick: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-[14px] border-2 font-bold text-ink ${active ? 'border-brand bg-brand-soft' : 'border-hair bg-white'} ${className}`}
    >
      {children}
    </button>
  );
}

/** Butun ekranni egallaydigan oyna (profil, qidiruv, yozishma). */
export function Overlay({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div role="dialog" aria-label={title} className="ovl absolute inset-0 z-[900] flex flex-col bg-white">
      <div className="flex flex-none items-center gap-3 px-4 pb-3 pt-4">
        <button aria-label="Orqaga" onClick={onClose} className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px] bg-soft"><Icon name="back" /></button>
        <h1 className="min-w-0 flex-1 truncate text-xl font-extrabold">{title}</h1>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">{children}</div>
      {footer && <div className="flex-none border-t border-line p-3">{footer}</div>}
    </div>
  );
}

/** Telefonning "orqaga" tugmasi ilovadan chiqib ketmasin: avval ochiq oynani yopadi. */
export function useBack(open: boolean, close: () => void, off = false) {
  const ref = useRef(close), still = useRef(open);
  ref.current = close; still.current = open;
  useEffect(() => {
    if (!open || off) return;
    history.pushState({ ug: 1 }, '');
    let popped = false;
    // Ichma-ich oynada faqat ustkisi yopiladi: keyingi «orqaga» ham ilovadan chiqarib yubormasin
    const h = () => { popped = true; ref.current(); setTimeout(() => { if (still.current && popped) { history.pushState({ ug: 1 }, ''); popped = false; } }, 60); };
    window.addEventListener('popstate', h);
    return () => { window.removeEventListener('popstate', h); if (!popped) history.back(); };
  }, [open, off]);
}

/** Pastki panel balandligi: xarita shunga qarab ochiq qismga joylashadi. */
export function useHeight(): [(el: HTMLDivElement | null) => void, number] {
  const [h, setH] = useState(260);
  const ro = useRef<ResizeObserver | null>(null);
  const set = useCallback((el: HTMLDivElement | null) => {
    ro.current?.disconnect();
    if (!el) return;
    ro.current = new ResizeObserver(() => setH(el.offsetHeight));
    ro.current.observe(el);
    setH(el.offsetHeight);
  }, []);
  return [set, h];
}

/**
 * PASTKI PANEL: tepasidagi tutqichdan tortib kattalashtiriladi va kichraytiriladi. Sig'magan ma'lumot bo'lsa, tutqich feruza bo'lib
 * yonib-o'chadi; bosilsa, tortilsa yoki oxirigacha surilsa oq bo'lib qoladi. `watch` o'zgarsa (yangi ma'lumot), yana yonadi.
 */
export function Sheet({ children, footer, watch, mode, limit = 0.5, onHeight }: { children: ReactNode; footer?: ReactNode; watch: string; mode: string; limit?: number; onHeight: (h: number) => void }) {
  const root = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number | null>(null);
  const [seen, setSeen] = useState(false);
  const [more, setMore] = useState(false);
  const [wide, setWide] = useState(false);
  const drag = useRef<{ y: number; h: number; moved: boolean } | null>(null);
  const tell = useRef(onHeight); tell.current = onHeight;
  const check = () => { const b = body.current; if (b) setMore(b.scrollHeight - b.clientHeight - b.scrollTop > 14); };
  useEffect(() => { setSeen(false); }, [watch]);
  useEffect(() => { setH(null); if (body.current) body.current.scrollTop = 0; }, [mode]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { check(); setWide((el.parentElement?.clientWidth ?? 0) >= 900); if (!drag.current) tell.current(el.offsetHeight); });
    ro.observe(el); if (inner.current) ro.observe(inner.current); if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, []);
  const range = () => { const r = root.current!, b = body.current!, rest = r.offsetHeight - b.clientHeight, H = r.parentElement!.clientHeight; return { min: Math.min(H * 0.3, rest + (footer ? 14 : 70)), max: Math.min(H * 0.86, rest + b.scrollHeight), H }; };
  const up = () => {
    const d = drag.current; drag.current = null;
    if (!d) return;
    setSeen(true);
    if (!d.moved && !(more && !seen)) { const { max, H } = range(); setH(d.h < max - 8 ? max : Math.min(max, H * limit)); }
    if (root.current) tell.current(root.current.offsetHeight);
  };
  const lit = more && !seen;
  return (
    <div ref={root} className="sheet flex flex-col" style={wide ? undefined : { maxHeight: h ? '86%' : `${limit * 100}%`, height: h ?? undefined }}>
      <button aria-label={lit ? 'Pastda siz ko‘rmagan ma’lumot bor' : 'Panelni kattalashtirish yoki kichraytirish'} className="grab"
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); drag.current = { y: e.clientY, h: root.current!.offsetHeight, moved: false }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d || wide) return; const k = d.y - e.clientY; if (Math.abs(k) > 5) d.moved = true; if (d.moved) { const { min, max } = range(); setH(Math.max(min, Math.min(max, d.h + k))); } }}
        onPointerUp={up} onPointerCancel={up} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { const { max, H } = range(), now = root.current!.offsetHeight; setSeen(true); setH(now < max - 8 ? max : Math.min(max, H * limit)); } }}><span className={lit ? 'lit' : ''} /></button>
      <div ref={body} onScroll={() => { const b = body.current!; check(); if (b.scrollHeight - b.clientHeight - b.scrollTop < 14) setSeen(true); }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3"><div ref={inner}>{children}</div></div>
      {footer && <div className="flex-none px-4 pb-3 pt-1">{footer}</div>}
    </div>
  );
}

/** Tungi va kunduzgi rejim tugmasi */
export function NightButton({ className = '' }: { className?: string }) {
  const { dark } = useLook();
  return <button aria-pressed={dark} aria-label={dark ? 'Kunduzgi rejim' : 'Tungi rejim'} onClick={() => setLook({ dark: !dark })} className={`flex flex-none items-center justify-center rounded-2xl bg-white ${className}`}><Icon name={dark ? 'sun' : 'moon'} /></button>;
}
/** Ovoz va ko'rinish: har kim o'ziga moslaydi */
/** Menyu qatori */
export function Row({ icon, t, s, v, onClick, off, open }: { icon: string; t: string; s?: string; v?: string; onClick: () => void; off?: boolean; open?: boolean }) {
  return (
    <button disabled={off} aria-expanded={open} onClick={onClick} className="flex min-h-[54px] w-full items-center gap-3 border-b border-hair py-1.5 text-left last:border-0 disabled:opacity-40">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name={icon} size={20} /></span>
      <span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{t}</b>{s && <span className="block truncate text-[13px] text-ink-2">{s}</span>}</span>
      {v && <b className="flex-none text-[15px] text-brand-ink">{v}</b>}
      <Icon name="next" size={18} className={`flex-none text-ink-3 ${open == null ? '' : open ? '-rotate-90' : 'rotate-90'}`} />
    </button>
  );
}
export function Prefs({ driver }: { driver?: boolean }) {
  const { voice, dark, tilt, guide } = useLook();
  const row = (ic: string, t: string, on: boolean, f: () => void) => <button role="switch" aria-checked={on} onClick={f} className="flex min-h-11 items-center justify-between gap-3 text-left text-[15px] font-bold"><span className="flex min-w-0 items-center gap-3"><Icon name={ic} size={20} className="flex-none text-brand-ink" />{t}</span><span className={`flex h-7 w-12 flex-none items-center rounded-full px-0.5 ${on ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span></button>;
  return (
    <div className="flex flex-col rounded-2xl bg-bg px-3.5 py-1.5">
      <div className="flex min-h-12 items-center gap-3"><span className="flex flex-1 items-center gap-3 text-[15px] font-bold"><Icon name="sound" size={20} className="flex-none text-brand-ink" />Ovoz</span>
      <div role="radiogroup" aria-label="Kim gapirsin?" className="flex flex-none gap-0.5 rounded-xl bg-soft p-0.5">
        {([['madina', 'Madina'], ['temur', 'Temur'], ['off', 'Ovozsiz']] as [Voice, string][]).map(([k, t]) => <button key={k} role="radio" aria-checked={voice === k} onClick={() => { setLook({ voice: k }); if (k !== 'off') say('hello', k); }} className={`h-10 rounded-[10px] px-3 text-[14px] font-extrabold ${voice === k ? 'bg-brand text-ink' : 'text-ink-2'}`}>{t}</button>)}
      </div></div>
      {driver && row('route', 'Yo‘lni ovozda ko‘rsatish', guide, () => setLook({ guide: !guide }))}
      {driver && row('moon', 'Tungi rejim', dark, () => setLook({ dark: !dark }))}
      {driver && row('cube', 'Xarita 3D ko‘rinishda', tilt, () => setLook({ tilt: !tilt }))}
    </div>
  );
}
/** Beshta yulduz */
export function Stars({ value = 0, onPick, size = 30 }: { value?: number; onPick: (r: number) => void; size?: number }) {
  return <span className="flex">{[1, 2, 3, 4, 5].map((r) => (
    <button key={r} aria-label={`${r} yulduz`} onClick={() => onPick(r)} style={{ width: size + 12, height: size + 16 }} className={`flex items-center justify-center ${value >= r ? 'text-brand' : 'text-mute'}`}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
    </button>))}</span>;
}
/** SUN'IY INTELLEKT belgisi: «AI» va to'rt burchakli yulduzcha, binafsha-ko'k-pushti rangda */
export function AiIcon({ size = 28, className = '' }: { size?: number; className?: string }) {
  const id = 'ai' + useId().replace(/:/g, '');
  return <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`ug-ai ${className ?? ''}`}><defs><linearGradient id={id} x1="2" y1="25" x2="26" y2="3" gradientUnits="userSpaceOnUse"><stop stopColor="#2F6BFF" /><stop offset=".5" stopColor="#8B45F5" /><stop offset="1" stopColor="#EC4899" /></linearGradient></defs>
    <path d="M3 24L8.800 9.500 14.600 24M5 19.200h7.600M19 14.500V24" stroke={`url(#${id})`} strokeWidth="2.900" strokeLinecap="round" strokeLinejoin="round" /><path d="M20.500 1.500c.6 3.700 1.800 4.900 5.500 5.500-3.700.6-4.900 1.800-5.500 5.500-.6-3.700-1.800-4.900-5.500-5.500 3.700-.6 4.900-1.800 5.500-5.500z" fill={`url(#${id})`} /></svg>;
}
/** Yulduz qatori: 4,5 bo'lsa to'rt yarim yulduz yonadi */
export function StarBar({ value, size = 18 }: { value: number; size?: number }) {
  const row = <span className="flex flex-none">{[1, 2, 3, 4, 5].map((i) => <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="flex-none"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900z" /></svg>)}</span>;
  return <span role="img" aria-label={`5 dan ${value.toFixed(1).replace('.', ',')}`} className="relative inline-flex flex-none text-mute">{row}<span className="absolute inset-y-0 left-0 overflow-hidden text-[#F5B301]" style={{ width: `${Math.max(0, Math.min(1, value / 5)) * 100}%` }}>{row}</span></span>;
}
export const stars = (r: { avg: number } | null) => (r ? `★ ${r.avg.toFixed(1).replace('.', ',')}` : '');

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (n: number) => void; label: string }) {
  const b = 'flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold disabled:opacity-35';
  return (
    <span className="flex flex-none items-center gap-1" role="group" aria-label={label}>
      <button aria-label={`${label}: kamaytirish`} disabled={value <= min} onClick={() => onChange(value - 1)} className={`${b} border-[1.5px] border-line`}>−</button>
      <span className="w-8 text-center text-xl font-extrabold tabular-nums" aria-live="polite">{value}</span>
      <button aria-label={`${label}: ko‘paytirish`} disabled={value >= max} onClick={() => onChange(value + 1)} className={`${b} bg-brand text-ink`}>+</button>
    </span>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <span className="text-xs font-extrabold tracking-wide text-ink-3">{children}</span>;
}

export function Avatar({ initials, tone = 'soft', size = 48 }: { initials: string; tone?: 'navy' | 'gold' | 'soft'; size?: number }) {
  const t = { navy: 'bg-brand text-ink', gold: 'bg-gold text-navy', soft: 'bg-brand-soft text-brand-ink' }[tone];
  return (
    <span style={{ width: size, height: size }} className={`flex flex-none items-center justify-center rounded-full text-base font-extrabold ${t}`}>
      {initials}
    </span>
  );
}

const PATHS: Record<string, ReactNode> = {
  back: <path d="M15 6l-6 6 6 6" />,
  next: <path d="M9 6l6 6-6 6" />,
  map: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
  list: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-7 8-7s8 3 8 7" /></>,
  pin: <><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  locate: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>,
  walk: <><circle cx="13" cy="4" r="1.8" /><path d="M7 21l3-7M10 14l-1-5 4-1.500 2 3 3 1M9 9l-3 2v3M10 14l4 2.500V21" /></>,
  arrow: <path d="M20.500 3.500L3 10.800l7.300 2.900 2.900 7.300z" fill="currentColor" />,
  swap: <path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" />,
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.5" /></>,
  bell: <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />,
  chat: <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 10h8M8 13h5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  wallet: <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18M16 14.500h1.500" /></>,
  full: <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  micoff: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16" /></>,
  cam: <><rect x="3" y="6" width="12" height="12" rx="3" /><path d="M15 11l6-3.500v9L15 13" /></>,
  camoff: <><rect x="3" y="6" width="12" height="12" rx="3" /><path d="M15 11l6-3.500v9L15 13M4 4l16 16" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 7.500l8 6 8-6" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2.500" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  gift: <><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M3 8h18v3H3zM12 8v12M12 8c-2-5-7-4-5-1 .8 1 3 1 5 1zM12 8c2-5 7-4 5-1-.8 1-3 1-5 1z" /></>,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  sign: <><path d="M12 13v8M9 21h6" /><circle cx="12" cy="7.500" r="5" /><path d="M9.800 7.500h4.400" /></>,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  send: <path d="M4 12l16-8-6 17-3-7-7-2z" />,
  moon: <path d="M20 14.5A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" /></>,
  // Bitta uslub: ingichka chiziq, yumaloq uchlar, bo'yalmagan. Yangi belgi ham 24×24 katakda shunday chiziladi
  car: <><path d="M5 17H3.500A1.500 1.500 0 0 1 2 15.500V13a2 2 0 0 1 1.600-2L6 10.500l2.200-3.600A2 2 0 0 1 9.900 6h4.400a2 2 0 0 1 1.500.700L19 10.500l1.700.400A1.700 1.700 0 0 1 22 12.600v2.900a1.500 1.500 0 0 1-1.500 1.500H19M9.500 17h5M6 10.500h13" /><circle cx="7.200" cy="17" r="2.200" /><circle cx="16.800" cy="17" r="2.200" /></>,
  van: <><path d="M5 17H3.500A1.500 1.500 0 0 1 2 15.500V8a2 2 0 0 1 2-2h12a2 2 0 0 1 1.800 1.100l2.200 4.400 1.200.500a1.300 1.300 0 0 1 .800 1.200v2.300a1.500 1.500 0 0 1-1.500 1.500H19M9.500 17h5M2 11.500h18M8.500 6v5.500M14.500 6v5.500" /><circle cx="7.200" cy="17" r="2.200" /><circle cx="16.800" cy="17" r="2.200" /></>,
  android: <><rect x="6" y="2.500" width="12" height="19" rx="3" /><path d="M12 5.500v.01M10.500 9.500v5l4-2.500z" /></>,
  iphone: <><rect x="6" y="2.500" width="12" height="19" rx="3" /><path d="M10.800 5.500h2.400M12 9v5.500M9.700 12.300l2.300 2.200 2.300-2.200M10.500 18.500h3" /></>,
  route: <><circle cx="6" cy="19" r="2.200" /><circle cx="18" cy="5" r="2.200" /><path d="M8.200 19H15a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h6.800" /></>,
  stop: <><rect x="5" y="3" width="14" height="10" rx="2.500" /><path d="M12 13v8M9 21h6M9 8h6" /></>,
  ban: <><circle cx="12" cy="12" r="9" /><path d="M5.700 5.700l12.600 12.600" /></>,
  calendar: <><rect x="3.500" y="5" width="17" height="15.500" rx="3" /><path d="M3.500 10h17M8 3v4M16 3v4M8 14h3" /></>,
  history: <><path d="M4 5v4h4" /><path d="M4.500 9a8.500 8.500 0 1 1-.900 5" /><path d="M12 8v4.500l3 1.700" /></>,
  tag: <><path d="M3.500 11.500V5a1.500 1.500 0 0 1 1.500-1.500h6.500a2 2 0 0 1 1.400.600l7 7a2 2 0 0 1 0 2.800l-6 6a2 2 0 0 1-2.800 0l-7-7a2 2 0 0 1-.600-1.400z" /><path d="M8 8v.01" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M10.300 3.500h3.400l.6 2.500 1.700 1 2.500-.700 1.700 2.900-1.900 1.800v2l1.900 1.800-1.700 2.900-2.500-.700-1.700 1-.6 2.500h-3.400l-.6-2.500-1.700-1-2.500.700-1.700-2.900L5.700 13v-2L3.800 9.200l1.700-2.900 2.500.700 1.700-1z" /></>,
  users: <><circle cx="9" cy="8" r="3.500" /><path d="M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.600c2.100.800 3.500 2.700 3.500 5.400" /></>,
  invite: <><circle cx="10" cy="8" r="3.500" /><path d="M3 20c0-3.600 3.100-6 7-6 1.500 0 2.900.400 4 1M18 14v6M15 17h6" /></>,
  coins: <><ellipse cx="12" cy="6.500" rx="7.500" ry="3" /><path d="M4.500 6.500v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6.500M4.500 12v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V12" /></>,
  percent: <><path d="M18.500 5.500l-13 13" /><circle cx="7" cy="7" r="2.500" /><circle cx="17" cy="17" r="2.500" /></>,
  chart: <path d="M4 4v14.500A1.500 1.500 0 0 0 5.500 20H20M9 16v-4M13.500 16V8M18 16v-6" />,
  photo: <><path d="M4.500 8h3l1.500-2.500h6L16.500 8h3A1.500 1.500 0 0 1 21 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500v-8A1.500 1.500 0 0 1 4.500 8z" /><circle cx="12" cy="13.200" r="3.200" /></>,
  video: <><rect x="3" y="6.500" width="12.500" height="11" rx="2.500" /><path d="M15.500 10.500l5.500-3v9l-5.500-3" /></>,
  book: <path d="M12 6.500C10.500 5 8 4.500 4.500 4.500A1 1 0 0 0 3.500 5.500v12a1 1 0 0 0 1 1c3.500 0 6 .500 7.500 2 1.500-1.500 4-2 7.500-2a1 1 0 0 0 1-1v-12a1 1 0 0 0-1-1C16 4.500 13.500 5 12 6.500zM12 6.500v14" />,
  shield: <path d="M12 3l7.500 2.800v5.700c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500V5.800zM8.800 12l2.300 2.300 4.200-4.300" />,
  help: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="2.500" y="13" width="4.500" height="6" rx="2" /><rect x="17" y="13" width="4.500" height="6" rx="2" /><path d="M19.500 19c0 1.500-1.500 2.500-4 2.500H13" /></>,
  id: <><rect x="2.500" y="7" width="19" height="10" rx="2.500" /><path d="M6.500 7v10M10 12h8" /></>,
  sparkle: <path d="M12 3.500l2 5.800a2 2 0 0 0 1.300 1.200l5.200 1.500-5.200 1.800a2 2 0 0 0-1.300 1.200l-2 5.500-2-5.500a2 2 0 0 0-1.300-1.200L3.500 12l5.200-1.500A2 2 0 0 0 10 9.300z" />,
  weather: <path d="M7 15.500a4 4 0 0 1-.300-8 5.500 5.500 0 0 1 10.500 1.300A3.400 3.400 0 0 1 17 15.500M8.500 18.500l-.800 2M12.500 17.500l-1.200 3M16.500 18.500l-.800 2" />,
  ticket: <path d="M3 9.500V7a1.500 1.500 0 0 1 1.500-1.500h15A1.500 1.500 0 0 1 21 7v2.500a2.500 2.500 0 0 0 0 5V17a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17v-2.500a2.500 2.500 0 0 0 0-5zM14.500 6v2.500M14.500 11v2M14.500 15.500V18" />,
  trophy: <path d="M7.500 4h9v5.500a4.500 4.500 0 0 1-9 0zM7.500 5.500H4V7a3.500 3.500 0 0 0 3.700 3.500M16.500 5.500H20V7a3.500 3.500 0 0 1-3.700 3.500M12 14v3.500M8.500 20.500h7M9.500 20.500c0-1.800 1-3 2.500-3s2.500 1.200 2.500 3" />,
  sound: <path d="M4 10v4a1 1 0 0 0 1 1h3l4.500 3.800V5.200L8 9H5a1 1 0 0 0-1 1zM16 9a4.200 4.200 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" />,
  cube: <path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9" />,
  // Tomon belgilari: o'qimasdan ham bilinadi — baland binolar shahar, hovli va daraxt mahalla
  city: <path d="M2.500 20.500h19M4 20.500V11h5M9 20.500V4.500A1 1 0 0 1 10 3.500h5a1 1 0 0 1 1 1v16M16 9.500h3.500a1 1 0 0 1 1 1v10M11.500 7.500h2M11.500 11h2M11.500 14.500h2" />,
  village: <path d="M2 20.500h20M2 11.500L7.700 6l5.800 5.500M3.800 10v10.500M11.700 10v10.500M7.750 20.500V15.500M18.500 20.500v-8M18.500 5.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z" />,
  power: <path d="M12 3.500v8M7 6.500a8 8 0 1 0 10 0" />,
  play: <path d="M7.500 5.200v13.600a1 1 0 0 0 1.500.900l11-6.800a1 1 0 0 0 0-1.800L9 4.300a1 1 0 0 0-1.500.900z" />,
  trunk: <><rect x="4" y="8" width="16" height="12" rx="2.500" /><path d="M9 8V5.500A1.500 1.500 0 0 1 10.500 4h3A1.500 1.500 0 0 1 15 5.500V8M4 13.500h16" /></>,
  drop: <path d="M12 3.500c3.500 4 6 7 6 10.300a6 6 0 0 1-12 0c0-3.300 2.500-6.300 6-10.300zM9.500 14.500a2.700 2.700 0 0 0 2.200 2.500" />,
  smile: <><circle cx="12" cy="12" r="9" /><path d="M8.500 14.500a4.300 4.300 0 0 0 7 0M9 9.500v.01M15 9.500v.01" /></>,
  seat: <path d="M7 4.500l1.500 9H16a2 2 0 0 1 2 2V17H8a3 3 0 0 1-3-2.500L3.800 6M8 17v3M16 17v3" />,
  megaphone: <path d="M4 10v4a1 1 0 0 0 1 1h3l9 4.500v-15L8 9H5a1 1 0 0 0-1 1zM8 15l1.200 5M20 10v4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  wheel: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" /><path d="M12 3v6.5M4.5 15.5l5.4-2.3M19.5 15.5l-5.4-2.3" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></>,
};

export function Icon({ name, size = 22, className = '' }: { name: keyof typeof PATHS | string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {PATHS[name]}
    </svg>
  );
}

/** Bo'lim sarlavhasi: oldida bitta kichik belgi. Har qatorga emas, faqat bo'lim boshiga */
export function H({ icon, className = '', children }: { icon: string; className?: string; children: ReactNode }) {
  return <h2 className={`flex items-center gap-2 text-lg font-extrabold leading-tight ${className}`}><Icon name={icon} size={21} className="flex-none text-brand-ink" /><span className="min-w-0">{children}</span></h2>;
}

/** UZUN IZOH: yig'ilgan turadi, kerak bo'lsa ochiladi. Sahifa faqat ish tugmalaridan iborat bo'lib ko'rinadi */
export function Note({ children, t = 'Qanday ishlaydi?' }: { children: ReactNode; t?: string }) {
  const [on, setOn] = useState(false);
  return <div><button type="button" aria-expanded={on} onClick={() => setOn(!on)} className="-my-1 flex min-h-10 items-center gap-1.5 text-sm font-bold text-brand-ink"><Icon name="info" size={17} className="flex-none" />{t}<Icon name="next" size={14} className={`flex-none ${on ? '-rotate-90' : 'rotate-90'}`} /></button>{on && <div className="mt-1 rounded-xl bg-bg px-3 py-2.5 text-sm leading-snug text-ink-2">{children}</div>}</div>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'demo'; children: ReactNode }) {
  const t = tone === 'demo' ? 'border border-gold bg-gold-soft text-gold-ink' : 'bg-brand-soft text-ink';
  return (
    <div className={`flex items-start gap-2.5 rounded-[14px] px-3.5 py-3 text-[13px] leading-snug ${t}`}>
      <Icon name={tone === 'demo' ? 'info' : 'clock'} size={18} className="mt-0.5 flex-none" />
      <div>{children}</div>
    </div>
  );
}

/** Ikki bosqichli tasdiq tugmasi: birinchi bosishda "Ha, ..." so'raladi. (Brauzerning confirm() oynasi ba'zi joylarda ishlamaydi.) */
export function ConfirmButton({ children, confirmText, onConfirm, className = '', disabled }: { children: ReactNode; confirmText: string; onConfirm: () => void; className?: string; disabled?: boolean }) {
  const [ask, setAsk] = useState(false);
  if (ask) {
    return (
      <span className="flex w-full items-center gap-2">
        <button onClick={() => setAsk(false)} className="h-12 flex-1 rounded-xl border-[1.5px] border-line text-sm font-extrabold">Yo‘q</button>
        <button onClick={() => { setAsk(false); onConfirm(); }} className="h-12 flex-[1.4] rounded-xl bg-red-700 px-2 text-sm font-extrabold text-white">{confirmText}</button>
      </span>
    );
  }
  return <button disabled={disabled} onClick={() => setAsk(true)} className={className}>{children}</button>;
}
