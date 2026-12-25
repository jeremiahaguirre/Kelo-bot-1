'use strict';

// The farm animals (audit FARM-1..16): grazing only when out, real starvation, deaths told, departures kept until
// they go, the routes clear of buildings and fences, old saves filled in.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function setup(extra = []) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farm.js', 'js/farmlife.js', 'js/farm2.js', 'js/farm2year.js', ...extra]);
  runInCtx(ctx, `
    var _testDay = 180, _testFrozen = false, _diary = [];
    function farmDayNow() { return _testDay; }
    function farmDayInfo(d) { return { day: d, doy: ((Math.floor(d) % 365) + 365) % 365, season: 'Summer', frozen: _testFrozen, heat: 0.8, rainH: 0 }; }
    function worldNow() { return { year: 1, day: _testDay, season: 'Summer', hour: 12, isNight: false }; }
    function farmRefreshFieldLook() {}
    function farm2Refresh3D() {}
    function savePersistentBrainState() {}
    function renderAllUI() {}
    farmDiary = function (title) { _diary.push(title); };
    state.farm = farmDefaultState(); state.farm.mixed = farm2Default(); state.farm.mixed.startedAt = 1;
    state.farm.buildings.stalls = { stage: 'done' };
  `);
  return ctx;
}
const run = (ctx, code) => runInCtx(ctx, code);

describe('farm animals: books', () => {
  it('the herd eats the pasture only while it is out on it (FARM-2)', () => {
    const ctx = setup();
    run(ctx, `
      const X = farm2State();
      X.pasture.fenced = 1; X.pasture.kg = 150;
      X.herd = [farm2NewAnimal('dairy'), farm2NewAnimal('beef')];
      X.bunk = 500; X.herdOut = false;
    `);
    const before = run(ctx, 'farm2State().pasture.kg');
    run(ctx, 'farm2Day(180)');
    const penned = run(ctx, 'farm2State().pasture.kg');
    assert.ok(penned > before, `penned: the grass grows back (${before} -> ${penned})`);
    run(ctx, 'farm2State().herdOut = true; farm2Day(181)');
    const out = run(ctx, 'farm2State().pasture.kg');
    assert.ok(out < penned + 25, 'out: they eat it');
  });

  it('turn-out and bring-in have a margin each way (FARM-2)', () => {
    const ctx = setup();
    run(ctx, `const X = farm2State(); X.pasture.fenced = 1; X.herd = [farm2NewAnimal('dairy')]; X.bunk = 500; X.feeder = 99; X.lastCheck = 180;`);
    const ha = run(ctx, 'farm2PastureHa()');
    const has = () => run(ctx, `farm2Chores().some(c => c.key === 'moveherd')`);
    run(ctx, `farm2State().herdOut = false; farm2State().pasture.kg = ${400 * ha}`);
    assert.equal(has(), false, 'penned with 400 kg/ha: stays in');
    run(ctx, `farm2State().pasture.kg = ${700 * ha}`);
    assert.equal(has(), true, 'penned with 700 kg/ha: out');
    run(ctx, `farm2State().herdOut = true; farm2State().pasture.kg = ${400 * ha}`);
    assert.equal(has(), false, 'out with 400 kg/ha: stays out');
    run(ctx, `farm2State().pasture.kg = ${150 * ha}`);
    assert.equal(has(), true, 'out with 150 kg/ha: in');
  });

  it('starving cattle lose weight, health stops at 0, and they die; the death is told and they stay as a departure (FARM-5, FARM-6)', () => {
    const ctx = setup();
    run(ctx, `const X = farm2State(); X.herd = [farm2NewAnimal('beef')]; X.bunk = 0; X.herdOut = false; X.lastDay = 100; _testDay = 100;`);
    const kg0 = run(ctx, 'farm2State().herd[0].kg');
    run(ctx, '_testDay = 115; farm2Simulate()');
    const a = run(ctx, 'JSON.stringify(farm2State().herd[0])');
    const cow = JSON.parse(a);
    assert.ok(cow.kg < kg0 - 10, `lost weight: ${kg0} -> ${cow.kg}`);
    assert.ok(cow.health >= 0, 'health never below 0');
    run(ctx, '_testDay = 200; farm2Simulate()');
    assert.equal(run(ctx, 'farm2State().herd.length'), 0, 'starved to death');
    assert.equal(run(ctx, 'farm2State().departures[0].why'), 'dead');
    assert.match(run(ctx, 'farm2State().deaths[0].what'), /starved|untreated/, 'starved, or sick from hunger and left untreated');
    assert.ok(run(ctx, 'farmState().log.some(l => /Died:/.test(l.text || l))'), 'in the farm log');
  });

  it('hens stop laying within three days without feed and start dying after four (FARM-5)', () => {
    const ctx = setup();
    run(ctx, `const X = farm2State(); X.flock.n = 30; X.flock.since = 0; X.feeder = 0; X.flock.nestEggs = 0;`);
    const lay = [];
    for (let d = 1; d <= 3; d++) { run(ctx, `farm2Day(${180 + d})`); lay.push(run(ctx, 'farm2State().flock.layToday')); }
    assert.equal(lay[2], 0, `no eggs by day 3: ${lay}`);
    for (let d = 4; d <= 12; d++) run(ctx, `farm2Day(${180 + d})`);
    const n = run(ctx, 'farm2State().flock.n'), dead = run(ctx, 'farm2State().flock.dead');
    assert.ok(n < 30 && dead === 30 - n, `${30 - n} died, ${dead} lying dead`);
    assert.ok(run(ctx, `farm2Chores().some(c => c.key === 'deadhens')`), 'he has to pick them up');
  });

  it('sold animals leave the books but stay on the farm as departures until the hauler (FARM-4)', () => {
    const ctx = setup();
    run(ctx, `const X = farm2State(); const a = farm2NewAnimal('dairy'); X.herd = [a]; farm2Remove([a.id], 'sold', 'a neighbour');`);
    assert.equal(run(ctx, 'farm2State().herd.length'), 0);
    assert.equal(run(ctx, 'farm2State().departures.length'), 1);
    assert.equal(run(ctx, 'farm2State().departures[0].why'), 'sold');
  });

  it('bought animals wait for the hauler instead of appearing in the pen (FARM-3)', () => {
    const ctx = setup();
    run(ctx, `farm2AnimalsArrive('dairy', 3); farm2AnimalsArrive('hen', 30);`);
    assert.equal(run(ctx, 'farm2State().herd.length'), 0);
    assert.equal(run(ctx, 'farm2State().flock.n'), 0);
    assert.equal(run(ctx, 'farm2State().incoming.length'), 2);
    assert.equal(run(ctx, 'farm2State().bunk'), 0, 'nothing filled remotely');
  });

  it('an old save without the new fields loads and is filled in', () => {
    const ctx = setup();
    run(ctx, `state.farm.mixed = { v: 2, startedAt: 1, herd: [{ id: 'a1', kind: 'dairy', name: 'Daisy', kg: 450, health: 90, born: 0 }], flock: { n: 10, nestEggs: 3 }, pasture: { kg: 100, fenced: 1 } };`);
    const X = JSON.parse(run(ctx, 'JSON.stringify(farm2State())'));
    assert.deepEqual(X.incoming, []);
    assert.deepEqual(X.departures, []);
    assert.equal(X.flock.dead, 0);
    assert.equal(X.flock.n, 10);
    assert.equal(X.herd[0].name, 'Daisy');
    // and the default objects are not rebuilt on every call (FARM-12)
    assert.equal(run(ctx, 'farm2State() === farm2State() ? farm2State().orchard === farm2State().orchard : false'), true);
  });
});

