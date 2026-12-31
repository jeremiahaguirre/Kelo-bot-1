'use strict';
// BUG-718: a cow on her way walked through a truck that stood in it: js/farm2view.js knew him and the other cows, no vehicle
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
// She walks 24 u along x; a truck of 8 x 2.6 stands (across, along or askew) at 12, a wall beside it or none. The least room she had, how long, where she ended
const walk = o => JSON.parse(run(`(() => {
  const o = ${JSON.stringify(o)}, rot = o.rot, box = { x: 12, z: 0, ux: Math.cos(rot), uz: Math.sin(rot), hl: 4, hw: 1.3, y0: 0.3, y1: 3 }; let now = 1e6; const pn = performance.now; performance.now = () => now;
  getIslandGroundHeight = () => 0; vsVehiclesNear = (x, z, r, own, out) => { if (!(o.goes && now - 1e6 > o.goes)) out.push({ id: o.id || 't', name: 'truck', boxes: [box] }); };
  solidStill = (x, z) => (o.walls || []).filter(w => Math.abs(z - w) < 2).map(w => ({ w })); solidRoom = (l, x, z, y, most) => ({ d: Math.min(most, ...l.map(q => Math.abs(z - q.w))) });
  state.botPos = { x: 200, z: 200 }; state.riding = null;
  const s = { id: 'c', kind: o.kind || 'dairy', x: 0, z: 0, h: 0, sc: 1, path: [{ x: o.end || 24, z: 0 }], pi: 0, mode: 'walk', t: 5, g: 0, lie: 0, area: o.area || 'pasture', held: 0, half: 0.35, halfSc: 1 }; farm2V.sprites = new Map([['c', s]]); farm2V.big = s.kind === 'hen' ? [] : [s]; cowCars.at = -1e9;
  let least = 9, t = 0, jump = 0; for (; t < o.max && s.path.length > s.pi; t += 0.05) { now += 50; const x = s.x, z = s.z; farm2StepSprite(s, 0.05, now, {}, false); jump = Math.max(jump, Math.hypot(s.x - x, s.z - z)); least = Math.min(least, cowCar(s, s.x, s.z, s.h)); }
  performance.now = pn; return JSON.stringify({ least, t, x: s.x, z: s.z, jump }); })()`));
it('round it, whichever way it stands, never into it', () => {
  for (const rot of [Math.PI / 2, 0, 0.7, 2.2]) { const r = walk({ rot, max: 120 }); assert.ok(r.least > 0, `rot ${rot}: ${JSON.stringify(r)}`); assert.ok(Math.hypot(r.x - 24, r.z) < 1.5, `there: ${rot} ${JSON.stringify(r)}`); assert.ok(r.jump < 0.3, 'no jump ' + r.jump); }
});
it('a fence on one side: round the other; on both: she waits, and goes on when it has driven off', () => {
  const a = walk({ rot: Math.PI / 2, walls: [-6], max: 120 }); assert.ok(a.least > 0 && Math.hypot(a.x - 24, a.z) < 1.5, JSON.stringify(a));
  const b = walk({ rot: Math.PI / 2, walls: [-6, 6], max: 200 }); assert.ok(b.least > 0 && b.x < 11, 'waits, also after a minute and a half: ' + JSON.stringify(b));
  const c = walk({ rot: Math.PI / 2, walls: [-6, 6], max: 200, goes: 60000 }); assert.ok(Math.hypot(c.x - 24, c.z) < 1.5 && c.t > 60 && c.t < 100, JSON.stringify(c));
});
it('a hen does not walk into it either', () => { const r = walk({ rot: Math.PI / 2, kind: 'hen', max: 200 }); assert.ok(r.least > 0, JSON.stringify(r)); });
it('up into the dealer\'s trailer she goes when she is the one it takes, no other cow and into no other vehicle (BUG-802)', () => {
  const to = { rot: 0, max: 60, end: 9, area: 'trailer' }, id = run('FARM_HAUL_IDS[1]'), a = walk({ ...to, id }); assert.ok(a.t < 40 && Math.hypot(a.x - 9, a.z) < 0.5, 'in at its tail: ' + JSON.stringify(a));
  const b = walk({ ...to, id, area: 'pen' }), c = walk({ ...to, id: 't' }); assert.ok(b.least > 0 && b.t > 59, 'another cow: ' + JSON.stringify(b)); assert.ok(c.least > 0 && c.t > 59, 'another vehicle: ' + JSON.stringify(c));
});
