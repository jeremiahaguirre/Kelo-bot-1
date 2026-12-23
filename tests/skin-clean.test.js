'use strict';
// What a close look at all 30 skins found, held for good (tests/skin-clean.js): no two surfaces at one depth (they flickered: the Spy's
// stamp, Clockwork's dials, Lightning Bot's coils, Galaxy's red world with the blue one inside it), the foot of the neck inside the chest,
// and a cape or a coat that lies down on a seat and does not go through it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { rig } = require('./skin-attach.js'), { cleanOf } = require('./skin-clean.js');
const G = rig(), ids = JSON.parse(G.run('JSON.stringify(KELO_SKINS.map(s => s.id))'));
const COLLAR = ['lake_emerald'];   // (the Diver's neck stands in his open copper collar)
describe('surfaces and neck, skin by skin', () => {
  for (const id of ids) it(id, () => {
    const c = cleanOf(id);
    for (const [k, cm2] of Object.entries(c.flicker)) assert.ok(cm2 < 1, `${k} lie at one depth over ${cm2} cm2`);
    if (!COLLAR.includes(id)) assert.ok(c.neck.bare < 0.05, `${Math.round(c.neck.bare * 100)} % of the foot of his neck stands outside his chest`);
  });
});
describe('cloth on a seat', () => {
  for (const id of ['aegis', 'sunset_studio', 'twirl', 'nebula_violet', 'hollywood_noir']) it(id, () => {
    const F = G.figure(id), R = F.R, bend = (hip, knee) => { for (const s of ['l', 'r']) { R[s + 'Leg'].rotation.set(hip, 0, 0); R[s + 'Knee'].rotation.set(knee, 0, 0); } R.seat = undefined; F.update(5); };
    const low = () => Math.min(...R.cloths.map(m => { const A = m.geometry.attributes.position.array, B = m.userData.cloth.base; let y = 9; for (let i = 0; i < A.length; i += 3) if (B[i + 2] < -0.1) y = Math.min(y, A[i + 1]); return y; }));
    bend(0, 0); const stands = low();
    bend(-1.55, 1.55); const sits = low();
    // (his hips are at -0.02 in his body's space, his thighs about 0.1 thick: the seat)
    assert.ok(stands < -0.2, `it hangs down as he stands: ${stands.toFixed(2)}`);
    assert.ok(sits > -0.2, `behind him it goes ${(-sits).toFixed(2)} below his hips, through the seat`);
  });
});
it('a skin is not built with a notched ring or a part doubled on his other arm', () => {
  const lib = fs.readFileSync(path.join(__dirname, '..', 'tools/blender/kelo/skinlib.py'), 'utf8');
  assert.match(lib, /raise ValueError\('a tube that ends where it began/); assert.match(lib, /is mirrored onto/);
});
describe('his cloth in play', () => {
  it('nothing sorts the corners of his file anew: every part of it is marked as fitted (js/surfaces.js surfaceFitMesh)', () => {
    for (const id of ids) { const F = G.figure(id); F.group.traverse(o => { if (o.isMesh && (o.name === 'keloModel' || o.userData.cloth) && o.material.userData.surfaceKey) assert.ok(o.material.userData.ownUVs, `${id}: ${o.name} ${o.material.userData.slot}`); }); (F.R.cloths || []).forEach(m => assert.ok(m.material.userData.ownUVs, `${id}: a cloth`)); }
  });
  it('his cloth reads his joints and writes nothing to them: with it his feet were drawn 22 cm off for a frame (js/matrixfast.js)', () => {
    for (const id of ids) { const F = G.figure(id), R = F.R; if (!R.cloths) continue; F.group.updateMatrixWorld(true); const J = ['body', 'lLeg', 'rLeg', 'lKnee', 'rKnee', 'lFoot', 'rFoot'], was = J.map(k => R[k].matrix.toArray().join()); G.ctx.__R = R;
      R.lLeg.rotation.x = -0.7; R.rKnee.rotation.x = 0.5; R.body.position.x = 0.03; G.run('__R.cloths.forEach(m => skinClothFrame(__R, m))'); J.forEach((k, i) => assert.equal(R[k].matrix.toArray().join(), was[i], `${id}: ${k}`)); }
  });
});
