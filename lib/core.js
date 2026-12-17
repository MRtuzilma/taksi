/* URGANCHGA: buyurtma mantig'i. Serverda ham, sinov sahifasida ham shu fayl ishlaydi. */
(function (g) {
  'use strict';
  class Xato extends Error {}
  const MIN = 60e3;
  const CAR = { yengil: { nomi: 'Yengil mashina', seats: 4 }, damas: { nomi: 'Damas', seats: 6 } };
  const ACTIVE = ['taken', 'arrived', 'onboard'];
  const OPEN = ['scheduled', 'search', ...ACTIVE];
  const txt = (s, n = 60) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const num = (v, a, b, name) => { const n = Number(v); if (v === '' || v == null || !Number.isFinite(n) || n < a || n > b) throw new Xato(`${name}: ${a} dan ${b} gacha son kiriting`); return n; };
  const dist = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const okLoc = (l) => l && Number.isFinite(+l.lat) && Number.isFinite(+l.lng) && +l.lat > 40 && +l.lat < 43 && +l.lng > 58.5 && +l.lng < 63 ? { lat: +(+l.lat).toFixed(5), lng: +(+l.lng).toFixed(5) } : null;
  const phone = (p) => { let d = String(p ?? '').replace(/\D/g, ''); if (d.length === 9) d = '998' + d; if (!/^998\d{9}$/.test(d)) throw new Xato("Telefon raqamini to'liq yozing: +998 90 123 45 67"); return d; };
  const rnd = (n) => { const a = new Uint32Array(1); let s = ''; while (s.length < n) { g.crypto.getRandomValues(a); s += a[0] % 10; } return s; };

  function fresh(data) {
    return {
      v: 1, seq: 1, users: {}, orders: {}, ledger: [],
      places: JSON.parse(JSON.stringify(data.places)), dest: data.dest,
      settings: { yengil: { base: 2000, perKm: 500, min: 5000 }, damas: { base: 1000, perKm: 350, min: 4000 }, round: 1000, commission: 0, offerSec: 20, searchMin: 20 },
    };
  }

  class Core {
    constructor(state, { now = Date.now, emit = () => {}, save = () => {}, sendCode = null, testMode = false } = {}) {
      Object.assign(this, { s: state, now, emit, save, sendCode, testMode });
      this.codes = new Map(); this.sms = new Map(); this.cancels = new Map();
    }
    id(p) { return p + (this.s.seq++).toString(36); }
    user(id) { const u = this.s.users[id]; if (!u) throw new Xato('Qaytadan kiring'); return u; }
    changed(...ids) { this.save(); this.emit([...new Set([...ids.filter(Boolean), 'admin'])]); }
    place(d, m) { const p = Object.hasOwn(this.s.places, d) && this.s.places[d]; if (!p) throw new Xato('Tumanni tanlang'); if (m === '*') return { km: p.km, lat: p.lat, lng: p.lng }; const x = p.mahallas.find((y) => y.n === m); if (!x) throw new Xato('Mahallani tanlang'); return { km: x.km || p.km, lat: x.lat || p.lat, lng: x.lng || p.lng }; }
    price(type, km) { const t = this.s.settings[type], r = this.s.settings.round; return Math.ceil(Math.max(t.min, t.base + km * t.perKm) / r) * r; }
    orders(f) { return Object.values(this.s.orders).filter(f); }
    active(did) { return this.orders((o) => o.did === did && ACTIVE.includes(o.status)); }
    busy(u) { return new Set([...(u.own || []), ...this.active(u.id).flatMap((o) => o.seats)]); }
    free(u) { return CAR[u.car.type].seats - this.busy(u).size; }
    covers(u, d, m) { return (u.areas?.[d] || []).includes(m); }

    /* ---------- kirish ---------- */
    async code({ phone: p, role, name }, ip = '') {
      const ph = phone(p); if (!['p', 'd'].includes(role)) throw new Xato("Yo'lovchi yoki haydovchini tanlang");
      const nm = txt(name, 40); if (nm.length < 2) throw new Xato('Ismingizni yozing');
      const t = this.now();
      for (const [k, max] of [[ph, 4], ['ip' + ip, 20]]) {
        const l = (this.sms.get(k) || []).filter((x) => t - x < 60 * MIN);
        if (k === ph && l.length && t - l.at(-1) < MIN) throw new Xato(`Yangi kodni ${Math.ceil((MIN - t + l.at(-1)) / 1000)} soniyadan keyin so'rang`);
        if (l.length >= max) throw new Xato("Juda ko'p kod so'raldi. Bir soatdan keyin urinib ko'ring");
        this.sms.set(k, l);
      }
      const c = rnd(5);
      if (!this.testMode) { if (!this.sendCode) throw new Xato('SMS xizmati hali ulanmagan'); await this.sendCode(ph, `URGANCHGA ilovasiga kirish uchun tasdiqlash kodi: ${c}. Kodni hech kimga bermang.`); }
      this.sms.get(ph).push(t); this.sms.get('ip' + ip).push(t);
      this.codes.set(role + ph, { c, name: nm, until: t + 3 * MIN, tries: 0 });
      return { phone: ph, test: this.testMode ? c : undefined };
    }
    login({ phone: p, role, code }) {
      const ph = phone(p), k = role + ph, r = this.codes.get(k);
      if (!r || r.until < this.now()) throw new Xato("Kod muddati tugadi. Yangi kod so'rang");
      if (++r.tries > 5) { this.codes.delete(k); throw new Xato("Ko'p xato qilindi. Yangi kod so'rang"); }
      if (String(code) !== r.c) throw new Xato("Kod noto'g'ri");
      this.codes.delete(k);
      let u = Object.values(this.s.users).find((x) => x.role === role && x.phone === ph);
      if (!u) {
        u = { id: this.id(role), role, phone: ph, name: r.name, created: this.now() };
        if (role === 'd') Object.assign(u, { status: 'new', balance: 0, areas: {}, own: [], rs: 0, rn: 0, bad: 0 });
        this.s.users[u.id] = u;
      } else u.name = r.name;
      this.changed(u.id); return u;
    }

    /* ---------- yo'lovchi ---------- */
    p_order(u, b) {
      if (this.orders((o) => o.pid === u.id && OPEN.includes(o.status)).length) throw new Xato('Sizda ochiq buyurtma bor');
      const c = (this.cancels.get(u.id) || []).filter((t) => this.now() - t < 60 * MIN); this.cancels.set(u.id, c);
      if (c.length >= 5) throw new Xato("Ko'p buyurtma bekor qilindi. Bir soatdan keyin urinib ko'ring");
      const type = Object.hasOwn(CAR, b.type) ? b.type : 'yengil', pl = this.place(b.district, b.m);
      const seats = [...new Set((Array.isArray(b.seats) ? b.seats : []).map(Number))].filter((x) => Number.isInteger(x) && x >= 1 && x <= CAR[type].seats).sort((x, y) => x - y);
      if (!seats.length) throw new Xato("Kamida bitta o'rin tanlang");
      let at = null; if (b.at) { at = Number(b.at); if (!(at > this.now() + 10 * MIN && at < this.now() + 7 * 24 * 60 * MIN)) throw new Xato('Vaqtni 10 daqiqadan 7 kungacha oraliqda tanlang'); }
      const want = b.want && this.s.users[b.want]?.role === 'd' ? b.want : null;
      const o = { id: this.id('o'), pid: u.id, did: null, type, district: b.district, m: b.m, seats, km: pl.km, price: this.price(type, pl.km) * seats.length, note: txt(b.note, 120), at, want, loc: okLoc(b.loc), status: at && at > this.now() + 40 * MIN ? 'scheduled' : 'search', offer: null, skip: {}, created: this.now(), since: this.now() };
      this.s.orders[o.id] = o; u.last = { district: o.district, m: o.m, type };
      this.dispatch(o); this.changed(u.id, ...this.watchers(o)); return { id: o.id };
    }
    p_cancel(u) {
      const o = this.orders((x) => x.pid === u.id && ['scheduled', 'search', 'taken', 'arrived'].includes(x.status))[0]; if (!o) throw new Xato('Bekor qilinadigan buyurtma topilmadi');
      const w = [o.did, o.offer?.did]; o.status = 'cancelled'; o.by = 'p'; o.offer = null; o.end = this.now();
      this.cancels.set(u.id, [...(this.cancels.get(u.id) || []), this.now()]);
      this.changed(u.id, ...w, ...this.watchers(o));
    }
    p_rate(u, { id, stars }) {
      const o = Object.hasOwn(this.s.orders, id) && this.s.orders[id]; if (!o || o.pid !== u.id || o.status !== 'done' || o.stars != null) throw new Xato('Bu safar baholangan');
      const n = stars ? num(stars, 1, 5, 'Baho') : 0; o.stars = n; if (n) { const d = this.s.users[o.did]; d.rs += n; d.rn++; } this.changed(u.id, o.did);
    }
    p_loc(u, b) { const o = this.orders((x) => x.pid === u.id && OPEN.includes(x.status))[0], l = okLoc(b); if (o && l) { o.loc = l; this.changed(u.id, o.did); } }

    /* ---------- haydovchi ---------- */
    d_car(u, b) {
      if (!Object.hasOwn(CAR, b.type)) throw new Xato('Mashina turini tanlang');
      const car = { type: b.type, model: txt(b.model, 24), color: txt(b.color, 20), plate: txt(b.plate, 12).toUpperCase() }, lic = txt(b.lic, 30);
      if (!car.model || !car.color) throw new Xato('Mashina rusumi va rangini yozing'); if (car.plate.replace(/\W/g, '').length < 7) throw new Xato("Davlat raqamini to'liq yozing"); if (lic.length < 4) throw new Xato('Litsenziya raqamini yozing');
      if (this.active(u.id).length) throw new Xato('Avval safarni tugating');
      Object.assign(u, { car, lic, status: 'pending', online: false, own: [] }); this.changed(u.id);
    }
    d_areas(u, { areas }) {
      const a = {}; for (const [d, l] of Object.entries(areas || {})) { if (!Object.hasOwn(this.s.places, d) || !Array.isArray(l)) continue; const ok = ['*', ...this.s.places[d].mahallas.map((x) => x.n)].filter((m) => l.includes(m)); if (ok.length) a[d] = ok; }
      if (!Object.keys(a).length) throw new Xato('Kamida bitta joyni belgilang'); u.areas = a; this.changed(u.id); this.scan();
    }
    d_online(u, { on }) {
      if (on) { if (u.status !== 'ok') throw new Xato('Admin hali tasdiqlamagan'); if (!Object.keys(u.areas).length) throw new Xato('Avval mahallalarni belgilang'); }
      u.online = !!on; u.seen = this.now(); if (!on) this.orders((o) => o.offer?.did === u.id).forEach((o) => this.pass(o)); this.changed(u.id); this.scan();
    }
    d_dep(u, { at }) { u.dep = at ? num(at, this.now() - MIN, this.now() + 24 * 60 * MIN, 'Vaqt') : null; this.changed(u.id, ...this.searching()); }
    d_seat(u, { n }) {
      n = Number(n); if (!u.car || !(n >= 1 && n <= CAR[u.car.type].seats)) return; if (this.active(u.id).some((o) => o.seats.includes(n))) throw new Xato("Bu o'rin ilovadagi yo'lovchida");
      u.own = u.own.includes(n) ? u.own.filter((x) => x !== n) : [...u.own, n]; this.changed(u.id); this.scan();
    }
    d_loc(u, b) { u.seen = this.now(); const l = okLoc(b); if (!l) return; if (u.loc && dist(u.loc, l) > 0.01) u.h = Math.round(Math.atan2(l.lng - u.loc.lng, (l.lat - u.loc.lat) * 1.34) * 180 / Math.PI); u.loc = l; this.emit([u.id, ...this.active(u.id).map((o) => o.pid), 'admin']); }
    d_accept(u, { id }) {
      const o = Object.hasOwn(this.s.orders, id) && this.s.orders[id]; if (!o || o.status !== 'search' || o.offer?.did !== u.id) throw new Xato("Buyurtma boshqa haydovchiga o'tdi");
      const busy = this.busy(u), all = Array.from({ length: CAR[u.car.type].seats }, (_, i) => i + 1).filter((n) => !busy.has(n)); if (all.length < o.seats.length) { this.pass(o); throw new Xato("Bo'sh o'rin yetmaydi"); }
      const keep = o.seats.filter((n) => all.includes(n)), rest = all.filter((n) => !keep.includes(n)); o.moved = keep.length < o.seats.length; o.seats = [...keep, ...rest.slice(0, o.seats.length - keep.length)].sort((a, b) => a - b);
      Object.assign(o, { did: u.id, status: 'taken', offer: null, t_taken: this.now(), fee: this.s.settings.commission }); this.changed(u.id, o.pid, ...this.watchers(o));
    }
    d_decline(u, { id }) { const o = Object.hasOwn(this.s.orders, id) && this.s.orders[id]; if (o?.offer?.did === u.id) { this.pass(o); this.changed(u.id, o.pid); } }
    d_step(u, { id }) {
      const o = Object.hasOwn(this.s.orders, id) && this.s.orders[id], next = { taken: 'arrived', arrived: 'onboard', onboard: 'done' }; if (!o || o.did !== u.id || !next[o.status]) throw new Xato('Buyurtma topilmadi');
      o.status = next[o.status]; o['t_' + o.status] = this.now();
      if (o.status === 'done') { o.end = this.now(); o.feeSum = Math.round(o.price * (o.fee || 0) / 100); if (o.feeSum) this.money(u, -o.feeSum, 'Komissiya ' + o.id); }
      this.changed(u.id, o.pid); if (o.status === 'done') this.scan();
    }
    d_cancel(u, { id }) {
      const o = Object.hasOwn(this.s.orders, id) && this.s.orders[id]; if (!o || o.did !== u.id || !['taken', 'arrived'].includes(o.status)) throw new Xato("Yo'lovchi mashinada, bekor qilib bo'lmaydi");
      u.bad++; Object.assign(o, { did: null, status: 'search', since: this.now(), moved: false, want: null }); o.skip[u.id] = this.now() + 30 * MIN; this.dispatch(o); this.changed(u.id, o.pid);
    }
    money(u, sum, why) { u.balance += sum; this.s.ledger.push({ t: this.now(), did: u.id, sum, why, left: u.balance }); if (this.s.ledger.length > 20000) this.s.ledger.splice(0, 5000); }

    /* ---------- haydovchi topish ---------- */
    searching() { return this.orders((o) => o.status === 'search').map((o) => o.pid); }
    watchers(o) { return Object.values(this.s.users).filter((u) => u.role === 'd' && u.online && this.covers(u, o.district, o.m)).map((u) => u.id); }
    ready(u) { return u.role === 'd' && u.status === 'ok' && u.online && this.now() - (u.seen || 0) < 2 * MIN; }
    from(o) { return o.loc || this.place(o.district, o.m); }
    near(u, o) { return u.loc ? dist(u.loc, this.from(o)) * 1.3 : null; }
    dispatch(o) {
      if (o.status !== 'search' || o.offer) return;
      const t = this.now(), taken = new Set(this.orders((x) => x.offer).map((x) => x.offer.did)), fee = o.price * this.s.settings.commission / 100;
      const l = Object.values(this.s.users).filter((u) => this.ready(u) && u.car.type === o.type && (!o.want || o.want === u.id) && this.covers(u, o.district, o.m) && !taken.has(u.id) && !(o.skip[u.id] > t) && !this.active(u.id).some((x) => x.status === 'onboard') && this.free(u) >= o.seats.length && (!fee || u.balance >= fee)).sort((a, b) => (this.near(a, o) ?? 1e3) - (this.near(b, o) ?? 1e3));
      if (l[0]) { o.offer = { did: l[0].id, until: t + this.s.settings.offerSec * 1000 }; return l[0].id; }
      if (o.want && !this.ready(this.s.users[o.want] || {})) o.want = null;
    }
    pass(o) { o.skip[o.offer.did] = this.now() + 90e3; if (o.want) o.want = null; o.offer = null; this.dispatch(o); if (o.offer) this.emit([o.offer.did]); }
    scan() { const c = []; for (const o of this.orders((x) => x.status === 'search' && !x.offer).sort((a, b) => a.created - b.created)) { const d = this.dispatch(o); if (d) c.push(d, o.pid); } if (c.length) this.changed(...c); }
    tick() {
      const t = this.now(), c = [];
      for (const o of this.orders((x) => x.status === 'scheduled' || x.status === 'search')) {
        if (o.status === 'scheduled') { if (o.at - t < 40 * MIN) { o.status = 'search'; o.since = t; c.push(o.pid); } else continue; }
        if (o.offer && o.offer.until <= t) { c.push(o.offer.did, o.pid); this.pass(o); }
        if (!o.offer && t - o.since > this.s.settings.searchMin * MIN && !(o.at > t)) { Object.assign(o, { status: 'cancelled', by: 'x', end: t }); c.push(o.pid, ...this.watchers(o)); }
      }
      if (c.length) this.changed(...c); this.scan();
    }

    /* ---------- admin ---------- */
    a_driver(_, { id, status }) { const u = this.user(id); if (u.role !== 'd' || !['ok', 'blocked', 'pending'].includes(status) || !u.car) throw new Xato("Haydovchi ma'lumoti to'liq emas"); u.status = status; if (status !== 'ok') { u.online = false; this.orders((o) => o.offer?.did === u.id).forEach((o) => this.pass(o)); } this.changed(u.id); }
    a_money(_, { id, sum }) { const u = this.user(id); if (u.role !== 'd') throw new Xato('Haydovchi topilmadi'); const n = Math.round(num(sum, -5e6, 5e6, 'Summa')); if (!n) throw new Xato('Summani yozing'); this.money(u, n, n > 0 ? "Admin to'ldirdi" : 'Admin ayirdi'); this.changed(u.id); this.scan(); }
    a_settings(_, b) {
      const s = { ...this.s.settings }; for (const k of Object.keys(CAR)) s[k] = { base: num(b[k]?.base, 0, 1e6, "Boshlang'ich narx"), perKm: num(b[k]?.perKm, 0, 1e5, '1 km narxi'), min: num(b[k]?.min, 0, 1e6, 'Eng kam narx') };
      s.commission = num(b.commission, 0, 50, 'Komissiya'); s.offerSec = num(b.offerSec, 10, 120, 'Qabul qilish vaqti'); this.s.settings = s; this.changed();
    }
    a_place(_, { d, m, km, del, add }) {
      const p = Object.hasOwn(this.s.places, d) && this.s.places[d]; if (!p) throw new Xato('Tuman topilmadi');
      if (add) { const n = txt(m, 40); if (n.length < 2) throw new Xato('Mahalla nomini yozing'); if (p.mahallas.some((x) => x.n.toLowerCase() === n.toLowerCase())) throw new Xato('Bu mahalla bor'); p.mahallas.push({ n }); p.mahallas.sort((a, b) => a.n.localeCompare(b.n)); }
      else if (del) p.mahallas = p.mahallas.filter((x) => x.n !== m);
      else { const k = km === '' || km == null ? null : num(km, 1, 300, 'Masofa'); if (m === '*') { if (!k) throw new Xato('Masofani yozing'); p.km = k; } else { const x = p.mahallas.find((y) => y.n === m); if (x) { if (k) x.km = k; else delete x.km; } } }
      this.changed();
    }

    /* ---------- ko'rinishlar ---------- */
    boot() { return { places: this.s.places, dest: this.s.dest, settings: this.s.settings, cars: CAR, test: this.testMode }; }
    dcard(u, o, full) { return u && { id: u.id, name: u.name, car: u.car, stars: u.rn ? +(u.rs / u.rn).toFixed(1) : null, free: this.free(u), busy: [...this.busy(u)], dep: u.dep > this.now() - 5 * MIN ? u.dep : null, loc: full ? u.loc : undefined, h: full ? u.h : undefined, phone: full ? u.phone : undefined, km: o ? +(this.near(u, o) ?? -1).toFixed(1) : undefined }; }
    view(id) {
      if (id === 'admin') return this.adminView();
      const u = this.s.users[id]; if (!u) return null; const now = this.now();
      if (u.role === 'p') {
        const mine = this.orders((o) => o.pid === id), o = mine.find((x) => OPEN.includes(x.status)), done = mine.filter((x) => x.end).sort((a, b) => b.end - a.end);
        const line = (x) => ({ id: x.id, status: x.status, by: x.by, district: x.district, m: x.m, price: x.price, seats: x.seats, type: x.type, km: x.km, end: x.end, stars: x.stars, dname: this.s.users[x.did]?.name });
        return { now, me: { id, role: 'p', name: u.name, phone: u.phone, last: u.last }, order: o && { ...line(o), note: o.note, at: o.at, offered: !!o.offer, moved: o.moved, loc: this.from(o), exact: !!o.loc, driver: o.did ? this.dcard(this.s.users[o.did], o, true) : null }, rate: done[0]?.status === 'done' && done[0].stars == null && now - done[0].end < 24 * 60 * MIN ? line(done[0]) : null, fail: done[0]?.by === 'x' && now - done[0].end < 10 * MIN ? line(done[0]) : null, history: done.slice(0, 20).map(line) };
      }
      const ord = (o, full) => { const p = this.s.users[o.pid]; return { id: o.id, status: o.status, name: p.name, phone: full ? p.phone : undefined, district: o.district, m: o.m, seats: o.seats, price: o.price, note: o.note, at: o.at, km: o.km, loc: this.from(o), exact: !!o.loc, near: this.near(u, o) == null ? null : +this.near(u, o).toFixed(1) }; };
      const of = this.orders((o) => o.offer?.did === id)[0], wait = {}, day = new Date(now).setHours(0, 0, 0, 0);
      if (u.car) for (const o of this.orders((x) => x.status === 'search' && x.type === u.car.type && this.covers(u, x.district, x.m))) { const k = o.district + '|' + o.m, w = wait[k] ||= { d: o.district, m: o.m, n: 0, km: null }; w.n += o.seats.length; const z = this.near(u, o); if (z != null) w.km = Math.min(w.km ?? 1e9, +z.toFixed(1)); }
      const done = this.orders((o) => o.did === id && o.status === 'done');
      return { now, me: { id, role: 'd', name: u.name, phone: u.phone, status: u.status, car: u.car, lic: u.lic, areas: u.areas, online: !!u.online, balance: u.balance, own: u.own, loc: u.loc, h: u.h, dep: u.dep > now - 5 * MIN ? u.dep : null, stars: u.rn ? +(u.rs / u.rn).toFixed(1) : null }, offer: of ? { ...ord(of), until: of.offer.until } : null, orders: this.active(id).map((o) => ord(o, true)), busy: u.car ? [...this.busy(u)] : [], waiting: Object.values(wait).sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9)).slice(0, 12), today: { n: done.filter((o) => o.end >= day).length, sum: done.filter((o) => o.end >= day).reduce((a, o) => a + o.price, 0) }, history: done.sort((a, b) => b.end - a.end).slice(0, 20).map((o) => ({ ...ord(o), end: o.end, feeSum: o.feeSum })), ledger: this.s.ledger.filter((l) => l.did === id).slice(-10).reverse() };
    }
    /* yo'lovchining mahallasidan o'tadigan mashinalar */
    routes(u, { district, m, type, loc }) { const q = { ...this.place(district, m) }, l = okLoc(loc) || q; return Object.values(this.s.users).filter((d) => this.ready(d) && d.car.type === type && this.covers(d, district, m) && this.free(d) > 0 && !this.active(d.id).some((x) => x.status === 'onboard')).map((d) => ({ ...this.dcard(d), km: d.loc ? +(dist(d.loc, l) * 1.3).toFixed(1) : null })).sort((a, b) => (a.km ?? 1e3) - (b.km ?? 1e3)).slice(0, 8); }
    adminView() {
      const us = Object.values(this.s.users), now = this.now(), day = new Date(now).setHours(0, 0, 0, 0), os = Object.values(this.s.orders), done = os.filter((o) => o.status === 'done');
      const sum = (l, f) => l.reduce((a, o) => a + (f(o) || 0), 0), td = done.filter((o) => o.end >= day);
      return { now, settings: this.s.settings, places: this.s.places, test: this.testMode, stats: { today: td.length, todaySum: sum(td, (o) => o.price), todayFee: sum(td, (o) => o.feeSum), all: done.length, allFee: sum(done, (o) => o.feeSum), passengers: us.filter((u) => u.role === 'p').length, online: us.filter((u) => this.ready(u)).length, open: os.filter((o) => OPEN.includes(o.status)).length },
        drivers: us.filter((u) => u.role === 'd').sort((a, b) => (b.status === 'pending') - (a.status === 'pending') || b.created - a.created).map((u) => ({ id: u.id, name: u.name, phone: u.phone, status: u.status, car: u.car, lic: u.lic, balance: u.balance, online: this.ready(u), loc: u.loc, areas: u.areas, bad: u.bad, stars: u.rn ? +(u.rs / u.rn).toFixed(1) : null, trips: done.filter((o) => o.did === u.id).length })),
        orders: os.sort((a, b) => b.created - a.created).slice(0, 100).map((o) => ({ id: o.id, t: o.created, status: o.status, by: o.by, at: o.at, p: this.s.users[o.pid]?.name, pp: this.s.users[o.pid]?.phone, d: this.s.users[o.did]?.name, district: o.district, m: o.m, seats: o.seats.length, type: o.type, price: o.price, fee: o.feeSum })) };
    }
    act(id, name, body = {}) {
      const fn = this[name]; if (id === 'admin') { if (!/^a_/.test(name)) throw new Xato("Ruxsat yo'q"); return fn.call(this, null, body); }
      const u = this.user(id); if (u.status === 'blocked') throw new Xato('Hisobingiz bloklangan. Admin bilan bog\'laning');
      if (name === 'routes' && u.role === 'p') return this.routes(u, body);
      if (!new RegExp('^' + u.role + '_[a-z]+$').test(name) || typeof fn !== 'function') throw new Xato("Ruxsat yo'q");
      if (u.role === 'd') u.seen = this.now(); return fn.call(this, u, body);
    }
  }
  g.UCore = { Core, fresh, Xato, dist, CAR };
  if (typeof module !== 'undefined') module.exports = g.UCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
