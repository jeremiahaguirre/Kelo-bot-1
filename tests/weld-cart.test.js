'use strict';

// The Welding Studio's welder on its cart (assets/models/workshop/weld-cart.glb, js/weldstudio.js weldCartBuild): a real
// machine's size (it was drawn at 0.39 x 0.28 x 0.26 m), on the floor, and the places where he connects and hangs things
// the same in the model and in the game, all within his reach from where he stands.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} against ${b}`);
function model() {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/workshop/weld-cart.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), at = {}, blue = { lo: [9, 9, 9], hi: [-9, -9, -9] }, all = { lo: [9, 9, 9], hi: [-9, -9, -9] };
  const walk = (i, t) => { const N = j.nodes[i], p = t.map((v, k) => v + (N.translation || [0, 0, 0])[k]); at[N.name] = p; assert.ok(!N.rotation && !N.scale, 'not turned: ' + N.name);
    if (N.mesh !== undefined) j.meshes[N.mesh].primitives.forEach(q => { const a = j.accessors[q.attributes.POSITION], sets = [all]; if (j.materials[q.material].name === 'shop_blue') sets.push(blue);
      sets.forEach(s => { for (let k = 0; k < 3; k++) { s.lo[k] = Math.min(s.lo[k], a.min[k] + p[k]); s.hi[k] = Math.max(s.hi[k], a.max[k] + p[k]); } }); });
    (N.children || []).forEach(c => walk(c, p)); };
  j.scenes[0].nodes.forEach(n => walk(n, [0, 0, 0]));
  return { at, all, blue: blue.hi.map((v, k) => v - blue.lo[k]) };
}

describe('the studio\'s welder on its cart', () => {
  const g = model(), { ctx } = loadBundle(), J = c => JSON.parse(require('node:vm').runInContext(`JSON.stringify(${c})`, ctx));
  it('is a Power MIG 215 MPi class machine at real size, standing on the floor, its moving parts named', () => {
    [0.279, 0.380, 0.590].forEach((want, k) => near(g.blue[k] / want, 1, 0.06, 'case ' + 'whd'[k]));
    near(g.all.lo[1], 0, 0.002, 'stands on the floor');
    ['door', 'knob_0', 'knob_1'].forEach(n => assert.ok(g.at[n], n));
  });
  it('every mark is where the model has it, and the walk circles cover the cart and its bottle', () => {
    Object.entries(J('WELD_CART_MARKS')).forEach(([n, p]) => p.forEach((v, k) => near(v / 1.6, g.at['mark_' + n][k], 0.004, `${n} ${'xyz'[k]}`)));
    const at = J('WELD_CART_AT'), F = J('WORKSHOP_STATIONS.weld.foot'), inside = (x, z) => F.some(f => x >= f[0] && x <= f[1] && z >= f[2] && z <= f[3]);
    [g.all.lo, g.all.hi].forEach((p, i) => [g.all.lo, g.all.hi].forEach(q => assert.ok(inside(at.x + p[0] * 1.6 * 0.97, at.z + q[2] * 1.6 * 0.97), `corner ${i} is covered`)));
  });
  it('from where he stands everything he takes, connects or turns is within his arm and a lean', () => {
    const S = J('WELD_SPOTS'), M = J('WELD_CART_MARKS'), A = J('WELD_CART_AT');
    const far = (spot, m) => Math.hypot(S[spot].x - A.x - M[m][0], S[spot].z - A.z - M[m][2]);
    ['bottle', 'regulatorHook', 'gasInlet', 'spool'].forEach(m => assert.ok(far('side', m) < 0.76, `${m} ${far('side', m).toFixed(2)}`));
    ['gunSocket', 'workSocket', 'knobs', 'hoodHook'].forEach(m => assert.ok(far('front', m) < 0.76, `${m} ${far('front', m).toFixed(2)}`));
    // (the open door swings past him, not through him: half his depth is about 0.15)
    const h = J('WELD_CART.hinge'); assert.ok(Math.hypot(S.side.x - A.x - h.x, S.side.z - A.z - h.z) - 0.52 > 0.17, 'the door clears him');
  });
});

describe('the steel beside the bead (BUG-93)', () => {
  it('warms where the bead runs, goes with the piece, and cools to nothing', () => {
    const r = JSON.parse(require('./north-real').loadReal().run(`(() => { const piece = new THREE.Group(); piece.position.set(3, 1, 2); piece.scale.setScalar(0.5); piece.updateMatrixWorld(true);
      const lit = () => weldHotAt.value.filter(v => v.w > 0).map(v => v.toArray());
      for (let i = 0; i < 40; i++) { weldHotAdd(new THREE.Vector3(i * 0.01, 0, 0), piece); weldHotFrame(0.1); }
      const hot = lit(); piece.position.x = 5; piece.updateMatrixWorld(true); weldHotFrame(0.001); const moved = lit();
      for (let i = 0; i < 400; i++) weldHotFrame(0.1);
      const m = weldHotPlate(new THREE.MeshStandardMaterial()), sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(sh);
      return JSON.stringify({ hot, moved, cold: lit().length, left: weldHotSpots.length, shared: sh.uniforms.keloWeldHot === weldHotAt, v: /vKeloHotP = /.test(sh.vertexShader), f: /totalEmissiveRadiance \\+= vec3\\( kG/.test(sh.fragmentShader) }); })()`));
    assert.ok(r.hot.length >= 2 && r.hot.length <= 8, r.hot.length + ' warm spots');
    assert.ok(Math.max(...r.hot.map(v => v[3])) > 0.4, 'hot enough to glow'); near(r.moved[0][0] - r.hot[0][0], 2, 1e-6, 'goes with the piece');
    assert.equal(r.cold, 0); assert.equal(r.left, 0); assert.ok(r.shared && r.v && r.f);
  });
});

it('TIG filler rods are not MIG wire: with them on hand stainless is still TIG', () => {
  const { ctx } = loadBundle();
  const r = JSON.parse(require('node:vm').runInContext(`JSON.stringify(['steel', 'aluminium', 'stainless'].map(m => { const w = WELD_CONSUMABLES.mig[m].find(c => c.role === 'wire'), rod = WELD_CONSUMABLES.tig[m].find(c => c.role === 'filler'), st = WELD_CONSUMABLES.stick[m][0]; return [w.re.test(w.ask), w.re.test(rod.ask), w.re.test(st.ask), rod.re.test(rod.ask)]; }))`, ctx));
  r.forEach(x => assert.deepEqual(x, [true, false, false, true]));
});
