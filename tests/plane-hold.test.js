'use strict';

// Pushing his airplane by hand (js/assembly.js walkToPlaneTail, from fix/std-no-snap): when he can't get behind the tail
// (the hangar's back wall), he takes hold a little closer in or to one side, keeps that hold for the whole push, and is never
// put at a spot he could not walk to.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

it('a blocked tail: the next hold he can walk to, kept for the push; none at all: the plane stays put', async () => {
  const { ctx, run } = loadBundle();
  await run(`(async () => {
    renderAllUI = () => {};
    const v = { id: 'p1', x: 0, z: 0, rotY: 0 }, tried = [];
    // (a wall 5 units behind the plane's middle)
    keloGoTo = async p => { tried.push([+p.x.toFixed(2), +p.z.toFixed(2)]); if (p.x < -5) return false; state.botPos = { x: p.x, z: p.z }; return true; };
    state.botPos = { x: 10, z: 10 };
    const ok = await walkToPlaneTail(v), at = { ...state.botPos };
    v.x = 1; holdPlaneTail(v);
    const moved = Math.hypot(state.botPos.x - at.x - 1, state.botPos.z - at.z);
    keloGoTo = async () => false; state.botPos = { x: 10, z: 10 };
    const none = await walkToPlaneTail(v), stays = { ...state.botPos };
    globalThis.__r = JSON.stringify({ ok, at, tried: tried.length, moved, none, stays });
  })()`);
  const r = JSON.parse(ctx.__r);
  assert.equal(r.ok, true);
  assert.ok(r.at.x >= -5 && r.tried > 1, JSON.stringify(r));
  assert.ok(r.moved < 1e-6, 'he moves with the plane, no jump to another hold');
  assert.equal(r.none, false);
  assert.deepEqual(r.stays, { x: 10, z: 10 });
});
