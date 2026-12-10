// Nexo 1.12: la tienda por plataforma (Steam, Xbox, Epic, EA, Ubisoft, Rockstar) y géneros para filtrar.
module.exports = function nexo112(ctx) {
  const { ipcMain, getJSON, readJSON, writeJSON } = ctx;
  const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Nexo', 'Accept-Language': 'es-AR,es;q=0.9' };
  const cents = n => (Number(n) || 0) / 100;
  const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch {} } })); };

  /* ---------- Listas de la tienda de Steam (por editorial, más vendidos, ofertas) con precios de Argentina ---------- */
  const listCache = {};
  async function steamPrices(ids) {
    const out = {};
    for (let i = 0; i < ids.length; i += 40) {
      const ch = ids.slice(i, i + 40);
      try {
        const j = await getJSON(`https://store.steampowered.com/api/appdetails?appids=${ch.join(',')}&filters=price_overview&cc=AR`);
        for (const id of ch) { const d = j[id]; out[id] = d && d.success ? (d.data && d.data.price_overview) || null : undefined; }
      } catch {}
    }
    return out;
  }
  ipcMain.handle('steam-list', async (_e, opt = {}) => {
    const key = JSON.stringify(opt);
    if (listCache[key] && Date.now() - listCache[key].at < 3 * 3600e3) return listCache[key].res;
    const q = new URLSearchParams({ json: '1', cc: 'AR', l: 'spanish', count: String(Math.min(Number(opt.count) || 50, 100)), category1: '998' }); // 998 = solo juegos
    if (opt.publisher) q.set('publisher', String(opt.publisher).slice(0, 60));
    if (opt.filter) q.set('filter', opt.filter);
    if (opt.specials) q.set('specials', '1');
    if (opt.sort === 'new') q.set('sort_by', 'Released_DESC');
    try {
      const r = await fetch('https://store.steampowered.com/search/results/?' + q, { headers: UA, signal: AbortSignal.timeout(15000) });
      const j = await r.json();
      const base = (j.items || []).map(x => ({ name: x.name, id: (/\/apps\/(\d+)\//.exec(x.logo || '') || [])[1] })).filter(x => x.id);
      const prices = await steamPrices(base.map(x => x.id));
      const items = base.filter(x => prices[x.id] !== undefined).map(x => {
        const p = prices[x.id];
        return { kind: 'steam', id: x.id, name: x.name, img: `https://cdn.cloudflare.steamstatic.com/steam/apps/${x.id}/header.jpg`, img2: '',
          currency: p ? p.currency : 'USD', final: p ? cents(p.final) : 0, initial: p ? cents(p.initial) : 0, discount: p ? p.discount_percent : 0, nofree: false };
      });
      const res = { ok: true, items };
      listCache[key] = { at: Date.now(), res };
      return res;
    } catch { return listCache[key] ? listCache[key].res : { ok: false, items: [] }; }
  });

  /* ---------- Géneros de cada juego de Steam (para filtrar) ---------- */
  const genres = readJSON('genres.json', {});
  ipcMain.handle('steam-genres', async (_e, ids) => {
    ids = [...new Set((Array.isArray(ids) ? ids : []).map(String).filter(id => /^\d+$/.test(id)))];
    const need = ids.filter(id => !(genres[id] && Date.now() - genres[id].at < 30 * 864e5)).slice(0, 60);
    if (need.length) {
      await pool(need, 4, async id => {
        const j = await getJSON(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=AR&l=spanish`);
        const d = j[id] && j[id].success && j[id].data;
        genres[id] = { at: Date.now(), g: d ? (d.genres || []).map(x => x.description) : [], pub: d ? (d.publishers || []).slice(0, 2) : [] };
      });
      writeJSON('genres.json', genres);
    }
    const out = {}; for (const id of ids) if (genres[id]) out[id] = { g: genres[id].g, pub: genres[id].pub };
    return out;
  });

  /* ---------- Ofertas de la tienda de Epic (y de Ubisoft) desde CheapShark ---------- */
  const dealCache = {};
  ipcMain.handle('store-deals', async (_e, storeID) => {
    storeID = String(storeID); if (!/^\d+$/.test(storeID)) return { ok: false, items: [] };
    if (dealCache[storeID] && Date.now() - dealCache[storeID].at < 3 * 3600e3) return dealCache[storeID].res;
    try {
      const j = await getJSON(`https://www.cheapshark.com/api/1.0/deals?storeID=${storeID}&pageSize=60&sortBy=Deal%20Rating&onSale=1`, { 'User-Agent': 'Nexo/1.12 (game launcher)' });
      const store = { 25: 'epic', 13: 'ubisoft', 7: 'gog' }[storeID] || 'pc';
      const items = (Array.isArray(j) ? j : []).map(d => ({
        kind: 'deal', store, id: 'd' + d.dealID.slice(0, 24), name: d.title, steamId: d.steamAppID || null,
        img: d.steamAppID ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${d.steamAppID}/header.jpg` : d.thumb,
        usd: Number(d.salePrice), usdNormal: Number(d.normalPrice), discount: Math.round(Number(d.savings) || 0), rating: Number(d.steamRatingPercent) || 0,
        url: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
      })).filter(x => x.discount > 0);
      const res = { ok: true, items };
      dealCache[storeID] = { at: Date.now(), res };
      return res;
    } catch { return dealCache[storeID] ? dealCache[storeID].res : { ok: false, items: [] }; }
  });
};
