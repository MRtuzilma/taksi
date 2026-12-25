// YOZISHMA: haydovchi va yo'lovchi. Yo'lda yozish noqulay, shuning uchun tayyor javoblar bor.
import { useEffect, useRef, useState } from 'react';
import { fmtMin } from '../live/geo';
import { PHRASES, say, type Phrase } from '../live/voice';
import { useLive } from '../live/LiveStore';
import type { Msg } from '../live/types';
import { Icon, Overlay } from './ui';

const QUICK = {
  passenger: ['Chiqyapman', '5 daqiqa kuting', 'Ko‘cha boshidaman', 'Yukim bor', 'Qayerdasiz?'],
  driver: ['Yetib keldim', '5 daqiqada boraman', 'Ko‘chaga chiqib turing', 'Qayerdasiz?', 'Bekatda kutyapman'],
};

/** YO'LOVCHI KUTYAPTI: bosilsa, haydovchida ovoz bilan aytiladi */
export const ASKS: [Phrase, string][] = [['q_wait', 'Sizni kutyapman'], ['q_come', 'Kelyapsizmi?'], ['q_where', 'Qayerdasiz?'], ['q_late', 'Kutib qoldim, tezroq keling']];
/** Haydovchining tayyor javoblari: savolga qarab */
const REPLIES: Record<string, Phrase[]> = { q_wait: ['a_go', 'a_drop', 'a_jam'], q_come: ['a_go', 'a_drop', 'a_fuel'], q_where: ['a_go', 'a_jam', 'a_drop'], q_late: ['a_go', 'a_jam', 'a_fuel'] };
const REPLY: Record<string, string> = { a_go: 'Boryapman', a_jam: 'Yo‘l band, biroz kechikaman', a_drop: 'Oldingi yo‘lovchini tushiryapman', a_fuel: 'Yoqilg‘i olyapman' };

