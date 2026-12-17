/* Server bilan aloqa */
(function (g) {
  'use strict';
  const RN = { p: 'yolovchi', d: 'haydovchi', a: 'admin' };
  const req = async (u, o = {}, role = '') => { let r; try { r = await fetch(u, { ...o, headers: { 'x-u': '1', 'x-role': role, ...(o.body ? { 'Content-Type': 'application/json' } : {}) } }); } catch { throw new Error("Internet yo'q. Ulanishni tekshiring"); } const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j?.xato || "Xato. Qayta urinib ko'ring"), { code: r.status }); return j; };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, got = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const post = (a, b, role) => req('/api/' + a, { method: 'POST', body: JSON.stringify(b || {}) }, role);
  g.UClient = {
    async boot() { try { const b = await req('/api/boot'); keep('u_boot', b); return b; } catch (e) { const b = got('u_boot'); if (b) return b; throw e; } },
    async view(role) { try { const v = await req('/api/view', {}, role); keep('u_view_' + role, v); return v; } catch (e) { if (e.code === 401) { keep('u_view_' + role, null); return null; } return got('u_view_' + role); } },
    code: (b) => post('code', b), login: (b) => post('login', b), logout: (role) => post('logout', {}, role), admin: (parol) => post('admin', { parol }), call: (role, n, b) => post(n, b, role),
    listen(role, cb, net = () => {}) { const s = new EventSource('/api/live?role=' + role); s.onopen = () => net(true); s.onerror = () => net(false); s.onmessage = (e) => { const v = JSON.parse(e.data); if (v) { if (role !== 'a') keep('u_view_' + role, v); cb(v); } }; const w = () => net(navigator.onLine); g.addEventListener('offline', w); return () => { s.close(); g.removeEventListener('offline', w); }; },
    locate: () => new Promise((ok, no) => { if (!navigator.geolocation) return no(new Error("Telefon joylashuvni bermayapti")); navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), () => no(new Error("Joylashuv o'chiq. Telefon sozlamalarida GPS va ruxsatni yoqing")), { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }); }),
    watch(cb, bad) { if (!navigator.geolocation) { bad(); return () => {}; } const i = navigator.geolocation.watchPosition((p) => cb({ lat: p.coords.latitude, lng: p.coords.longitude }), bad, { enableHighAccuracy: true, maximumAge: 5000 }); return () => navigator.geolocation.clearWatch(i); },
    route: (a, b) => req(`/api/route?a=${a.lat},${a.lng}&b=${b.lat},${b.lng}`),
    roleSet(r) { history.replaceState(null, '', r ? '/' + RN[r] : '/'); keep('u_role', r); },
    role() { const p = location.pathname; return p === '/yolovchi' ? 'p' : p === '/haydovchi' ? 'd' : got('u_role'); },
  };
})(window);
