// QO'NG'IROQ: internet orqali (dastur ichida) va telefon raqami bilan.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ICE_SERVERS } from '../live/config';
import { open, seal, showPhone } from '../live/contact';
import { alertBeep } from '../live/location';
import { newId, useLive } from '../live/LiveStore';
import { Icon, Overlay } from './ui';

/** Hozir bog'lanish mumkin bo'lgan odam (faol buyurtma bo'yicha). */
export interface Peer { orderId: string; id: string; name: string; pk?: string }
type Kind = 'ring' | 'accept' | 'reject' | 'end' | 'offer' | 'answer' | 'ice';
interface Sig { kind: Kind; call: string; data?: unknown }
interface CallState { id: string; peer: Peer; out: boolean; phase: 'ring' | 'connect' | 'talk' | 'over'; at: number; note?: string }

/** Raqamlarni almashish va qo'ng'iroqlarni boshqarish. Har bir ekranda bitta bo'ladi. */
export function useContacts(peers: Peer[], phoneFor: (orderId: string) => string | undefined) {
  const live = useLive();
  const { keys, profile, demo } = live;
  const me = profile?.id ?? '';
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [call, setCallState] = useState<CallState | null>(null);
  const callRef = useRef<CallState | null>(null);
  const setCall = (c: CallState | null) => { callRef.current = c; setCallState(c); };
  const rtc = useRef<{ pc?: RTCPeerConnection; mic?: MediaStream; ice: RTCIceCandidateInit[] }>({ ice: [] });
  const audio = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(false);
  const peersRef = useRef(peers); peersRef.current = peers;
  const keysRef = useRef(keys); keysRef.current = keys;

  // Raqamimni faol buyurtmadagi odamga (faqat unga) yuboraman, u yuborganini ochaman
  const sent = useRef(new Set<string>());
  const sig = peers.map((p) => `${p.orderId}${p.pk ? 1 : 0}${phoneFor(p.orderId) ?? ''}${live.sealedPhone(p.orderId, p.id) ?? ''}`).join('|');
  useEffect(() => {
    if (!keys) return;
    for (const p of peers) {
      if (!p.pk) continue;
      const mine = phoneFor(p.orderId), tag = p.orderId + p.id + mine;
      if (mine && !sent.current.has(tag)) { sent.current.add(tag); seal(keys, p.pk, mine).then((s) => live.sendPhone(p.orderId, me, s)); }
      const s = live.sealedPhone(p.orderId, p.id);
      if (s) open<string>(keys, p.pk, s).then((t) => { if (t && /^\+\d{9,15}$/.test(t)) setPhones((x) => (x[p.orderId] === t ? x : { ...x, [p.orderId]: t })); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, keys]);

  const send = async (p: Peer, kind: Kind, callId: string, data?: unknown) => { if (keysRef.current && p.pk) live.sendSignal(p.orderId, p.id, me, await seal(keysRef.current, p.pk, { kind, call: callId, data } satisfies Sig)); };
  const finish = (note: string) => {
    const c = callRef.current;
    rtc.current.pc?.close(); rtc.current.mic?.getTracks().forEach((t) => t.stop()); rtc.current = { ice: [] };
    if (audio.current) audio.current.srcObject = null;
    setMuted(false);
    if (!c) return;
    setCall({ ...c, phase: 'over', note });
    setTimeout(() => { if (callRef.current?.id === c.id) setCall(null); }, 2500);
  };
  async function mic(): Promise<boolean> {
    if (demo) return true;
    try { rtc.current.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); return true; } catch { return false; }
  }
  function connect(c: CallState) {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    rtc.current.pc = pc;
    rtc.current.mic?.getTracks().forEach((t) => pc.addTrack(t, rtc.current.mic!));
    pc.onicecandidate = (e) => { if (e.candidate) send(c.peer, 'ice', c.id, e.candidate.toJSON()); };
    pc.ontrack = (e) => { audio.current ??= new Audio(); audio.current.srcObject = e.streams[0]; audio.current.play().catch(() => {}); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected' && callRef.current?.phase !== 'talk') setCall({ ...callRef.current!, phase: 'talk', at: Date.now() });
      if (pc.connectionState === 'failed') { send(c.peer, 'end', c.id); finish('Internet orqali ulanib bo‘lmadi. Telefon raqamiga qo‘ng‘iroq qiling.'); }
    };
    return pc;
  }
  const flushIce = async () => { const l = rtc.current.ice; rtc.current.ice = []; for (const i of l) await rtc.current.pc?.addIceCandidate(i).catch(() => {}); };

  async function start(orderId: string) {
    const peer = peersRef.current.find((p) => p.orderId === orderId);
    if (!peer || callRef.current) return;
    const c: CallState = { id: newId('c'), peer, out: true, phase: 'ring', at: Date.now() };
    setCall(c);
    if (!peer.pk || !keysRef.current) return finish('Bu odamning ilovasi eski, internet orqali bog‘lanib bo‘lmaydi.');
    if (!(await mic())) return finish('Mikrofonga ruxsat berilmagan. Telefon sozlamalaridan yoqing.');
    const cur = callRef.current as CallState | null; // mikrofon kutilayotganda bekor qilingan bo'lishi mumkin
    if (cur?.id === c.id && cur.phase === 'ring') send(peer, 'ring', c.id); else rtc.current.mic?.getTracks().forEach((t) => t.stop());
  }
  async function accept() {
    const c = callRef.current;
    if (!c || c.out) return;
    if (!(await mic())) { send(c.peer, 'reject', c.id); return finish('Mikrofonga ruxsat berilmagan. Telefon sozlamalaridan yoqing.'); }
    setCall({ ...c, phase: demo ? 'talk' : 'connect', at: Date.now() });
    send(c.peer, 'accept', c.id);
  }
  const hang = () => { const c = callRef.current; if (!c || c.phase === 'over') return; send(c.peer, !c.out && c.phase === 'ring' ? 'reject' : 'end', c.id); finish('Qo‘ng‘iroq tugadi'); };
  const toggleMute = () => { const m = !muted; rtc.current.mic?.getAudioTracks().forEach((t) => { t.enabled = !m; }); setMuted(m); };

  // Kelgan signallar navbat bilan, bittalab ishlanadi
  const chain = useRef<Promise<void>>(Promise.resolve());
  const handle = useCallback(async (orderId: string, from: string, body: string) => {
    const peer = peersRef.current.find((p) => p.orderId === orderId && p.id === from);
    if (!peer?.pk || !keysRef.current) return;
    const m = await open<Sig>(keysRef.current, peer.pk, body);
    if (!m) return;
    const c = callRef.current;
    if (m.kind === 'ring') {
      if (c && c.phase !== 'over') { if (c.id !== m.call) send(peer, 'reject', m.call); return; }
      setCall({ id: m.call, peer, out: false, phase: 'ring', at: Date.now() });
      return;
    }
    if (!c || c.id !== m.call || c.phase === 'over') return;
    if (m.kind === 'reject') finish('Javob bera olmadi');
    else if (m.kind === 'end') finish('Qo‘ng‘iroq tugadi');
    else if (m.kind === 'accept') {
      setCall({ ...c, phase: demo ? 'talk' : 'connect', at: Date.now() });
      if (demo) return;
      const pc = connect(c);
      await pc.setLocalDescription(await pc.createOffer());
      send(peer, 'offer', c.id, pc.localDescription!.toJSON());
    } else if (m.kind === 'offer') {
      const pc = connect(c);
      await pc.setRemoteDescription(m.data as RTCSessionDescriptionInit);
      await flushIce();
      await pc.setLocalDescription(await pc.createAnswer());
      send(peer, 'answer', c.id, pc.localDescription!.toJSON());
    } else if (m.kind === 'answer') { await rtc.current.pc?.setRemoteDescription(m.data as RTCSessionDescriptionInit); await flushIce(); }
    else if (m.kind === 'ice') { if (rtc.current.pc?.remoteDescription) await rtc.current.pc.addIceCandidate(m.data as RTCIceCandidateInit).catch(() => {}); else rtc.current.ice.push(m.data as RTCIceCandidateInit); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => live.onSignal((o, to, from, body) => { if (to === me) chain.current = chain.current.then(() => handle(o, from, body)).catch(() => {}); }), [me]); // eslint-disable-line react-hooks/exhaustive-deps

  // Jiringlash va javobsiz qolish
  const ringing = call?.phase === 'ring', cid = call?.id;
  useEffect(() => {
    if (!ringing) return;
    if (!call!.out) alertBeep();
    const t = setInterval(() => { if (!callRef.current?.out) alertBeep(); }, 2000);
    const stop = setTimeout(() => { const c = callRef.current; if (c?.out) { send(c.peer, 'end', c.id); finish('Javob bermadi'); } else setCall(null); }, 40_000);
    return () => { clearInterval(t); clearTimeout(stop); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ringing, cid]);
  const joining = call?.phase === 'connect';
  useEffect(() => {
    if (!joining) return;
    const t = setTimeout(() => { const c = callRef.current; if (c?.phase === 'connect') { send(c.peer, 'end', c.id); finish('Internet orqali ulanib bo‘lmadi. Telefon raqamiga qo‘ng‘iroq qiling.'); } }, 25_000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joining]);
  // Buyurtma yopilsa, qo'ng'iroq ham tugaydi
  const alive = !call || call.phase === 'over' || peers.some((p) => p.orderId === call.peer.orderId);
  useEffect(() => { if (!alive) finish('Qo‘ng‘iroq tugadi'); }, [alive]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { rtc.current.pc?.close(); rtc.current.mic?.getTracks().forEach((t) => t.stop()); }, []);
  return { phones, call, start, accept, hang, muted, toggleMute };
}
export type Contacts = ReturnType<typeof useContacts>;

export function CallButton({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return <button onClick={onClick} aria-label="Qo‘ng‘iroq" className={`flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#15803D] text-white ${className}`}><Icon name="phone" size={20} /></button>;
}

/** "Qo'ng'iroq" bosilganda: internet orqali yoki telefon raqami bilan. */
export function CallSheet({ peer, c, onClose }: { peer: Peer; c: Contacts; onClose: () => void }) {
  const { demo } = useLive();
  const phone = c.phones[peer.orderId];
  return (
    <Overlay title={peer.name} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <button onClick={() => { c.start(peer.orderId); onClose(); }} className="flex min-h-16 items-center gap-3 rounded-2xl bg-[#15803D] px-4 text-left text-white"><Icon name="phone" /><span className="leading-tight"><b className="block text-[17px]">Internet orqali qo‘ng‘iroq</b><span className="text-sm">Bepul, dastur ichida</span></span></button>
        {phone ? (
          <a href={`tel:${phone}`} className="flex min-h-16 items-center gap-3 rounded-2xl border-2 border-brand px-4 text-left"><Icon name="phone" className="text-brand" /><span className="leading-tight"><b className="block text-xl tracking-wide">{showPhone(phone)}</b><span className="text-sm text-ink-2">Bossangiz, telefon raqam yozilgan holda ochiladi</span></span></a>
        ) : <p className="rounded-2xl bg-bg px-4 py-3.5 text-[15px] text-ink-2">{peer.name} telefon raqamini kiritmagan.</p>}
        {demo && <p className="rounded-xl bg-gold-soft px-3 py-2.5 text-sm font-semibold text-gold-ink">Sinov sahifasida qo‘ng‘iroq oynasi ko‘rinadi, lekin ovoz o‘tmaydi. Ovoz faqat ilovaning o‘zida ishlaydi.</p>}
      </div>
    </Overlay>
  );
}

export function CallScreen({ c }: { c: Contacts }) {
  const { now, demo } = useLive();
  const k = c.call;
  if (!k) return null;
  const s = Math.max(0, Math.floor((now - k.at) / 1000));
  const phone = c.phones[k.peer.orderId];
  const round = 'flex h-[72px] w-[72px] items-center justify-center rounded-full';
  const text = k.phase === 'ring' ? (k.out ? 'Jiringlayapti…' : 'Sizga qo‘ng‘iroq qilyapti') : k.phase === 'connect' ? 'Ulanmoqda…' : k.phase === 'talk' ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : k.note;
  return (
    <div role="dialog" aria-label="Qo‘ng‘iroq" className="absolute inset-0 z-[990] flex flex-col items-center justify-between bg-navy px-6 pb-14 pt-20 text-white">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="flex h-28 w-28 items-center justify-center rounded-full bg-navy-3"><Icon name="user" size={56} /></span>
        <b className="text-[26px] leading-tight">{k.peer.name}</b>
        <span className="text-lg tabular-nums text-[#C9D6F2]" role="status">{text}</span>
        {demo && k.phase === 'talk' && <span className="text-sm text-[#C9D6F2]">Sinov sahifasida ovoz o‘tmaydi</span>}
      </div>
      {k.phase === 'over' ? (phone ? <a href={`tel:${phone}`} className="flex h-14 items-center gap-2 rounded-full bg-white px-6 text-lg font-extrabold text-navy"><Icon name="phone" />{showPhone(phone)}</a> : <span />) : (
        <div className="flex items-start justify-center gap-10 text-center text-sm font-bold">
          {k.phase === 'ring' && !k.out && <span className="flex flex-col items-center gap-2"><button aria-label="Javob berish" onClick={c.accept} className={`${round} animate-pulse bg-[#16A34A]`}><Icon name="phone" size={32} /></button>Javob berish</span>}
          {k.phase === 'talk' && <span className="flex flex-col items-center gap-2"><button aria-pressed={c.muted} aria-label="Ovozimni o‘chirish" onClick={c.toggleMute} className={`${round} ${c.muted ? 'bg-white text-navy' : 'bg-navy-3'}`}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />{c.muted && <path d="M4 4l16 16" />}</svg></button>{c.muted ? 'Ovozim o‘chiq' : 'Ovozim yoniq'}</span>}
          <span className="flex flex-col items-center gap-2"><button aria-label={k.phase === 'ring' && !k.out ? 'Rad etish' : 'Tugatish'} onClick={c.hang} className={`${round} bg-red-600`}><span className="rotate-[135deg]"><Icon name="phone" size={32} /></span></button>{k.phase === 'ring' && !k.out ? 'Rad etish' : 'Tugatish'}</span>
        </div>
      )}
    </div>
  );
}
