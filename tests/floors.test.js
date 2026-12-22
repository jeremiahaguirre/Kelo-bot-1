'use strict';
// Floors and ground (js/floors.js): real sizes, a real material under his feet everywhere.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const ROOT = path.join(__dirname, '..');
const { run } = loadReal();
const json = c => JSON.parse(run(`JSON.stringify(${c})`));

it('every floor has a picture, a real size and real joints', () => {
  const F = json('FLOORS'), S = json('SURFACES');
  for (const [k, f] of Object.entries(F)) {
    assert.ok(S[f.surface], k); assert.ok(f.rough > 0 && f.rough <= 1 && f.contrast > 0, k);
    if (!f.size) continue;
    assert.ok(f.size.every(s => s >= 0.1 && s <= 6) && f.joint >= 0.0005 && f.joint <= 0.02, `${k}: ${f.size} m, joint ${f.joint} m`);
  }
  assert.deepEqual([F.oakfloor.size, F.deckboards.size[1], F.vinyl.size[0], F.shopfloor.size], [[2, 0.14], 0.14, 0.305, [4.5, 4.5]]);
  assert.ok(F.marble.own && F.oakfloor.own && F.wideoak.own, 'each slab and board its own piece of the picture');
});

it('one metre of floor is 1.6 units, and the joints divide a room evenly', () => {
  const r = json(`(() => { const u = floorInner.get(floorMaterial('shopfloor', { fit: [25.6, 24], at: [40, -20] })).uniforms; return [u.floorPlace.value.x, u.floorPlace.value.y, u.floorPlace.value.z, u.floorPiece.value.x, u.floorPiece.value.y]; })()`);
  assert.deepEqual(r.slice(0, 3), [40, -20, 0.625]);
  assert.ok(Math.abs(16 / r[3] - Math.round(16 / r[3])) < 1e-9 && Math.abs(15 / r[4] - Math.round(15 / r[4])) < 1e-9 && r[3] > 3 && r[3] < 6, r.join());
});

it('floors are shared, their copies stay floors, and no other finish goes on top', () => {
  assert.equal(run(`floorMaterial('marble') === floorMaterial('marble')`), true);
  const c = json(`(() => { const a = floorMaterial('shopfloor', { own: true }), b = a.clone(); b.opacity = 0.2; finishMaterial(a, 'plaster'); return [a !== b, b.userData.floor, b.onBeforeCompile === a.onBeforeCompile, a.opacity, a.map === null, floorJoins(a), floorJoins(floorMaterial('shopfloor', { still: false }))]; })()`);
  assert.deepEqual(c, [true, 'shopfloor', true, 1, true, true, false]);
});

it('the shader has every place it changes in this three.js', () => {
  const r = json(`(() => { const L = THREE.ShaderLib.standard, sh = { uniforms: {}, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader }, m = floorMaterial('oakfloor'); m.onBeforeCompile(sh);
    return ['vFloor = ', 'floorR = clamp', 'roughnessFactor = floorR', 'inversesqrt( fdet )', 'radiance *= floorWear.z'].map(t => (sh.vertexShader + sh.fragmentShader).includes(t)).concat(Object.keys(sh.uniforms).length === Object.keys(floorInner.get(m).uniforms).length); })()`);
  assert.ok(r.every(Boolean), r.join());
});

// A new floor in a plain colour fails here: give it floorMaterial(...) (js/floors.js).
const PLAIN_OK = [/^js\/loadingbays\.js .*0x1d4ed8/, /^js\/laclip\.js/, /^js\/lalook\.js .*tileTex/]; // a painted steel dock plate; the little stage in the film clips; the fountain's own drawn tiles
it('no floor, deck, apron or paving is drawn in a plain colour', () => {
  const bad = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n').forEach((l, i) => {
    if (!/\b\w*(floor|deck|apron|pave|paving|carpet|asphalt)\w*(Mat)?\s*[=:]\s*(new THREE\.Mesh\(.*)?new THREE\.MeshStandardMaterial\(\{ color/i.test(l) || PLAIN_OK.some(re => re.test(`js/${f} ${l}`))) return;
    bad.push(`js/${f}:${i + 1} ${l.trim().slice(0, 110)}`);
  });
  assert.deepEqual(bad, []);
});
it('every LA shop, office and stage has its floor', () => {
  const ids = new Set(); fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.startsWith('la')).forEach(f => { for (const m of fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').matchAll(/laShopShell\(W, \{\s*id: '(\w+)'/g)) ids.add(m[1]); });
  const T = fs.readFileSync(path.join(ROOT, 'js/lashops.js'), 'utf8').match(/const LA_SHOP_FLOORS = \{([\s\S]*?)\n\};/)[1];
  assert.ok(ids.size >= 9); for (const id of [...ids, 'sunsetThreads', 'brightByte', 'casaLuz', 'starLane']) assert.match(T, new RegExp(`\\b${id}: \\['`), id);
});
it('BUG-150: a see-through copy of a floor (js/followcam.js) follows the graphics level and keeps its numbers', () => {
  const r = json(`(() => { const own = floorMaterial('shopfloor'), c = fcamFadeCopy(own), was = graphics; const seen = [];
    try { for (const on of [false, true, false]) { graphics = () => ({ ...was(), normalDetail: on }); floorAll.forEach(m => floorInner.get(m).level(on)); seen.push('KELO_FLOOR_RICH' in c.defines, 'KELO_FLOOR_RICH' in own.defines); } } finally { graphics = was; }
    const sh = { uniforms: {}, vertexShader: '', fragmentShader: '' }; c.onBeforeCompile(sh);
    return [seen, c.userData.fcamFade, floorAll.has(c), Object.keys(sh.uniforms).length === Object.keys(floorInner.get(c).uniforms).length]; })()`);
  assert.deepEqual(r, [[false, false, true, true, false, false], true, true, true]);
});
