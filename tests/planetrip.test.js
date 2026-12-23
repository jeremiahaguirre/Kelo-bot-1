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
