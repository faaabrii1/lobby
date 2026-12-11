// Repetición instantánea: Nexo graba la pantalla en segundo plano y, cuando apretás el atajo,
// guarda los últimos segundos en Videos\Nexo. Nada sale de la PC salvo que lo mandes al chat.
(() => {
  const KEY = 'nexo-replay';
  const RP = Object.assign({ on: false, secs: 30, onlyGame: true, audio: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
  const saveRP = () => localStorage.setItem(KEY, JSON.stringify(RP));
  const R = { stream: null, recs: [], timer: null, starting: false, last: null, game: null };
  const TYPES = ['video/webm;codecs=h264,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mime = () => TYPES.find(t => MediaRecorder.isTypeSupported(t)) || 'video/webm';

  // Dos grabadoras que se turnan: siempre hay una con al menos los últimos N segundos (y como mucho 2N)
  function newRec() {
    const r = { rec: new MediaRecorder(R.stream, { mimeType: mime(), videoBitsPerSecond: 3_000_000, audioBitsPerSecond: 128_000 }), chunks: [], at: Date.now() };
    r.rec.ondataavailable = e => { if (e.data && e.data.size) r.chunks.push(e.data); };
    r.rec.start(1000);
    return r;
  }
  function cycle() {
    if (!R.stream) return;
    const lim = RP.secs * 2000;
    R.recs = R.recs.filter(r => { if (Date.now() - r.at >= lim) { try { r.rec.stop(); } catch {} return false; } return true; });
    // Mantener dos: una arranca N segundos después de la otra
    if (!R.recs.length || (R.recs.length === 1 && Date.now() - R.recs[0].at >= RP.secs * 1000)) R.recs.push(newRec());
  }
  async function start() {
    if (R.stream || R.starting) return; R.starting = true;
    try {
      const src = await api.clipSource(); if (!src) throw new Error('sin pantalla');
      const scale = Math.min(1, 1080 / src.h);
      const video = { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: src.id, maxWidth: Math.round(src.w * scale), maxHeight: Math.round(src.h * scale), maxFrameRate: 30 } };
      try { R.stream = await navigator.mediaDevices.getUserMedia({ audio: RP.audio ? { mandatory: { chromeMediaSource: 'desktop' } } : false, video }); }
      catch { R.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video }); }
      R.recs = []; cycle(); R.timer = setInterval(cycle, 1000);
      paint();
    } catch (e) { console.warn('replay', e); R.stream = null; toast('No pude empezar la repetición instantánea', I.info); }
    finally { R.starting = false; }
  }
  function stop() {
    clearInterval(R.timer); R.timer = null;
    for (const r of R.recs) try { r.rec.stop(); } catch {}
    R.recs = [];
    if (R.stream) R.stream.getTracks().forEach(t => t.stop());
    R.stream = null; paint();
  }
  // Prendida solo cuando corresponde (si elegiste "solo mientras jugás", arranca con el juego)
  async function sync() {
    let game = null; try { const p = await api.playingNow(); game = p && p[0] ? p[0].name : null; } catch {}
    R.game = game;
    const want = RP.on && (!RP.onlyGame || !!game);
    if (want && !R.stream) start(); else if (!want && R.stream) stop();
  }
  setInterval(sync, 15000); setTimeout(sync, 4000);

  async function saveClip() {
    if (!RP.on) return toast('La repetición instantánea está apagada. Prendela en Ajustes, Mientras jugás', I.info);
    if (!R.stream || !R.recs.length) return toast(RP.onlyGame ? 'La repetición graba solo mientras jugás' : 'Todavía está arrancando la repetición', I.info);
    const r = R.recs.reduce((a, b) => a.at < b.at ? a : b);
    if (Date.now() - r.at < 2500) return toast('Esperá unos segundos y probá de nuevo', I.info);
    R.recs = R.recs.filter(x => x !== r);
    const done = new Promise(res => { r.rec.onstop = res; });
    try { r.rec.stop(); } catch {}
    await done; cycle();
    const blob = new Blob(r.chunks, { type: 'video/webm' });
    const secs = Math.round((Date.now() - r.at) / 1000);
    const res = await api.clipSave(new Uint8Array(await blob.arrayBuffer()), R.game || 'Clip');
    if (!res || !res.ok) return toast('No se pudo guardar la repetición', I.info);
    R.last = { ...res, blob, secs };
    note(R.last);
    try { if (!document.hasFocus()) { const n = new Notification('Repetición guardada', { body: `${secs} segundos${R.game ? ' de ' + R.game : ''}. Tocá para verla o mandarla al chat.`, silent: true }); n.onclick = () => { window.focus(); note(R.last); }; } } catch {}
    try { const ctx = new AudioContext(), o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.06, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .18); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + .2); setTimeout(() => ctx.close(), 400); } catch {}
  }
  if (api.onClipHotkey) api.onClipHotkey(saveClip);

  const fmtMB = b => (b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace('.', ',') + ' MB';
  // Tarjetita abajo a la derecha con lo que acabás de guardar
  function note(c) {
    let el = document.getElementById('clipNote');
    if (!el) { el = document.createElement('div'); el.id = 'clipNote'; el.className = 'clip-note'; document.body.appendChild(el); }
    const url = URL.createObjectURL(c.blob);
    const canSend = c.size <= 25 * 1024 * 1024;
    el.innerHTML = `<video src="${url}" muted autoplay loop playsinline></video><div class="clip-b"><b>Repetición guardada</b><small>${c.secs} s · ${fmtMB(c.size)}</small>
      <div class="clip-a"><button class="btn btn-primary sm" data-clipsend ${canSend ? '' : 'disabled title="Pesa más de 25 MB: mandala desde la carpeta recortada"'}>Mandar al chat</button><button class="btn btn-plain sm" data-clipshow>Ver en la carpeta</button></div></div>
      <button class="clip-x" data-clipx title="Cerrar" aria-label="Cerrar">✕</button>`;
    el.classList.remove('out'); el.hidden = false;
    clearTimeout(note.t); note.t = setTimeout(() => close(), 20000);
    el.onmouseenter = () => clearTimeout(note.t);
    el.onmouseleave = () => { note.t = setTimeout(() => close(), 6000); };
    function close() { el.classList.add('out'); setTimeout(() => { el.hidden = true; URL.revokeObjectURL(url); el.innerHTML = ''; }, 220); }
    el.onclick = e => {
      if (e.target.closest('[data-clipx]')) return close();
      if (e.target.closest('[data-clipshow]')) return api.clipShow(c.file);
      if (e.target.closest('[data-clipsend]')) {
        const ch = window.__chat;
        if (!ch || !ch.C || !ch.C.me) { setTab('chat'); return toast('Entrá al chat y volvé a tocar "Mandar al chat"', I.info); }
        setTab('chat');
        setTimeout(() => {
          if (!ch.C.room) return toast('Abrí un chat o un canal primero', I.info);
          ch.addAttach([new File([c.blob], c.name, { type: 'video/webm' })]);
          const box = document.getElementById('chInput'); if (box) box.focus();
          close();
        }, 150);
      }
    };
  }

  // Ajustes (en "Mientras jugás")
  window.replayRow = () => `<div class="row"><label>Repetición instantánea<small>Nexo graba tu pantalla en segundo plano y guarda los últimos segundos cuando apretás el atajo (Ctrl+Alt+R). Se guarda en Videos\\Nexo. Usa algo de procesador mientras está prendida.</small></label><button class="toggle ${RP.on ? 'on' : ''}" data-replay="on" aria-pressed="${RP.on}" title="Repetición instantánea"></button></div>
    <div class="row sub-row ${RP.on ? '' : 'dim'}"><label>Cuánto guardar<small>Puede quedar un poco más largo, nunca más del doble.</small></label><div class="seg mini">${[30, 60, 120].map(s => `<button data-replaysecs="${s}" class="${RP.secs === s ? 'on' : ''}">${s < 60 ? s + ' s' : s / 60 + ' min'}</button>`).join('')}</div></div>
    <div class="row sub-row ${RP.on ? '' : 'dim'}"><label>Solo mientras jugás<small>Graba únicamente con un juego abierto. Si lo apagás, graba siempre que Nexo esté abierto.</small></label><button class="toggle ${RP.onlyGame ? 'on' : ''}" data-replay="onlyGame" aria-pressed="${RP.onlyGame}" title="Solo mientras jugás"></button></div>
    <div class="row sub-row ${RP.on ? '' : 'dim'}"><label>Grabar el sonido de la PC<small>El juego, la música y la llamada.</small></label><button class="toggle ${RP.audio ? 'on' : ''}" data-replay="audio" aria-pressed="${RP.audio}" title="Grabar el sonido"></button></div>
    <div class="row sub-row ${RP.on ? '' : 'dim'}"><label>Tus repeticiones<small>${R.stream ? 'Grabando ahora' : RP.on ? 'Lista: empieza a grabar cuando abrís un juego' : 'Apagada'}</small></label><button class="btn btn-plain" data-replayfolder>Abrir carpeta</button></div>`;
  function paint() { const box = document.getElementById('replayBox'); if (box) box.innerHTML = window.replayRow(); }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-replay], [data-replaysecs], [data-replayfolder]'); if (!t) return;
    if (t.dataset.replayfolder !== undefined) return api.clipFolder();
    if (t.dataset.replaysecs) { RP.secs = Number(t.dataset.replaysecs); saveRP(); if (R.stream) { stop(); start(); } return paint(); }
    const k = t.dataset.replay; RP[k] = !RP[k]; saveRP();
    if (k === 'audio' && R.stream) stop();
    paint(); sync();
    if (k === 'on' && RP.on) toast(RP.onlyGame ? 'Listo: cuando abras un juego empieza a grabar. Guardá con Ctrl+Alt+R' : 'Grabando. Guardá con Ctrl+Alt+R');
  });
  window.__replay = { R, RP, saveClip, start, stop, note };
})();
