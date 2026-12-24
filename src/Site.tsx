// SINOV SAYTI: to'rtta bo'lim (yo'lovchi, Damas, yengil taksi, admin) alohida ochiladi.
// Har birini boshqa telefon yoki kompyuterda ochsa ham, hammasi bir-birini ko'radi.
import { useEffect, useMemo, useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import Demo from './Demo';
import { sideView } from './components/cars';
import { Icon, LogoPin, Wordmark } from './components/ui';
import { cloudConnect, hasCloud, useRoom } from './live/cloud';
import { LiveProvider, newId, useLive, type Kv } from './live/LiveStore';
import type { Profile } from './live/types';

type Part = 'yolovchi' | 'damas' | 'yengil' | 'admin';
const PARTS: { k: Part; t: string; sub: string; path: string }[] = [
  { k: 'yolovchi', t: 'Yo‘lovchi', sub: 'Damas yoki taksi chaqirish', path: '/' },
  { k: 'damas', t: 'Damas haydovchisi', sub: 'Yo‘nalishda yo‘lovchi olish', path: '/' },
  { k: 'yengil', t: 'Yengil taksi haydovchisi', sub: 'Birga yoki butun mashina', path: '/' },
  { k: 'admin', t: 'Admin paneli', sub: 'Xarita, yo‘nalish va narxlar', path: '/admin' },
];
const GPS = { yolovchi: { lat: 41.4801, lng: 60.7898 }, damas: { lat: 41.4724, lng: 60.7816 }, yengil: { lat: 41.4868, lng: 60.7842 }, admin: null };

/** Har bir bo'limning xotirasi alohida: bitta telefonda ham yo'lovchi, ham haydovchi bo'lib kirish mumkin. */
const mem = new Map<string, string>();
function partKv(part: Part): Kv {
  const k = (x: string) => `shaharga-${part}-${x}`;
  return {
    get: (x) => { try { return localStorage.getItem(k(x)) ?? mem.get(k(x)) ?? null; } catch { return mem.get(k(x)) ?? null; } },
    set: (x, v) => { if (v == null) mem.delete(k(x)); else mem.set(k(x), v); try { if (v == null) localStorage.removeItem(k(x)); else localStorage.setItem(k(x), v); } catch { /* */ } },
  };
}
/** Haydovchi formasi namuna bilan to'ldirilgan turadi: tekshirib «Kirish» bosiladi. */
function seed(part: Part, kv: Kv) {
  if ((part !== 'damas' && part !== 'yengil') || kv.get('urganchga-last-driver')) return;
  const n = String(100 + Math.floor(Math.random() * 900));
  const p: Profile = part === 'damas'
    ? { id: newId('d'), name: 'Sardor', role: 'driver', vehicle: 'damas', color: 'oq', plate: `90 A ${n} BC`, capacity: 6 }
    : { id: newId('d'), name: 'Aziz', role: 'driver', vehicle: 'yengil', color: 'kumush', plate: `90 Y ${n} AA`, capacity: 4 };
  kv.set('urganchga-last-driver', JSON.stringify(p));
}
const fromHash = () => { const h = location.hash.slice(1); return PARTS.some((p) => p.k === h) || h === 'hammasi' ? (h as Part | 'hammasi') : null; };

export default function Site() {
  const [part, setPart] = useState(fromHash);
  useEffect(() => { const f = () => setPart(fromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const go = (p: Part | 'hammasi' | null) => { setPart(p); try { if (p) location.hash = p; else history.replaceState(null, '', location.pathname + location.search); } catch { /* */ } };
  if (part === 'hammasi') return <div className="flex h-full flex-col bg-navy"><Bar title="Hammasi bitta oynada" onBack={() => go(null)} /><div className="min-h-0 flex-1"><Demo /></div></div>;
  if (part) return <One key={part} part={part} onBack={() => go(null)} onAll={() => go('hammasi')} />;
  return <Choose onPick={go} />;
}

function Bar({ title, onBack, right }: { title: string; onBack: () => void; right?: React.ReactNode }) {
  return (
    <div className="flex h-11 flex-none items-center gap-2 bg-navy pl-1 pr-3 text-white">
      <button onClick={onBack} className="flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-bold"><Icon name="back" size={18} />Bo‘limlar</button>
      <b className="min-w-0 flex-1 truncate text-center text-sm">{title}</b>
      <span className="min-w-[72px] text-right text-[13px] font-semibold text-[#C9D6F2]">{right}</span>
    </div>
  );
}

function Choose({ onPick }: { onPick: (p: Part | 'hammasi') => void }) {
  const [cloud, setCloud] = useState(true);
  useEffect(() => { const t = setTimeout(() => setCloud(hasCloud()), 1500); return () => clearTimeout(t); }, []);
  return (
    <div className="h-full overflow-y-auto bg-navy text-white">
      <div className="mx-auto flex min-h-full max-w-[920px] flex-col justify-center gap-6 px-4 py-6">
        <div className="flex items-center gap-4"><LogoPin size={60} /><div><h1 className="text-[34px] leading-none"><Wordmark /></h1><p className="mt-1.5 text-[15px] text-[#C9D6F2]">Qaysi bo‘limni ochasiz?</p></div></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {PARTS.map((p) => (
            <button key={p.k} onClick={() => onPick(p.k)} className="flex min-h-[92px] items-center gap-4 rounded-[20px] bg-white p-4 text-left text-ink hover:bg-brand-soft">
              <span className="flex h-[60px] w-[84px] flex-none items-center justify-center rounded-2xl bg-[#EDF2FA] text-brand">
                {p.k === 'damas' || p.k === 'yengil' ? <span aria-hidden="true" className="block h-[42px] w-[72px]" dangerouslySetInnerHTML={{ __html: sideView(p.k, p.k === 'yengil' ? 'sariq' : 'oq') }} /> : <Icon name={p.k === 'admin' ? 'map' : 'user'} size={32} />}
              </span>
              <span className="min-w-0 flex-1 leading-tight"><b className="block text-lg">{p.t}</b><span className="mt-1 block text-sm text-ink-2">{p.sub}</span></span>
              <Icon name="next" className="flex-none text-ink-3" />
            </button>
          ))}
        </div>
        <p className="text-[15px] leading-relaxed text-[#C9D6F2]">{cloud
          ? 'Shu sahifani telefonda ham, kompyuterda ham oching va har birida boshqa bo‘limni tanlang. Masalan, telefonda yo‘lovchi, kompyuterda Damas haydovchisi. Ular bir-birini ko‘radi.'
          : 'Umumiy xotira ulanmadi. Quyidagi tugma orqali hammasini bitta oynada sinab ko‘ring.'}</p>
        <button onClick={() => onPick('hammasi')} className="h-14 rounded-2xl border-2 border-white/30 px-5 text-base font-extrabold">Hammasini bitta oynada ko‘rish</button>
      </div>
    </div>
  );
}

function One({ part, onBack, onAll }: { part: Part; onBack: () => void; onAll: () => void }) {
  const [fail, setFail] = useState<string | null>(null);
  const kv = useMemo(() => { const k = partKv(part); seed(part, k); return k; }, [part]);
  const connect = useMemo(() => cloudConnect(setFail), []);
  const p = PARTS.find((x) => x.k === part)!;
  const start = p.k === 'admin' ? '/admin' : kv.get('urganchga-profile') ? '/' : p.k === 'yolovchi' ? '/kirish/passenger' : '/kirish/driver';
  return (
    <LiveProvider connect={connect} kv={kv} fixedGps={GPS[part]} demo>
      <div className="flex h-full flex-col">
        <Bar title={p.t} onBack={onBack} right={<Others part={part} />} />
        {fail && <div role="alert" className="flex flex-none items-center gap-3 bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink"><span className="flex-1">{fail === 'no_db' ? 'Umumiy xotira ulanmadi. Sahifani Claude hisobingizga kirib oching.' : 'Oxirgi o‘zgarish saqlanmadi. Sahifani yangilang.'}</span>{fail === 'no_db' ? <button onClick={onAll} className="h-10 flex-none rounded-lg bg-white px-3 font-extrabold">Bitta oynada</button> : <button aria-label="Yopish" onClick={() => setFail(null)} className="h-10 w-10 flex-none"><Icon name="close" size={16} /></button>}</div>}
        <div className="relative isolate min-h-0 flex-1 overflow-hidden bg-white"><MemoryRouter initialEntries={[start]}><App /></MemoryRouter></div>
      </div>
    </LiveProvider>
  );
}

/** Hozir ochiq turgan boshqa qurilmalar soni */
function Others({ part }: { part: Part }) {
  const { status } = useLive();
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    let off: (() => void) | null = null, dead = false;
    useRoom().then((r) => { if (!r || dead) return; r.presence({ part }).catch(() => {}); off = r.onPeers((c) => setN(c.peers.filter((x) => !x.sameTab).length), () => setN(null)); });
    return () => { dead = true; off?.(); };
  }, [part]);
  if (status !== 'ulandi') return <>{status === 'ulanmoqda' ? 'Ulanmoqda…' : 'Uzildi'}</>;
  return <>{n ? `Yana ${n} ta ochiq` : 'Ulandi'}</>;
}
