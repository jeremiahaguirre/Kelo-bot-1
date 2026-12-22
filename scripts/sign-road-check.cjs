// Two things Jeremiah saw (2026-12-22), measured in the built game:
//  signs: every flat sign with words in and round the two Workshop buildings: is something drawn in front of its words (sunk), or is there no wall, beam or board close behind it (floating)?
//  roads: over every drawn road surface, the places where ground is drawn above the road (dirt showing through)
//   npm run build:site && NODE_PATH=$(npm root -g) node scripts/sign-road-check.cjs _site [balanced|fast|high]
const { serve, boot } = require('./perf-lib.cjs');
(async () => { const srv = await serve(process.argv[2]), { browser, page, errors } = await boot(srv, { level: process.argv[3] || 'balanced', width: 320, height: 180, seed: 7, settle: 3000, nodraw: true });
  const r = await page.evaluate(async () => { try { decideNextAction = async () => {}; } catch (e) {} for (const f of ['buildWorkshop3D', 'buildWorkshopNorth3D']) try { if (typeof window[f] === 'function') window[f](); } catch (e) {} await new Promise(q => setTimeout(q, 5000));
    scene.updateMatrixWorld(true); const V = (x, y, z) => new THREE.Vector3(x, y, z), ray = new THREE.Raycaster(); ray.camera = camera; const r2 = v => +v.toFixed(2), out = {};
    const solids = [], signs = []; const S0 = WORKSHOP_SITE;
    scene.traverse(m => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return; const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!mt) return; const bb = new THREE.Box3().setFromObject(m); if (bb.isEmpty()) return; const c = bb.getCenter(V(0, 0, 0)), z = bb.getSize(V(0, 0, 0));
      const near = c.x > S0.x - 40 && c.x < S0.x + 45 && c.z > S0.z - 45 && c.z < S0.z + 30; if (!near) return; m.geometry.computeBoundingBox(); const g = m.geometry.boundingBox.getSize(V(0, 0, 0)), thin = Math.min(g.x, g.y, g.z) < 0.09, words = mt.map && (mt.map.isCanvasTexture || mt.map.image && mt.map.image.getContext);
      let k = keloGroup, mine = false; for (let p = m; p; p = p.parent) if (p === k) mine = true; if (mine) return;
      const mm = Array.isArray(m.material) ? m.material : [m.material], face = mm.find(q => q && q.map && (q.map.isCanvasTexture || q.map.image && q.map.image.getContext));
      if (thin && face && Math.max(z.x, z.z) < 8 && g.y > 0.08 && z.y > 0.08 && m.geometry.attributes.position.count <= 24) signs.push(m); else if (!m.isInstancedMesh && !(mt.transparent && mt.opacity < 0.9) || m.isInstancedMesh) solids.push(m); });
    const boxes = solids.map(m => ({ m, b: new THREE.Box3().setFromObject(m) })), res = { sunk: [], floating: [] };
    for (const s of signs) { const g = s.geometry.boundingBox, sz = g.getSize(V(0, 0, 0)), ax = sz.z <= sz.x && sz.z <= sz.y ? 'z' : sz.x <= sz.y ? 'x' : 'y'; if (ax !== 'z') continue; const n = V(0, 0, 1).transformDirection(s.matrixWorld), bb = new THREE.Box3().setFromObject(s).expandByScalar(0.6), L = boxes.filter(q => q.b.intersectsBox(bb)).map(q => q.m);
      let front = 0, held = 0, N = 0, gap = 9; for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) for (const v of [0.2, 0.5, 0.8]) { N++; const p = V(g.min.x + sz.x * u, g.min.y + sz.y * v, g.max.z).applyMatrix4(s.matrixWorld);
        ray.set(p.clone().addScaledVector(n, 0.12), n.clone().negate()); ray.far = 0.118; if (ray.intersectObjects(L, false).length) front++;
        ray.set(p.clone().addScaledVector(n, 0.002), n.clone().negate()); ray.far = 0.5; const h = ray.intersectObjects(L, false)[0]; if (h) { held++; gap = Math.min(gap, h.distance); } }
      const edge = () => { const b = new THREE.Box3().setFromObject(s).expandByScalar(0.03); return boxes.some(q => q.b.intersectsBox(b)); };
      const c = V(0, 0, 0).applyMatrix4(s.matrixWorld), w = s.userData.text || s.name || (s.parent && s.parent.name) || '', at = [r2(c.x), r2(c.y), r2(c.z), r2(sz.x), w.slice(0, 40)];
      if (front / N > 0.1) res.sunk.push([...at, front + '/' + N]); if ((!held || gap > 0.08) && !edge()) res.floating.push([...at, held ? r2(gap) : 'nothing behind']); }
    out.signs = { looked: signs.length, sunk: res.sunk.length, floating: res.floating.length, sunkList: res.sunk.slice(0, 40), floatingList: res.floating.slice(0, 40) };
    const R = []; scene.traverse(o => { if (o.name === 'roadSurfaces') o.traverse(c => c.isMesh && R.push(c)); }); const T = []; terrainSwapGroup.traverse(c => c.isMesh && T.push(c)); ['outerLands', 'farLands', 'northPatch', 'farmGround'].forEach(n => scene.traverse(o => { if (o.name === n) o.traverse(c => c.isMesh && T.push(c)); }));
    const shown = L => L.filter(m => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; }), RR = shown(R), TT = shown(T), bad = []; let n = 0; const dn = V(0, -1, 0);
    for (let x = -64; x < 90; x += 0.5) for (let z = -48; z < 48; z += 0.5) { if (typeof keloRoadAt === 'function' && !keloRoadAt(x, z, 0)) continue; ray.far = 60; ray.set(V(x, 40, z), dn); const a = ray.intersectObjects(RR, false)[0]; if (!a) continue; n++; const b = ray.intersectObjects(TT, false)[0]; if (b && b.point.y > a.point.y + 0.002) bad.push([x, z, r2((b.point.y - a.point.y) / 1.6 * 100)]); }
    const cl = []; bad.forEach(q => { const c = cl.find(k => Math.hypot(k[0] - q[0], k[1] - q[1]) < 4); if (c) { c[2]++; c[3] = Math.max(c[3], q[2]); } else cl.push([q[0], q[1], 1, q[2]]); });
    out.roads = { roadMeshes: RR.length, groundMeshes: TT.length, points: n, dirtAbove: bad.length, places: cl.length, worst: cl.sort((a, b) => b[2] - a[2]).slice(0, 25) }; return out; });
  console.log(JSON.stringify(r).replace(/\],\[/g, '],\n[')); console.log('errors', errors.length); await browser.close(); process.exit(0); })().catch(e => { console.log('ERR', String(e).slice(0, 600)); process.exit(1); });
