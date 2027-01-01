// ADMIN (SINOV): kirish ekrani rasmi, raqamli yo'nalishlar va bekatlar, tariflar, sinov ma'lumotlarini tozalash.
// Sozlamalar serverga yoziladi — barcha telefonlarda bir xil ko'rinadi.
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { AdminMap } from '../components/AdminMap';
import { FootEditor } from '../components/FootEditor';
import { Spots } from '../components/PlacesAdmin';
import { CamEditor } from '../components/CamEditor';
import { LearnAdmin } from '../components/LearnAdmin';
import { RoadEditor } from '../components/RoadEditor';
import { brands } from '../live/models';
import info from '../assets/map/info.json';
import { VERSION } from '../live/version';
import { AdvBar, LineEditor, SeatCost } from '../components/LineEditor';
import { GameAdmin, GameAlarm } from '../components/Game';
import { HelpAdmin } from '../components/HelpAdmin';
import { ZoneEditor } from '../components/ZoneEditor';
import { SvcAdmin } from '../components/SvcAdmin';
import { LockAdmin } from '../components/Lock';
import { BlackAdmin } from '../components/Black';
import { CashReport, CashSettings, DriverWallets, FeeSettings, LinkSettings } from '../components/Wallet';
import { SurTip, Surge } from '../components/Surge';
import { MahallaList } from '../components/MahallaList';
import { MAHALLAS, coordOf } from '../live/mahallas';
import { lineColor } from '../live/lines';
import { LineNo } from '../components/LinePicker';
import { H, ConfirmButton, Icon, NightButton, Logo, Overlay, Wordmark } from '../components/ui';
import { DEFAULT_CONFIG, SAMPLE_LINES } from '../live/config';
import { ADV0, carsOn, isLive, doorFee, tierCfg, wholePrice } from '../live/dispatch';
import { som } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import type { Config, LatLng, Line } from '../live/types';

/** Rasmni kichraytiradi (server xabari 200 KB dan oshmasligi uchun). */
function shrink(file: File, maxW: number, q: number): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxW / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Rasmni o‘qib bo‘lmadi')); };
    img.src = url;
  });
}

// BO'LIMLAR: bir xil ishlar bir joyda. Telefonda hammasi bitta ro'yxatda ochiladi, kompyuterda chap ustunda
const GROUPS = [
  { t: 'Xarita', ic: 'map', subs: [['map', 'Jonli xarita']] },
  { t: 'Haydovchilar', ic: 'wheel', subs: [['pulD', 'Damaslar'], ['pulY', 'Yengil avtolar'], ['blk', 'Chorniy']] },
  { t: 'Yo‘nalishlar', ic: 'route', subs: [['lines', 'Yo‘nalishlar'], ['lock', 'Parollar'], ['mfy', 'Mahallalar'], ['spot', 'Joylar'], ['zone', 'Shahar chegarasi']] },
  { t: 'Yo‘l va belgilar', ic: 'sign', subs: [['sign', 'Yo‘l belgilari'], ['cam', 'Kameralar'], ['road', 'Yo‘l chizish'], ['foot', 'Piyoda yo‘lak'], ['learn', 'Loy va aqlli yo‘l']] },
  { t: 'Narx va tarif', ic: 'tag', subs: [['price', 'Yo‘l haqi'], ['surge', 'Qo‘shimcha haq'], ['fee', 'Haydovchi tarifi'], ['comfort', 'Komfort modellar']] },
  { t: 'Cashback va o‘yin', ic: 'gift', subs: [['cash', 'Cashback'], ['pulC', 'Hisobot'], ['link', 'Do‘st havolasi'], ['game', 'Yutuqli o‘yin']] },
  { t: 'Sozlama', ic: 'gear', subs: [['svc', 'Taksi turlari'], ['help', 'Yordam va aloqa'], ['more', 'Umumiy']] },
] as const;
type Tab = (typeof GROUPS)[number]['subs'][number][0];

