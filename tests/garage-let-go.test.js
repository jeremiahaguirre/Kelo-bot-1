'use strict';

// An interrupted tire or brake job: the wheel or rotor in his hands is set down (js/garage.js garageLetGo,
// run from runMachineJob's finally as the plan's cleanup), never left in his hands
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
  // (only the carrying helpers: the whole file registers machines whose models other files build)
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'garage.js'), 'utf8');
  const from = src.indexOf('function garageCanCarry'), to = src.indexOf('// Which service a job is');
  assert.ok(from > 0 && to > from);
  runInCtx(ctx, src.slice(from, to));
  runInCtx(ctx, `
    var keloGroup = new THREE.Group(); keloGroup.position.set(10, 5, 20); keloGroup.rotation.y = 0;
    var carriedObject = null, __set = [];
    function setCarriedObject(o, ms, opts) { __set.push({ o, opts }); carriedObject = o; if (!o && opts && opts.placed) opts.placed(null); }
    async function keloHandoffSettled() {}
    function keloHandoffDispose() {}
    var workshopTrip = { vehicle: null };
  `);
  return ctx;
}

describe('garage: a job stopped part way sets the wheel down', () => {
  it('a wheel in his hands, no car beside him: set down on the floor in front of him', async () => {
    const ctx = setup();
    runInCtx(ctx, `var __w = new THREE.Group(); __w.userData.garagePart = true; carriedObject = new THREE.Group(); carriedObject.add(__w);`);
    assert.equal(await runInCtx(ctx, 'garageLetGo()'), true);
    assert.equal(runInCtx(ctx, 'carriedObject'), null);
    const to = runInCtx(ctx, '__set[__set.length - 1].opts.to');
    assert.ok(Math.abs(to.z - 20.45) < 1e-6 && Math.abs(to.x - 10) < 1e-6 && to.y === 5, JSON.stringify(to));
  });

  it('something else in his hands is left alone', async () => {
    const ctx = setup();
    runInCtx(ctx, `carriedObject = new THREE.Group();`);
    assert.equal(await runInCtx(ctx, 'garageLetGo()'), false);
    assert.notEqual(runInCtx(ctx, 'carriedObject'), null);
  });

  it('the garage plan carries it as its clean-up, and the job runner runs it in its finally', () => {
    const fs = require('fs'), path = require('path');
    const g = fs.readFileSync(path.join(__dirname, '..', 'js', 'garage.js'), 'utf8');
    const m = fs.readFileSync(path.join(__dirname, '..', 'js', 'machines.js'), 'utf8');
    assert.match(g, /cleanup: garageLetGo/);
    assert.match(m, /finally \{[\s\S]{0,400}plan\.cleanup\) \{ try \{ await plan\.cleanup\(\)/);
  });

  it('garageTake marks the copy in his hands as a garage part', async () => {
    const ctx = setup();
    runInCtx(ctx, `var __m = new THREE.Group(); __m.clone = () => { const c = new THREE.Group(); c.userData = { kind: 'wheel' }; return c; };`);
    assert.equal(await runInCtx(ctx, 'garageTake(__m, { x: 1, y: 2, z: 3 })'), true);
    assert.equal(runInCtx(ctx, 'carriedObject.userData.garagePart'), true);
    assert.equal(runInCtx(ctx, 'carriedObject.userData.kind'), 'wheel');
  });
});
