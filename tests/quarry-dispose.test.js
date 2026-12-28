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

describe('quarry: a shot blastRock refuses is no shot at all', () => {
  it('returns why, fires nothing and keeps the explosives', async () => {
    const ctx = createGameContext([]);
    const src = fs.readFileSync(path.join(ROOT, 'js/quarry.js'), 'utf8');
    runInCtx(ctx, src.match(/^let quarryNoBlastDiaryKey.*$/m)[0].replace(/^let/, 'var'));
    runInCtx(ctx, src.match(/^const QUARRY_DRILL_MIN.*$|^const QUARRY_NOSE.*$|^var QUARRY_MAGAZINE.*$/gm).join('\n').replace(/^const/gm, 'var') + '\n' + src.match(/function quarryMuckAt[\s\S]*?\n    }\n/)[0]);
    runInCtx(ctx, src.match(/async function quarryShift[\s\S]*?\n    }\n/)[0]);
    const r = await runInCtx(ctx, `(async () => {
      globalThis.state = { diaryEntries: [], speechBubble: '' };
      globalThis.SITE = { quarry: { office: { x: 0, z: 0 }, crusher: { x: 10, z: 0 } } };
      globalThis.GROUND_JOBS = { quarrying: { materials: [{ re: /dynamite/ }] } };
      globalThis.QUARRY_MOUTH = { x: 50, z: 50 };
      globalThis.hasItem = () => true;
      globalThis.quarryState = () => ({ log: [] });
      globalThis.quarryShotFace = () => ({ x: 43, z: 43 });
      globalThis.quarryWorkAt = async () => true;
      globalThis.jobMinutesMs = m => m * 30000;
      globalThis.savePersistentBrainState = () => {};
      globalThis.renderAllUI = () => {};
      let used = 0, fx = 0;
      globalThis.quarryConsumeExplosive = () => { used++; };
      globalThis.quarryBlastFx = () => { fx++; };
      globalThis.blastRock = async () => ({ ok: false, why: 'not far enough back' });
      globalThis.worldNow = () => ({ day: 3 });
      const res = await quarryShift();
      // refused again the same world day: no second diary page; the next day, one more
      await quarryShift();
      const sameDay = state.diaryEntries.length;
      globalThis.worldNow = () => ({ day: 4 });
      await quarryShift();
      return { res, used, fx, diary: sameDay, nextDay: state.diaryEntries.length };
    })()`);
    assert.deepEqual({ ...r }, { res: 'blast refused: not far enough back', used: 0, fx: 0, diary: 1, nextDay: 2 });
  });
});
