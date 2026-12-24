'use strict';
// PLANE-1: his airplane's wings come off the one model (tools/blender/vehicles/ultralight.py, js/buildmodels.js ultralightWings, js/vehicleglb.js)
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { read, shapes, loose, THREE } = require('./machine-attach.js'), { loadBundle } = require('./bundle-sandbox');
const ROOT = path.join(__dirname, '..'), FILE = path.join(ROOT, 'assets/models/vehicles/ultralight.glb'), { run } = loadBundle();
const parts = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/blender/vehicles/ultralight_parts.json'), 'utf8')).parts;
const drawnBox = p => { const b = new THREE.Box3(), go = (q, m) => { const w = m.clone().multiply(new THREE.Matrix4().fromArray(q.matrix)); for (let i = 0; q.pos && i < q.pos.length; i += 3) b.expandByPoint(new THREE.Vector3(q.pos[i], q.pos[i + 1], q.pos[i + 2]).applyMatrix4(w)); (q.children || []).forEach(c => go(c, w)); }; go(p, new THREE.Matrix4()); return b; };
// (tests/machine-attach.js keeps a file's meshes as plain arrays)
const isPin = o => { for (; o; o = o.parent) if (/^ctl_pin_/.test(o.name)) return true; return false; };   // (as js/vehicleglb.js: the pins are not measured)
const boxOf = node => { const b = new THREE.Box3(), v = new THREE.Vector3(); node.traverse(o => (isPin(o) ? [] : o.prims || []).forEach(({ P }) => { for (let i = 0; i < P.length; i += 3) b.expandByPoint(v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(o.matrixWorld)); })); assert.ok(!b.isEmpty(), node.name); return b; };

describe('the airplane\'s wings', () => {
  it('nothing on the airplane hangs in the air', () => { const L = loose(shapes(read(FILE))); assert.equal(L.length, 0, L.map(l => `${l.name} at ${l.at} cm`).join('; ')); });
  it('every piece is within 5 cm of its drawn one, or the game drops the whole file', () => {
    const r = read(FILE); r.updateMatrixWorld(true);
    for (const [sub, list] of Object.entries(parts)) list.forEach((p, i) => {
      const a = drawnBox(p); if (a.isEmpty()) return;
      if (sub === 'covering' && i === 2) a.max.y = 1.73;      // (the skylight, a child of the window)
      const d = a.getCenter(new THREE.Vector3()).distanceTo(boxOf(r.getObjectByName(`${sub}_${i}`)).getCenter(new THREE.Vector3()));
      assert.ok(d < 0.05, `${sub}_${i} ${d.toFixed(3)} m off`);
    });
  });
  it('each wing is held by two spar pins and two strut pins, each on a node that comes off with it', () => {
    const r = read(FILE); r.updateMatrixWorld(true);
    for (const [n, s] of [['L', -1], ['R', 1]]) for (const i of [1, 2, 3, 4]) {
      const g = r.getObjectByName(`ctl_pin_${n}${i}`), p = g.getWorldPosition(new THREE.Vector3());
      assert.match(g.parent.name, /^wings_/); assert.equal(Math.sign(p.z), s); assert.ok(Math.abs(Math.abs(p.z) - (i < 3 ? 0.352 : 0.39)) < 0.03, `${g.name} at ${p.z}`);
    }
  });
  it('the rear spar pin has a pull handle down to where he reaches it from the floor, clear of the cabin and the wing', () => {
    const r = read(FILE); r.updateMatrixWorld(true);
    for (const [n, s] of [['L', -1], ['R', 1]]) {
      const b = new THREE.Box3(), v = new THREE.Vector3(); r.getObjectByName(`ctl_pin_${n}2`).traverse(o => (o.prims || []).forEach(({ P }) => { for (let i = 0; i < P.length; i += 3) b.expandByPoint(v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(o.matrixWorld)); }));
      assert.ok(b.min.y > 1.34 && b.min.y < 1.37, `down to ${b.min.y}`); assert.ok((s > 0 ? b.max.z : -b.min.z) < 0.42);
    }
  });
  it('with a wing off nothing of the body reaches out where the wing was, and the wing\'s own pieces all go with it', () => {
    const r = read(FILE); r.updateMatrixWorld(true);
    const wing = k => new Set([...parts.wings.map((p, i) => i).filter(i => i % 2 === k).map(i => 'wings_' + i), 'covering_' + (10 + k), 'covering_' + (12 + k), 'fuel_' + k, 'electrical_' + (2 + k), ...(k ? [] : ['instruments_5'])]);
    const all = [wing(0), wing(1)];
    for (const [sub, list] of Object.entries(parts)) list.forEach((p, i) => {
      const n = `${sub}_${i}`, b = boxOf(r.getObjectByName(n));
      if (all[0].has(n)) assert.ok(b.max.z < -0.3, n); else if (all[1].has(n)) assert.ok(b.min.z > 0.3, n);
      else if (b.max.y > 1.45 && b.max.x > -1) assert.ok(b.max.z < 0.41 && b.min.z > -0.41, `${n} stays, out to ${b.max.z.toFixed(2)}`);
    });
    const src = run('String(ultralightWings)'); for (const x of ['P.covering[10 + k]', 'P.covering[12 + k]', 'P.fuel[k]', 'P.electrical[2 + k]']) assert.ok(src.includes(x), x);
  });
  it('its drawn blades are hung on a level propeller, however he left it (after a reload they stood level for good)', () => {
    const r = JSON.parse(run(`(() => { const keep = vglbHangStaged; let seen = null; try { vglbHangStaged = q => { seen = q.userData.prop.rotation.x; return false; };
      const prop = new THREE.Group(), root = { userData: { parts: {}, prop } }; prop.rotation.x = 0.26; vglbApplyStaged(root, 'x', null); return JSON.stringify([seen, prop.rotation.x]); } finally { vglbHangStaged = keep; } })()`));
    assert.ok(Math.abs(r[0] - Math.PI / 2) < 1e-9 && Math.abs(r[1] - 0.26) < 1e-9, String(r));
  });
});
