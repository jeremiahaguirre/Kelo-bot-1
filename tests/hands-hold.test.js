// What he holds is a thing of its own, there where his hands are (BUG-689, Hands and mind #3)
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), js = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
const nodes = f => { const b = fs.readFileSync(path.join(ROOT, 'assets/models/items', f)), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), o = {};
  j.nodes.forEach(n => { if (n.mesh === undefined) return; const lo = [9, 9, 9], hi = [-9, -9, -9]; j.meshes[n.mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } }); o[n.name] = { at: n.translation || [0, 0, 0], lo, hi, size: hi.map((v, i) => v - lo[i]) }; }); return o; };
test('the farm stand: every piece he sets out is a node of the crate, stands on its own foot and inside the crate, at real size', () => {
  const N = nodes('stand-crate.glb'), src = js('farm.js'), list = src.match(/goods: \[([^\]]+)\]/)[1].match(/\w+/g), out = src.match(/out: \{([^}]+)\}/)[1];
  assert.strictEqual(list.length, 6);
  for (const k of list) { const n = N[k]; assert.ok(n, k); assert.ok(out.includes(k + ':'), k + ' has a place on the counter'); assert.ok(Math.abs(n.lo[1]) < 0.003, k + ' foot at ' + n.lo[1]); assert.ok(Math.abs(n.at[0]) + n.size[0] / 2 < 0.25 && Math.abs(n.at[2]) + n.size[2] / 2 < 0.165, k + ' sticks out of the crate'); }
  assert.ok(Math.abs(N.crate.size[0] - 0.5) < 0.01);
});
test('the cup at the café has coffee of its own that sinks, the stirrer is 78 cm long', () => {
  const C = nodes('cafe-cup.glb'), P = nodes('milk-paddle.glb'); assert.ok(C.cup && C.coffee && C.cup.size[1] < 0.075 && C.cup.size[1] > 0.06); assert.ok(Math.abs(P.paddle.size[1] - 0.78) < 0.01);
});
test('a graded fruit is laid in his palm after his arms are placed, not while they are worked out', () => {
  const s = js('farmpack.js'); assert.match(s, /function farmPackPalm\(p, o\) \{ farmPackT\.inPalm = o;/); assert.match(s, /keloEveryFrame\(\(\) => \{ const one = farmPackT\.inPalm/);
});
test('sawing, measuring and sanding at the bench are done with the saw, the rule and the block', () => {
  const s = js('projects.js'); assert.match(s, /tools\.out\('saw'/); assert.match(s, /\['rule', 'block', null\]\[n % passes\.length\]/); assert.match(s, /if \(tools\) tools\.gone\(\);/);
});
