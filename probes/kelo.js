module.exports = async (page) => {
  await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    window._K = {};
    const measure = () => {
      keloGroup.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(keloGroup.matrixWorld).invert(), b = new THREE.Box3(), v = new THREE.Vector3();
      keloGroup.traverse(o => { if (!o.isMesh || !o.geometry) return; let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return; const pa = o.geometry.attributes.position; if (!pa) return; const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m); b.expandByPoint(v); } });
      const r = x => +x.toFixed(3);
      return { x0: r(b.min.x), x1: r(b.max.x), y0: r(b.min.y), y1: r(b.max.y), z0: r(b.min.z), z1: r(b.max.z), groupMinusPos: r(keloGroup.position.y - indoorTrip.pos.y), path: !!indoorTrip.path, active: indoorTrip.active, mode: keloAnim.mode, clip: keloClip.cur && keloClip.cur.clip && keloClip.cur.clip.name, leg: r(keloLeftLeg.rotation.x), knee: r(keloLeftKnee.rotation.x), w: r(keloClip.w), meshes: (() => { let n = 0; keloGroup.traverse(o => { if (o.isMesh) n++; }); return n; })() };
    };
    LA_ACTIVITIES.push({ key: 'test:kelo', weight: () => 0, run: async W => {
      await laWait(2500); window._K.stand = measure();
      const until = async re => { for (let i = 0; i < 120; i++) { await laWait(250); const c = keloClip.cur && keloClip.cur.clip && keloClip.cur.clip.name; if (re.test(c || '') && keloClip.cur.t > 0.6) return; } };
      indoorTrip.pose = () => keloAction('sit'); await until(/^sit(Idle|Feet)$/); window._K.sit = measure();
      indoorTrip.pose = () => keloAction('coupe'); await until(/^coupe(Ride|Look)$/); window._K.coupe = measure();
      indoorTrip.pose = null; await laWait(12000); window._K.after = measure(); window._K.done = 1;
    } });
    window._laWantActivity = 'test:kelo'; laTripTeleport();
  });
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(3000); const k = await page.evaluate(() => window._K); if (k.done) { console.log(JSON.stringify(k)); return; } }
  console.log('timeout', JSON.stringify(await page.evaluate(() => ({ k: window._K, t: state.moodTitle }))));
};
