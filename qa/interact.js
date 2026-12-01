// Kelo-1 interaction check (look2026 / storehouse realism). KELO_ROOT=<repo> PORT=.. OUT=<dir> node interact.js
// Walks him through: put two new tools away, take one down, hold it, put it back, then a NetNode visit and
// a cafe visit. A sampler (every 100 ms in the page) reports: an item in his hands that is away from his
// hands (floating), Kelo inside an obstacle he is not allowed in (through a wall/rack/furniture), and after
// each put-away: shelf items overlapping each other or floating above / sunk into their shelf.
const { boot } = require('./boot');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.env.OUT || path.join(__dirname, 'shots-interact'); fs.mkdirSync(out, { recursive: true });
  const { W, look, shot, wait, done, page } = await boot({ gfx: process.env.GFX || 'high', seed: 4242, dsf: +process.env.DSF || 2 });
  const T0 = Date.now(), log = m => console.log('[' + ((Date.now() - T0) / 1000).toFixed(0) + 's]', m);
  await W(() => { const st = document.createElement('style'); st.textContent = '.ui-toast, #storyCard, [id*="story"], [class*="toast"] { display: none !important; }'; document.head.appendChild(st);
    window.perfCanAutoStep = () => false; runAutonomousLifeTick = () => {}; if (typeof placesToNotice === 'function') { placesToNotice = () => []; } noticeNextAt = Infinity;
    state.isCollectingMail = false; state.isBusy = false; state.isPracticing = false;
    state.botPos = { x: 9.6, z: -9.5 }; state.targetPos = { ...state.botPos };
    // the sampler
    window.__rep = { floating: [], walls: [], samples: 0, carriedSamples: 0, maxGap: 0 };
    const hl = new THREE.Vector3(), hr = new THREE.Vector3(), bx = new THREE.Box3();
    window.__samp = setInterval(() => {
      const R = window.__rep; R.samples++;
      const b = state.botPos;
      worldObstacles.forEach(o => {
        if (o.interior || o.ambCar) return; // interiors' own furniture is checked by its path test (itest paths)
        const inside = typeof indoorTrip !== 'undefined' && indoorTrip.active && o.building; // on an indoor trip he is inside that building
        const visit = typeof interiorVisitNow !== 'undefined' && interiorVisitNow;
        if (inside || visit) return;
        const d = obstacleProbe(o, b.x, b.z).d;
        if (d < -0.15) R.walls.push({ at: [+b.x.toFixed(2), +b.z.toFixed(2)], what: o.building || o.part || o.name || 'obstacle', d: +d.toFixed(2), title: state.moodTitle });
      });
      // (while a hand-off is under way the thing eases between the shelf and his hands on purpose: js/kelo-handoff.js)
      const handing = typeof keloHandoffBusy === 'function' && keloHandoffBusy();
      if (handing) R.handoffSamples = (R.handoffSamples || 0) + 1;
      if (carriedObject && carriedObject.parent && keloLeftHand && keloRightHand && !handing) {
        R.carriedSamples++;
        keloLeftHand.getWorldPosition(hl); keloRightHand.getWorldPosition(hr);
        bx.setFromObject(carriedObject);
        const g = Math.min(bx.distanceToPoint(hl), bx.distanceToPoint(hr));
        R.maxGap = Math.max(R.maxGap, g);
        if (g > 0.18) R.floating.push({ gap: +g.toFixed(2), item: carriedObject.userData.itemName || '?', title: state.moodTitle });
      }
    }, 100);
    window.__shelfCheck = () => {
      const res = { overlaps: [], floating: [], sunk: [], items: 0 };
      if (!shelfItemsGroup) return res;
      shelfItemsGroup.updateMatrixWorld(true);
      const boxes = [];
      shelfItemsGroup.children.forEach(h => {
        if (!h.userData || !h.userData.itemName) return;
        const bb = new THREE.Box3().setFromObject(h); if (bb.isEmpty()) return;
        res.items++;
        const slotY = storehouseGroup.localToWorld(new THREE.Vector3(h.position.x, h.position.y, h.position.z)).y;
        if (bb.min.y - slotY > 0.05) res.floating.push(h.userData.itemName + ' +' + (bb.min.y - slotY).toFixed(2));
        if (slotY - bb.min.y > 0.05) res.sunk.push(h.userData.itemName + ' -' + (slotY - bb.min.y).toFixed(2));
        boxes.push([h.userData.itemName, bb.expandByScalar(-0.01)]);
      });
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (boxes[i][1].intersectsBox(boxes[j][1])) res.overlaps.push(boxes[i][0] + ' x ' + boxes[j][0]);
      return res;
    };
  });
  const until = async (fn, ms, label) => { const t = Date.now(); while (Date.now() - t < ms) { if (await W(fn)) return true; await wait(500); } log('TIMEOUT ' + label); return false; };
  // the camera goes to him: a little in front and to the side, at chest height
  const lookIn = () => W(() => { const k = keloGroup.position, r = keloGroup.rotation.y, fx = Math.sin(r), fz = Math.cos(r);
    state.cameraMode = 'none'; camera.position.set(k.x + fx * 2.2 + fz * 1.1, k.y + 1.9, k.z + fz * 2.2 - fx * 1.1); controls.target.set(k.x, k.y + 0.8, k.z); controls.update(); });
  const hide = () => W(() => { const cv = renderer.domElement; document.querySelectorAll('body *').forEach(e => { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'absolute') && !e.contains(cv) && !cv.contains(e)) e.style.visibility = 'hidden'; }); });
  const frames = async (tag, startFn, doneFn) => {
    // three frames: when he is inside with it in his hands, a moment later, and when it is on the shelf / in his hands
    await until(startFn, 1200000, tag + ' start'); await lookIn(); await hide(); await wait(1500); await shot(path.join(out, tag + '-1.png'));
    await wait(2500); await lookIn(); await wait(800); await shot(path.join(out, tag + '-2.png'));
    await until(doneFn, 1200000, tag + ' done'); await lookIn(); await wait(1500); await shot(path.join(out, tag + '-3.png'));
  };
  const report = {};
  log('put away');
  await W(() => { state.toolInventory.unshift('claw hammer', 'tape measure'); state.unstoredItems.push('claw hammer', 'tape measure'); window.__pa = null; putAwayItems().then(r => { window.__pa = r; }); });
  await frames('putaway', () => indoorTrip.active && carriedObject, () => window.__pa !== null);
  report.putaway = { result: await W(() => window.__pa), shelf: await W(() => window.__shelfCheck()) };
  log('take down');
  await W(() => { window.__fe = undefined; fetchFromStorehouse(/claw hammer/i).then(r => { window.__fe = r ? r.name : null; }); });
  await frames('pickup', () => indoorTrip.active, () => window.__fe !== undefined && !indoorTrip.active);
  report.fetch = await W(() => ({ got: window.__fe, carrying: carriedObject ? carriedObject.userData.itemName || 'yes' : null }));
  // he holds it for a few seconds (walking a little) before putting it back
  await W(() => { state.targetPos = { x: state.botPos.x + 2, z: state.botPos.z + 1.5 }; });
  await wait(6000);
  log('put back');
  await W(() => { window.__pb = null; putAwayItems().then(r => { window.__pb = r; }); });
  await until(() => window.__pb !== null, 300000, 'put back');
  report.putback = { result: await W(() => window.__pb), shelf: await W(() => window.__shelfCheck()), outCopies: await W(() => storeCopiesOut().length) };
  log('netnode');
  await W(() => { state.botPos = { x: TOWN_LOCATIONS.cyber.x, z: TOWN_LOCATIONS.cyber.z + 1 }; state.targetPos = { ...state.botPos }; window.__nn = false; browseInternet('Kalimba').then(() => { window.__nn = true; }); });
  report.netnode = await until(() => window.__nn && !interiorVisitNow, 300000, 'netnode');
  log('cafe');
  await W(() => { state.botPos = { x: TOWN_LOCATIONS.cafe.x, z: TOWN_LOCATIONS.cafe.z + 1 }; state.targetPos = { ...state.botPos }; state.fullness = 30; if (typeof storedFoodName === 'function') storedFoodName = () => null; (state.gardenPlots || []).forEach(p => { p.growth = 0; }); window.__ca = false; eatSomething('Hungry').then(() => { window.__ca = true; }); });
  report.cafe = await until(() => window.__ca && !interiorVisitNow, 300000, 'cafe');
  report.sampler = await W(() => { clearInterval(window.__samp); const R = window.__rep; return { samples: R.samples, handoffSamples: R.handoffSamples || 0, carriedSamples: R.carriedSamples, maxHandGap: +R.maxGap.toFixed(2), floating: R.floating.slice(0, 12), floatingCount: R.floating.length, walls: R.walls.slice(0, 12), wallCount: R.walls.length }; });
  console.log('REPORT', JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(out, 'interact-report.json'), JSON.stringify(report, null, 1));
  await done();
})();
