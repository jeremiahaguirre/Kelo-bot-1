'use strict';
// The post chain's NaN guard (js/look.js). On Windows (ANGLE on Direct3D) isnan()/isinf() can be compiled away
// and every comparison with a NaN is false, so a guard built on them lets a NaN pixel through to the bloom, whose
// blur spreads it into a black block. The guard must read the float's bits, and the water's previous-frame copy
// (taken before the guard) must not keep a NaN either.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'look.js'), 'utf8');
const block = (start, end) => { const i = src.indexOf(start); assert.ok(i >= 0, start); const j = src.indexOf(end, i); return src.slice(i, j); };

describe('look.js NaN guard', () => {
  const sanitize = block('const LOOK_SANITIZE_SHADER', 'const LOOK_FINAL_SHADER');
  const code = sanitize.split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
  it('the post-chain guard reads the bits (floatBitsToUint), not isnan()/isinf()', () => {
    assert.match(code, /floatBitsToUint\s*\(/);
    assert.match(code, /0x7f800000u/);
    assert.doesNotMatch(code, /\bisnan\s*\(|\bisinf\s*\(/);
  });
  it('the water reflection\'s previous-frame copy drops NaN/infinite pixels', () => {
    const prev = block('const lookPrevMat', 'function disposeLookPrev');
    assert.match(prev, /floatBitsToUint\s*\(/);
    assert.match(prev, /cFar\s*\)/);
  });
  it('the guard pass sits between the scene and the bloom', () => {
    const post = block('setupPostProcessing = function', 'resizePostProcessing();');
    const g = post.indexOf('LOOK_SANITIZE_SHADER'), b = post.indexOf('UnrealBloomPass(');
    assert.ok(g > 0 && b > g, 'sanitize before bloom');
  });
});

// The bit test itself, on the CPU: the same mask finds NaN and both infinities and nothing finite
describe('NaN/infinity by exponent bits', () => {
  const bad = v => { const b = new Uint32Array(new Float32Array([v]).buffer)[0]; return (b & 0x7f800000) === 0x7f800000; };
  it('flags NaN, +inf, -inf', () => { assert.ok(bad(NaN) && bad(Infinity) && bad(-Infinity)); });
  it('passes finite values, the largest half float and zero', () => { [0, -0, 1, -1, 65504, 3.4e38, 1e-40].forEach(v => assert.ok(!bad(v), String(v))); });
});
