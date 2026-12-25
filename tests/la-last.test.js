// LA, the last touches: a thing is taken from the shelf at the height he looks at, he steps back from it facing it, a bodyboard goes back
// standing, and he turns along the bike before he gets on (BUG-484 to 487)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const hw = read('lahollywood.js'), coast = read('lacoast.js');
const cut = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, head); return src.slice(i, src.indexOf('\n    }', i) + 6); };

describe('LA, the last touches', () => {
  it('of two shelves one over the other he takes from the one at the height he looks at (BUG-487)', () => {
    const pick = new Function(cut(hw, 'function laGarmentSlotFor(') + '\nreturn laGarmentSlotFor;')();
    const low = { id: 'ball', x: 1, y: 0.32, z: 2 }, mid = { id: 'ball', x: 1, y: 1.12, z: 2 }, stock = { slots: [low, mid] };
    assert.equal(pick(stock, 'ball', { x: 1, y: 1.47, z: 2 }), mid);
    mid.taken = true; assert.equal(pick(stock, 'ball', { x: 1, y: 1.47, z: 2 }), low);
    assert.equal(pick({ slots: [{ id: 'b', x: 5, y: 0, z: 0 }, { id: 'b', x: 1, y: 0, z: 0 }] }, 'b', { x: 0, z: 0 }).x, 1, 'a point with no height: the nearest');
  });
  it('he steps back from the shelf with his face to it, and is free to turn after it, also when the way is broken off', async () => {
    const run = new Function('indoorTrip', 'tripWalk', cut(hw, 'async function laStepBack(') + '\nreturn laStepBack;');
    const trip = { pos: { x: 0, z: 0 }, rotY: 1.2, back: false, faceFn: null }; let seen = null;
    await run(trip, async () => { seen = [trip.back, trip.faceFn()]; })({ x: 0.6, z: 0 });
    assert.deepEqual(seen, [true, 1.2]); assert.equal(trip.back, false); assert.equal(trip.faceFn, null);
    await assert.rejects(run(trip, async () => { throw new Error('aborted'); })({ x: 0.6, z: 0 }));
    assert.equal(trip.back, false); assert.equal(trip.faceFn, null);
    let walked = false; await run(trip, async () => { walked = true; })({ x: 0.05, z: 0 }); assert.equal(walked, false);
  });
  it('a bodyboard goes back on its own place standing on its tail: no other place is kept for it (BUG-484)', () => {
    const f = cut(hw, 'function laStockReturn(');
    assert.match(f, /stands = \(slot\.kind === 'boogie' \|\| slot\.kind === 'surfboard'\) && !slot\.m/); assert.match(f, /if \(!stands\) slot\.m =/); assert.match(f, /D\.qEnd = /);
  });
  it('Bright Byte: the console and the watch are taken over the long side of their table, 0.3 m in (BUG-486)', () => {
    const M = 1.6;
    for (const id of ['bb-handheld', 'bb-watch', 'bb-drone', 'bb-speaker']) {
      const line = hw.split('\n').find(l => l.includes('faceY') && l.includes(`items: ['${id}']`)), m = line.match(/z: -laM\(([\d.]+)\), faceY: Math\.PI,.*z: -laM\(([\d.]+)\) }, items/);
      assert.ok(m, id); assert.ok((m[2] - m[1]) * M < 1.25 && m[2] - m[1] > 0.7, `${id} ${m[1]} ${m[2]}`);
    }
  });
  it('the cruiser: he sets the saddle first, then turns along the bike, then gets on (BUG-485)', () => {
    const f = cut(coast, 'async function laRentBike('), a = f.indexOf('laCruiseAdjust(bike, LA_CRUISE.fit)'), b = f.indexOf('laFace(Math.atan2(bf.x, bf.z))'), c = f.indexOf("laCruiseStep(bike, 'in', seat)");   // (a leg over it, js/boarding.js)
    assert.ok(a > 0 && a < b && b < c); assert.equal(f.indexOf('laFace(Math.atan2(bf.x, bf.z))', b + 5), -1);
  });
});
