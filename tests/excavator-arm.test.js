'use strict';
// js/earthworks.js: the excavator's arm goes there step by step and stops before what stands in its way (BUG-267)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const play = async body => { const { run } = loadBundle(); return JSON.parse(await run(`(async () => { let now = 0; const D0 = Date.now; Date.now = () => now; earthWait = async ms => { now += ms; };
  const u = { house: { rotation: { y: 0 } }, boom: { rotation: { z: 0.75 } }, stick: { rotation: { z: -1.55 } }, bucket: { rotation: { z: 0.35 } } }; vehicleMeshes.ex = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, userData: u }; const V = { id: 'ex', kind: 'excavator' };
  try { ${body} } finally { Date.now = D0; } })()`)); };
describe("the excavator's arm", () => {
  it('swings there, no jump, and is there at the end', async () => {
    const r = await play(`let most = 0, last = 0; excavatorArmIn = () => { most = Math.max(most, Math.abs(u.house.rotation.y - last)); last = u.house.rotation.y; return { max: 0, by: '' }; };
      const ok = await excavatorArm(V, { swing: 1.5, boom: 0.5, stick: -1.2, bucket: 0 }, 1500); return JSON.stringify([ok, u.house.rotation.y, u.boom.rotation.z, most, now]);`);
    assert.equal(r[0], true); assert.ok(Math.abs(r[1] - 1.5) < 1e-6 && Math.abs(r[2] - 0.5) < 1e-6); assert.ok(r[3] < 0.05, `most in a step ${r[3]}`); assert.ok(r[4] >= 1500);
  });
  it('waits before a truck that stands there, goes on when it has gone, and gives up when it does not', async () => {
    const r = await play(`let gone = 5000; excavatorArmIn = () => ({ max: now < gone && u.house.rotation.y > 0.8 ? u.house.rotation.y - 0.8 : 0, by: 'truck' }); const to = { swing: 1.5, boom: 0.75, stick: -1.55, bucket: 0.35 };
      const a = await excavatorArm(V, to, 1500), at = now; u.house.rotation.y = 0; gone = 1e9; const b = await excavatorArm(V, to, 1500); return JSON.stringify([a, at, b, u.house.rotation.y]);`);
    assert.equal(r[0], true); assert.ok(r[1] > 5000); assert.equal(r[2], false); assert.ok(r[3] < 0.84, `stands at ${r[3]}`);
  });
  it('round by the other side where a wall is in the way for good', async () => {
    const r = await play(`excavatorArmIn = () => { const s = u.house.rotation.y; return { max: s > 0.8 && s < 1.2 ? 0.3 : 0, by: s > 0.8 && s < 1.2 ? 'something' : '' }; };
      const ok = await excavatorArm(V, { swing: 1.5, boom: 0.75, stick: -1.55, bucket: 0.35 }, 1500); return JSON.stringify([ok, u.house.rotation.y]);`);
    assert.equal(r[0], true); assert.ok(Math.abs(r[1] - (1.5 - 2 * Math.PI)) < 1e-6, String(r[1]));
  });
});
describe('off a truck it has loaded', () => {
  it('it turns at the height it has and goes down only over the dig', async () => {
    const r = await play(`Object.assign(u.boom.rotation, { z: 1.3 }); u.stick.rotation.z = -1.3; let low = 9; excavatorArmIn = () => { const s = u.house.rotation.y; if (s < 1.9) low = Math.min(low, u.boom.rotation.z); return { max: 0, by: '' }; };
      const ok = await excavatorReady(V, { x: -5, z: -5 }); return JSON.stringify([ok, low, u.house.rotation.y, u.boom.rotation.z]);`);
    assert.equal(r[0], true); assert.ok(r[1] > 1.29, `lowest on the way ${r[1]}`); assert.ok(Math.abs(r[2] - 3 * Math.PI / 4) < 1e-6); assert.ok(Math.abs(r[3] - 1.1) < 1e-6);
  });
});