describe('farm animals: the routes clear of buildings and fences (FARM-1)', () => {
  it('every spoke (pen, barn, milk house, pasture lane, coop) misses every farm building and the hen run', () => {
    const ctx = setup(['js/farmmodels.js', 'js/farm2models.js', 'js/farm2view.js']);
    const res = JSON.parse(run(ctx, `(() => {
      const rects = ['milkhouse', 'bins', 'barn', 'coop', 'hayshed', 'well', 'packshed', 'dryer', 'fueltank', 'farmhouse', 'shed'].map(k => { const B = FARM_BUILDINGS[k]; return { k, x0: B.at[0] - B.w / 2, x1: B.at[0] + B.w / 2, d0: B.at[1] - B.d / 2, d1: B.at[1] + B.d / 2, inside: k }; });
      const R = FARM2_LAYOUT.run; rects.push({ k: 'hen run', x0: R.x0, x1: R.x1, d0: R.d0, d1: R.d1 });
      const hits = [];
      Object.entries(FARM2_SPOKES).forEach(([key, pts]) => {
        for (let i = 1; i < pts.length; i++) {
          const [ax, ad] = pts[i - 1], [bx, bd] = pts[i];
          for (let t = 0; t <= 1; t += 0.01) {
            const x = ax + (bx - ax) * t, d = ad + (bd - ad) * t;
            rects.forEach(r => {
              // (a spoke may end inside the building it leads into: the barn, the milk house, the coop; the run is where the coop spoke starts)
              if ((key === 'barn' && r.k === 'barn') || (key === 'milk' && r.k === 'milkhouse') || (key === 'coop' && (r.k === 'coop' || r.k === 'hen run'))) return;
              if (x > r.x0 + 0.3 && x < r.x1 - 0.3 && d > r.d0 + 0.3 && d < r.d1 - 0.3) hits.push(key + ' through ' + r.k + ' at ' + x.toFixed(1) + ',' + d.toFixed(1));
            });
          }
        }
      });
      return JSON.stringify(hits.filter((h, i, a) => a.indexOf(h) === i).slice(0, 10));
    })()`));
    assert.deepEqual(res, []);
  });
});

describe('farm animals: he stands clear of the herd on its way', () => {
  it('beside both gates, 3 m or more off the cows\' line, in no building and outside pen, pasture and run', () => {
    const ctx = setup(['js/farmmodels.js', 'js/farm2models.js', 'js/farm2view.js']);
    const r = JSON.parse(run(ctx, `(() => { const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dy * k); };
      const way = FARM2_SPOKES.pasture, boxes = Object.entries(FARM_BUILDINGS).filter(([k, B]) => B.at).map(([k, B]) => [k, B.at[0] - B.w / 2, B.at[0] + B.w / 2, B.at[1] - B.d / 2, B.at[1] + B.d / 2]).concat(['pen', 'run', 'pasture'].map(k => [k, FARM2_LAYOUT[k].x0, FARM2_LAYOUT[k].x1, FARM2_LAYOUT[k].d0, FARM2_LAYOUT[k].d1]));
      return JSON.stringify(Object.entries(FARM2_HERD_SIDE).map(([k, p]) => ({ k, off: Math.min(...way.slice(1).map((b, i) => seg(p, way[i], b))), inside: boxes.filter(b => p[0] > b[1] - 0.6 && p[0] < b[2] + 0.6 && p[1] > b[3] - 0.6 && p[1] < b[4] + 0.6).map(b => b[0]) }))); })()`));
    assert.equal(r.length, 2); r.forEach(q => { assert.ok(q.off >= 3, `${q.k}: ${q.off} m`); assert.deepEqual(q.inside, [], q.k); });
  });
});

describe('farm animals: delivery is idempotent (review HIGH 2)', () => {
  it('each animal comes off the incoming list as it is delivered; a reload part way delivers only the rest', () => {
    const ctx = setup(['js/farmmodels.js', 'js/farm2models.js', 'js/farm2view.js', 'js/farmhaul.js']);
    run(ctx, `farm2AnimalsArrive('dairy', 3); farm2AnimalsArrive('beef', 3);`);
    // two cows delivered, then a save and a reload in the middle of the visit
    run(ctx, `farm2TakeIncoming('dairy', 1); farm2TakeIncoming('dairy', 1);`);
    const saved = run(ctx, 'JSON.stringify(state.farm.mixed.incoming)');
    run(ctx, `state.farm.mixed.incoming = JSON.parse(${JSON.stringify(saved)});`);
    assert.deepEqual(JSON.parse(run(ctx, 'JSON.stringify(farm2Incoming().map(q => [q.kind, q.qty]))')), [['dairy', 1], ['beef', 3]]);
    let taken = 0;
    while (run(ctx, `farm2TakeIncoming('dairy', 1)`)) taken++;
    while (run(ctx, `farm2TakeIncoming('beef', 1)`)) taken++;
    assert.equal(taken, 4, 'only the 4 not yet delivered');
    assert.equal(run(ctx, 'farm2Incoming().length'), 0);
    assert.equal(run(ctx, `farm2TakeIncoming('beef', 1)`), false, 'nothing more');
  });
});

