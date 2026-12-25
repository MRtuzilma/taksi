// SAFARLAR TARIXI: bugungi, haftalik, oylik, yillik. Yo'lovchi va haydovchi uchun bitta oyna.
import { useState } from 'react';
import { som } from '../live/geo';
import { Overlay } from './ui';

export interface TripRow { id: string; ts: number; price: number; t: string; s?: string }
const DAY = 86400_000;
const zero = (t: number) => new Date(t).setHours(0, 0, 0, 0);
const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const WEEK = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const monday = (t: number) => { const d = new Date(zero(t)); return zero(d.getTime() - ((d.getDay() + 6) % 7) * DAY + DAY / 2); };
const dm = (t: number) => { const d = new Date(t); return `${d.getDate()}-${MONTHS[d.getMonth()].toLowerCase()}`; };
const hm = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
type Span = 'kun' | 'hafta' | 'oy' | 'yil';
const SPANS: [Span, string][] = [['kun', 'Bugun'], ['hafta', 'Hafta'], ['oy', 'Oy'], ['yil', 'Yil']];

export function Trips({ rows, now, earn = false, onOpen, onClose }: { /** Safar bosilganda to'liq ma'lumoti ochiladi */ onOpen?: (id: string) => void; rows: TripRow[]; now: number; /** haydovchi: "tushum", yo'lovchi: "sarf" */ earn?: boolean; onClose: () => void }) {
  const [span, setSpan] = useState<Span>('kun');
  const [open, setOpen] = useState<string | null>(null);
  const d = new Date(now), from = span === 'kun' ? zero(now) : span === 'hafta' ? monday(now) : span === 'oy' ? new Date(d.getFullYear(), d.getMonth(), 1).getTime() : new Date(d.getFullYear(), 0, 1).getTime();
  const list = rows.filter((r) => r.ts >= from).sort((a, b) => b.ts - a.ts);
  // Hafta — kunlarga, oy — haftalarga, yil — oylarga bo'linadi
  const key = (t: number) => (span === 'yil' ? new Date(new Date(t).getFullYear(), new Date(t).getMonth(), 1).getTime() : span === 'oy' ? Math.max(from, monday(t)) : zero(t));
  const name = (k: number) => (span === 'yil' ? MONTHS[new Date(k).getMonth()] : span === 'oy' ? `${dm(k)} – ${dm(Math.min(zero(now), monday(k) + 6 * DAY + DAY / 2))}` : k === zero(now) ? 'Bugun' : `${WEEK[new Date(k).getDay()]}, ${dm(k)}`);
  const groups = [...list.reduce((m, r) => m.set(key(r.ts), [...(m.get(key(r.ts)) ?? []), r]), new Map<number, TripRow[]>())];
  const sum = (l: TripRow[]) => l.reduce((a, r) => a + r.price, 0);
  const line = (r: TripRow) => (
    <div key={r.id} {...(onOpen ? { role: 'button', tabIndex: 0, onClick: () => onOpen(r.id), onKeyDown: (e: { key: string }) => { if (e.key === 'Enter') onOpen(r.id); } } : {})} className={`border-b border-hair py-2.5 last:border-0 ${onOpen ? 'cursor-pointer active:bg-soft' : ''}`}><div className="flex justify-between gap-3 text-[15px] font-extrabold"><span>{hm(r.ts)}{span === 'oy' || span === 'yil' ? `, ${dm(r.ts)}` : ''}</span><span>{som(r.price)}</span></div><div className="text-sm text-ink-2">{r.t}</div>{r.s && <div className="flex justify-between gap-3 text-[13px] text-ink-3"><span className="min-w-0 truncate">{r.s}</span>{onOpen && <b className="flex-none text-brand-ink">Batafsil</b>}</div>}</div>
  );
  return (
    <Overlay title="Safarlar" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div role="tablist" className="grid grid-cols-4 gap-1 rounded-[14px] bg-soft p-1">{SPANS.map(([k, t]) => <button key={k} role="tab" aria-selected={span === k} onClick={() => { setSpan(k); setOpen(null); }} className={`h-11 rounded-[11px] text-[15px] font-extrabold ${span === k ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{t}</button>)}</div>
        <div className="flex items-end justify-between rounded-2xl bg-brand-soft p-4"><span><span className="block text-sm font-bold text-ink-2">{earn ? 'Tushum' : 'Sarflangan'}</span><b className="text-[28px] leading-tight">{som(sum(list))}</b></span><b className="text-base">{list.length} ta safar</b></div>
        {!list.length && <p className="text-[15px] text-ink-2">Bu davrda safar yo‘q.</p>}
        {span === 'kun' ? <div>{list.map(line)}</div> : groups.map(([k, l]) => { const id = `${span}${k}`, on = open === id; return (
          <div key={id} className="overflow-hidden rounded-2xl border-[1.5px] border-line">
            <button aria-expanded={on} onClick={() => setOpen(on ? null : id)} className="flex min-h-14 w-full items-center justify-between gap-3 px-3.5 text-left"><span className="min-w-0 leading-tight"><b className="block truncate text-[15px]">{name(k)}</b><span className="text-[13px] text-ink-2">{l.length} ta safar</span></span><b className="flex-none">{som(sum(l))}</b></button>
            {on && <div className="border-t border-line px-3.5">{l.map(line)}</div>}
          </div>); })}
      </div>
    </Overlay>
  );
}
