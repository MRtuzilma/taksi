// «CHORNIY»: yo'nalishdagi haydovchi begona mashinani raqami bo'yicha belgilaydi, admin qoidasini qo'yadi. BEKAT NAVBATI kartasi ham shu yerda.
import { useEffect, useRef, useState } from 'react';
import { useLive } from '../live/LiveStore';
import { lineTitle } from '../live/lines';
import { blackCfg, blackKey, carried, plateMid, whyNot, queueOf, shareBy, type End } from '../live/queue';
import type { DriverPresence, Line, Reg } from '../live/types';
import { H, ConfirmButton, Icon, Overlay, Stepper } from './ui';

type Car = Pick<Reg, 'id' | 'name' | 'plate' | 'vehicle' | 'model' | 'lineId'>;
const kind = (c: Car) => (c.vehicle === 'damas' ? 'Damas' : c.model || 'Yengil avto');
/** Ilovadan foydalanadigan hamma haydovchilar: hozir ishdagisining yo'nalishi aniqroq */
function useCars(): Car[] {
  const live = useLive(), out: Record<string, Car> = {};
  for (const r of Object.values(live.regs)) out[r.id] = r;
  for (const d of live.drivers) out[d.id] = { ...out[d.id], id: d.id, name: d.name, plate: d.plate, vehicle: d.vehicle, model: d.model, lineId: d.lineId ?? out[d.id]?.lineId };
  return Object.values(out).filter((c) => c.plate);
}
const when = (t: number) => { const d = new Date(t), p = (n: number) => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)}, ${p(d.getHours())}:${p(d.getMinutes())}`; };

/** HAYDOVCHI: o'rtadagi 3 ta raqam teriladi va o'z yo'nalishidagi mashina tanlanadi. Ikkinchi bo'lim — sherigini chiqarishni so'rash */
export function BlackSheet({ me, line, onDone, onClose }: { me: { id: string; plate: string; vehicle: Reg['vehicle'] }; line: Line; onDone: (t: string) => void; onClose: () => void }) {
  const live = useLive(), cars = useCars(), [n, setN] = useState(''), [pick, setPick] = useState<string | null>(null), [out, setOut] = useState(false);
  const c = blackCfg(live.cfg.blk), no = whyNot(c, me.id, live.blackList(me.id).length, live.regs[me.id], live.now), off = live.status !== 'ulandi';
  const same = cars.filter((x) => x.id !== me.id && x.lineId === line.id && x.vehicle === me.vehicle).sort((a, b) => a.plate.localeCompare(b.plate));
  const hit = n.length === 3 ? same.filter((x) => plateMid(x.plate) === n) : [], other = n.length === 3 && !hit.length && cars.some((x) => x.id !== me.id && plateMid(x.plate) === n);
  const black = same.filter((x) => live.blackList(x.id).length), key = blackKey(me.id, live.now), what = me.vehicle === 'damas' ? 'Damas' : 'yengil avto';
  const row = (x: Car) => {
    const old = live.blacks[x.id]?.[key], on = pick === x.id, v = live.votersOf(x.id), said = v.some((y) => y.by === me.id);
    return (
      <div key={x.id} className={`rounded-2xl border-2 ${on ? 'border-brand' : 'border-line'}`}>
        <button aria-expanded={on} onClick={() => setPick(on ? null : x.id)} className="flex min-h-16 w-full items-center gap-3 px-3.5 py-2 text-left"><span className="min-w-0 flex-1 leading-tight"><b className="block text-lg tracking-wide">{x.plate}</b><span className="block truncate text-[14px] text-ink-2">{out ? `${live.blackList(x.id).length} ta chorniy, ${v.length}/${c.votes} kishi so‘radi` : kind(x)}</span></span>{(out ? said : old) ? <span className="flex-none text-[13px] font-bold text-ink-2">{out ? 'So‘ragansiz' : 'Bugun belgilangan'}</span> : <Icon name={on ? 'check' : 'next'} className="flex-none text-brand-ink" />}</button>
        {on && <div className="px-3.5 pb-3.5">{out ? (said ? <p className="text-[15px] text-ink-2">So‘rovingiz hisobga olingan.</p> : <button disabled={off} onClick={() => { live.voteOut(x.id, me); onDone(`${x.plate}ni chorniydan chiqarishni so‘radingiz`); }} className="h-14 w-full rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:opacity-40">Chiqarishni so‘rayman</button>)
          : old ? <p className="text-[15px] text-ink-2">{old.off ? 'Admin bekor qilgan. ' : ''}Bitta mashinaga kuniga bir marta bosiladi.</p>
          : <ConfirmButton confirmText={`Ha, ${x.plate} chorniyga`} disabled={off} onConfirm={() => { live.blackOut(x.id, { ...me, lineId: line.id }); onDone(`${x.plate} chorniyga tiqildi`); }} className="h-14 w-full rounded-xl2 bg-red-700 text-base font-extrabold text-white disabled:opacity-40">Chorniyga tiqish</ConfirmButton>}</div>}
      </div>
    );
  };
  return (
    <Overlay title="Chorniy" onClose={onClose}>
      <div className="mx-auto flex max-w-[560px] flex-col gap-4">
        {no != null ? <div className="rounded-2xl bg-gold-soft p-4 text-[15px] leading-snug text-gold-ink"><b>{no === 'own' ? 'Sizda chorniy bor' : `Yana ${no} kundan keyin ochiladi`}</b><br />{no === 'own' ? 'Chorniysi bor haydovchi boshqalarga chorniy bosa olmaydi va birovni chiqarishni so‘ray olmaydi.' : `Bitta yo‘nalishda kamida ${c.days} kun ishlagan haydovchi chorniy bosa oladi. Yo‘nalish almashsa, qaytadan sanaladi.`}</div> : <>
          <div role="tablist" className="grid grid-cols-2 gap-1 rounded-[14px] bg-soft p-1">{([[false, 'Chorniyga tiqish'], [true, `Chiqarish (${black.length})`]] as const).map(([k, t]) => <button key={t} role="tab" aria-selected={out === k} onClick={() => { setOut(k); setPick(null); }} className={`h-11 rounded-[11px] text-sm font-extrabold ${out === k ? 'bg-white text-brand-ink shadow-sm' : 'text-ink-2'}`}>{t}</button>)}</div>
          {out ? <><p className="text-[15px] text-ink-2">Yo‘nalishingizdagi mashina nohaq chorniyga tushgan bo‘lsa, chiqarishni so‘rang. {c.votes} ta haydovchi so‘rasa, {c.auto ? 'o‘zi chiqadi' : 'admin ko‘rib chiqaradi'}.</p>
            {black.length ? <div className="flex flex-col gap-2">{black.map(row)}</div> : <p className="rounded-2xl bg-bg p-4 text-[15px]">Yo‘nalishingizda chorniydagi {what} yo‘q.</p>}</>
          : <><p className="text-[15px] text-ink-2">{lineTitle(line)}. Begona {what} raqamining o‘rtasidagi 3 ta raqamni yozing.</p>
            <input autoFocus inputMode="numeric" aria-label="Avto raqamining 3 ta raqami" value={n} placeholder="633" onChange={(e) => { setN(e.target.value.replace(/\D/g, '').slice(0, 3)); setPick(null); }} className="h-[72px] w-full rounded-2xl border-2 border-line text-center text-[38px] font-extrabold tracking-[.3em] outline-none focus:border-brand" />
            {n.length === 3 && !hit.length && <p className="rounded-2xl bg-bg p-4 text-[15px]">{other ? `Bu raqamli mashina bor, lekin u sizning yo‘nalishingizda emas. Faqat o‘z yo‘nalishingizdagi ${what}ga chorniy bosa olasiz.` : 'Bu raqamli mashina topilmadi. Ro‘yxatda faqat ilovadan foydalanadigan haydovchilar bor.'}</p>}
            {hit.length > 0 && <div className="flex flex-col gap-2">{hit.map(row)}</div>}
            <p className="text-[13px] text-ink-2">Faqat haqiqatan begona mashinani belgilang. Kim bosgani adminga ko‘rinadi.</p></>}
        </>}
      </div>
    </Overlay>
  );
}

/** HAYDOVCHI: bekatda nechanchi navbatda turgani va orqaga surilsa, sababi */
export function QueueCard({ me, place, onBlack }: { me: DriverPresence & { q: { e: End; t: number } }; place: string; onBlack?: () => void }) {
  const live = useLive(), { now } = live, share = live.shareOf(me.id), cars = live.drivers.filter((d) => d.id !== me.id && d.online && now - (d.seen ?? d.ts) < 150_000);
  const list = queueOf(me, [...cars, me], live.shareOf), at = list.findIndex((d) => d.id === me.id), rank = at + 1, ahead = list.slice(0, Math.max(0, at));
  // Keyin kelib oldimga o'tganlar: foizi menikidan baland
  const over = ahead.filter((d) => d.q!.t > me.q.t), key = over.map((d) => d.id).join(), seen = useRef(key), [last, setLast] = useState<string | null>(null);
  useEffect(() => { const was = seen.current.split(','); seen.current = key; const n = over.find((d) => !was.includes(d.id)); if (n) setLast(n.plate); else if (!key) setLast(null); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (share <= 0) return null;
  const n = live.blackList(me.id).length;
  return (
    <div role="status" className={`flex flex-none flex-col gap-2 rounded-2xl p-3.5 ${rank === 1 ? 'bg-brand-soft' : 'border-[1.5px] border-line'}`}>
      <div className="flex items-center gap-3"><span className={`flex h-14 w-14 flex-none items-center justify-center rounded-2xl text-[28px] font-extrabold ${rank === 1 ? 'bg-brand text-ink' : 'bg-soft text-ink'}`}>{rank || '–'}</span>
        <span className="min-w-0 flex-1 leading-tight"><b className="block text-lg">{rank === 1 ? 'Siz birinchisiz' : rank ? `Siz ${rank}-navbatdasiz` : 'Mashina to‘ldi'}</b><span className="block text-[14px] text-ink-2">{!rank ? 'Yo‘lga chiqsangiz bo‘ladi' : rank === 1 ? 'Keyingi yo‘lovchi sizga beriladi' : `Sizdan oldin ${at} ta mashina`}. {place}</span></span></div>
      {rank > 0 && over.length > 0 && <p className="rounded-xl bg-gold-soft px-3 py-2 text-[14px] font-semibold leading-snug text-gold-ink">{last ? `${last} keldi, siz ${rank}-navbatga o‘tdingiz. ` : ''}Foizi sizdan baland mashina yo‘lovchini oldin oladi. {n ? `Sizda bu hafta ${n} ta chorniy. ` : ''}Odam olish foizingiz {share}%.</p>}
      {onBlack && <button onClick={onBlack} className="h-10 self-start text-sm font-extrabold text-brand-ink underline">Begona mashina odam olyaptimi?</button>}
    </div>
  );
}
/** HAYDOVCHI: foizi kamaygan bo'lsa */
export function ShareNote({ id }: { id: string }) {
  const live = useLive(), s = live.shareOf(id), l = live.blackList(id);
  if (s >= 100 || shareBy(blackCfg(live.cfg.blk), l.length) >= 100) return null; // parol uchun kamaygani o'z kartasida yoziladi
  const back = l[l.length - 1]?.[1].ts;
  return <div className="flex-none rounded-2xl bg-gold-soft p-3.5 text-[15px] leading-snug text-gold-ink"><b>{s ? `Odam olish foizingiz ${s}%` : 'Hozir sizga yo‘lovchi berilmaydi'}</b><br />Bu hafta {l.length} ta chorniy bosilgan.{s ? ' Yaqinda boshqa mashina bo‘lsa, yo‘lovchi avval unga beriladi.' : ''}{back ? ` Har biri 7 kundan keyin o‘chadi, eng yaqini ${when(back + 7 * 86400_000)}.` : ''} Noto‘g‘ri bo‘lsa, adminga yozing.</div>;
}

/** ADMIN: chorniy qoidasi, so'rovlar, ro'yxat va hamma amallar */
export function BlackAdmin({ say }: { say: (t: string) => void }) {
  const live = useLive(), c = blackCfg(live.cfg.blk), cars = useCars(), [open, setOpen] = useState<string | null>(null), [q, setQ] = useState('');
  const put = (x: Partial<typeof c>) => live.patchConfig({ blk: { ...c, ...x } });
  const info = (id: string, car?: Car) => ({ id, l: live.blackList(id), car: car ?? cars.find((x) => x.id === id), v: live.votersOf(id) });
  const list = Object.keys(live.blacks).map((id) => info(id)).filter((x) => x.l.length).sort((a, b) => b.l.length - a.l.length), ask = list.filter((x) => x.v.length >= c.votes);
  const s0 = q.toUpperCase().replace(/[^0-9A-Z]/g, ''), found = s0.length >= 2 ? cars.filter((x) => x.plate.toUpperCase().replace(/[^0-9A-Z]/g, '').includes(s0) || x.name.toUpperCase().includes(q.trim().toUpperCase())).slice(0, 12).map((x) => info(x.id, x)) : null;
  const zero = c.from + Math.ceil(100 / c.step), num = (t: string, s: string, k: 'from' | 'step' | 'days' | 'votes' | 'edge', min: number, max: number, u = '') => <div className="flex items-center justify-between gap-3 border-b border-hair py-2.5 last:border-0"><span className="min-w-0 leading-tight"><b className="block text-[15px]">{t}</b><span className="text-[13px] text-ink-2">{s}</span></span><span className="flex flex-none items-center gap-1.5">{k === 'days' ? <input key={c[k]} inputMode="numeric" aria-label={t} defaultValue={c[k]} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onBlur={(e) => { const n = Math.max(min, Math.min(max, Number(e.target.value.replace(/\D/g, '')) || 0)); e.target.value = String(n); if (n !== c[k]) { put({ [k]: n }); say('Saqlandi.'); } }} className="h-11 w-20 rounded-xl border-[1.5px] border-line text-center text-lg font-extrabold outline-none focus:border-brand" /> : <Stepper label={t} value={c[k]} min={min} max={max} onChange={(n) => put({ [k]: n })} />}{u && <b className="w-7 text-sm">{u}</b>}</span></div>;
  const knob = (on: boolean) => <span className={`flex h-8 w-14 flex-none items-center rounded-full px-1 ${on ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span>;
  const out = (id: string, p = '') => { live.clearBlacks(id); say(`${p} chorniydan chiqarildi.`); };
  const card = ({ id, l, car, v }: ReturnType<typeof info>) => {
    const s = live.shareOf(id), day = carried(live.carriedOf(id), 1, live.now), mon = carried(live.carriedOf(id), 30, live.now), here = open === id, p = car?.plate ?? 'Ro‘yxatdan chiqqan', since = live.regs[id]?.since, ln = live.cfg.lines.find((x) => x.id === car?.lineId), sure = c.trust.includes(id);
    const box = (n: string | number, t: string) => <span className="rounded-xl bg-bg px-1 py-2 text-center leading-tight"><b className="block text-lg">{n}</b><span className="text-[13px] text-ink-2">{t}</span></span>;
    return (
      <div key={id} className={`rounded-2xl border-[1.5px] ${here ? 'border-brand' : 'border-line'}`}>
        <button aria-expanded={here} onClick={() => setOpen(here ? null : id)} className="flex min-h-[64px] w-full items-center gap-3 px-3.5 py-2 text-left"><span className="min-w-0 flex-1 leading-tight"><b className="block text-base">{p}</b><span className="block truncate text-[13px] text-ink-2">{car ? `${car.name}, ${kind(car)}${ln ? `, ${ln.no}-yo‘nalish` : ''}` : ''}</span><span className="block text-[13px]">Bugun <b>{day.p}</b> kishi, 30 kunda <b>{mon.p}</b> kishi</span></span><span className="flex-none text-right leading-tight"><b className={`block text-lg ${s < 100 ? 'text-red-700' : ''}`}>{s}%</b><span className="text-[13px] text-ink-2">{l.length ? `${l.length} ta chorniy` : 'toza'}</span></span></button>
        {here && <div className="flex flex-col gap-3 border-t border-hair p-3.5">
          <div className="grid grid-cols-4 gap-1.5">{box(day.t, 'bugun safar')}{box(day.p, 'bugun odam')}{box(mon.t, '30 kun safar')}{box(mon.p, '30 kun odam')}</div>
          <p className="text-[14px] text-ink-2">{ln && since ? `${ln.no}-yo‘nalishda ${Math.floor((live.now - since) / 86400_000)} kundan beri. ` : ''}{sure ? 'Ishonchli: chorniy bosish uchun muhlat kutmaydi.' : ''}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {l.length > 0 && <ConfirmButton confirmText="Ha, chiqarilsin" onConfirm={() => out(id, p)} className="min-h-12 rounded-xl bg-brand px-2 text-sm font-extrabold text-ink">Chorniydan chiqarish</ConfirmButton>}
            <ConfirmButton confirmText="Ha, 1 ta chorniy" onConfirm={() => { live.adminBlack(id); say(`${p}: chorniy qo‘shildi.`); }} className="min-h-12 rounded-xl bg-red-700 px-2 text-sm font-extrabold text-white">Chorniy qo‘shish</ConfirmButton>
            <button aria-pressed={sure} onClick={() => put({ trust: sure ? c.trust.filter((x) => x !== id) : [...c.trust, id] })} className={`min-h-12 rounded-xl border-[1.5px] px-2 text-sm font-extrabold ${sure ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line'}`}>{sure ? 'Ishonchli ✓' : 'Ishonchli qilish'}</button>
          </div>
          {v.length > 0 && <p className="rounded-xl bg-brand-soft px-3 py-2 text-[14px] text-brand-ink"><b>Chiqarishni so‘raganlar {v.length}/{c.votes}:</b> {v.map((x) => x.n).join(', ')}</p>}
          {l.length > 0 && <div>{l.map(([k, b]) => <div key={k} className="flex items-center justify-between gap-3 border-b border-hair py-2 last:border-0"><span className="leading-tight"><b className="block text-[15px]">{b.n} bosgan</b><span className="text-[13px] text-ink-2">{when(b.ts)}{(() => { const x = live.cfg.lines.find((y) => y.id === b.l); return x ? `, ${x.no}-yo‘nalish` : ''; })()}</span></span><ConfirmButton confirmText="Ha, bekor" onConfirm={() => { live.dropBlack(id, k); say('Chorniy bekor qilindi.'); }} className="h-10 flex-none rounded-lg px-2 text-sm font-extrabold text-red-700">Bekor qilish</ConfirmButton></div>)}</div>}
        </div>}
      </div>);
  };
  return (
    <>
      {ask.length > 0 && !c.auto && <section className="flex flex-col gap-2 rounded-2xl border-2 border-brand bg-white p-4"><H icon="users">Chorniydan chiqarish so‘rovi</H>{ask.map((x) => <div key={x.id} className="flex flex-wrap items-center gap-3 border-b border-hair py-2 last:border-0"><span className="min-w-[180px] flex-1 leading-tight"><b className="block text-base">{x.car?.plate}, {x.l.length} ta chorniy</b><span className="text-[13px] text-ink-2">So‘ragan: {x.v.map((y) => y.n).join(', ')}</span></span><button onClick={() => out(x.id, x.car?.plate)} className="h-11 flex-none rounded-xl bg-brand px-4 text-sm font-extrabold text-ink">Chiqarish</button></div>)}</section>}
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-4">
        <H icon="ban">Chorniy ro‘yxati{list.length ? `: ${list.length} ta mashina` : ''}</H>
        <label className="relative block"><Icon name="search" size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" /><input value={q} onChange={(e) => { setQ(e.target.value); setOpen(null); }} aria-label="Haydovchini qidirish" placeholder="Har qanday mashina: raqami yoki ismi" className="h-[52px] w-full rounded-xl border-[1.5px] border-line pl-11 pr-3 text-base font-bold outline-none focus:border-brand" /></label>
        {found ? (found.length ? found.map(card) : <p className="text-[15px] text-ink-2">Topilmadi.</p>) : list.length ? list.map(card) : <p className="text-[15px] text-ink-2">Bu hafta hech kim chorniy olmagan. Boshqa mashinani ko‘rish yoki o‘zingiz chorniy qo‘shish uchun raqamini qidiring.</p>}
      </section>
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-4">
        <H icon="stop">Bekat navbati</H>
        <p className="text-sm text-ink-2">Birinchi mashina joyi bor holda yo‘lga chiqsa, bekatdan 1 km uzoqlashguncha birinchi bo‘lib turadi. To‘lsa, navbat keyingisiga o‘tadi. To‘lmay, mahalladan chiqmay 1 soat ichida qaytsa, bekatga 200 m qolganda 1-navbati qaytariladi.</p>
        {num('Mahalla chegarasi', 'Bekatdan shuncha uzoqlashsa, mahalladan chiqqan hisoblanadi', 'edge', 1, 15, 'km')}
      </section>
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <button role="switch" aria-checked={c.on} disabled={!live.ready} onClick={() => { put({ on: !c.on }); say(c.on ? 'Chorniy o‘chirildi.' : 'Chorniy yoqildi.'); }} className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left disabled:opacity-50 ${c.on ? 'border-brand bg-brand-soft' : 'border-line'}`}><span className="min-w-0 flex-1 leading-snug"><b className="block text-[17px]">Chorniy tizimi</b><span className="text-sm text-ink-2">{c.on ? 'Haydovchi o‘z yo‘nalishidagi begona mashinani belgilay oladi' : 'O‘chiq: haydovchilarda tugma yo‘q, foizlar 100%'}</span></span>{knob(c.on)}</button>
        {c.on && <>
          <div><b className="text-base">Odam olish foizi</b>
            {num('Haftada nechta chorniydan keyin', 'Shungacha foiz kamaymaydi', 'from', 0, 50, 'ta')}
            {num('Keyingi har bir chorniy', 'Foizni shuncha kamaytiradi', 'step', 1, 100, '%')}
            <div className="grid grid-cols-4 gap-1.5 text-center">{[c.from, c.from + 1, c.from + 5, zero].map((n, i) => <span key={i} className="rounded-xl bg-bg py-2 leading-tight"><b className="block text-lg">{shareBy(c, n)}%</b><span className="text-[13px] text-ink-2">{n} ta</span></span>)}</div></div>
          <p className="text-sm text-ink-2">Foizi past mashina yo‘lovchini foizi balandlardan keyin oladi. Boshqa mashina bo‘lmasa, unga ham beriladi. 0% da umuman berilmaydi. Har bir chorniy 7 kundan keyin o‘zi o‘chadi.</p>
          <div><b className="text-base">Kim chorniy bosa oladi</b>
            {num('Yo‘nalishda kamida necha kun', 'Bitta yo‘nalishda uzluksiz. Almashsa, qaytadan sanaladi', 'days', 0, 365, 'kun')}
            <p className="text-sm text-ink-2">Faqat o‘z yo‘nalishidagi mashinaga. Chorniysi bor haydovchi bosa olmaydi. Muhlatni kutmasin desangiz, haydovchini qidirib «Ishonchli qilish»ni bosing.</p></div>
          <div><b className="text-base">Chorniydan chiqarish</b>
            {num('Nechta haydovchi so‘rasin', 'Shu yo‘nalishda, muhlati to‘lgan va chorniysi yo‘q', 'votes', 1, 20, 'ta')}
            <button role="switch" aria-checked={c.auto} disabled={!live.ready} onClick={() => put({ auto: !c.auto })} className="flex w-full items-center gap-3 py-2.5 text-left"><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px]">Yetarli so‘rasa, o‘zi chiqsin</b><span className="text-[13px] text-ink-2">{c.auto ? 'Admin tasdig‘isiz chiqadi' : 'Hozir so‘rov sizga keladi, siz tasdiqlaysiz'}</span></span>{knob(c.auto)}</button></div></>}
      </section>
    </>
  );
}
