// Usage: npm run build:site; ROOT=_site PORT=8977 node scripts/soak/float-scan.cjs  (two scans 5 s apart; moving things drop out)
// Floating-object scan, whole objects: meshes that touch (bounds within 3 cm) are one object; an object
// floats when none of its meshes reaches the drawn ground under it (bottom > highest ground under its
// footprint + 5 cm). The ground meshes themselves are the ground (not objects).
const { boot } = require('./boot.cjs');
const ROOT = process.env.ROOT || require('path').join(__dirname, '../../_site');
(async () => {
  const b = await boot({ root: ROOT, port: +(process.env.PORT || 8977) });
  await b.page.waitForTimeout(4000);
  const scan = () => b.page.evaluate(() => {
    scene.updateMatrixWorld(true);
    const groundSet = new Set();
    const addG = o => o && o.traverse(c => groundSet.add(c));
    addG(terrainSwapGroup); ['outerLands', 'farLands', 'northPatch', 'farmGround'].forEach(n => scene.traverse(o => { if (o.name === n) addG(o); }));
    if (typeof siteValleyTiles !== 'undefined') siteValleyTiles.forEach(t => (t.levels || []).forEach(addG));
    if (typeof northPatchMesh !== 'undefined') addG(northPatchMesh); if (typeof farLandsMesh !== 'undefined') addG(farLandsMesh);
    const air = /sky|cloud|water|lake|sea|surf|snow|rain|bird|gull|plane|heli|drone|fog|star|sun|moon|smoke|steam|spark|flag|wire|cable|kite|balloon|firework/i;
    const meshes = [];
    const walk = (o, airy) => { if (!o.visible || groundSet.has(o) || o === keloGroup) return; const a = airy || air.test(o.name || '');
      if (o.isMesh && o.geometry && !a) { if (o.isInstancedMesh) { if (o.count <= 40000) for (let k = 0; k < o.count; k++) meshes.push({ m: o, k }); } else meshes.push({ m: o, k: -1 }); } o.children.forEach(c => walk(c, a)); };
    scene.children.forEach(c => walk(c, false));
    const M4 = new THREE.Matrix4();
    const B = meshes.map(({ m, k }) => { if (k < 0) return new THREE.Box3().setFromObject(m); if (!m.geometry.userData.ownBox) m.geometry.userData.ownBox = new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position); m.getMatrixAt(k, M4); if (M4.elements[0] === 0 && M4.elements[5] === 0) return null; return m.geometry.userData.ownBox.clone().applyMatrix4(M4.premultiply(m.matrixWorld)); }).map(b => !b || b.isEmpty() ? null : b);
    const idx = meshes.map((_, i) => i).filter(i => B[i] && Math.max(B[i].max.x - B[i].min.x, B[i].max.z - B[i].min.z) < 600);
    const par = new Int32Array(meshes.length).map((_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    const C = 8, hash = new Map(), e = 0.03;
    idx.forEach(i => { const b = B[i]; for (let gx = Math.floor(b.min.x / C); gx <= Math.floor(b.max.x / C); gx++) for (let gz = Math.floor(b.min.z / C); gz <= Math.floor(b.max.z / C); gz++) { const k = gx + ',' + gz; let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(i); } });
    hash.forEach(l => { if (l.length > 3000) return; for (let a = 0; a < l.length; a++) for (let c = a + 1; c < l.length; c++) { const p = B[l[a]], q = B[l[c]];
      if (p.min.x - e <= q.max.x && q.min.x - e <= p.max.x && p.min.y - e <= q.max.y && q.min.y - e <= p.max.y && p.min.z - e <= q.max.z && q.min.z - e <= p.max.z) { const ra = f(l[a]), rc = f(l[c]); if (ra !== rc) par[ra] = rc; } } });
    const groups = new Map();
    idx.forEach(i => { const b = B[i]; let hi = -Infinity;
      for (let u = 0; u <= 3; u++) for (let v = 0; v <= 3; v++) hi = Math.max(hi, groundDrawnAt(b.min.x + (b.max.x - b.min.x) * u / 3, b.min.z + (b.max.z - b.min.z) * v / 3));
      const k = f(i); let g = groups.get(k); if (!g) groups.set(k, g = { n: 0, gap: Infinity, box: new THREE.Box3(), names: new Set() });
      g.n++; g.gap = Math.min(g.gap, b.min.y - hi); g.box.union(b);
      let p = meshes[i].m, nm = ''; while (p && p !== scene && !nm) { nm = p.name; p = p.parent; } const mt = meshes[i].m.material; g.names.add((nm || '?') + (meshes[i].k >= 0 ? '#inst' : '') + ':' + ((mt && mt.name) || (mt && mt.color && mt.color.getHexString()) || '')); });
    const out = [...groups.values()].filter(g => g.gap > 0.05).map(g => ({ gap: +g.gap.toFixed(3), n: g.n, x: +((g.box.min.x + g.box.max.x) / 2).toFixed(1), z: +((g.box.min.z + g.box.max.z) / 2).toFixed(1), y: +g.box.min.y.toFixed(2), size: +Math.max(g.box.max.x - g.box.min.x, g.box.max.z - g.box.min.z).toFixed(2), names: [...g.names].slice(0, 3).join('|') }));
    out.sort((a, b) => b.gap - a.gap);
    return { meshes: idx.length, objects: groups.size, n: out.length, list: out.slice(0, 200) };
  });
  const r1 = await scan(); await b.page.waitForTimeout(5000); const r2 = await scan();
  const same = (a, c) => Math.abs(a.x - c.x) < 0.05 && Math.abs(a.z - c.z) < 0.05 && Math.abs(a.y - c.y) < 0.05;
  const r = { meshes: r2.meshes, objects: r2.objects, n: 0, moved: 0, list: [] };
  r2.list.forEach(o => { if (r1.list.some(q => same(o, q))) r.list.push(o); else r.moved++; }); r.n = r.list.length;
  console.log(JSON.stringify(r)); console.log('errors', b.errors.length);
  await b.close();
})();
