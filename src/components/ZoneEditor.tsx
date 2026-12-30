// ADMIN: SHAHAR CHEGARASI. Shahar ko'p nuqta bilan aylantirib chiziladi. Yo'lovchi va haydovchiga ko'rinmaydi:
// faqat yo'lovchida «Shaharga» yoki «Mahallaga» o'zi tanlanishiga ishlaydi.
import { useEffect, useMemo, useState } from 'react';
import { newId, useLive } from '../live/LiveStore';
import { lineColor, linePath } from '../live/lines';
import { describe, districtAt } from '../live/mahallas';
import { inUrganch } from '../live/places';
import type { LatLng, Zone } from '../live/types';
import { crosses, insertAt, inside, nearPt, zoneOf } from '../live/zone';
import { LiveMap, type Mark, type NetLine } from './LiveMap';
import { ConfirmButton } from './ui';

const BLUE = '#2F6BFF';
const mid = (l: LatLng[]): LatLng => ({ lat: l.reduce((a, p) => a + p.lat, 0) / l.length, lng: l.reduce((a, p) => a + p.lng, 0) / l.length });
const nameOf = (l: LatLng[]) => { const p = mid(l); return inUrganch(p) ? 'Urganch' : (districtAt(p)?.n ?? describe(p)).replace(/ (tumani|shahri)$/, ''); };

export function ZoneEditor({ say }: { say: (t: string) => void }) {
  const live = useLive(), { cfg } = live, zones = cfg.zones ?? [];
  const [id, setId] = useState<string | null>(null); // tahrirlanayotgan tayyor chegara
  const [pts, setPts] = useState<LatLng[]>([]);
  const [past, setPast] = useState<LatLng[][]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [net, setNet] = useState<NetLine[]>([]);
  useEffect(() => {
    let off = false;
    Promise.all(cfg.lines.map(async (l) => ({ id: l.id, pts: (await linePath(l)).points, color: lineColor(l), no: l.no, dim: true }))).then((n) => !off && setNet(n));
    return () => { off = true; };
  }, [cfg.lines]);
  // Ochilganda shahar bekati ustida turadi
  const at = useMemo(() => { const c = cfg.lines[0]?.city; return c ? { lat: c.lat, lng: c.lng, zoom: 11.4, key: 'zona' } : null; }, [cfg.lines[0]?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const put = (n: LatLng[]) => { setPast((h) => [...h.slice(-60), pts]); setPts(n); };
  const close = () => { setId(null); setPts([]); setPast([]); setSel(null); };
  const open = (z: Zone) => { setId(z.id); setPts(z.pts); setPast([]); setSel(null); };
  function tap(raw: LatLng, px: number) {
    const p = { lat: Math.round(raw.lat * 1e5) / 1e5, lng: Math.round(raw.lng * 1e5) / 1e5 };
    if (!pts.length) { const z = zoneOf(zones, p); if (z) return open(z); }
    if (sel != null) { put(pts.map((x, i) => (i === sel ? p : x))); return setSel(null); }
    const k = nearPt(pts, p, px);
    if (k >= 0) return setSel(k);
    // Yangi chizishda nuqtalar ketma-ket, tayyorini tuzatishda eng yaqin tomoniga qo'shiladi
    put(id ? insertAt(pts, p) : [...pts, p]);
  }
  const bad = pts.length > 3 && crosses(pts), works = pts.length > 2 ? cfg.lines.filter((l) => inside(pts, l.city)).length : 0;
  function save() {
    const z: Zone = { id: id ?? newId('z'), n: nameOf(pts), pts };
    live.patchConfig({ zones: [...zones.filter((x) => x.id !== z.id), z] }); say(`${z.n} chegarasi saqlandi.`); close();
  }
  const marks = useMemo<Mark[]>(() => pts.map((p, i) => ({ id: 'z' + i, ...p, kind: i === sel ? 'pickup' : 'road', label: `${i + 1}-nuqta`, onClick: () => setSel((s) => (s === i ? null : i)) })), [pts, sel]);
  const ring = (l: LatLng[]) => (l.length > 2 ? [...l, l[0]] : l);
  const all = [...net, ...zones.filter((z) => z.id !== id).map((z) => ({ id: z.id, pts: ring(z.pts), color: BLUE, dim: pts.length > 0 })), ...(pts.length > 1 ? [{ id: 'yangi', pts: ring(pts), color: bad ? '#D63A2C' : BLUE }] : [])];
  const text = sel != null ? `${sel + 1}-nuqta tanlandi. Yangi joyini bosing yoki o‘chiring.` : bad ? 'Chiziq o‘zini kesib o‘tgan. Nuqtani bosib, joyini to‘g‘rilang.'
    : !pts.length ? 'Shahar chetini aylanib, ketma-ket nuqta qo‘ying. Nuqta qancha ko‘p bo‘lsa, chegara shuncha aniq.' : pts.length < 3 ? 'Shahar cheti bo‘ylab davom eting. Kamida 3 ta nuqta kerak.'
    : `${pts.length} ta nuqta. ${works ? `Shu shaharga boradigan ${works} ta yo‘nalishga ishlaydi.` : 'Ichida shahar bekati yo‘q: bekat ham chegara ichida qolsin.'}`;
  const b = 'h-12 flex-1 rounded-xl border-[1.5px] border-line px-2 text-[15px] font-extrabold disabled:opacity-40';
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="map-tap relative min-h-0 flex-1">
        <LiveMap marks={marks} net={all} centerOn={at} onMapClick={tap} />
        <div className="absolute left-3 right-3 top-3 z-[500] mx-auto flex max-w-[620px] flex-col gap-2 rounded-2xl bg-white p-3 shadow-xl">
          <p role="status" className={`text-[15px] font-bold leading-snug ${bad || (pts.length > 2 && !works && sel == null) ? 'text-red-700' : ''}`}>{text}</p>
          {sel != null ? <div className="flex gap-2"><button onClick={() => setSel(null)} className={b}>Bekor qilish</button><button onClick={() => { put(pts.filter((_, i) => i !== sel)); setSel(null); }} className={`${b} text-red-700`}>Nuqtani o‘chirish</button></div>
            : pts.length ? <div className="flex gap-2"><button onClick={close} className={b}>Yopish</button><button disabled={!past.length} onClick={() => { setPts(past[past.length - 1]); setPast(past.slice(0, -1)); }} className={b}>Orqaga</button><button disabled={pts.length < 3 || bad || !works || !live.ready} onClick={save} className="h-12 flex-[1.4] rounded-xl bg-brand text-[15px] font-extrabold text-ink disabled:opacity-40">Saqlash</button></div>
            : zones.length ? <div className="flex flex-wrap gap-2">{zones.map((z) => <button key={z.id} onClick={() => open(z)} className="h-11 rounded-xl bg-soft px-4 text-sm font-extrabold">{z.n}: tuzatish</button>)}</div>
            : <p className="text-[13px] text-ink-2">Chegara faqat shu yerda, admin xaritasida ko‘rinadi. Chizilmaguncha shahar bekatidan 2,5 km hisoblanadi.</p>}
          {id && sel == null && <ConfirmButton confirmText="Ha, chegara o‘chirilsin" onConfirm={() => { live.patchConfig({ zones: zones.filter((z) => z.id !== id) }); say('Chegara o‘chirildi. Endi bekatdan 2,5 km hisoblanadi.'); close(); }} className="h-10 self-start text-sm font-extrabold text-red-700">Chegarani o‘chirish</ConfirmButton>}
        </div>
      </div>
    </div>
  );
}
