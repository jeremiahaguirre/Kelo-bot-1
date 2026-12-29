'use strict';

// He gets in and out of a cab on the side his steps are on (js/ownside.js, BUG-666). With no room there he took the other side, where a cab has
// no steps: 14 to 27 cm through its frame and tyres at 19 of the 20 cabs. Now from a place along his own side; about to get out, the machine
// rolls on or back until his side is free.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// A truck 12 u long and 3 wide with its steps 2 u ahead of its middle on its -z side, facing +x at (0, 0) on open ground
const SETUP = `
  worldObstacles = []; var v = { id: 't', name: 'A dump truck', kind: 'truck', x: 0, z: 0, rotY: 0, fuel: 100 }; state.vehicles = [v]; state.riding = null;
  var m = new THREE.Group(); m.userData = { seat: { x: 2, z: -0.5 }, boardX: 2 }; vehicleMeshes.t = m;
  drvSize = () => ({ v, len: 12, half: 1.5, cx: 0, turnR: 7 }); keloCabOf = q => (q === m ? { steps: ['step_1'], side: -1, m, wrap: m, A: { step_1: new THREE.Vector3(2, 0.5, -1.7) }, H: new THREE.Vector3(2, 1, -0.5), hand: {}, model: m } : null); keloDoorOf = () => null;
  vehFramesRunning = () => true; manHardGrid = () => { const g = new Uint8Array(drvTerrain().length); return g; }; drvTerrain = (T => () => T)(new Uint8Array(PATH_COLS * PATH_ROWS)); drvOtherVehicles = () => []; inTownNoVehicles = () => false; vsTogether = () => [{ id: 't' }];
  var rolls = []; tripReverse = async (q, to, s, own, way) => { const e = way.at(1), h = way.at(0.5); rolls.push([+h.x.toFixed(2), +e.x.toFixed(2), +e.z.toFixed(2)]); state.botPos = { x: e.x, z: e.z }; return true; };
  var box = (x, z, hw, hd) => worldObstacles.push({ x, z, hw, hd, rot: 0 }), ride = () => { state.riding = 't'; state.botPos = { x: v.x, z: v.z }; state.botRotY = Math.PI / 2; };
`;
const play = async code => { const { run } = loadBundle(); return JSON.parse(await run(`(async () => { ${SETUP} ${code} })()`)); };

describe('his own side of a cab', () => {
  it('free: the place by his door as before, and nothing rolls', async () => {
    const r = await play(`const p = boardingSpot(v); ride(); const did = await ownSideRoll(v); return JSON.stringify({ p, did, rolls });`);
    assert.ok(Math.abs(r.p.x - 2) < 0.01 && Math.abs(r.p.z + 2.4) < 0.01, JSON.stringify(r)); assert.equal(r.did, false); assert.equal(r.rolls.length, 0);
  });
  it('a post at his door: a place along his own side, not the other side', async () => {
    const r = await play(`box(2, -2.4, 0.1, 0.1); const p = boardingSpot(v); return JSON.stringify({ p, inside: boardingSpotInside(p) });`);
    assert.ok(r.p.z < 0, JSON.stringify(r)); assert.equal(r.inside, false); assert.ok(Math.abs(r.p.x - 2) <= 1.21);
  });
  it('a wall beside him: the machine rolls straight until his side is free, no further than it has to', async () => {
    const r = await play(`box(2, -2.6, 2, 0.4); ride(); const did = await ownSideRoll(v), p = boardingSpot({ ...v, x: state.botPos.x, z: state.botPos.z }); return JSON.stringify({ did, rolls, p, inside: boardingSpotInside(p) });`);
    assert.equal(r.did, true); assert.equal(r.rolls.length, 1); const [half, end, z] = r.rolls[0];
    assert.ok(Math.abs(end) > 1 && Math.abs(end) <= 6, String(end)); assert.ok(Math.abs(half - end / 2) < 0.01, 'evenly off and to a stand'); assert.equal(z, 0);
    assert.ok(r.p.z < 0, JSON.stringify(r.p)); assert.equal(r.inside, false);
  });
  it('something ahead of it: it rolls back instead', async () => {
    const r = await play(`box(2, -2.6, 2, 0.4); box(6.8, 0, 0.3, 1); ride(); await ownSideRoll(v); return JSON.stringify(rolls);`);
    assert.equal(r.length, 1); assert.ok(r[0][1] < -1, JSON.stringify(r));
  });
  it('shut in before and behind as well: it does not move, and he is given a place all the same', async () => {
    const r = await play(`box(0, -2.6, 9, 0.4); box(6.8, 0, 0.3, 1); box(-6.8, 0, 0.3, 1); ride(); const did = await ownSideRoll(v), p = boardingSpot(v); return JSON.stringify({ did, rolls, p, inside: boardingSpotInside(p) });`);
    assert.equal(r.did, false); assert.equal(r.rolls.length, 0); assert.equal(r.inside, false);
  });
  it('with something hitched behind it only rolls on', async () => {
    const r = await play(`vsTogether = () => [{ id: 't' }, { id: 'trailer' }]; box(2, -2.6, 2, 0.4); box(6.8, 0, 0.3, 1); ride(); const did = await ownSideRoll(v); return JSON.stringify({ did, rolls });`);
    assert.equal(r.did, false); assert.equal(r.rolls.length, 0);
  });
});
