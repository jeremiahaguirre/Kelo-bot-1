'use strict';
// His eyes, mouth and cheeks on the real triangles of his head: how far each point of them stands off what lies under it, and what that is.
// By hand: node tests/skin-face.js [skin ids]
const { rig, readGlb, DIR } = require('./skin-attach.js');
const path = require('node:path'), THREE = require('../node_modules/three');
const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
// { eyeL, eyeR, mouth, cheekL, cheekR }: { gap: [least, most] in units, on: { slot: share of its points } }
function faceOf(r, id) {
  const f = r.figure(id); f.group.updateMatrixWorld(true);
  const out = {}, skip = new Set(); f.eyes.forEach(e => e.traverse(o => skip.add(o)));
  // (the head as its Blender file has it: every slot a mesh of its own, metres made units, put where his head is)
  const glb = readGlb(path.join(DIR, id + '.glb')), hd = new THREE.Group(), solid = []; hd.matrixAutoUpdate = false; hd.matrix.copy(f.R.head.matrixWorld).scale(new THREE.Vector3(1.6, 1.6, 1.6));
  const src = glb.getObjectByName('head'); src.position.set(0, 0, 0); hd.add(src); hd.updateMatrixWorld(true);
  src.traverse(o => { if (!o.isMesh) return; solid.push(o); o.material.side = THREE.DoubleSide; o.geometry.computeBoundingSphere(); });
  const ray = new THREE.Raycaster(), v = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion();
  f.eyes.forEach((e, k) => {
    const name = ['eyeL', 'eyeR', 'mouth', 'cheekL', 'cheekR'][k]; if (!shown(e)) return;
    e.getWorldQuaternion(q); d.set(0, 0, -1).applyQuaternion(q); const gap = [9, -9], on = {}; let n = 0;
    e.traverse(o => { if (!o.isMesh || !shown(o)) return; const P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); ray.set(v.clone().addScaledVector(d, -0.3), d); const h = ray.intersectObjects(solid, false)[0]; n++;
        const g = h ? h.distance - 0.3 : 9; gap[0] = Math.min(gap[0], g); gap[1] = Math.max(gap[1], g); const s = h ? h.object.material.name : 'nothing'; on[s] = (on[s] || 0) + 1; } });
    for (const s in on) on[s] = +(on[s] / n).toFixed(2); out[name] = { gap: gap.map(x => +x.toFixed(4)), on };
  });
  return out;
}
module.exports = { faceOf };
if (require.main === module) { const r = rig(), ids = process.argv[2] ? process.argv[2].split(',') : JSON.parse(r.run('JSON.stringify(KELO_SKINS.map(s => s.id))')); for (const id of ids) { const F = faceOf(r, id); console.log(id.padEnd(16) + Object.entries(F).filter(([k]) => !/L$/.test(k) || !F.eyeR).map(([k, x]) => `${k} ${x.gap.join('..')} ${Object.entries(x.on).map(([s, n]) => s + ' ' + n).join(' ')}`).join(' | ')); } }
