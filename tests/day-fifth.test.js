'use strict';
// BUG-749: what two watched mornings and a farm day showed: a look at an empty order board counted as a job, the e-scooter on and off its plug, the cafe four times of an evening, two bedtimes in a night
const { test } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const B = loadBundle(), run = s => JSON.parse(B.run(`(() => { renderAllUI = savePersistentBrainState = () => {}; hasLLMKey = () => false; ${s} })()`));

test('the order board: nothing to hand over, nothing is picked; an order that can go is taken on', () => {
  const r = run(`vorderTick = () => {}; const V = vorderEnsureState(), o = { id: 'a', status: 'open', title: 'x', kind: 'made', reqs: [{ type: 'belonging', name: 'A thing he has not', need: 1 }], expiresAtHour: 1e9, payout: 5 };
    const out = []; V.open = []; out.push(vorderToDo()); V.open = [o]; out.push(vorderToDo()); vorderCanFulfil = () => true; out.push(vorderToDo().id, o.status); vorderTripFailedAt.set('a', Date.now()); out.push(vorderToDo()); return JSON.stringify(out);`);
  assert.deepEqual(r, [null, null, 'a', 'accepted', null]);
});
test('the penthouse: after a day in LA, or at night, the goal waits for the next morning', () => {
  const r = run(`let hour = 14, last = 0; worldNow = () => ({ hour }); laState = () => ({ lastTripAt: last }); const now = Date.now(), h = at => at ? +((hour + (at - now) / 1800000) % 24).toFixed(2) : 0, out = [];
    out.push(penthouseTripFrom(now)); last = now - 3600000; out.push(h(penthouseTripFrom(now))); last = 0; hour = 22; out.push(h(penthouseTripFrom(now))); hour = 3; out.push(h(penthouseTripFrom(now))); return JSON.stringify(out);`);
  assert.deepEqual(r, [0, 7, 7, 7]);
});
test('a ride is taken when it is quicker, or once in three hours; an aircraft only when it is quicker', () => {
  const r = run(`state.activityCooldowns = {}; state.botPos = { x: 0, z: 0 }; const sc = { kind: 'scooter', name: 'Stand-up electric scooter', x: 20, z: 0 }, air = { kind: 'air', name: 'Helicopter', x: 20, z: 0 }, near = { x: 55, z: 0 }, far = { x: 400, z: 0 }, out = [];
    out.push(rideWorthIt(sc, near, 55), rideWorthIt(air, near, 55)); pursuitDone('ride:scooter'); out.push(rideWorthIt(sc, near, 55), rideWorthIt(sc, far, 400), rideWorthIt(air, far, 400)); return JSON.stringify(out);`);
  assert.deepEqual(r, [true, false, false, true, true]);
});
test('the e-scooter goes on the cable under half full only', async () => {
  const r = JSON.parse(await B.run(`(async () => { const out = []; let cable = 0; keloWalkUpTo = scooterWheelIn = async () => true; scooterCableTo = async () => { cable++; return true; }; scooterDockShow = renderVehicles3D = () => {}; const b = scooterDockLine(3);
    for (const charge of [80, 49]) { const v = { kind: 'scooter', x: b.x, z: b.z, charge, plugged: false }; out.push(await scooterRideHome(v, 'x'), v.plugged, cable); } return JSON.stringify(out); })()`));
  assert.deepEqual(r, [true, false, 0, true, true, 1]);
});
test('taking it easy: the lake, the cafe once, his sofa, and then never the cafe again within three hours', () => {
  const r = run(`isRaining = lakeFrozen = () => false; state.activityCooldowns = {}; const out = [], D = Date.now; let t = D(); Date.now = () => t;
    for (let i = 0; i < 6; i++) { const s = easySeat(); out.push(s); pursuitDone('easy:' + s); takingEasy.left = s === 'cafe' ? null : s; t += 11 * 60000; } isRaining = () => true; takingEasy.left = null; out.push(easySeat());
    state.activityCooldowns = {}; out.push(easySeat()); pursuitDone('deed:cafe'); out.push(easySeat()); Date.now = D; return JSON.stringify(out);`);
  assert.deepEqual(r, ['lake', 'cafe', 'home', 'lake', 'home', 'lake', 'home', 'cafe', 'home']);
});
test('one night, one bed: after a sleep in the evening not again, after a nap by day at bedtime all the same', () => {
  const r = run(`const now = Date.now(), H = 1800000, at = (hour, ago) => { state.sleptAt = now - ago * H; const w = { isNight: true, hour }; return [sleptTonight(now, w), nightBedDue(now, w)]; }; return JSON.stringify([at(23.6, 2.5), at(21.6, 8.5), at(21.6, 2.5), at(2, 4.5), at(21.6, 24)]);`);
  // (the third: worn out he lay down just after seven. That is no night's bed any more, his night begins at eight, js/needs.js; but he is not due again so soon)
  assert.deepEqual(r, [[true, false], [false, true], [false, false], [true, false], [false, true]]);
});
test('a machine that runs on by itself, a hole that is dug: done, not failed', async () => {
  const r = JSON.parse(await loadBundle().run(`(async () => { renderAllUI = savePersistentBrainState = () => {}; state.outcomes = null; state.blockedLog = []; state.activityCooldowns = {}; for (const [k, r] of [['workshop', 'running'], ['dig', 'dug'], ['plant', 'needs-materials']]) { await tryActivity(k, async () => r); for (let i = 0; i < 20; i++) await null; }
    const o = outcomeState(); return JSON.stringify([['workshop', 'dig', 'plant'].map(k => [o.stats[k].ok, o.stats[k].fail]), state.blockedLog.map(b => b.key), activityCoolingDown('workshop')]); })()`));
  assert.deepEqual(r, [[[1, 0], [1, 0], [0, 1]], ['plant'], true]);
});
test('called up from his seat he goes back to the same one for the rest of the ten minutes; his last step does not count as getting up', async () => {
  const r = JSON.parse(await loadBundle().run(`(async () => { renderAllUI = savePersistentBrainState = () => {}; hasLLMKey = () => false; pbSubjects = () => []; easyRead = easyWork = easyBook = () => false; worldNow = () => ({ hour: 15, isNight: false, season: 'Summer' }); isRaining = lakeFrozen = () => false; keloIsFree = () => true; state.activityCooldowns = {}; state.riding = null;
    const D = Date.now; let t = D(); Date.now = () => t; setTimeout = f => { state.isWalking = false; Promise.resolve().then(f); return 0; }; const went = []; walkThere = async (p, what) => { went.push(what); state.targetPos = { ...p }; state.botPos = { x: p.x + 0.5, z: p.z }; state.isWalking = true; return true; }; directKeloToActivity = k => went.push(k);
    const sit = async () => { takeItEasy(); for (let i = 0; i < 90; i++) await null; takingEasyTick(); return takingEasy.on; }; const out = [];
    out.push(await sit()); t += 4 * 60000; state.isWalking = true; takingEasyTick(); out.push(takingEasy.on); state.isWalking = false; out.push(await sit()); t += 7 * 60000; out.push(await sit()); takingEasy.on = false; t += 60000; out.push(await sit()); t += 11 * 60000; await sit(); Date.now = D; return JSON.stringify([out, went]); })()`));
  assert.deepEqual(r, [[true, false, true, false, true], ['the lakeshore', 'the lakeshore', 'cafe', 'his sofa', 'the lakeshore']]);
});
