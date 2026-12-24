// BEKATLAR: yo'lovchi qaysi bekatga chiqishini tanlaydi; haydovchi yo'nalishidagi bekatlarni belgilaydi.
import { useEffect, useState } from 'react';
import { fmtKm, meters } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { STOP_MAX, boardStops, linePath, lineTitle, snapStop } from '../live/lines';
import { boardOptions, habitKey, pickOption, walkText, type Habits, type Option } from '../live/ride';
import type { Direction, LatLng, Line, Place, Profile } from '../live/types';
import { onPath } from '../live/walk';
import { stopName } from './LineEditor';
import { LiveMap } from './LiveMap';
import { ConfirmButton, Icon, Overlay } from './ui';

/** Yo'lovchi: chiqadigan bekatini tanlash */
export function StopSheet({ line, dir, from, pickup, habits, onPick, onClose }: { line: Line; dir: Direction; from: LatLng; pickup?: Place; habits: Habits; onPick: (o: Option) => void; onClose: () => void }) {
  const [list, setList] = useState<Option[] | null>(null);
  useEffect(() => {
    let off = false;
    boardOptions(line, dir, from).then((l) => !off && setList(l));
    return () => { off = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const liked = (k: string) => habits[habitKey(line.id, dir, k)];
  const auto = list && pickOption(list, liked)?.o.key;
  // Uzoq bekatlar ro'yxatni to'ldirmasin: 5 km gacha, lekin kamida uchtasi ko'rinadi
  const shown = list?.filter((o, i) => i < 3 || o.w.m < 5000).slice(0, 15);
  return (
    <Overlay title="Qaysi bekatga chiqasiz?" onClose={onClose}>
      {!shown ? <p className="text-[15px] text-ink-2">Hisoblanmoqda…</p> : (
        <div className="flex flex-col gap-2">
          {shown.map((o) => {
            const on = !!pickup && meters(pickup, o.at) < 30;
            return (
              <button key={o.key} aria-pressed={on} onClick={() => onPick(o)} className={`flex min-h-[64px] items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left ${on ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                <span className={`h-6 w-6 flex-none rounded-full border-[6px] bg-white ${o.road ? 'border-brand' : o.main ? 'border-gold' : 'border-navy'}`} aria-hidden="true" />
                <span className="min-w-0 flex-1 leading-tight">
                  <b className="block truncate text-base">{o.road ? 'Eng yaqin yo‘l bo‘yi' : o.at.label}</b>
                  <span className="text-[13px] text-ink-2">{o.road ? 'Bekat emas, Damas shu yerda to‘xtaydi' : liked(o.key) ? `Ilgari ${liked(o.key).n} marta tanlagansiz` : o.main ? 'Mahallaning asosiy bekati' : o.key === auto ? 'Dastur tanlagan bekat' : 'Bekat'}</span>
                </span>
                <span className="flex-none text-right leading-tight"><b className="block text-[15px]">{o.w.m <= 30 ? 'shu yerda' : fmtKm(o.w.m)}</b><span className="text-[13px] text-ink-2">{o.w.m <= 30 ? '' : walkText(o.w.m, o.w.sec).replace('yo‘l bo‘yida', '2 daqiqagacha')}</span></span>
              </button>
            );
          })}
        </div>
      )}
    </Overlay>
  );
}

/** Haydovchi: yo'nalishidagi asosiy bekatlarni belgilash */
export function DriverStops({ me, line, pos, onClose }: { me: Profile; line: Line; pos: LatLng | null; onClose: () => void }) {
  const live = useLive();
  const [center, setCenter] = useState<LatLng | null>(null);
  const [name, setName] = useState('');
  const [typed, setTyped] = useState(false);
  const [pts, setPts] = useState<LatLng[] | null>(null);
  const [go, setGo] = useState<(LatLng & { key: string }) | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  useEffect(() => { linePath(line).then((r) => setPts(r.points)); }, [line]);
  const at = (p: LatLng) => { setCenter(p); setSaid(null); if (!typed) setName(stopName(p)); };
  const off = center && pts ? Math.round(onPath(pts, center).m) : 0;
  const all: (Place & { main?: boolean })[] = [...boardStops(line), line.city];
  const twin = center && all.find((s) => meters(s, center) < 80);
  const bad = !center || !pts ? 'Xarita yuklanmoqda…' : off > STOP_MAX ? `Belgi yo‘nalishdan ${fmtKm(off)} uzoqda` : twin ? 'Bu yerda bekat bor' : name.trim().length < 3 ? 'Bekat nomini yozing' : null;
  function add() {
    if (bad || !center) return;
    const p = snapStop(pts!, center); // yo'l yoniga
    if (!p) return;
    live.publishStop({ id: newId('b'), lineId: line.id, ...p, label: name.trim().slice(0, 40), by: me.id, byName: me.name, ts: Date.now() });
    setTyped(false); setSaid(`${name.trim()} qo‘shildi, yo‘lovchilarga ko‘rinadi.`);
  }
  const mine = (line.extra ?? []).filter((s) => s.by === me.id);
  return (
    <Overlay title={`${line.no}-yo‘nalish bekatlari`} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <p className="text-[15px] text-ink-2">Xaritani suring va belgini odam to‘xtab kutadigan joyga keltiring.</p>
        <div className="relative h-[min(42vh,340px)] overflow-hidden rounded-2xl">
          <LiveMap marks={all.map((s, i) => ({ id: 's' + i + s.lat, lat: s.lat, lng: s.lng, kind: i === all.length - 1 ? 'city' as const : s.main ? 'main' as const : 'stop' as const, label: s.label }))} base={pts}
            centerOn={go ? { ...go, zoom: 16 } : { ...(pos ?? line.stops[0]), key: 'first', zoom: 16 }} onCenter={at} />
        </div>
        <label className="flex flex-col gap-1.5"><span className="text-[13px] font-bold">Bekat nomi</span>
          <input value={name} onChange={(e) => { setTyped(true); setName(e.target.value); }} maxLength={40} className="h-[52px] rounded-[14px] border-[1.5px] border-line px-4 text-base font-semibold outline-none focus:border-brand" /></label>
        {said ? <p role="status" className="rounded-xl bg-brand-soft px-3 py-3.5 text-center text-[15px] font-bold text-brand-ink">{said}</p>
          : <button disabled={!!bad} onClick={add} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:bg-[#E9EDEC] disabled:text-ink-2">{bad ?? 'Bekat qo‘shish'}</button>}
        <h3 className="mt-1 text-base font-extrabold">{lineTitle(line)}: {all.length} ta bekat</h3>
        <div className="-mt-2">{all.map((s, i) => {
          const own = mine.find((x) => x.lat === s.lat && x.lng === s.lng);
          return (
            <div key={i} className="flex min-h-[56px] items-center gap-2 border-b border-[#E9EDEC] py-1.5">
              <button onClick={() => setGo({ lat: s.lat, lng: s.lng, key: String(Date.now()) })} className="flex min-w-0 flex-1 items-center gap-3 text-left"><Icon name="pin" size={18} className="flex-none text-brand-ink" /><span className="min-w-0 truncate text-[15px] font-bold">{s.label}</span></button>
              {own && <ConfirmButton confirmText="Ha, o‘chirilsin" onConfirm={() => live.clearStop(own.id)} className="h-10 flex-none px-2 text-sm font-bold text-red-700">O‘chirish</ConfirmButton>}
            </div>
          );
        })}</div>
      </div>
    </Overlay>
  );
}
