// Kelo-bot-1 — js/lamotors.js
// Pacific Motors, the vehicle dealer, after sheets C-101 (the site) and A-102 (the rooms). On the whole-map sheet C-102 it is south of Ocean Avenue, with the
// park to the west and the LA Station corridor to the east, so C-101 is laid out mirrored north to south: showroom, offices and service reception face Ocean
// Avenue, the five-bay workshop and the parts department are behind them, then the drive, the fenced car lot, the delivery yard, the equipment yard, the wash bay
// and the staff's parking. The building and what stands on the lot are models (tools/blender/la-motors); sizes and choices: .claude/plans/la-motors.md.
// He can look round, have a coffee in the lounge, and buy a vehicle (only kinds his home has: a pickup truck, an e-bike, an electric scooter). It comes home with him.

// Lot-local frame: x from the lot's west edge (0) east, z from the Ocean Avenue edge (0) south
function laMotorsFrame(W) {
      const L = laLot('motors');
      return { L, x0: L.x0, z0: L.z0, w: L.w, d: L.d };   // (d: the 300 ft of C-101, js/lacity.js LA_LOTS)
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
function laRestMaterial(brake, lit = true) {   // (lit: false for a parked car, its headlamps off)
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1 });
      m.userData.laNoShare = true; if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m);   // (the corners' colours are linear)
      const head = laCarMats().head, glow = { value: head.emissive.clone().convertSRGBToLinear().multiplyScalar(lit ? head.emissiveIntensity : 0) }, stop = { get value() { return brake ? brake.emissiveIntensity : 0; } };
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
function laRowShadowBefore(r, o, cam, sun, g) { const L = vehicleLists.get(g); if (L) g.index = L.picture[Math.min(L.picture.length - 1, (this.keloList || 0) + (this.userData.plainShadow || 1))]; }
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

// The plan, metres in the lot's frame (the same numbers as tools/blender/la-motors/plan.py, which writes plan.json for the test). K: a pixel of sheet A-102, whose
// 75'-0" workshop is 765 of them; the building's walls by their pixels. C-101 is laid out mirrored north to south.
const LA_MOTORS = (() => {
      const K = 22.86 / 765, X = p => 9 + (p - 150) * K, Z = p => 1.5 + (1862 - p) * K, STALL = 2.743, DEEP = 5.486, h = DEEP / 2, D = 91.44, W = 78.525;
      const P = {
        K, X, Z, STALL, DEEP, W, D, H: 4.7, HS: 5.5, west: X(150), shop: X(320), off: X(690), serv: X(1085), east: X(1385), front: Z(1862), ofront: Z(1805), rear: Z(1080), mid: Z(1450), parts: Z(1577),
        door: X(474), mids: [418, 555, 692, 829, 970].map(X), bayZ: 20.6, raised: [1.45, 0.1, 0.1, 1.0],
        lot: { x0: 1.2, x1: 50.9, x2: 56.4, z0: 32.2, z1: 90 }, rows: [14.005, 32.295], rz: 46.9, rn: 10, cap: 1.4, angled: [[4.6, 85.3, 0.55], [9.6, 86.9, 1.15]],
        // the showroom's four: middle x, z, turned, colour, kind; the red one is his favourite
        show: [[X(387), 4.45, Math.PI / 2, 0x3f6f9f, 'suv'], [X(387), 10.95, Math.PI / 2, 0xc4c8cb, 'sedan'], [11.6, 4.35, -0.89, 0xb91c1c, 'coupe'], [11.9, 10.75, 0.89, 0x1d3f7a, 'pickup']],
        stand: [10.15, 7.7], display: [[5.0, 9.4, 0.5, 0xd9a514, 'coupe']], open: [4.7, 5.0, 2.7], carrier: [63.4, 39.5],
        lamps: [[19.491, 46.2], [37.781, 46.2], [19.491, 75.03], [37.781, 75.03], [0.6, 62], [76.4, 48], [60, 22.6], [76.4, 70]]
      };
      const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), S = P.stalls = [];
      S.push(...row(15, i => ['new', 1.2 + h, 40 + (i + 0.5) * STALL, 'x', +![1, 9].includes(i)]), ...row(14, i => ['new', 14.5 + (i + 0.5) * STALL, 89.9 - h, 'z', +![1, 2, 3, 4].includes(i)]), ...row(12, i => ['new', 15.5 + (i + 0.5) * STALL, 32.4 + h, 'z', 1]));
      P.rows.forEach(x => [0, 1].forEach(j => S.push(...row(P.rn, i => ['new', x + (j + 0.5) * DEEP, P.rz + (i + 0.5) * STALL, 'x', 1]))));
      S.push(['access', 1.2 + h, 18.0115, 'x', 0], ...row(2, i => ['visit', 1.2 + h, 19.383 + (i + 0.5) * STALL, 'x', i]), ['access', 51.7715, 2 + h, 'z', 0], ...row(7, i => ['visit', 53.143 + (i + 0.5) * STALL, 2 + h, 'z', +[1, 2, 5, 6].includes(i)]), ...row(8, i => ['visit', 50.4 + (i + 0.5) * STALL, 14.8 + h, 'z', +[0, 2, 3, 6].includes(i)]));
      S.push(...row(3, i => ['yard', 75.5 - h, 66 + (i + 0.5) * STALL, 'x', 1]), ...row(3, i => ['staff', 66 + (i + 0.5) * STALL, 90 - h, 'z', +(i !== 1)]));
      const zc = P.rz + P.rn * STALL;
      P.green = [[0, 1, 13.9, 24.6], [0, 1, 32.6, D], [1, 56.4, 90.2, D], [75.7, W, 32.6, D], [65, 75.7, 90.2, D], [47.9, W, 0, 1.6], [47.9, 71.6, 20.7, 24.6], [51.3, 56.2, 73.4, 84], [1.3, 6.9, 32.5, 38.4], [13.4, 15.3, 32.5, 37.9], [48.6, 50.7, 32.5, 37.9], ...P.rows.flatMap(x => [[x, x + 2 * DEEP, P.rz - P.cap, P.rz], [x, x + 2 * DEEP, zc, zc + P.cap]])];
      P.shrubs = [...row(19, i => [77.1, 33.8 + i * 3.05, 1 + 0.45 * (i * 7 % 3) / 2]), ...row(4, i => [0.5, 15 + i * 3.1, 0.55]), ...row(12, i => [0.5, 34 + i * 4.7, 0.5]), ...row(5, i => [66.4 + i * 2.2, 90.8, 0.6]), ...row(3, i => [2.6 + i * 1.7, 34.6 + i % 2 * 1.6, 0.8]), ...row(5, i => [53 + i % 2 * 1.7, 74.8 + i * 1.7, 0.95]), ...row(9, i => [49.5 + i * 2.6, 22.6, 0.75]),
        ...row(12, i => [49.6 + i * 2.35, 0.8, 0.5]), ...row(10, i => [6 + i * 5, 90.8, 0.5]), [14.3, 34.6, 0.6], [49.6, 34.6, 0.6], ...P.rows.flatMap(x => row(4, i => i).flatMap(i => [[x + 1.3 + i * 2.8, P.rz - P.cap / 2, 0.5], [x + 1.3 + i * 2.8, zc + P.cap / 2, 0.5]]))];
      return P;
    })();
// The paint of the cars on the lot. White is a car's white in the sun (about 0.6 of the light, est.): as white as paper it burnt out from above
const LA_LOT_PAINT = [0xcfd2d4, 0x2a2e34, 0xa3a9af, 0x2b5cab, 0xb32626, 0x7c848c, 0xc3c7cb, 0x17664c, 0x8fa3b8, 0xc9c2b0];
const LA_MOTORS_FILES = ['../la-motors/building.glb', '../la-motors/site.glb'];

// Rows of parked cars: two draws for each part of the lot, however many stand there (the paint, by the copy's own colour, and all the rest with the wheels), each
// by the plainest shape its nearest car allows (laRowDots). zones: [[{ x, z, r }]] in the group's units
// The kinds of car that stand here (tools/blender/la-motors/cars.py): half length, half width, axles, tyre, lowest point, in metres
const LA_MOTORS_CARS = {
  sedan: { l: 2.42, w: 0.915, a: [1.42, -1.41], r: 0.345, sill: 0.2, roof: 1.44 }, suv: { l: 2.3, w: 0.925, a: [1.36, -1.33], r: 0.365, sill: 0.27, roof: 1.68 }, coupe: { l: 2.395, w: 0.955, a: [1.38, -1.34], r: 0.345, sill: 0.18, roof: 1.37 },
  pickup: { l: 2.945, w: 1.0, a: [1.84, -1.84], r: 0.4, sill: 0.42, roof: 1.95 }, hatch: { l: 2.185, w: 0.895, a: [1.3, -1.34], r: 0.325, sill: 0.19, roof: 1.435 }, van: { l: 2.59, w: 0.985, a: [1.62, -1.44], r: 0.355, sill: 0.2, roof: 1.765 }
};
const LA_LOT_KINDS = { sedan: 'lot-a.glb', suv: 'lot-a.glb', hatch: 'lot-a.glb', coupe: 'lot-b.glb', pickup: 'lot-b.glb', van: 'lot-b.glb' };
const LA_LOT_MIX = ['suv', 'sedan', 'hatch', 'suv', 'pickup', 'sedan', 'van', 'coupe', 'suv', 'hatch', 'sedan', 'pickup', 'van'];
// The box a car stands as until its file has come: body and glass house
function laMotorsCarBoxes(C) {
      const U = LA_U, belt = C.roof * 0.64;
      return [new THREE.BoxGeometry(C.l * 2 * U, (belt - C.sill) * U, C.w * 2 * U).translate(0, (belt + C.sill) / 2 * U, 0), new THREE.BoxGeometry(C.l * U, (C.roof - belt) * U, C.w * 1.6 * U).translate(-0.1 * U, (belt + C.roof) / 2 * U, 0)];
    }
