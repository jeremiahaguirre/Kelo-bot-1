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

// (BUG-325: "Shutting the gate" stayed on the card all the way from the farm to the station)
describe('the card after a short act on the way', () => {
  for (const riding of [false, true]) it(`${riding ? 'driving' : 'on foot'}: the gate is on the card only while he is at it, then what it said before`, { timeout: 120000 }, async () => {
    const ctx = setup(0);
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const lane = farmLanePoints(), valley = { x: lane[0][0] - 4, z: lane[0][1] + 4 }, shed = farmBuildingRect('shed'), yard = { x: shed.x, z: shed.z + shed.hd + 4 }, g = farmGatePoint();
      const v = { id: 'tr1', name: 'Tractor', x: yard.x, z: yard.z, rotY: 0 }; state.vehicles.push(v);
      state.botPos = { x: yard.x + 1.6, z: yard.z }; state.targetPos = { ...state.botPos };
      Object.assign(state, { currentLocKey: 'station', customPlaceName: 'the station', moodEmoji: 'T', moodTitle: 'Off to the train', speechBubble: 'To the station.' });
      const seen = new Set(); let far = 0;
      const t = setInterval(() => { seen.add(state.moodTitle); if (/gate/.test(state.moodTitle)) far = Math.max(far, Math.hypot(state.botPos.x - g.x, state.botPos.z - g.z)); }, 5);
      const ok = ${riding} ? await farmDrive(v, valley) : await farmGo(valley, 120000);
      clearInterval(t);
      return JSON.stringify({ ok, seen: [...seen], far, after: [state.currentLocKey, state.customPlaceName, state.moodEmoji, state.moodTitle, state.speechBubble], reach: farmGateStop('out', true, true) && 14 * FARM_U });
    })()`));
    stop(ctx);
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.ok(r.seen.includes('Opening the gate') && r.seen.includes('Shutting the gate'), JSON.stringify(r.seen));
    assert.ok(r.far <= r.reach + 3, `the gate on the card ${r.far.toFixed(1)} from it`);
    assert.deepEqual(r.after, ['station', 'the station', 'T', 'Off to the train', 'To the station.']);
  });
  it('what came on the card in the meantime stays', () => {
    const ctx = setup(0);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      state.moodTitle = 'Off to the train'; const back = farmSay('Shutting the gate', 'G', 'To.'); state.moodTitle = 'A ring at the door'; back(); const a = state.moodTitle;
      state.moodTitle = 'Off to the train'; const outer = farmSay('Driving to the tank', 'D'), inner = farmSay('Fuelling', 'F'); inner(); const b = state.moodTitle; outer();
      return JSON.stringify([a, b, state.moodTitle]);
    })()`));
    stop(ctx);
    assert.deepEqual(r, ['A ring at the door', 'Driving to the tank', 'Off to the train']);
  });
  it('hitched, put back and fuelled: he does not drive off under it', async () => {
    const ctx = setup(0);
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const v = { id: 'tr1', name: 'Row-crop tractor', x: 0, z: 0, rotY: 0, fuel: 90 }, at = [], real = farmDrive; state.vehicles.push(v);
      farmAtCoupling = async () => { at.push(state.moodTitle); return true; }; farmClearOf = async () => {}; farmRenderImplements = () => {}; farmPause = async () => { at.push(state.moodTitle); };
      state.moodTitle = 'Getting feed for the cows';
      await farmHitch(v, 'disc'); at.push(state.moodTitle); await farmUnhitch(); at.push(state.moodTitle);
      knowHowRule = () => null; farmDrive = async () => { at.push(state.moodTitle); return true; };
      state.farm.buildings.fueltank = { stage: 'done' }; farmStock = () => 900; farmUse = (k, n) => n; let fuel = 10; fuelLeft = () => fuel; fuelReaches = () => true;
      await farmFuelUp(v); at.push(state.moodTitle);
      farmDrive = real;
      return JSON.stringify(at);
    })()`));
    stop(ctx);
    const own = 'Getting feed for the cows';
    assert.deepEqual([r[0], r[2], r[4], r[r.length - 1]], [own, own, own, own], JSON.stringify(r));
    assert.match(r[1], /^Hitching the /); assert.match(r[3], /^Putting the .* back$/);
    assert.match(r[5], /diesel tank$/); assert.match(r[6], /^Fuelling/);
  });
});

describe('Up to an implement from a spot beside it', () => {
  it('held a metre short of that spot (the hay shed is in the way) he backs on from where he stands: he never mowed, 2026-12-23', { timeout: 60000 }, async () => {
    const ctx = setup(0);
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      clearInterval(__timer);   // (held: nothing moves him on)
      const v = { id: 'tr1', name: 'Row-crop tractor', x: 0, z: 0, rotY: 0, fuel: 90 }, tries = []; state.vehicles.push(v); state.riding = v.id;
      farmBoard = async () => true; drvRiding = () => ({ turnR: 4, len: 4, half: 1 }); farmPathClear = () => true; vsPoseHits = undefined; farmShuntPath = async () => false; manWrap = a => Math.atan2(Math.sin(a), Math.cos(a));   // (nor a way to and fro, js/farmshunt.js)
      const short = farmCouplingPoint('mower');
      farmDrive = async (q, t, k, ms, near) => { const there = Math.hypot(t.x - short.x, t.z - short.z) < 0.1; state.botPos = { x: t.x + (there ? 3 : 1), z: t.z }; if (there) return true; const ok = await farmGo(t, 700, near); tries.push(ok); return ok; };
      let back = null; farmRoundPath = () => (tries.length ? [{ ...state.botPos }] : false); farmFollow = async (q, p, path) => { back = path; state.botPos = { x: p.x, z: p.z }; state.botRotY = farmImplFacing('mower'); return true; };
      const ok = await farmAtCoupling(v, 'mower');
      return JSON.stringify({ ok, tries, back: Boolean(back) });
    })()`));
    stop(ctx);
    assert.deepEqual(r, { ok: true, tries: [true], back: true });
  });
});

