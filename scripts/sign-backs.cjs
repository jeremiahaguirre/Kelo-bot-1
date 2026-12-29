// Every painted word in the whole world (home, or LA with "la") that can be seen from behind: mirrored (drawn on both sides of one plane),
// or not there at all from behind (one side only, and nothing solid behind it within 0.6 u).
//   node scripts/sign-backs.cjs [_site] [home|la]
const { serve, boot } = require('./perf-lib.cjs'), path = require('path');
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || '_site')), la = process.argv[3] === 'la';
  const { browser, page, errors } = await boot(srv, { level: 'balanced', width: 384, height: 216, seed: 7, settle: 2500, nodraw: true, init: () => { const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { (this.canvas.__words || (this.canvas.__words = [])).push(String(t)); return f.call(this, t, ...a); }; } });
  const out = await page.evaluate(async la => {
    decideNextAction = async () => {}; const wait = ms => new Promise(r => setTimeout(r, ms));
    if (typeof signsMountRest === 'function') for (let i = 0; i < 60 && signList.some(s => !s.mounted); i++) signsMountRest();
    if (la) { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let i = 0; i < 200 && !laTripTeleport(); i++) await wait(300); for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); await wait(2000); }
    const V = () => new THREE.Vector3(), root = la ? laWorld.root || laWorld.group || scene : scene; scene.updateMatrixWorld(true);
    const mats = m => Array.isArray(m.material) ? m.material : [m.material], words = q => { for (const k of ['map', 'emissiveMap', 'alphaMap']) { const t = q && q[k], i = t && t.image; if (i && i.__words) return i.__words; } return null; };
    const solids = []; const box = new THREE.Box3(); root.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && m.geometry && m.geometry.attributes.position && !(mats(m)[0].transparent && mats(m)[0].opacity < 0.5)) { box.setFromObject(m); if (!box.isEmpty()) solids.push({ m, b: box.clone() }); } });
    const ray = new THREE.Raycaster(), rows = {}; ray.camera = camera; let n = 0;
    root.traverse(m => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return; mats(m).forEach((q, mi) => { const w = words(q); if (!w) return; n++;
      const g = m.geometry, P = g.attributes.position, I = g.index, at = i => I ? I.getX(i) : i, groups = Array.isArray(m.material) ? g.groups.filter(x => x.materialIndex === mi) : [{ start: 0, count: I ? I.count : P.count }], seen = [];
      const mw = m.matrixWorld.clone(); if (m.isInstancedMesh && m.count) { const im = new THREE.Matrix4(); m.getMatrixAt(0, im); mw.multiply(im); }
      let bad = null, faces = 0, open = 0; const step = 6;   // (two triangles a plane)
      for (const G of groups) for (let i = G.start; i < G.start + Math.min(G.count, step * 200); i += step) { if (i + 2 >= (I ? I.count : P.count)) break; const [a, b, c] = [0, 1, 2].map(k => V().fromBufferAttribute(P, at(i + k)).applyMatrix4(mw)); const nn = b.clone().sub(a).cross(c.clone().sub(a)); if (nn.length() < 1e-6) continue; nn.normalize(); const mid = b.clone().add(c).multiplyScalar(0.5);
        if (Math.abs(nn.y) > 0.8) continue; faces++; box.setFromCenterAndSize(mid, new THREE.Vector3(1.4, 1.4, 1.4)); const L = solids.filter(s => s.b.intersectsBox(box)).map(s => s.m); const old = L.map(o => mats(o).map(x => x.side)); L.forEach(o => mats(o).forEach(x => { x.side = THREE.DoubleSide; }));
        ray.near = 0; ray.far = 0.6; ray.set(mid.clone().addScaledVector(nn, -0.004), nn.clone().negate()); const h = ray.intersectObjects(L, false)[0]; L.forEach((o, k) => mats(o).forEach((x, j) => { x.side = old[k][j]; })); if (!h) { open++; bad = bad || mid; } }
      if (!open) return; const names = []; for (let o = m; o && o !== scene; o = o.parent) if (o.name) names.push(o.name); const k = (q.side === 2 ? 'MIRRORED ' : 'no back ') + w.slice(0, 4).join(' | ').slice(0, 60) + ' [' + names.slice(0, 2).join('<') + ']'; const r = rows[k] || (rows[k] = { k, n: 0, faces, open, at: [bad.x, bad.y, bad.z].map(x => +x.toFixed(1)).join(','), type: g.type }); r.n++; }); });
    return { n, rows: Object.values(rows).sort((a, b) => a.k < b.k ? -1 : 1) };
  }, la);
  console.log(out.n + ' painted words'); out.rows.forEach(r => console.log(`${r.k} x${r.n} open ${r.open}/${r.faces} ${r.type} at ${r.at}`)); console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})();
