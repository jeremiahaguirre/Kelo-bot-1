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
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/longterm-data.js', 'js/materials.js', 'js/gearmodels.js', 'js/items3d.js', 'js/projects.js'], { THREE });
  return { run: code => runInCtx(ctx, code) };
}

describe('heavy pieces go out on the forklift', () => {
  const { run } = loadBundle();
  it('the four heavy plans carry their weight and need the forklift', () => {
    const r = JSON.parse(run(`JSON.stringify(BUILD_PLANS.filter(p => p.heavyKg).map(p => [p.key, p.heavyKg, p.tools.includes('forklift')]))`));
    assert.deepEqual(r.map(x => x[0]).sort(), ['doghouse', 'kayakrack', 'picnic', 'treehouse']);
    r.forEach(([k, kg, fl]) => { assert.ok(kg >= 30, k); assert.equal(fl, true, k); });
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
});
