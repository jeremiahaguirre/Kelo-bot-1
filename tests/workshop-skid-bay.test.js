'use strict';

// The GM-2-5AX's 650 kg casting is never shelved and never in his hands (coordinator decision 2026-12-15, option A;
// js/workshopnorth.js wsSkidSweep/wsSkidDraw/wsSkidRun, js/machines.js wsLiftHeavySupplies): one just delivered lands
// on the Post Office's crate pad on its skid, the forklift keeps it in the skid bay beside the pad (outside the town,
// where vehicles may go) and brings it to P/D A1 for a job. An older save's casting on a Storehouse shelf is booked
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

  it('a casting just delivered lands on the crate pad on its skid and is never put away by hand', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      state.belongings.push({ name: ${JSON.stringify(CAST)}, category: 'supply' });
      state.unstoredItems = [${JSON.stringify(CAST)}, 'A pair of safety glasses'];
      wsSkidSweep();
      return { unstored: state.unstoredItems, recs: workshopState().skidBay.map(x => x.where) };
    })())`));
    assert.deepEqual(r.unstored, ['A pair of safety glasses']);
    assert.deepEqual(r.recs, ['pad']);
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
});
