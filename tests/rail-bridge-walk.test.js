// Kelo walks under the rail bridge's open spans to the north yard (Jeremiah, 2026-12-21: "Kelo can't walk to
// the north yard, he gets stuck at the bridge, he walks into the wall instead of going through underneath").
// The Pass Road span's parapets are `overhead` colliders (in the way only on top, js/railbridge.js). With his
// clearance the north parapet reaches past the bridge's width, where railBridgeOnTop says 'on top' (it is off
// the spans there), so on the old code the walk grid's row just north of the span was shut from x 44 to 80:
// the walk from town to the north yard came back partial at (59.9, -86.9), in front of the span.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox');

function setup() {
  const { run, ctx } = loadBundle();
  ctx.__THREE = require('three');
  run(`THREE = Object.assign({}, __THREE, { TextureLoader: function () { this.load = () => new __THREE.Texture(); } });
    if (typeof scene === 'undefined' || !scene) scene = new THREE.Group();
    renderAllUI = () => {};
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true });
    railBridgeRampCache = null; railBridgeBot = null;
    railBuildProfile(); railBuild3D(); railBridgeBuild3D();`);
  return src => JSON.parse(run(`JSON.stringify((() => { ${src} })())`));
}

// Plan the walk, then follow it in 0.25 u steps on the ground: what of the bridge he would touch, and where he
// crosses the bridge's line
const WALK = (f, t) => `state.botPos.x = ${f[0]}; state.botPos.z = ${f[1]}; railBridgeBot = null;
  const f = { x: ${f[0]}, z: ${f[1]} }, t = { x: ${t[0]}, z: ${t[1]} }, path = findPath(f, t), partial = currentPathPartial;
  const B = SITE.railBridge, hits = [], cross = []; let a = f;
  for (const q of path) {
    const n = Math.max(1, Math.ceil(Math.hypot(q.x - a.x, q.z - a.z) / 0.25));
    for (let i = 1; i <= n; i++) {
      const x = a.x + (q.x - a.x) * i / n, z = a.z + (q.z - a.z) * i / n, pz = a.z + (q.z - a.z) * (i - 1) / n;
      const o = railBridgeObstacles.find(o => obstacleProbe(o, x, z).d < KELO_RADIUS - 0.05);
      if (o && hits.length < 4) hits.push([+x.toFixed(1), +z.toFixed(1), o.railBridge]);
      if ((pz - B.z) * (z - B.z) <= 0 && pz !== z) cross.push(+x.toFixed(1));
    }
    a = q;
  }
  const end = path[path.length - 1];
  return { partial, end: [+end.x.toFixed(1), +end.z.toFixed(1)], hits, cross, spans: railBridgeOpenings() };`;

test('from town to the north yard and back: under the Pass Road span, touching nothing of the bridge', () => {
  const J = setup();
  for (const [f, t] of [[[12, -14], [60, -128]], [[60, -128], [12, -14]], [[40, -50], [30, -120]], [[62, -70], [62, -110]]]) {
    const r = J(WALK(f, t));
    assert.ok(!r.partial && Math.hypot(r.end[0] - t[0], r.end[1] - t[1]) < 0.01, `${f} -> ${t}: reached ${r.end} (partial ${r.partial})`);
    assert.deepStrictEqual(r.hits, [], `${f} -> ${t}: walks into the bridge at ${JSON.stringify(r.hits)}`);
    assert.ok(r.cross.length >= 1 && r.cross.every(x => r.spans.some(([a, b]) => x > a + 0.5 && x < b - 0.5)), `${f} -> ${t}: crosses the bridge's line at x ${r.cross} (open spans ${JSON.stringify(r.spans)})`);
  }
});

test('the span\'s parapets stay in the way on top, and its piers and abutment faces under it', () => {
  const J = setup();
  const r = J(`const B = SITE.railBridge, S = B.spans[0], top = railBridgeRawSurfaceAt(62, B.z);
    const par = railBridgeObstacles.find(o => o.overhead && o.railBridge === S.id && o.z < B.z);
    const abut = railBridgeObstacles.find(o => o.under && Math.abs(o.x - (S.o0 - 0.4)) < 1e-6);
    state.botPos.x = 62; state.botPos.z = B.z - 4; railBridgeNoteBot(top);
    const onTop = obstacleProbe(par, 62, B.z - 4.9).d;
    railBridgeBot = null;
    const under = obstacleProbe(par, 62, B.z - 4.9).d, beside = obstacleProbe(par, 62, B.z - B.w / 2 - 0.6).d;
    const face = obstacleProbe(abut, S.o0 + 0.3, B.z).d;
    return { onTop, under: under === Infinity, beside: beside === Infinity, face };`);
  assert.ok(r.onTop < 1, `on top the parapet is in the way (${r.onTop})`);
  assert.strictEqual(r.under, true, 'under the span it is over his head');
  assert.strictEqual(r.beside, true, 'beside the bridge (past its width) it is over his head too');
  assert.ok(r.face < 0.5, `under the span the abutment's face is in the way (${r.face})`);
});
