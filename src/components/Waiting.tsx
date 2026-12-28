// KUTAYOTGAN YO'LOVCHILAR (haydovchi): rad etilgan yoki vaqti o'tgan chaqiruvlar ham shu yerda turadi, istaganini oladi.
import { useEffect } from 'react';
import { fmtKm, meters, som } from '../live/geo';
import { stopKey } from '../live/ride';
import type { See } from '../live/dispatch';
import type { LatLng, OrderView } from '../live/types';
import { Icon, Overlay } from './ui';

export const people = (l: OrderView[]) => l.reduce((a, o) => a + o.seats, 0);
export function WaitButton({ list, onClick }: { list: OrderView[]; onClick: () => void }) {
  return <button onClick={onClick} className="ug-wait flex h-14 w-full items-center justify-center gap-3 rounded-xl2 text-lg font-extrabold"><Icon name="user" />Yo‘lovchilar<span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-navy px-2 text-lg tabular-nums text-white">{people(list)}</span></button>;
}
export function WaitList({ far, list, pos, free, busy, see, rating, onAccept, onClose }: { /** narigi tomondagi yo'lovchi: faqat ko'rinadi */ far: (o: OrderView) => boolean; list: OrderView[]; pos: LatLng | null; free: number; busy: boolean; see: (o: OrderView) => See; rating: (id: string) => string; onAccept: (o: OrderView) => void; onClose: () => void }) {
  const groups = [...list.reduce((m, o) => { const k = see(o).from ? stopKey(o.pickup) : 'yopiq'; return m.set(k, [...(m.get(k) ?? []), o]); }, new Map<string, OrderView[]>()).values()].sort((a, b) => (pos ? meters(pos, a[0].pickup) - meters(pos, b[0].pickup) : 0));
  useEffect(() => { if (!list.length) onClose(); }, [!list.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Overlay title={`${people(list)} kishi mashina kutyapti`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-[15px] font-semibold text-ink-2">Sizda {free} joy bo‘sh.{list.some(far) ? ' Narigi tomondagi yo‘lovchilarni hozir faqat ko‘rasiz, yaqinlashganda olasiz.' : ''}</p>
        {groups.map((g) => (
          <section key={g[0].id} className="overflow-hidden rounded-2xl border-[1.5px] border-line">
            <div className="flex items-center gap-3 bg-soft px-3.5 py-3"><span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brand text-lg font-extrabold text-ink">{people(g)}</span><span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{see(g[0]).from ? g[0].pickup.label : 'Joyi olgach ochiladi'}</b>{pos && see(g[0]).dist && <span className="text-[13px] text-ink-2">{fmtKm(meters(pos, g[0].pickup) * 1.3)} narida</span>}</span></div>
            {g.map((o) => (
              <div key={o.id} className="flex items-center gap-3 border-t border-line px-3.5 py-3">
                <span className="min-w-0 flex-1 leading-snug"><b className="block text-[15px]">{o.forName ?? o.pname}{rating(o.pid)}, {o.seats} kishi</b><span className="block text-[13px] text-ink-2">{!o.lineId ? 'Butun mashina. ' : ''}{see(o).to ? o.drop.label : ''}</span><b className="text-[15px]">{see(o).sum ? som(o.price) : ''}</b>{o.seats > free && <span className="block text-[13px] font-bold text-red-700">Sig‘maydi</span>}</span>
                {!far(o) && <button disabled={o.seats > free || busy} onClick={() => onAccept(o)} className="h-12 flex-none rounded-xl bg-brand px-4 text-[15px] font-extrabold text-ink disabled:opacity-40">Qabul qilish</button>}
              </div>
            ))}
          </section>
        ))}
      </div>
    </Overlay>
  );
}
