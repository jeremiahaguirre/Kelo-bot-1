// node scripts/skin-change.cjs <siteDir> <skin ids>: a skin change in the running game: is he ever without a body, how long does each step
// hold the game up, the longest frame meanwhile (nothing drawn: the game's own work) beside the longest of as many frames before it, LA=1: in LA, what if the file is missing, does a reload start in the skin he wears
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), ids = process.argv[3].split(',');
  const { browser, page, errors } = await boot(srv, { level: 'high', nodraw: true, width: 240, height: 160, settle: 1000, seed: 7 });
  const out = await page.evaluate(async ([ids, LA]) => {
    if (LA) { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter(); await new Promise(r => setTimeout(r, 15000)); }
    const gaps = []; let last = performance.now(); (function tick() { requestAnimationFrame(tick); const t = performance.now(); gaps.push(t - last); last = t; })(); const worst = a => a.length ? Math.max(...a).toFixed(0) : '-';
    decideNextAction = async () => {}; state.skins = { owned: KELO_SKINS.map(s => s.id), equipped: 'classic', purchases: [] };
    const cost = {}, wrap = (n, f) => function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { cost[n] = Math.max(cost[n] || 0, performance.now() - t); } };
    keloSkinReadFile = wrap('read', keloSkinReadFile); buildKelo1Character3D = wrap('build', buildKelo1Character3D); equipKeloSkinLook = wrap('swap', equipKeloSkinLook);
    const solid = () => { let n = 0; keloGroup.traverseVisible(o => { if (o.isMesh) n++; }); return n; }, o = [], wear = async id => {
      Object.keys(cost).forEach(k => delete cost[k]); const was = keloSkinBuilt.skin; gaps.length = 0; await new Promise(r => setTimeout(r, 700)); const idle = worst(gaps); gaps.length = 0; const t = performance.now(); let least = 1e9, early = false; equipKeloSkin(id, { quiet: true });
      while ((keloSkinBuilt.skin !== id || keloSkinWait.id) && performance.now() - t < 20000) { least = Math.min(least, solid()); await new Promise(r => setTimeout(r, 0)); }
      const ms = Math.round(performance.now() - t); await new Promise(r => setTimeout(r, 500)); const busy = worst(gaps), n = gaps.length; let tri = 0; keloGroup.traverseVisible(m => { if (m.isMesh) { const g = m.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
      o.push(`${was} -> ${keloSkinBuilt.skin}: ${ms} ms in all, longest frame ${busy} ms of ${n} (before it ${idle}), never under ${least} parts, now ${solid()} draws ${(tri / 1000).toFixed(0)}k tri, held up at most ${Object.entries(cost).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ')} ms`); };
    for (const id of ids) { await wear(id); await wear('classic'); }
    await wear(ids[0]);
    const dir = THREE.GLTFLoader.prototype.load; THREE.GLTFLoader.prototype.load = function (u, a, b, no) { setTimeout(() => no(new Error('gone')), 0); }; keloSkinFiles.clear(); equipKeloSkin('classic', { quiet: true }); equipKeloSkin(ids[0], { quiet: true }); await new Promise(r => setTimeout(r, 600));
    o.push(`file missing: he wears ${keloSkinBuilt.skin}, ${solid()} draws`); THREE.GLTFLoader.prototype.load = dir;
    state.skins.equipped = ids[0]; savePersistentBrainState(); return o;
  }, [ids, process.env.LA === '1']);
  console.log(out.join('\n'));
  await page.reload(); await page.waitForFunction(() => typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt && typeof renderer !== 'undefined' && renderer, null, { timeout: 60000 });
  console.log('after a reload:', JSON.stringify(await page.evaluate(async () => { const seen = []; for (let i = 0; i < 400; i++) { const s = `${keloSkinBuilt.skin}${keloSkinFile(keloSkinBuilt.skin) ? ' file' : ' drawn'}${shaderWarmFirst.hold ? ' (held)' : ''}`; if (seen.at(-1) !== s) seen.push(s); if (/file$/.test(s)) break; await new Promise(r => setTimeout(r, 20)); } return seen; })));
  console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
