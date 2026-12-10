// Panel de Nexo para usar mientras jugás (Ctrl+Alt+G): hora, el juego actual, rendimiento, logros, notas y amigos.
const api = window.lobby;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const fmt = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim();
let game = null, notesT = 0, h24 = true;

function clock() {
  const d = new Date();
  const c = $('#clk'); if (!c) return;
  c.querySelector('b').textContent = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: !h24 });
  c.querySelector('span').textContent = d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
}
async function live() {
  try {
    const l = await api.pcLive(); const g = l.gpu || {}; const cpu = l.cpu && typeof l.cpu === 'object' ? l.cpu.total : l.cpu;
    const cls = (v, a, b) => v >= b ? 'hot' : v >= a ? 'warm' : '';
    const ram = l.ram ? Math.round((1 - l.ram.free / l.ram.total) * 100) : null;
    $('#stats').innerHTML = [['CPU', cpu != null ? Math.round(cpu) + '%' : '–', cls(cpu, 70, 90)], ['GPU', g.util != null ? g.util + '%' : '–', cls(g.util, 85, 97)],
      ['TEMP', g.temp != null ? g.temp + '°' : '–', cls(g.temp, 75, 84)], ['RAM', ram != null ? ram + '%' : '–', cls(ram, 80, 92)]]
      .map(([k, v, c]) => `<div class="stat"><i>${k}</i><b class="${c}">${v}</b></div>`).join('');
  } catch {}
}
async function init() {
  const [s, act] = await Promise.all([api.state(), api.activity()]);
  h24 = !s.settings || s.settings.clock24 !== false;
  if (s.settings && s.settings.accent) document.documentElement.style.setProperty('--accent', s.settings.accent);
  const id = act.playing && act.playing[0];
  game = id ? s.games.find(g => g.id === id) : null;
  const today = act.days[act.days.length - 1];
  const todayMin = game && today ? today.games[game.id] || 0 : 0;
  $('#panel').innerHTML = `
    <div class="top sec"><div class="clock" id="clk"><b></b><span></span></div><button class="x" id="close" title="Cerrar (Esc)">${X}</button></div>
    ${game ? `<div class="card game sec" style="--d:60ms">${game.hero || game.cover ? `<img src="${esc(game.hero || game.cover)}" alt="">` : '<div style="height:50px"></div>'}
      <div class="info"><b>${esc(game.name)}</b><div class="times"><span>Hoy <strong>${fmt(todayMin)}</strong></span>${game.playtimeMin ? `<span>En total <strong>${fmt(game.playtimeMin)}</strong></span>` : ''}</div></div></div>`
      : `<div class="card sec" style="--d:60ms"><h4>Ahora</h4><div class="none">Nexo no ve ningún juego abierto. El panel muestra más cosas cuando estás jugando.</div></div>`}
    <div class="card sec" style="--d:120ms"><h4>Rendimiento</h4><div class="stats" id="stats"></div></div>
    ${game && /^steam-/.test(game.id) ? `<div class="card sec" style="--d:180ms" id="achCard"><h4>Logros <span id="achN"></span></h4><div class="none">Cargando…</div></div>` : ''}
    ${game ? `<div class="card sec" style="--d:240ms"><h4>Tus notas <span class="saved" id="saved">Guardado</span></h4><textarea id="notes" placeholder="Dónde quedaste, qué te falta, códigos, lo que sea…">${esc(game.notes || '')}</textarea></div>` : ''}
    <div class="card sec" style="--d:300ms" id="frCard"><h4>Amigos <span id="frN"></span></h4><div class="none">Cargando…</div></div>
    <div class="foot sec" style="--d:360ms"><button class="btn" id="openNexo">Abrir Nexo</button><button class="btn pri" id="back">Volver al juego</button></div>
    <div class="hint"><kbd>Ctrl</kbd> <kbd>Alt</kbd> <kbd>G</kbd> abre y cierra este panel</div>`;
  clock(); live();
  setInterval(clock, 5000); setInterval(live, 2000);
  $('#close').onclick = $('#back').onclick = close;
  $('#openNexo').onclick = () => api.panelOpenNexo();
  const ta = $('#notes');
  if (ta) ta.oninput = () => { clearTimeout(notesT); notesT = setTimeout(async () => { await api.override(game.id, { notes: ta.value }); const s = $('#saved'); s.classList.add('on'); setTimeout(() => s.classList.remove('on'), 1200); }, 500); };
  loadFriends();
  if (game && /^steam-/.test(game.id)) loadAch();
}
async function loadAch() {
  const card = $('#achCard');
  try {
    const d = await api.details(game.id); const a = d && d.achievements;
    if (!a || a.status !== 'ok') { card.querySelector('.none').textContent = a && a.status === 'none' ? 'Este juego no tiene logros.' : 'No se pudieron cargar los logros.'; return; }
    $('#achN').textContent = `${a.unlocked} de ${a.total}`;
    const next = a.list.filter(x => !x.unlocked).sort((x, y) => (y.percent ?? -1) - (x.percent ?? -1)).slice(0, 4);
    card.innerHTML = `<h4>Logros <span>${a.unlocked} de ${a.total}</span></h4><div class="ach-bar"><i style="width:${a.unlocked / a.total * 100}%"></i></div>
      ${next.length ? next.map(x => `<div class="ach">${x.iconLocked || x.icon ? `<img src="${esc(x.iconLocked || x.icon)}" alt="">` : ''}<div><b>${esc(x.name)}</b><small>${esc(x.desc || '')}</small></div>${x.percent != null ? `<span>${x.percent.toFixed(0)}%</span>` : ''}</div>`).join('') : '<div class="none">¡Los tenés todos! 🏆</div>'}`;
  } catch { card.querySelector('.none').textContent = 'No se pudieron cargar los logros.'; }
}
async function loadFriends() {
  const card = $('#frCard');
  try {
    const f = await api.friends();
    if (f.status !== 'ok') { card.querySelector('.none').textContent = 'Conectá Steam en Nexo para ver a tus amigos.'; return; }
    const list = [...f.inGame, ...f.online].slice(0, 8);
    card.innerHTML = `<h4>Amigos <span>${f.inGame.length} jugando · ${f.online.length} conectados</span></h4>${list.length ? list.map(x => `<div class="fr">${x.avatar ? `<img src="${esc(x.avatar)}" alt="">` : ''}<div><b>${esc(x.name)}</b><small class="${x.game ? '' : 'on'}">${esc(x.game || 'Conectado')}</small></div>${x.game ? '<span class="dot"></span>' : ''}</div>`).join('') : '<div class="none">No hay nadie conectado ahora.</div>'}`;
  } catch { card.querySelector('.none').textContent = 'No se pudo cargar.'; }
}
function close() { document.body.classList.add('out'); setTimeout(() => api.panelClose(), 200); }
addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
init();
