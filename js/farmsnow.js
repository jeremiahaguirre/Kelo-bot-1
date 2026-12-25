// Kelo-bot-1 — js/farmsnow.js
// Loaded after farmhay.js. In winter snow lies on the farm's roofs as it does on the ground round them: one blanket a building, laid once over the
// roof's own sheets as its file has them (so it fits any of them), about 12 cm deep, thinner at the edges, none where a roof is
// too steep to hold it. Chimneys, vents and flues stand out of it. One drawing each, only in winter, no shadow of its own (the roof throws it).
const FARM_SNOW = { keys: ['farmhouse', 'barn', 'shed', 'packshed', 'hayshed', 'coop', 'milkhouse'], deep: 0.13, edge: 0.06, cell: 0.45, steep: 1.3, sheets: /^roof__(slope\d+_ownroof$|steel_galvanisedroof$|b_shingles|e_ridge|z_ridge_ownroof|cap_)|^fit__d_porchroof_stoneshingle/ };
const farmSnow = { t: 0, mat: null };
// The height of the sheets over a grid (metres, the file's own frame): { x0, z0, dx, dz, nx, nz, h }
function farmSnowHeights(tris, cell = FARM_SNOW.cell) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const t of tris) for (const [x, , z] of t) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      if (!(x1 > x0 && z1 > z0)) return null; x0 += 0.02; x1 -= 0.02; z0 += 0.02; z1 -= 0.02;
      const nx = 2 * Math.ceil((x1 - x0) / cell / 2), nz = 2 * Math.ceil((z1 - z0) / cell / 2), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, h = new Float32Array((nx + 1) * (nz + 1)).fill(-1);   // (even: a line of it runs along the ridge)
      for (const [a, b, c] of tris) {
        const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue;
        const i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0], c[0]) - x0) / dx - 1e-6)), i1 = Math.min(nx, Math.floor((Math.max(a[0], b[0], c[0]) - x0) / dx + 1e-6)), j0 = Math.max(0, Math.ceil((Math.min(a[2], b[2], c[2]) - z0) / dz - 1e-6)), j1 = Math.min(nz, Math.floor((Math.max(a[2], b[2], c[2]) - z0) / dz + 1e-6));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = x0 + i * dx, z = z0 + j * dz, u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, w = 1 - u - v;
          if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const y = u * a[1] + v * b[1] + w * c[1], k = j * (nx + 1) + i; if (y > h[k]) h[k] = y;
        }
      }
      return { x0, z0, dx, dz, nx, nz, h };
    }
// The blanket over them: { pos, idx }
function farmSnowBlanket(G) {
      const { x0, z0, dx, dz, nx, nz, h } = G, S = FARM_SNOW, W = nx + 1, at = (i, j) => j * W + i, on = new Uint8Array(nx * nz), pos = [], idx = [], of = new Map();
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = [h[at(i, j)], h[at(i + 1, j)], h[at(i, j + 1)], h[at(i + 1, j + 1)]]; if (Math.min(...q) < 0) continue; if (Math.max(Math.abs(q[0] - q[1]), Math.abs(q[2] - q[3])) / dx < S.steep && Math.max(Math.abs(q[0] - q[2]), Math.abs(q[1] - q[3])) / dz < S.steep) on[j * nx + i] = 1; }
      const is = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && on[j * nx + i] === 1;
      const top = (i, j) => { const k = at(i, j); let n = of.get(k); if (n === undefined) { const rim = !(is(i, j) && is(i - 1, j) && is(i, j - 1) && is(i - 1, j - 1)), r = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; n = pos.length / 3; pos.push(x0 + i * dx, h[k] + (rim ? S.edge : S.deep * (0.8 + 0.3 * (r - Math.floor(r)))), z0 + j * dz); of.set(k, n); } return n; };
      const skirt = (a, b, c, d) => { const A = top(a, b), B = top(c, d), n = pos.length / 3; for (const [k, i, j] of [[A, a, b], [B, c, d]]) pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], pos[k * 3], h[at(i, j)] - 0.02, pos[k * 3 + 2]); idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        if (!is(i, j)) continue; const a = top(i, j), b = top(i + 1, j), c = top(i, j + 1), d = top(i + 1, j + 1); idx.push(a, c, b, b, c, d);
        if (!is(i, j + 1)) skirt(i, j + 1, i + 1, j + 1); if (!is(i, j - 1)) skirt(i + 1, j, i, j); if (!is(i + 1, j)) skirt(i + 1, j + 1, i + 1, j); if (!is(i - 1, j)) skirt(i, j, i, j + 1);
      }
      return { pos, idx };
    }
function farmSnowMake(key) {
      const sc = farmGlbScene(key), tris = []; if (!sc) return null; sc.updateMatrixWorld(true); const v = new THREE.Vector3();
      sc.traverse(o => { if (!o.isMesh || !FARM_SNOW.sheets.test(o.name)) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, q = k => { v.fromBufferAttribute(P, I ? I.getX(k) : k).applyMatrix4(o.matrixWorld); return [v.x, v.y, v.z]; };
        for (let k = 0; k < n; k += 3) { const a = q(k), b = q(k + 1), c = q(k + 2); if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 1e-7) tris.push([a, b, c]); } });   // (only what faces up)
      const G = tris.length && farmSnowHeights(tris), B = G && farmSnowBlanket(G); if (!B || !B.idx.length) return null;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3)); geo.setIndex(B.idx); geo.computeVertexNormals();
      if (!farmSnow.mat) { farmSnow.mat = new THREE.MeshStandardMaterial({ color: SNOW_COLOR.getHex(), roughness: 0.95, metalness: 0 }); farmSnow.mat.name = 'farmSnow'; Object.assign(farmSnow.mat.userData, { finish: 'snow', keepLook: true, lookWear: true, lookWeather: 'none (snow)' }); }
      const m = new THREE.Mesh(geo, farmSnow.mat); m.name = 'farmSnow:' + key; m.scale.setScalar(FARM_U); m.castShadow = false; m.receiveShadow = true; m.raycast = () => {}; Object.assign(m.userData, { part: true, castLocked: true, noShadow: true, fcamKeep: true, solidPass: 'snow on a roof' }); return m;
    }
function farmSnowFrame(now) {
      if (now - farmSnow.t < 700 && now >= farmSnow.t) return; farmSnow.t = now; if (typeof farmGroup === 'undefined' || !farmGroup || !farmSite()) return;
      const cold = currentSeason() === 'Winter'; let made = false;
      for (const key of FARM_SNOW.keys) {
        const g = farmBuildingMeshes[key], b = farmState().buildings[key]; if (!g || !g.userData.glb) continue; const lies = cold && Boolean(b) && b.stage === 'done';
        if (lies && g.userData.snow === undefined && !made) { made = true; const m = g.userData.snow = farmSnowMake(key); if (m) g.add(m); }   // (one building a turn)
        if (g.userData.snow && g.userData.snow.visible !== lies) g.userData.snow.visible = lies;
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmSnowFrame);
