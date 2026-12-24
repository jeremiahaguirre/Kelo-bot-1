'use strict';
// Floor 1's machines at real size (BUG-344: they were 62 %) by the floor plan .claude/handoffs/fix-machine-looks5/floor-plan.png: each as big as its
// Blender file says (metres, 1.6 units each), none in another, the aisle, the lift's gate and door 4's turning box free.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox'), { read, shapes } = require('./machine-attach');
const KEYS = ['fdm', 'sla', 'dlp', 'msla', 'wash', 'cure', 'waterjet', 'ded', 'lom', 'bandsaw'], U = 1.6;
const { run } = loadBundle();
const D = JSON.parse(run(`JSON.stringify(workshopMachinesOn(1).filter(d => d.at.z > -7.5).map(d => ({ key: d.key, at: d.at, size: d.size, stand: machineStand(d) })))`));
const box = d => { const a = d.at.ry || 0, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = d.size.w * c + d.size.d * s, q = d.size.w * s + d.size.d * c; return { key: d.key, x0: d.at.x - w / 2, x1: d.at.x + w / 2, z0: d.at.z - q / 2, z1: d.at.z + q / 2 }; };
const over = (a, b, e = 0.02) => a.x0 < b.x1 - e && b.x0 < a.x1 - e && a.z0 < b.z1 - e && b.z0 < a.z1 - e;
describe('floor 1 at real size', () => {
  it('each footprint is its file\'s, 1.6 units a metre, within 5 % (what hangs or stands out in front or beside is let be)', () => {
    const LET = { ded: { w: 0.4 }, lom: { w: 0.06, d: 0.05 }, waterjet: { d: 0.2 }, bandsaw: { w: 0.09, d: 0.05 } };   // (metres: the control cabinet, the reel, the foot switch, handles)
    for (const k of KEYS) {
      const S = shapes(read(path.join(__dirname, '../assets/models/workshop/machines', k + '.glb'))), d = D.find(q => q.key === k), ext = i => Math.max(...S.map(s => s.hi[i])) - Math.min(...S.map(s => s.lo[i]));
      [['w', 0], ['d', 2]].forEach(([n, i]) => { const real = ext(i) * U, let_ = ((LET[k] || {})[n] || 0) * U; assert.ok(d.size[n] > (real - let_) * 0.95 && d.size[n] < real * 1.05 + 0.06, `${k} ${n} ${d.size[n]}, file ${real.toFixed(2)}`); });
    }
  });
  it('nothing stands in another machine, in the aisle, before the lift\'s gate or in door 4\'s turning box', () => {
    const B = D.map(box), free = [{ key: 'aisle', x0: -0.45, x1: 1.05, z0: -7.3, z1: 7.3 }, { key: 'lift gate', x0: 1.05, x1: 3.85, z0: 4.5, z1: 6.1 }, { key: 'turning box', x0: 1.13, x1: 7.8, z0: -7.3, z1: -1.9 }, { key: 'robot control', x0: -2.0, x1: -1.0, z0: -4.6, z1: -4.02 }], bad = [];
    B.forEach((a, i) => { B.slice(i + 1).forEach(b => { if (over(a, b)) bad.push(a.key + ' in ' + b.key); }); free.forEach(b => { if (over(a, b)) bad.push(a.key + ' in ' + b.key); }); if (a.x0 < -7.85 || a.x1 > 7.85 || a.z0 < -7.36 || a.z1 > 7.36) bad.push(a.key + ' through a wall'); });
    assert.deepEqual(bad, []);
  });
});
