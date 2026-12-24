// DEMO SAHIFA: bitta oynada uchta "telefon" va admin. Serversiz ishlaydi: hammasi shu sahifaning ichida.
// Yig'ish: npm run demo
import { useEffect, useMemo, useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { LiveProvider, memoryKv, useLive } from './live/LiveStore';
import { DEFAULT_CONFIG, SAMPLE_LINES } from './live/config';
import { localBus } from './live/transport';
import type { Plan, Profile } from './live/types';

const damas: Profile = { id: 'demo-damas', name: 'Sardor', role: 'driver', vehicle: 'damas', plate: '90 A 123 BC', capacity: 6, lineId: 'l1', phone: '+998901112233' };
const yengil: Profile = { id: 'demo-yengil', name: 'Aziz', role: 'driver', vehicle: 'yengil', color: 'kumush', model: 'Chevrolet Tracker', plate: '90 Y 456 AA', capacity: 4, lineId: 'l1', phone: '+998904445566' };
const kv = (p?: Profile) => memoryKv(p ? { 'urganchga-profile': JSON.stringify(p), ['urganchga-last-' + p.role]: JSON.stringify(p) } : {});
const TABS = [
  { k: 'y', t: 'Yo‘lovchi', gps: { lat: 41.4801, lng: 60.7898 }, kv: kv(), path: '/' },
  { k: 'd', t: 'Damas', gps: { lat: 41.4724, lng: 60.7816 }, kv: kv(damas), path: '/haydovchi' },
  { k: 't', t: 'Yengil', gps: { lat: 41.4868, lng: 60.7842 }, kv: kv(yengil), path: '/haydovchi' },
  { k: 'a', t: 'Admin', gps: null, kv: kv(), path: '/admin' },
];

/** Boshqa "telefon"da harakat kerak bo'lsa, uning yorlig'ida nuqta yonadi. */
function Watch({ on }: { on: (v: boolean) => void }) {
  const { orders, profile, now } = useLive();
  const v = !!profile && orders.some((o) => (profile.role === 'driver'
    ? o.state === 'waiting' && o.offer?.to === profile.id && now < o.offer.until
    : o.pid === profile.id && o.state === 'arrived'));
  useEffect(() => on(v), [v]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Namuna rejali reyslar: ro'yxat bo'sh ko'rinmasin. */
function samples(): Record<string, unknown> {
  const t = (day: number, h: number) => { const d = new Date(); d.setDate(d.getDate() + day); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const p = (id: string, x: Partial<Plan>): Plan => ({ id, driverId: 'namuna-' + id, driverName: 'Jasur', plate: '90 C 321 CA', vehicle: 'damas', capacity: 6, lineId: 'l1', dir: 'toCity', at: t(1, 6), ts: Date.now(), ...x });
  const b = (id: string, label: string, lat: number, lng: number) => ({ id, lineId: 'l1', label, lat, lng, by: 'demo-damas', byName: 'Sardor', ts: Date.now() });
  return { cfg: { ...DEFAULT_CONFIG, lines: SAMPLE_LINES }, 'stp/n1': b('n1', '1-namuna bekat', 41.4815, 60.76388), 'stp/n2': b('n2', '2-namuna bekat', 41.48836, 60.7544), 'pln/s1': p('s1', { block: [1, 2, 3] }), 'pln/s2': p('s2', { driverName: 'Umid', plate: '90 K 777 AB', vehicle: 'yengil', color: 'qizil', capacity: 4, at: t(1, 7), block: [1] }), 'pln/s3': p('s3', { driverName: 'Rustam', plate: '90 D 555 BA', dir: 'toMahalla', at: t(1, 17), block: [2] }), 'pln/s4': p('s4', { driverName: 'Farhod', plate: '90 F 202 AC', lineId: 'l4', at: t(1, 8) }) };
}

export default function Demo() {
  const bus = useMemo(() => localBus(samples()), []);
  const [tab, setTab] = useState('y');
  const [admin, setAdmin] = useState(false);
  const [dot, setDot] = useState<Record<string, boolean>>({});
  return (
    <div className="flex h-full flex-col bg-hair">
      <div role="tablist" className="grid flex-none grid-cols-4 gap-1 p-1.5 lg:hidden">
        {TABS.map((x) => <button key={x.k} role="tab" aria-selected={tab === x.k} onClick={() => { setTab(x.k); if (x.k === 'a') setAdmin(true); }} className={`relative h-11 rounded-xl text-sm font-extrabold ${tab === x.k ? 'bg-white text-navy' : 'text-ink-2'}`}>{x.t}{dot[x.k] && tab !== x.k && <span className="absolute right-2 top-1.5 h-3 w-3 animate-pulse rounded-full bg-gold" />}</button>)}
      </div>
      <div role="tablist" className="hidden flex-none gap-1 p-2 pb-0 lg:flex">
        {([['y', 'Telefonlar'], ['a', 'Admin paneli']] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={(tab === 'a') === (k === 'a')} onClick={() => { setTab(k); if (k === 'a') setAdmin(true); }} className={`h-10 rounded-xl px-5 text-sm font-extrabold ${(tab === 'a') === (k === 'a') ? 'bg-white text-navy' : 'text-ink-2'}`}>{t}</button>)}
      </div>
      {/* Telefonda bittasi ko'rinadi, kompyuterda uchtasi yonma-yon */}
      <div className="relative min-h-0 flex-1 lg:grid lg:grid-cols-3 lg:gap-3 lg:p-3">
        {TABS.filter((x) => x.k !== 'a' || admin).map((x) => (
          <div key={x.k} className={`absolute inset-0 isolate overflow-hidden bg-white ${tab === x.k ? 'z-10' : x.k === 'a' || tab === 'a' ? 'invisible' : 'invisible lg:visible'} ${x.k === 'a' ? 'lg:inset-2 lg:rounded-2xl' : 'lg:relative lg:rounded-2xl'}`}>
            <LiveProvider connect={bus} kv={x.kv} fixedGps={x.gps} demo>
              <Watch on={(v) => setDot((d) => ({ ...d, [x.k]: v }))} />
              <MemoryRouter initialEntries={[x.path]}><App /></MemoryRouter>
            </LiveProvider>
          </div>
        ))}
      </div>
    </div>
  );
}
