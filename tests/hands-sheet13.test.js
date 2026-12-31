// The five cures of hands sheet 13: the boot, the pods, the crate's bars, the forklift's fists, no solid chips for sparks
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const glb = f => { const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm', f)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
const js = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
function meshes(J, name) { const L = [], go = i => { const o = J.nodes[i]; if (o.mesh !== undefined) L.push(...J.meshes[o.mesh].primitives); (o.children || []).forEach(go); }; go(J.nodes.findIndex(o => o.name === name)); return L; }
test('the rubber boot is a shaped thing in two materials, not a tube on a block', () => {
  const P = meshes(glb('farmhouse_in.glb'), 'tool__boot'), J = glb('farmhouse_in.glb');
  assert.equal(P.length, 2); assert.ok(P.reduce((a, p) => a + J.accessors[p.indices].count / 3, 0) > 800);
});
test('bean pods for his hand and for the crate', () => { const J = glb('packshed.glb'); for (const n of ['tool__beans', 'tool__beanheap']) assert.ok(meshes(J, n).length, n); });
test('the crate says where its bars are, and they are its model\'s', () => {
  const m = /handBars = \{ x: ([\d.]+), y: ([\d.]+) \}/.exec(js('farmpack.js')), py = fs.readFileSync(path.join(__dirname, '../tools/blender/farm/packshed.py'), 'utf8');
  assert.ok(m); assert.ok(py.includes(`(x + s * ${m[1].replace(/^0/, '')}, y + ${m[2].replace(/^0/, '')}, z)`));
});
test('no solid chips fly as sparks where he welds or cuts', () => { for (const f of ['garage.js', 'bikestand.js']) assert.doesNotMatch(js(f), /wsSpray\([^;]*0xff[ab]/, f); });
test('the forklift\'s lever and rim tell his fists which way they run', () => { const s = js('cabcontrols.js'); assert.match(s, /userData\.along = cabAlongLever/); assert.match(s, /userData\.along = cabAlongRim/); });
