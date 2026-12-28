'use strict';

// BUG-618: while the new asphalt cured he dug beside the road and left the spoil on it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const segDist = /function segDist\([\s\S]*?\n    \}\n/.exec(fs.readFileSync(path.join(__dirname, '..', 'js', 'plants.js'), 'utf8'))[0];

const game = () => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/mining.js']);
  runInCtx(ctx, `${segDist} getAnalyticalGroundHeight = () => 0; earthworkBlocked = () => null; pointBlocked = () => false; state.worldEdits = [{ type: 'road', x: -40, z: -60, toX: -10, toZ: -60, width: 5.6 }];`);
  return ctx;
};
const clear = (ctx, x, z) => JSON.parse(runInCtx(ctx, `JSON.stringify(pileSideFor(${x}, ${z}))`));

describe('the spoil of a hole beside his road', () => {
  it('goes to the side away from the road', () => {
    const ctx = game();
    for (const z of [-54, -53, -66, -67]) {
      const s = clear(ctx, -25, z);
      assert.ok(s, `a side at ${z}`);
      assert.ok(Math.abs(z + s.dz + 60) >= 2.8 + 2.6, `hole at ${z}: the pile's foot is off the road`);
    }
    assert.deepEqual([runInCtx(ctx, 'pileOffRoad(-25, -60)'), runInCtx(ctx, 'pileOffRoad(-25, -54)')], [false, true], 'he picks no place in the middle of the road himself');
    assert.ok(clear(ctx, -25, -60), 'but what is buried there can be dug up');
  });
  it('far from any road the first side is taken, as before', () => assert.deepEqual(clear(game(), -25, -20), { dx: 4.2, dz: 0.8 }));
  it('an old pile that lies on the road is moved off it', () => {
    const ctx = game();
    const z = runInCtx(ctx, `(() => { state.diaryEntries = []; refreshTerrainAround = updateDirtPile3D = () => {}; const s = { id: 'd', x: -25, z: -54, depth: 1, dirt: 3, pile: { dx: 0.8, dz: -4.2 } }; state.digSites = [s]; tidyEarthworksInBuildings(); return pileOffset(s).z; })()`);
    assert.ok(z >= -60 + 2.8 + 2.6, `the pile at z ${z}`);
  });
});
