'use strict';
// js/farmshunt.js: a farm machine turned with forward and backward pieces where one curve does not fit (BUG-405, BUG-440)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const run = body => loadBundle().run(`(async () => { keloNextFrame = async () => {}; vsLookAt = () => {}; state.riding = 't'; const me = { len: 7.9, half: 2, cx: 0, turnR: 4.9 };
  // (a lane 11 u wide along x; the body's corners stay in it)
  const inLane = (m, path) => path.every(q => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => Math.abs(q.z + Math.cos(q.h) * a * me.len / 2 - Math.sin(q.h) * b * me.half) < 5.5)); ${body} })()`).then(JSON.parse);
const check = `const steps = r.every((q, i) => !i || (Math.hypot(q.x - r[i - 1].x, q.z - r[i - 1].z) < 0.36 && Math.abs(manWrap(q.h - r[i - 1].h)) < 0.09)), e = r[r.length - 1], turns = r.filter((q, i) => i && q.rev !== r[i - 1].rev).length;`;
it('across a lane where one curve does not fit: to and fro, no jump, and at its end square', async () => {
  const r = await run(`state.botPos = { x: 0, z: 0 }; state.botRotY = Math.PI / 2; const goal = { x: 3, z: 0 }, one = drvLineUpPath(state.botPos, Math.PI / 2, goal, Math.PI, me.turnR, q => inLane(me, q)); const r = await farmShuntPath(me, goal, Math.PI, 'back', inLane);
    ${check} return JSON.stringify([one, Boolean(r), steps, turns >= 2, Math.hypot(e.x - 3, e.z) < 0.1, Math.abs(manWrap(e.h - Math.PI)) < 0.02, inLane(me, r)]);`);
  assert.deepEqual(r, [null, true, true, true, true, true, true]);
});
it('no room at the place itself: false, and at once', async () => {
  assert.deepEqual(await run(`state.botPos = { x: 0, z: 0 }; state.botRotY = Math.PI / 2; const r = await farmShuntPath(me, { x: 3, z: 9 }, Math.PI, 'back', inLane); return JSON.stringify([r, farmShuntPath.why]);`), [false, 'no end']);
});
it('he got out while it was looked for: no way', async () => {
  assert.equal(await run(`state.botPos = { x: 0, z: 0 }; state.botRotY = Math.PI / 2; FARM_SHUNT.ms = -1; keloNextFrame = async () => { state.riding = null; }; return JSON.stringify(await farmShuntPath(me, { x: 3, z: 0 }, Math.PI, 'back', inLane));`), false);
});
