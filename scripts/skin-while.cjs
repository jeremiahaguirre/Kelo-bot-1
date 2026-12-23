// node scripts/skin-while.cjs <siteDir> [skin ids]: the player puts another skin on (equipKeloSkin, as the wardrobe does) while he walks, carries a crate, works with the
// drill, drives the pickup (DO=walking,carrying,drilling,driving: only these): is he ever without a body, does he go on, does what he holds stay in his hands (palms to the crate, cm), does he jump. Nothing drawn, the game's own clock
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), ids = (process.argv[3] || 'ember,autumn_maple,solar_flare,spark,classic').split(',');
  const { browser, page, errors } = await boot(srv, { level: 'high', nodraw: true, width: 240, height: 160, settle: 1000, seed: 7 });
  const out = await page.evaluate(async ([ids, DO]) => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), o = [], v = new THREE.Vector3(), box = new THREE.Box3(); decideNextAction = async () => {}; getStuckInSnow = () => {};
    state.skins = { owned: KELO_SKINS.map(s => s.id), equipped: 'classic', purchases: [] }; for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(200);
    const parts = () => { let n = 0; keloGroup.traverseVisible(m => { if (m.isMesh) n++; }); return n; };
    const palms = () => (carriedObject ? Math.max(...[keloLeftHand, keloRightHand].map(h => { box.setFromObject(carriedObject); return box.distanceToPoint(h.localToWorld(v.set(0, -KELO_PALM, 0))) / 1.6 * 100; })) : null);
    const home = { ...state.botPos }; let on = true;
    const stroll = async () => { while (on) { for (const q of [{ x: home.x + 9, z: home.z + 6 }, home]) { if (!on) return; state.isBusy = true; state.targetPos = { ...q }; await waitForArrival(30000); } } };
    const does = {
      walking: [stroll, () => state.isWalking],
      carrying: [async () => { state.isBusy = true; setCarriedObject(buildItemModel3D('A toolbox'), 0); await wait(2500); await stroll(); setCarriedObject(null, 0, { stow: true }); }, () => state.isWalking && Boolean(carriedObject)],
      drilling: [async () => { state.isBusy = true; state.microPose = 'digging'; while (on) { state.microPose = 'digging'; await wait(50); } state.microPose = null; }, () => keloDrillToolGroup.visible],
      driving: [async () => { state.isBusy = false; await wait(500); let c = state.vehicles.find(q => q.name === 'Pickup Truck'); if (!c) { c = registerVehicle('Pickup Truck'); c.fuel = 100; } for (let i = 0; i < 300 && !vehicleMeshes[c.id]; i++) await wait(100); const s = { x: c.x + 4, z: c.z + 4 }; Object.assign(state.botPos, s); state.targetPos = { ...s }; await wait(800); let r = false; for (let i = 0; i < 40 && !r; i++) { if (keloIsFree() && !state.riding) r = await driveVehicle(c, { x: c.x + 160, z: c.z + 90 }, 'a drive'); if (!r) await wait(1000); } }, () => state.riding && state.isWalking],
    };
    for (const [name, [go, is]] of Object.entries(does).filter(d => !DO || DO.split(',').includes(d[0]))) {
      on = true; let over = false; go().then(() => { over = true; }, e => { over = 'error ' + e.message; }); for (let k = 0; k < 2; k++) { for (let i = 0; i < 600 && !is() && !over; i++) await wait(100); if (!k) await wait(1500); }
      const end = async () => { on = false; for (let i = 0; i < 300 && !over && name !== 'driving'; i++) await wait(100); };
      if (!is()) { o.push(`${name}: NOT SEEN (${over}; ${state.moodTitle}; busy ${state.isBusy}, riding ${Boolean(state.riding)}, carries ${Boolean(carriedObject)})`); await end(); continue; }
      const base = palms();
      for (const id of ids) {
        const was = keloSkinBuilt.skin, t = performance.now(); let least = 1e9, far = 0, jump = 0, off = 0, n = 0, last = keloGroup.position.clone(), at = performance.now(); equipKeloSkin(id, { quiet: true });
        while ((keloSkinBuilt.skin !== id || keloSkinWait.id || performance.now() - t < 1200) && performance.now() - t < 20000) { await new Promise(r => requestAnimationFrame(r)); n++; least = Math.min(least, parts()); const c = palms(); if (c !== null) far = Math.max(far, c); if (!is()) off++;
          const now = performance.now(); jump = Math.max(jump, keloGroup.position.distanceTo(last) / Math.max(0.03, (now - at) / 1000)); last.copy(keloGroup.position); at = now; }
        o.push(`${name}: ${was} -> ${keloSkinBuilt.skin}, never under ${least} parts, fastest ${jump.toFixed(1)} u/s, stopped in ${off} of ${n} frames${base === null ? '' : `, palms to what he carries at most ${far.toFixed(1)} cm (before ${base.toFixed(1)})`}`);
      }
      await end();
    }
    return o;
  }, [ids, process.env.DO || '']);
  console.log(out.join('\n')); console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
