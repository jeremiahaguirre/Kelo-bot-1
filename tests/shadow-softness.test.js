'use strict';
// BUG-735: far things' shadows at a very low sun, and the moon's, are pale and wide-edged (js/realism.js shadowSoftness)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'realism.js'), 'utf8');
const f = new Function(src.match(/const _shadowSoft = [\s\S]*?\n {4}\}\n/)[0] + 'return (u, n, r) => ({ ...shadowSoftness(u, n, r) });')();
it('full and sharp by day, paler and wider the lower the sun, faint by the moon, never a jump', () => {
  assert.deepEqual(f(0.54, 0), { k: 1, wide: 1 });
  assert.ok(f(0.08, 0).k < 0.65 && f(0.08, 0).wide > 2);
  assert.ok(f(0.6, 1).k < 0.45 && f(0.6, 1).wide > 2);
  for (const [u, n] of [[0.08, 0], [0.6, 1]]) assert.equal(f(u, n, 1).k, 1, 'in a room nothing comes through the walls');
  for (let u = 0; u < 1; u += 0.01) for (const n of [0, 0.5, 1]) { assert.ok(f(u + 0.01, n).k >= f(u, n).k - 1e-9); assert.ok(f(u + 0.01, n).k - f(u, n).k < 0.03); }
});
it('pale only where the shadow comes from far off: a room\'s own roof and walls keep all of the moon out', () => {
  const S = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'look.js'), 'utf8');
  const glsl = S.match(/const LOOK_SHADOW_FAR = `([\s\S]*?)`;/)[1], ways = [...glsl.matchAll(/shadowCoord\.z - ([\d.]+)/g)].map(m => m[1] * 319);
  assert.equal(ways.length, 3); assert.ok(Math.min(...ways) > 20 && Math.max(...ways) < 65, 'in units: ' + ways);
  assert.match(glsl, /shadowIntensity < 1\.0 && shadow < 1\.0/, 'asked only in a pale shadow');
  // the line it goes in front of is there in this three.js
  const C = require('fs').readFileSync(require('path').join(__dirname, '..', 'node_modules/three/src/renderers/shaders/ShaderChunk/shadowmap_pars_fragment.glsl.js'), 'utf8');
  assert.ok(C.indexOf('return mix( 1.0, shadow, shadowIntensity );', C.indexOf('float phi = interleavedGradientNoise')) > 0);
  assert.match(src, /shadowIndoors\(\) \? 1 : 0/);
});
