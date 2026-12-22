// node scripts/skin-size.cjs [skin ids]: how much room each skin takes, open and folded (metres; the check on every step, js/solid.js, sees him as one
// cylinder for all skins: 0.19 m to each side, up to his shoulders, 1.01 m). side: from his middle to his outermost point; front, back; low: between his shins and
// his shoulders, high: his head and above. Effects are left out.
const { rig } = require('../tests/skin-attach'), THREE = require('three'), G = rig();
const ids = process.argv[2] ? process.argv[2].split(',') : G.run('KELO_SKINS.filter(s => s.model).map(s => s.id)'), v = new THREE.Vector3();
const size = id => { const F = G.figure(id), skip = G.run(`KELO_SKIN_BY_ID['${id}'].effects || []`), out = {};
  for (const folded of [false, true]) { G.run(`state.riding = ${folded ? "'car'" : 'null'}`); F.R.tight = undefined; F.R.seat = undefined; for (let i = 0; i < 3; i++) F.update(1); G.run('state.riding = null');
    for (const [k, z] of [['lArm', -0.12], ['rArm', 0.12]]) F.R[k].rotation.set(0, 0, z); F.group.position.set(0, 0, 0); F.group.updateMatrixWorld(true); const B = { low: [0, 0, 0], high: [0, 0, 0], top: 0 };
    F.group.traverseVisible(o => { if (!o.isMesh) return; for (let q = o; q; q = q.parent) if (skip.includes(q.userData.moving) || q.userData.effect) return; if (skip.includes(o.material.userData.slot)) return; const P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).divideScalar(1.6); B.top = Math.max(B.top, v.y); if (v.y < 0.225) continue; const b = v.y < 1.0125 ? B.low : B.high; b[0] = Math.max(b[0], Math.abs(v.x)); b[1] = Math.max(b[1], v.z); b[2] = Math.max(b[2], -v.z); } });
    out[folded ? 'folded' : 'open'] = B; } return out; };
module.exports = { size };
if (require.main === module) for (const id of ids) { const s = size(id), f = b => b.map(x => x.toFixed(2)).join('/'); console.log(id.padEnd(16), ['open', 'folded'].map(k => `${k}: low ${f(s[k].low)} high ${f(s[k].high)} top ${s[k].top.toFixed(2)}`).join('  |  ')); }
