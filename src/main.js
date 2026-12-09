const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { detectAll, norm } = require('./detect');
const { autoUpdater } = require('electron-updater');

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let win;
const dataDir = () => app.getPath('userData');
const file = n => path.join(dataDir(), n);
const readJSON = (n, d) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return d; } };
const writeJSON = (n, v) => { fs.mkdirSync(dataDir(), { recursive: true }); fs.writeFileSync(file(n), JSON.stringify(v, null, 1)); };

const DEFAULT_SETTINGS = { theme: 'dark', accent: '#8b5cf6', cardSize: 170, ambient: true, minimizeOnPlay: true, sort: 'recent', showTitles: true };
let db = readJSON('library.json', {});
db = { overrides: {}, manual: [], lastPlayed: {}, playCount: {}, ...db, settings: { ...DEFAULT_SETTINGS, ...(db.settings || {}) } };
const save = () => writeJSON('library.json', db);

let detected = readJSON('detected-cache.json', []);
let coverCache = readJSON('covers.json', {});
let games = new Map();

// ---- Portadas: para juegos que no son de Steam, se busca la portada en la tienda de Steam por nombre ----
async function findCover(name) {
  const key = norm(name);
  if (!key) return null;
  if (key in coverCache) return coverCache[key];
  try {
    const r = await fetch('https://store.steampowered.com/api/storesearch/?l=english&cc=US&term=' + encodeURIComponent(name), { signal: AbortSignal.timeout(7000) });
    const j = await r.json();
    const it = (j.items || []).find(i => { const n = norm(i.name); return n === key || (key.length > 4 && (n.startsWith(key) || key.startsWith(n))); });
    const cdn = it && `https://cdn.cloudflare.steamstatic.com/steam/apps/${it.id}`;
    coverCache[key] = it ? { cover: `${cdn}/library_600x900.jpg`, coverAlt: `${cdn}/header.jpg`, hero: `${cdn}/library_hero.jpg` } : null;
    writeJSON('covers.json', coverCache);
    return coverCache[key];
  } catch { return null; }
}

async function exeIcon(p) {
  try { return p && fs.existsSync(p) ? (await app.getFileIcon(p, { size: 'large' })).toDataURL() : null; } catch { return null; }
}

async function build() {
  const list = [
    ...detected,
    ...db.manual.map(m => ({ ...m, source: 'manual', launch: { type: 'exe', path: m.exe, args: m.args || '' }, dir: path.dirname(m.exe) })),
  ];
  const out = await Promise.all(list.map(async g => {
    const o = db.overrides[g.id] || {};
    const res = { ...g, originalName: g.name };
    if (!res.cover) Object.assign(res, (await findCover(g.name)) || {});
    if (g.logo && fs.existsSync(g.logo)) res.icon = pathToFileURL(g.logo).href;
    else if (g.launch.type === 'exe' || g.exe) res.icon = await exeIcon(g.launch.path || g.exe);
    if (o.name) res.name = o.name;
    if (o.cover && fs.existsSync(o.cover)) { res.cover = pathToFileURL(o.cover).href; res.coverAlt = null; res.customCover = true; }
    res.hidden = !!o.hidden; res.fav = !!o.fav;
    res.lastPlayed = db.lastPlayed[g.id] || 0; res.playCount = db.playCount[g.id] || 0;
    return res;
  }));
  games = new Map(out.map(g => [g.id, g]));
  return out;
}

const state = async () => ({ games: await build(), settings: db.settings, scannedAt: readJSON('detected-meta.json', {}).at || 0 });

async function rescan() {
  const found = await detectAll();
  detected = found;
  writeJSON('detected-cache.json', found);
  writeJSON('detected-meta.json', { at: Date.now() });
  return state();
}

