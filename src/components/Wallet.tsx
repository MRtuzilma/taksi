// HISOB OYNALARI: admin (haydovchilar ro'yxati va sozlama), haydovchi balansi, yo'lovchi cashbacki.
import { slogan, svcOf } from '../live/svc';
import { useEffect, useMemo, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import { cleanPhone, showPhone } from '../live/contact';
import { SITE_URL } from '../live/config';
import { say as speak } from '../live/voice';
import { isLive } from '../live/dispatch';
import { som } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { MONEY_NAME, TIER_NAME, balance, cashStats, cashback, cleanLink, cleanStore, dailyOn, dayKey, driverCash, findDriver, adUrl, inviteUrl, pctOf, pctSum, pulOf, pulRaw, refSum, signed } from '../live/pul';
import type { Money, OrderView, Pul, Reg, Tier, VehicleType } from '../live/types';
import { H, ConfirmButton, Icon, Overlay } from './ui';

const input = 'h-12 w-full min-w-0 rounded-xl border-[1.5px] border-line px-3 text-base font-bold outline-none focus:border-brand';
const digits = (s: string) => Number(s.replace(/\D/g, '').slice(0, 8)) || 0;
const spaced = (n: number) => (n ? som(n).replace(' so‘m', '') : '');
const when = (t: number) => { const d = new Date(t), p = (n: number) => String(n).padStart(2, '0'); return `${dayKey(t) === dayKey(Date.now()) ? 'Bugun' : `${p(d.getDate())}.${p(d.getMonth() + 1)}`}, ${p(d.getHours())}:${p(d.getMinutes())}`; };

/** Mashina belgisi: menyudagidek yashil katakda, kattaroq */
const CarTile = ({ name }: { name: string }) => <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand-soft text-brand-ink"><Icon name={name} size={32} /></span>;
function Sum({ value, onChange, label, hint, icon }: { icon?: string; value: number; onChange: (n: number) => void; label: string; hint?: string }) {
  return (
    <label className="flex items-center gap-3 border-b border-hair py-2.5 last:border-0">{icon && <CarTile name={icon} />}<span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{label}</b>{hint && <span className="text-[13px] text-ink-2">{hint}</span>}</span>
      <span className="relative w-[136px] flex-none"><input inputMode="numeric" aria-label={label} value={spaced(value)} placeholder="0" onChange={(e) => onChange(digits(e.target.value))} className={`${input} pr-12 text-right`} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-3">so‘m</span></span></label>
  );
}

const pctText = (n: number) => `${String(n).replace('.', ',')}%`;
function History({ rows, max = 60 }: { rows: [string, Money][]; max?: number }) {
  const l = rows.sort((a, b) => b[1].ts - a[1].ts);
  if (!l.length) return <p className="text-[15px] text-ink-2">Hali harakat yo‘q.</p>;
  return <div>{l.slice(0, max).map(([id, m]) => (
    <div key={id} className="flex items-center justify-between gap-3 border-b border-hair py-2.5 last:border-0"><span className="min-w-0 leading-tight"><b className="block text-[15px]">{m.k === 'top' && m.n < 0 ? 'Admin ayirdi' : m.c ? `Buyurtma bekor qilindi. ${MONEY_NAME[m.k]}` : MONEY_NAME[m.k]}{m.t ? `: ${TIER_NAME[m.t]}` : ''}{m.p ? `: ${pctText(m.p)}` : ''}</b><span className="text-[13px] text-ink-2">{when(m.ts)}</span></span><b className={`flex-none text-base ${m.n < 0 ? 'text-red-700' : 'text-brand-ink'}`}>{signed(m.n, som)}</b></div>))}</div>;
}
const rowsOf = (w: Record<string, Money> | undefined, driver: boolean) => Object.entries(w ?? {}).filter(([, m]) => !(driver ? ['bonus', 'spend', 'fine'] : ['top', 'day', 'cash', 'gift', 'pct']).includes(m.k));

function Toggle({ on, title, text, disabled, onClick, icon }: { icon?: string; on: boolean; title: string; text: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button role="switch" aria-checked={on} disabled={disabled} onClick={onClick} className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left disabled:opacity-50 ${on ? 'border-brand bg-brand-soft' : 'border-line'}`}>
      {icon && <CarTile name={icon} />}<span className="min-w-0 flex-1 leading-snug"><b className="block text-[17px]">{title}</b><span className="text-sm text-ink-2">{text}</span></span>
      <span className="flex flex-none flex-col items-center gap-1"><span className={`flex h-8 w-14 items-center rounded-full px-1 ${on ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span><span className="text-[13px] font-bold">{on ? 'Yoqilgan' : 'O‘chiq'}</span></span>
    </button>
  );
}

const save = (live: ReturnType<typeof useLive>, x: Partial<Pul>) => { const o = pulRaw(live.cfg.pul), n = { ...o, ...x }, was = o.on && o.gift > 0; live.patchConfig({ pul: { ...n, cash: !!(n.cbTrip || n.cbRef), giftAt: n.on && n.gift > 0 ? (was ? o.giftAt : Date.now()) : undefined } }); };
const SaveBtn = ({ same, off, onClick }: { same: boolean; off?: boolean; onClick: () => void }) => <button disabled={same || off} onClick={onClick} className="h-14 rounded-xl bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{same ? 'Saqlangan' : 'Saqlash'}</button>;

/** Bitta mashina turining foizli tarifi */
function PctCard({ v, say }: { v: VehicleType; say: (t: string) => void }) {
  const live = useLive(), raw = pulRaw(live.cfg.pul), x = pctOf(raw, v), name = v === 'damas' ? 'Damas' : 'Yengil avto', [s, setS] = useState(String(x.n).replace('.', ','));
  useEffect(() => setS(String(x.n).replace('.', ',')), [x.n]);
  const n = Math.round(Number(s.replace(',', '.')) * 10) / 10, ok = n > 0 && n <= 50, put = (y: object) => save(live, { pct: { ...raw.pct, [v]: { ...x, ...y } } }), ex = v === 'damas' ? 8000 : 30000;
  return (
    <div className="flex flex-col gap-2">
      <Toggle icon={v === 'damas' ? 'van' : 'car'} on={x.on} disabled={!live.ready} title={name} text={x.on ? `Har safar narxidan ${pctText(x.n)}` : 'Foiz olinmaydi'} onClick={() => { put({ on: !x.on }); say(`${name}: foizli tarif ${x.on ? 'o‘chirildi' : 'yoqildi'}.`); }} />
      {x.on && <div className="flex flex-col gap-2.5 rounded-2xl bg-bg p-3.5">
        <div className="flex items-center gap-2"><label className="flex min-w-0 flex-1 items-center gap-3"><b className="min-w-0 flex-1 text-[15px]">Necha foiz</b><span className="relative w-[104px] flex-none"><input inputMode="decimal" aria-label={`${name}: necha foiz`} value={s} onChange={(e) => setS(e.target.value.replace(/[^\d.,]/g, '').slice(0, 4))} className={`${input} pr-9 text-right`} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[15px] text-ink-3">%</span></span></label>
          <button disabled={!ok || n === x.n || !live.ready} onClick={() => { put({ n }); say(`${name}: ${pctText(n)} saqlandi.`); }} className="h-12 flex-none rounded-xl bg-brand px-4 text-sm font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{n === x.n ? 'Saqlangan' : 'Saqlash'}</button></div>
        <p className="text-sm text-ink-2">{ok ? <>Masalan, {som(ex)}lik safardan <b className="text-ink">{som(pctSum(ex, n))}</b> yechiladi, haydovchiga {som(ex - pctSum(ex, n))} qoladi.</> : '0 dan katta, 50 dan oshmagan son yozing.'}</p>
        <button role="switch" aria-checked={x.day} disabled={!live.ready} onClick={() => put({ day: !x.day })} className="flex min-h-11 items-center gap-3 text-left"><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">Kunlik summa ham olinsin</b><span className="text-[13px] text-ink-2">{x.day ? 'Haydovchidan ikkalasi ham yechiladi' : 'Hozir faqat foiz yechiladi'}</span></span><span className={`flex h-7 w-12 flex-none items-center rounded-full px-1 ${x.day ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-5 w-5 rounded-full bg-[#fff] shadow" /></span></button>
      </div>}
    </div>
  );
}

/** ADMIN: haydovchilar tarifi: kunlik summa va foiz */
export function FeeSettings({ say, onHelp }: { say: (t: string) => void; onHelp: () => void }) {
  const live = useLive(), saved = pulRaw(live.cfg.pul), sig = JSON.stringify([saved.fee, saved.gift]), tel = live.cfg.help?.tels[0] ?? saved.tel;
  const [p, setP] = useState({ fee: saved.fee, gift: saved.gift });
  useEffect(() => setP({ fee: saved.fee, gift: saved.gift }), [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const fee = (t: Tier) => (n: number) => setP({ ...p, fee: { ...p.fee, [t]: n } });
  return (
    <>
      <Toggle on={saved.on} disabled={!live.ready} title="Haydovchilar hisobi" text="Haydovchida balans ochiladi, quyidagi tarif bo‘yicha yechiladi. O‘chirilsa, balanslar saqlanib turadi."
        onClick={() => { save(live, { on: !saved.on }); say(saved.on ? 'O‘chirildi. Balanslar saqlanib turadi.' : 'Yoqildi. Haydovchilarda balans ochildi.'); }} />
      <section className="flex flex-col rounded-2xl bg-white p-4">
        <H icon="calendar">Kunlik tarif</H>
        <p className="mb-1 text-sm text-ink-2">Haydovchi shu xizmatdan foydalansa, birinchi safari tugaganda kuniga bir marta yechiladi. Bir kunda ham yo‘nalishda, ham butun mashina bo‘lib ishlasa, ikkalasi bir martadan yechiladi. Ishlamagan kuni yechilmaydi.</p>
        {(['damas', 'yengil'] as const).filter((v) => !dailyOn(saved, v)).map((v) => <p key={v} className="my-1 rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink">{v === 'damas' ? 'Damas' : 'Yengil avto'} hozir foizli tarifda: kunlik summasi yechilmaydi.</p>)}
        <Sum icon="van" label="Damas" hint="Yo‘nalishda ishlasa" value={p.fee.damas} onChange={fee('damas')} />
        <Sum icon="car" label="Yengil avto: yo‘nalish" hint="«Birga» tarifida ishlasa" value={p.fee.birga} onChange={fee('birga')} />
        <Sum icon="car" label="Yengil avto: butun mashina" hint="Butun mashina buyurtmasini olsa" value={p.fee.butun} onChange={fee('butun')} />
        <Sum icon="car" label="Yengil avto: Komfort" hint="Komfort buyurtmasini olsa" value={p.fee.komfort} onChange={fee('komfort')} />
      </section>
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <div><H icon="percent">Foizli tarif</H><p className="text-sm text-ink-2">Har tugagan safar narxidan foiz yechiladi, bekor bo‘lgan buyurtmadan olinmaydi. Damas va yengil avtoga alohida yoqiladi. Yoqilgan mashinadan kunlik summa olinmaydi, xohlasangiz ikkalasini birga yoqasiz.</p></div>
        {!saved.on && <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink">Tepadagi «Haydovchilar hisobi» o‘chiq: hozir hech narsa yechilmaydi.</p>}
        <PctCard v="damas" say={say} /><PctCard v="yengil" say={say} />
      </section>
      <section className="flex flex-col rounded-2xl bg-white p-4">
        <H icon="gift">Yangi haydovchiga sovg‘a</H>
        <Sum label="Boshlang‘ich summa" hint="Ro‘yxatdan o‘tganda bir marta, o‘zi tushadi. 0 bo‘lsa, berilmaydi" value={p.gift} onChange={(n) => setP({ ...p, gift: n })} />
        <p className="pt-2 text-sm text-ink-2">Telefoni yozilgan va raqami yangi haydovchiga beriladi. Hozir borlariga ro‘yxatdagi «Hammasiga bir xil summa yuborish» orqali berasiz.</p>
      </section>
      <SaveBtn same={JSON.stringify([p.fee, p.gift]) === sig} off={!live.ready} onClick={() => { save(live, p); say('Saqlandi.'); }} />
      <button onClick={onHelp} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 py-2 text-left"><Icon name="phone" size={20} className="flex-none text-brand-ink" /><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{tel ? showPhone(tel) : 'Raqam kiritilmagan'}</b><span className="text-[13px] text-ink-2">Haydovchi hisobini to‘ldirish uchun shu raqamga qo‘ng‘iroq qiladi</span></span><span className="flex-none text-sm font-extrabold text-brand-ink">O‘zgartirish</span></button>
    </>
  );
}

/** ADMIN: cashback turlari alohida-alohida yoqiladi */
export function CashSettings({ say }: { say: (t: string) => void }) {
  const live = useLive(), saved = pulRaw(live.cfg.pul), sig = JSON.stringify([saved.bonus, saved.ref]);
  const [p, setP] = useState({ bonus: saved.bonus, ref: saved.ref });
  useEffect(() => setP({ bonus: saved.bonus, ref: saved.ref }), [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (k: 'cbTrip' | 'cbRef' | 'cbPay', t: string) => () => { save(live, { [k]: !saved[k] }); say(`${t}: ${saved[k] ? 'o‘chirildi' : 'yoqildi'}.`); };
  const off = <p className="px-1 text-sm text-ink-2">O‘chiq: ilovada bu haqda hech narsa ko‘rinmaydi.</p>;
  return (
    <>
      <p className="px-1 text-[15px] text-ink-2">Har biri alohida ishlaydi. Keraklisini yoqing, qolgani foydalanuvchiga umuman ko‘rinmaydi.</p>
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-4">
        <Toggle on={saved.cbRef} disabled={!live.ready} title="Do‘st chaqirgani uchun" text="Yo‘lovchi ham, haydovchi ham oladi. Chaqirganga ham, do‘stiga ham birinchi safardan keyin tushadi." onClick={flip('cbRef', 'Do‘st uchun cashback')} />
        {saved.cbRef ? <Sum label="Har bir do‘st uchun" hint="Ikkalasiga ham shuncha" value={p.ref} onChange={(n) => setP({ ...p, ref: n })} /> : <p className="px-1 text-sm text-ink-2">O‘chiq: menyuda summasiz «Do‘stlarni taklif qilish» turadi.</p>}
      </section>
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-4">
        <Toggle on={saved.cbTrip} disabled={!live.ready} title="Har safar uchun" text="Yo‘lovchi har safaridan keyin oladi. Haydovchi yo‘lga chiqqach bekor qilsa, bir safarlik ayiriladi." onClick={flip('cbTrip', 'Safar uchun cashback')} />
        {saved.cbTrip ? <Sum label="Bitta safar uchun" value={p.bonus} onChange={(n) => setP({ ...p, bonus: n })} /> : off}
      </section>
      {(saved.cbRef || saved.cbTrip) && <SaveBtn same={JSON.stringify([p.bonus, p.ref]) === sig} off={!live.ready} onClick={() => { save(live, p); say('Saqlandi.'); }} />}
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-4">
        <Toggle on={saved.cbPay && saved.on} disabled={!live.ready || !saved.on} title="Yo‘l haqini cashbackdan to‘lash" text={saved.on ? 'Yo‘l haqiga yetsa, bekatga yaqinlashganda so‘raladi. Pul haydovchi balansiga tushadi.' : 'Avval «Haydovchilar» bo‘limida haydovchilar hisobini yoqing: pul o‘sha balansga tushadi.'} onClick={flip('cbPay', 'Cashbackdan to‘lash')} />
        {!(saved.cbPay && saved.on) && (saved.cbRef || saved.cbTrip) && <p className="px-1 text-sm text-ink-2">Hozir cashback faqat yig‘iladi. Foydalanuvchiga keyinchalik ishlatishi mumkinligi yozib qo‘yilgan.</p>}
      </section>
    </>
  );
}

/** Havola o'zimizning saytni ochadimi: boshqa sayt yozilsa, kim chaqirgani yo'qoladi */
async function ourSite(u: string): Promise<boolean> {
  const x = new URL(u); if ([SITE_URL, location.origin + location.pathname].some((y) => new URL(y).href === x.origin + x.pathname)) return true;
  try { const r = await fetch(new URL('version.json', x.origin + x.pathname), { cache: 'no-store', signal: AbortSignal.timeout(8000) }); return r.ok && typeof (await r.json()).build === 'string'; } catch { return false; }
}
/** ADMIN: do'stga yuboriladigan havola va do'kon sahifalari */
export function LinkSettings({ say }: { say: (t: string) => void }) {
  const live = useLive(), saved = pulRaw(live.cfg.pul), [link, setLink] = useState(saved.link ?? ''), [play, setPlay] = useState(saved.play ?? ''), [app, setApp] = useState(saved.appstore ?? ''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { setLink(saved.link ?? ''); setPlay(saved.play ?? ''); setApp(saved.appstore ?? ''); }, [saved.link, saved.play, saved.appstore]);
  const read = (t: string, f: (s: string) => string | null) => (t.trim() ? f(t) : undefined), v = read(link, cleanLink), p = read(play, (t) => cleanStore(t, 'play')), a = read(app, (t) => cleanStore(t, 'appstore'));
  const bad = v === null ? `Sayt havolasi noto‘g‘ri. Namuna: ${SITE_URL}` : p === null ? 'Play Market havolasi play.google.com bilan boshlanadi.' : a === null ? 'App Store havolasi apps.apple.com bilan boshlanadi.' : '';
  const put = async () => { setErr(''); if (v && v !== saved.link) { setBusy(true); const ok = await ourSite(v); setBusy(false); if (!ok) return setErr('Bu manzilda Shaharga sayti ochilmadi, shuning uchun saqlanmadi. Manzilni tekshiring.'); } save(live, { link: v ?? undefined, play: p ?? undefined, appstore: a ?? undefined }); say('Havolalar saqlandi.'); };
  const box = (t: string, val: string, set: (s: string) => void, ph: string) => <label className="flex flex-col gap-1.5"><b className="text-[15px]">{t}</b><input type="url" inputMode="url" value={val} onChange={(e) => { set(e.target.value); setErr(''); }} placeholder={ph} className={input} /></label>;
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
      <div><H icon="invite">Do‘stga beriladigan havola</H><p className="text-sm text-ink-2">QR kodda ham, Telegramga yuborilganda ham shu ochiladi. Kim chaqirgani QR kodga o‘zi qo‘shiladi.</p></div>
      {box('Sayt', link, setLink, SITE_URL)}
      <p className="-mt-1 text-sm text-ink-2">Bo‘sh qolsa, shu saytning o‘zi ochiladi. O‘z domeningizni olsangiz, shu yerga yozasiz.</p>
      {box('Play Market', play, setPlay, 'https://play.google.com/store/apps/details?id=…')}
      {box('App Store', app, setApp, 'https://apps.apple.com/app/…')}
      <p className="-mt-1 text-sm text-ink-2">Ilova do‘konga chiqqanda yozing. Shundan keyin do‘st saytga kirganda qayerdan ochishini tanlaydi. Bo‘sh tursa, to‘g‘ri saytga kiradi.</p>
      {(bad || err) && <p role="alert" className="text-sm font-bold text-red-700">{bad || err}</p>}
      <SaveBtn same={!busy && (v ?? undefined) === saved.link && (p ?? undefined) === saved.play && (a ?? undefined) === saved.appstore} off={!!bad || busy || !live.ready} onClick={() => void put()} />
    </section>
  );
}

/** ADMIN: qancha odam do'st orqali keldi va cashback qancha berildi */
export function CashReport() {
  const live = useLive(), p = pulOf(live.cfg.pul), [span, setSpan] = useState(0);
  const day = new Date(live.now).setHours(0, 0, 0, 0), from = [day, day - 6 * 86400_000, day - 29 * 86400_000, 0][span];
  const { drivers: d, riders: r } = cashStats(live.wallets, (id) => !!live.regs[id] || id.startsWith('d'), from);
  const top = Object.values(live.regs).map((x) => ({ x, n: Object.entries(live.walletOf(x.id) ?? {}).filter(([k, m]) => m.k === 'ref' && k !== 'rf' && m.ts >= from).length })).filter((y) => y.n).sort((a, b) => b.n - a.n).slice(0, 10);
  const row = (t: string, v: string, strong = false) => <div className={`flex items-baseline justify-between gap-3 border-b border-hair py-2.5 last:border-0 ${strong ? 'text-base' : 'text-[15px]'}`}><span className={strong ? 'font-bold' : 'text-ink-2'}>{t}</span><b className="flex-none text-right">{v}</b></div>;
  const big = (n: number, t: string, s: string) => <div className="mb-1 flex items-center justify-between gap-3 rounded-2xl bg-brand-soft p-4"><span className="leading-tight"><b className="block text-[32px] leading-none text-brand-ink">{n}</b><span className="text-[13px] text-ink-2">{t}</span></span><span className="text-right leading-tight"><b className="block whitespace-nowrap text-xl">{s}</b><span className="text-[13px] text-ink-2">jami berilgan</span></span></div>;
  return (
    <>
      {!p.cash && <p className="rounded-xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-gold-ink">Cashback hozir o‘chiq. «Sozlash» bo‘limida yoqasiz.</p>}
      <div role="tablist" aria-label="Davr" className="grid grid-cols-4 gap-1 rounded-[14px] bg-white p-1">{['Bugun', '7 kun', '30 kun', 'Hammasi'].map((t, i) => <button key={t} role="tab" aria-selected={span === i} onClick={() => setSpan(i)} className={`h-11 rounded-[11px] text-sm font-extrabold ${span === i ? 'bg-brand text-ink' : 'text-ink-2'}`}>{t}</button>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-4"><H icon="wheel" className="mb-2">Haydovchilar</H>
          {big(d.joined, 'do‘st orqali kelgan haydovchi', som(d.ref))}
          {row('Haydovchilar chaqirgan do‘stlar', `${d.called} ta`)}
          {row('Yo‘lovchilar cashbackdan to‘lagani', som(d.got))}
          {d.game > 0 && row('Yutuqli o‘yin chiptasiga', som(d.game))}
          {row('Do‘st cashbackidan qolgani', som(d.have), true)}
        </section>
        <section className="rounded-2xl bg-white p-4"><H icon="user" className="mb-2">Yo‘lovchilar</H>
          {big(r.joined, 'do‘st orqali kelgan yo‘lovchi', som(r.ref + r.bonus))}
          {row('Yo‘lovchilar chaqirgan do‘stlar', `${r.called} ta`)}
          {row('Do‘st chaqirgani uchun berilgan', som(r.ref))}
          {row('Safarlar uchun berilgan', som(r.bonus))}
          {r.fine > 0 && row('Bekor qilgani uchun ayirilgan', som(r.fine))}
          {row('Yo‘l haqiga ishlatilgan', som(r.spend))}
          {r.game > 0 && row('Yutuqli o‘yin chiptasiga', som(r.game))}
          {row('Hozir qo‘lida turgani', som(r.have), true)}
        </section>
      </div>
      <p className="rounded-2xl bg-white p-4 text-[15px]">Havola orqali boshidan beri <b>{live.friendsOf()} kishi</b> ro‘yxatdan o‘tgan.{live.invitesWait > 0 && <> Shundan <b>{live.invitesWait} tasi</b> birinchi safarini kutyapti, cashbacki safardan keyin beriladi.</>}</p>
      {top.length > 0 && <section className="rounded-2xl bg-white p-4"><H icon="users" className="mb-1">Ko‘p do‘st chaqirgan haydovchilar</H>{top.map(({ x, n }) => <div key={x.id} className="flex items-center justify-between gap-3 border-b border-hair py-2.5 last:border-0"><span className="min-w-0 leading-tight"><b className="block truncate text-[15px]">{x.plate}</b><span className="text-[13px] text-ink-2">{x.name}, {x.vehicle === 'damas' ? 'Damas' : 'yengil avto'}</span></span><b className="flex-none">{n} ta do‘st</b></div>)}</section>}
    </>
  );
}

/** ADMIN: Damas yoki yengil avto haydovchilari, qidiruv va hisobini to'ldirish */
export function DriverWallets({ v, q, setQ, onOther, say }: { v: VehicleType; q: string; setQ: (s: string) => void; onOther: () => void; say: (t: string) => void }) {
  const live = useLive(), { now } = live, on = pulOf(live.cfg.pul).on;
  const [open, setOpen] = useState<string | null>(null);
  const all: Reg[] = [...Object.values(live.regs), ...live.drivers.filter((d) => !live.regs[d.id]).map((d) => ({ id: d.id, name: d.name, plate: d.plate, vehicle: d.vehicle, model: d.model, color: d.color, ts: d.ts }))];
  const found = findDriver(all, q), list = found.filter((d) => d.vehicle === v), other = q.trim() ? found.length - list.length : 0;
  const here = (d: Reg) => { const x = live.drivers.find((y) => y.id === d.id); return !!x && isLive(x, now); };
  const mine = all.filter((d) => d.vehicle === v), minus = mine.filter((d) => balance(live.walletOf(d.id)) < 0).length;
  list.sort((a, b) => a.plate.localeCompare(b.plate) || b.ts - a.ts);
  const name = v === 'damas' ? 'Damas haydovchilari' : 'Yengil avto haydovchilari';
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3"><H icon={name.startsWith('Damas') ? 'van' : 'car'}>{name}</H><span className="text-sm text-ink-2">{mine.length} ta{minus ? <b className="text-red-700">, {minus} tasi qarzda</b> : ''}</span></div>
      {!on && <p className="rounded-xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-gold-ink">Hisob hali yoqilmagan: haydovchilar balansini ko‘rmaydi. «Haydovchi tarifi» bo‘limida yoqasiz.</p>}
      <SendAll key={v} v={v} list={mine} say={say} />
      <label className="relative block"><Icon name="search" size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" /><input value={q} onChange={(e) => { setQ(e.target.value); setOpen(null); }} aria-label="Haydovchini qidirish" placeholder="Telefon oxiri yoki avto raqami" className={`${input} !h-[52px] pl-11`} /></label>
      {other > 0 && <button onClick={onOther} className="h-11 rounded-xl bg-brand-soft text-sm font-extrabold text-brand-ink">{v === 'damas' ? 'Yengil avtolar' : 'Damaslar'} ro‘yxatida {other} ta topildi</button>}
      {!list.length && !other && <p className="py-2 text-[15px] text-ink-2">{q.trim() ? 'Topilmadi. Raqamni tekshiring: haydovchi ilovaga bir marta kirgan bo‘lishi kerak.' : 'Hali haydovchi yo‘q. Ilovaga kirgan haydovchi shu yerda o‘zi chiqadi.'}</p>}
      <div className="flex flex-col gap-2">{list.map((d) => <DriverRow key={d.id} d={d} live1={here(d)} open={open === d.id || (list.length === 1 && !!q.trim())} onOpen={() => setOpen(open === d.id ? null : d.id)} say={say} />)}</div>
    </section>
  );
}

/** HAMMAGA BIR XIL SUMMA: boshlanishida hamma haydovchi birdaniga pul tashlay olmaydi, oldindan berib qo'yiladi */
function SendAll({ v, list, say }: { v: VehicleType; list: Reg[]; say: (t: string) => void }) {
  const live = useLive(), who = v === 'damas' ? 'Damas' : 'yengil avto';
  const [open, setOpen] = useState(false), [n, setN] = useState(50_000), [fresh, setFresh] = useState(false);
  const none = list.filter((d) => !Object.values(live.walletOf(d.id) ?? {}).some((m) => m.k === 'top' || m.k === 'gift')), to = fresh ? none : list;
  if (!list.length) return null;
  const send = () => { const id = newId('t'), ts = Date.now(); to.forEach((d) => live.pay(d.id, [id, { n, k: 'top', ts }])); say(`${to.length} ta ${who} haydovchisiga ${som(n)}dan yuborildi.`); setOpen(false); };
  return (
    <div className={`rounded-2xl border-[1.5px] ${open ? 'border-brand' : 'border-line'}`}>
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left"><Icon name="send" size={20} className="flex-none text-brand-ink" /><span className="min-w-0 flex-1 leading-tight"><b className="block text-base">Hammasiga bir xil summa yuborish</b><span className="text-[13px] text-ink-2">Masalan, boshlanishiga 50 000 so‘mdan</span></span><Icon name="next" size={18} className={`flex-none text-ink-3 ${open ? '-rotate-90' : 'rotate-90'}`} /></button>
      {open && <div className="flex flex-col gap-3 border-t border-hair p-3.5">
        <div role="radiogroup" aria-label="Kimlarga" className="grid grid-cols-2 gap-1 rounded-xl bg-soft p-1">{([[false, `Hammasiga (${list.length})`], [true, `Hali olmaganlarga (${none.length})`]] as const).map(([k, t]) => <button key={t} role="radio" aria-checked={fresh === k} onClick={() => setFresh(k)} className={`min-h-10 rounded-lg px-1 text-sm font-extrabold leading-tight ${fresh === k ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{t}</button>)}</div>
        <div className="flex gap-2">{[20_000, 50_000, 100_000].map((x) => <button key={x} aria-pressed={n === x} onClick={() => setN(x)} className={`h-11 flex-1 rounded-xl border-[1.5px] text-[15px] font-extrabold ${n === x ? 'border-brand bg-brand-soft' : 'border-line'}`}>{spaced(x)}</button>)}</div>
        <input inputMode="numeric" aria-label="Har biriga" value={spaced(n)} placeholder="Boshqa summa" onChange={(e) => setN(digits(e.target.value))} className={`${input} !h-[52px] text-lg`} />
        {n > 0 && to.length > 0 && live.ready ? <ConfirmButton key={`${n}${fresh}${to.length}`} confirmText={`Ha, jami ${som(n * to.length)}`} onConfirm={send} className="h-[52px] w-full rounded-xl bg-brand text-base font-extrabold text-ink">{to.length} ta haydovchiga {som(n)}dan yuborish</ConfirmButton> : <p className="text-sm text-ink-2">{to.length ? 'Summani yozing.' : 'Hamma haydovchi pul olgan.'}</p>}
      </div>}
    </div>
  );
}

function DriverRow({ d, live1, open, onOpen, say }: { d: Reg; live1: boolean; open: boolean; onOpen: () => void; say: (t: string) => void }) {
  const live = useLive(), w = live.walletOf(d.id), b = balance(w);
  const [n, setN] = useState(0), [minus, setMinus] = useState(false);
  const ok = () => { if (!n || !live.ready) return; live.pay(d.id, [newId('t'), { n: minus ? -n : n, k: 'top', ts: Date.now() }]); say(`${d.plate}: ${signed(minus ? -n : n, som)}. Balans ${som(b + (minus ? -n : n))}.`); setN(0); setMinus(false); };
  return (
    <div className={`rounded-2xl border-[1.5px] ${open ? 'border-brand' : 'border-line'}`}>
      <button aria-expanded={open} onClick={onOpen} className="flex min-h-[64px] w-full items-center gap-3 px-3.5 py-2 text-left">
        <span title={live1 ? 'Hozir ishda' : 'Ishda emas'} className={`h-2.5 w-2.5 flex-none rounded-full ${live1 ? 'bg-brand' : 'bg-mute'}`} />
        <span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{d.plate || 'Raqamsiz'}</b><span className="block truncate text-[13px] text-ink-2">{d.name}{d.model ? `, ${d.model}` : ''}{d.p4 ? `, tel …${d.p4}` : ''}</span></span>
        <b className={`flex-none text-lg ${b < 0 ? 'text-red-700' : ''}`}>{b < 0 ? '−' : ''}{som(Math.abs(b))}</b>
      </button>
      {open && <div className="flex flex-col gap-3 border-t border-hair p-3.5">
        <div role="radiogroup" aria-label="Amal" className="grid grid-cols-2 gap-1 rounded-xl bg-soft p-1">{([[false, 'Qo‘shish'], [true, 'Ayirish']] as const).map(([k, t]) => <button key={t} role="radio" aria-checked={minus === k} onClick={() => setMinus(k)} className={`h-10 rounded-lg text-sm font-extrabold ${minus === k ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{t}</button>)}</div>
        <div className="flex gap-2"><input inputMode="numeric" aria-label="Summa" value={spaced(n)} placeholder="Summa" onChange={(e) => setN(digits(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter') ok(); }} className={`${input} flex-1 !h-[52px] text-lg`} />
          <button disabled={!n || !live.ready} onClick={ok} className="h-[52px] flex-none rounded-xl bg-brand px-5 text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">Tasdiqlash</button></div>
        {n > 0 && <p className="text-sm text-ink-2">Balans: {som(b)} → <b className="text-ink">{som(b + (minus ? -n : n))}</b></p>}
        <History rows={rowsOf(w, true)} max={8} />
        {!live1 && <ConfirmButton confirmText="Ha, ro‘yxatdan olinsin" onConfirm={() => { live.dropReg(d.id); live.clearDriver(d.id); }} className="h-10 text-sm font-bold text-red-700">Ro‘yxatdan olish</ConfirmButton>}
      </div>}
    </div>
  );
}

/** HAYDOVCHI: balansi, kunlik to'lovlari va harakatlar */
export function DriverWallet({ me, vehicle, comfort, onClose }: { me: string; vehicle: VehicleType; comfort: boolean; onClose: () => void }) {
  const live = useLive(), p = pulOf(live.cfg.pul), w = live.walletOf(me), b = balance(w), tg = live.cfg.help?.tg ?? live.cfg.tg, tel = live.cfg.help?.tels[0] ?? p.tel;
  const pct = pctOf(p, vehicle), s = svcOf(live.cfg), tiers = (vehicle === 'damas' ? ['damas'] : comfort ? ['birga', 'butun', 'komfort'] : ['birga', 'butun']).filter((t) => (t === 'damas' || t === 'birga' ? s.line : s.free)) as Tier[], tname = (t: Tier) => (!s.free && t === 'birga' ? 'Yo‘nalish' : !s.line && t === 'butun' ? 'Taksi' : TIER_NAME[t]);
  return (
    <Overlay title="Hisobim" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className={`rounded-2xl p-5 text-center ${b < 0 ? 'bg-gold-soft' : 'bg-brand-soft'}`}><span className="block text-[15px] font-bold text-ink-2">Balans</span><b className={`block text-[40px] leading-tight ${b < 0 ? 'text-red-700' : 'text-brand-ink'}`}>{b < 0 ? '−' : ''}{som(Math.abs(b))}</b>{b < 0 && <span className="text-[15px] font-bold">Hisobingizni to‘ldiring</span>}</div>
        {tel && <a href={`tel:${tel}`} className="flex h-14 items-center justify-center gap-2 rounded-xl2 bg-brand text-base font-extrabold text-ink"><Icon name="phone" size={20} />To‘ldirish uchun adminga qo‘ng‘iroq</a>}
        {tg && <a href={`https://t.me/${tg}`} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-line text-[15px] font-extrabold"><Icon name="send" size={18} />Telegram orqali yozish</a>}
        {!tel && !tg && <p className="text-center text-[15px] text-ink-2">Hisobni to‘ldirish uchun adminga murojaat qiling.</p>}
        {pct.on && <div className="rounded-2xl bg-bg p-4"><div className="flex justify-between gap-3 text-[15px]"><b>Foizli tarif</b><b>{pctText(pct.n)}</b></div><p className="mt-1 text-[13px] text-ink-2">Har tugagan safaringiz narxidan yechiladi. Masalan, {som(10000)}lik safardan {som(pctSum(10000, pct.n))}. Bekor bo‘lgan buyurtmadan olinmaydi.{dailyOn(p, vehicle) ? '' : ' Kunlik summa olinmaydi.'}</p></div>}
        {dailyOn(p, vehicle) && tiers.length > 0 && <div className="rounded-2xl bg-bg p-4"><b className="text-[15px]">Kunlik tarif</b>{tiers.map((t) => <div key={t} className="flex justify-between gap-3 pt-1.5 text-[15px]"><span className="text-ink-2">{tname(t)}</span><span><b>{som(p.fee[t])}</b>{w?.[`k${dayKey(live.now)}-${t}`] ? <span className="text-brand-ink">, bugun yechildi</span> : ''}</span></div>)}<p className="mt-2 text-[13px] text-ink-2">Kuniga bir marta, shu tarifda birinchi safaringiz tugaganda yechiladi. Ishlamagan kuningiz yechilmaydi.</p></div>}
        <div><b className="text-base">Harakatlar</b><History rows={rowsOf(w, true)} /></div>
      </div>
    </Overlay>
  );
}

/** YO'LOVCHI: cashbacki */
export function CashbackSheet({ me, driver, onInvite, onClose }: { me: string; driver?: boolean; onInvite: () => void; onClose: () => void }) {
  const live = useLive(), p = pulOf(live.cfg.pul), w = live.walletOf(me), one = live.cfg.damasSeat;
  return (
    <Overlay title="Cashback" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl bg-brand-soft p-5 text-center"><span className="block text-[15px] font-bold text-ink-2">Yig‘ilgan</span><b className="block text-[40px] leading-tight text-brand-ink">{som(driver ? driverCash(w) : cashback(w))}</b></div>
        {driver ? <p className="text-[15px] leading-relaxed">Bu yerda sizning mablag‘ingiz yig‘iladi. {p.ref > 0 ? `Do‘stingizni ilovaga chaqirsangiz, har biri uchun ${som(p.ref)} qo‘shiladi. ` : ''}Do‘stingiz haydovchi bo‘lsa ham, yo‘lovchi bo‘lsa ham hisoblanadi. Yig‘ilgan cashbackdan kelgusida ilova ichida pul o‘rnida foydalanasiz. Qancha ko‘p do‘st chaqirsangiz, shuncha ko‘p yig‘iladi, yo‘lovchingiz ham ko‘payadi.</p>
          : <p className="text-[15px] leading-relaxed">{p.bonus > 0 ? `Har safaringiz uchun ${som(p.bonus)} cashback qo‘shiladi. ` : ''}{p.ref > 0 ? `Do‘stingizni chaqirsangiz, ${p.bonus > 0 ? 'yana ' : ''}${som(p.ref)} cashback olasiz. ` : ''}{p.on && p.cbPay ? 'Yo‘l haqiga yetganda, bekatga yaqinlashganingizda undan to‘lashni o‘zimiz so‘raymiz.' : 'Yig‘ilgan cashbackni keyinchalik yo‘l haqiga to‘laysiz, bu imkoniyat ochilganda ilovada ko‘rasiz.'}{svcOf(live.cfg).line ? ` Masalan, ${som(one)} yig‘ilsa, bitta Damas safariga yetadi.` : ''}{p.bonus > 0 ? ` Haydovchi yo‘lga chiqqandan keyin bekor qilsangiz, ${som(p.bonus)} ayiriladi.` : ''}</p>}
        {p.ref > 0 && <button onClick={onInvite} className="flex h-14 items-center justify-center gap-2 rounded-xl2 bg-brand text-base font-extrabold text-ink"><Icon name="invite" size={21} />Do‘st chaqirib, cashback olish</button>}
        <History rows={rowsOf(w, !!driver).filter(([, m]) => !driver || m.k === 'ref' || m.k === 'game')} />
      </div>
    </Overlay>
  );
}

/** QR kod: internetga chiqmasdan, telefonning o'zida chiziladi. Tungi rejimda ham oq fonda qora: kamera shuni yaxshi o'qiydi */
function Qr({ text }: { text: string }) {
  const [n, d] = useMemo(() => { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; return [n + 8, d]; }, [text]);
  return <svg role="img" aria-label="Taklif QR kodi" viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" className="w-full max-w-[250px] rounded-2xl border-[1.5px] border-line"><rect width={n} height={n} fill="#fff" /><path d={d} fill="#101817" /></svg>;
}
/** DO'ST CHAQIRISH: shaxsiy havola va tushuntirish (yo'lovchi va haydovchi uchun bitta) */
export function InviteSheet({ me, phone: mine, onClose }: { me: string; phone?: string; onClose: () => void }) {
  const live = useLive(), p = pulOf(live.cfg.pul), w = live.walletOf(me), [num, setNum] = useState('+998 '), [note, setNote] = useState<{ t: string; ok?: boolean } | null>(null);
  const paid = p.cash && p.ref > 0, site = p.link ?? (live.demo ? SITE_URL : location.origin + location.pathname), url = inviteUrl(site, me), sum = som(p.ref), friends = live.friendsOf(me);
  // Reklama havolasida kim chaqirgani yo'q: kanalga tarqalsa ham faqat raqami yozib qo'yilgan do'st hisoblanadi
  const text = `Shaharga: ${slogan(svcOf(live.cfg))}. ` + 'Mashina qayerdaligi xaritada ko‘rinadi, narxi oldindan ma’lum. Kiring va sinab ko‘ring!';
  const done = Object.entries(w ?? {}).filter(([id, m]) => m.k === 'ref' && id !== 'rf').length, wait = live.friendsWait(me);
  async function telegram() {
    const typed = num.replace(/\D/g, '').replace(/^998/, ''), ph = typed ? cleanPhone(num) : null;
    if (typed && !ph) return setNote({ t: 'Raqamni to‘liq yozing yoki o‘chirib tashlang. Namuna: 90 123 45 67' });
    if (ph && ph === mine) return setNote({ t: 'Bu o‘zingizning raqamingiz. Do‘stingiznikini yozing.' });
    // Oyna bosilgan zahoti ochiladi: iPhone kutib turgandan keyin ochishga ruxsat bermaydi
    window.open(`https://t.me/share/url?url=${encodeURIComponent(adUrl(site))}&text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    if (!ph) return setNote(null);
    const k = await live.inviteByPhone(me, ph, mine);
    setNote(k === 'ok' ? { ok: true, t: `${showPhone(ph)} yozib qo‘yildi. 30 kun ichida shu raqam bilan kirsa, siz chaqirgan bo‘lasiz.` } : { t: { off: 'Internet yo‘q, raqam yozilmadi. Qayta bosing.', mine: 'Bu o‘zingizning raqamingiz.', old: 'Bu raqam oldin ro‘yxatdan o‘tgan, u hisoblanmaydi.', taken: 'Bu raqamni boshqa odam sizdan oldin yozgan.', many: 'Bir kunda 20 ta raqam yozish mumkin. Ertaga davom eting.' }[k] });
    if (k === 'ok') setNum('+998 ');
  }
  return (
    <Overlay title={paid ? 'Do‘st chaqirish' : 'Do‘stlarni taklif qilish'} onClose={onClose}>
      <div className="flex flex-col gap-4">
        {!paid ? <div className="rounded-2xl bg-brand-soft p-5 text-center"><b className="block text-xl leading-tight">Shahargani do‘stlaringizga ham ulashing</b><span className="mt-1.5 block text-[15px] text-ink-2">Ilovada odam qancha ko‘p bo‘lsa, mashina ham, yo‘lovchi ham shuncha tez topiladi.</span></div>
        : <div className="rounded-2xl bg-brand-soft p-5 text-center"><span className="block text-[15px] font-bold text-ink-2">Har bir do‘st uchun</span><b className="block text-[40px] leading-tight text-brand-ink">{sum}</b><span className="text-[15px] font-bold">Siz ham, do‘stingiz ham olasiz</span></div>}
        <div className="flex flex-col items-center gap-3"><b className="text-center text-lg leading-tight">Do‘stingiz telefon kamerasini shu kodga tutsin</b><Qr text={url} /></div>
        <div className="flex flex-col gap-2.5 rounded-2xl border-[1.5px] border-line p-4">
          <b className="text-lg leading-tight">Do‘stingiz uzoqda bo‘lsa</b>
          <label className="flex flex-col gap-1.5"><span className="text-[14px] text-ink-2">Telefon raqamini yozing: shu raqam bilan kirsa, siz chaqirgan bo‘lasiz</span><input type="tel" inputMode="tel" autoComplete="off" aria-label="Do‘stingizning telefon raqami" value={num} onChange={(e) => { setNum(e.target.value); setNote(null); }} className="h-14 w-full rounded-[14px] border-2 border-line px-4 text-lg font-extrabold tracking-wide outline-none focus:border-brand" /></label>
          <button onClick={() => void telegram()} className="flex h-[58px] items-center justify-center gap-2 rounded-xl2 bg-brand text-lg font-extrabold text-ink"><Icon name="send" size={20} />Telegramdan yuborish</button>
          {note && <p role={note.ok ? 'status' : 'alert'} className={`text-sm font-bold ${note.ok ? 'text-brand-ink' : 'text-red-700'}`}>{note.t}</p>}
          <p className="text-[13px] text-ink-2">Guruhga ham yuborsa bo‘ladi. Raqami yozilmaganlar o‘zi kirgan hisoblanadi.</p>
        </div>
        {live.demo && <p className="text-center text-[13px] text-ink-2">Bu sinov sahifasi: havolani asosiy saytda sinang.</p>}
        {paid && <ol className="flex flex-col gap-3">{['Do‘stingiz QR kodni skanerlaydi yoki siz raqamini yozib, Telegramdan yuborasiz.', 'O‘zining telefon raqami bilan ro‘yxatdan o‘tadi.', 'Yo‘lovchi bo‘lsa birinchi safaridan, haydovchi bo‘lsa birinchi buyurtmasidan keyin ikkalangizga cashback tushadi.'].map((t, i) => <li key={t} className="flex items-start gap-3 text-[15px] leading-snug"><b className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-brand-soft text-brand-ink">{i + 1}</b><span className="pt-0.5">{t}</span></li>)}</ol>}
        {!paid ? friends > 0 && <p className="rounded-2xl bg-bg p-4 text-center text-[15px]">Siz chaqirgan <b>{friends} ta do‘stingiz</b> qo‘shildi</p>
        : <div className="flex justify-between gap-3 rounded-2xl bg-bg p-4 text-[15px]"><span><b className="block text-lg">{done} ta do‘st</b><span className="text-ink-2">{wait ? `Yana ${wait} tasi birinchi safarini kutyapti` : 'Hisoblangan do‘stlaringiz'}</span></span><b className="flex-none text-lg text-brand-ink">{som(refSum(w))}</b></div>}
        {paid && <p className="text-[13px] text-ink-2">Raqami oldin ro‘yxatdan o‘tgan odam uchun cashback berilmaydi.</p>}
      </div>
    </Overlay>
  );
}
/** Menyudagi qator */
export function InviteRow({ onClick }: { onClick: () => void }) {
  const p = pulOf(useLive().cfg.pul), paid = p.cash && p.ref > 0;
  return <button onClick={onClick} className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-brand-soft px-3.5 text-left"><span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand text-ink"><Icon name="invite" size={21} /></span><span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{paid ? 'Do‘st chaqirish' : 'Do‘stlarni taklif qilish'}</b><span className="text-[13px] text-ink-2">{paid ? 'Cashback oling' : 'Ilovani do‘stingizga yuboring'}</span></span><Icon name="next" className="flex-none text-ink-3" /></button>;
}
/** Do'st cashbacki tushganda va haydovchi hisobi yoqilib, cashback unga qo'shilganda xabar */
export function useCashNews(me: string | undefined, driver: boolean, flash: (t: string) => void) {
  const live = useLive(), { ready, kv, invited } = live, p = pulOf(live.cfg.pul), sum = refSum(live.walletOf(me)), on = driver && p.on, f = useRef(flash);
  f.current = flash;
  useEffect(() => {
    if (!ready || !me || !sum) return;
    const key = 'ug-cb-told-' + me, [was, n] = (kv.get(key) ?? '0:0').split(':'), add = sum - (on && was !== '1' ? 0 : Number(n));
    if (on ? was === '1' && add <= 0 : add <= 0) return;
    kv.set(key, `${on ? 1 : was}:${sum}`);
    speak('cbadd'); f.current(on ? `Hisobingizga ${som(add)} cashbackdan qo‘shildi` : `Do‘st chaqirish uchun ${som(add)} cashback qo‘shildi`);
  }, [ready, me, sum, on]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!invited) return;
    if (p.cash && p.ref > 0) f.current(invited === 'new' ? `Do‘stingiz taklifi qabul qilindi. Birinchi ${driver ? 'buyurtmangizdan' : 'safaringizdan'} keyin ${som(p.ref)} cashback olasiz` : 'Bu raqam oldin ro‘yxatdan o‘tgan, shuning uchun taklif cashbacki berilmaydi');
    live.clearInvited();
  }, [invited]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function CashAsk({ o, have, onYes, onNo }: { o: OrderView; have: number; onYes: () => void; onNo: () => void }) {
  return (
    <div className="absolute inset-0 z-[946] flex items-end justify-center bg-black/50 sm:items-center">
      <div role="alertdialog" aria-label="Cashbackdan to‘laysizmi?" className="flex w-full max-w-[480px] flex-col gap-4 rounded-t-[26px] bg-white p-5 text-center sm:rounded-[26px]">
        <h2 className="text-xl font-extrabold leading-tight">Yo‘l haqini cashbackdan to‘laysizmi?</h2>
        <div className="rounded-2xl bg-brand-soft py-4 text-brand-ink"><b className="block text-[40px] leading-tight">{som(o.price)}</b><span className="text-[15px]">Cashbackingiz {som(have)}, to‘lasangiz {som(have - o.price)} qoladi</span></div>
        <button onClick={onYes} className="flex h-[58px] items-center justify-center gap-2.5 rounded-xl2 bg-brand text-lg font-extrabold text-ink"><Icon name="coins" size={24} />Ha, cashbackdan to‘layman</button>
        <button onClick={onNo} className="h-12 text-[15px] font-extrabold text-ink-2">Yo‘q, naqd to‘layman</button>
      </div>
    </div>
  );
}
