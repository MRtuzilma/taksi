// YO'LOVCHI: xaritada minish va tushish joyini belgilash, chaqirish, haydovchini kuzatish, "Ketdik".
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LiveMap, type Mark } from '../components/LiveMap';
import { Icon } from '../components/ui';
import { CAPACITY, OFFER_SECONDS } from '../live/config';
import { damasPrice, isLive, nextOfferTarget, yengilPrice } from '../live/dispatch';
import { fmtKm, fmtMin, meters, route, som, type RouteResult } from '../live/geo';
import { alertBeep, useGps } from '../live/location';
import { newId, useLive } from '../live/LiveStore';
import { autoDirection, placesByDistance, whereLabel } from '../live/places';
import type { Direction, LatLng, Place, VehicleType } from '../live/types';

const MY_ORDER = 'ug-my-order';
const HOME = 'ug-home';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* */ } };

export default function Yolovchi() {
  const nav = useNavigate();
  const live = useLive();
  const { profile, drivers, orders, cfg, now, status } = live;
  const gps = useGps();

  const [vehicle, setVehicle] = useState<VehicleType>('damas');
  const [dir, setDir] = useState<Direction>('toCity');
  const [seats, setSeats] = useState(1);
  const [pickup, setPickup] = useState<Place | null>(null);
  const [drop, setDrop] = useState<Place | null>(null);
  const [mode, setMode] = useState<'pickup' | 'drop' | null>(null);
  const [preview, setPreview] = useState<RouteResult | null>(null);
  const [driverRoute, setDriverRoute] = useState<RouteResult | null>(null);
  const [myId, setMyId] = useState<string | null>(read(MY_ORDER));
  const [home, setHome] = useState<Place | null>(() => { try { return JSON.parse(read(HOME) || 'null'); } catch { return null; } });
  const [centerKey, setCenterKey] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => { if (!profile || profile.role !== 'passenger') nav('/', { replace: true }); }, [profile, nav]);
  const [pickList, setPickList] = useState(false);
  // Birinchi GPS: Urganchda bo'lsa yo'nalish "Urganchdan → Mahallaga", aks holda "Mahalladan → Urganchga"
  const dirSet = useRef(false);
  useEffect(() => {
    if (gps.pos && !dirSet.current) { dirSet.current = true; setDir(autoDirection(gps.pos)); }
  }, [gps.pos]);
  const needMahalla = !!profile && !profile.mahalla;

  const my = orders.find((o) => o.id === myId) ?? null;
  const active = my && my.state !== 'cancelled' ? my : null;
  const stop = cfg.cityStop;

  // Damas: Urganchga ketayotganda tushish joyi — shahardagi Damas bekati; qaytishda minish joyi — o'sha bekat.
  const effPickup: Place | null = vehicle === 'damas' && dir === 'toMahalla' ? stop : pickup ?? (gps.pos ? { ...gps.pos, label: 'Turgan joyim (GPS)' } : null);
  const effDrop: Place | null = vehicle === 'damas' && dir === 'toCity' ? stop : drop;
  const maxSeats = CAPACITY[vehicle];

  // Narx uchun yo'l bo'yicha marshrut
  useEffect(() => {
    let off = false;
    if (!effPickup || !effDrop || active) { setPreview(null); return; }
    route(effPickup, effDrop).then((r) => !off && setPreview(r));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effPickup?.lat, effPickup?.lng, effDrop?.lat, effDrop?.lng, !!active]);

  const price = vehicle === 'damas' ? damasPrice(seats, cfg.damasSeat) : preview ? yengilPrice(preview.meters, cfg.yengilPerKm, cfg.yengilMin) : null;

  function callCar() {
    if (!profile || !effPickup || !effDrop || price == null) return;
    const id = newId('o');
    live.publishOrder({
      id, pid: profile.id, pname: profile.name, vehicle, seats,
      dir: vehicle === 'damas' ? dir : undefined,
      pickup: effPickup, drop: effDrop,
      km: Math.round((preview?.meters ?? meters(effPickup, effDrop)) / 100) / 10,
      price, status: 'open', ts: Date.now(),
    });
    write(MY_ORDER, id);
    setMyId(id);
    setMode(null);
  }

  // NAVBAT BILAN TAKLIF: eng yaqin mos haydovchiga, rad etsa yoki javob bermasa — keyingisiga.
  const lastSent = useRef<string>('');
  useEffect(() => {
    if (!active || active.state !== 'waiting') return;
    const of = active.offer;
    const declined = [...active.declined];
    if (of?.to && now >= of.until && !declined.includes(of.to)) {
      live.publishDecline(active.id, of.to); // javob bermadi — rad etgan hisoblanadi
      declined.push(of.to);
    }
    const cur = of?.to ? drivers.find((d) => d.id === of.to) : null;
    const curOk = cur && now < (of?.until ?? 0) && !declined.includes(cur.id) && isLive(cur, now);
    if (curOk) return;
    const target = nextOfferTarget(active, drivers, declined, now);
    const key = `${active.id}:${target?.id ?? 'none'}:${declined.length}`;
    if (key === lastSent.current) return;
    lastSent.current = key;
    if (!target && !of?.to) return;
    live.publishOffer({ orderId: active.id, to: target?.id ?? null, until: Date.now() + OFFER_SECONDS * 1000, ts: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, active?.state, active?.offer?.to, active?.offer?.until, active?.declined.length, drivers, now]);

  // Holat o'zgarganda ovoz
  const prevState = useRef<string | undefined>(undefined);
  useEffect(() => {
    const s = my?.state;
    if (prevState.current && s && s !== prevState.current && (s === 'taken' || s === 'arrived' || s === 'done')) alertBeep();
    prevState.current = s;
  }, [my?.state]);

  // Haydovchi qayerga ketyapti: menga (olib ketish) yoki manzilga
  const driver = active?.assign ? drivers.find((d) => d.id === active.assign!.driverId) : undefined;
  useEffect(() => {
    let off = false;
    if (!active || !driver || !(active.state === 'taken' || active.state === 'riding')) { setDriverRoute(null); return; }
    const to = active.state === 'taken' ? active.pickup : active.drop;
    route(driver, to).then((r) => !off && setDriverRoute(r));
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.state, driver ? Math.round(driver.lat * 2000) : 0, driver ? Math.round(driver.lng * 2000) : 0]);

  function onMapClick(p: LatLng) {
    if (active || !mode) return;
    const place = { ...p, label: mode === 'pickup' ? 'Xaritada belgilangan joy' : 'Xaritada belgilangan manzil' };
    if (mode === 'pickup') setPickup(place); else setDrop(place);
    setMode(mode === 'pickup' && vehicle === 'yengil' && !drop ? 'drop' : null);
  }

  const marks = useMemo<Mark[]>(() => {
    const m: Mark[] = [];
    if (gps.pos) m.push({ id: 'me', ...gps.pos, kind: 'me' });
    m.push({ id: 'stop', lat: stop.lat, lng: stop.lng, kind: 'stop', label: 'Shahar bekati' });
    // Damaschilarning mahalladagi bekatlari
    if ((active?.vehicle ?? vehicle) === 'damas') for (const d of drivers) if (d.homeStop && isLive(d, now)) m.push({ id: 'hs' + d.id, lat: d.homeStop.lat, lng: d.homeStop.lng, kind: 'stop', label: d.homeStop.label });
    const showType = active?.vehicle ?? vehicle;
    for (const d of drivers) {
      if (!isLive(d, now) || d.vehicle !== showType) continue;
      if (active?.assign && active.assign.driverId !== d.id && active.state !== 'waiting') continue;
      m.push({ id: 'd' + d.id, lat: d.lat, lng: d.lng, kind: d.vehicle });
    }
    const pk = active ? active.pickup : effPickup;
    const dr = active ? active.drop : effDrop;
    if (pk && !(vehicle === 'damas' && dir === 'toMahalla' && !active)) m.push({ id: 'pk', ...pk, kind: active?.state === 'waiting' ? 'pass-green' : 'pickup', label: active?.state === 'waiting' ? String(active.seats) : undefined });
    if (dr && dr !== stop) m.push({ id: 'dr', ...dr, kind: 'drop' });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gps.pos, drivers, now, active, effPickup?.lat, effPickup?.lng, effDrop?.lat, effDrop?.lng, vehicle, dir, stop]);

  const routeLine = driverRoute?.points ?? (active ? null : preview?.points ?? null);
  const fitKey = active ? `${active.id}:${active.state}:${driverRoute ? 1 : 0}` : preview ? `p:${effPickup?.lat}:${effDrop?.lat}` : null;

  function newOrder() {
    if (my) live.clearOrder(my);
    write(MY_ORDER, null);
    setMyId(null);
    setDriverRoute(null);
  }

  const offerDriver = active?.offer?.to ? drivers.find((d) => d.id === active.offer!.to) : null;
  const liveCount = drivers.filter((d) => isLive(d, now) && d.vehicle === (active?.vehicle ?? vehicle)).length;

  return (
    <div className="relative mx-auto h-[100dvh] w-full max-w-[520px] overflow-hidden bg-[#EAF0F7]">
      <LiveMap marks={marks} route={routeLine} onMapClick={onMapClick} fitKey={fitKey} bottomPad={220}
        centerOn={gps.pos ? { ...gps.pos, key: centerKey || 'first', zoom: centerKey ? 15 : 14 } : null} />

      {/* Yuqori panel */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 z-[500] flex items-center gap-2">
        <button onClick={() => { live.setProfile(null); nav('/', { replace: true }); }} className="pointer-events-auto flex h-11 items-center rounded-[14px] bg-navy px-3 text-sm font-extrabold text-white shadow-md">URGANCH<span className="text-gold">GA</span></button>
        <span className="pointer-events-auto flex h-11 min-w-0 flex-1 items-center gap-2 rounded-[14px] bg-white px-3 text-[13px] font-bold shadow-md">
          <span className={`h-2.5 w-2.5 flex-none rounded-full ${status === 'ulandi' ? 'bg-green-600' : 'bg-red-600'}`} />
          <span className="truncate">{profile?.mahalla ?? profile?.name} · {liveCount} ta {(active?.vehicle ?? vehicle) === 'damas' ? 'Damas' : 'taksi'} online</span>
        </span>
        <button aria-label="Mening joylashuvim" onClick={() => setCenterKey(Date.now())} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-[14px] bg-white text-brand shadow-md"><Icon name="locate" /></button>
      </div>
      {mode && !active && (
        <div className="absolute left-3 right-3 top-[62px] z-[500] rounded-xl bg-navy px-3 py-2 text-center text-sm font-bold text-white">
          Kartada {mode === 'pickup' ? 'MINISH' : 'TUSHISH'} joyini barmoq bilan bosing
          <button onClick={() => setMode(null)} className="ml-2 underline">bekor</button>
        </div>
      )}
      {gps.error && !pickup && !active && <div className="absolute left-3 right-3 top-[62px] z-[500] rounded-xl bg-gold-soft px-3 py-2 text-xs font-semibold text-gold-ink">{gps.error}</div>}

      {/* Pastki varaq */}
      <div className="absolute bottom-0 left-0 right-0 z-[600] max-h-[60%] overflow-y-auto rounded-t-[26px] bg-white px-4 pb-4 pt-2 shadow-[0_-6px_24px_rgba(11,31,77,0.15)]">
        <div className="mx-auto mb-2 h-[5px] w-11 rounded bg-line" />
        {needMahalla && !active ? (
          <div className="flex flex-col gap-3">
            <span className="text-lg font-extrabold">Mahallangizni tasdiqlang</span>
            {!pickList && gps.pos && (
              <>
                <p className="text-sm text-ink-2">Lokatsiya bo‘yicha siz turgan joy:</p>
                <div className="flex items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3">
                  <Icon name="pin" className="text-brand" />
                  <span className="text-lg font-extrabold">{whereLabel(gps.pos)}</span>
                </div>
                <button onClick={() => profile && live.setProfile({ ...profile, mahalla: whereLabel(gps.pos!) })} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white">Ha, mening mahallam shu</button>
                <button onClick={() => setPickList(true)} className="h-12 rounded-xl2 border-[1.5px] border-line text-sm font-extrabold">Boshqa mahallani tanlash</button>
              </>
            )}
            {!pickList && !gps.pos && (
              <>
                <p className="text-sm text-ink-2">{gps.error ?? 'Lokatsiya aniqlanmoqda… Telefonda GPS yoqilganini tekshiring.'}</p>
                <button onClick={() => setPickList(true)} className="h-12 rounded-xl2 border-[1.5px] border-line text-sm font-extrabold">Ro‘yxatdan tanlash</button>
              </>
            )}
            {pickList && (
              <div className="flex max-h-[38vh] flex-col gap-1.5 overflow-y-auto">
                <button onClick={() => profile && live.setProfile({ ...profile, mahalla: 'Urganch shahri' })} className="rounded-xl bg-bg px-3 py-3 text-left text-[15px] font-bold">Urganch shahri</button>
                {placesByDistance(gps.pos).map((p) => (
                  <button key={p.name} onClick={() => profile && live.setProfile({ ...profile, mahalla: p.name })} className="rounded-xl bg-bg px-3 py-3 text-left text-[15px] font-bold">
                    {p.name}{gps.pos ? <span className="ml-2 text-xs font-semibold text-ink-3">{fmtKm(meters(gps.pos, p))}</span> : null}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : !active ? (
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F1F5FC] p-1">
              {(['damas', 'yengil'] as const).map((v) => (
                <button key={v} onClick={() => { setVehicle(v); setSeats(1); setMode(null); }} className={`h-10 rounded-xl text-[15px] font-extrabold ${vehicle === v ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{v === 'damas' ? 'DAMAS' : 'YENGIL AVTO'}</button>
              ))}
            </div>
            {vehicle === 'damas' && (
              <div className="grid grid-cols-2 gap-1.5">
                {([['toCity', 'Mahalladan → Urganchga'], ['toMahalla', 'Urganchdan → Mahallaga']] as const).map(([d, l]) => (
                  <button key={d} onClick={() => setDir(d)} className={`h-10 rounded-xl border-2 text-[13px] font-extrabold ${dir === d ? 'border-brand bg-brand text-white' : 'border-line'}`}>{l}</button>
                ))}
              </div>
            )}
            {open ? (
              <>
                <div className="overflow-hidden rounded-2xl border-[1.5px] border-line">
                  <PlaceRow color="pickup" title="MINISH JOYI" value={effPickup?.label ?? 'GPS kutilmoqda… yoki xaritadan belgilang'}
                    fixed={vehicle === 'damas' && dir === 'toMahalla'} active={mode === 'pickup'}
                    onPick={() => { setMode('pickup'); setOpen(false); }}
                    extra={!(vehicle === 'damas' && dir === 'toMahalla') && (
                      <span className="flex gap-1.5">
                        {gps.pos && <SmallBtn onClick={() => setPickup(null)}>GPS</SmallBtn>}
                        {home && <SmallBtn onClick={() => setPickup(home)}>Uy</SmallBtn>}
                      </span>
                    )} />
                  <div className="ml-[38px] h-px bg-[#E6ECF5]" />
                  <PlaceRow color="drop" title="TUSHISH JOYI" value={effDrop?.label ?? 'Xaritadan belgilang'}
                    fixed={vehicle === 'damas' && dir === 'toCity'} active={mode === 'drop'}
                    onPick={() => { setMode('drop'); setOpen(false); }}
                    extra={vehicle === 'damas' && dir === 'toMahalla' && home ? <SmallBtn onClick={() => setDrop(home)}>Uy</SmallBtn> : null} />
                </div>
                {effPickup && !(vehicle === 'damas' && dir === 'toMahalla') && (
                  <button onClick={() => { setHome({ ...effPickup, label: 'Uy manzilim' }); write(HOME, JSON.stringify({ ...effPickup, label: 'Uy manzilim' })); setMsg('Uy manzili saqlandi.'); setTimeout(() => setMsg(null), 2500); }} className="-mt-1 self-start text-xs font-bold text-brand">
                    <Icon name="home" size={14} className="mr-1 inline" />Shu joyni uy manzili sifatida saqlash
                  </button>
                )}
                {msg && <p className="text-xs font-bold text-green-700">{msg}</p>}
                <button onClick={() => setOpen(false)} className="text-xs font-bold text-ink-3">▼ Kartani kattaroq ko‘rish</button>
              </>
            ) : (
              <button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-2xl border-[1.5px] border-line px-3 py-2 text-left">
                <span className="h-2.5 w-2.5 flex-none rounded-full border-[3px] border-brand" />
                <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{effPickup?.label ?? 'Minish joyi'} → {effDrop?.label ?? 'tushish joyini belgilang'}</span>
                <span className="text-xs font-extrabold text-brand">O‘zgartirish ▲</span>
              </button>
            )}
            <div className="flex items-center gap-2">
              <span className="flex flex-none items-center gap-1.5" aria-label="Necha kishi">
                <button aria-label="Kamaytirish" onClick={() => setSeats(Math.max(1, seats - 1))} className="h-12 w-10 rounded-xl border-[1.5px] border-line text-xl font-bold">−</button>
                <span className="flex w-9 flex-col items-center leading-none"><span className="text-lg font-extrabold">{seats}</span><span className="text-[10px] font-bold text-ink-3">kishi</span></span>
                <button aria-label="Ko‘paytirish" onClick={() => setSeats(Math.min(maxSeats, seats + 1))} className="h-12 w-10 rounded-xl bg-brand text-xl font-bold text-white">+</button>
              </span>
              <button onClick={callCar} disabled={!effPickup || !effDrop || price == null || status !== 'ulandi'} className="flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-xl bg-brand leading-tight text-white disabled:bg-[#E6ECF5] disabled:text-ink-2">
                <span className="text-[15px] font-extrabold">{status !== 'ulandi' ? 'Internet kutilmoqda…' : !effDrop ? 'Tushish joyini belgilang' : vehicle === 'damas' ? 'Damas chaqirish' : 'Taksi chaqirish'}</span>
                {price != null && effDrop && <span className="text-xs font-bold opacity-90">{som(price)}{preview ? ` · ${fmtKm(preview.meters)}` : ''}</span>}
              </button>
            </div>
          </div>
        ) : (
          <ActiveOrder
            state={active.state} seats={active.seats} price={active.price} vehicle={active.vehicle}
            assignName={active.assign?.driverName} plate={active.assign?.plate}
            offerName={offerDriver ? `${fmtKm(meters(offerDriver, active.pickup))} uzoqlikdagi haydovchi` : null}
            declined={active.declined.length}
            eta={driverRoute ? `${fmtKm(driverRoute.meters)} · ~${fmtMin(driverRoute.seconds)}` : null}
            onCancel={() => live.publishOrder({ ...active, status: 'cancelled' })}
            onGo={() => active.assign && live.publishAssign({ ...active.assign, status: 'riding', ts: active.assign.ts })}
            onRate={(r) => active.assign && live.publishAssign({ ...active.assign, rating: r })}
            rating={active.assign?.rating}
            onNew={newOrder}
          />
        )}
        {my?.state === 'cancelled' && <button onClick={newOrder} className="mt-2 w-full text-sm font-bold text-ink-3 underline">Bekor qilingan buyurtmani yopish</button>}
      </div>
    </div>
  );
}

function SmallBtn({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="rounded-lg bg-brand-soft px-2 py-1 text-[11px] font-extrabold text-brand">{children}</button>;
}

function PlaceRow({ color, title, value, fixed, active, onPick, extra }: { color: 'pickup' | 'drop'; title: string; value: string; fixed: boolean; active: boolean; onPick: () => void; extra?: ReactNode }) {
  return (
    <div className={`flex items-center gap-3 px-3.5 py-2.5 ${active ? 'bg-brand-soft' : ''}`}>
      <span className={`h-3 w-3 flex-none ${color === 'pickup' ? 'rounded-full border-[3px] border-brand' : 'rounded-[3px] bg-navy'}`} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[11px] font-bold text-ink-3">{title}{fixed ? ' · avtomatik' : ''}</span>
        <span className="truncate text-sm font-bold">{value}</span>
      </span>
      {extra}
      {!fixed && <button onClick={onPick} className={`rounded-lg px-2 py-1 text-[11px] font-extrabold ${active ? 'bg-brand text-white' : 'bg-[#F1F5FC]'}`}>Xaritada</button>}
    </div>
  );
}

const TEXT: Record<string, [string, string]> = {
  waiting: ['Haydovchi qidirilmoqda…', 'Buyurtmangiz eng yaqin haydovchiga yuborildi. Qabul qilmasa — keyingisiga o‘tadi.'],
  taken: ['Haydovchi yo‘lda', 'Haydovchi sizga qarab kelmoqda. Xaritada uni kuzatishingiz mumkin.'],
  arrived: ['Haydovchi yetib keldi!', 'Mashinaga o‘tirgach, «Ketdik» tugmasini bosing.'],
  riding: ['Yo‘ldasiz', 'Manzilingizga marshrut qo‘yildi.'],
  done: ['Safar yakunlandi', 'Rahmat! Haydovchini baholang.'],
};

function ActiveOrder(p: {
  state: string; seats: number; price: number; vehicle: VehicleType; assignName?: string; plate?: string;
  offerName: string | null; declined: number; eta: string | null; rating?: number;
  onCancel: () => void; onGo: () => void; onRate: (r: number) => void; onNew: () => void;
}) {
  const [t, d] = TEXT[p.state] ?? ['', ''];
  return (
    <div className="flex flex-col gap-3">
      <div className={`rounded-2xl px-4 py-3 ${p.state === 'arrived' ? 'bg-green-600 text-white' : 'bg-bg'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-lg font-extrabold">{t}</span>
          {p.eta && <span className="text-sm font-extrabold">{p.eta}</span>}
        </div>
        <p className={`mt-1 text-[13px] ${p.state === 'arrived' ? 'text-white' : 'text-ink-2'}`}>{d}</p>
        {p.state === 'waiting' && (
          <p className="mt-1 text-xs font-bold text-ink-2">{p.offerName ? `Taklif: ${p.offerName}` : 'Hozir bo‘sh mos haydovchi yo‘q — kutilmoqda'}{p.declined ? ` · ${p.declined} tasi rad etdi` : ''}</p>
        )}
      </div>
      {p.assignName && (
        <div className="flex items-center gap-3 rounded-2xl border-[1.5px] border-[#E6ECF5] px-3 py-2.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-sm font-extrabold text-white">{p.assignName.slice(0, 2).toUpperCase()}</span>
          <span className="flex flex-1 flex-col"><span className="font-extrabold">{p.assignName}</span><span className="text-xs text-ink-2">{p.vehicle === 'damas' ? 'Damas' : 'Yengil'} · {p.plate}</span></span>
          <span className="text-right"><span className="block font-extrabold">{som(p.price)}</span><span className="text-xs text-ink-2">{p.seats} kishi · naqd</span></span>
        </div>
      )}
      {p.state === 'arrived' && <button onClick={p.onGo} className="h-14 rounded-xl2 bg-brand text-lg font-extrabold text-white">KETDIK</button>}
      {p.state === 'done' && (
        <div className="flex items-center justify-between rounded-2xl border-[1.5px] border-[#E6ECF5] px-3 py-2.5">
          <span className="text-sm font-bold">Baholang</span>
          <span className="flex gap-1">
            {[1, 2, 3, 4, 5].map((r) => (
              <button key={r} aria-label={`${r} yulduz`} onClick={() => p.onRate(r)}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill={(p.rating ?? 0) >= r ? '#F5B700' : '#D3DCEB'} aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
              </button>
            ))}
          </span>
        </div>
      )}
      {(p.state === 'waiting' || p.state === 'taken') && <button onClick={p.onCancel} className="h-12 rounded-2xl border-[1.5px] border-line text-sm font-extrabold text-red-700">Buyurtmani bekor qilish</button>}
      {p.state === 'done' && <button onClick={p.onNew} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white">Yangi buyurtma</button>}
    </div>
  );
}
