// (jacket, jacketup, jacketreach, jacketback, tee, teeup, teereach: an LA shop's top in these poses)
// SHOTS=glove,hat ... only these.  node scripts/skin-wear.cjs <siteDir> <out.jpg> [skin ids]: what he puts on, on each skin, and how wide he is in a tight place. One row a skin:
// welding hood down, hood up with the welding torch, a hat and a jacket, the drill, folded up (standing, from behind), folded up on a seat, a welding glove close by
const path = require('path'), fs = require('fs'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), SIZE = Number(process.env.SIZE || 260);
  const { browser, page, errors } = await boot(srv, { level: 'high', nodraw: true, width: SIZE, height: Math.round(SIZE * 1.3), settle: 1000, seed: 7 });
  const out = await page.evaluate(async ([ids, poses, W, SHOTS]) => {
    decideNextAction = async () => {}; await ensureLaLoaded(); window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 300));
    const H = Math.round(W * 1.3), shots = SHOTS || ['hood', 'torch', 'hat', 'drill', 'tight', 'seat', 'glove'], cv = document.createElement('canvas'), log = []; cv.width = W * shots.length; cv.height = H * ids.length; const g = cv.getContext('2d');
    scene.children.forEach(o => { let light = false; o.traverse(x => { if (x.isLight) light = true; }); if (!light) o.visible = false; else if (!o.isLight) o.traverse(x => { if (x.isMesh || x.isPoints || x.isSprite || x.isLine) x.layers.disableAll(); }); });
    applySkyForHour(11, 200); for (let i = 0; i < 100 && !envPhotosReady(SKY_STATE); i++) { if (typeof loadEnvPhotos === 'function') loadEnvPhotos(); await new Promise(r => setTimeout(r, 200)); } SKY_STATE.envKey = ''; updateEnvironment(); scene.background = new THREE.Color(0xb8c4cc); scene.fog = null; const L1 = new THREE.DirectionalLight(0xffffff, 3), L2 = new THREE.HemisphereLight(0xffffff, 0x888888, 2.2); scene.add(L1, L1.target, L2); laUnlocked = () => true;
    const turn = Math.atan2(SKY_STATE.sunDir.x, SKY_STATE.sunDir.z) - 0.45, at = { x: -2.75, y: 5, z: 27.65 };
    weldSetupState().glovesAt = 'hands'; if (!weldRig.built) buildWeldingRig3D(); weldGlovesLoad(); for (let i = 0; i < 200 && !weldGloves.left; i++) await new Promise(r => setTimeout(r, 50)); log.push('gloves loaded: ' + Boolean(weldGloves.left));
    ensureWeldHood(); const hood = weldRig.hood; if (hood.userData.fit) for (let i = 0; i < 200 && !hood.userData.shell; i++) await new Promise(r => setTimeout(r, 50));
    for (const [row, id] of ids.entries()) {
      if (KELO_SKIN_BY_ID[id].model) await loadKeloSkinFile(id); equipKeloSkinLook(id, true); state.skins = { owned: [id], equipped: id, purchases: [] }; keloGroup.visible = true;
      for (const [col, shot] of shots.entries()) {
        const P = poses[shot === 'seat' || /glove$/.test(shot) ? 'sit' : shot === 'drill' || shot === 'jacketreach' || shot === 'teereach' ? 'reach' : shot === 'jacketup' || shot === 'teeup' ? 'up' : 'stand'], R = keloSkinRig; KELO_JOINTS.forEach(([, j], k) => j().rotation.set(...P.j[k])); keloBody.position.set(...P.body); if (typeof keloHipsAt === 'function') keloHipsAt(keloLeftLeg, keloRightLeg, P.hips || 0);
        keloGroup.position.set(at.x, at.y, at.z); keloGroup.rotation.set(0, turn, 0);
        hood.visible = shot === 'hood' || shot === 'torch'; if (hood.userData.fit) { weldRig.hoodDown = shot === 'hood'; weldRig.hoodAngle = shot === 'hood' ? 0 : WELD_HOOD.up; weldHoodTip(hood, weldRig.hoodAngle); } else hood.rotation.x = shot === 'torch' ? -1.75 : 0; keloDrillToolGroup.visible = shot === 'drill'; keloWeldTorchGroup.visible = shot === 'torch';
        const top = /^(jacket|tee)/.exec(shot); laStageCostume = shot === 'hat' ? [{ kind: 'fedora', slot: 'hat', color: 0x5a4632 }, { kind: 'jacket', slot: 'top', color: 0x44546a }] : top ? [{ kind: top[1], slot: 'top', color: top[1] === 'tee' ? 0xb8433a : 0x44546a }] : null; if (laStageCostume) laDressKelo(); else laUndress();
        skinRoom.at = performance.now() + 1e6; skinRoom.in = shot === 'tight' || shot === 'seat'; R.tight = R.hat = undefined; for (let i = 0; i < 3; i++) keloSkinBuilt.update(1 / 60); keloGroup.updateMatrixWorld(true); if (shot === 'torch' || /glove$/.test(shot)) { weldGlovesSettle('hands'); keloSkinBuilt.update(1 / 60); weldGlovesFrame(1 / 60); } else { weldGlovesSettle('cart'); weldGlovesFrame(1 / 60); }
        keloGroup.traverse(o => o.layers.enable(0)); for (const k of ['left', 'right']) if (weldGloves[k]) { weldGloves[k].group.traverse(o => o.layers.enable(0)); for (let g = weldGloves[k].group.parent; g; g = g.parent) g.visible = true; }
        if (shot === 'tight' || shot === 'seat') { const b = new THREE.Box3(), v = new THREE.Vector3(), M = keloGroup.matrixWorld.clone().invert(); keloGroup.traverseVisible(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(M)); }); log.push(`${id} ${shot}: ${((b.max.x - b.min.x) / 1.6).toFixed(2)} m wide, ${(-b.min.z / 1.6).toFixed(2)} m behind his middle, ${(b.max.y / 1.6).toFixed(2)} m high`); }
        const head = top || shot === 'hood' || shot === 'torch' || shot === 'hat', yaw = shot === 'tight' ? 2.7 : shot === 'seat' || shot === 'jacketback' ? 2.3 : 0.7, d = head ? 4.4 : 7.6, c = new THREE.Vector3(at.x, at.y + (head ? 1.95 : 1.3), at.z);
        if (/glove$/.test(shot)) { keloRightHand.getWorldPosition(c); }
        const near = /glove$/.test(shot), D = near ? 2 : d; camera.fov = 26; camera.aspect = W / H; camera.near = 0.05; camera.updateProjectionMatrix(); camera.position.set(c.x + Math.sin(yaw + turn + (near ? 0.7 : 0)) * D, c.y + 0.5, c.z + Math.cos(yaw + turn + (near ? 0.7 : 0)) * D); camera.lookAt(c); camera.updateMatrixWorld(true); L1.position.copy(camera.position).add(new THREE.Vector3(1, 4, 1)); L1.target.position.copy(c); L1.target.updateMatrixWorld(); if (shot === 'hat') log.push(`${id} hat: ${R.hatOn} ${R.headTop}`);
        window.__nodraw = false; renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.render(scene, camera); g.drawImage(renderer.domElement, col * W, row * H, W, H); window.__nodraw = true;
      }
      g.fillStyle = '#111'; g.font = '13px sans-serif'; g.fillText(id, 4, row * H + 14);
    }
    return { url: cv.toDataURL('image/jpeg', 0.86), log };
  }, [(process.argv[4] || 'classic,cobalt_racer,solar_flare').split(','), JSON.parse(fs.readFileSync(path.join(__dirname, 'skin-poses.json'), 'utf8')), SIZE, process.env.SHOTS ? process.env.SHOTS.split(',') : null]);
  fs.writeFileSync(process.argv[3], Buffer.from(out.url.split(',')[1], 'base64')); console.log(out.log.join('\n')); console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
