'use strict';
// The hens (js/hens.js) lived through in the coop's own frame, without a picture: they keep to the floor, off the nests, the pans and each other's place, go from him, come in at
// night one a place on the roosts, and out again in the morning. And the model: every corner hangs on bones it has, the rooster is the same skin.
const { describe, it } = require('node:test'); const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { ctx, run } = require('./bundle-sandbox.js').loadBundle(); ctx.THREE = require('three');
const buf = fs.readFileSync(path.join(__dirname, '../assets/models/animals/laying-hen.glb')), n = buf.readUInt32LE(12), file = JSON.parse(buf.subarray(20, 20 + n)); ctx.RIG = JSON.stringify(file.nodes.find(q => q.name === 'rig').extras);
const r = JSON.parse(run(`(() => {
  let s0 = 11; Math.random = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
  const F = 1.6; farmInFlip = () => 1; farmInAt = (k, x, z) => ({ x: x * F, z: z * F }); farmInLocal = (k, p, o) => { o.x = p.x / F; o.z = p.z / F; return o; }; getAnalyticalGroundHeight = () => 0; farmBuildingMeshes.coop = { position: { x: 0, y: 0, z: 0 } }; farmBarnSolidsHave = () => null;
  farm2Areas = (A => () => A)({ run: { x0: 3.1 * F, x1: 11 * F, z0: -3.5 * F, z1: 3.5 * F } }); let night = false; worldNow = () => ({ isNight: night, hour: night ? 23 : 10 }); farm2HensIndoors = () => night; farm2State = () => ({ flock: { n: 50 } }); farmDayNow = () => 3; farmCoopMade = () => ({ position: { x: 0, y: 0, z: 0 } }); hens.ready = true; farm2V.sprites.clear();
  const X = JSON.parse(RIG); hens.rigs = [henRig(X, false), henRig(X, true)]; const L = []; for (let i = 0; i < 50; i++) { const s = { id: 'hen' + i, kind: 'hen', x: 6, z: 0, h: 0, mode: 'look', t: 1, sc: 1 }; farm2V.sprites.set(s.id, s); L.push(s); }
  const him = { x: 90, z: 90 }; state.botPos = { x: 90, z: 90 }; state.riding = null; const out = { modes: {}, off: 0, in: 0, near: 9, close: 9, jump: 0, reach: 0, foot: 0 }; const dt = 1 / 30;
  const go = (sec, each) => { for (let i = 0; i < sec / dt; i++) { const was = L.map(s => [s.x, s.z, s.y]); hensStep(dt, night); L.forEach((s, j) => { if (was[j][2] != null && s.warm) { const d = Math.hypot(s.x - was[j][0], s.z - was[j][1], s.y - was[j][2]) / F; if (d > out.jump) { out.jump = d; out.jumpBy = s.mode + ' ' + s.lx.toFixed(2) + ',' + s.lz.toFixed(2); } } s.warm = true; out.modes[s.mode] = (out.modes[s.mode] || 0) + 1; if (!(s.lift > 0.01) && !s.hop && s.lx < 2.62 && !henFree(s.lx * 0.96, s.lz * 0.96, 0.2) && !henFree(s.lx, s.lz, 0.2)) { out.off++; out.offAt = [s.lx, s.lz, s.mode]; } }); if (each) each(i); } };
  go(240); out.inside = L.filter(s => s.lx < 2.62).length;
  // a foot that stands does not slide: where it is in the world from one step to the next, in metres
  { const at = (s, b) => { const M = s.rig.M, P = s.rig.K.rest[b], a = b * 12, k = s.rig.size, v = [0, 4, 8].map(o => (M[a + o] * P[0] + M[a + o + 1] * P[1] + M[a + o + 2] * P[2] + M[a + o + 3]) * k), c = Math.cos(s.h), n = Math.sin(s.h); return [s.x / F + v[0] * c + v[2] * n, v[1] - P[1] * k, s.z / F - v[0] * n + v[2] * c]; }; let n = 0, sum = 0, big = 0;
    go(60, i => L.forEach(s => { const q = s.rig || (s.rig = henNew(s)); henMove(q, s, dt); if (s.hop || s.lift > 0.1 || i < 60 || s.mode !== 'walk') { s.pf = null; return; } const f = [at(s, HB.ftL), at(s, HB.ftR)]; if (s.pf) f.forEach((b, j) => { const a = s.pf[j]; if (a[1] < 0.003 && b[1] < 0.003) { const d = Math.hypot(a[0] - b[0], a[2] - b[2]); n++; sum += d; if (d > 0.004) big++; } }); s.pf = f; })); out.slip = { n, mean: sum / n, big: big / n }; }
  { const R = farm2Areas().run, y = { up: 0, bath: 0 }; out.bare = [henBareAt((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2), henBareAt(R.x0 - 1, 0), henBareAt((R.x0 + R.x1) / 2, R.z0 - 1.2), henBareAt(R.x1 + 1.2, 0)]; henBareAt(R.x0 + HEN_YARD.baths[0][0] * (R.x1 - R.x0), R.z0 + HEN_YARD.baths[0][1] * (R.z1 - R.z0), y); out.bath = y.bath; }
  // he walks through the run and stands in the coop
  go(40, i => { const t = i * dt; state.botPos = t < 20 ? { x: (4.6 + t * 0.28) * F, z: Math.sin(t * 0.5) * 2 * F } : { x: (-1.5 + (t - 20) * 0.1) * F, z: 0.2 * F }; if (i > 30 && i % 600 > 60) L.forEach(s => { if (s.lift > 0.1 || s.hop) return; out.near = Math.min(out.near, Math.hypot(s.x - state.botPos.x, s.z - state.botPos.z) / F); }); });
  state.botPos = { x: 90, z: 90 }; night = true; go(200); out.roost = L.filter(s => s.mode === 'roost' && s.lift > 0.6).length; out.slots = new Set(L.map(s => s.slot)).size; out.home = hensHome(); let m = 9; for (let i = 0; i < 50; i++) for (let j = 0; j < i; j++) m = Math.min(m, Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z) / F); out.apart = m; out.left = L.filter(s => !(s.lift > 0.6)).map(s => [s.mode, +s.lx.toFixed(2), +s.lz.toFixed(2)]).slice(0, 5);
  night = false; go(150); out.out = L.filter(s => s.lx > 2.62).length; out.up = L.filter(s => s.slot != null).length;
  // nobody sees them and he is far off: a third of the steps, as much of life
  { let n = 0, t = 0; const was = henStep; henStep = (s, d, ...a) => { n++; t += d; return was(s, d, ...a); }; L.forEach(s => { s.seen = false; s.owed = 0; }); hensStep(dt, night); n = t = 0; for (let i = 0; i < 90; i++) hensStep(dt, night); out.unseen = [n / 90 / 50, t / 90 / 50 / dt]; henStep = was; L.forEach(s => { s.seen = true; }); }
  // how she holds herself: the beak at the ground as she pecks, the feet on it as she stands
  const s = { id: 'hen3', kind: 'hen', x: 0, z: 0, h: 0, mode: 'peck', size: 1 }, R = henNew(s); R.size = 1; let low = 9; for (let i = 0; i < 300; i++) { henMove(R, s, dt); if (i > 60) low = Math.min(low, R.q.beak.y); } out.beak = low; const M = R.M, P = R.K.rest[14], at = 14 * 12; out.foot = M[at + 4] * P[0] + M[at + 5] * P[1] + M[at + 6] * P[2] + M[at + 7] - P[1]; out.nan = R.M.some(v => !Number.isFinite(v));
  return JSON.stringify(out); })()`));
