// QOLIB KETGAN BUYUM: yo'lovchi safar tarixidan haydovchini ogohlantiradi, haydovchida ovoz va yozuv chiqadi.
import { useEffect, useRef, useState } from 'react';
import { open, seal, showPhone } from '../live/contact';
import { som } from '../live/geo';
import { useLive } from '../live/LiveStore';
import { shortModel } from '../live/models';
import type { Direction, Lost, LostBody, VehicleType } from '../live/types';
import { say } from '../live/voice';
import { colorName, sideView } from './cars';
import { Icon, Overlay } from './ui';

/** Yo'lovchi telefonida saqlanadigan safar */
export interface Past { id: string; from: string; to: string; price: number; ts: number; vehicle: VehicleType; driver: string; driverId?: string; plate?: string; model?: string; color?: string; phone?: string; pk?: string; seats?: number; lineId?: string; dir?: Direction; on?: number; off?: number }
const z = (n: number) => String(n).padStart(2, '0');
const hm = (t: number) => { const d = new Date(t); return `${z(d.getHours())}:${z(d.getMinutes())}`; };
const day = (t: number) => { const d = new Date(t); return `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()}`; };
const QUICK = ['Telefonim', 'Sumkam', 'Hujjatlarim', 'Kalitim', 'Pulim', 'Kiyimim'];

