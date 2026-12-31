// Kelo-bot-1 — js/lamotors.js
// Pacific Motors, the vehicle dealer (sheets C-101 site plan and A-102 floor plan). On the whole-map
// sheet C-102 it is south of Ocean Avenue, with the park to the west and the LA Station corridor to the
// east, so C-101 is laid out mirrored north-south: the showroom, offices and service reception face
// Ocean Avenue; the five-bay service workshop (four lifts, bay 5 wash/alignment) is behind them with its
// roll-up doors to the south; the main inventory lot fills the back; the car-carrier delivery area is in
// the south-east corner with the wash bay; customer parking on the west side.
// He can look round, sit in a showroom car, and buy a vehicle (only kinds his home has: a pickup truck,
// an e-bike, an electric scooter). It comes home with him.

// Lot-local frame: x from the lot's west edge (0) east, z from the Ocean Avenue edge (0) south
function laMotorsFrame(W) {
      const L = laLot('motors');
      return { L, x0: L.x0, z0: L.z0, w: L.w, d: laSheet(0, 1490).z - L.z0 };
    }

// Real car sizes at LA_U 1.6 units a metre (x ahead, y up, z to the right; the middle of the car at 0).
// A mid-size sedan (Toyota Camry XV70: 4.885 m long, 1.84 m wide, 1.445 m high, 2.825 m wheelbase, 0.69 m
// wheels, about 0.15 m off the ground) and a full-size pickup (Ford F-150 crew cab: 5.9 m, 2.03 m, 1.96 m,
// 3.68 m wheelbase, 0.8 m wheels, 0.24 m off the ground). The sedan's bonnet is 0.88 m up and its belt line
// (the bottom of the side windows) 0.92 m.
const LA_CAR_SPECS = {
  sedan: { L: 7.68, W: 2.9, cl: 0.24, fl: 0.4, belt: 1.47, bonnet: 1.4, boot: 1.48, roof: 2.32, bonnetX: 1.9, bootX: -2.7, R: 0.552, ax: 2.3 },
  // a two-door sports coupe (Dodge Challenger class: 4.80 m long, 1.92 m wide, 1.45 m high, 2.72 m wheelbase,
  // 0.69 m wheels, 0.13 m ground clearance): the Kuber. Its roof is sized to Kelo-1 in its bucket seat
  // (js/lalife.js LA_KUBER): reclined 36 degrees, his antenna 0.95 m over the cushion and 6 cm under the lining
  coupe: { L: 7.68, W: 3.07, cl: 0.21, fl: 0.26, belt: 1.44, bonnet: 1.36, boot: 1.46, roof: 2.32, bonnetX: 1.0, bootX: -1.95, R: 0.55, ax: 2.18 },
  pickup: { L: 9.44, W: 3.25, cl: 0.38, fl: 0.6, belt: 1.85, bonnet: 1.85, boot: 1.6, roof: 3.14, bonnetX: 2.3, bootX: -0.9, R: 0.64, ax: 2.94 }
};
// The lower body round the wheels: nose, tail, bonnet and boot tops, sides (skins, so a car with an interior
// stays hollow, or a solid middle), the floor pan and the wheel housings; the wheels show in their arches.
// doorCut [x0, x1]: a gap in the right-hand side for a door that opens (the Kuber's).
function laCarBody(g, mats, s, o = {}) {
      const { L, W, cl, fl, belt, bonnet, boot, bonnetX, bootX, R, ax } = s, hw = W / 2, arch = R + 0.1, top = 2 * R + 0.12, sill = cl + 0.08;
      const box = (x0, x1, y0, y1, w, mat, z = 0) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) laBox(g, x1 - x0, y1 - y0, w, mat, (x0 + x1) / 2, (y0 + y1) / 2, z); };
      const skins = (x0, x1, y0, y1) => {
        box(x0, x1, y0, y1, 0.08, mats.body, -hw + 0.04);
        const c = o.doorCut;
        if (c && c[1] > x0 && c[0] < x1) { box(x0, Math.max(x0, c[0]), y0, y1, 0.08, mats.body, hw - 0.04); box(Math.min(x1, c[1]), x1, y0, y1, 0.08, mats.body, hw - 0.04); }
        else box(x0, x1, y0, y1, 0.08, mats.body, hw - 0.04);
        if (!o.hollow) box(x0, x1, y0, y1, W - 0.16, mats.body);
      };
      box(-L / 2, -ax - arch, sill, boot, W, mats.body);                         // tail
      box(ax + arch, L / 2, sill, bonnet, W, mats.body);                         // nose
      box(-ax - arch, Math.min(-ax + arch, bootX), top, boot, W, mats.body);     // over the rear wheels, under the boot
      if (bootX < -ax + arch) skins(bootX, -ax + arch, top, belt);              // ... and beside the rear seat
      box(Math.max(ax - arch, bonnetX), ax + arch, top, bonnet, W, mats.body);   // over the front wheels, under the bonnet
      if (bonnetX > ax - arch) skins(ax - arch, bonnetX, top, belt);
      skins(-ax + arch, ax - arch, sill, belt);                                  // the doors
      if (bootX > -ax + arch) box(-ax + arch, bootX, sill, boot, W, mats.body);  // (a pickup's bed sides)
      if (bonnetX < ax - arch) box(bonnetX, ax - arch, sill, bonnet, W, mats.body);
      box(-L / 2 + 0.3, L / 2 - 0.3, cl, fl, W - 0.9, mats.trim);                // floor pan, between the wheels
      [-ax, ax].forEach(x => box(x - arch, x + arch, fl, top, W - 0.9, mats.trim)); // wheel housings
    }
// The glass house on a sedan: the windscreen and rear window raked from the belt line to the roof's edges, the
// A and C pillars along them, the B pillar (o.bPillar: its x), side windows (o.doorCut: none where an opening
// door has its own) and the roof
function laCarCabin(g, mats, s, o = {}) {
      const { W, belt, roof, bonnetX, bootX } = s, hw = W / 2, h = roof - belt;
      const xb = bonnetX + 0.5, xt = bonnetX - 0.5, rb = bootX - 0.3, rt = bootX + 0.6;
      const rake = (x0, x1, w, d, mat, z, sh) => {     // a slab from (x0, belt) to (x1, roof)
        const len = Math.hypot(x1 - x0, h);
        laBox(g, w, len, d, mat, (x0 + x1) / 2, belt + h / 2, z, { rz: Math.atan2(x0 - x1, h), shadow: sh });
      };
      rake(xb, xt, 0.06, W - 0.2, mats.glass, 0, false);
      rake(rb, rt, 0.06, W - 0.2, mats.glass, 0, false);
      [-1, 1].forEach(sd => {
        rake(xb, xt, 0.12, 0.1, mats.trim, sd * (hw - 0.06), true);
        rake(rb, rt, 0.3, 0.1, mats.trim, sd * (hw - 0.06), true);
        laBox(g, 0.2, h, 0.1, mats.trim, o.bPillar !== undefined ? o.bPillar : -0.66, belt + h / 2, sd * (hw - 0.06));
      });
      const win = (x0, x1, sd) => { if (x1 - x0 > 0.05) laBox(g, x1 - x0, h - 0.1, 0.04, mats.glass, (x0 + x1) / 2, belt + h / 2, sd * (hw - 0.05), { shadow: false }); };
      const c = o.doorCut;
      win(rt, xt, -1);
      if (c) { win(rt, c[0], 1); win(c[1], xt, 1); } else win(rt, xt, 1);
      laBox(g, xt - rt + 0.1, 0.1, W - 0.1, mats.body, (xt + rt) / 2, roof - 0.05, 0);
    }
// Wheels in their arches, inside the body's width: each spins in a group, the front ones in a steering pivot
function laCarWheels(g, mats, s) {
      const { W, R, ax } = s, hw = W / 2;
      const tyre = new THREE.CylinderGeometry(R, R, 0.36, 18); tyre.rotateX(Math.PI / 2);
      const rim = new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.38, 12); rim.rotateX(Math.PI / 2);
      const wheels = [], steer = [];
      [[1, -1], [1, 1], [-1, -1], [-1, 1]].forEach(([a, b]) => {
        const pivot = new THREE.Group(); pivot.position.set(a * ax, R, b * (hw - 0.26)); pivot.userData.laKeep = true;
        const spin = new THREE.Group(); spin.add(new THREE.Mesh(tyre, mats.tyre), new THREE.Mesh(rim, mats.rim));
        spin.children.forEach(m => { m.castShadow = true; });
        pivot.add(spin); g.add(pivot); wheels.push(spin); if (a > 0) steer.push(pivot);
      });
      return { wheels, steer, geos: [tyre, rim] };
    }
// Lamps: headlamps, tail lamps that brighten on braking (its own material), amber indicators front and rear
// on each side (shown by the driver, js/latraffic.js)
let laCarSigMat = null;
function laCarLamps(g, mats, s, brakeMat) {
      const { L, W, belt, cl } = s, hw = W / 2, y = (belt + cl) / 2 + 0.25;
      laCarSigMat = laCarSigMat || new THREE.MeshBasicMaterial({ color: 0xffa31a });
      const sigL = [], sigR = [], boxes = [];   // (boxes: what goes when a Blender body brings lamps of its own)
      [-1, 1].forEach(sd => {
        const hl = laBox(g, 0.06, 0.2, 0.5, mats.head, L / 2 + 0.01, y, sd * (hw - 0.45), { shadow: false }); hl.userData.laKeep = true;
        const bl = laBox(g, 0.06, 0.22, 0.5, brakeMat, -L / 2 - 0.01, y + 0.05, sd * (hw - 0.45), { shadow: false }); bl.userData.laKeep = true; boxes.push(hl, bl);
        [L / 2 + 0.015, -L / 2 - 0.015].forEach(x => {
          const m = laBox(g, 0.06, 0.12, 0.22, laCarSigMat, x, y - 0.12, sd * (hw - 0.14), { shadow: false });
          m.visible = false; m.userData.laKeep = true; m.userData.popOk = 'a turn signal blinking'; (sd < 0 ? sigL : sigR).push(m); boxes.push(m);
        });
      });
      return { sigL, sigR, boxes };
    }
let laCarShared = null;
function laCarMats() {
      if (laCarShared) return laCarShared;
      laCarShared = {
        trim: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.45, metalness: 0.3 }),
        glass: new THREE.MeshStandardMaterial({ color: 0x1d2a36, roughness: 0.05, metalness: 0.4 }),
        tyre: new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.85 }),
        rim: new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.3, metalness: 0.8 }),
        head: new THREE.MeshStandardMaterial({ color: 0xfff8e6, emissive: 0xfff3c4, emissiveIntensity: 1.0 })
      };
      return laCarShared;
    }
