'use strict';
// His skins are Blender files of their own (js/kelo-model.js), and nothing on him floats (BUG-214): every solid part is
// joined to his chest, on the real triangles, in every pose. Effects (halos, flakes, lights) are named per skin in `effects`.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { rig, floating, readGlb, POSES, DIR } = require('./skin-attach');
const G = rig(), ids = G.run('KELO_SKINS.filter(s => s.model).map(s => s.id)');
const show = L => L.slice(0, 5).map(f => `${f.pose}: ${f.part} on ${f.on} at ${f.at}`).join('; ');
describe('his skins', () => {
  it('sees a part that is not attached: the drawn body\'s arms hang in the air', () => {
    const G0 = rig(); G0.run("delete KELO_SKIN_BY_ID.classic.model");
    assert.ok(floating(G0.figure('classic')).some(f => f.on === 'lArm'));
  });
  for (const id of ids) it(`${id}: every solid part is attached in ${Object.keys(POSES).length} poses`, () => { const L = floating(G.figure(id)); assert.equal(L.length, 0, show(L)); });
  for (const id of ids) it(`${id}: the file holds every bone, and stands on the ground`, () => {
    const file = path.join(DIR, id + '.glb'), F = G.figure(id), THREE = require('../node_modules/three');
    const root = readGlb(file); for (const j of G.run('KELO_MODEL_JOINTS')) assert.ok(root.getObjectByName(j), j + ' is missing');
    for (const j of ['body', 'head', 'lArm', 'rArm', 'lElbow', 'rElbow', 'lLeg', 'rLeg', 'lKnee', 'rKnee', 'lFoot', 'rFoot']) assert.ok(root.getObjectByName(j).children.some(c => c.isMesh), 'nothing on ' + j);
    F.group.updateMatrixWorld(true); let lo = 9; const v = new THREE.Vector3();
    for (const k of ['lFoot', 'rFoot']) F.R[k].traverseVisible(o => { if (o.isMesh) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) lo = Math.min(lo, v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y); } });
    assert.ok(Math.abs(lo) < 0.012, `his soles are at ${lo.toFixed(3)}`);
  });
  it('no skin with a file makes a shape in code', () => { for (const id of ids) assert.equal(G.run(`typeof KELO_SKIN_BY_ID['${id}'].parts`), 'undefined', id); });
  // (the drawn Classic: 78 draws; triangles include his eyes, fingers and tools)
  for (const id of ids) it(`${id}: few draws, triangles and bytes`, () => {
    let draws = 0, tris = 0; G.figure(id).group.traverseVisible(o => { if (o.isMesh) { draws++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    const kb = fs.statSync(path.join(DIR, id + '.glb')).size / 1000, most = id === 'classic' ? [70, 31000, 400] : [90, 45000, 560];
    assert.ok(draws <= most[0] && tris <= most[1] && kb <= most[2], `${draws} draws, ${Math.round(tris)} triangles, ${Math.round(kb)} KB; at most ${most}`);
  });
});
