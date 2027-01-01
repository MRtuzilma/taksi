// ADMIN: AQLLI YO'L. Loy holati va haydovchilar yurishidan o'rganilgan chorrahalar.
import { useMemo, useState } from 'react';
import { H, Stepper } from './ui';
import { LiveMap, type Mark } from './LiveMap';
import { useLive } from '../live/LiveStore';
import { turnSide } from '../live/signs';
import { KEEP } from '../live/learn';
import { LEVELS, rainSum } from '../live/rain';
import { describe } from '../live/mahallas';
import type { Config } from '../live/types';

const MUD: [Config['mud'], string][] = [['auto', 'O‘zi'], ['on', 'Yoqilgan'], ['off', 'O‘chiq']];
const clock = (t: number) => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export function LearnAdmin({ say }: { say: (t: string) => void }) {
  const live = useLive(), { cfg, learned, mudAt, weather } = live, [sel, setSel] = useState<string | null>(null);
  const at = learned.find((x) => x.id === sel) ?? learned[0];
  const marks = useMemo<Mark[]>(() => learned.map((x) => ({ id: x.id, lat: x.pts[1].lat, lng: x.pts[1].lng, kind: 'sign', label: turnSide(x.pts), onClick: () => setSel(x.id) })), [learned]);
  const net = useMemo(() => learned.map((x) => ({ id: x.id, pts: x.pts, color: '#D4574E' })), [learned]);
  const r = rainSum(live.says, live.now);
  const b = 'h-11 rounded-xl px-3.5 text-sm font-extrabold';
  return (
    <>
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <H icon="weather">Loy yo‘llar</H>
        <p className={`rounded-xl px-3 py-2.5 text-[15px] font-bold ${mudAt ? 'bg-[#F4EBE1] text-[#5B3A18]' : 'bg-brand-soft text-brand-ink'}`}>{mudAt ? `Hozir tuproq yo‘llar chetlab o‘tilyapti.${mudAt > 1 ? ` ${cfg.mud === 'on' ? 'Yoqilgan' : 'Oxirgi yomg‘ir'}: ${clock(mudAt)}.` : ''}${live.opened ? ` Mashinalar o‘tib, ${live.opened} bo‘lak yana ochildi.` : ''}` : cfg.mud === 'off' ? 'O‘chirilgan. Yomg‘irda ham marshrut o‘zgarmaydi.' : weather ? 'Hozir loy yo‘q. Marshrutlar odatdagidek.' : 'Ob-havo hali kelmadi.'}</p>
        <span role="radiogroup" aria-label="Loy holati" className="flex gap-1 rounded-xl bg-soft p-1">{MUD.map(([k, t]) => <button key={k} role="radio" aria-checked={cfg.mud === k} disabled={!live.ready} onClick={() => { live.patchConfig({ mud: k, mudAt: k === 'on' ? Date.now() : undefined }); say(k === 'auto' ? 'Loyni ilova ob-havoga qarab o‘zi biladi.' : k === 'on' ? 'Tuproq yo‘llar chetlab o‘tiladi.' : 'Loy hisobga olinmaydi.'); }} className={`h-11 flex-1 rounded-lg text-sm font-extrabold ${cfg.mud === k ? 'bg-white shadow-sm' : 'text-ink-2'}`}>{t}</button>)}</span>
        {cfg.mud === 'auto' && <p className="text-[15px] font-bold">{r.yes + r.no ? `Oxirgi 2 soatda: ${r.yes} kishi «yog‘yapti»${r.level ? ` (${LEVELS[r.level - 1].toLowerCase()})` : ''}, ${r.no} kishi «yo‘q» dedi.` : 'Oxirgi 2 soatda yomg‘ir haqida javob yo‘q.'}</p>}
        <p className="text-sm text-ink-2">1 soat yomg‘ir yog‘sa yoqiladi va tingach yana bir yarim kun turadi. Yomg‘ir ehtimoli bo‘lsa, haydovchi va yo‘lovchilardan ham so‘raladi: ikki kishi «ha» desa, o‘sha atrofda hisobga olinadi. Juda past yomg‘ir loy qilmaydi, juda kuchlisidan keyin 2 kun chetlab o‘tiladi. Qaysi ko‘cha tuproq ekani xaritada kam yozilgan: «Yo‘l chizish» bo‘limida «Tuproq yo‘l» bilan belgilang.</p>
        <div className="flex items-center justify-between gap-3"><span className="text-[15px] font-bold leading-snug">Nechta mashina o‘tsa, yo‘l yana ochiladi</span><Stepper label="Nechta mashina" value={cfg.mudCars} min={1} max={20} onChange={(n: number) => live.patchConfig({ mudCars: n })} /></div>
      </section>
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4">
        <H icon="route">Haydovchilardan o‘rgangani</H>
        <p className="text-sm text-ink-2">Ilova aytgan tomonga burilmay, boshqacha yurib manziliga yetgan haydovchilar sanaladi. Yetarli bo‘lsa, keyingi marshrutlar u yerni chetlab o‘tadi. {KEEP} kun takrorlanmasa, unutiladi.</p>
        <div className="flex items-center justify-between gap-3"><span className="text-[15px] font-bold leading-snug">Nechta haydovchi bir xil yursa, o‘zgaradi</span><Stepper label="Nechta haydovchi" value={cfg.learnCars} min={0} max={20} onChange={(n: number) => live.patchConfig({ learnCars: n })} /></div>
        {cfg.learnCars === 0 && <p className="text-sm font-bold text-red-700">0: o‘rganish marshrutga ta’sir qilmaydi.</p>}
        {!learned.length ? <p className="rounded-xl bg-soft px-3 py-3 text-[15px] text-ink-2">Hali o‘rganilgan joy yo‘q.</p> : <>
          <div className="map-tap relative h-[300px] overflow-hidden rounded-2xl"><LiveMap marks={marks} net={net} centerOn={at ? { ...at.pts[1], key: at.id, zoom: 17, force: at.id } : null} /></div>
          {learned.map((x) => (
            <div key={x.id} className={`flex flex-wrap items-center gap-2 border-b border-hair py-2.5 last:border-0 ${at?.id === x.id ? 'font-bold' : ''}`}>
              <button onClick={() => setSel(x.id)} className="min-w-[180px] flex-1 text-left leading-tight"><b className="block text-[15px]">{describe(x.pts[1])}</b><span className="text-[13px] font-semibold text-ink-2">{x.n} haydovchi burilmagan{x.ok ? `, ${x.ok} tasi burilgan` : ''}. {x.on ? 'Chetlab o‘tilyapti' : 'Kuzatilyapti'}</span></button>
              <span className="flex gap-2"><button onClick={() => { live.dropRoad(x.id); say('O‘chirildi. Marshrut avvalgidek.'); }} className={`${b} border-[1.5px] border-line`}>Noto‘g‘ri</button>
                <button onClick={() => { live.saveRoad({ id: x.id, kind: 'noturn', pts: x.pts }); say('Doimiy taqiq bo‘ldi: «Yo‘l belgilari»da turadi.'); }} className={`${b} bg-brand text-ink`}>Doimiy taqiq</button></span>
            </div>
          ))}</>}
      </section>
    </>
  );
}
