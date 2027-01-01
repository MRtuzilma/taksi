// ADMIN: YO'L BELGILARI VA YO'L CHIZISH. Ikkalasi bitta ro'yxatda (rod/<id>) saqlanadi.
// Saqlangach hamma telefonda marshrutlar qaytadan hisoblanadi, belgilar haydovchi xaritasida ko'rinadi.
import { useEffect, useMemo, useState } from 'react';
import { fmtKm, fmtMin, meters, route, type RouteResult } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { describe } from '../live/mahallas';
import { crossOf, loadGraph, roadAt } from '../live/offlineRouter';
import { SPEEDS, signSvg, signsOf, turnSide, type SignName } from '../live/signs';
import type { LatLng, RoadFix } from '../live/types';
import { onPath, pathLength } from '../live/walk';
import { LiveMap, type Mark, type NetLine } from './LiveMap';
import { Icon, Overlay } from './ui';

/** n — belgi rasmi yoki belgicha nomi. turn — chorraha uchun (ikki marta bosiladi), point — bitta joy, qolgani ko'cha bo'ylab chiziladi */
interface Tool { id: string; t: string; n: string; kind: RoadFix['kind'] | 'test'; how?: 'point' | 'turn' | 'cross' | 'free'; hint: string; put?: Partial<RoadFix>; flip?: boolean; time?: boolean }
const ON = 'Ko‘chaning boshini, keyin oxirini bosing.', POINT = 'Belgi turadigan joyni bosing.';
const way = (dirs: string, t: string): Tool => ({ id: 'm' + dirs, t, n: 'm' + dirs, kind: 'must', how: 'cross', put: { dirs }, hint: 'Belgi turgan ko‘chani, keyin chorrahaning o‘rtasini bosing. Faqat shu ko‘chadan kelganlarga tegishli.' });
const info = (s: string, t: string): Tool => ({ id: s, t, n: s, kind: 'info', how: 'point', put: { s }, hint: POINT });
const GROUPS: { t: string; l: Tool[] }[] = [
  { t: 'Taqiq', l: [
    { id: 'noback', t: 'Qayrilish taqiqlangan', n: 'back', kind: 'noback', how: 'point', hint: 'Orqaga qayrilish mumkin bo‘lmagan joyni bosing.' },
    { id: 'noturn', t: 'Burilish taqiqlangan', n: 'left', kind: 'noturn', how: 'turn', hint: 'Chorrahaga kelayotgan ko‘chani, keyin burilib bo‘lmaydigan ko‘chani bosing. Ikkalasini ham chorrahaga yaqin bosing.' },
    { id: 'noin', t: 'Kirish taqiqlangan', n: 'in', kind: 'one', flip: true, hint: 'Belgi turgan joyni, keyin kirib bo‘lmaydigan ko‘chaning narigi uchini bosing.' },
    { id: 'ban', t: 'Harakat taqiqlangan', n: 'ban', kind: 'ban', hint: ON },
    { id: 'speed', t: 'Tezlik cheklovi', n: 'v40', kind: 'speed', hint: 'Cheklov boshlanadigan joyni, keyin tugaydigan joyni bosing.' },
    info('nostop', 'To‘xtash taqiqlangan'), info('nopass', 'Quvib o‘tish taqiqlangan')] },
  { t: 'Yo‘nalish', l: [way('s', 'Faqat to‘g‘riga'), way('l', 'Faqat chapga'), way('r', 'Faqat o‘ngga'), way('sl', 'To‘g‘riga yoki chapga'), way('sr', 'To‘g‘riga yoki o‘ngga'), way('lr', 'Chapga yoki o‘ngga'),
    { id: 'one', t: 'Bir tomonlama yo‘l', n: 'one', kind: 'one', hint: 'Ko‘chaning boshini, keyin oxirini bosing: mashinalar shu tomonga yuradi.' }, info('round', 'Aylanma harakat')] },
  { t: 'Vaqtincha', l: [
    { id: 'closed', t: 'Yo‘l yopiq', n: 'closed', kind: 'ban', put: { closed: true }, time: true, hint: 'Yopiq yo‘lning boshini, keyin oxirini bosing. Uzun yo‘lda oraliq joylarni ham ketma-ket bossa bo‘ladi.' },
    { id: 'works', t: 'Yo‘l ta’miri', n: 'works', kind: 'works', time: true, hint: 'Ta’mir boshlangan joyni, keyin tugagan joyni bosing.' }] },
  { t: 'Ogohlantirish', l: [info('stop', 'STOP'), info('give', 'Yo‘l bering'), info('main', 'Asosiy yo‘l'), info('kids', 'Maktab, bolalar'), info('bump', 'Notekis yo‘l'), info('rail', 'Temir yo‘l kesishmasi'), info('curve', 'Xavfli burilish'), info('slip', 'Sirpanchiq yo‘l')] },
];
const SIGNS = GROUPS.flatMap((g) => g.l);
const ROADS: Tool[] = [
  { id: 'use', t: 'Shu yo‘ldan yursin', n: 'route', kind: 'use', hint: 'Mashina yurishi kerak bo‘lgan ko‘chaning boshini, keyin oxirini bosing.' },
  { id: 'add', t: 'Yangi yo‘l', n: 'plus', kind: 'add', how: 'free', hint: 'Xaritada yo‘q yo‘lni chizing: ko‘chadan boshlab, yo‘l bo‘ylab ketma-ket bosing.' },
  { id: 'mud', t: 'Tuproq yo‘l', n: 'weather', kind: 'mud', hint: 'Yomg‘irda loy bo‘ladigan ko‘chaning boshini, keyin oxirini bosing.' },
  { id: 'test', t: 'Tekshirish', n: 'search', kind: 'test', hint: 'Ikki joyni bosing: mashina qaysi yo‘ldan yurishi ko‘rinadi.' },
];
/** Hali hech narsa tanlanmagan: xaritadagi belgi bosilsa, u ochiladi */
const NONE: Tool = { id: '', t: '', n: '', kind: 'test', hint: '' };
const ROAD_KINDS = ['use', 'add', 'mud'], RED = '#D4574E';
const COLOR: Record<RoadFix['kind'], string> = { use: '#12CDBB', ban: RED, add: '#4A6BC8', noback: RED, noturn: RED, mud: '#8A5A2B', one: '#2F6BD8', speed: '#C98A1B', must: '#2F6BD8', works: '#E08A00', info: RED };
const SIDE = { left: 'Chapga burilish taqiqlangan', right: 'O‘ngga burilish taqiqlangan', fwd: 'To‘g‘riga yurish taqiqlangan', back: 'Qayrilish taqiqlangan' };
const HOURS: [number, string][] = [[1, '1 soat'], [2, '2 soat'], [3, '3 soat'], [6, '6 soat'], [12, '12 soat'], [24, '1 kun'], [72, '3 kun'], [0, 'O‘zim olguncha']];
const clock = (t: number) => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
/** Saqlangan belgining nomi */
const nameOf = (r: RoadFix) => r.kind === 'noturn' ? SIDE[turnSide(r.pts)] : (r.kind === 'must' ? SIGNS.find((x) => x.kind === 'must' && x.put?.dirs === r.dirs) : r.kind === 'info' ? SIGNS.find((x) => x.put?.s === r.s) : r.kind === 'ban' ? SIGNS.find((x) => x.kind === 'ban' && !!x.put?.closed === !!r.closed) : r.kind === 'one' ? SIGNS.find((x) => x.id === 'one') : [...SIGNS, ...ROADS].find((x) => x.kind === r.kind))?.t ?? '';

