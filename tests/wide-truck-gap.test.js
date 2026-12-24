'use strict';

// With LA a truck 5 u wide gets behind the Workshop only between its wall (z -26.8) and its north building's (-33.5): askew out of the turn before
// it, its side went along the wall. It lines up first and goes straight through (js/vehicles.js gapStops). And the grain truck, without a farm,
// stands where it can drive off (js/farm.js parkingSlotsFor).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const game = () => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js']);
  runInCtx(ctx, `renderAllUI = () => {}; laExpansionOn = () => true; DRV_GAP = { x0: 44, x1: 56, z0: -34, z1: -26, half: 2.2, cost: 10 }; drvNote = () => {}; half = 2.5; drvSize = () => ({ half, len: 11.7 });
    manOpenPoseNear = (v, p, a, b, h) => ({ x: p.x, z: p.z, h: h() }); way = null; drvPlanFor = async () => way; v = { id: 't', kind: 'truck', x: 80, z: -50 }; vehicleMeshes.t = {};`);
  return ctx;
};
const stops = (ctx, js) => runInCtx(ctx, `(async () => { ${js}; return JSON.stringify(await gapStops(v, to)); })()`).then(JSON.parse);

describe('a wide truck through the gap behind the Workshop', () => {
  it('lines up in front of it, on one line, and stops only when it is out again, both ways', async () => {
    const west = await stops(game(), 'to = { x: -20, z: -45 }; way = [{ x: 60, z: -30 }, { x: 30, z: -30 }, to]');
    const east = await stops(game(), 'to = { x: 80, z: -45 }; v.x = -20; way = [{ x: 30, z: -30 }, { x: 60, z: -30 }, to]');
    for (const [s, dir] of [[west, -1], [east, 1]]) {
      assert.equal(s.length, 3); assert.equal(new Set(s.map(p => p.z)).size, 1); assert.ok(s[0].z > -30.6 && s[0].z < -29.8);
      const xs = s.map(p => p.x * dir); assert.ok(xs[0] < xs[1] && xs[1] < xs[2]);
      // all of it (11.7 u) out of the walls, x 27 to 62, before and after
      for (const p of s) assert.ok(p.x - 5.85 > 62 || p.x + 5.85 < 27, `stands at ${p.x}`);
    }
  });
  it('not for a narrow one, not round by the north yard, not without LA; and where the way is told only part of the way, too', async () => {
    const to = 'to = { x: -20, z: -45 }', by = 'way = [{ x: 60, z: -30 }, { x: 30, z: -30 }, to]';
    assert.deepEqual(await stops(game(), `${to}; ${by}; half = 1.8`), []);
    assert.deepEqual(await stops(game(), `${to}; way = [{ x: 60, z: -106 }, { x: 0, z: -106 }, to]`), []);
    assert.deepEqual(await stops(game(), `${to}; ${by}; laExpansionOn = () => false`), []);
    assert.equal((await stops(game(), `${to}; way = [{ x: 70, z: -40 }]`)).length, 3);
    assert.deepEqual(await stops(game(), 'to = { x: -175, z: -178 }; way = [{ x: 70, z: -90 }]'), []);   // (to the quarry)
  });
});

describe('the grain truck before there is a farm', () => {
  it('stands in a bay of the Machine Park it can leave; with the farm, at its shed', () => {
    const r = require('./bundle-sandbox').loadBundle().run(`(() => { parkBaysFor = k => [[60, -161, 0, k]]; farmSite = () => null; const t = { kind: 'graintruck', mode: 'land' }, a = parkingSlotsFor(t, 'A grain truck'); farmSite = () => ({ id: 'east' }); farmWorld = (x, z) => ({ x, z }); return JSON.stringify([a, parkingSlotsFor(t, 'A grain truck')]); })()`);
    assert.deepEqual(JSON.parse(r), [[[60, -161, 0, 'graintruck']], [[34, 51.4, 0]]]);
  });
});
