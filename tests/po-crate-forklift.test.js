'use strict';

// The shop forklift fetches a crate from the Post Office's crate pad (js/forklift.js forkliftFetchPoCrate) from
// the yard side only: in along the yard's middle row from the turning circle, forks west over the pallet spot,
// lift, straight back along the row, then to the hangar. The pad itself (js/cratepad.js, SITE.poCratePad) is the
// buildings machine's (yard B, on main); the test reads its real numbers.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  // (the yard B numbers themselves, js/sitedata.js: aisle z -2.9..3.1, turning circle (37, 0.1) r 3.2)
  globalThis.poCratePadSpot = () => ({ x: SITE.poCratePad.x + SITE.poCratePad.spotDx, z: SITE.poCratePad.z, ry: SITE.poCratePad.ry, y: 0 });
  globalThis.poCratePadTake = () => { const c = state.poCrate; state.poCrate = null; log.push('take'); return c; };
  state.vehicles = [{ id: 'fl', name: 'A forklift', kind: 'forklift', x: 40, z: -16, rotY: 0, charge: 90 }];
  vehicleMeshes.fl = undefined;
  readyToOperate = () => true;
  forkliftChargerShow = () => {}; forkliftAnim = async (ms, fn) => { fn(1); }; forkliftMast = () => {};
  renderAllUI = () => {}; savePersistentBrainState = () => {};
  state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false;
  var log = [], drives = [], reverses = [], mode = 'ok';
  driveVehicle = async (v, target, label, opts) => {
    drives.push({ target: { ...target }, label, opts: opts ? JSON.parse(JSON.stringify(opts)) : null });
    if (mode === 'short' && /Carrying/.test(label)) { v.x = target.x - 20; return false; }
    v.x = target.x + (mode === 'off' ? 1.5 : 0); v.z = target.z;
    if (opts && Number.isFinite(opts.rotY)) v.rotY = opts.rotY;
    return true;
  };
  tripReverse = async (v, to) => { reverses.push({ from: { x: v.x, z: v.z }, to: { ...to } }); v.x = to.x; v.z = to.z; };
