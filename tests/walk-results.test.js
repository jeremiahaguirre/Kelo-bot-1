'use strict';
// waitForArrival also ends when the walk gave up or ran out of time (BUG-48, 89, 90): what he went there for must
// not count then. This reads every game script and fails on a wait whose answer is thrown away with no look at
// where he stands before the next thing he waits for. Use walkThere(spot, 'the lake') (js/agent.js) and stop on false.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');

const JS = path.join(__dirname, '..', 'js');
// a look at where he stands: a distance, or one of the helpers that measure it
const LOOKS = /Math\.hypot\(|\bat\(\)|\b(atJobSpot|keloArrivedAt|arrivedAt|distanceTo\w+|keloAtVehicle|vorderAtSpot|nearDest|boatShoreSpots)\(/;

// 'file function': [how many, why it is here]. Take a line out (or lower it) when that code is fixed: the test
// also fails on an entry that is too high.
const KNOWN = {
  // for their owners to fix
  'assembly.js assemblyWalkTo': [1, 'Workshop'],
  'assembly.js learnToFly': [1, 'Workshop'],
  'assembly.js researchBuild': [1, 'Workshop'],
  'projects.js projectSetForks': [2, 'Workshop'],
  'maintenance.js maintLiftTow': [4, 'Driving'],
  'maintenance.js maintTowIn': [2, 'Driving'],
  'earthworks.js (top)': [1, 'Driving'],
  'shopmaker.js arrangeFlowersIn': [1, 'fix/ws-welding edits this file'],
  'shopmaker.js cookFoodOrder': [1, 'fix/ws-welding edits this file'],
  'shopmaker.js makerCastRun': [1, 'fix/ws-welding edits this file'],
  'shopmaker.js makerIdeaFromInternet': [1, 'fix/ws-welding edits this file'],
  'vehicles.js wadeIntoLake': [3, 'Driving (his words at the shore; the lake lesson itself is checkDeepWater)'],
  // nothing is taken as done by these walks
  'aircockpit.js airPreflight': [1, 'steps round the aircraft he already stands at'],
  'companions.js playFetch': [1, 'back to the yard between two throws'],
  'disposal.js sinkVehicleIntoPit': [1, 'steps back from the vehicle he drove to the rim'],
  'pastimes.js goSwimming': [1, 'the strokes of the swim, already in the water'],
  'vehicles.js goBoating': [1, 'rowing from place to place on the lake; the dock itself is looked at'],
  'vehicles.js travelTo': [1, 'gives no answer: its callers look where he stands'],
  'weather.js walkOnIce': [3, 'gliding about on the ice and back'],
  'wind.js crashInWind': [1, 'the balloon comes down where it is']
};

const isNode = v => v && typeof v === 'object' && typeof v.type === 'string';
const children = n => Object.values(n).flatMap(v => Array.isArray(v) ? v.filter(isNode) : isNode(v) ? [v] : []);
const isFn = n => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
const isLoop = n => /^(For|While|DoWhile)/.test(n.type);

function unchecked(src) {
  const out = [];
  const visit = (n, fn, name, loop) => {
    if (isFn(n)) { name = n.id ? n.id.name : n.given || name; fn = n; loop = null; }
    if (n.type === 'AssignmentExpression' && isFn(n.right) && n.left.name) n.right.given = n.left.name;
    if (n.type === 'VariableDeclarator' && n.init && isFn(n.init)) n.init.given = n.id.name;
    if (isLoop(n)) loop = n;
    const call = n.type === 'ExpressionStatement' && n.expression.type === 'AwaitExpression' && n.expression.argument;
    if (call && call.type === 'CallExpression' && call.callee.name === 'waitForArrival') {
      const until = to => src.slice(n.end, to).split(/\bawait\b/)[0];
      const again = loop && loop.test ? src.slice(loop.test.start, loop.test.end) : '';
      if (!LOOKS.test(until(fn ? fn.end : src.length)) && !LOOKS.test(again)) out.push({ name: name || '(top)', pos: n.start });
    }
    children(n).forEach(c => visit(c, fn, name, loop));
  };
  visit(acorn.parse(src, { ecmaVersion: 'latest' }), null, null, null);
  return out;
}

test('the check itself: a wait thrown away is found, one that is looked at is not', () => {
  const found = code => unchecked(`async function f(){ ${code} }`).length;
  assert.equal(found('await waitForArrival(1); state.hydration += 65;'), 1);
  assert.equal(found("if (x) await waitForArrival(1); await wait(5); if (Math.hypot(a, b) > 1) return;"), 1);
  assert.equal(found('await waitForArrival(1); if (Math.hypot(a, b) > 1) return false; drink();'), 0);
  assert.equal(found('if ((await waitForArrival(1)) === false) return false; drink();'), 0);
  assert.equal(found("if (!(await walkThere(s, 'the lake'))) return false; drink();"), 0);
  assert.equal(found('const at = () => near(p); for (let i = 0; i < 3 && !at(); i++) { await waitForArrival(1); } return at();'), 0);
  assert.equal(found('for (let i = 0; i < 3 && !nearDest(); i++) await waitForArrival(1);'), 0);
});

test('no walk is taken for an arrival without looking', () => {
  const count = {}, where = {};
  for (const f of fs.readdirSync(JS).filter(x => x.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(JS, f), 'utf8');
    if (!src.includes('waitForArrival')) continue;
    for (const u of unchecked(src)) {
      const k = `${f} ${u.name}`;
      count[k] = (count[k] || 0) + 1;
      (where[k] = where[k] || []).push(src.slice(0, u.pos).split('\n').length);
    }
  }
  const more = Object.keys(count).filter(k => count[k] > (KNOWN[k] ? KNOWN[k][0] : 0)).map(k => `js/${k.split(' ')[0]}:${where[k].join(',')} (${k.split(' ')[1]})`);
  assert.deepEqual(more, [], 'walks whose result is ignored: use walkThere');
  const less = Object.keys(KNOWN).filter(k => (count[k] || 0) < KNOWN[k][0]);
  assert.deepEqual(less, [], 'fixed: lower or remove these KNOWN entries');
});
