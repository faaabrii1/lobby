// Nexo 1.6: ícono del reloj, Discord, novedades, capturas y juegos en común con amigos de Steam
const { Tray, Menu, nativeImage, BrowserWindow, session } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const { pathToFileURL } = require('url');

// Id de la aplicación "Nexo" en el portal de desarrolladores de Discord (es público, no es secreto)
const DISCORD_CLIENT_ID = '1580304330911916086';

module.exports = function more(ctx) {
  const { app, ipcMain, shell, getWin, getGames, getDb, save, steamInfo, getJSON, toSpanish, launchById, overwolfApps, readJSON, writeJSON, iconPath, shotMode } = ctx;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');

  /* ================= Ícono al lado del reloj ================= */
  let tray = null, quitting = false;
  app.on('before-quit', () => { quitting = true; });
  function showWin() { const w = getWin(); if (!w) return; if (w.isMinimized()) w.restore(); w.show(); w.focus(); }
  function recentGames() {
    const db = getDb();
    return [...getGames().values()].filter(g => !g.hidden)
      .map(g => ({ g, t: Math.max(db.lastPlayed[g.id] || 0, g.lastPlayedStore || 0) })).filter(x => x.t)
      .sort((a, b) => b.t - a.t).slice(0, 5).map(x => x.g);
  }
  function updateTray() {
    if (!tray) return;
    const items = recentGames().map(g => ({ label: g.name.length > 38 ? g.name.slice(0, 36) + '…' : g.name, click: () => launchById(g.id) }));
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Jugar a…', enabled: false },
      ...(items.length ? items : [{ label: 'Todavía no jugaste nada', enabled: false }]),
      { type: 'separator' },
      { label: 'Abrir Nexo', click: showWin },
      { label: 'Salir de Nexo', click: () => { quitting = true; app.quit(); } },
    ]));
  }
  function setupTray() {
    if (shotMode || tray) return;
    tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }));
    tray.setToolTip('Nexo');
    tray.on('click', showWin);
    updateTray();
    const w = getWin();
    // Cerrar la ventana la esconde: Nexo sigue midiendo horas, avisando ofertas y mostrando tu juego en Discord
    w.on('close', e => { if (!quitting && getDb().settings.closeToTray !== false) { e.preventDefault(); w.hide(); } });
  }
  ipcMain.handle('tray-refresh', () => updateTray());

  /* ================= Discord: "Jugando a ..." ================= */
  const discordId = () => getDb().settings.discordId || DISCORD_CLIENT_ID;
  function frame(op, obj) { const body = Buffer.from(JSON.stringify(obj)); const h = Buffer.alloc(8); h.writeInt32LE(op, 0); h.writeInt32LE(body.length, 4); return Buffer.concat([h, body]); }
  // Una conexión con Discord por juego abierto: cada conexión puede mostrar una sola tarjeta
  function rpcConnect(slot, i = 0) {
    return new Promise(resolve => {
      if (i > 9) return resolve(false);
      const sock = net.createConnection((process.env.NEXO_DISCORD_PIPE || '\\\\?\\pipe\\discord-ipc-') + i);
      let done = false;
      sock.once('connect', () => {
        slot.sock = sock; sock.write(frame(0, { v: 1, client_id: discordId() }));
        let buf = Buffer.alloc(0);
        sock.on('data', d => {
          buf = Buffer.concat([buf, d]);
          while (buf.length >= 8) {
            const len = buf.readInt32LE(4); if (buf.length < 8 + len) break;
            const msg = JSON.parse(buf.slice(8, 8 + len).toString() || '{}'); buf = buf.slice(8 + len);
            if (msg.evt === 'READY' && !done) { done = true; slot.ready = true; resolve(true); }
          }
        });
        sock.on('close', () => { if (slot.sock === sock) { slot.sock = null; slot.ready = false; slot.sent = ''; } if (!done) { done = true; resolve(false); } });
        setTimeout(() => { if (!done) { done = true; sock.destroy(); resolve(false); } }, 4000);
      });
      sock.once('error', () => { if (!done) { done = true; rpcConnect(slot, i + 1).then(resolve); } });
    });
  }
  // Discord muestra la foto en un cuadrado y recorta lo que sobra. Por eso se busca una imagen cuadrada del juego;
  // si no hay, la portada va entera dentro de un cuadrado (wsrv.nl solo achica imágenes públicas).
  const NEXO_IMG = 'https://raw.githubusercontent.com/faaabrii1/lobby/HEAD/src/assets/icon.png';
  const webImg = u => /^https:\/\//.test(u || '');
  const fitSquare = u => `https://wsrv.nl/?url=${encodeURIComponent(u)}&w=512&h=512&fit=contain&cbg=15151a&output=png`;
  let sqCache = null;
  async function squares(g) {
    if (!sqCache) sqCache = readJSON('discord-art.json', {});
    const c = sqCache[g.id];
    if (c && Date.now() - c.at < (c.items.length ? 30 : 2) * 864e5) return c.items;
    try {
      const items = await ctx.squareArt(g);
      sqCache[g.id] = { at: Date.now(), items }; writeJSON('discord-art.json', sqCache);
      return items;
    } catch { return c ? c.items : []; }
  }
  const dcOf = g => (getDb().overrides[g.id] || {}).discord || {};
  async function autoImg(g) {
    const sq = await squares(g);
    return sq.length ? sq[0].url : webImg(g.cover) ? fitSquare(g.cover) : NEXO_IMG;
  }
  // Los juegos abiertos que no están ocultos para Discord, el último que abriste primero
  const started = new Map();
  function visibleGames() {
    const open = (ctx.playing() || []).filter(id => getGames().has(id));
    for (const id of [...started.keys()]) if (!open.includes(id)) started.delete(id);
    for (const id of open) if (!started.has(id)) started.set(id, Date.now());
    if (getDb().settings.discord === false) return [];
    return open.map(id => getGames().get(id)).filter(g => !dcOf(g).hide).sort((a, b) => started.get(b.id) - started.get(a.id)).slice(0, MAX_CARDS);
  }
  const MAX_CARDS = 6, slots = [];
  let rpcRetry = 0;
  async function pushDiscord() {
    if (!discordId()) return;
    // Primero se buscan las fotos; después se vuelve a mirar qué está abierto y visible, por si justo ocultaste uno
    const autos = new Map();
    for (const g of visibleGames()) if (!dcOf(g).img) autos.set(g.id, await autoImg(g));
    const want = visibleGames().filter(g => dcOf(g).img || autos.has(g.id));
    // Se borran antes las tarjetas que sobran, para que nada oculto quede a la vista mientras se conecta otra
    for (let i = want.length; i < slots.length; i++) sendCard(slots[i], null);
    for (let i = 0; i < want.length; i++) {
      const slot = slots[i] || (slots[i] = { sock: null, ready: false, sent: '' });
      if (!slot.ready) {
        if (Date.now() < rpcRetry) return;
        if (!(await rpcConnect(slot))) { rpcRetry = Date.now() + 60e3; return; }
        // Mientras se conectaba pudo cambiar algo: se empieza de nuevo con los datos frescos
        return pushDiscord();
      }
      const g = want[i], name = String(dcOf(g).name || g.name).slice(0, 120).padEnd(2);
      sendCard(slot, {
        name, details: 'En Nexo',
        // Discord deja un solo "Jugando a" por persona y descarta los demás: los otros juegos van como "Compitiendo en"
        type: i ? 5 : 0,
        timestamps: { start: Math.floor(started.get(g.id) / 1000) },
        assets: { large_image: dcOf(g).img || autos.get(g.id), large_text: name },
        status_display_type: 0,
      });
    }
  }
  function sendCard(slot, activity) {
    const key = activity ? JSON.stringify(activity) : '';
    if (!slot || !slot.ready || slot.sent === key) return;
    try { slot.sock.write(frame(1, { cmd: 'SET_ACTIVITY', args: { pid: process.pid, activity }, nonce: String(Date.now()) })); slot.sent = key; } catch {}
  }
  let rpcChain = Promise.resolve();
  const refreshDiscord = () => (rpcChain = rpcChain.then(pushDiscord).catch(() => {}));
  // El juego abierto lo detecta el contador de horas (cada minuto); acá se pregunta cada 20 s
  setInterval(refreshDiscord, 20e3);
  ipcMain.handle('discord-game', async (_e, id) => {
    const g = getGames().get(id); if (!g) return null;
    const list = await squares(g), auto = await autoImg(g);
    const opts = list.map(x => ({ url: x.url, thumb: x.thumb }));
    if (webImg(g.cover)) opts.push({ url: fitSquare(g.cover), thumb: fitSquare(g.cover), label: 'Portada entera' });
    return { ...dcOf(g), auto, opts, on: getDb().settings.discord !== false };
  });
  ipcMain.handle('discord-set', (_e, id, patch) => {
    const db = getDb(), p = patch || {}, d = { ...((db.overrides[id] || {}).discord || {}) };
    if ('hide' in p) d.hide = !!p.hide;
    if ('name' in p) d.name = String(p.name || '').trim().slice(0, 120);
    if ('img' in p) d.img = webImg(p.img) && p.img.length <= 300 ? p.img : '';
    for (const k of Object.keys(d)) if (!d[k]) delete d[k];
    const o = { ...(db.overrides[id] || {}) };
    if (Object.keys(d).length) o.discord = d; else delete o.discord;
    db.overrides[id] = o; save(); refreshDiscord();
    return ctx.state();
  });
  ipcMain.handle('discord-status', () => ({ configured: !!discordId(), connected: slots.some(x => x.ready), playing: visibleGames().map(g => g.id) }));

  /* ================= Novedades de tus juegos (noticias oficiales de Steam) ================= */
  const newsCache = readJSON('news2.json', {});
  const strip = s => String(s || '')
    .replace(/\[img\][\s\S]*?\[\/img\]/gi, ' ').replace(/\{STEAM_CLAN_IMAGE\}[^\s]*/g, ' ')
    .replace(/\[\/?[a-z0-9*]+(=[^\]]*)?\]/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ').replace(/&nbsp;|&amp;|&quot;|&#39;/g, m => ({ '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&#39;': "'" }[m]))
    .replace(/\s+/g, ' ').trim();
  async function newsFor(appId) {
    const c = newsCache[appId];
    if (c && Date.now() - c.at < 3 * 3600e3) return c.items;
    try {
      const j = await getJSON(`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appId}&count=4&maxlength=600&format=json`);
      const items = ((j.appnews && j.appnews.newsitems) || [])
        .filter(n => !/^\s*$/.test(n.title))
        .map(n => ({ id: n.gid, appId, title: strip(n.title), text: strip(n.contents).slice(0, 320), url: n.url, date: n.date * 1000, feed: n.feedlabel || '' }));
      try {
        const t = await toSpanish(items.flatMap(n => [n.title, n.text]));
        items.forEach(n => { n.title = t(n.title); n.text = t(n.text); });
      } catch {}
      newsCache[appId] = { at: Date.now(), items }; writeJSON('news2.json', newsCache);
      return items;
    } catch { return (c && c.items) || []; }
  }
  const steamAppOf = g => g.source === 'steam' ? g.id.replace('steam-', '') : (/steam\/apps\/(\d+)\//.exec([g.cover, g.coverAlt, g.hero].join(' ')) || [])[1];
  ipcMain.handle('news', async (_e, id) => {
    const list = id ? [getGames().get(id)].filter(Boolean) : [...getGames().values()].filter(g => !g.hidden && g.source === 'steam');
    const out = [];
    let i = 0;
    const todo = list.map(g => ({ g, a: steamAppOf(g) })).filter(x => x.a);
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (i < todo.length) { const { g, a } = todo[i++]; for (const n of await newsFor(a)) out.push({ ...n, gameId: g.id, game: g.name }); }
    }));
    const monthAgo = Date.now() - 45 * 864e5;
    return out.filter(n => id || n.date > monthAgo).sort((a, b) => b.date - a.date).slice(0, id ? 6 : 18);
  });

  /* ================= Tus capturas (Steam y Xbox Game Bar) ================= */
  function steamShotsDir(appId) {
    if (!steamInfo.exe || !steamInfo.user) return null;
    const acct = String(BigInt(steamInfo.user.id64) - 76561197960265728n);
    return path.join(path.dirname(steamInfo.exe), 'userdata', acct, '760', 'remote', String(appId), 'screenshots');
  }
  function gameBarDir() { try { return path.join(app.getPath('videos'), 'Captures'); } catch { return path.join(os.homedir(), 'Videos', 'Captures'); } }
  ipcMain.handle('captures', (_e, id) => {
    const g = getGames().get(id); if (!g) return [];
    const out = [];
    const add = (dir, filter) => { try { for (const f of fs.readdirSync(dir)) { if (!/\.(jpe?g|png|mp4)$/i.test(f) || (filter && !filter(f))) continue; const p = path.join(dir, f); const st = fs.statSync(p); out.push({ url: pathToFileURL(p).href, path: p, video: /\.mp4$/i.test(f), at: st.mtimeMs }); } } catch {} };
    const a = steamAppOf(g);
    if (a) add(steamShotsDir(a));
    // La Game Bar nombra los archivos con el título de la ventana: "Nombre del juego 2026-12-09 15-56-00.png"
    const key = norm(g.name), key2 = norm(g.originalName);
    add(gameBarDir(), f => { const n = norm(f.replace(/\s\d{4}-\d{2}-\d{2}\s.*$/, '')); return n && (n === key || n === key2 || (n.length > 4 && (key.startsWith(n) || n.startsWith(key)))); });
    return out.sort((x, y) => y.at - x.at).slice(0, 36);
  });
  ipcMain.handle('open-capture', (_e, p) => { if (typeof p === 'string' && fs.existsSync(p)) shell.openPath(p); });
  ipcMain.handle('captures-folder', (_e, id) => {
    const g = getGames().get(id); const a = g && steamAppOf(g);
    const d = a && steamShotsDir(a);
    shell.openPath(d && fs.existsSync(d) ? d : gameBarDir());
  });

  /* ================= Juegos en común con un amigo de Steam ================= */
  // Steam ya no muestra la lista de juegos de otros sin iniciar sesión: el usuario conecta su cuenta una vez
  const steamSes = () => session.fromPartition('persist:steam');
  let webToken = null;
  // Steam dejó de dar el permiso por la página de puntos: ahora se usa el inicio de sesión guardado en Nexo
  // (la cookie steamLoginSecure trae un permiso que vale ~1 día y Steam lo renueva solo al visitar la tienda)
  async function loginJwt() {
    const all = await steamSes().cookies.get({ name: 'steamLoginSecure' });
    const c = all.find(x => /store\.steampowered\.com$/.test(x.domain)) || all.find(x => /steamcommunity\.com$/.test(x.domain));
    if (!c) return null;
    const jwt = decodeURIComponent(c.value).split('||')[1];
    if (!jwt) return null;
    try {
      const p = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString());
      return { t: jwt, exp: (p.exp || 0) * 1000 };
    } catch { return null; }
  }
  async function steamToken() {
    if (webToken && webToken.exp - Date.now() > 5 * 60e3) return webToken.t;
    let j = await loginJwt();
    if (!j || j.exp - Date.now() < 5 * 60e3) {
      // Vencido o por vencer: visitar la tienda hace que Steam lo renueve con la sesión guardada
      try { await steamSes().fetch('https://store.steampowered.com/', { credentials: 'include' }); } catch {}
      j = await loginJwt();
    }
    webToken = j && j.exp > Date.now() ? j : null;
    return webToken ? webToken.t : null;
  }
  ipcMain.handle('steam-session', async () => ({ connected: !!(await steamToken()) }));
  ipcMain.handle('steam-connect', () => new Promise(resolve => {
    const w = new BrowserWindow({ width: 520, height: 720, parent: getWin(), modal: true, title: 'Iniciá sesión en Steam', autoHideMenuBar: true,
      webPreferences: { partition: 'persist:steam', contextIsolation: true, sandbox: true } });
    let finished = false;
    const check = async () => {
      if (finished || w.isDestroyed()) return;
      webToken = null;
      if (await steamToken()) { finished = true; steamSes().cookies.flushStore().catch(() => {}); if (!w.isDestroyed()) w.close(); resolve({ ok: true }); }
    };
    w.webContents.on('did-navigate', check);
    w.webContents.on('did-navigate-in-page', check);
    const iv = setInterval(check, 2500);
    w.on('closed', () => { clearInterval(iv); if (!finished) { finished = true; resolve({ ok: false }); } });
    w.loadURL('https://store.steampowered.com/login/?redir=pointssummary');
  }));
  ipcMain.handle('steam-logout', async () => { await steamSes().clearStorageData(); webToken = null; return true; });
  const friendCache = {};
  ipcMain.handle('common-games', async (_e, friendId) => {
    if (!/^\d{17}$/.test(String(friendId))) return { status: 'error' };
    const t = await steamToken();
    if (!t) return { status: 'login' };
    try {
      let theirs = friendCache[friendId];
      if (!theirs || Date.now() - theirs.at > 30 * 60e3) {
        const j = await getJSON(`https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?access_token=${encodeURIComponent(t)}&steamid=${friendId}&include_appinfo=true&include_played_free_games=true`);
        const games = (j.response && j.response.games) || null;
        if (!games) return { status: 'private' };
        theirs = friendCache[friendId] = { at: Date.now(), games };
      }
      // Los tuyos: instalados + todos los de tu cuenta que Steam guarda en tu PC
      const mine = new Set(steamInfo.installed || []);
      for (const k of Object.keys(steamInfo.apps || {})) if (/^\d+$/.test(k)) mine.add(k);
      try { for (const f of fs.readdirSync(steamInfo.libcache)) { const m = /^(\d+)\.json$/.exec(f); if (m) mine.add(m[1]); } } catch {}
      const common = theirs.games.filter(x => mine.has(String(x.appid))).map(x => {
        const appId = String(x.appid), gid = 'steam-' + appId;
        return { appId, name: x.name, installed: getGames().has(gid), id: gid, theirMin: x.playtime_forever || 0,
          cover: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900.jpg`, coverAlt: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg` };
      }).sort((a, b) => (b.installed - a.installed) || (b.theirMin - a.theirMin));
      return { status: 'ok', common, theirTotal: theirs.games.length };
    } catch { return { status: 'offline' }; }
  });

  /* ================= Clima en Marcos Paz (Open-Meteo, modelos de los servicios meteorológicos nacionales) ================= */
  // El SMN no tiene una API pública que funcione; Open-Meteo combina los modelos oficiales y no pide clave
  const WX = { name: 'Marcos Paz', lat: -34.7806, lon: -58.8361 };
  let wx = null;
  ipcMain.handle('weather', async () => {
    if (wx && Date.now() - wx.at < 10 * 60e3) return wx;
    try {
      const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${WX.lat}&longitude=${WX.lon}` +
        '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,precipitation' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FArgentina%2FBuenos_Aires&forecast_days=6');
      const c = j.current, d = j.daily;
      wx = { at: Date.now(), place: WX.name, temp: c.temperature_2m, feels: c.apparent_temperature, hum: c.relative_humidity_2m, code: c.weather_code, day: !!c.is_day,
        wind: c.wind_speed_10m, rain: c.precipitation, time: c.time,
        days: d.time.map((t, i) => ({ date: t, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], pop: d.precipitation_probability_max[i] })) };
      return wx;
    } catch { return wx; }
  });

  /* ================= Abrir cada plataforma ================= */
  const { execFile, spawn } = require('child_process');
  const PF = process.env['ProgramFiles'] || 'C:/Program Files', PF86 = process.env['ProgramFiles(x86)'] || 'C:/Program Files (x86)';
  const LOCAL = process.env.LOCALAPPDATA || '';
  const firstFile = list => list.find(p => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || null;
  const hasProto = proto => new Promise(r => execFile('reg', ['query', 'HKCR\\' + proto, '/ve'], { windowsHide: true }, err => r(!err)));
  const PLATFORMS = {
    steam: { exe: () => steamInfo.exe, proto: 'steam', url: 'steam://open/main', site: 'https://store.steampowered.com/about/' },
    epic: { exe: () => firstFile([path.join(PF86, 'Epic Games/Launcher/Portal/Binaries/Win64/EpicGamesLauncher.exe'), path.join(PF, 'Epic Games/Launcher/Portal/Binaries/Win64/EpicGamesLauncher.exe'), path.join(PF86, 'Epic Games/Launcher/Portal/Binaries/Win32/EpicGamesLauncher.exe')]),
      proto: 'com.epicgames.launcher', url: 'com.epicgames.launcher://store', site: 'https://store.epicgames.com/download' },
    xbox: { proto: 'msxbox', aumid: 'Microsoft.GamingApp_8wekyb3d8bbwe!Microsoft.Xbox.App', site: 'https://www.xbox.com/apps/xbox-app-for-pc' },
    ea: { exe: () => firstFile([path.join(PF, 'Electronic Arts/EA Desktop/EA Desktop/EALauncher.exe'), path.join(PF, 'Electronic Arts/EA Desktop/EA Desktop/EADesktop.exe')]), site: 'https://www.ea.com/ea-app' },
    ubisoft: { exe: () => firstFile([path.join(PF86, 'Ubisoft/Ubisoft Game Launcher/UbisoftConnect.exe'), path.join(PF86, 'Ubisoft/Ubisoft Game Launcher/upc.exe'), path.join(PF, 'Ubisoft/Ubisoft Game Launcher/UbisoftConnect.exe')]),
      proto: 'uplay', url: 'uplay://', site: 'https://www.ubisoft.com/es-es/ubisoft-connect/download' },
    rockstar: { exe: () => firstFile([path.join(PF, 'Rockstar Games/Launcher/LauncherPatcher.exe'), path.join(PF, 'Rockstar Games/Launcher/Launcher.exe')]), site: 'https://socialclub.rockstargames.com/rockstar-games-launcher' },
    roblox: { exe: () => { try { return require('./detect').robloxPlayer(); } catch { return null; } }, url: 'https://www.roblox.com/home', site: 'https://www.roblox.com/download' },
  };
  // CurseForge: la versión suelta (CurseForge.exe) o la que corre dentro de Overwolf
  function curseforge() {
    const solo = firstFile([path.join(LOCAL, 'Programs/CurseForge Windows/CurseForge.exe')]);
    if (solo) return { exe: solo, args: [] };
    const ow = (overwolfApps() || []).find(a => /curseforge/i.test(a.name)) ||
      (() => { const launcher = firstFile([path.join(PF86, 'Overwolf/OverwolfLauncher.exe'), path.join(PF, 'Overwolf/OverwolfLauncher.exe')]);
        try { return launcher && fs.existsSync(path.join(LOCAL, 'Overwolf/PackagesCache/cchhcaiapeikjbdbpfplgmpobbcdkdaphclbmkbj')) ? { exe: launcher, args: '-launchapp cchhcaiapeikjbdbpfplgmpobbcdkdaphclbmkbj' } : null; } catch { return null; } })();
    return ow ? { exe: ow.exe, args: ow.args.split(' ') } : null;
  }
  PLATFORMS.curseforge = { site: 'https://www.curseforge.com/download/app' };
  // DSX (DualSenseX): se compra e instala desde Steam; se abre con Steam para que tome la licencia
  const dsxExe = () => firstFile([...(steamInfo.libs || []).map(l => path.join(l, 'steamapps/common/DSX/DSX.exe')), path.join(PF86, 'Steam/steamapps/common/DSX/DSX.exe')]);
  PLATFORMS.dsx = { exe: dsxExe, url: 'steam://rungameid/1812620', site: 'https://store.steampowered.com/app/1812620/' };
  async function xboxInstalled() {
    try { return fs.readdirSync(path.join(LOCAL, 'Packages')).some(d => d.startsWith('Microsoft.GamingApp_')); } catch { return false; }
  }
  ipcMain.handle('platforms', async () => {
    const out = {};
    for (const [k, p] of Object.entries(PLATFORMS)) {
      out[k] = k === 'curseforge' ? !!curseforge() : k === 'xbox' ? await xboxInstalled() : !!((p.exe && p.exe()) || (p.proto && await hasProto(p.proto)));
    }
    return out;
  });
  ipcMain.handle('open-platform', async (_e, k) => {
    const p = PLATFORMS[k]; if (!p) return { ok: false };
    if (k === 'curseforge') {
      const c = curseforge();
      if (!c) { shell.openExternal(p.site); return { ok: true, site: true }; }
      spawn(c.exe, c.args, { detached: true, stdio: 'ignore', cwd: path.dirname(c.exe) }).unref();
      return { ok: true };
    }
    if (k === 'xbox') {
      if (!(await xboxInstalled())) { shell.openExternal(p.site); return { ok: true, site: true }; }
      spawn('explorer.exe', ['shell:AppsFolder\\' + p.aumid], { detached: true, stdio: 'ignore' }).unref();
      return { ok: true };
    }
    if (k === 'dsx') { if (dsxExe()) { shell.openExternal(p.url); return { ok: true }; } shell.openExternal(p.site); return { ok: true, site: true }; }
    const exe = p.exe && p.exe();
    if (exe) { spawn(exe, [], { detached: true, stdio: 'ignore', cwd: path.dirname(exe) }).unref(); return { ok: true }; }
    if (p.url && (!p.proto || await hasProto(p.proto))) { shell.openExternal(p.url); return { ok: true }; }
    shell.openExternal(p.site); return { ok: true, site: true };
  });

  return { refreshDiscord, setupTray, updateTray, steamToken };
};
