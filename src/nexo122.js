// Nexo 1.22: pulsar para hablar (anda aunque estés adentro del juego), lo que estás escuchando o mirando,
// repetición instantánea, el chat dentro del panel del juego y el respaldo de la biblioteca.
const { spawn, execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

module.exports = function nexo122(ctx) {
  const { app, ipcMain, shell, dialog, getWin, getDb, save, dataDir, shotMode } = ctx;
  const send = (ch, v) => { const w = getWin(); if (w && !w.isDestroyed()) w.webContents.send(ch, v); };

  /* ================= Pulsar para hablar =================
     Un PowerShell chiquito mira si la tecla (o botón del mouse) está apretada, cada 15 ms.
     Solo mira esa tecla, y solo mientras estás en una llamada con el modo activado. */
  let ptt = null, pttVk = 0;
  function pttStop() { if (ptt) { try { ptt.kill(); } catch {} ptt = null; } pttVk = 0; }
  function pttStart(vk) {
    vk = Number(vk) | 0; if (vk < 1 || vk > 254) return false;
    if (ptt && pttVk === vk) return true;
    pttStop(); pttVk = vk;
    const script = `$ErrorActionPreference='Stop'
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public static class NexoKey{[DllImport("user32.dll")]public static extern short GetAsyncKeyState(int v);}'
$prev = $false
while ($true) {
  $d = ([NexoKey]::GetAsyncKeyState(${vk}) -band 0x8000) -ne 0
  if ($d -ne $prev) { if ($d) { [Console]::Out.WriteLine('1') } else { [Console]::Out.WriteLine('0') }; [Console]::Out.Flush(); $prev = $d }
  Start-Sleep -Milliseconds 15
}`;
    try {
      const f = path.join(app.getPath('temp'), 'nexo-ptt.ps1');
      fs.writeFileSync(f, '\ufeff' + script);
      ptt = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', f], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch { ptt = null; return false; }
    const me = ptt; let buf = '';
    me.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) > -1) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l === '1' || l === '0') send('ptt', l === '1'); } });
    me.on('exit', () => { if (ptt === me) { ptt = null; pttVk = 0; } });
    return true;
  }
  ipcMain.handle('ptt-start', (_e, vk) => pttStart(vk));
  ipcMain.handle('ptt-stop', () => { pttStop(); return true; });
  app.on('will-quit', pttStop);

  /* ================= Escuchando / Mirando =================
     Mira el título de la ventana de Spotify y de los navegadores (solo YouTube, Twitch, Netflix, etc.). */
  const run = (cmd, args, ms = 8000) => new Promise(res => execFile(cmd, args, { windowsHide: true, timeout: ms, maxBuffer: 1 << 20 }, (err, out) => res(err ? '' : String(out))));
  const SITES = [[/ - YouTube( Music)?$/i, 'YouTube'], [/ - Twitch$/i, 'Twitch'], [/^Netflix$| - Netflix$/i, 'Netflix'], [/ \| Disney\+$|Disney\+$/i, 'Disney+'], [/Prime Video/i, 'Prime Video'], [/ - Kick$/i, 'Kick'], [/ \| Max$|^Max$/i, 'Max']];
  let mediaCache = { at: 0, v: null };
  async function mediaNow() {
    if (Date.now() - mediaCache.at < 8000) return mediaCache.v;
    const out = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      "Get-Process -Name Spotify,chrome,msedge,firefox,brave,opera -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle } | ForEach-Object { $_.ProcessName + '|' + $_.MainWindowTitle }"]);
    let v = null;
    for (const line of out.split(/\r?\n/)) {
      const i = line.indexOf('|'); if (i < 0) continue;
      const proc = line.slice(0, i).toLowerCase(), title = line.slice(i + 1).trim();
      if (proc === 'spotify' && / - /.test(title) && !/^Spotify/i.test(title)) { const [artist, ...song] = title.split(' - '); v = { kind: 'listen', app: 'Spotify', title: song.join(' - ').slice(0, 90), by: artist.slice(0, 60) }; break; }
      if (proc !== 'spotify') {
        const clean = title.replace(/ [-—] (Google Chrome|Microsoft​? Edge|Mozilla Firefox|Brave|Opera)$/i, '').replace(/^\(\d+\) /, '');
        for (const [rx, site] of SITES) if (rx.test(clean)) { const t = clean.replace(rx, '').trim(); v = v || { kind: site === 'YouTube' && /YouTube Music/i.test(clean) ? 'listen' : 'watch', app: site, title: t.slice(0, 90) }; }
      }
    }
    mediaCache = { at: Date.now(), v };
    return v;
  }
  ipcMain.handle('media-now', () => mediaNow());

  /* ================= Repetición instantánea =================
     Graba la pantalla adentro de Nexo; acá solo se guarda el archivo en Videos\Nexo. */
  const clipsDir = () => path.join(app.getPath('videos'), 'Nexo');
  ipcMain.handle('clip-save', async (_e, bytes, game) => {
    try {
      const dir = clipsDir(); fs.mkdirSync(dir, { recursive: true });
      const d = new Date(), pad = n => String(n).padStart(2, '0');
      const safe = String(game || 'Clip').replace(/[<>:"/\\|?*\x00-\x1f]+/g, '').trim().slice(0, 60) || 'Clip';
      const f = path.join(dir, `${safe} ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(d.getSeconds())}.webm`);
      fs.writeFileSync(f, Buffer.from(bytes));
      return { ok: true, file: f, name: path.basename(f), size: fs.statSync(f).size };
    } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  });
  ipcMain.handle('clip-folder', () => { const dir = clipsDir(); fs.mkdirSync(dir, { recursive: true }); shell.openPath(dir); return true; });
  ipcMain.handle('clip-show', (_e, f) => { if (typeof f === 'string' && f.startsWith(clipsDir())) shell.showItemInFolder(f); return true; });
  ipcMain.handle('clip-read', (_e, f) => { if (typeof f !== 'string' || !f.startsWith(clipsDir())) return null; try { return fs.readFileSync(f); } catch { return null; } });
  function clipHotkey() { send('clip-hotkey', true); }
  // La pantalla principal, para grabar la repetición sin preguntar cada vez
  ipcMain.handle('clip-source', async () => {
    const { desktopCapturer, screen } = require('electron');
    try {
      const list = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
      const prim = String(screen.getPrimaryDisplay().id), d = screen.getPrimaryDisplay();
      const s = list.find(x => x.display_id === prim) || list[0];
      return s ? { id: s.id, w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor) } : null;
    } catch { return null; }
  });

  /* ================= Archivos propios de Nexo (supresión de ruido) ================= */
  const VENDOR = new Set(['rnnoise_simd.wasm', 'rnnoise.wasm']);
  ipcMain.handle('vendor-file', (_e, name) => { if (!VENDOR.has(name)) return null; try { return fs.readFileSync(path.join(__dirname, 'renderer', 'vendor', 'rnnoise', name)); } catch { return null; } });

  /* ================= Chat en el panel del juego =================
     La ventana principal manda un resumen (llamada, últimos mensajes) y el panel lo muestra. */
  let chatSnap = null;
  ipcMain.handle('ov-chat-push', (_e, v) => { chatSnap = v; const { BrowserWindow } = require('electron'); for (const w of BrowserWindow.getAllWindows()) if (w !== getWin() && !w.isDestroyed()) w.webContents.send('ov-chat', v); return true; });
  ipcMain.handle('ov-chat-get', () => chatSnap);
  ipcMain.handle('ov-chat-cmd', (_e, cmd) => { send('ov-chat-cmd', cmd); return true; });

  ipcMain.handle('app-restart', () => { if (shotMode) return false; app.relaunch(); app.exit(0); return true; });

  return { pttStop, clipHotkey };
};
