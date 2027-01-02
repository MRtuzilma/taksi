// QAYERGA? — joyni ro'yxatdan, uy manzilidan, oxirgi joylardan yoki xaritadan tanlash.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { findAddress, loadBook, noBreak, popular, withSpots, type Book, type Found, type Street } from '../live/address';
import { fmtKm, meters } from '../live/geo';
import { DISTRICTS, MAHALLAS, coordOf, describe, districtAt, districtName, norm } from '../live/mahallas';
import { PLACES, inUrganch } from '../live/places';
import type { LatLng, Place, Spot } from '../live/types';
import { Icon, Overlay } from './ui';

/** «Urganch shahri» yoki tuman nomi */
const areaOf = (p: LatLng) => districtAt(p)?.n ?? 'Xorazm viloyati';
const bare = (n: string) => norm(n).replace(/ (mfy|qfy|shfy)$/, '');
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
  /** Butun mashina: mahalla emas, ko'cha, uy raqami va tashkilot qidiriladi */
  addr?: boolean;
  /** «O'zim ko'rsatib boraman»: manzil aytilmaydi */
  onGuide?: () => void;
  /** Xaritada yo'q, ilovaga qo'shilgan joylar */
  spots?: Spot[];
  /** Topilmagan joyni yo'lovchi xaritada ko'rsatadi, nomi adminga taklif bo'lib boradi */
  onNew?: (name: string) => void;
}