export function RideDetail({ r, onClose }: { r: Past; onClose: () => void }) {
  const live = useLive(), me = live.profile!;
  const [form, setForm] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const sent = r.driverId ? live.lostsOf(r.driverId).find((l) => l.id === r.id) : undefined;
  async function send() {
    if (!r.driverId || !text.trim()) return;
    setBusy(true);
    const body: LostBody = { text: text.trim(), phone: me.phone };
    const s = live.keys && r.pk ? await seal(live.keys, r.pk, body) : undefined;
    live.publishLost({ id: r.id, driverId: r.driverId, pid: me.id, pname: me.name, pk: live.pub, s, from: r.from, to: r.to, ride: r.on ?? r.ts, ts: Date.now() });
    setBusy(false); setForm(false); setText('');
  }
  const row = (t: string, v: string) => <div className="flex items-baseline justify-between gap-4 border-b border-hair py-2.5 last:border-0"><span className="flex-none text-[15px] text-ink-2">{t}</span><b className="min-w-0 text-right text-[15px]">{v}</b></div>;
  return (
    <Overlay title={`Safar, ${day(r.ts)}`} onClose={onClose}>
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center gap-3 rounded-2xl bg-bg p-3.5"><span aria-hidden="true" className="flex-none" style={{ width: 70, height: 41 }} dangerouslySetInnerHTML={{ __html: sideView(r.vehicle, r.color) }} />
          <span className="min-w-0 flex-1 leading-tight"><b className="block text-xl tracking-wide">{r.plate ?? 'Raqami saqlanmagan'}</b><span className="block truncate text-[15px] text-ink-2">{[colorName(r.vehicle, r.color), r.vehicle === 'damas' ? 'Damas' : shortModel(r.model) || 'yengil avto'].filter(Boolean).join(' ')}{r.driver ? `, ${r.driver}` : ''}</span></span></div>
        {r.phone ? <a href={`tel:${r.phone}`} className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-brand px-4"><Icon name="phone" className="flex-none text-brand-ink" /><b className="text-lg">{showPhone(r.phone)}</b></a> : <p className="text-[15px] text-ink-2">Haydovchi telefon raqamini kiritmagan.</p>}
        <div>{row('Mindingiz', r.on ? hm(r.on) : 'Saqlanmagan')}{row('Tushdingiz', hm(r.off ?? r.ts))}{row('Qayerdan', r.from)}{row('Qayerga', r.to)}{row('To‘lov', `${som(r.price)}${r.seats ? `, ${r.seats} kishi` : ''}`)}</div>
        {sent && !form && <p role="status" className="rounded-2xl bg-brand-soft p-3.5 text-[15px] font-bold text-brand-ink">{sent.ok ? `Haydovchi xabaringizni ko‘rdi, ${hm(sent.ok)}.` : `Haydovchiga aytildi, ${hm(sent.ts)}. U ilovani ochishi bilan ovoz chiqadi.`}</p>}
        {!r.driverId ? <p className="text-[15px] text-ink-2">Bu eski safar: haydovchisi saqlanmagan, xabar yuborib bo‘lmaydi.</p>
          : form ? (
            <div className="flex flex-col gap-2.5 rounded-2xl border-2 border-brand p-3.5">
              <b className="text-base">Nima qolib ketdi?</b>
              <div className="flex flex-wrap gap-2">{QUICK.map((q) => <button key={q} onClick={() => setText(`${q} qolib ketibdi.`)} className="h-10 rounded-full border-[1.5px] border-line px-3.5 text-sm font-bold">{q}</button>)}</div>
              <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={200} rows={3} placeholder="Masalan: qora telefonim orqa o‘rindiqda qolib ketibdi" aria-label="Nima qolib ketdi" className="w-full rounded-xl border-[1.5px] border-line bg-white p-3 text-base outline-none focus:border-brand" />
              <div className="flex gap-2"><button onClick={() => setForm(false)} className="h-14 flex-1 rounded-xl2 border-[1.5px] border-line font-extrabold">Bekor</button><button disabled={!text.trim() || busy || live.status !== 'ulandi'} onClick={send} className="h-14 flex-[1.8] rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:opacity-40">Haydovchiga aytish</button></div>
            </div>
          ) : <button onClick={() => setForm(true)} className="h-14 rounded-xl2 bg-brand text-base font-extrabold text-ink">{sent ? 'Yana ogohlantirish' : 'Buyumim qolib ketdi'}</button>}
      </div>
    </Overlay>
  );
}

/** Haydovchida: «Xo'p» bosilguncha turadi. Yo'lovchi yana aytsa, yana chiqadi. */
export function LostAlert({ me }: { me: string }) {
  const live = useLive();
  const l: Lost | undefined = live.lostsOf(me).filter((x) => !x.ok).sort((a, b) => a.ts - b.ts)[0];
  const [body, setBody] = useState<LostBody | null>(null);
  const key = l ? l.id + l.ts : '';
  useEffect(() => {
    let off = false;
    setBody(null);
    if (l?.s && l.pk && live.keys) open<LostBody>(live.keys, l.pk, l.s).then((b) => !off && setBody(b));
    return () => { off = true; };
  }, [key, live.keys]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = useRef(0);
  useEffect(() => {
    if (!key) return;
    n.current = 1; say('forgot');
    const t = setInterval(() => { if (n.current++ < 5) say('forgot'); }, 20_000);
    return () => clearInterval(t);
  }, [key]);
  if (!l) return null;
  return (
    <div className="absolute inset-0 z-[948] flex items-center justify-center bg-black/50 p-5">
      <div role="alertdialog" aria-label="Yo‘lovchining buyumi qolib ketgan" className="flex w-full max-w-[420px] flex-col gap-3 rounded-[26px] bg-white p-5 text-center">
        <h2 className="text-xl font-extrabold leading-tight">Yo‘lovchining buyumi mashinada qolib ketgan</h2>
        <p className="break-words rounded-2xl bg-brand-soft p-4 text-lg font-extrabold leading-snug text-brand-ink">{body?.text ?? 'Mashinangizni qarab ko‘ring'}</p>
        <p className="text-[15px] text-ink-2"><b className="text-ink">{l.pname}</b>, {day(l.ride)}, {hm(l.ride)} da mingan. {l.from} → {l.to}</p>
        {body?.phone && <a href={`tel:${body.phone}`} className="flex h-14 items-center justify-center gap-2.5 rounded-xl2 border-2 border-brand text-lg font-extrabold"><Icon name="phone" className="text-brand-ink" />{showPhone(body.phone)}</a>}
        <button onClick={() => live.publishLost({ ...l, ok: Date.now() })} className="h-14 rounded-xl2 bg-brand text-lg font-extrabold text-ink">Xo‘p</button>
      </div>
    </div>
  );
}
