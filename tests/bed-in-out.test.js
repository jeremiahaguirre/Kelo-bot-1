'use strict';
// Into his bed and out of it (js/kelo-clips.js keloBedPose, BUG-281): on its edge first, his legs over the edge raised, his hips never in the
// air over the mattress and no leg through its edge, and no jump on the way.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run, ctx } = loadReal(); ctx.queueMicrotask = () => {};
run('terrainSwapGroup = new THREE.Group(); scene.add(terrainSwapGroup); keloGroup = null; buildKelo1Character3D(); scene.add(keloGroup); buildKeloHouse3D()');
const way = name => JSON.parse(run(`(() => {
  const B = HOUSE.bedLie, top = HOUSE.floorY + 0.64, clip = KELO_CLIPS['${name}'], out = { over: 0, under: 0, step: 0, foot: 0, rows: [] }, V = (o, y = 0) => o.localToWorld(new THREE.Vector3(0, y, 0)); let last = null;
  keloClip.last = new THREE.Vector3(HOUSE.bedSide.x, B.floor, HOUSE.bedSide.z); keloClip.lastRot = { x: 0, y: -Math.PI / 2, z: 0 }; keloClip.bedFrom = null; keloClip.cur = { A: KELO_ACTS.sleep, clip, phase: '${name}' === 'bedIn' ? 'in' : 'out', t: 0 };
  const vals = keloClip.ev, mask = keloClip.em;
  for (let t = 0; t <= clip.d; t += 1 / 30) { mask.fill(0); keloClipSample(clip, t, false, vals, mask); const s = vals[KELO_CLIP_IDX.bed]; keloBedPose(s); keloGroup.updateMatrixWorld(true);
    const p = [V(keloGroup, KELO_LEG_Y), V(keloLeftKnee), V(keloLeftFoot), V(keloRightKnee), V(keloRightFoot)], on = q => q.x < B.edge && q.z < HOUSE.z + 0.28;
    if (on(p[0])) out.over = Math.max(out.over, p[0].y - top);
    for (const [a, b] of [[1, 2], [3, 4]]) for (let i = 0; i <= 10; i++) { const m = p[a].clone().lerp(p[b], i / 10); if (on(m)) out.under = Math.max(out.under, top - m.y); }
    if (s >= 0 && s <= 1) out.foot = Math.max(out.foot, Math.abs(p[2].y - B.floor - (KELO_LEG_Y - KELO_THIGH - KELO_SHIN)));
    if (last) out.step = Math.max(out.step, ...p.map((q, i) => q.distanceTo(last[i]))); last = p; }
  const e = keloGroup.position, r = keloGroup.rotation; out.end = [e.x - B.x, e.y - B.floor, e.z - TOWN_LOCATIONS.bed.z, r.x, r.y]; keloClip.cur = null; return JSON.stringify(out); })()`));
for (const name of ['bedIn', 'bedOut']) it(`${name}: on the mattress, not over it or through it`, () => {
  const r = way(name);
  assert.ok(r.over / 1.6 < 0.2, `hips ${(r.over / 1.6).toFixed(2)} m over the mattress`);
  assert.ok(r.under <= 0, `a shin ${(r.under / 1.6).toFixed(2)} m in the mattress`);
  assert.ok(r.foot < 0.02, `feet off the floor by ${r.foot}`);
  assert.ok(r.step / 1.6 < 0.13, `${(r.step / 1.6).toFixed(2)} m in a frame`);
  const want = name === 'bedIn' ? [0, 0.84, 0, -Math.PI / 2, 0] : null;
  if (want) want.forEach((v, i) => assert.ok(Math.abs(r.end[i] - v) < 0.01, `end ${r.end}`)); else assert.ok(Math.abs(r.end[1]) < 0.03 && Math.abs(r.end[4] - Math.PI / 2) < 0.01, `end ${r.end}`);
});
it('the bed is the one way he goes to sleep in it', () => { assert.equal(run('KELO_ACTS.sleep.in + KELO_ACTS.sleep.out'), 'bedInbedOut'); });
