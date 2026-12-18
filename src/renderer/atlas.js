/* ================= Puerta para Atlas (lado de la ventana) =================
   Solo recibe pedidos si Nexo prendió la puerta (en la PC donde está Atlas). En los demás Nexo no llega nada. */
(() => {
  const L = window.lobby;
  if (!L || !L.atlasActiva) return;
  L.atlasActiva().then(si => { if (si === true) prender(); }).catch(() => {});   // apagada: no hace nada
  function prender() {
  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const parecido = (a, b) => {
    a = norm(a); b = norm(b);
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.replace(/ /g, '') === b.replace(/ /g, '')) return 0.98;
    if (a.includes(b) || b.includes(a)) return 0.9;
    const A = new Set(a.split(' ')), B = new Set(b.split(' '));
    let c = 0; A.forEach(w => { if (B.has(w)) c++; });
    return 0.8 * c / Math.max(A.size, B.size);
  };
  const mejor = (lista, q, campo) => {
    let m = null, p = 0;
    for (const x of lista) { const v = parecido(q, campo(x)); if (v > p) { p = v; m = x; } }
    return p >= 0.6 ? m : null;
  };
  const juego = q => mejor(st.games.filter(g => g.name && !g.hidden), q, g => g.name);
  const chat = () => window.__chat && window.__chat.C;
  const sb = () => window.nexoChat;
  const nombre = id => ((chat() && chat().profiles.get(id)) || {}).name || '';
  const amigo = q => { const C = chat(); if (!C || !C.me) return null; const f = mejor(C.friends || [], q, f => nombre(f.other)); return f ? f.other : null; };
  const dmCon = uid => ((chat() && chat().dms) || []).find(d => d.other === uid);
  const conectado = uid => { const C = chat(); return !!(C && C.online && C.online.has(uid)); };

  const acciones = {
    async abrir({ juego: q }) {
      const g = juego(q); if (!g) return { ok: false, error: 'no_esta' };
      setTab('lib'); await openDetail(g.id);
      return { ok: true, juego: g.name };
    },
    async coleccion({ juego: q, coleccion: c, si = true }) {
      const g = juego(q); if (!g) return { ok: false, error: 'no_esta' };
      if (!c || /^favorit/.test(norm(c))) {
        if (!!g.fav !== !!si) await toggleFav(g.id);
        return { ok: true, juego: g.name, coleccion: 'Favoritos' };
      }
      const cols = st.settings.collections || [];
      let col = mejor(cols, c, x => x);
      if (!col) {
        if (!si) return { ok: false, error: 'sin_coleccion' };
        col = String(c).trim().slice(0, 40);
        col = col.charAt(0).toUpperCase() + col.slice(1);
        await setSetting({ collections: [...cols, col] });
      }
      const tiene = (g.cols || []).includes(col);
      if (si && !tiene) await update(await api.override(g.id, { cols: [...(g.cols || []), col] }));
      if (!si && tiene) await update(await api.override(g.id, { cols: g.cols.filter(x => x !== col) }));
      return { ok: true, juego: g.name, coleccion: col };
    },
    async amigos() {
      const C = chat(); if (!C || !C.me) return { ok: false, error: 'chat_no_listo' };
      return { ok: true, amigos: (C.friends || []).map(f => {
        const p = C.profiles.get(f.other) || {};
        return { nombre: p.name || '', conectado: conectado(f.other), juego: (p.game && (p.game.name || p.game)) || '' };
      }) };
    },
    async chat_leer({ amigo: q, cuantos = 10 }) {
      const C = chat(); if (!C || !C.me) return { ok: false, error: 'chat_no_listo' };
      let dms = (C.dms || []).filter(d => d.other);
      if (q) { const uid = amigo(q); if (!uid) return { ok: false, error: 'no_amigo' }; dms = dms.filter(d => d.other === uid); }
      if (!dms.length) return { ok: true, mensajes: [] };
      const { data, error } = await sb().from('messages').select('id, dm_id, author, body, gamecard, created_at')
        .in('dm_id', dms.map(d => d.id)).order('id', { ascending: false }).limit(Math.min(40, Number(cuantos) || 10));
      if (error) return { ok: false, error: 'chat' };
      return { ok: true, mensajes: (data || []).reverse().map(m => ({
        de: m.author === C.me.id ? 'yo' : nombre(m.author), con: nombre((dms.find(d => d.id === m.dm_id) || {}).other),
        texto: m.body || (m.gamecard ? '🎮 Invitación a ' + m.gamecard.name : '📎'), cuando: m.created_at })) };
    },
    async chat_mandar({ amigo: q, texto }) {
      const C = chat(); if (!C || !C.me) return { ok: false, error: 'chat_no_listo' };
      texto = String(texto || '').trim().slice(0, 2000); if (!texto) return { ok: false, error: 'vacio' };
      const uid = amigo(q); if (!uid) return { ok: false, error: 'no_amigo' };
      const dm = dmCon(uid); if (!dm) return { ok: false, error: 'sin_chat', amigo: nombre(uid) };
      const { error } = await sb().from('messages').insert({ dm_id: dm.id, author: C.me.id, body: texto });
      return error ? { ok: false, error: 'chat' } : { ok: true, amigo: nombre(uid) };
    },
    async invitar({ amigo: q, juego: j, nota }) {
      const C = chat(); if (!C || !C.me) return { ok: false, error: 'chat_no_listo' };
      if (!C.v4) return { ok: false, error: 'sin_invitaciones' };
      const uid = amigo(q); if (!uid) return { ok: false, error: 'no_amigo' };
      const dm = dmCon(uid); if (!dm) return { ok: false, error: 'sin_chat', amigo: nombre(uid) };
      const g = j ? juego(j) : (C.gameInfo && st.games.find(x => x.id === C.gameInfo.id));
      if (!g) return { ok: false, error: 'no_esta' };
      const card = { id: g.id, name: g.name, cover: /^https:/.test(g.cover || '') ? g.cover : null, note: (nota || '').trim().slice(0, 120) || null };
      const { error } = await sb().from('messages').insert({ dm_id: dm.id, author: C.me.id, body: '', gamecard: card });
      return error ? { ok: false, error: 'chat' } : { ok: true, amigo: nombre(uid), juego: g.name };
    },
    async color({ color }) {
      // color de la canción que suena (no se guarda: al apagarlo vuelve tu color de siempre)
      if (!/^#[0-9a-f]{6}$/i.test(color || '')) { applySettings(); return { ok: true, color: null }; }
      const r = document.documentElement, c = color.slice(1);
      const lum = (parseInt(c.slice(0, 2), 16) * 299 + parseInt(c.slice(2, 4), 16) * 587 + parseInt(c.slice(4, 6), 16) * 114) / 1000;
      r.style.setProperty('--accent', color);
      r.style.setProperty('--accent-text', lum > 150 ? '#141000' : '#ffffff');
      return { ok: true, color };
    },
  };

  L.atlasOn(async cmd => {
    let r;
    try { const f = acciones[cmd.accion]; r = f ? await f(cmd) : { ok: false, error: 'desconocida' }; }
    catch (e) { r = { ok: false, error: String((e && e.message) || e).slice(0, 200) }; }
    L.atlasResp(cmd.id, r);
  });

  // Avisos para Atlas: mensajes privados que te llegan y amigos que se conectan
  let escuchando = false, antes = null;
  setInterval(() => {
    const C = chat();
    if (!C || !C.me || !sb()) return;
    if (!escuchando) {
      escuchando = true;
      sb().channel('nexo-atlas').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, ({ new: m }) => {
        try {
          if (!m || !m.dm_id || m.author === C.me.id || m.thread_of) return;
          const d = (C.dms || []).find(x => x.id === m.dm_id);
          if (!d || !d.other) return;                       // solo privados de a dos
          L.atlasEvento({ tipo: 'mensaje', de: nombre(m.author), texto: m.body || (m.gamecard ? '🎮 Invitación a ' + m.gamecard.name : '📎') });
        } catch {}
      }).subscribe();
    }
    const ahora = new Set((C.friends || []).map(f => f.other).filter(conectado));
    if (antes) for (const uid of ahora) if (!antes.has(uid)) L.atlasEvento({ tipo: 'conectado', de: nombre(uid) });
    antes = ahora;
  }, 5000);
  }
})();
