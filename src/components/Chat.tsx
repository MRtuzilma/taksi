// YOZISHMA: haydovchi va yo'lovchi. Yo'lda yozish noqulay, shuning uchun tayyor javoblar bor.
import { useEffect, useRef, useState } from 'react';
import { alertBeep } from '../live/location';
import { useLive } from '../live/LiveStore';
import type { Msg } from '../live/types';
import { Icon, Overlay } from './ui';

const QUICK = {
  passenger: ['Chiqyapman', '5 daqiqa kuting', 'Ko‘cha boshidaman', 'Yukim bor', 'Qayerdasiz?'],
  driver: ['Yetib keldim', '5 daqiqada boraman', 'Ko‘chaga chiqib turing', 'Qayerdasiz?', 'Bekatda kutyapman'],
};

/** O'qilmagan xabarlar soni; yangisi kelganda ovoz chiqadi. */
export function useUnread(orderIds: string[], me: string, openId: string | null) {
  const live = useLive();
  const [read, setRead] = useState<Record<string, number>>({});
  const known = useRef<Set<string> | null>(null);
  const inc: Msg[] = orderIds.flatMap((o) => live.messages(o)).filter((m) => m.from !== me);
  const sig = inc.map((m) => m.id).join();
  useEffect(() => {
    if (known.current && inc.some((m) => !known.current!.has(m.id))) alertBeep();
    known.current = new Set(inc.map((m) => m.id));
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const openCount = openId ? inc.filter((m) => m.orderId === openId).length : 0;
  useEffect(() => { if (openId) setRead((r) => ({ ...r, [openId]: openCount })); }, [openId, openCount]);
  return (id: string) => Math.max(0, inc.filter((m) => m.orderId === id).length - (read[id] ?? 0));
}

export function ChatButton({ n, onClick, className = '' }: { n: number; onClick: () => void; className?: string }) {
  return (
    <button onClick={onClick} aria-label={n ? `Yozish, ${n} ta yangi xabar` : 'Yozish'} className={`relative flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand ${className}`}>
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
          <button aria-label="Yuborish" disabled={!t.trim()} className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand text-white disabled:opacity-40"><Icon name="send" /></button>
        </form>
      </div>
    )}>
      {!list.length && <p className="py-10 text-center text-[15px] text-ink-3">Hali xabar yo‘q. Pastdagi tayyor javobni bossangiz, darhol yuboriladi.</p>}
      <div className="flex flex-col gap-2">
        {list.map((m) => (
          <div key={m.id} className={`max-w-[80%] break-words rounded-2xl px-4 py-2.5 text-base ${m.from === me ? 'self-end bg-brand text-white' : 'self-start bg-[#EDF2FA]'}`}>{m.text}</div>
        ))}
        <div ref={end} />
      </div>
    </Overlay>
  );
}
