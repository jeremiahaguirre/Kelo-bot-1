// Kelo-bot-1 — js/routerhose.js
// Loaded after cnc.js. The routers' dust hose and the pipes it comes from. A stiff pipe stands on each gantry (tools/blender/workshop/machines/
// routerlib.py); from its cuff a ribbed hose goes up to the port over the table's middle, and stretches and bends as the gantry goes about. The
// hose is drawn straight in routerkit.glb and bent here, only when the head has moved: nothing is worked out while it stands still.
const ROUTER_PORT = { x: 0.25, mouth: 2.65, top: 2.96 };      // metres from the router's spot, along its length and up: the port's mouth, its pipe's end
const ROUTER_DUCT = { y: 5.5, x: -2.7, r: 0.08, main: 0.12 }; // floor 4's pipes (units, from the floor): under the roof, along the routers' row
const ROUTER_DUCT_IN = [-0.36, 1.50, -0.235];                 // the collector's inlet (dust.py), metres from its spot
const routerHoses = new Set();                                // routers that wait for the file

// How far off its spot's line the port hangs, so that floor 4's four ports lie under one straight pipe (metres)
function routerPortSide(def) { return def.floor === 4 ? (ROUTER_DUCT.x - def.at.x) / 1.6 : 0; }
// A point of a machine's own metres (x right, y up, z toward him) on its building's floor plan
function routerSpotToFloor(def, x, z) { const a = def.at.ry || 0, X = x * 1.6, Z = z * 1.6; return { x: def.at.x + X * Math.cos(a) + Z * Math.sin(a), z: def.at.z - X * Math.sin(a) + Z * Math.cos(a) }; }

// The hose's middle line, s 0 at the gantry's cuff to 1 at the port: out of both straight up and down, however far apart they are
function routerHoseLine(a, b, s, out, along) {
      const k = 0.35 * (b.y - a.y) + 0.12 * Math.hypot(b.x - a.x, b.z - a.z), q = 1 - s, y1 = a.y + k, y2 = b.y - k;
      const h = s * s * (3 - 2 * s), dh = 6 * s * q;
      out.set(a.x + (b.x - a.x) * h, q * q * q * a.y + 3 * q * q * s * y1 + 3 * q * s * s * y2 + s * s * s * b.y, a.z + (b.z - a.z) * h);
      along.set((b.x - a.x) * dh, 3 * q * q * (y1 - a.y) + 6 * q * s * (y2 - y1) + 3 * s * s * (b.y - y2), (b.z - a.z) * dh).normalize();
      return out;
    }
const RH_A = new THREE.Vector3(), RH_P = new THREE.Vector3(), RH_T = new THREE.Vector3(), RH_S = new THREE.Vector3(), RH_U = new THREE.Vector3();
function routerHoseBend(u) {
      const h = u && u.hose;
      if (!h) return;
      const a = RH_A.copy(h.cuff), b = h.port;
      a.x += u.gantry.position.x + u.carriage.position.x; a.y += u.gantry.position.y + u.carriage.position.y; a.z += u.gantry.position.z + u.carriage.position.z;
      if (h.was && h.was.distanceToSquared(a) < 1e-8) return;
      (h.was || (h.was = new THREE.Vector3())).copy(a);
      // (the hose lies in one upright plane, so its rings are never twisted)
      const d = Math.hypot(b.x - a.x, b.z - a.z), P = h.mesh.geometry.attributes.position, N = h.mesh.geometry.attributes.normal, p = P.array, n = N.array, R = h.rest, M = h.normals;
      if (d > 1e-4) RH_S.set(-(b.z - a.z) / d, 0, (b.x - a.x) / d); else RH_S.set(0, 0, 1);
      let s = -1;
      for (let i = 0; i < p.length; i += 3) {
        if (Math.abs(R[i + 1] - s) > 1e-6) { s = R[i + 1]; routerHoseLine(a, b, s, RH_P, RH_T); RH_U.crossVectors(RH_T, RH_S); }
        const x = R[i], z = R[i + 2], nx = M[i], ny = M[i + 1], nz = M[i + 2];
        p[i] = RH_P.x + RH_U.x * x + RH_S.x * z; p[i + 1] = RH_P.y + RH_U.y * x + RH_S.y * z; p[i + 2] = RH_P.z + RH_U.z * x + RH_S.z * z;
        n[i] = RH_U.x * nx + RH_T.x * ny + RH_S.x * nz; n[i + 1] = RH_U.y * nx + RH_T.y * ny + RH_S.y * nz; n[i + 2] = RH_U.z * nx + RH_T.z * ny + RH_S.z * nz;
      }
      P.needsUpdate = N.needsUpdate = true;
    }

