'use strict';
// The orchard ladder level at his side in one fist, his rubber boots off and on by their rims, the loppers on a real shoot (js/longtools.js, js/farmhouselife.js, js/kelo-clips.js, js/farm2year.js)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { createGameContext, runInCtx, loadScript } = require('./harness'), THREE = require('../node_modules/three');
const { loadBundle } = require('./bundle-sandbox.js');
const CANVAS = `(() => { const ce = document.createElement.bind(document); document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
function kelo() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js', 'js/kelo-grip.js', 'js/kelo-handoff.js', 'js/longtools.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0; var carriedObject = null, T = 0;
    function frame(walk = false) { T += 1 / 60; state.isWalking = walk; state.riding = null; state.botPos = { x: 0, z: 0 }; keloGroup.position.set(0, 0, 0); keloGroup.rotation.set(0, 0, 0); beginKeloPose(T); keloAnim.mode = walk ? 'walk' : 'idle'; finishKeloPose(T); }
    // (its measures from tools/blender/items/models/orchard-ladder.py: rails at +/-0.33 m at the foot, 0.10 at the top, 2.44 long, steps to +z)
    function ladder() { const g = new THREE.Group(), l = new THREE.Group(), leg = new THREE.Group(), box = (p, w, h, d, x, y, z, a = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); m.rotation.z = a; p.add(m); }; l.name = 'ladder'; leg.name = 'leg';
      const tilt = Math.atan2(0.23, 2.44); for (const s of [-1, 1]) box(l, 0.026, 2.45, 0.062, s * 0.215, 1.22, 0, s * tilt); for (let i = 1; i < 8; i++) box(l, 0.6 - 0.056 * i, 0.022, 0.085, 0, i * 0.305, 0.012); box(leg, 0.038, 2.36, 0.038, 0, 1.2, -0.058); g.add(l, leg); g.scale.setScalar(1.6); g.userData.itemName = 'An orchard tripod ladder and picking bags'; g.userData.realSize = true; return g; }`);
  return ctx;
}

test('the ladder: level beside him, his fist round its upper rail, nothing of it in his legs or trunk as he walks, his other arm free', () => {
  const r = JSON.parse(runInCtx(kelo(), `(() => { const o = ladder(); carriedObject = o; keloGroup.add(o); const l = o.children[0], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), R = { inside: 0, rail: 0, level: 0, low: 9, other: 9, upper: 9 };
    const balls = () => [[keloLeftKnee, 0.13], [keloRightKnee, 0.13], [keloLeftFoot, 0.12], [keloRightFoot, 0.12], [keloBody, 0.24]].map(([p, r]) => [p.getWorldPosition(new THREE.Vector3()).setY(p.getWorldPosition(v).y + (p === keloBody ? 0.35 : 0)), r]);
    for (let i = 0; i < 420; i++) { frame(i > 160); if (i < 120) continue; keloGroup.updateMatrixWorld(true); const B = balls();
      for (const s of [-1, 1]) for (let y = 0; y <= 2.44; y += 0.05) { l.localToWorld(v.set(s * (0.319 - 0.23 * y / 2.44), y, 0)); R.low = Math.min(R.low, v.y); for (const [p, r] of B) R.inside = Math.max(R.inside, r - v.distanceTo(p)); }
      const fist = keloRightHand.localToWorld(new THREE.Vector3(-(keloRightHand.userData.side || 1) * 0.036, -KELO_PALM - 0.012, 0)), q = l.worldToLocal(fist.clone()), up = l.localToWorld(a.set(0.2, 1.2, 0)).y > l.localToWorld(b.set(-0.2, 1.2, 0)).y ? 1 : -1; R.off = [q.x - up * (0.319 - 0.23 * q.y / 2.44), q.y, q.z].map(v => +v.toFixed(3)); R.rail = Math.max(R.rail, Math.hypot(q.x - up * (0.319 - 0.23 * q.y / 2.44), q.z));
      l.localToWorld(a.set(0, 0, 0)); l.localToWorld(b.set(0, 2.44, 0)); R.level = Math.max(R.level, Math.abs(a.y - b.y) / 1.6); keloLeftHand.getWorldPosition(v); l.worldToLocal(v); R.other = Math.min(R.other, Math.abs(v.z)); }
    R.ahead = b.z > a.z; return JSON.stringify(R); })()`));
  assert.ok(r.inside < 0.01, 'clear of him: ' + JSON.stringify(r)); assert.ok(r.rail < 0.02, 'the rail in his fist: ' + JSON.stringify(r)); assert.ok(r.level < 0.12, 'level: ' + r.level); assert.ok(r.low > 0.05, 'off the ground: ' + r.low); assert.ok(r.other > 0.2, 'the other hand swings free: ' + r.other); assert.ok(r.ahead, 'its top ahead');
});

