const { app, BrowserWindow, ipcMain, shell, dialog, safeStorage, session, Notification, desktopCapturer } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { detectAll, norm, steamInfo } = require('./detect');
const { autoUpdater } = require('electron-updater');

// Lobby ahora se llama Nexo: los datos siguen en la carpeta de siempre.
// En modo captura, --data <carpeta> simula una PC nueva (para pruebas).
const dataArg = process.argv.includes('--shot') ? process.argv.indexOf('--data') : -1;
app.setPath('userData', dataArg > -1 ? process.argv[dataArg + 1] : path.join(app.getPath('appData'), 'Lobby'));
if (!process.argv.includes('--shot') && !app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let win;
const dataDir = () => app.getPath('userData');
const file = n => path.join(dataDir(), n);
const readJSON = (n, d) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return d; } };
const writeJSON = (n, v) => { fs.mkdirSync(dataDir(), { recursive: true }); fs.writeFileSync(file(n), JSON.stringify(v, null, 1)); };

const DEFAULT_SETTINGS = { theme: 'dark', accent: '#ff3b47', iibb: 0, cardSize: 170, ambient: true, minimizeOnPlay: true, sort: 'recent', showTitles: true, notify: true, closeToTray: true, discord: true, clock24: true, bg: '', bgUrl: '', collections: [], startWithWindows: false, overlayCorner: 'tl', padStyle: 'auto', gamePass: false, freeAlerts: true };
let db = readJSON('library.json', {});
db = { overrides: {}, manual: [], lastPlayed: {}, playCount: {}, ...db, settings: { ...DEFAULT_SETTINGS, ...(db.settings || {}) } };
if (['#8b5cf6', '#ffc21a'].includes(db.settings.accent) && !db.settings.nexo) db.settings.accent = '#ff3b47'; // pasa al rojo de Nexo
db.settings.nexo = true;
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

// ---- SteamGridDB (opcional, con la clave gratis de cada usuario) ----
// Clave incluida para que todos tengan portadas automáticas. Cada usuario puede usar la suya en Ajustes.
const BUILTIN_SGDB_KEY = 'af1b262c27b08fbf521a0b685dd3cd66';
const sgdbKey = () => db.settings.sgdbKey || BUILTIN_SGDB_KEY;
let sgdbCache = readJSON('sgdb.json', {});
async function sgdb(apiPath) {
  const key = sgdbKey();
  const r = await fetch('https://www.steamgriddb.com/api/v2' + apiPath, { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(8000) });
  if (r.status === 401) throw new Error('clave');
  const j = await r.json();
  return j && j.success ? j.data : null;
}
async function sgdbGameId(g) {
  const steamId = g.source === 'steam' && g.id.replace('steam-', '');
  if (steamId) { const d = await sgdb('/games/steam/' + steamId).catch(() => null); if (d && d.id) return d.id; }
  const list = await sgdb('/search/autocomplete/' + encodeURIComponent(g.originalName || g.name));
  if (!list || !list.length) return null;
  const n = norm(g.originalName || g.name);
  return (list.find(x => norm(x.name) === n) || list[0]).id;
}
const firstUrl = l => (l && l[0] && l[0].url) || null;
async function sgdbArt(g) {
  const k = norm(g.originalName || g.name);
  if (k in sgdbCache) return sgdbCache[k];
  try {
    const id = await sgdbGameId(g);
    let art = null;
    if (id) {
      const [grids, heroes, logos] = await Promise.all([
        sgdb(`/grids/game/${id}?dimensions=600x900&types=static`).catch(() => null),
        sgdb(`/heroes/game/${id}?types=static`).catch(() => null),
        sgdb(`/logos/game/${id}?types=static`).catch(() => null),
      ]);
      art = { cover: firstUrl(grids), hero: firstUrl(heroes), logoImg: firstUrl(logos) };
    }
    sgdbCache[k] = art; writeJSON('sgdb.json', sgdbCache);
    return art;
  } catch { return null; }
}

async function steamHeader(appId) {
  const key = 'app:' + appId;
  if (key in coverCache) return coverCache[key];
  try {
    const r = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&filters=basic`, { signal: AbortSignal.timeout(7000) });
    const j = await r.json();
    coverCache[key] = (j[appId] && j[appId].success && j[appId].data.header_image) || null;
    writeJSON('covers.json', coverCache);
    return coverCache[key];
  } catch { return null; }
}
let urlCache = readJSON('urls.json', {});
async function urlOk(url) {
  if (url in urlCache) return urlCache[url];
  try {
    const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(6000) });
    urlCache[url] = r.ok; writeJSON('urls.json', urlCache);
    return r.ok;
  } catch { return true; }
}

async function exeIcon(p) {
  try { return p && fs.existsSync(p) ? (await app.getFileIcon(p, { size: 'large' })).toDataURL() : null; } catch { return null; }
}

// Programas que quedan andando de fondo (Wallpaper Engine): no cuentan como "jugando" y Nexo no los cierra
const isBackground = dir => /[\\/]wallpaper_engine([\\/]|$)/i.test(dir || '');
// Los que se agregaron con el nombre de la carpeta (wallpaper_engine) se muestran con su nombre de verdad
const niceName = (n, exe) => isBackground(exe) && /^(wallpaper_engine|wallpaper(32|64)?|launcher)$/i.test(n) ? 'Wallpaper Engine' : n;
async function build() {
  const list = [
    ...detected,
    ...db.manual.map(m => ({ ...m, name: niceName(m.name, m.exe), source: 'manual', launch: { type: 'exe', path: m.exe, args: m.args || '' }, dir: path.dirname(m.exe) })),
  ];
  const out = await Promise.all(list.map(async g => {
    const o = db.overrides[g.id] || {};
    const res = { ...g, originalName: g.name, background: isBackground(g.dir) };
    if (!res.cover) Object.assign(res, (await findCover(g.name)) || {});
    const sid = /steam\/apps\/(\d+)\//.exec(res.cover || '');
    if (sid && !res.logoImg) res.logoImg = `https://cdn.cloudflare.steamstatic.com/steam/apps/${sid[1]}/logo.png`;
    // Si Steam no tiene portada vertical para el juego (ej. demos), se busca en SteamGridDB
    if (res.cover && /library_600x900/.test(res.cover) && !(await urlOk(res.cover))) delete res.cover;
    if (!res.cover || !res.logoImg || !res.hero) {
      const art = await sgdbArt(res);
      if (art) for (const k of ['cover', 'hero', 'logoImg']) if (!res[k] && art[k]) res[k] = art[k];
    }
    // Último recurso para juegos de Steam muy nuevos: la imagen de la página de la tienda
    const appId = g.source === 'steam' ? g.id.replace('steam-', '') : (sid && sid[1]);
    if (!res.cover && appId) {
      const header = await steamHeader(appId);
      if (header) { res.cover = header; res.coverAlt = null; res.hero = res.hero || header; }
    }
    if (g.logo && fs.existsSync(g.logo)) res.icon = pathToFileURL(g.logo).href;
    else if (g.launch.type === 'exe' || g.exe) res.icon = await exeIcon(g.iconFile || g.launch.path || g.exe);
    if (o.name) res.name = o.name;
    if (o.coverUrl) { res.cover = o.coverUrl; res.coverAlt = null; res.customCover = true; }
    if (o.cover && fs.existsSync(o.cover)) { res.cover = pathToFileURL(o.cover).href; res.coverAlt = null; res.customCover = true; }
    // Imagen ancha y logo elegidos a mano (de SteamGridDB o de la PC)
    if (o.heroUrl) { res.hero = o.heroUrl; res.customCover = true; }
    if (o.heroFile && fs.existsSync(o.heroFile)) { res.hero = pathToFileURL(o.heroFile).href; res.customCover = true; }
    if (o.logoUrl) { res.logoImg = o.logoUrl; res.customCover = true; }
    if (o.logoFile && fs.existsSync(o.logoFile)) { res.logoImg = pathToFileURL(o.logoFile).href; res.customCover = true; }
    if (o.logoNone) { res.logoImg = null; res.customCover = true; }
    res.hidden = !!o.hidden; res.fav = !!o.fav; res.discord = o.discord || {};
    res.cols = o.cols || []; res.status = o.status || ''; res.rating = o.rating || 0; res.notes = o.notes || '';
    res.lastPlayed = db.lastPlayed[g.id] || 0; res.playCount = db.playCount[g.id] || 0;
    return res;
  }));
  games = new Map(out.map(g => [g.id, g]));
  return out;
}