// The parts of routerkit.glb as the game's own meshes, in metres
function routerKit(part) {
      const rec = typeof mlFile === 'function' ? mlFile('routerkit') : null, out = [];
      if (!rec || !rec.scene) return out;
      rec.scene.traverse(o => {
        if (!o.isMesh || mlSplit(o.name).part !== part) return;
        const mat = o.material.name || mlSplit(o.name).mat;
        let g = o.geometry.clone(); g.userData = {};
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        const s = mmMat(mat).userData.surfaceKey;
        if (s && typeof surfaceUVs === 'function') g = surfaceUVs(g, s, { x: 1, y: 1, z: 1 }, 1);
        const m = new THREE.Mesh(g, mmMat(mat));
        m.name = 'router_' + part; m.receiveShadow = true;
        out.push(m);
      });
      return out;
    }
// His vacuum's look, once the file is here
function routerWandDress(u) {
      const kit = u.wand && !u.wand.userData.kit ? routerKit('wand') : [];
      if (!kit.length) return;
      u.wand.userData.kit = true; u.wand.clear();
      kit.forEach(q => { q.userData.routerTool = true; u.wand.add(q); });
    }
// Called as a router is stood in its building (js/workshopnorth.js northMachineModel): the port over its table, the hose from there to its gantry
function routerHoseStand(m, def) {
      const u = m && m.userData, F = u && u.frame;
      if (!F || !u.gantry || !u.carriage || !u.spindle || u.hose || typeof mlFile !== 'function') return false;
      const rec = mlFile('routerkit');
      if (rec.failed) return false;
      if (!rec.scene) { routerHoses.add(m); return false; }
      if (u.look !== m.userData.machineKey) { routerHoses.add(m); return false; }   // (its pipe is the Blender look's: not before that is on)
      routerHoses.delete(m);
      routerWandDress(u);
      const src = routerKit('hose')[0];
      if (!src) return false;
      m.updateMatrixWorld(true);
      const at = routerSpotToFloor(def, ROUTER_PORT.x, routerPortSide(def)), y0 = m.position.y;
      const port = m.parent.localToWorld(new THREE.Vector3(at.x, y0 + ROUTER_PORT.mouth * 1.6, at.z)); F.worldToLocal(port);
      const cuff = new THREE.Vector3(u.zSlide.position.x + 0.04 + 0.115, def.size.h / 1.6 - 0.035 - u.gantry.position.y - u.carriage.position.y, 0);
      const box = new THREE.Group(); box.name = 'router_port'; box.position.copy(port);
      routerKit('port').forEach(q => { q.castShadow = true; box.add(q); });
      F.add(box);
      const g = src.geometry; g.userData.sharedGeometry = false;
      u.hose = { mesh: src, port: port.clone().setY(port.y + 0.03), cuff, rest: g.attributes.position.array.slice(), normals: g.attributes.normal.array.slice(), was: null };
      g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
      // (its bounds are all it can ever reach, so they need no working out as it bends; and it is not joined to anything that stands still)
      const T = u.travel;
      g.boundingBox = new THREE.Box3(new THREE.Vector3(-T.x, port.y - 0.9, -T.z - 0.1), new THREE.Vector3(T.x + 0.6, port.y + 0.1, T.z + 0.1));
      g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      src.castShadow = false; src.userData.noShadow = true; src.matrixAutoUpdate = false;
      src.onBeforeRender = () => {};
      F.add(src);
      // (seen with the look only: from far off, or from another floor, the plain machine stands in for all of it)
      [box, src].forEach(q => q.traverse(o => { o.userData.mlNear = true; if (typeof mlOther === 'function' && mlOther(o, m)) o.layers.set(1); }));
      routerHoseBend(u);
      return true;
    }
