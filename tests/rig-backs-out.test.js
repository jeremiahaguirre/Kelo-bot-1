'use strict';
// BUG-545: the low-loader, held by what stands there, backs out along its own tracks with its trailer where it came from, and goes on
const test = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('it goes back along its tracks, tractor and trailer, as far as asked; with no tracks straight back', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { maintNote = drvNote = () => {}; articRoom = () => () => 2;
    const me = { v: { id: 'rig' } }, u = { llAxle: { x: 0, z: -10 } }; vehicleMeshes.rig = { userData: u }; let q; const ways = [];
    // a bend to the right, 20 u long, the trailer cutting in behind it
    for (let i = 0; i <= 80; i++) { const h = i / 80 * Math.PI / 2, x = 12.7 * (1 - Math.cos(h)), z = 12.7 * Math.sin(h); u.llAxle = { x: x * 0.7, z: z - 9 }; drvArticTrail(q = { x, z }, h, me); }
    state.botPos = { ...q }; state.botRotY = Math.PI / 2; const last = { ...u.llAxle }; let took = null;
    tripReverse = async (v, to, speed, own, way) => { ways.push({ to, way: Boolean(way) }); if (way) { const P = [0, 0.25, 0.5, 1].map(way.at); way.each(P[3]); took = { P, back: { ...u.llBack }, ms: way.ms }; } return true; };
    const ok = await articBackOut(me.v, 8), after = u.llBack === undefined, n = drvState.articTrail.length;
    drvState.articTrail = null; state.botPos = { x: 5, z: 5 }; state.botRotY = 0; await articBackOut(me.v, 8);
    return JSON.stringify({ ok, took, last, after, n, ways }); })()`));
  assert.ok(r.ok && r.after);
  for (const p of r.took.P) assert.ok(Math.abs(Math.hypot(p.x - 12.7, p.z) - 12.7) < 0.05, 'on the arc it came by: ' + JSON.stringify(p));
  assert.ok(Math.hypot(r.took.P[0].axle.x - r.last.x, r.took.P[0].axle.z - r.last.z) < 0.01);
  const end = r.took.P[3]; assert.ok(Math.abs(end.axle.x - end.x * 0.7) < 0.05 && Math.abs(end.axle.z - (end.z - 9)) < 0.05, 'the axles too');
  assert.ok(end.h < Math.PI / 2 - 0.5 && r.took.ms > 6000 && r.took.ms < 6600 && r.n < 50);
  assert.deepEqual(r.took.back, end.axle);
  assert.equal(r.ways[1].way, false); assert.ok(Math.abs(r.ways[1].to.z + 3) < 1e-6);
});
test('held, its drive under way hears of it at once; no other drive does', async () => {
  const { run } = loadBundle();
  assert.deepEqual(JSON.parse(await run(`(async () => { drvNote = () => {}; state.botPos = { x: 1, z: 2 }; state.targetPos = { x: 9, z: 9 }; state.riding = 'rig'; drvState.articSolo = null; const a = drvArticHeld('a wall'), t = state.targetPos.x; drvState.articSolo = 'rig'; drvState.articHeld = null; const b = drvArticHeld('a wall'); return JSON.stringify([a, t, b, drvState.articHeld, state.targetPos.x]); })()`)), [false, 9, true, 'a wall', 1]);
});
test('no way for it with a side on the bank of the lake', async () => {
  const { run } = loadBundle();
  assert.deepEqual(JSON.parse(await run(`(async () => { worldObstacles.length = 0; drvBadGround = (x, z) => z > 20; drvInTown = () => false; const room = articRoom({ id: 'rig', kind: 'lowloader' }, { x: 0, z: 0 }, [{ x: 40, z: 0 }]); return JSON.stringify([10, 19, 21].map(z => room(20, z) > 0)); })()`)), [true, false, false]);
});
