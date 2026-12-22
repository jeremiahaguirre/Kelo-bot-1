// Kelo-1 World — Windows desktop app (Electron main process).
// Loads the same web files the GitHub Pages site uses, adds a native Settings menu,
// and keeps API keys encrypted with the operating system's protection (Windows DPAPI).

const { app, BrowserWindow, Menu, Tray, nativeImage, ipcMain, safeStorage, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { fileURLToPath } = require('url');
const imageSearch = require('./imagesearch');
const content = require('./content');
const shellUpdater = require('./shell-updater');
const { makeRetry } = require('./retry');

// The app's own pages (index.html, shop.html...) live in the installed folder, or in the last game
// update downloaded and checked by desktop/content.js; nothing else is trusted
const APP_DIR = path.join(__dirname, '..');
function realPath(p) {
  try { return fs.realpathSync(p); }
  catch (e) { return null; }
}
const APP_DIR_REAL = realPath(APP_DIR);
let RUN_DIR = APP_DIR;
let RUN_DIR_REAL = APP_DIR_REAL;
const framePathCache = new Map();
const MAX_MEMORY_ITEM_BYTES = 256 * 1024 * 1024;

// Windows may expose the same directory through an 8.3 short path in a file:// URL
// (for example RUNNER~1) while __dirname contains its long name. Compare filesystem
// canonical paths, not URL string prefixes; still reject non-file URLs and paths outside
// the installed app or the selected, checksum-verified content directory.
function canonicalFileUrl(url) {
  if (typeof url !== 'string') return null;
  if (framePathCache.has(url)) return framePathCache.get(url);
  let result = null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'file:' || parsed.host) throw new Error('not a local file URL');
    result = realPath(fileURLToPath(parsed));
  } catch (e) {}
  if (framePathCache.size >= 64) framePathCache.clear();
  framePathCache.set(url, result);
  return result;
}
function isWithinDirectory(root, target) {
  if (!root || !target) return false;
  const relative = path.relative(root, target);
  return relative !== '' && relative !== '..' &&
    !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}
function isAppUrl(url) {
  const target = canonicalFileUrl(url);
  return Boolean(target &&
    (isWithinDirectory(APP_DIR_REAL, target) || isWithinDirectory(RUN_DIR_REAL, target)));
}

// Only answer requests that come from the app's own page in its own window
function fromAppPage(event) {
  const url = event.senderFrame ? event.senderFrame.url : '';
  return isAppUrl(url);
}

// Only https and mailto links leave the app, and only to the normal browser / mail app
function openExternalSafely(url) {
  try {
    const { protocol } = new URL(url);
    if (protocol === 'https:' || protocol === 'mailto:') shell.openExternal(url);
  } catch (e) {}
}

// On a computer with two graphics chips (most gaming laptops), draw with the fast one. Electron's documented switch;
// it does nothing where there is only one. Must be set before the app is ready.
app.commandLine.appendSwitch('force_high_performance_gpu');

// One copy of the app at a time, so two windows never write his memory at once
if (!app.requestSingleInstanceLock()) app.quit();
app.isQuitting = false;
let tray = null;

const KEYS_FILE = () => path.join(app.getPath('userData'), 'api-keys.bin');

// --- Kelo-1's memory on disk (up to 10 GB) ---------------------------------------------------
// The web version keeps his brain in browser storage (about 5 MB). In the desktop app every
// saved part of his brain is a file in <userData>/kelo-memory, with a 10 GB budget.
const MEMORY_QUOTA_BYTES = 10 * 1024 * 1024 * 1024;
const MEMORY_DIR = () => path.join(app.getPath('userData'), 'kelo-memory');
const memorySizes = new Map();

function memoryFile(key) {
  // Only Kelo-1's own keys, and never API keys (those live in the encrypted key file)
  if (typeof key !== 'string' || !/^kelo1_[a-z0-9_]{1,80}$/i.test(key) || /api_key/i.test(key)) return null;
  return path.join(MEMORY_DIR(), `${key}.json`);
}

