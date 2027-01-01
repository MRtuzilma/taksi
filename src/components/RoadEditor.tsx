// ADMIN: AVTOMOBIL YO'LLARI. Xaritada yo'q yo'l chiziladi, "shu yo'ldan yursin" yoki "bu yo'ldan yurmasin" deb belgilanadi.
// Saqlangach hamma telefonda marshrutlar qaytadan hisoblanadi. «Tekshirish» bilan ikki joy orasidagi yo'lni ko'rsa bo'ladi.
import { useEffect, useMemo, useState } from 'react';
import { fmtKm, fmtMin, meters, route, type RouteResult } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { lineColor, linePath } from '../live/lines';
import { roadAt, turnAt } from '../live/offlineRouter';
import type { LatLng, RoadFix } from '../live/types';
import { onPath, pathLength } from '../live/walk';
import { LiveMap, type Mark, type NetLine } from './LiveMap';

type Mode = RoadFix['kind'] | 'test';
const MODES: [Mode, string][] = [['use', 'Shu yo‘ldan yursin'], ['ban', 'Bu yo‘ldan yurmasin'], ['noturn', 'Bu tomonga burilmasin'], ['noback', 'Bu yerda qayrilmasin'], ['mud', 'Tuproq yo‘l'], ['add', 'Yangi yo‘l'], ['test', 'Tekshirish']];
const COLOR = { use: '#12CDBB', ban: '#D4574E', add: '#4A6BC8', noback: '#D4574E', noturn: '#D4574E', mud: '#8A5A2B' };
const NAME = { use: 'Shu yo‘ldan yuriladi', ban: 'Bu yo‘ldan yurilmaydi', add: 'Admin qo‘shgan yo‘l', noback: 'Bu yerda orqaga qayrilib bo‘lmaydi', noturn: 'Bu tomonga burilish taqiqlangan', mud: 'Tuproq yo‘l: yomg‘irdan keyin chetlab o‘tiladi' };
const HINT: Record<Mode, string> = {
  use: 'Mashina yurishi kerak bo‘lgan ko‘chaning boshini, keyin oxirini bosing.',
  ban: 'Mashina yurmasligi kerak bo‘lgan ko‘chaning boshini, keyin oxirini bosing.',
  noturn: 'Chorrahaga kelayotgan ko‘chani, keyin burilib bo‘lmaydigan ko‘chani bosing. Ikkalasini ham chorrahaga yaqin bosing.',
  mud: 'Yomg‘irda loy bo‘ladigan ko‘chaning boshini, keyin oxirini bosing.',
  noback: 'Orqaga qayrilish mumkin bo‘lmagan joyni bosing.',
  add: 'Xaritada yo‘q yo‘lni chizing: ko‘chadan boshlab, yo‘l bo‘ylab ketma-ket bosing.',
  test: 'Ikki joyni bosing: mashina qaysi yo‘ldan yurishi ko‘rinadi.',
};

