'use strict';
// js/farm2view.js cowRoundCow: a calf on its way to the dealer's trailer stood before a cow lying in the pen until the ten minutes ran out. Cows went round
// vehicles, not round each other, and the push apart moved it a hair each frame, so that the timer for a knot began anew each time
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
// The calf walks 20 u along x; a grown cow lies (or stands) at 9. The least room between them, when it was there
const walk = o => JSON.parse(run(`(() => { const o = ${JSON.stringify(o)}; let now = 1e6; const pn = performance.now; performance.now = () => now;
  getIslandGroundHeight = () => 0; vsVehiclesNear = () => {}; solidStill = (x, z) => (o.walls || []).filter(w => Math.abs(z - w) < 3).map(w => ({ w })); solidRoom = (l, x, z, y, most) => ({ d: Math.min(most, ...l.map(q => Math.abs(z - q.w))) });
  state.botPos = { x: 200, z: 200 }; state.riding = null; farm2Areas = () => ({ pen: { x0: -6, x1: 26, z0: o.walls ? o.walls[0] : -14, z1: o.walls ? o.walls[1] : 14 } }); if (typeof farmHayCowSpot === 'function') farmHayCowSpot = () => null;
  const cow = (id, x, h, sc, more) => ({ id, kind: 'dairy', x, z: 0, h, sc, path: [], pi: 0, mode: 'stand', t: 500, g: 0, lie: 0, area: 'pen', held: 0, half: 0.35 * sc, halfSc: sc, ...more });
  const s = cow('calf', 0, 0, 0.51, { area: 'trailer', mode: 'walk', path: [{ x: 20, z: 0 }] }), c = cow('cow', 9, o.h, 1, o.lies ? { mode: 'lie', lie: 1 } : {}); farm2V.sprites = new Map([['calf', s], ['cow', c]]); farm2V.big = [s, c]; cowCars.at = -1e9;
  let least = 9, t = 0, jump = 0; for (; t < 300 && s.path.length > s.pi; t += 0.05) { now += 50; const x = s.x, z = s.z; for (const q of [s, c]) farm2StepSprite(q, 0.05, now, {}, false); farm2Separate([s, c], 0.05); jump = Math.max(jump, Math.hypot(s.x - x, s.z - z)); least = Math.min(least, cowGap(s, s.x, s.z, s.h, c)); }
  performance.now = pn; return JSON.stringify({ least, t, x: s.x, z: s.z, jump, moved: Math.hypot(c.x - 9, c.z) }); })()`));
it('round one that lies or stands in the way, however she lies, never into her', () => {
  for (const h of [Math.PI / 2, 0, 0.8, 2.4]) for (const lies of [true, false]) { const r = walk({ h, lies }), q = JSON.stringify({ h, lies, r }); assert.ok(Math.hypot(r.x - 20, r.z) < 1, q); assert.ok(r.t < 45, q); assert.ok(r.least > 0, q); assert.ok(r.jump < 0.3, q); }
});
it('no room to get round her: she gets up and makes way', () => { const r = walk({ h: Math.PI / 2, lies: true, walls: [-3, 3] }), q = JSON.stringify(r); assert.ok(r.moved > 0.5, q); assert.ok(r.least > 0, q); assert.ok(Math.hypot(r.x - 20, r.z) < 1 && r.t < 150, q); });
