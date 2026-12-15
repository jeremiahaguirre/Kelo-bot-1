'use strict';

// The farm gates: shut by default, opened and shut by hand. Kelo on foot and driving, and the livestock hauler,
// on both sites; nothing goes through while it is shut, and it is shut again after every trip.
// A small walker stands in for js/scene.js's: it follows findPath (the farm's) toward state.targetPos.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const sceneSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');

function setup(site, opts = {}) {
  const THREE = require('three');
  const files = ['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js'];
  if (opts.haul) files.push('js/farmlife.js', 'js/farm2models.js', 'js/farm2.js', 'js/farm2year.js', 'js/farm2view.js', 'js/farmhaul.js');
  const ctx = createGameContext(files, { THREE, findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false,
    vehicleTypeFor: () => ({ speed: 2, mode: 'ground', kind: 'tractor' }), boardingSpot: v => ({ x: v.x + 1.6, z: v.z }) });
  runInCtx(ctx, sceneSrc.slice(sceneSrc.indexOf('var keloFrameWaiters'), sceneSrc.indexOf('function runKeloFrameHooks')));
  runInCtx(ctx, `
    globalThis.getAnalyticalGroundHeight = () => 0; globalThis.renderAllUI = () => {}; globalThis.savePersistentBrainState = () => {};
    globalThis.farmDayNow = () => 180; globalThis.worldNow = () => ({ year: 1, day: 180, season: 'Summer', hour: 12, isNight: false });
    globalThis.farmDayInfo = d => ({ day: d, doy: 180, season: 'Summer', frozen: false, heat: 0.8, rainH: 0 });
    window.farmFastFactor = 20;
    state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; state.farm.startedAt = 1; state.farm.surveyed = true;
    Object.keys(state.farm.land).forEach(k => state.farm.land[k] = 1);
    farmMakeFields();
    state.vehicles = [];
    // the walker: on along the farm's path toward the target, 1.2 units a step (2.4 riding); every step logged
    const S = farmSite(), inSite = p => p.x > S.minX && p.x < S.maxX && p.z > S.minZ && p.z < S.maxZ, g = farmGatePoint();
    globalThis.__walk = { path: [], key: '', crossings: [], shutCross: 0, steps: 0 };
    globalThis.__step = () => {
      const W = __walk, p = state.botPos, t = state.targetPos;
      const key = t.x.toFixed(2) + ',' + t.z.toFixed(2) + ',' + farmGateOpen();
      if (key !== W.key || !W.path.length) { W.path = findPath({ x: p.x, z: p.z }, { x: t.x, z: t.z }); W.key = key; }
      let left = state.riding ? 2.4 : 1.2;
      while (left > 0 && W.path.length) {
        const wp = W.path[0], d = Math.hypot(wp.x - p.x, wp.z - p.z);
        const was = inSite(p);
        if (d <= left) { p.x = wp.x; p.z = wp.z; W.path.shift(); left -= d; } else { p.x += (wp.x - p.x) / d * left; p.z += (wp.z - p.z) / d * left; left = 0; }
        if (inSite(p) !== was) { W.crossings.push({ k: farmGateRt.k, riding: Boolean(state.riding), nearGate: Math.hypot(p.x - g.x, p.z - g.z) < 6 }); if (farmGateRt.k < 0.999) W.shutCross++; }
      }
      W.steps++;
    };
    globalThis.__timer = setInterval(__step, 15);
  `);
  return ctx;
}
const stop = ctx => runInCtx(ctx, 'clearInterval(__timer)');

