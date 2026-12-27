// YUTUQLI O'YIN oynalari: xaritadagi sovg'a, qatnashish, g'olibga xabar va admin bo'limi (ro'yxat, Excel, lototron).
import { useEffect, useMemo, useRef, useState } from 'react';
import { open, seal, showPhone } from '../live/contact';
import { alarmStage, dayInput, fromInput, gameIcs, gameFor, inTime, leftText, needOf, newTicket, pool, ticketNo, timeInput, titleOf, tripsIn, waiting, winPhone, type GameRole } from '../live/game';
import { som } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import { balance, cashback, driverCash, pulOf } from '../live/pul';
import type { Game, GameEntry } from '../live/types';
import { say } from '../live/voice';
import { download, makeXlsx } from '../live/xlsx';
import { PrizeEditor, PrizeList } from './Prizes';
import { Stage } from './Stage';
import { ConfirmButton, Icon, Overlay } from './ui';

const dmy = (t: number) => { const d = new Date(t); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
const input = 'w-full min-w-0 rounded-xl border-[1.5px] border-line px-3 text-base font-bold outline-none focus:border-brand';

/** Sovg'a qutisi: lentali, ichidan yorug'lik chiqib turadi */
export function Gift({ size = 34 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="ug-gift"><rect x="5" y="18" width="30" height="18" rx="3.500" fill="#12CDBB" /><rect x="5" y="18" width="30" height="5" fill="#0B9A8E" opacity=".45" /><g className="lid"><rect x="3" y="12" width="34" height="8" rx="2.500" fill="#0EA99B" /><rect x="17" y="12" width="6" height="8" fill="#FFC61A" /><path d="M20 12c-3-7-10.500-8-10.500-3.500C9.500 12 15 12 20 12zM20 12c3-7 10.500-8 10.500-3.500C30.500 12 25 12 20 12z" fill="none" stroke="#FFC61A" strokeWidth="2.800" strokeLinejoin="round" /></g><rect x="17" y="20" width="6" height="16" fill="#FFC61A" /></svg>;
}

/** Yo'lovchi yoki haydovchi: shart bajarilsa o'zi qatnashchi bo'ladi, yutsa xabar chiqadi */
/** Xaritadagi sovg'a: bosilganda nima ochiladi va tagidagi yozuv */
/** Admin lototronni ochib turibdimi (on) va haqiqiy aylantirish nechanchi marta boshlandi (spin). Yengil belgi: 2 soniyada 1 bayt */
export function useOnAir(g: Game | undefined) {
  const wire = useLive().air(), id = g?.on ? g.id : '', [st, setSt] = useState({ on: false, spin: 0 }), last = useRef(0), hit = useRef(0);
  useEffect(() => {
    if (!wire || !id) return;
    const set = (on: boolean) => setSt((s) => (s.on === on ? s : { ...s, on }));
    const off = wire.listen('l' + id, (_, d) => { if (!d[0]) { last.current = 0; set(false); return; } last.current = Date.now(); set(true); if (d[0] === 2) { if (Date.now() - hit.current > 6000) setSt((s) => ({ on: true, spin: s.spin + 1 })); hit.current = Date.now(); } });
    const t = setInterval(() => { if (last.current && Date.now() - last.current > 7000) { last.current = 0; set(false); } }, 2000);
    return () => { off(); clearInterval(t); set(false); };
  }, [wire, id]);
  return st;
}
export function giftOf(g: Game | undefined, now: number, wins: number, open: () => void, onAir = false) {
  if (g && onAir) return { open, play: true, note: 'Jonli' };
  return g ? { open, play: !!g.at && now >= g.at && !wins, note: wins ? 'G‘olib' : !g.at ? undefined : now < g.at ? leftText(g.at - now) : 'Jonli' } : undefined;
}
export function GameLayer({ role, trips, opened, onClose, onPhone, flash, onAir, free, onOpen }: { onAir: { on: boolean; spin: number }; free: boolean; onOpen: () => void; flash: (t: string) => void; role: GameRole; trips: number[]; opened: boolean; onClose: () => void; onPhone: () => void }) {
  const live = useLive(), { cfg, profile, ready, now, keys, kv } = live, g = cfg.game, on = gameFor(g, role), tag = live.myTag;
  const all = live.entriesOf(g?.id), wins = live.winsOf(g?.id).filter((w) => now - w.ts > 12_000), myId = g ? kv.get('ug-tkt-' + g.id) ?? undefined : undefined, mine = myId ? all[myId] : undefined, got = !!mine || live.gotTicket(g?.id), won = myId ? wins.find((w) => w.tag === myId) : undefined;
  // Vaqti belgilangan bo'lsa, sovg'a bosilganda lototron oynasi ochiladi, shartlari uning ichida
  const [info, setInfo] = useState(false), stay = useRef(false); if (!opened) stay.current = false; else if (g?.at || onAir.on) stay.current = true;
  const show = opened && stay.current && !info, shut0 = () => { setInfo(false); onClose(); };
  // Admin haqiqiy o'yinni boshladi: bo'sh turganlarda lototron o'zi ochiladi, band bo'lganlarga faqat xabar
  useEffect(() => { if (!onAir.spin || !on || opened) return; if (free) onOpen(); else flash('Yutuqli o‘yin boshlandi. Sovg‘ani bosib, jonli ko‘ring.'); }, [onAir.spin]); // eslint-disable-line react-hooks/exhaustive-deps
  const have = g ? tripsIn(g, trips) : 0, need = g ? needOf(g, role) : 0, pul = pulOf(cfg.pul), w = live.walletOf(profile?.id);
  const money = role === 'p' ? cashback(w) : Math.max(0, Math.min(driverCash(w), pul.on ? balance(w) : Infinity));
  const [seen, setSeen] = useState(() => kv.get('ug-won') ?? ''), busy = useRef('');
  async function enter(how: GameEntry['h']) {
    if (!g || !tag || !profile || got || busy.current === g.id) return;
    busy.current = g.id;
    const s = g.pk && keys && profile.phone ? await seal(keys, g.pk, profile.phone).catch(() => undefined) : undefined;
    if (how === 'cash') live.pay(profile.id, [`g${g.id}`, { n: -g.price, k: 'game', ts: Date.now() }]);
    const id = newTicket((x) => !!all[x]); kv.set('ug-tkt-' + g.id, id);
    live.enterGame(g.id, id, { n: profile.name, r: role, h: how, t: have, ts: Date.now(), pl: profile.plate, v: profile.vehicle, pk: s ? keys!.pub : undefined, s });
  }
  // Shart bajarildi: chipta o'zi beriladi (g'olib aniqlangandan keyin emas)
  const ok = on && ready && !!tag && !got && !live.winsOf(g!.id).length && have >= need && now >= g!.from && (!g!.at || now < g!.at);
  useEffect(() => { if (ok) void enter('trip'); }, [ok]); // eslint-disable-line react-hooks/exhaustive-deps
  const alert = !!won && !!g?.on && seen !== g.id;
  useEffect(() => { if (alert) say('won'); }, [alert]);
  // Qatnashganlarga: yutuq chiqdi (bir marta, faqat yaqinda bo'lgan bo'lsa)
  const fresh = wins[wins.length - 1], news = on && mine && fresh && fresh.tag !== myId && now - fresh.ts < 10 * 60_000 ? g!.id + fresh.tag : '';
  useEffect(() => { if (!news || kv.get('ug-drawn') === news) return; kv.set('ug-drawn', news); if (show) return; say('drawn'); flash(`Yutuqli o‘yinda g‘olib: ${fresh.n}, chipta № ${ticketNo(fresh.tag)}`); }, [news]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g || !on) return null;
  const over = now > g.to, soon = now < g.from, shut = () => { setSeen(g.id); kv.set('ug-won', g.id); }, tel = cfg.help?.tels[0] ?? pul.tel;
  if (show) return <Stage g={g} mine={myId} onInfo={() => setInfo(true)} onClose={shut0} />;
  if (alert) return (
    <div className="absolute inset-0 z-[947] flex items-center justify-center bg-black/50 p-5">
      <div role="alertdialog" aria-label="Siz yutdingiz" className="flex w-full max-w-[420px] flex-col items-center gap-3 rounded-[26px] bg-white p-6 text-center">
        <Gift size={84} /><h2 className="text-2xl font-extrabold leading-tight">Tabriklaymiz, siz yutdingiz!</h2><p className="text-lg font-bold text-brand-ink">{won!.pz?.n ?? titleOf(g)}</p>
        <p className="text-[15px] text-ink-2">Chiptangiz: <b className="text-ink">№ {ticketNo(won!.tag)}</b>. Sovg‘ani olish uchun {tel ? 'qo‘ng‘iroq qilib, shu raqamni ayting.' : 'yordam markaziga murojaat qiling.'}</p>
        {tel && <a href={`tel:${tel}`} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl2 bg-brand text-lg font-extrabold text-ink"><Icon name="phone" />{showPhone(tel)}</a>}
        <button onClick={shut} className="h-12 w-full text-[15px] font-extrabold text-ink-2">Yopish</button>
      </div>
    </div>
  );
  if (!opened) return null;
  const sell = g.price > 0 && (pul.cash || money > 0);
  return (
    <Overlay title="Yutuqli o‘yin" onClose={() => (stay.current ? setInfo(false) : shut0())}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-brand-soft p-5 text-center"><Gift size={92} /><b className="text-2xl leading-tight">{titleOf(g)}</b><span className="text-[15px] text-ink-2">{dmy(g.from)} dan {dmy(g.to)} gacha</span>{g.at && !wins.length && <b className="text-[15px]">{now < g.at ? `Lototron: ${dmy(g.at)}, ${new Date(g.at).toTimeString().slice(0, 5)}` : 'Lototron boshlandi'}</b>}</div>
        {wins.length > 0 && <div className="rounded-2xl bg-gold-soft p-4 text-center"><b className="block text-base">{wins.length > 1 ? 'G‘oliblar' : 'G‘olib aniqlandi'}</b>{wins.map((x) => <span key={x.tag} className="mt-1.5 block text-[15px] leading-relaxed"><b className="block text-lg">{x.n}{x.tag === myId ? ' (siz)' : ''}</b>{x.pz && <>Yutug‘i: <b>{x.pz.n}</b><br /></>}Chipta raqami: № {ticketNo(x.tag)}{winPhone(x) && <><br />Telefon raqami: {winPhone(x)}</>}</span>)}</div>}
        {got ? <div className="rounded-2xl border-2 border-brand p-4 text-center"><span className="flex items-center justify-center gap-2 text-base font-extrabold text-brand-ink"><Icon name="check" size={20} />Siz qatnashyapsiz</span>{mine && <b className="mt-1 block text-2xl tracking-wide">№ {ticketNo(myId!)}</b>}<span className="text-[13px] text-ink-2">{mine ? 'Chipta raqamingiz.' : 'Chiptani boshqa telefonda olgansiz.'} Har kimda bittadan, imkoniyat hammada teng</span></div>
          : wins.length > 0 ? null : <div className="flex flex-col gap-3 rounded-2xl bg-bg p-4">
            <div className="flex items-baseline justify-between gap-3"><b className="text-[15px]">{role === 'p' ? 'Safarlaringiz' : 'Bajargan buyurtmalaringiz'}</b><b className="text-xl">{Math.min(have, need)} / {need}</b></div>
            <div role="progressbar" aria-valuenow={have} aria-valuemax={need} className="h-3 overflow-hidden rounded-full bg-hair"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (have / need) * 100)}%` }} /></div>
            <p className="text-[15px] text-ink-2">{!tag ? 'Qatnashish uchun telefon raqamingiz kerak: bitta raqamga bitta chipta beriladi.' : soon ? `O‘yin ${dmy(g.from)} da boshlanadi.` : over ? 'O‘yin muddati tugadi, g‘olib tez orada aniqlanadi.' : `Yana ${need - have} ta ${role === 'p' ? 'safar qilsangiz' : 'buyurtma bajarsangiz'}, chipta o‘zi beriladi.`}</p>
            {!tag && <button onClick={onPhone} className="h-12 rounded-xl bg-brand text-[15px] font-extrabold text-ink">Telefon raqamini yozish</button>}
            {tag && sell && inTime(g, now) && (!g.at || now < g.at) && (money >= g.price ? <ConfirmButton confirmText={`Ha, ${som(g.price)} ayirilsin`} onConfirm={() => void enter('cash')} className="h-12 w-full rounded-xl border-2 border-brand text-[15px] font-extrabold">Cashbackdan olish, {som(g.price)}</ConfirmButton> : <p className="text-[13px] text-ink-2">Yoki cashbackdan {som(g.price)} to‘lab olsa bo‘ladi. Sizda hozir {som(money)}.</p>)}
          </div>}
        <PrizeList g={g} />
        {g.terms.trim() && <section><h2 className="mb-1.5 text-[17px] font-extrabold">Shartlari</h2><p className="whitespace-pre-line text-[15px] leading-relaxed">{g.terms}</p></section>}
        <p className="text-[13px] leading-relaxed text-ink-2">Hozir {Object.keys(all).length} kishi qatnashyapti. G‘olib tasodifiy tanlanadi. O‘yinda ismlar va chipta raqamlari lototronda ko‘rinadi, g‘olibning ismi, chipta raqami va telefon raqami (o‘rtasi yashirilgan holda, +998 90 XXX-12-34) e’lon qilinadi. Qatnashganingizda ismingiz va telefoningiz o‘yin tashkilotchisiga ko‘rinadi.</p>
      </div>
    </Overlay>
  );
}

const month = () => { const d = new Date(); return { from: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), to: new Date(d.getFullYear(), d.getMonth() + 1, d.getDate(), 23, 59, 59).getTime() }; };
/** ADMIN */
/** ADMIN OGOHLANTIRISHI: o'yin vaqti yaqinlashganda qaysi bo'limda bo'lsa ham tepada chiqadi va ovoz beradi */
export function GameAlarm({ onOpen }: { onOpen: () => void }) {
  const live = useLive(), { now, ready } = live, g = live.cfg.game, st = ready ? alarmStage(g, live.winsOf(g?.id).length, now) : 0;
  const last = useRef(0), busy = () => !!document.querySelector('[role=dialog][aria-label="Lototron"]'); // sahna ochiq: videoga xalaqit bermaydi
  const loud = st === 3 ? Math.min(10, Math.floor((now - g!.at!) / 60_000)) : -1; // vaqti o'tsa, har daqiqada, ko'pi bilan 10 marta
  const key = st >= 2 && loud < 10 ? `${g!.id}${g!.at}${st}${Math.max(0, loud)}` : '';
  useEffect(() => {
    if (!key || busy() || Date.now() - last.current < 5000) return;
    last.current = Date.now(); say(st === 3 ? 'gametime' : 'gamesoon');
    try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(st === 3 ? 'O‘yin vaqti bo‘ldi' : 'O‘yingacha 10 daqiqa qoldi', { body: `${titleOf(g!)}. ${st === 3 ? 'Lototronni aylantiring.' : 'Lototronni tayyorlang.'}`, tag: 'ug-game' }); } catch { /* telefonda ruxsat etilmagan */ }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!st || !g) return null;
  return (
    <div role={st === 3 ? 'alert' : 'status'} className={`flex flex-none flex-wrap items-center gap-3 border-b border-line px-4 py-3 ${st === 3 ? 'bg-[#FFC61A] text-[#101817]' : st === 2 ? 'bg-brand text-ink' : 'bg-brand-soft'}`}>
      <Gift size={38} /><span className="min-w-[190px] flex-1 leading-snug"><b className="block text-base">{st === 3 ? 'O‘yin vaqti bo‘ldi! O‘yinni o‘tkazish kerak' : `Yutuqli o‘yin boshlanishiga ${leftText(g.at! - now)} qoldi`}</b><span className="text-sm">{titleOf(g)}. {st === 3 ? 'Qatnashchilar kutyapti, lototronni aylantiring.' : `${dmy(g.at!)}, soat ${new Date(g.at!).toTimeString().slice(0, 5)} da o‘tkaziladi.`}</span></span>
      <button onClick={onOpen} className={`h-12 rounded-xl px-5 text-[15px] font-extrabold ${st === 3 ? 'bg-[#101817] text-[#fff]' : 'bg-white'}`}>{st === 1 ? 'Ko‘rish' : 'Lototronni ochish'}</button>
    </div>
  );
}
export function GameAdmin({ say: tell, auto, onAuto }: { say: (t: string) => void; /** ogohlantirishdan kelindi: sahna darhol ochiladi */ auto?: boolean; onAuto?: () => void }) {
  const live = useLive(), { cfg, now, keys, ready } = live, g = cfg.game;
  const blank = (): Game => ({ id: newId('y'), on: false, title: '', terms: '', ...month(), trips: 10, dtrips: 0, price: 0 });
  const [d, setD] = useState<Game>(g ?? blank()), sig = JSON.stringify(g ?? null);
  useEffect(() => { if (g) setD(g); }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = live.entriesOf(g?.id), wins = live.winsOf(g?.id), list = useMemo(() => Object.entries(all).sort(([, a], [, b]) => a.ts - b.ts), [all]);
  const left = pool(all, wins), tags = list.map(([t]) => t).join();
  // Telefonlarni faqat shu o'yinni yaratgan qurilma ocha oladi
  const mineKey = !!g?.pk && g.pk === keys?.pub, [tel, setTel] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!mineKey || !keys) { setTel({}); return; }
    let off = false;
    Promise.all(list.filter(([, e]) => e.s && e.pk).map(async ([t, e]) => [t, await open<string>(keys, e.pk!, e.s!)] as const)).then((l) => !off && setTel(Object.fromEntries(l.filter(([, p]) => typeof p === 'string')) as Record<string, string>));
    return () => { off = true; };
  }, [tags, mineKey, keys]); // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState(''), [stage, setStage] = useState(false), [note, setNote] = useState(() => ('Notification' in window ? Notification.permission : 'denied'));
  useEffect(() => { if (auto) { setStage(true); onAuto?.(); } }, [auto]); // eslint-disable-line react-hooks/exhaustive-deps
  const bad = !d.title.trim() && !d.prizes?.length ? 'Yutuqni tanlang.' : d.prizes?.some((p) => !p.n.trim()) ? 'Yutuq nomi bo‘sh qolgan.' : d.to <= d.from ? 'Tugash kuni boshlanishidan keyin bo‘lsin.' : d.at && d.at <= d.from ? 'Lototron vaqti boshlanishidan keyin bo‘lsin.' : d.trips < 1 ? 'Yo‘lovchi uchun kamida 1 ta safar yozing.' : null;
  const same = !!g && JSON.stringify([g.title, g.terms, g.from, g.to, g.trips, g.dtrips, g.price, g.at, g.prizes ?? []]) === JSON.stringify([d.title, d.terms, d.from, d.to, d.trips, d.dtrips, d.price, d.at, d.prizes ?? []]);
  const save = (x: Partial<Game>, t: string) => { live.patchConfig({ game: { ...d, title: d.title.trim(), pk: d.pk ?? keys?.pub, ...x } }); tell(t); };
  function excel() {
    const rows = list.map(([t, e], i) => [i + 1, ticketNo(t), e.n, tel[t] ? showPhone(tel[t]) : '', e.r === 'd' ? 'Haydovchi' : 'Yo‘lovchi', e.pl ?? '', e.t, e.h === 'cash' ? 'Cashbackdan' : 'Safarlar bilan', `${dmy(e.ts)} ${new Date(e.ts).toTimeString().slice(0, 5)}`, ((w) => (w ? `G‘olib${w.pz ? `: ${w.pz.n}` : ''}` : ''))(wins.find((w) => w.tag === t))]);
    download(`Yutuqli-oyin-${dayInput(now)}.xlsx`, makeXlsx('Qatnashchilar', ['№', 'Chipta', 'Ism', 'Telefon', 'Kim', 'Avto raqami', 'Safarlar', 'Qatnashgani', 'Sana', 'Natija'], rows, [6, 12, 22, 20, 12, 14, 10, 16, 18, 24]));
  }
  const shown = list.filter(([t, e]) => !q.trim() || `${e.n} ${ticketNo(t)} ${e.pl ?? ''} ${tel[t] ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  const num = (label: string, hint: string, k: 'trips' | 'dtrips' | 'price', unit: string) => <label className="flex items-center gap-3 border-b border-hair py-2.5 last:border-0"><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">{label}</b><span className="text-[13px] text-ink-2">{hint}</span></span><span className="relative w-[128px] flex-none"><input inputMode="numeric" aria-label={label} value={d[k] || ''} placeholder="0" onChange={(e) => setD({ ...d, [k]: Number(e.target.value.replace(/\D/g, '').slice(0, 7)) || 0 })} className={`${input} h-12 pr-12 text-right`} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-3">{unit}</span></span></label>;
  return (
    <>
      {stage && g && <Stage admin g={g} tel={tel} onClose={() => setStage(false)} />}
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <button role="switch" aria-checked={!!g?.on} disabled={!ready || (!g?.on && !!bad)} onClick={() => (g?.on ? live.patchConfig({ game: { ...g, on: false } }) : save({ on: true }, 'O‘yin yoqildi. Xaritada sovg‘a chiqdi.'))} className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left disabled:opacity-60 ${g?.on ? 'border-brand bg-brand-soft' : 'border-line'}`}>
          <Gift size={44} /><span className="min-w-0 flex-1 leading-snug"><b className="block text-[17px]">Yutuqli o‘yin</b><span className="text-sm text-ink-2">{bad && !g?.on ? `Yoqish uchun: ${bad}` : 'Yoqilsa, xaritaning o‘ng tomonida sovg‘a qutisi chiqadi. O‘chirilsa yashirinadi, ro‘yxat saqlanib turadi.'}</span></span>
          <span className="flex flex-none flex-col items-center gap-1"><span className={`flex h-8 w-14 items-center rounded-full px-1 ${g?.on ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span><span className="text-[13px] font-bold">{g?.on ? 'Yoqilgan' : 'O‘chiq'}</span></span>
        </button>
      </section>
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <h2 className="text-lg font-extrabold">Yutuq va shartlar</h2>
        <PrizeEditor key={d.id} value={d.prizes ?? []} onChange={(prizes) => setD({ ...d, prizes })} />
        <label className="flex flex-col gap-1.5"><b className="text-[15px]">O‘yin nomi (ixtiyoriy)</b><input value={d.title} maxLength={80} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Masalan: Yangi yil o‘yini" className={`${input} h-12`} /></label>
        <label className="flex flex-col gap-1.5"><b className="text-[15px]">Shartlari</b><textarea value={d.terms} maxLength={2000} rows={5} onChange={(e) => setD({ ...d, terms: e.target.value })} placeholder={'Masalan:\nBir oyda kamida 10 marta taksidan foydalaning.\nG‘olib 1-fevral kuni aniqlanadi.\nSovg‘a Urganchdagi ofisdan olib ketiladi.'} className={`${input} py-2.5 !font-medium leading-relaxed`} /></label>
        <div className="grid grid-cols-2 gap-3"><label className="flex min-w-0 flex-col gap-1.5"><b className="text-[15px]">Boshlanishi</b><input type="date" value={dayInput(d.from)} onChange={(e) => e.target.value && setD({ ...d, from: fromInput(e.target.value) })} className={`${input} h-12`} /></label><label className="flex min-w-0 flex-col gap-1.5"><b className="text-[15px]">Tugashi</b><input type="date" value={dayInput(d.to)} onChange={(e) => e.target.value && setD({ ...d, to: fromInput(e.target.value, true) })} className={`${input} h-12`} /></label></div>
        <div className="flex flex-col gap-1.5"><label className="flex flex-col gap-1.5"><b className="text-[15px]">Lototron aylanadigan vaqt</b><input type="datetime-local" value={d.at ? timeInput(d.at) : ''} onChange={(e) => setD({ ...d, at: e.target.value ? new Date(e.target.value).getTime() : undefined })} className={`${input} h-12`} /></label>
          <p className="text-[13px] text-ink-2">Yozilsa, sovg‘a tagida qolgan vaqt ko‘rinadi. Vaqti kelganda siz lototronni aylantirasiz, uni ochib turgan hamma jonli ko‘radi.{d.at && d.at < d.to ? ' Lototron vaqtidan keyin chipta berilmaydi.' : ''}</p>
          {g?.at && g.at > now && g.at === d.at && <div className="flex flex-col gap-2 rounded-2xl bg-bg p-3.5"><b className="text-[15px]">Sizga eslatma</b><p className="text-[13px] text-ink-2">Admin paneli ochiq tursa, bir kun oldindan tepada eslatma chiqadi, 10 daqiqa qolganda va vaqti kelganda ovoz beradi. Panel yopiq bo‘lsa ham eslatishi uchun telefoningiz kalendariga qo‘shib qo‘ying.</p>
            <div className="flex flex-wrap gap-2"><button onClick={() => download('Yutuqli-oyin.ics', gameIcs(g, location.origin + location.pathname + '#/admin'), 'text/calendar;charset=utf-8')} className="flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-extrabold text-ink"><Icon name="clock" size={18} />Kalendarga qo‘shish</button>
              {note === 'default' && <button onClick={() => { void Notification.requestPermission().then(setNote); }} className="flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-extrabold"><Icon name="bell" size={18} />Brauzer xabarini yoqish</button>}</div></div>}
          {d.at && <button onClick={() => setD({ ...d, at: undefined })} className="h-10 w-fit text-sm font-bold text-red-700">Vaqtni olib tashlash</button>}</div>
        <div>
          {num('Yo‘lovchi: nechta safar', 'Shu muddatda shuncha safar qilsa, chipta o‘zi beriladi', 'trips', 'ta')}
          {num('Haydovchi: nechta buyurtma', '0 bo‘lsa, haydovchilar qatnashmaydi', 'dtrips', 'ta')}
          {num('Cashbackdan chipta narxi', '0 bo‘lsa, sotilmaydi, faqat safar bilan olinadi', 'price', 'so‘m')}
        </div>
        {d.price > 0 && <p className="rounded-xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-gold-ink">Diqqat: chipta sotilsa, o‘yin lotereya hisoblanishi mumkin. Internetda lotereya o‘tkazish uchun litsenziya kerak. Yoqishdan oldin yurist bilan maslahatlashing. Faqat safar uchun beriladigan chiptada bu xavf ancha kam.</p>}
        <button disabled={same || !!bad || !ready} onClick={() => save({}, 'Saqlandi.')} className="h-14 rounded-xl bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">{bad ?? (same ? 'Saqlangan' : 'Saqlash')}</button>
      </section>
      {g && <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <h2 className="text-lg font-extrabold">Lototron</h2>
        <button onClick={() => setStage(true)} className="ug-stage relative flex min-h-[132px] flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl p-4 text-center text-[#fff]"><b className="relative text-xl">Lototron oynasini ochish</b><span className="relative text-sm text-[#BFEFE9]">{waiting(g, now) ? `Boshlanishiga ${leftText(g.at! - now)} qoldi` : left.length ? `${left.length} ta chipta tayyor` : 'Hali qatnashchi yo‘q, lekin sinab ko‘rsa bo‘ladi'}</span></button>
        <p className="text-sm text-ink-2">Alohida to‘liq oyna ochiladi, foydalanuvchilar aynan shu ekranni ko‘radi: mikrofon va kamerani yoqib, hammaga jonli gapirasiz, keyin «Aylantirish»ni bosasiz. Uni ekrandan videoga olib, guruhlarga tashlashingiz mumkin. Telefon raqamlari u yerda ko‘rinmaydi.</p>
        {left.length > 0 && now < g.to && !wins.length && <p className="text-sm text-ink-2">O‘yin muddati {dmy(g.to)} da tugaydi. G‘olib undan oldin tanlansa, keyin yangi qatnashchi qo‘shilmaydi.</p>}
        {wins.length > 0 && <div>{wins.map((w, i) => <div key={w.tag} className="flex items-baseline justify-between gap-3 border-b border-hair py-2 text-[15px] last:border-0"><span className="min-w-0"><b>{i + 1}. {w.n}</b>{w.pz ? `, ${w.pz.n}` : ''}, № {ticketNo(w.tag)}{tel[w.tag] ? `, ${showPhone(tel[w.tag])}` : ''}</span><span className="flex-none text-[13px] text-ink-2">{dmy(w.ts)}, {w.of} kishidan</span></div>)}</div>}
        <p className="text-[13px] text-ink-2">Natija darhol yoziladi, uni o‘chirib yoki o‘zgartirib bo‘lmaydi. G‘olibning o‘ziga ham xabar chiqadi.</p>
      </section>}
      {g && <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-extrabold">Qatnashchilar ({list.length})</h2><button disabled={!list.length} onClick={excel} className="flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-extrabold text-ink disabled:bg-hair disabled:text-ink-2"><Icon name="download" size={18} />Excel yuklab olish</button></div>
        {!mineKey && list.length > 0 && <p className="rounded-xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-gold-ink">Telefon raqamlari shifrlangan, ular faqat o‘yin yaratilgan qurilma va brauzerda ko‘rinadi.</p>}
        {list.length > 6 && <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Qatnashchini qidirish" placeholder="Ism, chipta yoki telefon" className={`${input} h-12`} />}
        {!list.length && <p className="text-[15px] text-ink-2">Shartni bajarganlar shu yerda o‘zi chiqadi.</p>}
        <div>{shown.slice(0, 200).map(([t, e]) => <div key={t} className="flex items-center justify-between gap-3 border-b border-hair py-2.5 last:border-0"><span className="min-w-0 leading-tight"><b className="block truncate text-[15px]">{e.n}{wins.some((w) => w.tag === t) ? <span className="text-brand-ink"> (g‘olib)</span> : ''}</b><span className="block text-[13px] text-ink-2">{e.r === 'd' ? `Haydovchi${e.pl ? `, ${e.pl}` : ''}` : 'Yo‘lovchi'}{tel[t] ? `, ${showPhone(tel[t])}` : ''}</span></span><span className="flex-none text-right leading-tight"><b className="block text-sm tabular-nums">№ {ticketNo(t)}</b><span className="text-[13px] text-ink-2">{e.h === 'cash' ? 'cashbackdan' : `${e.t} ta safar`}</span></span></div>)}</div>
        {shown.length > 200 && <p className="text-sm text-ink-2">Yana {shown.length - 200} kishi bor, hammasi Excel faylda.</p>}
        <ConfirmButton confirmText="Ha, yangi o‘yin ochilsin" onConfirm={() => { const n = blank(); setD({ ...n, terms: g.terms, trips: g.trips, dtrips: g.dtrips }); live.patchConfig({ game: { ...n, title: g.title, terms: g.terms, trips: g.trips, dtrips: g.dtrips, pk: keys?.pub } }); tell('Yangi o‘yin ochildi, ro‘yxat bo‘sh. Yutuqni yozib, yoqing.'); }} className="h-12 w-full rounded-xl border-[1.5px] border-line text-sm font-extrabold">Yangi o‘yin boshlash</ConfirmButton>
        <p className="text-[13px] text-ink-2">Yangi o‘yinda ro‘yxat noldan boshlanadi. Oldin Excelni yuklab oling.</p>
      </section>}
    </>
  );
}
