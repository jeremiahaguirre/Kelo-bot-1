'use strict';
// A stand-in hidden by hiding its group must not be drawn by a chunk's merged mesh (js/chunks.js).
// Found live on the rail bridge (fix/std-blender-buildings 421b3c9): the drawn deck was hidden when the
// model loaded, but chunkBuildProxy walked each registered mesh with traverseVisible from the mesh itself,
// so the piers under the hidden group stayed in the merge, in the planes of the model's piers (z-fighting
// stripes). The merge now skips meshes with a hidden group above them, and a chunk already merged is
// merged afresh when such a group is hidden or shown again.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

function world() {
  // (three.js runs in this realm: the merge's instanceof Float32Array checks need the same typed arrays)
  const ctx = createGameContext([], { THREE, Float32Array, Uint16Array, Uint32Array });
  loadScript(ctx, 'js/chunks.js');
  runInCtx(ctx, `var scene = new THREE.Scene();
    chunkProxyRoot = new THREE.Group(); chunkProxyRoot.matrixAutoUpdate = false; scene.add(chunkProxyRoot); chunkSeen.add(chunkProxyRoot);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x888888 }), modelMat = new THREE.MeshStandardMaterial({ color: 0x777777 });
    const box = new THREE.BoxGeometry(1, 4, 1);
    // The drawn stand-in: a group longer than a chunk (so its piers are registered one by one), two piers
    // at each end
    var drawn = new THREE.Group(); scene.add(drawn);
    var piers = [[4, 4], [6, 4], [100, 4], [102, 4]].map(([x, z]) => { const m = new THREE.Mesh(box, standMat); m.position.set(x, 2, z); drawn.add(m); return m; });
    // The model that replaces it (its own group, the same spot)
    var model = new THREE.Group(); scene.add(model);
    [[4, 4], [6, 4]].forEach(([x, z]) => { const m = new THREE.Mesh(box, modelMat); m.position.set(x, 2, z); model.add(m); });
    scene.updateMatrixWorld(true);
    chunkScan();
    var c = chunkMap.get(chunkKeyAt(5, 4));
    var later = performance.now() + 60000;   // past CHUNK_BUSY_MS and CHUNK_QUIET_MS
    function merged() { return c.proxySources ? c.proxySources.map(o => piers.includes(o) ? 'pier' : 'model').sort() : null; }
    function checkAll() { for (let i = 0; i < 4; i++) chunkCheck(later); }`);
  return ctx;
}

describe('chunk merges: hidden stand-ins are left out', () => {
  it('a stand-in hidden before the merge is not in the merged mesh', () => {
    const ctx = world();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      drawn.visible = false;            // the model is in: the stand-in group is hidden
      checkAll();
      const ok = chunkBuildProxy(c, later);
      return JSON.stringify({ ok, entries: c.entries.length, merged: merged() });
    })()`));
    assert.equal(r.entries, 3, 'two stand-in piers and the model in this chunk');
    assert.equal(r.ok, true);
    assert.deepEqual(r.merged, ['model', 'model'], `merged: ${r.merged}`);
  });

  it('a chunk merged with the stand-in shown is merged afresh without it once it is hidden', () => {
    const ctx = world();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      model.visible = false;             // still loading: the model is not shown yet
      checkAll();
      chunkBuildProxy(c, later);
      const before = merged();
      checkAll();
      model.visible = true; drawn.visible = false;   // the model is in
      checkAll();
      const dropped = c.proxy === null;
      chunkBuildProxy(c, later);
      const after = merged();
      drawn.visible = true; model.visible = false;   // and back (the model's file is dropped)
      checkAll();
      const dropped2 = c.proxy === null;
      chunkBuildProxy(c, later);
      return JSON.stringify({ before, dropped, after, dropped2, back: merged() });
    })()`));
    assert.deepEqual(r.before, ['pier', 'pier']);
    assert.equal(r.dropped, true, 'the merged mesh is dropped when the stand-in is hidden');
    assert.deepEqual(r.after, ['model', 'model']);
    assert.equal(r.dropped2, true, 'and again when it is shown');
    assert.deepEqual(r.back, ['pier', 'pier']);
  });
});
