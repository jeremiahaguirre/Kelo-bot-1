// The surfboard under his arm down the sand (js/longtools.js, KELO_ARM_CARRY): from upright before him, along the sand, upright again; every frame how deep any
// part of him is in the board and how far his palm is from it, and pictures from three sides.   node scripts/la-surf-carry.cjs <siteDir> <outDir>   SKINS=classic,dragon,.. PICS=1
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE = '_site', OUT = '/tmp/carry'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page, errors } = await boot(await serve(path.resolve(SITE)), { level: 'fast', width: 480, height: 360, settle: 300, nodraw: true, clock: true, seed: 5 });
  await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 900 && !laWorld; i++) { if (!laTrip.inLA) laTripTeleport(); await __frames(30); await wait(20); }
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false, season: 'Summer' }; };
    await wait(1500); 
    window.__deep = () => {
      const obj = carriedObject, S = obj && keloLongShape(obj); if (!S || obj.parent !== keloGroup) return null;
      keloGroup.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), sc = obj.scale.x, v = new THREE.Vector3(), q = S.toFrame, a = S.pt(0), f = new THREE.Vector3(); let most = 0, who = '';
      const go = (o, part) => {
        if (o === obj || !o.visible) return; part = o === keloRightHand ? 'hand' : o === keloLeftHand ? 'other hand' : o === keloRightArm ? 'arm' : o === keloLeftArm ? 'other arm' : o === keloRightElbow ? 'forearm' : o === keloLeftElbow ? 'other forearm' : o === keloLeftLeg || o === keloRightLeg ? 'leg' : o === keloHead ? 'head' : o === keloBody ? 'body' : part;
        const P = o.isMesh && o.geometry.attributes.position; if (P && !part.includes('hand')) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).sub(a).applyQuaternion(q); const d = -v.y; if (d < 0.05 || d > S.len - 0.05) continue; const w = S.wideAt(d) / 2 - Math.abs(v.x), t = S.thick / 2 - Math.abs(v.z); const k = Math.min(w, t); if (k > most) { most = k; who = part + ' ' + (o.name || o.material.name || '') + ' ' + [v.x, d, v.z].map(e => e.toFixed(2)); } }
        for (const c of o.children) go(c, part);
      };
      go(keloGroup, 'body');
      keloRightHand.localToWorld(v.set(0, -KELO_PALM, 0)).applyMatrix4(inv).sub(a).applyQuaternion(q);
      const off = Math.max(0, Math.abs(v.z) - S.thick / 2, Math.abs(v.x) - S.wideAt(-v.y) / 2);
      let low = 9; { const b = new THREE.Box3().setFromObject(obj, true); low = b.min.y - keloGroup.position.y; }
      return [+(most * sc * 62.5).toFixed(1), who, +(off * sc * 62.5).toFixed(1), +(low * 62.5).toFixed(0)];
    };
    const up = renderWorld; renderWorld = function () { if (window.__cam) { const g = keloGroup, y = g.rotation.y + __cam[0]; camera.position.set(g.position.x + Math.sin(y) * __cam[1], g.position.y + __cam[2], g.position.z + Math.cos(y) * __cam[1]); camera.lookAt(g.position.x, g.position.y + 1.5, g.position.z); camera.updateMatrixWorld(true); } const r = up.apply(this, arguments); if (window.__want) { const w = window.__want; window.__want = null; w(renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1]); } return r; };
    window.__nodraw = false; for (let i = 0; i < 20; i++) { SKY_STATE.envKey = SKY_STATE.skyKey = ''; updateEnvironment(); if (SKY_STATE.envKey) break; await __frames(2); } window.__nodraw = true;
  });
  const shot = async (name, cam) => { const j = await page.evaluate(async c => { window.__cam = c; await __frames(1); keloGroup.traverse(o => o.layers.enable(LA_LAYER)); window.__nodraw = false; const p = new Promise(r => { window.__want = r; }); await __frames(1); const q = await p; window.__nodraw = true; window.__cam = null; return q; }, cam); fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(j, 'base64')); };
  for (const skin of (process.env.SKINS || 'classic').split(',')) {
    await page.evaluate(async skin => {
      if (skin !== 'classic' || window.__was) { equipKeloSkinLook(skin); for (const t0 = __realNow(); __realNow() - t0 < 2500;) { await __frames(1); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } } window.__was = skin;
      setCarriedObject(null, 0, { stow: true }); await __frames(40);
      const z = laSheet(0, 1100).z, x = laBeachEdge(z) + 30; Object.assign(indoorTrip.pos, { x: x + LA_ORIGIN.x, y: laGroundLocal(x, z), z: z + LA_ORIGIN.z }); laFace(Math.PI); await __frames(3); keloIK.reachWL = keloIK.reachWR = 0; keloIK.hasReachL = keloIK.hasReachR = false; setCarriedObject(laSurfboardModel(), 0); await __frames(200);
    }, skin);
    const log = [], take = async (n, tag) => { const r = await page.evaluate(async n => { const o = []; for (let i = 0; i < n; i++) { await __frames(1); const d = __deep(); if (d) o.push([...d, +keloLong.fade.toFixed(2)]); } return o; }, n); const w = r.reduce((m, v) => (v[0] > m[0] ? v : m), [0]), h = Math.max(...r.map(v => v[2])); log.push(`${tag}: deepest ${w[0]} cm (${w[1] || '-'} at ${w[4]}), palm off ${h} cm, board's lowest ${Math.min(...r.map(v => v[3]))} cm`); };
    const pics = process.env.PICS;
    if (pics) await shot(`${skin}-0`, [0.6, 6, 2.4]);
    await page.evaluate(() => { carriedObject.userData.underArm = true; });
    for (let i = 1; i <= 4; i++) { await take(13, `tucking ${i}`); if (pics) await shot(`${skin}-t${i}`, [0.6, 6, 2.4]); }
    await take(20, 'standing with it');
    if (process.env.TELL) console.log('standing', JSON.stringify(await page.evaluate(() => { const f = v => v && v.toArray().map(e => +e.toFixed(2)), p = new THREE.Vector3(); keloPalmLocal(keloRightHand, p); return { want: f(keloLong.R), palm: f(p), w: [keloIK.reachWL, keloIK.reachWR], to: keloIK.hasReachR && f(keloGroup.worldToLocal(keloIK.reachPosR.clone())), ribs: keloLongRibs(), shoulder: [KELO_SHOULDER.x, KELO_SHOULDER.y], arm: keloLong.arm, body: f(keloBody.position), wide: keloLong.obj && keloLongShape(keloLong.obj).wide * keloLong.obj.scale.x, clip: keloClip.cur && keloClip.cur.A.name }; })));
    if (pics) { await shot(`${skin}-front`, [0.35, 5, 2.2]); await shot(`${skin}-side`, [1.5, 6, 2]); await shot(`${skin}-back`, [2.6, 5.5, 2.6]); }
    await page.evaluate(() => { const h = laHere(), p = []; for (let i = 1; i < 6; i++) p.push({ x: h.x - i * 3, z: h.z, y: laGroundLocal(h.x - i * 3, h.z) }); laWalkLocal(p); });
    await take(20, 'setting off'); await take(60, 'walking'); if (pics) await shot(`${skin}-walk`, [0.9, 5.5, 2.2]); await take(120, 'and stopping');
    await page.evaluate(() => { carriedObject.userData.underArm = false; }); await take(55, 'upright again');
    console.log(skin, '\n  ' + log.join('\n  '));
  }
  console.log('page errors', errors.length, errors.slice(0, 2)); await browser.close(); process.exit(0);
})();