/** O'qilmagan xabarlar soni; yangisi kelganda ovoz chiqadi. */
export function useUnread(orderIds: string[], me: string, openId: string | null) {
  const live = useLive();
  const [read, setRead] = useState<Record<string, number>>({});
  const known = useRef<Set<string> | null>(null);
  const inc: Msg[] = orderIds.flatMap((o) => live.messages(o)).filter((m) => m.from !== me);
  const sig = inc.map((m) => m.id).join();
  useEffect(() => {
    const fresh = known.current && inc.filter((m) => !known.current!.has(m.id)).pop();
    if (fresh) say(fresh.q && fresh.q in PHRASES ? (fresh.q as Phrase) : 'msg');
    known.current = new Set(inc.map((m) => m.id));
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const openCount = openId ? inc.filter((m) => m.orderId === openId).length : 0;
  useEffect(() => { if (openId) setRead((r) => ({ ...r, [openId]: openCount })); }, [openId, openCount]);
  return (id: string) => Math.max(0, inc.filter((m) => m.orderId === id).length - (read[id] ?? 0));
}

/** KELGAN XABAR ekranning o'zida ko'rinadi (SMS kabi): o'qib, darhol javob yozsa bo'ladi */
export function MsgPop({ rides, me, openId, sec, onOpen }: { /** haydovchi: yo'lovchigacha necha soniya */ sec?: (id: string) => number | null; rides: { id: string; name: string }[]; me: string; openId: string | null; onOpen: (id: string) => void }) {
  const live = useLive();
  const last = rides.flatMap((r) => live.messages(r.id).filter((m) => m.from !== me).map((m) => ({ m, r }))).sort((a, b) => b.m.ts - a.m.ts)[0];
  const [seen, setSeen] = useState<string | null>(last?.m.id ?? null);
  useEffect(() => { if (openId && last?.r.id === openId) setSeen(last.m.id); }, [openId, last?.m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!last || last.m.id === seen || openId === last.r.id) return null;
  return (
    <div role="alert" className="pointer-events-auto flex flex-col gap-2.5 rounded-2xl bg-white p-3.5 shadow-lg">
      <div className="flex items-start gap-2.5"><Icon name="chat" size={20} className="mt-0.5 flex-none text-brand-ink" /><span className="min-w-0 flex-1"><span className="block text-[13px] font-bold text-ink-2">{last.r.name}</span><b className="line-clamp-3 break-words text-[17px] leading-snug">{last.m.text}</b></span></div>
      {last.m.q && REPLIES[last.m.q] ? <div className="grid grid-cols-2 gap-2">{REPLIES[last.m.q].map((k) => { const s = k === 'a_go' ? sec?.(last.r.id) : null, t = REPLY[k] + (s != null ? `, ${fmtMin(s)}da yetaman` : ''); return <button key={k} onClick={() => { live.sendMsg(last.r.id, me, t, k); setSeen(last.m.id); }} className={`min-h-12 rounded-xl px-2 font-extrabold leading-tight ${k === 'a_go' ? 'col-span-2 bg-brand text-[16px] text-ink' : 'border-[1.5px] border-line text-[14px]'}`}>{t}</button>; })}</div> : last.m.q ? <button onClick={() => setSeen(last.m.id)} className="h-12 rounded-xl bg-brand text-[15px] font-extrabold text-ink">Tushunarli</button> :
      <div className="flex gap-2"><button onClick={() => setSeen(last.m.id)} className="h-11 flex-1 rounded-xl border-[1.5px] border-line text-sm font-extrabold">Yopish</button><button onClick={() => { setSeen(last.m.id); onOpen(last.r.id); }} className="h-11 flex-[1.4] rounded-xl bg-brand text-[15px] font-extrabold text-ink">Javob yozish</button></div>}
    </div>
  );
}

/** Yo'lovchida: «Kutyapman» tugmasi va 4 ta tayyor savol */
export function WaitAsk({ orderId, me }: { orderId: string; me: string }) {
  const live = useLive();
  const [open, setOpen] = useState(false);
  const mine = live.messages(orderId).filter((m) => m.from === me && m.q).pop(), rest = mine ? Math.ceil((mine.ts + 20_000 - live.now) / 1000) : 0; // ketma-ket bosib, haydovchini chalg'itmasin
  if (!open) return <button onClick={() => setOpen(true)} disabled={rest > 0} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl2 border-2 border-brand px-2 text-base font-extrabold disabled:border-line disabled:text-ink-2"><Icon name={rest > 0 ? 'check' : 'clock'} size={20} />{rest > 0 ? 'Aytildi' : 'Kutyapman'}</button>;
  return (
    <div className="col-span-2 flex flex-col gap-2 rounded-2xl bg-soft p-3">
      <div className="flex items-center justify-between"><b className="text-[15px]">Haydovchiga ovoz bilan aytiladi</b><button aria-label="Yopish" onClick={() => setOpen(false)} className="flex h-9 w-9 items-center justify-center"><Icon name="close" size={18} /></button></div>
      <div className="grid grid-cols-2 gap-2">{ASKS.map(([q, t]) => <button key={q} onClick={() => { live.sendMsg(orderId, me, t, q); setOpen(false); }} className="min-h-14 rounded-xl bg-white px-2 text-[15px] font-extrabold leading-tight shadow-sm">{t}</button>)}</div>
    </div>
  );
}

export function ChatButton({ n, onClick, className = '' }: { n: number; onClick: () => void; className?: string }) {
  return (
    <button onClick={onClick} aria-label={n ? `Yozish, ${n} ta yangi xabar` : 'Yozish'} className={`relative flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink ${className}`}>
      <Icon name="chat" size={20} />
      {n > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1 text-xs text-white">{n}</span>}
    </button>
  );
}

export function Chat({ orderId, me, role, title, onClose }: { orderId: string; me: string; role: 'passenger' | 'driver'; title: string; onClose: () => void }) {
  const live = useLive();
  const [t, setT] = useState('');
  const list = live.messages(orderId);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [list.length]);
  const send = (x: string) => { if (!x.trim()) return; live.sendMsg(orderId, me, x.trim()); setT(''); };
  return (
    <Overlay title={title} onClose={onClose} footer={(
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap gap-2">
          {QUICK[role].map((x) => <button key={x} onClick={() => send(x)} className="h-10 rounded-full border-[1.5px] border-line px-3.5 text-sm font-bold active:bg-brand-soft">{x}</button>)}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(t); }}>
          <input value={t} onChange={(e) => setT(e.target.value)} maxLength={300} placeholder="Xabar yozing" aria-label="Xabar" className="h-12 min-w-0 flex-1 rounded-xl border-[1.5px] border-line px-4 text-base outline-none focus:border-brand" />
          <button aria-label="Yuborish" disabled={!t.trim()} className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand text-ink disabled:opacity-40"><Icon name="send" /></button>
        </form>
      </div>
    )}>
      {!list.length && <p className="py-10 text-center text-[15px] text-ink-3">Hali xabar yo‘q. Pastdagi tayyor javobni bossangiz, darhol yuboriladi.</p>}
      <div className="flex flex-col gap-2">
        {list.map((m) => (
          <div key={m.id} className={`max-w-[80%] break-words rounded-2xl px-4 py-2.5 text-base ${m.from === me ? 'self-end bg-brand text-ink' : 'self-start bg-soft'}`}>{m.text}</div>
        ))}
        <div ref={end} />
      </div>
    </Overlay>
  );
}