// The lamps of a car for sale are off: clear glass over silver
let laShowHeadMat = null;
function laShowHead() { if (!laShowHeadMat) { laShowHeadMat = new THREE.MeshStandardMaterial({ color: 0xdfe5ea, roughness: 0.12, metalness: 0.35 }); if (typeof matchRendererEncoding === 'function') matchRendererEncoding(laShowHeadMat); } return laShowHeadMat; }
// A car to look at close by: hollow, with its seats, dash and wheel; the suv's driver's door is a part of its own (userData.door, on its hinge)
function laShowCar(kind, colour) {
      const g = new THREE.Group(), C = LA_MOTORS_CARS[kind], U = LA_U, paint = laCarPaint(colour), stand = new THREE.Group(); g.userData.laKeep = stand.userData.laKeep = true;
      laMotorsCarBoxes(C).forEach((b, i) => { const m = new THREE.Mesh(b, i ? laCarMats().glass : paint); m.castShadow = m.receiveShadow = true; stand.add(m); }); g.add(stand);
      g.userData.len = C.l * 2 * U; g.userData.kind = kind;
      laLoadVehicleGlb('../la-motors/show-' + kind + '.glb').then(root => {
        if (!root || !laIsLive(g) || !stand.parent) return;
        const own = new Map(), clear = new THREE.MeshStandardMaterial({ color: 0x9fb7c9, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.24, depthWrite: false }); clear.userData.laNoShare = true;
        if (typeof matchRendererEncoding === 'function') matchRendererEncoding(clear);
        const binds = { CarPaint: paint, HeadLamp: laShowHead(), ShowGlass: clear }, part = (n, to) => {
          const o = laCloneVehicleGlb(root, n, U, binds, own); if (!o) return null;
          laJoinRest(o, root, n, [paint, clear], null); o.traverse(q => { if (q.isMesh && q.material === clear) { q.castShadow = false; q.renderOrder = 2; } }); to.add(o); return o;
        };
        if (!part('Body', g)) return;
        laDisposeTempShell(stand, [paint]);
        const node = root.getObjectByName('Door');
        if (node) { const d = new THREE.Group(); d.name = 'door'; d.userData.laKeep = true; d.position.copy(node.position).multiplyScalar(U); part('Door', d); g.add(d); g.userData.door = d; }
        laGlbWheels(g, root, U, own, C.a.flatMap(x => [-1, 1].map(side => { const to = new THREE.Group(); to.userData.laKeep = true; to.position.set(x * U, C.r * U, side * (C.w - 0.1625) * U); g.add(to); return { to, side, gone: [] }; })));
        // (hollow, its skins a centimetre apart: the plainer lists open its nose and its windows, so each is taken 2.6 times further off than for a town car)
        g.traverse(o => { const L = o.isMesh && vehicleLists.get(o.geometry); if (L && !L.hollow) { L.hollow = true; L.unit = (L.unit || 1) * 2.6; } });
        g.userData.blenderModel = 'show-' + kind + '.glb'; if (typeof laOnLayers === 'function') laOnLayers(g);
      });
      return g;
    }
// The lot's cars: each kind one piece of paint and one of all the rest, in groups by how far off they are, each by the list right for its nearest. spots: [{ x, z, r, kind }]
const LA_LOT_NEAR = 14, LA_LOT_MID = 34;
function laCarRows(spots, group, y) {
      const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), paint = laCarPaint(0xffffff), dark = new THREE.MeshStandardMaterial({ color: 0x1d2a36, roughness: 0.1, metalness: 0.4 }), kinds = {};
      spots.forEach((s, n) => (kinds[s.kind] = kinds[s.kind] || []).push({ m: new THREE.Matrix4().compose(v.set(s.x, s.y ?? y, s.z), q.setFromAxisAngle(up, s.r), one), x: s.x, z: s.z, c: new THREE.Color(s.colour ?? LA_LOT_PAINT[(n * 7 + (n / 10 | 0) * 3) % LA_LOT_PAINT.length]) }));
      const rows = Object.entries(kinds).map(([kind, list]) => {
        const geo = laMotorsCarBoxes(LA_MOTORS_CARS[kind]), mesh = (i, near, off = false, name = near ? '-near' : off ? '-off' : '') => {
          const o = new THREE.InstancedMesh(geo[i], i ? dark : paint, list.length); o.name = 'la-lot-' + kind + (i ? '-rest' : '') + name; o.castShadow = !off; o.receiveShadow = true; Object.assign(o.userData, { laKeep: true, castLocked: true });
          list.forEach((s, k) => { o.setMatrixAt(k, s.m); if (!i) o.setColorAt(k, s.c); }); o.instanceMatrix.needsUpdate = true; if (near || off) { o.count = 0; o.visible = false; } o.computeBoundingSphere(); o.computeBoundingBox(); group.add(o); return o;
        };
        return { kind, list, mid: [mesh(0, true, false, '-mid'), mesh(1, true, false, '-mid')], near: [mesh(0, true), mesh(1, true)], far: [mesh(0, false), mesh(1, false)], off: [mesh(0, false, true), mesh(1, false, true)], key: '' };
      });
      // (the nearest first and before the ground: what they hide need not be painted)
      rows.forEach(R => [R.near, R.mid, R.far, R.off].forEach((pair, i) => pair.forEach(o => { o.renderOrder = i - 4; })));
      rows.forEach(R => { R.far[1].castShadow = false; [...R.mid, R.far[0]].forEach(o => { o.userData.plainShadow = 2; }); });   // (from 21 m on a car's shadow is that of its painted body: its glass, lamps and wheels lie within it)
      // which stand near the lens (x, z in the lot's frame, up: how high it is)
      const sort = (x, z, high, shaded = () => true, hidden = () => false) => rows.forEach(R => {
        const key = R.list.map(s => { if (hidden(s, R.kind)) return 4; const d = Math.hypot(s.x - x, s.z - z, high); return d < LA_LOT_NEAR ? 1 : d < LA_LOT_MID ? 3 : shaded(s.x, s.z) ? 0 : 2; }).join(''); if (key === R.key) return; R.key = key;
        [[R.near, '1'], [R.mid, '3'], [R.far, '0'], [R.off, '2']].forEach(([pair, want]) => pair.forEach((o, i) => {
          let n = 0; R.list.map((s, k) => [Math.hypot(s.x - x, s.z - z), s, k]).filter(q => key[q[2]] === want).sort((a, b) => a[0] - b[0]).forEach(([, s]) => { o.setMatrixAt(n, s.m); if (!i) o.setColorAt(n, s.c); n++; });
          o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; if (n) { o.computeBoundingSphere(); o.computeBoundingBox(); }
        }));
      });
      const had = []; let rest = null;
      [...new Set(rows.map(R => LA_LOT_KINDS[R.kind]))].forEach(file => laLoadVehicleGlb('../la-motors/' + file).then(root => {
        if (!root || !rows.length || !laIsLive(rows[0].far[0])) return;
        rest = rest || laRestMaterial(null, false); rest.shadowSide = paint.shadowSide = THREE.FrontSide;
        rows.filter(R => LA_LOT_KINDS[R.kind] === file).forEach(R => ['Paint_', 'Rest_'].forEach((n, i) => {
          const geo = laGlbNodeToSingleGeo(root, n + R.kind, LA_U); if (!geo) return; had.push(R.far[i].geometry);
          [R.near[i], R.mid[i], R.far[i], R.off[i]].forEach(o => { o.geometry = geo; if (i) o.material = rest; if (o.count) { o.computeBoundingSphere(); o.computeBoundingBox(); } o.userData.blenderModel = file; o.onBeforeRender = vehicleDrawBefore; o.onAfterRender = vehicleDrawAfter; o.onBeforeShadow = laRowShadowBefore; o.onAfterShadow = laRowShadowAfter; });
        }));
        had.splice(0).forEach(o => o.dispose());
      }));
      return { rows, sort };
    }

