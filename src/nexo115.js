// Nexo 1.15: descargas e instalaciones en vivo.
// Steam guarda el progreso de cada descarga en steamapps/appmanifest_<id>.acf (bytes bajados y bytes a bajar).
// Epic marca las instalaciones a medias en sus manifiestos, pero no dice cuánto falta.
// Ninguna de las dos deja que otro programa pause o cancele: esos botones abren sus pantallas de descargas.
const fs = require('fs');
const path = require('path');

module.exports = function nexo115(ctx) {
  const { ipcMain, shell, getWin, steamInfo, extraLibs = [] } = ctx;
  const cache = new Map(); // archivo -> { mtime, data }
  const prev = new Map();  // clave -> { done, at, speed }
  let last = '[]', timer = 0, active = [];
  const live = new Map();  // clave -> { mtime, mDone, size0, est }: progreso entre una escritura y otra de Steam
  // Steam escribe el progreso en su archivo cada tanto (a veces pasa más de un minuto). Mientras tanto,
  // lo que crece la carpeta steamapps/downloading/<id> dice cuánto bajó en el momento.
  function dirSize(dir) {
    let total = 0, n = 0; const stack = [dir];
    while (stack.length && n < 40000) {
      const d = stack.pop(); let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
      for (const e of ents) { n++; const p = path.join(d, e.name); if (e.isDirectory()) stack.push(p); else { try { total += fs.statSync(p).size; } catch {} } }
    }
    return total;
  }

  const num = (t, k) => Number((t.match(new RegExp('"' + k + '"\\s+"(\\d+)"', 'i')) || [])[1]) || 0;
  const str = (t, k) => (t.match(new RegExp('"' + k + '"\\s+"([^"]*)"', 'i')) || [])[1] || '';

  function readSteam() {
    const out = [], seenLib = new Set(), seenApp = new Set();
    for (const lib of [...(steamInfo.libs || []), ...extraLibs]) {
      const lk = path.resolve(lib).toLowerCase(); if (seenLib.has(lk)) continue; seenLib.add(lk);
      const dir = path.join(lib, 'steamapps');
      let files = []; try { files = fs.readdirSync(dir).filter(f => /^appmanifest_\d+\.acf$/i.test(f)); } catch { continue; }
      for (const f of files) {
        const p = path.join(dir, f);
        let st; try { st = fs.statSync(p); } catch { continue; }
        let c = cache.get(p);
        if (!c || c.mtime !== st.mtimeMs) {
          let t; try { t = fs.readFileSync(p, 'utf8'); } catch { continue; }
          c = { mtime: st.mtimeMs, data: {
            appId: str(t, 'appid'), name: str(t, 'name'), flags: num(t, 'StateFlags'),
            dl: num(t, 'BytesDownloaded'), dlTotal: num(t, 'BytesToDownload'), st: num(t, 'BytesStaged'), stTotal: num(t, 'BytesToStage'),
            installed: num(t, 'SizeOnDisk') > 0,
          } };
          cache.set(p, c);
        }
        const d = c.data;
        const left = (d.dlTotal > 0 && d.dl < d.dlTotal) || (d.stTotal > 0 && d.st < d.stTotal);
        if (!d.appId || !left || seenApp.has(d.appId)) continue;
        seenApp.add(d.appId);
        const total = d.dlTotal + d.stTotal, done = Math.min(d.dl, d.dlTotal) + Math.min(d.st, d.stTotal);
        // Bits de StateFlags: 256 = actualizando, 512 = en pausa,
        // 1024 = empezada: Steam la está bajando ahora
        const state = d.flags & 512 ? 'paused' : d.flags & (256 | 1024) ? (d.dl >= d.dlTotal ? 'installing' : 'downloading') : 'queued';
        // Actualización que Steam anotó pero no empezó (sin nada bajado): no es una descarga en curso
        if (state === 'queued' && d.installed && done === 0) { seenApp.delete(d.appId); continue; }
        let shown = done;
        const lk = 'steam-' + d.appId;
        if (state === 'downloading') {
          const size = dirSize(path.join(dir, 'downloading', d.appId));
          let L = live.get(lk);
          if (!L || L.mtime !== c.mtime) { L = { mtime: c.mtime, mDone: done, size0: size, est: done }; live.set(lk, L); }
          // Lo bajado viene comprimido y en disco queda descomprimido: se ajusta con la proporción que da Steam
          const ratio = d.dlTotal && d.stTotal ? Math.min(1, d.dlTotal / d.stTotal) : 1;
          L.est = Math.max(L.est, Math.min(d.dlTotal - 1, L.mDone + Math.max(0, size - L.size0) * ratio));
          shown = Math.max(done, Math.round(L.est));
        } else live.delete(lk);
        out.push({ key: 'steam-' + d.appId, store: 'steam', appId: d.appId, name: d.name, kind: d.installed ? 'update' : 'install', total, done: shown, state,
          cover: `https://cdn.cloudflare.steamstatic.com/steam/apps/${d.appId}/library_600x900.jpg`,
          coverAlt: `https://cdn.cloudflare.steamstatic.com/steam/apps/${d.appId}/header.jpg` });
      }
    }
    return out;
  }

  function readEpic() {
    const out = [], pd = process.env.ProgramData || 'C:\\ProgramData';
    const dir = path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests');
    let files = []; try { files = fs.readdirSync(dir).filter(f => f.endsWith('.item')); } catch { return out; }
    for (const f of files) {
      let m; try { m = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
      if (!m.bIsIncompleteInstall || !m.AppName || /^UE_/.test(m.AppName)) continue;
      out.push({ key: 'epic-' + m.AppName, store: 'epic', name: m.DisplayName || m.AppName, kind: 'install', total: 0, done: 0, state: 'downloading' });
    }
    return out;
  }

  function tick() {
    const now = Date.now();
    const list = [...readSteam(), ...readEpic()];
    for (const it of list) {
      const p = prev.get(it.key);
      // Velocidad: lo que avanzó desde la última vez que Steam escribió el archivo, suavizado
      if (p && it.done > p.done) { const inst = (it.done - p.done) / ((now - p.at) / 1000); it.speed = p.speed ? p.speed * .6 + inst * .4 : inst; prev.set(it.key, { done: it.done, at: now, speed: it.speed }); }
      else if (p) { it.speed = it.state === 'downloading' || it.state === 'installing' ? (now - p.at < 12000 ? p.speed : 0) : 0; }
      else { it.speed = 0; prev.set(it.key, { done: it.done, at: now, speed: 0 }); }
      if (it.speed > 0 && it.state === 'queued') it.state = 'downloading';
      it.eta = it.speed > 0 && it.total ? Math.round((it.total - it.done) / it.speed) : null;
    }
    // Lo que estaba y ya no está: terminó (o se canceló)
    const gone = active.filter(a => !list.some(b => b.key === a.key)).map(a => ({ key: a.key, name: a.name, store: a.store, appId: a.appId, finished: a.total ? a.done / a.total > .97 : true }));
    for (const g of gone) prev.delete(g.key);
    active = list;
    const json = JSON.stringify(list.map(x => ({ ...x, speed: Math.round(x.speed || 0) })));
    const w = getWin();
    if (w && !w.isDestroyed() && (json !== last || gone.length)) { last = json; w.webContents.send('downloads', { list: JSON.parse(json), gone }); }
  }

  function loop() { try { tick(); } catch {} timer = setTimeout(loop, active.length ? 1000 : 4000); }
  setTimeout(loop, 3000);

  ipcMain.handle('downloads-now', () => { try { tick(); } catch {} return active; });
  // Pausar y cancelar se hacen en la tienda: abrimos su pantalla de descargas
  ipcMain.handle('downloads-open', (_e, store) => {
    if (store === 'epic') shell.openExternal('com.epicgames.launcher://store/library');
    else shell.openExternal('steam://open/downloads');
    return true;
  });
  return { stop: () => clearTimeout(timer) };
};
