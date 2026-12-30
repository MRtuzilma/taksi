// ADMIN: yordam markazidagi telefonlar, pochta va Telegram. Raqam o'zgarsa, shu yerda almashtiriladi.
import { useEffect, useState } from 'react';
import { cleanPhone, showPhone } from '../live/contact';
import { socialUrl, type Pair } from '../live/social';
import { useLive } from '../live/LiveStore';
import { H, Icon } from './ui';

export function HelpAdmin({ say }: { say: (t: string) => void }) {
  const live = useLive(), h = live.cfg.help, sig = JSON.stringify(h ?? null);
  const read = () => ({ tels: h?.tels.length ? h.tels.map(showPhone) : [''], mail: h?.mail ?? '', tg: h?.tg ? '@' + h.tg : '', yp: h?.yt?.p ?? '', yd: h?.yt?.d ?? '', ip: h?.ig?.p ?? '', id: h?.ig?.d ?? '' });
  const [x, setX] = useState(read);
  useEffect(() => setX(read()), [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const input = 'h-12 w-full min-w-0 rounded-xl border-[1.5px] border-line px-3 text-base font-bold outline-none focus:border-brand';
  const tels = x.tels.filter((t) => t.replace(/\D/g, '').replace(/^998/, '')), clean = tels.map(cleanPhone), mail = x.mail.trim(), tg = x.tg.trim().replace(/^(https?:\/\/)?(t\.me\/|telegram\.me\/)?@?/i, '').replace(/\/$/, '');
  const yp = socialUrl('yt', x.yp), yd = socialUrl('yt', x.yd), ip = socialUrl('ig', x.ip), id = socialUrl('ig', x.id);
  const pair = (p: string | null, d: string | null): Pair | undefined => (p || d ? { ...(p ? { p } : {}), ...(d ? { d } : {}) } : undefined);
  const bad = clean.some((t) => !t) ? 'Telefon raqami to‘liq emas.' : mail && !/^[^\s@?&]+@[^\s@?&]+\.[a-z]{2,}$/i.test(mail) ? 'Pochta noto‘g‘ri. Namuna: yordam@gmail.com' : tg && !/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(tg) ? 'Telegram nomi noto‘g‘ri. Namuna: @shaharga_yordam' : yp == null || yd == null ? 'YouTube havolasi noto‘g‘ri. Namuna: youtube.com/@shaharga' : ip == null || id == null ? 'Instagram havolasi noto‘g‘ri. Namuna: instagram.com/shaharga' : null;
  const next = { tels: clean.filter((t): t is string => !!t), mail: mail || undefined, tg: tg || undefined, yt: pair(yp, yd), ig: pair(ip, id) };
  const same = JSON.stringify([next.tels, next.mail, next.tg, yp, yd, ip, id]) === JSON.stringify([h?.tels ?? [], h?.mail, h?.tg, h?.yt?.p ?? '', h?.yt?.d ?? '', h?.ig?.p ?? '', h?.ig?.d ?? '']);
  const soc = (ic: string, t: string, ph: string, a: 'yp' | 'ip', b: 'yd' | 'id') => <div className="flex flex-col gap-2 rounded-2xl bg-bg p-3"><b className="flex items-center gap-2 text-[15px]"><Icon name={ic} size={20} className="text-brand-ink" />{t}</b>{([[a, 'Yo‘lovchilarga'], [b, 'Haydovchilarga']] as const).map(([k, l]) => <label key={k} className="flex flex-col gap-1"><span className="text-[13px] font-bold text-ink-2">{l}</span><input value={x[k]} onChange={(e) => setX({ ...x, [k]: e.target.value })} aria-label={`${t}: ${l.toLowerCase()}`} placeholder={ph} autoCapitalize="none" className={`${input} bg-white`} /></label>)}</div>;
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-4">
      <div><H icon="help">Yordam markazi</H><p className="text-sm text-ink-2">Yo‘lovchi va haydovchi menyusidagi «Yordam markazi»da shular ko‘rinadi. Bo‘sh qolgani chiqmaydi.</p></div>
      <div className="flex flex-col gap-2"><b className="text-[15px]">Telefon raqamlari</b>
        {x.tels.map((t, i) => <div key={i} className="flex gap-2"><input type="tel" aria-label={`${i + 1}-telefon`} value={t} onChange={(e) => setX({ ...x, tels: x.tels.map((y, k) => (k === i ? e.target.value : y)) })} placeholder="+998 90 123 45 67" className={input} />{x.tels.length > 1 && <button aria-label="Raqamni olib tashlash" onClick={() => setX({ ...x, tels: x.tels.filter((_, k) => k !== i) })} className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-soft"><Icon name="close" size={18} /></button>}</div>)}
        {x.tels.length < 5 && <button onClick={() => setX({ ...x, tels: [...x.tels, ''] })} className="h-11 rounded-xl bg-brand-soft text-sm font-extrabold text-brand-ink">Yana raqam qo‘shish</button>}
      </div>
      <label className="flex flex-col gap-1.5"><b className="text-[15px]">Telegram</b><input value={x.tg} onChange={(e) => setX({ ...x, tg: e.target.value })} placeholder="@shaharga_yordam yoki havolasi" className={input} /></label>
      <label className="flex flex-col gap-1.5"><b className="text-[15px]">Gmail yoki boshqa pochta</b><input type="email" value={x.mail} onChange={(e) => setX({ ...x, mail: e.target.value })} placeholder="yordam@gmail.com" className={input} /></label>
      <div className="flex flex-col gap-2"><b className="text-[15px]">Video qo‘llanma va yangiliklar</b><p className="text-sm text-ink-2">Yo‘lovchi va haydovchi faqat o‘ziga tegishlisini ko‘radi. Kanal, pleylist yoki bitta video havolasi bo‘lishi mumkin. Ikkalasiga bir xil bo‘lsa, bir xil havola yozing.</p>
        <div className="grid gap-2 md:grid-cols-2">{soc('video', 'YouTube', 'youtube.com/@shaharga', 'yp', 'yd')}{soc('photo', 'Instagram', 'instagram.com/shaharga', 'ip', 'id')}</div></div>
      {bad && <p className="text-sm font-bold text-red-700">{bad}</p>}
      <button disabled={same || !!bad || !live.ready} onClick={() => { live.patchConfig({ help: next }); say('Saqlandi, hamma telefonda yangilandi.'); }} className="h-14 rounded-xl bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{same ? 'Saqlangan' : 'Saqlash'}</button>
    </section>
  );
}
