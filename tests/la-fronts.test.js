'use strict';
// The Hollywood shop fronts (js/lahollywood.js): full-lot shops whose wings are a row of department fronts beside the
// real-size A-101 centre bay; and mirrored ornaments, which must not be merged inside out (js/latrain.js).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const U = 1.6;

const ctx = createGameContext([]);
ctx.T3 = require('three');
runInCtx(ctx, `THREE = T3; var LA_BUILDERS = [], LA_K = 0.416, LA_LAYER = 5; function laOnReady() {}`);
loadScript(ctx, 'js/latrain.js');
loadScript(ctx, 'js/lahollywood.js');
runInCtx(ctx, `var signs = []; laPolSignNight = (W, text, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial()); m.name = 'sign ' + text; signs.push(m); return m; };`);

describe('Hollywood wings: a row of department fronts', () => {
  const r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => {
    const mat = () => new THREE.MeshStandardMaterial(), front = new THREE.Group(), wins = [];
    for (let i = 0; i < 6; i++) wins.push({ kind: 'win', c: -(laM(7.6) + i * laM(4.6)), w: laM(4.0) });
    const xin = laM(5.35), xout = laM(33), awn = [mat(), mat()];
    const bays = laHwBays({}, front, wins, xin, xout, -1, { from: 3.75, tops: [7.4, 8.2, 7.0], walls: [mat(), mat(), mat()], trim: mat(), names: ['A', 'B', 'C'], signBg: '', signFg: '', awn });
    const b = new THREE.Box3(), box = o => { b.setFromObject(o); return { x0: b.min.x, x1: b.max.x, y0: b.min.y, y1: b.max.y, z1: b.max.z }; };
    front.updateMatrixWorld(true);
    return { bays, xin, xout, wins, awnings: front.children.filter(o => awn.includes(o.material)).map(box), signs: signs.map(s => ({ n: s.name, ...box(s) })) };
  })())`));
  it('side by side from the centre bay to the lot\'s end, no gap and no overlap, two windows each', () => {
    assert.equal(r.bays.length, 3);
    assert.ok(Math.abs(r.bays[0].lo - r.xin) < 1e-6 && Math.abs(r.bays[2].hi - r.xout) < 1e-6);
    r.bays.slice(1).forEach((b, i) => assert.ok(Math.abs(b.lo - r.bays[i].hi) < 1e-6));
    r.bays.forEach(b => assert.equal(r.wins.filter(w => Math.abs(w.c) > b.lo && Math.abs(w.c) < b.hi).length, 2));
  });
  it('each its own height, its sign inside its own front and above the windows', () => {
    assert.equal(new Set(r.bays.map(b => b.top)).size, 3);
    r.signs.forEach((s, i) => { const b = r.bays[i]; assert.ok(-s.x1 >= b.lo && -s.x0 <= b.hi, s.n); assert.ok(s.y0 > 3.75 * U && s.y1 < b.top, s.n); });
  });
  it('the awnings hang clear over the sidewalk: 2.4 m or more up, no more than 1.3 m out', () => {
    assert.ok(r.awnings.length >= 6);
    r.awnings.forEach(a => { assert.ok(a.y0 >= 2.4 * U, `an awning ${(a.y0 / U).toFixed(2)} m up`); assert.ok(a.z1 <= 1.3 * U, `${(a.z1 / U).toFixed(2)} m out`); });
  });
});

describe('merging mirrored things', () => {
  it('a thing with a negative scale keeps its outside out', () => {
    const inward = runInCtx(ctx, `(() => {
      const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial();
      for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 3), mat); m.position.x = s * 4; m.scale.x = s; g.add(m); }
      laMergeStatic(g);
      const P = g.children[0].geometry.attributes.position, N = g.children[0].geometry.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
      let bad = 0;
      for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); n.fromBufferAttribute(N, i); if (b.cross(c).dot(n) <= 0) bad++; }
      return bad;
    })()`);
    assert.equal(inward, 0, `${inward} triangles face inward`);
  });
});
