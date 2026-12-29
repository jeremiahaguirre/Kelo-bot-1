'use strict';
// Out of his bed (js/kelo-clips.js keloBedPose, BUG-281): he sits up, his legs over the edge raised, down on its edge, up: his hips never in
// the air over the mattress, no leg through it, no jump on the way. (Into it: tests/bed-on-mattress.test.js)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run, ctx } = loadReal(); ctx.queueMicrotask = () => {};
run('terrainSwapGroup = new THREE.Group(); scene.add(terrainSwapGroup); keloGroup = null; buildKelo1Character3D(); scene.add(keloGroup); buildKeloHouse3D()');
const way = name => JSON.parse(run(`(() => {
  const B = HOUSE.bedLie, top = HOUSE.floorY + 0.64, clip = KELO_CLIPS['${name}'], out = { over: 0, under: 0, step: 0, foot: 0, rows: [] }, V = (o, y = 0) => o.localToWorld(new THREE.Vector3(0, y, 0)); let last = null;
  keloClip.last = new THREE.Vector3(HOUSE.bedSide.x, B.floor, HOUSE.bedSide.z); keloClip.lastRot = { x: 0, y: -Math.PI / 2, z: 0 }; keloClip.cur = { A: KELO_ACTS.sleep, clip, phase: 'out', t: 0 };
  const vals = keloClip.ev, mask = keloClip.em;
  for (let t = 0; t <= clip.d; t += 1 / 30) { mask.fill(0); keloClipSample(clip, t, false, vals, mask); const s = vals[KELO_CLIP_IDX.bed]; keloBedPose(s); keloGroup.updateMatrixWorld(true);
    const p = [V(keloGroup, KELO_LEG_Y), V(keloLeftKnee), V(keloLeftFoot), V(keloRightKnee), V(keloRightFoot)], on = q => q.x < B.edge && q.z < HOUSE.z + 0.28;
    if (on(p[0])) out.over = Math.max(out.over, p[0].y - top);
    for (const [a, b] of [[1, 2], [3, 4]]) for (let i = 0; i <= 10; i++) { const m = p[a].clone().lerp(p[b], i / 10); if (on(m)) out.under = Math.max(out.under, top - m.y); }
    if (s >= 0 && s <= 1) out.foot = Math.max(out.foot, Math.abs(p[2].y - B.floor - (KELO_LEG_Y - KELO_THIGH - KELO_SHIN)));
    if (last) out.step = Math.max(out.step, ...p.map((q, i) => q.distanceTo(last[i]))); last = p; }
  const e = keloGroup.position, r = keloGroup.rotation; out.end = [e.x - B.x, e.y - B.floor, e.z - TOWN_LOCATIONS.bed.z, r.x, r.y]; keloClip.cur = null; return JSON.stringify(out); })()`));
for (const name of ['wakeBed']) it(`${name}: on the mattress, not over it or through it`, () => {
  const r = way(name);
  assert.ok(r.over / 1.6 < 0.2, `hips ${(r.over / 1.6).toFixed(2)} m over the mattress`);
  assert.ok(r.under <= 0, `a shin ${(r.under / 1.6).toFixed(2)} m in the mattress`);
  assert.ok(r.foot < 0.02, `feet off the floor by ${r.foot}`);
  assert.ok(r.step / 1.6 < 0.13, `${(r.step / 1.6).toFixed(2)} m in a frame`);
  assert.ok(Math.abs(r.end[1]) < 0.03 && Math.abs(r.end[4] - Math.PI / 2) < 0.01, `end ${r.end}`);
});
it('the bed is the one way he gets up out of it', () => { assert.equal(run('KELO_ACTS.sleep.out'), 'wakeBed'); });
// The same way out of a bed that is not his own in town (BUG-665: out of the farmhouse's he was in town for 4.5 seconds)
for (const [name, yaw, edge, side, y] of [['the farmhouse, east site', 0, 0.592, 1, 1.152], ['the farmhouse turned round', Math.PI, 0.592, 1, 1.152], ['the penthouse', Math.PI / 2, 0.872, -1, 1.248]]) it(`${name}: up out of the bed he lies in, on the side he got in, never elsewhere`, () => {
  const r = JSON.parse(run(`(() => { const at = { x: 361.7, y: 40 + ${y}, z: -54.6 }, W = keloBedAt(at, ${yaw}, 40, ${edge}, ${side}), clip = KELO_CLIPS.wakeBed, vals = keloClip.ev, mask = keloClip.em, out = { step: 0, far: 0, shin: 0 }; let last = null, first = null;
    keloClip.last = new THREE.Vector3(at.x, at.y, at.z); keloClip.lastRot = { x: 0, y: 0, z: 0 }; keloClip.cur = { A: KELO_ACTS.sleep, clip, phase: 'out', t: 0 }; const V = (o, q = 0) => o.localToWorld(new THREE.Vector3(0, q, 0)), on = q => ((q.x - W.x) * W.c - (q.z - W.z) * W.s) * W.side < W.edge;
    for (let t = 0; t <= clip.d; t += 1 / 30) { mask.fill(0); keloClipSample(clip, t, false, vals, mask); keloBedPose(vals[KELO_CLIP_IDX.bed]); keloGroup.updateMatrixWorld(true); const p = [V(keloGroup), V(keloGroup, KELO_LEG_Y), V(keloHead)];
      if (!first) first = { d: p[0].distanceTo(at), head: [p[2].x - at.x, p[2].z - at.z] }; out.far = Math.max(out.far, Math.hypot(p[1].x - W.x, p[1].z - W.z)); if (last) out.step = Math.max(out.step, ...p.map((q, i) => q.distanceTo(last[i]))); last = p;
      for (const [a, b] of [[V(keloLeftKnee), V(keloLeftFoot)], [V(keloRightKnee), V(keloRightFoot)]]) for (let i = 0; i <= 10; i++) { const m = a.clone().lerp(b, i / 10); if (on(m)) out.shin = Math.max(out.shin, at.y - 0.2 - m.y); } }
    const f = keloBedFoot(W), face = new THREE.Vector3(0, 0, 1).applyQuaternion(keloGroup.quaternion); out.first = first; out.end = [last[0].x - f.x, last[0].y - 40, last[0].z - f.z, face.x * W.c * W.side - face.z * W.s * W.side, (f.x - W.x) * W.c - (f.z - W.z) * W.s];
    keloClip.cur = null; keloBedAway = null; return JSON.stringify(out); })()`));
  assert.ok(r.first.d < 0.05, `begins where he lies: ${r.first.d}`); assert.ok(Math.abs(r.first.head[0] + Math.sin(yaw) * 2) < 0.4 && Math.abs(r.first.head[1] + Math.cos(yaw) * 2) < 0.4, 'his head on the pillow ' + r.first.head);
  assert.ok(r.far < 2, `${r.far} from the bed`); assert.ok(r.step / 1.6 < 0.16, `${(r.step / 1.6).toFixed(2)} m in a frame`); assert.ok(r.shin <= 0.02, `a shin ${r.shin} in the mattress`);
  assert.ok(Math.hypot(r.end[0], r.end[1], r.end[2]) < 0.05, 'on his feet beside it ' + r.end); assert.ok(r.end[3] > 0.99, 'his back to the bed'); assert.equal(Math.sign(r.end[4]), side);
});
