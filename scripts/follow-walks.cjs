// Does anything stand black before the lens while Follow goes along with him (BUG-332)? He walks from machine to machine in the Workshop and in the
// north building with things on and in his hands; every picture of every walk is looked at: the share of it that is nearly black, and the largest share
// one solid thing takes up within FCAM reach of the lens (a grid of rays).
//   SITE=_site node scripts/follow-walks.cjs <out dir> <walk> [hour] [high|balanced|fast]     (walks: see WALKS; RAYS=1: the rays alone, nothing drawn)
// Setup: free will paused, the things given to him; the walks are the game's own visits (goIntoWorkshop).
const WALKS = {
  board: { held: 'board', keys: ['lumberrack', 'planer', 'tablesaw'] },                 // north 3, a 2.4 m board
  helmet: { held: 'helmet', keys: ['haasvs1', 'taurus', 'haasvs3'] },                               // north 1
  hood: { hood: true, spots: [[2.8, -17.3], [-2.8, -16.4], [-1, -12]] },                 // Workshop 1, the welding hood on his head
  plank: { held: 'board', spots: [[-2.8, -16.4], [2.8, -17.3], [0.5, -12]] },            // Workshop 1, the board
  line5: { held: 'helmet', spots: [[-0.6, -3.2], [-3.4, -3.5], [-3.45, 0.6], [-3.4, -3.5], [2.2, 3.0]], floor: 2 },   // (fix/factory-line5: past the AOI at (50, -8), to the printer and back)
  line: { held: 'helmet', keys: ['pcbmill', 'paste', 'pnp', 'aoi', 'paste', 'encbench'] },   // Workshop 2, the electronics line (BUG-352: the lens inside a machine)
  job: { job: 'pcbline', floor: 2 },                                                   // the REAL electronics job from the design to the end, the board through the line (BUG-352); its machines run a few seconds
  printers: { held: 'helmet', keys: ['mjf', 'dmls', 'ebm'] }                            // north 2
};
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '..'), { serve, boot } = require('./perf-lib.cjs');
const [OUT, NAME, HOUR = '13', LEVEL = 'high'] = process.argv.slice(2), MOST = +(process.env.MOST || 400);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(R, process.env.SITE || '_site'));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, seed: 11, settle: 1500, clock: true, width: 384, height: 216, nodraw: true });
  page.on('console', m => { if (/walk|reach/i.test(m.text()) && m.type() === 'warning') console.log('W', m.text().slice(0, 200)); });
  console.log('booted');
  const told = setInterval(() => page.evaluate(() => [window.__leg, window.__end, state.moodTitle, state.speechBubble, indoorTrip.active, workshopTrip.floor].join(' | ').slice(0, 300)).then(t => console.log('...', t), () => {}), 30000);
  const info = await page.evaluate(async ([W, HOUR]) => { window.__stepMs = 1000 / 30; window.__warp = true;
    decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; freeQueue.length = 0;
    const cal = ensureCalendar(); cal.epoch -= ((+HOUR - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); inSnow = () => false; state.cameraMode = 'follow';
    const wait = ms => new Promise(q => setTimeout(q, ms)); buildWorkshop3D(); let free = 0; for (let i = 0; i < 1500 && free < 5; i++) { free = keloIsFree() && !state.isPracticing && !state.isWalking && !state.riding ? free + 1 : 0; await wait(200); }
    if (free < 5) throw new Error('never free: ' + state.moodTitle);   // (moved in the middle of a ride, the scooter was put down at his feet in the Workshop)
    if (W.job) {   // (all known and in stock; the long runs short, so the job is one visit after another)
      const w = workshopState(); w.kept = w.kept || {}; for (const [k, d] of Object.entries(WORKSHOP_MACHINES)) { w.known[k] = w.known[d.learnAs || k] = { at: Date.now(), from: [] }; for (const s of jobNeeds(d, {})) { const S = WORKSHOP_SUPPLIES[s]; if (S && !supplyOwned(s)) { state.toolInventory.push(S.ask); w.kept[S.ask.toLowerCase()] = 1; } } }
      for (const C of [WS_CYCLES, WS_STATION_CYCLES]) for (const c of Object.values(C)) { const h = 6000 / wsWorldHourMs(); if (Array.isArray(c.steps)) c.steps = c.steps.map(([re]) => [re, h]); if (c.hours) c.hours = h; }
      const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...o }; keloGroup.position.set(o.x, keloGroup.position.y, o.z); keloSimSnap();
      window.__boxes = {}; window.__leg = 0; window.__n = 1; window.__end = null; let ran = null; runMachineJob(W.job, {}).then(r => { ran = String(r); }, e => { ran = 'threw ' + e.stack; });
      for (let i = 0; i < 3000 && !(indoorTrip.active && workshopTrip.floor === W.floor); i++) { await wait(100); if (ran && ran !== 'waiting') return 'the job did not start: ' + ran + ' ' + state.speechBubble; }
      // (over: it answered, no machine of his is at work and he is out again)
      window.__over = () => ran && ran !== 'waiting' && !indoorTrip.active && !(workshopState().cycles || []).length; const id = setInterval(() => { if (__over()) { __end = ran; clearInterval(id); } }, 200);
      __stopWhen = () => true; await wait(10); window.__step = () => __frames(4); return 'ok ' + ran;
    }
    const known = W.keys ? W.keys.filter(k => WORKSHOP_MACHINES[k]) : []; if (W.keys && known.length < 2) return 'keys: ' + Object.values(WORKSHOP_MACHINES).map(m => m.key + ' ' + (m.building || 'ws') + (m.floor || 1)).join(', ');
    const thing = () => {
      if (W.held === 'board') { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.2), new THREE.MeshStandardMaterial({ color: 0xb08a58, roughness: 0.8 }))); g.scale.setScalar(1.6); g.userData.realSize = true; g.userData.itemName = 'A long oak board'; return g; }
      const g = buildItemModel3D('A hard hat', { label: false }); return g;
    };
    window.__boxes = {}; window.__leg = 0; window.__end = null; window.__on = false;
    const act = async () => { __leg++; if (__leg === 1) { if (W.hood) { const s = weldSetupState(); s.hoodAt = 'head'; weldRig.active = true; syncWeldRig(); } else setCarriedObject(thing(), 0, { inHand: true }); await wait(2500); __stopWhen = () => true; __on = true; } else await wait(700); return true; };
    const stops = W.keys ? known.map(key => ({ key, act })) : W.spots.map(([x, z]) => ({ floor: W.floor || 1, stand: { x, z, face: Math.PI }, act }));
    const site = known.length && WORKSHOP_MACHINES[known[0]].building === 'north' && typeof northSite === 'function' ? northSite() : workshopSite();
    const o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...o }; keloGroup.position.set(o.x, keloGroup.position.y, o.z); keloSimSnap();
    goIntoWorkshop({ title: 'Walks', stops }).then(r => { __end = JSON.stringify(r); }, e => { __end = 'error ' + e.stack; }); window.__n = stops.length;
    await new Promise(q => { const f = window.__every = () => { if (__on || __end !== null) { window.__every = null; q(); } }; const id = setInterval(() => { if (window.__every) f(); else clearInterval(id); }, 30); });
    window.__step = () => __frames(2);
    window.__cv = Object.assign(document.createElement('canvas'), { width: 96, height: 54 }); window.__cx = __cv.getContext('2d', { willReadFrequently: true });
    return 'ok ' + __end;
  }, [WALKS[NAME], HOUR]);
  clearInterval(told); console.log(NAME, info); if (!/^ok/.test(info)) { await browser.close(); srv.close(); return; }
  let inside = 0, near = 0, most = 0, fillMost = 0, bad = 0, n = 0; const last = []; const t0 = Date.now();
  for (; n < MOST; n++) {
    const r = await page.evaluate(async RAYS => {
      __nodraw = true; await __step(); if (__end !== null || __leg >= __n) return null; let b = 0, u = null;
      if (!RAYS) { __nodraw = false; for (let j = 0; j < (window.__w2 ? 1 : 3); j++) { if (postComposer) postComposer.render(); else renderer.render(scene, camera); } __w2 = true; __cx.drawImage(renderer.domElement, 0, 0, 96, 54); u = renderer.domElement.toDataURL('image/jpeg', 0.8); __nodraw = true; const d = __cx.getImageData(0, 0, 96, 54).data; for (let k = 0; k < d.length; k += 4) if ((d[k] + d[k + 1] + d[k + 2]) / 3 < 14) b++; b /= 96 * 54; }
      camera.updateMatrixWorld(); const R = new THREE.Raycaster(), v = new THREE.Vector2(), S = new THREE.Sphere(), v3 = new THREE.Vector3(), list = [], cnt = new Map();
      scene.traverseVisible(o => { if (!o.isMesh || !o.material || !o.geometry || o.isSkinnedMesh) return; const m = [].concat(o.material)[0]; if (m.visible === false || (m.transparent && m.opacity < 0.5)) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (S.center.distanceTo(camera.position) < S.radius + 1.5) list.push(o); });
      for (let x = 0; x < 12; x++) for (let y = 0; y < 7; y++) { R.setFromCamera(v.set((x + 0.5) / 6 - 1, 1 - (y + 0.5) / 3.5), camera); R.near = camera.near; R.far = 1.5; const h = R.intersectObjects(list, false)[0]; if (h) { const e = cnt.get(h.object) || [0, 9]; e[0]++; e[1] = Math.min(e[1], h.distance); cnt.set(h.object, e); } }
      const top = [...cnt].sort((p, q) => q[1][0] - p[1][0])[0], nm = o => { const a = []; for (; o && o !== scene; o = o.parent) a.push(o.name || o.type); return a.slice(0, 4).join('<'); };
      const P = camera.position, inside = Object.keys(WORKSHOP_MACHINES).filter(k => { const m = workshopModel(k); if (!m || !m.parent) return false; const B = __boxes[k] || (__boxes[k] = new THREE.Box3().setFromObject(m)); if (!B.containsPoint(P)) return false;
        // (its box alone takes in the air over it beside its signal lamp, where the lens may well be: some of it has to be over the lens and under it)
        return [1, -1].every(y => { R.set(P, v3.set(0, y, 0)); R.near = 0; R.far = 6; R.camera = camera; const sides = new Map(); m.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(q => { if (!sides.has(q)) { sides.set(q, q.side); q.side = THREE.DoubleSide; } }); }); const hit = R.intersectObject(m, true).length > 0; sides.forEach((q, k) => { k.side = q; }); return hit; }); });
      return { inside: inside.join(), cam: P.toArray().map(v => +v.toFixed(2)), him: keloGroup.position.toArray().map(v => +v.toFixed(2)), reach: +fcamView.reach.toFixed(2), head: +P.distanceTo(keloHead.getWorldPosition(new THREE.Vector3())).toFixed(2), b, u, f: top ? top[1][0] / 84 : 0, d: top ? +top[1][1].toFixed(2) : 0, who: top ? nm(top[0]) : '', leg: __leg, what: state.moodTitle, v: ((V, f = v => v === undefined ? null : +(+v).toFixed(2)) => ({ s: [f(V.s.x), f(V.s.y), f(V.s.z)], yaw: f(V.yaw), room: f(V.room), short: V.short, round: V.round, stuck: f(V.stuckT), cuts: V.cuts, boxed: Boolean(V.boxed), open: [...fcamOpened.keys()].map(nm) }))(fcamView), fades: fcamFades.size, far: +camera.position.distanceTo(keloGroup.position).toFixed(1) };
    }, Boolean(process.env.RAYS));
    if (!r) break;
    if (r.u) fs.writeFileSync(path.join(OUT, String(n).padStart(4, '0') + '.jpg'), Buffer.from(r.u.split(',')[1], 'base64')); delete r.u;
    most = Math.max(most, r.b); fillMost = Math.max(fillMost, r.f); if (r.b > 0.6 || r.f > 0.6) bad++;
    last.push(n + ' ' + JSON.stringify(r)); if (last.length > 25) last.shift(); if (r.inside && !inside) console.log('BEFORE it was in the box:\n  ' + last.join('\n  '));   // (what the lens did in the moments before)
    delete r.v; if (r.inside) inside++; if (r.head < 1.5) near++; if (r.b > 0.45 || r.f > 0.3 || r.inside || r.head < 1.5) console.log(n, JSON.stringify(r));
  }
  console.log(`${NAME}: ${n} pictures, black at most ${(most * 100).toFixed(0)} %, one near thing at most ${(fillMost * 100).toFixed(0)} %, over 60 %: ${bad}; lens in a machine's box ${inside}, within 1.5 u of his head ${near}; page errors ${errors.length}; ${Math.round((Date.now() - t0) / 1000)} s`);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