// Horas: las de Steam cuando hay; si no, las que midió Nexo
const withHours = list => list.map(g => (g.playtimeMin == null && db.tracked && db.tracked[g.id] ? { ...g, playtimeMin: db.tracked[g.id], hoursBy: 'lobby' } : g));
const state = async () => ({ games: withHours(await build()), settings: db.settings, scannedAt: readJSON('detected-meta.json', {}).at || 0, steamUser: steamInfo.user || readJSON('detected-meta.json', {}).steamUser || null });

async function rescan() {
  const found = await detectAll();
  detected = found;
  writeJSON('detected-cache.json', found);
  writeJSON('detected-meta.json', { at: Date.now(), steamUser: steamInfo.user });
  return state();
}

function launch(g) {
  const l = g.id === 'roblox' ? { type: 'roblox' } : g.launch;
  // Steam: arranca escondido en la bandeja y abre el juego directo (igual lo actualiza antes si hace falta)
  const sm = l.type === 'url' && /^steam:\/\/rungameid\/(\d+)/.exec(l.url);
  if (sm) {
    const exe = steamInfo.exe || ['C:/Program Files (x86)/Steam/steam.exe', 'C:/Program Files/Steam/steam.exe'].find(p => fs.existsSync(p));
    if (exe) { const c = spawn(exe, ['-silent', '-applaunch', sm[1]], { detached: true, stdio: 'ignore' }); c.on('error', () => shell.openExternal(l.url)); return c.unref(); }
  }
  if (l.type === 'url') return shell.openExternal(l.url);
  // Roblox: la app de escritorio (RobloxPlayerBeta.exe más nuevo); si no está, la web
  if (l.type === 'roblox') {
    const exe = require('./detect').robloxPlayer();
    if (!exe) return shell.openExternal('https://www.roblox.com/home');
    const c = spawn(exe, [], { cwd: path.dirname(exe), detached: true, stdio: 'ignore' });
    c.on('error', () => shell.openExternal('https://www.roblox.com/home'));
    return c.unref();
  }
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
    ...(() => { const i = process.argv.indexOf('--size'); if (i < 0) return { width: 1320, height: 820 }; const [w, h] = process.argv[i + 1].split('x').map(Number); return { width: w, height: h }; })(), minWidth: 940, minHeight: 600, frame: false, show: false,
    backgroundColor: '#0c0c0e', title: 'Nexo', icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => { if (!shotMode && !process.argv.includes('--hidden')) win.show(); });
  win.on('maximize', () => win.webContents.send('maximized', true));
  win.on('unmaximize', () => win.webContents.send('maximized', false));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

// Modo captura (para pruebas): electron . --shot salida.png
const shotIdx = process.argv.indexOf('--shot');
const shotMode = shotIdx > -1;

// ---- Actualización automática de Nexo (desde GitHub Releases) ----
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
ipcMain.handle('update-install', () => autoUpdater.quitAndInstall(true, true));