function loadMemorySizes() {
  fs.mkdirSync(MEMORY_DIR(), { recursive: true });
  for (const name of fs.readdirSync(MEMORY_DIR())) {
    if (!name.endsWith('.json') || !memoryFile(name.slice(0, -5))) continue;
    try { memorySizes.set(name, fs.statSync(path.join(MEMORY_DIR(), name)).size); } catch (e) {}
  }
}

function memoryUsage() {
  let total = 0;
  for (const size of memorySizes.values()) total += size;
  return total;
}

ipcMain.on('kelo:memory-get', (event, key) => {
  if (!fromAppPage(event)) { event.returnValue = null; return; }
  const file = memoryFile(key);
  try { event.returnValue = file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null; } catch (e) { event.returnValue = null; }
});

ipcMain.on('kelo:memory-set', (event, key, value) => {
  const file = fromAppPage(event) ? memoryFile(key) : null;
  if (!file || typeof value !== 'string') { event.returnValue = { ok: false, error: 'invalid' }; return; }
  if (Buffer.byteLength(value, 'utf8') > MAX_MEMORY_ITEM_BYTES) { event.returnValue = { ok: false, error: 'too-large' }; return; }
  const name = path.basename(file);
  const bytes = Buffer.byteLength(value, 'utf8');
  if (memoryUsage() - (memorySizes.get(name) || 0) + bytes > MEMORY_QUOTA_BYTES) {
    event.returnValue = { ok: false, error: 'quota' };
    return;
  }
  try {
    // Write to a temp file first so a crash mid-save never corrupts his memory
    fs.writeFileSync(`${file}.tmp`, value, 'utf8');
    fs.renameSync(`${file}.tmp`, file);
    memorySizes.set(name, bytes);
    event.returnValue = { ok: true };
  } catch (e) {
    event.returnValue = { ok: false, error: e.message };
  }
});

ipcMain.on('kelo:memory-remove', (event, key) => {
  const file = fromAppPage(event) ? memoryFile(key) : null;
  try { if (file && fs.existsSync(file)) fs.unlinkSync(file); memorySizes.delete(path.basename(file || '')); } catch (e) {}
  event.returnValue = true;
});

ipcMain.on('kelo:memory-keys', (event) => {
  if (!fromAppPage(event)) { event.returnValue = []; return; }
  event.returnValue = [...memorySizes.keys()].map(n => n.replace(/\.json$/, ''));
});

ipcMain.on('kelo:memory-usage', (event) => {
  if (!fromAppPage(event)) { event.returnValue = null; return; }
  event.returnValue = { used: memoryUsage(), quota: MEMORY_QUOTA_BYTES };
});
// the AI keys, and the optional photo-source keys for his reference photos (js/refsources.js)
const ALLOWED_KEYS = ['gemini', 'anthropic', 'pexels', 'unsplash', 'pixabay', 'flickr', 'smithsonian', 'europeana', 'rijksmuseum'];
// If the system can't encrypt (rare), keys are kept in memory for this session only, never written in plain text
let sessionOnlyKeys = null;

function emptyKeys() {
  return Object.fromEntries(ALLOWED_KEYS.map(k => [k, '']));
}

function readKeys() {
  if (sessionOnlyKeys) return { ...sessionOnlyKeys };
  try {
    if (!safeStorage.isEncryptionAvailable()) return emptyKeys();
    const raw = fs.readFileSync(KEYS_FILE());
    const json = safeStorage.decryptString(raw);
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') return emptyKeys();
    return Object.fromEntries(ALLOWED_KEYS.map(k => [k, typeof parsed[k] === 'string' ? parsed[k] : '']));
  } catch (e) {
    return emptyKeys();
  }
}

