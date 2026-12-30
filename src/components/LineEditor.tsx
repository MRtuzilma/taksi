// ADMIN: yo'nalishni xaritada bosib chizish. Boshi — mahalla, oxirgi bosilgan joy — shahar bekati.
import { useEffect, useState } from 'react';
import { MAHALLAS, coordOf, describe, districtAt } from '../live/mahallas';
import { roadAt } from '../live/offlineRouter';
import { onPath } from '../live/walk';
import { newId } from '../live/LiveStore';
import { fmtKm, meters } from '../live/geo';
import { ADV0 } from '../live/dispatch';
import { PLACES, inUrganch } from '../live/places';
import { cityRadius, LINE_COLORS, REACH, STOP_MAX, addWay, autoStops, lineColor, linePath, makeLoop, snapStop, wayOf } from '../live/lines';
import { CENTERS, centerAt } from '../live/where';
import type { LatLng, Line, Loop, Place } from '../live/types';
import { sideView } from './cars';
import { LineNo } from './LinePicker';
import { LiveMap, type Mark } from './LiveMap';
import { MahallaList } from './MahallaList';
import { ConfirmButton, Icon, Overlay } from './ui';

/** Yengil avtolar shu yo'nalishda yuradimi */
export function CarSwitch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-12 w-full items-center gap-3 border-t border-hair px-3 py-1.5 text-left first:border-0"><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">Yengil avtolar shu yo‘nalishda</b><span className="text-[13px] text-ink-2">{on ? 'Qo‘shilgan: Birga va Butun' : 'Qo‘shilmagan: faqat Butun'}</span></span><span className={`flex h-7 w-12 flex-none items-center rounded-full px-0.5 ${on ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span></button>;
}
/** YO'NALISH NARXI: mashina rasmi va 1 kishi narxi, shu yerning o'zida o'zgartiriladi */
export function SeatCost({ v, value, base, live = false, onChange }: { v: 'damas' | 'yengil'; value?: number; base: number; /** yozilishi bilan (saqlash tugmasi bor oynada) */ live?: boolean; onChange: (n: number | undefined) => void }) {
  const show = (n?: number) => (n ? n.toLocaleString('ru-RU').replace(/[\u00a0,]/g, ' ') : '');
  const [t, setT] = useState(show(value));
  useEffect(() => setT(show(value)), [value]);
  const num = (x: string) => Number(x.replace(/\D/g, '')) || undefined;
  const done = () => { const n = num(t); if (n !== value) onChange(n); setT(show(n)); };
  return (
    <label className="flex min-w-0 flex-1 items-center gap-1 rounded-lg border border-line bg-white px-1.5 focus-within:border-brand">
      <span aria-hidden="true" className="flex-none" style={{ width: 28, height: 17 }} dangerouslySetInnerHTML={{ __html: sideView(v, v === 'damas' ? undefined : 'oq') }} />
      <input inputMode="numeric" aria-label={v === 'damas' ? 'Damas: 1 kishi narxi' : 'Yengil avto: 1 kishi narxi'} value={t} placeholder={show(base)} onChange={(e) => { const n = num(e.target.value); setT(show(n)); if (live) onChange(n); }} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} className="h-9 w-full min-w-0 flex-1 bg-transparent text-right text-[15px] font-extrabold tabular-nums !outline-none placeholder:text-ink-3" />
     
    </label>
  );
}
/** DAMAS USTUNLIGI: chiziqni surib belgilanadi, raqam yozilmaydi */
export function AdvBar({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const d = 50 + v / 2, done = () => { if (v !== value) onChange(v); };
  const step = (x: number) => { const n = Math.max(0, Math.min(100, v + x)); setV(n); onChange(n); }, pm = 'flex h-12 w-11 flex-none items-center justify-center rounded-xl bg-soft text-xl font-extrabold disabled:opacity-30';
  return (
    <div className="flex flex-col gap-2 border-t border-hair px-3 py-3">
      <div className="flex items-baseline justify-between text-[15px]"><b>Buyurtma kimga birinchi boradi</b><b className="flex-none text-brand-ink">{v ? `Damas +${v}%` : 'Teng'}</b></div>
      <div className="flex gap-2"><button aria-label="Damas ustunligini kamaytirish" disabled={!v} onClick={() => step(-5)} className={pm}>−</button>
      <div className="relative h-12 min-w-0 flex-1 overflow-hidden rounded-xl bg-soft text-sm font-extrabold">
        <div className="absolute inset-y-0 left-0 flex items-center overflow-hidden bg-brand pl-3 text-ink" style={{ width: `${d}%` }}>Damas</div>
        {d < 88 && <span className="absolute inset-y-0 right-3 flex items-center text-ink">Yengil</span>}
        <span className="absolute inset-y-1.5 w-2 -translate-x-1/2 rounded-full bg-[#fff] shadow" style={{ left: `${Math.min(98.5, d)}%` }} />
        <input type="range" aria-label="Damas ustunligi, foiz" min={0} max={100} step={5} value={v} onChange={(e) => setV(Number(e.target.value))} onPointerUp={done} onKeyUp={done} onBlur={done} className="absolute inset-y-0 right-0 h-full w-1/2 cursor-ew-resize opacity-0" />
      </div><button aria-label="Damas ustunligini oshirish" disabled={v >= 100} onClick={() => step(5)} className={pm}>+</button></div>
      <p className="text-[13px] text-ink-2">{v >= 100 ? 'Damas bo‘lsa, buyurtma doim Damasga boradi. Yengil avto faqat Damas qolmaganda oladi.' : v ? `Damas ${fmtKm(v * 100)} gacha uzoqroqda tursa ham, buyurtma avval unga boradi. Yengil avto bundan ham yaqin bo‘lsa, o‘sha oladi.` : 'Ustunlik yo‘q: kim yaqin bo‘lsa, o‘sha oladi.'}</p>
    </div>
  );
}
/** Bekatga joyidan nom beradi */
export const stopName = (p: LatLng) => `${describe(p).split(',')[0].replace(/ yaqinida$/, '')} bekati`;

const area = (p: LatLng) => (inUrganch(p) ? 'Urganch' : (districtAt(p)?.n ?? 'Xorazm').replace(/ (tumani|shahri|shahar)$/, ''));
const cityName = (p: LatLng) => (inUrganch(p) ? 'Urganch bekati' : stopName(p));

/** Xaritada doira */
const ring = (c: LatLng, r: number): LatLng[] => Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * 2 * Math.PI; return { lat: c.lat + (r * Math.sin(a)) / 111_195, lng: c.lng + (r * Math.cos(a)) / (111_195 * Math.cos((c.lat * Math.PI) / 180)) }; });
type Mode = 'turn' | 'start' | 'bend' | 'stop' | 'loop' | { move: number | 'a' | 'c' };
const REACHES = [500, 1000, 2000, 3000, 5000];

export function LineEditor({ line, used, prices, extra, mahallaTools, cityStop, names, onRemoveStop, onTurnAll, onSave, onDelete, onClose }: {
  /** Shahardagi oxirgi bekat: yangi yo'nalish o'zi shu yergacha chiziladi */
  cityStop?: Place;
  /** Boshqa yo'nalishlarning nomlari: takrorlanmasin */
  names: string[];
  line: Line; used: number[]; prices: { damas: number; yengil: number }; extra: Record<number, LatLng>;
  mahallaTools: Pick<Parameters<typeof MahallaList>[0], 'onPlace' | 'onAdd' | 'onRemove'>;
  onRemoveStop: (id: string) => void;
  /** Almashish joyini shu shahar bekatiga boradigan boshqa yo'nalishlarga ham qo'yadi. Nechtaga qo'yilganini qaytaradi */
  onTurnAll: (p: LatLng | undefined, city: LatLng) => number;
  onSave: (l: Line, next: boolean) => void; onDelete?: () => void; onClose: () => void;
}) {
  const fresh = !line.stops.length;
  const [l, setLine] = useState<Line>(line);
  // Yo'l tayanch nuqtalari: boshidan oxirigacha. Oxirgisi — shahar bekati.
  const [road, setRoad] = useState<LatLng[]>(() => (fresh ? [] : [...wayOf(line), { lat: line.city.lat, lng: line.city.lng }]));
  const [past, setPast] = useState<{ l: Line; road: LatLng[] }[]>([]);
  const [mode, setMode] = useState<Mode>(fresh ? 'start' : 'bend');
  const [auto, setAuto] = useState(fresh); // bekat va mahallalar o'zi qo'yiladi (admin qo'li tegmaguncha)
  const [more, setMore] = useState(false);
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
  const undo = () => { const b = past[past.length - 1]; if (!b) return; if (b.road.length < 2) setMode('start'); setErr(null); setLine(b.l); setRoad(b.road); setPast(past.slice(0, -1)); };

  const sig = road.map((s) => `${s.lat},${s.lng}`).join('|');
  useEffect(() => {
    let off = false;
    if (road.length > 1) linePath({ ...l, way: road.slice(0, -1), city: { ...road[road.length - 1], label: '' } }).then((r) => {
      if (off) return;
      setRt(r);
      if (!auto) return;
      const spots = [...PLACES.filter((p) => p.kind !== 'city' && !inUrganch(p)), ...MAHALLAS.flatMap((m) => { const c = coordOf(m, extra); return c && !inUrganch(c) ? [{ name: m.n, ...c }] : []; })];
      setLine((x) => ({ ...x, stops: autoStops(r.points, spots, stopName(road[0])), mfy: MAHALLAS.filter((m) => { const c = coordOf(m, extra); return c && onPath(r.points, c).m < (x.reach ?? REACH); }).map((m) => m.id) }));
    }); else setRt(null);
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  // Asosiy yo'l o'zgarsa, aylanmaning ikki uchi yangi yo'lga qayta ulanadi; ulanmasa, olib tashlanadi
  useEffect(() => {
    const loops = l.loops ?? [];
    if (!rt || !loops.length || loops.every((x) => [x.pts[0], x.pts[x.pts.length - 1]].every((p) => onPath(rt.points, p).m < 15))) return;
    let off = false;
    Promise.all(loops.map(async (x) => { const n = await makeLoop(rt.points, x.via, x.dir); return n && { ...x, pts: n.pts }; })).then((r) => { if (off) return; const ok = r.filter((x): x is Loop => !!x); setLine((x) => ({ ...x, loops: ok })); if (ok.length < loops.length) setErr('Yo‘l o‘zgargani uchun aylanma yo‘l olib tashlandi. Qayta belgilang.'); });
    return () => { off = true; };
  }, [rt]); // eslint-disable-line react-hooks/exhaustive-deps
  const cityEnd = road[road.length - 1] ?? l.city, turnR = cityRadius({ ...l, city: { ...l.city, ...cityEnd } }), [note, setNote] = useState<string | null>(null);
  const ways = rt ? [rt.points, ...(l.loops ?? []).map((x) => x.pts)] : [];
  const offRoad = (p: LatLng) => (rt ? Math.min(...ways.map((w) => onPath(w, p).m)) : 0);
  /** Bekatlar yo'l bo'yicha tartibda turadi */
  const sorted = (list: Place[]) => (rt ? list.map((s, i) => ({ s, d: onPath(rt.points, s).done + i * 1e-6 })).sort((a, b) => a.d - b.d).map((x) => x.s) : list);

  async function tap(raw: LatLng, px: number) {
    const max = Math.min(700, Math.max(25, px)), wide = Math.max(STOP_MAX, max); // xarita uzoqlashgan bo'lsa, barmoq xatosi ham katta
    setErr(null);
    if (mode === 'stop' || (typeof mode === 'object' && typeof mode.move === 'number')) {
      if (!rt) return setErr('Avval yo‘lni chizing.');
      const p = snapStop([...ways].sort((a, b) => onPath(a, raw).m - onPath(b, raw).m)[0], raw, wide);
      if (!p) return setErr(`Bosgan joyingiz yo‘ldan ${fmtKm(offRoad(raw))} uzoqda. Bekat yo‘l yonida bo‘ladi.`);
      setAuto(false);
      if (typeof mode === 'object') { const i = mode.move; setL({ ...l, stops: sorted(l.stops.map((s, k) => (k === i ? { ...s, ...p } : s))) }); setMode('stop'); return; }
      if (l.stops.some((s) => meters(s, p) < 40)) return setErr('Bu yerda bekat bor.');
      return setL({ ...l, stops: sorted([...l.stops, { ...p, label: stopName(p) }]) });
    }
    if (mode === 'turn') {
      if (!rt) return setErr('Avval yo‘lni chizing.');
      const c = onPath(rt.points, raw);
      if (c.m > wide) return setErr(`Bosgan joyingiz yo‘ldan ${fmtKm(c.m)} uzoqda. Yo‘l chizig‘ining ustini bosing.`);
      const at = meters(c.at, cityEnd), far = meters(road[0], cityEnd);
      if (at < 300 || at > far * 0.9) return setErr(at < 300 ? 'Shahar bekatiga juda yaqin. Kamida 300 m narini bosing.' : 'Mahalla boshiga juda yaqin. Shahar tomonroqni bosing.');
      setNote(null); return setL({ ...l, turn: { lat: c.at.lat, lng: c.at.lng } });
    }
    if (mode === 'loop') {
      if (!rt) return setErr('Avval yo‘lni chizing.');
      const v = await roadAt(raw, max) ?? await roadAt(raw, wide);
      if (!v) return setErr('Bu yerda ko‘cha yo‘q. Ko‘chaning ustini bosing.');
      if (onPath(rt.points, v).m < 12) return setErr('Bu asosiy yo‘lning o‘zi. Qaytishda yuriladigan ikkinchi ko‘chani bosing.');
      const loops = l.loops ?? [], d = onPath(rt.points, v).done, near = loops.find((x) => { const a = onPath(rt.points, x.pts[0]).done, b = onPath(rt.points, x.pts[x.pts.length - 1]).done; return d > a - 100 && d < b + 100; });
      const n = near ? await makeLoop(rt.points, [...near.via, v], near.dir) ?? await makeLoop(rt.points, [v], near.dir) : await makeLoop(rt.points, [v], 'toMahalla');
      if (!n) return setErr('Bu ko‘cha orqali aylanib o‘tadigan yo‘l topilmadi. Asosiy yo‘lga yaqinroq ko‘chani bosing.');
      const x: Loop = { id: near?.id ?? newId('y'), via: near && onPath(n.pts, near.via[0]).m < 35 ? [...near.via, v] : [v], ...n };
      return setL({ ...l, loops: near ? loops.map((y) => (y.id === x.id ? x : y)) : [...loops, x] });
    }
    // Boshi va oxiri uchun aniq bosish shart emas: eng yaqin ko'cha olinadi
    const p = (await roadAt(raw, max)) ?? (await roadAt(raw, wide)) ?? (mode === 'bend' ? null : await roadAt(raw, 1300));
    if (!p) return setErr('Bu yerda ko‘cha yo‘q. Ko‘chaning ustini bosing.');
    if (typeof mode === 'object') { if (mode.move === 'a') setBoth(l, [p, ...road.slice(1)]); else setBoth({ ...l, city: { ...p, label: cityName(p) } }, [...road.slice(0, -1), p]); setMode('bend'); return; }
    if (mode === 'bend') return rt ? setBoth(l, [...addWay(road.slice(0, -1), rt.points, p), road[road.length - 1]]) : setErr('Avval yo‘lni chizing.');
    // Birinchi bosish: yo'l shahar bekatigacha o'zi chiziladi
    const end = cityStop ?? { lat: 41.5506, lng: 60.6317, label: 'Urganch markaziy bekati' };
    const e = (await roadAt(end, 150)) ?? end;
    if (meters(p, e) < 500) return setErr('Bu joy shahar bekatining yonida. Mahalladagi boshlanish joyini bosing.');
    setBoth({ ...l, city: { ...e, label: end.label } }, [p, { lat: e.lat, lng: e.lng }]);
    setMode('bend');
  }

  const marks: Mark[] = [
    ...road.slice(1, -1).map((p) => (rt ? onPath(rt.points, p).at : p)).map((p, i) => ({ id: 'w' + i, lat: p.lat, lng: p.lng, kind: 'road' as const, label: `${i + 1}-yo‘l nuqtasi` })),
    ...l.stops.map((s, i) => ({ id: 's' + i, lat: s.lat, lng: s.lng, kind: 'stop' as const, label: `${i + 1}. ${s.label}` })),
  ];
  if (road.length && !l.stops.some((s) => meters(s, road[0]) < 40)) marks.push({ id: 'a', ...road[0], kind: 'pickup' });
  if (road.length > 1) marks.push({ id: 'c', ...road[road.length - 1], kind: 'city', label: l.city.label });
  if (mode === 'turn' && l.turn) marks.push({ id: 'turn', ...l.turn, kind: 'road', label: 'Almashish joyi' });
  marks.push(...(line.extra ?? []).map((s) => ({ id: 'x' + s.id, lat: s.lat, lng: s.lng, kind: s.main ? 'main' as const : 'stop' as const, label: s.label })));
  const setStop = (i: number, p: Partial<Place>) => setLine({ ...l, stops: l.stops.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const autoName = road.length > 1 ? (([a, b]) => (a === b || names.includes(`${a} – ${b}`) ? `${stopName(road[0]).replace(/ bekati$/, '')} – ${b}` : `${a} – ${b}`))([area(road[0]), area(road[road.length - 1])]) : '';
  function save(next: boolean) {
    if (!(l.no > 0)) return setErr('Yo‘nalish raqamini yozing.');
    if (used.includes(l.no)) return setErr(`${l.no}-raqam boshqa yo‘nalishda bor. Boshqa raqam yozing.`);
    if (road.length < 2 || !rt) return setErr('Xaritada yo‘nalish boshlanadigan joyni bosing.');
    const end = road[road.length - 1];
    const stops = l.stops.length ? sorted(l.stops) : [{ ...road[0], label: stopName(road[0]) }]; // bekat qo'yilmasa, yo'l boshi birinchi bekat
    onSave({ ...l, way: road.slice(0, -1), name: l.name.trim() || autoName, stops: stops.map((s, i) => ({ ...s, label: s.label.trim() || `${i + 1}-bekat` })), city: { ...end, label: l.city.label.trim() || cityName(end) } }, next);
  }
  const moving = typeof mode === 'object' ? mode.move : null;
  const hint = mode === 'start' ? 'Yo‘nalish boshlanadigan joyni xaritada bosing. Shahargacha yo‘li, bekatlari va mahallalari o‘zi chiqadi.'
    : moving === 'a' ? 'Yangi boshlanish joyini bosing.' : moving === 'c' ? 'Shahardagi yangi oxirgi bekatni bosing.' : typeof moving === 'number' ? `«${l.stops[moving]?.label}» uchun yangi joyni bosing.`
    : mode === 'turn' ? 'Yo‘l ustida bosing. Ko‘k doira ichidagi yo‘lovchida «Mahallaga», tashqarisida «Shaharga» o‘zi tanlanadi.'
    : mode === 'loop' ? (l.loops?.length ? 'Sariq chiziq: aylanma yo‘l. Qaysi tomonga yurishini pastdan tanlang. Yana bo‘lsa, o‘sha ko‘chani bosing.' : 'Borish va qaytish ikki xil ko‘chadan bo‘lsa, ikkinchi ko‘chani bosing. Ajralib, qo‘shiladigan joyi o‘zi topiladi.')
    : mode === 'stop' ? 'Bekat bo‘ladigan joyni chiziq ustida bosing.' : 'Tayyor bo‘lsa, saqlang. Mashina boshqa ko‘chadan yursa, o‘sha ko‘chani bosing: yo‘l burilib o‘tadi.';
  const TOOLS: { k: string; m: Mode; t: string }[] = [{ k: 'bend', m: 'bend', t: 'Yo‘lni burish' }, { k: 'loop', m: 'loop', t: 'Aylanma yo‘l' }, { k: 'stop', m: 'stop', t: 'Bekat qo‘yish' }, { k: 'turn', m: 'turn', t: 'Almashish joyi' }, { k: 'a', m: { move: 'a' }, t: 'Boshi' }, { k: 'c', m: { move: 'c' }, t: 'Oxiri' }];
  const tool = typeof mode === 'object' ? (typeof mode.move === 'number' ? 'stop' : mode.move) : mode;
  const small = 'flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-soft font-extrabold disabled:opacity-30';
  const row = (s: Place, i: number | 'c') => (
    <div key={i} className="flex flex-col gap-2 border-b border-hair py-3">
      <div className="flex items-center gap-2">
        <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-extrabold ${i === 'c' ? 'bg-navy text-gold' : 'border-[4px] border-navy bg-white'}`}>{i === 'c' ? <Icon name="home" size={16} /> : i + 1}</span>
        <input aria-label="Bekat nomi" value={s.label} onChange={(e) => (i === 'c' ? setLine({ ...l, city: { ...l.city, label: e.target.value } }) : setStop(i, { label: e.target.value }))} className={input} />
      </div>
      {i !== 'c' && offRoad(s) > STOP_MAX && <p className="pl-10 text-[13px] font-bold text-red-700">Yo‘ldan {fmtKm(offRoad(s))} uzoqda. Ko‘chiring yoki o‘chiring.</p>}
      <div className="flex flex-wrap gap-2 pl-10">
        <button onClick={() => setGo({ lat: s.lat, lng: s.lng, key: String(Date.now()) })} className="h-10 rounded-lg bg-soft px-3 text-sm font-bold">Ko‘rish</button>
        <button aria-pressed={moving === i} onClick={() => { setAuto(false); setMode({ move: i }); }} className={`h-10 rounded-lg px-3 text-sm font-bold ${moving === i ? 'bg-brand text-ink' : 'bg-soft'}`}>Ko‘chirish</button>
        {i !== 'c' && <>
          <button aria-label="Bekatni o‘chirish" onClick={() => { setAuto(false); setL({ ...l, stops: l.stops.filter((_, k) => k !== i) }); }} className={`${small} text-red-700`}><Icon name="close" size={18} /></button>
        </>}
      </div>
    </div>
  );

  return (
    <Overlay title={line.name ? `${line.no}-yo‘nalish` : 'Yangi yo‘nalish'} onClose={onClose} footer={(
      <div className="flex flex-col gap-2">
        {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 lg:hidden">{err}</p>}
        <div className="flex gap-2">{fresh && <button disabled={!rt} onClick={() => save(true)} className="h-14 flex-1 rounded-xl2 border-[1.5px] border-line px-2 text-[15px] font-extrabold leading-tight disabled:opacity-40">Saqlab, yana chizish</button>}<button disabled={!rt} onClick={() => save(false)} className="h-14 flex-[1.4] rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">Saqlash</button></div>
      </div>
    )}>
      <div className={`mx-auto flex max-w-[900px] flex-col gap-3 lg:max-w-none ${more ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-5' : ''}`}>
        <div className="flex flex-col gap-2 lg:sticky lg:top-0">
          {road.length > 1 && <div className="grid grid-cols-3 gap-1 rounded-2xl bg-soft p-1 sm:flex" role="radiogroup" aria-label="Xaritada nima qilinadi">
            {TOOLS.map((m) => <button key={m.k} role="radio" aria-checked={tool === m.k} onClick={() => { setErr(null); setMode(m.m); }} className={`min-h-11 flex-1 rounded-xl px-1.5 text-sm font-extrabold leading-tight ${tool === m.k ? 'bg-white text-brand-ink shadow-sm' : 'text-ink-2'}`}>{m.t}</button>)}
          </div>}
          <p className={`flex min-h-[56px] items-center rounded-xl px-3 py-2 text-sm font-semibold ${err ? 'bg-red-50 text-red-700' : 'bg-gold-soft text-gold-ink'}`} role="status">{err ?? hint}</p>
          <div className={`map-tap relative h-[48vh] min-h-[280px] overflow-hidden rounded-2xl ${road.length > 1 ? 'lg:h-[calc(100vh-505px)]' : 'lg:h-[calc(100vh-290px)]'} lg:min-h-[320px]`}>
            <LiveMap marks={marks} net={[...(l.loops ?? []).map((x) => ({ id: x.id, pts: x.pts, color: '#E59A00' })), ...(mode === 'turn' && rt ? [{ id: 'turn', pts: ring(cityEnd, turnR), color: '#2F6BFF' }] : [])]} route={rt?.points ?? null} routeColor={lineColor(l)} fitKey={!fresh ? line.id : rt && road.length ? `n${road[0].lat},${road[0].lng}` : null} onMapClick={tap} centerOn={go ? { ...go, zoom: 16 } : null} />
            <div className="absolute left-3 top-3 z-[500] flex gap-2">
              <button disabled={!past.length} onClick={undo} className="h-11 rounded-xl bg-white px-4 text-sm font-extrabold shadow-md disabled:text-ink-3">Orqaga</button>
              {road.length > 0 && <button onClick={() => { setBoth({ ...l, stops: [], mfy: [], loops: undefined }, []); setAuto(true); setMode('start'); setErr(null); }} className="h-11 rounded-xl bg-white px-4 text-sm font-extrabold text-red-700 shadow-md">Tozalash</button>}
            </div>
            {rt && <span className="absolute bottom-3 left-3 z-[500] rounded-lg bg-navy px-3 py-1.5 text-sm font-extrabold text-white">{fmtKm(rt.meters)}</span>}
          </div>
          {mode === 'turn' && rt && <div className="flex flex-col gap-2 rounded-2xl border-[1.5px] border-line p-3">
            <span className="leading-snug"><b className="block text-[15px]">Shahar bekatidan {fmtKm(turnR)}{l.turn ? '' : ' (standart)'}</b><span className="text-[13px] text-ink-2">{note ?? 'Yo‘lovchi tomonni qo‘lda ham almashtira oladi.'}</span></span>
            <div className="flex flex-wrap gap-2"><button onClick={() => { const n = onTurnAll(l.turn, cityEnd); setNote(n ? `Boshqa ${n} ta yo‘nalishga ham qo‘yildi. Shu yo‘nalishni ham saqlang.` : 'Shu bekatga boradigan boshqa yo‘nalish yo‘q.'); }} className="min-h-11 rounded-xl bg-soft px-3 text-sm font-extrabold">Hamma yo‘nalishda shunday</button>{l.turn && <button onClick={() => setL({ ...l, turn: undefined })} className="min-h-11 rounded-xl px-3 text-sm font-extrabold text-red-700">Standartga qaytarish</button>}</div>
          </div>}
          {!!l.loops?.length && <div className="flex flex-col gap-2">{l.loops.map((x, i) => (
            <div key={x.id} className="flex items-center gap-2 rounded-2xl border-[1.5px] border-line p-1.5 pl-3"><span className="h-2 w-5 flex-none rounded-full bg-[#E59A00]" /><b className="min-w-0 flex-1 truncate text-sm">{i + 1}-aylanma</b>
              <div role="radiogroup" aria-label={`${i + 1}-aylanma qaysi tomonga`} className="flex flex-none gap-1 rounded-xl bg-soft p-1">{([['toMahalla', 'Qaytishda'], ['toCity', 'Borishda']] as const).map(([d, t]) => <button key={d} role="radio" aria-checked={x.dir === d} onClick={() => setL({ ...l, loops: l.loops!.map((y) => (y.id === x.id ? { ...y, dir: d } : y)) })} className={`h-9 rounded-lg px-2.5 text-[13px] font-extrabold ${x.dir === d ? 'bg-white text-brand-ink shadow-sm' : 'text-ink-2'}`}>{t}</button>)}</div>
              <button aria-label={`${i + 1}-aylanmani olib tashlash`} onClick={() => setL({ ...l, loops: l.loops!.filter((y) => y.id !== x.id) })} className="flex h-10 w-10 flex-none items-center justify-center rounded-lg text-red-700"><Icon name="close" size={18} /></button></div>))}</div>}
          {road.length > 2 && <div className="flex flex-wrap gap-2">{road.slice(1, -1).map((_, i) => (
          <button key={i} aria-label={`${i + 1}-yo‘l nuqtasini olib tashlash`} onClick={() => setBoth(l, road.filter((_, k) => k !== i + 1))} className="flex h-10 items-center gap-1.5 rounded-full bg-brand-soft pl-3.5 pr-2.5 text-sm font-bold text-brand-ink">{i + 1}-yo‘l nuqtasi<Icon name="close" size={14} /></button>
        ))}</div>}
          {rt && <div className="flex flex-col gap-1.5"><b className="text-[15px]">Shu yo‘nalishda 1 kishi narxi, so‘m</b><div className="flex gap-2"><SeatCost live v="damas" value={l.damas} base={prices.damas} onChange={(n) => setLine((x) => ({ ...x, damas: n }))} />{l.car !== false && <SeatCost live v="yengil" value={l.yengil} base={prices.yengil} onChange={(n) => setLine((x) => ({ ...x, yengil: n }))} />}</div></div>}
          {rt && <button aria-expanded={more} onClick={() => setMore(!more)} className="flex min-h-[56px] items-center gap-3 rounded-2xl border-[1.5px] border-line px-3 text-left">
            <LineNo no={l.no} color={lineColor(l)} /><span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[15px]">{l.name.trim() || autoName}</b><span className="block text-[13px] text-ink-2">{fmtKm(rt.meters)}, {l.stops.length + 1} bekat, {mfy.length} mahalla{auto ? '. O‘zi qo‘yildi' : ''}</span></span>
            <span className="flex flex-none items-center gap-1 text-sm font-extrabold text-brand-ink">{more ? 'Yopish' : 'Batafsil'}<Icon name="next" size={16} className={more ? '-rotate-90' : 'rotate-90'} /></span></button>}
        </div>
        <div className={`min-w-0 flex-col gap-3 ${more ? 'flex' : 'hidden'}`}>
        <div className="grid grid-cols-[88px_1fr] gap-3 text-sm">
          <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Raqami</span><input type="number" min={1} value={l.no || ''} onChange={(e) => { setErr(null); setLine({ ...l, no: Math.max(0, Math.floor(Number(e.target.value) || 0)) }); }} className={input} /></label>
          <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Nomi</span><input value={l.name} onChange={(e) => { setErr(null); setLine({ ...l, name: e.target.value }); }} placeholder={autoName || 'Xonqa – Urganch'} className={input} /></label>
        </div>
        <div className="rounded-2xl border-[1.5px] border-line"><CarSwitch on={l.car !== false} onChange={(v) => setL({ ...l, car: v })} />{l.car !== false && <AdvBar value={l.adv ?? ADV0} onChange={(v) => setL({ ...l, adv: v })} />}</div>
        <h3 className="mt-1 text-base font-extrabold">Bekatlar</h3>
        <div className="-mt-3">{l.stops.map((s, i) => row(s, i))}{road.length > 1 ? row({ ...l.city, ...road[road.length - 1] }, 'c') : <p className="py-3 text-sm text-ink-2">Yo‘l chizilgach, bekatlar shu yerda turadi.</p>}</div>
        {!!line.extra?.some((s) => !s.main) && <>
          <h3 className="mt-1 text-base font-extrabold">Haydovchilar belgilagan bekatlar</h3>
          <div className="-mt-3">{line.extra.filter((s) => !s.main).map((s) => (
            <div key={s.id} className="flex items-center gap-2 border-b border-hair py-2.5">
              <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[15px]">{s.label}</b><span className="text-[13px] text-ink-2">{s.byName}</span></span>
              <button onClick={() => setGo({ lat: s.lat, lng: s.lng, key: String(Date.now()) })} className="h-10 rounded-lg bg-soft px-3 text-sm font-bold">Ko‘rish</button>
              <button aria-label={`${s.label}: o‘chirish`} onClick={() => onRemoveStop(s.id)} className={`${small} text-red-700`}><Icon name="close" size={18} /></button>
            </div>
          ))}</div>
        </>}
        <h3 className="mt-1 text-base font-extrabold">Ovozda nima deb aytiladi</h3>
        <p className="-mt-2 text-sm text-ink-2">Tuman markaziga borsa, «Siz Xonqa tuman markaziga ketyapsiz» deydi.</p>
        <div className="grid grid-cols-2 gap-3 text-sm">{([['a', 'Boshi', road[0]], ['c', 'Oxiri', road[road.length - 1]]] as const).map(([e, t, p]) => { const au = p && centerAt(p), nm = (id?: number) => CENTERS.find((x) => x.id === id)?.n, plain = e === 'c' ? 'Shaharga' : 'Mahallaga'; return (
          <label key={e} className="flex min-w-0 flex-col gap-1"><span className="font-bold text-ink-2">{t}</span><select value={l.ends?.[e] ?? ''} onChange={(x) => setL({ ...l, ends: { ...l.ends, [e]: x.target.value === '' ? undefined : Number(x.target.value) } })} className={input}><option value="">O‘zi: {au ? `${nm(au)} markazi` : plain}</option><option value="0">{plain}</option>{CENTERS.map((x) => <option key={x.id} value={x.id}>{x.n} tuman markaziga</option>)}</select></label>); })}</div>
        <h3 className="mt-1 text-base font-extrabold">Xaritadagi rangi</h3>
        <div role="radiogroup" aria-label="Yo‘nalish rangi" className="flex flex-wrap gap-2">{LINE_COLORS.map((c, i) => <button key={c} role="radio" aria-checked={lineColor(l) === c} aria-label={`${i + 1}-rang`} onClick={() => setL({ ...l, color: c })} style={{ background: c }} className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${lineColor(l) === c ? 'ring-4 ring-brand/30 ring-offset-2' : ''}`}>{lineColor(l) === c && <Icon name="check" size={20} />}</button>)}</div>
        <h3 className="mt-1 text-base font-extrabold">Yo‘nalish chegarasi</h3>
        <p className="-mt-2 text-sm text-ink-2">Yo‘ldan shu masofagacha turgan yo‘lovchiga yo‘nalish taklif qilinadi.</p>
        <div role="radiogroup" aria-label="Yo‘nalish chegarasi" className="grid grid-cols-5 gap-1.5">{REACHES.map((r) => <button key={r} role="radio" aria-checked={reach === r} onClick={() => setL({ ...l, reach: r })} className={`h-11 rounded-xl border-2 text-sm font-extrabold ${reach === r ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line'}`}>{r < 1000 ? `${r} m` : `${r / 1000} km`}</button>)}</div>
        <h3 className="mt-1 text-base font-extrabold">Qaysi mahallalardan odam oladi</h3>
        <div className="flex flex-wrap gap-2">
          {mfy.map((id) => { const m = MAHALLAS.find((x) => x.id === id); return m && <button key={id} aria-label={`${m.n}ni olib tashlash`} onClick={() => setL({ ...l, mfy: mfy.filter((x) => x !== id) })} className="flex h-10 items-center gap-1.5 rounded-full bg-brand-soft pl-3.5 pr-2.5 text-sm font-bold text-brand-ink">{m.n}<Icon name="close" size={14} /></button>; })}
          {!mfy.length && <p className="text-sm text-ink-2">Hali tanlanmagan. Tanlasangiz, shu mahalladagi yo‘lovchiga bu yo‘nalish birinchi chiqadi.</p>}
        </div>
        <button onClick={() => setPicking(true)} className="h-12 rounded-xl bg-brand text-[15px] font-extrabold text-ink">Mahallalarni tanlash</button>
        {near.length > 0 && <button onClick={() => setL({ ...l, mfy: [...mfy, ...near.map((m) => m.id)] })} className="min-h-12 rounded-xl border-[1.5px] border-line px-3 text-[15px] font-extrabold">Yo‘l bo‘yidagi {near.length} ta mahallani qo‘shish</button>}
        {picking && <div className="absolute inset-0 z-[960]"><MahallaList title="Mahallalarni tanlang" extra={extra} start={road[0] ? districtAt(road[0])?.id : undefined} picked={mfy} onPicked={(ids) => { setAuto(false); setL({ ...l, mfy: ids }); }} {...mahallaTools} onClose={() => setPicking(false)} /></div>}
        {onDelete && <ConfirmButton confirmText="Ha, o‘chirilsin" onConfirm={onDelete} className="h-12 w-full rounded-xl text-sm font-extrabold text-red-700">Yo‘nalishni o‘chirish</ConfirmButton>}
        </div>
      </div>
    </Overlay>
  );
}
