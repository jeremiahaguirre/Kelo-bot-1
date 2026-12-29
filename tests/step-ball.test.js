'use strict';
// On steps straight over each other he stands on the balls of his feet (js/kelo-cab.js KELO_STEP_BALL): his ankles outside the treads' edge, so that a
// shin passes the step over it, and enough of each foot on the tread. The treads are measured in each vehicle's own model.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), THREE = require('../node_modules/three');
const BALL = Function('return ' + fs.readFileSync(path.join(ROOT, 'js/kelo-cab.js'), 'utf8').match(/const KELO_STEP_BALL = (\{[^}]*\});/)[1])();
const FOOT_IN = 0.17;   // metres his toes reach in from the ankle

// Every corner drawn in the model and its marks, in metres
function read(file) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/vehicles', file + '.glb')), len = b.readUInt32LE(12), g = JSON.parse(b.slice(20, 20 + len)), bin = 28 + len, V = [], marks = {};
  const walk = (i, M) => {
    const n = g.nodes[i], W = M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation || [0, 0, 0])), new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(n.scale || [1, 1, 1]))));
    if (/^mark_step_/.test(n.name || '')) marks[n.name] = new THREE.Vector3().setFromMatrixPosition(W);
    if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) {
      const a = g.accessors[p.attributes.POSITION], v = g.bufferViews[a.bufferView], at = bin + (v.byteOffset || 0) + (a.byteOffset || 0); assert.equal(a.componentType, 5126, file);
      for (let k = 0; k < a.count; k++) { const o = at + k * (v.byteStride || 12); V.push(new THREE.Vector3(b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8)).applyMatrix4(W)); }
    }
    (n.children || []).forEach(c => walk(c, W));
  };
  g.scenes[0].nodes.forEach(i => walk(i, new THREE.Matrix4()));
  return { V, marks };
}

describe('steps climbed on the balls of his feet', () => {
  for (const file of Object.keys(BALL)) it(file, () => {
    const { V, marks } = read(file), names = Object.keys(marks).sort(); assert.ok(names.length >= (/^(forklift|excavator)$/.test(file) ? 1 : 2), file + ' has steps');   // (these two have the one)
    // (the lowest tread can have the body beside it: what counts is the tread over a shin, and each tread his foot is on)
    for (const n of names) {
      const m = marks[n], s = Math.sign(m.z), edge = Math.max(...V.filter(v => Math.abs(v.y - m.y) < 0.03 && Math.abs(v.x - m.x) < 0.3 && Math.abs(v.z - m.z) < 0.14).map(v => v.z * s)), ankle = m.z * s + BALL[file];
      assert.ok(edge - (ankle - FOOT_IN) > 0.08, `${n}: ${((edge - ankle + FOOT_IN) * 100).toFixed(1)} cm of his foot on the tread`);
      assert.ok(ankle - edge > 0.015, `${n}: his ankle is ${((ankle - edge) * 100).toFixed(1)} cm outside the edge`);
    }
  });
});
