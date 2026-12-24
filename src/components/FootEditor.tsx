// ADMIN: PIYODALAR YO'LAGI. Odamlar doim kesib o'tadigan joy (hovli orasi, dala cheti, ko'prikcha) xaritada bosib chiziladi.
// Yo'lovchining bekatgacha yo'li shu yo'laklardan ham o'tadi.
import { useEffect, useMemo, useState } from 'react';
import { fmtKm, meters } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { lineColor, linePath } from '../live/lines';
import type { FootPath, LatLng } from '../live/types';
import { onPath, pathLength, streetAt } from '../live/walk';
import { LiveMap, type Mark, type NetLine } from './LiveMap';

export function FootEditor({ onChange }: { onChange: (list: FootPath[], said: string) => void }) {
  const { cfg } = useLive();
  const list = cfg.foot ?? [];
  const [pts, setPts] = useState<LatLng[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [net, setNet] = useState<NetLine[]>([]);
  useEffect(() => {
    let off = false;
    Promise.all(cfg.lines.map(async (l) => ({ id: l.id, pts: (await linePath(l)).points, color: lineColor(l), no: l.no, dim: true }))).then((n) => !off && setNet(n));
    return () => { off = true; };
  }, [cfg.lines]);
  const chosen = list.find((f) => f.id === sel) ?? null;
  async function tap(raw: LatLng, px: number) {
    setErr(null);
    if (!pts.length) {
      const hit = list.map((f) => ({ f, m: onPath(f.pts, raw).m })).sort((a, b) => a.m - b.m)[0];
      if (hit && hit.m < Math.min(px * 0.6, 60)) { setSel(hit.f.id); return; }
    }
    setSel(null);
    const p = (await streetAt(raw, Math.min(40, Math.max(8, px * 0.7)))) ?? { lat: Math.round(raw.lat * 1e5) / 1e5, lng: Math.round(raw.lng * 1e5) / 1e5 };
    setPts((l) => (l.length && meters(l[l.length - 1], p) < 2 ? l : [...l, p]));
  }
  async function save() {
    // Uchlari yaqin ko'chaga ulanadi
    const a = await streetAt(pts[0], 25), b = await streetAt(pts[pts.length - 1], 25);
    if (!a || !b) return setErr(a || b ? 'Yo‘lakning ikkala uchi ham ko‘chaga yoki boshqa yo‘lakka tegib tursin.' : 'Yo‘lak ko‘chaga ulanmagan. Uchlarini ko‘cha ustidan boshlang.');
    onChange([...list, { id: newId('f'), pts: [a, ...pts.slice(1, -1), b] }], 'Yo‘lak saqlandi. Yo‘lovchilar endi shu yerdan ham yuradi.');
    setPts([]);
  }
  const marks = useMemo<Mark[]>(() => pts.map((p, i) => ({ id: 'f' + i, ...p, kind: 'road' })), [pts]);
  const walk = useMemo(() => (pts.length > 1 ? [pts] : chosen ? [chosen.pts] : null), [pts, chosen]);
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="map-tap relative min-h-0 flex-1">
        <LiveMap marks={marks} net={net} walk={walk} fitKey={net.length ? 'f' : null} onMapClick={tap} topPad={90} />
        <div className="absolute left-3 right-3 top-3 z-[500] mx-auto flex max-w-[620px] flex-col gap-2 rounded-2xl bg-white p-3 shadow-xl">
          <p role="status" className={`text-[15px] font-bold leading-snug ${err ? 'text-red-700' : ''}`}>{err ?? (chosen ? `Yo‘lak: ${fmtKm(pathLength(chosen.pts))}` : !pts.length ? 'Odamlar kesib o‘tadigan yo‘lakni chizing: xaritani kattalashtirib, ko‘chadan boshlab ketma-ket bosing.' : pts.length === 1 ? 'Endi yo‘lak bo‘ylab bosib boring, oxirini ko‘chaga yetkazing.' : `${fmtKm(pathLength(pts))}. Tugagan bo‘lsa, saqlang.`)}</p>
          <div className="flex gap-2">
            {chosen ? <>
              <button onClick={() => setSel(null)} className="h-12 flex-1 rounded-xl border-[1.5px] border-line text-[15px] font-extrabold">Yopish</button>
              <button onClick={() => { onChange(list.filter((f) => f.id !== chosen.id), 'Yo‘lak o‘chirildi.'); setSel(null); }} className="h-12 flex-1 rounded-xl bg-red-700 text-[15px] font-extrabold text-white">Yo‘lakni o‘chirish</button>
            </> : pts.length ? <>
              <button onClick={() => { setErr(null); setPts(pts.slice(0, -1)); }} className="h-12 flex-1 rounded-xl border-[1.5px] border-line text-[15px] font-extrabold">Orqaga</button>
              <button disabled={pts.length < 2} onClick={save} className="h-12 flex-[1.6] rounded-xl bg-brand text-[15px] font-extrabold text-white disabled:bg-[#E6ECF5] disabled:text-ink-2">Yo‘lakni saqlash</button>
            </> : <p className="text-sm text-ink-2">{list.length ? `${list.length} ta yo‘lak bor. O‘chirish uchun yo‘lakning ustini bosing.` : 'Hali yo‘lak chizilmagan.'}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
