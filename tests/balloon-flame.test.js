'use strict';
// The balloon's flames (js/gearmodels.js balloonFlameModel, balloonFlameTick): one over each coil, only while they burn.
const { it } = require('node:test'), assert = require('node:assert/strict'), { createGameContext, runInCtx } = require('./harness');
let THREE; const ctxOf = async () => { THREE = THREE || await import('three'); return createGameContext(['js/sitedata.js', 'js/agent.js', 'js/items3d.js', 'js/gearmodels.js'], { THREE: { ...THREE } }); };
it('a flame stands in the middle of each burner, casts nothing and lights nothing', async () => {
  const r = JSON.parse(runInCtx(await ctxOf(), `(() => { const f = hotAirBalloonModel().userData.flame, o = []; let lamps = 0; f.traverse(m => { if (m.isLight) lamps++; if (m.isMesh) o.push([m.position.x / 1.6, m.position.z, m.castShadow, m.material.transparent, m.material.depthWrite]); }); return JSON.stringify({ o, lamps, shown: f.visible }); })()`));
  assert.deepEqual(r.o.map(m => Math.round(m[0] * 100) / 100).sort((a, b) => a - b), [-0.15, 0.15]);
  assert.ok(r.o.every(m => m[1] === 0 && !m[2] && m[3] && !m[4])); assert.equal(r.lamps, 0); assert.equal(r.shown, false, 'parked, as built: no flame');
});
it('it burns on the way up, in bursts up there, and not on the way down or on the ground', async () => {
  const run = (await ctxOf()), at = (alt, want, t0, s) => JSON.parse(runInCtx(run, `(() => { const u = { flame: hotAirBalloonModel().userData.flame, alt: ${alt} }; let on = 0, n = 0; for (let t = ${t0}; t < ${t0 + s}; t += 1 / 30) { balloonFlameTick(u, ${want}, t); n++; if (u.flame.visible) on++; } return JSON.stringify(on / n); })()`));
  assert.ok(at(3, 16, 5, 3) > 0.9); assert.equal(at(0, 0, 5, 9), 0); assert.equal(at(9, 0, 0, 9), 0); const up = at(16, 16, 0, 18); assert.ok(up > 0.15 && up < 0.35, `burns ${up} of the time up there`);
});
