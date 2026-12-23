'use strict';
// BUG-281: getting into bed and out of it his hips stay on the mattress (0.84 above the floor, js/scene.js), and nothing he does on waking
// takes his legs and hips from the clip. Before, he lay back 32 cm above the bed, and his stretch lifted him out of it on straight legs.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE: require('../node_modules/three'), location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-clips.js'].forEach(f => loadScript(ctx, f));
// (root and tilt: 1 where the clip began, 0 where it ends; in bed lies low, out of it the other way round)
const hips = (name, t) => JSON.parse(runInCtx(ctx, `(() => { const v = new Float32Array(KELO_CLIP_N), m = new Uint8Array(KELO_CLIP_N), at = c => (m[KELO_CLIP_IDX[c]] ? v[KELO_CLIP_IDX[c]] : 0); keloClipSample(KELO_CLIPS.${name}, ${t}, false, v, m);
  const up = '${name}' === 'lieDown' ? at('tilt') : 1 - at('tilt'), in_ = '${name}' === 'lieDown' ? 1 - at('root') : at('root'); return JSON.stringify(0.84 * in_ + KELO_LEG_Y * Math.sin(up * Math.PI / 2) + at('lift')); })()`));
test('his hips are on the mattress from the moment he sits on its edge', () => {
  for (let t = 0.95; t <= 2.9; t += 0.05) { const y = hips('lieDown', t); assert.ok(y > 0.74 && y < 0.96, `in, ${t.toFixed(2)} s: ${y}`); }
  for (let t = 0; t <= 2.75; t += 0.05) { const y = hips('wakeBed', t); assert.ok(y > 0.74 && y < 0.96, `out, ${t.toFixed(2)} s: ${y}`); }
});
test('a gesture leaves his legs and hips to a clip that has him down on something', () => {
  assert.match(fs.readFileSync(path.join(__dirname, '../js/animations.js'), 'utf8'), /const upperOnly = walking \|\| riding \|\| \(typeof keloClip !== 'undefined' && Boolean\(keloClip\.cur && keloClip\.cur\.A\.hold\)\);/);
});
