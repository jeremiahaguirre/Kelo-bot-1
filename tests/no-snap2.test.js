'use strict';

// Nothing teleports or snaps: getting in and out of a machine always goes along the climb (js/vehicles.js vehClimbIn,
// vehClimbOut), never straight from the ground to the seat or back. These still set him there in one frame: the trips
// (snowmobile, trailer), the garage hall, the road dozer's tree felling, the airplane, a boat rowed ashore.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  globalThis.setTimeout = f => { Promise.resolve().then(f); return 0; };   // (the sandbox's timers never fire)
  renderAllUI = () => {}; renderVehicles3D = () => {}; savePersistentBrainState = () => {};
  const v = { id: 'v1', name: 'A snowmobile', kind: 'snowmobile', x: 40, z: 60, rotY: 0.3, fuel: 90 };
  state.vehicles = [v]; state.riding = null; vehicleMeshes.v1 = { userData: { seat: { x: 0, z: 0 } }, position: { x: 40, y: 0, z: 60, set() {} }, rotation: { x: 0, y: 0.3, z: 0 }, traverse() {} };
  if (worldObstacles) worldObstacles.length = 0; const spot = boardingSpot(v);
  // the climb finishes at once here; every other set of his place over 0.5 u while climbing is a snap
  const climbs = [], snaps = []; let climbing = false, bot = { ...spot };
  vehWaitClimb = async () => { const c = vehClimb; if (!c) return; climbing = true; climbs.push([c.dir, c.id, c.from, c.to]); state.botPos = { ...c.to }; vehClimb = null; climbing = false; };
  Object.defineProperty(state, 'botPos', { configurable: true, get: () => bot, set: p => { if (!climbing && Math.hypot(p.x - bot.x, p.z - bot.z) > 0.5) snaps.push([{ ...bot }, { ...p }]); bot = p; } });
  keloTween = async (ms, fn) => fn(1); keloWalkUpTo = async () => true; keloAtVehicle = () => true; tripGoTo = async () => true;
`;
const at = (p, x, z) => Math.hypot(p.x - x, p.z - z) < 1e-6;

describe('in and out along the climb, never set there', () => {
  it('a trip: on and off the snowmobile', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      const on = await tripBoard(v, 'x'), seated = { ...state.botPos };
      await tripExitVehicle(v);
      return JSON.stringify({ on, seated, climbs, snaps, off: state.botPos, spot: boardingSpot(v), riding: state.riding });
    })()`));
    assert.equal(r.on, true);
    assert.deepEqual(r.snaps, []);
    assert.deepEqual(r.climbs.map(c => c[0]), ['in', 'out']);
    assert.ok(at(r.seated, 40, 60) && at(r.off, r.spot.x, r.spot.z), JSON.stringify(r));
    assert.equal(r.riding, null);
  });
  it('the garage hall: into the cab and out of it', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      const on = await wnBoard(v); await wnPark(v);
      return JSON.stringify({ on, climbs, snaps, riding: state.riding });
    })()`));
    assert.equal(r.on, true);
    assert.deepEqual(r.snaps, []);
    assert.deepEqual(r.climbs.map(c => c[0]), ['in', 'out']);
    assert.equal(r.riding, null);
  });
  it('the road dozer fells a tree: into its cab and out again', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      await blastFellTree({ group: null }, v, 1, 0);
      return JSON.stringify({ climbs, big: snaps.filter(([a, b]) => Math.hypot(a.x - b.x, a.z - b.z) > 2), riding: state.riding });
    })()`));
    assert.deepEqual(r.climbs.map(c => c[0]), ['in', 'out']);
    assert.deepEqual(r.big, []);
    assert.equal(r.riding, null);
  });
  it('a boat rowed ashore: over the side along the climb', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      v.name = 'A rowboat'; v.kind = 'boat'; waitForArrival = async () => true;
      boatShoreSpots = p => [{ x: 41.5, z: 60, d: 1.5 }]; bot = { x: 40, z: 60 };
      const ok = await boatRowAshore(v);
      return JSON.stringify({ ok, climbs, snaps, off: state.botPos });
    })()`));
    assert.equal(r.ok, true);
    assert.deepEqual(r.snaps, []);
    assert.equal(r.climbs.length, 1);
    assert.ok(at(r.off, 41.5, 60));
  });
  it('the dock: his feet on its boards, from its shore edge to the boat, not in them', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { getIslandGroundHeight = () => -0.15; siteTileHeightAt = () => null; iceFloorAt = () => -Infinity; roadSurfaceTopAt = () => null;
      const none = keloFloorAt(2.2, 8.6); dockGroup = {}; const on = keloFloorAt(2.2, 8.6), edge = keloFloorAt(2.2, 9.9), off = keloFloorAt(2.2, 10.2), side = keloFloorAt(7, 8.6);
      return JSON.stringify({ none, on, edge, off, side }); })()`));
    assert.deepEqual(r, { none: -0.15, on: 0.225, edge: 0.225, off: -0.15, side: -0.15 });
  });
  it('tipped out of the crashed balloon he falls straight down under gravity to where he is, never up', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      state.riding = null; const ground = { x: 0, y: 0.2, z: 0 }, ys = [];
      keloCab.tip = { from: { x: 0.05, y: 2.56, z: 0 }, t: 0, down: 0 };
      let t = 0; const p = { x: 0.05, y: 2.56, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
      while (keloCabTipFrame(p, ground, 1 / 60) && t < 5) { t += 1 / 60; ys.push(p.y); if (keloCab.tip.down) break; }
      return JSON.stringify({ t, ys, end: [p.x, p.y, p.z], req: keloClip.req });
    })()`));
    for (let i = 1; i < r.ys.length; i++) assert.ok(r.ys[i] <= r.ys[i - 1]);
    assert.ok(Math.abs(r.t - Math.sqrt(2 * 2.36 / (9.81 * 1.6))) < 0.03, 'falls 2.36 u in ' + r.t.toFixed(2) + ' s');
    assert.deepEqual(r.end, [0, 0.2, 0]);
    assert.equal(r.req, 'sitGround');
  });
  it('words that only contain a welding word do not have him welding', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify(['Towing the trailer', 'Searching the beach', 'Inspired by the lake', 'I must not forget it', 'Welding the frame', 'Laying the rail', 'Forging a hook', 'An arch of stone'].map(m => { state.moodTitle = m; state.speechBubble = ''; state.customPlaceName = ''; return keloToolWords().welding; }))`));
    assert.deepEqual(r, [false, false, false, false, true, true, true, true]);
  });
});
