'use strict';
// Every vehicle's file is cheap to draw (scripts/vehicle-budget.mjs) and the game reads what stands in it (js/vehiclebudget.js): plainer
// lists for further off, one shadow shape a part, only fronts. The whole near shape is what everything but the graphics card sees.
const { describe, it, before } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness'), DIR = path.join(__dirname, '../assets/models/vehicles');
const OTHERS = ['forklift.glb', 'ultralight.glb', 'planetrailer.glb', 'wingstand.glb', 'stepstool.glb'];   // (with owners of their own, not gone through yet)
const FILES = fs.readdirSync(DIR).filter(f => f.endsWith('.glb') && !OTHERS.includes(f));
let THREE, load, ctx;
before(async () => {
  THREE = await import('three'); const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  load = f => { const b = fs.readFileSync(path.join(DIR, f)); return new Promise((ok, no) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, no)); };
  ctx = createGameContext(['js/vehiclebudget.js'], { THREE: { ...THREE } });
});
describe('the budget of the vehicles', () => {
  for (const f of FILES) it(f, async () => {
    const g = await load(f); g.scene.updateMatrixWorld(true); ctx.__g = g;
    const r = JSON.parse(await runInCtx(ctx, `(async () => { const g = __g, by = await vehicleBudgetOpen(g); let meshes = 0; g.scene.traverse(o => { if (o.isMesh) meshes++; }); vehicleBudgetClose(g.scene, by);
      const out = { meshes, listed: by.size, near: 0, far: [0, 0, 0], shadow: [0, 0, 0], shapes: 0, bad: 0, lone: 0 };
      g.scene.traverse(o => { if (o.isMesh) { const L = vehicleLists.get(o.geometry), n = o.geometry.attributes.position.count; out.near += L.near.count / 3; if (o.geometry.index !== L.near) out.bad++; L.far.forEach((x, i) => { out.far[i] += x.count / 3; for (const v of x.array) if (v >= n) out.bad++; if (x.count % 3) out.bad++; }); }
        else { const S = vehicleShadows.get(o); if (S) { out.shapes++; S.lists.forEach((x, i) => { out.shadow[i] += x.count / 3; }); } else if (o.children.some(c => c.isMesh && !/glass|bits/.test(c.material.name))) out.lone++; } });
      return JSON.stringify(out); })()`));
    assert.equal(r.listed, r.meshes, 'a mesh without its lists: run scripts/vehicle-budget.mjs'); assert.equal(r.bad, 0);
    assert.ok(r.near <= 19000, `${r.near} triangles close by`); assert.ok(r.far[0] <= r.near && r.far[1] <= r.far[0] && r.far[2] <= r.far[1], r.far.join(' / '));
    if (r.near > 5000) assert.ok(r.far[1] <= r.near * 0.7, `${r.far[1]} of ${r.near} at 16 dots a metre`);
    assert.ok(r.shapes > 0 && r.shadow[0] <= r.near && r.shadow[2] <= r.shadow[0]);
  });
  it('a draw takes the list for its size on the screen and gives the near one back', async () => {
    const g = await load('paver.glb'); g.scene.updateMatrixWorld(true); ctx.__g = g;
    const r = JSON.parse(await runInCtx(ctx, `(async () => { const g = __g, by = await vehicleBudgetOpen(g); vehicleBudgetClose(g.scene, by); let node = null; g.scene.traverse(o => { if (o.name === 'body') node = o; });
      const holder = new THREE.Group(); node.children.filter(c => c.isMesh).forEach(c => holder.add(c.clone())); vehicleBudgetDress(node, holder); holder.updateMatrixWorld(true);
      const o = holder.children[1], sh = holder.children[holder.children.length - 1], R = { getRenderTarget: () => null, domElement: { height: 1080 } }, L = vehicleLists.get(o.geometry), used = [];
      for (const d of [6, 60, 90, 400, 6]) { const c = new THREE.PerspectiveCamera(50, 1.8, .1, 1000); c.position.set(d, 0, 0); c.updateMatrixWorld(true); o.onBeforeRender(R, null, c, o.geometry); used.push([L.near, ...L.far].indexOf(o.geometry.index)); o.onAfterRender(R, null, c, o.geometry); if (o.geometry.index !== L.near) used.push('kept'); }
      return JSON.stringify({ used, cast: o.castShadow, side: o.material.side, only: sh.layers.test(new THREE.Layers()), shCast: sh.castShadow }); })()`));
    assert.deepEqual(r.used, [0, 1, 2, 3, 0]); assert.equal(r.cast, false); assert.equal(r.side, THREE.FrontSide); assert.equal(r.shCast, true); assert.equal(r.only, false, 'the shadow shape shows in the picture');
  });
  it('one list between, below 72 dots a metre', async () => {
    const g = await load('roller.glb'); g.scene.updateMatrixWorld(true); ctx.__g = g;
    const r = JSON.parse(await runInCtx(ctx, `(async () => { const g = __g, by = await vehicleBudgetOpen(g); vehicleBudgetClose(g.scene, by); const L = []; let near = 0, fine = 0, f0 = 0, f1 = 0, bad = 0; g.scene.traverse(o => { if (o.isMesh) { const l = vehicleLists.get(o.geometry), n = o.geometry.attributes.position.count; near += l.near.count / 3; fine += l.picture[1].count / 3; f0 += l.far[0].count / 3; f1 += l.far[1].count / 3; for (const v of l.picture[1].array) if (v >= n) bad++; if (l.far.length !== 3) bad++; if (l.picture[1] !== l.near && l.far[0].count) L.push(o); } });
      const o = L[0], l = vehicleLists.get(o.geometry), R = { getRenderTarget: () => null, domElement: { height: 1080 } }, used = [], see = [o.geometry.index]; o.onBeforeRender = vehicleDrawBefore;
      for (const d of [6, 32, 60, 100, 6]) { const c = new THREE.PerspectiveCamera(50, 1.8, .1, 1000); c.position.set(d, 0, 0); c.updateMatrixWorld(true); o.onBeforeRender(R, null, c, o.geometry); used.push(l.picture.indexOf(o.geometry.index)); vehicleDrawAfter(R, null, c, o.geometry); }
      return JSON.stringify({ near, fine, f0, f1, bad, used }); })()`));
    assert.equal(r.bad, 0); assert.ok(r.fine < r.near * 0.8, `${r.fine} of ${r.near}`); assert.ok(r.fine > r.f0); assert.deepEqual(r.used, [0, 1, 2, 3, 0]);
  });
});
