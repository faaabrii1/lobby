// Nexo 1.11: historial de precios, juegos gratis de todas las tiendas, cazador de logros,
// resumen del año y el panel para usar mientras jugás (Ctrl+Alt+G).
const { BrowserWindow, globalShortcut, screen, Notification, app: eApp } = require('electron');
const path = require('path');
const fs = require('fs');

const PANEL_KEY = 'Control+Alt+G';
const UA = { 'User-Agent': 'Nexo/1.11 (game launcher)' };

module.exports = function nexo111(ctx) {
  const { ipcMain, shell, getWin, getGames, getDb, save, steamInfo, getJSON, readJSON, writeJSON, steamToken, steamAchievements, getAchDisk, shotMode } = ctx;
  const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const pool = async (items, n, fn) => { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { out[k] = await fn(items[k], k); } catch { out[k] = null; } } })); return out; };

  /* ================= Historial de precios ================= */
  // Nexo anota el precio cada vez que ve un juego en la tienda (solo cuando cambia)
  const prices = readJSON('price-history.json', {});
  let pricesDirty = false;
  ipcMain.handle('price-record', (_e, items) => {
    const today = dayKey();
    for (const x of Array.isArray(items) ? items.slice(0, 400) : []) {
      if (!x || !/^\d+$/.test(String(x.id)) || !(x.final > 0)) continue;
      const h = prices[x.id] = prices[x.id] || [];
      const last = h[h.length - 1];
      if (last && last[1] === x.final && last[2] === (x.discount || 0)) continue;
      if (last && last[0] === today) h.pop();
      h.push([today, x.final, x.discount || 0]);
      if (h.length > 120) h.splice(0, h.length - 120);
      pricesDirty = true;
    }
    if (pricesDirty) { pricesDirty = false; writeJSON('price-history.json', prices); }
  });
  // El precio más bajo que tuvo en cualquier tienda, desde CheapShark (API pública)
  const shark = readJSON('cheapshark.json', {});
  let sharkPause = 0; // si CheapShark nos frena, esperamos media hora antes de volver a preguntar
  async function sharkInfo(appId, onlyCache) {
    const c = shark[appId];
    if (c && Date.now() - c.at < 24 * 3600e3 && (c.none || c.error || c.deals)) return c;
    if (onlyCache || Date.now() < sharkPause) return c || null;
    try {
      const list = await getJSON(`https://www.cheapshark.com/api/1.0/games?steamAppID=${appId}`, UA);
      if (list && list.error) { sharkPause = Date.now() + 30 * 60e3; return c || null; }
      const hit = Array.isArray(list) && list.find(x => String(x.steamAppID) === String(appId));
      if (!hit) { shark[appId] = { at: Date.now(), none: true }; return shark[appId]; }
      const j = await getJSON(`https://www.cheapshark.com/api/1.0/games?id=${hit.gameID}`, UA);
      const steamDeal = (j.deals || []).find(d => d.storeID === '1');
      const retail = Math.max(...(j.deals || []).map(d => Number(d.retailPrice) || 0), 0);
      shark[appId] = { at: Date.now(), low: Number(j.cheapestPriceEver && j.cheapestPriceEver.price) || 0, lowDate: (Number(j.cheapestPriceEver && j.cheapestPriceEver.date) || 0) * 1000,
        retail: steamDeal ? Number(steamDeal.retailPrice) : retail, steamNow: steamDeal ? Number(steamDeal.price) : null,
        deals: (j.deals || []).map(d => ({ store: d.storeID, price: Number(d.price) || 0, retail: Number(d.retailPrice) || 0, id: d.dealID })) };
      writeJSON('cheapshark.json', shark);
      return shark[appId];
    } catch { sharkPause = Date.now() + 10 * 60e3; return c || null; }
  }
  ipcMain.handle('price-info', async (_e, appId, onlyCache) => {
    appId = String(appId || ''); if (!/^\d+$/.test(appId)) return null;
    const s = await sharkInfo(appId, onlyCache);
    // El mejor descuento histórico (en porcentaje, que en Steam suele ser el mismo en todas las regiones)
    const bestPct = s && s.low && s.retail ? Math.round((1 - s.low / s.retail) * 100) : null;
    const h = prices[appId] || [];
    const localBest = h.reduce((m, x) => Math.max(m, x[2] || 0), 0);
    return { bestPct: bestPct !== null ? Math.max(bestPct, localBest) : (h.length ? localBest : null), lowDate: s && s.lowDate, history: h, source: s && !s.none && !s.error ? 'CheapShark' : null, deals: (s && s.deals) || [] };
  });

  /* ================= Juegos gratis de todas las tiendas (GamerPower) ================= */
  let freeCache = null;
  const STORE_OF = p => /steam/i.test(p) ? 'steam' : /epic/i.test(p) ? 'epic' : /gog/i.test(p) ? 'gog' : /ubisoft/i.test(p) ? 'ubisoft' : /itch/i.test(p) ? 'itch' : /battle\.net/i.test(p) ? 'battlenet' : /origin|ea app/i.test(p) ? 'ea' : /prime|amazon/i.test(p) ? 'prime' : 'pc';
  async function freebies(force) {
    if (!force && freeCache && Date.now() - freeCache.at < 3 * 3600e3) return freeCache.res;
    try {
      const j = await getJSON('https://www.gamerpower.com/api/giveaways?type=game&platform=pc', UA);
      const items = (Array.isArray(j) ? j : []).filter(x => x.status === 'Active' && /PC/.test(x.platforms) && !/Android|iOS|Xbox|Playstation|Switch/i.test(x.platforms)).map(x => {
        const store = /prime gaming|amazon/i.test(x.title + x.description) ? 'prime' : STORE_OF(x.platforms);
        const end = x.end_date && x.end_date !== 'N/A' ? Date.parse(x.end_date.replace(' ', 'T')) : 0;
        return { kind: 'gift', id: 'g' + x.id, name: x.title.replace(/\s*\((Steam|Epic Games|GOG|Prime Gaming|Itch\.io|Ubisoft|IndieGala)\)\s*/gi, ' ').replace(/\s*Giveaway\s*$/i, '').replace(/\s+/g, ' ').trim(),
          img: x.image || x.thumbnail, url: x.open_giveaway_url, store, worth: x.worth && x.worth !== 'N/A' ? x.worth : '', end, users: x.users || 0, published: Date.parse(String(x.published_date).replace(' ', 'T')) || 0 };
      });
      const res = { ok: true, items };
      freeCache = { at: Date.now(), res };
      return res;
    } catch { return freeCache ? freeCache.res : { ok: false, items: [] }; }
  }
  ipcMain.handle('freebies', (_e, force) => freebies(force));
  async function checkFreebies() {
    const db = getDb(); if (db.settings.freeAlerts === false) return;
    const r = await freebies(true); if (!r.ok) return;
    const first = !db.freeSeen; db.freeSeen = db.freeSeen || {};
    const fresh = r.items.filter(x => !db.freeSeen[x.id] && ['steam', 'epic', 'gog', 'ubisoft', 'prime', 'ea'].includes(x.store));
    for (const x of r.items) db.freeSeen[x.id] = db.freeSeen[x.id] || Date.now();
    for (const k of Object.keys(db.freeSeen)) if (Date.now() - db.freeSeen[k] > 120 * 864e5) delete db.freeSeen[k];
    save();
    if (first || !Notification.isSupported()) return; // la primera vez solo aprende qué hay, sin avisar de todo
    const NAMES = { steam: 'Steam', epic: 'Epic', gog: 'GOG', ubisoft: 'Ubisoft', prime: 'Prime Gaming', ea: 'EA' };
    for (const x of fresh.slice(0, 3)) {
      const n = new Notification({ title: `Gratis en ${NAMES[x.store]}: ${x.name}`, body: `${x.worth ? `Sale ${x.worth}. ` : ''}Tocá para reclamarlo antes de que termine.`, silent: false });
      n.on('click', () => shell.openExternal(x.url));
      n.show();
    }
  }

  /* ================= Tienda de Xbox (catálogo público de Microsoft) y Game Pass ================= */
  const GP_LISTS = { pc: 'fdd9e2a7-0fee-49f6-ad69-4354098401ff', soon: '095bda36-f5cd-43f2-9ee1-0a72f371fb96', leaving: '393f05bf-e596-4ef6-9487-6d4fa0eab987', ea1: 'b8900d09-a491-44cc-916e-32b5acae621b', ea2: '1d33fbb9-b895-4732-a8ca-a55c8b99fa2c' };
  const xbCache = readJSON('xbox-catalog.json', {});
  let gpCache = null;
  async function gpList(which) {
    const j = await getJSON(`https://catalog.gamepass.com/sigls/v2?id=${GP_LISTS[which]}&language=es-ar&market=AR`);
    return (Array.isArray(j) ? j : []).filter(x => x.id).map(x => x.id);
  }
  async function gamePass() {
    if (gpCache && Date.now() - gpCache.at < 6 * 3600e3) return gpCache;
    const [pc, soon, leaving, ea1, ea2] = await Promise.all([gpList('pc'), gpList('soon').catch(() => []), gpList('leaving').catch(() => []), gpList('ea1').catch(() => []), gpList('ea2').catch(() => [])]);
    gpCache = { at: Date.now(), pc: new Set(pc), soon: new Set(soon), leaving: new Set(leaving), ea: new Set([...ea1, ...ea2]), order: pc };
    return gpCache;
  }
  const img = u => !u ? '' : u.startsWith('//') ? 'https:' + u : u;
  function xbParse(p, gp) {
    const L = (p.LocalizedProperties || [])[0] || {};
    const pick = t => (L.Images || []).find(i => i.ImagePurpose === t);
    const hero = pick('SuperHeroArt') || pick('TitledHeroArt') || pick('BoxArt') || pick('Poster');
    let base = null, member = null, currency = 'ARS', endsAt = 0; const subs = new Set();
    for (const s of p.DisplaySkuAvailabilities || []) {
      if (s.Sku && s.Sku.Properties && s.Sku.Properties.IsTrial) continue;
      for (const a of s.Availabilities || []) {
        const pr = a.OrderManagementData && a.OrderManagementData.Price;
        if (!pr || !(a.Actions || []).includes('Purchase')) continue;
        currency = pr.CurrencyCode || currency;
        const upsell = a.RemediationRequired && (a.Remediations || []).some(r => r.Type === 'Upsell');
        // Qué suscripciones lo incluyen (Essential, Premium, PC Game Pass, Ultimate…)
        if (upsell) for (const r of a.Remediations) if (r.Type === 'Upsell' && r.BigId && pr.ListPrice === 0) subs.add(r.BigId);
        if (!upsell) { if (!base || pr.ListPrice < base.list) { base = { list: pr.ListPrice, msrp: pr.MSRP }; endsAt = a.Conditions && a.Conditions.EndDate ? Date.parse(a.Conditions.EndDate) : 0; } }
        else if (pr.ListPrice > 0 && (!member || pr.ListPrice < member)) member = pr.ListPrice; // precio especial para miembros de Game Pass
      }
    }
    if (!base) return null;
    const discount = base.msrp > base.list ? Math.round((1 - base.list / base.msrp) * 100) : 0;
    return { kind: 'xbox', id: p.ProductId, name: L.ProductTitle || '', img: img(hero && hero.Uri) + (hero ? '?w=640' : ''), currency, final: base.list, initial: base.msrp, discount,
      until: discount && endsAt < Date.now() + 200 * 864e5 ? endsAt : 0, member: member && member < base.list ? member : null,
      subs: [...subs], genres: ((p.Properties && (p.Properties.Categories || [p.Properties.Category])) || []).filter(Boolean), gp: gp && gp.pc.has(p.ProductId), gpSoon: gp && gp.soon.has(p.ProductId), gpLeaving: gp && gp.leaving.has(p.ProductId), free: base.list === 0 };
  }
  async function xbProducts(ids, gp) {
    const need = ids.filter(id => { const c = xbCache[id]; return !(c && Date.now() - c.at < 12 * 3600e3 && (!c.p || c.p.subs)); });
    const chunks = []; for (let i = 0; i < need.length; i += 20) chunks.push(need.slice(i, i + 20));
    await pool(chunks, 4, async ch => {
      const j = await getJSON(`https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=${ch.join(',')}&market=AR&languages=es-AR`);
      for (const p of j.Products || []) xbCache[p.ProductId] = { at: Date.now(), p: xbParse(p, null) };
      for (const id of ch) if (!xbCache[id]) xbCache[id] = { at: Date.now(), p: null };
    });
    if (need.length) writeJSON('xbox-catalog.json', xbCache);
    return ids.map(id => xbCache[id] && xbCache[id].p).filter(Boolean)
      .map(x => ({ ...x, gp: gp.pc.has(x.id), gpSoon: gp.soon.has(x.id), gpLeaving: gp.leaving.has(x.id), ea: gp.ea.has(x.id) }));
  }
  ipcMain.handle('xbox-store', async () => {
    try {
      const gp = await gamePass();
      const ids = [...new Set([...gp.order, ...gp.soon, ...gp.leaving, ...gp.ea])];
      const items = await xbProducts(ids, gp);
      return { ok: true, items, gpCount: gp.pc.size };
    } catch { return { ok: false, items: [] }; }
  });
  ipcMain.handle('xbox-search', async (_e, term) => {
    term = String(term || '').trim().slice(0, 80); if (!term) return { items: [] };
    try {
      const gp = await gamePass();
      const j = await getJSON(`https://displaycatalog.mp.microsoft.com/v7.0/productFamilies/autosuggest?market=AR&languages=es-AR&query=${encodeURIComponent(term)}&productFamilyNames=Games`);
      const ids = [...new Set((j.Results || []).flatMap(r => (r.Products || []).filter(p => p.Type === 'Game').map(p => p.ProductId)))].slice(0, 12);
      return { items: await xbProducts(ids, gp) };
    } catch { return { items: [], error: true }; }
  });
  ipcMain.handle('xbox-open', (_e, id) => {
    if (!/^[A-Z0-9]{12}$/.test(String(id))) return;
    // La app de Xbox si está instalada; si no, la página de la tienda
    shell.openExternal(`msxbox://game/?productId=${id}`).catch(() => shell.openExternal(`https://www.xbox.com/es-AR/games/store/x/${id}`));
  });

  /* ================= Cazador de logros ================= */
  let huntCache = null;
  async function hunter(force) {
    if (!force && huntCache && Date.now() - huntCache.at < 20 * 60e3) return huntCache.res;
    const db = getDb();
    const list = [...getGames().values()].filter(g => /^steam-\d+$/.test(g.id) && !g.hidden)
      .map(g => ({ g, m: Math.max(g.playtimeMin || 0, (db.tracked && db.tracked[g.id]) || 0) })).filter(x => x.m >= 30)
      .sort((a, b) => b.m - a.m).slice(0, 40);
    if (!list.length) return { status: 'none' };
    const disk = getAchDisk();
    const results = await pool(list, 3, async ({ g }) => {
      const appId = g.id.slice(6);
      const c = disk[appId];
      const r = c && !force && Date.now() - (c.savedAt || 0) < 12 * 3600e3 ? c : await steamAchievements(appId);
      return r && r.status === 'ok' ? { id: g.id, appId, name: g.name, r } : r && r.status === 'private' ? { private: true } : null;
    });
    if (results.some(x => x && x.private) && !results.some(x => x && x.r)) return { status: 'private' };
    const games = results.filter(x => x && x.r && x.r.total);
    const near = [], rare = [], perfect = [];
    let unlocked = 0, total = 0;
    const yStart = new Date(new Date().getFullYear(), 0, 1).getTime();
    let thisYear = 0;
    for (const x of games) {
      const { list: ach, unlocked: u, total: t } = x.r;
      unlocked += u; total += t;
      for (const a of ach) { if (a.unlocked && a.unlockTime >= yStart) thisYear++; if (a.unlocked && a.percent != null) rare.push({ game: x.name, id: x.id, name: a.name, desc: a.desc, icon: a.icon, percent: a.percent, at: a.unlockTime }); }
      if (u === t) { perfect.push({ id: x.id, appId: x.appId, name: x.name, total: t }); continue; }
      if (!u) continue;
      // Los que te faltan, de los más fáciles (los que más gente tiene) a los más difíciles
      const next = ach.filter(a => !a.unlocked).sort((a, b) => (b.percent ?? -1) - (a.percent ?? -1)).slice(0, 3)
        .map(a => ({ name: a.name, desc: a.desc, icon: a.iconLocked || a.icon, percent: a.percent }));
      near.push({ id: x.id, appId: x.appId, name: x.name, unlocked: u, total: t, pct: u / t, next });
    }
    near.sort((a, b) => b.pct - a.pct);
    rare.sort((a, b) => a.percent - b.percent);
    const res = { status: 'ok', near: near.slice(0, 12), rare: rare.slice(0, 10), perfect, unlocked, total, thisYear, scanned: games.length };
    huntCache = { at: Date.now(), res };
    return res;
  }
  ipcMain.handle('ach-hunter', (_e, force) => hunter(force));

  /* ================= Resumen del año ================= */
  ipcMain.handle('year-summary', async () => {
    const db = getDb(); const year = new Date().getFullYear();
    const days = Object.entries(db.days || {}).filter(([k]) => k.startsWith(year + '-'));
    const byGame = {}; const byMonth = new Array(12).fill(0); const byWeekday = new Array(7).fill(0);
    let total = 0; const played = [];
    for (const [k, games] of days) {
      const mins = Object.values(games).reduce((a, b) => a + b, 0); if (!mins) continue;
      total += mins; played.push(k);
      const d = new Date(k + 'T12:00:00'); byMonth[d.getMonth()] += mins; byWeekday[d.getDay()] += mins;
      for (const [id, m] of Object.entries(games)) byGame[id] = (byGame[id] || 0) + m;
    }
    // Mejor racha (días seguidos jugando al menos 10 minutos)
    played.sort(); let best = 0, run = 0, prev = null, bigDay = null;
    for (const k of played) {
      const mins = Object.values(db.days[k]).reduce((a, b) => a + b, 0);
      if (!bigDay || mins > bigDay.min) bigDay = { day: k, min: mins };
      if (mins < 10) { run = 0; prev = k; continue; }
      run = prev && (Date.parse(k) - Date.parse(prev)) <= 864e5 * 1.5 ? run + 1 : 1; prev = k; best = Math.max(best, run);
    }
    const games = getGames();
    const top = Object.entries(byGame).filter(([id]) => { const g = games.get(id); return g && !/^DSX$/i.test(g.name); }).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, min]) => { const g = games.get(id); return { id, min, name: g ? g.name : id, cover: g && (g.hero || g.cover) || '', source: g && g.source }; });
    // Desde Steam: juegos que abriste este año (aunque Nexo todavía no estuviera)
    let steam = null;
    try {
      const token = await steamToken(); const u = steamInfo.user || readJSON('detected-meta.json', {}).steamUser;
      if (token && u) {
        const j = await getJSON(`https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?access_token=${encodeURIComponent(token)}&steamid=${u.id64}&include_appinfo=true&include_played_free_games=true`);
        const list = (j.response && j.response.games) || [];
        const yStart = new Date(year, 0, 1).getTime() / 1000;
        const thisYear = list.filter(g => g.rtime_last_played >= yStart);
        const fav = list.slice().sort((a, b) => b.playtime_forever - a.playtime_forever)[0];
        const yearTop = thisYear.slice().sort((a, b) => b.playtime_forever - a.playtime_forever).slice(0, 10).map(g => ({ name: g.name, appId: String(g.appid), min: g.playtime_forever, recent: g.playtime_2weeks || 0, last: g.rtime_last_played * 1000 }));
        steam = { yearTop, yearMin: thisYear.reduce((a, g) => a + (g.playtime_forever || 0), 0), recentMin: list.reduce((a, g) => a + (g.playtime_2weeks || 0), 0), owned: list.length, playedThisYear: thisYear.length, foreverMin: list.reduce((a, g) => a + (g.playtime_forever || 0), 0), fav: fav ? { name: fav.name, min: fav.playtime_forever, appId: String(fav.appid) } : null };
      }
    } catch {}
    let ach = null;
    try { const h = await hunter(false); if (h.status === 'ok') ach = { thisYear: h.thisYear, rarest: h.rare[0] || null, perfect: h.perfect.length }; } catch {}
    const dayList = played.map(k => [k, Object.values(db.days[k]).reduce((a, b) => a + b, 0)]);
    return { dayList, year, since: db.trackSince || null, total, daysPlayed: played.length, bestStreak: best, bigDay, top, byMonth, byWeekday, gamesCount: Object.keys(byGame).length, steam, ach };
  });
  // Guardar la pantalla del resumen como imagen
  ipcMain.handle('save-shot', async (_e, name) => {
    const w = getWin(); if (!w) return null;
    const img = await w.webContents.capturePage();
    const dir = path.join(eApp.getPath('pictures'), 'Nexo'); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, String(name || 'nexo').replace(/[^\w .-]/g, '') + '.png');
    fs.writeFileSync(file, img.toPNG());
    shell.showItemInFolder(file);
    return file;
  });

  /* ================= Panel para usar mientras jugás ================= */
  let panel = null;
  function panelBounds() {
    const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
    const W = 400, m = 14;
    return { x: d.x + d.width - W - m, y: d.y + m, width: W, height: d.height - m * 2 };
  }
  function openPanel() {
    if (panel && !panel.isDestroyed()) { panel.close(); return false; }
    panel = new BrowserWindow({
      ...panelBounds(), frame: false, transparent: true, resizable: false, movable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, show: false,
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
    });
    panel.setAlwaysOnTop(true, 'screen-saver');
    panel.setVisibleOnAllWorkspaces(true);
    panel.loadFile(path.join(__dirname, 'renderer', 'panel.html'));
    panel.once('ready-to-show', () => { if (panel) { panel.show(); panel.focus(); } });
    // Se cierra solo al volver al juego
    let hadFocus = false;
    panel.on('focus', () => { hadFocus = true; });
    panel.on('blur', () => { if (!hadFocus) return; setTimeout(() => { if (panel && !panel.isDestroyed() && !panel.isFocused()) panel.close(); }, 150); });
    panel.on('closed', () => { panel = null; });
    return true;
  }
  ipcMain.handle('panel-toggle', () => openPanel());
  ipcMain.handle('panel-close', () => { if (panel && !panel.isDestroyed()) panel.close(); });
  ipcMain.handle('panel-open-nexo', () => { if (panel && !panel.isDestroyed()) panel.close(); const w = getWin(); if (w) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); } });

  function setup() {
    if (!shotMode) {
      try { globalShortcut.register(PANEL_KEY, openPanel); } catch {}
      setTimeout(() => checkFreebies().catch(() => {}), 60e3);
      setInterval(() => checkFreebies().catch(() => {}), 4 * 3600e3);
    }
  }
  return { setup, PANEL_KEY };
};
