// Funciones extra de Nexo: Mi PC (hardware en vivo), horas jugadas propias, espacio por juego,
// lista de deseos con avisos de oferta, avisos de juegos gratis y amigos de Steam jugando.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const run = (cmd, args, ms = 15000) => new Promise(res => {
  execFile(cmd, args, { windowsHide: true, timeout: ms, maxBuffer: 8 << 20 }, (err, out) => res(err ? '' : String(out)));
});
const ps = script => run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], 20000);
const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

module.exports = function extras(ctx) {
  const { ipcMain, shell, Notification, readJSON, writeJSON, getGames, getDb, save, steamInfo, getWin, arsRate, getJSON, epicFree } = ctx;

  /* ================= Mi PC ================= */
  let statics = null;
  async function pcStatic() {
    if (statics) return statics;
    const out = await ps(`$ErrorActionPreference='SilentlyContinue'
[pscustomobject]@{
 cpu = Get-CimInstance Win32_Processor | Select-Object -First 1 Name,NumberOfCores,NumberOfLogicalProcessors,MaxClockSpeed
 gpus = @(Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion,AdapterRAM)
 ram = @(Get-CimInstance Win32_PhysicalMemory | Select-Object Capacity,Speed,Manufacturer)
 board = Get-CimInstance Win32_BaseBoard | Select-Object -First 1 Manufacturer,Product
 os = Get-CimInstance Win32_OperatingSystem | Select-Object -First 1 Caption,BuildNumber
 drives = @(Get-CimInstance Win32_DiskDrive | Select-Object Model,Size)
 volumes = @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | Select-Object DeviceID,VolumeName,FileSystem)
} | ConvertTo-Json -Depth 4 -Compress`);
    let j = {}; try { j = JSON.parse(out); } catch {}
    const arr = v => (Array.isArray(v) ? v : v ? [v] : []);
    const cpu = j.cpu || {};
    statics = {
      cpu: { name: String(cpu.Name || os.cpus()[0]?.model || 'Procesador').trim(), cores: cpu.NumberOfCores || 0, threads: cpu.NumberOfLogicalProcessors || os.cpus().length, mhz: cpu.MaxClockSpeed || 0 },
      gpus: arr(j.gpus).filter(g => g && g.Name && !/basic display|remote/i.test(g.Name)).map(g => ({ name: g.Name.trim(), driver: g.DriverVersion || '' })),
      ram: { modules: arr(j.ram).map(m => ({ gb: Math.round(Number(m.Capacity) / 2 ** 30), mhz: m.Speed || 0, brand: String(m.Manufacturer || '').trim() })) },
      board: j.board ? `${String(j.board.Manufacturer || '').replace(/ Technology Co\., Ltd\.| Co\., Ltd\.|,? Inc\.?/g, '').trim()} ${j.board.Product || ''}`.trim() : '',
      os: j.os ? `${String(j.os.Caption || '').replace(/^Microsoft /, '')} (compilación ${j.os.BuildNumber})` : os.version(),
      drives: arr(j.drives).map(d => ({ model: String(d.Model || '').trim(), gb: Math.round(Number(d.Size) / 1e9) })),
      volumes: arr(j.volumes).map(v => ({ letter: v.DeviceID, label: v.VolumeName || '', fs: v.FileSystem || '' })),
    };
    return statics;
  }
  let prevCpu = null;
  function cpuUsage() {
    const now = os.cpus().map(c => c.times);
    const prev = prevCpu; prevCpu = now;
    if (!prev) return { total: null, cores: [] };
    const cores = now.map((t, i) => {
      const p = prev[i]; if (!p) return 0;
      const busy = (t.user + t.nice + t.sys + t.irq) - (p.user + p.nice + p.sys + p.irq);
      const all = busy + (t.idle - p.idle);
      return all > 0 ? Math.round((busy / all) * 100) : 0;
    });
    return { total: Math.round(cores.reduce((a, b) => a + b, 0) / (cores.length || 1)), cores };
  }
  let smi;
  async function nvidia() {
    if (smi === undefined) smi = ['C:/Windows/System32/nvidia-smi.exe', 'C:/Program Files/NVIDIA Corporation/NVSMI/nvidia-smi.exe'].find(p => fs.existsSync(p)) || null;
    if (!smi) return null;
    const out = await run(smi, ['--query-gpu=name,temperature.gpu,utilization.gpu,memory.used,memory.total,power.draw,power.limit,fan.speed,clocks.gr', '--format=csv,noheader,nounits'], 5000);
    const f = out.trim().split('\n')[0]?.split(',').map(s => s.trim());
    if (!f || f.length < 9) return null;
    const n = v => (/^[\d.]+$/.test(v) ? Number(v) : null);
    return { name: f[0], temp: n(f[1]), util: n(f[2]), memUsed: n(f[3]), memTotal: n(f[4]), power: n(f[5]), powerLimit: n(f[6]), fan: n(f[7]), clock: n(f[8]) };
  }
  async function pcLive() {
    const st = await pcStatic();
    const disks = [];
    for (const v of st.volumes) {
      try { const s = await fs.promises.statfs(v.letter + '\\'); disks.push({ ...v, total: s.blocks * s.bsize, free: s.bavail * s.bsize }); } catch {}
    }
    return { at: Date.now(), cpu: cpuUsage(), ram: { total: os.totalmem(), free: os.freemem() }, gpu: await nvidia(), disks, uptime: os.uptime(), playing: [...playingNow] };
  }
  ipcMain.handle('pc-static', pcStatic);
  ipcMain.handle('pc-live', pcLive);
  cpuUsage();

  /* ================= Horas jugadas (medidas por Nexo) ================= */
  // Cada minuto mira qué programas están abiertos: si alguno está dentro de la carpeta de un juego, suma un minuto.
  const db = getDb;
  const playingNow = new Set();
  const gameDir = g => path.resolve(g.dir).toLowerCase().replace(/[\\/]+$/, '') + path.sep;
  // Qué juegos están abiertos ahora (mira las carpetas de los programas en ejecución)
  // Los juegos con antitrampas (Fortnite, Valorant…) esconden de qué carpeta viene su proceso principal.
  // Para no perderlos: se aprenden los nombres de los programas de cada juego (y el que está detrás de su
  // lanzador antitrampas, p. ej. X_EAC_EOS.exe → X.exe), y también se cuentan los procesos hijos.
  const IGN = /crash|report|launcher\.exe$|easyanticheat|battleye|unins|studio|mcp\.exe$|helper\.exe$|updater?\.exe$|bootstrapper\.exe$/i;
  const learned = new Map();   // id del juego → nombres de programa (en minúscula)
  const gamePids = new Map();  // id del juego → procesos que son de ese juego
  const base = n => n.replace(/(_eac_eos|_eac|_be|_eos|_battleye)\.exe$/i, '.exe');
  async function scanRunning() {
    const games = [...getGames().values()].filter(g => g.dir && g.dir.length > 3 && !g.background);
    if (!games.length) return new Set();
    const out = await ps('Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId)|$($_.ParentProcessId)|$($_.Name)|$($_.ExecutablePath)" }');
    const procs = out.split(/\r?\n/).map(l => { const [pid, ppid, name, ...r] = l.trim().split('|'); return { pid: Number(pid), ppid: Number(ppid), name: (name || '').toLowerCase(), exe: r.join('|').trim().toLowerCase() }; }).filter(x => x.pid && x.name);
    const now = new Set(); gamePids.clear();
    for (const g of games) {
      const dir = gameDir(g);
      const mine = procs.filter(x => x.exe && x.exe.startsWith(dir));
      const names = learned.get(g.id) || new Set();
      for (const x of mine) { names.add(x.name); names.add(base(x.name)); }
      if (names.size) learned.set(g.id, names);
      const pids = new Set(mine.map(x => x.pid));
      // Procesos escondidos: sin carpeta visible, con un nombre del juego o hijos de uno de sus procesos
      for (let pass = 0; pass < 3; pass++) for (const x of procs) if (!x.exe && !pids.has(x.pid) && (names.has(x.name) || pids.has(x.ppid))) pids.add(x.pid);
      const all = procs.filter(x => pids.has(x.pid));
      if (all.length) gamePids.set(g.id, all.map(x => x.pid));
      if (all.some(x => !IGN.test(x.exe || x.name))) now.add(g.id);
    }
    playingNow.clear(); now.forEach(id => playingNow.add(id));
    return now;
  }
  ipcMain.handle('running-now', async () => [...await scanRunning()]);
  // Cerrar un juego: primero le pide que se cierre como si tocaras la X, y si a los segundos sigue abierto, lo cierra a la fuerza
  ipcMain.handle('game-close', async (_e, id) => {
    const g = getGames().get(id); if (!g || !g.dir || g.dir.length <= 3 || g.background) return { ok: false };
    await scanRunning();
    const pids = (gamePids.get(id) || []).filter(n => Number.isInteger(n) && n > 4);
    if (!pids.length) return { ok: true };
    const list = pids.join(',');
    await ps(`$p=@(${list}); foreach($x in $p){ try { (Get-Process -Id $x -ErrorAction Stop).CloseMainWindow() | Out-Null } catch {} }; Start-Sleep -Seconds 4; foreach($x in $p){ try { Stop-Process -Id $x -Force -ErrorAction Stop } catch {} }`).catch(() => {});
    // Por si el juego abrió algo nuevo mientras tanto (o su lanzador lo volvió a abrir), otra pasada a la fuerza
    let now = await scanRunning();
    if (now.has(id)) { const again = (gamePids.get(id) || []).filter(n => Number.isInteger(n) && n > 4); if (again.length) await ps(`foreach($x in @(${again.join(',')})){ try { Stop-Process -Id $x -Force -ErrorAction Stop } catch {} }`).catch(() => {}); now = await scanRunning(); }
    return { ok: !now.has(id) };
  });
  async function tick() {
    const now = await scanRunning();
    if (!now.size) return;
    const d = db(); const k = dayKey();
    d.tracked = d.tracked || {}; d.days = d.days || {};
    d.days[k] = d.days[k] || {};
    for (const id of now) { d.tracked[id] = (d.tracked[id] || 0) + 1; d.days[k][id] = (d.days[k][id] || 0) + 1; d.lastPlayed[id] = Date.now(); }
    const keep = dayKey(Date.now() - 400 * 864e5); // un año y un poco más, para el resumen del año
    for (const day of Object.keys(d.days)) if (day < keep) delete d.days[day];
    save();
  }
  setTimeout(() => { tick().catch(() => {}); setInterval(() => tick().catch(() => {}), 60e3); }, 20e3);
  ipcMain.handle('activity', () => {
    const d = db(); const days = [];
    for (let i = 6; i >= 0; i--) { const k = dayKey(Date.now() - i * 864e5); days.push({ day: k, games: (d.days && d.days[k]) || {} }); }
    if (!d.trackSince) { d.trackSince = Date.now(); save(); }
    const month = []; for (let i = 89; i >= 0; i--) { const k = dayKey(Date.now() - i * 864e5); month.push({ day: k, games: (d.days && d.days[k]) || {} }); }
    return { days, month, tracked: d.tracked || {}, playing: [...playingNow], since: d.trackSince };
  });

  /* ================= Espacio por juego ================= */
  const sizes = readJSON('sizes.json', {});
  let sizing = false;
  async function dirSize(dir) {
    let total = 0; const stack = [dir];
    while (stack.length) {
      const cur = stack.pop(); let ents;
      try { ents = await fs.promises.readdir(cur, { withFileTypes: true }); } catch { continue; }
      await Promise.all(ents.map(async e => {
        const p = path.join(cur, e.name);
        if (e.isDirectory()) stack.push(p);
        else if (e.isFile()) { try { const n = (await fs.promises.stat(p)).size; total += n; } catch {} }
      }));
    }
    return total;
  }
  async function computeSizes() {
    if (sizing) return; sizing = true;
    try {
      for (const g of getGames().values()) {
        // Las carpetas de WindowsApps (juegos de Xbox) Windows no deja leerlas
        if (!g.dir || !fs.existsSync(g.dir) || /^[a-z]:\\?$/i.test(g.dir) || /\\WindowsApps\\/i.test(g.dir)) continue;
        const c = sizes[g.id];
        if (c && c.dir === g.dir && Date.now() - c.at < 3 * 864e5) continue;
        sizes[g.id] = { dir: g.dir, bytes: await dirSize(g.dir), at: Date.now() };
        writeJSON('sizes.json', sizes);
      }
    } finally { sizing = false; }
  }
  ipcMain.handle('game-sizes', (_e, force) => {
    if (force) for (const k of Object.keys(sizes)) delete sizes[k];
    computeSizes();
    const out = {};
    for (const [id, v] of Object.entries(sizes)) if (getGames().has(id)) out[id] = v.bytes;
    return { sizes: out, busy: sizing };
  });
  // Busca el desinstalador que el juego registró en Windows (el mismo que usa "Aplicaciones instaladas")
  function findUninstaller(g) {
    return new Promise(resolve => {
      const ps = "$k='HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*';" +
        "Get-ItemProperty $k -ErrorAction SilentlyContinue | ? { $_.DisplayName -and $_.UninstallString } | % { [pscustomobject]@{name=$_.DisplayName;dir=$_.InstallLocation;cmd=$_.UninstallString;icon=$_.DisplayIcon} } | ConvertTo-Json -Compress";
      require('child_process').execFile('powershell.exe', ['-NoProfile', '-Command', ps], { windowsHide: true, maxBuffer: 8e6 }, (err, out) => {
        let list = []; try { list = JSON.parse(out || '[]'); if (!Array.isArray(list)) list = [list]; } catch {}
        // Primero el juego, después editores y herramientas (ej. "Roblox Player" antes que "Roblox Studio")
        const tool = x => /studio|editor|sdk|tools?\b|server|redist|anticheat|launcher/i.test(x.name) ? 1 : 0;
        list.sort((a, b) => tool(a) - tool(b));
        const n = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        const d = s => String(s || '').toLowerCase().replace(/[\\/]+$/, '').replace(/\//g, '\\');
        const gd = d(g.dir), gn = n(g.originalName || g.name);
        const hit = list.find(x => gd && x.dir && d(x.dir) === gd) ||
          list.find(x => gd && x.icon && d(String(x.icon).replace(/"/g, '').replace(/,\d+$/, '')).startsWith(gd + '\\')) ||
          list.find(x => gn && n(x.name) === gn) ||
          list.find(x => gn.length > 5 && (n(x.name).startsWith(gn) || gn.startsWith(n(x.name)) && n(x.name).length > 5));
        resolve(hit || null);
      });
    });
  }
  // Carpeta raíz de un juego agregado a mano: se sube desde el .exe hasta quedar justo debajo de una carpeta "contenedora"
  // (ej. ...\Epic Games\rocketleague\Binaries\Win64\RocketLeague.exe -> ...\Epic Games\rocketleague)
  function gameRoot(exe) {
    if (!exe) return null;
    const CONTAINER = /^(epic games|games|juegos|common|steamapps|program files|program files \(x86\)|xboxgames|riot games|desktop|escritorio|downloads|descargas|documents|documentos|appdata|local|roaming|programs|users)$/i;
    let dir = path.dirname(exe);
    for (let i = 0; i < 6; i++) {
      const parent = path.dirname(dir);
      if (parent === dir) return null;
      if (CONTAINER.test(path.basename(parent)) || path.dirname(parent) === parent || parent.toLowerCase() === os.homedir().toLowerCase()) break;
      if (/^(binaries|bin|win64|win32|x64|game)$/i.test(path.basename(dir)) || fs.existsSync(path.join(parent, '.egstore'))) { dir = parent; continue; }
      break;
    }
    // Nunca la raíz de un disco, la carpeta del usuario ni una carpeta contenedora
    const low = dir.toLowerCase();
    if (path.dirname(dir) === dir || low === os.homedir().toLowerCase() || CONTAINER.test(path.basename(dir)) || dir.split(/[\\/]/).filter(Boolean).length < 2) return null;
    return dir;
  }
  async function folderSize(dir) {
    let total = 0;
    const walk = async d => {
      let ents = []; try { ents = await fs.promises.readdir(d, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) await walk(p);
        else { try { const n = (await fs.promises.stat(p)).size; total += n; } catch {} }
      }
    };
    await walk(dir);
    return total;
  }
  ipcMain.handle('trash-game', async (_e, id) => {
    const m = (getDb().manual || []).find(x => x.id === id); if (!m || /-launchapp/i.test(m.args || '')) return { ok: false };
    const root = gameRoot(m.exe); if (!root || !fs.existsSync(root)) return { ok: false };
    try { await shell.trashItem(root); } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
    const db = getDb(); db.manual = db.manual.filter(x => x.id !== id); delete db.overrides[id]; save();
    return { ok: true, root };
  });
  ipcMain.handle('uninstall', async (_e, id) => {
    const g = getGames().get(id); if (!g) return { how: 'none' };
    const steam = /^steam-(\d+)$/.exec(id), ubi = /^ubisoft-(\d+)$/.exec(id);
    if (steam) { shell.openExternal(`steam://uninstall/${steam[1]}`); return { how: 'store', store: 'Steam' }; }
    if (ubi) { shell.openExternal(`uplay://uninstall/${ubi[1]}`); return { how: 'store', store: 'Ubisoft Connect' }; }
    if (g.source === 'xbox' && g.pfn) { shell.openExternal('ms-settings:appsfeatures-app?' + g.pfn); return { how: 'settings' }; }
    if (g.source === 'epic') { shell.openExternal('com.epicgames.launcher://store/library'); return { how: 'epic' }; }
    const man = g.source === 'manual' && (getDb().manual || []).find(x => x.id === id);
    const viaApp = man && /-launchapp/i.test(man.args || '');
    const u = await findUninstaller(viaApp ? { ...g, dir: '' } : g);
    if (u) {
      const { spawn } = require('child_process');
      const c = spawn(u.cmd, [], { shell: true, detached: true, stdio: 'ignore', windowsHide: false });
      c.on('error', () => shell.openExternal('ms-settings:appsfeatures'));
      c.unref();
      return { how: 'uninstaller', name: u.name };
    }
    if (g.source === 'manual') {
      const m = (getDb().manual || []).find(x => x.id === id);
      // Un acceso directo con instrucciones (ej. apps de Overwolf) apunta a otro programa: su carpeta no es la del juego
      const root = m && !/-launchapp/i.test(m.args || '') && gameRoot(m.exe);
      if (root && fs.existsSync(root)) return { how: 'folder', root, size: await folderSize(root) };
      if (m && /-launchapp/i.test(m.args || '')) { shell.openExternal('ms-settings:appsfeatures'); return { how: 'windows' }; }
      return { how: 'nofolder' };
    }
    shell.openExternal('ms-settings:appsfeatures');
    return { how: 'windows' };
  });

  /* ================= Lista de deseos y avisos ================= */
  const notify = (title, body, url) => {
    if (!getDb().settings.notify || !Notification.isSupported()) return;
    const n = new Notification({ title, body, silent: false });
    n.on('click', () => { if (url) shell.openExternal(url); else { const w = getWin(); if (w) { w.show(); w.focus(); } } });
    n.show();
  };
  const ars = async usd => {
    const r = await arsRate(); if (!r) return `US$ ${usd.toFixed(2)}`;
    const v = usd * r.rate * (1 + (Number(getDb().settings.iibb) || 0) / 100);
    return '$ ' + Math.round(v).toLocaleString('es-AR');
  };
  async function wishPrices(ids) {
    const out = {};
    for (let i = 0; i < ids.length; i += 50) {
      try {
        const j = await getJSON(`https://store.steampowered.com/api/appdetails?appids=${ids.slice(i, i + 50).join(',')}&cc=AR&filters=price_overview`);
        for (const id of ids.slice(i, i + 50)) {
          const p = j[id] && j[id].success && j[id].data && j[id].data.price_overview;
          out[id] = p ? { currency: p.currency, final: p.final / 100, initial: p.initial / 100, discount: p.discount_percent } : (j[id] && j[id].success ? { final: 0, initial: 0, discount: 0, free: true } : null);
        }
      } catch {}
    }
    return out;
  }
  ipcMain.handle('wishlist', async () => {
    const w = getDb().wishlist || {};
    const ids = Object.keys(w);
    const prices = ids.length ? await wishPrices(ids) : {};
    return ids.map(id => ({ kind: 'steam', id, name: w[id].name, img: w[id].img, ...(prices[id] || { nofree: true }), wished: true }))
      .sort((a, b) => (b.discount || 0) - (a.discount || 0) || a.name.localeCompare(b.name, 'es'));
  });
  ipcMain.handle('wish-toggle', (_e, item) => {
    const d = getDb(); d.wishlist = d.wishlist || {};
    const id = String(item && item.id || '');
    if (!/^\d+$/.test(id)) return false;
    if (d.wishlist[id]) { delete d.wishlist[id]; save(); return false; }
    d.wishlist[id] = { name: String(item.name || ''), img: String(item.img || ''), at: Date.now(), lastFinal: item.final || null, lastDiscount: item.discount || 0 };
    save(); return true;
  });
  async function checkWishlist() {
    const d = getDb(); const w = d.wishlist || {};
    const ids = Object.keys(w); if (!ids.length) return;
    const prices = await wishPrices(ids);
    for (const id of ids) {
      const p = prices[id], it = w[id]; if (!p || p.free) continue;
      const dropped = it.lastFinal != null && p.final < it.lastFinal - 0.001;
      const newSale = p.discount > 0 && !(it.lastDiscount > 0);
      if ((dropped || newSale) && p.discount > 0 && p.discount >= (Number(d.settings && d.settings.saleMin) || 0)) notify(`${it.name} está en oferta`, `-${p.discount}%: ahora ${await ars(p.final)} (antes ${await ars(p.initial)})`, `https://store.steampowered.com/app/${id}/`);
      it.lastFinal = p.final; it.lastDiscount = p.discount;
    }
    save();
  }
  async function checkFree() {
    const d = getDb(); d.freeSeen = d.freeSeen || {};
    const found = [];
    try { for (const g of await epicFree()) if (g.free && !d.freeSeen['epic:' + g.id]) { d.freeSeen['epic:' + g.id] = Date.now(); found.push({ name: g.name, store: 'Epic', url: g.url }); } } catch {}
    try {
      const j = await getJSON('https://store.steampowered.com/api/featuredcategories?cc=AR&l=spanish');
      for (const x of (j.specials && j.specials.items) || []) {
        if (x.discount_percent === 100 && !d.freeSeen['steam:' + x.id]) { d.freeSeen['steam:' + x.id] = Date.now(); found.push({ name: x.name, store: 'Steam', url: `https://store.steampowered.com/app/${x.id}/` }); }
      }
    } catch {}
    for (const k of Object.keys(d.freeSeen)) if (Date.now() - d.freeSeen[k] > 120 * 864e5) delete d.freeSeen[k];
    save();
    if (found.length === 1) notify(`Gratis en ${found[0].store}: ${found[0].name}`, 'Tocá para verlo en la tienda. Una vez que lo agregás a tu cuenta, es tuyo para siempre.', found[0].url);
    else if (found.length > 1) notify(`${found.length} juegos gratis para quedártelos`, found.map(f => `${f.name} (${f.store})`).join(', '), null);
  }
  setTimeout(() => { checkWishlist().catch(() => {}); checkFree().catch(() => {}); }, 60e3);
  setInterval(() => checkWishlist().catch(() => {}), 30 * 60e3);
  setInterval(() => checkFree().catch(() => {}), 3 * 3600e3);

  /* ================= Amigos de Steam ================= */
  let friendsCache = null;
  const decode = s => String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/<[^>]+>/g, '').trim();
  ipcMain.handle('friends', async () => {
    if (friendsCache && Date.now() - friendsCache.at < 60e3) return friendsCache.res;
    const user = steamInfo.user || readJSON('detected-meta.json', {}).steamUser;
    if (!user) return { status: 'nosteam' };
    try {
      const r = await fetch(`https://steamcommunity.com/profiles/${user.id64}/friends/`, { signal: AbortSignal.timeout(12000) });
      const html = await r.text();
      if (/private_profile|profile_private_info/.test(html) && !/friend_block_v2/.test(html)) return { status: 'private' };
      const list = [];
      const re = /class="selectable friend_block_v2 persona ([a-z-]+)\s*"[^>]*data-steamid="(\d+)"[\s\S]*?<img src="([^"]+)"[\s\S]*?<div class="friend_block_content">([\s\S]*?)<br>[\s\S]*?<span class="friend_small_text">([\s\S]*?)<\/span>\s*<\/div>/g;
      let m;
      while ((m = re.exec(html))) {
        const game = /friend_game_link">([^<]*)/.exec(m[5]);
        list.push({ state: m[1], id: m[2], avatar: m[3], name: decode(m[4]), game: game ? decode(game[1]) : '', profile: `https://steamcommunity.com/profiles/${m[2]}` });
      }
      const res = { status: 'ok', inGame: list.filter(f => f.state === 'in-game'), online: list.filter(f => f.state === 'online'), offline: list.filter(f => f.state === 'offline').length, offlineList: list.filter(f => f.state === 'offline'), total: list.length };
      friendsCache = { at: Date.now(), res };
      return res;
    } catch { return { status: 'offline' }; }
  });
  return { playing: () => [...playingNow] };
};
