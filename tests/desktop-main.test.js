'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const Module = require('node:module');
const EventEmitter = require('node:events');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const MAIN_MOD = path.join(ROOT, 'desktop', 'main.js');
const ALLOWED_KEYS = ['gemini', 'anthropic', 'pexels', 'unsplash', 'pixabay', 'flickr', 'smithsonian', 'europeana', 'rijksmuseum'];

function loadDesktopMain({ userDataDir, encryptionAvailable = true, contentStub, shellStub } = {}) {
  delete require.cache[MAIN_MOD];

  const appEvents = new EventEmitter();
  let readyResolve;
  const readyPromise = new Promise((r) => { readyResolve = r; });

  const ipcOnHandlers = new Map();
  const ipcHandleHandlers = new Map();
  const windows = [];
  const trays = [];
  const createdImagePaths = [];

  class FakeWindow extends EventEmitter {
    constructor(opts) {
      super();
      this.opts = opts;
      this._visible = true;
      this._minimized = false;
      this._focused = false;
      this._destroyed = false;
      this.loadedFiles = [];
      this.sent = [];
      this.showCalls = 0;
      this.hideCalls = 0;
      this.restoreCalls = 0;
      this.focusCalls = 0;
      this.webContents = Object.assign(new EventEmitter(), {
        setWindowOpenHandler: () => {},
        send: (ch, ...args) => { this.sent.push([ch, ...args]); }
      });
      windows.push(this);
    }
    loadFile(p) { this.loadedFiles.push(p); }
    isVisible() { return this._visible; }
    isMinimized() { return this._minimized; }
    isFocused() { return this._focused; }
    isDestroyed() { return this._destroyed; }
    show() { this._visible = true; this.showCalls++; }
    hide() { this._visible = false; this._focused = false; this.hideCalls++; }
    restore() { this._minimized = false; this.restoreCalls++; }
    focus() { this._focused = true; this.focusCalls++; }
    close() {
      this._destroyed = true;
      const idx = windows.indexOf(this);
      if (idx >= 0) windows.splice(idx, 1);
      this.emit('closed');
    }
  }
  FakeWindow.getAllWindows = () => windows;
  FakeWindow.fromWebContents = (wc) => windows.find(w => w.webContents === wc) || null;

  class FakeTray extends EventEmitter {
    constructor(icon) {
      super();
      this.icon = icon;
      this.tooltips = [];
      this.menu = null;
      trays.push(this);
    }
    setToolTip(t) { this.tooltips.push(t); }
    setContextMenu(m) { this.menu = m; }
  }

  const electronMock = {
    app: Object.assign(appEvents, {
      requestSingleInstanceLock: () => true,
      quit: () => {},
      relaunch: () => {},
      getPath: (name) => (name === 'userData' ? userDataDir : userDataDir),
      getVersion: () => '1.1.4',
      whenReady: () => readyPromise
    }),
    BrowserWindow: FakeWindow,
    Menu: {
      buildFromTemplate: (tpl) => ({ tpl }),
      setApplicationMenu: () => {}
    },
    Tray: FakeTray,
    nativeImage: {
      createFromPath: (p) => {
        createdImagePaths.push(p);
        return { path: p, isEmpty: () => false };
      }
    },
    ipcMain: {
      on: (ch, fn) => { ipcOnHandlers.set(ch, fn); },
      removeListener: (ch) => { ipcOnHandlers.delete(ch); },
      handle: (ch, fn) => { ipcHandleHandlers.set(ch, fn); }
    },
    safeStorage: {
      isEncryptionAvailable: () => encryptionAvailable,
      encryptString: (s) => Buffer.from('ENC:' + s, 'utf8'),
      decryptString: (buf) => {
        const str = Buffer.isBuffer(buf) ? buf.toString('utf8') : String(buf);
        if (!str.startsWith('ENC:')) throw new Error('corrupt');
        return str.slice(4);
      }
    },
    shell: { openExternal: () => {}, openPath: () => {} },
    session: {
      defaultSession: {
        setPermissionRequestHandler: () => {},
        setPermissionCheckHandler: () => {}
      }
    }
  };

  const defaultContent = contentStub || {
    status: { state: 'idle', build: null },
    chooseContentDir: (appDir) => appDir,
    useInstalled: () => {},
    checkForContentUpdate: async () => ({ state: 'idle' }),
    markBad: () => {},
    onStatus: () => () => {}
  };
  const defaultShell = shellStub || {
    status: { state: 'idle' },
    checkShell: async () => ({ state: 'idle' }),
    startShellChecks: () => {},
    installShellUpdate: () => false,
    onStatus: () => () => {},
    RELEASES_PAGE: 'https://github.com/jeremiahaguirre/Kelo-bot-1/releases/latest'
  };

  const origLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === 'electron') return electronMock;
    if (parent && parent.filename === MAIN_MOD) {
      if (request === './content') return defaultContent;
      if (request === './shell-updater') return defaultShell;
    }
    return origLoad.call(this, request, parent, isMain);
  };
  try {
    require(MAIN_MOD);
  } finally {
    Module._load = origLoad;
  }

  return {
    app: electronMock.app,
    windows,
    trays,
    createdImagePaths,
    ipcOnHandlers,
    ipcHandleHandlers,
    ready: async () => {
      readyResolve();
      await new Promise((r) => setImmediate(r));
    }
  };
}

