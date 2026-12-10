// Detecta los juegos instalados en esta PC (Steam, Epic, EA, Rockstar, Ubisoft, Xbox, Roblox).
// Cada juego se abre SIEMPRE a través de su tienda/launcher original: así la tienda revisa
// y descarga las actualizaciones antes de iniciar la partida.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const exists = p => { try { return !!p && fs.existsSync(p); } catch { return false; } };
const norm = s => String(s || '').toLowerCase().replace(/[™®©]/g, '').replace(/[^a-z0-9]+/g, '');

function ps(script, timeout = 45000) {
  return new Promise(resolve => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command',
      '[Console]::OutputEncoding=[Text.Encoding]::UTF8;$ErrorActionPreference="SilentlyContinue";' + script],
      { windowsHide: true, timeout, maxBuffer: 50 * 1024 * 1024 }, (err, out) => {
        try { resolve(JSON.parse(String(out).trim() || 'null')); } catch { resolve(null); }
      });
  });
}
const arr = v => (v == null ? [] : Array.isArray(v) ? v : [v]);

// ---------- Registro (una sola llamada) ----------
const REG_SCRIPT = `
$u = Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' | ? { $_.DisplayName } | % { [pscustomobject]@{key=$_.PSChildName;name=$_.DisplayName;publisher=$_.Publisher;dir=$_.InstallLocation;icon=$_.DisplayIcon} }
$ubi = Get-ChildItem 'HKLM:\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs' | % { [pscustomobject]@{id=$_.PSChildName;dir=(Get-ItemProperty $_.PSPath).InstallDir} }
$rock = Get-ChildItem 'HKLM:\\SOFTWARE\\WOW6432Node\\Rockstar Games' | % { [pscustomobject]@{name=$_.PSChildName;dir=(Get-ItemProperty $_.PSPath).InstallFolder} }
[pscustomobject]@{steam=(Get-ItemProperty 'HKCU:\\Software\\Valve\\Steam').SteamPath; uninstall=@($u); ubisoft=@($ubi); rockstar=@($rock)} | ConvertTo-Json -Depth 4 -Compress`;

const XBOX_SCRIPT = `
@(Get-AppxPackage | ? { -not $_.IsFramework -and $_.InstallLocation -and (Test-Path (Join-Path $_.InstallLocation 'MicrosoftGame.config')) } | % {
  $m = Get-AppxPackageManifest $_; $a = @($m.Package.Applications.Application)[0]
  [pscustomobject]@{name=$m.Package.Properties.DisplayName; vname=$a.VisualElements.DisplayName; pkg=$_.Name; pfn=$_.PackageFamilyName; appId=$a.Id; dir=$_.InstallLocation; logo=$m.Package.Properties.Logo}
}) | ConvertTo-Json -Compress`;

// ---------- Utilidades de ejecutables ----------
const BAD_EXE = /unins|setup|install|redist|vc_?redist|dxsetup|directx|dotnet|crash|report|helper|easyanticheat|battleye|eac|cleanup|touchup|cefprocess|webhelper|update|patcher|uplay|ubisoftconnect|eadesktop|origin|activation/i;
function listExes(dir, depth = 3) {
  const out = [];
  (function walk(d, lvl) {
    let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (lvl < depth && !/^(_commonredist|redist|support|directx|__installer|installer|engine|tools)$/i.test(e.name)) walk(p, lvl + 1); }
      else if (/\.exe$/i.test(e.name) && !BAD_EXE.test(e.name)) {
        let size = 0; try { size = fs.statSync(p).size; } catch {}
        out.push({ p, name: e.name, size, lvl });
      }
    }
  })(dir, 0);
  return out;
}
function iconExe(icon) {
  if (!icon) return null;
  const p = String(icon).replace(/^"|"?,\s*-?\d+$|"$/g, '').trim();
  return /\.exe$/i.test(p) && !BAD_EXE.test(path.basename(p)) && exists(p) ? p : null;
}
function mainExe(dir, name, icon, prefer = []) {
  const fromIcon = iconExe(icon);
  if (fromIcon) return fromIcon;
  if (!exists(dir)) return null;
  const exes = listExes(dir);
  for (const pref of prefer) { const f = exes.find(e => e.name.toLowerCase() === pref.toLowerCase()); if (f) return f.p; }
  const n = norm(name);
  const named = exes.find(e => n && (norm(e.name.replace(/\.exe$/i, '')).includes(n.slice(0, 6)) || n.includes(norm(e.name.replace(/\.exe$/i, '')))));
  if (named) return named.p;
  exes.sort((a, b) => b.size - a.size);
  return exes[0] ? exes[0].p : null;
}
const inside = (dir, re) => re.test(String(dir || '').replace(/\//g, '\\'));

// ---------- VDF (formato de texto de Steam) ----------
function parseVdf(t) {
  const root = {}, stack = [root]; let key = null, m;
  const re = /"((?:[^"\\]|\\.)*)"|([{}])/g;
  while ((m = re.exec(t))) {
    if (m[2] === '{') { const o = {}; stack[stack.length - 1][key] = o; stack.push(o); key = null; }
    else if (m[2] === '}') { if (stack.length > 1) stack.pop(); }
    else { const v = m[1].replace(/\\\\/g, '\\'); if (key === null) key = v; else { stack[stack.length - 1][key] = v; key = null; } }
  }
  return root;
}
const ci = (o, k) => { if (!o) return undefined; const f = Object.keys(o).find(x => x.toLowerCase() === k.toLowerCase()); return f && o[f]; };

