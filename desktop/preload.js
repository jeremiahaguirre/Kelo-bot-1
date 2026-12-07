// Kelo-1 World — the only bridge between the web page and the desktop app.
// Exposes a tiny API: secure key storage, two menu events and the reference-photo image search. Nothing else from Node is available.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('keloDesktop', {
  isDesktop: true,
  getKeys: () => ipcRenderer.invoke('kelo:get-keys'),
  setKeys: (keys) => ipcRenderer.invoke('kelo:set-keys', keys),
  // Reference photos for his paintings: a DuckDuckGo image search and the pictures it found
  imageSearch: (query) => ipcRenderer.invoke('kelo:image-search', String(query || '').slice(0, 80)),
  fetchImage: (url) => ipcRenderer.invoke('kelo:image-fetch', String(url || '').slice(0, 2048)),
  onOpenSettings: (callback) => ipcRenderer.on('kelo:open-settings', () => callback()),
  onToggleMenu: (callback) => ipcRenderer.on('kelo:toggle-menu', () => callback()),
  setTrayStatus: (text) => ipcRenderer.send('kelo:tray-status', String(text || '').slice(0, 120)),
  // Updates: the game from the website, the app from its GitHub Releases (desktop/content.js, desktop/shell-updater.js)
  updates: {
    info: () => ipcRenderer.invoke('kelo:updates-info'),
    check: () => ipcRenderer.invoke('kelo:updates-check'),
    restart: () => ipcRenderer.invoke('kelo:updates-restart'),
    openReleasesPage: () => ipcRenderer.invoke('kelo:updates-open-page'),
    onStatus: (callback) => ipcRenderer.on('kelo:updates-status', (_e, info) => callback(info)),
    // the game says it has started (the app then trusts a downloaded build); and before a restart it saves
    booted: () => { keloBooted = true; ipcRenderer.send('kelo:booted'); },
    onFlush: (save) => ipcRenderer.on('kelo:flush', () => { try { save(); } catch (e) {} ipcRenderer.send('kelo:flushed'); })
  },
  // His memory, stored as files on disk with a 10 GB budget (synchronous, like localStorage)
  memory: {
    getItem: (key) => ipcRenderer.sendSync('kelo:memory-get', key),
    setItem: (key, value) => {
      const result = ipcRenderer.sendSync('kelo:memory-set', key, String(value));
      if (!result || !result.ok) {
        const err = new Error(result && result.error === 'quota' ? 'Kelo-1 memory is full (10 GB)' : 'Could not save memory');
        err.name = result && result.error === 'quota' ? 'QuotaExceededError' : 'Error';
        throw err;
      }
    },
    removeItem: (key) => ipcRenderer.sendSync('kelo:memory-remove', key),
    keys: () => ipcRenderer.sendSync('kelo:memory-keys'),
    usage: () => ipcRenderer.sendSync('kelo:memory-usage')
  }
});

// An uncaught error before the game has started: the app falls back to the installed game if this is a
// downloaded build (desktop/main.js). (The listener sees the page's errors: DOM events reach both worlds.)
let keloBooted = false;
window.addEventListener('error', (e) => { if (!keloBooted) ipcRenderer.send('kelo:boot-error', (e && e.message) || 'error'); });
