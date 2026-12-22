// Boot from a saved localStorage (SAVE=, default the loaded-and-chained state haul-d writes) and run EXPR (an async
// function body; gets nothing, returns JSON-able) once he is up. PORT=.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const fs = require('fs');
(async () => {
  const S = JSON.parse(fs.readFileSync(process.env.SAVE || '/tmp/claude-0/s/603891118712/scratchpad/loaded-ls.json', 'utf8'));
  const g = await boot({ port: +process.env.PORT || 8973, seed: 42, ls: S.ls });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; renderer.render = function () { scene.updateMatrixWorld(); }; });
  const body = process.env.EXPR || fs.readFileSync(process.env.EXPRF, 'utf8');
  const r = await P.evaluate(new Function('return (async () => {' + body + '})()'));
  console.log(JSON.stringify(r, null, 0));
  console.log('page errors', g.errors.length, g.errors.slice(0, 3)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