const laMotorsNight = () => (typeof SKY_STATE !== 'undefined' && Number.isFinite(SKY_STATE.night) ? SKY_STATE.night : 0);
function* laBuildMotors(W) {
      const M = laMaterials(), Fr = laMotorsFrame(W), P = LA_MOTORS, U = LA_U, g = new THREE.Group(), F = LA_CURB + 0.06, A = 0.1;
      g.name = 'la-motors'; g.position.set(Fr.x0, 0, Fr.z0);
      // (a flat piece x0..x1, z0..z1 in metres, its top at y)
      const slab = (x0, x1, z0, z1, y, mat, into = g) => laBox(into, (x1 - x0) * U, y, (z1 - z0) * U, mat, (x0 + x1) / 2 * U, y / 2, (z0 + z1) / 2 * U, { shadow: false });
      const at = (x, z) => [Fr.x0 + x * U, Fr.z0 + z * U];
      yield;
      // the ground: asphalt, the pink forecourt with its palms, the delivery yard's pale concrete, walks beside the building, green beds and islands
      slab(0, P.W, 0, P.D, A, M.asphalt); slab(0.02, P.west + 0.3, 0.02, P.mid, A + 0.03, laFloor('paving', { color: 0xc8aa9c }, ...at(0, 0)));
      slab(51.2, 75.5, 32.3, 63.6, A + 0.02, laFloor('concrete', { size: [4, 4], color: 0xb9b2a2 }, ...at(51.2, 32.3))); slab(P.east - 0.1, 47.8, 0.02, 24.6, A + 0.06, laFloor('paving', {}, ...at(P.east, 0))); slab(P.west, P.east, 0.02, P.ofront + 0.1, A + 0.05, laFloor('paving', {}, ...at(P.west, 0)));
      P.green.forEach(([x0, x1, z0, z1]) => slab(x0 + 0.14, x1 - 0.14, z0 + 0.14, z1 - 0.14, A + 0.09 * U, M.grass));
      yield;
      // the building's floors, walkable; under its walls a foot of concrete
      slab(P.west - 0.1, P.off + 0.1, P.front - 0.1, P.mid, F - 0.02, M.concrete); slab(P.off, P.east + 0.1, P.ofront - 0.1, P.mid, F - 0.02, M.concrete); slab(P.shop - 0.1, P.east + 0.1, P.mid, P.rear + 0.1, F - 0.02, M.concrete);
      const tile = laFloor('porcelain', { own: true, size: [0.6, 0.6], color: 0xdedfe0 }, ...at(P.west, P.front)), shop = laFloor('shopfloor', { own: true, color: 0x98a1a8, contrast: 0.6, rough: 0.34 }, ...at(P.shop, P.mid)), pink = laFloor('porcelain', { own: true, size: [0.3, 0.3], color: 0xd9b9ab }, ...at(P.serv, P.ofront));
      [tile, shop, pink].forEach(m => { m.userData.laNoShare = true; });
      slab(P.west + 0.05, P.off, P.front + 0.05, P.mid, F, tile); slab(P.off, P.serv, P.ofront, P.mid, F, tile); slab(P.serv, P.east, P.ofront, P.parts, F, pink);
      slab(P.shop, P.serv, P.mid, P.rear, F, shop); slab(P.serv, P.east, P.parts, P.rear, F, shop);
      [[P.west, P.off, P.front, P.mid], [P.off, P.east, P.ofront, P.mid]].forEach(([x0, x1, z0, z1]) => laBox(W.floors, (x1 - x0) * U - 0.4, 0.1, (z1 - z0) * U - 0.4, M.proxy, Fr.x0 + (x0 + x1) / 2 * U, F - 0.05, Fr.z0 + (z0 + z1) / 2 * U, { shadow: false }));
      yield;
      // plain walls and roofs until the building has come (laMotorsTick), and for good where it cannot be fetched
      const plain = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xe9e8e3, roughness: 0.8 }), pane = new THREE.MeshStandardMaterial({ color: 0x9cc3dc, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }), blue = new THREE.MeshStandardMaterial({ color: 0x1e4f8a, roughness: 0.45, metalness: 0.2 });
      const wall = (x0, x1, z0, z1, h, mat = white, y = 0) => laBox(plain, Math.max(0.2, x1 - x0) * U, (h - y) * U, Math.max(0.2, z1 - z0) * U, mat, (x0 + x1) / 2 * U, F + (h + y) / 2 * U, (z0 + z1) / 2 * U, { shadow: mat === white });
      plain.name = 'la-motors-plain'; plain.userData.laKeep = true;
      wall(P.west, P.door - 0.95, P.front, P.front, 4.15, pane); wall(P.door + 0.95, P.off, P.front, P.front, 4.15, pane); wall(P.west, P.west, P.front, P.mid, 4.15, pane); wall(P.off, P.east, P.ofront, P.ofront, P.H); wall(P.east, P.east, P.ofront, P.rear, P.HS); wall(P.shop, P.shop, P.mid, P.rear, P.HS); wall(P.west, P.serv, P.mid, P.mid, P.H); wall(P.serv, P.east, P.rear, P.rear, P.HS); wall(P.shop, P.serv, P.rear, P.rear, P.HS, white, 3.6);
      laMergeStatic(plain); g.add(plain);
      const roof = new THREE.Group(), wroof = new THREE.Group(), roofPlain = [new THREE.Group(), new THREE.Group()]; roof.userData.laKeep = wroof.userData.laKeep = true;
      const lid = (into, x0, x1, z0, z1, h) => laBox(into, (x1 - x0) * U, 0.4, (z1 - z0) * U, M.roof, (x0 + x1) / 2 * U, F + h * U + 0.2, (z0 + z1) / 2 * U);
      lid(roofPlain[0], P.west, P.off, P.front, P.mid, P.H); lid(roofPlain[0], P.off, P.east, P.ofront, P.mid, P.H); lid(roofPlain[1], P.shop, P.serv, P.mid, P.rear, P.HS); lid(roofPlain[1], P.serv, P.east, P.parts, P.rear, P.HS);
      roofPlain.forEach((o, i) => { o.userData.laKeep = true; laMergeStatic(o); (i ? wroof : roof).add(o); }); g.add(roof, wroof);
      yield;
      // the names on the blue band (what stands on the roofs is in the model)
      const top = (h, up) => F + (h + up) * U;
      const sign = (into, t, w, h, x, y, z, ry, on = 1.6) => { const s = laPolSignNight(W, t, w * U, h * U, { bg: '#1e4f8a', fg: '#ffffff', on, day: 0.3 }); s.position.set(x * U, y, z * U); s.rotation.y = ry; into.add(s); };
      sign(roof, 'PACIFIC MOTORS', 11.5, 1.0, (P.west + P.off) / 2, top(P.H, 0.1), P.front - 0.225, Math.PI); sign(roof, 'SERVICE & PARTS', 7.4, 0.8, (P.serv + P.east) / 2 - 0.4, top(P.H, 0.1), P.ofront - 0.225, Math.PI, 1.4); sign(roof, 'PACIFIC MOTORS', 9, 0.9, P.west - 0.225, top(P.H, 0.1), (P.front + P.mid) / 2, -Math.PI / 2);
      // the pylon at the corner of Ocean Avenue and Studio Way, on the forecourt
      laCyl(g, 0.18, 0.22, 9.5, M.steel, 3.2, 4.75, 3.2, 8); laBox(g, 6.2, 2.2, 0.5, blue, 4.7, 8.8, 3.2); [[-1, Math.PI], [1, 0]].forEach(([s, ry]) => sign(g, 'PACIFIC MOTORS', 5.8 / U, 1.8 / U, 4.7 / U, 8.8, (3.2 + s * 0.28) / U, ry, 1.8));
      yield;
      // the vehicles: four in the showroom, one on the forecourt, those in the workshop, the bike and the scooter on their stand
      const indoors = [], car = ([x, z, r, colour, kind], y, name) => { const c = kind ? laShowCar(kind, colour) : laCarModel(colour); c.position.set(x * U, y, z * U); c.rotation.y = r; if (name) { c.name = name; indoors.push(c); } g.add(c); return c; };
      P.show.forEach((s, i) => car(s, F + 0.03 * U, 'la-motors-show-' + (i + 1))); P.display.forEach(s => car(s, A + 0.03));
      yield;
      [[0, 0x6b7280, 'suv'], [2, 0x7f1d1d, 'sedan'], [3, 0xb3b8bc, 'coupe'], [4, 0x27496d, 'sedan']].forEach(([k, colour, kind]) => car([P.mids[k], P.bayZ, Math.PI / 2, colour, kind], k < 4 ? F + (P.raised[k] + 0.15 - LA_MOTORS_CARS[kind].sill) * U : F + 0.18 * U, 'la-motors-bay-' + (k + 1)));
      yield;
      const stand = new THREE.Group(); stand.name = 'la-motors-stand'; stand.position.set(P.stand[0] * U, F + 0.09 * U, P.stand[1] * U); stand.rotation.y = -Math.PI / 2; stand.userData.laKeep = true; g.add(stand);
      [['ebike.glb', { BikePaint: laCarPaint(0x0ea5e9) }, -0.5], ['escooter.glb', { ScooterPaint: laCarPaint(0xf59e0b), ScooterHead: laCarMats().head }, 0.52]].forEach(([file, mats, z]) => laLoadVehicleGlb(file).then(root => {
        const o = root && laIsLive(g) ? laCloneVehicleGlb(root, 'Body', U, mats) : null; if (!o) return;
        o.position.set(0, 0, z); o.userData.blenderModel = file; stand.add(o);
      }));
      yield;
      // the lot: about eighty more, in rows
      const lot = [];
      P.stalls.forEach(([k, x, z, way, full], i) => { if (full) lot.push({ kind: LA_LOT_MIX[(lot.length * 5 + (lot.length / 13 | 0)) % LA_LOT_MIX.length], x: x * U, z: z * U, r: (way === 'x' ? 0 : Math.PI / 2) + (k === 'visit' || k === 'staff' ? i % 3 === 0 : (way === 'x' ? x < 8 || (x - P.rows[0]) % 18.29 > P.DEEP : z > 80)) * Math.PI }); });
      P.angled.forEach(([x, z, r], i) => lot.push({ kind: ['coupe', 'suv'][i], x: x * U, z: z * U, r }));
      [[-6, 1.6, 'sedan', 0xdc2626], [-14, 1.6, 'hatch', 0x2563eb], [-8, 4.55, 'suv', 0xe5e7eb], [-16, 4.55, 'coupe', 0x111827]].forEach(([x, y, kind, colour]) => lot.push({ kind, x: P.carrier[0] * U, y: A + y, z: P.carrier[1] * U - x, r: Math.PI / 2, colour }));   // (on the carrier's two decks)
      const parked = laCarRows(lot, g, A);
      yield;
      const cm = laCarMats(), glass = pane, trackKeep = (arr, o) => { o.userData.laKeep = true; arr.push(o); return o; };
      // Delivery: grounded car-carrier truck (2.2 m wide trailer, symmetric outer posts clearing 1.84 m sedans, separate wheels), in the middle of the delivery yard, its nose to the way out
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
      // (the four it brings are of the lot's kinds, drawn with them: laCarRows)
      yield;
      carrier.position.set(P.carrier[0] * U, A, P.carrier[1] * U); carrier.rotation.y = Math.PI / 2;
      g.add(carrier);
      laLoadVehicleGlb('car-carrier.glb').then(root => {
        if (!root || !laIsLive(carrier) || !carrierParts[0].parent) return;
        const mesh = laCloneVehicleGlb(root, 'Body', U, { CarrierHead: cm.head });
        if (!mesh) return;
        carrierParts.forEach(p => laDisposeTempShell(p));
        laJoinRest(mesh, root, 'Body', [], null);
        carrier.add(mesh);
        carrier.userData.blenderModel = 'car-carrier.glb';
      });
      yield;
      // palms: the forecourt's own and before the showroom's glass, as C-101 has them
      W.palmExtra = (W.palmExtra || []).concat([[1.4, 6.4], [1.4, 12.4], [7.6, 1.0], [15.4, 0.75], [23.4, 0.75]].map(([x, z]) => ({ x: Fr.x0 + x * U, z: Fr.z0 + z * U })));
      // each lamp's light on the ground. Its own, not the town's list: those come on a third when the sky is overcast, and a lit lot by day looks wrong
      const pools = [], nights = [];
      P.lamps.forEach(([x, z]) => pools.push({ x: x * U, y: A + 0.03, z: z * U, size: 26, k: 0.8 })); [80.5, 85.5].forEach(z => pools.push({ x: 60.75 * U, y: A + 0.08, z: z * U, size: 12, k: 0.8 }));
      laMergeStatic(g);
      laLampPools({ poolSpots: pools, nightMats: nights, group: g });
      W.group.add(g);
      W.roofs = W.roofs || [];
      W.roofs.push({ roof, group: g }, { roof: wroof, group: g, tag: 'workshop' });
      W.motors = { g, plain, roof, wroof, roofPlain, F, A, x: Fr.x0 + P.W * U / 2, z: Fr.z0 + P.D * U / 2, rest: 0, slide: 0, nights, floors: [tile, shop, pink], indoors, parked, cars: indoors.filter(o => /show/.test(o.name)), bays: indoors.filter(o => /bay/.test(o.name)) };
      LA_MOTORS_FILES.forEach(f => laLoadStudioGlb(f)); W.ticks.push((t, dt) => laMotorsTick(W, dt));
      yield;
      // (js/roomsight.js: glass before and at the park side, solid to the workshop and the offices, whose corridor is open)
      if (typeof laViewBox === 'function') {
        const vb = laViewBox(Fr.x0 + P.west * U, Fr.x0 + P.off * U, Fr.z0 + P.front * U, Fr.z0 + P.mid * U, F, F + (P.H - 0.1) * U);
        laGlassRoom(W, 'motors', vb, g, [{ axis: 'x', at: vb.z1, a: vb.x0, b: vb.x1 }, { axis: 'z', at: vb.x1, a: vb.z0, b: vb.z1, holes: [[vb.z0 + (P.Z(1660) - P.front) * U, vb.z0 + (P.Z(1600) - P.front) * U, F, F + 2.4 * U]] }]);
      }
      yield;
      // the shop: lot-local points in units (lightAt centers W.roomLight inside the showroom; camOut < 0 views from Ocean Avenue)
      const p = (x, z) => ({ x: x * U, z: z * U }), aisle = p(P.door, 8.35);
      const deal = {
        id: 'motors', name: 'Pacific Motors', g, frame: g, H: P.H * U,
        sunAt: new THREE.Box3(new THREE.Vector3(LA_ORIGIN.x + Fr.x0 + P.west * U, 0, LA_ORIGIN.z + Fr.z0 + P.front * U), new THREE.Vector3(LA_ORIGIN.x + Fr.x0 + P.serv * U, P.H * U, LA_ORIGIN.z + Fr.z0 + P.mid * U)),   // (the sun lay on its floor under the closed roof, beyond the shadow box round him, BUG-754)
        lightAt: { ...p(17, 7.6), y: 3.7 }, get lightPower() { return 26 - 16 * laMotorsNight(); },   // (after dark its floor stood close to white under as much light as by day)
        camH: 18, camOut: -10,
        door: p(P.door, -0.25), entryIn: p(P.door, 3.2),
        counter: { ...p(22.6, 8.5), faceY: Math.PI, via: [aisle] },
        browse: [
          { ...p(11.25, 7.33), faceY: -Math.PI / 2, via: [p(P.door, 7.33)], reach: { x: 10.55 * U, y: 1.85, z: 7.5 * U }, items: ['pm-ebike', 'pm-scooter'] },
          { ...p(14.3, 8.2), faceY: -0.69, via: [p(P.door, 7.6)], reach: { x: 13.94 * U, y: 1.75, z: 8.64 * U }, items: ['pm-pickup'] }
        ],
        catalog: [
          { id: 'pm-pickup', name: 'Pacific Motors pickup truck', price: 24900, kind: 'vehicle', model: 'Pickup truck' },
          { id: 'pm-ebike', name: 'Pacific Motors electric bike', price: 1450, kind: 'vehicle', model: 'Electric bike' },
          { id: 'pm-scooter', name: 'Pacific Motors electric scooter', price: 640, kind: 'vehicle', model: 'Electric scooter' }
        ]
      };
      W.shops = W.shops || {};
      W.shops.motors = deal;
      W.done.motors = true;
      laPlace(W, 'motors', 'Pacific Motors', { x: Fr.x0 + P.door * U, z: Fr.z0 - 1.6, y: LA_CURB });
      laShopActivity('motors', 0.6);
      yield;
      laAddActivity('motors:lounge', 'motors', 0.5, laMotorsLounge);
    }

