// The Workshop's machines (floors, north building, hall) as they stand in the game (their real size, their look), each alone on a plate, from any side.
//   NODE_PATH=$(npm root -g) CAMS=name:yaw:elev:fov-share[:x:y:z],... SIZE=640x480 DOOR=1 node scripts/look-views.cjs <siteDir> <outDir> <key> [key ...]
// yaw 0 looks at its front, x y z (metres from its spot) the point looked at, share the part of the machine that fills the picture; DOOR=1 opens it; NIGHT=1.
// MILL=0.5 FORM=propeller|bar: the gantry mill's casting on its table, that far milled.
const path = require('path'), fs = require('fs'); const { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, ...KEYS] = process.argv.slice(2), E = process.env, [W, H] = (E.SIZE || '640x480').split('x').map(Number);
const CAMS = (E.CAMS || 'front:28:16:1,left:-40:14:1').split(',').map(s => { const [n, ...v] = s.split(':'); return { n, v: v.map(Number) }; });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(SITE)); const { browser, page, errors } = await boot(srv, { level: E.LEVEL || 'high', nodraw: true, settle: 800 });
  await page.evaluate(async () => { renderWorld = () => {}; if (typeof ML_NEXT !== 'undefined') ML_NEXT.forEach(k => { ML_KEYS.add(k); mlFile(k); }); if (typeof ML_FILES !== 'undefined') await Promise.all(Object.values(ML_FILES).map(r => r.promise)); });
  for (const k of KEYS) {
    const r = await page.evaluate(({ k, CAMS, W, H, door, night, mill, form }) => {
      if (mill !== null) workshopState().gmForm = form;
      const def = WORKSHOP_MACHINES[k]; if (def.building === 'north') delete wnModels[k]; else if (def.building === 'hall') delete hallModels[k]; else { buildWorkshop3D(); wsDropModel(k); }
      const m = workshopModel(k), u = m.userData, h = new THREE.Scene(), up = u.inner && u.inner !== m && u.inner.position.y > 0.9 ? u.inner.position.y : 0;   // (a desktop machine stands on its bench: the plate is the bench's top)
      if (mill !== null && u.work) { u.work.visible = true; gmEyeLay(m); gmMillAt(m, mill, 0); wsClearSpray(m); }
      if (door && k === 'glassfurnace') u.door.position.y += GLASS_DOOR_LIFT; if (door && k === 'annealer') u.lid.rotation.x = -.4; if (door && k === 'partswasher') u.door.rotation.y = -1.9;
      if (door && u.doorTurn) amDoorSet(u, u.doorGrip.up ? AM_LID_OPEN : AM_DOOR_OPEN);
      m.removeFromParent(); m.position.x -= def.at.x; m.position.z -= def.at.z; const g = new THREE.Group(); g.add(m); g.rotation.y = -(def.at.ry || 0); g.position.y = -m.position.y - up; h.add(g);
      h.background = new THREE.Color(night ? 0x0b1020 : 0xb8c6d2); h.environment = scene.environment; h.environmentIntensity = night ? .12 : 1;
      m.traverse(o => { if (o.isLight) o.visible = false; if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8f8f89, roughness: .95 })); p.receiveShadow = true;
      const l = new THREE.DirectionalLight(0xffffff, night ? .5 : 2.2); l.position.set(4, 9, 7); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); l.shadow.bias = -.0006; l.shadow.normalBias = .01;
      h.add(p, new THREE.HemisphereLight(0xffffff, 0x8a8a80, night ? .15 : 1), l);
      window.__nodraw = false; renderer.shadowMap.enabled = true; renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setRenderTarget(null);
      const S = def.size, R = Math.hypot(S.w, S.h, S.d) / 2, out = {};
      let tris = 0, draws = 0; m.traverse(o => { if (o.isMesh && o.geometry.attributes.position.count) { draws++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
      CAMS.forEach(({ n, v }) => { const [yaw, el, share, x, y, z] = v, c = new THREE.PerspectiveCamera(30, W / H, .02, 200), a = yaw * Math.PI / 180, e = el * Math.PI / 180, t = new THREE.Vector3((x || 0) * 1.6, y === undefined ? S.h / 2 : y * 1.6, (z || 0) * 1.6);
        c.position.copy(t).addScaledVector(new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), R * 3.9 * share); c.lookAt(t); renderer.render(h, c); renderer.render(h, c);
        const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d').drawImage(renderer.domElement, 0, 0); out[n] = q.toDataURL('image/jpeg', .92); });
      window.__nodraw = true; return { out, tris: Math.round(tris), draws, look: u.look || null };
    }, { k, CAMS, W, H, door: E.DOOR === '1', night: E.NIGHT === '1', mill: E.MILL ? +E.MILL : null, form: E.FORM || 'propeller' });
    Object.entries(r.out).forEach(([n, d]) => fs.writeFileSync(path.join(OUT, k + '-' + n + '.jpg'), Buffer.from(d.split(',')[1], 'base64'))); delete r.out; console.log(k, JSON.stringify(r));
  }
  console.log('errors', errors.length, errors.slice(0, 2).join('|')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
