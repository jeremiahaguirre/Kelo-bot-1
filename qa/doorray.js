const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8942 }); const { page } = G;
  await page.evaluate(() => (typeof ensureLaLoaded === 'function' ? ensureLaLoaded() : null));
  await page.evaluate(() => { laSetUnlocked(true, 'test'); LA_TIME_SCALE = 0.3; laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(4000);
  const r = await page.evaluate(async () => {
    const W = laWorld, s = W.shops.casaLuz, out = { open0: s.doorCtrl.getOpen() };
    const probe = tag => {
      const solids = []; W.group.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; let p = o; while (p) { if (p.userData && p.userData.laShared) return; if (p.name === 'la-traffic') return; p = p.parent; } const m = o.material; if (!m || m.visible === false || m.transparent) return; solids.push(o); });
      const a = laShopToLocal(s, 0, laM(1.2)), b = laShopToLocal(s, 0, -laM(2.4)), res = [];
      for (const h of [0.5, 1.0, 1.5]) for (const off of [-0.3, 0, 0.3]) {
        const v = new THREE.Vector3(a.x + off, LA_CURB + h, a.z), d = new THREE.Vector3(b.x - a.x, 0, b.z - a.z); const len = d.length(); d.normalize();
        const ray = new THREE.Raycaster(v, d, 0, len), hit = ray.intersectObjects(solids, false)[0];
        if (hit) { const chain = []; let p = hit.object; while (p && p !== W.group) { chain.push((p.name || p.type) + (p.userData.laKeep ? '*' : '')); p = p.parent; } res.push({ h, off, dist: +hit.distance.toFixed(2), mat: hit.object.material.color.getHexString(), chain: chain.slice(0, 4).join(' < ') }); }
      }
      out[tag] = res;
    };
    probe('closedOrStart');
    await laGoTo('casaLuz'); await laShopVisit('casaLuz');
    out.openAfter = s.doorCtrl.getOpen();
    probe('afterVisit');
    s.doorCtrl.setOpen(1); probe('forcedOpen');
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
