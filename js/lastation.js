// Kelo-bot-1 — js/lastation.js
// LA Station after the owner's drawing "LA STATION, MAIN TRANSIT PLAZA" (docs/design/la/la-station-studio-concept.jpg on
// design/map-plan): a glass hall under a roof that sweeps up to an open steel trellis, the raised line behind it on violet
// girders, stairs with glass sides, the tunnel mouth in a hill of its own. The two models are made by scripts
// (tools/blender/la-station/hall.py, line.py) from the numbers in plan.json; the ones the game needs too stand here
// (tests/la-station-look.test.js compares them). Units: 1.6 = 1 m; x from the glass front, z from the hall's middle.
const LA_HALL = {
  len: 51.2, corner: 7, eave: 3.4, trellisEast: 41, roofSouth: 10,
  upperDoor: { z0: 1.6, z1: 6.6 }, wing: { z0: -23, z1: 0, x0: -3.6, x1: 14, glassX: 0.6 },
  canopy: { px: -6.4, posts: [-11.6, -4.2, 3.2, 9.8, 16.2] }, lean: { x: -2, z0: 24.4 }, back: { x: 36.2, z: 33.6 },
  z0: -48.9, z1: 51.8, north: -72, sideNarrow: 37.4, narrowAt: 28, portal: 153.28, portalX: 72.39,
  tread: 0.448, risers: 32, ground: 0.15, landing: 2.4,
  stairA: { x0: 31.2, x1: 34.8, z: 28 }, stairB: { x0: 20.4, x1: 24, z: 48 }, stairC: { x0: 26.6, x1: 30.2, z: -31.5, from: -28 },
  lift: { x0: 22.8, x1: 26.2, z0: -31.5, z1: -28.1 },
  stop: 7.5                                      // the train's middle when it stands: its nose shows south of the hall, as drawn
};
// The hall's place on the sheet (js/lamap.js LA_PLAN.station.hall), LA-local
function laHallAt() { const h = LA_PLAN.station.hall, a = laSheet(h[0], h[2]), z1 = a.z + LA_HALL.len, x1 = laSheet(LA_PLAN.station.platformW[0], 0).x; return { x0: a.x, x1, z0: a.z, z1, cx: (a.x + x1) / 2, cz: (a.z + z1) / 2 }; }

// --- The models: fetched as soon as LA's scripts are in, there before LA is built (js/latrip.js waits for them a while) -----
const laStationGlb = { hall: null, line: null, promise: null };
function laStationModels() {
      if (laStationGlb.promise) return laStationGlb.promise;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return Promise.resolve(null);
      const L = new THREE.GLTFLoader();
      const one = k => new Promise(done => L.load(`assets/models/la-station/${k}.glb`, g => { try { laStationGlb[k] = laStationParts(g.scene); } catch (e) { console.warn('LA station', k, e); } done(); }, undefined, () => done()));
      return laStationGlb.promise = Promise.all([one('hall'), one('line')]).then(() => { if (!laStationGlb.hall || !laStationGlb.line) laStationGlb.promise = null; return laStationGlb; });
    }
