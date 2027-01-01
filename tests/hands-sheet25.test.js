'use strict';
// The level gauges on the hydraulic tanks of the excavator, the bulldozer, the grader and the tow truck (tools/blender/vehicles/look.py hyd_tank), and where he stands to fill and to read them
// (js/trackservice.js hydPlaces), whichever side they are on
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fn = (src, name) => { const i = src.search(new RegExp('(async )?function ' + name + '\\(')); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n    }\n', i) + 6); };
const json = f => { const b = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles', f)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))); };
// (a node's place in the model, metres)
function places(j) {
  const P = {}, go = (i, m) => { const n = j.nodes[i], q = new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation || [0, 0, 0])), new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(n.scale || [1, 1, 1]))).premultiply(m); P[n.name] = { p: new THREE.Vector3().setFromMatrixPosition(q), m: q, n }; (n.children || []).forEach(c => go(c, q)); };
  j.scenes[0].nodes.forEach(i => go(i, new THREE.Matrix4())); return P;
}
// (the way out: the excavator's and the grader's right side, the bulldozer's back, the tow truck's left)
const OUT = { 'excavator.glb': [0, 0, 1], 'grader.glb': [0, 0, 1], 'dozer.glb': [-1, 0, 0], 'wrecker.glb': [0, 0, -1] };

for (const f in OUT) test(f + ': a gauge with oil in it, a filler and a cap on the same side, in his reach from the ground', () => {
  const j = json(f), P = places(j), n = new THREE.Vector3(...OUT[f]);
  for (const k of ['mark_hydglass', 'mark_hydout', 'mark_hydfill', 'ctl_hydoil', 'ctl_hydcap']) assert.ok(P[k], k);
  const g = P.mark_hydglass.p, out = P.mark_hydout.p.clone().sub(g); assert.ok(out.setY(0).normalize().dot(n) > 0.999, 'the way out ' + out.toArray());
  // (1.6 units a metre: his shoulders are at 1.25 m, his hands go up to 1.5)
  assert.ok(g.y > 0.9 && g.y < 1.25, 'the glass at ' + g.y); assert.ok(P.mark_hydfill.p.y > 0.9 && P.mark_hydfill.p.y < 1.4, 'the filler at ' + P.mark_hydfill.p.y);
  assert.ok(Math.abs(P.mark_hydfill.p.clone().sub(g).dot(n)) < 0.08, 'one side');
  // the oil stands on its foot inside the glass, its face a few millimetres behind the glass's, and turns with the side it is on
  const o = P.ctl_hydoil, a = j.accessors[j.meshes[j.nodes[o.n.children[0]].mesh].primitives[0].attributes.POSITION];
  assert.ok(Math.abs(a.max[1] - a.min[1] - 0.2) < 0.005 && Math.abs(a.min[1]) < 0.005); assert.ok(o.p.y < g.y && o.p.y + 0.2 > g.y);
  const front = new THREE.Vector3(0, 0, a.min[2]).applyMatrix4(o.m).sub(g).dot(n); assert.ok(front < 0 && front > -0.01, 'behind the glass by ' + front);
});

test('he stands on the side the gauge is on, clear of what comes out over it, the oil dolly beside him', () => {
  const src = read('js/trackservice.js'), G = new THREE.Vector3(90, 1, -127);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1]]) {
    const n = new THREE.Vector3(nx, 0, nz), g = new THREE.Vector3(86, 2, -126).addScaledVector(n, 1.7), t = new THREE.Vector3(nz, 0, -nx);
    const at = { hydglass: g, hydout: g.clone().addScaledVector(n, 1.6), hydfill: g.clone().addScaledVector(t, 0.3) };
    // (its side is a plane, and over his head something comes out 0.2 further)
    const ray = (m, from, d) => { const s = from.clone().sub(g).dot(n), over = from.y > 2.4 ? 0.2 : 0; return d.dot(n) < -0.99 ? { distance: s - over } : null; };
    const S = {}; new Function('THREE', 'vehicleMeshes', 'hydAt', 'wnBuilt', 'oilRay', 'OIL_DOLLY_BY', fn(src, 'hydPlaces') + '; return hydPlaces;')(THREE, { v: new THREE.Group() }, (v, k) => at[k].clone(), { hall: { position: G } }, ray, 1.08)({ id: 'v' }, S);
    const off = p => new THREE.Vector3(p.x + G.x - g.x, 0, p.z + G.z - g.z), d = off(S.look).dot(n); assert.ok(d >= 0.55 && d <= 0.9, 'from the glass ' + d); assert.ok(d - 0.2 > 0.55, 'his head clear of what is over it');
    assert.ok(off(S.tank).dot(n) > 0.55); assert.ok(off(S.tank.by).dot(n) >= off(S.tank).dot(n) + 0.149, 'the dolly further out'); assert.ok(off(S.tank.by).sub(off(S.tank)).dot(t) > 1, 'and beside him');
    assert.ok(Math.abs(Math.sin(S.tank.by.h) - nx) < 1e-6 && Math.abs(Math.cos(S.tank.by.h) - nz) < 1e-6, 'its bar away from the machine');
  }
});

test('the dump truck\'s drain is in the underside of its own tank', () => {
  const P = places(json('dumptruck.glb')), q = P.mark_hydplug.p, g = P.mark_hydglass.p;
  assert.ok(q.y < g.y - 0.15 && q.z > g.z + 0.2 && q.z < -0.5 && Math.abs(q.x - g.x) < 0.3, q.toArray().join());
});

test('a place the model does not have is null, not an error (the dump truck has no hydout, the grader no hydplug)', () => {
  const src = read('js/trackservice.js'), line = src.match(/function hydAt\(.*/)[0], r = new THREE.Group(); r.userData.anchors = { hydglass: new THREE.Vector3(1, 2, 3) };
  const at = new Function('THREE', 'hydTank', line + '; return hydAt;')(THREE, () => r); assert.equal(at({}, 'hydout'), null); assert.deepEqual(at({}, 'hydglass').toArray(), [1, 2, 3]);
});
