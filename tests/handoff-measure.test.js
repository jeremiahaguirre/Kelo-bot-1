'use strict';
// Where his hands go on a thing he picks up or sets down (js/kelo-handoff.js), BUG-173: to the thing itself, not to its model's origin, at
// its real height whatever scale it is drawn at; a cello lies on its back, never on its strings.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const src = fs.readFileSync(path.join(__dirname, '../js/kelo-handoff.js'), 'utf8');
const scene = new THREE.Scene(), keloGroup = new THREE.Group(), state = { botAltitudeY: 0 };
scene.add(keloGroup);
const H = new Function('THREE', 'scene', 'keloGroup', 'state', 'smoothstep', 'keloPalmLocal', 'keloLeftHand', 'keloRightHand', `${src}\n; return { keloHand, keloHandoffMeasure, keloHandoffSides, keloHandoffDown, _hoL, _hoR };`)(
  THREE, scene, keloGroup, state, x => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, (h, out) => out.set(0, 1, 0.5), {}, {});
const thing = (name, k) => { const o = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.2)); m.position.set(0.15, 0.35, 0.02); o.add(m); o.scale.setScalar(k); o.userData.itemName = name; scene.add(o); return o; };

test('his palms go to both sides of its middle, level with its real height, at any scale', () => {
  for (const k of [1, 1.6]) {
    const o = thing('A watering can', k);
    o.position.set(0, 0, 0.6); o.updateMatrixWorld(true);
    H.keloHandoffSides(o, 0.1, 1);
    assert.ok(Math.abs((H._hoL.x + H._hoR.x) / 2 - 0.15 * k) < 1e-6, `middle ${(H._hoL.x + H._hoR.x) / 2} at scale ${k}`);
    assert.ok(Math.abs(H._hoL.y - (0.1 + 0.5 * 0.45) * k) < 1e-6, `height ${H._hoL.y} at scale ${k}`);
  }
});

test('a thing whose origin is not at its bottom: its bottom and height at any scale', () => {
  for (const k of [1, 1.6]) {
    const o = thing('A box', k), u = H.keloHandoffMeasure(o);
    assert.ok(Math.abs(u.hoBottom * o.scale.y - 0.1 * k) < 1e-6 && Math.abs(u.hoH * o.scale.y - 0.5 * k) < 1e-6);
  }
});

test('a cello and a guitar lie on their back; a flag pole as before', () => {
  const up = n => {
    const o = thing(n, 1), u = H.keloHandoffMeasure(o);
    u.hoH = 2; u.hoW = 0.4;
    keloGroup.attach(o); H.keloHand.down = null; H.keloHandoffDown(o, {});
    const q = H.keloHand.down.qEnd; H.keloHand.down = null;
    return new THREE.Vector3(0, 0, 1).applyQuaternion(q).y;
  };
  assert.ok(up('A cello') > 0.99 && up('An acoustic guitar') > 0.99);
  assert.ok(up('A flag pole') < -0.99);
});

test('something as high as his knee, set down on the ground: in a half squat by its upper half, its near side clear of him (his head was in the Mushroom Dome)', () => {
  const o = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 1)); m.position.y = 0.45; o.add(m); keloGroup.add(o); o.position.set(0, 1, 0.8);
  H.keloHand.down = null; H.keloHandoffDown(o, {}); const D = H.keloHand.down; assert.ok(D.upper); assert.ok(D.to.z - 0.5 > 0.3, 'its near side at ' + (D.to.z - 0.5));
  D.t = D.contact; H.keloHandoffSides(o, D.contact, D.t, D.to, o.userData); assert.ok(H._hoL.y > 0.5, 'his hands at ' + H._hoL.y); D.t = 0; H.keloHandoffSides(o, D.contact, 0, D.to, o.userData); assert.ok(Math.abs(H._hoL.y - 0.9 * 0.45) < 1e-6); H.keloHand.down = null; keloGroup.remove(o);
});