// Usuario de Steam con la sesión más reciente: horas jugadas y última vez (datos reales, locales)
function steamUser(root) {
  try {
    const users = ci(parseVdf(fs.readFileSync(path.join(root, 'config', 'loginusers.vdf'), 'utf8')), 'users') || {};
    const ids = Object.keys(users);
    const id64 = ids.find(i => ci(users[i], 'MostRecent') === '1') || ids[0];
    if (!id64) return null;
    const acct = String(BigInt(id64) - 76561197960265728n);
    let apps = {};
    try {
      const lc = parseVdf(fs.readFileSync(path.join(root, 'userdata', acct, 'config', 'localconfig.vdf'), 'utf8'));
      apps = ci(ci(ci(ci(ci(lc, 'UserLocalConfigStore'), 'Software'), 'Valve'), 'Steam'), 'apps') || {};
    } catch {}
    return { id64, name: ci(users[id64], 'PersonaName') || '', apps };
  } catch { return null; }
}

// ---------- Steam ----------
const STEAM_SKIP = new Set(['228980', '431960', '1812620', '1070560', '1391110', '1628350', '250820', '1493710', '2180100', '1826330']);
function steam(steamPath) {
  const roots = new Set();
  for (const p of [steamPath, 'C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam']) if (exists(p)) roots.add(path.normalize(p));
  const libs = new Set(roots);
  for (const r of roots) if (exists(path.join(r, 'steam.exe'))) { steamInfo.exe = path.join(r, 'steam.exe'); break; }
  for (const r of roots) {
    try {
      const vdf = fs.readFileSync(path.join(r, 'steamapps', 'libraryfolders.vdf'), 'utf8');
      for (const m of vdf.matchAll(/"path"\s+"([^"]+)"/g)) libs.add(path.normalize(m[1].replace(/\\\\/g, '\\')));
    } catch {}
  }
  const games = [], seen = new Set();
  const user = [...roots].map(steamUser).find(Boolean);
  if (user) {
    steamInfo.user = { id64: user.id64, name: user.name };
    steamInfo.apps = user.apps || {};
    const root = [...roots].find(r => exists(path.join(r, 'config', 'loginusers.vdf')));
    steamInfo.libcache = root ? path.join(root, 'userdata', String(BigInt(user.id64) - 76561197960265728n), 'config', 'librarycache') : null;
  }
  steamInfo.libs = [...libs];
  steamInfo.installed = new Set();
  for (const lib of libs) {
    const dir = path.join(lib, 'steamapps');
    let files = []; try { files = fs.readdirSync(dir).filter(f => /^appmanifest_\d+\.acf$/i.test(f)); } catch { continue; }
    for (const f of files) {
      let t; try { t = fs.readFileSync(path.join(dir, f), 'utf8'); } catch { continue; }
      const g = k => (t.match(new RegExp('"' + k + '"\\s+"([^"]*)"', 'i')) || [])[1];
      const id = g('appid'), name = g('name');
      if (!id || !name || seen.has(id) || STEAM_SKIP.has(id) || /redistributable|steamworks|proton|steam linux runtime|soundtrack|dedicated server|sdk$/i.test(name)) continue;
      seen.add(id); steamInfo.installed.add(id);
      const flags = Number(g('StateFlags')) || 0;
      const cdn = `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}`;
      games.push({
        id: 'steam-' + id, source: 'steam', name, dir: path.join(dir, 'common', g('installdir') || ''),
        launch: { type: 'url', url: 'steam://rungameid/' + id },
        update: { type: 'url', url: 'steam://nav/downloads' },
        cover: `${cdn}/library_600x900.jpg`, coverAlt: `${cdn}/header.jpg`, hero: `${cdn}/library_hero.jpg`, logoImg: `${cdn}/logo.png`,
        // Bits de StateFlags: 2 = actualización requerida, 512/1024 = actualizando
        needsUpdate: (flags & (2 | 512 | 1024 | 1048576)) !== 0,
        sizeBytes: Number(g('SizeOnDisk')) || 0,
        playtimeMin: user && user.apps[id] ? Number(ci(user.apps[id], 'Playtime')) || 0 : null,
        lastPlayedStore: user && user.apps[id] ? (Number(ci(user.apps[id], 'LastPlayed')) || 0) * 1000 : 0,
      });
    }
  }
  return games;
}

