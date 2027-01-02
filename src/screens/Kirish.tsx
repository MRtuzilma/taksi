// KIRISH: logotip, admin almashtira oladigan rasm, rol tanlash
import { Link } from 'react-router-dom';
import { Icon, NightButton, Logo, Screen, Wordmark } from '../components/ui';
import { svcOf } from '../live/svc';
import { useLive } from '../live/LiveStore';

export default function Kirish() {
  const { cfg, status } = useLive();
  return (
    <Screen>
      <NightButton className="absolute right-4 top-4 h-11 w-11 shadow-md" />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-8 text-center">
        <Logo size={104} />
        <div>
          <h1 className="text-[40px] leading-none"><Wordmark /></h1>
          <p className="mt-2.5 text-base font-medium text-ink-2">Har bir yo‘lda siz bilan</p>
        </div>
        {cfg.splash && <img src={cfg.splash} alt="" className="h-[clamp(64px,17vh,150px)] w-full rounded-[22px] object-cover" />}
      </div>
      <div className="flex flex-none flex-col gap-3 px-5 pb-4">
        <p className="mb-1 text-[15px] font-semibold">Kim sifatida davom etasiz?</p>
        <Link to="/kirish/passenger" className="flex items-center gap-4 rounded-[20px] bg-brand p-4 text-ink">
          <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-white"><Icon name="user" size={28} /></span>
          <span className="flex flex-1 flex-col gap-0.5 text-left">
            <span className="text-[19px] font-extrabold">Yo‘lovchiman</span>
            <span className="text-[13px] text-[#101817]">Manzilimga borish uchun avtomobil topaman.</span>
          </span>
          <Icon name="next" />
        </Link>
        <Link to="/kirish/driver" className="flex items-center gap-4 rounded-[20px] bg-gold-soft p-4">
          <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-white"><Icon name="wheel" size={30} /></span>
          <span className="flex flex-1 flex-col gap-0.5 text-left">
            <span className="text-[19px] font-extrabold">Haydovchiman</span>
            <span className="text-[13px] text-ink-2">{svcOf(cfg).line ? 'Damas yoki yengil avtomobilda' : 'O‘z avtomobilimda'} yo‘lovchi tashiyman.</span>
          </span>
          <Icon name="next" />
        </Link>
        <div className="flex flex-col items-center gap-2 pt-3 text-xs text-ink-3">
          <span>{status === 'ulandi' ? 'Serverga ulangan' : status === 'ulanmoqda' ? 'Serverga ulanmoqda…' : 'Internet yo‘q'}</span>
          {__ADMIN__ && <Link to="/admin" className="px-3 py-1.5 font-bold underline">Admin paneli</Link>}
        </div>
      </div>
    </Screen>
  );
}
