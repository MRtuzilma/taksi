/* URGANCHGA server. Qo'shimcha kutubxona kerak emas: node server.js */
'use strict';
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { Core, fresh, Xato } = require('./lib/core.js');
const DATA = require('./lib/data.js');

/* sozlama.env faylini o'qish */
try { for (const l of fs.readFileSync(path.join(__dirname, 'sozlama.env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2]; } } catch {}
const E = process.env, PORT = +E.PORT || 8080, DIR = E.DATA_DIR || path.join(__dirname, 'malumot'), FILE = path.join(DIR, 'baza.json'), SESS = path.join(DIR, 'kirish.json');
const SMS = !!(E.ESKIZ_EMAIL && E.ESKIZ_PASSWORD), TEST = !SMS && E.SINOV !== '0';
const TILES = E.TILE_URL === undefined ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' : E.TILE_URL;
fs.mkdirSync(DIR, { recursive: true });
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return d; throw new Error(`${f} fayli buzilgan. Zaxira nusxadan tiklang: ${e.message}`); } };
const state = read(FILE, null) || fresh(DATA), sessions = read(SESS, {});
const write = (f, o) => { fs.writeFileSync(f + '.yangi', JSON.stringify(o), { mode: 0o600 }); fs.renameSync(f + '.yangi', f); };
let dirty = null; const flush = () => { clearTimeout(dirty); dirty = null; write(FILE, state); };
const save = () => { if (!dirty) dirty = setTimeout(flush, 300); };
/* kunlik zaxira nusxa, oxirgi 14 kun */
const backup = () => { const f = path.join(DIR, `zaxira-${new Date().toISOString().slice(0, 10)}.json`); if (fs.existsSync(FILE) && !fs.existsSync(f)) fs.copyFileSync(FILE, f); fs.readdirSync(DIR).filter((x) => x.startsWith('zaxira-')).sort().slice(0, -14).forEach((x) => fs.unlinkSync(path.join(DIR, x))); };
backup(); setInterval(backup, 3600e3).unref();

/* admin paroli */
let ADMIN = E.ADMIN_PAROL; if (!ADMIN) { const f = path.join(DIR, 'admin-parol.txt'); if (fs.existsSync(f)) ADMIN = fs.readFileSync(f, 'utf8').trim(); else { ADMIN = crypto.randomBytes(6).toString('base64url'); fs.writeFileSync(f, ADMIN, { mode: 0o600 }); } }

/* SMS: Eskiz.uz */
let tok = null;
const eskiz = async (p, body, auth) => { const f = new FormData(); for (const [k, v] of Object.entries(body)) f.append(k, v); const r = await fetch('https://notify.eskiz.uz/api' + p, { method: 'POST', body: f, headers: auth ? { Authorization: 'Bearer ' + tok } : {}, signal: AbortSignal.timeout(15000) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
const sendCode = async (phone, message) => {
  const go = async () => { if (!tok) { const r = await eskiz('/auth/login', { email: E.ESKIZ_EMAIL, password: E.ESKIZ_PASSWORD }); tok = r.j?.data?.token; if (!tok) { console.error('Eskizga kirib bo\'lmadi', r.s); throw new Xato("SMS yuborib bo'lmadi. Keyinroq urinib ko'ring"); } } return eskiz('/message/sms/send', { mobile_phone: phone, message, from: E.ESKIZ_FROM || '4546' }, true); };
  let r; try { r = await go(); if (r.s === 401) { tok = null; r = await go(); } } catch (e) { if (e instanceof Xato) throw e; console.error('SMS:', e.message); throw new Xato("SMS yuborib bo'lmadi. Keyinroq urinib ko'ring"); }
  if (r.s >= 300) { console.error('SMS rad etildi', r.s, JSON.stringify(r.j).slice(0, 300)); throw new Xato("SMS yuborib bo'lmadi. Keyinroq urinib ko'ring"); }
};

/* jonli uzatish */
const live = new Map(), pend = new Set(); let pt = null;
const push = (id) => { const l = live.get(id); if (!l?.size) return; const d = `data: ${JSON.stringify(core.view(id))}\n\n`; for (const r of l) r.write(d); };
const emit = (ids) => { ids.forEach((i) => pend.add(i)); pt ||= setTimeout(() => { pt = null; const a = [...pend]; pend.clear(); a.forEach(push); }, 60); };
const core = new Core(state, { save, emit, sendCode: SMS ? sendCode : null, testMode: TEST });
setInterval(() => core.tick(), 1000); setInterval(() => live.forEach((l) => l.forEach((r) => r.write(': \n\n'))), 25000);

/* yo'l chizig'i (OSRM), xotirada saqlanadi */
const routes = new Map();
/* yo'l grafi: xarita/uz.pmtiles dan bir marta quriladi (xarita/graph.bin) */
const XD = path.join(__dirname, 'xarita'), PMF = E.PMTILES || path.join(XD, 'uz.pmtiles'), GRF = path.join(XD, 'graph.bin'), PM = fs.existsSync(PMF);
let router = null;
if (PM) {
  try {
    if (!fs.existsSync(GRF) || fs.statSync(GRF).mtimeMs < fs.statSync(PMF).mtimeMs) { console.log('  Yo\'l grafi qurilmoqda (1-2 daqiqa)...'); require('child_process').execFileSync(process.execPath, ['--max-old-space-size=3000', path.join(__dirname, 'tools', 'build-graph.js'), PMF, GRF], { stdio: 'inherit' }); }
    router = new (require('./lib/router.js'))(GRF); console.log('  Yo\'l grafi tayyor:', router.M, 'tugun');
  } catch (e) { console.error('Yo\'l grafini qurib bo\'lmadi, marshrut to\'g\'ri chiziq bo\'ladi:', e.message); }
}
const route = async (q) => {
  const ok = (s) => /^\d\d\.\d{1,6},\d\d\.\d{1,6}$/.test(s || ''); if (!ok(q.get('a')) || !ok(q.get('b'))) return null; if (!router && !E.OSRM_URL) return null;
  const c = (s) => s.split(',').map((x) => (+x).toFixed(4)).reverse().join(','), k = c(q.get('a')) + ';' + c(q.get('b')); if (routes.has(k)) return routes.get(k);
  let v = null;
  if (router) { const [a, b] = q.get('a').split(',').map(Number), [x, y] = q.get('b').split(',').map(Number); try { v = router.route({ lat: a, lng: b }, { lat: x, lng: y }); } catch (e) { console.error('marshrut:', e.message); } }
  else { try { const r = await (await fetch(`${E.OSRM_URL}/route/v1/driving/${k}?overview=simplified&geometries=geojson`, { signal: AbortSignal.timeout(6000) })).json(); const x = r.routes?.[0]; if (x) v = { km: +(x.distance / 1000).toFixed(1), min: Math.round(x.duration / 60), line: x.geometry.coordinates.map(([a, b]) => [b, a]) }; } catch {} }
  if (routes.size > 3000) routes.clear(); routes.set(k, v); return v;
};

const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2' };
const files = new Map(); (function walk(d, u) { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(path.join(d, f.name), u + f.name + '/') : files.set(u + f.name, path.join(d, f.name)); })(path.join(__dirname, 'public'), '/');
files.set('/data.js', path.join(__dirname, 'lib/data.js')); for (const p of ['/', '/haydovchi', '/yolovchi']) files.set(p, files.get('/index.html')); files.set('/admin', files.get('/admin.html'));
const TO = (() => { try { return new URL(TILES.replace(/[{}]/g, '')).origin; } catch { return ''; } })();
const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()', 'Content-Security-Policy': `default-src 'self'; img-src 'self' data: blob: ${TO}; connect-src 'self' ${TO}; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'` };
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
const cookie = (req, r) => (req.headers.cookie || '').split(/; */).find((c) => c.startsWith('u_' + r + '='))?.slice(4);
const who = (req, role) => { const t = cookie(req, role), s = t && sessions[hash(t)]; if (!s || s.role !== role || (role !== 'a' && !state.users[s.id])) return null; return s.id; };
const ipOf = (req) => (E.PROXY === '1' && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
const body = (req) => new Promise((ok, no) => { let s = ''; req.setEncoding('utf8'); req.on('data', (c) => { s += c; if (s.length > 20000) { no(new Xato("So'rov juda katta")); req.destroy(); } }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { no(new Xato("So'rov noto'g'ri")); } }); req.on('error', no); });
const signIn = (req, res, role, id) => { const t = crypto.randomBytes(32).toString('base64url'); sessions[hash(t)] = { id, role, t: Date.now() }; write(SESS, sessions); const s = req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted ? '; Secure' : ''; res.setHeader('Set-Cookie', `u_${role}=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${role === 'a' ? 43200 : 31536000}${s}`); };
const tries = new Map();

const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), p = u.pathname; for (const k in HEAD) res.setHeader(k, HEAD[k]);
  const json = (c, o) => { res.writeHead(c, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o ?? {})); };
  try {
    if (p.startsWith('/api/')) {
      const a = p.slice(5), role = (req.headers['x-role'] || u.searchParams.get('role') || '').slice(0, 1);
      if (req.method === 'GET') {
        if (a === 'boot') return json(200, { ...core.boot(), tiles: PM ? 'pmtiles' : TILES });
        if (a === 'route') { if (!who(req, 'p') && !who(req, 'd')) return json(401); return json(200, await route(u.searchParams)); }
        const id = who(req, role); if (!id) return json(401, { xato: 'Kirilmagan' });
        if (a === 'view') return json(200, core.view(id));
        if (a === 'live') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); res.write('retry: 2000\n\n'); if (!live.has(id)) live.set(id, new Set()); live.get(id).add(res); push(id); req.on('close', () => live.get(id)?.delete(res)); return; }
        return json(404);
      }
      if (req.method !== 'POST' || req.headers['x-u'] !== '1') return json(405, { xato: "Ruxsat yo'q" });
      const b = await body(req);
      if (a === 'code') return json(200, await core.code(b, ipOf(req)));
      if (a === 'login') { const x = core.login(b); signIn(req, res, x.role, x.id); return json(200, { ok: 1 }); }
      if (a === 'admin') {
        const ip = ipOf(req), l = (tries.get(ip) || []).filter((t) => Date.now() - t < 900e3); if (l.length >= 8) return json(429, { xato: "Ko'p xato kiritildi. 15 daqiqadan keyin urinib ko'ring" });
        if (!crypto.timingSafeEqual(Buffer.from(hash(String(b.parol || ''))), Buffer.from(hash(ADMIN)))) { tries.set(ip, [...l, Date.now()]); return json(403, { xato: "Parol noto'g'ri" }); } tries.delete(ip); signIn(req, res, 'a', 'admin'); return json(200, { ok: 1 });
      }
      const id = who(req, role); if (!id) return json(401, { xato: 'Qaytadan kiring' });
      if (a === 'logout') { if (role === 'd') core.act(id, 'd_online', { on: false }); delete sessions[hash(cookie(req, role))]; write(SESS, sessions); res.setHeader('Set-Cookie', `u_${role}=; Path=/; Max-Age=0`); return json(200, { ok: 1 }); }
      return json(200, core.act(id, a, b));
    }
    if (p === '/xarita/uz.pmtiles' && PM && ['GET', 'HEAD'].includes(req.method)) {
      const st = fs.statSync(PMF), m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); let a = 0, b = st.size - 1, c = 200;
      if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(+m[2], b); } else { a = Math.max(0, st.size - +m[2]); } if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); } c = 206; }
      const h = { 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1, 'Cache-Control': 'public, max-age=86400', ETag: `"${st.size}-${Math.floor(st.mtimeMs)}"` }; if (c === 206) h['Content-Range'] = `bytes ${a}-${b}/${st.size}`;
      res.writeHead(c, h); return req.method === 'HEAD' ? res.end() : fs.createReadStream(PMF, { start: a, end: b }).pipe(res);
    }
    const f = files.get(decodeURIComponent(p)); if (!f || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Sahifa topilmadi'); }
    res.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': p.startsWith('/vendor/') ? 'public, max-age=604800' : 'no-cache' }); fs.createReadStream(f).pipe(res);
  } catch (e) { if (res.headersSent) return res.end(); if (e instanceof Xato) return json(400, { xato: e.message }); if (e instanceof URIError) return json(400); console.error(e); json(500, { xato: "Serverda xato. Qayta urinib ko'ring" }); }
});
const bye = () => { try { flush(); } finally { process.exit(0); } }; process.on('SIGINT', bye); process.on('SIGTERM', bye);
srv.listen(PORT, () => console.log(`\n  URGANCHGA ishga tushdi\n\n  Yo'lovchi:  http://localhost:${PORT}/\n  Haydovchi:  http://localhost:${PORT}/haydovchi\n  Admin:      http://localhost:${PORT}/admin\n  Admin paroli: ${E.ADMIN_PAROL ? '(sozlama.env faylida)' : ADMIN}\n\n  SMS: ${SMS ? 'Eskiz ulangan' : TEST ? 'SINOV REJIMI. Kod ekranda chiqadi, hammaga tarqatmang!' : 'ulanmagan'}\n`));
