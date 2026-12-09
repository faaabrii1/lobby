const api = window.lobby;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STORES = {
  steam:    { name: 'Steam',          color: '#4aa8ff', via: 'Steam' },
  epic:     { name: 'Epic Games',     color: '#d7d7de', via: 'Epic Games' },
  ea:       { name: 'EA',             color: '#ff4d5a', via: 'la app de EA' },
  rockstar: { name: 'Rockstar Games', color: '#fcaf17', via: 'Rockstar Games Launcher' },
  ubisoft:  { name: 'Ubisoft',        color: '#3b82f6', via: 'Ubisoft Connect' },
  xbox:     { name: 'Xbox',           color: '#3fbf3f', via: 'la app de Xbox' },
  roblox:   { name: 'Roblox',         color: '#ff5b5b', via: 'Roblox' },
  manual:   { name: 'Agregados',      color: '#a78bfa', via: null },
};
const ACCENTS = ['#8b5cf6', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#ec4899', '#e5e5e5'];

const I = {
  grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.2A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.8M6.3 6.3C3.8 8 2.5 12 2.5 12S6 19 12 19c1.7 0 3.2-.5 4.5-1.2"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  term: '<svg viewBox="0 0 24 24"><path d="m5 8 4 4-4 4M12 16h7"/></svg>',
  ghost: '<svg viewBox="0 0 24 24"><path d="M6 20V10a6 6 0 0 1 12 0v10l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z"/><path d="M10 11h.01M14 11h.01"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
};

const st = { games: [], settings: {}, view: 'all', store: null, q: '', selected: null, scanning: false, loaded: false };

/* ---------- Utilidades ---------- */
function hue(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
function ago(ts) {
  if (!ts) return 'Nunca jugado';
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'Jugado recién';
  if (m < 60) return `Jugado hace ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `Jugado hace ${h} h`;
  const d = Math.round(h / 24); if (d < 30) return `Jugado hace ${d} ${d === 1 ? 'día' : 'días'}`;
  return 'Jugado hace ' + new Date(ts).toLocaleDateString('es', { day: 'numeric', month: 'short' });
}
function toast(msg, icon = I.check) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = icon + `<span>${esc(msg)}</span>`;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2600);
}
const byId = id => st.games.find(g => g.id === id);
const visible = () => st.games.filter(g => !g.hidden);

/* ---------- Ajustes visuales ---------- */
function applySettings() {
  const s = st.settings, root = document.documentElement;
  root.dataset.theme = s.theme;
  root.style.setProperty('--accent', s.accent);
  root.style.setProperty('--card', s.cardSize + 'px');
  const c = s.accent.replace('#', ''), lum = (parseInt(c.slice(0, 2), 16) * 299 + parseInt(c.slice(2, 4), 16) * 587 + parseInt(c.slice(4, 6), 16) * 114) / 1000;
  root.style.setProperty('--accent-text', lum > 160 ? '#111' : '#fff');
  document.body.classList.toggle('ambient', !!s.ambient);
  document.body.classList.toggle('no-titles', !s.showTitles);
  $('#sort').value = s.sort;
}
async function setSetting(patch) { st.settings = await api.settings(patch); applySettings(); }

/* ---------- Barra lateral ---------- */
function renderSidebar() {
  const v = visible();
  const views = [
    ['all', 'Biblioteca', I.grid, v.length],
    ['fav', 'Favoritos', I.star, v.filter(g => g.fav).length],
    ['recent', 'Recientes', I.clock, v.filter(g => g.lastPlayed).length],
  ];
  $('#views').innerHTML = views.map(([k, n, ic, c]) =>
    `<button class="nav-item ${st.view === k && !st.store ? 'active' : ''}" data-view="${k}">${ic}${n}<span class="count">${c || ''}</span></button>`).join('');
  const counts = {}; v.forEach(g => counts[g.source] = (counts[g.source] || 0) + 1);
  const stores = Object.keys(STORES).filter(k => counts[k]);
  $('#stores').innerHTML = stores.length ? stores.map(k =>
    `<button class="nav-item ${st.store === k ? 'active' : ''}" data-store="${k}"><span class="dot" style="color:${STORES[k].color};background:${STORES[k].color}"></span>${STORES[k].name}<span class="count">${counts[k]}</span></button>`).join('')
    : `<div class="nav-item" style="cursor:default;font-size:12.5px">${st.loaded ? 'Ninguna tienda detectada' : 'Buscando…'}</div>`;
}

/* ---------- Lista filtrada ---------- */
function filtered() {
  let list = visible();
  if (st.store) list = list.filter(g => g.source === st.store);
  if (st.view === 'fav') list = list.filter(g => g.fav);
  if (st.view === 'recent') list = list.filter(g => g.lastPlayed);
  const q = st.q.trim().toLowerCase();
  if (q) list = list.filter(g => g.name.toLowerCase().includes(q) || STORES[g.source].name.toLowerCase().includes(q));
  const sort = st.view === 'recent' ? 'recent' : st.settings.sort;
  const az = (a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  const cmp = {
    recent: (a, b) => (b.lastPlayed - a.lastPlayed) || (b.fav - a.fav) || az(a, b),
    az,
    store: (a, b) => a.source.localeCompare(b.source) || az(a, b),
    most: (a, b) => (b.playCount - a.playCount) || az(a, b),
  }[sort] || az;
  return list.sort((a, b) => (b.fav - a.fav) * (sort === 'recent' ? 0 : 1) || cmp(a, b));
}

/* ---------- Imágenes con respaldo ---------- */
function fallbackHTML(g) {
  const h = hue(g.name);
  const inner = g.icon ? `<img src="${esc(g.icon)}" alt="">` : `<div class="initial">${esc(g.name.trim()[0] || '?').toUpperCase()}</div>`;
  return `<div class="fallback" style="background:linear-gradient(155deg,hsl(${h} 60% 42%),hsl(${(h + 40) % 360} 55% 18%))">${inner}<span>${esc(g.name)}</span></div>`;
}
function wireImg(img, g) {
  img.addEventListener('load', () => img.classList.remove('loading'));
  img.addEventListener('error', () => {
    if (g.coverAlt && !img.dataset.alt) { img.dataset.alt = 1; img.src = g.coverAlt; return; }
    img.insertAdjacentHTML('afterend', fallbackHTML(g)); img.remove();
  });
}

/* ---------- Héroe ---------- */
function heroGame() {
  const sel = st.selected && byId(st.selected);
  if (sel && !sel.hidden) return sel;
  const list = filtered();
  return list.find(g => g.lastPlayed) || list[0] || null;
}
function renderHero() {
  const hero = $('#hero'), g = heroGame(), amb = $('#ambient');
  if (!g) { hero.hidden = true; amb.classList.remove('on'); return; }
  hero.hidden = false;
  const s = STORES[g.source];
  const bg = g.hero || g.coverAlt || g.cover;
  const viaTxt = s.via
    ? `Se abre con ${s.via}: si hay una actualización, ${s.via.replace(/^la app de /, 'la app ')} la descarga antes de iniciar.`
    : 'Juego agregado a mano: se abre directamente.';
  hero.innerHTML = `
    <div class="hero-bg ${bg ? '' : 'blur'}" ${bg ? `style="background-image:url('${esc(bg)}')"` : `style="background:linear-gradient(135deg,hsl(${hue(g.name)} 55% 35%),hsl(${(hue(g.name) + 50) % 360} 50% 14%))"`}></div>
    ${g.icon && !g.hero ? `<img class="hero-icon" src="${esc(g.icon)}" alt="">` : ''}
    <div class="hero-content">
      <div class="hero-eyebrow"><span class="chip"><span class="dot" style="background:${s.color}"></span>${s.name}</span>
        ${g.needsUpdate ? `<span class="chip chip-update">${I.download}Actualización pendiente</span>` : ''}
        <span>${ago(g.lastPlayed)}${g.playCount ? ` · ${g.playCount} ${g.playCount === 1 ? 'vez' : 'veces'}` : ''}</span></div>
      ${g.logoImg ? `<img class="hero-logo" src="${esc(g.logoImg)}" alt="${esc(g.name)}"><h1 class="with-logo">${esc(g.name)}</h1>` : `<h1>${esc(g.name)}</h1>`}
      <div class="hero-actions">
        <button class="btn btn-primary btn-play" data-play="${esc(g.id)}">${I.play}${g.needsUpdate ? 'Actualizar y jugar' : 'Jugar'}</button>
        <button class="icon-btn ${g.fav ? 'on' : ''}" data-fav="${esc(g.id)}" title="${g.fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}">${I.star}</button>
        <button class="icon-btn" data-more="${esc(g.id)}" title="Más opciones">${I.dots}</button>
      </div>
      <div class="hero-note">${I.info}${esc(viaTxt)}</div>
    </div>`;
  const logo = hero.querySelector('.hero-logo');
  if (logo) {
    logo.onload = () => hero.classList.add('has-logo');
    logo.onerror = () => { logo.remove(); hero.classList.remove('has-logo'); };
  }
  hero.classList.remove('has-logo');
  // si la imagen grande no existe, se usa la portada difuminada
  if (bg) {
    const test = new Image();
    test.onerror = () => {
      const alt = [g.coverAlt, g.cover].find(u => u && u !== bg);
      const el = hero.querySelector('.hero-bg'); if (!el) return;
      if (alt) { el.style.backgroundImage = `url('${alt}')`; if (alt === g.cover) el.classList.add('blur'); }
      else { el.style.background = `linear-gradient(135deg,hsl(${hue(g.name)} 55% 35%),hsl(${(hue(g.name) + 50) % 360} 50% 14%))`; }
    };
    test.src = bg;
  }
  amb.style.backgroundImage = g.cover || bg ? `url('${g.cover || bg}')` : 'none';
  amb.classList.toggle('on', !!(g.cover || bg));
}

/* ---------- Grilla ---------- */
function renderGrid() {
  const grid = $('#grid'), empty = $('#empty');
  if (!st.loaded && !st.games.length) {
    grid.innerHTML = Array.from({ length: 12 }, () => '<div class="card skeleton"><div class="card-art"></div></div>').join('');
    $('#gridCount').textContent = ''; empty.hidden = true; return;
  }
  const list = filtered();
  const title = st.store ? STORES[st.store].name : { all: 'Tu biblioteca', fav: 'Favoritos', recent: 'Jugados recientemente' }[st.view];
  $('#gridTitle').textContent = st.q ? `Resultados para “${st.q}”` : title;
  $('#gridCount').textContent = list.length ? `${list.length} ${list.length === 1 ? 'juego' : 'juegos'}` : '';
  grid.innerHTML = list.map((g, i) => {
    const s = STORES[g.source];
    return `<div class="card ${st.selected === g.id ? 'selected' : ''}" tabindex="0" data-id="${esc(g.id)}" style="animation-delay:${Math.min(i, 24) * 22}ms">
      <div class="card-art">
        ${g.cover ? `<img class="loading" src="${esc(g.cover)}" alt="" draggable="false">` : fallbackHTML(g)}
        <div class="card-badges">
          ${g.needsUpdate ? `<span class="badge update">${I.download}Actualizar</span>` : `<span class="badge"><span class="dot" style="background:${s.color}"></span>${s.name}</span>`}
          ${g.fav ? `<span class="fav-star">${I.star}</span>` : ''}
        </div>
        <button class="card-play" data-play="${esc(g.id)}" title="Jugar">${I.play}</button>
      </div>
      <div class="card-title" title="${esc(g.name)}">${esc(g.name)}</div>
      <div class="card-sub">${s.name}</div>
    </div>`;
  }).join('');
  grid.querySelectorAll('.card').forEach(c => { const img = c.querySelector('.card-art > img'); if (img) wireImg(img, byId(c.dataset.id)); });

  empty.hidden = list.length > 0;
  if (!list.length) {
    if (st.q) empty.innerHTML = `${I.ghost.replace('<svg', '<svg class="big"')}<h3>No encontramos “${esc(st.q)}”</h3><p>Probá con otro nombre, o agregalo a mano.</p>`;
    else if (st.view === 'fav') empty.innerHTML = `${I.star.replace('<svg', '<svg class="big"')}<h3>Todavía no tenés favoritos</h3><p>Tocá la estrella de un juego para tenerlo siempre arriba.</p>`;
    else if (st.view === 'recent') empty.innerHTML = `${I.clock.replace('<svg', '<svg class="big"')}<h3>Nada por acá todavía</h3><p>Los juegos que abras desde Lobby van a aparecer acá.</p>`;
    else empty.innerHTML = `${I.ghost.replace('<svg', '<svg class="big"')}<h3>No encontramos juegos</h3><p>Lobby busca en Steam, Epic, EA, Rockstar, Ubisoft, Xbox y Roblox.<br>Si tenés un juego suelto, agregalo a mano.</p><button class="btn btn-primary" data-action="add">Agregar juego</button>`;
  }
}

function render() { renderSidebar(); renderHero(); renderGrid(); }

/* ---------- Acciones ---------- */
async function play(id) {
  const g = byId(id); if (!g) return;
  await api.launch(id);
  const s = STORES[g.source];
  toast(s.via ? `Abriendo ${g.name} con ${s.via}…` : `Abriendo ${g.name}…`, I.play.replace('<svg', '<svg style="fill:currentColor;stroke:none"'));
  g.lastPlayed = Date.now(); g.playCount++;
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
    if (!silent) toast(`Listo: ${visible().length} juegos encontrados`);
    else if (st.games.length > before && before) toast(`${st.games.length - before} juego(s) nuevo(s) detectado(s)`);
  } finally { st.scanning = false; $('#rescan').classList.remove('spin'); }
}
async function addGame() {
  const r = await api.addManual();
  if (!r) return;
  st.view = 'all'; st.store = null; st.selected = r.added;
  await update(r);
  toast('Juego agregado');
}

/* ---------- Menú contextual ---------- */
function openMenu(id, x, y) {
  const g = byId(id); if (!g) return;
  const m = $('#menu');
  m.innerHTML = `
    <button data-m="play">${I.play}Jugar</button>
    ${g.update ? `<button data-m="update">${I.download}Ver descargas en ${STORES[g.source].name}</button>` : ''}
    <button data-m="fav">${I.star}${g.fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}</button>
    <hr>
    <button data-m="rename">${I.edit}Cambiar nombre</button>
    <button data-m="webcover">${I.image}Buscar portada en internet</button>
    <button data-m="cover">${I.folder}Usar una imagen de mi PC</button>
    ${g.customCover || g.name !== g.originalName ? `<button data-m="reset">${I.clock}Restaurar nombre y portada</button>` : ''}
    ${g.source === 'manual' ? `<button data-m="args">${I.term}Opciones de inicio</button>` : ''}
    ${g.dir ? `<button data-m="folder">${I.folder}Abrir carpeta del juego</button>` : ''}
    <hr>
    <button data-m="hide">${I.eyeOff}Ocultar de la biblioteca</button>
    ${g.source === 'manual' ? `<button data-m="remove" class="danger">${I.trash}Quitar de Lobby</button>` : ''}`;
  m.hidden = false;
  const r = m.getBoundingClientRect();
  m.style.left = Math.min(x, innerWidth - r.width - 10) + 'px';
  m.style.top = Math.min(y, innerHeight - r.height - 10) + 'px';
  m.onclick = async e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    closeMenu();
    const a = b.dataset.m;
    if (a === 'play') play(id);
    else if (a === 'update') api.openUpdate(id);
    else if (a === 'fav') toggleFav(id);
    else if (a === 'rename') prompt_('Cambiar nombre', 'Así se va a ver en tu biblioteca.', g.name, async v => { if (v.trim()) await update(await api.override(id, { name: v.trim() === g.originalName ? null : v.trim() })); });
    else if (a === 'webcover') openCoverPicker(id);
    else if (a === 'cover') { const r2 = await api.pickCover(id); if (r2) { await update(r2); toast('Portada actualizada'); } }
    else if (a === 'reset') await update(await api.override(id, { name: null, cover: null, coverUrl: null }));
    else if (a === 'args') prompt_('Opciones de inicio', 'Parámetros que se pasan al .exe (por ejemplo: -windowed -novid).', (g.launch && g.launch.args) || '', async v => { await update(await api.setArgs(id, v)); });
    else if (a === 'folder') api.openFolder(id);
    else if (a === 'hide') { if (st.selected === id) st.selected = null; await update(await api.override(id, { hidden: true })); toast(`${g.name} oculto · lo podés mostrar desde Ajustes`, I.eyeOff); }
    else if (a === 'remove') confirm_(`¿Quitar ${g.name}?`, 'Solo se quita de Lobby. El juego no se borra de tu PC.', 'Quitar', async () => { if (st.selected === id) st.selected = null; await update(await api.removeManual(id)); });
  };
}
const closeMenu = () => { $('#menu').hidden = true; };

/* ---------- Modales ---------- */
function modal(html, onReady) {
  $('#modalBox').innerHTML = html; $('#modal').hidden = false; onReady && onReady($('#modalBox'));
}
const closeModal = () => { $('#modal').hidden = true; $('#modalBox').innerHTML = ''; };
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

async function openCoverPicker(id) {
  const g = byId(id); if (!g) return;
  modal(`<h3>Portadas para ${esc(g.name)}</h3><p class="lead">Elegí la que más te guste. Las imágenes vienen de SteamGridDB.</p><div class="picker" id="pick"><div class="picker-msg">Buscando portadas…</div></div>
    <div class="actions"><button class="btn btn-plain" data-close>Cerrar</button></div>`);
  const r = await api.webCovers(id);
  const box = $('#pick'); if (!box) return;
  if (r.error === 'sinclave' || r.error === 'clave') { closeModal(); return openKeyHelp(r.error === 'clave', () => openCoverPicker(id)); }
  if (r.error || !r.items.length) { box.innerHTML = `<div class="picker-msg">${r.error ? 'No se pudo conectar. Revisá tu internet.' : 'No encontramos portadas para este juego. Probá cambiarle el nombre y buscar de nuevo.'}</div>`; return; }
  box.innerHTML = r.items.map(x => `<button class="pick" data-url="${esc(x.url)}"><img src="${esc(x.thumb)}" alt="" loading="lazy"></button>`).join('');
  box.onclick = async e => {
    const b = e.target.closest('.pick'); if (!b) return;
    closeModal(); await update(await api.setWebCover(id, b.dataset.url)); toast('Portada actualizada');
  };
}
function openKeyHelp(invalid, after) {
  modal(`<h3>Conectar SteamGridDB</h3>
    <p class="lead">${invalid ? '<b>Esa clave no funcionó.</b> ' : ''}Lobby ya trae una clave para buscar portadas. Es opcional: si querés usar la tuya (gratis), seguí estos pasos. Dejalo vacío para volver a la incluida.</p>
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

function openSettings() {
  const s = st.settings;
  const hidden = st.games.filter(g => g.hidden);
  const tg = (k, label, sub) => `<div class="row"><label>${label}<small>${sub}</small></label><button class="toggle ${s[k] ? 'on' : ''}" data-tg="${k}"></button></div>`;
  modal(`
    <h3>Ajustes</h3><p class="lead">Hacé que Lobby se vea como vos quieras.</p>
    <div class="row"><label>Tema</label><div class="seg"><button data-theme="dark" class="${s.theme === 'dark' ? 'on' : ''}">Oscuro</button><button data-theme="light" class="${s.theme === 'light' ? 'on' : ''}">Claro</button></div></div>
    <div class="row"><label>Color principal</label><div class="swatches">
      ${ACCENTS.map(c => `<button class="swatch ${s.accent === c ? 'on' : ''}" data-accent="${c}" style="background:${c}"></button>`).join('')}
      <label class="swatch swatch-custom ${ACCENTS.includes(s.accent) ? '' : 'on'}" title="Elegir otro color"><input type="color" id="accentPick" value="${s.accent}"></label>
    </div></div>
    <div class="row"><label>Tamaño de las portadas<small>Más chicas para ver más juegos a la vez.</small></label><input type="range" id="cardSize" min="130" max="250" step="5" value="${s.cardSize}"></div>
    ${tg('showTitles', 'Mostrar nombres', 'El nombre del juego debajo de cada portada.')}
    ${tg('ambient', 'Fondo ambiente', 'El fondo toma los colores del juego elegido.')}
    ${tg('minimizeOnPlay', 'Minimizar al jugar', 'Lobby se esconde cuando abrís un juego.')}
    <div class="row" style="flex-direction:column;align-items:stretch"><label>Juegos ocultos<small>${hidden.length ? 'Tocá “Mostrar” para devolverlos a la biblioteca.' : 'No tenés juegos ocultos. Podés ocultar uno con clic derecho.'}</small></label>
      ${hidden.length ? `<div class="hidden-list">${hidden.map(g => `<div><span>${esc(g.name)}</span><button data-unhide="${esc(g.id)}">Mostrar</button></div>`).join('')}</div>` : ''}</div>
    <div class="row"><label>Portadas y logos de internet<small>Activado: los juegos sin portada, fondo o logo los buscan solos en SteamGridDB.${s.sgdbKey ? ' Usando tu propia clave.' : ''}</small></label><button class="btn btn-plain" id="sgOpen">${s.sgdbKey ? 'Cambiar clave' : 'Usar mi clave'}</button></div>
    <div class="row"><label>Copia de seguridad<small>Guardá favoritos, portadas, nombres y ajustes en un archivo, para no perderlos si cambiás de PC.</small></label><div style="display:flex;gap:8px"><button class="btn btn-plain" id="bkSave">Guardar copia</button><button class="btn btn-plain" id="bkLoad">Restaurar</button></div></div>
    <div class="row" style="flex-direction:column;align-items:stretch"><label>¿Cómo se actualizan los juegos?</label>
      <div class="info-box">${I.info}<div>Lobby abre cada juego a través de su tienda (Steam, Epic, EA, Rockstar, Ubisoft, Xbox o Roblox). La tienda revisa si hay una actualización y la descarga <b>antes</b> de iniciar la partida. Si tenés las tiendas cerradas, los juegos se actualizan cuando los abrís desde acá.</div></div></div>
    <div class="row"><label>Versión de Lobby<small><span>${esc(upd.current || '')}</span> · <span id="verStatus">${esc(updateText(upd))}</span></small></label>${upd.packaged ? '<button class="btn btn-plain" id="checkUpd">Buscar actualizaciones</button>' : ''}</div>
    <div class="actions"><button class="btn btn-plain" id="sRescan">Volver a buscar juegos</button><button class="btn btn-primary" data-close>Listo</button></div>`,
  box => {
    box.onclick = async e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.theme) { await setSetting({ theme: t.dataset.theme }); openSettings(); }
      else if (t.dataset.accent) { await setSetting({ accent: t.dataset.accent }); openSettings(); }
      else if (t.dataset.tg) { await setSetting({ [t.dataset.tg]: !st.settings[t.dataset.tg] }); openSettings(); }
      else if (t.dataset.unhide) { await update(await api.override(t.dataset.unhide, { hidden: null })); openSettings(); }
      else if (t.id === 'sRescan') { closeModal(); rescan(); }
      else if (t.id === 'sgOpen') openKeyHelp(false);
      else if (t.id === 'bkSave') { const f = await api.backupSave(); if (f) toast('Copia guardada'); }
      else if (t.id === 'bkLoad') confirm_('¿Restaurar una copia?', 'Vas a reemplazar tus favoritos, portadas, nombres y ajustes actuales por los de la copia.', 'Elegir copia', async () => {
        const r = await api.backupRestore(); if (!r) return;
        if (r.error) return toast('Ese archivo no es una copia de Lobby', I.info);
        await update(r); toast('Copia restaurada');
      });
    };
    box.querySelector('#cardSize').oninput = e => document.documentElement.style.setProperty('--card', e.target.value + 'px');
    box.querySelector('#cardSize').onchange = e => setSetting({ cardSize: +e.target.value });
    box.querySelector('#accentPick').onchange = async e => { await setSetting({ accent: e.target.value }); openSettings(); };
  });
}

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  if (!t.closest('#menu')) closeMenu();
  const w = t.closest('[data-win]'); if (w) return api.win(w.dataset.win);
  if (t.closest('[data-close]') || t.id === 'modal') return closeModal();
  const p = t.closest('[data-play]'); if (p) { e.stopPropagation(); return play(p.dataset.play); }
  const f = t.closest('[data-fav]'); if (f) return toggleFav(f.dataset.fav);
  const mo = t.closest('[data-more]'); if (mo) { const r = mo.getBoundingClientRect(); return openMenu(mo.dataset.more, r.left, r.bottom + 6); }
  const v = t.closest('[data-view]'); if (v) { st.view = v.dataset.view; st.store = null; st.selected = null; return render(); }
  const s = t.closest('[data-store]'); if (s) { st.store = st.store === s.dataset.store ? null : s.dataset.store; st.view = 'all'; st.selected = null; return render(); }
  if (t.closest('[data-action="add"]')) return addGame();
  const c = t.closest('.card[data-id]');
  if (c) { st.selected = c.dataset.id; renderHero(); document.querySelectorAll('.card.selected').forEach(x => x.classList.remove('selected')); c.classList.add('selected'); $('#main').scrollTo({ top: 0 }); }
});
document.addEventListener('dblclick', e => { const c = e.target.closest('.card[data-id]'); if (c && !e.target.closest('[data-play]')) play(c.dataset.id); });
document.addEventListener('contextmenu', e => {
  const c = e.target.closest('.card[data-id]'); e.preventDefault();
  if (c) openMenu(c.dataset.id, e.clientX, e.clientY); else closeMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMenu(); if (!$('#modal').hidden) closeModal(); else if (st.q) { $('#q').value = ''; st.q = ''; render(); } }
  if ((e.ctrlKey && e.key.toLowerCase() === 'f') || (e.key === '/' && document.activeElement.tagName !== 'INPUT')) { e.preventDefault(); $('#q').focus(); }
  if (e.key === 'Enter' && document.activeElement.classList.contains('card')) play(document.activeElement.dataset.id);
});
$('#q').addEventListener('input', e => { st.q = e.target.value; st.selected = null; renderHero(); renderGrid(); });
$('#sort').addEventListener('change', e => setSetting({ sort: e.target.value }).then(render));
$('#rescan').addEventListener('click', () => rescan(false));
$('#addGame').addEventListener('click', addGame);
$('#openSettings').addEventListener('click', openSettings);
$('#main').addEventListener('scroll', e => { closeMenu(); $('.toolbar').classList.toggle('scrolled', e.target.scrollTop > 8); });
window.addEventListener('blur', closeMenu);

