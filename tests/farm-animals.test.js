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
  it('with no frames drawn (a hidden tab), a leg of the drive and the gate still finish (item 1)', async () => {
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
