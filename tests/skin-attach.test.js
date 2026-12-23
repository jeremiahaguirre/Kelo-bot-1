'use strict';
// His skins are Blender files of their own (js/kelo-model.js), and nothing on him floats (BUG-214): every solid part is
// joined to his chest, on the real triangles, in every pose. Effects (halos, flakes, lights) are named per skin in `effects`.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loosely, rig, floating, readGlb, POSES, DIR } = require('./skin-attach');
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
  // Under a low beam (js/skins.js skinLowOver) nothing on his head stands higher than on Classic's, and what lies down stays on him
  for (const id of ids) it(`${id}: under a low beam he is no taller than Classic, and nothing floats`, () => {
    const F = G.figure(id), THREE = require('../node_modules/three'), v = new THREE.Vector3(), S = G.run(`KELO_SKIN_BY_ID['${id}']`), skip = S.effects || [], down = () => { F.update(5); for (let i = 0; i < 3; i++) { F.R.hat = F.R.low = 1; if (S.update) S.update(F.R, 1); G.ctx.__R = F.R; G.run(`skinUnderRoof(KELO_SKIN_BY_ID['${id}'], __R, 1)`); } };
    // (the Movie Camera's reels and the Northern Lights' crown go right into the head: not seen, so they need touch nothing there)
    const skull = new THREE.Box3(), inside = f => { const P = F.R.parts[f.on]; if (!P) return false; skull.makeEmpty(); F.R.head.children.forEach(o => { if (o.isMesh) skull.expandByObject(o, true); }); return skull.containsBox(new THREE.Box3().setFromObject(P, true)); };
    const L = floating({ ...F, update: down }, { stand: POSES.stand }).filter(f => !inside(f)); assert.equal(L.length, 0, show(L)); let top = 0;
    F.R.head.traverseVisible(o => { if (!o.isMesh) return; for (let q = o; q; q = q.parent) if (skip.includes(q.userData.moving) || q.userData.effect) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) top = Math.max(top, v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y); });
    assert.ok(top < 2.605, `${top.toFixed(2)} high`);
  });
  // Drawn small he has fewer triangles (tools/blender/kelo/far.py): cheap, over the same corners, and still in one piece
  for (const id of ids) it(`${id}: from afar he is lighter, and nothing floats`, () => {
    const F = G.figure(id), count = () => { let n = 0; F.group.traverseVisible(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; }, near = count();
    G.ctx.__R = F.R; G.run('keloSkinFarSet(__R, true)'); const far = count(); assert.ok(far <= 28500 && far < near * 0.9, `${Math.round(near)} triangles, from afar ${Math.round(far)}`);
    for (const [, full, small] of F.R.fars) assert.equal(small.attributes.position, full.attributes.position, 'the same corners');
    const L = loosely(0.0045, () => floating(F, { stand: POSES.stand, drive: POSES.drive }));   // (2.8 mm, far.py MOST: under a pixel where these are drawn)
    assert.equal(L.length, 0, show(L));
  });
  it('a leftover in a file that hangs on no joint is not put on him (BUG-234)', () => {
    const THREE = require('../node_modules/three'), root = readGlb(path.join(DIR, 'classic.glb')), stray = new THREE.Group(); stray.name = 'o.017'; root.add(stray); G.ctx.__root = root;
    G.run("keloSkinFiles.set('classic', Object.assign({ status: 'ready' }, keloSkinReadFile(__root)))"); assert.equal(G.run("keloSkinFiles.get('classic').moves.some(m => m.name === 'o.017')"), false);
    G.run("buildKelo1Character3D({ skin: 'classic', detached: true })");
    for (const id of ids) for (const o of readGlb(path.join(DIR, id + '.glb')).children) assert.ok(['body', 'lLeg', 'rLeg'].includes(o.name), `${id}: ${o.name} hangs on nothing`);
  });
  it('no skin with a file makes a shape in code', () => { for (const id of ids) assert.equal(G.run(`typeof KELO_SKIN_BY_ID['${id}'].parts`), 'undefined', id); });
  // (the drawn Classic: 78 draws; triangles include his eyes, fingers and tools)
  for (const id of ids) it(`${id}: few draws, triangles and bytes`, () => {
    let draws = 0, tris = 0; G.figure(id).group.traverseVisible(o => { if (o.isMesh) { draws++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    const kb = fs.statSync(path.join(DIR, id + '.glb')).size / 1000, most = id === 'classic' ? [70, 31000, 400] : [90, 45000, 560];
    assert.ok(draws <= most[0] && tris <= most[1] && kb <= most[2], `${draws} draws, ${Math.round(tris)} triangles, ${Math.round(kb)} KB; at most ${most}`);
  });
  for (const id of ids) it(`${id}: folded up where there is little room (on a vehicle here), he fits a door and a seat`, () => {
    const F = G.figure(id), THREE = require('../node_modules/three'), v = new THREE.Vector3(), b = new THREE.Box3(), skip = G.run(`KELO_SKIN_BY_ID['${id}'].effects || []`);
    G.run("state.riding = 'car'"); F.update(1); G.run('state.riding = null'); F.group.position.set(0, 0, 0); F.group.updateMatrixWorld(true);
    F.group.traverseVisible(o => { if (!o.isMesh || skip.includes(o.material.userData.slot) || skip.includes(o.parent.userData.moving)) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) b.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld)); });
    const wide = (b.max.x - b.min.x) / 1.6, back = -b.min.z / 1.6; const most = { spark: 0.76, ember: 0.78 }[id] || 0.68;   // (their big heads, as wide as before)
    assert.ok(wide < most && back < 0.47, `${wide.toFixed(2)} m wide, ${back.toFixed(2)} m behind his middle`);
  });
  // One body for all skins (js/solid.js: a cylinder, 0.19 m to each side up to his shoulders). Folded, no solid part of any skin reaches beyond this
  const ROOM = { side: 0.38, back: 0.36, front: 0.43, top: 1.85 };
  for (const id of ids) it(`${id}: folded, he keeps within the room every skin has`, () => {
    const s = require('../scripts/skin-size.cjs').size(id).folded, side = Math.max(s.low[0], s.high[0]), front = Math.max(s.low[1], s.high[1]), back = Math.max(s.low[2], s.high[2]);
    assert.ok(side <= ROOM.side && front <= ROOM.front && back <= ROOM.back && s.top <= ROOM.top, `${side.toFixed(2)} m to the side, ${front.toFixed(2)} in front, ${back.toFixed(2)} behind, ${s.top.toFixed(2)} high; at most ${JSON.stringify(ROOM)}`);
  });
  it('cloth from a file lies over his lap when he sits', () => {
    const F = G.figure('copper_foundry'), R = F.R, m = R.cloths[0], { nu, nv } = m.userData.cloth; for (const s of ['l', 'r']) { R[s + 'Leg'].rotation.x = -1.4; R[s + 'Knee'].rotation.x = 1.4; } F.update(1);
    const A = m.geometry.attributes.position, half = Math.floor(nv / 2); for (let i = 0; i <= nu; i++) assert.ok(A.getY(half * (nu + 1) + i) > -0.06, `column ${i} hangs at ${A.getY(half * (nu + 1) + i).toFixed(2)}`);
  });
  // Wherever his legs go, no cloth that goes right round him lets one through: every point of the front half is in front of, or above, the leg beside it
  for (const id of ['nebula_violet', 'twirl']) it(`${id}: his legs stay under the cloth, walking and sitting`, () => {
    const F = G.figure(id), R = F.R, m = R.cloths[0], { nu, nv } = m.userData.cloth, THREE = require('../node_modules/three'), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), P = m.geometry.attributes.position;
    for (const [name, l, lk, r, rk] of [['walking', -0.45, 0.35, 0.4, 0.5], ['the other step', 0.4, 0.5, -0.45, 0.35], ['sitting', -1.45, 1.35, -1.45, 1.35]]) {
      R.lLeg.rotation.x = l; R.lKnee.rotation.x = lk; R.rLeg.rotation.x = r; R.rKnee.rotation.x = rk; for (let i = 0; i < 4; i++) F.update(1); F.group.updateMatrixWorld(true);
      const inv = R.body.matrixWorld.clone().invert(); let worst = 0;
      for (const [top, end] of [['lLeg', 'lKnee'], ['rLeg', 'rKnee'], ['lKnee', 'lFoot'], ['rKnee', 'rFoot']]) { a.setFromMatrixPosition(R[top].matrixWorld).applyMatrix4(inv); b.setFromMatrixPosition(R[end].matrixWorld).applyMatrix4(inv); const e = b.clone().sub(a), out = new THREE.Vector3(0, 0.35, 1); out.addScaledVector(e, -out.dot(e) / e.lengthSq()).normalize(); 
        for (let j = 1; j <= nv; j++) for (let i = 0; i < nu; i++) { v.fromBufferAttribute(P, j * (nu + 1) + i).sub(a); const u = v.dot(e) / e.lengthSq(); if (u < 0.35 || u > 0.95 || Math.abs(v.x) > 0.03) continue; const base = m.userData.cloth.base; if (base[(j * (nu + 1) + i) * 3 + 2] < 0.1) continue; worst = Math.max(worst, 0.08 - v.addScaledVector(e, -u).dot(out)); } }
      assert.ok(worst <= 0, `${name}: the cloth is ${worst.toFixed(2)} too deep in his leg`);
    }
  });
});
