// Roads drawn by the squares in view (js/roads.js roadSeenSteps) against the whole road mesh: is the picture the same, pixel for
// pixel? One frozen moment, many views: standing, turned round from one picture to the next (nothing may appear a picture late),
// from high above, summer and winter. Also how many road triangles each view gets.
//   node scripts/road-view-shots.cjs <siteDir> <outDir> [high|balanced|fast] [Summer,Winter]
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'high', SEASONS = 'Summer,Winter'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, width: 640, height: 400 });
  let bad = 0;
  for (const season of SEASONS.split(',')) {
    await page.evaluate(s => { decideNextAction = async () => {}; trySetSeason(s); }, season);
    await page.waitForTimeout(10000);
    const R = await page.evaluate(() => {
      const now = performance.now(), pn = performance.now, rnd = Math.random, keep = [camera.position.clone(), camera.quaternion.clone()], m = roadSurfaceMesh, seen = m.children.find(c => c.name === 'roadSurfacesInView'), out = [];
      const T = SITE.town, cx = (T.minX + T.maxX) / 2, cz = (T.minZ + T.maxZ) / 2, w = WORKSHOP_SITE;
      // [name, from x, height over the ground, z, to x, height, z]
      const views = [['town', cx + 14, 9, cz + 20, cx, 1, cz], ['turned round', cx + 14, 9, cz + 20, cx + 28, 1, cz + 40], ['turned back', cx + 14, 9, cz + 20, cx, 1, cz], ['street', 20, 2, 5, 60, 1, 4], ['street, behind', 20, 2, 5, -30, 1, 4],
        ['above', cx, 90, cz + 1, cx, 0, cz], ['high above', 20, 190, -20, 20, 0, -21], ['shore', 45, 14, 40, 45, 0, 10], ['workshop', w.x + 20, 8, w.z + 26, w.x, 2, w.z], ['north yard', 90, 12, -70, 60, 0, -95]];
      const pose = v => { const g = getAnalyticalGroundHeight(v[1], v[3]), h = getAnalyticalGroundHeight(v[4], v[6]); camera.position.set(v[1], g + v[2], v[3]); camera.lookAt(v[4], h + v[5], v[6]); camera.updateMatrixWorld(true); };
      const W = renderer.domElement.width, H = renderer.domElement.height, k = document.createElement('canvas'); k.width = W; k.height = H; const x = k.getContext('2d', { willReadFrequently: true });
      const draw = () => { if (typeof lookAOPass !== 'undefined' && lookAOPass) lookAOPass.lastViewMatrix.elements[0] = NaN; renderWorld(); x.drawImage(renderer.domElement, 0, 0); return x.getImageData(0, 0, W, H).data; };
      const cmp = (p, q) => { let n = 0, max = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (d) n++; if (d > max) max = d; } return [n, max]; };
      performance.now = () => now; Math.random = () => 0.5; window.__nodraw = false;
      try {
        const old = [], noise = [], url = [];
        window.KELO_ROADS_WHOLE = true; pose(views[0]); draw(); draw();
        for (const v of views) { pose(v); const a = draw(); old.push(a); noise.push(cmp(a, draw())); }
        window.KELO_ROADS_WHOLE = false; pose(views[0]); draw();
        // (each view's very first picture, straight after another one)
        views.forEach((v, i) => { pose(v); const b = draw(); url.push(k.toDataURL()); out.push({ view: v[0], noise: noise[i], diff: cmp(old[i], b), tris: Math.round(seen.geometry.groups.reduce((s, g) => s + g.count, 0) / 3), draws: seen.geometry.groups.length }); });
        return { out, url, whole: m.geometry.index.count / 3, of: W * H, wholeDraws: m.geometry.groups.length };
      } finally { performance.now = pn; Math.random = rnd; window.__nodraw = true; window.KELO_ROADS_WHOLE = false; camera.position.copy(keep[0]); camera.quaternion.copy(keep[1]); }
    });
    R.url.forEach((u, i) => fs.writeFileSync(path.join(OUT, `${LEVEL}-${season}-${R.out[i].view.replace(/\W+/g, '-')}.png`), Buffer.from(u.split(',')[1], 'base64')));
    for (const o of R.out) { const ok = o.diff[0] <= o.noise[0] && o.diff[1] <= o.noise[1]; if (!ok) bad++; console.log(`${LEVEL} ${season} ${o.view}: noise ${o.noise}; differs ${o.diff[0]} of ${R.of} px, max ${o.diff[1]} ${ok ? 'SAME' : 'DIFFERENT'}; road triangles ${o.tris} of ${R.whole}, draws ${o.draws} (${R.wholeDraws})`); }
  }
  console.log(`different ${bad}, page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`);
  await browser.close(); srv.close(); process.exit(bad || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
