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
    const roof = (id, h) => { const F = G.figure(id); G.ctx.__R = F.R; F.R.hat = 1; F.group.updateMatrixWorld(true); G.ctx.__h = h; G.run(`skinRoofOver = () => __h; skinUnderRoof(KELO_SKIN_BY_ID['${id}'], __R)`); const gone = under[id].filter(n => !F.R.parts[n].visible); G.run(`__h = 9; skinUnderRoof(KELO_SKIN_BY_ID['${id}'], __R)`); assert.ok(under[id].every(n => F.R.parts[n].visible), id); return gone; };
    assert.deepEqual(roof('ember', 0.77), ['horns']); assert.deepEqual(roof('ember', 1.35), []); assert.deepEqual(roof('ember', 9), []); assert.deepEqual(roof('nebula_violet', 0.77), ['hat']);
  });
  it('the new hood is sized where it hangs too, and its knobs sit at his ears; the old one is scaled whole', () => {
    G.ctx.__R = G.figure('copper_foundry').R; G.run('globalThis.__hood = new THREE.Group(); weldRig = { hood: __hood, parts: {} }; skinHeadwear(KELO_SKIN_BY_ID.kitbot, __R)');
    assert.deepEqual(J('__hood.scale.toArray()'), J('KELO_SKIN_BY_ID.kitbot.hood'));
    G.run('globalThis.WELD_HOOD = { ear: 0.3 }; globalThis.__fit = []; globalThis.weldHoodFitAll = k => __fit.push(k); __hood = new THREE.Group(); weldRig = { hood: __hood, parts: {} }; skinHeadwear(KELO_SKIN_BY_ID.copper_foundry, __R); skinHeadwear(KELO_SKIN_BY_ID.copper_foundry, __R); weldRig.parts.hoodOnHook = {}; skinHeadwear(KELO_SKIN_BY_ID.copper_foundry, __R)');
    assert.deepEqual(J('__fit'), [sizes.copper_foundry.slice(0, 3), sizes.copper_foundry.slice(0, 3)]); assert.equal(J('WELD_HOOD.ear'), sizes.copper_foundry[3]); assert.equal(J('__hood.position.y'), sizes.copper_foundry[3]); assert.deepEqual(J('__hood.scale.toArray()'), [1, 1, 1]);
  });
});
