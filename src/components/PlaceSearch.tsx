// QAYERGA? — joyni ro'yxatdan, uy manzilidan, oxirgi joylardan yoki xaritadan tanlash.
import { useMemo, useState } from 'react';
import { fmtKm, meters } from '../live/geo';
import { DISTRICTS, MAHALLAS, coordOf, describe, districtAt, districtName, norm } from '../live/mahallas';
import { PLACES, inUrganch } from '../live/places';
import type { LatLng, Place } from '../live/types';
import { Icon, Overlay } from './ui';

interface Row { mfy?: number; key: string; name: string; sub: string; at: LatLng | null; near: LatLng | null }

interface Props {
  title: string;
  from: LatLng | null;
  gps: LatLng | null;
  home: Place | null;
  recent: Place[];
  stop: Place;
  extra: Record<number, LatLng>;
  onPick: (p: Place | 'gps') => void;
  /** Joyi noma'lum mahalla yoki "Xaritadan belgilash": xarita shu atrofda ochiladi */
  onMap: (near: LatLng | null, name?: string) => void;
  onClose: () => void;
}

export function PlaceSearch({ title, from, gps, home, recent, stop, extra, onPick, onMap, onClose }: Props) {
  const [q, setQ] = useState('');
  const all = useMemo<Row[]>(() => {
    const rows: Row[] = PLACES.filter((p) => p.kind !== 'city' && !inUrganch(p)).map((p) => ({ key: 'p' + p.name + p.lat, name: p.name, sub: districtAt(p)?.n ?? 'Xorazm viloyati', at: p, near: null }));
    const short = (n: string) => norm(n).replace(/ (mfy|qfy|shfy)$/, '').replace(/\byer\b/, 'er'); // «Madaniy er» va «Madaniy yer» bitta joy
    const byName = new Map(rows.map((r) => [short(r.name) + r.sub, r]));
    for (const m of MAHALLAS) {
      const at = coordOf(m, extra);
      const sub = districtName(m.d);
      const same = byName.get(short(m.n) + sub);
      if (same) { same.mfy = m.id; continue; }
      const d = DISTRICTS.find((x) => x.id === m.d);
      rows.push({ key: 'm' + m.id, mfy: m.id, name: m.n, sub, at, near: d?.lat != null ? { lat: d.lat, lng: d.lng! } : null });
    }
    return rows;
  }, [extra]);
  const list = useMemo(() => {
    const nq = norm(q);
    const dist = (r: Row) => (r.at && from ? meters(from, r.at) : 9e9);
    if (nq.length < 2) return all.filter((r) => r.at).sort((a, b) => dist(a) - dist(b)).slice(0, 25);
    return all.filter((r) => norm(r.name).includes(nq) || norm(r.sub).startsWith(nq))
      .sort((a, b) => Number(norm(b.name).startsWith(nq)) - Number(norm(a.name).startsWith(nq)) || dist(a) - dist(b)).slice(0, 60);
  }, [q, all, from]);

  const row = 'flex w-full items-center gap-3 border-b border-hair py-3 text-left active:bg-brand-soft';
  const item = (key: string, icon: string, name: string, sub: string, onClick: () => void, right = '') => (
    <button key={key} onClick={onClick} className={row}>
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name={icon} size={20} /></span>
      <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[16px] font-bold">{name}</span><span className="truncate text-[13px] text-ink-3">{sub}</span></span>
      {right && <span className="flex-none text-[13px] font-semibold text-ink-3">{right}</span>}
    </button>
  );
  return (
    <Overlay title={title} onClose={onClose}>
      <label className="sticky top-0 z-10 flex h-[52px] items-center gap-2.5 rounded-[14px] border-2 border-brand bg-white px-3.5">
        <Icon name="search" size={20} className="flex-none text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qishloq yoki mahalla nomi" autoComplete="off" className="min-w-0 flex-1 bg-transparent text-base font-semibold !outline-none" />
        {q && <button aria-label="Tozalash" onClick={() => setQ('')} className="flex h-10 w-10 items-center justify-center text-ink-3"><Icon name="close" size={18} /></button>}
      </label>
      {!q && (
        <div className="mt-1">
          {item('map', 'map', 'Xaritadan belgilash', 'Xaritani surib, joyni aniq ko‘rsatasiz', () => onMap(null))}
          {gps && item('gps', 'locate', 'Turgan joyim', describe(gps), () => onPick('gps'))}
          {home && item('home', 'home', 'Uyim', home.label, () => onPick(home))}
          {item('stop', 'pin', stop.label, /bekat/i.test(stop.label) ? 'Shahardagi Damas bekati' : 'Shahar markazi', () => onPick(stop))}
          {recent.map((r, i) => item('r' + i, 'clock', r.label, 'Oldin borgansiz', () => onPick(r)))}
        </div>
      )}
      {!q && <h2 className="mt-4 text-sm font-extrabold text-ink-3">Yaqin joylar</h2>}
      {list.map((r) => item(r.key, 'pin', r.name, r.at ? r.sub : `${r.sub}. Xaritada belgilaysiz`, () => (r.at ? onPick({ ...r.at, mfy: r.mfy, label: `${r.name}, ${r.sub}` }) : onMap(r.near, `${r.name}, ${r.sub}`)), r.at && from ? fmtKm(meters(from, r.at)) : ''))}
      {q && !list.length && (
        <div className="py-8 text-center">
          <p className="text-[15px] text-ink-2">«{q}» topilmadi. Joyni xaritadan belgilang.</p>
          <button onClick={() => onMap(null)} className="mt-3 h-12 rounded-xl bg-brand px-6 font-extrabold text-ink">Xaritadan belgilash</button>
        </div>
      )}
    </Overlay>
  );
}
