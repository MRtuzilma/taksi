// ADMIN: AVTOMOBIL YO'LLARI. Xaritada yo'q yo'l chiziladi, "shu yo'ldan yursin" yoki "bu yo'ldan yurmasin" deb belgilanadi.
// Saqlangach hamma telefonda marshrutlar qaytadan hisoblanadi. «Tekshirish» bilan ikki joy orasidagi yo'lni ko'rsa bo'ladi.
import { useEffect, useMemo, useState } from 'react';
import { fmtKm, fmtMin, meters, route, type RouteResult } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { lineColor, linePath } from '../live/lines';
import { roadAt } from '../live/offlineRouter';
import { SPEEDS, signSvg, signsOf, turnSide, type SignName } from '../live/signs';
import { Icon } from './ui';
import type { LatLng, RoadFix } from '../live/types';
import { onPath, pathLength } from '../live/walk';
import { LiveMap, type Mark, type NetLine } from './LiveMap';

type Mode = RoadFix['kind'] | 'noin' | 'test';
const ROADS: [Mode, string, string][] = [['use', 'Shu yo‘ldan yursin', 'route'], ['add', 'Yangi yo‘l', 'plus'], ['mud', 'Tuproq yo‘l', 'weather'], ['test', 'Tekshirish', 'search']];
const SIGNS: [Mode, string, SignName][] = [['noback', 'Qayrilish taqiqlangan', 'back'], ['noturn', 'Burilish taqiqlangan', 'left'], ['noin', 'Kirish taqiqlangan', 'in'], ['ban', 'Harakat taqiqlangan', 'ban'], ['one', 'Bir tomonlama yo‘l', 'one'], ['speed', 'Tezlik cheklovi', 'v40']];
const SIGN_KINDS = ['noback', 'noturn', 'ban', 'one', 'speed'];
const RED = '#D4574E', COLOR: Record<RoadFix['kind'], string> = { use: '#12CDBB', ban: RED, add: '#4A6BC8', noback: RED, noturn: RED, mud: '#8A5A2B', one: '#2F6BD8', speed: '#C98A1B' };
const NAME: Record<RoadFix['kind'], string> = { use: 'Shu yo‘ldan yuriladi', ban: 'Harakat taqiqlangan: mashina yurmaydi', add: 'Admin qo‘shgan yo‘l', noback: 'Qayrilish taqiqlangan', noturn: 'Burilish taqiqlangan', mud: 'Tuproq yo‘l: yomg‘irdan keyin chetlab o‘tiladi', one: 'Bir tomonlama yo‘l', speed: 'Tezlik cheklovi' };
const SIDE = { left: 'Chapga burilish taqiqlangan', right: 'O‘ngga burilish taqiqlangan', fwd: 'To‘g‘riga yurish taqiqlangan', back: 'Qayrilish taqiqlangan' };
const HINT: Record<Mode, string> = {
  use: 'Mashina yurishi kerak bo‘lgan ko‘chaning boshini, keyin oxirini bosing.',
  ban: 'Yopiq ko‘chaning boshini, keyin oxirini bosing.',
  noturn: 'Chorrahaga kelayotgan ko‘chani, keyin burilib bo‘lmaydigan ko‘chani bosing. Ikkalasini ham chorrahaga yaqin bosing.',
  noin: 'Belgi turgan joyni, keyin kirib bo‘lmaydigan ko‘chaning narigi uchini bosing.',
  one: 'Ko‘chaning boshini, keyin oxirini bosing: mashinalar shu tomonga yuradi.',
  speed: 'Cheklov boshlanadigan joyni, keyin tugaydigan joyni bosing.',
  mud: 'Yomg‘irda loy bo‘ladigan ko‘chaning boshini, keyin oxirini bosing.',
  noback: 'Orqaga qayrilish mumkin bo‘lmagan joyni bosing.',
  add: 'Xaritada yo‘q yo‘lni chizing: ko‘chadan boshlab, yo‘l bo‘ylab ketma-ket bosing.',
  test: 'Ikki joyni bosing: mashina qaysi yo‘ldan yurishi ko‘rinadi.',
};

