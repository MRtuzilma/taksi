// KIRISH (SINOV): faqat ism. Telefon raqami va SMS tasdiqlash keyingi bosqichda qo'shiladi.
import { useEffect, useState } from 'react';
import { carKinds, svcOf } from '../live/svc';
import { useNavigate, useParams } from 'react-router-dom';
import { MahallaPicker } from '../components/MahallaPicker';
import { Chip, Header, Icon, Overlay, PrimaryButton, Screen, SectionLabel } from '../components/ui';
import { COLORS, sideView } from '../components/cars';
import { CAPACITY } from '../live/config';
import { cleanPhone, showPhone } from '../live/contact';
import { brands } from '../live/models';
import { newId, useLive } from '../live/LiveStore';
import { lineColor } from '../live/lines';
import { LineNo, LinePicker } from '../components/LinePicker';
import { pulOf } from '../live/pul';
import { som } from '../live/geo';
import { mahallaCoord } from '../live/mahallas';
import { useGps } from '../live/location';
import type { VehicleType } from '../live/types';

export default function Login() {
  const { role } = useParams();
  const isDriver = role === 'driver';
  const nav = useNavigate();
  const { setProfile, profile: cur, lastProfile, cfg, fixedGps, mfyCoords, publishMfyCoord, refWaits } = useLive();
  const pul = pulOf(cfg.pul), invite = pul.cash && pul.ref > 0 && refWaits(); // do'st havolasi bilan kirgan
  // Oldin kirgan bo'lsa, ism va mashina ma'lumoti tayyor turadi
  const profile = cur?.role === role ? cur : lastProfile(isDriver ? 'driver' : 'passenger');
  const gps = useGps(isDriver, fixedGps);
  const [lineId, setLineId] = useState(profile?.lineId);
  const line = cfg.lines.find((l) => l.id === lineId) ?? (cfg.lines.length === 1 ? cfg.lines[0] : undefined);
  const [picking, setPicking] = useState(false);
  const [mfy, setMfy] = useState<{ id: number; n: string; d: number } | null>(profile?.mahallaId && profile.mahalla ? { id: profile.mahallaId, n: profile.mahalla, d: profile.districtId ?? 0 } : null);
  const [mfyOpen, setMfyOpen] = useState(false);
  const [name, setName] = useState(profile?.name ?? '');
  const svc = svcOf(cfg), kinds = carKinds(svc, cfg.lines), [veh, setVehicle] = useState<VehicleType>(profile?.vehicle ?? 'damas'), vehicle = kinds.includes(veh) || cur?.vehicle === veh ? veh : kinds[0];
  const [plate, setPlate] = useState(profile?.plate ?? '');
  const [cap, setCap] = useState(profile && profile.vehicle === vehicle && profile.capacity ? profile.capacity : CAPACITY[vehicle]);
  useEffect(() => { if (vehicle !== veh) setCap(CAPACITY[vehicle]); }, [vehicle, veh]); // tur o'zi tanlangan
  const [color, setColor] = useState(profile?.color);
  const [model, setModel] = useState(profile?.model);
  const [modelOpen, setModelOpen] = useState(false);
  const [brand, setBrand] = useState<string | null>(null);
  const [phone, setPhone] = useState(profile?.phone ? showPhone(profile.phone) : '+998 ');
  const [err, setErr] = useState<string | null>(null);
  const lead = (n: string) => <Icon name={n} size={21} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-ink" />;
  const input = 'h-[54px] w-full rounded-[14px] border-[1.5px] border-line pl-12 pr-4 text-base font-semibold outline-none focus:border-brand';

  function go() {
    if (name.trim().length < 2) return setErr('Ismingizni yozing.');
    const typed = phone.replace(/\D/g, '').replace(/^998/, '');
    if (typed && !cleanPhone(phone)) return setErr('Telefon raqami to‘liq emas. Namuna: 90 123 45 67');
    if (isDriver && plate.trim().length < 4) return setErr('Avtomobil davlat raqamini yozing.');
    if (isDriver && vehicle === 'yengil' && !model) return setErr('Mashinangiz modelini tanlang.');
    if (isDriver && vehicle === 'yengil' && !color) return setErr('Avtomobil rangini tanlang.');
    if (isDriver && (vehicle === 'damas' || !svc.free) && !line && cfg.lines.length) return setErr('Qaysi yo‘nalishda yurishingizni tanlang.');
    setProfile({
      ...(isDriver ? {} : profile ?? {}),
      // Damas va yengil avto alohida raqam bilan yuradi: aks holda xaritada bittasi ikkinchisiga aylanib turadi
      id: profile?.id && (!isDriver || profile.vehicle === vehicle) ? profile.id : newId(isDriver ? 'd' : 'p'),
      name: name.trim(),
      phone: typed ? cleanPhone(phone)! : undefined,
      role: isDriver ? 'driver' : 'passenger',
      ...(isDriver ? { vehicle, color: vehicle === 'yengil' ? color : 'oq', model: vehicle === 'yengil' ? model : undefined, plate: plate.trim().toUpperCase(), capacity: cap, lineId: line?.id, mahalla: mfy?.n, mahallaId: mfy?.id, districtId: mfy?.d } : {}),
    });
    nav(isDriver ? '/haydovchi' : '/yolovchi', { replace: true });
  }

  return (
    <div className="relative h-full">
    <Screen className="gap-4 p-5">
      <Header title={isDriver ? 'Haydovchi' : 'Yo‘lovchi'} back="/" />
      {invite && <p className="rounded-2xl bg-brand-soft p-4 text-[15px] leading-snug"><b className="block text-base">Do‘stingiz sizni taklif qildi</b>Telefon raqamingizni yozib kiring. Birinchi {isDriver ? 'buyurtmangizdan' : 'safaringizdan'} keyin {som(pul.ref)} cashback olasiz.</p>}
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold">Ismingiz</span>
        <span className="relative block">{lead('user')}<input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Masalan: Dilshod" autoComplete="name" /></span>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold">Telefon raqamingiz{invite ? '' : ' (ixtiyoriy)'}</span>
        <span className="relative block">{lead('phone')}<input className={input} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998 90 123 45 67" autoComplete="tel" /></span>
        <span className="text-[13px] text-ink-2">{isDriver ? 'Faqat siz olgan yo‘lovchi' : 'Faqat sizni olgan haydovchi'} ko‘radi va qo‘ng‘iroq qila oladi.{isDriver ? ' Admin faqat oxirgi 4 raqamini ko‘radi.' : ''} SMS kelmaydi.</span>
      </label>
      {isDriver && (
        <>
          {kinds.length > 1 && <><SectionLabel>AVTOMOBIL TURI</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <Chip active={vehicle === 'damas'} onClick={() => { setVehicle('damas'); setCap(CAPACITY.damas); }} className="h-14 text-base"><span className="flex items-center justify-center gap-2.5"><Icon name="van" size={26} />Damas</span></Chip>
            <Chip active={vehicle === 'yengil'} onClick={() => { setVehicle('yengil'); setCap(CAPACITY.yengil); }} className="h-14 text-base"><span className="flex items-center justify-center gap-2.5"><Icon name="car" size={26} />Yengil avto</span></Chip>
          </div></>}
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-bold">Davlat raqami</span>
            <span className="relative block">{lead('id')}<input className={input} value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="90 A 123 BC" /></span>
          </label>
          {vehicle === 'yengil' && (
            <>
              <SectionLabel>MASHINA MODELI</SectionLabel>
              <button onClick={() => { setBrand(null); setModelOpen(true); }} className="flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] border-line px-3 py-2 text-left">
                <Icon name="car" className="flex-none text-brand-ink" />
                <span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{model ?? 'Modelni tanlang'}</span>
                {svc.free && model && cfg.comfort.includes(model) && <span className="flex-none rounded-full bg-brand px-2.5 py-1 text-[13px] font-extrabold text-ink">Komfort</span>}
                <span className="flex-none text-sm font-extrabold text-brand-ink">{model ? 'Almashtirish' : 'Tanlash'}</span>
              </button>
              <div className="-mb-2 flex items-center justify-between"><SectionLabel>AVTOMOBIL RANGI</SectionLabel><span aria-hidden="true" className="block" style={{ width: 80, height: 46 }} dangerouslySetInnerHTML={{ __html: color ? sideView('yengil', color) : '' }} /></div>
              <div role="radiogroup" aria-label="Avtomobil rangi" className="grid grid-cols-5 gap-2">
                {COLORS.map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={color === x.id} onClick={() => setColor(x.id)} className={`flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-xl border-2 ${color === x.id ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                    <span className="h-7 w-7 rounded-full border border-mute" style={{ background: x.c[1] }} /><span className="text-xs font-bold">{x.name}</span>
                  </button>
                ))}
              </div>
              <p className="-mt-2 text-[13px] text-ink-2">Yo‘lovchi mashinangizni xaritada shu rangda ko‘radi.</p>
            </>
          )}
          {svc.line && <>
          <SectionLabel>MAHALLANGIZ</SectionLabel>
          <button onClick={() => setMfyOpen(true)} className="flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] border-line px-3 py-2 text-left">
            <Icon name="home" className="flex-none text-brand-ink" />
            <span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{mfy?.n ?? 'Mahallangizni tanlang'}</span>
            <span className="flex-none text-sm font-extrabold text-brand-ink">{mfy ? 'Almashtirish' : 'Tanlash'}</span>
          </button>
          <p className="-mt-2 text-[13px] text-ink-2">Shu mahalladan yoki yonidan o‘tadigan yo‘nalishlar taklif qilinadi.</p>
          <SectionLabel>YO‘NALISH</SectionLabel>
          <button onClick={() => setPicking(true)} className="flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] border-line px-3 py-2 text-left">
            {line ? <LineNo no={line.no} color={lineColor(line)} /> : <Icon name="route" className="flex-none text-brand-ink" />}
            <span className="min-w-0 flex-1 text-[15px] font-extrabold">{line ? line.name : cfg.lines.length ? 'Yo‘nalish raqamini tanlang' : 'Admin hali yo‘nalish tuzmagan'}</span>
            <span className="flex-none text-sm font-extrabold text-brand-ink">{line ? 'Almashtirish' : 'Tanlash'}</span>
          </button>
          {vehicle === 'yengil' && <p className="-mt-2 text-[13px] text-ink-2">{cfg.lines.length && !cfg.lines.some((l) => l.car !== false) ? 'Admin yengil avtolarni yo‘nalishga qo‘shmagan. ' : 'Birga ketadigan yo‘lovchilar shu yo‘nalish bo‘yicha keladi. '}{svc.free ? ' Butun mashinani olganlar esa istalgan manzilga chaqiradi.' : ''}</p>}
          </>}
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-bold">Yo‘lovchi o‘rinlari</span>
            <span className="flex items-center gap-3">
              <button aria-label="Kamaytirish" onClick={() => setCap(Math.max(1, cap - 1))} className="h-11 w-11 rounded-[14px] border-[1.5px] border-line text-xl font-bold">−</button>
              <span className="w-6 text-center text-xl font-extrabold">{cap}</span>
              <button aria-label="Ko‘paytirish" onClick={() => setCap(Math.min(vehicle === 'damas' ? 8 : 5, cap + 1))} className="h-11 w-11 rounded-[14px] bg-brand text-xl font-bold text-ink">+</button>
            </span>
          </div>
        </>
      )}
      {!isDriver && <p className="text-[15px] text-ink-2">Haydovchi sizni shu ism bilan chaqiradi.</p>}
      {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{err}</p>}
      <div className="mt-auto"><PrimaryButton onClick={go}>{cur ? 'Saqlash' : 'Kirish'}</PrimaryButton></div>
    </Screen>
    {(mfyOpen || picking || modelOpen) && <div className="absolute inset-0 z-[900] mx-auto max-w-[520px]">
          {modelOpen && <Overlay title={brand ?? 'Mashinangiz brendi'} onClose={() => (brand ? setBrand(null) : setModelOpen(false))}>
            {!brand ? <div className="grid grid-cols-2 gap-2">{brands(cfg.models).map(([b, l]) => <button key={b} onClick={() => setBrand(b)} className={`flex min-h-[72px] flex-col justify-center rounded-2xl border-2 px-4 text-left leading-tight ${model?.startsWith(b + ' ') ? 'border-brand bg-brand-soft' : 'border-line'}`}><b className="text-lg">{b}</b><span className="text-[13px] text-ink-2">{l.length} ta model</span></button>)}</div>
              : <div className="flex flex-col">{(brands(cfg.models).find(([b]) => b === brand)?.[1] ?? []).map((n) => { const id = `${brand} ${n}`; return <button key={n} onClick={() => { setModel(id); setModelOpen(false); setErr(null); }} className="flex min-h-14 items-center gap-3 border-b border-hair text-left"><b className="min-w-0 flex-1 text-[17px]">{n}</b>{svc.free && cfg.comfort.includes(id) && <span className="flex-none rounded-full bg-brand px-2.5 py-1 text-[13px] font-extrabold text-ink">Komfort</span>}{model === id && <Icon name="check" className="flex-none text-brand-ink" />}</button>; })}
                <p className="pt-3 text-[13px] text-ink-2">Modelingiz yo‘q bo‘lsa, taksi parkiga ayting: admin ro‘yxatga qo‘shadi.</p></div>}
          </Overlay>}
          {mfyOpen && <Overlay title="Mahallangiz" onClose={() => setMfyOpen(false)}><MahallaPicker gps={gps.pos} gpsError={gps.error} extra={mfyCoords} onPick={(d, m, sure) => { setMfy({ id: m.id, n: m.n, d: d.id }); if (sure && gps.pos) publishMfyCoord(m.id, gps.pos); setMfyOpen(false); }} /></Overlay>}
          {picking && <LinePicker title="Qaysi yo‘nalishda yurasiz?" lines={vehicle === 'yengil' ? cfg.lines.filter((l) => l.car !== false) : cfg.lines} at={mahallaCoord(mfy?.id, mfyCoords) ?? gps.pos} mfy={mfy?.id} current={lineId} onPick={(l) => { setLineId(l.id); setPicking(false); }} onClose={() => setPicking(false)} />}
    </div>}
    </div>
  );
}