if (process.env.SAY) console.log(r);
describe('the hens', () => {
  it('scratch, peck, preen, eat, drink, lay and walk about by day', () => { for (const k of ['scratch', 'peck', 'preen', 'eat', 'drink', 'nest', 'walk']) assert.ok(r.modes[k] > 0, k); });
  it('none stands in the nests, the pans or the walls, none jumps', () => { assert.equal(r.off, 0, JSON.stringify(r.offAt)); assert.ok(r.jump < 0.125, `${r.jump} ${r.jumpBy}`); });
  it('a foot that stands stays where it stands as she walks and turns', () => { assert.ok(r.slip.n > 5000); assert.ok(r.slip.mean < 0.0003 && r.slip.big < 0.01, JSON.stringify(r.slip)); });
  it('their run is scratched bare to the wire, the meadow outside is not', () => { assert.deepEqual(r.bare, [1, 1, 0, 0]); assert.equal(r.bath, 1); });
  it('they go from him: never nearer than 35 cm', () => assert.ok(r.near > 0.35, String(r.near)));
  it('at night all fifty sit on the roosts, a place each, and the hatch may shut', () => { assert.equal(r.roost, 50, JSON.stringify(r.left)); assert.equal(r.slots, 50); assert.ok(r.home); assert.ok(r.apart > 0.17, String(r.apart)); });
  it('one nobody sees is stepped every third time, for all of that time', () => { assert.ok(r.unseen[0] < 0.42, String(r.unseen)); assert.ok(Math.abs(r.unseen[1] - 1) < 0.05, String(r.unseen)); });
  it('in the morning they come down and out', () => { assert.equal(r.up, 0); assert.ok(r.out >= 35, String(r.out)); });
  it('the beak comes to the ground as she pecks, her feet stand on it', () => { assert.ok(!r.nan); assert.ok(r.beak >= 0 && r.beak < 0.03, String(r.beak)); assert.ok(Math.abs(r.foot) < 0.006, String(r.foot)); });
  it('the file: three bodies of one skin, 7,200, 1,900 and 630 triangles at most, the rooster in the same corners', () => { const T = file.meshes.map(m => file.accessors[m.primitives[0].indices].count / 3); assert.deepEqual(T.map((t, i) => t <= [7200, 1900, 630][i]), [true, true, true], T.join()); for (const m of file.meshes) assert.ok('_CALF' in m.primitives[0].attributes); });
});