// Car paint with a town car's share of the home machines' dirt (js/heavykit.js hvGrime): road dust low down and a trace
// of it on top. No worn edges: that is bare metal, and on a car's round nose it stood as grey smears
function laCarPaint(color) {
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.55 });
      if (typeof hvGrime === 'function') hvGrime(m, { top: 1.0, dirt: 0.2, wear: 0, mottle: 0.04, dirtColor: 0x5d5348 });
      m.userData.laNoShare = true;
      return m;
    }
// Cached sculpted Blender GLB loader for LA vehicles (assets/models/la-vehicles/*.glb, CC0).
// Procedural shells render immediately and swap cleanly once loaded. The copies share one scaled geometry apiece
// (laVehicleScaled): laWorldDispose() frees its GPU buffers on LA exit, the next visit sends them again; the
// cached template stays intact.
const laVehicleGlbCache = new Map();
let laVehicleGlbLoader = null;
function laLoadVehicleGlb(file) { const p = laFetchVehicleGlb(file); return typeof laAfterBuild === 'function' ? laAfterBuild(p) : p; }
function laFetchVehicleGlb(file) {
      let rec = laVehicleGlbCache.get(file);
      if (rec) return rec.promise;
      rec = { scene: null, failed: false, promise: null };
      laVehicleGlbCache.set(file, rec);
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      if (!laVehicleGlbLoader) {
        try { laVehicleGlbLoader = new THREE.GLTFLoader(); } catch (e) { laVehicleGlbLoader = null; }
      }
      if (!laVehicleGlbLoader || typeof laVehicleGlbLoader.load !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      rec.promise = new Promise(resolve => {
        laVehicleGlbLoader.load('assets/models/la-vehicles/' + file, async gltf => {
          // (plainer lists for further off and the shadow's shapes, js/vehiclebudget.js; the normals floats again)
          try {
            const by = typeof vehicleBudgetOpen === 'function' ? await vehicleBudgetOpen(gltf) : null;
            if (typeof vehicleNormalsOpen === 'function') vehicleNormalsOpen(gltf.scene);
            gltf.scene.updateMatrixWorld(true);
            if (by) vehicleBudgetClose(gltf.scene, by);
          } catch (e) { console.warn('la vehicle', file, e); }
          rec.scene = gltf.scene;
          resolve(rec.scene);
        }, undefined, () => {
          rec.failed = true;
          resolve(null);
        });
      });
      return rec.promise;
    }
function laIsLive(o) {
      let cur = o;
      while (cur && cur.parent) cur = cur.parent;
      if (!cur || cur === o) return false;
      if (typeof scene !== 'undefined' && cur === scene) return true;
      if (typeof laWorld !== 'undefined' && laWorld && cur === laWorld.group) return true;
      return false;
    }
function laDisposeTempShell(shell, preserveMats) {
      if (!shell) return;
      if (shell.parent) shell.parent.remove(shell);
      const keep = preserveMats ? new Set(preserveMats) : null;
      shell.traverse(o => {
        if (!o.isMesh) return;
        if (o.geometry && o.geometry.dispose) o.geometry.dispose();
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        ms.forEach(m => { if (m && m.userData && m.userData.laNoShare && (!keep || !keep.has(m)) && m.dispose) m.dispose(); });
      });
    }
const laVehicleScaled = new WeakMap();   // a template's geometry -> itself in the town's units
// own: a Map kept by one vehicle, so that its body, wheels and lamps share their materials
function laCloneVehicleGlb(root, nodeName, scale, matMap, own = new Map()) {
      const src = root && (nodeName ? root.getObjectByName(nodeName) : root);
      if (!src) return null;
      const clone = src.clone(true);
      clone.position.set(0, 0, 0);
      clone.rotation.set(0, 0, 0);
      clone.scale.setScalar(1);
      clone.userData.laKeep = true;
      clone.userData.realModel = true;
      clone.traverse(o => {
        if (o !== clone && o.position) o.position.multiplyScalar(scale);
        if (!o.isMesh) return;
        const from = o.geometry, had = from && laVehicleScaled.get(from);
        if (had) o.geometry = had;
        else if (o.geometry && o.geometry.clone) {
          const lists = typeof vehicleLists !== 'undefined' ? vehicleLists.get(from) : null;
          o.geometry = o.geometry.clone();
          if (lists) { o.geometry.setIndex(lists.near); vehicleLists.set(o.geometry, { ...lists, unit: scale * 0.75 }); }   // (a plainer list a little sooner: half a dot astray at most)
          laVehicleScaled.set(from, o.geometry);
          if (scale !== 1 && typeof o.geometry.scale === 'function') {
            o.geometry.scale(scale, scale, scale);
            if (typeof o.geometry.computeBoundingBox === 'function') o.geometry.computeBoundingBox();
            if (typeof o.geometry.computeBoundingSphere === 'function') o.geometry.computeBoundingSphere();
          }
        }
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.castLocked = true;
        o.userData.laKeep = true;
        o.userData.realModel = true;
        const bind = m => {
          if (m && matMap && matMap[m.name]) return matMap[m.name];
          if (own.has(m)) return own.get(m);
          const cm = m ? m.clone() : new THREE.MeshStandardMaterial({ color: 0x333333 });
          if (typeof matchRendererEncoding === 'function') matchRendererEncoding(cm);
          if (cm.metalness > 0.3 && !cm.envMap && typeof materialReflections === 'function') {
            cm.envMap = materialReflections();
            cm.envMapIntensity = 1;
          }
          own.set(m, cm);
          return cm;
        };
        o.material = Array.isArray(o.material) ? o.material.map(bind) : bind(o.material);
      });
      if (typeof vehicleBudgetDress === 'function' && typeof vehicleShadows !== 'undefined' && vehicleShadows.has(src)) {
        vehicleBudgetDress(src, clone);
        clone.children.forEach(o => { if (o.keloShadow) { o.scale.setScalar(scale); o.userData.laKeep = true; } });
      }
      if (typeof laOnLayers === 'function') laOnLayers(clone);
      return clone;
    }
// The file's wheels on a vehicle's own axles, all of them in one draw and one shadow: spots [{ to: what turns, or stands there, side: 1 right, -1 left,
// gone: [drawn parts that go] }]. What turns stays an empty place under the vehicle g; where it stands is asked before every picture.
function laGlbWheels(g, root, scale, own, spots) {
      const one = laCloneVehicleGlb(root, 'Wheel', scale, null, own); if (!one) return false;
      const rest = laJoinRest(one, root, 'Wheel', [], null), S = vehicleShadowsOf(root.getObjectByName('Wheel'), scale), n = spots.length;
      spots.forEach(p => p.gone.forEach(m => { if (m.parent) m.parent.remove(m); if (m.geometry) m.geometry.dispose(); }));
      const w = new THREE.InstancedMesh(rest.geometry, rest.material, n), all = [w];
      Object.assign(w.userData, { laKeep: true, realModel: true, castLocked: true });
      w.receiveShadow = true; w.castShadow = !S; w.onBeforeRender = vehicleDrawBefore; w.onAfterRender = vehicleDrawAfter;
      if (S) {
        const m = new THREE.InstancedMesh(S.geometry, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), n);
        m.instanceMatrix = w.instanceMatrix; m.name = 'shadow'; m.castShadow = true; m.receiveShadow = false; m.raycast = () => {}; m.layers = new KeloVehicleShadowLayers(m);
        m.onBeforeShadow = (r, o, cam, sun, q) => { q.index = S.lists[Math.min(2, (w.keloList || 0) + (typeof graphicsLevel !== 'undefined' && graphicsLevel === 'fast' ? 1 : 0))]; };
        m.onAfterShadow = (r, o, cam, sun, q) => { q.index = S.lists[0]; };
        Object.assign(m.userData, { vehicleShadow: true, castLocked: true, realModel: true, sharedGeometry: true, solidPass: true, laKeep: true }); all.push(m);
      }
      const half = new THREE.Matrix4().makeRotationY(Math.PI), M = new THREE.Matrix4(); let was = null;
      const put = () => {
        const now = spots.reduce((q, p) => q * 1.7 + p.to.rotation.z + p.to.rotation.y * 3 + (p.to.parent === g ? 0 : p.to.parent.rotation.y * 5), 0); if (now === was) return; was = now;
        spots.forEach((p, i) => {
          M.identity(); if (p.side < 0) M.copy(half);
          for (let q = p.to; q && q !== g; q = q.parent) { q.updateMatrix(); M.premultiply(q.matrix); }
          w.setMatrixAt(i, M);
        });
        w.instanceMatrix.needsUpdate = true;
      };
      const up = w.updateMatrixWorld; w.updateMatrixWorld = function (force) { put(); up.call(this, force); };
      put(); all.forEach(m => { m.computeBoundingSphere(); m.computeBoundingBox(); if (m !== w) m.updateMatrixWorld = up; g.add(m); });
      if (typeof laOnLayers === 'function') laOnLayers(w);
      return true;
    }
const laWheelShade = new WeakMap();   // a file's wheel -> its shadow's shape in the town's units
function vehicleShadowsOf(node, scale) {
      const S = typeof vehicleShadows !== 'undefined' && vehicleShadows.get(node); if (!S) return null;
      if (!laWheelShade.has(node)) {
        const q = S.geometry.clone().scale(scale, scale, scale); q.setIndex(S.lists[0]); q.computeBoundingBox(); q.computeBoundingSphere();
        laWheelShade.set(node, { geometry: q, lists: S.lists });
      }
      return laWheelShade.get(node);
    }
// Whatever of a vehicle is not its paint (glass, chrome, trim, lamps, plates) in one draw: colour, metal, gloss and glow stand at the corners, the same
// numbers the pieces' own materials had. brake: the vehicle's brake lamp material, whose emissiveIntensity its driver sets; its glow is read from there.
const laRestCache = new WeakMap();   // a file's scene -> { part: geometry }
function laRestMaterial(brake) {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1 });
      m.userData.laNoShare = true; if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m);   // (the corners' colours are linear)
      const head = laCarMats().head, glow = { value: head.emissive.clone().convertSRGBToLinear().multiplyScalar(head.emissiveIntensity) }, stop = { get value() { return brake ? brake.emissiveIntensity : 0; } };
      m.onBeforeCompile = sh => {
        sh.uniforms.laGlow = glow; sh.uniforms.laStop = stop;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 laMade;\nvarying vec4 vLaMade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLaMade = laMade;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLaMade;\nuniform vec3 laGlow;\nuniform float laStop;')
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vLaMade.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLaMade.x;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += laGlow * vLaMade.z + vec3(laStop * vLaMade.w, 0.0, 0.0);');
      };
      m.customProgramCacheKey = () => 'laRest';
      return m;
    }
