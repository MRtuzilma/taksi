// YO'NALISH TANLASH: raqami, nomi, bekatlari. Damasda yo'lovchi bekatni ham tanlaydi.
import { useState } from 'react';
import { fmtKm } from '../live/geo';
import { lineNames, linesHere, linesNear } from '../live/lines';
import { norm } from '../live/mahallas';
import type { LatLng, Line } from '../live/types';
import { Icon, Overlay } from './ui';

export function LineNo({ no, className = '' }: { no: number; className?: string }) {
  return <span className={`flex h-9 min-w-9 flex-none items-center justify-center rounded-xl bg-navy px-1.5 text-lg font-extrabold tabular-nums text-white ${className}`}>{no}</span>;
}

/** Uzun ro'yxat qisqartiriladi, qidirilgan mahalla esa oldinga chiqadi. */
function short(n: string[], q: string) {
  const s = q ? [...n].sort((a, b) => Number(norm(b).includes(q)) - Number(norm(a).includes(q))) : n;
  return s.slice(0, 8).join(', ') + (s.length > 8 ? ` va yana ${s.length - 8} ta` : '');
}

export function LinePicker({ title, lines, at, current, mfy, note, onPick, onClose }: {
  /** Yo'nalish haqida qo'shimcha satr (masalan, mashina qachon keladi) */
  note?: (l: Line) => string;
  title: string; lines: Line[]; at: LatLng | null; current?: string;
  /** Yo'lovchining mahallasi: shu mahalla biriktirilgan yo'nalish birinchi chiqadi */
  mfy?: number;
  onPick: (l: Line) => void;
  onClose?: () => void;
}) {
  const [q, setQ] = useState('');
  const nq = norm(q);
  const list = linesNear(lines, at, mfy).filter(({ line: l }) => !nq || String(l.no) === nq || norm(l.name).includes(nq) || lineNames(l).some((x) => norm(x).includes(nq)));
  const isHere = (x: (typeof list)[number]) => linesHere([x]).length > 0;
  list.sort((a, b) => Number(isHere(b)) - Number(isHere(a)));
  const here = list.filter(isHere).length;
  return (
    <Overlay title={title} onClose={onClose ?? (() => {})}>
      <div className="flex flex-col gap-3">
        <label className="flex h-[52px] items-center gap-2.5 rounded-[14px] border-2 border-line px-3.5 focus-within:border-brand">
          <Icon name="search" size={20} className="flex-none text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Raqami yoki mahalla nomi" autoComplete="off" className="min-w-0 flex-1 bg-transparent text-base font-semibold !outline-none" />
        </label>
        {!list.length && <p className="text-[15px] text-ink-2">{q ? `«${q}» bo‘yicha yo‘nalish topilmadi.` : 'Admin hali yo‘nalish qo‘shmagan.'}</p>}
        {list.map(({ line: l, m, mine }, i) => (
          <div key={l.id}>
          {note && !nq && here > 0 && here < list.length && (i === 0 || i === here) && <h3 className="mb-2 text-sm font-extrabold text-ink-2">{i ? 'Boshqa yo‘nalishlar' : 'Shu yerdan o‘tadigan yo‘nalishlar'}</h3>}
          <div className={`rounded-2xl border-2 ${l.id === current ? 'border-brand bg-brand-soft' : 'border-line'}`}>
            <button onClick={() => onPick(l)} className="flex w-full items-center gap-3 p-3 text-left">
              <LineNo no={l.no} />
              <span className="min-w-0 flex-1"><span className="block text-base font-extrabold leading-tight">{l.name}</span>{mine && <span className="block text-[13px] font-bold text-green-700">Sizning mahallangizdan o‘tadi</span>}{note && <span className="block text-[13px] font-bold">{note(l)}</span>}<span className="block text-[13px] text-ink-2">{short(lineNames(l), nq)}</span></span>
              {at && <span className="flex-none text-[13px] font-semibold text-ink-3">{fmtKm(m)}</span>}
            </button>
          </div>
          </div>
        ))}
      </div>
    </Overlay>
  );
}
