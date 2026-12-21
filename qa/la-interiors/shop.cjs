// Night in LA with full traffic: frame times, shader programs, and shots of a car behind another.
// node carlights.cjs <siteRoot> <tag> <port> [gfx]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [ROOT, TAG, PORT, GFX = 'balanced', WANT = 'ps-board', SHOP = 'pacificSurf', MODE = 'visit'] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5], process.argv[6], process.argv[7], process.argv[8], process.argv[9]];
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream' };
const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 640, height: 360 } });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; page.on('pageerror', e => { errs.push(e.message); if (errs.length < 3) console.log('STACK', e.stack); });
  await page.route('**/*', r => r.request().url().startsWith(`http://localhost:${PORT}`) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await page.addInitScript(g => { try { localStorage.setItem('kelo-graphics', g); } catch (e) {} }, GFX);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 300000 });
  await page.waitForFunction(() => typeof state !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup && typeof scene !== 'undefined', null, { timeout: 300000 });
  await page.waitForTimeout(8000);
  await page.evaluate(() => ensureLaLoaded()); await page.waitForFunction(() => typeof laSetUnlocked === 'function' && typeof laTripTeleport === 'function', null, { timeout: 120000 });
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  console.log('teleport', await page.evaluate(async () => { for (let i = 0; i < 600; i++) { if (laTripTeleport()) return 'true after ' + i; await new Promise(r => setTimeout(r, 1000)); } return JSON.stringify({ free: typeof keloIsFree === 'function' && keloIsFree(), busy: state.isBusy, act: state.currentActivity, trip: indoorTrip.active, riding: state.riding }); }));
  await page.waitForFunction(() => typeof laWorld !== 'undefined' && laWorld && laWorld.traffic && laWorld.traffic.cars.length, null, { timeout: 180000 });

  await page.evaluate(() => { walletEarn(300, 'test', 'QA test money'); });
  const seen0 = {};
  const t0 = Date.now(), log = (...a) => console.log(TAG, ((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  await page.evaluate(() => { trySetHour(12); window.__takes = []; const o = laStockTake; laStockTake = async function (st, slot) { window.__lastSlot = slot; window.__lastSt = st; const r = await o.apply(this, arguments); window.__takes.push({ id: slot.id, kind: slot.kind, k: slot.k, taken: slot.taken, mesh: r && r.name });
      if (r && !window.__smp) { window.__smp = []; const t0 = performance.now(), U = laM(1), bx = new THREE.Box3(), v = new THREE.Vector3(), w = new THREE.Vector3();
        const f = () => { const t = performance.now() - t0; if (t > 14000) return; try { bx.setFromObject(r); keloRightHand.getWorldPosition(v); keloHead.getWorldPosition(w); const fy = keloGroup.position.y;
          window.__smp.push({ t: Math.round(t), par: r.parent === keloGroup ? 'kelo' : r.parent === scene ? 'scene' : String(r.parent && r.parent.type), lo: +((bx.min.y - fy) / U).toFixed(3), hi: +((bx.max.y - fy) / U).toFixed(3), gap: +(bx.distanceToPoint(keloRightHand.localToWorld(new THREE.Vector3(-0.024, -KELO_PALM, 0))) / U).toFixed(3), cx: +(Math.hypot((bx.min.x + bx.max.x) / 2 - v.x, (bx.min.z + bx.max.z) / 2 - v.z) / U).toFixed(3), hand: +((v.y - fy) / U).toFixed(3), head: +((w.y - fy) / U).toFixed(3), walk: state.isWalking ? 1 : 0, up: keloHand.up ? (keloHand.up.attached ? 'att' : 'reach') : '', pose: Boolean(indoorTrip.pose), carried: carriedObject === r }); } catch (e) { window.__smpErr = String(e); } setTimeout(f, 60); }; setTimeout(f, 0); }
      return r; }; renderer.domElement.dataset.main = '1'; const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st); });
  // Indoor-safe shots: the camera is placed from the subject outward and pulled in to stop short of the
  // first wall/fixture between them (raycast); the frame is drawn straight to the canvas (no post: no bloom)
  // in the same task as it is read back, so the game's trip camera never gets a frame to move it.
  const shot = async (n, view) => { if (process.env.NOSHOT) return;
    const r = await page.evaluate(({ v, SHOP }) => {
      const k = keloGroup.position, U = laM(1), V = THREE.Vector3;
      const skip = new Set(); keloGroup.traverse(o => skip.add(o)); if (carriedObject) carriedObject.traverse(o => skip.add(o));
      const meshes = []; scene.traverseVisible(o => { if ((o.isMesh || o.isInstancedMesh) && !skip.has(o) && !o.isSprite) meshes.push(o); });
      const place = (tgt, want) => { const d = want.clone().sub(tgt), L = d.length(); d.normalize(); const rc = new THREE.Raycaster(tgt, d, 0.05, L); const h = rc.intersectObjects(meshes, false).find(x => x.distance > 0.35 * U);
        const dist = h ? Math.max(0.6 * U, h.distance - 0.3 * U) : L; return { pos: tgt.clone().add(d.multiplyScalar(dist)), clamp: h ? +(h.distance / U).toFixed(2) : null, hit: h ? h.object.name || h.object.type : null }; };
      let tgt, want;
      if (v && v.slot) { const st = window.__lastSt || laWorld.shops[SHOP].stock, inner = st.group.parent, sl = v.slot, sh = laWorld.shops[SHOP] || {};
        const br = (sh.browse || []).find(b => b.items && b.items.includes(sl.id)) || sh.entryIn || { x: sl.x, z: sl.z + 3 * U };
        inner.updateMatrixWorld(true); tgt = inner.localToWorld(new V(sl.x, sl.y, sl.z));
        const dx = br.x - sl.x, dz = br.z - sl.z, l = Math.hypot(dx, dz) || 1; want = inner.localToWorld(new V(sl.x + dx / l * 3.4 * U + dz / l * 1.2 * U, sl.y + 0.7 * U, sl.z + dz / l * 3.4 * U - dx / l * 1.2 * U)); }
      else { const f = new V(); keloGroup.getWorldDirection(f); f.y = 0; f.normalize(); const bb = new THREE.Box3().setFromObject(keloGroup), h = bb.max.y - bb.min.y;
        const side = Array.isArray(v) ? v : null, d = h * (v === 'front2' ? 2.1 : 1.5);
        tgt = new V(k.x, bb.min.y + h * 0.5, k.z);
        want = side ? new V(k.x + f.x * side[2] * U + f.z * side[0] * U, bb.min.y + side[1] * U, k.z + f.z * side[2] * U - f.x * side[0] * U) : new V(k.x + f.x * d, bb.min.y + h * 0.75, k.z + f.z * d); }
      // (blocked short of where it should be: the same distance turned round him, the freest view wins, front first)
      let P = place(tgt, want); const L0 = want.distanceTo(tgt);
      if (P.clamp !== null && P.clamp * U < 0.8 * L0) { const off = want.clone().sub(tgt);
        for (const deg of [25, -25, 50, -50, 75, -75, 100, -100, 140, -140]) { const o2 = off.clone().applyAxisAngle(new V(0, 1, 0), deg * Math.PI / 180), Q = place(tgt, tgt.clone().add(o2));
          const free = Q.clamp === null ? L0 : Q.clamp * U, was = P.clamp === null ? L0 : P.clamp * U; if (free > was + 0.01) { P = Q; P.turned = deg; } if (P.clamp === null) break; } }
      const keep = { p: camera.position.clone(), q: camera.quaternion.clone() }, sz = renderer.getSize(new THREE.Vector2());
      camera.position.copy(P.pos); camera.lookAt(tgt); camera.updateMatrixWorld(true);
      renderer.setSize(1280, 720, false); camera.aspect = 1280 / 720; camera.updateProjectionMatrix();
      renderer.render(scene, camera); const url = renderer.domElement.toDataURL('image/png');
      renderer.setSize(sz.x, sz.y, false); camera.aspect = sz.x / sz.y; camera.updateProjectionMatrix(); camera.position.copy(keep.p); camera.quaternion.copy(keep.q);
      return { url, cam: { d: +(P.pos.distanceTo(tgt) / U).toFixed(2), clampedAt: P.clamp, hit: P.hit, turned: P.turned || 0 } };
    }, { v: view, SHOP });
    fs.writeFileSync(path.join(OUT, `${TAG}-${n}.png`), Buffer.from(r.url.split(',')[1], 'base64'));
    log('shot', n, JSON.stringify(r.cam)); };
  await page.evaluate(() => walletEarn(300, 'test', 'QA money for a longboard'));
  const slotOf = id => page.evaluate(id => { const st = laWorld.shops[SHOPID || 'pacificSurf'].stock; const s = st.slots.find(x => x.id === id && !x.taken); return s ? { x: s.x, y: s.y, z: s.z, k: s.k, id: s.id } : null; }, id);
  await page.evaluate(s => { window.SHOPID = s; }, SHOP);
  const want = MODE === 'rent' ? 'ps-rental' : MODE === 'rentbike' ? 'sb-rental' : WANT;
  await page.evaluate(m => { window.STK = m === 'rentbike' ? 'rackStock' : 'stock'; }, MODE);
  if (MODE === 'audition') {
    await page.evaluate(() => { window.SHOPID = 'casting';
      window.__ev = []; const o = setCarriedObject; setCarriedObject = function (obj, ms, opts) { window.__ev.push({ t: Math.round(performance.now()), mood: state.moodTitle, carry: obj ? obj.name : null, from: opts && opts.from ? (opts.from.isObject3D ? opts.from.name || 'obj' : 'point') : null, to: opts && opts.to ? 'point' : null, parent: opts && opts.parent ? 'room' : null, stow: Boolean(opts && opts.stow) }); return o.apply(this, arguments); };
      window.__au = laAudition(laWorld).then(r => (window.__done2 = { booked: r ? r.id : null }), e => (window.__done2 = { err: String(e) })); });
    for (let i = 0; i < 900 && !(await page.evaluate(() => window.__done2)); i++) { const s = await page.evaluate(() => ({ mood: state.moodTitle, carry: carriedObject ? carriedObject.name : null, down: Boolean(keloHand.down), sit: Boolean(state.isSitting) }));
      const key = JSON.stringify(s); if (!seen0[key]) { seen0[key] = 1; log(key); }
      if (s.carry && /notice/.test(s.carry) && !seen0.a1) { seen0.a1 = 1; await page.waitForTimeout(400); await shot('au-1-unpinned', [1.2, 1.5, 1.6]); }
      if (s.down && /notice/.test(s.carry || '') && !seen0.a2) { seen0.a2 = 1; }
      if (!s.carry && seen0.a1 && !seen0.a3 && await page.evaluate(() => Boolean(laWorld.studio.notices.left))) { seen0.a3 = 1; await page.waitForTimeout(800); await shot('au-2-on-table', [1.4, 1.7, 1.0]); }
      await page.waitForTimeout(250); }
    log('done', JSON.stringify(await page.evaluate(() => window.__done2)));
    log('left', JSON.stringify(await page.evaluate(() => { const L = laWorld.studio.notices.left; if (!L) return null; const v = L.paper.getWorldPosition(new THREE.Vector3()); return { notice: L.notice.id, boardHidden: !L.notice.holder.visible, paperY_m: +((v.y - laWorld.studio.notices.oi.getWorldPosition(new THREE.Vector3()).y) / laM(1)).toFixed(3), rotX: +L.paper.rotation.x.toFixed(2), parentIsRoom: L.paper.parent === laWorld.studio.notices.oi }; })));
    log('models', JSON.stringify(await page.evaluate(() => { const o = []; laWorld.studio.notices.oi.traverse(c => { if (c.userData && c.userData.blenderModel) o.push(c.userData.blenderModel); }); return o; })));
    log('events', JSON.stringify(await page.evaluate(() => window.__ev)));
    log('page errors', errs.length, JSON.stringify(errs.slice(0, 3)));
    await b.close(); srv.close(); process.exit(0);
  }
  if (MODE === 'makeup') {
    // make-up at the mirror: role WANT index of LA_ROLES, costume SHOP index; laMakeup then laCostumeReturn (shoot skipped)
    await page.evaluate(({ ri, ci }) => { window.SHOPID = 'costume'; const r = Object.assign({}, LA_ROLES[ri]); r.costume = r.costumes[ci]; window.__role = r;
      window.__ev = []; const o = setCarriedObject; setCarriedObject = function (obj, ms, opts) { const hp = keloHead.getWorldPosition(new THREE.Vector3()), to = opts && opts.to;
        window.__ev.push({ t: Math.round(performance.now()), mood: state.moodTitle, carry: obj ? obj.name : null, from: opts && opts.from ? (opts.from.isObject3D ? opts.from.name || 'obj' : 'point') : null, toFromHead: to ? +(Math.hypot(to.x - hp.x, to.y - hp.y, to.z - hp.z) / laM(1)).toFixed(2) : null, stage: (laStageCostume || []).map(w => w.kind).join(',') }); return o.apply(this, arguments); };
      window.__mk = laMakeup(laWorld, r).then(() => (window.__made = 1), e => (window.__made = 'err ' + e)); }, { ri: +WANT, ci: +SHOP });
    log('role', await page.evaluate(() => window.__role.id + ' | ' + window.__role.costume.label + ' | ' + window.__role.costume.wear.map(w => w.kind).join(',')));
    let n = 0;
    for (let i = 0; i < 600 && !(await page.evaluate(() => window.__made)); i++) { const s = await page.evaluate(() => ({ mood: state.moodTitle, carry: carriedObject ? carriedObject.name : null, stage: (laStageCostume || []).map(w => w.kind).join(','), down: Boolean(keloHand.down), up: Boolean(keloHand.up) }));
      const key = JSON.stringify(s); if (!seen0[key]) { seen0[key] = 1; log(key); }
      if (s.down && n < 4 && /Brushing|Sticking|Pinning|visor/.test(s.mood)) { n++; await shot('mk-' + n, [0.9, 1.75, 1.0]); }
      if (/blush|badge/.test(s.stage) && !seen0.face) { seen0.face = 1; await page.waitForTimeout(500); await shot('mk-face', [0.0, 1.8, 1.3]); }
      await page.waitForTimeout(250); }
    log('made', await page.evaluate(() => window.__made));
    await shot('mk-wearing', 'front2');
    log('kit', JSON.stringify(await page.evaluate(() => { const k = laWorld.studio.costume.kit; return { blush: k.blush && k.blush.kind, on: k.stars.concat(k.props).filter(p => p.on).map(p => p.key), hidden: k.stars.concat(k.props).filter(p => !p.holder.visible).map(p => p.key), brushBack: k.tools.brush.holder.visible, models: Object.fromEntries(Object.entries(k.tools).map(([n, t]) => [n, t.holder.children[0] && t.holder.children[0].isMesh ? 'stand-in' : 'glb'])) }; })));
    await page.evaluate(() => { window.__rt = laCostumeReturn(laWorld).then(() => (window.__back = 1), e => (window.__back = 'err ' + e)); });
    for (let i = 0; i < 600 && !(await page.evaluate(() => window.__back)); i++) { const s = await page.evaluate(() => ({ mood: state.moodTitle, carry: carriedObject ? carriedObject.name : null, stage: (laStageCostume || []).map(w => w.kind).join(','), down: Boolean(keloHand.down) }));
      const key = JSON.stringify(s); if (!seen0[key]) { seen0[key] = 1; log(key); }
      if (s.carry && s.down && /Wiping/.test(s.mood) && !seen0.wipe) { seen0.wipe = 1; await shot('mk-wipe', [0.9, 1.75, 1.0]); }
      await page.waitForTimeout(250); }
    log('back', await page.evaluate(() => window.__back), JSON.stringify(await page.evaluate(() => { const k = laWorld.studio.costume.kit; return { stage: laStageCostume, blush: k.blush, on: k.stars.concat(k.props).filter(p => p.on).length, hidden: k.stars.concat(k.props).filter(p => !p.holder.visible).length, brush: k.tools.brush.holder.visible }; })));
    log('events', JSON.stringify(await page.evaluate(() => window.__ev)));
    log('office models', JSON.stringify(await page.evaluate(() => { const o = []; laWorld.studio.notices.oi.traverse(c => { if (c.userData && c.userData.blenderModel) o.push(c.userData.blenderModel); }); return o; })));
    log('page errors', errs.length, JSON.stringify(errs.slice(0, 3)));
    await b.close(); srv.close(); process.exit(0);
  }
  if (MODE === 'studio') {
    // costume: the role's pieces off the shelves and on, then (shoot skipped) given back
    await page.evaluate(() => { window.SHOPID = 'costume'; const r = Object.assign({}, LA_ROLES.find(x => x.costumes && x.costumes[0].wear.filter(w => LA_COSTUME_WORN.includes(w.kind)).length >= 2)); r.costume = r.costumes[0]; window.__role = r;
      window.__ev = []; const o = setCarriedObject; setCarriedObject = function (obj, ms, opts) { window.__ev.push({ t: Math.round(performance.now()), carry: obj ? obj.name : null, from: opts && opts.from ? (opts.from.isObject3D ? opts.from.name : 'point') : null, to: opts && opts.to ? 'point' : null, stage: (laStageCostume || []).map(w => w.kind).join(',') }); return o.apply(this, arguments); };
      window.__mk = laMakeup(laWorld, r).then(() => (window.__made = 1), e => (window.__made = 'err ' + e)); });
    for (let i = 0; i < 400 && !(await page.evaluate(() => window.__made)); i++) { const s = await page.evaluate(() => ({ mood: state.moodTitle, carry: carriedObject ? carriedObject.name : null, stage: (laStageCostume || []).map(w => w.kind).join(','), ev: window.__ev.length }));
      const key = JSON.stringify(s); if (!seen0[key]) { seen0[key] = 1; log(key); }
      if (s.carry && !seen0.shot) { seen0.shot = 1; await page.waitForTimeout(600); await shot('costume-1-taking', [1.6, 1.5, 1.2]); }
      await page.waitForTimeout(700); }
    log('made', await page.evaluate(() => window.__made), 'role', await page.evaluate(() => window.__role.id + ' ' + window.__role.costume.label));
    log('pieces', JSON.stringify(await page.evaluate(() => laWorld.studio.costume.pieces.filter(p => p.on).map(p => ({ k: p.key, shelfVisible: p.holder.visible }))) ));
    log('head scale', JSON.stringify(await page.evaluate(() => { const v = new THREE.Vector3(); keloHead.getWorldScale(v); return v.toArray().map(x => +x.toFixed(3)); })));
    await shot('costume-2-wearing', 'front2');
    await page.evaluate(() => { window.__rt = laCostumeReturn(laWorld).then(() => (window.__back = 1), e => (window.__back = 'err ' + e)); });
    for (let i = 0; i < 400 && !(await page.evaluate(() => window.__back)); i++) { const s = await page.evaluate(() => ({ mood: state.moodTitle, carry: carriedObject ? carriedObject.name : null, stage: (laStageCostume || []).map(w => w.kind).join(',') }));
      const key = JSON.stringify(s); if (!seen0[key]) { seen0[key] = 1; log(key); } await page.waitForTimeout(700); }
    log('back', await page.evaluate(() => window.__back), JSON.stringify(await page.evaluate(() => ({ on: laWorld.studio.costume.pieces.filter(p => p.on).length, hidden: laWorld.studio.costume.pieces.filter(p => p.holder && !p.holder.visible).length, stage: laStageCostume }))));
    log('events', JSON.stringify(await page.evaluate(() => window.__ev)));
    await shot('costume-3-back', { slot: await page.evaluate(() => { const p = laWorld.studio.costume.pieces[0]; return null; }) } || 'front2');
    log('page errors', errs.length, JSON.stringify(errs.slice(0, 3)));
    await b.close(); srv.close(); process.exit(0);
  }
  const before = await page.evaluate(id => laWorld.shops[SHOPID][STK].slots.filter(s => s.id === id && !s.taken).length, want);
  log('free slots before', want, before);
  if (MODE === 'rent' || MODE === 'rentbike') await page.evaluate(m => { window.__visit = (m === 'rent' ? laRentSurfboard : laRentBike)(laWorld).then(() => (window.__done = { rented: true }), e => (window.__done = { err: String(e) })); }, MODE);
  else { await page.evaluate(s => { window.__go = laGoTo(s).then(() => (window.__there = 1)); }, SHOP);
    for (let i = 0; i < 300 && !(await page.evaluate(() => window.__there)); i++) { if (i % 10 === 0) log('going', await page.evaluate(() => state.moodTitle)); await page.waitForTimeout(2000); }
    log('at', SHOP, 'stock', JSON.stringify(await page.evaluate(() => { const st = laWorld.shops[SHOPID].stock; return { ready: st.ready, slots: st.slots.length }; })));
    await page.evaluate(w => { window.__visit = laShopVisit(SHOPID, w).then(b => (window.__done = { bought: b })); }, WANT); }
  const seen = {};
  for (let i = 0; i < 900; i++) {
    const s = await page.evaluate(() => ({ carry: carriedObject ? carriedObject.name : null, bal: walletBalance(), done: window.__done || null, bubble: state.speechBubble, mood: state.moodTitle, takes: window.__takes.length, rides: (() => { const b = carriedObject || keloGroup.children.find(c => /la-garment-cruiser/.test(c.name)); return b ? b.name + '@' + (b.parent === keloGroup ? 'kelo' : b.parent && b.parent.type) : null; })() }));
    const key = [s.carry, s.bubble, s.mood, s.takes].join('|');
    if (!seen[key]) { seen[key] = 1; log(JSON.stringify(s)); }
    if (s.takes && !seen.c1) { seen.c1 = 1; const sl = await page.evaluate(() => { const s = window.__lastSlot; return { x: s.x, y: s.y, z: s.z, id: s.id }; }); await shot('1-display-after-take', { slot: sl }); await shot('2-holding-front', 'front'); await shot('2b-holding-side', [1.2, 2.0, 2.4]); }
    if (s.takes && !seen.held && await page.evaluate(() => Boolean(carriedObject && carriedObject.parent === keloGroup && !keloHand.up))) { seen.held = 1;
      log('held', JSON.stringify(await page.evaluate(() => { const U = laM(1), o = carriedObject, bx = new THREE.Box3().setFromObject(o), p = keloRightHand.localToWorld(new THREE.Vector3(-0.024, -KELO_PALM, 0)), fy = keloGroup.position.y;
        return { palmGap_cm: +(bx.distanceToPoint(p) / U * 100).toFixed(2), lo: +((bx.min.y - fy) / U).toFixed(3), hi: +((bx.max.y - fy) / U).toFixed(3), palmY: +((p.y - fy) / U).toFixed(3), walking: state.isWalking }; })));
      await shot('3-held-front', 'front'); await shot('3b-held-side', [1.2, 1.6, 1.6]); }
    if (MODE === 'rentbike' && /Setting the saddle/.test(s.mood || '') && !seen.adj) { seen.adj = 1; await page.waitForTimeout(900); await shot('adjust-saddle', [1.3, 1.3, 0.4]); }
    if (MODE === 'rentbike' && /Riding a beach cruiser/.test(s.mood || '') && /cruiser@kelo/.test(s.rides || '') && !seen.ride) { seen.ride = Date.now(); }
    if (seen.ride && !seen.rideShot && Date.now() - seen.ride > 6000) { seen.rideShot = 1;
      // feet and seat over 6 s of riding, every frame (requestAnimationFrame), as drawn
      log('ride-frames', JSON.stringify(await page.evaluate(() => new Promise(done => { const U = laM(1), V = THREE.Vector3, st = { n: 0, foot: 0, seat: -1e9, seatLo: 1e9, crank0: null, crank: 0, post: null }; const t0 = performance.now();
        const f = () => { try { const b = laCruise.bike; if (b && laCruise.w >= 1) { keloGroup.updateMatrixWorld(true); const peds = [1, -1].map(s => laCruisePedal(b, s, new V()));
          const fd = [keloLeftFoot, keloRightFoot].map(ft => { const q = ft.localToWorld(new V(0, -KELO_IK.ankle, LA_CRUISE.ball)); return Math.min(...peds.map(p => p.distanceTo(q))) / U * 100; });
          st.foot = Math.max(st.foot, ...fd); const sad = laCruiseSaddle(b, new V()); const hm = keloLeftLeg.getWorldPosition(new V()).add(keloRightLeg.getWorldPosition(new V())).multiplyScalar(0.5);
          let low = 1e9; const arms = new Set(); [keloLeftArm, keloRightArm].forEach(a => a.traverse(o => arms.add(o))); keloBody.traverse(o => { if (!o.isMesh || arms.has(o) || !o.visible) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { const w = new V().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (Math.hypot(w.x - hm.x, w.z - hm.z) < 0.15 * U && w.y < low) low = w.y; } });
          const g = (low - sad.y) / U * 100; st.seat = Math.max(st.seat, g); st.seatLo = Math.min(st.seatLo, g); const c = b.getObjectByName('Crank').rotation.z; if (st.crank0 === null) st.crank0 = c; st.crank = Math.abs(c - st.crank0) / (2 * Math.PI); st.post = laCruisePostTop(b); st.n++; } } catch (e) { st.err = String(e); }
          if (performance.now() - t0 < 6000) requestAnimationFrame(f); else done({ frames: st.n, feetWorst_cm: +st.foot.toFixed(2), seatGapMax_cm: +st.seat.toFixed(2), seatGapMin_cm: +st.seatLo.toFixed(2), crankTurns: +st.crank.toFixed(2), saddleTop_m: st.post, err: st.err }); };
        requestAnimationFrame(f); }))));
      const m = await page.evaluate(() => { const bike = keloGroup.children.find(c => /la-garment-cruiser/.test(c.name)), U = laM(1), out = {};
        const tick = laWorld.ticks.find(f => f.radius); if (tick) Object.assign(out, { r: +(tick.radius / U).toFixed(3), dist: +((tick.dist || 0) / U).toFixed(2), turned: +(tick.turned || 0).toFixed(2), expect: +(((tick.dist || 0) / tick.radius)).toFixed(2) });
        const F = bike.getObjectByName('FrontWheel'), C = bike.getObjectByName('Crank'); out.front = F ? +F.rotation.z.toFixed(2) : null; out.crank = C ? +C.rotation.z.toFixed(2) : null;
        bike.updateMatrixWorld(true); keloGroup.updateMatrixWorld(true);
        // the saddle: the top of the frame (everything not on a moving pivot), its middle where it is within 3 cm of the top
        const v = new THREE.Vector3(); let top = -1e9; const pts = [];
        bike.traverse(o => { if (!o.isMesh || /FrontWheel|RearWheel|Crank|Steer/.test(o.parent.name)) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pts.push(v.clone()); if (v.y > top) top = v.y; } });
        const sd = pts.filter(p => p.y > top - 0.03 * U), sc = sd.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / sd.length);
        // his seat: the lowest point of his upper body (the pelvis), and its middle
        let low = 1e9, lp = null; const armSet = new Set(); [keloLeftArm, keloRightArm].forEach(a => a.traverse(o => armSet.add(o))); keloBody.traverse(o => { if (!o.isMesh || armSet.has(o) || !o.visible) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.y < low) { low = v.y; lp = v.clone(); } } });
        const gy = keloGroup.position.y;
        const kf = new THREE.Vector3(0, 0, 1).applyQuaternion(keloGroup.getWorldQuaternion(new THREE.Quaternion())), bf = bike.getObjectByName('FrontWheel').getWorldPosition(new THREE.Vector3()).sub(bike.getObjectByName('RearWheel').getWorldPosition(new THREE.Vector3())); kf.y = 0; bf.y = 0;
        out.keloFacesBikeFront = +kf.normalize().dot(bf.normalize()).toFixed(3); const hp = keloBody.getWorldPosition(new THREE.Vector3()); out.hipPivotAboveFeet_m = +((hp.y - gy) / U).toFixed(3); out.hipFromSaddleXZ_m = +(Math.hypot(hp.x - sc.x, hp.z - sc.z) / U).toFixed(3);
        Object.assign(out, { saddleTopAboveFeet_m: +((top - gy) / U).toFixed(3), pelvisLowAboveFeet_m: +((low - gy) / U).toFixed(3), gap_m: +((low - top) / U).toFixed(3), pelvisFromSaddleXZ_m: +(Math.hypot(lp.x - sc.x, lp.z - sc.z) / U).toFixed(3) });
        if (typeof laCruise !== 'undefined' && laCruise.last) { const L = laCruise.last; out.cruiseW = laCruise.w;
          // the saddle itself (model x -0.38..-0.12 m, above 0.7 m) and his seat under his hip joints
          const sp = []; bike.traverse(o => { if (!o.isMesh || /FrontWheel|RearWheel|Crank|Steer/.test(o.parent.name)) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const w = v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).clone(), l = bike.worldToLocal(w.clone()).divideScalar(U); if (Math.abs(l.x + 0.22) < 0.16 && l.y > 0.6 && Math.abs(l.z) < 0.12) sp.push(w); } });
          const stop = Math.max(...sp.map(p => p.y)), sdl = sp.filter(p => p.y > stop - 0.01 * U), scc = sdl.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / sdl.length);
          const hipM = keloLeftLeg.getWorldPosition(new THREE.Vector3()).add(keloRightLeg.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
          let seat = 1e9; keloBody.traverse(o => { if (!o.isMesh || armSet.has(o) || !o.visible) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const w = v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (Math.hypot(w.x - hipM.x, w.z - hipM.z) < 0.15 * U && w.y < seat) seat = w.y; } });
          Object.assign(out, { saddleTop_m: +((stop - gy) / U).toFixed(3), seatGap_cm: +((seat - stop) / U * 100).toFixed(1), hipsFromSaddleMiddleXZ_cm: +(Math.hypot(hipM.x - scc.x, hipM.z - scc.z) / U * 100).toFixed(1), saddleAboveGround_m: +((stop - state.botAltitudeY) / U).toFixed(3) });
          out.hands_cm = [keloLeftHand, keloRightHand].map((h, i) => +(h.localToWorld(new THREE.Vector3(-(h.userData.side || 1) * 0.024, -KELO_PALM, 0)).distanceTo(L.hands[i]) / U * 100).toFixed(1));
          out.feet_cm = [keloLeftFoot, keloRightFoot].map((f, i) => +(f.localToWorld(new THREE.Vector3(0, -KELO_IK.ankle, LA_CRUISE.ball)).distanceTo(keloGroup.localToWorld(L.feet[i].clone())) / U * 100).toFixed(1)); }
        return out; });
      log('ride', JSON.stringify(m));
      await shot('ride-side', [1.7, 0.9, 0]); await shot('ride-front', 'front'); }
    if (s.done) { await page.waitForTimeout(1500); await shot('3-done', 'front2'); break; }
    await page.waitForTimeout(700);
  }
  log('free slots after', want, await page.evaluate(id => laWorld.shops[SHOPID][STK].slots.filter(s => s.id === id && !s.taken).length, want));
  log('takes', JSON.stringify(await page.evaluate(() => window.__takes)));
  log('samples', JSON.stringify(await page.evaluate(() => (window.__smp || []).filter((x, i, a) => i === 0 || i === a.length - 1 || x.par !== a[i - 1].par || x.up !== a[i - 1].up || x.walk !== a[i - 1].walk || i % 4 === 0))), await page.evaluate(() => window.__smpErr || ''));
  log('ledger', JSON.stringify(await page.evaluate(() => state.wallet.ledger.slice(0, 3))));
  log('page errors', errs.length, JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.close(); process.exit(0);
});