function laJoinRest(clone, root, nodeName, keep, brake) {
      const parts = []; clone.traverse(o => { if (o.isMesh && !o.keloShadow && !Array.isArray(o.material) && !keep.includes(o.material)) parts.push(o); });
      if (!parts.length) return null;
      let had = laRestCache.get(root); if (!had) laRestCache.set(root, had = {});
      if (!had[nodeName]) {
        const head = laCarMats().head;
        had[nodeName] = laJoinGeos(parts.map(o => {
          const m = o.material, L = vehicleLists.get(o.geometry), ix = o.geometry.index;
          const g = o.geometry.clone(); o.updateMatrix(); g.applyMatrix4(o.matrix);
          return { g, rgb: (m.defines && 'KELO_LINEAR_COLORS' in m.defines ? m.color : m.color.clone().convertSRGBToLinear()).toArray(), at: m.vertexColors ? g.attributes.color : null, lists: L && L.picture ? L.picture.map(x => x.array) : Array(5).fill(ix.array), made: [m.metalness, m.roughness, m === head ? 1 : 0, m === brake ? 1 : 0] };
        }));
        vehicleLists.set(had[nodeName], { near: had[nodeName].lists[0], far: had[nodeName].lists.slice(2), picture: had[nodeName].lists, unit: vehicleLists.get(parts[0].geometry) ? vehicleLists.get(parts[0].geometry).unit : 1, ...(nodeName === 'Wheel' ? { dots: laRowDots } : {}) });
        delete had[nodeName].lists;
      }
      const o = new THREE.Mesh(had[nodeName], laRestMaterial(brake)), like = parts[0];
      o.name = nodeName + '_all'; o.castShadow = like.castShadow; o.receiveShadow = true; Object.assign(o.userData, like.userData);
      o.onBeforeRender = vehicleDrawBefore; o.onAfterRender = vehicleDrawAfter;
      parts.forEach(q => q.parent.remove(q)); clone.add(o);
      if (typeof laOnLayers === 'function') laOnLayers(o);
      return o;
    }
// (a row's shadows: the list the picture has, one plainer)
function laRowShadowBefore(r, o, cam, sun, g) { const L = vehicleLists.get(g); if (L) g.index = L.picture[Math.min(3, (this.keloList || 0) + 1)]; }
function laRowShadowAfter(r, o, cam, sun, g) { const L = vehicleLists.get(g); if (L) g.index = L.near; }
// Screen dots a unit of the nearest one of many (an InstancedMesh) for this camera
const _laRow = new THREE.Vector3(), _laCam = new THREE.Vector3();
function laRowDots(r, o, cam) {
      if (!cam.isPerspectiveCamera) return vehicleDots(r, o, cam);
      const M = o.instanceMatrix.array, g = o.geometry; _laCam.setFromMatrixPosition(cam.matrixWorld); let near = 1e9;
      for (let i = 0; i < o.count; i++) near = Math.min(near, _laRow.set(M[i * 16 + 12], M[i * 16 + 13], M[i * 16 + 14]).applyMatrix4(o.matrixWorld).distanceToSquared(_laCam));
      return vehicleDotsAt(r, cam, Math.sqrt(near) - g.boundingSphere.radius - g.boundingSphere.center.length());
    }
function laGlbNodeToSingleGeo(root, nodeName, scale) {
      const node = root && root.getObjectByName(nodeName);
      if (!node) return null;
      const parts = [], shades = [], lists = [];
      node.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(node.matrixWorld).invert();
      const rel = new THREE.Matrix4();
      node.traverse(o => {
        if (!o.isMesh || !o.geometry) return;
        const g = o.geometry.clone(), L = typeof vehicleLists !== 'undefined' ? vehicleLists.get(o.geometry) : null, all = L && L.picture ? L.picture.map(x => x.array) : null;
        const own = o.geometry.index ? o.geometry.index.array : Uint32Array.from({ length: o.geometry.attributes.position.count }, (_, i) => i); lists.push(all || [own, own, own, own, own]);
        rel.multiplyMatrices(inv, o.matrixWorld);
        g.applyMatrix4(rel);
        g.scale(scale, scale, scale);
        if (!g.attributes.normal) g.computeVertexNormals();
        else g.normalizeNormals();
        // (each piece keeps its material's colour at its corners: many materials, one draw)
        const m = o.material && !Array.isArray(o.material) && o.material.clone ? o.material.clone() : null; if (m && typeof matchRendererEncoding === 'function') matchRendererEncoding(m);
        shades.push({ rgb: m && m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1], at: g.attributes.color || null, made: m ? [m.metalness, m.roughness, 0, 0] : [0, 0.6, 0, 0] });
        parts.push(g);
      });
      if (!parts.length) return null;
      const out = laJoinGeos(parts.map((g, k) => ({ g, rgb: shades[k].rgb, at: shades[k].at, lists: lists[k], made: shades[k].made })));
      // (the nearest car of a row decides for all, so it may stray half a dot, laRowDots)
      if (typeof vehicleLists !== 'undefined') vehicleLists.set(out, { near: out.lists[0], far: out.lists.slice(2), picture: out.lists, unit: scale * 0.7, dots: laRowDots });
      delete out.lists;
      return out;
    }
// Shapes become one, each keeping its colour (and made: metal, gloss, headlamp's glow, brake lamp's) at its corners; .lists: one list of triangles
// for each size on the screen, as the files have them
function laJoinGeos(P) {
      const total = P.reduce((n, p) => n + p.g.attributes.position.count, 0), made = !!P[0].made;
      const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), col = new Float32Array(total * 3), how = made ? new Float32Array(total * 4) : null, starts = [];
      let off = 0;
      P.forEach(({ g, rgb, at, made: q }) => {
        const n = g.attributes.position.count; starts.push(off);
        for (let i = 0, k = off * 3; i < n; i++, k += 3) { col[k] = rgb[0] * (at ? at.getX(i) : 1); col[k + 1] = rgb[1] * (at ? at.getY(i) : 1); col[k + 2] = rgb[2] * (at ? at.getZ(i) : 1); if (q) how.set(q, (off + i) * 4); }
        pos.set(g.attributes.position.array, off * 3); nrm.set(g.attributes.normal.array, off * 3); off += n;
        g.dispose();
      });
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      out.setAttribute('color', new THREE.BufferAttribute(col, 3));   // (read only by a material with vertexColors)
      if (how) out.setAttribute('laMade', new THREE.BufferAttribute(how, 4));
      out.lists = [0, 1, 2, 3, 4].map(k => { const n = P.reduce((q, p) => q + p.lists[k].length, 0), ix = total < 65535 ? new Uint16Array(n) : new Uint32Array(n); let at = 0; P.forEach((p, q) => { for (const v of p.lists[k]) ix[at++] = v + starts[q]; }); return new THREE.BufferAttribute(ix, 1); });
      out.setIndex(out.lists[0]);
      out.computeBoundingSphere();
      out.computeBoundingBox();
      return out;
    }

// A car for the street, the lots and the showroom: a sedan (or { pickup: true }), real size, length along x.
// userData.rig: { wheels, steer, brakeMat, sigL, sigR } for whatever drives it; userData.len its length.
function laCarModel(color, opts = {}) {
      const g = new THREE.Group(), s = opts.pickup ? LA_CAR_SPECS.pickup : LA_CAR_SPECS.sedan, shared = laCarMats();
      const mats = { ...shared, body: laCarPaint(color) };
      const shell = new THREE.Group();
      shell.userData.laKeep = true;
      laCarBody(shell, mats, s);
      if (opts.pickup) {
        // crew cab, and the bed behind it (its floor at the belt, sides 0.55 m)
        const { W, belt, roof, bonnetX, bootX, L } = s, hw = W / 2, h = roof - belt;
        [[0.7, 0.2], [bootX + 0.15, 0.3]].forEach(([x, w]) => [-1, 1].forEach(sd => laBox(shell, w, h, 0.1, mats.trim, x, (belt + roof) / 2, sd * (hw - 0.06))));
        [-1, 1].forEach(sd => laBox(shell, 0.14, Math.hypot(0.7, h), 0.1, mats.trim, bonnetX + 0.25, belt + h / 2, sd * (hw - 0.06), { rz: Math.atan2(0.7, h) }));
        [-1, 1].forEach(sd => laBox(shell, bonnetX - 0.1 - bootX, h - 0.12, 0.04, mats.glass, (bonnetX - 0.1 + bootX) / 2, (belt + roof) / 2, sd * (hw - 0.05), { shadow: false }));
        const ws = Math.hypot(0.7, h); laBox(shell, 0.06, ws, W - 0.2, mats.glass, bonnetX + 0.25, belt + h / 2, 0, { rz: Math.atan2(0.7, h), shadow: false });
        laBox(shell, 0.08, h - 0.1, W - 0.1, mats.body, bootX, (belt + roof) / 2, 0);
        laBox(shell, bonnetX - 0.1 - bootX, 0.12, W - 0.1, mats.body, (bonnetX - 0.1 + bootX) / 2, roof - 0.06, 0);
        laBox(shell, bootX + L / 2 - 0.2, 0.88, 0.1, mats.body, (bootX - L / 2) / 2, belt + 0.44 - 0.25, -hw + 0.05);
        laBox(shell, bootX + L / 2 - 0.2, 0.88, 0.1, mats.body, (bootX - L / 2) / 2, belt + 0.44 - 0.25, hw - 0.05);
        laBox(shell, 0.1, 0.88, W, mats.body, -L / 2 + 0.05, belt + 0.19, 0);
        laBox(shell, h + 0.3, 0.06, W - 0.4, mats.trim, -L / 2 + 2.4, s.boot + 0.03, 0);
      } else {
        laCarCabin(shell, mats, s);
        // (inside: dark seats and dash, seen through the tinted glass)
        laBox(shell, s.bonnetX - s.bootX - 1.4, 0.55, s.W - 0.5, mats.trim, (s.bonnetX + s.bootX) / 2, s.belt + 0.05, 0, { shadow: false });
      }
      laMergeStatic(shell);
      g.add(shell);
      const brakeMat = new THREE.MeshStandardMaterial({ color: 0xc81414, emissive: 0xff0000, emissiveIntensity: 0.3, roughness: 0.3 });
      const lamps = laCarLamps(g, mats, s, brakeMat);
      const wh = laCarWheels(g, mats, s);
      g.userData.len = s.L;
      g.userData.rig = { wheels: wh.wheels, steer: wh.steer, brakeMat, sigL: lamps.sigL, sigR: lamps.sigR, wheelR: s.R, axle: s.ax };
      const file = opts.pickup ? 'pickup.glb' : 'sedan.glb';
      laLoadVehicleGlb(file).then(root => {
        if (!root || !laIsLive(g) || !shell.parent) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6;
        const own = new Map(), mesh = laCloneVehicleGlb(root, 'Body', U, { CarPaint: mats.body, HeadLamp: mats.head, BrakeLamp: brakeMat }, own);
        if (!mesh) return;
        laDisposeTempShell(shell, [mats.body]);
        laJoinRest(mesh, root, 'Body', [mats.body], brakeMat);
        g.add(mesh);
        laGlbWheels(g, root, U, own, wh.wheels.map((spin, i) => ({ to: spin, side: i % 2 ? 1 : -1, gone: spin.children.slice() })));
        // the indicators at the lamps' corners: the same lists the driver blinks
        const sig = ['Sig_L', 'Sig_R'].map(n => laCloneVehicleGlb(root, n, U, { SigLamp: laCarSigMat }, own));
        if (sig[0] && sig[1]) {
          lamps.boxes.forEach(b => { if (b.parent) b.parent.remove(b); b.geometry.dispose(); });
          [lamps.sigL, lamps.sigR].forEach((list, i) => { const on = list.length > 0 && list[0].visible; list.length = 0; list.push(sig[i]); sig[i].visible = on; g.add(sig[i]); });
        }
        g.userData.blenderModel = file;
      });
      return g;
    }

