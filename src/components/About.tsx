// YORDAM MARKAZI va ILOVA HAQIDA: yangiliklar, qo'llanma, maxfiylik siyosati. Matnlar live/about.ts da.
import { GUIDE_D, GUIDE_P, NEWS, PRIVACY, PRIVACY_DATE, type Part } from '../live/about';
import { showPhone } from '../live/contact';
import { guideFor, newsFor, privacyFor, svcOf } from '../live/svc';
import { socialName } from '../live/social';
import { useLive } from '../live/LiveStore';
import { VERSION } from '../live/version';
import { Icon, Logo, Overlay, Row, Wordmark } from './ui';

export type AboutPage = 'help' | 'about' | 'news' | 'guide' | 'privacy';
/** Orqaga: ichki sahifadan ro'yxatga, undan yopishga */
export const aboutBack = (p: AboutPage | null): AboutPage | null => (p === 'news' || p === 'guide' || p === 'privacy' ? 'about' : null);
const TITLE: Record<AboutPage, string> = { help: 'Yordam markazi', about: 'Ilova haqida', news: 'Yangiliklar', guide: 'Foydalanish qo‘llanmasi', privacy: 'Maxfiylik siyosati' };

const Parts = ({ l, num }: { l: Part[]; num?: boolean }) => <div className="flex flex-col gap-5">{l.map(([t, x]) => (
  <section key={t}><h2 className="mb-1.5 text-[17px] font-extrabold">{t}</h2>
    {num ? <ol className="flex flex-col gap-2">{x.map((s, i) => <li key={s} className="flex gap-2.5 text-[15px] leading-snug"><b className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-brand-soft text-[13px] text-brand-ink">{i + 1}</b><span className="pt-0.5">{s}</span></li>)}</ol>
      : x.map((s) => <p key={s} className="mb-1.5 text-[15px] leading-relaxed">{s}</p>)}</section>))}</div>;

export function AboutSheet({ page, setPage, driver }: { page: AboutPage; setPage: (p: AboutPage | null) => void; driver: boolean }) {
  const cfg = useLive().cfg, s = svcOf(cfg), h = cfg.help, news = newsFor(s, NEWS), tels = h?.tels ?? [], any = tels.length || h?.mail || h?.tg;
  const link = 'flex min-h-14 items-center gap-3 rounded-2xl bg-bg px-4 py-2 text-left';
  // Yo'lovchi va haydovchiga o'z videolari: qo'llanma va yangiliklar
  const who = driver ? 'd' : 'p', ig = h?.ig?.[who], yt = h?.yt?.[who];
  const TONE: Record<string, string> = { phone: 'bg-brand-soft text-brand-ink', send: 'bg-[#E3F1FF] text-[#1668C7]', mail: 'bg-[#FFF0DC] text-[#A85B00]', photo: 'bg-[#F3E8FF] text-[#7A2FC9]', video: 'bg-[#FFE6E6] text-[#C22F22]' };
  const item = (icon: string, t: string, s: string) => <><span className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl ${TONE[icon] ?? TONE.phone}`}><Icon name={icon} size={20} /></span><span className="min-w-0 flex-1 leading-tight"><b className="block break-words text-base">{t}</b><span className="text-[13px] text-ink-2">{s}</span></span><Icon name="next" className="flex-none text-ink-3" /></>;
  const videos = (ig || yt) && <div className="flex flex-col gap-2.5"><h2 className="mt-3 text-[17px] font-extrabold">Video qo‘llanma va yangiliklar</h2>
    {yt && <a href={yt} target="_blank" rel="noopener noreferrer" className={link}>{item('video', 'YouTube', [socialName(yt), 'Qo‘llanma videolari'].filter(Boolean).join('. '))}</a>}
    {ig && <a href={ig} target="_blank" rel="noopener noreferrer" className={link}>{item('photo', 'Instagram', [socialName(ig), 'Yangiliklar'].filter(Boolean).join('. '))}</a>}
  </div>;
  return (
    <Overlay key={page} title={TITLE[page]} onClose={() => setPage(aboutBack(page))}>
      {page === 'help' && <div className="flex flex-col gap-2.5">
        <p className="mb-1 text-[15px] text-ink-2">Savolingiz bo‘lsa yoki muammo chiqsa, bizga murojaat qiling.</p>
        {tels.map((t) => <a key={t} href={`tel:${t}`} className={link}>{item('phone', showPhone(t), 'Qo‘ng‘iroq qilish')}</a>)}
        {h?.tg && <a href={`https://t.me/${h.tg}`} target="_blank" rel="noopener noreferrer" className={link}>{item('send', 'Telegram', `@${h.tg}. Yozib so‘rash`)}</a>}
        {h?.mail && <a href={`mailto:${h.mail}?subject=${encodeURIComponent(`Shaharga ${VERSION}`)}`} className={link}>{item('mail', /@gmail\.com$/i.test(h.mail) ? 'Gmail' : 'Elektron pochta', h.mail)}</a>}
        {!any && <p className="rounded-2xl bg-bg p-4 text-[15px]">Aloqa raqamlari hozircha kiritilmagan. Tez orada shu yerda chiqadi.</p>}
        <Row icon="book" t="Foydalanish qo‘llanmasi" s="Eng ko‘p so‘raladigan narsalar" onClick={() => setPage('guide')} />
        {videos}
      </div>}
      {page === 'about' && <div className="flex flex-col">
        <div className="mb-3 flex items-center gap-4 rounded-2xl bg-brand-soft p-4"><Logo size={52} /><div><div className="text-2xl leading-none"><Wordmark /></div><p className="mt-1.5 text-[15px] text-ink-2">Versiya {VERSION}</p></div></div>
        <p className="mb-2 text-[15px] leading-relaxed">{s.line ? 'Shaharga mahalladan shaharga va shahardan mahallaga ketadigan yo‘lovchini Damas va taksi haydovchisi bilan bog‘laydi.' : 'Shaharga yo‘lovchini eng yaqin taksi haydovchisi bilan bog‘laydi.'}</p>
        <Row icon="megaphone" t="Yangiliklar" s={`Oxirgisi: ${NEWS[0].v} versiya, ${NEWS[0].d}`} onClick={() => setPage('news')} />
        <Row icon="book" t="Foydalanish qo‘llanmasi" s="Ilovadan qanday foydalaniladi" onClick={() => setPage('guide')} />
        <Row icon="shield" t="Maxfiylik siyosati" s="Ma’lumotlaringiz qanday ishlatiladi" onClick={() => setPage('privacy')} />
        <Row icon="help" t="Yordam markazi" s={ig || yt ? 'Telefon, Telegram, video qo‘llanma' : 'Telefon, Telegram, pochta'} onClick={() => setPage('help')} />
      </div>}
      {page === 'news' && <div className="flex flex-col gap-5">{news.map((n) => ({ n, l: [...(n.all ?? []), ...((driver ? n.dr : n.p) ?? [])] })).filter((x) => x.l.length).map(({ n, l }) => <section key={n.v}><div className="mb-1.5 flex items-baseline gap-2"><h2 className="text-[17px] font-extrabold">{n.v} versiya</h2><span className="text-[13px] text-ink-2">{n.d}</span></div><ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-snug">{l.map((t) => <li key={t}>{t}</li>)}</ul></section>)}</div>}
      {page === 'guide' && <><Parts num l={guideFor(s, driver ? GUIDE_D : GUIDE_P)} />{videos}</>}
      {page === 'privacy' && <><p className="mb-4 text-[13px] text-ink-2">Oxirgi o‘zgarish: {PRIVACY_DATE}</p><Parts l={privacyFor(s, PRIVACY)} /></>}
    </Overlay>
  );
}
