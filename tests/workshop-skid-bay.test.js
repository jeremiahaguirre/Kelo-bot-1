'use strict';

// The GM-2-5AX's 650 kg casting is never shelved and never in his hands (coordinator decision 2026-12-15, option A;
// js/workshopnorth.js wsSkidSweep/wsSkidDraw/wsSkidRun, js/machines.js wsLiftHeavySupplies): one just delivered is
// set down straight in the skid bay beside the Post Office's crate pad on its skid (outside the town,
// where vehicles may go), and the forklift brings it to P/D A1 for a job. An older save's 'pad' record goes to the bay at load. An older save's casting on a Storehouse shelf is booked
// into the bay when the game loads (the save shape main writes: a storeCopies record and a belonging).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const CAST = 'A large bronze propeller casting';

describe('the casting on its skid: skid bay, never shelved, never carried', () => {
  it('an older save with the casting on a shelf: booked into the bay at load, off the shelves; once', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      state.belongings.push({ name: ${JSON.stringify(CAST)}, category: 'supply' });
      state.storeCopies = [{ id: 'c1', name: ${JSON.stringify(CAST)}, slot: 7, out: false }, { id: 'c2', name: 'A pair of safety glasses', slot: 8, out: false }];
      state.unstoredItems = [];
      const a = wsSkidSweep(), b = wsSkidSweep();
      return { a, b, copies: state.storeCopies.map(c => c.name), kept: keptInWorkshop(${JSON.stringify(CAST)}), recs: workshopState().skidBay.map(x => x.where),
        shelf: storeShelfOwned().filter(i => /casting/i.test(i.name)).length };
    })())`));
    assert.equal(r.a, true); assert.equal(r.b, false, 'booked once');
    assert.deepEqual(r.copies, ['A pair of safety glasses'], 'its shelf record is gone; the rest stay');
    assert.equal(r.kept, 1); assert.deepEqual(r.recs, ['bay']);
    assert.equal(r.shelf, 0, 'the Storehouse leaves it off its shelves');
  });

  it('a casting just delivered is set down straight in the skid bay on its skid and is never put away by hand', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      state.belongings.push({ name: ${JSON.stringify(CAST)}, category: 'supply' });
      state.unstoredItems = [${JSON.stringify(CAST)}, 'A pair of safety glasses'];
      wsSkidSweep();
      return { unstored: state.unstoredItems, recs: workshopState().skidBay.map(x => x.where), crate: state.poCrate || null };
    })())`));
    assert.deepEqual(r.unstored, ['A pair of safety glasses']);
    assert.deepEqual(r.recs, ['bay'], 'straight to the bay (pad option (a)); the crate pad keeps the ordinary crates');
    assert.equal(r.crate, null, 'no crate on the crate pad for it');
  });

  it("an older save's casting booked on the crate pad ('pad') is in the bay at load, before anything is drawn; once", () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      state.belongings.push({ name: ${JSON.stringify(CAST)}, category: 'supply' });
      workshopState().kept = { [${JSON.stringify(CAST.toLowerCase())}]: 1 };
      workshopState().skidBay = [{ name: ${JSON.stringify(CAST)}, key: 'taurus', where: 'pad', at: 1 }];
      state.unstoredItems = []; state.storeCopies = [];
      const a = wsSkidSweep(), b = wsSkidSweep();
      wsSkidDraw();
      const o = scene.children.find(c => c.userData && c.userData.skidRec);
      return { a, b, recs: workshopState().skidBay.map(x => x.where), kept: keptInWorkshop(${JSON.stringify(CAST)}),
        at: o ? [o.position.x, o.position.z] : null, bay: [WS_SKID_BAY.x, WS_SKID_BAY.z] };
    })())`));
    assert.equal(r.a, true); assert.equal(r.b, false, 'moved once');
    assert.deepEqual(r.recs, ['bay']); assert.equal(r.kept, 1, 'still booked once');
    assert.deepEqual(r.at, r.bay, 'first drawn in the bay (never seen on the pad)');
  });

  it("the skid bay keeps the e-scooter's dock and its pick zone clear (SITE.scooterDock)", () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      state.belongings.push({ name: ${JSON.stringify(CAST)}, category: 'supply' });
      state.unstoredItems = [${JSON.stringify(CAST)}];
      wsSkidSweep(); wsSkidDraw();
      const o = scene.children.find(c => c.userData && c.userData.skidRec); o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o), D = SITE.scooterDock;
      return { b: [b.min.x, b.min.z, b.max.x, b.max.z], d: [D.x, D.z, D.postX, D.postZ] };
    })())`));
    // (the scooter stands across its dock, 1.6 u/m: well over a metre of clear ground between them)
    const gap = Math.max(r.d[0] - r.b[2], r.d[1] - r.b[3]);
    assert.ok(gap > 1.6, `dock ${r.d} vs skid ${r.b}: gap ${gap}`);
    assert.ok(r.d[3] - r.b[3] > 1.0, 'the charging post too');
  });

  it('the skid is drawn in the bay, on the ground, outside the town and clear of the crate pad', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      state.belongings.push({ name: ${JSON.stringify(CAST)}, category: 'supply' });
      state.storeCopies = [{ id: 'c1', name: ${JSON.stringify(CAST)}, slot: 7, out: false }];
      wsSkidSweep(); wsSkidDraw(); wsSkidDraw();
      const objs = scene.children.filter(o => o.userData && o.userData.skidRec);
      const o = objs[0]; o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o); let cast = 0; o.traverse(c => { if (c.name === 'casting') cast++; });
      // (on the bay's slab: its top 0.03 m over the ground under it, js/workshopnorth.js wsSkidBayTopY)
      const T = SITE.townNoVehicles, C = SITE.poCratePad, ground = wsSkidBayTopY();
      return { n: objs.length, cast, b: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z], ground, T, pad: { x: C.x, z: C.z }, aisle: C.aisle };
    })())`));
    assert.equal(r.n, 1, 'one skid, drawn once'); assert.equal(r.cast, 1, 'with the casting on it');
    assert.ok(Math.abs(r.b[1] - r.ground) < 0.01, `on the bay's slab: ${r.b[1]} vs ${r.ground}`);
    assert.ok(r.b[0] > r.T.maxX, 'outside the town (no-vehicles zone)');
    assert.ok(r.b[2] > r.pad.z + 1.25, `clear of the crate pad's slab: ${r.b[2]}`);
    assert.ok(r.b[5] < r.aisle.maxZ, 'within the aisle the forklift uses');
    assert.ok(Math.abs((r.b[3] - r.b[0]) - 2.384) < 0.01 && Math.abs((r.b[5] - r.b[2]) - 2.592) < 0.01, 'the skid at its real size (1.49 x 1.62 m)');
  });

  it('a GM-2-5AX job takes the casting from the bay to P/D A1 by the forklift: no Storehouse fetch, nothing in his hands', async () => {
    const { run } = loadReal();
    const r = JSON.parse(await run(`(async () => {
      state.belongings.push({ name: ${JSON.stringify(CAST)}, category: 'supply' });
      state.storeCopies = [{ id: 'c1', name: ${JSON.stringify(CAST)}, slot: 7, out: false }];
      state.unstoredItems = [];
      wsSkidSweep();
      const calls = [];
      fetchFromStorehouse = async n => { calls.push(['fetch', n]); return null; };
      storedItems = () => [];
      forkliftSupplyDelivery = async (...a) => { calls.push(['hangar delivery', a[0]]); return true; };
      wsSkidRun = async (rec, to) => { calls.push(['skid run', rec.where, to]); return true; };
      setCarriedObject = o => calls.push(['carry', o && o.name]);
      const def = WORKSHOP_MACHINES.taurus, job = { make: 'a ship propeller' };
      const sup = await wsFetchSupplies(def, job);
      const lift = await wsLiftHeavySupplies('taurus', def, job, sup.fetched);
      return JSON.stringify({ calls, fetched: sup.fetched, ok: lift.ok });
    })()`));
    assert.ok(!r.calls.some(c => c[0] === 'fetch' && /casting/i.test(c[1])), 'never fetched off the shelves');
    assert.ok(!r.fetched.some(n => /casting/i.test(n)), 'not among what he carries');
    assert.deepEqual(r.calls.filter(c => c[0] !== 'fetch' && c[0] !== 'carry'), [['skid run', 'bay', 'A1']]);
    assert.equal(r.ok, true);
  });
  // Round 14: the bay is one skid's slab. Two deliveries were both booked 'bay' and drawn on the same spot.
  it('two skids never share a spot: a second waits on the crate pad, a third with the supplier until there is room', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      for (let i = 0; i < 3; i++) state.belongings.push({ name: ${JSON.stringify(CAST)}, category: 'supply' });
      state.unstoredItems = [${JSON.stringify(CAST)}, ${JSON.stringify(CAST)}, ${JSON.stringify(CAST)}];
      wsSkidSweep();
      const recs = workshopState().skidBay, first = recs.map(x => x.where);
      const spots = recs.filter(x => x.where !== 'held').map(x => wsSkidSpot(x.where)).map(p => [+p.x.toFixed(2), +p.z.toFixed(2)]);
      // the bay's skid goes to a job (its record leaves), then the forklift has brought the pad's to the bay
      recs.splice(0, 1); const tick = wsSkidRecs().some(x => x.where === 'bay');
      recs[0].where = 'bay'; wsSkidSweep();
      return { first, spots, tick, after: workshopState().skidBay.map(x => x.where) };
    })())`));
    assert.deepEqual(r.first, ['bay', 'pad', 'held']);
    assert.ok(Math.hypot(r.spots[0][0] - r.spots[1][0], r.spots[0][1] - r.spots[1][1]) > 2.5, 'the bay and the pad are apart: ' + JSON.stringify(r.spots));
    assert.equal(r.tick, false, 'the bay is free for the pad\'s skid');
    assert.deepEqual(r.after, ['bay', 'pad'], 'the held one is set down on the free pad');
  });

  it("an older save's 'pad' skid stays on the pad when the bay already holds one", () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      workshopState().skidBay = [{ name: ${JSON.stringify(CAST)}, where: 'bay' }, { name: ${JSON.stringify(CAST)}, where: 'pad' }];
      wsSkidSweep();
      return workshopState().skidBay.map(x => x.where);
    })())`));
    assert.deepEqual(r, ['bay', 'pad']);
  });
});