// Wheels that do not turn: an axle's end where each drawn tyre is
function laStandingWheels(g, tyres) {
      return tyres.map(([t, side]) => { const to = new THREE.Group(); to.position.copy(t.position); to.userData.laKeep = true; g.add(to); return { to, side, gone: [t] }; });
    }

// A city bus (a 40 ft low-floor bus, e.g. New Flyer Xcelsior: 12.2 m long, 2.6 m wide, 3.2 m high, 1.0 m
// wheels, 2.5 m front overhang), length along x, its doors on the right (+z, the kerb side), weathered paint
function laBusModel(color = 0xf8fafc, stripe = 0x1d4ed8) {
      const g = new THREE.Group(), M = laCarMats(), paint = laCarPaint(color), band = laCarPaint(stripe);
      const L = 19.5, W = 4.14, H = 5.1, cl = 0.45, R = 0.8, hw = W / 2, fx = L / 2 - 4.0, rx = -L / 2 + 5.2;
      const shell = new THREE.Group();
      shell.userData.laKeep = true;
      laBox(shell, L, H - cl - 0.2, W, paint, 0, cl + (H - cl - 0.2) / 2, 0);                        // body
      laBox(shell, L - 1.0, 0.2, W - 0.3, paint, -0.3, H - 0.1, 0);                                  // roof
      laBox(shell, 3.0, 0.6, 2.2, M.rim, -3.5, H + 0.3, 0);                                         // roof cooling unit
      laBox(shell, L + 0.02, 0.45, W + 0.02, band, 0, 1.4, 0);                                       // the stripe
      [-1, 1].forEach(sd => laBox(shell, L - 1.6, 1.75, 0.04, M.glass, -0.3, 3.45, sd * (hw + 0.01), { shadow: false }));
      laBox(shell, 0.04, 2.2, W - 0.4, M.glass, L / 2 + 0.01, 3.2, 0, { shadow: false });             // windscreen
      laBox(shell, 0.04, 0.5, 2.4, M.head, L / 2 + 0.02, 4.6, 0, { shadow: false });                // route sign
      // two doors on the kerb side: front (behind the front wheels' overhang) and middle
      [[L / 2 - 1.6, 2.0], [-0.6, 2.0]].forEach(([x, w]) => laBox(shell, w, 3.5, 0.05, M.glass, x, cl + 1.75, hw + 0.03, { shadow: false }));
      [-1, 1].forEach(sd => { laBox(shell, 0.06, 0.3, 0.6, M.head, L / 2 + 0.02, 1.1, sd * (hw - 0.5), { shadow: false }); laBox(shell, 0.06, 0.4, 0.4, M.trim, -L / 2 - 0.02, 1.2, sd * (hw - 0.5), { shadow: false }); });
      g.add(shell);
      const tyres = [];
      [[fx, R], [rx, R]].forEach(([x, r]) => [-1, 1].forEach(sd => {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.5, 18), M.tyre); t.rotation.x = Math.PI / 2; t.position.set(x, r, sd * (hw - 0.35)); t.castShadow = true; t.userData.laKeep = true; g.add(t); tyres.push([t, sd]);
      }));
      g.userData.len = L; g.userData.w = W; g.userData.h = H;
      laLoadVehicleGlb('city-bus.glb').then(root => {
        if (!root || !laIsLive(g) || !shell.parent) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6;
        const own = new Map(), mesh = laCloneVehicleGlb(root, 'Body', U, { BusPaint: paint, BusStripe: band, BusHead: M.head, BusSign: M.head }, own);
        if (!mesh) return;
        laDisposeTempShell(shell, [paint, band]);
        laJoinRest(mesh, root, 'Body', [paint, band], null);
        g.add(mesh);
        laGlbWheels(g, root, U, own, laStandingWheels(g, tyres));
        g.userData.blenderModel = 'city-bus.glb';
      });
      return g;
    }

// A food truck (a step van with a kitchen body, e.g. a 20 ft / 6.1 m one: 6.1 m long, 2.4 m wide, 3.2 m high,
// 0.8 m wheels on a 3.7 m wheelbase), length along x, the serving window on its left (-z). glow: the window's
// lit material. Paint weathered like the cars.
// (the park's three trucks: their awnings, the same shape in three colours, are one drawing, and so are their lit walls)
function laTruckRow(W, mesh, mats) {
      const R = W.truckRow = W.truckRow || []; R.push(mats.map(m => { let o = null; mesh.traverse(q => { if (q.isMesh && q.material === m) o = q; }); return o; }));
      if (R.length < 3 || !W.group) return;
      W.group.updateWorldMatrix(true, true); const back = W.group.matrixWorld.clone().invert(), at = new THREE.Matrix4();
      mats.forEach((m, k) => {
        const list = R.map(r => r[k]).filter(Boolean); if (list.length < 3 || list.some(o => o.geometry !== list[0].geometry)) return;
        const own = list.some(o => o.material !== list[0].material), mat = own ? list[0].material.clone() : list[0].material; if (own) mat.color.set(0xffffff);
        const row = new THREE.InstancedMesh(list[0].geometry, mat, list.length); row.name = 'la-truck-row'; row.userData.laKeep = row.userData.realModel = true; row.castShadow = list[0].castShadow; row.receiveShadow = true; row.layers.mask = list[0].layers.mask;
        list.forEach((o, i) => { row.setMatrixAt(i, at.multiplyMatrices(back, o.matrixWorld)); if (own) row.setColorAt(i, o.material.color); o.parent.remove(o); });
        row.instanceMatrix.needsUpdate = true; row.computeBoundingSphere(); W.group.add(row);
      });
    }
// (the lamp over its hatch, from end to end, in units of the truck: tools/blender/la-vehicles/foodtruck.py)
const LA_TRUCK_LAMP = [[-1.85 * 1.6, 2.48 * 1.6, -1.125 * 1.6], [-0.15 * 1.6, 2.48 * 1.6, -1.125 * 1.6]];
function laFoodTruckModel(color, glow, world = null) {
      const g = new THREE.Group(), M = laCarMats(), paint = laCarPaint(color), white = laCarPaint(0xf1f5f9), cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
      cloth.userData.laNoShare = true; cloth.userData.finish = 'canvas';
      const L = 9.76, W = 3.84, H = 5.12, cl = 0.4, R = 0.64, hw = W / 2;
      const shell = new THREE.Group();
      shell.userData.laKeep = true;
      laBox(shell, 6.6, H - 0.7, W, paint, -1.58, 0.7 + (H - 0.7) / 2, 0);                       // the kitchen box
      laBox(shell, 3.0, 2.7, W - 0.1, white, 3.3, 0.7 + 1.35, 0);                                // the cab
      laBox(shell, 0.06, 1.0, W - 0.3, M.glass, 4.81, 2.85, 0, { shadow: false });              // windscreen
      [-1, 1].forEach(sd => laBox(shell, 1.4, 0.9, 0.04, M.glass, 3.6, 2.8, sd * (hw - 0.03), { shadow: false }));
      laBox(shell, 0.3, 0.45, W, M.trim, L / 2 - 0.12, 0.85, 0);                               // bumper
      laBox(shell, L - 0.6, 0.3, W - 1.0, M.trim, 0, cl + 0.15, 0);                             // chassis
      laBox(shell, 3.6, 1.3, 0.05, glow, -1.6, 3.2, -hw - 0.02, { shadow: false });              // serving window
      laBox(shell, 3.8, 0.08, 0.5, M.trim, -1.6, 2.5, -hw - 0.25);                               // counter shelf
      laBox(shell, 4.0, 0.08, 1.4, paint, -1.6, 4.2, -hw - 0.6, { rz: 0, rx: -0.3 });           // awning
      laBox(shell, 1.3, 0.45, 1.1, M.rim, -1.6, H + 0.22, 0);                                    // roof vent
      laBox(shell, 0.06, 0.25, 0.5, M.head, L / 2 + 0.01, 1.2, -1.3, { shadow: false }); laBox(shell, 0.06, 0.25, 0.5, M.head, L / 2 + 0.01, 1.2, 1.3, { shadow: false });
      g.add(shell);
      const tyres = [];
      [[3.3, R], [-2.6, R]].forEach(([x, r]) => [-1, 1].forEach(sd => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4, 16), M.tyre); w.rotation.x = Math.PI / 2; w.position.set(x, r, sd * (hw - 0.3)); w.castShadow = true; w.userData.laKeep = true; g.add(w); tyres.push([w, sd]);
      }));
      g.userData.len = L; g.userData.w = W; g.userData.h = H;
      laLoadVehicleGlb('food-truck.glb').then(root => {
        if (!root || !laIsLive(g) || !shell.parent) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6;
        const own = new Map(), mesh = laCloneVehicleGlb(root, 'Body', U, { TruckPaint: paint, TruckCab: white, ServingGlow: glow, TruckHead: M.head, TruckCloth: cloth }, own);
        if (!mesh) return;
        laDisposeTempShell(shell, [paint, white, glow]);
        const rest = laJoinRest(mesh, root, 'Body', [paint, white, glow, cloth], null);
        if (rest && world && typeof laHatchLight === 'function') laHatchLight(world, rest.material, [{ g, a: LA_TRUCK_LAMP[0], b: LA_TRUCK_LAMP[1] }], LA_HATCH.truck);
        g.add(mesh);
        if (world) laTruckRow(world, mesh, [cloth, glow]);
        laGlbWheels(g, root, U, own, laStandingWheels(g, tyres));
        g.userData.blenderModel = 'food-truck.glb';
      });
      return g;
    }

