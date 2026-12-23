'use strict';
// What floor 2's machines are moved with (assets/models/workshop/machine-mover.glb, tools/blender/workshop/machine_mover.py): the skate,
// the toe jack and the tug at their real sizes, standing on the floor, their moving parts and the marks for his hands there; and the
// jack lifts a machine over a skate.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const b = fs.readFileSync(path.join(__dirname, '../assets/models/workshop/machine-mover.glb'));
const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), at = {}, box = {};
const walk = (i, x, y, z, root) => {
  const n = j.nodes[i], [a, c, d] = n.translation || [0, 0, 0];
  assert.ok(!n.rotation && !n.scale, n.name + ' is not turned or scaled');
  x += a; y += c; z += d; root = root || n.name;
  at[n.name] = [x, y, z];
  if (n.mesh !== undefined) j.meshes[n.mesh].primitives.forEach(p => {
    const q = j.accessors[p.attributes.POSITION], B = box[root] = box[root] || { lo: [9, 9, 9], hi: [-9, -9, -9] };
    [x, y, z].forEach((o, k) => { B.lo[k] = Math.min(B.lo[k], o + q.min[k]); B.hi[k] = Math.max(B.hi[k], o + q.max[k]); });
  });
  (n.children || []).forEach(k => walk(k, x, y, z, root));
};
j.scenes[0].nodes.forEach(i => walk(i, 0, 0, 0, null));
const size = k => box[k].hi.map((v, i) => v - box[k].lo[i]), near = (a, c, tol, what) => assert.ok(Math.abs(a - c) <= tol, `${what}: ${a.toFixed(3)} m, ${c} meant`);

describe('The moving kit', () => {
  it('stands on the floor at its real size', () => {
    for (const k of ['skate', 'toejack', 'tug']) near(box[k].lo[1], 0, 0.001, `${k}'s foot`);
    const [w, h, d] = size('tug');
    near(w, 0.493, 0.493 * 0.05, 'tug width'); near(h, 1.272, 1.272 * 0.05, 'tug height'); near(d, 0.940, 0.940 * 0.05, 'tug length');
    near(size('skate')[1], 0.110, 0.002, 'skate height');
  });
  it('the toe goes under a machine 27 mm off the floor, and its stroke brings that over a skate', () => {
    near(at.mark_toe[1], 0.027, 0.0005, 'toe');
    assert.ok(at.mark_toe[1] + 0.117 > size('skate')[1] + 0.02, 'over the skate with 2 cm to spare');
  });
  it('has its moving parts and marks', () => {
    for (const k of ['skate_pad', 'skate_caster_0', 'skate_caster_1', 'skate_caster_2', 'jack_toe', 'jack_lever', 'tug_wheel_l', 'tug_wheel_r', 'tug_tiller', 'tug_hook',
      'mark_grip_l', 'mark_grip_r', 'mark_lever_grip', 'mark_jack_grip', 'mark_tug_l', 'mark_tug_r', 'mark_hook']) assert.ok(at[k], k);
  });
});
