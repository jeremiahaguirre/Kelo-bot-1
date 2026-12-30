'use strict';
// A birdhouse on its post, laid on the bench, rests on it at both ends: it hung level on the house alone, its post 30 cm in the air
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../js/projects.js'), 'utf8'), cut = h => { const i = src.indexOf(h); assert.ok(i >= 0, h); return src.slice(i, src.indexOf('\n    }', i) + 6); };
const f = new Function('THREE', 'PROJECT_LIES', cut('function projectLayOnBench(') + cut('function projectRestOn(') + 'return projectLayOnBench;')(THREE, 1.2);
const make = up => { const g = new THREE.Group(), box = (w, h, d, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.y = y; g.add(m); }; box(0.15, 2.8, 0.15, 1.4); box(0.6, 0.5, 0.5, up ? 2.8 : 0.3); g.position.set(3, 1.4, -2); return g; };
for (const up of [true, false]) test('both ends of it lie on the bench, the house ' + (up ? 'at its top' : 'at its foot'), () => {
  const g = make(up); assert.equal(f(g), true); g.updateMatrixWorld(true);
  const pts = [], v = new THREE.Vector3(); g.traverse(m => { if (m.isMesh) for (let i = 0; i < m.geometry.attributes.position.count; i++) pts.push(v.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld).clone()); });
  const x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)), low = q => Math.min(...pts.filter(q).map(p => p.y)) - 1.4;
  assert.ok(x1 - x0 > 2.7); assert.ok(Math.abs(low(p => p.x < x0 + 0.9)) < 0.005 && Math.abs(low(p => p.x > x1 - 0.9)) < 0.005, low(p => p.x < x0 + 0.9) + ' ' + low(p => p.x > x1 - 0.9)); assert.ok(Math.min(...pts.map(p => p.y)) > 1.4 - 0.002);
});
