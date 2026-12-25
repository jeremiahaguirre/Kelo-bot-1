'use strict';
// Part v8: the pickup's hitch ball 5 to 7 cm in the boat trailer's coupler as it backed up to it and as it set off from it. Unhitched the trailer stands on its
// jack now, its coupler over the ball; on the ball it hangs where it always did
const { test } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const play = body => JSON.parse(run(`(() => { getIslandGroundHeight = (x, z) => typeof ground === 'function' ? ground(x, z) : 0; let ground = null;
  const vec = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; }, clone() { return { x: this.x, y: this.y, z: this.z }; }, equals(q) { return q.x === this.x && q.y === this.y && q.z === this.z; } });
  const m = { position: vec(), rotation: vec(), userData: { tongue: 4.1, axleX: -0.35, jack: { leg: { position: vec() }, legY: 0.3, crank: { rotation: vec() } } } }, tr = { id: 't', kind: 'trailer', x: 73, z: 16.6, rotY: Math.PI };
  const coupler = () => m.position.y + 4.1 * Math.sin(m.rotation.z) + TRIP_COUPLER * Math.cos(m.rotation.z), wheels = () => m.position.y - 0.35 * Math.sin(m.rotation.z); ${body} })()`));

test('on its jack the coupler is clear over the ball, the wheels on the ground, on level ground and on a slope', () => {
  const r = play(`tripStandTrailer(tr, m); const a = [coupler(), wheels()]; ground = (x, z) => (73 - x) * 0.05; tr.x += 0; m.userData.stands = ''; tripStandTrailer(tr, m);
    const out = 4.1 * Math.cos(m.rotation.z) - TRIP_COUPLER * Math.sin(m.rotation.z); return JSON.stringify([...a, coupler() - out * 0.05]);`);
  // (the ball's top is at 0.74 + 0.09, the coupler's underside 0.07 under its middle)
  assert.ok(r[0] - 0.07 > 0.83 + 0.02, 'its underside at ' + (r[0] - 0.07)); assert.ok(Math.abs(r[1]) < 0.01); assert.ok(r[2] - 0.07 > 0.83 + 0.02);
});
test('an older save: up by itself, down on a truck; as he cranked it, it stays', () => {
  assert.deepEqual(play('return JSON.stringify([tripJackUp({}, false), tripJackUp({}, true), tripJackUp({ jack: 0.4 }, true), tripJackUp({ jack: 1 }, true)]);'), [1, 0, 0.4, 1]);
});
test('cranked down on the ball it hangs just where it did', () => {
  const r = play(`tr.jack = 0; tripHangTrailer(tr, m, { x: 68.9, y: TRIP_COUPLER, z: 16.6 }, Math.PI); return JSON.stringify([coupler(), m.position.x, m.rotation.z]);`);
  assert.ok(Math.abs(r[0] - 0.74) < 0.005); assert.ok(Math.abs(r[1] - 73) < 0.01); assert.ok(Math.abs(r[2]) < 0.005);
});
