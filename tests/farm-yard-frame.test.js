'use strict';
// The farm's yard costs no more than it must: a tool set down is drawn with the still things, and his step looks only at what is near him.
const test = require('node:test'), assert = require('node:assert/strict'), { createGameContext, runInCtx } = require('./harness');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/scene.js']);
const run = s => runInCtx(ctx, s);
run(`(() => { let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; worldObstacles = [];
  for (let i = 0; i < 1200; i++) { const x = (R() - .5) * 300, z = (R() - .5) * 300; worldObstacles.push(i % 3 ? { x, z, r: .1 + R() * 2 } : { x, z, hw: .3 + R() * 9, hd: .3 + R() * 14, rot: R() * 3 }); } })()`);

test('pushed out of what he stands in, he comes to the same spot whether all things are asked or only the near ones', () => {
  const [n, moved, off, most] = JSON.parse(run(`(() => { let n = 0, moved = 0, off = 0, most = 0, s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; let p = { x: 0, z: 0 };
    for (let i = 0; i < 1500; i++) { obstacleSum.frame++; if (i % 5 === 0) p = { x: (R() - .5) * 280, z: (R() - .5) * 280 }; else { p.x += R() - .5; p.z += R() - .5; }
      const a = { ...p }, b = { ...p }, t = { x: p.x + 3, z: p.z }; pushOutOfObstacles(a, t, worldObstacles); pushOutOfObstacles(b, t); n++; if (Math.hypot(a.x - p.x, a.z - p.z) > .01) moved++; off = Math.max(off, Math.hypot(a.x - b.x, a.z - b.z)); most = Math.max(most, obstaclesNear(p.x, p.z).length); }
    return JSON.stringify([n, moved, off, most]); })()`));
  assert.equal(n, 1500); assert.ok(moved > 200, String(moved)); assert.equal(off, 0); assert.ok(most < 400, String(most));
});
test('a thing moved by hand is noticed within four frames, one added at once', () => {
  assert.deepEqual(JSON.parse(run(`(() => { const o = worldObstacles[700], p = { x: 500, z: 500 }; obstacleSum.frame++; const had = obstaclesNear(p.x, p.z).length; o.x = 500; o.z = 500; let k = 0; while (k < 9 && !obstaclesNear(p.x, p.z).includes(o)) { obstacleSum.frame++; k++; }
    const q = { x: 501, z: 500, r: 1 }; worldObstacles.push(q); return JSON.stringify([had, k <= 4, obstaclesNear(p.x, p.z).includes(q)]); })()`)), [0, true, true]);
});
test('a tool standing in its row belongs to its chunk, drawn away it is let go, set down it belongs to it again', () => {
  const { ctx: B, run: go } = require('./bundle-sandbox.js').loadBundle(); B.THREE = require('three');
  const r = JSON.parse(go(`(() => { chunkView.v = new THREE.Vector3(); scene = new THREE.Scene(); requestAnimationFrame = () => 0; farmGroup = new THREE.Group(); scene.add(farmGroup);
    for (const x of [-60, 60]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); m.position.x = x; farmGroup.add(m); }
    state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0] }; for (const k in state.farm.owned) delete state.farm.owned[k]; state.farm.owned.drill = true;
    getAnalyticalGroundHeight = () => 0; farmRenderImplements(); scene.updateMatrixWorld(true); chunkScan(); chunkScan();
    const m = farmImplMeshes.drill, chunk = () => chunkEntries.filter(e => e.obj === m && e.chunk).length - (chunkDynamic.has(m) ? 1 : 0), out = [chunk()];
    const at = m.position.x; m.position.x += 9; scene.updateMatrixWorld(true); for (let i = 0; i < 20; i++) chunkCheck(1000 + i * 50); out.push(chunk());
    farmRenderImplements(); out.push(chunk(), m.position.x === at);
    const wheels = m.children.filter(o => o.userData.wheelRadius && Math.abs(o.userData.wheelRadius - .25 * FARM_U) < 1e-6); out.push(wheels.length, wheels[0].children.length); return JSON.stringify(out); })()`));
  assert.equal(JSON.stringify(r), '[1,-1,1,true,1,3]');
});
test('nothing falls under the big barn\'s roof: the cut is in the shader the snow and the rain really get', () => {
  const { ctx: B, run: go } = require('./bundle-sandbox.js').loadBundle(); B.THREE = require('three');
  const [drawn, frag] = JSON.parse(go(`(() => { const o = { userData: {}, material: {} }; matterFallStops(o); const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.points.vertexShader, fragmentShader: THREE.ShaderLib.points.fragmentShader };
    o.material.onBeforeCompile(sh); return JSON.stringify([sh.uniforms.dryAt === snowDry.at && sh.uniforms.drySize === snowDry.size, sh.fragmentShader]); })()`));
  assert.ok(drawn); assert.match(frag, /\|\| barnDry\( vKeloFall \) \) discard/);
  assert.doesNotMatch(require('fs').readFileSync(require('path').join(__dirname, '../js/seasons.js'), 'utf8'), /mat\.onBeforeCompile/, 'js/matterstate.js puts its own in its place');
  // the roof of the model: 9.86 m at the ridge, 8.67 at the knee, 5.28 at the wall (tools/blender/farm/barn.py)
  const m = frag.match(/min\( 1\.0 - ([\d.]+) \* q\.x, ([\d.]+) - ([\d.]+) \* q\.x \)/).slice(1).map(Number), y = q => 9.86 * Math.min(1 - m[0] * q, m[1] - m[2] * q);
  for (const [x, h] of [[0, 9.86], [4.5, 8.67], [9, 5.28]]) assert.ok(Math.abs(y(x / 9) - h) < 0.03, `${x}: ${y(x / 9)}`);
});
