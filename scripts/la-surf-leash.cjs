// The leash on and off on the sand (js/lacoast.js laStrapLeash), measured frame by frame, one skin after the other in one page: how long, how near his hands are, whether anything jumps.
//   npm run build:site && SKINS=classic,dragon node scripts/la-surf-leash.cjs <siteDir> [outDir: close pictures of each]
const path = require('path'), fs = require('fs'), { serve, boot, skinId } = require('./perf-lib.cjs'), E = process.env, OUT = process.argv[3];
(async () => { const t0 = Date.now();
  const { browser, page, errors } = await boot(await serve(path.resolve(process.argv[2] || '_site')), { level: 'fast', width: 420, height: 420, settle: 300, nodraw: true, clock: true, seed: 5 });
  page.on('console', m => { if (/^mark/.test(m.text())) console.log(m.text(), Math.round((Date.now() - t0) / 1000) + ' s'); if (/failed|Error/i.test(m.text())) console.log('page:', m.text().slice(0, 300)); });
  await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 9000 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false, season: 'Summer', dayOfYear: 200 }; };
    if (carriedObject) setCarriedObject(null, 0, { stow: true }); await wait(800);
    const M = window.__m = { on: false }, v = new THREE.Vector3(), palm = h => h.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0)), cm = x => x / 1.6 * 100;
    const look = () => {
      const L = laSurfLeash; if (!M.on || !L.mesh) return; const top = M.r, t = performance.now() / 1000, P = L.mesh.geometry.attributes.position, now = [];
      L.mesh.updateMatrixWorld(true); L.strap.updateMatrixWorld(true); keloGroup.updateMatrixWorld(true);
      for (let i = 0; i < P.count; i += L.round) now.push(v.fromBufferAttribute(P, i).applyMatrix4(L.mesh.matrixWorld).clone());
      const A = laSurfAnkle(), ankle = keloLeftKnee.localToWorld(new THREE.Vector3(A.x, A.y, A.z)), hands = [palm(keloLeftHand), palm(keloRightHand)], near = p => Math.min(...hands.map(h => h.distanceTo(p)));
      const C = L.strap.geometry.attributes.position, cuff = []; for (let i = 0; i < C.count; i += 3) cuff.push(v.fromBufferAttribute(C, i).applyMatrix4(L.strap.matrixWorld).clone());
      const put = (k, x) => { if (!(top[k] && top[k][0] >= x)) top[k] = [+x.toFixed(1), +(t - M.t0).toFixed(1), +L.cuff.toFixed(2)]; };
      if (M.was && M.was.length === now.length) { put('cord moves a frame', cm(Math.max(...now.map((p, i) => p.distanceTo(M.was[i]))))); put('cuff moves a frame', cm(Math.max(...cuff.map((p, i) => p.distanceTo(M.cuff[i]))))); }
      M.was = now; M.cuff = cuff;
      if (L.cuff > 0.02 && L.cuff < 2.98) { top.from = top.from || t; put('hand off the cuff', cm(Math.min(...cuff.map(near)))); }
      if (L.cuff >= 2 && state.moodTitle.startsWith(M.on)) { if (L.cuff < 2.999 || top.from && (!top.closed || t - top.closed < 0.5)) put('hand off the ankle', cm(near(ankle))); if (L.cuff >= 2.999 && !top.closed) top.closed = t; }
      if (L.cuff > 0) for (let i = 1; i < now.length; i++) put('cord longer', 100 * (now[i].distanceTo(now[i - 1]) / (L.long / (now.length - 1)) - 1));
      if (L.cuff > 0) { let whole = 0; for (let i = 1; i < now.length; i++) whole += now[i].distanceTo(now[i - 1]); put('whole cord longer', 100 * (whole / L.long - 1)); }   // (one colour, one thickness: a single long row of it is not to be seen, this would be)
      if (L.p && L.c.every(c => !c)) for (let i = 4; i < L.rings - 3; i++) put('cord over the sand', cm(L.p[i * 3 + 1] - laGroundLocal(L.p[i * 3] - LA_ORIGIN.x, L.p[i * 3 + 2] - LA_ORIGIN.z)));
      top.secs = +((L.cuff > 0 && L.cuff < 3 ? t : top.end || t) - (top.from || t)).toFixed(2); if (L.cuff > 0 && L.cuff < 3) top.end = t;
    };
    const up = renderWorld; renderWorld = function () {
      const r = up.apply(this, arguments); look();
      if (window.__want) { const f = window.__want, pics = []; window.__want = null; keloGroup.traverse(o => o.layers.enable(LA_LAYER)); const p = camera.position.clone(), q = camera.quaternion.clone(), fov = camera.fov, L = laSurfLeash, at = keloLeftKnee.getWorldPosition(new THREE.Vector3()).lerp(L.P.clone().add(new THREE.Vector3(0, 0, -1.6).applyQuaternion(L.Q)), 0.4); window.__nodraw = false;
        for (const a of [0.5, -1.0]) { const y = keloGroup.rotation.y + a; camera.position.set(at.x + Math.sin(y) * 2.6, at.y + 1.1, at.z + Math.cos(y) * 2.6); camera.fov = 45; camera.updateProjectionMatrix(); camera.lookAt(at); camera.updateMatrixWorld(true); up.apply(this, arguments); pics.push(renderer.domElement.toDataURL('image/jpeg', 0.9).split(',')[1]); }
        window.__nodraw = true; camera.position.copy(p); camera.quaternion.copy(q); camera.fov = fov; camera.updateProjectionMatrix(); f(pics); }
      return r;
    };
    if (window.__pics) { const env = updateEnvironment; updateEnvironment = function () { const was = window.__nodraw; window.__nodraw = false; try { return env.apply(this, arguments); } finally { window.__nodraw = was; } }; }
    console.log('mark ready');
    window.__go = async skin => {
      if (skin !== 'classic') { equipKeloSkinLook(skin); for (const t = __realNow(); __realNow() - t < 2500;) { await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } window.__warp = true; }
      const z = laSheet(0, 1100).z, x = laBeachEdge(z) + 12; Object.assign(indoorTrip.pos, { x: x + LA_ORIGIN.x, y: laGroundLocal(x, z), z: z + LA_ORIGIN.z }); laFace(Math.PI);
      setCarriedObject(await laGarmentModel('surfboard', 0xf8fafc), 0); laSurfLeashOn(carriedObject); await laWait(2000); console.log('mark board'); const out = {}; M.was = null;
      const run = (name, k) => { M.on = name; M.t0 = performance.now() / 1000; M.r = {}; return laStrapLeash(k[0], k[1]).then(() => { for (const x of ['from', 'closed', 'end']) delete M.r[x]; out[name] = M.r; }); };
      await laBoardOnSand(async g => { await run('Strapping', [g, true]); await run('Taking', [g, false]); }); M.on = '';
      out.ankle = +cm(laSurfAnkle().r).toFixed(1); { const A = laSurfAnkle(), inv = keloLeftKnee.matrixWorld.clone().invert(), fx = skinEffectParts(); let most = 0; const go = (o, foot) => { if (!o.visible || fx.has(o)) return;   // (nothing under a hidden part: the plain boots under a skin's own were taken for his feet)
        const P = o.isMesh && o.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const up = v.y - A.y + LA_LEASH.band / 2, x = v.x - A.x, z = v.z - A.z; if (up > 0 && up < LA_LEASH.band) most = Math.max(most, Math.min(foot ? up : 9, Math.hypot(x, z) - laSurfAnkleR(A, Math.atan2(x, z)) - LA_LEASH.thick)); }
        for (const c of o.children) go(c, foot || c === keloLeftFoot); }; go(keloLeftKnee, false); out.leg = +cm(most).toFixed(1); } const b = carriedObject; setCarriedObject(null, 0, { stow: true }); await laWait(900); if (b && b.parent) b.parent.remove(b); await laWait(150); out.left = Boolean(laSurfLeash.mesh); return out;
    };
  });
  const tell = o => Object.entries(o).map(([k, x]) => `${k} ${Array.isArray(x) ? `${x[0]} (${x[1]} s, ${x[2]})` : x}`).join(' | ');
  for (const skin of await Promise.all((E.SKINS || 'classic').split(',').map(w => skinId(page, w)))) {
    await page.evaluate(s => { window.__done = null; __go(s).then(o => { __done = o; }, e => { __done = { failed: String(e.stack || e).slice(0, 400) }; }); }, skin);
    for (let n = 0; ;) {
      const s = await page.evaluate(() => ({ d: window.__done, busy: laSurfLeash.cuff > 0 && laSurfLeash.cuff < 3 && __m.on }));
      if (s.d) { console.log(`${skin}: ankle ${s.d.ankle} cm, leg out through the cuff ${s.d.leg} cm, left behind ${s.d.left}${s.d.failed || ''}\n  on:  ${tell(s.d.Strapping || {})}\n  off: ${tell(s.d.Taking || {})}`); break; }
      if (OUT && s.busy) { const pics = await page.evaluate(async () => { const p = new Promise(r => { window.__want = r; }); await __frames(1); return p; }); fs.mkdirSync(OUT, { recursive: true }); pics.forEach((j, i) => fs.writeFileSync(path.join(OUT, `${skin}-${i}-${String(n).padStart(3, '0')}.jpg`), Buffer.from(j, 'base64'))); n++; await page.evaluate(() => __frames(9)); }
      else await page.evaluate(() => __frames(3));
    }
  }
  console.log('page errors', errors.length, errors.slice(0, 2), 'real s', Math.round((Date.now() - t0) / 1000)); await browser.close(); process.exit(0);
})();