// The re-review (hidden tab, what counts as unseen, the pen fence): with the real three.js and the game's own
// keloNextFrame / keloTween taken from js/scene.js
describe('farm hauler: hidden tab, unseen, pen fence (re-review)', () => {
  const fs = require('node:fs'), path = require('node:path');
  const scene = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
  const frameCode = scene.slice(scene.indexOf('var keloFrameWaiters'), scene.indexOf('function runKeloFrameHooks'));
  function setup3() {
    const THREE = require('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farmlife.js', 'js/farm2models.js', 'js/farm2.js', 'js/farm2year.js', 'js/farm2view.js', 'js/farmhaul.js'], { THREE });
    runInCtx(ctx, frameCode);
    runInCtx(ctx, `
      var _testDay = 180;
      function farmDayNow() { return _testDay; }
      function farmDayInfo(d) { return { day: d, doy: 180, season: 'Summer', frozen: false, heat: 0.8, rainH: 0 }; }
      function worldNow() { return { year: 1, day: 180, season: 'Summer', hour: 12, isNight: false }; }
      function getAnalyticalGroundHeight() { return 0; }
      function savePersistentBrainState() {}
      function renderAllUI() {}
      window.farmFastFactor = 40;
      state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0] };
      state.farm.mixed = farm2Default(); state.farm.mixed.startedAt = 1;
      state.farm.buildings.stalls = { stage: 'done' };
      farmGroup = new THREE.Group();
      var camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 6000);
    `);
    return ctx;
  }
  it('with no frames drawn (a hidden tab), a leg of the drive and the gate still finish (item 1)', { timeout: 60000 }, async () => {
    const ctx = setup3();
    // (nothing ever calls the frame hooks here: only keloNextFrame's 250 ms timer moves it)
    const r = await runInCtx(ctx, `(async () => {
      farmHaulEnsure3D();
      const P = [farmWorld(0, 10), farmWorld(30, 10)], t0 = Date.now();
      const ok = await farmHaulDrive(P, false, 4.2);
      const g = await farmHaulGate(true);
      return { ok, g, gate: farmHaulV.trailer.userData.gate.rotation.y, ms: Date.now() - t0, atEnd: Math.abs(farmHaulV.truck.position.x - P[1].x) < 0.01 };
    })()`);
    assert.equal(r.ok, true); assert.equal(r.g, true); assert.equal(r.atEnd, true);
    assert.ok(Math.abs(r.gate + Math.PI * 0.95) < 1e-6, `gate open: ${r.gate}`);
    assert.ok(r.ms < 8000, `finished in ${r.ms} ms without frames`);
  });
  it('unseen follows the farm draw rule and the camera view, and tests the whole rig (item 2)', () => {
    const ctx = setup3();
    const res = JSON.parse(runInCtx(ctx, `(() => {
      const S = farmSite(), out = {};
      const far = { x: S.maxX - 5, z: S.minZ + 5 };
      // camera 300 units west of the site, looking at its far corner: drawn (within 420 of the padded box)
      camera.position.set(S.minX - 300, 80, S.maxZ + 40); camera.lookAt(far.x, 0, far.z); camera.updateMatrixWorld();
      out.dist = Math.round(Math.hypot(camera.position.x - far.x, camera.position.z - far.z));
      out.drawn = farmHaulDrawnNow();
      out.farCornerUnseen = farmHaulUnseen(far);
      // looking the other way: unseen
      camera.lookAt(S.minX - 900, 0, S.maxZ + 40); camera.updateMatrixWorld();
      out.lookingAwayUnseen = farmHaulUnseen(far);
      // 600 units out past the padded box: nothing of the farm is drawn
      camera.position.set(S.minX - 700, 80, S.maxZ); camera.lookAt(far.x, 0, far.z); camera.updateMatrixWorld();
      out.beyondDrawUnseen = farmHaulUnseen(far);
      // a rig whose front is just out of frame but whose trailer is in it counts as seen
      camera.position.set(S.minX - 100, 60, S.maxZ + 40); camera.lookAt(S.minX + 40, 0, S.maxZ - 40); camera.updateMatrixWorld();
      const offA = { x: S.minX - 100, z: S.maxZ + 400 };
      const inB = { x: S.minX + 40, z: S.maxZ - 40 };
      out.onePointOff = farmHaulBoxUnseen([offA]);
      out.rigSpanning = farmHaulBoxUnseen([offA, inB]);
      return JSON.stringify(out);
    })()`));
    assert.ok(res.dist > 450, `the far corner is ${res.dist} units away`);
    assert.equal(res.drawn, true);
    assert.equal(res.farCornerUnseen, false, 'drawn and in view: seen, though more than 450 away');
    assert.equal(res.lookingAwayUnseen, true);
    assert.equal(res.beyondDrawUnseen, true);
    assert.equal(res.onePointOff, true);
    assert.equal(res.rigSpanning, false, 'part of the rig in view: seen');
  });
  it('the pen fence keeps its wire except at the 2.4 m gate openings (item 4)', () => {
    const ctx = setup3();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      farm2Ensure3D(); farm2BuildFences();
      const U = FARM_U, R = FARM2_LAYOUT.pen, zS = farmWorld(0, R.d0).z;
      let south = 0;
      farm2V.fences.traverse(o => {
        if (!o.isInstancedMesh || o.count < 1 || o.geometry.type !== 'BoxGeometry') return;   // (the wire; the posts are cylinders)
        const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.decompose(p, q, s); if (Math.abs(p.z - zS) < 0.05 && s.x > 0.5) south += s.x; }
      });
      return JSON.stringify({ southWireM: south / U / 3 });   // (three strands)
    })()`));
    // 12 m of south side, less two 2.4 m openings = 7.2 m of wire
    assert.ok(Math.abs(r.southWireM - 7.2) < 0.05, `south side wire: ${r.southWireM.toFixed(2)} m`);
  });
});

// The second re-review: the rig is drawn wherever it is (A), a hidden rig stays hidden when the farm comes near (B),
// a once-a-second hidden-tab timer doesn't halve its speed (C), cattle walk onto the trailer without frames (D)
describe('farm hauler: rig visibility and walking without frames (re-review 2)', () => {
  const fs = require('node:fs'), path = require('node:path');
  const scene = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
  const frameCode = scene.slice(scene.indexOf('var keloFrameWaiters'), scene.indexOf('function runKeloFrameHooks'));
  function setup4(site = 0) {
    const THREE = require('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farmlife.js', 'js/farm2models.js', 'js/farm2.js', 'js/farm2year.js', 'js/farm2view.js', 'js/farmhaul.js'], { THREE });
    runInCtx(ctx, frameCode);
    runInCtx(ctx, `
      function farmDayNow() { return 180; }
      function farmDayInfo(d) { return { day: d, doy: 180, season: 'Summer', frozen: false, heat: 0.8, rainH: 0 }; }
      function worldNow() { return { year: 1, day: 180, season: 'Summer', hour: 12, isNight: false }; }
      function getAnalyticalGroundHeight() { return 0; }
      function savePersistentBrainState() {}
      function renderAllUI() {}
      window.farmFastFactor = 4;
      state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] };
      state.farm.mixed = farm2Default(); state.farm.mixed.startedAt = 1;
      farmGroup = new THREE.Group();
      var camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 6000);
    `);
    return ctx;
  }
  it('A: the rig is in view on the lane outside the farm draw range, so it is not "unseen"', () => {
    const ctx = setup4(1);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const legs = farmHaulLegs(), P0 = legs.into[0];
      camera.position.set(20, 40, 20); camera.lookAt(182, 0, -170); camera.updateMatrixWorld();
      return JSON.stringify({ P0: [Math.round(P0.x), Math.round(P0.z)], dist: Math.round(Math.hypot(20 - P0.x, 20 - P0.z)), drawn: farmHaulDrawnNow(), rigUnseen: farmHaulRigUnseen(legs.into, 0, false),
        endUnseen: farmHaulRigUnseen(legs.out, farmHaulLen(legs.out), false) });
    })()`));
    assert.deepEqual(r.P0, [182, -170]);
    assert.equal(r.drawn, false, `farm not drawn from ${r.dist} u`);
    assert.equal(r.rigUnseen, false, 'but the rig at the lane start is in frame');
    assert.equal(r.endUnseen, false, 'and so is the end of the out leg');
  });
  it('B: a hidden rig stays hidden when the farm comes near again', () => {
    const ctx = setup4(0);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      farmHaulEnsure3D(); farmHaulV.truck.visible = true; farmHaulV.trailer.visible = true; farmHaulHide();
      const S = farmSite(), out = [];
      camera.position.set(S.minX - 2000, 50, S.maxZ); farmVisibilityFrame(); out.push(farmGroup.userData.near);
      camera.position.set((S.minX + S.maxX) / 2, 50, S.maxZ); farmVisibilityFrame(); out.push(farmGroup.userData.near);
      return JSON.stringify({ nearFlips: out, truck: farmHaulV.truck.visible, trailer: farmHaulV.trailer.visible });
    })()`));
    assert.deepEqual(r.nearFlips, [false, true]);
    assert.equal(r.truck, false); assert.equal(r.trailer, false);
  });
  it('C: with the timer waking once a second, the rig keeps its speed', { timeout: 60000 }, async (t) => {
    const ctx = setup4(0);
    const r = await runInCtx(ctx, `(async () => {
      farmHaulEnsure3D();
      document.hidden = true;
      keloNextFrame = () => new Promise(res => setTimeout(res, 1000));   // (a hidden tab's throttled timer)
      const P = [farmWorld(0, 10), farmWorld(60, 10)];
      let t0 = Date.now();
      await farmHaulDrive(P, false, 4.2);
      const ms = Date.now() - t0;
      // the same leg with the old clamp (0.5 s per wake)
      const oldDrive = eval('(' + farmHaulDrive.toString().replace('Math.min(5,', 'Math.min(0.5,') + ')');
      t0 = Date.now();
      await oldDrive(P, false, 4.2);
      return { ms, oldMs: Date.now() - t0 };
    })()`);
    // (each wake now carries the whole second it slept; the old clamp dropped half of it)
    t.diagnostic(`new ${r.ms} ms, old clamp ${r.oldMs} ms`);
    assert.ok(r.ms <= r.oldMs * 0.75, `there in ${r.ms} ms; with the old clamp ${r.oldMs} ms`);
  });
  it('D: a sold cow walks the route to the trailer on the clock when no frames are drawn, in small steps', { timeout: 60000 }, async (t) => {
    const ctx = setup4(0);
    const r = await runInCtx(ctx, `(async () => {
      farm2V.lastAnim = 0; farm2V.steppedAt = 0;
      const a = farmWorld(66, 44), b = farmWorld(66, 38), c = farmWorld(66, 35);
      const s = farm2NewSprite('a9', 'dairy', a.x, a.z, 'pen');
      s.h = -Math.PI / 2; s.path = [{ x: b.x, z: b.z }, { x: c.x, z: c.z }]; s.pi = 0; s.mode = 'walk';
      let maxStep = 0, px = s.x, pz = s.z;
      const orig = farm2StepSprite;
      farm2StepSprite = (...args) => { const m = orig(...args); maxStep = Math.max(maxStep, Math.hypot(s.x - px, s.z - pz)); px = s.x; pz = s.z; return m; };
      const t0 = Date.now(), ok = await farmHaulWalk([s], 20000);
      return { ok, ms: Date.now() - t0, maxStep, d: Math.hypot(s.x - c.x, s.z - c.z) };
    })()`);
    t.diagnostic(`arrived in ${r.ms} ms, ${r.d.toFixed(2)} u off, largest step ${r.maxStep.toFixed(2)} u`);
    assert.equal(r.ok, true, 'arrived');
    assert.ok(r.d < 1, `at the trailer (${r.d.toFixed(2)} u off)`);
    assert.ok(r.maxStep < 1.2, `no jumps: largest step ${r.maxStep.toFixed(2)} u`);
  });
});

// Third re-review H: with the camera 331-480 units from the barn the farm is still "near" and its frame still runs,
// but it doesn't step the animals; the hauler's walk must then step them itself
describe('farm hauler: cattle walk when the farm frame runs but does not step them (re-review 3)', () => {
  it('H: camera ~400 u from the barn, frames running: a sold cow still walks to the trailer, in small steps', { timeout: 60000 }, async (t) => {
    const THREE = require('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farmlife.js', 'js/farm2models.js', 'js/farm2.js', 'js/farm2year.js', 'js/farm2view.js', 'js/farmhaul.js'], { THREE });
    const fs = require('node:fs'), path = require('node:path');
    const scene = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
    runInCtx(ctx, scene.slice(scene.indexOf('var keloFrameWaiters'), scene.indexOf('function runKeloFrameHooks')));
    const r = await runInCtx(ctx, `(async () => {
      function farmDayNow() { return 180; }
      globalThis.farmDayNow = farmDayNow;
      globalThis.farmDayInfo = d => ({ day: d, doy: 180, season: 'Summer', frozen: false, heat: 0.8, rainH: 0 });
      globalThis.worldNow = () => ({ year: 1, day: 180, season: 'Summer', hour: 12, isNight: false });
      globalThis.getAnalyticalGroundHeight = () => 0;
      window.farmFastFactor = 4;
      state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0] };
      state.farm.mixed = farm2Default(); state.farm.mixed.startedAt = 1;
      farmGroup = new THREE.Group(); farmGroup.userData.near = true;
      globalThis.camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 6000);
      farm2Ensure3D(); farm2EnsureAnimalMeshes();
      const barn = farmBuildingRect('barn');
      camera.position.set(barn.x + 400, 60, barn.z);
      const a = farmWorld(66, 44), b = farmWorld(66, 38), c = farmWorld(66, 35);
      const s = farm2NewSprite('a9', 'dairy', a.x, a.z, 'pen');
      s.h = -Math.PI / 2; s.path = [{ x: b.x, z: b.z }, { x: c.x, z: c.z }]; s.pi = 0; s.mode = 'walk';
      farm2V.sprites.set('a9', s);
      // the game's frame keeps running (about 30 a second) the whole time
      const hook = setInterval(() => farm2AnimalsFrame(performance.now()), 33);
      let maxStep = 0, px = s.x, pz = s.z;
      const orig = farm2StepSprite;
      farm2StepSprite = (...args) => { const m = orig(...args); maxStep = Math.max(maxStep, Math.hypot(s.x - px, s.z - pz)); px = s.x; pz = s.z; return m; };
      const t0 = Date.now(), ok = await farmHaulWalk([s], 15000);
      clearInterval(hook);
      return { ok, ms: Date.now() - t0, maxStep, d: Math.hypot(s.x - c.x, s.z - c.z), dist: Math.round(Math.hypot(camera.position.x - barn.x, camera.position.z - barn.z)) };
    })()`);
    t.diagnostic(`camera ${r.dist} u from the barn: arrived ${r.ok} in ${r.ms} ms, ${r.d.toFixed(2)} u off, largest step ${r.maxStep.toFixed(2)} u`);
    assert.equal(r.ok, true, 'arrived');
    assert.ok(r.ms < 15000);
    assert.ok(r.maxStep < 0.6, `largest step ${r.maxStep.toFixed(2)} u`);
  });
});

// Final round: the rig never appears or vanishes in view. Lane start in view too long -> it comes in from the
// farthest out-of-view spot back along its real road (or keeps waiting); leaving, it drives on until out of view.
describe('farm hauler: spawning back along the road, leaving out of view', () => {
  const fs = require('node:fs'), path = require('node:path');
  const scene = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
  function setupS() {
    const THREE = require('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farmlife.js', 'js/farm2models.js', 'js/farm2.js', 'js/farm2year.js', 'js/farm2view.js', 'js/farmhaul.js'], { THREE });
    runInCtx(ctx, scene.slice(scene.indexOf('var keloFrameWaiters'), scene.indexOf('function runKeloFrameHooks')));
    runInCtx(ctx, `
      function farmDayNow() { return 180; }
      function farmDayInfo(d) { return { day: d, doy: 180, season: 'Summer', frozen: false, heat: 0.8, rainH: 0 }; }
      function worldNow() { return { year: 1, day: 180, season: 'Summer', hour: 12, isNight: false }; }
      function getAnalyticalGroundHeight() { return 0; }
      window.farmFastFactor = 40;
      state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0] };
      state.farm.mixed = farm2Default(); state.farm.mixed.startedAt = 1;
      farmGroup = new THREE.Group();
      var camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 9000);
      var look = (px, py, pz, tx, tz) => { camera.position.set(px, py, pz); camera.lookAt(tx, 0, tz); camera.updateMatrixWorld(); };
    `);
    return ctx;
  }
  it('every spot along the road in view: no spawn spot (it keeps waiting)', () => {
    const ctx = setupS();
    const r = JSON.parse(runInCtx(ctx, `(() => { look(190, 3000, -20, 190, -20.1); return JSON.stringify({ site: farmSite().id, pick: farmHaulPickSpawn(farmHaulLegs().into) }); })()`));
    assert.equal(r.site, 'east');
    assert.equal(r.pick, null);
  });
  it('some spots out of view: the farthest one back along the road is chosen, and the next one farther back is in view', (t) => {
    const ctx = setupS();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // a narrow view of the town end of East Road only: the far end of the road is in view, the plants' loop and the lane are not
      camera.fov = 10; camera.updateProjectionMatrix(); look(60, 10, 60, 65, 5.2);
      const pick = farmHaulPickSpawn(farmHaulLegs().into), Lr = farmHaulLen(farmHaulRoads().into);
      return JSON.stringify({ Lr: Math.round(Lr), back: pick && pick.back, unseen: pick && farmHaulRigUnseen(pick.P, pick.s, false), fartherSeen: pick && !farmHaulRigUnseen(pick.P, pick.s - 8, false), laneStartSeen: !farmHaulRigUnseen(farmHaulLegs().into, 0, false) });
    })()`));
    t.diagnostic(`road ${r.Lr} u long; spawn ${r.back} u back from the lane start`);
    assert.ok(r.back > 0 && r.back < r.Lr, `not the very end of the road: ${r.back} of ${r.Lr}`);
    assert.equal(r.unseen, true);
    assert.equal(r.fartherSeen, true, 'one sample farther back is in view');
  });
  it('leaving with the lane start in view: one continuous drive, hidden only once the whole rig is out of view', { timeout: 60000 }, async (t) => {
    const ctx = setupS();
    const r = await runInCtx(ctx, `(async () => {
      farmHaulEnsure3D();
      const legs = farmHaulLegs(), P = farmHaulOutPath(legs), Lo = farmHaulLen(legs.out);
      look(330, 40, 10, 300, -25);   // over the lane start and the end of Farm Road
      // (no draw-distance cut in this check: the camera is close)
      const laneEndSeen = !farmHaulRigUnseen(P, Lo, false);
      // every pose the rig takes, step by step: the largest jump of truck front, hitch and trailer rear, and heading
      const orig = farmHaulPlace; let prev = null, maxJ = 0, maxH = 0;
      farmHaulPlace = (PP, ss, rev) => { const T = orig(PP, ss, rev), cur = { f: { ...T.f }, h: { ...T.h }, r: { ...T.r }, hl: Math.atan2(-(T.h.z - T.r.z), T.h.x - T.r.x) };
        if (prev) { maxJ = Math.max(maxJ, Math.hypot(cur.h.x - prev.h.x, cur.h.z - prev.h.z) - Math.hypot(cur.f.x - prev.f.x, cur.f.z - prev.f.z), Math.hypot(cur.r.x - prev.r.x, cur.r.z - prev.r.z) - Math.hypot(cur.f.x - prev.f.x, cur.f.z - prev.f.z)); let dh = Math.abs(cur.hl - prev.hl); if (dh > Math.PI) dh = 2 * Math.PI - dh; maxH = Math.max(maxH, dh); }
        prev = cur; return T; };
      await farmHaulDrive(legs.out.slice(-2), false, 4.2);   // (the end of the lane first, as in a visit)
      prev = null;
      await farmHaulLeave(legs);
      farmHaulPlace = orig;
      // the junction of lane and road, sampled 0.5 u either side
      const a = { ...farmHaulPose(P, Lo - 0.5, false) }, A = { h: { ...a.h }, r: { ...a.r } }, b = farmHaulPose(P, Lo + 0.5, false);
      const jH = Math.hypot(b.h.x - A.h.x, b.h.z - A.h.z), jR = Math.hypot(b.r.x - A.r.x, b.r.z - A.r.z);
      return { laneEndSeen, Lo: Math.round(Lo), stopS: Math.round(farmHaulV.lastS), L: Math.round(farmHaulLen(P)), endUnseen: farmHaulRigUnseen(P, farmHaulV.lastS, false), justBeforeSeen: !farmHaulRigUnseen(P, farmHaulV.lastS - 6, false), jH, jR, maxJ, maxHdeg: maxH * 180 / Math.PI };
    })()`);
    t.diagnostic(`lane ${r.Lo} u, stopped ${r.stopS} u along ${r.L} u; at the lane/road junction (1 u of travel) hitch moved ${r.jH.toFixed(2)} u, rear ${r.jR.toFixed(2)} u`);
    assert.equal(r.laneEndSeen, true);
    assert.ok(r.stopS > r.Lo, 'drove on past the lane end');
    assert.equal(r.endUnseen, true, 'hidden only out of view');
    assert.equal(r.justBeforeSeen, true, 'it stopped at the first spot out of view, not before');
    assert.ok(r.jH < 1.05 && r.jR < 1.05, 'no snap at the lane/road junction');
  });
  it('out of view only where the scene really hides it: the fog as it is (under 1% showing) or past the far plane', (t) => {
    const ctx = setupS();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      globalThis.scene = new THREE.Scene();
      camera.far = 2400; camera.fov = 60; camera.updateProjectionMatrix();
      const P0 = farmHaulLegs().into[0], at = d => { look(P0.x + d, 40, P0.z, P0.x, P0.z); return farmHaulRigUnseen(farmHaulLegs().into, 0, false); };
      // a clear day's haze (FogExp2 0.0006, js/agent.js presets): at 600 u (the Balanced draw distance) 88% still shows
      scene.fog = new THREE.FogExp2(0xcccccc, 0.0006);
      const clear = { at600: at(600), at2000: at(2000), at2600: at(2600), gone: Math.round(farmHaulGoneDepth()) };
      // thick fog (0.004): under 1% showing past 2.146/0.004 = 536 u
      scene.fog = new THREE.FogExp2(0xcccccc, 0.004);
      const thick = { at400: at(400), at700: at(700), gone: Math.round(farmHaulGoneDepth()) };
      return JSON.stringify({ clear, thick });
    })()`));
    t.diagnostic(JSON.stringify(r));
    assert.equal(r.clear.at600, false, 'clear day, 600 u: seen (the old 600 u draw-distance cut said unseen)');
    assert.equal(r.clear.at2000, false, 'clear day, 2000 u: seen (still ~24% shows)');
    assert.equal(r.clear.at2600, true, 'past the 2400 u far plane: unseen');
    assert.equal(r.clear.gone, 2400);
    assert.equal(r.thick.at400, false);
    assert.equal(r.thick.at700, true, 'thick fog: gone past ~536 u');
    assert.equal(r.thick.gone, 537);
  });
  it('a visit that can never come in unseen is called off before the rig exists (Kelo is not held)', { timeout: 60000 }, async () => {
    const ctx = setupS();
    const r = await runInCtx(ctx, `(async () => {
      farm2Ensure3D(); farmHaulEnsure3D();
      FARM_HAUL_WAIT.in = 300; FARM_HAUL_WAIT.giveUp = 1500;
      look(190, 3000, -20, 190, -20.1);   // everything in view
      let shown = false; const orig = farmHaulPlace; farmHaulPlace = (...a) => { shown = true; return orig(...a); };
      farm2AnimalsArrive('dairy', 1);
      const t0 = Date.now(), got = await farmHaulVisit({ unload: [{ kind: 'dairy', qty: 1 }] });
      return { got, shown, ms: Date.now() - t0, busy: farmHaulBusy, visible: farmHaulV.truck.visible, incoming: farm2Incoming().length };
    })()`);
    assert.equal(r.got, false);
    assert.equal(r.shown, false, 'the rig was never placed');
    assert.equal(r.visible, false);
    assert.equal(r.busy, false, 'free for the next try');
    assert.equal(r.incoming, 1, 'the cow is still on her way');
  });
});

describe('farm hauler: leaving with every spot in view (post-merge 2)', () => {
  it('past the leave cap it stays parked, not hidden in view, the hauler is free, and it goes once out of view', { timeout: 60000 }, async () => {
    const fs = require('node:fs'), path = require('node:path'), THREE = require('three');
    const scene = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farmlife.js', 'js/farm2models.js', 'js/farm2.js', 'js/farm2year.js', 'js/farm2view.js', 'js/farmhaul.js'], { THREE });
    runInCtx(ctx, scene.slice(scene.indexOf('var keloFrameWaiters'), scene.indexOf('function runKeloFrameHooks')));
    const r = await runInCtx(ctx, `(async () => {
      globalThis.farmDayNow = () => 180; globalThis.getAnalyticalGroundHeight = () => 0;
      window.farmFastFactor = 40;
      state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0] };
      farmGroup = new THREE.Group();
      globalThis.camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 9000);
      camera.position.set(190, 3000, -20); camera.lookAt(190, 0, -20.1); camera.updateMatrixWorld();   // the whole road in view
      FARM_HAUL_WAIT.leave = 500;
      farmHaulEnsure3D();
      const truck = farmHaulV.truck, left = await farmHaulLeave(farmHaulLegs());
      const parked = { left, stillShown: truck.visible, detached: farmHaulV.truck === null };
      camera.lookAt(190, 0, 3000); camera.updateMatrixWorld();   // turned away
      const t0 = Date.now();
      while (truck.visible && Date.now() - t0 < 20000) await new Promise(res => setTimeout(res, 200));
      return { ...parked, hiddenOnceUnseen: !truck.visible, removed: !truck.parent };
    })()`);
    assert.equal(r.left, false);
    assert.equal(r.stillShown, true, 'not hidden while in view');
    assert.equal(r.detached, true, 'the hauler is free (a fresh rig for the next visit)');
    assert.equal(r.hiddenOnceUnseen, true);
    assert.equal(r.removed, true);
  });
});

// Review of fix/animals-followup: one parked rig at most, taken over by the next visit; the sale back-off
describe('farm hauler: one parked rig, never moved; smooth paths; the sale back-off', () => {
  const fs = require('node:fs'), path = require('node:path');
  const sceneSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
  function setupP() {
    const THREE = require('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farmlife.js', 'js/farm2models.js', 'js/farm2.js', 'js/farm2year.js', 'js/farm2view.js', 'js/farmhaul.js'], { THREE });
    runInCtx(ctx, sceneSrc.slice(sceneSrc.indexOf('var keloFrameWaiters'), sceneSrc.indexOf('function runKeloFrameHooks')));
    runInCtx(ctx, `
      globalThis.farmDayNow = () => 180; globalThis.getAnalyticalGroundHeight = () => 0;
      globalThis.farmDayInfo = d => ({ day: d, doy: 180, season: 'Summer', frozen: false, heat: 0.8, rainH: 0 });
      globalThis.worldNow = () => ({ year: 1, day: 180, season: 'Summer', hour: 12, isNight: false });
      globalThis.savePersistentBrainState = () => {}; globalThis.renderAllUI = () => {};
      window.farmFastFactor = 40;
      state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0] };
      state.farm.mixed = farm2Default(); state.farm.mixed.startedAt = 1;
      farmGroup = new THREE.Group();
      globalThis.camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 9000);
      camera.position.set(190, 3000, -20); camera.lookAt(190, 0, -20.1); camera.updateMatrixWorld();   // everything in view
      FARM_HAUL_WAIT.leave = 300; FARM_HAUL_WAIT.in = 300; FARM_HAUL_WAIT.giveUp = 2000;
    `);
    return ctx;
  }
  it('a parked rig in view is never moved: the next visit is called off, and once it has gone out of view a fresh rig comes (never two)', { timeout: 120000 }, async (t) => {
    const ctx = setupP();
    const r = await runInCtx(ctx, `(async () => {
      const rigs = () => farmGroup.children.filter(c => c.userData && c.userData.haulRig).length;
      let maxRigs = 0; const watch = setInterval(() => { maxRigs = Math.max(maxRigs, rigs()); }, 20);
      FARM_HAUL_WAIT.in = 500;
      farmHaulEnsure3D();
      await farmHaulLeave(farmHaulLegs());                    // the leave times out: parked out on the road
      const pk = farmHaulV.parked, at = { x: pk.truck.position.x, z: pk.truck.position.z, ry: pk.truck.rotation.y };
      farm2AnimalsArrive('dairy', 1);
      const t0 = Date.now(), first = await farmHaulVisit({ unload: [{ kind: 'dairy', qty: 1 }] });   // it is in view
      const calledOffMs = Date.now() - t0;
      const unmoved = Math.hypot(pk.truck.position.x - at.x, pk.truck.position.z - at.z) < 1e-9 && pk.truck.rotation.y === at.ry;
      const stillParked = farmHaulV.parked === pk;
      // the camera turns away: the parked rig goes; the next visit builds a fresh one and delivers
      camera.lookAt(190, 0, 3000); camera.updateMatrixWorld();
      const t1 = Date.now(); while (farmHaulV.parked && Date.now() - t1 < 20000) await new Promise(res => setTimeout(res, 100));
      const second = await farmHaulVisit({ unload: [{ kind: 'dairy', qty: 1 }] });
      const t2 = Date.now(); while (farmHaulBusy && Date.now() - t2 < 60000) await new Promise(res => setTimeout(res, 100));
      clearInterval(watch);
      return { first, calledOffMs, unmoved, stillParked, parkedGone: pk.truck.parent === null, fresh: farmHaulV.truck !== pk.truck, delivered: Boolean(second && second.cattle && second.cattle.length), maxRigs };
    })()`);
    t.diagnostic(JSON.stringify(r));
    assert.equal(r.first, false, 'called off while the parked rig is in view');
    assert.equal(r.unmoved, true, 'the parked rig did not move');
    assert.equal(r.stillParked, true);
    assert.equal(r.parkedGone, true, 'it went once out of view');
    assert.equal(r.fresh, true); assert.equal(r.delivered, true);
    assert.equal(r.maxRigs, 2, 'never more than one truck and one trailer');
  });
  it('a parked rig with sold cattle aboard: the next visit is called off at once (no long hold)', { timeout: 30000 }, async () => {
    const ctx = setupP();
    const r = await runInCtx(ctx, `(async () => {
      farmHaulEnsure3D();
      farmHaulV.aboard = [{ id: 'x1', boarded: true }];
      await farmHaulLeave(farmHaulLegs());
      const t0 = Date.now(), got = await farmHaulVisit({ unload: [] });
      const out = { got, ms: Date.now() - t0, busy: farmHaulBusy };
      // (then the camera turns away and the parked rig goes, so nothing is left waiting)
      camera.lookAt(190, 0, 3000); camera.updateMatrixWorld();
      const t1 = Date.now(); while (farmHaulV.parked && Date.now() - t1 < 20000) await new Promise(res => setTimeout(res, 100));
      return { ...out, parkedGone: !farmHaulV.parked };
    })()`);
    assert.equal(r.got, false);
    assert.ok(r.ms < 1500, `called off in ${r.ms} ms`);
    assert.equal(r.busy, false);
    assert.equal(r.parkedGone, true);
  });
  it('the paths a visit drives are smooth on both sites: no heading change over 30° per 0.5 u, no backwards slide', (t) => {
    const out = [];
    for (const site of [0, 1]) {
      const ctx = setupP();
      const r = JSON.parse(runInCtx(ctx, `(() => {
        state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] };
        const legs = farmHaulLegs(), R = farmHaulRoads();
        const paths = { in: R ? R.into.concat(legs.into.slice(1)) : legs.into, out: farmHaulOutPath(legs) };
        const res = {};
        for (const [k, P] of Object.entries(paths)) {
          const L = farmHaulLen(P); let prev = null, maxT = 0, maxR = 0, back = 0;
          const ang = (a, b) => { let d = Math.abs(a - b); if (d > Math.PI) d = 2 * Math.PI - d; return d * 180 / Math.PI; };
          for (let s = 0; s <= L; s += 0.5) {
            const T = farmHaulPose(P, s, false), c = { fx: T.f.x, fz: T.f.z, ht: Math.atan2(T.f.z - T.h.z, T.f.x - T.h.x), hl: Math.atan2(T.h.z - T.r.z, T.h.x - T.r.x) };
            if (prev) {
              maxT = Math.max(maxT, ang(c.ht, prev.ht)); maxR = Math.max(maxR, ang(c.hl, prev.hl));
              const along = (c.fx - prev.fx) * Math.cos(prev.ht) + (c.fz - prev.fz) * Math.sin(prev.ht);
              back = Math.min(back, along);
            }
            prev = c;
          }
          res[k] = { L: Math.round(L), maxTruckDeg: Math.round(maxT * 10) / 10, maxTrailerDeg: Math.round(maxR * 10) / 10, mostBackwards: Math.round(back * 1000) / 1000 };
        }
        return JSON.stringify({ site: farmSite().id, res });
      })()`));
      out.push(r);
    }
    t.diagnostic(JSON.stringify(out));
    for (const r of out) for (const k of ['in', 'out']) {
      assert.ok(r.res[k].maxTruckDeg <= 30, `${r.site} ${k}: truck ${r.res[k].maxTruckDeg}°`);
      assert.ok(r.res[k].maxTrailerDeg <= 30, `${r.site} ${k}: trailer ${r.res[k].maxTrailerDeg}°`);
      assert.ok(r.res[k].mostBackwards >= -0.01, `${r.site} ${k}: slid backwards ${r.res[k].mostBackwards} u`);
    }
  });
  it('the rig never drives over a crop field on either site (truck front, hitch and trailer rear every 0.5 u)', (t) => {
    const out = [];
    for (const site of [0, 1]) {
      const ctx = setupP();
      out.push(JSON.parse(runInCtx(ctx, `(() => {
        state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] };
        const legs = farmHaulLegs(), R = farmHaulRoads();
        const fields = FARM_FIELDS_LAYOUT.map(L => ({ id: L.id, r: farmFieldRect(L) }));
        const paths = { in: R ? R.into.concat(legs.into.slice(1)) : legs.into, back: legs.back, out: farmHaulOutPath(legs) };
        const res = {};
        for (const [k, P] of Object.entries(paths)) {
          const L = farmHaulLen(P), rev = k === 'back'; let n = 0, inside = 0; const hits = {};
          for (let s = 0; s <= L; s += 0.5) {
            const T = farmHaulPose(P, s, rev);
            for (const p of [T.f, T.h, T.r]) {
              n++;
              const f = fields.find(f => p.x > f.r.x0 && p.x < f.r.x1 && p.z > f.r.z0 && p.z < f.r.z1);
              if (f) { inside++; hits[f.id] = (hits[f.id] || 0) + 1; }
            }
          }
          res[k] = { samples: n, inside, hits };
        }
        return JSON.stringify({ site: farmSite().id, res });
      })()`)));
    }
    t.diagnostic(JSON.stringify(out));
    for (const r of out) for (const k of ['in', 'back', 'out']) {
      assert.ok(r.res[k].samples > 100, `${r.site} ${k}: sampled`);
      assert.equal(r.res[k].inside, 0, `${r.site} ${k}: rig samples inside a crop field ${JSON.stringify(r.res[k].hits)}`);
    }
  });
  it('the look edge fade only counts when its fog patch is on (LOOK_FOG_OK)', () => {
    const ctx = setupP();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      camera.far = 2400; globalThis.LOOK = { edgeFade: { from: 1750, to: 2350 } };
      globalThis.LOOK_FOG_OK = true; const on = farmHaulGoneDepth();
      globalThis.LOOK_FOG_OK = false; const off = farmHaulGoneDepth();
      return JSON.stringify({ on, off });
    })()`));
    assert.equal(r.on, 2350, 'patch on: everything is fog by 2350');
    assert.equal(r.off, 2400, 'patch off: the far plane only');
  });
  it('a sale whose hauler cannot come backs off 10 minutes (he is not walked to the pen every 30 s)', { timeout: 30000 }, async () => {
    const ctx = setupP();
    const r = await runInCtx(ctx, `(async () => {
      window.farmFastFactor = 1;
      globalThis.farmGo = async () => true;
      globalThis.farmHaulVisit = async () => false;
      const X = farm2State(); const a = farm2NewAnimal('dairy'); X.herd = [a]; farm2Remove([a.id], 'sold', 'a neighbour');
      const t0 = Date.now(), res = await farm2ShipDepartures();
      return { type: res.type, waitMin: res.until ? (res.until - t0) / 60000 : 0 };
    })()`);
    assert.equal(r.type, 'time');
    assert.ok(r.waitMin > 9.9 && r.waitMin < 10.1, `backs off ${r.waitMin.toFixed(2)} min`);
  });
});

