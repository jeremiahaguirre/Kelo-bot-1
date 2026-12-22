// What every drawn surface is made of, per area, in the running game (built site).
//   node scripts/material-audit.cjs <siteDir> <out.json> [high|balanced|fast]
// Counts meshes: classed (a finish, a named material, a photo or its own texture), flat (one plain colour, no
// relief), wrong scale (a tiling surface whose pattern is far from its real size), and soft things that are stiff.
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE_DIR));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true });
  await page.evaluate(() => { window.KELO_PICTURE_BATCH_OFF = window.KELO_SHADOW_BATCH_OFF = true; });
  await page.evaluate(async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter(); });
  await page.waitForTimeout(9000);
  const out = await page.evaluate(() => {
    scene.updateMatrixWorld(true);
    const box = (a, y0 = -99, y1 = 999) => ({ ...a, y0, y1 }), at = (x, z, w, d) => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    const H = SITE.layout.house, W = WORKSHOP_SITE, N = NORTH_BUILDING, f = N.floors, py = typeof WORKSHOP_PAD_Y === 'number' ? WORKSHOP_PAD_Y : 0;
    const ws = at(W.x, W.z, W.w, W.d), nb = at(N.x, N.z, N.w, N.d), L = LA_ORIGIN;
    const areas = [
      ['house', box(at(H.x, H.z, 16, 14))],
      ['workshop 1', box(ws, -9, py + WS_F2 - 0.3)], ['workshop 2', box(ws, py + WS_F2 - 0.3, py + WS_F3 - 0.3)], ['workshop 3', box(ws, py + WS_F3 - 0.3)],
      ...f.map((y, i) => ['north ' + (i + 1), box(nb, i ? py + y - 0.3 : -9, i < 3 ? py + f[i + 1] - 0.3 : 999)]),
      ['town', box(SITE.town)], ['campus', box(SITE.campus)], ['north yard', box(SITE.northYard)], ['plants', box(SITE.plants)], ['quarry', box(SITE.quarry)],
      ['farm east', box(SITE.farmSites[0])], ['farm west', box(SITE.farmSites[1])], ['forest', box(SITE.forests[0])],
      ['LA', box(at(L.x, L.z, 2400, 2400))]
    ];
    const SOFT = /cloth|curtain|towel|blanket|quilt|bedding|pillow|cushion|mattress|rug\b|rag\b|apron|glove|jacket|shirt|flag|tarp|canvas|rope|hose|cable|cord\b|belt|sack|bag\b|net\b|awning|sail|paper|cardboard|tyre|tire|seat/i;
    const kind = m => {
      if (!m) return 'none';
      if (m.isShaderMaterial || m.isMeshBasicMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.isSpriteMaterial) return 'unlit';
      if (m.userData.lookCC0) return 'photo'; if (m.userData.finish) return 'finish'; if (m.userData.material) return 'material';
      if (m.map) return 'textured'; if (m.normalMap || m.bumpMap) return 'relief';
      if (m.transparent && m.opacity < 0.95) return 'clear';
      return 'flat';
    };
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), c = new THREE.Vector3();
    // metres one repeat of the pattern covers, from the mesh's own area on the map and in the world
    const tileM = (o, m) => {
      const g = o.geometry, p = g.attributes.position, uv = g.attributes.uv, t = m.map; if (!p || !uv || !t) return null;
      const n = g.index ? g.index.count : p.count, step = Math.max(3, Math.floor(n / 180) * 3); let A = 0, U = 0;
      for (let i = 0; i + 2 < n; i += step) {
        const q = [0, 1, 2].map(k => g.index ? g.index.getX(i + k) : i + k);
        va.fromBufferAttribute(p, q[0]).applyMatrix4(o.matrixWorld); vb.fromBufferAttribute(p, q[1]).applyMatrix4(o.matrixWorld).sub(va); vc.fromBufferAttribute(p, q[2]).applyMatrix4(o.matrixWorld).sub(va);
        A += vb.cross(vc).length();
        U += Math.abs((uv.getX(q[1]) - uv.getX(q[0])) * (uv.getY(q[2]) - uv.getY(q[0])) - (uv.getX(q[2]) - uv.getX(q[0])) * (uv.getY(q[1]) - uv.getY(q[0])));
      }
      return U > 1e-9 ? Math.sqrt(A / (U * t.repeat.x * t.repeat.y)) / 1.6 : Infinity;
    };
    const res = {}, colours = {}, scale = {}, softs = {};
    for (const [n] of areas) res[n] = { meshes: 0, mats: new Set() };
    res.vehicles = { meshes: 0, mats: new Set() };
    const veh = new Set(); if (typeof vehicleModels !== 'undefined') try { Object.values(vehicleModels).forEach(v => v && v.isObject3D && veh.add(v)); } catch (e) {}
    scene.traverse(o => {
      if (!o.isMesh || !o.geometry || o.name === 'pictureBatch') return;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
      let names = o.name, vehicle = false;
      for (let q = o; q; q = q.parent) { if (veh.has(q) || (q.userData && (q.userData.vehicleKey || q.userData.vehicle))) vehicle = true; if (q.name) names += '/' + q.name; }
      const hit = vehicle ? ['vehicles'] : (areas.find(([, b]) => c.x >= b.minX && c.x <= b.maxX && c.z >= b.minZ && c.z <= b.maxZ && c.y >= b.y0 && c.y < b.y1) || ['elsewhere']);
      const r = res[hit[0]] = res[hit[0]] || { meshes: 0, mats: new Set() };
      for (const m of [].concat(o.material)) {
        const k = kind(m); r.meshes++; r[k] = (r[k] || 0) + 1; if (m) r.mats.add(m.uuid);
        if (k === 'flat') { const h = m.color.getHexString() + ' r' + m.roughness.toFixed(2) + ' m' + m.metalness.toFixed(2); const q = colours[hit[0]] = colours[hit[0]] || {}; q[h] = (q[h] || 0) + 1; }
        if (m && m.map && (m.userData.finish || m.userData.material)) { const s = tileM(o, m); if (s) (scale[(m.userData.finish || m.userData.material)] = scale[(m.userData.finish || m.userData.material)] || []).push(+(+s).toFixed(3)); }
      }
      if (SOFT.test(names)) { r.soft = (r.soft || 0) + 1; const s = names.match(SOFT)[0].toLowerCase(); softs[s] = (softs[s] || 0) + 1; }
    });
    for (const k in res) res[k].mats = res[k].mats.size;
    for (const k in colours) colours[k] = Object.entries(colours[k]).sort((a, b) => b[1] - a[1]).slice(0, 12);
    for (const k in scale) { const v = scale[k].sort((a, b) => a - b); scale[k] = { n: v.length, p10: v[v.length * 0.1 | 0], p50: v[v.length >> 1], p90: v[v.length * 0.9 | 0] }; }
    // his things: every name in the shop, the use table and what he owns
    const names = new Set([...GIFT_CATALOG.map(g => g.name || g), ...(state.toolInventory || []), ...(state.toys || []).map(t => t.name), ...(state.belongings || []).map(t => t.name),
      ...(typeof ITEM_USES !== 'undefined' ? [] : []),
      'A pair of leather welding gloves', 'Leather work gloves', 'A baseball glove', 'A wool blanket', 'A bath towel', 'A pillow', 'A denim jacket', 'A wool sweater', 'A winter coat', 'A canvas apron', 'A leather apron', 'Climbing rope', 'A garden hose', 'An extension cord', 'A tarp', 'A canvas tent', 'A flag', 'A backpack', 'A sleeping bag', 'A leather belt', 'Winter boots', 'A cotton shirt', 'Jeans', 'Wool socks', 'A scarf', 'A cardboard box', 'A sheet of plywood', 'Cedar boards', 'A book', 'A newspaper', 'A paper map', 'A rag', 'A bag of cement', 'A bag of soil', 'A bicycle tire', 'A rubber mat', 'A leather wallet', 'A kite', 'A hammock', 'A fishing net', 'A sheet of leather', 'A roll of fabric', 'A sheet of steel', 'Aluminium bar stock', 'Copper pipe', 'A brass bell', 'A galvanised bucket', 'A concrete block', 'Bricks', 'A ceramic mug', 'A glass jar', 'A rubber duck', 'A plastic crate']);
    const items = {};
    names.forEach(n => { try { const g = buildItemModel3D(n, { label: false }); const q = {}; g.traverse(o => { if (o.isMesh && o.material) { const k = kind([].concat(o.material)[0]); q[k] = (q[k] || 0) + 1; } }); items[n] = q; } catch (e) { items[n] = { error: String(e) }; } });
    return { res, colours, scale, softs, items };
  });
  out.errors = errors; fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  const cols = ['meshes', 'mats', 'photo', 'finish', 'material', 'textured', 'relief', 'clear', 'unlit', 'flat', 'soft'];
  console.log('area'.padEnd(12) + cols.map(c => c.padStart(9)).join(''));
  for (const k in out.res) console.log(k.padEnd(12) + cols.map(c => String(out.res[k][c] || 0).padStart(9)).join(''));
  console.log(Object.entries(out.scale).map(([k, s]) => `${k} n${s.n} ${s.p10}/${s.p50}/${s.p90}`).join(' | '));
  const it = Object.values(out.items); console.log('items', it.length, 'with a flat part', it.filter(q => q.flat).length, 'only flat', it.filter(q => q.flat && Object.keys(q).length === 1).length, 'only relief', it.filter(q => q.relief && Object.keys(q).length === 1).length);
  console.log('soft words', JSON.stringify(out.softs), 'page errors', errors.length, errors.slice(0, 2).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
