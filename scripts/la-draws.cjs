// What Los Angeles draws, and for whom: at each shop, while he is inside it on a real visit (js/lashops.js laShopVisit), the
// draws of the picture and of the shadows by shop part, how many share a material, and the frame's JS time.
//   node scripts/la-draws.cjs <siteDir> <out.json> [high] [shop ids, comma] [setup js]      (GL draws are only counted; SHOTS=dir draws and keeps pictures)
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'high', IDS = 'icecream,electronics', SETUP = ''] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 1500 });
  if (SETUP) await page.evaluate(fs.existsSync(SETUP) ? fs.readFileSync(SETUP, 'utf8') : SETUP);
  const ids = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 480 && !laTripTeleport(); i++) await wait(250);
    await wait(4000);
    const name = o => { const l = []; for (let q = o; q && q !== scene; q = q.parent) if (q.name && q.name !== 'la-world') l.unshift(q.name + (q.userData.laInterior ? '(inside)' : '')); return l.slice(0, 2).join('>') || o.type; };
    let D = null, pass = 'main';
    const direct = renderer.renderBufferDirect; renderer.renderBufferDirect = function (cam, sc, geo, mat, o) {
      if (D && o !== undefined) { const p = sc === scene || (sc && sc.isScene && pass === 'shadow') ? pass : pass === 'shadow' ? 'shadow' : 'post', d = D[p] || (D[p] = { n: 0, by: {}, mats: {}, kinds: {} }), k = name(o); d.n++; d.by[k] = (d.by[k] || 0) + 1; d.mats[mat.uuid] = 1; const q = o.isSkinnedMesh ? 'skinned' : o.isInstancedMesh ? 'instanced' : mat.transparent ? 'see-through' : o.isMesh ? 'mesh' : o.type; d.kinds[q] = (d.kinds[q] || 0) + 1; }
      return direct.apply(this, arguments); };
    const sm = renderer.shadowMap, sr = sm.render; sm.render = function () { const was = pass; pass = 'shadow'; try { return sr.apply(this, arguments); } finally { pass = was; } };
    const rw = renderWorld; let want = false, last = null; renderWorld = function () { if (want) { want = false; D = {}; } const t = performance.now(); try { return rw.apply(this, arguments); } finally { if (D) { last = D; last.ms = performance.now() - t; D = null; } } };
    window.__sample = async () => { let best = null; for (let i = 0; i < 6; i++) { last = null; want = true; while (!last) await wait(10); if (!best || (last.shadow ? last.shadow.n : 0) > (best.shadow ? best.shadow.n : 0)) best = last; } return best; };
    window.__go = id => { const s = laWorld.shops[id], p = laShopToLocal(s, s.door.x, s.door.z + 1.6); state.botPos.x = p.x + LA_ORIGIN.x; state.botPos.z = p.z + LA_ORIGIN.z; laShopVisit(id); };
    return Object.keys(laWorld.shops);
  });
  console.log('shops', ids.join()); const out = {};
  for (const id of IDS === 'all' ? ids : IDS.split(',').filter(k => ids.includes(k))) {
    await page.evaluate(id => window.__go(id), id); await page.waitForTimeout(Number(process.env.IN_MS || 14000));
    const r = out[id] = await page.evaluate(async () => { const d = await window.__sample(); let n = 0; const t0 = performance.now(); await new Promise(r => { const t = () => (++n < 60 ? requestAnimationFrame(t) : r()); requestAnimationFrame(t); }); d.frame = (performance.now() - t0) / 60; return d; });
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => k + ' ' + v).join('; ');
    console.log(`== ${id}: frame ${r.frame.toFixed(1)} ms, renderWorld ${r.ms.toFixed(1)} ms`); for (const p of ['main', 'shadow', 'post']) if (r[p]) console.log(`  ${p} ${r[p].n} draws, ${Object.keys(r[p].mats).length} materials, ${top(r[p].kinds, 6)} | ${top(r[p].by, 16)}`);
    if (process.env.DETAIL) console.log((await page.evaluate(() => window.__detail())).join('\n'));
    await page.evaluate(async () => { try { laLifeNow.stop = true; } catch (e) {} for (let i = 0; i < 120 && (indoorTrip.active || state.isBusy); i++) await new Promise(r => setTimeout(r, 250)); });
  }
  console.log('page errors', errors.length, errors.slice(0, 2).join(' | ')); fs.writeFileSync(OUT, JSON.stringify(out)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
