'use strict';
// Washing the solar panel (js/solarwork.js; Jeremiah, 2026-12-21): the ladder and pole at real size, a ladder that
// touches the roof, feet on its rungs, a brush that reaches the whole panel, and refusals with their reason.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox.js');

const ROOT = path.resolve(__dirname, '..');
const { run } = loadBundle();
run('renderAllUI = () => {}; savePersistentBrainState = () => {}; solarKit.ground = 0;');
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
function box(file, node) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/buildings', file));
  const g = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  const min = [9, 9, 9], max = [-9, -9, -9];
  const walk = (n, on) => {
    on = on || n.name === node;
    if (on && n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) {
      const a = g.accessors[p.attributes.POSITION];
      for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a.min[k] + (n.translation || [0, 0, 0])[k]); max[k] = Math.max(max[k], a.max[k] + (n.translation || [0, 0, 0])[k]); }
    }
    (n.children || []).forEach(c => walk(g.nodes[c], on));
  };
  g.scenes[0].nodes.forEach(i => walk(g.nodes[i], false));
  return { min, max };
}

test('the ladder is a 20 ft extension ladder and the pole a 7 ft one with a 16 in brush', () => {
  for (const [part, w] of [['base', 0.48], ['fly', 0.40]]) {
    const b = box('chore-ladder.glb', part);
    assert.ok(Math.abs(b.max[1] - 3.048) < 0.03, part + ' ' + b.max[1]);
    assert.ok(Math.abs(b.max[0] - b.min[0] - w) < 0.02, part + ' width ' + (b.max[0] - b.min[0]));
  }
  assert.ok(Math.abs(box('chore-brushpole.glb', 'pole').max[1] - run('SOLAR_POLE.len') / 1.6) < 0.01);
  const h = box('chore-brushpole.glb', 'head');
  assert.ok(Math.abs(h.max[0] - h.min[0] - 0.406) < 0.005);
  assert.ok(Math.abs(-h.min[1] - run('SOLAR_POLE.head') / 1.6) < 0.005, 'the bristles\' tips');
});

test('leaned up, the ladder touches the roof\'s edge, reaches past it and stands at a safe slope', () => {
  const r = J(`const a = solarLean(), H = SOLAR_EDGE.y, r = 0.011 * CHORE_U;
    // the back of the rails, at the height of the edge: how far from the edge it is
    const gap = SOLAR_FOOT * Math.cos(a) - H * Math.sin(a) + r;
    const len = (10 + SOLAR_UP) * SOLAR_RUNG;
    return { gap, past: len - Math.hypot(H, SOLAR_FOOT), deg: 90 - a * 180 / Math.PI, top: 10 + SOLAR_UP - SOLAR_TOP };`);
  assert.ok(Math.abs(r.gap) < 0.01, 'gap ' + r.gap);
  assert.ok(r.past > 0.1, 'past ' + r.past);
  assert.ok(r.deg > 70 && r.deg < 77, 'deg ' + r.deg);
  assert.ok(r.top >= 2, 'he keeps off the top two rungs');
});

// (the sandbox's stand-in for a vector has no real lerp)
const LERP = `const lerp = q => { q.lerp = function (b, k) { this.x += (b.x - this.x) * k; this.y += (b.y - this.y) * k; this.z += (b.z - this.z) * k; return this; }; return q; };
  lerp(solarFeetAt.L); lerp(solarFeetAt.R); lerp(solarV);`;
test('on every step of the climb one foot is still on a rung and both legs reach', () => {
  const r = J(LERP + `Object.assign(solarUp.from, { x: HOUSE.x + solarFootX + 0.3, y: 0, z: HOUSE.z + SOLAR_LZ }); solarUp.yaw = 0;
    let far = 0, off = 0; const v = lerp(new THREE.Vector3()), L = [];
    for (let l = 0; l <= SOLAR_TOP; l++) { solarLevel(l, v); L.push({ x: v.x, y: v.y }); }
    for (let p = 0; p <= SOLAR_TOP + 1; p += 0.05) {
      solarUp.p = p; solarClimbPose();
      const A = solarUp.at;
      let best = 9;
      for (const [f, s] of [[solarFeetAt.L, -1], [solarFeetAt.R, 1]]) {
        far = Math.max(far, Math.hypot(f.x - A.x, f.y - A.y - KELO_LEG_Y, f.z - A.z - s * 0.12) - (KELO_THIGH + KELO_SHIN));
        for (const q of L) best = Math.min(best, Math.hypot(f.x - 0.10 - q.x, f.y - KELO_IK.ankle - q.y));
      }
      off = Math.max(off, best);
    }
    return { far, off };`);
  assert.ok(r.far < 0.12, 'a leg too short by ' + r.far);
  assert.ok(r.off < 0.001, 'both feet in the air: ' + r.off);
});

test('the three lanes wash the whole panel, which stands clear of the roof and the skylight', () => {
  const r = J(`solarLoad(); solarKit.dust = { geometry: { attributes: { color: { setW() {}, needsUpdate: false } } } };
    const S = choreState(); S.solar = { at: Date.now(), before: 0, bits: '' }; solarKit.bits.fill(0);
    const before = solarDirt(), uw = HOUSE_SOLAR.w / 2 - 0.13;
    for (const v of SOLAR_LANES) for (let k = 1; k <= 5; k++) solarWash(-uw + 2 * uw * k / 5, v, -uw + 2 * uw * (k - 1) / 5);   // (five slow frames)
    const after = solarDirt(); solarStore(); const n = S.solar.bits.length; solarKit.bits = null; solarLoad(); const again = solarDirt();
    solarKit.dust = null;
    const P = HOUSE_SOLAR;
    return { before, after, again, n, low: P.up - Math.sin(P.tilt) * P.d / 2 - Math.cos(P.tilt) * 0.03, west: P.x - P.w / 2 };`);
  assert.ok(r.before > 0.99 && r.after < 0.01 && r.again < 0.01, JSON.stringify(r));
  assert.ok(r.low > 0.24, 'its low edge is in the roof slab: ' + r.low);
  assert.ok(r.west > -0.6 + 8.4 * 0.55 / 2, 'it runs into the clerestory');
});

test('he refuses in winter, rain and the dark, asks for the kit without one, and a broken save breaks nothing', async () => {
  run("var _s0 = currentSeason, _r0 = isRaining, _d0 = solarDark; currentSeason = () => 'Summer'; isRaining = () => false; solarDark = () => false; state.toolInventory = []; state.requestsToUser = [];");
  assert.equal(run('solarBlocked()'), 'no ladder');
  run("state.toolInventory = ['A roof washing kit']; solarKit.ready = true; choreState().roofKit = 'wall'; choreState().solar = { at: 'x', bits: '%%' }; solarLoad();");
  assert.equal(run('solarBlocked()'), null);
  assert.equal(run("currentSeason = () => 'Winter'; solarBlocked()"), 'frost');
  assert.equal(run("currentSeason = () => 'Summer'; isRaining = () => true; solarBlocked()"), 'rain');
  assert.equal(run('isRaining = () => false; solarDark = () => true; solarBlocked()'), 'dark');
  for (const k of ['frost', 'rain', 'dark', 'clean', 'not ready']) assert.ok(run(`SOLAR_WHY['${k}']`).length > 20, k);
  assert.equal(run("keptInChoreShelter('A roof washing kit')"), true);
  run('currentSeason = _s0; isRaining = _r0; solarDark = _d0; solarKit.ready = false;');
});
