'use strict';
// Woodshop job times (Jeremiah, 2026-12-21, short; JOB_TIMES keys in fix/job-times js/jobtimes.js): a small piece of
// furniture 60 game min, a heavy one 150, a build's parts milled in 15 (js/woodshop.js WOOD_FURNITURE_MIN,
// WOOD_MILL_PARTS_MIN). Game minutes on the world clock (30 real s each). The time is filled with work steps that
// change as he works (measure, saw, pare, sand, dry-fit), each with his hands on the work, not one long wait.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('woodshop job times', () => {
  const { ctx, run } = loadBundle();
  ctx.setTimeout = setTimeout;

  it('furniture 60 / 150 game min, milling parts 15, on the world clock', () => {
    const r = JSON.parse(run(`JSON.stringify({ small: woodFurnitureMin('A handmade maple side table'), box: woodFurnitureMin('A dovetailed walnut box'),
      dining: woodFurnitureMin('A walnut dining table'), bookcase: woodFurnitureMin('A cherry bookcase'),
      hour: woodGameMs(60), mill: woodGameMs(WOOD_MILL_PARTS_MIN), sanding: woodGameMs(WS_CYCLES.woodshop.hours * 60) })`));
    assert.deepEqual(r, { small: 60, box: 60, dining: 150, bookcase: 150, hour: 30 * 60000, mill: 7.5 * 60000, sanding: 2.5 * 60000 });
  });

  it('the filling is work steps in turn, each with his hands on the work, to the time asked', async () => {
    await run(`(async () => {
      const said = [], reaches = [];
      const keep = { set: typeof setKeloReach === 'function' ? setKeloReach : null, clear: typeof clearKeloReach === 'function' ? clearKeloReach : null };
      setKeloReach = fn => reaches.push(fn); clearKeloReach = () => {};
      woodFillSpeed = 2000;
      const c = { say: t => said.push(t), animate: (ms, fn) => new Promise(res => { fn(0, 0); now += ms; fn(1, ms / 1000); res(); }) };
      // (a clock that only the work moves: a busy test machine can't add a step)
      const realNow = Date.now; let now = realNow(); Date.now = () => now;
      const t0 = Date.now();
      let n, took; try { n = await woodWorkFill(c, 10 * 60000, null); took = (Date.now() - t0) * woodFillSpeed; } finally { Date.now = realNow; }
      woodFillSpeed = 1;
      if (keep.set) { setKeloReach = keep.set; clearKeloReach = keep.clear; }
      globalThis.__fill = JSON.stringify({ n, said: said.slice(0, 6), reaches: reaches.length, ms: took });
    })()`);
    const r = JSON.parse(ctx.__fill);
    // (10 real minutes, 20 of game time, in 40 s steps: 15 steps)
    assert.equal(r.n, 15);
    assert.equal(r.reaches, 15, 'his hands put on the work for every step');
    assert.deepEqual(r.said, ['Measuring and marking the next part', 'Sawing to the line', 'Paring the joint with a chisel', 'Sanding the edges', 'Dry-fitting it', 'Measuring and marking the next part']);
  });

  it('the furniture job fills at the bench before the glue-up; each milling stop runs board after board', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'woodshop.js'), 'utf8');
    assert.match(src, /const WOOD_FURNITURE_MIN = \{ small: 60, heavy: 150 \};\s+\/\/ JOB_TIMES woodshop\.furniture\.small/);
    assert.match(src, /const WOOD_MILL_PARTS_MIN = 15;\s+\/\/ JOB_TIMES woodshop\.mill\.parts/);
    const bench = src.slice(src.indexOf("{ floor: 3, key: 'woodbench', act: async ctx => {"), src.indexOf("at('sanders'"));
    assert.ok(bench.indexOf('woodWorkFill(') > 0 && bench.indexOf('woodWorkFill(') < bench.indexOf("'Glue-up:"), 'filled before the glue-up');
    const mill = src.slice(src.indexOf('async function millProjectInWoodshop'), src.indexOf('if (typeof buildProject'));
    assert.match(mill, /board \$\{n\}/);
    assert.match(mill, /while \(spent\(\) \+ last \* 0\.5 < share/);
  });
});
