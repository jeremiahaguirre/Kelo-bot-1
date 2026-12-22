'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const Module = require('node:module');
const EventEmitter = require('node:events');
const { createGameContext, runInCtx } = require('./harness');

const CONTENT_MOD = path.resolve(__dirname, '..', 'desktop', 'content.js');
const SHELL_MOD = path.resolve(__dirname, '..', 'desktop', 'shell-updater.js');

function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function loadFresh(modPath, mocks) {
  delete require.cache[modPath];
  const origLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (Object.prototype.hasOwnProperty.call(mocks, request)) return mocks[request];
    return origLoad.call(this, request, parent, isMain);
  };
  try {
    return require(modPath);
  } finally {
    Module._load = origLoad;
  }
}

function makeManifest(filesMap, overrides = {}) {
  const files = {};
  for (const [rel, content] of Object.entries(filesMap)) {
    const buf = Buffer.isBuffer(content) ? content : Buffer.from(content);
    files[rel] = { sha256: sha256(buf), size: buf.length };
  }
  const build = crypto
    .createHash('sha256')
    .update(Object.keys(files).sort().map(k => `${k}:${files[k].sha256}`).join('\n'))
    .digest('hex')
    .slice(0, 16);
  return {
    format: 'kelo1-content',
    build,
    builtAt: '2026-06-01T12:00:00.000Z',
    minShell: '1.1.0',
    files,
    ...overrides
  };
}

