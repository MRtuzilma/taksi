/* Yo'lovchi va haydovchi ekranlari */
(function (g) {
  'use strict';
  const { ic, car, face, star, OR, LN, D } = g.UArt;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const som = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + "\u00a0so'm";
  const tel = (p) => '+' + p.replace(/^(\d{3})(\d\d)(\d{3})(\d\d)(\d\d)$/, '$1 $2 $3 $4 $5');
  const km = (k) => k == null || k < 0 ? '' : (k < 1 ? Math.max(50, Math.round(k * 20) * 50) + ' m' : String(k < 10 ? k.toFixed(1) : Math.round(k)).replace('.', ',') + ' km');
  const z2 = (n) => String(n).padStart(2, '0');
  const when = (t) => { const d = new Date(t), n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()), k = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - a) / 864e5 + .5), h = z2(d.getHours()) + ':' + z2(d.getMinutes()); return (k === 0 ? 'bugun ' : k === 1 ? 'ertaga ' : k === -1 ? 'kecha ' : z2(d.getDate()) + '.' + z2(d.getMonth() + 1) + ' ') + h; };
  const joy = (d, m) => m === '*' ? `${d}, tuman markazi` : `${d}, ${m}`;
  const ST = { scheduled: 'Rejalashtirilgan', search: 'Taksi qidirilmoqda', taken: 'Taksi kelyapti', arrived: 'Taksi yetib keldi', onboard: "Yo'ldasiz", done: 'Tugagan', cancelled: 'Bekor qilingan' };
  const sc = (x) => String(x).toLowerCase().replace(/[‘’ʻʼ`']/g, '');

  class App {
    constructor(root, client, { role = null, map = g.UMap } = {}) {
      this.r = root; this.c = client; this.role = role; this.ui = { q: '', phone: '', name: '' }; this.v = null; this.MapC = map; this.off = 0;
      root.classList.add('app'); root.innerHTML = '<div class="load">Yuklanmoqda…</div>';
      root.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && root.contains(b) && !b.disabled) { e.preventDefault(); this.run(b.dataset.a, b.dataset.v); } });
      root.addEventListener('input', (e) => { const k = e.target.dataset?.i; if (!k) return; this.ui[k] = e.target.value; if (k === 'q') this.render(); if (k === 'code' && e.target.value.replace(/\D/g, '').length === 5) this.run('login'); });
      root.addEventListener('submit', (e) => { e.preventDefault(); const a = e.target.dataset.a; if (a) this.run(a); });
      this.tm = setInterval(() => this.clock(), 500);
      this.go();
    }
    async go() {
      try { this.boot = await this.c.boot(); } catch { setTimeout(() => this.go(), 3000); this.r.innerHTML = `<div class="load">${ic('off', 40)}<b>Internet yo'q</b>Ulanish kutilmoqda…</div>`; return; }
      this.map = new this.MapC(this.boot.tiles);
      if (this.role) await this.enter(); this.render();
    }
    async enter() { this.stop?.(); const v = await this.c.view(this.role); if (!v) { this.v = null; return; } this.stop = this.c.listen(this.role, (x) => this.take(x), (on) => { if (this.on !== on) { this.on = on; this.render(); } }); this.on = true; this.take(v); }
    take(v) {
      if (!v) return; const o = this.v; this.v = v; this.off = v.now - Date.now();
      if (v.offer && v.offer.id !== o?.offer?.id) this.ring(); if (v.order && o?.order && v.order.status !== o.order.status && ['taken', 'arrived'].includes(v.order.status)) this.ring();
      if (v.me.role === 'd') this.gps(v.me.online); this.render(); this.line();
    }
    async run(a, v) { if (this.lock) return; try { this.lock = true; await this['do_' + a]?.(v); } catch (e) { this.toast(e.message || "Xato. Qayta urinib ko'ring"); if (e.code === 401) { this.v = null; this.ui.scr = null; } } finally { this.lock = false; this.render(); } }
    api(n, b) { return this.c.call(this.role, n, b); }
    toast(t) { this.msg = t; clearTimeout(this.mt); this.mt = setTimeout(() => { this.msg = null; this.render(); }, 4500); }
    ring() { try { navigator.vibrate?.([300, 120, 300]); const A = (this.ac ||= new (g.AudioContext || g.webkitAudioContext)()); if (A.state !== 'running') return; [0, .25, .5].forEach((t, i) => { const o = A.createOscillator(), q = A.createGain(); o.frequency.value = [660, 880, 990][i]; q.gain.setValueAtTime(.2, A.currentTime + t); q.gain.exponentialRampToValueAtTime(.001, A.currentTime + t + .22); o.connect(q).connect(A.destination); o.start(A.currentTime + t); o.stop(A.currentTime + t + .23); }); } catch {} }
    clock() { this.r.querySelectorAll('[data-until]').forEach((e) => { const s = Math.max(0, Math.ceil((+e.dataset.until - Date.now() - this.off) / 1000)); e.textContent = e.dataset.f === 'm' ? Math.floor(s / 60) + ':' + z2(s % 60) : s; }); if (this.ui.scr === 'buyurtma' && this.role === 'p' && this.v && !this.v.order && Date.now() - (this.rt || 0) > 8000) this.near(); }
    async gps(on) {
      if (!on) { this.gw?.(); this.gw = null; clearInterval(this.hb); this.hb = null; this.wl?.release?.().catch(() => {}); this.wl = null; return; } if (this.hb) return;
      this.hb = setInterval(() => this.api('d_loc', {}).catch(() => {}), 25000); let last = 0;
      this.gw = this.c.watch?.((l) => { this.ge = null; if (Date.now() - last > 4000) { last = Date.now(); this.api('d_loc', l).catch(() => {}); } }, () => { this.ge = "GPS o'chiq. Telefon sozlamalarida joylashuvga ruxsat bering"; this.render(); });
      try { this.wl = await navigator.wakeLock?.request('screen'); } catch {}
    }
    async near() { this.rt = Date.now(); const u = this.ui; if (!u.d) return; try { const l = await this.api('routes', { district: u.d, m: u.m, type: u.type, loc: u.loc }); if (JSON.stringify(l) !== JSON.stringify(this.cars)) { this.cars = l; if (u.want && !l.some((x) => x.id === u.want)) u.want = null; this.render(); } } catch {} }
    async line() {
      const t = this.target(); if (!t?.car || !t.to) { this.ln = null; return; } const k = [t.car.lat, t.car.lng, t.to.lat, t.to.lng].map((x) => x.toFixed(3)).join(); if (this.lk === k) return; this.lk = k;
      const r = await this.c.route?.(t.car, t.to).catch(() => null); if (this.lk !== k) return; this.ln = r; this.render();
    }
    target() {
      const v = this.v; if (!v) return null;
      if (v.order?.driver) { const o = v.order, c = o.driver.loc && { ...o.driver.loc, h: o.driver.h, type: o.driver.car.type }; return { id: o.id + o.status, car: c, pin: o.status === 'onboard' ? null : o.loc, to: o.status === 'onboard' ? this.boot.dest : o.loc }; }
      if (!v.offer && v.orders?.length) { const o = v.orders.find((x) => x.status !== 'onboard') || v.orders[0], c = v.me.loc && { ...v.me.loc, h: v.me.h, type: v.me.car.type }; return { id: o.id + o.status, car: c, pin: o.status === 'onboard' ? null : o.loc, to: o.status === 'onboard' ? this.boot.dest : o.loc }; }
      if (v.offer) return { id: v.offer.id, car: v.me.loc && { ...v.me.loc, h: v.me.h, type: v.me.car.type }, pin: v.offer.loc, to: v.offer.loc };
      return null;
    }

    /* ---------- chizish ---------- */
    render() {
      if (!this.boot) return; let h = !this.role ? this.s_role() : !this.v ? this.s_login() : this.role === 'p' ? this.s_p() : this.s_d();
      if (this.v && this.on === false) h += `<div class="bar off">${ic('off', 24)}<span><b>Internet yo'q</b><br>Xarita telefoningizda saqlangan</span></div>`;
      if (this.ui.ask) h += `<div class="dim"><div class="dlg" role="dialog" aria-modal="true"><h2>${this.ui.ask.t}</h2><button class="btn" data-a="yes">${this.ui.ask.y}</button><button class="btn pale" data-a="no">Yo'q, qaytish</button></div></div>`;
      if (this.msg) h += `<div class="toast" role="alert">${esc(this.msg)}</div>`;
      if (h !== this.h) {
        const f = document.activeElement, id = this.r.contains(f) && f.id, sel = id && f.selectionStart, sc = [...this.r.querySelectorAll('[data-sc]')].map((e) => [e.dataset.sc, e.scrollTop, e.scrollLeft]);
        this.h = h; this.r.innerHTML = h; sc.forEach(([k, t, l]) => { const e = this.r.querySelector(`[data-sc="${k}"]`); if (e) { e.scrollTop = t; e.scrollLeft = l; } });
        if (id) { const e = this.r.querySelector('#' + CSS.escape(id)); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(sel, sel); } catch {} } } this.clock();
      }
      const m = this.r.querySelector('[data-map]');
      if (m) { if (this.map.el.parentNode !== m) m.append(this.map.el); const t = this.target(), p = this.role === 'p'; this.map.show(t ? { car: t.car, pin: t.pin, dest: this.boot.dest, fitDest: !t.pin, line: this.ln?.line || (t.car && t.to ? [[t.car.lat, t.car.lng], [t.to.lat, t.to.lng]] : []), rough: !this.ln?.line, key: t.id + !!t.car, top: p ? 130 : 60 } : { pin: this.v?.order?.loc, dest: this.boot.dest, fitDest: true, key: this.v?.order?.id }); }
    }
    head(t, sub, back = 'orqa', n) { return `<header class="hd">${back ? `<button type="button" class="rb" data-a="${back}" aria-label="Orqaga">${ic('back')}</button>` : ''}<div><small>${sub || ''}</small><h1>${t}</h1>${n ? `<i class="dots">${[1, 2, 3, 4].map((i) => `<b class="${i <= n ? 'on' : ''}"></b>`).join('')}</i>` : ''}</div></header>`; }

    s_role() {
      return `<section class="role"><div class="road" aria-hidden="true"></div><div class="rt"><h1>Urganchga</h1><p>Mahallangizni ayting, joyingizni tanlang. Taksi uyingizga keladi.</p></div><div class="rc">${car('yengil', (n) => n < 4 ? OR : '#fff')}</div>
<div class="rb2"><h2>Kim bo'lib kirasiz?</h2><div><button type="button" class="p" data-a="role" data-v="p">${ic('user', 42)}<b>Yo'lovchi</b>O'rin olaman</button><button type="button" class="d" data-a="role" data-v="d">${ic('car', 42)}<b>Haydovchi</b>Odam olaman</button></div></div></section>`;
    }
    async do_role(v) { this.role = v; this.c.roleSet?.(v); await this.enter(); }
    do_orqa() { const u = this.ui; if (!this.v) { if (u.sent) u.sent = null; else { this.role = null; this.c.roleSet?.(null); } return; } u.q = ''; if (u.scr === 'mahalla') u.scr = 'tuman'; else if (u.scr === 'buyurtma') u.scr = 'mahalla'; else u.scr = this.role === 'p' && u.d ? 'buyurtma' : null; }
    s_login() {
      const u = this.ui, p = this.role === 'p', b = (me, t) => `<p class="bub ${me ? 'me' : ''}">${t}</p>`;
      if (!u.sent) return `<section class="scr">${this.head("Ro'yxatdan o'tish", p ? "Yo'lovchi" : 'Haydovchi', 'orqa', 1)}<div class="strip" aria-hidden="true"><span style="left:12%">${car('yengil', (n) => n < 3 ? OR : '#fff')}</span></div><div class="chat">${b(0, `Salom! Ismingiz va telefon raqamingizni yozing. ${p ? "Haydovchi yetib kelganda shunga qo'ng'iroq qiladi." : "Yo'lovchi siz bilan shu orqali bog'lanadi."}`)}</div>
<form class="sheet" data-a="code" novalidate><label for="nm">Ismingiz</label><input id="nm" data-i="name" autocomplete="given-name" maxlength="40" value="${esc(u.name)}" placeholder="Masalan, Dilnoza"><label for="ph">Telefon raqam</label><input id="ph" data-i="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" value="${esc(u.phone)}" placeholder="+998 90 123 45 67"><button class="btn">SMS kod olish</button></form></section>`;
      return `<section class="scr">${this.head('Raqamni tasdiqlash', p ? "Yo'lovchi" : 'Haydovchi', 'orqa', 2)}<div class="strip" aria-hidden="true"><span style="left:42%">${car('yengil', (n) => n < 3 ? OR : '#fff')}</span></div><div class="chat">${b(1, tel(u.sent.phone))}${b(0, u.sent.test ? `Sinov rejimi: SMS yuborilmadi. Kodingiz <b>${esc(u.sent.test)}</b>` : "Rahmat! Shu raqamga 5 xonali kod yubordik. Kodni hech kimga aytmang.")}</div>
<form class="sheet" data-a="login" novalidate><label for="cd">SMS dagi kod</label><input id="cd" class="code" data-i="code" inputmode="numeric" autocomplete="one-time-code" maxlength="5" value="${esc(u.code || '')}" placeholder="•••••"><button class="btn">Tasdiqlash</button><button type="button" class="link" data-a="code">Kodni qayta yuborish</button></form></section>`;
    }
    async do_code() { const u = this.ui; u.sent = await this.c.code({ role: this.role, name: u.name, phone: u.phone }); u.code = ''; setTimeout(() => this.r.querySelector('#cd')?.focus(), 50); }
    async do_login() { const u = this.ui; await this.c.login({ role: this.role, phone: u.sent.phone, code: String(u.code || '').replace(/\D/g, '') }); this.ui = { q: '', phone: '', name: '' }; await this.enter(); }
    ask(t, y, f) { this.ui.ask = { t, y, f }; } async do_yes() { const a = this.ui.ask; this.ui.ask = null; await a.f(); } do_no() { this.ui.ask = null; }
    do_chiqish() { this.ask('Hisobdan chiqasizmi?', 'Ha, chiqaman', async () => { await this.c.logout(this.role); this.stop?.(); this.gps(false); this.v = null; this.role = null; this.c.roleSet?.(null); this.ui = { q: '', phone: '', name: '' }; }); }
    do_scr(v) { this.ui.scr = v; this.ui.q = ''; }

    /* ---------- yo'lovchi ---------- */
    s_p() {
      const v = this.v, u = this.ui; if (v.order) return this.s_order(v.order); if (v.rate) return this.s_rate(v.rate);
      if (!u.scr) { const l = v.me.last, p = l && this.boot.places[l.district]; u.type ||= l?.type || 'yengil'; u.seats ||= [2]; if (p && (l.m === '*' || p.mahallas.some((x) => x.n === l.m))) { u.d ||= l.district; u.m ||= l.m; u.scr = 'buyurtma'; } else u.scr = 'tuman'; }
      return this['s_' + u.scr]?.() || this.s_tuman();
    }
    s_tuman() { const P = this.boot.places, q = sc(this.ui.q); const l = Object.keys(P).filter((d) => sc(d).includes(q) || q.length > 2 && P[d].mahallas.some((m) => sc(m.n).includes(q)));
      return `<section class="scr">${this.head('Qaysi tumandasiz?', 'Xorazm viloyati', this.ui.d ? 'orqa' : 'chiqish', 3)}<div class="find">${ic('find')}<input id="q" data-i="q" value="${esc(this.ui.q)}" placeholder="Tuman yoki mahalla nomi" aria-label="Qidirish" autocomplete="off"></div><div class="list" data-sc="t">${l.map((d) => `<button type="button" class="row ${this.ui.d === d ? 'on' : ''}" data-a="tuman" data-v="${esc(d)}"><span><b>${esc(d)} tumani</b><small>Urganchgacha ${P[d].km} km</small></span>${ic('next')}</button>`).join('') || '<p class="empty">Bunday tuman topilmadi</p>'}</div></section>`; }
    do_tuman(d) { const u = this.ui; if (u.d !== d) u.m = null; u.d = d; u.scr = 'mahalla'; const q = u.q; u.q = this.boot.places[d].mahallas.some((m) => sc(m.n).includes(sc(q))) && !sc(d).includes(sc(q)) ? q : ''; }
    s_mahalla() { const u = this.ui, P = this.boot.places[u.d], q = sc(u.q), l = P.mahallas.filter((m) => sc(m.n).includes(q));
      return `<section class="scr">${this.head('Mahallangiz qaysi?', esc(u.d) + ' tumani', 'orqa', 4)}<div class="find">${ic('find')}<input id="q" data-i="q" value="${esc(u.q)}" placeholder="Mahalla nomini yozing" aria-label="Qidirish" autocomplete="off"></div><div class="list" data-sc="m"><button type="button" class="row ctr" data-a="mahalla" data-v="*"><i>${ic('city', 28)}</i><span><b>Tuman markazi</b><small>${esc(u.d)} markazidan</small></span>${u.m === '*' ? ic('ok', 24, 3) : ic('next')}</button>${l.map((m) => `<button type="button" class="row ${u.m === m.n ? 'on' : ''}" data-a="mahalla" data-v="${esc(m.n)}"><span><b>${esc(m.n)}</b></span>${u.m === m.n ? ic('ok', 24, 3) : ic('next')}</button>`).join('') || '<p class="empty">Topilmadi. Yaqin mahallani yoki tuman markazini tanlang</p>'}</div></section>`; }
    do_mahalla(m) { const u = this.ui; u.m = m; u.scr = 'buyurtma'; u.q = ''; u.want = null; this.cars = null; this.near(); }
    pr(t) { const u = this.ui, p = this.boot.places[u.d], k = u.m === '*' ? p.km : p.mahallas.find((x) => x.n === u.m)?.km || p.km, s = this.boot.settings[t], r = this.boot.settings.round; return { k, one: Math.ceil(Math.max(s.min, s.base + k * s.perKm) / r) * r }; }
    s_buyurtma() {
      const u = this.ui, { k, one } = this.pr(u.type), n = u.seats.length, all = this.boot.cars[u.type].seats, w = this.cars?.find((x) => x.id === u.want), bz = new Set(w?.busy || []), c0 = this.cars?.[0], f = this.v.fail;
      return `<section class="scr ord"><header class="hd"><button type="button" class="rb" data-a="orqa" aria-label="Mahallani o'zgartirish">${ic('back')}</button><button type="button" class="from" data-a="scr" data-v="tuman"><small>Qayerdan</small><b>${esc(joy(u.d, u.m))}</b></button><button type="button" class="rb" data-a="scr" data-v="tarix" aria-label="Safarlarim">${ic('list')}</button></header>
<div class="body" data-sc="b">${f ? `<p class="note">Hozircha bo'sh taksi topilmadi. Birozdan keyin qayta chaqiring yoki boshqa mashina turini tanlang.</p>` : ''}
<div class="seg">${['yengil', 'damas'].map((t) => `<button type="button" data-a="type" data-v="${t}" aria-pressed="${u.type === t}">${ic(t === 'damas' ? 'van' : 'car', 28)}<span><b>${t === 'damas' ? 'Damas' : 'Yengil'}</b>${som(this.pr(t).one)}</span></button>`).join('')}</div>
<div class="pick">${car(u.type, (x) => bz.has(x) ? D : u.seats.includes(x) ? OR : '#fff', (x) => ({ attr: bz.has(x) ? `disabled aria-label="${x}-o'rin band"` : `data-a="seat" data-v="${x}" aria-pressed="${u.seats.includes(x)}" aria-label="${x}-o'rin"`, cls: bz.has(x) ? 'bz' : u.seats.includes(x) ? 'on' : '', t: bz.has(x) ? 'band' : x }))}
<aside><div><small>Yo'l</small><b>${k} km</b></div><div><small>1 o'rin</small><b>${som(one).replace(/\u00a0so'm$/, '')}</b></div><div><small>Yaqin taksi</small><b>${w ? km(w.km) || "yo'lda" : c0 ? km(c0.km) || 'bor' : this.cars ? "yo'q" : '…'}</b></div><button type="button" data-a="all">Butun mashina</button></aside></div>
${u.type === 'damas' && this.cars?.length ? `<h2>Shu yo'nalishdagi Damaslar</h2><div class="cards">${[{ id: '' }, ...this.cars].map((x) => `<button type="button" class="row ${(u.want || '') === x.id ? 'on' : ''}" data-a="want" data-v="${esc(x.id)}"><span><b>${x.id ? esc(x.name) : 'Eng yaqini'}</b><small>${x.id ? `${x.dep ? 'Jo\'naydi: ' + when(x.dep) : 'Hozir yo\'lda'}${x.km != null ? ', ' + km(x.km) : ''}` : "O'zi topadi"}</small></span>${x.id ? `<em>${x.free} bo'sh</em>` : ''}</button>`).join('')}</div>` : ''}
<h2>Qachon?</h2><div class="chips"><button type="button" data-a="at" data-v="" aria-pressed="${!u.at}">Hozir</button><button type="button" data-a="at" data-v="1" aria-pressed="${!!u.at}">Vaqtni tanlash</button></div>${u.at ? `<input id="at" class="in" type="datetime-local" data-i="at" value="${esc(u.at)}" aria-label="Jo'nash vaqti">` : ''}
<button type="button" class="row loc ${u.loc ? 'on' : ''}" data-a="loc">${ic('aim')}<span><b>${u.loc ? 'Turgan joyingiz aniqlandi' : 'Turgan joyimni aniqlash'}</b><small>${u.loc ? 'Haydovchi aniq uyingizga keladi' : "Belgilamasangiz, haydovchi qo'ng'iroq qilib topadi"}</small></span>${u.loc ? ic('ok', 24, 3) : ''}</button>
<label for="nt">Haydovchiga izoh</label><input id="nt" class="in" data-i="note" maxlength="120" value="${esc(u.note || '')}" placeholder="Masalan, maktab yonida, yukim bor"></div>
<footer class="pay"><span>${n === all ? 'Butun mashina' : n + " ta o'rin"}, naqd<b>${som(one * n)}</b></span><button type="button" class="btn" data-a="order" ${n ? '' : 'disabled'}>Taksi chaqirish</button></footer></section>`;
    }
    do_type(t) { const u = this.ui; if (u.type === t) return; u.type = t; u.seats = u.seats.filter((x) => x <= this.boot.cars[t].seats); if (!u.seats.length) u.seats = [2]; u.want = null; this.cars = null; this.near(); }
    do_seat(x) { x = +x; const s = this.ui.seats; this.ui.seats = s.includes(x) ? s.filter((y) => y !== x) : [...s, x].sort(); }
    do_all() { const u = this.ui, n = this.boot.cars[u.type].seats, bz = this.cars?.find((x) => x.id === u.want)?.busy || []; u.seats = Array.from({ length: n }, (_, i) => i + 1).filter((x) => !bz.includes(x)); }
    do_want(id) { const u = this.ui; u.want = id || null; const bz = this.cars?.find((x) => x.id === id)?.busy || []; u.seats = u.seats.filter((x) => !bz.includes(x)); }
    do_at(v) { const d = new Date(Date.now() + 36e5); d.setMinutes(Math.ceil(d.getMinutes() / 10) * 10); this.ui.at = v ? this.ui.at || `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}T${z2(d.getHours())}:${z2(d.getMinutes())}` : ''; }
    async do_loc() { this.ui.loc = await this.c.locate(); this.near(); }
    async do_order() { const u = this.ui; await this.api('p_order', { type: u.type, district: u.d, m: u.m, seats: u.seats, at: u.at ? new Date(u.at).getTime() : null, note: u.note, loc: u.loc, want: u.want }); this.ui.at = ''; try { this.ac ||= new (g.AudioContext || g.webkitAudioContext)(); this.ac.resume(); } catch {} }
    s_order(o) {
      const d = o.driver, w = o.status === 'search' || o.status === 'scheduled', t = this.target(), far = d && t?.car ? (this.ln?.km ?? (o.status === 'onboard' ? Math.round(g.UCoreDist(t.car, this.boot.dest) * 1.3) : d.km)) : null, min = this.ln?.min ?? (far != null && far >= 0 ? Math.max(1, Math.round(far * 1.4)) : null), st = { taken: 1, arrived: 1, onboard: 2 }[o.status];
      if (w) return `<section class="scr wait"><div class="pulse" aria-hidden="true"><i></i><i></i>${car(o.type, (n) => o.seats.includes(n) ? OR : '#fff')}</div><div class="sheet"><h1>${o.status === 'scheduled' ? 'Buyurtma qabul qilindi' : o.offered ? 'Haydovchi javobini kutyapmiz' : 'Taksi qidiryapmiz'}</h1><p>${o.at ? `Jo'nash: <b>${when(o.at)}</b>. ${o.status === 'scheduled' ? 'Vaqti yaqinlashganda haydovchi topamiz.' : ''}` : "Mahallangizdan odam oladigan eng yaqin haydovchiga yuborildi."}</p><dl><dt>Qayerdan</dt><dd>${esc(joy(o.district, o.m))}</dd><dt>Mashina</dt><dd>${this.boot.cars[o.type].nomi}, ${o.seats.length} ta o'rin</dd><dt>Narxi</dt><dd>${som(o.price)}, naqd</dd></dl><button type="button" class="btn pale" data-a="cancel">Bekor qilish</button></div></section>`;
      return `<section class="scr trk"><div class="map" data-map></div><div class="bar">${o.status === 'arrived' ? '<h1>Taksi yetib keldi</h1>' : `<span>${ST[o.status]}</span><h1>${min != null ? min + ' daqiqa' : ''}</h1>`}</div><div class="sheet"><ol class="steps">${['Qabul qildi', o.status === 'arrived' ? 'Keldi' : 'Kelyapti', "Yo'ldamiz", 'Yetdik'].map((x, i) => `<li class="${i <= st ? 'on' : ''} ${i === st ? 'cur' : ''}">${x}</li>`).join('')}</ol>
<div class="drv"><i>${face()}</i><span><b>${esc(d.name)}${d.stars ? ` <em>★ ${String(d.stars).replace('.', ',')}</em>` : ''}</b><small>${esc(d.car.color)} ${esc(d.car.model)}, ${esc(d.car.plate)}</small></span><a class="rb dk" href="tel:+${d.phone}" aria-label="Qo'ng'iroq: ${tel(d.phone)}">${ic('tel', 27)}</a></div>${o.moved ? `<p class="note">Siz tanlagan o'rin band bo'lgani uchun boshqa o'rin berildi: ${o.seats.join(', ')}</p>` : ''}
<div class="sum"><span>${o.seats.join(', ')}-o'rin, naqd</span><b>${som(o.price)}</b></div>${o.status === 'onboard' ? '' : `${!o.exact ? `<button type="button" class="btn pale" data-a="send">${ic('aim')}Turgan joyimni yuborish</button>` : ''}<button type="button" class="link" data-a="cancel">Bekor qilish</button>`}</div></section>`;
    }
    async do_send() { await this.api('p_loc', await this.c.locate()); this.toast('Joyingiz haydovchiga yuborildi'); }
    do_cancel() { this.ask('Buyurtmani bekor qilasizmi?', 'Ha, bekor qilaman', () => this.api('p_cancel')); }
    s_rate(o) { const s = this.ui.stars || 0; return `<section class="scr wait done"><div class="pulse" aria-hidden="true">${car(o.type, (n) => o.seats.includes(n) ? OR : '#fff')}</div><div class="sheet"><h1>Urganchdasiz!</h1><div class="sum"><span>Haydovchiga bering, naqd</span><b>${som(o.price)}</b></div><h2>${esc(o.dname)} qanday haydadi?</h2><div class="stars">${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-a="star" data-v="${i}" aria-label="${i} yulduz" aria-pressed="${i <= s}">${star(i <= s)}</button>`).join('')}</div><button type="button" class="btn" data-a="rate" ${s ? '' : 'disabled'}>Bahoni yuborish</button><button type="button" class="link" data-a="rate0">Keyinroq</button></div></section>`; }
    do_star(i) { this.ui.stars = +i; } async do_rate() { await this.api('p_rate', { id: this.v.rate.id, stars: this.ui.stars }); this.ui.stars = 0; this.toast('Rahmat!'); } async do_rate0() { await this.api('p_rate', { id: this.v.rate.id, stars: 0 }); }
    s_tarix() { const v = this.v, p = this.role === 'p'; return `<section class="scr">${p ? this.head('Safarlarim', esc(v.me.name) + ', ' + tel(v.me.phone)) : `<header class="hd"><div><small>${esc(v.me.name)}, ${tel(v.me.phone)}</small><h1>Safarlarim</h1></div></header>`}<div class="list" data-sc="h">${v.history.map((o) => `<div class="row st"><span><b>${esc(joy(o.district, o.m))}</b><small>${when(o.end)}, ${o.seats.length} ta o'rin${p ? (o.dname ? ', ' + esc(o.dname) : '') : ', ' + esc(o.name)}</small></span><em>${o.status === 'cancelled' ? 'Bekor' : som(o.price)}</em></div>`).join('') || `<p class="empty">Hali safar yo'q</p>`}${!p && v.ledger.length ? `<h2>Balans harakati</h2>${v.ledger.map((l) => `<div class="row st"><span><b>${esc(l.why)}</b><small>${when(l.t)}</small></span><em>${l.sum > 0 ? '+' : '−'}${som(Math.abs(l.sum))}</em></div>`).join('')}` : ''}<button type="button" class="row" data-a="chiqish"><span><b>Hisobdan chiqish</b></span>${ic('out')}</button></div>${p ? '' : this.tabs('tarix')}</section>`; }

    /* ---------- haydovchi ---------- */
    s_d() {
      const v = this.v, m = v.me, u = this.ui; if (m.status === 'new' || u.scr === 'mashina') return this.s_car();
      if (m.status === 'blocked') return `<section class="scr wait"><div class="sheet"><h1>Hisobingiz bloklangan</h1><p>Sababini bilish uchun admin bilan bog'laning.</p><button type="button" class="btn pale" data-a="chiqish">Chiqish</button></div></section>`;
      if (v.offer) return this.s_offer(v.offer);
      if (!Object.keys(m.areas).length || u.scr === 'joylar') return this.s_areas();
      if (m.status === 'pending') return `<section class="scr wait"><div class="pulse" aria-hidden="true">${car(m.car.type, () => '#fff')}</div><div class="sheet"><h1>Admin tekshiryapti</h1><p>${esc(m.car.color)} ${esc(m.car.model)}, ${esc(m.car.plate)}. Tasdiqlangach, shu yerning o'zida ish boshlaysiz.</p><button type="button" class="btn pale" data-a="scr" data-v="joylar">Mahallalarim</button><button type="button" class="link" data-a="edit">Mashina ma'lumotini tuzatish</button></div></section>`;
      return u.scr === 'tarix' ? this.s_tarix() : this.s_home();
    }
    s_car() { const u = this.ui, c = this.v.me.car || {}; u.ct ||= c.type || 'yengil'; for (const k of ['model', 'color', 'plate']) u[k] ??= c[k] || ''; u.lic ??= this.v.me.lic || '';
      const f = (k, l, p) => `<label for="${k}">${l}</label><input id="${k}" class="in" data-i="${k}" maxlength="30" value="${esc(u[k])}" placeholder="${p}" autocomplete="off">`;
      return `<section class="scr">${this.head('Mashinangiz', esc(this.v.me.name), this.v.me.car ? 'orqa' : 'chiqish')}<form class="body" data-a="car" novalidate><div class="seg">${['yengil', 'damas'].map((t) => `<button type="button" data-a="ct" data-v="${t}" aria-pressed="${u.ct === t}">${ic(t === 'damas' ? 'van' : 'car', 28)}<span><b>${t === 'damas' ? 'Damas' : 'Yengil'}</b>${this.boot.cars[t].seats} o'rin</span></button>`).join('')}</div>${f('model', 'Rusumi', 'Cobalt')}${f('color', 'Rangi', 'Oq')}${f('plate', 'Davlat raqami', '90 A 123 BC')}${f('lic', 'Taksi litsenziyasi raqami', 'Litsenziya varaqasidagi raqam')}<button class="btn">Tekshirishga yuborish</button></form></section>`; }
    do_ct(t) { this.ui.ct = t; } do_edit() { this.ui.scr = 'mashina'; }
    async do_car() { const u = this.ui; await this.api('d_car', { type: u.ct, model: u.model, color: u.color, plate: u.plate, lic: u.lic }); this.ui = { q: '', scr: null }; }
    s_areas() {
      const u = this.ui, P = this.boot.places; u.ar ||= JSON.parse(JSON.stringify(this.v.me.areas)); u.od ||= Object.keys(u.ar)[0] || null; const n = Object.values(u.ar).reduce((a, l) => a + l.length, 0), has = Object.keys(this.v.me.areas).length;
      return `<section class="scr">${this.head('Qayerdan odam olasiz?', 'Xorazm viloyati', has ? 'joyorqa' : 'chiqish')}<div class="list" data-sc="a">${Object.keys(P).map((d) => { const l = u.ar[d] || [], op = u.od === d, full = l.length === P[d].mahallas.length + 1; return `<button type="button" class="row ${l.length ? 'on' : ''}" data-a="od" data-v="${esc(d)}" aria-expanded="${op}"><span><b>${esc(d)} tumani</b><small>${l.length ? (full ? 'Butun tuman' : l.length + ' ta joy') : 'Belgilanmagan'}</small></span><i class="ar ${op ? 'op' : ''}">${ic('next')}</i></button>${op ? `<div class="sub"><button type="button" class="chk al" data-a="full" data-v="${esc(d)}" aria-pressed="${full}">Butun tuman<i>${ic('ok', 18, 3)}</i></button>${[['*', 'Tuman markazi'], ...P[d].mahallas.map((m) => [m.n, m.n])].map(([k, t]) => `<button type="button" class="chk" data-a="ar" data-v="${esc(d + '|' + k)}" aria-pressed="${l.includes(k)}">${esc(t)}<i>${ic('ok', 18, 3)}</i></button>`).join('')}</div>` : ''}`; }).join('')}</div><footer class="ft"><button type="button" class="btn" data-a="arsave" ${n ? '' : 'disabled'}>${n ? n + ' ta joydan odam olaman' : 'Joylarni belgilang'}</button></footer></section>`;
    }
    do_joyorqa() { this.ui.scr = null; this.ui.ar = null; } do_od(d) { this.ui.od = this.ui.od === d ? '-' : d; }
    do_full(d) { const a = this.ui.ar, all = ['*', ...this.boot.places[d].mahallas.map((m) => m.n)]; if (a[d]?.length === all.length) delete a[d]; else a[d] = all; }
    do_ar(v) { const i = v.indexOf('|'), d = v.slice(0, i), m = v.slice(i + 1), a = this.ui.ar, l = a[d] || []; a[d] = l.includes(m) ? l.filter((x) => x !== m) : [...l, m]; if (!a[d].length) delete a[d]; }
    async do_arsave() { await this.api('d_areas', { areas: this.ui.ar }); this.ui.ar = null; this.ui.scr = null; }
    tabs(a) { return `<nav class="tabs">${[['', 'home', 'Bosh sahifa'], ['joylar', 'pin', 'Mahallalarim'], ['tarix', 'list', 'Safarlarim']].map(([k, i, t]) => `<button type="button" data-a="scr" data-v="${k}" aria-current="${a === k}">${ic(i, 25)}${t}</button>`).join('')}</nav>`; }
    s_home() {
      const v = this.v, m = v.me, all = this.boot.cars[m.car.type].seats, bz = new Set(v.busy), app = new Set(v.orders.flatMap((o) => o.seats)), ds = Object.keys(m.areas);
      const NX = { taken: 'Yetib keldim', arrived: "Mashinaga o'tirdi", onboard: 'Urganchga yetdik' };
      return `<section class="scr dh"><div class="bar top"><span><small>Balans</small><b>${som(m.balance)}</b></span><button type="button" class="tgl" data-a="online" aria-pressed="${m.online}">${m.online ? 'Ishdaman' : 'Ishga chiqish'}</button></div><div class="body" data-sc="b">
${this.ge && m.online ? `<p class="note">${this.ge}</p>` : ''}${this.boot.settings.commission && m.balance <= 0 ? `<p class="note">Balans bo'sh, buyurtma kelmaydi. To'ldirish uchun admin bilan bog'laning.</p>` : ''}
${v.orders.length ? `<div class="map sm" data-map></div>${v.orders.map((o) => `<article class="oc"><div class="drv"><span><b>${esc(o.name)}</b><small>${esc(joy(o.district, o.m))}</small></span><em>${som(o.price)}</em><a class="rb dk" href="tel:+${o.phone}" aria-label="Qo'ng'iroq: ${tel(o.phone)}">${ic('tel', 25)}</a></div><p>${o.seats.join(', ')}-o'rin${o.at ? ', ' + when(o.at) : ''}${o.status === 'taken' && o.near != null ? ', ' + km(o.near) + ' narida' : ''}${o.exact ? '' : ". Aniq joyini qo'ng'iroq qilib so'rang"}${o.note ? `<br>“${esc(o.note)}”` : ''}</p><div class="two"><a class="btn pale" target="_blank" rel="noopener" href="https://yandex.com/maps/?rtext=~${o.status === 'onboard' ? this.boot.dest.lat + ',' + this.boot.dest.lng : o.loc.lat + ',' + o.loc.lng}&rtt=auto">${ic('nav')}Navigator</a><button type="button" class="btn" data-a="step" data-v="${o.id}">${NX[o.status]}</button></div>${o.status === 'onboard' ? '' : `<button type="button" class="link" data-a="dcancel" data-v="${o.id}">Voz kechish</button>`}</article>`).join('')}` : ''}
<div class="pick">${car(m.car.type, (n) => app.has(n) ? OR : bz.has(n) ? D : '#fff', (n) => ({ attr: app.has(n) ? `disabled aria-label="${n}-o'rin, ilovadan"` : `data-a="own" data-v="${n}" aria-pressed="${bz.has(n)}" aria-label="${n}-o'rin"`, cls: app.has(n) ? 'on' : bz.has(n) ? 'bz' : '', t: bz.has(n) && !app.has(n) ? 'band' : n }))}<aside><div class="bg"><small>Bo'sh joy</small><b>${all - bz.size}</b></div><div><small>Bugun</small><b>${v.today.n} safar</b></div><div><small>Tushum</small><b>${som(v.today.sum).replace(/\u00a0so'm$/, '')}</b></div>${m.stars ? `<div><small>Baho</small><b>★ ${String(m.stars).replace('.', ',')}</b></div>` : ''}</aside></div><p class="hint">Yo'ldan odam olsangiz, o'rnini bosib "band" qiling.</p>
<div class="rt2"><b>${ds.map(esc).join(', ')} → Urganch</b>${m.car.type === 'damas' ? `<label for="dep">Jo'nash vaqti</label><div><input id="dep" class="in" type="time" data-i="dep" value="${esc(this.ui.dep ?? (m.dep ? z2(new Date(m.dep).getHours()) + ':' + z2(new Date(m.dep).getMinutes()) : ''))}"><button type="button" class="btn pale" data-a="dep">Saqlash</button></div>` : ''}</div>
<h2>Hozir kutayotganlar</h2>${m.online ? v.waiting.map((w) => `<div class="row st">${ic('pin', 26)}<span><b>${w.m === '*' ? 'Tuman markazi' : esc(w.m)}</b><small>${esc(w.d)}${w.km != null ? ', ' + km(w.km) + ' narida' : ''}</small></span><em>${w.n} kishi</em></div>`).join('') || `<p class="empty">Hozircha kutayotgan yo'q. Buyurtma kelsa, ovoz chiqadi. Sahifani yopmang.</p>` : `<p class="empty">Buyurtma olish uchun "Ishga chiqish" ni bosing.</p>`}</div>${this.tabs('')}</section>`;
    }
    async do_online() { try { this.ac ||= new (g.AudioContext || g.webkitAudioContext)(); this.ac.resume(); } catch {} await this.api('d_online', { on: !this.v.me.online }); }
    async do_own(n) { await this.api('d_seat', { n: +n }); }
    async do_step(id) { const o = this.v.orders.find((x) => x.id === id); if (o.status !== 'onboard') return this.api('d_step', { id }); this.ask(`${esc(o.name)} Urganchga yetdimi? ${som(o.price)} oling.`, 'Ha, safar tugadi', () => this.api('d_step', { id })); }
    do_dcancel(id) { this.ask("Bu yo'lovchidan voz kechasizmi?", 'Ha, voz kechaman', () => this.api('d_cancel', { id })); }
    async do_dep() { const s = this.ui.dep; if (s === undefined) return; let at = null; if (s) { const [h, m] = s.split(':'), d = new Date(); d.setHours(+h, +m, 0, 0); if (d < Date.now() - 6e4) d.setDate(d.getDate() + 1); at = +d; } await this.api('d_dep', { at }); this.ui.dep = undefined; this.toast(at ? 'Jo\'nash vaqti: ' + when(at) : "Jo'nash vaqti o'chirildi"); }
    s_offer(o) {
      const m = this.v.me, bz = new Set(this.v.busy), q = o.seats.every((n) => !bz.has(n)) ? o.seats : Array.from({ length: this.boot.cars[m.car.type].seats }, (_, i) => i + 1).filter((n) => !bz.has(n)).slice(0, o.seats.length), all = this.boot.cars[m.car.type].seats;
      return `<section class="scr offer"><div class="map" data-map></div><div class="sheet"><div class="oh"><div><small>Yangi buyurtma</small><h1>${o.m === '*' ? 'Tuman markazi' : esc(o.m)}</h1><p>${esc(o.district)} tumani${o.near != null ? ', ' + km(o.near) + ' narida' : ''}</p></div><i class="tm" data-until="${o.until}" aria-label="Qolgan soniya"></i></div><div class="ob">${car(m.car.type, (n) => bz.has(n) ? D : q.includes(n) ? OR : '#fff')}<div><small>${esc(o.name)}, ${o.seats.length} ta o'rin</small><b class="pr">${som(o.price)}</b><span><i style="background:${OR}"></i>${o.seats.length} ta yangi</span><span><i style="background:${D}"></i>${bz.size} ta band</span><span><i style="background:#fff;border:2px solid ${D}"></i>${all - bz.size - o.seats.length} ta bo'sh</span></div></div>${o.at ? `<p class="note">Jo'nash vaqti: ${when(o.at)}</p>` : ''}${o.note ? `<p class="note">“${esc(o.note)}”</p>` : ''}<button type="button" class="btn big" data-a="accept" data-v="${o.id}">Qabul qilish</button><button type="button" class="btn pale" data-a="decline" data-v="${o.id}">Rad etish</button></div></section>`;
    }
    async do_accept(id) { this.ui.scr = null; await this.api('d_accept', { id }); } async do_decline(id) { await this.api('d_decline', { id }); }
  }
  g.UApp = App; g.UFmt = { esc, som, tel, km, when, joy, ST };
  const R = Math.PI / 180; g.UCoreDist = (a, b) => { const x = Math.sin((b.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lng - a.lng) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
})(window);
