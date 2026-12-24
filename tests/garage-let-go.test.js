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
    assert.match(g, /cleanup: \(\) => \{ oilEnd\(\); trackEnd\(\); return garageLetGo\(\); \}/);
    assert.match(m, /finally \{[\s\S]{0,400}plan\.cleanup\) \{ try \{ await plan\.cleanup\(\)/);
  });

  it('garageTake marks the copy in his hands as a garage part', async () => {
    const ctx = setup();
    runInCtx(ctx, `var __m = new THREE.Group(); __m.clone = () => { const c = new THREE.Group(); c.userData = { kind: 'wheel' }; return c; };`);
    assert.equal(await runInCtx(ctx, 'garageTake(__m, { x: 1, y: 2, z: 3 })'), true);
    assert.equal(runInCtx(ctx, 'carriedObject.userData.garagePart'), true);
    assert.equal(runInCtx(ctx, 'carriedObject.userData.kind'), 'wheel');
  });
  it('a wheel low down (against the bead-breaker pad): he squats and leans to it before his hands take it, then stands', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      var KELO_SHOULDER = { x: 0.2, y: 1.2, z: 0 }, __poses = [], __log = [];
      var indoorTrip = { active: true, pos: { x: 10, y: 5, z: 20 }, pose: null, crouchTarget: 0 };
      function reachPose(h, out) { __poses.push([h, out]); indoorTrip.crouchTarget = 0.3; }
      async function tripPause() { if (indoorTrip.pose) indoorTrip.pose(); __log.push(['pause', indoorTrip.crouchTarget]); }
      const __s0 = setCarriedObject; setCarriedObject = (o, ms, opts) => { __log.push(['take', indoorTrip.crouchTarget]); return __s0(o, ms, opts); };
      // (a point 0.6 above his feet, 0.6 in front of him; one at his chest)
      var __low = { x: 10, y: 5.6, z: 20.6 }, __high = { x: 10, y: 6.4, z: 20.6 };
      var __m = new THREE.Group(); __m.clone = () => new THREE.Group();`);
    assert.equal(await runInCtx(ctx, 'garageTake(__m, __low)'), true);
    const poses = runInCtx(ctx, '__poses'), log = runInCtx(ctx, '__log');
    assert.ok(poses.length > 0, 'bent down');
    assert.ok(Math.abs(poses[0][0] - 0.6) < 1e-6, `hands where the hand-off puts them: ${poses[0][0]}`);
    assert.ok(Math.abs(poses[0][1] - 0.6) < 1e-6, 'leaning out to it');
    const take = log.findIndex(e => e[0] === 'take');
    assert.ok(take > 0 && log[take][1] === 0.3, 'squatting as his hands take it');
    assert.equal(runInCtx(ctx, 'indoorTrip.crouchTarget'), 0, 'stood up after');
    assert.equal(runInCtx(ctx, 'indoorTrip.pose'), null);
    // something at his chest: no squat
    runInCtx(ctx, '__poses.length = 0; carriedObject = null;');
    assert.equal(await runInCtx(ctx, 'garageTake(__m, __high)'), true);
    assert.equal(runInCtx(ctx, '__poses.length'), 0);
  });
});
