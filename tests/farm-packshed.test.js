'use strict';
// The packing shed (assets/models/farm/packshed.glb, js/farmpack.js): real size, his ways in it, what his hands do within his arms, nothing in the doorways' floor
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/farmpack.js'), 'utf8'), S = new Function(src.slice(src.indexOf('const FARM_PACK ='), src.indexOf('const FARM_PACK_LOOK')) + 'return FARM_PACK;')(), R = 0.55 / 1.6, UP = 0.25 / 1.6;
const F = fs.readFileSync(path.join(__dirname, '../assets/models/farm/packshed.glb')), J = JSON.parse(F.slice(20, 20 + F.readUInt32LE(12)).toString()), solids = [...J.scenes[0].extras.solids, ...S.solid];
const box = re => { const b = [[99, 99, 99], [-99, -99, -99]]; for (const o of J.nodes) { if (!re.test(o.name) || !o.children) continue; for (const k of o.children) { const c = J.nodes[k]; if (c.mesh === undefined) continue; const s = c.scale || [1, 1, 1], t = c.translation || [0, 0, 0]; for (const p of J.meshes[c.mesh].primitives) { const a = J.accessors[p.attributes.POSITION], q = a.normalized ? 32767 : 1; for (let i = 0; i < 3; i++) { b[0][i] = Math.min(b[0][i], a.min[i] / q * s[i] + t[i]); b[1][i] = Math.max(b[1][i], a.max[i] / q * s[i] + t[i]); } } } } return b; };
const gap = (x, z) => Math.min(...solids.map(([a, b, w, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d))));
const spots = { sill: S.sill, out: S.out, step: S.step, harvest: S.harvest.at, hopper: S.hopper.at, table: S.table.at, scale: S.scale.at, stack: S.stack.at, old: S.old.at, egg: S.egg.at, lift: S.egg.lift, shelf: S.egg.shelf.at, ...Object.fromEntries(S.ways.map((q, i) => ['way' + i, q])) };
test('10 by 8 m, 3.6 m to the eaves', () => { const w = box(/^walls__c_(front|back|west|east)$/); assert.ok(Math.abs(w[1][0] - w[0][0] - 10) < 0.12 && Math.abs(w[1][2] - w[0][2] - 8) < 0.12 && Math.abs(w[1][1] - UP - 3.6) < 0.05, JSON.stringify(w)); });
test('where he stands and goes is clear', () => assert.deepEqual(Object.entries(spots).filter(([, q]) => gap(...q) < R - 0.005).map(([k, q]) => k + ' ' + gap(...q).toFixed(3)), []));
test('from the door to every place he works at, into the cooler too', () => {
  const P = Object.entries(spots).filter(([k]) => k !== 'step'), free = (a, b) => { const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.05); for (let i = 0; i <= n; i++) if (gap(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < R - 0.005) return false; return true; }, seen = new Set(['sill']), todo = ['sill'];
  while (todo.length) { const a = spots[todo.pop()]; for (const [k, q] of P) if (!seen.has(k) && free(a, q)) { seen.add(k); todo.push(k); } } assert.deepEqual(P.map(p => p[0]).filter(k => !seen.has(k)), []);
});
test('what his hands do lies within his arms: 46 cm from shoulders 1.04 m up', () => {
  const reach = ([x, z], dir, pts) => pts.map(p => Math.min(...[-1, 1].map(s => Math.hypot(x + s * 0.206 - p[0], 1.0375 - p[1], z - p[2])))), C = S.crate, ends = (x, y, z, near) => [-0.205, 0.205].map(k => [x + k, y + C.grip, z + near * C.near]);
  const all = { harvest: reach(S.harvest.at, 1, ends(...S.harvest.from, -1)), hopper: reach(S.hopper.at, -1, ends(...S.hopper.over, 1)), table: reach(S.table.at, -1, ends(S.table.x, S.table.y, S.table.z, 1)), grade: reach(S.table.at, -1, [S.table.pick, S.table.drop]), scale: reach(S.scale.at, -1, ends(S.scale.x, S.scale.y, S.table.z, 1)), stack: reach(S.stack.at, -1, ends(S.stack.at[0], S.stack.y, S.stack.z, 1)), old: reach(S.old.at, -1, ends(S.old.at[0], S.old.y, S.old.z, 1)) };
  assert.deepEqual(Object.entries(all).filter(([, r]) => r.some(v => v > 0.46)).map(([k, r]) => k + ' ' + r.map(v => v.toFixed(3))), []);
});
test('the walls count as outside: siding and trim are drawn from the yard', () => { const n = J.nodes.filter(o => /^walls__c_(front|back|west|east)$/.test(o.name)); assert.ok(n.length >= 4, String(n.length)); });
test('a crate and what is in it are one drawing each', () => { for (const k of ['crate', 'heap']) assert.equal(J.nodes.find(o => o.name === 'tool__' + k).children.length, 1, k); });
test('the egg bench: what his hands do there is within his arms as he leans in, and the things on it lie clear of each other', () => {
  const E = S.egg, far = Object.entries({ take: E.take, lamp: E.lamp, drop: E.drop, rest: E.rest }).map(([k, p]) => [k, Math.min(...[-1, 1].map(s => Math.hypot(E.at[0] - p[0], 1.0375 - p[1], E.at[1] + s * 0.206 - p[2])))]).filter(q => q[1] > 0.57); assert.deepEqual(far, []);
  const L = [['basket', E.basket, 0.11, 0.11], ['box', E.box, 0.05, 0.15], ['empty', E.empty, 0.15, 0.05], ['full', E.full, 0.05, 0.15], ['candler', [-4.43, 0, 1.46], 0.09, 0.12]], hit = []; L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (Math.abs(a[1][0] - b[1][0]) < a[2] + b[2] - 0.001 && Math.abs(a[1][2] - b[1][2]) < a[3] + b[3] - 0.001) hit.push(a[0] + ' ' + b[0]); })); assert.deepEqual(hit, []);
});
test('what he sets down stands upright, whichever way he carried it in', async () => {
  const THREE = await import('three'), a = src.indexOf('const farmPackQ ='), b = src.indexOf('async function farmPackMove('), lie = new Function('THREE', src.slice(a, b) + 'return farmPackLie;')(THREE);
  for (let i = 0; i < 16; i++) { const c = { quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * Math.PI / 8 + 0.1) }, up = new THREE.Vector3(0, 1, 0).applyQuaternion(lie(c, 0)); assert.ok(up.y > 0.999, i + ' ' + up.y); }
});
test('the lens in the shed first, the cartons after: the cartons are drawn all the same (one name stood for both, and the shed\'s every frame failed from then on)', async () => {
  const THREE = await import('three'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
  const out = new Function('THREE', `const FARM_U = 1.6, state = { riding: null, botPos: { x: 0, z: 0 } }, scene = new THREE.Scene(), farmPack = { p: {}, taken: 0 }; let shown = [];
    const farmInLocal = (k, p, o) => Object.assign(o || {}, { x: p.x, z: p.z }), farmPackMade = () => ({ position: { y: 0 } }), farmPackCold = () => false, farmPackAt = (x, z) => ({ x, z }), farmInShow = (o, on) => { o.userData.solidKept = !on; o.visible = on; shown.push([o.name, on]); }, farm2StoreHas = () => 4, farmStock = () => 2, farmInFlip = () => 1;
    ${cut('const FARM_PACK =', 'const FARM_PACK_LOOK')} ${cut('function farmPackViewBox', '// For js/roomsight.js')}
    const farmPackQ = { up: new THREE.Vector3(0, 1, 0) }, farmPackV = (x, y, z, v) => (v || new THREE.Vector3()).set(x, y, z), farmPackGeo = () => [{ geo: new THREE.BoxGeometry(), mat: new THREE.MeshBasicMaterial() }];
    ${cut('function farmPackBoxes', 'function farmPackDraw')}
    const room = farmPackViewBox({ x: 0, y: 1, z: 0 }); farmPackBoxes(true, true); farmPackBoxes(true, true);
    return { room: Boolean(room), kept: farmPackViewBox({ x: 0, y: 1, z: 0 }) === room, count: farmPack.boxes.count, shown };`)(THREE);
  assert.equal(out.room, true); assert.equal(out.kept, true); assert.ok(out.count > 0, String(out.count)); assert.deepEqual(out.shown.at(-1), ['farmPack:boxes', true]);
});