// A model's meshes as plain lists of triangles in game units, sorted into cells of 9 (so that the follow view fades the bit of
// the hall before the lens and not the whole of it: js/fadelots.js): [{ part, mat, P, N, lots }]
function laStationParts(root) {
      const out = [], v = new THREE.Vector3(), C = 9;
      root.updateMatrixWorld(true);
      root.traverse(o => {
        if (!o.isMesh) return;
        const g = o.geometry, ix = g.index, pa = g.attributes.position, na = g.attributes.normal, n = (ix ? ix.count : pa.count) / 3, nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
        const p = new Float32Array(n * 9), q = new Float32Array(n * 9), key = new Array(n);
        for (let t = 0; t < n; t++) {
          let cx = 0, cy = 0, cz = 0;
          for (let k = 0; k < 3; k++) {
            const i = ix ? ix.getX(t * 3 + k) : t * 3 + k, a = t * 9 + k * 3;
            v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).multiplyScalar(LA_U); p[a] = v.x; p[a + 1] = v.y; p[a + 2] = v.z; cx += v.x; cy += v.y; cz += v.z;
            v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); q[a] = v.x; q[a + 1] = v.y; q[a + 2] = v.z;
          }
          key[t] = (Math.floor(cz / 3 / C) + 50) * 10000 + (Math.floor(cx / 3 / C) + 50) * 10 + Math.floor(cy / 3 / C);
        }
        const by = Array.from({ length: n }, (_, i) => i).sort((a, b) => key[a] - key[b] || a - b), P = new Float32Array(n * 9), N = new Float32Array(n * 9), lots = [];
        by.forEach((t, i) => { P.set(p.subarray(t * 9, t * 9 + 9), i * 9); N.set(q.subarray(t * 9, t * 9 + 9), i * 9); if (!i || key[t] !== key[by[i - 1]]) lots.push(i * 3); });
        let part = o; while (part.parent && part.parent !== root) part = part.parent;
        out.push({ part: part.name.replace(/[._]?\d+$/, ''), mat: String(o.material.name).replace(/^st:/, '').replace(/\.\d+$/, ''), P, N, lots });
      });
      return out;
    }
let laStationMatsAt = null;
function laStationMaterials(W) {
      if (laStationMatsAt && laStationMatsAt.W === W) return laStationMatsAt.M;
      const M = laMaterials(), std = (color, roughness, metalness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
      const lamp = laPolNightMat(W, { color: 0xfff3da, emissive: 0xffd9a0, on: 1.7, day: 0.22 });
      const letters = laPolNightMat(W, { color: 0xfaf6ee, emissive: 0xfff0d6, on: 0.95, day: 0.06 });   // (one-sided: each of the two rows is seen from its own side)
      // (the lamps under the soffit light it after dark, and it the hall)
      const soffit = laPolNightMat(W, { color: 0xc49a6c, emissive: 0xc98a4a, on: 0.26, day: 0.02, roughness: 0.62, metalness: 0 });
      const white = laPolNightMat(W, { color: 0xeeeae2, emissive: 0xffd9a8, on: 0.1, day: 0, roughness: 0.6, metalness: 0 });
      const glass = laPolNightMat(W, { color: 0x9db3c2, emissive: 0xffb865, on: 0.3, day: 0.02, roughness: 0.05, metalness: 0.45 });
      Object.assign(glass, { transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });
      const m = {
        steel: std(0x746c82, 0.5, 0.12), mullion: std(0x4a4757, 0.5, 0.15), girder: std(0x6b5a86, 0.5, 0.1), roof: std(0xe4dfd6, 0.55, 0.05), joint: std(0xb3aea6, 0.7, 0),
        balustrade: std(0xa9d2d6, 0.05, 0.3, { transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
        lamp, letters, soffit, white, glass, stone: laFloor('concrete', { size: null, color: 0x8f8a82 }), concrete: laFloor('concrete', { size: null, color: 0xb3ada3 }), platform: laFloor('concrete', { size: null, color: 0xaaa69d }), yellow: M.yellow, rail: M.steel, wood: M.boardwalk, dark: M.dark
      };
      laStationMatsAt = { W, M: m };
      return m;
    }
function laStationPlace(W, g, parts, at, skip) {
      const M = laStationMaterials(W);
      parts.forEach(q => {
        if (skip && skip.test(q.part)) return;
        const geo = new THREE.BufferGeometry(), P = new Float32Array(q.P.length), n = P.length / 3, uv = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
          const x = P[i * 3] = q.P[i * 3] + at.x0, y = P[i * 3 + 1] = q.P[i * 3 + 1], z = P[i * 3 + 2] = q.P[i * 3 + 2] + at.cz, nx = Math.abs(q.N[i * 3]), ny = Math.abs(q.N[i * 3 + 1]), nz = Math.abs(q.N[i * 3 + 2]);
          uv[i * 2] = (ny >= nx && ny >= nz ? x : nx >= nz ? z : x) / LA_U; uv[i * 2 + 1] = (ny >= nx && ny >= nz ? z : y) / LA_U;
        }
        geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q.N), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        const mesh = new THREE.Mesh(geo, M[q.mat] || M.concrete), clear = /glass|balustrade|lamp|letters|dark|yellow/.test(q.mat);
        mesh.castShadow = !clear; mesh.receiveShadow = !clear; mesh.name = 'la-st-' + q.part;
        laNoteLots(mesh, q.lots, n);
        g.add(mesh);
      });
    }

// --- The hill the tunnel comes out of: its own mesh over the bore, up from the head wall and down to the plain ------------------
function laTunnelHill(dx, d) {
      const a = Math.abs(dx), side = Math.max(0, 1 - Math.max(0, a - 12) / 66), wall = a < 15 ? 11.3 : a < 33 ? 11.3 - (a - 15) / 18 * 10.2 : Math.max(-0.3, 1.1 - (a - 33) * 0.12);
      const s = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
      const top = 19 * s(side) * (1 + 0.1 * Math.sin(dx * 0.09 + d * 0.05) + 0.06 * Math.sin(d * 0.11 - dx * 0.05)), k = s(d / 34);
      return (wall + (top - wall) * k) * s((235 - d) / 120) - 0.3 * s(d / 200);
    }
function laBuildTunnelHill(W, g, at) {
      const nx = 34, nz = 32, w = 78, P = [], C = [], I = [], c = new THREE.Color(), ground = W.group.children.find(o => o.name === 'la-ground');
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const dx = (i / nx * 2 - 1) * w, a = Math.abs(dx), d = 235 * (j / nz) ** 1.3, f = 0.7 + Math.max(0, Math.min(1, (a - 15) / 18)) * 7;
        const y = laTunnelHill(dx, d); P.push(at.x0 + LA_HALL.portalX + dx, y, at.cz + LA_HALL.portal + f + d);
        c.setHex(y > 9 ? 0x8f7f52 : 0x7c8f4b); const n = Math.sin(dx * 0.4 + d * 0.3) * 0.03; c.offsetHSL(0, n, n); C.push(c.r, c.g, c.b);
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1; I.push(a, d, b, b, d, d + 1); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 1).map(v => v * 0.08), 2));
      geo.setIndex(I); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, (ground && ground.material) || laMaterials().hill);
      m.name = 'la-ground-hill'; m.receiveShadow = true; m.userData.laKeep = true; g.add(m);
    }

