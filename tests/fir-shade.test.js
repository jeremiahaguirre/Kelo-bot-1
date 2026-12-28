'use strict';
// A fir's shade is dark green, not black (BUG-578): its needles pass the sky's light on between the boughs, in the shader they sway in, and every copy of
// their material does too (merged into a chunk, fading before the lens). Seen in the game by the gold vein at 9, 12 and 17 h, High and Balanced.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const cut = (s, from) => { const i = s.indexOf(from); assert.ok(i >= 0, from); return s.slice(i, s.indexOf('\n    }\n', i) + 7); };
const src = read('realism.js'), C = { FOLIAGE_WIND: {} }; vm.createContext(C);
vm.runInContext(src.match(/const FOLIAGE_(BOUGH|DEEP)_LIGHT = .*;/g).join('\n').replace(/const/g, 'var') + '\n' + cut(src, 'function foliageSwayShader('), C);
test('only a material with boughs gets more of the sky, and none of the sun', () => {
  const s = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: 'a\n#include <lights_fragment_end>\nb' };
  C.foliageSwayShader(s);
  const f = s.fragmentShader;
  const own = f.slice(f.indexOf('#include <lights_fragment_end>')); assert.ok(own.indexOf('#ifdef KELO_BOUGHS') > 0 && own.indexOf('reflectedLight.indirectDiffuse *=') < own.indexOf('#endif'));
  assert.ok(f.startsWith('#ifdef KELO_BOUGHS\nvarying float vKeloDeep;') && /varying float vKeloDeep/.test(s.vertexShader), 'how deep in a wood goes from the one to the other (BUG-592)');
  assert.ok(!/KELO_BOUGH_LIGHT|directDiffuse \*=(?<!indirectDiffuse \*=)/.test(f), 'the number is in, the sun is left alone');
  assert.ok(C.FOLIAGE_BOUGH_LIGHT > 1 && C.FOLIAGE_BOUGH_LIGHT < 4);
  assert.doesNotThrow(() => C.foliageSwayShader({ uniforms: {}, vertexShader: '' }), 'a shader without a fragment part, as the shadows have');
});
test('the needles have boughs, and so has every copy of them', () => {
  assert.match(cut(src, 'function naturalTreeMaterials('), /needles = [\s\S]*KELO_BOUGHS: ''[\s\S]*treeMats =/);
  const THREE = require('three'), m = new THREE.MeshStandardMaterial(); m.defines = { ...m.defines, KELO_BOUGHS: '' };
  assert.strictEqual(m.clone().defines.KELO_BOUGHS, undefined, 'three drops it, that is why');
  const D = { THREE, chunkSwayClones: new Map(), foliageSwayShader() {} }; vm.createContext(D); vm.runInContext(cut(read('chunks.js'), 'function chunkSwayMaterial('), D);
  assert.strictEqual(D.chunkSwayMaterial(m).defines.KELO_BOUGHS, '');
  assert.match(read('followcam.js'), /function fcamFadeCopy\(m\) \{[\s\S]*?if \(m\.defines\) c\.defines = \{ \.\.\.m\.defines \};/);
});
test('the forest floor under them too, by how much of it is needles', () => {
  assert.match(src, /reflectedLight\.indirectDiffuse \*= 1\.0 \+ \( \$\{\(FOLIAGE_BOUGH_LIGHT - 1\)\.toFixed\(2\)\} \+ \$\{FOLIAGE_DEEP_LIGHT\.toFixed\(2\)\} \* smoothstep\( 12\.0, 40\.0, kWood \) \) \* kLit \*/);   // (deep in a wood more of it, BUG-592)
});