// The files' colours are packed as three bytes on the scale the eye sees by (tools/blender/la-motors/pack.mjs): linear numbers again, once for each file
function laMotorsColours(rec) {
      if (rec.coloured) return; rec.coloured = true;
      const line = new Uint16Array(256).map((_, i) => { const v = i / 255; return Math.round((v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 65535); }), done = new Set();
      rec.scene.traverse(o => { const c = o.isMesh && o.geometry.attributes.color; if (!c || done.has(o.geometry) || !(c.array instanceof Uint8Array)) return; done.add(o.geometry); const a = new Uint16Array(c.array.length); for (let i = 0; i < a.length; i++) a[i] = i % 4 === 3 ? 65535 : line[c.array[i]]; o.geometry.setAttribute('color', new THREE.BufferAttribute(a, 4, true)); });
    }
// The two files' materials: one of each kind, the lamps by the town's night, paint drawn over the ground it lies on
function laMotorsDress(W, body) {
      const D = W.motors; if (!D.own) {
        D.own = { lit: laShopLampMat(), lamp: laPolNightMat({ nightMats: D.nights }, { color: 0xfff8e6, emissive: 0xffe2a3, on: 2.2, day: 0 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
          pane: new THREE.MeshStandardMaterial({ color: 0x9cc3dc, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.22, depthWrite: false }), paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
        [D.own.glow, D.own.pane, D.own.paint].forEach(m => { m.userData.laNoShare = true; if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m); });
      }
      laSetDress(body, D.own, !laLowShadows());
      body.traverse(o => { if (!o.isMesh) return; o.userData.keloStandIn = true; if (/pane|paint|lamp/.test(o.name)) o.castShadow = false; });   // (keloStandIn: one mesh a kind of surface: the follow view must not fade the whole room for one chair)
    }
// Lit from inside: the ceilings' lamps are many and the town has one lamp for all its rooms, so what they give is added to every surface inside the building
// (a point a hand before it lies in one of its rooms), and to nothing outside. k: how much of its colour a surface shows by them alone
const LA_MOTORS_LAMPS = { k: 0.34 };
function laMotorsLamps(W, mat) {
      const D = W.motors, P = LA_MOTORS, x = LA_ORIGIN.x + D.g.position.x, z = LA_ORIGIN.z + D.g.position.z;
      const U = D.lampU || (D.lampU = { kMoRoom: { value: [[P.west, P.off, P.front, P.mid], [P.off, P.east, P.ofront, P.parts], [P.off, P.serv, P.parts, P.mid], [P.shop, P.serv, P.mid, P.rear], [P.serv, P.east, P.parts, P.rear]].map(([a, b, c, d]) => new THREE.Vector4(x + a * LA_U, x + b * LA_U, z + c * LA_U, z + d * LA_U)) }, kMoTop: { value: [P.H, P.H, P.H, P.HS, P.HS].map(h => D.F + h * LA_U) }, kMoLit: { value: new THREE.Vector3().setScalar(LA_MOTORS_LAMPS.k) } });
      const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey, plain = prev === THREE.Material.prototype.onBeforeCompile;
      mat.onBeforeCompile = function (sh, r) {
        if (!plain) prev.call(this, sh, r);
        Object.assign(sh.uniforms, U);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 kMoRoom[5];\nuniform float kMoTop[5];\nuniform vec3 kMoLit;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 kN = inverseTransformDirection(normal, viewMatrix), kP = cameraPosition - inverseTransformDirection(vViewPosition, viewMatrix) * length(vViewPosition) + kN * 0.35; float kIn = 0.0; vec4 kB = vec4(min(kMoRoom[0].x, kMoRoom[1].x), max(kMoRoom[1].y, kMoRoom[4].y), kMoRoom[0].z, kMoRoom[4].w); if (kP.x > kB.x && kP.x < kB.y && kP.z > kB.z && kP.z < kB.w) for (int i = 0; i < 5; i++) { vec4 b = kMoRoom[i]; if (kP.x > b.x && kP.x < b.y && kP.z > b.z && kP.z < b.w && kP.y < kMoTop[i]) kIn = 1.0; } totalEmissiveRadiance += diffuseColor.rgb * kIn * kMoLit * (0.86 + 0.14 * kN.y + 0.08 * kN.x); }');
      };
      mat.customProgramCacheKey = () => (plain ? '' : key.call({ onBeforeCompile: prev })) + '|laMotorsLamps';
      mat.needsUpdate = true;
    }
// One part of a file, many times: spots [[x, z, size, turned]] in metres
function laMotorsMany(part, spots, y, list = null) {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), out = [];
      part.children.forEach(o => {
        o.updateMatrix(); const im = new THREE.InstancedMesh(o.geometry, o.material, spots.length);
        im.name = 'la-motors-' + o.name; im.userData.laKeep = true; im.castShadow = o.castShadow; im.receiveShadow = true; im.userData.castLocked = true; im.userData.base = o.matrix.clone();
        spots.forEach(([x, z, s = 1, r = 0], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x * LA_U, y, z * LA_U), q.setFromAxisAngle(up, r), new THREE.Vector3(s, s, s).multiplyScalar(LA_U)).multiply(o.matrix)));
        im.computeBoundingSphere(); im.computeBoundingBox(); out.push(im); (list || part.parent.parent).add(im);
      });
      return out;
    }