// --- The station -------------------------------------------------------------------------------------------------------------------
function* laBuildStation(W) {
      const M = laMaterials(), P = LA_PLAN.station, g = new THREE.Group(), H = LA_HALL, at = laHallAt(), F = W.floors, PY = LA_PLATFORM_Y, HY = LA_HALL_Y, S = laSheet;
      g.name = 'la-station';
      const X = x => at.x0 + x, Z = z => at.cz + z, ax = S(P.trackA, 0).x, bx = S(P.trackB, 0).x;
      const floor = (x0, x1, z0, z1, y) => laBox(F, x1 - x0, 0.1, z1 - z0, M.proxy, (x0 + x1) / 2, y - 0.05, (z0 + z1) / 2, { shadow: false });
      // the line, from inside the tunnel up to the station and on to its end in the north
      const linePx = [], north = (Z(H.north) + 3) / LA_K + 746;
      for (let py = LA_PLAN.portal.py + 220; py > north; py -= 6) linePx.push(py);
      linePx.push(north);
      const pt = (x0, py) => ({ ...S(laTrackCx(py, x0), py), y: laRailYAt(py) }), lineLocal = linePx.map(py => pt(P.trackA, py));
      W.line = laMakePath(lineLocal.map(p => laW(p.x, p.z, p.y)));
      const lay = function* (pts) {
        const path = laMakePath(pts);
        for (let s = 0; s < path.len; s += 1.0) { if (s % 60 === 59) yield; const p = laPathAt(path, s); laBox(g, 0.4, 0.16, 4.0, M.sleeper, p.x, p.y - 0.22, p.z, { ry: p.yaw + Math.PI / 2, shadow: false }); }
        for (let i = 1; i < path.pts.length; i++) {
          if (i % 20 === 0) yield;
          const a = path.pts[i - 1], b = path.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z) + 0.05, yaw = Math.atan2(-(b.z - a.z), b.x - a.x), my = (a.y + b.y) / 2, pitch = Math.atan2(b.y - a.y, l);
          laBox(g, l, 0.3, 4.6, M.ballast, (a.x + b.x) / 2, my - 0.45, (a.z + b.z) / 2, { ry: yaw, rz: pitch, shadow: false });
          [-1, 1].forEach(sd => { const r = laBox(g, l, 0.16, 0.12, M.rail, (a.x + b.x) / 2 + Math.sin(yaw) * sd * 1.15, my - 0.08, (a.z + b.z) / 2 + Math.cos(yaw) * sd * 1.15, { shadow: false }); r.rotation.set(0, yaw, pitch); });
        }
      };
      yield* lay(lineLocal);
      // (tracks B, C and D join the one line at the mouth)
      for (const x0 of [P.trackB, P.trackC, P.trackD]) { const pts = []; for (let py = LA_PLAN.portal.py; py > north; py -= 6) pts.push(pt(x0, py)); pts.push(pt(x0, north)); yield* lay(pts); }
      // buffer stops at the end of the deck
      for (const x0 of [P.trackA, P.trackB, P.trackC, P.trackD]) { const x = S(x0, 0).x, z = Z(H.north) + 2.2; laBox(g, 3.4, 1.0, 0.8, M.yellow, x, LA_RAIL_Y + 0.4, z); [-1.1, 1.1].forEach(d => laBox(g, 0.5, 0.5, 0.3, M.dark, x + d, LA_RAIL_Y + 0.75, z + 0.5, { shadow: false })); }
      yield;
      // the models (or, where they could not be fetched, plain shapes of the same size)
      const G = laStationGlb;
      if (G.hall && G.line) { laStationPlace(W, g, G.hall, at); yield; laStationPlace(W, g, G.line, at); } else laStationPlain(W, g, at);
      yield;
      laBuildTunnelHill(W, g, at);
      const railP = laRailYAt(LA_PLAN.portal.py), por = { x: X(H.portalX), z: Z(H.portal) };
      const sign = (text, w, h, x, y, z, ry, o, back = true) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: laSignTexture(text, o) })); if (back) laSignBack(s, true); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); return s; };
      sign('VALLEY TUNNEL', 7.2, 0.9, por.x, railP + 7.9, por.z - 0.84, Math.PI, { bg: '#334155', font: 'bold 54px Inter, Arial, sans-serif' }, false);
      const warn = laPolNightMat(W, { color: 0x451a03, emissive: 0xf59e0b, on: 2.2, day: 0.2 });
      [-4.6, 4.6].forEach(d => laCyl(g, 0.2, 0.2, 0.16, warn, por.x + d, railP + 7.9, por.z - 0.88, 10, { rx: Math.PI / 2, shadow: false }));
      // --- paving: the plaza before and beside the hall, and the floor under the line
      const pave = (x0, x1, z0, z1, mat, y) => laBox(g, x1 - x0, y, z1 - z0, mat, (x0 + x1) / 2, y / 2, (z0 + z1) / 2, { shadow: false });
      pave(275.9, X(31), Z(-H.len / 2 - 23.4), Z(60), M.paving, H.ground);
      pave(X(31), X(82), Z(H.north), Z(60), laFloor('concrete', { size: null, color: 0xa29d94, stains: 0.4 }), 0.12);
      // --- up on the platforms: benches, bins, the station's name, which track
      const side = { x0: at.x1, x1: ax - LA_CAR.w / 2 - 0.12 }, island = { x0: ax + LA_CAR.w / 2 + 0.12, x1: bx - LA_CAR.w / 2 - 0.12 }, tc = Z(H.stop);
      const n = { x: X(34.2), i: (island.x0 + island.x1) / 2 };
      [[n.x, -40.6], [n.x, -2.4], [n.x, 16.8], [n.i, -34], [n.i, -10], [n.i, 14], [n.i, 38]].forEach(([x, z]) => {
        laBox(g, 0.6, 0.08, 2.4, M.steel, x, PY + 0.69, Z(z)); laBox(g, 0.5, 0.65, 0.12, M.steel, x, PY + 0.33, Z(z)); laCyl(g, 0.4, 0.36, 1.5, M.steel, x, PY + 0.75, Z(z) + 2.2, 10);
      });
      [[n.x, -12], [n.x, 7.2], [n.i, -18], [n.i, 8], [n.i, 32]].forEach(([x, z]) => sign('LA STATION', 4.4, 0.7, x, PY + 3.6, Z(z), Math.PI / 2, { bg: '#4b3a72' }));
      sign('TRACK 1 · VALLEY', 4.2, 0.65, n.x + 0.6, PY + 4.3, tc, Math.PI / 2, { bg: '#0f172a', fg: '#fbbf24' });
      yield;
      // --- the hall inside: its floor, the gallery along the north wall from the mezzanine to the platform, the furniture
      const R = { x0: at.x0, x1: at.x1, z0: at.z0, z1: at.z1, cx: at.cx, cz: at.cz, H: 12.4, corner: H.corner };
      laBox(g, at.x1 - at.x0 - 0.4, HY - 0.02, H.len - H.corner - 0.2, M.concrete, at.cx, (HY - 0.02) / 2, at.cz - H.corner / 2 + 0.1);
      laBox(g, at.x1 - at.x0 - H.corner - 0.2, HY - 0.02, H.corner, M.concrete, at.cx + H.corner / 2, (HY - 0.02) / 2, at.z1 - H.corner / 2 - 0.05);
      yield* laHallInside(W, g, R, HY);
      floor(at.x0, at.x1, at.z0, at.z1, HY);
      laBox(g, 1.3, HY, 6.2, laFloor('concrete', { size: null, color: 0xaaa69d }), at.x0 - 0.65, HY / 2, at.cz); floor(at.x0 - 1.3, at.x0, at.cz - 3.1, at.cz + 3.1, HY);
      const gz1 = at.z0 + 8.3, gx0 = at.x0 + 6.4, ud = at.z0 + (H.upperDoor.z0 + H.upperDoor.z1) / 2, stone = laFloor('marble', {}, gx0, at.z0);
      laBox(g, at.x1 - gx0, 0.4, gz1 - at.z0 - 0.35, stone, (gx0 + at.x1) / 2, PY - 0.2, (gz1 + at.z0 + 0.35) / 2); floor(gx0, at.x1 + 0.1, at.z0, gz1, PY);
      laBox(g, at.x1 - gx0 - 0.3, 1.71, 0.06, M.glass, (gx0 + at.x1) / 2, PY + 0.855, gz1 - 0.06, { shadow: false }); laBox(g, at.x1 - gx0 - 0.3, 0.08, 0.1, M.steel, (gx0 + at.x1) / 2, PY + 1.71, gz1 - 0.06, { shadow: false });
      [at.x0 + 12.5, at.x0 + 24.6].forEach(x => laBox(g, 0.4, PY - 0.4 - HY, 0.4, laStationMaterials(W).steel, x, (PY - 0.4 + HY) / 2, gz1 - 0.4));
      const tm = { x: at.cx + 1.5, z: at.z0 + 1.2, rotY: 0 };
      laBuildTicketMachine(g, { ...tm, y: HY }); laBuildTicketMachine(g, { ...tm, x: at.cx - 1.5, y: HY });
      sign('VALLEY  ·  PLATFORM 1  ·  ON TIME', 5, 1.4, at.cx + 6, PY - 1.3, gz1 + 0.02, 0, { bg: '#0a0a0a', fg: '#ffb020', w: 1024, h: 192, font: 'bold 64px Inter, Arial, sans-serif' }, false);
      sign('TICKETS', 3, 0.6, at.cx, HY + 5.2, at.z0 + 0.4, 0, { bg: '#4b3a72' }, false);
      yield;
      // --- what he walks on: platforms, stairs step by step, landings
      const Y = PY, zW = Z(H.narrowAt), zN = Z(H.z0), zS = Z(H.z1);
      floor(side.x0, side.x1, zN, zW, Y); floor(X(H.sideNarrow), side.x1, zW, zS, Y); floor(X(H.stairB.x0), X(H.sideNarrow), Z(H.stairB.z), zS, Y); floor(island.x0, island.x1, zN, zS, Y);
      floor(X(H.lift.x0), side.x0, Z(H.lift.z1), Z(H.lift.z1) + 2.4, Y); floor(X(H.stairC.x0), side.x0, Z(H.stairC.z), Z(H.stairC.from), Y);
      const stairs = {};
      for (const [k, sd] of [['stairA', 1], ['stairB', -1], ['stairC', -1]]) {
        const q = H[k], pts = laStationStairPoints(X((q.x0 + q.x1) / 2), Z(q.z), sd); stairs[k] = pts;
        pts.forEach(p => { if (p.w) floor(X(q.x0) + 0.1, X(q.x1) - 0.1, Math.min(p.z - p.w / 2, p.z + p.w / 2), Math.max(p.z - p.w / 2, p.z + p.w / 2), p.y); });
      }
      // (no way for the walk map through what stands on the plaza: js/lacity.js)
      const B = (x0, x1, z0, z1) => (W.walkBlocks = W.walkBlocks || []).push({ x0: X(x0), x1: X(x1), z0: Z(z0), z1: Z(z1) });
      B(H.wing.x0, H.wing.x1, -H.len / 2 - 23, -H.len / 2); B(H.stairB.x0, H.stairB.x1, 31.5, H.z1); B(H.lean.x - 1.2, H.lean.x + 1.2, H.lean.z0 - 1.2, H.lean.z0 + 2); H.canopy.posts.forEach(z => B(H.canopy.px - 1, H.canopy.px + 1, z - 0.8, z + 0.8));
      yield* laMergeStaticSteps(g);
      W.group.add(g);
      // --- what the trip needs (world points)
      const O = LA_ORIGIN, tmW = laW(tm.x, tm.z, HY);
      let stopS = 0, bd = Infinity, portalS = 0, pbd = Infinity;
      for (let s = 0; s <= W.line.len; s += 0.5) {
        const p = laPathAt(W.line, s), d = Math.abs(p.z - O.z - tc), e = Math.abs(p.z - O.z - por.z);
        if (d < bd) { bd = d; stopS = s; }
        if (e < pbd) { pbd = e; portalS = s; }
      }
      const T = 2 * LA_CAR.len + LA_CAR.gap, wait = { x: side.x1 - 1.6, z: tc }, w = (x, z, y) => laW(X(x), z, y), street = w(-12, at.cz, H.ground);
      // up from the hall to the platform: the stair to the mezzanine (js/labridge.js), the gallery, the upper door
      const plan = laBridgePlan({ x0: at.x0, x1: at.x1, z0: at.z0, z1: at.z1 }, HY), i0 = plan.up.findIndex(p => p.z === plan.S2.z), climb = plan.up.slice(i0).reverse().map(p => laW(p.x, p.z, p.y));
      const gallery = [w(5.4, ud, PY), w(29, ud, PY), w(32.4, ud, PY), w(38.4, ud + 4, PY)], ticketWay = [w(26.2, at.cz - 6, HY), w(26.2, at.z0 + 5, HY)];
      W.station = {
        platformY: PY, hallY: HY, stopS: stopS + T / 2, portalS, waitSpot: laW(wait.x, wait.z, PY), stairs,
        ticketMachine: { x: tmW.x, y: HY, z: tmW.z, rotY: 0, stand: { x: tmW.x, z: tmW.z + 0.85, faceY: Math.PI }, screen: { x: tmW.x, y: HY + 1.5, z: tmW.z + 0.34 }, slot: { x: tmW.x + 0.18, y: HY + 1.08, z: tmW.z + 0.36 } },
        hallDoorEast: w(30.6, ud, PY), hallDoorWest: w(-0.1, at.cz, HY), street,
        // off the train: along the platform to the upper door and the gallery (from there over the footbridge: toBridge), or down the stair and out
        toMezz: gallery.slice().reverse(),
        toPlaza: [...gallery.slice().reverse(), ...climb.slice().reverse(), w(26.2, at.cz - 6, HY), w(8, at.cz, HY), w(0.6, at.cz, HY), w(-1, at.cz, HY), w(-2.4, at.cz, H.ground), street],
        fromPlaza: [w(-2.4, at.cz, H.ground), w(-1, at.cz, HY), w(8, at.cz, HY), ...ticketWay],
        toPlatform: [w(26.2, at.z0 + 5, HY), ...climb, ...gallery],
        hall: { x0: at.x0, x1: at.x1, z0: at.z0, z1: at.z1, h: 12.4 }
      };
      // (js/roomsight.js: its north wall and its roof are solid, the other sides glass)
      { const b = { x0: O.x + at.x0, x1: O.x + at.x1, z0: O.z + at.z0, z1: O.z + at.z1, y0: HY, y1: 18 }; (W.glassRooms = W.glassRooms || []).push({ key: 'hall', box: b, walls: [{ axis: 'x', at: b.z0, a: b.x0, b: b.x1, y0: b.y0, y1: b.y1, holes: [] }], lid: () => true }); }
    }
