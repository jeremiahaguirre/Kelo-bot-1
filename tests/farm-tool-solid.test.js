'use strict';

// The tool he comes for is a thing like any other but on the last straight bit up to it (2026-12-28: the small tractor went 2.1 m deep through the hay
// tedder, where no way round it was found from where he first stood, and 1.1 m into the square baler, on a way that lined up behind the hitch)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const FILES = ['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmshunt.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2.js'];
const make = () => createGameContext(FILES, { parkingSlotsFor: () => [], findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false, manWrap: a => Math.atan2(Math.sin(a), Math.cos(a)) });

describe('up to a tool', () => {
  it('no further back than where he hitches it, and only in line with it', () => {
    const ctx = make(), r = JSON.parse(runInCtx(ctx, `(() => {
      farmPens = () => []; farmTooSteep = () => false; farmInSite = () => true; farmTurnBlocked = (a, b, me, near, others) => others.some(o => o.key === 'squarebaler');
      farmClearAround = () => ({ tool: null, footprint: [[0, 0]], extent: 2, known: null, now: 0, others: [], near: [], x: 0, z: 0, tiedBox: { key: 'squarebaler' }, tiedH: 0, tiedAt: { x: 0, z: 0 }, pin: { x: 0, z: 3 } });
      const way = (x, z0, z1, h = 0) => farmPathClear({ v: null, len: 5, half: 1.4 }, [{ x, z: z0, h, rev: true }, { x, z: (z0 + z1) / 2, h, rev: true }, { x, z: z1, h, rev: true }]);
      return JSON.stringify([way(0, 6, 3), way(0, 4, 0), way(1, 6, 3), way(0, 6, 3, 0.5)]); })()`));
    assert.deepEqual(r, [true, false, false, false]);
  });
  it('no way round it from there: from another spot with the tool still a thing, and through its place only last', async () => {
    const ctx = make(), play = found => runInCtx(ctx, `(async () => {
      const did = [], v = { id: 'v1', kind: 'tractor', name: 'a tractor' }; state.riding = 'v1'; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; farmImplState.coupling = null; farmImplState.round = false;
      farmBoard = async () => true; farmToolOn = () => false; farmImplFacing = () => 0; farmCouplingPoint = () => ({ x: 0, z: 8 }); drvRiding = () => ({ turnR: 5, v }); farmPathClear = () => true; farmAhead = () => []; farmPaced = T => T;
      farmDrive = async (w, q) => { did.push('drive'); state.botPos = { x: q.x, z: q.z }; return true; };
      farmRoundPath = () => { did.push(farmImplState.round ? 'round' : 'through'); return (farmImplState.round ? did.filter(d => d === 'round').length > ${found} : true) ? [{ x: 0, z: 8, h: 0 }] : false; }; farmShuntPath = async () => false;
      farmFollow = async () => { did.push('follow'); state.botPos = { x: 0, z: 8 }; state.botRotY = 0; return true; };
      const ok = await farmAtCoupling(v, 'tedder'); return JSON.stringify([ok, did]); })()`).then(JSON.parse);
    const [ok, did] = await play(1); assert.equal(ok, true); assert.ok(!did.includes('through'), did.join()); assert.deepEqual(did.slice(-4), ['round', 'drive', 'round', 'follow']);
    const [last, all] = await play(99); assert.equal(last, true); assert.ok(all.indexOf('through') > all.lastIndexOf('round'), all.join());
  });
});
describe('a new farm', () => {
  it('the workshop in the machine shed is built from the shed\'s floor, the fence from beside its line', async () => {
    const ctx = make(), r = JSON.parse(await runInCtx(ctx, `(async () => {
      const F = state.farm = farmDefaultState(); F.site = { ...FARM_SITE_CANDIDATES[0], y: 0, survey: [] }; for (const k in FARM_BUILDINGS) F.buildings[k] = { stage: 'done', prog: 1 }; F.buildings.workshop = { stage: 'frame', prog: 0 };
      farmPartsHere = () => true; farmPause = async () => {}; farmRenderBuildings = farmBuildFence = () => {}; farmTimedWork = async () => {}; farmBuildingDone = () => {}; farmStrayVehicle = () => null; hasItem = () => 'x'; for (const k in FARM_SUPPLIES) F.stock[k] = 1e5;
      const stood = [], went = []; globalThis.FARM_SHED = { sweep: [[1, 1], [2, 2]] }; globalThis.farmShedOpen = () => true; globalThis.farmShedSpot = (x, z) => ({ x, z, face: 0 }); globalThis.farmShedStand = async q => { stood.push(q.x); return true; }; farmGo = async q => { went.push([q.x, q.z]); return true; }; globalThis.farmFaceTo = async () => {};
      await farmBuildStep('workshop'); const round = went.length; F.land.fenced = 0; await farmLandStep('fence');
      const off = went.map(([x, z]) => Math.min(...farmFenceRun().map(([ax, az, bx, bz]) => { const l = Math.hypot(bx - ax, bz - az), t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l / l)); return Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z); })));
      return JSON.stringify([stood.length, round, went.length, Math.min(...off), Math.max(...off)]); })()`));
    assert.ok(r[0] > 0 && r[1] === 0, 'inside, not round the outside: ' + r); assert.ok(r[2] > 20 && r[3] > 0.9 && r[4] < 1.5, 'beside the wire: ' + r);
  });
});