for (const site of [0, 1]) {
  const name = site ? 'west' : 'east';
  describe(`farm gate (${name} site)`, () => {
    it('is shut by default (and after loading an old save)', () => {
      const ctx = setup(site);
      const r = JSON.parse(runInCtx(ctx, `JSON.stringify({ k: farmGateRt.k, open: farmGateOpen(), saved: 'gateOpen' in state.farm.land || 'gate' in state.farm })`));
      stop(ctx);
      assert.deepEqual(r, { k: 0, open: false, saved: false });
    });
    it('while shut nothing finds a way through: the path grid is closed at it, and a path from the valley stops short of it', () => {
      const ctx = setup(site);
      const r = JSON.parse(runInCtx(ctx, `(() => {
        const S = farmSite(), inSite = p => p.x > S.minX && p.x < S.maxX && p.z > S.minZ && p.z < S.maxZ, lane = farmLanePoints();
        const valley = { x: lane[0][0] - 3, z: lane[0][1] + 3 }, shed = farmBuildingRect('shed'), yard = { x: shed.x, z: shed.z + shed.hd + 4 };
        const sample = P => { let inside = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z); for (let s = 0; s <= L; s += 0.5) if (inSite({ x: a.x + (b.x - a.x) * s / (L || 1), z: a.z + (b.z - a.z) * s / (L || 1) })) inside++; } return inside; };
        const inP = findPath(valley, yard), outP = findPath(yard, valley);
        const G = farmPathBlocked(), g = farmGatePoint(-1.2), c = Math.floor((g.x - G.x0) / G.cell), rr = Math.floor((g.z - G.z0) / G.cell);
        return JSON.stringify({ inside: sample([valley, ...inP]), outsideOfOut: sample([yard, ...outP]) === [yard, ...outP].length ? 0 : 1, outLen: outP.length, gateCellBlocked: G.blocked[rr * G.cols + c] });
      })()`));
      stop(ctx);
      assert.equal(r.inside, 0, 'the way in stops outside');
      assert.equal(r.gateCellBlocked, 1, 'the gateway cell outside is closed in the path grid');
    });
    it('on foot: he opens it, walks through, shuts it behind him (in and out)', { timeout: 120000 }, async () => {
      const ctx = setup(site);
      const r = JSON.parse(await runInCtx(ctx, `(async () => {
        const lane = farmLanePoints(), valley = { x: lane[0][0] - 3, z: lane[0][1] + 3 }, shed = farmBuildingRect('shed'), yard = { x: shed.x, z: shed.z + shed.hd + 4 };
        state.botPos = { ...valley }; state.targetPos = { ...valley };
        const a = await farmGo(yard, 120000), kIn = farmGateRt.k;
        const b = await farmGo(valley, 120000), kOut = farmGateRt.k;
        return JSON.stringify({ a, b, kIn, kOut, crossings: __walk.crossings.length, shutCross: __walk.shutCross, opened: farmGateRt.log.filter(e => e.ev === 'open').length, shut: farmGateRt.log.filter(e => e.ev === 'shut').length });
      })()`));
      stop(ctx);
      assert.equal(r.a && r.b, true, JSON.stringify(r));
      assert.equal(r.shutCross, 0, 'never through it while it was not fully open');
      assert.ok(r.crossings >= 2);
      assert.equal(r.kIn, 0, 'shut after the way in'); assert.equal(r.kOut, 0, 'shut after the way out');
      assert.equal(r.opened, 2); assert.equal(r.shut, 2);
    });
    it('driving: stops short, gets out, opens, drives through, gets out, shuts it, drives on (out and back)', { timeout: 120000 }, async () => {
      const ctx = setup(site);
      const r = JSON.parse(await runInCtx(ctx, `(async () => {
        const lane = farmLanePoints(), valley = { x: lane[0][0] - 4, z: lane[0][1] + 4 }, shed = farmBuildingRect('shed'), yard = { x: shed.x, z: shed.z + shed.hd + 4 };
        const v = { id: 'tr1', name: 'Tractor', x: yard.x, z: yard.z, rotY: 0 }; state.vehicles.push(v);
        state.botPos = { x: yard.x + 1.6, z: yard.z }; state.targetPos = { ...state.botPos };
        const unboards = []; const ub = farmUnboard; farmUnboard = x => { unboards.push(Boolean(farmGateRt.busy)); return ub(x); };
        const a = await farmDrive(v, valley), kOut = farmGateRt.k, atV = Math.hypot(v.x - valley.x, v.z - valley.z);
        const b = await farmDrive(v, yard), kIn = farmGateRt.k;
        return JSON.stringify({ a, b, kOut, kIn, atV, ridingCross: __walk.crossings.filter(c => c.riding).length, shutCross: __walk.shutCross, gateUnboards: unboards.filter(Boolean).length, opened: farmGateRt.log.filter(e => e.ev === 'open').length });
      })()`));
      stop(ctx);
      assert.equal(r.a && r.b, true, JSON.stringify(r));
      assert.equal(r.shutCross, 0, 'the machine never went through while it was not fully open');
      assert.ok(r.ridingCross >= 2, 'it drove through, both ways');
      assert.equal(r.kOut, 0); assert.equal(r.kIn, 0);
      assert.equal(r.gateUnboards, 4, 'out of the cab to open and to shut, each way');
      assert.equal(r.opened, 2);
    });
  });
}

