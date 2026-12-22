'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, createStorageStub, loadScript, runInCtx } = require('./harness');

// Both backups (Memory tab: brain file; Life tab: Export/Import save) hold everything, on every kind of
// device: his brain is in keloStore (files on Windows and the phone), the rest in localStorage (BUG-06, 07)
const FILES = ['js/sitedata.js', 'js/agent.js', 'js/memory.js', 'js/longterm-data.js', 'js/nextgen-data.js', 'js/longterm-ui.js'];

function device(kind) {
  const files = createStorageStub();
  const memory = {
    // (desktop/main.js and js/native.js take only these names)
    getItem: k => files.getItem(k), removeItem: k => files.removeItem(k),
    setItem: (k, v) => { if (!/^kelo1_[a-z0-9_]{1,80}$/i.test(k) || /api_key/i.test(k)) throw new Error('invalid'); files.setItem(k, v); },
    keys: () => Array.from({ length: files.length }, (_, i) => files.key(i)), usage: () => ({ used: 0, quota: 1 }),
    settled: async () => { memory.waited = true; }
  };
  const globals = { setInterval: () => 0, setTimeout: fn => setTimeout(fn, 0), confirm: () => true };
  if (kind === 'windows') globals.keloDesktop = { memory };
  if (kind === 'phone') globals.keloNative = { memory };
  // (the browser's own localStorage and URL: loaded with the game)
  const ctx = createGameContext([], globals);
  runInCtx(ctx, `localStorage.setItem('kelo1_fresh_start_2026_12_14', '1')`);
  FILES.forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `
    var toasts = [], reloaded = 0, blobs = [];
    function showToast(m) { toasts.push(m); }
    function renderAllUI() {}
    location.reload = () => { reloaded++; };
    Blob = class { constructor(p) { blobs.push(p.join('')); } };
    URL = { createObjectURL: () => 'blob:', revokeObjectURL() {} };
    document.createElement = () => ({ click() {}, remove() {}, style: {} });
  `);
  return { ctx, run: c => runInCtx(ctx, c), memory, local: k => runInCtx(ctx, `localStorage.getItem(${JSON.stringify(k)})`) };
}
function fill(d) {
  d.run(`
    state.moodTitle = 'his own life';
    localStorage.setItem('kelo_longterm_v1', '{"arcadeBest":777}');
    localStorage.setItem('kelo_bond_v1', '{"level":3}');
    localStorage.setItem('kelo_milestones_v1', '{"m":1}');
    localStorage.setItem('kelo_nextgen_v1', '{"n":1}');
    localStorage.setItem('kelo1_gemini_api_key', 'SECRET-A');
    localStorage.setItem('kelo1_pexels_api_key', 'SECRET-B');
    localStorage.setItem('kelo_push_token', 'SECRET-C');
    localStorage.setItem('someone_else', 'not his');
  `);
}
const LIFE = ['kelo_longterm_v1', 'kelo_bond_v1', 'kelo_milestones_v1', 'kelo_nextgen_v1'];
const lifeExport = d => { d.run('keloFlushSaves()'); return JSON.parse(d.run(`JSON.stringify(keloLongTermApi.exportAllSaveData(keloSaveStore))`)); };
const brainExport = d => { d.run('exportBrain()'); return JSON.parse(d.run('blobs[blobs.length - 1]')); };

