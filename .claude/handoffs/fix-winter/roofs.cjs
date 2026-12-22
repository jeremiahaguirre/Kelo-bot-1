// Every place with a roof over it where it still snows or lies deep (winter): node roofs.cjs <site>
const { serve, boot } = require('../../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(process.argv[2]); const { browser, page, errors } = await boot(srv, { nodraw: true, width: 320, height: 200, level: 'low', settle: 4000 });
  console.log(await page.evaluate(async () => {
    currentSeason = () => 'Winter'; decideNextAction = async () => {};
    const list = [], box = new THREE.Box3(), up = new THREE.Vector3(0, 1, 0), ray = new THREE.Raycaster();
    scene.updateMatrixWorld(true);
    scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !keloIkShown(o) || o.isSkinnedMesh) return; box.setFromObject(o); const s = box.getSize(new THREE.Vector3()); if (s.x > 1.5 && s.z > 1.5 && s.x < 90 && s.z < 90 && box.max.y > 1.8 && Math.abs(box.min.x) < 500) list.push([o, box.clone()]); });
    const hits = {}, name = o => { const n = []; for (; o && o !== scene; o = o.parent) if (o.name) n.push(o.name); return n.slice(-2).join('<') || 'unnamed'; };
    let cells = 0;
    for (let x = -130; x <= 170; x += 1) for (let z = -170; z <= 8; z += 1) {
      const c = list.filter(([, b]) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z); if (!c.length) continue;
      const y = getAnalyticalGroundHeight(x, z); cells++;
      const deep = inDeepSnow({ x, z }), dry = matterUnderRoof(x, y + 1.2, z); if (!deep && dry) continue;
      ray.set(new THREE.Vector3(x, y + 1.6, z), up); ray.far = 30;
      const was = c.map(([o]) => o.material.side); const h = ray.intersectObjects(c.filter(([, b]) => b.max.y > y + 1.8).map(q => q[0]), false)[0]; if (!h) continue;
      hits[x + ',' + z] = { x, z, deep, dry, h: h.distance + 1.6, k: name(h.object) + (h.object.material && h.object.material.name ? '/' + h.object.material.name : '') };
    }
    // patches that hang together
    const out = [];
    for (const k in hits) {
      if (hits[k].seen) continue;
      const P = { n: 0, deep: 0, falls: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, h0: 1e9, h1: 0, names: {} }, q = [hits[k]]; hits[k].seen = true;
      while (q.length) { const c = q.pop(); P.n++; P.deep += c.deep; P.falls += !c.dry; P.x0 = Math.min(P.x0, c.x); P.x1 = Math.max(P.x1, c.x); P.z0 = Math.min(P.z0, c.z); P.z1 = Math.max(P.z1, c.z); P.h0 = Math.min(P.h0, c.h); P.h1 = Math.max(P.h1, c.h); P.names[c.k] = (P.names[c.k] || 0) + 1;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = hits[(c.x + dx) + ',' + (c.z + dz)]; if (m && !m.seen) { m.seen = true; q.push(m); } } }
      out.push(P);
    }
    return 'meshes ' + list.length + ', cells looked at ' + cells + '\n' + out.filter(P => P.n >= 5).sort((a, b) => b.n - a.n).slice(0, 40).map(P => `${P.n} u2 x ${P.x0}..${P.x1} z ${P.z0}..${P.z1} roof ${P.h0.toFixed(1)}..${P.h1.toFixed(1)} up, deep ${P.deep}, falls ${P.falls} ${Object.keys(P.names).slice(0, 3).join(' | ')}`).join('\n');
  }));
  console.log('page errors', errors.length); await browser.close(); srv.close();
})().catch(e => { console.error(String(e).slice(0, 300)); process.exit(1); });
