'use strict';
// BUG-521: beside a pickup on the lift the look for its side went in under the sill to the frame, he walked up to that and stood in its side;
// and he set the tote of supplies down between himself and the truck, then stepped into it. The climb out of a cab: out over the step, then down
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const vm = require('node:vm'), THREE = require('three');
const createGameContext = () => vm.createContext({ THREE, Math, console, setTimeout, performance, smoothstep: x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); } }), runInCtx = (c, code) => vm.runInContext(code, c);
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
function setup() {
  const ctx = createGameContext(), g = src('garage.js');
  runInCtx(ctx, cut(g, 'function garageTripVehicle', '// Into his hands: a copy of model') + cut(g, 'async function garageStepTo', '// A part low down'));
  runInCtx(ctx, `
    var keloGroup = new THREE.Group(); keloGroup.position.set(-2.4, 0, 0);
    var indoorTrip = { active: true, pos: keloGroup.position, rotY: Math.PI / 2 }, wnTrip = { vehicle: { id: 'p' } }, workshopTrip = {};
    var wsAnimate = async (ms, f) => f(1), vehicleMeshes = { p: new THREE.Group() };
    // (a truck 2.6 wide: its painted side from 1.1 up, the frame deep under it from 0.3, a mirror 0.4 out)
    for (const [w, h, y, z, l] of [[2.6, 1, 1.6, 0, 7], [1.4, 0.8, 0.7, 0, 7], [3.4, 0.2, 1.8, 2.8, 0.2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), new THREE.MeshBasicMaterial()); b.position.set(0, y, z); vehicleMeshes.p.add(b); }
    vehicleMeshes.p.updateMatrixWorld(true);
    var went = []; var ctx9 = { site: { group: new THREE.Group() }, face() {}, walk: async (x, z) => { went.push([x, z]); keloGroup.position.set(x, 0, z); } };`);
  return ctx;
}
describe('beside the vehicle on the lift', () => {
  it('its side is its outside, not the frame in under it, and stays that when he has stepped up', async () => {
    const ctx = setup();
    const p = runInCtx(ctx, 'garageCarSide(0.45)'); assert.ok(Math.abs(p.x + 1.3) < 0.01, 'x ' + p.x);
    await runInCtx(ctx, 'garageStepTo(ctx9, garageCarSide(0.45))');
    const x = runInCtx(ctx, 'keloGroup.position.x'), q = runInCtx(ctx, 'garageCarSide(0.45)');
    assert.ok(x < -1.3 - 0.5 && x > -1.3 - 0.75, 'he stands at ' + x); assert.ok(Math.abs(q.x + 1.3) < 0.01, 'x ' + q.x);
  });
  it('the tote goes down behind him, not between him and the truck', async () => {
    const ctx = setup();
    runInCtx(ctx, cut(src('machines.js'), 'async function wsSetDownLow', 'function wsSetDownSupplies') + `
      var carriedObject = new THREE.Group(), bent = null, keloHandoffSettled = async () => {}, wsSetDownSupplies = () => {}, garageBendTo = async p => { bent = p; return null; };`);
    await runInCtx(ctx, 'wsSetDownLow({}, ["A pair of jack stands"])');
    const b = runInCtx(ctx, 'bent'); assert.ok(b.x < -2.4 - 0.5, 'at ' + b.x);
  });
});
describe('out of a cab', () => {
  it('he is out over the top step before he goes down to it, and up before he goes in', () => {
    const ctx = createGameContext();
    runInCtx(ctx, cut(src('kelo-cab.js'), 'const KELO_STEP_OUT', 'const KELO_STEP_NEAR') + cut(src('kelo-cab.js'), 'function keloCabPath', '// Key times') + `
      var P3 = (x, y, z) => new THREE.Vector3(x, y, z), at = (a, u, cab) => keloCabPath(a, [0, 0.5, 1], u, P3(0, 0, 0), cab), out = [P3(0, 3, 0), P3(0, 2, 2), P3(0, 0, 2)], inn = [P3(0, 0, 2), P3(0, 2, 2), P3(0, 3, 0)];`);
    const share = (c) => runInCtx(ctx, c);
    assert.ok(share('at(out, 0.2, true).z / 2 > (3 - at(out, 0.2, true).y) + 0.2')); assert.ok(share('(at(inn, 0.7, true).y - 2) > (2 - at(inn, 0.7, true).z) / 2 + 0.2'));
    assert.ok(share('Math.abs(at(out, 0.2, false).z / 2 - (3 - at(out, 0.2, false).y)) < 1e-9'), 'over a rim or a saddle as before');
  });
});
