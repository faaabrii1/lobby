// Barra de rendimiento: CPU, GPU, temperatura de la placa y RAM, cada 1,5 s
const cls = (v, warm, hot) => v == null ? '' : v >= hot ? 'hot' : v >= warm ? 'warm' : '';
const m = (label, v, unit, c = '') => `<span class="m"><i>${label}</i><b class="${c}">${v == null ? '–' : v}${unit}</b></span>`;
async function tick() {
  try {
    const l = await window.lobby.pcLive();
    const ram = Math.round((l.ram.total - l.ram.free) / l.ram.total * 100);
    const g = l.gpu;
    const parts = [m('CPU', l.cpu.total, '%', cls(l.cpu.total, 75, 92))];
    if (g) {
      parts.push(m('GPU', g.util, '%', cls(g.util, 85, 97)));
      if (g.temp != null) parts.push(m('TEMP', g.temp, ' °C', cls(g.temp, 75, 83)));
      if (g.memTotal) parts.push(m('VRAM', (g.memUsed / 1024).toFixed(1).replace('.', ','), ' GB'));
    }
    parts.push(m('RAM', ram, '%', cls(ram, 80, 92)));
    document.getElementById('bar').innerHTML = parts.join('<span class="sep"></span>');
  } catch {}
}
tick();
setInterval(tick, 1500);
