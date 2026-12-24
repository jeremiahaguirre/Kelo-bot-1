// Kelo on the waves (js/lasurfer.js): which wave he takes and where, and a ride reckoned frame by frame on the water of js/lasurf.js
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const THREE = require('three');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const ctx = vm.createContext({ THREE: { ...THREE }, console, Math, performance: { now: () => 0 }, LA_ORIGIN: { x: 12000, z: 0 }, LA_LAYER: 5, LA_CURB: 0.12, LA_BUILDERS: [], window: {}, document: {}, state: {}, laTrip: {} });
const run = code => vm.runInContext(code, ctx);
run(read('js/lamap.js')); run(read('js/lasurf.js')); run(read('js/lasurfer.js'));
// A ride at a skill from the moment the wave has him: { why, secs, along, deep, white } (deep: least deck over water; white: seconds in broken water)
run(`function rideOnce(day, skill, dt = 1 / 30) {
  laSurfNow.day = day; laSurfNow.heights.clear();
  const S = laSurfer; S.Q = new THREE.Quaternion(); S.P = new THREE.Vector3(); S.board = null; S.lean = S.pitch = S.roll = 0;
  let t = 1000, pick = null;
  for (; !pick; t += 0.5) { laSurfStep(t, 1); pick = laSurferPick(8); }
  let w; for (;; t += dt) { laSurfStep(t, 1); w = laSurferWave(pick.n); if (w.D < pick.q + 3) break; }
  S.s = pick.s; S.d = laSurferDOf(pick.s, w.D - 3); S.yaw = laSurferYaw(0.55, -1); S.v = 4.3; S.mode = 'ride'; laSurferBoard(0, true);
  const R = { n: pick.n, t: 0, skill, fallAt: 0 }, s0 = S.s; let white = 0, step = 0, off = 0, why = '';
  for (let i = 0; i < 900 && !why; i++) { t += dt; laSurfStep(t, 1); const a = S.s, b = S.d; why = laSurferRideStep(R, dt); laSurferBoard(dt); step = Math.max(step, Math.hypot(S.s - a, S.d - b) / dt);
    const h = laSurfWater(S.s, laSurfQ(S.s, S.d), {}); if (h.white > 0.3) white += dt; off = Math.max(off, Math.abs(S.y - LA_SEA_Y - h.h - LA_SURFER.plane)); }
  return { why, secs: R.t, along: S.s - s0, white, step, off };
}`);

describe('LA surfer', () => {
  for (const day of [1.8, 2.3, 2.7]) for (const skill of [0, 0.5, 0.95]) it(`rides the open face to its end: day ${day}, skill ${skill}`, () => {
    const r = run(`rideOnce(${day}, ${skill})`), say = JSON.stringify(r);
    assert.equal(r.why, 'out', say);
    assert.ok(r.secs > 5 && r.secs < 18, say);
    assert.ok(r.along > 40, say);
    assert.ok(r.white < 0.5, say);      // ahead of the broken water
    assert.ok(r.step < 16, say);        // (u/s: nothing leaps; 10 m/s)
    assert.ok(r.off < 0.3, say);        // the deck on the water
  });

  it('he sits further out than where the waves he waits for break', () => {
    for (const day of [1.6, 2, 2.4, 2.8]) {
      run(`laSurfNow.day = ${day}; laSurfNow.heights.clear(); laSurfStep(1000, 1)`);
      for (const w of run('laSurfNow.waves')) assert.ok(run(`laSurferOutside() > laSurfBreak(LA_SURFER.sWait, ${w.B0}, ${w.kB}, ${w.B1}, ${w.seed})`), `day ${day}`);
    }
  });
});
