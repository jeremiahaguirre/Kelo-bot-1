// node scripts/skin-frames.cjs <siteDir> <fast|balanced|high> [skin ids]: what he costs a frame, in turns with the drawn Classic and with nobody there (under a minute). The world is hidden, its lights stay
// Close by, so he fills the picture. cpu: the draw calls only counted; drawn: really drawn, to the last pixel (software GL here: only the
// comparison counts). first: the first frame after a change of skin.
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), level = process.argv[3], ids = (process.argv[4] || 'classic,cobalt_racer,solar_flare').split(',');
  const { browser, page, errors } = await boot(srv, { level, nodraw: true, width: 480, height: 480, settle: 1000, seed: 7 });
  const out = await page.evaluate(async ids => {
    decideNextAction = async () => {}; state.skins = { owned: KELO_SKINS.map(s => s.id), equipped: 'classic', purchases: [] };
    for (let i = 0; i < 200 && keloSkinWait.id; i++) await new Promise(r => setTimeout(r, 50));
    window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 300));
    const who = ['nobody', 'drawn', ...ids], cost = {}, gl = renderer.getContext(), px = new Uint8Array(4), mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    const at = { x: -2.75, z: 27.65 }, gy = getIslandGroundHeight(at.x, at.z); keloGroup.position.set(at.x, gy, at.z);
    camera.fov = 30; camera.aspect = 1; camera.position.set(at.x + 2.6, gy + 2, at.z + 4); camera.lookAt(at.x, gy + 1.3, at.z); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const wear = async w => { keloGroup.visible = w !== 'nobody'; if (w === 'nobody') return; const id = w === 'drawn' ? 'classic' : w; KELO_SKIN_BY_ID.classic.model = w !== 'drawn';
      if (w === 'drawn') { equipKeloSkinLook(id, true); await shaderWarmModel(keloGroup); } else await keloWearSoon(id); };
    const frame = real => { window.__nodraw = !real; if (keloSkinBuilt.update) keloSkinBuilt.update(1 / 60); const t = performance.now(); renderer.setRenderTarget(null); renderer.render(scene, camera); if (real) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    scene.children.forEach(o => { let light = false; o.traverse(x => { if (x.isLight || x === keloGroup) light = true; }); if (!light) o.visible = false; else if (o !== keloGroup && !o.isLight) o.traverse(x => { if (x.isMesh || x.isPoints || x.isSprite || x.isLine) { let k = x; while (k && k !== keloGroup) k = k.parent; if (!k) x.layers.disableAll(); } }); });
    who.forEach(w => cost[w] = { cpu: [], drawn: [], first: [] });
    for (let i = 0; i < 6; i++) frame(true);
    for (let round = 0; round < 7; round++) for (const w of round & 1 ? who.slice().reverse() : who) {
      await wear(w); const f = frame(true), real = [], cpu = []; for (let i = 0; i < 7; i++) real.push(frame(true)); for (let i = 0; i < 40; i++) cpu.push(frame(false));
      if (!round) continue; cost[w].first.push(f); cost[w].drawn.push(mid(real)); cost[w].cpu.push(mid(cpu)); await new Promise(r => setTimeout(r, 0));
    }
    return who.map(w => { const c = cost[w], n = cost.nobody, s = (k, d = 1) => `${mid(c[k]).toFixed(2)} (${Math.min(...c[k]).toFixed(2)}..${Math.max(...c[k]).toFixed(2)})${d ? `, he alone ${(mid(c[k]) - mid(n[k])).toFixed(2)}` : ''}`; return `${w.padEnd(13)} cpu ${s('cpu')} | drawn ${s('drawn')} | first ${s('first', 0)} ms`; });
  }, ids);
  console.log(level + '\n' + out.join('\n')); console.log('page errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
