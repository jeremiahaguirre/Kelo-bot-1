'use strict';
// One post of a fence as his hands do it (js/farmfence.js farmPostWork): both on the driver's own handles, the driver over the post and never through it, all of it where his short
// arms get to. (It hung beside the post, his fists 12 cm off its handles: he can reach 1.49 m up, its grips had to be at 1.7)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox.js');
const { ctx, run } = loadBundle();
ctx.THREE = require('three');
const U = 1.6;

test('the driver over a farm post and a pasture post: on its handles, not through the post, in reach', async () => {
  for (const [h, r] of [[2.1, 0.1], [1.2 * U + 0.05, 0.07 * U]]) {
    ctx.__q = { x: 0, z: 0, nx: 0, nz: 1, from: [-8, 0], h, r, wires: [0.35, 0.85, 1.35, 1.9], post: 1, wire: 2 };
    ctx.__seen = [];
    const done = await run(`(async () => {
      keloGroup = new THREE.Group(); keloGroup.rotation.y = Math.PI; keloGroup.position.set(0, 0, FARM_POST.stand); state.riding = null; state.botPos = { x: 0, z: FARM_POST.stand }; farmGroup = new THREE.Group();
      const tool = new THREE.Group(); tool.scale.setScalar(1.6); tool.userData = { itemName: 'A post driver', realSize: true }; const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 12)); tube.position.set(0, 0.48, -0.05); tool.add(tube);   /* (not on its origin: the real one stands 5 cm off it as well) */ keloGroup.add(tool); tool.position.set(0, 0.25, 0.5); carriedObject = tool;
      farmPostSeen = () => true; getAnalyticalGroundHeight = () => 0; farmStepIn = async p => { state.botPos = { ...p }; return true; }; farmFaceTo = async () => {}; jobToolDown = async () => { carriedObject = null; }; jobLaidFind = () => tool; jobToolPick = async () => { carriedObject = tool; return true; }; keloDoing = () => {}; clearKeloReach = () => {};
      farmPackWork = async (ms, hands) => { for (let i = 0; i <= 200; i++) { const t = ms * i / 200; hands(t); keloGroup.position.set(state.botPos.x, 0, state.botPos.z); const p = hands(t); keloGroup.updateMatrixWorld(true); farmGroup.updateMatrixWorld(true); const post = farmPostNow.group.children[0], top = post.localToWorld(new THREE.Vector3(0, post.geometry.parameters.height, 0)), l = p.l.clone(), r = p.r.clone();
        __seen.push({ has: Boolean(carriedObject), l: l.toArray(), r: r.toArray(), me: keloGroup.position.toArray(), g: carriedObject ? [l, r].map(v => tool.worldToLocal(v.clone()).toArray()) : null, foot: tool.localToWorld(new THREE.Vector3(0, 0, -0.05)).toArray(), top: top.toArray(), lies: post.quaternion.w < 0.999 }); } return true; };
      const ok = await farmPostWork(__q, 48000); return [ok, 'armHold' in tool.userData]; })()`);
    assert.deepEqual([...done], [true, false], 'done, and the driver is his to carry again');
    const with_ = ctx.__seen.filter(s => s.has); assert.ok(with_.length > 500);
    for (const s of with_) {
      for (const [i, side] of [[0, 1], [1, -1]]) { const g = s.g[i]; assert.ok(Math.abs(g[0] - side * 0.213) < 0.002 && g[1] > 0.02 && g[1] < 0.9, 'on its handle: ' + g); }
      const off = Math.hypot(s.foot[0] - s.top[0], s.foot[2] - s.top[2]) / U, mouth = s.foot[1] / U + 0.35, top = s.top[1] / U;
      if (mouth < top - 0.005) assert.ok(off < 0.004 || off > 0.071 + r / U, `its tube through the post: ${off} m beside it, its mouth ${top - mouth} m under the top`);
      if (off < 0.02) assert.ok(top <= mouth + 0.302, 'the post stops at the hammer: ' + (top - mouth));
    }
    // (his head is 20 cm round and 5 to 10 ahead of his feet as he reaches: the hammer case, 9 cm, comes no nearer. Played: 10 cm in his head, 16 % of the time)
    for (const s of with_) if (s.foot[1] > 0.5 * U) assert.ok(Math.hypot(s.foot[0] - s.me[0], s.foot[2] - s.me[2]) > 0.42 * U, 'clear of his face: ' + Math.hypot(s.foot[0] - s.me[0], s.foot[2] - s.me[2]) / U);
    for (const s of ctx.__seen) for (const p of [s.l, s.r]) { assert.ok(p[1] / U < 1.38, 'no higher than he reaches: ' + p[1] / U); assert.ok(p[1] > 0, 'nor in the ground'); }
    assert.ok(ctx.__seen.some(s => s.has && Math.hypot(s.foot[0], s.foot[2]) < 0.01 && s.top[1] - s.foot[1] > 0.6 * U), 'the driver was on the post');
  }
});

test('the tube is wide enough for the thicker post and the handles reach below its mouth (the model itself)', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/items/post-driver.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), bin = 20 + n + 8;
  let low = 1e9, mouthR = 1e9, inside = 1e9;
  for (const m of j.meshes) for (const p of m.primitives) { const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], at = bin + (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || 12;
    for (let i = 0; i < a.count; i++) { const [x, y, z] = [0, 4, 8].map(o => b.readFloatLE(at + i * st + o)); if (Math.abs(x) > 0.18) low = Math.min(low, y); else if (y > 0.345 && y < 0.6) inside = Math.min(inside, Math.hypot(x, z)); if (Math.abs(x) < 0.18 && y < 0.345) mouthR = 0; } }
  assert.ok(low < 0.005, 'its handles go down to its foot: ' + low); assert.ok(mouthR > 0, 'nothing between them below the mouth'); assert.ok(inside > 0.0625, 'a post 12.5 cm thick goes in: ' + inside);
});
