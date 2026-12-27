// LOTOTRON SAHNASI: videoga olish uchun alohida to'liq oyna, brend bilan. Telefon raqamlari bu yerda hech qachon ko'rinmaydi.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { speaker, startCam, startMic } from '../live/cast';
import { leftText, maskPhone, pickIndex, pool, ticketNo, titleOf, units, winPhone } from '../live/game';
import { useLive } from '../live/LiveStore';
import { audio, useAwake } from '../live/location';
import { getLook } from '../live/look';
import type { Game, GameEntry, GameWin } from '../live/types';
import { say, warmVoice } from '../live/voice';
import { Gift } from './Game';
import { Pic, Shelf } from './Prizes';
import { Icon, Logo, Wordmark } from './ui';

const COLORS = ['#12CDBB', '#FFFFFF', '#FFC61A', '#5BE3D6', '#FF7A59'];
const NAMES = ['Dilnoza', 'Sardor', 'Olim', 'Malika', 'Jasur', 'Nodira', 'Aziz', 'Gulnora', 'Bekzod', 'Feruza', 'Rustam', 'Zuhra', 'Otabek', 'Shahnoza', 'Umid', 'Lola'];
/** Sinash uchun namuna chiptalar: natija hech qayerga yozilmaydi */
const samples = (): [string, GameEntry][] => NAMES.map((n, i) => [((i + 3) * 987_643 % 0xffffff).toString(16).padStart(6, '0'), { n, r: 'p', h: 'trip', t: 10, ts: 0 }]);

/* OVOZLAR: fayl kerak emas, shu yerda yasaladi */
function tone(f: number, at: number, len: number, vol: number, type: OscillatorType = 'triangle') {
  const c = audio(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.05);
}
const tick = (hi = false) => { try { tone(hi ? 1250 : 700 + Math.random() * 260, 0, 0.05, 0.07, 'square'); } catch { /* ovozsiz */ } };
const fanfare = () => { try { [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.42]].forEach(([f, t]) => { tone(f, t, 0.5, 0.2); tone(f / 2, t, 0.5, 0.12, 'sawtooth'); }); [523, 659, 784, 1047, 1319].forEach((f) => tone(f, 0.62, 1.7, 0.1)); } catch { /* */ } };

interface Won { tag: string; n: string; pz?: { k: string; n: string }; ph?: string; p4?: string }
type Phase = 'idle' | 'mix' | 'win';
type Row = [string, GameEntry | { n: string }];
/** Aylanish davomi va shundan keyin natija e'lon qilinguncha */
const SPIN = 9000, REVEAL = 700;
/** Hamma telefonda ismlar bir xil tartibda aylansin: tartib g'olib chiptasidan chiqadi */
function shuffled(l: Row[], seed: string): Row[] {
  let s = parseInt(seed, 16) || 1; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647), a = [...l];
  for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; }
  return a;
}

/** Aylanayotganda yangi g'olib yutug'i hali «yutildi» deb ko'rsatilmaydi: natija oldindan bilinib qolmasin */
const busyWin = (l: GameWin[], p: Phase, w: Won | null) => (p === 'mix' && w ? l.filter((x) => x.tag !== w.tag) : l);

/** Yumaloq tugma (mikrofon, kamera) */
const Round = ({ on, label, icon, onClick }: { on: boolean; label: string; icon: string; onClick: () => void }) => <button aria-label={label} aria-pressed={on} onClick={onClick} className={`flex h-12 w-12 items-center justify-center rounded-full ${on ? 'bg-[#FF5A45] text-[#fff]' : 'bg-[#ffffff2b] text-[#fff]'}`}><Icon name={icon} size={22} /></button>;

