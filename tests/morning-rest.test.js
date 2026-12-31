'use strict';
// BUG-788: a new game's morning, no letter answered. He sits down once, and then not again for two and a half hours of his day: his e-scooter, the garden beds, his book, the
// cafe come round again sooner. He sat 87 and 104 minutes of four hours. In the afternoon it is as it was.
const { test } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const morning = (hour, minutes) => JSON.parse(loadBundle().run(`(() => {
  renderAllUI = savePersistentBrainState = () => {}; hasLLMKey = () => false; Math.random = () => 0.5; isRaining = lakeFrozen = () => false;
  let now = Date.UTC(2026, 6, 1), hour = ${hour}; const t0 = now; Date.now = () => now; worldNow = () => ({ hour: hour + (now - t0) / 1800000, season: 'Summer', isNight: false, day: 5, dayOfYear: 180 });
  pbSubjects = () => []; easyWork = () => false; interiorVisitNow = null; state.activityCooldowns = {}; canTryKey = () => true;
  const did = [], add = (k, min) => { did.push([k, Math.round((now - t0) / 30000)]); now += min * 30000; };
  tryKey = (k, fn) => fn(); skillCandidates = () => [{ key: 'riding bike', kind: 'scooter', vehicle: { id: 's' } }];
  practiseSkill = c => { pursuitDone(pursuitOf(c)); add('ride', 3); }; readABook = () => { add('book', 8); return { ok: true }; };
  doReadyDeed = d => { readyDone(d); add(d.key, 3); }; easyRead = goes => { if (!goes) return false; add('study', 30); return true; };
  directKeloToActivity = k => { takingEasy.left = 'cafe'; add('sit', 10); }; walkThere = async () => { return false; };
  for (let i = 0; i < 400 && now - t0 < ${minutes} * 30000; i++) { state.isBusy = false; const n = did.length; takeItEasy(true); if (did.length === n) { takingEasy.left = takingEasy.seat; add('sit', 10); } }
  return JSON.stringify(did); })()`));
test('from six to ten, nothing else at all to do: never two sits in a row, with nothing left at all still 20 minutes from one to the next (24 the shortest), and what he can do comes round', () => {
  const did = morning(6, 240), n = k => did.filter(d => d[0] === k).length;
  did.forEach((d, i) => assert.ok(!(i && d[0] === 'sit' && did[i - 1][0] === 'sit'), 'two in a row ' + JSON.stringify(did)));
  const at = did.filter(d => d[0] === 'sit').map(d => d[1]); at.forEach((t, i) => assert.ok(!i || t - at[i - 1] >= 20, 'sat again after ' + (t - at[i - 1]) + ' ' + JSON.stringify(did)));
  for (const k of ['ride', 'beds', 'book', 'cafe']) assert.ok(n(k) >= 2, k + ' in ' + JSON.stringify(did));
});
test('nothing he does comes round again within a quarter of an hour of his day', () => {
  const last = {}; for (const [k, t] of morning(6, 240)) { if (k !== 'sit' && last[k] !== undefined) assert.ok(t - last[k] >= 15, k + ' after ' + (t - last[k])); last[k] = t; }
});
test('after noon as before: no second round', () => {
  const did = morning(13, 170); assert.equal(did.filter(d => d[0] === 'ride' || d[0] === 'beds').length, 0, JSON.stringify(did));
});
test('the garden beds: another one first each round, all four each time', () => {
  const r = JSON.parse(loadBundle().run(`JSON.stringify([0, 1, 2, 3].map(n => { gardenRound = n; const d = readyDeed('beds'); return [d.spot(), ...d.stops()].map(p => p.x + ',' + p.z); }))`));
  assert.equal(new Set(r.map(q => q[0])).size, 4); r.forEach(q => assert.equal(new Set(q).size, 4));
});
test('not the same three in the same order again and again; another order on another day', () => {
  const seq = day => JSON.parse(loadBundle().run(`(() => { hasLLMKey = () => false; interiorVisitNow = null; isRaining = lakeFrozen = () => false; let now = Date.UTC(2026, 6, 1); Date.now = () => now; worldNow = () => ({ hour: 8, day: ${day}, season: 'Summer', isNight: false }); state.activityCooldowns = {}; canTryKey = () => true; tryKey = (k, f) => f();
    const did = []; skillCandidates = () => [{ key: 'riding bike', kind: 'scooter', vehicle: {} }]; practiseSkill = c => { pursuitDone(pursuitOf(c)); did.push('ride'); }; readABook = () => { did.push('book'); return { ok: true }; }; doReadyDeed = d => { readyDone(d); did.push(d.key); };
    for (let i = 0; i < 40; i++) { easyAgain(); now += 12 * 60000; } return JSON.stringify(did); })()`));
  const all = [3, 4, 5, 6].map(seq); for (const did of all) for (let i = 0; i + 5 < did.length; i++) assert.notEqual(did.slice(i, i + 3).join(), did.slice(i + 3, i + 6).join(), did.join());
  assert.ok(new Set(all.map(d => d.join())).size > 1);
});
test('of a morning he reads up on five machines by himself, no more; in the afternoon as before', () => {
  const n = hour => JSON.parse(loadBundle().run(`(() => { worldNow = () => ({ hour: ${hour}, day: 5, season: 'Summer', isNight: false }); netSitting = () => true; netSatLong = () => false; keloHasDiscovered = () => true; machineKnown = () => false; interiorVisitNow = { key: 'cyber' }; let n = 0; researchMachine = () => { n++; }; for (let i = 0; i < 9; i++) easyRead(); return n; })()`));
  assert.equal(n(8), 5); assert.equal(n(15), 6);
});