function laMotorsBuilding(W) {
      const D = W.motors, rec = laStudioGlbCache.get(LA_MOTORS_FILES[0]); if (D.building || !rec || !rec.scene) return;
      laMotorsColours(rec); const body = rec.scene.clone(true), P = LA_MOTORS, take = n => { const o = body.getObjectByName(n); if (o) o.removeFromParent(); return o; }; laMotorsDress(W, body);
      const lit = new Set(); body.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !Object.values(D.own).includes(o.material)) lit.add(o.material); }); D.floors.forEach(m => lit.add(m)); lit.forEach(m => laMotorsLamps(W, m));
      const hang = (o, x, z, into = D.g) => { if (!o) return null; const h = new THREE.Group(); h.name = 'la-motors-' + o.name; h.userData.laKeep = true; o.scale.setScalar(LA_U); h.add(o); h.position.set(x * LA_U, D.F, z * LA_U); into.add(h); return h; };
      [['Roof', D.roof], ['WorkRoof', D.wroof]].forEach(([n, into], i) => { const h = hang(take(n), 0, 0, into); if (h) { D.roofPlain[i].removeFromParent(); laDisposeObject(D.roofPlain[i]); } });
      D.slides = [hang(take('SlideL'), P.door - 0.95, P.front), hang(take('SlideR'), P.door + 0.95, P.front)]; D.restDoor = hang(take('RestDoor'), P.X(610) + 0.045, P.Z(1600));
      D.parts = {}; ['Show', 'Rooms', 'Work', 'Parts'].forEach(n => { D.parts[n] = hang(take(n), 0, 0); if (D.parts[n]) D.parts[n].traverse(o => { if (o.isMesh && n !== 'Show') o.castShadow = false; if (o.isMesh && !o.material.transparent) o.renderOrder = -1; }); });   // (the sun comes into the showroom only: the offices' windows look north)
      body.position.y = D.F; body.traverse(o => { if (o.isMesh && !o.material.transparent) o.renderOrder = -5; });   // (its walls first: they hide the lot, or the street)
      D.g.add(body); D.plain.removeFromParent(); laDisposeObject(D.plain); D.building = body; laOnLayers(D.g);
    }
function laMotorsSite(W) {
      const D = W.motors, rec = laStudioGlbCache.get(LA_MOTORS_FILES[1]); if (D.site || !rec || !rec.scene) return;
      laMotorsColours(rec); const body = rec.scene.clone(true), P = LA_MOTORS, g = new THREE.Group(), take = n => { const o = body.getObjectByName(n); if (o) o.removeFromParent(); return o; }; laMotorsDress(W, body); g.name = 'la-motors-site'; g.userData.laKeep = true;
      body.position.y = D.A; g.add(body); body.traverse(o => { if (o.isMesh && /matte|satin/.test(o.name)) o.renderOrder = -1; }); laMotorsMany(take('Lamp'), P.lamps, D.A, g);
      laMotorsFence(D, body.getObjectByName('Fence'));
      const near = take('Shrub'), far = take('ShrubFar'), S = P.shrubs.map(([x, z, s], i) => [x, z, s, i * 2.1]); D.shrubs = { S, near: laMotorsMany(near, S, D.A + 0.1, g), far: laMotorsMany(far, S, D.A + 0.1, g), at: 0 }; [...D.shrubs.near, ...D.shrubs.far].forEach(laMotorsShade);
      D.g.add(g); D.site = g; laOnLayers(g); laMotorsShrubs(W, camera.position);
    }
// The shrubs near the lens leaf by leaf, those further off as one plain shape
const LA_MOTORS_SEEN = { swap: 170, show: 130, rooms: 90, work: 75, parts: 42, shrub: 40, fence: 24, shade: 95 };
function laMotorsShade(o) {   // (a shrub's shadow is one closed shape, in the same file in a colour of its own: 90 faces for up to 860)
      const g = o.geometry, c = g.attributes.color, own = [], shade = [], I = g.index.array; for (let i = 0; i < I.length; i += 3) (c.getX(I[i]) > 0.9 && c.getY(I[i]) < 0.05 && c.getZ(I[i]) > 0.9 ? shade : own).push(I[i], I[i + 1], I[i + 2]);
      if (!shade.length) return; const A = g.index.array.constructor, pic = new THREE.BufferAttribute(new A(own), 1), sh = new THREE.BufferAttribute(new A(shade), 1); g.setIndex(pic);
      o.onBeforeShadow = (r, q, cam, sun, geo) => { geo.index = sh; }; o.onAfterShadow = (r, q, cam, sun, geo) => { geo.index = pic; };
    }