export default function Admin() {
  const [tab, setTab] = useState<Tab>('map');
  const live = useLive();
  const { cfg, drivers, orders, now, status } = live;
  const [c, setC] = useState<Config>(cfg);
  const edit = (n: Config) => { touched.current = true; setC(n); };
  const [msg, setMsg] = useState<string | null>(null);
  const [find, setFind] = useState(''); // haydovchi qidiruvi
  const [mfy, setMfy] = useState(false);
  const [openAdv, setOpenAdv] = useState<string | null>(null);
  const [allP, setAllP] = useState(false);
  const [brand, setBrand] = useState('Chevrolet');
  const [add1, setAdd1] = useState('');
  const mahallaTools = {
    onPlace: (id: number, p: LatLng) => { live.publishMfyCoord(id, p); say('Mahalla joyi saqlandi.'); },
    onAdd: (d: number, n: string) => { const add = cfg.mfyAdd ?? []; live.patchConfig({ mfyAdd: [...add, { id: Math.min(0, ...add.map((m) => m.id)) - 1, d, n }] }); say(`${n} qo‘shildi. Endi joyini belgilang.`); },
    onRemove: (id: number) => live.patchConfig({ mfyAdd: (cfg.mfyAdd ?? []).filter((m) => m.id !== id) }),
  };
  const [line, setLine] = useState<Line | null>(null);
  // Yo'nalish alohida va darhol saqlanadi
  const done = (t: string) => { setLine(null); say(t); };
  // Hamma admin bitta ma'lumot bilan ishlaydi: ochilganda serverdagi yozuvlar kelishi kutiladi, yo'qolgani tiklanadi
  useEffect(() => { if (live.ready) live.heal(); }, [live.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  // Sozlama serverdan kechroq kelsa, eski qiymat ustiga yozib yubormaslik uchun
  const touched = useRef(false);
  useEffect(() => { if (!touched.current) setC(cfg); }, [cfg]);
  const fileRef = useRef<HTMLInputElement>(null);
  const input = 'h-11 w-full rounded-xl border-[1.5px] border-line px-3 font-bold outline-none focus:border-brand';
  const say = (t: string) => { setMsg(t); setTimeout(() => setMsg(null), 4000); };

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) return say('Faqat rasm fayli (PNG yoki JPG).');
    try {
      let data = await shrink(f, 900, 0.75);
      if (data.length > 190_000) data = await shrink(f, 640, 0.6);
      if (data.length > 190_000) return say('Rasm juda katta. Soddaroq rasm tanlang.');
      const next = { ...cfg, splash: data };
      live.patchConfig({ splash: data });
      setC(next);
      say('Rasm almashtirildi — barcha telefonlarda kirish ekranida ko‘rinadi.');
    } catch (err) { say((err as Error).message); }
  }

  const num = (k: 'damasSeat' | 'yengilSeat' | 'yengilPerKm' | 'yengilMin' | 'comePerKm' | 'comfortPerKm' | 'comfortMin' | 'homeStep' | 'homeFee' | 'waitLine' | 'waitFree' | 'outMul' | 'localMin') => (e: ChangeEvent<HTMLInputElement>) => edit({ ...c, [k]: Math.max(0, Number(e.target.value) || 0) });

  const blank = (all: Line[]): Line => ({ id: newId('l'), no: Math.max(0, ...all.map((l) => l.no)) + 1, name: '', stops: [], city: { lat: 41.5506, lng: 60.6317, label: '' } });
  const [auto, setAuto] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const group = GROUPS.find((g) => g.subs.some(([k]) => k === tab))!, page = group.subs.find(([k]) => k === tab)![1], net = live.ready ? 'Serverga ulangan' : status === 'ulandi' ? 'Ma’lumot yuklanmoqda…' : 'Server ulanmagan';
  const go = (k: Tab) => { setTab(k); setLine(null); setMfy(false); };
  const add = () => (live.ready ? setLine(blank(cfg.lines)) : say('Bir oz kuting: yo‘nalishlar serverdan yuklanmoqda.'));
  return (
    <div className="flex h-full flex-col bg-canvas lg:flex-row">
      <header className="flex flex-none flex-col border-b border-line bg-white lg:w-[232px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="hidden px-4 py-5 lg:block"><span className="text-lg"><Logo size={26} className="mr-2 inline-block align-[-6px]" /><Wordmark /> <span className="text-[13px] text-ink-3">admin</span></span><span className="mt-1 block text-[13px] font-semibold text-ink-3" role="status">{net}</span></div>
        {/* Telefon: bitta tugma hamma bo'limni ochadi */}
        <div className="flex items-center gap-3 px-3 py-2.5 lg:hidden">
          <button aria-label="Bo‘limlar" aria-expanded={drawer} onClick={() => setDrawer(true)} className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px] bg-soft"><Icon name="menu" /></button>
          <button onClick={() => setDrawer(true)} className="min-w-0 flex-1 text-left leading-tight"><b className="block truncate text-lg">{page}</b><span className="block truncate text-[13px] text-ink-3" role="status">{group.subs.length > 1 ? `${group.t}. ` : ''}{net}</span></button>
          <NightButton className="h-11 w-11 border border-line" />
        </div>
        <nav aria-label="Admin bo‘limlari" className="hidden flex-col gap-0.5 px-2 pb-2 lg:flex">
          {GROUPS.map((g) => { const on = g === group; return (
            <div key={g.t}>
              <button aria-current={on ? 'page' : undefined} onClick={() => go(g.subs[0][0])} className={`flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-[15px] font-bold ${on ? 'bg-brand-soft text-ink' : 'text-ink-2 hover:bg-gold-soft'}`}><Icon name={g.ic} size={19} className="flex-none" />{g.t}</button>
              {on && g.subs.length > 1 && <div role="tablist" aria-label={g.t} className="my-1 ml-[21px] flex flex-col border-l-2 border-hair pl-2">{g.subs.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => go(k)} className={`h-9 rounded-lg px-3 text-left text-sm font-bold ${tab === k ? 'bg-brand text-ink' : 'text-ink-2 hover:bg-gold-soft'}`}>{t}</button>)}</div>}
            </div>); })}
        </nav>
        {group.subs.length > 1 && <div role="tablist" aria-label={group.t} className="flex gap-1 overflow-x-auto px-3 pb-2.5 lg:hidden">{group.subs.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => go(k)} className={`h-10 flex-none rounded-full px-3.5 text-sm font-bold ${tab === k ? 'bg-brand text-ink' : 'bg-soft text-ink-2'}`}>{t}</button>)}</div>}
        <NightButton className="mx-3 mt-auto hidden h-11 w-11 border border-line lg:flex" />
        <Link to="/" className="hidden px-5 py-4 text-sm font-bold underline lg:block">Chiqish</Link>
      </header>
      {drawer && <div className="fixed inset-0 z-[980] lg:hidden"><Overlay title="Admin bo‘limlari" onClose={() => setDrawer(false)}>
        <div className="flex flex-col gap-4">{GROUPS.map((g) => <section key={g.t} className="flex flex-col gap-2"><h3 className="flex items-center gap-2 text-[15px] font-extrabold text-ink-2"><Icon name={g.ic} size={19} className="flex-none text-brand-ink" />{g.t}</h3>
          <div className="grid grid-cols-2 gap-2">{g.subs.map(([k, t]) => <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => { go(k); setDrawer(false); }} className={`flex min-h-12 items-center rounded-xl px-3.5 py-2 text-left text-[15px] font-bold leading-tight ${tab === k ? 'bg-brand text-ink' : 'bg-soft'} ${g.subs.length % 2 && k === g.subs[g.subs.length - 1][0] ? 'col-span-2' : ''}`}>{t}</button>)}</div></section>)}
          <Link to="/" className="mt-4 flex h-12 items-center justify-center rounded-xl border-[1.5px] border-line text-sm font-extrabold">Admin panelidan chiqish</Link></div>
      </Overlay></div>}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col"><GameAlarm onOpen={() => { go('game'); setAuto(true); }} /><SurTip say={say} />
      <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
      {tab === 'map' && <AdminMap onEdit={setLine} onAdd={add} />}
      {tab === 'zone' && <ZoneEditor say={say} />}
      {tab === 'road' && <RoadEditor key="r" say={say} />}
      {tab === 'sign' && <RoadEditor key="s" signs say={say} />}
      {tab === 'cam' && <CamEditor say={say} />}
      {tab === 'spot' && <Spots say={say} />}
      {tab === 'foot' && <FootEditor onSave={(f) => { live.saveFoot(f); say('Yo‘lak saqlandi. Yo‘lovchilar endi shu yerdan ham yuradi.'); }} onDrop={(id) => { live.dropFoot(id); say('Yo‘lak o‘chirildi.'); }} />}
    <div className={`h-full overflow-y-auto ${tab === 'map' || tab === 'foot' || tab === 'road' || tab === 'sign' || tab === 'cam' || tab === 'spot' || tab === 'zone' ? 'hidden' : ''}`}>
      <main className="mx-auto flex max-w-[1100px] flex-col gap-4 p-4 lg:p-6">
        
        {tab === 'lines' && <>
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <H icon="route">Yo‘nalishlar va bekatlar</H>
          <p className="text-sm text-ink-2">Narxni bosib o‘zgartiring. «Yengil» o‘chiq bo‘lsa, yengil avtolar shu yo‘nalishda faqat butun mashina bo‘lib ishlaydi.</p>
          {cfg.lines.length > 0 && <div className="overflow-hidden rounded-xl border border-line">
            <div className="hidden items-center gap-3 border-b border-line bg-soft px-3 py-2 text-[13px] font-bold text-ink-2 md:flex"><span className="w-8">№</span><span className="flex-1">Yo‘nalish</span><span className="w-[132px]">Damas narxi</span><span className="w-[132px]">Yengil narxi</span><span className="w-[58px]">Yengil</span><span className="w-[96px]">Ustunlik</span><span className="w-[76px]" /></div>
            {cfg.lines.map((l) => {
              const save = (x: Partial<Line>, t: string) => { if (!live.ready) return say('Bir oz kuting: ma’lumot yuklanmoqda.'); live.saveLine({ ...l, ...x }); say(`${l.no}-yo‘nalish: ${t}`); };
              const yes = carsOn(l), wide = openAdv === l.id, adv = l.adv ?? ADV0, n = drivers.filter((d) => isLive(d, now) && d.lineId === l.id).length;
              return (
                <div key={l.id} className="border-b border-hair last:border-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-3 md:gap-x-3 py-1.5 md:flex-nowrap">
                    <LineNo no={l.no} color={lineColor(l)} className="!h-8 !min-w-8 !rounded-lg !text-base" />
                    <button onClick={() => setLine(l)} className="min-w-0 flex-1 basis-[60%] text-left leading-tight md:basis-0"><b className="block truncate text-[15px]">{l.name}</b><span className="block truncate text-[12px] text-ink-2">{l.stops.length + (l.extra?.length ?? 0)} bekat, {l.mfy?.length ?? 0} mahalla{n ? `, ${n} mashina` : ''}</span></button>
                    <button onClick={() => setLine(l)} className="order-first ml-auto hidden h-9 w-[76px] flex-none text-right text-sm font-extrabold text-brand-ink md:order-last md:block">Tahrirlash</button>
                    <button aria-label={`${l.no}-yo‘nalishni tahrirlash`} onClick={() => setLine(l)} className="flex h-9 w-9 flex-none items-center justify-center text-ink-3 md:hidden"><Icon name="next" size={18} /></button>
                    <div className="flex w-[calc(50%-54px)] md:w-[132px]"><SeatCost v="damas" value={l.damas} base={cfg.damasSeat} onChange={(v) => save({ damas: v }, 'Damas narxi saqlandi.')} /></div>
                    <div className="flex w-[calc(50%-54px)] md:w-[132px]">{yes ? <SeatCost v="yengil" value={l.yengil} base={cfg.yengilSeat} onChange={(v) => save({ yengil: v }, 'yengil avto narxi saqlandi.')} /> : <span className="flex h-9 items-center text-[13px] text-ink-3">faqat butun</span>}</div>
                    <button role="switch" aria-checked={yes} aria-label={`${l.no}-yo‘nalishda yengil avtolar`} onClick={() => save({ car: !yes }, yes ? 'yengil avtolar olindi, ular faqat butun mashina bo‘lib ishlaydi.' : 'yengil avtolar qo‘shildi.')} className="flex h-9 w-10 flex-none items-center md:w-[58px]"><span className={`flex h-6 w-10 items-center rounded-full px-0.5 ${yes ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-5 w-5 rounded-full bg-[#fff] shadow" /></span></button>
                    <span className="flex w-[42px] flex-none md:w-[96px]">{yes && <button aria-expanded={wide} aria-label={`Damas ustunligi ${adv}%`} onClick={() => setOpenAdv(wide ? null : l.id)} className="flex h-9 w-full items-center gap-2 text-[13px] font-extrabold"><span className="hidden h-2 flex-1 overflow-hidden rounded-full bg-mute md:block"><span className="block h-full bg-brand" style={{ width: `${50 + adv / 2}%` }} /></span><span className="flex-none text-brand-ink underline underline-offset-4">+{adv}%</span></button>}</span>
                  </div>
                  {yes && wide && <AdvBar value={adv} onChange={(v) => save({ adv: v }, `Damas ustunligi ${v}%.`)} />}
                </div>
              );
            })}
          </div>}
          {!cfg.lines.length && <p className="rounded-xl bg-canvas px-3 py-3 text-[15px]">Hali yo‘nalish yo‘q. Xaritada bosib, birinchi yo‘nalishni chizing.</p>}
          <button onClick={add} className="h-12 rounded-xl bg-brand font-extrabold text-ink"><span className="flex items-center justify-center gap-2.5"><Icon name="route" size={22} />Yangi yo‘nalish chizish</span></button>
          {cfg.lines.length ? <ConfirmButton confirmText="Ha, hamma yo‘nalish o‘chirilsin" onConfirm={() => { cfg.lines.forEach((l) => live.dropLine(l.id)); done('Hamma yo‘nalish o‘chirildi. Noldan chizing.'); }} className="h-12 rounded-xl text-sm font-extrabold text-red-700">Hammasini o‘chirib, noldan tuzish</ConfirmButton>
            : <button onClick={() => { SAMPLE_LINES.forEach((l) => live.saveLine(l)); done('Namuna yo‘nalishlar yuklandi. Ular taxminiy.'); }} className="h-12 rounded-xl border-[1.5px] border-line text-sm font-extrabold">Sinash uchun 9 ta namuna yo‘nalishni yuklash</button>}
        </section>
        </>}

        {tab === 'mfy' && <>
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <H icon="home">Mahallalar</H>
          <p className="text-sm text-ink-2">Ro‘yxatda {MAHALLAS.length} ta mahalla va qishloq bor, {MAHALLAS.filter((m) => coordOf(m, live.mfyCoords)).length} tasining xaritadagi joyi ma’lum. Qolganini va har bir mahallaning asosiy bekatini shu yerda belgilaysiz.</p>
          <button onClick={() => setMfy(true)} className="h-12 rounded-xl bg-brand font-extrabold text-ink">Mahallalar joyi va asosiy bekati</button>
        </section>
        </>}

        {tab === 'price' && <>
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <H icon="tag">Asosiy narxlar</H>
          <p className="text-sm text-ink-2">Standart narx o‘z narxi yozilmagan yo‘nalishlarda ishlaydi. Har yo‘nalishniki «Yo‘nalishlar» ro‘yxatida yoziladi.</p>
          <div className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-3">
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Damas: 1 kishi (standart)</span><input type="number" step={500} value={c.damasSeat} onChange={num('damasSeat')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Yengil: 1 kishi (standart)</span><input type="number" step={500} value={c.yengilSeat} onChange={num('yengilSeat')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Butun yengil mashina: 1 km</span><input type="number" step={100} value={c.yengilPerKm} onChange={num('yengilPerKm')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Kutish, yo‘nalishli: 1 daqiqa</span><input type="number" step={100} min={0} value={c.waitLine ?? 0} onChange={num('waitLine')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Kutish, yo‘nalishsiz: 1 daqiqa</span><input type="number" step={100} min={0} value={c.waitFree ?? 0} onChange={num('waitFree')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Shahardan tashqarida 1 km: necha baravar</span><input type="number" step={0.1} min={1} value={c.outMul ?? 1} onChange={num('outMul')} className={input} /></label>
          </div>
          <p className="text-sm text-ink-2">Kutish: haydovchi mijozni kutib qolsa, «Kutish» tugmasini bosadi va har to‘liq daqiqa uchun shu summa yo‘l haqiga qo‘shiladi. 0 bo‘lsa, tugma haydovchida chiqmaydi. Shahardan tashqarida: butun mashina Urganchdan chiqqach, 1 km narxi shuncha baravar ({som(c.yengilPerKm)} o‘rniga {som(Math.round(c.yengilPerKm * (c.outMul || 1)))}).</p>
          <button aria-expanded={allP} onClick={() => setAllP(!allP)} className="flex h-12 items-center justify-between rounded-xl bg-soft px-4 text-[15px] font-extrabold">Qolgan narxlar<Icon name="next" size={18} className={allP ? '-rotate-90' : 'rotate-90'} /></button>
          {allP && <>
          <div className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-3">
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Shu tomonlik haydovchiga birinchi: necha daqiqagacha</span><input type="number" step={1} min={0} value={c.localMin ?? 0} onChange={num('localMin')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Butun yengil mashina: eng kami</span><input type="number" step={500} value={c.yengilMin} onChange={num('yengilMin')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Butun mashina kelishi: 1 km</span><input type="number" step={500} min={0} value={c.comePerKm} onChange={num('comePerKm')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Komfort: 1 km</span><input type="number" step={100} value={c.comfortPerKm} onChange={num('comfortPerKm')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Komfort: eng kami</span><input type="number" step={500} value={c.comfortMin} onChange={num('comfortMin')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Uydan olib ketish: har necha metr</span><input type="number" step={100} min={100} value={c.homeStep} onChange={num('homeStep')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Uydan olib ketish: shu masofa uchun</span><input type="number" step={500} min={0} value={c.homeFee} onChange={num('homeFee')} className={input} /></label>
          </div>
          <p className="text-sm text-ink-2">1 kishi narxini har bir yo‘nalishning o‘zida alohida ham qo‘yish mumkin. Butun mashina: kelishi va yo‘li qo‘shib oldindan hisoblanadi. Masalan, 3 km dan kelib, 10 km yursa {som(wholePrice(10_000, 3000, c))}, komfortda {som(wholePrice(10_000, 3000, tierCfg(c, true)))}. «Birga»da uyi yo‘ldan 700 m ichkarida bo‘lgan odam uydan olib ketish uchun yana {som(doorFee(700, c))} to‘laydi. Yo‘lovchi chaqirishdan oldin, haydovchi qabul qilishdan oldin shu narxni ko‘radi.</p>
          </>}
        </section>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => { const n = { ...c, splash: cfg.splash, lines: cfg.lines, mfyAdd: cfg.mfyAdd }; live.patchConfig({ damasSeat: n.damasSeat, yengilSeat: n.yengilSeat, yengilPerKm: n.yengilPerKm, yengilMin: n.yengilMin, comfortPerKm: n.comfortPerKm, comfortMin: n.comfortMin, comePerKm: n.comePerKm, homeStep: n.homeStep, homeFee: n.homeFee, waitLine: n.waitLine, waitFree: n.waitFree, outMul: Math.max(1, n.outMul || 1), localMin: n.localMin }); setC(n); touched.current = false; say('Sozlamalar saqlandi va barcha telefonlarga yuborildi.'); }} className="h-12 rounded-xl bg-brand px-6 font-extrabold text-ink">Saqlash</button>
          <button onClick={() => edit({ ...DEFAULT_CONFIG, comfort: cfg.comfort, models: cfg.models, roads: cfg.roads, splash: cfg.splash, lines: cfg.lines, mfyAdd: cfg.mfyAdd, foot: cfg.foot })} className="h-12 rounded-xl border-[1.5px] border-line px-4 font-extrabold">Standart qiymatlar</button>
        </div>
        </>}

        {tab === 'game' && <GameAdmin say={say} auto={auto} onAuto={() => setAuto(false)} />}
        {tab === 'svc' && <SvcAdmin say={say} />}
        {tab === 'learn' && <LearnAdmin say={say} />}
        {tab === 'lock' && <LockAdmin say={say} />}
        {tab === 'blk' && <BlackAdmin say={say} />}
        {tab === 'help' && <HelpAdmin say={say} />}
        {tab === 'pulC' && <CashReport />}
        {tab === 'fee' && <FeeSettings say={say} onHelp={() => go('help')} />}
        {tab === 'cash' && <CashSettings say={say} />}
        {tab === 'link' && <LinkSettings say={say} />}
        {tab === 'surge' && <Surge say={say} />}
        {(tab === 'pulD' || tab === 'pulY') && <DriverWallets key={tab} v={tab === 'pulD' ? 'damas' : 'yengil'} q={find} setQ={setFind} onOther={() => go(tab === 'pulD' ? 'pulY' : 'pulD')} say={say} />}

        {tab === 'comfort' && (() => {
          const all = brands(cfg.models), list = all.find(([b]) => b === brand)?.[1] ?? [];
          return (
            <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
              <H icon="sparkle">Komfort mashinalar</H>
              <p className="text-sm text-ink-2">Brendni tanlang va komfort modellarni belgilang. Hozir {cfg.comfort.length} ta model komfort. Darhol saqlanadi, haydovchi model tanlaganda shuni ko‘radi.</p>
              <div className="flex flex-wrap gap-2">{all.map(([b]) => { const k = cfg.comfort.filter((x) => x.startsWith(b + ' ')).length; return <button key={b} aria-pressed={brand === b} onClick={() => setBrand(b)} className={`h-11 rounded-full px-4 text-[15px] font-bold ${brand === b ? 'bg-brand text-ink' : 'bg-soft'}`}>{b}{k ? ` (${k})` : ''}</button>; })}</div>
              <div className="grid gap-x-6 sm:grid-cols-2">{list.map((n) => { const id = `${brand} ${n}`, on = cfg.comfort.includes(id); return (
                <button key={n} role="switch" aria-checked={on} disabled={!live.ready} onClick={() => live.patchConfig({ comfort: on ? cfg.comfort.filter((x) => x !== id) : [...cfg.comfort, id] })} className="flex min-h-14 items-center justify-between gap-3 border-b border-hair text-left"><b className="text-base">{n}</b><span className="flex items-center gap-3 text-sm font-bold text-ink-2">{on ? 'Komfort' : 'Oddiy'}<span className={`flex h-7 w-12 items-center rounded-full px-0.5 ${on ? 'justify-end bg-brand' : 'justify-start bg-mute'}`}><span className="h-6 w-6 rounded-full bg-[#fff] shadow" /></span></span></button>); })}</div>
              <div className="flex gap-2"><input value={add1} onChange={(e) => setAdd1(e.target.value)} placeholder="Yangi model, masalan: BYD Seal" className={`${input} min-w-0 flex-1`} /><button disabled={!/^\S+ \S/.test(add1.trim()) || !live.ready} onClick={() => { const x = add1.trim(); if (all.some(([b, l]) => l.some((n) => `${b} ${n}`.toLowerCase() === x.toLowerCase()))) return say('Bu model ro‘yxatda bor.'); live.patchConfig({ models: [...(cfg.models ?? []), x] }); setBrand(all.find(([b]) => x.startsWith(b + ' '))?.[0] ?? x.split(' ')[0]); setAdd1(''); say(`${x} qo‘shildi.`); }} className="h-11 flex-none rounded-xl bg-brand px-4 font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">Qo‘shish</button></div>
            </section>
          );
        })()}

        {tab === 'more' && <>
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <H icon="map">Xarita</H>
          <p className="text-[15px]">Oxirgi yangilanish: <b>{info.date.split('-').reverse().join('.')}</b>. Xaritada {(info.osm + info.ms).toLocaleString('ru-RU')} ta bino bor.</p>
          <p className="text-sm text-ink-2">Yangilanganda ko‘chalar, nomlar va binolar yangi xaritadan olinadi. Siz chizgan yo‘nalish, bekat, mashina yo‘li va piyoda yo‘laklar alohida saqlanadi, ular o‘chmaydi.</p>
          <a href="https://github.com/MRtuzilma/taksi/actions/workflows/xarita.yml" target="_blank" rel="noopener noreferrer" className="flex h-12 w-fit items-center gap-2 rounded-xl bg-brand px-5 font-extrabold text-ink"><Icon name="map" size={20} />Xaritani yangilash</a>
          <p className="text-sm text-ink-2">GitHub sahifasi ochiladi: o‘z hisobingiz bilan kirib, «Run workflow» tugmasini ikki marta bosing. 5 daqiqacha kuting, sayt o‘zi yangilanadi.</p>
          <p className="text-[13px] text-ink-3">Dastur versiyasi {VERSION}</p>
        </section>
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <H icon="image">Kirish ekrani rasmi</H>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-[110px] w-[180px] items-center justify-center overflow-hidden rounded-xl bg-navy-2 text-xs font-bold text-ink-3">
              {cfg.splash ? <img src={cfg.splash} alt="Joriy rasm" className="h-full w-full object-cover" /> : 'Standart rasm'}
            </div>
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
              <button onClick={() => fileRef.current?.click()} className="h-11 rounded-xl bg-brand px-4 font-extrabold text-ink">Yangi rasm yuklash</button>
              <button disabled={!cfg.splash} onClick={() => { const n = { ...cfg, splash: undefined }; live.patchConfig({ splash: undefined }); setC(n); say('Standart rasmga qaytarildi.'); }} className="h-11 rounded-xl border-[1.5px] border-line px-4 font-extrabold disabled:opacity-40">Standart rasm</button>
            </div>
          </div>
        </section>

        <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink">Sinov versiyasi: admin paneli parolsiz. Ishga tushirishdan oldin parol bilan himoyalanadi.</p>
        <section className="flex flex-col gap-2 rounded-2xl bg-white p-4">
          <H icon="info">Sinov ma’lumotlari</H>
          <p className="text-sm text-ink-2">Barcha sinov buyurtmalari va haydovchi belgilarini serverdan o‘chiradi.</p>
          <ConfirmButton confirmText="Ha, hammasini o‘chirish" onConfirm={() => { orders.forEach((o) => live.clearOrder(o.id)); drivers.forEach((d) => live.clearDriver(d.id)); say('Tozalandi.'); }} className="h-11 w-fit rounded-xl border-[1.5px] border-red-300 px-4 font-extrabold text-red-700">Hammasini tozalash</ConfirmButton>
        </section>
        </>}

        </main>
    </div>
      {mfy && <div className="absolute inset-0 z-[950]"><MahallaList title="Mahallalar joyi" extra={live.mfyCoords} {...mahallaTools} onClose={() => setMfy(false)} /></div>}
      {line && <div className="absolute inset-0 z-[950]"><LineEditor key={line.id} line={cfg.lines.find((l) => l.id === line.id) ?? line} used={cfg.lines.filter((l) => l.id !== line.id).map((l) => l.no)} prices={{ damas: cfg.damasSeat, yengil: cfg.yengilSeat }} extra={live.mfyCoords} mahallaTools={mahallaTools} onRemoveStop={live.clearStop}
        names={cfg.lines.filter((l) => l.id !== line.id).map((l) => l.name)} cityStop={cfg.lines[cfg.lines.length - 1]?.city} onSave={(l, next) => { const all = [...cfg.lines.filter((x) => x.id !== l.id), l]; live.saveLine(l); done(`${l.no}-yo‘nalish saqlandi va hamma telefonga yuborildi.`); if (next) setLine(blank(all)); }}
        onDelete={cfg.lines.some((l) => l.id === line.id) ? () => { live.dropLine(line.id); done('Yo‘nalish o‘chirildi.'); } : undefined} onClose={() => setLine(null)} /></div>}
      {msg && <p className="absolute bottom-24 left-1/2 z-[970] w-max max-w-[90%] -translate-x-1/2 rounded-xl bg-navy px-4 py-3 text-sm font-bold text-white shadow-lg" role="status">{msg}</p>}
      </div></div>
    </div>
  );
}
