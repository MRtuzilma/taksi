// LOTOTRON SAHNASI: videoga olish uchun alohida to'liq oyna, brend bilan. Telefon raqamlari bu yerda hech qachon ko'rinmaydi.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { pickIndex, pool, ticketNo } from '../live/game';
import { useLive } from '../live/LiveStore';
import { audio, useAwake } from '../live/location';
import { getLook } from '../live/look';
import type { Game, GameEntry } from '../live/types';
import { say, warmVoice } from '../live/voice';
import { Gift } from './Game';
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
const pop = (i: number) => { try { tone(520 * 2 ** (i / 12), 0, 0.16, 0.16); } catch { /* */ } };
const fanfare = () => { try { [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.42]].forEach(([f, t]) => { tone(f, t, 0.5, 0.2); tone(f / 2, t, 0.5, 0.12, 'sawtooth'); }); [523, 659, 784, 1047, 1319].forEach((f) => tone(f, 0.62, 1.7, 0.1)); } catch { /* */ } };

interface Ball { x: number; y: number; vx: number; vy: number; c: string; t: string; a: number }
type Phase = 'idle' | 'mix' | 'out' | 'code' | 'win';

/** admin — boshqaradi; aks holda tomoshabin: admin bosganda uning ekranida ham birga aylanadi */
export function Stage({ g, admin = false, tel = {}, mine, onInfo, onClose }: { g: Game; admin?: boolean; tel?: Record<string, string>; mine?: string; onInfo?: () => void; onClose: () => void }) {
  const live = useLive(), { now, ready } = live, all = live.entriesOf(g.id), wins = live.winsOf(g.id);
  const list = useMemo(() => Object.entries(all).sort(([, a], [, b]) => a.ts - b.ts), [all]), left = pool(all, wins);
  const [phase, setPhase] = useState<Phase>('idle'), [test, setTest] = useState(false), [win, setWin] = useState<{ tag: string; n: string; p4?: string } | null>(null), [shown, setShown] = useState(0);
  const [tickets, setTickets] = useState(false), [sure, setSure] = useState(false), [bar, setBar] = useState(true), [full, setFull] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), fx = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ph = useRef<Phase>('idle'), balls = useRef<Ball[]>([]), t0 = useRef(0), party = useRef(0), picked = useRef('');
  const move = (p: Phase) => { ph.current = p; t0.current = performance.now(); setPhase(p); };
  const later = (f: () => void, ms: number) => { timers.current.push(setTimeout(f, ms)); };
  useAwake(true);
  useEffect(() => { warmVoice(); return () => timers.current.forEach(clearTimeout); }, []);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement), k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.fullscreenElement && ['idle', 'win'].includes(ph.current)) onClose(); }; document.addEventListener('fullscreenchange', f); window.addEventListener('keydown', k); return () => { document.removeEventListener('fullscreenchange', f); window.removeEventListener('keydown', k); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Barabandagi sharlar: har bir sharda chiptaning oxirgi ikki raqami. Juda ko'p bo'lsa 64 tasi ko'rinadi, tanlash esa hamma chiptadan bo'ladi
  const fill = (from: [string, GameEntry][]) => {
    // Chipta kam bo'lsa, har biridan bir xil sonda shar solinadi: baraban to'la ko'rinadi, hech kimga ustunlik yo'q
    const some = from.slice(0, 64), k = Math.max(1, Math.round(30 / some.length));
    balls.current = Array.from({ length: k }, () => some).flat().map(([t], i) => ({ x: Math.random() * 1.1 - 0.55, y: Math.random() * 0.8 - 0.2, vx: 0, vy: 0, c: COLORS[(i + Math.floor(i / some.length)) % COLORS.length], t: ticketNo(t).slice(-2), a: Math.random() * 6 }));
  };
  const src = left.length ? left : samples(), sig = src.map(([t]) => t).join();
  useEffect(() => {
    if (ph.current !== 'idle' && ph.current !== 'win') return;
    fill(src);
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let raf = 0, was = performance.now(), lastTick = 0;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const conf = Array.from({ length: calm ? 0 : 170 }, () => ({ x: Math.random(), y: -Math.random() * 0.9, v: 0.22 + Math.random() * 0.3, w: 6 + Math.random() * 8, s: Math.random() * 6, c: COLORS[Math.floor(Math.random() * COLORS.length)] }));
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.033, (now - was) / 1000); was = now;
      const el = cv.current, c = el?.getContext('2d');
      if (el && c) {
        const s = el.clientWidth, d = Math.min(2, devicePixelRatio || 1);
        if (el.width !== Math.round(s * d)) { el.width = Math.round(s * d); el.height = Math.round(s * d); }
        c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, s, s);
        const R = s * 0.43, cx = s / 2, cy = s * 0.46, n = balls.current.length, r = Math.max(0.062, Math.min(0.13, 0.62 / Math.sqrt(Math.max(8, n)))), mixing = ph.current === 'mix', el2 = (now - t0.current) / 1000;
        // Taglik va chiqish tarnovi
        c.fillStyle = '#0B8F84'; c.beginPath(); c.roundRect(cx - s * 0.2, cy + R * 0.93, s * 0.4, s * 0.1, 14); c.fill(); c.fillStyle = '#12CDBB'; c.beginPath(); c.roundRect(cx - s * 0.085, cy + R * 0.9, s * 0.17, s * 0.09, 12); c.fill();
        const gl = c.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.1, cx, cy, R); gl.addColorStop(0, 'rgba(255,255,255,.20)'); gl.addColorStop(0.7, 'rgba(18,205,187,.10)'); gl.addColorStop(1, 'rgba(18,205,187,.26)');
        c.fillStyle = gl; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
        // Aylanuvchi parrak
        c.save(); c.translate(cx, cy); c.rotate(mixing ? el2 * 5.5 : now / 5000); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.rotate(2.094); c.beginPath(); c.moveTo(0, 0); c.lineTo(R * 0.62, 0); c.stroke(); } c.restore();
        const B = balls.current, sub = mixing ? 2 : 1;
        for (let q = 0; q < sub; q++) {
          const h = dt / sub;
          for (const b of B) {
            if (mixing) { const a = Math.atan2(b.y, b.x), k = 7; b.vx += (-Math.sin(a) * k + (Math.random() - 0.5) * 26) * h; b.vy += (Math.cos(a) * k + (Math.random() - 0.62) * 26) * h; }
            b.vy += 2.9 * h; b.vx *= 1 - 0.35 * h; b.vy *= 1 - 0.35 * h; b.x += b.vx * h; b.y += b.vy * h; b.a += b.vx * h * 4;
            const m = Math.hypot(b.x, b.y); if (m > 0.985 - r) { const nx = b.x / m, ny = b.y / m, v = b.vx * nx + b.vy * ny; b.x = nx * (0.985 - r); b.y = ny * (0.985 - r); if (v > 0) { b.vx -= 1.62 * v * nx; b.vy -= 1.62 * v * ny; if (mixing && v > 1.1 && now - lastTick > 55) { lastTick = now; tick(); } } }
          }
          for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 0.001; if (m >= 2 * r) continue; const nx = dx / m, ny = dy / m, o = r - m / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { a.vx += v * nx * 0.86; a.vy += v * ny * 0.86; b.vx -= v * nx * 0.86; b.vy -= v * ny * 0.86; } }
        }
        const ball = (x: number, y: number, q: number, col: string, t: string, a: number) => {
          c.save(); c.translate(x, y); const gr = c.createRadialGradient(-q * 0.35, -q * 0.4, q * 0.1, 0, 0, q); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, col); gr.addColorStop(1, col); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, q, 0, 7); c.fill(); c.strokeStyle = 'rgba(8,40,37,.25)'; c.lineWidth = 1; c.stroke();
          c.rotate(Math.sin(a) * 0.5); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, q * 0.6, 0, 7); c.fill(); c.fillStyle = '#101817'; c.font = `800 ${q * 0.72}px 'Manrope Variable', Manrope, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, q * 0.05); c.restore();
        };
        for (const b of B) ball(cx + b.x * R, cy + b.y * R, r * R, b.c, b.t, b.a);
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, R * 0.9, 3.5, 4.25); c.stroke();
        // Tanlangan shar tarnovdan tushadi va kattalashadi
        if (ph.current !== 'idle' && ph.current !== 'mix') { const k = ph.current === 'out' ? Math.min(1, el2 / 0.9) : 1, e = 1 - (1 - k) ** 3, bounce = k < 1 ? 0 : Math.abs(Math.sin(now / 420)) * 0; ball(cx, cy + R * 0.95 + e * s * 0.035 - bounce, r * R * (0.6 + e * 0.75), '#FFC61A', picked.current.slice(-2), 0); }
      }
      const f = fx.current, k = f?.getContext('2d');
      if (f && k) {
        const w = f.clientWidth, h = f.clientHeight; if (f.width !== w || f.height !== h) { f.width = w; f.height = h; } k.clearRect(0, 0, w, h);
        if (party.current) { const t = (now - party.current) / 1000; if (t < 9) for (const p of conf) { const y = p.y + p.v * t * 1.6; if (y > 1.05 || y < -0.05) continue; k.save(); k.translate((p.x + Math.sin(t * 1.6 + p.s) * 0.035) * w, y * h); k.rotate(t * 3 + p.s); k.scale(1, Math.cos(t * 5 + p.s)); k.fillStyle = p.c; k.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * 0.66); k.restore(); } }
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  /** Aylantirish: admin ham, tomoshabin ham shu yerdan */
  function play(w: { tag: string; n: string; p4?: string }, from: [string, GameEntry][], real: boolean) {
    setSure(false); setTickets(false); setBar(false); setTest(!real); setWin(w); setShown(0); picked.current = ticketNo(w.tag); party.current = 0; fill(from);
    const mix = matchMedia('(prefers-reduced-motion: reduce)').matches ? 800 : 6000;
    audio(); move('mix');
    later(() => { const i = balls.current.findIndex((b) => b.t === picked.current.slice(-2)); if (i >= 0) balls.current.splice(i, 1); move('out'); tick(true); }, mix);
    later(() => move('code'), mix + 1100);
    for (let i = 1; i <= 8; i++) later(() => { setShown(i); pop(i * 2); }, mix + 1100 + i * 430);
    later(() => { move('win'); party.current = performance.now(); fanfare(); }, mix + 5200);
    later(() => { const v = getLook().voice; void say('drawn', v === 'off' ? 'madina' : v); }, mix + 6500);
    later(() => setBar(true), mix + 11_000);
  }
  function start(real: boolean) {
    const p = real ? left : samples();
    if (!p.length || !['idle', 'win'].includes(ph.current) || (real && (!ready || wait))) return;
    const [tag, e] = p[pickIndex(p.length)], p4 = real ? tel[tag]?.slice(-4) : '1234';
    // Haqiqiy tanlovda natija avval yoziladi: sahifani yangilab, boshqasini tanlab bo'lmaydi
    if (real) { seen.current.add(tag); live.addWin(g.id, { tag, n: e.n, ts: Date.now(), of: p.length, p4 }); }
    play({ tag, n: e.n, p4 }, p, real);
  }
  // TOMOSHABIN: admin bosishi bilan g'olib yozuvi keladi va lototron shu yerda ham aylanadi. Kechikib kirgan natijani ko'radi
  const seen = useRef(new Set<string>());
  useEffect(() => {
    if (!ready || !['idle', 'win'].includes(ph.current)) return;
    const next = wins.find((w) => !seen.current.has(w.tag));
    if (!next) return;
    if (Date.now() - next.ts < 12_000) { seen.current.add(next.tag); play(next, [...left, ...(all[next.tag] ? [[next.tag, all[next.tag]] as [string, GameEntry]] : [])], true); return; }
    wins.forEach((w) => { if (Date.now() - w.ts >= 12_000) seen.current.add(w.tag); });
    if (!admin) { const w = wins[wins.length - 1]; setWin(w); setShown(8); picked.current = ticketNo(w.tag); move('win'); }
  }, [ready, wins.length, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const wait = !!g.at && now < g.at, secs = g.at ? Math.max(0, Math.ceil((g.at - now) / 1000)) : 0;
  const clock = [[Math.floor(secs / 86400), 'kun'], [Math.floor(secs / 3600) % 24, 'soat'], [Math.floor(secs / 60) % 60, 'daqiqa'], [secs % 60, 'soniya']] as const;
  const code = win ? ticketNo(win.tag) : '', busy = phase !== 'idle' && phase !== 'win', dark = 'rounded-2xl px-5 text-base font-extrabold';
  const fullScreen = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void root.current?.requestFullscreen?.().catch(() => {}); };
  const wonTag = (t: string) => wins.some((w) => w.tag === t) && !(busy && win?.tag === t);
  return createPortal(
    <div ref={root} role="dialog" aria-label="Lototron" onClick={() => { if (phase === 'win') setBar(true); }} data-admin={admin || undefined} className="ug-stage fixed inset-0 z-[9990] flex flex-col items-center overflow-hidden text-[#fff]">
      <span aria-hidden="true" className="beams" />
      <div className="relative z-10 flex w-full flex-none items-center justify-center gap-3 px-4 pt-[max(18px,env(safe-area-inset-top))]"><Logo size={46} tile /><span className="text-[32px] leading-none"><Wordmark /></span></div>
      <div className="relative z-10 mt-3 flex-none px-5 text-center">{test && phase !== 'idle' ? <span className="mb-1 inline-block rounded-full bg-[#FF7A59] px-3 py-1 text-[13px] font-extrabold text-[#101817]">Sinov, natija yozilmaydi</span> : <span className="block text-[13px] font-extrabold uppercase tracking-[.2em] text-[#7FEDE1]">Yutuqli o‘yin</span>}<b className="block text-[clamp(22px,5.5vw,36px)] leading-tight">{g.title}</b></div>
      <div className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center"><canvas ref={cv} aria-hidden="true" style={{ width: 'min(94vw, 50vh)', height: 'min(94vw, 50vh)' }} /></div>
      <div aria-live="polite" className="relative z-10 flex min-h-[168px] w-full flex-none flex-col items-center justify-center gap-2 px-4 text-center">
        {phase === 'idle' && wait && <><span className="text-base font-bold text-[#BFEFE9]">O‘yin boshlanishiga qoldi</span><span className="flex gap-2">{clock.filter(([v], i) => i > 0 || v > 0).map(([v, t]) => <span key={t} className="flex min-w-[70px] flex-col items-center rounded-2xl bg-[#ffffff1f] px-2 py-2"><b className="text-[clamp(34px,10vw,54px)] leading-none tabular-nums">{String(v).padStart(2, '0')}</b><span className="mt-1 text-[13px] font-bold text-[#BFEFE9]">{t}</span></span>)}</span><span className="text-[15px] text-[#BFEFE9]">{list.length} ta chipta qatnashyapti</span></>}
        {phase === 'idle' && !wait && (g.at || !admin) && !(admin && !g.at) && <><b className="ug-beat text-[clamp(26px,7vw,42px)] leading-tight">{g.at ? 'Vaqt boshlandi!' : 'Lototron'}</b><span className="text-lg font-bold text-[#BFEFE9]">{g.at ? 'Hozir lototron aylanadi' : 'Admin aylantirganda shu yerda ko‘rasiz'}</span></>}
        {phase === 'idle' && !wait && admin && !g.at && <><b className="text-[clamp(24px,6vw,38px)] leading-tight">{list.length ? `${left.length} ta chipta` : 'Chiptalar kutilmoqda'}</b><span className="text-base text-[#BFEFE9]">Har kimda bittadan. Imkoniyat hammada teng!</span></>}
        {phase === 'mix' && <b className="ug-beat text-[clamp(26px,7vw,42px)] leading-tight">G‘olib kim bo‘ladi?</b>}
        {(phase === 'out' || phase === 'code' || phase === 'win') && <>
          <span className="text-sm font-bold text-[#BFEFE9]">Chipta raqami</span>
          <span className="flex gap-1.5" aria-label={shown >= 8 ? code : undefined}>{[...code].map((d, i) => <span key={i} className={`flex h-[52px] w-[36px] items-center justify-center rounded-xl text-[30px] font-extrabold ${i < shown ? 'ug-flip bg-[#fff] text-[#101817]' : 'bg-[#ffffff22] text-transparent'}`}>{i < shown ? d : '0'}</span>)}</span>
          {phase === 'win' && win && <span className="ug-rise mt-1 flex flex-col items-center"><span className="flex items-center gap-2 text-lg font-extrabold text-[#FFC61A]"><Gift size={30} />Tabriklaymiz!</span><b className="max-w-[92vw] break-words text-[clamp(38px,11vw,72px)] leading-[1.05]">{win.n}</b><span className="mt-1 text-lg font-bold text-[#BFEFE9]">{win.tag === mine ? 'Bu siz! ' : ''}{win.p4 ? `Telefoni oxiri: ${win.p4}` : ''}</span></span>}
        </>}
      </div>
      <div className={`relative z-20 flex min-h-[76px] w-full flex-none flex-wrap items-center justify-center gap-2 px-3 pb-[max(14px,env(safe-area-inset-bottom))] transition-opacity duration-500 ${bar && !busy ? '' : 'pointer-events-none opacity-0'}`} onClick={(e) => e.stopPropagation()}>
        {!admin ? <>{onInfo && <button onClick={onInfo} className={`${dark} h-14 bg-[#fff] text-[#101817]`}>Shartlari va chiptam</button>}<button onClick={onClose} className={`${dark} h-14 bg-[#ffffff22]`}>Yopish</button></>
        : sure ? <><span className="w-full text-center text-[15px] font-bold">{left.length} ta chiptadan bittasi tanlanadi. Natijani o‘zgartirib bo‘lmaydi.</span><button onClick={() => setSure(false)} className={`${dark} h-14 bg-[#ffffff22]`}>Yo‘q</button><button onClick={() => start(true)} className={`${dark} h-14 bg-[#FFC61A] text-[#101817]`}>Ha, boshlansin</button></>
          : <>{left.length > 0 && <button disabled={!ready || wait} onClick={() => setSure(true)} className={`${dark} h-14 bg-[#FFC61A] text-[#101817] disabled:opacity-50`}>{wins.length ? 'Yana bitta g‘olib' : 'G‘olibni aniqlash'}</button>}
            <button onClick={() => setTickets(true)} className={`${dark} h-14 bg-[#fff] text-[#101817]`}>Chiptalar ({list.length})</button>
            <button onClick={() => start(false)} className={`${dark} h-14 bg-[#ffffff22]`}>Sinab ko‘rish</button>
            {!!document.documentElement.requestFullscreen && <button aria-label={full ? 'Kichraytirish' : 'To‘liq ekran'} onClick={fullScreen} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffffff22]"><Icon name="full" /></button>}
            <button aria-label="Yopish" onClick={onClose} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffffff22]"><Icon name="close" /></button></>}
      </div>
      <canvas ref={fx} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15] h-full w-full" />
      {tickets && <div role="dialog" aria-label="Chiptalar" className="ug-stage absolute inset-0 z-40 flex flex-col">
        <div className="flex flex-none items-center gap-3 p-4"><Logo size={40} tile /><b className="min-w-0 flex-1 text-2xl leading-tight">Chiptalar: {list.length} ta</b><button aria-label="Chiptalarni yopish" onClick={() => setTickets(false)} className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-[#ffffff22]"><Icon name="close" /></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">{!list.length && <p className="text-lg text-[#BFEFE9]">Hali hech kim chipta olmagan.</p>}<div className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-2.5">{list.map(([t, e], i) => <div key={t} style={{ contentVisibility: 'auto', containIntrinsicSize: '158px 92px' }} className={`flex min-h-[92px] flex-col justify-between rounded-2xl p-3 ${wonTag(t) ? 'bg-[#FFC61A] text-[#101817]' : 'bg-[#fff] text-[#101817]'}`}><span className="flex justify-between text-[13px] font-bold text-[#4B5A57]"><span>{i + 1}</span><span>{wonTag(t) ? 'G‘olib' : e.r === 'd' ? 'Haydovchi' : 'Yo‘lovchi'}</span></span><b className="break-words text-lg leading-tight">{e.n}</b><span className="text-[15px] font-extrabold tabular-nums tracking-wide text-[#07675E]">№ {ticketNo(t)}</span></div>)}</div></div>
      </div>}
    </div>, document.body);
}
