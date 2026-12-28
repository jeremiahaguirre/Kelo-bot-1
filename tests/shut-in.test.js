'use strict';
// BUG-512: his dog slept on its rug, in the only way out from beside his bed; the map of drawn things took it for furniture, and after
// some 7 hours of play (the first night) he was shut in his house for good.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const J = (run, code) => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const START = `state.riding = null; state.botPos = { x: 0, z: -9 }; pathRoadCells = () => new Uint8Array(PATH_COLS * PATH_ROWS); var clock = 1e6; performance.now = () => clock; solidShut.at = -1e9; solidShut.anew = null; solidShut.log = []; solid.loose = null;
  const ring = drawn => Array.from({ length: 48 }, (_, i) => ({ x: Math.cos(i * Math.PI / 24) * 2, z: -9 + Math.sin(i * Math.PI / 24) * 2, r: drawn ? -0.25 : 0.3, ...(drawn ? { drawn: true } : {}) }));
  const put = l => { worldObstacles = l; obstacleVersion++; solidYard.put = l.filter(o => o.drawn).length; pathNos = []; };`;

test('shut in by drawn squares: the map is made anew once, and shut in still he is let through until he is out of it', () => {
  const { run } = loadBundle();
  const r = J(run, `${START} const out = []; put(ring(true));
    out.push(solidShutIn(), worldObstacles.length, Boolean(solid.loose)); put(ring(true)); out.push(solidShutIn()); clock += 20000; out.push(solidShutIn(), worldObstacles.length, Boolean(solid.loose), solidFree());
    state.botPos = { x: 3, z: -9 }; solidLooseFrame(); out.push(Boolean(solid.loose)); state.botPos = { x: 7, z: -9 }; solidLooseFrame(); out.push(Boolean(solid.loose));
    return [out, solidShut.log.map(l => l.did)];`);
  assert.deepEqual(r, [[true, 0, false, false, true, 0, true, true, true, false], ['made anew', 'let through']]);
});
test('a place he cannot get to, or walls the game itself knows, do not take the map away', () => {
  const { run } = loadBundle();
  assert.deepEqual(J(run, `${START} const out = []; put(ring(true).slice(8)); out.push(solidShutIn(), worldObstacles.length); clock += 20000; put([...ring(false), { x: 0, z: -8, r: -0.25, drawn: true }]); out.push(solidShutIn(), worldObstacles.length); return out;`), [false, 40, false, 49]);
});
test('a walk that finds no way asks it', () => {
  const { ctx, run } = loadBundle(); ctx.renderAllUI = () => {};
  assert.equal(J(run, `${START} put(ring(true)); state.targetPos = { x: 0, z: 4 }; walkGiveUp('no-path'); return solidShut.log.length;`), 1);
});
test('lying in his way it moves off as he comes, and stays where it is while he stands or sleeps', () => {
  const { run } = loadBundle();
  const r = J(run, `keloGroup = new THREE.Group(); worldObstacles = []; companionPet = null; companionBot = null; const go = walking => { state.isWalking = walking; state.riding = null; const c = { pos: { x: -10.5, z: -13.8 }, heading: 0, speed: 0, species: PET_SPECIES.dog }, out = [];
      for (let i = 0; i < 90; i++) { const z = -15.5 + (walking ? i * 0.03 : 1); state.botPos = { x: -10.4, z }; keloGroup.position.set(-10.4, 0, z); companionStep(c, { x: c.pos.x, z: c.pos.z }, c.species.walk, 1 / 30, { accel: 6, turn: 4, keep: companionMakesWay(c) ? petKeepDist(c) : 0, arrive: 0.15 }); out.push(Math.hypot(c.pos.x + 10.5, c.pos.z + 13.8)); } return out[89]; };
    return [go(true), go(false)];`);
  assert.ok(r[0] > 0.4, `made way: ${r[0]} u`); assert.equal(r[1], 0);
});
test('he waits for it to be out of his way, three seconds at most: it never holds him', () => {
  const { run } = loadBundle();
  assert.deepEqual(J(run, `state.riding = null; state.isWalking = true; state.botPos = { x: 0, z: 0 }; companionBot = null; companionGameClock = 100; const at = (z, mode) => { companionPet = { pos: { x: 0, z }, mode, species: PET_SPECIES.dog }; return companionWaitPace(state.botPos, 0); };
    const r = [at(1.5, 'rest'), at(-1, 'rest'), at(2, 'rest'), at(1, 'follow'), at(1, 'rest')]; companionGameClock = 102.9; r.push(companionWaitPace(state.botPos, 0)); companionGameClock = 103.1; r.push(companionWaitPace(state.botPos, 0)); state.isWalking = false; r.push(at(1, 'rest')); companionPet = null; return r;`), [0.35, 1, 1, 1, 0.04, 0.04, 0.6, 1]);
});

test('in LA (BUG-650): held up on a walk what stands round him is looked at anew, held up there again he is let through it until he is out', () => {
  const { run } = loadBundle();
  const r = J(run, `keloGroup = new THREE.Group(); let clock = 1e6; performance.now = () => clock; solidShut.trip = null; solid.loose = null; const out = [];
    indoorTrip.active = true; indoorTrip.pos = { x: 100, y: 0, z: 0 }; state.botPos = { x: 100, z: 0 };
    const o = new THREE.Object3D(), far = new THREE.Object3D(); solid.recs.clear(); solid.recs.set(o, { list: [{ b: [99, 0, -1, 101, 2, 1], cells: [] }] }); solid.recs.set(far, { list: [{ b: [199, 0, -1, 201, 2, 1], cells: [] }] }); solidOut = () => {};
    out.push(solidTripShut(), solid.recs.has(o), solid.recs.has(far), Boolean(solid.loose)); clock += 9000; out.push(solidTripShut(), Boolean(solid.loose), solidFree());
    state.botPos = { x: 107, z: 0 }; solidLooseFrame(); out.push(Boolean(solid.loose)); indoorTrip.pos = { x: 200, y: 0, z: 0 }; out.push(solidTripShut(), Boolean(solid.loose)); indoorTrip.active = false; out.push(solidTripShut()); return out;`);
  assert.deepEqual(r, [true, false, true, false, true, true, true, false, true, false, false]);
});
