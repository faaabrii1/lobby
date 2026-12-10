// Nexo 1.10: "Te puede gustar" (recomendaciones según lo que más jugás) y ranking de horas entre amigos.
const fs = require('fs');

module.exports = function nexo110(ctx) {
  const { ipcMain, getGames, getDb, steamInfo, getJSON, readJSON, writeJSON, steamToken } = ctx;
  const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Nexo', 'Accept-Language': 'es-AR,es;q=0.9' };
  const cents = n => (Number(n) || 0) / 100;

  // Todo lo que ya tenés en Steam (instalado o no), para no recomendártelo
  function ownedSteam() {
    const mine = new Set(steamInfo.installed || []);
    for (const k of Object.keys(steamInfo.apps || {})) if (/^\d+$/.test(k)) mine.add(k);
    try { for (const f of fs.readdirSync(steamInfo.libcache)) { const m = /^(\d+)\.json$/.exec(f); if (m) mine.add(m[1]); } } catch {}
    return mine;
  }

  /* ================= Te puede gustar ================= */
  const meta = readJSON('recs-meta.json', {});
  let recsCache = null;
  async function appInfo(id) {
    const c = meta[id];
    if (c && Date.now() - c.at < 3 * 864e5) return c;
    try {
      const j = await getJSON(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=AR&l=spanish`);
      const d = j[id] && j[id].success && j[id].data;
      if (!d) { meta[id] = { at: Date.now(), bad: true }; return meta[id]; }
      const p = d.price_overview;
      meta[id] = { at: Date.now(), type: d.type, name: d.name, header: d.header_image, free: !!d.is_free, adult: (d.required_age | 0) >= 18 || /sexual|nudity/i.test(JSON.stringify(d.content_descriptors || {})),
        price: p ? { currency: p.currency, final: cents(p.final), initial: cents(p.initial), discount: p.discount_percent } : null,
        genres: (d.genres || []).map(g => g.description).slice(0, 3) };
      return meta[id];
    } catch { return { bad: true }; }
  }
  async function morelike(appId) {
    try {
      const r = await fetch(`https://store.steampowered.com/recommended/morelike/app/${appId}/?l=spanish&cc=AR`, { headers: UA, signal: AbortSignal.timeout(12000) });
      const html = await r.text();
      return [...new Set([...html.matchAll(/data-ds-appid="(\d+)"/g)].map(m => m[1]))].filter(id => id !== String(appId)).slice(0, 24);
    } catch { return []; }
  }
  ipcMain.handle('recs', async (_e, force) => {
    if (!force && recsCache && Date.now() - recsCache.at < 6 * 3600e3) return recsCache.res;
    const db = getDb();
    // Tus juegos de Steam más jugados (horas de Steam o medidas por Nexo)
    const seeds = [...getGames().values()].filter(g => /^steam-\d+$/.test(g.id) && !g.hidden)
      .map(g => ({ g, m: Math.max(g.playtimeMin || 0, (db.tracked && db.tracked[g.id]) || 0) })).filter(x => x.m > 30)
      .sort((a, b) => b.m - a.m).slice(0, 6);
    if (!seeds.length) return { status: 'noseeds', items: [] };
    const owned = ownedSteam();
    const score = new Map(), why = new Map();
    const lists = await Promise.all(seeds.map(s => morelike(s.g.id.slice(6))));
    lists.forEach((ids, i) => ids.forEach((id, pos) => {
      if (owned.has(id)) return;
      // Pesa más lo que aparece primero y lo que se parece a lo que más jugás
      score.set(id, (score.get(id) || 0) + (24 - pos) * (6 - i));
      if (!why.has(id)) why.set(id, seeds[i].g.name);
    }));
    const top = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(x => x[0]);
    const items = [];
    for (let i = 0; i < top.length && items.length < 24; i += 6) {
      const infos = await Promise.all(top.slice(i, i + 6).map(appInfo));
      infos.forEach((x, k) => {
        const id = top[i + k];
        if (!x || x.bad || x.type !== 'game' || x.adult || items.length >= 24) return;
        const p = x.price;
        items.push({ kind: 'steam', id, name: x.name, img: x.header || `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`, img2: '',
          currency: p ? p.currency : 'USD', final: p ? p.final : 0, initial: p ? p.initial : 0, discount: p ? p.discount : 0, nofree: !p && !x.free,
          why: why.get(id), genres: x.genres });
      });
    }
    writeJSON('recs-meta.json', meta);
    const res = { status: 'ok', items, seeds: seeds.map(s => s.g.name) };
    recsCache = { at: Date.now(), res };
    return res;
  });

  /* ================= Ranking de horas entre amigos ================= */
  const libCache = {};
  let rankCache = null;
  async function library(id64, token) {
    const c = libCache[id64];
    if (c && Date.now() - c.at < 30 * 60e3) return c.games;
    try {
      const j = await getJSON(`https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?access_token=${encodeURIComponent(token)}&steamid=${id64}&include_appinfo=true&include_played_free_games=true`);
      const games = (j.response && j.response.games) || null;
      libCache[id64] = { at: Date.now(), games };
      return games;
    } catch { return undefined; }
  }
  let myAvatar = null;
  async function meInfo() {
    const u = steamInfo.user || readJSON('detected-meta.json', {}).steamUser;
    if (!u) return null;
    if (!myAvatar) {
      try {
        const xml = await (await fetch(`https://steamcommunity.com/profiles/${u.id64}/?xml=1`, { signal: AbortSignal.timeout(8000) })).text();
        const m = /<avatarMedium><!\[CDATA\[([^\]]+)\]\]>/.exec(xml); myAvatar = m ? m[1] : '';
        const n = /<steamID><!\[CDATA\[([^\]]*)\]\]>/.exec(xml); if (n && n[1]) u.name = n[1];
      } catch { myAvatar = ''; }
    }
    return { id: u.id64, name: u.name || 'Vos', avatar: myAvatar, me: true };
  }
  ipcMain.handle('friends-ranking', async (_e, friends, force) => {
    if (!force && rankCache && Date.now() - rankCache.at < 20 * 60e3) return rankCache.res;
    const token = await steamToken(); if (!token) return { status: 'login' };
    const me = await meInfo(); if (!me) return { status: 'nosteam' };
    const people = [me, ...(Array.isArray(friends) ? friends : []).filter(f => f && /^\d{17}$/.test(String(f.id))).slice(0, 80)];
    const libs = new Array(people.length);
    let i = 0;
    // De a 5 a la vez para no saturar a Steam
    await Promise.all(Array.from({ length: 5 }, async () => { while (i < people.length) { const k = i++; libs[k] = await library(people[k].id, token); } }));
    const by = new Map();
    let privates = 0;
    people.forEach((p, k) => {
      const games = libs[k];
      if (!games) { if (!p.me) privates++; return; }
      for (const g of games) {
        if (!g.playtime_forever) continue;
        const id = String(g.appid);
        if (!by.has(id)) by.set(id, { appId: id, name: g.name, entries: [] });
        by.get(id).entries.push({ id: p.id, name: p.name, avatar: p.avatar, min: g.playtime_forever, me: !!p.me, recent: g.playtime_2weeks || 0 });
      }
    });
    const games = [...by.values()].filter(g => g.entries.length >= 2 && g.entries.some(e => e.me))
      .map(g => { g.entries.sort((a, b) => b.min - a.min); g.myPos = g.entries.findIndex(e => e.me) + 1; return g; })
      .sort((a, b) => b.entries.length - a.entries.length || (b.entries.find(e => e.me).min - a.entries.find(e => e.me).min))
      .slice(0, 40);
    const res = { status: 'ok', games, privates, people: people.length, firsts: games.filter(g => g.myPos === 1).length };
    rankCache = { at: Date.now(), res };
    return res;
  });
};
