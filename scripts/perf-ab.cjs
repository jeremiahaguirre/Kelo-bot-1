// Two settings of the same running game against each other, taking turns every 20 frames, so the machine's own noise hits both
// alike: the JS of a frame, of the world's drawing, and draws. A and B are lines of JS. (GL draws are only counted)
//   node scripts/perf-ab.cjs <siteDir> <high|balanced|fast> <area> "<js A>" "<js B>" [turns]      SETTLE=ms
const path = require('path');
const { serve, boot, holdArea } = require('./perf-lib.cjs');
const [SITE, LEVEL, AREA, A, B, TURNS = '16'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true });
  await holdArea(page, AREA); await page.waitForTimeout(Number(process.env.SETTLE || 20000));
  const measure = async ({ A, B, TURNS }) => {
    const rows = [[], []]; let side = -1, cur = null, skip = 0, draws = 0; window.__draw = () => { draws++; };
    const rw = renderWorld, an = animateDiorama;
    renderWorld = function () { const s = performance.now(); draws = 0; try { return rw.apply(this, arguments); } finally { if (cur) { cur.world = performance.now() - s; cur.draws = draws; } } };
    animateDiorama = function (...a) { cur = {}; const s = performance.now(); try { return an.apply(this, a); } finally { cur.frame = performance.now() - s; if (side >= 0 && cur.world !== undefined && skip-- <= 0) rows[side].push(cur); cur = null; } };
    for (let t = 0; t < TURNS * 2; t++) { side = -1; (t % 2 ? B : A)(); skip = 3; side = t % 2; const n = rows[side].length + 20; while (rows[side].length < n) await new Promise(r => setTimeout(r, 30)); }
    const med = (l, k) => { const v = l.map(x => x[k]).sort((a, b) => a - b); return +v[v.length >> 1].toFixed(2); };
    return rows.map(l => ({ frames: l.length, frame: med(l, 'frame'), world: med(l, 'world'), draws: med(l, 'draws') }));
  };
  const r = await page.evaluate(`(${measure})({ A: () => { ${A} }, B: () => { ${B} }, TURNS: ${Number(TURNS)} })`);
  console.log(LEVEL, AREA, 'A', JSON.stringify(r[0]), 'B', JSON.stringify(r[1]), 'page errors', errors.length);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
