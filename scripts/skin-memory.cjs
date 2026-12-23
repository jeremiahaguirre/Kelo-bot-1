// node scripts/skin-memory.cjs <siteDir> [rounds]: he changes through all his skins, round after round, as a player does it (one after the other, each shown);
// (IDLE=1: the same rounds without a change, what the game itself takes meanwhile)
// after each round, back in Classic and with the rubbish collected: shapes and pictures on the graphics card, shader programs, memory of the page, skin files kept
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, width: 240, height: 160, settle: 15000, seed: 7 }), c = await page.context().newCDPSession(page); await c.send('HeapProfiler.enable');
  const go = ids => page.evaluate(async ([ids, idle]) => {
    decideNextAction = async () => {}; if (!ids) ids = KELO_SKINS.map(s => s.id).filter(i => i !== 'classic').concat('classic'); state.skins = { owned: KELO_SKINS.map(s => s.id), equipped: keloSkinBuilt.skin, purchases: [] }; let most = 0, late = 0;
    // (his own shapes go to the graphics card only when he is drawn: himself alone, small)
    const K = window.__alone || (window.__alone = { T: new THREE.WebGLRenderTarget(64, 64), cam: new THREE.PerspectiveCamera(30, 1, 0.1, 50), S: new THREE.Scene().add(new THREE.AmbientLight()) }), { T, cam, S } = K; cam.position.set(0, 1, 8);   // (one for all: the renderer keeps something for each scene and camera it ever drew)
    for (let id of ids) { if (idle) { id = 'classic'; await new Promise(r => setTimeout(r, 300)); } equipKeloSkin(id, { quiet: true }); const t = performance.now(); while ((keloSkinBuilt.skin !== id || keloSkinWait.id) && performance.now() - t < 20000) await new Promise(r => setTimeout(r, 10)); if (keloSkinBuilt.skin !== id) late++;
      const up = keloGroup.parent, at = keloGroup.position.clone(); S.add(keloGroup); keloGroup.position.set(0, 0, 0); renderer.setRenderTarget(T); renderer.render(S, cam); renderer.setRenderTarget(null); up.add(keloGroup); keloGroup.position.copy(at);
      most = Math.max(most, keloSkinFiles.size); await new Promise(r => setTimeout(r, 20)); }
    await new Promise(r => setTimeout(r, 1500)); return { most, late };
  }, [ids, process.env.IDLE === '1']);
  const look = async n => { for (let i = 0; i < 5; i++) { await c.send('HeapProfiler.collectGarbage'); await new Promise(r => setTimeout(r, 800)); }   // (arrays are given back some time after)
    const m = await page.evaluate(() => ({ ...renderer.info.memory, programs: renderer.info.programs.length, files: [...keloSkinFiles.keys()] })), h = (await c.send('Runtime.getHeapUsage')); console.log(n.padEnd(14), `shapes ${m.geometries}, pictures ${m.textures}, programs ${m.programs}, page memory ${(h.usedSize / 1e6).toFixed(1)} MB${h.backingStorageSize ? ` + ${(h.backingStorageSize / 1e6).toFixed(1)} MB of arrays` : ''}, files kept: ${m.files.join(' ')}`); };
  await go(['classic']); await look('at first'); for (let r = 1; r <= +(process.argv[3] || 3); r++) { const q = await go(null); await look(`round ${r}`); console.log('  most files at once', q.most, 'not changed', q.late); }
  console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(1); });
