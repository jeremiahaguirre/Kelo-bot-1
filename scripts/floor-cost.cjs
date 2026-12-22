// What a floor costs to draw: whole frames really drawn (software GL, read back so the work is waited for), the floor filling
// most of the view. Medians. One run at a time. node scripts/floor-cost.cjs <siteDir> <level> [wing,road,hangar,museum,meadow,forest,quarry,shore]
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: process.argv[3] || 'high', nodraw: true, settle: 5000, width: 400, height: 250, seed: 7 });
  const r = await page.evaluate(async only => {
    const rw = renderWorld; renderWorld = () => {}; try { decideNextAction = async () => {}; } catch (e) {} applySkyForHour(12.5, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0);
    const V = { wing: [40, 2.8, -10, 36, 0, -14], road: [66, 2.8, -100, 66, 0, -96], hangar: [50, 2.8, -116, 46, 0, -120], museum: [-23, 3, -13.2, -23, 0.5, -15],
      meadow: [-60, 'g', -60, -63, 'g', -63], forest: [-216.5, 'g', -62, -220, 'g', -63], quarry: [-215, 'g', -190, -218, 'g', -193], shore: [-44, 'g', 8.4, -47, 'g', 8.6] };
    for (const v of Object.values(V)) { if (v[1] === 'g') { v[1] = getIslandGroundHeight(v[0], v[2]) + 2.7; v[4] = getIslandGroundHeight(v[3], v[5]); } }
    const out = {}, gl = renderer.getContext(), px = new Uint8Array(4), wait = ms => new Promise(f => setTimeout(f, ms));
    for (const k of (only || Object.keys(V))) {
      const v = V[k], put = () => { camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); }; exploreCameraUpdate = () => { put(); return true; };
      await wait(700); window.__nodraw = false; const t = [];
      for (let i = 0; i < 9; i++) { put(); const a = performance.now(); rw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); }
      window.__nodraw = true; t.splice(0, 2); t.sort((a, b) => a - b); out[k] = Math.round(t[3]);
    }
    return out;
  }, process.argv[4] ? process.argv[4].split(',') : null);
  console.log(process.argv[2].split('/').pop(), process.argv[3], JSON.stringify(r), 'errors', errors.length); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