/* ---------- Actualizaciones de Lobby ---------- */
let upd = {};
function updateText(u) {
  return { checking: 'Buscando actualizaciones…', downloading: `Descargando la versión ${u.version || ''}…`, ready: `La versión ${u.version} está lista`,
    latest: 'Tenés la última versión', error: 'No se pudo buscar actualizaciones (¿sin internet?)' }[u.status] || '';
}
function renderUpdate() {
  const c = $('#updateCard');
  if (upd.status === 'downloading') {
    c.hidden = false;
    c.innerHTML = `<b>Nueva versión ${esc(upd.version || '')}</b><span>Descargando en segundo plano…</span><div class="bar"><i style="width:${upd.percent || 0}%"></i></div>`;
  } else if (upd.status === 'ready') {
    c.hidden = false;
    c.innerHTML = `<b>Lobby ${esc(upd.version)} está lista</b><span>Reiniciá para usar la nueva versión. Si no, se instala sola al cerrar.</span><button class="btn btn-primary" data-action="install-update">Reiniciar y actualizar</button>`;
  } else c.hidden = true;
  const line = document.querySelector('#verStatus'); if (line) line.textContent = updateText(upd);
}
api.onUpdate(u => { const was = upd.status; upd = { ...upd, ...u }; renderUpdate(); if (u.status === 'ready' && was !== 'ready') toast(`Nueva versión de Lobby lista (${u.version})`, I.download); });
document.addEventListener('click', e => {
  if (e.target.closest('[data-action="install-update"]')) api.installUpdate();
  if (e.target.closest('#checkUpd')) { upd.status = 'checking'; renderUpdate(); api.checkUpdate(); }
});

/* ---------- Inicio ---------- */
(async () => {
  upd = await api.updateState(); renderUpdate();
  const s = await api.state();
  await update(s);
  if (s.scannedAt) { st.loaded = true; render(); rescan(true); }   // muestra lo guardado y busca novedades en segundo plano
  else rescan(true).then(() => toast(`¡Bienvenido! Encontramos ${visible().length} juegos`));
  setInterval(() => rescan(true), 10 * 60 * 1000);                  // revisa cada 10 min si hay juegos nuevos o actualizaciones
})();
