// scripts/ground-cost.cjs in winter: node ground-winter.cjs <level> <siteDir> ...
// What the natural ground alone costs to draw (everything else hidden, software GL, each frame waited for): the least and the
// median of 25 frames in ms, by place. Run it several times, the two builds in turn: node scripts/ground-cost.cjs <level> <siteDir> [siteDir ...]
const path = require('path'); const { serve, boot } = require('../../../scripts/perf-lib.cjs');
(async () => {
  const [level, ...dirs] = process.argv.slice(2), all = {};
  for (const dir of dirs) {
    const srv = await serve(path.resolve(dir)), { browser, page, errors } = await boot(srv, { level, nodraw: true, settle: 800, width: 640, height: 400, seed: 7 });
    const r = await page.evaluate(async () => {
      renderWorld = () => {}; try { decideNextAction = async () => {}; } catch (e) {} applySkyForHour(12.5, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0); window.__nodraw = false; updateEnvironment(); if (true) { const c = ensureCalendar(); for (let i = 0; i < 400 && worldNow().season !== 'Winter'; i++) c.epoch -= WORLD_DAY_MS; applySeasonLook(); if (typeof SEASON_SNOW !== 'undefined') SEASON_SNOW.value = 1; }
      scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite || o.isLine) && !(o.material && o.material.userData && o.material.userData.keloTerrain)) o.layers.mask = 0; });
      const V = { meadow: [-60, -60, -63, -63], forest: [-216.5, -62, -220, -63], quarry: [-215, -190, -218, -193], shore: [-44, 8.4, -47, 8.6], runway: [10, -180, 10, -184] }, out = {}, gl = renderer.getContext(), px = new Uint8Array(4), rt = new THREE.WebGLRenderTarget(640, 400), cam = new THREE.PerspectiveCamera(50, 1.6, 0.25, 2400);
      renderer.shadowMap.autoUpdate = false; if (scene.fog) scene.fog.density = scene.fog.density;
      for (const k in V) {
        const v = V[k]; cam.position.set(v[0], getIslandGroundHeight(v[0], v[1]) + 2.7, v[1]); cam.lookAt(v[2], getIslandGroundHeight(v[2], v[3]), v[3]); cam.updateMatrixWorld(true); const t = [];
        for (let i = 0; i < 28; i++) { const a = performance.now(); renderer.setRenderTarget(rt); renderer.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); }
        renderer.setRenderTarget(null); t.splice(0, 3); t.sort((a, b) => a - b); out[k] = [+t[0].toFixed(1), +t[12].toFixed(1)];
      }
      return out;
    });
    console.log(level, dir.split('/').pop(), JSON.stringify(r), errors.length ? errors[0] : ''); await browser.close(); srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
