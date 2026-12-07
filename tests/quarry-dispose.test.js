'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

// js/quarry.js needs most of the game to load; only its teardown function is taken here
function loadDispose(ctx) {
  const src = fs.readFileSync(path.join(ROOT, 'js/quarry.js'), 'utf8');
  const m = src.match(/function quarryDispose3D[\s\S]*?\n    }\n/);
  runInCtx(ctx, m[0]);
}

describe('quarry: a rebuild frees what the last build made for itself', () => {
  it('disposes its own materials and textures, keeps the shared ones, and drops its roof from the cutaway list', () => {
    const ctx = createGameContext([]);
    loadDispose(ctx);
    const r = runInCtx(ctx, `(() => {
      var scene = { remove() {} };
      globalThis.scene = scene;
      const mk = () => { const m = { disposed: false, dispose() { this.disposed = true; } }; return m; };
      const shared = { steel: mk() };
      const tex = mk(), sign = mk(); sign.map = tex;
      const dust = mk(), geo = mk(), roofGeo = mk();
      const roof = { geometry: roofGeo, material: shared.steel };
      const nodes = [{ geometry: geo, material: dust }, { geometry: mk(), material: sign }, roof, { geometry: mk(), material: shared.steel }];
      const group = { traverse(fn) { nodes.forEach(fn); } };
      const other = { material: shared.steel };
      globalThis.cutawayRoofMeshes = [other, roof];
      quarryDispose3D(group, shared);
      return { dust: dust.disposed, sign: sign.disposed, tex: tex.disposed, geo: geo.disposed, shared: shared.steel.disposed, roofs: cutawayRoofMeshes.length, kept: cutawayRoofMeshes[0] === other };
    })()`);
    assert.deepEqual({ ...r }, { dust: true, sign: true, tex: true, geo: true, shared: false, roofs: 1, kept: true });
  });
});
