// Live probe for WS electronics (see .claude/handoffs/fix-ws-electronics.md): a Workshop job run to the end with his own routines paused.
// Scratch live probe (WS electronics #4). node live.cjs <job>  env: ROOT, PORT, CYCLE_MS, ELMIN, MAX_MS, JOB_OPTS, DAY_HOUR
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || path.join(__dirname, '..', '_site'), PORT = +(process.env.PORT || 8971);
const JOB = process.argv[2] || 'pcbline';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

const SETUP = ({ JOB, CYCLE_MS, ELMIN, DAY_HOUR, OPTS }) => {
  decideNextAction = async () => {};
  // errands paused: only the Workshop's own collect visits get through doWhenFree
  window.__dropped = [];
  const dwf = doWhenFree;
  doWhenFree = (fn, opts = {}) => { const k = String(opts.key || ''); if (/^(ws-collect:|ws-run:|learn:.*fork ?lift|forklift)/i.test(k)) return dwf(fn, opts); window.__dropped.push(k || 'anon'); return false; };
  // (and his own life between visits: the autonomous tick's routines, whims, mail runs, goals; said in the report)
  ['runAutonomousLifeTick', 'runFamiliarRoutineTick', 'agendaLifeTick', 'goalsTick'].forEach(n => { if (typeof window[n] === 'function') window[n] = () => false; });
  try { runAutonomousLifeTick = () => false; runFamiliarRoutineTick = () => false; } catch (e) {}
  if (typeof pickUpMail === 'function') pickUpMail = async () => false;
  // (and the snow errands: the research trip to the cafe and the wading stop; anything already queued)
  if (typeof researchSnowTravel === 'function') researchSnowTravel = async () => false;
  if (typeof getStuckInSnow === 'function') getStuckInSnow = async () => {};
  if (typeof freeQueue !== 'undefined') { for (let i = freeQueue.length - 1; i >= 0; i--) if (!/^ws-collect:/.test(freeQueue[i].key)) window.__dropped.push('queued ' + freeQueue.splice(i, 1)[0].key); }
  state.isBusy = false; state.isBrowsing = false;
  state.knowHow = state.knowHow || {}; if (OPTS.forklift) state.knowHow.forklift = state.knowHow.forklift || { at: Date.now(), from: 'probe', how: '' };
  if (Number.isFinite(DAY_HOUR) && typeof worldNow === 'function') { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch += ((h - DAY_HOUR + 24) % 24) / 24 * WORLD_DAY_MS; if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); }
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
  if (ELMIN) elGameMin = n => n * ELMIN;
  const w = workshopState(); w.kept = w.kept || {};
  const know = k => { const d = WORKSHOP_MACHINES[k]; if (!d) return; w.known[d.learnAs || k] = { at: Date.now(), from: [] }; w.known[k] = { at: Date.now(), from: [] };
    for (const s of jobNeeds(d, OPTS)) { const S = WORKSHOP_SUPPLIES[s]; if (S && !supplyOwned(s)) { state.toolInventory.push(S.ask); w.kept[S.ask.toLowerCase()] = 1; } } };
  Object.keys(WORKSHOP_MACHINES).forEach(know);
  const hm = wsWorldHourMs();
  if (typeof WS_STATION_CYCLES !== 'undefined') for (const k of Object.keys(WS_STATION_CYCLES)) { const c = WS_STATION_CYCLES[k]; if (Array.isArray(c.steps)) c.steps = c.steps.map(([re]) => [re, CYCLE_MS / hm]); if (c.hours) c.hours = CYCLE_MS / hm; }
  for (const k of Object.keys(WS_CYCLES)) { const c = WS_CYCLES[k]; if (Array.isArray(c.steps)) c.steps = c.steps.map(([re]) => [re, CYCLE_MS / hm]); if (c.hours) c.hours = CYCLE_MS / hm; }
  if (OPTS.forklift && typeof theForklift === 'function' && !theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); if (v) v.charge = 100; }
  buildWorkshop3D(); const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
  // collect visits counted
  window.__collects = [];
  const wcc = wsCollectCycle;
  wsCollectCycle = async rec => { const e = { key: rec && rec.key, at: Date.now() }; window.__collects.push(e); const r = await wcc(rec); e.r = String(r); return r; };
  // per-frame hands: step in his own frame (arm motion only) and in the world, per step title
  window.__hs = {}; window.__hsLog = [];
  let lastL = null, lastR = null, lastT = 0; const V = () => new THREE.Vector3();
  const loop = () => { requestAnimationFrame(loop);
    if (!indoorTrip.active) { lastL = lastR = null; return; }
    keloGroup.updateMatrixWorld(true);
    const inv = keloGroup.matrixWorld.clone().invert();
    const l = keloLeftHand.getWorldPosition(V()).applyMatrix4(inv), r = keloRightHand.getWorldPosition(V()).applyMatrix4(inv);
    const now = performance.now();
    if (lastL) { const d = Math.max(l.distanceTo(lastL), r.distanceTo(lastR)) / 1.6 * 100, dt = now - lastT, key = state.moodTitle || '';
      const s = window.__hs[key] || (window.__hs[key] = { n: 0, max: 0, maxDt: 0, over5: 0, sum: 0, held: false });
      s.n++; s.sum += d; if (d > 5) s.over5++; if (d > s.max) { s.max = +d.toFixed(1); s.maxDt = +dt.toFixed(0); s.w = [+(keloIK.reachWL).toFixed(2), +(keloIK.reachWR).toFixed(2)]; s.walk = state.isWalking; }
      if (d > 5) window.__hsLog.push([key.slice(0, 40), +d.toFixed(1), +dt.toFixed(0), state.isWalking, keloReach.held]);
      const v = d / 100 / (dt / 1000); if (!(s.vmax >= v)) s.vmax = +v.toFixed(2); }
    lastL = l; lastR = r; lastT = now; };
  requestAnimationFrame(loop);
  window.__fps = 0; let fc = 0; setInterval(() => { window.__fps = fc; fc = 0; }, 1000); const fl = () => { fc++; requestAnimationFrame(fl); }; requestAnimationFrame(fl);
  // each new hand target: how far from where his hands were, and the per-frame step of the target itself at 60 fps
  // (the target is sampled on a copy of the clock: performance.now stepped 16.7 ms at a time)
  window.__tr = [];
  const skr = setKeloReach;
  setKeloReach = (fn, ms, opts) => { try { const K = keloIK, w = Math.max(K.reachWL, K.reachWR);
      const a = { l: K.hasReachL ? K.reachPosL.clone() : null, r: K.hasReachR ? K.reachPosR.clone() : null };
      const r = skr(fn, ms, opts); let p0 = null; try { p0 = fn(); } catch (e) {}
      const P = q => q && (q.isVector3 ? { l: q, r: q } : q);
      const q = P(p0); const d = q ? Math.max(a.l && q.l ? a.l.distanceTo(q.l) : 0, a.r && q.r ? a.r.distanceTo(q.r) : 0) / 1.6 * 100 : null;
      window.__tr.push({ t: +(performance.now() / 1000).toFixed(1), step: (state.moodTitle || '').slice(0, 40), from: +w.toFixed(2), d: d === null ? null : +d.toFixed(1), held: Boolean(opts && opts.held) });
      return r; } catch (e) { return skr(fn, ms, opts); } };
  // MJF unit clipping: each frame its box against the other machines' boxes (and the station), cm of overlap
  window.__clip = { frames: 0, worst: {}, moved: 0 };
  const clipLoop = () => { requestAnimationFrame(clipLoop);
    const m = workshopModel('mjf'); if (!m) return; const inner = m.userData.inner || m, u = inner.userData.unit; if (!u || !u.visible || u.parent === inner) return;
    window.__clip.frames++;
    // its footprint: a grid of points over its rectangle (its real, turned outline), 0.3 up
    u.updateMatrixWorld(true);
    const S = amUnitSize({}, u), sc = u.getWorldScale(new THREE.Vector3()), pts = [];
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) pts.push(u.localToWorld(new THREE.Vector3((i / 6 - 0.5) * 2 * S.hw / sc.x, 0.3 / sc.y, (j / 6 - 0.5) * 2 * S.hd / sc.z)));
    const title = (state.moodTitle || '').slice(0, 45);
    const defs = Object.values(WORKSHOP_MACHINES).filter(d => d.building === 'north' && d.floor === WORKSHOP_MACHINES.mjf.floor);
    window.__clip.defs = defs.length;
    for (const def of defs) { if (def.key === 'mjf') continue; const mm = workshopModel(def.key); if (!mm) continue;
      const b = new THREE.Box3().setFromObject(mm); let ov = 0;
      for (const q of pts) if (b.containsPoint(q)) ov = Math.max(ov, Math.min(q.x - b.min.x, b.max.x - q.x, q.z - b.min.z, b.max.z - q.z));
      if (ov > 0) { ov = +(ov / 1.6 * 100).toFixed(1); if (!(window.__clip.worst[def.key] >= ov)) { window.__clip.worst[def.key] = ov; (window.__clip.at = window.__clip.at || {})[def.key] = title; } } }
    // and the printer itself once it is out of its bay (its own body, the unit left out)
    { const pb = new THREE.Box3(); inner.traverse(o => { if (o.isMesh) { for (let q = o; q; q = q.parent) { if (q === u) return; if (q === inner) break; } pb.expandByObject(o); } });
      let ov = 0; for (const q of pts) if (pb.containsPoint(q)) ov = Math.max(ov, Math.min(q.x - pb.min.x, pb.max.x - q.x, q.z - pb.min.z, pb.max.z - q.z));
      if (ov > 0) { ov = +(ov / 1.6 * 100).toFixed(1); const k = 'mjf (its own printer)'; if (!(window.__clip.worst[k] >= ov)) { window.__clip.worst[k] = ov; (window.__clip.at = window.__clip.at || {})[k] = title; } } }
    // the building's columns (circles r 0.32)
    if (typeof northBuildingColumns === 'function' && wnBuilt.north) { const G = wnBuilt.north; for (const [x, z] of northBuildingColumns()) { const c = G.localToWorld(new THREE.Vector3(x, 0.3, z)); let d = 9; for (const q of pts) d = Math.min(d, Math.hypot(q.x - c.x, q.z - c.z)); if (d < 0.32) { const ov = +((0.32 - d) / 1.6 * 100).toFixed(1); if (!(window.__clip.worst.column >= ov)) window.__clip.worst.column = ov; } } }
    // his middle to its sides (cm), per step
    { const q = u.worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3()).setY(u.getWorldPosition(new THREE.Vector3()).y + 0.3 / 1));
      const d = Math.hypot(Math.max(0, Math.abs(q.x) * sc.x - S.hw), Math.max(0, Math.abs(q.z) * sc.z - S.hd)) / 1.6 * 100;
      if (!(window.__clip.nearKelo <= d)) window.__clip.nearKelo = +d.toFixed(1);
      const nk = window.__clip.nearBy || (window.__clip.nearBy = {}); if (!(nk[title] <= d)) nk[title] = +d.toFixed(1); }
    // unpacking: the part's distance from his nearer hand while he digs it out (cm), its least
    if (/Digging the part/.test(title)) { const G = typeof wnBuilt !== 'undefined' && wnBuilt.north; const pc = G && G.children.find(o => o.userData && o.userData.amPart);
      if (pc) { const P = pc.getWorldPosition(new THREE.Vector3()), d = Math.min(keloLeftHand.getWorldPosition(new THREE.Vector3()).distanceTo(P), keloRightHand.getWorldPosition(new THREE.Vector3()).distanceTo(P)) / 1.6 * 100;
        if (!(window.__clip.digHand <= d)) window.__clip.digHand = +d.toFixed(1); } }
    // the unit's own step per frame (a jump?)
    const p = u.getWorldPosition(new THREE.Vector3()); if (window.__uLast) { const d = p.distanceTo(window.__uLast) / 1.6 * 100; if (d > window.__clip.moved) window.__clip.moved = +d.toFixed(1); const mv = window.__clip.movedBy || (window.__clip.movedBy = {}); if (!(mv[title] >= d)) mv[title] = +d.toFixed(1); } window.__uLast = p; };
  requestAnimationFrame(clipLoop);
  return { known: Object.keys(w.known).length };
};

