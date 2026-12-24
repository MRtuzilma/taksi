// KIRISH: logotip, admin almashtira oladigan rasm, rol tanlash
import { Link } from 'react-router-dom';
import { Icon, LogoPin, Screen, Wordmark } from '../components/ui';
import { useLive } from '../live/LiveStore';

export default function Kirish() {
  const { cfg, status } = useLive();
  return (
    <Screen>
      <div className="flex flex-col items-center gap-3 rounded-b-[36px] bg-navy px-5 pb-5 pt-[clamp(16px,5vh,40px)] text-center">
        <LogoPin size={64} />
        <div>
          <h1 className="text-[34px] leading-tight text-white"><Wordmark /></h1>
          <p className="mt-1 text-[15px] font-medium text-[#C9D6F2]">Har bir yo‘lda siz bilan!</p>
        </div>
        <div className="h-[clamp(64px,17vh,150px)] w-full overflow-hidden rounded-[22px] bg-navy-2">
          {cfg.splash ? (
            <img src={cfg.splash} alt="SHAHARGA" className="h-full w-full object-cover" />
          ) : (
            <svg viewBox="0 0 390 140" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
              <path d="M-20 110 C 90 50, 140 130, 230 70 S 360 10, 420 40" fill="none" stroke="#2D4C93" strokeWidth="40" />
              <path d="M-20 110 C 90 50, 140 130, 230 70 S 360 10, 420 40" fill="none" stroke="#F5B700" strokeWidth="2" strokeDasharray="10 12" opacity="0.7" />
            </svg>
          )}
        </div>
        <div className="flex gap-2 [@media(max-height:700px)]:hidden">
          {['Xavfsiz.', 'Qulay.', 'Tez.'].map((t) => (
            <span key={t} className="rounded-full bg-navy-2 px-3 py-1.5 text-[13px] font-semibold text-white">{t}</span>
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3.5 px-5 pb-4 pt-4">
        <p className="mb-1 text-[15px] font-semibold">Kim sifatida davom etasiz?</p>
        <Link to="/kirish/passenger" className="flex items-center gap-4 rounded-[20px] bg-brand p-4 text-white">
          <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-white text-brand"><Icon name="user" size={28} /></span>
          <span className="flex flex-1 flex-col gap-0.5 text-left">
            <span className="text-[19px] font-extrabold tracking-wide">YO‘LOVCHIMAN</span>
            <span className="text-[13px] text-[#E3ECFF]">Manzilimga borish uchun avtomobil topaman.</span>
          </span>
          <Icon name="next" />
        </Link>
        <Link to="/kirish/driver" className="flex items-center gap-4 rounded-[20px] border-2 border-navy p-4">
          <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-gold text-navy"><Icon name="wheel" size={30} /></span>
          <span className="flex flex-1 flex-col gap-0.5 text-left">
            <span className="text-[19px] font-extrabold tracking-wide">HAYDOVCHIMAN</span>
            <span className="text-[13px] text-ink-2">Damas yoki yengil avtomobilda yo‘lovchi tashiyman.</span>
          </span>
          <Icon name="next" />
        </Link>
        <div className="mt-auto flex flex-col items-center gap-2 pt-3 text-xs text-ink-3">
          <span>{status === 'ulandi' ? 'Serverga ulangan' : status === 'ulanmoqda' ? 'Serverga ulanmoqda…' : 'Internet yo‘q'}</span>
          <Link to="/admin" className="px-3 py-1.5 font-bold underline">Admin paneli</Link>
        </div>
      </div>
    </Screen>
  );
}