describe('desktop/main.js: tray icon, keys fallback, relaunch reveal, memory keys & timers', () => {
  let tmpDir;
  const appEvent = { senderFrame: { url: pathToFileURL(path.join(ROOT, 'index.html')).href } };
  const evilEvent = { senderFrame: { url: 'https://evil.example/index.html' } };

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-desktop-main-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('ships resources/icon-only.png in package.json build.files and creates a tray with sanitized tooltips', async () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    assert.ok(fs.existsSync(path.join(ROOT, 'resources', 'icon-only.png')), 'resources/icon-only.png must exist');
    assert.ok(pkg.build.files.includes('resources/icon-only.png'), 'package.json build.files must ship resources/icon-only.png');

    const env = loadDesktopMain({ userDataDir: tmpDir });
    await env.ready();
    assert.equal(env.trays.length, 1);
    assert.equal(env.createdImagePaths[0], path.join(ROOT, 'resources', 'icon-only.png'));
    assert.equal(env.trays[0].tooltips[0], 'Kelo-1 World');

    const onStatus = env.ipcOnHandlers.get('kelo:tray-status');
    assert.equal(typeof onStatus, 'function');
    onStatus(evilEvent, 'Spoofed status');
    assert.equal(env.trays[0].tooltips.length, 1);

    onStatus(appEvent, '   \n\r  ');
    assert.equal(env.trays[0].tooltips.length, 1);

    onStatus(appEvent, 'Era 2\r\nBuilder');
    assert.equal(env.trays[0].tooltips[1], 'Kelo-1 World — Era 2 Builder');
  });

  it('returns every allowed key field when falling back to empty keys', async () => {
    const expectedEmpty = Object.fromEntries(ALLOWED_KEYS.map(k => [k, '']));

    // Encryption unavailable
    const envNoEnc = loadDesktopMain({ userDataDir: tmpDir, encryptionAvailable: false });
    await envNoEnc.ready();
    const getKeysNoEnc = envNoEnc.ipcHandleHandlers.get('kelo:get-keys');
    assert.deepEqual(await getKeysNoEnc(appEvent), expectedEmpty);
    assert.deepEqual(await getKeysNoEnc(evilEvent), expectedEmpty);

    // Encryption available, missing file -> emptyKeys; corrupt file -> emptyKeys; round-trip preserves all 9 keys
    const envEnc = loadDesktopMain({ userDataDir: tmpDir, encryptionAvailable: true });
    await envEnc.ready();
    const getKeys = envEnc.ipcHandleHandlers.get('kelo:get-keys');
    const setKeys = envEnc.ipcHandleHandlers.get('kelo:set-keys');
    assert.deepEqual(await getKeys(appEvent), expectedEmpty);

    fs.writeFileSync(path.join(tmpDir, 'api-keys.bin'), Buffer.from('ENC:null', 'utf8'));
    assert.deepEqual(await getKeys(appEvent), expectedEmpty);

    assert.equal(await setKeys(appEvent, { gemini: 'g-key', pexels: 'p-key', unsplash: 'u-key' }), true);
    assert.deepEqual(await getKeys(appEvent), { ...expectedEmpty, gemini: 'g-key', pexels: 'p-key', unsplash: 'u-key' });
    assert.deepEqual(await getKeys(evilEvent), expectedEmpty);
  });

  it('reveals a hidden tray window on second-instance and recreates if none exist', async () => {
    const env = loadDesktopMain({ userDataDir: tmpDir });
    await env.ready();
    assert.equal(env.windows.length, 1);
    const win = env.windows[0];

    win.hide();
    assert.equal(win.isVisible(), false);
    env.app.emit('second-instance');
    assert.equal(win.isVisible(), true);
    assert.equal(win.showCalls, 1);
    assert.equal(win.focusCalls, 1);

    win.close();
    assert.equal(env.windows.length, 0);
    env.app.emit('second-instance');
    assert.equal(env.windows.length, 1);
  });

  it('ignores leftover .json.tmp and non-kelo1 files when scanning kelo-memory', async () => {
    const memDir = path.join(tmpDir, 'kelo-memory');
    fs.mkdirSync(memDir, { recursive: true });
    fs.writeFileSync(path.join(memDir, 'kelo1_brain.json'), '{"ok":true}', 'utf8');
    fs.writeFileSync(path.join(memDir, 'kelo1_brain.json.tmp'), '{"partial":', 'utf8');
    fs.writeFileSync(path.join(memDir, 'kelo1_gemini_api_key.json'), '"secret"', 'utf8');
    fs.writeFileSync(path.join(memDir, 'notes.txt'), 'ignore me', 'utf8');

    const env = loadDesktopMain({ userDataDir: tmpDir });
    await env.ready();

    const keysEvent = { ...appEvent, returnValue: null };
    env.ipcOnHandlers.get('kelo:memory-keys')(keysEvent);
    assert.deepEqual(keysEvent.returnValue, ['kelo1_brain']);

    const usageEvent = { ...appEvent, returnValue: null };
    env.ipcOnHandlers.get('kelo:memory-usage')(usageEvent);
    assert.equal(usageEvent.returnValue.used, Buffer.byteLength('{"ok":true}', 'utf8'));
  });

  it('schedules the background content update interval only once across window reopen', async () => {
    const origSetTimeout = global.setTimeout;
    const origSetInterval = global.setInterval;
    const intervals = [];
    const timeouts = [];
    global.setTimeout = (fn, ms) => { const h = { fn, ms }; timeouts.push(h); return h; };
    global.setInterval = (fn, ms) => { const h = { fn, ms }; intervals.push(h); return h; };

    try {
      const env = loadDesktopMain({ userDataDir: tmpDir });
      await env.ready();
      env.windows[0].webContents.emit('did-finish-load');
      assert.equal(intervals.length, 1);
      assert.equal(timeouts.length, 1);

      env.windows[0].close();
      env.app.emit('activate');
      assert.equal(env.windows.length, 1);
      env.windows[0].webContents.emit('did-finish-load');
      assert.equal(intervals.length, 1);
      assert.equal(timeouts.length, 1);
    } finally {
      global.setTimeout = origSetTimeout;
      global.setInterval = origSetInterval;
    }
  });
});
