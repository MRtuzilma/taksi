// Umumiy kichik komponentlar: logotip, belgilar, tugmalar, ekran qobig'i, pastki menyu.
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';

export function Screen({ children, className = '' }: { children: ReactNode; className?: string }) {
  // Telefon kengligidagi ustun; kompyuterda o'rtada turadi.
  return (
    <div className="min-h-[100dvh] bg-slate-200/60">
      <div className={`relative mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col bg-white shadow-xl ${className}`}>{children}</div>
    </div>
  );
}

export function LogoPin({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 96 120" role="img" aria-label="URGANCHGA logotipi">
      <path d="M48 4C24 4 6 22 6 45c0 30 42 70 42 70s42-40 42-70C90 22 72 4 48 4z" fill="#1E6BFF" />
      <circle cx="48" cy="44" r="27" fill="#FFFFFF" />
      <path d="M33 66 L44 22 L52 22 L63 66 Z" fill="#0B1F4D" />
      <path d="M48 28v6M48 40v6M48 52v7" stroke="#F5B700" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-extrabold tracking-wide ${className}`}>
      URGANCH<span className="text-gold">GA</span>
    </span>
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
      className={`flex h-11 w-11 flex-none items-center justify-center rounded-[14px] ${light ? 'bg-white shadow-md' : 'bg-[#F1F5FC]'}`}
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
    disabled ? 'bg-[#E6ECF5] text-ink-2' : 'bg-brand text-white active:scale-[0.99]'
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
      className={`rounded-[14px] border-2 font-bold text-ink ${active ? 'border-brand bg-brand-soft' : 'border-[#E6ECF5] bg-white'} ${className}`}
    >
      {children}
    </button>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <span className="text-xs font-extrabold tracking-wide text-ink-3">{children}</span>;
}

export function Avatar({ initials, tone = 'navy', size = 48 }: { initials: string; tone?: 'navy' | 'gold' | 'soft'; size?: number }) {
  const t = { navy: 'bg-navy text-white', gold: 'bg-gold text-navy', soft: 'bg-brand-soft text-brand' }[tone];
  return (
    <span style={{ width: size, height: size }} className={`flex flex-none items-center justify-center rounded-full text-base font-extrabold ${t}`}>
      {initials}
    </span>
  );
}

export function BottomNav() {
  const item = 'flex flex-col items-center justify-center gap-0.5 text-xs font-bold';
  const cls = ({ isActive }: { isActive: boolean }) => `${item} ${isActive ? 'text-brand' : 'text-ink-3'}`;
  return (
    <nav className="sticky bottom-0 z-20 grid h-[72px] grid-cols-3 border-t border-[#E6ECF5] bg-white">
      <NavLink to="/xarita" className={cls}><Icon name="map" />Xarita</NavLink>
      <NavLink to="/tarix" className={cls}><Icon name="list" />Buyurtmalarim</NavLink>
      <NavLink to="/profil" className={cls}><Icon name="user" />Profil</NavLink>
    </nav>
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
  swap: <path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" />,
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.5" /></>,
  bell: <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />,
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
      <span className="inline-flex flex-wrap items-center gap-2">
        <button onClick={() => { setAsk(false); onConfirm(); }} className="rounded-lg bg-red-700 px-3 py-1.5 text-[13px] font-extrabold text-white">{confirmText}</button>
        <button onClick={() => setAsk(false)} className="text-[13px] font-bold text-ink-2 underline">Yo‘q</button>
      </span>
    );
  }
  return <button disabled={disabled} onClick={() => setAsk(true)} className={className}>{children}</button>;
}
