'use strict';

// Jobs counted by the metre or the tree: piece by piece, he goes on after each, none of them more than a minute and a half of play on one spot (BUG-696: seven and a half minutes at
// every post of the farm's fence, a whole side of the pasture's from its end, a whole row of trees from the row's)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const FILES = ['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/jobtimes.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmshunt.js', 'js/farmmodels.js', 'js/farm.js', 'js/farmlife.js', 'js/farm2.js'];
const make = () => createGameContext(FILES, { parkingSlotsFor: () => [], findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false, manWrap: a => Math.atan2(Math.sin(a), Math.cos(a)) });
const LONGEST = 90000;
// The waits he has in each place he stops at: farmGo and farmDrive move him, farmTimedWork is how long he stays
const SET = `const F = state.farm = farmDefaultState(); F.site = { ...FARM_SITE_CANDIDATES[0], y: 0, survey: [] }; for (const k in FARM_SUPPLIES) F.stock[k] = 1e5; hasItem = () => 'x'; globalThis.holdJobTool = async () => 'x'; globalThis.farmFaceTo = async () => {}; globalThis.savePersistentBrainState = () => {};
  farmBuildFence = farmRefreshGround = farmRefreshWild = farmBuildLane = () => {}; farmStrayVehicle = () => null; farmFuelUp = async () => true; farmPark = async () => true; farmBurnLitres = () => {}; globalThis.rwGearOwned = k => ({ id: k, name: k, x: 0, z: 0 });
  const stays = [[0, 'start']], go = async (a, b) => { const q = b && b.x !== undefined ? b : a; const l = stays[stays.length - 1]; if (Math.hypot(q.x - (l[2] ?? 1e9), q.z - (l[3] ?? 1e9)) > 0.3) stays.push([0, '', q.x, q.z]); return true; };
  farmGo = go; farmDrive = go; farmTimedWork = async (o, k, ms) => { const l = stays[stays.length - 1]; l[0] += ms; l[1] = k; }; farmPause = async ms => { stays[stays.length - 1][0] += ms; };
  const sum = () => JSON.stringify({ worst: Math.max(...stays.map(s => s[0])), all: stays.reduce((n, s) => n + s[0], 0), n: stays.length, r });`;

describe('jobs counted by the metre', () => {
  for (const key of ['grade', 'drain', 'fence', 'lane']) it(`the farm's land: ${key}`, async () => {
    const q = JSON.parse(await runInCtx(make(), `(async () => { ${SET} let r; for (let i = 0; i < 20 && r !== true; i++) { r = await farmLandStep('${key}'); if (r && typeof r === 'object') break; } ${'return sum();'} })()`));
    assert.equal(q.r, true); assert.ok(q.worst <= LONGEST, `${q.worst / 1000} s on one spot`);
    if (key === 'fence') assert.ok(q.all > 1.5 * 3600e3 && q.all < 4 * 3600e3, `${q.all / 3600e3} h of play for the whole fence`);
  });
  it('the fence: in sessions, and going on after a break where he was', async () => {
    const q = JSON.parse(await runInCtx(make(), `(async () => { ${SET} let r; const at = []; for (let i = 0; i < 20 && r !== true; i++) { r = await farmLandStep('fence'); at.push([r, F.land.fenced]); } return JSON.stringify([at, stays.length]); })()`));
    assert.ok(q[0].length >= 3, 'more than one session'); assert.ok(q[0].slice(0, -1).every(s => s[0] === 'resting')); for (let i = 1; i < q[0].length; i++) assert.ok(q[0][i][1] > q[0][i - 1][1]);
    const posts = JSON.parse(runInCtx(make(), `(() => { ${SET.split('\n')[0]} return JSON.stringify(farmFenceRun().reduce((n, [a, b, c, d]) => n + Math.ceil(Math.hypot(c - a, d - b) / (5 * FARM_U) - 1e-6), 1)); })()`));
    assert.ok(q[1] >= posts && q[1] <= posts + 12, `he stops at every post that is drawn, once: ${q[1]} stops, ${posts} posts`);
  });
  it('the pasture and the orchard', async () => {
    for (const run of ['farm2FencePasture', 'farm2PlantOrchard']) {
      const q = JSON.parse(await runInCtx(make(), `(async () => { ${SET} const X = farm2State(); farm2OrchardWait = () => null; farm2Refresh3D = () => {}; globalThis.farm2BuildFences = () => {}; globalThis.farmPostWork = async () => false; globalThis.farmPostDrop = () => {}; let r; for (let i = 0; i < 20 && r !== true; i++) r = await ${run}(); return sum(); })()`));
      assert.equal(q.r, true, run); assert.ok(q.worst <= LONGEST, `${run}: ${q.worst / 1000} s on one spot`); assert.ok(q.n > 50, `${run}: ${q.n} stops`);
    }
  });
});
