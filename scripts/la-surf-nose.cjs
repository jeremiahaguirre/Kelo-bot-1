// Which end of the board leads: from his wading in to a stroke or two, how far its fins are behind its middle along the way he faces (u; more than 0.5: they are behind him)
//   node scripts/la-surf-nose.cjs <siteDir>
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || '_site')), { browser, page, errors } = await boot(srv, { level: 'fast', width: 320, height: 240, settle: 300, nodraw: true, clock: true, seed: 5 });
  const out = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 900 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await __frames(30); await wait(20); }
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false, season: 'Summer', dayOfYear: 200 }; }; laSurfDay = () => 2.3; laSurfNow.day = 2.3; laSurfNow.heights.clear(); await wait(1500); window.__warp = true;
    const z = laSheet(0, 1100).z, edge = laBeachEdge(z); Object.assign(indoorTrip.pos, { x: edge + 3 + LA_ORIGIN.x, y: laGroundLocal(edge + 3, z), z: z + LA_ORIGIN.z }); laFace(Math.PI);
    setCarriedObject(await laGarmentModel('surfboard', 0xf8fafc), 0); await __frames(150); carriedObject.userData.underArm = true; await __frames(70); const b = carriedObject, log = [];
    const fins = way => { const f = new THREE.Vector3(), c = new THREE.Vector3(), w = new THREE.Vector3(Math.sin(way), 0, Math.cos(way)); b.updateMatrixWorld(true); new THREE.Box3().setFromObject(b, true).getCenter(c); b.traverse(o => { if (o.isMesh && o.material.name === 'fin') new THREE.Box3().setFromObject(o, true).getCenter(f); }); return +(-f.sub(c).dot(w)).toFixed(2); };
    log.push('under his arm ' + fins(keloGroup.rotation.y)); { let on = true; laWadeOut(edge, z).then(() => { on = false; }); while (on) await __frames(10); } log.push('afloat ' + fins(keloGroup.rotation.y));
    const g = laBoardAfloat(), h0 = keloGroup.rotation.y; laSurfSession(g).catch(() => {}); await __frames(6); log.push('lying down: he faced ' + h0.toFixed(2) + ' the board goes ' + laSurfer.yaw.toFixed(2) + ' fins ' + fins(laSurfer.yaw)); await __frames(240); log.push('paddling: yaw ' + laSurfer.yaw.toFixed(2) + ' fins ' + fins(laSurfer.yaw) + ' v ' + laSurfer.v.toFixed(1)); return log;
  }); console.log(out.join('\n') + '\npage errors ' + errors.length); await browser.close(); process.exit(0);
})();
