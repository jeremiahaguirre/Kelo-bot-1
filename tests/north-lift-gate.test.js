'use strict';
// BUG-205: the gate at the freight lift on the north building's upper floors was one fixed box: the forklift, its load and
// Kelo went straight through it. It goes up before the car is open to that floor and is down again before the car leaves.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe("the north building's freight lift has gates that open (BUG-205)", () => {
  let run;
  before(() => { run = loadReal().run; run(`var G = wnBuilt.north, L = NORTH_BUILDING.lift, F = NORTH_BUILDING.floors, log = [];
    var step = (ms, fn) => { for (let i = 1; i <= 20; i++) { fn(i / 20); see(); } return Promise.resolve(); }; wsAnimate = step; tripRide = step;
    var low = f => { G.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(G.userData.liftGates[f].gate); return +(b.min.y - G.position.y - F[f - 1]).toFixed(3); };
    var see = () => { const y = G.userData.liftCab.position.y; log.push([y, ...[2, 3, 4].map(low)]); };`); });
  const J = async c => JSON.parse(await run(`(async () => { ${c} })()`));

  it('every upper floor has one; shut across the whole opening while the car is elsewhere', async () => {
    const r = await J(`G.updateMatrixWorld(true); return JSON.stringify({ n: Object.keys(G.userData.liftGates), low: [2, 3, 4].map(low), w: [2, 3, 4].map(f => { const b = new THREE.Box3().setFromObject(G.userData.liftGates[f].gate); return [b.max.z - b.min.z, b.max.y - b.min.y]; }), d: L.d });`);
    assert.deepEqual(r.n, ['2', '3', '4']); assert.deepEqual(r.low, [0, 0, 0]);
    r.w.forEach(([w, h]) => { assert.ok(w >= r.d - 0.41, 'post to post: the car is 7.2 u wide'); assert.ok(h > 1.05 && h < 1.2); });
  });

  for (const [name, call] of [['with the forklift', f => `wnCabTo(${f})`], ['on foot', f => `wnRideCab(${f}, null)`]]) it(`${name}: open when he can go out, never open to an empty shaft`, async () => {
    const r = await J(`log.length = 0; const at = []; for (const f of [3, 2, 4, 1]) { await ${call('f').replace('${f}', 'f')}; at.push(f === 1 ? null : low(f)); } return JSON.stringify({ at, log, F, end: [2, 3, 4].map(low) });`);
    r.at.slice(0, 3).forEach(y => assert.ok(y > 4.5, `foot ${y} u over the deck: over the truck and its load`));
    assert.deepEqual(r.end, [0, 0, 0]);
    r.log.forEach(([y, ...g]) => g.forEach((h, i) => assert.ok(h < 0.001 || Math.abs(y - r.F[i + 1]) < 0.05, `floor ${i + 2}'s gate ${h} up with the car at ${y}`)));
  });

  it('it goes up clear of everything there: posts, sign, the deck over it', async () => {
    const r = await J(`G.updateMatrixWorld(true); const hits = []; for (const f of [2, 3, 4]) { const g = G.userData.liftGates[f].gate, b = new THREE.Box3().setFromObject(g); b.max.y += WN_GATE_RISE; b.expandByScalar(-0.012);
      G.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; for (let q = o; q; q = q.parent) if (q === g || q === G.userData.liftCab) return; const p = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : p.count; if (!new THREE.Box3().setFromObject(o).intersectsBox(b)) return;
        const t = new THREE.Triangle(), v = i => new THREE.Vector3().fromBufferAttribute(p, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld); for (let i = 0; i < n; i += 3) { t.set(v(i), v(i + 1), v(i + 2)); if (b.intersectsTriangle(t)) { const c = t.getMidpoint(new THREE.Vector3()).sub(G.position); hits.push([f, o.name, +c.x.toFixed(2), +(c.y - F[f - 1]).toFixed(2), +c.z.toFixed(2)]); break; } } }); } return JSON.stringify(hits);`);
    assert.deepEqual(r, []);
  });

  it("the car's plate lies flush with the floor it stands at, drawn or from the model: his feet are on it, not in it (BUG-208)", async () => {
    const r = await J(`const top = () => { G.updateMatrixWorld(true); let y = -9; G.userData.liftCab.traverse(o => { if (o.name === 'lift_car_platform') y = Math.max(y, new THREE.Box3().setFromObject(o).max.y); }); return +(y - G.position.y - G.userData.liftCab.position.y).toFixed(4); }, drawn = top();
      const sc = new THREE.Group(), car = new THREE.Group(), pl = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.05, 4.5)); car.name = 'lift_car'; car.position.set(-5.8125, 0.075, -9.9375); pl.name = 'lift_car_platform'; m.position.y = 0.025; pl.add(m); car.add(pl); sc.add(car); G.userData.glb = null; const X = G.userData, keep = { ...X }; try { northApplyGlb(G, sc); } catch (e) {} const model = top(); return JSON.stringify({ drawn, model, floors: F });`);
    assert.ok(r.drawn > 0 && r.drawn < 0.008, `drawn ${r.drawn}`); assert.ok(r.model > 0 && r.model < 0.008, `model ${r.model}`);
  });
});
