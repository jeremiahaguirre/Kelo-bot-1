'use strict';
// The north building's one lamp goes along with him while he works in there (js/workshopnorth.js wnLampWith, BUG-336): it hung over the next machine the
// moment he set off, and he walked in the dark. Here he walks from machine to machine on each floor and up through the floors, 60 pictures a second.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('north building: the lamp goes along with him', () => {
  it('near him all the way, over the machine when he is there, no jump, the light always the same', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const g = wnBuilt.north, B = NORTH_BUILDING, lamp = g.userData.lamp, was = performance.now, out = [];
      let t = 1000; performance.now = () => t;
      let worst = 0, step = 0, rise = 0, lights = new Set(), last = null;
      const me = (x, z, y) => {
        indoorTrip.pos = { x: g.position.x + x, y: g.position.y + y, z: g.position.z + z }; t += 1000 / 60; wnLampFrame();
        const p = lamp.position; worst = Math.max(worst, Math.hypot(p.x - x, p.z - z)); lights.add(lamp.intensity); rise = Math.max(rise, Math.abs(p.y - y - 4.4));
        if (last) step = Math.max(step, Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z)); last = p.clone();
      };
      const go = (a, b, y0, y1) => { const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z, y1 - y0) / 3.2 * 60)); for (let i = 1; i <= n; i++) me(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, y0 + (y1 - y0) * i / n); };
      indoorTrip.active = true; wnJobTrip.active = true; wnLampAt(null); wnLampWith(1);
      let at = { x: 4.65, z: 15 }, over = [];
      me(at.x, at.z, B.floors[0]); last = null; worst = 0;
      for (const f of [1, 2, 3, 4]) {
        if (f > 1) { const L = northStairGeom().door; go(at, L, B.floors[f - 2], B.floors[f - 2]); go(L, L, B.floors[f - 2], B.floors[f - 1]); at = L; wnLampWith(f); }
        for (const d of northMachinesOn(f).filter(q => q.kind !== 'post').slice(0, 5)) {
          const s = machineStand(d), a = d.size && d.size.d > 4 ? s : d.at;
          wnLampWith(f, a, s); go(at, s, B.floors[f - 1], B.floors[f - 1]); at = s;
          for (let i = 0; i < 240; i++) me(s.x, s.z, B.floors[f - 1]);
          over.push(Math.hypot(lamp.position.x - a.x, lamp.position.z - a.z));
        }
      }
      const n = lights.size; indoorTrip.active = wnJobTrip.active = false; wnLampAt(null); wnLampFrame(); performance.now = was;
      return { worst, step, rise, n, over: Math.max(...over), count: over.length, off: lamp.intensity };
    })())`));
    assert.ok(r.count >= 12, 'machines on all floors: ' + r.count);
    assert.ok(r.worst < 5.2, 'the lamp ' + r.worst.toFixed(2) + ' from him');
    assert.ok(r.step < 0.35, 'a step of ' + r.step.toFixed(2) + ' in one picture');
    assert.ok(r.rise < 0.01 && r.n === 1, 'as high over him and as bright all the way: ' + r.rise + ', ' + r.n);
    assert.ok(r.over < 0.05, 'over the machine at work: ' + r.over.toFixed(3));
    assert.equal(r.off, 0);
  });
});
