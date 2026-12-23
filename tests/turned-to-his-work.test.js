'use strict';
// He is told he is there a step or two before he stands still, and turns to his work: his last steps must not turn him away
// again (he cooked with his side to the stove for minutes, js/scene.js keloFacedWork)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
// on open ground, walking north to a spot; `at`: how far from it he is turned to the east
const walk = (at, then = '') => J(`
  keloSim.step = 0; Object.assign(keloMotion, { heading: null, lastX: null, simStep: -9 }); state.riding = null; state.isPracticing = true;
  state.botPos = { x: 40, z: -8 }; state.targetPos = { x: 40, z: -14 }; state.botRotY = Math.PI;
  const d = () => Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z); let turned = false, on = 0;
  for (let i = 0; i < 900; i++) { if (!turned && d() < ${at}) { turned = true; state.botRotY = Math.PI / 2; ${then} } const was = { ...state.botPos }; keloSim.step++; keloWalkStep(KELO_SIM_H, i * KELO_SIM_H); if (turned) on += Math.hypot(state.botPos.x - was.x, state.botPos.z - was.z); if (turned && !state.isWalking) break; }
  return { turned, off: Math.abs(Math.atan2(Math.sin(state.botRotY - Math.PI / 2), Math.cos(state.botRotY - Math.PI / 2))), left: d(), on };`);

test('turned to his work a step before he stands still, he stays turned to it and still ends on the spot', () => {
  const r = walk(0.5);
  assert.ok(r.turned && r.on > 0.1, `he still had ${r.on.toFixed(2)} u to go`);
  assert.ok(r.off < 1e-6, `he ended ${(r.off * 57.3).toFixed(0)} degrees off his work`);
  assert.ok(r.left < 0.3, `and ${r.left.toFixed(2)} u from the spot`);
});
test('a turn on the way (a wave, a look) and a new walk begun at once are walked facing the way he goes', () => {
  assert.ok(walk(4).off > 1, 'far from the spot he turns back to his way');
  assert.ok(walk(0.5, 'state.targetPos = { x: 40, z: -20 };').off > 1, 'a new walk: he faces the way he goes');
});