describe('desktop/content.js: semver, staging, verification & fallback', () => {
  let tmpDir, userDataDir, installedDir, prevEnv;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-upd-test-'));
    userDataDir = path.join(tmpDir, 'userData');
    installedDir = path.join(tmpDir, 'installed');
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.mkdirSync(installedDir, { recursive: true });
    prevEnv = {
      KELO_CONTENT_TEST: process.env.KELO_CONTENT_TEST,
      KELO_CONTENT_BASE: process.env.KELO_CONTENT_BASE
    };
  });

  afterEach(() => {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  function loadContent({ isPackaged = true, version = '1.1.0', fetchImpl } = {}) {
    const electronMock = {
      app: {
        isPackaged,
        getVersion: () => version,
        getPath: (name) => (name === 'userData' ? userDataDir : tmpDir)
      },
      net: {
        fetch: fetchImpl || (async () => { throw new Error('network disabled in test'); })
      }
    };
    return loadFresh(CONTENT_MOD, { electron: electronMock });
  }

  it('versionAtLeast compares numeric semver segments and handles v-prefix', () => {
    const content = loadContent();
    assert.equal(content.versionAtLeast('1.10.2', '1.9.0'), true);
    assert.equal(content.versionAtLeast('1.1.0', '1.1.0'), true);
    assert.equal(content.versionAtLeast('v1.2.0', '1.1.9'), true);
    assert.equal(content.versionAtLeast('1.0.9', '1.1.0'), false);
    assert.equal(content.versionAtLeast('2.0.0', '1.99.99'), true);
    assert.equal(content.versionAtLeast(null, '0'), true);
    assert.equal(content.versionAtLeast(null, '1.0.0'), false);
  });

  it('chooseContentDir picks installedDir when disabled or no downloaded build exists', () => {
    const mInst = makeManifest({ 'index.html': '<html>v1</html>' }, { builtAt: '2026-06-01T00:00:00.000Z' });
    fs.writeFileSync(path.join(installedDir, 'index.html'), '<html>v1</html>');
    fs.writeFileSync(path.join(installedDir, 'content-manifest.json'), JSON.stringify(mInst));

    delete process.env.KELO_CONTENT_TEST;
    const unpacked = loadContent({ isPackaged: false });
    assert.equal(unpacked.chooseContentDir(installedDir), installedDir);
    assert.equal(unpacked.status.source, 'installed');
    assert.equal(unpacked.status.build, mInst.build);

    const packaged = loadContent({ isPackaged: true });
    assert.equal(packaged.chooseContentDir(installedDir), installedDir);
    assert.equal(packaged.status.source, 'installed');
  });

  it('chooseContentDir picks valid downloaded build and rejects bad/older/incompatible builds', () => {
    const mInst = makeManifest({ 'index.html': '<html>v1</html>' }, { builtAt: '2026-06-01T00:00:00.000Z' });
    fs.writeFileSync(path.join(installedDir, 'index.html'), '<html>v1</html>');
    fs.writeFileSync(path.join(installedDir, 'content-manifest.json'), JSON.stringify(mInst));

    const mNew = makeManifest({ 'index.html': '<html>v2</html>' }, { builtAt: '2026-06-02T00:00:00.000Z', minShell: '1.1.0' });
    const contentRoot = path.join(userDataDir, 'content');
    const dlDir = path.join(contentRoot, mNew.build);
    fs.mkdirSync(dlDir, { recursive: true });
    fs.writeFileSync(path.join(dlDir, 'index.html'), '<html>v2</html>');
    fs.writeFileSync(path.join(dlDir, 'content-manifest.json'), JSON.stringify(mNew));
    fs.writeFileSync(path.join(contentRoot, 'current.json'), JSON.stringify({ build: mNew.build, builtAt: mNew.builtAt, complete: true }));

    // Compatible app version -> selects downloaded
    let c = loadContent({ version: '1.1.0' });
    assert.equal(c.chooseContentDir(installedDir), dlDir);
    assert.equal(c.status.source, 'downloaded');
    assert.equal(c.status.build, mNew.build);

    // App version too old for minShell -> falls back to installed
    c = loadContent({ version: '1.0.9' });
    assert.equal(c.chooseContentDir(installedDir), installedDir);
    assert.equal(c.status.source, 'installed');

    // Marked bad -> falls back to installed and updates current.json
    c = loadContent({ version: '1.1.0' });
    c.markBad(mNew.build);
    assert.equal(c.chooseContentDir(installedDir), installedDir);
    const badList = JSON.parse(fs.readFileSync(path.join(contentRoot, 'bad-builds.json'), 'utf8'));
    assert.ok(badList.includes(mNew.build));
    const curAfter = JSON.parse(fs.readFileSync(path.join(contentRoot, 'current.json'), 'utf8'));
    assert.equal(curAfter.bad, true);
  });

  it('checkForContentUpdate copies unchanged files, fetches changed files, verifies SHA-256, and cleans old builds', async () => {
    const sharedBody = Buffer.from('console.log("shared");');
    const oldHtml = Buffer.from('<html>old</html>');
    const newHtml = Buffer.from('<html>new</html>');

    const mInst = makeManifest({ 'index.html': oldHtml, 'js/shared.js': sharedBody }, { builtAt: '2026-06-01T00:00:00.000Z' });
    fs.mkdirSync(path.join(installedDir, 'js'), { recursive: true });
    fs.writeFileSync(path.join(installedDir, 'index.html'), oldHtml);
    fs.writeFileSync(path.join(installedDir, 'js', 'shared.js'), sharedBody);
    fs.writeFileSync(path.join(installedDir, 'content-manifest.json'), JSON.stringify(mInst));

    const mNew = makeManifest({ 'index.html': newHtml, 'js/shared.js': sharedBody }, { builtAt: '2026-06-02T00:00:00.000Z', minShell: '1.1.0' });
    const fetchedUrls = [];
    const base = 'http://127.0.0.1:45678/';
    process.env.KELO_CONTENT_TEST = '1';
    process.env.KELO_CONTENT_BASE = base;

    // Seed an obsolete build folder to verify cleanup
    const obsoleteDir = path.join(userDataDir, 'content', 'deadbeef1234');
    fs.mkdirSync(obsoleteDir, { recursive: true });

    const c = loadContent({
      isPackaged: true,
      version: '1.1.0',
      fetchImpl: async (url) => {
        fetchedUrls.push(url);
        if (url === `${base}content-manifest.json`) {
          const buf = Buffer.from(JSON.stringify(mNew));
          return { ok: true, status: 200, url, arrayBuffer: async () => buf };
        }
        if (url === `${base}index.html`) {
          return { ok: true, status: 200, url, arrayBuffer: async () => newHtml };
        }
        throw new Error(`unexpected fetch: ${url}`);
      }
    });

    c.chooseContentDir(installedDir);
    const result = await c.checkForContentUpdate(installedDir);
    assert.equal(result.state, 'ready');
    assert.equal(result.available, mNew.build);
    assert.equal(result.progress, 1);

    // Only manifest and changed index.html should be fetched; js/shared.js copied locally
    assert.deepEqual(fetchedUrls, [`${base}content-manifest.json`, `${base}index.html`]);
    assert.equal(fs.existsSync(path.join(userDataDir, 'content', mNew.build, 'js', 'shared.js')), true);
    assert.equal(fs.existsSync(obsoleteDir), false);

    // Subsequent offline check should preserve ready state
    const cOffline = loadContent({
      isPackaged: true,
      version: '1.1.0',
      fetchImpl: async () => { throw new Error('ECONNREFUSED'); }
    });
    cOffline.status.state = 'ready';
    cOffline.status.available = mNew.build;
    const offRes = await cOffline.checkForContentUpdate(installedDir);
    assert.equal(offRes.state, 'ready');
    assert.equal(offRes.available, mNew.build);
  });

  it('checkForContentUpdate handles invalid manifests, minShell gating, checksum mismatch, and path traversal', async () => {
    const mInst = makeManifest({ 'index.html': '<html>v1</html>' }, { builtAt: '2026-06-01T00:00:00.000Z' });
    fs.writeFileSync(path.join(installedDir, 'index.html'), '<html>v1</html>');
    fs.writeFileSync(path.join(installedDir, 'content-manifest.json'), JSON.stringify(mInst));

    const base = 'http://127.0.0.1:45679/';
    process.env.KELO_CONTENT_TEST = '1';
    process.env.KELO_CONTENT_BASE = base;

    let manifestBody = null;
    let fileBodies = {};
    const makeUpdater = (version = '1.1.0') => loadContent({
      isPackaged: true,
      version,
      fetchImpl: async (url) => {
        if (url === `${base}content-manifest.json`) {
          const buf = Buffer.from(typeof manifestBody === 'string' ? manifestBody : JSON.stringify(manifestBody));
          return { ok: true, status: 200, url, arrayBuffer: async () => buf };
        }
        const rel = url.slice(base.length);
        const body = fileBodies[rel];
        if (!body) return { ok: false, status: 404, url };
        return { ok: true, status: 200, url, arrayBuffer: async () => Buffer.from(body) };
      }
    });

    // 1. Malformed JSON -> error
    manifestBody = '{not-json';
    let c = makeUpdater();
    c.chooseContentDir(installedDir);
    assert.equal((await c.checkForContentUpdate(installedDir)).state, 'error');

    // 2. Missing index.html in manifest -> error
    manifestBody = makeManifest({ 'other.txt': 'hello' }, { builtAt: '2026-06-02T00:00:00.000Z' });
    c = makeUpdater();
    c.chooseContentDir(installedDir);
    assert.equal((await c.checkForContentUpdate(installedDir)).state, 'error');

    // 3. minShell newer than appVersion -> needs-app-update
    manifestBody = makeManifest({ 'index.html': '<html>v2</html>' }, { builtAt: '2026-06-02T00:00:00.000Z', minShell: '2.0.0' });
    c = makeUpdater('1.1.0');
    c.chooseContentDir(installedDir);
    const needsRes = await c.checkForContentUpdate(installedDir);
    assert.equal(needsRes.state, 'needs-app-update');
    assert.equal(needsRes.needsApp, '2.0.0');

    // 4. Checksum mismatch -> error and staging directory cleaned up
    manifestBody = makeManifest({ 'index.html': '<html>expected</html>' }, { builtAt: '2026-06-02T00:00:00.000Z', minShell: '1.1.0' });
    fileBodies = { 'index.html': '<html>tampered</html>' };
    c = makeUpdater('1.1.0');
    c.chooseContentDir(installedDir);
    const mismatchRes = await c.checkForContentUpdate(installedDir);
    assert.equal(mismatchRes.state, 'error');
    assert.match(mismatchRes.error, /checksum/);
    assert.equal(fs.existsSync(path.join(userDataDir, 'content', `.staging-${manifestBody.build}`)), false);

    // 5. Path traversal entry -> error
    manifestBody = makeManifest({ 'index.html': '<html>ok</html>', '../evil.txt': 'bad' }, { builtAt: '2026-06-02T00:00:00.000Z', minShell: '1.1.0' });
    fileBodies = { 'index.html': '<html>ok</html>' };
    c = makeUpdater('1.1.0');
    c.chooseContentDir(installedDir);
    const travRes = await c.checkForContentUpdate(installedDir);
    assert.equal(travRes.state, 'error');
    assert.match(travRes.error, /bad entry/);
  });
});