// A stair's way down, a point for every step (w: how deep its tread is): from its top riser at z, sd +1 going south, -1 north
function laStationStairPoints(x, z, sd) {
      const H = LA_HALL, h = H.risers / 2, r = (LA_PLATFORM_Y - H.ground) / H.risers, t = H.tread, F = (h - 1) * t, out = [{ x, z: z - sd * 1.2, y: LA_PLATFORM_Y }];
      for (const [u, y] of [[0, LA_PLATFORM_Y], [F + H.landing, LA_PLATFORM_Y - h * r]]) {
        for (let i = 1; i < h; i++) out.push({ x, z: z + sd * (u + (i - 0.5) * t), y: y - i * r, w: t });
        if (!u) out.push({ x, z: z + sd * (F + H.landing / 2), y: y - h * r, w: H.landing });
      }
      out.push({ x, z: z + sd * (2 * F + H.landing + 1), y: H.ground });
      return out;
    }
// Without the models (a file that would not load): the same places in plain shapes, so that every way still has its ground
function laStationPlain(W, g, at) {
      const M = laMaterials(), H = LA_HALL, PY = LA_PLATFORM_Y, X = x => at.x0 + x, Z = z => at.cz + z, b = (x0, x1, y0, y1, z0, z1, m) => laBox(g, x1 - x0, y1 - y0, z1 - z0, m, X((x0 + x1) / 2), (y0 + y1) / 2, Z((z0 + z1) / 2));
      const L = H.len / 2;
      b(-H.eave, 31, 13, 13.6, -L - 4, L + 4, M.canopy); b(0, 30.8, 0, 13, -L, -L + 0.3, M.stucco); b(30.4, 30.8, 0, PY, -L, L, M.stucco); [[-L, -2.1], [2.1, L]].forEach(([a, c]) => b(0, 0.2, 0.3, a < 0 ? 8.3 : 13, a, c, M.glass));
      b(30.8, 42.08, 6.7, PY, H.z0, H.narrowAt, M.concrete); b(37.4, 42.08, 6.7, PY, H.narrowAt, H.z1, M.concrete); b(46.96, 59.97, 6.7, PY, H.z0, H.z1, M.concrete); b(41, 81, 4.4, 6.7, H.north, H.z1 + 60, M.concreteDark);
    }
if (typeof laOnReady === 'function') laOnReady(() => { laStationModels(); });
