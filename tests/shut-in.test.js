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

test('shut in by drawn squares: the map is made anew once, and only shut in still after five minutes he is let through until he is out of it, and that is counted', () => {
  const { run } = loadBundle();
  const r = J(run, `${START} const out = []; put(ring(true));
    out.push(solidShutIn(), worldObstacles.length, Boolean(solid.loose)); put(ring(true)); out.push(solidShutIn()); clock += 20000; out.push(solidShutIn(), Boolean(solid.loose)); clock += 260000; out.push(solidShutIn(), Boolean(solid.loose), solidShut.through); clock += 20001; out.push(solidShutIn(), worldObstacles.length, Boolean(solid.loose), solidFree(), solidShut.through);
    state.botPos = { x: 3, z: -9 }; solidLooseFrame(); out.push(Boolean(solid.loose)); state.botPos = { x: 7, z: -9 }; solidLooseFrame(); out.push(Boolean(solid.loose));
    return [out, solidShut.log.map(l => l.did)];`);
  assert.deepEqual(r, [[true, 0, false, false, false, false, false, false, 0, true, 0, true, true, 1, true, false], ['made anew', 'let through']]);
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

// (posts as walls, 0.2 apart; the ground he can reach is the real search, js/solid.js solidWayOutSteps)
const WALLS = `keloGroup = new THREE.Group(); let posts = []; solidAround = (x, z, y, r) => posts.filter(o => Math.abs(o.x - x) < r + 0.2 && Math.abs(o.z - z) < r + 0.2); solidWithin = () => false;
  const post = (x, z) => posts.push({ round: 0.12, x, z, o: { userData: {} }, b: [x - 0.12, 0, z - 0.12, x + 0.12, 2, z + 0.12] }), row = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.2); for (let i = 0; i <= n; i++) post(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); };
  const room = () => { row(-4, -4, 4, -4); row(-4, 4, 4, 4); row(-4, -4, -4, 4); row(4, -4, 4, 4); }, search = nodes => { const s = solidWayOutSteps({ x: 0, z: 0 }, 0, nodes); let r; do r = s.next(); while (!r.done); return r.value; };
  const free = (a, b) => { const n = 40; for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (posts.some(o => Math.hypot(o.x - x, o.z - z) < 0.12 + 0.29)) return false; } return true; };`;
test('in LA (BUG-650), a way round is free: he is given that way, clear of everything, and nothing lets him through', () => {
  const { run } = loadBundle();
  const r = J(run, `${WALLS} room(); posts = posts.filter(o => !(o.z === 4 && Math.abs(o.x + 2) < 0.7)); const w = search([{ x: 7, z: 0 }]); let at = { x: 0, z: 0 }, ok = true; for (const q of w.way) { ok = ok && free(at, q); at = q; } return { keys: Object.keys(w), ok, end: Math.hypot(at.x - 7, at.z) < 0.6, steps: w.way.length, loose: Boolean(solid.loose) };`);
  assert.deepEqual([r.keys, r.ok, r.end, r.loose], [['way'], true, true, false]); assert.ok(r.steps >= 2);
});
test('shut in on every side: out over the shortest way, said in the console and written down, and solid again behind it', () => {
  const { run } = loadBundle();
  const r = J(run, `${WALLS} let clock = 1e6; performance.now = () => clock; solid.loose = null; solidShut.log = []; const said = []; console.warn = s => said.push(s); room(); for (let k = 1; k < 5; k++) { row(-4, -4 - k * 0.3, 4, -4 - k * 0.3); row(-4 - k * 0.3, -4, -4 - k * 0.3, 4); row(4 + k * 0.3, -4, 4 + k * 0.3, 4); }
    const w = search([{ x: 0, z: -9 }]); let at = { x: 0, z: 0 }, ok = true; for (const q of w.inside) { ok = ok && free(at, q); at = q; } const over = Math.hypot(w.through.x - at.x, w.through.z - at.z);
    indoorTrip.active = true; indoorTrip.pos = { x: at.x, y: 0, z: at.z }; solidLetThrough(w.through); const loose = solidFree(); indoorTrip.pos.x = w.through.x; indoorTrip.pos.z = w.through.z; solidLooseFrame(); indoorTrip.active = false;
    return { ok, side: w.through.z > 4, over, loose, after: Boolean(solid.loose), said: said.length, log: solidShut.log.map(l => l.did), way: w.way.length > 0 };`);
  assert.ok(r.over < 1.3, 'over ' + r.over); delete r.over;
  assert.deepEqual(r, { ok: true, side: true, loose: true, after: false, said: 1, log: ['let through'], way: true });
});
