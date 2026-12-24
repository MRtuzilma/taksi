// ADMIN: yo'nalishni xaritada bosib chizish. Boshi — mahalla, oxirgi bosilgan joy — shahar bekati.
import { useEffect, useState } from 'react';
import { MAHALLAS, coordOf, describe, districtAt } from '../live/mahallas';
import { roadAt } from '../live/offlineRouter';
import { onPath } from '../live/walk';
import { fmtKm, meters } from '../live/geo';
import { inUrganch } from '../live/places';
import { REACH, STOP_MAX, addWay, linePath, snapStop, wayOf } from '../live/lines';
import type { LatLng, Line, Place } from '../live/types';
import { LiveMap, type Mark } from './LiveMap';
import { MahallaList } from './MahallaList';
import { ConfirmButton, Icon, Overlay } from './ui';

/** Bekatga joyidan nom beradi */
export const stopName = (p: LatLng) => `${describe(p).split(',')[0].replace(/ yaqinida$/, '')} bekati`;

const area = (p: LatLng) => (inUrganch(p) ? 'Urganch' : (districtAt(p)?.n ?? 'Xorazm').replace(/ (tumani|shahri|shahar)$/, ''));
const cityName = (p: LatLng) => (inUrganch(p) ? 'Urganch bekati' : stopName(p));

type Mode = 'road' | 'bend' | 'stop' | { move: number | 'c' };
const MODES: { k: Mode & string; t: string; hint: string }[] = [
  { k: 'road', t: 'Yo‘l chizish', hint: 'Boshlanish joyini bosing, keyin yo‘l bo‘ylab shahargacha ketma-ket bosing.' },
  { k: 'bend', t: 'Yo‘lni burish', hint: 'Chiziq noto‘g‘ri ko‘chadan ketgan bo‘lsa, to‘g‘ri ko‘chani bosing.' },
  { k: 'stop', t: 'Bekat qo‘yish', hint: 'Chiziq ustida bekat bo‘ladigan joylarni bosing.' },
];
const REACHES = [500, 1000, 2000, 3000, 5000];

