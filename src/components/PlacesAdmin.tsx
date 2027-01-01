// ADMIN: JOYLAR. Xaritada yo'q do'kon, shifoxona, maktab va boshqa mashhur joylar. Yo'lovchilar takliflari tepada turadi.
import { useState } from 'react';
import { KINDS, kindName } from '../live/address';
import { newId, useLive } from '../live/LiveStore';
import { describe, norm } from '../live/mahallas';
import type { LatLng, Spot } from '../live/types';
import { LiveMap } from './LiveMap';
import { ConfirmButton, Icon, Overlay } from './ui';

const CITY = { lat: 41.5525, lng: 60.6317 };
export function Spots({ say }: { say: (t: string) => void }) {
  const live = useLive();
  const [q, setQ] = useState(''), [edit, setEdit] = useState<Spot | null>(null);
  const asks = live.spots.filter((s) => !s.ok).sort((a, b) => b.ts - a.ts);
  const list = live.spots.filter((s) => s.ok && norm(`${s.n} ${s.a ?? ''}`).includes(norm(q))).sort((a, b) => a.n.localeCompare(b.n));
  const blank = (): Spot => ({ id: newId('j'), n: q.trim(), ...CITY, ts: 0 });
  const btn = 'h-12 rounded-xl px-4 text-[15px] font-extrabold';
  return (
    <div className="absolute inset-0 overflow-y-auto p-4 lg:p-6">
      <div className="mx-auto flex max-w-[760px] flex-col gap-4">
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <h2 className="text-lg font-extrabold">Joylar</h2>
          <p className="text-[15px] text-ink-2">Xaritada yo‘q do‘kon, shifoxona, maktab va boshqa mashhur joylar. Qo‘shganingiz hamma yo‘lovchining qidiruvida chiqadi.</p>
          <div className="flex flex-wrap gap-2">
            <label className="flex h-12 min-w-[200px] flex-1 items-center gap-2.5 rounded-xl border-[1.5px] border-line px-3 focus-within:border-brand"><Icon name="search" size={20} className="flex-none text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Joy nomi" autoComplete="off" className="min-w-0 flex-1 bg-transparent text-base font-semibold !outline-none" /></label>
            <button disabled={!live.ready} onClick={() => setEdit(blank())} className={`${btn} bg-brand text-ink disabled:bg-hair disabled:text-ink-2`}>Yangi joy</button>
          </div>
        </section>
        {asks.length > 0 && (
          <section className="flex flex-col gap-1 rounded-2xl bg-white p-4">
            <h2 className="text-lg font-extrabold">Yo‘lovchilar taklifi: {asks.length}</h2>
            <p className="text-sm text-ink-2">Yo‘lovchi qidirib topolmagan va xaritada ko‘rsatgan joylar. Ochib, joyi va nomini tekshiring.</p>
            {asks.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center gap-2 border-b border-hair py-3 last:border-0">
                <span className="min-w-[160px] flex-1 leading-tight"><b className="block text-[16px]">{s.n}</b><span className="text-[13px] text-ink-3">{describe(s)}{s.byName ? `, ${s.byName} yubordi` : ''}</span></span>
                <button onClick={() => live.dropSpot(s)} className={`${btn} border-[1.5px] border-line`}>Rad etish</button>
                <button onClick={() => setEdit(s)} className={`${btn} bg-brand text-ink`}>Tekshirish</button>
              </div>
            ))}
          </section>
        )}
        <section className="rounded-2xl bg-white p-4">
          <h2 className="text-lg font-extrabold">Qo‘shilgan: {list.length}</h2>
          {!list.length && <p className="mt-1 text-[15px] text-ink-2">{q ? `«${q}» hali qo‘shilmagan.` : 'Hali joy qo‘shilmagan.'}</p>}
          {list.slice(0, 200).map((s) => <button key={s.id} onClick={() => setEdit(s)} className="flex w-full items-center gap-3 border-b border-hair py-3 text-left last:border-0"><span className="min-w-0 flex-1 leading-tight"><b className="block text-[16px]">{s.n}</b><span className="text-[13px] text-ink-3">{s.k ? `${kindName(s.k)}, ` : ''}{describe(s)}</span></span><Icon name="next" size={18} className="flex-none text-ink-3" /></button>)}
        </section>
      </div>
      {edit && <SpotForm key={edit.id} s={edit} onClose={() => setEdit(null)} onSave={(x) => { live.saveSpot({ ...x, ok: true, ts: Date.now() }); setEdit(null); setQ(''); say(`${x.n} qo‘shildi. Endi hamma yo‘lovchi topadi.`); }} onDrop={edit.ok ? () => { live.dropSpot(edit); setEdit(null); say('Joy o‘chirildi.'); } : undefined} />}
    </div>
  );
}

