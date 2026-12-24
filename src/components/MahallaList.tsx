// MAHALLALAR RO'YXATI (admin): joyini xaritada belgilash, yangisini qo'shish; yo'nalishga biriktirishda — tanlash.
import { useEffect, useMemo, useRef, useState } from 'react';
import { DISTRICTS, MAHALLAS, URGANCH_SHAHRI, coordOf, districtIdAt, districtName, mahallasOf, norm, type Mahalla } from '../live/mahallas';
import { inUrganch } from '../live/places';
import { useLive } from '../live/LiveStore';
import { STOP_MAX, linePath } from '../live/lines';
import { fmtKm } from '../live/geo';
import { onPath } from '../live/walk';
import type { LatLng } from '../live/types';
import { LiveMap } from './LiveMap';
import { ConfirmButton, Icon, Overlay } from './ui';

export function MahallaList({ title, extra, start, picked, onPicked, onPlace, onAdd, onRemove, onClose }: {
  title: string; extra: Record<number, LatLng>; start?: number;
  /** Bo'lsa — biriktirish rejimi */
  picked?: number[]; onPicked?: (ids: number[]) => void;
  onPlace: (id: number, p: LatLng) => void;
  onAdd: (d: number, n: string) => void; onRemove: (id: number) => void; onClose: () => void;
}) {
  const [d, setD] = useState(start ?? DISTRICTS[0].id);
  const [q, setQ] = useState('');
  const [only, setOnly] = useState(false);
  const live = useLive();
  const [edit, setEdit] = useState<Mahalla | null>(null);
  const [bekat, setBekat] = useState<Mahalla | null>(null);
  const [center, setCenter] = useState<LatLng | null>(null);
  const [first] = useState(() => picked ?? []); // oldin tanlanganlari tepada turadi
  // Tanlangan tuman tugmasi faqat tuman almashganda ko'rinadigan joyga suriladi (aks holda ro'yxat boshiga qaytib ketadi)
  const chip = useRef<HTMLButtonElement>(null);
  useEffect(() => { const b = chip.current, r = b?.parentElement; if (b && r) r.scrollLeft = b.offsetLeft - (r.clientWidth - b.clientWidth) / 2; }, [d, !norm(q), !!edit, !!bekat]); // eslint-disable-line react-hooks/exhaustive-deps
  const nq = norm(q);
  // Qidirganda hamma tuman bo'yicha topiladi
  const list = (nq ? MAHALLAS.filter((m) => norm(m.n).includes(nq)).slice(0, 80) : mahallasOf(d)).filter((m) => !only || !coordOf(m, extra))
    .sort((a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id)));
  const known = useMemo(() => MAHALLAS.filter((m) => coordOf(m, extra)).length, [extra, list.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (bekat) return <MainStop m={bekat} at={coordOf(bekat, extra)} onClose={() => setBekat(null)} />;
  if (edit) {
    const c = coordOf(edit, extra), ds = DISTRICTS.find((x) => x.id === edit.d);
    const wrong = !!center && (edit.d === URGANCH_SHAHRI ? !inUrganch(center) : districtIdAt(center) !== edit.d);
    return (
      <Overlay title={edit.n} onClose={() => setEdit(null)} footer={(
        <div className="flex flex-col gap-2">
          {wrong && <p className="text-center text-sm font-semibold text-red-700">Belgi {districtName(edit.d)} chegarasidan tashqarida.</p>}
          <button disabled={!center || wrong} onClick={() => { if (center) onPlace(edit.id, center); setEdit(null); }} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white disabled:opacity-40">Mahalla shu yerda</button>
        </div>
      )}>
        <p className="mb-2 text-[15px] text-ink-2">Xaritani surib, belgini mahalla o‘rtasiga keltiring.</p>
        <div className="relative h-[min(60vh,460px)] lg:h-[62vh] overflow-hidden rounded-2xl">
          <LiveMap marks={[]} onCenter={(p) => setCenter(p)} centerOn={{ ...(c ?? { lat: ds?.lat ?? 41.55, lng: ds?.lng ?? 60.63 }), key: edit.id, zoom: c ? 15 : 12.5 }} />
        </div>
        {edit.id < 0 && <div className="mt-3"><ConfirmButton confirmText="Ha, o‘chirilsin" onConfirm={() => { onRemove(edit.id); setEdit(null); }} className="h-12 w-full rounded-xl text-sm font-extrabold text-red-700">Mahallani ro‘yxatdan o‘chirish</ConfirmButton></div>}
      </Overlay>
    );
  }
  return (
    <Overlay title={title} onClose={onClose} footer={onPicked && picked ? <button onClick={onClose} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-white">Tayyor, {picked.length} ta mahalla</button> : undefined}>
      <div className="mx-auto flex max-w-[900px] flex-col gap-3">
        <label className="flex h-[52px] items-center gap-2.5 rounded-[14px] border-2 border-line px-3.5 focus-within:border-brand">
          <Icon name="search" size={20} className="flex-none text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mahalla nomi" autoComplete="off" className="min-w-0 flex-1 bg-transparent text-base font-semibold !outline-none" />
        </label>
        {!nq && (
          <div className="relative flex gap-2 overflow-x-auto pb-1">
            {DISTRICTS.map((x) => <button key={x.id} ref={x.id === d ? chip : undefined} aria-pressed={x.id === d} onClick={() => setD(x.id)} className={`h-10 flex-none rounded-full px-3.5 text-sm font-bold ${x.id === d ? 'bg-navy text-white' : 'bg-[#F1F5FC]'}`}>{x.n.replace(/ tumani$/, '')}</button>)}
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-ink-2">{nq ? `${list.length} ta topildi` : `${mahallasOf(d).length} ta mahalla`}. Jami {MAHALLAS.length} tadan {known} tasining joyi ma’lum</span>
          <button aria-pressed={only} onClick={() => setOnly(!only)} className={`h-10 flex-none rounded-full px-3.5 text-sm font-bold ${only ? 'bg-gold-soft text-gold-ink' : 'bg-[#F1F5FC]'}`}>Joyi yo‘qlari</button>
        </div>
        {list.map((m) => {
          const c = coordOf(m, extra), on = picked?.includes(m.id);
          return (
            <div key={m.id} className="flex items-center gap-2 border-b border-[#E6ECF5] pb-2">
              <button onClick={() => (onPicked && picked ? onPicked(on ? picked.filter((x) => x !== m.id) : [...picked, m.id]) : setEdit(m))} aria-pressed={onPicked ? on : undefined} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left">
                {onPicked && <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-lg border-2 ${on ? 'border-brand bg-brand text-white' : 'border-line'}`}>{on && <Icon name="check" size={16} />}</span>}
                <span className="min-w-0"><span className="block truncate text-[15px] font-bold">{m.n}</span>{nq && <span className="block text-[13px] text-ink-3">{districtName(m.d)}</span>}</span>
              </button>
              <button onClick={() => setEdit(m)} className={`h-10 flex-none rounded-lg px-3 text-sm font-bold ${c ? 'bg-[#F1F5FC]' : 'bg-gold-soft text-gold-ink'}`}>{c ? 'Joyi' : 'Joyi yo‘q'}</button>
              <button onClick={() => setBekat(m)} aria-label={`${m.n}: asosiy bekat`} className={`flex h-10 flex-none items-center gap-1 rounded-lg px-3 text-sm font-bold ${live.mains[m.id] ? 'bg-green-50 text-green-800' : 'bg-[#F1F5FC]'}`}>{live.mains[m.id] ? <><Icon name="check" size={15} />Bekat</> : 'Bekat'}</button>
            </div>
          );
        })}
        {!list.length && <p className="py-4 text-center text-[15px] text-ink-2">{only && !nq ? 'Bu tumanda hamma mahallaning joyi ma’lum.' : 'Bunday mahalla topilmadi.'}</p>}
        {q.trim().length > 2 && !MAHALLAS.some((m) => m.d === d && norm(m.n) === nq) && <button onClick={() => { onAdd(d, q.trim()); setQ(''); }} className="min-h-12 rounded-xl bg-navy px-3 text-[15px] font-extrabold text-white">«{q.trim()}»ni {districtName(d)}ga qo‘shish</button>}
      </div>
    </Overlay>
  );
}

/** Mahallaning asosiy bekati: mahalladagi yo'lovchilar shu bekatga chiqadi. */
function MainStop({ m, at, onClose }: { m: Mahalla; at: LatLng | null; onClose: () => void }) {
  const live = useLive();
  const was = live.mains[m.id], ds = DISTRICTS.find((x) => x.id === m.d);
  const short = m.n.replace(/ (MFY|QFY|SHFY|FY)$/, '');
  const [center, setCenter] = useState<LatLng | null>(null);
  const [name, setName] = useState(was?.label ?? `${short} asosiy bekati`);
  const [go, setGo] = useState<(LatLng & { key: string }) | null>(null);
  const [paths, setPaths] = useState<{ no: number; name: string; pts: LatLng[] }[] | null>(null);
  useEffect(() => { let off = false; Promise.all(live.cfg.lines.filter((l) => l.stops.length).map(async (l) => ({ no: l.no, name: l.name, pts: (await linePath(l)).points }))).then((p) => !off && setPaths(p)); return () => { off = true; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const from = was ?? at ?? (ds?.lat != null ? { lat: ds.lat, lng: ds.lng! } : { lat: 41.55, lng: 60.63 });
  const near = center && paths ? paths.map((p) => ({ ...p, on: onPath(p.pts, center) })).sort((a, b) => a.on.m - b.on.m) : [];
  const pass = near.filter((x) => x.on.m <= STOP_MAX);
  const ok = !!center && pass.length > 0 && name.trim().length > 2;
  function save() {
    if (!center || !pass.length) return;
    const p = pass[0].on.at; // yo'l yoniga
    live.publishMain(m.id, { lat: Math.round(p.lat * 1e5) / 1e5, lng: Math.round(p.lng * 1e5) / 1e5, label: name.trim() });
    onClose();
  }
  return (
    <Overlay title={`${short}: asosiy bekat`} onClose={onClose} footer={<button disabled={!ok} onClick={save} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-white disabled:bg-[#E6ECF5] disabled:text-ink-2">Asosiy bekat shu yerda</button>}>
      <p className="mb-2 text-[15px] text-ink-2">Belgini odamlar mashina kutadigan joyga, yo‘l yoniga keltiring.</p>
      <div className="relative h-[min(46vh,380px)] lg:h-[62vh] overflow-hidden rounded-2xl">
        <LiveMap marks={live.cfg.lines.flatMap((l) => l.stops.map((s, i) => ({ id: l.id + i, lat: s.lat, lng: s.lng, kind: 'stop' as const, label: `${l.no}: ${s.label}` })))} base={near[0]?.pts ?? null} onCenter={(p) => setCenter(p)} centerOn={go ? { ...go, zoom: 16 } : { ...from, key: m.id, zoom: was ? 16 : at ? 14.5 : 12.5 }} />
      </div>
      <p role="status" className={`mt-2 text-[15px] font-bold ${pass.length ? 'text-green-800' : 'text-red-700'}`}>{!near.length ? 'Yo‘nalishlar hisoblanmoqda…' : pass.length ? `Shu yerdan o‘tadi: ${pass.map((x) => `${x.no}-yo‘nalish`).join(', ')}` : `Bu yerdan yo‘nalish o‘tmaydi. Eng yaqini ${near[0].no}-yo‘nalish, ${fmtKm(near[0].on.m)}.`}</p>
      {near.length > 0 && !pass.length && <>
        <button onClick={() => setGo({ ...near[0].on.at, key: String(Date.now()) })} className="mt-2 h-12 w-full rounded-xl bg-navy text-[15px] font-extrabold text-white">Belgini eng yaqin yo‘lga qo‘yish</button>
        <p className="mt-2 text-[13px] text-ink-2">Mashinalar mahalla ichiga kirsa, avval «Yo‘nalishlar» bo‘limida yo‘lni shu yerdan o‘tkazing.</p>
      </>}
      <label className="mt-3 flex flex-col gap-1.5"><span className="text-[13px] font-bold">Bekat nomi</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="h-[52px] rounded-[14px] border-[1.5px] border-line px-4 text-base font-semibold outline-none focus:border-brand" /></label>
      {was && <div className="mt-3"><ConfirmButton confirmText="Ha, o‘chirilsin" onConfirm={() => { live.publishMain(m.id, null); onClose(); }} className="h-12 w-full rounded-xl text-sm font-extrabold text-red-700">Asosiy bekatni o‘chirish</ConfirmButton></div>}
    </Overlay>
  );
}
