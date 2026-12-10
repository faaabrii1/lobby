/* ================= Nexo 1.16: Chat (servidores, canales, mensajes privados y amigos) =================
   Funciona con Supabase: cada Nexo entra con una cuenta anónima propia, y las reglas de la base
   (supabase/chat.sql) hacen que cada uno solo lea lo de sus servidores y sus privados. */
(() => {
const SB_URL = 'https://jguerpxildcjekzpjvrz.supabase.co';
const SB_KEY = 'sb_publishable_4SyGXQIDERg10Z8JTiOzuw_L8GuQZpK';
const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nexo-chat-auth' } });
window.nexoChat = sb;

const C = {
  started: false, me: null, servers: [], dms: [], friends: [], profiles: new Map(), online: new Map(),
  view: { type: 'home' }, channels: [], members: [], room: null, msgs: [], reacts: new Map(), loadingOld: false, noMore: false,
  reply: null, editing: null, typing: new Map(), unread: new Map(), err: '', pres: null, live: null,
};
const QUICK = ['👍', '❤️', '😂', '🔥', '😮', '😢', '🎮', '🏆'];
const EMOJIS = ['😀', '😂', '🤣', '😊', '😍', '😎', '🤔', '😮', '😢', '😡', '🥳', '😴', '👍', '👎', '👏', '🙌', '🙏', '💪', '❤️', '💔', '🔥', '✨', '💯', '🎉', '🎮', '🕹️', '🏆', '🥇', '💀', '👀', '🤝', '✅', '❌', '⚡', '🍕', '🎧'];
const lastRead = JSON.parse(localStorage.getItem('nexo-chat-read') || '{}');
const saveRead = () => localStorage.setItem('nexo-chat-read', JSON.stringify(lastRead));
const ic = {
  home: '<svg viewBox="0 0 24 24"><path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  hash: '<svg viewBox="0 0 24 24"><path d="M9 4 7 20M17 4l-2 16M4 9h16M3 15h16"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="m4 12 16-8-6 16-2.5-6.5z"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>',
  reply: '<svg viewBox="0 0 24 24"><path d="M10 8 5 12l5 4M5 12h9a5 5 0 0 1 5 5v1"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
  pad: '<svg viewBox="0 0 24 24"><path d="M7 8h10a4 4 0 0 1 4 4l.5 4a2.5 2.5 0 0 1-4.5 1.6L15.5 16h-7L7 17.6A2.5 2.5 0 0 1 2.5 16L3 12a4 4 0 0 1 4-4zM8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01"/></svg>',
};

/* ---------- Utilidades ---------- */
const hue = s => [...String(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const avatar = (p, cls = '') => {
  if (!p) return `<span class="cv ${cls}"></span>`;
  const on = C.online.has(p.id) && p.status !== 'invisible' ? (p.status === 'dnd' ? 's-dnd' : p.status === 'idle' ? 's-idle' : 's-on') : 's-off';
  return `<span class="cv ${cls}" style="--h:${hue(p.id)}">${p.avatar ? `<img src="${esc(p.avatar)}" alt="">` : `<b>${esc(initials(p.name))}</b>`}<i class="cv-dot ${on}"></i></span>`;
};
const timeOf = d => { const t = new Date(d), now = new Date(); const hm = t.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); if (t.toDateString() === now.toDateString()) return 'Hoy ' + hm; const y = new Date(now - 864e5); if (t.toDateString() === y.toDateString()) return 'Ayer ' + hm; return t.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) + ' ' + hm; };
function fmtBody(s) {
  let h = esc(s);
  h = h.replace(/```([\s\S]+?)```/g, '<pre>$1</pre>').replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/~~([^~\n]+)~~/g, '<s>$1</s>')
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noreferrer">$1</a>')
    .replace(/(^|\s)@([\wáéíóúñÁÉÍÓÚÑ.-]{2,32})/g, (m, a, n) => `${a}<span class="mention${C.me && n.toLowerCase() === C.me.name.toLowerCase() ? ' me' : ''}">@${n}</span>`);
  return h.replace(/\n/g, '<br>');
}
const onlyEmoji = s => /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\s|‍|️){1,12}$/u.test(s) && /\p{Extended_Pictographic}/u.test(s);
const prof = id => C.profiles.get(id);
async function loadProfiles(ids) {
  const need = [...new Set(ids)].filter(id => id && !C.profiles.has(id));
  if (!need.length) return;
  const { data } = await sb.from('profiles').select('*').in('id', need);
  (data || []).forEach(p => C.profiles.set(p.id, p));
}
const roomKey = () => C.room ? C.room.type + ':' + C.room.id : '';
const sqlErr = e => /relation .* does not exist|schema cache|Could not find the table/i.test((e && e.message) || '');

/* ---------- Entrar ---------- */
async function start() {
  if (C.started) return; C.started = true;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return render();
  await afterLogin(session.user);
}
async function afterLogin(user) {
  let { data: me, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) { C.err = sqlErr(error) ? 'sql' : error.message; return render(); }
  if (!me) { C.needName = true; return render(); }
  C.me = me; C.profiles.set(me.id, me); C.err = ''; C.needName = false;
  await Promise.all([loadServers(), loadDms(), loadFriends()]);
  subscribe(); presence(); listenRing(); trackGame(); setInterval(trackGame, 30000);
  await computeUnread();
  render();
}
async function login(name) {
  name = name.trim().slice(0, 32);
  if (name.length < 2) return toast('Elegí un nombre de al menos 2 letras', I.info);
  let { data: { session } } = await sb.auth.getSession();
  if (!session) {
    const r = await sb.auth.signInAnonymously();
    if (r.error) { C.err = /anonymous/i.test(r.error.message) ? 'anon' : r.error.message; return render(); }
    session = r.data.session;
  }
  const avatarUrl = await steamAvatar();
  const { error } = await sb.from('profiles').insert({ id: session.user.id, name, avatar: avatarUrl });
  if (error) { C.err = sqlErr(error) ? 'sql' : error.message; return render(); }
  await afterLogin(session.user);
}
async function steamAvatar() {
  try { const f = await api.friends(); return (f && f.me && f.me.avatar) || null; } catch { return null; }
}

/* ---------- Datos ---------- */
async function loadServers() {
  const { data } = await sb.from('members').select('role, servers(*)').eq('user_id', C.me.id);
  C.servers = (data || []).map(r => ({ ...r.servers, role: r.role })).filter(s => s.id).sort((a, b) => a.created_at < b.created_at ? -1 : 1);
}
async function loadDms() {
  const { data } = await sb.from('dms').select('*').order('created_at', { ascending: false });
  C.dms = (data || []).map(d => ({ ...d, other: d.a === C.me.id ? d.b : d.a }));
  await loadProfiles(C.dms.map(d => d.other));
}
async function loadFriends() {
  const { data } = await sb.from('friends').select('*');
  C.friends = (data || []).map(f => ({ ...f, other: f.a === C.me.id ? f.b : f.a }));
  await loadProfiles(C.friends.map(f => f.other));
}
async function loadServer(id) {
  const [ch, mem] = await Promise.all([
    sb.from('channels').select('*').eq('server_id', id).order('position'),
    sb.from('members').select('*').eq('server_id', id),
  ]);
  C.channels = ch.data || []; C.members = mem.data || [];
  await loadProfiles(C.members.map(m => m.user_id));
}
async function computeUnread() {
  const { data } = await sb.from('messages').select('id, channel_id, dm_id, author').neq('author', C.me.id).order('id', { ascending: false }).limit(300);
  C.unread.clear();
  for (const m of data || []) { const k = m.channel_id ? 'ch:' + m.channel_id : 'dm:' + m.dm_id; if (m.id > (lastRead[k] || 0)) C.unread.set(k, (C.unread.get(k) || 0) + 1); }
  // Los canales de un servidor: para saber de qué servidor es cada canal
  if (C.servers.length) { const { data: chs } = await sb.from('channels').select('id, server_id').in('server_id', C.servers.map(s => s.id)); C.chanServer = new Map((chs || []).map(c => [c.id, c.server_id])); }
  badge();
}
function badge() {
  const n = [...C.unread.entries()].filter(([k]) => k.startsWith('dm:')).reduce((a, [, v]) => a + v, 0) + [...C.unread.keys()].filter(k => k.startsWith('ch:')).length;
  const b = $('#chatBadge'); if (b) { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }
}

