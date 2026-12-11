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

  /* ================= Música (Spotify y lo que suene) =================
     Usa los controles multimedia de Windows (los mismos del volumen de Windows): sin cuenta ni contraseña.
     Un PowerShell queda mirando qué suena y recibe órdenes (pausa, siguiente, anterior) por su entrada. */
  let mus = null, musState = null, musArt = null, musWant = false;
  const MUSIC_PS = String.raw`$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation` + '`' + String.raw`1' })[0]
function Await($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $null = $task.Wait(4000); if ($task.IsCompleted) { $task.Result } else { $null } }
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
if (-not $mgr) { [Console]::Out.WriteLine('ERR'); exit }
function Pick { $all = @($mgr.GetSessions()); $sp = $all | Where-Object { $_.SourceAppUserModelId -match 'Spotify' } | Select-Object -First 1; if ($sp) { return $sp }; $pl = $all | Where-Object { "$($_.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing' } | Select-Object -First 1; if ($pl) { return $pl }; return $mgr.GetCurrentSession() }
$inp = New-Object System.IO.StreamReader([Console]::OpenStandardInput()); $pend = $inp.ReadLineAsync(); $last = ''; $lastKey = ''; $tick = 0
while ($true) {
  if ($pend.IsCompleted) {
    $cmd = $pend.Result; if ($cmd -eq $null) { exit }
    $s = Pick
    if ($s) {
      if ($cmd -eq 'toggle') { $null = Await ($s.TryTogglePlayPauseAsync()) ([bool]) }
      elseif ($cmd -eq 'next') { $null = Await ($s.TrySkipNextAsync()) ([bool]) }
      elseif ($cmd -eq 'prev') { $null = Await ($s.TrySkipPreviousAsync()) ([bool]) }
      elseif ($cmd -like 'seek *') { $sec = [double]($cmd.Substring(5)); $null = Await ($s.TryChangePlaybackPositionAsync([long]($sec * 10000000))) ([bool]) }
    }
    $pend = $inp.ReadLineAsync(); $tick = 99
  }
  $tick++
  if ($tick -ge 6) {
    $tick = 0; $s = Pick
    if (-not $s) { $line = 'NONE' } else {
      $p = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
      $tl = $s.GetTimelineProperties(); $pb = $s.GetPlaybackInfo()
      $key = "$($s.SourceAppUserModelId)|$($p.Title)|$($p.Artist)"
      if ($key -ne $lastKey -and $p -and $p.Thumbnail) {
        $st = Await ($p.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
        if ($st) {
          $sz = [uint32]([Windows.Storage.Streams.IRandomAccessStream].GetProperty('Size').GetValue($st))
          if ($sz -gt 0 -and $sz -lt 3000000) {
            $ins = [Windows.Storage.Streams.IRandomAccessStream].GetMethod('GetInputStreamAt').Invoke($st, @([uint64]0))
            $rd = [Windows.Storage.Streams.DataReader]::new($ins); $n = Await ($rd.LoadAsync($sz)) ([uint32])
            if ($n) { $buf = New-Object byte[] $n; $rd.ReadBytes($buf); [Console]::Out.WriteLine('ART ' + [Convert]::ToBase64String($buf)) }
          }
        }
      }
      if ($key -ne $lastKey -and -not ($p -and $p.Thumbnail)) { [Console]::Out.WriteLine('ART ') }
      $lastKey = $key
      $line = 'NOW ' + ([pscustomobject]@{ app = $s.SourceAppUserModelId; title = $p.Title; artist = $p.Artist; album = $p.AlbumTitle; status = "$($pb.PlaybackStatus)"; pos = [math]::Round($tl.Position.TotalSeconds, 1); end = [math]::Round($tl.EndTime.TotalSeconds, 1); canNext = $pb.Controls.IsNextEnabled; canPrev = $pb.Controls.IsPreviousEnabled } | ConvertTo-Json -Compress)
    }
    if ($line -ne $last) { [Console]::Out.WriteLine($line); $last = $line }
    [Console]::Out.Flush()
  }
  Start-Sleep -Milliseconds 150
}`;
  function musicStop() { musWant = false; if (mus) { try { mus.stdin.end(); mus.kill(); } catch {} mus = null; } }
  function musicStart() {
    musWant = true; if (mus || shotMode && !process.argv.includes('--music')) return;
    try {
      const f = path.join(app.getPath('temp'), 'nexo-music.ps1');
      fs.writeFileSync(f, '\ufeff' + MUSIC_PS);
      mus = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', f], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    } catch { mus = null; return; }
    const me = mus; let buf = '';
    me.stdout.setEncoding('utf8');
    me.stdout.on('data', d => {
      buf += d; let i;
      while ((i = buf.indexOf('\n')) > -1) {
        const l = buf.slice(0, i).replace(/\r$/, ''); buf = buf.slice(i + 1);
        if (l.startsWith('ART ')) { const b = l.slice(4).trim(); musArt = b ? 'data:image/png;base64,' + b : null; send('music-art', musArt); }
        else if (l === 'NONE' || l === 'ERR') { musState = null; send('music', null); }
        else if (l.startsWith('NOW ')) { try { const v = JSON.parse(l.slice(4)); v.at = Date.now(); v.spotify = /spotify/i.test(v.app || ''); musState = v.title ? v : null; send('music', musState); } catch {} }
      }
    });
    me.on('exit', () => { if (mus === me) { mus = null; if (musWant) setTimeout(() => { if (musWant && !mus) musicStart(); }, 5000); } });
  }
  ipcMain.handle('music-start', () => { musicStart(); return { now: musState, art: musArt }; });
  ipcMain.handle('music-stop', () => { musicStop(); return true; });
  ipcMain.handle('music-cmd', (_e, c) => {
    if (!mus) return false; const cmd = String(c || '');
    if (!/^(toggle|next|prev|seek \d+(\.\d+)?)$/.test(cmd)) return false;
    try { mus.stdin.write(cmd + '\n'); } catch { return false; }
    return true;
  });
  ipcMain.handle('music-open', () => { shell.openExternal('spotify:').catch(() => {}); return true; });
  app.on('will-quit', musicStop);

  /* ================= Escuchando / Mirando =================
     Mira el título de la ventana de Spotify y de los navegadores (solo YouTube, Twitch, Netflix, etc.). */
  const run = (cmd, args, ms = 8000) => new Promise(res => execFile(cmd, args, { windowsHide: true, timeout: ms, maxBuffer: 1 << 20 }, (err, out) => res(err ? '' : String(out))));
  const SITES = [[/ - YouTube( Music)?$/i, 'YouTube'], [/ - Twitch$/i, 'Twitch'], [/^Netflix$| - Netflix$/i, 'Netflix'], [/ \| Disney\+$|Disney\+$/i, 'Disney+'], [/Prime Video/i, 'Prime Video'], [/ - Kick$/i, 'Kick'], [/ \| Max$|^Max$/i, 'Max']];
  let mediaCache = { at: 0, v: null };
  async function mediaNow() {
    if (musState && musState.spotify && musState.status === 'Playing') return { kind: 'listen', app: 'Spotify', title: String(musState.title).slice(0, 90), by: String(musState.artist || '').slice(0, 60) };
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
  const VENDOR = new Map([['rnnoise_simd.wasm', 'rnnoise/rnnoise_simd.wasm'], ['rnnoise.wasm', 'rnnoise/rnnoise.wasm'], ['dfn3.wasm', 'dfn/denoise_voice_core_bg.wasm']]);
  ipcMain.handle('vendor-file', (_e, name) => { if (!VENDOR.has(name)) return null; try { return fs.readFileSync(path.join(__dirname, 'renderer', 'vendor', VENDOR.get(name))); } catch { return null; } });

  /* ================= Chat en el panel del juego =================
     La ventana principal manda un resumen (llamada, últimos mensajes) y el panel lo muestra. */
  let chatSnap = null;
  ipcMain.handle('ov-chat-push', (_e, v) => { chatSnap = v; const { BrowserWindow } = require('electron'); for (const w of BrowserWindow.getAllWindows()) if (w !== getWin() && !w.isDestroyed()) w.webContents.send('ov-chat', v); return true; });
  ipcMain.handle('ov-chat-get', () => chatSnap);
  ipcMain.handle('ov-chat-cmd', (_e, cmd) => { send('ov-chat-cmd', cmd); return true; });

  ipcMain.handle('app-restart', () => { if (shotMode) return false; app.relaunch(); app.exit(0); return true; });

  return { pttStop, clipHotkey, musicStop };
};
