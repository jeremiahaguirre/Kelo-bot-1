'use strict';
// The world and chat part of the bug audit of 2026-12-21: each of these did nothing, or the wrong thing, before
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadBundle } = require('./bundle-sandbox');

const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));

test('BUG-16: "go to bed", a nap or a rest asked in chat sends him to his real sleep', async () => {
  const slept = [];
  const c = { console, state: { unlockedFeatures: {} }, goToSleep: async (why, where) => { slept.push([why, where]); return true; }, laTripPhase: () => 'home' };
  vm.createContext(c);
  vm.runInContext(src('conversation.js'), c);
  for (const m of ['Go to bed', 'please go to sleep', 'take a nap', 'could you get some rest?', 'Kelo, go to bed now']) {
    const r = c.parseChatActionRequest(m);
    assert.equal(r && r.label, 'Heading to bed', m);
    slept.length = 0;
    assert.equal(await r.run(), true, m);
    assert.deepEqual(plain(slept), [['Asked in Chat', null]], m);
  }
  for (const m of ['I had a good nap', "don't go to bed", 'the rest of the day was nice']) assert.equal(c.parseChatActionRequest(m), null, m);
  // on his LA trip his bed is a train ride away: he says so and does not lie down
  c.laTripPhase = () => 'la';
  slept.length = 0;
  const away = c.parseChatActionRequest('go to bed');
  assert.match(away.reply, /at home/);
  assert.equal(await away.run(), false);
  assert.equal(slept.length, 0);
});

test('BUG-19: a job page reaches the diary, headed by the job', () => {
  const { ctx, run } = loadBundle();
  ctx.renderAllUI = () => {};
  run(`state.diaryEntries = []; state.moodTitle = 'Clearing: the bulldozer'; state.moodEmoji = '🚜';
    addDiaryEntry('I stripped the topsoil.'); addDiaryEntry('I fired the face.', { title: 'Fired the quarry face', emoji: '🧨' }); addDiaryEntry('');`);
  const d = plain(run('state.diaryEntries'));
  assert.equal(d.length, 2);
  assert.deepEqual([d[0].text, d[0].mood], ['Dear Diary, I fired the face.', '🧨 Fired the quarry face']);
  assert.deepEqual([d[1].text, d[1].mood], ['Dear Diary, I stripped the topsoil.', '🚜 Clearing: the bulldozer']);
  assert.ok(d.every(e => e.time && typeof e.vitals === 'string' && e.location === 'The road works'));
});

test('BUG-19: grading a road to its end writes one page; a grade that stopped short writes none', async () => {
  const { ctx, run } = loadBundle();
  ctx.renderAllUI = () => {};
  run(`state.diaryEntries = [];
    rwEdit = () => testEdit; var testEdit = { x: 0, z: 0, toX: 64, toZ: 0, grade: { done: 0, m3: 12 } };
    rwGearOwned = () => ({ id: 'g', name: 'A motor grader' }); driveVehicle = async () => true; gradePlan = e => e.grade;
    gradeStartPass = gradeEndPass = () => {}; rwWatch = gradeWatch = () => () => {}; rwStepName = () => 'Grading'; gainSkill = () => {};
    var testDrive = 'unreachable'; gradeDriveTo = async (e, v, to, end, dir, label) => (/second pass/.test(label) ? testDrive : true);   // (both passes go forward, BUG-74)`);
  assert.equal(await run(`gradeRoadPasses({ data: {} }, 'graded', 'x')`), 'unreachable');
  assert.equal(run('state.diaryEntries.length'), 0);
  run('testDrive = true');
  assert.equal(await run(`gradeRoadPasses({ data: {} }, 'graded', 'x')`), true);
  const d = plain(run('state.diaryEntries'));
  assert.equal(d.length, 1);
  assert.match(d[0].text, /I graded 40 m of road with the motor grader: about 12 m³/);
  assert.equal(d[0].mood, '🚜 Graded the road');
});

test('BUG-21: he does not hop into or through something solid', () => {
  const { run } = loadBundle();
  run(`worldObstacles = [{ x: 10, z: 10, r: 1 }, { x: 0, z: 0.8, hw: 3, hd: 0.05 }]; keloFloorAt = () => 1;`);
  const clear = (x, z, fx, fz) => run(`keloJumpClear(${x}, ${z}, { trip: false, pos: { x: ${fx}, z: ${fz} } })`);
  assert.equal(clear(10, 10, 10, 8.4), false, 'into a round obstacle');
  assert.equal(clear(0, 1.6, 0, 0), false, 'over a thin wall between here and there');
  assert.equal(clear(30, 31.6, 30, 30), true, 'open ground');
});

