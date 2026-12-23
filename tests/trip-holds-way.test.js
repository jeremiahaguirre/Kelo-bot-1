'use strict';
// A trip under way keeps his walking target: the farm's gate and the trip to the train each set theirs and he went to and fro at the
// gate for 90 s; and a fill-up began in his round before a flight, because only the drive itself counted as one (BUG-306).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
// (js/lawallet.js keeps an interval of its own going: not in the test's process)
const quiet = setInterval; global.setInterval = (...a) => { const t = quiet(...a); t.unref(); return t; };
const make = () => createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js', 'js/lawallet.js', 'js/holds.js']);
const wait = ms => new Promise(r => setTimeout(r, ms));

describe('a trip under way keeps his target', () => {
  it('while he sees to the gate nobody else sets it, and no walk ends at the latch', async () => {
    const c = make();
    runInCtx(c, `var farmGateRt = { busy: true }; state.botPos = { x: 10, z: 0 }; state.targetPos = { x: 10, z: 0.1 }; this.r = [];
      laWalkTo({ x: 90, z: 0 }, 60000).then(v => r.push('la ' + v)); state.targetPos = { x: 10, z: 0.1 }; waitForArrival(400).then(v => r.push('wait ' + v));`);
    await wait(900);
    assert.equal(runInCtx(c, 'JSON.stringify([state.targetPos, r])'), JSON.stringify([{ x: 10, z: 0.1 }, []]));
    runInCtx(c, 'farmGateRt.busy = false;');
    await wait(400);
    assert.equal(runInCtx(c, 'state.targetPos.x'), 90, 'and then he goes on to where he was going');
    runInCtx(c, 'state.botPos = { x: 90, z: 0 };');
    await wait(400);
    assert.ok(runInCtx(c, 'r.includes("la true")'));
  });
  it('a drive holds him from its first step, whatever is asked meanwhile, and lets him go at its end', async () => {
    const c = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(c, 'var end; var driveVehicle = () => new Promise(r => { end = r; }); var flyPlaneCircuit = async () => { throw new Error("no"); };');
    require('node:vm').runInContext(require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/holds.js'), 'utf8'), c);
    assert.equal(runInCtx(c, 'keloIsFree()'), true);
    runInCtx(c, 'this.d = driveVehicle({ id: 1 }); 0');
    assert.equal(runInCtx(c, 'keloIsFree()'), false);
    runInCtx(c, 'end(true)');
    assert.equal(await runInCtx(c, 'd'), true);
    assert.equal(runInCtx(c, 'keloIsFree()'), true);
    await assert.rejects(runInCtx(c, 'flyPlaneCircuit()'));
    assert.equal(runInCtx(c, 'keloDrivesUnderWay'), 0, 'let go too when it fails');
  });
});
