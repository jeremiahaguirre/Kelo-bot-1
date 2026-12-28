'use strict';
// The welding hood on every skin (js/skins.js SKIN_WELD_HOOD, SKIN_UNDER_HOOD): it is given each head's own size, on his head and on its
// hook, and what stands up from his head is away while he wears it and back afterwards. How it sits is measured in the built game: scripts/skin-hood.cjs
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { rig } = require('./skin-attach');
const G = rig(), J = s => JSON.parse(G.run(`JSON.stringify(${s})`)), ids = J('KELO_SKINS.map(s => s.id)'), sizes = J('SKIN_WELD_HOOD'), under = J('SKIN_UNDER_HOOD');
describe('the welding hood on his skins', () => {
  it('every head but Classic\'s has its size', () => {
    assert.deepEqual(Object.keys(sizes).sort(), ids.filter(i => i !== 'classic').sort());
    for (const [id, k] of Object.entries(sizes)) { assert.equal(k.length, 4, id); k.slice(0, 3).forEach(v => assert.ok(v > 0.6 && v < 1.8, `${id} ${v}`)); assert.ok(k[3] >= 0.1 && k[3] <= 0.42, id); }
  });
  for (const id of Object.keys(under)) it(`${id}: ${under[id].join(', ')} away under the hood, and back`, () => {
    const F = G.figure(id); G.ctx.__R = F.R; for (const n of under[id]) assert.ok(F.R.parts[n], `no part ${n}`);
    const see = () => under[id].map(n => F.R.parts[n].visible), wear = on => G.run(`weldRig = { hood: __hood }; __hood.visible = ${on}; skinHeadwear(KELO_SKIN_BY_ID['${id}'], __R)`);
    G.run('if (typeof __hood === "undefined") { globalThis.weldRig = null; globalThis.__hood = new THREE.Group(); }');
    wear(false); assert.ok(see().every(Boolean)); assert.equal(wear(true), 1); assert.ok(see().every(v => !v)); wear(false); assert.ok(see().every(Boolean));
  });
  it('under a cab\'s roof what is too high is away, what fits stays, and all of it is back when he gets out', () => {
    // (half a second each way: solid parts keep their size and lie back, slide in or are pushed down, js/skins.js SKIN_FOLDS; only flame and light grow small)
    G.run('if (typeof smoothstep === "undefined") globalThis.smoothstep = v => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };');
    const roof = (id, h) => { const F = G.figure(id), P = n => F.R.parts[n], at = o => [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()], turn = n => G.run(`for (let i = 0; i < ${n}; i++) { skinRoofBack(__R); skinUnderRoof(KELO_SKIN_BY_ID['${id}'], __R, 1 / 60); skinRoofGo(__R, 1 / 60, '${id}'); }`);
      G.ctx.__R = F.R; F.R.hat = 1; F.group.updateMatrixWorld(true); G.ctx.__h = h; G.run('skinRoofOver = () => __h'); const was = under[id].map(n => at(P(n))), far = () => under[id].map((n, i) => Math.max(...at(P(n)).map((x, k) => Math.abs(x - was[i][k])))), steps = [];
      let last = far(); for (let i = 0; i < 40; i++) { turn(1); const now = far(); steps.push(Math.max(...now.map((x, k) => Math.abs(x - last[k])))); last = now; } assert.ok(Math.max(...steps) < 0.08, `${id} jumps ${Math.max(...steps)}`);
      const gone = under[id].filter((n, i) => last[i] > 0.05); for (const n of gone) { const s = P(n).scale, k = was[under[id].indexOf(n)]; assert.ok(Math.abs(s.x - k[7]) < 1e-6 && Math.abs(s.z - k[9]) < 1e-6, `${id} ${n} shrank`); }
      G.run('__h = 9'); turn(40); assert.ok(far().every(x => x < 1e-6) && under[id].every(n => P(n).visible), id); return gone; };
    assert.deepEqual(roof('ember', 0.77), ['horns']); assert.deepEqual(roof('ember', 1.35), []); assert.deepEqual(roof('ember', 9), []); assert.deepEqual(roof('nebula_violet', 0.77), ['hat']);
  });
  it('his aerial slides into his head and stays there however it sways, and comes back up to where it was', () => {
    const F = G.figure('classic'), A = F.R.antenna, y = A.position.y; G.ctx.__R = F.R; F.R.hat = 1; F.group.updateMatrixWorld(true); G.run('skinRoofOver = () => __h');
    const turn = (h, n) => { G.ctx.__h = h; for (let i = 0; i < n; i++) { A.rotation.z = 0.1 * Math.sin(i); G.run("skinRoofBack(__R); skinUnderRoof(KELO_SKIN_BY_ID.classic, __R, 1 / 60); skinRoofGo(__R, 1 / 60, 'classic')"); } };
    turn(0.77, 400); assert.ok(Math.abs(y - A.position.y - 0.25) < 1e-6, `${y - A.position.y}`); turn(9, 60); assert.ok(Math.abs(A.position.y - y) < 1e-9); turn(0.77, 400); assert.ok(Math.abs(y - A.position.y - 0.25) < 1e-6);
  });
  it('a tall head sinks a little under a low roof, the same however often he changes his skin there, and is up again outside', () => {
    G.run('globalThis.__low = 0.65; skinRoofOver = () => __low'); const A = G.figure('marshmallow'), y0 = A.R.head.position.y; G.ctx.__R = A.R; const ride = id => { A.R.hat = 1; delete A.R.roofed; G.run(`__R.group && __R.group.updateMatrixWorld(true); for (let i = 0; i < 120; i++) skinUnderRoof(KELO_SKIN_BY_ID['${id}'], __R)`); return A.R.head.position.y; };
    A.R.group = A.R.group || A.group; const once = ride('marshmallow'); assert.ok(y0 - once > 0.03 && y0 - once < 0.101, `${y0} to ${once}`); for (let i = 0; i < 4; i++) assert.ok(Math.abs(ride('marshmallow') - once) < 1e-3);
    G.run('__low = 9; for (let i = 0; i < 240; i++) skinUnderRoof(KELO_SKIN_BY_ID.marshmallow, __R)'); assert.ok(Math.abs(A.R.head.position.y - y0) < 2e-3); assert.ok(Math.abs(A.R.head.scale.y - 1) < 2e-3);
  });
  it('the new hood is sized where it hangs too, and its knobs sit at his ears; the old one is scaled whole', () => {
    G.ctx.__R = G.figure('copper_foundry').R; G.run('globalThis.__hood = new THREE.Group(); weldRig = { hood: __hood, parts: {} }; skinHeadwear(KELO_SKIN_BY_ID.kitbot, __R)');
    assert.deepEqual(J('__hood.scale.toArray()'), J('KELO_SKIN_BY_ID.kitbot.hood'));
    G.run('globalThis.WELD_HOOD = { ear: 0.3 }; globalThis.__fit = []; globalThis.weldHoodFitAll = k => __fit.push(k); __hood = new THREE.Group(); weldRig = { hood: __hood, parts: {} }; skinHeadwear(KELO_SKIN_BY_ID.copper_foundry, __R); skinHeadwear(KELO_SKIN_BY_ID.copper_foundry, __R); weldRig.parts.hoodOnHook = {}; skinHeadwear(KELO_SKIN_BY_ID.copper_foundry, __R)');
    assert.deepEqual(J('__fit'), [sizes.copper_foundry.slice(0, 3), sizes.copper_foundry.slice(0, 3)]); assert.equal(J('WELD_HOOD.ear'), sizes.copper_foundry[3]); assert.equal(J('__hood.position.y'), sizes.copper_foundry[3]); assert.deepEqual(J('__hood.scale.toArray()'), [1, 1, 1]);
  });
});
