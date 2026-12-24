// MAHALLA TANLASH: avval lokatsiya bo'yicha taklif, keyin Viloyat → Tuman → Mahalla.
import { useMemo, useState } from 'react';
import { fmtKm, meters } from '../live/geo';
import { ACTIVE_REGION, DISTRICTS, REGIONS, coordOf, districtAt, guessMahalla, mahallasOf, type District, type Mahalla } from '../live/mahallas';
import type { LatLng } from '../live/types';
import { Icon } from './ui';

interface Props {
  gpsError?: string | null;
  gps: LatLng | null;
  extra: Record<number, LatLng>;
  title?: string;
  /** here=true: odam hozir shu mahallada turibdi (joyi noma'lum mahallani shundan o'rganamiz) */
  onPick: (district: District, mahalla: Mahalla, here: boolean) => void;
}

export function MahallaPicker({ gpsError, gps, extra, title = 'Mahallangizni tanlang', onPick }: Props) {
  const guess = useMemo(() => (gps ? guessMahalla(gps, extra) : null), [gps?.lat, gps?.lng, extra]); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState<'auto' | 'region' | 'district' | 'mahalla'>('auto');
  const [district, setDistrict] = useState<District | null>(null);
  const [q, setQ] = useState('');
  const [ask, setAsk] = useState<{ d: District; m: Mahalla } | null>(null);
  const choose = (d: District, m: Mahalla) => {
    if (gps && m.lat == null && !extra[m.id] && districtAt(gps)?.id === d.id) setAsk({ d, m }); else onPick(d, m, false);
  };

  const btn = 'flex w-full items-center justify-between rounded-xl bg-bg px-3.5 py-3 text-left text-[15px] font-bold active:bg-brand-soft';
  const head = (t: string, back?: () => void) => (
    <div className="flex items-center gap-2">
      {back && <button onClick={back} aria-label="Orqaga" className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1F5FC]"><Icon name="back" size={18} /></button>}
      <span className="text-lg font-extrabold">{t}</span>
    </div>
  );

  if (ask) {
    return (
      <div className="flex flex-col gap-3">
        {head(ask.m.n, () => setAsk(null))}
        <p className="text-[15px] text-ink-2">Hozir shu mahallada turibsizmi? «Ha» desangiz, mahallani xaritada to‘g‘ri ko‘rsatamiz.</p>
        <button onClick={() => onPick(ask.d, ask.m, true)} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white">Ha, shu yerdaman</button>
        <button onClick={() => onPick(ask.d, ask.m, false)} className="h-12 rounded-xl2 border-[1.5px] border-line text-sm font-extrabold">Yo‘q, boshqa joydaman</button>
      </div>
    );
  }

  if (step === 'auto') {
    return (
      <div className="flex flex-col gap-3">
        {head(title)}
        {gps && guess ? (
          <>
            <p className="text-sm text-ink-2">Lokatsiyangiz bo‘yicha:</p>
            <div className="flex items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3">
              <Icon name="pin" className="flex-none text-brand" />
              <span className="flex flex-col"><span className="text-xs font-bold text-ink-2">{ACTIVE_REGION}, {guess.district.n}</span><span className="text-lg font-extrabold">{guess.mahalla?.n ?? 'Mahallani ro‘yxatdan tanlang'}</span></span>
            </div>
            {guess.mahalla ? (
              <button onClick={() => onPick(guess.district, guess.mahalla!, false)} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white">Ha, mening mahallam shu</button>
            ) : (
              <button onClick={() => { setDistrict(guess.district); setStep('mahalla'); }} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white">{guess.district.n} mahallalarini ko‘rish</button>
            )}
            <button onClick={() => setStep('district')} className="h-12 rounded-xl2 border-[1.5px] border-line text-sm font-extrabold">Boshqa tuman yoki mahalla</button>
          </>
        ) : (
          <>
            <p className="text-sm text-ink-2">{gpsError ?? 'Lokatsiya aniqlanmoqda… GPS yoqilmagan bo‘lsa, ro‘yxatdan tanlang.'}</p>
            <button onClick={() => setStep('district')} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-white">Ro‘yxatdan tanlash</button>
          </>
        )}
      </div>
    );
  }

  if (step === 'region') {
    return (
      <div className="flex flex-col gap-2">
        {head('Viloyat', () => setStep('auto'))}
        <div className="flex max-h-[42vh] flex-col gap-1.5 overflow-y-auto">
          {REGIONS.map((r) => (
            <button key={r} disabled={r !== ACTIVE_REGION} onClick={() => setStep('district')} className={`${btn} disabled:opacity-45`}>
              {r}<span className="text-xs font-semibold text-ink-3">{r === ACTIVE_REGION ? '›' : 'tez orada'}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (step === 'district') {
    return (
      <div className="flex flex-col gap-2">
        {head(ACTIVE_REGION, () => setStep('region'))}
        <span className="text-xs font-bold text-ink-3">TUMANNI TANLANG</span>
        <div className="flex max-h-[42vh] flex-col gap-1.5 overflow-y-auto">
          {[...DISTRICTS].sort((a, b) => (gps && a.lat != null && b.lat != null ? meters(gps, a as LatLng) - meters(gps, b as LatLng) : a.n.localeCompare(b.n))).map((d) => (
            <button key={d.id} onClick={() => { setDistrict(d); setQ(''); setStep('mahalla'); }} className={btn}>
              {d.n}<span className="text-xs font-semibold text-ink-3">{mahallasOf(d.id).length} ta mahalla ›</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const list = district ? mahallasOf(district.id, q) : [];
  const coord = (m: Mahalla) => coordOf(m, extra);
  return (
    <div className="flex flex-col gap-2">
      {head(district?.n ?? '', () => setStep('district'))}
      <label className="flex h-12 flex-none items-center gap-2.5 rounded-[14px] border-[1.5px] border-line px-3.5">
        <Icon name="search" size={18} className="text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mahalla nomini yozing" className="flex-1 bg-transparent text-[15px] outline-none" />
      </label>
      <div className="flex max-h-[38vh] flex-col gap-1.5 overflow-y-auto">
        {list.length === 0 && <p className="py-4 text-center text-sm text-ink-3">{district && mahallasOf(district.id).length === 0 ? 'Bu tuman ro‘yxati hali yo‘q.' : 'Topilmadi.'}</p>}
        {list.map((m) => {
          const c = coord(m);
          return (
            <button key={m.id} onClick={() => district && choose(district, m)} className={btn}>
              {m.n}<span className="text-xs font-semibold text-ink-3">{gps && c ? fmtKm(meters(gps, c)) : ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
