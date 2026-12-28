// YO'NALISH PAROLI: haydovchi kiritadigan karta va admin sozlamasi
import { useState } from 'react';
import { readJson, useLive } from '../live/LiveStore';
import { goodPass, leftText, lockCfg, lockState, MIN_PASS, newSalt, passHash, shareWith } from '../live/lock';
import { blackCfg } from '../live/queue';
import { lineColor } from '../live/lines';
import type { Line } from '../live/types';
import { LineNo } from './LinePicker';
import { ConfirmButton, H, Icon, Stepper } from './ui';

const TRIES = 5, PAUSE = 10 * 60_000;
/** HAYDOVCHI: parol kiritilmaguncha turadi */
export function LockCard({ me, line, onDone }: { me: string; line: Line; onDone: (t: string) => void }) {
  const live = useLive(), c = lockCfg(live.cfg), s = lockState(c, line.id, live.passOf(me, line.id), live.now), [v, setV] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (s.k === 'none' || s.k === 'ok') return null;
  const late = s.k === 'late', x = c.l[line.id];
  async function go() {
    const t = readJson<{ n: number; t: number }>(live.kv, 'ug-pass-try', { n: 0, t: 0 }), wait = t.n >= TRIES ? t.t + PAUSE - Date.now() : 0;
    if (wait > 0) return setErr(`Ko‘p xato kiritdingiz. ${leftText(wait)}dan keyin urinib ko‘ring.`);
    setBusy(true); const ok = (await passHash(v, x.s)) === x.h; setBusy(false);
    if (ok) { live.kv.set('ug-pass-try', null); live.passLine(me, line.id, x.v); return onDone('Parol to‘g‘ri. Odam olish foizingiz to‘liq.'); }
    const n = wait <= 0 && t.n >= TRIES ? 1 : t.n + 1; live.kv.set('ug-pass-try', JSON.stringify({ n, t: Date.now() }));
    setErr(n >= TRIES ? 'Parol xato. 10 daqiqadan keyin urinib ko‘ring.' : `Parol xato. Yana ${TRIES - n} marta urinish mumkin.`);
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (goodPass(v) && !busy) go(); }} className={`flex flex-none flex-col gap-2.5 rounded-2xl p-3.5 ${late ? 'border-2 border-red-700' : 'bg-brand-soft'}`}>
      <span className="flex items-start gap-2.5"><Icon name="lock" size={24} className={`mt-0.5 flex-none ${late ? 'text-red-700' : 'text-brand-ink'}`} /><span className="leading-snug"><b className="block text-[17px]">{line.no}-yo‘nalish parolini kiriting</b><span className="text-[15px] text-ink-2">{late ? `Muddat o‘tdi, odam olish foizingiz ${live.shareOf(me)}%. Parolni kiritsangiz, darhol tiklanadi.` : `${leftText(s.left)} vaqtingiz bor. Kiritmasangiz, odam olish foizingiz kamayadi.`} Parolni yo‘nalish boshlig‘i yoki admindan so‘rang.</span></span></span>
      <span className="flex gap-2"><input value={v} onChange={(e) => { setV(e.target.value); setErr(''); }} aria-label="Yo‘nalish paroli" placeholder="Parol" autoComplete="off" autoCapitalize="none" className="h-12 w-0 min-w-0 flex-1 rounded-xl border-[1.5px] border-line bg-white px-3 text-lg font-bold outline-none focus:border-brand" /><button disabled={!goodPass(v) || busy || live.status !== 'ulandi'} className="h-12 flex-none rounded-xl bg-brand px-5 text-base font-extrabold text-ink disabled:opacity-40">{busy ? 'Kuting…' : 'Kiritish'}</button></span>
      {err && <span role="alert" className="text-[15px] font-bold text-red-700">{err}</span>}
    </form>
  );
}

