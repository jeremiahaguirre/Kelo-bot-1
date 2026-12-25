'use strict';
// BUG-547: the quarry's shift ended with "machine out of reach". Four causes on the way of the KX308's haul there
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const play = async body => { const { run } = loadBundle(); return JSON.parse(await run(`(async () => { worldObstacles.length = 0; drvBadGround = () => false; const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader' }; vehicleMeshes.rig = { userData: {} };
  const way = (from, goal, room, B) => articAtOnce(articWayJob(V, LL_ARTIC, from, goal, [goal], room, B, 20000)); ${body} })()`)); };

test('the gloves on his hands are in no vehicle\'s way', async () => {
  const r = await play(`const g = { userData: { vsVehicle: true }, parent: null }; return JSON.stringify([vsVehicleMesh({ userData: {}, parent: g }), vsVehicleMesh({ userData: {}, parent: null })]);`);
  assert.deepEqual(r, [true, false]);
  assert.match(fs.readFileSync(path.join(__dirname, '../js/weldgloves.js'), 'utf8'), /g\.group\.userData\.vsVehicle = true;/);
});
test('a rig that stands folded past its limit gets a way, on which it straightens out; it never folds further', async () => {
  const r = await play(`const from = { x: 0, z: 0, h: 0 }, b0 = articBody(V, from), a = 1.03, kz = b0.kp, B = Object.assign({}, b0, { bx: Math.sin(a) * b0.Lt, bz: kz - Math.cos(a) * b0.Lt });
    const w = way(from, { x: 0, z: 140, near: 6 }, () => 2, B); let bx = B.bx, bz = B.bz, max = 0; const f = []; for (const p of w.dense || []) { const s = articOn(B, () => 2, p.x, p.z, p.h, bx, bz, false); bx = s.bx; bz = s.bz; f.push(s.fold); }
    return JSON.stringify({ n: w.length, first: f[0], most: Math.max(...f), last: f[f.length - 1] });`);
  assert.ok(r.n > 0, 'no way'); assert.ok(r.most < 1.03, 'folds to ' + r.most); assert.ok(r.last < 0.3);
});
test('to a place past the planner\'s grid it plans the whole way to where the route leaves the grid', async () => {
  const r = await play(`const goal = { x: PATH_MIN_X - 200, z: -245 }, gate = { x: PATH_MIN_X + 2, z: -140 }; state.botPos = { x: 60, z: -140 }; state.botRotY = -Math.PI / 2;
    findPath = () => [{ x: 0, z: -140 }, gate, { ...goal }]; articGoesJob = function* () { return false; }; articRouteSlow = async () => [];
    articRoom = () => (x, z) => x > PATH_MIN_X - 60 ? 2 : 0; const w = await articWholeWay(V, LL_ARTIC, goal, undefined), e = w && w[w.length - 1];
    return JSON.stringify({ gate: Boolean(w && w.gate), off: e && Math.hypot(e.x - gate.x, e.z - gate.z) });`);
  assert.equal(r.gate, true); assert.ok(r.off <= 11, 'ends ' + r.off + ' u from it');
});
test('it backs out along its tracks only as far as nothing stands behind it now', async () => {
  const r = await play(`vehicleMeshes.rig.userData.llAxle = { x: 0, z: -14 }; const b0 = articBody(V, { x: 0, z: 0, h: 0 }), W = []; for (let d = 0; d <= 16; d += 0.5) W.push({ x: 0, z: -d, h: 0, ax: 0, az: b0.kp - b0.Lt - d, d });
    const end = b0.kp - b0.back[b0.back.length - 1]; let from = -1e9; articRoom = () => (x, z) => z > from ? 2 : 0; const all = articBackClear(V, W); from = end - 5; const some = articBackClear(V, W); from = end + 0.1; return JSON.stringify([all, some, articBackClear(V, W)]);`);
  assert.deepEqual(r, [16, 4.5, 0]);
});
test('a corner of the trailer beside a vehicle that lies behind it does not hold the rig as it drives off; one ahead does', async () => {
  const r = await play(`const box = z => [{ x: 0, z, v: { id: 'ex' } }]; drvInBox = (b, x, z) => Math.hypot(b.x - x, b.z - z) < 3; let L = box(-16); drvOtherVehicles = () => L; const a = drvArticLeaves({ v: { id: "rig" } }, 0, -14, 0); L = box(16); return JSON.stringify([a, drvArticLeaves({ v: { id: "rig" } }, 0, 14, 0)]);`);
  assert.deepEqual(r, [true, false]);
});
