// He goes into the big barn on foot (js/farminside.js farmBarnSolids): round the parts' own bounds the models bring, while a machine meets the whole box
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { loadReal } = require('./north-real');
const solids = f => { const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm', f)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))).scenes[0].extras.solids; };
const all = ['barn.glb', 'barn_in.glb', 'stalls.glb'].flatMap(solids);
it('door bay, feed alley, cow alleys, every stall, both pens and the north bay are to be reached on foot, the walls and the headlocks are shut', () => {
  const C = 0.1, R = 0.73 / 1.6, free = (x, z) => Math.abs(x) < 12 && Math.abs(z) < 18 && !all.some(q => Math.hypot(Math.max(0, Math.abs(x - q[0]) - q[2]), Math.max(0, Math.abs(z - q[1]) - q[3])) < R);
  const seen = new Set(['0,170']), todo = [[0, 170]]; while (todo.length) { const [i, j] = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (seen.has(k) || !free((i + a) * C, (j + b) * C) || Math.abs(i + a) > 24 && Math.abs(j + b) > 146) continue; seen.add(k); todo.push([i + a, j + b]); } }
  const there = (x, z) => seen.has(Math.round(x / C) + ',' + Math.round(z / C));
  for (const s of [-1, 1]) { assert.ok(there(s * 4.45, 6)); for (let k = 0; k < 6; k++) assert.ok(there(s * 6.9, 11.25 - (k + 0.5) * 1.25), 'stall ' + s + ' ' + k); }
  assert.ok(there(0, 4)); assert.ok(there(-5.5, -4)); assert.ok(there(5.5, -2)); assert.ok(there(3.5, -11)); assert.ok(!there(8.99, 0)); assert.ok(!there(2.55, 9.4));
});
it('the whole barn is in a machine\'s way, planned on foot too, and not in his', () => {
  const { run } = loadReal(), r = JSON.parse(run(`JSON.stringify((() => { const o = { x: 0, z: 0, hw: 14, hd: 24, machines: true }; state.riding = null; const foot = obstacleProbe(o, 0, 0).d === Infinity, plan = drvGrown([o], { x: 0, z: 60 }, { x: 0, z: -60 }, 1)[0], planned = obstacleProbe(plan, 0, 0).d; state.riding = 'v1'; const ride = obstacleProbe(o, 0, 0).d; state.riding = null; return { foot, planned, ride }; })())`));
  assert.equal(r.foot, true); assert.ok(r.planned < 0 && r.ride < 0, JSON.stringify(r));
});
