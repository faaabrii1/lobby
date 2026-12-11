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
    <div id="ovCall"></div>
    <div class="card sec" style="--d:120ms"><h4>Rendimiento</h4><div class="stats" id="stats"></div></div>
    <div id="ovChat"></div>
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
  if (api.ovChatGet) { renderOv(await api.ovChatGet()); api.onOvChat(renderOv); }
}
/* Llamada y chat de Nexo (lo manda la ventana principal) */
const SV = {
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  micOff: '<svg viewBox="0 0 24 24"><path d="M15 9.5V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5M5 11a7 7 0 0 0 11.4 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18"/></svg>',
  head: '<svg viewBox="0 0 24 24"><path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/></svg>',
  headOff: '<svg viewBox="0 0 24 24"><path d="M3 14v-2a9 9 0 0 1 14.5-7.1M21 12v2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/><path d="M3 3l18 18"/></svg>',
  end: '<svg viewBox="0 0 24 24"><path d="M3 15c5-4.5 13-4.5 18 0l-2 3-3.5-1.3v-2.5a10 10 0 0 0-5 0v2.5L7 18z"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7z"/></svg>',
};
const ini = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
const avH = p => `<span class="av" style="--h:${p.h || 0}">${p.av ? `<img src="${esc(p.av)}" alt="">` : esc(ini(p.who || p.name))}</span>`;
let ovKey = '';
function renderOv(v) {
  const call = $('#ovCall'), chat = $('#ovChat'); if (!call || !chat) return;
  if (!v || !v.login) { call.innerHTML = ''; chat.innerHTML = ''; return; }
  const c = v.voice;
  call.innerHTML = c ? `<div class="card"><h4>En llamada <span>${esc(c.name)}</span></h4>
    <div class="vc-ppl">${c.ppl.map(p => `<div class="vc-p ${p.spk && !p.muted ? 'spk' : ''}">${avH(p)}${p.muted ? `<i class="m">${SV.micOff}</i>` : ''}<small>${esc(p.name)}</small></div>`).join('')}</div>
    ${c.ptt ? '<div class="vc-ptt">Pulsar para hablar está activo</div>' : ''}
    <div class="vc-btns"><button data-ov="mute" class="${c.muted ? 'on' : ''}" title="${c.muted ? 'Activar micrófono' : 'Silenciar micrófono'}">${c.muted ? SV.micOff : SV.mic}</button><button data-ov="deaf" class="${c.deaf ? 'on' : ''}" title="${c.deaf ? 'Volver a escuchar' : 'Ensordecer'}">${c.deaf ? SV.headOff : SV.head}</button><button data-ov="leave" class="end" title="Colgar">${SV.end}</button></div></div>` : '';
  // El chat no se redibuja mientras escribís (solo los mensajes)
  const key = JSON.stringify([v.room, v.msgs, v.unread]); if (key === ovKey) return; ovKey = key;
  if (!v.room) { chat.innerHTML = v.unread.length ? `<div class="card"><h4>Chat</h4><div class="unr">${v.unread.map(u => `<span>${esc(u.name)}<b>${u.n}</b></span>`).join('')}</div></div>` : ''; return; }
  const t = s => new Date(s).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  const list = `${v.msgs.length ? v.msgs.map(m => `<div class="cm">${avH(m)}<div><b class="${m.me ? 'me' : ''}">${esc(m.who)}</b><time>${t(m.at)}</time><p>${esc(m.body)}</p></div></div>`).join('') : '<div class="none">Todavía no hay mensajes.</div>'}`;
  const box = chat.querySelector('#cmList');
  const sameRoom = chat.dataset.room === JSON.stringify(v.room); chat.dataset.room = JSON.stringify(v.room);
  if (box && sameRoom) box.innerHTML = list;
  else chat.innerHTML = `<div class="card"><h4>Chat <span>${esc(v.room.name)}</span></h4><div id="cmList">${list}</div>
    ${v.room.canSend ? `<form class="cm-form" id="cmForm"><input id="cmIn" maxlength="2000" placeholder="Escribir en ${esc(v.room.name)}" autocomplete="off"><button title="Mandar">${SV.send}</button></form>` : ''}
    <div class="unr" id="cmUnr"></div></div>`;
  const u = chat.querySelector('#cmUnr'); if (u) u.innerHTML = v.unread.map(x => `<span>${esc(x.name)}<b>${x.n}</b></span>`).join('');
  const f = chat.querySelector('#cmForm');
  if (f && !f.onsubmit) f.onsubmit = e => { e.preventDefault(); const i = $('#cmIn'); const body = i.value.trim(); if (!body) return; api.ovChatCmd({ t: 'send', body }); i.value = ''; };
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ov]'); if (b) api.ovChatCmd({ t: b.dataset.ov }); });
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
