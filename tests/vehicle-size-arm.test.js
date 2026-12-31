'use strict';
// js/driving.js drvReach: the planners' length goes with the arm as it is held now (BUG-673: planned 1.6 u too short, the bucket stood against the truck)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');

function digger(long = 6) {
  const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
  const driving = read('driving.js'), size = driving.slice(driving.indexOf('function drvSize('), driving.indexOf('// --- Grids'));
  let t = 1000;
  const ctx = vm.createContext({ THREE, Math, Map, Set, console, performance: { now: () => t }, window: { KELO_SOLID_OFF: true }, state: { vehicles: [], riding: null, botPos: { x: 0, z: 0 }, botRotY: 0 }, vehicleMeshes: {} });
  vm.runInContext(`${read('vehiclesolid.js')}\nconst drvDims = {}, DRV_BOAT_BEAM_M = [], DRV_WIDTH_M = {}, DRV_TRACKED = new Set(['excavator']);\n${size}\nthis.drvSize = drvSize; this.vsExtent = vsExtent;`, ctx);
  const box = (x, y, z) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z), new THREE.MeshStandardMaterial());
  const v = { id: 'dig-1', kind: 'excavator', name: 'A digger', x: 0, z: 0 }, m = new THREE.Group(), body = box(4, 2, 3), house = new THREE.Group(), arm = new THREE.Group(), stick = box(long, 0.5, 0.5);
  body.position.y = 1.2; stick.position.x = long / 2; arm.position.set(1, 3, 0); arm.add(stick); house.add(arm); m.add(body); m.add(house); m.userData.house = house; m.userData.boom = arm;
  ctx.vehicleMeshes[v.id] = m; m.updateMatrixWorld(true);
  const stand = (up, turn = 0) => { arm.rotation.z = up; house.rotation.y = turn; m.updateMatrixWorld(true); t += 100; const d = ctx.drvSize(v, m); return { d, nose: d.cx + d.len / 2, tail: d.cx - d.len / 2, seen: ctx.vsExtent(v.id, m) }; };
  return { stand };
}

it('the arm let down, the nose is as far ahead as it is drawn; drawn in again, as before', () => {
  const D = digger(), up = D.stand(1.3), down = D.stand(0), back = D.stand(1.3);
  assert.ok(down.nose > up.nose + 3, `${up.nose} -> ${down.nose}`);
  assert.ok(Math.abs(down.nose - down.seen.x1) < 0.4, `as drawn ${down.seen.x1}, planned ${down.nose}`);
  assert.ok(Math.abs(down.tail - up.tail) < 0.01, 'its tail stays');
  assert.ok(Math.abs(back.nose - up.nose) < 0.01);
  assert.equal(down.d.half, up.d.half); assert.equal(down.d.turnR, up.d.turnR);
});
it('the same stance, the same size kept', () => { const D = digger(), a = D.stand(0.4).d; assert.equal(D.stand(0.4).d, a); assert.equal(D.stand(0.401).d, a); });
it('its house turned aside: no change; measured so first, its nose is right once it is straight', () => {
  const D = digger(), a = D.stand(0); assert.equal(D.stand(0, 1.5).d, a.d);
  const E = digger(); E.stand(0, 1.5); const s = E.stand(0); assert.ok(Math.abs(s.nose - s.seen.x1) < 0.4, `as drawn ${s.seen.x1}, planned ${s.nose}`);
});
it('longer than is planned with: its tail is cut off, never its nose (the tow truck with its arm out, BUG-775)', () => {
  const D = digger(24), up = D.stand(Math.PI / 2), out = D.stand(Math.PI);   // (a long arm, up and then out behind)
  assert.equal(out.d.len, 18); assert.ok(out.seen.x0 < -20, `drawn to ${out.seen.x0}`);
  assert.ok(Math.abs(out.nose - up.nose) < 0.3 && out.nose > out.seen.x1 - 0.3, `nose ${up.nose} -> ${out.nose}, drawn ${out.seen.x1}`);
});