test('BUG-22: a gamepad stick moves the view like the on-screen joystick, and lets go', () => {
  const { ctx, run } = loadBundle();
  const hook = run(`keloFrameHooks.map(h => h.fn).find(f => String(f).includes('pollGamepad'))`);
  assert.ok(hook, 'nextgen-ui.js polls the gamepad each frame');
  run('state.isSleeping = true');
  let axes = [1, 0], menu = false;
  ctx.document.body.classList.contains = n => n === 'menu-open' && menu;
  ctx.navigator.getGamepads = () => [null, { connected: true, mapping: 'standard', axes }];
  const stick = () => { hook(1); const s = run('exploreCam.stick'); return [s.x, s.y]; };
  assert.deepEqual(stick(), [0, 0], 'pushed since before it was ever seen at rest: a stuck or foreign device');
  axes = [0.05, 0]; stick(); axes = [0.4, 0];
  assert.deepEqual(stick(), [0, 0], 'a worn stick that rests a little off the middle');
  axes = [1, 0];
  assert.deepEqual(stick(), [1, 0]);
  axes = [0, -0.5];
  const half = stick();
  assert.equal(half[0], 0);
  assert.ok(half[1] < -0.3 && half[1] > -0.5, `half push: ${half[1]}`);
  axes = [0.1, 0.1];
  assert.deepEqual(stick(), [0, 0], 'a resting stick is still');
  axes = [1, 0]; stick(); run('exploreLetGo()');
  assert.deepEqual(stick(), [0, 0], 'Follow was asked for: the stick has to come to rest first');
  axes = [0, 0]; stick(); axes = [1, 0];
  assert.deepEqual(stick(), [1, 0]);
  menu = true;
  assert.deepEqual(stick(), [0, 0], 'not behind an open menu');
  menu = false; stick();
  ctx.navigator.getGamepads = () => [];
  assert.deepEqual(stick(), [0, 0], 'unplugged: it stops');
  run('exploreCam.stick.id = 7; exploreCam.stick.x = 0.4');
  ctx.navigator.getGamepads = () => [{ connected: true, mapping: 'standard', axes: [1, 0] }];
  assert.deepEqual(stick(), [0.4, 0], 'a finger on the joystick wins');
});

test('BUG-23: mist, puddles, ripples and fireflies follow the real rain', () => {
  for (const f of ['realism.js', 'nextgen-world.js']) {
    const line = src(f).match(/const raining = (.+);/);
    assert.ok(line, f);
    const rain = is => vm.runInNewContext(line[1], { state: {}, isRaining: () => is });
    assert.equal(rain(true), true, `${f}: raining`);
    assert.equal(rain(false), false, `${f}: dry`);
  }
});

test('BUG-23: the street puddles lie clear of every building in town', () => {
  const { run } = loadBundle();
  const block = src('realism.js').match(/\/\/ 5\. Rain puddles[\s\S]*?(\[\[.+?\]\])\.forEach/);
  const spots = JSON.parse(block[1]);
  assert.equal(spots.length, 5);
  const built = plain(run('[...Object.values(TOWN_BUILDINGS), HOUSE, STOREHOUSE, MUSEUM]'));
  for (const [x, z, r] of spots) {
    for (const [dx, dz] of [[0, 0], [r * 1.3, 0], [-r * 1.3, 0], [0, r * 0.9], [0, -r * 0.9]]) {
      const hit = built.find(b => Math.abs(x + dx - b.x) < b.w / 2 && Math.abs(z + dz - b.z) < b.d / 2);
      assert.ok(!hit, `puddle at ${x}, ${z} is under a building at ${hit && hit.x}, ${hit && hit.z}`);
    }
  }
});