function SpotForm({ s, onClose, onSave, onDrop }: { s: Spot; onClose: () => void; onSave: (s: Spot) => void; onDrop?: () => void }) {
  const [n, setN] = useState(s.n), [a, setA] = useState(s.a ?? ''), [k, setK] = useState(s.k ?? ''), [at, setAt] = useState<LatLng>(s), [go, setGo] = useState<LatLng>(s), [xy, setXy] = useState('');
  const input = 'h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-3 text-base font-bold outline-none focus:border-brand';
  const paste = (t: string) => { setXy(t); const m = t.match(/(4[0-2]\.\d+)[,\s]+(6[0-2]\.\d+)/); if (m) setGo({ lat: +m[1], lng: +m[2] }); };
  return (
    <div className="fixed inset-0 z-[950]">
      <Overlay title={s.ts ? 'Joyni tekshirish' : 'Yangi joy'} onClose={onClose} footer={<div className="mx-auto flex max-w-[760px] gap-2">
        {onDrop && <ConfirmButton confirmText="Ha, o‘chirilsin" onConfirm={onDrop} className="h-14 flex-1 rounded-xl2 text-[15px] font-extrabold text-red-700">O‘chirish</ConfirmButton>}
        <button disabled={n.trim().length < 2} onClick={() => onSave({ ...s, n, a, k: k || undefined, lat: at.lat, lng: at.lng })} className="h-14 flex-[2] rounded-xl2 bg-brand text-base font-extrabold text-ink disabled:bg-hair disabled:text-ink-2">Saqlash</button>
      </div>}>
        <div className="mx-auto flex max-w-[760px] flex-col gap-3">
          <label className="flex flex-col gap-1"><span className="text-sm font-bold text-ink-2">Nomi</span><input value={n} onChange={(e) => setN(e.target.value)} maxLength={60} placeholder="Al-Xorazmiy diagnostika" className={input} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1"><span className="text-sm font-bold text-ink-2">Boshqa nomlari (ixtiyoriy)</span><input value={a} onChange={(e) => setA(e.target.value)} maxLength={120} placeholder="MRT markazi, eski nomi" className={input} /></label>
            <label className="flex flex-col gap-1"><span className="text-sm font-bold text-ink-2">Turi</span><select value={k} onChange={(e) => setK(e.target.value)} className={input}><option value="">Boshqa</option>{KINDS.map((x) => <option key={x} value={x}>{kindName(x)}</option>)}</select></label>
          </div>
          <label className="flex flex-col gap-1"><span className="text-sm font-bold text-ink-2">Koordinatasi bo‘lsa (ixtiyoriy)</span><input value={xy} onChange={(e) => paste(e.target.value)} inputMode="text" placeholder="41.5506, 60.6317" className={input} /></label>
          <p className="text-[15px] text-ink-2">Xaritani surib, belgini joyning eshigiga keltiring.</p>
          <div className="relative h-[min(48vh,420px)] overflow-hidden rounded-2xl"><LiveMap marks={[]} onCenter={(p) => setAt(p)} centerOn={{ lat: go.lat, lng: go.lng, key: `${go.lat},${go.lng}`, zoom: s.ts || go !== s ? 17 : 14 }} /></div>
        </div>
      </Overlay>
    </div>
  );
}
