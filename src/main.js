const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { detectAll, norm, steamInfo } = require('./detect');
const { autoUpdater } = require('electron-updater');

if (!process.argv.includes('--shot') && !app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let win;
const dataDir = () => app.getPath('userData');
const file = n => path.join(dataDir(), n);
const readJSON = (n, d) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return d; } };
const writeJSON = (n, v) => { fs.mkdirSync(dataDir(), { recursive: true }); fs.writeFileSync(file(n), JSON.stringify(v, null, 1)); };

const DEFAULT_SETTINGS = { theme: 'dark', accent: '#ffc21a', cardSize: 170, ambient: true, minimizeOnPlay: true, sort: 'recent', showTitles: true };
let db = readJSON('library.json', {});
db = { overrides: {}, manual: [], lastPlayed: {}, playCount: {}, ...db, settings: { ...DEFAULT_SETTINGS, ...(db.settings || {}) } };
if (db.settings.accent === '#8b5cf6') db.settings.accent = '#ffc21a'; // migra el violeta del diseño viejo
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

async function build() {
  const list = [
    ...detected,
    ...db.manual.map(m => ({ ...m, source: 'manual', launch: { type: 'exe', path: m.exe, args: m.args || '' }, dir: path.dirname(m.exe) })),
  ];
  const out = await Promise.all(list.map(async g => {
    const o = db.overrides[g.id] || {};
    const res = { ...g, originalName: g.name };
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
    else if (g.launch.type === 'exe' || g.exe) res.icon = await exeIcon(g.launch.path || g.exe);
    if (o.name) res.name = o.name;
    if (o.coverUrl) { res.cover = o.coverUrl; res.coverAlt = null; res.customCover = true; }
    if (o.cover && fs.existsSync(o.cover)) { res.cover = pathToFileURL(o.cover).href; res.coverAlt = null; res.customCover = true; }
    res.hidden = !!o.hidden; res.fav = !!o.fav;
    res.lastPlayed = db.lastPlayed[g.id] || 0; res.playCount = db.playCount[g.id] || 0;
    return res;
  }));
  games = new Map(out.map(g => [g.id, g]));
  return out;
}

const state = async () => ({ games: await build(), settings: db.settings, scannedAt: readJSON('detected-meta.json', {}).at || 0, steamUser: steamInfo.user || readJSON('detected-meta.json', {}).steamUser || null });

async function rescan() {
  const found = await detectAll();
  detected = found;
  writeJSON('detected-cache.json', found);
  writeJSON('detected-meta.json', { at: Date.now(), steamUser: steamInfo.user });
  return state();
}

