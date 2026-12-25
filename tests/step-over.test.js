// Getting on and off what he sits astride (BUG-497, js/boarding.js): the film's keys against his real legs and the things' real heights.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'boarding.js'), 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
const ctx = vm.createContext({ Math, KELO_IK: { ankle: 0.15 } });
vm.runInContext(cut('const STEP_OVER = {', 'const STEP_FOOT_S') + cut('function stepOverAt', '// A world point') + cut('function stepOverTip', '// How he stands') + '; globalThis.O = STEP_OVER; globalThis.at = stepOverAt; globalThis.tip = stepOverTip;', ctx);
const { O, at, tip } = ctx, LEG = 0.556, HIP = 0.075;

describe('a leg over it', () => {
  it('a foot that stands does not move, and no key is gone past', () => {
    const T = [0, 1, 2, 3], V = [0, 0, 1, 1];
    for (let t = 0; t <= 3; t += 0.05) { const v = at(T, V, t); assert.ok(v >= 0 && v <= 1); if (t <= 1) assert.equal(v, 0); if (t >= 2) assert.equal(v, 1); }
  });
  it('on his toes the ball of his foot stays where it is, and he is higher', () => {
    const p = tip([0, 0.1, 0.2], 0, 0.6); assert.ok(p[1] > 0.115 && p[1] < 0.125); assert.equal(p[2], 0.2);
    assert.ok(tip(p, 0.6, 0).every((v, i) => Math.abs(v - [0, 0.1, 0.2][i]) < 1e-9));
  });
  it('standing beside it his hips are as high as his legs let them, his feet under them', () => {
    for (const k in O) { const S = O[k].stand; assert.ok(S.hips[1] > 0.6 && S.hips[1] <= 0.65, k);
      for (const [f, s] of [['out', 1], ['in', -1]]) { assert.equal(S[f][1], 0); assert.ok(Math.hypot(S[f][0] - S.hips[0], S.hips[1] - 0.094, S[f][2] - S.hips[2] - s * HIP) < LEG + 0.02, `${k} ${f}`); } }
  });
  it('the leg that goes over is within its length, and over what it crosses', () => {
    // (the top of what is under the foot as it crosses: the back tyres, the snowmobile's seat, the horse's rump; a sole is 0.094 m under the ankle)
    const top = { cruiser: 0.61, bike: 0.692, snowmobile: 0.71, horse: 1.125 };
    for (const k in top) {
      let hips = O[k].stand.hips, prev = null, crossed = false;
      for (const q of O[k].keys) { hips = q.hips; if (!q.in) continue;
        assert.ok(Math.hypot(q.in[0] - hips[0], q.in[1] - hips[1], q.in[2] - hips[2] + HIP) < LEG, `${k} at ${q.t}`);
        if (prev && prev[2] > 0 && q.in[2] < 0) { crossed = true; assert.ok(Math.min(prev[1], q.in[1]) - 0.094 > top[k] + 0.02, `${k} crosses at ${prev[1]}`); }
        prev = q.in; }
      assert.ok(crossed, k);
    }
  });
  it('it is short', () => { for (const k in O) assert.ok(O[k].sit <= 2.2 && O[k].keys.every((q, i, l) => q.t < O[k].sit && (!i || q.t > l[i - 1].t)), k); });
});
