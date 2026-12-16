'use strict';
// Where a balloon may set down (js/flight.js flyLandingOk): its basket and a 1 m margin must be dry, gentle and
// flat; the real-size envelope (8.45 m radius, js/gearmodels.js BALLOON_DIM) only has to clear anything taller
// than the basket wall, sampled over its whole footprint. A helicopter still needs its whole rotor disc flat.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const U = 1.6;
function flyContext() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js', 'js/flight.js']);
  runInCtx(ctx, `
    var BALLOON_DIM = { basket: 1.4, wall: 1.1 };
    function renderVehicles3D() {}
    function renderAllUI() {}
    // flat dry ground at y 0, with whatever the test puts on it: { x, z, r, top } (a round thing that tall).
    // Like the real flyTopAt, one top per FLY_CELL cell: the tallest thing reaching into the cell
    globalThis.__things = [];
    getAnalyticalGroundHeight = () => 0;
    flyTopAt = (x, z) => {
      const X = Math.round(x / FLY_CELL) * FLY_CELL, Z = Math.round(z / FLY_CELL) * FLY_CELL, h = FLY_CELL / 2;
      return globalThis.__things.reduce((t, o) => Math.hypot(Math.max(0, Math.abs(o.x - X) - h), Math.max(0, Math.abs(o.z - Z) - h)) <= o.r ? Math.max(t, o.top) : t, 0);
    };
    obstacleClearAt = () => true;
    groundTooSteep = () => false;
    runwayKeepOff = p => p;
    state.vehicles = [{ id: 'bal-1', name: 'A hot-air balloon', x: 0, z: 0 }, { id: 'heli-1', name: 'A helicopter', x: 0, z: 0 }];
    state.riding = null;
    flyRadii['bal-1'] = 8.45 * ${U};   // the real-size envelope's radius, as flyRadiusOf measures it
    flyRadii['heli-1'] = 3.835 * ${U};  // R22 rotor
  `);
  return ctx;
}
// can it set down at (x0, z0) with these things about? (x0, z0 well inside the flying bounds, on dry land)
const X0 = 0, Z0 = -60;
function ok(ctx, id, kind, things) {
  return runInCtx(ctx, `
    globalThis.__things = ${JSON.stringify(things.map(t => ({ ...t, x: X0 + t.x, z: Z0 + t.z })))};
    flyLandingOk(${X0}, ${Z0}, '${kind}', false, state.vehicles.find(v => v.id === '${id}'))
  `);
}

describe('balloon landing: the basket touches down, the envelope clears tall things', () => {
  it('open flat ground passes', () => {
    const ctx = flyContext();
    assert.equal(ok(ctx, 'bal-1', 'balloon', []), true);
  });
  it('a low fence or flower bed under the envelope (lower than the basket wall) is fine', () => {
    const ctx = flyContext();
    assert.equal(ok(ctx, 'bal-1', 'balloon', [{ x: 9, z: 0, r: 1.2, top: 1.2 }]), true);
    assert.equal(ok(ctx, 'bal-1', 'balloon', [{ x: 0, z: 12.5, r: 0.8, top: 1.5 }]), true);
  });
  it('a house, tree or pole anywhere under the envelope is not, even between the rim samples', () => {
    const ctx = flyContext();
    assert.equal(ok(ctx, 'bal-1', 'balloon', [{ x: 9, z: 0, r: 1.5, top: 6 }]), false, 'a house 9 u off');
    // halfway between flyTopDisc's eight rim points and well inside the rim: the old check never looked here
    const a = Math.PI / 8;
    assert.equal(ok(ctx, 'bal-1', 'balloon', [{ x: Math.cos(a) * 7, z: Math.sin(a) * 7, r: 0.3, top: 8 }]), false, 'a pole 7 u off');
  });
  it('the basket needs its own patch flat: a bump right by it stops it', () => {
    const ctx = flyContext();
    assert.equal(ok(ctx, 'bal-1', 'balloon', [{ x: 1.8, z: 0, r: 0.6, top: 1.0 }]), false);
  });
  it('a helicopter still needs its whole rotor disc flat', () => {
    const ctx = flyContext();
    assert.equal(ok(ctx, 'heli-1', 'helicopter', [{ x: 5.5, z: 0, r: 0.8, top: 1.2 }]), false);
    assert.equal(ok(ctx, 'heli-1', 'helicopter', []), true);
  });
  it('the touchdown patch is the basket (1.4 m) plus 1 m round it', () => {
    const ctx = flyContext();
    const rt = runInCtx(ctx, `flyTouchRadius('balloon', 13.52)`);
    assert.ok(Math.abs(rt - (0.7 + 1.0) * U) < 0.01, `touchdown radius ${rt}`);
    assert.equal(runInCtx(ctx, `flyTouchRadius('helicopter', 6.1)`), 6.1);
  });
});
