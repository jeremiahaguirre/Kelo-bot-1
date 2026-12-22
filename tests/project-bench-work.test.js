'use strict';
// A build at the work bench (js/projects.js projectBenchWork). Jeremiah: "his hands are empty ... you should be able
// to see his progress". It was the finished piece popping onto the bench, scaled 0.4 / 0.7 / 1.0 as the progress,
// and a new copy in his hands to carry out. Now: the stack he carried in is sawn under his hands, each part comes off
// the stack and into its place with his hands on it, the stack goes down as the parts leave it, and the piece is
// finished over with both hands. The real piece is what he carries out.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
const THREE = require('../node_modules/three');

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/longterm-data.js', 'js/projects.js'], { THREE });
  runInCtx(ctx, `
    function renderAllUI() {}
    projBenchSpeed = 40;
    requestAnimationFrame = f => setTimeout(f, 4);
    var reachFn = null, seen = [];
    function setKeloReach(fn) { reachFn = fn; }
    function clearKeloReach(fn) { if (reachFn === fn) reachFn = null; }
    // (a stand-in piece of three boards, as a plan's model is made: meshes in groups)
    var wip = new THREE.Group(), top = new THREE.Group();
    const board = (x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.2)); m.position.set(x, y, 0); return m; };
    var legL = board(-0.3, 0.2), legR = board(0.3, 0.2), slab = board(0, 0.1);
    wip.add(legL, legR); top.add(slab); top.position.y = 0.4; wip.add(top);
    wip.position.set(10, 1.44, 5);
    var stack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 0.3)); stack.position.set(11.05, 1.54, 5);
    var scene = new THREE.Scene(); scene.add(wip); scene.add(stack);
    var plan = { name: 'Test bench', welded: false }, p = { status: 'building' };
  `);
  return ctx;
}

describe('a build at the bench is put together part by part with his hands on it', () => {
  it('parts go on bottom up, each from the stack to its place under his hands; the stack is used up', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      // each frame: which parts show, and his hands to the part moving now
      const W = o => o.getWorldPosition(new THREE.Vector3());
      var first = null;
      const tick = setInterval(() => {
        if (!reachFn) return;
        const r = reachFn(), shown = [legL, legR, slab].filter(o => o.visible);
        if (first === null) first = shown.length;
        seen.push({ title: state.moodTitle, n: shown.length, gap: shown.length ? Math.min(...shown.map(o => W(o).distanceTo(r.l.clone().add(r.r).multiplyScalar(0.5)))) : null, stackY: stack.scale.y });
      }, 5);
      var done = projectBenchWork(p, plan, wip, stack, { x: 11.05, y: 1.44, z: 5 }, false).then(v => { clearInterval(tick); return v; });
    `);
    assert.equal(await runInCtx(ctx, 'done'), true);
    const seen = JSON.parse(runInCtx(ctx, 'JSON.stringify(seen)'));
    assert.equal(runInCtx(ctx, 'first'), 0, 'no part shows before he puts it on');
    const order = runInCtx(ctx, '[legL, legR, slab].map(o => o.position.toArray().map(v => +v.toFixed(3)).join(","))');
    assert.deepEqual(Array.from(order), ['-0.3,0.2,0', '0.3,0.2,0', '0,0.1,0'], 'every part ends where the model has it');
    const putting = seen.filter(s => s.title === 'Putting it together' && s.n > 0);
    assert.ok(putting.length > 5);
    // (his hands over the part he is placing: the newest part is the nearest one to them)
    assert.ok(putting.every(s => s.gap < 0.35), 'hands on the part: worst ' + Math.max(...putting.map(s => s.gap)).toFixed(2));
    // the stack goes down as the parts come off it, then it is gone
    assert.ok(seen.some(s => s.stackY < 1 && s.stackY > 0));
    assert.equal(runInCtx(ctx, 'stack.parent'), null);
    assert.ok(seen.some(s => s.title === 'Finishing it off'));
    assert.equal(runInCtx(ctx, 'reachFn'), null, 'his hands are let go of the piece');
  });

  it('a project paused half way stops at once and leaves no stack behind', async () => {
    const ctx = setup();
    runInCtx(ctx, `var done = projectBenchWork(p, plan, wip, stack, { x: 11.05, y: 1.44, z: 5 }, true); setTimeout(() => { p.status = 'paused'; }, 30);`);
    assert.equal(await runInCtx(ctx, 'done'), false);
    assert.equal(runInCtx(ctx, 'stack.parent'), null);
    assert.equal(runInCtx(ctx, 'reachFn'), null);
  });
  it('the step is filled to its time with passes over the piece, his hands on it (JOB_TIMES project.step)', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      const W = o => o.getWorldPosition(new THREE.Vector3());
      var titles = new Set(), worst = 0, t0 = performance.now();
      const tick = setInterval(() => {
        if (!reachFn) return;
        const r = reachFn(); if (!r) return;
        titles.add(state.moodTitle);
        if (/Measuring|Sanding|Checking/.test(state.moodTitle)) {
          const box = new THREE.Box3().setFromObject(wip), m = r.l.clone().add(r.r).multiplyScalar(0.5);
          worst = Math.max(worst, box.distanceToPoint(m));
        }
      }, 5);
      // (60 s of step time at projBenchSpeed 40: 1.5 s)
      var done = projectBenchWork(p, plan, wip, stack, { x: 11.05, y: 1.44, z: 5 }, false, null, { stepMs: 60000 }).then(v => { clearInterval(tick); return { v, ms: (performance.now() - t0) * projBenchSpeed }; });
    `);
    const r = await runInCtx(ctx, 'done');
    assert.equal(r.v, true);
    assert.ok(r.ms >= 59500, `the step took ${r.ms} ms of step time`);
    const titles = Array.from(runInCtx(ctx, '[...titles]'));
    ['Measuring and squaring it', 'Sanding it smooth', 'Checking every joint'].forEach(t => assert.ok(titles.includes(t), t + ' in ' + titles.join(', ')));
    assert.ok(runInCtx(ctx, 'worst') < 0.05, 'his hands on the piece: worst ' + runInCtx(ctx, 'worst'));
  });

  it('PROJECT_STEP_MIN is 15 game minutes: 7.5 real minutes on the world clock', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'projects.js'), 'utf8');
    assert.match(src, /const PROJECT_STEP_MIN = 15;/);
    const ctx = setup();
    runInCtx(ctx, 'function worldHoursMs(h) { return h * 12 * 3600000 / 24; }');
    assert.equal(runInCtx(ctx, 'projectStepMs()'), 7.5 * 60000);
  });
});

