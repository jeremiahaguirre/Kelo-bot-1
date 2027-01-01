'use strict';
// The hauls on the low-loader end where they should: the quarry's topsoil berms past the route grid are looked at before a way is laid there (BUG-362),
// a crawler does not spin to and fro at the grid's edge, a machine in the machine park gets a loading place (BUG-283)
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const play = body => { const { run } = loadBundle(); return JSON.parse(run(`(() => { ${body} })()`)); };

describe('hauls on the low-loader', () => {
  const rig = `worldObstacles.length = 0; drvBadGround = () => false; const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader' }; vehicleMeshes.rig = { userData: {} };
    const go = (from, goal) => { let q; const j = articRouteJob(V, LL_ARTIC, from, goal); do q = j.next(); while (!q.done); return q.value; };`;
  it('past the route grid what is drawn is looked at along the way, and the way goes round it', () => {
    const r = play(`${rig} const heap = { x: -200, z: -164 }, seen = []; solid.pass = 2;
      const near = p => Math.hypot(p.x - heap.x, p.z - heap.z) < 12; let made = false;
      vsLookAt = pts => { for (const p of pts) { seen.push(p.x); if (!made && near(p)) { made = true; vsMap.ver++; } } };
      llDrawnNear = (v, x, z, rad) => made && Math.hypot(x - heap.x, z - heap.z) < rad;
      const p = go({ x: -150, z: -164, h: -Math.PI / 2 }, { x: -250, z: -164, h: -Math.PI / 2 });
      return JSON.stringify({ n: p.length, tight: Boolean(p.tight), made, off: Math.min(...p.map(q => Math.hypot(q.x - heap.x, q.z - heap.z))), out: seen.every(x => x < PATH_MIN_X) });`);
    assert.ok(r.made, 'nobody looked'); assert.ok(r.n > 0); assert.equal(r.tight, false); assert.ok(r.off > 2.6, `past the heap: ${r.off}`); assert.ok(r.out);
  });
  it('a crawler whose corner was just ticked off does not turn to that corner', () => {
    const r = play(`let spun = 0; manSpinTo = () => { spun++; return true; }; drvRoom = () => false; drvMoversAhead = () => null; segmentClear = () => true;
      drvRiding = () => ({ tracked: true, half: 2.2, len: 9, kind: 'excavator', turnR: 3 }); state.riding = 'e'; const p = { x: 86.2, z: -157.9 }, m = { heading: 1.69, speed: 0 };
      currentPath = [{ x: 87.4, z: -161 }, { x: 112.4, z: -161 }]; state.targetPos = { x: 112.4, z: -161 };
      const s = drvStep(m, 1.1, p, 3.3, 1 / 30); return JSON.stringify({ spun, left: currentPath.length, s });`);
    assert.equal(r.left, 1); assert.equal(r.spun, 0); assert.equal(r.s.hold, false);
  });
  it('a machine on the deck goes on by low-loader however near it is, any other one drives the last 60 u itself', () => {
    const r = play(`const v = { id: 'e', kind: 'excavator', name: 'A KX308 excavator', x: 0, z: 0 }, a = llTransportWanted(v, { x: 30, z: 0 }), b = llTransportWanted(Object.assign(v, { llHaul: { onLowloader: 'rig' } }), { x: 30, z: 0 });
      const own = () => llTransportWanted(v, { x: 30, z: 0 }, { ownPower: true }), c = own(); llHauling = 'e'; const d = own(); llHauling = null; delete v.llHaul.onLowloader; return JSON.stringify([a, b, c, d, own()]);`);
    // (c: wanted there on its own tracks, it is let down first all the same, BUG-817; d: the haul's own short drives, up the ramps and off them)
    assert.deepEqual(r, [false, true, true, false, false]);
  });
  it('BUG-818: no place to unload whose last straight leads past the fuel trailer by a hair: it is in no list of obstacles; one clear of it is as good as ever', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { worldObstacles.length = 0; openGroundAt = () => true; llOffRunway = () => true; llRunLevel = () => true; llRunClear = () => true; llHighWith = () => 3; inTownNoVehicles = () => false; obstacleClearAt = () => true; state.vehicles = [];
      const ll = { id: 'L', kind: 'lowloader', name: 'A low-loader', x: 0, z: 0, rotY: 0 }, foot = { x: -40, z: -150 }, n = () => llUnloadPoses(ll, foot, 5, [0], 24, true, null).length, o = [];
      fuelDepotBowser = null; o.push(n()); const q = llUnloadPoses(ll, foot, 5, [0], 24, true, null)[0], at = (k, side) => ({ position: { x: q.w.x + (q.d.x - q.w.x) * k, z: q.w.z + side }, rotation: { y: 0 } });
      for (const [k, side] of [[0.5, 0], [0.5, 3.4], [0.5, 9], [-2, 0]]) { fuelDepotBowser = at(k, side); o.push(n()); } return JSON.stringify(o); })()`));
    assert.deepEqual(r, [1, 0, 0, 1, 1]);
  });
  it('no way twice as wide as the rig: one that its whole body fits along is taken', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { worldObstacles.length = 0; const widths = []; openGroundAt = () => true; llOffRunway = () => true; drvBadGround = () => false; llRunClear = () => true; keloNextFrame = async () => {};
      parkBody = () => ({ len: 9, cx: 0, half: 2 }); articRouteSlow = async (v, A) => { widths.push(A.planWidth); return A.planWidth > LL_ARTIC.planWidth + 0.1 ? [] : [{ x: 0, z: 0 }]; };
      const p = await llLoadPlace({ id: 'p', kind: 'paver', name: 'A paver', x: 8, z: -101, rotY: 0 }, { id: 'rig', x: -5, z: -84, rotY: 0, kind: 'lowloader', name: 'A low-loader' }, { x: 72, z: -60 });
      return JSON.stringify({ found: Boolean(p), wide: widths[0] > widths[widths.length - 1] }); })()`));
    assert.deepEqual(r, { found: true, wide: true });
  });
});
describe('the telescope', () => {
  it('is not pulled out through what stands before the tractor: it stays as far out as it got, and says so', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { let t = 0; const ll = { id: 'rig', kind: 'lowloader', name: 'A low-loader', x: 0, z: 0, rotY: 0 }; state.botPos = { x: 0, z: 0 };
      llGo = async () => true; vehClimbIn = async () => {}; vehClimbOut = async () => {}; boardingSpot = () => ({ x: 0, z: 0 }); setTimeout = f => { f(); return 0; }; savePersistentBrainState = () => {}; drvNote = () => {}; renderAllUI = () => {};
      keloClock = () => { const t0 = t; return () => t - t0; }; keloNextFrame = async () => { t += 200; };
      vsMayMove = (v, to) => to.x > 4 ? { name: 'A pickup truck' } : null; const held = await llTelescope(ll, 6, null), out = { held, ext: llExt(ll), x: ll.x, said: state.speechBubble };
      vsMayMove = () => null; out.after = await llTelescope(ll, 6, null); out.ext2 = llExt(ll); return JSON.stringify(out); })()`));
    assert.equal(r.held, false); assert.ok(r.x > 3 && r.x <= 4.01, 'the tractor at ' + r.x); assert.ok(Math.abs(r.ext * 1.6 - r.x) < 0.02); assert.match(r.said, /can't go on here/); assert.equal(r.after, true); assert.equal(r.ext2, 6);
  });
});
