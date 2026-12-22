'use strict';
// The map's terrain pictures (js/minimap.js) are prepared a few rows a frame, so crossing onto another map sheet or a
// change in the land no longer builds a whole picture in one frame; and the picture is the one a single build gives.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');

function load() {
  let clock = 0, heights = 0;
  const canvas = () => { const c = { width: 0, height: 0, img: null }; c.getContext = () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData(i) { c.img = i.data; } }); return c; };
  const ctx = vm.createContext({
    THREE, console, window: { addEventListener() {} }, performance: { now: () => clock },
    document: { createElement: canvas, getElementById: () => null, querySelectorAll: () => [], addEventListener() {} },
    ISLAND_MIN_X: -100, ISLAND_MAX_X: 150, ISLAND_HALF_Z: 80, SITE: { valley: { minX: -400, maxX: 400 }, lake: { shoreZ: 8 } }, WATER_LEVEL: -0.18,
    state: { digSites: [], worldEdits: [], landFills: [], vehicles: [], botPos: { x: 0, z: 0 } }, controls: null, camera: null, keloGroup: null,
    // (each height costs a little time, so a slice really ends)
    getAnalyticalGroundHeight: (x, z) => { heights++; clock += 0.002; return Math.sin(x * 0.05) * Math.cos(z * 0.07) * 3; },
    siteLandColour: (c, x, h, z) => c.setRGB(0.3 + h * 0.02, 0.5, 0.2 + x * 0.0001)
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'minimap.js'), 'utf8') +
    '\nthis.api = { minimap, minimapWork, minimapBuildBase, minimapBaseWork, minimapUseSheet, MINIMAP_SHEETS };', ctx);
  const m = ctx.api; m.ctx = ctx; m.minimap.canvas = {}; m.heights = () => heights; m.clock = () => clock; m.tick = ms => { clock += ms; };
  return m;
}
const settle = m => { let worst = 0; for (let i = 0; i < 3000; i++) { m.tick(16); const t = m.clock(); m.minimapBaseWork(t); worst = Math.max(worst, m.clock() - t); } return worst; };

describe('map pictures in slices', () => {
  it('prepares every sheet, never more than a few ms a frame', () => {
    const m = load(); m.minimapBuildBase();
    const worst = settle(m);
    assert.ok(worst < 5, `worst slice ${worst} ms`);
    for (const k of Object.keys(m.MINIMAP_SHEETS)) if (k !== 'valley') assert.ok(m.minimap.bases[k].base.img, k);
    const n = m.heights();
    for (const k of ['north', 'map', 'valley']) { m.minimapUseSheet(k); assert.ok(m.minimap.base.img); }
    assert.equal(m.heights(), n, 'crossing sheets works nothing out');
  });
  it('gives the same picture as building it in one go', () => {
    const a = load(), b = load();
    a.minimapBuildBase(); settle(a); a.minimapUseSheet('north');
    b.minimapUseSheet('north');
    assert.deepEqual(Buffer.from(a.minimap.base.img), Buffer.from(b.minimap.base.img));
  });
  it('keeps the old picture up while a changed one is prepared, then shows the new one', () => {
    const m = load(); m.minimapBuildBase(); settle(m);
    const old = m.minimap.base;
    m.ctx.state.digSites.push({ x: 1, z: 2, depth: 1 });
    m.minimapUseSheet('valley'); assert.equal(m.minimap.base, old);
    m.tick(5000); m.minimapBaseWork(m.clock()); assert.equal(m.minimap.base, old);
    settle(m); assert.notEqual(m.minimap.base, old);
  });
  it('a season tried out (js/tryit.js) leaves the map to the slices too', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'tryit.js'), 'utf8');
    const ctx = vm.createContext({ minimapWork: { steps: {}, nextAt: 9e9 }, minimap: { canvas: {} }, whole: 0, minimapBuildBase() { ctx.whole++; }, tryRenderPanel() {}, tryRenderChip() {} });
    vm.runInContext(src.slice(src.indexOf('function tryRefreshWorld'), src.indexOf('function trySetSeason')) + ';tryRefreshWorld();', ctx);
    assert.equal(ctx.whole, 0, 'no whole picture in one frame');
    assert.deepEqual([ctx.minimapWork.steps, ctx.minimapWork.nextAt], [null, 0], 'begun again on the next frame');
  });
});
