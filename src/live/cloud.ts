// UMUMIY XOTIRA: SHAHARGA sinov sayti claude.ai sahifasi bo'lib ochilganda qurilmalarni bir-biriga ulaydi.
// db — saqlanadigan yozuvlar (buyurtma, sozlama, reys), room — hozir ochiq turgan qurilmalarga tez xabar (joylashuv, qo'ng'iroq).
import type { Connect, Handlers } from './transport';

interface Snap { id: string; data: () => Record<string, unknown> | undefined }
interface Change { type: 'added' | 'modified' | 'removed'; doc: Snap }
interface QSnap { docs: Snap[]; docChanges: () => Change[]; metadata: { fromCache: boolean } }
interface Doc { set: (d: Record<string, unknown>) => Promise<void>; delete: () => Promise<void> }
interface Db { collection: (p: string) => { doc: (id: string) => Doc; onSnapshot: (n: (s: QSnap) => void, e?: (e: { code: string }) => void) => () => void } }
export interface Room {
  emit: (topic: string, data: unknown) => Promise<void>;
  on: (topic: string, f: (m: { sameTab: boolean; data?: unknown }) => void, e?: () => void) => () => void;
  presence: (p: Record<string, unknown>) => Promise<void>;
  onPeers: (f: (c: { peers: readonly { sameTab: boolean; presence: Record<string, unknown> }[] }) => void, e?: () => void) => () => void;
}
interface ClaudeApi { use: (n: string) => Promise<unknown> }
const api = () => (window as unknown as { claude?: ClaudeApi }).claude;
export const hasCloud = () => !!api();
export const useRoom = async (): Promise<Room | null> => { try { return ((await api()?.use('room')) as Room) ?? null; } catch { return null; } };

const COL = 'live';
const enc = (p: string) => p.replace(/\//g, '~');
const dec = (id: string) => id.replace(/~/g, '/');
const FAST = 10_000; // joylashuv xotiraga shundan tez-tez yozilmaydi: orada room orqali boradi
const DAY = 24 * 3600_000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** onFail: yozuv saqlanmasa (masalan, sahifa faqat ko'rish uchun ulashilgan) */
export function cloudConnect(onFail: (code: string) => void): Connect {
  return (h: Handlers) => {
    let closed = false, off: (() => void)[] = [];
    let db: Db | null = null, room: Room | null = null;
    const queue = new Map<string, { body: string; busy: boolean; next: boolean; at: number; timer?: ReturnType<typeof setTimeout> }>();
    const newest = new Map<string, number>(); // joylashuvning eng yangi vaqti: eskisi orqaga qaytarmasin

    async function flush(path: string) {
      const q = queue.get(path);
      if (!q || q.busy || !q.next || !db) return;
      q.busy = true;
      while (q.next && !closed) {
        q.next = false;
        const body = q.body, ref = db.collection(COL).doc(enc(path));
        for (let k = 0; ; k++) {
          try { await (body ? ref.set({ b: body, t: Date.now() }) : ref.delete()); break; } catch (e) {
            const code = (e as { code?: string })?.code ?? 'unavailable';
            if (q.next) break; // yangirog'i bor
            if ((code === 'unavailable' || code === 'resource_exhausted') && k < 5) { await wait(800 * (k + 1) + Math.random() * 700); continue; }
            onFail(code); break;
          }
        }
        q.at = Date.now();
      }
      q.busy = false;
    }
    function save(path: string, body: string, slow: boolean) {
      const q = queue.get(path) ?? { body: '', busy: false, next: false, at: 0 };
      queue.set(path, q);
      if (q.body === body && !q.next && q.at) return;
      q.body = body; q.next = true;
      clearTimeout(q.timer);
      const left = slow && body ? q.at + (room ? FAST : 4000) - Date.now() : 0;
      if (left > 0) q.timer = setTimeout(() => flush(path), left); else flush(path);
    }
    /** Joylashuv eskirgan bo'lsa false */
    function fresh(path: string, body: string) {
      if (!path.startsWith('drv/') || !body) return true;
      try { const t = (JSON.parse(body) as { ts: number }).ts; if (t < (newest.get(path) ?? 0)) return false; newest.set(path, t); } catch { return false; }
      return true;
    }
    function tidy(docs: Snap[]) {
      for (const d of docs) {
        const path = dec(d.id), kind = path.split('/')[0], x = d.data() as { b?: string; t?: number } | undefined;
        let old = false;
        if (['ord', 'ofr', 'asg', 'dec', 'msg', 'tel', 'loc', 'drv', 'mtr'].includes(kind)) old = Date.now() - (x?.t ?? 0) > DAY;
        if (kind === 'pln' || kind === 'ask' || kind === 'wnt') { try { old = (JSON.parse(x?.b ?? '') as { at: number }).at < Date.now() - DAY; } catch { old = true; } }
        if (kind === 'dmd') old = Date.now() - (x?.t ?? 0) > 64 * DAY;
        if (kind === 'lst') old = Date.now() - (x?.t ?? 0) > 7 * DAY;
        if (kind === 'bok') old = !docs.some((p) => p.id === 'pln~' + path.split('/')[1]) && Date.now() - (x?.t ?? 0) > DAY;
        if (old) save(path, '', false);
      }
    }

    let sure = false;
    const late = setTimeout(() => !sure && h.onStatus('uzildi'), 10_000);
    off.push(() => clearTimeout(late));
    (async () => {
      let d: Db | null = null;
      try { [d, room] = await Promise.all([api()?.use('db') as Promise<Db | null>, useRoom()]); } catch { /* */ }
      if (closed) return;
      if (!d) { h.onStatus('uzildi'); onFail('no_db'); return; }
      db = d;
      h.onOpen();
      off.push(d.collection(COL).onSnapshot((s) => {
        for (const c of s.docChanges()) {
          const path = dec(c.doc.id), q = queue.get(path);
          const body = c.type === 'removed' ? '' : String((c.doc.data() as { b?: string } | undefined)?.b ?? '');
          if (q && (q.next || q.busy) && q.body !== body) continue; // o'zimning yangiroq yozuvim yo'lda
          if (fresh(path, body)) h.onMessage(path, body, true);
        }
        if (!s.metadata.fromCache && !sure) { sure = true; h.onStatus('ulandi'); tidy(s.docs); }
      }, (e) => { h.onStatus('uzildi'); onFail(e.code); }));
      if (room) for (const topic of ['live', 'sig']) off.push(room.on(topic, (m) => {
        const x = m.data as { p?: unknown; b?: unknown } | undefined;
        if (m.sameTab || typeof x?.p !== 'string' || typeof x.b !== 'string') return;
        if (topic === 'live' ? !/^(drv|loc)\//.test(x.p) : !x.p.startsWith('sig/')) return;
        if (fresh(x.p, x.b)) h.onMessage(x.p, x.b, false);
      }, () => { room = null; }));
      queue.forEach((_, p) => flush(p));
    })();

    return {
      publish: (path, body, live, once) => {
        if (once) { room?.emit('sig', { p: path, b: body }).catch(() => {}); return; }
        const fast = live || path.startsWith('loc/');
        fresh(path, body);
        if (fast && body) room?.emit('live', { p: path, b: body }).catch(() => {});
        // Haydovchi ishdan chiqsa yoki bo'sh joyi o'zgarsa — darhol saqlanadi, faqat joyi o'zgarsa — kamroq
        save(path, body, !!fast);
      },
      close: () => { closed = true; off.forEach((f) => f()); off = []; queue.forEach((q) => clearTimeout(q.timer)); },
    };
  };
}