/** ADMIN: muhlat, jarima va har bir yo'nalishning paroli */
export function LockAdmin({ say }: { say: (t: string) => void }) {
  const live = useLive(), c = lockCfg(live.cfg), b = blackCfg(live.cfg.blk), [open, setOpen] = useState<string | null>(null), [v, setV] = useState(''), [busy, setBusy] = useState(false);
  const put = (x: Partial<typeof c>) => live.patchConfig({ lpw: { ...c, ...x } }), mine = readJson<Record<string, { p: string; v: number }>>(live.kv, 'ug-line-pass', {});
  const lines = [...live.cfg.lines].sort((x, y) => x.no - y.no), after = shareWith(b, 0, true, c.n);
  async function save(l: Line) {
    setBusy(true); const s = newSalt(), h = await passHash(v, s), t = Date.now(); setBusy(false);
    live.kv.set('ug-line-pass', JSON.stringify({ ...mine, [l.id]: { p: v.trim(), v: t } }));
    put({ l: { ...c.l, [l.id]: { s, h, v: t } } }); setOpen(null); setV('');
    say(`${l.no}-yo‘nalishga parol qo‘yildi. Haydovchilarda ${c.days} kun bor.`);
  }
  const num = (t: string, s: string, val: number, min: number, max: number, u: string, on: (n: number) => void) => <div className="flex items-center justify-between gap-3 border-b border-hair py-2.5 last:border-0"><span className="min-w-0 leading-tight"><b className="block text-[15px]">{t}</b><span className="text-[13px] text-ink-2">{s}</span></span><span className="flex flex-none items-center gap-1.5"><Stepper label={t} value={val} min={min} max={max} onChange={on} /><span className="w-10 text-sm font-bold">{u}</span></span></div>;
  return (
    <>
      <section className="flex flex-col gap-1 rounded-2xl bg-white p-4">
        <H icon="lock">Yo‘nalish paroli qoidasi</H>
        {num('Parol kiritish muddati', 'Yo‘nalishga qo‘shilgandan beri. Shu kunlarda foizi 100%', c.days, 1, 30, 'kun', (days) => put({ days }))}
        {num('Kiritmasa, nechta chorniydek', `Odam olish foizi ${after}% ga tushadi`, c.n, 1, 20, 'ta', (n) => put({ n }))}
        <p className="mt-1 text-sm text-ink-2">Haydovchi parolni kiritsa, foizi darhol tiklanadi. Yo‘nalishdan chiqib, qayta kirsa ham muddat yangidan boshlanmaydi.</p>
      </section>
      <section className="flex flex-col rounded-2xl bg-white p-4">
        <H icon="route">Yo‘nalishlar</H>
        {!lines.length && <p className="text-[15px] text-ink-2">Hali yo‘nalish yo‘q.</p>}
        {lines.map((l) => {
          const x = c.l[l.id], dr = Object.values(live.regs).filter((r) => r.lineId === l.id).map((r) => ({ r, s: lockState(c, l.id, live.passOf(r.id, l.id), live.now) })), n = (k: string) => dr.filter((d) => d.s.k === k).length, on = open === l.id, known = mine[l.id]?.v === x?.v ? mine[l.id]?.p : undefined, bad = dr.filter((d) => d.s.k === 'late' || d.s.k === 'wait').sort((p, q) => p.s.left - q.s.left);
          return (
            <div key={l.id} className="border-b border-hair last:border-0">
              <button aria-expanded={on} onClick={() => { setOpen(on ? null : l.id); setV(''); }} className="flex min-h-[62px] w-full items-center gap-3 py-2 text-left"><LineNo no={l.no} color={lineColor(l)} /><span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[15px]">{l.name}</b><span className="text-[13px] text-ink-2">{x ? `${n('ok')} ta kiritgan, ${n('wait')} ta kutilyapti` : `Parol yo‘q, ${dr.length} ta haydovchi`}{n('late') ? <b className="text-red-700">, {n('late')} tasining muddati o‘tgan</b> : ''}</span></span>{x && <Icon name="lock" size={20} className="flex-none text-brand-ink" />}<Icon name="next" size={16} className={`flex-none text-ink-3 ${on ? '-rotate-90' : 'rotate-90'}`} /></button>
              {on && <div className="flex flex-col gap-3 pb-4">
                {x && <p className="text-[15px]">{known ? <>Hozirgi parol: <b className="text-lg">{known}</b></> : 'Parol qo‘yilgan. U faqat qo‘yilgan qurilmada ko‘rinadi, esdan chiqqan bo‘lsa, yangisini qo‘ying.'}</p>}
                <form onSubmit={(e) => { e.preventDefault(); if (goodPass(v) && !busy) save(l); }} className="flex gap-2"><input value={v} onChange={(e) => setV(e.target.value)} aria-label={`${l.no}-yo‘nalish yangi paroli`} placeholder={`${x ? 'Yangi parol' : 'Parol'}, kamida ${MIN_PASS} belgi`} autoComplete="off" autoCapitalize="none" className="h-12 w-0 min-w-0 flex-1 rounded-xl border-[1.5px] border-line px-3 text-base font-bold outline-none focus:border-brand" /><button disabled={!goodPass(v) || busy || !live.ready} className="h-12 flex-none rounded-xl bg-brand px-4 text-[15px] font-extrabold text-ink disabled:opacity-40">{x ? 'Almashtirish' : 'Qo‘yish'}</button></form>
                {x && <p className="text-[13px] text-ink-2">Almashtirsangiz, hamma haydovchi yangi parolni {c.days} kun ichida qayta kiritadi.</p>}
                {bad.length > 0 && <div><b className="text-[15px]">Hali kiritmaganlar</b>{bad.map(({ r, s }) => <div key={r.id} className="flex items-center justify-between gap-3 border-b border-hair py-2 text-[15px] last:border-0"><span className="min-w-0 truncate"><b>{r.plate}</b>, {r.name}</span><span className={`flex-none text-[13px] font-bold ${s.k === 'late' ? 'text-red-700' : 'text-ink-2'}`}>{s.k === 'late' ? `Muddati o‘tgan, ${live.shareOf(r.id)}%` : `${leftText(s.left)} qoldi`}</span></div>)}</div>}
                {x && <ConfirmButton confirmText="Ha, parolsiz bo‘lsin" onConfirm={() => { const m = { ...c.l }; delete m[l.id]; put({ l: m }); say(`${l.no}-yo‘nalish paroli olib tashlandi.`); }} className="h-11 self-start text-sm font-extrabold text-red-700">Parolni olib tashlash</ConfirmButton>}
              </div>}
            </div>
          );
        })}
      </section>
    </>
  );
}
