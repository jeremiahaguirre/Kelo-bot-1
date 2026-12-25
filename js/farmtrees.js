// The young spruces and birches on the farm's uncleared land (TREE-1; models by tools/blender/nature/farmtrees.py, original work, CC0).
// Loaded after farmland.js, scatter.js and naturemodels.js. js/farmland.js says where each tree is and how it lies (farmWildPose), standing, leaning,
// falling, before the blade or in the heap: here the same model is drawn there. A tree close to the camera has its real boughs, branches and leaves, one far
// off fewer and larger ones; the log with its root plate is one mesh at any distance and is what stays once the limbs are off.
const FARM_TREE_NEAR = { high: 46, balanced: 34, fast: 24 };   // (units from the camera; 4 more before a tree goes back to the light one)
const farmTrees = { pools: null, list: [], in: false, x: 1e9, y: 0, z: 0, n: 0, level: '' };
let farmBirchTex = null;
// A birch's bark from the ground up: earth, a rough dark foot, white with dark lines across, and on into the brown of its twigs
function farmBirchBark() {
      if (farmBirchTex) return farmBirchTex;
      const W = 128, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); let seed = 17; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const G = g.createLinearGradient(0, H, 0, 0); for (const [v, c] of [[0, '#4a3a2b'], [0.06, '#4a3a2b'], [0.075, '#6b6258'], [0.14, '#cfc9bd'], [0.3, '#e4dfd5'], [0.74, '#e0dacf'], [0.84, '#a08c78'], [1, '#4c3529']]) G.addColorStop(v, c);
      g.fillStyle = G; g.fillRect(0, 0, W, H);
      const at = v => H * (1 - v);
      for (let i = 0; i < 70; i++) { const v = 0.1 + r() * 0.66, x = r() * W, w = 6 + r() * 22; g.fillStyle = `rgba(58,48,42,${(0.35 + r() * 0.5).toFixed(2)})`; for (const o of [0, -W]) g.fillRect(x + o, at(v), w, 1 + r() * 1.4); }
      for (let i = 0; i < 9; i++) { const v = 0.12 + r() * 0.5, x = r() * W; g.fillStyle = 'rgba(44,37,33,0.8)'; g.beginPath(); g.ellipse(x, at(v), 5 + r() * 6, 2 + r() * 3, 0, 0, 7); g.fill(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,34,30,${(0.2 + r() * 0.4).toFixed(2)})`; g.fillRect(r() * W, at(0.07 + r() * 0.07), 2 + r() * 5, 3 + r() * 6); }
      farmBirchTex = new THREE.CanvasTexture(cv); farmBirchTex.wrapS = THREE.RepeatWrapping; farmBirchTex.anisotropy = 4;
      return farmBirchTex;
    }
// Its bough and leaf cards use the valley trees' pictures and light (js/scatter.js); the seasons find them by userData.seasonal
function farmTreeMaterials() {
      if (farmTreeMats) return farmTreeMats;
      const card = (color, map, cut, more) => { const m = new THREE.MeshStandardMaterial({ color, map, roughness: 0.78, side: THREE.DoubleSide }); Object.assign(m.userData, more, { scatCard: true }); scatCardEdge(m, cut); m.onBeforeCompile = scatCardShader; return m; };
      const boughs = card(0x3d5a36, scatFirBranchTexture(), 0.4, { seasonal: 'needle' }), leaves = card(0x6f8f38, scatLeafCardTexture(), 0.45, { seasonal: 'leaf', autumn: 0xe0b030 });
      return (farmTreeMats = [boughs, leaves]);
    }
function farmTreePool(name, geo, mat, max) {
      const m = new THREE.InstancedMesh(geo, mat, Math.max(1, max)); m.name = name; m.userData.farm = true; m.userData.spots = farmTrees.list; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false;
      if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(m);   // (its trees come and go with the camera: as a thing of one place, js/chunks.js, it was hidden once they were elsewhere)
      farmGroup.add(m); return m;
    }
// The meshes for these trees. Until the file is in (or if it cannot load) the drawn shapes stand there: trunk, cone and round crown
function farmTreesBuild(trees) {
      const T = farmTrees, P = trees.filter(t => t.pine).length, A = trees.length - P; T.list = trees; T.in = false; T.x = 1e9;
      trees.forEach((t, i) => { t.shape = i % 2; t.shade = 0.86 + ((i * 37) % 29) / 100; t.near = false; });
      const bark = new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.9 }), pine = new THREE.MeshStandardMaterial({ color: 0x2f4d2a, roughness: 0.85, flatShading: true }), aspen = new THREE.MeshStandardMaterial({ color: 0x7c9a3c, roughness: 0.8, flatShading: true });
      aspen.userData.seasonal = 'leaf';
      const trunkG = new THREE.LatheGeometry([[0.03, -0.5], [0.3, -0.42], [0.55, -0.22], [0.27, -0.02], [0.2, 0.12], [0.12, 2.2]].map(q => new THREE.Vector2(q[0], q[1])), 7);
      const pineG = new THREE.ConeGeometry(1.3, 4.2, 7); pineG.translate(0, 3.6, 0);
      const aspenG = new THREE.IcosahedronGeometry(1.4, 0); aspenG.scale(1, 1.5, 1); aspenG.translate(0, 3.4, 0);
      const pools = T.pools = { log1: farmTreePool('farmTrunks', trunkG, bark, P), log0: farmTreePool('farmBirchTrunks', trunkG.clone(), bark, A), far1: farmTreePool('farmPines', pineG, pine, P), far0: farmTreePool('farmAspens', aspenG, aspen, A) };
      if (typeof natureWhenLoaded === 'function' && typeof scatCardShader === 'function') natureWhenLoaded('farmtrees', parts => {
        if (T.pools !== pools) return;   // (built anew meanwhile)
        const M = naturalTreeMaterials(), [boughs, leaves] = farmTreeMaterials(), white = new THREE.MeshStandardMaterial({ color: 0xffffff, map: farmBirchBark(), roughness: 0.8 });
        const geo = (name, sway) => natureShapedPart(parts, name, 'farm', NATURE_UPM, sway), high = f => f * f * 0.35;
        const put = (pool, name, mat, sway) => { const old = pool.geometry; pool.geometry = geo(name, sway); pool.material = mat; if (!old.userData.natureShared) old.dispose(); };
        put(pools.log1, 'spruce_trunk', M.firBark, null); put(pools.log0, 'birch_trunk', white, null); put(pools.far1, 'spruce_far_boughs', boughs, high); put(pools.far0, 'birch_far_leaves', leaves, high);
        // (no sway: the branches have no wind in their bark, so the leaves by them move little)
        ['a', 'b'].forEach((s, i) => { pools['near1' + i] = farmTreePool('farmSpruce_' + s, geo('spruce_' + s + '_boughs', high), boughs, P); pools['near0' + i] = farmTreePool('farmBirch_' + s, geo('birch_' + s + '_leaves', high), leaves, A);
          const w = pools['limbs' + i] = farmTreePool('farmBirchLimbs_' + s, geo('birch_' + s + '_limbs', null), white, A); w.userData.solidPass = 'twigs give way'; });
        pools.limbsfar = farmTreePool('farmBirchLimbs_far', geo('birch_far_limbs', null), white, A); pools.limbsfar.userData.solidPass = 'twigs give way';
        T.in = true; if (typeof seasonApplied !== 'undefined') seasonApplied = null;   // (the new leaves take on the season)
        farmTreesDeal();
      });
      return Object.values(pools);
    }
const farmTreeM = { m: null, s: null, c: null };
// Each tree into the meshes for how far it is from the camera; t.m: where it is now (js/farmland.js farmDrawWild), null: gone; t.limbs: 1 whole .. 0 a log
function farmTreesDeal() {
      const T = farmTrees, P = T.pools; if (!P) return;
      const M = farmTreeM; if (!M.m) { M.m = new THREE.Matrix4(); M.s = new THREE.Vector3(); M.c = new THREE.Color(); }
      const level = typeof graphicsLevel !== 'undefined' && FARM_TREE_NEAR[graphicsLevel] ? graphicsLevel : 'balanced', near = FARM_TREE_NEAR[level], cam = typeof camera !== 'undefined' && camera ? camera.position : null;
      if (cam) { T.x = cam.x; T.y = cam.y; T.z = cam.z; } T.level = level;
      for (const k in P) P[k].count = 0;
      const put = (pool, m, shade) => { const i = pool.count++; pool.setMatrixAt(i, m); pool.setColorAt(i, M.c.setRGB(shade, shade, shade)); };
      for (const t of T.list) {
        if (!t.m) continue;
        const e = t.m.elements, k = t.pine ? 1 : 0; put(P['log' + k], t.m, t.shade);
        if (!(t.limbs > 0)) continue;
        const m = t.limbs < 1 ? M.m.copy(t.m).scale(M.s.setScalar(t.limbs)) : t.m;
        t.near = Boolean(T.in && cam && Math.hypot(e[12] - cam.x, e[13] - cam.y, e[14] - cam.z) < near + (t.near ? 4 : 0));
        if (!t.near) { put(P['far' + k], m, t.shade); if (!k && T.in) put(P.limbsfar, m, 1); continue; }
        put(P['near' + k + t.shape], m, t.shade); if (!k) put(P['limbs' + t.shape], m, 1);
      }
      for (const k in P) { const p = P[k]; p.visible = p.count > 0; if (!p.visible) continue; p.instanceMatrix.needsUpdate = p.instanceColor.needsUpdate = true; farmInstancedBounds(p); }
    }
// As the camera goes along: looked at three times a second, dealt anew once it has moved 3 u
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
      const T = farmTrees; if (!T.in || ++T.n % 20 || typeof camera === 'undefined' || !camera) return;
      const p = camera.position; if (Math.hypot(p.x - T.x, p.y - T.y, p.z - T.z) > 3 || (typeof graphicsLevel !== 'undefined' && graphicsLevel !== T.level)) farmTreesDeal();
    });
