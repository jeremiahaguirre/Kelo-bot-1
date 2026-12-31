'use strict';
// BUG-788: a new game's morning, no letter answered. He sits down once, and then not again for two and a half hours of his day: his e-scooter, the garden beds, his book, the
// cafe and reading up come round again sooner. He sat 87 and 104 minutes of four hours. In the afternoon it is as it was.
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
  directKeloToActivity = k => { takingEasy.left = 'cafe'; add('sit', takingEasy.brief ? 5 : 8); }; walkThere = async () => { return false; };
  for (let i = 0; i < 400 && now - t0 < ${minutes} * 30000; i++) { state.isBusy = false; const n = did.length; takeItEasy(true); if (did.length === n) { takingEasy.left = takingEasy.seat; add('sit', takingEasy.brief ? 5 : 8); } }
  return JSON.stringify(did); })()`));
test('from six to ten, nothing else at all to do: never two sits in a row, none longer than eight minutes, and what he can do comes round', () => {
  const did = morning(6, 240), n = k => did.filter(d => d[0] === k).length;
  did.forEach((d, i) => assert.ok(!(i && d[0] === 'sit' && did[i - 1][0] === 'sit'), 'two in a row ' + JSON.stringify(did)));
  for (const k of ['ride', 'beds', 'book', 'cafe', 'study']) assert.ok(n(k) >= 2, k + ' in ' + JSON.stringify(did));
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
