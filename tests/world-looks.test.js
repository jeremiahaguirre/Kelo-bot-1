'use strict';
// The winter ground, the station's stairs and the lamps of fix/world-looks.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { ctx, run } = loadBundle();
const ask = code => { run(`globalThis.__o = JSON.stringify((() => { ${code} })())`); return JSON.parse(ctx.__o); };

test('BUG-403 and 453: he sinks into the snow past the home map at his own pace, and not into the trodden rim by the lake', () => {
  const r = ask(`const was = [currentSeason]; currentSeason = () => 'Winter'; state.riding = null; SEASON_SNOW.value = 1;
    const at = (x, z) => ({ d: snowDepthFor({ x, z }), k: snowWalkFactor({ x, z }) });
    const o = { west: at(-130, -100), east: at(200, -300), rim: at(0, 8.1), meadow: at(-50, -14), la: at(11721, 0) }; currentSeason = was[0]; return o;`);
  assert.deepEqual(r.west, { d: 0.45, k: 1 }); assert.deepEqual(r.east, { d: 0.45, k: 1 });
  assert.equal(r.rim.d, 0); assert.equal(r.la.d, 0); assert.equal(r.meadow.d, 0.45);
});
test('BUG-353: the stairs\' handrail is made for these stairs', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/buildings/station-stair-rail.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  let lo = Infinity, hi = -Infinity; j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; lo = Math.min(lo, a.min[1]); hi = Math.max(hi, a.max[1]); }));
  assert.ok(Math.abs(hi - 0.9) < 0.005, `its top ${hi} m over the platform`);
  const S = ask(`laExpansionOn = () => true; railBuildProfile(); const I = railHomeStationInfo(true); return { n: I.stairs.n, rise: I.stairs.rise, h: I.platformY - I.stairs.g };`);
  assert.ok(Math.abs(-lo * 1.6 - S.h) < 0.01, `its foot ${lo} m, the stairs ${S.h / 1.6} m`); assert.equal(S.n, 10);
});
test('LOOK-4: the mirror by the door is drawn only from in front of it, near, and in view', () => {
  ctx.__three = require('three');
  const r = ask(`const old = THREE; THREE = __three; Object.assign(houseMirror, { at: new THREE.Vector3(), m: new THREE.Matrix4(), view: new THREE.Frustum(), ball: new THREE.Sphere() });
    houseMirror.mesh = { getWorldPosition: v => v.set(HOUSE.x + HOUSE_MIRROR.x, 2.38, HOUSE.z + 2.93) };
    const V = (x, y, z) => new THREE.Vector3(x, y, z), was = [camera, scene], at = V(0, 0, 0); scene = scene || {};
    const seen = (p, l) => { camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 500); camera.position.copy(p); camera.lookAt(l); return houseMirrorSeen(); };
    const X = HOUSE.x + HOUSE_MIRROR.x, Z = HOUSE.z + 2.93, M = V(X, 2.38, Z);
    laIsAway = () => false; const o = { front: seen(V(X + 1, 2.9, Z - 3), M), away: seen(V(X + 1, 2.9, Z - 3), V(X, 2.4, Z - 20)), outside: seen(V(X, 2.9, Z + 4), M), far: seen(V(X, 2.9, Z - 12), M) };
    [camera, scene] = was; houseMirror.mesh = null; THREE = old; return o;`);
  assert.deepEqual(r, { front: true, away: false, outside: false, far: false });
});
test('LOOK-4: the mirror draws of the world outside only what is behind a window it looks out of, and keeps every lamp', () => {
  ctx.__three = require('three');
  const r = ask(`const old = THREE, was = [scene, keloGroup]; THREE = __three; scene = new THREE.Scene(); keloGroup = new THREE.Group(); const house = new THREE.Group(); scene.add(house, keloGroup);
    Object.assign(houseMirror, { m: new THREE.Matrix4(), mesh: { parent: house } }); Object.assign(houseMirrorTmp, { room: new THREE.Box3(), view: new THREE.Frustum(), turn: 0 });
    const put = (n, x, y, z, s, p = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s)); m.name = n; m.position.set(HOUSE.x + x, y, HOUSE.z + z); p.add(m); return m; };
    put('cup', 1, 1.5, 0, [0.2, 0.2, 0.2]); put('ground', 0, -0.5, 0, [200, 0.2, 200]); put('behind the wall', 0, 2, -8, [1, 1, 1]); put('past the back window', -2.1, 3.4, -8, [1, 1, 1]); put('up the street', 0, 2, 20, [1, 1, 1]);
    const lit = new THREE.Group(); lit.name = 'lamp post'; lit.position.set(HOUSE.x + 0, 0, HOUSE.z + 20); lit.add(new THREE.PointLight()); lit.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))); scene.add(lit);
    const names = (ex, ez, tx) => { const c = new THREE.PerspectiveCamera(20, 1 / 3, 0.1, 60); c.position.set(HOUSE.x + ex, 2.9, HOUSE.z + ez); c.lookAt(HOUSE.x + tx, 2.9, HOUSE.z - 3); c.updateMatrixWorld(true); scene.updateMatrixWorld(true); return houseMirrorThings(c).map(o => o.name || o.type); };
    const o = { wall: names(-0.5, 5, 0.2), window: names(-1.6, 5, -2.1) }; [scene, keloGroup] = was; houseMirror.mesh = null; THREE = old; return o;`);
  assert.ok(r.wall.includes('cup') && !r.wall.includes('ground') && !r.wall.includes('behind the wall'), r.wall.join());
  assert.ok(r.wall.includes('PointLight') && !r.wall.includes('lamp post'), 'a dropped post keeps its lamp in the count');
  assert.ok(r.window.includes('past the back window') && !r.window.includes('up the street') && !r.window.includes('behind the wall'), r.window.join());
});
test('LOOK-1: leaf cards are cut soft on Medium and High, hard on Low, at the same place', () => {
  assert.ok(require('three').ShaderChunk.alphatest_fragment.includes('smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a )'), "three.js's own soft cut, which js/scatter.js puts its middle on");
  const r = ask(`const was = graphicsLevel, m = { alphaTest: 0, alphaToCoverage: false }, out = []; for (const l of ['fast', 'balanced', 'high', 'fast']) { graphicsLevel = l; scatCardEdge(m, 0.45); out.push([m.alphaToCoverage, m.alphaTest]); } graphicsLevel = was; return out;`);
  assert.deepEqual(r, [[false, 0.45], [true, 0.45], [true, 0.45], [false, 0.45]]);
});
test('LOOK-2: a puff of smoke or dust thins out before what is behind it', () => {
  const T = require('three'), r = ask(`const m = lookSoftPuff({}), s = { uniforms: {}, vertexShader: ${JSON.stringify(T.ShaderLib.sprite.vertexShader)}, fragmentShader: ${JSON.stringify(T.ShaderLib.sprite.fragmentShader)} }; m.onBeforeCompile(s); return { v: s.vertexShader.includes('vSoftAt = '), f: s.fragmentShader.includes('diffuseColor.a *= sGap'), u: Object.keys(s.uniforms), key: m.customProgramCacheKey() };`);
  assert.ok(r.v && r.f && r.u.includes('lookPrev') && r.u.includes('lookSSR')); assert.equal(r.key, 'lookSoftPuff');
});
test("LOOK-3: the furnace's light shows only while its door is up", () => {
  const r = ask(`const held = [], host = { add: b => held.push(b), remove: b => held.splice(held.indexOf(b), 1) }, b = { host, door: { position: { y: 0.8 } }, beam: { visible: false, material: { uniforms: { up: { value: 1 } } } } }, out = []; glassBeams.push(b);
    for (const k of [0, 0.5, 1, 0]) { b.door.position.y = 0.8 + k * GLASS_DOOR_LIFT; glassBeamFrame(); out.push([b.beam.visible, held.length, +b.beam.material.uniforms.up.value.toFixed(2)]); } glassBeams.pop(); return out;`);
  assert.deepEqual(r, [[false, 0, 0], [true, 1, 0.5], [true, 1, 1], [false, 0, 0]]);
});
test('BUG-463: the morning mist on the lake thins out at its edges and round the boat he is in', () => {
  const T = require('three'), src = fs.readFileSync(path.join(__dirname, '../js/realism.js'), 'utf8'), at = src.indexOf('mistMat.onBeforeCompile = shader => {'), body = src.slice(at + 'mistMat.onBeforeCompile = shader => {'.length, src.indexOf('mistMat.customProgramCacheKey')).replace(/};\s*$/, '');
  const s = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader, fragmentShader: T.ShaderLib.basic.fragmentShader }; new Function('shader', 'mistBoat', body)(s, { value: 0 });
  assert.ok(s.uniforms.mistBoat && s.vertexShader.includes('vMistAt = (') && s.fragmentShader.includes('mistE.x * mistE.y') && s.fragmentShader.includes('mistBoat.xy'));
});