export function RoadEditor({ say }: { say: (t: string) => void }) {
  const live = useLive(), { cfg } = live;
  const list = cfg.roads ?? [];
  const [mode, setMode] = useState<Mode>('use');
  const [taps, setTaps] = useState<LatLng[]>([]);
  const [pts, setPts] = useState<LatLng[]>([]); // ko'cha bo'ylab chizilgan yo'l
  const [test, setTest] = useState<RouteResult | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [still, setStill] = useState(false); // birinchi bosishdan keyin xarita o'zi siljimaydi
  const [err, setErr] = useState<string | null>(null);
  const [lines, setLines] = useState<NetLine[]>([]);
  useEffect(() => {
    let off = false;
    Promise.all(cfg.lines.map(async (l) => ({ id: l.id, pts: (await linePath(l)).points, color: lineColor(l), no: l.no, dim: true }))).then((n) => !off && setLines(n));
    return () => { off = true; };
  }, [cfg.lines]);
  const chosen = list.find((r) => r.id === sel) ?? null;
  // Bosilgan nuqtalar orasidagi yo'l
  useEffect(() => {
    let off = false;
    setTest(null);
    if (mode === 'noback') { setPts(taps); return; }
    if (taps.length < 2) { setPts([]); return; }
    if (mode === 'add') { setPts(taps); return; }
    Promise.all(taps.slice(1).map((p, i) => route(taps[i], p, undefined, mode === 'test' ? undefined : { plain: true }))).then((l) => {
      if (off) return;
      if (mode === 'test') setTest({ points: l.flatMap((x) => x.points), meters: l.reduce((a, x) => a + x.meters, 0), seconds: l.reduce((a, x) => a + x.seconds, 0), byRoad: true });
      else {
        const p = l.flatMap((x) => x.points);
        // Burilish taqiqi faqat bitta chorraha uchun: yo'l aylanib ketgan bo'lsa, noto'g'ri bosilgan
        if (mode === 'noturn' && (pathLength(p) > 400 || p.length < 3)) { setPts([]); setErr('Bu yerda to‘g‘ridan burilish topilmadi: taqiq allaqachon bor yoki joylar chorrahadan uzoq. «Orqaga» bosib, chorrahaga yaqinroq bosing.'); return; }
        setPts(p);
      }
    });
    return () => { off = true; };
  }, [taps, mode, cfg.roads]);
  const reset = (m: Mode = mode) => { setMode(m); setTaps([]); setPts([]); setErr(null); setSel(null); };
  async function tap(raw: LatLng, px: number) {
    setErr(null); setStill(true);
    if (!taps.length && mode !== 'test') {
      const hit = list.map((r) => ({ r, m: onPath(r.pts, raw).m })).sort((a, b) => a.m - b.m)[0];
      if (hit && (hit.r.pts.length > 1 ? hit.m : meters(hit.r.pts[0], raw)) < Math.min(px * 0.6, 60)) { setSel(hit.r.id); return; }
    }
    setSel(null);
    const near = await roadAt(raw, mode === 'add' ? Math.min(35, Math.max(10, px * 0.7)) : Math.max(60, px));
    if (!near && mode !== 'add') return setErr('Bu yerda ko‘cha yo‘q. Ko‘chaning ustini bosing.');
    const p = near ?? { lat: Math.round(raw.lat * 1e5) / 1e5, lng: Math.round(raw.lng * 1e5) / 1e5 };
    setTaps((l) => (mode === 'noback' ? [p] : (mode === 'test' || mode === 'noturn') && l.length === 2 ? [p] : l.length && meters(l[l.length - 1], p) < 3 ? l : [...l, p]));
  }
  async function save() {
    if (mode === 'test' || pts.length < (mode === 'noback' ? 1 : 2)) return;
    if (mode === 'add') {
      const ends = await Promise.all([pts[0], pts[pts.length - 1]].map((p) => roadAt(p, 40)));
      if (!ends[0] && !ends[1]) return setErr('Yangi yo‘lning hech bo‘lmasa bitta uchi ko‘chaga tegib tursin.');
    }
    live.saveRoad({ id: newId('r'), kind: mode, pts: pts.map((p) => ({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) })) });
    reset();
    say('Saqlandi. Marshrutlar hamma telefonda shunga qarab o‘zgaradi.');
  }
  const net = useMemo<NetLine[]>(() => [...lines, ...list.filter((r) => r.pts.length > 1).map((r) => ({ id: r.id, pts: r.pts, color: COLOR[r.kind], dim: !!sel && r.id !== sel })), ...(pts.length > 1 && mode !== 'test' ? [{ id: 'yangi', pts, color: COLOR[mode] }] : [])], [lines, list, pts, mode, sel]);
  const marks = useMemo<Mark[]>(() => [...[...list.filter((r) => r.kind === 'noturn').map((r) => ({ id: r.id, pts: r.pts })), ...(mode === 'noturn' && pts.length > 2 ? [{ id: 'nt', pts }] : [])].map(({ id, pts: l }) => { const v = l[turnAt(l)]; return { id, lat: v.lat, lng: v.lng, kind: 'noturn' as const }; }), ...list.filter((r) => r.kind === 'noback').map((r) => ({ id: r.id, lat: r.pts[0].lat, lng: r.pts[0].lng, kind: 'noback' as const })), ...taps.map((p, i) => ({ id: 't' + i, lat: p.lat, lng: p.lng, kind: mode === 'test' ? (i ? 'drop' as const : 'pickup' as const) : mode === 'noback' ? 'noback' as const : 'road' as const }))], [taps, mode, list, pts]);
  const btn = 'h-12 rounded-xl px-3 text-[15px] font-extrabold';
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="map-tap relative min-h-0 flex-1">
        <LiveMap marks={marks} net={net} route={test?.points ?? null} fitKey={lines.length && !still ? 'yo' : null} fitPts={lines.flatMap((l) => l.pts)} onMapClick={tap} topPad={190} />
        <div className="absolute left-3 right-3 top-3 z-[500] mx-auto flex max-w-[680px] flex-col gap-2.5 rounded-2xl bg-white p-3 shadow-xl">
          <div role="radiogroup" aria-label="Yo‘l bilan nima qilinadi" className="grid grid-cols-2 gap-1 rounded-2xl bg-soft p-1 sm:grid-cols-4">
            {MODES.map(([k, t]) => <button key={k} role="radio" aria-checked={mode === k} onClick={() => reset(k)} className={`min-h-11 rounded-xl px-2 text-sm font-extrabold leading-tight ${mode === k ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{t}</button>)}
          </div>
          <p role="status" className={`text-[15px] font-bold leading-snug ${err ? 'text-red-700' : ''}`}>{err ?? (chosen ? `${NAME[chosen.kind]}${chosen.pts.length > 1 ? `, ${fmtKm(pathLength(chosen.pts))}` : ''}` : test ? `Mashina shu yo‘ldan yuradi: ${fmtKm(test.meters)}, ${fmtMin(test.seconds)}` : mode === 'noturn' && pts.length > 1 ? 'Mashina qizil chiziq bo‘yicha burilmaydi. To‘g‘ri bo‘lsa, saqlang.' : pts.length > 1 ? `${fmtKm(pathLength(pts))}. To‘g‘ri bo‘lsa, saqlang. Davom etsa, yana bosing.` : taps.length ? (mode === 'noback' ? 'Joy to‘g‘ri bo‘lsa, saqlang.' : mode === 'noturn' ? 'Endi burilib bo‘lmaydigan ko‘chani bosing.' : 'Endi oxirini bosing.') : HINT[mode])}</p>
          {chosen ? <div className="flex gap-2"><button onClick={() => setSel(null)} className={`${btn} flex-1 border-[1.5px] border-line`}>Yopish</button><button onClick={() => { live.dropRoad(chosen.id); setSel(null); say('O‘chirildi. Marshrutlar avvalgidek hisoblanadi.'); }} className={`${btn} flex-1 bg-red-700 text-white`}>O‘chirish</button></div>
            : taps.length ? <div className="flex gap-2"><button onClick={() => setTaps(taps.slice(0, -1))} className={`${btn} flex-1 border-[1.5px] border-line`}>Orqaga</button>{mode === 'test' ? <button onClick={() => reset()} className={`${btn} flex-1 bg-brand-soft text-brand-ink`}>Tozalash</button> : <button disabled={pts.length < (mode === 'noback' ? 1 : 2) || !live.ready} onClick={save} className={`${btn} flex-[1.6] bg-brand text-ink disabled:bg-hair disabled:text-ink-2`}>Saqlash</button>}</div>
            : mode !== 'test' && list.length > 0 && <p className="text-sm text-ink-2">{list.length} ta belgi qo‘yilgan. O‘chirish uchun ustini bosing.</p>}
        </div>
      </div>
    </div>
  );
}