export function RoadEditor({ say, signs = false }: { say: (t: string) => void; /** yo'l belgilari; bo'lmasa — yo'l chizish */ signs?: boolean }) {
  const live = useLive(), { cfg } = live;
  const all = cfg.roads, list = useMemo(() => (all ?? []).filter((r) => ROAD_KINDS.includes(r.kind) !== signs), [all, signs]);
  const [picked, setTool] = useState<Tool | null>(null), [sheet, setSheet] = useState<'pick' | 'list' | null>(null), [go, setGo] = useState<(LatLng & { key: number }) | null>(null);
  const tool = picked ?? NONE;
  const [taps, setTaps] = useState<LatLng[]>([]), [pts, setPts] = useState<LatLng[]>([]); // ko'cha bo'ylab chizilgan yo'l
  const [test, setTest] = useState<RouteResult | null>(null), [sel, setSel] = useState<string | null>(null);
  const [kmh, setKmh] = useState(40), [hours, setHours] = useState(2);
  const [err, setErr] = useState<string | null>(null);
  const how = tool.how, need = how === 'point' ? 1 : 2;
  const chosen = list.find((r) => r.id === sel) ?? null;
  // Bosilgan nuqtalar orasidagi yo'l
  useEffect(() => {
    let off = false;
    setTest(null);
    if (how === 'point') { setPts(taps); return; }
    if (taps.length < 2) { setPts([]); return; }
    if (how === 'free') { setPts(taps); return; }
    Promise.all(taps.slice(1).map((p, i) => route(taps[i], p, undefined, tool.kind === 'test' ? undefined : how === 'turn' || tool.kind === 'use' ? { plain: true } : { draw: true }))).then(async (l) => {
      const p = l.flatMap((x) => x.points), g = how === 'cross' ? await loadGraph() : null;
      if (off) return;
      if (tool.kind === 'test') return setTest({ points: p, meters: l.reduce((a, x) => a + x.meters, 0), seconds: l.reduce((a, x) => a + x.seconds, 0), byRoad: true });
      // Burilish taqiqi faqat bitta chorraha uchun: yo'l aylanib ketgan bo'lsa, noto'g'ri bosilgan
      if (how === 'turn' && (pathLength(p) > 400 || p.length < 3)) { setPts([]); return setErr('Bu yerda to‘g‘ridan burilish topilmadi: taqiq allaqachon bor yoki joylar chorrahadan uzoq. «Orqaga» bosib, chorrahaga yaqinroq bosing.'); }
      if (g && crossOf(g, p) < 0) { setPts([]); return setErr('Ikkinchi bosilgan joy chorraha emas. «Orqaga» bosib, chorrahaning o‘rtasini bosing.'); }
      if (how === 'cross' && pathLength(p) < 18) { setPts([]); return setErr('Birinchi joy chorrahaga juda yaqin. «Orqaga» bosib, sal uzoqroqdan boshlang.'); }
      setPts(p);
    });
    return () => { off = true; };
  }, [taps, tool, cfg.roads]); // eslint-disable-line react-hooks/exhaustive-deps
  const reset = (x: Tool | null = picked) => { setSheet(null); setTool(x); setTaps([]); setPts([]); setErr(null); setSel(null); };
  async function tap(raw: LatLng, px: number) {
    setErr(null);
    if (!picked) { // belgi tanlangan bo'lsa, yonidagi eskisi xalaqit bermaydi
      const hit = list.map((r) => ({ r, m: r.pts.length > 1 ? onPath(r.pts, raw).m : meters(r.pts[0], raw) })).sort((a, b) => a.m - b.m)[0];
      if (hit && hit.m < Math.min(px * 0.6, 60)) { setSel(hit.r.id); return; }
    }
    setSel(null);
    if (!picked) return setSheet('pick');
    const near = await roadAt(raw, how === 'free' ? Math.min(35, Math.max(10, px * 0.7)) : Math.max(60, px));
    if (!near && how !== 'free') return setErr('Bu yerda ko‘cha yo‘q. Ko‘chaning ustini bosing.');
    const p = near ?? { lat: Math.round(raw.lat * 1e5) / 1e5, lng: Math.round(raw.lng * 1e5) / 1e5 };
    setTaps((l) => (how === 'point' ? [p] : (tool.kind === 'test' || how === 'turn' || how === 'cross') && l.length === 2 ? [p] : l.length && meters(l[l.length - 1], p) < 3 ? l : [...l, p]));
  }
  const made = (id: string): RoadFix => ({ id, kind: tool.kind as RoadFix['kind'], ...tool.put, ...(tool.kind === 'speed' ? { kmh } : {}), ...(tool.time && hours ? { till: Date.now() + hours * 3600_000 } : {}), pts: (tool.flip ? [...pts].reverse() : pts).map((p) => ({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) })) });
  async function save() {
    if (tool.kind === 'test' || pts.length < need) return;
    if (how === 'free') {
      const ends = await Promise.all([pts[0], pts[pts.length - 1]].map((p) => roadAt(p, 40)));
      if (!ends[0] && !ends[1]) return setErr('Yangi yo‘lning hech bo‘lmasa bitta uchi ko‘chaga tegib tursin.');
    }
    const r = made(newId('r'));
    live.saveRoad(r); reset();
    say(!signs ? 'Saqlandi. Marshrutlar hamma telefonda shunga qarab o‘zgaradi.' : r.till ? `Qo‘yildi. ${clock(r.till)} da o‘zi olinadi.` : r.kind === 'info' ? 'Belgi qo‘yildi. Haydovchilar xaritasida ko‘rinadi.' : 'Belgi qo‘yildi. Haydovchilar xaritasida ko‘rinadi, marshrutlar shunga qarab o‘zgaradi.');
  }
  const draft = useMemo<RoadFix[]>(() => (!signs || tool.kind === 'test' || pts.length < (how === 'turn' ? 3 : need) ? [] : [made('yangi')]), [signs, tool, pts, kmh]); // eslint-disable-line react-hooks/exhaustive-deps
  const net = useMemo<NetLine[]>(() => [...list.filter((r) => r.pts.length > 1).map((r) => ({ id: r.id, pts: r.pts, color: COLOR[r.kind], dim: !!sel && r.id !== sel })), ...(pts.length > 1 && tool.kind !== 'test' ? [{ id: 'yangi', pts, color: tool.flip ? RED : COLOR[tool.kind as RoadFix['kind']] }] : [])], [list, pts, tool, sel]);
  const marks = useMemo<Mark[]>(() => [...signsOf([...list, ...draft]).map((x, i) => ({ id: `b${x.id}${i}`, lat: x.lat, lng: x.lng, kind: 'sign' as const, label: x.rot == null ? x.n : `${x.n}|${x.rot}` })), ...(how === 'point' && draft.length ? [] : taps.map((p, i) => ({ id: 't' + i, lat: p.lat, lng: p.lng, kind: tool.kind === 'test' ? (i ? 'drop' as const : 'pickup' as const) : 'road' as const })))], [taps, tool, list, draft]); // eslint-disable-line react-hooks/exhaustive-deps
  const btn = 'h-12 rounded-xl px-3 text-[15px] font-extrabold', pill = (on: boolean) => `h-11 min-w-11 flex-none rounded-xl px-3 text-[15px] font-extrabold ${on ? 'bg-brand text-ink' : 'bg-soft'}`;
  const art = (n: string) => <span className="flex-none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: signSvg(n as SignName) }} />;
  const hint = err ?? (test ? `Mashina shu yo‘ldan yuradi: ${fmtKm(test.meters)}, ${fmtMin(test.seconds)}`
    : pts.length >= need ? (how === 'turn' ? `${SIDE[turnSide(pts)]}: qizil chiziq bo‘yicha yurilmaydi. To‘g‘ri bo‘lsa, saqlang.` : how === 'cross' ? `Shu ko‘chadan kelganlar chorrahadan: ${tool.t.toLowerCase()}. To‘g‘ri bo‘lsa, saqlang.` : how === 'point' ? 'Joy to‘g‘ri bo‘lsa, saqlang.'
      : tool.flip ? 'Mashina qizil chiziq bo‘ylab kirmaydi, qarshi tomondan chiqa oladi. To‘g‘ri bo‘lsa, saqlang.' : tool.id === 'one' ? 'Mashinalar o‘q ko‘rsatgan tomonga yuradi. To‘g‘ri bo‘lsa, saqlang.' : `${fmtKm(pathLength(pts))}. To‘g‘ri bo‘lsa, saqlang. Davom etsa, yana bosing.`)
    : taps.length ? (how === 'turn' ? 'Endi burilib bo‘lmaydigan ko‘chani bosing.' : how === 'cross' ? 'Endi chorrahaning o‘rtasini bosing.' : 'Endi oxirini bosing.') : tool.hint);
  const iconOf = (x: Tool) => signs ? art(x.n) : <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name={x.n} size={20} /></span>;
  /** Hamma belgi turlari: telefonda alohida oynada, kompyuterda chapda doim ochiq */
  const palette = <div className="flex flex-col gap-4">{(signs ? GROUPS : [{ t: '', l: ROADS }]).map((g) => <section key={g.t} className="flex flex-col gap-2">
    {g.t && <h3 className="text-[15px] font-extrabold text-ink-2">{g.t}</h3>}
    <div className="grid grid-cols-1 gap-1.5 min-[360px]:grid-cols-2 lg:grid-cols-1">{g.l.map((x) => <button key={x.id} aria-pressed={picked?.id === x.id} onClick={() => reset(x)} className={`flex min-h-[54px] items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-[15px] font-bold leading-tight ${picked?.id === x.id ? 'bg-brand-soft shadow-[inset_0_0_0_2px_#12CDBB]' : 'bg-soft'}`}>{iconOf(x)}<span className="min-w-0">{x.t}</span></button>)}</div>
  </section>)}</div>;
  const open = (r: RoadFix) => { const p = r.pts[Math.floor(r.pts.length / 2)]; reset(null); setSel(r.id); setGo({ lat: p.lat, lng: p.lng, key: Date.now() }); };
  const placed = !list.length ? <p className="rounded-xl bg-soft px-3.5 py-3 text-[15px] text-ink-2">Hali hech narsa qo‘yilmagan.</p> : <div>{[...list].sort((a, b) => (b.v ?? 0) - (a.v ?? 0)).map((r) => <button key={r.id} onClick={() => open(r)} className="flex min-h-[60px] w-full items-center gap-3 border-b border-hair py-2 text-left last:border-0">{signs ? art(signsOf([r])[0]?.n ?? 'ban') : <span className="h-2.5 w-[34px] flex-none rounded-full" style={{ background: COLOR[r.kind] }} />}<span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{nameOf(r)}{r.kmh ? `, ${r.kmh} km/soat` : ''}</b><span className="block truncate text-[13px] text-ink-2">{describe(r.pts[0])}{r.till ? `. ${clock(r.till)} gacha` : ''}</span></span><Icon name="next" size={17} className="flex-none text-ink-3" /></button>)}</div>;
  const word = signs ? 'belgi' : 'chiziq';
  return (
    <div className="absolute inset-0 flex">
      <aside className="hidden w-[300px] flex-none flex-col gap-5 overflow-y-auto border-r border-line bg-white p-4 lg:flex"><h2 className="text-lg font-extrabold">{signs ? 'Qaysi belgi qo‘yiladi?' : 'Nima qilamiz?'}</h2>{palette}<section className="flex flex-col gap-1 border-t border-line pt-4"><h3 className="text-[15px] font-extrabold text-ink-2">Qo‘yilganlari: {list.length}</h3>{placed}</section></aside>
      <div className="map-tap relative min-h-0 min-w-0 flex-1">
        <LiveMap marks={marks} net={net} route={test?.points ?? null} centerOn={go ? { lat: go.lat, lng: go.lng, key: go.key, zoom: 16.5, force: go.key } : { lat: 41.5525, lng: 60.6317, key: 'boshi', zoom: 14 }} onMapClick={tap} topPad={picked || chosen ? 170 : 80} />
        <div className={`absolute left-3 right-3 top-3 z-[500] mx-auto flex max-w-[560px] flex-col gap-2.5 rounded-2xl bg-white p-3 shadow-xl ${!picked && !chosen ? 'lg:hidden' : ''}`}>
          {chosen ? <>
            <div className="flex items-center gap-2.5">{signs && art(signsOf([chosen])[0]?.n ?? 'ban')}<span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{nameOf(chosen)}{chosen.kmh ? `: ${chosen.kmh} km/soat` : ''}</b><span className="block text-sm text-ink-2">{[chosen.pts.length > 1 && chosen.kind !== 'must' && chosen.kind !== 'noturn' ? fmtKm(pathLength(chosen.pts)) : '', chosen.till ? `${clock(chosen.till)} gacha` : ''].filter(Boolean).join(', ')}</span></span><button aria-label="Yopish" onClick={() => setSel(null)} className="-mr-1 flex h-11 w-11 flex-none items-center justify-center text-ink-3"><Icon name="close" size={20} /></button></div>
            <div className="flex gap-2">{chosen.till && <button onClick={() => { live.saveRoad({ ...chosen, till: chosen.till! + 3600_000 }); say('Yana 1 soatga uzaytirildi.'); }} className={`${btn} flex-1 bg-soft`}>Yana 1 soat</button>}<button onClick={() => { live.dropRoad(chosen.id); setSel(null); say('O‘chirildi. Marshrutlar avvalgidek hisoblanadi.'); }} className={`${btn} flex-1 border-[1.5px] border-line text-red-700`}>O‘chirish</button></div>
          </> : !picked ? <div className="flex gap-2"><button onClick={() => setSheet('pick')} className={`${btn} flex flex-[1.4] items-center justify-center gap-2 bg-brand text-ink`}><Icon name="plus" size={20} />{signs ? 'Belgi qo‘yish' : 'Yo‘l chizish'}</button><button onClick={() => setSheet('list')} className={`${btn} flex-1 bg-soft`}>Ro‘yxat ({list.length})</button></div> : <>
            <div className="flex items-center gap-2.5">{signs ? art(tool.kind === 'speed' ? `v${kmh}` : how === 'turn' && draft.length ? turnSide(draft[0].pts) : tool.n) : iconOf(tool)}<span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{tool.t}</b></span><button aria-label="Tugatish" onClick={() => reset(null)} className="-mr-1 flex h-11 w-11 flex-none items-center justify-center text-ink-3"><Icon name="close" size={20} /></button></div>
            {tool.kind === 'speed' && <div role="radiogroup" aria-label="Tezlik, km/soat" className="flex flex-none gap-1.5 overflow-x-auto">{SPEEDS.map((v) => <button key={v} role="radio" aria-checked={kmh === v} onClick={() => setKmh(v)} className={pill(kmh === v)}>{v}</button>)}</div>}
            {tool.time && <div role="radiogroup" aria-label="Qancha vaqtga" className="flex flex-none gap-1.5 overflow-x-auto">{HOURS.map(([h, t]) => <button key={h} role="radio" aria-checked={hours === h} onClick={() => setHours(h)} className={pill(hours === h)}>{t}</button>)}</div>}
            <p role="status" className={`text-[15px] leading-snug ${err ? 'font-bold text-red-700' : 'text-ink-2'}`}>{hint}</p>
            {taps.length > 0 && <div className="flex flex-none gap-2"><button onClick={() => { setErr(null); setTaps(taps.slice(0, -1)); }} className={`${btn} flex-1 border-[1.5px] border-line`}>Orqaga</button>{tool.kind === 'test' ? <button onClick={() => reset()} className={`${btn} flex-1 bg-brand-soft text-brand-ink`}>Tozalash</button> : <button disabled={pts.length < need || !live.ready} onClick={save} className={`${btn} flex-[1.6] bg-brand text-ink disabled:bg-hair disabled:text-ink-2`}>Saqlash</button>}</div>}
          </>}
        </div>
      </div>
      {sheet && <div className="absolute inset-0 z-[950] lg:hidden"><Overlay title={sheet === 'list' ? `Qo‘yilgan ${word}lar: ${list.length}` : signs ? 'Qaysi belgi qo‘yiladi?' : 'Nima qilamiz?'} onClose={() => setSheet(null)}>{sheet === 'list' ? placed : palette}</Overlay></div>}
    </div>
  );
}
