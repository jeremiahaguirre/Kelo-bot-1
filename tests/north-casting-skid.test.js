'use strict';

// The GM-2-5AX's casting (bigCasting) has a weight, and travels on a skid sized to its footprint instead of a 1.2 x
// 1.0 m pallet (js/workshopnorth.js, js/machinemodels.js castingSkidModel, js/forklift.js flUseLoad). Measured on the
// real built north building: the skid's footprint is the casting's drawn on the GM-2-5AX's table; the weight is
// under the table's 2,722 kg, the jib's 3.2 t and the forklift's 2 t derated for the skid's load centre; the forklift
// plans with the skid's size while it carries the casting and with a pallet's after.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('the GM-2-5AX casting and its skid', () => {
  let memo = null;
  // (measured once, inside the first test that needs it: an error here fails that test)
  const measure = () => memo || (memo = JSON.parse(loadReal().run(`JSON.stringify((() => {
    const sup = WORKSHOP_SUPPLIES.bigCasting, m = northMachineModel('taurus'), g = wnBuilt.north;
    g.updateMatrixWorld(true);
    const box = o => { const b = new THREE.Box3().setFromObject(o); return { w: (b.max.x - b.min.x) / 1.6, h: (b.max.y - b.min.y) / 1.6, d: (b.max.z - b.min.z) / 1.6, y0: b.min.y }; };
    const onTable = box(m.userData.work.children[0]);
    const p = palletModel('big casting for the gantry mill'); p.scale.setScalar(FORKLIFT_SCALE); p.updateMatrixWorld(true);
    let cast = null; p.traverse(o => { if (o.name === 'casting') cast = o; });
    const skidAll = box(p), onSkid = cast && box(cast.children[0]);   // (its metal, without the lifting eye)
    const plain = palletModel('sheet'); plain.scale.setScalar(FORKLIFT_SCALE);
    const before = { load: FL_SIZE.load, half: { ...FL_SIZE.loadHalf } };
    const restore = flUseLoad('big casting for the gantry mill');
    const during = restore ? { load: FL_SIZE.load, half: { ...FL_SIZE.loadHalf } } : null;
    if (restore) restore();
    const after = { load: FL_SIZE.load, half: { ...FL_SIZE.loadHalf } };
    const lc = during ? (during.load - FL_SIZE.bodyFront) / 1.6 : null;
    const none = flUseLoad('sheet aluminium'); const same = { load: FL_SIZE.load, half: { ...FL_SIZE.loadHalf } }; none();
    return { kg: sup.kg, est: sup.kgEst, jib: NORTH_JIB.ratedKg, onTable, skidAll, onSkid, before, during, after, same, lc, rated: lc ? flRatedKgAt(lc) : null,
      plainKids: plain.children.length, skidMesh: Boolean(p.userData.skid) };
  })())`)));

  it('weighs 650 kg (est., marked), under the table, the jib and the derated forklift', () => {
    const r = measure();
    assert.equal(r.kg, 650); assert.equal(r.est, true);
    assert.ok(r.kg < 2722, 'the GM-2-5AX table (2,722 kg)');
    assert.ok(r.kg < r.jib, "the jib's 3.2 t");
    assert.ok(r.lc > 0.5 && r.lc < 1.0, 'load centre ' + r.lc);
    assert.ok(r.kg <= r.rated, `forklift derated ${r.rated} kg at ${r.lc.toFixed(2)} m`);
  });

  it('rides on a skid sized to its footprint, the same casting as drawn on the table', () => {
    const r = measure();
    assert.ok(r.skidMesh && r.onSkid, 'a skid with the casting on it');
    assert.ok(Math.abs(r.skidAll.w - 1.49) < 0.01 && Math.abs(r.skidAll.d - 1.62) < 0.01, `skid ${r.skidAll.w.toFixed(3)} x ${r.skidAll.d.toFixed(3)} m`);
    for (const k of ['w', 'h', 'd']) assert.ok(Math.abs(r.onSkid[k] - r.onTable[k]) < 0.005, `${k}: skid ${r.onSkid[k].toFixed(3)} vs table ${r.onTable[k].toFixed(3)} m`);
    assert.ok(r.onSkid.y0 > 0.15 * 1.6, 'on the deck, not in it');
    assert.ok(r.plainKids > 5, 'other loads keep their pallet');
  });

  it('the forklift plans with the skid on the forks only while it carries the casting', () => {
    const r = measure();
    assert.ok(r.during, 'not refused');
    assert.ok(Math.abs(r.during.half.x - 1.49 * 1.6 / 2) < 1e-9 && Math.abs(r.during.half.z - 1.62 * 1.6 / 2) < 1e-9, JSON.stringify(r.during));
    assert.ok(Math.abs((r.during.load - r.during.half.x) - (r.before.load - r.before.half.x)) < 1e-9, "the skid's back where a pallet's is");
    assert.deepEqual(r.after, r.before, 'a pallet again after');
    assert.deepEqual(r.same, r.before, 'a pallet for other loads');
  });

  it('what he says names the skid for the casting, the pallet for other loads', () => {
    const r = JSON.parse(loadReal().run(`JSON.stringify([flCarrierWords('big casting for the gantry mill', 'Forklift: backing away from the pallet'),
      flCarrierWords('sheet aluminium', 'Forklift: backing away from the pallet'), flCarrierEntry('big casting for the gantry mill', { text: 'on a pallet in parking bay 1' }).text])`));
    assert.deepEqual(r, ['Forklift: backing away from the skid', 'Forklift: backing away from the pallet', 'on a skid in parking bay 1']);
  });
});
