'use strict';
// The garage hall's light (js/garagehall.js): it was nearly black at 22 h. Nine high bays on chains under the roof beams, and the north building's
// lamp comes over to him, as strong as it is dark, and is given back as it was.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { runInCtx, loadScript } = require('./harness'), { machineContext, THREE } = require('../scripts/machine-marks.cjs'), { read, shapes } = require('./machine-attach');
const SRC = fs.readFileSync(path.join(__dirname, '../js/garagehall.js'), 'utf8'), NORTH = fs.readFileSync(path.join(__dirname, '../js/workshopnorth.js'), 'utf8');
const part = SRC.slice(SRC.indexOf('const HALL_LAMPS = '), SRC.indexOf("if (typeof keloEveryFrame === 'function') keloEveryFrame(hallLampFrame);"));
const G = { x: 90, z: -127, w: 32, d: 26, h: 9.6 };
function world(dark) {
  const ctx = machineContext(), lamp = new THREE.PointLight(0xffffff, 0, 18, 1.6), north = new THREE.Group(); north.position.set(37.25, 0.5, -53.6); north.add(lamp); north.userData.lamp = lamp;
  Object.assign(ctx, { __n: north, __d: { dark, t: 0 }, THREE });
  runInCtx(ctx, `var smoothstep = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, skyDarkness = () => __d.dark, wnBuilt = { north: __n, hall: {} }, wnJobTrip = { active: false }, wnForkliftLit = false, hallTrip = { active: false }, indoorTrip = { active: false }, camera = null,
    keloClock = () => { const t = __d.t; return () => __d.t - t; }, KELO_LIGHTING = { lamps: { workshopBay: { intensity: 30, distance: 18, decay: 1.6 } } }, GARAGE_HALL = ${JSON.stringify(G)}, WORKSHOP_PAD_Y = 0.5; state = { botPos: { x: 90, z: -127 }, roofCutaway: false };
    ${part}`);
  const go = s => { for (let i = 0; i < s * 30; i++) runInCtx(ctx, '__d.t += 1000 / 30; hallLampFrame()'); }, at = (x, z) => runInCtx(ctx, `state.botPos = { x: ${x}, z: ${z} }`);
  return { ctx, lamp, north, go, at };
}
describe('the garage hall\'s light', () => {
  it('comes on over him in the dark without a jump, goes with him, stays off the walls, and goes out when he leaves', () => {
    const w = world(1); w.go(0.2); assert.ok(w.lamp.intensity > 5 && w.lamp.intensity < 40, 'it comes up: ' + w.lamp.intensity); w.go(1);
    assert.equal(Math.round(w.lamp.intensity), 62); const p = () => w.lamp.getWorldPosition(new THREE.Vector3()); w.north.updateMatrixWorld(true);
    assert.ok(Math.hypot(p().x - 90, p().z + 127) < 0.1 && p().y < 0.5 + 8.2, 'over him, under the lamps');
    w.at(104, -116); w.go(4); w.north.updateMatrixWorld(true); assert.ok(p().x <= 99.01 && p().z <= -119.99, 'clear of the walls ' + p().toArray());
    w.at(104, -100); w.go(2); assert.equal(w.lamp.intensity, 0); assert.equal(w.lamp.distance, 18);
  });
  it('is off by day, and gives way to a job in the north building', () => {
    const d = world(0); d.go(1); assert.equal(d.lamp.intensity, 0);
    const w = world(1); w.go(1); runInCtx(w.ctx, 'wnJobTrip.active = true'); w.lamp.intensity = 30; w.go(0.1); assert.equal(w.lamp.intensity, 30); assert.equal(w.lamp.distance, 18);
  });
  it('the high bays hang from the beams, at their real size', () => {
    const S = shapes(read(path.join(__dirname, '../assets/models/workshop/highbay.glb'))), lo = [0, 1, 2].map(i => Math.min(...S.map(s => s.lo[i]))), hi = [0, 1, 2].map(i => Math.max(...S.map(s => s.hi[i])));
    assert.ok(Math.abs(hi[0] - lo[0] - 0.33) < 0.017, 'across ' + (hi[0] - lo[0])); assert.ok(Math.abs(hi[1]) < 0.002 && Math.abs(lo[1] + 0.478) < 0.01, `${lo[1]}..${hi[1]}`);
    const H = JSON.parse(runInCtx(world(1).ctx, 'JSON.stringify(HALL_LAMPS)')); assert.ok(Math.abs(H.beam - (G.h - 0.65)) < 1e-9, 'the beams\' underside');
    const bays = Math.max(4, Math.round(G.w / 8)); H.x.forEach(x => assert.ok([...Array(bays + 1).keys()].some(k => Math.abs(-G.w / 2 + 0.3 + k * (G.w - 0.6) / bays - x) < 0.02), 'under a beam ' + x));
    assert.match(NORTH, /mmBox\(g, 0\.18, 0\.6, o\.d - 0\.4, navy, x, o\.h - 0\.65, 0\)/);
  });
});
