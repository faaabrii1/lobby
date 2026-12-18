// ================= Puerta para Atlas (asistente de voz) =================
// Apagada para todos: solo se prende si en la carpeta de datos de Nexo existe atlas-puerta.json con una llave,
// y ese archivo lo crea Atlas en la PC donde está instalado. En cualquier otro Nexo esto no hace nada.
// Escucha solo dentro de la PC (127.0.0.1), pide la llave en cada pedido y rechaza a los navegadores.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ipcMain } = require('electron');

module.exports = function puertaAtlas(app, getWin) {
  let cfg;
  try { cfg = JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'atlas-puerta.json'), 'utf8')); } catch { cfg = null; }
  if (!cfg || typeof cfg.token !== 'string' || cfg.token.length < 24) { ipcMain.handle('atlas-activa', () => false); return; }
  const llave = Buffer.from(cfg.token);
  const puerto = Number(cfg.port) || 47920;
  const pendientes = new Map();
  const eventos = [];
  let n = 0, seq = 0;

  ipcMain.handle('atlas-activa', () => true);
  ipcMain.handle('atlas-resp', (_e, id, r) => { const p = pendientes.get(id); if (p) { pendientes.delete(id); p(r); } });
  ipcMain.on('atlas-evento', (_e, ev) => {
    if (!ev || typeof ev !== 'object') return;
    eventos.push({ ...ev, n: ++seq, t: Date.now() });
    if (eventos.length > 200) eventos.shift();
  });

  const pedir = cmd => new Promise(res => {
    const win = getWin();
    if (!win || win.isDestroyed()) return res({ ok: false, error: 'Nexo no está listo' });
    const id = ++n;
    pendientes.set(id, res);
    win.webContents.send('atlas-cmd', { ...cmd, id });
    setTimeout(() => { if (pendientes.has(id)) { pendientes.delete(id); res({ ok: false, error: 'Nexo no respondió' }); } }, 15000);
  });

  const valida = h => { const b = Buffer.from(String(h || '')); return b.length === llave.length && crypto.timingSafeEqual(b, llave); };

  const srv = http.createServer((req, res) => {
    const fin = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
    if (req.headers.origin || !valida(req.headers['x-atlas-token'])) return fin(403, { ok: false });
    const url = new URL(req.url, 'http://127.0.0.1');
    if (req.method === 'GET' && url.pathname === '/eventos') {
      const desde = Number(url.searchParams.get('desde')) || 0;
      return fin(200, { ok: true, seq, eventos: eventos.filter(e => e.n > desde) });
    }
    if (req.method === 'POST' && url.pathname === '/cmd') {
      let cuerpo = '';
      req.on('data', c => { cuerpo += c; if (cuerpo.length > 100000) req.destroy(); });
      req.on('end', async () => {
        let cmd;
        try { cmd = JSON.parse(cuerpo); } catch { return fin(400, { ok: false }); }
        if (!cmd || typeof cmd.accion !== 'string') return fin(400, { ok: false });
        if (cmd.mostrar) { const w = getWin(); if (w && !w.isDestroyed()) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); } }
        fin(200, await pedir(cmd));
      });
      return;
    }
    fin(404, { ok: false });
  });
  srv.on('error', e => { try { fs.appendFileSync(path.join(app.getPath('userData'), 'nexo-arranque.log'), `${new Date().toISOString()} atlas-puerta: ${e && e.message}\n`); } catch {} });
  srv.listen(puerto, '127.0.0.1');
};
