'use strict';
// BUG-331 and the second pop-check: what he takes, sets down and lies on (js/kelo-handoff.js, js/garage.js, js/lacoast.js, js/latrip.js, js/lastudio.js)
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const smooth = x => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const world = () => {
  const scene = new THREE.Scene(), keloGroup = new THREE.Group(), state = { botAltitudeY: 0 }, indoorTrip = { active: true, path: null, pose: null, pos: { x: 0, y: 0, z: 0 }, rotY: 0 }, keloClip = { cur: null }, now = { t: 1e6 };
  scene.add(keloGroup);
  const H = new Function('THREE', 'scene', 'keloGroup', 'state', 'indoorTrip', 'keloClip', 'Date', 'smoothstep', 'keloPalmLocal', 'keloLeftHand', 'keloRightHand', 'get', `${read('kelo-handoff.js').replace(/\bcarriedObject\b/g, 'get.held')}\n; return { keloHand, KELO_HANDOFF, keloHandoffCan, keloHandoffFrame, _hoReach };`)(
    THREE, scene, keloGroup, state, indoorTrip, keloClip, { now: () => now.t }, smooth, (h, out) => out.set(0, 1, 0.5), {}, {}, world.get = { held: null });
  return { ...H, scene, keloGroup, state, indoorTrip, keloClip, now, get: world.get };
};
const box = () => { const o = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.2)); m.position.y = 0.05; o.add(m); return o; };

test('indoors, with no way left, he can take a thing although he still counts as walking; on his way he cannot', () => {
  const w = world(); w.state.isWalking = true;
  assert.equal(w.keloHandoffCan(), true);
  w.indoorTrip.path = [{}]; assert.equal(w.keloHandoffCan(), false);
  w.indoorTrip.path = null; w.indoorTrip.active = false; assert.equal(w.keloHandoffCan(), false);
});

test('what he set down stays while he is beside it, however long; away from it, it is tidied up', () => {
  const w = world(), o = box(); w.scene.add(o); o.position.set(1, 0, 0);
  w.keloHand.ghosts.push({ obj: o, at: w.now.t }); w.now.t += 10 * w.KELO_HANDOFF.ghostMs;
  w.keloHandoffFrame(0.03); assert.equal(o.parent, w.scene);
  w.keloGroup.position.x = -9; w.keloHandoffFrame(0.03); assert.equal(o.parent, null);
});

test('sitting down with a thing between his palms they stay on it', () => {
  const w = world(), o = box(); w.keloGroup.add(o); o.position.set(0, 1, 0.5); w.get.held = o;
  w.keloHandoffFrame(0.03); assert.equal(w._hoReach.w, 0);
  w.keloClip.cur = { A: { grp: 'seat' }, phase: 'in' };
  for (let i = 0; i < 8; i++) w.keloHandoffFrame(0.03);
  assert.ok(w._hoReach.w > 0.99); assert.ok(Math.abs(w._hoReach.l.x + 0.15) < 0.05 && Math.abs(w._hoReach.r.x - 0.15) < 0.05);
  w.keloClip.cur.phase = 'loop'; for (let i = 0; i < 20; i++) w.keloHandoffFrame(0.03);
  assert.equal(w._hoReach.w, 0);
});

test('a thing on a table he cannot walk straight up to: he goes round to a side he can', async () => {
  const src = cut(read('garage.js'), 'async function garageStepTo', 'const GARAGE_REACH_STEP'), kelo = new THREE.Group(); kelo.position.set(0, 0, 3);
  const run = clear => { const went = []; const f = new Function('THREE', 'keloGroup', 'GARAGE_REACH_STEP', 'routeInsideOrNull', 'garageTurnTo', `${src}; return garageStepTo;`)(THREE, kelo, 0.4, (s, a, b) => (clear(b) ? [b] : null), async () => {});
    const o = box(), site = { group: new THREE.Group() }; return f({ site, walk: async (x, z) => { went.push({ x, z }); }, face() {} }, o).then(() => went); };
  assert.deepEqual((await run(() => true)).map(p => [+p.x.toFixed(2), +p.z.toFixed(2)]), [[0, 0.4]]);      // (straight up to it, as before)
  const [p] = await run(b => b.x > 0.45 && Math.abs(b.z) < 0.3); assert.ok(p, 'from its right side'); assert.ok(p.x - 0.15 <= 0.4 * 1.4 + 0.01, 'within reach of it');
  assert.equal((await run(() => false)).length, 0);
});

test('surfing: the board he carries is the one he lies on and takes home again', () => {
  const s = cut(read('lacoast.js'), 'async function laRentSurfboard', 'async function laGoSurfing');
  assert.match(s, /ride = laBoardAfloat\(\)/); assert.match(s, /const b = ride\.userData\.board; ride = null; carrying = true; laBoardBeside\(b\);/);
  assert.equal((s.match(/laSurfboardModel\(\)/g) || []).length, 1, 'only without a rack to take one from');
  assert.equal(/keloGroup\.add\(ride\)|carryBack/.test(s), false);
});

test('to the validator by the train\'s door he goes up before he holds out his ticket', () => {
  const s = cut(read('latrip.js'), 'async function laBoard(', 'async function laAlight(');
  const m = s.match(/const by = W\(d\.x \+ ([\d.]+), F, side \* \(LA_CAR\.w \/ 2 \+ ([\d.]+)\)\)/); assert.ok(m);
  assert.ok(Math.hypot(1.45 - m[1], m[2] - 0.12) < 0.7, 'an arm from the reader');
  assert.ok(s.indexOf('laWalk([by])') < s.indexOf('setKeloReach(tap)') && /laWalk\(\[out, sill/.test(s));
});

test('the film slate: in a crew member\'s hands all the time, his way in and out walked', async () => {
  const src = cut(read('lastudio.js'), 'function laSlateHold', '// Shared architectural detail for a sound stage'), at = [];
  const { laSlateHold, laSlateGo } = new Function('keloTween', `${src}; return { laSlateHold, laSlateGo };`)(async (ms, f) => { for (let i = 0; i <= 200; i++) { f(i / 200); at.push(slate.position.clone()); assert.ok(Math.hypot(slate.position.x - root.position.x, slate.position.z - root.position.z) < 0.53); } });
  const slate = new THREE.Group(), root = new THREE.Group(); slate.visible = false;
  const B = { slate, turn: 0, home: { x: -4, z: 0, yaw: 0 }, clap: { x: 0, z: 0.5, yaw: 0 }, at: (x, z) => ({ x, z }), who: () => ({ root }) };
  laSlateHold(B, -4, 0, 0); assert.equal(slate.visible, true);
  await laSlateGo(B, 'clap'); assert.ok(Math.abs(slate.position.x) < 1e-6 && Math.abs(slate.position.z - 1.02) < 1e-6);
  await laSlateGo(B, 'home'); assert.equal(slate.visible, true); assert.ok(Math.abs(root.position.x + 4) < 1e-6);
  for (let i = 1; i < at.length; i++) assert.ok(at[i].distanceTo(at[i - 1]) < 0.12 || i === 201);
  assert.equal(/slate\.visible = false;\n\s*await laCaption/.test(read('lastudio.js')), false);
});
