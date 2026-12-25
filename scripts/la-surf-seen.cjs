// The waves drawn only where the lens can see them (js/lasurf.js laSurfSeen) against all of them drawn: the same picture, dot by dot, from many places
//   node scripts/la-surf-seen.cjs <siteDir> [views] ; LEVEL=fast|balanced|high
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const { page, errors } = await boot(await serve(path.resolve(process.argv[2] || '_site')), { level: process.env.LEVEL || 'fast', width: 320, height: 180, settle: 300, nodraw: true, clock: true, seed: 5 });
  const R = await page.evaluate(async views => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 900 && !laWorld; i++) { if (!laTrip.inLA) laTripTeleport(); await __frames(30); await wait(20); }
    await wait(3000); laSurfDay = () => 2.7;
    const W = laWorld, S = W.surf, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4), b = new Uint8Array(w * h * 4), look = laSurfSeen, cam = camera, out = [];
    let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, full = () => { const G = S.plain.userData; S.plain.groups.length = 0; if (G.use) S.plain.groups.push({ start: G.at - G.use, count: G.use, materialIndex: 0 }); for (const B of G.bands) S.plain.groups.push({ start: B.at, count: (B.c1 - B.c0) * (G.R - 1) * 6, materialIndex: 0 }); };
    window.requestAnimationFrame = () => 0; window.__nodraw = false; scene.traverse(o => { if (o.isMesh && o !== S.patch) o.visible = o.visible; });
    let kept = 0, of = 0;
    for (let k = 0; k < views; k++) {
      const p = laSurfXZ(-60 + 230 * rnd(), -40 + 220 * rnd(), {}), q = laSurfXZ(-30 + 172 * rnd(), 150 * rnd(), {});
      cam.position.set(p.x + LA_ORIGIN.x, LA_SEA_Y + 3.4 + (rnd() < 0.3 ? 25 : 4) * rnd(), p.z + LA_ORIGIN.z); cam.lookAt(q.x + LA_ORIGIN.x, LA_SEA_Y + rnd() * 3, q.z + LA_ORIGIN.z); cam.updateMatrixWorld(true);
      laSurfFrame(W, 2000 + k * 7.3);
      const shot = (to, f) => { laSurfSeen = f; renderer.setRenderTarget(null); renderer.render(scene, cam); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, to); };
      shot(a, full); shot(b, look); for (const g of S.plain.groups) kept += g.count; of += S.plain.index.count;
      let d = 0, most = 0; for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > most) most = e; } } out.push([d, most]);
    }
    return { views, differ: out.filter(v => v[0]).length, worst: out.reduce((m, v) => [Math.max(m[0], v[0]), Math.max(m[1], v[1])], [0, 0]), kept: +(kept / of).toFixed(3), blank: a.every(v => v === a[0]) };
  }, +(process.argv[3] || 40));
  console.log(process.env.LEVEL || 'fast', JSON.stringify(R), 'page errors', errors.length, errors.slice(0, 2)); process.exit(0);
})();