test('BUG-32: a blast shakes the picture, less further away, and it comes to rest exactly', () => {
  const { ctx, run } = loadBundle();
  const calls = [];
  ctx.testCam = { isPerspectiveCamera: true, aspect: 1.5, position: { x: 0, y: 10, z: 0 }, setViewOffset: (...a) => calls.push(a), clearViewOffset: () => calls.push('clear') };
  run('camera = testCam');
  const most = x => {
    calls.length = 0;
    run(`blastShakeStart({ x: ${x}, z: 0 }); for (let i = 0; i < 120; i++) blastShakeFrame(1 / 60);`);
    if (!calls.length) return 0;
    assert.equal(calls[calls.length - 1], 'clear');
    assert.equal(calls.filter(c => c === 'clear').length, 1);
    for (const c of calls.slice(0, -1)) assert.deepEqual([c[0], c[1], c[4], c[5]], [1500, 1000, 1500, 1000], 'same picture shape');
    return Math.max(...calls.slice(0, -1).map(c => Math.abs(c[3])));
  };
  const near = most(20), far = most(150);
  assert.ok(near > 3 && near <= 12, `near ${near}`);
  assert.ok(far > 0 && far < near / 2, `far ${far}`);
  assert.equal(most(250), 0, 'too far to feel');
  assert.deepEqual(plain(ctx.testCam.position), { x: 0, y: 10, z: 0 }, 'the camera itself never moves');
  ctx.keloReducedMotion = true;
  assert.equal(most(20), 0, 'reduced motion');
  assert.match(String(run('blastEffect')), /blastShakeStart\(p\)/);
});

test('BUG-35: the visitor\'s name never goes into a photo search', () => {
  const { ctx, run } = loadBundle();
  ctx.talkVisitorName = () => 'Rosalind Quill';
  assert.equal(run(`refpCleanQuery('Rosalind Quill by a lake')`), 'by a lake');
  assert.equal(run(`refpCleanQuery('portrait of rosalind in autumn')`), 'portrait of in autumn');
  assert.equal(run(`refpCleanQuery('Rosalind')`), null);
  ctx.talkVisitorName = () => '';
  assert.equal(run(`refpCleanQuery('canoe on a lake')`), 'canoe on a lake');
});

// js/polish.js with just enough of a page: a store that holds the bond, and the elements it draws into
function polishPage(startMs, bond) {
  let now = startMs, frame;
  const store = new Map(), els = {}, toasts = [];
  const el = () => ({ innerHTML: '', textContent: '', classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener() {}, setAttribute() {}, querySelectorAll: () => [], appendChild() {}, remove() {} });
  class TestDate extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  const ctx = {
    console, Date: TestDate, state: { wallet: 0 }, setTimeout() {},
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    document: { readyState: 'complete', body: el(), getElementById: id => (['bondSummary', 'feedList', 'milestonesList', 'memoriesList'].includes(id) ? els[id] || (els[id] = el()) : null), addEventListener() {}, createElement: el, querySelector: () => null },
    keloEveryFrame: f => { frame = f; }, showToast: t => toasts.push(t),
    escapeHtml: v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  };
  ctx.window = ctx;
  const key = src('polish.js').match(/BOND_KEY = '([^']+)'/)[1];
  if (bond) store.set(key, JSON.stringify(bond));
  vm.createContext(ctx);
  vm.runInContext(src('polish.js'), ctx);
  let t = 0;
  return { els, toasts, saved: () => JSON.parse(store.get(key)), at: ms => { now = ms; frame(t += 1000); } };
}

test('BUG-29: a page left open gets a new day at midnight, and the streak keeps growing', () => {
  const day = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
  const p = polishPage(day(21, 20));
  assert.equal(p.saved().streak, 1);
  p.at(day(21, 23, 59));
  assert.equal(p.saved().lastVisitDay, '2026-12-21');
  p.at(day(22, 0, 1));
  assert.deepEqual([p.saved().lastVisitDay, p.saved().dailyDay, p.saved().streak, p.saved().surpriseReady], ['2026-12-22', '2026-12-22', 2, true]);
  assert.equal(p.toasts.filter(t => /new day/i.test(t)).length, 1);
  const xp = p.saved().bondXp;
  p.at(day(22, 0, 2));
  assert.equal(p.saved().bondXp, xp, 'once a day only');
  p.at(day(23, 9)); p.at(day(24, 9));
  assert.equal(p.saved().streak, 4);
});

test('BUG-33: feed, memory and keepsake text is drawn as text, never as HTML', () => {
  const bad = '<img src=x onerror=1>';
  const p = polishPage(new Date(2026, 11, 21, 12).getTime(), {
    lastVisitDay: '2026-12-21', dailyDay: '2026-12-21', streak: 1, bondXp: 0,
    memories: [{ id: 'm', title: bad, caption: bad, icon: bad, date: bad }], feed: [{ id: '"><b>', text: bad, icon: bad, liked: false }]
  });
  for (const id of ['feedList', 'memoriesList']) {
    assert.ok(p.els[id].innerHTML.includes('&lt;img src=x'), id);
    assert.ok(!p.els[id].innerHTML.includes('<img'), id);
  }
  assert.ok(!p.els.feedList.innerHTML.includes('"><b>'));
});
