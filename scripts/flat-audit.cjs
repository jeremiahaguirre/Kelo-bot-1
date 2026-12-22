// Which drawn surfaces in the valley are still one flat colour (no photo, no relief), by area, biggest first.
//   node scripts/flat-audit.cjs <siteDir> [level]
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: process.argv[3] || 'high', nodraw: true, settle: 7000 });
  const r = await page.evaluate(() => {
    scene.updateMatrixWorld(true); const T = SITE.town, V = SITE.valley, N = SITE.northYard, inR = (R, x, z) => x > R.minX && x < R.maxX && z > R.minZ && z < R.maxZ, out = {}, b = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3(), n = {};
    scene.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.visible) return; const m = o.material; if (!m.isMeshStandardMaterial || m.map || m.normalMap || m.bumpMap) return;
      b.setFromObject(o); b.getCenter(c); b.getSize(s); if (!inR(V, c.x, c.z)) return; const area = inR(T, c.x, c.z) ? 'town' : inR(N, c.x, c.z) ? 'northyard' : 'rest', why = m.transparent ? 'clear' : m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0 ? 'glows' : m.vertexColors ? 'vertexcolour' : m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? 'ownshader' : m.flatShading ? 'facets' : m.color.g > m.color.r && m.color.g > m.color.b ? 'green' : m.isMeshPhysicalMaterial ? 'physical' : 'plain';
      let top = o; while (top.parent && top.parent !== scene) top = top.parent; const k = [area, why, top.name || '-', m.name || '-', m.color.getHexString(), 'r' + m.roughness.toFixed(2), 'm' + m.metalness.toFixed(1), o.geometry.type].join(' '); (n[area + ' ' + why] = (n[area + ' ' + why] || 0) + 1);
      const e = out[k] = out[k] || { n: 0, a: 0, at: [c.x, c.y, c.z].map(v => +v.toFixed(1)) }; e.n++; const q = [s.x, s.y, s.z].sort((p, q) => q - p); e.a += q[0] * q[1]; });
    return { n, top: Object.entries(out).filter(([k]) => / (plain|physical|facets|vertexcolour|ownshader) /.test(k)).sort((p, q) => q[1].a - p[1].a).slice(0, 60).map(([k, e]) => `${e.a.toFixed(1)} x${e.n} ${k} @${e.at}`) };
  });
  console.log(JSON.stringify(r.n)); console.log(r.top.join('\n')); console.log('page errors', errors.length); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
