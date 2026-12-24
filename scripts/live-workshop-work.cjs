// Live check, a workshop job seen in Follow and Eyes view (js/woodshop.js, js/eyecam.js): Kelo runs the job himself
// in the built game (_site/, cache off). What Jeremiah saw (2026-12-15) is measured while he works:
//   - at the machine: his hands' distance to the machine and to the tool's handle, which tool he holds, the reach weight
//   - the workpiece: its stage (e.g. the bowl's turning progress)
//   - Eyes view (whole job, every sample): share of the picture that is his own body, share that is labels/signs,
//     and whether the eye is inside a wall, floor or machine (rays from the eye that leave through a back face)
//   npm run build:site && node scripts/live-workshop-work.cjs [job=woodturning] [shots dir]
// Env: JOB_OPTS the job's options as JSON (e.g. {"service":"tires"} for the garage), CYCLE_MS hands-on cycle length (default 60000; the game's 1.5 h is 45 real minutes), HOVER=1 puts the mouse's
// hover tag on the machine (as Jeremiah's cursor did), RELOAD_AT=0.5 saves, reloads at that cycle share and checks the stage.
// Setup (said in every report): free will paused so only this job runs, supplies already kept in the Workshop, he
// starts at the Workshop's door. Everything after that he does himself.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '_site'), PORT = +(process.env.PORT || 8941);
const JOB = process.argv[2] || 'woodturning';
const SHOTS = process.argv[3] || '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

const SETUP = ({ JOB, CYCLE_MS, FAR, DAY_HOUR, OPTS = {} }) => {
  decideNextAction = async () => {};
  // (DAY_HOUR: the world clock moved to that hour, for daylight shots; said in the report)
  if (Number.isFinite(DAY_HOUR) && typeof worldNow === 'function') { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch += ((h - DAY_HOUR + 24) % 24) / 24 * WORLD_DAY_MS; if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); }
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
  const def = WORKSHOP_MACHINES[JOB];
  if (!def) return { err: 'no job ' + JOB };
  const w = workshopState();
  w.known[def.learnAs || JOB] = { at: Date.now(), from: [] };
  w.known[JOB] = { at: Date.now(), from: [] };
  w.kept = w.kept || {};
  for (const k of jobNeeds(def, OPTS)) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k)) { state.toolInventory.push(s.ask); w.kept[s.ask.toLowerCase()] = 1; } }
  if (CYCLE_MS && typeof WS_CYCLES !== 'undefined' && WS_CYCLES[JOB]) WS_CYCLES[JOB] = { ...WS_CYCLES[JOB], hours: CYCLE_MS / wsWorldHourMs() };
  // (a cycle by steps, the garage's: each step that long)
  if (CYCLE_MS && typeof WS_CYCLES !== 'undefined' && WS_CYCLES[JOB] && Array.isArray(WS_CYCLES[JOB].steps)) WS_CYCLES[JOB].steps = WS_CYCLES[JOB].steps.map(([re]) => [re, CYCLE_MS / wsWorldHourMs()]);
  if (!FAR) { buildWorkshop3D(); const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z; }
  // (OPTS.vehicle: one of his own to work on, given to him first, as a gift parks it; said in the report)
  if (OPTS.vehicle && typeof registerVehicle === 'function') { state.belongings.push({ name: OPTS.vehicle, category: 'vehicle' }); const v = registerVehicle(OPTS.vehicle); if (v) v.fuel = 80; if (typeof maintPartsMissing === 'function') maintPartsMissing = () => []; }   // (and its parts said to be in the shop)
  if (OPTS.lifted) wsLiftHeavySupplies = async (key, d, job, fetched) => ({ ok: true, light: fetched });   // (JOB_OPTS {"lifted":1}: the heavy stock is upstairs already, no forklift trip; said in the report)
  window.__ran = null;
  return { needs: jobNeeds(def, OPTS), missing: missingSupplies(def, OPTS), vehicles: typeof garageVehicles === 'function' ? garageVehicles().map(v => v.name) : null };
};

