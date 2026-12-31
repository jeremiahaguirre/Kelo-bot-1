'use strict';
// js/vehiclesolid.js vsOwnMat: how big a thing is never hangs on what the follow camera has faded, for vehicles, trailers, tools and the checker
// (the hay wagon, measured with its deck at 8 %, was kept without one and stood in the sprayer). What is made see-through is still no body
const { it } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function game() {
  const ctx = vm.createContext({ THREE, Math, Map, Set, console, performance: { now: () => 0 }, window: { KELO_SOLID_OFF: true }, state: { vehicles: [], riding: null }, vehicleMeshes: {} });
  const driving = read('js/driving.js'), size = driving.slice(driving.indexOf('function drvSize('), driving.indexOf('// --- Grids')), farm = read('js/farm.js'), i = farm.indexOf('const farmToolShapes = {};'), k = farm.indexOf('function farmHook('), tool = farm.slice(k, farm.indexOf('\n', k) + 1) + farm.slice(i, farm.indexOf('\n    }\n', i) + 6);
  vm.runInContext(`var fcamFades = new Map(), farmGroup = {}, farmImplMeshes = {}, farmImplState = {};\n${read('js/vehiclesolid.js')}\nconst drvDims = {}, DRV_BOAT_BEAM_M = [], DRV_WIDTH_M = {}, DRV_TRACKED = new Set();\n${size}\n${tool}\nObject.assign(this, { vsBoxes, vsExtent, drvSize, farmToolOn, fades: fcamFades, farmImplMeshes });`, ctx);
  return ctx;
}
const box = (w, h, d, x, y, op = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ transparent: op < 1, opacity: op })); m.position.set(x, y, 0); return m; };
const fade = (ctx, root, k = 0.04) => root.traverse(o => { if (!o.isMesh) return; const own = o.material, copy = own.clone(); copy.transparent = true; copy.opacity = own.opacity * k; o.material = copy; ctx.fades.set(o, { own, copy }); });
const plain = v => JSON.parse(JSON.stringify(v, (k, q) => (k === 'part' || k === 'v' ? undefined : q)));

function rig() {   // a body, a trailer hung on it and a spray cloud
  const g = new THREE.Group(), trailer = new THREE.Group(); g.add(box(4, 2, 3, 0, 1.2)); trailer.position.set(-3, 0, 0); trailer.add(box(9, 0.3, 3.4, -5, 1.6)); g.add(trailer, box(30, 1, 20, 0, 2, 0.18)); g.userData.trailer = trailer; g.updateMatrixWorld(true); return g;
}
it('a vehicle with its trailer: the same boxes and the same planned size, faded or not', () => {
  const at = faded => { const ctx = game(), g = rig(), v = { id: 'r', kind: 'truck', name: 'A rig', x: 0, z: 0 }; ctx.vehicleMeshes.r = g; if (faded) fade(ctx, g); return [plain(ctx.vsBoxes('r', g).out), plain(ctx.vsExtent('r', g)), plain(ctx.drvSize(v, g))]; };
  const a = at(false), b = at(true); assert.deepEqual(b, a);
  assert.ok(Math.abs(a[1].x0 + 12.5) < 0.01 && Math.abs(a[1].x1 - 2) < 0.01, 'to the trailer\'s end, without the cloud: ' + JSON.stringify(a[1]));
});
it('a tool on its hitch: the same, faded or not', () => {
  const at = faded => { const ctx = game(), g = new THREE.Group(), hitch = new THREE.Group(), tool = new THREE.Group(); g.add(box(4, 2, 3, 0, 1.2), hitch); hitch.position.x = -2; g.userData.hitch = hitch; tool.add(box(1, 1, 1, -1, 0.6), box(9, 0.3, 3.8, -5, 1.6)); g.updateMatrixWorld(true); tool.updateMatrixWorld(true);
    ctx.vehicleMeshes.t = g; ctx.farmImplMeshes.wagon = tool; ctx.state.farm = { hitch: { vid: 't', impl: 'wagon' } }; if (faded) fade(ctx, tool); return plain(ctx.farmToolOn('t')); };
  const a = at(false); assert.ok(a.boxes.some(b => b.hl > 4), 'its deck is there'); assert.deepEqual(at(true), a);
});
it('the checker goes by the same: what is faded still counts, and no line of it judges the faded copy', () => {
  for (const f of ['scripts/solid-page.js', 'scripts/solid-page-out.js']) {
    const src = read(f), def = src.match(/const ownMat = .*;/)[0], ctx = vm.createContext({ Array });
    vm.runInContext(`var fcamFades = new Map(); ${def} this.ownMat = ownMat; this.fades = fcamFades;`, ctx);
    const m = box(1, 1, 1, 0, 0), own = m.material; fade(ctx, m); assert.equal(ctx.ownMat(m), own, f);
    m.material = new THREE.MeshStandardMaterial(); assert.equal(ctx.ownMat(m), m.material, 'dressed anew: that counts');
    src.split('\n').forEach((l, i, L) => { if (/\b(mt|m)\.opacity/.test(l) && /isMesh/.test(l)) assert.match(L[i - 1] + l, /ownMat\(o\)/, `${f}:${i + 1}`); });
  }
});
it('his walls are solid while the camera looks through them (js/solid.js): the see-through copy leaves no depth, as mist does, and he went through the shop\'s cladding', () => {
  const src = read('js/solid.js'), ctx = vm.createContext({ THREE, Math, Map, Set, WeakMap });
  vm.runInContext(`var fcamFades = new Map(); ${src.slice(src.indexOf('const SOLID_AIR'), src.indexOf('const solid = {'))} ${src.slice(src.indexOf('const solidSaid'), src.indexOf('function solidSame('))} Object.assign(this, { solidThing, fades: fcamFades });`, ctx);
  const wall = () => { const m = box(6, 4, 0.2, 0, 2); m.material.polygonOffset = true; return m; }, seen = m => { const own = m.material, copy = own.clone(); Object.assign(copy, { transparent: true, opacity: 0.2, depthWrite: false }); m.material = copy; ctx.fades.set(m, { own, copy }); };
  const a = wall(); assert.equal(ctx.solidThing(a), true); seen(a); assert.equal(ctx.solidThing(a), true, 'looked through later');
  const b = wall(); seen(b); assert.equal(ctx.solidThing(b), true, 'first seen while faded');
  const lot = wall(); lot.material = [lot.material, Object.assign(lot.material.clone(), { transparent: true, depthWrite: false })]; assert.equal(ctx.solidThing(lot), true, 'one building of a joined street');
  const front = wall(); front.material.userData.wsBase = { transparent: false, opacity: 1, depthWrite: true }; Object.assign(front.material, { transparent: true, opacity: 0.1, depthWrite: false }); assert.equal(ctx.solidThing(front), true, 'the Workshop\'s front');
  const mist = wall(); Object.assign(mist.material, { transparent: true, depthWrite: false }); assert.equal(ctx.solidThing(mist), false, 'made without depth: no wall');
});
