'use strict';
// js/lowloader.js: the low-loader's own ways are clear of what is drawn (street lamps and trees are in no list of obstacles), and clear for the
// whole rig: driven along them its nose swings out and its trailer cuts in. The excavator's haul ended at a lamp, and at the Workshop's corner.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const play = body => { const { run } = loadBundle(); return JSON.parse(run(`(() => { worldObstacles.length = 0; drvBadGround = () => false; const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader' }; vehicleMeshes.rig = { userData: {} };
  const go = (from, goal, o) => { let q; const j = articRouteJob(V, LL_ARTIC, from, goal, o); do q = j.next(); while (!q.done); return q.value; };
  const whole = (from, pts, clear) => { let q; const j = articBodyClear(V, LL_ARTIC, from, pts, clear); do q = j.next(); while (!q.done); return q.value; }; ${body} })()`)); };

describe('the low-loader plans for all of itself, round all that is there', () => {
  it('goes round a lamp that is drawn and in no list', () => {
    const r = play(`const from = { x: -40, z: -60, h: Math.PI / 2 }, goal = { x: 60, z: -60, h: Math.PI / 2 }, off = pts => Math.min(...pts.map(p => Math.hypot(p.x - 10, p.z + 60)));
      const a = go(from, goal); llDrawnNear = (v, x, z, r) => Math.hypot(x - 10, z + 60) < r; const b = go(from, goal); return JSON.stringify([off(a), b.length, off(b), Boolean(b.tight)]);`);
    assert.ok(r[0] < 4.1, `straight over it: ${r[0]}`); assert.ok(r[1] > 0); assert.ok(r[2] > 2.6, `past it: ${r[2]}`); assert.equal(r[3], false);
  });
  it('a post beside a bend, clear of the line itself, is met by the trailer that cuts in', () => {
    const r = play(`const R = 27.6, pts = []; for (let a = 1 / R; a < 2.2; a += 1 / R) pts.push({ x: R * Math.sin(a), z: -R * Math.cos(a), h: Math.PI / 2 - a });
      const from = { x: 0, z: -R, h: Math.PI / 2 }, at = d => { const p = { x: (R - d) * Math.sin(1.3), z: -(R - d) * Math.cos(1.3) }; return (x, z) => Math.hypot(x - p.x, z - p.z) > LL_ROUND; };
      return JSON.stringify([whole(from, pts, () => true), whole(from, pts, at(5)), whole(from, pts, at(12))]);`);
    assert.deepEqual(r, [true, false, true]);
  });
  it('where nothing fits the whole rig, the way whose line is clear is still taken, and marked', () => {
    const r = play(`articBodyClear = function* () { return false; }; const p = go({ x: -40, z: -60, h: Math.PI / 2 }, { x: 60, z: -60, h: Math.PI / 2 }); return JSON.stringify([p.length > 0, p.tight]);`);
    assert.deepEqual(r, [true, true]);
  });
});
describe('on its planned curve', () => {
  it('it steers by the curve itself: a rig 2 u beside it comes back onto it and stays, turning no tighter than it can', () => {
    const r = play(`const R = 27.6, way = []; for (let a = 0; a < 4; a += 1 / R) way.push({ x: R * Math.sin(a), z: -R * Math.cos(a), h: Math.PI / 2 - a });
      const W = { pts: way, i: 0 }, p = { x: 0, z: -R - 2 }, m = { heading: Math.PI / 2, speed: 6 }, off = []; let rate = 0;
      for (let s = 0; s < 420; s++) { const want = Math.max(-6 / 24, Math.min(6 / 24, 2.5 * drvArticTrack(W, p, m))); rate += Math.max(-0.05, Math.min(0.05, want - rate)); m.heading += rate / 30; p.x += Math.sin(m.heading) * 0.2; p.z += Math.cos(m.heading) * 0.2; off.push(Math.abs(Math.hypot(p.x, p.z) - R)); }
      return JSON.stringify([off[0], Math.max(...off), Math.max(...off.slice(300)), W.i]);`);
    assert.ok(r[0] > 1.8 && r[1] < 2.6, String(r)); assert.ok(r[2] < 0.4, `still ${r[2]} beside it`); assert.ok(r[3] > 60);
  });
});
