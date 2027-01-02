// SHAHARGA ADMIN: Windows kompyuter ilovasi. Admin oynasi ilovaning ichida turadi (app/ papkasi), saytda yo'q.
// Yangi versiyani o'zi yuklab oladi (GitHub Releases, "admin" belgisi) va so'rab o'rnatadi.
const { app, BrowserWindow, Menu, dialog, net, protocol, session, shell } = require('electron');
const path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, 'app'), HOME = 'app://shaharga/index.html';
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.setAppUserModelId('uz.shaharga.admin');
if (process.env.SHAHARGA_DATA) app.setPath('userData', process.env.SHAHARGA_DATA); // sinov uchun

let win = null;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

const outside = (url) => { if (/^(https:|tel:|mailto:)/.test(url)) void shell.openExternal(url); };

function open() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 1040, minHeight: 640, show: false, title: 'SHAHARGA Admin', backgroundColor: '#12cdbb', autoHideMenuBar: true, icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false },
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://shaharga/')) { e.preventDefault(); outside(url); } });
  win.webContents.on('render-process-gone', () => win?.reload());
  win.on('closed', () => { win = null; });
  void win.loadURL(HOME);
}

const zoom = (d) => { const w = win?.webContents; if (w) w.setZoomLevel(d ? Math.max(-3, Math.min(4, w.getZoomLevel() + d)) : 0); };
const menu = () => Menu.buildFromTemplate([
  { label: 'Oyna', submenu: [
    { label: 'Qayta yuklash', accelerator: 'F5', click: () => win?.reload() },
    { label: 'Kattaroq', accelerator: 'CmdOrCtrl+=', click: () => zoom(0.5) },
    { label: 'Kichikroq', accelerator: 'CmdOrCtrl+-', click: () => zoom(-0.5) },
    { label: 'Asl o‘lchami', accelerator: 'CmdOrCtrl+0', click: () => zoom(0) },
    { label: 'To‘liq ekran', accelerator: 'F11', click: () => win?.setFullScreen(!win.isFullScreen()) },
    { type: 'separator' }, { label: 'Chiqish', click: () => app.quit() }] },
  { label: 'Tahrirlash', submenu: [
    { label: 'Bekor qilish', role: 'undo' }, { label: 'Kesish', role: 'cut' }, { label: 'Nusxalash', role: 'copy' }, { label: 'Qo‘yish', role: 'paste' }, { label: 'Hammasini belgilash', role: 'selectAll' }] },
  { label: 'Yordam', submenu: [{ label: 'Yangi versiyani tekshirish', click: () => check(true) }, { label: `Versiya ${app.getVersion()}`, enabled: false }] },
]);

// YANGILANISH
let updater = null, ready = false;
const ask = (o) => (win ? dialog.showMessageBox(win, o) : dialog.showMessageBox(o));
async function install(v) {
  const { response } = await ask({ type: 'info', title: 'SHAHARGA Admin', message: `Yangi versiya tayyor: ${v}`, detail: 'Hozir o‘rnatilsa, ilova bir daqiqacha yopilib, o‘zi qayta ochiladi.', buttons: ['Hozir o‘rnatish', 'Keyinroq'], defaultId: 0, cancelId: 1, noLink: true });
  if (response === 0) updater.quitAndInstall(true, true);
}
async function check(byHand) {
  if (!app.isPackaged || !updater) { if (byHand) void ask({ message: 'Bu sinov nusxasi, yangilanmaydi.' }); return; }
  try {
    const r = await updater.checkForUpdates();
    if (byHand && !r?.isUpdateAvailable) void ask({ type: 'info', title: 'SHAHARGA Admin', message: 'Sizda eng yangi versiya.' });
    else if (byHand && ready) void install(r.updateInfo.version);
  } catch { if (byHand) void ask({ type: 'warning', title: 'SHAHARGA Admin', message: 'Tekshirib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.' }); }
}

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const u = new URL(req.url), f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname)));
    if (u.host !== 'shaharga' || (f !== ROOT && !f.startsWith(ROOT + path.sep)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('', { status: 404 });
    return net.fetch(pathToFileURL(f).toString());
  });
  // Faqat kerakli ruxsatlar: lototron efiri uchun kamera va mikrofon, eslatma, nusxa olish
  const may = new Set(['media', 'notifications', 'clipboard-sanitized-write', 'fullscreen']);
  session.defaultSession.setPermissionRequestHandler((_w, p, done) => done(may.has(p)));
  session.defaultSession.setPermissionCheckHandler((_w, p) => may.has(p));
  Menu.setApplicationMenu(menu());
  open();
  if (app.isPackaged) {
    updater = require('electron-updater').autoUpdater;
    updater.on('update-downloaded', (i) => { if (ready) return; ready = true; void install(i.version); });
    updater.on('error', () => {});
    setTimeout(() => check(false), 8000); setInterval(() => check(false), 2 * 3600_000);
  }
});
app.on('window-all-closed', () => app.quit());
