const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8932, gfx: process.env.GFX || 'fast' }); const { page } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(6000);
  await page.evaluate(() => { const S = laSheet; const p = [S(330, 1030).x - 6, 9, S(0, 1030).z + 30], t = [S(425, 0).x, 3, S(0, 1000).z];
    state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + p[0], p[1], LA_ORIGIN.z + p[2]); controls.target.set(LA_ORIGIN.x + t[0], t[1], LA_ORIGIN.z + t[2]); controls.update(); });
  await page.waitForTimeout(3000);
  const m = () => page.evaluate(() => new Promise(res => { renderer.info.autoReset = false; renderer.info.reset(); let n = 0; const go = () => { if (++n < 4) return requestAnimationFrame(go); const r = Math.round(renderer.info.render.calls / 3); renderer.info.autoReset = true; res(r); }; requestAnimationFrame(go); }));
  const out = {};
  out.base = await m();
  await page.evaluate(() => { window.__sh = renderer.shadowMap.enabled; scene.traverse(o => { if (o.isLight && o.castShadow) { o.userData.__cs = true; o.castShadow = false; } }); });
  await page.waitForTimeout(500); out.noShadows = await m();
  await page.evaluate(() => scene.traverse(o => { if (o.userData.__cs) o.castShadow = true; }));
  await page.evaluate(() => { laWorld.interiors.forEach(g => { g.userData.__v = g.visible; g.visible = false; }); window.__intTickOff = true; });
  // the interiors tick would turn them back on: count straight away
  out.noInteriors = await m();
  // far groups (centre more than D from the camera) hidden
  for (const D of [250, 180, 120]) {
    const hid = await page.evaluate(D => { const c = camera.position, box = new THREE.Box3(), cen = new THREE.Vector3(); let n = 0;
      laWorld.group.children.forEach(ch => { if (ch.userData.__fv === undefined) ch.userData.__fv = ch.visible; ch.visible = ch.userData.__fv; box.setFromObject(ch); if (box.isEmpty()) return; box.getCenter(cen); const r = box.getSize(new THREE.Vector3()).length() / 2; if (r > 150) return; if (Math.hypot(cen.x - c.x, cen.z - c.z) - r > D) { ch.visible = false; n++; } }); return n; }, D);
    out['far' + D] = { hidden: hid, calls: await m() };
  }
  console.log(JSON.stringify(out));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
