const { contextBridge, ipcRenderer } = require('electron');
const call = (ch, ...a) => ipcRenderer.invoke(ch, ...a);

contextBridge.exposeInMainWorld('lobby', {
  state: () => call('state'),
  rescan: () => call('rescan'),
  launch: id => call('launch', id),
  openUpdate: id => call('open-update', id),
  override: (id, patch) => call('override', id, patch),
  settings: patch => call('settings', patch),
  addManual: () => call('add-manual'),
  removeManual: id => call('remove-manual', id),
  setArgs: (id, args) => call('set-args', id, args),
  pickCover: id => call('pick-cover', id),
  openFolder: id => call('open-folder', id),
  win: a => call('win', a),
  details: id => call('details', id),
  webCovers: id => call('web-covers', id),
  setWebCover: (id, url) => call('set-web-cover', id, url),
  setSgdbKey: key => call('set-sgdb-key', key),
  backupSave: () => call('backup-save'),
  backupRestore: () => call('backup-restore'),
  openLink: url => call('open-external', url),
  updateState: () => call('update-state'),
  checkUpdate: () => call('update-check'),
  installUpdate: () => call('update-install'),
  onUpdate: fn => ipcRenderer.on('updater', (_e, v) => fn(v)),
  onMaximized: fn => ipcRenderer.on('maximized', (_e, v) => fn(v)),
});
