// HAYDOVCHI: online/offline, xaritada kutayotgan yo'lovchilar (yashil — bo'sh, sariq — boshqasi olgan),
// taklifni qabul/rad qilish, yo'lovchiga marshrut, avtomatik "yetib keldim", "Ketdik", yakunlash.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LiveMap, type Mark } from '../components/LiveMap';
import { Icon } from '../components/ui';
import { ARRIVE_METERS } from '../live/config';
import { commission, isLive, nextTarget, seatsInUse } from '../live/dispatch';
import { advanceAlong, fmtKm, fmtMin, meters, route, som, type RouteResult } from '../live/geo';
import { alertBeep, useGps } from '../live/location';
import { useLive } from '../live/LiveStore';
import { autoDirection, whereLabel } from '../live/places';
import type { Direction, LatLng, OrderView } from '../live/types';

const DIR_KEY = 'ug-driver-dir';
const EARN_KEY = 'ug-driver-earn';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } };

export default function Haydovchi() {
  const nav = useNavigate();
  const live = useLive();
  const { profile, orders, drivers, cfg, now, status } = live;
  const gps = useGps();
  const [online, setOnline] = useState(true);
  const [dir, setDir] = useState<Direction>((get(DIR_KEY) as Direction) || 'toCity');
  const [sim, setSim] = useState(false);
  const [simPos, setSimPos] = useState<LatLng | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placingStop, setPlacingStop] = useState(false);
  const [autoDir, setAutoDir] = useState(get('ug-driver-autodir') !== '0');
  const [sel, setSel] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [rt, setRt] = useState<RouteResult | null>(null);
  const [centerKey, setCenterKey] = useState(0);
  const [more, setMore] = useState(false);
  const [earn, setEarn] = useState<Record<string, number>>(() => { try { return JSON.parse(get(EARN_KEY) || '{}'); } catch { return {}; } });

  useEffect(() => { if (!profile || profile.role !== 'driver') nav('/', { replace: true }); }, [profile, nav]);
  const me = profile!;
  const isDamas = me?.vehicle === 'damas';
  const pos: LatLng | null = sim ? simPos ?? gps.pos : gps.pos;
  const capacity = me?.capacity ?? 6;

  const jobs = orders.filter((o) => o.assign?.driverId === me?.id && (o.state === 'taken' || o.state === 'arrived' || o.state === 'riding'));
  const used = seatsInUse(me?.id ?? '', orders);
  const free = Math.max(0, capacity - used);
  const target = nextTarget(jobs);

  // Yo'nalish avtomatik: Urganchda bo'lsa — mahallaga, mahallada bo'lsa — Urganchga
  useEffect(() => {
    if (!isDamas || !autoDir || !pos) return;
    const d = autoDirection(pos);
    if (d !== dir) { setDir(d); set(DIR_KEY, d); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos?.lat, pos?.lng, autoDir]);

  const ordersRef = useRef(orders);
  ordersRef.current = orders;
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 3500); };

  // Joylashuvni serverga yuborish (online bo'lsa har 3 soniyada)
  useEffect(() => {
    if (!me || !pos) return;
    const send = () => live.publishDriver({ id: me.id, name: me.name, vehicle: me.vehicle!, plate: me.plate ?? '', capacity, free, dir: isDamas ? dir : undefined, homeStop: me.homeStop, districtId: isDamas ? me.districtId : undefined, mahalla: me.mahalla, lat: pos.lat, lng: pos.lng, online, ts: Date.now() });
    send();
    const t = setInterval(send, 3000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id, pos?.lat, pos?.lng, online, free, dir]);

  // Menga kelgan taklif
  const offered = orders.find((o) => o.state === 'waiting' && o.offer?.to === me?.id && now < (o.offer?.until ?? 0) && !o.declined.includes(me.id));
  const beeped = useRef<string>('');
  useEffect(() => {
    if (offered && online && beeped.current !== offered.id) { beeped.current = offered.id; alertBeep(); setSel(offered.id); }
  }, [offered?.id, online]);

  // Marshrut: keyingi yo'lovchiga yoki manzilga
  const tgtPlace = target ? (target.kind === 'pickup' ? target.order.pickup : target.order.drop) : null;
  useEffect(() => {
    let off = false;
    if (!pos || !tgtPlace) { setRt(null); return; }
    route(pos, tgtPlace).then((r) => !off && setRt(r));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.order.id, target?.kind, sim ? 0 : Math.round((pos?.lat ?? 0) * 500), sim ? 0 : Math.round((pos?.lng ?? 0) * 500), !!pos]);

  // Avtomatik "Yetib keldim": yo'lovchiga 70 m qolganda
  useEffect(() => {
    if (!pos) return;
    for (const j of jobs) {
      if (j.state === 'taken' && meters(pos, j.pickup) < ARRIVE_METERS && j.assign) {
        live.publishAssign({ ...j.assign, status: 'arrived' });
        alertBeep();
        flash(`${j.pname} ga "Yetib keldim" xabari yuborildi`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos?.lat, pos?.lng, jobs.map((j) => j.state).join()]);

  // Bekor qilingan yo'lovchini bildirish
  const prevJobs = useRef<string[]>([]);
  useEffect(() => {
    const mine = orders.filter((o) => o.assign?.driverId === me?.id);
    for (const o of mine) if (o.state === 'cancelled' && prevJobs.current.includes(o.id)) { flash(`${o.pname} buyurtmani bekor qildi`); alertBeep(); }
    prevJobs.current = jobs.map((j) => j.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);

  // SINOV REJIMI: mashina marshrut bo'ylab o'zi yuradi (uydan turib sinash uchun)
  const gpsRef = useRef(gps.pos);
  gpsRef.current = gps.pos;
  const rtRef = useRef(rt);
  rtRef.current = rt;
  useEffect(() => {
    if (!sim) return;
    const t = setInterval(() => {
      setSimPos((p) => {
        const start = p ?? gpsRef.current;
        const r = rtRef.current;
        if (!start || !r) return start;
        return advanceAlong(r.points, start, 60); // ~ tezlashtirilgan harakat (soniyasiga 60 m)
      });
    }, 1000);
    return () => clearInterval(t);
  }, [sim]);

  function accept(o: OrderView) {
    if (o.seats > free) return flash(`Joy yetmaydi: ${o.seats} kishi, sizda ${free} bo‘sh o‘rin`);
    live.publishAssign({ orderId: o.id, driverId: me.id, driverName: me.name, plate: me.plate ?? '', vehicle: me.vehicle!, status: 'taken', ts: Date.now() });
    setSel(null);
    setTimeout(() => {
      const cur = ordersRef.current.find((x) => x.id === o.id);
      if (cur?.assign && cur.assign.driverId !== me.id) flash('Bu yo‘lovchini boshqa haydovchi oldi');
    }, 1500);
  }
  function decline(o: OrderView) {
    live.publishDecline(o.id, me.id);
    setSel(null);
  }
  function finish(o: OrderView) {
    if (!o.assign) return;
    live.publishAssign({ ...o.assign, status: 'done' });
    const next = { ...earn, [o.id]: o.price };
    setEarn(next);
    set(EARN_KEY, JSON.stringify(next));
  }

  // Xaritada qaysi yo'lovchilar ko'rinadi
  const visible = orders.filter((o) => {
    if (o.vehicle !== me?.vehicle) return false;
    if (o.assign?.driverId === me?.id) return o.state !== 'done' && o.state !== 'cancelled';
    if (isDamas) return (o.state === 'waiting' || o.state === 'taken' || o.state === 'arrived') && (!o.dir || o.dir === dir) && (!o.districtId || !me.districtId || o.districtId === me.districtId);
    return o.state === 'waiting' && o.offer?.to === me?.id; // yengil avto faqat o'ziga kelgan taklifni ko'radi
  });

  const marks = useMemo<Mark[]>(() => {
    const m: Mark[] = [];
    if (pos) m.push({ id: 'me', ...pos, kind: me?.vehicle ?? 'damas' });
    if (isDamas) m.push({ id: 'stop', lat: cfg.cityStop.lat, lng: cfg.cityStop.lng, kind: 'stop', label: 'Shahar bekati' });
    if (isDamas && me.homeStop) m.push({ id: 'home', lat: me.homeStop.lat, lng: me.homeStop.lng, kind: 'stop', label: me.homeStop.label });
    for (const o of visible) {
      const mine = o.assign?.driverId === me.id;
      if (mine) {
        if (o.state === 'riding') m.push({ id: 'drop' + o.id, ...o.drop, kind: 'drop' });
        else m.push({ id: 'o' + o.id, ...o.pickup, kind: 'pass-blue', label: String(o.seats), onClick: () => setSel(o.id) });
      } else {
        m.push({ id: 'o' + o.id, ...o.pickup, kind: o.state === 'waiting' ? 'pass-green' : 'pass-yellow', label: String(o.seats), onClick: () => setSel(o.id) });
      }
    }
    // Boshqa haydovchilar (kulrang emas — kichik belgi)
    for (const d of drivers) if (d.id !== me?.id && isLive(d, now) && d.vehicle === me?.vehicle) m.push({ id: 'dv' + d.id, lat: d.lat, lng: d.lng, kind: d.vehicle });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, visible.map((o) => o.id + o.state).join(), drivers, now, dir]);

  const selected = orders.find((o) => o.id === sel) ?? null;
  const todayDone = Object.values(earn);
  const income = todayDone.reduce((a, b) => a + b, 0);

  if (!me) return null;

  return (
    <div className="relative mx-auto h-[100dvh] w-full max-w-[520px] overflow-hidden bg-[#EAF0F7]">
      <LiveMap marks={marks} route={rt?.points ?? null} routeColor="#16a34a" fitKey={target ? `${target.order.id}:${target.kind}` : null} bottomPad={300}
        onMapClick={(p) => {
          if (placingStop) { live.setProfile({ ...me, homeStop: { ...p, label: `${me.mahalla ?? whereLabel(p)} bekati` } }); if (me.mahallaId && !live.mfyCoords[me.mahallaId]) live.publishMfyCoord(me.mahallaId, p); setPlacingStop(false); flash('Asosiy bekat saqlandi'); return; }
          if (placing) { setSimPos(p); setSim(true); setPlacing(false); }
        }}
        centerOn={pos ? { ...pos, key: centerKey || 'first', zoom: centerKey ? 15 : 13 } : null} />

      <div className="absolute left-3 right-3 top-3 z-[500] flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <button onClick={() => setOnline(!online)} className={`flex h-12 flex-1 items-center justify-between rounded-2xl px-4 text-white shadow-md ${online ? 'bg-[#15803D]' : 'bg-navy'}`}>
            <span className="flex flex-col items-start leading-tight"><span className="text-base font-extrabold">{online ? 'Online' : 'Offline'}</span><span className="text-[11px] font-semibold opacity-90">{me.name} · {me.plate} · bo‘sh {free}/{capacity}</span></span>
            <span className={`flex h-7 w-12 items-center rounded-full px-0.5 ${online ? 'justify-end bg-[#14532D]' : 'justify-start bg-navy-3'}`}><span className="h-6 w-6 rounded-full bg-white" /></span>
          </button>
          <button aria-label="Mening joylashuvim" onClick={() => setCenterKey(Date.now())} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand shadow-md"><Icon name="locate" /></button>
        </div>
        {isDamas && (
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white p-1 shadow-md">
            {([['toCity', 'Mahalladan → Urganchga'], ['toMahalla', 'Urganchdan → Mahallaga']] as const).map(([d, l]) => (
              <button key={d} onClick={() => { setDir(d); set(DIR_KEY, d); setAutoDir(false); set('ug-driver-autodir', '0'); }} className={`h-9 rounded-xl text-xs font-extrabold ${dir === d ? 'bg-brand text-white' : 'text-ink-2'}`}>{l}</button>
            ))}
            <button onClick={() => { const v = !autoDir; setAutoDir(v); set('ug-driver-autodir', v ? '1' : '0'); }} className="col-span-2 h-7 rounded-lg text-[11px] font-bold text-ink-2">
              {autoDir ? '✓ Yo‘nalish joylashuvga qarab avtomatik' : 'Qo‘lda tanlangan · avtomatikni yoqish'}
            </button>
          </div>
        )}
        {status !== 'ulandi' && <div className="rounded-xl bg-red-600 px-3 py-1.5 text-center text-xs font-bold text-white">Serverga ulanish yo‘q — internetni tekshiring</div>}
        {gps.error && !sim && <div className="rounded-xl bg-gold-soft px-3 py-1.5 text-xs font-semibold text-gold-ink">{gps.error}</div>}
        {placingStop && <div className="rounded-xl bg-navy px-3 py-2 text-center text-sm font-bold text-white">Kartada mahalladagi asosiy bekatingizni bosing</div>}
        {placing && <div className="rounded-xl bg-navy px-3 py-2 text-center text-sm font-bold text-white">Xaritada mashina turgan joyni bosing</div>}
        {toast && <div className="rounded-xl bg-navy px-3 py-2 text-center text-sm font-bold text-white" role="status">{toast}</div>}
      </div>

      <div className="absolute bottom-0 left-0 right-0 z-[600] max-h-[42%] overflow-y-auto rounded-t-[26px] bg-white px-4 pb-5 pt-2 shadow-[0_-6px_24px_rgba(11,31,77,0.15)]">
        <div className="mx-auto mb-2 h-[5px] w-11 rounded bg-line" />

        {isDamas && !me.homeStop && !placingStop && (
          <div className="mb-2 flex flex-col gap-2 rounded-2xl border-2 border-gold bg-gold-soft p-3">
            <span className="text-sm font-extrabold text-gold-ink">{me.mahalla ? `${me.mahalla}dagi` : 'Mahalladagi'} asosiy bekatingizni belgilang</span>
            <span className="text-xs text-gold-ink">Yo‘lovchilar Damasni shu bekatda kutadi. Kartada bekat joyini bosasiz.</span>
            <button onClick={() => setPlacingStop(true)} className="h-11 rounded-xl bg-navy text-sm font-extrabold text-white">Bekatni kartada belgilash</button>
          </div>
        )}

        {selected && selected.state === 'waiting' && selected.assign?.driverId !== me.id && (
          <Card tone={selected.offer?.to === me.id ? 'gold' : 'green'}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold">{selected.offer?.to === me.id ? 'SIZGA TAKLIF · ' + Math.max(0, Math.round(((selected.offer?.until ?? 0) - now) / 1000)) + ' s' : 'KUTAYOTGAN YO‘LOVCHI'}</span>
              <span className="text-lg font-extrabold">{som(selected.price)}</span>
            </div>
            <span className="text-xl font-extrabold">{selected.seats} kishi</span>
            <span className="text-[13px] text-ink-2">{selected.pickup.label} → {selected.drop.label}{pos ? ` · sizdan ${fmtKm(meters(pos, selected.pickup))}` : ''}</span>
            {selected.seats > free && <span className="text-xs font-bold text-red-700">Sizda {free} bo‘sh o‘rin — sig‘maydi</span>}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => (selected.offer?.to === me.id ? decline(selected) : setSel(null))} className="h-12 rounded-xl border-[1.5px] border-line bg-white font-extrabold text-red-700">{selected.offer?.to === me.id ? 'Rad etish' : 'Yopish'}</button>
              <button onClick={() => accept(selected)} disabled={selected.seats > free || !online} className="h-12 rounded-xl bg-brand font-extrabold text-white disabled:opacity-40">Qabul qilish</button>
            </div>
          </Card>
        )}
        {selected && selected.state !== 'waiting' && selected.assign?.driverId !== me.id && (
          <Card tone="gold"><span className="font-extrabold">Bu yo‘lovchini boshqa haydovchi olgan ({selected.seats} kishi)</span><button onClick={() => setSel(null)} className="text-sm font-bold underline">Yopish</button></Card>
        )}

        {target && rt && (
          <div className="mb-2 flex items-center justify-between rounded-2xl bg-green-50 px-3 py-2.5">
            <span className="flex flex-col"><span className="text-xs font-extrabold text-green-800">{target.kind === 'pickup' ? 'YO‘LOVCHIGA BORING' : 'MANZILGA BORING'}</span><span className="text-sm font-bold">{target.kind === 'pickup' ? target.order.pname : target.order.drop.label}</span></span>
            <span className="text-right text-sm font-extrabold">{fmtKm(rt.meters)}<br /><span className="text-xs text-ink-2">~{fmtMin(rt.seconds)}</span></span>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {jobs.map((j) => (
            <div key={j.id} className="flex flex-col gap-2 rounded-2xl border-[1.5px] border-[#E6ECF5] p-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold">{j.pname} · {j.seats} kishi</span>
                <span className="text-sm font-extrabold">{som(j.price)}</span>
              </div>
              <span className="text-xs text-ink-2">{j.state === 'taken' ? 'Yo‘lovchiga ketyapsiz' : j.state === 'arrived' ? 'Yetib keldingiz — yo‘lovchi o‘tirgach «Ketdik»' : `Manzilga: ${j.drop.label}`}</span>
              {j.state === 'taken' && <button onClick={() => j.assign && live.publishAssign({ ...j.assign, status: 'arrived' })} className="h-11 rounded-xl bg-[#F1F5FC] text-sm font-extrabold">Yetib keldim</button>}
              {j.state === 'arrived' && <button onClick={() => j.assign && live.publishAssign({ ...j.assign, status: 'riding' })} className="h-12 rounded-xl bg-brand text-base font-extrabold text-white">KETDIK</button>}
              {j.state === 'riding' && (
                <button onClick={() => finish(j)} className={`h-12 rounded-xl text-base font-extrabold ${pos && meters(pos, j.drop) < 150 ? 'bg-green-600 text-white' : 'bg-[#F1F5FC]'}`}>Safarni yakunlash</button>
              )}
            </div>
          ))}
          {jobs.length === 0 && !selected && (
            <p className="rounded-2xl bg-bg px-3 py-3 text-sm text-ink-2">
              {online ? (isDamas ? 'Xaritadagi yashil nuqtalar — sizning yo‘nalishingizda kutayotgan yo‘lovchilar. Ustiga bosing.' : 'Yaqin atrofdagi yo‘lovchi chaqirsa, sizga xabar keladi.') : 'Siz offline — buyurtmalar kelmaydi.'}
            </p>
          )}
        </div>

        <button onClick={() => setMore(!more)} className="mt-2 w-full rounded-xl bg-bg py-2 text-sm font-extrabold text-ink-2">{more ? 'Yopish ▲' : 'Daromad va sinov rejimi ▼'}</button>
        {more && (
          <>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Stat n={String(todayDone.length)} l="Bajarilgan" />
            <Stat n={som(income)} l="Daromad" />
            <Stat n={som(commission(income, cfg.commissionPct))} l={`Komissiya ${cfg.commissionPct}%`} />
          </div>
  
          <div className="mt-3 rounded-2xl border border-dashed border-gold bg-gold-soft p-3 text-xs text-gold-ink">
            <b>Sinov rejimi</b> (uydan turib sinash uchun): mashina o‘zi marshrut bo‘ylab tezlashtirilgan holda yuradi.
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={() => setSim(!sim)} className={`rounded-lg px-3 py-2 font-extrabold ${sim ? 'bg-navy text-white' : 'bg-white'}`}>{sim ? 'Sinov harakati: YOQILGAN' : 'Sinov harakatini yoqish'}</button>
              <button onClick={() => setPlacing(true)} className="rounded-lg bg-white px-3 py-2 font-extrabold">Joyimni xaritada belgilash</button>
              {isDamas && <button onClick={() => setPlacingStop(true)} className="rounded-lg bg-white px-3 py-2 font-extrabold">Mahalla bekatini o‘zgartirish</button>}
            </div>
          </div>
          </>
        )}
        <button onClick={() => { live.publishDriver({ id: me.id, name: me.name, vehicle: me.vehicle!, plate: me.plate ?? '', capacity, free, lat: pos?.lat ?? 0, lng: pos?.lng ?? 0, online: false, ts: Date.now() }); live.setProfile(null); nav('/', { replace: true }); }} className="mt-3 w-full text-sm font-bold text-ink-3 underline">Chiqish</button>
      </div>
    </div>
  );
}

function Card({ tone, children }: { tone: 'gold' | 'green'; children: ReactNode }) {
  return <div className={`mb-2 flex flex-col gap-2 rounded-2xl border-2 p-3 ${tone === 'gold' ? 'border-gold bg-[#FFFBEB]' : 'border-green-600 bg-green-50'}`}>{children}</div>;
}
function Stat({ n, l }: { n: string; l: string }) {
  return <div className="rounded-xl bg-bg px-1 py-2"><div className="text-sm font-extrabold">{n}</div><div className="text-[11px] font-semibold text-ink-2">{l}</div></div>;
}
