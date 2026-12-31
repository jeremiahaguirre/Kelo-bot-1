// Kelo-bot-1 — js/farmsoil.js
// Loaded after farmhitch.js, before farm.js. The soil under the plough (BUG-770): a slice runs up each board that is down, turns over and comes to lie behind it, clods
// roll off it and stay, dust only where it is dry, the tyres' prints till the plough takes them in. Metres in the tool's frame, +x to the tractor, +z to its right.
const FARM_SOIL = { clods: 280, dust: 26, prints: 44, step: 0.34, sheet: null, map: null, bits: null, list: [], n: 0, way: 0, cloud: null, puffs: [], tracks: null, tn: 0, tx: 0, tz: 0, side: 1.02 };
const _fsM = new THREE.Matrix4(), _fsQ = new THREE.Quaternion(), _fsV = new THREE.Vector3(), _fsS = new THREE.Vector3(), _fsE = new THREE.Euler();
const farmSoilRand = i => { const s = Math.sin(i * 91.17 + 7.3) * 43758.5453; return s - Math.floor(s); };
function farmSoilMap() {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) { const r = 1 + farmSoilRand(i) * 5, x = farmSoilRand(i + 1000) * 128, y = farmSoilRand(i + 2000) * 128, l = Math.round(70 + farmSoilRand(i + 3000) * 170); g.fillStyle = `rgba(${l},${l},${l},0.5)`; for (const dx of [0, 128, -128]) { g.beginPath(); g.ellipse(x + dx, y, r, r * 0.7, farmSoilRand(i) * 3, 0, 7); g.fill(); } }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    }
// One slice from its cut to where it lies: its cross-section goes up the board and over about its outer lower edge
// (left: the same for the set that throws the other way, a shape of its own: turned over by its size it was lit from behind, black)
function farmSoilSlice(left) {
      const nu = 15, sec = [[0, 0], [0, 0.11], [0.02, 0.2], [0.12, 0.23], [0.24, 0.21], [0.36, 0.235], [0.43, 0.2], [0.45, 0.1], [0.45, 0]], nv = sec.length, P = [], N = [], T = [], I = [];
      for (let i = 0; i <= nu; i++) {
        const u = i / nu, x = 0.03 - u * 1.75, k = Math.max(0, Math.min(1, (u - 0.06) / 0.6)), a = -2.25 * k * k * (3 - 2 * k), lift = 0.10 * Math.sin(Math.PI * Math.min(1, u * 1.5)), out = 0.10 * k, sink = u > 0.72 ? (u - 0.72) / 0.28 : 0, thin = u < 0.12 ? 0.55 + u * 3.75 : 1;
        sec.forEach(([z, y], j) => { const r = farmSoilRand(i * 31 + j) - 0.5, dz = z - 0.45, dy = y * thin, w = 1 + 0.16 * r * (i > 1 ? 1 : 0); P.push(x + r * 0.05, Math.max(0.03, (dy * Math.cos(a) - dz * Math.sin(-a) * -1 * -1) * w + lift) * (1 - 0.8 * sink) - 0.12 * sink, (left ? -1 : 1) * (0.45 + out + (dz * Math.cos(a) + dy * Math.sin(-a)) * w)); T.push(u * 3.2, j / (nv - 1) * 1.1); });
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv - 1; j++) { const p = i * nv + j; if (left) I.push(p, p + 1, p + nv, p + 1, p + nv + 1, p + nv); else I.push(p, p + nv, p + 1, p + 1, p + nv, p + nv + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
    }
function farmSoilMeshes() {
      const S = FARM_SOIL; if (S.sheet) return S;
      S.map = farmSoilMap(); const earth = new THREE.MeshStandardMaterial({ color: 0x8a6347, map: S.map, roughness: 0.96, side: THREE.DoubleSide }), mk = (g, mat, n, name) => { const m = new THREE.InstancedMesh(g, mat, n); m.name = name; m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.raycast = () => {}; m.userData.solidPass = 'loose earth'; if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(m); return m; };
      S.slices = [farmSoilSlice(), farmSoilSlice(true)]; S.sheet = mk(S.slices[0], earth, 6, 'farmSoilTurning');
      const c = new THREE.IcosahedronGeometry(1, 1), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.78 + 0.4 * farmSoilRand(Math.round(p.getX(i) * 9) + Math.round(p.getY(i) * 9) * 7 + Math.round(p.getZ(i) * 9) * 31); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.72, p.getZ(i) * k); } c.computeVertexNormals();
      S.bits = mk(c, new THREE.MeshStandardMaterial({ color: 0x684a34, roughness: 1 }), S.clods, 'farmSoilClods'); S.bits.castShadow = false;
      const t = new THREE.PlaneGeometry(0.5 * FARM_U, 0.52 * FARM_U); t.rotateX(-Math.PI / 2);
      S.tracks = mk(t, new THREE.MeshStandardMaterial({ map: farmTrackPrint(), transparent: true, depthWrite: false, roughness: 1, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), S.prints, 'farmFieldPrints'); S.tracks.castShadow = false;
      return S;
    }
// How dry the ground is: dust stands behind the plough only then (0 to 1)
function farmSoilDry() { const w = typeof wetShown === 'number' ? wetShown : 0; return typeof isRaining === 'function' && isRaining() ? 0 : Math.max(0, 1 - w * 2.5); }
// Each frame the plough is on: m the tool, d how far it went (u), dt ms
function farmSoilFrame(m, vm, d, dt) {
      const U = m.userData, R = FARM_RAISE.plough, down = (U.rise || 0) < -0.05 && U.nodes, S = down || FARM_SOIL.sheet ? farmSoilMeshes() : null; if (!S) return;
      for (const o of [S.bits, S.tracks]) if (o.parent !== farmGroup) farmGroup.add(o); if (S.sheet.parent !== m) m.add(S.sheet);
      const left = U.roll === 1, deep = Math.min(1, -(U.rise || 0) / 0.22), sy = left ? -1 : 1; S.sheet.visible = Boolean(down); if (down) S.sheet.geometry = S.slices[left ? 1 : 0];
      if (down) {
        for (let i = 0; i < 6; i++) { const x = R.front - i * 0.66, z = (R.half - 0.45 * (i + 1)) * sy; S.sheet.setMatrixAt(i, _fsM.makeScale(FARM_U, FARM_U * deep, FARM_U).setPosition(x * FARM_U, 0, z * FARM_U)); }
        S.sheet.count = 6; S.sheet.instanceMatrix.needsUpdate = true; S.map.offset.x = (S.map.offset.x + d / FARM_U * 0.9) % 1;
        S.way += Math.min(d, 2); m.updateMatrixWorld(true);
        while (S.way > S.step * FARM_U / 6) {
          S.way -= S.step * FARM_U / 6; const n = S.n++, i = n % 6, r = k => farmSoilRand(n * 7 + k), x = R.front - i * 0.66 - 0.45 - r(1) * 0.3, z = R.half - 0.45 * (i + 1) + 0.28 + r(2) * 0.2, at = farmToolAt(m, x, 0.34 + r(3) * 0.14 - (U.rise || 0), z * sy), to = farmToolAt(m, x - 0.35 - r(4) * 0.4, 0, (z + 0.06 + r(5) * (i ? 0.3 : 0.12)) * sy), size = (0.022 + 0.055 * r(6) ** 3) * FARM_U;
          to.y = getAnalyticalGroundHeight(to.x, to.z) + size * 0.35 + 0.05; S.list[n % S.clods] = { n: n % S.clods, at, to, t: 0, size, spin: r(8) * 6 }; S.live = (S.live || []).filter(q => q.n !== n % S.clods); S.live.push(S.list[n % S.clods]);
        }
        if (Math.hypot(vm.position.x - S.tx, vm.position.z - S.tz) > 0.5 * FARM_U) {      // (the rear tyres' prints; the plough takes them in again before the ring comes round)
          S.tx = vm.position.x; S.tz = vm.position.z; const h = vm.rotation.y; for (const s of [-1, 1]) { const p = vm.localToWorld(_fsV.set(-1.35 * FARM_U, 0, s * S.side * FARM_U)); _fsM.makeRotationY(h + Math.PI / 2).setPosition(p.x, getAnalyticalGroundHeight(p.x, p.z) + 0.05, p.z); S.tracks.setMatrixAt(S.tn++ % S.prints, _fsM); } S.tracks.count = Math.min(S.tn, S.prints); S.tracks.instanceMatrix.needsUpdate = true;
        }
        const dry = farmSoilDry(); if (dry > 0.15 && d > 0) { S.dustWay = (S.dustWay || 0) + d; if (S.dustWay > 0.55 * FARM_U) { S.dustWay = 0; const n = S.n, r = k => farmSoilRand(n * 3 + k), i = Math.floor(r(1) * 6), p = farmToolAt(m, R.front - i * 0.66 - 0.9, 0.5 - (U.rise || 0), (R.half - 0.45 * i) * sy); S.puffs.push({ x: p.x, y: p.y, z: p.z, t: 0, turn: r(2) * 6, a: dry * (0.34 + 0.2 * r(3)), dx: (r(4) - 0.5) * 0.5, dz: (r(5) - 0.5) * 0.5 + 0.25 }); if (S.puffs.length > S.dust) S.puffs.shift(); } }
      } else if (S.tracks.count) { S.tracks.count = S.tn = 0; }
      if (S.live && S.live.length) {
        for (const q of S.live) { q.t = Math.min(1, q.t + dt / 520); _fsV.copy(q.at).lerp(q.to, q.t); _fsV.y = q.at.y + (q.to.y - q.at.y) * q.t * q.t + 0.09 * FARM_U * 4 * q.t * (1 - q.t) * (q.spin / 6); S.bits.setMatrixAt(q.n, _fsM.compose(_fsV, _fsQ.setFromEuler(_fsE.set(q.spin + q.t * 5, q.spin * 2, q.t * 3)), _fsS.setScalar(q.size))); }
        S.live = S.live.filter(q => q.t < 1); S.bits.count = Math.min(S.n, S.clods); S.bits.instanceMatrix.needsUpdate = true;
      }
      if (S.puffs.length && typeof softDustCloud === 'function') {
        if (!S.cloud) { S.cloud = softDustCloud(S.dust, 'Dust behind the plough'); if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(S.cloud.mesh); farmGroup.add(S.cloud.mesh); } else if (S.cloud.mesh.parent !== farmGroup) farmGroup.add(S.cloud.mesh);
        S.puffs = S.puffs.filter(q => (q.t += dt / 2600) < 1); S.cloud.begin(); for (const q of S.puffs) S.cloud.puff(q.x + q.dx * q.t * 3, q.y + q.t * 0.9, q.z + q.dz * q.t * 3, (0.7 + q.t * 2.4) * FARM_U * 0.7, q.turn + q.t * 0.5, q.t * 0.5, [0.62, 0.53, 0.42], q.a * Math.min(1, q.t * 8) * (1 - q.t)); S.cloud.end();
      }
    }
// The field worked over again, or the plough put away: what lay loose on it goes
function farmSoilClear() { const S = FARM_SOIL; if (S.bits) S.bits.count = S.tracks.count = 0; S.sheet && (S.sheet.visible = false); S.live = []; S.n = S.tn = 0; }
// --- The strip changes where the bottoms are, each furrow at its own, and at the strip's end as the plough goes on over it on his way round -------------------
// Where bottom k (0 the first) stands along the field (x), from the hook at x and the way driven
function farmBottomsAt(x, dir) { return x + dir * FARM_RAISE.plough.front * FARM_U; }
const FARM_FURROW_BACK = 0.66 / 0.45;   // (how much further back the next one is, a metre to the side)
// Has the plough passed (x, z) of the strip whose upper edge is z1? T: { at, dir }
function farmPloughPassed(T, z1, x, z) { const edge = T.at - T.dir * Math.max(0, z1 - z) * FARM_FURROW_BACK; return T.dir > 0 ? x <= edge : x >= edge; }
function farmTailFrame(m, p) {
      const F = state.farm, f = F.fields.find(q => q.op && q.op.key === 'plough' && (q.op.tail || q.op.cur !== null && q.op.cur !== undefined)); if (!f) return; const op = f.op, T = op.tail; if (!T) return; const R = FARM_RAISE.plough;
      const h = m.rotation.y + Math.PI / 2, a = p.x + Math.sin(h) * R.front * FARM_U, b = p.x + Math.sin(h) * R.back * FARM_U, at = T.dir > 0 ? Math.max(a, b) : Math.min(a, b);   // (how far any of its bottoms has been: turned round it stands over the rest with the last ones)
      if (T.on) return; const far = T.dir > 0 ? Math.max(T.at, at) : Math.min(T.at, at); if (Math.abs(far - T.at) > 0.8) { T.at = far; farmRefreshFieldLook(f, true); }
      if (T.dir > 0 ? T.at > f.x1 + 7 : T.at < f.x0 - 7) { op.tail = null; farmRefreshFieldLook(f, true); }
    }
