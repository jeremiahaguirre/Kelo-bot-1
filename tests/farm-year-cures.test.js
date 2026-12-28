'use strict';
// What a new farm's first year brought up: his legs at the table, the hauler's way past the parked tools, the straw pile's rows
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run, ctx } = loadReal(); ctx.queueMicrotask = () => {};

it('sitting at table, his legs stay on the chair from one bite to the next', () => {
  const r = JSON.parse(run(`(() => {
    const i = KELO_CLIP_IDX.lLegX, want = KELO_ACTS.eat.add.lLegX, out = {}; keloClip.cur = { A: KELO_ACTS.eat, phase: 'loop', clip: KELO_CLIPS.eatBite, t: 0.5, sp: 1 }; keloClip.prev = null;
    keloClipStartPhase(keloClip.cur, 'loop'); out.add = Boolean(keloClip.prev.add && keloClip.prev.add.some(([c, v]) => c === i && v === want));
    keloClip.cur = { A: KELO_ACTS.eat, phase: 'in', clip: KELO_CLIPS.sitDown, t: 1, sp: 1 }; keloClipStartPhase(keloClip.cur, 'loop'); out.fromStanding = keloClip.prev.add; keloClip.cur = keloClip.prev = null; return JSON.stringify(out); })()`));
  assert.deepEqual(r, { add: true, fromStanding: null });
});

for (const site of ['east', 'west']) it(`the livestock hauler's way touches no tool in its place (${site})`, () => {
  const near = JSON.parse(run(`(() => {
    const c = FARM_SITE_CANDIDATES.find(q => q.id === '${site}'); farmState().site = { ...c, y: 1 }; const L = farmHaulLegs(), q = { x: 0, z: 0 }, out = {};
    // (half their width across, and how far they reach behind their hitch, in metres: as they are drawn)
    const T = { disc: [3.8, 3.3], drill: [4.6, 6.1], rake: [3.3, 3.9], tedder: [2.6, 1.8] };
    for (const k in T) { const a = farmImplParkSpot(k), p = farmLocalOf(a.x, a.z); let d = 99; for (const P of [L.into, L.back, farmHaulOutPath(L)]) for (let s = 0, n = farmHaulLen(P); s <= n; s += 0.5) { farmHaulAt(P, s, q); const h = farmLocalOf(q.x, q.z), dx = Math.max(0, Math.abs(h.xm - p.xm) - T[k][0]), dz = Math.max(0, h.dm - p.dm, p.dm - T[k][1] - h.dm); d = Math.min(d, Math.hypot(dx, dz)); } out[k] = +d.toFixed(2); }
    return JSON.stringify(out); })()`));
  for (const k in near) assert.ok(near[k] > 1.3, `${k}: its middle line passes ${near[k]} m off`);
});

it('the straw pile in his way is as many rows long as it is', () => {
  const r = JSON.parse(run(`(() => { const o = []; for (const n of [0, 1, 16, 17, 64, 65, 500]) { farmState().stock.bedding = n * FARM_BALES.strawM3 + 0.01; o.push(farmStrawRows()); } return JSON.stringify(o); })()`));
  assert.deepEqual(r, [0, 1, 1, 2, 4, 5, 8]);
});
