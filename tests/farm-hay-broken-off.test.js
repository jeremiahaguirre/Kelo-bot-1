'use strict';
// He turns on the spot instead of being round in one picture (js/farmbarnwork.js farmFaceTo); feeding broken off: what the cows have stays and counts, the fork goes home in his hands (js/farmhay.js)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), fn = (src, name) => { const a = src.search(new RegExp('(async )?function ' + name + '\\(')); let i = src.indexOf(') {', a) + 2, d = 0; const b = i; for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && !--d) break; } assert.ok(a >= 0 && b > a, name); return src.slice(a, i + 1); };
test('a turn of 170 degrees takes most of a second, no picture turns him more than 13 degrees, the walk\'s own heading goes along', async () => {
  let t = 0; const state = { botRotY: 0, riding: null }, keloGroup = { rotation: { y: 0 } }, keloMotion = { heading: 0 }, seen = [];
  const farmUntil = async f => { for (let i = 0; i < 400; i++) { t += 33; const ok = f(); seen.push(state.botRotY); keloGroup.rotation.y = state.botRotY; if (ok) return true; } return false; };
  const go = new Function('state', 'keloGroup', 'keloMotion', 'farmUntil', 'keloClock', 'manWrap', fn(read('js/farmbarnwork.js'), 'farmFaceTo') + 'return farmFaceTo;')(state, keloGroup, keloMotion, farmUntil, () => { const a = t; return () => t - a; }, a => Math.atan2(Math.sin(a), Math.cos(a)));
  await go(2.97); let was = 0; for (const y of seen) { assert.ok(Math.abs(y - was) < 13 / 57.3, String(y - was)); was = y; } assert.equal(state.botRotY, 2.97); assert.equal(keloMotion.heading, 2.97); assert.ok(t > 700 && t < 1500, String(t));
  state.riding = 'x'; await go(0); assert.equal(state.botRotY, 0);
});
test('every arrival at farm work turns that way', () => { for (const [f, n] of [['js/farm2year.js', 'farm2StandAt'], ['js/farmsheds.js', 'farmShedStand'], ['js/farmbarnwork.js', 'farmBarnSpot']]) { const s = fn(read(f), n); assert.match(s, /farmFaceTo\(q\.face\)/, n); assert.ok(!/botRotY = /.test(s), n); } });
const feed = async (cut, n = 2) => {
  const L = [], C = { live: null, piles: [] }, X = {}, hay = { heap: {} }; let left = cut;
  const step = name => async () => { L.push(name); return --left !== 0; }, args = { farmHayFed: C, farmHay: hay, state: {}, farm2State: () => X, farm2V: { big: [] }, farmHayLeft: () => 0, farmBarnStill: () => null, farmBarnReady: step('go'), farmHayFeedPlaces: (w, k) => Array(k).fill({ at: {} }),
    farmHayFork: step('fork'), farmHayMore: step('more'), farmGo: step('go'), farmHayToss: step('toss'), farmHayCarry: () => {}, farmHayHome: async () => { L.push('home'); }, farmHayForkEnd: () => { L.push('end'); }, farmHayPileOff: () => {} };
  const go = new Function(...Object.keys(args), fn(read('js/farmhay.js'), 'farmHayFeed') + 'return farmHayFeed;')(...Object.values(args)); return { r: await go(60 * n, 1, 'pen', () => null), C, L, hay };
};
test('broken off after the first forkful: half of it counts and stays till it is booked, the fork goes home', async () => { const q = await feed(4); assert.equal(q.r, false); assert.equal(q.C.part, 0.5); assert.ok(q.C.live.done); assert.equal(q.L.at(-1), 'home'); assert.ok(!q.L.includes('end')); });
test('broken off before any of it: nothing counts, nothing lies there; and to its end: all of it', async () => { const a = await feed(2); assert.equal(a.r, false); assert.equal(a.C.part, 0); assert.equal(a.C.live, null); assert.equal(a.L.at(-1), 'home'); const b = await feed(99); assert.equal(b.r, true); assert.equal(b.C.part, 1); assert.equal(b.hay.heap, null); });