function writeKeys(keys) {
  const clean = Object.fromEntries(ALLOWED_KEYS.map(k => [k, typeof keys?.[k] === 'string' ? keys[k].trim().slice(0, 300) : '']));
  if (!safeStorage.isEncryptionAvailable()) {
    sessionOnlyKeys = clean;
    try { fs.unlinkSync(KEYS_FILE()); } catch (e) {}
    return true;
  }
  sessionOnlyKeys = null;
  const empty = ALLOWED_KEYS.every(k => !clean[k]);
  if (empty) {
    // Removing every key deletes the key file altogether
    try { fs.unlinkSync(KEYS_FILE()); } catch (e) {}
    return true;
  }
  fs.writeFileSync(KEYS_FILE(), safeStorage.encryptString(JSON.stringify(clean)), { mode: 0o600 });
  return true;
}

let contentChecksStarted = false;
const contentRetry = makeRetry(() => content.checkForContentUpdate(RUN_DIR));
content.onStatus(s => {
  if (contentChecksStarted) contentRetry.settle(s.state);
  // the newest game wants a newer app: fetch that at once
  if (s.state === 'needs-app-update') shellUpdater.checkShell();
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#020617',
    title: 'Kelo-1 World',
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
      spellcheck: false
    }
  });

  // Links (Wikipedia articles, GitHub) open in the normal browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => {
    // His own shop page opens in a window of its own; everything else goes to the normal browser
    if (isAppUrl(url)) return { action: 'allow', overrideBrowserWindowOptions: { webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } } };
    openExternalSafely(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    // Only the app's own files may load in the window
    if (!isAppUrl(url)) {
      event.preventDefault();
      openExternalSafely(url);
    }
  });
  win.webContents.on('will-attach-webview', (event) => event.preventDefault());

  const menu = Menu.buildFromTemplate([
    {
      label: 'Kelo-1',
      submenu: [
        { label: 'Settings (API keys)…', accelerator: 'CmdOrCtrl+,', click: () => win.webContents.send('kelo:open-settings') },
        { label: 'Open Menu', accelerator: 'CmdOrCtrl+M', click: () => win.webContents.send('kelo:toggle-menu') },
        { type: 'separator' },
        { label: 'Open Memory Folder', click: () => shell.openPath(MEMORY_DIR()) },
        { role: 'reload' },
        { role: 'togglefullscreen' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        { label: 'Project on GitHub', click: () => shell.openExternal('https://github.com/jeremiahaguirre/Kelo-bot-1') },
        { label: 'Get a Gemini API key', click: () => shell.openExternal('https://aistudio.google.com/app/apikey') },
        { label: 'Get an Anthropic API key', click: () => shell.openExternal('https://platform.claude.com/') },
        { type: 'separator' },
        { role: 'toggleDevTools' }
      ]
    }
  ]);
  Menu.setApplicationMenu(menu);

  // The game: the last checked update if there is one, else the installed game. If the update fails to
  // load, it is marked bad and the installed game loads instead (desktop/content.js).
  // A downloaded build must start its game: the page says "booted" once the game loop runs. A load
  // failure, a crash, an uncaught error before that, or no "booted" within 2 minutes: the build is
  // marked bad (never taken again) and the installed game loads instead.
  let firstLoad = true, booted = false, bootTimer = null;
  const fallBack = (why) => {
    if (RUN_DIR === APP_DIR || booted) return;
    console.warn('game update failed to start, back to the installed game:', why);
    clearTimeout(bootTimer);
    content.markBad(content.status.build);
    RUN_DIR = APP_DIR; RUN_DIR_REAL = APP_DIR_REAL;
    content.useInstalled(APP_DIR);
    firstLoad = true;
    win.loadFile(path.join(APP_DIR, 'index.html'));
  };
  bootWatch = { fallBack, booted: () => { booted = true; clearTimeout(bootTimer); } };
  if (RUN_DIR !== APP_DIR) bootTimer = setTimeout(() => fallBack('no boot signal in 2 minutes'), 120000);
  win.webContents.on('did-fail-load', (_e, code, desc, url, isMain) => { if (isMain && firstLoad) fallBack(`${code} ${desc}`); });
  win.webContents.on('render-process-gone', (_e, details) => { if (!booted) fallBack(details && details.reason); });
  win.webContents.on('did-finish-load', () => {
    if (!firstLoad) return;
    firstLoad = false;
    if (contentChecksStarted) return;
    contentChecksStarted = true;
    // look for updates once the game is running (not during its start), then every few hours
    setTimeout(() => content.checkForContentUpdate(RUN_DIR), 15000);
    setInterval(() => content.checkForContentUpdate(RUN_DIR), 4 * 60 * 60 * 1000);
    shellUpdater.startShellChecks();
  });
  const send = () => { if (!win.isDestroyed()) win.webContents.send('kelo:updates-status', updatesInfo()); };
  const unsubContent = content.onStatus(send);
  const unsubShell = shellUpdater.onStatus(send);
  win.on('closed', () => { clearTimeout(bootTimer); unsubContent(); unsubShell(); });
  win.loadFile(path.join(RUN_DIR, 'index.html'));
}

