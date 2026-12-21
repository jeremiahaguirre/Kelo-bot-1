'use strict';
// A real jump (js/motion.js keloJumpPlan/keloJumpAt/keloJumpLayer, js/kelo-clips.js keloJumpPose): a ballistic arc at
// real human numbers, feet that leave the ground and meet it again where it is drawn, nothing that snaps in a frame
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

const U = 1.6;
function ctxWithMotion() {
  const ctx = createGameContext([]);
  loadScript(ctx, 'js/motion.js');
  return ctx;
}
// The whole jump sampled at 60 fps: root positions (units), dips, phases
function sample(ctx, from, to, fps = 60) {
  return JSON.parse(runInCtx(ctx, `(() => {
    const P = keloJumpPlan(${JSON.stringify(from)}, ${JSON.stringify(to)}), out = [];
    for (let t = 0; t <= P.t6 + 1e-9; t += 1 / ${fps}) { const S = keloJumpAt(P, t); out.push({ t, x: S.x, y: S.y, z: S.z, dip: S.dip, air: S.air, phase: S.phase }); }
    out.push(Object.assign({ t: P.t6 + 0.01 }, keloJumpAt(P, P.t6 + 0.01)));
    return JSON.stringify({ P, out });
  })()`));
}

describe('Jump: real human height and length', () => {
  it('a 1 m hop: hips 25-45 cm above the ground at the top, in the air 0.4-0.65 s, lands 1 m on', () => {
    const { P, out } = sample(ctxWithMotion(), { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: U });
    const top = Math.max(...out.map(s => s.y)) / U;
    assert.ok(top >= 0.25 && top <= 0.45, `apex ${top} m`);
    assert.ok(P.T >= 0.4 && P.T <= 0.65, `flight ${P.T} s`);
    const end = out[out.length - 1];
    assert.ok(Math.abs(end.z - U) < 1e-9 && Math.abs(end.x) < 1e-9, `lands at ${end.x},${end.z}`);
    assert.equal(end.phase, 'done');
  });
  it('the longest hop is 1.5 m with its top no higher than 45 cm', () => {
    const { P } = sample(ctxWithMotion(), { x: 0, y: 0, z: 0 }, { x: 1.5 * U, y: 0, z: 0 });
    assert.ok(P.apex <= 0.45 + 1e-9, `apex ${P.apex}`);
    assert.ok(Math.abs(P.len - 1.5) < 1e-9);
  });
  it('a hop straight up stays on the spot', () => {
    const { out } = sample(ctxWithMotion(), { x: 3, y: 0.2, z: 4 }, { x: 3, y: 0.2, z: 4 });
    assert.ok(out.every(s => Math.abs(s.x - 3) < 1e-9 && Math.abs(s.z - 4) < 1e-9));
    assert.ok(Math.max(...out.map(s => s.y)) - 0.2 >= 0.25 * U - 0.005, 'a 25 cm hop (sampled at 60 fps)');
  });
});

describe('Jump: the ground under his feet', () => {
  it('up a 15 cm curb: in the air only while above both ends, and he touches down exactly on the curb top', () => {
    const y1 = 0.15 * U;
    const { P, out } = sample(ctxWithMotion(), { x: 0, y: 0, z: 0 }, { x: 0, y: y1, z: 0.8 * U });
    const touch = out.find(s => s.phase === 'absorb');
    assert.ok(Math.abs(touch.y - y1) < 0.01 * U, `on the curb within 1 cm: ${(touch.y - y1) / U * 100} cm`);
    assert.ok(out.filter(s => s.air).every(s => s.y >= -1e-9), 'never below where he took off');
    // the arc reaches the curb's height at its very end exactly (gravity, not a lerp)
    const yEnd = (P.vy * P.T - 9.81 * P.T * P.T / 2) * U;
    assert.ok(Math.abs(yEnd - y1) < 1e-6, `arc ends at ${yEnd}, curb ${y1}`);
  });
  it('down a curb: lands on the lower ground', () => {
    const { out } = sample(ctxWithMotion(), { x: 0, y: 0.24, z: 0 }, { x: 0, y: 0, z: 1.2 });
    assert.ok(Math.abs(out.find(s => s.phase === 'absorb').y) < 0.016);
    assert.ok(Math.abs(out[out.length - 1].y) < 1e-9);
  });
});

