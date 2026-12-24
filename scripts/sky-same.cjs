// The sky drawn last of the solid things against the sky drawn first (as it was): the same frozen moment both ways in one page, dot for dot, and
// how many dots are shaded (counted by the stencil: every one that passes the depth test, whatever covers it later).
//   node scripts/sky-same.cjs <site> [high|balanced|fast] [town,farm,workshop,walk,walk2,shore,sky,lake,la,street,beach,pier] [hours=12.5,20.3,1] [clear,rain,snow] (6.5 h: the morning mist) [outDir]     (LATE='name|name': the same for these meshes instead of the sky, as LATE='la-ground.*'; TIME=40: that many rounds of the sky and LA's ground first, last, last, first, each drawn to the end (a pixel read back), nothing else running; W, H: size; WHO=1: who shades the most dots, and how many of them are covered later)
const path = require('path'), fs = require('fs'), { serve, boot, holdArea } = require('./perf-lib.cjs');
const [SITE, LEVEL = 'high', PLACES = 'town,farm,workshop,sky,lake', HOURS = '12.5,20.3,1', SKIES = 'clear', OUT = ''] = process.argv.slice(2);
// (from behind him, as he walks: from x, z, height over the ground, to the same)
const EYES = { walk: [[17, 8, 3], [-14, 4, 1.4]], walk2: [[-20, 3, 3], [4, 5, 1.4]], shore: [[27, 34, 3], [38, 4, 2]] }, LA_EYES = { street: [[0, 14, 3], [-60, 12, 2]], beach: [[-250, 40, 4], [-200, 0, 3]] };
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 4000, width: +(process.env.W || 640), height: +(process.env.H || 360) });
  await page.evaluate(() => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    window.__at = { hour: 12, season: 'Summer' }; const wn = worldNow; worldNow = function () { const r = wn.apply(this, arguments), a = __at; return { ...r, hour: a.hour, season: a.season, dayOfYear: a.season === 'Winter' ? 20 : 200, isNight: a.hour < 6 || a.hour > 20.5 }; };
    window.__frame = animateDiorama; window.__rw = renderWorld;
    // (dots shaded: a target with a stencil; three.js is kept from switching it off)
    const gl = renderer.getContext(), S = renderer.domElement; let rt = null;
    window.__dots = pick => {
      rt = rt || new THREE.WebGLRenderTarget(S.width, S.height, { stencilBuffer: true, depthBuffer: true });
      const qm = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, fog: false, toneMapped: false }), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qm); quad.frustumCulled = false; qs.add(quad);
      const was = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, off = gl.disable, R = renderer.renderBufferDirect, buf = new Uint8Array(rt.width * rt.height * 4); renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt); renderer.clear(true, true, true); gl.enable(gl.STENCIL_TEST); gl.stencilMask(255); gl.stencilFunc(gl.ALWAYS, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.disable = function (c) { if (c !== gl.STENCIL_TEST) off.call(gl, c); };
      if (pick) renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { const yes = pick(o, mat); gl.stencilMask(yes ? 255 : 0); return R.apply(this, arguments); };
      renderer.render(scene, camera);
      renderer.renderBufferDirect = R; gl.stencilMask(255); gl.disable = off; gl.disable(gl.STENCIL_TEST); renderer.autoClear = false; let sum = 0;
      for (let b = 0; b < 8; b++) { renderer.clear(true, false, false); qm.stencilFuncMask = qm.stencilRef = 1 << b; qm.stencilWriteMask = 0; renderer.render(qs, qc); renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, buf); let n = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i] > 200 && buf[i + 1] > 200 && buf[i + 2] > 200) n++; sum += n << b; }
      renderer.autoClear = ac; renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = was; quad.geometry.dispose(); qm.dispose(); return sum;
    };
  });
  let bad = 0, inLa = false;
  for (const place of PLACES.split(',')) {
    if (place === 'pier') { await holdArea(page, 'la'); await page.evaluate(() => { const o = new THREE.Vector3(); laWorld.carousel.spin.getWorldPosition(o); window.__hold = { x: o.x, z: o.z, eye: [o.x - 6, o.y + 3, o.z + 17], at: [o.x, o.y + 2.6, o.z] }; }); } else if (LA_EYES[place]) { await holdArea(page, 'la'); await page.evaluate(([a, b]) => { const p = q => [LA_ORIGIN.x + q[0], laGroundLocal(q[0], q[1]) + q[2], LA_ORIGIN.z + q[1]]; window.__hold = { x: LA_ORIGIN.x + b[0], z: LA_ORIGIN.z + b[1], eye: p(a), at: p(b) }; }, LA_EYES[place]); } else if (EYES[place]) { await holdArea(page, 'town'); await page.evaluate(([a, b]) => { const y = (x, z) => getIslandGroundHeight(x, z); window.__hold = { x: b[0], z: b[1], eye: [a[0], y(a[0], a[1]) + a[2], a[1]], at: [b[0], y(b[0], b[1]) + b[2], b[1]] }; }, EYES[place]); } else await holdArea(page, place);
    if (/^(la$|la:|pier|street|beach)/.test(place) && !inLa) { inLa = true; await page.evaluate(() => { laShowLayers(true); }); }
    await page.waitForTimeout(inLa ? 9000 : 2500);
    for (const hour of HOURS.split(',').map(Number)) for (const sky of SKIES.split(',')) {
      const r = await page.evaluate(async ({ hour, sky, who, pics, lateNames, time }) => {
        window.__nodraw = true; animateDiorama = __frame; Object.assign(__at, { hour, season: sky === 'snow' ? 'Winter' : 'Summer' }); rainOverride = sky === 'rain'; applySeasonLook(__at.season); if (snowfall) snowfall.visible = sky === 'snow'; applySkyForHour(hour, sky === 'snow' ? 20 : 200);
        for (let i = 0; i < 60; i++) updateWeatherLook(clock.elapsedTime + i * 0.2, 0.2);
        await new Promise(r => setTimeout(r, 2500)); animateDiorama = () => { requestAnimationFrame(animateDiorama); }; await new Promise(r => setTimeout(r, 200));
        if (snowfall && sky === 'snow') snowfall.visible = true;
        const now = performance.now(), pn = performance.now, rd = Math.random; performance.now = () => now; Math.random = () => 0.5; window.__nodraw = false; const LAST = skyMesh.renderOrder;
        const late = []; if (lateNames) { const re = new RegExp('^(' + lateNames + ')$'); scene.traverse(o => { if (o.isMesh && (re.test(o.name) || o.material === terrainGroundMesh.material && re.test('ground'))) late.push([o, o.renderOrder, [].concat(o.material)[0].depthFunc]); }); }
        const put = first => { if (lateNames) late.forEach(q => { q[0].renderOrder = first ? 0 : q[1]; [].concat(q[0].material).forEach(m => { m.depthFunc = first ? THREE.LessEqualDepth : q[2]; }); }); else skyMesh.renderOrder = first ? -10 : LAST; }, what = o => lateNames ? late.some(q => q[0] === o) : o === skyMesh;
        try {
          SKY_STATE.envKey = ''; updateEnvironment();
          if (time) {
            const G = []; scene.traverse(o => { if (o.isMesh && /^la-ground/.test(o.name)) G.push([o, o.renderOrder]); }); const D = G.length && G[0][0].material.depthFunc, gl = renderer.getContext(), px = new Uint8Array(4), T = [[], [], [], []];
            const all = old => { skyMesh.renderOrder = old ? -10 : LAST; G.forEach(q => { q[0].renderOrder = old ? 0 : q[1]; q[0].material.depthFunc = old ? THREE.LessEqualDepth : D; }); };
            const one = old => { all(old); const t = pn.call(performance); __rw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return pn.call(performance) - t; };
            chunkFrame(now); for (let i = 0; i < 4; i++) one(i % 2 === 0);
            for (let i = 0; i < time; i++) { const O = i % 2 ? [1, 0, 0, 1] : [0, 1, 1, 0]; let o = 0, n = 2; for (const old of O) { const v = one(old); T[old ? o++ : n++].push(v); } if (i % 8 === 7) await new Promise(r => setTimeout(r, 0)); }
            all(false); const med = v => v.sort((a, b) => a - b)[v.length >> 1]; return { times: T.map(med) };
          }
          const order = []; const R = renderer.renderBufferDirect;
          const draw = first => { put(first); for (let i = 0; i < 3; i++) { if (typeof lookAOPass !== 'undefined' && lookAOPass) lookAOPass.lastViewMatrix.elements[0] = NaN; chunkFrame(now); __rw(); } const c = renderer.domElement, k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const q = k.getContext('2d', { willReadFrequently: true }); q.drawImage(c, 0, 0); return { d: q.getImageData(0, 0, k.width, k.height).data, url: () => k.toDataURL('image/png') }; };
          const cmp = (p, q) => { let c = 0, m = 0; for (let i = 0; i < p.length; i += 4) { const e = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (e) c++; if (e > m) m = e; } return [c, m]; };
          draw(true); const a = draw(true), a2 = draw(true), b = draw(false);
          renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { if (sc === scene) order.push([o, mat]); return R.apply(this, arguments); }; __rw(); renderer.renderBufferDirect = R;
          const at = order.findIndex(q => q[0] === skyMesh), later = order.slice(at + 1).filter(q => !q[1].transparent && !(q[1].transmission > 0)).length, risky = order.filter(q => !q[1].transparent && q[0] !== skyMesh && q[1].colorWrite && (!q[1].depthWrite || !q[1].depthTest || (q[1].blending !== THREE.NormalBlending && q[1].blending !== THREE.NoBlending))).map(q => q[0].name || q[0].type + ':' + q[1].type);
          const seen = {}; for (const f of [true, false]) { put(f); __dots(); seen[f] = [__dots(), __dots(what)]; }
          let list = null;
          if (who) { const names = new Map(); order.forEach(([o, m]) => { if (m.transparent) return; let p = o, n = ''; while (p && !n) { n = p.name; p = p.parent; } n = (n || o.type) + '/' + m.type.replace('Mesh', '').replace('Material', '') + '#' + m.id; if (![...names.values()].includes(m)) names.set(n, m); }); list = [];
            for (const [n, m] of names) list.push([n, __dots((o, q) => q === m), order.findIndex(q => q[1] === m)]); list = list.sort((x, y) => y[1] - x[1]).slice(0, 14); }
          return { n: order.length, at, later, risky: [...new Set(risky)], cam: camera.position.toArray().map(v => v.toFixed(1)).join(), light: (b.d.reduce((q, v, i) => q + (i % 4 < 3 ? v : 0), 0) / b.d.length * 4 / 3).toFixed(1), noise: cmp(a.d, a2.d), d: cmp(a2.d, b.d), where: (() => { const w = [], W = renderer.domElement.width; for (let i = 0; i < b.d.length && w.length < 12; i += 4) if (a2.d[i] !== b.d[i] || a2.d[i + 1] !== b.d[i + 1] || a2.d[i + 2] !== b.d[i + 2]) w.push(i / 4 % W + ',' + Math.floor(i / 4 / W)); return w.join(' '); })(), full: renderer.domElement.width * renderer.domElement.height, seen, list, pics: pics ? [a2.url(), b.url()] : null };
        } finally { performance.now = pn; Math.random = rd; put(false); window.__nodraw = true; animateDiorama = __frame; }
      }, { hour, sky, who: Boolean(process.env.WHO), pics: Boolean(OUT), lateNames: process.env.LATE || '', time: +(process.env.TIME || 0) });
      if (r.times) { const [a, b, c, d] = r.times, pc = q => ((q - 1) * 100).toFixed(1) + ' %'; console.log(`${LEVEL} ${place} ${hour} h ${sky}: a picture ${((a + b) / 2).toFixed(1)} > ${((c + d) / 2).toFixed(1)} ms, ${pc((c + d) / (a + b))} (the old against itself ${pc(b / a)}, the new ${pc(d / c)})`); continue; }
      const F = r.seen[true], L = r.seen[false], differs = r.d[1] > r.noise[1] || r.d[0] > r.noise[0]; if (differs) bad++;
      console.log(`${LEVEL} ${place} ${hour} h ${sky}: ${differs ? 'DIFFERS' : 'the same'} (dots, most: ${r.d}; noise ${r.noise}); ${process.env.LATE ? 'their' : "the sky's"} dots ${F[1]} > ${L[1]} of ${r.full}, all dots ${F[0]} > ${L[0]} (${((L[0] / F[0] - 1) * 100).toFixed(1)} %); from ${r.cam}, mean light ${r.light}; the sky is draw ${r.at + 1} of ${r.n}, solid ones after it ${r.later}${r.risky.length ? '; solid without depth: ' + r.risky.join() : ''}`);
      if (differs) console.log('    at', r.where);
      if (r.list) r.list.forEach(q => console.log('   ', q[1], 'dots, first drawn', q[2], q[0]));
      if (r.pics) { fs.mkdirSync(OUT, { recursive: true }); r.pics.forEach((u, k) => fs.writeFileSync(path.join(OUT, `${LEVEL}-${place.replace(':', '-')}-${hour}-${sky}-${k ? 'last' : 'first'}.png`), Buffer.from(u.split(',')[1], 'base64'))); }
    }
  }
  console.log(`${LEVEL}: ${bad} differ, page errors ${errors.length} ${errors.slice(0, 2).join(' / ')}`); await browser.close(); srv.close(); process.exit(bad || errors.length ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 900)); process.exit(2); });
