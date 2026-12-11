// Barra de tareas: abajo, una sola línea con lo que está pasando ahora.
// El juego abierto, la llamada (afuera del chat), la música, la repetición instantánea y las descargas.
// Si no pasa nada, no se ve.
(() => {
  const T = { game: null, gameSince: 0, music: null, art: null, lastMusic: 0 };
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const IC = {
    prev: svg('<path d="M18 6v12l-8.5-6z" fill="currentColor" stroke="none"/><path d="M6.5 6v12"/>'),
    next: svg('<path d="M6 6v12l8.5-6z" fill="currentColor" stroke="none"/><path d="M17.5 6v12"/>'),
    play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>'),
    pause: svg('<rect x="7" y="5.5" width="3.6" height="13" rx="1" fill="currentColor" stroke="none"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1" fill="currentColor" stroke="none"/>'),
    note: svg('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
    spotify: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#1ed760"/><path d="M6.5 9.3c3.7-1.1 7.9-.8 11 1M7.2 12.4c3-.8 6.4-.5 9 .9M7.8 15.3c2.4-.6 4.8-.4 6.9.7" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round"/></svg>',
    pad: svg('<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6l-.6 6.2A3 3 0 0 0 5 18c1 0 1.6-.5 2.2-1.2L9 15h6l1.8 1.8c.6.7 1.2 1.2 2.2 1.2a3 3 0 0 0 2.9-3.2l-.6-6.2A4 4 0 0 0 17.3 5z"/>'),
  };
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const dur = ms => { const m = Math.floor(ms / 60000); return m < 1 ? 'recién' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim(); };
  const slot = (id, cls) => { let el = document.getElementById(id); if (!el) { el = document.createElement('div'); el.id = id; el.className = 'tb-item ' + cls; window.nxTray().append(el); } return el; };
  const drop = id => { const el = document.getElementById(id); if (el) el.remove(); };
  const sync = () => { if (window.syncTray) window.syncTray(); };

  /* ---------- Juego abierto ---------- */
  async function pollGame() {
    let g = null; try { const p = await api.playingNow(); g = p && p[0] || null; } catch {}
    if (!g) { if (T.game) { T.game = null; drop('tbGame'); sync(); } return; }
    if (!T.game || T.game.id !== g.id) { T.game = g; T.gameSince = Date.now(); }
    renderGame();
  }
  function renderGame() {
    if (!T.game) return;
    const g = ((typeof st !== "undefined" && st.games) || []).find(x => x.id === T.game.id) || {};
    const el = slot('tbGame', 'tb-game');
    const html = `${g.cover ? `<img src="${esc(g.cover)}" alt="">` : `<i class="tb-gi">${IC.pad}</i>`}<span class="tb-t"><b>${esc(T.game.name)}</b><small><i class="tb-live"></i>Jugando · ${dur(Date.now() - T.gameSince)}</small></span>`;
    if (el._h !== html) { el.innerHTML = html; el._h = html; el.title = 'Ver ' + T.game.name; el.dataset.tbgame = T.game.id; }
    sync();
  }

  /* ---------- Música ---------- */
  const SHOW = () => localStorage.getItem('nexo-tb-music') !== 'off';
  function musicOn(v) {
    T.music = v; if (v) T.lastMusic = Date.now();
    renderMusic();
  }
  function musicPos() { const m = T.music; if (!m) return 0; const p = m.pos + (m.status === 'Playing' ? (Date.now() - m.at) / 1000 : 0); return m.end ? Math.min(p, m.end) : p; }
  function renderMusic() {
    const m = T.music;
    if (!m || !SHOW() || !/Playing|Paused/.test(m.status)) { if ($('#tbMusic')) { drop('tbMusic'); sync(); } return; }
    const el = slot('tbMusic', 'tb-music');
    const playing = m.status === 'Playing';
    const key = [m.title, m.artist, m.status, T.art ? T.art.length : 0, m.canNext, m.canPrev].join('|');
    if (el._k !== key) {
      el._k = key;
      el.classList.toggle('paused', !playing);
      el.innerHTML = `<button class="tb-art" data-tbmopen title="${m.spotify ? 'Abrir Spotify' : esc(m.app || '')}">${T.art ? `<img src="${T.art}" alt="">` : `<i>${IC.note}</i>`}${m.spotify ? `<em class="tb-src">${IC.spotify}</em>` : ''}</button>
        <span class="tb-t tb-mtxt"><b title="${esc(m.title)}">${esc(m.title)}</b><small title="${esc(m.artist)}">${esc(m.artist || (m.spotify ? 'Spotify' : ''))}</small></span>
        <span class="tb-mctl"><button data-tbm="prev" title="Anterior" ${m.canPrev === false ? 'disabled' : ''}>${IC.prev}</button><button class="tb-pp" data-tbm="toggle" title="${playing ? 'Pausar' : 'Seguir'}">${playing ? IC.pause : IC.play}</button><button data-tbm="next" title="Siguiente" ${m.canNext === false ? 'disabled' : ''}>${IC.next}</button></span>
        <span class="tb-mbar" data-tbseek title="Tocá para ir a esa parte"><i></i></span>`;
    }
    tickMusic(); sync();
  }
  function tickMusic() {
    const el = $('#tbMusic'), m = T.music; if (!el || !m) return;
    const bar = el.querySelector('.tb-mbar i'); if (bar) bar.style.transform = `scaleX(${m.end ? Math.min(1, musicPos() / m.end) : 0})`;
    const sk = el.querySelector('.tb-mbar'); if (sk && m.end) sk.title = `${fmt(musicPos())} de ${fmt(m.end)}`;
  }

  /* ---------- Repetición instantánea ---------- */
  function renderClip() {
    const R = window.__replay && window.__replay.R, RP = window.__replay && window.__replay.RP;
    if (!R || !R.stream) { if ($('#tbClip')) { drop('tbClip'); sync(); } return; }
    const el = slot('tbClip', 'tb-clip');
    const html = `<i class="tb-rec"></i><span class="tb-t"><b>Grabando</b><small>Guardar los últimos ${RP.secs} s</small></span>`;
    if (el._h !== html) { el.innerHTML = html; el._h = html; el.dataset.tbclip = '1'; el.title = 'Guardar un clip (Ctrl+Alt+R)'; }
    sync();
  }

  /* ---------- Clics ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    const b = t.closest && t.closest('[data-tbm]');
    if (b) {
      e.stopPropagation(); const c = b.dataset.tbm; api.musicCmd(c);
      if (c === 'toggle' && T.music) { T.music = { ...T.music, pos: musicPos(), at: Date.now(), status: T.music.status === 'Playing' ? 'Paused' : 'Playing' }; renderMusic(); }
      return;
    }
    if (t.closest && t.closest('[data-tbmopen]')) { if (T.music && T.music.spotify) api.musicOpen(); return; }
    const sk = t.closest && t.closest('[data-tbseek]');
    if (sk && T.music && T.music.end) { const r = sk.getBoundingClientRect(), sec = Math.round((e.clientX - r.left) / r.width * T.music.end); api.musicCmd('seek ' + sec); T.music = { ...T.music, pos: sec, at: Date.now() }; tickMusic(); return; }
    const tg = t.closest && t.closest('[data-tbmusictoggle]');
    if (tg) { const on = !SHOW(); localStorage.setItem('nexo-tb-music', on ? 'on' : 'off'); tg.classList.toggle('on', on); renderMusic(); return; }
    const g = t.closest && t.closest('[data-tbgame]');
    if (g) { if (window.setTab) setTab('lib'); if (window.openDetail) openDetail(g.dataset.tbgame); return; }
    if (t.closest && t.closest('[data-tbclip]') && window.__replay) { window.__replay.saveClip(); }
  });
  document.addEventListener('contextmenu', e => {
    if (!e.target.closest || !e.target.closest('#tbMusic')) return;
    e.preventDefault();
    if (confirm('¿Ocultar la música de la barra? Se vuelve a prender en Ajustes → Mientras jugás.')) { localStorage.setItem('nexo-tb-music', 'off'); renderMusic(); }
  });
  window.taskbarMusic = v => { if (v == null) return SHOW(); localStorage.setItem('nexo-tb-music', v ? 'on' : 'off'); renderMusic(); };

  /* ---------- Arranque ---------- */
  if (api.musicStart) {
    api.onMusic(musicOn);
    api.onMusicArt(a => { T.art = a; if (T.music) { const el = $('#tbMusic'); if (el) el._k = ''; renderMusic(); } });
    api.musicStart().then(r => { if (r) { T.art = r.art || null; musicOn(r.now ? { ...r.now, at: r.now.at || Date.now() } : null); } }).catch(() => {});
  }
  pollGame(); setInterval(pollGame, 8000);
  setInterval(() => { tickMusic(); renderClip(); }, 1000);
  setInterval(renderGame, 30000);
  window.__taskbar = { T, renderMusic, renderGame, renderClip, musicOn };
})();