// ---------- Epic Games ----------
function epic() {
  const pd = process.env.ProgramData || 'C:\\ProgramData';
  const games = [], seen = new Set();
  const manDir = path.join(pd, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests');
  let files = []; try { files = fs.readdirSync(manDir).filter(f => f.endsWith('.item')); } catch {}
  for (const f of files) {
    let m; try { m = JSON.parse(fs.readFileSync(path.join(manDir, f), 'utf8')); } catch { continue; }
    if (!m.DisplayName || !m.AppName || seen.has(m.AppName)) continue;
    if (m.bIsApplication === false || /^UE_/.test(m.AppName) || (m.AppCategories && !m.AppCategories.some(c => /game/i.test(c)) && m.AppCategories.some(c => /plugin|engine/i.test(c)))) continue;
    if (!exists(m.InstallLocation)) continue;
    seen.add(m.AppName);
    const key = m.CatalogNamespace && m.CatalogItemId ? `${m.CatalogNamespace}%3A${m.CatalogItemId}%3A${m.AppName}` : m.AppName;
    games.push({
      id: 'epic-' + m.AppName, source: 'epic', name: m.DisplayName, dir: m.InstallLocation,
      launch: { type: 'url', url: `com.epicgames.launcher://apps/${key}?action=launch&silent=true` },
      needsUpdate: !!m.bIsIncompleteInstall,
    });
  }
  // Respaldo: lista general del launcher de Epic
  try {
    const dat = JSON.parse(fs.readFileSync(path.join(pd, 'Epic', 'UnrealEngineLauncher', 'LauncherInstalled.dat'), 'utf8'));
    for (const it of dat.InstallationList || []) {
      if (!it.AppName || seen.has(it.AppName) || /^UE_/.test(it.AppName) || !exists(it.InstallLocation)) continue;
      seen.add(it.AppName);
      const key = it.NamespaceId && it.ItemId ? `${it.NamespaceId}%3A${it.ItemId}%3A${it.AppName}` : it.AppName;
      games.push({ id: 'epic-' + it.AppName, source: 'epic', name: path.basename(it.InstallLocation), dir: it.InstallLocation,
        launch: { type: 'url', url: `com.epicgames.launcher://apps/${key}?action=launch&silent=true` } });
    }
  } catch {}
  // Último respaldo: carpetas dentro de "Epic Games" (ej. Fortnite)
  for (const base of ['C:\\Program Files\\Epic Games', 'C:\\Program Files (x86)\\Epic Games']) {
    let ents = []; try { ents = fs.readdirSync(base, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      if (!e.isDirectory() || /launcher|directx|^ue_/i.test(e.name)) continue;
      const appName = e.name.replace(/\s+/g, '');
      if ([...seen].some(s => norm(s) === norm(appName)) || games.some(g => norm(g.name) === norm(e.name))) continue;
      seen.add(appName);
      games.push({ id: 'epic-' + appName, source: 'epic', name: e.name, dir: path.join(base, e.name),
        launch: { type: 'url', url: `com.epicgames.launcher://apps/${appName}?action=launch&silent=true` } });
    }
  }
  return games;
}

// ---------- EA / Ubisoft / Rockstar (desde el registro) ----------
const STORE_DIR = /\\steamapps\\|\\Epic Games\\|\\XboxGames\\|\\WindowsApps\\/i;
function ea(reg) {
  const out = [];
  for (const u of arr(reg && reg.uninstall)) {
    if (!/electronic arts|\bea\b|ea sports|respawn|bioware|criterion|codemasters|\bdice\b/i.test(u.publisher || '')) continue;
    if (/ea app|ea desktop|origin|anti-?cheat|javelin|redist|eabackgroundservice|touchup/i.test(u.name)) continue;
    if (!exists(u.dir) || inside(u.dir, STORE_DIR)) continue;
    const exe = mainExe(u.dir, u.name, u.icon);
    if (exe) out.push({ id: 'ea-' + norm(u.name), source: 'ea', name: u.name, dir: u.dir, launch: { type: 'exe', path: exe } });
  }
  return out;
}
function ubisoft(reg) {
  const names = {};
  for (const u of arr(reg && reg.uninstall)) { const m = /^Uplay Install (\d+)$/i.exec(u.key || ''); if (m) names[m[1]] = u.name; }
  return arr(reg && reg.ubisoft).filter(u => exists(u.dir) && !inside(u.dir, STORE_DIR)).map(u => ({
    id: 'ubisoft-' + u.id, source: 'ubisoft', name: names[u.id] || path.basename(String(u.dir).replace(/[\\/]+$/, '')), dir: u.dir,
    launch: { type: 'url', url: `uplay://launch/${u.id}/0` },
  }));
}
const ROCKSTAR_EXE = ['PlayGTAV.exe', 'GTA5_Enhanced.exe', 'RDR2.exe', 'PlayRDR.exe', 'LaunchGTAIV.exe', 'LANoire.exe', 'MaxPayne3.exe', 'Bully.exe', 'gta3.exe', 'gta-vc.exe', 'gta_sa.exe'];
function rockstar(reg) {
  const out = [], seen = new Set();
  const cands = [
    ...arr(reg && reg.rockstar).map(r => ({ name: r.name, dir: r.dir })),
    ...arr(reg && reg.uninstall).filter(u => /rockstar games/i.test(u.publisher || '')).map(u => ({ name: u.name, dir: u.dir, icon: u.icon })),
  ];
  for (const c of cands) {
    if (!c.name || /launcher|social club|rockstar games$/i.test(c.name) || !exists(c.dir) || inside(c.dir, STORE_DIR) || seen.has(norm(c.name))) continue;
    const exe = mainExe(c.dir, c.name, c.icon, ROCKSTAR_EXE);
    if (!exe) continue;
    seen.add(norm(c.name));
    out.push({ id: 'rockstar-' + norm(c.name), source: 'rockstar', name: c.name, dir: c.dir, launch: { type: 'exe', path: exe } });
  }
  return out;
}

// ---------- Xbox / Microsoft Store ----------
function xbox(list) {
  return arr(list).filter(x => x && x.pfn && x.appId).map(x => {
    let name = [x.name, x.vname].find(n => n && !/^ms-resource:/i.test(n));
    if (!name) { const m = /XboxGames\\([^\\]+)/i.exec(x.dir || ''); name = m ? m[1] : String(x.pkg).split('.').pop().replace(/([a-z])([A-Z])/g, '$1 $2'); }
    let logo = null;
    if (x.logo) { const p = path.join(x.dir, x.logo); const base = p.replace(/\.png$/i, ''); logo = exists(p) ? p : [base + '.scale-200.png', base + '.scale-100.png'].find(exists) || null; }
    return { id: 'xbox-' + x.pfn, source: 'xbox', name, dir: x.dir, logo,
      launch: { type: 'appx', aumid: `${x.pfn}!${x.appId}` } };
  });
}

// ---------- Roblox ----------
// RobloxPlayerBeta.exe más nuevo (Roblox cambia de carpeta en cada actualización)
function robloxPlayer() {
  const la = process.env.LOCALAPPDATA || '';
  const dirs = [path.join(la, 'Roblox', 'Versions'), 'C:/Program Files (x86)/Roblox/Versions', path.join(la, 'Bloxstrap', 'Versions')];
  for (const d of dirs) {
    let vs = []; try { vs = fs.readdirSync(d); } catch { continue; }
    const found = vs.map(v => path.join(d, v, 'RobloxPlayerBeta.exe')).filter(exists)
      .map(f => ({ f, t: (() => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } })() })).sort((x, y) => y.t - x.t);
    if (found.length) return found[0].f;
  }
  return null;
}
function roblox() {
  const player = robloxPlayer();
  if (!player) return [];
  // Abre la app de Roblox directo (sin pasar por la web); Roblox se actualiza solo al abrir
  return [{ id: 'roblox', source: 'roblox', name: 'Roblox', dir: path.dirname(player), exe: player, launch: { type: 'roblox' } }];
}

async function detectAll() {
  const [reg, xb] = await Promise.all([ps(REG_SCRIPT), ps(XBOX_SCRIPT)]);
  const parts = [
    ['steam', () => steam(reg && reg.steam)], ['epic', epic], ['ea', () => ea(reg)], ['rockstar', () => rockstar(reg)],
    ['ubisoft', () => ubisoft(reg)], ['xbox', () => xbox(xb)], ['roblox', roblox],
  ];
  const games = [];
  for (const [, fn] of parts) { try { games.push(...fn()); } catch (e) { console.error(e); } }
  return games;
}

const steamInfo = { user: null, exe: null, apps: {}, libcache: null, installed: new Set() };
module.exports = { robloxPlayer, detectAll, norm, steamInfo };

if (require.main === module) detectAll().then(g => console.log(g.map(x => `[${x.source}] ${x.name}${x.needsUpdate ? ' (update)' : ''}  -> ${x.launch.url || x.launch.path || x.launch.aumid}`).join('\n')));
