// Quick render-cost check per area (about a minute): draw calls and JS ms of the shadow pass, the main pass, the
// post chain and the matrix walk, medians over FRAMES frames with a held camera.
//   node scripts/perf-areas.cjs <siteDir> <out.json> [balanced|high|fast] [areas: town,workshop,northyard,quarry,la] [setup js]
// GL draws are skipped (headless draws on the CPU), so the ms are JS only and a lower bound; GPU time is not measured.
// Run one at a time: anything else busy on the machine moves the ms (the draw counts don't care).
const path = require('path'), fs = require('fs');
const { serve, boot, holdArea } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'balanced', AREAS = 'town,workshop,northyard,quarry,la', SETUP = ''] = process.argv.slice(2);
const FRAMES = Number(process.env.FRAMES || 60), SETTLE = Number(process.env.SETTLE || 7000);
(async () => {
  const srv = await serve(path.resolve(SITE));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true });
  if (SETUP) await page.evaluate(SETUP);
  await page.evaluate(() => {
    const P = window.__pa = { on: false, rows: [], cur: null };
    const now = () => performance.now();
    const time = (obj, name, key) => { const f = obj[name]; obj[name] = function (...a) { const s = now(); try { return f.apply(this, a); } finally { if (P.cur) P.cur[key] = (P.cur[key] || 0) + now() - s; } }; };
    let phase = 'other';
    window.__draw = tris => { if (P.cur) { P.cur['draws_' + phase] = (P.cur['draws_' + phase] || 0) + 1; P.cur.tris = (P.cur.tris || 0) + tris; } };
    const rr = renderer.render;
    renderer.render = function (sc, cam) {
      const was = phase; phase = sc === scene ? (cam === camera ? 'main' : 'extra') : 'post';
      const s = now();
      if (P.cur) P.cur.renders = (P.cur.renders || 0) + 1;
      try { return rr.apply(this, arguments); } finally { if (P.cur) P.cur['ms_' + phase] = (P.cur['ms_' + phase] || 0) + now() - s; phase = was; }
    };
    const sm = renderer.shadowMap, sr = sm.render;
    sm.render = function (...a) { const was = phase, s = now(); phase = 'shadow'; try { return sr.apply(this, a); } finally { phase = was; if (P.cur) P.cur.ms_shadow = (P.cur.ms_shadow || 0) + now() - s; } };
    time(scene, 'updateMatrixWorld', 'ms_matrix');
    const rw = renderWorld;
    renderWorld = function () { P.cur = P.on ? {} : null; const s = now(); try { return rw.apply(this, arguments); } finally { if (P.cur) { P.cur.ms_world = now() - s; P.rows.push(P.cur); P.cur = null; } } };
    const an = animateDiorama; let i = 0;
    animateDiorama = function (...a) { const s = now(), n = P.rows.length; try { return an.apply(this, a); } finally { if (P.on && P.rows.length > n) P.rows[P.rows.length - 1].ms_frame = now() - s; } };
  });
  const out = { level: LEVEL, site: SITE, areas: {} };
  for (const name of AREAS.split(',')) {
    await holdArea(page, name);
    await page.waitForTimeout(SETTLE);
    const r = await page.evaluate(async FRAMES => {
      const P = window.__pa; P.rows = []; P.on = true;
      while (P.rows.length < FRAMES) await new Promise(r => setTimeout(r, 50));
      P.on = false;
      const keys = [...new Set(P.rows.flatMap(x => Object.keys(x)))], o = {};
      for (const k of keys) { const v = P.rows.map(x => x[k] || 0).sort((a, b) => a - b); o[k] = +v[v.length >> 1].toFixed(2); }
      { const v = P.rows.map(x => x.ms_frame || 0); o.avg_frame = +(v.reduce((x, y) => x + y, 0) / v.length).toFixed(2); o.worst_frame = +Math.max(...v).toFixed(1); }
      let nodes = 0, auto = 0, casters = 0; scene.traverse(q => { nodes++; if (q.matrixAutoUpdate) auto++; if (q.isMesh && q.castShadow) casters++; });
      return { ...o, nodes, auto, casters, programs: renderer.info.programs.length, chunks: typeof chunkStats === 'function' ? chunkStats() : null };
    }, FRAMES);
    out.areas[name] = r;
    console.log(name.padEnd(10), `frame ${r.ms_frame} (average ${r.avg_frame}, worst ${r.worst_frame}) world ${r.ms_world} | matrix ${r.ms_matrix} shadow ${r.ms_shadow} scene+shadow ${r.ms_main} post ${r.ms_post || 0} | draws main ${r.draws_main} shadow ${r.draws_shadow} post ${r.draws_post || 0} extra ${r.draws_extra || 0} | renders ${r.renders} tris ${r.tris} | nodes ${r.nodes} auto ${r.auto} casters ${r.casters}`);
  }
  out.errors = errors;
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
