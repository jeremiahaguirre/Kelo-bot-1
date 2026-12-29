// Kelo on the waves (js/lasurfer.js): which wave he takes and where, and a ride reckoned frame by frame on the water of js/lasurf.js
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const THREE = require('three');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const ctx = vm.createContext({ THREE: { ...THREE }, console, Math, performance: { now: () => 0 }, LA_ORIGIN: { x: 12000, z: 0 }, LA_LAYER: 5, LA_CURB: 0.12, LA_BUILDERS: [], window: {}, document: {}, state: {}, laTrip: {} });
const run = code => vm.runInContext(code, ctx);
run(read('js/lamap.js')); run(read('js/lasurf.js')); run(read('js/lasurfmark.js')); run(read('js/lasurfer.js'));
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

  it('the board has its skin outside out (the game draws one side only), a full nose and its fins under the tail', () => {
    const b = fs.readFileSync(path.join(ROOT, 'assets/models/items/surfboard.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), bin = b.slice(28 + n), arr = (i, T, k) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], at = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(bin.buffer.slice(at, at + a.count * k * T.BYTES_PER_ELEMENT)); };
    const of = name => { const p = j.meshes[0].primitives.find(q => j.materials[q.material].name === name); return { P: arr(p.attributes.POSITION, Float32Array, 3), I: arr(p.indices, Uint16Array, 1) }; };
    const { P, I } = of('board'); let vol = 0; for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [0, 1, 2].map(k => new THREE.Vector3().fromArray(P, I[i + k] * 3)); vol += a.dot(c.cross(d)) / 6; }
    assert.ok(vol > 0.06 && vol < 0.085, `${(vol * 1000).toFixed(0)} litres`);
    let nose = 0; for (let i = 0; i < P.length; i += 3) if (P[i] > 1.37 - 0.12 && P[i] < 1.37 - 0.04) nose = Math.max(nose, Math.abs(P[i + 2])); assert.ok(nose > 0.08, `10 cm from its tip ${nose} m to either side`);
    const F = of('fin').P; for (let i = 0; i < F.length; i += 3) assert.ok(F[i] < -0.8, 'fins at the tail');
  });

  it('he sits further out than where the waves he waits for break', () => {
    for (const day of [1.6, 2, 2.4, 2.8]) {
      run(`laSurfNow.day = ${day}; laSurfNow.heights.clear(); laSurfStep(1000, 1)`);
      for (const w of run('laSurfNow.waves')) assert.ok(run(`laSurferOutside() > laSurfBreak(LA_SURFER.sWait, ${w.B0}, ${w.kB}, ${w.B1}, ${w.seed})`), `day ${day}`);
    }
  });

  it('the rental and the swim go out on these waves, and an abort leaves nothing of it behind', () => {
    const s = read('js/lacoast.js'), rent = s.slice(s.indexOf('async function laRentSurfboard'), s.indexOf('async function laGoSurfing')), swim = s.slice(s.indexOf('async function laGoSurfing'));
    assert.ok(rent.indexOf('laSurferHomeward()') > 0 && rent.lastIndexOf('laSurferHomeward()', rent.indexOf('walletSpend(')) > rent.indexOf("laGoTo('pacificSurf'"), 'no board is paid for on a sea he will not go out on, nor when he is called home');
    assert.match(read('js/lasurfer.js'), /const laSurferHomeward = \(\) => laCalledHome\(\)[^\n]*laSurferNo\(\)/);
    assert.match(rent, /await laSurfSession\(ride, 3, t0\)/); assert.match(rent, /finally \{[^}]*if \(laSurfer\.on\) laSurferOff\(\)/); assert.match(swim, /await laBodySurfSession\(t0\)/);
    assert.match(read('js/latrip.js'), /laSurferOff\(\);[^\n]*\n\s*if \(typeof laSurfMark !== 'undefined'\) laSurfMarkOff\(\)/);
    let why = ''; run('laSurfLeashOff = () => {}; keloGroup = { rotation: {} }; laSurfer.on = true;'); run('laSurfer').fail = e => { why = e.message; }; run('laSurferOff()'); assert.equal(why, 'aborted'); assert.equal(run('laSurfer.on'), false);
  });

  it('a pose that changes at once does not move him at once', () => {
    run("laSurfer.pose = laSurfPoseOf(LA_SURF_POSES.lie); laSurferEaseFrom(); laSurfer.pose = laSurfPoseOf(LA_SURF_POSES.stand);");
    let last = { ...run('laSurfer.was') }, most = 0; for (let i = 0; i < 60; i++) { const o = run('laSurferEase(1 / 60)'); for (const c of ['lArmX', 'yaw', 'y', 'bodyX', 'rKneeX']) most = Math.max(most, Math.abs(o[c] - last[c])); last = { ...o }; }
    assert.ok(most < 0.2, `${most} in one frame of 60`); assert.ok(Math.abs(last.lArmX - run('LA_SURF_POSES.stand.lArmX')) < 0.05, 'and he gets there');
  });

  it('giving the board out of his hands at the end moves him nowhere', () => {
    run("laSurfNow.day = 2; laSurfStep(1000, 0); Object.assign(laSurfer, { Q: new THREE.Quaternion(), P: new THREE.Vector3(), board: null, swim: false, mode: 'lie', s: 130, d: 5, yaw: 0, lean: 0, pitch: 0, roll: 0, fell: 0 }); laSurfMark.dent = 0; laSurferBoard(0, true)");
    assert.ok(Math.abs(run('laSurfer.P.y') - run('LA_SEA_Y + LA_SURFER.float')) < 1e-6);
  });

  it('the leash is a soft cord: it keeps its length, lies on the water behind him, never stands out of it nor goes through the board', () => {
    const r = JSON.parse(run(`(() => { const S = laSurfer, L = laSurfLeash, out = []; laGroundLocal = () => LA_SEA_Y - 9;   /* (the water is deep there) */
      const F = { len: 3.9, n: 24, w: [], y: [], thick: 0.1 }; for (let i = 0; i <= 24; i++) { F.w.push(0.4 * Math.sqrt(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, i / 24))))); F.y.push(0.1 * Math.pow(i / 12 - 1, 2)); }
      Object.assign(S, { Q: new THREE.Quaternion(), P: new THREE.Vector3(), shape: F }); laSurfNow.k = 0; L.p = null; L.mesh = null;
      for (const v of [0, 1.9, 8]) { let z = 0, high = -9, stretch = 0, inside = 0, far = 0, ms = 0; L.p = null;
        for (let i = 0; i < 600; i++) { z += v / 60; S.P.set(LA_ORIGIN.x, LA_SEA_Y + 0.06, z); const a = new THREE.Vector3(0.1, v > 5 ? 0.12 : 0.3, -1.3).add(S.P), b = new THREE.Vector3(0.07, 0.12, -1.75).add(S.P);
          laSurfLeashStep(S, a, b, 0, -1, 1 / 60); if (i < 300) continue; const p = L.p; far = Math.max(far, 0);
          for (let k = 0; k < L.rings; k++) { const y = p[k * 3 + 1] - S.P.y, dz = p[k * 3 + 2] - S.P.z, dx = p[k * 3] - S.P.x; far = Math.max(far, -dz); if (dz < -2.3) high = Math.max(high, p[k * 3 + 1] - LA_SEA_Y); if (k) stretch = Math.max(stretch, Math.abs(Math.hypot(p[k * 3] - p[k * 3 - 3], p[k * 3 + 1] - p[k * 3 - 2], p[k * 3 + 2] - p[k * 3 - 1]) / (L.long / (L.rings - 1)) - 1));
            const t = dz / F.len + 0.5; if (k > 1 && k < L.rings - 2 && t > 0 && t < 1) { const c = Math.floor(t * 24), g = t * 24 - c, w = F.w[c] + (F.w[c + 1] - F.w[c]) * g, top = F.y[c] + (F.y[c + 1] - F.y[c]) * g; if (Math.abs(dx) < w && y < top - 0.004 && y > top - F.thick + 0.004) inside = Math.max(inside, Math.min(top - y, y - top + F.thick)); } } }
        out.push({ v, high, stretch, inside, far }); }
      L.p = null; S.shape = null; return JSON.stringify(out); })()`));
    if (process.env.SAY) console.log(r);
    for (const x of r) { const say = JSON.stringify(x); assert.ok(x.high < 0.08, say); assert.ok(x.stretch < 0.2, say); assert.ok(x.inside < 0.02, say); }
    assert.ok(r[1].far > 3 && r[2].far > 3, 'it trails behind the tail');
  });

  it('off the board his feet come down on the ground there, not on the water', () => {
    const y = run("Object.assign(laSurfer, { pose: laSurfPoseOf(LA_SURF_POSES.lie), keys: null }); { const k = laSurferKeys([0.2, 'haul'], [0.3, LA_SURF_POSES.beside]); for (let i = 0; i < 40; i++) { laSurferKeyStep(1 / 60); k.y = -0.9; } } laSurfer.pose.y");
    assert.ok(Math.abs(y + 0.9) < 1e-9, `${y}`);
    const s = read('js/lasurfer.js'); assert.equal((s.match(/= laSurferKeys\(/g) || []).length, 2); assert.equal((s.match(/\.y = laSurferBedY\(\) - S\.P\.y; return !S\.keys/g) || []).length, 2);
  });
});
