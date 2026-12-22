'use strict';
// Long tools at their real length in his hands (js/longtools.js, BUG-79). Before, everything over 0.87 m was shrunk to
// 0.87 m, and standing still a shovel, rake or broom hovered 10-30 cm from his palms.
// Replays the real pose code at 60 fps with box-built tools of the real sizes, standing, walking and working: both palms
// on the handle, the head off the ground while carried and on it while he works, narrow enough for a 0.9 m doorway.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { kelo, THREE, SHOVEL, RAKE, BROOM, ROD, PICK, AXE, SNOW, SKIS } = require('./long-tools-kelo');
const { loadReal } = require('./north-real');
const { createGameContext, runInCtx, loadScript } = require('./harness');

const PUSH = ['A push broom', 1.53, 0.61, 'x', true];

describe('Long tools at their real length, both hands on the handle', () => {
  const run = kelo();
  for (const spec of [SHOVEL, RAKE, BROOM, ROD, PICK, AXE]) for (const act of ['stand', 'walk']) {
    it(`${spec[0]}, ${act}`, () => {
      const r = run(spec, act), at = JSON.stringify(r);
      assert.ok(Math.abs(r.len - spec[1]) < 0.02, `its real length: ${at}`);
      assert.ok(r.l < (spec === RAKE || spec === ROD ? 6 : 3) && r.r < 3, `palms on the handle, cm: ${at}`);   // (carried head up his left hand gives a little)
      if (process.env.SHOW) console.log(spec[0], act, at);
      assert.ok(r.lo > 1, `clear of the ground: ${at}`);
      assert.equal(r.crossed, 0, `his arms never cross: ${at}`);
    });
  }
  it('a shovel bites the ground and is lifted out of it', () => {
    const r = run(SHOVEL, 'work'), at = JSON.stringify(r);
    assert.ok(r.l < 3 && r.r < 3, at);
    assert.ok(r.lo < -3 && r.lo > -20, `the blade goes in a hand's depth: ${at}`);
    assert.ok(r.hi > 25, `and comes up with its load: ${at}`);
  });
  it('through a 0.9 m door: everything within 0.45 m of his middle, and under a 2.13 m head as he stands', () => {
    for (const spec of [SHOVEL, RAKE, SNOW, BROOM, PICK, AXE, SKIS, ROD]) { const r = run(spec, 'walk'); if (process.env.SHOW) console.log('door', spec[0], r.hw, r.top, r.head);  assert.ok(r.hw < 0.445 && r.top < 2.13, `${spec[0]}: ${JSON.stringify(r)}`); assert.ok(r.l < 6 && r.r < 3 && r.lo > 1 && !r.crossed && r.head > 0, `${spec[0]}: ${JSON.stringify(r)}`); }
  });
  it('turning a rake over, from carrying it to raking and back, it never goes through his head or into the ground', () => {
    const r = run(RAKE, 'turns'), at = JSON.stringify(r);
    // (his left hand lets go and takes it again as it goes over; the ball is up to 8 cm wider than his helmet)
    assert.ok(r.head > -9 && r.lo > -12 && r.l < 16 && r.r < 3 && !r.crossed, at);
    assert.ok(r.step < 40, `its head moves on frame by frame, no jump, cm a frame: ${at}`);
  });
  it('setting off from his work and stopping again, at any moment of the stroke, it never whips about', () => {
    // (it was lined up on his two palms while they were still close together: 73 cm in one frame, seen live 2026-12-22)
    for (const spec of [SHOVEL, SNOW, RAKE, BROOM, PUSH, AXE]) { const r = run(spec, 'stops'); if (process.env.SHOW) console.log('stops', spec[0], JSON.stringify(r)); assert.ok(r.step < 32.5 && r.l < 20 && r.r < 20, `${spec[0]}: ${JSON.stringify(r)}`);
      // (its head doesn't dip into the ground on the way, BUG-136: a broom went 47 cm in; a shovel bites 10 cm, that is its work)
      assert.ok(r.lo > (/shovel/.test(spec[0]) ? -12 : -3) && r.head > -18, `${spec[0]}: ${JSON.stringify(r)}`); }
  });
  it('riding he has put it away, and it is back at its full length once he is off', () => {
    const r = run.ride(SHOVEL);
    assert.deepEqual([r.on, r.off, r.jump < 0.12], [false, 1.6, true], JSON.stringify(r));
  });
  it('a rake stays at the ground, both ways', () => {
    const r = run(RAKE, 'work'), at = JSON.stringify(r);
    assert.ok(r.l < 3 && r.r < 3, at);
    assert.ok(r.lo > -12 && r.hi < 15, at);
  });
  it('his arms never cross while he works (BUG-85), and the check does see crossed arms', () => {
    for (const spec of [SHOVEL, RAKE, BROOM, PICK, AXE]) { const r = run(spec, 'work'); assert.equal(r.crossed, 0, `${spec[0]}: ${JSON.stringify(r)}`);
      // (the ball is up to 8 cm wider than his helmet in front; with the axe's handle through his head this read -11)
      assert.ok(r.head > -9 && r.l < (spec === PICK ? 8 : 4), `${spec[0]} clear of his head, both hands on it: ${JSON.stringify(r)}`); }
    assert.ok(run.swapped(SHOVEL) > 100, 'grips handed to the wrong arms are caught');
  });
  it('a pickaxe reaches the ground with both hands on it', () => {
    const r = run(PICK, 'work'), at = JSON.stringify(r);
    assert.ok(r.l < 8 && r.r < 3, at);
    // (its point goes in, straight ahead of him: flat across, as it was, half its 0.69 m head swung 0.65 m out to his side, 4 cm up)
    assert.ok(r.lo < -2 && r.lo > -15 && r.hw < 0.45, at);
  });
  it('a surfboard and a rolled rug (BUG-172): a palm on either side of it, clear of his chest and the ground, narrow enough for a door', () => {
    for (const spec of [['A surfboard', 2.74, 0.57, 'slab', 0.08], ['A rolled rug', 1.6, 0.18, 'slab', 0.18]]) for (const act of ['stand', 'walk']) {
      const r = run(spec, act), at = `${spec[0]}, ${act}: ${JSON.stringify(r)}`;
      if (process.env.SHOW) console.log(at);
      assert.ok(Math.abs(r.len - spec[1]) < 0.02, at);
      assert.ok(r.skin < 5, `his palms on its two faces: ${at}`);
      assert.ok(r.chest < 2, `not in his chest: ${at}`);
      // (the board upright outdoors; indoors, below, it goes under a door's head)
      assert.ok(r.hw < 0.445 && (r.top < 2.13 || spec[0] === 'A surfboard') && r.lo > 1 && !r.crossed, at);
    }
    const r = run(['A surfboard', 2.74, 0.57, 'slab', 0.08], 'walk', true), at = `indoors: ${JSON.stringify(r)}`;
    if (process.env.SHOW) console.log(at);
    // (this board has square corners, a real one's tail is round: 3 cm narrower on either side a hand's width from its end)
    assert.ok(r.top < 2.13 && r.hw < 0.445 && r.skin < 5 && r.chest < 6 && r.lo > 1 && !r.crossed, at);
  });
});