// One sample, in the page
const SAMPLE = ({ HOVER }) => {
  const U = 1.6, Wp = o => o.getWorldPosition(new THREE.Vector3());
  const r = { ran: window.__ran, step: state.moodTitle, mode: state.cameraMode };
  if (window.__ran !== null && window.__ran !== undefined) r.said = state.speechBubble;
  const st = typeof workshopTrip !== 'undefined' && workshopTrip.stop;
  r.stop = st ? st.key : null;
  const model = st && st.key ? workshopModel(st.key) : null;
  const atIt = model && indoorTrip.active && indoorTrip.pos && Math.hypot(model.getWorldPosition(new THREE.Vector3()).x - indoorTrip.pos.x, model.getWorldPosition(new THREE.Vector3()).z - indoorTrip.pos.z) < 2.4;
  r.at = Boolean(atIt);
  scene.updateMatrixWorld();
  if (atIt) {
    const u = model.userData;
    const hl = Wp(keloLeftHand), hr = Wp(keloRightHand);
    const box = new THREE.Box3().setFromObject(model);
    r.handToBox = [hl, hr].map(h => +(box.distanceToPoint(h) / U * 100).toFixed(1));
    if (u.work) { const wp = Wp(u.work); r.handToWork = [hl, hr].map(h => +(h.distanceTo(wp) / U * 100).toFixed(1)); }
  }
  // each hand to the point it reaches for (the work or the tool in his hands), cm
  if (typeof keloReach !== 'undefined' && keloReach.fn && keloReach.until > Date.now()) {
    let p = null; try { p = keloReach.fn(); } catch (e) {}
    if (p) { const pl = p.isVector3 ? p : p.l, pr = p.isVector3 ? p : p.r; r.reachGap = [[pl, keloLeftHand], [pr, keloRightHand]].map(([q, h]) => q ? +(q.distanceTo(Wp(h)) / U * 100).toFixed(1) : null); }
  }
  // something carried in both hands (js/items3d.js setCarriedObject: a wheel, a part), and how far it is from his hands, cm
  if (typeof carriedObject !== 'undefined' && carriedObject && carriedObject.parent) { const c = new THREE.Box3().setFromObject(carriedObject).getCenter(new THREE.Vector3()); r.carrying = +(Math.min(c.distanceTo(Wp(keloLeftHand)), c.distanceTo(Wp(keloRightHand))) / U * 100).toFixed(1);
    // (and from its surface: 0 when a hand is on it; its pick-up state: reaching for it, or in his grip)
    const bx = new THREE.Box3().setFromObject(carriedObject); r.carrySurf = +(Math.min(bx.distanceToPoint(Wp(keloLeftHand)), bx.distanceToPoint(Wp(keloRightHand))) / U * 100).toFixed(1);
    r.pick = typeof keloHand !== 'undefined' && keloHand.up && keloHand.up.obj === carriedObject ? (keloHand.up.attached ? 'gripped' : 'reaching') : 'held'; }
  // what he holds in his hands (a tool hung on a hand), and each handle's distance to its hand
  r.held = [];
  [keloLeftHand, keloRightHand].forEach(h => h && h.traverse(o => { if (o !== h && o.visible && o.userData && o.userData.heldTool) r.held.push(o.userData.heldTool); }));
  if (typeof keloHeldTool !== 'undefined' && keloHeldTool.obj && keloHeldTool.obj.visible && keloHeldTool.obj.parent) {
    const t = keloHeldTool.obj; r.held.push(t.userData.heldTool || t.name);
    const g = t.userData.grips || {};
    r.gripGap = ['l', 'r'].map(k => g[k] ? +(Wp(g[k]).distanceTo(Wp(k === 'l' ? keloLeftHand : keloRightHand)) / U * 100).toFixed(1) : null);
    // (a one-hand tool, the push stick: its grip to the nearer hand)
    if (t.userData.grip && !g.l && !g.r) r.gripGap = [null, +(Math.min(Wp(t.userData.grip).distanceTo(Wp(keloLeftHand)), Wp(t.userData.grip).distanceTo(Wp(keloRightHand))) / U * 100).toFixed(1)];
    // (why: the eased reach target to the grip, and the shoulder to the grip, in cm)
    if (typeof keloIK !== 'undefined') r.tgtGap = ['l', 'r'].map(k => g[k] ? +(Wp(g[k]).distanceTo(k === 'l' ? keloIK.reachPosL : keloIK.reachPosR) / U * 100).toFixed(1) : null);
    r.shGap = ['l', 'r'].map(k => g[k] ? +(Wp(g[k]).distanceTo(Wp(k === 'l' ? keloLeftArm : keloRightArm)) / U * 100).toFixed(1) : null);
    r.walking = state.isWalking;
    if (model.userData.glb) { const q = model.userData.glb.worldToLocal(keloGroup.position.clone()); r.kLocal = [+q.x.toFixed(2), +q.z.toFixed(2)];
      const L = o => model.userData.glb.worldToLocal(Wp(o)).toArray().map(v => +v.toFixed(2)); r.loc = { k: L(keloGroup), shL: L(keloLeftArm), shR: L(keloRightArm), gL: g.l && L(g.l), gR: g.r && L(g.r), hL: L(keloLeftHand), hR: L(keloRightHand) };
      const e = new THREE.Euler().setFromQuaternion(model.userData.glb.getWorldQuaternion(new THREE.Quaternion()), 'YXZ');
      r.yaw = { lathe: +e.y.toFixed(2), trip: +indoorTrip.rotY.toFixed(2), group: +keloGroup.rotation.y.toFixed(2), anim: keloAnim.yaw === null ? null : +keloAnim.yaw.toFixed(2), turn: keloAnim.turn ? [+keloAnim.turn.s.toFixed(2), keloAnim.turn.n, keloAnim.turn.end] : null, mode: keloAnim.mode }; }
  }
  if (workshopState().lathe && Number.isFinite(workshopState().lathe.stage)) r.bowl = +workshopState().lathe.stage.toFixed(2);
  r.pose = typeof keloClip !== 'undefined' && keloClip.cur ? keloClip.cur.A.name + ':' + keloClip.cur.phase : null;
  r.reachW = typeof keloIK !== 'undefined' ? [+(keloIK.reachWL || 0).toFixed(2), +(keloIK.reachWR || 0).toFixed(2)] : null;
  const cyc = (workshopState().cycles || []).find(c => !c.alone);
  if (cyc) r.cycle = +((cyc.doneMs || 0) / cyc.durMs).toFixed(2);
  if (state.cameraMode === 'eyes' && eyeCam.on) {
    // share of the picture: render with only his own body shown, then only labels; count covered pixels
    const rt = window.__rt || (window.__rt = new THREE.WebGLRenderTarget(96, 64));
    const px = new Uint8Array(96 * 64 * 4);
    const share = keep => {
      const hidden = [];
      scene.traverse(o => { if (o.isMesh || o.isSprite || o.isPoints || o.isLine) { if (o.visible && !keep(o)) { o.visible = false; hidden.push(o); } } });
      const bg = scene.background, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
      scene.background = null; renderer.setClearColor(0, 0);
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(rt, 0, 0, 96, 64, px); renderer.setRenderTarget(null);
      scene.background = bg; renderer.setClearColor(cc, ca);
      hidden.forEach(o => { o.visible = true; });
      let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 0) n++;
      return +(n / (96 * 64) * 100).toFixed(1);
    };
    const inKelo = o => { for (let q = o; q; q = q.parent) if (q === keloGroup) return true; return false; };
    const isLabel = o => o.material && !Array.isArray(o.material) && o.material.depthTest === false && !inKelo(o);
    const held = typeof keloHeldTool !== 'undefined' && keloHeldTool.obj;
    const inHeld = o => { for (let q = o; q; q = q.parent) if (q === held) return true; return false; };
    r.bodyPct = share(o => inKelo(o) && !inHeld(o));
    r.labelPct = share(isLabel);
    // inside something? rays from the eye in 6 directions: the first face hit seen from behind = inside it
    const ray = new THREE.Raycaster(), dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], n = new THREE.Vector3();
    const targets = [typeof wsGroup !== 'undefined' && wsGroup].filter(Boolean);
    let inside = 0, what = null;
    for (const d of dirs) {
      ray.set(camera.position, new THREE.Vector3(...d)); ray.near = 0; ray.far = 40;
      const hit = ray.intersectObjects(targets, true).find(h => h.face && h.object.visible && (() => { for (let q = h.object; q; q = q.parent) if (!q.visible) return false; return true; })());
      if (!hit) continue;
      n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
      if (n.dot(ray.ray.direction) > 0.05 && hit.object.material && hit.object.material.side !== THREE.DoubleSide) { inside++; what = what || (hit.object.name || hit.object.parent && hit.object.parent.name || 'mesh'); }
    }
    r.inside = inside; if (what) r.insideWhat = what;
    r.near = +camera.near.toFixed(3);
  }
  return r;
};