describe('Jump: no snaps', () => {
  it('at 60 fps no frame moves his root more than a running step (≤ 7 cm), nor his hips up or down more than 7 cm', () => {
    for (const to of [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: U }, { x: 1.5 * U, y: 0, z: 0 }, { x: 0, y: 0.15 * U, z: 0.8 * U }]) {
      const { out } = sample(ctxWithMotion(), { x: 0, y: 0, z: 0 }, to);
      for (let i = 1; i < out.length; i++) {
        const a = out[i - 1], b = out[i];
        const flat = Math.hypot(b.x - a.x, b.z - a.z) / U, hipA = (a.air ? a.y : a.y - a.dip), hipB = (b.air ? b.y : b.y - b.dip);
        assert.ok(flat <= 0.07, `flat ${flat} m at ${b.t} (${b.phase}) to ${JSON.stringify(to)}`);
        assert.ok(Math.abs(hipB - hipA) / U <= 0.07, `vertical ${(hipB - hipA) / U} m at ${b.t} (${b.phase})`);
      }
    }
  });
  it('take-off: his hips are rising at the arc\'s own speed as his feet leave (no kink); touchdown: still falling as he gives', () => {
    const ctx = ctxWithMotion();
    const r = JSON.parse(runInCtx(ctx, `(() => { const P = keloJumpPlan({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1.6 }), e = 1e-4;
      const h = t => { const S = keloJumpAt(P, t); return S.air ? S.y : S.y - S.dip; };
      return JSON.stringify({ up0: (h(P.t2) - h(P.t2 - e)) / e, up1: (h(P.t2 + e) - h(P.t2)) / e, dn0: (h(P.t3) - h(P.t3 - e)) / e, dn1: (h(P.t3 + e) - h(P.t3)) / e }); })()`));
    assert.ok(Math.abs(r.up0 - r.up1) / Math.abs(r.up1) < 0.02, JSON.stringify(r));
    assert.ok(Math.abs(r.dn0 - r.dn1) / Math.abs(r.dn1) < 0.02, JSON.stringify(r));
  });
  it('a hop too long (2 m) or onto a step over 50 cm is refused, not stretched', async () => {
    const ctx = ctxWithMotion();
    runInCtx(ctx, `var state = { botPos: { x: 0, z: 0 }, botRotY: 0 }; function keloFloorAt() { return 0; }`);
    assert.equal(await runInCtx(ctx, `keloJumpTo({ x: 0, z: 3.2 })`), false);
    assert.equal(await runInCtx(ctx, `keloJumpTo({ x: 0, z: 1, y: 0.9 })`), false);
    assert.equal(runInCtx(ctx, `keloJump.on`), false);
  });
});

