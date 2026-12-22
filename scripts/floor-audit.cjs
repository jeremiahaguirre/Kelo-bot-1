// Every floor and ground surface in the running game, by place and material (what is really drawn, not what the code says).
//   npm run build:site && node scripts/floor-audit.cjs <siteDir> <out.json> [level] [valley|la]
// Up-facing area of at least 1.5 m2 a mesh, below head height of the storey it is on is not judged here: tables and roofs come too,
// so read it by name and height.
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high', WHERE = 'valley'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE_DIR));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 6000, width: 480, height: 300, seed: 7 });
  if (WHERE === 'la') { await page.evaluate(async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter(); }); await page.waitForTimeout(10000); }
  const rows = await page.evaluate(la => {
    const out = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), e = new THREE.Vector3(), I = new THREE.Matrix4(), M = new THREE.Matrix4();
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const inLA = typeof LA_ORIGIN !== 'undefined' && Math.abs(o.matrixWorld.elements[12] - LA_ORIGIN.x) < 2500 && o.layers.isEnabled(typeof LA_LAYER !== 'undefined' ? LA_LAYER : 31);
      if (la !== inLA) return;
      const g = o.geometry, P = g.attributes.position, idx = g.index, mats = Array.isArray(o.material) ? o.material : [o.material], N = idx ? idx.count : P.count;
      if (N > 600000) return;
      const inst = o.isInstancedMesh ? Math.min(o.count, 400) : 1, groups = g.groups.length && mats.length > 1 ? g.groups : [{ start: 0, count: N, materialIndex: 0 }];
      for (const q of groups) {
        let A = 0; const b = new THREE.Box3(); const hs = {};
        for (let k = 0; k < inst; k++) {
          M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, I); M.multiply(I); }
          for (let t = q.start; t + 2 < Math.min(N, q.start + q.count); t += 3) {
            for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(P, idx ? idx.getX(t + j) : t + j).applyMatrix4(M);
            e.subVectors(v[1], v[0]); n.subVectors(v[2], v[0]); n.crossVectors(e, n); const l = n.length(); if (!l || n.y / l < 0.8) continue;
            const a = l / 2 / 2.56; A += a; b.expandByPoint(v[0]); b.expandByPoint(v[1]); b.expandByPoint(v[2]); const h = Math.round((v[0].y) * 2) / 2; hs[h] = (hs[h] || 0) + a;
          }
        }
        if (A < 1.5) continue;
        const m = mats[q.materialIndex || 0]; if (!m) continue;
        const names = []; for (let p = o; p && p !== scene; p = p.parent) if (p.name) names.push(p.name);
        const src = t => t ? (t.image && (t.image.currentSrc || t.image.src || (t.image.width + 'px drawn')) || 'pending').toString().split('/').pop() : null;
        const top = Object.entries(hs).sort((a, c) => c[1] - a[1])[0];
        out.push({ name: names.join('<').slice(0, 80), mat: m.name || '', key: m.userData.surfaceKey || m.userData.finish || '', col: m.color ? '#' + m.color.getHexString() : '', map: src(m.map), nor: src(m.normalMap), bump: src(m.bumpMap), rough: m.roughness, metal: m.metalness, vc: m.vertexColors, own: m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile, rep: m.map ? [m.map.repeat.x, m.map.repeat.y] : null, vis: o.visible, area: +A.toFixed(1), y: +top[0], x: +((b.min.x + b.max.x) / 2).toFixed(1), z: +((b.min.z + b.max.z) / 2).toFixed(1), w: +((b.max.x - b.min.x) / 1.6).toFixed(1), d: +((b.max.z - b.min.z) / 1.6).toFixed(1) });
      }
    });
    return out.sort((a, b) => b.area - a.area);
  }, WHERE === 'la');
  fs.writeFileSync(OUT, JSON.stringify(rows));
  console.log(rows.length, 'surfaces, page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