describe('Which things are held that way', () => {
  it('setCarriedObject keeps a long tool at real size, a plank too', () => {
    const { run } = loadReal();
    const held = n => run(`(() => { const m = buildItemModel3D(${JSON.stringify(n)}, { label: false }); const g = keloGroup; keloGroup = null; try { setCarriedObject(m); } finally { keloGroup = g; } carriedObject = null; return [m.scale.x, itemModelSize(m) * m.scale.x / 1.6, keloLongKind(m)]; })()`);
    for (const [n, L] of [['A sturdy shovel', 1.3], ['A landscape rake', 1.695], ['An asphalt rake', 1.858], ['A fishing rod', 2.1], ['A pair of cross-country skis', 1.97], ['A pickaxe', 0.92], ['A snow shovel', 1.64], ['A push broom', 1.34]]) {
      const [s, len, kind] = held(n);
      assert.ok(kind, `${n} is a long tool`);
      assert.equal(s, 1.6, n); assert.ok(Math.abs(len - L) < 0.03, `${n}: ${len} m`);
    }
    for (const n of ['A sand bucket and spade', 'Ski boots', 'A tool rack', 'Shovel, pickaxe and rake']) assert.equal(held(n)[2], null, n);
    // (a plank and a pipe at their real length, held at two points; a crowbar drawn at a display size at the real one's: BUG-172)
    for (const n of ['Pine planks', 'Cedar boards']) { const [s, len, kind] = held(n); assert.equal(kind, 'bar', n); assert.equal(s, 1.6, n); assert.ok(len > 1.8, `${n}: ${len} m`); }
    const c = held('A crowbar'); assert.equal(c[2], null); assert.ok(Math.abs(c[1] * c[0] / 1.6 - 0.76) < 0.02 || Math.abs(c[1] - 0.76) < 0.02, String(c));
  });
});

describe('Setting a long tool down', () => {
  it('a broom does not bend over his hands, and a pickaxe is laid down flat on the ground', () => {
    const { run } = loadReal();
    const r = run(`(() => { const out = {}; for (const n of ['A broom', 'A pickaxe']) { const m = buildItemModel3D(n, { label: false }); lifeSize(m); out[n] = { long: keloLongKind(m), soft: typeof softPrepare === 'function' && Boolean(softPrepare(m)) };
      const d = keloHandoffDownPlan(m, {}); out[n].lay = d; } return out; })()`);
    assert.equal(r['A broom'].soft, false); assert.equal(r['A pickaxe'].lay, true, JSON.stringify(r)); assert.equal(r['A broom'].lay, false, 'its model lies along x already');
  });
});

describe('The e-scooter', () => {
  it('its two grips are for the arm on their own side (keloLeftArm hangs at his -x, js/gearmodels.js)', () => {
    const { run } = loadReal();
    const [l, r] = run(`(() => { const m = electricScooterModel(); m.updateMatrixWorld(true); const at = o => m.worldToLocal(o.getWorldPosition(new THREE.Vector3())).z; return [at(m.userData.gripL), at(m.userData.gripR)]; })()`);
    // (he faces the model's +x, so his own +x is its -z; the model is built small and scaled up in the world)
    assert.ok(l > 0.05 && r < -0.05, `grips at z ${l} and ${r}`);
  });
});
