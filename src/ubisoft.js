// Lee la lista de juegos de tu cuenta que guarda la app Ubisoft Connect en la PC
// (cache/configuration/configurations): un archivo protobuf con un YAML por juego. Mismo método que Playnite.
const fs = require('fs');
const path = require('path');

function varint(buf, pos) {
  let v = 0, mul = 1, b;
  do { b = buf[pos++]; v += (b & 0x7f) * mul; mul *= 128; } while (b & 0x80 && pos < buf.length);
  return [v, pos];
}
// Recorre los campos de un mensaje protobuf: devuelve [{ field, type, value }]
function fields(buf) {
  const out = []; let pos = 0;
  while (pos < buf.length) {
    let key; [key, pos] = varint(buf, pos);
    const field = Math.floor(key / 8), type = key & 7;
    if (type === 0) { let v; [v, pos] = varint(buf, pos); out.push({ field, type, value: v }); }
    else if (type === 2) { let len; [len, pos] = varint(buf, pos); out.push({ field, type, value: buf.subarray(pos, pos + len) }); pos += len; }
    else if (type === 1) pos += 8;
    else if (type === 5) pos += 4;
    else break;
  }
  return out;
}
const unq = s => String(s || '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
// YAML mínimo: hijos directos de "root:" y el mapa "localizations: default:"
function parseInfo(yaml) {
  const root = {}, loc = {};
  let sec = '', sub = '';
  for (const line of yaml.split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const ind = line.length - line.trimStart().length;
    const m = /^\s*([\w.-]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    if (ind === 0) { sec = m[1]; sub = ''; continue; }
    if (sec === 'root' && ind === 2) root[m[1]] = m[2] === '' ? true : unq(m[2]);
    if (sec === 'localizations') { if (ind === 2) sub = m[1]; else if (ind === 4 && sub === 'default') loc[m[1]] = unq(m[2]); }
  }
  const tr = v => (typeof v === 'string' && loc[v]) || v;
  return { name: tr(root.name), thumb: tr(root.thumb_image), startGame: !!root.start_game, thirdParty: !!root.third_party_platform, ulc: root.is_ulc === 'yes' || root.is_ulc === 'true' };
}
function readConfigurations(launcherDir) {
  const file = path.join(launcherDir, 'cache', 'configuration', 'configurations');
  const buf = fs.readFileSync(file);
  const games = [];
  for (const f of fields(buf)) {
    if (f.field !== 1 || f.type !== 2) continue;
    let uplayId = 0, installId = 0, yaml = '';
    try {
      for (const g of fields(f.value)) {
        if (g.field === 1 && g.type === 0) uplayId = g.value;
        else if (g.field === 2 && g.type === 0) installId = g.value;
        else if (g.field === 3 && g.type === 2) yaml = g.value.toString('utf8');
      }
    } catch { continue; }
    if (!uplayId || !yaml) continue;
    const info = parseInfo(yaml);
    games.push({ uplayId, installId, ...info });
  }
  return games;
}
const ASSETS = 'https://ubistatic3-a.akamaihd.net/orbit/uplay_launcher_3_0/assets/';
module.exports = { readConfigurations, parseInfo, fields, ASSETS };