// Rows of parked cars as instanced meshes (body, cabin, and separate front/rear wheel meshes), many colours
function laParkedCars(W, spots, group) {
      if (!spots.length) return;
      const cols = [0xf8fafc, 0x111827, 0x9ca3af, 0x1d4ed8, 0xb91c1c, 0x6b7280, 0xe5e7eb, 0x065f46];
      // (the sedan's size, LA_CAR_SPECS.sedan: the body above its 0.15 m clearance, the glass house, wheels inside the body)
      const S = LA_CAR_SPECS.sedan;
      const bodyGeo = new THREE.BoxGeometry(S.L, S.belt - S.cl - 0.08, S.W).translate(0, (S.belt + S.cl + 0.08) / 2, 0);
      const cabGeo = new THREE.BoxGeometry(S.bonnetX - S.bootX - 0.2, S.roof - S.belt, S.W - 0.2).translate((S.bonnetX + S.bootX) / 2, (S.belt + S.roof) / 2, 0);
      const wheelGeo = new THREE.CylinderGeometry(S.R, S.R, 0.36, 12);
      wheelGeo.rotateX(Math.PI / 2);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.8 });
      const mats = cols.map(c => laCarPaint(c));
      const cab = new THREE.InstancedMesh(cabGeo, new THREE.MeshStandardMaterial({ color: 0x1d2a36, roughness: 0.1, metalness: 0.4 }), spots.length);
      const frontWheels = new THREE.InstancedMesh(wheelGeo, wheelMat, spots.length * 2);
      const rearWheels = new THREE.InstancedMesh(wheelGeo, wheelMat, spots.length * 2);
      const per = mats.map(() => []);
      spots.forEach((s, i) => per[i % mats.length].push(s));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), left = new THREE.Quaternion(), v = new THREE.Vector3(), wv = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
      spots.forEach((s, i) => {
        const y = s.y || 0.1;
        q.setFromAxisAngle(up, s.r); left.setFromAxisAngle(up, s.r + Math.PI);   // (a left wheel's face looks the other way)
        m4.compose(v.set(s.x, y, s.z), q, sc);
        cab.setMatrixAt(i, m4);
        [-(S.W / 2 - 0.26), S.W / 2 - 0.26].forEach((wz, wi) => {
          wv.set(S.ax, S.R, wz).applyQuaternion(q).add(v);
          m4.compose(wv, wi ? q : left, sc);
          frontWheels.setMatrixAt(i * 2 + wi, m4);
          wv.set(-S.ax, S.R, wz).applyQuaternion(q).add(v);
          m4.compose(wv, wi ? q : left, sc);
          rearWheels.setMatrixAt(i * 2 + wi, m4);
        });
      });
      const bodyMeshes = [];
      per.forEach((list, k) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(bodyGeo, mats[k], list.length);
        list.forEach((s, i) => { q.setFromAxisAngle(up, s.r); m4.compose(v.set(s.x, s.y || 0.1, s.z), q, sc); im.setMatrixAt(i, m4); });
        im.instanceMatrix.needsUpdate = true;
        if (typeof im.computeBoundingSphere === 'function') im.computeBoundingSphere();
        if (typeof im.computeBoundingBox === 'function') im.computeBoundingBox();
        im.castShadow = true; im.receiveShadow = true; im.userData.laKeep = true;
        group.add(im);
        bodyMeshes.push(im);
      });
      [cab, frontWheels, rearWheels].forEach(m => {
        m.instanceMatrix.needsUpdate = true;
        if (typeof m.computeBoundingSphere === 'function') m.computeBoundingSphere();
        if (typeof m.computeBoundingBox === 'function') m.computeBoundingBox();
        m.castShadow = true; m.userData.laKeep = true;
        group.add(m);
      });
      // Upgrade parked cars asynchronously to sculpted curved sedan geometry (zero extra draw calls!)
      laLoadVehicleGlb('parked-sedan.glb').then(root => {
        if (!root || !laIsLive(cab)) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6;
        const sculptedBody = laGlbNodeToSingleGeo(root, 'Body', U);
        const sculptedCab = laGlbNodeToSingleGeo(root, 'Cabin', U);
        if (!sculptedBody || !sculptedCab) {
          if (sculptedBody) sculptedBody.dispose();
          if (sculptedCab) sculptedCab.dispose();
          return;
        }
        bodyMeshes.forEach(im => {
          im.geometry = sculptedBody;
          if (typeof im.computeBoundingSphere === 'function') im.computeBoundingSphere();
          if (typeof im.computeBoundingBox === 'function') im.computeBoundingBox();
          im.userData.blenderModel = 'parked-sedan.glb';
        });
        cab.geometry = sculptedCab;
        if (typeof cab.computeBoundingSphere === 'function') cab.computeBoundingSphere();
        if (typeof cab.computeBoundingBox === 'function') cab.computeBoundingBox();
        cab.userData.blenderModel = 'parked-sedan.glb';
        if (typeof vehicleDrawBefore === 'function') [...bodyMeshes, cab, frontWheels, rearWheels].forEach(m => { m.onBeforeRender = vehicleDrawBefore; m.onAfterRender = vehicleDrawAfter; m.onBeforeShadow = laRowShadowBefore; m.onAfterShadow = laRowShadowAfter; });
        // (a car is open underneath and in its wheel wells: both sides of its skin throw the shadow, or it falls apart into slivers)
        mats.forEach(m => { m.shadowSide = THREE.DoubleSide; });
        // (glass, trim, lamps and rims by the colours at their corners; still the same four kinds of draws)
        const rims = laGlbNodeToSingleGeo(root, 'Wheel', U);
        if (rims) {
          cab.material.dispose(); wheelMat.dispose();
          cab.material = laRestMaterial(null); frontWheels.material = rearWheels.material = laRestMaterial(null);   // (glass, chrome and rubber as on the cars that drive)
          [cab, frontWheels].forEach(m => { m.material.shadowSide = THREE.DoubleSide; });
          [frontWheels, rearWheels].forEach(m => { m.geometry = rims; if (typeof m.computeBoundingSphere === 'function') m.computeBoundingSphere(); if (typeof m.computeBoundingBox === 'function') m.computeBoundingBox(); });
          wheelGeo.dispose();
        }
        bodyGeo.dispose();
        cabGeo.dispose();
      });
    }