server.listen(PORT, async () => {
  const W = +(process.env.W || 480), H = +(process.env.H || 320);
  const b = await chromium.launch(); const ctxB = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DSF || 1) }); const p = await ctxB.newPage();
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/^\[trace\]/.test(m.text())) console.log(m.text()); });
  await p.goto(`http://localhost:${PORT}/${process.env.QS || ''}`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
  const setup = await p.evaluate(SETUP, { JOB, CYCLE_MS: +(process.env.CYCLE_MS || 60000), FAR: Boolean(process.env.FAR), DAY_HOUR: process.env.DAY_HOUR ? +process.env.DAY_HOUR : NaN, OPTS: JSON.parse(process.env.JOB_OPTS || '{}') });
  console.log('setup', JSON.stringify(setup));
  // (something of his own may still be finishing: wait till he is free; a start he refuses at once is tried again)
  for (let tries = 0; tries < 6; tries++) {
    for (let i = 0; i < 180; i++) { if (await p.evaluate(() => keloIsFree() && !state.isWalking)) break; await p.waitForTimeout(1000); }
    // (whatever he was finishing may have taken him away from the door: he starts there, unless FAR; said in the log)
    const away = await p.evaluate(FAR => { const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0), d = Math.hypot(state.botPos.x - o.x, state.botPos.z - o.z);
      if (!FAR && d > 3) { state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z; }
      return +d.toFixed(1); }, Boolean(process.env.FAR));
    console.log('start: was', away, 'units from the Workshop door' + (away > 3 && !process.env.FAR ? ', put back there' : ''));
    await p.evaluate(([JOB, OPTS]) => { window.__ran = null; runMachineJob(JOB, Object.fromEntries(Object.entries(OPTS).filter(([k]) => k !== 'vehicle'))).then(r => { window.__ran = String(r); }, e => { window.__ran = 'threw ' + e; }); }, [JOB, JSON.parse(process.env.JOB_OPTS || '{}')]);
    await p.waitForTimeout(3000);
    if (await p.evaluate(() => window.__ran !== 'false')) break;
    console.log('start refused, trying again');
  }

  const samples = [];
  let shotN = 0;
  const shoot = async (mode, tag) => {
    await p.evaluate(m => { state.cameraMode = m; if (typeof exploreUpdateUI === 'function') exploreUpdateUI(); }, mode);
    await p.waitForTimeout(1500);
    // (Follow: the camera brought in close, 2.6 units off his front-right, as a player zooms in; put back after)
    const url = await p.evaluate(ang => { const close = ang !== null;
      const sp = camera.position.clone(), sq = camera.quaternion.clone();
      if (close) { const k = keloGroup.position, a = keloGroup.rotation.y + ang; camera.position.set(k.x + Math.sin(a) * 2.6, k.y + 2.4, k.z + Math.cos(a) * 2.6); camera.lookAt(k.x, k.y + 1.3, k.z); camera.updateMatrixWorld(); }
      renderer.render(scene, camera);
      const d = renderer.domElement.toDataURL('image/jpeg', 0.85);
      camera.position.copy(sp); camera.quaternion.copy(sq);
      return d;
    }, mode === 'follow' ? +(process.env.FOLLOW_ANG || 0.75) : null);
    fs.mkdirSync(SHOTS, { recursive: true });
    fs.writeFileSync(path.join(SHOTS, `${String(++shotN).padStart(2, '0')}-${mode}-${tag}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  };
  await p.evaluate(() => { state.cameraMode = 'eyes'; });
  const t0 = Date.now();
  let lastPick = null, worstHeld = 0, lastCarry = false, lastStep = '', shotsAt = new Set(), reloaded = false;
  while (Date.now() - t0 < +(process.env.MAX_MS || 240000)) {
    // (the mouse over the machine, as Jeremiah's was: set between frames, as a pointer move is, then a few frames later the sample)
    if (process.env.HOVER) { await p.evaluate(() => { const st = workshopTrip.stop, m = st && st.key ? workshopModel(st.key) : null; if (m && typeof wsSetHover === 'function') { wsHovered = null; wsSetHover(m); } }); await p.waitForTimeout(150); }
    const s = await p.evaluate(SAMPLE, {});
    s.t = +((Date.now() - t0) / 1000).toFixed(1);
    samples.push(s);
    if (s.gripGap && Math.max(...s.gripGap.filter(Number.isFinite)) > 20) console.log('GRIP GAP', `${s.t}s`, JSON.stringify(s));
    if ((s.carrying !== undefined) !== Boolean(lastCarry)) { console.log('CARRY', `${s.t}s`, s.step, s.carrying === undefined ? 'set down' : `in his hands, ${s.carrying} cm from the nearer hand`); lastCarry = s.carrying !== undefined; }
    // (the gap when his hands close on it, and the worst once it is his: from the thing's surface)
    if (s.pick !== lastPick) { if (s.pick === 'gripped' || (s.pick === 'held' && lastPick === 'reaching')) console.log('GRIP', `${s.t}s`, s.step, `hand ${s.carrySurf} cm off its surface (middle ${s.carrying} cm)`); lastPick = s.pick; }
    if (s.pick === 'held' && s.carrySurf > worstHeld) { worstHeld = s.carrySurf; console.log('HELD WORST', `${s.t}s`, s.step, `${s.carrySurf} cm off its surface`); }
    if (s.step !== lastStep) { console.log(`${s.t}s`, JSON.stringify(s)); lastStep = s.step; }
    const key = s.stop + '|' + (s.cycle !== undefined && s.cycle < 1 ? 'c' + Math.round(s.cycle * 3) : s.step);
    if (SHOTS && s.at && !shotsAt.has(key)) {
      shotsAt.add(key);
      const tag = (s.stop || 'x') + (s.cycle !== undefined && s.cycle < 1 ? '-c' + Math.round(s.cycle * 100) : '');
      await shoot('follow', tag); await shoot('eyes', tag);
    }
    if (process.env.RELOAD_AT && !reloaded && s.cycle >= +process.env.RELOAD_AT && s.cycle < 1) {
      reloaded = true;
      const before = s.bowl;
      await p.evaluate(() => savePersistentBrainState());
      await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(15000);
      const after = await p.evaluate(() => { const c = (workshopState().cycles || []).find(x => !x.alone); return { bowl: workshopState().lathe ? +workshopState().lathe.stage.toFixed(2) : null, cycle: c ? +((c.doneMs || 0) / c.durMs).toFixed(2) : null }; });
      console.log('reload: bowl before', before, 'after', JSON.stringify(after));
      if (SHOTS) await shoot('follow', 'after-reload');
      break;
    }
    if (s.ran !== null && s.ran !== undefined) break;
    await p.waitForTimeout(400);
  }
  const at = samples.filter(s => s.at && s.handToBox);
  const eyes = samples.filter(s => s.bodyPct !== undefined);
  const med = a => { const v = a.filter(x => x !== null && x !== undefined).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const max = a => a.filter(x => Number.isFinite(x)).reduce((m, x) => Math.max(m, x), -Infinity);
  console.log('last', JSON.stringify(samples[samples.length - 1] || {}).slice(0, 400));
  console.log('result', samples.length ? samples[samples.length - 1].ran : null, '| samples', samples.length, 'at the machine', at.length, 'in eyes', eyes.length);
  console.log('hands to machine cm: median', med(at.map(s => s.handToBox[0])), med(at.map(s => s.handToBox[1])), 'max', max(at.map(s => Math.max(...s.handToBox))));
  // (per machine: his hands to its box while his hands are on the work, reach weight over 0.5)
  const per = {}; at.filter(s => s.handToBox && s.reachW && s.reachW[0] > 0.5).forEach(s => (per[s.stop] = per[s.stop] || []).push(Math.max(...s.handToBox)));
  Object.entries(per).forEach(([k, v]) => console.log('hands to', k, 'cm: n', v.length, 'median', med(v), 'max', max(v)));
  const pg = {}; samples.filter(s => s.at && s.reachGap).forEach(s => (pg[s.stop] = pg[s.stop] || []).push(Math.max(...s.reachGap.filter(Number.isFinite))));
  Object.entries(pg).forEach(([k, v]) => console.log('hands to what they reach for at', k, 'cm: n', v.length, 'median', med(v), 'max', max(v)));
  const gr = at.filter(s => s.gripGap); if (gr.length) console.log('hands to the held tool grips cm: median', med(gr.map(s => s.gripGap[0])), med(gr.map(s => s.gripGap[1])), 'max', max(gr.map(s => Math.max(...s.gripGap.filter(Number.isFinite)))), '| held', [...new Set(gr.flatMap(s => s.held))].join(','));
  console.log('samples at the machine with nothing in hand', at.filter(s => !s.held.length).length, '| reach weight 0', at.filter(s => !s.reachW || (s.reachW[0] < 0.05 && s.reachW[1] < 0.05)).length);
  if (eyes.length) console.log('eyes: own body % median', med(eyes.map(s => s.bodyPct)), 'max', max(eyes.map(s => s.bodyPct)), '| labels % max', max(eyes.map(s => s.labelPct)), '| eye inside something', eyes.filter(s => s.inside).length, [...new Set(eyes.filter(s => s.inside).map(s => s.insideWhat))].join(','));
  const bw = samples.filter(s => s.bowl !== undefined); if (bw.length) console.log('bowl stage over the job', bw.filter((s, i) => i % Math.max(1, Math.floor(bw.length / 8)) === 0 || i === bw.length - 1).map(s => s.bowl).join(' '));
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); server.close();
});
