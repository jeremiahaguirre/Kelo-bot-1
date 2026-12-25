'use strict';

// BUG-502: with LA the loaded dump truck's only way from the field beside the Workshop to the pit was a gap 5.9 u wide: that field has a dirt tip.
// BUG-503: a dig he or somebody names where his machines do not get to the pile: he says why at once and digs at the nearest place that will do.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const game = () => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/mining.js', 'js/vehicles.js', 'js/disposal.js']);
  runInCtx(ctx, `renderAllUI = () => {}; renderVehicles3D = () => {}; scene = null; worldObstacles = []; la = true; laExpansionOn = () => la; refreshTerrainAround = () => {};`);
  return ctx;
};

describe('the dirt tip in the field beside the Workshop', () => {
  it('comes and goes with LA, a heap from the start that grows inside its ring', () => {
    const r = runInCtx(game(), `(() => {
      const before = [dirtTipRaiseAt(101, -81), dirtTipFor({ x: 80 })]; dirtTipSync(true);
      const T = dirtTipAt, h0 = dirtTipRaiseAt(T.x, T.z), east = dirtTipFor({ x: 80 }) === T, west = dirtTipFor({ x: 20 });
      state.dirtTipped = 500; const h1 = dirtTipRaiseAt(T.x, T.z), toe = pileShape({ dirt: dirtTipDirt() }).r, rim = dirtTipRaiseAt(T.x + T.r, T.z);
      dirtTipSync(false); return { before, h0, h1, toe, rim, r: T.r, east, west, after: [dirtTipAt, dirtTipRaiseAt(101, -81)] };
    })()`);
    assert.deepEqual([...r.before], [0, null]);
    assert.ok(r.h0 > 1 && r.h1 > r.h0 && r.toe < r.r && r.rim === 0, JSON.stringify(r));
    assert.deepEqual([r.east, r.west, ...r.after], [true, null, null, 0]);
  });
  it('in an old save: on its second place where a build stands on the first; what stands there goes beside it', () => {
    const r = runInCtx(game(), `(() => {
      manOpenPoseNear = undefined; openGroundNear = p => p;
      const v = { id: 'p', name: 'A pickup truck', kind: 'truck', x: 100, z: -80, rotY: 0 }; state.vehicles.push(v); state.plantings = [{ x: 102, z: -82 }];
      dirtTipSync(true); const a = [dirtTipAt.x, dirtTipAt.z], off = Math.hypot(v.x - a[0], v.z - a[1]), flower = dirtTipCovers(state.plantings[0].x, state.plantings[0].z);
      dirtTipSync(false); state.projects = [{ status: 'built', x: 101, z: -81 }]; dirtTipSync(true);
      return { a, off, flower, b: [dirtTipAt.x, dirtTipAt.z] };
    })()`);
    assert.deepEqual([[...r.a], [...r.b], r.flower], [[101, -81], [101, -60], false]);
    assert.ok(r.off > 8, `pickup ${r.off}`);
  });
  it('a load tipped there makes the heap grow, not the pit fuller', async () => {
    const r = await runInCtx(game(), `(async () => { dirtTipSync(true); keloTween = async () => {}; const t = { id: 't', load: 4, x: 92, z: -80, rotY: 0 }; await tipDirtIntoPit(t, dirtTipAt); return [t.load, state.dirtTipped, state.dirtDisposed || 0]; })()`);
    assert.deepEqual([...r], [0, 4, 0]);
  });
});

describe('the excavator to a dig in that field', () => {
  it('tracks there from the north yard by itself with LA; without LA, or from far off, on the low-loader', () => {
    const r = runInCtx(game(), `(() => { const ex = { x: 52, z: -161 }, at = { x: 82, z: -30 }, a = digOwnTracks(ex, at), far = digOwnTracks({ x: -240, z: -180 }, at), deck = digOwnTracks({ ...ex, llHaul: { onLowloader: 'l' } }, at); la = false; return [a, far, deck, digOwnTracks(ex, at)]; })()`);
    assert.deepEqual([...r], [true, false, false, false]);
  });
});

describe('a dig asked for where his machines do not get', () => {
  const asked = `renderAllUI = () => {}; said = []; showToast = t => said.push(t); hasEquipment = () => true; siteNear = () => null; earthworkBlocked = () => null; pointBlocked = () => false; inTown = () => false; pileSideFor = () => ({ dx: 4, dz: 0 });
    digRigShut = () => false; missingEquipmentFor = () => 'truck'; requestEquipment = () => ({ ask: 'A dump truck', why: 'x' }); savePersistentBrainState = () => {}; currentPlaceLabel = () => ''; spots = []; digNoHaul = async (x, z) => { spots.push([x, z]); return x > 20 ? 'the dump truck does not get in beside a pile there' : null; };`;
  it('he says why at once and takes the nearest that will do', async () => {
    const ctx = game(); runInCtx(ctx, asked);
    const r = await runInCtx(ctx, `(async () => { const at = await digInstead(25, -28); await digAt(25, -28, 'Decided to Dig', { asked: true }); return { at, said }; })()`);
    assert.ok(r.at.x <= 20 && Math.hypot(r.at.x - 25, r.at.z + 28) < 14, JSON.stringify(r.at));
    assert.match(r.said[0], /Not at \(25, -28\): the dump truck does not get in beside a pile there\. I'll dig at \(/);
  });
  it('a place he picked himself, or one that will do, is not looked at again', async () => {
    const ctx = game(); runInCtx(ctx, asked);
    assert.equal(await runInCtx(ctx, `(async () => { await digAt(25, -28, 'Felt Like Digging'); return spots.length; })()`), 0);
    assert.equal(await runInCtx(ctx, `(async () => { said.length = 0; await digAt(10, -28, 'Decided to Dig', { asked: true }); return said.filter(s => /Not at/.test(s)).length; })()`), 0);
  });
  it('with LA he picks only in the field his machines get to', () => {
    const ctx = game(); runInCtx(ctx, asked + ' digRigShut = x => digNoWay(x); state.digSites = [];');
    for (const [x, z] of runInCtx(ctx, 'Array.from({ length: 30 }, () => { const p = chooseDigSpot(); return [p.x, p.z]; })')) assert.ok(x > 70 && x < 86 && z < -20 && z > -44, `${x}, ${z}`);
  });
});