for (const site of [0, 1]) {
  describe(`farm gate and the livestock hauler (${site ? 'west' : 'east'} site)`, () => {
    it('the rig stops short of the shut gate; Kelo opens it, it goes through, he shuts it behind it, in and out', { timeout: 240000 }, async () => {
      const ctx = setup(site, { haul: true });
      const r = JSON.parse(await runInCtx(ctx, `(async () => {
        state.farm.mixed = farm2Default(); state.farm.mixed.startedAt = 1;
        farmGroup = new THREE.Group();
        globalThis.camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 9000);
        camera.position.set(190, 3000, -20); camera.lookAt(190, 0, 3000); camera.updateMatrixWorld();   // looking away: nothing in view
        FARM_HAUL_WAIT.in = 300; FARM_HAUL_WAIT.leave = 300; FARM_HAUL_WAIT.giveUp = 2000;
        const pen = farm2PenSpot(); state.botPos = { x: pen.x, z: pen.z }; state.targetPos = { ...state.botPos };
        // every placing of the rig: where along which path, and how far open the gate was
        const rigL = FARM_HAUL_DIM.rigL * FARM_U, bad = [], stops = []; let placed = 0;
        const orig = farmHaulPlace, gs = new Map();
        farmHaulPlace = (P, s, rev) => {
          if (!rev) {
            if (!gs.has(P)) gs.set(P, farmHaulGateS(P));
            const sG = gs.get(P);
            if (sG != null) {
              placed++;
              // (the truck's nose past the stop line, and its rear not yet through: it is in the gateway)
              if (s > sG - 3 * FARM_U + 0.01 && s - rigL < sG + 1 && farmGateRt.k < 0.999) bad.push({ s: Math.round(s), sG: Math.round(sG), k: farmGateRt.k });
              if (Math.abs(s - (sG - 3 * FARM_U)) < 0.02 && !farmGateOpen()) stops.push(Math.round(s));
            }
          }
          return orig(P, s, rev);
        };
        const got = await farmHaulVisit({ unload: [] }), kAfter = farmGateRt.k;
        const t0 = Date.now(); while (farmHaulBusy && Date.now() - t0 < 60000) await new Promise(r => setTimeout(r, 100));
        return JSON.stringify({ got: Boolean(got), kAfter, k: farmGateRt.k, placed, bad: bad.slice(0, 5), nBad: bad.length, waitedShort: stops.length > 0,
          opened: farmGateRt.log.filter(e => e.ev === 'open').length, shut: farmGateRt.log.filter(e => e.ev === 'shut').length, keloShutCross: __walk.shutCross });
      })()`));
      stop(ctx);
      assert.equal(r.got, true, JSON.stringify(r));
      assert.ok(r.placed > 4, 'the rig went through the gate');
      assert.equal(r.nBad, 0, 'the rig was never in the gateway while the gate was not fully open: ' + JSON.stringify(r.bad));
      assert.equal(r.kAfter, 0, 'shut behind it when it had gone'); assert.equal(r.k, 0);
      assert.equal(r.opened, 2, 'opened for it coming in and going out'); assert.equal(r.shut, 2);
      assert.equal(r.keloShutCross, 0);
    });
  });
}

describe('the gate is built from the fence sizes (both sites)', () => {
  for (const site of [0, 1]) {
    it(`site ${site}: its top bar is level with the top wire, its posts at the gate width, and he opens it at the latch post`, () => {
      const ctx = setup(site);
      const r = JSON.parse(runInCtx(ctx, `(() => {
        farmGroup = new THREE.Group(); farmBuildFence();
        let gate = null; farmFenceGroup.traverse(o => { if (o.userData && o.userData.leaf) gate = o; });
        const leaf = gate.userData.leaf, posts = {};
        gate.children.forEach(o => { if (o.userData.gatePost) posts[o.userData.gatePost] = o; });
        const bars = leaf.children.filter(o => Math.abs(o.rotation.x - Math.PI / 2) < 1e-6).map(o => o.position.y);
        gate.updateMatrixWorld(true);
        const lp = new THREE.Vector3(), hp = new THREE.Vector3(), lf = new THREE.Vector3();
        posts.latch.getWorldPosition(lp); posts.hinge.getWorldPosition(hp); leaf.getWorldPosition(lf);
        const latch = farmGateLatch('in'), latchOut = farmGateLatch('out');
        return JSON.stringify({ top: Math.max(...bars), wireTop: Math.max(...FARM_FENCE_WIRE_H), postTop: posts.latch.position.y + FARM_GATE_POST_LEN / 2,
          postGap: hp.distanceTo(lp), leafAtHinge: Math.hypot(lf.x - hp.x, lf.z - hp.z),
          toLatch: Math.hypot(latch.x - lp.x, latch.z - lp.z), toHinge: Math.hypot(latch.x - hp.x, latch.z - hp.z),
          outToLatch: Math.hypot(latchOut.x - lp.x, latchOut.z - lp.z) });
      })()`));
      stop(ctx);
      assert.ok(Math.abs(r.top - r.wireTop) < 1e-9, `top bar ${r.top} vs top wire ${r.wireTop}`);
      assert.ok(r.postTop > r.top, 'the posts stand above the gate');
      assert.ok(Math.abs(r.postGap - 2 * runInCtx(ctx, 'FARM_GATE_HALF_W')) < 1e-6);
      assert.ok(r.leafAtHinge < 1e-6, 'the leaf turns on the hinge post');
      assert.ok(r.toLatch < 3 && r.toLatch < r.toHinge, `the latch spot is by the latch post (${r.toLatch.toFixed(2)} u; hinge ${r.toHinge.toFixed(2)} u)`);
      assert.ok(r.outToLatch < 3, `outside too (${r.outToLatch.toFixed(2)} u)`);
    });
  }
});
