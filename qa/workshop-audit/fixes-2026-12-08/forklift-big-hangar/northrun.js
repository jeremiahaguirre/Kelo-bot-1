// Step (b) live: a second forklift for the big hangar, bought from the wallet, mailed, picked up, set up, then
// used for a big-hangar job. QA setup only: the wallet is topped up with a credit marked as QA (a fresh world has
// no $21,500), and the 4 world-hour delivery wait is skipped (its time set to now); both are logged.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/north';
const T0 = Date.now();
const log = s => { s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ${s}`; console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
async function shot(page, name, cam) {
  await page.evaluate(c => { if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; } state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); }, cam);
  const st = await page.addStyleTag({ content: FULL });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(2500);
  try { await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 180000 }); log('shot ' + name); } catch (e) { log('shotfail ' + name); }
  await st.evaluate(n => n.remove()); await page.evaluate(() => { window.dispatchEvent(new Event('resize')); state.cameraMode = 'follow'; });
}
const until = async (page, fn, ms, label) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await page.evaluate(fn).catch(() => null); if (r) return r; await page.waitForTimeout(3000); } log('TIMEOUT ' + label); return null; };
(async () => {
  const { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  const s0 = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    if (typeof buildNorthHangar3D === 'function') { try { buildNorthHangar3D(); } catch (e) {} }
    state.vehicles = state.vehicles.filter(v => !/forklift/i.test(v.name));
    state.belongings.push({ name: 'An electric forklift', category: 'vehicle' });
    const shop = registerVehicle('An electric forklift'); shop.charge = 80; shop.plugged = true;
    if (typeof readyToOperate === 'function') readyToOperate = () => true;
    renderVehicles3D();
    const p = { id: 'pb', status: 'building', bom: bomFromTemplate('ultralight'), site: null };
    state.buildProjects = [p]; siteFor(p); placeAssemblyMesh(p);
    walletEarn(25000, 'qa', 'QA test setup: topped up so the purchase can be shown');
    const before = walletBalance();
    const ordered = forkliftNorthOrder();
    const O = state.workshop.northForkliftOrder;
    const after = walletBalance();
    const row = walletState().ledger.find(r => /big hangar/.test(r.note || ''));
    return { shop: [shop.x, shop.z, shop.rotY], site: [p.site.bay, p.site.name], before, after, ordered, order: O && { price: O.price, inHours: (O.arrivesAt - O.at) / ((typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 43200000) / 24) }, row, say: state.speechBubble };
  });
  log('ORDER ' + JSON.stringify(s0));
  await page.evaluate(() => { state.workshop.northForkliftOrder.arrivesAt = Date.now(); });
  log('QA: delivery wait skipped (arrivesAt set to now)');
  const mail = await until(page, () => state.mailbox.find(m => /big hangar/i.test(m.name)) || null, 60000, 'mail');
  log('MAIL ' + JSON.stringify(mail && { from: mail.from, name: mail.name, note: mail.note }));
  await page.evaluate(() => { if (typeof ringPostOfficeBell === 'function') ringPostOfficeBell(); });
  const got = await until(page, () => { const v = theNorthForklift(); return v ? { id: v.id, at: [v.x, v.z], owned: ownedItemNames().filter(n => /forklift/i.test(n)) } : null; }, 900000, 'pickup');
  log('PICKED UP ' + JSON.stringify(got));
  const set = await until(page, () => { const v = theNorthForklift(); return v && v.setUp ? { at: [+v.x.toFixed(2), +v.z.toFixed(2), +v.rotY.toFixed(3)], park: forkliftNorthCharger().park, charge: v.charge, plugged: v.plugged, diary: state.diaryEntries.find(e => /charger up on the back wall/.test(e.text)) && 'yes', charger: Boolean(forkliftNorthChargerGroup) } : null; }, 1200000, 'setup');
  log('SET UP ' + JSON.stringify(set));
  if (!set) { log('page errors ' + errors.length); await browser.close(); return; }
  await shot(page, 'big-hangar-forklift-2-at-its-charger', [57, 6, -104, 52, 0.5, -114]);
  await page.evaluate(() => {
    state.isCollectingMail = true;
    window.__F = []; window.__frames = 0;
    keloEveryFrame(() => { window.__frames++; const q = workshopTrip.forkliftPose; if (!q || !workshopTrip.active) return; const l = window.__F[window.__F.length - 1]; if (!l || l.x !== q.x || l.z !== q.z || l.ry !== q.ry) { const pl = workshopTrip.forkliftPallet; window.__F.push({ ...q, loaded: Boolean(pl && pl.parent && pl.parent !== scene), leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say }); } });
    window.__shop0 = (() => { const v = theForklift(); return [v.x, v.z, v.rotY]; })();
    window.__wsHold = 'forklift:build bay';
  });
  // (the build loop only starts a job when he is free: wait for that, as it would)
  const free = await until(page, () => (typeof keloIsFree === 'function' ? keloIsFree() : true) && !state.isWalking, 900000, 'free');
  log('free to start the job ' + JSON.stringify(free));
  let shotTaken = false;
  const runP = page.evaluate(async () => { state.isPracticing = true; const p = state.buildProjects[0]; const sub = p.bom.subs.find(s => s.key === 'engine'); const ok = await forkliftNorthCarry(p, sub); state.isPracticing = false; const pl = workshopTrip.forkliftPlan; return { ok, why: forkliftNorthCarry.why, fail: pl && pl.fail, from: pl && pl.from, drop: pl && pl.drop, legs: pl && pl.legs && pl.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')), driveS: pl && pl.driveS, used: pl && pl.used, diary: state.diaryEntries[0] && state.diaryEntries[0].text }; });
  const watch = (async () => {
    for (let i = 0; i < 3000 && !shotTaken; i++) {
      await page.waitForTimeout(500);
      const st = await page.evaluate(() => ({ held: window.__wsHeld, at: workshopTrip.forkliftPose })).catch(() => null);
      if (st && st.held === 'forklift' && st.at) {
        shotTaken = true; const wx = 53.5 + st.at.x, wz = -7.1 + st.at.z;
        await shot(page, 'big-hangar-forklift-2-carrying', [wx + 6, 6, wz + 6, wx, 1.0, wz]);
        await page.evaluate(() => { window.__wsHold = null; }); log('released the look-only hold');
      }
    }
  })();
  const res = await runP; shotTaken = true; await watch;
  log('RESULT ' + JSON.stringify(res));
  const chk = await page.evaluate(() => {
    const v = theNorthForklift(), world = flWorldPrep(flWorldObstacles(v));
    const hits = []; window.__F.forEach((q, i) => { const h = forkliftWorldHit(q, world, q.loaded, flNorthFloor); if (h && !/a build/.test(h)) hits.push([i, q.leg, h]); });
    const shop = theForklift();
    return { framesWithPose: window.__F.length, loaded: window.__F.filter(q => q.loaded).length, hits: hits.slice(0, 5), hitCount: hits.length, end: [+v.x.toFixed(2), +v.z.toFixed(2)], park: forkliftNorthCharger().park, shopBefore: window.__shop0, shopAfter: [shop.x, shop.z, shop.rotY], charges: [shop.charge, v.charge] };
  });
  log('CHECK ' + JSON.stringify(chk));
  log('page errors ' + errors.length + ' ' + JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
