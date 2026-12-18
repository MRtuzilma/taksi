// ADMIN (SINOV): kirish ekrani rasmi, shahardagi Damas bekati, tariflar, sinov ma'lumotlarini tozalash.
// Sozlamalar serverga yoziladi — barcha telefonlarda bir xil ko'rinadi.
import { useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { LiveMap } from '../components/LiveMap';
import { ConfirmButton, Wordmark } from '../components/ui';
import { DEFAULT_CONFIG } from '../live/config';
import { isLive } from '../live/dispatch';
import { som } from '../live/geo';
import { useLive } from '../live/LiveStore';
import type { Config } from '../live/types';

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

export default function Admin() {
  const live = useLive();
  const { cfg, drivers, orders, now, status } = live;
  const [c, setC] = useState<Config>(cfg);
  const [msg, setMsg] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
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
      live.publishConfig(next);
      setC(next);
      say('Rasm almashtirildi — barcha telefonlarda kirish ekranida ko‘rinadi.');
    } catch (err) { say((err as Error).message); }
  }

  const num = (k: 'damasSeat' | 'yengilPerKm' | 'yengilMin' | 'commissionPct') => (e: ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: Math.max(0, Number(e.target.value) || 0) });

  return (
    <div className="min-h-[100dvh] bg-[#F4F7FC]">
      <div className="flex items-center justify-between bg-navy px-4 py-3 text-white">
        <span className="text-lg"><Wordmark /> <span className="text-xs text-[#C9D6F2]">admin · sinov</span></span>
        <Link to="/" className="text-sm font-bold underline">Chiqish</Link>
      </div>
      <main className="mx-auto flex max-w-[900px] flex-col gap-4 p-4">
        <p className="text-sm text-ink-2">Server: {status === 'ulandi' ? '🟢 ulandi' : '🔴 ulanmagan'} · Online haydovchilar: <b>{drivers.filter((d) => isLive(d, now)).length}</b> · Faol buyurtmalar: <b>{orders.filter((o) => o.state !== 'done' && o.state !== 'cancelled').length}</b></p>
        <p className="rounded-xl bg-gold-soft px-3 py-2 text-xs font-semibold text-gold-ink">Sinov versiyasi: admin paneli parolsiz. Ishga tushirishdan oldin parol bilan himoyalanadi.</p>
        {msg && <p className="rounded-xl bg-navy px-3 py-2 text-sm font-bold text-white" role="status">{msg}</p>}

        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <h2 className="text-lg font-extrabold">Kirish ekrani rasmi</h2>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-[110px] w-[180px] items-center justify-center overflow-hidden rounded-xl bg-navy-2 text-xs font-bold text-[#C9D6F2]">
              {cfg.splash ? <img src={cfg.splash} alt="Joriy rasm" className="h-full w-full object-cover" /> : 'Standart rasm'}
            </div>
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
              <button onClick={() => fileRef.current?.click()} className="h-11 rounded-xl bg-brand px-4 font-extrabold text-white">Yangi rasm yuklash</button>
              <button disabled={!cfg.splash} onClick={() => { const n = { ...cfg, splash: undefined }; live.publishConfig(n); setC(n); say('Standart rasmga qaytarildi.'); }} className="h-11 rounded-xl border-[1.5px] border-line px-4 font-extrabold disabled:opacity-40">Standart rasm</button>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <h2 className="text-lg font-extrabold">Shahardagi Damas bekati</h2>
          <p className="text-sm text-ink-2">Yo‘lovchi Urganchga Damas chaqirsa, tushish joyi avtomatik shu bekat bo‘ladi. Hozir: <b>{c.cityStop.lat.toFixed(5)}, {c.cityStop.lng.toFixed(5)}</b></p>
          <div className="relative h-[320px] overflow-hidden rounded-xl">
            <LiveMap marks={[{ id: 's', lat: c.cityStop.lat, lng: c.cityStop.lng, kind: 'stop', label: c.cityStop.label }]}
              centerOn={{ ...c.cityStop, key: 'init', zoom: 14 }}
              onMapClick={(p) => { if (picking) { setC({ ...c, cityStop: { ...c.cityStop, ...p } }); setPicking(false); } }} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setPicking(!picking)} className={`h-11 rounded-xl px-4 font-extrabold ${picking ? 'bg-navy text-white' : 'bg-[#F1F5FC]'}`}>{picking ? 'Xaritada bekat joyini bosing…' : 'Bekat joyini xaritada belgilash'}</button>
            <input value={c.cityStop.label} onChange={(e) => setC({ ...c, cityStop: { ...c.cityStop, label: e.target.value } })} className={input + ' max-w-[320px]'} aria-label="Bekat nomi" />
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <h2 className="text-lg font-extrabold">Tariflar</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Damas: 1 kishi narxi</span><input type="number" step={500} value={c.damasSeat} onChange={num('damasSeat')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Yengil: 1 km narxi</span><input type="number" step={100} value={c.yengilPerKm} onChange={num('yengilPerKm')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Yengil: minimal narx</span><input type="number" step={500} value={c.yengilMin} onChange={num('yengilMin')} className={input} /></label>
            <label className="flex flex-col gap-1"><span className="font-bold text-ink-2">Komissiya (%)</span><input type="number" min={0} max={100} value={c.commissionPct} onChange={num('commissionPct')} className={input} /></label>
          </div>
          <p className="text-sm text-ink-2">Namuna: 40 000 so‘mlik safar → platforma {som(40000 * c.commissionPct / 100)}.</p>
        </section>

        <div className="flex flex-wrap gap-3">
          <button onClick={() => { live.publishConfig({ ...c, commissionPct: Math.min(100, c.commissionPct), splash: cfg.splash }); say('Sozlamalar saqlandi va barcha telefonlarga yuborildi.'); }} className="h-12 rounded-xl bg-brand px-6 font-extrabold text-white">Saqlash</button>
          <button onClick={() => setC({ ...DEFAULT_CONFIG, splash: cfg.splash })} className="h-12 rounded-xl border-[1.5px] border-line px-4 font-extrabold">Standart qiymatlar</button>
        </div>

        <section className="flex flex-col gap-2 rounded-2xl bg-white p-4">
          <h2 className="text-lg font-extrabold">Sinov ma’lumotlari</h2>
          <p className="text-sm text-ink-2">Barcha sinov buyurtmalari va haydovchi belgilarini serverdan o‘chiradi.</p>
          <ConfirmButton confirmText="Ha, hammasini o‘chirish" onConfirm={() => { orders.forEach((o) => live.clearOrder(o)); drivers.forEach((d) => live.clearDriver(d.id)); say('Tozalandi.'); }} className="h-11 w-fit rounded-xl border-[1.5px] border-red-300 px-4 font-extrabold text-red-700">Hammasini tozalash</ConfirmButton>
        </section>
      </main>
    </div>
  );
}