test('his boots: on is off the other way round, each foot has its turn, and they start on his feet and end in the tray', () => {
  const { ctx, run } = loadBundle(); ctx.THREE = require('three');
  const r = JSON.parse(run(`(() => { const T = KELO_BOOT_T, A = KELO_CLIPS.bootsOff, B = KELO_CLIPS.bootsOn, val = (C, ch, t) => { const v = new Float32Array(KELO_CLIP_N), m = new Uint8Array(KELO_CLIP_N); keloClipSample({ ...C, lag: C.lag.map(() => 0) }, t, false, v, m); return v[KELO_CLIP_IDX[ch]]; };
    const same = []; for (const t of [0, T.out, T.laid - 0.1, T.next + T.out, T.end]) same.push(Math.abs(val(A, 'lLegX', t) - val(B, 'lLegX', T.end - t)) + Math.abs(val(A, 'rKneeX', t) - val(B, 'rKneeX', T.end - t)));
    const g = { l: val(A, 'lLegX', T.off), r: val(A, 'rLegX', T.off), l2: val(A, 'lLegX', T.next + T.off), r2: val(A, 'rLegX', T.next + T.off) };
    for (const k in farmLifeBM) farmLifeBM[k] = new THREE[{ f: 'Matrix4', t: 'Matrix4', l: 'Matrix4', q: 'Quaternion', q2: 'Quaternion' }[k] || 'Vector3']();
    keloLeftFoot = new THREE.Group(); keloRightFoot = new THREE.Group(); for (const [f, x] of [[keloLeftFoot, -0.13], [keloRightFoot, 0.13]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.4), new THREE.MeshBasicMaterial()); f.add(m); f.position.set(x, 0.12, 0); } scene = new THREE.Scene();
    const H = { group: new THREE.Group() }, boot = () => { const q = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.24, 0.25), new THREE.MeshBasicMaterial()); m.userData.farmBoot = true; q.add(m); return q; }; farmLife.boots = [boot(), boot()]; const at = {};
    for (const on of [false, true]) for (const t of [0, T.end]) { farmLife.shift = { on, t, began: false }; farmLifeBootsShift(H, [keloLeftFoot, keloRightFoot]); at[on + ' ' + (t ? 'end' : 'start')] = farmLife.boots.map((b, i) => [b.position.distanceTo([keloLeftFoot, keloRightFoot][i].position), b.position.distanceTo(farmLifeTray(i, new THREE.Vector3())), keloLeftFoot.children[0].visible]); }
    farmLife.shift = null; farmLife.boots = null; return JSON.stringify({ same, g, at }); })()`));
  assert.ok(r.same.every(v => v < 1e-3), JSON.stringify(r.same)); assert.ok(r.g.l < -1.5 && r.g.r > 0 && r.g.r2 < -1.5 && r.g.l2 > 0, 'one leg out, then the other: ' + JSON.stringify(r.g));
  for (const k of ['false start', 'true end']) for (const [foot, , seen] of r.at[k]) { assert.ok(foot < 0.3, k + ' on his foot: ' + foot); assert.equal(seen, false, 'his foot is in it'); }
  for (const k of ['false end', 'true start']) for (const [, tray, seen] of r.at[k]) { assert.ok(tray < 1e-6, k + ' in the tray: ' + tray); assert.equal(seen, true); }
});

test('the loppers: two arms on one bolt, and a shoot at his height on the limbs of the trees he passes', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/items/loppers.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), at = k => j.nodes.find(q => q.name === k);
  for (const k of ['right', 'left', 'bolt']) { assert.ok(at(k), k); assert.deepEqual((at(k).translation || [0, 0, 0]).map(v => +v.toFixed(3)), [0, 0.021, 0], k + ' turns about the bolt'); }
  const { ctx, run } = loadBundle(); ctx.THREE = require('three');
  const r = JSON.parse(run(`(() => { farmGroup = new THREE.Group(); scene = new THREE.Scene(); farm2TreeAge = () => 4; getAnalyticalGroundHeight = () => 0; farm2W = (x, d) => ({ x, z: d }); farm2TreeSpots = () => [...Array(40).keys()].map(i => ({ crop: 'apple', x: i * 2, z: 0, j: (i * 0.37) % 1 })); farm2LopShoots('apple'); const L = farm2LopNow.L, by = new Set(L.map(s => Math.round(s.x / 2))); return JSON.stringify({ n: L.length, trees: by.size, y: [Math.min(...L.map(s => s.y)), Math.max(...L.map(s => s.y))], side: L.every(s => s.z > 0), mesh: farm2LopNow.mesh.count }); })()`));
  assert.ok(r.trees > 34, 'nearly every tree has one: ' + r.trees); assert.ok(r.y[0] / 1.6 > 0.5 && r.y[1] / 1.6 < 1.25, 'where his arms get to: ' + r.y); assert.ok(r.side, 'on the side he walks by'); assert.equal(r.mesh, r.n);
});
