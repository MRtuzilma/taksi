// KIRISH (SINOV): faqat ism. Telefon raqami va SMS tasdiqlash keyingi bosqichda qo'shiladi.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Chip, Header, Notice, PrimaryButton, Screen, SectionLabel } from '../components/ui';
import { CAPACITY } from '../live/config';
import { newId, useLive } from '../live/LiveStore';
import { MahallaPicker } from '../components/MahallaPicker';
import { districtName } from '../live/mahallas';
import { useGps } from '../live/location';
import type { VehicleType } from '../live/types';

export default function Login() {
  const { role } = useParams();
  const isDriver = role === 'driver';
  const nav = useNavigate();
  const { setProfile, profile, mfyCoords } = useLive();
  const gps = useGps(isDriver);
  const [mfy, setMfy] = useState<{ districtId: number; mahallaId: number; mahalla: string } | null>(profile?.mahallaId && profile.districtId && profile.mahalla ? { districtId: profile.districtId, mahallaId: profile.mahallaId, mahalla: profile.mahalla } : null);
  const [picking, setPicking] = useState(false);
  const [name, setName] = useState(profile?.name ?? '');
  const [vehicle, setVehicle] = useState<VehicleType>(profile?.vehicle ?? 'damas');
  const [plate, setPlate] = useState(profile?.plate ?? '');
  const [cap, setCap] = useState(profile?.capacity ?? CAPACITY.damas);
  const [err, setErr] = useState<string | null>(null);
  const input = 'h-[54px] w-full rounded-[14px] border-[1.5px] border-line px-4 text-base font-semibold outline-none focus:border-brand';

  function go() {
    if (name.trim().length < 2) return setErr('Ismingizni yozing.');
    if (isDriver && plate.trim().length < 4) return setErr('Avtomobil davlat raqamini yozing.');
    if (isDriver && vehicle === 'damas' && !mfy) return setErr('Damas qatnaydigan mahallangizni tanlang.');
    setProfile({
      id: profile?.id ?? newId(isDriver ? 'd' : 'p'),
      name: name.trim(),
      role: isDriver ? 'driver' : 'passenger',
      ...(isDriver ? { vehicle, plate: plate.trim().toUpperCase(), capacity: cap, ...(vehicle === 'damas' && mfy ? mfy : {}), homeStop: vehicle === 'damas' && profile?.mahallaId === mfy?.mahallaId ? profile?.homeStop : undefined } : {}),
    });
    nav(isDriver ? '/haydovchi' : '/yolovchi', { replace: true });
  }

  return (
    <Screen className="gap-4 overflow-y-auto p-5">
      <Header title={isDriver ? 'Haydovchi' : 'Yo‘lovchi'} back="/" />
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold">Ism va familiya</span>
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Masalan: Dilshod Rahimov" autoComplete="name" />
      </label>
      {isDriver && (
        <>
          <SectionLabel>AVTOMOBIL TURI</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <Chip active={vehicle === 'damas'} onClick={() => { setVehicle('damas'); setCap(CAPACITY.damas); }} className="h-14 text-base">Damas</Chip>
            <Chip active={vehicle === 'yengil'} onClick={() => { setVehicle('yengil'); setCap(CAPACITY.yengil); }} className="h-14 text-base">Yengil avto</Chip>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-bold">Davlat raqami</span>
            <input className={input} value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="90 A 123 BC" />
          </label>
          {vehicle === 'damas' && (
            picking ? (
              <div className="rounded-2xl border-[1.5px] border-line p-3">
                <MahallaPicker gps={gps.pos} extra={mfyCoords} title="Damas qatnaydigan mahalla" onPick={(d, m) => { setMfy({ districtId: d.id, mahallaId: m.id, mahalla: m.n }); setPicking(false); }} />
              </div>
            ) : (
              <button onClick={() => setPicking(true)} className="flex items-center justify-between rounded-2xl border-[1.5px] border-line px-4 py-3 text-left">
                <span className="flex flex-col"><span className="text-[11px] font-bold text-ink-3">DAMAS QATNAYDIGAN MAHALLA</span><span className="text-[15px] font-extrabold">{mfy ? `${districtName(mfy.districtId)}, ${mfy.mahalla}` : 'Tanlash'}</span></span>
                <span className="text-sm font-extrabold text-brand">{mfy ? 'O‘zgartirish' : 'Tanlash ›'}</span>
              </button>
            )
          )}
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-bold">Yo‘lovchi o‘rinlari</span>
            <span className="flex items-center gap-3">
              <button aria-label="Kamaytirish" onClick={() => setCap(Math.max(1, cap - 1))} className="h-11 w-11 rounded-[14px] border-[1.5px] border-line text-xl font-bold">−</button>
              <span className="w-6 text-center text-xl font-extrabold">{cap}</span>
              <button aria-label="Ko‘paytirish" onClick={() => setCap(Math.min(8, cap + 1))} className="h-11 w-11 rounded-[14px] bg-brand text-xl font-bold text-white">+</button>
            </span>
          </div>
        </>
      )}
      <Notice tone="demo">Sinov versiyasi: telefon raqami va SMS tasdiqlash hozircha o‘chirilgan — faqat ism bilan kiriladi.</Notice>
      {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{err}</p>}
      <div className="mt-auto"><PrimaryButton onClick={go}>Kirish</PrimaryButton></div>
    </Screen>
  );
}
