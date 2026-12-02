const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8921, gfx: process.env.GFX || 'fast' }); const { page } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(6000);
  await page.evaluate(() => { const S = laSheet; const p = [S(330, 1030).x - 6, 9, S(0, 1030).z + 30], t = [S(425, 0).x, 3, S(0, 1000).z];
    state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + p[0], p[1], LA_ORIGIN.z + p[2]); controls.target.set(LA_ORIGIN.x + t[0], t[1], LA_ORIGIN.z + t[2]); controls.update(); });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => new Promise(res => {
    const f0 = renderer.info.render.frame; renderer.info.autoReset = false; renderer.info.reset();
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      const out = { calls: renderer.info.render.calls, frames: renderer.info.render.frame - f0, tris: renderer.info.render.triangles };
      renderer.info.autoReset = true;
      // visible LA meshes by top-level group, and in the frustum
      const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const by = {}; let shadowCasters = 0, total = 0, inView = 0;
      laWorld.group.children.forEach(ch => {
        let n = 0, v = 0;
        ch.traverseVisible(o => { if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return; n++; if (o.castShadow) shadowCasters++; if (o.isMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (fr.intersectsObject(o)) v++; } });
        total += n; inView += v; by[ch.name || ch.type] = (by[ch.name || ch.type] || [0, 0]); by[ch.name || ch.type][0] += n; by[ch.name || ch.type][1] += v;
      });
      let homeVis = 0; scene.traverseVisible(o => { if (o.isMesh && !o.layers.isEnabled(5)) homeVis++; });
      out.laMeshes = total; out.inView = inView; out.shadowCasters = shadowCasters; out.homeMeshesVisibleNotLA = homeVis;
      out.camLayers = camera.layers.mask; out.shadowsOn = renderer.shadowMap.enabled;
      out.top = Object.entries(by).sort((a, b) => b[1][0] - a[1][0]).slice(0, 25);
      res(out);
    })));
  }));
  console.log(JSON.stringify(r));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
