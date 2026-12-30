// ADMIN: yo'nalishli va yo'nalishsiz taksini alohida yoqish va o'chirish
import { useLive } from '../live/LiveStore';
import { svcOf } from '../live/svc';
import { ConfirmButton, H, Icon } from './ui';

export function SvcAdmin({ say }: { say: (t: string) => void }) {
  const live = useLive(), s = svcOf(live.cfg), go = live.orders.filter((o) => ['waiting', 'taken', 'arrived', 'riding'].includes(o.state)), plans = live.plans.filter((p) => p.at > live.now).length;
  const row = (k: 'line' | 'free', ic: string, t: string, d: string, off: string) => {
    const on = s[k], other = s[k === 'line' ? 'free' : 'line'], n = go.filter((o) => !!o.lineId === (k === 'line')).length;
    const put = (v: boolean) => { live.patchConfig({ off: { line: !s.line, free: !s.free, [k]: !v } }); say(`${t} ${v ? 'yoqildi' : 'o‘chirildi'}.`); };
    return (
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <div className="flex items-start gap-3"><span className={`flex h-12 w-12 flex-none items-center justify-center rounded-2xl ${on ? 'bg-brand-soft text-brand-ink' : 'bg-soft text-ink-3'}`}><Icon name={ic} size={28} /></span><span className="min-w-0 flex-1 leading-snug"><b className="block text-[17px]">{t}</b><span className="text-[15px] text-ink-2">{d}</span></span><span className={`flex-none rounded-full px-3 py-1 text-sm font-extrabold ${on ? 'bg-brand text-ink' : 'bg-soft text-ink-2'}`}>{on ? 'Yoqiq' : 'O‘chiq'}</span></div>
        {!on ? <><p className="text-[15px] text-ink-2">{off}</p><button disabled={!live.ready} onClick={() => put(true)} className="h-12 rounded-xl bg-brand text-base font-extrabold text-ink disabled:opacity-40">Yoqish</button></>
          : !other ? <p className="rounded-xl bg-soft px-3 py-2 text-[15px]">Ikkinchi tur o‘chiq, shuning uchun buni o‘chirib bo‘lmaydi. Avval ikkinchisini yoqing.</p>
          : <><p className="text-[15px] text-ink-2">{n ? `Hozir ${n} ta safar yoki buyurtma bor: yo‘lga chiqqanlari oxirigacha boradi. ` : ''}{k === 'line' && plans ? `Oldindan e’lon qilingan ${plans} ta reys ham ko‘rinmay qoladi. ` : ''}{off}</p>
            {live.ready && <ConfirmButton confirmText="Ha, o‘chirilsin" onConfirm={() => put(false)} className="h-12 rounded-xl border-[1.5px] border-line text-base font-extrabold text-red-700">O‘chirish</ConfirmButton>}</>}
      </section>
    );
  };
  return (
    <>
      <div><H icon="car">Taksi turlari</H><p className="mt-1 text-[15px] text-ink-2">O‘chirilgan tur yo‘lovchi va haydovchi ilovasida hech qayerda ko‘rinmaydi, o‘chirilgani ham aytilmaydi. Sozlamalari saqlanib turadi.</p></div>
      {row('line', 'route', 'Yo‘nalishli taksi', 'Damas va «Birga»: raqamli yo‘nalish, bekat, navbat, oldindan band qilish.', 'O‘chiq bo‘lsa, faqat butun mashina chaqiriladi. Damas haydovchilariga buyurtma kelmaydi.')}
      {row('free', 'car', 'Yo‘nalishsiz taksi', '«Butun» va «Komfort»: istalgan manzilga.', 'O‘chiq bo‘lsa, faqat yo‘nalishdagi mashinalar chaqiriladi. Yengil avto haydovchisi yo‘nalish tanlashi kerak.')}
    </>
  );
}