// (the files come one by one: the routers that were stood before them get their hose then)
function routerHoseTick() {
      if (!routerHoses.size) return;
      routerHoses.forEach(m => { if (!m.parent) routerHoses.delete(m); else if (WORKSHOP_MACHINES[m.userData.machineKey]) routerHoseStand(m, WORKSHOP_MACHINES[m.userData.machineKey]); });
    }
if (typeof window !== 'undefined' && typeof perfEvery === 'function') perfEvery(300, routerHoseTick);

// Floor 4's pipes: from the collector up under the roof, over the aisle, along the routers' row, a drop to each one's port
function routerDuctRuns() {
      const C = WORKSHOP_MACHINES.dust, D = ROUTER_DUCT, runs = [];
      if (!C || C.building !== 'north') return runs;
      const keys = Object.keys(NORTH_ROUTER_KEYS).filter(k => WORKSHOP_MACHINES[k] && WORKSHOP_MACHINES[k].building === 'north' && WORKSHOP_MACHINES[k].floor === C.floor);
      const drops = keys.map(k => { const d = WORKSHOP_MACHINES[k], p = routerSpotToFloor(d, ROUTER_PORT.x, routerPortSide(d)); return { key: k, x: p.x, z: p.z }; });
      if (!drops.length) return runs;
      const i = routerSpotToFloor(C, ROUTER_DUCT_IN[0], ROUTER_DUCT_IN[2]), zs = drops.map(d => d.z).concat(i.z);
      runs.push({ r: D.main, pts: [[i.x, ROUTER_DUCT_IN[1] * 1.6 - 0.05, i.z], [i.x, D.y, i.z], [D.x, D.y, i.z]] });
      runs.push({ r: D.main, pts: [[D.x, D.y, Math.min(...zs)], [D.x, D.y, Math.max(...zs)]] });
      drops.forEach(d => runs.push({ r: D.r, key: d.key, pts: [[d.x, D.y, d.z], [d.x, ROUTER_PORT.top * 1.6, d.z]] }));
      return runs;
    }
const NORTH_ROUTER_KEYS = { avid4896: 1, avid60120: 1, shopsaber: 1, laguna: 1, altmill: 1 };
function routerDucts() {
      const g = new THREE.Group(), y0 = NORTH_BUILDING.floors[WORKSHOP_MACHINES.dust.floor - 1];
      g.position.y = y0; g.name = 'north_router_ducts';
      routerDuctRuns().forEach(({ r, pts }) => {
        for (let i = 1; i < pts.length; i++) mmRod(g, pts[i - 1], pts[i], r, 'duct');
        // (a ball in each bend, so the pipe is closed round the corner; a strap up to the deck every few steps)
        for (let i = 1; i < pts.length - 1; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(r * 1.03, 20, 12), mmMat('duct')); e.position.set(...pts[i]); g.add(e); }
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], L = Math.hypot(a[0] - b[0], a[2] - b[2]), n = Math.round(L / 4), B = NORTH_BUILDING;
          for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f; mmRod(g, [x, a[1], z], [x, B.h + B.rise * (1 - Math.abs(z) / (B.d / 2 + 0.5)) - y0, z], 0.012, 'steel'); }
        }
      });
      wsMergeStatic(g, new Set(), []);
      return g;
    }
