// ADMIN: KAMERALAR. Svetoforni bosib «kamerasi bor» deb belgilaydi, boshqa joyda tezlik kamerasi yoki yetishmagan svetofor qo'shadi.
import { useState } from 'react';
import { allCams, allLights } from '../live/cams';
import { meters } from '../live/geo';
import { newId, useLive } from '../live/LiveStore';
import type { Cam, LatLng } from '../live/types';
import { LiveMap } from './LiveMap';
import { ConfirmButton } from './ui';

const NAME = { light: 'Kamerali svetofor', speed: 'Tezlik kamerasi', lamp: 'Kamerasiz svetofor' } as const;
export function CamEditor({ say }: { say: (t: string) => void }) {
  const live = useLive(), cams = allCams(live.camsRaw);
  const [at, setAt] = useState<(LatLng & { light: boolean }) | null>(null), [old, setOld] = useState<Cam | null>(null), [v, setV] = useState(70);
  const near = <T extends LatLng>(l: T[], p: LatLng, r: number) => l.map((x) => ({ x, d: meters(x, p) })).filter((x) => x.d <= r).sort((a, b) => a.d - b.d)[0]?.x;
  function tap(p: LatLng, px: number) {
    const c = near(cams, p, Math.max(px, 15)), l = near(allLights(cams), p, Math.max(px, 15));
    setOld(c ?? null); setAt(c ? null : { lat: l?.lat ?? p.lat, lng: l?.lng ?? p.lng, light: !!l });
  }
  function add(k: Cam['k']) { if (!at) return; live.saveCam({ id: newId('c'), k, lat: at.lat, lng: at.lng, v: k === 'speed' ? v : undefined, ts: Date.now() }); setAt(null); say(`${NAME[k]} qo‘shildi.`); }
  const btn = 'min-h-12 flex-1 rounded-xl px-3 text-[15px] font-extrabold', withCam = cams.filter((c) => c.k === 'light').length, speed = cams.filter((c) => c.k === 'speed').length;
  return (
    <div className="absolute inset-0">
      <LiveMap cams marks={at ? [{ id: 'new', lat: at.lat, lng: at.lng, kind: 'halt' }] : old ? [{ id: 'old', lat: old.lat, lng: old.lng, kind: 'halt' }] : []} centerOn={{ lat: 41.5525, lng: 60.6317, key: 'cam', zoom: 15 }} onMapClick={tap} topPad={150} />
      <div className="absolute left-3 right-3 top-3 z-[500] mx-auto flex max-w-[640px] flex-col gap-2.5 rounded-2xl bg-white p-3 shadow-xl">
        {old ? <>
          <p className="text-[16px] font-extrabold">{NAME[old.k]}{old.v ? `, ${old.v} km/soat` : ''}</p>
          <div className="flex gap-2"><button onClick={() => setOld(null)} className={`${btn} border-[1.5px] border-line`}>Yopish</button><ConfirmButton confirmText="Ha, o‘chirilsin" onConfirm={() => { live.dropCam(old); setOld(null); say('O‘chirildi.'); }} className={`${btn} text-red-700`}>O‘chirish</ConfirmButton></div>
        </> : at ? <>
          <p className="text-[16px] font-extrabold">{at.light ? 'Bu svetoforda kamera bormi?' : 'Bu joyda nima bor?'}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => add('light')} className={`${btn} bg-brand text-ink`}>{at.light ? 'Ha, kamera bor' : NAME.light}</button>
            {!at.light && <button onClick={() => add('lamp')} className={`${btn} border-[1.5px] border-line`}>{NAME.lamp}</button>}
            <button onClick={() => setAt(null)} className={`${btn} border-[1.5px] border-line`}>Bekor qilish</button>
          </div>
          {!at.light && <div className="flex items-center gap-2"><label className="flex flex-1 items-center gap-2 text-[15px] font-bold">Ruxsat etilgan tezlik<select value={v} onChange={(e) => setV(+e.target.value)} className="h-12 rounded-xl border-[1.5px] border-line bg-white px-2 text-base font-bold">{[30, 40, 50, 60, 70, 80, 90, 100].map((x) => <option key={x}>{x}</option>)}</select></label><button onClick={() => add('speed')} className={`${btn} border-[1.5px] border-line`}>{NAME.speed}</button></div>}
        </> : <>
          <p className="text-[15px] font-bold leading-snug">Kamerasi bor svetoforni bosing. Tezlik kamerasi yoki xaritada yo‘q svetofor bo‘lsa, turgan joyini bosing.</p>
          <p className="text-[14px] text-ink-2">Kamerali svetofor: {withCam}. Tezlik kamerasi: {speed}. Haydovchi yaqinlashganda ovoz bilan ogohlantiriladi, yo‘lovchiga ko‘rinmaydi.</p>
        </>}
      </div>
    </div>
  );
}