// BUG-257: at half the pace for half the size a calf was still on her way when he gave the whole move up (after 300 s), and the herd turned back
describe('a calf keeps up with the herd on the way (BUG-257)', () => {
  const pace = (ctx, sc) => run(ctx, `(() => {
    globalThis.getAnalyticalGroundHeight = () => 0;
    const s = farm2NewSprite('a1', 'beef', 0, 0, 'pasture'); s.sc = ${sc}; s.h = 0; s.path = [{ x: 200, z: 0 }]; s.pi = 0; s.mode = 'walk';
    for (let i = 0; i < 300; i++) farm2StepSprite(s, 1 / 30, i * 33, FARM2_LEVELS.fast, false);
    return s.x / 10 / FARM_U;
  })()`);
  it('nearly as fast as a cow, on the whole way from pen to pasture', () => {
    const ctx = setup(['js/farmland.js', 'js/farm2view.js']), cow = pace(ctx, 1), calf = pace(ctx, 0.45);
    assert.ok(Math.abs(cow - 1.1) < 0.1, `cow ${cow} m/s`);
    assert.ok(calf > cow * 0.85 && calf <= cow, `calf ${calf} m/s, cow ${cow}`);
  });
});
it('the herd goes through a gate one after another: the nearest first, the next waits close behind her, one far behind walks on (no turning about before the gate)', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/farm2view.js'), 'utf8'), body = src.match(/function cowQueue\(s, wp, dist\) \{[\s\S]*?\n    \}/)[0], farm2V = {};
  const cowQueue = new Function('farm2V', 'FARM_U', body + '; return cowQueue;')(farm2V, 1.6), gate = { x: 0, z: 0 }, cow = (x, o = {}) => ({ x, z: 0, path: [gate, { x: -40, z: 0 }], pi: 0, area: 'pasture', ...o }), q = s => cowQueue(s, s.path[s.pi], Math.hypot(s.x, s.z));
  const a = cow(3), b = cow(6), c = cow(20); farm2V.big = [a, b, c];
  assert.deepEqual([a, b, c].map(q), [false, true, false]); a.pi = 1; assert.equal(q(b), true, 'she is just through: still close'); a.x = -3; assert.equal(q(b), false);
  const d = cow(3, { by: b, stuck: 1 }); farm2V.big = [d, b]; assert.equal(q(b), false, 'she holds the first one up: on, out of her way'); farm2V.big = [cow(3, { path: [], pi: 0 }), b]; assert.equal(q(b), false);
});
