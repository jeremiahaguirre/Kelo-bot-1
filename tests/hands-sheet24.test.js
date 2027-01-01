'use strict';
// The dump truck's hydraulic tank with its level gauge (tools/blender/vehicles/dumptruck.py, js/trackservice.js), and the seats he made (js/shopmaker.js)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fn = (src, name) => { const i = src.search(new RegExp('(async )?function ' + name + '\\(')); assert.ok(i >= 0, name); const one = src.slice(i, src.indexOf('\n', i)); return one.trimEnd().endsWith('}') ? one : src.slice(i, src.indexOf('\n    }\n', i) + 6); };

test('the tank has a gauge with oil in it, a filler and a cap, on the side he works at', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles/dumptruck.glb')), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), at = n => { const o = j.nodes.find(q => q.name === n); assert.ok(o, n); return o; };
  const glass = at('mark_hydglass').translation, oil = at('ctl_hydoil'), fill = at('mark_hydfill').translation, cap = at('ctl_hydcap');
  // (metres: on the left, outside the frame's rail at 0.455, under the box at 1.12, clear of the ground)
  for (const p of [glass, oil.translation, fill, cap.translation]) { assert.ok(p[2] < -0.9 && p[2] > -1.2, 'left side ' + p); assert.ok(p[1] > 0.5 && p[1] < 1.1, 'height ' + p); assert.ok(p[0] > -0.8 && p[0] < 0.62, 'between the cab and the wheels ' + p); }
  const mesh = j.nodes[oil.children[0]].mesh, a = j.accessors[j.meshes[mesh].primitives[0].attributes.POSITION];
  assert.ok(Math.abs(a.max[1] - a.min[1] - 0.2) < 0.005 && Math.abs(a.min[1]) < 0.005, 'the oil stands on its own foot, 20 cm when the glass is full');
  assert.ok(oil.translation[1] < glass[1] && oil.translation[1] + 0.2 > glass[1]);
});

test('the oil in the glass: low before the job, none when it is drained, a little over the middle after', () => {
  const src = read('js/trackservice.js'), v = { kind: 'truck', maint: { hydraulics: 95 } };
  const M = new Function('maintService', fn(src, 'hydLevelOf') + '; ' + src.match(/const hydGlassAt = .*/)[0] + '; return { hydLevelOf, hydGlassAt };')(q => q.maint), glass = () => M.hydGlassAt(M.hydLevelOf(v));
  const before = glass(); assert.ok(before > 0.02 && before < 0.2, 'low ' + before);
  v.hydDone = { drained: 1 }; v.maint.hydLevel = 0; assert.equal(glass(), 0);
  v.hydDone.filled = 1; v.maint.hydLevel = 1; const after = glass(); assert.ok(after > 0.5 && after < 0.75, 'right ' + after);
  delete v.hydDone; v.maint.hydraulics = 0; assert.equal(glass(), after, 'and it stays so'); v.maint.hydraulics = 90; assert.ok(glass() < 0.25, 'till it leaks again');
});

test('a seat\'s front edge is found at its own height', () => {
  const src = read('js/shopmaker.js'), edge = new Function('THREE', fn(src, 'makerSeatEdge') + '; return makerSeatEdge;')(THREE);
  const seat = new THREE.Group(); seat.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.68).translate(0, 0.7, 0))); seat.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04).translate(0, 0.2, 0.6)));
  seat.position.set(3, 0.1, -2); seat.rotation.y = 0.8; seat.updateMatrixWorld(true);
  const f = edge(seat, { x: 3, z: -2 }, 0.8, 0.825); assert.ok(f > 0.31 && f < 0.36, String(f)); assert.equal(edge(null, { x: 0, z: 0 }, 0, 1), 0);
});
