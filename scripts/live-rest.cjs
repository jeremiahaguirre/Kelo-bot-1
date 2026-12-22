// Live proof that soft things give under him: Kelo-1 lies in his bed and sits on his sofa in the running game. Prints how
// far his lowest point is into the cloth's rest height, how far any cloth sticks up through him, and writes pictures.
//   node scripts/live-rest.cjs <siteDir> <outDir> "bed,couch" [level]
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, PLACES = 'bed,couch', LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 1500 });
  await page.evaluate(() => {
    window.__rw = renderWorld; renderWorld = () => {};
    window.__cam = new THREE.PerspectiveCamera(34, 1.5, 0.05, 400);
    window.__shot = (e, a, w = 900, h = 600) => { __cam.position.set(...e); __cam.lookAt(...a); __cam.updateMatrixWorld(); const r = renderer.getPixelRatio(), s = renderer.getSize(new THREE.Vector2());
      applySkyForHour(12.5, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0); window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setRenderTarget(null);
      const L = scene.getObjectByName('__fill') || (() => { const l = new THREE.PointLight(0xffffff, 25); l.name = '__fill'; scene.add(l); return l; })(); L.position.set(e[0], e[1] + 0.5, e[2]); renderer.render(scene, __cam);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); renderer.setPixelRatio(r); renderer.setSize(s.x, s.y, false); window.__nodraw = true; return c.toDataURL('image/png'); };
    // his lowest points: over a grid of 5 cm, the lowest y of his own shape, in the world
    window.__body = () => { const v = new THREE.Vector3(), low = {}; keloGroup.updateMatrixWorld(true); let min = 1e9, n = 0; keloGroup.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry.attributes.position) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { if (o.isSkinnedMesh) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); } else v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); n++; const k = Math.round(v.x / 0.08) + ',' + Math.round(v.z / 0.08); if (!(low[k] <= v.y)) low[k] = v.y; min = Math.min(min, v.y); } }); return { low, min, n }; };
  });
  for (const place of PLACES.split(',')) {
    const r = await page.evaluate(async place => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), P = TOWN_LOCATIONS[place], H = SITE.layout.house;
      isBrainPaused = true; state.isSleeping = place === 'bed'; state.currentLocKey = place; state.botPos = { x: P.x, z: P.z }; state.targetPos = { x: P.x, z: P.z }; state.botRotY = 0; state.microPose = null; state.proceduralMotion = null;
      decideNextAction = async () => {}; /* (his own plans may still take him elsewhere for a moment: wait until he has settled) */ let calm = 0; for (let i = 0; i < 130 && calm < 14; i++) { state.currentLocKey = place; state.botPos = { x: P.x, z: P.z }; state.targetPos = { x: P.x, z: P.z }; await wait(100); calm = keloClip.cur && keloClip.cur.phase === 'loop' && /^(sit|sleep)$/.test(keloClip.cur.A.name) ? calm + 1 : 0; }
      const B = __body(), out = { min: B.min - HOUSE.floorY, verts: B.n, y: keloGroup.position.y - HOUSE.floorY, loc: state.currentLocKey };
      const F = HOUSE.floorY, eye = place === 'bed' ? [[H.x - 0.2, F + 1.9, H.z + 0.3], [H.x - 2.1, F + 0.7, H.z - 0.9]] : [[H.x + 0.7, F + 1.5, H.z + 2.75], [H.x + 2.4, F + 0.85, H.z + 0.95]];
      // cloth above his underside, right under him (5 cm grid): how far it sticks into him
      let into = 0, gapMin = 1e9; const v = new THREE.Vector3(), RC = new THREE.Raycaster(), hits = []; const soft = []; scene.traverse(o => { if (o.isMesh && o.material.userData && o.material.userData.surfaceKey && SURFACES[o.material.userData.surfaceKey].soft) { const w = o.getWorldPosition(v); if (Math.hypot(w.x - H.x, w.z - H.z) < 6 && !o.isInstancedMesh) soft.push(o); } });
      let deep = 0; for (const k in B.low) { const [x, z] = k.split(',').map(q => q * 0.08); if (B.low[k] - F > 1.05) continue; RC.set(new THREE.Vector3(x, F + 2.4, z), new THREE.Vector3(0, -1, 0)); const h = RC.intersectObjects(soft, false)[0]; if (!h || h.point.y - F > 0.95) continue; const g = B.low[k] - h.point.y; into = Math.max(into, -g); gapMin = Math.min(gapMin, g); }
      out.clothInHim = +into.toFixed(3); out.nearest = +gapMin.toFixed(3); out.a = __shot(...eye);
      const e2 = place === 'bed' ? [[H.x - 0.55, F + 0.95, H.z - 0.6], [H.x - 2.1, F + 0.65, H.z - 0.8]] : [[H.x + 2.9, F + 1.0, H.z + 2.6], [H.x + 2.5, F + 0.62, H.z + 1.0]];
      out.b = __shot(...e2); for (const n of ['head', 'body', 'lLeg', 'rLeg']) { const o = { head: keloHead, body: keloBody, lLeg: keloLeftLeg, rLeg: keloRightLeg }[n], q = new THREE.Vector3(); let m = 1e9; const sk = n === 'body' ? [keloHead, keloLeftLeg, keloRightLeg, keloLeftArm, keloRightArm] : []; const go = e => { if (sk.includes(e) || !e.visible) return; if (e.isMesh) { const p = e.geometry.attributes.position; for (let i = 0; i < p.count; i++) m = Math.min(m, q.fromBufferAttribute(p, i).applyMatrix4(e.matrixWorld).y); } e.children.forEach(go); }; go(o); out['low_' + n] = +(m - F).toFixed(3); }
      if (typeof softRests !== 'undefined') out.rest = { ms: +softRestMs.toFixed(2), live: softRests.filter(p => p.live).map(p => p.name + ' ' + Math.max(...p.live.d).toFixed(3) + ' still ' + p.live.still) }; return out;
    }, place);
    'ab'.split('').forEach(k => { fs.writeFileSync(path.join(OUT, `${place}-${k}.png`), Buffer.from(r[k].split(',')[1], 'base64')); delete r[k]; });
    console.log(place, JSON.stringify(r));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
