'use strict';

// BUG-630: the low-loader let the paver down where it could not leave again (the place was so far off that nobody looked), and he walked into its trailer,
// which stood turned to the tractor while its shape on the map was one straight box: it never got home.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const game = () => createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/heavykit.js', 'js/vehicles.js', 'js/machinepark.js', 'js/lowloader.js']);

describe('the low-loader leaves again from where it lets a machine down', () => {
  it('its way home is looked at however far off the place is', async () => {
    const ctx = game();
    runInCtx(ctx, `asked = []; drvCell = () => 0; homeBayFor = () => ({ x: -45, z: -140, rotY: 0 }); llHighEmpty = () => 1; articRoom = () => () => 2;
      articWayJob = (ll, A, from) => from; ways = []; articWayLooked = async plan => { asked.push(plan().x); return ways; };`);
    for (const x of [100, 160, 300]) assert.equal(await runInCtx(ctx, `llWayOut({ id: 'll' }, { x: ${x}, z: -22 }, 0)`), false, `${x}: no way, so it is not taken`);
    assert.equal(JSON.stringify(runInCtx(ctx, 'asked')), '[100,160,300]');
    assert.equal(await runInCtx(ctx, `ways = [{ x: 0, z: 0 }]; llWayOut({ id: 'll' }, { x: 160, z: -22 }, 0)`), true);
  });
});

describe('the low-loader standing with its trailer turned', () => {
  it('in line it is one box as before', () => {
    assert.equal(runInCtx(game(), `llTwoBoxes({ trailerYaw: 0.01 }, 0, 0, 0, -20, 6)`), null);
  });
  it('turned it is tractor and trailer, hinged at the kingpin', () => {
    // (as it stood in the play: at (127.92, -22) heading east, its trailer turned by -0.111, the axles drawn at (112.57, -23.59))
    const [t, r] = JSON.parse(runInCtx(game(), `JSON.stringify(llTwoBoxes({ trailerYaw: -0.111 }, 127.92, -22, 0, -20.4, 6))`));
    assert.ok(Math.abs(t.x + t.hl - 133.92) < 1e-6 && t.z === -22 && t.a === 0, 'the tractor to its nose');
    const at = x => r.z - (x - r.x) * Math.tan(r.a);
    assert.ok(Math.abs(at(112.57) + 23.59) < 0.03, `the trailer's middle runs over its axles: ${at(112.57)}`);
    assert.ok(Math.abs(at(127.92 - 0.96) + 22) < 1e-6, 'and over the kingpin');
    assert.ok(Math.abs(r.x - r.hl * Math.cos(r.a) - (126.96 - 19.44 * Math.cos(0.111))) < 1e-6, 'to its tail');
  });
});

describe('after a haul of his own', () => {
  it('he is as free as he was before it, whichever way it ends', async () => {
    const ctx = game();
    for (const [was, end] of [[false, 'true'], [true, 'true'], [false, '(() => { throw new Error("x"); })()']]) {
      assert.equal(await runInCtx(ctx, `(async () => { state.isPracticing = ${was}; llTransportRun = async () => { state.isPracticing = true; return ${end}; }; try { await lowloaderTransport({ id: 'p' }, { x: 0, z: 0 }, ''); } catch (e) {} return state.isPracticing; })()`), was);
    }
  });
});

describe('a machine let down away from its place', () => {
  it('the rig drives clear first where it has to turn round beside it, not where it only shifts or goes straight on', () => {
    const asks = [[130, 0, true], [130, Math.PI, false], [102, 0, false]];
    for (const [x, rotY, turns] of asks) assert.equal(runInCtx(game(), `llTurnsBeside({ x: ${x}, z: 0, rotY: ${rotY} }, { x: 100, z: 0 })`), turns, `${x} facing ${rotY}`);
  });
});

describe('out of its bay to where it is loaded', () => {
  it('a way that sets off sideways is told from one ahead or back', () => {
    const ctx = game(), at = '{ x: 80.65, z: -164, rotY: -Math.PI / 2 }';   // (the excavator in the Machine Park, facing the street)
    const asks = [['[{ x: 87.4, z: -164 }, { x: 116.7, z: -164 }]', true], ['[{ x: 80.7, z: -150 }, { x: 116.7, z: -150 }]', false], ['[{ x: 80.7, z: -180 }]', false], ['[{ x: 80.7, z: -160 }, { x: 60, z: -160 }]', true]];
    for (const [way, aside] of asks) assert.equal(runInCtx(ctx, `llSetsOffAside(${at}, ${way}, 11.3)`), aside, way);
  });
});

describe('the rig standing along the edge of the planned ground', () => {
  it('he finds the spot at its end where he can cross the edge', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js', 'js/scene.js']);
    // (as it stood when the dozer was to be chained on: its middle at (87.4, -43.3), 14.4 u to either end)
    const q = JSON.parse(runInCtx(ctx, `pointBlocked = (x, z) => Math.abs(x - 87.4) < 2.7 && Math.abs(z + 43.3) < 15; JSON.stringify(pathGridEdge({ x: 91.6, z: -46.3 }))`));
    assert.ok(Math.abs(q.z + 43.3) >= 15 && Math.abs(q.z + 43.3) < 16 && q.x > 87, JSON.stringify(q));
  });
});
