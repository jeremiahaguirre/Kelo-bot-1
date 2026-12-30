'use strict';
// The mixer stopped at the fuel trailer, 7.7 u short of its place at the pump, and he got in again and drove a loop of 90 u to stand nearer: a minute more than on live.
// js/fueldepot.js fuelToPump, fuelInReach
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const SET = `const v = { id: 'm', kind: 'mixer', name: 'A concrete mixer truck', x: -6.4, z: -150, rotY: 0 }, pump = { x: -11, z: -145.6 }, bay = { x: -11, z: -156 }; vehicleMeshes.m = { position: { x: -6.4, y: 0, z: -150 }, rotation: { y: 0 } }; worldObstacles.length = 0;
  let filler = { x: -8, y: 1, z: -148 }; const at = { x: -11, y: 1, z: -146 }; fuelRigs.diesel = { home: { localToWorld: () => at, matrixWorld: null }, hook: { clone: () => ({}) }, out: { clone: () => ({ transformDirection: () => ({ x: 0, z: -1 }) }) } };
  fuelFillers = () => [{ at: filler, stand: { x: filler.x, z: filler.z + 1 }, face: 0 }]; fuelRoundBox = () => null; fuelHoseWay = (a, b) => [a, b]; fuelBefore = p => p; fuelDrawnBoxes = () => []; pointBlocked = () => false; segmentClear = () => true;
  let lined = 0; fuelLineUp = async () => { lined++; return true; }; fuelDriveTo = async () => false;`;
const ask = body => { const { run } = loadBundle(); return Promise.resolve(run(`(async () => { ${SET} ${body} })()`)).then(r => JSON.parse(JSON.stringify(r))); };
describe('stopped short of the pump', () => {
  it('within its hose and with a way on foot: he fills up there', async () => {
    assert.deepEqual(await ask(`return [await fuelToPump(v, bay, '', pump, 'diesel'), lined];`), [true, 0]);
  });
  it('the hose too short, the nozzle shut in or no way round to the filler: he lines up as before', async () => {
    assert.deepEqual(await ask(`filler = { x: 4, y: 1, z: -150 }; const a = await fuelToPump(v, bay, '', pump, 'diesel'); return [a, lined];`), [true, 1]);
    assert.deepEqual(await ask(`pointBlocked = (x, z) => Math.hypot(x + 9.6, z + 146.9) < 0.1; await fuelToPump(v, bay, '', pump, 'diesel'); return lined;`), 1);
    assert.deepEqual(await ask(`segmentClear = () => false; pathLegSearch = () => ({ partial: true }); await fuelToPump(v, bay, '', pump, 'diesel'); return lined;`), 1);
  });
  it('what stands on his map is the same after the look', async () => {
    assert.deepEqual(await ask(`fuelDrawnBoxes = () => [{ x: 0, z: 0, r: 1 }]; const was = worldObstacles; fuelInReach(v, 'diesel', pump); return was === worldObstacles;`), true);
  });
});
