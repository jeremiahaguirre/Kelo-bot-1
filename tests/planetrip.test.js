'use strict';
// PLANE-1: the airplane's wings off and on by the hangar crane (js/planetrip.js). Seen live: .claude/handoffs/fix-airplane-trailer/wings-live.js
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { read, shapes, loose } = require('./machine-attach.js'), THREE = require('../node_modules/three'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle(), get = x => JSON.parse(run(`JSON.stringify(${x})`));
const STAND = path.join(__dirname, '../assets/models/vehicles/wingstand.glb');

describe('the airplane\'s trip', () => {
  it('a wing turned as the trailer and the stands hold it: leading edge down, underside out, tip forward', () => {
    // (the same turn with the real three.js: the sandbox has only a stand-in)
    const turn = new Function('THREE', `${run('String(planeWingTurn)')}; return planeWingTurn;`)(THREE);
    for (const [n, s] of [['L', -1], ['R', 1]]) {
      const q = turn(n, 1, 1), to = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q);
      assert.ok(to(1, 0, 0).y < -0.999, 'leading edge down'); assert.ok(to(0, -1, 0).z * s > 0.999, 'underside out'); assert.ok(to(0, 0, s).x > 0.999, 'tip forward');
      assert.ok(turn(n, 0, 0).angleTo(new THREE.Quaternion()) < 1e-9);
      for (const k of [0, 0.3, 0.7, 1]) assert.ok(Math.abs(new THREE.Vector3(0, 0, 1).applyQuaternion(turn(n, k, 1 - k)).y) < 1e-6, 'its length stays level all the way round');
    }
  });
  it('the stands are under both cranes, clear of the airplane\'s body and of the hangar\'s walls', () => {
    const S = get('PLANE_STAND'), B = get('workshopAssemblyBay(1)'), H = get('WORKSHOP_HANGAR'), N = get('NORTH_HANGAR'), P = run('PLANE_HALLS.ws.standZ'), Q = run('PLANE_HALLS.north.standZ'), half = 2.4 * 1.6;
    for (const s of [-1, 1]) assert.ok(Math.abs(B.x + s * S.side - H.x) + 0.84 < H.w / 2 && Math.abs(B.x + s * S.side - H.x) < 10.9, 'workshop');
    assert.ok(P - half > H.z - H.d / 2 && P + half < H.z + H.d / 2); assert.ok(Math.abs(Q - N.z) + half < N.d / 2);
    assert.ok(S.side - 0.84 > 2.10, 'clear of the tailplane');
  });
  it('the padded stand holds together and stands on the floor', () => { const L = shapes(read(STAND)); assert.equal(loose(L).length, 0); assert.ok(Math.abs(Math.min(...L.map(s => s.lo[1]))) < 0.004); });
  it('an old save without a trip: both wings are on', () => { assert.deepEqual(get('planeTripNow().wings'), { L: 'on', R: 'on' }); });
});

