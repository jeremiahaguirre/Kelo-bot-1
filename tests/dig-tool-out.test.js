'use strict';
// BUG-529: he dug standing in the hole, left the jackhammer lying in it and never got down to it again
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('he steps out of his hole with the tool in his hands, round what stands at its edge', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { let held = 'A jackhammer', block = () => false; const went = [];
    jobToolInHand = () => held; pointBlocked = (x, z) => block(x, z); getIslandGroundHeight = () => 0; choreGo = async (x, z) => { went.push([x, z]); state.botPos = { x, z }; return true; };
    const go = async depth => { state.botPos = { x: 10.2, z: -22.4 }; const ok = await digStepOut({ x: 11, z: -22.5, depth }); return [ok, Math.hypot(state.botPos.x - 11, state.botPos.z + 22.5), went.length]; };
    const a = await go(2.2); block = x => x < 8; const b = await go(2.2); block = () => true; const c = await go(2.2); block = () => false; const d = await go(0.4); held = null; const e = await go(2.2);
    return JSON.stringify([a, b, c, d, e]); })()`));
  const edge = 1.6 + 2.2 * 0.45;
  assert.ok(r[0][0] && r[0][1] > edge + 0.3, `${r[0][1]} from the middle, the edge is at ${edge}`);
  assert.ok(r[1][0] && r[1][1] > edge + 0.3);
  assert.equal(r[2][0], false);                       // (nowhere to go: he sets it down where he is, as before)
  assert.deepEqual([r[3][2], r[4][2]], [2, 2]);       // (a shallow one, or nothing in his hands: he just goes)
});