export function LineEditor({ line, used, prices, extra, mahallaTools, onRemoveStop, onSave, onDelete, onClose }: {
  line: Line; used: number[]; prices: { damas: number; yengil: number }; extra: Record<number, LatLng>;
  mahallaTools: Pick<Parameters<typeof MahallaList>[0], 'onPlace' | 'onAdd' | 'onRemove'>;
  onRemoveStop: (id: string) => void;
  onSave: (l: Line) => void; onDelete?: () => void; onClose: () => void;
}) {
  const fresh = !line.stops.length;
  const [l, setLine] = useState<Line>(line);
  // Yo'l tayanch nuqtalari: boshidan oxirigacha. Oxirgisi — shahar bekati.
  const [road, setRoad] = useState<LatLng[]>(() => (fresh ? [] : [...wayOf(line), { lat: line.city.lat, lng: line.city.lng }]));
  const [past, setPast] = useState<{ l: Line; road: LatLng[] }[]>([]);
  const [mode, setMode] = useState<Mode>(fresh ? 'road' : 'stop');
  const [go, setGo] = useState<(LatLng & { key: string }) | null>(null);
  const [rt, setRt] = useState<{ points: LatLng[]; meters: number } | null>(null);
  const [picking, setPicking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = 'h-11 w-full rounded-xl border-[1.5px] border-line bg-white px-3 font-bold outline-none focus:border-brand';

  const reach = l.reach ?? REACH;
  const mfy = l.mfy ?? [];
  const near = rt ? MAHALLAS.filter((m) => { const c = coordOf(m, extra); return c && !mfy.includes(m.id) && onPath(rt.points, c).m < reach; }) : [];
  const setL = (n: Line) => { setPast((p) => [...p.slice(-40), { l, road }]); setLine(n); };
  const setBoth = (n: Line, r: LatLng[]) => { setL(n); setRoad(r); };
  const undo = () => { const b = past[past.length - 1]; if (!b) return; if (b.road.length < 2) setMode('road'); setErr(null); setLine(b.l); setRoad(b.road); setPast(past.slice(0, -1)); };

  const sig = road.map((s) => `${s.lat},${s.lng}`).join('|');
  useEffect(() => {
    let off = false;
    if (road.length > 1) linePath({ ...l, way: road.slice(0, -1), city: { ...road[road.length - 1], label: '' } }).then((r) => !off && setRt(r)); else setRt(null);
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  const offRoad = (p: LatLng) => (rt ? onPath(rt.points, p).m : 0);
  /** Bekatlar yo'l bo'yicha tartibda turadi */
  const sorted = (list: Place[]) => (rt ? list.map((s, i) => ({ s, d: onPath(rt.points, s).done + i * 1e-6 })).sort((a, b) => a.d - b.d).map((x) => x.s) : list);

  async function tap(raw: LatLng, px: number) {
    const max = Math.min(700, Math.max(25, px)), wide = Math.max(STOP_MAX, max); // xarita uzoqlashgan bo'lsa, barmoq xatosi ham katta
    setErr(null);
    if (mode === 'stop' || (typeof mode === 'object' && mode.move !== 'c')) {
      if (!rt) return setErr('Avval yo‘lni chizing.');
      const p = snapStop(rt.points, raw, wide);
      if (!p) return setErr(`Bosgan joyingiz yo‘ldan ${fmtKm(offRoad(raw))} uzoqda. Bekat yo‘l yonida bo‘ladi.`);
      if (typeof mode === 'object') { const i = mode.move; setL({ ...l, stops: sorted(l.stops.map((s, k) => (k === i ? { ...s, ...p } : s))) }); setMode('stop'); return; }
      if (l.stops.some((s) => meters(s, p) < 40)) return setErr('Bu yerda bekat bor.');
      return setL({ ...l, stops: sorted([...l.stops, { ...p, label: stopName(p) }]) });
    }
    const p = (await roadAt(raw, max)) ?? (await roadAt(raw, wide));
    if (!p) return setErr('Bu yerda ko‘cha yo‘q. Ko‘chaning ustini bosing.');
    if (typeof mode === 'object') { setBoth(l, [...road.slice(0, -1), p]); setMode('stop'); return; }
    if (mode === 'bend') return rt ? setBoth(l, [...addWay(road.slice(0, -1), rt.points, p), road[road.length - 1]]) : setErr('Avval yo‘lni chizing.');
    if (road.length && meters(road[road.length - 1], p) < 30) return;
    setBoth(road.length ? { ...l, city: { ...p, label: cityName(p) } } : l, [...road, p]);
  }

  const marks: Mark[] = [
    ...road.slice(1, -1).map((p) => (rt ? onPath(rt.points, p).at : p)).map((p, i) => ({ id: 'w' + i, lat: p.lat, lng: p.lng, kind: 'road' as const, label: `${i + 1}-yo‘l nuqtasi` })),
    ...l.stops.map((s, i) => ({ id: 's' + i, lat: s.lat, lng: s.lng, kind: 'stop' as const, label: `${i + 1}. ${s.label}` })),
  ];
  if (road.length && !l.stops.some((s) => meters(s, road[0]) < 40)) marks.push({ id: 'a', ...road[0], kind: 'pickup' });
  if (road.length > 1) marks.push({ id: 'c', ...road[road.length - 1], kind: 'city', label: l.city.label });
  marks.push(...(line.extra ?? []).map((s) => ({ id: 'x' + s.id, lat: s.lat, lng: s.lng, kind: s.main ? 'main' as const : 'stop' as const, label: s.label })));
  const setStop = (i: number, p: Partial<Place>) => setLine({ ...l, stops: l.stops.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const autoName = road.length > 1 ? (([a, b]) => (a === b ? `${stopName(road[0]).replace(/ bekati$/, '')} – ${b}` : `${a} – ${b}`))([area(road[0]), area(road[road.length - 1])]) : '';
  function save() {
    if (!(l.no > 0)) return setErr('Yo‘nalish raqamini yozing.');
    if (used.includes(l.no)) return setErr(`${l.no}-raqam boshqa yo‘nalishda bor. Boshqa raqam yozing.`);
    if (road.length < 2 || !rt) return setErr('Yo‘lni chizing: xaritada boshlanish joyini, keyin oxirgi bekatni bosing.');
    const end = road[road.length - 1];
    const stops = l.stops.length ? sorted(l.stops) : [{ ...road[0], label: stopName(road[0]) }]; // bekat qo'yilmasa, yo'l boshi birinchi bekat
    onSave({ ...l, way: road.slice(0, -1), name: l.name.trim() || autoName, stops: stops.map((s, i) => ({ ...s, label: s.label.trim() || `${i + 1}-bekat` })), city: { ...end, label: l.city.label.trim() || cityName(end) } });
  }
  const moving = typeof mode === 'object' ? mode.move : null;
  const hint = moving != null ? `«${moving === 'c' ? l.city.label : l.stops[moving]?.label}» uchun yangi joyni xaritada bosing.` : MODES.find((m) => m.k === mode)!.hint;
  const small = 'flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#F1F5FC] font-extrabold disabled:opacity-30';
  const row = (s: Place, i: number | 'c') => (
    <div key={i} className="flex flex-col gap-2 border-b border-[#E6ECF5] py-3">
      <div className="flex items-center gap-2">
        <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-extrabold ${i === 'c' ? 'bg-navy text-gold' : 'border-[4px] border-navy bg-white'}`}>{i === 'c' ? <Icon name="home" size={16} /> : i + 1}</span>
        <input aria-label="Bekat nomi" value={s.label} onChange={(e) => (i === 'c' ? setLine({ ...l, city: { ...l.city, label: e.target.value } }) : setStop(i, { label: e.target.value }))} className={input} />
      </div>
      {i !== 'c' && offRoad(s) > STOP_MAX && <p className="pl-10 text-[13px] font-bold text-red-700">Yo‘ldan {fmtKm(offRoad(s))} uzoqda. Ko‘chiring yoki o‘chiring.</p>}
      <div className="flex flex-wrap gap-2 pl-10">
        <button onClick={() => setGo({ lat: s.lat, lng: s.lng, key: String(Date.now()) })} className="h-10 rounded-lg bg-[#F1F5FC] px-3 text-sm font-bold">Ko‘rish</button>
        <button aria-pressed={moving === i} onClick={() => setMode({ move: i })} className={`h-10 rounded-lg px-3 text-sm font-bold ${moving === i ? 'bg-brand text-white' : 'bg-[#F1F5FC]'}`}>Ko‘chirish</button>
        {i !== 'c' && <>
          <button aria-label="Bekatni o‘chirish" onClick={() => setL({ ...l, stops: l.stops.filter((_, k) => k !== i) })} className={`${small} text-red-700`}><Icon name="close" size={18} /></button>
        </>}
      </div>
    </div>
  );

  return (
    <Overlay title={line.name ? `${line.no}-yo‘nalish` : 'Yangi yo‘nalish'} onClose={onClose} footer={(
      <div className="flex flex-col gap-2">
        {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 lg:hidden">{err}</p>}
        <button onClick={save} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white">Yo‘nalishni saqlash</button>
      </div>
    )}>
      <div className="mx-auto flex max-w-[900px] flex-col gap-3 lg:grid lg:max-w-none lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-5">
        <div className="flex flex-col gap-2 lg:sticky lg:top-0">
          <div className="flex gap-1 rounded-2xl bg-[#EDF2FA] p-1" role="radiogroup" aria-label="Xaritada nima qilinadi">
            {MODES.map((m) => <button key={m.k} role="radio" aria-checked={mode === m.k} disabled={m.k !== 'road' && road.length < 2} onClick={() => { setErr(null); setMode(m.k); }} className={`min-h-11 flex-1 rounded-xl px-1.5 text-sm font-extrabold leading-tight disabled:opacity-40 ${mode === m.k ? 'bg-white text-brand shadow-sm' : 'text-ink-2'}`}>{m.t}</button>)}
          </div>
          <p className={`flex min-h-[56px] items-center rounded-xl px-3 py-2 text-sm font-semibold ${err ? 'bg-red-50 text-red-700' : 'bg-gold-soft text-gold-ink'}`} role="status">{err ?? hint}</p>
          <div className="map-tap relative h-[44vh] min-h-[280px] overflow-hidden rounded-2xl lg:h-[calc(100vh-330px)] lg:min-h-[380px]">
            <LiveMap marks={marks} route={rt?.points ?? null} routeColor="#0B1F4D" fitKey={fresh ? null : line.id} onMapClick={tap} centerOn={go ? { ...go, zoom: 16 } : null} />
            <div className="absolute left-3 top-3 z-[500] flex gap-2">
              <button disabled={!past.length} onClick={undo} className="h-11 rounded-xl bg-white px-4 text-sm font-extrabold shadow-md disabled:text-ink-3">Orqaga</button>
              {road.length > 0 && <button onClick={() => { setBoth({ ...l, stops: [] }, []); setMode('road'); setErr(null); }} className="h-11 rounded-xl bg-white px-4 text-sm font-extrabold text-red-700 shadow-md">Tozalash</button>}
            </div>
            {rt && <span className="absolute bottom-3 left-3 z-[500] rounded-lg bg-navy px-3 py-1.5 text-sm font-extrabold text-white">{fmtKm(rt.meters)}</span>}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
        {road.length > 2 && <div className="flex flex-wrap gap-2">{road.slice(1, -1).map((_, i) => (
          <button key={i} aria-label={`${i + 1}-yo‘l nuqtasini olib tashlash`} onClick={() => setBoth(l, road.filter((_, k) => k !== i + 1))} className="flex h-10 items-center gap-1.5 rounded-full bg-brand-soft pl-3.5 pr-2.5 text-sm font-bold text-brand">{i + 1}-yo‘l nuqtasi<Icon name="close" size={14} /></button>
        ))}</div>}
        <div className="grid grid-cols-[88px_1fr] gap-3 text-sm">
          <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Raqami</span><input type="number" min={1} value={l.no || ''} onChange={(e) => { setErr(null); setLine({ ...l, no: Math.max(0, Math.floor(Number(e.target.value) || 0)) }); }} className={input} /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Nomi</span><input value={l.name} onChange={(e) => { setErr(null); setLine({ ...l, name: e.target.value }); }} placeholder={autoName || 'Xonqa – Urganch'} className={input} /></label>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          {(['damas', 'yengil'] as const).map((k) => (
            <label key={k} className="flex flex-col gap-1"><span className="font-bold text-ink-2">{k === 'damas' ? 'Damas: 1 kishi' : 'Yengil: 1 kishi'}</span>
              <input type="number" step={500} min={0} placeholder={String(prices[k])} value={l[k] ?? ''} onChange={(e) => { const v = Number(e.target.value); setLine({ ...l, [k]: v > 0 ? v : undefined }); }} className={input} /></label>
          ))}
        </div>
        <h3 className="mt-1 text-base font-extrabold">Bekatlar</h3>
        <div className="-mt-3">{l.stops.map((s, i) => row(s, i))}{road.length > 1 ? row({ ...l.city, ...road[road.length - 1] }, 'c') : <p className="py-3 text-sm text-ink-2">Yo‘l chizilgach, bekatlar shu yerda turadi.</p>}</div>
        {!!line.extra?.some((s) => !s.main) && <>
          <h3 className="mt-1 text-base font-extrabold">Haydovchilar belgilagan bekatlar</h3>
          <div className="-mt-3">{line.extra.filter((s) => !s.main).map((s) => (
            <div key={s.id} className="flex items-center gap-2 border-b border-[#E6ECF5] py-2.5">
              <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[15px]">{s.label}</b><span className="text-[13px] text-ink-2">{s.byName}</span></span>
              <button onClick={() => setGo({ lat: s.lat, lng: s.lng, key: String(Date.now()) })} className="h-10 rounded-lg bg-[#F1F5FC] px-3 text-sm font-bold">Ko‘rish</button>
              <button aria-label={`${s.label}: o‘chirish`} onClick={() => onRemoveStop(s.id)} className={`${small} text-red-700`}><Icon name="close" size={18} /></button>
            </div>
          ))}</div>
        </>}
        <h3 className="mt-1 text-base font-extrabold">Yo‘nalish chegarasi</h3>
        <p className="-mt-2 text-sm text-ink-2">Yo‘ldan shu masofagacha turgan yo‘lovchiga yo‘nalish taklif qilinadi.</p>
        <div role="radiogroup" aria-label="Yo‘nalish chegarasi" className="grid grid-cols-5 gap-1.5">{REACHES.map((r) => <button key={r} role="radio" aria-checked={reach === r} onClick={() => setL({ ...l, reach: r })} className={`h-11 rounded-xl border-2 text-sm font-extrabold ${reach === r ? 'border-brand bg-brand-soft text-brand' : 'border-line'}`}>{r < 1000 ? `${r} m` : `${r / 1000} km`}</button>)}</div>
        <h3 className="mt-1 text-base font-extrabold">Qaysi mahallalardan odam oladi</h3>
        <div className="flex flex-wrap gap-2">
          {mfy.map((id) => { const m = MAHALLAS.find((x) => x.id === id); return m && <button key={id} aria-label={`${m.n}ni olib tashlash`} onClick={() => setL({ ...l, mfy: mfy.filter((x) => x !== id) })} className="flex h-10 items-center gap-1.5 rounded-full bg-brand-soft pl-3.5 pr-2.5 text-sm font-bold text-brand">{m.n}<Icon name="close" size={14} /></button>; })}
          {!mfy.length && <p className="text-sm text-ink-2">Hali tanlanmagan. Tanlasangiz, shu mahalladagi yo‘lovchiga bu yo‘nalish birinchi chiqadi.</p>}
        </div>
        <button onClick={() => setPicking(true)} className="h-12 rounded-xl bg-navy text-[15px] font-extrabold text-white">Mahallalarni tanlash</button>
        {near.length > 0 && <button onClick={() => setL({ ...l, mfy: [...mfy, ...near.map((m) => m.id)] })} className="min-h-12 rounded-xl border-[1.5px] border-line px-3 text-[15px] font-extrabold">Yo‘l bo‘yidagi {near.length} ta mahallani qo‘shish</button>}
        {picking && <div className="absolute inset-0 z-[960]"><MahallaList title="Mahallalarni tanlang" extra={extra} start={road[0] ? districtAt(road[0])?.id : undefined} picked={mfy} onPicked={(ids) => setL({ ...l, mfy: ids })} {...mahallaTools} onClose={() => setPicking(false)} /></div>}
        {onDelete && <ConfirmButton confirmText="Ha, o‘chirilsin" onConfirm={onDelete} className="h-12 w-full rounded-xl text-sm font-extrabold text-red-700">Yo‘nalishni o‘chirish</ConfirmButton>}
        </div>
      </div>
    </Overlay>
  );
}
