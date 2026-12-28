'use strict';
// The well's pump house (assets/models/farm/pumphouse.glb, js/farmpump.js): its size, that nothing in it hangs in the air, that he fits in by the door and at his two places, that the levers are where he takes hold of them, and his way in
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { loadBundle } = require('./bundle-sandbox');
const src = fs.readFileSync(path.join(__dirname, '../js/farmpump.js'), 'utf8'), C = new Function(src.slice(src.indexOf('const FARM_PUMP ='), src.indexOf('const farmPump =')) + 'return FARM_PUMP;')(), R = 0.55 / 1.6, UP = 0.25 / 1.6;
const f = fs.readFileSync(path.join(__dirname, '../assets/models/farm/pumphouse.glb')), J = JSON.parse(f.slice(20, 20 + f.readUInt32LE(12)).toString()), solids = J.scenes[0].extras.solids;
const box = re => { const b = [[9, 9, 9], [-9, -9, -9]]; for (const n of J.nodes) { if (!re.test(n.name) || !n.children) continue; for (const k of n.children) { const q = J.nodes[k]; if (q.mesh === undefined) continue; const s = (q.scale || [1])[0], t = q.translation || [0, 0, 0]; for (const p of J.meshes[q.mesh].primitives) { const a = J.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { b[0][i] = Math.min(b[0][i], a.min[i] / 32767 * s + t[i]); b[1][i] = Math.max(b[1][i], a.max[i] / 32767 * s + t[i]); } } } } return b; };
const gap = (x, z) => Math.min(...solids.map(([a, b, w, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d))));
test('real size: 3 by 3 m on its pad, a door he goes through, a tank of some 300 litres', () => {
  const w = box(/^walls__c_/), a = box(/^(frame|walls|roof)__/), t = box(/^fit__tank$/), d = box(/^door__main$/); assert.ok(Math.abs(w[1][0] - w[0][0] - 3) < 0.05 && Math.abs(w[1][2] - w[0][2] - 3) < 0.05, JSON.stringify(w)); assert.ok(Math.abs(a[0][1]) < 0.02 && a[1][1] > 3 && a[1][1] < 3.5, JSON.stringify(a));
  assert.ok(d[1][1] - d[0][1] > 1.9 && d[1][0] - d[0][0] > 0.85); const r = (t[1][0] - t[0][0]) / 2; assert.ok(Math.PI * r * r * (t[1][1] - t[0][1]) * 1000 > 300 && r < 0.32);
});
test('it all stands on the floor or hangs from the ceiling or the walls', () => {
  for (const n of ['casing', 'tank', 'block', 'bucket', 'drain']) assert.ok(Math.abs(box(new RegExp('^fit__' + n + '$'))[0][1] - UP) < 0.012, n); assert.ok(box(/^fit__pump$/)[0][1] < box(/^fit__block$/)[1][1] + 0.005, 'pump on its block');
  const top = box(/^fit__ceiling$/)[0][1]; assert.ok(box(/^fit__chain$/)[1][1] > top - 0.02, 'the lamp\'s chain'); assert.ok(box(/^fit__chain$/)[0][1] < box(/^fit__heat$/)[1][1], 'and the lamp on it'); for (const n of ['panel', 'timer']) assert.ok(box(new RegExp('^fit__' + n + '$'))[0][0] < -1.39, n); assert.ok(box(/^fit__shelf$/)[1][0] > 1.38); assert.ok(box(/^fit__pipes$/)[0][1] < UP + 0.01, 'the drip lines go into the floor');
});
test('a lever a plot, where he takes hold; the needle on its dial', () => {
  C.valves.x.forEach((x, i) => { const b = box(new RegExp('^door__lever' + i + '$')); assert.ok(Math.abs((b[0][0] + b[1][0]) / 2 - x) < 0.005, String(i)); assert.ok(C.valves.y + UP - C.valves.lever > b[0][1] - 0.02 && C.valves.y + UP - C.valves.lever < b[0][1] + 0.03, 'its end'); }); const n = box(/^door__needle$/); assert.ok(Math.abs((n[0][0] + n[1][0]) / 2 - C.gauge.x) < 0.005 && n[0][1] < C.gauge.y + UP && n[1][1] > C.gauge.y + UP);
});
test('he is clear of everything at his two places and on his way to them', () => {
  const bad = [], see = (n, x, z) => { const g = gap(x, z); if (g < R - 0.005) bad.push(`${n} ${x.toFixed(2)},${z.toFixed(2)} ${g.toFixed(3)}`); }, line = (n, a, b) => { for (let k = 0; k <= 1.001; k += 0.1) see(n, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); };
  const s = [C.stand.x, C.stand.z], i = [C.sill.x, C.sill.z]; line('in', [C.step.x, C.step.z], i); line('valves', i, s); line('back', s, [C.back.x, C.back.z]); line('timer', [C.back.x, C.back.z], C.timer.stand); line('out', C.timer.stand, i); assert.deepEqual(bad, []);
});
test('his way goes by the door; the floor and the camera room are the house\'s; a lever turns a quarter about its own stem', () => {
  const { ctx, run } = loadBundle(); ctx.THREE = require('three');
  const r = JSON.parse(run(`(() => { const F = 1.6; farmSite = () => ({}); farmInFlip = () => 1; farmInAt = (k, x, z) => ({ x: x * F, z: z * F }); farmInLocal = (k, p, o) => { o.x = p.x / F; o.z = p.z / F; return o; }; farmPathInside = (a, b) => [{ x: b.x, z: b.z }]; state.riding = null;
    farmBuildingMeshes.well = { userData: { glb: true }, position: { x: 0, y: 1, z: 0 } }; farmState = () => ({ buildings: { well: { stage: 'done' } } }); farmBuiltAt = k => farmState().buildings[k]; farmObstacleList = [{ pump: true }]; const w = (a, b) => (farmPumpWay(a, b) || []).map(q => [q.x / F, q.z / F]);
    const o = new THREE.Object3D(); farmPumpTurn(o, Math.PI / 2, 0.1, 1.14); o.updateMatrix(); const up = 0.25 / 1.6, at = (x, y) => new THREE.Vector3(x * F, (y + up) * F, 0).applyMatrix4(o.matrix).toArray().map(v => v / F);
    return JSON.stringify({ into: w({ x: 9, z: 9 }, { x: 0, z: -0.96 }), out: w({ x: 0, z: -0.96 }, { x: 9, z: 9 }), past: farmPumpWay({ x: 9, z: 9 }, { x: 20, z: 9 }), floor: farmPumpFloorAt(0, 0), yard: farmPumpFloorAt(0, 5), box: farmPumpViewBox({ x: 0, y: 2, z: 0 }), pin: at(0.1, 1.14), tip: at(0.1, 1.04) }); })()`));
  assert.deepEqual(r.into[0], [0, C.step.z]); assert.deepEqual(r.into[1], [0, C.sill.z]); assert.deepEqual(r.out[0], [0, C.sill.z]); assert.deepEqual(r.out[1], [0, C.step.z]); assert.equal(r.past, null); assert.equal(r.floor, 1.25); assert.equal(r.yard, null); assert.ok(r.box.x1 < 1.5 * 1.6 && r.box.y1 > 4);
  assert.ok(Math.abs(r.pin[0] - 0.1) < 1e-6 && Math.abs(r.pin[1] - 1.14 - UP) < 1e-6); assert.ok(Math.abs(r.tip[0] - 0.2) < 1e-6 && Math.abs(r.tip[1] - 1.14 - UP) < 1e-6, JSON.stringify(r.tip));
});
