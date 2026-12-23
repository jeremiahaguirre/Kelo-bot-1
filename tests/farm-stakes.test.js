'use strict';
// The survey stakes of a new farm (js/farmland.js farmStakeFrame): one stood in the way of the bulldozer that graded the site and held it for good
// (BUG-388). A machine that reaches one lays it flat, it stays down after a reload, and none stands once what it marks is there.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const { createGameContext, runInCtx } = require('./harness');
const load = () => { const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farmlife.js'], { THREE, drvRiding: () => null, keloClock: () => 0 }); return { run: js => runInCtx(ctx, js) }; };

const FARM = `
  const F = farmState(), site = FARM_SITE_CANDIDATES.find(s => s.id === 'east'); F.site = { ...site, y: 1 }; F.surveyed = true; F.startedAt = 1; getAnalyticalGroundHeight = () => 1; keloClock = () => { const a = performance.now(); return () => performance.now() - a; };
  if (!farmGroup) { farmGroup = new THREE.Group(); farmGroup.name = 'farm'; }
  const ME = { v: { id: 'dz' }, kind: 'dozer', len: 8.7, half: 2.6, cx: 0.2, turnR: 5, tracked: true }; drvRiding = () => (state.riding ? ME : null);
  farmBuildStakes(); const r = farmBuildingRect('barn'), S0 = [r.x - r.hw, r.z - r.hd], K = farmStakeKey(S0), up = i => { const m = new THREE.Matrix4(); farmStakeMesh.getMatrixAt(i, m); return m.elements[5]; }, at = farmStakes.spots.findIndex(q => farmStakeKey(q) === K);`;

describe('the survey stakes of a new farm', () => {
  it('no wall to a machine, one to a man on foot; one that is reached goes over and stays down', () => {
    const { run } = load();
    const r = JSON.parse(run(`(() => { ${FARM}
      let t = 1000; performance.now = () => t; const out = { at };
      state.riding = null; state.botPos = { x: S0[0], z: S0[1] + 12 }; farmStakeFrame(); out.foot = farmStakeMesh.userData.solidPass || null;
      state.riding = 'dz'; state.botRotY = Math.PI; farmStakeFrame(); out.riding = farmStakeMesh.userData.solidPass || null; out.before = (F.stakesDown || {})[K];
      for (let i = 0; i < 90; i++) { t += 33; state.botPos = { x: S0[0], z: state.botPos.z - 0.15 }; farmStakeFrame(); if (F.stakesDown && F.stakesDown[K] !== undefined && out.first === undefined) out.first = state.botPos.z - S0[1]; }
      out.down = F.stakesDown[K]; out.stands = up(at); out.others = Object.keys(F.stakesDown).length;
      F.stakesDown = JSON.parse(JSON.stringify(F.stakesDown)); farmBuildStakes(); out.again = up(at); out.other = up(at === 0 ? 1 : 0);
      state.riding = null; farmStakeFrame(); out.off = farmStakeMesh.userData.solidPass || null; return JSON.stringify(out); })()`));
    assert.ok(r.at >= 0); assert.equal(r.foot, null); assert.ok(r.riding); assert.equal(r.off, null);
    assert.equal(r.before, undefined, 'it stands till the machine is there');
    assert.ok(r.first > 3.9 && r.first < 5, `it goes over as the blade comes to it, ${r.first} u ahead of the middle`);
    assert.equal(r.down, 3.14, 'the way he drives'); assert.ok(Math.abs(r.stands) < 1e-6, 'flat'); assert.ok(Math.abs(r.again) < 1e-6, 'still flat when built anew'); assert.ok(r.other > 0.99, 'the others stand');
  });
  it('what hangs on the machine takes one along that the machine itself passes', () => {
    const { run } = load();
    const r = JSON.parse(run(`(() => { ${FARM}
      let t = 1000; performance.now = () => t; const m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.BoxGeometry(3, 2, 14), new THREE.MeshBasicMaterial())); farmImplMeshes.drill = m;
      const go = hitched => { F.stakesDown = {}; F.hitch = hitched ? { vid: 'dz', impl: 'drill' } : null; state.riding = 'dz'; state.botRotY = 0;
        for (let z = S0[1] - 14; z < S0[1] + 14; z += 0.2) { t += 33; state.botPos = { x: S0[0] - 5, z }; m.position.set(S0[0] - 5, 1, z - 7); m.rotation.y = -Math.PI / 2; m.updateMatrixWorld(true); farmStakeFrame(); } return F.stakesDown[K]; };
      return JSON.stringify({ alone: go(false) === undefined, hitched: go(true) }); })()`));
    assert.equal(r.alone, true, 'the machine is 2.6 u to each side, the stake 5 u off'); assert.equal(r.hitched, 0);
  });
  it('none stands on a finished farm', () => {
    const { run } = load();
    const r = JSON.parse(run(`(() => { ${FARM} const n = [farmStakes.spots.length];
      F.land.fenced = 1; Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done', prog: 1 }; }); const X = farm2State(); X.laidOut = true;
      F.fields = FARM_FIELDS_LAYOUT.map(L => ({ id: L.id, soil: 'stubble' })); X.plots = FARM2_LAYOUT.plots.map(L => ({ id: L.id, soil: 'tilled' })); n.push(farmStakeSpots().length);
      X.orchard.trellisRows = 11; n.push(farmStakeSpots().length); X.pasture.fenced = 1; n.push(farmStakeSpots().length);
      let t = 5000; performance.now = () => t; farmStakeFrame(); n.push(farmStakes.spots.length, farmStakeMesh.count); return JSON.stringify(n); })()`));
    assert.ok(r[0] > 20); assert.deepEqual(r.slice(1), [8, 4, 0, 0, 0]);
  });
});
