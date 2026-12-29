'use strict';

// Getting into a cab he never stands still half way in it (BUG-680): the bulldozer's door stood at 8 degrees when his palm had slipped 6.6 cm off it, he waited 2 s
// for it, his thigh in the console; and a door that no hand is at opens by itself (the tow truck's stayed shut, and he went in through it).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();

describe('the door of a cab', () => {
  it('nobody\'s hand at it as he climbs: it opens by itself, in after 0.1 s, out after 0.25 s', () => {
    const r = JSON.parse(run(`(() => { const was = [vehClimb, keloDoor, driveGameMs], out = {}, v = { id: 'q' }; let now = 1000; driveGameMs = () => now;
      const at = (dir, ms, door, id = 'q') => { vehClimb = { id, dir, t0: 0 }; now = ms; keloDoor = door; return keloDoorNobody(v); };
      Object.assign(out, { in: at('in', 200, null), inSoon: at('in', 50, null), inHand: at('in', 200, { v }), out: at('out', 300, null), outSoon: at('out', 200, null), other: at('in', 200, null, 'z') }); vehClimb = null; out.none = keloDoorNobody(v);
      [vehClimb, keloDoor, driveGameMs] = was; return JSON.stringify(out); })()`));
    assert.deepEqual(r, { in: true, inSoon: false, inHand: false, out: true, outSoon: false, other: false, none: false });
  });
  it('drawn shut at a pace it goes on by its own weight when his palm slips, but only with nothing of him in its way', () => {
    const go = (at, sw, least) => run(`(() => { const w = [keloDoorClear, keloDoorPoint, keloDoorTurn, keloLeftArm];
      keloDoorClear = () => ${least}; keloDoorPoint = () => ({ distanceTo: () => 0.3 }); keloDoorTurn = () => {}; keloLeftArm = { getWorldPosition: o => o };
      const D = { rotation: { y: ${at} }, updateMatrixWorld() {} }, K = { open: 0.7, tuck: [1, 1, 1, 1], rate: 1.4, in: [0, 0, 0] }, S = { m: { userData: { door: { position: { z: -1 } } } }, K, D, s: 'l', in: K.in, on: K.in, handT: 9, u: 0.9, up: false, dir: 'in', drew: true, swing: ${sw}, sat: 0 };
      for (let i = 0; i < 12; i++) keloDoorFollow(S, 0, 1 / 30);
      [keloDoorClear, keloDoorPoint, keloDoorTurn, keloLeftArm] = w; return D.rotation.y; })()`);
    assert.equal(go(0.15, 2.3, 0.02), 0, 'shut'); assert.equal(go(0.15, 0, 0.02), 0.15, 'one that stood still waits for his hand'); assert.equal(go(0.15, 2.3, 0.1), 0.15, 'his arm is in its way'); assert.equal(go(0.4, 2.3, 0.02), 0.4, 'far open: not by itself');
  });
  it('the bulldozer has a foothold of its own for each way', () => {
    const p = JSON.parse(run('JSON.stringify(KELO_CAB_IN.dozer)')); assert.ok(p.every(q => q.off && q.off.length === 3)); assert.notDeepEqual(p[0].off, p[0].foot);
  });
});
