'use strict';
// BUG-84: the white glare. js/look.js guards the normalise in three.js's bump map; run here on the shipped three.js text.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

it('the shipped three.js bump map gets the zero-vector guard (fails if an update changes the line)', () => {
  const chunk = JSON.parse(read('js/vendor/three/three-global.js').match(/var bumpmap_pars_fragment = ("(?:[^"\\]|\\.)*");/)[1]);
  const patch = read('js/look.js').match(/const LOOK_BUMP_OK = (\(function lookPatchBump[\s\S]*?\n    \}\)\(\));/)[1];
  const THREE = { ShaderChunk: { bumpmap_pars_fragment: chunk } };
  assert.equal(new Function('THREE', `return ${patch}`)(THREE), true, 'the line to guard is not in three.js any more');
  const out = THREE.ShaderChunk.bumpmap_pars_fragment;
  assert.doesNotMatch(out, /return normalize\(/, 'an unguarded normalise is left');
  assert.match(out, /dot\( keloN, keloN \) > 0\.0 \? normalize\( keloN \) : surf_norm;/);
});
