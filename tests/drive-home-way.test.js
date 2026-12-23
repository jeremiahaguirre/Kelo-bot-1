'use strict';
// js/trips.js canDriveWay (BUG-263, BUG-290): whether a vehicle can be driven to a place is asked of the planner that will drive it there, not
// of the straight line, which runs over the town and the hills: vehicles stayed out for good.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const WORLD = `worldObstacles.length = 0; const V = { id: 't', name: 'A pickup truck', kind: 'pickup', x: -40, z: -24, rotY: 0 }; state.vehicles = [V]; vehicleMeshes.t = { position: { x: V.x, y: 0, z: V.z } };
  drvSize = () => ({ kind: 'pickup', len: 7, half: 1.6, cx: 0, turnR: 4.5, v: V }); drvOtherVehicles = () => []; groundTooSteep = () => false; islandContains = () => true; getAnalyticalGroundHeight = () => 1;
  let snowy = false; snowLies = () => snowy; state.riding = null; state.botPos = { x: 5, z: 40 }; state.botRotY = 1; state.speechBubble = 'hm'; const BAY = { x: 24.2, z: -4.6 }; setTimeout = f => { Promise.resolve().then(f); return 0; };`;
const play = body => { const { run } = loadBundle(); return run(`(async () => { ${WORLD} ${body} })()`).then(JSON.parse); };

describe('can it be driven there?', () => {
  it('a pickup west of the town gets home round it, though the straight line runs through it', async () => {
    const r = await play(`const way = await drvPlanFor(V, BAY); return JSON.stringify({ line: canDriveThere(V, BAY), way: await canDriveWay(V, BAY), n: way.length, town: way.some(q => tripTownBox(q.x, q.z)), end: way[way.length - 1] });`);
    assert.equal(r.line, false); assert.equal(r.way, true); assert.equal(r.town, false); assert.deepEqual(r.end, { x: 24.2, z: -4.6 });
  });
  it('a question leaves nothing behind: he sits nowhere, stands where he stood, the driving knows nothing of it', async () => {
    const r = await play(`const see = () => JSON.stringify([state.riding, state.ridingMode, state.botPos, state.botRotY, state.speechBubble, drvState, drvLog, manState, currentPathPartial, drvAhead.on, drvLastRoute]), a = see(); await drvPlanFor(V, BAY); return JSON.stringify([a, see()]);`);
    assert.equal(r[1], r[0]);
  });
  it('shut in all round there is no way, and he does not set off', async () => {
    const r = await play(`for (const [x, z, w, d] of [[-40, -34, 24, 2], [-40, -14, 24, 2], [-52, -24, 2, 22], [-28, -24, 2, 22]]) worldObstacles.push(obstacleBox(x, z, w / 2, d / 2)); return JSON.stringify([await drvPlanFor(V, BAY), await canDriveWay(V, BAY, true)]);`);
    assert.deepEqual(r, [null, false]);
  });
  it('its own body, drawn round him as he stands by it, is no wall', async () => {
    const r = await play(`worldObstacles.push(obstacleBox(-40, -24, 4, 2, { parkedMachine: 't' })); for (let x = -44; x <= -36; x++) for (const z of [-26.5, -21.5]) worldObstacles.push({ x, z, r: 0.6, drawn: true }); for (const x of [-45, -35]) for (let z = -26; z <= -22; z++) worldObstacles.push({ x, z, r: 0.6, drawn: true }); const n = worldObstacles.length, ok = await canDriveWay(V, BAY); return JSON.stringify([ok, worldObstacles.length === n]);`);
    assert.deepEqual(r, [true, true]);
  });
  it('snow on the way keeps it from going out, not from coming home', async () => {
    const r = await play(`snowy = true; return JSON.stringify([await canDriveWay(V, BAY), await canDriveWay(V, BAY, true)]);`);
    assert.deepEqual(r, [false, true]);
  });
});