function laMotorsShrubs(W, c) {
      const D = W.motors, H = D.shrubs; if (!H) return;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), ox = c.x - LA_ORIGIN.x - D.g.position.x, oz = c.z - LA_ORIGIN.z - D.g.position.z, on = H.S.map(([x, z]) => Math.hypot(x * LA_U - ox, z * LA_U - oz, c.y) < LA_MOTORS_SEEN.shrub), key = on.map(Number).join('');
      if (key === H.key) return; H.key = key;
      [[H.near, true], [H.far, false]].forEach(([list, want]) => list.forEach(im => { let n = 0; H.S.forEach(([x, z, k, r], i) => { if (on[i] === want) im.setMatrixAt(n++, m.compose(v.set(x * LA_U, D.A + 0.1, z * LA_U), q.setFromAxisAngle(up, r), s.setScalar(k * LA_U)).multiply(im.userData.base)); }); im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; if (n) im.computeBoundingSphere(); }));
    }
// What can be seen of the building's inside from a point, by its doors and windows (metres on the plan): the workshop by its bays in the south and the garage door in the west,
// the showroom by its glass in the north and the west and down the corridor from the east door. With a roof off, everything
function laMotorsSees(W, c) {
      const D = W.motors, P = LA_MOTORS, S = LA_MOTORS_SEEN, x = (c.x - LA_ORIGIN.x - D.g.position.x) / LA_U, z = (c.z - LA_ORIGIN.z - D.g.position.z) / LA_U, y = c.y / LA_U, off = Math.hypot(Math.max(P.west - x, 0, x - P.east), Math.max(P.front - z, 0, z - P.rear), Math.max(0, y - 5.6)) * LA_U;
      if (!D.roof.visible || !D.wroof.visible) return { off, Show: true, Rooms: true, Work: true, Parts: true };
      const inside = x > P.west && x < P.east && z > P.front && z < P.rear && y < P.HS, north = z < P.ofront + 0.2, west = x < P.west + 0.2, east = x > P.east - 0.2, south = z > P.rear - 0.2, shop = inside && x > P.shop && x < P.serv && z > P.mid, back = inside && x > P.serv && z > P.parts, office = inside && x > P.off && x < P.serv && z < P.mid;
      const front = inside && x < P.off && z < P.mid, desk = inside && x > P.serv && z < P.parts, garage = x < P.shop + 0.2 && z > P.mid;
      return {
        off, Show: off < S.show && (front || office || desk || north || west || (east && z > 2 && z < 15)),
        Rooms: off < S.rooms && (front || office || desk || shop || back || north || (east && z < P.rear) || (west && z < P.mid)),
        Work: off < S.work && (shop || back || office || south || garage),
        // (from outside only through an open bay and the door behind it)
        Parts: off < S.parts && (shop || back || desk || (east && y > 3) || (south && x < P.serv && [14.8, 15.7, 16.7].some(d => { const at = x + (P.serv - x) * (z - P.rear) / (z - d); return P.mids.some(m => Math.abs(at - m) < 1.65); })))
      };
    }
// Each frame: the doors. Twice a second: the files put in where that is not seen (far off or out of the picture), rooms drawn only when one can see in
function laMotorsTick(W, dt) {
      const D = W.motors, h = typeof indoorTrip !== 'undefined' && indoorTrip.pos, P = LA_MOTORS, now = performance.now();
      if (D.slides && D.slides[0]) {
        const near = h && Math.hypot(h.x - LA_ORIGIN.x - D.g.position.x - P.door * LA_U, h.z - LA_ORIGIN.z - D.g.position.z - P.front * LA_U) < 4.6 ? 1 : 0, k = D.slide + Math.max(-1, Math.min(1, near - D.slide)) * (1 - Math.exp(-5 * Math.min(0.1, dt || 0.016)));
        if (Math.abs(k - D.slide) > 1e-4) { D.slide = k; D.slides.forEach((o, i) => { o.position.x = (P.door + (i ? 0.95 : -0.95) * (1 + 0.93 * k)) * LA_U; }); }
        D.slides.forEach(o => { o.position.z = (P.front + (D.slide > 0.002 ? 0.075 : 0.0)) * LA_U; });
      }
      if (now - (D.sorted || 0) > 120 && D.building && D.site) laMotorsCars(D, camera.position);
      if (now - (D.at || 0) < 500) return; D.at = now;
      const c = camera.position, dx = Math.max(0, Math.abs(c.x - LA_ORIGIN.x - D.x) - P.W * LA_U / 2), dz = Math.max(0, Math.abs(c.z - LA_ORIGIN.z - D.z) - P.D * LA_U / 2), lot = Math.hypot(dx, dz, Math.max(0, c.y - 20));
      if (!D.building || !D.site) {
        const F = D.cut || (D.cut = { f: new THREE.Frustum(), m: new THREE.Matrix4(), b: new THREE.Box3() });
        F.b.min.set(LA_ORIGIN.x + D.g.position.x, 0, LA_ORIGIN.z + D.g.position.z); F.b.max.set(F.b.min.x + P.W * LA_U, 14, F.b.min.z + P.D * LA_U);
        if (D.now || lot > LA_MOTORS_SEEN.swap || !F.f.setFromProjectionMatrix(F.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsBox(F.b)) { if (!D.building) laMotorsBuilding(W); else laMotorsSite(W); }
      }
      // the cars indoors stand in the lamps' light too; after dark, to eyes used to it, those give less than by day
      if (D.building && D.indoors.length) D.indoors = D.indoors.filter(c => { if (!c.userData.blenderModel) return true; const own = new Set(); c.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !Object.values(laCarMats()).includes(o.material)) own.add(o.material); }); own.forEach(m => laMotorsLamps(W, m)); D.by = null; c.traverse(o => { if (o.isMesh && !o.material.transparent) o.renderOrder = -3; }); return false; });
      // (the lot's lamps after dark only, whatever the clouds do)
      if (typeof SKY_STATE !== 'undefined' && Number.isFinite(SKY_STATE.night)) { const dark = Math.min(1, Math.max(SKY_STATE.night, (SKY_STATE.dusk || 0) * (SKY_STATE.hour > 12 ? 0.7 : 0.2))); D.nights.forEach(n => { n.mat[n.prop] = n.on * dark; }); }
      if (D.lampU) { const n = laMotorsNight(), k = LA_MOTORS_LAMPS.k * (1 - 0.45 * n); D.lampU.kMoLit.value.set(k * (1 + 0.08 * n), k, k * (1 - 0.16 * n)); }   // (a little warmer then, against the night's blue)
      if (D.parts) {
        const see = laMotorsSees(W, c), show = (o, on) => { if (o && o.visible !== on) { o.visible = on; o.userData.solidKept = !on; } };
        for (const n of ['Show', 'Rooms', 'Work', 'Parts']) show(D.parts[n], see[n]);
        D.bays.forEach(o => show(o, see.Work)); D.cars.forEach(o => show(o, see.Show));
        // (what stands in the showroom and the bays throws its shadow as long as one is near enough to see it on their floors)
        const by = see.off < 32; if (D.by !== by) { D.by = by; [D.parts.Show, ...D.cars, ...D.bays].forEach(o => o && o.traverse(q => { if (q.isMesh && q.userData.casts === undefined) q.userData.casts = q.castShadow; if (q.isMesh) q.castShadow = by && q.userData.casts; })); }
        // (from the street nobody sees the shadows on the roof, nor those of the units there; the decks and walls keep the sun out all the same)
        const up = c.y > 9; if (D.up !== up) { D.up = up; [D.roof, D.wroof].forEach(o => o.traverse(q => { if (q.isMesh && /Roof_(metal|satin)/.test(q.name)) q.castShadow = up; })); }
      }
      laMotorsShrubs(W, c); laMotorsFar(W, c); if (!D.building || !D.site) laMotorsCars(D, c);
    }
function laMotorsCars(D, c) { D.sorted = performance.now(); D.parked.sort(c.x - LA_ORIGIN.x - D.g.position.x, c.z - LA_ORIGIN.z - D.g.position.z, c.y, laMotorsShaded(D), laMotorsBehind(D, c));
    }
// A car behind the building from an eye lower than its roofs: every line to it, its length and width and a metre and a half round it for its shadow, goes through the offices or the
// workshop. Two metres of the building do not count at its edges (asked eight times a second: nobody sees one come), nor a line in by the garage door
function laMotorsBehind(D, c) {
      const P = LA_MOTORS, U = LA_U, x = (c.x - LA_ORIGIN.x - D.g.position.x) / U, z = (c.z - LA_ORIGIN.z - D.g.position.z) / U, m = 2, B = [P.off + m, P.east - m, P.ofront, P.rear - m], C = [P.shop + m, P.east - m, P.mid, P.rear - m], door = [P.Z(1410) - 0.3, P.Z(1340) + 0.3];
      if (c.y > 4 * U || (x > P.west && x < P.east && z > P.front && z < P.rear)) return () => false;
      const cuts = (Q, a, b) => { let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[x, a - x, Q[0], Q[1]], [z, b - z, Q[2], Q[3]]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; } const u = (lo - p) / d, v = (hi - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t1 > t0; };
      return (s, kind) => {
        if (s.y !== undefined) return false; const K = LA_MOTORS_CARS[kind], cx = s.x / U, cz = s.z / U, R = Math.hypot(K.l, K.w) + 1.5, d = Math.hypot(cx - x, cz - z) || 1, ax = -(cz - z) / d * R, az = (cx - x) / d * R;
        return [-1, 0, 1].every(k => { const a = cx + ax * k, b = cz + az * k; if (x < P.shop && a > P.shop) { const at = z + (b - z) * (P.shop - x) / (a - x); if (at > door[0] && at < door[1]) return false; } return cuts(B, a, b) || cuts(C, a, b); });
      };
    }