for (const kind of ['website', 'windows', 'phone']) {
  describe(`backups on ${kind}`, () => {
    it('both files hold his brain and his Life data, and no secret', () => {
      const d = device(kind);
      fill(d);
      for (const [file, keys] of [['life', lifeExport(d).keys], ['brain', brainExport(d).data]]) {
        assert.equal(JSON.parse(keys.kelo1_brain_v4 || '{}').moodTitle, 'his own life', `${file}: the brain`);
        LIFE.forEach(k => assert.ok(keys[k], `${file}: ${k}`));
        assert.equal(/SECRET|someone_else/.test(JSON.stringify(keys)), false, `${file}: a secret or a foreign key`);
      }
    });

    for (const to of ['website', 'windows', 'phone']) {
      it(`restored on ${to}: each key is where the game reads it`, async () => {
        const from = device(kind);
        fill(from);
        const life = lifeExport(from), brain = brainExport(from);
        for (const how of ['life', 'brain']) {
          const d = device(to);
          d.run(`localStorage.setItem('kelo1_gemini_api_key', 'MINE')`);
          if (how === 'life') assert.ok(d.run(`keloImportSaveAndReload(${JSON.stringify(life)}, keloSaveStore, keloReloadWhenStored)`) > 4);
          else { d.ctx.backup = { size: 100, text: async () => JSON.stringify(brain) }; await d.run('importBrain(backup)'); }
          d.run('savePersistentBrainStateNow()');   // (held off until the reload)
          assert.equal(JSON.parse(d.run(`keloStore.getItem('kelo1_brain_v4') || '{}'`)).moodTitle, 'his own life', how);
          LIFE.forEach(k => assert.equal(d.local(k), from.local(k), `${how}: ${k}`));
          assert.equal(d.local('kelo1_gemini_api_key'), 'MINE');
          if (to !== 'website') assert.equal(d.local('kelo1_brain_v4'), null, 'not left in the wrong store');
          await new Promise(r => setTimeout(r, 20));
          assert.equal(d.run('reloaded'), 1);
          if (to === 'phone') assert.equal(d.memory.waited, true, 'the phone\'s files are written before the reload');
        }
      });
    }
  });
}

describe('restoring an old file', () => {
  it('the brain restore takes a file from the Life tab too', async () => {
    const from = device('website'), d = device('windows');
    fill(from);
    d.ctx.backup = { size: 100, text: async () => JSON.stringify(lifeExport(from)) };
    await d.run('importBrain(backup)');
    assert.equal(JSON.parse(d.run(`keloStore.getItem('kelo1_brain_v4')`)).moodTitle, 'his own life');
    assert.equal(d.local('kelo_bond_v1'), from.local('kelo_bond_v1'));
  });
  it('a Life file without a brain (exported on Windows before the fix) says so', () => {
    const d = device('windows');
    assert.match(d.run(`keloImportDoneText({ keys: { kelo_bond_v1: '{}' } }, 1)`), /no Kelo-1 brain/);
    assert.match(d.run(`keloImportDoneText({ keys: { kelo1_brain_v4: '{}' } }, 1)`), /^✅ Imported 1/);
    assert.equal(d.run(`keloImportDoneText({ keys: {} }, 0)`), 'Invalid save file.');
  });
  it('a file that names a secret key does not set it', () => {
    const d = device('website');
    d.run(`keloImportSaveAndReload({ app: 'kelo-1-world', keys: { kelo1_gemini_api_key: 'x', kelo_push_token: 'y', kelo_bond_v1: '{}' } }, keloSaveStore, () => {})`);
    assert.equal(d.local('kelo1_gemini_api_key'), null);
    assert.equal(d.local('kelo_push_token'), null);
  });
});

describe('the phone writes its files in the background (js/native.js)', () => {
  it('settled() waits until every key asked for is in its file', async () => {
    const stored = {};
    const slow = v => new Promise(r => setTimeout(() => r(v), 5));
    const plugin = new Proxy({
      mkdir: () => slow(), readdir: () => slow({ files: [] }), deleteFile: () => slow(),
      writeFile: ({ path, data }) => slow().then(() => { stored[path] = data; }),
      rename: ({ from, to }) => slow().then(() => { stored[to] = stored[from]; delete stored[from]; })
    }, { get: (t, k) => t[k] || (() => Promise.resolve({})) });
    const ctx = createGameContext([], { setTimeout: (f, ms) => { const t = setTimeout(f, ms); if (ms > 1000) t.unref(); return t; }, Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}, registerPlugin: () => plugin } });
    ctx.document.readyState = 'loading';
    loadScript(ctx, 'js/native.js');
    await new Promise(r => setTimeout(r, 60));
    runInCtx(ctx, `for (let i = 0; i < 5; i++) keloNative.memory.setItem('kelo1_brain_v4_p' + i, 'x' + i);`);
    assert.ok(Object.keys(stored).length < 5, 'still being written');
    await runInCtx(ctx, 'keloNative.memory.settled()');
    assert.deepEqual(Object.values(stored).sort(), ['x0', 'x1', 'x2', 'x3', 'x4']);
  });
});

