// A dump truck driven over the rail bridge (LA on): from Bridge Lane (AT) to the east ramp (DEST). Logs its
// height over the drawn ground along the deck and the Pass Road span (on top: well over it).
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const AT = (process.env.AT || '-100,-94,0').split(',').map(Number), DEST = (process.env.DEST || '240,-121.6').split(',').map(Number);
(async () => {
  const g = await boot({ port: +process.env.PORT || 8969, seed: 42, root: process.env.ROOT || undefined });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; renderer.render = function () { scene.updateMatrixWorld(); }; getStuckInSnow = async () => {}; /* (the snow turn-back is not what this probe is about) */ });
  const r = await P.evaluate(async ([AT, DEST, TP]) => {
    const R = n => Math.round(n * 10) / 10;
    for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    state.isBusy = true;
    const rodeAtStart = state.riding ? ((state.vehicles.find(x => x.id === state.riding) || {}).name || state.riding) : null;
    for (let i = 0; i < 1800 && (vehDriveRunning || state.riding); i++) await new Promise(r => setTimeout(r, 100));
    state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true;
    for (let i = 0; i < 100 && !railBridgeGroup; i++) { try { railSync(); } catch (e) {} await new Promise(r => setTimeout(r, 200)); }
    const NAME = 'A dump truck';
    state.toolInventory.push(NAME); const v = registerVehicle(NAME);
    v.fuel = 100; v.x = AT[0]; v.z = AT[1]; v.rotY = AT[2]; renderVehicles3D();
    state.knowHow = Object.assign(state.knowHow || {}, { truck: { at: 1 } });
    // (TP=1, probe only: he is put beside the truck instead of walking there, for builds where he cannot walk to it)
    if (TP) { const b = boardingSpot(v); state.botPos.x = b.x; state.botPos.z = b.z; }
    state.targetPos = boardingSpot(v); for (let k = 0; k < 4 && Math.hypot(state.botPos.x - state.targetPos.x, state.botPos.z - state.targetPos.z) > 1.5; k++) await waitForArrival(120000);
    const walked = [R(state.botPos.x), R(state.botPos.z), R(state.targetPos.x), R(state.targetPos.z), currentPathPartial ? 'partial' : 'full'];
    const t0 = performance.now(), track = []; let maxStep = 0, lp = null, minOverSpan = Infinity, minOverDeck = Infinity, onSpan = 0, onDeck = 0;
    const B = SITE.railBridge, S = B.spans[0];
    const iv = setInterval(() => {
      v.fuel = 100; if (typeof vehOdo !== 'undefined' && vehOdo) vehOdo.d = 0;   // (a full tank all the way: this probe is about the route, not the fuel)
      const x = state.riding ? state.botPos.x : v.x, z = state.riding ? state.botPos.z : v.z, y = state.botPos.y !== undefined ? state.botPos.y : (vehicleMeshes[v.id] ? vehicleMeshes[v.id].position.y : 0), gy = getAnalyticalGroundHeight(x, z);
      const my = vehicleMeshes[v.id] ? vehicleMeshes[v.id].position.y : y;
      if (lp) maxStep = Math.max(maxStep, Math.hypot(x - lp.x, z - lp.z)); lp = { x, z };
      if (Math.abs(z - B.z) < B.w / 2 && x > S.o0 && x < S.o1) { onSpan++; minOverSpan = Math.min(minOverSpan, my - gy); }
      if (Math.abs(z - B.z) < B.w / 2 && x > B.deck.x0 + 4 && x < B.deck.x1 - 4) { onDeck++; minOverDeck = Math.min(minOverDeck, my - gy); }
      if (track.length < 400 && (track.length === 0 || Math.hypot(x - track[track.length - 1][1], z - track[track.length - 1][2]) > 8)) track.push([R((performance.now() - t0) / 1000), R(x), R(z), R(my - gy)]);
    }, 33);
    const says = []; const sv = setInterval(() => { const b = state.speechBubble; if (b && says[says.length - 1] !== b) says.push(R((performance.now() - t0) / 1000) + ' ' + b.slice(0, 100)); }, 200);
    const notes = []; const bn = typeof maintNote === 'function' ? maintNote : null; if (bn) maintNote = (k, d) => { notes.push(R((performance.now() - t0) / 1000) + ' ' + k + ' ' + JSON.stringify(d).slice(0, 140)); return bn(k, d); };
    if (typeof drvLog !== 'undefined') drvLog.length = 0;
    let res; try { res = await driveVehicle(v, { x: DEST[0], z: DEST[1] }, 'Deck test'); } catch (e) { res = 'ERR ' + e.message; }
    clearInterval(iv); clearInterval(sv); if (bn) maintNote = bn;
    return { rodeAtStart, ridingAfterWait: state.riding, says: says.slice(0, 20), notes: notes.slice(0, 20), drv: typeof drvLog !== 'undefined' ? drvLog.slice(0, 30).map(e => JSON.stringify(e).slice(0, 220)) : null, walked, res, s: R((performance.now() - t0) / 1000), at: [R(v.x), R(v.z)], off: R(Math.hypot(v.x - DEST[0], v.z - DEST[1])), onSpan, minOverSpan: R(minOverSpan), onDeck, minOverDeck: R(minOverDeck), maxStep33: R(maxStep), say: state.speechBubble && state.speechBubble.slice(0, 120), track };
  }, [AT, DEST, process.env.TP === '1']);
  console.log(JSON.stringify(r)); console.log('errors', g.errors.length, g.errors.slice(0, 3));
  await g.close();
})();