function launch(g) {
  const l = g.launch;
  if (l.type === 'url') return shell.openExternal(l.url);
  if (l.type === 'appx') return spawn('explorer.exe', ['shell:AppsFolder\\' + l.aumid], { detached: true, stdio: 'ignore' }).unref();
  if (l.type === 'exe') {
    const args = (l.args || '').match(/(?:[^\s"]+|"[^"]*")+/g)?.map(a => a.replace(/^"|"$/g, '')) || [];
    const child = spawn(l.path, args, { cwd: path.dirname(l.path), detached: true, stdio: 'ignore' });
    child.on('error', () => shell.openPath(l.path));
    child.unref();
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 820, minWidth: 940, minHeight: 600, frame: false, show: false,
    backgroundColor: '#0b0b10', title: 'Lobby', icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => { if (!shotMode) win.show(); });
  win.on('maximize', () => win.webContents.send('maximized', true));
  win.on('unmaximize', () => win.webContents.send('maximized', false));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

// Modo captura (para pruebas): electron . --shot salida.png
const shotIdx = process.argv.indexOf('--shot');
const shotMode = shotIdx > -1;

// ---- Actualización automática de Lobby (desde GitHub Releases) ----
let updateState = { status: 'idle' };
const sendUpdate = patch => { updateState = { ...updateState, ...patch }; if (win) win.webContents.send('updater', updateState); };
function setupUpdater() {
  if (!app.isPackaged || shotMode) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => sendUpdate({ status: 'checking' }));
  autoUpdater.on('update-available', i => sendUpdate({ status: 'downloading', version: i.version, percent: 0 }));
  autoUpdater.on('download-progress', p => sendUpdate({ status: 'downloading', percent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', i => sendUpdate({ status: 'ready', version: i.version }));
  autoUpdater.on('update-not-available', () => sendUpdate({ status: 'latest' }));
  autoUpdater.on('error', () => sendUpdate({ status: 'error' }));
  const check = () => autoUpdater.checkForUpdates().catch(() => sendUpdate({ status: 'error' }));
  setTimeout(check, 4000);
  setInterval(check, 3 * 60 * 60 * 1000);
}
ipcMain.handle('update-state', () => ({ ...updateState, current: app.getVersion(), packaged: app.isPackaged }));
ipcMain.handle('update-check', () => { if (app.isPackaged) autoUpdater.checkForUpdates().catch(() => sendUpdate({ status: 'error' })); });
ipcMain.handle('update-install', () => autoUpdater.quitAndInstall(false, true));

app.whenReady().then(() => {
  createWindow();
  setupUpdater();
  if (shotMode) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const img = await win.webContents.capturePage();
      fs.writeFileSync(process.argv[shotIdx + 1], img.toPNG());
      app.quit();
    }, Number(process.argv[shotIdx + 2]) || 9000));
  }
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
app.on('window-all-closed', () => app.quit());

// ---- IPC ----
ipcMain.handle('state', state);
ipcMain.handle('rescan', rescan);
ipcMain.handle('launch', (_e, id) => {
  const g = games.get(id);
  if (!g) return false;
  launch(g);
  db.lastPlayed[id] = Date.now();
  db.playCount[id] = (db.playCount[id] || 0) + 1;
  save();
  if (db.settings.minimizeOnPlay) setTimeout(() => win && win.minimize(), 800);
  return true;
});
ipcMain.handle('open-update', (_e, id) => { const g = games.get(id); if (g && g.update) shell.openExternal(g.update.url); });
ipcMain.handle('override', (_e, id, patch) => {
  db.overrides[id] = { ...(db.overrides[id] || {}), ...patch };
  for (const k of Object.keys(db.overrides[id])) if (db.overrides[id][k] === null || db.overrides[id][k] === false || db.overrides[id][k] === '') delete db.overrides[id][k];
  save();
  return state();
});
ipcMain.handle('settings', (_e, patch) => { db.settings = { ...db.settings, ...patch }; save(); return db.settings; });
ipcMain.handle('add-manual', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elegí el juego (.exe)', filters: [{ name: 'Juegos', extensions: ['exe', 'lnk', 'bat', 'url'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  let exe = r.filePaths[0];
  if (/\.lnk$/i.test(exe)) { try { exe = shell.readShortcutLink(exe).target || exe; } catch {} }
  const base = path.basename(exe).replace(/\.[^.]+$/, '');
  const name = /^(game|launcher|start|play|bin|win64)$/i.test(base) ? path.basename(path.dirname(exe)) : base.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
  const id = 'manual-' + Date.now().toString(36);
  db.manual.push({ id, name, exe });
  save();
  return { ...(await state()), added: id };
});
ipcMain.handle('remove-manual', (_e, id) => { db.manual = db.manual.filter(m => m.id !== id); delete db.overrides[id]; save(); return state(); });
ipcMain.handle('set-args', (_e, id, args) => { const m = db.manual.find(x => x.id === id); if (m) { m.args = args; save(); } return state(); });
ipcMain.handle('pick-cover', async (_e, id) => {
  const r = await dialog.showOpenDialog(win, { title: 'Elegí una portada', filters: [{ name: 'Imágenes', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const dir = file('covers'); fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, id.replace(/[^\w.-]/g, '_') + '-' + Date.now() + path.extname(r.filePaths[0]));
  fs.copyFileSync(r.filePaths[0], dest);
  db.overrides[id] = { ...(db.overrides[id] || {}), cover: dest };
  save();
  return state();
});
ipcMain.handle('open-folder', (_e, id) => { const g = games.get(id); if (g && g.dir) shell.openPath(g.dir); });
ipcMain.handle('win', (_e, a) => {
  if (a === 'min') win.minimize();
  else if (a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (a === 'close') win.close();
});
ipcMain.handle('open-external', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });
