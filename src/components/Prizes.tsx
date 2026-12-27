// YUTUQLAR: rasmlar qatori (lototron tagida tebranib turadi), ro'yxat va admin tanlovi.
import { useState } from 'react';
import { PRIZES, prizeSvg } from '../live/prizes';
import type { Game, Prize } from '../live/types';
import { Icon } from './ui';

export const Pic = ({ k, size }: { k: string; size: number }) => <span aria-hidden="true" className="flex flex-none items-center justify-center rounded-[24%] bg-[#DDF3EF]" style={{ width: size, height: size, padding: size * 0.1 }} dangerouslySetInnerHTML={{ __html: prizeSvg(k) }} />;

/** Hamma yutuq doim ko'rinadi: ko'paysa rasmlar kichrayadi. Har 10 soniyada ketma-ket tebranadi */
export function Shelf({ list, now, onPick }: { list: { k: string; n: string; won: boolean }[]; now: number; onPick?: (i: number) => void }) {
  const n = list.length, size = n <= 5 ? 64 : n <= 12 ? 50 : n <= 24 ? 38 : 27;
  return <div role="group" aria-label="Yutuqlar" className="flex flex-wrap items-center justify-center gap-1.5">{list.map((p, i) => {
    const on = i === now && !p.won, body = <><span className="ug-shake block" style={{ animationDelay: `${(i % 12) * 0.09}s` }}><Pic k={p.k} size={size} /></span>{p.won && <span className="absolute inset-0 flex items-center justify-center rounded-[24%] bg-[#071F1Dcc] text-[#FFC61A]"><Icon name="check" size={size * 0.6} /></span>}</>;
    const cls = `relative rounded-[24%] ${on ? 'ring-[3px] ring-[#FFC61A]' : ''}`, label = `${p.n}${p.won ? ', yutildi' : on ? ', hozir o‘ynaladi' : ''}`;
    return onPick ? <button key={i} title={p.n} aria-label={label} aria-pressed={on} disabled={p.won} onClick={() => onPick(i)} className={cls}>{body}</button> : <span key={i} title={p.n} role="img" aria-label={label} className={cls}>{body}</span>;
  })}</div>;
}