// What Settings shows: the app's version, which game build runs and where from, and both updaters
function updatesInfo() {
  return { appVersion: app.getVersion(), content: { ...content.status }, shell: { ...shellUpdater.status } };
}
ipcMain.handle('kelo:updates-info', (event) => (fromAppPage(event) ? updatesInfo() : null));
ipcMain.handle('kelo:updates-check', async (event) => {
  if (!fromAppPage(event)) return null;
  await Promise.all([content.checkForContentUpdate(RUN_DIR), shellUpdater.checkShell()]);
  return updatesInfo();
});
// The page tells us its game is running (and, before that, if it hit an uncaught error)
let bootWatch = null;
ipcMain.on('kelo:booted', (event) => {
  if (!fromAppPage(event)) return;
  if (bootWatch) bootWatch.booted();
  shellUpdater.shellBooted().catch(() => {});
});
ipcMain.on('kelo:boot-error', (event, msg) => { if (fromAppPage(event) && bootWatch) bootWatch.fallBack(`error before start: ${String(msg).slice(0, 200)}`); });
// Before a restart the page saves his state and memory (as it does when closed), then the app quits
// normally (before-quit, pagehide) and starts again
function flushPage(win) {
  return new Promise(resolve => {
    if (!win || win.isDestroyed()) return resolve(false);
    const done = (event) => { if (event.sender === win.webContents) { clearTimeout(t); ipcMain.removeListener('kelo:flushed', done); resolve(true); } };
    const t = setTimeout(() => { ipcMain.removeListener('kelo:flushed', done); resolve(false); }, 5000);
    ipcMain.on('kelo:flushed', done);
    win.webContents.send('kelo:flush');
  });
}
// Restart: the new app if one is ready, else start again on the downloaded game
ipcMain.handle('kelo:updates-restart', async (event) => {
  if (!fromAppPage(event)) return false;
  const win = BrowserWindow.fromWebContents(event.sender);
  if (shellUpdater.status.state === 'ready') {
    if (!(await shellUpdater.prepareShellUpdate())) return false;
    await flushPage(win);
    return shellUpdater.installShellUpdate();
  }
  if (content.status.state === 'ready') {
    const saved = await flushPage(win);
    console.log('restart to update: page saved', saved);
    // (tests start the app again themselves: KELO_CONTENT_TEST + KELO_NO_RELAUNCH)
    if (!(process.env.KELO_CONTENT_TEST === '1' && process.env.KELO_NO_RELAUNCH === '1')) {
      // the portable app runs from a folder its .exe unpacks and deletes again: start that .exe, not the unpacked copy
      const portable = process.env.PORTABLE_EXECUTABLE_FILE;
      if (portable) app.relaunch({ execPath: portable, args: [] }); else app.relaunch();
    }
    app.quit();
    return true;
  }
  return false;
});