/* ---------- Tiempo real ---------- */
function subscribe() {
  if (C.live) sb.removeChannel(C.live);
  C.live = sb.channel('nexo-db')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, ({ new: m }) => onMessage(m))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, ({ new: m }) => { const i = C.msgs.findIndex(x => x.id === m.id); if (i > -1) { C.msgs[i] = { ...C.msgs[i], ...m }; renderMsgs(); } })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, ({ old }) => { const i = C.msgs.findIndex(x => x.id === old.id); if (i > -1) { C.msgs.splice(i, 1); renderMsgs(); } })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, ({ new: n, old: o }) => { const id = (n && n.message_id) || (o && o.message_id); if (C.msgs.some(m => m.id === id)) loadReacts([id]).then(renderMsgs); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, async () => { await loadServers(); if (C.view.type === 'server') await loadServer(C.view.id); render(); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'channels' }, async () => { if (C.view.type === 'server') { await loadServer(C.view.id); render(); } })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, async () => { await loadFriends(); render(); })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, ({ new: p }) => { C.profiles.set(p.id, p); if (p.id === C.me.id) C.me = p; renderSoft(); })
    .subscribe();
}
async function onMessage(m) {
  const k = m.channel_id ? 'ch:' + m.channel_id : 'dm:' + m.dm_id;
  await loadProfiles([m.author]);
  if (m.dm_id && !C.dms.some(d => d.id === m.dm_id)) await loadDms();
  if (roomKey() === k) {
    if (!C.msgs.some(x => x.id === m.id)) { C.msgs.push(m); renderMsgs(true); }
    if (st.tab === 'chat' && document.hasFocus()) { lastRead[k] = m.id; saveRead(); }
    else if (m.author !== C.me.id) C.unread.set(k, (C.unread.get(k) || 0) + 1);
  } else if (m.author !== C.me.id) { C.unread.set(k, (C.unread.get(k) || 0) + 1); if (m.channel_id && C.chanServer && !C.chanServer.has(m.channel_id)) computeUnread(); }
  C.typing.delete(m.author);
  if (m.author !== C.me.id) {
    const mentioned = C.me && new RegExp('@' + C.me.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(m.body);
    if ((m.dm_id || mentioned) && (st.tab !== 'chat' || !document.hasFocus() || roomKey() !== k)) {
      const a = prof(m.author);
      try { const n = new Notification(a ? a.name : 'Nexo', { body: m.body || '📷 Imagen', silent: false }); n.onclick = () => { api.showWin && api.showWin(); setTab('chat'); openRoom(m.dm_id ? { type: 'dm', id: m.dm_id } : { type: 'channel', id: m.channel_id }); }; } catch {}
    }
  }
  badge(); renderSoft();
}
function presence() {
  if (C.pres) sb.removeChannel(C.pres);
  C.pres = sb.channel('nexo-online', { config: { presence: { key: C.me.id } } });
  C.pres.on('presence', { event: 'sync' }, () => {
    C.online.clear();
    for (const [id, metas] of Object.entries(C.pres.presenceState())) C.online.set(id, metas[metas.length - 1] || {});
    renderSoft();
  });
  C.pres.on('broadcast', { event: 'typing' }, ({ payload }) => {
    if (!payload || payload.id === C.me.id) return;
    C.typing.set(payload.id, { room: payload.room, until: Date.now() + 4000 }); renderTyping();
    setTimeout(renderTyping, 4100);
  });
  C.pres.subscribe(async s => { if (s === 'SUBSCRIBED') await C.pres.track({ game: C.me.game || null, at: Date.now() }); });
}
let lastGame = null;
async function trackGame() {
  let g = null; try { const p = await api.playingNow(); g = p && p[0] ? p[0].name : null; } catch {}
  if (g === lastGame) return; lastGame = g;
  await sb.from('profiles').update({ game: g, seen_at: new Date().toISOString() }).eq('id', C.me.id);
  C.me.game = g; if (C.pres) C.pres.track({ game: g, at: Date.now() });
}
let typingSent = 0;
function sendTyping() { if (!C.pres || !C.room || Date.now() - typingSent < 2500) return; typingSent = Date.now(); C.pres.send({ type: 'broadcast', event: 'typing', payload: { id: C.me.id, room: roomKey() } }); }

/* ---------- Salas y mensajes ---------- */
async function openView(v) {
  if (C.view.type === 'server' && C.view.id !== v.id) dropChan('vs:' + C.view.id);
  C.view = v; C.room = null; C.msgs = [];
  if (v.type === 'server') voiceChan('vs:' + v.id);
  if (v.type === 'server') {
    await loadServer(v.id);
    const last = localStorage.getItem('nexo-chat-last-' + v.id);
    const ch = C.channels.find(c => c.id === last) || C.channels[0];
    if (ch) return openRoom({ type: 'channel', id: ch.id });
  }
  render();
}
async function openRoom(r) {
  if (r.type === 'channel' && (C.view.type !== 'server' || !C.channels.some(c => c.id === r.id))) {
    const sid = C.chanServer && C.chanServer.get(r.id); if (sid) { C.view = { type: 'server', id: sid }; await loadServer(sid); }
  }
  if (r.type === 'dm') C.view = { type: 'home' };
  C.room = r; C.msgs = []; C.noMore = false; C.reply = null; C.editing = null; C.ready = false;
  if (r.type === 'channel') localStorage.setItem('nexo-chat-last-' + C.view.id, r.id);
  render();
  const col = r.type === 'channel' ? 'channel_id' : 'dm_id';
  const { data } = await sb.from('messages').select('*').eq(col, r.id).order('id', { ascending: false }).limit(60);
  if (roomKey() !== r.type + ':' + r.id) return;
  C.msgs = (data || []).reverse(); C.noMore = (data || []).length < 60; C.ready = true;
  await loadProfiles(C.msgs.map(m => m.author)); await loadReacts(C.msgs.map(m => m.id));
  if (C.msgs.length) { lastRead[roomKey()] = C.msgs[C.msgs.length - 1].id; saveRead(); }
  C.unread.delete(roomKey()); badge();
  renderMsgs(true); renderSide();
  const box = $('#chInput'); if (box) box.focus();
}
async function loadOlder() {
  if (C.loadingOld || C.noMore || !C.msgs.length) return; C.loadingOld = true;
  const col = C.room.type === 'channel' ? 'channel_id' : 'dm_id';
  const { data } = await sb.from('messages').select('*').eq(col, C.room.id).lt('id', C.msgs[0].id).order('id', { ascending: false }).limit(60);
  const list = $('#chMsgs'), before = list ? list.scrollHeight - list.scrollTop : 0;
  C.msgs = [...(data || []).reverse(), ...C.msgs]; C.noMore = (data || []).length < 60;
  await loadProfiles(C.msgs.map(m => m.author)); await loadReacts((data || []).map(m => m.id));
  renderMsgs(); if (list) list.scrollTop = list.scrollHeight - before; C.loadingOld = false;
}
async function loadReacts(ids) {
  if (!ids.length) return;
  const { data } = await sb.from('reactions').select('*').in('message_id', ids);
  ids.forEach(id => C.reacts.set(id, []));
  (data || []).forEach(r => C.reacts.get(r.message_id).push(r));
}
async function send() {
  const box = $('#chInput'); if (!box || !C.room) return;
  const body = box.value.trim(); if (!body) return;
  if (C.editing) {
    const id = C.editing; C.editing = null; box.value = ''; autoGrow(box);
    const { error } = await sb.from('messages').update({ body, edited_at: new Date().toISOString() }).eq('id', id);
    if (error) toast('No se pudo editar', I.info); renderComposer(); return;
  }
  if (body.length > 2000) return toast('El mensaje es muy largo (máximo 2000 letras)', I.info);
  box.value = ''; autoGrow(box);
  const row = { body, reply_to: C.reply || null, [C.room.type === 'channel' ? 'channel_id' : 'dm_id']: C.room.id };
  C.reply = null; renderComposer();
  const { data, error } = await sb.from('messages').insert(row).select().single();
  if (error) { toast('No se pudo mandar: ' + error.message, I.info); box.value = body; return; }
  if (!C.msgs.some(x => x.id === data.id)) { C.msgs.push(data); renderMsgs(true); }
}
async function sendImage(file) {
  if (!file || !C.room) return;
  if (!/^image\/(png|jpe?g|gif|webp)$/.test(file.type)) return toast('Solo imágenes PNG, JPG, GIF o WEBP', I.info);
  if (file.size > 8 * 1024 * 1024) return toast('La imagen pesa más de 8 MB', I.info);
  toast('Subiendo imagen…', I.download);
  const path = `${C.me.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`;
  const up = await sb.storage.from('chat').upload(path, file, { contentType: file.type });
  if (up.error) return toast('No se pudo subir la imagen', I.info);
  const url = sb.storage.from('chat').getPublicUrl(path).data.publicUrl;
  const box = $('#chInput'), body = box ? box.value.trim() : ''; if (box) { box.value = ''; autoGrow(box); }
  const { data, error } = await sb.from('messages').insert({ body, image: url, reply_to: C.reply || null, [C.room.type === 'channel' ? 'channel_id' : 'dm_id']: C.room.id }).select().single();
  C.reply = null; renderComposer();
  if (error) return toast('No se pudo mandar la imagen', I.info);
  if (!C.msgs.some(x => x.id === data.id)) { C.msgs.push(data); renderMsgs(true); }
}
async function toggleReact(id, emoji) {
  const mine = (C.reacts.get(id) || []).find(r => r.user_id === C.me.id && r.emoji === emoji);
  if (mine) await sb.from('reactions').delete().match({ message_id: id, user_id: C.me.id, emoji });
  else await sb.from('reactions').insert({ message_id: id, emoji });
  await loadReacts([id]); renderMsgs();
}

/* ---------- Pantalla ---------- */
function render() {
  const v = $('#chatView'); if (!v) return;
  if (C.err === 'anon') return v.innerHTML = setupHTML('Falta prender las cuentas anónimas', 'En Supabase andá a <b>Authentication → Sign In / Providers</b>, prendé <b>Allow anonymous sign-ins</b> y tocá <b>Save changes</b>. Después volvé y probá de nuevo.');
  if (C.err === 'sql') return v.innerHTML = setupHTML('Falta crear las tablas del chat', 'En Supabase andá a <b>SQL Editor → New query</b>, pegá el archivo <b>supabase/chat.sql</b> de Nexo y tocá <b>Run</b>. Después volvé y probá de nuevo.');
  if (C.err) return v.innerHTML = setupHTML('No se pudo conectar al chat', esc(C.err));
  if (!C.me) {
    const sug = (st.steamUser && st.steamUser.name) || '';
    v.innerHTML = `<div class="ch-welcome"><div class="ch-welcome-card">
      <div class="ch-welcome-art">${ic.users}</div>
      <h2>Chat de Nexo</h2><p>Servidores con canales, mensajes privados y amigos, con todos los que usan Nexo. Ves a qué está jugando cada uno, mandás fotos y reaccionás a los mensajes.</p>
      <label class="ch-field"><span>¿Cómo te llamás en el chat?</span><input id="chName" maxlength="32" value="${esc(sug)}" placeholder="Tu nombre" autocomplete="off"></label>
      <button class="btn btn-primary" id="chJoin">Entrar al chat</button>
      <small>No hace falta mail ni contraseña: tu cuenta queda guardada en este Nexo.</small></div></div>`;
    return;
  }
  v.innerHTML = `<div class="ch-app">
    <nav class="ch-rail" id="chRail"></nav>
    <aside class="ch-side" id="chSide"></aside>
    <section class="ch-main" id="chMain"></section>
    <aside class="ch-members" id="chMembers"></aside>
  </div>`;
  renderRail(); renderSide(); renderMain(); renderMembers();
}
const setupHTML = (t, d) => `<div class="ch-welcome"><div class="ch-welcome-card"><div class="ch-welcome-art warn">${I.info}</div><h2>${t}</h2><p>${d}</p><button class="btn btn-primary" id="chRetry">Probar de nuevo</button></div></div>`;
function renderSoft() { if (!$('#chRail')) return; renderRail(); renderSide(); renderMembers(); renderHeader(); renderTyping(); }
function serverUnread(s) { return C.chanServer ? [...C.unread.keys()].some(k => k.startsWith('ch:') && C.chanServer.get(k.slice(3)) === s.id) : false; }
function renderRail() {
  const el = $('#chRail'); if (!el) return;
  const dmUnread = [...C.unread.entries()].filter(([k]) => k.startsWith('dm:')).reduce((a, [, n]) => a + n, 0);
  el.innerHTML = `<button class="ch-srv home ${C.view.type === 'home' ? 'on' : ''}" data-chhome title="Mensajes directos">${ic.home}${dmUnread ? `<i class="ch-pill">${dmUnread}</i>` : ''}</button><span class="ch-sep"></span>
    ${C.servers.map(s => `<button class="ch-srv ${C.view.type === 'server' && C.view.id === s.id ? 'on' : ''} ${serverUnread(s) ? 'unread' : ''}" data-chsrv="${s.id}" title="${esc(s.name)}" style="--h:${hue(s.id)}">${s.icon ? `<img src="${esc(s.icon)}" alt="">` : `<b>${esc(initials(s.name))}</b>`}</button>`).join('')}
    <button class="ch-srv add" data-chnew title="Crear o unirte a un servidor">${ic.plus}</button>`;
}
function meCard() {
  const p = C.me;
  return `<div class="ch-me">${avatar(p)}<div class="ch-me-t"><b>${esc(p.name)}</b><small>${p.game ? `${ic.pad}${esc(p.game)}` : `#${esc(p.tag)}`}</small></div><button class="ch-icon" data-chprofile title="Tu perfil">${ic.gear}</button></div>`;
}
function renderSide() {
  const el = $('#chSide'); if (!el) return;
  if (C.view.type === 'home') {
    const req = C.friends.filter(f => !f.accepted && f.requested_by !== C.me.id);
    const sent = C.friends.filter(f => !f.accepted && f.requested_by === C.me.id);
    const fr = C.friends.filter(f => f.accepted);
    el.innerHTML = `<div class="ch-side-h"><b>Mensajes directos</b></div>
      <div class="ch-side-list">
        <button class="ch-row ${!C.room ? 'on' : ''}" data-chfriends>${ic.users}<span>Amigos</span>${req.length ? `<i class="ch-pill">${req.length}</i>` : ''}</button>
        <div class="ch-label">Conversaciones</div>
        ${C.dms.length ? C.dms.map(d => { const p = prof(d.other), k = 'dm:' + d.id, n = C.unread.get(k); return `<button class="ch-row dm ${C.room && roomKey() === k ? 'on' : ''} ${n ? 'unread' : ''}" data-chdm="${d.id}">${avatar(p, 'sm')}<span><b>${esc(p ? p.name : '…')}</b>${p && p.game ? `<small>Jugando ${esc(p.game)}</small>` : ''}</span>${n ? `<i class="ch-pill">${n}</i>` : ''}</button>`; }).join('') : '<p class="ch-empty-s">Todavía no hablaste con nadie. Sumá un amigo con su código.</p>'}
      </div>${meCard()}`;
    void sent; void fr;
    return;
  }
  const s = C.servers.find(x => x.id === C.view.id); if (!s) return;
  const admin = s.role === 'owner' || s.role === 'admin';
  el.innerHTML = `<div class="ch-side-h srv"><b>${esc(s.name)}</b><button class="ch-icon" data-chinvite title="Invitar gente">${ic.link}</button>${s.role !== 'owner' ? `<button class="ch-icon" data-chleave title="Salir del servidor">${ic.out}</button>` : ''}</div>
    <div class="ch-side-list"><div class="ch-label">Canales de texto${admin ? `<button class="ch-icon xs" data-chnewch title="Crear canal">${ic.plus}</button>` : ''}</div>
      ${C.channels.map(c => { const k = 'ch:' + c.id, n = C.unread.get(k); return `<button class="ch-row ch ${C.room && roomKey() === 'channel:' + c.id ? 'on' : ''} ${n ? 'unread' : ''}" data-chch="${c.id}">${ic.hash}<span>${esc(c.name)}</span>${admin && c.name !== 'general' ? `<i class="ch-del" data-chdelch="${c.id}" title="Borrar canal">${ic.x}</i>` : ''}</button>`; }).join('')}
      <div class="ch-label">Voz</div>
      <button class="ch-row voice ${V.key === 'vs:' + s.id ? 'on' : ''}" data-chvoice="${s.id}">${vIc.vol}<span>Sala de voz</span></button>
      <div class="ch-vlist">${voicePeople('vs:' + s.id).map(p => `<div class="ch-vp" data-vuser="${p.id}">${avatar(p, 'xs')}<span>${esc(p.name)}</span></div>`).join('')}</div>
    </div>${meCard()}`;
}
const roomTitle = () => {
  if (!C.room) return C.view.type === 'home' ? { icon: ic.users, name: 'Amigos', sub: '' } : { icon: ic.hash, name: '', sub: '' };
  if (C.room.type === 'channel') { const c = C.channels.find(x => x.id === C.room.id); return { icon: ic.hash, name: c ? c.name : '', sub: c && c.topic ? c.topic : '' }; }
  const d = C.dms.find(x => x.id === C.room.id), p = d && prof(d.other);
  return { icon: avatar(p, 'xs'), name: p ? p.name : '', sub: p ? (p.game ? 'Jugando ' + p.game : C.online.has(p.id) ? 'En línea' : 'Desconectado') : '' };
};
function renderHeader() {
  const h = $('#chHead'); if (!h) return; const t = roomTitle();
  const inCall = C.room && C.room.type === 'dm' && V.key === 'vd:' + C.room.id;
  h.innerHTML = `<span class="ch-head-i">${t.icon}</span><b>${esc(t.name)}</b>${t.sub ? `<span class="ch-head-sub">${esc(t.sub)}</span>` : ''}${C.room && C.room.type === 'dm' ? `<div class="ch-head-act">${inCall ? '<span class="ch-live">En llamada</span>' : `<button class="ch-icon" data-chcall="${C.room.id}" title="Llamar">${vIc.phone}</button>`}</div>` : ''}`;
}
function renderMain() {
  const el = $('#chMain'); if (!el) return;
  if (!C.room && C.view.type === 'home') { el.innerHTML = `<header class="ch-head" id="chHead"></header>${friendsHTML()}`; renderHeader(); return; }
  if (!C.room) { el.innerHTML = `<header class="ch-head" id="chHead"></header><div class="ch-empty"><h3>Este servidor no tiene canales</h3></div>`; renderHeader(); return; }
  el.innerHTML = `<header class="ch-head" id="chHead"></header>
    <div class="ch-msgs" id="chMsgs"><div class="ch-loading"><i></i><i></i><i></i></div></div>
    <div class="ch-typing" id="chTyping"></div>
    <div class="ch-compose" id="chCompose"></div>`;
  renderHeader(); renderComposer();
  if (C.ready) renderMsgs(true);
  const list = $('#chMsgs'); list.addEventListener('scroll', () => { if (list.scrollTop < 120) loadOlder(); });
}
function friendsHTML() {
  const req = C.friends.filter(f => !f.accepted && f.requested_by !== C.me.id);
  const sent = C.friends.filter(f => !f.accepted && f.requested_by === C.me.id);
  const fr = C.friends.filter(f => f.accepted).sort((a, b) => (C.online.has(b.other) - C.online.has(a.other)));
  const row = (f, acts) => { const p = prof(f.other); return `<div class="ch-friend">${avatar(p)}<div><b>${esc(p ? p.name : '…')}<small>#${esc(p ? p.tag : '')}</small></b><span>${p && p.game ? `${ic.pad}Jugando ${esc(p.game)}` : C.online.has(f.other) ? 'En línea' : 'Desconectado'}</span></div>${acts}</div>`; };
  return `<div class="ch-friends">
    <div class="ch-add"><div><h3>Agregar amigo</h3><p>Pedile su código y escribilo acá. El tuyo es <button class="ch-code" data-chcopy="${esc(C.me.tag)}">${esc(C.me.tag)}${ic.link}</button></p></div>
      <form id="chAddF"><input id="chAddTag" maxlength="8" placeholder="Código de tu amigo (ej. 1234ab)" autocomplete="off"><button class="btn btn-primary">Mandar solicitud</button></form></div>
    ${req.length ? `<div class="ch-label">Te quieren agregar · ${req.length}</div>${req.map(f => row(f, `<button class="btn btn-primary sm" data-chaccept="${f.other}">Aceptar</button><button class="btn btn-plain sm" data-chdecline="${f.other}">Rechazar</button>`)).join('')}` : ''}
    <div class="ch-label">Amigos · ${fr.length}</div>
    ${fr.length ? fr.map(f => row(f, `<button class="btn btn-plain sm" data-chmsg="${f.other}">Mensaje</button><button class="ch-icon" data-chunfriend="${f.other}" title="Sacar de amigos">${ic.x}</button>`)).join('') : '<p class="ch-empty-s">Todavía no tenés amigos en el chat. Pasales tu código.</p>'}
    ${sent.length ? `<div class="ch-label">Solicitudes enviadas · ${sent.length}</div>${sent.map(f => row(f, `<button class="btn btn-plain sm" data-chdecline="${f.other}">Cancelar</button>`)).join('')}` : ''}
  </div>`;
}
function msgHTML(m, prev) {
  const a = prof(m.author) || { id: m.author, name: '…' };
  const group = prev && prev.author === m.author && new Date(m.created_at) - new Date(prev.created_at) < 5 * 60e3 && !m.reply_to;
  const reps = C.reacts.get(m.id) || [], byEmoji = {};
  reps.forEach(r => (byEmoji[r.emoji] = byEmoji[r.emoji] || []).push(r.user_id));
  const rep = m.reply_to && C.msgs.find(x => x.id === m.reply_to), ra = rep && prof(rep.author);
  const mine = m.author === C.me.id;
  const srv = C.view.type === 'server' && C.servers.find(s => s.id === C.view.id);
  const canDel = mine || (srv && (srv.role === 'owner' || srv.role === 'admin'));
  const mention = C.me && new RegExp('@' + C.me.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(m.body);
  return `<div class="ch-msg ${group ? 'grouped' : ''} ${mention ? 'mentioned' : ''}" data-mid="${m.id}">
    ${m.reply_to ? `<div class="ch-reply-ref" data-chjump="${m.reply_to}">${ic.reply}${rep ? `${avatar(ra, 'xxs')}<b>${esc(ra ? ra.name : '')}</b><span>${esc((rep.body || '📷 Imagen').slice(0, 90))}</span>` : '<span>Mensaje anterior</span>'}</div>` : ''}
    ${group ? `<span class="ch-time-s">${new Date(m.created_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</span>` : avatar(a, 'msg')}
    <div class="ch-msg-b">
      ${group ? '' : `<div class="ch-msg-h"><b style="--h:${hue(a.id)}">${esc(a.name)}</b>${a.game ? `<span class="ch-game">${ic.pad}${esc(a.game)}</span>` : ''}<time>${timeOf(m.created_at)}</time></div>`}
      ${m.body ? `<div class="ch-text ${onlyEmoji(m.body) ? 'jumbo' : ''}">${fmtBody(m.body)}${m.edited_at ? '<small class="ch-edited">(editado)</small>' : ''}</div>` : ''}
      ${m.image ? `<img class="ch-img" src="${esc(m.image)}" alt="" data-chzoom loading="lazy">` : ''}
      ${Object.keys(byEmoji).length ? `<div class="ch-reacts">${Object.entries(byEmoji).map(([e, us]) => `<button class="ch-react ${us.includes(C.me.id) ? 'mine' : ''}" data-chreact="${m.id}" data-e="${esc(e)}" title="${esc(us.map(u => (prof(u) || {}).name || '').join(', '))}">${e}<b>${us.length}</b></button>`).join('')}<button class="ch-react add" data-chpick="${m.id}">${ic.smile}</button></div>` : ''}
    </div>
    <div class="ch-tools">${QUICK.slice(0, 4).map(e => `<button data-chreact="${m.id}" data-e="${e}">${e}</button>`).join('')}<button data-chpick="${m.id}" title="Más reacciones">${ic.smile}</button><button data-chreply="${m.id}" title="Responder">${ic.reply}</button>${mine && m.body ? `<button data-chedit="${m.id}" title="Editar">${ic.edit}</button>` : ''}${canDel ? `<button class="danger" data-chdelete="${m.id}" title="Borrar">${ic.trash}</button>` : ''}</div>
  </div>`;
}
function renderMsgs(toBottom) {
  const list = $('#chMsgs'); if (!list) return;
  const near = list.scrollHeight - list.scrollTop - list.clientHeight < 160;
  const t = roomTitle();
  let html = C.noMore ? `<div class="ch-start"><span class="ch-start-i">${t.icon}</span><h2>${C.room.type === 'channel' ? 'Bienvenido a #' + esc(t.name) : esc(t.name)}</h2><p>${C.room.type === 'channel' ? 'Este es el principio del canal.' : 'Este es el principio de tu conversación con ' + esc(t.name) + '.'}</p></div>` : '';
  let lastDay = '';
  C.msgs.forEach((m, i) => {
    const day = new Date(m.created_at).toDateString();
    if (day !== lastDay) { html += `<div class="ch-day"><span>${new Date(m.created_at).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>`; lastDay = day; }
    html += msgHTML(m, i && new Date(C.msgs[i - 1].created_at).toDateString() === day ? C.msgs[i - 1] : null);
  });
  if (!C.msgs.length && !C.noMore) html = '';
  list.innerHTML = html;
  if (toBottom || near) list.scrollTop = list.scrollHeight;
  list.querySelectorAll('img.ch-img').forEach(im => im.addEventListener('load', () => { if (toBottom || near) list.scrollTop = list.scrollHeight; }, { once: true }));
}
function renderTyping() {
  const el = $('#chTyping'); if (!el) return;
  const who = [...C.typing.entries()].filter(([, v]) => v.room === roomKey() && v.until > Date.now()).map(([id]) => (prof(id) || {}).name).filter(Boolean);
  el.innerHTML = who.length ? `<span class="ch-dots"><i></i><i></i><i></i></span><b>${esc(who.slice(0, 3).join(', '))}</b> ${who.length > 1 ? 'están' : 'está'} escribiendo…` : '';
}
function renderComposer() {
  const el = $('#chCompose'); if (!el) return;
  const prev = $('#chInput'), keep = prev ? prev.value : '';
  const rep = C.reply && C.msgs.find(m => m.id === C.reply), ra = rep && prof(rep.author);
  const t = roomTitle();
  el.innerHTML = `${rep ? `<div class="ch-replying">${ic.reply}Respondiendo a <b>${esc(ra ? ra.name : '')}</b><button class="ch-icon xs" data-chnoreply>${ic.x}</button></div>` : ''}
    ${C.editing ? `<div class="ch-replying">${ic.edit}Editando mensaje · Enter para guardar, Esc para cancelar<button class="ch-icon xs" data-chnoedit>${ic.x}</button></div>` : ''}
    <div class="ch-box"><button class="ch-icon" data-chimg title="Mandar imagen">${ic.img}</button>
      <textarea id="chInput" rows="1" maxlength="2000" placeholder="${C.room.type === 'channel' ? 'Mensaje en #' + esc(t.name) : 'Mensaje para ' + esc(t.name)}"></textarea>
      <button class="ch-icon" data-chemoji title="Emojis">${ic.smile}</button><button class="ch-send" data-chsend title="Mandar">${ic.send}</button></div>
    <input type="file" id="chFile" accept="image/png,image/jpeg,image/gif,image/webp" hidden>`;
  const box = $('#chInput'); box.value = keep; autoGrow(box);
  box.addEventListener('input', () => { autoGrow(box); sendTyping(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    else if (e.key === 'Escape') { if (C.editing) { C.editing = null; box.value = ''; renderComposer(); } else if (C.reply) { C.reply = null; renderComposer(); } }
    else if (e.key === 'ArrowUp' && !box.value) { const m = [...C.msgs].reverse().find(x => x.author === C.me.id && x.body); if (m) { e.preventDefault(); C.editing = m.id; renderComposer(); const b = $('#chInput'); b.value = m.body; autoGrow(b); b.focus(); } }
  });
  box.addEventListener('paste', e => { const f = [...(e.clipboardData && e.clipboardData.files || [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); sendImage(f); } });
  $('#chFile').addEventListener('change', e => { sendImage(e.target.files[0]); e.target.value = ''; });
}
const autoGrow = b => { b.style.height = 'auto'; b.style.height = Math.min(200, b.scrollHeight) + 'px'; };
function renderMembers() {
  const el = $('#chMembers'); if (!el) return;
  let ids = [];
  if (C.view.type === 'server') ids = C.members.map(m => m.user_id);
  else if (C.room && C.room.type === 'dm') { const d = C.dms.find(x => x.id === C.room.id); ids = d ? [C.me.id, d.other] : []; }
  else ids = C.friends.filter(f => f.accepted).map(f => f.other);
  const role = id => (C.members.find(m => m.user_id === id) || {}).role;
  const on = ids.filter(id => C.online.has(id) && (prof(id) || {}).status !== 'invisible'), off = ids.filter(id => !on.includes(id));
  const playing = ids.map(prof).filter(p => p && p.game && on.includes(p.id));
  const row = id => { const p = prof(id); if (!p) return ''; return `<button class="ch-mem ${on.includes(id) ? '' : 'away'}" data-chuser="${id}">${avatar(p, 'sm')}<span><b>${esc(p.name)}${role(id) === 'owner' ? '<i class="ch-crown" title="Dueño">👑</i>' : role(id) === 'admin' ? '<i class="ch-mod" title="Admin">🛡️</i>' : ''}</b>${p.game ? `<small>${ic.pad}${esc(p.game)}</small>` : ''}</span></button>`; };
  el.innerHTML = `${playing.length ? `<div class="ch-now"><div class="ch-label">Jugando ahora</div>${playing.slice(0, 3).map(p => `<div class="ch-now-c">${avatar(p, 'sm')}<div><b>${esc(p.name)}</b><span>${esc(p.game)}</span></div></div>`).join('')}</div>` : ''}
    <div class="ch-label">En línea · ${on.length}</div>${on.map(row).join('')}
    ${off.length ? `<div class="ch-label">Desconectados · ${off.length}</div>${off.map(row).join('')}` : ''}`;
}

/* ---------- Ventanitas ---------- */
function popup(html, at) {
  closePop();
  const p = document.createElement('div'); p.className = 'ch-pop'; p.id = 'chPop'; p.innerHTML = html; document.body.append(p);
  const r = at ? at.getBoundingClientRect() : { left: innerWidth / 2 - 160, top: innerHeight / 3, bottom: innerHeight / 3, width: 0 };
  const w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px';
  p.style.top = (r.top - h - 8 > 60 ? r.top - h - 8 : Math.min(innerHeight - h - 10, r.bottom + 8)) + 'px';
  return p;
}
const closePop = () => { const p = $('#chPop'); if (p) p.remove(); };
function dialog(title, body, okText, onOk) {
  closePop();
  const bg = document.createElement('div'); bg.className = 'ch-dlg-bg'; bg.id = 'chDlg';
  bg.innerHTML = `<form class="ch-dlg"><h3>${title}</h3>${body}<div class="ch-dlg-a"><button type="button" class="btn btn-plain" data-chclose>Cancelar</button><button class="btn btn-primary">${okText}</button></div></form>`;
  document.body.append(bg);
  const f = bg.querySelector('form'); const first = f.querySelector('input'); if (first) setTimeout(() => first.focus(), 50);
  f.addEventListener('submit', async e => { e.preventDefault(); const ok = await onOk(f); if (ok !== false) bg.remove(); });
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-chclose]')) bg.remove(); });
}
function newServerDialog() {
  dialog('Tu servidor', `<p class="ch-dlg-p">Creá uno para tu grupo o entrá a uno con una invitación.</p>
    <div class="ch-dlg-tabs"><label><input type="radio" name="m" value="new" checked><span>Crear</span></label><label><input type="radio" name="m" value="join"><span>Unirme</span></label></div>
    <label class="ch-field"><span>Nombre del servidor o código de invitación</span><input name="v" maxlength="40" placeholder="Ej: Los del Counter" autocomplete="off"></label>`, 'Listo', async f => {
    const mode = f.m.value, v = f.v.value.trim(); if (!v) return false;
    const { data, error } = mode === 'new' ? await sb.rpc('create_server', { p_name: v }) : await sb.rpc('join_server', { p_invite: v });
    if (error) { toast(error.message.includes('inválida') ? 'Esa invitación no existe' : 'No se pudo: ' + error.message, I.info); return false; }
    await loadServers(); await computeUnread(); await openView({ type: 'server', id: data });
    toast(mode === 'new' ? 'Servidor creado' : 'Entraste al servidor', I.check);
  });
  const f = $('#chDlg form'); f.addEventListener('change', () => { f.v.placeholder = f.m.value === 'new' ? 'Ej: Los del Counter' : 'Código de 8 letras'; });
}
function profileDialog() {
  const p = C.me;
  dialog('Tu perfil', `<div class="ch-prof">${avatar(p, 'lg')}<div><b>${esc(p.name)}</b><small>Tu código para que te agreguen: <button type="button" class="ch-code" data-chcopy="${esc(p.tag)}">${esc(p.tag)}${ic.link}</button></small></div></div>
    <label class="ch-field"><span>Nombre</span><input name="name" maxlength="32" value="${esc(p.name)}"></label>
    <label class="ch-field"><span>Foto (link de una imagen)</span><input name="avatar" value="${esc(p.avatar || '')}" placeholder="https://…"></label>
    <label class="ch-field"><span>Estado</span><select name="status">${[['online', 'En línea'], ['idle', 'Ausente'], ['dnd', 'No molestar'], ['invisible', 'Invisible']].map(([k, n]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="ch-field"><span>Sobre vos</span><input name="bio" maxlength="190" value="${esc(p.bio || '')}" placeholder="Main de Sova, jugador de las 3 AM…"></label>`, 'Guardar', async f => {
    const upd = { name: f.name.value.trim().slice(0, 32), avatar: f.avatar.value.trim() || null, status: f.status.value, bio: f.bio.value.trim() || null };
    if (upd.name.length < 2) { toast('El nombre necesita al menos 2 letras', I.info); return false; }
    if (upd.avatar && !/^https:\/\//.test(upd.avatar)) { toast('La foto tiene que ser un link https', I.info); return false; }
    const { data, error } = await sb.from('profiles').update(upd).eq('id', p.id).select().single();
    if (error) { toast('No se pudo guardar', I.info); return false; }
    C.me = data; C.profiles.set(data.id, data); render(); if (C.room) { renderMsgs(); } toast('Perfil guardado', I.check);
  });
}
function userCard(id, at) {
  const p = prof(id); if (!p) return;
  const fr = C.friends.find(f => f.other === id);
  const me = id === C.me.id;
  const srv = C.view.type === 'server' && C.servers.find(s => s.id === C.view.id);
  const role = (C.members.find(m => m.user_id === id) || {}).role;
  popup(`<div class="ch-card" style="--h:${hue(p.id)}"><div class="ch-card-band"></div>${avatar(p, 'lg')}
    <b>${esc(p.name)}</b><small>#${esc(p.tag)}</small>${p.game ? `<div class="ch-card-game">${ic.pad}Jugando <b>${esc(p.game)}</b></div>` : ''}${p.bio ? `<p>${esc(p.bio)}</p>` : ''}
    ${me ? '' : `<div class="ch-card-a"><button class="btn btn-primary sm" data-chmsg="${id}">Mensaje</button>${!fr ? `<button class="btn btn-plain sm" data-chaddid="${esc(p.tag)}">Agregar amigo</button>` : ''}${srv && srv.role === 'owner' && role !== 'owner' ? `<button class="btn btn-plain sm" data-chrole="${id}" data-r="${role === 'admin' ? 'member' : 'admin'}">${role === 'admin' ? 'Quitar admin' : 'Hacer admin'}</button>` : ''}${srv && (srv.role === 'owner' || srv.role === 'admin') && role === 'member' ? `<button class="btn btn-plain sm danger" data-chkick="${id}">Echar</button>` : ''}</div>`}</div>`, at);
}
function emojiPicker(at, onPick) {
  const p = popup(`<div class="ch-emojis">${EMOJIS.map(e => `<button data-chem="${e}">${e}</button>`).join('')}</div>`, at);
  p.addEventListener('click', e => { const b = e.target.closest('[data-chem]'); if (b) { onPick(b.dataset.chem); closePop(); } });
}

/* ---------- Clics ---------- */
document.addEventListener('click', async e => {
  const t = e.target;
  if (!t.closest('#chPop') && !t.closest('[data-chpick],[data-chemoji],[data-chuser],.cv.msg,.ch-msg-h b')) closePop();
  if (!t.closest('#chatView, #chPop, #chDlg')) return;
  const q = s => t.closest(s);
  let b;
  if (q('#chJoin')) return login($('#chName').value);
  if (q('#chRetry')) { C.err = ''; C.started = false; return start(); }
  if (q('[data-chhome]')) { C.view = { type: 'home' }; C.room = null; return render(); }
  if ((b = q('[data-chsrv]'))) return openView({ type: 'server', id: b.dataset.chsrv });
  if (q('[data-chnew]')) return newServerDialog();
  if (q('[data-chprofile]')) return profileDialog();
  if (q('[data-chfriends]')) { C.room = null; return render(); }
  if ((b = q('[data-chdelch]'))) { e.stopPropagation(); if (!confirm('¿Borrar este canal y todos sus mensajes?')) return; await sb.from('channels').delete().eq('id', b.dataset.chdelch); await loadServer(C.view.id); if (C.room && C.room.id === b.dataset.chdelch) C.room = null; return render(); }
  if ((b = q('[data-chch]'))) return openRoom({ type: 'channel', id: b.dataset.chch });
  if ((b = q('[data-chdm]'))) return openRoom({ type: 'dm', id: b.dataset.chdm });
  if ((b = q('[data-chmsg]'))) { closePop(); const { data, error } = await sb.rpc('open_dm', { p_other: b.dataset.chmsg }); if (error) return toast('No se pudo abrir el chat', I.info); await loadDms(); return openRoom({ type: 'dm', id: data }); }
  if ((b = q('[data-chcopy]'))) { navigator.clipboard.writeText(b.dataset.chcopy); return toast('Código copiado: ' + b.dataset.chcopy, I.check); }
  if ((b = q('[data-chaccept]'))) { const x = [C.me.id, b.dataset.chaccept].sort(); await sb.from('friends').update({ accepted: true }).match({ a: x[0], b: x[1] }); await loadFriends(); return render(); }
  if ((b = q('[data-chdecline]')) || (b = q('[data-chunfriend]'))) { const o = b.dataset.chdecline || b.dataset.chunfriend; const x = [C.me.id, o].sort(); await sb.from('friends').delete().match({ a: x[0], b: x[1] }); await loadFriends(); return render(); }
  if ((b = q('[data-chaddid]'))) { closePop(); const { error } = await sb.rpc('add_friend', { p_tag: b.dataset.chaddid }); if (error) return toast(error.message, I.info); await loadFriends(); toast('Solicitud enviada', I.check); return renderSoft(); }
  if (q('[data-chinvite]')) { const s = C.servers.find(x => x.id === C.view.id); navigator.clipboard.writeText(s.invite); return toast(`Invitación copiada: ${s.invite}. Pasásela a tus amigos`, I.check); }
  if (q('[data-chleave]')) { if (!confirm('¿Salir de este servidor?')) return; await sb.from('members').delete().match({ server_id: C.view.id, user_id: C.me.id }); await loadServers(); C.view = { type: 'home' }; C.room = null; return render(); }
  if (q('[data-chnewch]')) return dialog('Nuevo canal', `<label class="ch-field"><span>Nombre del canal</span><input name="n" maxlength="32" placeholder="ej. ranked" autocomplete="off"></label>`, 'Crear', async f => {
    const n = f.n.value.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9áéíóúñ_-]/g, ''); if (!n) return false;
    const { error } = await sb.from('channels').insert({ server_id: C.view.id, name: n, position: C.channels.length }); if (error) { toast('No se pudo crear', I.info); return false; }
    await loadServer(C.view.id); render();
  });
  if ((b = q('[data-chrole]'))) { closePop(); await sb.rpc('set_role', { p_server: C.view.id, p_user: b.dataset.chrole, p_role: b.dataset.r }); await loadServer(C.view.id); return renderMembers(); }
  if ((b = q('[data-chkick]'))) { closePop(); if (!confirm('¿Echar a esta persona del servidor?')) return; await sb.from('members').delete().match({ server_id: C.view.id, user_id: b.dataset.chkick }); await loadServer(C.view.id); return renderMembers(); }
  if ((b = q('[data-chuser]'))) return userCard(b.dataset.chuser, b);
  if ((b = q('.ch-msg .cv.msg, .ch-msg-h b'))) { const id = b.closest('.ch-msg') && C.msgs.find(m => m.id === Number(b.closest('.ch-msg').dataset.mid)); if (id) return userCard(id.author, b); }
  if ((b = q('[data-chreact]'))) return toggleReact(Number(b.dataset.chreact), b.dataset.e);
  if ((b = q('[data-chpick]'))) return emojiPicker(b, em => toggleReact(Number(b.dataset.chpick), em));
  if ((b = q('[data-chreply]'))) { C.reply = Number(b.dataset.chreply); C.editing = null; renderComposer(); return $('#chInput').focus(); }
  if (q('[data-chnoreply]')) { C.reply = null; return renderComposer(); }
  if (q('[data-chnoedit]')) { C.editing = null; $('#chInput').value = ''; return renderComposer(); }
  if ((b = q('[data-chedit]'))) { const m = C.msgs.find(x => x.id === Number(b.dataset.chedit)); C.editing = m.id; C.reply = null; renderComposer(); const box = $('#chInput'); box.value = m.body; autoGrow(box); return box.focus(); }
  if ((b = q('[data-chdelete]'))) { if (!e.shiftKey && !confirm('¿Borrar este mensaje?')) return; const id = Number(b.dataset.chdelete); await sb.from('messages').delete().eq('id', id); C.msgs = C.msgs.filter(m => m.id !== id); return renderMsgs(); }
  if ((b = q('[data-chjump]'))) { const el = document.querySelector(`.ch-msg[data-mid="${b.dataset.chjump}"]`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1500); } return; }
  if (q('[data-chimg]')) return $('#chFile').click();
  if ((b = q('[data-chemoji]'))) return emojiPicker(b, em => { const box = $('#chInput'); const s = box.selectionStart || box.value.length; box.value = box.value.slice(0, s) + em + box.value.slice(s); box.focus(); box.selectionStart = box.selectionEnd = s + em.length; });
  if (q('[data-chsend]')) return send();
  if ((b = q('[data-chzoom]'))) { const lb = document.createElement('div'); lb.className = 'lightbox'; lb.innerHTML = `<img src="${esc(b.src)}" alt="">`; lb.onclick = () => lb.remove(); document.body.append(lb); }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'chAddF') return; e.preventDefault();
  const tag = $('#chAddTag').value.trim(); if (!tag) return;
  const { error } = await sb.rpc('add_friend', { p_tag: tag });
  if (error) return toast(/no existe/.test(error.message) ? 'No hay nadie con ese código' : /sos vos/.test(error.message) ? 'Ese es tu propio código' : 'No se pudo: ' + error.message, I.info);
  await loadFriends(); toast('Solicitud enviada', I.check); render();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'chName') login(e.target.value); });
window.addEventListener('focus', () => { if (st.tab === 'chat' && C.room && C.msgs.length) { lastRead[roomKey()] = C.msgs[C.msgs.length - 1].id; saveRead(); C.unread.delete(roomKey()); badge(); renderSoft(); } });

/* ---------- Llamadas de voz (WebRTC; Supabase solo pasa los avisos entre computadoras) ---------- */
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
const V = { key: null, label: '', stream: null, peers: new Map(), chans: new Map(), list: new Map(), muted: false, deaf: false, ring: null, incoming: null, ctx: null, meters: new Map(), tone: null, calling: null };
const vIc = {
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  micOff: '<svg viewBox="0 0 24 24"><path d="M15 9.5V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5M5 11a7 7 0 0 0 11.4 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18"/></svg>',
  head: '<svg viewBox="0 0 24 24"><path d="M4 15v-3a8 8 0 0 1 16 0v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zM20 15a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z"/></svg>',
  headOff: '<svg viewBox="0 0 24 24"><path d="M4 15v-3a8 8 0 0 1 12.5-6.6M20 12v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zM17 13h1a2 2 0 0 1 2 2v3M3 3l18 18"/></svg>',
  hang: '<svg viewBox="0 0 24 24"><path d="M3 14.5c5-5 13-5 18 0l-2 3-3.5-1.5v-3a10 10 0 0 0-7 0v3L5 17.5z"/></svg>',
  vol: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
};
function voiceChan(key) {
  if (V.chans.has(key)) return V.chans.get(key);
  const ch = sb.channel('nexo-voice-' + key, { config: { presence: { key: C.me.id }, broadcast: { self: false } } });
  ch.on('presence', { event: 'sync' }, () => {
    const ids = Object.keys(ch.presenceState());
    V.list.set(key, ids);
    if (V.key === key) syncPeers(ids);
    renderSide(); renderVoiceDock(); renderHeader();
  });
  ch.on('broadcast', { event: 'sig' }, ({ payload: p }) => { if (V.key === key && p && p.to === C.me.id) onSignal(p); });
  ch.on('broadcast', { event: 'state' }, () => renderVoiceDock());
  ch._ready = new Promise(res => ch.subscribe(s => { if (s === 'SUBSCRIBED') res(); }));
  V.chans.set(key, ch);
  return ch;
}
function dropChan(key) { const ch = V.chans.get(key); if (ch && V.key !== key) { sb.removeChannel(ch); V.chans.delete(key); V.list.delete(key); } }
async function joinVoice(key, label) {
  if (V.key === key) return;
  if (V.key) await leaveVoice();
  try { V.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
  catch { return toast('No pude usar el micrófono. Fijate que esté conectado y que Windows deje usarlo', I.info); }
  V.key = key; V.label = label; V.muted = false; V.deaf = false;
  meter(C.me.id, V.stream);
  const ch = voiceChan(key); await ch._ready;
  await ch.track({ id: C.me.id, at: Date.now() });
  blip(true); renderVoiceDock(); renderSoft();
}
async function leaveVoice(quiet) {
  if (!V.key) return;
  const key = V.key; V.key = null;
  for (const id of [...V.peers.keys()]) closePeer(id);
  if (V.stream) V.stream.getTracks().forEach(t => t.stop()); V.stream = null;
  V.meters.clear();
  const ch = V.chans.get(key); if (ch) { try { await ch.untrack(); } catch {} }
  if (!(C.view.type === 'server' && key === 'vs:' + C.view.id)) dropChan(key);
  if (V.calling) { ringSend(V.calling.other, 'cancel', { dm: V.calling.dm }); clearTimeout(V.calling.t); V.calling = null; }
  if (!quiet) blip(false);
  renderVoiceDock(); renderSoft();
}
function syncPeers(ids) {
  for (const id of ids) if (id !== C.me.id && !V.peers.has(id) && C.me.id < id) makePeer(id, true);
  for (const id of [...V.peers.keys()]) if (!ids.includes(id)) closePeer(id);
  if (V.calling && ids.some(id => id === V.calling.other)) { clearTimeout(V.calling.t); V.calling = null; stopTone(); }
}
function makePeer(id, initiator) {
  const pc = new RTCPeerConnection({ iceServers: ICE });
  const peer = { pc, audio: new Audio(), queue: [], made: false };
  peer.audio.autoplay = true; peer.audio.muted = V.deaf;
  V.peers.set(id, peer);
  V.stream.getTracks().forEach(t => pc.addTrack(t, V.stream));
  pc.onicecandidate = e => { if (e.candidate) sig(id, { cand: e.candidate.toJSON() }); };
  pc.ontrack = e => { peer.audio.srcObject = e.streams[0]; peer.audio.play().catch(() => {}); meter(id, e.streams[0]); };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { closePeer(id); if (C.me.id < id) setTimeout(() => V.key && (V.list.get(V.key) || []).includes(id) && makePeer(id, true), 1500); } renderVoiceDock(); };
  if (initiator) pc.onnegotiationneeded = async () => { try { await pc.setLocalDescription(await pc.createOffer()); sig(id, { sdp: pc.localDescription.toJSON() }); } catch {} };
  return peer;
}
function closePeer(id) { const p = V.peers.get(id); if (!p) return; try { p.pc.close(); } catch {} p.audio.srcObject = null; V.peers.delete(id); V.meters.delete(id); }
function sig(to, data) { const ch = V.chans.get(V.key); if (ch) ch.send({ type: 'broadcast', event: 'sig', payload: { to, from: C.me.id, ...data } }); }
async function onSignal(p) {
  let peer = V.peers.get(p.from);
  if (p.sdp) {
    if (p.sdp.type === 'offer') { if (peer) closePeer(p.from); peer = makePeer(p.from, false); }
    if (!peer) return;
    await peer.pc.setRemoteDescription(p.sdp);
    peer.made = true;
    for (const c of peer.queue.splice(0)) await peer.pc.addIceCandidate(c).catch(() => {});
    if (p.sdp.type === 'offer') { await peer.pc.setLocalDescription(await peer.pc.createAnswer()); sig(p.from, { sdp: peer.pc.localDescription.toJSON() }); }
  } else if (p.cand && peer) {
    if (peer.made) peer.pc.addIceCandidate(p.cand).catch(() => {}); else peer.queue.push(p.cand);
  }
}
// Quién está hablando: mide el volumen de cada voz
function meter(id, stream) {
  try {
    V.ctx = V.ctx || new AudioContext();
    const src = V.ctx.createMediaStreamSource(stream), an = V.ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
    V.meters.set(id, { an, buf: new Uint8Array(an.fftSize) });
  } catch {}
}
setInterval(() => {
  if (!V.key) return;
  for (const [id, m] of V.meters) {
    m.an.getByteTimeDomainData(m.buf); let s = 0; for (const v of m.buf) s += (v - 128) ** 2;
    const on = Math.sqrt(s / m.buf.length) > 6 && !(id === C.me.id && V.muted);
    document.querySelectorAll(`[data-vuser="${id}"]`).forEach(el => el.classList.toggle('speaking', on));
  }
}, 120);
function setMute(v) { V.muted = v; if (V.stream) V.stream.getAudioTracks().forEach(t => t.enabled = !v); renderVoiceDock(); }
function setDeaf(v) { V.deaf = v; V.peers.forEach(p => p.audio.muted = v); if (v) setMute(true); else setMute(false); }
// Sonidos cortitos (hechos acá, sin archivos)
function blip(up) { try { V.ctx = V.ctx || new AudioContext(); const o = V.ctx.createOscillator(), g = V.ctx.createGain(), t = V.ctx.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(up ? 520 : 660, t); o.frequency.exponentialRampToValueAtTime(up ? 880 : 380, t + .18); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(V.ctx.destination); o.start(t); o.stop(t + .26); } catch {} }
function startTone() { stopTone(); let n = 0; const beep = () => { try { V.ctx = V.ctx || new AudioContext(); const t = V.ctx.currentTime; [0, .22].forEach(d => { const o = V.ctx.createOscillator(), g = V.ctx.createGain(); o.frequency.value = n % 2 ? 784 : 659; g.gain.setValueAtTime(.09, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + .18); o.connect(g).connect(V.ctx.destination); o.start(t + d); o.stop(t + d + .2); }); n++; } catch {} }; beep(); V.tone = setInterval(beep, 1600); }
function stopTone() { clearInterval(V.tone); V.tone = null; }
// Timbre: cada uno escucha su propio canal para que le puedan llamar
function listenRing() {
  if (V.ring) sb.removeChannel(V.ring);
  V.ring = sb.channel('nexo-ring-' + C.me.id).on('broadcast', { event: 'ring' }, async ({ payload: p }) => {
    if (!p) return;
    if (p.kind === 'call') { if (V.key === 'vd:' + p.dm) return; await loadProfiles([p.from]); if (!C.dms.some(d => d.id === p.dm)) await loadDms(); V.incoming = p; startTone(); renderIncoming(); clearTimeout(V.incT); V.incT = setTimeout(() => { if (V.incoming && V.incoming.dm === p.dm) { V.incoming = null; stopTone(); renderIncoming(); } }, 35000);
      try { const a = prof(p.from); new Notification((a ? a.name : 'Alguien') + ' te está llamando', { body: 'Abrí Nexo para atender' }); } catch {} }
    else if (p.kind === 'cancel') { if (V.incoming && V.incoming.dm === p.dm) { V.incoming = null; stopTone(); renderIncoming(); } }
    else if (p.kind === 'decline') { if (V.calling && V.calling.dm === p.dm) { const a = prof(p.from); toast(`${a ? a.name : 'La otra persona'} no puede atender ahora`, I.info); stopTone(); V.calling = null; leaveVoice(); } }
  }).subscribe();
}
function ringSend(to, kind, extra) {
  const c = sb.channel('nexo-ring-' + to);
  c.subscribe(s => { if (s === 'SUBSCRIBED') { c.send({ type: 'broadcast', event: 'ring', payload: { kind, from: C.me.id, ...extra } }); setTimeout(() => sb.removeChannel(c), 2500); } });
}
async function callDm(dmId) {
  const d = C.dms.find(x => x.id === dmId); if (!d) return;
  const p = prof(d.other);
  await joinVoice('vd:' + dmId, p ? p.name : 'Llamada'); if (V.key !== 'vd:' + dmId) return;
  if ((V.list.get(V.key) || []).includes(d.other)) return;
  V.calling = { dm: dmId, other: d.other, t: setTimeout(() => { if (V.calling && V.calling.dm === dmId) { toast(`${p ? p.name : 'La otra persona'} no atendió`, I.info); leaveVoice(); } }, 35000) };
  ringSend(d.other, 'call', { dm: dmId }); startTone(); renderVoiceDock();
}
function renderIncoming() {
  let el = $('#vcIn');
  if (!V.incoming) { if (el) el.remove(); return; }
  const a = prof(V.incoming.from);
  if (!el) { el = document.createElement('div'); el.id = 'vcIn'; el.className = 'vc-in'; document.body.append(el); }
  el.innerHTML = `<div class="vc-in-ring">${avatar(a, 'lg')}</div><b>${esc(a ? a.name : 'Alguien')}</b><small>te está llamando…</small>
    <div class="vc-in-a"><button class="vc-btn hang" data-vcdecline title="Rechazar">${vIc.hang}</button><button class="vc-btn ok" data-vcaccept title="Atender">${vIc.phone}</button></div>`;
}
function voicePeople(key) { return (V.list.get(key) || []).map(prof).filter(Boolean); }
function renderVoiceDock() {
  let el = $('#vcDock');
  if (!V.key) { if (el) el.remove(); document.body.classList.remove('in-call'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'vcDock'; el.className = 'vc-dock'; document.body.append(el); }
  document.body.classList.add('in-call');
  const people = voicePeople(V.key), alone = people.length <= 1;
  const state = V.calling ? 'Llamando…' : alone ? 'Esperando a que entre alguien' : [...V.peers.values()].some(p => p.pc.connectionState === 'connected') ? 'Conectado' : 'Conectando…';
  el.innerHTML = `<div class="vc-top"><span class="vc-sig ${state === 'Conectado' ? 'ok' : ''}"><i></i><i></i><i></i></span><div><b>${esc(state)}</b><small>${esc(V.label)}</small></div></div>
    <div class="vc-ppl">${people.map(p => `<span class="vc-p" data-vuser="${p.id}" title="${esc(p.name)}">${avatar(p, 'sm')}</span>`).join('')}</div>
    <div class="vc-ctl"><button class="vc-btn ${V.muted ? 'muted' : ''}" data-vcmute title="${V.muted ? 'Activar micrófono' : 'Silenciar micrófono'}">${V.muted ? vIc.micOff : vIc.mic}</button>
      <button class="vc-btn ${V.deaf ? 'muted' : ''}" data-vcdeaf title="${V.deaf ? 'Volver a escuchar' : 'Ensordecer'}">${V.deaf ? vIc.headOff : vIc.head}</button>
      <button class="vc-btn hang" data-vchang title="Colgar">${vIc.hang}</button></div>`;
}
document.addEventListener('click', e => {
  const q = s => e.target.closest(s);
  if (q('[data-vcmute]')) return setMute(!V.muted);
  if (q('[data-vcdeaf]')) return setDeaf(!V.deaf);
  if (q('[data-vchang]')) { stopTone(); return leaveVoice(); }
  if (q('[data-vcaccept]')) { const p = V.incoming; V.incoming = null; stopTone(); renderIncoming(); setTab('chat'); openRoom({ type: 'dm', id: p.dm }); const a = prof(p.from); return joinVoice('vd:' + p.dm, a ? a.name : 'Llamada'); }
  if (q('[data-vcdecline]')) { const p = V.incoming; V.incoming = null; stopTone(); renderIncoming(); return ringSend(p.from, 'decline', { dm: p.dm }); }
  const b = q('[data-chcall]'); if (b) return callDm(b.dataset.chcall);
  const v = q('[data-chvoice]'); if (v) { const s = C.servers.find(x => x.id === v.dataset.chvoice); return V.key === 'vs:' + s.id ? null : joinVoice('vs:' + s.id, 'Sala de voz · ' + s.name); }
});
window.__chat = { C, V, render, renderMsgs, renderVoiceDock, renderIncoming, joinVoice, leaveVoice, openView, login, sb };
window.addEventListener('beforeunload', () => { if (V.key) leaveVoice(true); });

/* ---------- La pestaña ---------- */
const _setTab116 = setTab;
setTab = function (tab) {
  _setTab116(tab);
  const v = $('#chatView'); if (!v) return;
  v.hidden = tab !== 'chat';
  document.body.classList.toggle('in-chat', tab === 'chat');
  document.querySelector('#chatBtn').classList.toggle('on', tab === 'chat');
  if (tab === 'chat') {
    start().then(() => { if (C.me && C.room && C.msgs.length) { lastRead[roomKey()] = C.msgs[C.msgs.length - 1].id; saveRead(); C.unread.delete(roomKey()); badge(); } });
    if (!v.firstElementChild) render();
  }
};
PLACEHOLDER.chat = 'Buscar juegos'; SEARCH_TIP.chat = 'Buscar en tu biblioteca';
PAD_ATTRS.push('data-chsrv', 'data-chhome', 'data-chch', 'data-chdm', 'data-chnew', 'data-chfriends', 'data-chmsg', 'data-chuser');
// Si ya entraste alguna vez, el chat se conecta solo para avisarte de mensajes nuevos
setTimeout(async () => { const { data: { session } } = await sb.auth.getSession(); if (session) start(); }, 5000);
})();