describe('desktop/shell-updater.js: state transitions, test feed & install', () => {
  let prevEnv, origPlatformDesc, origLoad;

  beforeEach(() => {
    prevEnv = {
      PORTABLE_EXECUTABLE_DIR: process.env.PORTABLE_EXECUTABLE_DIR,
      KELO_SHELL_UPDATE_TEST: process.env.KELO_SHELL_UPDATE_TEST,
      KELO_SHELL_UPDATE_BASE: process.env.KELO_SHELL_UPDATE_BASE
    };
    origPlatformDesc = Object.getOwnPropertyDescriptor(process, 'platform');
    origLoad = Module._load;
  });

  afterEach(() => {
    Module._load = origLoad;
    Object.defineProperty(process, 'platform', origPlatformDesc);
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  function setPlatform(val) {
    Object.defineProperty(process, 'platform', { value: val, configurable: true });
  }

  function loadShell({ isPackaged = true, platform = 'win32', autoUpdater } = {}) {
    setPlatform(platform);
    const mockUpdater = autoUpdater || new (class extends EventEmitter {
      constructor() {
        super();
        this.feedUrl = null;
        this.quitCalls = [];
        this.checkCalls = 0;
      }
      setFeedURL(cfg) { this.feedUrl = cfg; }
      async checkForUpdates() { this.checkCalls++; return null; }
      quitAndInstall(silent, forceRun) { this.quitCalls.push({ silent, forceRun }); }
    })();
    const mocks = {
      electron: { app: { isPackaged }, net: {} },
      'electron-updater': { autoUpdater: mockUpdater }
    };
    delete require.cache[SHELL_MOD];
    Module._load = function (request, parent, isMain) {
      if (Object.prototype.hasOwnProperty.call(mocks, request)) return mocks[request];
      return origLoad.call(this, request, parent, isMain);
    };
    const mod = require(SHELL_MOD);
    return { mod, mockUpdater };
  }

  it('reports unsupported when unpacked or non-Windows', async () => {
    const { mod: unpacked } = loadShell({ isPackaged: false, platform: 'win32' });
    assert.equal((await unpacked.checkShell()).state, 'unsupported');

    const { mod: linux } = loadShell({ isPackaged: true, platform: 'linux' });
    assert.equal((await linux.checkShell()).state, 'unsupported');
  });

  it('validates KELO_SHELL_UPDATE_BASE strictly and applies valid loopback feed', async () => {
    process.env.KELO_SHELL_UPDATE_TEST = '1';
    process.env.KELO_SHELL_UPDATE_BASE = 'https://evil.example.com/';
    const { mod: bad } = loadShell();
    const badRes = await bad.checkShell();
    assert.equal(badRes.state, 'error');
    assert.match(badRes.error, /invalid local updater test feed/);

    process.env.KELO_SHELL_UPDATE_BASE = 'http://127.0.0.1:49152/';
    const { mod: good, mockUpdater } = loadShell();
    await good.checkShell();
    assert.deepEqual(mockUpdater.feedUrl, { provider: 'generic', url: 'http://127.0.0.1:49152/' });
  });

  it('transitions checking -> downloading -> ready -> quitAndInstall and preserves ready on re-check', async () => {
    delete process.env.PORTABLE_EXECUTABLE_DIR;
    process.env.KELO_SHELL_UPDATE_TEST = '1';
    process.env.KELO_SHELL_UPDATE_BASE = 'http://127.0.0.1:49153/';
    const { mod, mockUpdater } = loadShell();

    const seen = [];
    const unsub = mod.onStatus(s => seen.push(s.state));

    mockUpdater.checkForUpdates = async () => {
      mockUpdater.checkCalls++;
      mockUpdater.emit('checking-for-update');
      mockUpdater.emit('update-available', { version: '1.2.0' });
      mockUpdater.emit('download-progress', { percent: 50 });
      mockUpdater.emit('update-downloaded', { version: '1.2.0' });
    };

    const res = await mod.checkShell();
    assert.equal(res.state, 'ready');
    assert.equal(res.version, '1.2.0');
    assert.equal(res.progress, 1);
    assert.deepEqual(seen, ['checking', 'downloading', 'downloading', 'ready']);

    // Re-checking while ready must not clobber ready state or call checkForUpdates again
    const callsBefore = mockUpdater.checkCalls;
    const recheck = await mod.checkShell();
    assert.equal(recheck.state, 'ready');
    assert.equal(mockUpdater.checkCalls, callsBefore);

    // installShellUpdate schedules quitAndInstall(true, true) in test mode
    assert.equal(mod.installShellUpdate(), true);
    await new Promise(r => setImmediate(r));
    assert.deepEqual(mockUpdater.quitCalls, [{ silent: true, forceRun: true }]);

    unsub();
  });

  it('reports a failed check, and tries again later with a pause once the checks have started', async () => {
    delete process.env.PORTABLE_EXECUTABLE_DIR;
    const { mod, mockUpdater } = loadShell();
    mockUpdater.checkForUpdates = async () => { mockUpdater.checkCalls++; throw new Error('network timeout'); };
    const origTimeout = global.setTimeout, origInterval = global.setInterval;
    const timers = [];
    global.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
    global.setInterval = () => 0;
    try {
      const res = await mod.checkShell();
      assert.equal(res.state, 'error');
      assert.match(res.error, /network timeout/);
      assert.equal(timers.length, 0);
      mod.startShellChecks();
      await timers.shift().fn();                 // the first check, 20 s after the start
      assert.deepEqual(timers.map(t => t.ms), [5 * 60 * 1000]);
      timers.shift().fn();
      await mod.checkShell();                    // (joins the check that is running)
      assert.deepEqual(timers.map(t => t.ms), [20 * 60 * 1000]);
      assert.equal(mockUpdater.checkCalls, 3);
    } finally { global.setTimeout = origTimeout; global.setInterval = origInterval; }
  });

  it('a second check during the download waits for it instead of starting another', async () => {
    delete process.env.PORTABLE_EXECUTABLE_DIR;
    const { mod, mockUpdater } = loadShell();
    let done;
    mockUpdater.checkForUpdates = async () => {
      mockUpdater.checkCalls++;
      mockUpdater.emit('update-available', { version: '1.2.0' });
      return { downloadPromise: new Promise(res => { done = res; }) };
    };
    const a = mod.checkShell();
    await new Promise(res => setImmediate(res));
    const b = mod.checkShell();
    assert.equal(mod.status.state, 'downloading');
    mockUpdater.emit('update-downloaded', { version: '1.2.0' });
    done();
    assert.equal((await a).state, 'ready');
    assert.equal((await b).state, 'ready');
    assert.equal(mockUpdater.checkCalls, 1);
  });
});

describe('js/desktopupdate.js: combined status text formatting', () => {
  const ctx = createGameContext(['js/desktopupdate.js']);
  const textFor = info => runInCtx(ctx, `desktopUpdateText(${JSON.stringify(info)})`);

  it('formats shell ready, portable, content ready, needs-app-update, and errors cleanly', () => {
    assert.equal(
      textFor({ appVersion: '1.1.0', shell: { state: 'ready', version: '1.2.0' }, content: { state: 'up-to-date', build: 'abcdef123456' } }).status,
      'App 1.2.0 is downloaded: restart to install it.'
    );
    assert.match(
      textFor({ appVersion: '1.1.0', shell: { state: 'available-portable', version: '1.2.0' }, content: {} }).status,
      /too old to fetch it: download Kelo-1-World-Portable-1\.2\.0\.exe by hand this one time/
    );
    assert.equal(
      textFor({ appVersion: '1.1.5', shell: { state: 'ready', version: '1.2.0', portable: true, moved: true, file: 'C:\\Users\\me\\app\\K.exe' }, content: {} }).status,
      'App 1.2.0 is downloaded: restart to open it. It is saved as C:\\Users\\me\\app\\K.exe.'
    );
    // the newest game waits for the app: its download shows, not a dead end
    assert.match(
      textFor({ appVersion: '1.1.5', shell: { state: 'downloading', progress: 0.42 }, content: { state: 'needs-app-update', needsApp: '1.2.0' } }).status,
      /42%/
    );
    for (const [raw, plain] of [
      ['index.html did not match its checksum', /arrived damaged and was thrown away/],
      ['net::ERR_INTERNET_DISCONNECTED', /no internet connection/],
      ['net::ERR_CONNECTION_RESET', /connection was lost/],
      ['not enough free disk space', /not enough free disk space/]
    ]) assert.match(textFor({ appVersion: '1.1.5', shell: { state: 'error', error: raw }, content: {} }).status, plain);
    assert.equal(
      textFor({ appVersion: '1.1.0', shell: { state: 'up-to-date' }, content: { state: 'ready' } }).status,
      'A game update is downloaded: restart to use it.'
    );
    assert.match(
      textFor({ appVersion: '1.1.0', shell: { state: 'up-to-date' }, content: { state: 'needs-app-update', needsApp: '1.3.0' } }).status,
      /1\.3\.0/
    );
    assert.match(
      textFor({ appVersion: '1.1.0', shell: { state: 'error', error: 'HTTP 500' }, content: { state: 'up-to-date' } }).status,
      /app update didn't download: HTTP 500\. This version keeps running, and it tries again later/
    );
    assert.equal(
      textFor({ appVersion: '1.1.0', shell: { state: 'unsupported' }, content: { state: 'up-to-date', build: 'abcdef12', source: 'downloaded' } }).status,
      'Up to date.'
    );
  });
});

describe('js/desktopupdate.js: update popup', () => {
  const APP = { appVersion: '1.1.4', shell: { state: 'ready', version: '1.2.0' }, content: { state: 'up-to-date' } };
  const GAME = { appVersion: '1.1.4', shell: { state: 'up-to-date' }, content: { state: 'ready', available: 'b7c2e1a90f00' } };
  const PORTABLE = { appVersion: '1.1.5', shell: { state: 'ready', version: '1.2.0', portable: true, moved: false, file: 'E:\\Games\\Kelo-1-World-Portable-1.2.0.exe' }, content: { state: 'up-to-date' } };
  const OLD_PORTABLE = { appVersion: '1.1.4', shell: { state: 'available-portable', version: '1.2.0', portable: true }, content: { state: 'up-to-date' } };
  const fresh = () => createGameContext(['js/desktopupdate.js']);
  const popupFor = (ctx, info) => runInCtx(ctx, `desktopUpdatePopupFor(${JSON.stringify(info)})`);

  it('says what is ready: the installed app, a game update, or a new portable copy', () => {
    const ctx = fresh();
    const app = popupFor(ctx, APP);
    assert.equal(app.key, 'app:1.2.0');
    assert.equal(app.action, 'restart');
    assert.equal(app.title, 'Update ready');
    assert.equal(app.primary, 'Restart now');
    assert.equal(app.text, 'Kelo-1 World 1.2.0 is downloaded.');
    assert.match(app.note, /installs it/);
    assert.match(app.note, /Restart to update stays in Settings/);

    const game = popupFor(ctx, GAME);
    assert.equal(game.key, 'game:b7c2e1a90f00');
    assert.equal(game.action, 'restart');
    assert.equal(game.title, 'Game update ready');
    assert.equal(game.text, 'A new version of the game is downloaded.');
    assert.doesNotMatch(game.note, /installs/);

    const port = popupFor(ctx, PORTABLE);
    assert.equal(port.key, 'portable-ready:1.2.0');
    assert.equal(port.action, 'restart');
    assert.equal(port.primary, 'Restart now');
    assert.match(port.note, /The new file is Kelo-1-World-Portable-1\.2\.0\.exe, next to this one/);
    const moved = popupFor(ctx, { ...PORTABLE, shell: { ...PORTABLE.shell, moved: true } });
    assert.match(moved.note, /saved as E:\\Games\\Kelo-1-World-Portable-1\.2\.0\.exe/);
  });

  it('tells a portable copy from before 1.1.5 what to do by hand, once, and opens no page itself', () => {
    const ctx = fresh();
    const old = popupFor(ctx, OLD_PORTABLE);
    assert.equal(old.key, 'portable:1.2.0');
    assert.equal(old.action, 'close');
    assert.equal(old.link, true);
    assert.match(old.text, /too old to fetch it/);
    assert.match(old.note, /download Kelo-1-World-Portable-1\.2\.0\.exe/);
    assert.match(old.note, /From then on the app downloads its updates itself/);
    const src = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'desktopupdate.js'), 'utf8');
    assert.doesNotMatch(src, /openReleasesPage|window\.open/);
    for (const f of ['main.js', 'preload.js', 'shell-updater.js', 'portable-updater.js']) {
      assert.doesNotMatch(fs.readFileSync(path.resolve(__dirname, '..', 'desktop', f), 'utf8'), /updates-open-page|openReleasesPage|RELEASES_PAGE/, f);
    }
  });

  it('offers a downloaded portable version once per start, not once ever', () => {
    const ctx = fresh();
    runInCtx(ctx, 'globalThis.__shown = []; desktopUpdateOpenPopup = p => __shown.push(p.key);');
    const offer = () => runInCtx(ctx, `desktopUpdateOffer(${JSON.stringify(PORTABLE)})`);
    offer(); offer();
    assert.equal(runInCtx(ctx, '__shown.length'), 1);
    runInCtx(ctx, 'desktopUpd.offered.clear()');   // the old .exe is started again
    offer();
    assert.equal(runInCtx(ctx, '__shown.length'), 2);
  });

  it('shows nothing when nothing is ready (up to date, downloading, needs an app update, errors)', () => {
    const ctx = fresh();
    for (const info of [
      null,
      { shell: { state: 'up-to-date' }, content: { state: 'up-to-date' } },
      { shell: { state: 'downloading', progress: 0.4 }, content: { state: 'downloading', available: 'x' } },
      { shell: { state: 'unsupported' }, content: { state: 'needs-app-update', needsApp: '1.3.0', available: 'x' } },
      { shell: { state: 'error', error: 'HTTP 500' }, content: { state: 'error' } },
      { shell: { state: 'up-to-date' }, content: { state: 'ready', available: null } }
    ]) assert.equal(popupFor(ctx, info), null, JSON.stringify(info));
  });

  it('shows each downloaded update once, and a newer one again', () => {
    const ctx = fresh();
    runInCtx(ctx, 'globalThis.__shown = []; desktopUpdateOpenPopup = p => __shown.push(p.key);');
    const offer = info => runInCtx(ctx, `desktopUpdateOffer(${JSON.stringify(info)})`);
    offer(APP); offer(APP); offer(APP);
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__shown)')), ['app:1.2.0']);
    // still once after a restart of the page (the key is kept on this computer)
    runInCtx(ctx, 'desktopUpd.pending = null');
    offer(APP);
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__shown)')), ['app:1.2.0']);
    offer(GAME); offer(GAME);
    offer({ ...APP, shell: { state: 'ready', version: '1.2.1' } });
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__shown)')), ['app:1.2.0', 'game:b7c2e1a90f00', 'app:1.2.1']);
    assert.deepEqual(JSON.parse(runInCtx(ctx, "localStorage.getItem('kelo1_update_popup_seen')")), ['app:1.2.0', 'game:b7c2e1a90f00', 'app:1.2.1']);
  });

  it('keeps only the newest 20 shown keys and survives a broken stored value', () => {
    const ctx = fresh();
    runInCtx(ctx, "localStorage.setItem('kelo1_update_popup_seen', '{not json')");
    assert.equal(runInCtx(ctx, "desktopUpdatePopupSeen('app:1')"), false);
    runInCtx(ctx, "for (let i = 0; i < 25; i++) desktopUpdatePopupMarkSeen('game:' + i)");
    const seen = JSON.parse(runInCtx(ctx, "localStorage.getItem('kelo1_update_popup_seen')"));
    assert.equal(seen.length, 20);
    assert.equal(seen[0], 'game:5');
    assert.equal(runInCtx(ctx, "desktopUpdatePopupSeen('game:24')"), true);
  });

  it('holds the popup while Kelo is on the LA trip or someone is typing, then shows it; a queued save does not hold it', () => {
    const ctx = fresh();
    runInCtx(ctx, `
      globalThis.__shown = []; desktopUpdateOpenPopup = p => __shown.push(p.key);
      globalThis.__away = true; globalThis.laIsAway = () => __away;
      globalThis.__ticks = []; globalThis.perfEvery = (ms, fn) => { __ticks.push(fn); return 77; };
      globalThis.__cleared = []; globalThis.clearInterval = id => __cleared.push(id);
      globalThis.brainSaveTimer = 5; globalThis.archiveSaveTimer = 9;
    `);
    runInCtx(ctx, `desktopUpdateOffer(${JSON.stringify(GAME)})`);
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__shown)')), []);
    assert.equal(runInCtx(ctx, '__ticks.length'), 1);
    assert.equal(runInCtx(ctx, "localStorage.getItem('kelo1_update_popup_seen')"), null, 'not marked seen while held');
    // a second status while held does not start a second timer
    runInCtx(ctx, `desktopUpdateOffer(${JSON.stringify(GAME)})`);
    assert.equal(runInCtx(ctx, '__ticks.length'), 1);
    // home again, but typing in the chat box
    runInCtx(ctx, "globalThis.__away = false; document.activeElement = { tagName: 'INPUT', getAttribute: () => 'text' };");
    assert.equal(runInCtx(ctx, '__ticks[0]()'), false);
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__shown)')), []);
    // done typing (focus back on the page); the queued saves are still pending and do not hold it
    runInCtx(ctx, 'document.activeElement = document.body;');
    assert.equal(runInCtx(ctx, '__ticks[0]()'), true);
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__shown)')), ['game:b7c2e1a90f00']);
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__cleared)')), [77]);
    assert.equal(runInCtx(ctx, 'desktopUpd.holdTimer'), 0);
  });

  it('counts text boxes as typing, but not buttons, checkboxes, sliders or read-only fields', () => {
    const ctx = fresh();
    const typing = el => runInCtx(ctx, `document.activeElement = ${el}; desktopUpdateTyping()`);
    assert.equal(typing("{ tagName: 'INPUT', getAttribute: () => null }"), true);
    assert.equal(typing("{ tagName: 'INPUT', getAttribute: () => 'search' }"), true);
    assert.equal(typing("{ tagName: 'TEXTAREA' }"), true);
    assert.equal(typing("{ tagName: 'DIV', isContentEditable: true }"), true);
    assert.equal(typing("{ tagName: 'INPUT', getAttribute: () => 'checkbox' }"), false);
    assert.equal(typing("{ tagName: 'INPUT', getAttribute: () => 'range' }"), false);
    assert.equal(typing("{ tagName: 'INPUT', readOnly: true, getAttribute: () => 'text' }"), false);
    assert.equal(typing("{ tagName: 'TEXTAREA', disabled: true }"), false);
    assert.equal(typing("{ tagName: 'BUTTON' }"), false);
    assert.equal(typing('document.body'), false);
    assert.equal(typing('null'), false);
  });
});