// Does the sun's shadow box (js/realism.js: a square in the light's own view) reach a place on the lot? Asked twice a second, so ten units wider than it is
function laMotorsShaded(D) {
      const cam = typeof sunLight !== 'undefined' && sunLight.shadow && sunLight.shadow.camera, T = cam && sunLight.target.position; if (!cam || !Number.isFinite(cam.right)) return () => true;
      const L = new THREE.Vector3().subVectors(sunLight.position, T).normalize(), X = new THREE.Vector3(0, 1, 0).cross(L); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); const Y = new THREE.Vector3().crossVectors(L, X), ox = LA_ORIGIN.x + D.g.position.x - T.x, oz = LA_ORIGIN.z + D.g.position.z - T.z, R = cam.right + 10;
      return (x, z) => Math.abs((x + ox) * X.x + (z + oz) * X.z) < R && Math.abs((x + ox) * Y.x + (z + oz) * Y.z) < R;
    }
// The fence: every face of its 20 mm pickets close by, from further off only the two along the fence (a picket has eight triangles, in the file's order the first two and the
// fifth and sixth: tools/blender/la-motors/site.py fence)
function laMotorsFence(D, part) {
      if (!part) return; part.traverse(o => { if (o.isMesh) D.fence = o; }); const g = D.fence.geometry, I = g.index.array; D.fenceAll = g.index; D.fenceFew = new THREE.BufferAttribute(I.filter((_, i) => (i / 3 | 0) % 4 < 2), 1);
    }
// ... and what stands out of the sun's shadow box, wherever that lies, throws no shadow
function laMotorsFar(W, c) {
      const D = W.motors, S = LA_MOTORS_SEEN; if (!D.fence) return;
      const L = LA_MOTORS.lot, x = (c.x - LA_ORIGIN.x - D.g.position.x) / LA_U, z = (c.z - LA_ORIGIN.z - D.g.position.z) / LA_U, out = Math.hypot(Math.max(L.x0 - x, 0, x - L.x2), Math.max(L.z0 - z, 0, z - L.z1), c.y > 6 ? c.y / LA_U - 3 : 0), d = (out > 0 ? out : Math.min(x - L.x0, L.x2 - x, z - L.z0, L.z1 - z, Math.abs(x - L.x1))) * LA_U;
      const want = d < S.fence ? D.fenceAll : D.fenceFew; if (D.fence.geometry.index !== want) D.fence.geometry.setIndex(want); const t = controls.target, tx = (t.x - LA_ORIGIN.x - D.g.position.x) / LA_U, tz = (t.z - LA_ORIGIN.z - D.g.position.z) / LA_U; D.fence.castShadow = Math.min(out, Math.hypot(Math.max(L.x0 - tx, 0, tx - L.x2), Math.max(L.z0 - tz, 0, tz - L.z1))) * LA_U < S.shade;
    }
// (for a check: both files in, now)
async function laMotorsReady(W) { await Promise.all(LA_MOTORS_FILES.map(f => laLoadStudioGlb(f))); W.motors.now = true; laMotorsBuilding(W); laMotorsSite(W); }
// A while in the showroom: now and then a coffee from the machine first, then a sofa in the waiting lounge with the cars before him, and before he goes
// perhaps his hands washed in the restroom, whose door he opens and shuts behind him
async function laMotorsLounge(W2) {
      if (!(await laGoTo('motors', W2))) return;
      const s = W2 && W2.shops && W2.shops.motors;
      if (!s) return;
      const M = LA_MOTORS, F = LA_CURB + 0.06, P = (x, z, y) => { const p = laShopToLocal(s, x * LA_U, z * LA_U); return { x: p.x, z: p.z, y: y !== undefined ? y : F }; };
      const V = (x, y, z) => { const p = P(x, z); return new THREE.Vector3(p.x + LA_ORIGIN.x, F + y * LA_U, p.z + LA_ORIGIN.z); };
      const line = 'One day, maybe. That red one\'s my favourite.', wantsCup = typeof laCafeCup === 'function' && Math.random() < 0.6, washes = Math.random() < 0.4, tries = Math.random() < 0.6, isle = 5.55;
      let inside = false, cup = null;
      try {
        laShowRoomOf(s, true);
        inside = true;
        // (in by the doors, down the aisle between the cars and the lounge, round the greeting desk's end)
        await laWalkLocal([P(M.door, -0.25, LA_CURB), P(M.door, 3.2), P(M.door, isle)]);
        if (tries) { await laMotorsSit(W2, P); await laWalkLocal([P(M.door, isle)]); }
        await laWalkLocal([P(23.3, isle)]);
        if (wantsCup) cup = await laMotorsCoffee(P, V);
        const standW = P(23.8, 4.2), seatW = P(24.58, 4.2);
        await laWalkLocal([P(23.8, isle), standW]);
        laFace(laShopYaw(s, -Math.PI / 2));
        await laWait(300);
        // down on to the sofa, looking at the cars
        const sx = standW.x + LA_ORIGIN.x, sy = standW.y, sz = standW.z + LA_ORIGIN.z;
        const tx = seatW.x + LA_ORIGIN.x, ty = F + 0.44 * LA_U - (KELO_LEG_Y - KELO_THIGH_R), tz = seatW.z + LA_ORIGIN.z;
        await laTakeSeat({ x: tx, y: ty, z: tz });
        state.moodTitle = 'Sitting in the lounge at Pacific Motors';
        state.speechBubble = line;
        // a good sit (js/jobtimes.js la.dealer.lounge)
        const tSeat = Date.now();
        if (cup && carriedObject === cup) await laEatIt('coffee', { seated: true, drink: true, keep: true, title: 'Having a coffee at Pacific Motors', key: 'la.dealer.lounge', t0: tSeat, lines: [line, 'What a shine on that one.', 'Good coffee, for a car dealer.', 'I could look at these all day.'] });
        else {
          await laWait(6000);
          if (typeof laJobFill === 'function') await laJobFill('la.dealer.lounge', tSeat, async k => { state.speechBubble = ['What a shine on that one.', 'Comfy sofa.', 'I could look at these all day.'][k % 3]; await laWait(5000 + Math.random() * 3000); });
        }
        await laLeaveSeat({ x: sx, y: sy, z: sz });
        if (state.speechBubble === line) state.speechBubble = '';
        await laWalkLocal([P(23.8, isle)]);
        if (cup && carriedObject === cup) await laMotorsCupBack(cup, P, V);
        if (washes) await laMotorsWash(W2, s, P, V, isle);
        laLeaving(laWorld, 'motors');
        await laWait(800);
        await laWalkLocal([P(M.door, isle), P(M.door, 3.2), P(M.door, -0.25, LA_CURB)]);
      } finally {
        if (typeof indoorTrip !== 'undefined' && indoorTrip) indoorTrip.pose = null;
        if (typeof state !== 'undefined' && state && state.speechBubble === line) state.speechBubble = '';
        if (cup && typeof carriedObject !== 'undefined' && carriedObject === cup) setCarriedObject(null);
        if (cup && cup.parent) cup.parent.remove(cup);
        if (W2 && W2.motors) W2.motors.rest = 0;
        if (inside && typeof laWorld !== 'undefined' && laWorld && typeof laShowRoomOf === 'function') laShowRoomOf(s, false);
      }
    }
