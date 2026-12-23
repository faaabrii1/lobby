/* ================= Nexo: Chat (servidores, canales, privados, amigos, llamadas) =================
   Funciona con Supabase: cada Nexo entra con una cuenta anónima propia, y las reglas de la base
   (supabase/chat.sql y chat2.sql) hacen que cada uno solo lea lo suyo y que los permisos se respeten. */
(() => {
const SB_URL = 'https://jguerpxildcjekzpjvrz.supabase.co';
const SB_KEY = 'sb_publishable_4SyGXQIDERg10Z8JTiOzuw_L8GuQZpK';
const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nexo-chat-auth' } });
window.nexoChat = sb;

const C = {
  started: false, mcache: new Map(), lastShown: 0, me: null, servers: [], dms: [], friends: [], profiles: new Map(), online: new Map(),
  view: { type: 'home' }, channels: [], members: [], roles: [], mroles: [], room: null, msgs: [], reacts: new Map(), votes: new Map(),
  loadingOld: false, noMore: false, ready: false, reply: null, editing: null, typing: new Map(), unread: new Map(), err: '',
  pres: null, live: null, cache: new Map(), drafts: {}, attach: [], invites: new Map(), joining: false, sentTimes: [], emo: {},
  homeTab: 'online', dmMembers: new Map(), v3: false, v4: false, tcount: new Map(), thread: null, hist: [], fwd: [],
};
// Permisos de los rangos (los mismos números que en chat2.sql)
const P = { SEND: 1, FILES: 2, REACT: 4, POLLS: 8, EVERYONE: 16, VOICE: 32, VIDEO: 64, INVITE: 128, MSGS: 256, CHANNELS: 512, KICK: 1024, BAN: 2048, ROLES: 4096, SERVER: 8192, ADMIN: 16384 };
const PERM_LIST = [
  ['SEND', 'Escribir mensajes', 'Mandar mensajes en los canales de texto'],
  ['FILES', 'Mandar archivos', 'Subir imágenes, archivos, audios y GIFs'],
  ['REACT', 'Reaccionar', 'Poner reacciones a los mensajes'],
  ['POLLS', 'Crear encuestas', 'Hacer encuestas en los canales'],
  ['EVERYONE', 'Mencionar a todos', 'Usar @todos para avisarle a todo el servidor'],
  ['VOICE', 'Entrar a la voz', 'Conectarse a la sala de voz'],
  ['VIDEO', 'Cámara y pantalla', 'Prender la cámara o compartir pantalla en la voz'],
  ['INVITE', 'Invitar gente', 'Crear invitaciones al servidor'],
  ['MSGS', 'Borrar mensajes ajenos', 'Borrar mensajes de otros y saltear el modo lento'],
  ['CHANNELS', 'Manejar canales', 'Crear, editar, ordenar y borrar canales'],
  ['KICK', 'Echar miembros', 'Sacar gente del servidor (solo con rango menor al tuyo)'],
  ['BAN', 'Banear miembros', 'Echar gente y que no pueda volver a entrar'],
  ['ROLES', 'Manejar rangos', 'Crear rangos y darlos (solo los que están debajo del tuyo)'],
  ['SERVER', 'Ajustes del servidor', 'Cambiar nombre, ícono, portada e invitaciones'],
  ['ADMIN', 'Administrador', 'Tiene todos los permisos. Darlo con cuidado'],
];
const ALL = 32767;
const QUICK = ['👍', '❤️', '😂', '🔥', '😮', '😢', '🎮', '🏆'];
const lastRead = JSON.parse(localStorage.getItem('nexo-chat-read') || '{}');
const saveRead = () => localStorage.setItem('nexo-chat-read', JSON.stringify(lastRead));
const ic = {
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  hash: '<svg viewBox="0 0 24 24"><path d="M9 4 7 20M17 4l-2 16M4 9h16M3 15h16"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="m4 12 16-8-6 16-2.5-6.5z"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>',
  reply: '<svg viewBox="0 0 24 24"><path d="M10 8 5 12l5 4M5 12h9a5 5 0 0 1 5 5v1"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
  pad: '<svg viewBox="0 0 24 24"><path d="M7 8h10a4 4 0 0 1 4 4l.5 4a2.5 2.5 0 0 1-4.5 1.6L15.5 16h-7L7 17.6A2.5 2.5 0 0 1 2.5 16L3 12a4 4 0 0 1 4-4zM8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  poll: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/></svg>',
  ban: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg>',
  addf: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"/></svg>',
  gif: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M9.5 10H8a1.5 1.5 0 0 0-1.5 1.5v1A1.5 1.5 0 0 0 8 14h1.5v-1.5M12.5 10v4M15.5 14v-4H18M15.5 12h2"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>',
  dn: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  tv: '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="m17 2-5 5-5-5"/></svg>',
  thread: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5A8 8 0 1 1 21 12z"/><path d="M8 10h8M8 14h5"/></svg>',
  fwd: '<svg viewBox="0 0 24 24"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
  bellOff: '<svg viewBox="0 0 24 24"><path d="M8.7 3A6 6 0 0 1 18 8a21 21 0 0 0 .6 5M17 17H3s3-2 3-9a5 5 0 0 1 .3-2M10.3 21a1.9 1.9 0 0 0 3.4 0M2 2l20 20"/></svg>',
  grip: '<svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 17v5M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.8a2 2 0 0 0-1.1-1.8l-1.8-.9a2 2 0 0 1-1.1-1.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
  addu: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"/></svg>',
};

/* ---------- Utilidades ---------- */
const hue = s => [...String(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => [...w][0] || '').join('').toUpperCase();
const statusOf = p => !p ? 's-off' : C.online.has(p.id) && p.status !== 'invisible' ? (p.status === 'dnd' ? 's-dnd' : p.status === 'idle' ? 's-idle' : 's-on') : (p.id === (C.me && C.me.id) && p.status === 'invisible' ? 's-off' : 's-off');
// Decoración del perfil: todo sale de estas listas (lo que llega de otros se valida contra ellas)
const FRAMES = [['', 'Ninguno'], ['oro', 'Oro'], ['laurel', 'Laureles'], ['corona', 'Corona'], ['aureola', 'Aureola'], ['cuernos', 'Cuernos'], ['gato', 'Orejas'], ['llamas', 'Llamas'], ['hielo', 'Escarcha'], ['orbita', 'Órbita'], ['neon', 'Neón'], ['holo', 'Holográfico']];
// Cada marco es un dibujo en SVG sobre la foto (la foto ocupa el círculo de radio 40 del centro)
const FRAME_SVG = {"neon": "<circle class=\"nb\" cx=\"50\" cy=\"50\" r=\"44\" fill=\"none\" stroke-width=\"2.6\" style=\"stroke:var(--fc)\"/><circle cx=\"50\" cy=\"50\" r=\"47.6\" fill=\"none\" stroke-width=\".9\" opacity=\".8\" style=\"stroke:var(--fc2)\"/><circle cx=\"50\" cy=\"50\" r=\"44\" fill=\"none\" stroke=\"#fff\" stroke-width=\".7\" opacity=\".7\"/>", "oro": "<circle cx=\"50\" cy=\"50\" r=\"44\" fill=\"none\" stroke=\"url(#nxGold)\" stroke-width=\"5\"/><circle cx=\"50\" cy=\"50\" r=\"46.6\" fill=\"none\" stroke=\"#fff1b8\" stroke-width=\".5\" opacity=\".7\"/><circle cx=\"50\" cy=\"50\" r=\"41.4\" fill=\"none\" stroke=\"#5a3d00\" stroke-width=\".7\" opacity=\".8\"/><circle class=\"shine\" cx=\"50\" cy=\"50\" r=\"44\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-dasharray=\"9 268\" opacity=\".85\"/><path d=\"M50 1.2 l4 4.6 -4 4.6 -4 -4.6z\" fill=\"url(#nxSapph)\" stroke=\"#f7dc7a\" stroke-width=\".8\"/><path d=\"M50 89.6 l3.4 4 -3.4 4 -3.4 -4z\" fill=\"url(#nxRuby)\" stroke=\"#f7dc7a\" stroke-width=\".8\"/>", "laurel": "<path d=\"M33.3 91.3 A44.5 44.5 0 0 1 36.2 7.7 M66.7 91.3 A44.5 44.5 0 0 0 63.8 7.7\" fill=\"none\" stroke=\"url(#nxGold)\" stroke-width=\"1.3\" stroke-linecap=\"round\"/><g fill=\"url(#nxGold)\" stroke=\"#6b4a06\" stroke-width=\".35\"><ellipse cx=\"29.2\" cy=\"92.7\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(147 29.2 92.7)\"/><ellipse cx=\"31.7\" cy=\"87.6\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(77 31.7 87.6)\"/><ellipse cx=\"17.6\" cy=\"84.7\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(164 17.6 84.7)\"/><ellipse cx=\"21.5\" cy=\"80.6\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(94 21.5 80.6)\"/><ellipse cx=\"8.9\" cy=\"73.8\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(181 8.9 73.8)\"/><ellipse cx=\"13.8\" cy=\"70.9\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(111 13.8 70.9)\"/><ellipse cx=\"3.7\" cy=\"60.7\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(198 3.7 60.7)\"/><ellipse cx=\"9.3\" cy=\"59.4\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(128 9.3 59.4)\"/><ellipse cx=\"2.6\" cy=\"46.7\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(215 2.6 46.7)\"/><ellipse cx=\"8.3\" cy=\"47.1\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(145 8.3 47.1)\"/><ellipse cx=\"5.7\" cy=\"33\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(232 5.7 33)\"/><ellipse cx=\"11\" cy=\"35\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(162 11 35)\"/><ellipse cx=\"12.6\" cy=\"20.8\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(249 12.6 20.8)\"/><ellipse cx=\"17.1\" cy=\"24.3\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(179 17.1 24.3)\"/><ellipse cx=\"22.8\" cy=\"11.1\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(266 22.8 11.1)\"/><ellipse cx=\"26\" cy=\"15.8\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(196 26 15.8)\"/><ellipse cx=\"35.3\" cy=\"4.8\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(283 35.3 4.8)\"/><ellipse cx=\"37.1\" cy=\"10.2\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(213 37.1 10.2)\"/><ellipse cx=\"70.8\" cy=\"92.7\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(33 70.8 92.7)\"/><ellipse cx=\"68.3\" cy=\"87.6\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(103 68.3 87.6)\"/><ellipse cx=\"82.4\" cy=\"84.7\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(16 82.4 84.7)\"/><ellipse cx=\"78.5\" cy=\"80.6\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(86 78.5 80.6)\"/><ellipse cx=\"91.1\" cy=\"73.8\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-1 91.1 73.8)\"/><ellipse cx=\"86.2\" cy=\"70.9\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(69 86.2 70.9)\"/><ellipse cx=\"96.3\" cy=\"60.7\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-18 96.3 60.7)\"/><ellipse cx=\"90.7\" cy=\"59.4\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(52 90.7 59.4)\"/><ellipse cx=\"97.4\" cy=\"46.7\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-35 97.4 46.7)\"/><ellipse cx=\"91.7\" cy=\"47.1\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(35 91.7 47.1)\"/><ellipse cx=\"94.3\" cy=\"33\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-52 94.3 33)\"/><ellipse cx=\"89\" cy=\"35\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(18 89 35)\"/><ellipse cx=\"87.4\" cy=\"20.8\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-69 87.4 20.8)\"/><ellipse cx=\"82.9\" cy=\"24.3\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(1 82.9 24.3)\"/><ellipse cx=\"77.2\" cy=\"11.1\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-86 77.2 11.1)\"/><ellipse cx=\"74\" cy=\"15.8\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-16 74 15.8)\"/><ellipse cx=\"64.7\" cy=\"4.8\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-103 64.7 4.8)\"/><ellipse cx=\"62.9\" cy=\"10.2\" rx=\"2.3\" ry=\"5.4\" transform=\"rotate(-33 62.9 10.2)\"/></g><circle cx=\"50\" cy=\"94.5\" r=\"2.6\" fill=\"url(#nxRuby)\" stroke=\"#f7dc7a\" stroke-width=\".7\"/>", "corona": "<circle cx=\"50\" cy=\"50\" r=\"44\" fill=\"none\" stroke=\"url(#nxGold)\" stroke-width=\"1.6\" opacity=\".9\"/><g class=\"crown\" transform=\"translate(63 -5) rotate(16)\"><path d=\"M-17 13 L-19 -6 L-9 3 L0 -11 L9 3 L19 -6 L17 13 Z\" fill=\"url(#nxGold)\" stroke=\"#7a5404\" stroke-width=\".8\" stroke-linejoin=\"round\"/><rect x=\"-17.5\" y=\"10.5\" width=\"35\" height=\"6\" rx=\"1.8\" fill=\"url(#nxGold)\" stroke=\"#7a5404\" stroke-width=\".8\"/><circle cx=\"-19\" cy=\"-6.5\" r=\"2.2\" fill=\"#fff4c2\"/><circle cx=\"0\" cy=\"-11.5\" r=\"2.6\" fill=\"#fff4c2\"/><circle cx=\"19\" cy=\"-6.5\" r=\"2.2\" fill=\"#fff4c2\"/><circle cx=\"0\" cy=\"13.5\" r=\"2.2\" fill=\"url(#nxRuby)\"/><circle cx=\"-10\" cy=\"13.5\" r=\"1.6\" fill=\"url(#nxSapph)\"/><circle cx=\"10\" cy=\"13.5\" r=\"1.6\" fill=\"url(#nxSapph)\"/></g>", "aureola": "<circle cx=\"50\" cy=\"50\" r=\"45\" fill=\"none\" stroke=\"#fff6d5\" stroke-width=\".8\" opacity=\".55\"/><g class=\"halo\"><ellipse cx=\"50\" cy=\"-3\" rx=\"25\" ry=\"6.5\" fill=\"none\" stroke=\"#fff3c4\" stroke-width=\"4.2\" opacity=\".35\"/><ellipse cx=\"50\" cy=\"-3\" rx=\"25\" ry=\"6.5\" fill=\"none\" stroke=\"url(#nxGold)\" stroke-width=\"2.4\"/><ellipse cx=\"50\" cy=\"-3.6\" rx=\"23\" ry=\"5.2\" fill=\"none\" stroke=\"#fffbe8\" stroke-width=\".7\"/></g>", "cuernos": "<circle cx=\"50\" cy=\"50\" r=\"44\" fill=\"none\" stroke=\"#e11d48\" stroke-width=\"1.4\" opacity=\".75\"/><g fill=\"url(#nxHorn)\" stroke=\"#3b0710\" stroke-width=\".7\" stroke-linejoin=\"round\"><path d=\"M24.5 20.5 C17 11 12 2 14 -12 C21 -5 30 3 37.5 12.5 Z\"/><path transform=\"matrix(-1 0 0 1 100 0)\" d=\"M24.5 20.5 C17 11 12 2 14 -12 C21 -5 30 3 37.5 12.5 Z\"/></g><g fill=\"none\" stroke=\"#ff9aa9\" stroke-width=\".8\" opacity=\".55\" stroke-linecap=\"round\"><path d=\"M21 12 C18 6 16 0 16.5 -6\"/><path d=\"M79 12 C82 6 84 0 83.5 -6\"/></g>", "gato": "<g><path d=\"M25.4 19.6 C22 9 17 -2 16.6 -9.5 C16.4 -12 18.6 -12.8 20.8 -11.6 C28 -7.5 38 0 47.2 10 C38.5 10.4 31 13.6 25.4 19.6 Z\" style=\"fill:var(--fc)\"/><path d=\"M28.6 12.4 C26.2 6 23 0 22.4 -4.6 C28 -1.6 34 2.6 39.6 8.2 C35.4 8.8 31.6 10.2 28.6 12.4 Z\" fill=\"#ffc2d4\" opacity=\".95\"/><path d=\"M19 -9.4 C22 -7 24 -5 26 -3\" stroke=\"rgba(255,255,255,.55)\" stroke-width=\"1\" fill=\"none\" stroke-linecap=\"round\"/><g transform=\"matrix(-1 0 0 1 100 0)\"><path d=\"M25.4 19.6 C22 9 17 -2 16.6 -9.5 C16.4 -12 18.6 -12.8 20.8 -11.6 C28 -7.5 38 0 47.2 10 C38.5 10.4 31 13.6 25.4 19.6 Z\" style=\"fill:var(--fc)\"/><path d=\"M28.6 12.4 C26.2 6 23 0 22.4 -4.6 C28 -1.6 34 2.6 39.6 8.2 C35.4 8.8 31.6 10.2 28.6 12.4 Z\" fill=\"#ffc2d4\" opacity=\".95\"/><path d=\"M19 -9.4 C22 -7 24 -5 26 -3\" stroke=\"rgba(255,255,255,.55)\" stroke-width=\"1\" fill=\"none\" stroke-linecap=\"round\"/></g></g>", "llamas": "<circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"url(#nxFireL)\" stroke-width=\"3.2\"/><circle cx=\"50\" cy=\"50\" r=\"41.2\" fill=\"none\" stroke=\"#ffe08a\" stroke-width=\".6\" opacity=\".8\"/><g transform=\"translate(9.16 46.43) rotate(-46.03)\"><g class=\"fl\" style=\"animation-delay:-1.11s\"><path d=\"M-3.69 0 C-4.61 -4.38 -0.74 -7.15 0.55 -11.53 C0.18 -7.15 4.8 -4.15 3.69 0 Q0 1.84 -3.69 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.03 0 C-2.54 -2.41 -0.41 -3.93 0.3 -6.34 C0.1 -3.93 2.64 -2.28 2.03 0 Q0 1.01 -2.03 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(11.23 36.65) rotate(-38.96)\"><g class=\"fl\" style=\"animation-delay:-0.70s\"><path d=\"M-3.94 0 C-4.92 -5.17 -0.79 -8.44 0.59 -13.61 C0.2 -8.44 5.12 -4.9 3.94 0 Q0 1.97 -3.94 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.17 0 C-2.71 -2.84 -0.43 -4.64 0.32 -7.48 C0.11 -4.64 2.82 -2.69 2.17 0 Q0 1.08 -2.17 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(15.61 27.67) rotate(-31.21)\"><g class=\"fl\" style=\"animation-delay:-0.76s\"><path d=\"M-4.19 0 C-5.23 -5.51 -0.84 -8.99 0.63 -14.51 C0.21 -8.99 5.44 -5.22 4.19 0 Q0 2.09 -4.19 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.3 0 C-2.88 -3.03 -0.46 -4.95 0.35 -7.98 C0.12 -4.95 2.99 -2.87 2.3 0 Q0 1.15 -2.3 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(22.04 20.01) rotate(-28.52)\"><g class=\"fl\" style=\"animation-delay:-0.36s\"><path d=\"M-4.44 0 C-5.54 -7.21 -0.89 -11.76 0.67 -18.96 C0.22 -11.76 5.77 -6.83 4.44 0 Q0 2.22 -4.44 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.44 0 C-3.05 -3.96 -0.49 -6.47 0.37 -10.43 C0.12 -6.47 3.17 -3.75 2.44 0 Q0 1.22 -2.44 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(30.12 14.14) rotate(-12.23)\"><g class=\"fl\" style=\"animation-delay:-0.83s\"><path d=\"M-4.68 0 C-5.86 -6.91 -0.94 -11.27 0.7 -18.17 C0.23 -11.27 6.09 -6.54 4.68 0 Q0 2.34 -4.68 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.58 0 C-3.22 -3.8 -0.52 -6.2 0.39 -10 C0.13 -6.2 3.35 -3.6 2.58 0 Q0 1.29 -2.58 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(39.39 10.4) rotate(-2.46)\"><g class=\"fl\" style=\"animation-delay:-1.16s\"><path d=\"M-4.93 0 C-6.17 -7.6 -0.99 -12.4 0.74 -20 C0.25 -12.4 6.41 -7.2 4.93 0 Q0 2.47 -4.93 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.71 0 C-3.39 -4.18 -0.54 -6.82 0.41 -11 C0.14 -6.82 3.53 -3.96 2.71 0 Q0 1.36 -2.71 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(49.28 9.01) rotate(0.84)\"><g class=\"fl\" style=\"animation-delay:-0.19s\"><path d=\"M-5.18 0 C-6.48 -9.3 -1.04 -15.17 0.78 -24.47 C0.26 -15.17 6.74 -8.81 5.18 0 Q0 2.59 -5.18 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.85 0 C-3.56 -5.11 -0.57 -8.34 0.43 -13.46 C0.14 -8.34 3.71 -4.85 2.85 0 Q0 1.43 -2.85 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(59.22 10.05) rotate(7.49)\"><g class=\"fl\" style=\"animation-delay:-0.07s\"><path d=\"M-4.97 0 C-6.21 -7.67 -0.99 -12.51 0.75 -20.18 C0.25 -12.51 6.46 -7.27 4.97 0 Q0 2.48 -4.97 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.73 0 C-3.42 -4.22 -0.55 -6.88 0.41 -11.1 C0.14 -6.88 3.55 -4 2.73 0 Q0 1.37 -2.73 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(68.61 13.47) rotate(11.75)\"><g class=\"fl\" style=\"animation-delay:-0.04s\"><path d=\"M-4.72 0 C-5.9 -7.17 -0.94 -11.69 0.71 -18.86 C0.24 -11.69 6.14 -6.79 4.72 0 Q0 2.36 -4.72 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.6 0 C-3.25 -3.94 -0.52 -6.43 0.39 -10.37 C0.13 -6.43 3.37 -3.73 2.6 0 Q0 1.3 -2.6 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(76.9 19.06) rotate(21.84)\"><g class=\"fl\" style=\"animation-delay:-1.01s\"><path d=\"M-4.47 0 C-5.59 -6.81 -0.89 -11.12 0.67 -17.93 C0.22 -11.12 5.81 -6.46 4.47 0 Q0 2.24 -4.47 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.46 0 C-3.07 -3.75 -0.49 -6.12 0.37 -9.86 C0.12 -6.12 3.2 -3.55 2.46 0 Q0 1.23 -2.46 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(83.59 26.48) rotate(31.93)\"><g class=\"fl\" style=\"animation-delay:-0.60s\"><path d=\"M-4.22 0 C-5.28 -6.13 -0.84 -10 0.63 -16.13 C0.21 -10 5.49 -5.81 4.22 0 Q0 2.11 -4.22 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.32 0 C-2.9 -3.37 -0.46 -5.5 0.35 -8.87 C0.12 -5.5 3.02 -3.19 2.32 0 Q0 1.16 -2.32 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(88.28 35.31) rotate(37.44)\"><g class=\"fl\" style=\"animation-delay:-0.33s\"><path d=\"M-3.97 0 C-4.97 -5.58 -0.79 -9.1 0.6 -14.68 C0.2 -9.1 5.17 -5.29 3.97 0 Q0 1.99 -3.97 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.19 0 C-2.73 -3.07 -0.44 -5.01 0.33 -8.08 C0.11 -5.01 2.84 -2.91 2.19 0 Q0 1.09 -2.19 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g><g transform=\"translate(90.69 45) rotate(51.6)\"><g class=\"fl\" style=\"animation-delay:-1.01s\"><path d=\"M-3.72 0 C-4.66 -5.32 -0.74 -8.68 0.56 -14 C0.19 -8.68 4.84 -5.04 3.72 0 Q0 1.86 -3.72 0Z\" fill=\"url(#nxFlame)\"/><path d=\"M-2.05 0 C-2.56 -2.93 -0.41 -4.77 0.31 -7.7 C0.1 -4.77 2.66 -2.77 2.05 0 Q0 1.02 -2.05 0Z\" fill=\"url(#nxFlameIn)\" transform=\"translate(0 .5)\"/></g></g>", "hielo": "<circle cx=\"50\" cy=\"50\" r=\"44\" fill=\"none\" stroke=\"url(#nxIce)\" stroke-width=\"3.6\"/><circle cx=\"50\" cy=\"50\" r=\"46.2\" fill=\"none\" stroke=\"rgba(255,255,255,.55)\" stroke-width=\".5\"/><g fill=\"url(#nxIceS)\" stroke=\"rgba(255,255,255,.8)\" stroke-width=\".4\" stroke-linejoin=\"round\"><path transform=\"rotate(-60 50 50)\" d=\"M47.4 7.5 L50 -1.5 L52.6 7.5 Z\"/><path transform=\"rotate(-38 50 50)\" d=\"M47 7.5 L50 -6.5 L53 7.5 Z\"/><path transform=\"rotate(-20 50 50)\" d=\"M48 7.5 L50 0.5 L52 7.5 Z\"/><path transform=\"rotate(-2 50 50)\" d=\"M46.8 7.5 L50 -8.5 L53.2 7.5 Z\"/><path transform=\"rotate(20 50 50)\" d=\"M47.6 7.5 L50 -2.5 L52.4 7.5 Z\"/><path transform=\"rotate(38 50 50)\" d=\"M47.2 7.5 L50 -5.5 L52.8 7.5 Z\"/><path transform=\"rotate(60 50 50)\" d=\"M48 7.5 L50 0.5 L52 7.5 Z\"/><path transform=\"rotate(-80 50 50)\" d=\"M48.2 7.5 L50 1.5 L51.8 7.5 Z\"/><path transform=\"rotate(82 50 50)\" d=\"M47.8 7.5 L50 -1.5 L52.2 7.5 Z\"/><path transform=\"rotate(115 50 50)\" d=\"M48.2 7.5 L50 1.5 L51.8 7.5 Z\"/><path transform=\"rotate(245 50 50)\" d=\"M48 7.5 L50 0.5 L52 7.5 Z\"/><path transform=\"rotate(150 50 50)\" d=\"M48.4 7.5 L50 2.5 L51.6 7.5 Z\"/><path transform=\"rotate(210 50 50)\" d=\"M48.4 7.5 L50 2.5 L51.6 7.5 Z\"/></g><path class=\"glint\" d=\"M28 18 A40 40 0 0 1 50 10\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>", "orbita": "<circle cx=\"50\" cy=\"50\" r=\"46\" fill=\"none\" stroke-width=\"1.1\" opacity=\".55\" style=\"stroke:var(--fc)\"/><circle cx=\"50\" cy=\"50\" r=\"42.4\" fill=\"none\" stroke-width=\".5\" opacity=\".45\" stroke-dasharray=\"1.5 3\" style=\"stroke:var(--fc2)\"/><g class=\"o1\"><circle cx=\"50\" cy=\"50\" r=\"46\" fill=\"none\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-dasharray=\"34 255\" transform=\"rotate(-128 50 50)\" opacity=\".9\" style=\"stroke:var(--fc2)\"/><path d=\"M50 -3 Q51.4 2.6 57 4 Q51.4 5.4 50 11 Q48.6 5.4 43 4 Q48.6 2.6 50 -3Z\" fill=\"#fff\"/><circle cx=\"50\" cy=\"4\" r=\"2.2\" style=\"fill:var(--fc2)\"/></g><g class=\"o2\"><path d=\"M50 91.8 Q50.84 95.16 54.2 96 Q50.84 96.84 50 100.2 Q49.16 96.84 45.8 96 Q49.16 95.16 50 91.8Z\" style=\"fill:var(--fc2)\"/></g>", "holo": "<g class=\"hr\"><circle cx=\"50\" cy=\"50\" r=\"44\" fill=\"none\" stroke=\"url(#nxHolo)\" stroke-width=\"5\"/></g><circle cx=\"50\" cy=\"50\" r=\"41.6\" fill=\"none\" stroke=\"rgba(255,255,255,.7)\" stroke-width=\".5\"/><circle cx=\"50\" cy=\"50\" r=\"46.4\" fill=\"none\" stroke=\"rgba(255,255,255,.45)\" stroke-width=\".5\"/>"};
document.body.insertAdjacentHTML('beforeend', `<svg class="nx-defs" width="0" height="0" aria-hidden="true" style="position:absolute"><defs><linearGradient id="nxGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".25" stop-color="#e6b422"/><stop offset=".5" stop-color="#8a6212"/><stop offset=".72" stop-color="#f7d46b"/><stop offset="1" stop-color="#a77a10"/></linearGradient><radialGradient id="nxRuby" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#ffb3c0"/><stop offset=".45" stop-color="#e11d48"/><stop offset="1" stop-color="#5c0618"/></radialGradient><radialGradient id="nxSapph" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#bfe3ff"/><stop offset=".45" stop-color="#2563eb"/><stop offset="1" stop-color="#0b1f5c"/></radialGradient><radialGradient id="nxFire" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="64"><stop offset=".62" stop-color="#fff6a8"/><stop offset=".72" stop-color="#ffc21a"/><stop offset=".84" stop-color="#ff6a00"/><stop offset="1" stop-color="#d4160b" stop-opacity=".85"/></radialGradient><linearGradient id="nxFlame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb21a"/><stop offset=".45" stop-color="#ff6a00"/><stop offset=".8" stop-color="#e8290b"/><stop offset="1" stop-color="#b3120a" stop-opacity=".7"/></linearGradient><linearGradient id="nxFlameIn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe066"/><stop offset="1" stop-color="#ffb21a" stop-opacity=".6"/></linearGradient><linearGradient id="nxFireL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset=".5" stop-color="#ff6a00"/><stop offset="1" stop-color="#b3120a"/></linearGradient><linearGradient id="nxIce" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#8fdcff"/><stop offset=".65" stop-color="#3f9be8"/><stop offset="1" stop-color="#d9f4ff"/></linearGradient><linearGradient id="nxIceS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#7cc8f5" stop-opacity=".75"/></linearGradient><linearGradient id="nxHorn" x1="0" y1="1" x2=".3" y2="0"><stop offset="0" stop-color="#4a0a14"/><stop offset=".45" stop-color="#b3132e"/><stop offset=".85" stop-color="#ff4d6a"/><stop offset="1" stop-color="#ffd0d8"/></linearGradient><linearGradient id="nxHolo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset=".2" stop-color="#ffe29a"/><stop offset=".4" stop-color="#9affc8"/><stop offset=".6" stop-color="#8ad8ff"/><stop offset=".8" stop-color="#c3a2ff"/><stop offset="1" stop-color="#ff9ad5"/></linearGradient></defs></svg>`);
const NAMEFX = [['', 'Normal'], ['grad', 'Degradado'], ['glow', 'Brillo'], ['rainbow', 'Arcoíris'], ['chrome', 'Cromado']];
const CARDFX = [['', 'Ninguno'], ['stars', 'Estrellas'], ['snow', 'Nieve'], ['bubbles', 'Burbujas'], ['sparkle', 'Destellos']];
const BADGES = ['🎮', '🔥', '👑', '💀', '⭐', '⚡', '🌙', '🍀', '💎', '🐐', '🎧', '🏆', '🦊', '🐉', '🍕', '❤️'];
const THEMES = [['galaxia', 'Galaxia', '#7c3aed', '#1e1b6b'], ['brasa', 'Brasas', '#f97316', '#7f1d1d'], ['bosque', 'Bosque', '#22c55e', '#064e3b'], ['oceano', 'Océano', '#0ea5e9', '#1e3a8a'], ['atardecer', 'Atardecer', '#fb7185', '#7c2d92'], ['aurora', 'Aurora', '#2dd4bf', '#6d28d9'], ['grafito', 'Grafito', '#94a3b8', '#1e293b'], ['dorado', 'Dorado', '#f5c451', '#2a1f06'], ['sakura', 'Sakura', '#f9a8d4', '#831843'], ['toxico', 'Tóxico', '#a3e635', '#14532d']];
const themeOf = t => t && THEMES.find(x => x[2] === t[0] && x[3] === t[1]);
const themeAttr = t => t ? ` themed th-${(themeOf(t) || ['custom'])[0]}` : '';
const hexOk = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : null;
const has = (list, v) => list.some(x => x[0] === v);
function decoOf(p) {
  const d = p && p.deco && typeof p.deco === 'object' && !Array.isArray(p.deco) ? p.deco : {};
  return { f: has(FRAMES, d.f) ? d.f : '', n: has(NAMEFX, d.n) ? d.n : '', c2: hexOk(d.c2), t: Array.isArray(d.t) && hexOk(d.t[0]) && hexOk(d.t[1]) ? [d.t[0], d.t[1]] : null, e: has(CARDFX, d.e) ? d.e : '', b: BADGES.includes(d.b) ? d.b : '' };
}
const accentOf = p => hexOk(p && p.accent) || `hsl(${hue(p && p.id)} 70% 60%)`;
// Nombre con su efecto (degradado, brillo, arcoíris...)
function nameHTML(p, name) {
  const t = esc(name != null ? name : p ? p.name : '?'), d = decoOf(p);
  if (!d.n) return t;
  return `<span class="nf nf-${d.n}" style="--n1:${accentOf(p)};--n2:${d.c2 || '#ffffff'}">${t}</span>`;
}
const badgeHTML = p => { const b = decoOf(p).b; return b ? `<i class="pf-badge" title="Insignia">${b}</i>` : ''; };
const avatar = (p, cls = '') => {
  if (!p) return `<span class="cv ${cls}"></span>`;
  const d = decoOf(p);
  return `<span class="cv ${cls}${d.f ? ' has-fr' : ''}" style="--h:${hue(p.id)}${d.f ? `;--fc:${accentOf(p)};--fc2:${d.c2 || '#ffffff'}` : ''}">${p.avatar ? `<img src="${esc(p.avatar)}" alt="">` : `<b>${esc(initials(p.name))}</b>`}${d.f ? `<i class="cv-fr fr-${d.f}"><svg viewBox="0 0 100 100">${FRAME_SVG[d.f]}</svg></i>` : ''}<i class="cv-dot ${statusOf(p)}"></i></span>`;
};
const STATUS = { online: ['En línea', 's-on'], idle: ['Ausente', 's-idle'], dnd: ['No molestar', 's-dnd'], invisible: ['Invisible', 's-off'] };
const timeOf = d => { const t = new Date(d), now = new Date(); const hm = t.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }); if (t.toDateString() === now.toDateString()) return 'Hoy ' + hm; const y = new Date(now - 864e5); if (t.toDateString() === y.toDateString()) return 'Ayer ' + hm; return t.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) + ' ' + hm; };
const fmtSize = b => b > 1e6 ? (b / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const fmtDur = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const untilText = d => { const ms = new Date(d) - Date.now(); if (ms <= 0) return 'terminó'; const m = Math.round(ms / 60e3); return m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} días`; };
const seg = s => [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(s)].map(x => x.segment);
const emoCode = e => [...e].map(c => c.codePointAt(0).toString(16)).join('-');
// Emojis propios de cada uno (carpeta emoji/chat): si hay imagen para ese emoji, se usa
function emoImg(e, cls = 'ch-emo') {
  const k = emoCode(e), u = C.emo[k] || C.emo[k.replace(/-fe0f/g, '')];
  return u ? `<img class="${cls}" src="${esc(u)}" alt="${e}" draggable="false">` : e;
}
const emoText = h => Object.keys(C.emo).length ? h.replace(/(\p{Extended_Pictographic}(️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*)/gu, m => emoImg(m)) : h;
function fmtBody(s) {
  let h = esc(s);
  h = h.replace(/nexo:\/\/m\/(ch|dm):([0-9a-f-]{36})\/(\d+)/g, (x, t, r, id) => `<button class="ch-mlink" data-chmlink="${t}:${r}:${id}">${ic.link}Ir al mensaje</button>`);
  h = h.replace(/```([\s\S]+?)```/g, '<pre>$1</pre>').replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/~~([^~\n]+)~~/g, '<s>$1</s>').replace(/\|\|([^|\n]+)\|\|/g, '<span class="spoiler">$1</span>')
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noreferrer">$1</a>')
    .replace(/(^|\s)@([\wáéíóúñÁÉÍÓÚÑ.-]{2,32})/g, (m, a, n) => `${a}<span class="mention${C.me && (n.toLowerCase() === C.me.name.replace(/\s+/g, '').toLowerCase() || n === 'todos') ? ' me' : ''}">@${n}</span>`);
  return emoText(h.replace(/\n/g, '<br>'));
}
const onlyEmoji = s => /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\s|‍|️){1,12}$/u.test(s) && /\p{Extended_Pictographic}/u.test(s);
const mentionsMe = body => C.me && !!body && (new RegExp('@(' + C.me.name.replace(/\s+/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '|todos)\\b', 'i')).test(body);
const prof = id => C.profiles.get(id);
async function loadProfiles(ids, force) {
  const need = [...new Set(ids)].filter(id => id && (force || !C.profiles.has(id)));
  if (!need.length) return;
  const { data } = await sb.from('profiles').select('*').in('id', need);
  (data || []).forEach(p => C.profiles.set(p.id, p));
}
const mainQ = q => C.v4 ? q.is('thread_of', null) : q;
const roomKey = r => { r = r || C.room; return r ? (r.type === 'channel' ? 'ch:' : 'dm:') + r.id : ''; };
const sqlErr = e => /relation .* does not exist|schema cache|Could not find the (table|function)|column .* does not exist/i.test((e && e.message) || '');
// Avisos: el mismo texto no se repite si tocás muchas veces
const toastSeen = new Map();
function say(msg, icon) { const t = toastSeen.get(msg) || 0; if (Date.now() - t < 2500) return; toastSeen.set(msg, Date.now()); toast(msg, icon || I.check); }
const SPAM_TXT = 'Pará un poco: estás mandando muy rápido';
const oops = (msg, e) => say(e && /^spam/i.test(e.message || '') ? SPAM_TXT : e && /^modo lento/i.test(e.message || '') ? e.message : msg + (e && e.message && !/fetch/i.test(e.message) ? ': ' + e.message : ''), I.info);
// Permisos en el servidor que estás viendo
const curServer = () => C.view.type === 'server' ? C.servers.find(s => s.id === C.view.id) : null;
function permsIn(sid) {
  const s = C.servers.find(x => x.id === sid); if (!s || !C.me) return 0;
  if (s.owner === C.me.id) return ALL;
  const d = C.cache.get(sid) || (C.view.id === sid ? { roles: C.roles, mroles: C.mroles } : null);
  let p = s.everyone_perms == null ? 239 : Number(s.everyone_perms);
  if (s.role === 'admin') p |= P.ADMIN;
  if (d) for (const mr of d.mroles) if (mr.user_id === C.me.id) { const r = d.roles.find(x => x.id === mr.role_id); if (r) p |= Number(r.perms); }
  return p & P.ADMIN ? ALL : p;
}
const can = (perm, sid) => { if (C.view.type !== 'server' && !sid) return true; return (permsIn(sid || C.view.id) & perm) !== 0; };
const rolesOf = uid => C.mroles.filter(m => m.user_id === uid).map(m => C.roles.find(r => r.id === m.role_id)).filter(Boolean).sort((a, b) => b.position - a.position);
const topPos = uid => { const s = curServer(); if (s && s.owner === uid) return 1e5; const r = rolesOf(uid); return r.length ? r[0].position : 0; };
const nameColor = (uid, h) => { const r = C.view.type === 'server' && rolesOf(uid).find(x => x.color); if (h == null) return r ? `style="color:${esc(r.color)}"` : ''; return `style="--h:${h}${r ? ';color:' + esc(r.color) : ''}"`; };
// Ventana propia de Nexo para confirmar (en vez de la de Windows)
function askConfirm(title, text, okText = 'Aceptar', danger = true) {
  return new Promise(res => {
    const bg = document.createElement('div'); bg.className = 'ch-dlg-bg'; bg.id = 'chAsk';
    bg.innerHTML = `<div class="ch-dlg sm"><h3>${title}</h3><p class="ch-dlg-p">${text}</p><div class="ch-dlg-a"><button class="btn btn-plain" data-a="0">Cancelar</button><button class="btn ${danger ? 'btn-danger-solid' : 'btn-primary'}" data-a="1">${okText}</button></div></div>`;
    document.body.append(bg); setTimeout(() => bg.querySelector('[data-a="1"]').focus(), 30);
    const done = v => { bg.remove(); document.removeEventListener('keydown', key, true); res(v); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
    document.addEventListener('keydown', key, true);
    bg.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) done(b.dataset.a === '1'); else if (e.target === bg) done(false); });
  });
}

/* ---------- Entrar ---------- */
async function start() {
  if (C.started) return; C.started = true;
  try { C.emo = await api.emojiChat(); } catch { C.emo = {}; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return render();
  await afterLogin(session.user);
}
async function afterLogin(user) {
  const { data: me, error } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) { C.err = sqlErr(error) ? 'sql' : error.message; return render(); }
  if (!me) return render();
  C.me = me; C.profiles.set(me.id, me); C.err = '';
  await Promise.all([loadServers(), loadDms(), loadFriends(), sb.from('messages').select('thread_of').limit(1).then(r => { C.v4 = !r.error; })]);
  render();
  subscribe(); presence(); listenRing(); trackGame(); setInterval(trackGame, 30000); shareGames(); trackMedia(); setInterval(trackMedia, 20000); pushOverlay();
  computeUnread();
}
async function login(name) {
  if (C.joining) return;
  name = name.trim().slice(0, 32);
  if (name.length < 2) return say('Elegí un nombre de al menos 2 letras', I.info);
  C.joining = true;
  const btn = $('#chJoin'); if (btn) { btn.disabled = true; btn.innerHTML = '<span class="ch-spin"></span>Entrando…'; }
  try {
    let { data: { session } } = await sb.auth.getSession();
    if (!session) {
      const r = await sb.auth.signInAnonymously();
      if (r.error) { C.err = /anonymous/i.test(r.error.message) ? 'anon' : r.error.message; return render(); }
      session = r.data.session;
    }
    const { error } = await sb.from('profiles').upsert({ id: session.user.id, name }, { onConflict: 'id', ignoreDuplicates: true });
    if (error) { C.err = sqlErr(error) ? 'sql' : error.message; return render(); }
    await afterLogin(session.user);
    // La foto de Steam se busca después, sin hacer esperar
    steamAvatar().then(a => { if (a && C.me && !C.me.avatar) sb.from('profiles').update({ avatar: a }).eq('id', C.me.id).select().single().then(({ data }) => { if (data) { C.me = data; C.profiles.set(data.id, data); renderSoft(); } }); });
  } finally { C.joining = false; }
}
async function steamAvatar() { try { const f = await api.friends(); return (f && f.me && f.me.avatar) || null; } catch { return null; } }
// Tu colección de juegos para el perfil (los más jugados de tu biblioteca). Se puede apagar en tu perfil.
async function shareGames() {
  if (!C.me) return;
  const on = localStorage.getItem('nexo-share-games') !== '0';
  const top = on ? (st.games || []).filter(g => g.playtimeMin > 30).sort((a, b) => b.playtimeMin - a.playtimeMin).slice(0, 12)
    .map(g => ({ name: g.name, cover: /^https:/.test(g.cover || '') ? g.cover : null, h: Math.round(g.playtimeMin / 60) })) : null;
  const same = JSON.stringify(top) === JSON.stringify(C.me.games || null); if (same) return;
  const { data } = await sb.from('profiles').update({ games: top }).eq('id', C.me.id).select().single();
  if (data) { C.me = data; C.profiles.set(data.id, data); }
}

/* ---------- Datos ---------- */
async function loadServers() {
  const { data } = await sb.from('members').select('role, servers(*)').eq('user_id', C.me.id);
  const ord = JSON.parse(localStorage.getItem('nexo-srv-order') || '[]'), at = id => { const i = ord.indexOf(id); return i < 0 ? 1e6 : i; };
  C.servers = (data || []).map(r => ({ ...r.servers, role: r.role })).filter(s => s.id).sort((a, b) => (at(a.id) - at(b.id)) || (a.created_at < b.created_at ? -1 : 1));
}
async function loadDms() {
  const { data } = await sb.from('dms').select('*').order('created_at', { ascending: false });
  C.dms = (data || []).map(d => ({ ...d, other: d.kind === 'group' ? null : d.a === C.me.id ? d.b : d.a }));
  // chat3.sql: grupos privados. Si todavía no se corrió, la tabla no existe y se sigue sin grupos
  const gids = C.dms.filter(isGroup).map(d => d.id);
  const mm = await sb.from('dm_members').select('dm_id, user_id').in('dm_id', gids.length ? gids : ['00000000-0000-0000-0000-000000000000']);
  C.v3 = !mm.error; C.dmMembers = new Map();
  if (C.v3 && !C.live3) C.live3 = sb.channel('nexo-db3')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dm_members' }, () => refreshDms())
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'dms' }, () => refreshDms())
    .subscribe();
  (mm.data || []).forEach(m => { if (!C.dmMembers.has(m.dm_id)) C.dmMembers.set(m.dm_id, []); C.dmMembers.get(m.dm_id).push(m.user_id); });
  await loadProfiles([...new Set(C.dms.flatMap(dmUsers))]);
}
let dmT; const refreshDms = () => { clearTimeout(dmT); dmT = setTimeout(async () => { await loadDms(); if (C.room && C.room.type === 'dm' && !curDm()) { C.room = null; render(); say('Ya no estás en ese grupo', I.info); return; } renderSide(); renderHeader(); renderMembers(); }, 250); };
// Privados de a dos y grupos
const isGroup = d => !!d && d.kind === 'group';
const curDm = () => C.room && C.room.type === 'dm' ? C.dms.find(x => x.id === C.room.id) : null;
const dmUsers = d => !d ? [] : isGroup(d) ? (C.dmMembers.get(d.id) || []) : [d.a, d.b].filter(Boolean);
const dmOthers = d => dmUsers(d).filter(id => id !== C.me.id);
function dmName(d) {
  if (!d) return '';
  if (!isGroup(d)) { const p = prof(d.other); return p ? p.name : '…'; }
  if (d.name) return d.name;
  const ns = dmOthers(d).map(id => (prof(id) || {}).name).filter(Boolean);
  return ns.length ? ns.join(', ') : 'Grupo sin nadie más';
}
const dmIcon = (d, cls = '') => !isGroup(d) ? avatar(prof(d && d.other), cls)
  : `<span class="cv grp ${cls}" style="--h:${hue(d.id)}">${d.icon ? `<img src="${esc(d.icon)}" alt="">` : ic.users}</span>`;
async function loadFriends() {
  const { data } = await sb.from('friends').select('*');
  C.friends = (data || []).map(f => ({ ...f, other: f.a === C.me.id ? f.b : f.a }));
  await loadProfiles(C.friends.map(f => f.other));
}
async function loadServer(id) {
  const [ch, mem, ro, mr] = await Promise.all([
    sb.from('channels').select('*').eq('server_id', id).order('position'),
    sb.from('members').select('*').eq('server_id', id),
    sb.from('roles').select('*').eq('server_id', id).order('position', { ascending: false }),
    sb.from('member_roles').select('*').eq('server_id', id),
  ]);
  const d = { channels: ch.data || [], members: mem.data || [], roles: ro.data || [], mroles: mr.data || [] };
  C.cache.set(id, d);
  if (C.view.type === 'server' && C.view.id === id) { Object.assign(C, d); watchServerVoice(id); }
  await loadProfiles(d.members.map(m => m.user_id));
  return d;
}
async function computeUnread() {
  if (C.servers.length) { const { data: chs } = await sb.from('channels').select('id, server_id').in('server_id', C.servers.map(s => s.id)); C.chanServer = new Map((chs || []).map(c => [c.id, c.server_id])); }
  const { data } = await mainQ(sb.from('messages').select('id, channel_id, dm_id, author').neq('author', C.me.id)).order('id', { ascending: false }).limit(400);
  C.unread.clear();
  for (const m of data || []) { const k = m.channel_id ? 'ch:' + m.channel_id : 'dm:' + m.dm_id; if (k !== roomKey() && m.id > (lastRead[k] || 0)) C.unread.set(k, (C.unread.get(k) || 0) + 1); }
  badge(); renderSoft();
}
function markRead() { if (!C.room || !C.msgs.length) return; const k = roomKey(); lastRead[k] = Math.max(lastRead[k] || 0, C.msgs[C.msgs.length - 1].id); saveRead(); if (C.unread.delete(k)) { badge(); renderRail(); renderSide(); } }
function badge() {
  const n = [...C.unread.entries()].filter(([k]) => k.startsWith('dm:') && !isMuted(k)).reduce((a, [, v]) => a + v, 0) + [...C.unread.keys()].filter(k => k.startsWith('ch:') && !isMuted(k)).length
    + C.friends.filter(f => !f.accepted && f.requested_by !== (C.me && C.me.id)).length;
  const b = $('#chatBadge'); if (b) { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }
}

/* ---------- Tiempo real ---------- */
function subscribe() {
  if (C.live) sb.removeChannel(C.live);
  const inView = sid => C.view.type === 'server' && C.view.id === sid;
  const refreshServer = async sid => { C.cache.delete(sid); if (inView(sid)) { await loadServer(sid); renderSide(); renderMembers(); renderHeader(); } };
  C.live = sb.channel('nexo-db')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, ({ new: m }) => onMessage(m))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, ({ new: m }) => { if (C.thread) { const t = C.thread.msgs.find(x => x.id === m.id) || (C.thread.parent.id === m.id && C.thread.parent); if (t) { Object.assign(t, m); renderThread(); } } const i = C.msgs.findIndex(x => x.id === m.id); if (i > -1) { C.msgs[i] = { ...C.msgs[i], ...m }; renderMsgs(); } })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, ({ old }) => { if (C.thread) { if (C.thread.parent.id === old.id) closeThread(); else { const i = C.thread.msgs.findIndex(x => x.id === old.id); if (i > -1) { C.thread.msgs.splice(i, 1); const c = C.tcount.get(C.thread.id); if (c) c.n = Math.max(0, c.n - 1); renderThread(); renderMsgs(); } } } const i = C.msgs.findIndex(x => x.id === old.id); if (i > -1) { C.msgs.splice(i, 1); renderMsgs(); } })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, ({ new: n, old: o }) => { const id = (n && n.message_id) || (o && o.message_id); if (C.msgs.some(m => m.id === id)) loadReacts([id]).then(() => renderMsgs()); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, async ({ new: n, old: o }) => {
      const sid = (n && n.server_id) || (o && o.server_id), uid = (n && n.user_id) || (o && o.user_id);
      if (uid === C.me.id) { await loadServers(); if (o && !n.server_id && inView(sid)) { C.view = { type: 'home' }; C.room = null; say('Ya no sos parte de ese servidor', I.info); } render(); computeUnread(); return; }
      refreshServer(sid);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'channels' }, ({ new: n, old: o }) => { const sid = (n && n.server_id) || (o && o.server_id); if (sid) refreshServer(sid); if (C.chanServer && n && n.id) C.chanServer.set(n.id, n.server_id); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, async () => { const was = new Map(C.friends.map(f => [f.other, f.accepted])); await loadFriends();
      for (const f of C.friends) { if (!was.has(f.other) && !f.accepted && f.requested_by !== C.me.id) { sfx('friendReq'); say(`${(prof(f.other) || {}).name || 'Alguien'} te mandó una solicitud de amistad`, I.info); } else if (was.get(f.other) === false && f.accepted && f.requested_by === C.me.id) { sfx('friendOk'); say(`${(prof(f.other) || {}).name || 'Alguien'} aceptó tu solicitud`); } } badge(); if (C.view.type === 'home') { renderSide(); if (!C.room) renderMain(); } renderMembers(); })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, ({ new: p }) => { C.profiles.set(p.id, p); if (p.id === C.me.id) C.me = p; renderSoft(); })
    .subscribe();
  // Las tablas nuevas (chat2.sql) van aparte: si todavía no existen, no rompen lo demás
  if (C.live2) sb.removeChannel(C.live2);
  C.live2 = sb.channel('nexo-db2')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, ({ new: n, old: o }) => { const id = (n && n.message_id) || (o && o.message_id); if (C.msgs.some(m => m.id === id)) loadVotes([id]).then(() => renderMsgs()); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'roles' }, ({ new: n, old: o }) => refreshServer((n && n.server_id) || (o && o.server_id)))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'member_roles' }, ({ new: n, old: o }) => refreshServer((n && n.server_id) || (o && o.server_id)))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'servers' }, async ({ new: s }) => { await loadServers(); renderRail(); if (inView(s.id)) { renderSide(); paintBg(); } })
    .subscribe();
}
async function onMessage(m) {
  const k = m.channel_id ? 'ch:' + m.channel_id : 'dm:' + m.dm_id;
  if (m.thread_of) return onThreadMessage(m, k);
  await loadProfiles([m.author]);
  if (m.dm_id && !C.dms.some(d => d.id === m.dm_id)) await loadDms();
  if (roomKey() === k) {
    if (!C.msgs.some(x => x.id === m.id)) { insertMsg(m); if (m.poll) loadVotes([m.id]); }
    if (st.tab === 'chat' && document.hasFocus()) markRead();
    else if (m.author !== C.me.id) C.unread.set(k, (C.unread.get(k) || 0) + 1);
  } else if (m.author !== C.me.id) { C.unread.set(k, (C.unread.get(k) || 0) + 1); if (m.channel_id && C.chanServer && !C.chanServer.has(m.channel_id)) computeUnread(); }
  C.typing.delete(m.author); renderTyping();
  if (m.author !== C.me.id) {
    const mentioned = mentionsMe(m.body);
    void mentioned;
    if (wantsNotify(m, k) && !m.sys && (st.tab !== 'chat' || !document.hasFocus() || roomKey() !== k)) {
      ping();
      const a = prof(m.author);
      try { const gd = m.dm_id && C.dms.find(x => x.id === m.dm_id); const n = new Notification((a ? a.name : 'Nexo') + (isGroup(gd) ? ' · ' + dmName(gd) : ''), { body: m.body || (m.call ? '📞 Llamada' : m.sys ? 'Novedad en el grupo' : '') || (m.file ? '📎 ' + (m.file.kind === 'audio' ? 'Mensaje de voz' : m.file.name || 'Archivo') : m.poll ? '📊 Encuesta' : m.invite ? '✉️ Invitación' : '📷 Imagen'), silent: true }); n.onclick = () => { setTab('chat'); openRoom(m.dm_id ? { type: 'dm', id: m.dm_id } : { type: 'channel', id: m.channel_id }); }; } catch {}
    }
  }
  badge(); renderRail(); renderSide();
}
// Inserta en orden (si dos mandan a la vez, los dos quedan y en su lugar)
function insertMsg(m) {
  if (C.msgs.some(x => x.id === m.id)) return;
  C.msgs.push(m); C.msgs.sort((a, b) => a.id - b.id);
  renderMsgs(m.author === C.me.id);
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
  C.pres.subscribe(async s => { if (s === 'SUBSCRIBED') await trackMe(); });
}
const trackMe = () => C.pres && C.pres.track({ game: C.me.game || null, gid: (C.gameInfo && C.gameInfo.id) || null, media: C.media || null, voice: V.key ? (/^v[sc]:/.test(V.key) ? V.key : 'dm') : null, sharing: !!V.screen, cam: !!V.cam, at: Date.now() });
const liveOf = id => C.online.get(id) || {};
const activity = p => { if (!p) return ''; const o = liveOf(p.id); if (o.sharing) return `<span class="act live">${vIc.screen}Compartiendo su pantalla</span>`; if (o.voice) return `<span class="act voice">${vIc.vol}En una llamada</span>`; if (p.game && C.online.has(p.id)) return `<span class="act game">${ic.pad}${esc(p.game)}</span>`; if (o.media) return `<span class="act media">${o.media.kind === 'listen' ? ic.music : ic.tv}${esc(mediaTxt(o.media))}</span>`; if (p.custom_status) return `<span class="act">${emoText(esc(p.custom_status))}</span>`; return ''; };
let lastGame, lastMedia = '';
async function trackMedia() {
  let m = null;
  if (VP.showListen || VP.showWatch) { try { m = await api.mediaNow(); } catch {} }
  if (m && ((m.kind === 'listen' && !VP.showListen) || (m.kind === 'watch' && !VP.showWatch))) m = null;
  const k = JSON.stringify(m); if (k === lastMedia) return; lastMedia = k;
  C.media = m; trackMe(); renderChDock(); renderMeBar();
}
const mediaTxt = m => !m ? '' : `${m.kind === 'listen' ? 'Escuchando' : 'Mirando'} ${m.title ? m.title : m.app}${m.by ? ' · ' + m.by : ''}`;
async function trackGame() {
  let g = null, info = null; try { const p = await api.playingNow(); info = p && p[0] || null; g = info ? info.name : null; } catch {}
  C.gameInfo = info;
  if (g === lastGame) return; lastGame = g; C.gameSince = Date.now();
  await sb.from('profiles').update({ game: g, seen_at: new Date().toISOString() }).eq('id', C.me.id);
  C.me.game = g; trackMe(); renderChDock();
}
let typingSent = 0;
function sendTyping() { if (!C.pres || !C.room || Date.now() - typingSent < 2500) return; typingSent = Date.now(); C.pres.send({ type: 'broadcast', event: 'typing', payload: { id: C.me.id, room: roomKey() } }); }

/* ---------- Silenciar y notificaciones (se guarda en esta PC) ---------- */
const MUTE = JSON.parse(localStorage.getItem('nexo-chat-mute') || '{}'), NL = JSON.parse(localStorage.getItem('nexo-chat-notif') || '{}');
const saveMute = () => { localStorage.setItem('nexo-chat-mute', JSON.stringify(MUTE)); localStorage.setItem('nexo-chat-notif', JSON.stringify(NL)); };
const srvOfKey = k => k && k.startsWith('ch:') && C.chanServer ? C.chanServer.get(k.slice(3)) || (C.channels.some(c => c.id === k.slice(3)) ? C.view.id : null) : null;
function mutedKey(k) { const u = MUTE[k]; if (!u) return false; if (u !== -1 && u < Date.now()) { delete MUTE[k]; saveMute(); return false; } return true; }
function isMuted(k) { if (mutedKey(k)) return true; const sid = srvOfKey(k); return !!sid && mutedKey('srv:' + sid); }
const notifLevel = sid => NL[sid] || 'mentions';
function wantsNotify(m, k) {
  if (isMuted(k)) return false;
  if (m.dm_id) return true;
  const lvl = notifLevel(srvOfKey(k));
  return lvl === 'all' || (lvl === 'mentions' && mentionsMe(m.body));
}
function muteMenuHTML(k, what) {
  if (mutedKey(k)) { const u = MUTE[k]; return `<button data-chmute="${k}" data-min="0">${ic.bell}<span>Dejar de silenciar${u > 0 ? `<small class="ch-ctx-sub">Silenciado hasta las ${new Date(u).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</small>` : ''}</span></button>`; }
  return `<div class="ch-ctx-h">Silenciar ${what}</div>` + [[15, 'Por 15 minutos'], [60, 'Por 1 hora'], [480, 'Por 8 horas'], [1440, 'Por 24 horas'], [-1, 'Hasta que lo vuelva a activar']].map(([m, t]) => `<button data-chmute="${k}" data-min="${m}">${t}</button>`).join('');
}
function notifMenuHTML(sid) {
  const l = notifLevel(sid);
  return `<div class="ch-ctx-h">Avisos de este servidor</div>` + [['all', 'Todos los mensajes'], ['mentions', 'Solo cuando me mencionan'], ['none', 'Ninguno']].map(([v, t]) => `<button class="radio ${l === v ? 'on' : ''}" data-chnotif="${sid}" data-v="${v}"><span>${t}</span><i class="ch-radio"></i></button>`).join('');
}
function setMuted(k, min) {
  if (!min) delete MUTE[k]; else MUTE[k] = min < 0 ? -1 : Date.now() + min * 60e3;
  saveMute(); closePop(); badge(); renderRail(); renderSide(); renderHeader();
  say(min ? 'Silenciado: no te van a llegar avisos' : 'Ya no está silenciado', min ? I.info : undefined);
}

/* ---------- Atrás y adelante (como un navegador) ---------- */
const here = () => ({ view: { ...C.view }, room: C.room ? { ...C.room } : null });
const sameLoc = (a, b) => !!a && !!b && a.view.type === b.view.type && a.view.id === b.view.id && (a.room && a.room.id) === (b.room && b.room.id);
function navMark() {
  if (C.navigating || !C.me) return;
  const h = here(); if (h.view.type === 'server' && !h.room) return; // estado de paso mientras abre un servidor
  if (sameLoc(C.hist[C.hist.length - 1], h)) return;
  C.hist.push(h); if (C.hist.length > 60) C.hist.shift(); C.fwd = [];
}
async function navGo(dir) {
  const from = dir < 0 ? C.hist : C.fwd, to = dir < 0 ? C.fwd : C.hist;
  let loc = from.pop();
  while (loc && sameLoc(loc, here())) loc = from.pop();
  if (!loc) return renderHeader();
  to.push(here()); C.navigating = true;
  try {
    if (loc.view.type === 'server' && !C.servers.some(s => s.id === loc.view.id)) return;
    if (loc.room && loc.room.type === 'dm') { if (C.dms.some(d => d.id === loc.room.id)) await openRoom(loc.room); }
    else if (loc.room) { if (C.view.type !== 'server' || C.view.id !== loc.view.id) { if (C.view.type === 'server') dropServerVoice(C.view.id); C.view = loc.view; voiceChan('vs:' + loc.view.id); const c = C.cache.get(loc.view.id); if (c) Object.assign(C, c); else await loadServer(loc.view.id); } await openRoom(loc.room); }
    else if (loc.view.type === 'server') await openView(loc.view);
    else { if (C.view.type === 'server') dropServerVoice(C.view.id); saveDraft(); C.view = { type: 'home' }; C.room = null; render(); }
  } finally { C.navigating = false; renderHeader(); }
}
document.addEventListener('mouseup', e => { if (st.tab !== 'chat' || !C.me || (e.button !== 3 && e.button !== 4)) return; if (pttOn() && VP.pttKey.vk === (e.button === 3 ? 5 : 6)) return; e.preventDefault(); navGo(e.button === 3 ? -1 : 1); });
document.addEventListener('keydown', e => { if (st.tab !== 'chat' || !C.me || !e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault(); navGo(e.key === 'ArrowLeft' ? -1 : 1); });

/* ---------- Salas ---------- */
async function openView(v) {
  navMark();
  if (C.view.type === 'server' && C.view.id !== v.id) dropServerVoice(C.view.id);
  saveDraft();
  C.view = v; C.room = null; C.msgs = []; C.ready = false; C.attach = [];
  if (v.type === 'server') {
    if (!C.servers.some(s => s.id === v.id)) await loadServers();
    voiceChan('vs:' + v.id);
    // Se muestra al toque con lo que ya había, y se actualiza en segundo plano
    const cached = C.cache.get(v.id);
    if (cached) { Object.assign(C, cached); watchServerVoice(v.id); } else Object.assign(C, { channels: [], members: [], roles: [], mroles: [] });
    const pick = d => { const tc = d.channels.filter(c => (c.kind || 'text') === 'text'), last = localStorage.getItem('nexo-chat-last-' + v.id); return tc.find(c => c.id === last) || tc[0]; };
    if (cached && pick(cached)) { openRoom({ type: 'channel', id: pick(cached).id }); loadServer(v.id).then(() => { if (C.view.id === v.id) { renderSide(); renderMembers(); } }); return; }
    render();
    const d = await loadServer(v.id);
    if (C.view.id !== v.id) return;
    const ch = pick(d); if (ch) return openRoom({ type: 'channel', id: ch.id });
  }
  render();
}
async function openRoom(r) {
  if (C.room && roomKey(r) === roomKey() && $('#chMsgs')) { // ya está abierto: solo bajar al final
    const l = $('#chMsgs'); l.scrollTo({ top: l.scrollHeight, behavior: 'smooth' }); const b = $('#chInput'); if (b) b.focus(); return;
  }
  if (r.type === 'channel') { // canal +18: se confirma una vez
    const c18 = (C.channels.find(c => c.id === r.id) || (C.cache.get(C.chanServer && C.chanServer.get(r.id)) || { channels: [] }).channels.find(c => c.id === r.id));
    if (c18 && c18.nsfw && !localStorage.getItem('nexo-18-' + r.id)) {
      dialog('Canal +18', `<p class="ch-dlg-p">#${esc(c18.name)} puede tener contenido para mayores de 18 años. ¿Tenés 18 o más y querés entrar?</p>`, 'Entrar', () => { localStorage.setItem('nexo-18-' + r.id, '1'); setTimeout(() => openRoom(r), 0); });
      return;
    }
  }
  if (C.room && C.ready && C.msgs.length) C.mcache.set(roomKey(), { msgs: C.msgs, noMore: C.noMore, at: Date.now() });
  if (roomKey(r) !== roomKey()) navMark();
  if (r.type === 'channel' && (C.view.type !== 'server' || !C.channels.some(c => c.id === r.id))) {
    const sid = C.chanServer && C.chanServer.get(r.id);
    if (sid) { if (C.view.type === 'server') dropServerVoice(C.view.id); C.view = { type: 'server', id: sid }; voiceChan('vs:' + sid); const c = C.cache.get(sid); if (c) Object.assign(C, c); else await loadServer(sid); }
  }
  if (r.type === 'dm') C.view = { type: 'home' };
  saveDraft();
  if (C.thread && C.thread.key !== roomKey(r)) { C.thread = null; }
  C.newFrom = C.unread.get(roomKey(r)) ? (lastRead[roomKey(r)] || 0) : Infinity; // dónde va la línea de "NUEVO"
  C.room = r; C.msgs = []; C.noMore = false; C.reply = null; C.editing = null; C.ready = false; C.attach = [];
  const hit = C.mcache.get(roomKey(r));
  if (hit) { C.msgs = hit.msgs; C.noMore = hit.noMore; C.ready = true; }
  C.lastShown = C.msgs.length ? C.msgs[C.msgs.length - 1].id : 0;
  if (r.type === 'channel') localStorage.setItem('nexo-chat-last-' + C.view.id, r.id);
  render();
  const col = r.type === 'channel' ? 'channel_id' : 'dm_id';
  const { data } = await mainQ(sb.from('messages').select('*').eq(col, r.id)).order('id', { ascending: false }).limit(60);
  if (roomKey() !== roomKey(r)) return;
  C.msgs = (data || []).reverse(); C.noMore = (data || []).length < 60; C.ready = true;
  await loadProfiles(C.msgs.map(m => m.author));
  await Promise.all([loadReacts(C.msgs.map(m => m.id)), loadVotes(C.msgs.filter(m => m.poll).map(m => m.id))]);
  if (roomKey() !== roomKey(r)) return;
  C.lastShown = C.msgs.length ? C.msgs[C.msgs.length - 1].id : 0;
  renderMsgs(!hit); markRead();
  if (hit) { const l = $('#chMsgs'); if (l) l.scrollTop = l.scrollHeight; }
  const nw = document.querySelector('#chMsgs .ch-new'); if (nw) nw.scrollIntoView({ block: 'center' });
  const box = $('#chInput'); if (box && st.tab === 'chat' && document.activeElement !== box) box.focus();
}
async function loadOlder() {
  if (C.loadingOld || C.noMore || !C.msgs.length) return; C.loadingOld = true;
  const col = C.room.type === 'channel' ? 'channel_id' : 'dm_id', key = roomKey();
  const { data } = await mainQ(sb.from('messages').select('*').eq(col, C.room.id).lt('id', C.msgs[0].id)).order('id', { ascending: false }).limit(60);
  if (key !== roomKey()) { C.loadingOld = false; return; }
  const list = $('#chMsgs'), before = list ? list.scrollHeight - list.scrollTop : 0;
  C.msgs = [...(data || []).reverse(), ...C.msgs]; C.noMore = (data || []).length < 60;
  await loadProfiles(C.msgs.map(m => m.author)); await loadReacts((data || []).map(m => m.id)); await loadVotes((data || []).filter(m => m.poll).map(m => m.id));
  renderMsgs(); if (list) list.scrollTop = list.scrollHeight - before; C.loadingOld = false;
}
async function loadReacts(ids) {
  if (!ids.length) return;
  if (C.v4) sb.rpc('thread_counts', { p_ids: ids }).then(r => { if (r.error) return; ids.forEach(id => C.tcount.delete(id)); (r.data || []).forEach(x => C.tcount.set(x.id, { n: x.n, last: x.last_at })); if ((r.data || []).length) renderMsgs(); });
  const { data } = await sb.from('reactions').select('*').in('message_id', ids);
  ids.forEach(id => C.reacts.set(id, []));
  (data || []).forEach(r => C.reacts.get(r.message_id).push(r));
}
async function loadVotes(ids) {
  if (!ids.length) return;
  const { data } = await sb.from('votes').select('*').in('message_id', ids);
  ids.forEach(id => C.votes.set(id, []));
  (data || []).forEach(v => C.votes.get(v.message_id).push(v));
}

/* ---------- Pantalla ---------- */
/* ---------- Dibujar sin recargar ----------
   En vez de borrar y volver a armar todo (que hace parpadear, recarga las imágenes y repite animaciones),
   se compara lo nuevo con lo que ya está en pantalla y se cambia solo lo distinto. */
const mkey = n => n.nodeType === 1 ? (n.getAttribute('data-mid') || n.getAttribute('data-k') || n.id || null) : null;
function morphNode(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  for (const at of b.attributes) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  if (/^(INPUT|TEXTAREA|SELECT|VIDEO|AUDIO|CANVAS|IFRAME)$/.test(a.tagName)) return; // lo que el usuario está usando no se toca
  if (a.tagName === 'svg' || a.tagName === 'SVG') { if (a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; return; }
  morphKids(a, b);
}
function morphKids(a, b) {
  const nw = [...b.childNodes], byKey = new Map(), used = new Set(), added = [];
  for (const n of a.childNodes) { const k = mkey(n); if (k) byKey.set(k, n); }
  let ref = a.firstChild;
  for (const n of nw) {
    while (ref && used.has(ref)) ref = ref.nextSibling;
    const k = mkey(n); let m = null;
    if (k) { m = byKey.get(k) || null; if (m && m.nodeName !== n.nodeName) m = null; }
    else if (ref && !mkey(ref) && ref.nodeName === n.nodeName && ref.nodeType === n.nodeType) m = ref;
    if (m) { used.add(m); if (m !== ref) a.insertBefore(m, ref); morphNode(m, n); }
    else { a.insertBefore(n, ref); used.add(n); added.push(n); }
  }
  for (const n of [...a.childNodes]) if (!used.has(n)) n.remove();
  return added;
}
// Reemplaza el contenido de un elemento cambiando solo lo necesario. Devuelve los hijos que son nuevos.
function patch(el, html) {
  if (!el) return [];
  if (!el.firstChild) { el.innerHTML = html; return [...el.children]; }
  const t = document.createElement('template'); t.innerHTML = html;
  return morphKids(el, t.content);
}
/* ---------- Tamaños que se pueden arrastrar (con límites para que nada quede mal) ---------- */
const SIZES = { sw: { min: 200, max: 360, def: 248, step: 16 }, mw: { min: 200, max: 340, def: 248, step: 16 }, tw: { min: 300, max: 520, def: 380, step: 20 }, csh: { min: 90, max: 340, def: 180, step: 20 } };
let SZ = {}; try { SZ = JSON.parse(localStorage.getItem('nexo-chat-sizes') || '{}') || {}; } catch {}
const szKey = k => k === 'mw' && C.thread ? 'tw' : k;
const clampSz = (k, v) => Math.round(Math.min(SIZES[k].max, Math.max(SIZES[k].min, v)));
function applySizes() {
  const app = document.querySelector('.ch-app'); if (!app) return;
  for (const k of Object.keys(SIZES)) app.style.setProperty('--' + k, (SZ[k] != null ? clampSz(k, SZ[k]) : SIZES[k].def) + 'px');
}
function setSize(k, v, save) { SZ[k] = clampSz(k, v); applySizes(); if (save) localStorage.setItem('nexo-chat-sizes', JSON.stringify(SZ)); }
const curSz = k => SZ[k] != null ? clampSz(k, SZ[k]) : SIZES[k].def;
document.addEventListener('pointerdown', e => {
  const g = e.target.closest && e.target.closest('[data-grip]'); if (!g || e.button !== 0) return;
  e.preventDefault(); const k = szKey(g.dataset.grip), x0 = e.clientX, y0 = e.clientY, s0 = curSz(k);
  const dir = g.dataset.grip === 'mw' ? -1 : 1; // la de la derecha crece hacia la izquierda
  g.setPointerCapture(e.pointerId); document.body.classList.add('ch-resizing', g.dataset.grip === 'csh' ? 'rs-row' : 'rs-col'); g.classList.add('on');
  const move = ev => setSize(k, s0 + (k === 'csh' ? ev.clientY - y0 : (ev.clientX - x0) * dir));
  const up = () => { g.removeEventListener('pointermove', move); g.classList.remove('on'); document.body.classList.remove('ch-resizing', 'rs-row', 'rs-col'); setSize(k, curSz(k), true); };
  g.addEventListener('pointermove', move); g.addEventListener('pointerup', up, { once: true }); g.addEventListener('pointercancel', up, { once: true });
});
document.addEventListener('dblclick', e => { const g = e.target.closest && e.target.closest('[data-grip]'); if (!g) return; const k = szKey(g.dataset.grip); delete SZ[k]; localStorage.setItem('nexo-chat-sizes', JSON.stringify(SZ)); applySizes(); });
document.addEventListener('keydown', e => {
  const g = e.target.closest && e.target.closest('[data-grip]'); if (!g) return;
  const k = szKey(g.dataset.grip), st = SIZES[k].step, vert = k === 'csh';
  const d = { ArrowLeft: vert ? 0 : -st, ArrowRight: vert ? 0 : st, ArrowUp: vert ? -st : 0, ArrowDown: vert ? st : 0 }[e.key];
  if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); setSize(k, e.key === 'Home' ? SIZES[k].min : SIZES[k].max, true); return; }
  if (!d) return; e.preventDefault(); setSize(k, curSz(k) + (g.dataset.grip === 'mw' ? -d : d), true);
});
function render() {
  const v = $('#chatView'); if (!v) return;
  if (C.err === 'anon') return v.innerHTML = setupHTML('Falta prender las cuentas anónimas', 'En Supabase andá a <b>Authentication → Sign In / Providers</b>, prendé <b>Allow anonymous sign-ins</b> y tocá <b>Save changes</b>. Después volvé y probá de nuevo.');
  if (C.err === 'sql') return v.innerHTML = setupHTML('Falta actualizar la base del chat', 'En Supabase andá a <b>SQL Editor → New query</b>, pegá el archivo <b>supabase/chat2.sql</b> de Nexo y tocá <b>Run</b>. Después volvé y probá de nuevo.');
  if (C.err) return v.innerHTML = setupHTML('No se pudo conectar al chat', esc(C.err));
  if (!C.me) {
    const sug = (st.steamUser && st.steamUser.name) || '';
    v.innerHTML = `<div class="ch-welcome"><div class="ch-welcome-card">
      <div class="ch-welcome-art">${ic.users}</div>
      <h2>Chat de Nexo</h2><p>Servidores con canales, mensajes privados, llamadas y amigos. Ves a qué está jugando cada uno, mandás fotos, audios y archivos.</p>
      <label class="ch-field"><span>¿Cómo te llamás en el chat?</span><input id="chName" maxlength="32" value="${esc(sug)}" placeholder="Tu nombre" autocomplete="off"></label>
      <button class="btn btn-primary" id="chJoin">Entrar al chat</button>
      <small>No hace falta mail ni contraseña: tu cuenta queda guardada en este Nexo.</small></div></div>`;
    return;
  }
  const app = v.querySelector(':scope > .ch-app');
  if (app) {
    app.classList.toggle('no-mem', !!localStorage.getItem('nexo-chat-nomem')); app.classList.toggle('has-thread', !!C.thread); app.classList.toggle('compact', !!localStorage.getItem('nexo-chat-compact'));
    paintBg(); renderRail(); renderSide(); renderMain(); renderMembers(); renderMeBar(); return;
  }
  v.innerHTML = `<div class="ch-app ${localStorage.getItem('nexo-chat-nomem') ? 'no-mem' : ''} ${C.thread ? 'has-thread' : ''} ${localStorage.getItem('nexo-chat-compact') ? 'compact' : ''}">
    <nav class="ch-rail" id="chRail"></nav>
    <aside class="ch-side" id="chSide"></aside>
    <section class="ch-main" id="chMain"></section>
    <aside class="ch-members" id="chMembers"></aside>
    <div class="ch-grip" data-grip="sw" role="separator" aria-orientation="vertical" tabindex="0" title="Arrastrá para cambiar el ancho · doble clic para volver al tamaño normal"></div>
    <div class="ch-grip right" data-grip="mw" role="separator" aria-orientation="vertical" tabindex="0" title="Arrastrá para cambiar el ancho · doble clic para volver al tamaño normal"></div>
  </div>`;
  applySizes();
  paintBg(); renderRail(); renderSide(); renderMain(); renderMembers(); renderMeBar();
}
// El fondo toma el color del servidor o de la persona con la que hablás
function paintBg() {
  const v = $('#chatView'); if (!v) return;
  const s = curServer(), d = C.room && C.room.type === 'dm' && C.dms.find(x => x.id === C.room.id), p = d && !isGroup(d) && prof(d.other);
  const h = s ? hue(s.id) : p ? hue(p.id) : d ? hue(d.id) : 350;
  v.style.setProperty('--rh', h);
  v.style.setProperty('--rbanner', s && s.banner && /^https:/.test(s.banner) ? `url("${s.banner.replace(/"/g, '')}")` : 'none');
}
const setupHTML = (t, d) => `<div class="ch-welcome"><div class="ch-welcome-card"><div class="ch-welcome-art warn">${I.info}</div><h2>${t}</h2><p>${d}</p><button class="btn btn-primary" id="chRetry">Probar de nuevo</button></div></div>`;
function renderSoft() { if (!$('#chRail')) return; renderRail(); renderSide(); renderMeBar(); renderMembers(); renderHeader(); renderTyping(); }
function serverUnread(s) { return C.chanServer && !mutedKey('srv:' + s.id) ? [...C.unread.keys()].some(k => k.startsWith('ch:') && C.chanServer.get(k.slice(3)) === s.id && !isMuted(k)) : false; }
function renderRail() {
  const el = $('#chRail'); if (!el) return;
  const dmUnread = [...C.unread.entries()].filter(([k]) => k.startsWith('dm:') && !isMuted(k)).reduce((a, [, n]) => a + n, 0) + C.friends.filter(f => !f.accepted && f.requested_by !== C.me.id).length;
  patch(el, `<button class="ch-srv home ${C.view.type === 'home' ? 'on' : ''}" data-chhome title="Mensajes directos">${ic.home}${dmUnread ? `<i class="ch-pill">${dmUnread}</i>` : ''}</button><span class="ch-sep"></span>
    ${C.servers.map(s => `<button class="ch-srv ${C.view.type === 'server' && C.view.id === s.id ? 'on' : ''} ${serverUnread(s) ? 'unread' : ''} ${mutedKey('srv:' + s.id) ? 'muted' : ''}" draggable="true" data-chsrv="${s.id}" title="${esc(s.name)}" style="--h:${hue(s.id)}">${s.icon ? `<img src="${esc(s.icon)}" alt="">` : `<b>${esc(initials(s.name))}</b>`}${serverVoiceKeys(s.id).concat('vs:' + s.id).some(k => voicePeople(k).length) ? `<i class="ch-srv-voice">${vIc.vol}</i>` : ''}</button>`).join('')}
    <button class="ch-srv add" data-chnew title="Crear o unirte a un servidor">${ic.plus}</button>`);
}
function meCard() {
  const p = C.me;
  return `<div class="ch-foot"><div class="ch-dock" id="chDock">${dockHTML()}</div><div class="ch-me"><button class="ch-me-who" data-chmepop title="Tu perfil y estado">${avatar(p)}<div class="ch-me-t"><b>${esc(p.name)}</b><small>${p.game ? `${ic.pad}${esc(p.game)}` : C.media ? `${C.media.kind === 'listen' ? ic.music : ic.tv}${esc(mediaTxt(C.media))}` : p.custom_status ? emoText(esc(p.custom_status)) : STATUS[p.status || 'online'][0]}</small></div></button><span class="ch-me-dev"><button class="ch-icon" data-vcmute></button><button class="ch-caret" data-chdev="in" title="Elegir micrófono">${ic.dn}</button></span><span class="ch-me-dev"><button class="ch-icon" data-vcdeaf></button><button class="ch-caret" data-chdev="out" title="Elegir parlantes o auriculares">${ic.dn}</button></span><button class="ch-icon" data-chsettings title="Ajustes de voz y del chat">${ic.gear}</button></div></div>`;
}
const sinceTxt = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'Recién empezás' : m < 60 ? `Hace ${m} min` : `Hace ${Math.floor(m / 60)} h ${m % 60} min`; };
// Arriba de tu tarjeta: la llamada en la que estás y el juego que tenés abierto
function dockHTML() {
  let h = '';
  if (V.key) { // en el chat la llamada va acá; afuera del chat, en la barra de abajo
    const people = voicePeople(V.key), alone = people.length <= 1;
    const connected = [...V.peers.values()].some(x => x.pc.connectionState === 'connected');
    const ok = !V.calling && !alone && connected;
    const state = V.calling ? 'Llamando…' : alone ? 'Esperando a alguien' : connected ? 'Voz conectada' : 'Conectando…';
    const ping = connected && V.rtt != null ? V.rtt : null;
    const shares = people.filter(x => x.id !== C.me.id && screenOf(x.id));
    h += `<div class="ch-vbar"><div class="ch-vbar-t"><span class="vc-sig ${ok ? 'ok' : ''}"><i></i><i></i><i></i></span><div><b class="${ok ? 'ok' : ''}">${esc(state)}</b><small data-vcopen title="Abrir la llamada">${esc(V.label)}${ping != null ? ` · <span data-vping class="${ping > 150 ? 'bad' : ''}">${ping} ms</span>` : ''}</small></div><button class="ch-icon" data-vchang title="Desconectarse">${vIc.hang}</button></div>
      ${shares.map(x => `<button class="ch-vwatch" data-vcwatch="${x.id}">${vIc.screen}<span><b>${esc(x.name)}</b> comparte</span><em>Ver</em></button>`).join('')}
      <div class="ch-vbar-a"><button class="ch-vbtn ${V.cam ? 'on' : ''}" data-vccam title="${V.cam ? 'Apagar cámara' : 'Prender cámara'}">${V.cam ? vIc.cam : vIc.camOff}</button><button class="ch-vbtn ${V.screen ? 'live' : ''}" data-vcshare title="${V.screen ? 'Dejar de compartir' : 'Compartir pantalla'}">${V.screen ? vIc.screenOff : vIc.screen}</button><button class="ch-vbtn" data-vcopen title="Ver la llamada">${vIc.grid}</button></div></div>`;
  }
  const g = C.me && C.me.game;
  if (g) {
    const gm = (st.games || []).find(x => x.name === g);
    h += `<div class="ch-gbar">${gm && gm.cover ? `<img src="${esc(gm.cover)}" alt="">` : `<i>${ic.pad}</i>`}<div><small>Jugando</small><b title="${esc(g)}">${esc(g)}</b><span data-gtime>${sinceTxt(C.gameSince || Date.now())}</span></div></div>`;
  }
  return h;
}
const renderChDock = () => { const d = $('#chDock'); if (d) patch(d, dockHTML()); };
setInterval(() => document.querySelectorAll('[data-gtime]').forEach(e => { e.textContent = sinceTxt(C.gameSince || Date.now()); }), 30000);
function renderSide() {
  const el = $('#chSide'); if (!el) return;
  if (C.view.type === 'home') {
    const req = C.friends.filter(f => !f.accepted && f.requested_by !== C.me.id);
    patch(el, `<div class="ch-side-h"><label class="ch-find">${ic.search || ''}<input id="chDmFind" placeholder="Buscar conversación" autocomplete="off"></label></div>
      <div class="ch-side-list">
        <button class="ch-row ${!C.room ? 'on' : ''}" data-chfriends>${ic.users}<span>Amigos</span>${req.length ? `<i class="ch-pill">${req.length}</i>` : ''}</button>
        <div class="ch-label">Mensajes directos${C.v3 ? `<button class="ch-icon xs" data-chnewgroup title="Crear un grupo privado">${ic.plus}</button>` : ''}</div>
        ${C.dms.length ? C.dms.map(d => { const g = isGroup(d), p = !g && prof(d.other), k = 'dm:' + d.id, mu = isMuted(k), n = mu ? 0 : C.unread.get(k), sub = g ? `${dmUsers(d).length} miembros` : activity(p); return `<button class="ch-row dm ${roomKey() === k ? 'on' : ''} ${n ? 'unread' : ''} ${mu ? 'muted' : ''}" data-chdm="${d.id}">${dmIcon(d, 'sm')}<span><b>${esc(dmName(d))}</b>${sub ? `<small>${sub}</small>` : ''}</span>${n ? `<i class="ch-pill">${n}</i>` : mu ? `<i class="ch-mutei" title="Silenciado">${ic.bellOff}</i>` : ''}</button>`; }).join('') : '<p class="ch-empty-s">Todavía no hablaste con nadie. Sumá un amigo con su código.</p>'}
      </div>${meCard()}`);
    renderMeBar();
    const fi = $('#chDmFind'); if (fi) fi.oninput = () => { const q = fi.value.trim().toLowerCase(); el.querySelectorAll('.ch-row.dm').forEach(b => b.hidden = q && !b.textContent.toLowerCase().includes(q)); }; if (fi && fi.value) fi.oninput();
    return;
  }
  const s = curServer(); if (!s) return;
  const mch = can(P.CHANNELS), canSet = can(P.SERVER) || can(P.ROLES) || can(P.KICK) || can(P.BAN) || mch;
  patch(el, `<div class="ch-side-h srv ${s.banner ? 'has-banner' : ''}" ${s.banner ? `style="--sb:url('${esc(s.banner)}')"` : ''}><button class="ch-srvname" data-chsrvmenu><b>${esc(s.name)}</b>${ic.dn}</button></div>
    <div class="ch-side-list">
      ${can(P.INVITE) ? `<button class="ch-row invite" data-chinvite>${ic.addf}<span>Invitar gente</span></button>` : ''}
      <div class="ch-label">Canales de texto${mch ? `<button class="ch-icon xs" data-chnewch title="Crear canal">${ic.plus}</button>` : ''}</div>
      ${textChans().length ? textChans().map(c => { const k = 'ch:' + c.id, mu = isMuted(k), n = mu ? 0 : C.unread.get(k); return `<button class="ch-row ch ${roomKey() === k ? 'on' : ''} ${n ? 'unread' : ''} ${mu ? 'muted' : ''}" ${mch ? 'draggable="true"' : ''} data-chch="${c.id}">${chIcon(c)}<span>${esc(c.name)}</span>${c.private ? `<i class="ch-lock" title="Canal privado">${ic.lock || '🔒'}</i>` : ''}${c.nsfw ? '<i class="ch-18">+18</i>' : ''}${c.slowmode ? `<i class="ch-slow" title="Modo lento: ${c.slowmode} s">${ic.clock}</i>` : ''}${mu ? `<i class="ch-mutei" title="Silenciado">${ic.bellOff}</i>` : ''}${mch ? `<i class="ch-del" data-chedch="${c.id}" title="Editar canal">${ic.gear}</i>` : ''}</button>`; }).join('') : '<div class="ch-skel"><i></i><i></i><i></i></div>'}
      ${can(P.VOICE) ? `<div class="ch-label">Voz${mch && C.v4 ? `<button class="ch-icon xs" data-chnewch="voice" title="Crear canal de voz">${ic.plus}</button>` : ''}</div>
      ${voiceChans().length ? voiceChans().map(c => `<button class="ch-row voice ${V.key === 'vc:' + c.id ? 'on' : ''}" data-chvoicech="${c.id}" data-chvch="${c.id}">${chIcon(c)}<span>${esc(c.name)}</span>${c.user_limit ? `<i class="ch-vlim">${voicePeople('vc:' + c.id).length}/${c.user_limit}</i>` : ''}${voicePeople('vc:' + c.id).length ? `<i class="ch-vcount">${voicePeople('vc:' + c.id).length}</i>` : ''}${mch ? `<i class="ch-del" data-chedch="${c.id}" title="Editar canal">${ic.gear}</i>` : ''}</button>
      <div class="ch-vlist">${voicePeople('vc:' + c.id).map(p => `<button class="ch-vp" data-vuser="${p.id}" data-chuser="${p.id}">${avatar(p, 'xs')}<span>${esc(p.name)}</span>${vBadges(p.id)}</button>`).join('')}</div>`).join('')
      : `<button class="ch-row voice ${V.key === 'vs:' + s.id ? 'on' : ''}" data-chvoice="${s.id}">${vIc.vol}<span>Sala de voz</span></button>
      <div class="ch-vlist">${voicePeople('vs:' + s.id).map(p => `<button class="ch-vp" data-vuser="${p.id}" data-chuser="${p.id}">${avatar(p, 'xs')}<span>${esc(p.name)}</span>${vBadges(p.id)}</button>`).join('')}</div>`}` : ''}
    </div>${meCard()}`);
  void canSet; renderMeBar();
}
// Voz de un servidor: la "Sala de voz" de siempre (vs:) o canales de voz con nombre (vc:, con chat4.sql)
const srvOfVoice = k => !k ? null : k.startsWith('vs:') ? k.slice(3) : k.startsWith('vc:') ? (C.chanServer && C.chanServer.get(k.slice(3))) || (C.channels.find(c => c.id === k.slice(3)) || {}).server_id || [...C.cache.values()].flatMap(d => d.channels).find(c => c.id === k.slice(3))?.server_id || null : null;
const serverVoiceKeys = sid => { const d = C.view.type === 'server' && C.view.id === sid ? C : C.cache.get(sid); const vc = d ? d.channels.filter(c => c.kind === 'voice') : []; return vc.length ? vc.map(c => 'vc:' + c.id) : ['vs:' + sid]; };
const voiceKeyName = k => { if (!k || k === 'dm') return 'Llamada privada'; const sid = srvOfVoice(k), sv = C.servers.find(x => x.id === sid); if (k.startsWith('vc:')) { const c = [...C.cache.values()].flatMap(d => d.channels).concat(C.channels).find(x => x.id === k.slice(3)); return (c ? c.name : 'Voz') + (sv ? ' · ' + sv.name : ''); } return sv ? 'Sala de voz · ' + sv.name : 'Sala de voz'; };
function watchServerVoice(sid) { serverVoiceKeys(sid).forEach(k => voiceChan(k)); }
function dropServerVoice(sid) { const d = C.cache.get(sid); ['vs:' + sid, ...(d ? d.channels.filter(c => c.kind === 'voice').map(c => 'vc:' + c.id) : [])].forEach(dropChan); }
const textChans = () => C.channels.filter(c => (c.kind || 'text') === 'text');
const voiceChans = () => C.channels.filter(c => c.kind === 'voice');
const roomTitle = () => {
  if (!C.room) return C.view.type === 'home' ? { icon: ic.users, name: 'Amigos', sub: '' } : { icon: ic.hash, name: '', sub: '' };
  if (C.room.type === 'channel') { const c = C.channels.find(x => x.id === C.room.id); return { icon: chIcon(c), name: c ? c.name : '', sub: c && c.topic ? c.topic : '' }; }
  const d = C.dms.find(x => x.id === C.room.id);
  if (isGroup(d)) return { icon: dmIcon(d, 'xs'), name: dmName(d), sub: `${dmUsers(d).length} miembros`, group: d.id };
  const p = d && prof(d.other);
  return { icon: avatar(p, 'xs'), name: p ? p.name : '', sub: p ? (p.game && C.online.has(p.id) ? 'Jugando ' + p.game : p.custom_status || (C.online.has(p.id) ? STATUS[p.status || 'online'][0] : 'Desconectado')) : '', uid: p && p.id };
};
function renderHeader() {
  const h = $('#chHead'); if (!h) return; const t = roomTitle();
  const inCall = C.room && C.room.type === 'dm' && V.key === 'vd:' + C.room.id;
  const dm = curDm(), grp = isGroup(dm) ? dm : null;
  patch(h, `<div class="ch-nav"><button class="ch-icon" data-chback title="Atrás (Alt + ←)" ${C.hist.length ? '' : 'disabled'}>${ic.left}</button><button class="ch-icon" data-chfwd title="Adelante (Alt + →)" ${C.fwd.length ? '' : 'disabled'}>${ic.right}</button></div>${grp ? `<button class="ch-head-i grp-edit" data-chgroupedit title="Cambiar foto y nombre del grupo">${t.icon}<i>${ic.img}</i></button>` : `<span class="ch-head-i">${t.icon}</span>`}<b ${t.uid ? `class="ch-head-who" data-chuser="${t.uid}"` : grp ? 'class="ch-head-who" data-chgroupname' : ''}>${esc(t.name)}</b>${t.sub ? `<span class="ch-head-sub">${emoText(esc(t.sub))}</span>` : ''}
    <div class="ch-head-act">${C.room && C.room.type === 'dm' ? (inCall ? '<span class="ch-live">En llamada</span>' : `<button class="ch-icon" data-chcall="${C.room.id}" title="Llamar">${vIc.phone}</button><button class="ch-icon" data-chcall="${C.room.id}" data-cam="1" title="Videollamada">${vIc.cam}</button>`) : ''}
    ${dm && C.v3 ? `<button class="ch-icon" data-chgroupadd title="${grp ? 'Sumar amigos al grupo' : 'Armar un grupo con esta persona'}">${ic.addu}</button>` : ''}
    ${grp ? `<button class="ch-icon" data-chgroupmenu title="Opciones del grupo">${ic.dots}</button>` : ''}
    ${C.room ? `<button class="ch-icon ${isMuted(roomKey()) ? 'muted-on' : ''}" data-chbell title="${isMuted(roomKey()) ? 'Silenciado' : 'Silenciar y avisos'}">${isMuted(roomKey()) ? ic.bellOff : ic.bell}</button>` : ''}
    ${C.room && C.v3 ? `<button class="ch-icon" data-chpins title="Mensajes fijados">${ic.pin}</button>` : ''}
    ${C.room ? `<button class="ch-icon" data-chsched title="Mensajes programados">${ic.clock}</button>` : ''}
    <button class="ch-icon ${localStorage.getItem('nexo-chat-nomem') ? '' : 'on'}" data-chmemtoggle title="${C.room && C.room.type === 'dm' ? 'Mostrar el perfil' : 'Mostrar la lista de miembros'}">${ic.users}</button>
    ${C.room ? `<label class="ch-find ch-hsearch">${ic.search}<input id="chSearch" placeholder="Buscar" autocomplete="off" value="${esc(C.searchQ || '')}"></label>` : ''}</div>`);
}
function renderMain() {
  const el = $('#chMain'); if (!el) return;
  paintBg();
  if (!C.room && C.view.type === 'home') { el.dataset.k = ''; patch(el, `<header class="ch-head" id="chHead"></header>${friendsHTML()}`); renderHeader(); return; }
  if (C.room && el.dataset.k === roomKey() && $('#chMsgs')) { renderHeader(); renderCallStage(); if (C.ready) renderMsgs(); return; }
  el.dataset.k = C.room ? roomKey() : '';
  if (!C.room) { el.innerHTML = `<header class="ch-head" id="chHead"></header><div class="ch-empty">${textChans().length || !C.ready ? '<div class="ch-loading"><i></i><i></i><i></i></div>' : '<h3>Este servidor no tiene canales</h3>'}</div>`; renderHeader(); return; }
  el.innerHTML = `<header class="ch-head" id="chHead"></header>
    <div class="ch-cstage" id="chCallStage" hidden></div><div class="cs-grip" data-grip="csh" role="separator" aria-orientation="horizontal" tabindex="0" title="Arrastrá para agrandar o achicar la llamada"></div>
    <div class="ch-msgs" id="chMsgs">${C.ready ? '' : '<div class="ch-mskel">' + '<div><i></i><span><b></b><em></em></span></div>'.repeat(6) + '</div>'}</div>
    <div class="ch-typing" id="chTyping"></div>
    <div class="ch-compose" id="chCompose"></div>`;
  renderHeader(); renderComposer(); renderCallStage();
  if (C.ready) renderMsgs(true);
  const list = $('#chMsgs'); list.addEventListener('scroll', () => { if (list.scrollTop < 120) loadOlder(); });
}
function friendsHTML() {
  const req = C.friends.filter(f => !f.accepted && f.requested_by !== C.me.id);
  const sent = C.friends.filter(f => !f.accepted && f.requested_by === C.me.id);
  const fr = C.friends.filter(f => f.accepted).sort((a, b) => (C.online.has(b.other) - C.online.has(a.other)));
  const online = fr.filter(f => C.online.has(f.other) && (prof(f.other) || {}).status !== 'invisible');
  const tab = C.homeTab;
  const list = tab === 'online' ? online : tab === 'all' ? fr : tab === 'pending' ? [...req, ...sent] : [];
  const row = f => { const p = prof(f.other); const pending = !f.accepted; const mine = f.requested_by === C.me.id;
    return `<div class="ch-friend" data-chuser="${f.other}">${avatar(p)}<div><b>${esc(p ? p.name : '…')}<small>#${esc(p ? p.tag : '')}</small></b><span>${pending ? (mine ? 'Solicitud enviada' : 'Te quiere agregar') : activity(p) || (C.online.has(f.other) ? STATUS[(p && p.status) || 'online'][0] : 'Desconectado')}</span></div>
    ${pending ? (mine ? `<button class="ch-icon round" data-chdecline="${f.other}" title="Cancelar">${ic.x}</button>` : `<button class="ch-icon round ok" data-chaccept="${f.other}" title="Aceptar">✓</button><button class="ch-icon round" data-chdecline="${f.other}" title="Rechazar">${ic.x}</button>`)
      : `<button class="ch-icon round" data-chmsg="${f.other}" title="Mensaje">${ic.mail}</button><button class="ch-icon round" data-chfriendmenu="${f.other}" title="Más">${ic.dots}</button>`}</div>`; };
  return `<div class="ch-ftabs"><button class="${tab === 'online' ? 'on' : ''}" data-hometab="online">En línea</button><button class="${tab === 'all' ? 'on' : ''}" data-hometab="all">Todos</button><button class="${tab === 'pending' ? 'on' : ''}" data-hometab="pending">Pendientes${req.length ? `<i class="ch-pill">${req.length}</i>` : ''}</button><button class="add ${tab === 'add' ? 'on' : ''}" data-hometab="add">Agregar amigo</button></div>
  <div class="ch-friends">
    ${tab === 'add' ? `<div class="ch-add"><div><h3>Agregar amigo</h3><p>Pedile su código y escribilo acá. El tuyo es <button class="ch-code" data-chcopy="${esc(C.me.tag)}">${esc(C.me.tag)}${ic.copy}</button></p></div>
      <form id="chAddF"><input id="chAddTag" maxlength="8" placeholder="Código de tu amigo (ej. 1234ab)" autocomplete="off"><button class="btn btn-primary">Mandar solicitud</button></form></div>` : `
    <div class="ch-label">${{ online: 'En línea', all: 'Todos tus amigos', pending: 'Pendientes' }[tab]} · ${list.length}</div>
    ${list.length ? list.map(row).join('') : `<div class="ch-fempty">${ic.users}<p>${tab === 'pending' ? 'No hay solicitudes pendientes.' : tab === 'online' ? 'Ninguno de tus amigos está conectado ahora.' : 'Todavía no tenés amigos en el chat. Pasales tu código.'}</p></div>`}`}
  </div>`;
}
function fileHTML(m) {
  const f = m.file; if (!f || !f.url) return '';
  if (f.kind === 'image' || f.kind === 'gif') return `<img class="ch-img ${f.kind}" src="${esc(f.url)}" alt="" data-chzoom loading="lazy">`;
  if (f.kind === 'video') return `<video class="ch-video" src="${esc(f.url)}" controls preload="metadata"></video>`;
  if (f.kind === 'audio') {
    const w = Array.isArray(f.wave) && f.wave.length ? f.wave : Array.from({ length: 40 }, (_, i) => .3 + .5 * Math.abs(Math.sin(i * 1.7)));
    return `<div class="ch-voice" data-voice="${m.id}" data-src="${esc(f.url)}"><button class="ch-vplay" data-vplay>${ic.play}</button><div class="ch-wave">${w.map(v => `<i style="height:${Math.round(12 + v * 88)}%"></i>`).join('')}</div><span class="ch-vdur">${fmtDur(f.dur || 0)}</span></div>`;
  }
  return `<div class="ch-filecard"><span class="ch-fileic">${ic.file}</span><div><a href="${esc(f.url)}" target="_blank" rel="noreferrer">${esc(f.name || 'archivo')}</a><small>${fmtSize(f.size || 0)}</small></div><a class="ch-icon" href="${esc(f.url)}" target="_blank" rel="noreferrer" title="Descargar">${ic.down}</a></div>`;
}
function pollHTML(m) {
  const p = m.poll; if (!p || !Array.isArray(p.options)) return '';
  const votes = C.votes.get(m.id) || [], voters = new Set(votes.map(v => v.user_id)).size;
  const ended = p.ends && new Date(p.ends) < Date.now();
  return `<div class="ch-poll"><b class="ch-poll-q">${emoText(esc(p.q))}</b><small>${p.multi ? 'Podés elegir varias' : 'Elegí una'}</small>
    ${p.options.map((o, i) => { const n = votes.filter(v => v.option === i).length, mine = votes.some(v => v.option === i && v.user_id === C.me.id), pct = voters ? Math.round(n / voters * 100) : 0;
      return `<button class="ch-poll-o ${mine ? 'mine' : ''}" data-vote="${m.id}" data-o="${i}" ${ended ? 'disabled' : ''}><i style="width:${pct}%"></i><span class="ch-poll-c">${mine ? '✓' : ''}</span><span>${emoText(esc(o))}</span><em>${voters ? pct + '%' : ''}</em></button>`; }).join('')}
    <small class="ch-poll-f">${voters} ${voters === 1 ? 'voto' : 'votos'} · ${ended ? 'Terminó' : p.ends ? 'Termina en ' + untilText(p.ends) : 'Sin fecha de cierre'}</small></div>`;
}
function inviteHTML(m) {
  const info = C.invites.get(m.invite);
  if (!info) { fetchInvite(m.invite); return `<div class="ch-inv loading"><span class="ch-inv-ic"></span><div><small>Invitación a un servidor</small><b>Cargando…</b></div></div>`; }
  if (info === 'none') return `<div class="ch-inv off"><span class="ch-inv-ic">${ic.ban}</span><div><small>Invitación</small><b>Esta invitación ya no existe</b></div></div>`;
  const ok = info.valid && !info.joined;
  return `<div class="ch-inv" style="--h:${hue(info.server)}">${info.banner ? `<div class="ch-inv-bn" style="background-image:url('${esc(info.banner)}')"></div>` : '<div class="ch-inv-bn"></div>'}
    <div class="ch-inv-b"><span class="ch-inv-ic">${info.icon ? `<img src="${esc(info.icon)}" alt="">` : `<b>${esc(initials(info.name))}</b>`}</span><div><small>${m.author === C.me.id ? 'Mandaste una invitación' : 'Te invitaron a un servidor'}</small><b>${esc(info.name)}</b><span><i class="dotg"></i>${info.members} ${info.members === 1 ? 'miembro' : 'miembros'}${info.expires_at && info.valid ? ` · vence en ${untilText(info.expires_at)}` : ''}</span></div>
    <button class="btn ${ok ? 'btn-primary' : 'btn-plain'} sm" ${ok ? `data-chjoininv="${esc(info.code)}"` : info.joined ? `data-chsrv="${info.server}"` : 'disabled'}>${info.joined ? 'Ir al servidor' : info.valid ? 'Unirme' : 'Venció'}</button></div></div>`;
}
const invFetching = new Set();
async function fetchInvite(code) {
  if (invFetching.has(code)) return; invFetching.add(code);
  const { data } = await sb.rpc('invite_info', { p_code: code });
  C.invites.set(code, data || 'none'); invFetching.delete(code); renderMsgs();
}
const callDur = ms => { const m = Math.round(ms / 60000); if (m < 1) return 'unos segundos'; if (m < 60) return m === 1 ? 'un minuto' : m + ' minutos'; const h = Math.floor(m / 60), r = m % 60; return (h === 1 ? 'una hora' : h + ' horas') + (r ? ` y ${r} minuto${r > 1 ? 's' : ''}` : ''); };
const callLive = m => m.call && !m.call.ended && Date.now() - new Date(m.call.started || m.created_at) < 12 * 3600e3;
function sysHTML(m) {
  const a = prof(m.author) || { name: '…' };
  const who = `<b class="ch-author" data-chuser="${m.author}" ${nameColor(m.author)}>${nameHTML(a)}</b>`;
  const names = ids => (ids || []).map(id => `<b>${esc((prof(id) || {}).name || 'alguien')}</b>`).join(', ');
  let icon = ic.users, txt = '', cls = '';
  if (m.call) {
    const c = m.call, mine = m.author === C.me.id; icon = vIc.phone;
    if (callLive(m)) { cls = 'live'; txt = `${who} inició una llamada.${V.key === 'vd:' + m.dm_id ? ' <span class="ch-sys-in">Estás adentro</span>' : ` <button class="ch-sys-btn" data-chcall="${m.dm_id}">Unirse</button>`}`; }
    else if (!c.answered) { cls = 'miss'; txt = mine ? 'Llamaste, pero nadie atendió.' : `Te perdiste una llamada de ${who}.`; }
    else txt = `${who} inició una llamada que duró ${callDur(new Date(c.ended) - new Date(c.started || m.created_at))}.`;
  } else {
    const x = m.sys || {};
    if (x.kind === 'create') txt = `${who} creó el grupo.`;
    else if (x.kind === 'add') { icon = ic.addu; cls = 'in'; txt = `${who} sumó a ${names(x.users)} al grupo.`; }
    else if (x.kind === 'leave') { icon = ic.out; cls = 'out'; txt = `${who} se fue del grupo.`; }
    else if (x.kind === 'kick') { icon = ic.out; cls = 'out'; txt = `${who} sacó a ${names(x.users)} del grupo.`; }
    else if (x.kind === 'rename') { icon = ic.edit; txt = x.name ? `${who} le puso de nombre al grupo <b>${esc(x.name)}</b>.` : `${who} le sacó el nombre al grupo.`; }
    else txt = `${who} cambió algo del grupo.`;
  }
  return `<div class="ch-msg sys ${cls}" data-mid="${m.id}"><i class="ch-sys-i">${icon}</i><div class="ch-sys-t">${txt}<time>${timeOf(m.created_at)}</time></div></div>`;
}
const canPin = () => C.v3 && C.room && (C.room.type === 'dm' || can(P.MSGS));
function msgHTML(m, prev) {
  if (m.call || m.sys) return sysHTML(m);
  const a = prof(m.author) || { id: m.author, name: '…' };
  const group = prev && !prev.call && !prev.sys && prev.author === m.author && new Date(m.created_at) - new Date(prev.created_at) < 5 * 60e3 && !m.reply_to;
  const reps = C.reacts.get(m.id) || [], byEmoji = {};
  reps.forEach(r => (byEmoji[r.emoji] = byEmoji[r.emoji] || []).push(r.user_id));
  const rep = m.reply_to && C.msgs.find(x => x.id === m.reply_to), ra = rep && prof(rep.author);
  const mine = m.author === C.me.id;
  const canDel = mine || (C.room.type === 'channel' && can(P.MSGS));
  const role = C.view.type === 'server' ? rolesOf(a.id)[0] : null;
  return `<div class="ch-msg ${group ? 'grouped' : ''} ${mentionsMe(m.body) && !mine ? 'mentioned' : ''} ${m.pinned_at ? 'pinned' : ''}" data-mid="${m.id}">
    ${m.reply_to ? `<div class="ch-reply-ref" data-chjump="${m.reply_to}">${ic.reply}${rep ? `${avatar(ra, 'xxs')}<b ${nameColor(rep.author)}>${esc(ra ? ra.name : '')}</b><span>${esc((rep.body || (rep.file ? '📎 Archivo' : '📷 Imagen')).slice(0, 90))}</span>` : '<span>Mensaje anterior</span>'}</div>` : ''}
    ${group ? `<span class="ch-time-s" title="${esc(new Date(m.created_at).toLocaleString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}">${new Date(m.created_at).toLocaleTimeString('es-AR', { hour: 'numeric', minute: '2-digit', hour12: false })}</span>` : avatar(a, 'msg')}
    <div class="ch-msg-b">
      ${group ? '' : `<div class="ch-msg-h"><b class="ch-author" ${nameColor(a.id, hue(a.id))} data-chuser="${a.id}">${nameHTML(a)}</b>${badgeHTML(a)}${role ? `<span class="ch-rtag" style="--rc:${esc(role.color || '#888')}">${esc(role.name)}</span>` : ''}${a.game ? `<span class="ch-game">${ic.pad}${esc(a.game)}</span>` : ''}<time>${timeOf(m.created_at)}</time>${m.pinned_at ? `<i class="ch-pinned" title="Mensaje fijado">${ic.pin}</i>` : ''}</div>`}
      ${m.fwd ? `<div class="ch-fwd">${ic.fwd}<span>Reenviado${m.fwd.name ? ` · de <b>${esc(m.fwd.name)}</b>` : ''}</span></div>` : ''}
      ${m.gamecard ? gameCardHTML(m) : ''}
      ${m.body ? `<div class="ch-text ${onlyEmoji(m.body) ? 'jumbo' : ''} ${m.fwd ? 'fwded' : ''}">${fmtBody(m.body)}${m.edited_at ? '<small class="ch-edited">(editado)</small>' : ''}</div>` : ''}
      ${m.image ? `<img class="ch-img" src="${esc(m.image)}" alt="" data-chzoom loading="lazy">` : ''}
      ${fileHTML(m)}${pollHTML(m)}${m.invite ? inviteHTML(m) : ''}
      ${Object.keys(byEmoji).length ? `<div class="ch-reacts">${Object.entries(byEmoji).map(([e, us]) => `<button class="ch-react ${us.includes(C.me.id) ? 'mine' : ''}" data-chreact="${m.id}" data-e="${esc(e)}" title="${esc(us.map(u => (prof(u) || {}).name || '').join(', '))}">${emoImg(e)}<b>${us.length}</b></button>`).join('')}<button class="ch-react add" data-chpick="${m.id}">${ic.smile}</button></div>` : ''}
      ${threadChip(m)}
    </div>
    <div class="ch-tools">${QUICK.slice(0, 3).map(e => `<button data-chreact="${m.id}" data-e="${e}">${emoImg(e)}</button>`).join('')}<button data-chpick="${m.id}" title="Más reacciones">${ic.smile}</button><button data-chreply="${m.id}" title="Responder">${ic.reply}</button>${C.v4 ? `<button data-chthread="${m.id}" title="Abrir un hilo">${ic.thread}</button>` : ''}${mine && m.body ? `<button data-chedit="${m.id}" title="Editar">${ic.edit}</button>` : ''}${canDel ? `<button class="danger" data-chdelete="${m.id}" title="Borrar (Shift para no preguntar)">${ic.trash}</button>` : ''}<button data-chmore="${m.id}" title="Más">${ic.dots}</button></div>
  </div>`;
}
function renderMsgs(toBottom) {
  const list = $('#chMsgs'); if (!list || !C.room) return;
  const near = list.scrollHeight - list.scrollTop - list.clientHeight < 160;
  const t = roomTitle();
  let html = C.noMore ? `<div class="ch-start"><span class="ch-start-i">${t.icon}</span><h2>${C.room.type === 'channel' ? 'Bienvenido a #' + esc(t.name) : esc(t.name)}</h2><p>${C.room.type === 'channel' ? 'Este es el principio del canal.' : 'Este es el principio de tu conversación con ' + esc(t.name) + '.'}</p></div>` : '';
  let lastDay = '', newDone = false;
  C.msgs.forEach((m, i) => {
    if (!newDone && m.id > (C.newFrom ?? Infinity) && m.author !== C.me.id) { html += '<div class="ch-new"><span>NUEVO</span></div>'; newDone = i + 1; }
    const day = new Date(m.created_at).toDateString();
    if (day !== lastDay) { html += `<div class="ch-day"><span>${new Date(m.created_at).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>`; lastDay = day; }
    html += msgHTML(m, i && newDone !== i + 1 && new Date(C.msgs[i - 1].created_at).toDateString() === day ? C.msgs[i - 1] : null);
  });
  if (!C.msgs.length && !C.noMore) html = '';
  const had = list.dataset.k === roomKey(); list.dataset.k = roomKey();
  const added = had ? patch(list, html) : (list.innerHTML = html, []);
  added.forEach(n => { if (n.classList && n.classList.contains('ch-msg') && +n.dataset.mid > (C.lastShown || 0)) n.classList.add('in'); });
  C.lastShown = C.msgs.length ? C.msgs[C.msgs.length - 1].id : 0;
  if (toBottom || near) list.scrollTop = list.scrollHeight;
  list.querySelectorAll('img.ch-img, video.ch-video').forEach(im => im.addEventListener(im.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', () => { if (toBottom || near) list.scrollTop = list.scrollHeight; }, { once: true }));
}
function renderTyping() {
  const el = $('#chTyping'); if (!el) return;
  const who = [...C.typing.entries()].filter(([, v]) => v.room === roomKey() && v.until > Date.now()).map(([id]) => (prof(id) || {}).name).filter(Boolean);
  el.innerHTML = who.length ? `<span class="ch-dots"><i></i><i></i><i></i></span><b>${esc(who.slice(0, 3).join(', '))}</b> ${who.length > 1 ? 'están' : 'está'} escribiendo…` : '';
}
/* ---------- Barra para escribir ---------- */
// El cuadro de texto se arma una sola vez por sala: así no pierde el foco ni lo que estabas escribiendo
function saveDraft() { const b = $('#chInput'); if (b && C.room) C.drafts[roomKey()] = b.value; }
function renderComposer() {
  const el = $('#chCompose'); if (!el || !C.room) return;
  const t = roomTitle();
  const chn = C.room.type === 'channel' && C.channels.find(c => c.id === C.room.id), ro = chn && !chanSend(chn);
  const canSend = (C.room.type === 'dm' || can(P.SEND)) && !ro;
  el.innerHTML = `<div id="chBars"></div><div id="chTray" class="ch-tray"></div>
    <div class="ch-box ${canSend ? '' : 'locked'}"><button class="ch-icon ch-plus" data-chplus title="Subir, encuestas y más" ${canSend ? '' : 'disabled'}>${ic.plus}</button>
      <textarea id="chInput" rows="1" maxlength="2000" ${canSend ? '' : 'disabled'} placeholder="${canSend ? (C.room.type === 'channel' ? 'Mensaje en #' + esc(t.name) : 'Mensaje para @' + esc(t.name)) : (ro ? 'Solo algunos rangos pueden escribir en este canal' : 'No tenés permiso para escribir en este canal')}"></textarea>
      <button class="ch-icon" data-chgif title="GIFs" ${canSend ? '' : 'disabled'}>${ic.gif}</button><button class="ch-icon" data-chemoji title="Emojis">${ic.smile}</button>
      <button class="ch-icon ch-rec" data-chrec title="Mandar un audio" ${canSend ? '' : 'disabled'}>${ic.mic}</button><button class="ch-send" data-chsend title="Mandar (Enter)">${ic.send}</button></div>
    <input type="file" id="chFile" multiple hidden>`;
  const box = $('#chInput'); box.value = C.drafts[roomKey()] || ''; autoGrow(box);
  box.addEventListener('input', () => { autoGrow(box); C.drafts[roomKey()] = box.value; if (box.value) sendTyping(); mentionAC(box); });
  box.addEventListener('click', () => mentionAC(box));
  box.addEventListener('keydown', e => {
    if (acKey(e)) return;
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    else if (e.key === 'Escape') { if (C.editing) { C.editing = null; box.value = C.drafts[roomKey()] = ''; updateBars(); } else if (C.reply) { C.reply = null; updateBars(); } else if (C.attach.length) { C.attach = []; renderTray(); } }
    else if (e.key === 'ArrowUp' && !box.value) { const m = [...C.msgs].reverse().find(x => x.author === C.me.id && x.body); if (m) { e.preventDefault(); startEdit(m); } }
  });
  box.addEventListener('paste', e => { const fs = [...(e.clipboardData && e.clipboardData.files || [])]; if (fs.length) { e.preventDefault(); addAttach(fs); } });
  $('#chFile').addEventListener('change', e => { addAttach([...e.target.files]); e.target.value = ''; });
  updateBars(); renderTray();
}
function updateBars() {
  const el = $('#chBars'); if (!el) return;
  const rep = C.reply && C.msgs.find(m => m.id === C.reply), ra = rep && prof(rep.author);
  el.innerHTML = `${rep ? `<div class="ch-replying">${ic.reply}Respondiendo a <b>${esc(ra ? ra.name : '')}</b><button class="ch-icon xs" data-chnoreply>${ic.x}</button></div>` : ''}
    ${C.editing ? `<div class="ch-replying">${ic.edit}Editando mensaje · Enter para guardar, Esc para cancelar<button class="ch-icon xs" data-chnoedit>${ic.x}</button></div>` : ''}`;
  const box = $('#chCompose .ch-box'); if (box) box.classList.toggle('flat', !!(rep || C.editing || C.attach.length));
}
function startEdit(m) { C.editing = m.id; C.reply = null; updateBars(); const b = $('#chInput'); b.value = m.body; autoGrow(b); b.focus(); }
const autoGrow = b => { b.style.height = 'auto'; b.style.height = Math.min(200, b.scrollHeight) + 'px'; };
// Adjuntos: quedan en una bandeja y se mandan con Enter
const kindOf = f => /^image\/gif$/.test(f.type) ? 'image' : /^image\//.test(f.type) ? 'image' : /^audio\//.test(f.type) ? 'audio' : /^video\//.test(f.type) ? 'video' : 'file';
function addAttach(files) {
  if (C.room.type === 'channel' && !can(P.FILES)) return say('No tenés permiso para mandar archivos acá', I.info);
  for (const f of files) {
    if (C.attach.length >= 5) { say('Podés mandar hasta 5 archivos juntos', I.info); break; }
    if (f.size > 25 * 1024 * 1024) { say(`"${f.name}" pesa más de 25 MB`, I.info); continue; }
    C.attach.push({ file: f, kind: kindOf(f), url: /^image\//.test(f.type) ? URL.createObjectURL(f) : null, spoiler: false });
  }
  renderTray(); const b = $('#chInput'); if (b) b.focus();
}
function renderTray() {
  const el = $('#chTray'); if (!el) return;
  el.innerHTML = C.attach.map((a, i) => `<div class="ch-att">${a.url ? `<img src="${a.url}" alt="">` : `<span class="ch-att-ic">${a.kind === 'audio' ? ic.mic : ic.file}</span>`}<small>${esc(a.file.name || 'archivo')}</small><button class="ch-icon xs" data-unattach="${i}" title="Sacar">${ic.trash}</button></div>`).join('');
  el.classList.toggle('on', !!C.attach.length); updateBars();
}
function renderMembers() {
  const el = $('#chMembers'); if (!el) return;
  if (C.thread) return renderThread();
  if (el.querySelector('.ch-th')) el.innerHTML = '';
  let ids = [];
  if (C.view.type === 'server') ids = C.members.map(m => m.user_id);
  else if (C.room && C.room.type === 'dm') { const d = curDm(); if (!isGroup(d)) return renderDmSide(el, d && prof(d.other)); ids = dmUsers(d); }
  else ids = C.friends.filter(f => f.accepted).map(f => f.other);
  const s = curServer(), g = C.view.type === 'home' && isGroup(curDm()) ? curDm() : null;
  const isOn = id => C.online.has(id) && (prof(id) || {}).status !== 'invisible';
  const on = ids.filter(isOn), off = ids.filter(id => !isOn(id));
  const playing = ids.map(prof).filter(p => p && p.game && isOn(p.id));
  const row = id => { const p = prof(id); if (!p) return ''; return `<button class="ch-mem ${isOn(id) ? '' : 'away'}" data-chuser="${id}">${avatar(p, 'sm')}<span><b ${nameColor(id)}>${nameHTML(p)}${(s && s.owner === id) || (g && g.owner === id) ? `<i class="ch-crown" title="${g ? 'Creó el grupo' : 'Dueño del servidor'}">👑</i>` : ''}</b>${activity(p) ? `<small>${activity(p)}</small>` : ''}</span>${g && g.owner === C.me.id && id !== C.me.id ? `<i class="ch-mem-x" data-chgroupkick="${id}" title="Sacar del grupo">${ic.x}</i>` : ''}</button>`; };
  // Agrupados por el rango más alto que se muestra aparte (como en Discord)
  let groups = '';
  if (C.view.type === 'server') {
    const left = new Set(on);
    for (const r of C.roles.filter(r => r.hoist)) {
      const inR = [...left].filter(id => (rolesOf(id).find(x => x.hoist) || {}).id === r.id);
      if (!inR.length) continue; inR.forEach(id => left.delete(id));
      groups += `<div class="ch-label" style="color:${esc(r.color || '')}">${esc(r.name)} · ${inR.length}</div>${inR.map(row).join('')}`;
    }
    groups += left.size ? `<div class="ch-label">En línea · ${left.size}</div>${[...left].map(row).join('')}` : '';
  } else if (g) { groups = `<div class="ch-label">Miembros · ${ids.length}</div>${[...on, ...off].map(row).join('')}<button class="ch-grp-inv" data-chgroupadd>${ic.addu}Invitar amigos al grupo</button>`; off.length = 0; }
  else groups = `<div class="ch-label">En línea · ${on.length}</div>${on.map(row).join('')}`;
  patch(el, `${playing.length ? `<div class="ch-now"><div class="ch-label">Jugando ahora</div>${playing.slice(0, 3).map(p => `<div class="ch-now-c">${avatar(p, 'sm')}<div><b>${esc(p.name)}</b><span>${esc(p.game)}</span></div></div>`).join('')}</div>` : ''}
    ${groups}${off.length ? `<div class="ch-label">Desconectados · ${off.length}</div>${off.map(row).join('')}` : ''}`);
}
// En un privado, a la derecha va el perfil de la otra persona
function renderDmSide(el, p) {
  if (!p) { el.innerHTML = ''; return; }
  patch(el, `<div class="ch-dmside">${profileCardHTML(p, true)}</div>`);
  loadMutuals(p.id).then(() => { const x = el.querySelector('.ch-dmside'); if (x && C.room && C.room.type === 'dm') patch(x, profileCardHTML(p, true)); });
}

/* ---------- Mandar ---------- */
let sending = false;
async function send() {
  const box = $('#chInput'); if (!box || !C.room || sending) return;
  const body = box.value.trim();
  if (C.editing) {
    const id = C.editing; if (!body) return;
    const { error } = await sb.from('messages').update({ body, edited_at: new Date().toISOString() }).eq('id', id);
    if (error) return oops('No se pudo editar', error);
    const m = C.msgs.find(x => x.id === id); if (m) { m.body = body; m.edited_at = new Date().toISOString(); }
    C.editing = null; box.value = C.drafts[roomKey()] = ''; autoGrow(box); updateBars(); renderMsgs(); return box.focus();
  }
  if (!body && !C.attach.length) return;
  // Anti-spam de este lado: avisa antes de que la base lo frene
  const now = Date.now(); C.sentTimes = C.sentTimes.filter(t => now - t < 10e3);
  if (C.sentTimes.length >= 7) return say(SPAM_TXT, I.info);
  if (body.includes('@todos') && C.room.type === 'channel' && !can(P.EVERYONE)) return say('No tenés permiso para mencionar a todos', I.info);
  const ch = C.room.type === 'channel' && C.channels.find(c => c.id === C.room.id);
  if (ch && ch.slowmode && !can(P.MSGS)) { const last = [...C.msgs].reverse().find(m => m.author === C.me.id); const wait = last ? ch.slowmode - (now - new Date(last.created_at)) / 1e3 : 0; if (wait > 0) return say(`Modo lento: esperá ${Math.ceil(wait)} s`, I.info); }
  const base = { [C.room.type === 'channel' ? 'channel_id' : 'dm_id']: C.room.id, author: C.me.id };
  const atts = C.attach.splice(0), reply = C.reply;
  C.reply = null; box.value = C.drafts[roomKey()] = ''; autoGrow(box); updateBars(); renderTray(); box.focus();
  sending = true;
  try {
    let first = true;
    for (const a of atts) {
      const up = await uploadFile(a.file, a.kind, a.extra);
      if (!up) continue;
      const row = { ...base, body: first && atts.length === 1 && body ? body : '', file: up, reply_to: first ? reply : null };
      const { data, error } = await sb.from('messages').insert(row).select().single();
      if (error) { oops('No se pudo mandar el archivo', error); continue; }
      insertMsg(data); first = false;
    }
    if (body && !(atts.length === 1 && !first)) {
      const { data, error } = await sb.from('messages').insert({ ...base, body, reply_to: first ? reply : null }).select().single();
      if (error) { oops('No se pudo mandar', error); if (!box.value) { box.value = body; C.drafts[roomKey()] = body; autoGrow(box); } }
      else insertMsg(data);
    }
    C.sentTimes.push(Date.now()); markRead();
  } finally { sending = false; }
}
async function uploadFile(file, kind, extra) {
  const safe = (file.name || 'archivo').replace(/[^\w.\-]+/g, '_').slice(-60);
  const path = `${C.me.id}/${Date.now()}-${safe}`;
  const bar = $('#chTray'); if (bar) { bar.classList.add('on'); bar.innerHTML = `<div class="ch-upl"><span class="ch-spin"></span>Subiendo ${esc(file.name || 'archivo')}…</div>`; }
  const up = await sb.storage.from('chat').upload(path, file, { contentType: file.type || 'application/octet-stream' });
  if (bar) { bar.classList.remove('on'); bar.innerHTML = ''; }
  if (up.error) { say(/size|exceed/i.test(up.error.message) ? 'Ese archivo es muy pesado (máximo 25 MB)' : /mime|type/i.test(up.error.message) ? 'Ese tipo de archivo no se puede mandar' : 'No se pudo subir: ' + up.error.message, I.info); return null; }
  return { url: sb.storage.from('chat').getPublicUrl(path).data.publicUrl, name: file.name || 'archivo', size: file.size, type: file.type, kind, ...(extra || {}) };
}
async function toggleReact(id, emoji) {
  if (C.room.type === 'channel' && !can(P.REACT)) return say('No tenés permiso para reaccionar acá', I.info);
  const mine = (C.reacts.get(id) || []).find(r => r.user_id === C.me.id && r.emoji === emoji);
  if (mine) await sb.from('reactions').delete().match({ message_id: id, user_id: C.me.id, emoji });
  else await sb.from('reactions').insert({ message_id: id, user_id: C.me.id, emoji });
  await loadReacts([id]); renderMsgs();
}
async function vote(id, opt) {
  const m = C.msgs.find(x => x.id === id); if (!m || !m.poll) return;
  const votes = C.votes.get(id) || [], mine = votes.filter(v => v.user_id === C.me.id);
  if (mine.some(v => v.option === opt)) await sb.from('votes').delete().match({ message_id: id, user_id: C.me.id, option: opt });
  else { if (!m.poll.multi && mine.length) await sb.from('votes').delete().match({ message_id: id, user_id: C.me.id }); const { error } = await sb.from('votes').insert({ message_id: id, user_id: C.me.id, option: opt }); if (error) oops('No se pudo votar', error); }
  await loadVotes([id]); renderMsgs();
}

/* ---------- Audios ---------- */
const REC = { mr: null, chunks: [], t0: 0, timer: null, wave: [], an: null, stream: null };
async function startRec() {
  if (REC.mr) return;
  if (C.room.type === 'channel' && !can(P.FILES)) return say('No tenés permiso para mandar audios acá', I.info);
  try { REC.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, deviceId: VP.input ? { ideal: VP.input } : undefined } }); }
  catch { return say('No pude usar el micrófono', I.info); }
  REC.chunks = []; REC.wave = []; REC.t0 = Date.now();
  REC.mr = new MediaRecorder(REC.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 48000 });
  REC.mr.ondataavailable = e => e.data.size && REC.chunks.push(e.data);
  REC.mr.start(250);
  try { const ctx = V.ctx = actx(); const an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(REC.stream).connect(an); REC.an = an; } catch {}
  const box = $('#chCompose .ch-box'); if (box) box.classList.add('recording');
  const bar = document.createElement('div'); bar.className = 'ch-recbar'; bar.id = 'chRecBar';
  bar.innerHTML = `<i class="ch-recdot"></i><span id="chRecT">0:00</span><div class="ch-recwave" id="chRecW"></div><button class="btn btn-plain sm" data-recstop="0">Cancelar</button><button class="btn btn-primary sm" data-recstop="1">${ic.send}Mandar</button>`;
  if (box) box.append(bar);
  const buf = new Uint8Array(128);
  REC.timer = setInterval(() => {
    const s = (Date.now() - REC.t0) / 1e3, t = $('#chRecT'); if (t) t.textContent = fmtDur(s);
    if (REC.an) { REC.an.getByteTimeDomainData(buf); let x = 0; for (const v of buf) x = Math.max(x, Math.abs(v - 128)); REC.wave.push(Math.min(1, x / 70)); const w = $('#chRecW'); if (w) w.innerHTML = REC.wave.slice(-48).map(v => `<i style="height:${Math.round(12 + v * 88)}%"></i>`).join(''); }
    if (s > 300) stopRec(true);
  }, 100);
}
async function stopRec(keep) {
  if (!REC.mr) return;
  clearInterval(REC.timer);
  const mr = REC.mr, dur = (Date.now() - REC.t0) / 1e3; REC.mr = null;
  await new Promise(r => { mr.onstop = r; mr.stop(); });
  REC.stream.getTracks().forEach(t => t.stop());
  const box = $('#chCompose .ch-box'); if (box) box.classList.remove('recording'); const bar = $('#chRecBar'); if (bar) bar.remove();
  if (!keep || dur < .6) return;
  const blob = new Blob(REC.chunks, { type: 'audio/webm' });
  const n = 40, w = REC.wave, wave = Array.from({ length: n }, (_, i) => { const sl = w.slice(Math.floor(i * w.length / n), Math.floor((i + 1) * w.length / n)); return sl.length ? +(Math.max(...sl)).toFixed(2) : .1; });
  const file = new File([blob], 'audio.webm', { type: 'audio/webm' });
  C.attach.push({ file, kind: 'audio', extra: { dur: Math.round(dur), wave } });
  send();
}
// Reproductor de audios
const AP = { el: null, id: null };
function playVoice(card) {
  const src = card.dataset.src;
  if (AP.id === card.dataset.voice && AP.el) { if (AP.el.paused) AP.el.play(); else AP.el.pause(); return; }
  if (AP.el) { AP.el.pause(); document.querySelectorAll('.ch-voice.playing').forEach(x => { x.classList.remove('playing'); x.querySelector('[data-vplay]').innerHTML = ic.play; }); }
  AP.el = new Audio(src); AP.id = card.dataset.voice;
  try { if (VP.output && AP.el.setSinkId) AP.el.setSinkId(VP.output); } catch {}
  const find = () => document.querySelector(`.ch-voice[data-voice="${AP.id}"]`);
  AP.el.ontimeupdate = () => { const c = find(); if (!c || !AP.el.duration || !isFinite(AP.el.duration)) return; const bars = c.querySelectorAll('.ch-wave i'), k = AP.el.currentTime / AP.el.duration; bars.forEach((b, i) => b.classList.toggle('on', i / bars.length <= k)); c.querySelector('.ch-vdur').textContent = fmtDur(AP.el.currentTime); };
  AP.el.onplay = () => { const c = find(); if (c) { c.classList.add('playing'); c.querySelector('[data-vplay]').innerHTML = ic.pause; } };
  AP.el.onpause = AP.el.onended = () => { const c = find(); if (c) { c.classList.remove('playing'); c.querySelector('[data-vplay]').innerHTML = ic.play; if (AP.el.ended) { c.querySelectorAll('.ch-wave i').forEach(b => b.classList.remove('on')); AP.id = null; } } };
  AP.el.play().catch(() => say('No se pudo reproducir el audio', I.info));
}

/* ---------- Encuestas y programados ---------- */
function pollDialog() {
  if (C.room.type === 'channel' && !can(P.POLLS)) return say('No tenés permiso para hacer encuestas acá', I.info);
  dialog('Crear encuesta', `<label class="ch-field"><span>Pregunta</span><input name="q" maxlength="200" placeholder="¿A qué jugamos esta noche?" autocomplete="off"></label>
    <div class="ch-field"><span>Opciones</span><div class="ch-popts" id="chPopts">${[0, 1].map(i => `<input name="o${i}" maxlength="80" placeholder="Opción ${i + 1}" autocomplete="off">`).join('')}</div><button type="button" class="btn btn-plain sm" data-addopt>${ic.plus}Agregar opción</button></div>
    <div class="ch-row2"><label class="ch-field"><span>Dura</span><select name="d"><option value="1">1 hora</option><option value="4">4 horas</option><option value="24" selected>1 día</option><option value="72">3 días</option><option value="168">1 semana</option><option value="0">Sin cierre</option></select></label>
    <label class="ch-check"><input type="checkbox" name="multi"><span>Se pueden elegir varias</span></label></div>`, 'Publicar', async f => {
    const q = f.q.value.trim(), opts = [...f.querySelectorAll('#chPopts input')].map(i => i.value.trim()).filter(Boolean);
    if (!q) { say('Escribí la pregunta', I.info); return false; }
    if (opts.length < 2) { say('Poné al menos 2 opciones', I.info); return false; }
    const h = Number(f.d.value);
    const poll = { q, options: opts.slice(0, 10), multi: f.multi.checked, ends: h ? new Date(Date.now() + h * 36e5).toISOString() : null };
    const { data, error } = await sb.from('messages').insert({ [C.room.type === 'channel' ? 'channel_id' : 'dm_id']: C.room.id, author: C.me.id, body: '', poll }).select().single();
    if (error) { oops('No se pudo crear la encuesta', error); return false; }
    C.votes.set(data.id, []); insertMsg(data);
  });
  $('#chDlg').addEventListener('click', e => { if (!e.target.closest('[data-addopt]')) return; const box = $('#chPopts'); const n = box.children.length; if (n >= 10) return say('Hasta 10 opciones', I.info); const i = document.createElement('input'); i.name = 'o' + n; i.maxLength = 80; i.placeholder = 'Opción ' + (n + 1); box.append(i); i.focus(); });
}
async function schedDialog() {
  const box = $('#chInput'); const text = box ? box.value.trim() : '';
  const { data: list } = await sb.from('scheduled').select('*').order('send_at');
  const here = (list || []).filter(s => (s.channel_id || s.dm_id) === C.room.id);
  const pad = n => String(n).padStart(2, '0'), d = new Date(Date.now() + 36e5);
  const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  dialog('Programar mensaje', `<p class="ch-dlg-p">Se manda solo a la hora que elijas, aunque tengas Nexo cerrado.</p>
    <label class="ch-field"><span>Mensaje</span><textarea name="b" maxlength="2000" rows="3" placeholder="Escribí el mensaje">${esc(text)}</textarea></label>
    <label class="ch-field"><span>Cuándo</span><input type="datetime-local" name="at" value="${local}"></label>
    ${here.length ? `<div class="ch-label">Ya programados acá · ${here.length}</div><div class="ch-sched">${here.map(s => `<div class="ch-sched-i"><span>${ic.clock}<b>${new Date(s.send_at).toLocaleString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</b></span><p>${esc(s.body)}</p><button type="button" class="ch-icon xs" data-unsched="${s.id}" title="Cancelar">${ic.trash}</button></div>`).join('')}</div>` : ''}`, 'Programar', async f => {
    const b = f.b.value.trim(), at = new Date(f.at.value);
    if (!b) { say('Escribí el mensaje', I.info); return false; }
    if (!(at > Date.now() + 30e3)) { say('Elegí una hora que todavía no pasó', I.info); return false; }
    const { error } = await sb.from('scheduled').insert({ author: C.me.id, [C.room.type === 'channel' ? 'channel_id' : 'dm_id']: C.room.id, body: b, send_at: at.toISOString() });
    if (error) { oops('No se pudo programar', error); return false; }
    if (box && box.value.trim() === b) { box.value = C.drafts[roomKey()] = ''; autoGrow(box); }
    say('Mensaje programado para el ' + at.toLocaleString('es-AR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }));
  });
  $('#chDlg').addEventListener('click', async e => { const b = e.target.closest('[data-unsched]'); if (!b) return; await sb.from('scheduled').delete().eq('id', Number(b.dataset.unsched)); b.closest('.ch-sched-i').remove(); say('Mensaje programado cancelado'); });
}

/* ---------- GIFs (GIPHY; hace falta una clave gratis de developers.giphy.com) ---------- */
// Clave de GIPHY de Nexo (las de GIPHY están pensadas para ir dentro de las apps). Cada uno puede poner la suya en Ajustes de voz y chat.
const GIPHY_KEY = 'esf3VT4OXt4mNXNaQlOl8UUMroebrEqC';
const gifKey = () => localStorage.getItem('nexo-giphy') || GIPHY_KEY;
async function gifPicker(at) {
  if (C.room.type === 'channel' && !can(P.FILES)) return say('No tenés permiso para mandar GIFs acá', I.info);
  if (!gifKey()) {
    return dialog('GIFs', `<p class="ch-dlg-p">Los GIFs vienen de GIPHY. Para activarlos hace falta una clave gratis: entrá a <b>developers.giphy.com</b>, creá una app tipo <b>API</b> y pegá acá la clave que te dan.</p>
      <label class="ch-field"><span>Clave de GIPHY</span><input name="k" maxlength="64" placeholder="Pegá la clave" autocomplete="off"></label>`, 'Guardar', f => { const k = f.k.value.trim(); if (!/^\w{20,64}$/.test(k)) { say('Esa clave no parece válida', I.info); return false; } localStorage.setItem('nexo-giphy', k); setTimeout(() => gifPicker(at), 50); });
  }
  const p = popup(`<div class="ch-gifs"><input class="ch-emo-q" placeholder="Buscar GIFs en GIPHY" autocomplete="off"><div class="ch-gif-grid"><div class="ch-loading"><i></i><i></i><i></i></div></div><small class="ch-gif-by">Con la tecnología de GIPHY</small></div>`, at);
  const q = p.querySelector('input'), grid = p.querySelector('.ch-gif-grid'); setTimeout(() => q.focus(), 30);
  let seq = 0;
  const load = async term => {
    const my = ++seq;
    const u = term ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(gifKey())}&q=${encodeURIComponent(term)}&limit=24&rating=pg-13&lang=es` : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(gifKey())}&limit=24&rating=pg-13`;
    try {
      const r = await fetch(u); if (r.status === 429) { grid.innerHTML = '<p class="ch-empty-s">GIPHY está saturado: se usaron muchas búsquedas esta hora. Probá en un rato.</p>'; return; }
      if (r.status === 401 || r.status === 403) { const own = !!localStorage.getItem('nexo-giphy'); localStorage.removeItem('nexo-giphy'); grid.innerHTML = own ? '<p class="ch-empty-s">Tu clave de GIPHY no anda. Volví a la de Nexo: tocá GIF de nuevo.</p>' : '<p class="ch-empty-s">Los GIFs no están andando ahora. Probá más tarde.</p>'; return; }
      const j = await r.json(); if (my !== seq) return;
      grid.innerHTML = (j.data || []).map(g => { const im = g.images.fixed_width; return `<button data-gif="${esc(g.images.original.url)}" data-w="${im.width}" data-h="${im.height}" title="${esc(g.title || '')}"><img src="${esc(im.webp || im.url)}" alt="" loading="lazy"></button>`; }).join('') || '<p class="ch-empty-s">No encontré GIFs</p>';
    } catch { grid.innerHTML = '<p class="ch-empty-s">No se pudo conectar con GIPHY</p>'; }
  };
  load('');
  let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => load(q.value.trim()), 350); });
  q.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });
  p.addEventListener('click', async e => {
    const b = e.target.closest('[data-gif]'); if (!b) return; closePop();
    const { data, error } = await sb.from('messages').insert({ [C.room.type === 'channel' ? 'channel_id' : 'dm_id']: C.room.id, author: C.me.id, body: '', file: { url: b.dataset.gif, kind: 'gif', name: 'GIF', size: 0, w: Number(b.dataset.w), h: Number(b.dataset.h) } }).select().single();
    if (error) return oops('No se pudo mandar el GIF', error); insertMsg(data);
  });
}

/* ---------- Ventanitas ---------- */
function popup(html, at, cls = '') {
  closePop();
  const p = document.createElement('div'); p.className = 'ch-pop ' + cls; p.id = 'chPop'; p.innerHTML = html; document.body.append(p);
  const r = at ? at.getBoundingClientRect() : { left: innerWidth / 2 - 160, top: innerHeight / 3, bottom: innerHeight / 3, right: innerWidth / 2, width: 0 };
  const w = p.offsetWidth, h = p.offsetHeight;
  if (cls.includes('at-side') && r.right + w + 12 < innerWidth) { p.style.left = (r.right + 12) + 'px'; p.style.top = Math.max(50, Math.min(innerHeight - h - 10, r.top - 40)) + 'px'; return p; }
  if (cls.includes('at-left')) { p.style.left = Math.max(10, r.left - w - 12) + 'px'; p.style.top = Math.max(50, Math.min(innerHeight - h - 10, r.top - 40)) + 'px'; return p; }
  p.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px';
  p.style.top = (r.top - h - 8 > 50 ? r.top - h - 8 : Math.min(innerHeight - h - 10, r.bottom + 8)) + 'px';
  return p;
}
const closePop = () => { const p = $('#chPop'); if (p) p.remove(); };
function dialog(title, body, okText, onOk, cls = '') {
  closePop(); const old = $('#chDlg'); if (old) old.remove();
  const bg = document.createElement('div'); bg.className = 'ch-dlg-bg'; bg.id = 'chDlg';
  bg.innerHTML = `<form class="ch-dlg ${cls}"><h3>${title}</h3>${body}<div class="ch-dlg-a"><button type="button" class="btn btn-plain" data-chclose>Cancelar</button>${okText ? `<button class="btn btn-primary">${okText}</button>` : ''}</div></form>`;
  document.body.append(bg);
  const f = bg.querySelector('form'); const first = f.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=color]),textarea'); if (first) setTimeout(() => first.focus(), 50);
  let busy = false;
  f.addEventListener('submit', async e => { e.preventDefault(); if (busy) return; busy = true; const ok = f.querySelector('.btn-primary'); if (ok) ok.disabled = true; try { const r = await onOk(f); if (r !== false) bg.remove(); } finally { busy = false; if (ok) ok.disabled = false; } });
  bg.addEventListener('mousedown', e => { bg._down = e.target === bg; });
  bg.addEventListener('click', e => { if ((e.target === bg && bg._down) || e.target.closest('[data-chclose]')) bg.remove(); });
  return bg;
}
/* ---------- Invitar a jugar y jugar también ---------- */
const steamOf = id => { const m = /^steam-(\d+)$/.exec(id || ''); return m ? m[1] : null; };
const ownGame = (gid, name) => (st.games || []).find(g => (gid && g.id === gid) || (name && g.name && g.name.toLowerCase() === String(name).toLowerCase()));
function joinGameBtn(p, o) {
  const mine = ownGame(o.gid, p.game), sid = steamOf(o.gid);
  if (mine) return `<button class="btn btn-primary sm pf-join" data-chplay="${esc(mine.id)}">${ic.pad}Jugar también</button>`;
  if (sid) return `<a class="btn btn-plain sm pf-join" href="https://store.steampowered.com/app/${sid}" target="_blank" rel="noreferrer">Ver en Steam</a>`;
  return '';
}
function gameCardHTML(m) {
  const g = m.gamecard || {}, mine = ownGame(g.id, g.name), sid = steamOf(g.id), me = m.author === C.me.id;
  return `<div class="ch-gcard">${g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy">` : `<i>${ic.pad}</i>`}<div class="ch-gcard-b"><small>${me ? 'Invitaste a jugar' : 'Te invitan a jugar'}</small><b>${esc(g.name || 'Un juego')}</b>
    ${g.note ? `<span>${esc(g.note)}</span>` : ''}
    <div class="ch-gcard-a">${mine ? `<button class="btn btn-primary sm" data-chplay="${esc(mine.id)}">${ic.pad}${me ? 'Abrir' : 'Jugar'}</button>` : sid ? `<a class="btn btn-plain sm" href="https://store.steampowered.com/app/${sid}" target="_blank" rel="noreferrer">No lo tenés · Ver en Steam</a>` : '<span class="ch-gcard-no">No lo tenés instalado</span>'}</div></div></div>`;
}
function inviteGameDialog() {
  if (!C.v4) return say('Falta correr chat4.sql en Supabase para invitar a jugar', I.info);
  const games = (st.games || []).filter(g => g.name).sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
  if (!games.length) return say('No encontré juegos en tu biblioteca', I.info);
  const now = C.gameInfo && games.find(g => g.id === C.gameInfo.id);
  dialog('Invitar a jugar', `<p class="ch-dlg-p">Elegí a qué jugar. Les llega una tarjeta con un botón para abrir el juego.</p>
    <label class="ch-find">${ic.search}<input id="chGfind" placeholder="Buscar en tu biblioteca" autocomplete="off"></label>
    <div class="ch-gpick games">${games.slice(0, 200).map(g => `<label class="ch-gp" data-n="${esc(g.name.toLowerCase())}"><input type="radio" name="g" value="${esc(g.id)}" ${now && now.id === g.id ? 'checked' : ''}>${g.cover ? `<img class="ch-gp-cover" src="${esc(g.cover)}" alt="" loading="lazy">` : `<span class="ch-gp-cover">${ic.pad}</span>`}<span><b>${esc(g.name)}</b><small>${now && now.id === g.id ? 'Lo estás jugando ahora' : g.lastPlayed ? 'Jugado ' + agoTxt(g.lastPlayed) : ''}</small></span><i class="ch-gcheck round"></i></label>`).join('')}</div>
    <label class="ch-field"><span>Un mensaje (opcional)</span><input name="note" maxlength="120" placeholder="¿Unas partidas?" autocomplete="off"></label>`, 'Invitar', async f => {
    const id = f.g && f.g.value; const g = games.find(x => x.id === id); if (!g) { say('Elegí un juego', I.info); return false; }
    const card = { id: g.id, name: g.name, cover: /^https:/.test(g.cover || '') ? g.cover : null, note: f.note.value.trim() || null };
    const row = { [C.room.type === 'channel' ? 'channel_id' : 'dm_id']: C.room.id, author: C.me.id, body: '', gamecard: card };
    const { data, error } = await sb.from('messages').insert(row).select().single();
    if (error) { oops('No se pudo invitar', error); return false; }
    insertMsg(data);
  }, 'grp');
  $('#chGfind').oninput = e => { const q = e.target.value.trim().toLowerCase(); $('#chDlg').querySelectorAll('.ch-gp').forEach(l => l.hidden = q && !l.dataset.n.includes(q)); };
  $('#chGfind').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
}

/* ---------- Hilos ---------- */
const agoTxt = t => { const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
function threadChip(m) {
  const c = C.tcount.get(m.id); if (!c || !c.n) return '';
  return `<button class="ch-tchip" data-chthread="${m.id}">${ic.thread}<b>${c.n} ${c.n === 1 ? 'respuesta' : 'respuestas'}</b>${c.last ? `<span>Última ${agoTxt(c.last)}</span>` : ''}<em>Ver hilo ›</em></button>`;
}
async function openThread(id) {
  if (!C.v4) return say('Falta correr chat4.sql en Supabase para usar hilos', I.info);
  id = Number(id);
  let parent = C.msgs.find(x => x.id === id);
  if (!parent) { const r = await sb.from('messages').select('*').eq('id', id).maybeSingle(); parent = r.data; }
  if (!parent) return say('Ese mensaje ya no está', I.info);
  if (parent.thread_of) return openThread(parent.thread_of);
  C.thread = { id, parent, msgs: [], ready: false, key: roomKey() };
  const app = document.querySelector('.ch-app'); if (app) app.classList.add('has-thread');
  renderThread();
  const { data } = await sb.from('messages').select('*').eq('thread_of', id).order('id').limit(300);
  if (!C.thread || C.thread.id !== id) return;
  C.thread.msgs = data || []; C.thread.ready = true;
  await loadProfiles([parent.author, ...C.thread.msgs.map(m => m.author)]);
  renderThread(true);
  const i = $('#chThInput'); if (i) i.focus();
}
function closeThread() {
  if (!C.thread) return; C.thread = null;
  const app = document.querySelector('.ch-app'); if (app) app.classList.remove('has-thread');
  const el = $('#chMembers'); if (el) el.innerHTML = '';
  renderMembers();
}
function tMsgHTML(m, prev, isParent) {
  const a = prof(m.author) || { id: m.author, name: '…' };
  const grouped = !isParent && prev && prev.author === m.author && new Date(m.created_at) - new Date(prev.created_at) < 5 * 60e3;
  const canDel = !isParent && (m.author === C.me.id || (m.channel_id && can(P.MSGS)));
  return `<div class="ch-tmsg ${grouped ? 'grouped' : ''} ${isParent ? 'parent' : ''}" data-tmid="${m.id}">${grouped ? '<span></span>' : avatar(a, 'msg')}<div class="ch-msg-b">
    ${grouped ? '' : `<div class="ch-msg-h"><b class="ch-author" data-chuser="${a.id}" ${nameColor(a.id)}>${nameHTML(a)}</b>${badgeHTML(a)}<time>${timeOf(m.created_at)}</time></div>`}
    ${m.body ? `<div class="ch-text">${fmtBody(m.body)}${m.edited_at ? '<small class="ch-edited">(editado)</small>' : ''}</div>` : ''}
    ${m.image ? `<img class="ch-img" src="${esc(m.image)}" alt="" data-chzoom loading="lazy">` : ''}${fileHTML(m)}
    </div>${canDel ? `<button class="ch-tdel" data-chtdel="${m.id}" title="Borrar">${ic.trash}</button>` : ''}</div>`;
}
function renderThread(toBottom) {
  const el = $('#chMembers'); if (!el || !C.thread) return;
  const t = C.thread;
  if (!el.querySelector('.ch-th')) {
    el.innerHTML = `<div class="ch-th"><div class="ch-th-h">${ic.thread}<div><b>Hilo</b><small id="chThSub"></small></div><button class="ch-icon" data-chthclose title="Cerrar el hilo (Esc)">${ic.x}</button></div>
      <div class="ch-th-l" id="chThList"></div>
      <form class="ch-th-in" id="chThForm"><textarea id="chThInput" rows="1" maxlength="4000" placeholder="Responder en el hilo"></textarea><button class="ch-icon" title="Mandar (Enter)">${ic.send}</button></form></div>`;
    const ta = $('#chThInput');
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendThread(); } if (e.key === 'Escape') closeThread(); });
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; });
    $('#chThForm').addEventListener('submit', e => { e.preventDefault(); sendThread(); });
  }
  const list = $('#chThList'), near = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
  const n = t.msgs.length;
  $('#chThSub').textContent = t.ready ? (n ? `${n} ${n === 1 ? 'respuesta' : 'respuestas'}` : 'Sin respuestas todavía') : 'Cargando…';
  list.innerHTML = tMsgHTML(t.parent, null, true) + `<div class="ch-th-sep"><span>${n ? `${n} ${n === 1 ? 'respuesta' : 'respuestas'}` : 'Empezá el hilo'}</span></div>`
    + (t.ready ? t.msgs.map((m, i) => tMsgHTML(m, t.msgs[i - 1])).join('') : '<div class="ch-loading"><i></i><i></i><i></i></div>');
  if (toBottom || near) list.scrollTop = list.scrollHeight;
}
let thSending = false;
async function sendThread() {
  const ta = $('#chThInput'), t = C.thread; if (!ta || !t || thSending) return;
  const body = ta.value.trim(); if (!body) return;
  if (C.room && C.room.type === 'channel' && !can(P.SEND)) return say('No tenés permiso para escribir acá', I.info);
  thSending = true; ta.value = ''; ta.style.height = 'auto';
  try {
    const p = t.parent;
    const { data, error } = await sb.from('messages').insert({ channel_id: p.channel_id, dm_id: p.dm_id, author: C.me.id, body, thread_of: t.id }).select().single();
    if (error) { oops('No se pudo mandar', error); if (!ta.value) ta.value = body; return; }
    addThreadMsg(data);
  } finally { thSending = false; ta.focus(); }
}
function addThreadMsg(m) {
  const c = C.tcount.get(m.thread_of) || { n: 0 };
  if (!(C.thread && C.thread.msgs.some(x => x.id === m.id))) { c.n++; c.last = m.created_at; C.tcount.set(m.thread_of, c); }
  if (C.thread && C.thread.id === m.thread_of && !C.thread.msgs.some(x => x.id === m.id)) { C.thread.msgs.push(m); C.thread.msgs.sort((a, b) => a.id - b.id); renderThread(m.author === C.me.id); }
  if (C.msgs.some(x => x.id === m.thread_of)) renderMsgs();
}
async function onThreadMessage(m, k) {
  await loadProfiles([m.author]);
  if (C.thread && C.thread.msgs.some(x => x.id === m.id)) return;
  if (roomKey() === k || (C.thread && C.thread.id === m.thread_of)) addThreadMsg(m);
  if (m.author === C.me.id) return;
  // Avisa si te mencionan o si responden a un mensaje tuyo
  let parentMine = false; const par = C.msgs.find(x => x.id === m.thread_of);
  if (par) parentMine = par.author === C.me.id; else { const r = await sb.from('messages').select('author').eq('id', m.thread_of).maybeSingle(); parentMine = !!(r.data && r.data.author === C.me.id); }
  const looking = st.tab === 'chat' && document.hasFocus() && C.thread && C.thread.id === m.thread_of;
  if ((parentMine || mentionsMe(m.body)) && !looking && !isMuted(k, true)) {
    ping(); const a = prof(m.author);
    try { const n = new Notification((a ? a.name : 'Nexo') + ' respondió en un hilo', { body: m.body || 'Archivo', silent: true }); n.onclick = () => { setTab('chat'); openRoom(m.dm_id ? { type: 'dm', id: m.dm_id } : { type: 'channel', id: m.channel_id }).then(() => openThread(m.thread_of)); }; } catch {}
  }
}
/* ---------- Reenviar ---------- */
async function forwardDialog(m) {
  let chans = [];
  if (C.servers.length) { const { data } = await sb.from('channels').select('*').in('server_id', C.servers.map(s => s.id)).order('position'); chans = (data || []).filter(c => (c.kind || 'text') === 'text'); }
  const here = roomKey();
  const items = [...C.dms.map(d => ({ k: 'dm:' + d.id, icon: dmIcon(d, 'sm'), name: dmName(d), sub: isGroup(d) ? 'Grupo' : 'Mensaje directo' })),
    ...chans.map(c => { const s = C.servers.find(x => x.id === c.server_id); return { k: 'ch:' + c.id, icon: `<span class="cv sm ch-fwd-hash">${ic.hash}</span>`, name: c.name, sub: s ? s.name : '' }; })].filter(i => i.k !== here);
  if (!items.length) return say('Todavía no tenés otro chat a donde mandarlo', I.info);
  const a = prof(m.author) || { name: '…' };
  const prev = ((m.body || '').replace(/\*\*|__|~~|\|\||`/g, '') || (m.file ? '📎 ' + (m.file.name || 'Archivo') : m.image ? '📷 Imagen' : m.poll ? '📊 ' + (m.poll.q || 'Encuesta') : m.gamecard ? '🎮 ' + m.gamecard.name : '')).slice(0, 200);
  dialog('Reenviar mensaje', `<p class="ch-dlg-p">Elegí hasta 3 chats. <span class="ch-gcount" id="chGcount"></span></p>
    <label class="ch-find">${ic.search}<input id="chGfind" placeholder="Buscar chats y canales" autocomplete="off"></label>
    <div class="ch-gpick">${items.map(i => `<label class="ch-gp" data-n="${esc((i.name + ' ' + i.sub).toLowerCase())}"><input type="checkbox" name="to" value="${i.k}">${i.icon}<span><b>${esc(i.name)}</b><small>${esc(i.sub)}</small></span><i class="ch-gcheck"></i></label>`).join('')}</div>
    <div class="ch-fwd-prev">${ic.fwd}<div><b>${esc(a.name)}</b><span>${esc(prev)}</span></div></div>
    <label class="ch-field"><span>Agregá un mensaje (opcional)</span><input name="c" maxlength="2000" autocomplete="off"></label>`, 'Reenviar', async f => {
    const to = [...f.querySelectorAll('input[name=to]:checked')].map(i => i.value);
    if (!to.length) { say('Elegí a dónde mandarlo', I.info); return false; }
    if (to.length > 3) { say('Como mucho a 3 chats por vez', I.info); return false; }
    const extra = f.c.value.trim(); let ok = 0;
    for (const k of to) {
      const base = { [k.startsWith('ch:') ? 'channel_id' : 'dm_id']: k.slice(3), author: C.me.id };
      if (extra) { const r = await sb.from('messages').insert({ ...base, body: extra }); if (r.error) { oops('No se pudo mandar', r.error); continue; } }
      const row = { ...base, body: m.body || (m.poll ? '📊 ' + (m.poll.q || 'Encuesta') : ''), image: m.image || null, file: m.file || null };
      if (C.v4) { row.fwd = { name: a.name, at: m.created_at }; if (m.gamecard) row.gamecard = m.gamecard; }
      else row.body = `↪ Reenviado de ${a.name}` + (row.body ? `\n${row.body}` : '');
      const r = await sb.from('messages').insert(row);
      if (r.error) oops('No se pudo reenviar', r.error); else ok++;
    }
    if (ok) say(ok === 1 ? 'Mensaje reenviado' : `Reenviado a ${ok} chats`);
  }, 'grp');
  const f = $('#chDlg form'), cnt = () => { const n = f.querySelectorAll('input[name=to]:checked').length; $('#chGcount').textContent = n ? `${n} de 3` : ''; f.querySelectorAll('input[name=to]:not(:checked)').forEach(i => { i.disabled = n >= 3; i.closest('.ch-gp').classList.toggle('off', n >= 3); }); };
  f.addEventListener('change', cnt); cnt();
  $('#chGfind').oninput = e => { const q = e.target.value.trim().toLowerCase(); f.querySelectorAll('.ch-gp').forEach(l => l.hidden = q && !l.dataset.n.includes(q)); };
  $('#chGfind').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
}
async function openMsgLink(v) {
  const [t, r, id] = v.split(':');
  if (t === 'dm' && !C.dms.some(d => d.id === r)) return say('No tenés acceso a ese chat', I.info);
  if (t === 'ch' && !(C.channels.some(c => c.id === r) || (C.chanServer && C.chanServer.has(r)))) return say('No estás en el servidor de ese mensaje', I.info);
  if (roomKey() !== t + ':' + r) await openRoom({ type: t === 'ch' ? 'channel' : 'dm', id: r });
  gotoMsg(id);
}

/* ---------- Grupos privados ---------- */
function groupDialog(d, pre = []) {
  if (!C.v3) return say('Falta correr chat3.sql en Supabase para usar grupos', I.info);
  const inG = new Set(d ? dmUsers(d) : [C.me.id]);
  const fr = C.friends.filter(f => f.accepted && !inG.has(f.other)).map(f => prof(f.other)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  const room = 10 - inG.size;
  if (!fr.length) return say(d ? 'Ya están todos tus amigos en este grupo' : 'Primero sumá amigos para armar un grupo', I.info);
  if (room < 1) return say('El grupo ya tiene 10 personas, que es el máximo', I.info);
  dialog(d ? 'Sumar al grupo' : 'Crear un grupo privado', `<p class="ch-dlg-p">${d ? 'Elegí a quién sumar a <b>' + esc(dmName(d)) + '</b>.' : 'Elegí amigos para hablar todos juntos. Pueden ser hasta 10 personas.'} <span class="ch-gcount" id="chGcount"></span></p>
    <label class="ch-find">${ic.search}<input id="chGfind" placeholder="Buscar amigos" autocomplete="off"></label>
    <div class="ch-gpick">${fr.map(p => `<label class="ch-gp" data-n="${esc(p.name.toLowerCase())}"><input type="checkbox" name="u" value="${p.id}" ${pre.includes(p.id) ? 'checked' : ''}>${avatar(p, 'sm')}<span><b>${esc(p.name)}</b><small>#${esc(p.tag || '')}</small></span><i class="ch-gcheck"></i></label>`).join('')}</div>
    ${d ? '' : `<label class="ch-field"><span>Nombre del grupo (si lo dejás vacío, se arma con los nombres)</span><input name="n" maxlength="60" autocomplete="off" placeholder="Ej: Los del Counter"></label>`}`,
  d ? 'Sumar' : 'Crear grupo', async f => {
    const ids = [...f.querySelectorAll('input[name=u]:checked')].map(i => i.value);
    if (!ids.length) { say('Elegí al menos a un amigo', I.info); return false; }
    if (ids.length > room) { say(`Entran ${room} más como mucho`, I.info); return false; }
    const r = d ? await sb.rpc('group_add', { p_dm: d.id, p_users: ids }) : await sb.rpc('create_group', { p_users: ids, p_name: f.n.value.trim() || null });
    if (r.error) { oops('No se pudo', r.error); return false; }
    await loadDms();
    if (d) { renderSide(); renderHeader(); renderMembers(); say('Listo, ya están en el grupo'); } else openRoom({ type: 'dm', id: r.data });
  }, 'grp');
  const f = $('#chDlg form'), cnt = () => { const n = f.querySelectorAll('input[name=u]:checked').length; $('#chGcount').textContent = n ? `${n} de ${room}` : ''; };
  f.addEventListener('change', cnt); cnt();
  $('#chGfind').oninput = e => { const q = e.target.value.trim().toLowerCase(); f.querySelectorAll('.ch-gp').forEach(l => l.hidden = q && !l.dataset.n.includes(q)); };
  $('#chGfind').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
}
function groupEditDialog(d) {
  const draft = { icon: d.icon || '' };
  const bg = dialog('Editar grupo', `<div class="ge">
      <button type="button" class="ge-pic" data-gepick title="Cambiar foto">${dmIcon({ ...d, icon: draft.icon }, 'lg')}<span class="ge-ov">${ic.img}Cambiar</span></button>
      <div class="ge-f"><div class="pe-btns"><button type="button" class="btn btn-plain sm" data-gepick>${ic.img}Elegir foto</button><button type="button" class="btn btn-plain sm" data-geclear ${draft.icon ? '' : 'hidden'}>Quitar foto</button></div><small class="ge-hint">PNG, JPG, WEBP o GIF animado, hasta 8 MB. Todos en el grupo la ven.</small></div>
    </div>
    <label class="ch-field"><span>Nombre del grupo <small>vacío para que se arme con los nombres</small></span><input name="n" maxlength="60" autocomplete="off" value="${esc(d.name || '')}" placeholder="${esc(dmName({ ...d, name: '' }))}"></label>`, 'Guardar', async f => {
    const { error } = await sb.rpc('group_edit', { p_dm: d.id, p_name: f.n.value.trim(), p_icon: draft.icon || '' });
    if (error) { oops('No se pudo guardar', error); return false; }
    await loadDms(); renderSide(); renderHeader(); say('Grupo actualizado');
  });
  const paint = () => { const pic = bg.querySelector('.ge-pic'); pic.innerHTML = `${dmIcon({ ...d, icon: draft.icon }, 'lg')}<span class="ge-ov">${ic.img}Cambiar</span>`; bg.querySelector('[data-geclear]').hidden = !draft.icon; };
  bg.addEventListener('click', async e => {
    if (e.target.closest('[data-geclear]')) { draft.icon = ''; return paint(); }
    const b = e.target.closest('[data-gepick]'); if (!b) return;
    const file = await pickFile(); if (!file) return;
    if (file.size > 8 * 1024 * 1024) return say('Esa imagen pesa más de 8 MB', I.info);
    const pic = bg.querySelector('.ge-pic'); pic.classList.add('busy');
    try { draft.icon = file.type === 'image/gif' ? (await uploadFile(file, 'image')).url : await uploadBlob(await squareImage(file, 256), 'group'); paint(); }
    catch (err) { oops('No se pudo subir la foto', err); }
    pic.classList.remove('busy');
  });
}
function groupNameDialog(d) {
  dialog('Nombre del grupo', `<label class="ch-field"><span>Nombre (vacío para que se arme con los nombres)</span><input name="n" maxlength="60" autocomplete="off" value="${esc(d.name || '')}"></label>`, 'Guardar', async f => {
    const { error } = await sb.rpc('group_edit', { p_dm: d.id, p_name: f.n.value.trim(), p_icon: d.icon || '' });
    if (error) { oops('No se pudo', error); return false; }
    await loadDms(); renderSide(); renderHeader();
  });
}
async function groupIcon(d) {
  const file = await pickFile(); if (!file) return;
  try { const url = await uploadBlob(await squareImage(file), 'group'); const { error } = await sb.rpc('group_edit', { p_dm: d.id, p_name: d.name || '', p_icon: url }); if (error) throw error; await loadDms(); renderSide(); renderHeader(); say('Ícono del grupo cambiado'); }
  catch (e) { oops('No se pudo cambiar el ícono', e); }
}
async function leaveGroup(d) {
  if (!await askConfirm('Salir del grupo', `¿Salir de <b>${esc(dmName(d))}</b>? Para volver, alguien del grupo te tiene que sumar de nuevo.`, 'Salir')) return;
  if (V.key === 'vd:' + d.id) await leaveVoice();
  const { error } = await sb.rpc('group_leave', { p_dm: d.id }); if (error) return oops('No se pudo salir', error);
  await loadDms(); C.room = null; render(); say('Saliste del grupo');
}
/* ---------- Fijados, búsqueda e ir a un mensaje ---------- */
const roomCol = () => C.room.type === 'channel' ? 'channel_id' : 'dm_id';
function hitHTML(m, q, pins) {
  const a = prof(m.author) || { name: '…' };
  let txt = esc((m.body || (m.file ? '📎 ' + (m.file.name || 'Archivo') : m.image ? '📷 Imagen' : m.poll ? '📊 ' + (m.poll.q || 'Encuesta') : '')).slice(0, 220));
  if (q) { const rx = new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); txt = txt.replace(rx, x => `<mark>${x}</mark>`); }
  return `<div class="ch-hit">${avatar(a, 'xs')}<div class="ch-hit-b"><div class="ch-hit-h"><b ${nameColor(m.author)}>${esc(a.name)}</b><time>${new Date(m.created_at).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time></div><p>${txt}</p></div>
    <div class="ch-hit-a"><button class="ch-sys-btn" data-chgoto="${m.id}">Ir</button>${pins && canPin() ? `<button class="ch-icon xs" data-chunpin="${m.id}" title="Desfijar">${ic.x}</button>` : ''}</div></div>`;
}
async function pinsPop(at) {
  const key = roomKey();
  const pop = popup(`<div class="ch-pins"><div class="ch-pins-h">${ic.pin}<b>Mensajes fijados</b></div><div class="ch-pins-l"><div class="ch-loading"><i></i><i></i><i></i></div></div></div>`, at, 'pins');
  const { data, error } = await sb.from('messages').select('*').eq(roomCol(), C.room.id).not('pinned_at', 'is', null).order('pinned_at', { ascending: false }).limit(50);
  if (key !== roomKey() || !pop.isConnected) return;
  await loadProfiles((data || []).map(m => m.author));
  pop.querySelector('.ch-pins-l').innerHTML = error ? '<p class="ch-pins-e">No se pudieron traer los fijados.</p>' : data.length ? data.map(m => hitHTML(m, '', true)).join('') : `<div class="ch-pins-e"><i>${ic.pin}</i><b>Todavía no hay mensajes fijados</b><span>Pasá el mouse por un mensaje y tocá el pin para dejarlo acá.</span></div>`;
}
async function searchMsgs(q, at) {
  q = q.trim(); C.searchQ = q; if (!q) return closePop();
  const key = roomKey(), safe = q.replace(/[%_\\]/g, x => '\\' + x);
  const pop = popup(`<div class="ch-pins"><div class="ch-pins-h">${ic.search}<b>Buscando “${esc(q)}”…</b></div><div class="ch-pins-l"><div class="ch-loading"><i></i><i></i><i></i></div></div></div>`, at, 'pins');
  const { data, error } = await sb.from('messages').select('*').eq(roomCol(), C.room.id).ilike('body', `%${safe}%`).order('id', { ascending: false }).limit(25);
  if (key !== roomKey() || !pop.isConnected) return;
  await loadProfiles((data || []).map(m => m.author));
  const n = (data || []).length;
  pop.querySelector('.ch-pins-h b').textContent = error ? 'No se pudo buscar' : !n ? 'Sin resultados' : n === 25 ? 'Los 25 más nuevos' : n === 1 ? '1 resultado' : n + ' resultados';
  pop.querySelector('.ch-pins-l').innerHTML = n ? data.map(m => hitHTML(m, q)).join('') : `<div class="ch-pins-e"><i>${ic.search}</i><b>No encontré “${esc(q)}”</b><span>Probá con otra palabra. Se busca en ${C.room.type === 'channel' ? 'este canal' : 'esta conversación'}.</span></div>`;
}
async function gotoMsg(id) {
  closePop(); id = Number(id);
  let el = document.querySelector(`.ch-msg[data-mid="${id}"]`);
  if (!el && C.room) {
    const key = roomKey(), col = roomCol();
    const [a, b] = await Promise.all([
      mainQ(sb.from('messages').select('*').eq(col, C.room.id).lt('id', id)).order('id', { ascending: false }).limit(20),
      mainQ(sb.from('messages').select('*').eq(col, C.room.id).gte('id', id)).order('id').limit(500)]);
    if (key !== roomKey()) return;
    C.msgs = [...(a.data || []).reverse(), ...(b.data || [])]; C.noMore = (a.data || []).length < 20;
    await loadProfiles(C.msgs.map(m => m.author));
    await Promise.all([loadReacts(C.msgs.map(m => m.id)), loadVotes(C.msgs.filter(m => m.poll).map(m => m.id))]);
    const list = $('#chMsgs'); if (list) list.scrollTop = 0;
    renderMsgs(); el = document.querySelector(`.ch-msg[data-mid="${id}"]`);
  }
  if (!el && C.v4) { const { data: tm } = await sb.from('messages').select('id, thread_of').eq('id', id).maybeSingle(); if (tm && tm.thread_of) { await openThread(tm.thread_of); const te = document.querySelector(`.ch-tmsg[data-tmid="${id}"]`); if (te) { te.scrollIntoView({ block: 'center' }); te.classList.add('flash'); setTimeout(() => te.classList.remove('flash'), 1600); } return; } }
  if (!el) return say('Ese mensaje ya no está', I.info);
  el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600);
}
async function pinMsg(id, on) {
  const { error } = await sb.rpc('pin_message', { p_id: id, p_on: on }); if (error) return oops('No se pudo', error);
  const m = C.msgs.find(x => x.id === id); if (m) { m.pinned_at = on ? new Date().toISOString() : null; renderMsgs(); }
  say(on ? 'Mensaje fijado' : 'Mensaje desfijado');
}
/* ---------- Elegir micrófono y salida al toque ---------- */
async function devMenu(kind, at) {
  let devs = []; try { devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === (kind === 'in' ? 'audioinput' : 'audiooutput') && d.deviceId !== 'communications'); } catch {}
  const cur = (kind === 'in' ? VP.input : VP.output) || 'default';
  const name = d => d.deviceId === 'default' ? 'El de Windows' : (d.label || 'Dispositivo sin nombre').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '');
  const sub = d => d.deviceId === 'default' ? (d.label || '').replace(/^(Predeterminado|Default)\s*-\s*/i, '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '') : '';
  popup(`<div class="ch-ctx dev"><div class="ch-ctx-h">${kind === 'in' ? 'Micrófono' : 'Parlantes o auriculares'}</div>
    ${devs.length ? devs.map(d => `<button class="${d.deviceId === cur ? 'on' : ''}" data-chsetdev="${kind}" data-id="${esc(d.deviceId === 'default' ? '' : d.deviceId)}"><span><b>${esc(name(d))}</b>${sub(d) ? `<small>${esc(sub(d))}</small>` : ''}</span><i class="ch-radio"></i></button>`).join('') : '<p class="ch-ctx-e">No encontré dispositivos</p>'}
    <div class="pf-sep"></div><button data-chsettings>${ic.gear}Ajustes de voz</button></div>`, at, 'dev');
}
function setDevice(kind, id) {
  closePop();
  if (kind === 'in') { VP.input = id; saveVP(); if (V.key) restartMic(); }
  else { VP.output = id; saveVP(); V.peers.forEach(p => { try { if (p.audio.setSinkId) p.audio.setSinkId(id || ''); } catch {} }); try { if (V.out && V.out.setSinkId) V.out.setSinkId(id || '').catch(() => {}); } catch {} try { if (AP.el && AP.el.setSinkId) AP.el.setSinkId(id || ''); } catch {} }
  say(kind === 'in' ? 'Micrófono cambiado' : 'Salida de audio cambiada');
}
function newServerDialog() {
  dialog('Tu servidor', `<p class="ch-dlg-p">Creá uno para tu grupo o entrá a uno con una invitación.</p>
    <div class="ch-dlg-tabs"><label><input type="radio" name="m" value="new" checked><span>Crear</span></label><label><input type="radio" name="m" value="join"><span>Unirme</span></label></div>
    <label class="ch-field"><span>Nombre del servidor o código de invitación</span><input name="v" maxlength="40" placeholder="Ej: Los del Counter" autocomplete="off"></label>`, 'Listo', async f => {
    const mode = f.m.value, v = f.v.value.trim(); if (!v) return false;
    const { data, error } = mode === 'new' ? await sb.rpc('create_server', { p_name: v }) : await sb.rpc('join_server', { p_invite: v.replace(/^.*\//, '') });
    if (error) { say(/inválida/.test(error.message) ? 'Esa invitación no existe' : /venció|todas las veces|baneado/.test(error.message) ? error.message[0].toUpperCase() + error.message.slice(1) : 'No se pudo: ' + error.message, I.info); return false; }
    await loadServers(); computeUnread(); await openView({ type: 'server', id: data });
    say(mode === 'new' ? 'Servidor creado' : 'Entraste al servidor');
  });
  const f = $('#chDlg form'); f.addEventListener('change', () => { f.v.placeholder = f.m.value === 'new' ? 'Ej: Los del Counter' : 'Código de la invitación'; });
}
// Invitar: elegís a quién y te llega por privado como una tarjeta
async function inviteDialog() {
  const s = curServer(); if (!s) return;
  if (!can(P.INVITE)) return say('No tenés permiso para invitar gente', I.info);
  const inServer = new Set(C.members.map(m => m.user_id));
  const fr = C.friends.filter(f => f.accepted && !inServer.has(f.other)).map(f => prof(f.other)).filter(Boolean);
  const bg = dialog(`Invitar amigos a ${esc(s.name)}`, `<input class="ch-search" placeholder="Buscar amigos" autocomplete="off" id="chInvQ">
    <div class="ch-invlist" id="chInvL">${fr.length ? fr.map(p => `<div class="ch-invrow" data-name="${esc(p.name.toLowerCase())}">${avatar(p, 'sm')}<b>${esc(p.name)}</b><small>#${esc(p.tag)}</small><button type="button" class="btn btn-plain sm" data-invsend="${p.id}">Invitar</button></div>`).join('') : '<p class="ch-empty-s">Todos tus amigos ya están en este servidor, o todavía no tenés amigos agregados.</p>'}</div>
    <div class="ch-row2"><label class="ch-field"><span>La invitación vence en</span><select name="exp"><option value="0.5">30 minutos</option><option value="1">1 hora</option><option value="24" selected>1 día</option><option value="168">7 días</option><option value="0">Nunca</option></select></label>
    <label class="ch-field"><span>Se puede usar</span><select name="uses"><option value="1">1 vez</option><option value="5">5 veces</option><option value="0" selected>Sin límite</option></select></label></div>
    <div class="ch-field"><span>O pasá este código</span><div class="ch-invcode"><code id="chInvCode">…</code><button type="button" class="btn btn-plain sm" data-invcopy>${ic.copy}Copiar</button></div></div>`, null, null, 'wide');
  const f = bg.querySelector('form'); let code = null;
  const make = async () => {
    const h = Number(f.exp.value), u = Number(f.uses.value);
    const { data, error } = await sb.from('invites').insert({ server_id: s.id, created_by: C.me.id, expires_at: h ? new Date(Date.now() + h * 36e5).toISOString() : null, max_uses: u || null }).select().single();
    if (error) { $('#chInvCode').textContent = sqlErr(error) ? 'Falta correr chat2.sql' : 'No se pudo crear'; return null; }
    code = data.code; $('#chInvCode').textContent = code; return code;
  };
  make();
  f.addEventListener('change', e => { if (e.target.name === 'exp' || e.target.name === 'uses') { code = null; make(); } });
  $('#chInvQ').addEventListener('input', e => { const v = e.target.value.toLowerCase(); bg.querySelectorAll('.ch-invrow').forEach(r => r.hidden = !r.dataset.name.includes(v)); });
  bg.addEventListener('click', async e => {
    if (e.target.closest('[data-invcopy]')) { if (code) { navigator.clipboard.writeText(code); say('Código copiado'); } return; }
    const b = e.target.closest('[data-invsend]'); if (!b || b.disabled) return;
    b.disabled = true; b.textContent = 'Mandando…';
    const c = code || await make(); if (!c) { b.disabled = false; b.textContent = 'Invitar'; return; }
    const { data: dm, error } = await sb.rpc('open_dm', { p_other: b.dataset.invsend });
    if (error) { b.disabled = false; b.textContent = 'Invitar'; return oops('No se pudo mandar', error); }
    const r = await sb.from('messages').insert({ dm_id: dm, author: C.me.id, body: '', invite: c });
    if (r.error) { b.disabled = false; b.textContent = 'Invitar'; return oops('No se pudo mandar', r.error); }
    b.textContent = 'Mandada'; b.classList.add('done'); if (!C.dms.some(d => d.id === dm)) loadDms();
  });
}
async function joinInvite(code, btn) {
  if (btn) { btn.disabled = true; btn.textContent = 'Entrando…'; }
  const { data, error } = await sb.rpc('join_server', { p_invite: code });
  if (error) { if (btn) { btn.disabled = false; btn.textContent = 'Unirme'; } return say(/venció|todas las veces|baneado/.test(error.message) ? error.message[0].toUpperCase() + error.message.slice(1) : 'Esa invitación ya no sirve', I.info); }
  await loadServers(); computeUnread(); C.invites.delete(code); await openView({ type: 'server', id: data }); say('Entraste al servidor');
}

/* ---------- Perfiles ---------- */
const MUT = new Map();
async function loadMutuals(id) {
  if (id === C.me.id || MUT.has(id)) return;
  const { data } = await sb.rpc('mutuals', { p_other: id });
  MUT.set(id, data || { friends: [], servers: [] });
  if (data && data.friends) await loadProfiles(data.friends);
}
const bannerStyle = p => { if (p.banner && /^https:/.test(p.banner)) return `background-image:url('${esc(p.banner)}')`; const d = decoOf(p), a = esc(p.accent || `hsl(${hue(p.id)} 55% 42%)`), b = d.t ? d.t[0] : d.c2; return b ? `background:linear-gradient(120deg, ${a}, ${b})` : `background:${a}`; };
function profileCardHTML(p, side) {
  const me = p.id === C.me.id, fr = C.friends.find(f => f.other === p.id), mut = MUT.get(p.id), o = liveOf(p.id);
  const roles = C.view.type === 'server' ? rolesOf(p.id) : [];
  const games = Array.isArray(p.games) ? p.games : [];
  const dc = decoOf(p);
  return `<div class="pf ${side ? 'side' : ''}${themeAttr(dc.t)}" style="--ac:${esc(p.accent || `hsl(${hue(p.id)} 55% 50%)`)}${dc.t ? `;--t1:${dc.t[0]};--t2:${dc.t[1]}` : ''}">
    ${dc.e ? `<div class="pf-fx fx-${dc.e}"></div>` : ''}<div class="pf-banner" style="${bannerStyle(p)}"></div>
    <div class="pf-av">${avatar(p, 'xl')}${p.custom_status ? `<div class="pf-bubble">${emoText(esc(p.custom_status))}</div>` : ''}</div>
    ${me ? '' : `<div class="pf-acts">${!fr ? `<button class="ch-icon round" data-chaddid="${esc(p.tag)}" title="Agregar amigo">${ic.addf}</button>` : !fr.accepted ? `<span class="pf-pend">Solicitud pendiente</span>` : ''}<button class="ch-icon round" data-pfmore="${p.id}" title="Más">${ic.dots}</button></div>`}
    <div class="pf-body">
      <h3>${nameHTML(p)}${badgeHTML(p)}</h3><div class="pf-tag">#${esc(p.tag)}${p.pronouns ? ` · ${esc(p.pronouns)}` : ''}</div>
      ${o.voice ? `<div class="pf-box live">${o.sharing ? vIc.screen : vIc.vol}<div><b>${o.sharing ? 'Compartiendo su pantalla' : 'En una llamada'}</b><small>${esc(o.voice !== 'dm' && C.servers.some(s => s.id === srvOfVoice(o.voice)) ? voiceKeyName(o.voice) : 'Llamada privada')}</small></div></div>`
        : p.game && C.online.has(p.id) ? `<div class="pf-box">${ic.pad}<div><small>Jugando</small><b>${esc(p.game)}</b></div>${me ? '' : joinGameBtn(p, o)}</div>` : ''}
      ${o.media ? `<div class="pf-box media">${o.media.kind === 'listen' ? ic.music : ic.tv}<div><small>${o.media.kind === 'listen' ? 'Escuchando' : 'Mirando'} en ${esc(o.media.app)}</small><b>${esc(o.media.title || o.media.app)}</b>${o.media.by ? `<span>${esc(o.media.by)}</span>` : ''}</div></div>` : ''}
      ${p.bio ? `<div class="pf-sec"><h4>Sobre mí</h4><p>${emoText(fmtBody(p.bio))}</p></div>` : ''}
      ${roles.length ? `<div class="pf-sec"><h4>Rangos</h4><div class="pf-roles">${roles.map(r => `<span style="--rc:${esc(r.color || '#888')}"><i></i>${esc(r.name)}</span>`).join('')}</div></div>` : ''}
      ${!me && mut ? `<div class="pf-sec mut">${mut.friends.length ? `<button class="pf-mut" data-pfmut="${p.id}"><span class="pf-stack">${mut.friends.slice(0, 3).map(id => avatar(prof(id), 'xxs')).join('')}</span>${mut.friends.length} ${mut.friends.length === 1 ? 'amigo' : 'amigos'} en común</button>` : ''}${mut.servers.length ? `<span class="pf-mut">${mut.servers.length} ${mut.servers.length === 1 ? 'servidor' : 'servidores'} en común</span>` : ''}</div>` : ''}
      ${games.length ? `<div class="pf-sec"><h4>Colección de juegos</h4><div class="pf-games">${games.slice(0, side ? 6 : 8).map(g => `<div class="pf-game" title="${esc(g.name)} · ${g.h} h">${g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy">` : `<b>${esc(initials(g.name))}</b>`}</div>`).join('')}</div></div>` : ''}
      <div class="pf-since">En Nexo desde ${new Date(p.created_at || Date.now()).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}</div>
      ${me ? `<button class="btn btn-plain pf-edit" data-chprofile>${ic.edit}Editar perfil</button>` : side ? '' : `<form class="pf-msg" data-pfsend="${p.id}"><input placeholder="Mandale un mensaje a @${esc(p.name)}" maxlength="2000" autocomplete="off"></form>`}
    </div></div>`;
}
async function userCard(id, at) {
  let p = prof(id); if (!p) { await loadProfiles([id]); p = prof(id); } if (!p) return;
  const side = at && at.closest && (at.closest('#chMembers') || at.closest('.ch-vlist')) ? 'at-left' : 'at-side';
  popup(profileCardHTML(p), at, 'chpf ' + side);
  if (id !== C.me.id && !MUT.has(id)) { await loadMutuals(id); const pop = $('#chPop'); if (pop && pop.querySelector('.pf')) { const keep = pop.style.cssText; pop.innerHTML = profileCardHTML(p); pop.style.cssText = keep; } }
}
// Tu perfil arriba de tu nombre, con el estado para cambiar ahí mismo
function mePop(at) {
  const p = C.me, o = liveOf(p.id);
  const dc = decoOf(p);
  const pop = popup(`<div class="pf me${themeAttr(dc.t)}" style="--ac:${esc(p.accent || `hsl(${hue(p.id)} 55% 50%)`)}${dc.t ? `;--t1:${dc.t[0]};--t2:${dc.t[1]}` : ''}">${dc.e ? `<div class="pf-fx fx-${dc.e}"></div>` : ''}<div class="pf-banner" style="${bannerStyle(p)}"></div>
    <div class="pf-av">${avatar(p, 'xl')}<button class="pf-bubble add" data-pfstatus>${p.custom_status ? emoText(esc(p.custom_status)) : `${ic.plus}¿Qué estás haciendo?`}</button></div>
    <div class="pf-body"><h3>${nameHTML(p)}${badgeHTML(p)}</h3><div class="pf-tag">#${esc(p.tag)}${p.pronouns ? ` · ${esc(p.pronouns)}` : ''}</div>
      ${V.key ? `<div class="pf-box live">${V.screen ? vIc.screen : vIc.vol}<div><b>${V.screen ? 'Compartiendo tu pantalla' : 'En una llamada'}</b><small>${esc(V.label)}</small></div><button class="btn btn-plain sm" data-pfcall>Abrir llamada</button></div>` : p.game ? `<div class="pf-box">${ic.pad}<div><small>Jugando</small><b>${esc(p.game)}</b></div></div>` : ''}
      <div class="pf-menu">
        <button data-chprofile>${ic.edit}Editar perfil</button>
        <div class="pf-sep"></div>
        <div class="pf-status">${Object.entries(STATUS).map(([k, [n, cls]]) => `<button data-setstatus="${k}" class="${(p.status || 'online') === k ? 'on' : ''}"><i class="cv-dot ${cls}"></i><span>${n}<small>${{ online: '', idle: '', dnd: 'No te suenan los mensajes', invisible: 'Te ven desconectado' }[k]}</small></span></button>`).join('')}</div>
        <div class="pf-sep"></div>
        <button data-chcopy="${esc(p.tag)}">${ic.copy}Copiar tu código de amigo</button>
      </div></div></div>`, at, 'chpf at-up');
  void o; return pop;
}
async function setStatus(s) {
  const { data } = await sb.from('profiles').update({ status: s }).eq('id', C.me.id).select().single();
  if (data) { C.me = data; C.profiles.set(data.id, data); }
  trackMe(); renderSoft(); closePop();
}
function customStatusDialog() {
  dialog('Tu estado', `<label class="ch-field"><span>¿Qué estás haciendo?</span><input name="s" maxlength="80" value="${esc(C.me.custom_status || '')}" placeholder="Ej: rankeando hasta las 3 🔥" autocomplete="off"></label>
    <label class="ch-field"><span>Borrarlo después de</span><select name="t"><option value="0">No borrarlo</option><option value="4">4 horas</option><option value="24">Hoy</option></select></label>`, 'Guardar', async f => {
    const s = f.s.value.trim() || null;
    const { data, error } = await sb.from('profiles').update({ custom_status: s }).eq('id', C.me.id).select().single();
    if (error) { oops('No se pudo guardar', error); return false; }
    C.me = data; C.profiles.set(data.id, data); renderSoft();
    const h = Number(f.t.value); if (s && h) localStorage.setItem('nexo-status-until', String(Date.now() + h * 36e5)); else localStorage.removeItem('nexo-status-until');
  });
}
setInterval(() => { const u = Number(localStorage.getItem('nexo-status-until') || 0); if (u && Date.now() > u && C.me && C.me.custom_status) { localStorage.removeItem('nexo-status-until'); sb.from('profiles').update({ custom_status: null }).eq('id', C.me.id).select().single().then(({ data }) => { if (data) { C.me = data; C.profiles.set(data.id, data); renderSoft(); } }); } }, 60e3);
async function squareImage(file, size = 256, w, h) {
  const bmp = await createImageBitmap(file); const W = w || size, H = h || size;
  const k = Math.max(W / bmp.width, H / bmp.height), sw = W / k, sh = H / k;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  c.getContext('2d').drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, W, H);
  return new Promise(r => c.toBlob(r, 'image/webp', .9));
}
// Foto para Discord: entra entera en un cuadrado, con la misma imagen difuminada de fondo
async function discordImage(file) {
  const bmp = await createImageBitmap(file), S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), draw = k => { const w = bmp.width * k, h = bmp.height * k; x.drawImage(bmp, (S - w) / 2, (S - h) / 2, w, h); };
  if (bmp.width !== bmp.height) { x.filter = 'blur(28px) brightness(.55)'; draw(Math.max(S / bmp.width, S / bmp.height) * 1.2); x.filter = 'none'; }
  draw(Math.min(S / bmp.width, S / bmp.height));
  return uploadBlob(await new Promise(r => c.toBlob(r, 'image/webp', .92)), 'discord');
}
async function uploadBlob(blob, name) {
  const path = `${C.me.id}/${name}-${Date.now()}.webp`;
  const up = await sb.storage.from('chat').upload(path, blob, { contentType: 'image/webp' });
  if (up.error) throw up.error;
  return sb.storage.from('chat').getPublicUrl(path).data.publicUrl;
}
const pickFile = (accept = 'image/png,image/jpeg,image/gif,image/webp') => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); });
const ACCENTS = ['#5865f2', '#e5484d', '#f76b15', '#f5d90a', '#46a758', '#12a594', '#0090ff', '#8e4ec6', '#d6409f', '#8d8d8d'];
function profileDialog() {
  closePop();
  const p = C.me; const draft = { avatar: p.avatar, banner: p.banner, accent: p.accent, deco: decoOf(p) };
  const bg = dialog('Editar perfil', `<div class="pe">
    <div class="pe-form">
      <div class="pe-tabs"><button type="button" class="on" data-petab="perfil">Perfil</button><button type="button" data-petab="deco">Decoración <i class="vs-new">Nuevo</i></button></div>
      <div class="pe-pane" data-pane="deco" hidden>
        <div class="ch-field"><span>Marco de la foto</span><div class="pe-frames" id="peFrames"></div></div>
        <div class="ch-field"><span>Efecto del nombre <small>se ve en el chat y en la lista de miembros</small></span><div class="pe-chips" id="peNames"></div></div>
        <div class="ch-field"><span>Segundo color <small>para el degradado, el marco y la portada sin imagen</small></span><div class="pe-colors">${ACCENTS.map(c => `<button type="button" style="--c:${c}" data-c2="${c}" class="${draft.deco.c2 === c ? 'on' : ''}"></button>`).join('')}<label class="pe-custom" title="Otro color"><input type="color" name="c2" value="${draft.deco.c2 || '#ffffff'}"></label><button type="button" class="pe-none ${draft.deco.c2 ? '' : 'on'}" data-c2="">Sin</button></div></div>
        <div class="ch-field"><span>Tema de la tarjeta</span><div class="pe-themes"><button type="button" class="pe-none ${draft.deco.t ? '' : 'on'}" data-theme="">Sin tema</button>${THEMES.map(([k, n, a, b], i) => `<button type="button" data-theme="${i}" class="pe-th ${draft.deco.t && draft.deco.t[0] === a && draft.deco.t[1] === b ? 'on' : ''}"><i class="pf themed th-${k}" style="--t1:${a};--t2:${b}"></i><small>${n}</small></button>`).join('')}</div></div>
        <div class="ch-field"><span>Efecto de la tarjeta</span><div class="pe-chips">${CARDFX.map(([k, n]) => `<button type="button" data-cardfx="${k}" class="${draft.deco.e === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        <div class="ch-field"><span>Insignia al lado del nombre</span><div class="pe-badges"><button type="button" class="pe-none ${draft.deco.b ? '' : 'on'}" data-badge="">Ninguna</button>${BADGES.map(b => `<button type="button" data-badge="${b}" class="${draft.deco.b === b ? 'on' : ''}">${b}</button>`).join('')}</div></div>
      </div>
      <div class="pe-pane" data-pane="perfil">
      <label class="ch-field"><span>Nombre</span><input name="n" maxlength="32" value="${esc(p.name)}" autocomplete="off"></label>
      <label class="ch-field"><span>Pronombres</span><input name="pr" maxlength="24" value="${esc(p.pronouns || '')}" placeholder="Opcional" autocomplete="off"></label>
      <div class="ch-field"><span>Foto de perfil</span><div class="pe-btns"><button type="button" class="btn btn-plain sm" data-pe="avatar">${ic.img}Elegir imagen</button><button type="button" class="btn btn-plain sm" data-peclear="avatar">Quitar</button></div></div>
      <div class="ch-field"><span>Portada</span><div class="pe-btns"><button type="button" class="btn btn-plain sm" data-pe="banner">${ic.img}Elegir imagen</button><button type="button" class="btn btn-plain sm" data-peclear="banner">Quitar</button></div></div>
      <div class="ch-field"><span>Color del perfil</span><div class="pe-colors">${ACCENTS.map(c => `<button type="button" style="--c:${c}" data-accent="${c}" class="${p.accent === c ? 'on' : ''}"></button>`).join('')}<label class="pe-custom" title="Otro color"><input type="color" name="ac" value="${esc(p.accent || '#5865f2')}"></label></div></div>
      <label class="ch-field"><span>Estado personalizado</span><input name="cs" maxlength="80" value="${esc(p.custom_status || '')}" placeholder="¿Qué estás haciendo?" autocomplete="off"></label>
      <label class="ch-field"><span>Sobre mí</span><textarea name="b" maxlength="190" rows="3" placeholder="Contá algo de vos">${esc(p.bio || '')}</textarea></label>
      <label class="ch-check"><input type="checkbox" name="g" ${localStorage.getItem('nexo-share-games') !== '0' ? 'checked' : ''}><span>Mostrar mis juegos más jugados en el perfil</span></label>
      </div>
    </div>
    <div class="pe-prev"><div class="ch-label">Vista previa</div><div id="pePrev"></div></div></div>`, 'Guardar', async f => {
    const name = f.n.value.trim(); if (name.length < 2) { say('El nombre tiene que tener al menos 2 letras', I.info); return false; }
    const upd = { name, pronouns: f.pr.value.trim() || null, bio: f.b.value.trim() || null, custom_status: f.cs.value.trim() || null, avatar: draft.avatar || null, banner: draft.banner || null, accent: draft.accent || null };
    const dk = Object.fromEntries(Object.entries(draft.deco).filter(([, v]) => v)); upd.deco = Object.keys(dk).length ? dk : null;
    let { data, error } = await sb.from('profiles').update(upd).eq('id', C.me.id).select().single();
    if (error && upd.deco !== undefined && /deco|permission denied/i.test(error.message || '')) { delete upd.deco; ({ data, error } = await sb.from('profiles').update(upd).eq('id', C.me.id).select().single()); if (!error) { say('Se guardó el perfil, pero para la decoración falta correr chat6.sql en Supabase', I.info); upd.noDeco = 1; } }
    if (error) { oops(sqlErr(error) ? 'Falta correr chat2.sql en Supabase' : 'No se pudo guardar', error); return false; }
    C.me = data; C.profiles.set(data.id, data);
    localStorage.setItem('nexo-share-games', f.g.checked ? '1' : '0'); shareGames();
    renderSoft(); if (C.room) renderMsgs(); if (!upd.noDeco) say('Perfil guardado');
  }, 'wide');
  const f = bg.querySelector('form');
  const prev = () => {
    const x = { ...C.me, name: f.n.value || C.me.name, pronouns: f.pr.value, bio: f.b.value, custom_status: f.cs.value, ...draft };
    $('#pePrev').innerHTML = profileCardHTML(x, true).replace(/data-ch\w+(="[^"]*")?/g, '');
    // Las muestras de marcos y nombres usan tus colores de ahora
    $('#peFrames').innerHTML = FRAMES.map(([k, n]) => `<button type="button" data-frame="${k}" class="${draft.deco.f === k ? 'on' : ''}" title="${n}">${avatar({ ...x, deco: { ...draft.deco, f: k } }, 'pex')}<small>${n}</small></button>`).join('');
    $('#peNames').innerHTML = NAMEFX.map(([k, n]) => `<button type="button" data-namefx="${k}" class="${draft.deco.n === k ? 'on' : ''}">${nameHTML({ ...x, deco: { ...draft.deco, n: k } }, n)}</button>`).join('');
  };
  prev(); f.addEventListener('input', e => {
    if (e.target.name === 'ac') { draft.accent = e.target.value; f.querySelectorAll('[data-accent]').forEach(b => b.classList.remove('on')); }
    if (e.target.name === 'c2') { draft.deco.c2 = e.target.value; f.querySelectorAll('[data-c2]').forEach(b => b.classList.remove('on')); }
    prev();
  });
  const mark = (attr, el) => f.querySelectorAll(`[data-${attr}]`).forEach(b => b.classList.toggle('on', b === el));
  bg.addEventListener('click', async e => {
    const tb = e.target.closest('[data-petab]');
    if (tb) { mark('petab', tb); f.querySelectorAll('.pe-pane').forEach(x => x.hidden = x.dataset.pane !== tb.dataset.petab); return; }
    for (const [attr, key] of [['frame', 'f'], ['namefx', 'n'], ['cardfx', 'e'], ['badge', 'b'], ['c2', 'c2']]) {
      const x = e.target.closest(`[data-${attr}]`); if (x) { draft.deco[key] = x.dataset[attr] || (key === 'c2' ? null : ''); mark(attr, x); return prev(); }
    }
    const th = e.target.closest('[data-theme]'); if (th) { draft.deco.t = th.dataset.theme === '' ? null : THEMES[Number(th.dataset.theme)].slice(2); mark('theme', th); return prev(); }
    const a = e.target.closest('[data-accent]'); if (a) { draft.accent = a.dataset.accent; f.querySelectorAll('[data-accent]').forEach(b => b.classList.toggle('on', b === a)); return prev(); }
    const c = e.target.closest('[data-peclear]'); if (c) { draft[c.dataset.peclear] = null; return prev(); }
    const b = e.target.closest('[data-pe]'); if (!b) return;
    const file = await pickFile(); if (!file) return;
    if (file.size > 8 * 1024 * 1024) return say('Esa imagen pesa más de 8 MB', I.info);
    b.disabled = true; const old = b.innerHTML; b.innerHTML = '<span class="ch-spin"></span>Subiendo…';
    try {
      const kind = b.dataset.pe;
      if (file.type === 'image/gif') draft[kind] = (await uploadFile(file, 'image')).url;
      else draft[kind] = await uploadBlob(kind === 'avatar' ? await squareImage(file, 256) : await squareImage(file, 0, 680, 240), kind);
      prev();
    } catch (err) { oops('No se pudo subir la imagen', err); }
    b.disabled = false; b.innerHTML = old;
  });
}

/* ---------- Ajustes del servidor (pantalla completa con pestañas) ---------- */
const ROLE_COLORS = ['#e5484d', '#f76b15', '#f5d90a', '#46a758', '#12a594', '#0090ff', '#5865f2', '#8e4ec6', '#d6409f', '#a18072', '#8d8d8d'];
const SS = { tab: 'general', role: null, dirty: null };
function serverDialog(tab) {
  closePop();
  const s = curServer(); if (!s) return;
  SS.tab = tab || (can(P.SERVER) ? 'general' : can(P.ROLES) ? 'roles' : 'members'); SS.role = null;
  let el = $('#chSet'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'chSet'; el.className = 'ss'; document.body.append(el);
  renderSet();
}
function closeSet() { const el = $('#chSet'); if (el) el.remove(); }
function renderSet() {
  const el = $('#chSet'), s = curServer(); if (!el || !s) return closeSet();
  const tabs = [['general', 'General', P.SERVER], ['roles', 'Rangos', P.ROLES], ['members', 'Miembros', P.KICK | P.BAN | P.ROLES], ['channels', 'Canales', P.CHANNELS], ['invites', 'Invitaciones', P.SERVER | P.INVITE], ['bans', 'Baneos', P.BAN]].filter(t => can(t[2]));
  if (!tabs.some(t => t[0] === SS.tab)) SS.tab = tabs[0] ? tabs[0][0] : 'general';
  el.innerHTML = `<nav class="ss-nav"><div class="ss-nav-h">${esc(s.name)}</div>${tabs.map(([k, n]) => `<button class="${SS.tab === k ? 'on' : ''}" data-sstab="${k}">${n}</button>`).join('')}
    ${s.owner === C.me.id ? `<div class="ss-sep"></div><button class="danger" data-ssdelete>${ic.trash}Borrar servidor</button>` : ''}</nav>
    <section class="ss-main"><button class="ss-close" data-ssclose title="Cerrar (Esc)">${ic.x}<small>ESC</small></button><div class="ss-body" id="ssBody"></div></section>`;
  const b = $('#ssBody');
  ({ general: setGeneral, roles: setRoles, members: setMembers, channels: setChannels, invites: setInvites, bans: setBans })[SS.tab](b, s);
}
function setGeneral(b, s) {
  b.innerHTML = `<h2>General</h2>
    <div class="ss-gen"><div class="ss-icon" style="--h:${hue(s.id)}">${s.icon ? `<img src="${esc(s.icon)}" alt="">` : `<b>${esc(initials(s.name))}</b>`}<button class="ss-icon-e" data-ssimg="icon" title="Cambiar ícono">${ic.img}</button></div>
      <div class="ss-gen-f"><label class="ch-field"><span>Nombre del servidor</span><input id="ssName" maxlength="40" value="${esc(s.name)}"></label>
      <div class="pe-btns">${s.icon ? `<button class="btn btn-plain sm" data-ssclear="icon">Quitar ícono</button>` : ''}</div></div></div>
    <label class="ch-field"><span>Descripción</span><textarea id="ssDesc" maxlength="300" rows="3" placeholder="De qué se trata el servidor">${esc(s.description || '')}</textarea></label>
    <div class="ch-field"><span>Portada (se ve arriba de los canales y de fondo del chat)</span><div class="ss-banner" style="${s.banner ? `background-image:url('${esc(s.banner)}')` : `--h:${hue(s.id)}`}"><button class="btn btn-plain sm" data-ssimg="banner">${ic.img}${s.banner ? 'Cambiar' : 'Elegir imagen'}</button>${s.banner ? `<button class="btn btn-plain sm" data-ssclear="banner">Quitar</button>` : ''}</div></div>
    <div class="ss-save"><button class="btn btn-primary" data-sssave>Guardar cambios</button></div>`;
}
async function saveServer(upd) {
  const s = curServer();
  const { error } = await sb.from('servers').update(upd).eq('id', s.id);
  if (error) return oops(sqlErr(error) ? 'Falta correr chat2.sql en Supabase' : 'No se pudo guardar', error), false;
  await loadServers(); renderRail(); renderSide(); paintBg(); renderSet(); say('Cambios guardados'); return true;
}
function permToggles(perms, lockAdmin) {
  return PERM_LIST.map(([k, n, d]) => `<label class="ss-perm ${k === 'ADMIN' ? 'warn' : ''}"><div><b>${n}</b><small>${d}</small></div><input type="checkbox" class="sw" data-perm="${P[k]}" ${perms & P[k] ? 'checked' : ''} ${lockAdmin && k === 'ADMIN' ? 'disabled' : ''}></label>`).join('');
}
function setRoles(b, s) {
  const myTop = topPos(C.me.id);
  const roles = C.roles;
  const r = SS.role === 'everyone' ? null : roles.find(x => x.id === SS.role);
  const editable = rr => rr && rr.position < myTop;
  b.innerHTML = `<h2>Rangos</h2><p class="ss-p">Los rangos sirven para ordenar a la gente y darle permisos. Los de arriba mandan sobre los de abajo. Solo podés tocar los rangos que están debajo del tuyo.</p>
    <div class="ss-roles"><div class="ss-rlist">
      <button class="btn btn-primary sm" data-ssnewrole>${ic.plus}Crear rango</button>
      ${roles.map((x, i) => `<div class="ss-ritem ${SS.role === x.id ? 'on' : ''}" data-ssrole="${x.id}"><i style="background:${esc(x.color || '#8d8d8d')}"></i><span>${esc(x.name)}</span><small>${C.mroles.filter(m => m.role_id === x.id).length}</small>${editable(x) ? `<span class="ss-rmove"><button class="ch-icon xs" data-ssmove="${x.id}" data-d="1" ${i === 0 ? 'disabled' : ''} title="Subir">${ic.up}</button><button class="ch-icon xs" data-ssmove="${x.id}" data-d="-1" ${i === roles.length - 1 ? 'disabled' : ''} title="Bajar">${ic.dn}</button></span>` : `<span class="ss-lock" title="Está a tu nivel o más arriba">${ic.shield}</span>`}</div>`).join('')}
      <div class="ss-ritem ${SS.role === 'everyone' ? 'on' : ''}" data-ssrole="everyone"><i></i><span>@todos</span><small>base</small></div>
    </div>
    <div class="ss-redit">${SS.role === 'everyone' ? `<h3>@todos</h3><p class="ss-p">Lo que puede hacer cualquier persona del servidor, aunque no tenga ningún rango.</p><div class="ss-perms" data-sseveryone>${permToggles(Number(s.everyone_perms == null ? 239 : s.everyone_perms), true)}</div>`
      : r ? `<div class="ss-rhead"><label class="ch-field"><span>Nombre del rango</span><input id="ssRName" maxlength="32" value="${esc(r.name)}" ${editable(r) ? '' : 'disabled'}></label>
        <div class="ch-field"><span>Color</span><div class="pe-colors">${ROLE_COLORS.map(c => `<button type="button" style="--c:${c}" data-rcolor="${c}" class="${r.color === c ? 'on' : ''}" ${editable(r) ? '' : 'disabled'}></button>`).join('')}<label class="pe-custom"><input type="color" id="ssRColor" value="${esc(r.color || '#8d8d8d')}" ${editable(r) ? '' : 'disabled'}></label></div></div>
        <label class="ss-perm"><div><b>Mostrar aparte en la lista de miembros</b><small>Los que tienen este rango aparecen en su propio grupo</small></div><input type="checkbox" class="sw" id="ssRHoist" ${r.hoist ? 'checked' : ''} ${editable(r) ? '' : 'disabled'}></label></div>
        <h4 class="ss-h4">Permisos</h4><div class="ss-perms" data-ssrperms="${r.id}">${permToggles(Number(r.perms), false).replace(/<input /g, editable(r) ? '<input ' : '<input disabled ')}</div>
        <h4 class="ss-h4">Miembros con este rango · ${C.mroles.filter(m => m.role_id === r.id).length}</h4>
        <div class="ss-rmem">${C.mroles.filter(m => m.role_id === r.id).map(m => { const p = prof(m.user_id); return p ? `<div class="ss-mrow">${avatar(p, 'sm')}<b>${esc(p.name)}</b>${editable(r) ? `<button class="ch-icon xs" data-ssunrole="${m.user_id}" data-r="${r.id}" title="Sacarle el rango">${ic.x}</button>` : ''}</div>` : ''; }).join('') || '<p class="ch-empty-s">Nadie tiene este rango. Dáselo desde la pestaña Miembros.</p>'}</div>
        ${editable(r) ? `<div class="ss-save"><button class="btn btn-plain danger" data-ssdelrole="${r.id}">${ic.trash}Borrar rango</button><button class="btn btn-primary" data-sssaverole="${r.id}">Guardar rango</button></div>` : ''}`
      : '<div class="ss-pick">Elegí un rango de la izquierda para editarlo, o creá uno nuevo.</div>'}</div></div>`;
}
function setMembers(b, s) {
  const myTop = topPos(C.me.id), assignable = C.roles.filter(r => r.position < myTop);
  const list = [...C.members].sort((a, b2) => topPos(b2.user_id) - topPos(a.user_id));
  b.innerHTML = `<h2>Miembros · ${list.length}</h2><input class="ch-search" id="ssMemQ" placeholder="Buscar miembros" autocomplete="off">
    <div class="ss-mems">${list.map(m => { const p = prof(m.user_id); if (!p) return ''; const below = topPos(m.user_id) < myTop && m.user_id !== C.me.id;
      return `<div class="ss-mem" data-name="${esc(p.name.toLowerCase())}">${avatar(p, 'sm')}<div class="ss-mem-n"><b ${nameColor(p.id)}>${esc(p.name)}${s.owner === p.id ? ' 👑' : ''}</b><small>Entró el ${new Date(m.joined_at || m.created_at || Date.now()).toLocaleDateString('es-AR')}</small></div>
      <div class="ss-mem-r">${rolesOf(p.id).map(r => `<span class="ss-chip" style="--rc:${esc(r.color || '#8d8d8d')}"><i></i>${esc(r.name)}${can(P.ROLES) && r.position < myTop ? `<button data-ssunrole="${p.id}" data-r="${r.id}" title="Sacar">${ic.x}</button>` : ''}</span>`).join('')}
        ${can(P.ROLES) && assignable.length ? `<button class="ss-chip add" data-ssgive="${p.id}" title="Dar rango">${ic.plus}</button>` : ''}</div>
      ${below ? `<div class="ss-mem-a">${can(P.KICK) ? `<button class="btn btn-plain sm" data-sskick="${p.id}">Echar</button>` : ''}${can(P.BAN) ? `<button class="btn btn-plain sm danger" data-ssban="${p.id}">Banear</button>` : ''}</div>` : '<div class="ss-mem-a"></div>'}</div>`; }).join('')}</div>`;
  $('#ssMemQ').addEventListener('input', e => { const v = e.target.value.toLowerCase(); b.querySelectorAll('.ss-mem').forEach(r => r.hidden = !r.dataset.name.includes(v)); });
}
function setChannels(b) {
  b.innerHTML = `<h2>Canales</h2><p class="ss-p">Ordená los canales, cambiales el tema o ponles modo lento.</p>
    <div class="ss-chs">${C.channels.map((c, i) => `<div class="ss-ch">${c.kind === 'voice' ? vIc.vol : ic.hash}<b>${esc(c.name)}</b><small>${esc(c.topic || '')}</small>${c.slowmode ? `<span class="ss-chip">${ic.clock}${c.slowmode} s</span>` : ''}
      <span class="ss-rmove"><button class="ch-icon xs" data-sschmove="${c.id}" data-d="-1" ${i === 0 ? 'disabled' : ''}>${ic.up}</button><button class="ch-icon xs" data-sschmove="${c.id}" data-d="1" ${i === C.channels.length - 1 ? 'disabled' : ''}>${ic.dn}</button></span><button class="btn btn-plain sm" data-chedch="${c.id}">Editar</button></div>`).join('')}</div>
    <button class="btn btn-primary sm" data-chnewch>${ic.plus}Crear canal</button>`;
}
async function setInvites(b, s) {
  b.innerHTML = `<h2>Invitaciones</h2><div class="ch-loading"><i></i><i></i><i></i></div>`;
  const { data } = await sb.from('invites').select('*').eq('server_id', s.id).order('created_at', { ascending: false });
  if (SS.tab !== 'invites' || !$('#ssBody')) return;
  const live = (data || []).filter(i => (!i.expires_at || new Date(i.expires_at) > Date.now()) && (!i.max_uses || i.uses < i.max_uses));
  await loadProfiles(live.map(i => i.created_by));
  b.innerHTML = `<h2>Invitaciones activas · ${live.length}</h2><p class="ss-p">Las invitaciones vencidas o usadas del todo dejan de funcionar solas.</p>
    <div class="ss-invs">${live.length ? `<div class="ss-inv h"><span>Creada por</span><span>Código</span><span>Usos</span><span>Vence</span><span></span></div>` + live.map(i => { const p = prof(i.created_by); return `<div class="ss-inv"><span>${avatar(p, 'xs')}${esc(p ? p.name : '')}</span><code>${esc(i.code)}</code><span>${i.uses}${i.max_uses ? ' / ' + i.max_uses : ''}</span><span>${i.expires_at ? untilText(i.expires_at) : 'Nunca'}</span><span>${i.created_by === C.me.id || can(P.SERVER) ? `<button class="ch-icon xs" data-ssdelinv="${esc(i.code)}" title="Anular">${ic.trash}</button>` : ''}</span></div>`; }).join('') : '<p class="ch-empty-s">No hay invitaciones activas.</p>'}</div>
    ${can(P.INVITE) ? `<button class="btn btn-primary sm" data-chinvite>${ic.addf}Invitar gente</button>` : ''}`;
}
async function setBans(b, s) {
  b.innerHTML = `<h2>Baneos</h2><div class="ch-loading"><i></i><i></i><i></i></div>`;
  const { data } = await sb.from('bans').select('*').eq('server_id', s.id).order('created_at', { ascending: false });
  if (SS.tab !== 'bans' || !$('#ssBody')) return;
  await loadProfiles((data || []).map(x => x.user_id));
  b.innerHTML = `<h2>Baneos · ${(data || []).length}</h2><p class="ss-p">La gente baneada no puede volver a entrar, ni con invitación.</p>
    <div class="ss-mems">${(data || []).map(x => { const p = prof(x.user_id); return `<div class="ss-mem">${avatar(p, 'sm')}<div class="ss-mem-n"><b>${esc(p ? p.name : 'Alguien')}</b><small>${x.reason ? esc(x.reason) : 'Sin motivo'}</small></div><div></div><div class="ss-mem-a"><button class="btn btn-plain sm" data-ssunban="${x.user_id}">Desbanear</button></div></div>`; }).join('') || '<p class="ch-empty-s">No hay nadie baneado.</p>'}</div>`;
}
const CH_ICONS = ['💬', '📢', '🎮', '🎧', '🎵', '📷', '🎬', '📌', '🛠️', '😂', '🔥', '⭐', '🏆', '📚', '🍕', '💡', '🤖', '👾', '⚽', '🗺️'];
const myRoleIds = sid => C.mroles.filter(r => r.user_id === C.me.id && (!sid || r.server_id === sid)).map(r => r.role_id);
const chanSend = c => !c || !c.readonly || can(P.CHANNELS) || (c.send_roles || []).some(r => myRoleIds().includes(r));
const chIcon = c => c && c.icon ? `<i class="ch-cicon">${esc(c.icon)}</i>` : (c && c.kind === 'voice' ? vIc.vol : ic.hash);
function channelDialog(id) {
  const c = C.channels.find(x => x.id === id); if (!c) return;
  const voice = c.kind === 'voice', v5 = 'private' in c, roles = C.roles.filter(r => r.name !== '@everyone');
  const roleList = (name, sel) => roles.length ? `<div class="cs-roles">${roles.map(r => `<label class="cs-role"><input type="checkbox" name="${name}" value="${r.id}" ${(sel || []).includes(r.id) ? 'checked' : ''}><i style="--rc:${esc(r.color || '#99a')}"></i><span>${esc(r.name)}</span></label>`).join('')}</div>` : `<p class="cs-none">Este servidor todavía no tiene rangos. Crealos en Ajustes del servidor → Rangos.</p>`;
  const need = v5 ? '' : `<p class="cs-need">${ic.info}<span>Para privado, solo lectura, ícono, +18, límite y calidad hay que correr <b>chat5.sql</b> en Supabase.</span></p>`;
  const lims = [0, 2, 3, 4, 5, 6, 8, 10, 15, 20, 25, 50, 99];
  dialog(voice ? 'Ajustes del canal de voz' : 'Ajustes del canal', `
    <div class="cs-tabs" role="tablist"><button type="button" class="on" data-cstab="gen">General</button><button type="button" data-cstab="perm">Permisos</button></div>
    ${need}
    <div class="cs-pane" data-cspane="gen">
      <div class="cs-namerow"><button type="button" class="cs-iconbtn" data-csicon title="Elegir ícono">${c.icon ? esc(c.icon) : (voice ? vIc.vol : ic.hash)}</button><input type="hidden" name="icon" value="${esc(c.icon || '')}">
        <label class="ch-field"><span>Nombre</span><input name="n" maxlength="32" value="${esc(c.name)}" autocomplete="off"></label></div>
      <div class="cs-icons" hidden>${['', ...CH_ICONS].map(e => `<button type="button" data-cspick="${e}" class="${(c.icon || '') === e ? 'on' : ''}">${e || (voice ? vIc.vol : ic.hash)}</button>`).join('')}</div>
      ${voice ? `
      <label class="ch-field"><span>Límite de personas</span><select name="lim">${lims.map(n => `<option value="${n}" ${Number(c.user_limit || 0) === n ? 'selected' : ''}>${n ? n + ' personas' : 'Sin límite'}</option>`).join('')}</select></label>
      <label class="ch-field"><span>Calidad de audio</span><span class="cs-range"><input type="range" name="br" min="16" max="128" step="8" value="${c.bitrate || 64}"><output>${c.bitrate || 64} kbps</output></span>
        <small class="vs-hint">Más alto suena mejor pero usa más internet. 64 kbps alcanza para hablar; 96 o más para música.</small></label>` : `
      <label class="ch-field"><span>Tema</span><textarea name="t" maxlength="300" rows="2" placeholder="De qué se habla acá (se ve arriba del chat)">${esc(c.topic || '')}</textarea></label>
      <label class="ch-field"><span>Modo lento</span><select name="s">${[[0, 'Apagado'], [5, '5 segundos'], [10, '10 segundos'], [30, '30 segundos'], [60, '1 minuto'], [300, '5 minutos'], [900, '15 minutos'], [3600, '1 hora']].map(([v, n]) => `<option value="${v}" ${Number(c.slowmode || 0) === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <small class="vs-hint">Cada uno tiene que esperar ese tiempo entre mensajes. Los que manejan canales no.</small></label>
      <label class="ss-perm slim"><div><b>Canal +18</b><small>Antes de entrar se pide confirmar la edad</small></div><input type="checkbox" class="sw" name="nsfw" ${c.nsfw ? 'checked' : ''}></label>`}
      ${C.channels.length > 1 ? `<div class="cs-danger"><div><b>Borrar canal</b><small>${voice ? 'Se borra el canal de voz.' : 'Se borran todos sus mensajes. No se puede deshacer.'}</small></div><button type="button" class="btn btn-plain danger sm" data-chdelch="${c.id}">${ic.trash}Borrar</button></div>` : ''}
    </div>
    <div class="cs-pane" data-cspane="perm" hidden>
      <label class="ss-perm slim"><div><b>Canal privado</b><small>Solo lo ven los rangos que elijas (y quienes manejan canales)</small></div><input type="checkbox" class="sw" name="priv" ${c.private ? 'checked' : ''}></label>
      <div class="cs-sub" data-cssub="priv" ${c.private ? '' : 'hidden'}><span class="cs-lbl">Quién lo ve</span>${roleList('vr', c.view_roles)}</div>
      ${voice ? '' : `<label class="ss-perm slim"><div><b>Solo lectura</b><small>Todos lo leen, pero solo algunos rangos pueden escribir. Sirve para anuncios y reglas</small></div><input type="checkbox" class="sw" name="ro" ${c.readonly ? 'checked' : ''}></label>
      <div class="cs-sub" data-cssub="ro" ${c.readonly ? '' : 'hidden'}><span class="cs-lbl">Quién puede escribir</span>${roleList('sr', c.send_roles)}</div>`}
    </div>`, 'Guardar', async f => {
    const n = voice ? f.n.value.trim().slice(0, 32) : f.n.value.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9áéíóúñü_-]/g, '');
    if (!n) { say('Ponele un nombre', I.info); return false; }
    const row = { name: n };
    if (!voice) { row.topic = f.t.value.trim() || null; row.slowmode = Number(f.s.value); }
    if (v5) {
      Object.assign(row, { icon: f.icon.value || null, private: f.priv.checked, view_roles: [...f.querySelectorAll('input[name=vr]:checked')].map(i => i.value) });
      if (voice) Object.assign(row, { user_limit: Number(f.lim.value), bitrate: Number(f.br.value) });
      else Object.assign(row, { nsfw: f.nsfw.checked, readonly: f.ro.checked, send_roles: [...f.querySelectorAll('input[name=sr]:checked')].map(i => i.value) });
      if (row.private && !row.view_roles.length && !confirm('Elegiste canal privado sin rangos: solo lo van a ver los que manejan canales. ¿Seguir?')) return false;
    }
    const { error } = await sb.from('channels').update(row).eq('id', c.id);
    if (error) { oops(sqlErr(error) ? 'Falta correr chat5.sql en Supabase' : 'No se pudo guardar', error); return false; }
    await loadServer(C.view.id); renderSide(); renderHeader(); renderComposer(); if ($('#chSet')) renderSet();
    say('Canal guardado');
  }, 'wide chset');
  const f = $('#chDlg form');
  f.addEventListener('click', e => {
    const t = e.target.closest('[data-cstab]');
    if (t) { f.querySelectorAll('[data-cstab]').forEach(b => b.classList.toggle('on', b === t)); f.querySelectorAll('[data-cspane]').forEach(p => p.hidden = p.dataset.cspane !== t.dataset.cstab); return; }
    if (e.target.closest('[data-csicon]')) { const g = f.querySelector('.cs-icons'); g.hidden = !g.hidden; return; }
    const pk = e.target.closest('[data-cspick]');
    if (pk) { f.icon.value = pk.dataset.cspick; f.querySelector('[data-csicon]').innerHTML = pk.dataset.cspick ? esc(pk.dataset.cspick) : (voice ? vIc.vol : ic.hash); f.querySelectorAll('[data-cspick]').forEach(b => b.classList.toggle('on', b === pk)); f.querySelector('.cs-icons').hidden = true; }
  });
  f.addEventListener('change', e => {
    if (e.target.name === 'priv' || e.target.name === 'ro') { const sub = f.querySelector(`[data-cssub="${e.target.name}"]`); if (sub) sub.hidden = !e.target.checked; }
  });
  const br = f.querySelector('input[name=br]'); if (br) br.oninput = () => { br.nextElementSibling.textContent = br.value + ' kbps'; };
  if (!v5) f.querySelectorAll('[name=icon],[name=nsfw],[name=priv],[name=ro],[name=lim],[name=br],[data-csicon]').forEach(i => i.disabled = true);
}
// Menú del nombre del servidor (como en Discord)
function serverMenu(at) {
  const s = curServer(); if (!s) return;
  const canSet = can(P.SERVER) || can(P.ROLES) || can(P.KICK) || can(P.BAN) || can(P.CHANNELS);
  popup(`<div class="ch-ctx wide">${can(P.INVITE) ? `<button data-chinvite class="accent">${ic.addf}Invitar gente</button>` : ''}
    ${canSet ? `<button data-chsrvset>${ic.gear}Ajustes del servidor</button>` : ''}
    ${can(P.CHANNELS) ? `<button data-chnewch>${ic.plus}Crear canal</button>` : ''}
    <button data-chsrvinfo>${ic.users}Ver miembros</button>
    <button data-chsrvnotif="${s.id}">${mutedKey('srv:' + s.id) ? ic.bellOff : ic.bell}Silenciar y avisos</button>
    ${s.owner !== C.me.id ? `<div class="pf-sep"></div><button class="danger" data-chleave>${ic.out}Salir del servidor</button>` : ''}</div>`, at);
  const p = $('#chPop'), r = at.getBoundingClientRect(); p.style.left = r.left + 'px'; p.style.top = (r.bottom + 6) + 'px'; p.style.width = r.width + 'px';
}
document.addEventListener('click', async e => {
  if (!e.target.closest('#chSet')) return;
  const q = s => e.target.closest(s); let b;
  const s = curServer(); if (!s) return;
  if (q('[data-ssclose]')) return closeSet();
  if ((b = q('[data-sstab]'))) { SS.tab = b.dataset.sstab; return renderSet(); }
  if (q('[data-ssdelete]')) { if (!await askConfirm('Borrar servidor', `Se borra <b>${esc(s.name)}</b> con todos sus canales y mensajes, para todos. No se puede deshacer.`, 'Borrar servidor')) return; const { error } = await sb.from('servers').delete().eq('id', s.id); if (error) return oops('No se pudo borrar', error); closeSet(); await loadServers(); C.view = { type: 'home' }; C.room = null; render(); return say('Servidor borrado'); }
  if (q('[data-sssave]')) return saveServer({ name: $('#ssName').value.trim() || s.name, description: $('#ssDesc').value.trim() || null });
  if ((b = q('[data-ssclear]'))) return saveServer({ [b.dataset.ssclear]: null });
  if ((b = q('[data-ssimg]'))) { const f = await pickFile(); if (!f) return; if (f.size > 8 * 1024 * 1024) return say('Esa imagen pesa más de 8 MB', I.info); try { const url = f.type === 'image/gif' ? (await uploadFile(f, 'image')).url : await uploadBlob(b.dataset.ssimg === 'icon' ? await squareImage(f, 256) : await squareImage(f, 0, 960, 360), 'srv-' + b.dataset.ssimg); return saveServer({ [b.dataset.ssimg]: url }); } catch (err) { return oops('No se pudo subir', err); } }
  // Rangos
  if (q('[data-ssnewrole]')) { const pos = Math.min(topPos(C.me.id) - 1, (C.roles[0] ? C.roles[0].position : 0) + 1); const { data, error } = await sb.from('roles').insert({ server_id: s.id, name: 'Rango nuevo', color: ROLE_COLORS[C.roles.length % ROLE_COLORS.length], position: Math.max(1, pos), perms: 0 }).select().single(); if (error) return oops(sqlErr(error) ? 'Falta correr chat2.sql en Supabase' : 'No se pudo crear', error); await loadServer(s.id); SS.role = data.id; return renderSet(); }
  if ((b = q('[data-ssrole]')) && !q('[data-ssmove]')) { SS.role = b.dataset.ssrole; return renderSet(); }
  if ((b = q('[data-rcolor]'))) { $('#ssRColor').value = b.dataset.rcolor; b.parentElement.querySelectorAll('[data-rcolor]').forEach(x => x.classList.toggle('on', x === b)); return; }
  if ((b = q('[data-sssaverole]'))) { const box = $('#chSet').querySelector('[data-ssrperms]'); const perms = [...box.querySelectorAll('[data-perm]')].reduce((a, i) => a | (i.checked ? Number(i.dataset.perm) : 0), 0);
    const { error } = await sb.from('roles').update({ name: $('#ssRName').value.trim() || 'Rango', color: $('#ssRColor').value, hoist: $('#ssRHoist').checked, perms }).eq('id', b.dataset.sssaverole);
    if (error) return oops('No se pudo guardar', error); await loadServer(s.id); renderSet(); renderMembers(); return say('Rango guardado'); }
  if ((b = q('[data-ssdelrole]'))) { const r = C.roles.find(x => x.id === b.dataset.ssdelrole); if (!await askConfirm('Borrar rango', `Se borra el rango <b>${esc(r.name)}</b> y se lo saca a todos los que lo tienen.`, 'Borrar')) return; await sb.from('roles').delete().eq('id', r.id); SS.role = null; await loadServer(s.id); renderSet(); return renderMembers(); }
  if ((b = q('[data-ssmove]'))) { const i = C.roles.findIndex(x => x.id === b.dataset.ssmove), j = i - Number(b.dataset.d); const a = C.roles[i], o = C.roles[j]; if (!a || !o) return; if (o.position >= topPos(C.me.id)) return say('No podés subirlo por encima de tu propio rango', I.info);
    const pa = a.position, po = o.position === pa ? pa + Number(b.dataset.d) : o.position; await Promise.all([sb.from('roles').update({ position: po }).eq('id', a.id), sb.from('roles').update({ position: pa }).eq('id', o.id)]); await loadServer(s.id); return renderSet(); }
  if ((b = q('[data-ssunrole]'))) { await sb.from('member_roles').delete().match({ user_id: b.dataset.ssunrole, role_id: b.dataset.r }); await loadServer(s.id); renderSet(); return renderMembers(); }
  if ((b = q('[data-ssgive]'))) { const uid = b.dataset.ssgive, has = new Set(C.mroles.filter(m => m.user_id === uid).map(m => m.role_id)); const opts = C.roles.filter(r => r.position < topPos(C.me.id) && !has.has(r.id));
    if (!opts.length) return say('No hay más rangos para darle', I.info);
    const p = popup(`<div class="ch-ctx">${opts.map(r => `<button data-ssgiveto="${uid}" data-r="${r.id}"><i class="ss-dot" style="background:${esc(r.color || '#8d8d8d')}"></i>${esc(r.name)}</button>`).join('')}</div>`, b);
    return p.addEventListener('click', async ev => { const x = ev.target.closest('[data-ssgiveto]'); if (!x) return; closePop(); const { error } = await sb.from('member_roles').insert({ server_id: s.id, user_id: uid, role_id: x.dataset.r }); if (error) return oops('No se pudo dar el rango', error); await loadServer(s.id); renderSet(); renderMembers(); }); }
  // Permisos de @todos: se guardan al toque
  if ((b = q('[data-sseveryone] [data-perm]'))) { const box = b.closest('[data-sseveryone]'); const perms = [...box.querySelectorAll('[data-perm]')].reduce((a, i) => a | (i.checked ? Number(i.dataset.perm) : 0), 0); const { error } = await sb.from('servers').update({ everyone_perms: perms }).eq('id', s.id); if (error) return oops('No se pudo guardar', error); await loadServers(); return say('Permisos de @todos guardados'); }
  if ((b = q('[data-sskick]'))) { const p = prof(b.dataset.sskick); if (!await askConfirm('Echar del servidor', `¿Echar a <b>${esc(p.name)}</b>? Puede volver a entrar si lo invitan.`, 'Echar')) return; const { error } = await sb.from('members').delete().match({ server_id: s.id, user_id: p.id }); if (error) return oops('No se pudo echar', error); await loadServer(s.id); renderSet(); return renderMembers(); }
  if ((b = q('[data-ssban]'))) { const p = prof(b.dataset.ssban); banDialog(p); return; }
  if ((b = q('[data-ssunban]'))) { await sb.from('bans').delete().match({ server_id: s.id, user_id: b.dataset.ssunban }); return renderSet(); }
  if ((b = q('[data-ssdelinv]'))) { await sb.from('invites').delete().eq('code', b.dataset.ssdelinv); return renderSet(); }
  if ((b = q('[data-sschmove]'))) { const i = C.channels.findIndex(c => c.id === b.dataset.sschmove), j = i + Number(b.dataset.d); const list = [...C.channels]; [list[i], list[j]] = [list[j], list[i]]; await Promise.all(list.map((c, k) => c.position !== k ? sb.from('channels').update({ position: k }).eq('id', c.id) : null)); await loadServer(s.id); renderSide(); return renderSet(); }
});
function banDialog(p) {
  const s = curServer();
  dialog(`Banear a ${esc(p.name)}`, `<p class="ch-dlg-p">Lo saca del servidor y no puede volver a entrar, ni con invitación. Lo podés desbanear desde Ajustes → Baneos.</p>
    <label class="ch-field"><span>Motivo (opcional)</span><input name="r" maxlength="200" autocomplete="off"></label>`, 'Banear', async f => {
    const { error } = await sb.rpc('ban_member', { p_server: s.id, p_user: p.id, p_reason: f.r.value.trim() || null });
    if (error) { oops('No se pudo banear', error); return false; }
    await loadServer(s.id); renderMembers(); if ($('#chSet')) renderSet(); say(`${p.name} fue baneado`);
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#chSet') && !$('#chDlg') && !$('#chAsk')) { closeSet(); } });

/* ---------- Llamadas: voz, cámara y pantalla compartida (WebRTC; Supabase solo pasa los avisos) ---------- */
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun1.l.google.com:19302' }];
const prefs = JSON.parse(localStorage.getItem('nexo-voice') || '{"muted":false,"deaf":false}');
// Ajustes del micrófono y del sonido
const VP = Object.assign({ input: '', output: '', camera: '', ns: true, ec: true, agc: true, auto: true, gateDb: -55, vols: {}, svols: {}, shareAudio: true, sounds: true, mode: 'vad', pttKey: null, pttDelay: 200, rnn: true, nsLevel: 70, showListen: true, showWatch: false, prewarm: true }, JSON.parse(localStorage.getItem('nexo-voice-prefs') || '{}'));
const saveVP = () => localStorage.setItem('nexo-voice-prefs', JSON.stringify(VP));
// 1.26: la supresión con IA pasa a estar prendida para todos (la de Chrome deja pasar música y teclado)
if (!VP.nsv2) { VP.nsv2 = 1; VP.rnn = true; VP.nsLevel = Math.max(Number(VP.nsLevel) || 0, 70); saveVP(); }
const V = { key: null, label: '', raw: null, stream: null, gateNode: null, peers: new Map(), chans: new Map(), list: new Map(), metas: new Map(), muted: prefs.muted, deaf: prefs.deaf, ring: null, incoming: null, ctx: null, meters: new Map(), levels: new Map(), tone: null, calling: null, screen: null, cam: null, videos: new Map(), watching: null, view: false, focus: null };
const savePrefs = () => localStorage.setItem('nexo-voice', JSON.stringify({ muted: V.muted, deaf: V.deaf }));
const vIc = {
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  micOff: '<svg viewBox="0 0 24 24"><path d="M15 9.5V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5M5 11a7 7 0 0 0 11.4 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18"/></svg>',
  head: '<svg viewBox="0 0 24 24"><path d="M4 15v-3a8 8 0 0 1 16 0v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zM20 15a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z"/></svg>',
  headOff: '<svg viewBox="0 0 24 24"><path d="M4 15v-3a8 8 0 0 1 12.5-6.6M20 12v3M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zM17 13h1a2 2 0 0 1 2 2v3M3 3l18 18"/></svg>',
  hang: '<svg viewBox="0 0 24 24"><path transform="translate(0 -2.1)" d="M3 14.5c5-5 13-5 18 0l-2 3-3.5-1.5v-3a10 10 0 0 0-7 0v3L5 17.5z"/></svg>',
  vol: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  screen: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M12 13V7M9 10l3-3 3 3"/></svg>',
  screenOff: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M9.5 7.5l5 5M14.5 7.5l-5 5"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/></svg>',
  camOff: '<svg viewBox="0 0 24 24"><path d="M15.5 13.5v2a2.5 2.5 0 0 1-2.5 2.5H5a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 5 6h1M10 6h3a2.5 2.5 0 0 1 2.5 2.5v2l6-3.5v10M3 3l18 18"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>',
  min: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
};
function voiceChan(key) {
  if (V.chans.has(key)) return V.chans.get(key);
  const ch = sb.channel('nexo-voice-' + key, { config: { presence: { key: C.me.id }, broadcast: { self: false } } });
  ch.on('presence', { event: 'sync' }, () => {
    const state = ch.presenceState(), ids = Object.keys(state), before = V.list.get(key) || [];
    V.list.set(key, ids);
    const prevMeta = new Map(ids.map(id => [id, V.metas.get(id)]));
    for (const id of ids) { const m = state[id]; V.metas.set(id, m[m.length - 1] || {}); }
    if (V.key === key) {
      for (const id of ids) {
        if (id === C.me.id || !before.includes(id)) continue;
        const a = prevMeta.get(id) || {}, b = V.metas.get(id) || {}, who = (prof(id) || {}).name || 'Alguien';
        if (!a.sharing && b.sharing) { sfx('shareOn'); say(`${who} empezó a compartir su pantalla`, I.info); }
        else if (a.sharing && !b.sharing) sfx('shareOff');
        if (!a.cam && b.cam) sfx('camOn'); else if (a.cam && !b.cam) sfx('camOff');
        if (!a.deaf !== !b.deaf) sfx(b.deaf ? 'otherDeaf' : 'otherUndeaf');
        else if (!a.muted !== !b.muted) sfx(b.muted ? 'otherMute' : 'otherUnmute');
      }
      if (before.length && ids.some(id => !before.includes(id))) blip(true);
      if (before.some(id => id !== C.me.id && !ids.includes(id))) blip(false);
      syncPeers(ids);
    }
    renderSide(); renderVoiceDock(); renderHeader(); renderMembers();
    warmSync();
  });
  ch.on('broadcast', { event: 'sig' }, ({ payload: p }) => {
    if (!p || p.to !== C.me.id) return;
    if (p.warm) {
      if (p.bye) return dropWarm(key, p.from);
      if (p.live) { if (V.key === key) warmLive(key, p.from); return; }
      if (p.gone) { if (V.key === key) { closePeer(p.from); makePeer(p.from); } return; }
      if (V.warm.has(key + '|' + p.from) || V.key === key) onSignal(p, key);
      return;
    }
    if (V.key === key) onSignal(p);
  });
  // Saludo al entrar: la conexión arranca sin esperar a que se actualice la lista de presentes
  ch.on('broadcast', { event: 'hello' }, ({ payload: p }) => {
    if (V.key !== key || !p || p.id === C.me.id || (p.to && p.to !== C.me.id)) return;
    // Si el que entró ya manda la oferta, se espera; por las dudas, a los 2,5 s se arranca igual
    if (Array.isArray(p.offering) && p.offering.includes(C.me.id)) { setTimeout(() => { if (V.key === key && !V.peers.has(p.id) && C.me.id < p.id) makePeer(p.id); }, 2500); return; }
    if (C.me.id < p.id) { if (!V.peers.has(p.id)) makePeer(p.id); }
    else if (!p.to) ch.send({ type: 'broadcast', event: 'hello', payload: { id: C.me.id, to: p.id } });
  });
  ch._ready = new Promise(res => ch.subscribe(s => { if (s === 'SUBSCRIBED') res(); }));
  V.chans.set(key, ch);
  return ch;
}
function dropChan(key) { const ch = V.chans.get(key); if (ch && V.key !== key) { for (const k of [...V.warm.keys()]) if (k.startsWith(key + '|')) dropWarm(key, k.slice(key.length + 1), true); sb.removeChannel(ch); V.chans.delete(key); V.list.delete(key); } }
const myMeta = () => ({ id: C.me.id, w: 1, muted: V.muted, deaf: V.deaf, sharing: !!V.screen, cam: !!V.cam, camId: V.cam ? V.cam.id : null, screenId: V.screen ? V.screen.id : null, screenAudio: !!(V.screen && V.screen.getAudioTracks().length), saId: V.screen && V.screen.getAudioTracks().length && V.screenAud ? V.screenAud.id : null, at: Date.now() });
function pushMeta() { const ch = V.key && V.chans.get(V.key); if (ch) ch.track(myMeta()); trackMe(); }
const actx = () => V.ctx || new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
document.addEventListener('input', e => { if (e.target && e.target.name === 'nsLevel') { const em = e.target.closest('form, .ss-perm') && e.target.closest('label').querySelector('[data-nslvl]'); if (em) em.textContent = e.target.value; } });
// Supresión de ruido con IA (DeepFilterNet 3, corre en la PC: el audio no sale a ningún lado)
async function rnnNode(ctx) {
  if (!V.rnnReady || V.rnnCtx !== ctx) {
    V.rnnCtx = ctx;
    V.rnnReady = (async () => {
      const b = await api.vendorFile('dfn3.wasm'); if (!b) throw new Error('falta el archivo');
      const [mod] = await Promise.all([WebAssembly.compile(b), ctx.audioWorklet.addModule('vendor/dfn/voiceClarity.worklet.js')]);
      return mod;
    })();
    V.rnnReady.catch(() => { V.rnnReady = null; });
  }
  const wasmModule = await V.rnnReady;
  // DeepFilterNet 3: saca teclado, mouse, ventiladores y voces de fondo mucho mejor que RNNoise
  return new AudioWorkletNode(ctx, 'voice-clarity-processor', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit', processorOptions: { wasmModule, enabled: true, attenuationLimitDb: VP.nsLevel, presenceGainDb: 2 } });
}
// Deja lista la supresión de ruido fuerte antes de la primera llamada (no usa el micrófono)
if (VP.rnn) (window.requestIdleCallback || setTimeout)(() => { try { V.ctx = actx(); rnnNode(V.ctx).then(n => { try { n.port.postMessage({ type: 'destroy' }); } catch {} }).catch(() => {}); } catch {} }, { timeout: 8000 });
const audioConstraints = () => ({ deviceId: VP.input ? { ideal: VP.input } : undefined, echoCancellation: VP.ec, noiseSuppression: VP.ns && !VP.rnn, autoGainControl: VP.agc, channelCount: 1 });
// El micrófono pasa por una "puerta": si el sonido es más bajo que la sensibilidad elegida, no se manda
async function openMic() {
  const raw = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints(), video: false });
  const ctx = V.ctx = actx(); if (ctx.state === 'suspended') ctx.resume();
  const src = ctx.createMediaStreamSource(raw), gain = ctx.createGain(), dest = ctx.createMediaStreamDestination(), an = ctx.createAnalyser();
  an.fftSize = 1024;
  if (V.rnn) { try { V.rnn.port.postMessage({ type: 'destroy' }); V.rnn.disconnect(); } catch {} V.rnn = null; }
  let head = src;
  if (VP.rnn) { try { V.rnn = await rnnNode(ctx); src.connect(V.rnn); head = V.rnn; } catch (e) { console.warn('rnnoise', e); say('No pude prender la supresión de ruido con IA; sigue la normal', I.info); } }
  head.connect(an); head.connect(gain).connect(dest);
  V.raw = raw; V.gateNode = { gain, an, buf: new Float32Array(1024), open: 0, st: { floor: -70 } };
  return dest.stream;
}
// Nivel en decibeles (como Discord): -100 dB es silencio, 0 dB es lo más fuerte
function micDb(an, buf) { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; const rms = Math.sqrt(s / buf.length); return Math.max(-100, 20 * Math.log10(rms || 1e-9)); }
// Umbral: el que elegiste, o en automático uno que se adapta al ruido de tu cuarto
// Además del ruido del cuarto, sigue qué tan fuerte hablás vos: lo que suena mucho más bajo que tu voz
// (música de fondo, la tele, el teclado) no abre la puerta. Así se corta todo lo que la IA deja pasar.
function gateTh(db, st) {
  st.floor = db < st.floor ? st.floor * .8 + db * .2 : st.floor + .02;
  st.floor = Math.max(-90, Math.min(-45, st.floor));
  const base = Math.max(-75, Math.min(-48, st.floor + 9));
  // Nivel de tu voz: arranca bajo (no corta nada hasta conocerte), sube despacio (un golpe de teclado no lo mueve)
  // y baja rápido si hablás más bajo, así nunca queda por encima de tu voz
  if (st.sp == null) st.sp = -70;
  if (db > base) { st.loud = (st.loud || 0) + 1; if (st.loud >= 4) { if (db > st.sp) st.sp += (db - st.sp) * .04; else if (db > st.sp - 12) st.sp += (db - st.sp) * .003; } }
  else st.loud = 0;
  st.sp = Math.max(-70, Math.min(-12, st.sp));
  // Cuánto más bajo que tu voz tiene que estar algo para cortarlo: lo maneja "Cuánto ruido sacar" (70 → 16 dB)
  const margin = Math.max(12, Math.min(26, 30 - (Number(VP.nsLevel) || 70) / 5));
  return Math.min(-30, Math.max(base, st.sp - margin));
}
const pttOn = () => VP.mode === 'ptt' && !!VP.pttKey;
function setPtt(v) {
  if (!!V.pttDown === v) return; V.pttDown = v; if (!v) V.pttUpAt = Date.now();
  document.querySelectorAll('.ch-me').forEach(e => e.classList.toggle('ptt-on', v && !!V.key && !V.muted));
}
function syncPtt() { if (V.key && pttOn()) api.pttStart(VP.pttKey.vk); else { api.pttStop(); setPtt(false); } }
if (api.onPtt) api.onPtt(v => setPtt(!!v));
// Con Nexo al frente también se escucha la tecla directo
window.addEventListener('keydown', e => { if (pttOn() && e.keyCode === VP.pttKey.vk && !e.repeat && !(e.target && e.target.closest && e.target.closest('input, textarea, [contenteditable]'))) setPtt(true); }, true);
window.addEventListener('keyup', e => { if (pttOn() && e.keyCode === VP.pttKey.vk) setPtt(false); }, true);
const GATE_HOLD = 700; // ms que sigue abierto después de que dejás de hablar, para no cortar el final de las palabras
setInterval(() => {
  const g = V.gateNode; if (!g || !V.key) return;
  const db = micDb(g.an, g.buf); V.levels.set('me', db + 100);
  let on;
  if (pttOn()) { const held = V.pttDown || Date.now() - (V.pttUpAt || 0) < VP.pttDelay; if (held && db > -70) g.open = Date.now(); on = held; }
  else { const th = gateTh(db, g.st); if (db >= th) g.open = Date.now(); on = Date.now() - g.open < GATE_HOLD; }
  g.gain.gain.setTargetAtTime(on ? 1 : 0, V.ctx.currentTime, on ? .003 : .08);
  // Si hablás estando silenciado, te avisa (los demás no te escuchan)
  if (V.muted && !V.deaf && !pttOn() && db > -38) { g.mutedTalk = (g.mutedTalk || 0) + 1; if (g.mutedTalk === 40 && Date.now() - (V.mutedWarnAt || 0) > 20000) { V.mutedWarnAt = Date.now(); sfx('mute'); say('Estás silenciado: los demás no te escuchan. Tocá el micrófono para hablar', I.info); } }
  else if (g.mutedTalk) g.mutedTalk = Math.max(0, g.mutedTalk - 2);
}, 20);
async function joinVoice(key, label, withCam) {
  if (V.key === key) return;
  if (V.key) await leaveVoice();
  const sid = srvOfVoice(key);
  if (sid && !can(P.VOICE, sid)) return say('No tenés permiso para entrar a la voz de este servidor', I.info);
  const vch = key.startsWith('vc:') && C.channels.find(c => c.id === key.slice(3));
  if (vch && vch.user_limit && voicePeople(key).filter(x => x.id !== C.me.id).length >= vch.user_limit && !can(P.CHANNELS, sid)) return say(`El canal está lleno (${vch.user_limit} personas)`, I.info);
  V.bitrate = vch && vch.bitrate ? vch.bitrate : 64;
  const ch = voiceChan(key);
  V.diag = { t0: performance.now(), steps: [], key }; diag('Empezó');
  let stream;
  try { [stream] = await Promise.all([openMic().then(s => (diag('Micrófono listo'), s)), ch._ready.then(() => diag('Sala lista'))]); }
  catch { return say('No pude usar el micrófono. Fijate que esté conectado y que Windows deje usarlo', I.info); }
  V.key = key; V.label = label; V.stream = stream;
  V.stream.getAudioTracks().forEach(t => t.enabled = !V.muted);
  meter(C.me.id, V.raw);
  // El que entra arranca la conexión con los que ya están: un viaje menos por el servidor
  const here = Object.keys(ch.presenceState()).filter(id => id !== C.me.id);
  ch.send({ type: 'broadcast', event: 'hello', payload: { id: C.me.id, offering: here } });
  for (const id of here) {
    const w = V.warm.get(key + '|' + id);
    if (w && w.pc.connectionState === 'connected' && w.tx) { V.warm.delete(key + '|' + id); adoptWarm(id, w); sig(id, { warm: true, live: true }); }
    else { if (w) dropWarm(key, id, true); if (!V.peers.has(id)) makePeer(id); }
  }
  await ch.track(myMeta());
  syncPeers(Object.keys(ch.presenceState()));
  diag('Entraste');
  blip(true); if (V.deaf) say('Entraste ensordecido: no escuchás ni te escuchan', I.info); else if (V.muted) say('Entraste silenciado: los demás no te escuchan', I.info);
  renderVoiceDock(); renderSoft(); trackMe(); syncPtt(); if (C.room && C.room.type === 'dm') renderMsgs();
  if (key.startsWith('vd:') && C.v3) sb.rpc('call_start', { p_dm: key.slice(3) }).then(r => { if (r.error) console.warn('call_start', r.error.message); });
  if (withCam) toggleCam();
  warmSync();
}
async function leaveVoice(quiet) {
  if (!V.key) return;
  const key = V.key;
  // Si eras el último en la llamada, queda cerrada en el historial con lo que duró
  if (key.startsWith('vd:') && C.v3 && !(V.list.get(key) || []).some(id => id !== C.me.id)) sb.rpc('call_end', { p_dm: key.slice(3) }).then(() => {});
  if (V.screen) stopShare(true);
  if (V.cam) stopCam(true);
  V.key = null;
  for (const id of [...V.peers.keys()]) closePeer(id);
  for (const [k, w] of [...V.warm]) if (!w.warm.out && k.startsWith(key + '|')) dropWarm(key, k.slice(key.length + 1));
  [V.stream, V.raw].forEach(s => s && s.getTracks().forEach(t => t.stop())); V.stream = V.raw = null; V.gateNode = null;
  V.meters.clear(); V.videos.clear(); closeStage(); closeCallView();
  const ch = V.chans.get(key); if (ch) { try { await ch.untrack(); } catch {} }
  if (!(C.view.type === 'server' && serverVoiceKeys(C.view.id).concat('vs:' + C.view.id).includes(key))) dropChan(key);
  if (V.calling) { V.calling.others.forEach(id => ringSend(id, 'cancel', { dm: V.calling.dm })); clearTimeout(V.calling.t); V.calling = null; }
  stopTone(); if (!quiet) blip(false); syncPtt();
  renderVoiceDock(); renderSoft(); trackMe(); if (C.room && C.room.type === 'dm') renderMsgs();
  warmSync();
}
function syncPeers(ids) {
  for (const id of ids) if (id !== C.me.id && !V.peers.has(id) && C.me.id < id) makePeer(id);
  for (const id of [...V.peers.keys()]) if (!ids.includes(id) && V.peers.get(id).born < Date.now() - 4000) closePeer(id);
  if (V.calling && V.calling.others.some(id => ids.includes(id))) { clearTimeout(V.calling.t); V.calling = null; stopTone(); }
}
// Negociación "educada": los dos pueden renegociar (al prender cámara o compartir pantalla) sin pisarse
// Cuánto tarda cada paso de la llamada (se ve en Ajustes de voz, para encontrar demoras)
function diag(step) { const d = V.diag; if (!d || d.steps.some(x => x[0] === step)) return; d.steps.push([step, Math.round(performance.now() - d.t0)]); }
function saveDiag(extra) { const d = V.diag; if (!d) return; Object.assign(d, extra || {}); try { localStorage.setItem('nexo-call-diag', JSON.stringify({ at: Date.now(), steps: d.steps, type: d.type || null, rtt: d.rtt || null })); } catch {} }
const CAND = { host: 'misma red', srflx: 'directa por internet', prflx: 'directa por internet', relay: 'por un relé' };
async function pairInfo(pc) {
  try {
    const st = await pc.getStats(); let pair = null; const by = {};
    st.forEach(r => { by[r.id] = r; if (r.type === 'transport' && r.selectedCandidatePairId) pair = r.selectedCandidatePairId; });
    if (!pair) st.forEach(r => { if (r.type === 'candidate-pair' && r.state === 'succeeded' && r.nominated) pair = r.id; });
    const p = by[pair]; if (!p) return null;
    const lc = by[p.localCandidateId], rc = by[p.remoteCandidateId];
    return { rtt: p.currentRoundTripTime != null ? Math.round(p.currentRoundTripTime * 1000) : null, type: (lc && lc.candidateType === 'relay') || (rc && rc.candidateType === 'relay') ? 'relay' : (lc && lc.candidateType) || null };
  } catch { return null; }
}
// Ping de la llamada (como en Discord), cada 3 segundos
setInterval(async () => {
  if (!V.key) return; const ps = [...V.peers.values()].filter(p => p.pc.connectionState === 'connected'); if (!ps.length) { if (V.rtt != null) { V.rtt = null; renderChDock(); } return; }
  const infos = (await Promise.all(ps.map(p => pairInfo(p.pc)))).filter(x => x && x.rtt != null);
  const rtt = infos.length ? Math.max(...infos.map(x => x.rtt)) : null;
  if (rtt !== V.rtt) { const had = V.rtt != null; V.rtt = rtt; const els = document.querySelectorAll('[data-vping]'); if (had && rtt != null && els.length) els.forEach(e => { e.textContent = rtt + ' ms'; e.classList.toggle('bad', rtt > 150); }); else renderVoiceDock(); }
}, 3000);
function callDiagHTML() {
  let d; try { d = JSON.parse(localStorage.getItem('nexo-call-diag') || 'null'); } catch {}
  if (!d || !d.steps || !d.steps.length) return '';
  const last = d.steps[d.steps.length - 1], found = d.steps.find(x => x[0] === 'Otra persona encontrada'), conn = d.steps.find(x => x[0] === 'Voz conectada');
  const took = found && conn ? conn[1] - found[1] : null;
  return `<div class="ch-field"><span>Última llamada</span><div class="vs-diag">${d.steps.map(([n, ms]) => `<div><i></i><b>${esc(n)}</b><em>${(ms / 1000).toFixed(1)} s</em></div>`).join('')}</div>
    <small class="vs-hint">${took != null ? `Conectar la voz tardó ${(took / 1000).toFixed(1)} s${d.type ? ', conexión ' + (CAND[d.type] || d.type) : ''}${d.rtt != null ? ', ping ' + d.rtt + ' ms' : ''}.` : last[0] === 'Voz conectada' ? '' : 'No llegó a conectar la voz.'} Así se ve en qué paso se demora.</small></div>`;
}
// Conexión anticipada: mientras mirás un servidor (o te están llamando), Nexo ya se conecta con los
// que están en la voz, sin audio ni video. Al entrar solo se prende el micrófono: no hay que esperar.
V.warm = new Map(); V.warmFail = new Map();
const WARM_MAX = 8, WARM_IN_MAX = 12;
function warmSig(key, to, data) { const ch = V.chans.get(key); if (ch) ch.send({ type: 'broadcast', event: 'sig', payload: { to, from: C.me.id, warm: true, ...data } }); }
function dropWarm(key, id, tell, failed) {
  const k = key + '|' + id, w = V.warm.get(k); if (!w) return;
  V.warm.delete(k); clearTimeout(w.cqT); clearTimeout(w.wd);
  try { w.pc.close(); } catch {} w.audio.srcObject = null;
  if (failed) V.warmFail.set(k, Date.now());
  if (tell) warmSig(key, id, { bye: true });
}
let warmT = null;
function warmSync() { clearTimeout(warmT); warmT = setTimeout(warmNow, 400); }
function warmNow() {
  if (!C.me) return;
  const want = new Set();
  if (VP.prewarm) for (const key of V.chans.keys()) {
    if (key === V.key) continue;
    for (const id of V.list.get(key) || []) {
      const k = key + '|' + id;
      if (id === C.me.id || want.size >= WARM_MAX || !(V.metas.get(id) || {}).w || Date.now() - (V.warmFail.get(k) || 0) < 60000) continue;
      want.add(k);
    }
  }
  for (const [k, w] of [...V.warm]) if (w.warm.out && !want.has(k)) dropWarm(w.warm.key, k.slice(w.warm.key.length + 1), true);
  for (const k of want) if (!V.warm.has(k)) { const i = k.lastIndexOf('|'); makePeer(k.slice(i + 1), { key: k.slice(0, i), out: true }); }
}
// Del otro lado: alguien que mira se conecta conmigo mientras estoy en la llamada (sin audio todavía)
function warmIn(key, id) {
  if (!VP.prewarm || V.key !== key || [...V.warm.values()].filter(w => !w.warm.out).length >= WARM_IN_MAX) return null;
  return makePeer(id, { key, out: false });
}
function warmLive(key, id) {
  const k = key + '|' + id, w = V.warm.get(k);
  if (!w || !V.stream || !w.tx) { warmSig(key, id, { gone: true }); return; }
  V.warm.delete(k); adoptWarm(id, w);
  // Si no aparece en la lista de la llamada enseguida, se corta: nadie escucha sin figurar
  setTimeout(() => { if (V.peers.get(id) === w && V.key === key && !(V.list.get(key) || []).includes(id)) closePeer(id); }, 6000);
}
function addScreen(peer) {
  const vt = V.screen.getVideoTracks()[0], at = V.screen.getAudioTracks()[0];
  peer.screenSender = peer.pc.addTrack(vt, V.screen);
  if (at) { if (!V.screenAud || V.screenAud.getAudioTracks()[0] !== at) V.screenAud = new MediaStream([at]); peer.screenAudioSender = peer.pc.addTrack(at, V.screenAud); }
}
function adoptWarm(id, w) {
  if (V.peers.has(id)) closePeer(id);
  diag('Conexión lista de antes'); diag('Otra persona encontrada');
  w.warm = null; w.born = Date.now(); V.peers.set(id, w);
  const t = V.stream && V.stream.getAudioTracks()[0]; if (t && w.tx) w.tx.sender.replaceTrack(t).catch(() => {});
  applyVol(w);
  if (w.audio.srcObject) { w.audio.play().catch(() => {}); peerOut(w); meter(id, w.audio.srcObject); }
  if (V.screen) addScreen(w);
  if (V.cam) w.camSender = w.pc.addTrack(V.cam.getVideoTracks()[0], V.cam);
  if (w.pc.connectionState === 'connected') w.pc.onconnectionstatechange(); else w.wd = setTimeout(w.kick, 3500);
}
function makePeer(id, warm) {
  if (!V.stream && !warm) return null;
  if (!warm) diag('Otra persona encontrada');
  const pc = new RTCPeerConnection({ iceServers: ICE, iceCandidatePoolSize: 2, bundlePolicy: 'max-bundle' });
  const peer = { id, pc, audio: new Audio(), queue: [], making: false, ignore: false, polite: C.me.id > id, screenSender: null, camSender: null, born: Date.now(), warm: warm || null };
  peer.sig = d => peer.warm ? warmSig(peer.warm.key, id, d) : sig(id, d);
  peer.audio.autoplay = true; applyVol(peer);
  try { if (VP.output && peer.audio.setSinkId) peer.audio.setSinkId(VP.output); } catch {}
  if (warm) { V.warm.set(warm.key + '|' + id, peer); peer.audio.muted = true; if (warm.out) peer.tx = pc.addTransceiver('audio', { direction: 'sendrecv' }); }
  else {
    V.peers.set(id, peer);
    V.stream.getTracks().forEach(t => pc.addTrack(t, V.stream));
    if (V.screen) addScreen(peer);
    if (V.cam) peer.camSender = pc.addTrack(V.cam.getVideoTracks()[0], V.cam);
  }
  // Los candidatos van en paquetes: menos mensajes, nada se pierde por el límite de envíos
  peer.cq = [];
  pc.onicecandidate = e => { if (!e.candidate) return; peer.cq.push(e.candidate.toJSON()); if (!peer.cqT) peer.cqT = setTimeout(() => { peer.cqT = null; const c = peer.cq.splice(0); if (c.length) peer.sig({ cands: c }); }, 30); };
  pc.ontrack = e => {
    if (e.track.kind === 'audio') {
      const st0 = e.streams[0], m0 = V.metas.get(id) || {};
      const micNow = peer.audio.srcObject && peer.audio.srcObject.getAudioTracks().find(t => t.readyState === 'live');
      if (st0 && (st0.id === m0.saId || st0.id === m0.screenId || st0.getVideoTracks().length || (micNow && micNow !== e.track && !peer.warm && peer.audio.srcObject !== st0))) return screenAudioIn(peer, e.track);
      peer.audio.srcObject = e.streams[0] || new MediaStream([e.track]); if (!peer.warm) { peer.audio.play().catch(() => {}); peerOut(peer); meter(id, peer.audio.srcObject); } return; }
    const s = e.streams[0] || new MediaStream([e.track]);
    const vids = V.videos.get(id) || new Map(); vids.set(s.id, s); V.videos.set(id, vids);
    const gone = () => { const m = V.videos.get(id); if (m && m.get(s.id) === s) { m.delete(s.id); if (V.watching === id && !screenOf(id)) closeStage(); renderVoiceDock(); renderCallView(); } };
    e.track.onended = gone; e.track.onmute = gone; e.track.onunmute = () => { const m = V.videos.get(id) || new Map(); m.set(s.id, s); V.videos.set(id, m); renderVoiceDock(); renderCallView(); };
    renderVoiceDock(); renderCallView();
  };
  pc.oniceconnectionstatechange = () => { if (!peer.warm && pc.iceConnectionState === 'checking') diag('Probando caminos'); };
  pc.onnegotiationneeded = async () => {
    try { peer.making = true; await pc.setLocalDescription(); peer.sig({ sdp: pc.localDescription.toJSON() }); } catch {} finally { peer.making = false; }
  };
  // Vigilante: si no conecta enseguida o se corta, reintenta solo (sin esperar los ~30 s que tarda en "fallar")
  const kick = () => {
    if (V.peers.get(id) !== peer || pc.connectionState === 'connected' || pc.signalingState === 'closed') return;
    // Si se está armando (probando caminos), se le da tiempo: reiniciar ahí lo hace más lento
    const stuck = !pc.remoteDescription || ['disconnected', 'failed'].includes(pc.iceConnectionState) || Date.now() - peer.born > 7000;
    if (!stuck) { peer.wd = setTimeout(kick, 2000); return; }
    peer.tries = (peer.tries || 0) + 1; if (peer.tries > 3) return;
    diag('Reintento ' + peer.tries); try { pc.restartIce(); } catch {} peer.born = Date.now(); peer.wd = setTimeout(kick, 6000);
  };
  peer.kick = kick; if (!warm) peer.wd = setTimeout(kick, 3500);
  pc.onconnectionstatechange = () => {
    if (peer.warm) { if (['failed', 'closed'].includes(pc.connectionState)) dropWarm(peer.warm.key, id, false, true); return; }
    if (pc.connectionState === 'connected') { pc.getSenders().filter(x => x.track && x.track.kind === 'audio').forEach(x => { try { const pr = x.getParameters(); if (!pr.encodings || !pr.encodings.length) pr.encodings = [{}]; pr.encodings[0].maxBitrate = (V.bitrate || 64) * 1000; x.setParameters(pr).catch(() => {}); } catch {} }); clearTimeout(peer.wd); peer.tries = 0; diag('Voz conectada'); pairInfo(pc).then(i => { if (i) { V.rtt = i.rtt; saveDiag({ type: i.type, rtt: i.rtt }); renderChDock(); } else saveDiag(); }); }
    if (pc.iceConnectionState === 'checking') diag('Probando caminos');
    if (pc.connectionState === 'disconnected') { clearTimeout(peer.wd); peer.wd = setTimeout(kick, 2500); }
    if (pc.connectionState === 'failed') { closePeer(id); if (C.me.id < id) setTimeout(() => V.key && (V.list.get(V.key) || []).includes(id) && !V.peers.has(id) && makePeer(id), 1200); }
    renderVoiceDock();
  };
  return peer;
}
function closePeer(id) { const p = V.peers.get(id); if (!p) return; clearTimeout(p.wd); clearTimeout(p.cqT); try { p.pc.close(); } catch {} p.audio.srcObject = null; closeScreenAudio(p); try { if (p.gsrc) p.gsrc.disconnect(); if (p.gain) p.gain.disconnect(); } catch {} V.peers.delete(id); V.meters.delete(id); V.videos.delete(id); if (V.watching === id) closeStage(); renderCallView(); }
function sig(to, data) { const ch = V.chans.get(V.key); if (ch) ch.send({ type: 'broadcast', event: 'sig', payload: { to, from: C.me.id, ...data } }); }
async function onSignal(p, warmKey) {
  const offer = p.sdp && p.sdp.type === 'offer';
  let peer = warmKey ? V.warm.get(warmKey + '|' + p.from) || (!offer && V.key === warmKey ? V.peers.get(p.from) : null) : V.peers.get(p.from);
  if (!peer && offer) peer = warmKey ? warmIn(warmKey, p.from) : makePeer(p.from);
  if (!peer) return;
  const pc = peer.pc;
  try {
    if (p.sdp) {
      const collision = p.sdp.type === 'offer' && (peer.making || pc.signalingState !== 'stable');
      peer.ignore = !peer.polite && collision;
      if (peer.ignore) return;
      await pc.setRemoteDescription(p.sdp);
      if (peer.warm && !peer.tx) { peer.tx = pc.getTransceivers().find(t => t.receiver.track.kind === 'audio'); if (peer.tx) peer.tx.direction = 'sendrecv'; }
      for (const c of peer.queue.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      if (p.sdp.type === 'offer') { await pc.setLocalDescription(); peer.sig({ sdp: pc.localDescription.toJSON() }); }
    } else if (p.cand || p.cands) {
      for (const c of p.cands || [p.cand]) { if (pc.remoteDescription) await pc.addIceCandidate(c).catch(() => {}); else peer.queue.push(c); }
    }
  } catch {}
}
// Qué video es cámara y cuál pantalla: lo dice el aviso de presencia de cada uno
const vidsOf = id => id === C.me.id ? new Map([V.cam && [V.cam.id, V.cam], V.screen && [V.screen.id, V.screen]].filter(Boolean)) : (V.videos.get(id) || new Map());
function camOf(id) { const m = id === C.me.id ? { camId: V.cam && V.cam.id } : V.metas.get(id) || {}; const v = vidsOf(id); return (m.camId && v.get(m.camId)) || (!m.screenId && m.cam && v.size ? [...v.values()][0] : null); }
function screenOf(id) { const m = id === C.me.id ? { screenId: V.screen && V.screen.id } : V.metas.get(id) || {}; const v = vidsOf(id); return (m.screenId && v.get(m.screenId)) || (!m.camId && m.sharing && v.size ? [...v.values()][0] : null); }
// Cámara
async function toggleCam() {
  if (!V.key) return;
  if (V.cam) return stopCam();
  const sid = srvOfVoice(V.key);
  if (sid && !can(P.VIDEO, sid)) return say('No tenés permiso para prender la cámara acá', I.info);
  try { V.cam = await navigator.mediaDevices.getUserMedia({ video: { deviceId: VP.camera ? { ideal: VP.camera } : undefined, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false }); }
  catch { V.cam = null; return say('No pude usar la cámara. Fijate que esté conectada y que no la use otro programa', I.info); }
  const track = V.cam.getVideoTracks()[0]; track.contentHint = 'motion'; track.onended = () => stopCam();
  pushMeta();
  for (const peer of V.peers.values()) peer.camSender = peer.pc.addTrack(track, V.cam);
  sfx('camOn');
  renderVoiceDock(); openCallView();
}
function stopCam(quiet) {
  if (!V.cam) return;
  V.cam.getTracks().forEach(t => t.stop());
  for (const peer of V.peers.values()) if (peer.camSender) { try { peer.pc.removeTrack(peer.camSender); } catch {} peer.camSender = null; }
  V.cam = null;
  if (!quiet) { sfx('camOff'); pushMeta(); renderVoiceDock(); renderCallView(); }
}
// Pantalla compartida: elegís pantalla o ventana con miniaturas
async function pickShare() {
  if (!V.key) return;
  if (V.screen) return stopShare();
  const sid = srvOfVoice(V.key);
  if (sid && !can(P.VIDEO, sid)) return say('No tenés permiso para compartir pantalla acá', I.info);
  let list = [];
  try { list = await api.screenSources(); } catch {}
  if (!list.length) return say('No encontré pantallas para compartir', I.info);
  closePop();
  const bg = document.createElement('div'); bg.className = 'ch-dlg-bg'; bg.id = 'chDlg';
  bg.innerHTML = `<div class="ch-dlg wide"><h3>Compartir pantalla</h3><p class="ch-dlg-p">Elegí qué quieren ver los demás de la llamada.</p>
    <div class="vc-src">${list.map(s => `<button class="vc-src-i" data-vcsrc="${esc(s.id)}"><img src="${s.thumb}" alt=""><span>${s.icon ? `<img src="${s.icon}" alt="">` : ''}${esc(s.name)}</span></button>`).join('')}</div>
    <label class="vc-src-aud"><input type="checkbox" data-vcaud ${VP.shareAudio ? 'checked' : ''}><span>Compartir también el sonido de la PC<small>Juegos, música, videos. Las voces de la llamada no se mandan.</small></span></label>
    <div class="ch-dlg-a"><button type="button" class="btn btn-plain" data-chclose>Cancelar</button></div></div>`;
  document.body.append(bg);
  bg.querySelector('[data-vcaud]').addEventListener('change', e => { VP.shareAudio = e.target.checked; saveVP(); });
  bg.addEventListener('click', async e => {
    if (e.target === bg || e.target.closest('[data-chclose]')) return bg.remove();
    const b = e.target.closest('[data-vcsrc]'); if (!b) return;
    bg.remove(); startShare(b.dataset.vcsrc);
  });
}
async function startShare(sourceId) {
  try {
    await api.screenPick(sourceId);
    const aud = VP.shareAudio ? { restrictOwnAudio: true, echoCancellation: false, noiseSuppression: false, autoGainControl: false } : false;
    try { V.screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: aud }); }
    catch (e) { if (!aud) throw e; V.screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false }); }
  } catch { V.screen = null; return say('No se pudo compartir la pantalla', I.info); }
  const track = V.screen.getVideoTracks()[0];
  track.contentHint = 'detail';
  track.onended = () => stopShare();
  const sat = V.screen.getAudioTracks()[0]; V.screenAud = sat ? new MediaStream([sat]) : null;
  pushMeta();
  for (const peer of V.peers.values()) addScreen(peer);
  renderVoiceDock(); renderCallView(); sfx('shareOn'); say(V.screen.getAudioTracks().length ? 'Estás compartiendo tu pantalla con sonido' : 'Estás compartiendo tu pantalla');
}
function stopShare(quiet) {
  if (!V.screen) return;
  V.screen.getTracks().forEach(t => t.stop());
  for (const peer of V.peers.values()) for (const k of ['screenSender', 'screenAudioSender']) if (peer[k]) { try { peer.pc.removeTrack(peer[k]); } catch {} peer[k] = null; }
  V.screen = null; V.screenAud = null; if (V.watching === C.me.id) closeStage();
  if (!quiet) { sfx('shareOff'); pushMeta(); renderVoiceDock(); renderCallView(); }
}
/* ---------- Franja de llamada en privados y grupos (como Discord) ---------- */
function renderCallStage() {
  const el = $('#chCallStage'); if (!el) return;
  const dmId = C.room && C.room.type === 'dm' ? C.room.id : null, key = dmId && 'vd:' + dmId;
  const inCall = !!key && V.key === key;
  const others = key ? (V.list.get(key) || []).filter(id => id !== C.me.id) : [];
  if (!key || (!inCall && !others.length)) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; el._key = ''; } return; }
  el.hidden = false;
  const ids = inCall ? [C.me.id, ...others] : others;
  const ringing = inCall && V.calling && V.calling.dm === dmId ? V.calling.others.filter(id => !others.includes(id) && !V.calling.declined.has(id)) : [];
  const tiles = [];
  for (const id of ids) { const p = prof(id) || { id, name: '…' }; tiles.push({ id: id + ':cam', p, stream: camOf(id), kind: 'cam' }); const sc = screenOf(id); if (sc) tiles.unshift({ id: id + ':screen', p, stream: sc, kind: 'screen' }); }
  for (const id of ringing) tiles.push({ id: id + ':ring', p: prof(id) || { id, name: '…' }, kind: 'ring' });
  const k = tiles.map(t => t.id + (t.stream ? t.stream.id : '')).join('|') + '#' + inCall;
  if (el._key !== k) {
    el._key = k;
    const bgc = p => p.accent ? `background:${esc(p.accent)}` : `--h:${hue(p.id)}`;
    const tile = t => t.kind === 'screen'
      ? `<div class="cs-tile screen" data-csid="${t.p.id}"><video autoplay playsinline muted></video><button class="cs-watch" data-vcwatch="${t.p.id}">${t.p.id === C.me.id ? 'Ver tu pantalla' : 'Ver transmisión'}</button><span class="cs-name">${vIc.screen}${esc(t.p.name)}</span></div>`
      : `<div class="cs-tile ${t.stream ? 'video' : ''} ${t.kind === 'ring' ? 'ring' : ''}" data-vuser="${t.p.id}" style="${bgc(t.p)}">${t.stream ? `<video autoplay playsinline muted ${t.p.id === C.me.id ? 'class="mirror"' : ''}></video>` : `<span class="cs-av">${avatar(t.p, 'xl')}</span>`}<span class="cs-name">${esc(t.p.name)}${t.kind === 'ring' ? ' · sonando…' : ''}</span><span class="cs-badges"></span></div>`;
    el.innerHTML = `<div class="cs-tiles n${Math.min(tiles.length, 6)}">${tiles.map(tile).join('')}</div><div class="cs-ctl"></div>`;
    el.querySelectorAll('.cs-tile').forEach((d, i) => { const t = tiles[i], v = d.querySelector('video'); if (v && t.stream) { v.srcObject = t.stream; v.play().catch(() => {}); } });
  }
  // Estado (silenciado, ensordecido) y botones: se actualizan sin rehacer los videos
  el.querySelectorAll('.cs-tile').forEach(d => { const id = d.dataset.vuser; if (!id) return; const m = id === C.me.id ? { muted: V.muted, deaf: V.deaf } : V.metas.get(id) || {}; const b = d.querySelector('.cs-badges'); if (b) b.innerHTML = (m.deaf ? `<i title="Ensordecido">${vIc.headOff}</i>` : '') + (m.muted ? `<i title="Silenciado">${vIc.micOff}</i>` : ''); });
  el.querySelector('.cs-ctl').innerHTML = inCall
    ? `<div class="cs-grp"><button class="vc-btn ${V.muted ? 'muted' : ''}" data-vcmute title="${V.muted ? 'Activar micrófono' : 'Silenciar'}">${V.muted ? vIc.micOff : vIc.mic}</button><button class="cs-caret" data-chdev="in" title="Cambiar micrófono">${ic.dn}</button></div>
       <div class="cs-grp"><button class="vc-btn ${V.deaf ? 'muted' : ''}" data-vcdeaf title="${V.deaf ? 'Volver a escuchar' : 'Ensordecer'}">${V.deaf ? vIc.headOff : vIc.head}</button><button class="cs-caret" data-chdev="out" title="Cambiar parlantes o auriculares">${ic.dn}</button></div>
       <button class="vc-btn ${V.cam ? 'on' : ''}" data-vccam title="${V.cam ? 'Apagar cámara' : 'Prender cámara'}">${V.cam ? vIc.cam : vIc.camOff}</button>
       <button class="vc-btn ${V.screen ? 'live' : ''}" data-vcshare title="${V.screen ? 'Dejar de compartir' : 'Compartir pantalla'}">${V.screen ? vIc.screenOff : vIc.screen}</button>
       <button class="vc-btn hang" data-vchang title="Colgar">${vIc.hang}</button>`
    : `<button class="btn btn-primary cs-join" data-chcall="${dmId}">${vIc.phone}Unirse a la llamada</button>`;
}
function openStage(id) {
  const s = screenOf(id); if (!s) return;
  closeStage(); V.watching = id;
  const p = prof(id);
  const el = document.createElement('div'); el.className = 'vc-stage'; el.id = 'vcStage';
  el.innerHTML = `<div class="vc-stage-h">${avatar(p, 'xs')}<b>${esc(p ? p.name : '')}</b><span class="vc-stage-t">${id === C.me.id ? 'Tu pantalla' : 'está compartiendo su pantalla'}</span>${id !== C.me.id && V.peers.get(id) && V.peers.get(id).sa ? `<label class="vc-stage-vol" title="Volumen de la transmisión">${vIc.vol}<input type="range" min="0" max="200" step="5" value="${svolOf(id)}" data-svol="${id}"><em data-svolv="${id}">${svolOf(id)}%</em></label>` : ''}<button class="ch-icon" data-vcfull title="Pantalla completa">${vIc.full}</button><button class="ch-icon" data-vcclose title="Cerrar (Esc)">${ic.x}</button></div><video autoplay playsinline muted></video>`;
  document.body.append(el);
  const v = el.querySelector('video'); v.srcObject = s; v.muted = true; v.play().catch(() => {});
}
function closeStage() { const el = $('#vcStage'); if (el) el.remove(); V.watching = null; }
// Vista de la llamada: todos en cuadritos, con cámara o con su foto
function openCallView() { if (!V.key) return; V.view = true; renderCallView(); }
function closeCallView() { V.view = false; V.focus = null; const el = $('#vcView'); if (el) el.remove(); }
function renderCallView() {
  let el = $('#vcView');
  if (!V.view || !V.key) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'vcView'; el.className = 'vc-view'; document.body.append(el); }
  const people = voicePeople(V.key);
  const tiles = [];
  for (const p of people) {
    tiles.push({ id: p.id + ':cam', p, stream: camOf(p.id), kind: 'cam' });
    const sc = screenOf(p.id); if (sc) tiles.push({ id: p.id + ':screen', p, stream: sc, kind: 'screen' });
  }
  const focus = V.focus && tiles.find(t => t.id === V.focus);
  const key = tiles.map(t => t.id + (t.stream ? t.stream.id : '')).join('|') + '#' + (focus ? focus.id : '');
  if (el._key !== key) {
    el._key = key;
    const tile = t => `<div class="vc-tile ${t.kind} ${t.stream ? 'video' : ''} ${focus && focus.id === t.id ? 'focus' : ''}" data-vtile="${t.id}" data-vuser="${t.p.id}" style="--h:${hue(t.p.id)}">
      ${t.stream ? `<video autoplay playsinline muted ${t.p.id === C.me.id && t.kind === 'cam' ? 'class="mirror"' : ''}></video>` : `<div class="vc-tile-av">${avatar(t.p, 'xl')}</div>`}
      <span class="vc-tile-n">${t.kind === 'screen' ? vIc.screen : ''}${esc(t.p.name)}${t.p.id === C.me.id ? ' (vos)' : ''}${vBadges(t.p.id, true)}</span></div>`;
    el.innerHTML = `<div class="vc-view-h"><span class="vc-sig ok"><i></i><i></i><i></i></span><b>${esc(V.label)}</b><small>${people.length} en la llamada</small><button class="ch-icon" data-vcviewclose title="Achicar">${vIc.min}</button></div>
      <div class="vc-tiles n${Math.min(tiles.length, 9)} ${focus ? 'has-focus' : ''}">${focus ? `<div class="vc-focus">${tile(focus)}</div><div class="vc-strip">${tiles.filter(t => t !== focus).map(tile).join('')}</div>` : tiles.map(tile).join('')}</div>
      <div class="vc-view-ctl">${ctlButtons()}<button class="vc-btn hang" data-vchang title="Colgar">${vIc.hang}</button></div>`;
    el.querySelectorAll('[data-vtile]').forEach(d => { const t = tiles.find(x => x.id === d.dataset.vtile), v = d.querySelector('video'); if (v && t.stream) { v.srcObject = t.stream; v.play().catch(() => {}); } });
  } else {
    el.querySelector('.vc-view-ctl').innerHTML = ctlButtons() + `<button class="vc-btn hang" data-vchang title="Colgar">${vIc.hang}</button>`;
    el.querySelectorAll('[data-vtile]').forEach(d => { const n = d.querySelector('.vc-tile-n'); const id = d.dataset.vuser; n.querySelectorAll('.vc-st').forEach(x => x.remove()); n.insertAdjacentHTML('beforeend', vBadges(id, true)); });
  }
}
const ctlButtons = () => `<button class="vc-btn ${V.muted ? 'muted' : ''}" data-vcmute title="${V.muted ? 'Activar micrófono' : 'Silenciar'}">${V.muted ? vIc.micOff : vIc.mic}</button><button class="vc-btn ${V.deaf ? 'muted' : ''}" data-vcdeaf title="${V.deaf ? 'Volver a escuchar' : 'Ensordecer'}">${V.deaf ? vIc.headOff : vIc.head}</button><button class="vc-btn ${V.cam ? 'on' : ''}" data-vccam title="${V.cam ? 'Apagar cámara' : 'Prender cámara'}">${V.cam ? vIc.cam : vIc.camOff}</button><button class="vc-btn ${V.screen ? 'live' : ''}" data-vcshare title="${V.screen ? 'Dejar de compartir' : 'Compartir pantalla'}">${V.screen ? vIc.screenOff : vIc.screen}</button>`;
// Quién está hablando: mide el volumen de cada voz
function meter(id, stream) {
  try {
    V.ctx = actx();
    const src = V.ctx.createMediaStreamSource(stream), an = V.ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
    V.meters.set(id, { an, buf: new Uint8Array(an.fftSize) });
  } catch {}
}
setInterval(() => {
  if (!V.key) return;
  for (const [id, m] of V.meters) {
    let on;
    if (id === C.me.id) on = V.gateNode && Date.now() - V.gateNode.open < 350 && !V.muted;
    else { m.an.getByteTimeDomainData(m.buf); let s = 0; for (const v of m.buf) s += (v - 128) ** 2; on = Math.sqrt(s / m.buf.length) > 3; }
    document.querySelectorAll(`[data-vuser="${id}"]`).forEach(el => el.classList.toggle('speaking', !!on));
    (V.spk = V.spk || new Set())[on ? 'add' : 'delete'](id);
  }
}, 120);
/* ---------- Panel del juego (Ctrl+Alt+G): llamada y chat ---------- */
let ovLast = '';
function overlaySnap() {
  if (!C.me) return { login: false };
  const vk = V.key, dm = vk && vk.startsWith('vd:') ? C.dms.find(d => d.id === vk.slice(3)) : null;
  const ppl = id => { const p = prof(id) || {}; return { id, name: p.name || 'Alguien', av: p.avatar || null, h: hue(id), spk: !!(V.spk && V.spk.has(id)), muted: id === C.me.id ? V.muted : !!(V.metas.get(id) || {}).muted }; };
  const voice = vk ? { name: dm ? dmName(dm) : voiceKeyName(vk), muted: V.muted, deaf: V.deaf, ptt: pttOn(), ppl: [C.me.id, ...(V.list.get(vk) || []).filter(id => id !== C.me.id)].slice(0, 8).map(ppl) } : null;
  const t = roomTitle(), canSend = C.room && (C.room.type === 'dm' || can(P.SEND)) && !(C.room.type === 'channel' && (C.channels.find(c => c.id === C.room.id) || {}).kind === 'voice');
  const msgs = C.room ? C.msgs.filter(m => !m.thread_of).slice(-6).map(m => { const a = prof(m.author) || {}; return { id: m.id, who: a.name || 'Alguien', av: a.avatar || null, h: hue(m.author), me: m.author === C.me.id, body: (m.body || '').replace(/\*\*|__|~~|\|\||`/g, '').slice(0, 300) || (m.gamecard ? '🎮 Invitó a jugar ' + (m.gamecard.name || '') : m.poll ? '📊 Encuesta' : m.image || m.file ? '📎 Archivo' : m.call ? '📞 Llamada' : ''), at: m.created_at }; }) : [];
  const unread = [...C.unread.entries()].filter(([k, n]) => n > 0 && !isMuted(k)).slice(0, 4).map(([k, n]) => { const d = k.startsWith('dm:') && C.dms.find(x => x.id === k.slice(3)); const c = k.startsWith('ch:') && C.channels.find(x => x.id === k.slice(3)); return { name: d ? dmName(d) : c ? '#' + c.name : 'Canal', n }; });
  return { login: true, voice, room: C.room ? { name: (C.room.type === 'channel' ? '#' : '') + (t.name || ''), canSend } : null, msgs, unread };
}
function pushOverlay() {
  if (!api.ovChatPush) return;
  const v = overlaySnap(), k = JSON.stringify(v);
  if (k !== ovLast) { ovLast = k; api.ovChatPush(v); }
}
setInterval(() => { if (C.me) pushOverlay(); }, 700);
if (api.onOvChatCmd) api.onOvChatCmd(async c => {
  if (!c || !C.me) return;
  if (c.t === 'mute' && V.key) setMute(!V.muted);
  else if (c.t === 'deaf' && V.key) setDeaf(!V.deaf);
  else if (c.t === 'leave' && V.key) leaveVoice();
  else if (c.t === 'send' && C.room && typeof c.body === 'string' && c.body.trim()) {
    const body = c.body.trim().slice(0, 2000), r = C.room;
    if (r.type === 'channel' && !can(P.SEND)) return;
    const { data, error } = await sb.from('messages').insert({ [r.type === 'channel' ? 'channel_id' : 'dm_id']: r.id, author: C.me.id, body }).select().single();
    if (!error && data && C.room === r) { insertMsg(data); markRead(); }
  }
  pushOverlay();
});
function setMute(v) { V.muted = v; if (!v && V.deaf) { V.deaf = false; V.peers.forEach(applyVol); } if (V.stream) V.stream.getAudioTracks().forEach(t => t.enabled = !v); if (VP.sounds) SFX[v ? 'mute' : 'unmute'](); savePrefs(); pushMeta(); renderVoiceDock(); renderMeBar(); renderCallView(); }
function setDeaf(v) { V.deaf = v; V.peers.forEach(applyVol); V.muted = v ? true : false; if (V.stream) V.stream.getAudioTracks().forEach(t => t.enabled = !V.muted); if (VP.sounds) SFX[v ? 'deaf' : 'undeaf'](); savePrefs(); pushMeta(); renderVoiceDock(); renderMeBar(); renderCallView(); }
// Sonidos cortitos (hechos acá, sin archivos)
function note(freqs, len = .16, vol = .1, type = 'sine', gap = .8) { try { V.ctx = actx(); const t0 = V.ctx.currentTime; freqs.forEach((f, i) => { const o = V.ctx.createOscillator(), g = V.ctx.createGain(), t = t0 + i * len * gap; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(V.ctx.destination); o.start(t); o.stop(t + len + .02); }); } catch {} }
const blip = up => VP.sounds && note(up ? [523, 784] : [659, 440], .14);
// Sonidos de cosas que pasan, para no tener que adivinar
const SFX = {
  shareOn: () => note([523, 659, 784, 1047], .13, .07, 'triangle', .6),   // alguien empezó a transmitir: sube
  shareOff: () => note([1047, 784, 523], .12, .06, 'triangle', .6),        // dejó de transmitir: baja
  camOn: () => note([784, 1175], .1, .05, 'triangle', .7),
  camOff: () => note([1175, 784], .09, .045, 'triangle', .7),
  friendReq: () => note([659, 988, 1319], .14, .06, 'sine', .55),          // te mandaron una solicitud
  mute: () => note([620, 440], .09, .075, 'triangle', .75),               // silenciarse: baja
  unmute: () => note([440, 620], .09, .075, 'triangle', .75),             // volver a hablar: sube
  deaf: () => note([520, 390, 290], .09, .075, 'triangle', .75),
  undeaf: () => note([290, 390, 520], .09, .075, 'triangle', .75),
  otherMute: () => note([520, 390], .07, .035, 'triangle', .75),          // los demás: más bajito
  otherUnmute: () => note([390, 520], .07, .035, 'triangle', .75),
  otherDeaf: () => note([440, 330, 250], .07, .035, 'triangle', .75),
  otherUndeaf: () => note([250, 330, 440], .07, .035, 'triangle', .75),
  friendOk: () => note([523, 659, 784, 1047], .16, .06, 'sine', .45),      // aceptaron tu solicitud
};
const sfx = k => { if (VP.sounds && C.me && C.me.status !== 'dnd' && SFX[k]) SFX[k](); };
const ping = () => { if (VP.sounds && C.me && C.me.status !== 'dnd') note([880, 1175], .12, .06); };
function startTone() { stopTone(); let n = 0; const beep = () => { note(n++ % 2 ? [784, 659] : [659, 784], .18, .08); }; beep(); V.tone = setInterval(beep, 1600); }
function stopTone() { clearInterval(V.tone); V.tone = null; }
// Timbre: cada uno escucha su propio canal para que le puedan llamar
function listenRing() {
  if (V.ring) sb.removeChannel(V.ring);
  V.ring = sb.channel('nexo-ring-' + C.me.id).on('broadcast', { event: 'ring' }, async ({ payload: p }) => {
    if (!p) return;
    if (p.kind === 'call') { if (V.key === 'vd:' + p.dm) return; await loadProfiles([p.from]); if (!C.dms.some(d => d.id === p.dm)) await loadDms(); V.incoming = p; if (C.me.status !== 'dnd') startTone(); renderIncoming(); clearTimeout(V.incT); V.incT = setTimeout(() => { if (V.incoming && V.incoming.dm === p.dm) { V.incoming = null; stopTone(); renderIncoming(); } }, 35000);
      voiceChan('vd:' + p.dm); // se prepara la sala para que atender sea instantáneo
      try { const a = prof(p.from); new Notification((a ? a.name : 'Alguien') + (p.cam ? ' te hace una videollamada' : ' te está llamando'), { body: 'Abrí Nexo para atender' }); } catch {} }
    else if (p.kind === 'cancel') { if (V.incoming && V.incoming.dm === p.dm) { V.incoming = null; stopTone(); renderIncoming(); } }
    else if (p.kind === 'decline') { if (V.calling && V.calling.dm === p.dm) { const a = prof(p.from); say(`${a ? a.name : 'La otra persona'} no puede atender ahora`, I.info); V.calling.declined.add(p.from); if (V.calling.declined.size >= V.calling.others.length) { stopTone(); V.calling = null; leaveVoice(); } } }
  }).subscribe();
}
function ringSend(to, kind, extra) {
  const c = sb.channel('nexo-ring-' + to);
  c.subscribe(s => { if (s === 'SUBSCRIBED') { c.send({ type: 'broadcast', event: 'ring', payload: { kind, from: C.me.id, ...extra } }); setTimeout(() => sb.removeChannel(c), 2500); } });
}
async function callDm(dmId, cam) {
  const d = C.dms.find(x => x.id === dmId); if (!d) return;
  if (V.key === 'vd:' + dmId) return openCallView();
  const others = dmOthers(d), g = isGroup(d), p = !g && prof(d.other);
  if (!others.length) return say('No hay nadie más en este grupo', I.info);
  // Si ya hay una llamada con gente adentro, entrás sin hacer sonar a nadie
  const ongoing = C.msgs.some(m => m.dm_id === dmId && callLive(m)) && (V.list.get('vd:' + dmId) || []).some(id => others.includes(id));
  if (!ongoing) {
    others.forEach(id => ringSend(id, 'call', { dm: dmId, cam: !!cam })); startTone(); // suena del otro lado mientras acá se prende el micrófono
    V.calling = { dm: dmId, others, declined: new Set(), t: setTimeout(() => { if (V.calling && V.calling.dm === dmId) { say(g ? 'Nadie atendió' : `${p ? p.name : 'La otra persona'} no atendió`, I.info); leaveVoice(); } }, 35000) };
  }
  await joinVoice('vd:' + dmId, dmName(d) || 'Llamada', cam);
  if (V.key !== 'vd:' + dmId) { stopTone(); if (V.calling) clearTimeout(V.calling.t); V.calling = null; return; }
  if (V.calling && (V.list.get(V.key) || []).some(id => others.includes(id))) { stopTone(); clearTimeout(V.calling.t); V.calling = null; }
  renderVoiceDock();
}
function renderIncoming() {
  let el = $('#vcIn');
  if (!V.incoming) { if (el) el.remove(); return; }
  const a = prof(V.incoming.from), gd = C.dms.find(x => x.id === V.incoming.dm), g = isGroup(gd);
  if (!el) { el = document.createElement('div'); el.id = 'vcIn'; el.className = 'vc-in'; document.body.append(el); }
  el.innerHTML = `<div class="vc-in-ring">${g ? dmIcon(gd, 'lg') : avatar(a, 'lg')}</div><b>${esc(g ? dmName(gd) : a ? a.name : 'Alguien')}</b><small>${g ? `${esc(a ? a.name : 'Alguien')} llama al grupo…` : V.incoming.cam ? 'te hace una videollamada…' : 'te está llamando…'}</small>
    <div class="vc-in-a"><button class="vc-btn hang" data-vcdecline title="Rechazar">${vIc.hang}</button><button class="vc-btn ok" data-vcaccept title="Atender con voz">${vIc.phone}</button><button class="vc-btn ok" data-vcaccept="cam" title="Atender con cámara">${vIc.cam}</button></div>`;
}
function voicePeople(key) { return (V.list.get(key) || []).map(prof).filter(Boolean); }
const vBadges = (id, noLive) => { const m = id === C.me.id && V.key ? myMeta() : V.metas.get(id) || {}; return (m.deaf ? `<i class="vc-st">${vIc.headOff}</i>` : m.muted ? `<i class="vc-st">${vIc.micOff}</i>` : '') + (m.cam && !noLive ? `<i class="vc-st cam">${vIc.cam}</i>` : '') + (m.sharing && !noLive ? '<i class="vc-live">EN VIVO</i>' : ''); };
function renderVoiceDock() {
  renderChDock(); renderCallStage();
  let el = $('#vcDock');
  if (!V.key) { if (el) el.remove(); document.body.classList.remove('in-call'); if (window.syncTray) syncTray(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'vcDock'; el.className = 'vc-dock'; (window.nxTray ? nxTray() : document.body).prepend(el); }
  document.body.classList.add('in-call');
  const people = voicePeople(V.key), alone = people.length <= 1;
  const connected = [...V.peers.values()].some(p => p.pc.connectionState === 'connected');
  const state = V.calling ? 'Llamando…' : alone ? 'Esperando a alguien' : connected ? 'Voz conectada' : 'Conectando…';
  const shares = people.filter(p => p.id !== C.me.id && screenOf(p.id));
  const cams = people.filter(p => p.id !== C.me.id && camOf(p.id));
  const ok = state === 'Voz conectada', ping = ok && V.rtt != null ? V.rtt : null;
  patch(el, `<div class="vc-top ${ok ? 'ok' : alone || V.calling ? 'wait' : 'conn'}"><span class="vc-sig ${ok ? 'ok' : ''}"><i></i><i></i><i></i></span><div><b>${esc(state)}</b><small><span>${esc(V.label)}</span>${ping != null ? `<em data-vping class="${ping > 150 ? 'bad' : ''}">${ping} ms</em>` : ''}</small></div><button class="ch-icon vc-open" data-vcopen title="Abrir llamada">${vIc.grid}</button><button class="ch-icon vc-hang" data-vchang title="Colgar">${vIc.hang}</button></div>
    <div class="vc-ppl">${people.map(p => `<span class="vc-p" data-vuser="${p.id}" title="${esc(p.name)}">${avatar(p, 'sm')}${vBadges(p.id)}</span>`).join('')}</div>
    ${shares.map(p => `<button class="vc-watch" data-vcwatch="${p.id}">${vIc.screen}<span><b>${esc(p.name)}</b> comparte su pantalla</span><em>Ver</em></button>`).join('')}
    ${cams.length && !V.view ? `<button class="vc-watch" data-vcopen>${vIc.cam}<span><b>${esc(cams.map(p => p.name).slice(0, 2).join(', '))}</b> ${cams.length > 1 ? 'tienen' : 'tiene'} la cámara prendida</span><em>Ver</em></button>` : ''}
    ${V.screen ? `<button class="vc-watch mine" data-vcwatch="${C.me.id}">${vIc.screen}<span>Estás compartiendo tu pantalla</span><em>Ver</em></button>` : ''}
    <div class="vc-ctl">${ctlButtons()}</div>`);
  renderCallView(); if (window.syncTray) syncTray();
}
function renderMeBar() {
  document.querySelectorAll('.ch-me [data-vcmute]').forEach(b => { b.classList.toggle('muted', V.muted); b.innerHTML = V.muted ? vIc.micOff : vIc.mic; b.title = V.muted ? 'Activar micrófono' : 'Silenciar micrófono'; });
  document.querySelectorAll('.ch-me [data-vcdeaf]').forEach(b => { b.classList.toggle('muted', V.deaf); b.innerHTML = V.deaf ? vIc.headOff : vIc.head; b.title = V.deaf ? 'Volver a escuchar' : 'Ensordecer'; });
}
// Volumen de cada persona (clic derecho en alguien de la llamada)
function setUserVol(id, v) { VP.vols[id] = v; saveVP(); const p = V.peers.get(id); if (p) applyVol(p); document.querySelectorAll(`[data-uvolv="${id}"]`).forEach(e => e.textContent = v + '%'); }
// El audio de cada persona pasa por su propio control de volumen (deja subir hasta 200%).
// El reproductor queda prendido pero mudo: Chromium necesita que exista para que suene el audio que llega.
const outCtx = () => { if (!V.out) { V.out = new AudioContext({ latencyHint: 'interactive' }); if (VP.output && V.out.setSinkId) V.out.setSinkId(VP.output).catch(() => {}); } if (V.out.state === 'suspended') V.out.resume().catch(() => {}); return V.out; };
function peerOut(peer) {
  const st = peer.audio.srcObject; if (!st || !st.getAudioTracks().length) return applyVol(peer);
  try {
    const ctx = outCtx();
    if (peer.gsrcStream !== st) { try { if (peer.gsrc) peer.gsrc.disconnect(); } catch {} peer.gsrc = ctx.createMediaStreamSource(st); peer.gsrcStream = st; if (!peer.gain) { peer.gain = ctx.createGain(); peer.gain.connect(ctx.destination); } peer.gsrc.connect(peer.gain); }
  } catch { peer.gain = null; }
  applyVol(peer);
}
function screenAudioIn(peer, track) {
  closeScreenAudio(peer);
  const el = new Audio(); el.muted = true; el.srcObject = new MediaStream([track]); el.play().catch(() => {});
  const sa = peer.sa = { el, track };
  try { const ctx = outCtx(); sa.src = ctx.createMediaStreamSource(el.srcObject); sa.gain = ctx.createGain(); sa.src.connect(sa.gain).connect(ctx.destination); }
  catch { sa.gain = null; el.muted = false; }
  track.addEventListener('ended', () => { if (peer.sa === sa) closeScreenAudio(peer); });
  applyVol(peer); renderVoiceDock();
}
function closeScreenAudio(peer) {
  const sa = peer.sa; if (!sa) return; peer.sa = null;
  try { sa.el.srcObject = null; if (sa.src) sa.src.disconnect(); if (sa.gain) sa.gain.disconnect(); } catch {}
}
function setStreamVol(id, v) { VP.svols[id] = v; saveVP(); const p = V.peers.get(id); if (p) applyVol(p); document.querySelectorAll(`[data-svolv="${id}"]`).forEach(e => e.textContent = v + '%'); }
const svolOf = id => VP.svols[id] == null ? 100 : VP.svols[id];
function applyVol(peer) {
  if (peer.sa) { const sv = Math.max(0, Math.min(200, svolOf(peer.id))) / 100, soff = V.deaf || V.testing || !!peer.warm; if (peer.sa.gain) peer.sa.gain.gain.setTargetAtTime(soff ? 0 : sv, peer.sa.gain.context.currentTime, .015); else { peer.sa.el.muted = soff; peer.sa.el.volume = Math.min(1, sv); } }
  const v = Math.max(0, Math.min(200, VP.vols[peer.id] == null ? 100 : VP.vols[peer.id])) / 100, off = V.deaf || V.testing || !!peer.warm;
  if (peer.gain) { peer.audio.muted = true; peer.gain.gain.setTargetAtTime(off ? 0 : v, peer.gain.context.currentTime, .015); }
  else { peer.audio.muted = off; peer.audio.volume = Math.min(1, v); }
}

/* ---------- Ajustes de voz, video y chat ---------- */
async function voiceSettings() {
  closePop();
  let devs = []; try { devs = await navigator.mediaDevices.enumerateDevices(); } catch {}
  const opt = (kind, cur) => `<option value="">Predeterminado de Windows</option>` + devs.filter(d => d.kind === kind && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications').map(d => `<option value="${esc(d.deviceId)}" ${cur === d.deviceId ? 'selected' : ''}>${esc(d.label || 'Dispositivo')}</option>`).join('');
  const bg = dialog('Voz, video y chat', `<div class="vs">
    <div class="ch-row2"><label class="ch-field"><span>Micrófono</span><select name="in">${opt('audioinput', VP.input)}</select></label><label class="ch-field"><span>Parlantes o auriculares</span><select name="out">${opt('audiooutput', VP.output)}</select></label></div>
    <div class="ch-field"><span>Modo de entrada</span>
      <div class="ch-dlg-tabs vs-mode"><label><input type="radio" name="mode" value="vad" ${VP.mode !== 'ptt' ? 'checked' : ''}><span>Detección de voz</span></label><label><input type="radio" name="mode" value="ptt" ${VP.mode === 'ptt' ? 'checked' : ''}><span>Pulsar para hablar</span></label></div>
      <div class="vs-ptt" ${VP.mode === 'ptt' ? '' : 'hidden'}>
        <div class="ss-perm slim"><div><b>Tecla</b><small>Mientras la tenés apretada, te escuchan. Anda aunque estés adentro del juego. Puede ser una tecla o un botón del mouse.</small></div><button type="button" class="hk-keys vs-pttkey" data-pttrec>${VP.pttKey ? `<kbd>${esc(VP.pttKey.name)}</kbd>` : '<span class="hk-off">Elegir tecla</span>'}</button></div>
        <label class="ss-perm slim"><div><b>Soltar con retraso</b><small>Sigue abierto un ratito después de soltar, para no cortar la última palabra</small></div><span class="vs-delay"><input type="range" name="pttDelay" min="0" max="1000" step="20" value="${VP.pttDelay}"><output>${VP.pttDelay} ms</output></span></label>
      </div></div>
    <div class="ch-field vs-sens" ${VP.mode === 'ptt' ? 'hidden' : ''}><span>Nivel del micrófono</span>
      <div class="vs-meter auto nolimit"><div class="vs-lvl" id="vsLvl"></div></div>
      <small class="vs-hint">La barra se mueve cuando hablás. Se manda todo lo que capta tu micrófono, sin límite ni cortes. El ruido de fondo lo sacan las opciones de abajo.</small></div>
    ${callDiagHTML()}
    <div class="vs-test"><button type="button" class="btn btn-plain sm" data-vstest>${vIc.mic}Probar micrófono</button><small>Te escuchás a vos mismo para ver cómo sonás. Mientras probás, la llamada se silencia sola.</small></div>
    <div class="ch-field"><span>Procesamiento de voz</span>
      <label class="ss-perm slim"><div><b>Supresión de ruido con IA <i class="vs-new">IA</i></b><small>Saca el teclado, el mouse, ventiladores y voces de fondo (DeepFilterNet 3). Corre en tu PC y usa un poco de procesador</small></div><input type="checkbox" class="sw" name="rnn" ${VP.rnn ? 'checked' : ''}></label>
      <label class="ss-perm slim vs-nslvl"><div><b>Cuánto ruido sacar <em data-nslvl>${VP.nsLevel}</em></b><small>Más alto saca más ruido de fondo. Si te corta la voz, bajalo</small></div><input type="range" name="nsLevel" min="20" max="100" step="5" value="${VP.nsLevel}"></label>
      <label class="ss-perm slim"><div><b>Supresión de ruido</b><small>La de Windows y Chrome: saca ruido parejo como el ventilador</small></div><input type="checkbox" class="sw" name="ns" ${VP.ns ? 'checked' : ''}></label>
      <label class="ss-perm slim"><div><b>Cancelación de eco</b><small>Que no se escuche lo que sale de tus parlantes</small></div><input type="checkbox" class="sw" name="ec" ${VP.ec ? 'checked' : ''}></label>
      <label class="ss-perm slim"><div><b>Volumen automático</b><small>Sube o baja tu voz para que se escuche pareja</small></div><input type="checkbox" class="sw" name="agc" ${VP.agc ? 'checked' : ''}></label></div>
    <div class="ch-row2"><label class="ch-field"><span>Cámara</span><select name="cam">${opt('videoinput', VP.camera)}</select></label><div class="vs-cam"><video id="vsCam" muted playsinline></video><button type="button" class="btn btn-plain sm" data-vscam>${vIc.cam}Ver cámara</button></div></div>
    <div class="ch-field"><span>Chat</span>
      <label class="ss-perm slim"><div><b>Sonidos</b><small>Mensajes, llamadas, pantalla y cámara compartida, solicitudes de amistad</small></div><input type="checkbox" class="sw" name="snd" ${VP.sounds ? 'checked' : ''}></label>
      <label class="ss-perm slim"><div><b>Entrar a la voz al instante</b><small>Mientras mirás un servidor, Nexo ya se conecta (sin audio) con los que están en la voz. Ellos pueden ver tu IP, como en cualquier llamada</small></div><input type="checkbox" class="sw" name="prewarm" ${VP.prewarm ? 'checked' : ''}></label>
      <label class="ss-perm slim"><div><b>Mostrar lo que escucho</b><small>Tus amigos ven la canción de Spotify o YouTube Music</small></div><input type="checkbox" class="sw" name="showListen" ${VP.showListen ? 'checked' : ''}></label>
      <label class="ss-perm slim"><div><b>Mostrar lo que miro</b><small>Tus amigos ven el título de lo que mirás en YouTube, Twitch, Netflix y otros. Solo el título, nunca otras pestañas</small></div><input type="checkbox" class="sw" name="showWatch" ${VP.showWatch ? 'checked' : ''}></label>
      <label class="ss-perm slim"><div><b>Modo compacto</b><small>Entran más mensajes: sin fotos de perfil y cada mensaje en una línea</small></div><input type="checkbox" class="sw" name="compact" ${localStorage.getItem('nexo-chat-compact') ? 'checked' : ''}></label>
      ${localStorage.getItem('nexo-giphy') ? `<div class="ss-perm slim"><div><b>GIFs de GIPHY</b><small>Estás usando tu propia clave</small></div><button type="button" class="btn btn-plain sm" data-gifreset>Usar la de Nexo</button></div>` : ''}
      <div class="ss-perm slim"><div><b>Emojis propios</b><small>Poné imágenes PNG en la carpeta <code>emoji\\chat</code> de los datos de Nexo (por ejemplo 1f602.png) y se usan en vez de los emojis normales. Hay ${Object.keys(C.emo).length} cargados.</small></div></div></div>
  </div>`, 'Guardar', f => {
    const changed = VP.input !== f.in.value || VP.ns !== f.ns.checked || VP.ec !== f.ec.checked || VP.agc !== f.agc.checked || VP.rnn !== f.rnn.checked || (f.rnn.checked && VP.nsLevel !== Number(f.nsLevel.value));
    const mode = f.mode.value === 'ptt' && pttPick ? 'ptt' : 'vad';
    if (f.mode.value === 'ptt' && !pttPick) say('Para pulsar para hablar elegí una tecla. Quedó en detección de voz', I.info);
    Object.assign(VP, { input: f.in.value, output: f.out.value, camera: f.cam.value, ns: f.ns.checked, ec: f.ec.checked, agc: f.agc.checked, sounds: f.snd.checked, rnn: f.rnn.checked, nsLevel: Number(f.nsLevel.value), mode, pttKey: pttPick, pttDelay: Number(f.pttDelay.value), showListen: f.showListen.checked, showWatch: f.showWatch.checked, prewarm: f.prewarm.checked }); saveVP(); warmSync();
    syncPtt(); lastMedia = '-'; trackMedia();
    V.peers.forEach(p => { try { if (p.audio.setSinkId) p.audio.setSinkId(VP.output || ''); } catch {} }); try { if (V.out && V.out.setSinkId) V.out.setSinkId(VP.output || '').catch(() => {}); } catch {}
    if (f.compact.checked) localStorage.setItem('nexo-chat-compact', '1'); else localStorage.removeItem('nexo-chat-compact');
    const app = document.querySelector('.ch-app'); if (app) app.classList.toggle('compact', f.compact.checked);
    if (changed && V.key) restartMic();
    say('Ajustes guardados');
  }, 'wide');
  // Medidor en vivo
  const f = bg.querySelector('form'); let test = null, echo = null, cam = null, pttPick = VP.pttKey;
  const hush = on => { V.testing = on; V.peers.forEach(applyVol); };
  f.addEventListener('input', e => { if (e.target.name === 'pttDelay') e.target.nextElementSibling.textContent = e.target.value + ' ms'; });
  f.addEventListener('change', e => { if (e.target.name === 'mode') { const ptt = e.target.value === 'ptt'; f.querySelector('.vs-ptt').hidden = !ptt; f.querySelector('.vs-sens').hidden = ptt; } });
  // Elegir la tecla de pulsar para hablar (tecla o botón del mouse)
  const MB = { 1: [4, 'Botón del medio'], 3: [5, 'Botón lateral de atrás'], 4: [6, 'Botón lateral de adelante'] };
  const keyName = e => ({ ' ': 'Espacio', Control: 'Ctrl', CapsLock: 'Bloq Mayús', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Tab: 'Tab', Enter: 'Enter', Backspace: 'Borrar', Delete: 'Supr' })[e.key] || (/^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : /^Digit\d$/.test(e.code) ? e.code.slice(5) : /^Numpad/.test(e.code) ? 'Num ' + e.code.slice(6) : e.key.length === 1 ? e.key.toUpperCase() : e.key);
  bg.addEventListener('click', e => {
    const b = e.target.closest('[data-pttrec]'); if (!b || b.classList.contains('rec')) return;
    b.classList.add('rec'); b.innerHTML = '<span class="hk-wait">Apretá una tecla o un botón del mouse<small>Esc para cancelar</small></span>';
    const done = v => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('mousedown', onMouse, true); b.classList.remove('rec'); if (v) pttPick = v; b.innerHTML = pttPick ? `<kbd>${esc(pttPick.name)}</kbd>` : '<span class="hk-off">Elegir tecla</span>'; };
    const onKey = ev => { ev.preventDefault(); ev.stopPropagation(); if (ev.key === 'Escape') return done(null); if (!ev.keyCode || ev.keyCode === 91 || ev.keyCode === 92) return; done({ vk: ev.keyCode, name: keyName(ev) }); };
    const onMouse = ev => { if (!MB[ev.button]) return; ev.preventDefault(); ev.stopPropagation(); done({ vk: MB[ev.button][0], name: MB[ev.button][1] }); };
    setTimeout(() => { window.addEventListener('keydown', onKey, true); window.addEventListener('mousedown', onMouse, true); }, 0);
  });
  const stopAll = () => { [test, cam].forEach(s => s && s.getTracks().forEach(t => t.stop())); if (echo) { echo.pause(); echo.srcObject = null; hush(false); } clearInterval(tick); };
  try { test = await navigator.mediaDevices.getUserMedia({ audio: { ...audioConstraints(), deviceId: f.in.value ? { exact: f.in.value } : undefined } }); } catch {}
  let an, buf = new Float32Array(1024), gst = { floor: -70 }, open = 0;
  const hook = () => { try { V.ctx = actx(); an = V.ctx.createAnalyser(); an.fftSize = 1024; V.ctx.createMediaStreamSource(test).connect(an); } catch {} };
  if (test) hook();
  const tick = setInterval(() => {
    if (!document.body.contains(bg)) return stopAll();
    if (!an) return; const db = micDb(an, buf);
    const th = gateTh(db, gst);
    if (db >= th) open = Date.now();
    const el = $('#vsLvl'); if (el) { el.style.width = (db + 100) + '%'; el.classList.toggle('open', Date.now() - open < GATE_HOLD); }
  }, 40);
  f.addEventListener('change', async e => {
    if (['in', 'ns', 'ec', 'agc'].includes(e.target.name)) { if (test) test.getTracks().forEach(t => t.stop()); try { test = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: f.in.value ? { exact: f.in.value } : undefined, noiseSuppression: f.ns.checked, echoCancellation: f.ec.checked, autoGainControl: f.agc.checked } }); hook(); if (echo) echo.srcObject = test; } catch {} }
    if (e.target.name === 'out' && echo && echo.setSinkId) echo.setSinkId(f.out.value || '').catch(() => {});
  });
  bg.addEventListener('click', async e => {
    if (e.target.closest('[data-vstest]')) { const b = e.target.closest('[data-vstest]'); if (echo) { echo.pause(); echo.srcObject = null; echo = null; hush(false); b.innerHTML = `${vIc.mic}Probar micrófono`; return; } if (!test) return say('No pude usar el micrófono', I.info); echo = new Audio(); echo.srcObject = test; if (f.out.value && echo.setSinkId) echo.setSinkId(f.out.value).catch(() => {}); echo.play(); hush(true); b.innerHTML = `${ic.x}Dejar de probar`; return; }
    if (e.target.closest('[data-vscam]')) { const v = $('#vsCam'); if (cam) { cam.getTracks().forEach(t => t.stop()); cam = null; v.srcObject = null; v.parentElement.classList.remove('on'); return; } try { cam = await navigator.mediaDevices.getUserMedia({ video: { deviceId: f.cam.value ? { exact: f.cam.value } : undefined } }); v.srcObject = cam; v.play(); v.parentElement.classList.add('on'); } catch { say('No pude usar la cámara', I.info); } return; }
    if (e.target.closest('[data-gifreset]')) { localStorage.removeItem('nexo-giphy'); e.target.closest('.ss-perm').remove(); say('Listo, usás la clave de Nexo'); }
  });
}
async function restartMic() {
  try {
    const old = [V.stream, V.raw]; const s = await openMic(); V.stream = s;
    const t = s.getAudioTracks()[0]; t.enabled = !V.muted;
    for (const p of V.peers.values()) { const snd = p.pc.getSenders().find(x => x.track && x.track.kind === 'audio'); if (snd) await snd.replaceTrack(t); }
    old.forEach(x => x && x.getTracks().forEach(tr => tr.stop())); meter(C.me.id, V.raw);
  } catch { say('No pude cambiar el micrófono', I.info); }
}
document.addEventListener('click', e => {
  const q = s => e.target.closest(s);
  if (q('[data-vcmute]')) return setMute(!V.muted);
  if (q('[data-vcdeaf]')) return setDeaf(!V.deaf);
  if (q('[data-vchang]')) { stopTone(); return leaveVoice(); }
  if (q('[data-vcshare]')) return pickShare();
  if (q('[data-vccam]')) return toggleCam();
  if (q('[data-vcopen]') || q('[data-pfcall]')) { closePop(); return openCallView(); }
  if (q('[data-vcviewclose]')) return closeCallView();
  let t = q('[data-vtile]'); if (t) { V.focus = V.focus === t.dataset.vtile ? null : t.dataset.vtile; return renderCallView(); }
  let w = q('[data-vcwatch]'); if (w) return openStage(w.dataset.vcwatch);
  if (q('[data-vcclose]')) return closeStage();
  if (q('[data-vcfull]')) { const v = $('#vcStage'); return document.fullscreenElement ? document.exitFullscreen() : v.requestFullscreen(); }
  if ((t = q('[data-vcaccept]'))) { const p = V.incoming; V.incoming = null; stopTone(); renderIncoming(); setTab('chat'); openRoom({ type: 'dm', id: p.dm }); const a = prof(p.from), gd = C.dms.find(x => x.id === p.dm); return joinVoice('vd:' + p.dm, isGroup(gd) ? dmName(gd) : a ? a.name : 'Llamada', t.dataset.vcaccept === 'cam'); }
  if (q('[data-vcdecline]')) { const p = V.incoming; V.incoming = null; stopTone(); renderIncoming(); return ringSend(p.from, 'decline', { dm: p.dm }); }
  const b = q('[data-chcall]'); if (b) return callDm(b.dataset.chcall, b.dataset.cam === '1');
  const vc = q('[data-chvoicech]'); if (vc && !q('[data-chedch]')) { const k = 'vc:' + vc.dataset.chvoicech; return V.key === k ? openCallView() : joinVoice(k, voiceKeyName(k)); }
  const v = q('[data-chvoice]'); if (v) { const s = C.servers.find(x => x.id === v.dataset.chvoice); return V.key === 'vs:' + s.id ? openCallView() : joinVoice('vs:' + s.id, 'Sala de voz · ' + s.name); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#vcStage') && !document.fullscreenElement) closeStage(); });

/* ---------- Clics ---------- */
document.addEventListener('click', async e => {
  const t = e.target;
  if (!t.closest('#chPop') && !t.closest('[data-chpick],[data-chemoji],[data-chgif],[data-chuser],[data-chplus],[data-chmepop],[data-chsrvmenu],[data-ssgive],[data-chfriendmenu],[data-pfmore],[data-chdev],[data-chgroupmenu],[data-chpins],[data-chbell],[data-chsrvnotif],#chSearch')) closePop();
  if (!t.closest('#chatView, #chPop, #chDlg, #chSet')) return;
  const q = s => t.closest(s);
  let b;
  if (q('#chJoin')) return login($('#chName').value);
  if (q('#chRetry')) { C.err = ''; C.started = false; return start(); }
  if (q('[data-chback]')) return navGo(-1);
  if (q('[data-chfwd]')) return navGo(1);
  if ((b = q('[data-chdev]'))) return $('#chPop .ch-ctx.dev') ? closePop() : devMenu(b.dataset.chdev, b);
  if ((b = q('[data-chsetdev]'))) return setDevice(b.dataset.chsetdev, b.dataset.id);
  if (q('[data-chnewgroup]')) return groupDialog(null);
  if (q('[data-chgroupadd]')) { const d = curDm(); return isGroup(d) ? groupDialog(d) : groupDialog(null, d ? [d.other] : []); }
  if ((b = q('[data-chgroupmenu]'))) { const d = curDm(); if ($('#chPop .ch-ctx.grp')) return closePop(); return popup(`<div class="ch-ctx grp"><button data-chgroupadd>${ic.addu}Sumar amigos</button><button data-chgroupedit>${ic.edit}Editar grupo (foto y nombre)</button><div class="pf-sep"></div><button class="danger" data-chgroupleave>${ic.out}Salir del grupo</button></div>`, b); }
  if (q('[data-chgroupname]') || q('[data-chgroupedit]')) { closePop(); const d = curDm(); if (isGroup(d)) return groupEditDialog(d); return; }
  if (q('[data-chgroupicon]')) { closePop(); return groupIcon(curDm()); }
  if (q('[data-chgroupnoicon]')) { closePop(); const d = curDm(); const { error } = await sb.rpc('group_edit', { p_dm: d.id, p_name: d.name || '', p_icon: '' }); if (error) return oops('No se pudo', error); await loadDms(); renderSide(); return renderHeader(); }
  if (q('[data-chgroupleave]')) { closePop(); return leaveGroup(curDm()); }
  if ((b = q('[data-chgroupkick]'))) { e.stopPropagation(); const d = curDm(), p = prof(b.dataset.chgroupkick); if (!await askConfirm('Sacar del grupo', `¿Sacar a <b>${esc(p ? p.name : '')}</b> de <b>${esc(dmName(d))}</b>?`, 'Sacar')) return; const { error } = await sb.rpc('group_kick', { p_dm: d.id, p_user: b.dataset.chgroupkick }); if (error) return oops('No se pudo', error); await loadDms(); renderSide(); renderHeader(); return renderMembers(); }
  if ((b = q('[data-chpins]'))) return $('#chPop .ch-pins') && !$('#chSearch:focus') ? closePop() : pinsPop(b);
  if ((b = q('[data-chpin]'))) { closePop(); const m = C.msgs.find(x => x.id === Number(b.dataset.chpin)); return m && pinMsg(m.id, !m.pinned_at); }
  if ((b = q('[data-chunpin]'))) { await pinMsg(Number(b.dataset.chunpin), false); return pinsPop($('[data-chpins]')); }
  if ((b = q('[data-chgoto]'))) return gotoMsg(b.dataset.chgoto);
  if (q('[data-chgameinv]')) { closePop(); return inviteGameDialog(); }
  if ((b = q('[data-chplay]'))) { closePop(); return play(b.dataset.chplay); }
  if ((b = q('[data-chmute]'))) return setMuted(b.dataset.chmute, Number(b.dataset.min));
  if ((b = q('[data-chnotif]'))) { NL[b.dataset.chnotif] = b.dataset.v; saveMute(); closePop(); return say(b.dataset.v === 'all' ? 'Te avisamos de todos los mensajes del servidor' : b.dataset.v === 'none' ? 'No te van a llegar avisos de este servidor' : 'Te avisamos solo cuando te mencionen'); }
  if ((b = q('[data-chbell]'))) { if ($('#chPop .ch-ctx.bell')) return closePop(); const k = roomKey(), sid = srvOfKey(k); return popup(`<div class="ch-ctx bell">${muteMenuHTML(k, C.room.type === 'channel' ? 'este canal' : isGroup(curDm()) ? 'este grupo' : 'esta conversación')}${sid ? `<div class="pf-sep"></div>${notifMenuHTML(sid)}` : ''}</div>`, b); }
  if ((b = q('[data-chsrvnotif]'))) { const sid = b.dataset.chsrvnotif, r = b.getBoundingClientRect(); closePop(); return popup(`<div class="ch-ctx bell">${muteMenuHTML('srv:' + sid, 'el servidor')}<div class="pf-sep"></div>${notifMenuHTML(sid)}</div>`, { getBoundingClientRect: () => r }, 'at-side'); }
  if ((b = q('[data-chthread]'))) { closePop(); return C.thread && C.thread.id === Number(b.dataset.chthread) && !q('#chPop') ? closeThread() : openThread(b.dataset.chthread); }
  if (q('[data-chthclose]')) return closeThread();
  if ((b = q('[data-chtdel]'))) { const id = Number(b.dataset.chtdel); if (!e.shiftKey && !await askConfirm('Borrar mensaje', '¿Borrar esta respuesta del hilo?', 'Borrar')) return; const { error } = await sb.from('messages').delete().eq('id', id); if (error) return oops('No se pudo borrar', error); if (C.thread) { const i = C.thread.msgs.findIndex(x => x.id === id); if (i > -1) { C.thread.msgs.splice(i, 1); const c = C.tcount.get(C.thread.id); if (c) c.n = Math.max(0, c.n - 1); } renderThread(); renderMsgs(); } return; }
  if ((b = q('[data-chfwdmsg]'))) { closePop(); const m = C.msgs.find(x => x.id === Number(b.dataset.chfwdmsg)); return m && forwardDialog(m); }
  if ((b = q('[data-chmlink]'))) return openMsgLink(b.dataset.chmlink);
  if ((b = q('[data-chmore]'))) { e.stopPropagation(); const r = b.getBoundingClientRect(); return b.closest('.ch-msg').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left - 200, clientY: r.bottom + 4 })); }
  if (q('[data-chhome]')) { navMark(); if (C.view.type === 'server') dropServerVoice(C.view.id); saveDraft(); C.view = { type: 'home' }; C.room = null; return render(); }
  if ((b = q('[data-chsrv]'))) { closePop(); return openView({ type: 'server', id: b.dataset.chsrv }); }
  if (q('[data-chnew]')) return newServerDialog();
  if (q('[data-chmepop]')) return $('#chPop .pf.me') ? closePop() : mePop(q('[data-chmepop]'));
  if (q('[data-chprofile]')) return profileDialog();
  if ((b = q('[data-setstatus]'))) return setStatus(b.dataset.setstatus);
  if (q('[data-pfstatus]')) { closePop(); return customStatusDialog(); }
  if (q('[data-chsettings]')) return voiceSettings();
  if (q('[data-chsrvset]')) { closePop(); return serverDialog(); }
  if (q('[data-chsrvinfo]')) { closePop(); return document.querySelector('#chMembers').scrollIntoView({ behavior: 'smooth' }); }
  if ((b = q('[data-chsrvmenu]'))) return $('#chPop .ch-ctx.wide') ? closePop() : serverMenu(b);
  if ((b = q('[data-hometab]'))) { C.homeTab = b.dataset.hometab; renderMain(); if (C.homeTab === 'add') { const i = $('#chAddTag'); if (i) i.focus(); } return; }
  if ((b = q('[data-chplus]'))) {
    const canF = C.room.type === 'dm' || can(P.FILES), canP = C.room.type === 'dm' || can(P.POLLS);
    return popup(`<div class="ch-ctx">${canF ? `<button data-chimg>${ic.file}Subir archivos</button>` : ''}${canP ? `<button data-chpoll>${ic.poll}Crear encuesta</button>` : ''}<button data-chsched>${ic.clock}Programar mensaje</button>${C.v4 ? `<button data-chgameinv>${ic.pad}Invitar a jugar</button>` : ''}${C.view.type === 'server' && can(P.INVITE) ? `<button data-chinvite>${ic.addf}Invitar gente</button>` : ''}</div>`, b);
  }
  if (q('[data-chpoll]')) { closePop(); return pollDialog(); }
  if (q('[data-chmemtoggle]')) { const off = !localStorage.getItem('nexo-chat-nomem'); off ? localStorage.setItem('nexo-chat-nomem', '1') : localStorage.removeItem('nexo-chat-nomem'); const app = document.querySelector('.ch-app'); if (app) app.classList.toggle('no-mem', off); renderHeader(); return; }
  if (q('[data-chsched]')) { closePop(); return schedDialog(); }
  if (q('[data-chfriends]')) { navMark(); saveDraft(); C.room = null; return render(); }
  if ((b = q('[data-chedch]'))) { e.stopPropagation(); return channelDialog(b.dataset.chedch); }
  if ((b = q('[data-chdelch]'))) {
    const c = C.channels.find(x => x.id === b.dataset.chdelch); if (!c) return;
    if (!await askConfirm('Borrar canal', `Se borra <b>#${esc(c.name)}</b> con todos sus mensajes. No se puede deshacer.`, 'Borrar canal')) return;
    const { error } = await sb.from('channels').delete().eq('id', c.id); if (error) return oops('No se pudo borrar', error); if (V.key === 'vc:' + c.id) leaveVoice();
    const d = $('#chDlg'); if (d) d.remove();
    await loadServer(C.view.id); if (C.room && C.room.id === c.id) { C.room = null; if (textChans()[0]) return openRoom({ type: 'channel', id: textChans()[0].id }); } if ($('#chSet')) renderSet(); return render();
  }
  if ((b = q('[data-chch]'))) return openRoom({ type: 'channel', id: b.dataset.chch });
  if ((b = q('[data-chdm]'))) return openRoom({ type: 'dm', id: b.dataset.chdm });
  if ((b = q('[data-chmsg]'))) { closePop(); const { data, error } = await sb.rpc('open_dm', { p_other: b.dataset.chmsg }); if (error) return say('No se pudo abrir el chat', I.info); if (!C.dms.some(d => d.id === data)) await loadDms(); return openRoom({ type: 'dm', id: data }); }
  if ((b = q('[data-chcopy]'))) { navigator.clipboard.writeText(b.dataset.chcopy); return say('Código copiado: ' + b.dataset.chcopy); }
  if ((b = q('[data-chaccept]'))) { const x = [C.me.id, b.dataset.chaccept].sort(); await sb.from('friends').update({ accepted: true }).match({ a: x[0], b: x[1] }); await loadFriends(); return render(); }
  if ((b = q('[data-chdecline]'))) { const x = [C.me.id, b.dataset.chdecline].sort(); await sb.from('friends').delete().match({ a: x[0], b: x[1] }); await loadFriends(); return render(); }
  if ((b = q('[data-chunfriend]'))) { closePop(); const p = prof(b.dataset.chunfriend); if (!await askConfirm('Sacar de amigos', `¿Sacar a <b>${esc(p ? p.name : '')}</b> de tus amigos?`, 'Sacar')) return; const x = [C.me.id, p.id].sort(); await sb.from('friends').delete().match({ a: x[0], b: x[1] }); await loadFriends(); return render(); }
  if ((b = q('[data-chfriendmenu]')) || (b = q('[data-pfmore]'))) { e.stopPropagation(); const id = b.dataset.chfriendmenu || b.dataset.pfmore, p = prof(id), fr = C.friends.find(f => f.other === id && f.accepted);
    const inCall = V.key && (V.list.get(V.key) || []).includes(id) && id !== C.me.id;
    return popup(`<div class="ch-ctx"><button data-chmsg="${id}">${ic.mail}Mandar mensaje</button><button data-chcopy="${esc(p.tag)}">${ic.copy}Copiar su código</button>${inCall ? `<div class="ch-ctx-vol"><span>Volumen <em data-uvolv="${id}">${VP.vols[id] == null ? 100 : VP.vols[id]}%</em></span><input type="range" min="0" max="200" step="5" value="${VP.vols[id] == null ? 100 : VP.vols[id]}" data-uvol="${id}"></div>${streamVolUI(id)}` : ''}${fr ? `<div class="pf-sep"></div><button class="danger" data-chunfriend="${id}">${ic.x}Sacar de amigos</button>` : ''}</div>`, b); }
  if ((b = q('[data-chaddid]'))) { closePop(); const { error } = await sb.rpc('add_friend', { p_tag: b.dataset.chaddid }); if (error) return say(error.message, I.info); await loadFriends(); say('Solicitud enviada'); return renderSoft(); }
  if (q('[data-chinvite]')) { closePop(); return inviteDialog(); }
  if ((b = q('[data-chjoininv]'))) return joinInvite(b.dataset.chjoininv, b);
  if (q('[data-chleave]')) { closePop(); const s = curServer(); if (!await askConfirm('Salir del servidor', `¿Salir de <b>${esc(s.name)}</b>? Para volver vas a necesitar una invitación.`, 'Salir')) return; await sb.from('members').delete().match({ server_id: s.id, user_id: C.me.id }); if (srvOfVoice(V.key) === s.id) leaveVoice(); await loadServers(); C.view = { type: 'home' }; C.room = null; return render(); }
  if ((b = q('[data-chnewch]'))) { closePop(); const voice0 = b.dataset.chnewch === 'voice'; dialog('Nuevo canal', `${C.v4 ? `<div class="ch-dlg-tabs"><label><input type="radio" name="k" value="text" ${voice0 ? '' : 'checked'}><span>${ic.hash} Texto</span></label><label><input type="radio" name="k" value="voice" ${voice0 ? 'checked' : ''}><span>${vIc.vol} Voz</span></label></div>` : ''}<label class="ch-field"><span>Nombre del canal</span><input name="n" maxlength="32" placeholder="${voice0 ? 'ej. Partida 1' : 'ej. ranked'}" autocomplete="off"></label>`, 'Crear', async f => {
    const voice = C.v4 && f.k && f.k.value === 'voice';
    const n = voice ? f.n.value.trim().replace(/\s+/g, ' ').slice(0, 32) : f.n.value.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9áéíóúñ_-]/g, ''); if (!n) return false;
    const row = { server_id: C.view.id, name: n, position: C.channels.length }; if (voice) row.kind = 'voice';
    const { data, error } = await sb.from('channels').insert(row).select().single(); if (error) { oops('No se pudo crear', error); return false; }
    await loadServer(C.view.id); if ($('#chSet')) renderSet();
    if (voice) { renderSide(); say('Canal de voz creado'); } else openRoom({ type: 'channel', id: data.id });
  }); const fm = $('#chDlg form'); if (fm && fm.k) fm.addEventListener('change', () => { fm.n.placeholder = fm.k.value === 'voice' ? 'ej. Partida 1' : 'ej. ranked'; }); return; }
  if ((b = q('[data-chuser]'))) { if (t.closest('#chPop')) return; return userCard(b.dataset.chuser, b); }
  if ((b = q('.ch-msg .cv.msg'))) { const m = C.msgs.find(x => x.id === Number(b.closest('.ch-msg').dataset.mid)); if (m) return userCard(m.author, b); }
  if ((b = q('[data-chreact]'))) return toggleReact(Number(b.dataset.chreact), b.dataset.e);
  if ((b = q('[data-chpick]'))) return emojiPicker(b, em => toggleReact(Number(b.dataset.chpick), em));
  if ((b = q('[data-vote]'))) return vote(Number(b.dataset.vote), Number(b.dataset.o));
  if ((b = q('[data-vplay]'))) return playVoice(b.closest('.ch-voice'));
  if ((b = q('.ch-wave'))) { const c = b.closest('.ch-voice'); if (AP.id === c.dataset.voice && AP.el && AP.el.duration) { const r = b.getBoundingClientRect(); AP.el.currentTime = (e.clientX - r.left) / r.width * AP.el.duration; } else playVoice(c); return; }
  if ((b = q('[data-chreply]'))) { closePop(); C.reply = Number(b.dataset.chreply); C.editing = null; updateBars(); return $('#chInput').focus(); }
  if (q('[data-chnoreply]')) { C.reply = null; updateBars(); return $('#chInput').focus(); }
  if (q('[data-chnoedit]')) { C.editing = null; $('#chInput').value = C.drafts[roomKey()] = ''; updateBars(); return $('#chInput').focus(); }
  if ((b = q('[data-chedit]'))) { closePop(); const m = C.msgs.find(x => x.id === Number(b.dataset.chedit)); if (m) startEdit(m); return; }
  if ((b = q('[data-chdelete]'))) { closePop(); if (!e.shiftKey && !await askConfirm('Borrar mensaje', '¿Seguro que querés borrar este mensaje? No se puede deshacer.<br><small>Tip: con Shift apretado se borra sin preguntar.</small>', 'Borrar')) return; const id = Number(b.dataset.chdelete); const { error } = await sb.from('messages').delete().eq('id', id); if (error) return oops('No se pudo borrar', error); C.msgs = C.msgs.filter(m => m.id !== id); return renderMsgs(); }
  if ((b = q('[data-chjump]'))) return gotoMsg(b.dataset.chjump);
  if (q('[data-chimg]')) { closePop(); return $('#chFile').click(); }
  if ((b = q('[data-unattach]'))) { C.attach.splice(Number(b.dataset.unattach), 1); renderTray(); return $('#chInput').focus(); }
  if ((b = q('[data-chemoji]'))) return emojiPicker(b, em => { const box = $('#chInput'); const s = box.selectionStart || box.value.length; box.value = box.value.slice(0, s) + em + box.value.slice(s); C.drafts[roomKey()] = box.value; box.focus(); box.selectionStart = box.selectionEnd = s + em.length; });
  if ((b = q('[data-chgif]'))) return $('#chPop .ch-gifs') ? closePop() : gifPicker(b);
  if (q('[data-chrec]')) return startRec();
  if ((b = q('[data-recstop]'))) return stopRec(b.dataset.recstop === '1');
  if (q('[data-chsend]')) return send();
  if ((b = q('[data-chzoom]'))) { const lb = document.createElement('div'); lb.className = 'lightbox'; lb.innerHTML = `<img src="${esc(b.src)}" alt=""><a class="lb-open" href="${esc(b.src)}" target="_blank" rel="noreferrer">Abrir original</a>`; lb.onclick = ev => { if (!ev.target.closest('a')) lb.remove(); }; document.body.append(lb); }
});
document.addEventListener('input', e => { const v = e.target.closest('[data-uvol]'); if (v) setUserVol(v.dataset.uvol, Number(v.value)); const sv = e.target.closest('[data-svol]'); if (sv) setStreamVol(sv.dataset.svol, Number(sv.value)); });
function streamVolUI(id) { const p = V.peers.get(id); if (!p || !p.sa) return ''; return `<div class="ch-ctx-vol"><span>Sonido de su pantalla <em data-svolv="${id}">${svolOf(id)}%</em></span><input type="range" min="0" max="200" step="5" value="${svolOf(id)}" data-svol="${id}"></div>`; }
document.addEventListener('submit', async e => {
  if (e.target.matches('[data-pfsend]')) {
    e.preventDefault(); const f = e.target, txt = f.querySelector('input').value.trim(); if (!txt) return;
    const { data: dm, error } = await sb.rpc('open_dm', { p_other: f.dataset.pfsend }); if (error) return oops('No se pudo mandar', error);
    const r = await sb.from('messages').insert({ dm_id: dm, author: C.me.id, body: txt }); if (r.error) return oops('No se pudo mandar', r.error);
    closePop(); if (!C.dms.some(d => d.id === dm)) await loadDms(); return openRoom({ type: 'dm', id: dm });
  }
  if (e.target.id !== 'chAddF') return; e.preventDefault();
  const tag = $('#chAddTag').value.trim(); if (!tag) return;
  const { error } = await sb.rpc('add_friend', { p_tag: tag });
  if (error) return say(/no existe/.test(error.message) ? 'No hay nadie con ese código' : /sos vos/.test(error.message) ? 'Ese es tu propio código' : 'No se pudo: ' + error.message, I.info);
  await loadFriends(); say('Solicitud enviada'); $('#chAddTag').value = ''; render();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'chName') login(e.target.value);
  if (e.target.id === 'chSearch') { if (e.key === 'Enter') { e.preventDefault(); searchMsgs(e.target.value, e.target.closest('.ch-hsearch')); } else if (e.key === 'Escape') { e.target.value = C.searchQ = ''; closePop(); e.target.blur(); } }
});
document.addEventListener('keydown', e => { if (st.tab === 'chat' && C.room && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && !$('#chDlg')) { const i = $('#chSearch'); if (i) { e.preventDefault(); i.focus(); i.select(); } } });
// Si escribís en cualquier lado del chat, va al cuadro de texto (como en Discord)
document.addEventListener('keydown', e => {
  if (st.tab !== 'chat' || !C.room || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
  if (e.target.closest('input, textarea, select, [contenteditable]') || $('#chDlg') || $('#chSet') || $('#chAsk') || $('#chPop')) return;
  const box = $('#chInput'); if (box && !box.disabled) box.focus();
});
window.addEventListener('focus', () => { if (st.tab === 'chat') markRead(); });

/* ---------- Emojis ---------- */
const EMO = {
  'Caras': '😀😃😄😁😆😅🤣😂🙂🙃🫠😉😊😇🥰😍🤩😘😋😛😜🤪😝🤑🤗🤭🫢🤫🤔🫡🤐🤨😐😑😶🫥😏😒🙄😬🤥😌😔😪🤤😴😷🤒🤕🤢🤮🥵🥶🥴😵🤯🤠🥳🥸😎🤓🧐😕🫤😟🙁😮😯😲😳🥺🥹😦😧😨😰😥😢😭😱😖😣😞😓😩😫🥱😤😡😠🤬😈👿💀☠️💩🤡👹👺👻👽👾🤖😺😸😹😻😼😽🙀😿😾🙈🙉🙊',
  'Gestos': '👋🤚🖐️✋🖖🫱🫲👌🤌🤏✌️🤞🫰🤟🤘🤙👈👉👆🖕👇☝️🫵👍👎✊👊🤛🤜👏🙌🫶👐🤲🤝🙏✍️💅🤳💪🦾👀👁️👅👄🧠🫀',
  'Corazones': '❤️🧡💛💚🩵💙💜🖤🩶🤍🤎💔❣️💕💞💓💗💖💘💝💟💯💢💥💫💦💨🕳️💬💭💤🔥✨⭐🌟⚡🌈☀️🌙',
  'Juegos': '🎮🕹️👾🎯🎲🧩♟️🃏🀄🎰🏆🥇🥈🥉🏅🎖️⚔️🗡️🛡️🏹💣🔫🪓🪃🚀🛸⚽🏀🏈⚾🎾🏐🏉🎱🏓🏸🥊🥋⛳🏁🏎️🛹🎳',
  'Animales': '🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦🦆🦅🦉🦇🐺🐗🐴🦄🐝🐛🦋🐌🐞🐢🐍🦖🦕🐙🦑🦀🐠🐬🐳🦈🐊🐘🦒🦘🐾🌵🌲🌴🍀🌸🌻🌹',
  'Comida': '🍕🍔🍟🌭🥪🌮🌯🥙🥗🍝🍜🍲🍣🍱🍤🍙🍩🍪🎂🍰🧁🍫🍬🍭🍿🥤🧃☕🍵🍺🍻🥂🍷🥃🧉🥩🍗🍖🥓🍳🥑🍎🍌🍉🍇🍓🍒🍑🥭🍍',
  'Cosas': '🎉🎊🎁🎈🎀🎧🎤🎵🎶🎸🥁📸📹🎬📺💻🖥️⌨️🖱️📱☎️💡🔦💰💸💳⏰⌛📌📎✂️🔑🔒🔓🔨🛠️💊🚗✈️🏠🌍🗺️',
  'Símbolos': '✅❌❎⚠️❓❗‼️⁉️💤🆗🆒🆕🆓🆙🔝🔔🔕🔇🔊📢♻️✔️➕➖➗✖️💲🔴🟠🟡🟢🔵🟣⚫⚪🟥🟩🟦⬆️⬇️⬅️➡️🔄🔃',
};
const EMO_WORDS = { risa: '😂🤣😆😹😅😁', jaja: '😂🤣😆', amor: '❤️😍🥰😘💕💖', fuego: '🔥', triste: '😢😭😞🥺😔🥹', llorar: '😭😢🥹', enojo: '😡😠🤬😤', ok: '👌👍✅🆗', juego: '🎮🕹️👾', gg: '🏆🎉👏🥇', muerto: '💀☠️', pensar: '🤔🧐', fiesta: '🥳🎉🎊', comida: '🍕🍔🍟🌮', frio: '🥶', calor: '🥵', sueño: '😴💤🥱', sorpresa: '😮😲😱🤯', hola: '👋', chau: '👋', fuerza: '💪', ojos: '👀', plata: '💰💸🤑', mate: '🧉', birra: '🍺🍻', corazon: '❤️💖💕🧡💛💚💙💜', facha: '😎', asco: '🤢🤮', miedo: '😨😱😰', gracias: '🙏', aplauso: '👏', tiro: '🔫🎯', fantasma: '👻', robot: '🤖', payaso: '🤡', cohete: '🚀', copa: '🏆', estrella: '⭐🌟✨', no: '❌👎', si: '✅👍', perro: '🐶', gato: '🐱😺', saludo: '🫡👋', derretir: '🫠', cara: '😀🙂', manos: '🙌👏🤝🙏', musica: '🎵🎶🎧', auto: '🚗🏎️', tiempo: '⏰⌛', idea: '💡', rojo: '🔴🟥❤️', verde: '🟢🟩💚', azul: '🔵🟦💙' };
const recentEmo = () => JSON.parse(localStorage.getItem('nexo-emo') || '[]');
function emojiPicker(at, onPick) {
  const rec = recentEmo();
  const cats = rec.length ? { 'Recientes': rec.join(''), ...EMO } : EMO;
  const cell = e => `<button data-chem="${e}" title="${e}">${emoImg(e, 'ch-emo big')}</button>`;
  const grid = (filter) => {
    if (filter) { const f = filter.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); const hits = [...new Set(Object.entries(EMO_WORDS).filter(([k]) => k.startsWith(f) || f.startsWith(k)).flatMap(([, v]) => seg(v)))]; return hits.length ? `<div class="ch-emo-grid">${hits.map(cell).join('')}</div>` : '<p class="ch-empty-s">No encontré ese emoji</p>'; }
    return Object.entries(cats).map(([n, s]) => `<div class="ch-emo-cat" data-cat="${n}">${n}</div><div class="ch-emo-grid">${seg(s).map(cell).join('')}</div>`).join('');
  };
  const p = popup(`<div class="ch-emojis"><input class="ch-emo-q" placeholder="Buscar: risa, fuego, gg…" autocomplete="off"><div class="ch-emo-tabs">${Object.keys(cats).map(n => `<button data-emotab="${n}" title="${n}">${emoImg(seg(cats[n])[0])}</button>`).join('')}</div><div class="ch-emo-body">${grid()}</div><div class="ch-emo-foot" id="chEmoFoot"><span></span><b>Elegí un emoji</b></div></div>`, at);
  const q = p.querySelector('.ch-emo-q'), body = p.querySelector('.ch-emo-body'), foot = $('#chEmoFoot'); setTimeout(() => q.focus(), 30);
  q.addEventListener('input', () => { body.innerHTML = grid(q.value.trim()); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = body.querySelector('[data-chem]'); if (b) b.click(); } if (e.key === 'Escape') closePop(); });
  body.addEventListener('mouseover', e => { const b = e.target.closest('[data-chem]'); if (!b) return; const word = Object.entries(EMO_WORDS).find(([, v]) => seg(v).includes(b.dataset.chem)); foot.innerHTML = `<span>${emoImg(b.dataset.chem, 'ch-emo big')}</span><b>${word ? ':' + word[0] + ':' : ''}</b>`; });
  p.addEventListener('click', e => {
    const t = e.target.closest('[data-emotab]'); if (t) { const c = body.querySelector(`[data-cat="${t.dataset.emotab}"]`); if (c) body.scrollTo({ top: c.offsetTop - body.offsetTop, behavior: 'smooth' }); return; }
    const b = e.target.closest('[data-chem]'); if (!b) return;
    const r = [b.dataset.chem, ...recentEmo().filter(x => x !== b.dataset.chem)].slice(0, 18); localStorage.setItem('nexo-emo', JSON.stringify(r));
    onPick(b.dataset.chem); if (!e.shiftKey) closePop();
  });
}
// @menciones con autocompletar
const AC = { list: [], i: 0, start: 0 };
function mentionAC(box) {
  const before = box.value.slice(0, box.selectionStart), m = before.match(/(^|\s)@([^\s@]*)$/);
  const el = $('#chAc');
  if (!m) { if (el) el.remove(); AC.list = []; return; }
  const q = m[2].toLowerCase();
  let ids = C.view.type === 'server' ? C.members.map(x => x.user_id) : (() => { const d = C.room && C.dms.find(x => x.id === C.room.id); return d ? dmOthers(d) : []; })();
  AC.list = ids.filter(id => id !== C.me.id).map(prof).filter(p => p && p.name.toLowerCase().startsWith(q)).slice(0, 8);
  if (C.view.type === 'server' && can(P.EVERYONE) && 'todos'.startsWith(q)) AC.list.push({ id: 'todos', name: 'todos', tag: 'avisa a todo el servidor', everyone: true });
  AC.start = before.length - m[2].length - 1; AC.i = Math.min(AC.i, Math.max(0, AC.list.length - 1));
  if (!AC.list.length) { if (el) el.remove(); return; }
  const box2 = $('#chCompose'); let ac = el; if (!ac) { ac = document.createElement('div'); ac.id = 'chAc'; ac.className = 'ch-ac'; box2.prepend(ac); }
  ac.innerHTML = `<div class="ch-label">Miembros</div>${AC.list.map((p, i) => `<button class="${i === AC.i ? 'on' : ''}" data-acpick="${i}">${p.everyone ? `<span class="cv xs ev">@</span>` : avatar(p, 'xs')}<b>${esc(p.name)}</b><small>${p.everyone ? esc(p.tag) : '#' + esc(p.tag)}</small></button>`).join('')}`;
}
function acPick(i) {
  const box = $('#chInput'), p = AC.list[i]; if (!box || !p) return;
  const after = box.value.slice(box.selectionStart);
  box.value = box.value.slice(0, AC.start) + '@' + p.name.replace(/\s+/g, '') + ' ' + after;
  const pos = AC.start + p.name.replace(/\s+/g, '').length + 2; box.selectionStart = box.selectionEnd = pos;
  C.drafts[roomKey()] = box.value;
  AC.list = []; const el = $('#chAc'); if (el) el.remove(); box.focus();
}
function acKey(e) {
  if (!AC.list.length || !$('#chAc')) return false;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); AC.i = (AC.i + (e.key === 'ArrowDown' ? 1 : -1) + AC.list.length) % AC.list.length; mentionAC($('#chInput')); return true; }
  if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); acPick(AC.i); return true; }
  if (e.key === 'Escape') { AC.list = []; $('#chAc').remove(); return true; }
  return false;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-acpick]'); if (b) acPick(Number(b.dataset.acpick)); });
// Clic derecho: en un mensaje, en una persona o en un canal
document.addEventListener('contextmenu', e => {
  if (!C.me || !e.target.closest('#chatView, #vcDock, #vcView')) return;
  const at = { getBoundingClientRect: () => ({ left: e.clientX, top: e.clientY, bottom: e.clientY, right: e.clientX, width: 0 }) };
  const place = p => { p.style.left = Math.min(innerWidth - p.offsetWidth - 10, e.clientX) + 'px'; p.style.top = Math.min(innerHeight - p.offsetHeight - 10, e.clientY) + 'px'; };
  const u = e.target.closest('[data-chuser],[data-vuser]');
  if (u && !e.target.closest('.ch-msg-b .ch-text')) {
    e.preventDefault(); const id = u.dataset.chuser || u.dataset.vuser, p = prof(id); if (!p) return;
    const me = id === C.me.id, inCall = V.key && (V.list.get(V.key) || []).includes(id) && !me, s = curServer();
    const kick = s && !me && topPos(id) < topPos(C.me.id);
    place(popup(`<div class="ch-ctx"><button data-chuser="${id}" data-ctxprof>${ic.users}Ver perfil</button>${me ? '' : `<button data-chmsg="${id}">${ic.mail}Mandar mensaje</button>`}<button data-ctxmention="${esc(p.name)}">@ Mencionar</button><button data-chcopy="${esc(p.tag)}">${ic.copy}Copiar código</button>
      ${inCall ? `<div class="ch-ctx-vol"><span>Volumen de ${esc(p.name)} <em data-uvolv="${id}">${VP.vols[id] == null ? 100 : VP.vols[id]}%</em></span><input type="range" min="0" max="200" step="5" value="${VP.vols[id] == null ? 100 : VP.vols[id]}" data-uvol="${id}"></div>${streamVolUI(id)}` : ''}
      ${kick && can(P.KICK) ? `<div class="pf-sep"></div><button class="danger" data-ctxkick="${id}">${ic.out}Echar</button>` : ''}${kick && can(P.BAN) ? `<button class="danger" data-ctxban="${id}">${ic.ban}Banear</button>` : ''}</div>`, at));
    return;
  }
  const dmEl = e.target.closest('[data-chdm]');
  if (dmEl) { e.preventDefault(); const d = C.dms.find(x => x.id === dmEl.dataset.chdm); if (!d) return; place(popup(`<div class="ch-ctx"><button data-ctxdmread="${d.id}">✓ Marcar como leído</button>${isGroup(d) ? '' : `<button data-chuser="${d.other}" data-ctxprof>${ic.users}Ver perfil</button>`}<div class="pf-sep"></div>${muteMenuHTML('dm:' + d.id, isGroup(d) ? 'el grupo' : 'la conversación')}</div>`, at)); return; }
  const srvEl = e.target.closest('[data-chsrv]');
  if (srvEl) { e.preventDefault(); const sid = srvEl.dataset.chsrv; place(popup(`<div class="ch-ctx bell">${muteMenuHTML('srv:' + sid, 'el servidor')}<div class="pf-sep"></div>${notifMenuHTML(sid)}</div>`, at)); return; }
  const chEl = e.target.closest('[data-chch]');
  if (chEl) { e.preventDefault(); const c = C.channels.find(x => x.id === chEl.dataset.chch); place(popup(`<div class="ch-ctx"><button data-ctxread="${c.id}">✓ Marcar como leído</button>${muteMenuHTML('ch:' + c.id, 'el canal')}${can(P.CHANNELS) ? '<div class="pf-sep"></div>' : ''}${can(P.CHANNELS) ? `<button data-chedch="${c.id}">${ic.gear}Editar canal</button>${C.channels.length > 1 ? `<button class="danger" data-chdelch="${c.id}">${ic.trash}Borrar canal</button>` : ''}` : ''}</div>`, at)); return; }
  const el = e.target.closest('.ch-msg'); if (!el) return;
  e.preventDefault();
  const m = C.msgs.find(x => x.id === Number(el.dataset.mid)); if (!m) return;
  const mine = m.author === C.me.id, canDel = mine || (C.room.type === 'channel' && can(P.MSGS));
  const fileUrl = m.image || (m.file && m.file.url);
  place(popup(`<div class="ch-ctx"><div class="ch-ctx-q">${QUICK.map(x => `<button data-chreact="${m.id}" data-e="${x}">${emoImg(x)}</button>`).join('')}</div>
    <button data-chreply="${m.id}">${ic.reply}Responder</button>
    ${C.v4 ? `<button data-chthread="${m.id}">${ic.thread}Abrir hilo</button>` : ''}
    <button data-chfwdmsg="${m.id}">${ic.fwd}Reenviar</button>
    ${canPin() ? `<button data-chpin="${m.id}">${ic.pin}${m.pinned_at ? 'Desfijar' : 'Fijar mensaje'}</button>` : ''}
    <div class="pf-sep"></div>
    ${m.body ? `<button data-ctxcopy="${m.id}">${ic.copy}Copiar texto</button>` : ''}
    <button data-ctxmlink="${m.id}">${ic.link}Copiar link del mensaje</button>
    ${fileUrl ? `<button data-ctxlink="${m.id}">${ic.link}Copiar link del archivo</button>` : ''}
    <button data-chuser="${m.author}" data-ctxprof>${ic.users}Ver perfil</button>
    ${mine && m.body ? `<button data-chedit="${m.id}">${ic.edit}Editar</button>` : ''}
    ${canDel ? `<div class="pf-sep"></div><button class="danger" data-chdelete="${m.id}">${ic.trash}Borrar mensaje</button>` : ''}</div>`, at));
});
document.addEventListener('click', async e => {
  const q = s => e.target.closest(s); let b;
  if (!q('#chPop')) return;
  if ((b = q('[data-ctxmlink]'))) { navigator.clipboard.writeText(`nexo://m/${roomKey()}/${b.dataset.ctxmlink}`); say('Link del mensaje copiado: pegalo en cualquier chat'); return closePop(); }
  if ((b = q('[data-ctxcopy]'))) { const m = C.msgs.find(x => x.id === Number(b.dataset.ctxcopy)); navigator.clipboard.writeText(m.body); say('Texto copiado'); return closePop(); }
  if ((b = q('[data-ctxlink]'))) { const m = C.msgs.find(x => x.id === Number(b.dataset.ctxlink)); navigator.clipboard.writeText(m.image || m.file.url); say('Link copiado'); return closePop(); }
  if ((b = q('[data-ctxprof]'))) { e.stopImmediatePropagation(); const id = b.dataset.chuser; const r = b.closest('#chPop').getBoundingClientRect(); closePop(); return userCard(id, { getBoundingClientRect: () => r, closest: () => null }); }
  if ((b = q('[data-ctxmention]'))) { closePop(); const box = $('#chInput'); if (box) { box.value += (box.value && !box.value.endsWith(' ') ? ' ' : '') + '@' + b.dataset.ctxmention.replace(/\s+/g, '') + ' '; C.drafts[roomKey()] = box.value; box.focus(); } return; }
  if ((b = q('[data-ctxdmread]'))) { closePop(); const k = 'dm:' + b.dataset.ctxdmread; C.unread.delete(k); const { data } = await sb.from('messages').select('id').eq('dm_id', b.dataset.ctxdmread).order('id', { ascending: false }).limit(1); if (data && data[0]) lastRead[k] = data[0].id; saveRead(); badge(); renderSide(); renderRail(); return; }
  if ((b = q('[data-chmute]'))) { e.stopImmediatePropagation(); return setMuted(b.dataset.chmute, Number(b.dataset.min)); }
  if ((b = q('[data-chnotif]'))) { e.stopImmediatePropagation(); NL[b.dataset.chnotif] = b.dataset.v; saveMute(); closePop(); return say(b.dataset.v === 'all' ? 'Te avisamos de todos los mensajes del servidor' : b.dataset.v === 'none' ? 'No te van a llegar avisos de este servidor' : 'Te avisamos solo cuando te mencionen'); }
  if ((b = q('[data-ctxread]'))) { closePop(); const k = 'ch:' + b.dataset.ctxread; C.unread.delete(k); const { data } = await sb.from('messages').select('id').eq('channel_id', b.dataset.ctxread).order('id', { ascending: false }).limit(1); if (data && data[0]) lastRead[k] = data[0].id; saveRead(); badge(); renderSide(); renderRail(); return; }
  if ((b = q('[data-ctxkick]'))) { closePop(); const p = prof(b.dataset.ctxkick); if (!await askConfirm('Echar del servidor', `¿Echar a <b>${esc(p.name)}</b>?`, 'Echar')) return; const { error } = await sb.from('members').delete().match({ server_id: C.view.id, user_id: p.id }); if (error) return oops('No se pudo echar', error); await loadServer(C.view.id); return renderMembers(); }
  if ((b = q('[data-ctxban]'))) { closePop(); return banDialog(prof(b.dataset.ctxban)); }
}, true);
// Arrastrar para ordenar servidores (en esta PC) y canales (para todos, si tenés permiso)
let drag = null;
const dropMarks = () => document.querySelectorAll('.drop-before, .drop-after, .dragging').forEach(x => x.classList.remove('drop-before', 'drop-after', 'dragging'));
document.addEventListener('dragstart', e => {
  const t = e.target.closest && e.target.closest('#chatView [data-chsrv], #chatView [data-chch]'); if (!t) return;
  if (t.dataset.chch && !can(P.CHANNELS)) { e.preventDefault(); return; }
  drag = { kind: t.dataset.chsrv ? 'srv' : 'ch', id: t.dataset.chsrv || t.dataset.chch };
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/x-nexo', drag.id);
  setTimeout(() => t.classList.add('dragging'), 0);
});
document.addEventListener('dragover', e => {
  if (!drag) return;
  const t = e.target.closest && e.target.closest(drag.kind === 'srv' ? '[data-chsrv]' : '[data-chch]');
  document.querySelectorAll('.drop-before, .drop-after').forEach(x => x.classList.remove('drop-before', 'drop-after'));
  if (!t || (t.dataset.chsrv || t.dataset.chch) === drag.id) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'move';
  const r = t.getBoundingClientRect(); t.classList.add(e.clientY > r.top + r.height / 2 ? 'drop-after' : 'drop-before');
});
document.addEventListener('drop', async e => {
  if (!drag) return;
  const t = document.querySelector('.drop-before, .drop-after'), d = drag; drag = null;
  if (!t) return dropMarks();
  e.preventDefault(); e.stopPropagation();
  const after = t.classList.contains('drop-after'), tid = t.dataset.chsrv || t.dataset.chch; dropMarks();
  const move = (arr, key) => { const a = arr.filter(x => x[key] !== d.id), from = arr.find(x => x[key] === d.id); let i = a.findIndex(x => x[key] === tid); if (after) i++; a.splice(i, 0, from); return a; };
  if (d.kind === 'srv') {
    C.servers = move(C.servers, 'id'); localStorage.setItem('nexo-srv-order', JSON.stringify(C.servers.map(x => x.id))); return renderRail();
  }
  const list = move(textChans(), 'id'), old = new Map(textChans().map(c => [c.id, c.position]));
  list.forEach((c, i) => { c.position = i; });
  C.channels.sort((a, b) => a.position - b.position); renderSide();
  const res = await Promise.all(list.filter(c => old.get(c.id) !== c.position).map(c => sb.from('channels').update({ position: c.position }).eq('id', c.id)));
  const bad = res.find(r => r.error); if (bad) { oops('No se pudo ordenar', bad.error); await loadServer(C.view.id); renderSide(); }
}, true);
document.addEventListener('dragend', () => { drag = null; dropMarks(); });
// Arrastrar archivos al chat: quedan en la bandeja y se mandan con Enter
document.addEventListener('dragover', e => { if (!C.room || st.tab !== 'chat' || !e.dataTransfer.types.includes('Files')) return; e.preventDefault(); const m = $('#chMain'); if (m) m.classList.add('drop'); });
document.addEventListener('dragleave', e => { if (e.relatedTarget) return; const m = $('#chMain'); if (m) m.classList.remove('drop'); });
document.addEventListener('drop', e => { const m = $('#chMain'); if (m) m.classList.remove('drop'); if (!C.room || st.tab !== 'chat' || !e.dataTransfer.files.length) return; e.preventDefault(); addAttach([...e.dataTransfer.files]); });

/* ================= Pestaña Amigos (arriba, junto a Actividad) ================= */
// Tus amigos a mano: quién está jugando, quién está en una llamada, quién está en línea y quién no
// Amigos de Steam: Nexo los lee de tu perfil público de Steam (el mismo dato que usa Actividad)
let steamFr = null, steamAt = 0;
const loadSteamFr = () => { if (Date.now() - steamAt < 60e3) return; steamAt = Date.now(); api.friends().then(r => { steamFr = r; renderFriendsPage(); }).catch(() => {}); };
function steamFriendsHTML() {
  const f = steamFr; if (!f) return '';
  if (f.status === 'private') return `<section class="fp-sec"><h3>Steam</h3><p class="fp-note">Tu lista de amigos de Steam es privada. Para verla acá, en Steam andá a tu perfil → Editar perfil → Privacidad, y poné "Lista de amigos" en Público.</p></section>`;
  if (f.status !== 'ok') return '';
  const card = x => `<div class="fp-card ${x.state === 'offline' ? 'off' : ''} ${x.game ? 'play' : ''}" data-friend="${esc(JSON.stringify({ id: x.id, name: x.name, avatar: x.avatar, profile: x.profile }))}" title="Ver juegos en común">
      <span class="fp-sav"><img src="${esc(x.avatar)}" alt="" loading="lazy"><i class="${x.state === 'offline' ? '' : 'on'}"></i></span>
      <div class="fp-who"><b>${esc(x.name)}</b><span class="act ${x.game ? 'game' : ''}">${x.game ? ic.pad + esc(x.game) : x.state === 'offline' ? 'Desconectado' : 'En línea'}</span></div>
      <div class="fp-act"><button class="ch-icon round" data-ext="${esc(x.profile)}" title="Ver su perfil de Steam">${ic.users}</button></div></div>`;
  const on = [...f.inGame, ...f.online], off = f.offlineList || [];
  return `<section class="fp-sec steam"><h3><span class="fp-store">Steam</span> En línea <em>${on.length}</em></h3>
    ${on.length ? `<div class="fp-grid">${on.map(card).join('')}</div>` : '<p class="fp-note">Ninguno de tus amigos de Steam está conectado ahora.</p>'}
    ${off.length ? `<details class="fp-more" ${C.fpOffOpen ? 'open' : ''}><summary>Desconectados de Steam <em>${off.length}</em></summary><div class="fp-grid">${off.map(card).join('')}</div></details>` : ''}</section>`;
}
const frSort = (a, b) => (prof(a) || {}).name > (prof(b) || {}).name ? 1 : -1;
function friendsPageHTML() {
  if (!C.me) return `<div class="pane-head"><div><h2>Amigos</h2><p>Entrá al chat para ver a tus amigos.</p></div></div>
    <div class="fp-empty">${ic.users}<p>Todavía no entraste al chat de Nexo.</p><button class="btn btn-primary" data-fpgo="chat">Ir al chat</button></div>${(loadSteamFr(), steamFriendsHTML())}`;
  const fr = C.friends.filter(f => f.accepted).map(f => f.other);
  const req = C.friends.filter(f => !f.accepted && f.requested_by !== C.me.id).length;
  const on = id => C.online.has(id) && (prof(id) || {}).status !== 'invisible';
  const playing = [], call = [], online = [], off = [];
  for (const id of fr) { const p = prof(id) || {}, o = liveOf(id); if (!on(id)) off.push(id); else if (p.game) playing.push(id); else if (o.voice) call.push(id); else online.push(id); }
  const card = id => {
    const p = prof(id) || { id, name: '…' }, o = liveOf(id), live = on(id);
    const vk = live && o.voice && /^v[sc]:/.test(o.voice) && C.servers.some(x => x.id === srvOfVoice(o.voice)) ? o.voice : null;
    const st = live ? STATUS[p.status || 'online'] : ['Desconectado', 's-off'];
    const sub = !live ? `<span class="act">Desconectado</span>` : o.voice && !p.game ? `<span class="act voice">${vIc.vol}${esc(voiceKeyName(o.voice))}</span>` : (activity(p) || `<span class="act">${st[0]}</span>`);
    return `<div class="fp-card ${live ? '' : 'off'} ${p.game && live ? 'play' : ''}" data-chuser="${id}">
      ${avatar(p)}
      <div class="fp-who"><b>${esc(p.name || '…')}</b>${sub}</div>
      <div class="fp-act">${vk && vk !== V.key ? `<button class="btn btn-primary sm" data-fpjoin="${esc(vk)}" title="Entrar a la llamada">${vIc.vol}Unirme</button>` : ''}<button class="ch-icon round" data-fpmsg="${id}" title="Mandar mensaje">${ic.mail}</button></div></div>`;
  };
  const sec = (t, list, cls = '') => list.length ? `<section class="fp-sec ${cls}"><h3>${t} <em>${list.length}</em></h3><div class="fp-grid">${list.sort(frSort).map(card).join('')}</div></section>` : '';
  const nOn = playing.length + call.length + online.length;
  const sOn = steamFr && steamFr.status === 'ok' ? steamFr.inGame.length + steamFr.online.length : 0;
  loadSteamFr();
  return `<div class="pane-head"><div><h2>Amigos</h2><p>${nOn} en línea en Nexo${steamFr && steamFr.status === 'ok' ? ` · ${sOn} en Steam` : ''}</p></div>
    <div class="fp-top">${req ? `<button class="btn btn-plain" data-fpgo="pending">Solicitudes <i class="ch-pill">${req}</i></button>` : ''}<button class="btn btn-primary" data-fpgo="add">${ic.users}Agregar amigo</button></div></div>
    ${fr.length ? sec('Jugando ahora', playing, 'hot') + sec('En una llamada', call) + sec('En línea', online) + sec('Desconectados', off, 'dim')
      : `<div class="fp-empty">${ic.users}<p>Todavía no tenés amigos en Nexo. Pasales tu código: <button class="ch-code" data-chcopy="${esc(C.me.tag)}">${esc(C.me.tag)}${ic.copy}</button></p></div>`}
    ${steamFriendsHTML()}`;
}
function renderFriendsPage() {
  const el = document.getElementById('friendsView'); if (!el || el.hidden) return;
  const html = friendsPageHTML(); if (el._fp === html) return; el._fp = html;
  if (el.firstElementChild) patch(el, html); else el.innerHTML = html;
}
setInterval(() => {
  renderFriendsPage();
  // Cuántos amigos hay en línea, en la pestaña de arriba
  const n = document.getElementById('frCount'); if (!n) return;
  const k = C.me ? C.friends.filter(f => f.accepted && C.online.has(f.other) && (prof(f.other) || {}).status !== 'invisible').length : 0;
  n.hidden = !k; if (n.textContent !== String(k)) n.textContent = k;
}, 1500);
async function openDMWith(id) {
  const { data, error } = await sb.rpc('open_dm', { p_other: id }); if (error) return say('No se pudo abrir el chat', I.info);
  if (!C.dms.some(d => d.id === data)) await loadDms();
  setTab('chat'); return openRoom({ type: 'dm', id: data });
}
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('fp-more')) C.fpOffOpen = e.target.open; }, true);
document.addEventListener('click', e => {
  if (!e.target.closest('#friendsView')) return;
  const b = e.target.closest('[data-fpmsg],[data-fpjoin],[data-fpgo]'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.fpmsg) return openDMWith(b.dataset.fpmsg);
  if (b.dataset.fpjoin) { const k = b.dataset.fpjoin; return joinVoice(k, voiceKeyName(k)); }
  const go = b.dataset.fpgo; setTab('chat');
  if (go === 'add' || go === 'pending') { C.homeTab = go; openView({ type: 'home' }); if (go === 'add') setTimeout(() => { const i = $('#chAddTag'); if (i) i.focus(); }, 150); }
}, true);
window.__chat = { renderFriendsPage, pickFile, discordImage, openDMWith, gateTh, setStreamVol, startShare, stopShare, streamVolUI, channelDialog, groupEditDialog, profileCardHTML, THEMES, pushMeta, setUserVol, patch, C, V, VP, P, addAttach, openThread, forwardDialog, inviteGameDialog, gameCardHTML, setPtt, syncPtt, trackMedia, voiceSettings: typeof voiceSettings === "function" ? voiceSettings : null, groupDialog, devMenu, pinsPop, searchMsgs, navGo, renderChDock, renderSide, renderMembers, renderHeader, render, renderMsgs, renderVoiceDock, renderIncoming, renderCallView, joinVoice, leaveVoice, openView, openRoom, login, sb, pickShare, startShare, stopShare, toggleCam, openStage, openCallView, setMute, setDeaf, profileDialog, serverDialog, emojiPicker, mentionAC, mePop, userCard, inviteDialog, pollDialog, schedDialog, voiceSettings, addAttach, send, askConfirm, can, permsIn };
window.addEventListener('beforeunload', () => { if (V.key) leaveVoice(true); });

/* ---------- La pestaña ---------- */
const _setTab116 = setTab;
setTab = function (tab) {
  _setTab116(tab);
  const v = $('#chatView'); if (!v) return;
  v.hidden = tab !== 'chat';
  document.body.classList.toggle('in-chat', tab === 'chat'); if (window.syncTray) syncTray();
  document.querySelector('#chatBtn').classList.toggle('on', tab === 'chat');
  if (tab === 'chat') {
    start().then(() => { if (C.me) markRead(); const b = $('#chInput'); if (b) b.focus(); });
    if (!v.firstElementChild) render();
  } else closePop();
};
PLACEHOLDER.chat = 'Buscar juegos'; SEARCH_TIP.chat = 'Buscar en tu biblioteca';
PAD_ATTRS.push('data-chsrv', 'data-chhome', 'data-chch', 'data-chdm', 'data-chnew', 'data-chfriends', 'data-chmsg', 'data-chuser', 'data-hometab', 'data-chjoininv');
// Si ya entraste alguna vez, el chat se conecta solo para avisarte de mensajes nuevos
setTimeout(async () => { const { data: { session } } = await sb.auth.getSession(); if (session) start(); }, 4000);
})();
