'use strict';
// The campfire's log, the grass under what he sets down, his palms on what hangs or stands turned in a shop
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n    }\n', i) + 6); };

test('every card that says he sits has a sitting pose, not the crouch', () => {
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'js')).filter(f => f.endsWith('.js'))) {
    const L = read('js/' + f).split('\n');
    L.forEach((l, i) => { if (/moodTitle = .*\b(Sitting|sits down)\b/.test(l)) assert.ok(!L.slice(Math.max(0, i - 4), i + 5).some(q => /microPose = 'crouch_inspect'/.test(q)), `${f}:${i + 1} ${l.trim().slice(0, 80)}`); });
  }
});
test('the logs lie across the way to the fire, and he sits on one, clear of the ring', () => {
  const src = read('js/pastimes.js'), logs = JSON.parse(src.match(/PASTIME_LOGS = (\[\[.*?\]\]), /)[1]);
  assert.match(src, /seat\.rotation\.set\(0, Math\.atan2\(x, z\), Math\.PI \/ 2\)/);
  for (const [x, z] of logs) {
    const m = new THREE.Object3D(); m.rotation.set(0, Math.atan2(x, z), Math.PI / 2); const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion);
    assert.ok(Math.abs(axis.x * x + axis.z * z) < 1e-6, 'it pointed at the fire');
    const seat = new Function('state', 'PASTIME_SPOTS', 'PASTIME_LOGS', 'PASTIME_LOG', 'getAnalyticalGroundHeight', fn(src, 'pastimeLogSeat') + '; return pastimeLogSeat();')({ botPos: { x: x * 2, z: z * 2 } }, { campfire: { x: 0, z: 0 } }, logs, { r: 0.32, w: 1.25 }, () => 0);
    assert.ok(Math.hypot(seat.sit.x - x, seat.sit.z - z) < 0.1, 'the nearer log'); assert.ok(Math.hypot(seat.stand.x, seat.stand.z) > 1.2, 'not in the ring'); assert.ok(Math.abs(seat.y - 0.62) < 1e-6);
    assert.ok(Math.sin(seat.face) * -x + Math.cos(seat.face) * -z > 0, 'his face to the fire');
  }
});
test('grass and weeds under what he sets down are pressed flat, those beside it stand, and what lies on a bench presses none', () => {
  const src = read('js/scatter.js'), a = src.indexOf('const scatPressed = '), b = src.indexOf('function* scatGrassLay(');
  const mesh = at => { const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), at.length); at.forEach(([x, z], i) => m.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(0.5, 0.4, 0.5)))); return m; };
  const grass = mesh([[10, 5], [10.3, 5.1], [11.2, 5], [10, 6]]), weeds = mesh([[10, 5]]), S = new Function('THREE', 'grassTufts', 'scatFlowers', 'farmFieldMeshes', 'terrainMeshHeightAt', 'getAnalyticalGroundHeight', src.slice(a, b) + '; return { scatPressGrass, scatPressedAt, scatPressed };')(THREE, grass, null, { f: { weeds } }, () => null, () => 0);   // (null: at the farm, off the island's mesh)
  const crate = new THREE.Group(), scene = new THREE.Scene(); crate.add(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.35, 0.48).translate(0, 0.175, 0))); scene.add(crate); const high = (m, i) => m.instanceMatrix.array[i * 16 + 5];
  crate.position.set(10, 1.5, 5); assert.equal(S.scatPressGrass(crate), false); assert.ok(high(grass, 0) > 0.39);
  crate.position.set(10, 0, 5); assert.equal(S.scatPressGrass(crate), true);
  assert.ok(high(grass, 0) < 0.02 && high(grass, 1) < 0.02 && high(weeds, 0) < 0.02); assert.ok(high(grass, 2) > 0.39 && high(grass, 3) > 0.39);
  assert.equal(S.scatPressedAt(10, 5, 0.4) < 0.02, true); assert.equal(S.scatPressedAt(12, 5, 0.4), 0.4);
});
test('how wide a thing is across him as it hangs: a tee edge on is thin, square to him its half', () => {
  const src = read('js/kelo-handoff.js'), f = new Function('THREE', 'const _hoQ = new THREE.Quaternion(), _hoAcross = new THREE.Vector3();' + fn(src, 'keloHandoffAcross') + '; return keloHandoffAcross;')(THREE), o = new THREE.Object3D(), h = new THREE.Vector3(0.48, 0.53, 0.02);
  assert.ok(Math.abs(f(o, h, 1, 0) - 0.32) < 1e-6, 'his arms\' own measure at the most'); o.rotation.y = Math.PI / 2; assert.ok(f(o, h, 1, 0) < 0.03);
  o.rotation.y = Math.PI / 4; assert.ok(f(o, h, 1, 0) * Math.SQRT1_2 / 1.6 < 0.03, 'still on the cloth halfway round');
});
test('a tee is taken by its shoulders, on the cloth', () => {
  const f = new Function('THREE', fn(read('js/lashops.js'), 'laGarmentShoulders') + '; return laGarmentShoulders;')(THREE), n = new THREE.Group(); n.add(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.9, 0.03, 12, 12, 1).translate(0, -0.6, 0)));
  const [a, b] = f(n); assert.ok(a.x < -0.2 && b.x > 0.2); for (const p of [a, b]) assert.ok(p.y < -0.15 && p.y > -0.25, String(p.y));
});