describe('Jump: he does it (home and LA), and the walkers wait', () => {
  // keloJumpLayer every frame on a stand-in keloGroup, as js/kelo-clips.js calls it from finishKeloPose
  function run(ctx, setup, to) {
    runInCtx(ctx, `${setup}; keloGroup = { position: { x: 0, y: 0, z: 0 } };`);   // (top level: the code under test sees them)
    return JSON.parse(runInCtx(ctx, `(() => {
      let res = null; keloJumpTo(${JSON.stringify(to)}).then(v => { res = v; });
      const frames = [], src = keloJumpSource();
      for (let i = 0; i < 200 && keloJump.on; i++) {
        keloGroup.position.x = src.pos.x; keloGroup.position.z = src.pos.z; keloGroup.position.y = src.y();   // the walker's placement
        const out = { lift: 0 }; ['l', 'r'].forEach(s => ['LegX', 'KneeX', 'FootX', 'ArmX', 'ElbowX'].forEach(c => { out[s + c] = 0; })); out.bodyX = out.headX = 0;
        keloJumpLayer(out, 1 / 60);
        frames.push({ x: keloGroup.position.x, z: keloGroup.position.z, y: keloGroup.position.y + out.lift, hold: keloJumpBusy(), knee: out.lKneeX || 0, arm: out.lArmX || 0 });
      }
      return JSON.stringify({ frames, end: { x: src.pos.x, z: src.pos.z }, on: keloJump.on });
    })()`));
  }
  it('at home: his own position moves through the hop and he ends on the landing spot', () => {
    const ctx = ctxWithMotion();
    const r = run(ctx, `var state = { botPos: { x: 2, z: 2 }, botRotY: 0 }; globalThis.state = state; function keloFloorAt() { return 0.3; }`, { x: 2, z: 2 + U });
    assert.equal(r.on, false);
    assert.ok(Math.abs(r.end.z - (2 + U)) < 1e-9);
    assert.ok(r.frames.slice(0, -1).every(f => f.hold), 'the walkers hold for the whole jump (let go on its last frame)');
    const top = Math.max(...r.frames.map(f => f.y));
    assert.ok(top - 0.3 >= 0.25 * U, `top ${top}`);
    assert.ok(Math.abs(r.frames[r.frames.length - 1].y - 0.3) < 1e-9, 'stands on the ground at the end');
  });
  it('in LA: the walk\'s position (indoorTrip.pos) moves, and his knees bend and arms swing', () => {
    const ctx = ctxWithMotion();
    // the jump's body from js/kelo-clips.js (the rest of that file needs the whole rig)
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/kelo-clips.js'), 'utf8');
    runInCtx(ctx, src.slice(src.indexOf('function keloJumpKeys(')));
    const r = run(ctx, `var state = { botPos: { x: 0, z: 0 } }; globalThis.state = state; var KELO_THIGH = 0.672, KELO_SHIN = 0.65;
      var indoorTrip = { active: true, pos: { x: 12000, y: 0.24, z: 5 }, rotY: 0 }; globalThis.indoorTrip = indoorTrip;`, { x: 12000, z: 5 + 1.2, y: 0.24 });
    assert.ok(Math.abs(r.end.z - 6.2) < 1e-9);
    assert.ok(Math.max(...r.frames.map(f => f.knee)) > 0.4, 'knees bend to push off and to land');
    assert.ok(Math.max(...r.frames.map(f => f.arm)) > 0.4 && Math.min(...r.frames.map(f => f.arm)) < -0.8, 'arms back, then forward');
  });
});