// BUG-70: the phone moved every kelo1_ key from localStorage into its files at each launch, but the settings
// are read from localStorage, so they were back to normal after every launch
describe('settings on the phone last from launch to launch (js/native.js)', () => {
  // localStorage with the keys as its own properties (js/native.js lists them with Object.keys)
  function webStorage(items) {
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const s = Object.create({
      getItem(k) { return has(this, k) ? this[k] : null; },
      setItem(k, v) { if (this.full) throw new Error('full'); this[k] = String(v); },
      removeItem(k) { delete this[k]; }
    });
    return Object.assign(s, items);
  }
  async function launch(disk, local) {
    const at = p => p.replace('kelo-memory/', '');
    const plugin = new Proxy({
      mkdir: async () => {}, readdir: async () => ({ files: Object.keys(disk).map(name => ({ name })) }),
      readFile: async ({ path }) => ({ data: disk[at(path)] }),
      deleteFile: async ({ path }) => { if (!(at(path) in disk)) throw new Error('no file'); delete disk[at(path)]; },
      writeFile: async ({ path, data }) => { disk[at(path)] = data; },
      rename: async ({ from, to }) => { disk[at(to)] = disk[at(from)]; delete disk[at(from)]; }
    }, { get: (t, k) => t[k] || (() => Promise.resolve({})) });
    let reloads = 0, started = 0;
    const ctx = createGameContext([], {
      localStorage: local, Event: class { constructor(t) { this.type = t; } },
      location: { href: 'https://localhost/', reload: () => { reloads++; } },
      setTimeout: (f, ms) => { const t = setTimeout(f, ms); if (ms > 1000) t.unref(); return t; },
      Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}, registerPlugin: () => plugin }
    });
    ctx.document.documentElement = { classList: { add() {} } };
    loadScript(ctx, 'js/native.js');
    ctx.document.dispatchEvent({ type: 'DOMContentLoaded' });
    ctx.addEventListener('DOMContentLoaded', () => { started++; });
    await new Promise(r => setTimeout(r, 80));
    return { ctx, reloads, started };
  }

  it('a launch leaves the settings in localStorage and moves only his memory', async () => {
    const disk = {}, local = webStorage({ kelo1_fps_cap: '30', kelo1_visitor_name: 'Sam', kelo1_brain_v4: '{"a":1}', kelo1_map2026_v1: '1', kelo1_gemini_api_key: 'K' });
    const g = await launch(disk, local);
    assert.deepEqual({ ...local }, { kelo1_fps_cap: '30', kelo1_visitor_name: 'Sam', kelo1_gemini_api_key: 'K' });
    assert.deepEqual(Object.keys(disk).sort(), ['kelo1_brain_v4.json', 'kelo1_map2026_v1.json']);
    assert.deepEqual([g.reloads, g.started], [0, 1]);
  });
  it('settings already in the files come back once; what localStorage has is newer', async () => {
    const disk = { 'kelo1_fps_cap.json': '30', 'kelo1_perf_level.json.tmp': 'low', 'kelo1_menu_tab.json': 'old', 'kelo1_brain_v4.json': '{"a":1}' };
    const local = webStorage({ kelo1_menu_tab: 'new' });
    const first = await launch(disk, local);
    assert.deepEqual({ ...local }, { kelo1_fps_cap: '30', kelo1_perf_level: 'low', kelo1_menu_tab: 'new' });
    assert.deepEqual(disk, { 'kelo1_brain_v4.json': '{"a":1}' });
    // (js/perf.js and others read theirs while the page loads, before the files are read)
    assert.deepEqual([first.reloads, first.started], [1, 0], 'the page loads again before the game starts');
    local.removeItem('kelo1_fps_cap');
    const second = await launch(disk, local);
    assert.deepEqual([second.reloads, second.started], [0, 1]);
    assert.equal(local.getItem('kelo1_fps_cap'), null, 'a cleared setting stays cleared');
    assert.equal(runInCtx(second.ctx, `keloNative.memory.getItem('kelo1_brain_v4')`), '{"a":1}');
  });
  it('a setting that can\'t be written stays in its file, and the game starts', async () => {
    const disk = { 'kelo1_fps_cap.json': '30' }, local = webStorage({});
    Object.defineProperty(local, 'full', { value: true });
    const g = await launch(disk, local);
    assert.deepEqual([disk, g.reloads, g.started], [{ 'kelo1_fps_cap.json': '30' }, 0, 1]);
  });
  it('js/native.js and js/memory.js agree on which keys are in the files', () => {
    const read = (f, n) => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', f), 'utf8').match(new RegExp(`const ${n} = (/.*/);`))[1];
    assert.equal(read('js/native.js', 'DISK_KEY'), read('js/memory.js', 'KELO_DISK_KEY'));
  });
});
