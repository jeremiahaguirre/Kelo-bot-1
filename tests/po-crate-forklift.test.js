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
  var log = [], drives = [], reverses = [], mode = 'ok', skew = { z: 0, h: 0 };
  driveVehicle = async (v, target, label, opts) => {
    drives.push({ target: { ...target }, label, opts: opts ? JSON.parse(JSON.stringify(opts)) : null });
    if (mode === 'short' && /Carrying/.test(label)) { v.x = target.x - 20; return false; }
    v.x = target.x; v.z = target.z + (mode === 'off' ? 2.5 : 0);   // (off: too far off the row to steer in)
    if (opts && Number.isFinite(opts.rotY)) v.rotY = opts.rotY + skew.h;
    if (opts && opts.stayIn) { v.z += skew.z; state.riding = v.id; state.ridingMode = 'land'; state.botPos = { x: v.x, z: v.z }; state.botRotY = v.rotY + Math.PI / 2; }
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
    // lined up on the row further out, heading west (ry = PI), then straight in: forks over the pallet spot when it
    // lifts, the forklift FL_SIZE.load east of it
    assert.ok(Math.abs(r.reverses[0].from.x - (r.spot.x + r.load)) < 1e-6, JSON.stringify(r.reverses));
    assert.equal(toPad.opts.stayIn, true);
    assert.ok(toPad.target.x > r.spot.x + r.load + 3 && Math.abs(toPad.target.z - r.C.z) < 1e-6, JSON.stringify(toPad));
    assert.equal(toPad.opts.rotY, Math.PI);
    // in from the turning circle along the row (the via is on the circle, on the row's centre line)
    assert.ok(Math.hypot(toPad.opts.via.x - r.C.turn.x, toPad.opts.via.z - r.C.turn.z) < r.C.turn.r, JSON.stringify(toPad.opts.via));
    assert.ok(toPad.opts.via.z > r.C.aisle.minZ && toPad.opts.via.z < r.C.aisle.maxZ);
    // the pick pose itself is in the row, clear of the bays either side
    assert.ok(toPad.target.z > r.C.aisle.minZ && toPad.target.z < r.C.aisle.maxZ);
    // straight back east along the row's centre line to the circle
    // (then once more, out from under it in the hangar)
    assert.equal(r.reverses.length, 2);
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
    assert.deepEqual(r.drives.map(d => /Carrying/.test(d.label) ? 'carry' : /charger/.test(d.label) ? 'home' : d.label), ['carry', 'home'], 'straight on to the hangar, then home: ' + JSON.stringify(r.drives));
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

describe('Post Office crate: lining up (BUG-73)', () => {
  // (it was sent straight to the pick pose, whose forks are in the crate: no manoeuvre could be planned there and it
  // stopped 0.21 rad off its line, live 2 of 2)
  it('the line-up pose is clear of the crate\'s collider with the walking margin and a cell, still inside the row', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      state.poCrate = { what: 'machine parts', at: 1 };
      await forkliftFetchPoCrate();
      const S = poCratePadSpot(), b = poCrateFootprintObstacles(PO_CRATE_FILE, S.x, S.z, 0, {});
      return JSON.stringify({ t: drives[0].target, east: Math.max(...b.map(o => o.x + o.hw)), tip: FL_SIZE.forkTip, back: FL_SIZE.back, half: FL_SIZE.halfW, grow: KELO_RADIUS + PATH_MARGIN + PATH_CELL, A: SITE.poCratePad.aisle });
    })()`));
    assert.ok(r.t.x - r.tip > r.east + r.grow, JSON.stringify(r));
    assert.ok(r.t.x - r.back < r.A.maxX && r.t.z - r.half > r.A.minZ, JSON.stringify(r));
  });
  it('a line-up a little off is steered onto the line: no step over 0.2 u, no sharper turn than its circle, dead straight under the crate', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const to = { x: 20, z: -1.2, ry: Math.PI }, out = [];
      for (const [dz, dh] of [[0, 0], [0.5, 0.08], [-0.5, 0.08], [0.5, -0.08], [-0.4, -0.15]]) {
        const from = { x: 20 + FL_PAD_LINE_UP, z: -1.2 + dz, ry: Math.PI + dh }, p = forkliftCreepPoses(from, to);
        if (!p) { out.push({ dz, dh, none: true }); continue; }
        let step = 0, bend = 0;
        for (let i = 1; i < p.length; i++) { const A = flAxle(p[i - 1]), B = flAxle(p[i]), d = Math.hypot(A.x - B.x, A.z - B.z); step = Math.max(step, Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)); bend = Math.max(bend, Math.abs(p[i].ry - p[i - 1].ry) / d); }
        const a = p[0], z = p[p.length - 1], ins = p.filter(q => q.x < 20 + FL_CREEP_STRAIGHT - 0.1);
        out.push({ dz, dh, step, bend, start: Math.hypot(a.x - from.x, a.z - from.z) + Math.abs(a.ry - from.ry), end: Math.hypot(z.x - to.x, z.z - to.z) + Math.abs(z.ry - to.ry), straight: Math.max(...ins.map(q => Math.abs(q.ry - to.ry) + Math.abs(q.z - to.z))) });
      }
      return { out, far: forkliftCreepPoses({ x: 25, z: 3, ry: Math.PI }, to), across: forkliftCreepPoses({ x: 25, z: -1.2, ry: 0 }, to), R: FL_CREEP_R };
    })())`));
    for (const o of r.out) {
      assert.ok(!o.none, JSON.stringify(o));
      assert.ok(o.step < 0.2 && o.bend <= 1 / r.R + 0.02 && o.start < 1e-6 && o.end < 1e-6 && o.straight < 1e-6, JSON.stringify(o));
    }
    assert.equal(r.far, null); assert.equal(r.across, null);
  });
  it('left across its line by the road ride, it turns about its front axle first, then goes in: no jump, dead straight at the end', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const to = { x: 20, z: -1.2, ry: Math.PI };
      return [1.7, -1.44, 2.9].map(dh => {
        const from = { x: 20 + FL_PAD_LINE_UP, z: -1.4, ry: Math.PI + dh }, a = flAxle(from), p = flTurnIn(from, to);
        if (!p) return { dh, none: true };
        let step = 0, turn = 0; for (let i = 1; i < p.length; i++) { const A = flAxle(p[i - 1]), B = flAxle(p[i]); step = Math.max(step, Math.hypot(A.x - B.x, A.z - B.z)); turn = Math.max(turn, Math.abs(p[i].ry - p[i - 1].ry)); }
        const z = p[p.length - 1], still = p.filter(q => Math.abs(Math.sin((q.ry - to.ry) / 2)) > 0.2).every(q => { const A = flAxle(q); return Math.hypot(A.x - a.x, A.z - a.z) < 1e-6; });
        return { dh, step, turn, still, end: Math.hypot(z.x - to.x, z.z - to.z) + Math.abs(Math.sin((z.ry - to.ry) / 2)), start: Math.hypot(p[0].x - from.x, p[0].z - from.z) };
      });
    })())`));
    for (const o of r) assert.ok(!o.none && o.still && o.step < 0.2 && o.turn < 0.09 && o.end < 1e-6 && o.start < 1e-6, JSON.stringify(o));
  });
  it('lined up 0.4 u and 0.08 rad off, it still lifts the crate in line', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      skew = { z: 0.4, h: -0.08 }; let at = null; const take = poCratePadTake; poCratePadTake = () => { const v = state.vehicles[0]; at = [v.z - poCratePadSpot().z, Math.abs(v.rotY - Math.PI)]; return take(); };
      state.poCrate = { what: 'machine parts', at: 1 };
      const res = await forkliftFetchPoCrate();
      return JSON.stringify({ res, at, riding: state.riding });
    })()`));
    assert.equal(r.res, true);
    assert.ok(Math.abs(r.at[0]) < 1e-6 && r.at[1] < 1e-6, JSON.stringify(r));
    assert.equal(r.riding, null);
  });
  it('driven up but too far off to steer in: he gets off, nothing lifted', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      skew = { z: 2.5, h: 0 };
      state.poCrate = { what: 'machine parts', at: 1 };
      const res = await forkliftFetchPoCrate();
      return JSON.stringify({ res, log, riding: state.riding, crate: !!state.poCrate });
    })()`));
    assert.deepEqual(r, { res: false, log: [], riding: null, crate: true });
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