function launch(g) {
  const l = g.launch;
  // Steam: arranca escondido en la bandeja y abre el juego directo (igual lo actualiza antes si hace falta)
  const sm = l.type === 'url' && /^steam:\/\/rungameid\/(\d+)/.exec(l.url);
  if (sm) {
    const exe = steamInfo.exe || ['C:/Program Files (x86)/Steam/steam.exe', 'C:/Program Files/Steam/steam.exe'].find(p => fs.existsSync(p));
    if (exe) { const c = spawn(exe, ['-silent', '-applaunch', sm[1]], { detached: true, stdio: 'ignore' }); c.on('error', () => shell.openExternal(l.url)); return c.unref(); }
  }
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
    backgroundColor: '#070914', title: 'Lobby', icon: path.join(__dirname, 'assets', 'icon.png'),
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
ipcMain.handle('update-install', () => autoUpdater.quitAndInstall(true, true));

app.whenReady().then(() => {
  createWindow();
  setupUpdater();
  if (shotMode) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const di = process.argv.indexOf('--detail');
      if (di > -1) { await win.webContents.executeJavaScript(`(()=>{const el=document.querySelector('.item[data-id="'+${JSON.stringify(process.argv[di + 1] || '')}+'"]')||document.querySelector('.item[data-id]');el&&el.click();})()`); await new Promise(r => setTimeout(r, 9000)); if (process.argv.includes('--scrolldetail')) { await win.webContents.executeJavaScript("document.querySelector('#detail').scrollTop=560"); await new Promise(r => setTimeout(r, 2500)); } }
      if (process.argv.includes('--bottom')) { await win.webContents.executeJavaScript("document.querySelector('#main').style.scrollBehavior='auto';document.querySelector('#main').scrollTop=1e5"); await new Promise(r => setTimeout(r, 1500)); }
      const ji = process.argv.indexOf('--js'); if (ji > -1) console.log('JS:', JSON.stringify(await win.webContents.executeJavaScript(process.argv[ji + 1])));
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
ipcMain.handle('backup-save', async () => {
  const day = new Date().toISOString().slice(0, 10);
  const r = await dialog.showSaveDialog(win, { title: 'Guardar copia de Lobby', defaultPath: path.join(app.getPath('documents'), `Lobby-copia-${day}.lobby`), filters: [{ name: 'Copia de Lobby', extensions: ['lobby'] }] });
  if (r.canceled || !r.filePath) return null;
  const images = {};
  for (const o of Object.values(db.overrides)) if (o.cover && fs.existsSync(o.cover)) images[path.basename(o.cover)] = fs.readFileSync(o.cover).toString('base64');
  const { sgdbKey, ...settings } = db.settings;
  fs.writeFileSync(r.filePath, JSON.stringify({ app: 'lobby', version: app.getVersion(), date: Date.now(), data: { ...db, settings }, images }));
  return r.filePath;
});
ipcMain.handle('backup-restore', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elegí una copia de Lobby', filters: [{ name: 'Copia de Lobby', extensions: ['lobby', 'json'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  let b; try { b = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); } catch { return { error: true }; }
  if (!b || b.app !== 'lobby' || !b.data) return { error: true };
  const dir = file('covers'); fs.mkdirSync(dir, { recursive: true });
  for (const [name, data] of Object.entries(b.images || {})) fs.writeFileSync(path.join(dir, path.basename(name)), Buffer.from(data, 'base64'));
  const d = b.data;
  for (const o of Object.values(d.overrides || {})) if (o.cover) o.cover = path.join(dir, path.basename(o.cover));
  db = { overrides: {}, manual: [], lastPlayed: {}, playCount: {}, ...d, settings: { ...DEFAULT_SETTINGS, ...(d.settings || {}), sgdbKey: db.settings.sgdbKey || '' } };
  save();
  return state();
});

// ---- Detalle del juego: info de la tienda + logros reales ----
const detailCache = new Map();
const xmlTag = (x, t) => { const m = new RegExp('<' + t + String.raw`>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?</` + t + '>').exec(x); return m ? m[1].trim() : ''; };
const stripHtml = h => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
async function getJSON(url) { const r = await fetch(url, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(r.status); return r.json(); }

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
async function steamAchievements(appId) {
  const user = steamInfo.user || readJSON('detected-meta.json', {}).steamUser;
  if (!user) return { status: 'nouser' };
  let xml = '';
  for (let i = 0; i < 2 && !/<playerstats>|<error>/.test(xml); i++) {
    try {
      const r = await fetch(`https://steamcommunity.com/profiles/${user.id64}/stats/${appId}/achievements/?xml=1&l=spanish`, { signal: AbortSignal.timeout(15000) });
      xml = r.ok ? await r.text() : '';
    } catch { xml = ''; }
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
ipcMain.handle('details', async (_e, id) => {
  const g = games.get(id);
  if (!g) return null;
  if (detailCache.has(id)) return detailCache.get(id);
  const sid = g.source === 'steam' ? g.id.replace('steam-', '') : (/steam\/apps\/(\d+)\//.exec([g.cover, g.coverAlt, g.hero].join(' ')) || [])[1];
  const out = { appId: sid || null, info: null, achievements: { status: g.source === 'steam' ? 'loading' : 'unsupported' } };
  const [info, ach] = await Promise.all([
    sid ? steamStore(sid).catch(() => null) : null,
    g.source === 'steam' ? steamAchievements(sid) : null,
  ]);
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
});
ipcMain.handle('open-external', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });
