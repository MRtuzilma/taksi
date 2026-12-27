// QAYSI BEKATDA TUSHASIZ? Birinchi safar: yo'lovchi o'tirgach so'raladi. O'tkazib yuborsa, tushgan joyidan o'zi o'rganadi.
import { useEffect, useState } from 'react';
import { meters } from '../live/geo';
import { boardStops, lineWay } from '../live/lines';
import type { LatLng, Line, Place } from '../live/types';
import { onPath } from '../live/walk';

export function DropAsk({ line, car, near, onPick, onSkip }: { line: Line; car: LatLng | null; near: LatLng; onPick: (p: Place) => void; onSkip: () => void }) {
  const [list, setList] = useState<Place[] | null>(null);
  useEffect(() => {
    let off = false;
    lineWay(line, 'toMahalla').then((points) => {
      if (off) return;
      const at = car ? onPath(points, car).done : Infinity; // mahallaga ketyapti: oldindagi bekatlar yo'l boshiga yaqinroq
      setList(boardStops(line, 'toMahalla').map((s) => ({ s, d: onPath(points, s).done })).filter((x) => x.d < at - 200).sort((a, b) => b.d - a.d).map((x) => ({ lat: x.s.lat, lng: x.s.lng, label: x.s.label })));
    });
    return () => { off = true; };
  }, [line.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list?.length) return null;
  const mine = [...list].sort((a, b) => meters(a, near) - meters(b, near))[0];
  return (
    <div className="absolute inset-0 z-[944] flex items-end justify-center bg-black/50 sm:items-center">
      <div role="dialog" aria-label="Qaysi bekatda tushasiz?" className="flex max-h-[80%] w-full max-w-[480px] flex-col gap-3 rounded-t-[26px] bg-white p-5 sm:rounded-[26px]">
        <div><h2 className="text-xl font-extrabold leading-tight">Qaysi bekatda tushasiz?</h2><p className="mt-1 text-[15px] text-ink-2">Bir marta belgilasangiz, keyingi safarlarda o‘zi qo‘yiladi.</p></div>
        <div className="flex min-h-0 flex-col gap-2 overflow-y-auto">{list.map((p) => <button key={p.label + p.lat} onClick={() => onPick(p)} className={`flex min-h-[54px] flex-none items-center justify-between gap-3 rounded-2xl border-2 px-3.5 text-left ${p === mine ? 'border-brand bg-brand-soft' : 'border-line'}`}><b className="min-w-0 truncate text-base">{p.label}</b>{p === mine && <span className="flex-none text-[13px] font-bold text-brand-ink">Mahallangizga yaqin</span>}</button>)}</div>
        <button onClick={onSkip} className="h-12 flex-none text-[15px] font-extrabold text-ink-2">O‘tkazib yuborish</button>
      </div>
    </div>
  );
}