describe('Jump: asked in chat, and on a route', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  it('"jump" / "can you jump?" / "hop over there" ask for a real jump, at once; "don\'t jump" and remarks do not', () => {
    const ctx = { console, state: {}, keloIsFree: () => true, keloJumpAsk: () => true, keloJumpCanNow: () => true };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'conversation.js'), 'utf8'), ctx);
    for (const m of ['jump', 'Kelo, jump!', 'can you jump?', 'hop over there', 'please jump'])
      assert.equal(vm.runInContext(`(parseChatActionRequest(${JSON.stringify(m)}) || {}).label`, ctx), 'Jumping', m);
    assert.equal(vm.runInContext(`parseChatActionRequest('jump').now`, ctx), true);
    for (const m of ['don\'t jump', 'I saw a frog jump', 'never hop on the road'])
      assert.notEqual(vm.runInContext(`(parseChatActionRequest(${JSON.stringify(m)}) || {}).label`, ctx), 'Jumping', m);
  });
  it('an LA walk with a point marked `jump`: he walks to the take-off, jumps to it, walks on', async () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var LA_BUILDERS = []; function laOnReady() {} var indoorTrip = { active: true, pos: { x: 0, y: 0.24, z: 0 } };`);
    loadScript(ctx, 'js/latrip.js');
    runInCtx(ctx, `globalThis.log = []; tripWalk = async pts => { log.push('walk ' + pts.map(p => p.z).join(',')); const l = pts[pts.length - 1]; Object.assign(indoorTrip.pos, l); };
      keloJumpTo = async to => { log.push('jump ' + to.z + ' y' + to.y); Object.assign(indoorTrip.pos, to); return true; };`);
    await runInCtx(ctx, `laWalk([{ x: 0, z: 2 }, { x: 0, z: 3 }, { x: 0, z: 4.4, y: 0.48, jump: true }, { x: 0, z: 8, y: 0.48 }])`);
    assert.deepEqual(JSON.parse(runInCtx(ctx, `JSON.stringify(log)`)), ['walk 2,3', 'jump 4.4 y0.48', 'walk 8']);
  });
});

describe('Jump: an activity starting mid-jump does not lift him off the arc', () => {
  it('a lift another pose wrote this frame is replaced, not added to (live: the brain went to "cyber" mid-jump, 22 cm off)', () => {
    const ctx = ctxWithMotion();
    runInCtx(ctx, `var state = { botPos: { x: 0, z: 0 }, botRotY: 0 }; function keloFloorAt() { return 0; }; keloGroup = { position: { x: 0, y: 0, z: 0 } };`);
    const r = JSON.parse(runInCtx(ctx, `(() => { keloJumpTo(null); const rows = [];
      for (let i = 0; i < 120 && keloJump.on; i++) { keloGroup.position.y = 0.2; const out = { lift: 0.17 }; keloJumpLayer(out, 1 / 60);
        if (keloJump.last) rows.push(Math.abs(keloGroup.position.y + out.lift - (keloJump.last.air ? keloJump.last.y : keloJump.last.y - keloJump.last.dip))); }
      return JSON.stringify(Math.max(...rows)); })()`));
    assert.ok(r < 1e-9, `off the arc by ${r}`);
  });
});

describe('Jump: only from a plain stand at home', () => {
  it('refused while the scene holds him in a pose (sitting on the shore stones: live, 18 cm off the arc)', async () => {
    const ctx = ctxWithMotion();
    runInCtx(ctx, `var state = { botPos: { x: 0, z: 0 }, botRotY: 0, microPose: 'sit_shore' }; function keloFloorAt() { return 0; }`);
    assert.equal(await runInCtx(ctx, `keloJumpTo(null)`), false);
    runInCtx(ctx, `state.microPose = 'normal'; keloJumpTo(null);`);
    assert.equal(runInCtx(ctx, `keloJump.on`), true);
  });
});

// The feet from the pose alone (no IK): the root's place plus the leg's own reach (hip angle legX, knee kneeX;
// a negative angle swings the leg forward). The IK lets go in the air and takes hold on the ground, so if the pose
// already has the feet where they stand, nothing snaps at take-off or touchdown (live: 16-17 cm in one frame).
describe('Jump: feet stay where they stand through the push and the landing', () => {
  const feet = (fromZ, toZ) => {
    const ctx = ctxWithMotion();
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/kelo-clips.js'), 'utf8');
    runInCtx(ctx, `var KELO_THIGH = 0.44, KELO_SHIN = 0.45;`);
    runInCtx(ctx, src.slice(src.indexOf('function keloJumpKeys(')));
    return JSON.parse(runInCtx(ctx, `(() => {
      const P = keloJumpPlan({ x: 0, y: 0, z: ${fromZ} }, { x: 0, y: 0, z: ${toZ} }), rows = [];
      for (let t = 0; t <= P.t6 + 1e-9; t += 1 / 60) {
        const S = keloJumpAt(P, t), out = { lift: 0 };
        ['l', 'r'].forEach(s => ['LegX', 'KneeX', 'FootX', 'ArmX', 'ElbowX'].forEach(c => { out[s + c] = 0; })); out.bodyX = out.headX = 0;
        keloJumpPose(out, S, P, t);
        const fwd = -KELO_THIGH * Math.sin(out.lLegX) - KELO_SHIN * Math.sin(out.lLegX + out.lKneeX);
        rows.push({ t, phase: S.phase, air: S.air, foot: S.z + fwd });
      }
      return JSON.stringify({ P, rows });
    })()`));
  };
  for (const [name, len] of [['a 1 m hop', 1], ['the longest hop (1.5 m)', 1.5]]) {
    it(`${name}: the feet hold their spot in the push and from touchdown on, and move under 3 cm a frame across take-off and touchdown`, () => {
      const { rows } = feet(0, len * U);
      const push = rows.filter(r => r.phase === 'push'), absorb = rows.filter(r => r.phase === 'absorb');
      const span = a => Math.max(...a.map(r => r.foot)) - Math.min(...a.map(r => r.foot));
      assert.ok(span(push) / U < 0.01, `feet slid ${(span(push) / U * 100).toFixed(1)} cm in the push`);
      assert.ok(span(absorb) / U < 0.01, `feet slid ${(span(absorb) / U * 100).toFixed(1)} cm in the absorb`);
      const iOff = rows.findIndex(r => r.air), iOn = rows.findIndex((r, i) => i > iOff && !r.air);
      for (const i of [iOff, iOn]) {
        const step = Math.abs(rows[i].foot - rows[i - 1].foot) / U;
        assert.ok(step < 0.03, `${(step * 100).toFixed(1)} cm in the frame at ${rows[i].phase}`);
      }
      // after the landing the feet end under him where he stands
      assert.ok(Math.abs(rows[rows.length - 1].foot - len * U) / U < 0.01);
    });
  }
});
