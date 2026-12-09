// Xbox: juegos de tu cuenta que no están en esta PC.
// Iniciás sesión en la página oficial de Microsoft (Lobby nunca ve la contraseña). Lobby usa su propio
// registro de aplicación en Microsoft (XBOX_CLIENT_ID) y guarda solo el token, cifrado con Windows.
// Xbox informa los juegos que jugaste alguna vez en tu cuenta (historial), no una lista de compras.
const crypto = require('crypto');
const fs = require('fs');

const XBOX_CLIENT_ID = ''; // "Application (client) ID" del registro de Lobby en Microsoft Entra
const REDIRECT = 'https://login.microsoftonline.com/common/oauth2/nativeclient';
const SCOPE = 'XboxLive.signin offline_access';
const MS = 'https://login.microsoftonline.com/consumers/oauth2/v2.0';

module.exports = function xbox({ BrowserWindow, safeStorage, session, shell, file, getWin }) {
  const PART = 'persist:xbox-login';
  const AUTH = file('xbox-auth.bin');
  let auth;
  const load = () => {
    if (auth !== undefined) return auth;
    try { const b = fs.readFileSync(AUTH); auth = JSON.parse(safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : b.toString()); }
    catch { auth = null; }
    return auth;
  };
  const save = a => {
    auth = a;
    if (!a) { try { fs.unlinkSync(AUTH); } catch {} return; }
    const t = JSON.stringify(a);
    fs.writeFileSync(AUTH, safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(t) : t);
  };

  async function post(url, body, json) {
    const r = await fetch(url, {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: json ? { 'Content-Type': 'application/json', Accept: 'application/json', 'x-xbl-contract-version': '1' } : { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: json ? JSON.stringify(body) : new URLSearchParams(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error_description || j.error || ('HTTP ' + r.status)); e.rejected = r.status >= 400 && r.status < 500; e.xerr = j.XErr; throw e; }
    return j;
  }
  // Token de Microsoft → token de usuario de Xbox → token XSTS para las APIs de Xbox Live
  async function xboxTokens(msAccess) {
    const u = await post('https://user.auth.xboxlive.com/user/authenticate', {
      Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: 'd=' + msAccess },
      RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT',
    }, true);
    const x = await post('https://xsts.auth.xboxlive.com/xsts/authorize', {
      Properties: { SandboxId: 'RETAIL', UserTokens: [u.Token] }, RelyingParty: 'http://xboxlive.com', TokenType: 'JWT',
    }, true);
    const claim = (x.DisplayClaims && x.DisplayClaims.xui && x.DisplayClaims.xui[0]) || {};
    return { xsts: x.Token, uhs: claim.uhs, xuid: claim.xid, gamertag: claim.gtg || '', xstsExpires: Date.parse(x.NotAfter) || Date.now() + 3600e3 };
  }
  async function fromMs(j) {
    const ms = { access: j.access_token, refresh: j.refresh_token, expires: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
    return { ...ms, ...(await xboxTokens(ms.access)) };
  }
  // Sesión válida, o 'noclient' / 'login' / 'offline' / 'noxbox'
  async function sessionOk() {
    if (!XBOX_CLIENT_ID) return 'noclient';
    const a = load();
    if (!a) return 'login';
    if (Date.now() < a.xstsExpires - 120e3 && a.xsts) return a;
    try {
      const j = await post(MS + '/token', { client_id: XBOX_CLIENT_ID, grant_type: 'refresh_token', refresh_token: a.refresh, scope: SCOPE });
      const n = await fromMs(j); save(n); return n;
    } catch (e) {
      if (e.xerr) return 'noxbox';
      if (e.rejected) { save(null); return 'login'; }
      return 'offline';
    }
  }

  function login() {
    return new Promise(resolve => {
      if (!XBOX_CLIENT_ID) return resolve({ ok: false, error: 'noclient' });
      const verifier = crypto.randomBytes(32).toString('base64url');
      const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
      const state = crypto.randomBytes(12).toString('hex');
      const url = MS + '/authorize?' + new URLSearchParams({
        client_id: XBOX_CLIENT_ID, response_type: 'code', redirect_uri: REDIRECT, scope: SCOPE,
        code_challenge: challenge, code_challenge_method: 'S256', state, prompt: 'select_account',
      });
      const w = new BrowserWindow({ parent: getWin(), modal: true, width: 520, height: 720, autoHideMenuBar: true, backgroundColor: '#ffffff',
        title: 'Iniciar sesión con Microsoft', webPreferences: { partition: PART, contextIsolation: true, nodeIntegration: false } });
      w.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https:\/\//.test(u)) shell.openExternal(u); return { action: 'deny' }; });
      let done = false;
      const finish = v => { if (done) return; done = true; resolve(v); if (!w.isDestroyed()) w.close(); };
      const check = async (e, u) => {
        if (!u.startsWith(REDIRECT)) return;
        if (e && e.preventDefault) e.preventDefault();
        const q = new URL(u).searchParams;
        if (q.get('error')) return finish({ ok: false, cancelled: q.get('error') === 'access_denied', error: q.get('error_description') || q.get('error') });
        if (q.get('state') !== state || !q.get('code')) return finish({ ok: false, error: 'Respuesta inválida de Microsoft' });
        try {
          const j = await post(MS + '/token', { client_id: XBOX_CLIENT_ID, grant_type: 'authorization_code', code: q.get('code'), redirect_uri: REDIRECT, code_verifier: verifier, scope: SCOPE });
          const a = await fromMs(j); save(a); lib = null;
          finish({ ok: true, name: a.gamertag });
        } catch (err) { finish({ ok: false, error: err.xerr ? 'noxbox' : err.message }); }
      };
      w.webContents.on('will-redirect', check);
      w.webContents.on('will-navigate', check);
      w.webContents.on('did-navigate', (e, u) => check(null, u));
      w.on('closed', () => finish({ ok: false, cancelled: true }));
      w.loadURL(url);
    });
  }

  let lib = null;
  async function owned(installedPfns) {
    if (lib && Date.now() - lib.at < 10 * 60e3) return filter(lib.res, installedPfns);
    const a = await sessionOk();
    if (typeof a === 'string') return { status: a, games: [] };
    try {
      const r = await fetch(`https://titlehub.xboxlive.com/users/xuid(${a.xuid})/titles/titlehistory/decoration/detail,image`, {
        headers: { Authorization: `XBL3.0 x=${a.uhs};${a.xsts}`, 'x-xbl-contract-version': '2', 'Accept-Language': 'es-AR,es', Accept: 'application/json' },
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      const seen = new Set(), out = [];
      for (const t of j.titles || []) {
        const devices = t.devices || [];
        if (t.type !== 'Game' || !devices.some(d => /^(PC|Win32)$/i.test(d))) continue;
        const productId = (t.detail && t.detail.availabilities && t.detail.availabilities[0] && t.detail.availabilities[0].ProductId) || t.productId || '';
        const key = productId || t.pfn;
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const imgs = t.images || [];
        const pick = (...types) => { for (const ty of types) { const i = imgs.find(x => x.type === ty); if (i) return i.url; } return ''; };
        const tall = pick('Poster', 'BoxArt'), wide = pick('SuperHeroArt', 'Hero', 'Screenshot') || t.displayImage || '';
        out.push({ store: 'xbox', productId, pfn: t.pfn || '', name: t.name, cover: tall || t.displayImage || wide, coverAlt: wide || tall, playtimeMin: 0,
          lastPlayed: t.titleHistory ? Date.parse(t.titleHistory.lastTimePlayed) || 0 : 0 });
      }
      out.sort((x, y) => y.lastPlayed - x.lastPlayed);
      const res = { status: 'ok', name: a.gamertag, games: out };
      lib = { at: Date.now(), res };
      return filter(res, installedPfns);
    } catch { return { status: 'offline', games: [] }; }
  }
  const filter = (res, pfns) => ({ ...res, games: res.games.filter(g => !g.pfn || !pfns.has(g.pfn.toLowerCase())) });

  return {
    configured: () => !!XBOX_CLIENT_ID,
    status: () => { const a = load(); return a ? { connected: true, name: a.gamertag } : { connected: false, configured: !!XBOX_CLIENT_ID }; },
    logout: async () => { save(null); lib = null; try { await session.fromPartition(PART).clearStorageData(); } catch {} },
    login, owned,
  };
};
