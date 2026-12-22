'use strict';
// The tracked screen (js/quarryplant.js, a Powerscreen Chieftain 2100X: 18.7 m x 3.0 m x 3.47 m in transport) folds
// its side conveyors back along the frame for the road (quarryScreenFold): measured, folded it is no wider than the
// real machine's 3.0 m transport width (it goes on the low-loader), and out to work it reaches the stackers again.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
const loadBundle = () => { const ctx = createGameContext(['js/quarryplant.js'], { THREE: require('three') }); return { run: c => runInCtx(ctx, c) }; };

const MEASURE = k => `(() => {
  const m = quarryScreenModel(); quarryScreenFold(m, ${k}); m.updateMatrixWorld(true);
  const b = new THREE.Box3();
  m.traverse(o => { if (o.isMesh && o.visible) { o.geometry.computeBoundingBox(); const q = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); b.union(q); } });
  const U = QP_U, r = n => Math.round(n * 1000) / 1000;
  return JSON.stringify({ len: r((b.max.x - b.min.x) / U), w: r((b.max.z - b.min.z) / U), h: r(b.max.y / U), low: r(b.min.y / U), folded: m.userData.folded,
    parts: ['conv_tail', 'conv_mid', 'conv_fines'].map(n => !!(m.userData[n] && m.userData[n].isObject3D)) });
})()`;

describe('the screen plant folds for the road', () => {
  it('has its three conveyors as moving parts', () => {
    const { run } = loadBundle();
    assert.deepEqual(JSON.parse(run(MEASURE(0))).parts, [true, true, true]);
  });
  // (the screen box is let down for the road: at its 0.3 rad working tilt it stood 4.23 m high, 22% over the real
  // machine's 3.47 m transport height)
  it('folded: no wider than 3.0 m, no longer than 18.7 m, and 3.47 m high within 5% (Chieftain 2100X in transport)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(MEASURE(1)));
    assert.equal(r.folded, 1);
    assert.ok(r.w <= 3.0 + 0.01, 'width ' + r.w);
    assert.ok(r.len <= 18.7, 'length ' + r.len);
    assert.ok(Math.abs(r.h - 3.47) <= 0.05 * 3.47 && r.h <= 3.47 + 0.01, 'height ' + r.h);
    assert.ok(Math.abs(r.low) < 0.01, 'stands on its tracks: ' + r.low);
  });
  it('out to work: the side conveyors reach out over 10 m across (the stackers are fed from their ends)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(MEASURE(0)));
    assert.ok(r.w > 10 && r.w < 10.6, 'width ' + r.w);
  });
  it('part way, it is between the two', () => {
    const { run } = loadBundle();
    const a = JSON.parse(run(MEASURE(0))).w, h = JSON.parse(run(MEASURE(0.5))).w, f = JSON.parse(run(MEASURE(1))).w;
    assert.ok(h < a && h > f, [a, h, f].join());
    const ha = JSON.parse(run(MEASURE(0))).h, hh = JSON.parse(run(MEASURE(0.5))).h;
    assert.ok(hh < ha && hh > JSON.parse(run(MEASURE(1))).h, 'the box comes down smoothly: ' + [ha, hh].join());
  });
});

// Working the fold (js/quarrymachines.js qmFold): he stands at the panel facing the machine and says what he does. It
// set state.botAction before, a field nothing reads (BUG-41: no pose ever showed, and the field was saved for nothing).
describe('folding the screen at its panel', () => {
  it('faces the machine, says so, and sets no unread field', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/quarrymachines.js'], { THREE: require('three'), agendaRegisterKind: () => {}, keloEveryFrame: () => {} });
    const r = await runInCtx(ctx, `(async () => {
      const v = { id: 's', kind: 'screenplant', x: 10, z: -50, rotY: 0, qpFold: 1 };
      state.riding = null; state.botPos = { x: v.x - 4 + 3.4 * 0, z: v.z + 3.4 }; state.botRotY = 0;
      llGo = async p => { state.botPos = { x: p.x, z: p.z }; };
      driveGameMs = (() => { let t = 0; return () => (t += 2000); })(); keloNextFrame = () => Promise.resolve();
      renderAllUI = () => {}; savePersistentBrainState = () => {};
      const ok = await qmFold(v, 0);
      const face = Math.atan2(v.x - state.botPos.x, v.z - state.botPos.z);
      return JSON.stringify({ ok, fold: v.qpFold, botAction: 'botAction' in state, faceErr: Math.abs(Math.atan2(Math.sin(state.botRotY - face), Math.cos(state.botRotY - face))), mood: state.moodTitle });
    })()`);
    const o = JSON.parse(r);
    assert.equal(o.ok, true); assert.equal(o.fold, 0);
    assert.equal(o.botAction, false, 'state.botAction is read by nothing');
    assert.ok(o.faceErr < 1e-6, 'facing the machine: ' + o.faceErr);
    assert.match(o.mood, /conveyors out/);
  });
});