function* laBuildMotors(W) {
      const M = laMaterials(), Fr = laMotorsFrame(W), g = new THREE.Group();
      g.name = 'la-motors';
      g.position.set(Fr.x0, 0, Fr.z0);
      const w = Fr.w, d = Fr.d;
      const glass = new THREE.MeshStandardMaterial({ color: 0x9cc3dc, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
      const white = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.5 }), blue = new THREE.MeshStandardMaterial({ color: 0x1e4f8a, roughness: 0.45, metalness: 0.2 });
      const pink = new THREE.MeshStandardMaterial({ color: 0xe9c7b8, roughness: 0.8 }), epoxy = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.35 });
      const F = LA_CURB + 0.06;
      yield;
      // site paving and the fence round the inventory lot
      laBox(g, w, 0.1, d, M.asphalt, w / 2, 0.05, d / 2, { shadow: false });
      laBox(g, 32, 0.12, 28, laFloor('paving', { color: 0xc8aa9c }, Fr.x0, Fr.z0 + 1), 16, 0.07, 15, { shadow: false });
      const fence = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.6, metalness: 0.5 });
      [[2, 58, 102, 58], [2, 58, 2, d - 0.5], [2, d - 0.5, 102, d - 0.5], [102, 58, 102, d - 0.5]].forEach(([ax, az, bx, bz]) => { const l = Math.hypot(bx - ax, bz - az); laBox(g, ax === bx ? 0.08 : l, 3.2, ax === bx ? l : 0.08, fence, (ax + bx) / 2, 1.6, (az + bz) / 2, { shadow: false }); });
      yield;
      // The building: showroom (glass, west), sales and admin offices, service reception (east); the
      // service workshop behind
      const B = { x0: 30, x1: 112, z0: 3, z1: 28 }, S = { x0: 8, x1: 112, z0: 28, z1: 54 }, H = 7.5, HS = 8.8;
      yield;
      // floors (walkable)
      laBox(g, B.x1 - B.x0, F, B.z1 - B.z0, laFloor('porcelain', { size: [0.8, 0.8], color: 0xdedfe0 }, Fr.x0 + B.x0, Fr.z0 + B.z0), (B.x0 + B.x1) / 2, F / 2, (B.z0 + B.z1) / 2, { shadow: false });
      laBox(g, S.x1 - S.x0, F, S.z1 - S.z0, laFloor('shopfloor', { color: 0x98a1a8, contrast: 0.6, rough: 0.34 }, Fr.x0 + S.x0, Fr.z0 + S.z0), (S.x0 + S.x1) / 2, F / 2, (S.z0 + S.z1) / 2, { shadow: false });
      laBox(W.floors, B.x1 - B.x0 - 0.6, 0.1, B.z1 - B.z0 - 0.6, M.proxy, Fr.x0 + (B.x0 + B.x1) / 2, F - 0.05, Fr.z0 + (B.z0 + B.z1) / 2, { shadow: false });
      yield;
      // showroom: glass on the north and west, a blue fascia band with the name
      const sx1 = 62;
      laBox(g, 0.12, H, B.z1 - B.z0, glass, B.x0, H / 2, (B.z0 + B.z1) / 2, { shadow: false });
      yield;
      // (the entrance: automatic sliding doors between x 44.0 and 48.0, standing open)
      [[B.x0, 44.0], [48.0, sx1]].forEach(([a, b]) => laBox(g, b - a, H - 0.6, 0.1, glass, (a + b) / 2, (H - 0.6) / 2, B.z0, { shadow: false }));
      for (let x = B.x0; x <= sx1 + 0.01; x += 4.0) if (x < 43.9 || x > 48.1) laBox(g, 0.18, H, 0.2, M.steel, Math.min(x, sx1), H / 2, B.z0);
      [44.0, 48.0].forEach(x => laBox(g, 0.22, H, 0.24, M.steel, x, H / 2, B.z0));
      laBox(g, 4.2, 0.5, 0.3, M.steel, 46, H - 0.6, B.z0);
      [43.2, 48.8].forEach(x => laBox(g, 1.6, 4.6, 0.06, glass, x, 2.4, B.z0 + 0.25, { shadow: false }));
      for (let z = B.z0; z <= B.z1 + 0.01; z += 4.0) laBox(g, 0.2, H, 0.18, M.steel, B.x0, H / 2, Math.min(z, B.z1));
      yield;
      // offices and reception: white walls with windows, doors on Ocean Avenue
      laBox(g, B.x1 - sx1, H, 0.3, white, (sx1 + B.x1) / 2, H / 2, B.z0 + 0.15);
      [70, 80, 90].forEach(x => { laBox(g, 4, 2.2, 0.05, glass, x, 3.4, B.z0 - 0.02, { shadow: false }); laBox(g, 4.3, 0.14, 0.14, M.steel, x, 2.25, B.z0 - 0.02); laBox(g, 4.3, 0.14, 0.14, M.steel, x, 4.55, B.z0 - 0.02); });
      yield;
      // entrance canopy over the automatic sliding doors
      laBox(g, 6.4, 0.18, 2.2, blue, 46, 4.9, B.z0 - 1.0);
      laBox(g, 0.3, H, B.z1 - B.z0, white, B.x1, H / 2, (B.z0 + B.z1) / 2);
      const roof = new THREE.Group(); roof.userData.laKeep = true;
      laBox(roof, B.x1 - B.x0 + 0.6, 0.4, B.z1 - B.z0 + 0.6, M.roof, (B.x0 + B.x1) / 2, H + 0.2, (B.z0 + B.z1) / 2);
      yield;
      // Showroom ceiling & recessed light panels live on `roof` so laShowRoomOf(shop, true) reveals the interior cleanly
      laBox(roof, sx1 - B.x0, 0.12, B.z1 - B.z0, white, (sx1 + B.x0) / 2, H - 0.06, (B.z0 + B.z1) / 2, { shadow: false });
      const litPanel = typeof laShopLampMat === 'function' ? laShopLampMat() : M.white;
      for (let lx = B.x0 + 5; lx < sx1 - 3; lx += 7.5) {
        for (let lz = B.z0 + 5; lz < B.z1 - 3; lz += 7.5) {
          laBox(roof, 2.2, 0.06, 1.4, litPanel, lx, H - 0.14, lz, { shadow: false });
        }
      }
      laBox(roof, B.x1 - B.x0, 2.0, 0.4, blue, (B.x0 + B.x1) / 2, H + 1.0, B.z0 - 0.15);
      const ledStrip = laPolNightMat(W, { color: 0x38bdf8, emissive: 0x38bdf8, on: 1.8, day: 0.25 });
      laBox(roof, B.x1 - B.x0, 0.12, 0.1, ledStrip, (B.x0 + B.x1) / 2, H + 0.05, B.z0 - 0.36, { shadow: false });
      laPolRooftopUnits(roof, B.x1 - B.x0, B.z1 - B.z0, H + 0.4, { cx: (B.x0 + B.x1) / 2, cz: (B.z0 + B.z1) / 2, count: 3, hatch: true });
      g.add(roof);
      const name = laPolSignNight(W, 'PACIFIC MOTORS', 24, 2.0, { bg: '#1e4f8a', fg: '#ffffff', on: 1.6, day: 0.3 }); name.position.set((B.x0 + B.x1) / 2 - 10, H + 1.0, B.z0 - 0.37); name.rotation.y = Math.PI; roof.add(name);
      const svc = laPolSignNight(W, 'SERVICE', 7, 1.2, { bg: '#1e4f8a', fg: '#ffffff', on: 1.4, day: 0.2 }); svc.position.set(B.x1 - 10, H + 1.0, B.z0 - 0.37); svc.rotation.y = Math.PI; roof.add(svc);
      yield;
      // interior: showroom-to-sales-office glass storefront at x = 62 (upper transom on roof so cutaway camera sees the sales counter cleanly),
      // solid partition at x = 88, and office corridor between rows
      [[B.z0 + 0.3, 13.5], [17.5, B.z1]].forEach(([az, bz]) => {
        laBox(g, 0.2, 1.0, bz - az, white, 62, 0.5, (az + bz) / 2);
        laBox(g, 0.1, 2.8, bz - az, glass, 62, 2.4, (az + bz) / 2, { shadow: false });
        laBox(g, 0.18, 0.12, bz - az, M.steel, 62, 3.8, (az + bz) / 2);
        laBox(roof, 0.1, H - 4.2, bz - az, glass, 62, 3.8 + (H - 4.2) / 2, (az + bz) / 2, { shadow: false });
        laBox(g, 0.2, H - 0.4, bz - az, white, 88, (H - 0.4) / 2, (az + bz) / 2);
      });
      [71, 80].forEach(x => laBox(g, 0.15, 3.8, 9.0, white, x, 1.9, B.z0 + 4.8));
      [71, 80].forEach(x => laBox(g, 0.15, 3.8, 9.0, white, x, 1.9, B.z1 - 4.8));
      yield;
      // office fronts on the corridor, a door into each office
      [B.z0 + 9.5, B.z1 - 9.5].forEach(z => [[62, 67.8], [69.8, 74.5], [76.5, 83.0], [85.0, 88]].forEach(([a, b]) => laBox(g, b - a, 3.8, 0.15, white, (a + b) / 2, 1.9, z)));
      yield;
      // desks and chairs in the sales offices
      const desk = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.6 });
      [[66.5, B.z0 + 4.5], [75.5, B.z0 + 4.5], [66.5, B.z1 - 4.5], [75.5, B.z1 - 4.5]].forEach(([x, z]) => { laBox(g, 3.0, 0.08, 1.4, desk, x, F + 1.14, z); laBox(g, 2.6, 1.09, 1.2, desk, x, F + 0.545, z);   /* desk top 1.18 units = 0.74 m */ intChairLA(g, x, z + (z < 15 ? 1.4 : -1.4), z < 15 ? Math.PI : 0); });
      yield;
      // conference table, manager's office
      laBox(g, 5.0, 0.08, 2.2, desk, 84, F + 1.14, B.z1 - 5);   // (its top at 0.74 m)
      yield;
      // showroom: three cars on the floor (red sedan rotating on a raised turntable), E-Mobility stand, reception desk, waiting lounge
      const turntable = new THREE.Group();
      turntable.name = 'la-motors-turntable';
      turntable.position.set(38, F, 10);
      turntable.rotation.y = 0.45;
      turntable.userData.laKeep = true;
      const plinthH = 0.16;
      laCyl(turntable, 4.35, 4.45, plinthH, white, 0, plinthH / 2, 0, 32);
      laCyl(turntable, 4.48, 4.48, 0.04, M.steel, 0, 0.02, 0, 32);
      const heroCar = laCarModel(0xb91c1c);
      heroCar.position.set(0, plinthH, 0);
      turntable.add(heroCar);
      g.add(turntable);
      if (W && Array.isArray(W.ticks)) {
        W.ticks.push((_t, dt) => { turntable.rotation.y = (turntable.rotation.y + Math.min(0.1, dt || 0.016) * 0.22) % (Math.PI * 2); });
      }
      const cars = [laCarModel(0x1d4ed8, { pickup: true }), laCarModel(0xf8fafc)];
      [[52, 23, 0], [38, 22, -0.25]].forEach(([x, z, r], i) => { cars[i].position.set(x, F, z); cars[i].rotation.y = r; g.add(cars[i]); });
      yield;
      // Showroom E-Mobility display pedestal (real-size electric bike ~1.8 m & electric scooter ~1.15 m)
      const emBaseY = F + 0.14;
      laBox(g, 3.2, 0.14, 2.8, M.concreteDark, 33.5, F + 0.07, 16.8);
      yield;
      // Electric bike on north side of pedestal (z = 16.1, wheel R = 0.54 u = 0.34 m, wheelbase 1.79 u = 1.12 m)
      const bikeMat = laCarPaint(0x0ea5e9), scootMat = laCarPaint(0xf59e0b), cm = laCarMats();
      const trackKeep = (arr, o) => { o.userData.laKeep = true; arr.push(o); return o; };
      const ebikeParts = [];
      [-0.89, 0.89].forEach(bx => trackKeep(ebikeParts, laCyl(g, 0.54, 0.54, 0.12, cm.tyre, 33.5 + bx, emBaseY + 0.54, 16.1, 14, { rx: Math.PI / 2 })));
      trackKeep(ebikeParts, laBox(g, 1.35, 0.12, 0.1, bikeMat, 33.45, emBaseY + 0.92, 16.1, { rz: 0.25 }));
      trackKeep(ebikeParts, laBox(g, 0.72, 0.2, 0.14, cm.trim, 33.55, emBaseY + 0.74, 16.1, { rz: 0.45 })); // battery pack
      trackKeep(ebikeParts, laBox(g, 0.07, 0.86, 0.07, M.steel, 33.04, emBaseY + 0.97, 16.1, { rz: 0.27 })); // seat tube & post
      trackKeep(ebikeParts, laBox(g, 0.56, 0.07, 0.07, bikeMat, 32.88, emBaseY + 0.54, 16.1));               // chainstay
      trackKeep(ebikeParts, laBox(g, 0.07, 0.58, 0.07, bikeMat, 32.81, emBaseY + 0.75, 16.1, { rz: -0.76 })); // seatstay
      trackKeep(ebikeParts, laBox(g, 0.1, 1.05, 0.1, M.steel, 34.22, emBaseY + 1.06, 16.1, { rz: 0.18 }));   // fork/stem
      trackKeep(ebikeParts, laBox(g, 0.08, 0.08, 0.82, cm.trim, 34.12, emBaseY + 1.56, 16.1));               // handlebars
      trackKeep(ebikeParts, laBox(g, 0.34, 0.08, 0.18, cm.trim, 32.92, emBaseY + 1.38, 16.1));               // saddle
      laLoadVehicleGlb('ebike.glb').then(root => {
        if (!root || !laIsLive(g) || !ebikeParts[0].parent) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6;
        const mesh = laCloneVehicleGlb(root, 'Body', U, { BikePaint: bikeMat });
        if (!mesh) return;
        mesh.position.set(33.5, emBaseY, 16.1);
        mesh.userData.blenderModel = 'ebike.glb';
        ebikeParts.forEach(p => laDisposeTempShell(p, [bikeMat]));
        g.add(mesh);
      });
      yield;
      // Electric scooter on south side of pedestal (z = 17.45, deck 1.04 u, wheels R = 0.21 u)
      const escootParts = [];
      [-0.58, 0.58].forEach(sx => trackKeep(escootParts, laCyl(g, 0.21, 0.21, 0.09, cm.tyre, 33.5 + sx, emBaseY + 0.21, 17.45, 12, { rx: Math.PI / 2 })));
      trackKeep(escootParts, laBox(g, 1.16, 0.08, 0.26, scootMat, 33.5, emBaseY + 0.28, 17.45));
      trackKeep(escootParts, laBox(g, 0.08, 1.48, 0.08, M.steel, 34.04, emBaseY + 1.0, 17.45, { rz: 0.12 }));
      trackKeep(escootParts, laBox(g, 0.07, 0.07, 0.68, cm.trim, 33.95, emBaseY + 1.72, 17.45));
      laLoadVehicleGlb('escooter.glb').then(root => {
        if (!root || !laIsLive(g) || !escootParts[0].parent) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6;
        const mesh = laCloneVehicleGlb(root, 'Body', U, { ScooterPaint: scootMat, ScooterHead: cm.head });
        if (!mesh) return;
        mesh.position.set(33.5, emBaseY, 17.45);
        mesh.userData.blenderModel = 'escooter.glb';
        escootParts.forEach(p => laDisposeTempShell(p, [scootMat]));
        g.add(mesh);
      });
      yield;
      // Grounded signboard posts & backing board bolted to the pedestal's east edge
      [-0.95, 0.95].forEach(sz => laBox(g, 0.06, 0.74, 0.06, M.steel, 35.04, F + 0.37, 16.8 + sz));
      laBox(g, 0.08, 0.46, 2.66, M.dark, 35.06, F + 0.56, 16.8);
      const emSign = laSignPlane('E-MOBILITY · BIKES & SCOOTERS', 2.6, 0.42, { bg: '#0f172a', fg: '#38bdf8' });
      emSign.position.set(35.11, F + 0.56, 16.8); emSign.rotation.y = Math.PI / 2; g.add(emSign);
      laCounter(g, 56, 8.5, 4.8, 1.4, Math.PI / 2, blue, white, 1.39);   // worktop 0.9 m over the floor (F = LA_CURB + 0.06)
      yield;
      // the waiting lounge: chairs looking at the cars
      [13, 16].forEach(z => intChairLA(g, 59, z, -Math.PI / 2));
      yield;
      // service reception counter (east)
      laCounter(g, 100, 19, 6.4, 1.4, 0, blue, white, 1.39);
      yield;
      // Service workshop: five bays, four with two-post lifts, bay 5 wash/alignment; workbench and tire
      // racks along the north wall; roll-up doors on the south
      laBox(g, S.x1 - S.x0, HS, 0.3, white, (S.x0 + S.x1) / 2, HS / 2, S.z0);
      [S.x0, S.x1].forEach(x => laBox(g, 0.3, HS, S.z1 - S.z0, white, x, HS / 2, (S.z0 + S.z1) / 2));
      const bayW = (S.x1 - S.x0) / 5;
      for (let i = 0; i <= 5; i++) laBox(g, 0.5, HS, 0.4, white, S.x0 + i * bayW, HS / 2, S.z1);
      const door = new THREE.MeshStandardMaterial({ color: 0xc7ccd3, roughness: 0.5, metalness: 0.5 });
      for (let i = 0; i < 5; i++) {
        const cx = S.x0 + (i + 0.5) * bayW;
        laBox(g, bayW - 0.5, 1.8, 0.25, door, cx, HS - 0.9, S.z1);
        for (let k = 0; k < 6; k++) laBox(g, bayW - 0.5, 0.04, 0.27, M.steel, cx, HS - 0.2 - k * 0.28, S.z1, { shadow: false });
        const bn = laSignPlane(String(i + 1), 1.1, 0.9, { bg: '#1e4f8a', fg: '#ffffff' }); bn.position.set(cx, HS - 0.6, S.z1 + 0.16); g.add(bn);
        laBox(g, bayW - 2.0, 0.02, 0.15, M.yellow, cx, F + 0.01, S.z1 - 0.8, { shadow: false });
        if (i < 4) {
          const lift = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4, metalness: 0.5 });
          const raised = i === 0;
          const bayCarY = raised ? F + 1.4 : F;
          // Raised bay 1 lift rubber pads contact the sedan's rocker sill (bayCarY + cl + 0.08) cleanly;
          // carriage stays clamped at or above workshop floor F on lowered bays
          const sill = LA_CAR_SPECS.sedan.cl + 0.08;
          const armY = raised ? bayCarY + sill - 0.12 : F + 0.10;
          const carriageY = Math.max(F + 0.425, armY + 0.08);
          [-1, 1].forEach(sd => {
            laBox(g, 0.55, 5.6, 0.55, lift, cx + sd * 3.2, F + 2.8, (S.z0 + S.z1) / 2);
            laBox(g, 0.72, 0.85, 0.72, M.steel, cx + sd * 3.2, carriageY, (S.z0 + S.z1) / 2); // lift carriage
            [-1.4, 1.4].forEach(dz => {
              laBox(g, 2.0, 0.14, 0.24, M.steel, cx + sd * 2.3, armY, (S.z0 + S.z1) / 2 + dz);
              laBox(g, 0.32, 0.06, 0.32, M.dark, cx + sd * 1.38, armY + 0.09, (S.z0 + S.z1) / 2 + dz); // rubber lift pad
            });
          });
          if (i % 2 === 0) {
            const c = laCarModel([0x6b7280, 0xe5e7eb][i / 2]);
            c.position.set(cx, bayCarY, (S.z0 + S.z1) / 2);
            c.rotation.y = Math.PI / 2;
            g.add(c);
          }
        } else {
          laBox(g, bayW - 2.5, 0.05, 10, new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.2 }), cx, F + 0.02, (S.z0 + S.z1) / 2, { shadow: false });
          laBox(g, 0.35, 3.8, 0.35, M.steel, cx - 4, F + 1.9, S.z0 + 3); laBox(g, 4.2, 0.35, 0.35, M.steel, cx - 2, F + 3.8, S.z0 + 3);
        }
      }
      laBox(g, 20, 1.36, 1.6, M.steel, 32, F + 0.68, S.z0 + 1.8); laBox(g, 20.1, 0.08, 1.7, desk, 32, F + 1.40, S.z0 + 1.8);   /* workbench top 1.44 units = 0.9 m */
      // Grounded steel tire rack (uprights, bottom support shelf flush with tire treads at F + 0.35, retaining rails)
      [9.15, 14.55, 19.95].forEach(rx => [-0.28, 0.28].forEach(rz => laBox(g, 0.1, 1.8, 0.1, M.steel, rx, F + 0.9, S.z0 + 1.2 + rz)));
      laBox(g, 10.9, 0.08, 0.58, M.steel, 14.55, F + 0.31, S.z0 + 1.2);
      [-0.26, 0.26].forEach(rz => laBox(g, 10.9, 0.08, 0.08, M.steel, 14.55, F + 0.72, S.z0 + 1.2 + rz));
      for (let k = 0; k < 8; k++) laCyl(g, 0.65, 0.65, 0.4, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }), 10 + k * 1.3, F + 1.0, S.z0 + 1.2, 14, { rx: Math.PI / 2 });
      const wroof = new THREE.Group(); wroof.userData.laKeep = true;
      laBox(wroof, S.x1 - S.x0 + 0.6, 0.35, S.z1 - S.z0 + 0.6, M.roof, (S.x0 + S.x1) / 2, HS + 0.18, (S.z0 + S.z1) / 2);
      laPolRooftopUnits(wroof, S.x1 - S.x0, S.z1 - S.z0, HS + 0.35, { cx: (S.x0 + S.x1) / 2, cz: (S.z0 + S.z1) / 2, count: 4 });
      g.add(wroof);
      yield;
      // Service staging lane (drive-through, east) with parts racks
      laBox(g, 12, 0.08, 50, laFloor('shopfloor', { color: 0x8a939c, size: null }), 119, 0.12, 26, { shadow: false });
      laBox(g, 1.2, 3.4, 14, M.steel, 124.5, 1.7, 16); laProducts(g, 123.7, 10, 123.7, 22, 0.4, 3, [0x6b7280, 0x1f2937, 0xb45309], [0.5, 0.5, 0.5], 0.8);
      const lane = laSignPlane('SERVICE INTAKE / DROP-OFF', 9, 1.0, { bg: '#1e4f8a' }); laSignBack(lane); lane.position.set(119, 5.2, 1.5); lane.rotation.y = Math.PI; g.add(lane);
      laBox(g, 0.5, 5.6, 0.5, M.steel, 113.5, 2.8, 1.8); laBox(g, 0.5, 5.6, 0.5, M.steel, 124.5, 2.8, 1.8); laBox(g, 11.6, 0.6, 0.6, M.steel, 119, 5.7, 1.8);
      yield;
      // Front display lot (north-west, pink paving): new vehicles on show, palms
      const disp = [laCarModel(0xfacc15), laCarModel(0x111827, { pickup: true }), laCarModel(0x10b981)];
      [[9, 8, 0.6], [21, 16, -0.3], [10, 23, 0.2]].forEach(([x, z, r], i) => { disp[i].position.set(x, 0.12, z); disp[i].rotation.y = r; g.add(disp[i]); });
      yield;
      // Main inventory lot: rows of cars nose to tail
      const spots = [];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) spots.push({ x: 8 + i * 5.6 + (row % 2) * 0.5, z: 64 + row * 10.5, r: Math.PI / 2 });
      laParkedCars(W, spots, g);
      yield;
      // Delivery: grounded car-carrier truck (2.2 m wide trailer, symmetric outer posts clearing 1.84 m sedans, separate wheels) in SE unloading area
      const carrier = new THREE.Group();
      carrier.name = 'la-motors-carrier';
      carrier.userData.laKeep = true;
      const carrierParts = [];
      const cabPaint = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 });
      cabPaint.userData.laNoShare = true;
      trackKeep(carrierParts, laBox(carrier, 22.0, 0.28, 2.0, M.steel, -9.0, 0.85, 0));              // chassis rails
      trackKeep(carrierParts, laBox(carrier, 2.8, 2.7, 3.2, cabPaint, 0.2, 2.45, 0));                // tractor cab
      trackKeep(carrierParts, laBox(carrier, 1.6, 1.45, 2.7, cabPaint, 2.1, 1.82, 0));               // engine hood
      trackKeep(carrierParts, laBox(carrier, 0.12, 1.15, 2.1, M.steel, 2.94, 1.82, 0));              // chrome grille
      trackKeep(carrierParts, laBox(carrier, 0.24, 0.36, 3.26, M.steel, 2.98, 0.92, 0));             // front bumper
      trackKeep(carrierParts, laBox(carrier, 0.1, 1.15, 2.75, glass, 1.56, 3.1, 0, { rz: 0.15, shadow: false })); // windscreen
      [-1, 1].forEach(sd => {
        trackKeep(carrierParts, laBox(carrier, 1.6, 0.95, 0.06, glass, 0.4, 3.05, sd * 1.61, { shadow: false }));
        trackKeep(carrierParts, laBox(carrier, 0.08, 0.24, 0.38, cm.head, 2.94, 1.32, sd * 1.08, { shadow: false }));
        trackKeep(carrierParts, laBox(carrier, 0.1, 0.42, 0.14, M.dark, 1.2, 2.95, sd * 1.78, { shadow: false }));
      });
      trackKeep(carrierParts, laBox(carrier, 18, 0.36, 3.5, M.steel, -11, 1.42, 0));                 // lower deck (top at y = 1.60)
      trackKeep(carrierParts, laBox(carrier, 18, 0.3, 3.5, M.steel, -11, 4.4, 0));                   // upper deck (top at y = 4.55)
      for (let k = 0; k < 5; k++) [-1.62, 1.62].forEach(sd => trackKeep(carrierParts, laBox(carrier, 0.22, 3.0, 0.22, M.steel, -3 - k * 4, 2.95, sd)));
      const carrierTyre = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.88 });
      carrierTyre.userData.laNoShare = true;
      [1.4, -1.8, -14.2, -17.4].forEach(ax => {
        trackKeep(carrierParts, laCyl(carrier, 0.12, 0.12, 2.7, M.steel, ax, 0.6, 0, 8, { rx: Math.PI / 2 }));
        [-1.36, 1.36].forEach(wz => {
          trackKeep(carrierParts, laCyl(carrier, 0.6, 0.6, 0.4, carrierTyre, ax, 0.6, wz, 14, { rx: Math.PI / 2 }));
          trackKeep(carrierParts, laCyl(carrier, 0.34, 0.34, 0.42, cm.rim, ax, 0.6, wz, 12, { rx: Math.PI / 2, shadow: false }));
        });
      });
      [[-6, 1.6], [-14, 1.6], [-8, 4.55], [-16, 4.55]].forEach(([x, y], k) => { const c = laCarModel([0xdc2626, 0x2563eb, 0xe5e7eb, 0x111827][k]); c.position.set(x, y, 0); carrier.add(c); });
      yield;
      // Positioned in SE unloading bay (lot z 60.4..83.5): clears delivery sign (z = 58) and wash bay (z = 86.26)
      carrier.position.set(116, 0.1, 63.5); carrier.rotation.y = Math.PI / 2;
      g.add(carrier);
      laLoadVehicleGlb('car-carrier.glb').then(root => {
        if (!root || !laIsLive(carrier) || !carrierParts[0].parent) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6;
        const mesh = laCloneVehicleGlb(root, 'Body', U, { CarrierHead: cm.head });
        if (!mesh) return;
        carrierParts.forEach(p => laDisposeTempShell(p));
        laJoinRest(mesh, root, 'Body', [], null);
        carrier.add(mesh);
        carrier.userData.blenderModel = 'car-carrier.glb';
      });
      const dl = laSignPlane('DELIVERY · CAR CARRIER UNLOADING', 10, 1.0, { bg: '#334155' }); laSignBack(dl); dl.position.set(114, 3.0, 58); dl.rotation.y = Math.PI; g.add(dl);
      laBox(g, 14, 5.0, 12, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }), 116, 2.5, d - 8);
      const wb = laSignPlane('WASH BAY / DETAIL', 6, 0.9, { bg: '#1e4f8a' }); wb.position.set(116, 4.2, d - 14.05); wb.rotation.y = Math.PI; g.add(wb);
      yield;
      // dealership pylon sign (north-west corner) and inventory lot light poles
      laCyl(g, 0.18, 0.22, 9.5, M.steel, 4.0, 4.75, 4.0, 8);
      laBox(g, 6.2, 2.2, 0.5, blue, 5.5, 8.8, 4.0);
      const pylon = laPolSignNight(W, 'PACIFIC MOTORS', 5.8, 1.8, { bg: '#1e4f8a', fg: '#ffffff', on: 1.8, day: 0.25 });
      pylon.position.set(5.5, 8.8, 3.72); pylon.rotation.y = Math.PI; g.add(pylon);
      const lotLamp = laPolNightMat(W, { color: 0xfff8e6, emissive: 0xffe2a3, on: 2.2, day: 0.05 });
      [25, 55, 85].forEach(lx => {
        laCyl(g, 0.1, 0.14, 7.2, M.steel, lx, 3.6, 58.6, 8);
        laBox(g, 1.2, 0.18, 0.5, lotLamp, lx, 7.25, 59.0, { shadow: false });
      });
      yield;
      // palms round the four corners of the front display lot (all clear of showroom B and workshop S)
      W.palmExtra = (W.palmExtra || []).concat([[2, 2], [2, 26], [28, 2], [28, 26]].map(([x, z]) => ({ x: Fr.x0 + x, z: Fr.z0 + z })));
      laMergeStatic(g);
      W.group.add(g);
      W.roofs = W.roofs || [];
      W.roofs.push({ roof, group: g }, { roof: wroof, group: g, tag: 'workshop' });
      yield;
      // (js/roomsight.js: glass west and at the showroom's front; the offices' front and the east wall are solid, the wall to the workshop has doors)
      if (typeof laViewBox === 'function') {   // (from the inside of the offices' front wall, 0.3 thick)
        const vb = laViewBox(Fr.x0 + B.x0, Fr.x0 + B.x1, Fr.z0 + B.z0 + 0.3, Fr.z0 + B.z1, F, H), ox = LA_ORIGIN.x + Fr.x0;
        laGlassRoom(W, 'motors', vb, g, [{ axis: 'x', at: vb.z0, a: vb.x0, b: vb.x1, holes: [[ox + B.x0, ox + sx1, vb.y0, vb.y1]] }, { axis: 'z', at: vb.x1, a: vb.z0, b: vb.z1 }]);
      }
      yield;
      // the shop: lot-local points (lightAt centers W.roomLight inside the showroom; camOut < 0 views from Ocean Ave front)
      const shop = {
        id: 'motors', name: 'Pacific Motors', g, frame: g, H,
        sunAt: new THREE.Box3(new THREE.Vector3(LA_ORIGIN.x + Fr.x0 + B.x0, 0, LA_ORIGIN.z + Fr.z0 + B.z0), new THREE.Vector3(LA_ORIGIN.x + Fr.x0 + B.x1, H, LA_ORIGIN.z + Fr.z0 + B.z1)),   // (the sun lay on its floor under the closed roof, beyond the shadow box round him, BUG-754)
        lightAt: { x: 46, z: 15.5, y: 6.2 }, get lightPower() { return 65 - 37 * Math.min(1, typeof skyDarkness === 'function' ? skyDarkness() * 1.6 : 0); },   // (by night, the glass dark, what is right by day burnt the white floor out)
        camH: 18, camOut: -10,
        door: { x: 46, z: -0.4 }, entryIn: { x: 46, z: 4.5 },
        counter: { x: 68.8, z: B.z0 + 6.5, faceY: Math.PI, via: [{ x: 46, z: 14.5 }, { x: 68.8, z: 14.5 }] },
        browse: [
          { x: 36.2, z: 16.8, faceY: -Math.PI / 2, via: [{ x: 46, z: 16.8 }], reach: { x: 34.4, y: 1.5, z: 16.8 }, items: ['pm-ebike', 'pm-scooter'] },
          { x: 47.0, z: 19.5, faceY: Math.PI / 2 - 0.6, via: [{ x: 46, z: 16.8 }], reach: { x: 49.5, y: 1.6, z: 21.5 }, items: ['pm-pickup'] }
        ],
        catalog: [
          { id: 'pm-pickup', name: 'Pacific Motors pickup truck', price: 24900, kind: 'vehicle', model: 'Pickup truck' },
          { id: 'pm-ebike', name: 'Pacific Motors electric bike', price: 1450, kind: 'vehicle', model: 'Electric bike' },
          { id: 'pm-scooter', name: 'Pacific Motors electric scooter', price: 640, kind: 'vehicle', model: 'Electric scooter' }
        ]
      };
      W.shops = W.shops || {};
      W.shops.motors = shop;
      W.done.motors = true;
      laPlace(W, 'motors', 'Pacific Motors', { x: Fr.x0 + 46, z: Fr.z0 - 1.6, y: LA_CURB });
      laShopActivity('motors', 0.6);
      yield;
      // sitting in the showroom waiting lounge, admiring the cars
      laAddActivity('motors:lounge', 'motors', 0.5, laMotorsLounge);
    }