ipcMain.handle('kelo:get-keys', (event) => (fromAppPage(event) ? readKeys() : emptyKeys()));
ipcMain.handle('kelo:set-keys', (event, keys) => (fromAppPage(event) ? writeKeys(keys) : false));
// DuckDuckGo image search for his reference photos (js/refpaint.js): only words go out, and only
// pictures one of these searches returned can be downloaded (desktop/imagesearch.js)
ipcMain.handle('kelo:image-search', (event, query) => (fromAppPage(event) && typeof query === 'string' ? imageSearch.searchImages(query) : { ok: false, results: [] }));
ipcMain.handle('kelo:image-fetch', (event, url) => (fromAppPage(event) && typeof url === 'string' ? imageSearch.fetchImage(url) : { ok: false }));

ipcMain.on('kelo:tray-status', (event, text) => {
  if (!fromAppPage(event) || !tray || typeof text !== 'string') return;
  const clean = text.replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
  if (clean) tray.setToolTip(`Kelo-1 World — ${clean}`);
});

function getMainWindow() {
  return BrowserWindow.getAllWindows()[0] || null;
}

function toggleOrFocusMainWindow() {
  const win = getMainWindow();
  if (!win) {
    createWindow();
    return;
  }
  if (!win.isVisible() || win.isMinimized()) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  } else if (!win.isFocused()) {
    win.focus();
  } else {
    win.hide();
  }
}

function createTray() {
  try {
    const iconCandidates = [
      path.join(APP_DIR, 'build', 'icon.png'),
      path.join(APP_DIR, 'build', 'icon.ico'),
      path.join(APP_DIR, 'resources', 'icon-only.png'),
      path.join(APP_DIR, 'icon.ico'),
      path.join(APP_DIR, 'icon.png')
    ];
    const iconPath = iconCandidates.find((p) => {
      try { return fs.existsSync(p); } catch (e) { return false; }
    });
    if (!iconPath) return;
    const icon = nativeImage.createFromPath(iconPath);
    if (!icon || icon.isEmpty()) return;

    tray = new Tray(icon);
    tray.setToolTip('Kelo-1 World');
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show/Hide Kelo-1 World',
        click: () => {
          const win = getMainWindow();
          if (!win) { createWindow(); return; }
          if (win.isVisible() && !win.isMinimized()) {
            win.hide();
          } else {
            if (win.isMinimized()) win.restore();
            win.show();
            win.focus();
          }
        }
      },
      {
        label: 'Check for Updates',
        click: () => {
          const win = getMainWindow();
          if (win) {
            if (win.isMinimized()) win.restore();
            win.show();
            win.focus();
            win.webContents.send('kelo:open-settings');
          }
          Promise.all([content.checkForContentUpdate(RUN_DIR), shellUpdater.checkShell()]).catch(() => {});
        }
      },
      {
        label: 'Open Memory Folder',
        click: () => shell.openPath(MEMORY_DIR())
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          app.isQuitting = true;
          app.quit();
        }
      }
    ]);
    tray.setContextMenu(contextMenu);
    tray.on('click', toggleOrFocusMainWindow);
  } catch (e) {
    // Headless or missing tray support should never crash the app
  }
}

app.on('before-quit', () => {
  app.isQuitting = true;
});

app.whenReady().then(() => {
  // The game never needs the camera, microphone, location or notifications: refuse every request
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  loadMemorySizes();
  RUN_DIR = content.chooseContentDir(APP_DIR);
  RUN_DIR_REAL = realPath(RUN_DIR);
  if (!RUN_DIR_REAL) { RUN_DIR = APP_DIR; RUN_DIR_REAL = APP_DIR_REAL; content.useInstalled(APP_DIR); }
  createWindow();
  createTray();
  app.on('second-instance', () => {
    if (app.isQuitting) return;
    const win = getMainWindow();
    if (!win || win.isDestroyed()) { createWindow(); return; }
    if (win.isMinimized()) win.restore();
    if (!win.isVisible()) win.show();
    win.focus();
  });
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
