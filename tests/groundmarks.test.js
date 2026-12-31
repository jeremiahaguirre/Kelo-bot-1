'use strict';
// The natural ground and what his steps do to it (js/groundmarks.js, js/realism.js, js/look.js, js/snowwork.js)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const ROOT = path.join(__dirname, '..');
const { run } = loadReal();
const json = c => JSON.parse(run(`JSON.stringify(${c})`));

it('the ground colour means the same to his feet as to the picture', () => {
  const kinds = json(`['5d7d33', '46662a', '6a8a3a', 'c8b48c', 'd2c09a', '5a4a30', '7a4b2a', '8a8378', 'a39c90', 'eef1f5'].map(h => groundOfColour(new THREE.Color(parseInt(h, 16))))`);
  assert.deepEqual(kinds, ['grass', 'grass', 'grass', 'sand', 'sand', 'soil', 'soil', 'gravel', 'gravel', 'snow']);
});

it('the forest floor is soil, the quarry is broken stone, not grass', () => {
  const r = json(`(() => { const f = SITE.forests[0], q = SITE.quarry, k = (x, z) => groundOfColour(siteLandColour(new THREE.Color(), x, 2, z)); return [k((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2), k((q.minX + q.maxX) / 2, (q.minZ + q.maxZ) / 2)]; })()`);
  assert.deepEqual(r, ['soil', 'gravel']);
});

it('every floor and every road has a step sound of its own ground', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/worldsfx.js'), 'utf8'), has = k => new RegExp(`\\n    ${k}:\\s+\\{ grains`).test(src);
  for (const [f, k] of Object.entries(json('GROUND_OF_FLOOR'))) assert.ok(has(k), `${f}: ${k}`);
  assert.deepEqual(json('Object.keys(FLOORS).filter(k => !GROUND_OF_FLOOR[k])'), []);
  for (const k of ['grass', 'soil', 'snow', 'metal', 'gravel', 'sand']) assert.ok(has(k), k);
});

it('prints come one after the other in one mesh, face up, and are gone after their time', () => {
  const r = json(`(() => {
    buildPrints(); const p0 = printMesh.visible; for (let i = 0; i < PRINTS.max + 5; i++) printPut('sand', 10 + i * 0.4, 0, 8, Math.PI / 2, 90);
    const A = printMesh.geometry.attributes, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), I = printMesh.geometry.index;
    a.fromBufferAttribute(A.position, I.getX(60)); b.fromBufferAttribute(A.position, I.getX(61)); c.fromBufferAttribute(A.position, I.getX(62));
    const up = b.sub(a).cross(c.sub(a)).normalize().y, live = prints.live; for (let i = 0; i < 400; i++) printFrame(0.25);
    return [p0, live, up > 0.9, prints.live, printMesh.visible, Math.max(...Array.from(A.color.array).filter((v, i) => i % 4 === 3))]; })()`);
  assert.deepEqual(r, [false, 128, true, 0, false, 0]);
});

it('grime never takes a floor its boards (hvGrime), and a shared floor outlives LA', () => {
  assert.deepEqual(json(`(() => { const m = floorMaterial('deckboards'); hvGrime(m, { dirt: 1 }); m.dispose(); return [m.onBeforeCompile === floorShader, floorMaterial('deckboards') === m, floorAll.has(m)]; })()`), [true, true, true]);
});

it('the ground shader has every place it changes, home and LA', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/laloader.js'), 'utf8'), list = [...src.slice(src.indexOf('LA_FILES = ['), src.indexOf('];', src.indexOf('LA_FILES = ['))).matchAll(/'\.\/(js\/\w+\.js)'/g)].map(m => m[1]);
  run(list.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n;\n')); // (LA's own bundle)
  const r = json(`(() => { THREE.TextureLoader.prototype.load = () => new THREE.Texture(); const L = THREE.ShaderLib.standard, go = m => { const sh = { uniforms: {}, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader }; m.onBeforeCompile(sh); return sh; };
    const h = go(makeRealisticTerrainMaterial()), la = go(laLookTerrainMaterial(null)), all = ['bool kSnowy = keloSnow > 0.0 && vKeloW.x < 3000.0', 'wSnow * 0.3 * ( 1.0 - kUnder )', 'wGrass > 0.0', 'litterMap, kUv', 'crushedMap, kUv', 'keloSandN, vKeloW', '* kLake * ( 1.0 - wSnow )', 'roughnessFactor = kRough', '1.0 - kFlat ); // (none'];
    return [all.filter(t => !h.fragmentShader.includes(t)), all.filter(t => !la.fragmentShader.includes(t)), /float kLake = smoothstep/.test(h.fragmentShader), la.fragmentShader.includes('float kLake = 1.0 - smoothstep( 0.0, 6.0, vKeloW.x -'), ['crushedMap', 'litterMap', 'keloForests', 'keloSandN', 'keloSnow', 'keloTown'].filter(u => !h.uniforms[u])]; })()`);
  assert.deepEqual(r, [[], [], true, true, []]);
});

it("LA's ground leaves out what is never seen there: every place it changes is still there (BUG-790)", () => {
  const f = json(`(() => { THREE.TextureLoader.prototype.load = () => new THREE.Texture(); const L = THREE.ShaderLib.standard, sh = { uniforms: {}, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader }; laLookTerrainMaterial(null).onBeforeCompile(sh);
    const has = t => sh.fragmentShader.includes(t); return [[ 'if ( kSnowy ) for ( int i', 'if ( wGrass > 0.0 ) {\\n\\t\\tfloat kN', 'if ( kGd > 0.01 && length(', 'if ( kSd > 0.01 && length(', 'kFlat < 1.0 && normalize( vKeloN )', 'if ( kDry > 0.0 )', 'uniform float keloHTop;', 'keloHTop > 1.2', 'length( vViewPosition ) > 18.0 && min(', 'material.roughness > 0.9 ? iblIrradiance', 'directLight.color != vec3( 0.0 )' ].filter(t => !has(t)), has('* kLit * ( 1.0 - smoothstep( 0.04'), Boolean(sh.uniforms.keloHTop)]; })()`);
  assert.deepEqual(f, [[], false, true]);
});

it('the snow sheet crumbles at its edges in this three.js', () => {
  assert.deepEqual(json(`(() => { const L = THREE.ShaderLib.standard, sh = { uniforms: {}, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader }; snowSheetShader(sh); return ['vSnow = (', 'snowEdge = smoothstep', 'snowDents, vSnow'].map(t => (sh.vertexShader + sh.fragmentShader).includes(t)); })()`), [true, true, true]);
});

it('every ground picture is in the repo and credited', () => {
  const lic = fs.readFileSync(path.join(ROOT, 'assets/LICENSES.md'), 'utf8') + fs.readFileSync(path.join(ROOT, 'CREDITS.md'), 'utf8');
  for (const f of [...Object.values(json('TERRAIN_TEXTURE_FILES')), 'assets/textures/terrain/sand_n.webp']) { assert.ok(fs.existsSync(path.join(ROOT, f)), f); assert.ok(lic.includes(path.basename(f).replace(/_diff_1k\.webp$/, '')), f); }
});
