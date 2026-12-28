'use strict';
// js/driving.js drvSize: a vehicle measured while it is hidden is measured again once it is seen (BUG-603)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');

it('the size taken of a hidden vehicle is not kept: as wide as it is drawn as soon as it is seen', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
  const driving = read('driving.js'), size = driving.slice(driving.indexOf('function drvSize('), driving.indexOf('// --- Grids'));
  let t = 1000;
  const ctx = vm.createContext({ THREE, Math, Map, Set, console, performance: { now: () => t }, window: { KELO_SOLID_OFF: true }, state: { vehicles: [], riding: null, botPos: { x: 0, z: 0 }, botRotY: 0 }, vehicleMeshes: {} });
  vm.runInContext(`${read('vehiclesolid.js')}\nconst drvDims = {}, DRV_BOAT_BEAM_M = [], DRV_WIDTH_M = { pickup: 1.69 }, DRV_TRACKED = new Set();\n${size}\nthis.drvSize = drvSize;`, ctx);
  const v = { id: 'size-1', kind: 'pickup', name: 'A pickup truck', x: 0, z: 0 }, m = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(7, 2, 3.36), new THREE.MeshStandardMaterial());
  body.position.y = 1.2; m.add(body); ctx.vehicleMeshes[v.id] = m; m.updateMatrixWorld(true);
  const look = ms => { t += ms; return ctx.drvSize(v, m); };
  m.visible = false;
  assert.ok(look(0).half < 1.5 && look(100).half < 1.5, 'hidden, there is only the maker\'s width');
  m.visible = true;
  const seen = look(2000);
  assert.ok(Math.abs(seen.half - 1.68) < 0.03, `seen, as it is drawn: ${seen.half}`);
  assert.equal(look(2000), seen, 'and that is kept');
});