// Si un paso del arranque falla, los demás siguen igual, y queda anotado en nexo-arranque.log
const step = (name, fn) => { try { fn(); } catch (e) { try { fs.appendFileSync(path.join(app.getPath('userData'), 'nexo-arranque.log'), `${new Date().toISOString()} ${app.getVersion()} ${name}: ${(e && e.stack) || e}\n`); } catch {} } };
app.whenReady().then(() => {
  step('atlas', () => require('./atlas_puerta')(app, () => win));   // apagada salvo en la PC con Atlas
  createWindow();
  step('tray', () => mo.setupTray());
  step('n18', () => n18.setup()); step('n111', () => n111.setup()); if (!shotMode) step('hotkeys', () => applyHotkeys());
  step('updater', () => setupUpdater());
  if (shotMode) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const zi = process.argv.indexOf('--size'); if (zi > -1) { const [w, h] = process.argv[zi + 1].split('x').map(Number); win.setContentSize(w, h); await new Promise(r => setTimeout(r, 800)); }
      const ti = process.argv.indexOf('--tab');
      if (ti > -1) { await win.webContents.executeJavaScript(`document.querySelector('[data-tab="${process.argv[ti + 1]}"]').click()`); await new Promise(r => setTimeout(r, 12000)); }
      const qi = process.argv.indexOf('--search');
      if (qi > -1) { await win.webContents.executeJavaScript(`(()=>{const q=document.querySelector('#q');q.value=${JSON.stringify(process.argv[qi + 1])};q.dispatchEvent(new Event('input'));})()`); await new Promise(r => setTimeout(r, 5000)); }
      const di = process.argv.indexOf('--detail');
      if (di > -1) { await win.webContents.executeJavaScript(`(()=>{const el=document.querySelector('.item[data-id="'+${JSON.stringify(process.argv[di + 1] || '')}+'"]')||document.querySelector('.item[data-id]');el&&el.click();})()`); await new Promise(r => setTimeout(r, 9000)); if (process.argv.includes('--scrolldetail')) { await win.webContents.executeJavaScript("document.querySelector('#detail').scrollTop=560"); await new Promise(r => setTimeout(r, 2500)); } }
      if (process.argv.includes('--bottom')) { await win.webContents.executeJavaScript("document.querySelector('#main').style.scrollBehavior='auto';document.querySelector('#main').scrollTop=1e5"); await new Promise(r => setTimeout(r, 1500)); }
      const ji = process.argv.indexOf('--js'); if (ji > -1) console.log('JS:', JSON.stringify(await win.webContents.executeJavaScript(process.argv[ji + 1])));
      for (let i = 0; i < 4; i++) { win.webContents.invalidate(); await new Promise(r => setTimeout(r, 350)); }
      const img = await win.webContents.capturePage(undefined, { stayHidden: true, stayAwake: true });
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
function launchById(id) {
  const g = games.get(id);
  if (!g) return false;
  launch(g);
  db.lastPlayed[id] = Date.now();
  db.playCount[id] = (db.playCount[id] || 0) + 1;
  save();
  if (db.settings.minimizeOnPlay) setTimeout(() => win && win.minimize(), 800);
  if (mo) mo.updateTray();
  return true;
}
ipcMain.handle('launch', (_e, id) => launchById(id));
// Fondo propio: una imagen de la PC detrás de toda la app
ipcMain.handle('pick-bg', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elegí una imagen de fondo', filters: [{ name: 'Imágenes', extensions: ['jpg', 'jpeg', 'png', 'webp'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return db.settings;
  const dest = file('fondo-' + Date.now() + path.extname(r.filePaths[0]));
  fs.copyFileSync(r.filePaths[0], dest);
  if (db.settings.bg && db.settings.bg !== dest) { try { fs.unlinkSync(db.settings.bg); } catch {} }
  db.settings.bg = dest; db.settings.bgUrl = pathToFileURL(dest).href; save();
  return db.settings;
});
ipcMain.handle('clear-bg', () => { if (db.settings.bg) { try { fs.unlinkSync(db.settings.bg); } catch {} } db.settings.bg = ''; db.settings.bgUrl = ''; save(); return db.settings; });
ipcMain.handle('open-update', (_e, id) => { const g = games.get(id); if (g && g.update) shell.openExternal(g.update.url); });
ipcMain.handle('override', (_e, id, patch) => {
  db.overrides[id] = { ...(db.overrides[id] || {}), ...patch };
  for (const k of Object.keys(db.overrides[id])) if (db.overrides[id][k] === null || db.overrides[id][k] === false || db.overrides[id][k] === '') delete db.overrides[id][k];
  save();
  return state();
});
ipcMain.handle('settings', (_e, patch) => { db.settings = { ...db.settings, ...patch }; save(); if (patch && 'discord' in patch) mo.refreshDiscord(); return db.settings; });
// Apps que corren dentro de Overwolf (CurseForge y otras): sus accesos directos abren Overwolf con "-launchapp <id>"
function overwolfApps() {
  const dirs = [path.join(app.getPath('appData'), 'Microsoft/Windows/Start Menu/Programs/Overwolf'), app.getPath('desktop')];
  const seen = new Set(), out = [];
  for (const d of dirs) {
    let files = []; try { files = fs.readdirSync(d).filter(f => /\.lnk$/i.test(f)); } catch {}
    for (const f of files) {
      try {
        const l = shell.readShortcutLink(path.join(d, f));
        const m = /-launchapp\s+(\S+)/i.exec(l.args || '');
        if (!m || !/overwolflauncher\.exe$/i.test(l.target || '') || seen.has(m[1])) continue;
        seen.add(m[1]);
        out.push({ id: m[1], name: f.replace(/\.lnk$/i, ''), exe: l.target, args: '-launchapp ' + m[1], iconFile: l.icon && fs.existsSync(l.icon) ? l.icon : '' });
      } catch {}
    }
  }
  return out;
}
ipcMain.handle('add-manual', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elegí el juego (.exe o acceso directo)', filters: [{ name: 'Juegos', extensions: ['exe', 'lnk', 'bat', 'url'] }], properties: ['openFile', 'noResolveAliases'] });
  if (r.canceled || !r.filePaths[0]) return null;
  let exe = r.filePaths[0], args = '', iconFile = '', lnkName = '';
  // Un acceso directo puede abrir un programa con instrucciones (por ejemplo CurseForge: Overwolf con "-launchapp ...").
  // Se guardan el programa, las instrucciones, el nombre y el ícono del acceso directo, no los del programa de fondo.
  if (/\.lnk$/i.test(exe)) {
    try {
      const l = shell.readShortcutLink(exe);
      lnkName = path.basename(exe).replace(/\.lnk$/i, '');
      args = l.args || '';
      if (l.icon && fs.existsSync(l.icon)) iconFile = l.icon;
      exe = l.target || exe;
    } catch {}
  }
  // Si Windows ya convirtió el acceso directo en Overwolf pelado, se busca el acceso directo de la app de Overwolf
  if (/overwolflauncher\.exe$/i.test(exe) && !args) {
    const found = overwolfApps();
    if (found.length === 1) ({ exe, args, iconFile, name: lnkName } = found[0]);
  }
  const base = path.basename(exe).replace(/\.[^.]+$/, '');
  const name = lnkName || (/^(game|launcher|start|play|bin|win64)$/i.test(base) ? path.basename(path.dirname(exe)).replace(/_+/g, ' ') : base.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'));
  const id = 'manual-' + Date.now().toString(36);
  db.manual.push({ id, name, exe, ...(args ? { args } : {}), ...(iconFile ? { iconFile } : {}) });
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
// ---- Cambiar imágenes de un juego: portada (cover), imagen ancha (hero) y logo ----
const ART_KEYS = { cover: ['coverUrl', 'cover'], hero: ['heroUrl', 'heroFile'], logo: ['logoUrl', 'logoFile'] };
ipcMain.handle('web-art', async (_e, id, kind) => {
  const g = games.get(id);
  if (!g || !ART_KEYS[kind]) return { error: 'nojuego' };
  try {
    const gid = await sgdbGameId(g);
    if (!gid) return { items: [] };
    const q = { cover: `/grids/game/${gid}?dimensions=600x900,342x482,660x930&types=static`, hero: `/heroes/game/${gid}?types=static`, logo: `/logos/game/${gid}?types=static` }[kind];
    const list = await sgdb(q) || [];
    return { items: list.slice(0, 48).map(x => ({ url: x.url, thumb: x.thumb || x.url })) };
  } catch (e) { return { error: e.message === 'clave' ? 'clave' : 'red' }; }
});
ipcMain.handle('set-web-art', (_e, id, kind, url) => {
  if (!ART_KEYS[kind]) return state();
  const o = db.overrides[id] = { ...(db.overrides[id] || {}) };
  const [urlKey, fileKey] = ART_KEYS[kind];
  if (kind === 'logo' && url === 'none') { delete o.logoUrl; delete o.logoFile; o.logoNone = true; }
  else if (url.startsWith('https://')) { o[urlKey] = url; delete o[fileKey]; if (kind === 'logo') delete o.logoNone; }
  save();
  return state();
});
ipcMain.handle('pick-art', async (_e, id, kind) => {
  if (!ART_KEYS[kind]) return null;
  const r = await dialog.showOpenDialog(win, { title: { cover: 'Elegí una portada', hero: 'Elegí una imagen ancha', logo: 'Elegí un logo (mejor PNG con fondo transparente)' }[kind], filters: [{ name: 'Imágenes', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const dir = file('covers'); fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, id.replace(/[^\w.-]/g, '_') + '-' + kind + '-' + Date.now() + path.extname(r.filePaths[0]));
  fs.copyFileSync(r.filePaths[0], dest);
  const o = db.overrides[id] = { ...(db.overrides[id] || {}) };
  const [urlKey, fileKey] = ART_KEYS[kind];
  o[fileKey] = dest; delete o[urlKey]; if (kind === 'logo') delete o.logoNone;
  save();
  return state();
});
ipcMain.handle('reset-art', (_e, id, kind) => {
  const o = db.overrides[id]; if (!o) return state();
  const kinds = kind ? [kind] : Object.keys(ART_KEYS);
  for (const k of kinds) { for (const key of ART_KEYS[k]) delete o[key]; if (k === 'logo') delete o.logoNone; }
  save();
  return state();
});
ipcMain.handle('web-covers', async (_e, id) => {
  const g = games.get(id);
  if (!g) return { error: 'nojuego' };
  try {
    const gid = await sgdbGameId(g);
    if (!gid) return { items: [] };
    const grids = await sgdb(`/grids/game/${gid}?dimensions=600x900,342x482,660x930&types=static`) || [];
    return { items: grids.slice(0, 40).map(x => ({ url: x.url, thumb: x.thumb || x.url })) };
  } catch (e) { return { error: e.message === 'clave' ? 'clave' : 'red' }; }
});
ipcMain.handle('set-web-cover', (_e, id, url) => {
  if (!/^https:\/\//.test(url)) return state();
  db.overrides[id] = { ...(db.overrides[id] || {}), coverUrl: url };
  delete db.overrides[id].cover;
  save();
  return state();
});
ipcMain.handle('set-sgdb-key', async (_e, key) => {
  db.settings.sgdbKey = String(key || '').trim();
  sgdbCache = {}; writeJSON('sgdb.json', sgdbCache);
  try { await sgdb('/search/autocomplete/minecraft'); } catch { db.settings.sgdbKey = ''; save(); return { ok: false }; }
  save();
  return { ok: true, state: await state() };
});

// ---- Copia de seguridad ----
ipcMain.handle('backup-save', async (_e, local) => {
  const day = new Date().toISOString().slice(0, 10);
  const r = await dialog.showSaveDialog(win, { title: 'Guardar copia de Nexo', defaultPath: path.join(app.getPath('documents'), `Nexo-copia-${day}.lobby`), filters: [{ name: 'Copia de Nexo', extensions: ['lobby'] }] });
  if (r.canceled || !r.filePath) return null;
  const images = {};
  for (const o of Object.values(db.overrides)) for (const k of ['cover', 'heroFile', 'logoFile']) if (o[k] && fs.existsSync(o[k])) images[path.basename(o[k])] = fs.readFileSync(o[k]).toString('base64');
  const { sgdbKey, ...settings } = db.settings;
  const loc = local && typeof local === 'object' ? Object.fromEntries(Object.entries(local).filter(([k, v]) => /^nexo-/.test(k) && typeof v === 'string' && v.length < 200000)) : {};
  fs.writeFileSync(r.filePath, JSON.stringify({ app: 'lobby', version: app.getVersion(), date: Date.now(), data: { ...db, settings }, images, local: loc }));
  return r.filePath;
});
ipcMain.handle('backup-restore', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elegí una copia de Nexo', filters: [{ name: 'Copia de Nexo', extensions: ['lobby', 'json'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  let b; try { b = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); } catch { return { error: true }; }
  if (!b || b.app !== 'lobby' || !b.data) return { error: true };
  const dir = file('covers'); fs.mkdirSync(dir, { recursive: true });
  for (const [name, data] of Object.entries(b.images || {})) fs.writeFileSync(path.join(dir, path.basename(name)), Buffer.from(data, 'base64'));
  // Antes de reemplazar, queda una copia de lo que había (no se borra nunca)
  try { const t = new Date(), pad = n => String(n).padStart(2, '0'); fs.writeFileSync(file(`library.antes-de-restaurar-${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}-${pad(t.getHours())}${pad(t.getMinutes())}.json`), JSON.stringify(db)); } catch {}
  const d = b.data;
  for (const o of Object.values(d.overrides || {})) for (const k of ['cover', 'heroFile', 'logoFile']) if (o[k]) o[k] = path.join(dir, path.basename(o[k]));
  db = { overrides: {}, manual: [], lastPlayed: {}, playCount: {}, ...d, settings: { ...DEFAULT_SETTINGS, ...(d.settings || {}), sgdbKey: db.settings.sgdbKey || '' } };
  save();
  return { ...state(), local: b.local && typeof b.local === 'object' ? b.local : {} };
});

// ---- Detalle del juego: info de la tienda + logros reales ----
const detailCache = new Map();
const xmlTag = (x, t) => { const m = new RegExp('<' + t + String.raw`>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?</` + t + '>').exec(x); return m ? m[1].trim() : ''; };
const stripHtml = h => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
async function getJSON(url, headers) { const r = await fetch(url, { headers, signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status); return r.json(); }

// ---- Traducción al español (lo que Steam solo tiene en inglés) ----
const trCache = readJSON('translations.json', {});
let trDirty = null;
async function toSpanish(texts) {
  const uniq = [...new Set(texts.filter(t => t && t.trim() && !(t in trCache)))];
  // Traduce en tandas chicas para no pasarse del largo de URL
  for (let i = 0; i < uniq.length;) {
    const batch = [];
    let len = 0;
    while (i < uniq.length && (batch.length === 0 || len + uniq[i].length < 1500)) { len += uniq[i].length + 1; batch.push(uniq[i++].replace(/\s*\n+\s*/g, ' ')); }
    try {
      const j = await getJSON('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=' + encodeURIComponent(batch.join('\n')));
      const out = (j[0] || []).map(x => x[0]).join('').split('\n');
      // Una tanda con idiomas mezclados se detecta como uno solo: en ese caso se traduce cada texto por separado
      if (batch.length > 1 && (j[2] === 'es' || out.length !== batch.length)) {
        for (const t of batch) {
          try {
            const one = await getJSON('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=' + encodeURIComponent(t));
            trCache[t] = one[2] === 'es' ? t : ((one[0] || []).map(x => x[0]).join('').trim() || t);
          } catch {}
        }
        continue;
      }
      if (j[2] === 'es') { batch.forEach(t => { trCache[t] = t; }); continue; }
      if (out.length === batch.length) batch.forEach((t, k) => { trCache[t] = out[k].trim() || t; });
    } catch {}
  }
  clearTimeout(trDirty); trDirty = setTimeout(() => writeJSON('translations.json', trCache), 500);
  return t => (t && (trCache[t] || trCache[t.replace(/\s*\n+\s*/g, ' ')])) || t;
}
async function steamStore(appId) {
  const j = await getJSON(`https://store.steampowered.com/api/appdetails?appids=${appId}&l=spanish&cc=AR`);
  const d = j[appId] && j[appId].success && j[appId].data;
  if (!d) return null;
  return {
    description: stripHtml(d.short_description),
    genres: (d.genres || []).map(x => x.description).slice(0, 4),
    developers: d.developers || [], publishers: d.publishers || [],
    release: d.release_date && d.release_date.date || '',
    metacritic: d.metacritic && d.metacritic.score || null,
    screenshots: (d.screenshots || []).slice(0, 6).map(x => x.path_full),
    totalAchievements: d.achievements && d.achievements.total || 0,
    url: `https://store.steampowered.com/app/${appId}`,
  };
}
const achDisk = readJSON('achievements.json', {});
async function steamAchievements(appId) {
  const r = await steamAchievementsLive(appId);
  if (r.status === 'ok') { achDisk[appId] = { ...r, savedAt: Date.now() }; writeJSON('achievements.json', achDisk); }
  else if (r.status === 'error' && achDisk[appId]) return { ...achDisk[appId], stale: true };
  return r;
}
async function steamAchievementsLive(appId) {
  const user = steamInfo.user || readJSON('detected-meta.json', {}).steamUser;
  if (!user) return { status: 'nouser' };
  // Steam redirige al perfil cuando el juego no tiene logros, y a otra URL (ej. CS2 → /stats/CSGO) cuando la página está en otro lado
  let xml = '', url = `https://steamcommunity.com/profiles/${user.id64}/stats/${appId}/achievements/?xml=1&l=spanish`;
  for (let i = 0; i < 4 && !/<playerstats>|<error>/.test(xml); i++) {
    try {
      const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
      if (r.status >= 300 && r.status < 400) {
        const loc = new URL(r.headers.get('location') || '', url);
        if (!/\/stats\//.test(loc.pathname)) return { status: 'none' };
        loc.searchParams.set('xml', '1'); loc.searchParams.set('l', 'spanish'); url = loc.href; continue;
      }
      xml = r.ok ? await r.text() : '';
    } catch { xml = ''; }
    if (!xml) await new Promise(r => setTimeout(r, 1200));
  }
  if (!/<playerstats>|<error>/.test(xml)) return { status: 'error' };
  if (/<privacyState>\s*(private|friendsonly)/i.test(xml) || /<error>.*(private|privad)/i.test(xml)) return { status: 'private' };
  const blocks = xml.match(/<achievement[\s>][\s\S]*?<\/achievement>/g);
  if (!blocks) return { status: 'none' };
  let pct = {};
  try {
    const g = await getJSON(`https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${appId}`);
    for (const a of (g.achievementpercentages && g.achievementpercentages.achievements) || []) pct[String(a.name).toLowerCase()] = Number(a.percent);
  } catch {}
  const list = blocks.map(b => {
    const api = xmlTag(b, 'apiname').toLowerCase();
    return {
      name: xmlTag(b, 'name'), desc: xmlTag(b, 'description'),
      icon: xmlTag(b, 'iconClosed'), iconLocked: xmlTag(b, 'iconOpen'),
      unlocked: /closed="1"/.test(b), unlockTime: Number(xmlTag(b, 'unlockTimestamp')) * 1000 || 0,
      percent: api in pct ? pct[api] : null,
    };
  });
  list.sort((a, b) => (b.unlocked - a.unlocked) || (b.unlockTime - a.unlockTime) || ((b.percent ?? 0) - (a.percent ?? 0)));
  return { status: 'ok', list, unlocked: list.filter(a => a.unlocked).length, total: list.length };
}
// ---- Duración: horas promedio que tarda la gente en cada juego, desde la API oficial de RAWG ----
const RAWG_KEY = '600533ced8cb4baa90491f9d53d79ba4'; // clave pública de RAWG para todos los usuarios de Nexo (rawg.io/apidocs)
const rawgKey = () => db.settings.rawgKey || RAWG_KEY;
const durCache = readJSON('durations.json', {});
async function duration(name) {
  const key = rawgKey(); if (!key || !name) return null;
  const k = norm(name);
  if (durCache[k] && Date.now() - durCache[k].at < 30 * 864e5) return durCache[k].v;
  try {
    const j = await getJSON(`https://api.rawg.io/api/games?key=${encodeURIComponent(key)}&search=${encodeURIComponent(name)}&search_precise=true&page_size=8`);
    const list = j.results || [];
    const hit = list.find(x => norm(x.name) === k) || list.find(x => norm(x.name).startsWith(k) || k.startsWith(norm(x.name)));
    const v = hit && hit.playtime > 0 ? { hours: hit.playtime, name: hit.name, url: `https://rawg.io/games/${hit.slug}` } : null;
    durCache[k] = { at: Date.now(), v }; writeJSON('durations.json', durCache);
    return v;
  } catch { return null; }
}
ipcMain.handle('rawg-test', async (_e, key) => {
  try { const j = await getJSON(`https://api.rawg.io/api/games?key=${encodeURIComponent(key)}&page_size=1`); return !!j.results; } catch { return false; }
});

ipcMain.handle('details', async (_e, id) => {
  const g = games.get(id);
  if (!g) return null;
  if (detailCache.has(id)) return detailCache.get(id);
  const sid = g.source === 'steam' ? g.id.replace('steam-', '') : (/steam\/apps\/(\d+)\//.exec([g.cover, g.coverAlt, g.hero].join(' ')) || [])[1];
  const out = { appId: sid || null, info: null, achievements: { status: g.source === 'steam' ? 'loading' : 'unsupported' } };
  const [info, ach, dur] = await Promise.all([
    sid ? steamStore(sid).catch(() => null) : null,
    g.source === 'steam' ? steamAchievements(sid) : null,
    duration(g.originalName || g.name),
  ]);
  out.duration = dur;
  // Traducir lo que venga en inglés
  try {
    const texts = [];
    if (info && info.description) texts.push(info.description);
    if (ach && ach.list) ach.list.forEach(a => texts.push(a.name, a.desc));
    if (texts.length) {
      const t = await toSpanish(texts);
      if (info) info.description = t(info.description);
      if (ach && ach.list) ach.list.forEach(a => { a.name = t(a.name); a.desc = t(a.desc); });
    }
  } catch {}
  out.info = info;
  if (ach) out.achievements = ach;
  if (info && (!ach || ach.status !== 'error')) detailCache.set(id, out);
  return out;
});

ipcMain.handle('open-folder', (_e, id) => { const g = games.get(id); if (g && g.dir) shell.openPath(g.dir); });
ipcMain.handle('win', (_e, a) => {
  if (a === 'min') win.minimize();
  else if (a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (a === 'close') win.close();
  else if (a === 'fullscreen') win.setFullScreen(!win.isFullScreen());
  else if (a === 'exit-fullscreen') win.setFullScreen(false);
});
ipcMain.handle('open-external', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });

// ================= Sin instalar (juegos de tu cuenta de Steam) =================
const ownedMeta = readJSON('owned-meta.json', {});
const SKIP_IDS = new Set(['228980', '431960', '1812620', '1070560', '1391110', '1628350', '250820', '1493710', '2180100', '1826330']);
async function appBasic(id) {
  const c = ownedMeta[id];
  if (c && c.type !== 'error' && Date.now() - c.at < 14 * 864e5) return c;
  try {
    const j = await getJSON(`https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic&l=spanish&cc=AR`);
    const d = j[id] && j[id].success && j[id].data;
    ownedMeta[id] = { at: Date.now(), type: d ? d.type : 'unknown', name: d ? d.name : '', header: d ? d.header_image : '' };
  } catch { return { type: 'error' }; }
  return ownedMeta[id];
}
ipcMain.handle('owned', async () => {
  if (!steamInfo.user) { try { await detectAll(); } catch {} }
  if (!steamInfo.user) return { status: 'nosteam', games: [] };
  const apps = steamInfo.apps || {};
  const ids = new Set(Object.keys(apps).filter(k => /^\d+$/.test(k)));
  try { for (const f of fs.readdirSync(steamInfo.libcache)) { const m = /^(\d+)\.json$/.exec(f); if (m) ids.add(m[1]); } } catch {}
  const todo = [...ids].filter(id => !steamInfo.installed.has(id) && !SKIP_IDS.has(id));
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < todo.length) {
      const id = todo[i++];
      const b = await appBasic(id);
      if (b.type !== 'game') continue;
      const a = apps[id] || {};
      const pick = k => a[k] ?? a[k.toLowerCase()];
      const cdn = `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}`;
      out.push({ appId: id, name: b.name, cover: `${cdn}/library_600x900.jpg`, coverAlt: b.header || `${cdn}/header.jpg`,
        playtimeMin: Number(pick('Playtime')) || 0, lastPlayed: (Number(pick('LastPlayed')) || 0) * 1000 });
    }
  }));
  writeJSON('owned-meta.json', ownedMeta);
  out.sort((a, b) => (b.lastPlayed - a.lastPlayed) || a.name.localeCompare(b.name, 'es'));
  return { status: 'ok', games: out };
});
ipcMain.handle('steam-open', (_e, kind, id) => {
  if (!/^\d+$/.test(String(id)) || !['install', 'store'].includes(kind)) return;
  shell.openExternal(`steam://${kind}/${id}`);
});

// ================= Epic Games: tu biblioteca =================
// Iniciás sesión en la página oficial de Epic (Nexo nunca ve la contraseña); se guarda solo el token, cifrado con Windows.
const EPIC_ID = '34a02cf8f4414e29b15921876da36f9a';
const EPIC_CLIENT = EPIC_ID + ':daafbccc737745039dffe53d94fc76cf'; // cliente público del launcher de Epic (el mismo que usan Legendary y Heroic)
const EPIC_PART = 'persist:epic-login';
let epicAuth;
function epicLoad() {
  if (epicAuth !== undefined) return epicAuth;
  try { const b = fs.readFileSync(file('epic-auth.bin')); epicAuth = JSON.parse(safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : b.toString()); }
  catch { epicAuth = null; }
  return epicAuth;
}
function epicSave(a) {
  epicAuth = a;
  if (!a) { try { fs.unlinkSync(file('epic-auth.bin')); } catch {} return; }
  const txt = JSON.stringify(a);
  fs.writeFileSync(file('epic-auth.bin'), safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(txt) : txt);
}
async function epicToken(body) {
  const r = await fetch('https://account-public-service-prod03.ol.epicgames.com/account/api/oauth/token', {
    method: 'POST', signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'basic ' + Buffer.from(EPIC_CLIENT).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...body, token_type: 'eg1' }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) { const e = new Error(j.errorMessage || 'Epic rechazó el inicio de sesión'); e.rejected = true; throw e; }
  return { access: j.access_token, refresh: j.refresh_token, account: j.account_id, name: j.displayName || '', expires: Date.parse(j.expires_at) || Date.now() + 3600e3 };
}
// Devuelve una sesión válida, 'login' si hay que conectar la cuenta u 'offline' si Epic no respondió
async function epicSession() {
  const a = epicLoad();
  if (!a) return 'login';
  if (Date.now() < a.expires - 120e3) return a;
  try { const n = await epicToken({ grant_type: 'refresh_token', refresh_token: a.refresh }); epicSave(n); return n; }
  catch (e) { if (e.rejected) { epicSave(null); return 'login'; } return 'offline'; }
}
ipcMain.handle('epic-status', () => { const a = epicLoad(); return a ? { connected: true, name: a.name } : { connected: false }; });
ipcMain.handle('epic-logout', async () => { epicSave(null); epicLib = null; try { await session.fromPartition(EPIC_PART).clearStorageData(); } catch {} });
ipcMain.handle('epic-login', () => new Promise(resolve => {
  const w = new BrowserWindow({ parent: win, modal: true, width: 520, height: 780, autoHideMenuBar: true, backgroundColor: '#121212', title: 'Iniciar sesión en Epic Games',
    webPreferences: { partition: EPIC_PART, contextIsolation: true, nodeIntegration: false } });
  w.webContents.setUserAgent(w.webContents.getUserAgent().replace(/\s(Electron|lobby)\/\S+/gi, ''));
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  const redirect = `https://www.epicgames.com/id/api/redirect?clientId=${EPIC_ID}&responseType=code`;
  w.loadURL('https://www.epicgames.com/id/login?redirectUrl=' + encodeURIComponent(redirect));
  let done = false;
  const finish = v => { if (done) return; done = true; resolve(v); if (!w.isDestroyed()) w.close(); };
  w.webContents.on('did-finish-load', async () => {
    if (!/\/id\/api\/redirect/.test(w.webContents.getURL())) return;
    let code = null;
    try { code = JSON.parse(await w.webContents.executeJavaScript('document.body.innerText')).authorizationCode; } catch {}
    if (!code) { w.loadURL('https://www.epicgames.com/id/login?redirectUrl=' + encodeURIComponent(redirect)); return; }
    try { epicSave(await epicToken({ grant_type: 'authorization_code', code })); epicLib = null; finish({ ok: true, name: epicAuth.name }); }
    catch (e) { finish({ ok: false, error: e.message }); }
  });
  w.on('closed', () => finish({ ok: false, cancelled: true }));
}));
const epicMeta = readJSON('epic-meta.json', {});
let epicLib = null;
ipcMain.handle('epic-owned', async () => {
  if (epicLib && Date.now() - epicLib.at < 10 * 60e3) return epicLib.res;
  const a = await epicSession();
  if (typeof a === 'string') return { status: a, games: [] };
  const H = { Authorization: 'bearer ' + a.access };
  try {
    const recs = []; let cursor = '';
    for (let n = 0; n < 30; n++) {
      const j = await getJSON('https://library-service.live.use1a.on.epicgames.com/library/api/public/items?includeMetadata=true' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''), H);
      recs.push(...(j.records || []));
      cursor = j.responseMetadata && j.responseMetadata.nextCursor;
      if (!cursor) break;
    }
    const apps = recs.filter(r => r.appName && r.namespace && r.catalogItemId && r.namespace !== 'ue' && !/^UE_/.test(r.appName));
    // Nombre, portada y tipo de cada ítem, desde el catálogo de Epic (se guarda para no pedirlo de nuevo)
    const byNs = {};
    for (const r of apps) if (!epicMeta[r.catalogItemId]) (byNs[r.namespace] = byNs[r.namespace] || []).push(r.catalogItemId);
    const jobs = Object.entries(byNs); let i = 0;
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (i < jobs.length) {
        const [ns, ids] = jobs[i++];
        for (let k = 0; k < ids.length; k += 40) {
          try {
            const q = ids.slice(k, k + 40).map(id => 'id=' + id).join('&');
            const j = await getJSON(`https://catalog-public-service-prod06.ol.epicgames.com/catalog/api/shared/namespace/${ns}/bulk/items?${q}&includeDLCDetails=true&includeMainGameDetails=true&country=AR&locale=es-ES`, H);
            for (const [id, it] of Object.entries(j)) {
              const img = t => ((it.keyImages || []).find(x => x.type === t) || {}).url || '';
              const cats = (it.categories || []).map(c => c.path);
              epicMeta[id] = { at: Date.now(), name: it.title || '', tall: img('DieselGameBoxTall') || img('OfferImageTall'), wide: img('DieselGameBox') || img('OfferImageWide') || img('Thumbnail'),
                game: !it.mainGameItem && (cats.includes('games') || cats.includes('applications')) && !cats.includes('addons') && !cats.includes('digitalextras') };
            }
          } catch {}
        }
      }
    }));
    writeJSON('epic-meta.json', epicMeta);
    let play = {};
    try { for (const p of await getJSON(`https://library-service.live.use1a.on.epicgames.com/library/api/public/playtime/account/${a.account}/all`, H)) play[p.artifactId] = Number(p.totalTime) || 0; } catch {}
    const installed = [...games.values()].filter(g => g.source === 'epic');
    const isInstalled = (r, m) => installed.some(g => g.id === 'epic-' + r.appName || norm(g.name) === norm(m.name));
    const seen = new Set(), out = [];
    for (const r of apps) {
      const m = epicMeta[r.catalogItemId];
      if (!m || !m.game || !m.name || seen.has(r.catalogItemId) || isInstalled(r, m)) continue;
      seen.add(r.catalogItemId);
      out.push({ store: 'epic', key: `${r.namespace}%3A${r.catalogItemId}%3A${r.appName}`, name: m.name, cover: m.tall || m.wide, coverAlt: m.wide || m.tall, playtimeMin: Math.round((play[r.appName] || 0) / 60) });
    }
    out.sort((x, y) => (y.playtimeMin - x.playtimeMin) || x.name.localeCompare(y.name, 'es'));
    const res = { status: 'ok', name: a.name, games: out };
    epicLib = { at: Date.now(), res };
    return res;
  } catch { return { status: 'offline', games: [] }; }
});
ipcMain.handle('epic-install', (_e, key) => {
  if (!/^[\w.-]+%3A[\w.-]+%3A[\w.-]+$/.test(String(key))) return;
  shell.openExternal(`com.epicgames.launcher://apps/${key}?action=install`);
});

// ================= Ubisoft Connect: juegos de tu cuenta (desde la caché de la app) =================
const ubi = require('./ubisoft');
function ubiLauncherDir() {
  const cands = [];
  try {
    const out = require('child_process').execFileSync('reg', ['query', String.raw`HKLM\SOFTWARE\WOW6432Node\Ubisoft\Launcher`, '/v', 'InstallDir'], { encoding: 'utf8', windowsHide: true });
    const m = /InstallDir\s+REG_SZ\s+(.+)/.exec(out); if (m) cands.push(m[1].trim());
  } catch {}
  cands.push('C:/Program Files (x86)/Ubisoft/Ubisoft Game Launcher', 'C:/Program Files/Ubisoft/Ubisoft Game Launcher');
  return cands.find(d => fs.existsSync(path.join(d, 'upc.exe')) || fs.existsSync(path.join(d, 'UbisoftConnect.exe'))) || cands.find(d => fs.existsSync(d)) || null;
}
ipcMain.handle('ubi-owned', async () => {
  const dir = ubiLauncherDir();
  if (!dir) return { status: 'nolauncher', games: [] };
  // Las versiones nuevas de Ubisoft Connect guardan la caché en %LOCALAPPDATA%, las viejas junto al programa
  const bases = [path.join(process.env.LOCALAPPDATA || '', 'Ubisoft Game Launcher'), dir];
  let list = null;
  for (const b of bases) { try { list = ubi.readConfigurations(b); break; } catch {} }
  const loggedIn = bases.some(b => { try { return fs.readdirSync(path.join(b, 'cache', 'ownership')).length > 0; } catch { return false; } });
  if (!list) return { status: loggedIn ? 'nocache' : 'nologin', games: [] };
  const installed = [...games.values()].filter(g => g.source === 'ubisoft');
  const seen = new Set(), out = [];
  for (const g of list) {
    if (!g.startGame || g.thirdParty || g.ulc || !g.name || /^[A-Z0-9_]+$/.test(g.name)) continue;
    const n = norm(g.name);
    if (seen.has(n) || installed.some(x => x.id === 'ubisoft-' + g.uplayId || norm(x.name) === n)) continue;
    seen.add(n);
    out.push({ store: 'ubisoft', uplayId: g.uplayId, name: g.name, cover: '', coverAlt: g.thumb ? ubi.ASSETS + g.thumb : '', playtimeMin: 0 });
  }
  // Portadas verticales de SteamGridDB (las de Ubisoft son horizontales)
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < out.length) { const g = out[i++]; const art = await sgdbArt({ name: g.name, id: 'ubi-' + g.uplayId, source: 'ubisoft' }); g.cover = (art && art.cover) || g.coverAlt; }
  }));
  out.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return { status: 'ok', games: out };
});
ipcMain.handle('ubi-open', (_e, kind, id) => {
  if (!/^\d+$/.test(String(id))) return;
  shell.openExternal(kind === 'install' ? `uplay://install/${id}` : 'uplay://');
});

