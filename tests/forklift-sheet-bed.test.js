'use strict';
// A sheet onto a CNC router's bed (js/forklift.js forkliftSheetToBed, forkliftSheetBedPlan, flSlideSheet): the
// forklift comes up in the 20 t lift, takes the pallet at the router's P/D on floor 4, raises its deck level with
// the bed (0.88 m), creeps up until the pallet's far edge is 5 cm off the loading end, waits while he slides the
// sheet across by hand from the side of the forks, backs the empty pallet to the P/D, sets it down and goes home.
// Every pose is clear of the floor's obstacles; his walk beside the forks is on the deck and clear; his hands stay
// within his reach of where he walks; the sheet ends fully on the bed.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('Forklift: a sheet onto a CNC router bed', () => {
  const { ctx, run } = loadBundle();
  ctx.setTimeout = setTimeout;

  it('plans each router P/D: lift, level with the bed, creep to 5 cm, slide, back, set down, home', async () => {
    await run(`(async () => {
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const S = WORKSHOP_SITE, B = NORTH_BUILDING, park = FORKLIFT_CHARGER.park;
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      const v = { id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY };
      const out = [];
      for (const pd of northBuildingPD().filter(q => /^R/.test(q.key))) {
        const plan = await forkliftSheetBedPlan(null, v, pd.key, 0.88, 'plywood sheet stock');
        if (plan.fail) { out.push({ key: pd.key, fail: plan.fail }); continue; }
        const def = WORKSHOP_MACHINES[pd.machine], f = flFwd(plan.bed.pose.ry), c = flLoadAt(plan.bed.pose);
        const face = B.x + def.at.x + def.size.d / 2;
        const gap = (S.x + c.x - FL_SIZE.loadHalf.x) - face;
        const obst = northFloorObstacles(4), others = obst.filter(o => o.flWhat !== plan.bed.machine);
        const prep = flWorldPrep(others), on = northFloorOn(4);
        const hits = [];
        plan.legs.filter(l => l.poses && l.y !== undefined).forEach(l => l.poses.forEach((q, i) => { const h = forkliftWorldHit(q, prep, l.loaded, on); if (h && i) hits.push(l.say + ': ' + h); }));
        // his walk and his hands (at the start and the end of each push), and the truck's side
        const w = flSheetPush(plan.bed.pose, plan.bed.side), sd = flSide(plan.bed.pose.ry);
        const reachM = [];
        w.stages.forEach(st => [[st.from, st.k0], [st.to, st.k1]].forEach(([p, k]) => st.grip(k).forEach(h => reachM.push(Math.hypot(h.x - p.x, h.z - p.z) / 1.6))));
        const pts = [w.off, ...w.stages.flatMap(st => [st.from, st.to])];
        const walkClear = pts.every(p => on(p.x, p.z) && obst.every(o => obstacleProbe(o, p.x, p.z).d > (o.flWhat === plan.bed.machine ? 0.2 : 0.3)));
        const toTruck = Math.min(...w.stages.map(st => Math.abs((st.from.x - S.x - plan.bed.pose.x) * sd.x + (st.from.z - S.z - plan.bed.pose.z) * sd.z))) - FL_SIZE.halfW;
        // the sheet's back edge after the push: at the bed's loading end, past the pallet's far edge
        const backAfter = FL_SIZE.load - FL_SHEET.halfL + w.len, palletFar = FL_SIZE.load + FL_SIZE.loadHalf.x;
        // the two pushes add up to the whole push, the second takes over where the first stopped
        const joined = Math.abs(w.stages[0].k1 - w.stages[1].k0) < 1e-9 && w.stages[0].k0 === 0 && Math.abs(w.stages[1].k1 - w.len) < 1e-9;
        out.push({ key: pd.key, kinds: plan.legs.map(l => l.kind + (l.loaded ? '+' : '')), gap, deck: plan.legs.find(l => l.kind === 'mast' && l.deckY).deckY - plan.floorY,
          hits, reachM, walkClear, toTruck, joined, onBed: backAfter - palletFar, lower: plan.legs.find(l => l.kind === 'lower').what });
      }
      globalThis.__sheet = JSON.stringify(out);
    })()`);
    const out = JSON.parse(ctx.__sheet);
    console.log('# SHEET TO BED', JSON.stringify(out.map(o => ({ key: o.key, fail: o.fail, gap: o.gap && +o.gap.toFixed(3), reach: o.reachM && o.reachM.map(v => +v.toFixed(2)), toTruck: o.toTruck && +o.toTruck.toFixed(2) }))));
    assert.equal(out.length, 5, 'five routers on floor 4');
    out.forEach(o => {
      assert.ok(!o.fail, `P/D ${o.key}: ${o.fail}`);
      assert.deepEqual(o.kinds, ['ride', 'drive', 'ride', 'drive', 'lift', 'mast', 'drive+', 'slide', 'back+', 'mast', 'lower', 'back', 'drive', 'ride', 'drive'], o.key);
      assert.ok(Math.abs(o.gap - 0.08) < 1e-6, `P/D ${o.key}: pallet ${o.gap} u off the loading end`);
      assert.ok(Math.abs(o.deck - 0.88 * 1.6) < 1e-9, 'deck level with the bed');
      assert.deepEqual(o.hits, [], o.key);
      assert.ok(o.walkClear, `P/D ${o.key}: his walk beside the forks is on the deck and clear`);
      assert.ok(o.toTruck > 0.15, `P/D ${o.key}: ${o.toTruck} u off the truck's side`);
      o.reachM.forEach(r => assert.ok(r < 0.4, `P/D ${o.key}: a hand ${r.toFixed(2)} m from his middle`));
      assert.ok(o.joined, 'the second push takes over where the first stopped');
      assert.ok(Math.abs(o.onBed - 0.08) < 1e-9, `P/D ${o.key}: the sheet's back edge ${o.onBed} u past the pallet's far edge`);
      assert.equal(o.lower, 'an empty pallet');
    });
  });

  it('the run legs: the mast leg and the slide leg are driven by forkliftRunPlan; the sheet moves only with him', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'forklift.js'), 'utf8');
    assert.match(src, /leg\.kind === 'mast'/);
    assert.match(src, /leg\.kind === 'slide'\) \{\s*await flSlideSheet\(/);
    const body = src.slice(src.indexOf('async function flSlideSheet'), src.indexOf('// He takes a pallet to a P/D point'));
    assert.match(body, /k = Math\.max\(k, Math\.min\(st\.k1, st\.k0 \+ \(p\.x - st\.from\.x\) \* f\.x/, 'the sheet follows his walk along the push');
    assert.match(body, /setKeloReach\(hands/, 'his hands on its back edge');
  });
});
