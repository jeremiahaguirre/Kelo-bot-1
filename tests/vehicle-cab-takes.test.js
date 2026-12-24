'use strict';
// A cab drawn in code with his marks in it, and a file with a whole cab of its own (cabFile): when the file comes after the vehicle was built, the
// vehicle's mesh gets the file's wheel, levers and marks too (js/vehicleglb.js vglbCabTakes). Without it he held a wheel that was not there and
// js/cabs.js left its own gear lever in the file's cab, his forearm in it all the time he sat there.
const { it } = require('node:test'), assert = require('node:assert/strict'), { createGameContext, runInCtx } = require('./harness'), THREE = require('../node_modules/three');
const run = (more = '') => { const ctx = createGameContext(['js/vehicleglb.js'], { THREE }); return JSON.parse(runInCtx(ctx, `(() => { const m = new THREE.Group(), w = new THREE.Group(), later = []; m.add(w); setTimeout = f => { later.push(f); return 1; };
  Object.assign(w.userData, { anchors: { hpoint: new THREE.Vector3() }, cabDrawn: 'x', cabFile: true }); Object.assign(m.userData, w.userData, { keloCab: { old: true } });
  Object.assign(w.userData, { controls: { steering: 1 }, anchorRot: {}, anchorOn: { grip_L: 1 }, glbModel: 'x.glb' }); ${more}
  vglbCabTakes(w); const see = () => ({ drawn: ['cabDrawn' in w.userData, 'cabDrawn' in m.userData], wheel: Boolean(m.userData.controls), on: Boolean(m.userData.anchorOn), file: m.userData.glbModel || null, old: 'keloCab' in m.userData, waits: later.length }); const a = see(); vehClimb = null; later.splice(0).forEach(f => f()); return JSON.stringify([a, see()]); })()`.replace('(() => {', '(() => { globalThis.vehClimb = null;'))); };
it('the vehicle takes the file\'s wheel, marks and name, and its cab is read anew', () => {
  const [a] = run(); assert.deepEqual(a, { drawn: [false, false], wheel: true, on: true, file: 'x.glb', old: false, waits: 0 });
});
it('not while he climbs in or out: right after', () => {
  const [a, b] = run('vehClimb = { on: true };'); assert.ok(a.old && !a.wheel && a.waits === 1, JSON.stringify(a)); assert.deepEqual(b, { drawn: [false, false], wheel: true, on: true, file: 'x.glb', old: false, waits: 0 });
});
