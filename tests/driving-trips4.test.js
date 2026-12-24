'use strict';
// Driving trips #4: the grain truck at the buyer's place (BUG-553), and the loaded rig past the planner's grid (the quarry shift with LA)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

it('a farm machine with its nose at the place is there; one held far from it is not (BUG-553)', async () => {
  const { ctx, run } = loadBundle(); ctx.setTimeout = setTimeout; ctx.performance = performance;
  const go = off => { ctx.__off = off; return run(`(async () => { state.riding = 'g'; state.botPos = { x: 0, z: 0 }; farmImplState.strip = null; arrivalRadius = () => 0.3;
    const p = farmGo({ x: __off, z: 0 }, 900); drvState.nearEnough = { id: 'g', at: Date.now() + 1 }; state.targetPos = { x: 0, z: 0 }; return p; })()`); };
  assert.equal(await go(1), true); assert.equal(await go(9), false);
});
it('past the grid the rig goes by a point of the Quarry Haul Road, each half near enough to be planned', async () => {
  const { ctx, run } = loadBundle(); ctx.setTimeout = setTimeout;
  const r = JSON.parse(await run(`(async () => { const asked = []; pathOffGrid = p => p.x < -61; maintNote = () => {};
    articRouteSlow = async (v, A, f, g) => { asked.push(Math.hypot(g.x - f.x, g.z - f.z)); return [{ x: f.x, z: f.z }, { x: g.x, z: g.z }]; };
    const from = { x: -69, z: -102, h: -3 }, goal = { x: -274.6, z: -244.8, h: 0 }, w = await articOver({}, {}, from, goal);
    return JSON.stringify({ asked, end: w[w.length - 1], n: w.length, far: Math.hypot(goal.x - from.x, goal.z - from.z) }); })()`));
  assert.ok(r.far > 160 && r.n === 4 && r.asked.length === 2 && r.asked.every(d => d <= 150), JSON.stringify(r));
  assert.ok(Math.hypot(r.end.x + 274.6, r.end.z + 244.8) < 1e-6);
});
it('the drive counts the level place a bike was led to, only for that ride and that target (BUG-507)', () => {
  const fs = require('fs'), v = fs.readFileSync(require('path').join(__dirname, '../js/vehicles.js'), 'utf8'), d = fs.readFileSync(require('path').join(__dirname, '../js/driving.js'), 'utf8');
  assert.match(v, /led = mv && mv\.id === v\.id && Math\.hypot\(mv\.for\.x - arriveAt\.x/);
  assert.match(d, /if \(small && state\.riding\) drvState\.movedTo = \{ id: state\.riding, for:/);
});