// ================= Xbox: juegos de tu cuenta (historial de Xbox Live) =================
const xb = require('./xbox')({ BrowserWindow, safeStorage, session, shell, file, getWin: () => win });
ipcMain.handle('xbox-status', () => xb.status());
ipcMain.handle('xbox-login', () => xb.login());
ipcMain.handle('xbox-logout', () => xb.logout());
ipcMain.handle('xbox-owned', () => xb.owned(new Set([...games.values()].filter(g => g.source === 'xbox').map(g => g.id.slice(5).toLowerCase()))));
ipcMain.handle('xbox-install', (_e, productId, pfn) => {
  if (/^[A-Z0-9]{12}$/i.test(String(productId))) return shell.openExternal('msxbox://game/?productId=' + productId);
  if (/^[\w.-]+_[a-z0-9]+$/i.test(String(pfn))) return shell.openExternal('ms-windows-store://pdp/?PFN=' + pfn);
});

// ================= Extras: Mi PC, horas, espacio, deseados, avisos, amigos =================
// La versión de prueba (electron.exe) usa otro id para que Windows no le ponga el ícono del átomo a Nexo
if (process.platform === 'win32') app.setAppUserModelId(app.isPackaged ? 'com.lobby.launcher' : 'com.lobby.launcher.dev');
const ex = require('./extras')({ ipcMain, shell, Notification, readJSON, writeJSON, getGames: () => games, getDb: () => db, save, steamInfo, getWin: () => win,
  arsRate: () => arsRate().catch(() => null), getJSON, epicFree: () => epicFree() });
