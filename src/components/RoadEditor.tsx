// ADMIN: YO'L BELGILARI, SVETOFOR, KAMERA VA YO'L CHIZISH. Belgi va chiziqlar bitta ro'yxatda (rod/<id>), svetofor va kameralar cam/<id> da.
// Saqlangach hamma telefonda marshrutlar qaytadan hisoblanadi, belgilar haydovchi xaritasida ko'rinadi.
import { useEffect, useMemo, useState } from 'react';
import { fmtKm, fmtMin, meters, route, type RouteResult } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { describe } from '../live/mahallas';
import { LIGHTS, WALKS, allCams, allLights } from '../live/cams';
import { armsAt, loadGraph, roadAt, type Arm } from '../live/offlineRouter';
import { SPEEDS, signSvg, signsOf, turnSide, type SignName } from '../live/signs';
import type { Cam, LatLng, RoadFix } from '../live/types';
import { onPath, pathLength } from '../live/walk';
import { LiveMap, type Mark, type NetLine } from './LiveMap';
import { Icon, Note, Overlay } from './ui';

/** n — belgi rasmi yoki belgicha nomi. turn va cross — chorraha: bosilgach ko'chalari o'q bo'lib chiqadi, point — bitta joy, qolgani ko'cha bo'ylab chiziladi */
interface Tool { id: string; t: string; n: string; kind: RoadFix['kind'] | 'test'; how?: 'point' | 'turn' | 'cross' | 'free'; hint: string; put?: Partial<RoadFix>; flip?: boolean; time?: boolean; /** svetofor yoki kamera */ cam?: 'lamp' | 'zebra' | 'speed' | 'belt' }
const ON = 'Ko‘chaning boshini, keyin oxirini bosing.', POINT = 'Belgi turadigan joyni bosing.';
const way = (dirs: string, t: string): Tool => ({ id: 'm' + dirs, t, n: 'm' + dirs, kind: 'must', how: 'cross', put: { dirs }, hint: 'Chorrahaning o‘rtasini bosing.' });
const cam = (id: NonNullable<Tool['cam']>, t: string, n: string, hint: string): Tool => ({ id: 'c' + id, t, n, kind: 'test', how: 'point', cam: id, hint });
const info = (s: string, t: string): Tool => ({ id: s, t, n: s, kind: 'info', how: 'point', put: { s }, hint: POINT });
const GROUPS: { t: string; l: Tool[] }[] = [
  { t: 'Taqiq', l: [
    { id: 'noback', t: 'Qayrilish taqiqlangan', n: 'back', kind: 'noback', how: 'point', hint: 'Orqaga qayrilish mumkin bo‘lmagan joyni bosing.' },
    { id: 'noturn', t: 'Burilish taqiqlangan', n: 'left', kind: 'noturn', how: 'turn', hint: 'Chorrahaning o‘rtasini bosing.' },
    { id: 'noin', t: 'Kirish taqiqlangan', n: 'in', kind: 'one', flip: true, hint: 'Belgi turgan joyni, keyin kirib bo‘lmaydigan ko‘chaning narigi uchini bosing.' },
    { id: 'ban', t: 'Harakat taqiqlangan', n: 'ban', kind: 'ban', hint: ON },
    { id: 'cut', t: 'To‘siq, boshi berk', n: 'cut', kind: 'cut', how: 'point', hint: 'Yo‘l to‘silgan joyni bosing: mashina undan o‘tmaydi, ikki tomonidan yaqinlashsa bo‘ladi.' },
    { id: 'speed', t: 'Tezlik cheklovi', n: 'v40', kind: 'speed', hint: 'Cheklov boshlanadigan joyni, keyin tugaydigan joyni bosing.' },
    info('nostop', 'To‘xtash taqiqlangan'), info('nopass', 'Quvib o‘tish taqiqlangan')] },
  { t: 'Yo‘nalish', l: [way('s', 'Faqat to‘g‘riga'), way('l', 'Faqat chapga'), way('r', 'Faqat o‘ngga'), way('sl', 'To‘g‘riga yoki chapga'), way('sr', 'To‘g‘riga yoki o‘ngga'), way('lr', 'Chapga yoki o‘ngga'),
    { id: 'one', t: 'Bir tomonlama yo‘l', n: 'one', kind: 'one', hint: 'Ko‘chaning boshini, keyin oxirini bosing: mashinalar shu tomonga yuradi.' }, 
    { id: 'two', t: 'Ikki tomonlama yo‘l', n: 'two', kind: 'two', hint: 'Xaritada adashib bir tomonlama bo‘lib qolgan ko‘chaning boshini, keyin oxirini bosing.' },
    { id: 'uturn', t: 'Qayrilish joyi', n: 'uturn', kind: 'uturn', how: 'point', hint: 'Orqaga qayrilsa bo‘ladigan joyni bosing. Yo‘lning o‘rtasi ajratilgan bo‘lsa, ikkala tomoni ulanadi.' },
    { id: 'prior', t: 'Asosiy yo‘l', n: 'main', kind: 'prior', hint: 'Mashinalar ko‘proq yurishi kerak bo‘lgan yo‘lning boshini, keyin oxirini bosing.' },
    { id: 'living', t: 'Turar joy dahasi', n: 'living', kind: 'living', hint: 'Ichidan kesib o‘tilmaydigan ko‘chaning boshini, keyin oxirini bosing. Shu yerda turadiganlarga boriladi.' }, info('round', 'Aylanma harakat')] },
  { t: 'Svetofor va kamera', l: [cam('lamp', 'Svetofor', 'lamp', 'Svetofor turgan chorrahani bosing.'), cam('zebra', 'Piyodalar yo‘lagi', 'zebra', 'Piyodalar o‘tadigan joyni bosing.'), cam('speed', 'Tezlik kamerasi', 'speedcam', 'Kamera turgan joyni bosing.'), cam('belt', 'Kamar va telefon kamerasi', 'belt', 'Kamera turgan joyni bosing.')] },
  { t: 'Vaqtincha', l: [
    { id: 'closed', t: 'Yo‘l yopiq', n: 'closed', kind: 'ban', put: { closed: true }, time: true, hint: 'Yopiq yo‘lning boshini, keyin oxirini bosing. Uzun yo‘lda oraliq joylarni ham ketma-ket bossa bo‘ladi.' },
    { id: 'works', t: 'Yo‘l ta’miri', n: 'works', kind: 'works', time: true, hint: 'Ta’mir boshlangan joyni, keyin tugagan joyni bosing.' }] },
  { t: 'Ogohlantirish', l: [info('stop', 'STOP'), info('give', 'Yo‘l bering'), info('kids', 'Maktab, bolalar'), info('bump', 'Notekis yo‘l'), info('rail', 'Temir yo‘l kesishmasi'), info('curve', 'Xavfli burilish'), info('slip', 'Sirpanchiq yo‘l')] },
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
const COLOR: Record<RoadFix['kind'], string> = { use: '#12CDBB', ban: RED, add: '#4A6BC8', noback: RED, noturn: RED, mud: '#8A5A2B', one: '#2F6BD8', speed: '#C98A1B', must: '#2F6BD8', works: '#E08A00', info: RED, uturn: '#2F6BD8', cut: RED, two: '#2F6BD8', prior: '#E0A800', living: '#2F6BD8' };
const SIDE = { left: 'Chapga burilish taqiqlangan', right: 'O‘ngga burilish taqiqlangan', fwd: 'To‘g‘riga yurish taqiqlangan', back: 'Qayrilish taqiqlangan' };
const HOURS: [number, string][] = [[1, '1 soat'], [2, '2 soat'], [3, '3 soat'], [6, '6 soat'], [12, '12 soat'], [24, '1 kun'], [72, '3 kun'], [0, 'O‘zim olguncha']];
const clock = (t: number) => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
/** Saqlangan belgining nomi */
const nameOf = (r: RoadFix) => r.kind === 'noturn' ? SIDE[turnSide(r.pts)] : (r.kind === 'must' ? SIGNS.find((x) => x.kind === 'must' && x.put?.dirs === r.dirs) : r.kind === 'info' ? SIGNS.find((x) => x.put?.s === r.s) ?? (r.s === 'main' ? SIGNS.find((x) => x.id === 'prior') : undefined) : r.kind === 'ban' ? SIGNS.find((x) => x.kind === 'ban' && !!x.put?.closed === !!r.closed) : r.kind === 'one' ? SIGNS.find((x) => x.id === 'one') : [...SIGNS, ...ROADS].find((x) => x.kind === r.kind))?.t ?? '';

const CAM: Record<Cam['k'], string> = { lamp: 'Svetofor', light: 'Svetofor', zebra: 'Piyodalar yo‘lagi', zebracam: 'Piyodalar yo‘lagi', speed: 'Tezlik kamerasi', belt: 'Kamar va telefon kamerasi' };
/** Kamera darajasi: 0 — yo'q, 1 — oddiy, 2 — kamar va telefonni ham tekshiradi */
const levelOf = (c: Cam) => (c.k === 'lamp' || c.k === 'zebra' ? 0 : c.b || c.k === 'belt' ? 2 : 1);
const LEVELS: Record<'lamp' | 'zebra' | 'speed', [number, string][]> = { lamp: [[0, 'Yo‘q'], [1, 'Bor'], [2, 'Kamar va telefon ham']], zebra: [[0, 'Yo‘q'], [1, 'Bor'], [2, 'Kamar va telefon ham']], speed: [[1, 'Faqat tezlik'], [2, 'Kamar va telefon ham']] };
const base = (k: Cam['k']) => (k === 'light' ? 'lamp' : k === 'zebracam' ? 'zebra' : k);
const withLevel = (c: Cam, n: number): Cam => ({ ...c, k: base(c.k) === 'lamp' ? (n ? 'light' : 'lamp') : base(c.k) === 'zebra' ? (n ? 'zebracam' : 'zebra') : c.k, b: n === 2 || undefined, ts: Date.now() });
const LAMP = '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="2" y="2" width="30" height="30" rx="8" fill="#1F2A28"/><circle cx="17" cy="9" r="3.600" fill="#E5483B"/><circle cx="17" cy="17" r="3.600" fill="#F4B62B"/><circle cx="17" cy="25" r="3.600" fill="#2FB86A"/></svg>', SPEEDCAM = '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="2" y="2" width="30" height="30" rx="8" fill="#D63A2C"/><rect x="7.500" y="11.500" width="19" height="12.500" rx="3" fill="#fff"/><path d="M13 11.500l1.600-2.800h4.800l1.600 2.800z" fill="#fff"/><circle cx="17" cy="17.600" r="3.900" fill="#D63A2C"/><circle cx="17" cy="17.600" r="1.500" fill="#fff"/></svg>';
export function RoadEditor({ say, signs = false }: { say: (t: string) => void; /** yo'l belgilari; bo'lmasa — yo'l chizish */ signs?: boolean }) {
  const live = useLive(), { cfg } = live;
  const all = cfg.roads, list = useMemo(() => (all ?? []).filter((r) => ROAD_KINDS.includes(r.kind) !== signs), [all, signs]);
  const [picked, setTool] = useState<Tool | null>(null), [sheet, setSheet] = useState<'pick' | 'list' | null>(null), [go, setGo] = useState<(LatLng & { key: number; z?: number }) | null>(null);
  const tool = picked ?? NONE;
  const [taps, setTaps] = useState<LatLng[]>([]), [pts, setPts] = useState<LatLng[]>([]); // ko'cha bo'ylab chizilgan yo'l
  const [test, setTest] = useState<RouteResult | null>(null), [sel, setSel] = useState<string | null>(null);
  const [kmh, setKmh] = useState(40), [hours, setHours] = useState(2);
  const [err, setErr] = useState<string | null>(null);
  const [junc, setJunc] = useState<{ at: LatLng; arms: Arm[]; nodes: LatLng[] } | null>(null), [from, setFrom] = useState<number | null>(null), [to, setTo] = useState<number | null>(null); // chorraha belgilari
  const [level, setLevel] = useState(0), [spot, setSpot] = useState<Cam | null>(null), [walk, setWalk] = useState<Cam | null>(null); // kamera darajasi, tanlangan svetofor yoki kamera, ko'rib chiqilayotgan piyodalar yo'lagi
  const cams = useMemo(() => allCams(live.camsRaw), [live.camsRaw]), left = useMemo(() => WALKS.filter((c) => !live.camsRaw[c.id]), [live.camsRaw]);
  const arms = tool.how === 'turn' || tool.how === 'cross';
  const how = tool.how, need = how === 'point' ? 1 : 2;
  const chosen = list.find((r) => r.id === sel) ?? null;
  // Bosilgan nuqtalar orasidagi yo'l
  useEffect(() => {
    let off = false;
    setTest(null);
    if (how === 'point') { setPts(taps); return; }
    const crossNear = (a: LatLng) => junc!.nodes.reduce((x, y) => (meters(y, a) < meters(x, a) ? y : x));
    if (arms) { // kelayotgan ko'cha va taqiqlangan ko'cha o'qlardan tanlanadi
      const a = from == null ? null : junc?.arms[from]?.into, b = to == null ? null : junc?.arms[to]?.out;
      if (!junc || !a || (how === 'turn' && !b)) { setPts([]); return; }
      const end = how === 'turn' ? b! : crossNear(a);
      route(a, end, undefined, how === 'turn' ? { plain: true } : { draw: true }).then(async (x) => { const q = pathLength(x.points) > 260 ? await route(a, end, undefined, { draw: true }) : x; if (!off) setPts(q.points); });
      return () => { off = true; };
    }
    if (taps.length < 2) { setPts([]); return; }
    if (how === 'free') { setPts(taps); return; }
    Promise.all(taps.slice(1).map((p, i) => route(taps[i], p, undefined, tool.kind === 'test' ? undefined : tool.kind === 'use' ? { plain: true } : { draw: true }))).then((l) => {
      const p = l.flatMap((x) => x.points);
      if (off) return;
      if (tool.kind === 'test') return setTest({ points: p, meters: l.reduce((a, x) => a + x.meters, 0), seconds: l.reduce((a, x) => a + x.seconds, 0), byRoad: true });
      setPts(p);
    });
    return () => { off = true; };
  }, [taps, tool, cfg.roads, junc, from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  const reset = (x: Tool | null = picked) => { setSheet(null); setTool(x); setTaps([]); setJunc(null); setFrom(null); setTo(null); setSpot(null); setWalk(null); if (x?.id !== picked?.id) setLevel(x?.cam === 'speed' ? 1 : 0); setPts([]); setErr(null); setSel(null); };
  async function tap(raw: LatLng, px: number) {
    setErr(null);
    if (!picked) { // belgi tanlanmagan: bosilgan joydagi belgi, svetofor yoki kamera ochiladi
      const hit = list.map((r) => ({ r, m: r.pts.length > 1 ? onPath(r.pts, raw).m : meters(r.pts[0], raw) })).sort((a, b) => a.m - b.m)[0];
      const own = signs ? [...cams, ...allLights(cams).filter((l) => !cams.some((c) => c.k === 'light' && meters(c, l) < 30)).map((l): Cam => ({ id: '', k: 'lamp', lat: l.lat, lng: l.lng, ts: 0 }))].map((c) => ({ c: cams.find((x) => x.k === 'lamp' && c.id === '' && meters(x, c) < 2) ?? c, m: meters(c, raw) })).sort((a, b) => a.m - b.m)[0] : undefined;
      setSel(null); setSpot(null); setWalk(null);
      if (own && own.m < Math.max(px, 12) && !(hit && hit.m < own.m)) return setSpot(own.c);
      if (hit && hit.m < Math.min(px * 0.7, 60)) return setSel(hit.r.id);
      return setSheet('pick');
    }
    if (arms) {
      if (junc) {
        const key = from == null ? 'into' as const : 'out' as const, hit = junc.arms.map((a, i) => ({ i, m: a[key] ? meters(a[key]!, raw) : Infinity })).sort((a, b) => a.m - b.m)[0];
        if (hit && hit.m < Math.max(px * 1.5, 18) && !(key === 'out' && hit.i === from)) { if (from == null) return setFrom(hit.i); if (how === 'turn') return setTo(hit.i); return; }
        if (meters(junc.at, raw) < 90) return;
      }
      const g = await loadGraph(), x = g && armsAt(g, raw, Math.max(45, px * 1.3));
      if (!x) return setErr('Bu yerda chorraha topilmadi. Xaritani kattalashtirib, ko‘chalar kesishgan joyni bosing.');
      setJunc(x); setFrom(null); setTo(null); setGo({ lat: x.at.lat, lng: x.at.lng, key: Date.now(), z: 17.7 }); return;
    }
    const near = await roadAt(raw, how === 'free' ? Math.min(35, Math.max(10, px * 0.7)) : Math.max(60, px));
    if (!near && how !== 'free') return setErr('Bu yerda ko‘cha yo‘q. Ko‘chaning ustini bosing.');
    const p = near ?? { lat: Math.round(raw.lat * 1e5) / 1e5, lng: Math.round(raw.lng * 1e5) / 1e5 };
    setTaps((l) => (how === 'point' ? [p] : tool.kind === 'test' && l.length === 2 ? [p] : l.length && meters(l[l.length - 1], p) < 3 ? l : [...l, p]));
  }
  const made = (id: string): RoadFix => ({ id, kind: tool.kind as RoadFix['kind'], ...tool.put, ...(tool.kind === 'speed' ? { kmh } : {}), ...(tool.time && hours ? { till: Date.now() + hours * 3600_000 } : {}), pts: (tool.flip ? [...pts].reverse() : pts).map((p) => ({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) })) });
  /** Kamerasi bor-yo'qligi o'zgartiriladi. Xaritadagi svetofordan kamera olinsa, yozuv o'chadi, svetofor qoladi */
  function setCam(c: Cam, n: number) {
    const x = withLevel({ ...c, id: c.id || newId('c') }, n);
    if (x.k === 'lamp' && LIGHTS.some((l) => meters(l, c) < 50)) { if (c.id) live.dropCam(c); return { ...x, id: '' }; }
    live.saveCam(x); return x;
  }
  const nextWalk = (was: Cam | null) => { const l = left.filter((c) => c.id !== was?.id), p = was ?? { lat: 41.5525, lng: 60.6317 }, n = [...l].sort((a, b) => meters(a, p) - meters(b, p))[0] ?? null; setWalk(n); if (n) setGo({ lat: n.lat, lng: n.lng, key: Date.now(), z: 17 }); else if (was) say('Hammasi ko‘rib chiqildi.'); };
  async function save() {
    if (tool.cam && pts.length) {
      const k = tool.cam, c = withLevel({ id: newId('c'), k, lat: pts[0].lat, lng: pts[0].lng, ts: Date.now(), ...(k === 'speed' ? { v: kmh } : {}) }, k === 'belt' ? 0 : level);
      live.saveCam(k === 'belt' ? { ...c, b: undefined } : c); reset(); return say(`${tool.t} qo‘yildi${level && k !== 'belt' ? ', kamerasi belgilandi' : ''}.`);
    }
    if (tool.kind === 'test' || pts.length < need) return;
    if (how === 'free') {
      const ends = await Promise.all([pts[0], pts[pts.length - 1]].map((p) => roadAt(p, 40)));
      if (!ends[0] && !ends[1]) return setErr('Yangi yo‘lning hech bo‘lmasa bitta uchi ko‘chaga tegib tursin.');
    }
    const r = made(newId('r'));
    live.saveRoad(r); reset();
    say(!signs ? 'Saqlandi. Marshrutlar hamma telefonda shunga qarab o‘zgaradi.' : r.till ? `Qo‘yildi. ${clock(r.till)} da o‘zi olinadi.` : r.kind === 'info' ? 'Belgi qo‘yildi. Haydovchilar xaritasida ko‘rinadi.' : 'Belgi qo‘yildi. Haydovchilar xaritasida ko‘rinadi, marshrutlar shunga qarab o‘zgaradi.');
  }
  const draft = useMemo<RoadFix[]>(() => (!signs || tool.kind === 'test' || pts.length < (arms ? 2 : need) ? [] : [made('yangi')]), [signs, tool, pts, kmh, arms]); // eslint-disable-line react-hooks/exhaustive-deps
  const net = useMemo<NetLine[]>(() => [...list.filter((r) => r.pts.length > 1).map((r) => ({ id: r.id, pts: r.pts, color: COLOR[r.kind], dim: !!sel && r.id !== sel })), ...(pts.length > 1 && tool.kind !== 'test' ? [{ id: 'yangi', pts, color: tool.flip ? RED : COLOR[tool.kind as RoadFix['kind']] }] : [])], [list, pts, tool, sel]);
  const armMarks: Mark[] = !junc ? [] : junc.arms.flatMap((a, i): Mark[] => {
    const pick = from == null, p = pick || i === from ? a.into : how === 'turn' ? a.out : null; if (!p) return [];
    return [{ id: `arm${i}${pick || i === from ? 'i' : 'o'}`, lat: p.lat, lng: p.lng, kind: 'arm', label: `${pick || i === from ? a.dir + 180 : a.dir}|${i === from ? 'on' : pick ? 'blue' : 'red'}`, onClick: () => { if (pick) setFrom(i); else if (i !== from && how === 'turn') setTo(i); } }];
  }).filter((m) => to == null || m.id === `arm${from}i` || m.id === `arm${to}o`);
  const marks = useMemo<Mark[]>(() => [...armMarks, ...(spot || walk ? [{ id: 'tanlangan', lat: (spot ?? walk)!.lat, lng: (spot ?? walk)!.lng, kind: 'halt' as const }] : []), ...(tool.cam && pts.length ? [{ id: 'kam', lat: pts[0].lat, lng: pts[0].lng, kind: 'halt' as const }] : []), ...signsOf([...list, ...draft]).map((x, i) => ({ id: `b${x.id}${i}`, lat: x.lat, lng: x.lng, kind: 'sign' as const, label: x.rot == null ? x.n : `${x.n}|${x.rot}` })), ...(how === 'point' ? [] : taps.map((p, i) => ({ id: 't' + i, lat: p.lat, lng: p.lng, kind: tool.kind === 'test' ? (i ? 'drop' as const : 'pickup' as const) : 'road' as const })))], [taps, tool, list, draft, junc, from, to, spot, walk, pts]); // eslint-disable-line react-hooks/exhaustive-deps
  const btn = 'h-12 rounded-xl px-3 text-[15px] font-extrabold', pill = (on: boolean) => `h-11 min-w-11 flex-none rounded-xl px-3 text-[15px] font-extrabold ${on ? 'bg-brand text-ink' : 'bg-soft'}`;
  const art = (n: string) => <span className="flex-none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: n === 'lamp' ? LAMP : n === 'speedcam' ? SPEEDCAM : signSvg(n as SignName) }} />;
  const hint = err ?? (test ? `Mashina shu yo‘ldan yuradi: ${fmtKm(test.meters)}, ${fmtMin(test.seconds)}`
    : arms ? (!junc ? tool.hint : from == null ? 'Mashina qaysi ko‘chadan keladi? Ko‘k o‘qlardan birini bosing.' : how === 'turn' && to == null ? 'Qaysi tomonga burilib bo‘lmaydi? Qizil o‘qlardan birini bosing.' : how === 'turn' && pts.length ? `${SIDE[turnSide(pts)]}. To‘g‘ri bo‘lsa, saqlang.` : `Shu ko‘chadan kelganlar: ${tool.t.toLowerCase()}. To‘g‘ri bo‘lsa, saqlang.`)
    : pts.length >= need ? (tool.cam ? (tool.cam === 'belt' ? 'Joy to‘g‘ri bo‘lsa, saqlang.' : 'Kamerasi bor-yo‘qligini tanlab, saqlang.') : how === 'point' ? 'Joy to‘g‘ri bo‘lsa, saqlang.'
      : tool.flip ? 'Mashina qizil chiziq bo‘ylab kirmaydi, qarshi tomondan chiqa oladi. To‘g‘ri bo‘lsa, saqlang.' : tool.id === 'one' ? 'Mashinalar o‘q ko‘rsatgan tomonga yuradi. To‘g‘ri bo‘lsa, saqlang.' : `${fmtKm(pathLength(pts))}. To‘g‘ri bo‘lsa, saqlang. Davom etsa, yana bosing.`)
    : taps.length ? 'Endi oxirini bosing.' : tool.hint);
  /** Nechanchi qadam: odam qayerga kelganini biladi */
  const steps = tool.kind === 'test' && !tool.cam ? 0 : how === 'turn' ? 4 : how === 'cross' ? 3 : how === 'point' ? 2 : 3, step = arms ? (!junc ? 1 : from == null ? 2 : how === 'turn' && to == null ? 3 : steps) : pts.length >= need ? steps : taps.length + 1;
  const begun = taps.length > 0 || !!junc, undo = () => { setErr(null); if (arms) { if (to != null) setTo(null); else if (from != null) setFrom(null); else setJunc(null); } else setTaps(taps.slice(0, -1)); };
  const seg = (l: [number, string][], v: number | null, on: (n: number) => void) => <div role="radiogroup" aria-label="Kamera" className="flex gap-1 rounded-xl bg-soft p-1">{l.map(([n, t]) => <button key={n} role="radio" aria-checked={v === n} disabled={!live.ready} onClick={() => on(n)} className={`min-h-11 rounded-lg px-2 text-[14px] font-extrabold leading-tight ${n === 2 ? 'flex-[1.6]' : 'flex-1'} ${v === n ? 'bg-brand text-ink' : ''}`}>{t}</button>)}</div>;
  const camArt = (c: Cam) => art(base(c.k) === 'lamp' ? 'lamp' : c.k === 'speed' ? 'speedcam' : c.k);
  const iconOf = (x: Tool) => signs ? art(x.n) : <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name={x.n} size={20} /></span>;
  /** Hamma belgi turlari: telefonda alohida oynada, kompyuterda chapda doim ochiq */
  const palette = <div className="flex flex-col gap-4">{signs && <Note t="Belgi qanday qo‘yiladi?"><ol className="flex list-decimal flex-col gap-1.5 pl-5"><li>Ro‘yxatdan belgini tanlang. Xarita ochiladi, tepada nima qilish yozib turadi.</li><li><b>Bitta joy belgisi</b> (STOP, maktab, qayrilish): xaritada joyini bosing.</li><li><b>Chorraha belgisi</b> (burilish taqiqlangan, faqat to‘g‘riga): chorrahani bosing. Ko‘chalar o‘q bo‘lib chiqadi: avval mashina kelayotgan ko‘chani, keyin taqiqlangan tomonni bosing.</li><li><b>Ko‘cha belgisi</b> (yo‘l yopiq, tezlik, bir tomonlama): ko‘chaning boshini, keyin oxirini bosing.</li><li>«Saqlash»ni bosing. Xato qilsangiz, «Orqaga».</li></ol></Note>}{(signs ? GROUPS : [{ t: '', l: ROADS }]).map((g) => <section key={g.t} className="flex flex-col gap-2">
    {g.t && <h3 className="text-[15px] font-extrabold text-ink-2">{g.t}</h3>}
    <div className="grid grid-cols-1 gap-1.5 min-[360px]:grid-cols-2 lg:grid-cols-1">{g.l.map((x) => <button key={x.id} aria-pressed={picked?.id === x.id} onClick={() => reset(x)} className={`flex min-h-[54px] items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-[15px] font-bold leading-tight ${picked?.id === x.id ? 'bg-brand-soft shadow-[inset_0_0_0_2px_#12CDBB]' : 'bg-soft'}`}>{iconOf(x)}<span className="min-w-0">{x.t}</span></button>)}</div>
  </section>)}</div>;
  const openCam = (c: Cam) => { reset(null); setSpot(c); setGo({ lat: c.lat, lng: c.lng, key: Date.now(), z: 17 }); };
  const ownCams = Object.values(live.camsRaw).filter((c) => !c.del && !(c.k === 'zebra' && c.id[0] === 'z')).sort((a, b) => b.ts - a.ts);
  const open = (r: RoadFix) => { const p = r.pts[Math.floor(r.pts.length / 2)]; reset(null); setSel(r.id); setGo({ lat: p.lat, lng: p.lng, key: Date.now() }); };
  const review = signs && <button disabled={!left.length || !live.ready} onClick={() => { reset(null); nextWalk(null); }} className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-brand-soft px-3 py-2 text-left disabled:opacity-60">{art('zebra')}<span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{left.length ? 'Piyodalar yo‘laklarini ko‘rib chiqish' : 'Piyodalar yo‘laklari ko‘rib chiqilgan'}</b><span className="block text-[13px] text-ink-2">Xaritada {WALKS.length} ta. {left.length ? `${left.length} tasining kamerasi hali belgilanmagan` : 'Hammasi belgilangan'}</span></span>{left.length > 0 && <Icon name="next" size={17} className="flex-none text-brand-ink" />}</button>;
  const camList = signs && ownCams.length > 0 && <section><h3 className="mt-2 text-[15px] font-extrabold text-ink-2">Svetofor va kameralar</h3>{ownCams.map((c) => <button key={c.id} onClick={() => openCam(c)} className="flex min-h-[60px] w-full items-center gap-3 border-b border-hair py-2 text-left last:border-0">{camArt(c)}<span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{CAM[c.k]}{c.v ? `, ${c.v} km/soat` : ''}</b><span className="block truncate text-[13px] text-ink-2">{describe(c)}. {c.k === 'belt' ? '' : ['Kamerasiz', 'Kamerasi bor', 'Kamar va telefonni ham tekshiradi'][levelOf(c)]}</span></span><Icon name="next" size={17} className="flex-none text-ink-3" /></button>)}</section>;
  const placed = <div className="flex flex-col gap-2">{review}{signs && list.length > 0 && <h3 className="mt-2 text-[15px] font-extrabold text-ink-2">Belgilar</h3>}{placed0()}{camList}</div>;
  function placed0() { return !list.length ? <p className="rounded-xl bg-soft px-3.5 py-3 text-[15px] text-ink-2">Hali hech narsa qo‘yilmagan.</p> : <div>{[...list].sort((a, b) => (b.v ?? 0) - (a.v ?? 0)).map((r) => <button key={r.id} onClick={() => open(r)} className="flex min-h-[60px] w-full items-center gap-3 border-b border-hair py-2 text-left last:border-0">{signs ? art(signsOf([r])[0]?.n ?? 'ban') : <span className="h-2.5 w-[34px] flex-none rounded-full" style={{ background: COLOR[r.kind] }} />}<span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{nameOf(r)}{r.kmh ? `, ${r.kmh} km/soat` : ''}</b><span className="block truncate text-[13px] text-ink-2">{describe(r.pts[0])}{r.till ? `. ${clock(r.till)} gacha` : ''}</span></span><Icon name="next" size={17} className="flex-none text-ink-3" /></button>)}</div>; }
  const word = signs ? 'belgi' : 'chiziq';
  return (
    <div className="absolute inset-0 flex">
      <aside className="hidden w-[300px] flex-none flex-col gap-5 overflow-y-auto border-r border-line bg-white p-4 lg:flex"><h2 className="text-lg font-extrabold">{signs ? 'Qaysi belgi qo‘yiladi?' : 'Nima qilamiz?'}</h2>{palette}<section className="flex flex-col gap-1 border-t border-line pt-4"><h3 className="text-[15px] font-extrabold text-ink-2">Qo‘yilganlari: {list.length + (signs ? ownCams.length : 0)}</h3>{placed}</section></aside>
      <div className="map-tap relative min-h-0 min-w-0 flex-1">
        <LiveMap cams={signs ? 'only' : false} marks={marks} net={net} route={test?.points ?? null} centerOn={go ? { lat: go.lat, lng: go.lng, key: go.key, zoom: go.z ?? 16.5, force: go.key } : { lat: 41.5525, lng: 60.6317, key: 'boshi', zoom: 14 }} onMapClick={tap} topPad={picked || chosen || spot || walk ? 170 : 80} />
        <div className={`absolute left-3 right-3 top-3 z-[500] mx-auto flex max-w-[560px] flex-col gap-2.5 rounded-2xl bg-white p-3 shadow-xl ${!picked && !chosen && !spot && !walk ? 'lg:hidden' : ''}`}>
          {walk ? <>
            <div className="flex items-center gap-2.5">{art('zebra')}<span className="min-w-0 flex-1 leading-tight"><b className="block text-base">Shu piyodalar yo‘lagida kamera bormi?</b><span className="block text-sm text-ink-2">{left.length} ta qoldi</span></span><button aria-label="Tugatish" onClick={() => setWalk(null)} className="-mr-1 flex h-11 w-11 flex-none items-center justify-center text-ink-3"><Icon name="close" size={20} /></button></div>
            {seg(LEVELS.zebra, null, (n) => { setCam(walk, n); nextWalk(walk); })}
            <div className="flex gap-2"><button onClick={() => { live.dropCam(walk); nextWalk(walk); }} className={`${btn} flex-1 border-[1.5px] border-line text-red-700`}>Bunday yo‘lak yo‘q</button><button onClick={() => nextWalk(walk)} className={`${btn} flex-1 border-[1.5px] border-line`}>O‘tkazish</button></div>
          </> : spot ? <>
            <div className="flex items-center gap-2.5">{camArt(spot)}<span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{CAM[spot.k]}{spot.v ? `, ${spot.v} km/soat` : ''}</b><span className="block text-sm text-ink-2">{spot.k === 'belt' ? 'Haydovchi oldindan ogohlantiriladi' : spot.k === 'speed' ? 'Nimani tekshiradi?' : 'Kamera bormi?'}</span></span><button aria-label="Yopish" onClick={() => setSpot(null)} className="-mr-1 flex h-11 w-11 flex-none items-center justify-center text-ink-3"><Icon name="close" size={20} /></button></div>
            {spot.k !== 'belt' && seg(LEVELS[base(spot.k) as 'lamp' | 'zebra' | 'speed'], levelOf(spot), (n) => { setSpot(setCam(spot, n)); say('Saqlandi.'); })}
            {spot.id && <button onClick={() => { live.dropCam(spot); setSpot(null); say('O‘chirildi.'); }} className={`${btn} border-[1.5px] border-line text-red-700`}>{spot.k === 'light' && LIGHTS.some((l) => meters(l, spot) < 50) ? 'Kamerani olib tashlash' : 'O‘chirish'}</button>}
          </> : chosen ? <>
            <div className="flex items-center gap-2.5">{signs && art(signsOf([chosen])[0]?.n ?? 'ban')}<span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{nameOf(chosen)}{chosen.kmh ? `: ${chosen.kmh} km/soat` : ''}</b><span className="block text-sm text-ink-2">{[chosen.pts.length > 1 && chosen.kind !== 'must' && chosen.kind !== 'noturn' ? fmtKm(pathLength(chosen.pts)) : '', chosen.till ? `${clock(chosen.till)} gacha` : ''].filter(Boolean).join(', ')}</span></span><button aria-label="Yopish" onClick={() => setSel(null)} className="-mr-1 flex h-11 w-11 flex-none items-center justify-center text-ink-3"><Icon name="close" size={20} /></button></div>
            <div className="flex gap-2">{chosen.till && <button onClick={() => { live.saveRoad({ ...chosen, till: chosen.till! + 3600_000 }); say('Yana 1 soatga uzaytirildi.'); }} className={`${btn} flex-1 bg-soft`}>Yana 1 soat</button>}<button onClick={() => { live.dropRoad(chosen.id); setSel(null); say('O‘chirildi. Marshrutlar avvalgidek hisoblanadi.'); }} className={`${btn} flex-1 border-[1.5px] border-line text-red-700`}>O‘chirish</button></div>
          </> : !picked ? <div className="flex gap-2"><button onClick={() => setSheet('pick')} className={`${btn} flex flex-[1.4] items-center justify-center gap-2 bg-brand text-ink`}><Icon name="plus" size={20} />{signs ? 'Belgi yoki kamera' : 'Yo‘l chizish'}</button><button onClick={() => setSheet('list')} className={`${btn} flex-1 bg-soft`}>Ro‘yxat ({list.length + (signs ? ownCams.length : 0)})</button></div> : <>
            <div className="flex items-center gap-2.5">{signs ? art(tool.kind === 'speed' ? `v${kmh}` : how === 'turn' && draft.length ? turnSide(draft[0].pts) : tool.n) : iconOf(tool)}<span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{tool.t}</b>{steps > 0 && <span className="mt-1 flex items-center gap-1" aria-label={`${step}-qadam, jami ${steps}`}>{Array.from({ length: steps }, (_, i) => <i key={i} className={`h-1.5 w-6 rounded-full ${i < step ? 'bg-brand' : 'bg-hair'}`} />)}<span className="ml-1 text-[13px] font-bold text-ink-2">{step}/{steps}</span></span>}</span><button aria-label="Tugatish" onClick={() => reset(null)} className="-mr-1 flex h-11 w-11 flex-none items-center justify-center text-ink-3"><Icon name="close" size={20} /></button></div>
            {(tool.kind === 'speed' || tool.cam === 'speed') && <div role="radiogroup" aria-label="Tezlik, km/soat" className="flex flex-none gap-1.5 overflow-x-auto">{SPEEDS.map((v) => <button key={v} role="radio" aria-checked={kmh === v} onClick={() => setKmh(v)} className={pill(kmh === v)}>{v}</button>)}</div>}
            {tool.time && <div role="radiogroup" aria-label="Qancha vaqtga" className="flex flex-none gap-1.5 overflow-x-auto">{HOURS.map(([h, t]) => <button key={h} role="radio" aria-checked={hours === h} onClick={() => setHours(h)} className={pill(hours === h)}>{t}</button>)}</div>}
            <p role="status" className={`text-[16px] font-bold leading-snug ${err ? 'text-red-700' : ''}`}>{hint}</p>
            {tool.cam && tool.cam !== 'belt' && pts.length > 0 && <div className="flex flex-col gap-1.5">{tool.cam !== 'speed' && <b className="text-[14px] text-ink-2">Kamera bormi?</b>}{seg(LEVELS[tool.cam], level, setLevel)}</div>}
            {begun && <div className="flex flex-none gap-2"><button onClick={undo} className={`${btn} flex-1 border-[1.5px] border-line`}>Orqaga</button>{tool.kind === 'test' && !tool.cam ? <button onClick={() => reset()} className={`${btn} flex-1 bg-brand-soft text-brand-ink`}>Tozalash</button> : <button disabled={pts.length < (arms ? 2 : need) || !live.ready} onClick={save} className={`${btn} flex-[1.6] bg-brand text-ink disabled:bg-hair disabled:text-ink-2`}>Saqlash</button>}</div>}
          </>}
        </div>
      </div>
      {sheet && <div className="absolute inset-0 z-[950] lg:hidden"><Overlay title={sheet === 'list' ? `Qo‘yilgan ${word}lar: ${list.length + (signs ? ownCams.length : 0)}` : signs ? 'Qaysi belgi qo‘yiladi?' : 'Nima qilamiz?'} onClose={() => setSheet(null)}>{sheet === 'list' ? placed : palette}</Overlay></div>}
    </div>
  );
}
