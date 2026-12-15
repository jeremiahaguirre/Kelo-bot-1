// Usage: npm run build:site; node scripts/soak/clip-scan.cjs _site '[x0,x1,z0,z1,step]'  (default the island, 0.25 u)
// Low things Kelo's feet would clip: wherever he can stand (pointBlocked false, above water), anything opaque drawn
// 3-40 cm above groundDrawnAt (what keloFloorAt and vehicle wheels use). Clusters per mesh, highest first.
const { boot } = require('./boot.cjs');
(async () => {
  const b = await boot({ root: process.argv[2], port: +(process.env.PORT || 8983) });
  await b.page.waitForTimeout(4000);
  const r = await b.page.evaluate(([X0, X1, Z0, Z1, STEP]) => {
    scene.updateMatrixWorld(true);
    const groundSet = new Set(), addG = o => o && o.traverse(c => groundSet.add(c));
    addG(terrainSwapGroup); ['outerLands', 'farLands', 'northPatch', 'farmGround'].forEach(n => scene.traverse(o => { if (o.name === n) addG(o); }));
    siteValleyTiles.forEach(t => (t.levels || []).forEach(addG)); addG(northPatchMesh); addG(keloGroup);
    if (typeof vehicleMeshes !== 'undefined') Object.values(vehicleMeshes).forEach(addG);
    const air = /sky|cloud|water|lake|sea|surf|snow|rain|bird|gull|fog|star|sun|moon|smoke|steam|spark|grass|road|path|kerb|curb/i;
    const B = 4, buckets = new Map(), mm = [];
    const walk = o => { if (!o.visible || groundSet.has(o) || air.test(o.name || '')) return; const mt = o.material; if (o.isMesh && !o.isInstancedMesh && o.geometry && !(mt && (mt.transparent || mt.opacity < 1 || mt.depthWrite === false))) mm.push(o); o.children.forEach(walk); };
    scene.children.forEach(walk);
    for (const m of mm) { const bb = new THREE.Box3().setFromObject(m); if (bb.max.x - bb.min.x > 300) continue;
      for (let i = Math.floor(bb.min.x / B); i <= Math.floor(bb.max.x / B); i++) for (let j = Math.floor(bb.min.z / B); j <= Math.floor(bb.max.z / B); j++) { const k = i + ',' + j; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(m); } }
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(); ray.camera = camera;
    const tgt = { x: 1e6, z: 1e6 }, hits = [];
    for (let x = X0; x < X1; x += STEP) for (let z = Z0; z < Z1; z += STEP) {
      const list = buckets.get(Math.floor(x / B) + ',' + Math.floor(z / B)); if (!list) continue;
      const g = groundDrawnAt(x, z); if (g < WATER_LEVEL + 0.05) continue;
      ray.set(from.set(x, g + 0.4, z), down); ray.far = 0.37;   // (3 cm floor: hits closer than that are the ground itself)
      const h = ray.intersectObjects(list, false)[0]; if (!h) continue;
      if (pointBlocked(x, z, tgt)) continue;
      hits.push([x, z, h.point.y - g, h.object]);
    }
    const cl = [];
    for (const [x, z, d, o] of hits) { let f = cl.find(q => q.o === o && Math.abs(q.cx - x) < 3 && Math.abs(q.cz - z) < 3); if (!f) { f = { o, cx: x, cz: z, n: 0, d: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; cl.push(f); }
      f.n++; f.d = Math.max(f.d, d); f.x0 = Math.min(f.x0, x); f.x1 = Math.max(f.x1, x); f.z0 = Math.min(f.z0, z); f.z1 = Math.max(f.z1, z); }
    const nm = o => { const p = []; let q = o; while (q && q !== scene && p.length < 4) { if (q.name) p.push(q.name); q = q.parent; } return p.join('<') || ('?' + (o.material && o.material.color ? o.material.color.getHexString() : '')); };
    return { meshes: mm.length, points: hits.length, clusters: cl.sort((a, b) => b.d - a.d).slice(0, 40).map(f => ({ at: [f.x0, f.z0, f.x1, f.z1].map(v => +v.toFixed(1)), n: f.n, h: +f.d.toFixed(3), name: nm(f.o), size: (() => { const bb = new THREE.Box3().setFromObject(f.o); return [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map(v => +v.toFixed(2)); })() })) };
  }, JSON.parse(process.argv[3] || '[-64,90,-48,48,0.25]'));
  console.log(JSON.stringify(r), 'errors', b.errors.length);
  await b.close();
})();
