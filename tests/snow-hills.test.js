'use strict';
// Winter snow lies on the hills too (js/seasons.js). The hills round the island are their own meshes (the
// valley's tiles at every level of detail, the pass and north yard patch, the far lands: js/scene.js), and
// applySeasonLook used to colour only the island's ground, so snow showed on the island and not on the hills.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('three');

const ROOT = path.join(__dirname, '..');
const GREEN = [0.27, 0.36, 0.15];

// A flat patch of ground at height y, coloured green, in world coordinates (as groundGridMesh makes them)
function patch(x0, z0, y, n = 4) {
  const pos = [], col = [], nrm = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { pos.push(x0 + i * 2, y, z0 + j * 2); col.push(...GREEN); nrm.push(0, 1, 0); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true }));
}
const white = m => { const c = m.geometry.attributes.color; let w = 0; for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.8 && c.getY(i) > 0.8 && c.getZ(i) > 0.8) w++; return w / c.count; };

function world(season) {
  const island = patch(0, 0, 1), north = patch(40, -100, 6), far = patch(300, -300, 8);
  const tiles = [patch(-150, -60, 3), patch(-150, -60, 3)];
  const ctx = vm.createContext({
    THREE, console, Math, Float32Array, WeakMap, Set, Map, Number, Object, Array, String, Boolean, JSON,
    window: { addEventListener() {} }, document: { addEventListener() {} },
    worldNow: () => ({ season }), scene: { traverse() {} },
    terrainGroundMesh: island, northPatchMesh: north, farLandsMesh: far, siteValleyMeshes: () => tiles,
    WATER_LEVEL: -0.18, BALLOON_SLOTS: [[-100, -60]], PAD_RADIUS: 4.8,
    inParkingArea: () => false, onKeloRoad: () => false, snowHoldsOn: ny => (ny > 0.8 ? 1 : 0), lakeFrozen: () => true
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'seasons.js'), 'utf8'), ctx, { filename: 'seasons.js' });
  return { ctx, island, north, far, tiles };
}

describe('snow on the hills (js/seasons.js)', () => {
  it('in winter the hills are as white as the island', () => {
    const w = world('Winter');
    vm.runInContext('applySeasonLook("Winter")', w.ctx);
    assert.equal(white(w.island), 1, 'island');
    assert.equal(white(w.north), 1, 'the pass and north yard patch');
    assert.equal(white(w.far), 1, 'the far lands');
    w.tiles.forEach((t, k) => assert.equal(white(t), 1, 'valley tile ' + k));
  });
  it('the snow goes again in summer (each mesh keeps its own snow-free colours)', () => {
    const w = world('Winter');
    vm.runInContext('applySeasonLook("Winter")', w.ctx);
    vm.runInContext('applySeasonLook("Summer")', w.ctx);
    for (const m of [w.north, w.tiles[0]]) {
      const c = m.geometry.attributes.color;
      assert.deepEqual([c.getX(0), c.getY(0), c.getZ(0)].map(v => +v.toFixed(3)), GREEN.map(v => +v.toFixed(3)));
    }
  });
  it('a valley tile built later (camera moved closer) gets the season laid on it (js/scene.js)', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js', 'scene.js'), 'utf8');
    const i = src.indexOf('function siteValleyBuildLevel'), j = src.indexOf('function siteValleyBuildTick', i);
    assert.match(src.slice(i, j), /applySeasonToGround\(m, seasonApplied\)/);
    const w = world('Winter');
    vm.runInContext('applySeasonLook("Winter")', w.ctx);
    const late = patch(-150, -60, 3);
    w.ctx.late = late;
    vm.runInContext('applySeasonToGround(late, seasonApplied)', w.ctx);
    assert.equal(white(late), 1);
  });
  it('the paved yard stays clear; the balloon field (grass) takes the snow', () => {
    const w = world('Winter');
    w.ctx.inParkingArea = (x, z) => (x === 40 && z === -100) || (x === -150 && z === -60);
    w.ctx.BALLOON_SLOTS = [[-150, -60]];
    vm.runInContext('applySeasonLook("Winter")', w.ctx);
    const c = w.north.geometry.attributes.color;
    assert.ok(c.getX(0) < 0.5, 'the yard keeps its colour');
    assert.ok(c.getX(1) > 0.8, 'next to it, snow');
    assert.ok(w.tiles[0].geometry.attributes.color.getX(0) > 0.8, 'balloon field snowed');
  });
});
