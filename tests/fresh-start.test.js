'use strict';

// The one-time full fresh start (Jeremiah, 2026-12-14): every save on the website and in the Windows
// app is cleared once; AI keys and device settings stay; saves made after it are kept.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

// Like the browser's localStorage: the saved keys are its own enumerable properties, the methods are not
function fakeLocalStorage(init = {}) {
  const s = {};
  const hide = (name, fn) => Object.defineProperty(s, name, { value: fn, enumerable: false });
  hide('getItem', k => (Object.prototype.hasOwnProperty.call(s, k) ? s[k] : null));
  hide('setItem', (k, v) => { s[k] = String(v); });
  hide('removeItem', k => { delete s[k]; });
  Object.entries(init).forEach(([k, v]) => { s[k] = v; });
  return s;
}
// Like the Windows app's memory on disk (desktop/preload.js)
function fakeDisk(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), keys: () => [...m.keys()], map: m };
}

const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
const fresh = runInCtx(ctx, 'keloFreshStartOnce');
const KEY = runInCtx(ctx, 'KELO_FRESH_START_KEY');

const SAVE = {
  kelo1_brain_v4: '{"money":500}', kelo1_brain_v4_world: '{}', kelo1_memory_archive_v3: '[]',
  kelo1_photo_album_v3: '[]', kelo_longterm_v1: '{}', kelo_bond_v1: '{}', kelo_milestones_v1: '{}',
  kelo_nextgen_v1: '{}', kelo1_fresh_world_2026_11_17: '1', kelo1_map2026_v1: '1', kelo1_menu_disc_x: '1'
};
const KEEP = {
  kelo1_gemini_api_key: 'g', kelo1_anthropic_api_key: 'a', 'kelo-graphics': 'high', 'kelo-roofs': 'auto',
  kelo1_fps_cap: '60', kelo1_perf_level: '2', kelo_reduced_motion: '1', kelo1_visitor_name: 'J'
};

describe('fresh start 2026-12-14', () => {
  it('website: clears every save key, keeps AI keys and settings, stamps the device', () => {
    const local = fakeLocalStorage({ ...SAVE, ...KEEP });
    const store = { isNative: false, getItem: local.getItem, setItem: local.setItem, removeItem: local.removeItem, keys: () => Object.keys(local) };
    assert.equal(fresh(store, local), true);
    Object.keys(SAVE).forEach(k => assert.equal(local.getItem(k), null, k));
    Object.entries(KEEP).forEach(([k, v]) => assert.equal(local.getItem(k), v, k));
    assert.ok(local.getItem(KEY));
  });

  it('Windows app: clears the disk memory and localStorage both', () => {
    const disk = fakeDisk({ ...SAVE, kelo1_brain_section_a: 'x' });
    const local = fakeLocalStorage({ kelo_longterm_v1: '{}', ...KEEP });
    assert.equal(fresh({ ...disk, isNative: false }, local), true);
    assert.deepEqual([...disk.map.keys()], [KEY]);
    assert.equal(local.getItem('kelo_longterm_v1'), null);
    Object.entries(KEEP).forEach(([k, v]) => assert.equal(local.getItem(k), v, k));
  });

  it('runs once: a save made after the stamp survives the next load', () => {
    const local = fakeLocalStorage({ ...SAVE });
    const store = { isNative: false, getItem: local.getItem, setItem: local.setItem, removeItem: local.removeItem, keys: () => Object.keys(local) };
    fresh(store, local);
    local.setItem('kelo1_brain_v4', '{"money":7}');
    assert.equal(fresh(store, local), false);
    assert.equal(local.getItem('kelo1_brain_v4'), '{"money":7}');
  });

  it('a stamp on either store counts (disk or localStorage)', () => {
    const disk = fakeDisk({ kelo1_brain_v4: '{}' });
    const local = fakeLocalStorage({ [KEY]: '1' });
    assert.equal(fresh({ ...disk, isNative: false }, local), false);
    assert.equal(disk.getItem('kelo1_brain_v4'), '{}');
  });

  it('the phone app is left alone', () => {
    const disk = fakeDisk({ kelo1_brain_v4: '{}' });
    assert.equal(fresh({ ...disk, isNative: true }, fakeLocalStorage()), false);
    assert.equal(disk.getItem('kelo1_brain_v4'), '{}');
  });
});