export function PlaceSearch({ title, from, gps, home, recent, stop, extra, onPick, onMap, onClose, addr = false, onGuide, spots, onNew }: Props) {
  const [q, setQ] = useState(''), box = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => { box.current?.focus({ preventScroll: true }); }, []); // kursor qo'yiladi, klaviatura chiqadi
  const [base, setBook] = useState<Book | null | undefined>(undefined), book = useMemo(() => base && withSpots(base, spots ?? []), [base, spots]), [street, setStreet] = useState<Street | null>(null);
  useEffect(() => { let off = false; if (addr) loadBook().then((b) => !off && setBook(b)); return () => { off = true; }; }, [addr]);
  const found = useMemo<Found[]>(() => (!addr || !book ? [] : q.trim().length < 2 ? popular(book, from, areaOf) : findAddress(book, q, from, areaOf)), [addr, book, q, from]);
  const all = useMemo<Row[]>(() => {
    const rows: Row[] = PLACES.filter((p) => p.kind !== 'city' && !inUrganch(p)).map((p) => ({ key: 'p' + p.name + p.lat, name: p.name, sub: districtAt(p)?.n ?? 'Xorazm viloyati', at: p, near: null }));
    const short = (n: string) => norm(n).replace(/ (mfy|qfy|shfy)$/, '').replace(/\byer\b/, 'er'); // «Madaniy er» va «Madaniy yer» bitta joy
    const byName = new Map(rows.map((r) => [short(r.name) + r.sub, r]));
    for (const m of MAHALLAS) {
      if (m.o) continue;
      const at = coordOf(m, extra);
      const sub = districtName(m.d);
      const same = byName.get(short(m.n) + sub);
      if (same && (!at || !same.at || meters(at, same.at) < 3000)) { same.mfy = m.id; continue; }
      const d = DISTRICTS.find((x) => x.id === m.d);
      rows.push({ key: 'm' + m.id, mfy: m.id, name: m.n, sub, at, near: d?.lat != null ? { lat: d.lat, lng: d.lng! } : null });
    }
    return rows;
  }, [extra]);
  const list = useMemo(() => {
    const nq = norm(q);
    const dist = (r: Row) => (r.at && from ? meters(from, r.at) : 9e9);
    // Manzil qidiruvi: nomi aynan mos qishloq yoki mahalla tepada, qolgani oxirida. «Nurobod mahallasi», «Xonqa tuman markazi» ham topiladi
    if (addr) {
      const w = nq.replace(/\b(mahallasi|mahalla|mfy|tumani|tuman|markazi|markaz|qishlogi|qishloq)\b/g, '').replace(/\s+/g, ' ').trim();
      return w.length < 3 ? [] : all.filter((r) => bare(r.name).startsWith(w)).sort((a, b) => Number(bare(b.name) === w) - Number(bare(a.name) === w) || Number(a.key[0] === 'm') - Number(b.key[0] === 'm') || dist(a) - dist(b)).slice(0, 5);
    }
    if (nq.length < 2) return all.filter((r) => r.at).sort((a, b) => dist(a) - dist(b)).slice(0, 25);
    return all.filter((r) => norm(r.name).includes(nq) || norm(r.sub).startsWith(nq))
      .sort((a, b) => Number(norm(b.name).startsWith(nq)) - Number(norm(a.name).startsWith(nq)) || dist(a) - dist(b)).slice(0, 60);
  }, [q, all, from, addr]);

  const nw = norm(q).replace(/\b(mahallasi|mahalla|mfy|tumani|tuman|markazi|markaz|qishlogi|qishloq)\b/g, '').replace(/\s+/g, ' ').trim(), top = addr ? list.filter((r) => bare(r.name) === nw).slice(0, 3) : [], low = list.filter((r) => !top.includes(r));
  const row = 'flex w-full items-center gap-3 border-b border-hair py-3 text-left active:bg-brand-soft';
  const item = (key: string, icon: string, name: string, sub: string, onClick: () => void, right = '') => (
    <button key={key} onClick={onClick} className={row}>
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name={icon} size={20} /></span>
      <span className="flex min-w-0 flex-1 flex-col"><span className="line-clamp-2 text-[16px] font-bold leading-tight">{noBreak(name)}</span><span className="truncate text-[13px] text-ink-3">{sub}</span></span>
      {right && <span className="flex-none text-[13px] font-semibold text-ink-3">{right}</span>}
    </button>
  );
  return (
    <Overlay title={title} onClose={onClose}>
      <div className="sticky top-0 z-10 flex gap-2 bg-white">
      <label className="flex h-[52px] min-w-0 flex-1 items-center gap-2.5 rounded-[14px] border-2 border-brand bg-white px-3.5">
        <Icon name="search" size={20} className="flex-none text-ink-3" />
        <input ref={box} enterKeyHint="search" value={q} onChange={(e) => { setQ(e.target.value); setStreet(null); }} placeholder={addr ? 'Ko‘cha va uy raqami' : 'Qishloq yoki mahalla nomi'} autoComplete="off" className="min-w-0 flex-1 bg-transparent text-base font-semibold !outline-none" />
        {q && <button aria-label="Tozalash" onClick={() => { setQ(''); setStreet(null); }} className="flex h-10 w-10 items-center justify-center text-ink-3"><Icon name="close" size={18} /></button>}
      </label>
      <button onClick={() => onMap(null)} aria-label="Xaritadan belgilash" className="flex h-[52px] w-[60px] flex-none flex-col items-center justify-center gap-0.5 rounded-[14px] bg-brand-soft text-[12px] font-extrabold leading-none text-brand-ink"><Icon name="map" size={22} />Xarita</button>
      </div>
      {!q && (
        <div className="mt-1">
          {onGuide && item('guide', 'route', 'O‘zim ko‘rsatib boraman', 'Haqi safar oxirida, yurgan masofaga qarab', onGuide)}
          {gps && item('gps', 'locate', 'Turgan joyim', describe(gps), () => onPick('gps'))}
          {home && item('home', 'home', 'Uyim', home.label, () => onPick(home))}
          {item('stop', 'pin', stop.label, /bekat/i.test(stop.label) ? 'Shahardagi Damas bekati' : 'Shahar markazi', () => onPick(stop))}
          {recent.map((r, i) => item('r' + i, 'clock', r.label, 'Oldin borgansiz', () => onPick(r)))}
        </div>
      )}
      {addr && !q && <p className="mt-3 text-[14px] text-ink-2">Masalan: Pahlavon Mahmud 10. Shifoxona, bozor yoki do‘kon nomini yozsangiz ham bo‘ladi.</p>}
      {!q && (!addr || found.length > 0) && <h2 className="mt-4 text-sm font-extrabold text-ink-3">Yaqin joylar</h2>}
      {addr && q.trim().length > 1 && book === undefined && <p className="py-6 text-center text-[15px] text-ink-2">Manzillar ochilmoqda…</p>}
      {addr && street && (
        <div className="mt-3">
          <p className="text-base font-extrabold">{street.n}</p>
          <p className="text-[14px] text-ink-3">{areaOf(street.at)}. Uy raqamini bosing.</p>
          <div className="mt-2 flex max-h-[46vh] flex-wrap gap-2 overflow-y-auto">
            {street.h.map((h, i) => <button key={i} onClick={() => onPick({ ...h.at, label: `${street.n} ${h.no}-uy, ${areaOf(h.at)}` })} className="h-11 min-w-12 rounded-xl border-[1.5px] border-line px-3 text-[15px] font-extrabold active:bg-brand-soft">{h.no}</button>)}
          </div>
          <button onClick={() => onMap(street.at, street.n)} className="mt-3 h-12 w-full rounded-xl2 border-[1.5px] border-line text-[15px] font-extrabold">Uyni xaritada ko‘rsatish</button>
        </div>
      )}
      {!street && top.map((r) => item(r.key, 'pin', r.name, r.at ? r.sub : `${r.sub}. Xaritada belgilaysiz`, () => (r.at ? onPick({ ...r.at, mfy: r.mfy, label: `${r.name}, ${r.sub}` }) : onMap(r.near, `${r.name}, ${r.sub}`)), r.at && from ? fmtKm(meters(from, r.at)) : ''))}
      {addr && !street && found.map((f) => item(f.id, f.kind === 'uy' ? 'home' : f.kind === 'kocha' ? 'route' : 'pin', f.name, f.sub, () => {
        if (!f.rough) return onPick({ ...f.at, label: f.kind === 'uy' ? `${f.name.replace(', ', ' ')}, ${areaOf(f.at)}` : f.name });
        const s = book!.streets[Number(f.id.slice(1))];
        if (f.id[0] === 's' && s.h.length) { setStreet(s); return; }
        onMap(f.at, f.name);
      }, from ? fmtKm(meters(from, f.at)) : ''))}
      {!street && low.map((r) => item(r.key, 'pin', r.name, r.at ? r.sub : `${r.sub}. Xaritada belgilaysiz`, () => (r.at ? onPick({ ...r.at, mfy: r.mfy, label: `${r.name}, ${r.sub}` }) : onMap(r.near, `${r.name}, ${r.sub}`)), r.at && from ? fmtKm(meters(from, r.at)) : ''))}
      {addr && onNew && !street && book !== undefined && norm(q).length >= 3 && !/\d\s*$/.test(q) && item('new', 'plus', `«${q.trim()}»ni xaritada ko‘rsatish`, 'Joyini bir marta ko‘rsatasiz, admin tekshirib ro‘yxatga qo‘shadi', () => onNew(q.trim()))}
      {q && !list.length && !found.length && !street && (!addr || (q.trim().length > 1 && book !== undefined)) && (
        <div className="py-8 text-center">
          <p className="text-[15px] text-ink-2">«{q}» topilmadi. {addr ? 'Boshqacha yozib ko‘ring yoki yuqoridagi tugma bilan xaritada ko‘rsating.' : 'Joyni xaritadan belgilang.'}</p>
          {!(addr && onNew) && <button onClick={() => onMap(null)} className="mt-3 h-12 rounded-xl bg-brand px-6 font-extrabold text-ink">Xaritadan belgilash</button>}
        </div>
      )}
    </Overlay>
  );
}