// Ícono del reloj, Discord, novedades, capturas y juegos en común
var mo = require('./more')({ app, ipcMain, shell, getWin: () => win, getGames: () => games, getDb: () => db, save, steamInfo, getJSON, toSpanish,
  launchById, overwolfApps, readJSON, writeJSON, iconPath: path.join(__dirname, 'assets', 'icon.png'), shotMode, playing: () => ex.playing(), state: () => state(),
  squareArt: async g => { const gid = await sgdbGameId(g); return gid ? (await sgdb(`/grids/game/${gid}?dimensions=512x512,1024x1024&types=static`) || []).slice(0, 24).map(x => ({ url: x.url, thumb: x.thumb || x.url })) : []; } });
require('./nexo112')({ ipcMain, getJSON, readJSON, writeJSON });
// Emojis propios: si el usuario pone PNG en <datos>/emoji con estos nombres, el Replay usa esos
const EMOJI_KEYS = { clapper: '🎬', soccer: '⚽', note: '🎵', tv: '📺', plane: '✈️', sleep: '😴', trophy: '🏆', heart: '💛', fire: '🔥', boom: '💥', brain: '🧠', dagger: '🗡️', brick: '🧱', compass: '🧭', game: '🎮', crown: '👑' };
ipcMain.handle('emoji-own', () => {
  const dir = path.join(dataDir(), 'emoji'), out = {};
  try {
    fs.mkdirSync(dir, { recursive: true });
    const help = path.join(dir, 'LEEME.txt');
    if (!fs.existsSync(help)) fs.writeFileSync(help, 'Poné acá imágenes PNG con estos nombres y el Replay las usa en lugar de los emojis que trae Nexo:\r\n\r\n' + Object.entries(EMOJI_KEYS).map(([k, e]) => `${k}.png   ${e}`).join('\r\n') + '\r\n\r\nLo ideal: cuadradas, con fondo transparente, de 160x160 o más.\r\n');
    for (const k of Object.keys(EMOJI_KEYS)) { const f = path.join(dir, k + '.png'); if (fs.existsSync(f)) out[k] = require('url').pathToFileURL(f).href + '?v=' + Math.round(fs.statSync(f).mtimeMs); }
  } catch {}
  return out;
});
// Emojis propios para el chat: <datos>/emoji/chat/1f602.png (código del emoji). Nexo no trae ninguno: los pone cada uno.
ipcMain.handle('emoji-chat', () => {
  const dir = path.join(dataDir(), 'emoji', 'chat'), out = {};
  try {
    fs.mkdirSync(dir, { recursive: true });
    const help = path.join(dir, 'LEEME.txt');
    if (!fs.existsSync(help)) fs.writeFileSync(help, 'Poné acá imágenes PNG de emojis y el chat de Nexo las usa en lugar de los emojis normales.\r\nEl nombre de cada archivo es el código del emoji en minúscula, por ejemplo:\r\n  1f602.png   (cara llorando de risa)\r\n  2764-fe0f.png   (corazón rojo)\r\n  1f44d.png   (pulgar arriba)\r\nSolo las ves vos en tu Nexo.\r\n');
    for (const f of fs.readdirSync(dir)) { const m = f.toLowerCase().match(/^([0-9a-f]{2,6}(?:[-_][0-9a-f]{2,6})*)\.(png|webp)$/); if (m) out[m[1].replace(/_/g, '-')] = require('url').pathToFileURL(path.join(dir, f)).href; }
  } catch {}
  return out;
});
const n111 = require('./nexo111')({ ipcMain, shell, getWin: () => win, getGames: () => games, getDb: () => db, save, steamInfo, getJSON, readJSON, writeJSON, steamToken: () => mo.steamToken(), steamAchievements, getAchDisk: () => achDisk, shotMode });
require('./nexo110')({ ipcMain, getGames: () => games, getDb: () => db, steamInfo, getJSON, readJSON, writeJSON, steamToken: () => mo.steamToken() });
ipcMain.handle('playing-now', () => { try { return ex.playing().map(id => { const g = games.find(x => x.id === id); return g ? { id, name: g.name, source: g.source } : null; }).filter(Boolean); } catch { return []; } });
// Chat: compartir pantalla. El usuario elige la pantalla o ventana en Nexo y acá se entrega esa
let screenPick = null;
ipcMain.handle('screen-sources', async () => {
  const list = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 320, height: 180 }, fetchWindowIcons: true });
  return list.filter(s => s.name && s.name !== 'Nexo').map(s => ({ id: s.id, name: s.id.startsWith('screen') ? (list.filter(x => x.id.startsWith('screen')).length > 1 ? s.name : 'Pantalla completa') : s.name, thumb: s.thumbnail.toDataURL(), icon: s.appIcon && !s.appIcon.isEmpty() ? s.appIcon.toDataURL() : null }));
});
ipcMain.handle('screen-pick', (_e, id) => { screenPick = String(id || ''); return true; });
app.whenReady().then(() => session.defaultSession.setDisplayMediaRequestHandler(async (req, cb) => {
  try { const all = await desktopCapturer.getSources({ types: ['screen', 'window'] }); const s = all.find(x => x.id === screenPick); cb(s ? (req.audioRequested && process.platform === 'win32' ? { video: s, audio: 'loopback' } : { video: s }) : {}); } catch { cb({}); }
}));
// Descargas en vivo (con --dllib <carpeta> se suma una biblioteca de prueba)
const dlLibArg = shotMode ? process.argv.indexOf('--dllib') : -1;
require('./nexo115')({ ipcMain, shell, getWin: () => win, steamInfo, extraLibs: dlLibArg > -1 ? [process.argv[dlLibArg + 1]] : [] });
const n18 = require('./nexo18')({ app, ipcMain, shell, getWin: () => win, getGames: () => games, getDb: () => db, save, shotMode });
const n122 = require('./nexo122')({ app, ipcMain, shell, dialog, getWin: () => win, getDb: () => db, save, dataDir, shotMode });

