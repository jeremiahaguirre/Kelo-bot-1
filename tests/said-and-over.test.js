'use strict';
// What he says at a step is over with it, and a practice round goes somewhere real.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
test('a step\'s words stay while it lasts and 8 s at least, then go; other words are left alone', () => {
  const src = read('basements.js'), state = { moodTitle: '', speechBubble: '' }, todo = []; let now = 0;
  const c = vm.createContext({ state, renderAllUI() {}, Date: { now: () => now }, setTimeout: (f, ms) => { todo.push([now + ms, f]); return 0; }, Math, String }), run = to => { now = to; todo.splice(0).forEach(q => (q[0] <= now ? q[1]() : todo.push(q))); };
  vm.runInContext(src.slice(src.indexOf('const TRIP_SAID_MS'), src.indexOf('// --- The trip itself')) + ';globalThis.say = tripMood;', c);
  c.say('Turning the bowl', 'Bevel rubbing.'); run(60000); assert.equal(state.speechBubble, 'Bevel rubbing.'); c.say('Turning the bowl'); run(61000); assert.equal(state.speechBubble, 'Bevel rubbing.');
  c.say('Taking the lift'); run(61001); assert.equal(state.speechBubble, '', 'its step is over');
  c.say('A', 'Short.'); c.say('B'); run(65000); assert.equal(state.speechBubble, 'Short.', 'time to read it'); run(69100); assert.equal(state.speechBubble, '');
  c.say('Column lift 1 of 4', 'One at a time.'); c.say('Column lift 2 of 4'); run(90000); assert.equal(state.speechBubble, 'One at a time.', 'a numbered step goes on'); c.say('Raising it'); run(90001); assert.equal(state.speechBubble, '');
  c.say('A', 'One.'); c.say('B'); c.say('C', 'Two.'); run(199000); assert.equal(state.speechBubble, 'Two.'); c.say('D'); state.speechBubble = 'From someone else.'; run(220000); assert.equal(state.speechBubble, 'From someone else.');
});
test('a practice round: a pad or a road 30 to 90 units off that the planner can reach; a slow machine 45 at most; else the old spot', async () => {
  const src = read('skills.js'), roads = read('roads.js'), i = roads.indexOf('const KELO_ROADS = ['), asked = []; let ways = () => [{ x: 0, z: 0 }];
  const c = vm.createContext({ Math, Array, Number, console, MAIN_STREET: { w: 9 }, shoreApronLine: () => [[0, 0], [1, 0]], SHORE_GROUND_GRID: { line: [[0, 0], [1, 0]] }, drvPlanFor: async (v, p) => { asked.push(p); return ways(p); } });
  c.KELO_ROADS = [{ id: 'yard_street', kind: 'paved', pts: [[18, -106], [106, -106]] }, { id: 'pass_pad_north', kind: 'gravel', pts: [[68, -58], [75, -58]] }, { id: 'garden_lane', kind: 'path', pts: [[62, -140], [62, -60]] }, { id: 'main_street', walkOnly: true, kind: 'gravel', pts: [[62, -100], [62, -60]] }]; assert.ok(i > 0);
  vm.runInContext(src.slice(src.indexOf('const PRACTICE_ROUND'), src.indexOf('// One real practice session')) + ';globalThis.place = practicePlace;', c);
  const v = { name: 'A dump truck', x: 62, z: -106 }, far = p => Math.hypot(p.x - v.x, p.z - v.z);
  for (let n = 0; n < 20; n++) { const p = await c.place(v, 'truck', 0); assert.ok(far(p) >= 30 && far(p) <= 90, JSON.stringify(p)); assert.ok(p.z === -58 || p.z === -106, 'on a road or a pad, never on a garden path'); }
  const slow = await c.place({ ...v, name: 'A bulldozer' }, 'truck', 9); assert.ok(far(slow) <= 45); assert.equal(await c.place(v, 'air', 3), null);
  ways = () => null; asked.length = 0; assert.equal(await c.place(v, 'truck', 0), null); assert.ok(asked.length <= 4); ways = () => undefined; assert.equal(await c.place(v, 'truck', 0), null);
  // (the low-loader bends: the planner answers for it by the roads only and else says nothing, so it was told "no room" everywhere)
  c.vehicleMeshes = { ll: {}, dt: {} }; c.drvSize = v => ({ artic: v.id === 'll' }); c.drvPlanFor = async (v, p, o = {}) => (v.id === 'll' && !o.grid ? undefined : o.grid && v.id !== 'll' ? null : [{ x: 0, z: 0 }]);
  assert.ok(await c.place({ ...v, id: 'll', name: 'A low-loader' }, 'lowloader', 0), 'the low-loader has a round'); assert.ok(await c.place({ ...v, id: 'dt' }, 'truck', 0));
  // (and rather a place it gets home from on ahead; with none, still the first it can reach)
  c.llWayOut = async (r, p) => p.x > 100; for (let n = 0; n < 5; n++) assert.ok((await c.place({ ...v, id: 'll', kind: 'lowloader' }, 'lowloader', 0)).x > 100); const no = []; c.llWayOut = async (r, p) => { no.push(p); return false; }; assert.ok(await c.place({ ...v, id: 'll', kind: 'lowloader' }, 'lowloader', 0)); assert.ok(no.length > 2 && no.every((p, i) => no.every((q, j) => i === j || Math.hypot(p.x - q.x, p.z - q.z) >= 15)), 'never two places side by side');
  assert.match(src, /await practicePlace\(v, c\.kind, level\) \|\| practiceWaypoint/); assert.doesNotMatch(src, /of \$\{laps \+ 1\}/);
});
test('a practice in the air is a real round, 60 units off at least; on wheels with no place to go there is none', () => {
  const src = read('skills.js'), c = vm.createContext({ Math, WORLD_MIN_X: -500, WORLD_MAX_X: 500, WORLD_VALLEY_MIN_Z: -500, WORLD_MAX_Z: 100 });
  vm.runInContext(src.slice(src.indexOf('function practiceWaypoint'), src.indexOf('// A real place for a round')) + ';globalThis.way = practiceWaypoint;', c);
  for (let n = 0; n < 40; n++) { const p = c.way({ x: 0, z: -100 }, 'air', 0, 0), d = Math.hypot(p.x, p.z + 100); assert.ok(d > 59 && d < 61, String(d)); assert.ok(p.z <= 8.6); }
  assert.equal(c.way({ x: 0, z: -100 }, 'truck', 5, 0), null); assert.equal(c.way({ x: 0, z: 400 }, 'air', 0, 0), null);
});