describe('Putting a farm machine away', () => {
  it('held by the implement he has just set down he tries for the bay again, and gives up after three times (BUG-439)', async () => {
    const ctx = setup(0);
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const v = { id: 'tr1', name: 'Row-crop tractor', kind: 'farmtractor', x: 0, z: 0, rotY: 0, fuel: 90 }, out = []; state.vehicles.push(v); let n = 0, held = 1;
      parkingSlotsFor = () => [[10, 20]]; farmUnboard = async () => { state.riding = null; }; farmDrive = async () => ++n > held;
      for (held of [0, 1, 9]) { n = 0; state.riding = v.id; out.push([await farmPark(v), n, state.riding]); }
      n = 0; held = 9; state.riding = v.id; farmDrive = async () => { n++; state.riding = null; return false; }; out.push([await farmPark(v), n]);   // (out of the seat: not in again)
      return JSON.stringify(out);
    })()`));
    stop(ctx);
    assert.deepEqual(r, [[true, 1, null], [true, 2, null], [false, 3, null], [false, 1]]);
  });
});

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

describe('ways on the farm go round what stands there', () => {
  const run = body => {
    const ctx = setup(0); stop(ctx);
    runInCtx(ctx, sceneSrc.slice(sceneSrc.indexOf('const obstacleProbeOut'), sceneSrc.indexOf('// Is (x, z) at least `pad` clear')).replace('const obstacleProbeOut', 'var obstacleProbeOut'));
    return JSON.parse(runInCtx(ctx, `(() => { globalThis.obstacleSignature = () => String(worldObstacles.length); const near = (P, a) => { let d = Infinity; [a, ...P].forEach((p, i, L) => { if (!i) return; const q = L[i - 1]; for (let k = 0; k <= 20; k++) for (const o of worldObstacles) d = Math.min(d, obstacleProbe(o, q.x + (p.x - q.x) * k / 20, q.z + (p.z - q.z) * k / 20).d); }); return d; };
      globalThis.segmentClear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3); for (let i = 1; i <= n; i++) for (const o of worldObstacles) if (obstacleProbe(o, ax + (bx - ax) * i / n, az + (bz - az) * i / n).d < 0.55) return false; return true; };
      const c = farmWorld(40, 25), box = (x, z, hw, hd) => ({ x: c.x + x, z: c.z + z, hw, hd, farm: true }); ${body} })()`));
  };
  it('a building box without a radius is solid over its whole ground', () => {
    const r = run(`worldObstacles = [box(0, 0, 8, 6)]; const a = { x: c.x - 11, z: c.z }, P = farmGridPath(a, { x: c.x + 11, z: c.z }); return JSON.stringify({ n: P.length, d: near(P, a) });`);
    assert.ok(r.n > 1 && r.d > 0.5, JSON.stringify(r));
  });
  it('a 2.4 m opening in a fence is a way through', () => {
    const r = run(`worldObstacles = [box(-11.92, 0, 10, 0.1), box(11.92, 0, 10, 0.1)]; const a = { x: c.x - 6, z: c.z + 5 }, P = farmGridPath(a, { x: c.x - 6, z: c.z - 5 }); return JSON.stringify({ d: near(P, a), wide: Math.max(...P.map(p => Math.abs(p.x - c.x))) });`);
    assert.ok(r.d > 0.5 && r.wide < 9, JSON.stringify(r));
  });
  it('standing at the edge of something solid (an old save) he finds his way out of it and on', () => {
    const r = run(`worldObstacles = [box(0, 0, 8, 6)]; const a = { x: c.x, z: c.z + 5.6 }, P = farmGridPath(a, { x: c.x, z: c.z - 9 }), end = P[P.length - 1]; return JSON.stringify({ n: P.length, first: P[0].z - c.z, dz: end.z - c.z });`);
    assert.ok(r.n > 2 && r.first > 5.5, JSON.stringify(r)); assert.equal(Math.round(r.dz), -9);
  });
  it('close in the corner of a run he goes to its gate, not through the wire beside him', () => {
    const r = run(`const w = (x, z, hw, hd) => { const L = []; for (let i = -hw; i <= hw + 0.01; i += 0.25) for (let k = -hd; k <= hd + 0.01; k += 0.25) L.push({ x: c.x + x + i, z: c.z + z + k, r: -0.1, drawn: true }); return L; };
      worldObstacles = [...w(0, -6, 0, 6), ...w(12, -6, 0, 6), ...w(6, -12, 6, 0), ...w(1.8, 0, 1.8, 0), ...w(9.5, 0, 2.5, 0)]; const out = []; for (const [x, z] of [[0.35, -0.35], [0.33, -0.6], [0.5, -0.33], [11.6, -11.6]]) { const a = { x: c.x + x, z: c.z + z }, P = [a, ...farmGridPath(a, { x: c.x - 10, z: c.z + 9 })]; let at = null; P.forEach((p, i) => { if (i && at === null && P[i - 1].z < c.z && p.z >= c.z) { const k = (c.z - P[i - 1].z) / (p.z - P[i - 1].z); at = P[i - 1].x + (p.x - P[i - 1].x) * k - c.x; } }); out.push(at); } return JSON.stringify(out);`);
    for (const x of r) assert.ok(x > 3.6 && x < 7, `out at ${JSON.stringify(r)}, the gate is from 3.6 to 7`);
  });
  it('in the metre between a wall and a fence, shut at one end, he finds the way out at the other', () => {
    // (the lane on a column of the grid's squares, as the farm's own between barn and pen is)
    const r = run(`const G = farmPathBlocked(), x0 = G.x0 + (Math.floor((c.x - G.x0) / G.cell) + 0.5) * G.cell - c.x; worldObstacles = [box(x0 - 4.8, 0, 4, 10), box(x0 + 0.9, 0, 0.1, 10), box(x0 + 0.1, 10, 0.9, 0.1)];
      const a = { x: c.x + x0, z: c.z + 6 }, P = farmGridPath(a, { x: c.x + x0 - 13, z: c.z }), end = P[P.length - 1]; return JSON.stringify({ n: P.length, far: Math.min(...P.map(p => p.z - c.z)), d: near(P, a) });`);
    assert.ok(r.n > 2 && r.far < -9 && r.d > 0.3, JSON.stringify(r));
  });
});
