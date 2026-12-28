// A whole surf in LA looked at (js/lacoast.js laRentSurfboard): at each moment the player's own view and close ones from fixed sides of him, side by side, a folder a stage.
//   npm run build:site && node scripts/la-surf-look.cjs <siteDir> <outDir>     then: ffmpeg -pattern_type glob -i '<outDir>/<stage>/*.jpg' -vf tile=2x6 sheet.jpg
// PART=all|walk|shop|sand|water|dry|leash  START=lineup (with PART=water: he is out there at once)   ONLY='<words of the card>|<words>@<from>-<to>|..' (their seconds)   EVERY=<seconds>   CAMS='1.4:5:1.4,-1.4:5:1.4' (round him from the way he faces, how far, how high; rad, u)   WAVES='ride,fall:side'
// HOME='<words of the card>': he is called home then (with PART=water: on to the board in the shallows and off again, in a minute)
// SIZE=480x360  LEVEL=fast  HOUR=11  SKIN=<id>  SKILL=5  SEED=5  MAX=<real seconds>
// CLIP='<words>@<from>-<to>|..' or CLIP=1: only the player's view, every frame (30 a second) of those stages between those of their seconds, numbered in <outDir>/clip, the stage and second of each in clip.json; SKIP='<words>' leaves stages out
const path = require('path'), fs = require('fs'), { serve, boot, skinId } = require('./perf-lib.cjs'), E = process.env;
const [SITE = '_site', OUT] = process.argv.slice(2), [w, h] = (E.SIZE || '480x360').split('x').map(Number);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page, errors } = await boot(await serve(path.resolve(SITE)), { level: E.LEVEL || 'fast', width: w, height: h, settle: 300, nodraw: true, clock: true, seed: +(E.SEED || 5) }), t0 = Date.now();
  page.on('console', m => { if (/failed|Error/i.test(m.text())) console.log('page:', m.text().slice(0, 300)); });
  await page.evaluate(async o => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test'); walletEarn(100, 'test');
    for (let i = 0; i < 9000 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: o.hour, isNight: o.hour < 6 || o.hour > 20, season: 'Summer', dayOfYear: 200 }; };
    laSurfDay = () => 2.3; laSurfNow.day = 2.3; laSurfNow.heights.clear(); state.cameraMode = 'follow';
    const k = skillOf; skillOf = n => n === 'surfing' ? { ...k(n), level: o.skill } : k(n);
    await wait(1500);
    if (o.skin) { equipKeloSkinLook(o.skin); for (const t = __realNow(); __realNow() - t < 3000;) { await __frames(1); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } window.__warp = true; }
    // one wave after the other as asked
    const waves = o.waves.split(','), take = laSurferTakeWave; let n = 0; laSurferTakeWave = function () { laSurferForce = waves[Math.min(n, waves.length - 1)]; return take.apply(this, arguments).then(h => { if (h !== 'missed') n++; return h; }); }; laJobLeft = () => n < waves.length ? 1e6 : 0;
    // the picture: his own lens first, then the others, of the same frame
    const up = renderWorld; renderWorld = function () {
      const r = up.apply(this, arguments);
      if (window.__want) {
        const f = window.__want, cams = window.__cams, pics = []; window.__want = null;
        keloGroup.traverse(o => o.layers.enable(LA_LAYER));
        const p = camera.position.clone(), q = camera.quaternion.clone(), fov = camera.fov, grab = () => pics.push(renderer.domElement.toDataURL('image/jpeg', 0.92).split(',')[1]);
        up.apply(this, arguments); grab();
        const at = keloBody.getWorldPosition(new THREE.Vector3()), yaw = laSurfer.on && !laSurfer.off ? laSurfer.yaw : keloGroup.rotation.y;
        for (const [a, far, y, fv] of cams) { camera.position.set(at.x + Math.sin(yaw + a) * far, at.y + y, at.z + Math.cos(yaw + a) * far); if (laSurfer.on) { const l = laSurfAt(camera.position.x - LA_ORIGIN.x, camera.position.z - LA_ORIGIN.z, {}); camera.position.y = Math.max(camera.position.y, l.y + 0.35); } camera.fov = fv || 40; camera.updateProjectionMatrix(); camera.lookAt(at.x, at.y - 0.25, at.z); camera.updateMatrixWorld(true); up.apply(this, arguments); grab(); }
        camera.position.copy(p); camera.quaternion.copy(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); f(pics);
      }
      return r;
    };
    // (the sky's light is a picture too: made anew as the hour goes on, and all shade was black when nothing was drawn just then)
    const env = updateEnvironment; updateEnvironment = function () { const was = window.__nodraw; window.__nodraw = false; try { return env.apply(this, arguments); } finally { window.__nodraw = was; } };
    window.__nodraw = false; for (let i = 0; i < 20; i++) { SKY_STATE.envKey = SKY_STATE.skyKey = ''; updateEnvironment(); if (SKY_STATE.envKey) break; await __frames(2); } window.__nodraw = true;
    const z = laSheet(0, 1100).z, edge = laBeachEdge(z), put = (x, y) => { Object.assign(indoorTrip.pos, { x: x + LA_ORIGIN.x, y, z: z + LA_ORIGIN.z }); laFace(Math.PI); };
    const hold = async () => { setCarriedObject(await laGarmentModel('surfboard', 0xf8fafc), 0); laSurfLeashOn(carriedObject, o.part === 'dry' || o.part === 'water'); await __frames(60); }, tuck = async on => { carriedObject.userData.underArm = on; await laWait(KELO_ARM_CARRY.fade * 1000 + 100); };
    window.__done = 0; const fin = p => p.then(() => { window.__done = 1; }, e => { window.__done = String(e.stack || e); });
    // (the hut: from its door to the board out on the promenade, then back to the counter with it)
    if (o.part === 'shop') { const s = laWorld.shops.pacificSurf, d = laShopToLocal(s, s.door.x, s.door.z + 2.6); Object.assign(indoorTrip.pos, { x: d.x + LA_ORIGIN.x, y: LA_CURB, z: d.z + LA_ORIGIN.z }); laGoTo = async () => true; keloEveryFrame(() => { if (walletBalance() < 100 && !laLifeNow.errand) laLifeNow.errand = { id: 'station', resolve() {} }; }); return void fin(laRentSurfboard(laWorld)); }
    if (o.part === 'all') return void fin(laRentSurfboard(laWorld));
    // walk: down the sand from 45 to 10 u from the water (with CLIP=1; FREEZE=1: the sea stands still, so that only his way changes the picture)
    if (o.part === 'walk') { if (o.freeze) { const f = laSurfFrame; laSurfFrame = W => f(W, 1000); } put(edge + 45, laGroundLocal(edge + 45, z)); await hold(); return void fin((async () => { await tuck(true); state.moodTitle = 'Standing on the sand'; await laWait(4000); state.moodTitle = 'Walking down'; await laWalkLocal([...laSandWay(edge + 45, edge + 10, z), { x: edge + 10, z, y: laGroundLocal(edge + 10, z) }]); })()); }
    if (o.part === 'water') { if (o.lineup) { LA_SURFER.out.length = 0; EXPLORE_BOUNDS.minX -= 170; const q = laSurfXZ(LA_SURFER.sWait + 3, laSurferDOf(LA_SURFER.sWait, laSurferOutside()), {}); Object.assign(indoorTrip.pos, { x: q.x + LA_ORIGIN.x, y: LA_SEA_Y, z: q.z + LA_ORIGIN.z }); laFace(Math.PI); } else put(edge + 3, laGroundLocal(edge + 3, z)); await hold(); return void fin((async () => { if (!o.lineup) { carriedObject.userData.underArm = true; await laWait(2000); } if (!o.lineup) { state.moodTitle = 'Wading in with the board'; await laWadeOut(edge, z); } const g = o.lineup ? await laBoardOnWater(LA_SEA_Y - 0.06) : laBoardAfloat(); state.moodTitle = 'Getting on'; await laSurfSession(g, waves.length); state.moodTitle = 'Wading out with the board'; laBoardBeside(g.userData.board); await laWalkLocal([laWadeAt(edge - 3.3, z), { x: edge, z, y: LA_SEA_Y }]); carriedObject.userData.wade = null; await laWalkLocal([laWadeAt(edge + 4, z)]); })()); }
    put(edge + 24, laGroundLocal(edge + 24, z)); await hold();
    fin((async () => {
      state.moodTitle = 'Standing on the sand'; await laWait(4000);   // (the view comes round behind him)
      if (o.part === 'leash') { await laBoardOnSand(async g => { await laStrapLeash(g, true); state.moodTitle = 'Strapped on'; await laWait(400); await laStrapLeash(g, false); state.moodTitle = 'Off again'; }); return; }   // (only the leash, on and off)
      if (o.part === 'sand') { state.moodTitle = 'Down the sand'; await tuck(true); await laWalkLocal([...laSandWay(edge + 24, edge + 12, z), { x: edge + 12, z, y: laGroundLocal(edge + 12, z) }]); await tuck(false); await laWaxBoard(); state.moodTitle = 'Into the water'; await laWalkLocal([{ x: edge, z, y: LA_SEA_Y }, { x: edge - 3.3, z, y: laGroundLocal(edge - 3.3, z) }]); }
      else await laShakeDry();
    })());
  }, { freeze: Boolean(E.FREEZE), lineup: E.START === 'lineup', part: E.PART || 'all', hour: +(E.HOUR || 11), skill: +(E.SKILL || 5), skin: await skinId(page, E.SKIN), waves: E.WAVES || 'ride,fall:side' });
  await page.evaluate(c => { window.__cams = c; }, E.CLIP ? [] : (E.CAMS || '1.4:5:1.2').split(',').map(c => c.split(':').map(Number)));
  // POSE='[{"base":"lie","y":0.1},..]': a pose of js/lasurfer.js held on the board, changed so: how far each part of him is over the deck (cm, lowest point), one close picture each
  if (E.POSE) {
    for (;;) { if (await page.evaluate(() => state.moodTitle === 'Paddling out')) break; await page.evaluate(() => __frames(3)); }
    await page.evaluate(() => { window.__gaps=()=>{const S=laSurfer,I=new THREE.Matrix4().compose(S.P,S.Q,new THREE.Vector3(1,1,1)).invert(),v=new THREE.Vector3(),fx=skinEffectParts(),P={body:keloBody,head:keloHead,thigh:keloLeftLeg,shin:keloLeftKnee,foot:keloLeftFoot,rthigh:keloRightLeg,rshin:keloRightKnee,rfoot:keloRightFoot,uarm:keloLeftArm,farm:keloLeftElbow,hand:keloLeftHand},J=new Set([...Object.values(P),keloRightArm,keloRightElbow,keloRightHand]),out={};
for(const k in P){let lo=9,at=null;const go=o=>{if(o!==P[k]&&J.has(o)||!o.visible||fx.has(o))return;const A=o.isMesh&&!(o.material&&o.material.transparent&&o.material.opacity<.5)&&o.geometry.attributes.position;if(A)for(let i=0;i<A.count;i++){v.fromBufferAttribute(A,i).applyMatrix4(o.matrixWorld).applyMatrix4(I);const f=(v.z/S.shape.len+.5)*S.shape.n;if(f<0||f>=S.shape.n)continue;const j=Math.floor(f);if(Math.abs(v.x)>S.shape.w[j])continue;const d=v.y-S.shape.y[j];if(d<lo){lo=d;at=(o.name||o.geometry.type)+'@'+v.toArray().map(e=>e.toFixed(2));}}for(const c of o.children)go(c);};go(P[k]);if(lo<9)out[k]=[+(lo*62.5).toFixed(1),at];}out.away=S.away&&S.away.toArray().map(e=>+(e*62.5).toFixed(1));out.shape=S.shape.y.map(e=>+(e*62.5).toFixed(0)).join(' ');return out;}; });
    for (const [i, v] of JSON.parse(E.POSE).entries()) {
      const r = await page.evaluate(async v => { const S = laSurfer; S.keys = null; S.step = () => { S.v = 0; S.mode = v.mode || 'lie'; S.pose = laSurfPoseOf({ ...LA_SURF_POSES[v.base || 'lie'], ...v }); return false; }; await __frames(45); const g = __gaps(); window.__nodraw = false; const p = new Promise(r => { window.__want = r; }); await __frames(1); const q = await p; window.__nodraw = true; return { g, q }; }, v);
      r.q.slice(1).forEach((j, k) => fs.writeFileSync(path.join(OUT, `pose${i}-${k}.jpg`), Buffer.from(j, 'base64'))); console.log(JSON.stringify(v), Object.entries(r.g).map(([k, x]) => k + ' ' + (E.TELL || !Array.isArray(x) || typeof x[1] !== 'string' ? x : x[0])).join(' | '));
    }
    console.log('page errors', errors.length); await browser.close(); process.exit(0);
  }
  // AT='<words of the card>@<seconds after it>|<js>|<js>..': the player's view then, once as it is and once after each of these, at1.jpg.. in outDir, and what each gives
  if (E.AT) {
    const [when, ...acts] = E.AT.split('|'), [m, sec] = when.split('@');
    for (;;) { if (await page.evaluate(m => state.moodTitle.includes(m), m)) break; await page.evaluate(() => __frames(2)); }
    await page.evaluate(k => __frames(k), Math.max(1, Math.round(+sec * 30)));
    for (const [i, a] of ['0', ...acts].entries()) {
      const r = await page.evaluate(async a => { const o = await (0, eval)(a); window.__nodraw = false; window.__stepMs = 0.001; const p = new Promise(r => { window.__want = r; }); await __frames(1); const q = await p; window.__nodraw = true; return { o, q }; }, a);
      r.q.forEach((j, k) => fs.writeFileSync(path.join(OUT, `at${i}-${k}.jpg`), Buffer.from(j, 'base64'))); console.log(i, a.slice(0, 80), JSON.stringify(r.o));
    }
    console.log('page errors', errors.length); await browser.close(); process.exit(0);
  }
  const parts = (E.CLIP || '').split('|').map(c => { const [m, t] = c.split('@'), [a, b] = (t || '0-9999').split('-').map(Number); return { m, a, b }; }), last = E.CLIP && E.CLIP !== '1' ? parts[parts.length - 1] : null;
  const every = Math.max(1, Math.round(+(E.EVERY || 0.5) * 30)), fits = (words, m, at = 0) => words.split('|').some(x => { const [w, t] = x.split('@'), [a, b] = (t || '0-9999').split('-').map(Number); return m.includes(w) && at >= a && at < b; }), stages = {}, list = []; let n = 0;
  for (;;) {
    const s = await page.evaluate(() => ({ m: state.moodTitle, d: window.__done, t: performance.now() / 1000 }));
    if (E.HOME && !stages.home && s.m.includes(E.HOME)) { stages.home = { from: +s.t.toFixed(1), n: 0 }; await page.evaluate(() => { laLifeNow.errand = { id: 'station', resolve() {} }; }); }
    if (s.d) { if (s.d !== 1) console.log(s.d); break; } if (Date.now() - t0 > (E.MAX || 1500) * 1000) { console.log('stopped: time is up'); break; }
    if (!stages[s.m]) { stages[s.m] = { from: +s.t.toFixed(1), n: 0 }; }
    const st = stages[s.m], want = (!E.ONLY || fits(E.ONLY, s.m, s.t - st.from)) && !(E.SKIP && fits(E.SKIP, s.m)) && !(last && !parts.some(p => s.m.includes(p.m) && s.t - st.from >= p.a && s.t - st.from < p.b));
    if (last && s.m.includes(last.m) && s.t - st.from >= last.b) break;
    if (!want) { await page.evaluate(() => __frames(3)); continue; }
    const pics = await page.evaluate(async () => { window.__nodraw = false; const p = new Promise(r => { window.__want = r; }); await __frames(1); const q = await p; window.__nodraw = true; return q; });
    const dir = path.join(OUT, E.CLIP ? 'clip' : s.m.toLowerCase().replace(/[^a-z]+/g, '-')); fs.mkdirSync(dir, { recursive: true });
    pics.forEach((j, i) => fs.writeFileSync(path.join(dir, `${String(E.CLIP ? n : st.n).padStart(5, '0')}${E.CLIP ? '' : '-' + i}.jpg`), Buffer.from(j, 'base64'))); if (E.CLIP) list.push([n, s.m, +s.t.toFixed(2)]);
    n++; st.n++; if (!E.CLIP && every > 1) await page.evaluate(k => __frames(k), every - 1);
  }
  if (E.CLIP) fs.writeFileSync(path.join(OUT, 'clip.json'), JSON.stringify(list));
  console.log(Object.entries(stages).map(([m, s]) => `${s.from} ${m} (${s.n})`).join('; ')); console.log('page errors', errors.length, errors.slice(0, 2), 'real s', Math.round((Date.now() - t0) / 1000)); await browser.close(); process.exit(0);
})();
