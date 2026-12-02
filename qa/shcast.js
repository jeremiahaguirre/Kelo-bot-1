const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8933, gfx: 'fast' }); const { page } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(6000);
  await page.evaluate(() => { const S = laSheet; const p = [S(330, 1030).x - 6, 9, S(0, 1030).z + 30], t = [S(425, 0).x, 3, S(0, 1000).z];
    state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + p[0], p[1], LA_ORIGIN.z + p[2]); controls.target.set(LA_ORIGIN.x + t[0], t[1], LA_ORIGIN.z + t[2]); controls.update(); });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => {
    const lights = []; scene.traverse(o => { if (o.isLight && o.castShadow && o.shadow) lights.push(o); });
    return lights.map(L => {
      const sc = L.shadow.camera; sc.updateMatrixWorld();
      const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse));
      const by = {}; let n = 0;
      scene.traverseVisible(o => { if (!(o.isMesh) || !o.castShadow) return; if (!o.layers.test(sc.layers)) return; if (o.frustumCulled !== false && !fr.intersectsObject(o)) return;
        let p = o, top = '?'; while (p && p.parent && p.parent !== scene) { if (p.parent === laWorld.group) { top = 'LA:' + (p.name || p.type); break; } p = p.parent; } if (top === '?') top = 'scene:' + (p.name || p.type);
        by[top] = (by[top] || 0) + 1; n++; });
      return { type: L.type, mapSize: L.shadow.mapSize.x, cam: [sc.left, sc.right, sc.top, sc.bottom, sc.far].map(v => Math.round(v)), casters: n, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14) };
    });
  });
  console.log(JSON.stringify(r, null, 1));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
