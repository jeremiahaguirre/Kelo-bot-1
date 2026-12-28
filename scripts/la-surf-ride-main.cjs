// What a picture costs while he rides a wave, against him alone at the same place in the sea of another build (main: flat, no surf), picture by picture in turns, one camera for all,
// main opened twice for the noise. Software GL: compare only. The scripts of a frame are not in it.
//   node scripts/la-surf-ride-main.cjs <main site> <site> [fast,balanced,high]     (nothing else may run)     N=24 (rounds a view)  AT=3 (seconds after he begins to stand up)  SHOTS=<dir>
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs'), E = process.env;
const [A, B, LEVELS = 'fast,balanced,high'] = process.argv.slice(2), N = +(E.N || 24), names = ['main', 'main again', 'riding'];
(async () => {
  for (const level of LEVELS.split(',')) {
    const P = await Promise.all([A, A, B].map(async d => boot(await serve(path.resolve(d)), { level, width: 640, height: 360, settle: 300, nodraw: true, clock: true, seed: 5 }))), b = P[2].page;
    await Promise.all(P.map(({ page }) => page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
      for (let i = 0; i < 9000 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
      const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 14, isNight: false, season: 'Summer', dayOfYear: 200 }; };
      if (carriedObject) setCarriedObject(null, 0, { stow: true }); state.cameraMode = 'follow'; await wait(1500);
      const gl = renderer.getContext(), px = new Uint8Array(4); let t = 0; const up = renderWorld;
      renderWorld = function () { t = __realNow(); const r = up.apply(this, arguments); if (!window.__nodraw) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t = __realNow() - t; return r; };
      // (the same frame again, nothing moves on: seen from c, he at p when it is told)
      window.__pic = (c, p, shot) => { const was = window.__nodraw; window.__nodraw = false; if (p) { keloGroup.position.fromArray(p); keloGroup.updateMatrixWorld(true); } camera.position.fromArray(c); camera.quaternion.fromArray(c, 3); camera.fov = c[7]; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); renderWorld(); window.__nodraw = was; return shot ? renderer.domElement.toDataURL('image/jpeg', 0.9).split(',')[1] : t; };
    })));
    await b.evaluate(async () => {
      laSurfDay = () => 2.3; laSurfNow.day = 2.3; laSurfNow.heights.clear(); laSurferForce = 'ride'; const k = skillOf; skillOf = n => n === 'surfing' ? { ...k(n), level: 5 } : k(n);
      LA_SURFER.out.length = 0; EXPLORE_BOUNDS.minX -= 170; const q = laSurfXZ(LA_SURFER.sWait + 3, laSurferDOf(LA_SURFER.sWait, laSurferOutside()), {});
      Object.assign(indoorTrip.pos, { x: q.x + LA_ORIGIN.x, y: LA_SEA_Y - 0.06, z: q.z + LA_ORIGIN.z }); laFace(Math.PI); await __frames(60);
      setCarriedObject(laSurfboardModel(), 0); await __frames(30); window.__go = laBoardOnWater().then(r => laSurfSession(r, 1)).catch(e => { window.__bad = String(e.stack || e); });   // (it runs on as the frames are asked for from outside)
    });
    for (let i = 0, on = 0; i < 400 && on < 1; i++) { const m = await b.evaluate(async () => { await __frames(10); return [laSurfer.mode, state.moodTitle, window.__bad]; }); if (E.TELL && i % 10 === 0) console.log(i, m.join(' | ')); if (m[2]) throw new Error(m[2]); if (m[0] === 'ride') on = 1; }
    const S = await b.evaluate(async at => {
      await __frames(Math.round(at * 30));
      const s = laSurfer.s, d = laSurfer.d, w = (s, d, y) => { const c = laSurfXZ(s, d, {}); return new THREE.Vector3(c.x + LA_ORIGIN.x, y, c.z + LA_ORIGIN.z); }, C = camera.clone(), views = { his: [...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov] };
      for (const [k, a, b] of [['side', w(s + (d + 8) * 0.8, (d - 8) / 2, LA_SEA_Y + 6), w(s, (d - 8) / 2, LA_SEA_Y + 1)], ['sea', w(s + 3, d + 7, LA_SEA_Y + 4), w(s, d - 4, LA_SEA_Y + 1)], ['shore', w(s + 3, -15, LA_SEA_Y + 4), w(s, 10, LA_SEA_Y + 1.5)]]) { C.position.copy(a); C.lookAt(b); views[k] = [...C.position.toArray(), ...C.quaternion.toArray(), camera.fov]; }
      return { views, him: keloGroup.position.toArray(), mode: laSurfer.mode, ride: Boolean(laSurfer.ride) };
    }, +(E.AT || 3));
    console.log(level, 'he is', S.mode, 'on a wave:', S.ride);
    // (in main's sea he stands as deep as he swims there)
    const him = [S.him[0], await P[0].page.evaluate(() => LA_SEA_Y - 0.9), S.him[2]], who = [null, null, null], mid = v => { v = v.slice().sort((x, y) => x - y); v = v.slice(0, Math.ceil(v.length / 2)); return v.reduce((x, y) => x + y, 0) / v.length; };
    // (he is there as the game has him, with its sky round him; and the sky's light made, a picture too, in each of the three)
    for (const p of P.slice(0, 2)) await p.page.evaluate(async h => { EXPLORE_BOUNDS.minX -= 170; Object.assign(indoorTrip.pos, { x: h[0], y: h[1], z: h[2] }); keloEveryFrame(() => { Object.assign(indoorTrip.pos, { x: h[0], y: h[1], z: h[2] }); }); await __frames(90); }, him);
    for (const p of P) await p.page.evaluate(async () => {
      window.__nodraw = false; let made = false;
      for (let i = 0; i < 40 && !made; i++) { SKY_STATE.envKey = SKY_STATE.skyKey = ''; updateEnvironment(); made = Boolean(SKY_STATE.envKey); renderWorld(); for (const t0 = __realNow(); __realNow() - t0 < 200;) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }
      window.__nodraw = true; if (!made) throw new Error('no sky light');
    });
    for (const [k, c] of Object.entries(S.views)) {
      const R = [[], [], []]; for (let i = 0; i < 3; i++) { for (let n = 0; n < 3; n++) await P[i].page.evaluate(([c, p]) => __pic(c, p), [c, who[i]]); if (E.SHOTS) { fs.mkdirSync(E.SHOTS, { recursive: true }); fs.writeFileSync(path.join(E.SHOTS, `${level}-${k}-${i}.jpg`), Buffer.from(await P[i].page.evaluate(([c, p]) => __pic(c, p, true), [c, who[i]]), 'base64')); } }
      for (let r = 0; r < N; r++) for (const i of r % 2 ? [2, 1, 0] : [0, 1, 2]) R[i].push(await P[i].page.evaluate(([c, p]) => __pic(c, p), [c, who[i]]));
      const m = R.map(mid); console.log(`${level} ${k}:`, names.map((n, i) => `${n} ${m[i].toFixed(1)} ms${i ? ` (${((m[i] / m[0] - 1) * 100).toFixed(1)} %)` : ''}`).join(' | '));
    }
    console.log(level, 'page errors', P.map(p => p.errors.length).join(' ')); for (const p of P) await p.browser.close();
  }
  process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 600)); process.exit(1); });