// He tries the blue SUV: round its tail to the driver's door, opens it, gets in, shuts it, his hands on the wheel, looks about, and out again, the door shut
// behind him. at, seat, wheel, handles: in metres in the car's own frame (x ahead, z to its right; tools/blender/la-motors/cars.json has the seat and wheel: the seat run 6 cm forward for
// him, its foam 5 cm down under his weight)
const LA_MOTORS_SUV = { car: 'la-motors-show-1', price: [17.52, 1.05, 6.35], seat: [0.29, 0.63, -0.3778], wheel: [0.58, 0.895, -0.3778], tilt: 22, rim: 0.185, open: 1.0, beside: [0.1, -1.4], clear: [-0.32, -1.38], shut: [-0.12, -1.78], tail: [-2.95, -1.5], outer: [-0.86, 0.94, -0.02], edge: [-0.95, 0.98, 0.02], inner: [-0.6, 0.78, 0.1] };
async function laMotorsSit(W, P) {
      const K = LA_MOTORS_SUV, U = LA_U, car = W.motors.g.children.find(o => o.name === K.car), door = car && car.userData.door; if (!door || !car.userData.blenderModel) return false;
      const at = (x, y, z) => car.localToWorld(new THREE.Vector3(x * U, y * U, z * U)), on = ([x, z]) => { const p = at(x, 0, z); return { x: p.x - LA_ORIGIN.x, z: p.z - LA_ORIGIN.z, y: LA_CURB + 0.06 }; };
      const yaw = car.rotation.y, a = K.tilt * Math.PI / 180, rim = s => at(K.wheel[0] + 0.05 * Math.sin(a), K.wheel[1] + 0.05 * Math.cos(a), K.wheel[2] + s * K.rim * 0.96), grip = h => door.localToWorld(new THREE.Vector3((h[0] + (h === K.inner ? 0.42 * Math.min(1, -door.rotation.y) : 0)) * U, h[1] * U, h[2] * U));
// the door to an opening, his hand on it (r: the arm at his own left, js/kelo-ik.js; inside it slides along the arm rest's pull, towards the hinge the further the door stands open) as long as it is in his reach (his shoulder's height, 62 cm round him)
      const swing = async (to, h, near = 0.62) => {
        const from = door.rotation.y, me = keloGroup.position, hold = () => { const p = grip(h); return Math.hypot(p.x - me.x, p.z - me.z) < near * U ? (h === K.inner ? { l: null, r: p } : { l: p, r: null }) : null; };
        setKeloReach(hold, 60000, { held: h !== K.inner }); await laWait(700);
        try { await laTween(1400, k => { door.rotation.y = from + (to - from) * k * k * (3 - 2 * k); }); } finally { clearKeloReach(hold); }
      };
      const top = car.position.y + K.seat[1] * U - (KELO_LEG_Y - KELO_THIGH_R), turn = laKuberTurn;
      try {
        // (he asks at the greeting desk, reads the price stand, then goes round the car's tail)
        const D = LA_MOTORS.door, eye = (x, y, z) => { const q = P(x, z), v = new THREE.Vector3(q.x + LA_ORIGIN.x, LA_CURB + 0.06 + y * U, q.z + LA_ORIGIN.z), f = () => v; laFace(Math.atan2(v.x - indoorTrip.pos.x, v.z - indoorTrip.pos.z)); setKeloFocus(f); return () => clearKeloFocus(f); };
        await laWalkLocal([P(D, 8.35), P(22.6, 8.4)]); let off = eye(22.6, 1.1, 7.2); state.moodTitle = 'At the reception of Pacific Motors'; state.speechBubble = 'Hello! May I sit in the blue SUV?'; await laWait(3200); state.speechBubble = 'Thank you, I\'ll be careful!'; await laWait(1800); off();
        await laWalkLocal([P(D, 8.35), P(18.1, 7.05)]); off = eye(...K.price); state.moodTitle = 'Looking at the price of the blue SUV'; state.speechBubble = '$38,900. That is a lot of gardening.'; await laWait(4200); off();
        await laWalkLocal([P(17.6, 7.33), on(K.tail), on(K.clear)]);
        state.moodTitle = 'Trying the blue SUV at Pacific Motors'; state.speechBubble = 'What a door. Nice and solid.';
        const h = grip(K.outer), p = indoorTrip.pos; await turn(Math.atan2(h.x - p.x, h.z - p.z)); await swing(-K.open, K.outer);
        indoorTrip.into = car; const step = on(K.beside); await laWalkLocal([step], 1.0); await turn(yaw + Math.PI);
        const s = at(...K.seat); p.x = s.x; p.z = s.z; p.y = top; indoorTrip.rotY = yaw + Math.PI / 2; indoorTrip.pose = () => keloAction('carSeat');
        await laKuberSeatClip('in');
        // (he leans out for the pull, and back in with the door)
        indoorTrip.pose = () => keloAction(door.rotation.y < -0.25 ? 'carPull' : 'carSeat'); await laWait(300); await swing(0, K.inner, 0.95);
        const hands = () => ({ l: rim(-1), r: rim(1) }); setKeloReach(hands);
        const t0 = Date.now(), says = ['It fits me like a glove.', 'You sit nice and high in here.', 'New car smell. I like it.', 'One day I drive this along the coast.'];
        await laWait(4000); await laJobFill('la.dealer.car', t0, async k => { state.speechBubble = says[k % says.length]; await laWait(5000); });
        clearKeloReach(hands); await laWait(500); await swing(-K.open, K.inner, 0.95);
        indoorTrip.pose = null; p.x = step.x + LA_ORIGIN.x; p.z = step.z + LA_ORIGIN.z; p.y = step.y; indoorTrip.rotY = yaw + Math.PI; await laKuberSeatClip('out');
        await laWalkLocal([on(K.shut)], 1.0); indoorTrip.into = null; const q = grip(K.edge); await turn(Math.atan2(q.x - p.x, q.z - p.z)); await swing(0, K.edge);
        state.speechBubble = ''; await laWalkLocal([on(K.tail), P(LA_MOTORS.door, 7.33)]); return true;
      } finally { clearKeloReach(); indoorTrip.pose = null; indoorTrip.into = null; door.rotation.y = 0; }
    }
// The coffee machine on the lounge's worktop: a cup under its spout, the button, the coffee runs in, he takes it
const LA_MOTORS_SPOUT = [24.68, 0.96, 6.28];
async function laMotorsCoffee(P, V) {
      const cup = await laCafeCup(); if (!cup) return null;
      const at = V(...LA_MOTORS_SPOUT); cup.userData.sip(1); cup.position.copy(at); scene.add(cup);
      await laWalkLocal([P(23.95, 6.0)]); await laStepNear(at, 0.88);   // (nearer his chest was 5 cm in the worktop)
      state.moodTitle = 'Getting a coffee at Pacific Motors'; state.speechBubble = 'A coffee while I look.';
      indoorTrip.pose = () => keloAction('machine');
      try { await laWait(1400); await laTween(4200, k => { cup.userData.sip(1 - k); }); } finally { indoorTrip.pose = null; }
      await laWait(400); await laTake(cup, at, { want: 0.88 }); return cup;
    }
async function laMotorsCupBack(cup, P, V) {
      const at = V(24.62, 0.92, 6.72); await laWalkLocal([P(23.95, 6.3)]); await laStepNear(at, 0.88);
      await new Promise(done => { setCarriedObject(null, 0, { to: at.clone(), placed: done }); setTimeout(done, 4000); });
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled(); await laWait(300);
    }
// The restroom's door: 0 shut, 1 open (it swings in, on its hinge)
async function laMotorsRestDoor(W, to) {
      const D = W.motors; if (!D || !D.restDoor) return;
      // (his hand on its lever as far as he reaches, 75 cm)
      const from = D.rest, me = keloGroup && keloGroup.position, grip = () => { D.restDoor.updateMatrixWorld(true); const p = D.restDoor.localToWorld(new THREE.Vector3(0.78 * LA_U, 1.01 * LA_U, 0)); return me && Math.hypot(p.x - me.x, p.z - me.z) < 0.75 * LA_U ? { l: p, r: null } : null; };
      setKeloReach(grip, 30000, { held: true });
      try { await laWait(600); await laTween(1100, k => { D.rest = from + (to - from) * k * k * (3 - 2 * k); D.restDoor.rotation.y = -1.45 * D.rest; }); } finally { clearKeloReach(grip); }
    }
async function laMotorsWash(W, s, P, V, isle) {
      const x = 23.25, face = (a, b) => laFace(Math.atan2(b.x - a.x, b.z - a.z));
      await laWalkLocal([P(LA_MOTORS.door, isle), P(LA_MOTORS.door, 8.35), P(x, 8.45), P(x + 0.1, 8.78)]); face(P(x + 0.1, 8.78), P(x + 0.3, 9.33));
      await laMotorsRestDoor(W, 1); await laWalkLocal([P(x, 9.6), P(23.75, 9.98)]); face(P(23.75, 9.98), P(23.3, 9.5)); await laMotorsRestDoor(W, 0);
      const tap = V(24.77, 0.95, 10.73); await laWalkLocal([P(24.0, 10.73)]); await laStepNear(tap);
      state.moodTitle = 'Washing his hands at Pacific Motors'; state.speechBubble = 'Clean hands for clean cars.'; indoorTrip.pose = () => keloAction('machine');
      try { await laWait(5200); } finally { indoorTrip.pose = null; }
      state.speechBubble = '';
      await laWalkLocal([P(23.75, 9.98)]); face(P(23.75, 9.98), P(x + 0.3, 9.33)); await laMotorsRestDoor(W, 1); await laWalkLocal([P(x, 9.6), P(x + 0.1, 8.78)]); face(P(x + 0.1, 8.78), P(x, 9.5)); await laMotorsRestDoor(W, 0);
      await laWalkLocal([P(LA_MOTORS.door, 8.35)]);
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
