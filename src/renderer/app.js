const api = window.lobby;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Íconos ---------- */
const I = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  discord: '<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0c-.164-.394-.406-.875-.618-1.25a.077.077 0 0 0-.078-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.028C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056c2.053 1.508 4.041 2.423 5.993 3.03a.078.078 0 0 0 .084-.028c.462-.63.873-1.295 1.226-1.994a.076.076 0 0 0-.042-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.009c.12.099.246.198.373.292a.077.077 0 0 1-.007.128 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.04.107c.36.698.772 1.363 1.225 1.993a.076.076 0 0 0 .084.029c1.961-.607 3.95-1.522 6.002-3.03a.077.077 0 0 0 .031-.055c.5-5.177-.838-9.674-3.548-13.66a.061.061 0 0 0-.031-.029zM8.02 15.331c-1.183 0-2.157-1.086-2.157-2.419s.955-2.419 2.157-2.419c1.21 0 2.176 1.095 2.157 2.419 0 1.333-.956 2.419-2.157 2.419zm7.975 0c-1.183 0-2.157-1.086-2.157-2.419s.955-2.419 2.157-2.419c1.21 0 2.176 1.095 2.157 2.419 0 1.333-.946 2.419-2.157 2.419z"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.2A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.8M6.3 6.3C3.8 8 2.5 12 2.5 12S6 19 12 19c1.7 0 3.2-.5 4.5-1.2"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
  term: '<svg viewBox="0 0 24 24"><path d="m5 8 4 4-4 4M12 16h7"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
  ghost: '<svg viewBox="0 0 24 24"><path d="M6 20V10a6 6 0 0 1 12 0v10l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z"/><path d="M10 11h.01M14 11h.01"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
  gem: '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M12 21 8 9l4-6 4 6z"/></svg>',
};

/* ---------- Tiendas (con su logo) ---------- */
const STORES = {
  steam:    { name: 'Steam',      logo: 'stores/steam.svg',         via: 'Steam' },
  epic:     { name: 'Epic Games', logo: 'stores/epicgames.svg',     via: 'Epic Games' },
  ea:       { name: 'EA',         logo: 'stores/ea.svg',            via: 'la app de EA' },
  rockstar: { name: 'Rockstar',   logo: 'stores/rockstargames.svg', via: 'Rockstar Games Launcher' },
  ubisoft:  { name: 'Ubisoft',    logo: 'stores/ubisoft.svg',       via: 'Ubisoft Connect' },
  xbox:     { name: 'Xbox',       logo: 'stores/xbox.svg',          via: 'la app de Xbox' },
  roblox:   { name: 'Roblox',     logo: 'stores/roblox.svg',        via: 'Roblox' },
  manual:   { name: 'Agregados',  logo: null,                       via: null },
};
const storeLogo = k => STORES[k].logo ? `<img src="${STORES[k].logo}" alt="">` : I.plus;

const hours = m => { const h = m / 60; return h < 10 ? (Math.round(h * 10) / 10).toString().replace('.', ',') : Math.round(h).toLocaleString('es'); };
function fact(g) {
  if (g.playtimeMin != null) return g.playtimeMin ? `${hours(g.playtimeMin)} h jugadas` : 'Sin jugar todavía';
  return g.playCount ? `Abierto ${g.playCount} ${g.playCount === 1 ? 'vez' : 'veces'}` : 'Nunca abierto desde Nexo';
}
const recency = g => Math.max(g.lastPlayed || 0, g.lastPlayedStore || 0);

const ACCENTS = ['#ff3b47', '#ffc21a', '#3aa0ff', '#3fd47a', '#b16cff', '#ff8a1a', '#2ee6d6', '#f2efef'];

const st = { games: [], settings: {}, view: 'all', store: null, rar: null, q: '', scanning: false, loaded: false, detailId: null };
const byId = id => st.games.find(g => g.id === id);
const visible = () => st.games.filter(g => !g.hidden);

/* ---------- Utilidades ---------- */
function ago(ts) {
  if (!ts) return 'Nunca';
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'Recién';
  if (m < 60) return `Hace ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `Hace ${h} h`;
  const d = Math.round(h / 24); if (d === 1) return 'Ayer'; if (d < 30) return `Hace ${d} días`;
  return new Date(ts).toLocaleDateString('es', { day: 'numeric', month: 'short', year: d > 330 ? 'numeric' : undefined });
}
function toast(msg, icon = I.check) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = icon + `<span>${esc(msg)}</span>`;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2800);
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Ajustes visuales ---------- */
function applySettings() {
  const s = st.settings, root = document.documentElement;
  root.style.setProperty('--accent', s.accent);
  root.style.setProperty('--card', s.cardSize + 'px');
  const c = s.accent.replace('#', ''), lum = (parseInt(c.slice(0, 2), 16) * 299 + parseInt(c.slice(2, 4), 16) * 587 + parseInt(c.slice(4, 6), 16) * 114) / 1000;
  root.style.setProperty('--accent-text', lum > 150 ? '#141000' : '#ffffff');
  document.body.classList.toggle('ambient', !!s.ambient && !s.bgUrl);
  document.body.classList.toggle('light', s.theme === 'light');
  document.body.classList.toggle('has-bg', !!s.bgUrl);
  root.style.setProperty('--user-bg', s.bgUrl ? `url("${s.bgUrl}")` : 'none');
  document.body.classList.toggle('no-titles', !s.showTitles);
  if (s.sort === 'rarity') s.sort = 'hours';
  $('#sort').value = s.sort;
}
async function setSetting(patch) { st.settings = await api.settings(patch); applySettings(); }

/* ---------- Imágenes con respaldo ---------- */
function fallbackHTML(g) {
  const inner = g.icon ? `<img src="${esc(g.icon)}" alt="">` : `<div class="initial">${esc((g.name.trim()[0] || '?').toUpperCase())}</div>`;
  return `<div class="fallback">${inner}</div>`;
}
function wireImg(img, g) {
  img.addEventListener('load', () => img.classList.remove('loading'));
  img.addEventListener('error', () => {
    if (g.coverAlt && !img.dataset.alt) { img.dataset.alt = 1; img.src = g.coverAlt; return; }
    img.insertAdjacentHTML('afterend', fallbackHTML(g)); img.remove();
  });
}
const wideArt = g => g.hero || g.coverAlt || g.cover || '';
function bgFallback(el, g) {
  const url = wideArt(g); if (!el || !url) return;
  const test = new Image();
  test.onerror = () => { const alt = [g.coverAlt, g.cover].find(u => u && u !== url); if (alt) el.style.backgroundImage = `url("${alt}")`; };
  test.src = url;
}

/* ---------- Destacado + Seguí jugando ---------- */
const ordered = () => [...visible()].sort((a, b) => (recency(b) - recency(a)) || ((b.playtimeMin || 0) - (a.playtimeMin || 0)));
function renderFeatured() {
  const box = $('#featured'), amb = $('#ambient');
  const list = ordered();
  if (!list.length) { box.hidden = true; amb.classList.remove('on'); return; }
  box.hidden = false;
  const g = list[0], s = STORES[g.source];
  const queue = list.slice(1, 4);
  box.innerHTML = `
    <article class="hero" data-open="${esc(g.id)}">
      <div class="hero-art" style="background-image:url('${esc(wideArt(g))}')"></div>
      <div class="hero-body">
        ${g.logoImg ? `<img class="hero-logo" src="${esc(g.logoImg)}" alt="${esc(g.name)}">` : `<h1 class="hero-title">${esc(g.name)}</h1>`}
        <div class="hero-meta">
          <span class="store-mark">${storeLogo(g.source)}${s.name}</span><span class="sep"></span>
          <span>${esc(fact(g))}</span><span class="sep"></span>
          <span>${recency(g) ? 'Última vez: ' + ago(recency(g)).toLowerCase() : 'Nunca jugado'}</span>
        </div>
        <div class="hero-actions">
          <button class="btn btn-play" data-play="${esc(g.id)}">${I.play}${g.needsUpdate ? 'Actualizar y jugar' : playWord(g)}</button>
          <button class="icon-btn ${g.fav ? 'on' : ''}" data-fav="${esc(g.id)}" title="${g.fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}">${I.star}</button>
          <button class="icon-btn" data-open="${esc(g.id)}" title="Ver detalles">${I.info}</button>
        </div>
      </div>
    </article>
    <div class="queue">
      <h3>Seguí jugando</h3>
      ${queue.map(q => `
        <button class="tile" data-open="${esc(q.id)}">
          <div class="tile-art" style="background-image:url('${esc(wideArt(q))}')"></div>
          <span><span class="tile-name">${esc(q.name)}</span>
          <span class="tile-fact">${storeLogo(q.source)}${esc(fact(q))}</span></span>
          <span class="tile-play" data-play="${esc(q.id)}" title="Jugar">${I.play}</span>
        </button>`).join('')}
      ${Array.from({ length: 3 - queue.length }, () => '<div class="tile" style="opacity:.35"></div>').join('')}
    </div>`;
  bgFallback(box.querySelector('.hero-art'), g);
  box.querySelectorAll('.tile[data-open]').forEach(t => bgFallback(t.querySelector('.tile-art'), byId(t.dataset.open)));
  const logo = box.querySelector('.hero-logo');
  if (logo) logo.onerror = () => { logo.outerHTML = `<h1 class="hero-title">${esc(g.name)}</h1>`; };
  const ambUrl = g.cover || wideArt(g);
  amb.style.backgroundImage = ambUrl ? `url("${ambUrl}")` : 'none';
  amb.classList.toggle('on', !!ambUrl);
}

/* ---------- Filtros ---------- */
function renderFilters() {
  const v = visible();
  const seg = $('#views');
  seg.innerHTML = [['all', 'Todo'], ['fav', 'Favoritos'], ['recent', 'Recientes']].map(([k, n]) =>
    `<button class="${st.view === k ? 'on' : ''}" data-view="${k}" role="tab" aria-selected="${st.view === k}">${n}</button>`).join('') + '<span class="seg-thumb"></span>';
  requestAnimationFrame(() => { const on = seg.querySelector('.on'), th = seg.querySelector('.seg-thumb'); if (on && th) { th.style.left = on.offsetLeft + 'px'; th.style.width = on.offsetWidth + 'px'; } });

  const counts = {}; v.forEach(g => counts[g.source] = (counts[g.source] || 0) + 1);
  const stores = Object.keys(STORES).filter(k => counts[k]);
  $('#stores').innerHTML = `<button class="chip ${!st.store ? 'on' : ''}" data-store="">Todas<span class="n">${v.length}</span></button>` +
    stores.map(k => `<button class="chip ${st.store === k ? 'on' : ''}" data-store="${k}">${storeLogo(k)}${STORES[k].name}<span class="n">${counts[k]}</span></button>`).join('');

}

function filtered() {
  let list = visible();
  if (st.store) list = list.filter(g => g.source === st.store);
  if (st.view === 'fav') list = list.filter(g => g.fav);
  if (st.view === 'recent') list = list.filter(g => recency(g));
  list = colFilter(list);
  const q = st.q.trim().toLowerCase();
  if (q) list = list.filter(g => g.name.toLowerCase().includes(q) || STORES[g.source].name.toLowerCase().includes(q));
  const sort = st.view === 'recent' ? 'recent' : st.settings.sort;
  const az = (a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  const cmp = {
    recent: (a, b) => (recency(b) - recency(a)) || az(a, b),
    hours: (a, b) => ((b.playtimeMin ?? -1) - (a.playtimeMin ?? -1)) || (b.playCount - a.playCount) || az(a, b),
    az,
    store: (a, b) => a.source.localeCompare(b.source) || az(a, b),
  }[sort] || az;
  return list.sort((a, b) => (st.view === 'recent' ? 0 : (b.fav - a.fav)) || cmp(a, b));
}

/* ---------- Biblioteca ---------- */
function itemHTML(g, i) {
  const s = STORES[g.source];
  return `<div class="item" tabindex="0" data-id="${esc(g.id)}" style="animation-delay:${Math.min(i, 30) * 24}ms">
    <div class="item-frame">
      ${g.cover ? `<img class="loading" src="${esc(g.cover)}" alt="" draggable="false">` : fallbackHTML(g)}
      <div class="badges">
        ${g.needsUpdate ? `<span class="badge-update">${I.download}Actualizar</span>` : ''}${statusBadge(g)}
        ${g.fav ? `<span class="fav">${I.star}</span>` : ''}
      </div>
      <button class="item-play" data-play="${esc(g.id)}" title="${playWord(g)} ${esc(g.name)}">${I.play}<span>${playWord(g)}</span></button>
    </div>
    <div class="item-meta"><div class="plate-name">${esc(g.name)}</div><div class="plate-fact">${storeLogo(g.source)}${esc(fact(g))}</div></div>
  </div>`;
}
function renderGrid() {
  const grid = $('#grid'), empty = $('#empty');
  if (!st.loaded && !st.games.length) {
    grid.innerHTML = Array.from({ length: 14 }, () => '<div class="item skeleton"><div class="item-frame"></div></div>').join('');
    $('#gridCount').textContent = ''; empty.hidden = true; return;
  }
  const list = filtered();
  $('#gridTitle').textContent = st.q ? `“${st.q}”` : { all: 'Tus juegos', fav: 'Favoritos', recent: 'Recientes' }[st.view];
  $('#gridCount').textContent = `${list.length} ${list.length === 1 ? 'juego' : 'juegos'}`;
  grid.innerHTML = list.map(itemHTML).join('') + (list.length && !st.q && st.view === 'all' && !st.col ? `<button class="item add-card" data-action="add" title="Agregar un juego que Nexo no encontró" style="--i:${list.length}"><div class="item-frame"><span class="add-plus">${I.plus}</span><b>¿Querés sumar un juego?</b><small>Elegí el .exe de cualquier juego que Nexo no encontró solo</small></div></button>` : '');
  grid.querySelectorAll('.item').forEach(c => { const img = c.querySelector('.item-frame > img'); if (img) wireImg(img, byId(c.dataset.id)); });
  empty.hidden = list.length > 0;
  if (!list.length) {
    if (st.q) empty.innerHTML = `${I.ghost}<h3>No está en tu biblioteca</h3><p>No encontramos “${esc(st.q)}”. Probá con otro nombre o agregalo a mano.</p><button class="btn btn-primary" data-action="add">${I.plus}Agregar juego</button>`;
    else if (st.view === 'fav') empty.innerHTML = `${I.star}<h3>Sin favoritos</h3><p>Tocá la estrella de un juego y va a quedar siempre primero.</p>`;
    else if (st.view === 'recent') empty.innerHTML = `${I.play}<h3>Nada reciente</h3><p>Cuando juegues algo, aparece acá.</p>`;
    else if (st.store) empty.innerHTML = `${I.ghost}<h3>Nada en esta tienda</h3><p>Probá con otra tienda.</p>`;
    else empty.innerHTML = `${I.ghost}<h3>Biblioteca vacía</h3><p>Nexo busca en Steam, Epic, EA, Rockstar, Ubisoft, Xbox y Roblox. Si tenés un juego suelto, agregalo a mano.</p><button class="btn btn-primary" data-action="add">${I.plus}Agregar juego</button>`;
  }
}

function render() { renderFeatured(); renderFilters(); renderCols(); renderGrid(); refreshDetailHead(); api.trayRefresh(); }

/* ---------- Números que ruedan (cascada) ---------- */
function rollHTML(str) {
  return String(str).split('').map(ch => /\d/.test(ch)
    ? `<span class="roll" data-d="${ch}"><span>${'0123456789'.split('').map(n => `<span>${n}</span>`).join('')}</span></span>`
    : esc(ch)).join('');
}
function startRolls(root, instant) {
  root.querySelectorAll('.roll').forEach((r, i) => {
    const inner = r.firstElementChild, y = `translateY(-${Number(r.dataset.d)}em)`;
    if (instant && instant(r)) { inner.style.transition = 'none'; inner.style.transform = y; return; }
    setTimeout(() => { inner.style.transform = y; }, 150 + i * 70);
  });
}

/* ---------- Vista de juego en grande ---------- */
function detailHeadHTML(g) {
  const s = STORES[g.source];
  const viaTxt = s.via ? `Se abre con ${s.via}: si hay una actualización, la descarga antes de iniciar.` : 'Juego agregado a mano: se abre directamente.';
  return `
    <div class="d-art" style="background-image:url('${esc(wideArt(g))}')"></div>
    <button class="d-back" data-close-detail>${I.back}Biblioteca</button>
    <div class="d-tools"><button class="d-edit" data-artedit="${esc(g.id)}">${I.image}Cambiar imágenes</button><button class="d-edit d-uninst" data-uninst="${esc(g.id)}" title="Desinstalar">${I.trash}Desinstalar</button></div>
    <div class="d-head"><div class="d-head-in">
      <div class="d-tags"><span class="store-mark">${storeLogo(g.source)}${s.name}</span>${g.needsUpdate ? `<span class="badge-update">${I.download}Actualización pendiente</span>` : ''}</div>
      ${g.logoImg ? `<img class="d-logo" src="${esc(g.logoImg)}" alt="${esc(g.name)}">` : `<h1 class="d-title">${esc(g.name)}</h1>`}
      <div class="hero-actions">
        <button class="btn btn-play" data-play="${esc(g.id)}">${I.play}${g.needsUpdate ? 'Actualizar y jugar' : playWord(g)}</button>
        <button class="icon-btn ${g.fav ? 'on' : ''}" data-fav="${esc(g.id)}" title="${g.fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}">${I.star}</button>
        <button class="icon-btn" data-more="${esc(g.id)}" title="Más opciones">${I.dots}</button>
      </div>
      <div class="d-note">${I.info}${esc(viaTxt)}</div>
    </div></div>`;
}
function statsHTML(g, d) {
  const cells = [];
  if (g.playtimeMin != null) {
    const h = g.playtimeMin / 60;
    cells.push([h >= 10 ? Math.round(h).toLocaleString('es') : hours(g.playtimeMin), 'h', g.hoursBy === 'lobby' ? 'Horas jugadas (medidas por Nexo)' : 'Horas jugadas en Steam']);
    cells.push([g.lastPlayedStore ? ago(g.lastPlayedStore) : 'Nunca', '', 'Última vez que jugaste']);
  } else {
    cells.push([String(g.playCount || 0), '', 'Veces que lo abriste desde Nexo']);
    cells.push([g.lastPlayed ? ago(g.lastPlayed) : 'Nunca', '', 'Última vez desde Nexo']);
  }
  const a = d && d.achievements;
  if (a && a.status === 'ok') cells.push([`${a.unlocked}/${a.total}`, '', 'Logros desbloqueados']);
  else if (!d) cells.push(['…', '', 'Logros']);
  else cells.push(['—', '', 'Logros no disponibles', true]);
  if (d && d.duration) cells.push([d.duration.hours >= 10 ? String(Math.round(d.duration.hours)) : String(d.duration.hours), 'h', 'Duración promedio (según RAWG)']);
  if (g.sizeBytes) { const gb = g.sizeBytes / 1e9; cells.push([gb >= 10 ? String(Math.round(gb)) : gb.toFixed(1).replace('.', ','), 'GB', 'Espacio en disco']); }
  else cells.push([STORES[g.source].name, '', 'Tienda']);
  return cells.map(([v, u, l, na]) => `<div class="stat ${na ? 'na' : ''}"><div class="stat-v" data-v="${esc(v + u)}"><span>${/^[\d.,/]+$/.test(v) ? rollHTML(v) : esc(v)}</span>${u ? `<small>${u}</small>` : ''}</div><div class="stat-l">${esc(l)}</div></div>`).join('');
}
function aboutHTML(g, d) {
  if (!d) return `<div class="d-sec about"><h3>Sobre el juego</h3><div class="skel" style="width:92%"></div><div class="skel" style="width:85%"></div><div class="skel" style="width:60%"></div></div>`;
  const i = d.info;
  if (!i) return `<div class="d-sec about"><h3>Sobre el juego</h3><div class="notice">${I.info}<div>No hay información pública de <b>${esc(g.name)}</b> en la tienda de Steam. Los números de arriba son los que Nexo registra en tu PC.</div></div></div>`;
  const facts = [['Desarrollador', i.developers.join(', ')], ['Editor', i.publishers.join(', ')], ['Lanzamiento', i.release], ['Metacritic', i.metacritic]].filter(f => f[1]);
  return `<div class="d-sec about"><h3>Sobre el juego <span>Datos de la tienda de Steam</span></h3>
    ${i.description ? `<p>${esc(i.description)}</p>` : ''}
    ${i.genres.length ? `<div class="genres">${i.genres.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${i.screenshots.length ? `<div class="shots">${i.screenshots.map(u => `<img src="${esc(u)}" alt="Captura de ${esc(g.name)}" loading="lazy" data-shot>`).join('')}</div>` : ''}
    <button class="d-link" data-ext="${esc(i.url)}">${I.ext}Ver en la tienda de Steam</button></div>`;
}
function achRow(x, i) {
  const pct = x.percent == null ? '' : `<b class="${x.percent < 10 ? 'rare' : ''}">${x.percent < 1 ? x.percent.toFixed(1).replace('.', ',') : Math.round(x.percent)}%</b>de jugadores`;
  const when = x.unlocked && x.unlockTime ? `<div>${new Date(x.unlockTime).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}</div>` : '';
  return `<div class="ach ${x.unlocked ? '' : 'locked'}" style="animation-delay:${Math.min(i, 16) * 35}ms">
      <img src="${esc(x.unlocked ? x.icon : (x.iconLocked || x.icon))}" alt="" loading="lazy">
      <div><div class="ach-n">${esc(x.name)}</div><div class="ach-d">${esc(x.desc || (x.unlocked ? '' : 'Logro oculto'))}</div></div>
      <div class="ach-r">${pct}${when}</div>
    </div>`;
}
function achHTML(g, d) {
  const head = t => `<h3>Logros ${t ? `<span>${t}</span>` : ''}</h3>`;
  if (!d) return `<div class="d-sec">${head('')}<div class="skel" style="height:72px"></div><div class="skel" style="height:72px"></div><div class="skel" style="height:72px"></div></div>`;
  const a = d.achievements;
  const msg = {
    unsupported: `${STORES[g.source].name} no comparte los logros con otras apps, así que Nexo no los puede mostrar.`,
    private: `Tu perfil de Steam tiene los <b>detalles de juego privados</b>. Si los hacés públicos (Steam → Perfil → Editar perfil → Privacidad), acá vas a ver tus logros.`,
    none: 'Este juego no tiene logros en Steam.',
    nouser: 'No encontramos una sesión de Steam en esta PC.',
    error: 'No se pudieron cargar los logros. Revisá tu conexión a internet.',
  }[a.status];
  if (msg) return `<div class="d-sec">${head('')}<div class="notice">${I.trophy}<div>${msg}</div></div></div>`;
  const pct = a.total ? Math.round(a.unlocked / a.total * 100) : 0;
  return `<div class="d-sec">${head(`${a.unlocked} de ${a.total} · ${pct}%${a.stale ? ` · guardados ${ago(a.savedAt).toLowerCase()} (Steam no respondió)` : ''}`)}
    <div class="ach-bar"><i style="width:${pct}%"></i></div>
    <div class="ach-list">${a.list.slice(0, 8).map(achRow).join('')}</div>
    ${a.list.length > 8 ? `<button class="btn btn-plain more" data-more-ach>Ver los ${a.list.length} logros</button>` : ''}</div>`;
}
let detailData = null;
function renderDetailBody(g) {
  const body = $('#detail .d-body'); if (!body) return;
  const prev = [...body.querySelectorAll('.stat-v')].map(x => x.dataset.v);
  body.innerHTML = `<div class="stats">${statsHTML(g, detailData)}</div>${detailData && detailData.duration ? `<button class="credit" data-ext="${esc(detailData.duration.url)}">Duración: datos de RAWG</button>` : ''}${fichaHTML(g)}<div class="d-cols">${aboutHTML(g, detailData)}${achHTML(g, detailData)}</div>${extrasHTML(g.id)}`;
  // Las cifras que ya estaban no vuelven a rodar cuando llegan los logros
  wireNotes();
  startRolls(body, prev.length ? r => { const v = r.closest('.stat-v'); return prev.includes(v.dataset.v); } : null);
}
function refreshDetailHead() {
  const g = st.detailId && byId(st.detailId); if (!g) return;
  const fav = document.querySelector('#detail [data-fav]');
  if (fav) { fav.classList.toggle('on', g.fav); fav.title = g.fav ? 'Quitar de favoritos' : 'Agregar a favoritos'; }
}
async function openDetail(id) {
  const g = byId(id); if (!g) return;
  closeMenu();
  detailData = null;
  st.detailId = id;
  loadDetailExtras(id);
  const d = $('#detail');
  d.classList.remove('out');
  d.innerHTML = `<div class="d-hero">${detailHeadHTML(g)}</div><div class="d-body"></div>`;
  d.hidden = false; d.scrollTop = 0;
  bgFallback(d.querySelector('.d-art'), g);
  const logo = d.querySelector('.d-logo'); if (logo) logo.onerror = () => { logo.outerHTML = `<h1 class="d-title">${esc(g.name)}</h1>`; };
  renderDetailBody(g);
  const data = await api.details(id);
  if (st.detailId !== id) return;
  detailData = data || { info: null, achievements: { status: 'error' } };
  renderDetailBody(g);
}
function closeDetail() {
  if (!st.detailId) return;
  st.detailId = null;
  const d = $('#detail');
  const done = () => { if (st.detailId) return; d.hidden = true; d.innerHTML = ''; d.classList.remove('out'); };
  if (reduced()) return done();
  d.classList.add('out');
  setTimeout(done, 220);
}
function showAllAch() {
  const a = detailData && detailData.achievements; if (!a || !a.list) return;
  const list = $('#detail .ach-list'); if (!list) return;
  list.innerHTML = a.list.map(achRow).join('');
  document.querySelector('[data-more-ach]')?.remove();
}

/* ---------- Acciones ---------- */
// Wallpaper Engine se abre, no se juega
function playWord(g) { return g && g.background ? 'Abrir' : 'Jugar'; }
async function play(id) {
  const g = byId(id); if (!g) return;
  await api.launch(id);
  const s = STORES[g.source];
  toast(s.via ? `Abriendo ${g.name} con ${s.via}` : `Abriendo ${g.name}`, I.play.replace('<svg', '<svg style="fill:currentColor;stroke:none"'));
  g.lastPlayed = Date.now(); g.playCount = (g.playCount || 0) + 1;
  render();
}
async function update(newState) { st.games = newState.games; st.settings = newState.settings; applySettings(); render(); }
async function toggleFav(id) { const g = byId(id); await update(await api.override(id, { fav: !g.fav })); }
async function rescan(silent) {
  if (st.scanning) return;
  st.scanning = true; $('#rescan').classList.add('spin');
  const before = st.games.length;
  try {
    await update(await api.rescan());
    st.loaded = true; render();
    if (!silent) toast(`Listo: ${visible().length} juegos en tu biblioteca`);
    else if (before && st.games.length > before) toast(`${st.games.length - before} juego(s) nuevo(s) en tu biblioteca`);
  } finally { st.scanning = false; $('#rescan').classList.remove('spin'); }
}
async function addGame() {
  const r = await api.addManual(); if (!r) return;
  st.view = 'all'; st.store = null;
  await update(r); toast('Juego agregado');
}

/* ---------- Menú contextual ---------- */
// Ubica un menú dentro de la ventana. Mide el tamaño real (offsetWidth/Height no cuentan la animación de entrada);
// si no entra hacia abajo se abre hacia arriba, y si la ventana es muy baja se puede desplazar.
function placeMenu(m, x, y) {
  m.style.maxHeight = ''; m.style.left = '0px'; m.style.top = '0px';
  const full = m.offsetHeight, w = m.offsetWidth, h = Math.min(full, innerHeight - 16);
  if (full > h) m.style.maxHeight = h + 'px';
  const top = h <= innerHeight - y - 10 ? y : h <= y - 10 ? y - h : innerHeight - h - 8;
  const left = x + w > innerWidth - 10 ? x - w : x;
  m.style.transformOrigin = `${left < x ? 'right' : 'left'} ${top < y ? 'bottom' : 'top'}`;
  m.style.left = Math.max(8, Math.min(left, innerWidth - w - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(top, innerHeight - h - 8)) + 'px';
}
function openMenu(id, x, y) {
  const g = byId(id); if (!g) return;
  const m = $('#menu');
  m.innerHTML = `
    <button data-m="play">${I.play}${playWord(g)}</button>
    ${st.detailId !== id ? `<button data-m="open">${I.info}Ver detalles</button>` : ''}
    ${g.update ? `<button data-m="update">${I.download}Ver descargas en ${STORES[g.source].name}</button>` : ''}
    <button data-m="fav">${I.star}${g.fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}</button>
    <hr>
    <button data-m="rename">${I.edit}Cambiar nombre</button>
    <button data-m="art">${I.image}Cambiar imágenes</button>
    <button data-m="cols">${I.folderS}Colecciones…</button>
    ${g.background ? '' : `<button data-m="discord">${I.discord}Cómo se ve en Discord…</button>`}
    ${g.customCover || g.name !== g.originalName ? `<button data-m="reset">${I.undo}Restaurar nombre e imágenes</button>` : ''}
    ${g.source === 'manual' ? `<button data-m="args">${I.term}Opciones de inicio</button>` : ''}
    ${g.dir ? `<button data-m="folder">${I.folder}Abrir carpeta del juego</button>` : ''}
    <hr>
    <button data-m="hide">${I.eyeOff}Ocultar de la biblioteca</button>
    <button data-m="uninstall" class="danger">${I.trash}Desinstalar…</button>
    ${g.source === 'manual' ? `<button data-m="remove">${I.eyeOff}Quitar de Nexo (sin borrar)</button>` : ''}`;
  m.hidden = false;
  placeMenu(m, x, y);
  m.onclick = async e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    closeMenu();
    const a = b.dataset.m;
    if (a === 'play') play(id);
    else if (a === 'open') openDetail(id, document.querySelector(`.item[data-id="${CSS.escape(id)}"]`));
    else if (a === 'update') api.openUpdate(id);
    else if (a === 'fav') toggleFav(id);
    else if (a === 'rename') prompt_('Cambiar nombre', 'Así se va a ver en tu biblioteca.', g.name, async v => { if (v.trim()) await update(await api.override(id, { name: v.trim() === g.originalName ? null : v.trim() })); });
    else if (a === 'webcover') openCoverPicker(id);
    else if (a === 'art') openArtPicker(id);
    else if (a === 'cols') openColsModal(id);
    else if (a === 'discord') openDiscordGame(id);
    else if (a === 'uninstall') askUninstall(id);
    else if (a === 'reset') { await api.override(id, { name: null }); await update(await api.resetArt(id)); toast('Nombre e imágenes automáticas'); }
    else if (a === 'args') prompt_('Opciones de inicio', 'Parámetros que se pasan al .exe (por ejemplo: -windowed -novid).', (g.launch && g.launch.args) || '', async v => { await update(await api.setArgs(id, v)); });
    else if (a === 'folder') api.openFolder(id);
    else if (a === 'hide') { if (st.detailId === id) closeDetail(); await update(await api.override(id, { hidden: true })); toast(`${g.name} oculto. Lo podés mostrar desde Ajustes.`, I.eyeOff); }
    else if (a === 'remove') confirm_(`¿Quitar ${g.name}?`, 'Solo se quita de Nexo. El juego no se borra de tu PC.', 'Quitar', async () => { if (st.detailId === id) closeDetail(); await update(await api.removeManual(id)); });
  };
}
const closeMenu = () => { $('#menu').hidden = true; };

/* ---------- Modales ---------- */
function modal(html, onReady, full) { $('#modal').classList.toggle('full', !!full); $('#modalBox').classList.toggle('set-full', !!full); $('#modalBox').innerHTML = html; $('#modal').hidden = false; onReady && onReady($('#modalBox')); }
const closeModal = () => { $('#modal').hidden = true; $('#modal').classList.remove('full'); $('#modalBox').classList.remove('set-full'); $('#modalBox').innerHTML = ''; };
function prompt_(title, lead, value, cb) {
  modal(`<h3>${esc(title)}</h3><p class="lead">${esc(lead)}</p><input class="field" id="pv" value="${esc(value)}">
    <div class="actions"><button class="btn btn-plain" data-close>Cancelar</button><button class="btn btn-primary" id="pok">Guardar</button></div>`, box => {
    const inp = box.querySelector('#pv'); inp.focus(); inp.select();
    const ok = () => { closeModal(); cb(inp.value); };
    box.querySelector('#pok').onclick = ok;
    inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
  });
}
function confirm_(title, lead, okText, cb) {
  modal(`<h3>${esc(title)}</h3><p class="lead">${esc(lead)}</p>
    <div class="actions"><button class="btn btn-plain" data-close>Cancelar</button><button class="btn btn-danger" id="cok">${esc(okText)}</button></div>`,
    box => { box.querySelector('#cok').onclick = () => { closeModal(); cb(); }; });
}
const ART_KINDS = {
  cover: { tab: 'Portada', title: 'portada', lead: 'La imagen vertical de la biblioteca.' },
  hero: { tab: 'Imagen ancha', title: 'imagen ancha', lead: 'El fondo grande del destacado, de “Seguí jugando” y de la vista del juego.' },
  logo: { tab: 'Logo', title: 'logo', lead: 'El logo que va arriba del botón Jugar.' },
};
function currentArt(g, kind) { return kind === 'cover' ? g.cover : kind === 'hero' ? wideArt(g) : g.logoImg; }
async function openArtPicker(id, kind = 'cover') {
  const g = byId(id); if (!g) return;
  const k = ART_KINDS[kind];
  const now = currentArt(g, kind);
  modal(`<h3>Imágenes de ${esc(g.name)}</h3>
    <p class="lead">Nexo las elige solo con SteamGridDB. Si querés otra, tocala y listo.</p>
    <div class="seg art-tabs" role="tablist">${Object.entries(ART_KINDS).map(([key, v]) => `<button class="${key === kind ? 'on' : ''}" data-art="${key}" role="tab">${v.tab}</button>`).join('')}<span class="seg-thumb"></span></div>
    <div class="art-now art-${kind}">
      <div class="art-prev">${now ? `<img src="${esc(now)}" alt="">` : `<span>${kind === 'logo' ? esc(g.name) : 'Sin imagen'}</span>`}</div>
      <div><b>Ahora</b><small>${esc(k.lead)}</small></div>
    </div>
    <div class="picker art-${kind}" id="pick"><div class="picker-msg">Buscando en SteamGridDB…</div></div>
    <div class="actions">
      <button class="btn btn-plain" id="artLocal">${I.folder}Usar una de mi PC</button>
      ${kind === 'logo' ? `<button class="btn btn-plain" id="artNone">Mostrar el nombre</button>` : ''}
      <button class="btn btn-plain" id="artAuto">${I.undo}Automática</button>
      <button class="btn btn-primary" data-close>Listo</button>
    </div>`, box => {
    const seg = box.querySelector('.art-tabs');
    requestAnimationFrame(() => { const on = seg.querySelector('.on'), th = seg.querySelector('.seg-thumb'); if (on && th) { th.style.left = on.offsetLeft + 'px'; th.style.width = on.offsetWidth + 'px'; } });
    seg.onclick = e => { const b = e.target.closest('[data-art]'); if (b && b.dataset.art !== kind) { openArtPicker(id, b.dataset.art); } };
    box.querySelector('#artLocal').onclick = async () => { const r = await api.pickArt(id, kind); if (r) { await update(r); toast(`Cambiaste la ${k.title}`.replace('la logo', 'el logo')); openArtPicker(id, kind); } };
    box.querySelector('#artAuto').onclick = async () => { await update(await api.resetArt(id, kind)); toast('Volvió a la automática'); openArtPicker(id, kind); };
    const none = box.querySelector('#artNone');
    if (none) none.onclick = async () => { await update(await api.setWebArt(id, 'logo', 'none')); toast('Ahora se muestra el nombre'); openArtPicker(id, kind); };
  });
  const r = await api.webArt(id, kind);
  const box = $('#pick'); if (!box) return;
  if (r.error === 'clave') { closeModal(); return openKeyHelp(true, () => openArtPicker(id, kind)); }
  if (r.error || !r.items.length) { box.innerHTML = `<div class="picker-msg">${r.error ? 'No se pudo conectar. Revisá tu internet.' : `No encontramos ninguna ${k.title} para este juego. Probá con una de tu PC.`.replace('ninguna logo', 'ningún logo')}</div>`; return; }
  box.innerHTML = r.items.map((x, i) => `<button class="pick ${x.url === now ? 'on' : ''}" style="animation-delay:${Math.min(i, 20) * 25}ms" data-url="${esc(x.url)}"><img src="${esc(x.thumb)}" alt="" loading="lazy"></button>`).join('');
  box.onclick = async e => {
    const b = e.target.closest('.pick'); if (!b) return;
    box.querySelectorAll('.pick.on').forEach(x => x.classList.remove('on')); b.classList.add('on');
    await update(await api.setWebArt(id, kind, b.dataset.url));
    const prev = document.querySelector('.art-prev');
    if (prev) { prev.innerHTML = `<img src="${esc(b.querySelector('img').src)}" alt="">`; prev.classList.remove('flash'); void prev.offsetWidth; prev.classList.add('flash'); }
    toast(`Cambiaste la ${k.title}`.replace('la logo', 'el logo'));
  };
}
/* ---------- Cómo se ve cada juego en Discord ---------- */
const DC_NOTE = `Discord también detecta algunos juegos por su cuenta, y eso Nexo no lo puede apagar. Si ocultás uno acá y se sigue viendo, apagalo en Discord: Ajustes → Juegos registrados.`;
function openDiscordList() {
  const list = st.games.filter(g => !g.hidden && !g.background).sort((a, b) => a.name.localeCompare(b.name));
  modal(`<h3>Tus juegos en Discord</h3><p class="lead">Los que apagues no aparecen en tu perfil de Discord cuando los jugás.</p>
    ${st.settings.discord === false ? `<p class="dc-off">Discord está apagado en los ajustes de Nexo: ahora no se muestra ningún juego.</p>` : ''}
    <div class="dc-list">${list.map(g => `<div class="dc-item"><span class="dc-ico">${g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy">` : ''}</span>
      <div><b>${esc(g.name)}</b>${g.discord && g.discord.name ? `<small>Se ve como “${esc(g.discord.name)}”</small>` : ''}</div>
      <button class="btn btn-plain" data-dcedit="${esc(g.id)}">Editar</button>
      <button class="toggle ${g.discord && g.discord.hide ? '' : 'on'}" data-dcshow="${esc(g.id)}" title="Mostrar ${esc(g.name)} en Discord"></button></div>`).join('')}</div>
    <p class="dc-note">${DC_NOTE}</p>
    <div class="actions"><button class="btn btn-primary" data-close>Listo</button></div>`, box => {
    box.querySelector('.dc-list').onclick = async e => {
      const ed = e.target.closest('[data-dcedit]'); if (ed) return openDiscordGame(ed.dataset.dcedit, openDiscordList);
      const t = e.target.closest('[data-dcshow]'); if (!t) return;
      const show = t.classList.toggle('on');
      await update(await api.discordSet(t.dataset.dcshow, { hide: !show }));
    };
  });
}
async function openDiscordGame(id, back) {
  const g = byId(id); if (!g) return;
  const d = { hide: false, name: '', img: '', ...(g.discord || {}) };
  let info = null;
  modal(`<h3>${esc(g.name)} en Discord</h3><p class="lead">Así te van a ver tus amigos de Discord mientras jugás.</p>
    <div class="dc-card" id="dcCard"></div>
    <div class="row"><label>Mostrar que lo estoy jugando<small>Si lo apagás, Nexo no le avisa nada a Discord.</small></label><button class="toggle" id="dcShow" title="Mostrar en Discord"></button></div>
    <div class="dc-edit" id="dcEdit"><label class="dc-lab" for="dcName">Nombre</label><input class="field" id="dcName" maxlength="120" spellcheck="false" placeholder="${esc(g.name)}" value="${esc(d.name)}">
      <div class="dc-lab">Foto</div><div class="picker dc-pick" id="dcPick"><div class="picker-msg">Buscando fotos cuadradas…</div></div></div>
    <p class="dc-note">${DC_NOTE}</p>
    <div class="actions"><button class="btn btn-plain" id="dcUp">${I.folder}Usar una foto de mi PC</button><button class="btn btn-plain" id="dcBack">Cancelar</button><button class="btn btn-primary" id="dcSave">Guardar</button></div>`, box => {
    const $b = s => box.querySelector(s), card = $b('#dcCard');
    const done = () => back ? back() : closeModal();
    const paint = () => {
      const src = d.img || (info && info.auto) || '';
      card.classList.toggle('off', d.hide);
      card.innerHTML = d.hide ? `<span class="dc-img">${I.eyeOff}</span><div><b>No se muestra</b><span>Nadie ve en Discord que lo estás jugando.</span></div>`
        : `<span class="dc-img">${src ? `<img src="${esc(src)}" alt="">` : ''}</span><div><small>Jugando a</small><b>${esc(d.name || g.name)}</b><span>En Nexo</span></div>`;
      $b('#dcShow').classList.toggle('on', !d.hide); $b('#dcEdit').classList.toggle('off', d.hide);
      box.querySelectorAll('.pick').forEach(p => p.classList.toggle('on', p.dataset.url === d.img));
    };
    const picks = () => {
      const opts = [{ url: '', thumb: info.auto, label: 'Automática' }, ...(d.img && !info.opts.some(o => o.url === d.img) ? [{ url: d.img, thumb: d.img, label: 'Tu foto' }] : []), ...info.opts.filter(o => o.url !== info.auto || o.url === d.img)];
      $b('#dcPick').innerHTML = opts.map(o => `<button class="pick" data-url="${esc(o.url)}"><img src="${esc(o.thumb)}" alt="" loading="lazy">${o.label ? `<em>${o.label}</em>` : ''}</button>`).join('');
      paint();
    };
    paint();
    api.discordGame(id).then(r => { if (!r || !box.contains(card)) return; info = r; picks(); });
    $b('#dcShow').onclick = () => { d.hide = !d.hide; paint(); };
    $b('#dcName').oninput = e => { d.name = e.target.value.trim(); paint(); };
    $b('#dcPick').onclick = e => { const p = e.target.closest('.pick'); if (p) { d.img = p.dataset.url; paint(); } };
    $b('#dcUp').onclick = async () => {
      const X = window.__chat;
      if (!X || !X.C || !X.C.me) return toast('Para usar una foto tuya, primero entrá al chat de Nexo', I.info);
      const f = await X.pickFile('image/png,image/jpeg,image/webp'); if (!f) return;
      const b = $b('#dcUp'); if (b) b.disabled = true;
      try { d.img = await X.discordImage(f); if (box.contains(card) && info) picks(); } catch { toast('No se pudo subir la foto', I.info); }
      if (b) b.disabled = false;
    };
    $b('#dcBack').onclick = done;
    $b('#dcSave').onclick = async () => { await update(await api.discordSet(id, { hide: d.hide, name: d.name === g.name ? '' : d.name, img: d.img })); toast(d.hide ? `${g.name} no se ve en Discord` : 'Guardado para Discord'); done(); };
  });
}
function openCoverPicker(id) { return openArtPicker(id, 'cover'); }
function openKeyHelp(invalid, after) {
  modal(`<h3>Tu clave de SteamGridDB</h3>
    <p class="lead">${invalid ? '<b>Esa clave no funcionó.</b> ' : ''}Nexo ya trae una clave para buscar portadas. Es opcional: si querés usar la tuya (gratis), seguí estos pasos. Dejalo vacío para volver a la incluida.</p>
    <ol class="steps"><li>Entrá a <a href="#" id="sgLink">steamgriddb.com</a> e iniciá sesión (podés usar tu cuenta de Steam).</li><li>En tu perfil, andá a <b>Preferencias → API</b> y copiá la clave.</li><li>Pegala acá abajo.</li></ol>
    <input class="field" id="sgKey" placeholder="Pegá tu clave acá" spellcheck="false" value="${esc(st.settings.sgdbKey || '')}">
    <div class="actions"><button class="btn btn-plain" data-close>Cancelar</button><button class="btn btn-primary" id="sgSave">Guardar</button></div>`, box => {
    box.querySelector('#sgLink').onclick = e => { e.preventDefault(); api.openLink('https://www.steamgriddb.com/profile/preferences/api'); };
    const inp = box.querySelector('#sgKey'); inp.focus();
    const go = async () => {
      const btn = box.querySelector('#sgSave'); btn.textContent = 'Probando…'; btn.disabled = true;
      const r = await api.setSgdbKey(inp.value);
      if (!r.ok) return openKeyHelp(true, after);
      closeModal(); await update(r.state);
      toast(inp.value.trim() ? 'Clave guardada: buscando portadas y logos' : 'Usando la clave incluida');
      if (after && inp.value.trim()) after();
    };
    box.querySelector('#sgSave').onclick = go;
    inp.onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}

let setSec = 'look';
const SI = {
  gear: '<svg viewBox="0 0 24 24"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
  look: '<svg viewBox="0 0 24 24"><path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-2.5a1.5 1.5 0 0 0-1 2.6c.6.6.4 1.6-.3 2.2-.6.5-1.4 1.2-2.2 1.2z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="11" cy="6.5" r="1"/><circle cx="16" cy="8" r="1"/></svg>',
  general: '<svg viewBox="0 0 24 24"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>',
  accounts: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  library: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><rect x="2" y="6" width="20" height="12" rx="6"/></svg>',
  store: '<svg viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/></svg>',
  about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
};
function openSettings(sec) {
  if (sec) setSec = sec;
  const s = st.settings;
  const hidden = st.games.filter(g => g.hidden);
  const tg = (k, label, sub) => `<div class="row"><label>${label}<small>${sub}</small></label><button class="toggle ${s[k] ? 'on' : ''}" data-tg="${k}" aria-pressed="${!!s[k]}" title="${label}"></button></div>`;
  const SECS = [['look', 'Apariencia', SI.look], ['general', 'General', SI.general], ['accounts', 'Cuentas', SI.accounts], ['library', 'Biblioteca', SI.library], ['play', 'Mientras jugás', SI.play], ['store', 'Tienda', SI.store], ['about', 'Acerca de Nexo', SI.about]];
  modal(`
    <aside class="set-nav"><div class="set-nav-h">${SI.gear}Ajustes</div>${SECS.map(([k, n, ic]) => `<button data-setsec="${k}" class="${setSec === k ? 'on' : ''}">${ic}<span>${n}</span></button>`).join('')}
      <div class="set-nav-foot">Nexo ${esc(upd.current || '')}</div></aside>
    <div class="set-main">
    <button class="set-close" data-close title="Cerrar (Esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg><small>ESC</small></button>
    <section class="set-sec" data-sec="look" ${setSec === 'look' ? '' : 'hidden'}><h3>Apariencia</h3><p class="lead">Colores, tema y cómo se ven tus juegos.</p>
    <div class="row"><label>Color principal<small>El del botón Jugar y los detalles.</small></label><div class="swatches">
      ${ACCENTS.map(c => `<button class="swatch ${s.accent === c ? 'on' : ''}" data-accent="${c}" style="background:${c}" title="${c}"></button>`).join('')}
      <label class="swatch swatch-custom ${ACCENTS.includes(s.accent) ? '' : 'on'}" title="Elegir otro color"><input type="color" id="accentPick" value="${s.accent}"></label>
    </div></div>
    <div class="row"><label>Tema<small>Oscuro o claro.</small></label><div class="seg mini"><button id="themeDark" data-themebtn class="${s.theme !== 'light' ? 'on' : ''}">Oscuro</button><button id="themeLight" data-themebtn class="${s.theme === 'light' ? 'on' : ''}">Claro</button></div></div>
    <div class="row"><label>Fondo propio<small>Una imagen tuya detrás de toda la app.</small></label><div class="row-btns"><button class="btn btn-plain" id="bgPick">${I.image}Elegir imagen</button>${s.bgUrl ? '<button class="btn btn-plain" id="bgClear">Quitar</button>' : ''}</div></div>
    <div class="row"><label>Tamaño de las tarjetas<small>Más chicas para ver más juegos a la vez.</small></label><input type="range" id="cardSize" min="140" max="250" step="5" value="${s.cardSize}"></div>
    ${tg('showTitles', 'Nombres en las tarjetas', 'El nombre del juego sobre cada portada.')}
    ${tg('ambient', 'Fondo ambiente', 'El fondo toma los colores del juego destacado.')}
    <div class="row"><label>Formato de la hora<small>Cómo se ve el reloj de arriba.</small></label><div class="seg mini"><button data-clockfmt="24" class="${s.clock24 === false ? '' : 'on'}">24 horas</button><button data-clockfmt="12" class="${s.clock24 === false ? 'on' : ''}">12 horas</button></div></div>
    </section>
    <section class="set-sec" data-sec="general" ${setSec === 'general' ? '' : 'hidden'}><h3>General</h3><p class="lead">Cómo se comporta Nexo en tu PC.</p>
    <div class="row"><label>Iniciar con Windows<small>Nexo arranca escondido en el ícono al lado del reloj, listo para medir horas y avisarte de ofertas.</small></label><button class="toggle ${s.startWithWindows ? 'on' : ''}" id="swStart" title="Iniciar con Windows"></button></div>
    ${tg('closeToTray', 'Seguir abierto al cerrar', 'Al tocar la X, Nexo queda en el ícono al lado del reloj: sigue midiendo horas y avisando ofertas. Clic derecho en el ícono para abrir tus últimos juegos.')}
    ${tg('minimizeOnPlay', 'Minimizar al jugar', 'Nexo se esconde cuando abrís un juego.')}
    ${tg('notify', 'Avisos', 'Ofertas de tus deseados y juegos gratis nuevos. Llegan mientras Nexo está abierto, aunque esté minimizado.')}
    <div class="row sub-row ${s.notify ? '' : 'dim'}"><label>Ofertas de deseados: avisarme desde<small>Solo te avisa si el descuento llega a este número o si el precio vuelve a bajar.</small></label><div class="seg mini">${[0, 25, 50, 75].map(v => `<button data-salemin="${v}" class="${(s.saleMin || 0) === v ? 'on' : ''}">${v ? '-' + v + '%' : 'Cualquiera'}</button>`).join('')}</div></div>
    <div class="row" id="discordRow" hidden>${'<label>Discord<small>Muestra en tu perfil de Discord a qué estás jugando, también con juegos que Discord no reconoce.</small></label>'}<button class="toggle ${s.discord !== false ? 'on' : ''}" data-tg="discord" title="Discord"></button></div>
    <div class="row" id="discordGames" hidden><label>Qué juegos se ven en Discord<small>Ocultá los que quieras, o cambiales el nombre y la foto.</small></label><button class="btn btn-plain" id="dcList">Elegir juegos</button></div>
    </section>
    <section class="set-sec" data-sec="accounts" ${setSec === 'accounts' ? '' : 'hidden'}><h3>Cuentas</h3><p class="lead">Conectá tus tiendas para ver todos tus juegos, también los que no instalaste.</p>
    <div class="row"><label>Cuenta de Steam en Nexo<small>Para ver los juegos en común con tus amigos.</small></label><span class="pane-note" id="steamSesTxt">…</span></div>
    <div class="row" id="epicRow"><label>Cuenta de Epic Games<small>Para ver tus juegos de Epic sin instalar.</small></label><span class="pane-note">…</span></div>
    <div class="row" id="xboxRow" hidden><label>Cuenta de Xbox<small>Para ver tus juegos de Xbox sin instalar.</small></label><span class="pane-note">…</span></div>
    <div class="row"><label>Portadas y logos de internet<small>Automático con SteamGridDB.${s.sgdbKey ? ' Usando tu propia clave.' : ''}</small></label><button class="btn btn-plain" id="sgOpen">${s.sgdbKey ? 'Cambiar clave' : 'Usar mi clave'}</button></div>
    </section>
    <section class="set-sec" data-sec="library" ${setSec === 'library' ? '' : 'hidden'}><h3>Biblioteca</h3><p class="lead">Tus juegos, los que escondiste y tu copia de seguridad.</p>
    <div class="row"><label>Buscar juegos de nuevo<small>Revisa todas las tiendas por si instalaste algo y no aparece.</small></label><button class="btn btn-plain" id="sRescan">Buscar ahora</button></div>
    <div class="row"><label>Copia de seguridad<small>Favoritos, portadas, nombres, horas jugadas, deseados y ajustes (también los del chat y la voz) en un archivo, para no perderlos si cambiás de PC. Las cuentas no se guardan: en la otra PC volvés a entrar.</small></label><div style="display:flex;gap:8px"><button class="btn btn-plain" id="bkSave">Guardar</button><button class="btn btn-plain" id="bkLoad">Restaurar</button></div></div>
    <div class="row col"><label>Juegos ocultos<small>${hidden.length ? 'Tocá “Mostrar” para devolverlos a la biblioteca.' : 'No tenés juegos ocultos. Podés ocultar uno con clic derecho.'}</small></label>
      ${hidden.length ? `<div class="hidden-list">${hidden.map(g => `<div><span>${esc(g.name)}</span><button data-unhide="${esc(g.id)}">Mostrar</button></div>`).join('')}</div>` : ''}</div>
    </section>
    <section class="set-sec" data-sec="play" ${setSec === 'play' ? '' : 'hidden'}><h3>Mientras jugás</h3><p class="lead">La barra de rendimiento, el joystick y los atajos.</p>
    <div class="row"><label>Barra de rendimiento<small>CPU, placa de video, temperatura y RAM arriba del juego. Se ve con juegos en ventana o en pantalla completa sin bordes.</small></label><div class="row-btns"><div class="seg mini corner-seg" title="En qué esquina">${[['tl','↖'],['tr','↗'],['bl','↙'],['br','↘']].map(([k, a]) => `<button data-ovcorner="${k}" class="${(s.overlayCorner || 'tl') === k ? 'on' : ''}">${a}</button>`).join('')}</div><button class="toggle ${ovOn ? 'on' : ''}" data-ovtoggle title="Barra de rendimiento"></button></div></div>
    <div class="row"><label>Botones del joystick<small>Cómo se dibujan los botones en la ayuda de abajo. En automático se ajusta al joystick que estés usando (si tenés DSX abierto, muestra los de PlayStation).</small></label><div class="seg mini">${[['auto', 'Automático'], ['xbox', 'Xbox'], ['ps', 'PlayStation'], ['nin', 'Nintendo']].map(([k, n]) => `<button data-padstyle="${k}" class="${(s.padStyle || 'auto') === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="row"><label>Música en la barra de abajo<small>Muestra lo que suena en Spotify (o en el navegador) con pausa, siguiente y anterior. No hace falta conectar ninguna cuenta: lo toma de los controles de Windows.</small></label><button class="toggle ${localStorage.getItem('nexo-tb-music') !== 'off' ? 'on' : ''}" data-tbmusictoggle></button></div>
    <div id="replayBox">${window.replayRow ? window.replayRow() : ''}</div>
    <div class="row col"><label>Atajos de teclado<small>Funcionan aunque estés en otra ventana. Tocá uno para cambiarlo y apretá la combinación nueva.</small></label><div class="hk-list" id="hkList"></div></div>
    </section>
    <section class="set-sec" data-sec="store" ${setSec === 'store' ? '' : 'hidden'}><h3>Tienda</h3><p class="lead">Cómo se calculan los precios en pesos.</p>
    <div class="row"><label>Ingresos Brutos de tu provincia<small>Se suma al IVA en los precios de la Tienda. En CABA y Provincia de Buenos Aires es 2%. Steamcito usa 0% si no lo configurás.</small></label><div class="iibb"><input type="number" id="iibb" min="0" max="10" step="0.5" value="${Number(s.iibb) || 0}"><span>%</span></div></div>
    </section>
    <section class="set-sec" data-sec="about" ${setSec === 'about' ? '' : 'hidden'}><h3>Acerca de Nexo</h3><p class="lead">Versión y actualizaciones.</p>
    <div class="row"><label>Versión de Nexo<small><span>${esc(upd.current || '')}</span> · <span id="verStatus">${esc(updateText(upd))}</span></small></label>${upd.packaged ? '<button class="btn btn-plain" id="checkUpd">Buscar actualizaciones</button>' : ''}</div>
    <div class="row col"><label>¿Cómo se actualizan los juegos?</label>
      <div class="info-box">${I.info}<div>Nexo abre cada juego con su tienda (Steam, Epic, EA, Rockstar, Ubisoft, Xbox o Roblox). La tienda revisa si hay una actualización y la descarga <b>antes</b> de iniciar la partida.</div></div></div>
    </section>
    </div>`,
  box => {
    box.onclick = async e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.setsec) { setSec = t.dataset.setsec; box.querySelectorAll('[data-setsec]').forEach(b => b.classList.toggle('on', b === t)); box.querySelectorAll('.set-sec').forEach(x => x.hidden = x.dataset.sec !== setSec); box.querySelector('.set-main').scrollTop = 0; return; }
      if (t.dataset.accent) { await setSetting({ accent: t.dataset.accent }); box.querySelectorAll('.swatch').forEach(x => x.classList.toggle('on', x === t)); }
      else if (t.dataset.tg) { await setSetting({ [t.dataset.tg]: !st.settings[t.dataset.tg] }); t.classList.toggle('on', !!st.settings[t.dataset.tg]); }
      else if (t.dataset.unhide) { await update(await api.override(t.dataset.unhide, { hidden: null })); openSettings(); }
      else if (t.id === 'sRescan') { closeModal(); rescan(); }
      else if (t.id === 'dcList') openDiscordList();
      else if (t.id === 'sgOpen') openKeyHelp(false);
      else if (t.id === 'bkSave') { const loc = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^nexo-/.test(k)) loc[k] = localStorage.getItem(k); } const f = await api.backupSave(loc); if (f) toast('Copia guardada'); }
      else if (t.id === 'bkLoad') confirm_('¿Restaurar una copia?', 'Vas a reemplazar tus favoritos, portadas, nombres y ajustes actuales por los de la copia.', 'Elegir copia', async () => {
        const r = await api.backupRestore(); if (!r) return;
        if (r.error) return toast('Ese archivo no es una copia de Nexo', I.info);
        const { local, ...rest } = r; for (const [k, v] of Object.entries(local || {})) if (/^nexo-/.test(k) && typeof v === 'string') localStorage.setItem(k, v);
        await update(rest); toast(Object.keys(local || {}).length ? 'Copia restaurada. Los ajustes del chat se aplican al reiniciar Nexo' : 'Copia restaurada');
      });
    };
    box.querySelector('#cardSize').oninput = e => document.documentElement.style.setProperty('--card', e.target.value + 'px');
    box.querySelector('#cardSize').onchange = e => setSetting({ cardSize: +e.target.value });
    box.querySelector('#accentPick').onchange = e => setSetting({ accent: e.target.value });
    api.xboxStatus().then(e => { const r = box.querySelector('#xboxRow'); if (!r || (!e.connected && !e.configured)) return; r.hidden = false; r.lastElementChild.outerHTML = e.connected ? `<div class="epic-acc"><span>${esc(e.name || 'Conectada')}</span><button class="btn btn-plain" id="xboxOut">Desconectar</button></div>` : '<button class="btn btn-plain" id="xboxConnect">Conectar</button>'; });
    renderHotkeys(box);
    api.discordStatus().then(d => { const r = box.querySelector('#discordRow'); if (r && d.configured) { r.hidden = false; box.querySelector('#discordGames').hidden = false; } });
    api.steamSession().then(x => {
      const el = box.querySelector('#steamSesTxt'); if (!el) return;
      el.outerHTML = x.connected ? '<div class="epic-acc"><span>Conectada</span><button class="btn btn-plain" id="steamOut">Cerrar sesión</button></div>' : '<button class="btn btn-plain" id="steamIn">Conectar</button>';
      const b = box.querySelector('#steamIn'); if (b) b.onclick = async () => { const r = await api.steamConnect(); if (r.ok) { toast('Steam conectado'); closeModal(); openSettings(); } };
    });
    api.epicStatus().then(e => { const r = box.querySelector('#epicRow'); if (r) r.lastElementChild.outerHTML = e.connected ? `<div class="epic-acc"><span>${esc(e.name || 'Conectada')}</span><button class="btn btn-plain" id="epicOut">Desconectar</button></div>` : '<button class="btn btn-plain" id="epicConnect">Conectar</button>'; });
    box.querySelector('#iibb').onchange = e => setSetting({ iibb: Math.max(0, Math.min(10, Number(e.target.value) || 0)) }).then(() => { if (shop.data) renderStore(); });
  }, true);
}

/* ---------- Atajos de teclado editables ---------- */
const HK_INFO = [['show', 'Mostrar u ocultar Nexo', 'Trae Nexo al frente o lo esconde.'], ['overlay', 'Barra de rendimiento', 'Prende o apaga la barra arriba del juego.'], ['panel', 'Panel mientras jugás', 'Abre el panel rápido encima del juego.'], ['clip', 'Guardar repetición', 'Guarda los últimos segundos de tu pantalla (hay que prender la repetición instantánea).']];
const HK_NAMES = { Control: 'Ctrl', Alt: 'Alt', Shift: 'Shift', Super: 'Win', Up: '↑', Down: '↓', Left: '←', Right: '→', Plus: '+', Minus: '-', Space: 'Espacio', Backspace: 'Borrar', Delete: 'Supr', PageUp: 'RePág', PageDown: 'AvPág', Insert: 'Insert', Home: 'Inicio', End: 'Fin', Tab: 'Tab' };
const hkKbd = acc => acc ? acc.split('+').map(k => `<kbd>${esc(HK_NAMES[k] || k)}</kbd>`).join('') : '<span class="hk-off">Sin atajo</span>';
function hkFromEvent(e) {
  const c = e.code; let k = null;
  if (/^Key[A-Z]$/.test(c)) k = c.slice(3); else if (/^Digit\d$/.test(c)) k = c.slice(5); else if (/^Numpad\d$/.test(c)) k = c.slice(6);
  else if (/^F([1-9]|1\d|2[0-4])$/.test(c)) k = c;
  else k = { Space: 'Space', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Minus: 'Minus', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`' }[c] || null;
  const mods = [e.ctrlKey && 'Control', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(Boolean);
  return { k, mods };
}
async function renderHotkeys(box, msg) {
  const el = box.querySelector('#hkList'); if (!el) return;
  const { keys, defaults } = await api.hotkeysGet();
  el.innerHTML = HK_INFO.map(([k, n, d]) => `<div class="hk-row" data-hkrow="${k}"><div><b>${n}</b><small>${d}</small></div>
    <button class="hk-keys" data-hk="${k}" title="Cambiar">${hkKbd(keys[k])}</button>
    <button class="hk-reset" data-hkreset="${k}" title="Volver al de fábrica (${esc((defaults[k] || '').replace(/Control/g, 'Ctrl'))})" ${keys[k] === defaults[k] ? 'hidden' : ''}>${I.undo}</button></div>`).join('') + (msg ? `<p class="hk-msg">${msg}</p>` : '');
  el.onclick = async e => {
    const r = e.target.closest('[data-hkreset]');
    if (r) { e.stopPropagation(); await api.hotkeysSet({ [r.dataset.hkreset]: null }); return renderHotkeys(box); }
    const b = e.target.closest('[data-hk]'); if (!b) return; e.stopPropagation();
    const id = b.dataset.hk; if (el.querySelector('.hk-keys.rec')) return;
    b.classList.add('rec'); b.innerHTML = '<span class="hk-wait">Apretá las teclas… <small>Esc cancela · Borrar lo quita</small></span>';
    await api.hotkeysPause();
    const done = async (val, note) => {
      removeEventListener('keydown', onKey, true); removeEventListener('mousedown', onOut, true);
      if (val === undefined) { await api.hotkeysResume(); return renderHotkeys(box, note); }
      const res = await api.hotkeysSet({ [id]: val });
      const st_ = res.res && res.res[id];
      renderHotkeys(box, st_ === 'busy' || st_ === 'bad' ? 'Esa combinación ya la usa otro programa o Windows. Probá con otra.' : note);
    };
    const onOut = ev => { if (!ev.target.closest('[data-hk="' + id + '"]')) done(undefined); };
    const onKey = ev => {
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (ev.key === 'Escape') return done(undefined);
      if ((ev.key === 'Backspace' || ev.key === 'Delete') && !ev.ctrlKey && !ev.altKey && !ev.shiftKey && !ev.metaKey) return done('');
      const { k, mods } = hkFromEvent(ev);
      if (!k) { b.innerHTML = mods.length ? hkKbd(mods.join('+')) + '<span class="hk-wait">+ …</span>' : b.innerHTML; return; }
      if (!mods.length) { b.innerHTML = '<span class="hk-wait">Sumale Ctrl, Alt o Shift</span>'; return; }
      const acc = [...mods, k].join('+');
      done(acc);
    };
    addEventListener('keydown', onKey, true); addEventListener('mousedown', onOut, true);
  };
}

/* ---------- Actualizaciones de Nexo ---------- */
let upd = {};
function updateText(u) {
  return { checking: 'Buscando actualizaciones…', downloading: `Descargando la versión ${u.version || ''}…`, ready: `La versión ${u.version} está lista`,
    latest: 'Tenés la última versión', error: 'No se pudo buscar actualizaciones' }[u.status] || '';
}
function renderUpdate() {
  const c = $('#update');
  if (upd.status === 'downloading') { c.hidden = false; c.innerHTML = `<b>Nexo ${esc(upd.version || '')}</b><span>Descargando en segundo plano…</span><div class="bar"><i style="width:${upd.percent || 0}%"></i></div>`; }
  else if (upd.status === 'ready') { c.hidden = false; c.innerHTML = `<b>Nexo ${esc(upd.version)} está lista</b><span>Reiniciá para usarla. Si no, se instala sola al cerrar.</span><button class="btn btn-primary" data-action="install-update">Reiniciar y actualizar</button>`; }
  else c.hidden = true;
  const line = document.querySelector('#verStatus'); if (line) line.textContent = updateText(upd);
}
api.onUpdate(u => { const was = upd.status; upd = { ...upd, ...u }; renderUpdate(); if (u.status === 'ready' && was !== 'ready') toast(`Nueva versión de Nexo lista (${u.version})`, I.download); });

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  if (!t.closest('#menu')) closeMenu();
  const w = t.closest('[data-win]'); if (w) return api.win(w.dataset.win);
  if (t.closest('[data-close]') || t.id === 'modal') return closeModal();
  if (t.closest('[data-action="install-update"]')) return api.installUpdate();
  if (t.closest('#checkUpd')) { upd.status = 'checking'; renderUpdate(); return api.checkUpdate(); }
  const wsh = t.closest('[data-wish]'); if (wsh) { e.stopPropagation(); return toggleWish(wsh.dataset.wish); }
  const tr = t.closest('.top-row[data-open]'); if (tr) { setTab('lib'); return openDetail(tr.dataset.open, document.querySelector(`.item[data-id="${CSS.escape(tr.dataset.open)}"]`)); }
  const gf = t.closest('[data-gfolder]'); if (gf) return api.openFolder(gf.dataset.gfolder);
  const un = t.closest('[data-uninst]'); if (un) return askUninstall(un.dataset.uninst);
  if (t.closest('#sizesRefresh')) { pc.sizes = null; return loadSizes(true); }
  const tb = t.closest('[data-tab]'); if (tb) return setTab(tb.dataset.tab);
  const ins = t.closest('[data-install]'); if (ins) { api.steamOpen('install', ins.dataset.install); return toast('Steam va a abrir la ventana de instalación', I.download); }
  const ei = t.closest('[data-einstall]'); if (ei) { api.epicInstall(ei.dataset.einstall); return toast('Epic Games va a abrir la instalación', I.download); }
  const ui = t.closest('[data-uinstall]'); if (ui) { api.ubiOpen('install', ui.dataset.uinstall); return toast('Ubisoft Connect va a abrir la instalación', I.download); }
  if (t.closest('#ubiOpen')) { api.ubiOpen('open', '0'); own.ubi = null; toast('Cuando inicies sesión en Ubisoft Connect, volvé a esta pestaña'); return; }
  const xi = t.closest('[data-xinstall]'); if (xi) { api.xboxInstall(xi.dataset.xinstall, xi.dataset.pfn); return toast('Se abre el juego en la app de Xbox para instalarlo', I.download); }
  if (t.closest('#xboxConnect')) { if (!$('#modal').hidden) closeModal(); return xboxConnect(); }
  if (t.closest('#xboxOut')) return api.xboxLogout().then(() => { own.xbox = null; toast('Cuenta de Xbox desconectada'); closeModal(); if (st.tab === 'owned') loadOwned(true); });
  if (t.closest('#epicConnect')) { if (!$('#modal').hidden) closeModal(); return epicConnect(); }
  if (t.closest('#ownRetry')) { own.epic = null; own.xbox = null; return loadOwned(true); }
  if (t.closest('#epicOut')) return api.epicLogout().then(() => { own.epic = null; toast('Cuenta de Epic desconectada'); closeModal(); if (st.tab === 'owned') loadOwned(true); });
  const so = t.closest('[data-sopen]'); if (so) { api.steamOpen('store', so.dataset.sopen); return toast('Abriendo en la tienda de Steam', I.ext); }
  const sec = t.closest('[data-ssec]'); if (sec) { shop.sec = sec.dataset.ssec; return renderStore(); }
  if (t.closest('#storeRefresh')) return loadStore(true);
  if (t.closest('#storeTaxes')) return openSettings('store');
  const p = t.closest('[data-play]'); if (p) { e.stopPropagation(); return play(p.dataset.play); }
  const f = t.closest('[data-fav]'); if (f) return toggleFav(f.dataset.fav);
  const mo = t.closest('[data-more]'); if (mo) { const r = mo.getBoundingClientRect(); return openMenu(mo.dataset.more, r.left, r.bottom + 8); }
  if (t.closest('[data-close-detail]')) return closeDetail();
  if (t.closest('[data-more-ach]')) return showAllAch();
  const ex = t.closest('[data-ext]'); if (ex) return api.openLink(ex.dataset.ext);
  const ae = t.closest('[data-artedit]'); if (ae) return openArtPicker(ae.dataset.artedit);
  const sh = t.closest('[data-shot]'); if (sh) { const lb = document.createElement('div'); lb.className = 'lightbox'; lb.innerHTML = `<img src="${esc(sh.src)}" alt="">`; lb.onclick = () => lb.remove(); document.body.append(lb); return; }
  const v = t.closest('[data-view]'); if (v) { st.view = v.dataset.view; renderFilters(); return renderGrid(); }
  const s = t.closest('[data-store]'); if (s) { st.store = s.dataset.store || null; renderFilters(); return renderGrid(); }
  if (t.closest('[data-action="add"]')) return addGame();
  const o = t.closest('[data-open]'); if (o) return openDetail(o.dataset.open, o);
  const c = t.closest('.item[data-id]'); if (c && !c.classList.contains('skeleton')) return openDetail(c.dataset.id, c);
});
document.addEventListener('contextmenu', e => {
  const c = e.target.closest('.item[data-id], [data-open]'); e.preventDefault();
  if (c) openMenu(c.dataset.id || c.dataset.open, e.clientX, e.clientY); else closeMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const lb = document.querySelector('.lightbox'); if (lb) return lb.remove();
    if (!$('#menu').hidden) return closeMenu();
    if (!$('#modal').hidden) return closeModal();
    if (st.detailId) return closeDetail();
    if (st.q) { $('#q').value = ''; st.q = ''; syncClear(); renderGrid(); }
  }
  if ((e.ctrlKey && e.key.toLowerCase() === 'f') || (e.key === '/' && document.activeElement.tagName !== 'INPUT')) { e.preventDefault(); if (st.detailId) closeDetail(); $('#q').focus(); }
  if (e.key === 'Enter' && document.activeElement.classList.contains('item')) openDetail(document.activeElement.dataset.id, document.activeElement);
});
// Cruz para borrar lo buscado: aparece solo cuando hay algo escrito
const syncClear = () => $('#q').closest('.search').classList.toggle('has-text', !!$('#q').value);
$('#qClear').addEventListener('click', () => {
  const q = $('#q');
  if (q.value) { q.value = ''; q.dispatchEvent(new Event('input')); }
  q.focus();
});
$('#q').addEventListener('input', syncClear);
$('#q').addEventListener('input', e => {
  if (st.tab === 'pc' || st.tab === 'activity' || st.tab === 'friends') { const v = e.target.value; setTab('lib'); $('#q').value = v; }
  if (st.tab === 'store') return searchStore(e.target.value);
  if (st.tab === 'owned') { own.q = e.target.value; return renderOwned(); }
  st.q = e.target.value;
  if (st.detailId) closeDetail();
  renderGrid();
  if (st.q) $('.vitrine').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
});
$('#sort').addEventListener('change', e => setSetting({ sort: e.target.value }).then(renderGrid));
$('#rescan').addEventListener('click', () => rescan(false));
$('#addGame').addEventListener('click', addGame);
$('#openSettings').addEventListener('click', () => openSettings());
$('#main').addEventListener('scroll', closeMenu, { passive: true });
window.addEventListener('blur', closeMenu);

/* ---------- Pestañas ---------- */
st.tab = 'lib';
// Textos cortos: la barra es angosta. La explicación completa va en el cartelito al pasar el mouse
const PLACEHOLDER = { lib: 'Buscar juegos', owned: 'Buscar juegos', store: 'Buscar juegos' };
const SEARCH_TIP = { lib: 'Buscar en tu biblioteca', owned: 'Buscar entre los juegos que no instalaste', store: 'Buscar en todas las tiendas: Steam, Xbox, Epic, EA, Ubisoft y más' };
function moveTabInk() {
  const tabs = $('#tabs'); if (!tabs) return;
  let ink = tabs.querySelector('.tab-ink');
  if (!ink) { ink = document.createElement('span'); ink.className = 'tab-ink'; tabs.prepend(ink); }
  const on = tabs.querySelector('[data-tab].on'); if (!on) return;
  ink.style.width = on.offsetWidth + 'px'; ink.style.transform = `translateX(${on.offsetLeft}px)`;
}
addEventListener('resize', () => moveTabInk());
requestAnimationFrame(() => { moveTabInk(); requestAnimationFrame(() => $('#tabs').classList.add('ink-ready')); });
document.fonts && document.fonts.ready.then(() => moveTabInk());

function setTab(tab) {
  if (st.detailId) closeDetail();
  st.tab = tab;
  document.body.classList.toggle('off-chat', tab !== 'chat'); requestAnimationFrame(syncTray); // lo abierto del chat (ajustes, llamada) se esconde fuera del chat y vuelve al regresar
  document.querySelectorAll('#tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  moveTabInk();
  for (const [k, v] of Object.entries({ lib: 'libView', owned: 'ownedView', store: 'storeView', activity: 'activityView', friends: 'friendsView', pc: 'pcView' })) {
    const el = $('#' + v); el.hidden = tab !== k;
    if (tab === k) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); clearTimeout(el._enterT); el._enterT = setTimeout(() => el.classList.remove('enter'), 1400); }
  }
  $('#q').placeholder = PLACEHOLDER[tab] || PLACEHOLDER.lib; $('#q').title = SEARCH_TIP[tab] || SEARCH_TIP.lib;
  $('#q').value = tab === 'owned' ? own.q : tab === 'store' ? shop.q : tab === 'lib' ? st.q : '';
  syncClear();
  $('#main').scrollTop = 0;
  if (tab === 'owned') loadOwned();
  if (tab === 'store') loadStore();
  if (tab === 'pc') loadPC();
  if (tab === 'activity') loadActivity();
  if (tab === 'friends' && window.__chat) window.__chat.renderFriendsPage();
}

/* ---------- Sin instalar ---------- */
const own = { list: null, epic: null, ubi: null, xbox: null, q: '', loading: false };
async function loadOwned(force) {
  if (own.loading || (own.list && own.epic && own.ubi && own.xbox && !force)) return renderOwned();
  own.loading = true; renderOwned();
  const [s, e, u, x] = await Promise.all([api.owned(), api.epicOwned(), api.ubiOwned(), api.xboxOwned()]);
  own.loading = false; own.list = s.games; own.status = s.status; own.epic = e; own.ubi = u; own.xbox = x;
  renderOwned();
}
async function epicConnect() {
  const r = await api.epicLogin();
  if (r.ok) { toast(`Cuenta de Epic conectada${r.name ? ': ' + r.name : ''}`, I.check); own.epic = null; loadOwned(true); }
  else if (!r.cancelled) toast('No se pudo conectar con Epic. Probá de nuevo.', I.info);
}
async function xboxConnect() {
  const r = await api.xboxLogin();
  if (r.ok) { toast(`Cuenta de Xbox conectada${r.name ? ': ' + r.name : ''}`, I.check); own.xbox = null; loadOwned(true); }
  else if (r.error === 'noxbox') toast('Tu cuenta de Microsoft no tiene perfil de Xbox todavía', I.info);
  else if (!r.cancelled) toast('No se pudo conectar con Xbox. Probá de nuevo.', I.info);
}
function ownedCard(g, i) {
  const btn = g.store === 'epic' ? `data-einstall="${esc(g.key)}"` : g.store === 'xbox' ? `data-xinstall="${esc(g.productId)}" data-pfn="${esc(g.pfn)}"` : g.store === 'ubisoft' ? `data-uinstall="${esc(g.uplayId)}"` : `data-install="${esc(g.appId)}"`;
  return `<div class="item owned" style="animation-delay:${Math.min(i, 30) * 24}ms">
    <div class="item-frame"><img class="loading" src="${esc(g.cover)}" alt="" draggable="false"></div>
    <div class="item-meta"><div class="plate-name">${esc(g.name)}</div><div class="plate-fact">${storeLogo(g.store || 'steam')}${!g.playtimeMin ? 'Nunca jugado' : g.playtimeMin < 6 ? 'Menos de 0,1 h jugada' : hours(g.playtimeMin) + ' h jugadas'}</div></div>
    <button class="btn btn-plain install-btn" ${btn}>${I.download}Instalar</button>
  </div>`;
}
function renderOwned() {
  const box = $('#ownedView');
  const q = own.q.trim().toLowerCase();
  const match = g => !q || g.name.toLowerCase().includes(q);
  const steam = (own.list || []).filter(match);
  const epic = own.epic && own.epic.status === 'ok' ? own.epic.games.filter(match) : [];
  const ubiList = own.ubi && own.ubi.status === 'ok' ? own.ubi.games.filter(match) : [];
  const xbList = own.xbox && own.xbox.status === 'ok' ? own.xbox.games.filter(match) : [];
  const total = own.loading ? null : steam.length + epic.length + ubiList.length + xbList.length;
  const skel = n => '<div class="grid">' + Array.from({ length: n }, () => '<div class="item skeleton"><div class="item-frame"></div></div>').join('') + '</div>';
  const section = (store, title, list, note) => `<div class="own-sec"><h3 class="own-title">${storeLogo(store)}${title}<span>${list.length}</span>${note || ''}</h3>
    ${list.length ? '<div class="grid">' + list.map(ownedCard).join('') + '</div>' : `<p class="pane-note">${q ? 'Ningún juego con ese nombre.' : 'Tenés todo instalado.'}</p>`}</div>`;
  let html = `<div class="pane-head"><div><h2>Sin instalar</h2><p>Juegos de tus cuentas que no están en esta PC. Tocá <b>Instalar</b> y la tienda lo descarga.</p></div>${total != null ? `<span class="count">${total} ${total === 1 ? 'juego' : 'juegos'}</span>` : ''}</div>`;
  if (own.loading && !own.list) { box.innerHTML = html + skel(12); return; }
  // Epic
  const e = own.epic;
  if (!e) html += `<div class="own-sec"><h3 class="own-title">${storeLogo('epic')}Epic Games</h3>${skel(7)}</div>`;
  else if (e.status === 'login') html += `<div class="connect">${storeLogo('epic')}<div><h3>Conectá tu cuenta de Epic Games</h3><p>Así aparecen acá los juegos de Epic que tenés y no instalaste. Iniciás sesión en la página oficial de Epic: Nexo no ve tu contraseña y guarda el acceso cifrado en tu PC.</p></div><button class="btn btn-primary" id="epicConnect">Conectar</button></div>`;
  else if (e.status === 'offline') html += `<div class="own-sec"><h3 class="own-title">${storeLogo('epic')}Epic Games</h3><div class="notice">${I.info}<div>Epic no respondió. <button class="link" id="ownRetry">Reintentar</button></div></div></div>`;
  else html += section('epic', 'Epic Games', epic, e.name ? `<em>${esc(e.name)}</em>` : '');
  // Xbox
  const x = own.xbox;
  if (!x) html += `<div class="own-sec"><h3 class="own-title">${storeLogo('xbox')}Xbox</h3>${skel(7)}</div>`;
  else if (x.status === 'login') html += `<div class="connect">${storeLogo('xbox')}<div><h3>Conectá tu cuenta de Xbox</h3><p>Así aparecen acá los juegos de PC que jugaste con tu cuenta de Xbox y no están instalados. Iniciás sesión en la página oficial de Microsoft: Nexo no ve tu contraseña.</p></div><button class="btn btn-primary" id="xboxConnect">Conectar</button></div>`;
  else if (x.status === 'noxbox') html += `<div class="own-sec"><h3 class="own-title">${storeLogo('xbox')}Xbox</h3><p class="pane-note">Tu cuenta de Microsoft todavía no tiene perfil de Xbox. Abrí la app de Xbox una vez para crearlo y volvé a conectar.</p></div>`;
  else if (x.status === 'offline') html += `<div class="own-sec"><h3 class="own-title">${storeLogo('xbox')}Xbox</h3><div class="notice">${I.info}<div>Xbox no respondió. <button class="link" id="ownRetry">Reintentar</button></div></div></div>`;
  else if (x.status === 'ok') html += section('xbox', 'Xbox', xbList, x.name ? `<em>${esc(x.name)}</em>` : '');
  // Ubisoft
  const u = own.ubi;
  if (!u) html += `<div class="own-sec"><h3 class="own-title">${storeLogo('ubisoft')}Ubisoft Connect</h3>${skel(7)}</div>`;
  else if (u.status === 'nologin') html += `<div class="connect">${storeLogo('ubisoft')}<div><h3>Abrí Ubisoft Connect una vez</h3><p>Nexo lee la lista de juegos de tu cuenta que guarda la app de Ubisoft en tu PC. Abrila, iniciá sesión y volvé acá: no hace falta darle tu contraseña a Nexo.</p></div><button class="btn btn-primary" id="ubiOpen">Abrir Ubisoft Connect</button></div>`;
  else if (u.status === 'nocache') html += `<div class="own-sec"><h3 class="own-title">${storeLogo('ubisoft')}Ubisoft Connect<em>Conectado</em></h3><p class="pane-note">Tu cuenta de Ubisoft está conectada, pero Ubisoft Connect no guardó ningún juego de tu cuenta en esta PC. Eso pasa cuando la cuenta no tiene juegos de PC. Si tenés y no aparecen, abrí tu biblioteca en Ubisoft Connect y volvé acá. <button class="link" id="ubiOpen">Abrir Ubisoft Connect</button></p></div>`;
  else if (u.status === 'ok' && (u.games.length || !q)) html += section('ubisoft', 'Ubisoft Connect', ubiList);
  // Steam
  html += own.status === 'nosteam' ? `<div class="own-sec"><h3 class="own-title">${storeLogo('steam')}Steam</h3><p class="pane-note">No encontramos Steam en esta PC. Iniciá sesión en Steam y volvé a esta pestaña.</p></div>` : section('steam', 'Steam', steam);
  box.innerHTML = html;
  const all = [...epic, ...xbList, ...ubiList, ...steam];
  box.querySelectorAll('.item.owned .item-frame img').forEach((img, k) => {
    const g = all[k];
    img.addEventListener('load', () => img.classList.remove('loading'));
    if (img.complete && img.naturalWidth) img.classList.remove('loading');
    img.addEventListener('error', () => {
      if (!img.dataset.alt && g.coverAlt && g.coverAlt !== g.cover) { img.dataset.alt = 1; img.classList.add('wide'); img.src = g.coverAlt; }
      else { img.insertAdjacentHTML('afterend', `<div class="fallback"><div class="initial">${esc(g.name[0] || '?')}</div></div>`); img.remove(); }
    });
  });
}

/* ---------- Tienda ---------- */
const shop = { data: null, sec: 'specials', q: '', results: null, searching: false, loading: false };
const ars = n => '$ ' + Math.round(n).toLocaleString('es-AR');
const usdToArs = usd => usd * shop.data.rate.rate * (1 + (Number(st.settings.iibb) || 0) / 100);
async function loadStore(force, quiet) {
  if ((shop.data && !force) || shop.loading) return renderStore();
  shop.loading = true; if (!shop.data) renderStore();
  shop.data = await api.store(!!force);
  loadWish();
  shop.loading = false;
  renderStore();
  if (force && !quiet) toast('Precios actualizados');
}
let searchT = null;
function searchStore(q) {
  shop.q = q; clearTimeout(searchT);
  if (!q.trim()) { shop.results = null; return renderStore(); }
  searchT = setTimeout(async () => {
    shop.searching = true; renderStore();
    const r = await api.storeSearch(q);
    if (shop.q !== q) return;
    shop.searching = false; shop.results = r; renderStore();
  }, 350);
}
function priceHTML(x) {
  if (x.kind === 'epic') return `<div class="price"><b class="free">${x.free ? 'Gratis' : 'Próximamente gratis'}</b></div>`;
  if (!x.final && !x.nofree) return '<div class="price"><b class="free">Gratis</b></div>';
  if (!x.final) return '<div class="price"><span class="muted">Sin precio todavía</span></div>';
  if (x.currency !== 'USD' || !shop.data.rate) return `<div class="price"><b>${esc(x.currency)} ${x.final.toFixed(2)}</b></div>`;
  return `<div class="price">${x.discount ? `<s>${ars(usdToArs(x.initial))}</s>` : ''}<b>${ars(usdToArs(x.final))}</b></div>`;
}
function untilTxt(ts, word) {
  if (!ts) return '';
  const d = Math.ceil((ts - Date.now()) / 864e5);
  if (d <= 0) return '';
  return d === 1 ? `${word} mañana` : d < 8 ? `${word} en ${d} días` : `${word} el ${new Date(ts).toLocaleDateString('es', { day: 'numeric', month: 'short' })}`;
}
function sitemHTML(x, i) {
  const open = x.kind === 'epic' ? `data-ext="${esc(x.url)}"` : `data-sopen="${esc(x.id)}"`;
  const sub = x.kind === 'epic' ? (x.free ? untilTxt(x.until, 'Termina') : untilTxt(x.from, 'Empieza'))
    : [x.final && x.currency === 'USD' ? 'US$ ' + x.final.toFixed(2).replace('.', ',') : '', x.discount ? untilTxt(x.until, 'Termina') : ''].filter(Boolean).join(' · ');
  return `<button class="sitem" ${open} style="animation-delay:${Math.min(i, 24) * 22}ms">
    <div class="sitem-img"><img src="${esc(x.img)}" data-img2="${esc(x.img2 || '')}" alt="" loading="lazy">${x.discount ? `<span class="off">-${x.discount}%</span>` : ''}${x.kind === 'epic' ? `<span class="src">${storeLogo('epic')}</span>` : `<span class="wish ${shop.wished.has(x.id) ? 'on' : ''}" data-wish="${esc(x.id)}" role="button" title="Avisarme cuando baje de precio">${I.heart}</span>`}</div>
    <div class="sitem-body"><div class="sitem-name">${esc(x.name)}</div>${priceHTML(x)}${sub ? `<div class="sitem-sub">${esc(sub)}</div>` : ''}</div>
  </button>`;
}
function renderStore() {
  const box = $('#storeView');
  if (!shop.data) { box.innerHTML = '<div class="pane-head"><div><h2>Tienda</h2><p>Cargando precios…</p></div></div><div class="sgrid">' + Array.from({ length: 8 }, () => '<div class="sitem skeleton"><div class="sitem-img"></div></div>').join('') + '</div>'; return; }
  const d = shop.data, r = d.rate, iibb = Number(st.settings.iibb) || 0;
  const taxLine = r ? `Precios finales en pesos, con IVA ${r.iva || 21}%${iibb ? ` e Ingresos Brutos ${String(iibb).replace('.', ',')}%` : ''}. Dólar ${ars(r.rate)} (ya con IVA) según ${esc(r.source)}, actualizado ${ago(r.updated).toLowerCase()}.` : 'No se pudo obtener la cotización del dólar: los precios se muestran en dólares.';
  const secs = [['specials', 'Ofertas', d.specials], ['top', 'Más vendidos', d.top], ['news', 'Novedades', d.news], ['epic', 'Gratis en Epic', d.epic], ['wish', 'Deseados', shop.wish || []]];
  for (const l of [d.specials, d.top, d.news, shop.wish || [], (shop.results && shop.results.items) || []]) for (const x of l) if (x.kind === 'steam') shop.byId.set(x.id, x);
  const searching = !!shop.q.trim();
  const items = searching ? (shop.results ? shop.results.items : []) : (secs.find(x => x[0] === shop.sec) || secs[0])[2];
  box.innerHTML = `<div class="pane-head"><div><h2>Tienda</h2><p>${taxLine} <button class="link" id="storeTaxes">Configurar provincia</button></p></div>
      <button class="btn btn-plain" id="storeRefresh" title="Volver a cargar precios">${I.undo}Actualizar</button></div>
    ${searching ? `<h3 class="pane-sub">Resultados para “${esc(shop.q.trim())}”</h3>` : `<div class="seg store-seg">${secs.map(([k, n, l]) => `<button class="${shop.sec === k ? 'on' : ''}" data-ssec="${k}">${n}<span class="n">${l.length}</span></button>`).join('')}</div>`}
    ${shop.searching ? '<p class="pane-note">Buscando…</p>' : (!d.ok && !searching && shop.sec !== 'epic') ? `<div class="notice">${I.info}<div>No se pudo conectar con la tienda de Steam. Probá de nuevo en un rato.</div></div>` : ''}
    <div class="sgrid">${items.map(sitemHTML).join('')}</div>
    ${!searching && shop.sec === 'wish' && !items.length ? `<div class="empty">${I.heart}<h3>Todavía no tenés deseados</h3><p>Tocá el corazón de cualquier juego y Nexo te avisa cuando baje de precio.</p></div>` : ''}
    ${!shop.searching && !items.length && shop.sec !== 'wish' && (searching || d.ok) ? `<div class="empty">${I.ghost}<h3>${searching ? 'Sin resultados' : 'Nada por ahora'}</h3><p>${searching ? 'Probá con otro nombre.' : 'Volvé a mirar más tarde.'}</p></div>` : ''}`;
  box.querySelectorAll('.sitem-img img').forEach(img => img.addEventListener('error', () => { if (img.dataset.img2) { img.src = img.dataset.img2; img.dataset.img2 = ''; } else img.remove(); }));
}
setInterval(() => { if (st.tab === 'store') loadStore(true, true).catch(() => {}); }, 15 * 60e3);

/* ---------- Lista de deseos ---------- */
I.heart = '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>';
I.cpu = '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/></svg>';
shop.wish = null; shop.wished = new Set(); shop.byId = new Map();
async function loadWish() {
  shop.wish = await api.wishlist();
  shop.wished = new Set(shop.wish.map(w => w.id));
  if (st.tab === 'store') renderStore();
}
async function toggleWish(id) {
  const x = shop.byId.get(id) || (shop.wish || []).find(w => w.id === id);
  if (!x) return;
  const on = await api.wishToggle({ id, name: x.name, img: x.img, final: x.final, discount: x.discount });
  on ? shop.wished.add(id) : shop.wished.delete(id);
  toast(on ? `${x.name} está en tus deseados: te avisamos si baja de precio` : `Sacaste ${x.name} de tus deseados`, I.heart);
  document.querySelectorAll(`[data-wish="${CSS.escape(id)}"]`).forEach(b => b.classList.toggle('on', on));
  loadWish();
}

/* ---------- Mi PC ---------- */
const pc = { st: null, live: null, hist: { cpu: [], gpu: [] }, timer: null, sizes: null };
const gb = b => (b / 2 ** 30);
const fmtGB = b => { const g = gb(b); return g >= 1000 ? (g / 1024).toFixed(2).replace('.', ',') + ' TB' : g >= 100 ? Math.round(g) + ' GB' : g.toFixed(1).replace('.', ',') + ' GB'; };
const pctCls = p => p >= 90 ? 'hot' : p >= 70 ? 'warm' : '';
function spark(arr) {
  if (arr.length < 2) return '';
  const w = 200, h = 44, n = 60;
  const pts = arr.slice(-n).map((v, i, a) => `${(i / (n - 1)) * w + (n - a.length) / (n - 1) * w},${h - (v / 100) * (h - 4) - 2}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}"/></svg>`;
}
const bar = (p, extra = '') => `<div class="meter ${pctCls(p)} ${extra}"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
async function loadPC() {
  if (!pc.st) { $('#pcView').innerHTML = '<div class="pane-head"><div><h2>Mi PC</h2><p>Leyendo tu hardware…</p></div></div>'; pc.st = await api.pcStatic(); }
  clearInterval(pc.timer);
  const step = async () => {
    if (st.tab !== 'pc') return clearInterval(pc.timer);
    pc.live = await api.pcLive();
    if (pc.live.cpu.total != null) pc.hist.cpu.push(pc.live.cpu.total);
    if (pc.live.gpu && pc.live.gpu.util != null) pc.hist.gpu.push(pc.live.gpu.util);
    for (const k of ['cpu', 'gpu']) if (pc.hist[k].length > 60) pc.hist[k].shift();
    renderPC();
  };
  await step();
  pc.timer = setInterval(step, 2000);
  loadSizes();
}
async function loadSizes(force) {
  const r = await api.gameSizes(force);
  pc.sizes = r;
  if (st.tab === 'pc') renderPC();
  if (r.busy) setTimeout(() => st.tab === 'pc' && loadSizes(), 3000);
}
// Mi PC se redibuja cada 2 s: los números cuentan y las barras se deslizan desde el valor anterior
function snapLive(box) {
  return { nums: [...box.querySelectorAll('.hw-big b, .meter-num')].map(b => parseFloat((b.textContent || '').replace(',', '.'))),
    w: [...box.querySelectorAll('.meter i')].map(i => i.style.width), h: [...box.querySelectorAll('.cores i')].map(i => i.style.height) };
}
function tweenLive(box, prev) {
  if (!prev || reduced()) return;
  box.querySelectorAll('.meter i').forEach((i, n) => { const to = i.style.width; if (prev.w[n] == null || prev.w[n] === to) return; i.style.transition = 'none'; i.style.width = prev.w[n]; i.offsetWidth; i.style.transition = ''; i.style.width = to; });
  box.querySelectorAll('.cores i').forEach((i, n) => { const to = i.style.height; if (prev.h[n] == null || prev.h[n] === to) return; i.style.transition = 'none'; i.style.height = prev.h[n]; i.offsetHeight; i.style.transition = ''; i.style.height = to; });
  box.querySelectorAll('.hw-big b').forEach((b, n) => {
    const txt = b.textContent, to = parseFloat(txt.replace(',', '.')), from = prev.nums[n];
    if (!isFinite(to) || !isFinite(from) || from === to) return;
    const dec = (txt.split(/[.,]/)[1] || '').length, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3);
      b.textContent = (from + (to - from) * e).toFixed(dec).replace('.', ','); if (k < 1) requestAnimationFrame(step); else b.textContent = txt; };
    requestAnimationFrame(step);
  });
}
function renderPC() {
  const s = pc.st, l = pc.live; if (!s || !l) return;
  const box = $('#pcView');
  const keepScroll = $('#main').scrollTop;
  const ramUsed = l.ram.total - l.ram.free, ramPct = Math.round(ramUsed / l.ram.total * 100);
  const mods = s.ram.modules;
  const ramDesc = mods.length ? `${mods.length} × ${mods[0].gb} GB${mods[0].mhz ? ` · ${mods[0].mhz} MHz` : ''}${mods[0].brand ? ` · ${esc(mods[0].brand)}` : ''}` : '';
  const g = l.gpu;
  const otherGpus = s.gpus.filter(x => !g || x.name !== g.name);
  const up = Math.floor(l.uptime / 3600), upM = Math.floor(l.uptime % 3600 / 60);
  const cores = l.cpu.cores.map(c => `<i style="height:${Math.max(4, c)}%" class="${pctCls(c)}"></i>`).join('');
  const playing = l.playing.map(id => st.games.find(x => x.id === id)).filter(Boolean);
  const gpuCard = g ? `<div class="hw">
      <div class="hw-head"><span class="hw-kind">Placa de video</span><span class="hw-temp ${g.temp >= 83 ? 'hot' : g.temp >= 75 ? 'warm' : ''}">${g.temp != null ? g.temp + ' °C' : ''}</span></div>
      <div class="hw-name">${esc(g.name)}</div>
      <div class="hw-big"><b>${g.util ?? '–'}</b><span>% de uso</span></div>
      ${spark(pc.hist.gpu)}
      <div class="hw-rows">
        <div><span>Memoria de video</span><b>${(g.memUsed / 1024).toFixed(1).replace('.', ',')} / ${Math.round(g.memTotal / 1024)} GB</b></div>${bar(g.memUsed / g.memTotal * 100)}
        ${g.power != null ? `<div><span>Consumo</span><b>${Math.round(g.power)} W${g.powerLimit ? ` de ${Math.round(g.powerLimit)} W` : ''}</b></div>` : ''}
        ${g.fan != null ? `<div><span>Ventilador</span><b>${g.fan ? g.fan + ' %' : 'Apagado (está fría)'}</b></div>` : ''}
        ${g.clock != null ? `<div><span>Frecuencia</span><b>${g.clock.toLocaleString('es')} MHz</b></div>` : ''}
      </div>
    </div>` : `<div class="hw"><div class="hw-head"><span class="hw-kind">Placa de video</span></div><div class="hw-name">${esc((s.gpus[0] || {}).name || 'Sin datos')}</div><p class="pane-note">Windows no informa el uso ni la temperatura de esta placa sin el programa del fabricante.</p></div>`;
  const disks = l.disks.filter(d => d.total > 0 && !/google drive|onedrive|dropbox/i.test(d.label)).map(d => {
    const used = d.total - d.free, p = Math.round(used / d.total * 100);
    return `<div class="disk">
      <div class="disk-top"><b>${esc(d.letter)}</b><span>${esc(d.label || (d.letter === 'C:' ? 'Windows' : 'Disco local'))}</span><em>${fmtGB(d.free)} libres de ${fmtGB(d.total)}</em></div>
      ${bar(p, 'thick')}<div class="disk-pct">${p}% usado</div></div>`;
  }).join('');
  const sz = pc.sizes ? Object.entries(pc.sizes.sizes).map(([id, b]) => ({ g: st.games.find(x => x.id === id), b })).filter(x => x.g && x.b > 0).sort((a, b) => b.b - a.b) : [];
  const max = sz.length ? sz[0].b : 1;
  const sizeList = sz.map(({ g, b }) => {
    const lp = recency(g);
    return `<div class="gsize">
      <div class="gs-name">${storeLogo(g.source)}<b>${esc(g.name)}</b><span>${lp ? 'Jugado ' + ago(lp).toLowerCase() : 'Sin datos de uso'}</span></div>
      <div class="gs-bar">${bar(b / max * 100, 'flat')}</div>
      <div class="gs-size">${fmtGB(b)}</div>
      <div class="gs-act"><button class="gs-btn" data-gfolder="${esc(g.id)}" title="Abrir carpeta">${I.folder}</button><button class="gs-btn" data-uninst="${esc(g.id)}" title="Desinstalar">${I.trash}</button></div>
    </div>`;
  }).join('');
  const prevLive = snapLive(box);
  box.innerHTML = `<div class="pane-head"><div><h2>Mi PC</h2><p>${esc(s.os)}${s.board ? ' · ' + esc(s.board) : ''} · encendida hace ${up ? up + ' h ' : ''}${upM} min</p></div>
      <button class="btn btn-plain ov-btn ${ovOn ? 'on' : ''}" data-ovtoggle title="También con Ctrl + Alt + O">${I.gauge}${ovOn ? 'Ocultar la barra sobre el juego' : 'Mostrar barra sobre el juego'}</button>
      ${playing.length ? `<span class="count live-dot">Jugando: ${playing.map(x => esc(x.name)).join(', ')}</span>` : ''}</div>
    <div class="hw-grid">
      <div class="hw">
        <div class="hw-head"><span class="hw-kind">Procesador</span><span class="hw-temp muted" title="Windows no informa la temperatura del procesador sin un programa con permisos de administrador">sin sensor</span></div>
        <div class="hw-name">${esc(s.cpu.name)}</div>
        <div class="hw-big"><b>${l.cpu.total ?? '–'}</b><span>% de uso</span></div>
        ${spark(pc.hist.cpu)}
        <div class="cores" title="Uso de cada uno de los ${l.cpu.cores.length} hilos">${cores}</div>
        <div class="hw-rows"><div><span>Núcleos / hilos</span><b>${s.cpu.cores} / ${s.cpu.threads}</b></div>${s.cpu.mhz ? `<div><span>Frecuencia base</span><b>${(s.cpu.mhz / 1000).toFixed(1).replace('.', ',')} GHz</b></div>` : ''}</div>
      </div>
      ${gpuCard}
      <div class="hw">
        <div class="hw-head"><span class="hw-kind">Memoria RAM</span></div>
        <div class="hw-name">${mods.length ? mods.reduce((a, m) => a + m.gb, 0) : Math.round(gb(l.ram.total))} GB${ramDesc ? ` <small>${ramDesc}</small>` : ''}</div>
        <div class="hw-big"><b>${(gb(ramUsed)).toFixed(1).replace('.', ',')}</b><span>GB en uso · ${ramPct}%</span></div>
        ${bar(ramPct, 'thick')}
        <div class="hw-rows"><div><span>Libre</span><b>${fmtGB(l.ram.free)}</b></div></div>
        ${otherGpus.length ? `<div class="hw-rows"><div><span>Otra gráfica</span><b>${esc(otherGpus.map(x => x.name).join(', '))}</b></div></div>` : ''}
      </div>
    </div>
    <h3 class="sec-title">Almacenamiento${s.drives.length ? `<span>${esc(s.drives.map(d => `${d.model} (${d.gb >= 1000 ? (d.gb / 1000).toLocaleString('es') + ' TB' : d.gb + ' GB'})`).join(' · '))}</span>` : ''}</h3>
    <div class="disks">${disks}</div>
    <h3 class="sec-title">Espacio por juego<span>${pc.sizes && pc.sizes.busy ? 'Midiendo carpetas…' : sz.length ? `${sz.length} juegos · ${fmtGB(sz.reduce((a, x) => a + x.b, 0))} en total` : ''}</span><button class="link" id="sizesRefresh">Medir de nuevo</button></h3>
    <div class="gsizes">${sizeList || '<p class="pane-note">Midiendo cuánto ocupa cada juego…</p>'}</div>`;
  tweenLive(box, prevLive);
  $('#main').scrollTop = keepScroll;
}

/* ---------- Actividad ---------- */
let actRange = 'week';
async function loadActivity() {
  const box = $('#activityView');
  if (!box.innerHTML) box.innerHTML = '<div class="pane-head"><div><h2>Actividad</h2><p>Cargando…</p></div></div>';
  const [a, f] = await Promise.all([api.activity(), api.friends()]);
  if (st.tab !== 'activity') return;
  actLast = { a, f };
  const DAY = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const all = a.month || a.days; // 90 días
  const sum = d => Object.values(d.games).reduce((x, y) => x + y, 0);
  const totAll = all.map(sum);
  const range = actRange === 'month' ? all.slice(-30) : all.slice(-7);
  const totals = range.map(sum);
  const total = totals.reduce((x, y) => x + y, 0), maxD = Math.max(60, ...totals);
  const per = {};
  for (const d of range) for (const [id, m] of Object.entries(d.games)) per[id] = (per[id] || 0) + m;
  const top = Object.entries(per).map(([id, m]) => ({ g: st.games.find(x => x.id === id), m })).filter(x => x.g).sort((x, y) => y.m - x.m).slice(0, 6);
  const hm = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`;
  // Rachas: días seguidos con al menos 10 minutos de juego (hoy cuenta aunque todavía no jugaste)
  const played = totAll.map(m => m >= 10);
  let cur = 0; for (let i = played.length - 1; i >= 0; i--) { if (played[i]) cur++; else if (i === played.length - 1) continue; else break; }
  let best = 0, run = 0; for (const p of played) { run = p ? run + 1 : 0; best = Math.max(best, run); }
  const monthDays = played.slice(-30).filter(Boolean).length;
  const per30 = {}; for (const d of all.slice(-30)) for (const [id, m] of Object.entries(d.games)) per30[id] = (per30[id] || 0) + m;
  const goty = Object.entries(per30).map(([id, m]) => ({ g: st.games.find(x => x.id === id), m })).filter(x => x.g).sort((x, y) => y.m - x.m)[0];
  const bars = range.map((d, i) => {
    const dt = new Date(d.day + 'T12:00'), last = i === range.length - 1;
    const lbl = actRange === 'month' ? (last ? 'hoy' : (i % 5 === 4 ? String(dt.getDate()) : '')) : (last ? 'hoy' : DAY[dt.getDay()]);
    return `<div class="dbar" title="${dt.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}: ${hm(totals[i])}"><i style="height:${totals[i] / maxD * 100}%"></i><span>${lbl}</span></div>`;
  }).join('');
  // Mapa de los últimos 3 meses: una columna por semana
  const maxAll = Math.max(30, ...totAll);
  const firstDow = (new Date(all[0].day + 'T12:00').getDay() + 6) % 7; // lunes = 0
  const cells = Array(firstDow).fill('<i class="hm-pad"></i>').concat(all.map((d, i) => {
    const m = totAll[i], lvl = !m ? 0 : m < maxAll * .25 ? 1 : m < maxAll * .5 ? 2 : m < maxAll * .75 ? 3 : 4;
    return `<i class="hm l${lvl}" title="${new Date(d.day + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'short' })}: ${m ? hm(m) : 'sin jugar'}"></i>`;
  })).join('');
  // Horas por semana (de lunes a domingo) y cómo viene esta semana contra la anterior
  const wk = []; { let cur = null; for (let i = 0; i < all.length; i++) { const dt = new Date(all[i].day + 'T12:00'); if (!cur || dt.getDay() === 1) { cur = { start: dt, m: 0, n: 0, games: {} }; wk.push(cur); } cur.m += totAll[i]; cur.n++; if (totAll[i] >= 10) cur.days = (cur.days || 0) + 1; for (const [id, m] of Object.entries(all[i].games)) cur.games[id] = (cur.games[id] || 0) + m; } }
  // Solo las semanas desde que Nexo empezó a medir
  const sinceD = new Date(a.since || 0); sinceD.setHours(0, 0, 0, 0); const sinceMon = new Date(sinceD); sinceMon.setDate(sinceD.getDate() - (sinceD.getDay() + 6) % 7);
  const weeks = wk.filter(w => w.start >= sinceMon - 864e5 / 2).slice(-12);
  const thisW = wk[wk.length - 1], prevW = wk.length > 1 ? wk[wk.length - 2] : null;
  // Para comparar justo: los mismos días de la semana pasada
  const prevSame = prevW ? all.slice(Math.max(0, all.length - thisW.n - 7), all.length - 7).reduce((x, d) => x + sum(d), 0) : 0;
  const diff = prevW && prevW.start >= sinceMon - 864e5 / 2 && sinceD <= prevW.start ? thisW.m - prevSame : null;
  const maxW = Math.max(60, ...weeks.map(w => w.m));
  const wTop = Object.entries(thisW.games).map(([id, m]) => ({ g: st.games.find(x => x.id === id), m })).filter(x => x.g).sort((x, y) => y.m - x.m)[0];
  const avgW = weeks.length > 1 ? Math.round(weeks.slice(0, -1).reduce((x, w) => x + w.m, 0) / (weeks.length - 1)) : 0;
  const wLbl = d => d.toLocaleDateString('es', { day: 'numeric', month: 'short' }).replace('.', '');
  const weekHTML = `<div class="act-week">
      <div class="hw wk-sum"><div class="hw-head"><span class="hw-kind">Tu semana</span><span class="wk-range">desde el lunes ${wLbl(thisW.start)}</span></div>
        <div class="hw-big"><b>${thisW.m >= 60 ? hours(thisW.m) : thisW.m}</b><span>${thisW.m >= 60 ? 'horas' : 'minutos'} esta semana</span></div>
        <div class="wk-facts">
          ${diff === null ? '' : `<div class="wk-fact ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}"><b>${diff === 0 ? 'Igual' : (diff > 0 ? '↑ ' : '↓ ') + hm(Math.abs(diff))}</b><span>${diff === 0 ? 'que' : diff > 0 ? 'más que' : 'menos que'} a esta altura de la semana pasada</span></div>`}
          <div class="wk-fact"><b>${thisW.days || 0} de ${thisW.n}</b><span>días con al menos 10 minutos</span></div>
          ${wTop ? `<button class="wk-fact game" data-open="${esc(wTop.g.id)}">${wTop.g.cover ? `<img src="${esc(wTop.g.cover)}" alt="">` : ''}<span><b>${esc(wTop.g.name)}</b><span>lo que más jugaste · ${hm(wTop.m)}</span></span></button>` : ''}
        </div></div>
      <div class="hw wk-chart"><div class="hw-head"><span class="hw-kind">Horas por semana</span>${avgW ? `<span class="wk-range">promedio ${hm(avgW)}</span>` : ''}</div>
        <div class="wbars" style="--avg:${avgW / maxW * 100}%">${avgW ? '<i class="wavg"></i>' : ''}${weeks.map((w, i) => { const last = i === weeks.length - 1; return `<div class="wbar${last ? ' now' : ''}" title="Semana del ${wLbl(w.start)}: ${w.m ? hm(w.m) : 'sin jugar'}"><em>${w.m >= 60 ? Math.round(w.m / 60) + ' h' : w.m ? w.m + 'm' : ''}</em><i style="height:${w.m / maxW * 100}%"></i><span>${last ? 'esta' : wLbl(w.start)}</span></div>`; }).join('')}</div></div>
    </div>`;
  const playing = a.playing.map(id => st.games.find(x => x.id === id)).filter(Boolean);
  let fr = '';
  if (f.status === 'ok') {
    const row = x => `<div class="friend-cell"><button class="friend${x.game ? ' in-game' : ''}${x.state === 'offline' ? ' offline' : ''}" data-friend="${esc(JSON.stringify({ id: x.id, name: x.name, avatar: x.avatar, profile: x.profile }))}" title="Ver juegos en común"><img src="${esc(x.avatar)}" alt=""><div><b>${esc(x.name)}</b><span>${x.game ? 'Jugando ' + esc(x.game) : x.state === 'offline' ? 'Desconectado' : 'En línea'}</span></div></button><button class="f-inv" data-invite="${esc(JSON.stringify({ id: x.id, name: x.name, avatar: x.avatar, game: x.game }))}" title="Invitar a jugar">${I.chat}</button></div>`;
    fr = `<div class="friends">${[...f.inGame, ...f.online].map(row).join('') || '<p class="pane-note">Ninguno de tus amigos está conectado ahora.</p>'}</div>${(f.offlineList || []).length ? `<div class="off-friends${actOffOpen ? ' open' : ''}"><button class="off-toggle" data-offtoggle>${I.chevron || '›'}<span>${actOffOpen ? 'Ocultar' : 'Ver'} los ${f.offline} desconectados</span></button><div class="friends off-list"${actOffOpen ? '' : ' hidden'}>${f.offlineList.map(row).join('')}</div></div>` : ''}<p class="pane-note">Tocá un amigo para ver los juegos que tienen en común, o el globito para invitarlo a jugar · ${f.total} amigos en Steam</p>`;
  } else fr = `<p class="pane-note">${f.status === 'private' ? 'Tu lista de amigos de Steam es privada. Ponela pública en la privacidad de tu perfil para verla acá.' : f.status === 'nosteam' ? 'No encontramos tu cuenta de Steam en esta PC.' : 'Steam no respondió. Probá en un rato.'}</p>`;
  const tile = (v, u, l, extra = '') => `<div class="act-stat ${extra}"><div class="as-v"><b>${v}</b>${u ? `<small>${u}</small>` : ''}</div><div class="as-l">${l}</div></div>`;
  $('#activityView').innerHTML = `<div class="pane-head"><div><h2>Actividad</h2><p>Nexo mide el tiempo de todos tus juegos mientras está abierto, también los que no son de Steam. Cuenta desde el ${new Date(a.since).toLocaleDateString('es', { day: 'numeric', month: 'long' })}.</p></div>
      ${playing.length ? `<span class="count live-dot">Jugando: ${playing.map(x => esc(x.name)).join(', ')}</span>` : ''}</div>
    <div class="act-stats">
      ${tile(cur, cur === 1 ? 'día' : 'días', 'Racha actual', cur >= 3 ? 'fire' : '')}
      ${tile(best, best === 1 ? 'día' : 'días', 'Tu mejor racha')}
      ${tile(monthDays, 'de 30', 'Días que jugaste este mes')}
      ${goty ? `<button class="act-stat goty" data-open="${esc(goty.g.id)}" style="--art:url('${esc(goty.g.cover || '')}')"><div class="as-v"><b class="as-name">${esc(goty.g.name)}</b></div><div class="as-l">Tu juego del mes · ${hm(goty.m)}</div></button>` : tile('—', '', 'Tu juego del mes')}
    </div>
    <div class="act-grid">
      <div class="hw"><div class="hw-head"><span class="hw-kind">${actRange === 'month' ? 'Últimos 30 días' : 'Últimos 7 días'}</span><div class="seg mini"><button data-actrange="week" class="${actRange === 'week' ? 'on' : ''}">Semana</button><button data-actrange="month" class="${actRange === 'month' ? 'on' : ''}">Mes</button></div></div>
        <div class="hw-big"><b>${total >= 60 ? hours(total) : total}</b><span>${total >= 60 ? 'horas jugadas' : 'minutos jugados'}</span></div><div class="dbars ${actRange}">${bars}</div></div>
      <div class="hw"><div class="hw-head"><span class="hw-kind">Lo que más jugaste ${actRange === 'month' ? 'este mes' : 'esta semana'}</span></div>
        ${top.length ? `<div class="toplist">${top.map(({ g, m }) => `<button class="top-row" data-open="${esc(g.id)}"><span class="top-name">${storeLogo(g.source)}${esc(g.name)}</span>${bar(m / top[0].m * 100, 'flat')}<b>${hm(m)}</b></button>`).join('')}</div>` : '<p class="pane-note">Todavía no hay datos. Jugá algo con Nexo abierto y aparece acá.</p>'}</div>
    </div>
    ${weekHTML}
    <h3 class="sec-title">Últimos 3 meses<span>Cada cuadrado es un día: más color, más tiempo jugado</span></h3>
    <div class="heat"><div class="heat-days"><span>lun</span><span></span><span>mié</span><span></span><span>vie</span><span></span><span>dom</span></div><div class="heat-grid">${cells}</div></div>
    <h3 class="sec-title">Amigos de Steam${f.status === 'ok' ? `<button class="link" data-friendroul>${I.dice}Sortear un juego con amigos</button>` : ''}</h3>${fr}
    <h3 class="sec-title">Novedades de tus juegos<span>Parches y anuncios oficiales de los juegos de Steam que tenés instalados</span></h3><div id="actNews">${actNewsHTML()}</div>`;
  loadActNews();
}
let actLast = null;
let actOffOpen = false, actNews = null, actNewsAt = 0;
function actNewsHTML() {
  if (!actNews) return '<div class="news-list">' + '<div class="news skel-card"></div>'.repeat(3) + '</div>';
  return actNews.length ? `<div class="news-list wide">${actNews.map(n => newsCard(n, true)).join('')}</div>` : '<p class="pane-note">No hay novedades recientes de tus juegos.</p>';
}
async function loadActNews() {
  if (actNews && Date.now() - actNewsAt < 30 * 60e3) return;
  actNewsAt = Date.now();
  actNews = await api.news().catch(() => []);
  const el = $('#actNews'); if (el) el.innerHTML = actNewsHTML();
}
setInterval(() => { if (st.tab === 'activity') loadActivity(); }, 60e3);

/* ---------- Inicio ---------- */
(async () => {
  upd = await api.updateState(); renderUpdate();
  const s = await api.state();
  await update(s);
  if (s.scannedAt) { st.loaded = true; render(); rescan(true); }
  else rescan(true).then(() => toast(`¡Bienvenido! Encontramos ${visible().length} juegos`));
  setInterval(() => rescan(true), 10 * 60 * 1000);
})();
// Al volver a Nexo después de iniciar sesión en Ubisoft Connect, buscar de nuevo sus juegos
window.addEventListener('focus', async () => {
  if (st.tab !== 'owned' || !own.ubi || !['nologin', 'nocache'].includes(own.ubi.status)) return;
  const u = await api.ubiOwned();
  if (u.status !== own.ubi.status || u.games.length) { own.ubi = u; renderOwned(); }
});


/* ================= Nexo 1.6 ================= */
Object.assign(I, {
  dice: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
  folderPlus: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5h5"/></svg>',
  folderS: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.8c1.6.9 2.6 2.6 3 5.2"/></svg>',
  news: '<svg viewBox="0 0 24 24"><path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5M8 16h3"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  vid: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12H5z"/><path d="M14 4v5h5M8 13h8M8 17h5"/></svg>',
});
const STATUS = {
  playing: { n: 'Jugando', c: '#3aa0ff' },
  pend: { n: 'Pendiente', c: '#ffb02e' },
  done: { n: 'Terminado', c: '#3fd47a' },
  drop: { n: 'Abandonado', c: '#9a9597' },
};
const statusBadge = g => g.status && STATUS[g.status] ? `<span class="st-badge" style="--sc:${STATUS[g.status].c}">${STATUS[g.status].n}</span>` : '';
const starsTxt = n => n ? '★'.repeat(n) : '';

/* ---------- Colecciones y estados en la biblioteca ---------- */
function renderCols() {
  const box = $('#cols'); if (!box) return;
  const v = visible();
  const cols = st.settings.collections || [];
  const sCount = {}; v.forEach(g => { if (g.status) sCount[g.status] = (sCount[g.status] || 0) + 1; });
  const cCount = {}; v.forEach(g => (g.cols || []).forEach(c => cCount[c] = (cCount[c] || 0) + 1));
  const chip = (key, label, n, extra = '') => `<button class="chip ${st.col === key ? 'on' : ''}" data-col="${esc(key)}" ${extra}>${label}${n != null ? `<span class="n">${n}</span>` : ''}</button>`;
  box.innerHTML =
    Object.entries(STATUS).filter(([k]) => sCount[k]).map(([k, s]) => chip('s:' + k, `<i class="st-dot" style="--sc:${s.c}"></i>${s.n}`, sCount[k])).join('') +
    cols.map(c => chip('c:' + c, `${I.folderS}${esc(c)}`, cCount[c] || 0)).join('') +
    `<button class="chip chip-add" data-newcol>${I.folderPlus}Nueva colección</button>`;
}
function colFilter(list) {
  if (!st.col) return list;
  const [t, v] = [st.col.slice(0, 1), st.col.slice(2)];
  return t === 's' ? list.filter(g => g.status === v) : list.filter(g => (g.cols || []).includes(v));
}
async function newCollection(thenAddTo) {
  prompt_('Nueva colección', 'Ponele un nombre, por ejemplo "Con amigos" o "Para terminar".', '', async name => {
    name = name.trim().slice(0, 40); if (!name) return;
    const cols = [...new Set([...(st.settings.collections || []), name])];
    await setSetting({ collections: cols });
    if (thenAddTo) { const g = byId(thenAddTo); await update(await api.override(thenAddTo, { cols: [...new Set([...(g.cols || []), name])] })); toast(`Agregado a ${name}`); }
    else { renderCols(); toast(`Creaste la colección ${name}`); }
  });
}
function openColsModal(id) {
  const g = byId(id); if (!g) return;
  const cols = st.settings.collections || [];
  modal(`<h3>Colecciones</h3><p class="lead">¿En qué colecciones va <b>${esc(g.name)}</b>?</p>
    <div class="col-list">${cols.length ? cols.map(c => `<label class="col-opt"><input type="checkbox" value="${esc(c)}" ${(g.cols || []).includes(c) ? 'checked' : ''}><span class="col-box"></span>${esc(c)}<button class="col-del" data-delcol="${esc(c)}" title="Borrar la colección">${I.trash}</button></label>`).join('') : '<p class="pane-note">Todavía no tenés colecciones.</p>'}</div>
    <div class="actions"><button class="btn btn-plain" id="colNew">${I.folderPlus}Nueva colección</button><button class="btn btn-primary" data-close>Listo</button></div>`, box => {
    box.querySelectorAll('.col-opt input').forEach(inp => inp.onchange = async () => {
      const now = [...box.querySelectorAll('.col-opt input:checked')].map(x => x.value);
      await update(await api.override(id, { cols: now.length ? now : null }));
    });
    box.querySelector('#colNew').onclick = () => { closeModal(); newCollection(id); };
    box.querySelectorAll('[data-delcol]').forEach(b => b.onclick = e => {
      e.preventDefault(); const c = b.dataset.delcol;
      confirm_('Borrar colección', `Se borra "${c}". Los juegos no se tocan.`, 'Borrar', async () => {
        await setSetting({ collections: (st.settings.collections || []).filter(x => x !== c) });
        for (const x of st.games.filter(x => (x.cols || []).includes(c))) await api.override(x.id, { cols: x.cols.filter(y => y !== c) });
        if (st.col === 'c:' + c) st.col = null;
        await update(await api.state()); toast('Colección borrada');
      });
    });
  });
}

/* ---------- Tu ficha: estado, puntaje y notas ---------- */
function fichaHTML(g) {
  return `<div class="ficha" id="dFicha">
    <div class="ficha-col"><span class="ficha-l">Estado</span><div class="st-pick">${Object.entries(STATUS).map(([k, s]) => `<button class="${g.status === k ? 'on' : ''}" data-status="${k}" style="--sc:${s.c}">${s.n}</button>`).join('')}</div></div>
    <div class="ficha-col"><span class="ficha-l">Tu puntaje</span><div class="rate">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= (g.rating || 0) ? 'on' : ''}" data-rate="${n}" title="${n} de 5">${I.star}</button>`).join('')}</div></div>
    <div class="ficha-col grow"><span class="ficha-l">Tus notas</span><textarea id="dNotes" placeholder="Dónde quedaste, qué te faltó, con quién lo jugás…" maxlength="1000">${esc(g.notes || '')}</textarea></div>
    <div class="ficha-col"><span class="ficha-l">Colecciones</span><button class="btn btn-plain ficha-cols" data-cols="${esc(g.id)}">${I.folderS}${(g.cols || []).length ? esc(g.cols.join(', ')) : 'Agregar'}</button></div>
  </div>`;
}
function refreshFicha() { const g = st.detailId && byId(st.detailId), el = $('#dFicha'); if (g && el) { el.outerHTML = fichaHTML(g); wireNotes(); } }
let notesT = 0;
function wireNotes() {
  const ta = $('#dNotes'); if (!ta) return;
  ta.oninput = () => { clearTimeout(notesT); const id = st.detailId, v = ta.value; notesT = setTimeout(async () => { const s = await api.override(id, { notes: v || null }); st.games = s.games; }, 600); };
}

/* ---------- Novedades y capturas en la vista del juego ---------- */
const extraCache = new Map();
const newsCard = (n, withGame) => `<button class="news" data-ext="${esc(n.url)}">
  <div class="news-top">${withGame ? `<b>${esc(n.game)}</b>` : ''}<span>${esc(ago(n.date))}</span></div>
  <div class="news-t">${esc(n.title)}</div><div class="news-x">${esc(n.text)}</div></button>`;
function extrasHTML(id) {
  const x = extraCache.get(id);
  const news = !x ? '<div class="skel" style="width:90%"></div><div class="skel" style="width:70%"></div>'
    : x.news.length ? `<div class="news-list">${x.news.map(n => newsCard(n)).join('')}</div>` : '<p class="pane-note">No hay novedades de este juego.</p>';
  const caps = !x ? '<div class="skel" style="width:80%"></div>'
    : x.caps.length ? `<div class="caps">${x.caps.map((c, i) => c.video
      ? `<button class="cap vid" data-capopen="${esc(c.path)}" style="animation-delay:${i * 30}ms"><video src="${esc(c.url)}#t=1" muted preload="metadata"></video><span>${I.vid}</span></button>`
      : `<button class="cap" style="animation-delay:${i * 30}ms"><img src="${esc(c.url)}" data-shot alt="" loading="lazy"></button>`).join('')}</div>`
      : `<p class="pane-note">Todavía no sacaste capturas de este juego. Con F12 en Steam o Windows + Alt + Impr Pant (Game Bar) aparecen acá.</p>`;
  return `<div class="d-cols d-extra">
    <div class="d-sec"><h3>${I.news}Novedades</h3>${news}</div>
    <div class="d-sec"><h3>${I.camera}Tus capturas${x && x.caps.length ? `<button class="link" data-capfolder="${esc(id)}">Abrir carpeta</button>` : ''}</h3>${caps}</div>
  </div>`;
}
async function loadDetailExtras(id) {
  if (extraCache.has(id)) return;
  const [news, caps] = await Promise.all([api.news(id).catch(() => []), api.captures(id).catch(() => [])]);
  extraCache.set(id, { news, caps });
  if (st.detailId === id) { const el = document.querySelector('#detail .d-extra'); if (el) el.outerHTML = extrasHTML(id); }
}

/* ---------- Ruleta: ¿a qué juego? ---------- */
function openRoulette() {
  const pool = visible().filter(g => g.cover);
  if (pool.length < 2) return toast('Necesitás al menos dos juegos para la ruleta', I.info);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const N = 130, TARGET = 118;
  const strip = Array.from({ length: N }, (_, i) => i === TARGET ? pick : pool[Math.floor(Math.random() * pool.length)]);
  modal(`<h3>${I.dice}¿A qué juego?</h3><p class="lead">Nexo elige uno de tus juegos por vos.</p>
    <div class="roul"><div class="roul-strip" id="roulStrip">${strip.map(g => `<div class="roul-c"><img src="${esc(g.cover)}" alt=""></div>`).join('')}</div><i class="roul-mark"></i></div>
    <div class="roul-res" id="roulRes"></div>
    <div class="actions"><button class="btn btn-plain" id="roulAgain">${I.dice}Otra vez</button><button class="btn btn-plain" data-close>Cerrar</button><button class="btn btn-primary" id="roulPlay" disabled>${I.play}Jugar</button></div>`, box => {
    const s = box.querySelector('#roulStrip');
    box.querySelector('#roulAgain').onclick = () => openRoulette();
    box.querySelector('#roulPlay').onclick = () => { closeModal(); play(pick.id); };
    requestAnimationFrame(() => {
      const cell = s.children[TARGET], wrap = s.parentElement;
      const x = cell.offsetLeft + cell.offsetWidth / 2 - wrap.clientWidth / 2 + (Math.random() * 40 - 20);
      s.style.transition = reduced() ? 'none' : 'transform 7s cubic-bezier(.12,.45,.06,1)';
      if (!reduced()) { s.classList.add('spinning'); setTimeout(() => s.classList.remove('spinning'), 3800); }
      s.style.transform = `translateX(${-x}px)`;
      setTimeout(() => {
        s.style.transition = 'transform .5s var(--ease-spring)'; s.style.transform = `translateX(${-(cell.offsetLeft + cell.offsetWidth / 2 - wrap.clientWidth / 2)}px)`;
        cell.classList.add('win');
        box.querySelector('#roulRes').innerHTML = `<b>${esc(pick.name)}</b><span>${storeLogo(pick.source)}${esc(fact(pick))}</span>`;
        box.querySelector('#roulPlay').disabled = false;
      }, reduced() ? 50 : 7100);
    });
  });
}

/* ---------- Juegos en común con un amigo ---------- */
async function openCommon(friend) {
  modal(`<div class="cm-head"><img src="${esc(friend.avatar)}" alt=""><div><h3>Juegos en común con ${esc(friend.name)}</h3><p class="lead">Los juegos de Steam que tienen los dos.</p></div></div>
    <div id="cmBody"><div class="picker-msg">Buscando…</div></div>
    <div class="actions"><button class="btn btn-plain" data-ext="${esc(friend.profile)}">${I.users}Ver su perfil</button><button class="btn btn-primary" data-close>Cerrar</button></div>`);
  const r = await api.commonGames(friend.id);
  const body = $('#cmBody'); if (!body) return;
  if (r.status === 'login') {
    body.innerHTML = `<div class="notice">${I.info}<div>Para ver los juegos de tus amigos, Steam pide que inicies sesión <b>una sola vez</b> en Nexo (la contraseña la escribís vos en la página oficial de Steam).<br><button class="btn btn-primary" id="cmLogin" style="margin-top:12px">Conectar Steam</button></div></div>`;
    $('#cmLogin').onclick = async () => { const x = await api.steamConnect(); if (x.ok) { toast('Steam conectado'); openCommon(friend); } };
    return;
  }
  if (r.status === 'private') { body.innerHTML = `<div class="notice">${I.info}<div><b>${esc(friend.name)}</b> tiene su lista de juegos privada en Steam, así que no se puede comparar.</div></div>`; return; }
  if (r.status !== 'ok') { body.innerHTML = `<div class="notice">${I.info}<div>No se pudo conectar con Steam. Probá de nuevo en un rato.</div></div>`; return; }
  if (!r.common.length) { body.innerHTML = `<p class="pane-note">No tienen juegos en común (${esc(friend.name)} tiene ${r.theirTotal}).</p>`; return; }
  body.innerHTML = `<p class="pane-note">${r.common.length} en común · ${esc(friend.name)} tiene ${r.theirTotal} juegos</p><div class="picker cm-grid">${r.common.map((x, i) => `
    <div class="cm-item" style="animation-delay:${Math.min(i, 24) * 25}ms"><div class="cm-img"><img src="${esc(x.cover)}" data-alt="${esc(x.coverAlt)}" alt="" loading="lazy" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.dataset.alt;this.classList.add('wide')}">
      ${x.installed ? `<button class="cm-btn" data-play="${esc(x.id)}">${I.play}Jugar</button>` : `<button class="cm-btn alt" data-install="${esc(x.appId)}">${I.download}Instalar</button>`}</div>
      <b>${esc(x.name)}</b><small>${x.theirMin ? `Él/ella: ${hours(x.theirMin)} h` : 'Sin jugar todavía'}</small></div>`).join('')}</div>`;
}

/* ---------- Clics de todo lo nuevo ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const c = t.closest('[data-col]'); if (c) { st.col = st.col === c.dataset.col ? null : c.dataset.col; renderCols(); return renderGrid(); }
  if (t.closest('[data-newcol]')) return newCollection();
  const cs = t.closest('[data-cols]'); if (cs) return openColsModal(cs.dataset.cols);
  const s = t.closest('[data-status]'); if (s && st.detailId) { const g = byId(st.detailId); api.override(g.id, { status: g.status === s.dataset.status ? null : s.dataset.status }).then(x => update(x)).then(refreshFicha); return; }
  const r = t.closest('[data-rate]'); if (r && st.detailId) { const g = byId(st.detailId), n = +r.dataset.rate; api.override(g.id, { rating: g.rating === n ? null : n }).then(x => update(x)).then(refreshFicha); return; }
  if (t.closest('#roulette')) return openRoulette();
  const fr = t.closest('[data-friend]'); if (fr) return openCommon(JSON.parse(fr.dataset.friend));
  const cp = t.closest('[data-capopen]'); if (cp) return api.openCapture(cp.dataset.capopen);
  const cf = t.closest('[data-capfolder]'); if (cf) return api.capturesFolder(cf.dataset.capfolder);
  if (t.closest('#themeDark')) return setSetting({ theme: 'dark' }).then(() => document.querySelectorAll('[data-themebtn]').forEach(b => b.classList.toggle('on', b.id === 'themeDark')));
  if (t.closest('#themeLight')) return setSetting({ theme: 'light' }).then(() => document.querySelectorAll('[data-themebtn]').forEach(b => b.classList.toggle('on', b.id === 'themeLight')));
  if (t.closest('#bgPick')) return api.pickBg().then(s => { st.settings = s; applySettings(); toast('Fondo cambiado'); });
  if (t.closest('#bgClear')) return api.clearBg().then(s => { st.settings = s; applySettings(); toast('Fondo quitado'); });
  if (t.closest('#steamOut')) return api.steamLogout().then(() => toast('Sesión de Steam cerrada'));
});

/* ---------- Joystick (Xbox, PlayStation y otros) ---------- */
// Botones con la numeración estándar de los navegadores:
// 0 A/✕ · 1 B/○ · 2 X/□ · 3 Y/△ · 4 LB · 5 RB · 6 LT · 7 RT · 8 View/Share · 9 Menu/Options · 12-15 cruceta
const pad = { prev: {}, next: {}, held: {}, active: false, loop: false, memo: {} };
const PAD_REPEAT = { first: 320, start: 140, min: 60, accel: 0.82 };
const padOn = el => !!(el && el.classList);

// Qué parte de la pantalla manda ahora (lo que está más arriba)
function padRoot() {
  if (big.open) return null;
  if ($('#osk')) return $('#osk');
  if (document.querySelector('.lightbox')) return document.querySelector('.lightbox');
  if (!$('#modal').hidden) return $('#modalBox');
  if (!$('#menu').hidden) return $('#menu');
  if ($('#pfPop')) return $('#pfPop');
  if (st.detailId) return $('#detail');
  return document;
}
const PAD_SEL = '.item, button, [data-open], select, input:not([type="hidden"]):not([type="color"]), textarea, label.col-opt, img[data-shot], [tabindex="0"]';
function padFocusables(root = padRoot()) {
  if (!root) return [];
  return [...root.querySelectorAll(PAD_SEL)]
    .filter(el => {
      if (el.disabled || el.closest('[hidden], .win-ctrls')) return false;
      // Los botones de adentro de cada tarjeta se usan con X o A: la tarjeta es la única parada
      if (el.closest('.item') && !el.classList.contains('item')) return false;
      if (el.matches('input[type="checkbox"]') && el.closest('label')) return false;
      if (el.matches('img[data-shot]') && el.closest('button')) return false;
      // Un botón adentro de otro elemento enfocable (ej. borrar colección dentro de su fila) sí cuenta
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return false;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      // Lo que está apareciendo (animación de entrada) cuenta aunque todavía sea transparente
      return cs.opacity !== '0' || el.getAnimations().length > 0;
    });
}
// Navegación espacial: primero lo que está "en línea" con el elemento actual, después lo más cercano
function padMove(dx, dy) {
  if (big.open) { if (dx) bigGo(big.i + dx); return; }
  const lb = document.querySelector('.lightbox');
  if (lb && dx) return lightboxStep(dx);
  const list = padFocusables(); if (!list.length) return;
  const cur = list.includes(document.activeElement) ? document.activeElement : null;
  if (!cur) return padFocus(padStart(list));
  const a = cur.getBoundingClientRect();
  let best = null, bestScore = Infinity;
  for (const el of list) {
    if (el === cur || el.contains(cur) || cur.contains(el)) continue;
    const b = el.getBoundingClientRect();
    // Distancia de borde a borde en la dirección pedida
    const main = dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
    if (main < -Math.min(a.width, a.height) * 0.5) continue; // está para el otro lado
    const overlap = dx ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const centerOff = dx ? Math.abs((b.top + b.height / 2) - (a.top + a.height / 2)) : Math.abs((b.left + b.width / 2) - (a.left + a.width / 2));
    const inLine = overlap > 0;
    const score = Math.max(0, main) + (inLine ? centerOff * 0.3 : 4000 + centerOff * 2);
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) padFocus(best); else padBump(dx, dy);
}
// Si no hay a dónde ir, un pequeño rebote avisa que es el borde
function padBump(dx, dy) {
  const el = document.activeElement; if (!padOn(el) || reduced()) return;
  el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx * 6}px,${dy * 6}px)` }, { transform: 'translate(0,0)' }], { duration: 220, easing: 'ease-out' });
}
function padStart(list) {
  pad.placeholder = false;
  const remembered = pad.memo[padKey()];
  const viewNow = padRoot() === document && $('#' + (st.tab === 'lib' ? 'libView' : { owned: 'ownedView', store: 'storeView', activity: 'activityView', pc: 'pcView' }[st.tab]));
  if (remembered && list.includes(remembered) && (!viewNow || viewNow.contains(remembered))) return remembered;
  if ($('#osk')) return list.find(el => el.dataset.k === 'a') || list[0];
  if (document.querySelector('.lightbox')) return list[0];
  if (!$('#modal').hidden) { const body = list.filter(el => !el.closest('.actions')); return (body.length > 3 ? body[0] : list.find(el => el.matches('.btn-primary:not([disabled])'))) || list.find(el => !el.matches('[data-close]')) || list[0]; }
  if (!$('#menu').hidden || $('#pfPop')) return list[0];
  if (st.detailId) return list.find(el => el.matches('[data-play]')) || list[0];
  const view = st.tab === 'lib' ? $('#libView') : $('#' + { owned: 'ownedView', store: 'storeView', activity: 'activityView', pc: 'pcView' }[st.tab]);
  const inView = list.filter(el => view && view.contains(el));
  const visible = el => { const r = el.getBoundingClientRect(); return r.top >= 60 && r.bottom <= innerHeight; };
  if (st.tab === 'lib') return inView.find(el => el.matches('#grid .item') && visible(el)) || inView.find(el => el.matches('#featured [data-play]')) || inView[0] || list[0];
  // Si la pestaña todavía está cargando, se queda en su botón y entra apenas aparece el contenido
  if (!inView.length) { pad.placeholder = true; return document.querySelector('#tabs [data-tab="' + st.tab + '"]') || list[0]; }
  // En las otras pestañas: la primera tarjeta o fila importante a la vista, si no lo primero que se vea
  return inView.find(el => el.matches('.item, .sitem, .friend, .hw, .top-row, .gsize button, .news') && visible(el)) || inView.find(visible) || inView[0] || list[0];
}
const padKey = () => $('#osk') ? 'osk' : !$('#modal').hidden ? 'modal' : st.detailId ? 'detail' : 'tab:' + st.tab;
const PAD_ATTRS = ['data-id', 'data-open', 'data-play', 'data-tab', 'data-view', 'data-store', 'data-col', 'data-friend', 'data-invite', 'data-pf', 'data-m', 'data-bi', 'data-gfolder', 'data-uninst', 'data-sopen', 'data-ssec', 'data-rank', 'data-k', 'data-actrange', 'data-xopen', 'data-xsub', 'data-fpf', 'data-ftog', 'data-pfopen', 'data-wgo', 'data-wi', 'data-install', 'data-einstall', 'data-status', 'data-rate', 'data-tg', 'data-accent'];
const padSig = el => !el || !el.getAttribute ? null : el.id ? '#' + el.id : PAD_ATTRS.map(a => el.hasAttribute(a) ? a + '=' + el.getAttribute(a) : '').join('') + '|' + el.tagName + '|' + String(el.className).replace(/\b(on|pad-focus)\b/g, '').replace(/\s+/g, ' ').trim();
function padFocus(el) {
  if (!el) return;
  el.focus({ preventScroll: true });
  // Algunas tarjetas no son enfocables de por sí: se las habilita en el momento
  if (document.activeElement !== el) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
  padMark(el);
  pad.sig = padSig(el);
  pad.memo[padKey()] = el;
  // Que lo elegido quede cómodo a la vista (centrado si es una tarjeta)
  const sc = el.closest('#detail, #modalBox, #main, .rk-games, .fr-pick, .cm-grid, .picker');
  if (sc) {
    const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect();
    const top = sc === $('#main') ? s.top + 70 : s.top + 16;
    if (r.top < top || r.bottom > s.bottom - 24) {
      const big = el.matches('.item, .sitem') && r.height < s.height * 0.8;
      const target = big ? sc.scrollTop + r.top - s.top - (s.height - r.height) / 2 : sc.scrollTop + (r.top < top ? r.top - top : r.bottom - s.bottom + 24);
      sc.scrollTo({ top: target, behavior: reduced() ? 'auto' : 'smooth' });
    }
    // Si ese contenedor está dentro de otro que también se desplaza (ej. lista dentro de una ventana)
    if (sc !== $('#main') && sc !== $('#detail') && sc !== $('#modalBox')) { const outer = sc.parentElement && sc.parentElement.closest('#modalBox, #main, #detail'); if (outer) { const r2 = el.getBoundingClientRect(), o = outer.getBoundingClientRect(); if (r2.bottom > o.bottom - 20 || r2.top < o.top + 20) outer.scrollBy({ top: r2.bottom > o.bottom - 20 ? r2.bottom - o.bottom + 40 : r2.top - o.top - 40, behavior: reduced() ? 'auto' : 'smooth' }); } }
  }
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  padHints();
}
const padGameId = () => { const el = document.activeElement; if (!padOn(el)) return st.detailId; return (el.closest('[data-id]') && el.closest('[data-id]').dataset.id) || (el.dataset && (el.dataset.open || el.dataset.play)) || st.detailId || null; };
function padRumble(ms = 120, strong = 0.25, weak = 0.5) {
  const gp = padGamepad(); const v = gp && gp.vibrationActuator;
  try { v && v.playEffect && v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch {}
}
function padBack() {
  if (big.open) return closeBig();
  if ($('#osk')) return oskClose();
  const lb = document.querySelector('.lightbox'); if (lb) { lb.remove(); return padRestore(); }
  if ($('#pfPop')) { closePlatforms(); return padFocus($('#pfBtn')); }
  if (!$('#menu').hidden) { closeMenu(); return padRestore(); }
  if (!$('#modal').hidden) { closeModal(); return padRestore(); }
  if (st.detailId) { const id = st.detailId; closeDetail(); setTimeout(() => padFocus(document.querySelector(`.item[data-id="${CSS.escape(id)}"]`) || padStart(padFocusables())), 240); return; }
  if (st.q && st.tab === 'lib') { $('#q').value = ''; st.q = ''; syncClear(); renderGrid(); return; }
  if (st.tab !== 'lib') { setTab('lib'); return setTimeout(() => padFocus(padStart(padFocusables())), 380); }
  // En la biblioteca, B sube al principio
  $('#main').scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
}
function padRestore() { setTimeout(() => { const list = padFocusables(); padFocus(list.includes(pad.memo[padKey()]) ? pad.memo[padKey()] : padStart(list)); }, 60); }
const isTextField = el => padOn(el) && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'range', 'radio', 'button', 'submit', 'color'].includes(el.type)));
// Qué hace X según lo que está elegido
function padAltAction(el) {
  if (!padOn(el)) return null;
  const sitem = el.closest('.sitem'); if (sitem) { const w = sitem.querySelector('[data-wish]'); if (w) return { label: shop.wished.has(w.dataset.wish) ? 'Quitar deseado' : 'Deseado', run: () => toggleWish(w.dataset.wish) }; return null; }
  const cell = el.closest('.friend-cell'); if (cell) { const inv = cell.querySelector('[data-invite]'); if (inv) return { label: 'Invitar', run: () => openInvite(JSON.parse(inv.dataset.invite)) }; }
  if (el.matches('.item.owned')) return null;
  if (isTextField(el)) return null;
  const id = padGameId(); if (id && byId(id)) return { label: 'Jugar', run: () => { padRumble(); play(id); } };
  return null;
}
function padPrimaryLabel(el) {
  if (!padOn(el)) return 'Elegir';
  if (isTextField(el)) return 'Escribir';
  if (el.tagName === 'SELECT') return 'Cambiar';
  if (el.matches('input[type="range"]')) return 'Ajustar con ◀ ▶';
  if (el.matches('.item.owned')) return 'Instalar';
  if (el.matches('.item')) return 'Ver';
  if (el.matches('.xitem')) return 'Ver en Xbox';
  if (el.matches('.sitem')) return 'Ver precio';
  if (el.matches('.friend')) return 'Juegos en común';
  if (el.matches('label.col-opt')) return el.querySelector('input').checked ? 'Sacar' : 'Agregar';
  if (el.matches('.toggle')) return el.classList.contains('on') ? 'Apagar' : 'Prender';
  if (el.matches('[data-shot], .cap')) return 'Ver grande';
  return 'Elegir';
}
function padPress(btn) {
  if (btn === 8) { if ($('#osk')) return; return big.open ? closeBig() : openBig(); }
  if (big.open) {
    if (btn === 0) { padRumble(); bigPlay(); } else if (btn === 1) closeBig(); else if (btn === 3) bigFav();
    else if (btn === 4 || btn === 6) bigGo(big.i - 5); else if (btn === 5 || btn === 7) bigGo(big.i + 5);
    else if (btn === 14) bigGo(big.i - 1); else if (btn === 15) bigGo(big.i + 1);
    return;
  }
  if ($('#osk') && oskPress(btn)) return;
  const el = document.activeElement;
  const has = padOn(el) && el !== document.body && padFocusables().includes(el);
  if (btn >= 12 && btn <= 15) {
    // Izquierda/derecha cambian el valor de un deslizador
    if ((btn === 14 || btn === 15) && has && el.matches('input[type="range"]')) { el.value = +el.value + (btn === 15 ? 1 : -1) * (+el.step || 1) * 2; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return; }
    return padMove(btn === 14 ? -1 : btn === 15 ? 1 : 0, btn === 12 ? -1 : btn === 13 ? 1 : 0);
  }
  if (btn === 0) { // A: abrir / tocar
    if (!has) return padFocus(padStart(padFocusables()));
    if (el.matches('.item.owned')) { const b = el.querySelector('.item-play, .install-btn'); if (b) b.click(); return; }
    if (el.classList.contains('item') && el.dataset.id) { openDetail(el.dataset.id, el); return setTimeout(() => padFocus(padStart(padFocusables())), 140); }
    if (el.tagName === 'SELECT') { el.selectedIndex = (el.selectedIndex + 1) % el.options.length; el.dispatchEvent(new Event('change', { bubbles: true })); padHints(); return toast(el.options[el.selectedIndex].text, I.check); }
    if (isTextField(el)) return oskOpen(el);
    if (el.matches('input[type="range"]')) return;
    const shot = el.matches('[data-shot]') ? el : el.querySelector(':scope > [data-shot], :scope > img[data-shot]');
    if (shot) { shot.click(); return setTimeout(() => padFocus(padStart(padFocusables())), 60); }
    el.click();
    padHints();
    // Si el clic abrió algo (ventana, menú, ficha), el foco pasa adentro
    setTimeout(() => { if (!padFocusables().includes(document.activeElement)) { const list = padFocusables(); const same = list.find(e => padSig(e) === pad.sig); padFocus(same || padStart(list)); } }, 180);
  } else if (btn === 1) padBack();
  else if (btn === 2) { const a = padAltAction(has ? el : null); if (a) a.run(); }
  else if (btn === 3) { const id = padGameId(); const g = id && byId(id); if (g) { api.override(id, { fav: !g.fav }).then(update).then(() => { const again = document.querySelector(`.item[data-id="${CSS.escape(id)}"]`); if (again && !st.detailId) padFocus(again); else padHints(); }); toast(g.fav ? 'Quitado de favoritos' : 'Agregado a favoritos', I.star); } }
  else if (btn === 4 || btn === 5) { // LB / RB: pestañas, o secciones dentro de una ventana
    if (!$('#modal').hidden) { const seg = $('#modalBox').querySelector('.seg, .art-tabs'); if (seg) { const bs = [...seg.querySelectorAll('button')]; const i = bs.findIndex(b => b.classList.contains('on')); const n = bs[(i + (btn === 5 ? 1 : -1) + bs.length) % bs.length]; if (n) { n.click(); setTimeout(() => padFocus(padStart(padFocusables())), 200); } } return; }
    if (st.detailId) return;
    const tabs = ['lib', 'owned', 'store', 'activity', 'pc'];
    const i = tabs.indexOf(st.tab); setTab(tabs[(i + (btn === 5 ? 1 : -1) + tabs.length) % tabs.length]);
    setTimeout(() => padFocus(padStart(padFocusables())), 380);
  } else if (btn === 6 || btn === 7) { // LT / RT: una pantalla para arriba o abajo
    const sc = !$('#modal').hidden ? $('#modalBox') : st.detailId ? $('#detail') : $('#main');
    sc.scrollBy({ top: (btn === 7 ? 1 : -1) * sc.clientHeight * 0.8, behavior: reduced() ? 'auto' : 'smooth' });
    setTimeout(() => { const list = padFocusables(); const vis = list.filter(e => { const r = e.getBoundingClientRect(); return r.top > 80 && r.bottom < innerHeight - 20; }); if (vis.length) padFocus(btn === 7 ? vis[0] : vis[vis.length - 1]); }, reduced() ? 20 : 380);
  } else if (btn === 9) { // Menu/Options: opciones del juego elegido (o la ruleta si no hay ninguno)
    const id = padGameId();
    if (id && byId(id) && $('#modal').hidden && $('#menu').hidden) { const r = padOn(el) ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3 }; openMenu(id, Math.min(r.left + 20, innerWidth - 260), Math.min(r.top + 40, innerHeight - 340)); setTimeout(() => padFocus(padFocusables()[0]), 30); }
    else if ($('#modal').hidden && $('#menu').hidden) openRoulette();
  }
}

/* ---------- Teclado en pantalla (para escribir con el joystick) ---------- */
const OSK_ROWS = ['1234567890', 'qwertyuiop', 'asdfghjklñ', 'zxcvbnm,.-'];
const osk = { el: null, target: null, upper: false };
function oskOpen(target) {
  oskClose(true);
  osk.target = target; osk.upper = false;
  const panel = document.createElement('div');
  panel.id = 'osk'; panel.className = 'osk';
  const num = target.type === 'number';
  const rows = num ? ['123', '456', '789', ',0'] : OSK_ROWS;
  // Qué se está escribiendo: el texto guía del campo, el título de su fila o el de la ventana
  const row = target.closest('.row'), rowLabel = row && row.querySelector('label');
  const box = target.closest('#modalBox'), title = box && box.querySelector('h3');
  const label = target.getAttribute('placeholder') || (rowLabel && rowLabel.firstChild && rowLabel.firstChild.textContent.trim()) || (title && title.textContent.trim()) || 'Escribí';
  panel.innerHTML = `<div class="osk-field"><span class="osk-label">${esc(label)}</span><div class="osk-text" id="oskText"></div></div>
    ${rows.map(r => `<div class="osk-row">${[...r].map(c => `<button class="osk-k" data-k="${esc(c)}">${esc(c)}</button>`).join('')}</div>`).join('')}
    <div class="osk-row osk-act">${num ? '' : '<button class="osk-k wide" data-k="shift">⇧ Mayús</button><button class="osk-k space" data-k="space">Espacio</button>'}<button class="osk-k wide" data-k="back">⌫ Borrar</button><button class="osk-k wide ok" data-k="ok">✓ Listo</button></div>
    <div class="osk-help"><span>${padGlyph('x')}Borrar</span>${num ? '' : '<span>' + padGlyph('y') + 'Espacio</span>'}<span>${padGlyph('lb')}Mayúscula</span><span>${padGlyph('st')}Listo</span></div>`;
  document.body.append(panel);
  osk.el = panel;
  panel.addEventListener('mousedown', e => e.preventDefault());
  panel.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) oskKey(b.dataset.k); });
  oskPaint();
  requestAnimationFrame(() => { panel.classList.add('on'); padFocus(panel.querySelector('[data-k="a"]') || panel.querySelector('[data-k="1"]')); });
}
function oskPaint() {
  const t = $('#oskText'); if (!t || !osk.target) return;
  t.innerHTML = `${esc(osk.target.value)}<i class="osk-caret"></i>`;
  osk.el.querySelectorAll('.osk-k').forEach(b => { const k = b.dataset.k; if (k.length === 1) b.textContent = osk.upper ? k.toUpperCase() : k; });
  const sh = osk.el.querySelector('[data-k="shift"]'); if (sh) sh.classList.toggle('on', osk.upper);
}
function oskSet(v) {
  const t = osk.target; if (!t) return;
  if (t.maxLength > 0) v = v.slice(0, t.maxLength);
  t.value = v;
  t.dispatchEvent(new Event('input', { bubbles: true }));
  oskPaint();
}
function oskKey(k) {
  const t = osk.target; if (!t) return;
  if (k === 'ok') return oskClose(false, true);
  if (k === 'back') return oskSet(t.value.slice(0, -1));
  if (k === 'space') return oskSet(t.value + ' ');
  if (k === 'shift') { osk.upper = !osk.upper; return oskPaint(); }
  oskSet(t.value + (osk.upper ? k.toUpperCase() : k));
  if (osk.upper) { osk.upper = false; oskPaint(); } // como en el celular: una sola mayúscula
}
function oskPress(btn) {
  if (btn === 0) { const el = document.activeElement; if (el && el.dataset && el.dataset.k) oskKey(el.dataset.k); return true; }
  if (btn === 1) { oskClose(false, true); return true; }
  if (btn === 2) { oskKey('back'); return true; }
  if (btn === 3) { if (osk.target && osk.target.type !== 'number') oskKey('space'); return true; }
  if (btn === 9) { oskClose(false, true); return true; }
  if (btn === 4 || btn === 5) { oskKey('shift'); return true; }
  return false;
}
function oskClose(silent, commit) {
  const p = $('#osk'); if (!p) return;
  const t = osk.target;
  p.remove(); osk.el = null; osk.target = null;
  if (silent || !t) return;
  if (commit) {
    t.dispatchEvent(new Event('change', { bubbles: true }));
    // En las ventanitas de "poné un nombre", Listo también guarda
    if (t.id === 'pv') { const ok = $('#pok'); if (ok) ok.click(); return padRestore(); }
  }
  padFocus(t);
}

/* ---------- Ver capturas en grande ---------- */
function lightboxStep(d) {
  const lb = document.querySelector('.lightbox'); if (!lb) return;
  const img = lb.querySelector('img');
  const all = [...document.querySelectorAll('img[data-shot]')].filter(x => !lb.contains(x));
  const i = all.findIndex(x => x.src === img.src);
  const n = all[(i + d + all.length) % all.length]; if (!n) return;
  img.style.opacity = '0';
  setTimeout(() => { img.src = n.src; img.style.opacity = '1'; }, 120);
}

// El joystick que se está usando: el último que tocó algo (si hay varios conectados)
function padGamepad() {
  const all = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(g => g && g.connected);
  if (!all.length) return null;
  const live = all.find(g => g.buttons.some(b => b.pressed || b.value > 0.6) || g.axes.some(a => Math.abs(a) > 0.5));
  if (live && live.index !== pad.lastIdx) { pad.lastIdx = live.index; pad.prev = {}; pad.stickDir = null; const k = padKindOf(live.id); if (k !== pad.kind) { pad.kind = k; setTimeout(padRefreshKind, 0); } }
  return all.find(g => g.index === pad.lastIdx) || all[0];
}
function padMark(el) { document.querySelectorAll('.pad-focus').forEach(x => x !== el && x.classList.remove('pad-focus')); if (el) el.classList.add('pad-focus'); }
function padSetActive(on) {
  if (pad.active === on) return;
  pad.active = on; document.body.classList.toggle('pad', on);
  if (!on) padMark(null);
  padHints();
}
// Barra de ayuda abajo: qué hace cada botón en este momento
function padHints() {
  let bar = $('#padHints');
  if (!pad.active || big.open || $('#osk')) { if (bar) bar.classList.remove('on'); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'padHints'; bar.className = 'pad-hints'; document.body.append(bar); }
  const el = padOn(document.activeElement) && document.activeElement !== document.body ? document.activeElement : null;
  const id = padGameId(), game = id && byId(id);
  const k = (b, t) => `<span>${padGlyph(b)}${t}</span>`;
  const parts = [k('a', padPrimaryLabel(el))];
  const alt = padAltAction(el); if (alt) parts.push(k('x', alt.label));
  if (game && !document.querySelector('.lightbox')) parts.push(k('y', game.fav ? 'Quitar favorito' : 'Favorito'));
  if (game && el && el.matches('.item') && $('#modal').hidden) parts.push(k('st', 'Opciones'));
  const lb = document.querySelector('.lightbox');
  parts.push(k('b', lb || !$('#modal').hidden || !$('#menu').hidden || $('#pfPop') ? 'Cerrar' : st.detailId ? 'Volver' : st.tab !== 'lib' ? 'Biblioteca' : st.q ? 'Borrar búsqueda' : 'Arriba'));
  if (lb) parts.push(`<span>◀ ▶ Otra captura</span>`);
  else if (!$('#modal').hidden && $('#modalBox').querySelector('.seg, .art-tabs')) parts.push(k('lb', '') + k('rb', 'Secciones'));
  else if ($('#modal').hidden && $('#menu').hidden && !$('#pfPop') && !st.detailId) parts.push(k('lb', '') + k('rb', 'Pestañas'));
  parts.push(k('lt', '') + k('rt', 'Bajar o subir'));
  if ($('#modal').hidden) parts.push(k('vw', 'Pantalla grande'));
  bar.innerHTML = parts.join('');
  bar.classList.add('on');
}
function padLoop(now) {
  const gp = padGamepad();
  if (!gp) { pad.loop = false; padSetActive(false); return; }
  // Si Nexo no está al frente (por ejemplo, estás jugando), el joystick es del juego: Nexo no hace nada
  const mine = document.hasFocus() && !document.hidden;
  gp.buttons.forEach((b, i) => {
    const down = b.pressed || b.value > 0.6;
    if (mine && down && !pad.prev[i]) {
      padSetActive(true);
      pad.held[i] = PAD_REPEAT.start; pad.next[i] = now + PAD_REPEAT.first;
      padPress(i);
    } else if (mine && down && i >= 12 && i <= 15 && now >= pad.next[i]) {
      // Mantener apretado repite cada vez más rápido
      pad.held[i] = Math.max(PAD_REPEAT.min, pad.held[i] * PAD_REPEAT.accel); pad.next[i] = now + pad.held[i];
      padPress(i);
    }
    pad.prev[i] = down;
  });
  // Palanca izquierda = cruceta (con la misma repetición)
  const lx = gp.axes[0] || 0, ly = gp.axes[1] || 0, mag = Math.max(Math.abs(lx), Math.abs(ly));
  const dir = mag > 0.5 ? (Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 15 : 14) : (ly > 0 ? 13 : 12)) : null;
  if (dir !== null && mine) {
    padSetActive(true);
    if (pad.stickDir !== dir) { pad.stickDir = dir; pad.stickDelay = PAD_REPEAT.start; pad.stickNext = now + PAD_REPEAT.first; padPress(dir); }
    else if (now >= pad.stickNext) { pad.stickDelay = Math.max(PAD_REPEAT.min, pad.stickDelay * PAD_REPEAT.accel) * (mag > 0.9 ? 0.85 : 1); pad.stickNext = now + pad.stickDelay; padPress(dir); }
  } else pad.stickDir = dir;
  // Palanca derecha: desplazamiento suave, más rápido cuanto más la inclinás
  const ry = gp.axes[3] || 0;
  if (mine && Math.abs(ry) > 0.18 && !big.open && !$('#osk')) {
    padSetActive(true);
    const sc = !$('#modal').hidden ? $('#modalBox') : st.detailId ? $('#detail') : $('#main');
    sc.scrollTop += Math.sign(ry) * Math.pow((Math.abs(ry) - 0.18) / 0.82, 1.6) * 28;
  }
  requestAnimationFrame(padLoop);
}
function padStartLoop() { if (!pad.loop && padGamepad()) { pad.loop = true; requestAnimationFrame(padLoop); } }
addEventListener('gamepadconnected', async e => { await padCheckDsx(); if (pad.lastIdx == null) { pad.lastIdx = e.gamepad.index; pad.kind = padKindOf(e.gamepad.id); } toast(`Joystick de ${PAD_NAMES[padKindOf(e.gamepad.id)]} conectado: tocá cualquier botón para empezar`, I.play); padStartLoop(); });
setInterval(() => { if (pad.active) padCheckDsx(); }, 30e3);
addEventListener('gamepaddisconnected', () => { if (!padGamepad()) { padSetActive(false); oskClose(true); toast('Joystick desconectado', I.info); } });
// Al volver a la ventana, retomar si ya había un joystick enchufado
addEventListener('focus', padStartLoop);
setTimeout(padStartLoop, 1500);
// Al usar el mouse se esconde el marco del joystick; vuelve apenas tocás un botón
addEventListener('mousemove', e => { if (pad.active && (Math.abs(e.movementX) + Math.abs(e.movementY) > 3)) padSetActive(false); }, { passive: true });
// Con el teclado físico, el teclado en pantalla escribe igual
addEventListener('keydown', e => {
  if (!$('#osk')) return;
  if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); return oskClose(false, true); }
  if (e.key === 'Backspace') { e.preventDefault(); return oskKey('back'); }
  if (e.key.length === 1) { e.preventDefault(); oskSet(osk.target.value + e.key); }
}, true);
// Con el joystick activo, lo que se abre recibe el foco solo (y si la pantalla se redibuja, vuelve a lo mismo)
new MutationObserver(() => {
  if (!pad.active || big.open) return;
  clearTimeout(pad.obsT);
  pad.obsT = setTimeout(() => {
    const list = padFocusables();
    if (pad.placeholder && padRoot() === document) { const n = padStart(list); if (!pad.placeholder) return padFocus(n); }
    if (list.length && !list.includes(document.activeElement)) { const same = list.find(e => padSig(e) === pad.sig); if (same) { padFocus(same); } else padFocus(padStart(list)); }
    else padHints();
  }, 140);
}).observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true, childList: true });

/* ---------- Dibujo de los botones según el joystick que estás usando ---------- */
const PAD_NAMES = { xbox: 'Xbox', ps: 'PlayStation', nin: 'Nintendo' };
const PS_SHAPES = {
  a: '<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="#8fb4ff" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>',
  b: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.2" stroke="#ff7b7b" stroke-width="2.4" fill="none"/></svg>',
  x: '<svg viewBox="0 0 24 24"><rect x="6.3" y="6.3" width="11.4" height="11.4" rx="1" stroke="#f29bd8" stroke-width="2.3" fill="none"/></svg>',
  y: '<svg viewBox="0 0 24 24"><path d="M12 5.6l6.6 11.4H5.4z" stroke="#4fe0b6" stroke-width="2.3" stroke-linejoin="round" fill="none"/></svg>',
};
// Los índices son por posición: 0 abajo, 1 derecha, 2 izquierda, 3 arriba (en Nintendo abajo es B y a la derecha A)
const PAD_GLYPHS = {
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', st: '☰', vw: '⧉' },
  ps: { a: PS_SHAPES.a, b: PS_SHAPES.b, x: PS_SHAPES.x, y: PS_SHAPES.y, lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', st: 'Options', vw: 'Create' },
  nin: { a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', st: '+', vw: '−' },
};
function padKindOf(id) {
  const s = String(id || '').toLowerCase();
  if (/054c|dualsense|dualshock|playstation|wireless controller|ps[345]\b/.test(s)) return 'ps';
  if (/057e|nintendo|pro controller|joy-?con|switch/.test(s)) return 'nin';
  // DSX convierte el DualSense en un control de Xbox 360 "virtual": si DSX está abierto, en tus manos hay un DualSense
  if (pad.dsx && /xbox 360|xinput|045e.*028e/.test(s)) return 'ps';
  return 'xbox';
}
function padKind() {
  const pref = st.settings.padStyle;
  if (pref && pref !== 'auto' && PAD_GLYPHS[pref]) return pref;
  return pad.kind || 'xbox';
}
function padGlyph(key) { const k = padKind(); return `<i class="pb pb-${k} pb-${key}">${PAD_GLYPHS[k][key]}</i>`; }
async function padCheckDsx() {
  if (Date.now() - (pad.dsxAt || 0) < 20e3) return;
  pad.dsxAt = Date.now();
  const was = pad.dsx; pad.dsx = await api.procRunning('DSX.exe').catch(() => false);
  if (was !== pad.dsx) padRefreshKind();
}
function padRefreshKind() {
  const gp = padGamepad();
  const k = gp ? padKindOf(gp.id) : pad.kind;
  if (k !== pad.kind) { pad.kind = k; padHints(); const f = document.querySelector('.big-help'); if (f) f.innerHTML = bigHelpHTML(); }
}
const bigHelpHTML = () => `<span>${padGlyph('a')}<kbd>Enter</kbd>Jugar</span><span>${padGlyph('b')}<kbd>Esc</kbd>Salir</span><span>${padGlyph('y')}<kbd>F</kbd>Favorito</span><span>${padGlyph('lb')}${padGlyph('rb')}Saltar 5</span><span>${I.users}${big.list.length} juegos</span>`;

/* ---------- Clima y hora ---------- */
const WXI = {
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2" fill="#ffc13b" stroke="#ffc13b"/><path stroke="#ffc13b" d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="#c9d3ff" stroke="#c9d3ff"/></svg>',
  part: '<svg viewBox="0 0 24 24"><circle cx="8.5" cy="9" r="3.4" fill="#ffc13b" stroke="#ffc13b"/><path stroke="#ffc13b" d="M8.5 2.8v1.4M2.3 9h1.4M4.1 4.6l1 1M12.9 4.6l-1 1"/><path d="M8 19.5h9.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.4 1.3A2.9 2.9 0 0 0 8 19.5z" fill="#e8e6ea" stroke="#e8e6ea"/></svg>',
  partn: '<svg viewBox="0 0 24 24"><path d="M12.5 8.6A4.6 4.6 0 0 1 6.8 3a4.6 4.6 0 1 0 5.7 5.6z" fill="#c9d3ff" stroke="#c9d3ff"/><path d="M8 19.5h9.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.4 1.3A2.9 2.9 0 0 0 8 19.5z" fill="#e8e6ea" stroke="#e8e6ea"/></svg>',
  cloud: '<svg viewBox="0 0 24 24"><path d="M6.5 19h11a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.6A3.3 3.3 0 0 0 6.5 19z" fill="#bfbcc2" stroke="#bfbcc2"/></svg>',
  fog: '<svg viewBox="0 0 24 24"><path stroke="#bfbcc2" d="M4 9h16M6 13h12M4 17h16"/></svg>',
  rain: '<svg viewBox="0 0 24 24"><path d="M6.5 14.5h11a3.8 3.8 0 0 0 .5-7.6 5.8 5.8 0 0 0-11 1.5 3.1 3.1 0 0 0-.5 6.1z" fill="#bfbcc2" stroke="#bfbcc2"/><path stroke="#4aa8ff" d="M8 17.5l-1 3M12 17.5l-1 3M16 17.5l-1 3"/></svg>',
  storm: '<svg viewBox="0 0 24 24"><path d="M6.5 13.5h11a3.8 3.8 0 0 0 .5-7.6 5.8 5.8 0 0 0-11 1.5 3.1 3.1 0 0 0-.5 6.1z" fill="#9c99a0" stroke="#9c99a0"/><path d="M12.5 13.5 10 18h3l-1.5 4" stroke="#ffc13b"/></svg>',
  snow: '<svg viewBox="0 0 24 24"><path d="M6.5 14h11a3.8 3.8 0 0 0 .5-7.6 5.8 5.8 0 0 0-11 1.5A3.1 3.1 0 0 0 6.5 14z" fill="#bfbcc2" stroke="#bfbcc2"/><path stroke="#e8f4ff" d="M8 18h.01M12 20h.01M16 18h.01"/></svg>',
};
// Códigos de tiempo de la Organización Meteorológica Mundial
function wxInfo(code, day = true) {
  if (code === 0) return { t: 'Despejado', i: day ? 'sun' : 'moon' };
  if (code <= 2) return { t: code === 1 ? 'Mayormente despejado' : 'Parcialmente nublado', i: day ? 'part' : 'partn' };
  if (code === 3) return { t: 'Nublado', i: 'cloud' };
  if (code <= 48) return { t: 'Niebla', i: 'fog' };
  if (code <= 57) return { t: 'Llovizna', i: 'rain' };
  if (code <= 67) return { t: code >= 65 ? 'Lluvia fuerte' : 'Lluvia', i: 'rain' };
  if (code <= 77) return { t: 'Nieve', i: 'snow' };
  if (code <= 82) return { t: code === 82 ? 'Chaparrones fuertes' : 'Chaparrones', i: 'rain' };
  if (code <= 86) return { t: 'Nevadas', i: 'snow' };
  return { t: code === 95 ? 'Tormenta' : 'Tormenta con granizo', i: 'storm' };
}
const TZ = 'America/Argentina/Buenos_Aires';
const h12 = () => st.settings && st.settings.clock24 === false;
const fmtTime = (d, sec) => new Intl.DateTimeFormat('es-AR', { timeZone: TZ, hour: h12() ? 'numeric' : '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined, hour12: h12() }).format(d);
const bigTime = d => new Intl.DateTimeFormat('es-AR', { timeZone: TZ, hour: h12() ? 'numeric' : '2-digit', minute: '2-digit', second: '2-digit', hour12: h12() }).formatToParts(d)
  .map(x => x.type === 'dayPeriod' ? `<small>${x.value}</small>` : x.type === 'literal' && x.value.trim() === '' ? '' : x.value).join('');
const fmtDate = d => new Intl.DateTimeFormat('es-AR', { timeZone: TZ, day: 'numeric', month: 'numeric', year: 'numeric' }).format(d);
let wxData = null;
function tickClock() {
  const now = new Date();
  const el = $('#clock'); if (el) el.textContent = fmtTime(now);
  const ds = $('#dateS'); if (ds) ds.textContent = fmtDate(now);
  const big = $('#bigClock'); if (big) big.innerHTML = bigTime(now);
  const bd = $('#bigDate'); if (bd) bd.textContent = fmtDate(now) + ' · ' + new Intl.DateTimeFormat('es-AR', { timeZone: TZ, weekday: 'long' }).format(now);
  // Se vuelve a llamar justo cuando cambia el segundo, así nunca va atrasado
  setTimeout(tickClock, 1000 - (Date.now() % 1000) + 5);
}
function renderWx() {
  const b = $('#wx'); if (!b || !wxData) return;
  const w = wxInfo(wxData.code, wxData.day);
  b.querySelector('.wx-ico').innerHTML = WXI[w.i];
  b.querySelector('.wx-t').textContent = Math.round(wxData.temp) + '°';
  b.title = `${wxData.place}: ${w.t}, ${Math.round(wxData.temp)}° (sensación ${Math.round(wxData.feels)}°)`;
  b.classList.add('ready');
}
async function loadWx() {
  const d = await api.weather().catch(() => null);
  if (d) { wxData = d; renderWx(); }
}
function openWx() {
  if (!wxData) return toast('Todavía no hay datos del clima. Revisá tu conexión.', I.info);
  const w = wxInfo(wxData.code, wxData.day);
  const dayName = (iso, i) => i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : new Date(iso + 'T12:00:00-03:00').toLocaleDateString('es-AR', { weekday: 'short', timeZone: TZ }).replace('.', '');
  modal(`<div class="wx-modal">
    <div class="wx-now">
      <div class="wx-big-ico">${WXI[w.i]}</div>
      <div><div class="wx-big-t">${Math.round(wxData.temp)}°</div><div class="wx-desc">${w.t}</div></div>
      <div class="wx-when"><div class="wx-clock-big">${esc(wxData.place)}</div><div class="wx-date">Buenos Aires</div><div class="wx-place">Actualizado ${fmtTime(new Date(wxData.at))}</div></div>
    </div>
    <div class="wx-facts">
      <div><span>Sensación</span><b>${Math.round(wxData.feels)}°</b></div>
      <div><span>Humedad</span><b>${wxData.hum}%</b></div>
      <div><span>Viento</span><b>${Math.round(wxData.wind)} km/h</b></div>
      <div><span>Lluvia</span><b>${wxData.rain} mm</b></div>
    </div>
    <div class="wx-days">${wxData.days.map((d, i) => { const x = wxInfo(d.code); return `<div class="wx-day" style="animation-delay:${i * 50}ms"><span>${dayName(d.date, i)}</span>${WXI[x.i]}<b>${Math.round(d.max)}°</b><small>${Math.round(d.min)}°</small>${d.pop ? `<em>${d.pop}%</em>` : '<em></em>'}</div>`; }).join('')}</div>
    <p class="pane-note">Datos de Open-Meteo, que usa los modelos de los servicios meteorológicos nacionales. Se actualiza cada 10 minutos. </p>
    <div class="actions"><button class="btn btn-primary" data-close>Cerrar</button></div>
  </div>`);
}
function openClock() {
  const now = new Date();
  modal(`<div class="clock-modal"><div class="clock-big" id="bigClock">${bigTime(now)}</div><div class="clock-date" id="bigDate"></div>
    <div class="seg mini clock-fmt"><button data-clockfmt="24" class="${h12() ? '' : 'on'}">24 horas</button><button data-clockfmt="12" class="${h12() ? 'on' : ''}">12 horas</button></div>
    <p class="pane-note">Hora oficial de Argentina (UTC−3), tomada del reloj de Windows, que se sincroniza solo por internet.</p>
    <div class="actions"><button class="btn btn-primary" data-close>Cerrar</button></div></div>`);
  const bd = $('#bigDate'); if (bd) bd.textContent = fmtDate(now) + ' · ' + new Intl.DateTimeFormat('es-AR', { timeZone: TZ, weekday: 'long' }).format(now);
}
async function setClockFmt(v) {
  await setSetting({ clock24: v === '24' });
  document.querySelectorAll('[data-clockfmt]').forEach(b => b.classList.toggle('on', b.dataset.clockfmt === v));
  const now = new Date(); const el = $('#clock'); if (el) el.textContent = fmtTime(now); const big = $('#bigClock'); if (big) big.innerHTML = bigTime(now);
}
document.addEventListener('click', e => {
  const ot = e.target.closest('[data-offtoggle]');
  if (ot) { actOffOpen = !actOffOpen; const box = ot.parentElement, list = box.querySelector('.off-list'); list.hidden = !actOffOpen; box.classList.toggle('open', actOffOpen); ot.querySelector('span').textContent = ot.querySelector('span').textContent.replace(/^(Ver|Ocultar)/, actOffOpen ? 'Ocultar' : 'Ver'); return; }
  if (e.target.closest('#wx')) return openWx();
  if (e.target.closest('#clockBtn')) return openClock();
  const cf = e.target.closest('[data-clockfmt]'); if (cf) return setClockFmt(cf.dataset.clockfmt);
});
tickClock();
loadWx();
setInterval(loadWx, 10 * 60e3);
I.chevron = '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';

/* ---------- Abrir plataformas ---------- */
const PF_ORDER = ['steam', 'epic', 'xbox', 'ea', 'ubisoft', 'rockstar', 'roblox', 'curseforge', 'dsx'];
STORES.dsx = STORES.dsx || { name: 'DSX', logo: 'stores/dsx.svg', via: 'DSX' };
STORES.curseforge = STORES.curseforge || { name: 'CurseForge', logo: 'stores/curseforge.svg', via: 'CurseForge' };
let pfState = null;
async function togglePlatforms() {
  const old = $('#pfPop'); if (old) return closePlatforms();
  const btn = $('#pfBtn'), r = btn.getBoundingClientRect();
  const pop = document.createElement('div');
  pop.id = 'pfPop'; pop.className = 'pf-pop';
  pop.style.top = (r.bottom + 8) + 'px';
  pop.style.right = Math.max(12, innerWidth - r.right - 60) + 'px';
  const tiles = () => PF_ORDER.map((k, i) => {
    const inst = pfState ? pfState[k] : null;
    return `<button class="pf-tile${inst === false ? ' missing' : ''}" data-pf="${k}" style="animation-delay:${i * 35}ms">
      <span class="pf-logo"><img src="${STORES[k].logo}" alt=""></span><b>${STORES[k].name}</b>
      <small>${inst === null ? '…' : inst ? 'Abrir' : 'Descargar'}</small></button>`;
  }).join('');
  pop.innerHTML = `<div class="pf-head">Abrir una plataforma</div><div class="pf-grid">${tiles()}</div>`;
  document.body.appendChild(pop);
  btn.classList.add('on');
  if (!pfState) { pfState = await api.platforms().catch(() => ({})); const g = pop.querySelector('.pf-grid'); if (g && document.body.contains(pop)) g.innerHTML = tiles(); }
}
function closePlatforms() {
  const p = $('#pfPop'); if (!p) return;
  $('#pfBtn').classList.remove('on');
  p.classList.add('out'); setTimeout(() => p.remove(), 180);
}
document.addEventListener('click', async e => {
  if (e.target.closest('#pfBtn')) return togglePlatforms();
  const t = e.target.closest('[data-pf]');
  if (t) {
    const k = t.dataset.pf; closePlatforms();
    const r = await api.openPlatform(k);
    toast(r && r.site ? `${STORES[k].name} no está instalado: te abrimos la página para descargarlo` : `Abriendo ${STORES[k].name}…`, I.play);
    return;
  }
  if ($('#pfPop') && !e.target.closest('#pfPop')) closePlatforms();
});
addEventListener('keydown', e => { if (e.key === 'Escape') closePlatforms(); });
addEventListener('resize', closePlatforms);

/* ---------- Desinstalar ---------- */
const UNINST_HOW = {
  steam: 'Se abre la ventana de Steam para desinstalarlo.',
  ubisoft: 'Se abre Ubisoft Connect para desinstalarlo.',
  xbox: 'Se abre la página del juego en Configuración de Windows: tocá Desinstalar ahí.',
  epic: 'Se abre tu biblioteca de Epic: tocá los tres puntos del juego y elegí Desinstalar.',
};
function askUninstall(id) {
  const g = byId(id); if (!g) return;
  const how = g.source === 'manual' ? 'Nexo busca el desinstalador del juego. Si no tiene, te muestra su carpeta para mandarla a la Papelera.' : UNINST_HOW[g.source] || 'Se abre el desinstalador oficial del juego, el mismo que usa Windows.';
  confirm_(`¿Desinstalar ${g.name}?`, `${how} Se borran los archivos del juego de tu PC; tus partidas guardadas en la nube no se tocan.`, 'Desinstalar', async () => {
    const r = await api.uninstall(id) || {};
    if (r.how === 'folder') return askTrash(g, r);
    if (r.how === 'nofolder') return toast('No encontramos la carpeta del juego. Usá "Abrir carpeta del juego" y borrala a mano.', I.info);
    const msg = r.how === 'uninstaller' ? `Se abrió el desinstalador de ${g.name}. Seguí los pasos en esa ventana.`
      : r.how === 'store' ? `${r.store} va a pedirte que confirmes.`
      : r.how === 'settings' ? 'Tocá Desinstalar en la ventana de Configuración.'
      : r.how === 'epic' ? 'En Epic: tres puntos del juego → Desinstalar.'
      : 'No encontramos su desinstalador: se abrió Aplicaciones instaladas de Windows, buscalo ahí.';
    toast(msg, I.trash);
  });
}

function askTrash(g, r) {
  confirm_(`¿Mandar ${g.name} a la Papelera?`,
    `${g.name} no tiene desinstalador, así que se manda su carpeta entera a la Papelera de reciclaje (${(() => { const v = r.size / 1e9; return v >= 1 ? v.toFixed(1).replace('.', ',') + ' GB' : Math.round(r.size / 1e6) + ' MB'; })()}): ${r.root}. Si te arrepentís, la recuperás desde la Papelera.`,
    'Mandar a la Papelera', async () => {
      const x = await api.trashGame(g.id);
      if (!x || !x.ok) return toast('No se pudo mover la carpeta. Puede que el juego esté abierto: cerralo y probá de nuevo.', I.info);
      if (st.detailId === g.id) closeDetail();
      await update(await api.state());
      toast(`${g.name} se mandó a la Papelera`, I.trash);
    });
}


/* ================= Nexo 1.8 ================= */
Object.assign(I, {
  chat: '<svg viewBox="0 0 24 24"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 11h.01M12 11h.01M16 11h.01" stroke-width="2.6"/></svg>',
  tv: '<svg viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 17v4"/></svg>',
  gauge: '<svg viewBox="0 0 24 24"><path d="M4.5 18a9 9 0 1 1 15 0"/><path d="m12 13 4-5"/><circle cx="12" cy="13" r="1.4" fill="currentColor"/></svg>',
});

/* ---------- Ruleta genérica (también para sortear con amigos) ---------- */
function spinRoulette(pool, o) {
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const N = 130, TARGET = 118;
  const strip = Array.from({ length: N }, (_, i) => i === TARGET ? pick : pool[Math.floor(Math.random() * pool.length)]);
  const img = g => `<img src="${esc(g.cover)}" alt=""${g.coverAlt ? ` data-alt="${esc(g.coverAlt)}" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.dataset.alt;this.classList.add('wide')}"` : ''}>`;
  modal(`<h3>${I.dice}${o.title}</h3><p class="lead">${o.lead}</p>
    <div class="roul"><div class="roul-strip" id="roulStrip">${strip.map(g => `<div class="roul-c">${img(g)}</div>`).join('')}</div><i class="roul-mark"></i></div>
    <div class="roul-res" id="roulRes"></div>
    <div class="actions"><button class="btn btn-plain" id="roulAgain">${I.dice}Otra vez</button><button class="btn btn-plain" data-close>Cerrar</button><button class="btn btn-primary" id="roulPlay" disabled>${pick.installed === false ? I.download + 'Instalar' : I.play + 'Jugar'}</button></div>`, box => {
    const s = box.querySelector('#roulStrip');
    box.querySelector('#roulAgain').onclick = () => spinRoulette(pool, o);
    box.querySelector('#roulPlay').onclick = () => { closeModal(); o.onPick(pick); };
    requestAnimationFrame(() => {
      const cell = s.children[TARGET], wrap = s.parentElement;
      const x = cell.offsetLeft + cell.offsetWidth / 2 - wrap.clientWidth / 2 + (Math.random() * 40 - 20);
      s.style.transition = reduced() ? 'none' : 'transform 7s cubic-bezier(.12,.45,.06,1)';
      if (!reduced()) { s.classList.add('spinning'); setTimeout(() => s.classList.remove('spinning'), 3800); }
      s.style.transform = `translateX(${-x}px)`;
      setTimeout(() => {
        s.style.transition = 'transform .5s var(--ease-spring)'; s.style.transform = `translateX(${-(cell.offsetLeft + cell.offsetWidth / 2 - wrap.clientWidth / 2)}px)`;
        cell.classList.add('win');
        box.querySelector('#roulRes').innerHTML = `<b>${esc(pick.name)}</b><span>${esc(pick.sub || '')}</span>`;
        box.querySelector('#roulPlay').disabled = false;
      }, reduced() ? 50 : 7100);
    });
  });
}

/* ---------- Invitar a un amigo ---------- */
function openInvite(fr) {
  const recent = ordered().filter(g => recency(g)).slice(0, 6);
  const opts = [...(fr.game ? [{ name: fr.game, join: true }] : []), ...recent.map(g => ({ name: g.name, cover: g.cover }))]
    .filter((x, i, a) => a.findIndex(y => y.name.toLowerCase() === x.name.toLowerCase()) === i);
  const msgFor = o => o.join ? `¡Me sumo a tu partida de ${o.name}! ¿Me invitás?` : `¿Jugamos ${o.name}? Estoy por entrar.`;
  modal(`<div class="cm-head"><img src="${esc(fr.avatar)}" alt=""><div><h3>Invitar a ${esc(fr.name)}</h3><p class="lead">Elegí a qué jugar. Nexo te deja el mensaje listo y abre el chat de Steam con ${esc(fr.name)}: lo pegás con Ctrl + V y lo mandás vos.</p></div></div>
    <div class="inv-opts">${opts.map((o, i) => `<button class="inv-opt ${i === 0 ? 'on' : ''}" data-i="${i}">${o.join ? `<span class="inv-live">Está jugando</span>` : ''}<b>${esc(o.name)}</b></button>`).join('')}</div>
    <textarea id="invMsg" class="inv-msg" maxlength="300">${esc(opts[0] ? msgFor(opts[0]) : '¿Jugamos algo?')}</textarea>
    <div class="actions"><button class="btn btn-plain" data-close>Cancelar</button><button class="btn btn-primary" id="invGo">${I.chat}Copiar y abrir el chat</button></div>`, box => {
    box.querySelectorAll('.inv-opt').forEach(b => b.onclick = () => {
      box.querySelectorAll('.inv-opt').forEach(x => x.classList.toggle('on', x === b));
      box.querySelector('#invMsg').value = msgFor(opts[+b.dataset.i]);
    });
    box.querySelector('#invGo').onclick = async () => {
      try { await navigator.clipboard.writeText(box.querySelector('#invMsg').value); } catch {}
      api.steamChat(fr.id); closeModal();
      toast('Mensaje copiado: pegalo en el chat con Ctrl + V', I.chat);
    };
  });
}

/* ---------- Sortear un juego que tengan todos ---------- */
function openFriendRoulette() {
  const f = actLast && actLast.f; if (!f || f.status !== 'ok') return;
  const list = [...f.inGame, ...f.online, ...(f.offlineList || [])];
  const chosen = new Set();
  modal(`<h3>${I.dice}Sortear con amigos</h3><p class="lead">Elegí con quiénes vas a jugar. Nexo busca los juegos de Steam que tienen <b>todos</b> y sortea uno.</p>
    <div class="fr-pick">${list.map(x => `<button class="fr-chip ${x.state}" data-fid="${esc(x.id)}"><img src="${esc(x.avatar)}" alt=""><span>${esc(x.name)}</span><i>${I.check}</i></button>`).join('')}</div>
    <div id="frMsg" class="pane-note">Elegí al menos un amigo.</div>
    <div class="actions"><button class="btn btn-plain" data-close>Cancelar</button><button class="btn btn-primary" id="frGo" disabled>${I.dice}Sortear</button></div>`, box => {
    const go = box.querySelector('#frGo'), msg = box.querySelector('#frMsg');
    box.querySelectorAll('.fr-chip').forEach(b => b.onclick = () => {
      const id = b.dataset.fid; chosen.has(id) ? chosen.delete(id) : chosen.add(id); b.classList.toggle('on', chosen.has(id));
      go.disabled = !chosen.size; msg.textContent = chosen.size ? `${chosen.size} ${chosen.size === 1 ? 'amigo elegido' : 'amigos elegidos'}` : 'Elegí al menos un amigo.';
    });
    go.onclick = async () => {
      go.disabled = true; msg.textContent = 'Comparando bibliotecas…';
      let common = null; const skipped = [];
      for (const id of chosen) {
        const r = await api.commonGames(id);
        const name = (list.find(x => x.id === id) || {}).name || 'un amigo';
        if (r.status === 'login') { msg.innerHTML = 'Para esto Steam pide que conectes tu cuenta una vez. <button class="link" id="frLogin">Conectar Steam</button>'; box.querySelector('#frLogin').onclick = async () => { const x = await api.steamConnect(); if (x.ok) { toast('Steam conectado'); go.disabled = false; msg.textContent = 'Listo, ahora sí.'; } }; return; }
        if (r.status !== 'ok') { skipped.push(name); continue; }
        const ids = new Map(r.common.map(x => [x.appId, x]));
        common = common ? new Map([...common].filter(([k]) => ids.has(k))) : ids;
      }
      if (!common || !common.size) { go.disabled = false; msg.textContent = common ? 'No hay ningún juego que tengan todos. Probá con menos amigos.' : `No se pudo ver la biblioteca de ${skipped.join(', ')} (puede ser privada).`; return; }
      const pool = [...common.values()].map(x => ({ ...x, sub: x.installed ? 'Ya lo tenés instalado' : 'Lo tenés en tu cuenta, sin instalar' }));
      if (pool.length === 1) toast('Solo tienen un juego en común', I.info);
      spinRoulette(pool.length > 1 ? pool : [pool[0], pool[0]], {
        title: 'Sorteo con amigos', lead: `${common.size} ${common.size === 1 ? 'juego que tienen' : 'juegos que tienen'} todos${skipped.length ? ` (sin contar a ${esc(skipped.join(', '))}: su biblioteca es privada)` : ''}.`,
        onPick: p => p.installed ? play(p.id) : (api.steamOpen('install', p.appId), toast('Steam va a abrir la ventana de instalación', I.download)),
      });
    };
  });
}

/* ---------- Juegos con actualización pendiente ---------- */
function updBanner() {
  const old = $('#updBanner'); if (old) old.remove();
  if (st.view !== 'upd' || st.tab !== 'lib') return;
  const list = visible().filter(g => g.needsUpdate);
  const stores = [...new Set(list.map(g => g.source))].filter(s => s === 'steam' || s === 'epic');
  const el = document.createElement('div'); el.id = 'updBanner'; el.className = 'upd-banner';
  el.innerHTML = list.length ? `${I.download}<div><b>${list.length} ${list.length === 1 ? 'juego tiene' : 'juegos tienen'} una actualización pendiente</b><span>Se descarga sola cuando lo abrís desde Nexo. Si preferís bajar todo ahora:</span></div>${stores.map(s => `<button class="btn btn-plain" data-dl="${s}">${storeLogo(s)}Descargas de ${STORES[s].name}</button>`).join('')}`
    : `${I.check}<div><b>Todo al día</b><span>Ninguno de tus juegos tiene actualizaciones pendientes.</span></div>`;
  $('#grid').before(el);
}
const _renderFilters18 = renderFilters;
renderFilters = function () {
  _renderFilters18();
  const n = visible().filter(g => g.needsUpdate).length;
  if (!n && st.view !== 'upd') return;
  const seg = $('#views'), th = seg.querySelector('.seg-thumb');
  const b = document.createElement('button');
  b.dataset.view = 'upd'; b.setAttribute('role', 'tab'); b.className = st.view === 'upd' ? 'on' : '';
  b.innerHTML = `Para actualizar${n ? `<span class="seg-n">${n}</span>` : ''}`;
  seg.insertBefore(b, th);
  if (st.view === 'upd') { seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); requestAnimationFrame(() => { th.style.left = b.offsetLeft + 'px'; th.style.width = b.offsetWidth + 'px'; }); }
};
const _filtered18 = filtered;
filtered = function () { const v = st.view; if (v !== 'upd') return _filtered18(); st.view = 'all'; try { return _filtered18().filter(g => g.needsUpdate); } finally { st.view = v; } };
const _renderGrid18 = renderGrid;
renderGrid = function () { _renderGrid18(); updBanner(); if (st.view === 'upd') { const ac = document.querySelector('#grid .add-card'); if (ac) ac.remove(); } };
api.onGotoUpdates(() => { setTab('lib'); st.view = 'upd'; renderFilters(); renderGrid(); });

/* ---------- Barra de rendimiento sobre el juego ---------- */
let ovOn = false;
api.overlayState().then(v => { ovOn = v; });
api.onOverlay(v => { ovOn = v; if (st.tab === 'pc') renderPC(); document.querySelectorAll('[data-ovtoggle].toggle').forEach(t => t.classList.toggle('on', v)); });

/* ---------- Modo pantalla grande (para el sillón y el joystick) ---------- */
const big = { open: false, i: 0, list: [], layer: 0 };
function bigMeta(g) {
  const bits = [`<span class="big-store">${storeLogo(g.source)}${STORES[g.source].name}</span>`];
  if (g.playtimeMin) bits.push(`${hours(g.playtimeMin)} h jugadas`);
  const r = recency(g); bits.push(r ? 'Jugado ' + ago(r).toLowerCase() : 'Sin jugar todavía');
  if (g.needsUpdate) bits.push(`<span class="big-upd">${I.download}Actualización pendiente</span>`);
  return bits.join('<i class="big-dot"></i>');
}
function openBig() {
  if (big.open) return;
  big.list = ordered(); if (!big.list.length) return toast('Todavía no hay juegos', I.info);
  big.open = true; big.i = 0;
  if (st.detailId) closeDetail(); closeMenu(); if (!$('#modal').hidden) closeModal();
  const el = document.createElement('div'); el.id = 'big'; el.className = 'big';
  el.innerHTML = `<div class="big-bg"><i></i><i></i></div><div class="big-shade"></div>
    <header class="big-top"><span class="wordmark">NEXO</span><span class="big-time" id="bigTime"></span><button class="big-x" id="bigExit">Salir de pantalla grande</button></header>
    <div class="big-info"><div class="big-title" id="bigTitle"></div><div class="big-meta" id="bigMeta"></div>
      <div class="big-btns"><button class="btn btn-play big-play" id="bigPlay">${I.play}Jugar</button><button class="icon-btn" id="bigFav" title="Favorito">${I.star}</button></div></div>
    <div class="big-row"><div class="big-track" id="bigTrack">${big.list.map((g, i) => `<button class="big-card" data-bi="${i}" style="--d:${Math.min(i, 12) * 40}ms">${g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy">` : `<span>${esc(g.name)}</span>`}${g.fav ? `<i class="big-fav">${I.star}</i>` : ''}</button>`).join('')}</div></div>
    <footer class="big-help">${bigHelpHTML()}</footer>`;
  document.body.append(el);
  el.querySelector('#bigExit').onclick = closeBig;
  el.querySelector('#bigPlay').onclick = () => bigPlay();
  el.querySelector('#bigFav').onclick = () => bigFav();
  el.querySelector('#bigTrack').onclick = e => { const c = e.target.closest('[data-bi]'); if (!c) return; const i = +c.dataset.bi; if (i === big.i) bigPlay(); else bigGo(i); };
  el.addEventListener('wheel', e => { e.preventDefault(); const now = performance.now(); if (now - (big.wt || 0) < 90) return; big.wt = now; bigGo(big.i + Math.sign(e.deltaY || e.deltaX)); }, { passive: false });
  api.win('fullscreen');
  big.clock = setInterval(bigClock, 1000); bigClock();
  bigGo(0, true);
  requestAnimationFrame(() => el.classList.add('in'));
}
function bigClock() { const t = $('#bigTime'); if (t) t.textContent = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: st.settings.clock24 === false }); }
function closeBig() {
  if (!big.open) return;
  big.open = false; clearInterval(big.clock);
  api.win('exit-fullscreen');
  const el = $('#big'); if (!el) return;
  el.classList.remove('in'); el.classList.add('out');
  setTimeout(() => el.remove(), reduced() ? 0 : 320);
}
function bigGo(i, instant) {
  const n = big.list.length; i = Math.max(0, Math.min(n - 1, i));
  const prev = big.i; big.i = i;
  const el = $('#big'); if (!el) return;
  const g = big.list[i], cards = el.querySelectorAll('.big-card');
  cards.forEach((c, k) => c.classList.toggle('on', k === i));
  const card = cards[i], track = el.querySelector('#bigTrack');
  const x = card.offsetLeft - innerWidth * 0.07;
  track.style.transition = instant ? 'none' : '';
  track.style.transform = `translateX(${-Math.max(0, x)}px)`;
  if (instant || prev !== i) {
    // Fondo: se alterna entre dos capas para fundir una imagen con la otra
    const layers = el.querySelectorAll('.big-bg i'); big.layer ^= 1;
    const art = wideArt(g);
    layers[big.layer].style.backgroundImage = art ? `url("${art.replace(/"/g, '%22')}")` : 'none';
    layers[big.layer].classList.add('on'); layers[big.layer ^ 1].classList.remove('on');
    const t = el.querySelector('#bigTitle');
    t.innerHTML = g.logoImg ? `<img src="${esc(g.logoImg)}" alt="${esc(g.name)}">` : `<h1>${esc(g.name)}</h1>`;
    const lg = t.querySelector('img'); if (lg) lg.onerror = () => { t.innerHTML = `<h1>${esc(g.name)}</h1>`; };
    el.querySelector('#bigMeta').innerHTML = bigMeta(g);
    el.querySelector('#bigPlay').innerHTML = `${I.play}${g.needsUpdate ? 'Actualizar y jugar' : playWord(g)}`;
    el.querySelector('#bigFav').classList.toggle('on', !!g.fav);
    const info = el.querySelector('.big-info'); info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
  }
}
function bigPlay() { const g = big.list[big.i]; if (!g) return; const c = document.querySelector('.big-card.on'); if (c) { c.classList.remove('launch'); void c.offsetWidth; c.classList.add('launch'); } play(g.id); }
async function bigFav() {
  const g = big.list[big.i]; if (!g) return;
  await update(await api.override(g.id, { fav: !g.fav }));
  const ng = byId(g.id); big.list[big.i] = ng;
  const c = document.querySelectorAll('.big-card')[big.i];
  const f = c.querySelector('.big-fav'); if (ng.fav && !f) c.insertAdjacentHTML('beforeend', `<i class="big-fav">${I.star}</i>`); else if (!ng.fav && f) f.remove();
  $('#bigFav').classList.toggle('on', !!ng.fav);
  toast(ng.fav ? 'Agregado a favoritos' : 'Quitado de favoritos', I.star);
}
document.addEventListener('keydown', e => {
  if (!big.open) return;
  const k = e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'Escape', 'f', 'F', 'Home', 'End', 'PageUp', 'PageDown'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
  if (k === 'ArrowLeft') bigGo(big.i - 1); else if (k === 'ArrowRight') bigGo(big.i + 1);
  else if (k === 'PageUp') bigGo(big.i - 5); else if (k === 'PageDown') bigGo(big.i + 5);
  else if (k === 'Home') bigGo(0); else if (k === 'End') bigGo(big.list.length - 1);
  else if (k === 'Enter') bigPlay(); else if (k === 'Escape') closeBig(); else if (k === 'f' || k === 'F') bigFav();
}, true);


/* ---------- Clics de lo nuevo ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const inv = t.closest('[data-invite]'); if (inv) { e.stopPropagation(); return openInvite(JSON.parse(inv.dataset.invite)); }
  if (t.closest('[data-friendroul]')) return openFriendRoulette();
  const ar = t.closest('[data-actrange]'); if (ar) { actRange = ar.dataset.actrange; return loadActivity(); }
  const dl = t.closest('[data-dl]'); if (dl) { api.openDownloads(dl.dataset.dl); return toast(`Abriendo las descargas de ${STORES[dl.dataset.dl].name}`, I.download); }
  if (t.closest('[data-ovtoggle]')) return api.overlayToggle().then(v => toast(v ? 'Barra de rendimiento activada (Ctrl + Alt + O)' : 'Barra de rendimiento desactivada', I.gauge));
  const oc = t.closest('[data-ovcorner]'); if (oc) { api.overlayCorner(oc.dataset.ovcorner); st.settings.overlayCorner = oc.dataset.ovcorner; document.querySelectorAll('[data-ovcorner]').forEach(b => b.classList.toggle('on', b === oc)); return; }
  const sw = t.closest('#swStart'); if (sw) return api.loginItem(!st.settings.startWithWindows).then(v => { st.settings.startWithWindows = v; sw.classList.toggle('on', v); toast(v ? 'Nexo va a arrancar con Windows' : 'Nexo ya no arranca con Windows'); });
  if (t.closest('#bigBtn')) return openBig();
});

document.addEventListener('click', e => { const b = e.target.closest('[data-salemin]'); if (!b) return; const v = Number(b.dataset.salemin); setSetting({ saleMin: v }).then(() => { document.querySelectorAll('[data-salemin]').forEach(x => x.classList.toggle('on', x === b)); toast(v ? `Te aviso cuando un deseado tenga -${v}% o más` : 'Te aviso de cualquier oferta de tus deseados'); }); });
document.addEventListener('click', e => { const b = e.target.closest('[data-padstyle]'); if (!b) return; setSetting({ padStyle: b.dataset.padstyle }).then(() => { document.querySelectorAll('[data-padstyle]').forEach(x => x.classList.toggle('on', x === b)); padHints(); toast(b.dataset.padstyle === 'auto' ? 'Los botones se ajustan a tu joystick' : 'Botones de ' + PAD_NAMES[b.dataset.padstyle], I.check); }); });


/* ================= Nexo 1.10 ================= */
/* ---------- Te puede gustar (en la Tienda) ---------- */
async function loadRecs(force) {
  if (shop.recsLoading) return;
  shop.recsLoading = true;
  try { shop.recs = await api.recs(force); } catch { shop.recs = { status: 'error', items: [] }; }
  shop.recsLoading = false;
  for (const x of shop.recs.items || []) shop.byId.set(x.id, x);
  if (st.tab === 'store') renderStore();
}
const _renderStore110 = renderStore;
renderStore = function () {
  if (shop.sec === 'recs' && !shop.recs && !shop.recsLoading) loadRecs();
  _renderStore110();
  const box = $('#storeView'); if (!box || !shop.data) return;
  // Botón de la sección (va segundo, después de Ofertas)
  const seg = box.querySelector('.store-seg');
  if (seg && !seg.querySelector('[data-ssec="recs"]')) {
    const b = document.createElement('button');
    b.dataset.ssec = 'recs'; b.className = shop.sec === 'recs' ? 'on' : '';
    b.innerHTML = `${I.spark}Te puede gustar${shop.recs ? `<span class="n">${shop.recs.items.length}</span>` : ''}`;
    seg.insertBefore(b, seg.children[1] || null);
    if (shop.sec === 'recs') seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  }
  if (shop.sec !== 'recs' || shop.q.trim()) return;
  const grid = box.querySelector('.sgrid'); if (!grid) return;
  box.querySelectorAll('.empty, .notice').forEach(x => x.remove());
  const r = shop.recs;
  const lead = document.createElement('p'); lead.className = 'pane-note recs-lead';
  if (!r) { lead.textContent = 'Buscando juegos parecidos a los que más jugás…'; grid.innerHTML = Array.from({ length: 8 }, () => '<div class="sitem skeleton"><div class="sitem-img"></div></div>').join(''); }
  else if (r.status === 'noseeds') { lead.textContent = 'Todavía no jugaste lo suficiente a juegos de Steam para recomendarte algo. Jugá un rato y volvé.'; grid.innerHTML = ''; }
  else {
    lead.innerHTML = `Juegos que no tenés y se parecen a los que más jugás: ${r.seeds.slice(0, 4).map(n => `<b>${esc(n)}</b>`).join(', ')}. <button class="link" id="recsRefresh">Buscar otros</button>`;
    grid.innerHTML = r.items.map((x, i) => sitemHTML(x, i)).join('');
    grid.querySelectorAll('.sitem-img img').forEach(img => img.addEventListener('error', () => img.remove()));
  }
  grid.before(lead);
};
const _sitemHTML110 = sitemHTML;
sitemHTML = function (x, i) {
  const h = _sitemHTML110(x, i);
  return x.why ? h.replace('<div class="sitem-body">', `<div class="sitem-body"><div class="sitem-why">${I.spark}Porque jugás ${esc(x.why)}</div>`) : h;
};

/* ---------- Ranking de horas entre amigos ---------- */
const rank = { data: null, sel: null, loading: false };
const MEDAL = ['🥇', '🥈', '🥉'];
async function loadRanking(force) {
  const f = actLast && actLast.f;
  if (rank.loading || !f || f.status !== 'ok') return;
  rank.loading = true;
  const friends = [...f.inGame, ...f.online, ...(f.offlineList || [])].map(x => ({ id: x.id, name: x.name, avatar: x.avatar }));
  try { rank.data = await api.friendsRanking(friends, force); } catch { rank.data = { status: 'error' }; }
  rank.loading = false;
  if (rank.data.status === 'ok' && (!rank.sel || !rank.data.games.some(g => g.appId === rank.sel))) rank.sel = rank.data.games[0] && rank.data.games[0].appId;
  paintRanking();
  if (st.detailId) refreshDetailRank();
}
const rankHM = m => m < 60 ? `${m} min` : `${(m / 60 >= 100 ? Math.round(m / 60) : Math.round(m / 6) / 10).toLocaleString('es')} h`;
function rankBoard(g, max = 99) {
  const top = g.entries[0].min || 1;
  const rows = g.entries.slice(0, max);
  const meIdx = g.entries.findIndex(e => e.me);
  if (meIdx >= max) rows.push(g.entries[meIdx]);
  return rows.map((e, i) => {
    const pos = g.entries.indexOf(e) + 1;
    return `<div class="rk-row${e.me ? ' me' : ''}" style="--d:${i * 40}ms">
      <span class="rk-pos">${pos <= 3 ? MEDAL[pos - 1] : pos}</span>
      ${e.avatar ? `<img src="${esc(e.avatar)}" alt="">` : `<i class="rk-ava">${esc((e.name || '?')[0])}</i>`}
      <b>${e.me ? 'Vos' : esc(e.name)}</b>
      <div class="rk-bar"><i style="width:${Math.max(2, e.min / top * 100)}%"></i></div>
      <span class="rk-h">${rankHM(e.min)}</span>
    </div>`;
  }).join('');
}
function paintRanking() {
  const box = $('#rankBox'); if (!box) return;
  const d = rank.data;
  if (!d || rank.loading && !d) { box.innerHTML = `<div class="rk-wrap"><div class="skel" style="height:42px"></div><div class="skel" style="height:42px;width:80%"></div><div class="skel" style="height:42px;width:65%"></div></div>`; return; }
  if (d.status === 'login') { box.innerHTML = `<div class="notice">${I.trophy}<div>Para comparar horas, Steam pide que conectes tu cuenta en Nexo una vez.<br><button class="btn btn-primary" id="rankLogin" style="margin-top:12px">Conectar Steam</button></div></div>`; return; }
  if (d.status !== 'ok') { box.innerHTML = `<p class="pane-note">No se pudo armar el ranking. Probá de nuevo en un rato.</p>`; return; }
  if (!d.games.length) { box.innerHTML = `<p class="pane-note">Todavía no hay juegos que hayas jugado vos y algún amigo.</p>`; return; }
  const g = d.games.find(x => x.appId === rank.sel) || d.games[0];
  box.innerHTML = `<div class="rk-wrap">
    <div class="rk-games">${d.games.slice(0, 14).map(x => `<button class="rk-game ${x.appId === g.appId ? 'on' : ''}" data-rank="${x.appId}"><img src="https://cdn.cloudflare.steamstatic.com/steam/apps/${x.appId}/header.jpg" alt=""><span>${esc(x.name)}</span><small>${x.myPos === 1 ? '🥇 Primero' : '#' + x.myPos + ' de ' + x.entries.length}</small></button>`).join('')}</div>
    <div class="rk-board" data-game="${g.appId}">
      <div class="rk-head"><h4>${esc(g.name)}</h4><span>${g.entries.length} jugaron · estás ${g.myPos === 1 ? '<b>primero</b> 🏆' : `<b>#${g.myPos}</b>`}</span></div>
      ${rankBoard(g, 10)}
    </div>
  </div>
  ${''}<p class="pane-note">Horas totales de Steam. Primero en ${d.firsts} de ${d.games.length} juegos${d.privates ? ` · ${d.privates} amigos tienen la biblioteca privada y no aparecen` : ''}.</p>`;
  box.querySelectorAll('.rk-game img').forEach(i => i.addEventListener('error', () => { i.style.visibility = 'hidden'; }));
}
// Se suma a Actividad, debajo de los amigos
const _loadActivity110 = loadActivity;
loadActivity = async function () {
  await _loadActivity110();
  if (st.tab !== 'activity' || !actLast || actLast.f.status !== 'ok') return;
  const fr = [...document.querySelectorAll('#activityView .sec-title')].find(h => /Novedades/.test(h.textContent));
  if (fr && !$('#rankBox')) {
    fr.insertAdjacentHTML('beforebegin', `<h3 class="sec-title">Ranking con amigos<span>Quién le dedicó más horas a cada juego que tienen en común</span><button class="link" id="rankRefresh">Actualizar</button></h3><div id="rankBox"></div>`);
  }
  paintRanking();
  if (!rank.data || Date.now() - (rank.at || 0) > 20 * 60e3) { rank.at = Date.now(); loadRanking(); }
};
// En la vista de un juego de Steam: el podio con tus amigos
function rankDetailHTML(id) {
  const m = /^steam-(\d+)$/.exec(id || ''); if (!m || !rank.data || rank.data.status !== 'ok') return '';
  const g = rank.data.games.find(x => x.appId === m[1]); if (!g) return '';
  return `<div class="d-sec d-rank"><h3>${I.trophy}Ranking con amigos<span>estás ${g.myPos === 1 ? 'primero 🏆' : '#' + g.myPos + ' de ' + g.entries.length}</span></h3><div class="rk-board compact">${rankBoard(g, 5)}</div></div>`;
}
function refreshDetailRank() {
  const body = document.querySelector('#detail .d-body'); if (!body) return;
  const old = body.querySelector('.d-rank'); const html = rankDetailHTML(st.detailId);
  if (old) old.outerHTML = html || ''; else if (html) { const ex = body.querySelector('.d-extra'); if (ex) ex.insertAdjacentHTML('beforebegin', html); }
}
const _renderDetailBody110 = renderDetailBody;
renderDetailBody = function (g) { _renderDetailBody110(g); refreshDetailRank(); };

document.addEventListener('click', e => {
  const t = e.target;
  const rg = t.closest('[data-rank]'); if (rg) { rank.sel = rg.dataset.rank; return paintRanking(); }
  if (t.closest('#rankRefresh')) { rank.at = Date.now(); return loadRanking(true); }
  if (t.closest('#rankLogin')) return api.steamConnect().then(x => { if (x.ok) { toast('Steam conectado'); loadRanking(true); } });
  if (t.closest('#recsRefresh')) { shop.recs = null; renderStore(); return loadRecs(true); }
});
Object.assign(I, { spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/></svg>' });


/* ================= Nexo 1.11 ================= */
Object.assign(I, {
  chevL: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  chevR: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  xbox: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M6.5 6.5c3 1.5 5.5 4.5 5.5 4.5s2.5-3 5.5-4.5M5 16c2-3.5 7-7.5 7-7.5s5 4 7 7.5"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8S10.5 3.5 8 4.5 9 8 12 8zm0 0s1.5-4.5 4-3.5S15 8 12 8z"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 19h16M5 15l4-5 4 3 6-8"/></svg>',
  medal: '<svg viewBox="0 0 24 24"><circle cx="12" cy="14" r="6"/><path d="M8.5 9 6 3h4l2 4 2-4h4l-2.5 6"/></svg>',
});
const arsTax = v => v * (1 + ((shop.data && shop.data.rate && shop.data.rate.iva) || 21) / 100 + (Number(st.settings.iibb) || 0) / 100);
const monthYear = ts => new Date(ts).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
const GIFT_STORES = { steam: 'Steam', epic: 'Epic', gog: 'GOG', ubisoft: 'Ubisoft', prime: 'Prime Gaming', itch: 'itch.io', ea: 'EA', battlenet: 'Battle.net', pc: 'PC' };
const storeTag = k => STORES[k] && STORES[k].logo ? storeLogo(k) : `<span class="tag-txt">${esc(GIFT_STORES[k] || k)}</span>`;

/* ---------- Historial de precios ---------- */
shop.pinfo = new Map();
let priceRecorded = null;
function recordPrices() {
  if (!shop.data || priceRecorded === shop.data) return;
  priceRecorded = shop.data;
  const all = [...shop.data.specials, ...shop.data.top, ...shop.data.news, ...(shop.wish || [])].filter(x => x.kind === 'steam' && x.final > 0 && x.currency === 'USD');
  api.priceRecord(all.map(x => ({ id: x.id, final: x.final, discount: x.discount || 0 })));
}
function priceVerdict(x, p) {
  if (!x.final) return null;
  const best = p && p.bestPct;
  if (best == null) return { k: 'none', t: 'Todavía no hay historial de este juego.', s: 'Nexo va anotando el precio cada vez que lo ve.' };
  const when = p.lowDate ? ` en ${monthYear(p.lowDate)}` : '';
  if (!x.discount && best >= 15) return { k: 'wait', t: `Esperá: llegó a tener -${best}%${when}.`, s: 'Si lo marcás como deseado, Nexo te avisa cuando baje.' };
  if (!x.discount) return { k: 'none', t: 'Casi nunca tiene descuentos grandes.', s: `El mejor fue -${best}%${when}.` };
  if (x.discount >= best - 2) return { k: 'best', t: 'Es el precio más bajo que tuvo.', s: `Nunca bajó más de -${Math.max(best, x.discount)}%. Buen momento para comprarlo.` };
  return { k: 'ok', t: `Buena oferta, pero llegó a -${best}%${when}.`, s: `Hoy está a -${x.discount}%.` };
}
function priceChart(h) {
  if (!h || h.length < 2) return '';
  const W = 520, H = 120, vals = h.map(p => p[1]), max = Math.max(...vals), min = Math.min(...vals) * 0.9;
  const t0 = Date.parse(h[0][0]), t1 = Math.max(Date.parse(h[h.length - 1][0]), Date.now()), span = Math.max(1, t1 - t0);
  const X = d => (Date.parse(d) - t0) / span * W, Y = v => H - 8 - (v - min) / Math.max(1e-9, max - min) * (H - 24);
  let path = `M0 ${Y(h[0][1])}`;
  h.forEach((p, i) => { if (i) path += ` H${X(p[0])} V${Y(p[1])}`; });
  path += ` H${W}`;
  return `<div class="pchart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path class="area" d="${path} V${H} H0 Z"/><path class="line" d="${path}"/></svg>
    <div class="pchart-x"><span>${new Date(t0).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}</span><span>Hoy</span></div></div>`;
}
async function openPriceSheet(id) {
  const x = shop.byId.get(id); if (!x) return api.steamOpen('store', id);
  const xb = xboxMatch(x.name);
  modal(`<div class="psheet">
    <div class="psheet-hero"><img src="${esc(x.img)}" alt=""></div>
    <h3>${esc(x.name)}</h3>
    <div class="psheet-price">${priceHTML(x)}${x.discount ? `<span class="off">-${x.discount}%</span>` : ''}</div>
    <div class="verdict" id="pVerdict"><div class="skel" style="height:54px"></div></div>
    <div id="pChart"></div>
    ${xb ? `<button class="xb-also" data-xopen="${esc(xb.id)}">${storeLogo('xbox')}<span>También en Xbox${xb.gp ? ' · <b>incluido en PC Game Pass</b>' : ''}</span><b>${xb.free ? 'Gratis' : ars(arsTax(xb.final))}</b></button>` : ''}
    <p class="pane-note" id="pSrc"></p>
    <div class="actions">
      <button class="btn btn-plain" data-wish="${esc(id)}">${I.heart}${shop.wished.has(id) ? 'Quitar de deseados' : 'Avisarme cuando baje'}</button>
      <button class="btn btn-primary" id="pSteam">${I.ext}Ver en Steam</button>
    </div></div>`, box => {
    box.querySelector('#pSteam').onclick = () => { closeModal(); api.steamOpen('store', id); };
  });
  const p = shop.pinfo.get(id) || await api.priceInfo(id);
  shop.pinfo.set(id, p);
  const v = priceVerdict(x, p), box = $('#pVerdict'); if (!box) return;
  box.outerHTML = v ? `<div class="verdict v-${v.k}" id="pVerdict">${v.k === 'best' ? I.check : v.k === 'wait' ? I.clock : I.chart}<div><b>${esc(v.t)}</b><small>${esc(v.s)}</small></div></div>` : '';
  $('#pChart').innerHTML = priceChart(p && p.history);
  $('#pSrc').textContent = p && p.source ? 'Mínimo histórico según CheapShark (todas las tiendas). El gráfico es lo que Nexo fue viendo en la tienda de Steam.' : '';
}
// Las tarjetas de la tienda abren la ficha de precio en vez de ir directo a Steam
document.addEventListener('click', e => {
  const so = e.target.closest('[data-sopen]'); if (!so || e.target.closest('[data-wish]')) return;
  e.stopImmediatePropagation(); e.preventDefault();
  openPriceSheet(so.dataset.sopen);
}, true);
// Marca de "mínimo histórico" en las ofertas y deseados
async function markLows(box) {
  const cards = [...box.querySelectorAll('.sitem[data-sopen]')].slice(0, 48);
  let i = 0;
  await Promise.all([0, 1].map(async () => {
    while (i < cards.length) {
      const c = cards[i++], id = c.dataset.sopen, x = shop.byId.get(id); if (!x || !x.discount) continue;
      let p = shop.pinfo.get(id);
      if (!p) { try { p = await api.priceInfo(id, true); } catch { p = null; } } // solo lo que ya está guardado: no consulta a CheapShark por cada tarjeta
      if (p && p.bestPct != null && x.discount >= p.bestPct - 2 && c.isConnected && !c.querySelector('.low')) c.querySelector('.sitem-img').insertAdjacentHTML('beforeend', '<span class="low">Mínimo histórico</span>');
    }
  }));
}

/* ---------- Gratis en todas las tiendas ---------- */
async function loadFree() { if (shop.freeLoading) return; shop.freeLoading = true; try { shop.free = await api.freebies(); } catch { shop.free = { ok: false, items: [] }; } shop.freeLoading = false; if (st.tab === 'store') renderStore(); }
function giftHTML(x, i) {
  const sub = [x.worth ? `Antes ${x.worth.replace('$', 'US$ ')}` : '', x.end ? untilTxt(x.end, 'Termina') : ''].filter(Boolean).join(' · ');
  return `<button class="sitem gift" data-ext="${esc(x.url)}" style="animation-delay:${Math.min(i, 24) * 22}ms">
    <div class="sitem-img"><img src="${esc(x.img)}" alt="" loading="lazy"><span class="src">${storeTag(x.store)}</span></div>
    <div class="sitem-body"><div class="sitem-name">${esc(x.name)}</div><div class="price"><b class="free">Gratis</b></div>${sub ? `<div class="sitem-sub">${esc(sub)}</div>` : ''}</div>
  </button>`;
}

/* ---------- Xbox y Game Pass ---------- */
shop.xsub = 'gp';
const normName = s => String(s || '').toLowerCase().replace(/[®™:’'.,!-]/g, '').replace(/\b(standard|estándar|edition|edición|pc|windows)\b/g, '').replace(/\s+/g, ' ').trim();
function xboxMatch(name) { const n = normName(name); return n && shop.xbox && shop.xbox.items.find(x => normName(x.name) === n) || null; }
async function loadXbox() { if (shop.xboxLoading) return; shop.xboxLoading = true; try { shop.xbox = await api.xboxStore(); } catch { shop.xbox = { ok: false, items: [] }; } shop.xboxLoading = false; if (st.tab === 'store') renderStore(); }
function xitemHTML(x, i) {
  const mine = st.settings.gamePass;
  if (mine && x.gp) return xitemHTML_gp(x, i);
  const price = mine && x.member ? `<s>${ars(arsTax(x.final))}</s><b>${ars(arsTax(x.member))}</b>` : x.free ? '<b class="free">Gratis</b>' : `${x.discount ? `<s>${ars(arsTax(x.initial))}</s>` : ''}<b>${ars(arsTax(x.final))}</b>`;
  const tags = [x.gp ? '<span class="gp">Game Pass</span>' : '', x.gpSoon ? '<span class="gp soon">Llega a Game Pass</span>' : '', x.gpLeaving ? '<span class="gp leave">Se va de Game Pass</span>' : ''].join('');
  return `<button class="sitem xitem" data-xopen="${esc(x.id)}" style="animation-delay:${Math.min(i, 24) * 22}ms">
    <div class="sitem-img"><img src="${esc(x.img)}" alt="" loading="lazy">${x.discount ? `<span class="off">-${x.discount}%</span>` : ''}<span class="src">${storeLogo('xbox')}</span></div>
    <div class="sitem-body">${tags ? `<div class="gp-tags">${tags}</div>` : ''}<div class="sitem-name">${esc(x.name)}</div><div class="price">${price}</div>
      ${mine && x.member ? `<div class="sitem-member">${I.xbox}Precio para miembros de Game Pass</div>` : x.member ? `<div class="sitem-member">${I.xbox}Con Game Pass: <b>${ars(arsTax(x.member))}</b></div>` : x.gp ? `<div class="sitem-member">${I.xbox}Gratis con PC Game Pass</div>` : ''}
      ${x.until ? `<div class="sitem-sub">${esc(untilTxt(x.until, 'Termina'))}</div>` : ''}</div>
  </button>`;
}
const XSUBS = [['gp', 'Game Pass', x => x.gp], ['sale', 'En oferta', x => x.discount > 0], ['soon', 'Llegan a Game Pass', x => x.gpSoon], ['leaving', 'Se van de Game Pass', x => x.gpLeaving]];

/* ---------- La tienda con todo junto ---------- */
const _renderStore111 = renderStore;
renderStore = function () {
  const sec = shop.sec;
  if (sec === 'free' || sec === 'xbox') shop.sec = 'specials'; // la base no conoce estas secciones
  _renderStore111();
  shop.sec = sec;
  const box = $('#storeView'); if (!box || !shop.data) return;
  recordPrices();
  if (!shop.free && !shop.freeLoading) loadFree();
  if (!shop.xbox && !shop.xboxLoading) loadXbox();
  const seg = box.querySelector('.store-seg');
  if (seg) {
    // "Gratis en Epic" pasa a ser "Gratis" (todas las tiendas) y se suma Xbox
    const ep = seg.querySelector('[data-ssec="epic"]');
    const freeN = shop.free ? mergedFree().length : (shop.data.epic || []).length;
    if (ep) { ep.dataset.ssec = 'free'; ep.innerHTML = `${I.gift}Gratis<span class="n">${freeN}</span>`; }
    if (!seg.querySelector('[data-ssec="xbox"]')) { const b = document.createElement('button'); b.dataset.ssec = 'xbox'; b.innerHTML = `${I.xbox}Xbox${shop.xbox ? `<span class="n">${shop.xbox.items.length}</span>` : ''}`; seg.querySelector('[data-ssec="wish"]').before(b); }
    seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.ssec === shop.sec || (shop.sec === 'epic' && b.dataset.ssec === 'free')));
  }
  const grid = box.querySelector('.sgrid'); if (!grid) return;
  const searching = !!shop.q.trim();
  if (searching) { xboxSearchInto(box); return; }
  if (shop.sec === 'free' || shop.sec === 'epic') {
    box.querySelectorAll('.empty, .notice').forEach(x => x.remove());
    const list = mergedFree();
    grid.innerHTML = list.map((x, i) => x.kind === 'gift' ? giftHTML(x, i) : sitemHTML(x, i)).join('') || '<div class="pane-note">Buscando juegos gratis…</div>';
    grid.insertAdjacentHTML('afterend', '<p class="pane-note">Juegos que regalan Steam, Epic, GOG, Prime Gaming y otras tiendas por tiempo limitado. Lista de GamerPower. Nexo te avisa cuando aparece uno nuevo.</p>');
  } else if (shop.sec === 'xbox') {
    box.querySelectorAll('.empty, .notice').forEach(x => x.remove());
    const x = shop.xbox;
    const sub = XSUBS.find(s => s[0] === shop.xsub) || XSUBS[0];
    const items = x ? x.items.filter(sub[2]).sort((a, b) => shop.xsub === 'sale' ? b.discount - a.discount : 0) : [];
    grid.insertAdjacentHTML('beforebegin', `<div class="xsub">${XSUBS.map(([k, n, f]) => `<button class="chip ${shop.xsub === k ? 'on' : ''}" data-xsub="${k}">${n}${x ? `<span class="n">${x.items.filter(f).length}</span>` : ''}</button>`).join('')}</div>`);
    grid.innerHTML = !x ? Array.from({ length: 8 }, () => '<div class="sitem skeleton"><div class="sitem-img"></div></div>').join('') : items.map(xitemHTML).join('');
    grid.insertAdjacentHTML('afterend', `<p class="pane-note">Precios de la tienda de Xbox para Argentina, con IVA ${(shop.data.rate && shop.data.rate.iva) || 21}%${Number(st.settings.iibb) ? ` e Ingresos Brutos ${String(st.settings.iibb).replace('.', ',')}%` : ''} que cobra el banco. Los juegos con Game Pass se juegan gratis mientras tengas la suscripción.</p>`);
    if (x && !x.ok) grid.innerHTML = `<div class="notice">${I.info}<div>No se pudo conectar con la tienda de Xbox. Probá de nuevo en un rato.</div></div>`;
  } else if (shop.sec === 'specials' || shop.sec === 'wish') markLows(box);
  box.querySelectorAll('.sitem-img img').forEach(img => img.addEventListener('error', () => img.remove(), { once: true }));
};
function mergedFree() {
  const epic = shop.data ? shop.data.epic || [] : [];
  const seen = new Set(epic.map(x => normName(x.name)));
  return [...epic, ...((shop.free && shop.free.items) || []).filter(x => !seen.has(normName(x.name)))];
}
let xsT = 0;
async function xboxSearchInto(box) {
  const q = shop.q.trim(); if (!q) return;
  let wrap = box.querySelector('#xbResults');
  if (!wrap) { box.insertAdjacentHTML('beforeend', '<div id="xbResults"></div>'); wrap = box.querySelector('#xbResults'); }
  if (shop.xq && shop.xq.q === q) return paintX(wrap, shop.xq.items);
  clearTimeout(xsT);
  xsT = setTimeout(async () => { const r = await api.xboxSearch(q); shop.xq = { q, items: r.items || [] }; const w = $('#xbResults'); if (w && shop.q.trim() === q) paintX(w, shop.xq.items); }, 350);
}
function paintX(wrap, items) {
  wrap.innerHTML = items.length ? `<h3 class="pane-sub">${storeLogo('xbox')} En la tienda de Xbox</h3><div class="sgrid">${items.map(xitemHTML).join('')}</div>` : '';
}
document.addEventListener('click', e => {
  const t = e.target;
  const xo = t.closest('[data-xopen]'); if (xo) { api.xboxOpen(xo.dataset.xopen); return toast('Abriendo en la tienda de Xbox', I.ext); }
  const xs = t.closest('[data-xsub]'); if (xs) { shop.xsub = xs.dataset.xsub; return renderStore(); }
  const ss = t.closest('[data-ssec="free"], [data-ssec="xbox"]'); if (ss) { e.stopImmediatePropagation(); shop.sec = ss.dataset.ssec; return renderStore(); }
}, true);

/* ---------- Cazador de logros (en Actividad) ---------- */
const hunt = { data: null, loading: false };
async function loadHunter(force) {
  if (hunt.loading) return; hunt.loading = true; paintHunter();
  try { hunt.data = await api.achHunter(force); } catch { hunt.data = { status: 'error' }; }
  hunt.loading = false; paintHunter();
}
function paintHunter() {
  const box = $('#huntBox'); if (!box) return;
  const d = hunt.data;
  if (!d) { box.innerHTML = `<div class="hunt-grid">${'<div class="skel" style="height:150px"></div>'.repeat(3)}</div><p class="pane-note">Revisando los logros de tus juegos de Steam…</p>`; return; }
  if (d.status === 'private') { box.innerHTML = `<p class="pane-note">Tus logros de Steam están privados. Cambialo en Steam → Perfil → Privacidad → "Detalles del juego: Público".</p>`; return; }
  if (d.status !== 'ok') { box.innerHTML = `<p class="pane-note">${d.status === 'none' ? 'Jugá un rato a algún juego de Steam con logros y volvé.' : 'No se pudieron revisar los logros. Probá de nuevo en un rato.'}</p>`; return; }
  const ach = a => `<div class="h-ach">${a.icon ? `<img src="${esc(a.icon)}" alt="">` : '<i></i>'}<div><b>${esc(a.name)}</b><small>${esc(a.desc || '')}</small></div>${a.percent != null ? `<span>${a.percent.toFixed(a.percent < 10 ? 1 : 0).replace('.', ',')}%</span>` : ''}</div>`;
  box.innerHTML = `
    <div class="hunt-stats"><div><b>${d.unlocked}</b><span>logros de ${d.total}</span></div><div><b>${d.thisYear}</b><span>este año</span></div><div><b>${d.perfect.length}</b><span>juegos al 100%</span></div></div>
    <h4 class="hunt-h">Los tenés cerca</h4>
    <div class="hunt-grid">${d.near.slice(0, 6).map((g, i) => `<button class="hunt-card" data-open="${esc(g.id)}" style="--d:${i * 50}ms">
      <div class="hunt-top"><img src="https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appId}/header.jpg" alt=""><div><b>${esc(g.name)}</b><small>${g.unlocked} de ${g.total} · ${Math.round(g.pct * 100)}%</small></div></div>
      <div class="hunt-bar"><i style="width:${g.pct * 100}%"></i></div>
      <span class="hunt-l">Los más fáciles que te faltan</span>${g.next.map(ach).join('')}
    </button>`).join('')}</div>
    ${d.rare.length ? `<h4 class="hunt-h">Tus más raros</h4><div class="rare-row">${d.rare.slice(0, 6).map(a => `<div class="rare" title="${esc(a.desc || '')}">${a.icon ? `<img src="${esc(a.icon)}" alt="">` : ''}<b>${esc(a.name)}</b><small>${esc(a.game)}</small><span>Lo tiene el ${a.percent.toFixed(1).replace('.', ',')}% de los jugadores</span></div>`).join('')}</div>` : ''}`;
  box.querySelectorAll('.hunt-top img').forEach(i => i.addEventListener('error', () => { i.style.visibility = 'hidden'; }));
}
const _loadActivity111 = loadActivity;
loadActivity = async function () {
  await _loadActivity111();
  if (st.tab !== 'activity') return;
  const v = $('#activityView');
  const head = v.querySelector('.pane-head');
  if (head && !$('#wrapBtn')) head.insertAdjacentHTML('beforeend', `<button class="btn btn-primary wrap-btn" id="wrapBtn">${I.replay}Replay ${new Date().getFullYear()}</button>`);
  const news = [...v.querySelectorAll('.sec-title')].find(h => /Novedades/.test(h.textContent));
  if (!$('#huntBox')) {
    const html = `<h3 class="sec-title">Cazador de logros<span>Lo que tenés más cerca de completar en Steam</span><button class="link" id="huntRefresh">Actualizar</button></h3><div id="huntBox"></div>`;
    if (news) news.insertAdjacentHTML('beforebegin', html); else v.insertAdjacentHTML('beforeend', html);
  }
  paintHunter();
  if (!hunt.data && !hunt.loading) loadHunter();
};

/* ---------- Resumen del año ---------- */
const wrap = { open: false, i: 0, slides: [] };
const H = m => Math.round(m / 6) / 10;
const fmtH = m => m < 60 ? `${m} min` : `${H(m).toLocaleString('es-AR')} h`;
const WEEKDAYS = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
async function openWrap() {
  if (wrap.open) return;
  wrap.open = true; wrap.i = 0;
  const el = document.createElement('div'); el.id = 'wrap'; el.className = 'wrap';
  el.innerHTML = `<div class="wrap-bg"></div><div class="wrap-stage"><div class="wrap-load"><div class="spin"></div>Armando tu resumen…</div></div>`;
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  let y; try { y = await api.yearSummary(); } catch { y = null; }
  if (!wrap.open) return;
  if (!y) { el.querySelector('.wrap-stage').innerHTML = '<div class="wrap-load">No se pudo armar el resumen.</div>'; return; }
  wrap.slides = buildSlides(y);
  el.querySelector('.wrap-stage').innerHTML = `${wrap.slides.map((s, i) => `<section class="wslide" data-i="${i}">${s}</section>`).join('')}
    <div class="wrap-dots">${wrap.slides.map((_, i) => `<i data-wi="${i}"></i>`).join('')}</div>
    <button class="wrap-nav prev" data-wgo="-1" aria-label="Anterior">${I.chevL}</button><button class="wrap-nav next" data-wgo="1" aria-label="Siguiente">${I.chevR}</button>
    <button class="wrap-close" id="wrapClose" aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
  wrapGo(0);
}
function buildSlides(y) {
  const yr = y.year, out = [];
  const nexoDays = y.since ? Math.max(1, Math.round((Date.now() - y.since) / 864e5)) : 0;
  out.push(`<div class="w-kicker">Nexo</div><h1 class="w-big">Tu ${yr}</h1><p class="w-lead">Lo que jugaste este año, en un par de pantallas.</p><p class="w-hint">Usá las flechas, la rueda o el joystick para avanzar</p>`);
  if (y.steam) out.push(`<div class="w-kicker">En Steam</div><h2 class="w-num" data-count="${y.steam.playedThisYear}">0</h2><p class="w-lead">juegos abriste este año, de los ${y.steam.owned} que tenés.</p>
    ${y.steam.fav ? `<div class="w-card"><img src="https://cdn.cloudflare.steamstatic.com/steam/apps/${y.steam.fav.appId}/header.jpg" alt=""><div><small>Tu juego de siempre</small><b>${esc(y.steam.fav.name)}</b><span>${fmtH(y.steam.fav.min)} en total</span></div></div>` : ''}
    <p class="w-foot">En total, ${Math.round(y.steam.foreverMin / 60).toLocaleString('es-AR')} horas en Steam desde que tenés la cuenta.</p>`);
  if (y.total) {
    const busyDay = y.byWeekday.indexOf(Math.max(...y.byWeekday)), busyMonth = y.byMonth.indexOf(Math.max(...y.byMonth));
    out.push(`<div class="w-kicker">Medido por Nexo</div><h2 class="w-num" data-count="${H(y.total)}" data-dec="1">0</h2><p class="w-lead">horas jugadas${nexoDays < 330 ? ` desde el ${new Date(y.since).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}` : ''}, en ${y.daysPlayed} ${y.daysPlayed === 1 ? 'día' : 'días'} y ${y.gamesCount} ${y.gamesCount === 1 ? 'juego' : 'juegos'}.</p>
      <div class="w-facts"><div><b>${y.bestStreak}</b><span>${y.bestStreak === 1 ? 'día' : 'días'} seguidos, tu mejor racha</span></div><div><b>${y.bigDay ? fmtH(y.bigDay.min) : '–'}</b><span>tu día más largo${y.bigDay ? `, el ${new Date(y.bigDay.day + 'T12:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}` : ''}</span></div><div><b>${y.daysPlayed > 6 ? WEEKDAYS[busyDay] : MONTHS[busyMonth]}</b><span>${y.daysPlayed > 6 ? 'el día que más jugás' : 'tu mes con más horas'}</span></div></div>`);
  }
  if (y.top.length) out.push(`<div class="w-kicker">Tu top ${y.top.length}</div><div class="w-top">${y.top.map((g, i) => `<div class="w-row" style="--d:${200 + i * 140}ms"><span class="w-pos">${i + 1}</span>${g.cover ? `<img src="${esc(g.cover)}" alt="">` : '<i></i>'}<b>${esc(g.name)}</b><span>${fmtH(g.min)}</span></div>`).join('')}</div>`);
  if (y.ach) out.push(`<div class="w-kicker">Logros</div><h2 class="w-num" data-count="${y.ach.thisYear}">0</h2><p class="w-lead">logros desbloqueaste este año${y.ach.perfect ? `, y tenés ${y.ach.perfect} ${y.ach.perfect === 1 ? 'juego' : 'juegos'} al 100%` : ''}.</p>
    ${y.ach.rarest ? `<div class="w-card rare-card">${y.ach.rarest.icon ? `<img class="sq" src="${esc(y.ach.rarest.icon)}" alt="">` : ''}<div><small>El más raro que tenés</small><b>${esc(y.ach.rarest.name)}</b><span>${esc(y.ach.rarest.game)} · solo el ${y.ach.rarest.percent.toFixed(1).replace('.', ',')}% lo tiene</span></div></div>` : ''}`);
  if (rank.data && rank.data.status === 'ok' && rank.data.games.length) {
    const firsts = rank.data.games.filter(g => g.myPos === 1).slice(0, 4);
    out.push(`<div class="w-kicker">Con tus amigos</div><h2 class="w-num" data-count="${rank.data.firsts}">0</h2><p class="w-lead">juegos donde sos el que más horas tiene de tu grupo.</p><div class="w-chips">${firsts.map(g => `<span>🥇 ${esc(g.name)}</span>`).join('')}</div>`);
  }
  const fav = y.top[0] || (y.steam && y.steam.fav);
  out.push(`<div class="w-final"><div class="w-kicker">Nexo · ${yr}</div><h2>Tu año en juegos</h2>
    <div class="w-grid">${y.steam ? `<div><b>${y.steam.playedThisYear}</b><span>juegos abiertos</span></div>` : ''}${y.total ? `<div><b>${fmtH(y.total)}</b><span>medidas por Nexo</span></div>` : ''}${y.ach ? `<div><b>${y.ach.thisYear}</b><span>logros</span></div>` : ''}${fav ? `<div><b class="sm">${esc(fav.name)}</b><span>tu juego</span></div>` : ''}</div>
    <div class="w-actions"><button class="btn btn-primary" id="wrapSave">${I.download}Guardar imagen</button><button class="btn btn-plain" id="wrapClose2">Cerrar</button></div></div>`);
  return out;
}
function wrapGo(i) {
  const el = $('#wrap'); if (!el || !wrap.slides.length) return;
  wrap.i = Math.max(0, Math.min(wrap.slides.length - 1, i));
  el.querySelectorAll('.wslide').forEach((s, k) => { s.classList.toggle('on', k === wrap.i); s.classList.toggle('past', k < wrap.i); });
  el.querySelectorAll('.wrap-dots i').forEach((d, k) => d.classList.toggle('on', k === wrap.i));
  el.querySelector('.prev').disabled = wrap.i === 0; el.querySelector('.next').disabled = wrap.i === wrap.slides.length - 1;
  el.querySelector('.wrap-bg').style.setProperty('--h', (wrap.i * 47) % 360);
  // Los números cuentan hacia arriba al aparecer
  const cur = el.querySelector(`.wslide[data-i="${wrap.i}"] [data-count]`);
  if (cur && !cur.dataset.done) {
    cur.dataset.done = 1;
    const to = Number(cur.dataset.count), dec = cur.dataset.dec ? 1 : 0, t0 = performance.now(), dur = reduced() ? 1 : 1100;
    const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); cur.textContent = (to * e).toLocaleString('es-AR', { maximumFractionDigits: dec, minimumFractionDigits: 0 }); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const f = el.querySelector(`.wslide[data-i="${wrap.i}"] button`) || el.querySelector('.next:not([disabled])') || el.querySelector('#wrapClose');
  if (pad.active && f) padFocus(f);
}
function closeWrap() { const el = $('#wrap'); if (!el) return; wrap.open = false; el.classList.remove('in'); setTimeout(() => el.remove(), 350); }
async function saveWrap() {
  const el = $('#wrap'); el.classList.add('shooting');
  await new Promise(r => setTimeout(r, 120));
  const f = await api.saveShot(`Nexo ${new Date().getFullYear()}`);
  el.classList.remove('shooting');
  if (f) toast('Imagen guardada en Imágenes › Nexo', I.check);
}
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#wrapBtn')) return openWrap();
  if (t.closest('#huntRefresh')) return loadHunter(true);
  if (!wrap.open) return;
  if (t.closest('#wrapClose, #wrapClose2')) return closeWrap();
  if (t.closest('#wrapSave')) return saveWrap();
  const g = t.closest('[data-wgo]'); if (g) return wrapGo(wrap.i + Number(g.dataset.wgo));
  const d = t.closest('[data-wi]'); if (d) return wrapGo(Number(d.dataset.wi));
});
addEventListener('keydown', e => {
  if (!wrap.open) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeWrap(); }
  else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); wrapGo(wrap.i + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); wrapGo(wrap.i - 1); }
}, true);
addEventListener('wheel', e => { if (!wrap.open || wrap.wheelT > Date.now()) return; wrap.wheelT = Date.now() + 600; wrapGo(wrap.i + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
// Joystick dentro del resumen
const _padRoot111 = padRoot;
padRoot = function () { return wrap.open && $('#wrap') ? $('#wrap') : _padRoot111(); };
const _padPress111 = padPress;
padPress = function (btn) {
  if (wrap.open) {
    if (btn === 1 || btn === 8) return closeWrap();
    if (btn === 15 || btn === 5 || btn === 7) return wrapGo(wrap.i + 1);
    if (btn === 14 || btn === 4 || btn === 6) return wrapGo(wrap.i - 1);
    if (btn === 0) { const el = document.activeElement; if (el && el.closest('#wrap') && el.tagName === 'BUTTON') el.click(); else wrapGo(wrap.i + 1); }
    return;
  }
  return _padPress111(btn);
};
// En diciembre, la primera vez que abrís Actividad te ofrece el resumen
setTimeout(() => { if (new Date().getMonth() === 11 && !localStorage.getItem('wrap-' + new Date().getFullYear())) { localStorage.setItem('wrap-' + new Date().getFullYear(), '1'); toast(`Ya está tu Replay ${new Date().getFullYear()}: entrá a Actividad para verlo`, I.spark); } }, 8000);

/* ---------- Interruptor "Game Pass": si lo tenés, la tienda te muestra lo que ya está incluido ---------- */
function xitemHTML_gp(x, i) {
  return `<button class="sitem xitem in-gp" data-xopen="${esc(x.id)}" style="animation-delay:${Math.min(i, 24) * 22}ms">
    <div class="sitem-img"><img src="${esc(x.img)}" alt="" loading="lazy"><span class="src">${storeLogo('xbox')}</span></div>
    <div class="sitem-body">${x.gpLeaving ? '<div class="gp-tags"><span class="gp leave">Se va de Game Pass</span></div>' : ''}<div class="sitem-name">${esc(x.name)}</div>
      <div class="price"><b class="free">Incluido en tu Game Pass</b></div><div class="sitem-sub">Sin Game Pass: ${x.free ? 'gratis' : ars(arsTax(x.final))}</div></div>
  </button>`;
}
function gpSwitchHTML() {
  const on = !!st.settings.gamePass;
  return `<button class="gp-switch ${on ? 'on' : ''}" id="gpSwitch" role="switch" aria-checked="${on}" title="${on ? 'Tenés Game Pass: Nexo te marca lo que ya está incluido' : 'Activalo si tenés PC Game Pass o Game Pass Ultimate'}">
    ${I.xbox}<span>Game Pass</span><i class="toggle ${on ? 'on' : ''}"></i></button>`;
}
const _renderStore111gp = renderStore;
renderStore = function () {
  _renderStore111gp();
  const box = $('#storeView'); if (!box || !shop.data) return;
  const head = box.querySelector('.pane-head');
  if (head && !$('#gpSwitch')) { const r = head.querySelector('#storeRefresh'); r ? r.insertAdjacentHTML('beforebegin', gpSwitchHTML()) : head.insertAdjacentHTML('beforeend', gpSwitchHTML()); }
  // Con Game Pass activado, los juegos de Steam que ya están incluidos llevan una marca
  if (st.settings.gamePass && shop.xbox) box.querySelectorAll('.sitem[data-sopen]').forEach(c => {
    const x = shop.byId.get(c.dataset.sopen); const m = x && xboxMatch(x.name);
    if (m && m.gp && !c.querySelector('.in-gp-tag')) c.querySelector('.sitem-img').insertAdjacentHTML('beforeend', `<span class="in-gp-tag">${I.xbox}En tu Game Pass</span>`);
  });
};
document.addEventListener('click', async e => {
  const b = e.target.closest('#gpSwitch'); if (!b) return;
  const on = !st.settings.gamePass;
  st.settings = await api.settings({ gamePass: on });
  toast(on ? 'Game Pass activado: te marcamos lo que ya tenés incluido' : 'Game Pass desactivado', I.xbox);
  renderStore();
  if (pad.active) padFocus($('#gpSwitch'));
});
// En la ficha de precio de Steam, si ya lo tenés con Game Pass, avisa
const _openPriceSheet111 = openPriceSheet;
openPriceSheet = async function (id) {
  await _openPriceSheet111(id);
  const x = shop.byId.get(id), m = x && xboxMatch(x.name), also = document.querySelector('.xb-also');
  if (also && m && m.gp && st.settings.gamePass) { also.classList.add('mine'); also.querySelector('span').innerHTML = '<b>Ya lo tenés con tu Game Pass</b> · jugalo desde la app de Xbox sin comprarlo'; also.querySelector(':scope > b').textContent = 'Incluido'; }
};


/* ================= Nexo 1.12: tienda por plataforma, todo mezclado y con filtros ================= */
const PLATS = [['steam', 'Steam'], ['xbox', 'Xbox'], ['epic', 'Epic Games'], ['ea', 'EA'], ['ubisoft', 'Ubisoft'], ['rockstar', 'Rockstar Games']];
const LISTS = [['specials', 'Ofertas'], ['recs', 'Te puede gustar'], ['top', 'Más vendidos'], ['news', 'Novedades'], ['free', 'Gratis'], ['wish', 'Deseados']];
const PUBS = { ea: 'Electronic Arts', ubisoft: 'Ubisoft', rockstar: 'Rockstar Games' };
shop.src = {}; shop.srcLoading = {}; shop.pubTag = new Map(); shop.genres = new Map();
shop.f = { pf: 'all', genre: 'all', sort: 'rel', price: 'all', disc: false, hideOwned: false };
if (!LISTS.some(l => l[0] === shop.sec) && !String(shop.sec).startsWith('p:')) shop.sec = 'specials';

// Carga perezosa de cada fuente (cada una tiene su propio caché en Nexo)
function src(key) {
  if (shop.src[key] || shop.srcLoading[key]) return shop.src[key] || null;
  shop.srcLoading[key] = true;
  const job = {
    'steam-top': () => api.steamList({ filter: 'topsellers', count: 60 }),
    'steam-sale': () => api.steamList({ specials: 1, filter: 'topsellers', count: 60 }),
    'pub-ea': () => api.steamList({ publisher: PUBS.ea, filter: 'topsellers', count: 50 }),
    'pub-ubisoft': () => api.steamList({ publisher: PUBS.ubisoft, filter: 'topsellers', count: 50 }),
    'pub-rockstar': () => api.steamList({ publisher: PUBS.rockstar, filter: 'topsellers', count: 30 }),
    'deals-epic': () => api.storeDeals(25),
    'sale-ea': () => api.steamList({ publisher: PUBS.ea, specials: 1, count: 50 }),
    'sale-ubisoft': () => api.steamList({ publisher: PUBS.ubisoft, specials: 1, count: 50 }),
    'sale-rockstar': () => api.steamList({ publisher: PUBS.rockstar, specials: 1, count: 30 }),
    'new-ea': () => api.steamList({ publisher: PUBS.ea, sort: 'new', count: 30 }),
    'new-ubisoft': () => api.steamList({ publisher: PUBS.ubisoft, sort: 'new', count: 30 }),
    'new-rockstar': () => api.steamList({ publisher: PUBS.rockstar, sort: 'new', count: 20 }),
    'deals-ubisoft': () => api.storeDeals(13),
  }[key];
  (job ? job() : Promise.resolve({ items: [] })).catch(() => ({ ok: false, items: [] })).then(r => {
    shop.src[key] = r || { items: [] }; shop.srcLoading[key] = false;
    if (/^(pub|new|sale)-/.test(key)) for (const x of r.items || []) shop.pubTag.set(x.id, key.split('-')[1]);
    for (const x of r.items || []) if (x.kind === 'steam') shop.byId.set(x.id, x);
    if (st.tab === 'store') renderStore();
  });
  return null;
}
const HARDWARE = /^(steam (deck|machine|frame|controller|link)|valve index)/i;
const srcItems = key => ((src(key) || { items: [] }).items || []).filter(x => !HARDWARE.test(x.name));
const loadingAny = keys => keys.some(k => !shop.src[k]);

// La plataforma donde se compra cada juego
function pfOf(x) {
  if (x.kind === 'xbox') return 'xbox';
  if (x.kind === 'deal' || x.kind === 'gift') return x.store;
  if (x.kind === 'epic') return 'epic';
  return shop.pubTag.get(x.id) || 'steam';
}
const uid = x => (x.kind === 'steam' ? 's' : x.kind[0]) + ':' + x.id;
function uniq(list) { const seen = new Set(); return list.filter(x => x && !seen.has(uid(x)) && seen.add(uid(x))); }

// Los juegos de cada sección
function sectionItems(sec) {
  const d = shop.data || {};
  const xb = (shop.xbox && shop.xbox.items) || [];
  switch (sec) {
    case 'p:steam': return uniq([...(d.top || []), ...srcItems('steam-top'), ...(d.specials || []), ...srcItems('steam-sale'), ...(d.news || [])]);
    case 'p:xbox': return xb.filter((XSUBS.find(s => s[0] === shop.xsub) || XSUBS[0])[2]);
    case 'p:epic': return uniq([...(d.epic || []), ...((shop.free && shop.free.items) || []).filter(x => x.store === 'epic'), ...srcItems('deals-epic')]);
    case 'p:ea': return srcItems('pub-ea');
    case 'p:ubisoft': return uniq([...srcItems('pub-ubisoft'), ...srcItems('deals-ubisoft')]);
    case 'p:rockstar': return srcItems('pub-rockstar');
    case 'specials': return uniq([...(d.specials || []), ...srcItems('steam-sale'), ...['ea', 'ubisoft', 'rockstar'].flatMap(k => srcItems('pub-' + k).filter(x => x.discount > 0)),
      ...xb.filter(x => x.discount > 0), ...srcItems('deals-epic'), ...srcItems('deals-ubisoft')]);
    case 'recs': return (shop.recs && shop.recs.items) || [];
    case 'top': return uniq([...(d.top || []), ...srcItems('steam-top'), ...['ea', 'ubisoft', 'rockstar'].flatMap(k => srcItems('pub-' + k).slice(0, 12))]);
    case 'news': return d.news || [];
    case 'free': return mergedFree();
    case 'wish': return shop.wish || [];
  }
  return [];
}
const SEC_SOURCES = { specials: ['steam-sale', 'pub-ea', 'pub-ubisoft', 'pub-rockstar', 'deals-epic', 'deals-ubisoft'], top: ['steam-top', 'pub-ea', 'pub-ubisoft', 'pub-rockstar'],
  'p:steam': ['steam-top', 'steam-sale'], 'p:epic': ['deals-epic'], 'p:ea': ['pub-ea'], 'p:ubisoft': ['pub-ubisoft', 'deals-ubisoft'], 'p:rockstar': ['pub-rockstar'] };

/* ---------- Géneros ---------- */
const GENRE_RULES = [[/acci[oó]n|action/, 'Acción'], [/aventura|adventure/, 'Aventura'], [/\brol\b|role|rpg/, 'Rol'], [/estrategia|strategy/, 'Estrategia'], [/simula/, 'Simulación'],
  [/deporte|sport/, 'Deportes'], [/carrera|racing/, 'Carreras'], [/disparo|shooter/, 'Disparos'], [/indie/, 'Indie'], [/casual|family|familia/, 'Casual'], [/free to play/, 'Gratis para jugar'],
  [/lucha|fighting/, 'Lucha'], [/plataforma|platformer/, 'Plataformas'], [/puzzle|rompecabezas|trivia/, 'Puzzle'], [/masivo|massively/, 'Multijugador masivo'], [/terror|horror/, 'Terror'],
  [/card|cartas|board/, 'Cartas y mesa'], [/music|música/, 'Música']];
function normGenres(raw) {
  const out = new Set();
  for (const r of raw || []) { const s = String(r).toLowerCase(); for (const [re, n] of GENRE_RULES) if (re.test(s)) out.add(n); }
  return [...out];
}
function genresOf(x) {
  if (x.kind === 'xbox') return normGenres(x.genres);
  const sid = x.kind === 'steam' ? x.id : x.steamId;
  const g = sid && shop.genres.get(String(sid));
  return g ? g : null; // null = todavía no se sabe
}
let genreT = 0;
function wantGenres(items) {
  const ids = [...new Set(items.map(x => x.kind === 'steam' ? x.id : x.steamId).filter(id => id && !shop.genres.has(String(id))))].slice(0, 60);
  if (!ids.length || shop.genreBusy) return;
  clearTimeout(genreT);
  genreT = setTimeout(async () => {
    shop.genreBusy = true;
    try {
      const r = await api.steamGenres(ids);
      for (const [id, v] of Object.entries(r)) {
        shop.genres.set(id, normGenres(v.g));
        const pub = (v.pub || []).join(' ').toLowerCase();
        if (!shop.pubTag.has(id)) { if (/electronic arts/.test(pub)) shop.pubTag.set(id, 'ea'); else if (/ubisoft/.test(pub)) shop.pubTag.set(id, 'ubisoft'); else if (/rockstar/.test(pub)) shop.pubTag.set(id, 'rockstar'); }
      }
      for (const id of ids) if (!shop.genres.has(id)) shop.genres.set(id, []);
    } catch {}
    shop.genreBusy = false;
    if (st.tab === 'store') renderStore();
  }, 250);
}

/* ---------- Precio comparable en pesos (para ordenar y filtrar) ---------- */
function pesos(x) {
  const r = shop.data && shop.data.rate;
  if (x.kind === 'gift' || x.kind === 'epic') return 0;
  if (x.kind === 'xbox') return st.settings.gamePass && x.gp ? 0 : arsTax(st.settings.gamePass && x.member ? x.member : x.final);
  if (x.kind === 'deal') return r ? usdToArs(x.usd) : x.usd * 1000;
  if (!x.final) return 0;
  return x.currency === 'USD' && r ? usdToArs(x.final) : x.final;
}
const PRICE_OPTS = [['all', 'Cualquier precio'], ['0', 'Gratis'], ['5000', 'Hasta $ 5.000'], ['10000', 'Hasta $ 10.000'], ['20000', 'Hasta $ 20.000'], ['40000', 'Hasta $ 40.000']];
const SORT_OPTS = [['rel', 'Destacados'], ['disc', 'Mayor descuento'], ['asc', 'Más baratos'], ['desc', 'Más caros'], ['name', 'Nombre (A-Z)']];
const owned = x => { const sid = x.kind === 'steam' ? x.id : x.steamId; return !!(sid && byId('steam-' + sid)); };

function applyFilters(list, mixed) {
  const f = shop.f;
  let out = list.filter(x => {
    if (mixed && f.pf !== 'all' && pfOf(x) !== f.pf) return false;
    if (f.disc && !(x.discount > 0)) return false;
    if (f.price !== 'all') { const p = pesos(x); if (f.price === '0' ? p > 0 : p > Number(f.price)) return false; }
    if (f.hideOwned && owned(x)) return false;
    if (f.genre !== 'all') { const g = genresOf(x); if (!g || !g.includes(f.genre)) return false; }
    return true;
  });
  if (f.sort === 'disc') out = out.slice().sort((a, b) => (b.discount || 0) - (a.discount || 0));
  else if (f.sort === 'asc') out = out.slice().sort((a, b) => pesos(a) - pesos(b));
  else if (f.sort === 'desc') out = out.slice().sort((a, b) => pesos(b) - pesos(a));
  else if (f.sort === 'name') out = out.slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return out;
}

/* ---------- Tarjetas ---------- */
function dealHTML(x, i) {
  const r = shop.data && shop.data.rate;
  return `<button class="sitem deal" data-ext="${esc(x.url)}" style="animation-delay:${Math.min(i, 24) * 22}ms">
    <div class="sitem-img"><img src="${esc(x.img)}" alt="" loading="lazy">${x.discount ? `<span class="off">-${x.discount}%</span>` : ''}<span class="src">${storeTag(x.store)}</span></div>
    <div class="sitem-body"><div class="sitem-name">${esc(x.name)}</div>
      <div class="price"><s>US$ ${x.usdNormal.toFixed(2).replace('.', ',')}</s><b>US$ ${x.usd.toFixed(2).replace('.', ',')}</b></div>
      ${r ? `<div class="sitem-sub">≈ ${ars(usdToArs(x.usd))} con impuestos · precio de EE.UU.</div>` : ''}</div>
  </button>`;
}
function cardHTML(x, i) {
  if (x.kind === 'xbox') return xitemHTML(x, i);
  if (x.kind === 'gift') return giftHTML(x, i);
  if (x.kind === 'deal') return dealHTML(x, i);
  let h = sitemHTML(x, i);
  const pf = pfOf(x);
  // Los juegos de EA, Ubisoft y Rockstar que se compran en Steam llevan las dos marcas
  if (x.kind === 'steam' && pf !== 'steam') h = h.replace('<span class="wish', `<span class="pub-tag">${storeTag(pf)}</span><span class="wish`);
  return h;
}

/* ---------- La tienda ---------- */
renderStore = function () {
  const box = $('#storeView'); if (!box) return;
  if (!shop.data) { box.innerHTML = '<div class="pane-head"><div><h2>Tienda</h2><p>Cargando precios…</p></div></div><div class="sgrid">' + Array.from({ length: 8 }, () => '<div class="sitem skeleton"><div class="sitem-img"></div></div>').join('') + '</div>'; return; }
  const d = shop.data, r = d.rate, iibb = Number(st.settings.iibb) || 0;
  for (const l of [d.specials, d.top, d.news, shop.wish || [], (shop.results && shop.results.items) || []]) for (const x of l) if (x.kind === 'steam') shop.byId.set(x.id, x);
  recordPrices();
  if (!shop.free && !shop.freeLoading) loadFree();
  if (!shop.xbox && !shop.xboxLoading) loadXbox();
  if (shop.list === 'recs' && !shop.recs && !shop.recsLoading) loadRecs();
  sourcesFor(shop.list).forEach(src);
  const sec = shop.list, isPf = shop.plat !== 'all', searching = !!shop.q.trim();
  const mixed = !isPf;
  const taxLine = r ? `Precios finales en pesos, con IVA ${r.iva || 21}%${iibb ? ` e Ingresos Brutos ${String(iibb).replace('.', ',')}%` : ''}. Dólar ${ars(r.rate)} (ya con IVA) según ${esc(r.source)}, actualizado ${ago(r.updated).toLowerCase()}.` : 'No se pudo obtener la cotización del dólar: los precios se muestran en dólares.';
  const all = searching ? uniq([...((shop.results && shop.results.items) || []), ...((shop.xq && shop.xq.q === shop.q.trim() && shop.xq.items) || []), ...localMatches(shop.q)]) : itemsFor(sec, shop.plat);
  wantGenres(all);
  const items = applyFilters(all, mixed || searching);
  const grouped = (mixed || searching) && shop.f.pf === 'all' && shop.f.group !== false && items.length > 0 && new Set(items.map(pfOf)).size > 1;
  const count = k => itemsFor(k, shop.plat).length;
  // Plataformas que aparecen en esta sección (para los botones de filtro)
  const pfs = PLATS.map(p => p[0]).concat(['gog', 'prime', 'itch', 'pc']).map(k => [k, all.filter(x => pfOf(x) === k).length]).filter(p => p[1]);
  const genreList = [...new Set(all.flatMap(x => genresOf(x) || []))].sort((a, b) => a.localeCompare(b, 'es'));
  const f = shop.f;
  const active = (f.pf !== 'all' && (mixed || searching)) || f.genre !== 'all' || f.sort !== 'rel' || f.price !== 'all' || f.disc || f.hideOwned;
  const sel = (id, opts, val) => `<label class="fsel"><select id="${id}">${opts.map(([k, n]) => `<option value="${esc(k)}" ${k === val ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  const pfName = k => (PLATS.find(p => p[0] === k) || [k, GIFT_STORES[k] || k])[1];
  const plat = isPf ? shop.plat : null;

  box.innerHTML = `<div class="pane-head"><div><h2>Tienda</h2><p>${taxLine} <button class="link" id="storeTaxes">Configurar provincia</button></p></div>
      ${gpSwitchHTML()}<button class="btn btn-plain" id="storeRefresh" title="Volver a cargar precios">${I.undo}Actualizar</button></div>
    ${searching ? `<h3 class="pane-sub">Resultados para “${esc(shop.q.trim())}”</h3>` : `<div class="store-nav">
      <div class="seg store-seg pf-seg">${PLATS.map(([k, n]) => `<button class="${shop.plat === k ? 'on' : ''}" data-splat="${k}">${k === 'all' ? I.grid : storeLogo(k)}${n}</button>`).join('')}</div>
      <div class="seg store-seg">${listsFor(shop.plat).map(([k, n]) => `<button class="${sec === k ? 'on' : ''}" data-slist="${k}">${k === 'recs' ? I.spark : k === 'free' ? I.gift : k === 'wish' ? I.heart : k === 'gp' ? I.xbox : ''}${n}${shop.data && (k !== 'recs' || shop.recs) ? `<span class="n">${count(k)}</span>` : ''}</button>`).join('')}</div>
    </div>`}
    ${plat ? platBanner(plat) : ''}
    ${sec === 'gp' && plat === 'xbox' && !searching ? `<div class="xsub">${XSUBS.map(([k, n, fn]) => `<button class="chip ${shop.xsub === k ? 'on' : ''}" data-xsub="${k}">${n}${shop.xbox ? `<span class="n">${shop.xbox.items.filter(fn).length}</span>` : ''}</button>`).join('')}</div>` : ''}
    ${sec === 'recs' && !searching && shop.recs && shop.recs.seeds ? `<p class="pane-note recs-lead">Juegos que no tenés y se parecen a los que más jugás: ${shop.recs.seeds.slice(0, 4).map(n => `<b>${esc(n)}</b>`).join(', ')}. <button class="link" id="recsRefresh">Buscar otros</button></p>` : ''}
    <div class="filters">
      <div class="frow">
        ${sel('fGenre', [['all', genreList.length ? 'Todos los géneros' : 'Géneros…'], ...genreList.map(g => [g, g])], f.genre)}
        ${sel('fSort', SORT_OPTS, f.sort)}
        ${sel('fPrice', PRICE_OPTS, f.price)}
        <button class="chip ftog ${f.disc ? 'on' : ''}" data-ftog="disc">${I.check}Con descuento</button>
        <button class="chip ftog ${f.hideOwned ? 'on' : ''}" data-ftog="hideOwned">${I.check}Ocultar los que tengo</button>
        ${active ? `<button class="link" id="fClear">Limpiar filtros</button>` : ''}
        ${mixed || searching ? `<button class="chip ftog ${shop.f.group !== false ? 'on' : ''}" data-fgroup="1">${I.check}Separar por plataforma</button>` : ''}
        <span class="fcount">${items.length} ${items.length === 1 ? 'juego' : 'juegos'}</span>
      </div>
    </div>
    ${shop.searching ? '<p class="pane-note">Buscando…</p>' : ''}
    ${grouped ? groupsHTML(items) : ''}<div class="sgrid">${grouped ? '' : items.map(cardHTML).join('')}${!items.length && (loadingAny(sourcesFor(sec)) || (sec === 'recs' && !shop.recs) || (plat === 'xbox' && !shop.xbox)) ? Array.from({ length: 8 }, () => '<div class="sitem skeleton"><div class="sitem-img"></div></div>').join('') : ''}</div>
    ${!items.length && !loadingAny(sourcesFor(sec)) && !(sec === 'recs' && !shop.recs) && !(plat === 'xbox' && !shop.xbox) ? (sec === 'wish' && !all.length && !searching
      ? `<div class="empty">${I.heart}<h3>Todavía no tenés deseados</h3><p>Tocá el corazón de cualquier juego y Nexo te avisa cuando baje de precio.</p></div>`
      : `<div class="empty">${I.ghost}<h3>${active ? 'Ningún juego con esos filtros' : searching ? 'Sin resultados' : emptyTitle(sec, plat)}</h3><p>${active ? 'Probá sacando alguno.' : searching ? 'Probá con otro nombre.' : emptyText(sec, plat)}</p>${active ? '<button class="btn btn-plain" id="fClear2">Limpiar filtros</button>' : ''}</div>`) : ''}
    ${storeFootNote(plat === 'xbox' ? 'p:xbox' : plat && sec === 'specials' && !['epic', 'ubisoft'].includes(plat) ? '' : sec, searching)}`;
  box.querySelectorAll('.sitem-img img').forEach(img => img.addEventListener('error', () => { if (img.dataset.img2) { img.src = img.dataset.img2; img.dataset.img2 = ''; } else img.remove(); }, { once: true }));
  if (searching) xboxSearchInto2();
  if (sec === 'specials' || sec === 'wish') markLows(box);
  if (st.settings.gamePass && shop.xbox) box.querySelectorAll('.sitem[data-sopen]').forEach(c => {
    const x = shop.byId.get(c.dataset.sopen); const m = x && xboxMatch(x.name);
    if (m && m.gp && !c.querySelector('.in-gp-tag')) c.querySelector('.sitem-img').insertAdjacentHTML('beforeend', `<span class="in-gp-tag">${I.xbox}En tu Game Pass</span>`);
  });
};
function platBanner(k) {
  const notes = {
    steam: 'Más vendidos, ofertas y novedades de Steam, con el precio final en pesos.',
    xbox: 'Game Pass, EA Play y los precios de la tienda de Xbox para Argentina. Elegí tu plan arriba y te marcamos lo que ya tenés.',
    epic: 'Los gratis de la semana y las mejores ofertas de la tienda de Epic.',
    ea: 'Los juegos de EA que más se venden, con su precio en Steam. También los podés comprar en la app de EA.',
    ubisoft: 'Los juegos de Ubisoft con su precio en Steam, y las ofertas de la tienda de Ubisoft.',
    rockstar: 'GTA, Red Dead y el resto de Rockstar, con su precio en Steam. Se juegan con el Rockstar Games Launcher.',
  };
  return `<div class="plat-banner pb-${k}"><span class="pb-logo">${storeLogo(k)}</span><div><b>${esc(PLATS.find(p => p[0] === k)[1])}</b><small>${notes[k]}</small></div>
    <button class="btn btn-plain" data-pfopen="${k}">${I.ext}Abrir ${k === 'xbox' ? 'la app de Xbox' : k === 'ea' ? 'la app de EA' : k === 'ubisoft' ? 'Ubisoft Connect' : k === 'rockstar' ? 'el launcher' : esc(STORES[k].name)}</button></div>`;
}
function storeFootNote(sec, searching) {
  const n = [];
  if (sec === 'free') n.push('Juegos que regalan Steam, Epic, GOG, Prime Gaming y otras tiendas por tiempo limitado. Lista de GamerPower. Nexo te avisa cuando aparece uno nuevo.');
  if (sec === 'p:xbox' || searching) n.push(`Los precios de Xbox llevan IVA ${(shop.data.rate && shop.data.rate.iva) || 21}%${Number(st.settings.iibb) ? ` e Ingresos Brutos ${String(st.settings.iibb).replace('.', ',')}%` : ''}, que cobra el banco.`);
  if (['specials', 'p:epic', 'p:ubisoft'].includes(sec)) n.push('Las ofertas de Epic y de la tienda de Ubisoft vienen de CheapShark, con el precio de EE.UU.: en Argentina puede ser menor.');
  return n.length ? `<p class="pane-note">${n.join(' ')}</p>` : '';
}
let xs2T = 0;
function xboxSearchInto2() {
  const q = shop.q.trim(); if (!q || (shop.xq && shop.xq.q === q) || shop.xqBusy === q) return;
  clearTimeout(xs2T);
  xs2T = setTimeout(async () => { shop.xqBusy = q; const r = await api.xboxSearch(q); shop.xqBusy = null; shop.xq = { q, items: r.items || [] }; if (shop.q.trim() === q && st.tab === 'store') renderStore(); }, 350);
}
// Controles de los filtros
document.addEventListener('click', e => {
  const t = e.target;
  const pf = t.closest('[data-fpf]'); if (pf) { shop.f.pf = pf.dataset.fpf; return renderStore(); }
  const tg = t.closest('[data-ftog]'); if (tg) { shop.f[tg.dataset.ftog] = !shop.f[tg.dataset.ftog]; return renderStore(); }
  if (t.closest('#fClear, #fClear2')) { shop.f = { pf: 'all', genre: 'all', sort: 'rel', price: 'all', disc: false, hideOwned: false }; return renderStore(); }
  const po = t.closest('[data-pfopen]'); if (po) { api.openPlatform(po.dataset.pfopen); return toast(`Abriendo ${STORES[po.dataset.pfopen].name}`, I.ext); }
  const ss = t.closest('[data-ssec]'); if (ss && ss.closest('#storeView')) { e.stopImmediatePropagation(); shop.sec = ss.dataset.ssec; shop.f.pf = 'all'; renderStore(); $('#main').scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); return; }
}, true);
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#storeView')) return;
  if (t.id === 'fGenre') shop.f.genre = t.value; else if (t.id === 'fSort') shop.f.sort = t.value; else if (t.id === 'fPrice') shop.f.price = t.value; else return;
  renderStore();
  if (pad.active) padFocus($('#' + t.id));
});
// Al buscar, también se busca en Xbox
const _searchStore112 = searchStore;
searchStore = function (q) { shop.xq = null; return _searchStore112(q); };


/* ================= Nexo 1.12: "Todas", plan de Game Pass y EA Play ================= */
I.grid = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
PLATS.unshift(['all', 'Todas']);
SEC_SOURCES['p:all'] = ['steam-top', 'steam-sale', 'pub-ea', 'pub-ubisoft', 'pub-rockstar', 'deals-epic', 'deals-ubisoft'];
const _sectionItems112 = sectionItems;
sectionItems = function (sec) {
  if (sec !== 'p:all') return _sectionItems112(sec);
  const xb = (shop.xbox && shop.xbox.items) || [];
  return uniq(['p:steam', 'p:ea', 'p:ubisoft', 'p:rockstar', 'p:epic'].flatMap(k => _sectionItems112(k)).concat(xb));
};

// Planes: cada juego de Xbox dice qué suscripciones lo incluyen (los ids son los de la tienda de Microsoft)
const SUB = { essential: 'CFQ7TTC0K5DJ', premium: 'CFQ7TTC0P85B', pc: 'CFQ7TTC0KGQ8', console: 'CFQ7TTC0K6L8', ultimate: 'CFQ7TTC0KHS0', ea: 'CFQ7TTC0K5DH' };
const GP_PLANS = [
  ['', 'No tengo Game Pass', 'Te mostramos los precios normales'],
  ['essential', 'Game Pass Essential', 'Para jugar online, con un catálogo chico'],
  ['premium', 'Game Pass Premium', 'Un catálogo más grande de juegos'],
  ['pc', 'PC Game Pass', 'Todo el catálogo de PC, con los estrenos de Microsoft'],
  ['ultimate', 'Game Pass Ultimate', 'Todo el catálogo, con EA Play incluido'],
];
function gpPlan() { const s = st.settings; return s.gpPlan != null ? s.gpPlan : s.gamePass ? 'pc' : ''; }
const hasEAPlay = () => !!st.settings.eaPlay || gpPlan() === 'ultimate';
const planName = p => (GP_PLANS.find(x => x[0] === p) || GP_PLANS[0])[1];
// ¿Este juego de Xbox ya está en lo que pagás? Devuelve el nombre de la suscripción
function subFor(x) {
  if (!x) return null;
  const p = gpPlan(), subs = x.subs || [];
  if (p) {
    const ok = p === 'ultimate' ? x.gp || subs.some(s => s !== SUB.ea)
      : p === 'pc' ? x.gp || subs.includes(SUB.pc)
      : p === 'premium' ? subs.includes(SUB.premium) || subs.includes(SUB.essential)
      : subs.includes(SUB.essential);
    if (ok) return planName(p);
  }
  if (hasEAPlay() && (x.ea || subs.includes(SUB.ea))) return 'EA Play';
  return null;
}
const subShort = s => s === 'EA Play' ? 'EA Play' : 'Game Pass';

xitemHTML = function (x, i) {
  const sub = subFor(x), member = gpPlan() && x.member;
  if (sub) return `<button class="sitem xitem in-gp${sub === 'EA Play' ? ' in-ea' : ''}" data-xopen="${esc(x.id)}" style="animation-delay:${Math.min(i, 24) * 22}ms">
    <div class="sitem-img"><img src="${esc(x.img)}" alt="" loading="lazy"><span class="src">${storeLogo(sub === 'EA Play' ? 'ea' : 'xbox')}</span></div>
    <div class="sitem-body">${x.gpLeaving ? '<div class="gp-tags"><span class="gp leave">Se va de Game Pass</span></div>' : ''}<div class="sitem-name">${esc(x.name)}</div>
      <div class="price"><b class="free">Incluido</b></div><div class="sitem-member">${sub === 'EA Play' ? storeLogo('ea') : I.xbox}En tu ${esc(sub)}</div><div class="sitem-sub">Sin suscripción: ${x.free ? 'gratis' : ars(arsTax(x.final))}</div></div>
  </button>`;
  const price = member ? `<s>${ars(arsTax(x.final))}</s><b>${ars(arsTax(x.member))}</b>` : x.free ? '<b class="free">Gratis</b>' : `${x.discount ? `<s>${ars(arsTax(x.initial))}</s>` : ''}<b>${ars(arsTax(x.final))}</b>`;
  const tags = [x.gp ? '<span class="gp">PC Game Pass</span>' : '', x.ea ? '<span class="gp ea">EA Play</span>' : '', x.gpSoon ? '<span class="gp soon">Llega a Game Pass</span>' : '', x.gpLeaving ? '<span class="gp leave">Se va de Game Pass</span>' : ''].join('');
  // Si tenés un plan que no lo incluye, te decimos cuál sí
  const other = gpPlan() && (x.subs || []).length ? `<div class="sitem-member">${I.xbox}No está en tu plan${(x.subs || []).includes(SUB.ultimate) || x.gp ? ' · sí en Ultimate' : ''}</div>` : '';
  return `<button class="sitem xitem" data-xopen="${esc(x.id)}" style="animation-delay:${Math.min(i, 24) * 22}ms">
    <div class="sitem-img"><img src="${esc(x.img)}" alt="" loading="lazy">${x.discount ? `<span class="off">-${x.discount}%</span>` : ''}<span class="src">${storeLogo('xbox')}</span></div>
    <div class="sitem-body">${tags ? `<div class="gp-tags">${tags}</div>` : ''}<div class="sitem-name">${esc(x.name)}</div><div class="price">${price}</div>
      ${member ? `<div class="sitem-member">${I.xbox}Tu precio de miembro</div>` : x.member ? `<div class="sitem-member">${I.xbox}Con Game Pass: <b>${ars(arsTax(x.member))}</b></div>` : other}
      ${x.until ? `<div class="sitem-sub">${esc(untilTxt(x.until, 'Termina'))}</div>` : ''}</div>
  </button>`;
};
// Los chips de la sección Xbox siguen al plan elegido
XSUBS[0][2] = x => gpPlan() || hasEAPlay() ? !!subFor(x) : x.gp;
XSUBS.splice(1, 0, ['ea', 'EA Play', x => x.ea || (x.subs || []).includes(SUB.ea)]);
Object.defineProperty(XSUBS[0], 1, { get: () => gpPlan() || hasEAPlay() ? 'En tu suscripción' : 'PC Game Pass' });

// Precio para ordenar y filtrar: lo que ya pagás cuenta como gratis
const _pesos112 = pesos;
pesos = function (x) {
  if (x.kind === 'xbox') return subFor(x) ? 0 : arsTax(gpPlan() && x.member ? x.member : x.final);
  if (x.kind === 'steam' && shop.xbox) { const m = xboxMatch(x.name); if (m && subFor(m)) return 0; }
  return _pesos112(x);
};

// El botón de suscripciones (reemplaza al interruptor de antes)
gpSwitchHTML = function () {
  const p = gpPlan(), ea = !!st.settings.eaPlay, on = !!(p || ea);
  const label = p ? planName(p).replace('Game Pass ', 'GP ') + (ea && p !== 'ultimate' ? ' + EA Play' : '') : ea ? 'EA Play' : 'Suscripciones';
  return `<button class="gp-switch subs-btn ${on ? 'on' : ''}" id="subsBtn" aria-haspopup="true" title="Elegí qué suscripciones tenés">${p || !ea ? I.xbox : storeLogo('ea')}<span>${esc(label)}</span>${I.chevR}</button>`;
};
function openSubs() {
  if ($('#subsPop')) return closeSubs();
  const btn = $('#subsBtn'); if (!btn) return;
  const r = btn.getBoundingClientRect(), p = gpPlan(), ea = !!st.settings.eaPlay, ult = p === 'ultimate';
  const pop = document.createElement('div');
  pop.id = 'subsPop'; pop.className = 'pf-pop subs-pop';
  pop.style.top = (r.bottom + 8) + 'px'; pop.style.right = Math.max(12, innerWidth - r.right) + 'px';
  pop.innerHTML = `<div class="pf-head">${I.xbox}Game Pass</div>
    <div class="subs-list">${GP_PLANS.map(([k, n, d], i) => `<button class="subs-opt ${p === k ? 'on' : ''}" data-gpplan="${k}" style="animation-delay:${i * 30}ms"><i class="radio"></i><span><b>${esc(n)}</b><small>${esc(d)}</small></span></button>`).join('')}</div>
    <div class="pf-head">${storeLogo('ea')}EA Play</div>
    <button class="subs-opt ${ea || ult ? 'on' : ''} ${ult ? 'locked' : ''}" data-eaplay="1"><i class="toggle ${ea || ult ? 'on' : ''}"></i><span><b>Tengo EA Play</b><small>${ult ? 'Ya viene con tu Game Pass Ultimate' : 'Los juegos de EA incluidos te aparecen como tuyos'}</small></span></button>
    <p class="subs-note">Nexo te marca lo que ya está incluido y te muestra el precio de miembro.</p>`;
  document.body.appendChild(pop);
  btn.classList.add('open');
  if (pad.active) padFocus(pop.querySelector('.subs-opt.on') || pop.querySelector('.subs-opt'));
}
function closeSubs() {
  const p = $('#subsPop'); if (!p) return;
  const b = $('#subsBtn'); if (b) b.classList.remove('open');
  p.classList.add('out'); setTimeout(() => p.remove(), 180);
}
async function setSubs(patch, msg) {
  st.settings = await api.settings(patch);
  const keep = $('#subsPop'); if (keep) keep.remove();
  renderStore(); openSubs();
  toast(msg, I.xbox);
}
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#subsBtn')) { e.stopImmediatePropagation(); return openSubs(); }
  const pl = t.closest('[data-gpplan]');
  if (pl) { e.stopImmediatePropagation(); const k = pl.dataset.gpplan; return setSubs({ gpPlan: k, gamePass: !!k }, k ? `Listo: tenés ${planName(k)}` : 'Listo: sin Game Pass'); }
  const ea = t.closest('[data-eaplay]');
  if (ea) { e.stopImmediatePropagation(); if (gpPlan() === 'ultimate') return toast('EA Play ya viene con Game Pass Ultimate', I.check); const on = !st.settings.eaPlay; return setSubs({ eaPlay: on }, on ? 'Listo: tenés EA Play' : 'EA Play desactivado'); }
  if ($('#subsPop') && !t.closest('#subsPop')) closeSubs();
}, true);
addEventListener('keydown', e => { if (e.key === 'Escape') closeSubs(); });

// La tienda: marcas en los juegos de Steam que ya tenés con tu suscripción
const _renderStore112b = renderStore;
renderStore = function () {
  if ($('#subsPop') && !document.body.contains($('#subsBtn'))) closeSubs();
  _renderStore112b();
  const box = $('#storeView'); if (!box || !shop.data) return;
  box.querySelectorAll('.in-gp-tag').forEach(n => n.remove());
  if (!shop.xbox || !(gpPlan() || hasEAPlay())) return;
  box.querySelectorAll('.sitem[data-sopen]').forEach(c => {
    const x = shop.byId.get(c.dataset.sopen), s = x && subFor(xboxMatch(x.name));
    if (s) c.querySelector('.sitem-img').insertAdjacentHTML('beforeend', `<span class="in-gp-tag ${s === 'EA Play' ? 'ea' : ''}">${s === 'EA Play' ? storeLogo('ea') : I.xbox}En tu ${esc(subShort(s))}</span>`);
  });
};
// Ficha de precio de Steam
openPriceSheet = async function (id) {
  await _openPriceSheet111(id);
  const x = shop.byId.get(id), m = x && xboxMatch(x.name), s = subFor(m), also = document.querySelector('.xb-also');
  if (also && s) { also.classList.add('mine'); also.querySelector('span').innerHTML = `<b>Ya lo tenés con tu ${esc(s)}</b> · jugalo desde la app de ${s === 'EA Play' ? 'EA o de Xbox' : 'Xbox'} sin comprarlo`; also.querySelector(':scope > b').textContent = 'Incluido'; }
};

// Mando: el menú de suscripciones se maneja como los demás menús
const _padRoot112 = padRoot;
padRoot = function () { return $('#subsPop') || _padRoot112(); };
const _padBack112 = padBack;
padBack = function () { if ($('#subsPop')) { closeSubs(); return padFocus($('#subsBtn')); } return _padBack112(); };
PAD_ATTRS.push('data-gpplan', 'data-eaplay');


/* ================= Nexo 1.13: comparador de precios y Game Pass en "Sin instalar" ================= */
// Tiendas que informa CheapShark (Steam no: ese precio lo tenemos en pesos de la tienda argentina)
const SHARK = { '3': ['gmg', 'Green Man Gaming'], '7': ['gog', 'GOG'], '11': ['humble', 'Humble Store'], '13': ['ubisoft', 'Ubisoft Store'], '15': ['fanatical', 'Fanatical'], '25': ['epic', 'Epic Games Store'], '29': ['2game', '2Game'], '35': ['dreamgame', 'DreamGame'] };
function storeMark(k) {
  if (STORES[k] && STORES[k].logo) return `<span class="cmp-logo">${storeLogo(k)}</span>`;
  return `<span class="cmp-logo txt">${esc((SHARK[Object.keys(SHARK).find(i => SHARK[i][0] === k)] || [k, k])[1][0])}</span>`;
}
function compareRows(x, p) {
  const r = shop.data && shop.data.rate, rows = [];
  // Steam, con el precio argentino
  const steamArs = !x.final ? 0 : x.currency === 'USD' && r ? usdToArs(x.final) : x.final;
  rows.push({ k: 'steam', name: 'Steam', ars: steamArs, txt: x.final ? ars(steamArs) : 'Gratis', sub: x.discount ? `-${x.discount}% ahora` : 'Precio de Argentina', act: 'data-cmp-steam="1"' });
  // Xbox, con el precio argentino y tu suscripción
  const xb = xboxMatch(x.name);
  if (xb) {
    const sub = subFor(xb), v = sub ? 0 : arsTax(gpPlan() && xb.member ? xb.member : xb.final);
    rows.push({ k: 'xbox', name: 'Xbox', ars: v, txt: sub ? 'Incluido' : xb.free ? 'Gratis' : ars(v), sub: sub ? `En tu ${sub}` : xb.gp ? 'También está en PC Game Pass' : xb.discount ? `-${xb.discount}% ahora` : 'Precio de Argentina, con impuestos', act: `data-xopen="${esc(xb.id)}"`, mine: !!sub });
  }
  // Las demás tiendas (precio de EE.UU., en dólares)
  for (const d of (p && p.deals) || []) {
    const s = SHARK[d.store]; if (!s || !(d.price >= 0)) continue;
    const v = r ? usdToArs(d.price) : d.price * 1000;
    rows.push({ k: s[0], name: s[1], ars: v, usd: true, txt: d.price ? `≈ ${ars(v)}` : 'Gratis', sub: `US$ ${d.price.toFixed(2).replace('.', ',')}${d.retail > d.price ? ` · -${Math.round((1 - d.price / d.retail) * 100)}%` : ''} · precio de EE.UU.`, act: `data-ext="https://www.cheapshark.com/redirect?dealID=${encodeURIComponent(d.id)}"` });
  }
  rows.sort((a, b) => a.ars - b.ars);
  return rows;
}
function compareHTML(x, p) {
  const rows = compareRows(x, p);
  if (rows.length < 2) return '';
  const best = rows[0], local = rows.filter(r => !r.usd);
  // Las tiendas con precio de EE.UU. no se comparan directo: en Argentina suelen tener precio regional más bajo
  const winner = best.usd && local.length && local[0].ars <= best.ars * 1.35 ? local[0] : best;
  return `<div class="cmp"><div class="cmp-head">${I.chart}<b>Dónde conviene</b><small>${rows.length} tiendas</small></div>
    ${rows.map(r => `<button class="cmp-row ${r === winner ? 'best' : ''} ${r.mine ? 'mine' : ''}" ${r.act}>${storeMark(r.k)}<span class="cmp-name"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span>
      ${r === winner ? `<em>${r.mine ? 'Ya lo tenés' : 'Más barato'}</em>` : ''}<span class="cmp-price">${r.txt}</span></button>`).join('')}
    ${rows.some(r => r.usd) ? '<p class="cmp-note">Los precios con ≈ son de EE.UU. pasados a pesos con impuestos: en esas tiendas Argentina a veces tiene precio regional más bajo.</p>' : ''}</div>`;
}
const _openPriceSheet113 = openPriceSheet;
openPriceSheet = async function (id) {
  await _openPriceSheet113(id);
  const x = shop.byId.get(id), sheet = document.querySelector('.psheet'); if (!x || !sheet) return;
  const html = compareHTML(x, shop.pinfo.get(id));
  if (!html) return;
  const old = sheet.querySelector('.xb-also'); if (old) old.remove();
  sheet.querySelector('#pSrc').insertAdjacentHTML('beforebegin', html);
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-cmp-steam]')) { const b = $('#pSteam'); if (b) b.click(); }
});
PAD_ATTRS.push('data-cmp-steam');

/* ---------- "Sin instalar": los juegos de tu Game Pass ---------- */
own.gpMore = false;
function gpOwnedHTML() {
  const plan = gpPlan();
  if (!shop.xbox) { if (!shop.xboxLoading) loadXbox().then(() => st.tab === 'owned' && renderOwned()); return `<div class="own-sec"><h3 class="own-title">${I.xbox}Game Pass</h3><p class="pane-note">Cargando el catálogo…</p></div>`; }
  if (!plan && !hasEAPlay()) return `<div class="connect gp-connect">${storeLogo('xbox')}<div><h3>¿Tenés Game Pass o EA Play?</h3><p>Elegí tu plan y acá te aparecen todos los juegos que podés instalar sin pagar nada más.</p></div><button class="btn btn-primary" id="gpPick">${I.xbox}Elegir mi plan</button></div>`;
  const q = own.q.trim().toLowerCase();
  const installed = new Set(st.games.filter(g => /^xbox-/.test(g.id)).map(g => normName(g.name)));
  const list = shop.xbox.items.filter(x => subFor(x) && !x.gpSoon && !installed.has(normName(x.name)) && (!q || x.name.toLowerCase().includes(q)));
  const shown = own.gpMore || q ? list : list.slice(0, 24);
  const title = plan ? planName(plan) + (st.settings.eaPlay && plan !== 'ultimate' ? ' + EA Play' : '') : 'EA Play';
  const cards = shown.map((x, i) => ownedCard({ store: 'xbox', productId: x.id, pfn: '', name: x.name, cover: x.img, playtimeMin: 0 }, i).replace('Nunca jugado', x.gpLeaving ? 'Se va pronto de Game Pass' : `En tu ${esc(subShort(subFor(x)))}`)).join('');
  return `<div class="own-sec"><h3 class="own-title">${I.xbox}Con tu ${esc(title)}<span>${list.length}</span><button class="link" id="gpPick">Cambiar plan</button></h3>
    ${list.length ? `<div class="grid">${cards}</div>${list.length > shown.length ? `<button class="btn btn-plain own-more" id="gpMore">Ver los ${list.length} juegos</button>` : ''}` : `<p class="pane-note">${q ? 'Ningún juego con ese nombre.' : 'Tenés todo instalado.'}</p>`}</div>`;
}
const _renderOwned113 = renderOwned;
renderOwned = function () {
  _renderOwned113();
  const box = $('#ownedView'); if (!box) return;
  const head = box.querySelector('.pane-head');
  if (head) head.insertAdjacentHTML('afterend', gpOwnedHTML());
  // Las tapas del catálogo de Xbox: si alguna falla, se ve la inicial
  box.querySelectorAll('.own-sec [data-xinstall][data-pfn=""]').forEach(b => {
    const img = b.closest('.item').querySelector('img'); if (!img) return;
    img.addEventListener('load', () => img.classList.remove('loading'));
    img.addEventListener('error', () => { img.insertAdjacentHTML('afterend', '<div class="fallback"><div class="initial">?</div></div>'); img.remove(); });
  });
};
document.addEventListener('click', e => {
  if (e.target.closest('#gpMore')) { own.gpMore = true; return renderOwned(); }
  if (e.target.closest('#gpPick')) { e.stopImmediatePropagation(); setTab('store'); setTimeout(openSubs, 400); }
}, true);
// Al cambiar de plan, también se actualiza "Sin instalar"
const _setSubs113 = setSubs;
setSubs = async function (patch, msg) { await _setSubs113(patch, msg); own.gpMore = false; };


/* ================= Nexo 1.13.1: secciones separadas por plataforma ================= */
const GROUP_ORDER = ['steam', 'xbox', 'epic', 'ea', 'ubisoft', 'rockstar', 'gog', 'prime', 'itch'];
function groupsHTML(items) {
  const by = new Map();
  for (const x of items) { const k = pfOf(x); if (!by.has(k)) by.set(k, []); by.get(k).push(x); }
  const keys = [...by.keys()].sort((a, b) => (GROUP_ORDER.indexOf(a) + 1 || 99) - (GROUP_ORDER.indexOf(b) + 1 || 99));
  const name = k => (PLATS.find(p => p[0] === k) || [k, (typeof GIFT_STORES !== 'undefined' && GIFT_STORES[k]) || (STORES[k] && STORES[k].name) || k])[1];
  const searching = !!shop.q.trim();
  return keys.map(k => {
    const list = by.get(k), shown = searching ? list : list.slice(0, 8);
    return `<section class="pgroup">
      <h3 class="pg-title"><span class="pg-logo pb-${k}">${STORES[k] && STORES[k].logo ? storeLogo(k) : esc(name(k)[0])}</span>${esc(name(k))}<span class="n">${list.length}</span>
        ${list.length > shown.length && PLATS.some(p => p[0] === k) ? `<button class="link" data-splat="${k}">Ver ${list.length === 1 ? 'el juego' : `los ${list.length}`} ${I.chevR}</button>` : ''}</h3>
      <div class="sgrid">${shown.map(cardHTML).join('')}</div></section>`;
  }).join('');
}
document.addEventListener('click', e => {
  if (!e.target.closest('[data-fgroup]')) return;
  shop.f.group = shop.f.group === false; renderStore();
  if (pad.active) padFocus($('[data-fgroup]'));
}, true);
// "Ver los N" de un grupo sube al principio de la lista filtrada
document.addEventListener('click', e => {
  const b = e.target.closest('.pg-title [data-splat]'); if (!b) return;
  setTimeout(() => { const f = $('#storeView .store-nav'); if (f) f.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }, 30);
});
PAD_ATTRS.push('data-fgroup');

// La búsqueda también mira lo que ya está cargado de las otras tiendas (ofertas de Epic y Ubisoft, gratis)
function localMatches(q) {
  const n = normName(q); if (!n || n.length < 2) return [];
  const pool = [...sectionItems('p:all'), ...((shop.free && shop.free.items) || [])];
  return pool.filter(x => x.kind !== 'steam' && x.kind !== 'xbox' && normName(x.name).includes(n));
}


/* ================= Nexo 1.13.2: primero la plataforma, después la sección ================= */
shop.plat = 'all';
shop.list = LISTS.some(l => l[0] === shop.sec) ? shop.sec : 'specials';
const listsFor = plat => plat === 'xbox' ? [...LISTS, ['gp', 'Game Pass']] : LISTS;
// Todos los juegos de una sección, de todas las plataformas (después se filtra por la elegida)
function poolFor(list) {
  const xb = (shop.xbox && shop.xbox.items) || [];
  switch (list) {
    case 'top': return uniq([...sectionItems('top'), ...['ea', 'ubisoft', 'rockstar'].flatMap(k => srcItems('pub-' + k)), ...xb.filter(x => x.gp).slice(0, 40)]); // Xbox: lo más jugado de Game Pass
    case 'specials': return uniq([...sectionItems('specials'), ...['ea', 'ubisoft', 'rockstar'].flatMap(k => srcItems('sale-' + k))]);
    case 'news': return uniq([...((shop.data && shop.data.news) || []), ...['ea', 'ubisoft', 'rockstar'].flatMap(k => srcItems('new-' + k)), ...xb.filter(x => x.gpSoon)]);
    case 'free': return uniq([...mergedFree(), ...xb.filter(x => x.free)]);
    case 'gp': return xb.filter((XSUBS.find(s => s[0] === shop.xsub) || XSUBS[0])[2]);
    default: return sectionItems(list);
  }
}
function itemsFor(list, plat) {
  const pool = poolFor(list);
  return plat === 'all' || list === 'gp' ? pool : pool.filter(x => pfOf(x) === plat);
}
function sourcesFor(list) {
  return { specials: [...SEC_SOURCES.specials, 'sale-ea', 'sale-ubisoft', 'sale-rockstar'], top: SEC_SOURCES.top, news: ['new-ea', 'new-ubisoft', 'new-rockstar'] }[list] || [];
}
function emptyTitle(list, plat) {
  const p = plat ? (PLATS.find(x => x[0] === plat) || [0, plat])[1] : '';
  if (list === 'recs' && plat && plat !== 'steam') return `Sin recomendaciones de ${p}`;
  if (list === 'top' && plat === 'epic') return 'Epic no publica sus más vendidos';
  if (list === 'news' && plat === 'epic') return 'Epic no publica sus novedades';
  if (list === 'wish' && plat) return `No tenés deseados de ${p}`;
  return 'Nada por ahora';
}
function emptyText(list, plat) {
  if (list === 'recs') return 'Las recomendaciones salen de los juegos de Steam que más jugás.';
  if (list === 'wish') return 'Los deseados son de Steam: tocá el corazón de un juego y te avisamos cuando baje.';
  if (plat === 'epic') return 'Mirá las Ofertas y los Gratis de Epic.';
  return 'Volvé a mirar más tarde.';
}
document.addEventListener('click', e => {
  const t = e.target;
  const p = t.closest('[data-splat]'), l = t.closest('[data-slist]');
  if (!p && !l) return;
  e.stopImmediatePropagation();
  if (p) { shop.plat = p.dataset.splat; if (!listsFor(shop.plat).some(x => x[0] === shop.list)) shop.list = 'specials'; }
  if (l) shop.list = l.dataset.slist;
  const fromGroup = p && p.closest('.pg-title');
  shop.sec = shop.list; shop.f.pf = 'all';
  renderStore();
  if (fromGroup) $('#main').scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  if (pad.active) padFocus($(p ? `[data-splat="${shop.plat}"]` : `[data-slist="${shop.list}"]`));
}, true);
PAD_ATTRS.push('data-splat', 'data-slist');


/* ================= Nexo 1.13.4: si el juego está abierto, el botón dice "Cerrar juego" ================= */
I.stop = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>';
st.running = new Set();
let runPoll = 0, runFastUntil = 0;
async function checkRunning() {
  clearTimeout(runPoll);
  let ids = [];
  try { ids = await api.runningNow(); } catch {}
  const next = new Set(ids), changed = next.size !== st.running.size || ids.some(id => !st.running.has(id));
  st.running = next;
  if (changed) markRunning();
  // Rápido justo después de abrir un juego; después, más tranquilo mientras haya uno abierto
  const wait = Date.now() < runFastUntil && !next.size ? 4000 : next.size ? 15000 : 0;
  if (wait) runPoll = setTimeout(checkRunning, wait);
}
function markRunning() {
  document.querySelectorAll('[data-play]').forEach(b => {
    const on = st.running.has(b.dataset.play);
    if ((b.dataset.run === '1') === on) return;
    if (on) {
      b.dataset.run = '1'; b.dataset.label = b.innerHTML; b.classList.add('is-running');
      const g = byId(b.dataset.play), name = g ? g.name : 'el juego';
      if (b.classList.contains('btn-play')) b.innerHTML = `${I.stop}Cerrar juego`;
      else if (b.classList.contains('item-play')) b.innerHTML = `${I.stop}<span>Cerrar</span>`;
      else if (b.classList.contains('cm-btn')) b.innerHTML = `${I.stop}Cerrar`;
      else b.innerHTML = I.stop;
      b.title = `Cerrar ${name}`;
    } else {
      b.dataset.run = ''; b.classList.remove('is-running');
      if (b.dataset.label) b.innerHTML = b.dataset.label;
      const g = byId(b.dataset.play); b.title = g ? `Jugar ${g.name}` : 'Jugar';
    }
  });
}
// Cada vez que la pantalla se redibuja, los botones vuelven a mostrar el estado correcto
let markT = 0;
new MutationObserver(() => { if (!st.running.size || markT) return; markT = setTimeout(() => { markT = 0; markRunning(); }, 30); }).observe(document.body, { childList: true, subtree: true });

function askClose(id) {
  const g = byId(id); if (!g) return;
  modal(`<h3>¿Cerrar ${esc(g.name)}?</h3><p class="lead">Nexo le pide al juego que se cierre, como si tocaras la X. Si no responde en unos segundos, lo cierra igual: guardá antes lo que no quieras perder.</p>
    <div class="actions"><button class="btn btn-plain" id="ccNo">Seguir jugando</button><button class="btn btn-primary danger" id="ccYes">${I.stop}Cerrar juego</button></div>`, box => {
    box.querySelector('#ccNo').onclick = closeModal;
    box.querySelector('#ccYes').onclick = async () => {
      closeModal();
      toast(`Cerrando ${g.name}…`, I.stop);
      const r = await api.gameClose(id).catch(() => ({ ok: false }));
      st.running.delete(id); await checkRunning(); markRunning();
      toast(r.ok ? `${g.name} se cerró` : `No pudimos cerrar ${g.name}: cerralo desde el juego`, r.ok ? I.check : I.info);
    };
    if (pad.active) padFocus(box.querySelector('#ccNo'));
  });
}
const _play1134 = play;
play = async function (id) {
  if (st.running.has(id)) return askClose(id);
  await _play1134(id);
  runFastUntil = Date.now() + 2 * 60e3; // durante 2 minutos se fija seguido si ya abrió
  setTimeout(checkRunning, 3000);
};
// El botón de Jugar llama a play(): con el juego abierto, pregunta si cerrarlo
document.addEventListener('click', e => {
  const b = e.target.closest('[data-play]'); if (!b || !st.running.has(b.dataset.play)) return;
  e.stopImmediatePropagation(); e.preventDefault(); askClose(b.dataset.play);
}, true);
// Al abrir Nexo (por si ya había un juego abierto) y cada vez que volvés a la ventana
setTimeout(checkRunning, 2500);
addEventListener('focus', () => checkRunning());
// Mando: el botón principal dice "Cerrar" si el juego está abierto
const _padAltAction1134 = padAltAction;
padAltAction = function (el) {
  const r = _padAltAction1134(el), id = r && r.label === 'Jugar' && padGameId();
  return id && st.running.has(id) ? { label: 'Cerrar', run: () => askClose(id) } : r;
};


/* ================= Nexo 1.13.4: la tienda carga una sola vez, con pantalla de carga, y no titila ================= */
const PRELOAD = [
  ['Steam', () => !!shop.data, ['steam-top', 'steam-sale']],
  ['Xbox y Game Pass', () => !!shop.xbox, []],
  ['Epic Games', () => true, ['deals-epic']],
  ['EA', () => true, ['pub-ea', 'sale-ea', 'new-ea']],
  ['Ubisoft', () => true, ['pub-ubisoft', 'sale-ubisoft', 'new-ubisoft', 'deals-ubisoft']],
  ['Rockstar Games', () => true, ['pub-rockstar', 'sale-rockstar', 'new-rockstar']],
  ['Juegos gratis', () => !!shop.free, []],
];
const preloadDone = ([, ok, keys]) => ok() && keys.every(k => shop.src[k]);
shop.ready = false;
let preloadStarted = 0, preloadTimer = 0;
function startPreload() {
  if (preloadStarted) return;
  preloadStarted = Date.now();
  if (!shop.xbox && !shop.xboxLoading) loadXbox();
  if (!shop.free && !shop.freeLoading) loadFree();
  PRELOAD.forEach(p => p[2].forEach(src));
  preloadTimer = setInterval(() => {
    paintPreload();
    // Listo cuando cargó todo, o a los 25 segundos con lo que haya (una tienda lenta no frena al resto)
    if ((shop.data && PRELOAD.every(preloadDone)) || (shop.data && Date.now() - preloadStarted > 25e3)) {
      clearInterval(preloadTimer); shop.ready = true; storeSig = '';
      if (st.tab === 'store') renderStore();
    }
  }, 250);
}
function paintPreload() {
  const box = $('#storeView'); if (!box || st.tab !== 'store' || shop.ready) return;
  const done = PRELOAD.filter(preloadDone).length, pct = Math.round(done / PRELOAD.length * 100);
  let l = box.querySelector('.store-loading');
  if (!l) {
    box.innerHTML = `<div class="store-loading"><div class="sl-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" id="slArc"/></svg><b id="slPct">0%</b></div>
      <h2>Preparando la tienda</h2><p>Juntamos los precios de todas las tiendas. Tarda un poco solo la primera vez.</p><ul id="slList"></ul></div>`;
    l = box.querySelector('.store-loading');
  }
  l.querySelector('#slPct').textContent = pct + '%';
  l.querySelector('#slArc').style.strokeDashoffset = String(327 * (1 - pct / 100));
  l.querySelector('#slList').innerHTML = PRELOAD.map(p => `<li class="${preloadDone(p) ? 'ok' : ''}">${preloadDone(p) ? I.check : '<i></i>'}${esc(p[0])}</li>`).join('');
}
// Si lo que se ve no cambió (solo llegaron datos nuevos), se redibuja sin volver a animar las tarjetas
let storeSig = '';
const _renderStore1134 = renderStore;
renderStore = function () {
  const box = $('#storeView'); if (!box) return;
  if (!shop.ready) { startPreload(); paintPreload(); return; }
  const sig = [shop.plat, shop.list, shop.q, shop.xsub, JSON.stringify(shop.f)].join('|');
  const calm = sig === storeSig; storeSig = sig;
  const y = $('#main').scrollTop;
  box.classList.toggle('calm', calm);
  _renderStore1134();
  if (calm) $('#main').scrollTop = y;
};


/* ================= Nexo 1.14: "Replay", el resumen del año ================= */
I.flame = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z"/></svg>';
I.replay = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
I.arrowR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const rec = { open: false, i: 0, slides: [], d: null, raf: 0, parts: [], timers: [], quizDone: false };
const RNAME = 'Replay';
const hh = m => Math.round(m / 60);
const fmtHours = m => m < 60 ? `${m} min` : `${hh(m).toLocaleString('es-AR')} h`;

/* ---------- Los datos: lo que midió Nexo + lo que sabe Steam ---------- */
// Tapa de respaldo para juegos sin imagen: degradado holográfico con la inicial
const phCover = (name = '') => { const h = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 360; const L = esc((name.trim()[0] || '?').toUpperCase()); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},90%,72%)"/><stop offset=".55" stop-color="hsl(${(h + 70) % 360},85%,70%)"/><stop offset="1" stop-color="hsl(${(h + 150) % 360},80%,66%)"/></linearGradient></defs><rect width="300" height="450" fill="url(#g)"/><text x="150" y="280" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-style="italic" font-size="200" fill="#0d0b0c">${L}</text></svg>`); };
// Si una imagen del Replay no carga, se cambia por la tapa de respaldo
document.addEventListener('error', e => { const im = e.target; if (im.tagName !== 'IMG' || !im.closest('#rec') || im.dataset.fb || im.classList.contains('r-emo')) return; im.dataset.fb = 1; const n = im.closest('li, button, .r-card, .r-tile'); im.src = phCover(n ? n.textContent.trim().replace(/^\d+\s*/, '') : ''); }, true);
function recData(y) {
  const year = y.year, y0 = new Date(year, 0, 1).getTime();
  const map = new Map();
  const add = (id, name, min, cover) => {
    if (!min || !name || /^dsx$/i.test(name)) return;
    const k = normName(name) || id, cur = map.get(k);
    if (!cur || min > cur.min) map.set(k, { id, name, min, cover: cover || (cur && cur.cover) });
  };
  for (const t of y.top || []) add(t.id, t.name, t.min, t.cover);
  for (const t of (y.steam && y.steam.yearTop) || []) { const g = byId('steam-' + t.appId); add('steam-' + t.appId, t.name, t.min, g && g.cover); }
  for (const g of st.games) if ((g.lastPlayed || 0) >= y0 && g.playtimeMin) add(g.id, g.name, g.playtimeMin, g.cover);
  const top = [...map.values()].sort((a, b) => b.min - a.min).slice(0, 5);
  for (const t of top) { const sid = (/^steam-(\d+)$/.exec(t.id) || [])[1]; const g0 = byId(t.id); if (!t.cover && !(g0 && g0.cover) && sid) t.cover = `https://cdn.cloudflare.steamstatic.com/steam/apps/${sid}/library_600x900.jpg`; if (g0 && !g0.hero && sid) t.hero = `https://cdn.cloudflare.steamstatic.com/steam/apps/${sid}/library_hero.jpg`; }
  for (const t of top) { const g = byId(t.id); t.cover = t.cover || (g && g.cover) || ''; t.hero = (g && (g.hero || g.cover)) || t.cover; t.source = g ? g.source : (/^steam-/.test(t.id) ? 'steam' : ''); }
  for (const t of top) { if (!t.cover) t.cover = phCover(t.name); if (!t.hero) t.hero = t.cover; }
  const minutes = top.reduce((a, t) => a + t.min, 0) || y.total || 0;
  const plats = {};
  for (const g of st.games) plats[g.source] = (plats[g.source] || 0) + 1;
  return { ...y, topGames: top, minutes, plats, libCount: st.games.length };
}
function archetype(d, genres) {
  const share = d.topGames[0] && d.minutes ? d.topGames[0].min / d.minutes : 0;
  const g = genres.join(' ');
  const A = [
    ['El Cazador de Trofeos', 'Un logro no se deja pasar. Si hay un trofeo escondido, vos lo encontrás.', d.ach && (d.ach.thisYear >= 40 || d.ach.perfect > 0)],
    ['El Fiel', `${d.topGames[0] ? d.topGames[0].name : 'Tu juego'} es tu casa. Para qué cambiar si ya encontraste el tuyo.`, share > 0.5],
    ['El Imparable', 'Días seguidos dándole sin parar. La palabra descanso no está en tu diccionario.', d.bestStreak >= 7],
    ['Pura Acción', 'Tiros, explosiones y reflejos. Lo tuyo es la adrenalina.', /Acción|Disparos/.test(g)],
    ['El Estratega', 'Pensás tres jugadas adelante. Cada partida es un plan.', /Estrategia/.test(g)],
    ['El Aventurero', 'Mundos enormes, historias largas, y vos en el medio de todo.', /Rol|Aventura/.test(g)],
    ['El Constructor', 'Si se puede construir, lo construís. Y si se puede romper, también.', /Simulación/.test(g)],
    ['El Explorador', 'Probaste de todo un poco. Tu biblioteca es un mapa sin terminar.', d.libCount >= 15],
  ];
  const hit = A.find(a => a[2]) || A[A.length - 1];
  return { pool: A.map(a => a[0]), name: hit[0], text: hit[1] };
}

/* ---------- Papelitos y chispas (en blanco y negro, como el resto) ---------- */
function recFX() {
  const cv = $('#recFx'); if (!cv) return;
  const ctx = cv.getContext('2d'), dpr = devicePixelRatio;
  const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  size();
  let last = performance.now();
  const loop = now => {
    if (!rec.open) return;
    if (cv.width !== innerWidth * dpr) size();
    const dt = Math.min(48, now - last) / 16.7; last = now;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const floor = cv.height - 30 * dpr;
    rec.parts = rec.parts.filter(p => p.life > 0);
    for (const p of rec.parts) {
      p.vy += (p.g ?? 0.25) * dt; p.vx *= 0.99; p.x += p.vx * dt * dpr; p.y += p.vy * dt * dpr; p.rot += p.vr * dt; p.life -= dt;
      if (p.bounce && p.y > floor) { p.y = floor; p.vy *= -0.4; p.vx *= 0.8; p.vr *= 0.6; }
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life / 30); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
      const s = p.s * dpr;
      if (p.shape === 'rect') ctx.fillRect(-s / 2, -s / 5, s, s / 2.5);
      else if (p.shape === 'trophy') { if (TROPHY_IMG.complete) ctx.drawImage(TROPHY_IMG, -s, -s * 1.6, s * 2, s * 2); }
      else if (p.shape === 'star') { ctx.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? s / 5 : s; ctx.lineTo(Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r); } ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(0, 0, s / 2.4, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    rec.raf = requestAnimationFrame(loop);
  };
  cancelAnimationFrame(rec.raf); rec.raf = requestAnimationFrame(loop);
}
const BW = ['#0b0b0b', '#ffffff', '#0b0b0b', '#ffffff', '#0b0b0b'];
function burst(x, y, n = 120, opt = {}) {
  if (reduced()) n = Math.min(n, 16);
  const cols = opt.colors || BW;
  for (let i = 0; i < n; i++) {
    const a = opt.up ? -Math.PI / 2 + (Math.random() - .5) * 1.7 : Math.random() * Math.PI * 2, v = (opt.v || 10) * (0.35 + Math.random());
    rec.parts.push({ x: x * devicePixelRatio, y: y * devicePixelRatio, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (opt.lift || 3), rot: Math.random() * 6, vr: (Math.random() - .5) * .35,
      s: opt.s || 7 + Math.random() * 9, c: cols[i % cols.length], life: 90 + Math.random() * 80, shape: opt.shape || (i % 4 ? 'rect' : 'circle'), g: opt.g });
  }
}
const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
// Texto que entra de a una línea, con demora según --d
const rv = (d, html, tag = 'div', cls = '') => `<${tag} class="rv ${cls}" style="--d:${d}">${html}</${tag}>`;

/* ---------- Piezas que se repiten: cintas, portadas flotando, stickers ---------- */
const band = (items, o = {}) => {
  const t = items.filter(Boolean).map(x => `<span>${esc(String(x))}</span><i>✦</i>`).join('');
  return `<div class="r-band${o.light ? ' light' : ''}" style="--rot:${o.rot ?? -3}deg;--sp:${o.sp ?? 38}s;${o.top ? 'top:' + o.top : 'bottom:' + (o.b ?? '4%')}" aria-hidden="true"><div class="r-band-in">${t}${t}${t}${t}</div></div>`;
};
// spots: [izquierda %, arriba %, ancho en unidades, giro, profundidad para el paralaje]
const floaters = (covers, spots) => `<div class="r-floats" aria-hidden="true">${covers.slice(0, spots.length).map((c, i) => { const [x, y, w, r, z] = spots[i]; return `<span class="r-float" style="left:${x}%;top:${y}%;--w:${w};--r:${r}deg;--z:${z};--fd:${(i * -1.7).toFixed(1)}s;--fi:${i}"><img src="${esc(c)}" alt=""></span>`; }).join('')}</div>`;
const sticker = (html, cls = '', style = '') => `<span class="r-sticker ${cls}" style="${style}">${html}</span>`;
const coverOf = name => { const t = rec.d && rec.d.topGames.find(x => x.name === name); if (t && t.cover) return t.cover; const g = st.games.find(x => x.name === name); return (g && g.cover) || phCover(name); };
// Emojis 3D de Microsoft (Fluent Emoji, licencia MIT): se ven iguales en cualquier PC
// Si pusiste tus propias imágenes en la carpeta de datos de Nexo (emoji/), se usan esas
let REC_EMO = {};
const emoSrc = k => REC_EMO[k] || `emoji/${k}.png`;
const emo = k => `<img class="r-emo" src="${emoSrc(k)}" alt="" draggable="false">`;
const TROPHY_IMG = new Image(); TROPHY_IMG.src = 'emoji/trophy.png';
const loadOwnEmoji = async () => { try { REC_EMO = (await api.emojiOwn()) || {}; TROPHY_IMG.src = emoSrc('trophy'); } catch { REC_EMO = {}; } };
const CLASS_EMOJI = { 'El Cazador de Trofeos': 'trophy', 'El Fiel': 'heart', 'El Imparable': 'fire', 'Pura Acción': 'boom', 'El Estratega': 'brain', 'El Aventurero': 'dagger', 'El Constructor': 'brick', 'El Explorador': 'compass' };
// Intervalos de cada pantalla: se limpian al cambiar de pantalla
const tile = (icon, label, value, d) => `<div class="r-tile rv" style="--d:${d}">${icon}<small>${label}</small><b>${value}</b></div>`;
const recEvery = (ms, fn) => { const id = setInterval(fn, ms); rec.timers.push(id); return id; };

/* ---------- Las pantallas ---------- */
function recSlides(d, arch) {
  const t1 = d.topGames[0], year = d.year, S = [];
  const covers = d.topGames.map(t => t.cover).filter(Boolean);
  const names = d.topGames.map(t => t.name);

  // 0 · Portada: logo gigante, portadas de tus juegos flotando y una cinta que corre
  S.push({ html: `<div class="rs-intro">
      ${floaters(covers, [[52, 60, 8, 8, 1.2], [63, 56, 9, -9, .7], [75, 60, 10, 6, 1.5], [70, 10, 7, -14, .9], [82, 14, 6, 12, .5]])}
      <h1 class="r-logo" aria-label="${year} ${RNAME}"><span class="r-mark">${I.replay}</span>${String(year).split('').map((c, i) => `<span class="ch" style="--i:${i}">${c}</span>`).join('')}${RNAME.toUpperCase().split('').map((c, i) => `<span class="ch w" style="--i:${i + 4}">${c}</span>`).join('')}</h1>
      ${rv(9, `Tu año en Nexo, jugada por jugada.`, 'p', 'r-lede')}
      <div class="r-load"><i></i></div>
      <button class="r-pill r-start" data-rgo="1">Empezar${I.arrowR}</button></div>
      ${band(['Tu año en Nexo', `${year}`, 'Replay', ...names.slice(0, 3), 'Le diste play'], { b: '5%', rot: -2.5 })}`,
    enter: el => { el.classList.remove('loaded'); setTimeout(() => el.classList.add('loaded'), reduced() ? 0 : 1700); } });

  // 1 · Horas: rodillos + comparación con íconos que caen
  const useH = d.minutes >= 60, big = useH ? hh(d.minutes) : d.minutes;
  const CMP = [
    ['clapper', Math.round(d.minutes / 120), 'películas enteras'], ['soccer', Math.round(d.minutes / 95), 'partidos de fútbol'], ['note', Math.round(d.minutes / 3), 'canciones al hilo'],
    ['tv', Math.round(d.minutes / 25), 'capítulos de una serie'], ['plane', Math.round(d.minutes / 720), 'vuelos a Madrid'], ['sleep', Math.round(d.minutes / 1440 * 10) / 10, 'días sin dormir']].filter(c => c[1] >= 1);
  const iconsHTML = c => { const n = Math.min(24, Math.floor(c[1])); return Array.from({ length: n }, (_, i) => `<span style="--i:${i}">${emo(c[0])}</span>`).join('') + (c[1] > 24 ? `<em>+${Math.round(c[1] - 24).toLocaleString('es-AR')}</em>` : ''); };
  S.push({ html: `<div class="rs-hours">
      <div class="r-hours-l">${rv(0, `Este año jugaste`, 'p', 'r-kick')}
        <div class="r-num" aria-label="${big}">${String(big).split('').map(() => `<span class="r-reel"><span>${'01234567890123456789'.split('').map(n => `<b>${n}</b>`).join('')}</span></span>`).join('')}<em class="rv" style="--d:3">${useH ? 'horas' : 'minutos'}</em></div></div>
      ${CMP.length ? `<div class="r-cmp rv" style="--d:5">
        <span class="r-cmp-ico" id="rCmpIco">${emo(CMP[0][0])}</span>
        <p>Eso es como ver</p><div class="r-cmp-v" id="rCmp"><b>${CMP[0][1].toLocaleString('es-AR')}</b> ${CMP[0][2]}</div>
        ${CMP.length > 1 ? `<button class="r-pill r-pill-w" id="rCmpNext">${I.replay}Otra comparación</button>` : ''}</div>` : ''}</div>
      ${band(names.length ? names : ['Replay'], { light: true, rot: 2, b: '4%', sp: 45 })}`,
    enter: el => {
      el.querySelectorAll('.r-reel').forEach((r, k) => {
        const n = Number(String(big)[k]), inner = r.firstElementChild;
        inner.style.transition = 'none'; inner.style.transform = 'translateY(0)';
        setTimeout(() => { inner.style.transition = reduced() ? 'none' : `transform ${1.5 + k * .4}s cubic-bezier(.15,.85,.2,1.04)`; inner.style.transform = `translateY(-${(10 + n) * 5}%)`; }, 60);
      });
      // Tocar el número lo vuelve a girar
      const num = el.querySelector('.r-num'); num.onclick = () => { el.querySelectorAll('.r-reel > span').forEach((s, k) => { const n = Number(String(big)[k]); s.style.transition = 'none'; s.style.transform = 'translateY(0)'; void s.offsetWidth; s.style.transition = `transform ${1.1 + k * .3}s cubic-bezier(.15,.85,.2,1.04)`; s.style.transform = `translateY(-${(10 + n) * 5}%)`; }); burst(...center(num), 40, { shape: 'star' }); };
      let ci = 0; const nx = el.querySelector('#rCmpNext');
      if (nx) nx.onclick = e => {
        ci = (ci + 1) % CMP.length; const c = CMP[ci];
        const v = el.querySelector('#rCmp'), ico = el.querySelector('#rCmpIco');
        [v, ico].forEach(x => { x.classList.remove('pop'); void x.offsetWidth; x.classList.add('pop'); });
        v.innerHTML = `<b>${c[1].toLocaleString('es-AR')}</b> ${c[2]}`; ico.innerHTML = emo(c[0]);
        burst(...center(e.currentTarget), 24, { v: 6, shape: 'star' });
      };
    } });

  if (t1) {
    // 2 · Quiz con portadas y un signo de pregunta que gira
    const others = d.topGames.slice(1, 3).map(t => t.name);
    for (const g of st.games) { if (others.length >= 2) break; if (g.name !== t1.name && !others.includes(g.name)) others.push(g.name); }
    const opts = [t1.name, ...others].sort(() => Math.random() - .5);
    S.push({ html: `<div class="rs-quiz">
        <div>${rv(0, 'Antes de seguir', 'p', 'r-kick')}
        ${rv(1, '¿Cuál fue tu juego más jugado?', 'h2', 'r-h')}
        <div class="r-opts">${opts.map((n, i) => { const c = coverOf(n); return `<button class="r-opt rv" data-ropt="${esc(n)}" style="--d:${3 + i}"><span class="r-opt-l">${'ABC'[i]}</span>${c ? `<img src="${esc(c)}" alt="">` : '<span class="r-opt-ph"></span>'}<span class="r-opt-n">${esc(n)}</span>${I.arrowR}</button>`; }).join('')}</div>
        <p class="r-msg" id="rQuizMsg"></p></div>
        <div class="r-qmark" id="rQmark" aria-hidden="true"><span>?</span></div></div>`,
      enter: el => {
        const q = el.querySelector('#rQmark');
        el.querySelectorAll('[data-ropt]').forEach(b => {
          b.onmouseenter = () => q.classList.add('peek'); b.onmouseleave = () => q.classList.remove('peek');
          b.onclick = () => {
            if (rec.quizDone || b.disabled) return;
            const msg = el.querySelector('#rQuizMsg');
            if (b.dataset.ropt === t1.name) {
              rec.quizDone = true; b.classList.add('right'); el.querySelectorAll('.r-opt:not(.right)').forEach(o => o.classList.add('dim'));
              q.classList.add('yes'); q.firstElementChild.textContent = '¡Sí!';
              msg.textContent = '¡Exacto! Te conocés bien.'; burst(...center(b), 170);
              setTimeout(() => rec.slideEl === el && recGo(rec.i + 1), 1700);
            } else {
              b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); b.disabled = true;
              q.classList.remove('no'); void q.offsetWidth; q.classList.add('no');
              msg.textContent = ['Nop. Probá otra vez.', 'Tampoco… te queda una.'][el.querySelectorAll('.r-opt.wrong').length - 1] || 'Casi.';
            }
          };
        });
      } });

    // 3 · Tu juego del año: la imagen grande de fondo, la carta y datos en stickers
    const share = d.minutes ? Math.min(100, Math.round(t1.min / d.minutes * 100)) : 0;
    S.push({ html: `${t1.hero ? `<div class="r-herobg" aria-hidden="true"><img src="${esc(t1.hero)}" alt=""></div>` : ''}<div class="rs-reveal">
        <div class="r-card" id="rCard"><div class="r-card-in">${t1.cover ? `<img src="${esc(t1.cover)}" alt="">` : `<div class="r-card-ph">${esc(t1.name[0])}</div>`}<div class="r-glare"></div></div>${sticker('#1', 'r-st-num')}</div>
        <div class="r-reveal-t">
          ${rv(1, 'Tu juego del año', 'p', 'r-kick')}
          ${rv(2, esc(t1.name), 'h2', 'r-name')}
          <div class="r-chips rv" style="--d:4"><span class="dark">${fmtHours(t1.min)}</span>${share ? `<span>${share}% de tu año</span>` : ''}${t1.source && STORES[t1.source] ? `<span>en ${esc(STORES[t1.source].name)}</span>` : ''}</div>
          ${share ? `<div class="r-share rv" style="--d:5"><i style="--w:${share}%"></i></div>` : ''}
          ${rv(6, 'Mové el mouse sobre la carta, o tocala', 'p', 'r-hint')}
        </div></div>`,
      enter: el => {
        const card = el.querySelector('#rCard');
        el.onmousemove = e => { const r = card.getBoundingClientRect(); const x = Math.max(-.7, Math.min(.7, (e.clientX - r.left) / r.width - .5)), yy = Math.max(-.7, Math.min(.7, (e.clientY - r.top) / r.height - .5)); card.style.setProperty('--rx', `${-yy * 18}deg`); card.style.setProperty('--ry', `${x * 22}deg`); card.style.setProperty('--gx', `${(x + .5) * 100}%`); card.style.setProperty('--gy', `${(yy + .5) * 100}%`); };
        el.onmouseleave = () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); };
        card.onclick = () => { card.classList.remove('spin'); void card.offsetWidth; card.classList.add('spin'); burst(...center(card), 90, { shape: 'star' }); };
        setTimeout(() => { if (rec.slideEl === el) burst(...center(card), 150); }, reduced() ? 0 : 1000);
      } });
  }

  // 4 · Ranking: carrera con corona para el ganador
  if (d.topGames.length > 1) {
    const max = d.topGames[0].min;
    S.push({ html: `<div class="rs-race">
        <div class="r-race-h">${rv(0, 'Tu top del año', 'p', 'r-kick')}${rv(1, 'Los que más jugaste', 'h2', 'r-h')}
          ${sticker(`TOP<b>${d.topGames.length}</b>`, 'r-st-top')}
          <button class="r-pill r-pill-w rv" style="--d:7" id="rRace">${I.replay}Correr de nuevo</button></div>
        <ol class="r-rank">${d.topGames.map((t, i) => `<li class="rv" style="--d:${2 + i}"><span class="r-rank-n">${i + 1}${i === 0 ? `<i class="r-crown">${emo('crown')}</i>` : ''}</span>
          ${t.cover ? `<img src="${esc(t.cover)}" alt="">` : '<span class="r-rank-ph"></span>'}
          <div class="r-rank-m"><b>${esc(t.name)}</b><span class="r-track"><i data-w="${Math.max(6, t.min / max * 100)}"></i></span></div>
          <em data-rc="${t.min}">0 min</em></li>`).join('')}</ol></div>
      ${band(['Tu podio', ...names], { b: '3%', rot: -1.5, sp: 50 })}`,
    enter: el => {
        const run = () => {
          el.querySelectorAll('.r-track i').forEach(b => { b.style.transition = 'none'; b.style.width = '0%'; });
          el.querySelectorAll('.r-rank li').forEach(l => l.classList.remove('win'));
          el.querySelectorAll('[data-rc]').forEach(c => { c.textContent = '0 min'; });
          setTimeout(() => {
            el.querySelectorAll('.r-track i').forEach((b, i) => { b.style.transition = `width ${1.5 + i * .25}s cubic-bezier(.3,.8,.2,1)`; b.style.width = b.dataset.w + '%'; });
            el.querySelectorAll('[data-rc]').forEach((c, i) => countTo(c, Number(c.dataset.rc), 1500 + i * 250, fmtHours));
            setTimeout(() => { const w = el.querySelector('.r-rank li'); if (w && rec.slideEl === el) { w.classList.add('win'); burst(...center(w.querySelector('.r-rank-n')), 70, { up: true }); } }, reduced() ? 0 : 1600);
          }, 450);
        };
        el.querySelector('#rRace').onclick = run; run();
        // Pasar el mouse por una fila la levanta y suelta chispas
        el.querySelectorAll('.r-rank li').forEach(li => li.onclick = () => burst(...center(li.querySelector('img') || li), 30, { v: 6, shape: 'star' }));
      } });
  }

  // 5 · Galaxia: tus plataformas en un anillo y tus juegos girando afuera
  const plats = Object.entries(d.plats).sort((a, b) => b[1] - a[1]), pmax = plats.length ? plats[0][1] : 1;
  const pname = k => STORES[k] ? STORES[k].name : k;
  const moons = st.games.filter(g => g.cover).sort((a, b) => (b.playtimeMin || 0) - (a.playtimeMin || 0)).slice(0, 10);
  const arm = (i, n, html) => `<div class="r-arm" style="--a:${(360 / n * i).toFixed(1)}deg"><span class="r-up">${html}</span></div>`;
  S.push({ html: `<div class="rs-orbit">
      <div class="r-orbit-t">
        ${rv(0, 'Tu galaxia', 'p', 'r-kick')}
        ${rv(1, `${d.libCount} juegos`, 'h2', 'r-h r-h-xl')}
        <ul class="r-legend">${plats.map(([k, n], i) => `<li class="rv" style="--d:${3 + i}" data-rplat="${esc(k)}"><span class="r-lg-i">${STORES[k] && STORES[k].logo ? storeLogo(k) : I.plus}</span><b>${esc(pname(k))}</b><span class="r-lg-bar"><i style="--w:${n / pmax * 100}%"></i></span><em>${n}</em></li>`).join('')}</ul>
      </div>
      <div class="r-sys"><div class="r-sun">${d.libCount}<small>juegos</small></div>
        <div class="r-ring r-ring-in" style="--R:.27;--t:60s">${plats.map(([k], i) => arm(i, plats.length, `<button class="r-planet" data-rplanet="${esc(k)}" aria-label="${esc(pname(k))}">${STORES[k] && STORES[k].logo ? storeLogo(k) : I.plus}</button>`)).join('')}</div>
        ${moons.length ? `<div class="r-ring r-ring-out" style="--R:.44;--t:110s">${moons.map((g, i) => arm(i, moons.length, `<img class="r-moon" src="${esc(g.cover)}" alt="" title="${esc(g.name)}">`)).join('')}</div>` : ''}
      </div></div>`,
    enter: el => {
      const pick = k => {
        el.querySelectorAll('[data-rplat]').forEach(r => r.classList.toggle('on', r.dataset.rplat === k));
        el.querySelectorAll('[data-rplanet]').forEach(p => p.classList.toggle('on', p.dataset.rplanet === k));
        const p = el.querySelector(`[data-rplanet="${CSS.escape(k)}"]`); if (p) burst(...center(p), 26, { v: 5, shape: 'star', g: 0.02 });
      };
      el.querySelectorAll('[data-rplanet]').forEach(p => p.onclick = () => pick(p.dataset.rplanet));
      el.querySelectorAll('[data-rplat]').forEach(r => r.onclick = () => pick(r.dataset.rplat));
    } });

  // 6 · Calendario + barras por mes
  if (d.dayList && d.dayList.length) {
    const played = new Map(d.dayList), start = new Date(year, 0, 1), cells = [];
    let cols = 0;
    for (let t = start.getTime(), k = start.getDay(); new Date(t).getFullYear() === year; t += 864e5, k++) {
      const dt = new Date(t), key = `${year}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`, m = played.get(key) || 0;
      const x = Math.floor(k / 7) * 15, y = (k % 7) * 15; cols = Math.floor(k / 7) + 1;
      cells.push(`<rect x="${x}" y="${y}" width="12" height="12" rx="3" class="${m ? 'p' + Math.min(4, Math.ceil(m / 60)) : ''}"><title>${dt.getDate()} de ${MONTHS[dt.getMonth()]}${m ? ': ' + fmtHours(m) : ''}</title></rect>`);
    }
    const bm = d.byMonth || [], mmax = Math.max(1, ...bm), cm = new Date().getMonth();
    const wd = d.byWeekday.indexOf(Math.max(...d.byWeekday)), bd = d.bigDay && new Date(d.bigDay.day + 'T12:00');
    S.push({ html: `<div class="rs-cal">
        <div class="r-cal-top">
          <div>${rv(0, 'Tu año, día por día', 'p', 'r-kick')}${rv(1, `${d.daysPlayed} ${d.daysPlayed === 1 ? 'día jugado' : 'días jugados'}`, 'h2', 'r-h r-h-xl')}</div>
          <div class="r-months rv" style="--d:2">${'EFMAMJJASOND'.split('').map((l, i) => `<div class="${i === cm ? 'now' : ''}" title="${MONTHS[i]}: ${fmtHours(bm[i] || 0)}"><i style="--h:${bm[i] ? Math.max(8, bm[i] / mmax * 100) : 3}%;--i:${i}"></i><span>${l}</span></div>`).join('')}</div>
        </div>
        <svg class="r-heat" viewBox="0 0 ${cols * 15 - 3} 102" style="width:${cols * 15 - 3}px;aspect-ratio:${cols * 15 - 3}/102">${cells.join('')}</svg>
        <div class="r-facts">
          ${bd ? rv(5, `<small>Tu día más largo</small><b>${bd.getDate()} de ${MONTHS[bd.getMonth()]}</b><span>${fmtHours(d.bigDay.min)} seguidas</span>`) : ''}
          ${Math.max(...d.byWeekday) ? rv(6, `<small>Tu día favorito</small><b>Los ${WEEKDAYS[wd]}</b><span>ahí jugás más</span>`) : ''}
          ${d.since ? rv(7, `<small>Nexo cuenta desde</small><b>${new Date(d.since).getDate()} de ${MONTHS[new Date(d.since).getMonth()]}</b><span>el año que viene, lleno</span>`) : ''}
        </div></div>`,
      enter: el => {
        el.querySelectorAll('.r-heat rect[class^="p"]').forEach(c => { c.onclick = () => burst(...center(c), 22, { v: 4 }); });
        el.querySelectorAll('.r-months > div').forEach(m => m.onclick = () => { m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); burst(...center(m.querySelector('i')), 16, { v: 4, shape: 'star' }); });
      } });
  }

  // 7 · Racha: mantené apretada la llama para cargarla y soltala
  const dots = Math.min(14, Math.max(7, d.bestStreak));
  S.push({ html: `<div class="rs-streak">
      ${rv(0, 'Tu mejor racha', 'p', 'r-kick')}
      <button class="r-flame" id="rFire" aria-label="Mantené apretado para cargar la llama">${I.flame}<span class="r-flame-ring"></span></button>
      <div class="r-streak-n"><b data-count="${d.bestStreak}">0</b><span class="rv" style="--d:3">${d.bestStreak === 1 ? 'día' : 'días'}<br>seguidos</span></div>
      <div class="r-dots rv" style="--d:4">${Array.from({ length: dots }, (_, i) => `<i class="${i < d.bestStreak ? 'on' : ''}" style="--i:${i}"></i>`).join('')}</div>
      ${rv(5, d.bestStreak >= 7 ? 'Una semana entera sin soltar el joystick.' : d.bestStreak >= 3 ? 'Ritmo constante. Bien ahí.' : 'Arrancaste tranqui. El 2027 es tuyo.', 'p', 'r-sub')}
      ${rv(6, 'Mantené apretada la llama y soltala', 'p', 'r-hint')}
      <div class="r-tiles">${tile(emo('fire'), 'Días jugados', d.daysPlayed || 0, 7)}${tile(emo('clapper'), 'Promedio por día', fmtHours(Math.round(d.minutes / Math.max(1, d.daysPlayed || 1))), 8)}${d.bigDay ? tile(emo('trophy'), 'Tu día más largo', fmtHours(d.bigDay.min), 9) : ''}</div></div>
      ${band(['Racha de ' + d.bestStreak + (d.bestStreak === 1 ? ' día' : ' días'), 'Seguí prendido', 'Que no se apague'], { light: true, rot: -2, b: '3%', sp: 42 })}`,
    enter: el => {
      countTo(el.querySelector('[data-count]'), d.bestStreak, 1200);
      const f = el.querySelector('#rFire'); let heat = 0, hold = 0;
      // Brasas que suben todo el tiempo
      recEvery(140, () => { if (rec.slideEl !== el || reduced()) return; const [x, y] = center(f); rec.parts.push({ x: (x + (Math.random() - .5) * 60) * devicePixelRatio, y: (y + 20) * devicePixelRatio, vx: (Math.random() - .5) * 1.2, vy: -2 - Math.random() * 2 - heat * .5, rot: 0, vr: 0, s: 3 + Math.random() * 4 + heat * .6, c: Math.random() < .5 ? '#0b0b0b' : '#ffffff', life: 60 + Math.random() * 40, shape: 'circle', g: -0.02 }); });
      const set = () => { f.style.setProperty('--heat', heat); f.classList.toggle('hot', heat > 6); };
      const down = e => { e.preventDefault(); clearInterval(hold); f.classList.add('charging'); hold = setInterval(() => { heat = Math.min(10, heat + .5); set(); }, 70); };
      const up = () => { if (!f.classList.contains('charging')) return; clearInterval(hold); f.classList.remove('charging'); burst(...center(f), 20 + Math.round(heat * 14), { up: true, v: 6 + heat, s: 5, g: 0.12, shape: 'circle' }); f.classList.remove('boom'); void f.offsetWidth; f.classList.add('boom'); heat = 0; set(); };
      f.onpointerdown = down; f.onpointerup = up; f.onpointerleave = up;
      f.onclick = e => { if (e.detail === 0) { heat = 6; set(); setTimeout(() => { f.classList.add('charging'); up(); }, 250); } }; // teclado y mando
    } });

  // 8 · Logros + medidor de rareza
  if (d.ach) {
    const r = d.ach.rarest;
    S.push({ html: `<div class="rs-ach">
        <div class="r-ach-l">${rv(0, 'Vitrina de logros', 'p', 'r-kick')}
          <button class="r-ach-n" id="rAchN" aria-label="${d.ach.thisYear} logros"><b data-count="${d.ach.thisYear}">0</b></button>
          ${rv(2, `logros este año${d.ach.perfect ? `, y ${d.ach.perfect === 1 ? 'un juego' : d.ach.perfect + ' juegos'} al 100%` : ''}`, 'p', 'r-sub')}
          <button class="r-pill r-pill-w rv" style="--d:6" id="rRain">${emo('trophy')}Que lluevan trofeos</button></div>
        ${r ? `<div class="r-rare rv" style="--d:3"><div class="r-rare-i"><img src="${esc(r.icon)}" alt=""><i class="r-shine"></i>${sticker('RARO', 'r-st-rare')}</div><small>Tu logro más raro</small><b>${esc(r.name)}</b><span>${esc(r.game)}</span>
          <div class="r-meter"><i style="--p:${Math.max(2, Math.min(100, r.percent))}%"></i><span>Solo el <b>${String(r.percent).replace('.', ',')}%</b> lo tiene</span></div></div>` : ''}</div>`,
      enter: el => {
        countTo(el.querySelector('[data-count]'), d.ach.thisYear, 1500);
        const rain = (n = Math.min(40, Math.max(8, d.ach.thisYear))) => { for (let k = 0; k < n; k++) setTimeout(() => rec.open && rec.slideEl === el && rec.parts.push({ x: Math.random() * innerWidth * devicePixelRatio, y: -40, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3, rot: (Math.random() - .5) * .6, vr: (Math.random() - .5) * .06, s: 14 + Math.random() * 10, c: '#fff', life: 260, shape: 'trophy', g: .3, bounce: true }), k * 70); };
        el.querySelector('#rRain').onclick = () => rain(); setTimeout(() => rec.slideEl === el && rain(), reduced() ? 0 : 700);
        const nb = el.querySelector('#rAchN'); nb.onclick = () => { nb.classList.remove('pop'); void nb.offsetWidth; nb.classList.add('pop'); rain(6); burst(...center(nb), 40, { shape: 'star' }); };
      } });
  }

  // 9 · Tu clase de gamer: ruleta con emoji que cae como sticker
  const em = n => emo(CLASS_EMOJI[n] || 'game');
  S.push({ html: `<div class="rs-arch">
      ${rv(0, 'Según cómo jugaste', 'p', 'r-kick')}
      ${rv(1, 'Tu clase de gamer es', 'h2', 'r-h')}
      <div class="r-roll rv" style="--d:2"><div class="r-roll-list" id="rArchList">${[...arch.pool, ...arch.pool, ...arch.pool].map(n => `<b><i>${em(n)}</i>${esc(n)}</b>`).join('')}</div></div>
      <p class="r-sub r-arch-t" id="rArchT"></p>
      <button class="r-pill rv" style="--d:3" id="rSpin">Girar la ruleta${I.arrowR}</button>
      <div class="r-badge" id="rBadge" aria-hidden="true">${em(arch.name)}</div>
      <div class="r-tiles r-tiles-row">${t1 ? `<div class="r-tile r-tile-g rv" style="--d:4"><img src="${esc(t1.cover)}" alt=""><small>Tu juego insignia</small><b>${esc(t1.name)}</b></div>` : ''}${tile(emo('clapper'), 'Horas jugadas', hh(d.minutes).toLocaleString('es-AR'), 5)}${tile(emo('game'), 'Juegos en tu top', d.topGames.length, 6)}${d.ach ? tile(emo('trophy'), 'Logros', d.ach.thisYear, 7) : ''}</div></div>
      ${band([arch.name, 'Clase ' + year, 'Replay'], { rot: 2, b: '3%', sp: 40 })}`,
    enter: el => {
      const list = el.querySelector('#rArchList'), txt = el.querySelector('#rArchT'), btn = el.querySelector('#rSpin');
      const idx = arch.pool.indexOf(arch.name) + arch.pool.length * 2;
      list.style.transition = 'none'; list.style.transform = 'translateY(0)'; txt.textContent = ''; el.classList.remove('landed', 'spinning');
      btn.onclick = () => {
        const H = list.firstElementChild.offsetHeight;
        btn.disabled = true; el.classList.remove('landed'); el.classList.add('spinning'); list.style.transition = 'none'; list.style.transform = 'translateY(0)'; void list.offsetWidth;
        list.style.transition = reduced() ? 'none' : 'transform 2.8s cubic-bezier(.12,.72,.12,1.02)'; list.style.transform = `translateY(-${idx * H}px)`;
        setTimeout(() => { el.classList.remove('spinning'); el.classList.add('landed'); txt.textContent = arch.text; setTimeout(() => rec.slideEl === el && burst(...center(el.querySelector('#rBadge')), 160), reduced() ? 0 : 700); btn.disabled = false; btn.innerHTML = `Girar otra vez${I.replay}`; }, reduced() ? 50 : 2850);
      };
    } });

  // 10 · La tarjeta final, holográfica y con inclinación
  S.push({ html: `<div class="rs-final">
      <div class="r-poster-wrap" id="rPosterW"><div class="r-poster" id="rPoster">
        <div class="r-poster-logo"><span class="r-mark">${I.replay}</span>${year}${RNAME.toUpperCase()}</div>
        ${t1 && t1.hero ? `<div class="r-poster-hero"><img src="${esc(t1.hero)}" alt=""><span>${esc(t1.name)}</span></div>` : ''}
        <div class="r-poster-cols">
          <div><small>Top juegos</small><ol>${d.topGames.slice(0, 5).map(t => `<li>${esc(t.name)}</li>`).join('')}</ol></div>
          <div><small>Clase</small><p>${em(arch.name)} ${esc(arch.name)}</p></div>
        </div>
        <div class="r-poster-stats">
          <div><small>Horas</small><b>${hh(d.minutes).toLocaleString('es-AR')}</b></div>
          <div><small>Juegos</small><b>${d.libCount}</b></div>
          <div><small>Logros</small><b>${d.ach ? d.ach.thisYear : 0}</b></div>
          <div><small>Racha</small><b>${d.bestStreak}</b></div>
        </div>
        <div class="r-poster-foot">nexo · ${year}</div><i class="r-poster-glare"></i>
      </div></div>
      <div class="r-final-act">
        ${rv(1, 'Eso fue tu año.', 'h2', 'r-h')}
        ${rv(2, 'Guardá la tarjeta y mostrásela a tus amigos.', 'p', 'r-sub')}
        <div class="r-final-btns rv" style="--d:3"><button class="r-pill" id="rSave">${I.download}Guardar imagen</button><button class="r-pill r-pill-w" id="rAgain">${I.replay}Ver de nuevo</button><button class="r-link" id="rEnd">Cerrar</button></div>
      </div></div>
      ${band(['Nos vemos en el ' + (year + 1), 'Replay ' + year, 'Seguí jugando'], { light: true, rot: 2.5, b: '4%' })}`,
    enter: el => {
      const w = el.querySelector('#rPosterW'), p = el.querySelector('#rPoster');
      el.onmousemove = e => { const r = w.getBoundingClientRect(); const x = Math.max(-.6, Math.min(.6, (e.clientX - r.left) / r.width - .5)), y = Math.max(-.6, Math.min(.6, (e.clientY - r.top) / r.height - .5)); p.style.setProperty('--rx', `${-y * 14}deg`); p.style.setProperty('--ry', `${x * 18}deg`); p.style.setProperty('--gx', `${(x + .5) * 100}%`); };
      el.onmouseleave = () => { p.style.setProperty('--rx', '0deg'); p.style.setProperty('--ry', '0deg'); };
      setTimeout(() => { if (rec.slideEl !== el) return; burst(...center(p), 200, { up: true, v: 13 }); }, reduced() ? 0 : 800);
    } });
  return S;
}

function countTo(el, n, ms = 1200, fmt = v => v.toLocaleString('es-AR')) {
  if (!el) return; if (reduced()) { el.textContent = fmt(n); return; }
  const t0 = performance.now();
  const step = () => { const p = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(Math.round(n * e)); if (p < 1 && rec.open) setTimeout(step, 16); };
  setTimeout(step, 16);
}

/* ---------- Fondo: degradado holográfico que fluye (WebGL) ---------- */
const hex3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// Cuatro colores por pantalla; el fondo pasa suavemente de una mezcla a la otra
const REC_PAL = [
  ['#4dffa6', '#8ab8ff', '#d7c4ff', '#ff6a4d'],
  ['#7fe3ff', '#b9a6ff', '#4dffa6', '#e6f7ff'],
  ['#ffb36b', '#ff7aa8', '#ffe27a', '#c9a6ff'],
  ['#ffe27a', '#ff9e5e', '#fff3c4', '#9effc8'],
  ['#9effc8', '#d4ff6b', '#6bf0ff', '#b6c8ff'],
  ['#b6a6ff', '#7fd8ff', '#ff9edb', '#e3dcff'],
  ['#ff9edb', '#ffc4a6', '#ff6b9a', '#d7c4ff'],
  ['#ff8a5c', '#ffd36b', '#ff5c8a', '#ffe8c4'],
  ['#ffe27a', '#9effc8', '#fff3c4', '#ffb36b'],
  ['#8ab8ff', '#4dffa6', '#d7c4ff', '#7fe3ff'],
  ['#4dffa6', '#8ab8ff', '#d7c4ff', '#ff6a4d'],
].map(p => p.map(hex3));
const recGL = { cur: REC_PAL[0].map(c => c.slice()), target: REC_PAL[0], surge: 0, raf: 0, m: [.5, .5], mt: [.5, .5], p: [.5, .5, 0] };
function startRecGL() {
  const cv = $('#recGL'); if (!cv) return;
  const gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }); if (!gl) return;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;uniform vec2 u_r;uniform float u_t;uniform vec3 u_c[4];uniform vec2 u_m;uniform vec3 u_p;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n(p);p=p*1.9+vec2(3.1,7.7);a*=.5;}return v;}
vec3 pal(float x){x=fract(x)*4.;return x<1.?mix(u_c[0],u_c[1],smoothstep(0.,1.,x)):x<2.?mix(u_c[1],u_c[2],smoothstep(1.,2.,x)):x<3.?mix(u_c[2],u_c[3],smoothstep(2.,3.,x)):mix(u_c[3],u_c[0],smoothstep(3.,4.,x));}
void main(){vec2 st=gl_FragCoord.xy/u_r;vec2 asp=vec2(u_r.x/u_r.y,1.);float t=u_t*.035;
vec2 dm=(st-u_m)*asp;float inf=exp(-dot(dm,dm)*6.);vec2 dp=(st-u_p.xy)*asp;float rd=length(dp);
vec2 uv=st*asp*.85-dm*inf*.45+dp*u_p.z*.6*exp(-rd*2.2)*sin(rd*16.-u_p.z*5.);
vec2 q=vec2(fbm(uv+vec2(0.,t)),fbm(uv+vec2(5.2,1.3)-t));
vec2 r=vec2(fbm(uv+2.2*q+vec2(1.7,9.2)+t*.7),fbm(uv+2.2*q+vec2(8.3,2.8)-t*.6));
float f=fbm(uv+2.4*r);
vec3 col=pal(f*1.7+r.x*.8+t*.25);
float band=sin((f+r.y)*9.+t*2.)*.5+.5;
col+=pow(band,8.)*.22;
float dark=smoothstep(.55,.85,q.y*.9+r.x*.5)*smoothstep(.15,.75,length(st-.5));
col=mix(col,col*vec3(.22,.12,.14),dark*.8);
col+=inf*.06;col+=u_p.z*.3*smoothstep(.07,0.,abs(rd-(1.-u_p.z)*1.2));
col*=1.02-.18*length(st-.5);
col+=(h(gl_FragCoord.xy+fract(u_t*.37)*91.)-.5)*.025;
gl_FragColor=vec4(col,1.);}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uM = gl.getUniformLocation(pr, 'u_m'), uP = gl.getUniformLocation(pr, 'u_p'), uR = gl.getUniformLocation(pr, 'u_r'), uT = gl.getUniformLocation(pr, 'u_t'), uC = gl.getUniformLocation(pr, 'u_c');
  // Es un degradado suave: alcanza con dibujarlo a un tercio de la resolución y estirarlo
  const size = () => { cv.width = Math.max(2, Math.round(innerWidth / 3)); cv.height = Math.max(2, Math.round(innerHeight / 3)); gl.viewport(0, 0, cv.width, cv.height); };
  size();
  let time = Math.random() * 60, last = performance.now();
  const frame = now => {
    if (!rec.open) return;
    if (cv.width !== Math.max(2, Math.round(innerWidth / 3))) size();
    const dt = Math.min(50, now - last) / 1000; last = now;
    recGL.surge *= 0.95;
    time += dt * (reduced() ? 0.15 : 1 + recGL.surge * 10);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) recGL.cur[i][k] += (recGL.target[i][k] - recGL.cur[i][k]) * 0.04;
    recGL.m[0] += (recGL.mt[0] - recGL.m[0]) * .06; recGL.m[1] += (recGL.mt[1] - recGL.m[1]) * .06; recGL.p[2] *= .965;
    gl.uniform2f(uM, recGL.m[0], recGL.m[1]); gl.uniform3f(uP, recGL.p[0], recGL.p[1], recGL.p[2]);
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, time); gl.uniform3fv(uC, new Float32Array(recGL.cur.flat()));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    recGL.raf = requestAnimationFrame(frame);
  };
  cancelAnimationFrame(recGL.raf); recGL.raf = requestAnimationFrame(frame);
}

/* ---------- Abrir, moverse y cerrar ---------- */
async function openRec() {
  await loadOwnEmoji();
  if (rec.open) return;
  rec.open = true; rec.i = 0; rec.quizDone = false; rec.parts = []; rec.slides = [];
  const el = document.createElement('div'); el.id = 'rec'; el.className = 'rec';
  el.innerHTML = `<canvas id="recGL"></canvas><canvas id="recFx"></canvas>
    <div class="rec-stage"><div class="rec-wait"><span class="r-mark">${I.replay}</span><p>Rebobinando tu año…</p></div></div>
    <button class="rec-close" id="rEndX" aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
  document.body.appendChild(el);
  el.addEventListener('mousemove', e => { const x = e.clientX / innerWidth, y = e.clientY / innerHeight; recGL.mt = [x, 1 - y]; el.style.setProperty('--mx', (x * 2 - 1).toFixed(3)); el.style.setProperty('--my', (y * 2 - 1).toFixed(3)); });
  recGL.cur = REC_PAL[0].map(c => c.slice()); recGL.target = REC_PAL[0];
  startRecGL(); recFX();
  setTimeout(() => el.classList.add('in'), 20);
  const y = await api.yearSummary().catch(() => null);
  if (!rec.open) return;
  if (!y) { el.querySelector('.rec-stage').innerHTML = '<div class="rec-wait"><p>No pudimos cargar tu año. Probá de nuevo en un rato.</p><button class="r-pill" id="rEnd">Cerrar</button></div>'; return; }
  const d = recData(y);
  let genres = [];
  try { const ids = d.topGames.map(t => /^steam-(\d+)$/.exec(t.id)).filter(Boolean).map(m => m[1]); if (ids.length) { const r = await api.steamGenres(ids); genres = Object.values(r).flatMap(v => normGenres(v.g)); } } catch {}
  if (!rec.open) return;
  rec.d = d; rec.slides = recSlides(d, archetype(d, genres));
  el.querySelector('.rec-stage').innerHTML = `${rec.slides.map((s, i) => `<section class="rslide r${i}" data-ri="${i}">${s.html}</section>`).join('')}
    <div class="rec-prog">${rec.slides.map((_, i) => `<i data-rjump="${i}" title="${i + 1}"><b></b></i>`).join('')}</div>
    <button class="rec-nav prev" data-rgo="-1" aria-label="Anterior">${I.chevL}</button><button class="rec-nav next" data-rgo="1" aria-label="Siguiente">${I.chevR}</button>`;
  recGo(0, true);
}
function recGo(i, first) {
  const el = $('#rec'); if (!el || !rec.slides.length) return;
  const n = Math.max(0, Math.min(rec.slides.length - 1, i)); if (n === rec.i && !first) return;
  el.style.setProperty('--dir', n >= rec.i ? 1 : -1); rec.i = n;
  el.querySelectorAll('.rslide').forEach((s, k) => { s.classList.toggle('on', k === n); s.classList.toggle('past', k < n); });
  el.querySelectorAll('.rec-prog i').forEach((p, k) => { p.classList.toggle('done', k < n); p.classList.toggle('on', k === n); });
  el.querySelector('.prev').disabled = n === 0; el.querySelector('.next').disabled = n === rec.slides.length - 1;
  recGL.target = REC_PAL[n % REC_PAL.length];
  if (!first) recGL.surge = 1; // el fondo acelera un instante en cada cambio
  rec.timers.forEach(clearInterval); rec.timers = [];
  const s = el.querySelector(`.rslide[data-ri="${n}"]`); rec.slideEl = s; rec.parts = [];
  s.querySelectorAll('[data-count]').forEach(c => { c.textContent = '0'; });
  rec.slides[n].enter && rec.slides[n].enter(s);
  if (pad.active) padFocus(s.querySelector('button:not([disabled])') || el.querySelector('.next:not([disabled])') || el.querySelector('#rEndX'));
}
function closeRec() {
  const el = $('#rec'); if (!el) return;
  rec.open = false; cancelAnimationFrame(rec.raf); cancelAnimationFrame(recGL.raf); rec.timers.forEach(clearInterval); rec.timers = [];
  el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), 500);
}
async function saveRec() {
  const el = $('#rec'); el.classList.add('shooting');
  await new Promise(r => setTimeout(r, 150));
  const f = await api.saveShot(`${RNAME} ${rec.d ? rec.d.year : ''}`);
  el.classList.remove('shooting');
  if (f) toast('Imagen guardada en Imágenes › Nexo', I.check);
}
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#wrapBtn')) { e.stopImmediatePropagation(); return openRec(); }
  if (!rec.open || !t.closest('#rec')) return;
  // Solo se frenan los clics que maneja esto; los demás llegan a los botones de cada pantalla
  const stop = fn => { e.stopImmediatePropagation(); fn(); };
  if (t.closest('#rEnd, #rEndX')) return stop(closeRec);
  if (t.closest('#rSave')) return stop(saveRec);
  if (t.closest('#rAgain')) return stop(() => { rec.quizDone = false; recGo(0); });
  const g = t.closest('[data-rgo]'); if (g) return stop(() => recGo(rec.i + Number(g.dataset.rgo)));
  const j = t.closest('[data-rjump]'); if (j) return stop(() => recGo(Number(j.dataset.rjump)));
  if (t.closest('.rslide') && !t.closest('button, a, [data-rplat], .r-heat, .r-card, .r-months, .r-rank li, .r-num, .r-poster')) { recGL.p = [e.clientX / innerWidth, 1 - e.clientY / innerHeight, 1]; burst(e.clientX, e.clientY, 36, { v: 7 }); }
}, true);
addEventListener('keydown', e => {
  if (!rec.open) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeRec(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); recGo(rec.i + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); recGo(rec.i - 1); }
}, true);
addEventListener('wheel', e => { if (!rec.open || rec.wheelT > Date.now()) return; rec.wheelT = Date.now() + 700; recGo(rec.i + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
// Mando
const _padRoot114 = padRoot;
padRoot = function () { return rec.open && $('#rec') ? $('#rec') : _padRoot114(); };
const _padPress114 = padPress;
padPress = function (btn) {
  if (rec.open) {
    if (btn === 1 || btn === 8) return closeRec();
    if (btn === 5 || btn === 7) return recGo(rec.i + 1);
    if (btn === 4 || btn === 6) return recGo(rec.i - 1);
    if (btn === 0) { const el = document.activeElement; if (el && el.closest('#rec') && el.tagName === 'BUTTON') el.click(); else recGo(rec.i + 1); return; }
    return _padPress114(btn); // la cruceta mueve entre los botones de la pantalla
  }
  return _padPress114(btn);
};
PAD_ATTRS.push('data-rgo', 'data-ropt', 'data-rplanet', 'data-rjump');

/* ================= Nexo 1.15: descargas e instalaciones en vivo ================= */
// Barra de abajo: la llamada y las descargas van juntas en una sola línea que no tapa nada
function nxTray() { let t = document.getElementById('nxTray'); if (!t) { t = document.createElement('div'); t.id = 'nxTray'; document.body.append(t); } return t; }
function syncTray() {
  const t = document.getElementById('nxTray'); if (!t) return;
  // Orden fijo (juego, llamada, música, grabación, descargas) y una línea entre cada cosa que se ve
  const rank = c => ({ tbGame: 1, vcDock: 2, tbMusic: 3, tbClip: 4, dlDock: 9 }[c.id] || 5);
  const kids = [...t.children], sorted = [...kids].sort((a, b) => rank(a) - rank(b));
  if (sorted.some((c, i) => c !== kids[i])) sorted.forEach(c => t.append(c));
  let first = true, vis = false;
  for (const c of sorted) { const on = !c.classList.contains('out') && getComputedStyle(c).display !== 'none'; c.classList.toggle('tb-sep', on && !first); if (on) { first = false; vis = true; } }
  document.body.classList.toggle('has-tray', vis);
}
window.nxTray = nxTray; window.syncTray = syncTray;
const dl = { list: [], hist: {}, min: true, peak: {}, seen: new Set(), sig: '' };
const fmtBytes = b => b >= 1e9 ? (b / 1e9).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' GB' : b >= 1e6 ? Math.round(b / 1e6).toLocaleString('es-AR') + ' MB' : Math.round(b / 1e3) + ' KB';
const fmtSpeed = b => b >= 1e6 ? (b / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' MB/s' : Math.round(b / 1e3) + ' KB/s';
const fmtEta = s => s == null ? '' : s < 60 ? 'menos de 1 min' : s < 3600 ? `faltan ${Math.round(s / 60)} min` : `faltan ${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`;
const DL_STATE = { downloading: 'Descargando', installing: 'Instalando', paused: 'En pausa', queued: 'En cola' };
const dlIcon = {
  pause: '<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  min: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
};
function dlRing(p) {
  const r = 17, c = 2 * Math.PI * r;
  return `<svg class="dl-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="${r}" class="bg"/><circle cx="20" cy="20" r="${r}" class="fg" style="stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - p)).toFixed(1)}"/></svg>`;
}
function dlItemHTML(it) {
  const p = it.total ? dlShown(it) / it.total : 0, pct = Math.floor(p * 100), unknown = !it.total;
  const live = it.state === 'downloading' || it.state === 'installing';
  const sub = unknown ? 'Epic no informa cuánto falta' : `${fmtBytes(it.done)} de ${fmtBytes(it.total)}`;
  return `<div class="dl-item ${it.state}${unknown ? ' unknown' : ''}${it.state === 'queued' ? ' compact' : ''}${dl.seen.has(it.key) ? '' : ' new'}" data-dlkey="${esc(it.key)}">
    <div class="dl-top">
      <img class="dl-cover" src="${esc(it.cover || '')}" alt="" onerror="this.onerror=null;this.src='${esc(it.coverAlt || '')}'">
      <div class="dl-info"><b>${esc(it.name)}</b><span class="dl-state">${storeLogo(it.store)}${it.kind === 'update' && it.state !== 'paused' && it.state !== 'queued' ? 'Actualizando' : DL_STATE[it.state] || 'Descargando'}</span></div>
      <div class="dl-pct">${unknown ? '' : `<span>${pct}</span><small>%</small>`}</div>
    </div>
    <div class="dl-bar"><i style="width:${unknown ? 100 : (p * 100).toFixed(2)}%"></i></div>
    <div class="dl-nums"><span>${sub}</span>${live && it.speed ? `<span class="dl-speed">${fmtSpeed(it.speed)}</span>` : ''}${live && it.eta != null ? `<span>${fmtEta(it.eta)}</span>` : ''}</div>
    ${unknown ? '' : `<div class="dl-graph"><canvas></canvas><span class="dl-peak"></span></div>`}
    <div class="dl-acts"><button class="btn btn-plain" data-dlopen="${esc(it.store)}" data-dlwhat="pausar">${dlIcon.pause}${it.state === 'paused' ? 'Reanudar' : 'Pausar'}</button><button class="btn btn-plain" data-dlopen="${esc(it.store)}" data-dlwhat="cancelar">${dlIcon.stop}Cancelar</button></div>
  </div>`;
}
function dlGraph(it) {
  const box = document.querySelector(`[data-dlkey="${CSS.escape(it.key)}"] .dl-graph`); if (!box) return;
  const cv = box.querySelector('canvas'), h = dl.hist[it.key] || [], dpr = devicePixelRatio || 1;
  const W = box.clientWidth, H = box.clientHeight; if (!W) return;
  cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const max = Math.max(1, ...h) * 1.15, n = 60, step = W / (n - 1), pts = h.slice(-n);
  const acc = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#ff3b47';
  ctx.strokeStyle = document.body.classList.contains('light') ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.06)'; ctx.lineWidth = 1;
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(0, H * k / 4 + .5); ctx.lineTo(W, H * k / 4 + .5); ctx.stroke(); }
  if (pts.length > 1) {
    const x0 = W - (pts.length - 1) * step, y = v => H - 2 - v / max * (H - 6);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, acc + 'aa'); g.addColorStop(1, acc + '00');
    ctx.beginPath(); ctx.moveTo(x0, H); pts.forEach((v, i) => ctx.lineTo(x0 + i * step, y(v))); ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); pts.forEach((v, i) => i ? ctx.lineTo(x0 + i * step, y(v)) : ctx.moveTo(x0, y(v))); ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    const lx = W, ly = y(pts[pts.length - 1]); ctx.beginPath(); ctx.arc(lx - 3, ly, 3.5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  }
  const pk = box.querySelector('.dl-peak'); pk.textContent = dl.peak[it.key] ? 'Pico ' + fmtSpeed(dl.peak[it.key]) : '';
}
function renderDownloads() {
  let dock = $('#dlDock');
  const list = dl.list;
  // Barrita sobre las tapas de la biblioteca
  document.querySelectorAll('.item .item-dl').forEach(b => { if (!list.some(it => b.closest(`.item[data-id="${CSS.escape(it.key)}"]`))) b.remove(); });
  for (const it of list) {
    const card = document.querySelector(`.item[data-id="${CSS.escape(it.key)}"] .item-frame`); if (!card) continue;
    let b = card.querySelector('.item-dl'); if (!b) { card.insertAdjacentHTML('beforeend', '<div class="item-dl"><i></i><span></span></div>'); b = card.querySelector('.item-dl'); }
    b.classList.toggle('unknown', !it.total); b.querySelector('i').style.width = (it.total ? dlShown(it) / it.total * 100 : 100) + '%';
    b.querySelector('span').textContent = it.total ? `${Math.floor(dlShown(it) / it.total * 100)}%` : '';
  }
  if (!list.length) { if (dock) { dock.classList.add('out'); setTimeout(() => { dock.remove(); syncTray(); }, 300); } document.body.classList.remove('has-dl'); syncTray(); return; }
  if (!dock) { dock = document.createElement('div'); dock.id = 'dlDock'; dock.className = 'dl-dock'; nxTray().append(dock); }
  document.body.classList.add('has-dl'); syncTray();
  const known = list.filter(x => x.total), tot = known.reduce((a, x) => a + x.total, 0), done = known.reduce((a, x) => a + dlShown(x), 0);
  const speed = list.reduce((a, x) => a + (x.speed || 0), 0), p = tot ? done / tot : 0;
  dock.classList.toggle('min', dl.min);
  const sig = list.map(x => x.key + x.state + (x.total ? 1 : 0) + (x.speed ? 1 : 0) + (x.eta != null ? 1 : 0)).join('|') + dl.min;
  if (sig === dl.sig && dock.firstElementChild) {
    const r = dock.querySelector('.dl-ring .fg'), C = 2 * Math.PI * 17; r.style.strokeDashoffset = (C * (1 - p)).toFixed(1);
    dock.querySelector('.dl-ring-t').textContent = tot ? Math.floor(p * 100) + '%' : ''; const hp = dock.querySelector('.dl-hpct'); if (hp) hp.textContent = tot ? Math.floor(p * 100) + '%' : '';
    dock.querySelector('.dl-head-t small').textContent = speed ? fmtSpeed(speed) : list.every(x => x.state === 'paused') ? 'En pausa' : 'Esperando a la tienda…';
    for (const it of list) {
      const el = dock.querySelector(`[data-dlkey="${CSS.escape(it.key)}"]`); if (!el) continue;
      const q = el.querySelector('.dl-pct span'); if (q) q.textContent = Math.floor(dlShown(it) / it.total * 100);
      el.querySelector('.dl-bar i').style.width = (it.total ? dlShown(it) / it.total * 100 : 100).toFixed(2) + '%';
      const tmp = document.createElement('div'); tmp.innerHTML = dlItemHTML(it); el.querySelector('.dl-nums').innerHTML = tmp.querySelector('.dl-nums').innerHTML;
    }
    if (!dl.min) list.forEach(dlGraph);
    return;
  }
  dl.sig = sig;
  dock.innerHTML = `<button class="dl-head" id="dlToggle" title="${dl.min ? 'Mostrar' : 'Achicar'}">${dlRing(p)}<span class="dl-ring-t">${tot ? Math.floor(p * 100) + '%' : ''}</span>
      <span class="dl-head-t"><b>${list.length === 1 ? (list[0].kind === 'update' ? 'Actualizando ' : 'Descargando ') + '<em class="dl-gname">' + esc(list[0].name || '') + '</em>' : `${list.length} descargas`}</b><i class="dl-hpct">${tot ? Math.floor(p * 100) + '%' : ''}</i><small>${speed ? fmtSpeed(speed) : list.every(x => x.state === 'paused') ? 'En pausa' : 'Esperando a la tienda…'}</small></span>${dlIcon.min}</button>
    <div class="dl-list">${list.map(dlItemHTML).join('')}</div>`;
  if (!dl.min) list.forEach(dlGraph);
  list.forEach(x => dl.seen.add(x.key));
}
// Avance suave: entre una lectura y la otra se estima con la velocidad, sin pasarse ni volver para atrás
const dlSmooth = new Map(); // clave -> { shown, real, at, speed }
function dlShown(it) { const s = dlSmooth.get(it.key); return s ? s.shown : it.done; }
function dlTick() {
  if (!dl.list.length) return;
  const now = performance.now(), dock = $('#dlDock');
  let tot = 0, done = 0;
  for (const it of dl.list) {
    if (!it.total) continue;
    const s = dlSmooth.get(it.key); if (!s) continue;
    const live = it.state === 'downloading' || it.state === 'installing';
    const guess = live ? s.real + s.speed * Math.min(8, (now - s.at) / 1000) : s.real;
    const target = Math.min(it.total, Math.max(s.real, guess));
    s.shown = Math.max(s.shown, s.shown + (target - s.shown) * .18);
    tot += it.total; done += s.shown;
    const p = s.shown / it.total;
    if (dock) { const el = dock.querySelector(`[data-dlkey="${CSS.escape(it.key)}"]`); if (el) { el.querySelector('.dl-bar i').style.width = (p * 100).toFixed(3) + '%'; const q = el.querySelector('.dl-pct span'); if (q) q.textContent = Math.floor(p * 100); } }
    const card = document.querySelector(`.item[data-id="${CSS.escape(it.key)}"] .item-dl`); if (card) { card.querySelector('i').style.width = (p * 100).toFixed(3) + '%'; card.querySelector('span').textContent = Math.floor(p * 100) + '%'; }
  }
  if (dock && tot) { const r = dock.querySelector('.dl-ring .fg'); if (r) r.style.strokeDashoffset = (2 * Math.PI * 17 * (1 - done / tot)).toFixed(2); const t = dock.querySelector('.dl-ring-t'); if (t) t.textContent = Math.floor(done / tot * 100) + '%'; }
}
(function dlLoop() { dlTick(); setTimeout(() => requestAnimationFrame(dlLoop), 50); })();
api.onDownloads(({ list, gone }) => {
  const now = performance.now();
  for (const it of list) {
    const s = dlSmooth.get(it.key);
    if (!s) dlSmooth.set(it.key, { shown: it.done, real: it.done, at: now, speed: it.speed || 0 });
    else { if (it.done !== s.real || !it.speed) { s.real = Math.max(it.done, 0); s.at = now; } s.speed = it.speed || 0; if (it.done < s.shown - it.total * .02) s.shown = it.done; }
  }
  for (const k of [...dlSmooth.keys()]) if (!list.some(it => it.key === k)) dlSmooth.delete(k);
  for (const it of list) {
    const h = dl.hist[it.key] || (dl.hist[it.key] = []);
    h.push(it.speed || 0); if (h.length > 120) h.shift();
    dl.peak[it.key] = Math.max(dl.peak[it.key] || 0, it.speed || 0);
  }
  for (const g of gone) {
    delete dl.hist[g.key]; delete dl.peak[g.key];
    if (g.finished) toast(`${g.name} ya está listo para jugar`, I.check);
  }
  const ord = { downloading: 0, installing: 0, paused: 1, queued: 2 };
  dl.list = list.sort((x, y) => (ord[x.state] ?? 1) - (ord[y.state] ?? 1)); renderDownloads();
  if (gone.some(g => g.finished)) setTimeout(() => rescan(true), 1500);
});
api.downloadsNow().then(list => { if (list && list.length) { dl.list = list; renderDownloads(); } }).catch(() => {});
document.addEventListener('click', e => {
  if (e.target.closest('#dlToggle')) { dl.min = !dl.min; dl.sig = ''; return renderDownloads(); }
  if (!dl.min && !e.target.closest('#dlDock')) { dl.min = true; dl.sig = ''; renderDownloads(); }
  const o = e.target.closest('[data-dlopen]'); if (!o) return;
  const store = o.dataset.dlopen, nm = store === 'epic' ? 'Epic Games' : 'Steam';
  api.downloadsOpen(store);
  toast(`Se abren las descargas de ${nm}: tocá ${o.dataset.dlwhat === 'cancelar' ? 'cancelar' : o.textContent.trim().toLowerCase()} ahí`, I.download);
});
PAD_ATTRS.push('data-dlopen');
