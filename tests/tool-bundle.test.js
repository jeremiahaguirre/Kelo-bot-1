'use strict';
// Two long tools carried together (js/jobtools.js jobBundle, BUG-134): one visit to the Storehouse for a job that wants both.
const test = require('node:test');
const assert = require('node:assert');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
const run = s => runInCtx(ctx, s);
['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js', 'js/kelo-handoff.js', 'js/longtools.js', 'js/jobtools.js'].forEach(f => loadScript(ctx, f));
run(`function tb(name, L, w) { const g = new THREE.Group(), add = (sx, sy, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, 0.03), new THREE.MeshBasicMaterial()); m.position.y = y; g.add(m); };
  add(0.03, L, L / 2); add(w, 0.12, 0.06); g.userData.itemName = name; g.scale.setScalar(1.6); return g; }
function tbSee(a, b) { const m = jobBundle(tb(...a), tb(...b)), r = jobRiders(m)[0], S = keloLongShape(m), R = keloLongShape(r); m.updateMatrixWorld(true);
  const line = (o, s) => [0, s.len].map(d => o.localToWorld(s.pt(d).clone())), A = line(m, S), B = line(r, R), at = (l, y) => l[0].clone().lerp(l[1], (y - l[0].y) / (l[1].y - l[0].y));
  const near = Math.min(...Array.from({ length: 60 }, (_, i) => { const y = 0.2 + i * 0.03; return at(A, y).distanceTo(at(B, y)); }));
  return { len: S.len, headW: S.headW, near, low: at(A, 0.1).distanceTo(at(B, 0.1)), min: new THREE.Box3().setFromObject(r).min.y, scale: r.getWorldScale(new THREE.Vector3()).x, kept: m.children.length }; }`);
const see = (a, b) => JSON.parse(run(`JSON.stringify(tbSee(${JSON.stringify(a)}, ${JSON.stringify(b)}))`));

test('their handles cross within his fists, their heads are clear of each other, both at their real size', () => {
  for (const [a, b] of [[['A sturdy shovel', 1.3, 0.23], ['A bull float', 1.6, 0.4]], [['A sturdy shovel', 1.3, 0.23], ['A garden rake', 1.6, 0.4]], [['A spade', 1.1, 0.2], ['A hoe', 1.49, 0.16]]]) {
    const r = see(a, b);
    assert.ok(Math.abs(r.len - a[1]) < 1e-6 && Math.abs(r.headW - a[2]) < 0.01, 'the first one is read as itself: ' + JSON.stringify(r));
    assert.ok(r.near / 1.6 < 0.06, 'handles together: ' + r.near);
    assert.ok(Math.abs(r.scale - 1.6) < 1e-6);
    assert.ok(r.min > -0.08 && r.min < 0.12, 'its low end level with the other: ' + r.min);
    assert.ok(r.low > (a[2] + b[2]) / 2 * 1.6 * 0.8, 'heads apart: ' + r.low);
    assert.equal(r.kept, 3);
  }
});
test('which go together', () => {
  for (const [n, ok] of [['A sturdy shovel', true], ['A bull float', true], ['A jackhammer', false], ['A watering can', false], ['A pair of skis', false]]) assert.equal(run(`jobBundleFits(${JSON.stringify(n)})`), ok, n);
});
