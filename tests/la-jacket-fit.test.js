'use strict';
// A top from an LA shop on every skin (js/lashops.js laTopMeshes, js/skins.js skinUnder; BUG-248). A jacket and a tee are closed round both shoulders in
// every pose: no way from outside to the joint, or to his own shoulder beside it, that does not go through cloth. Everything on him stays attached.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { runInCtx, loadScript } = require('./harness');
const { rig, floating, POSES } = require('./skin-attach');
const THREE = require('../node_modules/three');
const G = rig(), ids = G.run('KELO_SKINS.map(s => s.id)');
runInCtx(G.ctx, `var LA_BUILDERS = [], LA_K = 0.416, LA_LAYER = 5; function laSheet(px, py) { return { x: 0, z: 0 }; } function laOnReady() {}`);
for (const f of ['js/latrain.js', 'js/lashops.js']) loadScript(G.ctx, f);

function dressed(id, kind) {
  const F = G.figure(id); G.ctx.__f = F; G.ctx.__k = kind;
  G.run(`(() => { state.skins = { owned: ['${id}'], equipped: '${id}', purchases: [] }; laTopMeshes({ kind: __k, slot: 'top', color: 0x44546a }).forEach(([on, o]) => on.add(o)); skinUnder(KELO_SKIN_BY_ID['${id}'], __f.R, true); })()`);
  return F;
}
const cloth = o => { for (let q = o; q; q = q.parent) if (/^la-/.test(q.name) || q.userData.cuff) return true; return false; };
const pose = (F, J) => { for (const k of ['lArm', 'rArm', 'lElbow', 'rElbow']) F.R[k].rotation.set(...(J[k] || [0, 0, k === 'lArm' ? -7 : k === 'rArm' ? 7 : 0]).map(a => a * Math.PI / 180)); F.group.updateMatrixWorld(true); };
// how many of these ways in (all round the joint, not from inside his chest) meet no cloth
function bare(F, kind) {
  const ray = new THREE.Raycaster(), solid = [], c = new THREE.Vector3(), down = new THREE.Vector3(), out = { open: 0, n: 0 }; F.group.traverseVisible(o => { if (o.isMesh && cloth(o)) solid.push(o); });
  for (const k of ['lArm', 'rArm']) for (const back of [0, 0.06]) { F.R[k].getWorldPosition(c); down.set(0, -1, 0).transformDirection(F.R[k].matrixWorld); const s = Math.sign(c.x); c.x -= s * back;
    for (let i = 0; i < 60; i++) { const y = 1 - 2 * (i + 0.5) / 60, a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); if (d.x * s < -0.15 || kind === 'tee' && d.dot(down) > 0.6) continue;   // (a tee's sleeve is open where his arm comes out)
      ray.set(c.clone().addScaledVector(d, 0.6), d.clone().negate()); ray.far = 0.6; out.n++; if (!ray.intersectObjects(solid, false).length) out.open++; } }
  return out;
}
describe('a top from an LA shop', () => {
  for (const id of ids) it(`${id}: a jacket and a tee are closed round his shoulders, and nothing on him floats`, () => {
    for (const kind of ['jacket', 'tee']) {
      const F = dressed(id, kind);
      for (const [name, J] of Object.entries(POSES)) { pose(F, J); const b = bare(F, kind); assert.equal(b.open, 0, `${kind}, ${name}: ${b.open} of ${b.n} ways to his shoulder are open`); }
      if (kind === 'jacket') for (const k of ['lArm', 'rArm', 'lElbow', 'rElbow']) assert.ok(F.R[k].children.every(o => !o.isMesh || !o.visible || cloth(o)), `${k}: his own arm is drawn inside the sleeve`);
      const L = floating(F); assert.equal(L.length, 0, `${kind}: ` + L.slice(0, 4).map(f => `${f.pose}: ${f.part} on ${f.on} at ${f.at}`).join('; '));
    }
  });
  it('his own arms are back when he takes the jacket off', () => {
    const F = dressed('ember', 'jacket'); G.run(`skinUnder(KELO_SKIN_BY_ID.ember, __f.R, null)`);
    for (const k of ['lArm', 'rArm', 'lElbow', 'rElbow']) assert.ok(F.R[k].children.some(o => o.visible && !cloth(o)), k);
  });
});
