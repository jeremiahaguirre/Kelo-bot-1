// Live check, a welded sculpture at the welding table (js/workshop.js runWeldJob, js/welding.js) in the built game
// (_site/): gear set up, each part off the stock, set in its place, held by his left hand while tacked, welded with the
// gun in his hand and the hood down, the welds ground, the gun and grinder laid back, the piece lifted off the table.
// Measured every rendered frame: his palm (or the gun tip) to where it is reaching, each part / the plates / grinder
// moving more than 20 cm in one frame (a jump), and page errors. Follow shots at each step.
//   npm run build:site && node scripts/live-weld.cjs [shots dir]
// Setup (said in every report): free will paused, his own queued builds cleared; he knows MIG welding and owns the hood, gloves, 75/25 gas, ER70S-6 wire
// and steel stock (given, as gifts are); BEAD_MS (default 4000) is one joint's bead instead of the game's 2 minutes (1 real)
// (wsWorldHourMs stubbed for the run). Everything after weldAndPlace he does himself.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.SITE || path.join(__dirname, '..', '_site'), PORT = +(process.env.PORT || 8962);
const SHOTS = process.argv[2] || '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: +(process.env.VIEW_W || 240), height: +(process.env.VIEW_W || 240) * 2 / 3 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); const warns = []; p.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /weld|workshop|kit/i.test(m.text())) warns.push(m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 90000 }); await p.waitForTimeout(15000);
  await p.evaluate(() => { decideNextAction = async () => {}; });
  for (let i = 0; i < +(process.env.FREE_S || 180); i++) { if (await p.evaluate(() => keloIsFree() && !state.isWalking && !state.isBusy && !state.isPracticing && !state.isBuilding)) break; await p.waitForTimeout(1000); }
  console.log('busy before start', await p.evaluate(() => { const b = state.isBusy ? state.moodTitle : null; state.isBusy = false; state.isPracticing = false; state.isBuilding = false; return b; }));
  const go = await p.evaluate(([BEAD_MS, process_env_SETUP, TRACE, HEAVY, SHOP, ASK, METAL, NODRAW]) => {
    decideNextAction = async () => {};
    if (NODRAW) { renderer.render = () => {}; if (typeof postComposer !== 'undefined' && postComposer) postComposer.render = () => {}; }   // (NODRAW=1: numbers only, at full speed)
    ['A welding hood with an auto-darkening lens', 'A pair of leather welding gloves', 'A 75/25 argon-CO2 shielding gas cylinder', 'A spool of ER70S-6 MIG wire (0.030 inch)', 'A bundle of mild steel stock (square tube, angle, flat bar and plate)']
      .forEach(n => { if (!hasItem(new RegExp(n.slice(2, 20).replace(/[()]/g, '.'), 'i'))) state.toolInventory.push(n); });
    // (METAL=stainless with SHOP: his DC TIG, with its gas, tungsten, rods and stock given as well)
    if (METAL === 'stainless') [...WELD_CONSUMABLES.tig.stainless, WELD_STOCK.stainless].forEach(c => { if (!hasItem(c.re)) state.toolInventory.push(c.ask); });
    state.jobKnowledge = state.jobKnowledge || {}; state.jobKnowledge.weld_mig = { at: Date.now() }; state.jobKnowledge.weld_tig = { at: Date.now() };
    // (no snow for the run: his wade through it to the door, and the lesson he takes from it, are not the weld)
    inSnow = () => false;
    // (no shadows: software rendering is 2.5 frames a second in this hall with them)
    renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.isLight) o.castShadow = false; });
    // (SETUP=1: the rig already set up from an earlier weld: cylinder chained, hoses on, hood and gloves on the cart)
    if (process_env_SETUP) {
      const s = weldSetupState(), gas = hasItem(/75\/25/), wire = hasItem(/er70s/i);
      Object.assign(s, { cylinder: gas, wire, regulator: true, hoses: { gas: true, gun: true, clamp: true }, flow: 25, hoodAt: 'cart', glovesAt: 'cart' });
      s.kept = [...new Set([...s.kept, ...state.toolInventory.filter(n => /welding|argon|er70s|steel stock/i.test(n)).map(n => n.toLowerCase())])];
      syncWeldRig();
    }
    const hourMs = BEAD_MS / WELD_BEAD_GAME_HOURS; wsWorldHourMs = () => hourMs;
    if (typeof buildWorkshop3D === 'function') buildWorkshop3D();
    const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0);
    state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
    // (HEAVY=1 runs as it will be with the two Haas mills in the north building, fix/ws-glass-cnc: taken off this floor
    // here if they still stand on it; and with the wing's back wall solid for the forklift, js/forklift.js flOnFloor)
    if (HEAVY && !weldPalletRoom()) {
      const gone = ['haasvs1', 'haasvs3'].map(k => { const a = WORKSHOP_MACHINES[k].at; return { x: WORKSHOP_SITE.x + a.x, z: WORKSHOP_SITE.z + a.z }; });
      ['haasvs1', 'haasvs3'].forEach(k => { WORKSHOP_MACHINES[k].building = 'north'; });
      const box = new THREE.Box3(), c = new THREE.Vector3(), q = new THREE.Vector3();
      scene.traverse(o => { if (!o.isMesh || !o.visible) return; box.setFromObject(o); box.getCenter(c); box.getSize(q); if (q.x < 5 && q.z < 5 && c.y < 5 && gone.some(a => Math.hypot(c.x - a.x, c.z - a.z) < 1.6)) o.visible = false; });
      flOnFloor({ x: 1e9, z: 1e9 });
      const S = WORKSHOP_SITE, wb = wsWingBounds(), i = flFloorRects.findIndex(k => Math.abs(k[2] - (WORKSHOP_LAND.road.minZ - S.z)) < 1e-6), k = flFloorRects[i];
      if (i >= 0 && k[1] > wb.x0 + 1 && k[3] > wb.z0) { flFloorRects.splice(i, 1, [k[0], wb.x0 - 0.15, k[2], k[3]], [wb.x0 - 0.2, k[1], k[2], wb.z0 - 0.35]); flFloorCells = null; }
      weldPalletsDraw();
    }
    // (HEAVY=1: a base plate, a post and a box, the box about 28 kg: built on the floor pallet, that box set on it by
    // the crane, forklifted out. HEAVY=2: then a second one, for which the forklift brings a new pallet. The
    // forklift given and known, charged, as a gift is)
    if (HEAVY && !theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; state.knowHow = state.knowHow || {}; const kr = knowHowRule(v.name); if (kr) state.knowHow[kr.key] = true; renderVehicles3D(); }
    const parts = HEAVY ? [
      { shape: 'box', sx: 2.0, sy: 0.12, sz: 2.0, y: 0.06, color: '#64748b' },
      { shape: 'box', sx: 0.3, sy: 0.24, sz: 0.3, y: 0.24, color: '#94a3b8' },
      { shape: 'box', sx: 2.4, sy: 1.4, sz: 2.4, y: 1.06, color: '#f59e0b' }
    ] : [
      { shape: 'cylinder', sx: 0.9, sy: 0.25, sz: 0.9, y: 0.12, color: '#64748b' },
      { shape: 'cylinder', sx: 0.25, sy: 1.4, sz: 0.25, y: 0.95, color: '#94a3b8' },
      { shape: 'torus', sx: 0.8, sy: 0.4, sz: 0.4, y: 1.8, color: '#f59e0b' },
      { shape: 'sphere', sx: 0.35, sy: 0.35, sz: 0.35, y: 2.35, color: '#38bdf8' }
    ];
    // (measured every rendered frame while he works at the table)
    window.__wg = []; window.__jump = []; window.__far = []; window.__drawn = []; const RR = renderer.render.bind(renderer), W = o => o.getWorldPosition(new THREE.Vector3());
    const last = new Map();
    renderer.render = (sc, cam) => {
      try {
        if (weldRig.active) {
          const pose = weldRig.pose, step = state.moodTitle;
          // (the gloves: every state they were in, in order, and in which steps they were on his hands)
          { const G = window.__gl = window.__gl || [], g = ['left', 'right'].map(k => weldGloves[k] ? weldGloves[k].at : '-').join('/') + ' ' + state.weldSetup.glovesAt; if (!G.length || G[G.length - 1][0] !== g) G.push([g, step.slice(0, 40)]); }
          if (pose && pose.kind === 'reach' && Number.isFinite(pose.err)) {
            // (a reach with something already in the right hand is a set-down; without, a pickup)
            const kind = weldRig.held.some(h => h.side === 'right') ? 'reach holding' : 'reach';
            // (as drawn: his palm where it is rendered, to where the arm was solved to put it this frame)
            if (weldRig.hand.right) (window.__bad = window.__bad || []).length < 12 && weldPalmWorld(new THREE.Vector3(), keloRightHand).distanceTo(weldRig.hand.right) > 0.32 && window.__bad.push([step, kind, state.isWalking, weldRig.lean.toFixed(2), +(state.botPos.x - WELD_STUDIO.x).toFixed(2), +(state.botPos.z - WELD_STUDIO.z).toFixed(2), weldRig.held.map(h => h.obj === weldRig.parts.grinder ? 'grinder' : 'part').join(), +pose.err.toFixed(2)]); if (weldRig.hand.right) window.__drawn.push([kind, +(weldPalmWorld(new THREE.Vector3(), keloRightHand).distanceTo(weldRig.hand.right) / 1.6 * 100).toFixed(1), +(pose.err / 1.6 * 100).toFixed(1), keloAnim.mode, state.isWalking, pose.left && weldRig.hand.left ? +(weldPalmWorld(new THREE.Vector3(), keloLeftHand).distanceTo(weldRig.hand.left) / 1.6 * 100).toFixed(1) : 0]);
            window.__wg.push([step, kind, +(pose.err / 1.6 * 100).toFixed(1), pose.errL !== undefined ? +(pose.errL / 1.6 * 100).toFixed(1) : null]);
            // the worst frames: where he stands and where the hand is going (studio-local, units)
            if (Math.max(pose.err, pose.errL || 0) / 1.6 > 0.2 && window.__far.length < 40) { try { const t = pose.target(new THREE.Vector3()); window.__far.push([step, kind, [state.botPos.x - WELD_STUDIO.x, state.botPos.z - WELD_STUDIO.z, t.x - WELD_STUDIO.x, t.y - weldStudio.gy, t.z - WELD_STUDIO.z].map(v => +v.toFixed(2)), +(pose.err / 1.6 * 100).toFixed(0), +((pose.errL || 0) / 1.6 * 100).toFixed(0), state.isWalking, [weldRig.hand.right, W(keloRightArm)].map(v => v ? [v.x - WELD_STUDIO.x, v.y - weldStudio.gy, v.z - WELD_STUDIO.z].map(n => +n.toFixed(2)) : null), +keloBody.rotation.x.toFixed(2), weldRig.ik.right && weldRig.ik.right.map(n => +n.toFixed(2))]); } catch (e) {} }
          }
          // (TRACE=1: his right hand from taking part 2 to setting it down, in his own frame)
          if (window.__traceOn && /part 2 of/.test(step) && window.__trace.length < 400) { const r = weldRig.hand.right; keloGroup.updateMatrixWorld(true); const l = r ? keloGroup.worldToLocal(r.clone()) : null; const pl = keloGroup.worldToLocal(weldPalmWorld(new THREE.Vector3(), keloRightHand)); window.__trace.push([+(performance.now() / 1000).toFixed(2), state.isWalking, pose && pose.kind, weldRig.held.length, [state.botPos.x - WELD_STUDIO.x, state.botPos.z - WELD_STUDIO.z, keloGroup.rotation.y, weldRig.face === null ? null : weldRig.face].map(v => v === null ? null : +v.toFixed(2)), l && [l.x, l.y, l.z].map(v => +v.toFixed(2)), [pl.x, pl.y, pl.z].map(v => +v.toFixed(2)), weldRig.carryLocal ? 1 : 0]); }
          if (pose && pose.kind === 'weld' && weldRig.hand.right) window.__drawn.push(['weld tip', +(keloWeldTipGlow.getWorldPosition(new THREE.Vector3()).distanceTo(weldRig.hand.right) / 1.6 * 100).toFixed(1), +(pose.err / 1.6 * 100).toFixed(1), keloAnim.mode, state.isWalking, weldRig.hand.left ? +(weldPalmWorld(new THREE.Vector3(), keloLeftHand).distanceTo(weldRig.hand.left) / 1.6 * 100).toFixed(1) : 0]);
          if (pose && pose.kind === 'weld' && Math.max(pose.err, pose.errL || 0) > 0.32 && window.__far.length < 40) window.__far.push([step, 'weld', [state.botPos.x - WELD_STUDIO.x, state.botPos.z - WELD_STUDIO.z].map(v => +v.toFixed(2)), +(pose.err / 1.6 * 100).toFixed(0), +((pose.errL || 0) / 1.6 * 100).toFixed(0), +keloBody.rotation.x.toFixed(2)]);
          if (pose && pose.kind === 'weld' && Number.isFinite(pose.err)) window.__wg.push([step, 'weld', +(pose.err / 1.6 * 100).toFixed(1), Number.isFinite(pose.errL) ? +(pose.errL / 1.6 * 100).toFixed(1) : null]);
          // a thing in his hand: its gap to where his palm holds it; a thing not in his hand: how far it moved this frame
          // (it should not move at all). Either over 20 cm is a jump.
          const things = [weldRig.joint, weldRig.parts.grinder, ...(benchWorkpiece ? benchWorkpiece.userData.weldParts : [])];
          things.forEach(o => {
            if (!o || !o.parent || !o.visible) return;
            const w = W(o), h = weldRig.held.find(x => x.obj === o);
            if (h) { const gap = w.distanceTo(weldPalmWorld(new THREE.Vector3(), h.side === 'left' ? keloLeftHand : keloRightHand).add(h.off)) / 1.6 * 100; if (gap > 20) window.__jump.push([step, 'held gap', +gap.toFixed(0)]); last.delete(o); return; }
            const l = last.get(o); if (l && l.distanceTo(w) / 1.6 > 0.2) window.__jump.push([step, 'moved unheld', +(l.distanceTo(w) / 1.6 * 100).toFixed(0)]); last.set(o, w);
          });
        }
        // (HEAVY: the pallet, frame to frame, while it is not on the forks: it must not move at all; on the forks it
        // moves with the truck, its gap to the fork carriage must not change)
        // (the crane: what hangs on it, frame to frame, and his guiding hand's gap to the part as it comes down)
        if (weldCrane && weldCrane.load) {
          const w = W(weldCrane.load.part), l = window.__cr || (window.__cr = { n: 0, step: 0, last: null, hand: [], t0: performance.now() });
          l.n++; l.t1 = performance.now();
          if (l.part !== weldCrane.load.part) { l.part = weldCrane.load.part; l.last = null; } if (l.last) l.step = Math.max(l.step, l.last.distanceTo(w)); l.last = w;
          if (weldRig.pose && weldRig.pose.kind === 'reach' && weldRig.pose.there) l.hand.push(+(weldPalmWorld(new THREE.Vector3(), keloRightHand).distanceTo(weldPartFront(weldCrane.load.part)) / 1.6 * 100).toFixed(1));
        }
        const cur = weldRig.pallet || (window.__pal && window.__pal.parent ? window.__pal : null) || (weldRig.spares && weldRig.spares[0]);
        if (cur) {
          const pl = cur; if (window.__pal !== pl) { if (window.__palLast) (window.__palEnds = window.__palEnds || []).push([window.__palLast.w.x, window.__palLast.w.z]); (window.__pals = window.__pals || []).push([state.moodTitle, +(W(pl).x - WELD_STUDIO.x).toFixed(2), +(W(pl).z - WELD_STUDIO.z).toFixed(2)]); window.__palLast = null; } window.__pal = pl;
          const v = theForklift(), m = v && vehicleMeshes[v.id], on = m && m.userData.load && pl.parent === m.userData.load;
          const w = W(pl), lp = window.__palLast;
          if (lp && !on && !lp.on && pl.parent && lp.w.distanceTo(w) > 0.02) window.__jump.push([state.moodTitle, 'pallet moved off the forks', +(lp.w.distanceTo(w) / 1.6 * 100).toFixed(0)]);
          if (on && m && lp && lp.on) { const g = W(m.userData.load).distanceTo(w); if (Math.abs(g - lp.g) > 0.02) window.__jump.push([state.moodTitle, 'pallet slid on the forks', +(Math.abs(g - lp.g) / 1.6 * 100).toFixed(0)]); window.__palLast = { w, on, g }; }
          else window.__palLast = { w, on, g: on && m ? W(m.userData.load).distanceTo(w) : 0 };
          if (on && !window.__palOn) window.__palOn = { t: performance.now(), seated: Boolean(workshopTrip.vehicle || state.riding) };
          if (state.riding || workshopTrip.vehicle) window.__drove = true;
        }
      } catch (e) { window.__jump.push(['err', e.message, 0]); }
      return RR(sc, cam);
    };
    // every grab made with the palm more than 10 cm (0.16 u) from what it takes: it would be held off his hand
    window.__farGrab = []; const G = weldGrab;
    weldGrab = (obj, side) => { const h = G(obj, side); if (h && h.off.length() > 0.16) window.__farGrab.push([state.moodTitle, side, +(h.off.length() / 1.6 * 100).toFixed(0), [weldRig.pose && weldRig.pose.kind, weldRig.hand.right && +weldRig.hand.right.distanceTo(weldPalmWorld(new THREE.Vector3(), keloRightHand)).toFixed(3)]]); return h; };
    window.__said = []; setInterval(() => { const q = state.speechBubble; if (/can't|cannot|waits|couldn't|too heavy|low/i.test(q) && window.__said[window.__said.length - 1] !== q) window.__said.push(q); }, 200);
    // (every visit to the table or a walk that did not come out, for the log)
    window.__fails = []; for (const n of ['goIntoWorkshop', 'waitForArrival', 'fetchFromStorehouse']) { const F = { goIntoWorkshop, waitForArrival, fetchFromStorehouse }[n], G2 = async (...q) => { const t0 = performance.now(), r = await F(...q); if (!r || (Array.isArray(r) && !r.every(x => x === true))) window.__fails.push([n, JSON.stringify(r), Math.round(performance.now() - t0), state.moodTitle, state.speechBubble.slice(0, 120), [state.botPos.x, state.botPos.z].map(v => +v.toFixed(1))]); return r; }; if (n === 'goIntoWorkshop') goIntoWorkshop = G2; else if (n === 'waitForArrival') waitForArrival = G2; else fetchFromStorehouse = G2; }
    state.isBusy = false; state.isPracticing = false; state.isBuilding = false;
    // (his own queued builds cleared: the run is this one weld, not another build he had lined up first)
    if (typeof buildQueue !== 'undefined') buildQueue.length = 0; state.pendingBuilds = [];
    window.__done = null; window.__trace = []; window.__traceOn = TRACE;
    const creation = { title: HEAVY ? 'Live Heavy' : 'Live Tower', archetype: 'kinetic_spire', parts, x: o.x + 4, z: o.z + 4, emoji: '🗼' };
    // (SHOP=bracket: a shop order for that instead, js/shopmaker.js makerWeldRun, to the Storehouse; one over 25 kg, SHOP=chair
    // with HEAVY=1, goes by the crane and the forklift)
    if (SHOP) {
      const product = makerJobNamed('weldstudio', { make: SHOP, metal: METAL || undefined }).product;
      window.__shop = { product, kg: weldProductKg(product), wallet: JSON.stringify(state.wallet), result: null };
      makerShopRun('weldstudio', { make: SHOP, metal: METAL || undefined }, 'Live shop order').then(v => { window.__shop.result = v; }, e => { window.__shop.result = 'threw ' + e.message; });
      return { start: [o.x, o.z].map(v => +v.toFixed(1)), shop: window.__shop };
    }
    // (ASK=1 with HEAVY=1: the build pallet gone and no spare left, as after three heavy pieces; the pallets he asks for are
    // given 40 s after he asked, as a gift is)
    if (ASK) {
      const s = weldSetupState(); s.pallets = 0; s.palletGone = true; if (weldRig.pallet) { weldRig.group.remove(weldRig.pallet); weldRig.pallet = null; } weldSparesNow().forEach(o => weldRig.group.remove(o)); weldRig.spares = [];
      window.__ask = { asked: null, given: null, waits: [] }; const iv = setInterval(() => { const r = (state.requestsToUser || []).find(q => WELD_PALLET_ITEM.re.test(q.item || q.name || q.text || JSON.stringify(q))), A = window.__ask;
        if (r && !A.asked) A.asked = [performance.now() | 0, JSON.stringify(r).slice(0, 200)]; if (A.asked && !A.given && performance.now() - A.asked[0] > 40000) { A.given = performance.now() | 0; r.fulfilled = true; state.toolInventory.unshift(WELD_PALLET_ITEM.ask); state.unstoredItems.push(WELD_PALLET_ITEM.ask); clearInterval(iv); } if (!A.waits.includes(state.speechBubble) && A.waits.length < 12) A.waits.push(state.speechBubble); }, 500);
    }
    weldAndPlace(creation, 'the test spot');
    if (HEAVY > 1) weldAndPlace({ ...creation, title: 'Live Heavy Two', parts: parts.map(q => ({ ...q })) }, 'the test spot');
    return { start: [o.x, o.z].map(v => +v.toFixed(1)) };
  }, [+(process.env.BEAD_MS || 4000), process.env.SETUP !== '0', Boolean(process.env.TRACE), +(process.env.HEAVY || 0), process.env.SHOP || '', Boolean(process.env.ASK), process.env.METAL || '', Boolean(process.env.NODRAW)]);
  console.log('start', JSON.stringify(go));
  let last = '', n = 0, weldStarted = false, lastChange = 0, lastAt = null; const seen = {};
  for (let t = 0; t < +(process.env.MAX_S || 420); t++) {
    const s = await p.evaluate(() => ({ step: state.moodTitle, building: state.isBuilding, walking: state.isWalking, trip: typeof indoorTrip !== 'undefined' && indoorTrip.active, carried: typeof carriedObject !== 'undefined' && carriedObject ? (carriedObject.userData.weldPiece || 'thing') : null, pending: state.pendingBuilds.length, held: weldRig.held.length, gun: weldRig.holdingGun, hood: weldRig.hoodDown }));
    if (s.step !== last && /Grinding/.test(s.step)) { await p.waitForTimeout(2500); console.log('grind probe', await p.evaluate(() => { const r = v => v ? [v.x - WELD_STUDIO.x, v.y - weldStudio.gy, v.z - WELD_STUDIO.z].map(n => +n.toFixed(3)) : null; const h = weldRig.held[0]; const g = weldRig.parts.grinder; return JSON.stringify({ seam: weldRig.seam ? r(weldRig.seam(0.5, new THREE.Vector3())) : null, off: h ? [h.off.x, h.off.y, h.off.z].map(n => +n.toFixed(3)) : null, grinder: r(g.getWorldPosition(new THREE.Vector3())), palm: r(weldPalmWorld(new THREE.Vector3(), keloRightHand)), grinderParent: g.parent && g.parent.name, gRotY: +g.getWorldQuaternion(new THREE.Quaternion()).y.toFixed(3) }); })); }
    if (s.step !== last) {
      console.log(`${t}s`, JSON.stringify(s)); last = s.step; lastChange = t;
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.waitForTimeout(1200);
        const url = await p.evaluate(() => { const atTable = weldRig.active || state.moodTitle.includes('part'); if (atTable) { const c = weldLocal(1.3, 2.7, 2.3), l = weldLocal(-0.05, 1.5, 0.45); camera.position.copy(c); camera.lookAt(l); } else { const k = keloGroup.position, ry = keloGroup.rotation.y, a = ry + 0.8; camera.position.set(k.x + Math.sin(a) * 2.6, k.y + 2.4, k.z + Math.cos(a) * 2.6); camera.lookAt(k.x, k.y + 1.2, k.z); } camera.updateMatrixWorld(); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/jpeg', 0.85); });
        fs.writeFileSync(path.join(SHOTS, `${String(++n).padStart(2, '0')}-${s.step.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}.jpg`), Buffer.from(url.split(',')[1], 'base64')); }
    }
    // (SHOTS: also him walking with a part in his hand, from in front, and the crane and forklift at work, from the aisle)
    if (SHOTS) {
      const what = await p.evaluate(() => (weldCrane && weldCrane.load ? 'crane' : state.isWalking && weldRig.held.length ? 'carry' : /[Ff]orklift|pallet/.test(state.moodTitle) && !weldRig.active ? 'forklift' : null));
      seen[what] = (seen[what] || 0) + 1;
      if (what && seen[what] % 5 === 1 && seen[what] < 90) {
        const url = await p.evaluate(w => { const k = keloGroup.position, a = keloGroup.rotation.y, c = camera.clone(); c.fov = 55; c.aspect = 1.5; c.updateProjectionMatrix();
          if (w === 'carry') { c.position.set(k.x + Math.sin(a + 0.6) * 2.8, k.y + 2.2, k.z + Math.cos(a + 0.6) * 2.8); c.lookAt(k.x, k.y + 1.3, k.z); }
          else if (w === 'crane') { c.position.copy(weldLocal(-1.4, 3.6, 6.4)); c.lookAt(weldLocal(2.8, 1.3, 0.9)); }
          else { const m = vehicleMeshes[theForklift().id].position; c.position.set(m.x + 4.5, m.y + 4.2, m.z + 5); c.lookAt(m.x, m.y + 1, m.z); }
          const q = renderer.getSize(new THREE.Vector2()); renderer.setSize(720, 480, false); const l = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5); scene.add(l); renderer.render(scene, c); const u = renderer.domElement.toDataURL('image/jpeg', 0.8); scene.remove(l); renderer.setSize(q.x, q.y, false); return u; }, what);
        fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${what}-${String(seen[what]).padStart(2, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
      }
    }
    if (process.env.SHOP ? await p.evaluate(() => window.__shop.result !== null && !state.isBuilding && !state.pendingBuilds.length) : !s.building && !s.pending && t > 20) break;
    if (t % 20 === 19) console.log('at', t, await p.evaluate(() => JSON.stringify([state.botPos.x, state.botPos.z, state.targetPos.x, state.targetPos.z].map(v => +v.toFixed(1)).concat([state.isWalking, state.riding && state.riding.name || state.riding, indoorTrip.active, state.moodTitle.slice(0, 40)]))));
    // (stuck before the table, e.g. wading through snow on the way (a flake of his walk, not the weld): stop early
    // so the run can be started again; said in the output)
    { const at = await p.evaluate(() => { const q = indoorTrip.active && indoorTrip.pos || state.botPos; return [q.x, q.z]; }); if (!lastAt || Math.hypot(at[0] - lastAt[0], at[1] - lastAt[1]) > 0.5) { lastAt = at; lastChange = t; } }
    if (s.step === last && !weldStarted && t - lastChange > +(process.env.STALL_S || 150)) { console.log('STALLED before the table at', s.step); break; }
    if (/Welding|Fitting|Opening|Setting/.test(s.step)) weldStarted = true;
    // (STOP_CARRY=1: stop once he has the finished piece in his hands, before the walk to the Museum)
    if (process.env.STOP_CARRY && s.carried === 'Live Tower') break;
    // (HEAVY: done once it is placed outside, or it waits on its pallet)
    if (process.env.HEAVY && t > 30 && await p.evaluate(n => state.inventedCreations.some(c => c.title === n) && !state.isBuilding, process.env.HEAVY > 1 ? 'Live Heavy Two' : 'Live Heavy')) break;
    await p.waitForTimeout(1000);
  }
  console.log('end state', await p.evaluate(() => JSON.stringify({ step: state.moodTitle, say: state.speechBubble, building: state.isBuilding, pending: state.pendingBuilds.length, created: state.inventedCreations.slice(0, 1).map(c => c.title) })));
  const wg = await p.evaluate(() => window.__wg), jumps = await p.evaluate(() => window.__jump);
  const by = {};
  wg.forEach(([step, kind, r, l]) => { const k = `${kind} | ${step.replace(/ · .*/, '').replace(/part \d+ of/, 'part N of')}`; (by[k] = by[k] || []).push([r, l === null ? 0 : l]); });
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  for (const [k, a] of Object.entries(by)) console.log(`hand to target cm | ${k} | frames ${a.length} | right median ${med(a.map(x => x[0]))} max ${Math.max(...a.map(x => x[0]))} | left max ${Math.max(...a.map(x => x[1]))} | frames >20 ${a.filter(x => Math.max(x[0], x[1]) > 20).length}`);
  console.log('frames over 20 cm (step, kind, [stand x z, target x y z], right, left, walking)', JSON.stringify(await p.evaluate(() => window.__far)));
  { const d = await p.evaluate(() => window.__drawn), by = {}; d.forEach(x => (by[x[0]] = by[x[0]] || []).push(x));
    const md = a => { const q = a.slice().sort((x, y) => x - y); return q[Math.floor(q.length / 2)]; };
    for (const [k, a] of Object.entries(by)) console.log(`AS DRAWN hand to its target cm | ${k} | frames ${a.length} | right median ${md(a.map(x => x[1]))} max ${Math.max(...a.map(x => x[1]))} | left max ${Math.max(...a.map(x => x[5]))} | frames >20 ${a.filter(x => Math.max(x[1], x[5]) > 20).length}`); }
  console.log('drawn palm vs solved (cm): worst 6', JSON.stringify((await p.evaluate(() => window.__drawn)).map(d => [...d, +(d[1] - d[2]).toFixed(1)]).sort((a, b) => b[5] - a[5]).slice(0, 6)));
  if (process.env.TRACE) fs.writeFileSync(process.env.TRACE, JSON.stringify(await p.evaluate(() => window.__trace)).replace(/\],\[(?=[0-9])/g, '],\n['));
  console.log('drawn over 20 cm', JSON.stringify(await p.evaluate(() => window.__bad || [])));
  console.log('grabs from over 10 cm', JSON.stringify(await p.evaluate(() => window.__farGrab)));
  console.log('jumps >20 cm in one frame', jumps.length, JSON.stringify(jumps.slice(0, 8)));
  console.log('weld warnings', warns.length, warns.slice(0, 5).join(' | '));
  if (process.env.SHOP) console.log('SHOP', await p.evaluate(() => { const S = window.__shop, k = S.product.toLowerCase(), c = state.inventedCreations.find(x => x.item === S.product); return JSON.stringify({ ...S, walletSame: S.wallet === JSON.stringify(state.wallet), wallet: undefined,
    toPutAway: state.unstoredItems.filter(n => n.toLowerCase() === k).length, onShelf: storedItems().filter(i => i.name.toLowerCase() === k).length, keptInWorkshop: keptInWorkshop(S.product), outside: c ? { at: [c.x, c.z], kg: c.palletKg, item: c.item } : null, inHands: Boolean(carriedObject) }); }));
  if (process.env.ASK) console.log('ASK', await p.evaluate(() => JSON.stringify({ ...window.__ask, pallets: state.weldSetup.pallets, gone: state.weldSetup.palletGone, left: [...state.unstoredItems, ...state.toolInventory].filter(n => WELD_PALLET_ITEM.re.test(n)) })));
  if (process.env.HEAVY) console.log('CRANE', await p.evaluate(() => { const l = window.__cr; return JSON.stringify({ frames: l && l.n, seconds: l && Math.round((l.t1 - l.t0) / 1000), biggestStepCm: l && +(l.step / 1.6 * 100).toFixed(1), handOnPartCm: l && l.hand.length ? { n: l.hand.length, max: Math.max(...l.hand) } : null, pallets: window.__pals, spares: weldSparesNow().length, setup: { pallets: state.weldSetup.pallets, gone: state.weldSetup.palletGone }, said: window.__said }); }));
  if (process.env.HEAVY) console.log('HEAVY', await p.evaluate(() => { const c = state.inventedCreations.find(x => x.title === 'Live Heavy'), pend = state.pendingBuilds.find(j => j.creation.title === 'Live Heavy');
    const g = c && typeof emergentCreationsGroup !== 'undefined' ? emergentCreationsGroup.children.find(o => Math.abs(o.position.x - c.x) < 0.01 && Math.abs(o.position.z - c.z) < 0.01) : null;
    // (where the pallet with the first piece was last seen, before the next pallet was followed)
    const ends = (window.__palEnds || []).map(e => ({ x: e[0], z: e[1] })).concat(window.__palLast ? [window.__palLast.w] : []);
    const lp = g && ends.length ? ends.reduce((a, e) => (Math.hypot(e.x - g.position.x, e.z - g.position.z) < Math.hypot(a.x - g.position.x, a.z - g.position.z) ? e : a)) : null;
    return JSON.stringify({ placed: Boolean(c), at: c && [c.x, c.z], pallet: c && c.pallet, kg: (c || (pend && pend.creation) || {}).palletKg, waiting: pend ? { onPallet: pend.creation.onPallet, say: state.speechBubble } : null,
      drawnVsLastPallet: g && lp ? +(Math.hypot(g.position.x - lp.x, g.position.z - lp.z) / 1.6 * 100).toFixed(1) : null, liftedSeated: window.__palOn || null, drove: Boolean(window.__drove),
      forklift: (() => { const v = theForklift(); return v ? { plugged: v.plugged, charge: Math.round(v.charge) } : null; })() }); }));
  console.log('gloves', await p.evaluate(() => JSON.stringify({ saved: state.weldSetup.glovesAt, now: ['left', 'right'].map(k => weldGloves[k] && weldGloves[k].at), steps: window.__gl })));
  console.log('did not come out', JSON.stringify(await p.evaluate(() => window.__fails)).slice(0, 1500));
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); server.close();
});