server.listen(PORT, async () => {
  const b = await chromium.launch(); const ctxB = await b.newContext({ viewport: { width: +(process.env.W || 480), height: +(process.env.H || 320) } }); const p = await ctxB.newPage();
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/^\[trace\]/.test(m.text()) || (process.env.CONSOLE && new RegExp(process.env.CONSOLE).test(m.text()))) console.log('console', m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
  const OPTS = JSON.parse(process.env.JOB_OPTS || '{}');
  console.log('setup', JSON.stringify(await p.evaluate(SETUP, { JOB, CYCLE_MS: +(process.env.CYCLE_MS || 15000), ELMIN: +(process.env.ELMIN || 0), DAY_HOUR: process.env.DAY_HOUR ? +process.env.DAY_HOUR : 11, OPTS })));
  if (process.env.PRE) console.log('pre', await p.evaluate(process.env.PRE));
  for (let run = 1; run <= +(process.env.RUNS || 1); run++) {
  console.log('RUN', run);
  for (let tries = 0; tries < 8; tries++) {
    for (let i = 0; i < 180; i++) { if (await p.evaluate(() => keloIsFree() && !state.isWalking && !indoorTrip.active)) break; await p.waitForTimeout(1000); }
    await p.evaluate(([JOB, OPTS]) => { window.__ran = null; window.__t0 = Date.now(); runMachineJob(JOB, Object.fromEntries(Object.entries(OPTS).filter(([k]) => k !== 'forklift'))).then(r => { window.__ran = String(r); }, e => { window.__ran = 'threw ' + e; }); }, [JOB, OPTS]);
    await p.waitForTimeout(4000);
    const r = await p.evaluate(() => [window.__ran, state.moodTitle, state.speechBubble]);
    if (r[0] !== 'false') break;
    console.log('start refused:', JSON.stringify(r).slice(0, 200)); await p.waitForTimeout(5000);
  }
  const t0 = Date.now(); let last = '', ranAt = null, lastChange = Date.now(), waitFree = 0;
  while (Date.now() - t0 < +(process.env.MAX_MS || 1200000)) {
    const s = await p.evaluate(JOB => ({ logged: (workshopState().log || []).some(e => e.key === JOB && e.at > window.__t0) && String((workshopState().log || []).find(e => e.key === JOB).ok), ran: window.__ran, step: state.moodTitle, trip: indoorTrip.active, cycles: (workshopState().cycles || []).filter(c => !(!c.alone && wsCycleLeft(c) <= 0 && window.__ran && (workshopState().log || []).some(e => e.key === JOB && e.at > window.__t0))).map(c => c.key + (c.alone ? ':' + Math.max(0, Math.round(wsCycleLeft(c) / 1000)) : ':hands')), staleHands: (workshopState().cycles || []).filter(c => !c.alone && wsCycleLeft(c) <= 0).map(c => c.title), job: workshopJobRunning ? workshopJobRunning.key : null, collects: window.__collects.length }), JOB);
    const line = `${s.step} | ran ${s.ran} | cycles ${s.cycles.map(c => c.replace(/:\d+$/, '')).join(',')} | job ${s.job} | collects ${s.collects} | logged ${s.logged}`;
    if (line !== last) { console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', line); last = line; lastChange = Date.now(); }
    else if (Date.now() - lastChange > 60000) { lastChange = Date.now(); console.log('STALL', await p.evaluate(() => JSON.stringify({ pos: indoorTrip.pos && [indoorTrip.pos.x, indoorTrip.pos.y, indoorTrip.pos.z].map(v => +v.toFixed(2)), path: indoorTrip.path && indoorTrip.path.length, ride: Boolean(indoorTrip.ride), liftY: workshopTrip.liftY, floor: workshopTrip.floor, held: window.__wsHeld, hold: window.__wsHold, busy: state.isBusy, walking: state.isWalking, said: state.speechBubble, fps: window.__fps, hidden: document.hidden, anim: workshopTrip.anim && (performance.now() - workshopTrip.anim.t0) / workshopTrip.anim.ms }))); }
    // (a job that answered 'waiting' (its supplies came by forklift first) is started again once he is free)
    if (s.ran === 'waiting' && !s.job && !s.trip && !s.cycles.length && await p.evaluate(() => keloIsFree() && !state.isWalking)) {
      if (!waitFree) waitFree = Date.now();
      else if (Date.now() - waitFree > 10000) { waitFree = 0; console.log('restart after waiting'); await p.evaluate(([JOB, OPTS]) => { window.__ran = null; runMachineJob(JOB, Object.fromEntries(Object.entries(OPTS).filter(([k]) => k !== 'forklift'))).then(r => { window.__ran = String(r); }, e => { window.__ran = 'threw ' + e; }); }, [JOB, OPTS]); }
    } else waitFree = 0;
    if (s.ran !== null && (s.logged || !/waiting|running/.test(s.ran)) && !s.cycles.length && !s.job && !s.trip) { if (!ranAt) ranAt = Date.now(); if (Date.now() - ranAt > 8000) break; } else ranAt = null;
    const cf = path.join(__dirname, 'cmd-' + JOB + '.js'); if (fs.existsSync(cf)) { const c = fs.readFileSync(cf, 'utf8'); fs.unlinkSync(cf); try { console.log('CMD', String(await p.evaluate(c)).slice(0, 1500)); } catch (e) { console.log('CMD error', e.message); } }
    await p.waitForTimeout(500);
  }
  console.log('stale hands cycles', JSON.stringify(await p.evaluate(() => (workshopState().cycles || []).filter(c => !c.alone && wsCycleLeft(c) <= 0).map(c => c.title))));
  if (JOB === 'mjf') console.log('PARK', await p.evaluate(() => { const m = workshopModel('mjf'), inner = m && (m.userData.inner || m), u = inner && inner.userData.unit; if (!u) return 'no unit';
    const G = wnBuilt.north, S = amUnitSize({}, u), c = G.worldToLocal(u.getWorldPosition(new THREE.Vector3())), bx = k => { const b = new THREE.Box3().setFromObject(workshopModel(k)); const a = G.worldToLocal(b.min.clone()), z = G.worldToLocal(b.max.clone()); return [Math.min(a.z, z.z), Math.max(a.z, z.z)]; };
    const st = bx('mjfstation'), pr = bx('mjf'), across = Math.abs(Math.sin(u.rotation.y)) > 0.7 ? S.hw : S.hd;
    return JSON.stringify({ inBay: u.parent === inner, at: [c.x, c.z].map(v => +v.toFixed(3)), ry: +u.rotation.y.toFixed(4), square: +Math.abs(Math.sin(2 * u.rotation.y)).toFixed(4), toStationCm: +((st[0] - (c.z + across)) / 1.6 * 100).toFixed(1), toPrinterCm: +(((c.z - across) - pr[1]) / 1.6 * 100).toFixed(1), parked: amParked, extras: typeof amSiteExtras === 'function' ? amSiteExtras(1).length : null }); }));
  }
  const out = await p.evaluate(() => ({ collects: window.__collects, dropped: [...new Set(window.__dropped)], clip: window.__clip, hsLog: window.__hsLog.slice(0, 40), hs: Object.entries(window.__hs).filter(([k, v]) => v.max > 3).map(([k, v]) => [k.slice(0, 50), v.n, v.max, v.maxDt, v.vmax, v.w, v.walk]), tr: window.__tr.filter(x => x.d > 20) }));
  console.log('collects', JSON.stringify(out.collects));
  console.log('dropped errands', JSON.stringify(out.dropped));
  if (JOB === 'mjf' || process.env.CLIP) console.log('clip', JSON.stringify(out.clip));
  console.log('hand step per frame (cm, his own frame) per step [title, frames, max cm/frame, dt ms at max, max hand speed m/s, reachW, walking]:');
  out.hs.forEach(r => console.log('  ', JSON.stringify(r)));
  console.log('new hand targets over 20 cm from his hands:', JSON.stringify(out.tr));
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); server.close();
});
