// Old saves and reloads with pallets: node scripts/live-forklift-saves.cjs <oldSiteDir> <newSiteDir>
// 1. A save from the old build with six pallets piled in the hangar (as its forkliftMovePallet left them), a record upstairs
//    and a crate on the forks, loaded on the new one twice over: none lost, none doubled, none on another.
// 2. On the new build a pallet is moved and the game left in the middle of the trip: after the load it is where it was.
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./perf-lib.cjs');
(async () => {
  const [a, b] = await Promise.all(process.argv.slice(2, 4).map(d => serve(path.resolve(d)))), browser = await chromium.launch(), errs = [];
  const open = async (srv, store) => {
    const base = `http://127.0.0.1:${srv.address().port}`, page = await (await browser.newContext({ viewport: { width: 320, height: 200 } })).newPage();
    page.on('pageerror', e => errs.push(String(e.message)));
    await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
    await page.addInitScript(s => {
      if (s && !sessionStorage.getItem('put')) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('put', '1'); }
      const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {};
    }, store || null);
    await page.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => { if (typeof decideNextAction === 'function') decideNextAction = async () => {}; return typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 20 && typeof wsGroup !== 'undefined'; }, null, { timeout: 120000 });
    await page.waitForTimeout(6000);
    return page;
  };
  const truck = () => { if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); } const v = theForklift(); v.charge = 90; state.knowHow = state.knowHow || {}; state.knowHow.forklift = { at: Date.now(), from: 'probe', how: '' }; return v; };
  const facts = p => p.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    const S = WORKSHOP_SITE, all = [...scene.children, ...[wsFloor2, wsFloor3].filter(Boolean).flatMap(g => g.children)].filter(o => o.userData && o.userData.isPallet && o.name !== 'weldPallet'), at = all.map(o => o.getWorldPosition(new THREE.Vector3()));
    let near = 99; at.forEach((q, i) => at.forEach((w, j) => { if (i < j) near = Math.min(near, q.distanceTo(w)); }));
    const m = vehicleMeshes[theForklift().id];
    return { rack: state.workshop.rack ? state.workshop.rack.map(q => q && q.what) : null, recs: (state.workshop.pallets || []).map(q => `${q.what} f${q.floor || 1} ${(q.x - S.x).toFixed(1)},${(q.z - S.z).toFixed(1)}`), drawn: all.length, nearest: +near.toFixed(2), onForks: m && m.userData.load ? m.userData.load.children.length : null, crate: theForklift().flCrate || null };
  });
  const keep = p => p.evaluate(() => { savePersistentBrainStateNow(); return { ...localStorage }; });
  const p1 = await open(a);
  await p1.evaluate(`(${truck})(); { const P = workshopHangarBays('parking')[0]; state.workshop = state.workshop || {}; state.workshop.pallets = ['glass batch', 'machine parts', 'maple lumber', 'a truck engine', 'glass batch', 'aluminium sheet stock'].map((what, i) => ({ what, x: P.x + 2.4 + i * 0.03, z: P.z, at: Date.now() - i * 1e6 })); theForklift().flCrate = 'PA12 powder'; }`);
  const s1 = await keep(p1); console.log('old  ', JSON.stringify(await facts(p1))); await p1.close();
  const p2 = await open(b, s1), f2 = await facts(p2); console.log('new  ', JSON.stringify(f2));
  const s2 = await keep(p2); await p2.close();
  const p3 = await open(b, s2), f3 = await facts(p3); console.log('again', JSON.stringify(f3), 'same', JSON.stringify(f2) === JSON.stringify(f3));
  // the middle of a trip
  await p3.evaluate(() => { inSnow = () => false; state.workshop.pallets = []; forkliftPlacedPallets.splice(0).forEach(o => o.parent && o.parent.remove(o)); const v = theForklift(); v.flCrate = null; vehicleMeshes[v.id].userData.load.clear(); });
  const f4 = await facts(p3); console.log('start', JSON.stringify(f4));
  await p3.evaluate(() => { state.isBusy = state.isPracticing = state.isBuilding = state.isSleeping = false; const b = boardingSpot(theForklift()); state.botPos = { x: b.x, z: b.z }; state.targetPos = { ...state.botPos }; keloGroup.position.x = b.x; keloGroup.position.z = b.z; window.__r = forkliftMovePallet(); });
  await p3.waitForFunction(() => /^Forklift: carrying/.test(state.moodTitle), null, { timeout: 120000 }); await p3.waitForTimeout(1500);
  const mid = await facts(p3), s3 = await keep(p3); console.log('mid  ', JSON.stringify(mid)); await p3.close();
  const p4 = await open(b, s3), f5 = await facts(p4); console.log('back ', JSON.stringify(f5), 'as before the trip', JSON.stringify(f5) === JSON.stringify(f4));
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); a.close(); b.close();
})().catch(e => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