/* ---------- Atajos de teclado (se pueden cambiar en Ajustes) ---------- */
const HK_DEFAULT = { show: 'Control+Alt+N', overlay: 'Control+Alt+O', panel: 'Control+Alt+G', clip: 'Control+Alt+R' };
const hotkeys = () => ({ ...HK_DEFAULT, ...((db.settings && db.settings.hotkeys) || {}) });
function applyHotkeys() {
  const { globalShortcut } = require('electron');
  globalShortcut.unregisterAll();
  const acts = { show: n18.toggleMain, overlay: n18.toggleOverlay, panel: n111.openPanel, clip: n122.clipHotkey }, res = {}, hk = hotkeys();
  for (const k of Object.keys(acts)) {
    if (!hk[k]) { res[k] = 'off'; continue; }
    try { res[k] = globalShortcut.register(hk[k], acts[k]) ? 'ok' : 'busy'; } catch { res[k] = 'bad'; }
  }
  return res;
}
const HK_RE = /^(?:(?:Control|Alt|Shift|Super)\+){1,3}(?:[A-Z0-9]|F(?:[1-9]|1[0-9]|2[0-4])|Space|Tab|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Up|Down|Left|Right|Plus|Minus|=|,|\.|\/|;|'|\[|\]|\\|`)$/;
ipcMain.handle('hotkeys-get', () => ({ keys: hotkeys(), defaults: HK_DEFAULT }));
ipcMain.handle('hotkeys-pause', () => { require('electron').globalShortcut.unregisterAll(); return true; });
ipcMain.handle('hotkeys-resume', () => applyHotkeys());
ipcMain.handle('hotkeys-set', (_e, patch) => {
  const cur = { ...((db.settings && db.settings.hotkeys) || {}) };
  for (const [k, v] of Object.entries(patch || {})) {
    if (!(k in HK_DEFAULT)) continue;
    if (v === null) delete cur[k]; else if (v === '' || HK_RE.test(String(v))) cur[k] = String(v);
  }
  db.settings = { ...db.settings, hotkeys: cur }; save();
  return { keys: hotkeys(), res: shotMode ? {} : applyHotkeys() };
});

// ================= Tienda: precios en pesos con impuestos (como Steamcito) =================
let rateCache = null;
async function arsRate() {
  if (rateCache && Date.now() - rateCache.at < 15 * 60e3) return rateCache;
  // Misma fuente que Steamcito: su curador de Steam publica "cotización|impuesto|nombre|fecha" (la cotización ya trae el IVA)
  try {
    const j = await getJSON('https://store.steampowered.com/curator/45349538/ajaxgetfilteredrecommendations/?query&start=0&count=10');
    const rows = [...String(j.results_html || '').matchAll(/recommendation_desc">([\s\S]*?)<\/div>/g)].map(m => m[1].trim().split('|'));
    const t = rows.find(r => /tarjeta/i.test(r[2] || ''));
    if (t && Number(t[0]) > 0) return (rateCache = { at: Date.now(), rate: Number(t[0]), iva: Number(t[1]) || 0, source: 'Steamcito', updated: Number(t[3]) || Date.now() });
  } catch {}
  try {
    const o = await getJSON('https://dolarapi.com/v1/dolares/oficial');
    return (rateCache = { at: Date.now(), rate: Math.round(o.venta * 1.21 * 100) / 100, iva: 21, source: 'dólar oficial + IVA', updated: Date.parse(o.fechaActualizacion) || Date.now() });
  } catch {}
  return rateCache;
}
const cents = n => (Number(n) || 0) / 100;
function steamItem(x) {
  return { kind: 'steam', id: String(x.id), name: x.name, img: x.large_capsule_image || x.header_image || `https://cdn.cloudflare.steamstatic.com/steam/apps/${x.id}/header.jpg`,
    currency: x.currency || 'USD', final: cents(x.final_price), initial: cents(x.original_price || x.final_price), discount: x.discount_percent || 0,
    until: x.discount_expiration ? x.discount_expiration * 1000 : 0 };
}
async function epicFree() {
  try {
    const j = await getJSON('https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=es-ES&country=AR&allowCountries=AR');
    const els = (((j.data || {}).Catalog || {}).searchStore || {}).elements || [];
    return els.map(e => {
      const now = (((e.promotions || {}).promotionalOffers || [])[0] || {}).promotionalOffers || [];
      const next = (((e.promotions || {}).upcomingPromotionalOffers || [])[0] || {}).promotionalOffers || [];
      const live = now.find(o => (o.discountSetting || {}).discountPercentage === 0);
      const soon = next.find(o => (o.discountSetting || {}).discountPercentage === 0);
      if (!live && !soon) return null;
      const img = (e.keyImages || []).find(k => /OfferImageWide|DieselStoreFrontWide/.test(k.type)) || (e.keyImages || [])[0] || {};
      const slug = e.productSlug || ((e.catalogNs || {}).mappings || [])[0]?.pageSlug || e.urlSlug;
      return { kind: 'epic', id: e.id, name: e.title, img: img.url || '', free: !!live, from: Date.parse((live || soon).startDate), until: Date.parse((live || soon).endDate),
        url: slug ? `https://store.epicgames.com/es-ES/p/${slug}` : 'https://store.epicgames.com/es-ES/free-games' };
    }).filter(Boolean);
  } catch { return []; }
}
let storeCache = null;
ipcMain.handle('store', async (_e, force) => {
  if (!force && storeCache && Date.now() - storeCache.at < 10 * 60e3) return { ...storeCache, rate: await arsRate() };
  const [rate, feat, epic] = await Promise.all([arsRate(), getJSON('https://store.steampowered.com/api/featuredcategories?cc=AR&l=spanish').catch(() => null), epicFree()]);
  const sec = k => ((feat && feat[k] && feat[k].items) || []).filter(x => !x.type).map(steamItem);
  const dedupe = l => l.filter((x, i) => l.findIndex(y => y.id === x.id) === i);
  storeCache = { at: Date.now(), ok: !!feat, specials: dedupe(sec('specials')), top: dedupe(sec('top_sellers')), news: dedupe(sec('new_releases')), epic };
  return { ...storeCache, rate };
});
ipcMain.handle('store-search', async (_e, term) => {
  term = String(term || '').trim().slice(0, 80);
  if (!term) return { items: [] };
  try {
    const j = await getJSON(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=spanish&cc=AR`);
    return { items: (j.items || []).filter(x => x.type === 'app').map(x => {
      const p = x.price || null;
      return { kind: 'steam', id: String(x.id), name: x.name, img: `https://cdn.cloudflare.steamstatic.com/steam/apps/${x.id}/header.jpg`, img2: x.tiny_image || '',
        currency: p ? p.currency : 'USD', final: p ? cents(p.final) : 0, initial: p ? cents(p.initial) : 0,
        discount: p && p.initial > p.final ? Math.round((1 - p.final / p.initial) * 100) : 0, nofree: !p && !x.is_free };
    }) };
  } catch { return { items: [], error: true }; }
});
