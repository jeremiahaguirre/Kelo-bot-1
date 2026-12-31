'use strict';
// Heavy furniture (js/projects.js plan.heavyKg: picnic table, doghouse, kayak rack, treehouse sections) is never
// carried by hand: it is put together in the hangar's parking bay 1 and the forklift takes it out (standing rule,
// Jeremiah). The forks must slide in under each real model without touching it and find a member right above both
// tines to lift it by (projectForkFit); heavy plans need the forklift as a tool.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
const THREE = require('../node_modules/three');
function loadBundle() {
  // (the forks' own numbers, out of js/forklift.js)
  const fl = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/forklift.js'), 'utf8');
  const own = [/^const FORKLIFT_SCALE = .*$/m, /^const FL_TINE = .*$/m, /^const FL_PALLET = .*$/m, /^const FL_SIZE = \{[\s\S]*?^\};$/m].map(re => fl.match(re)[0].replace('const', 'var')).join('\n');
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/longterm-data.js', 'js/materials.js', 'js/gearmodels.js', 'js/items3d.js', 'js/projects.js'], { THREE });
  runInCtx(ctx, own);
  return { run: code => runInCtx(ctx, code) };
}

describe('heavy pieces go out on the forklift', () => {
  const { run } = loadBundle();
  it('the four heavy plans carry their weight and need the forklift', () => {
    const r = JSON.parse(run(`JSON.stringify(BUILD_PLANS.filter(p => p.heavyKg).map(p => [p.key, p.heavyKg, p.tools.includes('forklift')]))`));
    assert.deepEqual(r.map(x => x[0]).sort(), ['doghouse', 'kayakrack', 'picnic', 'treehouse']);
    r.forEach(([k, kg, fl]) => { assert.ok(kg >= 30, k); assert.equal(fl, true, k); });
  });
  it('no room to turn for its spot: it takes a free one that lies ahead, then another, and is not given up at the first (BUG-745)', async () => {
    const out = JSON.parse(await run(`(async () => { const was = { projectForkliftSpots, driveVehicle: globalThis.driveVehicle, flFwd: globalThis.flFwd, buildSpot };
      flFwd = r => ({ x: Math.cos(r), z: -Math.sin(r) }); const v = { x: 0, z: 0, rotY: 0 };
      projectForkliftSpots = () => [{ x: -6, z: 0, d: 6 }, { x: 0, z: 7, d: 7 }, { x: 9, z: 1, d: 9.1 }, { x: 14, z: 0, d: 14 }]; const ahead = projectForkliftSpotAhead({ r: 1.2 }, v);
      projectForkliftSpots = () => []; const none = projectForkliftSpotAhead({ r: 1.2 }, v); buildSpot = () => ({ x: 40, z: 5 });
      const drives = []; driveVehicle = async (q, p) => { drives.push([Math.round(p.x), Math.round(p.z)]); return false; }; renderAllUI = () => {};
      const given = await projectForkliftCarryTo(v, {}, { x: -1, z: -23 }, 'picnic table', () => false, { r: 1.2 }), n = drives.length, tree = await projectForkliftCarryTo(v, {}, { x: -1, z: -23 }, 'treehouse', () => false, null);
      projectForkliftSpots = was.projectForkliftSpots; buildSpot = was.buildSpot; return JSON.stringify({ ahead, none, given, n, tree, m: drives.length - n }); })()`));
    assert.deepEqual(out.ahead, { x: 9, z: 1 }); assert.equal(out.none, null); assert.equal(out.given, false); assert.equal(out.n, 5, 'twice at its own spot, three times at others'); assert.equal(out.m, 2, "a treehouse's sections belong at their tree");
  });
  it('the forks fit under each heavy piece, at its real size, from the bay side', () => {
    const r = JSON.parse(run(`(() => JSON.stringify(BUILD_PLANS.filter(p => p.heavyKg).map(plan => {
      const wip = lifeSize(realSize(plan.build()), plan.inTree ? 2.8 : Infinity);   // (finishBuildModel only colours it)
      wip.position.set(0, 0, 0); wip.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(wip); wip.position.y -= b.min.y; wip.updateMatrixWorld(true);
      const fit = projectForkFit(wip, { x: 0, z: 1 }, 0);
      const s = new THREE.Box3().setFromObject(wip).getSize(new THREE.Vector3());
      return { key: plan.key, fit, size: [s.x, s.y, s.z].map(v => +(v / 1.6).toFixed(2)) };
    })))()`));
    r.forEach(x => {
      assert.ok(x.fit, `${x.key}: no height where the forks slide in and lift it (size m ${x.size})`);
      assert.ok(x.fit.gap <= 0.12 && x.fit.y >= 0 && x.fit.y < 1.2, `${x.key} ${JSON.stringify(x.fit)}`);
    });
    console.log(JSON.stringify(r));
  });
  it('its spot is open ground near the bay door, driven out through it, with a straight run there clear of obstacles (never through a narrow gap)', () => {
    const r = JSON.parse(run(`(() => {
      if (typeof worldObstacles === "undefined") globalThis.worldObstacles = []; worldObstacles.length = 0; state.projects = state.projects || [];
      // (the two rocks with a 1 u gap between them that stopped the live run, and the truck east of them)
      worldObstacles.push({ x: 21.1, z: -16.5, r: 8.8 }, { x: 9.6, z: -14.9, r: 5.24 });
      const from = { x: 34, z: -17 }, out = [];
      for (let i = 0; i < 40; i++) out.push(projectForkliftSpot(planFor('picnic'), from));
      return JSON.stringify(out);
    })()`));
    const seg = (a, b, c) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(a.x + dx * t - c.x, a.z + dz * t - c.z); };
    r.forEach(sp => {
      const d = Math.hypot(sp.x - 34, sp.z + 17);
      assert.ok(d >= 2.9 && d <= 20.1, JSON.stringify(sp)); assert.deepEqual(sp.via, { x: 34, z: -17 });
      [{ x: 21.1, z: -16.5, r: 8.8 }, { x: 9.6, z: -14.9, r: 5.24 }].forEach(o => assert.ok(seg({ x: 34, z: -17 }, sp, o) - o.r >= 1.7, JSON.stringify([sp, o])));
    });
  });
});
