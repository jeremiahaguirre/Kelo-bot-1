'use strict';
// The ground behind the town is no road, but the big trucks' only way west there: with the yard full his bicycle was parked on it, and none got by (BUG-685).
// (Which places shut a way was asked of the planner in the game, every big machine, every overflow place: .claude/handoffs/whole-roads.md)
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { run } = require('./bundle-sandbox').loadBundle();
const ask = q => JSON.parse(run(`JSON.stringify((() => { ${q} })())`));
const FULL = `const full = YARD_SLOTS.map(([x, z], i) => ({ id: 'y' + i, name: 'pickup truck', kind: 'pickup', x, z, rotY: 0 }));`;
describe('the way behind the town stays free (BUG-685)', () => {
  it('no overflow place, one after another till there are no more, reaches into the room of the widest rig, whatever stands there', () => {
    const r = ask(`${FULL} const kinds = Object.keys(PARK_ROOM).filter(k => { const t = VEHICLE_TYPES.find(q => q.kind === k); return t && /^(land|snow)$/.test(t.mode) && !PARK_HEAVY.has(k) && parkingSlotsFor(t, k) === YARD_SLOTS || k === 'pickup' || k === 'bike'; });
      const wide = Math.max(...['truck', 'mixer', 'grader', 'wrecker', 'dozer'].map(k => PARK_ROOM[k][1])) / 2, out = [];
      for (const k of kinds) { const type = VEHICLE_TYPES.find(q => q.kind === k) || { kind: k, mode: 'land' }, others = [...full]; let n = 0, near = 99;
        for (; n < 60; n++) { const [x, z, a] = overflowParkingSlot(YARD_SLOTS, type, others); if (others.some(o => o.x === x && o.z === z)) break; others.push({ id: k + n, name: k, kind: k, x, z, rotY: a || 0 });
          const b = parkRoomBox(PARK_ROOM[k], x, z, a); for (let l = -b.hl; l <= b.hl + 1e-9; l += b.hl / 10) for (const w of [-b.hw, b.hw]) near = Math.min(near, sitePolylineDistance(TOWN_BACK_WAY.pts, b.x + b.ux * l - b.uz * w, b.z + b.uz * l + b.ux * w)); }
        out.push({ k, n, near }); } return { wide, out };`);
    assert.ok(r.out.some(q => q.k === 'bike') && r.out.some(q => q.k === 'pickup'), JSON.stringify(r.out));
    for (const q of r.out) { assert.ok(q.n > 10, `${q.k}: only ${q.n} places`); assert.ok(q.near > r.wide + 0.4, `${q.k} stands ${q.near.toFixed(2)} from the middle of the way, the widest rig needs ${r.wide} each side`); }
  });
  it('the three places that shut it are given to nobody', () => {
    assert.deepEqual(ask(`return [24.8, 35.6, 46.4].map(x => overflowBoxClear(x, -29.8, []));`), [false, false, false]);
  });
  it('in an old save the bicycle stands there still as it loads, does not jump, and he is asked to drive it to its new place', () => {
    const r = ask(`${FULL} const was = [state.vehicles, doWhenFree, state.riding], got = [], v = { id: 'b', name: 'A mountain bike', kind: 'bike', x: 24.8, z: -29.8, rotY: 0 };
      state.riding = null; state.vehicles = [...full, v]; doWhenFree = (f, o) => { got.push(o.key); return true; };
      try { reparkOldVehicles(); const at = [v.x, v.z]; townBackWayClear(); const bay = homeBayFor(v), asked = got.length; Object.assign(v, bay); townBackWayClear();
        return { at, asked, key: got[0], again: got.length - asked, bay: [bay.x, bay.z], on: onTownBackWay(bay.x, bay.z, 1) }; } finally { [state.vehicles, doWhenFree, state.riding] = was; }`);
    assert.deepEqual(r.at, [24.8, -29.8]); assert.equal(r.asked, 1); assert.equal(r.key, 'return-home-b'); assert.equal(r.again, 0, 'asked again in its new place'); assert.equal(r.on, false, 'its new place ' + r.bay);
  });
});
