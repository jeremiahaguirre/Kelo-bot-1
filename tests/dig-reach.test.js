'use strict';

// BUG-494: the excavator stood 3.5 u from the middle of its dirt pile, a track on the stones; its bucket comes down 6.4 u off.
// BUG-496: digs where no low-loader lets it down: it stayed chained on the deck for good.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const game = files => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/mining.js', 'js/vehicles.js', ...files]);
  runInCtx(ctx, `renderAllUI = () => {}; renderVehicles3D = () => {}; ex = { id: 'x', name: 'A KX308 excavator', kind: 'excavator', x: 200, z: 0, rotY: 0 }; state.vehicles.push(ex);`);
  return ctx;
};

describe('the excavator at its dirt pile', () => {
  it('stands as far off as its bucket reaches, nothing of it on the stones', () => {
    const ctx = game([]);
    const r = runInCtx(ctx, `(() => {
      vehicleMeshes.x = { isObject3D: true }; vsBoxes = () => ({ out: [{ x: 0.4, z: 0, ux: 1, uz: 0, hl: 2.75, hw: 1.84 }] });
      drvSize = () => ({ len: 11.2, half: 2.07, cx: 3.26 });
      const site = { x: 0, z: 0, dirt: 5 }, pile = { x: 4.2, z: 0.8 }, ok = digClearOfPile(ex, site, pile), at = (d, h) => ok(pile.x + d, pile.z, h);
      return { gap: digBodyGap(ex, 0, 0, 0, { x: 5, z: 0 }), old: at(3.5, 0), beside: at(DIG_REACH, 0), facing: at(DIG_REACH, -Math.PI / 2) };
    })()`);
    assert.ok(Math.abs(r.gap - (5 - 1.84)) < 1e-6, `gap ${r.gap}`);
    assert.deepEqual([r.old, r.beside, r.facing], [false, true, true]);
  });
  it('a new pile is ground no machine drives on, out to its toe', () => {
    const ctx = game(['js/scene.js', 'js/driving.js']);
    const r = runInCtx(ctx, `(() => {
      getAnalyticalGroundHeight = () => 0; const before = drvTerrainKeyNow();
      state.digSites = [{ id: 'd', x: -34, z: -60, depth: 2, dirt: 5 }]; const p = pileOffset(state.digSites[0]), R = pileShape(state.digSites[0]).r;
      drvGround.h = new Float64Array((PATH_COLS + 2) * (PATH_ROWS + 2)); const g = new Uint8Array(PATH_COLS * PATH_ROWS); drvTerrainCells(g, 0, PATH_ROWS - 1, 0, PATH_COLS - 1);
      return { changed: before !== drvTerrainKeyNow(), toe: g[drvCell(p.x + R - 0.6, p.z)], off: g[drvCell(p.x + R + 1.2, p.z)] };
    })()`);
    assert.deepEqual({ ...r }, { changed: true, toe: 1, off: 0 });
  });
});

describe('a dig the low-loader does not get to', () => {
  const setup = drop => {
    const ctx = game([]);
    runInCtx(ctx, `went = []; driveVehicle = async (v, t, l, o) => { went.push([t.x, t.z, Boolean(o && o.ownPower)]); return true; };
      lowloaderFor = () => ({ id: 'll' }); llTransportWanted = () => true; llTracksOn = async () => true; llDropsNear = (ll, v, at) => [{ ...at, r: 0 }, { x: 30, z: -60, r: 20 }];
      llUnloadSpot = async (ll, v, l) => (${drop}).includes(l[0].x) ? l[0] : null;`);
    return ctx;
  };
  it('it is let down at the nearest place there is, and tracks on from there by itself', async () => {
    const ctx = setup('[30]');
    assert.equal(await runInCtx(ctx, `digBringExcavator(ex, { x: 20, z: -40 }, {})`), true);
    assert.equal(JSON.stringify(runInCtx(ctx, 'went')), '[[30,-60,false],[20,-40,true]]');
  });
  it('none: it is not loaded at all, and he picks no dig there again', async () => {
    const ctx = setup('[]');
    assert.equal(await runInCtx(ctx, `digBringExcavator(ex, { x: 20, z: -40 }, {})`), false);
    assert.equal(runInCtx(ctx, 'went.length'), 0);
    assert.deepEqual([runInCtx(ctx, 'digRigShut(22, -36)'), runInCtx(ctx, 'digRigShut(-40, -36)')], [true, false]);
  });
});

describe('the e-scooter where he cannot ride it off the spot (BUG-499)', () => {
  const ride = async (kind, frees) => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js']);
    return runInCtx(ctx, `(async () => {
      let rides = 0, wheeled = 0; const v = { id: 's', name: 'x', kind: '${kind}', x: 44.5, z: 1.5 };
      vehWaitClimbedOut = async () => {}; scooterWheelFree = async q => { wheeled++; if (!${frees}) return false; q.x -= 3; return true; };
      driveVehicleRun = async (q, t) => { rides++; if (q.x > 43) return false; q.x = t.x; q.z = t.z; return true; };
      return [await driveVehicle(v, { x: 21, z: 8 }, ''), rides, wheeled, vehDriveRunning];
    })()`);
  };
  it('he wheels it out by hand and rides on; not the other vehicles, and not for ever', async () => {
    assert.deepEqual([...await ride('scooter', true)], [true, 2, 1, null]);
    assert.deepEqual([...await ride('scooter', false)], [false, 1, 1, null]);
    assert.deepEqual([...await ride('truck', true)], [false, 1, 0, null]);
  });
});
