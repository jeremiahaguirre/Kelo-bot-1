'use strict';
// What the card calls the vehicle he is on (BUG-458), and a vehicle's name is never read as a list of things (the grain truck, BUG-342)
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();

it('the card names the vehicle he practises on, and old skill levels stay', () => {
  const r = JSON.parse(run(`JSON.stringify((() => {
    state.vehicles = [['a', 'Stand-up electric scooter', 'scooter'], ['b', 'A mountain bike', 'bike'], ['c', 'A heavy wrecker tow truck', 'wrecker'], ['d', 'A dump truck', 'truck'], ['e', 'A pickup truck', 'pickup'], ['f', 'A skateboard', 'bike']]
      .map(([id, name, kind]) => ({ id, name, kind, x: 0, z: 0, fuel: 100 }));
    state.skills = { 'riding bike': { label: 'riding the bike', xp: 24, level: 2, sessions: 3 } };
    const c = skillCandidates().filter(x => x.vehicle), ask = parseUseRequest('try riding your scooter!');
    return { by: Object.fromEntries(c.map(x => [x.vehicle.id, x.label])), level: skillOf(c.find(x => x.vehicle.id === 'a').key).level, asked: ask.candidate && ask.candidate.vehicle.id };
  })())`));
  assert.deepEqual(r.by, { a: 'riding the e-scooter', b: 'riding the bike', c: 'driving the tow truck', d: 'driving the dump truck', e: 'driving the pickup truck', f: 'riding the skateboard' });
  assert.equal(r.level, 2); assert.equal(r.asked, 'a');
});
it('no vehicle is built as a row of separate things', () => {
  const bad = JSON.parse(run(`JSON.stringify(Object.values(FARM_MACHINES).map(m => m.ask).concat(['A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer', 'A tracked asphalt paver with a heated screed',
    'A crawler bulldozer with a six-way blade', 'A motor grader with a 14 ft moldboard', 'A single-drum vibratory soil compactor', 'A snowmobile trailer with a tilt deck']).filter(n => splitItemList(n.toLowerCase())))`));
  assert.deepEqual(bad, []);
});
it('celebrating, his arms stay up as the turn starts over', () => {
  const m = JSON.parse(run(`JSON.stringify((() => { let d = 0, was = null; for (let t = 0.6; t < 1.2; t += 1 / 60) { const p = keloActPose('celebrate', t, 9), q = [p.lArmZ, p.rArmZ, p.lArmX, p.lElbowX]; if (was) q.forEach((v, i) => { d = Math.max(d, Math.abs(v - was[i])); }); was = q; } return d; })())`));
  assert.ok(m < 0.5, m.toFixed(2) + ' rad in a frame');
});