export const PrizeList = ({ g }: { g: Game }) => (g.prizes?.length ? <section><h2 className="mb-2 text-[17px] font-extrabold">Yutuqlar</h2><div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">{g.prizes.map((p, i) => <div key={i} className="flex flex-col items-center gap-1.5 rounded-2xl bg-bg p-2.5 text-center"><Pic k={p.k} size={64} /><b className="line-clamp-2 text-[13px] leading-tight">{p.n}</b>{p.q > 1 && <span className="text-[13px] text-ink-2">{p.q} ta</span>}</div>)}</div></section> : null);

const plain = (s: string) => s.toLowerCase().replace(/[‘’']/g, '');

/** ADMIN: bitta ixcham ro'yxat, keraklilari belgilab chiqiladi. Belgilanganining nomi va soni shu qatorda o'zgaradi */
export function PrizeEditor({ value, onChange }: { value: Prize[]; onChange: (p: Prize[]) => void }) {
  const [q, setQ] = useState(''), [own, setOwn] = useState(''), [only, setOnly] = useState(false);
  const total = value.reduce((a, p) => a + p.q, 0), room = total < 100;
  const set = (i: number, x: Partial<Prize>) => onChange(value.map((p, k) => (k === i ? { ...p, ...x } : p)));
  const flip = (k: string, n: string, i: number) => { if (i >= 0) onChange(value.filter((_, j) => j !== i)); else if (room) onChange([...value, { k, n, q: 1 }]); };
  // Belgilaganda qatorlar joyidan siljimaydi: tartib doim bir xil, qo'lda yozilganlari tepada
  const rows = [...value.flatMap((p, i) => (p.k === 'x' ? [{ k: p.k, n: p.n, i }] : [])), ...PRIZES.flatMap(([k, n]) => { const at = value.flatMap((p, i) => (p.k === k ? [i] : [])); return at.length ? at.map((i) => ({ k, n, i })) : [{ k, n, i: -1 }]; })];
  const s = plain(q.trim()), shown = rows.filter((r) => (!only || r.i >= 0) && (!s || plain(r.n).includes(s) || (r.i >= 0 && plain(value[r.i].n).includes(s))));
  const step = 'flex h-9 w-9 flex-none items-center justify-center rounded-lg text-lg font-bold disabled:opacity-35 lg:h-7 lg:w-7 lg:text-base', box = 'h-11 rounded-xl border-[1.5px] border-line px-3 text-[15px] font-bold outline-none focus:border-brand lg:h-9 lg:text-sm';
  const tab = (on: boolean, text: string, go: () => void) => <button aria-pressed={on} onClick={go} className={`h-11 flex-none rounded-xl px-3 text-sm font-bold lg:h-9 ${on ? 'bg-brand-soft text-brand-ink' : 'bg-soft text-ink-2'}`}>{text}</button>;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between"><b className="text-[15px]">Yutuqlar: keraklisini belgilang</b><span className="text-[13px] text-ink-2">{total ? `Jami ${total} ta` : 'Hali tanlanmagan'}</span></div>
      <div className="flex flex-wrap gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Yutuq qidirish" placeholder="Qidirish" className={`${box} w-32 min-w-0 flex-1`} />{tab(!only, 'Hammasi', () => setOnly(false))}{tab(only, `Belgilangan: ${value.length}`, () => setOnly(true))}</div>
      <div role="group" aria-label="Yutuqlar ro‘yxati" className="grid max-h-[440px] auto-rows-min grid-cols-1 gap-x-3 gap-y-1 overflow-y-auto rounded-xl border-[1.5px] border-line p-1.5 lg:max-h-[330px] lg:grid-cols-3 lg:gap-y-0.5">
        {shown.map(({ k, n, i }) => { const p = value[i], on = !!p, name = p?.n ?? n; return (
          <div key={on ? `${k}-${i}` : k} className={`flex h-[54px] min-w-0 items-center rounded-lg pr-1.5 lg:h-9 ${on ? 'bg-brand-soft' : 'hover:bg-soft'}`}>
            <button role="checkbox" aria-checked={on} aria-label={name} disabled={!on && !room} onClick={() => flip(k, n, i)} className={`flex h-full min-w-0 items-center gap-2.5 pl-2 text-left disabled:opacity-40 lg:gap-2 ${on ? 'flex-none pr-2' : 'flex-1'}`}>
              <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-md border-2 lg:h-[18px] lg:w-[18px] lg:rounded ${on ? 'border-brand bg-brand text-ink' : 'border-mute bg-white'}`}>{on && <Icon name="check" size={14} />}</span>
              <span className="flex-none lg:hidden"><Pic k={k} size={42} /></span><span className="hidden flex-none lg:block"><Pic k={k} size={28} /></span>
              {!on && <span className="truncate text-[15px] font-semibold lg:text-sm">{n}</span>}
            </button>
            {on && <><input aria-label={`${n}: nomi`} value={p.n} maxLength={50} onChange={(e) => set(i, { n: e.target.value })} className="h-9 w-0 min-w-0 flex-1 rounded-md bg-transparent px-1 text-[15px] font-extrabold outline-none focus:bg-white lg:h-7 lg:text-sm" />
              <span role="group" aria-label={`${name} soni`} className="flex flex-none items-center"><button aria-label={`${name} soni: kamaytirish`} disabled={p.q <= 1} onClick={() => set(i, { q: p.q - 1 })} className={`${step} bg-white`}>−</button><b aria-live="polite" className="w-7 text-center text-[15px] tabular-nums lg:w-6 lg:text-sm">{p.q}</b><button aria-label={`${name} soni: ko‘paytirish`} disabled={!room} onClick={() => set(i, { q: p.q + 1 })} className={`${step} bg-brand text-ink`}>+</button></span></>}
          </div>); })}
        {!shown.length && <p className="p-3 text-sm text-ink-2 lg:col-span-3">{only && !s ? 'Hali hech narsa belgilanmagan.' : 'Topilmadi. Pastda nomini yozib qo‘shing.'}</p>}
      </div>
      <div className="flex gap-2"><input value={own} maxLength={50} onChange={(e) => setOwn(e.target.value)} aria-label="Boshqa yutuq" placeholder="Ro‘yxatda yo‘qmi? Nomini yozing" className={`${box} w-0 min-w-0 flex-1`} /><button disabled={!own.trim() || !room} onClick={() => { onChange([...value, { k: 'x', n: own.trim(), q: 1 }]); setOwn(''); }} className="h-11 flex-none rounded-xl bg-brand px-4 text-sm font-extrabold text-ink disabled:bg-hair disabled:text-ink-2 lg:h-9">Qo‘shish</button></div>
    </div>
  );
}
