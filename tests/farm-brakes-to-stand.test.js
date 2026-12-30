'use strict';
// js/farmshunt.js farmStandStill: before a way is planned he stands, and he brakes to that stand: never dead from speed in one step, never set back afterwards
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { loadBundle } = require('./bundle-sandbox');
const SETUP = `const V = { id: 't', name: 'A tractor', kind: 'farmtractor', x: 0, z: 0, rotY: 0 }; state.vehicles = [V]; state.riding = 't'; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; state.targetPos = { x: 0, z: 9 }; manState.traj = null; drvState.rev = false;
  let room = true; farmPathClear = () => room; const me = { v: V, len: 8, half: 2, turnR: 5 }; drvRiding = () => me; keloMotion.speed = 4.5; keloMotion.lastStep = [0, 0.15];`;
const get = code => JSON.parse(loadBundle().run(`(() => { ${SETUP} ${code} })()`));
it('he brakes to his stand', () => {
  const r = get(`farmBrake(); const v = [4.5], z = []; for (let i = 0; i < 200; i++) { if (typeof keloSim !== 'undefined') keloSim.lastT = i; const q = manPose(1 / 30); if (!q) break; v.push(((q.z) - (z[z.length - 1] || 0)) * 30); z.push(q.z); } return JSON.stringify({ v, z, over: manState.traj === null, to: state.targetPos.z });`);
  assert.ok(r.v.length > 15, r.v.length + ' steps'); assert.ok(r.over); for (let i = 1; i < r.v.length; i++) { assert.ok(r.v[i - 1] - r.v[i] < 0.5, `${r.v[i - 1]} to ${r.v[i]}`); assert.ok(r.v[i] >= -1e-6); }
  assert.ok(Math.abs(r.z[r.z.length - 1] - r.to) < 0.02 && r.to > 1.5 && r.to < 2.5, 'about 2 u on: ' + r.to);
});
it('not where he stands already, backs, has no room or is on a planned way', () => {
  const r = get(`const say = f => { manState.traj = null; keloMotion.lastStep = [0, 0.15]; drvState.rev = false; room = true; f(); return farmBrake() === null; }; const mine = [];
    return JSON.stringify([say(() => { keloMotion.lastStep = [0, 0]; }), say(() => { keloMotion.lastStep = [0, -0.15]; }), say(() => { drvState.rev = true; }), say(() => { room = false; }), say(() => { manState.traj = mine; }), say(() => {})]);`);
  assert.deepEqual(r, [true, true, true, true, true, false]);
});
it('the line-up at a strip is planned once he stands', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/farm.js'), 'utf8'), at = src.indexOf('const lineUp = async () => {'), part = src.slice(at, at + 900);
  assert.ok(at > 0 && part.indexOf('farmStandStill()') > 0 && part.indexOf('farmStandStill()') < part.indexOf('farmLineUpPath('));
});