it('BUG-274: what stands in either hangar stands on its floor, and rolls over the doorway without a step', () => {
  const r = get(`(() => { const H = WORKSHOP_HANGAR, N = NORTH_HANGAR, g = getIslandGroundHeight, line = (x, a, b) => { let m = 0, was = g(x, a); for (let i = 1; i <= 600; i++) { const y = g(x, a + (b - a) * i / 600); m = Math.max(m, Math.abs(y - was) / (Math.abs(b - a) / 600)); was = y; } return m; };
    return { in: [g(H.x, H.z), g(30.4, -16.87), g(N.x, N.z), g(48.5, -129)], ws: line(30.4, -20, -1), rear: line(H.x + H.rearDoor.x, -20, -30), north: line(48.5, -130, -155), back: line(N.x, -120, -108) }; })()`);
  for (const y of r.in) assert.ok(Math.abs(y - 0.17) < 1e-9, String(y));
  for (const k of ['ws', 'rear', 'north', 'back']) assert.ok(r[k] < 0.13, `${k}: slope ${r[k]}`);
});
require('node:test').test('the step stool in his hand is not on the map of what stands in a vehicle\'s way; set down it is', () => {
  const { run } = require('./bundle-sandbox').loadBundle();
  const r = JSON.parse(run(`(() => { const g = new THREE.Group(), s = { g, held: false }, keep = planeMapAgain; let n = 0; planeMapAgain = () => { n++; }; const K = [planeStoolHeldPose]; planeStoolHeldPose = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }); planeStools.test = s; const out = []; try { for (const h of [false, true, true, false]) { s.held = h; planeStoolFrame(); out.push([Boolean(g.userData.vsVehicle), n]); } } finally { delete planeStools.test; planeMapAgain = keep; [planeStoolHeldPose] = K; } return JSON.stringify(out); })()`));
  require('node:assert/strict').deepEqual(r, [[false, 0], [true, 1], [true, 1], [false, 2]]);
});
require('node:test').test('the crane remote he carries is marked as nothing that stands in a vehicle\'s way', () => {
  assert.match(require('fs').readFileSync(require('path').join(__dirname, '../js/workshopbuilding.js'), 'utf8'), /const inHand = wsCraneRemoteMesh\(\);[^]{0,120}inHand\.userData\.vsVehicle = true/);
});

it('the step stool hangs clear of his legs, its top beside his thigh and its feet away from him, whichever way he faces', () => {
  for (const ry of [0, 1.1, -2.4]) {
    const palm = new THREE.Vector3(0.404, 1.065, 0.28), g = new THREE.Group(); g.rotation.y = ry; g.position.set(5, 0.17, -3); g.updateMatrixWorld(true);
    const pose = new Function('THREE', 'keloGroup', 'keloRightHand', 'keloPalmLocal', 'PLANE_STOOL', 'planeHoldV', 'state', `${run('String(planeStoolHeldPose)')}; return planeStoolHeldPose();`)(THREE, g, {}, (h, v) => v.copy(palm), get('PLANE_STOOL'), { a: null, b: null }, { botRotY: ry + 1 });
    const S = get('PLANE_STOOL'); let near = Infinity, low = Infinity;
    for (const x of [-0.32, 0.32]) for (const y of [0, S.up]) for (const z of [-0.24, 0.24]) { const c = g.worldToLocal(new THREE.Vector3(x, y, z).applyQuaternion(pose.q).add(pose.p)); near = Math.min(near, c.x); low = Math.min(low, c.y); }
    assert.ok(near > 0.12 + 0.144 + 0.05, `clear of his thigh: ${near}`); assert.ok(low > 0.3, `off the floor: ${low}`);
  }
});
it('he takes the slings at a stand from the airplane\'s side: to the far side he walked through the wing as it came down', () => {
  const src = run('String(planeSlingSpot)'), spot = (n, b) => {
    const g = new THREE.Group(); g.position.set(n === 'L' ? 36.1 : 24.7, 0.17, -16.6); g.rotation.y = b; g.updateMatrixWorld(true);
    return new Function('THREE', 'planeRoot', 'planeTripV', 'planeStand', 'planeSpot', 'planePoint', `${src}; return planeSlingSpot;`)(THREE, () => null, () => null, () => g)('ws', n, false)[0];
  };
  const b = run('planeStandAt("ws", "L").b');
  assert.ok(Math.abs(spot('L', b).x - 30.4) < 36.1 - 30.4 && Math.abs(spot('R', b).x - 30.4) < 30.4 - 24.7);
});

