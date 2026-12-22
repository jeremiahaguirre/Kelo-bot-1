// Waiting for him to arrive somewhere never locks the page. Found 2026-12-22: one trip was waiting for him to walk
// to the north building (js/workshopnorth.js wnWaitWhileWalking) while another had sat him down at NetNode. The wait
// answered at once, "he is seated", was asked again, and so on without a pause: the page stood still for 15 s.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, `${a} not found`); return s.slice(i, j); };

const north = read('js/workshopnorth.js'), inside = read('js/interiors.js'), post = read('js/postoffice.js');
const CODE = cut(post, 'function waitForArrival(', '// Commit alongside') +
  cut(inside, 'function interiorAwaitReady(', 'function interiorShouldLeave(') +
  cut(inside, 'const interiorBaseWait', '// While he sits at the cafe table') +
  cut(north, 'async function wnWaitWhileWalking(', '// The visit: walk to its south door');

// The turns of the clock (timers) the page gets in 5 s of game time; the clock
// moves on with every timer, and a little with each look at it, so a loop without a timer ends too
async function waited(visit, target, bot) {
  let now = 1e6, turns = 0;
  const q = [];
  const ctx = {
    console, Promise, Math, INTERIOR_SPECS: {}, TOWN_LOCATIONS: { post_office: { x: 99, z: 99 } }, interiorLastExit: null, interiorVisitNow: visit,
    state: { targetPos: target, botPos: bot }, interiorKeyForTarget: () => (visit ? visit.key : null), interiorEnsureVisit: () => null,
    arrivalNear: () => 1.5, keloArrivedAt: () => true, mailOfficeVisit: () => false,
    Date: { now: () => (now += 1) }, setTimeout: (f, ms) => { q.push({ at: now + (ms || 0), f }); q.sort((a, b) => a.at - b.at); }
  };
  ctx.tripPause = ms => new Promise(r => ctx.setTimeout(r, ms));
  vm.createContext(ctx);
  vm.runInContext(CODE + '\nthis.wait = wnWaitWhileWalking;', ctx);
  let done = false;
  ctx.wait({ x: 40, z: -30 }).then(() => { done = true; });
  const until = now + 5000;
  while (!done && now < until) {
    await new Promise(r => setImmediate(r));
    if (!q.length) break;
    const e = q.shift(); now = Math.max(now + 1, e.at); turns++; e.f();
  }
  return { done, turns };
}

test('he sits inside on another trip: the page goes on meanwhile', async () => {
  const visit = { key: 'cyber', leaving: false, readyAt: 1, ready: Promise.resolve(true), done: new Promise(() => {}) };
  const r = await waited(visit, { x: -7, z: 3 }, { x: -7, z: 3 });
  assert.equal(r.done, false, 'it did not run its whole 15 s in one go');
  assert.ok(r.turns >= 15 && r.turns < 100, `a pause between two looks (${r.turns} in 5 s)`);
});

test('he stands at the end of another walk: the page goes on meanwhile', async () => {
  const r = await waited(null, { x: 10, z: 3 }, { x: 10, z: 3 });
  assert.equal(r.done, false);
  assert.ok(r.turns > 15, `${r.turns} turns of the clock in 5 s`);
});
