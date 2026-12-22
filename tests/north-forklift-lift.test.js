'use strict';

// The forklift on the north building's upper floors (js/forklift.js forkliftNorthUpperPlan, js/workshopnorth.js
// northFloorObstacles/northFloorOn): the loaded truck fits in the 20 t lift's car with the 0.5-unit margin at
// the back of the car, every upper P/D pallet keeps that margin from the machine it serves (its real
// footprint), and the floor test keeps the truck off the stair, the open shaft and the walls.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building: the forklift up the freight lift', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const B = NORTH_BUILDING, on4 = northFloorOn(4), L = B.lift, S = B.stair, car = northLiftCar();
    const at = (x, z) => on4(B.x + x, B.z + z);
    return JSON.stringify({ B: { x: B.x, z: B.z, w: B.w, d: B.d }, L, car, FL_SIZE, FL_MARGIN,
      obst: northFloorObstacles(4), cw: northLiftCounterweight(),
      pds: northBuildingPD().filter(p => p.floor > 1),
      m4: northMachinesOn(4).map(m => ({ key: m.key, at: m.at, size: m.size })),
      on: { carMid: at(car.cx, L.z), stairMid: at(S.x, S.z), behindCar: at(L.x - L.w / 2 + 0.2, L.z), shaftWallN: at(L.x, L.z - L.d / 2 + 0.05),
        middle: at(4.65, 0), nearWestWall: at(-B.w / 2 + 0.5, 0), outside: at(B.w / 2 + 1, 0) } });
  })()`));
  const { FL_SIZE: F, FL_MARGIN: M, car, B } = r;
  const boxGap = (o, x0, x1, z0, z1) => {
    const dx = Math.max(o.x - o.hw - x1, 0, x0 - (o.x + o.hw)), dz = Math.max(o.z - o.hd - z1, 0, z0 - (o.z + o.hd));
    return Math.hypot(dx, dz);
  };

  it('the loaded truck fits in the car: 0.5 off the back, its counterweight end inside the opening', () => {
    const len = F.load + F.loadHalf.x - F.back;
    assert.ok(len + M <= car.w, `truck with pallet ${len.toFixed(2)} + margin ${M} in a ${car.w.toFixed(2)}-unit car`);
    assert.ok(2 * F.halfW + 2 * M <= car.d, 'and across it');
    assert.ok(Math.abs(r.cw.x - B.x - (r.L.x - r.L.w / 2 + r.L.cw / 2)) < 1e-9 && r.cw.hw * 2 === r.L.cw, 'the counterweight screen at the back');
  });

  it('upstairs the floor is the deck and the car: not the stair, the shaft behind the car, the walls', () => {
    assert.deepEqual(r.on, { carMid: true, stairMid: false, behindCar: false, shaftWallN: false, middle: true, nearWestWall: false, outside: false });
  });

  it('every floor-4 machine is in the obstacles by its real footprint; shaft walls, counterweight, stair, columns too', () => {
    r.m4.forEach(m => assert.ok(r.obst.some(o => o.hw && Math.abs(o.x - B.x - m.at.x) < 1e-9 && Math.abs(o.z - B.z - m.at.z) < 1e-9
      && Math.abs(o.hw * 2 - m.size.d) < 1e-9 && Math.abs(o.hd * 2 - m.size.w) < 1e-9), m.key));
    ['the lift shaft wall', 'the back of the lift car', 'the stair', 'a column'].forEach(w => assert.ok(r.obst.some(o => o.flWhat === w), w));
    assert.equal(r.obst.filter(o => o.flWhat === 'the lift shaft wall').length, 2);
  });

  it('each upper P/D pallet keeps 0.5 off every machine and is on the deck', () => {
    assert.ok(r.pds.length >= 9, `${r.pds.length} upper P/D points`);
    r.pds.forEach(p => {
      const x = B.x + p.x, z = B.z + p.z, hx = F.loadHalf.x, hz = F.loadHalf.z;
      r.obst.filter(o => o.hw && /^the /.test(o.flWhat) && !/lift|stair/.test(o.flWhat)).forEach(o => {
        const g = boxGap(o, x - hx, x + hx, z - hz, z + hz);
        assert.ok(g >= M - 1e-9, `P/D ${p.key}: ${g.toFixed(2)} from ${o.flWhat}`);
      });
    });
  });

  // The planner's quick test upstairs (js/forklift.js flClearCells, flHullOnCells; northFloorOn's box, disk
  // and deck): it must give the same answer as the full samples for every pose, loaded or not, at any heading.
  it('the clear-cell quick test gives the same answer as the full samples on floor 4', () => {
    const q = JSON.parse(run(`(() => {
      const B = NORTH_BUILDING, S = WORKSHOP_SITE, on = northFloorOn(4), plain = (x, z) => on(x, z);
      const fast = flWorldPrep(northFloorObstacles(4)), slow = flWorldPrep(northFloorObstacles(4));
      let seed = 7, same = 0, diff = [], hits = 0, quick = 0;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let n = 0; n < 4000; n++) {
        const p = { x: B.x - S.x + (rnd() - 0.5) * B.w, z: B.z - S.z + (rnd() - 0.5) * B.d, ry: n % 3 ? Math.round(rnd() * 4) * Math.PI / 2 : rnd() * 2 * Math.PI }, loaded = rnd() < 0.5;
        const a = forkliftWorldHit(p, fast, loaded, on), b = forkliftWorldHit(p, slow, loaded, plain);
        if (!a === !b) same++; else diff.push({ p, loaded, a, b });
        if (b) hits++;
      }
      const cells = flClearCells(fast, on), tiles = [...cells.tiles.values()];
      return JSON.stringify({ same, diff: diff.slice(0, 3), hits, clearCells: tiles.reduce((t, x) => t + x.ok.reduce((a, v) => a + v, 0), 0), allCells: cells.nx * cells.nz });
    })()`));
    assert.deepEqual(q.diff, [], JSON.stringify(q.diff));
    assert.equal(q.same, 4000);
    assert.ok(q.hits > 400 && q.hits < 3600, `${q.hits} of the poses hit something (both kinds are tried)`);
    assert.ok(q.clearCells > q.allCells / 4, `${q.clearCells} of ${q.allCells} cells clear`);
  });

  // The same quick test on the Workshop's own floor (js/forklift.js flFloorCellsGet, used by forkliftPoseHit) and on
  // the paved ground outside (flPaved's disk and box): the same answer as with the quick tests turned off.
  it('the Workshop floor and paved-ground quick tests give the same answers as the full samples', () => {
    const q = JSON.parse(run(`(() => {
      const base = flPrep(wsObstacles(1)), world = flWorldPrep(typeof worldObstacles !== 'undefined' ? worldObstacles : []);
      flOnFloor({ x: 0, z: 0 });
      const R = flFloorRects, x0 = Math.min(...R.map(r => r[0])), x1 = Math.max(...R.map(r => r[1])), z0 = Math.min(...R.map(r => r[2])), z1 = Math.max(...R.map(r => r[3]));
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const poses = [];
      for (let n = 0; n < 3000; n++) poses.push({ p: { x: x0 + rnd() * (x1 - x0), z: z0 + rnd() * (z1 - z0), ry: n % 3 ? Math.round(rnd() * 4) * Math.PI / 2 : rnd() * 2 * Math.PI }, loaded: rnd() < 0.5 });
      const ask = () => poses.map(({ p, loaded }) => [!!forkliftPoseHit(p, base, loaded), !!forkliftWorldHit(p, world, loaded)]);
      const fast = ask(), keep = flHullOnCells, keepCell = flCellOk;
      flHullOnCells = () => false; flCellOk = () => false;
      const slow = ask();
      flHullOnCells = keep; flCellOk = keepCell;
      const diff = [];
      fast.forEach((a, k) => { if (a[0] !== slow[k][0] || a[1] !== slow[k][1]) diff.push({ pose: poses[k], fast: a, slow: slow[k] }); });
      return JSON.stringify({ diff: diff.slice(0, 3), shopHits: slow.filter(a => a[0]).length, paved: slow.filter(a => !a[1]).length, cells: [...flFloorCellsGet().tiles.values()].reduce((t, x) => t + x.ok.reduce((a, v) => a + v, 0), 0) });
    })()`));
    assert.deepEqual(q.diff, [], JSON.stringify(q.diff));
    assert.ok(q.shopHits > 300 && q.shopHits < 2700, `${q.shopHits} of 3000 poses hit something in the Workshop (both kinds are tried)`);
    assert.ok(q.paved > 100, `${q.paved} poses clear outside`);
    assert.ok(q.cells > 10000, `${q.cells} clear floor cells`);
  });
});

// Every floor-4 P/D can be reached by the forklift: out of the lift car with the pallet, forks first to the P/D,
// backed off, and back into the car empty (js/forklift.js forkliftLeg on northFloorOn/northFloorObstacles, as
// forkliftNorthUpperPlan plans it). The east row starts 1.7 units off the span's south end so the truck can turn
// in front of the first machine (js/workshopnorth.js NORTH_ROWS inset).
describe('north building: the forklift reaches every upper-floor P/D (floors 2 to 4)', () => {
  const { ctx, run } = loadBundle();
  ctx.setTimeout = setTimeout;
  it('each P/D is planned there and back from the lift car', async () => {
    await run(`(async () => {
      const S = WORKSHOP_SITE, B = NORTH_BUILDING, L = B.lift, car = northLiftCar(), out = [];
      const inCar = loaded => flSnap({ x: B.x + car.x0 + FL_MARGIN + (loaded ? FL_SIZE.load + FL_SIZE.loadHalf.x : FL_SIZE.forkTip) + 0.13 - S.x, z: B.z + L.z - S.z }, Math.PI);
      for (const pd of northBuildingPD().filter(p => p.floor >= 2)) {
        const up = (loaded, extra = []) => { const prep = flWorldPrep([...northFloorObstacles(pd.floor), ...extra]), on = northFloorOn(pd.floor); return q => forkliftWorldHit(q, prep, loaded, on); };
        const pw = northBuildingToWorld(pd.x, pd.z), drop = flPoseForLoad({ x: pw.x - S.x, z: pw.z - S.z }, pd.ry), at = flLoadAt(drop);
        const there = await forkliftLeg(null, inCar(true), drop, [], true, up(true));
        const off = there.fail ? null : forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, [], false, up(false));
        const back = !off || off.fail ? null : await forkliftLeg(null, off.poses[off.poses.length - 1], inCar(false), [], false, up(false, [{ x: S.x + at.x, z: S.z + at.z, r: FL_SIZE.loadHalf.x }]));
        out.push({ key: pd.key, floor: pd.floor, there: there.fail || 'ok', off: off ? off.fail || 'ok' : '-', back: back ? back.fail || 'ok' : '-' });
      }
      globalThis.__pdLegs = JSON.stringify(out);
    })()`);
    const legs = JSON.parse(ctx.__pdLegs);
    assert.equal(legs.length, 16);
    assert.deepEqual([2, 3, 4].map(f => legs.filter(l => l.floor === f).map(l => l.key).sort().join()), ['E1,E2,E3,E4,P1,P2,P3,P4,P5,P6', 'E5,W1', 'R1,R2,R3,R4']);
    legs.forEach(l => assert.deepEqual([l.there, l.off, l.back], ['ok', 'ok', 'ok'], `P/D ${l.key}: ${JSON.stringify(l)}`));
  });
});
