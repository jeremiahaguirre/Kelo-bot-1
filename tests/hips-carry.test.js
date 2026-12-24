'use strict';
// As he shifts his weight, standing, his legs go with his hips from their sockets and lean back to where his feet stand (js/animations.js keloHipsAt)
const { it } = require('node:test'), assert = require('node:assert/strict'), { skinRig } = require('./skin-fit');
it('his hip joints stay in his hips and his feet where they stand, whichever leg he leans on; seated they are at rest', () => {
  const G = skinRig(), J = s => JSON.parse(G.run(`JSON.stringify(${s})`)); G.run(`wear('classic'); const FT = () => [keloLeftFoot, keloRightFoot].map(f => { f.updateWorldMatrix(true, false); return [f.matrixWorld.elements[12], f.matrixWorld.elements[13]]; }), UP = () => [keloLeftFoot, keloRightFoot].map(f => new THREE.Vector3(0, 1, 0).applyQuaternion(f.getWorldQuaternion(new THREE.Quaternion())).y);
    function lean(w, n) { const out = []; for (let i = 0; i < n; i++) { keloAnim.nextShiftAt = 1e9; keloAnim.shiftTarget = w; frame(0, 'idle'); out.push([keloBody.position.x, keloLeftLeg.position.x, keloRightLeg.position.x, FT(), UP()]); } return out; }`);
  G.run('lean(0, 200)'); const rest = J('lean(0, 1)[0]'); let far = 0;
  for (const w of [1, -1]) for (const [b, l, r, feet, up] of J(`lean(${w}, 200)`)) {
    far = Math.max(far, Math.abs(b)); assert.ok(Math.abs(l + 0.12 - b) < 0.003 && Math.abs(r - 0.12 - b) < 0.003, `hips at ${b}, sockets at ${l} and ${r}`);
    feet.forEach((f, i) => assert.ok(Math.hypot(f[0] - rest[3][i][0], f[1] - rest[3][i][1]) < 0.012, `foot ${i} went ${f} from ${rest[3][i]}`)); up.forEach(u => assert.ok(u > 0.998, `sole tilted ${u}`));
  }
  assert.ok(far > 0.03, `he leaned only ${far}`);
});