`;

describe('Post Office crate: the forklift fetches it from the yard side', () => {
  it('in along the middle row forks west over the pallet, lifts, backs straight out along the row, sets it down in the hangar', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      state.poCrate = { what: 'machine parts', at: 1 };
      const res = await forkliftFetchPoCrate();
      const C = SITE.poCratePad, v = state.vehicles[0], spot = poCratePadSpot();
      return JSON.stringify({ res, drives, reverses, log, crate: state.poCrate, flCrate: v.flCrate || null,
        pallets: (state.workshop.pallets || []).slice(0, 1), C, spot, load: FL_SIZE.load, free: keloIsFree() });
    })()`));
    assert.equal(r.res, true, JSON.stringify(r));
    const [toPad, carry] = r.drives;
    // forks over the pallet spot: the forklift stands FL_SIZE.load east of it, heading west (ry = PI)
    assert.ok(Math.abs(toPad.target.x - (r.spot.x + r.load)) < 1e-6 && Math.abs(toPad.target.z - r.C.z) < 1e-6, JSON.stringify(toPad));
    assert.equal(toPad.opts.rotY, Math.PI);
    // in from the turning circle along the row (the via is on the circle, on the row's centre line)
    assert.ok(Math.hypot(toPad.opts.via.x - r.C.turn.x, toPad.opts.via.z - r.C.turn.z) < r.C.turn.r, JSON.stringify(toPad.opts.via));
    assert.ok(toPad.opts.via.z > r.C.aisle.minZ && toPad.opts.via.z < r.C.aisle.maxZ);
    // the pick pose itself is in the row, clear of the bays either side
    assert.ok(toPad.target.z > r.C.aisle.minZ && toPad.target.z < r.C.aisle.maxZ);
    // straight back east along the row's centre line to the circle
    assert.equal(r.reverses.length, 1);
    const b = r.reverses[0];
    assert.equal(b.from.z, b.to.z);
    assert.ok(b.to.x > b.from.x && b.to.x >= r.C.aisle.maxX, JSON.stringify(b));
    assert.deepEqual(r.log, ['take'], 'taken off the pad once, after the forklift is lined up');
    assert.equal(r.crate, null);
    assert.equal(r.flCrate, null, 'set down, not left on the forks');
    assert.equal(r.pallets[0].what, 'machine parts');
    assert.ok(/Carrying/.test(carry.label));
    assert.equal(r.free, true, 'the run lets go of him at the end');
  });

  it('never lifts a crate it is not lined up with: the crate stays on the pad', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      mode = 'off';
      state.poCrate = { what: 'glass batch', at: 1 };
      const res = await forkliftFetchPoCrate();
      return JSON.stringify({ res, log, crate: state.poCrate, reverses: reverses.length, speech: state.speechBubble });
    })()`));
    assert.equal(r.res, false);
    assert.deepEqual(r.log, []);
    assert.equal(r.crate.what, 'glass batch');
    assert.equal(r.reverses, 0);
    assert.match(r.speech, /couldn't line the forklift up/);
  });

  it('a carry that stops short keeps the crate on the forks; the next run carries it on without going back to the pad', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      mode = 'short';
      state.poCrate = { what: 'maple lumber', at: 1 };
      const first = await forkliftFetchPoCrate();
      const mid = { flCrate: state.vehicles[0].flCrate, crate: state.poCrate, waiting: forkliftPoCrateWaiting() };
      mode = 'ok'; drives.length = 0; log.length = 0;
      const second = await forkliftFetchPoCrate();
      return JSON.stringify({ first, mid, second, drives, log, flCrate: state.vehicles[0].flCrate || null, pallet: state.workshop.pallets[0] });
    })()`));
    assert.equal(r.first, false);
    assert.equal(r.mid.flCrate, 'maple lumber');
    assert.equal(r.mid.crate, null);
    assert.equal(r.mid.waiting, true, 'the crate on the forks still counts as a job');
    assert.equal(r.second, true);
    assert.equal(r.drives.length, 1, 'straight on to the hangar: ' + JSON.stringify(r.drives));
    assert.deepEqual(r.log, []);
    assert.equal(r.flCrate, null);
    assert.equal(r.pallet.what, 'maple lumber');
  });

  it('with no pad in the game (the buildings branch not merged) or nothing waiting, there is no crate job', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      state.vehicles = [{ id: 'fl', name: 'A forklift', kind: 'forklift', x: 40, z: -16, rotY: 0, charge: 90 }];
      const a = forkliftPoCrateWaiting();
      state.poCrate = { what: 'x' };
      const b = typeof poCratePadSpot === 'function' && SITE.poCratePad ? 'pad' : forkliftPoCrateWaiting();
      return JSON.stringify({ a, b });
    })()`));
    assert.equal(r.a, false);
    assert.ok(r.b === false || r.b === 'pad');
  });
});

describe('Post Office crate: getting off after backing out', () => {
  // (he was put from the seat to beside the door in one go after the back-out: state.botPos = boardingSpot(v))
  it('he climbs out along the climb (vehClimbStart out), not set beside the door at once', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      const sets = []; const base = vehClimbStart;
      vehClimbStart = (v, dir, from, to) => { sets.push({ dir, from: { ...from }, to: { ...to }, riding: state.riding }); return base(v, dir, from, to); };
      let bot = state.botPos, jumps = [];
      Object.defineProperty(state, 'botPos', { configurable: true, get: () => bot, set: p => { if (sets.length === 0 && reverses.length && Math.hypot(p.x - bot.x, p.z - bot.z) > 0.5) jumps.push([bot, p]); bot = p; } });
      state.poCrate = { what: 'machine parts', at: 1 };
      const res = await forkliftFetchPoCrate();
      const v = state.vehicles[0];
      return JSON.stringify({ res, sets, jumps });
    })()`));
    assert.equal(r.res, true);
    assert.equal(r.jumps.length, 0, 'no set from the seat to the door: ' + JSON.stringify(r.jumps));
    const out = r.sets.find(s => s.dir === 'out');
    assert.ok(out, JSON.stringify(r.sets));
    assert.equal(out.riding, null, 'climbing out once he is no longer riding');
  });
});