it('what he has put down is listed where it stands before the map of things in a vehicle\'s way is made anew', () => {
  const seen = [], piece = { isInstancedMesh: false }, w = { userData: {}, updateMatrixWorld() { seen.push('placed'); }, traverse(f) { f(piece); f({}); } };
  const again = new Function('THREE', 'solid', 'solidLookAll', 'vsMap', 'VS_TILE', 'vsKey', `${run('String(planeMapAgain)')}; return planeMapAgain;`)({ Box3: class { setFromObject() { seen.push('box'); return { min: { x: 0, z: 0 }, max: { x: 0, z: 0 } }; } } }, { recs: new Map([[piece, {}]]) }, o => { assert.equal(o, piece); seen.push('listed'); }, { tiles: new Map([['0,0', {}]]), ask: { unshift() { seen.push('asked'); } } }, 8, (i, j) => `${i},${j}`);
  again(w); assert.deepEqual(seen, ['placed', 'listed', 'box', 'asked']);
});
it('the propeller, however a flight left it, is set upright from the side its blade is on, and on the deck he goes there straight', async () => {
  for (const [a, side] of [[0.8, 1], [-0.8, -1], [2.3, -1], [-2.3, 1]]) {
    const prop = { rotation: { x: a } }, trip = {}, walks = [], spots = [];
    const go = new Function('THREE', 'planeTripNow', 'planeRoot', 'planeTripV', 'PLANE_HAUL', 'state', 'planeBodyHall', 'planeHaulNow', 'planeCrane', 'planeWorkAt', 'planeSpot', 'planeWalk', 'planeHaulGaps', 'planeEase', 'planeSaved', 'planeDeckUp', 'planeDeckDown', `${run('String(planeProp)')}; return planeProp;`)(
      THREE, () => trip, () => ({ userData: { prop }, worldToLocal: v => v }), () => null, get('PLANE_HAUL'), { botPos: { x: 2.7, z: -0.5 } }, () => 'trailer', { deck: {} }, {}, async (spot, grip, ms, say, low, during) => { spots.push(spot); during(1); return true; }, (r, x, z) => ({ x, z }), async L => { walks.push(...L); }, [], k => k, () => {}, null, null);
    assert.equal(await go(1), true); assert.equal(trip.prop, 1); assert.deepEqual(walks, spots); assert.equal(Math.sign(spots[0].z), side, `blade at ${a}`);
    const up = Math.cos(prop.rotation.x) > 0 ? 1 : -1; assert.ok(Math.abs(Math.sin(prop.rotation.x) * up * side - Math.sin(get('PLANE_HAUL.lean'))) < 1e-6, 'it leans to his side');
  }
});

it('the half-done trip he is offered to finish is not begun anew when it is over by the time he comes to it', () => {
  const r = get(`(() => { const K = [planeApart, builtAirplane, planeGear, planeMove], calls = []; let apart = true; state.planeTrip = { to: 'ws' };
    planeApart = () => apart; builtAirplane = () => ({}); planeGear = () => true; planeMove = to => { calls.push(to); return true; };
    try { const now = assemblyWork(), late = assemblyWork(); now(); apart = false; delete state.planeTrip.to; const back = late(); return [calls, back]; } finally { [planeApart, builtAirplane, planeGear, planeMove] = K; delete state.planeTrip; } })()`);
  assert.deepEqual(r, [['ws'], false]);
});

it('the crane gets there while he works: his hands do not change over in the middle of it', async () => {
  const crane = { sent: {}, hand: 'r' }, seen = []; let fn = null;
  const work = new Function('state', 'planeCrane', 'renderAllUI', 'planeStepTo', 'keloTween', 'planeDuck', 'planeRemoteHands', 'keloReach', 'setKeloReach', 'planeStay', 'planeHandThere', 'planeHandGap', 'clearKeloReach', `${run('String(planeWorkAt)')}; return planeWorkAt;`)(
    { botRotY: 0, microPose: 'normal' }, crane, () => {}, async () => true, async (ms, f) => { for (const k of [0, 0.5, 1]) { if (k && fn) crane.sent = null; f(k); if (fn) seen.push(fn()); } }, {}, () => ({ l: 'remote', r: 'remote' }), { fn: null }, f => { fn = f; }, () => {}, async () => { seen.push(fn()); }, () => 0, () => { fn = null; });
  await work({ x: 0, z: 0 }, () => ({ x: 0, y: 1, z: 1 }), 900, null);
  assert.ok(seen.length >= 3); for (const h of seen) assert.equal(h.l, 'remote');
});