// Sitting in the showroom's waiting lounge, and, if he wants that too, a look at what is for sale before he goes out again (shop: he came for that and sits down first)
async function laMotorsLounge(W2, shop = false) {
      if (!(await laGoTo('motors', W2))) return;
      const s = W2 && W2.shops && W2.shops.motors;
      if (!s) return;
      const P = (x, z, y) => { const p = laShopToLocal(s, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.06 }; };
      const line = 'One day, maybe. That red one\'s my favourite.';
      let inside = false;
      try {
        laShowRoomOf(s, true);
        inside = true;
        // Route down the centre aisle (x = 46) to z = 13 before turning east so Kelo clears the reception desk (x 55.3..56.7, z 6.1..10.9)
        await laWalkLocal([P(46, -0.4, LA_CURB), P(46, 4.5), P(46, 13), P(57.5, 13)]);
        laFace(laShopYaw(s, -Math.PI / 2));
        await laWait(300);
        // down into the lounge chair, looking at the cars
        const standW = P(57.5, 13), seatW = P(59, 13);
        const sx = standW.x + LA_ORIGIN.x, sy = standW.y, sz = standW.z + LA_ORIGIN.z;
        const tx = seatW.x + LA_ORIGIN.x, ty = LA_CURB + 0.06 + 0.69 - (KELO_LEG_Y - KELO_THIGH_R), tz = seatW.z + LA_ORIGIN.z;
        await laTakeSeat({ x: tx, y: ty, z: tz });
        state.moodTitle = 'Sitting in the lounge at Pacific Motors';
        state.speechBubble = line;
        // a good sit in the car (js/jobtimes.js la.dealer.lounge): the seat, the dash, the view out
        const tSeat = Date.now();
        await laWait(6000);
        if (typeof laJobFill === 'function') await laJobFill('la.dealer.lounge', tSeat, async k => { state.speechBubble = ['What a shine on that one.', 'Comfy chair.', 'I could look at these all day.'][k % 3]; await laWait(5000 + Math.random() * 3000); });
        await laLeaveSeat({ x: sx, y: sy, z: sz });
        if (state.speechBubble === line) state.speechBubble = '';
        laLeaving(laWorld, 'motors');
        await laWait(800);
        const other = LA_ACTIVITIES.find(a => a.key === 'shop:motors'), more = shop || (other && laWantsToo(other, W2));
        await laWalkLocal([P(46, 13), P(46, 4.5)]);
        if (more && !laCalledHome() && !laLifeNow.errand) { laNoteDid(shop ? 'motors:lounge' : 'shop:motors'); await laShopVisit('motors', null, true); }
        else await laWalkLocal([P(46, -0.4, LA_CURB)]);
      } finally {
        if (typeof indoorTrip !== 'undefined' && indoorTrip) indoorTrip.pose = null;
        if (typeof state !== 'undefined' && state && state.speechBubble === line) state.speechBubble = '';
        if (inside && typeof laWorld !== 'undefined' && laWorld && typeof laShowRoomOf === 'function') laShowRoomOf(s, false);
      }
    }

// A plain office chair facing +z (rotY turns it), human height like the town's
// onFloor: g is already at the room's floor (an interior group, js/lashops.js laInteriorGroup), so the chair
// stands at 0 in it; otherwise it stands at the shop floor height LA_CURB + 0.06. Seat top 0.69 = 0.43 m.
function intChairLA(g, x, z, ry, onFloor = false) {
      const c = new THREE.Group(), M = laMaterials();
      c.position.set(x, onFloor ? 0 : LA_CURB + 0.06, z); c.rotation.y = ry;
      const fab = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 });
      laBox(c, 0.66, 0.1, 0.66, fab, 0, 0.64, 0); laBox(c, 0.63, 0.75, 0.09, fab, 0, 1.1, -0.33); laCyl(c, 0.045, 0.045, 0.55, M.steel, 0, 0.33, 0, 8); laBox(c, 0.75, 0.06, 0.09, M.steel, 0, 0.06, 0); laBox(c, 0.09, 0.06, 0.75, M.steel, 0, 0.06, 0);
      g.add(c);
    }

LA_BUILDERS.push(function* laMotors(W) { yield* laBuildMotors(W); });
