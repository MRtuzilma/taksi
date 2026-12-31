// TAKLIF YOKI REKLAMA BILAN KELGAN ODAM: ilovani qayerdan ochishini tanlaydi. Admin do'kon havolasini yozmaguncha bu sahifa chiqmaydi.
import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { cleanPhone } from '../live/contact';
import { pulOf, storeUrl } from '../live/pul';
import { slogan, svcOf } from '../live/svc';
import { useLive } from '../live/LiveStore';
import { Icon, Logo, Wordmark, Screen } from '../components/ui';

/** Havolada kim chaqirgani bor (?do=…) va brauzerda ochilgan */
/** null — oddiy kirgan; '' — reklama havolasidan (kim yuborgani hisoblanmaydi) */
export const invitedBy = (): string | null => { const q = new URLSearchParams(location.search), by = q.get('do'); return Capacitor.isNativePlatform() ? null : by && /^[a-z0-9]{8,24}$/.test(by) ? by : q.has('kanal') ? '' : null; };

const KEY = 'ug-inv-ok';
export default function Dokon({ by, onSite }: { by: string; onSite: () => void }) {
  const live = useLive(), p = pulOf(live.cfg.pul), s = svcOf(live.cfg), apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  const all = ([['play', 'Play Market', 'Android telefonlar uchun', p.play, 'android'], ['appstore', 'App Store', 'iPhone uchun', p.appstore, 'iphone']] as const).filter((x) => x[3]);
  const list = apple ? [...all].reverse() : all; // o'z telefoniniki birinchi turadi
  const [num, setNum] = useState('+998 '), [note, setNote] = useState(''), [done, setDone] = useState(() => !by || live.kv.get(KEY) === by);
  async function next() {
    const ph = cleanPhone(num);
    if (!ph) return setNote('Raqamni to‘liq yozing. Namuna: 90 123 45 67');
    if ((await live.inviteByPhone(by, ph)) === 'off') return setNote('Internet yo‘q. Birozdan keyin qayta bosing.');
    live.kv.set(KEY, by); setDone(true);
  }
  return (
    <Screen className="items-center justify-center gap-4 p-5 text-center">
      <Logo size={76} tile />
      <span className="text-[34px] leading-none"><Wordmark /></span>
      <h1 className="text-[26px] font-extrabold leading-tight">{by ? 'Do‘stingiz sizni Shaharga ilovasiga taklif qilyapti' : `Shaharga: ${slogan(s)}`}</h1>
      <p className="text-[15px] text-ink-2">{!by ? 'Ilovani o‘rnating yoki shu yerda, saytda oching.' : done ? 'Endi ilovani o‘rnating va shu raqamingiz bilan kiring.' : `${slogan(s)[0].toUpperCase()}${slogan(s).slice(1)} chaqirasiz. ` + 'Boshlash uchun telefon raqamingizni yozing.'}</p>
      <div className="flex w-full max-w-[420px] flex-col gap-3">
        {!done ? <form onSubmit={(e) => { e.preventDefault(); void next(); }} className="flex flex-col gap-3">
          <input type="tel" inputMode="tel" autoComplete="tel" aria-label="Telefon raqamingiz" value={num} onChange={(e) => { setNum(e.target.value); setNote(''); }} className="h-[60px] w-full rounded-[14px] border-2 border-line px-4 text-center text-xl font-extrabold tracking-wide outline-none focus:border-brand" />
          {note && <p role="alert" className="text-sm font-bold text-red-700">{note}</p>}
          <button className="h-[58px] rounded-xl2 bg-brand text-lg font-extrabold text-ink">Davom etish</button>
        </form>
        : list.map(([k, t, x, u, ic], i) => <a key={k} href={storeUrl(u!, k, by)} className={`flex min-h-[76px] items-center gap-3.5 rounded-2xl px-4 text-left ${i === 0 ? 'bg-brand text-ink' : 'border-2 border-line'}`}><span className={`flex h-12 w-12 flex-none items-center justify-center rounded-xl ${i === 0 ? 'bg-[#fff] text-[#101817]' : 'bg-brand-soft text-brand-ink'}`}><Icon name={ic} size={30} /></span><span className="min-w-0 flex-1 leading-tight"><b className="block text-lg">{t}</b><span className="text-[14px]">{x}</span></span><Icon name="next" className="flex-none" /></a>)}
        <button onClick={onSite} className="h-14 rounded-2xl text-base font-extrabold text-brand-ink underline">O‘rnatmasdan, saytda davom etish</button>
      </div>
    </Screen>
  );
}
