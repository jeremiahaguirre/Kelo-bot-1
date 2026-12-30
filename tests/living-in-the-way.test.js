'use strict';

// BUG-710: the mixer drove through his dog in the road (1.67 s; live 3.43 s). Whoever lives is in what a vehicle looks at before each step, and gets out of its way
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const js = r => JSON.parse(JSON.stringify(r));

test('the pet, the friend, cows and hens near by are told; one aboard a trailer or far off is not', () => {
  const { run } = loadBundle();
  const r = js(run(`(() => {
    const g = (x, z) => ({ parent: {}, visible: true, position: { x, y: 0, z }, rotation: { y: 0 }, updateMatrixWorld() {} });
    vsCompanionSize = () => ({ hl: 0.5, hw: 0.3, y: 1 });
    companionPet = { group: g(3, 0), pos: { x: 3, z: 0 } }; companionBot = { group: g(60, 0), pos: { x: 60, z: 0 } };
    farmGroup = { userData: {} };
    const s = (id, kind, x, o = {}) => [id, { id, kind, x, z: 1, y: 0, h: 0, sc: 1, ...o }];
    farm2V.sprites = new Map([s('a', 'dairy', 4), s('b', 'dairy', 5, { boarded: true }), s('c', 'hen', 2), s('d', 'beef', 90)]);
    const out = []; vsLivingNear(0, 0, 10, out); return out.map(w => [w.name, w.moving, w.boxes.length]); })()`));
  assert.deepEqual(r, [['the pet', true, 1], ['a cow', true, 1], ['a hen', true, 1]]);
});
test('asleep where a vehicle he drives is coming: it makes way, to the side; not when he is on foot', () => {
  const { run } = loadBundle();
  const r = js(run(`(() => {
    state.vehicles = [{ id: 'v', name: 'A truck' }]; vehicleMeshes.v = { position: { x: 0, z: 0 }, rotation: { y: 0 } }; drvSize = () => ({ len: 10, half: 2, cx: 0 });
    state.riding = 'v'; state.isWalking = false; state.botPos = { x: 0, z: 0 };
    const c = { mode: 'rest', pos: { x: 8, z: 0.5 } }, goal = {}, up = companionMakesWay(c); companionStandClear(c, goal);
    const far = companionMakesWay({ mode: 'rest', pos: { x: 8, z: 9 } }); state.riding = null; return { up, goal, far, foot: companionMakesWay(c) }; })()`));
  assert.equal(r.up, true); assert.equal(r.far, false); assert.equal(r.foot, false);
  assert.ok(Math.abs(r.goal.x - 8) < 0.01 && Math.abs(r.goal.z - 0.5) > 1.9, JSON.stringify(r.goal));
});
