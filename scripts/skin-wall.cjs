// node scripts/skin-wall.cjs <siteDir> <out.jpg> [skin ids]: he stands outside, back, side and face to his house's wall, his middle as near as js/solid.js lets him:
// how far wings, cape, tail, staff are folded and how far anything of him goes into the wall (cm). A picture of each, back to the wall
const path = require('path'), fs = require('fs'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const S = 320, srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, width: S, height: S, settle: 1500, seed: 7 });
  const out = await page.evaluate(async ([ids, S]) => {
    decideNextAction = async () => {}; const wait = ms => new Promise(r => setTimeout(r, ms)), log = [], V = THREE.Vector3; for (let i = 0; i < 150 && !(keloIsFree() && !indoorTrip.active); i++) await wait(200); state.isBusy = true;
    const cv = document.createElement('canvas'); cv.width = S * ids.length; cv.height = S * 2; const g = cv.getContext('2d'), H = HOUSE, wall = H.x + H.w / 2, z = H.z - H.d * 0.2; let x = wall + 0.2; for (; x < wall + 2 && solidRoom(solidAround(x, z, keloGroup.position.y, 1.2), x, z, keloGroup.position.y, 1.2).d < 0.45; x += 0.02); log.push(`his middle stands ${((x - wall) / 1.6).toFixed(2)} m from the wall`);
    for (const [col, id] of ids.entries()) {
      state.skins = { owned: [id], equipped: id, purchases: [] }; await keloWearSoon(id); for (let i = 0; i < 100 && keloSkinBuilt.skin !== id; i++) await wait(50); const line = [];
      for (const [name, yaw] of [['back', Math.PI / 2], ['left', 0], ['right', Math.PI], ['face', -Math.PI / 2]]) {
        const hold = () => { if (Math.hypot(keloGroup.position.x - x, keloGroup.position.z - z) < 0.02) { keloGroup.rotation.y = yaw; return; } line.moved = (line.moved || 0) + 1; Object.assign(state.botPos, { x, z }); state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; keloGroup.rotation.y = yaw; keloSimSnap(); }; const T = performance.now(); while (performance.now() - T < 2600) { hold(); await wait(16); } hold(); keloGroup.updateMatrixWorld(true);
        let far = 0, who = ''; const p = new V(); keloGroup.traverseVisible(o => { if (!o.isMesh || !(o.material && (o.material.depthWrite !== false))) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const d = wall - p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).x; if (d > far) { far = d; who = ''; for (let q = o; q && q !== keloGroup; q = q.parent) for (const n in keloSkinRig.parts || {}) if (keloSkinRig.parts[n] === q && !who) who = n; who = who || o.name; } } });
        line.push(`${name} fold ${keloSkinRig.tight.toFixed(2)}${far > 0.005 ? `, ${(far / 1.6 * 100).toFixed(1)} cm in (${who})` : ', clear'}`);
        if (name === 'back' || name === 'left') { const c = new V(x, keloGroup.position.y + 1.3, z), cam = new THREE.PerspectiveCamera(34, 1, 0.05, 300); cam.layers.mask = camera.layers.mask; cam.position.set(c.x + 3.6, c.y + 0.9, c.z + 4.6); cam.lookAt(c); cam.updateMatrixWorld(true); window.__nodraw = false; applySkyForHour(12, 200); renderer.setRenderTarget(null); renderer.render(scene, cam); g.drawImage(renderer.domElement, col * S, name === 'back' ? 0 : S, S, S); window.__nodraw = true; }
      } log.push(id + ': ' + line.join('; ') + ` (put back ${line.moved || 0} times)`);
    } return { url: cv.toDataURL('image/jpeg', 0.86), log };
  }, [(process.argv[4] || 'nebula_violet,aegis,ember,solar_flare,spark,obsidian_star,nebula,clockwork').split(','), S]);
  fs.writeFileSync(process.argv[3], Buffer.from(out.url.split(',')[1], 'base64')); console.log(out.log.join('\n')); console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
