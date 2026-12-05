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
      electron: { app: { isPackaged } },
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

  it('handles portable mode (available-portable) and checkForUpdates errors', async () => {
    process.env.PORTABLE_EXECUTABLE_DIR = 'C:\\Portable';
    const { mod, mockUpdater } = loadShell();
    mockUpdater.checkForUpdates = async () => {
      mockUpdater.emit('checking-for-update');
      mockUpdater.emit('update-available', { version: '1.2.0' });
    };
    const res = await mod.checkShell();
    assert.equal(res.state, 'available-portable');
    assert.equal(res.portable, true);
    assert.equal(mod.installShellUpdate(), false);

    mockUpdater.checkForUpdates = async () => { throw new Error('network timeout'); };
    const errRes = await mod.checkShell();
    assert.equal(errRes.state, 'error');
    assert.match(errRes.error, /network timeout/);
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
      /portable copy/
    );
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
      /App update check failed \(HTTP 500\)/
    );
    assert.equal(
      textFor({ appVersion: '1.1.0', shell: { state: 'unsupported' }, content: { state: 'up-to-date', build: 'abcdef12', source: 'downloaded' } }).status,
      'Up to date.'
    );
  });
});