/** admin — boshqaradi; aks holda tomoshabin: admin bosganda uning ekranida ham birga aylanadi */
export function Stage({ g, admin = false, tel = {}, mine, onInfo, onClose }: { g: Game; admin?: boolean; tel?: Record<string, string>; mine?: string; onInfo?: () => void; onClose: () => void }) {
  const live = useLive(), { now, ready } = live, all = live.entriesOf(g.id), wins = live.winsOf(g.id);
  const list = useMemo(() => Object.entries(all).sort(([, a], [, b]) => a.ts - b.ts), [all]), left = pool(all, wins);
  const [phase, setPhase] = useState<Phase>('idle'), [test, setTest] = useState(false), [win, setWin] = useState<Won | null>(null);
  const [tickets, setTickets] = useState(false), [sure, setSure] = useState(false), [bar, setBar] = useState(true), [full, setFull] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), fx = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ph = useRef<Phase>('idle'), t0 = useRef(0), party = useRef(0);
  // BARABAN: rows — aylanadigan chiptalar, pos — hozir markazdagi qator, from/to — aylanish boshi va oxiri (to da g'olib turadi)
  const drum = useRef<{ rows: Row[]; pos: number; from: number; to: number; w: Won | null }>({ rows: [], pos: 0, from: 0, to: 0, w: null });
  const move = (p: Phase) => { ph.current = p; t0.current = performance.now(); setPhase(p); };
  const later = (f: () => void, ms: number) => { timers.current.push(setTimeout(f, ms)); };
  useAwake(true);
  useEffect(() => { warmVoice(); return () => timers.current.forEach(clearTimeout); }, []);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement), k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.fullscreenElement && ph.current !== 'mix') onClose(); }; document.addEventListener('fullscreenchange', f); window.addEventListener('keydown', k); return () => { document.removeEventListener('fullscreenchange', f); window.removeEventListener('keydown', k); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const src: Row[] = left.length ? left : samples(), sig = src.length + (src[0]?.[0] ?? '');
  useEffect(() => { if (ph.current === 'idle') drum.current.rows = src.slice(0, 400); }, [sig, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // YUTUQLAR: admin qaysi biri o'ynalishini tanlaydi, tanlanmasa navbatdagisi
  const goods = units(g, busyWin(wins, phase, win)), [chosen, setChosen] = useState(0);
  // JONLI EFIR
  const air = live.air(), chan = 'g' + g.id, vid = useRef<HTMLVideoElement>(null), img = useRef<HTMLImageElement>(null);
  const [mic, setMic] = useState(false), [cam, setCam] = useState(false), [onAir, setOnAir] = useState({ a: false, v: false, p: 0 }), [muted, setMuted] = useState(false), [err, setErr] = useState(''), [crowd, setCrowd] = useState(0);
  const stopMic = useRef<(() => void) | null>(null), stopCam = useRef<(() => void) | null>(null), hush = useRef(false); hush.current = muted;
  const flags = useRef([0, 0]); flags.current = [(mic ? 1 : 0) | (cam ? 2 : 0), chosen];
  const want = (admin ? chosen : onAir.p) - 1, next = goods[want] && !goods[want].won ? want : goods.findIndex((p) => !p.won), prize = phase !== 'idle' ? win?.pz : goods[next], done = goods.length > 0 && next < 0;
  useEffect(() => () => { stopMic.current?.(); stopCam.current?.(); }, []);
  useEffect(() => {
    if (!air) return;
    if (admin) { // holat har 2 soniyada aytiladi: kech kirgan ham biladi. Tomoshabinlar soni ularning belgisidan
      const seenAt = new Map<string, number>(), off = air.listen(chan, (s) => { if (s.startsWith('w/')) seenAt.set(s, Date.now()); });
      const t = setInterval(() => { air.send(`${chan}/s`, new Uint8Array(flags.current)); setCrowd([...seenAt.values()].filter((x) => Date.now() - x < 14_000).length); }, 2000);
      return () => { off(); clearInterval(t); air.send(`${chan}/s`, new Uint8Array([0, 0])); };
    }
    const sp = speaker(), me = Math.random().toString(36).slice(2, 10); let last = 0, url = '';
    const off = air.listen(chan, (s, d) => {
      if (s === 's') { last = Date.now(); const a = !!(d[0] & 1), v = !!(d[0] & 2), p = d[1] ?? 0; setOnAir((o) => (o.a === a && o.v === v && o.p === p ? o : { a, v, p })); }
      else if (s === 'a') { if (!hush.current) sp.play(d); }
      else if (s === 'v' && img.current && d.length < 60_000 && d[0] === 0xff && d[1] === 0xd8) { const u = URL.createObjectURL(new Blob([d as BlobPart], { type: 'image/jpeg' })), o = url; url = u; img.current.src = u; if (o) setTimeout(() => URL.revokeObjectURL(o), 400); }
    });
    const hi = () => air.send(`${chan}/w/${me}`, new Uint8Array([1])); hi();
    const t = setInterval(() => { hi(); if (last && Date.now() - last > 7000) { last = 0; setOnAir((o) => ({ ...o, a: false, v: false })); } }, 4500);
    return () => { off(); clearInterval(t); sp.stop(); if (url) URL.revokeObjectURL(url); };
  }, [air, chan, admin]);
  const why = (e: unknown, what: string) => setErr((e as Error)?.name === 'NotAllowedError' ? `${what}ga ruxsat berilmagan. Brauzer sozlamasidan ruxsat bering.` : (e as Error)?.name === 'NotFoundError' ? `${what} topilmadi.` : `${what} ochilmadi.`);
  async function flipMic() { setErr(''); if (mic) { stopMic.current?.(); stopMic.current = null; setMic(false); return; } try { stopMic.current = await startMic((d) => air?.send(`${chan}/a`, d)); setMic(true); } catch (e) { why(e, 'Mikrofon'); } }
  async function flipCam() { setErr(''); if (cam) { stopCam.current?.(); stopCam.current = null; setCam(false); return; } try { stopCam.current = await startCam(vid.current!, (d) => air?.send(`${chan}/v`, d)); setCam(true); } catch (e) { why(e, 'Kamera'); } }
  const face = admin ? cam : onAir.v;

  useEffect(() => {
    let raf = 0, was = performance.now(), lastTick = 0, lastRow = 0;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const conf = Array.from({ length: calm ? 0 : 170 }, () => ({ x: Math.random(), y: -Math.random() * 0.9, v: 0.22 + Math.random() * 0.3, w: 6 + Math.random() * 8, s: Math.random() * 6, c: COLORS[Math.floor(Math.random() * COLORS.length)] }));
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - was) / 1000); was = t;
      const el = cv.current, c = el?.getContext('2d'), D = drum.current;
      if (el && c && D.rows.length) {
        const W = el.clientWidth, H = el.clientHeight, q = Math.min(2, devicePixelRatio || 1);
        if (el.width !== Math.round(W * q) || el.height !== Math.round(H * q)) { el.width = Math.round(W * q); el.height = Math.round(H * q); }
        c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, W, H);
        // Aylanish: tez olib, uzoq sekinlashadi, oxirgi qatorlar bittalab o'tadi
        const k = Math.min(1, (t - t0.current) / (calm ? 900 : SPIN));
        if (ph.current === 'idle') D.pos += dt * 0.9; else if (ph.current === 'mix') { const e = k < 0.1 ? (k * k) / 0.2 * 1.0 : 0.05 + (k - 0.1); const z = e / 0.95; D.pos = D.from + (D.to - D.from) * (1 - (1 - z) ** 3.4); if (k >= 1) D.pos = D.to; } else if (D.w) D.pos = D.to;
        const near0 = Math.round(D.pos); if (near0 !== lastRow) { lastRow = near0; if (ph.current === 'mix' && t - lastTick > 45) { lastTick = t; tick(k > 0.85); } }
        const pad = 16, x0 = pad, w = W - pad * 2, cy = H / 2, R = H / 2 - 14, step = Math.max(0.27, Math.min(0.42, 58 / R)), rh = R * step;
        // Ramka va yonib-o'chadigan chiroqlar
        c.fillStyle = '#052B28'; c.beginPath(); c.roundRect(0, 0, W, H, 28); c.fill(); c.strokeStyle = '#12CDBB'; c.lineWidth = 3; c.stroke();
        const lamps = Math.round((W + H) / 26), fast = ph.current === 'mix' ? 90 : 380; for (let i = 0; i < lamps * 2; i++) { const p = (i / (lamps * 2)) * 2 * (W + H - 28), wd = W - 14, hh = H - 14; let x = 7, y = 7; if (p < wd) x += p; else if (p < wd + hh) { x += wd; y += p - wd; } else if (p < 2 * wd + hh) { x += wd - (p - wd - hh); y += hh; } else y += hh - (p - 2 * wd - hh); c.fillStyle = (i + Math.floor(t / fast)) % 3 ? 'rgba(255,198,26,.28)' : '#FFD75A'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
        c.save(); c.beginPath(); c.roundRect(x0, pad, w, H - pad * 2, 16); c.clip();
        const bg = c.createLinearGradient(0, pad, 0, H - pad); bg.addColorStop(0, '#04201E'); bg.addColorStop(0.5, '#0E7A70'); bg.addColorStop(1, '#04201E'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
        const base = Math.floor(D.pos), n = D.rows.length;
        for (let i = base - 6; i <= base + 7; i++) {
          const a = (i - D.pos) * step; if (Math.abs(a) > 1.45) continue;
          const y = cy + R * Math.sin(a), sq = Math.cos(a), here = ph.current === 'win' && i === D.to, [tag, e] = D.w && i === D.to ? ([D.w.tag, { n: D.w.n }] as Row) : D.rows[((i % n) + n) % n];
          c.save(); c.translate(W / 2, y); c.scale(0.86 + 0.14 * sq, sq); c.globalAlpha = here ? 1 : (ph.current === 'win' ? 0.35 : 0.25 + 0.75 * sq);
          c.fillStyle = here ? '#FFC61A' : i & 1 ? '#FFFFFF' : '#D9F7F3'; c.beginPath(); c.roundRect(-w / 2 + 12, -rh / 2 + 2.5, w - 24, rh - 5, 13); c.fill();
          c.fillStyle = '#101817'; c.textBaseline = 'middle'; const fs = Math.min(28, rh * 0.44), code = '№ ' + ticketNo(tag); c.font = `700 ${fs * 0.66}px 'Manrope Variable', Manrope, sans-serif`; c.textAlign = 'right'; c.fillStyle = here ? '#101817' : '#07675E'; c.fillText(code, w / 2 - 26, 1); const cw = c.measureText(code).width;
          c.font = `800 ${fs}px 'Manrope Variable', Manrope, sans-serif`; c.textAlign = 'left'; c.fillStyle = '#101817'; let name = e.n; const max = w - 24 - 42 - cw; if (c.measureText(name).width > max) { while (name.length > 1 && c.measureText(name + '…').width > max) name = name.slice(0, -1); name += '…'; } c.fillText(name, -w / 2 + 28, 1); c.restore();
        }
        const sh = c.createLinearGradient(0, pad, 0, H - pad); sh.addColorStop(0, 'rgba(4,32,30,.92)'); sh.addColorStop(0.3, 'rgba(4,32,30,0)'); sh.addColorStop(0.7, 'rgba(4,32,30,0)'); sh.addColorStop(1, 'rgba(4,32,30,.92)'); c.fillStyle = sh; c.fillRect(0, 0, W, H); c.restore();
        // Markazdagi oltin chiziq: shu yerda to'xtagan chipta yutadi
        const glow = ph.current === 'win' ? 0.6 + 0.4 * Math.sin(t / 160) : 1; c.strokeStyle = `rgba(255,198,26,${glow})`; c.lineWidth = 4; c.beginPath(); c.roundRect(x0 + 5, cy - rh / 2 - 3, w - 10, rh + 6, 16); c.stroke();
        c.fillStyle = '#FFC61A'; for (const d of [-1, 1]) { c.beginPath(); const x = d < 0 ? 2 : W - 2; c.moveTo(x, cy - 17); c.lineTo(x - d * 24, cy); c.lineTo(x, cy + 17); c.closePath(); c.fill(); }
      }
      const f = fx.current, z = f?.getContext('2d');
      if (f && z) {
        const w = f.clientWidth, h = f.clientHeight; if (f.width !== w || f.height !== h) { f.width = w; f.height = h; } z.clearRect(0, 0, w, h);
        if (party.current) { const s = (t - party.current) / 1000; if (s < 9) for (const p of conf) { const y = p.y + p.v * s * 1.6; if (y > 1.05 || y < -0.05) continue; z.save(); z.translate((p.x + Math.sin(s * 1.6 + p.s) * 0.035) * w, y * h); z.rotate(s * 3 + p.s); z.scale(1, Math.cos(s * 5 + p.s)); z.fillStyle = p.c; z.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * 0.66); z.restore(); } }
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  /** Aylantirish: admin ham, tomoshabin ham shu yerdan */
  function play(w: Won, from: Row[], real: boolean) {
    setSure(false); setTickets(false); setBar(false); setTest(!real); setWin(w); party.current = 0;
    const D = drum.current, others = shuffled(from.filter(([t]) => t !== w.tag), w.tag).slice(0, 400);
    D.rows = others.length ? others : from; D.w = w; D.from = Math.floor(D.pos); D.to = D.from + 110; D.pos = D.from;
    const mix = matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : SPIN;
    audio(); move('mix');
    later(() => { move('win'); party.current = performance.now(); fanfare(); }, mix + REVEAL);
    later(() => { const v = getLook().voice; void say('drawn', v === 'off' ? 'madina' : v); }, mix + REVEAL + 1300);
    later(() => setBar(true), mix + REVEAL + 5500);
  }
  function start(real: boolean) {
    const p = real ? left : samples();
    if (!p.length || !['idle', 'win'].includes(ph.current) || (real && (!ready || wait || done))) return;
    const [tag, e] = p[pickIndex(p.length)], pz = goods[next] && { k: goods[next].k, n: goods[next].n }, phone = maskPhone(real ? tel[tag] : '+998901234567');
    // Haqiqiy tanlovda natija avval yoziladi: sahifani yangilab, boshqasini tanlab bo'lmaydi
    if (real) { seen.current.add(tag); live.addWin(g.id, { tag, n: e.n, ts: Date.now(), of: p.length, ph: phone, pz }); }
    play({ tag, n: e.n, ph: phone, pz }, p, real);
  }
  // TOMOSHABIN: admin bosishi bilan g'olib yozuvi keladi va lototron shu yerda ham aylanadi. Kechikib kirgan natijani ko'radi
  const seen = useRef(new Set<string>());
  useEffect(() => {
    if (!ready || !['idle', 'win'].includes(ph.current)) return;
    const next = wins.find((w) => !seen.current.has(w.tag));
    if (!next) return;
    if (Date.now() - next.ts < 12_000) { seen.current.add(next.tag); play(next, [...left, ...(all[next.tag] ? [[next.tag, all[next.tag]] as [string, GameEntry]] : [])], true); return; }
    wins.forEach((w) => { if (Date.now() - w.ts >= 12_000) seen.current.add(w.tag); });
    const D = drum.current, w = wins[wins.length - 1]; D.w = w; D.to = D.pos = Math.floor(D.pos); if (!admin) { setWin(w); move('win'); } else D.w = null;
  }, [ready, wins.length, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const wait = !!g.at && now < g.at, secs = g.at ? Math.max(0, Math.ceil((g.at - now) / 1000)) : 0;
  const clock = [[Math.floor(secs / 86400), 'kun'], [Math.floor(secs / 3600) % 24, 'soat'], [Math.floor(secs / 60) % 60, 'daqiqa'], [secs % 60, 'soniya']] as const;
  const busy = phase === 'mix', dark = 'rounded-2xl px-5 text-base font-extrabold', soft = 'flex h-12 items-center justify-center rounded-2xl bg-[#ffffff22] px-3 text-[14px] font-extrabold sm:px-4 sm:text-[15px]';
  const fullScreen = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void root.current?.requestFullscreen?.().catch(() => {}); };
  const wonTag = (t: string) => wins.some((w) => w.tag === t) && !(busy && win?.tag === t);
  const go = () => (left.length && !wait && !done ? setSure(true) : start(false));
  return createPortal(
    <div ref={root} role="dialog" aria-label="Lototron" onClick={() => { if (phase === 'win') setBar(true); }} className="ug-stage fixed inset-0 z-[9990] flex flex-col items-center overflow-hidden text-[#fff]">
      <span aria-hidden="true" className="beams" />
      <div className={`relative z-10 flex w-full flex-none items-center gap-3 px-4 pt-[max(16px,env(safe-area-inset-top))] ${face ? 'pr-[140px]' : 'justify-center'} ${admin && air ? (face ? 'pl-[76px]' : 'px-[76px]') : ''}`}><Logo size={44} tile /><span className="text-[clamp(22px,7.6vw,30px)] leading-none"><Wordmark /></span></div>
      <div className={`relative z-10 mt-2.5 w-full flex-none ${face ? 'pr-[140px]' : 'text-center'} ${admin && air ? `min-h-[84px] ${face ? 'pl-[76px]' : 'px-[76px]'}` : face ? 'pl-5' : 'px-5'}`}>{test && phase !== 'idle' ? <span className="mb-1 inline-block rounded-full bg-[#FF7A59] px-3 py-1 text-[13px] font-extrabold text-[#101817]">Sinov, natija yozilmaydi</span> : <span className="block text-[13px] font-extrabold uppercase tracking-[.2em] text-[#7FEDE1]">Yutuqli o‘yin</span>}<b className="line-clamp-2 text-[clamp(21px,5.2vw,36px)] leading-tight">{titleOf(g)}</b></div>
      {/* Admin videosi: o'ng yuqorida, dumaloq */}
      <div className={`absolute right-3 top-[max(14px,env(safe-area-inset-top))] z-20 h-[116px] w-[116px] overflow-hidden rounded-full border-4 bg-[#071F1D] ${(admin ? mic : onAir.a) ? 'border-[#FFC61A]' : 'border-[#fff]'} ${face ? '' : 'hidden'}`}>{admin ? <video ref={vid} playsInline muted className="h-full w-full -scale-x-100 object-cover" /> : <img ref={img} alt="Boshlovchi" className="h-full w-full object-cover" />}</div>
      {admin && air && <div className="absolute left-3 top-[max(14px,env(safe-area-inset-top))] z-20 flex flex-col items-center gap-2"><Round on={mic} label={mic ? 'Mikrofonni o‘chirish' : 'Mikrofonni yoqish'} icon={mic ? 'mic' : 'micoff'} onClick={() => void flipMic()} /><Round on={cam} label={cam ? 'Kamerani o‘chirish' : 'Kamerani yoqish'} icon={cam ? 'cam' : 'camoff'} onClick={() => void flipCam()} /><span className="rounded-full bg-[#ffffff22] whitespace-nowrap px-2 py-1 text-[12px] font-extrabold leading-tight" title="Hozir ko‘rib turganlar">{crowd} kishi</span></div>}
      {!admin && onAir.a && <button aria-pressed={muted} onClick={() => setMuted(!muted)} className={`absolute z-30 flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-extrabold ${face ? 'right-[70px] top-[calc(max(14px,env(safe-area-inset-top))+92px)] translate-x-1/2' : 'right-3 top-[max(20px,env(safe-area-inset-top))]'} ${muted ? 'bg-[#33504C]' : 'bg-[#FF5A45]'}`}><Icon name={muted ? 'micoff' : 'mic'} size={18} />{muted ? 'Ovozsiz' : 'Jonli'}</button>}
      {err && <p role="alert" className="relative z-20 mx-4 mt-2 rounded-xl bg-[#FF7A59] px-3 py-2 text-center text-sm font-bold text-[#101817]">{err}</p>}
      <div className="relative z-10 mt-3 flex min-h-[190px] w-full flex-1 items-center justify-center px-3"><canvas ref={cv} aria-hidden="true" className="h-full max-h-[460px] w-full max-w-[660px]" /></div>
      {goods.length > 0 && <div className="relative z-10 mt-2.5 flex w-full flex-none flex-col items-center gap-1.5 px-3 lg:absolute lg:z-30 lg:bottom-8 lg:right-6 lg:w-[min(300px,24vw)] lg:rounded-3xl lg:bg-[#ffffff14] lg:p-4"><b className="text-center text-[15px] leading-tight">{phase === 'idle' ? (done ? 'Hamma yutuq o‘ynaldi' : <>Hozir o‘ynaladi: <span className="text-[#FFC61A]">{prize?.n}</span></>) : prize ? <>O‘ynalyapti: <span className="text-[#FFC61A]">{prize.n}</span></> : 'Yutuqlar'}</b><Shelf list={goods} now={phase === 'idle' ? next : -1} onPick={admin && !busy ? (i) => setChosen(i + 1) : undefined} /></div>}
      <div aria-live="polite" className="relative z-10 flex min-h-[150px] w-full flex-none flex-col items-center justify-center gap-1.5 px-4 py-2 text-center">
        {phase === 'idle' && wait && <><span className="text-base font-bold text-[#BFEFE9]">O‘yin boshlanishiga qoldi</span><span className="flex gap-2">{clock.filter(([v], i) => i > 0 || v > 0).map(([v, t]) => <span key={t} className="flex min-w-[68px] flex-col items-center rounded-2xl bg-[#ffffff1f] px-2 py-2"><b className="text-[clamp(30px,9vw,50px)] leading-none tabular-nums">{String(v).padStart(2, '0')}</b><span className="mt-1 text-[13px] font-bold text-[#BFEFE9]">{t}</span></span>)}</span></>}
        {phase === 'idle' && !wait && (admin ? !!g.at : true) && <><b className="ug-beat text-[clamp(26px,7vw,42px)] leading-tight">{g.at ? 'Vaqt boshlandi!' : 'Lototron'}</b><span className="text-lg font-bold text-[#BFEFE9]">{g.at ? 'Hozir lototron aylanadi' : 'Admin aylantirganda shu yerda ko‘rasiz'}</span></>}
        {phase === 'idle' && <span className="text-[15px] text-[#BFEFE9]">{list.length ? <><b className="text-[#fff]">{list.length.toLocaleString('ru-RU')} ta chipta</b> qatnashyapti. Imkoniyat hammada teng</> : 'Hali chipta olinmagan'}</span>}
        {!admin && mine && phase !== 'win' && <span className="rounded-full bg-[#ffffff22] px-4 py-1.5 text-[15px] font-bold">Chiptangiz: № {ticketNo(mine)}</span>}
        {busy && <b className="ug-beat text-[clamp(26px,7vw,42px)] leading-tight">G‘olib kim bo‘ladi?</b>}
        {phase === 'win' && win && <span className="ug-rise flex flex-col items-center"><span className="flex items-center gap-2 text-lg font-extrabold text-[#FFC61A]">{win.pz ? <Pic k={win.pz.k} size={44} /> : <Gift size={28} />}{win.tag === mine ? 'G‘olib: bu siz!' : 'G‘olib'}</span><b className="line-clamp-2 max-w-[92vw] break-words text-[clamp(34px,10vw,66px)] leading-[1.05]">{win.n}</b>{win.pz && <span className="mt-1 text-lg font-extrabold text-[#FFC61A]">Yutug‘i: {win.pz.n}</span>}<span className="mt-1 text-[17px] text-[#BFEFE9]">Chipta raqami: <b className="whitespace-nowrap text-[#fff]">№ {ticketNo(win.tag)}</b></span>{winPhone(win) && <span className="text-[17px] text-[#BFEFE9]">Telefon raqami: <b className="whitespace-nowrap text-[#fff]">{winPhone(win)}</b></span>}</span>}
      </div>
      <div className={`relative z-20 flex w-full flex-none flex-col items-center justify-center gap-2.5 px-3 pb-[max(14px,env(safe-area-inset-bottom))] transition-opacity duration-500 ${bar && !busy ? '' : 'pointer-events-none opacity-0'}`} onClick={(e) => e.stopPropagation()}>
        {!admin ? <div className="flex gap-2">{onInfo && <button onClick={onInfo} className={`${dark} h-14 bg-[#fff] text-[#101817]`}>Shartlari va chiptam</button>}<button onClick={onClose} className={`${dark} h-14 bg-[#ffffff22]`}>Yopish</button></div>
        : sure ? <><span className="text-center text-[15px] font-bold">{left.length.toLocaleString('ru-RU')} ta chiptadan bittasi tanlanadi. Natijani o‘zgartirib bo‘lmaydi.</span><div className="flex w-full max-w-[460px] gap-2"><button onClick={() => setSure(false)} className={`${dark} h-16 flex-1 bg-[#ffffff22]`}>Yo‘q</button><button onClick={() => start(true)} className={`${dark} h-16 flex-[2] bg-[#FFC61A] !text-xl text-[#101817]`}>Ha, aylansin!</button></div></>
          : <><button disabled={!ready} onClick={go} className="ug-go flex h-[76px] w-full max-w-[460px] flex-col items-center justify-center rounded-[26px] text-[#101817] disabled:opacity-50"><b className="text-[26px] leading-tight tracking-wide">AYLANTIRISH</b><span className="text-[13px] font-bold">{done ? 'Hamma yutuq o‘ynaldi: sinov uchun aylanadi' : !left.length ? 'Hali chipta yo‘q: sinov uchun aylanadi' : wait ? `Vaqtigacha ${leftText(g.at! - now)}: sinov uchun aylanadi` : wins.length ? 'Yana bitta g‘olib tanlanadi' : 'Haqiqiy o‘yin, g‘olib tanlanadi'}</span></button>
            <div className="flex flex-wrap justify-center gap-2"><button onClick={() => setTickets(true)} className={soft}>Chiptalar ({list.length})</button>{left.length > 0 && !wait && !done && <button onClick={() => start(false)} className={soft}>Sinab ko‘rish</button>}{!!document.documentElement.requestFullscreen && <button aria-label={full ? 'Kichraytirish' : 'To‘liq ekran'} onClick={fullScreen} className={soft}><Icon name="full" /></button>}<button aria-label="Yopish" onClick={onClose} className={soft}><Icon name="close" /></button></div></>}
      </div>
      <canvas ref={fx} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15] h-full w-full" />
      {tickets && <div role="dialog" aria-label="Chiptalar" className="ug-stage absolute inset-0 z-40 flex flex-col">
        <div className="flex flex-none items-center gap-3 p-4"><Logo size={40} tile /><b className="min-w-0 flex-1 text-2xl leading-tight">Chiptalar: {list.length} ta</b><button aria-label="Chiptalarni yopish" onClick={() => setTickets(false)} className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-[#ffffff22]"><Icon name="close" /></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">{!list.length && <p className="text-lg text-[#BFEFE9]">Hali hech kim chipta olmagan.</p>}<div className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-2.5">{list.map(([t, e], i) => <div key={t} style={{ contentVisibility: 'auto', containIntrinsicSize: '158px 92px' }} className={`flex min-h-[92px] flex-col justify-between rounded-2xl p-3 ${wonTag(t) ? 'bg-[#FFC61A] text-[#101817]' : 'bg-[#fff] text-[#101817]'}`}><span className="flex justify-between text-[13px] font-bold text-[#4B5A57]"><span>{i + 1}</span><span>{wonTag(t) ? 'G‘olib' : e.r === 'd' ? 'Haydovchi' : 'Yo‘lovchi'}</span></span><b className="break-words text-lg leading-tight">{e.n}</b><span className="text-[15px] font-extrabold tabular-nums tracking-wide text-[#07675E]">№ {ticketNo(t)}</span></div>)}</div></div>
      </div>}
    </div>, document.body);
}