/** `signs` — yo'l belgilari, bo'lmasa — yo'l chizish. Ikkalasi bitta ro'yxatda (rod/<id>) saqlanadi */
export function RoadEditor({ say, signs = false }: { say: (t: string) => void; signs?: boolean }) {
  const live = useLive(), { cfg } = live;
  const all = cfg.roads, list = useMemo(() => (all ?? []).filter((r) => SIGN_KINDS.includes(r.kind) === signs), [all, signs]);
  const [mode, setMode] = useState<Mode>(signs ? 'noback' : 'use');
  const [taps, setTaps] = useState<LatLng[]>([]);
  const [pts, setPts] = useState<LatLng[]>([]); // ko'cha bo'ylab chizilgan yo'l
  const [test, setTest] = useState<RouteResult | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [still, setStill] = useState(false); // birinchi bosishdan keyin xarita o'zi siljimaydi
  const [kmh, setKmh] = useState(40), [wide, setWide] = useState(true); // tanlagichdan keyin belgilar yig'iladi: xarita ochiq qoladi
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
    Promise.all(taps.slice(1).map((p, i) => route(taps[i], p, undefined, mode === 'test' ? undefined : mode === 'noturn' || mode === 'use' ? { plain: true } : { draw: true }))).then((l) => {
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
  const reset = (m: Mode = mode) => { setMode(m); setTaps([]); setPts([]); setErr(null); setSel(null); setWide(false); };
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
    live.saveRoad({ id: newId('r'), kind: mode === 'noin' ? 'one' : mode, ...(mode === 'speed' ? { kmh } : {}), pts: (mode === 'noin' ? [...pts].reverse() : pts).map((p) => ({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) })) });
    reset();
    say(signs ? 'Belgi qo‘yildi. Haydovchilar xaritasida ko‘rinadi, marshrutlar shunga qarab o‘zgaradi.' : 'Saqlandi. Marshrutlar hamma telefonda shunga qarab o‘zgaradi.');
  }
  const net = useMemo<NetLine[]>(() => [...lines, ...list.filter((r) => r.pts.length > 1).map((r) => ({ id: r.id, pts: r.pts, color: COLOR[r.kind], dim: !!sel && r.id !== sel })), ...(pts.length > 1 && mode !== 'test' ? [{ id: 'yangi', pts, color: mode === 'noin' ? RED : COLOR[mode] }] : [])], [lines, list, pts, mode, sel]);
  const draft = useMemo<RoadFix[]>(() => (!signs || mode === 'test' || pts.length < (mode === 'noback' ? 1 : mode === 'noturn' ? 3 : 2) ? [] : [{ id: 'yangi', kind: mode === 'noin' ? 'one' : mode, pts: mode === 'noin' ? [...pts].reverse() : pts, kmh }]), [signs, mode, pts, kmh]);
  const marks = useMemo<Mark[]>(() => [...signsOf([...list, ...draft]).map((x, i) => ({ id: `b${x.id}${i}`, lat: x.lat, lng: x.lng, kind: 'sign' as const, label: x.rot == null ? x.n : `${x.n}|${x.rot}` })), ...(mode === 'noback' && draft.length ? [] : taps.map((p, i) => ({ id: 't' + i, lat: p.lat, lng: p.lng, kind: mode === 'test' ? (i ? 'drop' as const : 'pickup' as const) : 'road' as const })))], [taps, mode, list, draft]);
  const btn = 'h-12 rounded-xl px-3 text-[15px] font-extrabold';
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="map-tap relative min-h-0 flex-1">
        <LiveMap marks={marks} net={net} route={test?.points ?? null} fitKey={lines.length && !still ? 'yo' : null} fitPts={lines.flatMap((l) => l.pts)} onMapClick={tap} topPad={wide ? (signs ? 270 : 200) : 180} />
        <div className="absolute left-3 right-3 top-3 z-[500] mx-auto flex max-w-[680px] flex-col gap-2.5 rounded-2xl bg-white p-3 shadow-xl">
          {(wide || mode === 'test') && !taps.length && !chosen ? <div role="radiogroup" aria-label={signs ? 'Qaysi belgi' : 'Yo‘l bilan nima qilinadi'} className={signs ? 'grid grid-cols-3 gap-1.5 sm:grid-cols-6' : 'grid grid-cols-2 gap-1.5 sm:grid-cols-4'}>
            {signs ? SIGNS.map(([k, t, n]) => <button key={k} role="radio" aria-checked={mode === k} onClick={() => reset(k)} className={`flex min-h-[84px] flex-col items-center justify-start gap-1 rounded-xl px-1 pb-1.5 pt-2 text-[13px] font-bold leading-tight ${mode === k ? 'bg-brand-soft shadow-[inset_0_0_0_2px_#12CDBB]' : 'bg-soft'}`}><span aria-hidden="true" dangerouslySetInnerHTML={{ __html: signSvg(n) }} />{t}</button>)
              : ROADS.map(([k, t, ic]) => <button key={k} role="radio" aria-checked={mode === k} onClick={() => reset(k)} className={`flex min-h-12 items-center gap-2 rounded-xl px-3 text-left text-sm font-extrabold leading-tight ${mode === k ? 'bg-brand-soft shadow-[inset_0_0_0_2px_#12CDBB]' : 'bg-soft'}`}><Icon name={ic} size={19} className="flex-none text-brand-ink" />{t}</button>)}
          </div> : !chosen && <div className="flex items-center gap-2.5">{signs ? <span className="flex-none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: signSvg(mode === 'speed' ? `v${kmh}` : mode === 'noturn' && draft.length ? turnSide(draft[0].pts) : SIGNS.find(([k]) => k === mode)![2]) }} /> : <Icon name={ROADS.find(([k]) => k === mode)![2]} size={24} className="flex-none text-brand-ink" />}<b className="min-w-0 flex-1 text-base leading-tight">{[...SIGNS, ...ROADS].find(([k]) => k === mode)![1]}</b><button onClick={() => { reset(); setWide(true); }} className="h-11 flex-none rounded-xl bg-soft px-3.5 text-sm font-extrabold">{signs ? 'Boshqa belgi' : 'Boshqa ish'}</button></div>}
          {mode === 'speed' && !chosen && !wide && <div role="radiogroup" aria-label="Tezlik, km/soat" className="flex gap-1.5 overflow-x-auto">{SPEEDS.map((v) => <button key={v} role="radio" aria-checked={kmh === v} onClick={() => setKmh(v)} className={`h-11 min-w-11 flex-none rounded-xl px-2 text-[15px] font-extrabold ${kmh === v ? 'bg-brand text-ink' : 'bg-soft'}`}>{v}</button>)}</div>}
          <p role="status" className={`text-[15px] font-bold leading-snug ${err ? 'text-red-700' : ''}`}>{err ?? (chosen ? `${chosen.kind === 'noturn' ? SIDE[turnSide(chosen.pts)] : NAME[chosen.kind]}${chosen.kmh ? `: ${chosen.kmh} km/soat` : ''}${chosen.pts.length > 1 ? `, ${fmtKm(pathLength(chosen.pts))}` : ''}` : test ? `Mashina shu yo‘ldan yuradi: ${fmtKm(test.meters)}, ${fmtMin(test.seconds)}` : mode === 'noturn' && pts.length > 2 ? `${SIDE[turnSide(pts)]}: qizil chiziq bo‘yicha yurilmaydi. To‘g‘ri bo‘lsa, saqlang.` : mode === 'noin' && pts.length > 1 ? 'Mashina qizil chiziq bo‘ylab kirmaydi, qarshi tomondan chiqa oladi. To‘g‘ri bo‘lsa, saqlang.' : mode === 'one' && pts.length > 1 ? 'Mashinalar o‘q ko‘rsatgan tomonga yuradi. To‘g‘ri bo‘lsa, saqlang.' : pts.length > 1 ? `${fmtKm(pathLength(pts))}. To‘g‘ri bo‘lsa, saqlang. Davom etsa, yana bosing.` : taps.length ? (mode === 'noback' ? 'Joy to‘g‘ri bo‘lsa, saqlang.' : mode === 'noturn' ? 'Endi burilib bo‘lmaydigan ko‘chani bosing.' : 'Endi oxirini bosing.') : HINT[mode])}</p>
          {chosen ? <div className="flex gap-2"><button onClick={() => setSel(null)} className={`${btn} flex-1 border-[1.5px] border-line`}>Yopish</button><button onClick={() => { live.dropRoad(chosen.id); setSel(null); say('O‘chirildi. Marshrutlar avvalgidek hisoblanadi.'); }} className={`${btn} flex-1 bg-red-700 text-white`}>O‘chirish</button></div>
            : taps.length ? <div className="flex gap-2"><button onClick={() => setTaps(taps.slice(0, -1))} className={`${btn} flex-1 border-[1.5px] border-line`}>Orqaga</button>{mode === 'test' ? <button onClick={() => reset()} className={`${btn} flex-1 bg-brand-soft text-brand-ink`}>Tozalash</button> : <button disabled={pts.length < (mode === 'noback' ? 1 : 2) || !live.ready} onClick={save} className={`${btn} flex-[1.6] bg-brand text-ink disabled:bg-hair disabled:text-ink-2`}>Saqlash</button>}</div>
            : mode !== 'test' && list.length > 0 && <p className="text-sm text-ink-2">{list.length} ta {signs ? 'belgi' : 'chiziq'} bor. O‘chirish uchun ustini bosing.</p>}
        </div>
      </div>
    </div>
  );
}
