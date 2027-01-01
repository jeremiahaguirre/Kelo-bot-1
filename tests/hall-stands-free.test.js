'use strict';
// Where he stands at a machine of the garage hall is not inside another machine's footprint. Before the MIG cart he stood in the four-post lift's:
// what is drawn there is solid, and from the gloves two steps off he went 27 m round to it, three times in every weld on a frame (BUG-791)
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
it('no machine of the garage hall has its working place inside another one', () => {
  const { run } = loadBundle(), bad = JSON.parse(run(`(() => { const D = garageHallMachineKeys().map(k => (typeof k === 'string' ? WORKSHOP_MACHINES[k] : k)), out = [];
    const S = D.concat(['gearHall', 'glovesWeldG'].map(k => WORKSHOP_MACHINES[k]).filter(d => !D.includes(d)));
    for (const d of S) { const p = machineStand(d); for (const o of S) { if (o === d || !o.size) continue; const a = o.at.ry || 0, x = p.x - o.at.x, z = p.z - o.at.z, lx = x * Math.cos(a) - z * Math.sin(a), lz = x * Math.sin(a) + z * Math.cos(a); if (Math.abs(lx) < o.size.w / 2 && Math.abs(lz) < o.size.d / 2) out.push(d.key + ' in ' + o.key); } }
    return JSON.stringify({ out, n: S.length }); })()`));
  assert.deepEqual(bad.out, []); assert.ok(bad.n > 10, bad.n + ' machines');
});
