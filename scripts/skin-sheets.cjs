// Contact sheets of his skins in the built game: the live scene, one spot, one light, one camera a view, so two builds compare.
//   npm run build:site && node scripts/skin-sheets.cjs <siteDir> <outDir> [level] [skin ids, comma separated]
// FLOOR=1: on a plain floor in daylight, nothing else in the picture (Jeremiah's sheets); he sits on a plain block.
// VIEWS=front,side,...  LIGHTS=day,night,rain  SIZE=200 (a picture's width)  COLS=10  PNG=1 (to compare two builds: scripts/skin-same.py)
// PORT=8123: stays open and takes one JSON order a request, so a rebuilt skin is on a picture in seconds:
//   curl -s localhost:8123 -d '{"ids":["twirl"],"cams":"name:stand:0.4:0.1:head:0.3:2","lights":"day","out":"<dir>","fresh":true}'   (fresh: read their files again from assets/)
// LATER=2600: so many ms later, for what comes and goes (the Diver's bubbles)
// The game is loaded and running, then its frame loop is held still; his poses are the game's own
// (scripts/skin-poses.json, made by `node tests/skin-fit.js --poses`), put on a figure of every skin on open ground south of the town (SPOT=x,z). Drawn by the game's own renderer
// and scene (without the bloom pass).
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high', IDS = ''] = process.argv.slice(2);
const list = (v, d) => (process.env[v] || d).split(',').filter(Boolean);
const SPOT = (process.env.SPOT || '-2.75,27.65').split(',').map(Number), SIZE = Number(process.env.SIZE || 200), COLS = Number(process.env.COLS || 10);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR));
  const models = path.join(__dirname, '..', 'assets', 'models', 'kelo', 'skins');
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, width: SIZE, height: Math.round(SIZE * 1.3), settle: 1500, seed: 7 });
  const info = await page.evaluate(async ([at, poses, later]) => {
    decideNextAction = async () => {};
    for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 200));
    const S = window.__S = { figs: {}, poses: {}, now: 100000, later };
    window.KELO_PICTURE_BATCH_OFF = true; window.requestAnimationFrame = () => 0;
    await new Promise(r => setTimeout(r, 300));
    performance.now = () => S.now;
    // a figure of him in a skin with all its joints (his live rig and globals are put back)
    S.build = id => {
      const was = [keloGroup, keloBody, keloHead, keloLeftArm, keloRightArm, keloLeftElbow, keloRightElbow, keloLeftHand, keloRightHand, keloLeftLeg, keloRightLeg, keloLeftKnee, keloRightKnee, keloLeftFoot, keloRightFoot, keloLeftEye, keloRightEye, keloMouth, keloCheeks, keloAntenna, keloDrillToolGroup, keloDrillBitMesh, keloWeldTorchGroup, keloWeldTipGlow, keloSkinBuilt, keloSkinRig];
      buildKelo1Character3D({ skin: id, detached: true });
      const f = { group: keloGroup, rig: keloSkinRig, update: keloSkinBuilt.update };
      [keloGroup, keloBody, keloHead, keloLeftArm, keloRightArm, keloLeftElbow, keloRightElbow, keloLeftHand, keloRightHand, keloLeftLeg, keloRightLeg, keloLeftKnee, keloRightKnee, keloLeftFoot, keloRightFoot, keloLeftEye, keloRightEye, keloMouth, keloCheeks, keloAntenna, keloDrillToolGroup, keloDrillBitMesh, keloWeldTorchGroup, keloWeldTipGlow, keloSkinBuilt, keloSkinRig] = was;
      return f;
    };
    for (const n in poses) { const p = poses[n]; S.poses[n] = { ...p, j: p.j.map(r => new THREE.Euler(...r)), body: new THREE.Vector3(...p.body) }; }
    // a step in eight pictures (walk0 to walk7, from one leg forward to the other and back) and a wave (wave0 to wave7): things that move, seen moving
    const J = KELO_JOINTS.map(q => q[0]), twin = n => J.indexOf((n[0] === 'l' ? 'r' : 'l') + n.slice(1)), W = S.poses.walk, T = S.poses.stand;
    for (let i = 0; i < 8; i++) {
      const k = (1 + Math.cos(i / 8 * Math.PI * 2)) / 2;
      S.poses['walk' + i] = { ...W, at: i * 125, body: W.body.clone(), j: W.j.map((e, q) => { const o = W.j[twin(J[q])] || e; return new THREE.Euler(e.x * k + o.x * (1 - k), e.y * k - o.y * (1 - k), e.z * k - o.z * (1 - k)); }) };
      S.poses['wave' + i] = { ...T, at: i * 125, body: T.body.clone(), j: T.j.map((e, q) => (J[q] === 'rArm' ? new THREE.Euler(-0.25, 0, 2.35) : J[q] === 'rElbow' ? new THREE.Euler(-0.5, 0, 0.45 * Math.sin(i / 8 * Math.PI * 2)) : e.clone())) };
    }
    for (const s of KELO_SKINS) if (s.model && !await loadKeloSkinFile(s.id)) throw new Error('no file for ' + s.id);
    S.at = at; keloGroup.visible = false;
    return KELO_SKINS.map(s => s.id);
  }, [{ x: SPOT[0], z: SPOT[1] }, JSON.parse(fs.readFileSync(path.join(__dirname, 'skin-poses.json'), 'utf8')), Number(process.env.LATER || 0)]);
  const V = { shoulder: ['stand', 0.45, 0.12, 'shoulder'], shoulderup: ['up', 0.45, 0.05, 'shoulder'], run: ['run', 1.1, 0.08], front: ['stand', 0.0, 0.06], angle: ['stand', 0.6, 0.12], side: ['stand', 1.571, 0.06], back: ['stand', 3.14, 0.1], face: ['stand', 0.3, 0.05, 'head'], hands: ['stand', 0.5, 0.2, 'hand'], walk: ['walk', 1.1, 0.08], walkfront: ['walk', 0.3, 0.08], sitfront: ['sit', 0.25, 0.15], sit: ['sit', 0.8, 0.1], reach: ['reach', 0.5, 0.05], crouch: ['crouch', 0.8, 0.1], kneel: ['kneel', 0.9, 0.1], up: ['up', 0.4, 0.05], sitback: ['sit', 2.6, 0.2], feet: ['stand', 0.6, 0.35, 'feet'], far: ['stand', 0.4, 0.15, 'far'] };
  const shoot = async (ids, CAMS, LIGHTS, out, COLS) => {
  // CAMS=name:pose:yaw:height angle:joint:dy:distance,...  any close camera, in place of VIEWS (joint: a bone of his, as head, pack, body, rHand; dy above it)
  const cams = CAMS.split(',').filter(Boolean).map(c => c.split(':')); for (const [n, pose, yaw, elev, joint, dy, d] of cams) V[n] = [pose, Number(yaw), Number(elev), [joint, Number(dy), Number(d)]];
  for (const light of ['day', 'night', 'rain'].filter(l => LIGHTS.split(',').includes(l))) for (const view of cams.length ? cams.map(c => c[0]) : list('VIEWS', 'angle,side,back,face,walk,sit,reach,up,crouch')) {
    const t = Date.now();
    const url = await page.evaluate(async ({ light, view, v, ids, COLS, SIZE, PNG, FLOOR }) => {
      const S = window.__S, [pose, yaw, elev, zoom] = v, P = S.poses[pose], W = SIZE, H = Math.round(SIZE * 1.3);
      if (S.light !== light) {
        S.light = light; window.__nodraw = false; const wet = light === 'rain';
        window.isRaining = () => wet; rainShown = wetShown = wet ? 1 : 0; matterWetFrame();
        keloGroup.position.set(S.at.x, getIslandGroundHeight(S.at.x, S.at.z), S.at.z); Object.assign(state.botPos, S.at);
        if (S.fog) scene.fog = S.fog; S.sky = S.sky || applySkyForHour; applySkyForHour = () => {}; S.sky(light === 'night' ? 23 : wet ? 15 : 11, 200); 
        // (the light of the sky's photos is loaded in the background: wait for it, or two runs differ)
        for (let i = 0; i < 100; i++) { if (typeof loadEnvPhotos === 'function') loadEnvPhotos(); if (envPhotosReady(SKY_STATE)) break; await new Promise(r => setTimeout(r, 200)); if (i === 99) throw new Error('the sky photos never came'); }
        SKY_STATE.envKey = ''; S.env = S.env || updateEnvironment; S.env(); updateEnvironment = () => {};   // (made again by the game while drawing is off, it came out black)
        if (S.turn === undefined) S.turn = Math.atan2(SKY_STATE.sunDir.x, SKY_STATE.sunDir.z) - 0.45;   // (the sun over the camera's shoulder)
      }
      const at = S.at, gy = getIslandGroundHeight(at.x, at.z);
      if (FLOOR) scene.children.forEach(o => { if (o === S.floor || o === S.block) return; let lit = false; o.traverse(q => { lit = lit || q.isLight; }); if (!lit) o.visible = false; else if (!o.isLight) o.traverse(q => { if (q.isMesh || q.isPoints || q.isSprite) q.visible = false; }); });   // (each time: the game shows some of it again)
      if (FLOOR && !S.floor) {   // (the lights, the sun's shadow and the sky's light stay the game's own)
S.turn = Math.atan2(sunLight.position.x - sunLight.target.position.x, sunLight.position.z - sunLight.target.position.z) - 0.35;
        scene.background = new THREE.Color(0xb9cbd8);
        S.floor = new THREE.Mesh(new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc4c6c4, roughness: 0.95 })); S.floor.position.set(at.x, gy, at.z);
        S.block = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1, 0.46), new THREE.MeshStandardMaterial({ color: 0xd8d6cf, roughness: 0.9 })); S.block.castShadow = true;
        for (const m of [S.floor, S.block]) { m.receiveShadow = true; scene.add(m); }
      }
      if (FLOOR && scene.fog) { S.fog = scene.fog; scene.fog = null; }
      const cv = document.createElement('canvas'), rows = Math.ceil(ids.length / COLS); COLS = Math.min(COLS, ids.length); cv.width = COLS * W; cv.height = rows * (H + 16);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#111'; g.font = '12px sans-serif';
      renderer.shadowMap.enabled = true; window.__nodraw = false;
      const errs = [];
      ids.forEach((id, i) => {
        const turn = S.turn + (FLOOR && Math.abs(yaw) > 2 ? Math.PI : 0);   // (seen from behind: he turns, the sun and the camera stay)
        const f = S.figs[id] || (S.figs[id] = S.build(id));
        const dy = FLOOR && pose === 'sit' ? -0.41 : P.dy; f.group.position.set(at.x, gy + dy, at.z); f.group.rotation.set(0, turn, 0);
        const R = f.rig; KELO_JOINTS.forEach(([n], k) => R[n].rotation.copy(P.j[k])); R.body.position.copy(P.body); if (typeof keloHipsAt === 'function') keloHipsAt(R.lLeg, R.rLeg, P.hips || 0); setKeloGrip(R.lHand, P.grip[0]); setKeloGrip(R.rHand, P.grip[1]);
        scene.add(f.group); f.group.visible = true; S.now = 100000 + S.later + (P.at || 0); try { if (f.update) f.update(P.at ? 0.125 : 5); } catch (e) { errs.push(id + ' ' + e.message); }
        f.group.updateMatrixWorld(true);
        if (FLOOR) { S.block.visible = pose === 'sit'; const h = dy + 0.93; S.block.scale.y = h; S.block.rotation.y = turn; S.block.position.set(at.x - Math.sin(turn) * 0.12, gy + h / 2, at.z - Math.cos(turn) * 0.12); }
        const c = new THREE.Vector3(at.x, gy + 1.32, at.z); let d = 7.6;
        if (Array.isArray(zoom)) { (R[zoom[0]] && R[zoom[0]].getWorldPosition ? R[zoom[0]] : R.parts[zoom[0]]).getWorldPosition(c); c.y += zoom[1]; d = zoom[2]; } else if (zoom === 'head') { R.head.getWorldPosition(c); c.y += 0.32; d = 3.0; } else if (zoom === 'hand') { R.rHand.getWorldPosition(c); d = 1.5; } else if (zoom === 'feet') { c.y = gy + 0.25; d = 2.2; } else if (zoom === 'shoulder') { R.rArm.getWorldPosition(c); d = 2.3; } else if (zoom === 'far') d = 26;
        else if (pose !== 'stand') c.y = gy + 1.2 + P.dy * 0.6;
        camera.fov = 26; camera.aspect = W / H; camera.near = 0.05; camera.updateProjectionMatrix();
        camera.position.set(c.x + Math.sin(yaw + turn) * Math.cos(elev) * d, c.y + Math.sin(elev) * d, c.z + Math.cos(yaw + turn) * Math.cos(elev) * d); camera.lookAt(c); camera.updateMatrixWorld(true);
        renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(W, H, false); if (typeof keloSkinFar === 'function') keloSkinFar(R); sunLight.target.position.copy(c); sunLight.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);   // (small on the picture: fewer triangles, as in play)
        const x = (i % COLS) * W, y = Math.floor(i / COLS) * (H + 16); g.drawImage(renderer.domElement, x, y, W, H); g.fillText(id, x + 3, y + H + 12);
        scene.remove(f.group);
      });
      window.__nodraw = true;
      return { url: PNG ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.86), errs, light: [renderer.toneMappingExposure, scene.environmentIntensity, sunLight.intensity, sunLight.position.y - (sunLight.target ? sunLight.target.position.y : 0), scene.environment && scene.environment.uuid.slice(0, 4)].map(v => typeof v === 'number' ? +v.toFixed(3) : v) };
    }, { light, view, v: V[view], ids, COLS, SIZE, PNG: Boolean(process.env.PNG), FLOOR: Boolean(process.env.FLOOR) });
    fs.writeFileSync(path.join(out, `${light}-${view}.${process.env.PNG ? 'png' : 'jpg'}`), Buffer.from(url.url.split(',')[1], 'base64'));
    console.log(light, view, ((Date.now() - t) / 1000).toFixed(0) + ' s', 'light ' + url.light.join(' '), url.errs.join(' | '));
  }
  };
  const port = Number(process.env.PORT || 0);
  if (port) {
    let turn = Promise.resolve(); for (const q of ['SIGTERM', 'SIGINT']) process.on(q, () => { browser.close().finally(() => process.exit(0)); });
    require('http').createServer((rq, res) => { let b = ''; rq.on('data', d => { b += d; }); rq.on('end', () => { turn = turn.then(async () => {
      try {
        const o = JSON.parse(b), out = o.out || OUT, ids = o.ids || info; fs.mkdirSync(out, { recursive: true });
        if (o.fresh) { for (const id of ids) fs.copyFileSync(path.join(models, id + '.glb'), path.join(path.resolve(SITE_DIR), 'assets', 'models', 'kelo', 'skins', id + '.glb')); await page.evaluate(async ids => { for (const id of ids) { keloSkinFiles.delete(id); delete window.__S.figs[id]; if (!await loadKeloSkinFile(id)) throw new Error('no file for ' + id); } }, ids); }
        await shoot(ids, o.cams || '', o.lights || 'day', out, o.cols || Math.min(COLS, ids.length)); res.end('ok, page errors ' + errors.length + '\n');
      } catch (e) { res.end('failed ' + (e.message || e) + '\n'); }
    }); }); }).listen(port, '127.0.0.1', () => console.log('open on', port));
    return;
  }
  await shoot(IDS ? IDS.split(',') : info, process.env.CAMS || '', process.env.LIGHTS || 'day', OUT, COLS);
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
