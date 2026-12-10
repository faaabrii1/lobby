// Nexo 1.8: atajos globales, inicio con Windows, barra de rendimiento sobre el juego,
// avisos de actualizaciones pendientes e invitaciones por el chat de Steam.
const { BrowserWindow, globalShortcut, screen, Notification } = require('electron');
const path = require('path');

const KEYS = { show: 'Control+Alt+N', overlay: 'Control+Alt+O' };

module.exports = function nexo18(ctx) {
  const { app, ipcMain, shell, getWin, getGames, getDb, save, shotMode } = ctx;

  /* ================= Mostrar / esconder Nexo desde cualquier lado ================= */
  function toggleMain() {
    const w = getWin(); if (!w) return;
    if (w.isVisible() && w.isFocused() && !w.isMinimized()) w.hide();
    else { if (w.isMinimized()) w.restore(); w.show(); w.focus(); }
  }

  /* ================= Barra de rendimiento (siempre arriba, no recibe clics) ================= */
  let ov = null;
  function overlayPos() {
    const d = screen.getPrimaryDisplay().workArea;
    const corner = getDb().settings.overlayCorner || 'tl';
    const W = 420, H = 48, m = 12;
    return { x: corner.endsWith('r') ? d.x + d.width - W - m : d.x + m, y: corner.startsWith('b') ? d.y + d.height - H - m : d.y + m, width: W, height: H };
  }
  function showOverlay() {
    if (ov && !ov.isDestroyed()) return;
    ov = new BrowserWindow({
      ...overlayPos(), frame: false, transparent: true, resizable: false, movable: false, focusable: false,
      skipTaskbar: true, alwaysOnTop: true, hasShadow: false, show: false,
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
    });
    ov.setAlwaysOnTop(true, 'screen-saver');
    ov.setIgnoreMouseEvents(true);
    ov.setVisibleOnAllWorkspaces(true);
    ov.loadFile(path.join(__dirname, 'renderer', 'overlay.html'));
    ov.once('ready-to-show', () => ov && ov.showInactive());
    ov.on('closed', () => { ov = null; });
  }
  function hideOverlay() { if (ov && !ov.isDestroyed()) ov.close(); ov = null; }
  function toggleOverlay() {
    const on = !(ov && !ov.isDestroyed());
    on ? showOverlay() : hideOverlay();
    const w = getWin(); if (w) w.webContents.send('overlay', on);
    return on;
  }
  ipcMain.handle('overlay-toggle', () => toggleOverlay());
  ipcMain.handle('overlay-state', () => !!(ov && !ov.isDestroyed()));
  ipcMain.handle('overlay-corner', (_e, c) => {
    if (!['tl', 'tr', 'bl', 'br'].includes(c)) return;
    getDb().settings.overlayCorner = c; save();
    if (ov && !ov.isDestroyed()) ov.setBounds(overlayPos());
  });

  /* ================= Iniciar con Windows ================= */
  function applyLogin() {
    if (!app.isPackaged) return; // en desarrollo registraría electron.exe
    app.setLoginItemSettings({ openAtLogin: !!getDb().settings.startWithWindows, path: process.execPath, args: ['--hidden'] });
  }
  ipcMain.handle('login-item', (_e, on) => { getDb().settings.startWithWindows = !!on; save(); applyLogin(); return !!on; });

  /* ================= Avisos de actualizaciones de juegos ================= */
  function checkUpdates() {
    const db = getDb(); db.updSeen = db.updSeen || {};
    const now = [...getGames().values()].filter(g => g.needsUpdate && !g.hidden);
    const fresh = now.filter(g => !db.updSeen[g.id]);
    const ids = new Set(now.map(g => g.id));
    for (const k of Object.keys(db.updSeen)) if (!ids.has(k)) delete db.updSeen[k];
    for (const g of fresh) db.updSeen[g.id] = Date.now();
    if (fresh.length) save();
    if (!fresh.length || !db.settings.notify || !Notification.isSupported()) return;
    const n = new Notification({
      title: fresh.length === 1 ? `${fresh[0].name} tiene una actualización` : `${fresh.length} juegos tienen actualizaciones`,
      body: fresh.length === 1 ? 'Se descarga cuando lo abrís desde Nexo, o tocá para verlo.' : fresh.map(g => g.name).slice(0, 5).join(', '),
    });
    n.on('click', () => { const w = getWin(); if (!w) return; w.show(); w.focus(); w.webContents.send('goto-updates'); });
    n.show();
  }
  // Steam y Epic: abre la sección de descargas para actualizar todo junto
  ipcMain.handle('open-downloads', (_e, store) => {
    if (store === 'steam') shell.openExternal('steam://open/downloads');
    else if (store === 'epic') shell.openExternal('com.epicgames.launcher://store/library');
  });

  /* ================= Invitar a un amigo por el chat de Steam ================= */
  // Abre la ventana de chat de Steam con ese amigo; el mensaje lo mandás vos
  ipcMain.handle('steam-chat', (_e, id) => { if (/^\d{17}$/.test(String(id))) shell.openExternal('steam://friends/message/' + id); });

  // ¿Está abierto un programa? (para saber si DSX convierte el DualSense en un control de Xbox)
  ipcMain.handle('proc-running', (_e, name) => new Promise(res => {
    if (!/^[\w .-]+\.exe$/i.test(String(name))) return res(false);
    require('child_process').execFile('tasklist', ['/FI', 'IMAGENAME eq ' + name, '/NH', '/FO', 'CSV'], { windowsHide: true }, (err, out) => res(!err && String(out).toLowerCase().includes('"' + name.toLowerCase() + '"')));
  }));

  function setup() {
    if (shotMode) return;
    globalShortcut.register(KEYS.show, toggleMain);
    globalShortcut.register(KEYS.overlay, toggleOverlay);
    app.on('will-quit', () => globalShortcut.unregisterAll());
    applyLogin();
    setTimeout(checkUpdates, 90e3);
    setInterval(checkUpdates, 10 * 60e3);
  }
  return { setup, keys: KEYS };
};
