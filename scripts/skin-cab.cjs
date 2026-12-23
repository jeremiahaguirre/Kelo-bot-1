// node scripts/skin-cab.cjs <siteDir> <out.jpg> [skin ids] ["Pickup Truck,Row-Crop Tractor"]: each skin on the driver's seat (set there, no drive): how far anything of
// his head comes out over the roof (cm; what is hidden is named), and a picture from outside. One row a vehicle
const path = require('path'), fs = require('fs'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const S = Number(process.env.SIZE || 220), srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, width: S, height: S, settle: 1500, seed: 7 });
  const out = await page.evaluate(async ([ids, cars, S]) => {
    decideNextAction = async () => {}; scheduleReturnHome = () => {}; const wait = ms => new Promise(r => setTimeout(r, ms)), log = [], V = THREE.Vector3; for (let i = 0; i < 150 && !(keloIsFree() && !indoorTrip.active); i++) await wait(200);
    if (!ids.length) ids = KELO_SKINS.map(s => s.id); const cv = document.createElement('canvas'); cv.width = S * ids.length; cv.height = S * cars.length; const g = cv.getContext('2d');
    for (const [row, name] of cars.entries()) {
      const v = state.vehicles.find(q => q.name === name) || registerVehicle(name); for (let i = 0; i < 200 && !(vehicleMeshes[v.id] && keloCabOf(vehicleMeshes[v.id])); i++) await wait(100); const m = vehicleMeshes[v.id];
      Object.assign(state.botPos, { x: v.x, z: v.z }); state.targetPos = { x: v.x, z: v.z }; state.isBusy = true; state.riding = v.id; state.ridingMode = 'land'; state.ridingSpeed = 1; for (let i = 0; i < 100 && !(keloClip.cur && keloClip.cur.phase === 'loop'); i++) await wait(200); await wait(1500);
      for (const [col, id] of ids.entries()) {
        state.skins = { owned: [id], equipped: id, purchases: [] }; await keloWearSoon(id); for (let i = 0; i < 100 && keloSkinBuilt.skin !== id; i++) await wait(50); await wait(900);
        const R = keloSkinRig; keloGroup.updateMatrixWorld(true); m.updateMatrixWorld(true); const c = keloHead.getWorldPosition(new V()), ray = new THREE.Raycaster(c.clone().setY(c.y + 6), new V(0, -1, 0), 0, 6), hit = ray.intersectObject(m, true).find(h => { for (let p = h.object; p; p = p.parent) if (!p.visible || p === keloGroup) return false; return true; }), roof = hit ? hit.point.y : 99, p = new V(); let top = -99;
        keloHead.traverseVisible(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) top = Math.max(top, p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y); });
        log.push(`${name} ${id}: roof ${skinRoofOver().toFixed(2)} inside, ${(roof - c.y).toFixed(2)} on top; his head ${(top - c.y).toFixed(2)}${top > roof ? `  OUT ${((top - roof) / 1.6 * 100).toFixed(1)} cm` : ''}  (hat ${R.hat.toFixed(2)}, hidden ${(R.roofed || []).map(o => o.name || 'aerial').join(' ') || '-'})`);
        const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 400), a = m.rotation.y + Math.PI / 2 + 0.75; cam.layers.mask = camera.layers.mask; cam.position.set(c.x + Math.sin(a) * 5.4, c.y + 1.5, c.z + Math.cos(a) * 5.4); cam.lookAt(c.x, c.y + 0.35, c.z); cam.updateMatrixWorld(true);
        applySkyForHour(12, 200); window.__nodraw = false; renderer.setRenderTarget(null); renderer.render(scene, cam); g.drawImage(renderer.domElement, col * S, row * S, S, S); window.__nodraw = true; g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(id, col * S + 4, row * S + 12);
      }
      state.riding = null; state.ridingMode = null; await wait(4000); state.isBusy = false;
    }
    return { url: cv.toDataURL('image/jpeg', 0.86), log };
  }, [(process.argv[4] || '').split(',').filter(Boolean), (process.argv[5] || 'Pickup Truck').split(','), S]);
  fs.writeFileSync(process.argv[3], Buffer.from(out.url.split(',')[1], 'base64')); console.log(out.log.join('\n')); console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
