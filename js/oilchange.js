// Kelo-bot-1 — js/oilchange.js
// Loaded after js/garagehall.js. The oil change in the garage hall with the real tools (BUG-82), for every machine it takes:
//   lift4    cars and pickups up on the four-post lift
//   columns  big machines on wheels up on the four column lifts, just high enough for him
//   floor    tracked and drum machines (column lifts take a machine by its wheels): they stay on the floor, the oil
//            comes out of a drain valve at the side
// A hydraulic repair (oilJob.hyd) is the same work at the hydraulic tank of each of them, and its leaking line: js/trackservice.js.
// The drain pan stands by the waste drums with the wrench and the filter wrench on its grate. He lays the new filters on it,
// rolls it on its casters by its handle to the machine, takes each tool off the grate and lays it back, rolls the pan
// to the drums, pumps the old oil over, and brings the fresh oil from the shelf (a jug, or the oil dolly for a big engine).
// Everything has its place in the hall and goes there and back in his hands: nothing shows up or goes away by itself.
// Lengths are units (1.6 a metre) unless they say metres. What is done is saved on the vehicle: v.oilDone.
const OIL_U = 1.6;
const OIL_FLOOR_KINDS = new Set(['excavator', 'dozer', 'paver', 'soilroller', 'tandemroller']);
const OIL_HOME = { pan: { x: -14.95, z: 10.6, h: 0 }, dolly: { x: -15.05, z: 6.75, h: Math.PI / 2 }, hyd: { x: -8.3, z: -11.95, h: 0 }, drums: [{ x: -14.9, z: 8.2 }, { x: -14.9, z: 9.3 }], shelf: { x: -15.62, z: 4.9 } };
// (len: middle to grip; gy: the grip over the floor; him: he stands this far past the grip; half: for the way it needs)
const OIL_ROLL = { pan: { len: 1.3, gy: 1.1, half: 0.85, him: 0.48 }, dolly: { len: 0.62, gy: 1.12, half: 0.45, him: 0.48 } }, OIL_HIM = 0.36;
// (him: this one is held further off: its bar lies close to its drum, he goes round tightly with it, and at 0.36 the bar went 8 cm into his trunk)
const oilHimOff = R => R.len + (R.him || OIL_HIM);
// On the grate (metres, the pan's own frame, its handle toward -x, he works from its +z side)
const OIL_GRATE = 0.142;
const OIL_SLOT = { wrench: [-0.10, 0.20], filterWrench: [-0.41, 0.09], filterNew: [0.26, 0.15], filterOld: [0.34, -0.06], airNew: [-0.22, -0.10], airOld: [0.06, -0.12], rings: [0.06, 0.12] };
const OIL_PLUG_Y = 2.12;       // the drain plug over the floor when the machine is up: over his shoulders, in reach
const OIL_UNDER_Y = 2.62;      // the underside over him there
const OIL_JUG_L = 6;           // up to this many litres come out of the jug

let oilKit = null;             // what stands in the hall: { pan, dolly, tools, shelf ... }
let oilJob = null;             // { v, S, rig } while an oil change runs

// --- The things ------------------------------------------------------------------------------------------
const oilMasters = {};
// A real model (js/realmodels.js), metres, its copies sharing one set of materials
async function oilModel(name) {
      if (oilMasters[name]) return oilMasters[name].clone(true);
      const entry = realModelEntry(name.toLowerCase()), src = entry && await loadRealModelFile(entry);
      if (!src) return null;
      if (!oilMasters[name]) { oilMasters[name] = copyRealModel(src); oilMasters[name].userData.realModelFile = entry.file; }
      return oilMasters[name].clone(true);
    }
function oilGroup(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; }
function oilAirFilter() {
      const g = new THREE.Group();
      mmBox(g, 0.28, 0.045, 0.2, 'orange', 0, 0, 0); mmBox(g, 0.25, 0.006, 0.17, 'white', 0, 0.043, 0);
      return g;
    }
// An O-ring lying flat, metres: 3.6 cm across
function oilRing() { const m = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0027, 8, 24), mmMat('rubber')); m.rotation.x = Math.PI / 2; m.castShadow = true; return m; }
let oilKitLoading = null;
function oilKitBuild() {
      if (oilKit || oilKitLoading) return oilKitLoading || Promise.resolve(oilKit);
      return (oilKitLoading = oilKitMake().catch(e => { console.warn('oil change things', e); return null; }).then(k => { oilKitLoading = null; oilKit = k; oilPanAsLeft(); if (k && typeof renderer !== 'undefined' && renderer && !oilBusy()) { oilUnseen = true; k.root.visible = false; oilStillOn(); } return k; }));
    }
// After a reload in the middle of an oil change: the pan stands beside the machine as he left it, with what lies on it
function oilPanAsLeft() {
      const K = oilKit, v = K && (state.vehicles || []).find(q => q.hallStay && [q.oilDone, q.hydDone].some(d => d && Array.isArray(d.pan))), D = v && [v.oilDone, v.hydDone].find(d => d && Array.isArray(d.pan));
      if (!D) return;
      const [x, z, h, heavy] = D.pan, air = D === v.oilDone && Boolean(maintParts(v).airFilter);
      oilFilterSize(heavy);
      oilPut(K.pan, { x, z, h }); oilPanLevel(D.lv || 0);
      K.filterNew.visible = !D.filter; K.filterOld.visible = Boolean(D.filter); K.ringOld.visible = Boolean(D.seals); K.airNew.visible = air && !D.air; K.airOld.visible = air && Boolean(D.air);
    }
const OIL_CAN_R = 0.059;   // (the filter's radius, metres)
function oilFilterSize(heavy) { const K = oilKit, s = heavy ? [1, 1, 1] : [0.68, 0.42, 0.68]; K.shelfFilter.scale.set(...s.map(q => q * OIL_U)); [K.filterNew, K.filterOld].forEach(f => f.scale.set(...s)); }
// They stand there from the moment the hall's inside is shown, a visit or only a look round. Made while he plays, before he comes there:
// made, joined and sent to the graphics card in the moment he drove past, they held the picture up for a tenth of a second (three frames)
let oilKitTries = 0;
if (typeof perfEvery === 'function') perfEvery(2000, () => { if (!oilKit && !oilKitLoading && oilKitTries < 5 && wnBuilt.hall && wnBuilt.hall.userData.inside && (typeof shaderWarmPlaying !== 'function' || shaderWarmPlaying())) { oilKitTries++; oilKitBuild(); } });
if (typeof wnShowInsides === 'function') { const oilBaseInsides = wnShowInsides; wnShowInsides = function (near) { oilBaseInsides(near); if (near && !oilKit && wnBuilt.hall && wnBuilt.hall.userData.inside) oilKitBuild(); }; }
// The next frame, or soon where none come (a tab nobody looks at). No picture, no pause
function oilNextFrame() { return typeof renderer === 'undefined' || !renderer ? null : new Promise(r => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 150); }); }
async function oilKitMake() {
      const room = wnBuilt.hall && wnBuilt.hall.userData.inside;
      if (!room || typeof realModelEntry !== 'function') return null;
      const names = { pan: 'oil drain pan', wrench: 'combination wrench', filterWrench: 'oil filter wrench', filter: 'heavy-duty oil filter', jug: 'jug of engine oil', funnel: 'funnel', dipstick: 'dipstick', drum: 'waste oil drum' }, M = {};
      await Promise.all(Object.entries(names).map(async ([k, n]) => { M[k] = await oilModel(n); }));
      if (Object.values(M).some(m => !m)) return null;
      const K = { root: oilGroup(room, 0, HALL_FLOOR_Y, 0), tools: {}, M };
      // (over some frames, and never seen half made: hidden in between. While a piece is worked on it and the hall's inside are switched
      // on, its signs look for what is there to hang on)
      let was = room.visible; room.visible = true;
      const rest = async () => { room.visible = was; K.root.visible = false; await oilNextFrame(); was = room.visible; room.visible = K.root.visible = true; };
      try {
      // The pan: its oil its own part, a towing handle on its pull, what he works with on its grate
      const pan = K.pan = { g: oilGroup(K.root), ...OIL_ROLL.pan }, pm = oilGroup(pan.g); pm.scale.setScalar(OIL_U); pm.add(M.pan); pan.g.name = 'oil drain pan on wheels';
      pan.in = pm;
      M.pan.traverse(o => { if (o.name === 'oil') pan.oil = o; });
      const gx = -OIL_ROLL.pan.len / OIL_U, gy = OIL_ROLL.pan.gy / OIL_U;
      // (pushed in to a shorter handle as he goes bent under the four-post's runways, oilPanBar: at its full height it stood 13 cm in his chest)
      const bar = pan.bar = oilGroup(pm, -0.43, 0.09, 0), long = pan.barL = Math.hypot(gx + 0.43, gy - 0.09);   // (its rods along its own x)
      [-0.05, 0.05].forEach(z => mmRod(bar, [0, 0, z], [long, 0, z * 0.6], 0.009, 'steel'));
      mmRod(bar, [long, 0, -0.13], [long, 0, 0.13], 0.014, 'black'); bar.rotation.z = Math.atan2(gy - 0.09, gx + 0.43);
      // (a wrench lies along the pan, the end he takes it by toward his middle)
      const tool = (key, model, slot, lie) => { const g = oilGroup(pm, slot[0], OIL_GRATE, slot[1]); g.add(model); if (lie) g.quaternion.copy(oilAxes(new THREE.Vector3(lie, 0, 0), new THREE.Vector3(0, 1, 0))); K.tools[key] = { g, p: g.position.clone(), q: g.quaternion.clone(), parent: pm }; return g; };
      tool('wrench', M.wrench, OIL_SLOT.wrench, -1);
      tool('filterWrench', M.filterWrench, OIL_SLOT.filterWrench, 1);
      const slot = (key, model) => { const g = oilGroup(pm, OIL_SLOT[key][0], OIL_GRATE, OIL_SLOT[key][1]); g.add(model); g.visible = false; g.userData.garagePart = true; K[key] = g; };
      slot('filterNew', M.filter.clone(true)); slot('filterOld', M.filter.clone(true)); slot('airNew', oilAirFilter()); slot('airOld', oilAirFilter());
      // (a flat tin of O-rings, the top one his to take; a worn one goes to the drum on the old filter)
      const tin = oilGroup(pm, OIL_SLOT.rings[0], OIL_GRATE, OIL_SLOT.rings[1]); mmCyl(tin, 0.045, 0.012, 'steel', 0, 0.006, 0); mmCyl(tin, 0.04, 0.003, 'dark', 0, 0.0125, 0);
      K.ringNew = oilGroup(pm, OIL_SLOT.rings[0], OIL_GRATE + 0.018, OIL_SLOT.rings[1]); K.ringNew.add(oilRing());
      K.ringOld = oilGroup(K.filterOld, 0, 0.305, 0); K.ringOld.add(oilRing()); K.ringOld.visible = false;
      oilPut(pan, OIL_HOME.pan);
      oilPanLevel(0);
      await rest();
      // The two drums: waste oil with a lever pump and its suction pipe, and old filters with its lid off
      const still = K.still = oilGroup(K.root);
      OIL_HOME.drums.forEach((d, i) => { const g = oilGroup(still, d.x, 0, d.z); g.rotation.y = Math.PI / 2; g.scale.setScalar(OIL_U); g.add(i ? M.drum : M.drum.clone(true)); });
      const D0 = OIL_HOME.drums[1], DF = OIL_HOME.drums[0], top = 0.876 * OIL_U;
      mmCyl(still, 0.43, 0.012, 'black', DF.x, top + 0.004, DF.z);
      mmLabel(still, 'OLD FILTERS', 0.5, 0.13, DF.x + 0.475, 0.98, DF.z, { bg: '#111827', fg: '#facc15' }).rotation.y = Math.PI / 2;
      const pump = K.pump = { g: oilGroup(K.root, D0.x + 0.3, top, D0.z + 0.12) };
      mmCyl(pump.g, 0.055, 0.5, 'red', 0, 0.25, 0); mmCyl(pump.g, 0.07, 0.03, 'steel', 0, 0.5, 0);
      pump.lever = oilGroup(pump.g, 0.02, 0.44, 0); mmRod(pump.lever, [0, 0, 0], [0.42, 0.06, 0], 0.014, 'steel'); mmCyl(pump.lever, 0.024, 0.12, 'black', 0.4, 0.057, 0, { axis: 'x' });
      // (the pipe swings on the pump's elbow: up beside it at rest, down through the pan's grate at work)
      pump.pipe = oilGroup(pump.g, 0, 0.2, 0.07);
      mmRod(pump.pipe, [0, 0, 0], [0.25, 0, 0.8], 0.02, 'steel'); mmRod(pump.pipe, [0.25, 0, 0.8], [0.25, -1.42, 0.8], 0.02, 'steel');
      oilPipe(0);
      await rest();
      // The shelf on the west wall: jugs, oil filters, air filters. The front one of each is the one he takes
      const S = OIL_HOME.shelf, shelf = K.shelf = oilGroup(still, S.x, 0, S.z);
      [[-0.22, -0.85], [0.22, -0.85], [-0.22, 0.85], [0.22, 0.85]].forEach(([x, z]) => mmBox(shelf, 0.05, 1.9, 0.05, 'orange', x, 0, z));
      [0.45, 0.95, 1.45].forEach(y => mmBox(shelf, 0.5, 0.03, 1.75, 'blue', 0, y, 0));
      const on = (model, x, y, z, ry = 0, sc = 1) => { const g = oilGroup(shelf, x, y, z); g.scale.setScalar(OIL_U * sc); g.rotation.y = ry; g.add(model); return g; };
      [-0.62, -0.31].forEach(z => on(M.jug.clone(true), 0, 0.98, z, Math.PI / 2));
      [-0.55, -0.25].forEach(z => on(M.filter.clone(true), 0, 1.48, z)); [0, 1].forEach(i => on(oilAirFilter(), 0, 1.48 + i * 0.08, 0.5));
      await rest();
      wsMergeStatic(still, new Set(), [], 2);
      await rest();
      const take = (key, model, y, z, ry = 0) => { const g = oilGroup(K.root, S.x + 0.02, y, S.z + z); g.scale.setScalar(OIL_U); g.rotation.y = ry; g.add(model); K[key] = g; return g; };
      const jug = take('jug', new THREE.Group(), 0.98, 0.12, Math.PI / 2); jug.add(M.jug);
      K.funnel = oilGroup(jug); K.funnel.add(M.funnel); oilFunnelOnJug();
      take('shelfFilter', M.filter.clone(true), 1.48, 0.12); take('shelfAir', oilAirFilter(), 1.64, 0.5);
      await rest();
      // Two oil dollies: fresh oil for the big engines, and hydraulic oil
      K.dolly = oilDollyMake(K, 'red', '15W-40', OIL_HOME.dolly); K.nozzle = K.dolly.nozzle.g; K.tools.nozzle = K.dolly.nozzle;
      K.hyd = oilDollyMake(K, 'blue', 'ISO 46', OIL_HOME.hyd);
      await rest();
      // (what never moves by itself on each thing drawn as one piece a material)
      const J = (g, ...keep) => wsMergeStatic(g, new Set(), keep, 2);
      J(pan.g, pan.oil, pan.bar, ...Object.values(K.tools).filter(t => t.parent === pm).map(t => t.g), K.filterNew, K.filterOld, K.airNew, K.airOld, K.ringNew);
      await rest();
      J(pan.bar);
      [K.dolly, K.hyd].forEach(d => { J(d.g, d.lever, d.nozzle.g); J(d.nozzle.g); });
      await rest();
      J(pump.pipe); J(pump.g, pump.lever, pump.pipe); J(jug, K.funnel);
      await rest();
      oilShadows(K.root);
      return K;
      } finally { room.visible = was; }
    }
// A part that lies within another part of the same thing (a label, a thread, a cap's ribs) throws no shadow of its own: it can not be seen
function oilShadows(root) {
      const box = m => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return new THREE.Box3().copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); };
      root.updateMatrixWorld(true);
      root.traverse(g => {
        const ms = g.children.filter(c => c.isMesh && c.castShadow).map(m => ({ m, b: box(m) })).sort((a, b) => b.b.getSize(_oilA).length() - a.b.getSize(_oilB).length());
        ms.forEach((q, i) => { if (ms.slice(0, i).some(o => o.m.castShadow && o.b.clone().expandByScalar(0.012).containsBox(q.b))) { q.m.castShadow = false; q.m.userData.castLocked = true; } });
      });
    }
const _oilA = new THREE.Vector3(), _oilB = new THREE.Vector3();
// While no job runs none of it moves: it is drawn as one still picture of itself, one piece a material (some 15 draws instead of
// 60, twice with their shadows). Taken away the moment a visit to the hall begins (js/garagehall.js), made again after it
let oilStill = null, oilUnseen = false, oilStillBusy = null;   // { g, key }; made and not shown yet; being joined
function oilBusy() { return Boolean(oilJob || (typeof trackJob !== 'undefined' && trackJob) || wnTrip.active); }
// Plain painted or metal things are one piece: each point keeps its own colour, roughness and metal (rm)
function oilStillPlain(m) {
      if (m.type !== 'MeshStandardMaterial' || m.transparent || m.map || m.bumpMap || m.roughnessMap || m.metalnessMap || m.aoMap || m.emissiveMap || m.alphaTest || m.wireframe || m.flatShading || m.emissive.getHex() || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) return null;
      return `plain|${m.side}|${m.envMapIntensity}|${m.normalMap ? [m.normalMap.uuid, m.normalScale.x, m.normalScale.y, m.normalMapType].join() : ''}`;   // (with the same fine grain)
    }
function oilStillShader(sh) {
      sh.vertexShader = 'attribute vec2 rm;\nvarying vec2 vOilRm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOilRm = rm;');
      sh.fragmentShader = 'varying vec2 vOilRm;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vOilRm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vOilRm.y;');
    }
// How its materials and shapes look now: another graphics level gives them other textures, its surfaces are laid out at real size a while after it
// is made (another shape, js/surfaces.js surfaceFitMesh), and the still copy is made anew
function oilStillLook() { let k = ''; const seen = new Set(); oilKit.root.traverse(o => { const m = o.isMesh && o.material; if (!m) return; k += o.geometry.id + ','; if (Array.isArray(m) || seen.has(m)) return; seen.add(m); k += [m.uuid, m.version, m.side, m.roughness, m.metalness, m.envMapIntensity, m.color && m.color.getHex(), m.map && m.map.uuid, m.normalMap && m.normalMap.uuid, m.normalScale && m.normalScale.x, m.roughnessMap && m.roughnessMap.uuid].join() + ';'; }); return k; }
function oilStillKey() {
      let k = '';
      oilKit.root.traverseVisible(o => { if (o.isMesh) { const e = o.matrixWorld.elements; k += `${o.id}:${e[0].toFixed(2)},${e[2].toFixed(2)},${e[12].toFixed(2)},${e[13].toFixed(2)},${e[14].toFixed(2)};`; } });
      return k;
    }
function oilStillOff() { if (oilUnseen) { oilUnseen = false; if (oilKit) oilKit.root.visible = true; } if (oilStill && oilStill.g.visible) { oilStill.g.visible = false; oilKit.root.visible = true; oilKit.root.matrixWorldAutoUpdate = true; } }
function* oilStillSteps(root, key, look) {
        const g = new THREE.Group(), sets = new Map(), inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
        let odd = false; const at = new Map();   // (where each stands now: it may move while the rest is joined, and is joined anew then)
        const tint = new THREE.Color(), cast = [], put = (k, o) => { if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); };
        root.traverseVisible(o => { if (!o.isMesh) return; if (Array.isArray(o.material) || o.morphTargetInfluences || o.isSkinnedMesh || o.isInstancedMesh || o.geometry.attributes.color) { odd = true; return; } put(oilStillPlain(o.material) || o.material.uuid, o); at.set(o, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (o.castShadow) cast.push(o); });
        if (odd) { oilStill = { g, key, look, ready: false, odd: true }; g.visible = false; return; }   // (something it can not join: drawn as it is)
        // (one shadow for all of it: a piece that is not drawn itself)
        if (cast.length) sets.set('shadow', cast);
        yield;
        for (const [k, list] of sets) {
          const plain = k.startsWith('plain'), shade = k === 'shadow';
          let n = 0, ni = 0;
          list.forEach(o => { const q = o.geometry; n += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; });
          const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = plain ? new Float32Array(n * 3) : null, rm = plain ? new Float32Array(n * 2) : null, idx = new Uint32Array(ni);
          let a = 0, b = 0;
          for (const o of list) {
            const q = o.geometry, P = q.attributes.position, N = q.attributes.normal, T = q.attributes.uv, a0 = a, flip = at.get(o).determinant() * inv.determinant() < 0;
            if (col) { tint.copy(o.material.color); if (o.material.defines && 'KELO_LINEAR_COLORS' in o.material.defines) tint.convertLinearToSRGB(); }   // (a vertex colour is read as sRGB, a loaded model's own colour is linear: js/lighting.js)
            m.copy(at.get(o)); nm.getNormalMatrix(m);
            for (let i = 0; i < P.count; i++, a++) {
              v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(pos, a * 3);
              if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, a * 3);
              if (col) { col[a * 3] = tint.r; col[a * 3 + 1] = tint.g; col[a * 3 + 2] = tint.b; rm[a * 2] = o.material.roughness; rm[a * 2 + 1] = o.material.metalness; }
              if (T) { uv[a * 2] = T.getX(i); uv[a * 2 + 1] = T.getY(i); }
            }
            const c = q.index ? q.index.count : P.count;
            for (let i = 0; i < c; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; idx[b++] = a0 + (q.index ? q.index.getX(j) : j); }
            yield;
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
          let mat = list[0].material;
          if (col) { geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('rm', new THREE.BufferAttribute(rm, 2)); mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: mat.side, envMapIntensity: mat.envMapIntensity, normalMap: mat.normalMap, normalScale: mat.normalScale.clone(), normalMapType: mat.normalMapType }); mat.onBeforeCompile = oilStillShader; mat.customProgramCacheKey = () => 'oilStill'; }
          // (its own: three.js mixes up one material shared by things that take shadows and things that do not)
          else if (!shade && !mat.isMeshBasicMaterial) { const own = mat.clone(); if (mat.defines) own.defines = { ...mat.defines }; if (Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile')) { own.onBeforeCompile = mat.onBeforeCompile; own.customProgramCacheKey = mat.customProgramCacheKey; } mat = own; }
          if (shade) mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
          const q = new THREE.Mesh(geo, mat); q.castShadow = shade; q.receiveShadow = !shade && list.some(o => o.receiveShadow); q.userData.ownMat = mat !== list[0].material; q.userData.castLocked = true; g.add(q);
          yield;
        }
        g.position.copy(root.position); g.quaternion.copy(root.quaternion); g.scale.copy(root.scale); g.name = 'oilStill';
        root.parent.add(g); oilStill = { g, key, look, ready: false };
        // (its shader and its shapes made ready first, the real things to be seen till then)
        const S = oilStill, seen = () => { S.ready = true; if (oilUnseen && !oilStillBusy) oilStillOn(); };
        g.visible = false;
        if (typeof shaderWarmShapeOf === 'function' && typeof renderer !== 'undefined' && renderer && !window.KELO_SHADER_WARM_OFF) g.children.forEach(q => shaderWarmShapeOf(q, true));
        if (typeof renderer !== 'undefined' && renderer && renderer.compileAsync) { g.visible = true; let w; const was = renderer.getRenderTarget(), to = typeof postComposer !== 'undefined' && postComposer ? postComposer.readBuffer : null; try { if (to !== was) renderer.setRenderTarget(to); w = renderer.compileAsync(g, camera, scene); } catch (e) { w = null; } finally { if (renderer.getRenderTarget() !== was) renderer.setRenderTarget(was); } g.visible = false; if (w && w.then) w.then(seen, seen); else seen(); } else seen();
    }
function oilStillOn() {
      const root = oilKit && oilKit.root;
      if (!root || !root.parent || oilStillBusy) return;
      if (oilBusy()) { if (oilUnseen) oilStillOff(); return; }
      const look = oilStillLook();
      if (oilStill && oilStill.g.visible) { if (oilStill.look === look) return; oilStillOff(); }
      root.visible = true; root.matrixWorldAutoUpdate = true; root.updateMatrixWorld(true);   // (seen from here on for this look only, if it was never shown: oilUnseen)
      const key = oilStillKey();
      if (oilStill && (oilStill.key !== key || oilStill.look !== look || oilStill.g.parent !== root.parent)) {
        // (its shaders may have been asked for in this very frame: thrown away while the driver is at them, the whole picture stood still for 3 to 4 s
        // soon after the start, now and then. Kept, and the next ones take them over: js/shaderwarm.js. BUG-646)
        if (typeof shaderWarmKeepNew === 'function' && typeof renderer !== 'undefined' && renderer && renderer.info) shaderWarmKeepNew();
        oilStill.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.ownMat) o.material.dispose(); }); if (oilStill.g.parent) oilStill.g.parent.remove(oilStill.g); oilStill = null;
      }
      if (!oilStill) {
        const steps = oilStillSteps(root, key, look);
        if (typeof renderer === 'undefined' || !renderer) while (!steps.next().done);   // (no picture to hold up)
        else {
          // (its pieces are gathered in the first step, while it counts as seen: hidden before that, nothing was gathered and the corner stood empty)
          oilStillBusy = (async () => { let t = performance.now(), done = steps.next().done; root.visible = !oilUnseen; while (!done) { if (performance.now() - t > 3) { await oilNextFrame(); t = performance.now(); } done = steps.next().done; } })()
            .catch(e => { console.warn('oil change things at rest', e); oilStill = null; oilStillOff(); }).then(() => { oilStillBusy = null; if (oilUnseen) oilStillOn(); });
          return;
        }
      }
      if (!oilStill.ready) { root.visible = !(oilUnseen && !oilStill.odd); if (oilStill.odd) oilUnseen = false; return; }
      oilUnseen = false;
      oilStill.g.visible = true; root.visible = false; root.matrixWorldAutoUpdate = false;
    }
if (typeof perfEvery === 'function') perfEvery(2000, oilStillOn);
// A drum on casters with a lever pump, its hose and nozzle
function oilDollyMake(K, color, label, home) {
      const dolly = { g: oilGroup(K.root), ...OIL_ROLL.dolly }, d = dolly.g;
      d.name = `${color} oil dolly`; mmCyl(d, 0.34, 0.8, color, 0, 0.55, 0); mmCyl(d, 0.36, 0.04, 'dark', 0, 0.13, 0); mmCyl(d, 0.05, 0.42, 'steel', 0, 1.15, 0);
      [[-0.24, 0.24], [0.24, 0.24], [-0.24, -0.24], [0.24, -0.24]].forEach(([x, z]) => mmCyl(d, 0.055, 0.05, 'black', x, 0.055, z, { axis: 'x' }));
      mmLabel(d, label, 0.36, 0.12, 0, 0.62, 0.345, { bg: '#111827', fg: '#ffffff' });
      [-0.1, 0.1].forEach(z => mmRod(d, [-0.3, 0.75, z], [-dolly.len, dolly.gy, z], 0.014, 'steel')); mmRod(d, [-dolly.len, dolly.gy, -0.17], [-dolly.len, dolly.gy, 0.17], 0.02, 'black');
      dolly.lever = oilGroup(d, 0, 1.3, 0); mmRod(dolly.lever, [0, 0, 0], [0, 0.05, -0.46], 0.015, 'steel'); mmCyl(dolly.lever, 0.026, 0.13, 'black', 0, 0.047, -0.44, { axis: 'z' });
      const nz = oilGroup(d, 0.38, 0.72, 0); mmRod(nz, [0, 0.16, 0], [0, 0, 0], 0.024, 'dark'); mmRod(nz, [0, 0, 0], [0, -0.16, 0], 0.014, 'steel');
      dolly.nozzle = { g: nz, p: nz.position.clone(), q: nz.quaternion.clone(), parent: d };
      dolly.hose = oilHoseMake(K.root); dolly.root = K.root;
      oilPut(dolly, home);
      oilHoseShape(dolly);
      return dolly;
    }
// Where a thing on casters stands: its middle, and h the way from there to its handle. (its own -x is the handle's end)
function oilPut(R, p) { if (R.put) return R.put(p); R.x = p.x; R.z = p.z; R.h = p.h; R.g.position.set(p.x, 0, p.z); R.g.rotation.y = p.h + Math.PI / 2; R.g.updateMatrixWorld(true); if (R.hose) oilHoseShape(R); }
function oilPanLevel(k) { const o = oilKit ? oilKit.pan.oil : null; if (o) { o.visible = k > 0.004; o.position.y = 0.075 * Math.min(1, k); } if (oilKit) oilKit.pan.level = k; }
function oilPipe(k) { const p = oilKit ? oilKit.pump.pipe : null; if (p) { p.rotation.x = 0; p.position.y = 0.2 + 0.6 * (1 - k); } }
const OIL_FUNNEL = [-0.19, 0, 0];   // (it stands beside the jug's handle, taken along with it: on the cap it was over his reach on the engine bay)
function oilFunnelOnJug() { const f = oilKit ? oilKit.funnel : null; if (f) { oilKit.jug.add(f); f.position.set(...OIL_FUNNEL); f.quaternion.identity(); f.scale.setScalar(1); } }

// --- A hose: from the dolly's pump to the nozzle, hanging in between ------------------------------------------
const OIL_HOSE = { n: 22, m: 6, r: 0.02 };
function oilHoseMake(parent) {
      const H = OIL_HOSE, g = new THREE.BufferGeometry(), idx = [];
      ['position', 'normal'].forEach(a => g.setAttribute(a, new THREE.BufferAttribute(new Float32Array((H.n + 1) * H.m * 3), 3)));
      for (let i = 0; i < H.n; i++) for (let j = 0; j < H.m; j++) { const a = i * H.m + j, b = i * H.m + (j + 1) % H.m; idx.push(a, b, a + H.m, b, b + H.m, a + H.m); }
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mmMat('black')); m.frustumCulled = false; m.castShadow = true; parent.add(m);
      return m;
    }
const oilHoseV = Array.from({ length: 6 }, () => new THREE.Vector3());
function oilHoseShape(D) {
      const [a, b, c, p, t, n] = oilHoseV, H = OIL_HOSE, P = D.hose.geometry.attributes.position, N = D.hose.geometry.attributes.normal, nz = D.nozzle.g;
      D.root.worldToLocal(D.g.localToWorld(a.set(0.05, 1.05, 0))); nz.updateWorldMatrix(true, false); D.root.worldToLocal(nz.localToWorld(b.set(0, 0.16, 0)));
      // (it keeps its length: the nearer its ends, the lower it hangs, never into the floor)
      const d = a.distanceTo(b), sag = Math.min((a.y + b.y) / 2 - 0.12, Math.sqrt(Math.max(0.04, 2.6 * 2.6 - d * d)) * 0.5);
      c.copy(a).add(b).multiplyScalar(0.5); c.y -= sag; const out = Math.max(0, 0.5 - d) * 0.7; c.x += Math.cos(D.g.rotation.y) * out; c.z -= Math.sin(D.g.rotation.y) * out;
      for (let i = 0; i <= H.n; i++) {
        const k = i / H.n, u = 1 - k;
        p.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(c, 3 * u * k).addScaledVector(b, k * k * k);
        t.set(0, 0, 0).addScaledVector(a, -u * u).addScaledVector(c, u - k).addScaledVector(b, k * k).normalize();
        n.set(0.31, 0.2, 0.93).cross(t).normalize(); const bx = t.y * n.z - t.z * n.y, by = t.z * n.x - t.x * n.z, bz = t.x * n.y - t.y * n.x;
        for (let j = 0; j < H.m; j++) { const w = j / H.m * Math.PI * 2, C = Math.cos(w), S = Math.sin(w), o = i * H.m + j, x = n.x * C + bx * S, y = n.y * C + by * S, z = n.z * C + bz * S; P.setXYZ(o, p.x + x * H.r, p.y + y * H.r, p.z + z * H.r); N.setXYZ(o, x, y, z); }
      }
      P.needsUpdate = N.needsUpdate = true;
    }

// What stands there, for his walks (hall-local circles)
function oilCircles() {
      const D = OIL_HOME.drums.map(d => ({ ...d, r: 0.47 })), S = OIL_HOME.shelf;
      const out = [...D, { x: S.x, z: S.z - 0.5, r: 0.36 }, { x: S.x, z: S.z + 0.5, r: 0.36 }], K = oilKit;
      [[K && K.pan || OIL_HOME.pan, 0.42, [-0.3, 0.3]], [K && K.dolly || OIL_HOME.dolly, 0.42, [0, 0.36]], [K && K.hyd || OIL_HOME.hyd, 0.42, [0, 0.36]]].forEach(([R, r, at]) => { if (oilJob && oilJob.rolling && oilJob.rolling === R) return; at.forEach(k => out.push({ x: R.x + Math.sin(R.h) * k, z: R.z + Math.cos(R.h) * k, r })); });
      return out;
    }

// --- Rolling a thing on its casters: he faces it, both hands on its handle -----------------------------------------
function oilHimAt(R, p = R) { const d = oilHimOff(R); return { x: p.x + Math.sin(p.h) * d, z: p.z + Math.cos(p.h) * d }; }
const oilTurn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// Its places along a line it is pushed down, he trailing behind its handle as a trailer trails its hitch
function oilPushPoses(R, from, pts) {
      const out = [{ ...from }], D = oilHimOff(R); let c = { x: from.x, z: from.z }, him = oilHimAt(R, from);
      for (const q of pts) {
        const L = Math.hypot(q.x - c.x, q.z - c.z), n = Math.max(1, Math.ceil(L / 0.08)), a = { ...c };
        for (let i = 1; i <= n; i++) {
          c = { x: a.x + (q.x - a.x) * i / n, z: a.z + (q.z - a.z) * i / n };
          const dx = him.x - c.x, dz = him.z - c.z, d = Math.hypot(dx, dz) || 1;
          him = { x: c.x + dx / d * D, z: c.z + dz / d * D };
          out.push({ ...c, h: Math.atan2(dx, dz) });
        }
      }
      return out;
    }
// The same drawn after him: he goes backwards along a line, it trails him by its handle
function oilPullPoses(R, from, pts) {
      const out = [{ ...from }], D = oilHimOff(R); let h = oilHimAt(R, from), c = { x: from.x, z: from.z };
      for (const q of pts) {
        const n = Math.max(1, Math.ceil(Math.hypot(q.x - h.x, q.z - h.z) / 0.08)), a = { ...h };
        for (let i = 1; i <= n; i++) {
          h = { x: a.x + (q.x - a.x) * i / n, z: a.z + (q.z - a.z) * i / n };
          const dx = h.x - c.x, dz = h.z - c.z, d = Math.hypot(dx, dz) || 1;
          c = { x: h.x - dx / d * D, z: h.z - dz / d * D };
          out.push({ ...c, h: Math.atan2(dx, dz) });
        }
      }
      return out;
    }
// From one place to another in a smooth move, turning on its casters as it goes
function oilEasePoses(from, to) {
      const da = oilTurn(from.h, to.h), n = Math.max(2, Math.ceil((Math.hypot(to.x - from.x, to.z - from.z) + Math.abs(da) * 1.6) / 0.08));
      return Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k, h: from.h + da * k }; });
    }
// Turned about on the spot, he walks round with its handle
const oilSpinPoses = (from, h, side = 0) => { let da = oilTurn(from.h, h); if (side && Math.sign(da) !== side && Math.abs(da) > 2.6) da += side * Math.PI * 2; const n = Math.max(1, Math.ceil(Math.abs(da) / 0.06)); return Array.from({ length: n + 1 }, (_, i) => ({ x: from.x, z: from.z, h: from.h + da * i / n })); };
const OIL_BESIDE = 0.34;   // (his middle from what stands beside him)
const OIL_ROUND = 0.72;   // (its half and his)
function oilAcross(a, b, p) { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z); }
async function oilRoll(ctx, R, poses, title = '', speech = null) {
      if (!indoorTrip.active || (!oilJob && !R.free)) return false;   // (free: no part of an oil change, the column lifts)
      // (to its handle round the thing itself: straight there he went through the dolly between it and the waste drum, its frame 8.7 cm in him, BUG-683. While
      // it still counts as a thing that stands there)
      const from = hallHere(ctx.site), grip = oilHimAt(R);
      if (typeof ctx.walk === 'function' && oilAcross(from, grip, R) < OIL_ROUND) { await ctx.walk(grip.x, grip.z); if (!indoorTrip.active || (!oilJob && !R.free)) return false; }
      if (oilJob) oilJob.rolling = R;
      hallRolling = R;
      if (title) ctx.say(title, speech);
      const G = ctx.site.group.position, h0 = oilHimAt(R), k = hallHere(ctx.site);
      if (Math.hypot(k.x - h0.x, k.z - h0.z) > 0.04) await tripWalk([ctx.world(h0.x, h0.z)], 1.8);
      await garageTurnTo({ x: R.x + G.x, z: R.z + G.z });
      const bar = 0.17, l = new THREE.Vector3(), r = new THREE.Vector3();
      // his own way: a point for each of its places; it goes as far as he has walked
      const him = poses.map(p => oilHimAt(R, p)), at = [0];
      for (let i = 1; i < him.length; i++) at.push(at[i - 1] + Math.max(1e-4, Math.hypot(him[i].x - him[i - 1].x, him[i].z - him[i - 1].z)));
      const total = at[at.length - 1]; let gone = 0, go = false;
      const follow = () => {
        if (!go) return;
        const q = hallHere(ctx.site);
        // (as far as he is along his own way, not as far as he has walked: a step aside of his left it going on without him)
        let best = Infinity, to = gone;
        for (let j = 1; j < at.length && at[j - 1] <= gone + 1; j++) {
          if (at[j] < gone) continue;
          const a = him[j - 1], b = him[j], x = b.x - a.x, z = b.z - a.z, f = Math.max(0, Math.min(1, ((q.x - a.x) * x + (q.z - a.z) * z) / (x * x + z * z || 1))), d = Math.hypot(q.x - a.x - x * f, q.z - a.z - z * f);
          if (d < best - 1e-4) { best = d; to = at[j - 1] + (at[j] - at[j - 1]) * f; }
        }
        gone = Math.max(gone, to);
        let i = 1; while (i < at.length - 1 && at[i] < gone) i++;
        const f = Math.max(0, Math.min(1, (gone - at[i - 1]) / (at[i] - at[i - 1]))), a = poses[i - 1], b = poses[i];
        oilPut(R, { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: a.h + oilTurn(a.h, b.h) * f });
      };
      const free = wshHands(() => { follow(); return { l: R.g.localToWorld(l.set(-R.len, R.gy, -bar)), r: R.g.localToWorld(r.set(-R.len, R.gy, bar)) }; });
      indoorTrip.faceFn = () => { const q = hallHere(ctx.site); return Math.atan2(R.x - q.x, R.z - q.z); };
      try {
        await oilHandsThere(() => l, () => r);
        const mid = Math.min(6, poses.length - 1), d = { x: him[mid].x - him[0].x, z: him[mid].z - him[0].z };
        indoorTrip.back = d.x * Math.sin(R.h) + d.z * Math.cos(R.h) > 0.02;
        go = true;
        // (no faster than a walk for him or for the pan)
        let pan = 0; for (let i = 1; i < poses.length; i++) pan += Math.hypot(poses[i].x - poses[i - 1].x, poses[i].z - poses[i - 1].z);
        await tripWalk(him.slice(1).map(p => ctx.world(p.x, p.z)), Math.min(1.9, 1.9 * total / Math.max(0.01, pan)));
        gone = total; oilPut(R, poses[poses.length - 1]);
      } finally { go = false; free(); indoorTrip.faceFn = null; indoorTrip.back = false; oilJob && (oilJob.rolling = null); hallRolling = null; }
      return indoorTrip.active;
    }
// Its way from where it stands to a place, through the hall: turned about first where its handle points that way, on a spot where he can walk
// round it with the handle (drawn out toward him till there is one: beside the lift he went into its post and round the back way, the pan
// 3 m off by itself, BUG-303)
function oilWay(ctx, R, to) {
      const from = { x: R.x, z: R.z, h: R.h }, was = oilJob.rolling; oilJob.rolling = R;
      // (what is drawn there and in no circle of the hall stands in its way too, js/solid.js, but not itself: having stood still for a while it
      // was a ring of small things round its own middle and found no way out, BUG-303)
      const own = ctx.site.obstacles(), s = Math.sin(from.h), c = Math.cos(from.h), itself = q => { const x = q.x - from.x, z = q.z - from.z, k = Math.max(-R.half, Math.min(R.len, x * s + z * c)); return Math.hypot(x - s * k, z - c * k) < 0.75; };
      const all = typeof solidExtras === 'function' ? own.concat(solidExtras(ctx.site, own).filter(q => !itself(q))) : own, site = { ...ctx.site, obstacles: () => all };
      oilJob.rolling = was;
      // (a square of what is drawn has his own body's 0.3 in its circle already: twice over, there was no room behind him to draw the dolly out, and it was turned
      // where it stood, he between it and the waste drum)
      const stand = all.map(o => (o.drawn ? { ...o, r: o.r - SOLID.R / (siteScale(ctx.site) || 1) } : o));
      const room = (q, r) => stand.every(o => Math.hypot(o.x - q.x, o.z - q.z) > o.r + r), D = oilHimOff(R), him = (p, h) => ({ x: p.x + Math.sin(h) * D, z: p.z + Math.cos(h) * D });
      const route = p => { for (const w of [0.95, 0.7, 0.55, 0.4]) { const r = routeInsideWith(site, p, to, Math.max(w, R.half * 0.6), false, true); if (r) return r; } return null; };
      const round = (p, side) => { let a = 0; while (a < Math.PI * 2 && room(him(p, from.h + side * (a + 0.1)), 0.42)) a += 0.1; return a; };   // (how far round he comes)
      const poses = (p, turn, pts, lead = null) => {
        const out = lead ? lead.slice() : p === from ? [] : oilEasePoses(from, p);
        if (Math.abs(turn) > 0.9) { const n = Math.ceil(Math.abs(turn) / 0.06); for (let i = 0; i <= n; i++) out.push({ x: p.x, z: p.z, h: p.h + turn * i / n }); p = out[out.length - 1]; }
        out.push(...oilPushPoses(R, p, pts));
        return out;
      };
      // (and all of his own way behind it: as the dolly set off he swung round between it and the waste drum, 0.68 from its middle where he needs 1.1, its frame
      // 8.7 cm in him, BUG-683. The first spot where he has room all along; with none the one with the most)
      const least = out => out.reduce((d, q) => { const h = him(q, q.h); return Math.min(d, ...stand.map(o => Math.hypot(o.x - h.x, o.z - h.z) - o.r)); }, Infinity);
      let pts = null, best = null;
      for (let k = 0; k <= 6; k += 0.5) {
        const q = { x: from.x + s * k, z: from.z + c * k, h: from.h };
        if (k && !(room(him(q, q.h), 0.42) && room(q, 0.5))) break;
        const l = round(q, 1), r = round(q, -1); if (k && l + r < 2.4) continue;
        const w = route(q); if (!w) continue;
        const da = oilTurn(q.h, Math.atan2(q.x - w[0].x, q.z - w[0].z)), way = d => d >= 0 ? d <= l : -d <= r, long = da - Math.sign(da || 1) * Math.PI * 2;
        const good = Math.abs(da) <= 0.9 || way(da) || way(long); if (!good && best) continue;   // (no such spot at all: from where it stands)
        const out = poses(good ? q : from, good && Math.abs(da) > 0.9 && !way(da) ? long : da, w), d = least(out); pts = w;
        if (!best || (good && !best.good) || d > best.d + 0.02) best = { out, d, good };
        if (good && d >= OIL_BESIDE) break;
      }
      // (no such spot straight behind him: he draws it after him on a slant to where there is one)
      if (best && !(best.good && best.d >= OIL_BESIDE)) out: for (const far of [1, 1.6, 2.2, 3, 4]) for (const a of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
        const h0 = oilHimAt(R, from), lead = oilPullPoses(R, from, [{ x: h0.x + Math.sin(from.h + a) * far, z: h0.z + Math.cos(from.h + a) * far }]), q = lead[lead.length - 1];
        if (least(lead) < OIL_BESIDE || lead.some((p, i) => i > 8 && !room(p, 0.5))) continue;
        const l = round(q, 1), r = round(q, -1), w = route(q); if (!w) continue;
        const da = oilTurn(q.h, Math.atan2(q.x - w[0].x, q.z - w[0].z)), way = d => d >= 0 ? d <= l : -d <= r, long = da - Math.sign(da || 1) * Math.PI * 2, turn = Math.abs(da) <= 0.9 || way(da) ? da : way(long) ? long : null; if (turn === null) continue;
        const out = poses(q, turn, w, lead), d = least(out); if (d > best.d + 0.02) best = { out, d, good: true }; if (d >= OIL_BESIDE) break out;
      }
      if (!pts) { console.warn('no way for it through the hall', JSON.stringify([from, to])); return null; }
      const out = best.out;
      return out;
    }

// --- His hands ---------------------------------------------------------------------------------------------
async function oilHandsThere(l, r, ms = 1800) {
      const t0 = performance.now();
      while (performance.now() - t0 < ms && indoorTrip.active) {
        await keloNextFrame();
        const L = l && l(), Q = r && r(), a = p => keloPalmOff(keloLeftHand, p), b = p => keloPalmOff(keloRightHand, p);
        if (L && Q) { if (Math.min(Math.max(a(L), b(Q)), Math.max(a(Q), b(L))) < 0.06) return; } else if (Math.min(a(L || Q), b(L || Q)) < 0.06) return;
      }
    }
// His right hand on get() (a point in the world, read every frame), his left on other(); his body goes down or leans to it
// (most: no further over it than for that far out, his head beside what he holds. lefty: his left hand instead)
// (down to something low first, then his hands go out; on the way down with a tool his body goes ahead of it: oilLead)
const oilLead = { y: 0 };
async function oilReach(get, other = null, most = Infinity, lefty = false) {
      const p = new THREE.Vector3(), q = new THREE.Vector3(); let h = null, o = 0, on = false;
      // (his body goes with where his hand is on its way, not to where it will be: he stood up with his hand still at the grate, 33 cm short)
      indoorTrip.pose = () => { const T = on ? keloReachTargets() : null, c = T && (T.r || T.l || T.both) || p, k = indoorTrip.pos, y = c.y + oilLead.y - k.y, d = Math.hypot(c.x - k.x, c.z - k.z); h = h === null ? y : h + (y - h) * 0.4; o += (Math.min(d, most) - o) * 0.4; reachPose(h, o); if (!q.on) { (lefty ? keloRightArm : keloLeftArm).rotation.set(-keloBody.rotation.x * 0.8, 0, lefty ? -0.12 : 0.12); (lefty ? keloRightElbow : keloLeftElbow).rotation.x = 0.1; } };   // (one hand at work: the other arm hangs)
      p.copy(get());
      if (p.y - indoorTrip.pos.y < KELO_SHOULDER.y * 0.55) await wsAnimate(650, () => { p.copy(get()); });
      const free = wshHands(() => {
        const a = lefty ? 'l' : 'r', b = lefty ? 'r' : 'l', o2 = other && other(), T = { [a]: p.copy(get()), [b]: o2 ? q.copy(o2) : null }; q.on = Boolean(o2);
        if (get.n) { T['n' + a] = get.n(); T['g' + a] = 0.45; }   // (his palm on the side of it, his fingers round it: oilCanHold)
        return T;
      });
      on = true;
      return () => { free(); indoorTrip.pose = null; indoorTrip.crouchTarget = 0; };
    }
// Where his palm lies on a round thing standing in o's own frame, y up it and rad thick (metres): on its side toward him and toward that hand (left: the one at his own -x).
// Sent to its middle he had it by the fingertips
function oilCanHold(o, y, rad, left = false) {
      const w = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3(), out = () => { const f = indoorTrip.rotY, c = Math.cos(f), t = Math.sin(f), x = left ? -0.6 : 0.6; return n.set(-0.8 * t + x * c, 0, -0.8 * c - x * t); };
      const get = () => { o.updateWorldMatrix(true, false); return o.localToWorld(w.set(0, y, 0)).addScaledVector(out(), rad * m.setFromMatrixColumn(o.matrixWorld, 0).length()); };
      get.n = out; return get;
    }
// Under a lift he keeps looking straight ahead: what is up there to one side of his head is before that shoulder then, and that hand goes up to it. Turned to it, it was before
// his face, he leaned in to reach it and the far arm went across his eyes
// Beside a machine on the floor he crouches half side-on, that shoulder toward it: his arm goes in under what hangs over (the excavator's cab over its track) and his head
// stays outside. Square to it he had to lean in for his hands to get there, and his head was 8 to 15 cm in the cab's door all through the job
const oilAhead = (S, aside = 0) => (S.mode === 'floor' ? oilWorld({ x: S.stand.x + Math.sin(OIL_SIDE_ON), y: S.plug.y, z: S.stand.z + Math.cos(OIL_SIDE_ON) }) : oilWorld({ x: S.stand.x + aside, y: OIL_PLUG_Y, z: S.stand.z - 1 }));
const OIL_SIDE_ON = 0.97;
// A thing's place in the world, eased to another: set(k) gives it
async function oilEase(node, to, ms, lift = 0.1) {
      const p0 = node.getWorldPosition(new THREE.Vector3()), q0 = node.getWorldQuaternion(new THREE.Quaternion()), p = new THREE.Vector3(), q = new THREE.Quaternion();
      const far = Math.abs(to().p.y - p0.y) > 0.8;
      await wsAnimate(far ? ms * 1.5 : ms, k => { const e = k * k * (3 - 2 * k), T = to(); p.lerpVectors(p0, T.p, e); p.y += lift * Math.sin(Math.PI * e); oilLead.y = Math.max(-0.6, Math.min(0, (T.p.y - p.y) * 0.6)); q.slerpQuaternions(q0, T.q, e); oilSet(node, p, q); });
      oilLead.y = 0;
    }
const _oilM = new THREE.Matrix4(), _oilS = new THREE.Vector3();
function oilSet(node, p, q) {
      node.updateWorldMatrix(true, false); node.getWorldScale(_oilS);
      _oilM.compose(p, q, _oilS); if (node.parent) _oilM.premultiply(node.parent.matrixWorld.clone().invert());
      _oilM.decompose(node.position, node.quaternion, node.scale); node.updateMatrixWorld(true);
    }
// Turned toward where it lies when that is off to his side
async function oilLook(p) { const k = indoorTrip.pos, a = Math.atan2(p.x - k.x, p.z - k.z); if (Math.abs(oilTurn(indoorTrip.rotY, a)) > 0.7 && Math.hypot(p.x - k.x, p.z - k.z) > 0.25) await garageTurnTo(p); }
// Turned round to a point with a thing in his hand: it comes up in front of him first and goes round with him
async function oilTurnWith(node, to, grip, off = [0.12, 1.25, 0.4]) {
      const k = indoorTrip.pos, a = Math.atan2(to.x - k.x, to.z - k.z);
      if (Math.abs(oilTurn(indoorTrip.rotY, a)) < 0.7) { garageTurnTo(to); return; }
      const q = node.getWorldQuaternion(new THREE.Quaternion()), g0 = node.localToWorld(new THREE.Vector3().fromArray(grip)).sub(node.getWorldPosition(new THREE.Vector3())), Y = new THREE.Vector3(0, 1, 0), f0 = indoorTrip.rotY, front = () => { const f = indoorTrip.rotY, c = Math.cos(f), s = Math.sin(f); return { p: new THREE.Vector3(k.x + off[0] * c + off[2] * s, k.y + off[1], k.z - off[0] * s + off[2] * c).sub(g0.clone().applyAxisAngle(Y, f - f0)), q: new THREE.Quaternion().setFromAxisAngle(Y, f - f0).multiply(q) }; };
      await oilEase(node, front, 1000, 0);
      let turning = true; const stop = woodEachFrame(() => { if (turning) { const T = front(); oilSet(node, T.p, T.q); } });
      try { await garageTurnTo(to); } finally { turning = false; stop(); }
    }
// A tool off its rest into his right hand (grip: metres in the tool's own frame), used by work(at), and laid back
async function oilWithTool(ctx, key, grip, face, work, lefty = false) {
      const T = oilKit.tools[key], g = T.g, at = new THREE.Vector3(), get = () => { g.updateWorldMatrix(true, false); return g.localToWorld(at.fromArray(grip)); };
      await oilLook(get());
      const free = await oilReach(get, null, Infinity, lefty), off = [lefty ? -0.12 : 0.12, 1.25, 0.4];
      try {
        await oilHandsThere(null, () => at, 2600);
        const w = g.getWorldPosition(new THREE.Vector3()); scene.attach(g); g.position.copy(w);
        if (face) await oilTurnWith(g, face(), grip, off);
        await work(g);
        const rest = () => { T.parent.updateWorldMatrix(true, false); return { p: T.parent.localToWorld(T.p.clone()), q: T.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(T.q) }; };
        await oilTurnWith(g, rest().p, grip, off);
        await oilEase(g, rest, 1200);
        T.parent.attach(g); g.position.copy(T.p); g.quaternion.copy(T.q);
        await ctx.wait(150);
      } finally { free(); if (g.parent !== T.parent) { T.parent.attach(g); g.position.copy(T.p); g.quaternion.copy(T.q); } }
    }
// A frame for a tool: its long side (own y) along y, its own z toward z
const oilAxes = (y, z) => { const Y = y.clone().normalize(), X = new THREE.Vector3().crossVectors(Y, z).normalize(), Z = new THREE.Vector3().crossVectors(X, Y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
const oilStep = (ctx, title, min, fn, say) => machineStep({ ...ctx, work: () => {} }, title, jobMinutesMs(min), fn, say);

// --- The machine -------------------------------------------------------------------------------------------
function oilMode(v) { return garageLiftFor(v, 'oil'); }
// What goes in and what it is called: the engine's oil, or the hydraulic oil (oilJob.hyd)
const OIL_HYD_L = 20;   // (the pail he asks for)
function oilJobParts(J = oilJob) { const P = maintParts(J.v); return J.hyd ? { ...P, oil: P.hydraulics || 'A 20 L pail of ISO 46 hydraulic oil', oilLitres: OIL_HYD_L, oilFilter: 'A hydraulic return filter', airFilter: null } : P; }
const oilLevelKey = () => (oilJob && oilJob.hyd ? 'hydLevel' : 'oilLevel');
function oilRay(mesh, from, dir, far) { const r = new THREE.Raycaster(from, dir, 0, far); return r.intersectObject(mesh, true).find(h => { for (let o = h.object; o && o !== mesh.parent; o = o.parent) if (!o.visible || o.userData.oilRig) return false; return true; }) || null; }
// How far his head may come forward at a machine on the floor, units: Infinity where nothing is before it (js/basements.js reachPose)
const OIL_HEAD_FRONT = 0.46;   // (from its middle to his face, looking down, and a little air)
// (h: how high over his feet his hands go. Under a lift the sump comes down right before his forehead: with his hands up he keeps upright, and to the pan's grate under it
// he goes down in his knees first and leans in then, or his head went through it on the way down and up again)
const OIL_UP = { room: 0.08, h: 0.9, most: 0.7, knees: 1.1, down: 0.45 };   // (h: only lower than that he leans; knees: from there down he bends them, not while he holds something before his face yet)
const oilUnderIt = () => Boolean(oilJob && oilJob.S && oilJob.S.mode !== 'floor' && indoorTrip.active && indoorTrip.pos && Math.hypot(indoorTrip.pos.x - wnBuilt.hall.position.x - oilJob.S.stand.x, indoorTrip.pos.z - wnBuilt.hall.position.z - oilJob.S.stand.z) < 0.7);
const oilHeadRoom = (h = 0) => (oilUnderIt() ? OIL_UP.room + Math.max(0, Math.min(OIL_UP.most, (OIL_UP.h - h) * 1.5)) : oilRoom('x', OIL_HEAD_FRONT)), oilKneeRoom = () => oilRoom('low', 0);
const oilKneesFirst = h => (oilUnderIt() ? Math.max(0, Math.min(OIL_UP.down, (OIL_UP.knees - h) * 2)) : null);
function oilRoom(at, front) {
      const J = oilJob && oilJob.S, S = J && J.wall ? J : typeof garageWall !== 'undefined' && garageWall ? { wall: [garageWall] } : null, k = indoorTrip.pos;   // (garageWall: the side of what he works at in any other job, js/garagehall.js garageStep)
      const A = typeof garageWall !== 'undefined' && garageWall && garageWall.d && indoorTrip.active && k ? garageWall : null;   // (js/garagehall.js garageAhead)
      if (A) return (at === 'x' ? A.ahead : A.low) - front - (k.x - A.from.x) * A.d.x - (k.z - A.from.z) * A.d.z;
      if (!S || !S.wall || !indoorTrip.active || !k) return Infinity;
      const z = k.z - wnBuilt.hall.position.z, w = S.wall.find(q => Math.abs(q.z - z) < 1), way = w && w.s || 1, s = way * Math.sin(indoorTrip.rotY), x = way * (k.x - wnBuilt.hall.position.x);
      return !w || s < 0.35 || !(w[at] < Infinity) || w[at] - x > 2 ? Infinity : (w[at] - x - front) / s;
    }
// How far from its side he stands: from what he takes hold of, from what comes out over his head, and at the most
const OIL_SIDE = { hold: 0.5, head: 0.59, most: 0.9, fill: 0.6 };
// Where everything is for this machine, hall-local, and how high it goes up
function oilSpec(v) {
      const mode = oilMode(v), mesh = vehicleMeshes[v.id], spot = hallLiftSpot(mode), G = wnBuilt.hall.position, F = G.y + HALL_FLOOR_Y;
      const heavy = mode !== 'lift4', S = { mode, heavy, litres: oilJobParts().oilLitres, up: 0 };
      mesh.updateMatrixWorld(true);
      if (mode === 'floor') {
        // (at the side toward the west aisle, where the least of the machine comes out over what he holds, and then where it comes out
        // furthest at the height of his hands: his feet far enough out that his head and shoulders have room. An excavator's house comes
        // out over its tank, he stood 9 cm in it, BUG-407; a soil roller's cover over its drum's frame, 8 cm, BUG-431)
        const side = (z, y) => { const h = oilRay(mesh, new THREE.Vector3(G.x + spot.x - 5, F + y, G.z + z), new THREE.Vector3(1, 0, 0), 5); return h ? h.point.x - G.x : Infinity; };
        let best = null, over = Infinity, least = Infinity;
        for (const dz of [0, -0.5, 0.5, -1, 1, -1.5, 1.5]) {
          const z = spot.z + dz; let q = null; for (const y of [0.95, 0.75, 1.15]) { const x = side(z, y); if (x < Infinity && (!q || x < q.x - 0.12)) q = { x, y, z }; }
          if (!q) continue;
          let o = Infinity; for (const a of [-0.4, 0, 0.4]) for (const y of [1.5, 1.9, 2.3, 2.7]) o = Math.min(o, side(z + a, y));
          const out = Math.max(0, q.x - o - (OIL_SIDE.most - OIL_SIDE.head));   // (so much of it is in his way however far off he stands)
          if (!best || out < least - 0.03 || (out < least + 0.03 && q.x < best.x - 0.12)) { best = q; over = o; least = out; }
        }
        if (!best) return null;
        const stand = Math.max(best.x - OIL_SIDE.most, Math.min(best.x - OIL_SIDE.hold, over - OIL_SIDE.head));
        // (and at its filler, further along: clear of what comes out at the height of his chest and head there. He stood 6 cm in the paver's side)
        { const z = spot.z - 2.2; let x = Infinity; for (const a of [-0.4, 0, 0.4]) for (const y of [0.95, 1.2, 1.5, 1.9, 2.3]) x = Math.min(x, side(z + a, y)); if (x < Infinity) S.fill = { x: x - OIL_SIDE.fill, z };
          // (the sight glass: where its side comes out furthest there, not in a hollow he has to lean into)
          for (const y of [1.3, 1.15, 1.45, 1]) { const g = side(z, y); if (g < Infinity && (!S.glass || g < S.glass.x - 0.05)) S.glass = { x: g, y, z }; } }
        // (how far out its side comes at the height of his head, bent knees or straight, where he works at it and at its filler: oilHeadRoom)
        const wall = (z, y0, y1) => { let x = Infinity; for (let a = -0.6; a < 0.7; a += 0.3) for (let y = y0; y < y1; y += 0.2) x = Math.min(x, side(z + a, y)); return x; };
        S.wall = [best.z, spot.z - 2.2].map(z => ({ z, x: wall(z, 1.25, 2.7) - 0.12, low: wall(z, 0.3, 1.2) }));   // (low: before his knees; 0.12: js/garagehall.js garageWallAt)
        // (a low drain, the bulldozer's at 47 cm: he goes down to it; the filter further along then, it was beside his head, 16 cm in it)
        Object.assign(S, { plug: best, filter: { x: best.x, y: Math.max(best.y + 0.1, 1.24), z: best.z + (best.y < 0.9 ? 0.85 : 0.3) }, line: { x: best.x, y: best.y, z: best.z - 0.28 }, stand: { x: stand, z: best.z + 0.2 }, pan: { x: best.x - 0.72, z: best.z - 0.72, h: -Math.PI / 2 } });
      } else {
        const hyd = oilJob.hyd, mid = /grader|combine/.test(v.kind), dz = mode === 'lift4' ? -1.25 : mid ? 1 : hyd ? -1.5 : -3, own = hyd && hydAt(v, 'hydplug'), z   /* (the hydraulic tank: behind the cab, or under its own where it is a part of the model) */ = own ? own.z - G.z : spot.z + dz, x0 = own ? own.x - G.x : spot.x, b = own ? 0.32 : 0.4;
        const low = (x, z) => { const h = oilRay(mesh, new THREE.Vector3(G.x + x0 + x, mesh.position.y - 2, G.z + z), new THREE.Vector3(0, 1, 0), 9); return h ? h.point.y - mesh.position.y : null; }, h = low(0, z), under = h === null ? 0.6 : h;
        // (and what hangs lower over his head where he stands, the dump truck's tank: that high up then, the pan and the filter's block reach up as much further, gap)
        let least = under; for (const x of [-0.4, 0, 0.4]) for (const dz of [0.1, 0.5, 0.9]) { const q = low(x, z + dz); if (q !== null) least = Math.min(least, q); }
        S.gap = Math.min(0.6, under - least);
        S.under = under - S.gap; S.up = Math.max(0, +(OIL_UNDER_Y - S.under).toFixed(2));
        Object.assign(S, { own: Boolean(own), plug: { x: x0, y: OIL_PLUG_Y, z }, filter: { x: x0 - b, y: OIL_PLUG_Y, z: z + 0.1 }, line: { x: x0 + (own ? b : 0.42), y: OIL_PLUG_Y, z: z + 0.1 }, stand: { x: x0, z: z + 0.6 }, pan: { x: x0, z: z - 0.14, h: -Math.PI / 2 } });
      }
      // (its filler at the side, he close to it: the hydraulic tank's, or a grader's engine cover, behind its blade: the nozzle was 1.5 m
      // out of his hand there)
      const back = /grader|combine/.test(v.kind);
      if (mode === 'columns' && (oilJob.hyd || back)) {
        // (never in a gap of its side: behind the dump truck's cab, 0.8 in, his head was close to it all round, he drifted about to keep it clear
        // and stood 35 s in the oil dolly. The nearest place outside it where nothing beside him comes out further than what he reaches in to)
        const z0 = spot.z + (back ? 0.5 : -0.5), side = (z, y) => { const h = oilRay(mesh, new THREE.Vector3(G.x + spot.x - 5, mesh.position.y + y, G.z + z), new THREE.Vector3(1, 0, 0), 5); return h ? h.point.x - G.x : Infinity; };
        const out = (z, half) => { let x = Infinity; for (let a = -half; a < half + 0.01; a += half / 2) for (const y of [1, 1.35, 1.7]) x = Math.min(x, side(z + a, y)); return x; };
        const at = [0, 0.2, -0.2, 0.4, -0.4, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4].map(dz => ({ x: side(z0 + dz, 1.35), z: z0 + dz, least: out(z0 + dz, 0.6) })).filter(q => q.x < Infinity), most = out(z0, 1.4), q = at.find(k => k.x - k.least < 0.15 && k.x - most < 0.6) || [...at].sort((a, b) => a.x - b.x)[0];
        // (a tank with a filler of its own on it: there. tools/blender/vehicles/dumptruck.py)
        const own = oilJob.hyd && hydAt(v, 'hydfill'); if (own) { const z = own.z - G.z; Object.assign(q || {}, { x: side(z, 1.2), z, least: out(z, 0.6) }); }
        // (dolly: how far out the oil dolly beside him has to stay, oilDollyFill)
        if (q) S.fill = { x: q.least - 0.62, z: q.z, dolly: out(q.z + OIL_DOLLY_BY, 0.45) - 0.45 };
        // (the sight glass, on the tank's side at his chest, and how far what is over it, the dump bed, comes out at the height of his head)
        if (q && oilJob.hyd) {
          const gauge = hydAt(v, 'hydglass'); if (gauge) q.z = gauge.z - G.z;
          const g = side(q.z, 1.2), over = Math.min(...[-0.4, 0, 0.4].flatMap(a => [1.7, 1.9, 2.1, 2.3, 2.6].map(y => side(q.z + a, y))));
          if (g < Infinity) { S.glass = { x: g, y: 1.2, z: q.z }; S.wall = [{ z: q.z, x: Math.min(over, g + 0.6) - 0.12, low: g }]; S.look = { x: Math.max(g - 0.8, Math.min(g - 0.55, over - 0.56)), z: q.z + 0.2 }; }
        }
      }
      S.out = { x: mode === 'floor' ? S.pan.x - 1.3 : spot.x - 3.7, z: S.pan.z, h: -Math.PI / 2 };
      if (oilJob.hyd) hydPlaces(v, S);
      return S;
    }
// On the machine: the engine's oil pan under it (or the drain valve at its side), the plug and the old filter
function oilRigMake() {
      const J = oilJob, S = J.S, g = J.rig = new THREE.Group(), G = wnBuilt.hall.position, F = G.y + HALL_FLOOR_Y, side = S.mode === 'floor';
      g.userData.oilRig = true; g.position.set(G.x, F, G.z);
      const P = S.plug, Q = S.filter, s = S.heavy ? 1 : 0.42;
      if (side) { mmCyl(g, 0.06, 0.05, 'steel', P.x - 0.02, P.y, P.z, { axis: 'x' }); mmBox(g, 0.03, 0.2, 0.2, 'dark', Q.x + 0.01, Q.y + 0.5, Q.z); if (P.y < 0.9) { mmBox(g, 0.05, Q.y + 0.6 - P.y, 0.1, 'dark', Q.x + 0.05, P.y, Q.z); mmBox(g, 0.44, 0.06, 0.14, 'dark', Q.x + 0.24, P.y, Q.z); } }   // (a low one: on a post from the frame, its plate hung in the air)
      // (own: the drain in the tank's own underside, a stub of pipe with its cock)
      else { const top = OIL_UNDER_Y + (S.gap || 0) + 0.03; if (S.own) { mmCyl(g, 0.045, top - P.y - 0.02, 'steel', P.x, P.y + 0.02, P.z - 0.02); mmCyl(g, 0.075, 0.03, 'steel', P.x, top - 0.05, P.z - 0.02); mmBox(g, 0.1, 0.1, 0.1, 'chrome', P.x, P.y + 0.16, P.z - 0.02); } else mmBox(g, 0.62, top - P.y - 0.02, 0.82, 'castIron', P.x, P.y + 0.02, P.z - 0.36); mmBox(g, 0.2, top - Q.y - 0.48 * s, 0.2, 'castIron', Q.x, Q.y + 0.48 * s, Q.z); }
      const plug = J.plug = oilGroup(g, side ? P.x - 0.06 : P.x, P.y, side ? P.z : P.z - 0.02);
      const head = mmCyl(plug, 0.032, 0.03, 'chrome', 0, 0, 0); mmCyl(plug, 0.018, 0.06, 'chrome', 0, 0.03, 0); head.name = 'plug';
      if (side) plug.rotation.z = -Math.PI / 2;
      const can = J.can = oilGroup(g, Q.x - (side ? 0.12 : 0), Q.y + 0.48 * s, Q.z);   // (gasket end up)
      can.rotation.x = Math.PI; can.scale.set(OIL_U * (S.heavy ? 1 : 0.68), OIL_U * s, OIL_U * (S.heavy ? 1 : 0.68)); can.add(oilKit.M.filter.clone(true));
      J.can0 = { p: can.position.clone(), q: can.quaternion.clone(), s: can.scale.clone() };
      if (J.hyd) hydLineMake(g, S, side);
      const st = J.stream = mmCyl(oilKit.root, 0.02, 1, 'oil', 0, 0, 0); st.visible = false;
      oilRigHang(-S.up);
    }
// (built where it is when the machine is up; it hangs on the machine and goes up and down with it)
function oilRigHang(dy = 0) { const J = oilJob, m = vehicleMeshes[J.v.id]; if (!J.rig || !m) return; scene.add(J.rig); J.rig.position.y += dy; J.rig.updateMatrixWorld(true); m.updateMatrixWorld(true); m.attach(J.rig); J.rigAt = { p: J.rig.position.clone(), q: J.rig.quaternion.clone(), s: J.rig.scale.clone() }; }
function oilRigKeep(mesh) { const J = oilJob; if (J && J.rig && J.rigAt && J.rig.parent !== mesh && vehicleMeshes[J.v.id] === mesh) { mesh.add(J.rig); J.rig.position.copy(J.rigAt.p); J.rig.quaternion.copy(J.rigAt.q); J.rig.scale.copy(J.rigAt.s); } }
if (typeof hallVehicleParts === 'function') { const oilBaseParts = hallVehicleParts; hallVehicleParts = function (mesh) { oilBaseParts(mesh); oilRigKeep(mesh); }; }
function oilRigGone() { const J = oilJob; if (!J) return; [J.rig, J.stream].forEach(o => { if (o && o.parent) o.parent.remove(o); if (o) o.traverse(c => { if (c.geometry && !c.userData.sharedGeometry) c.geometry.dispose(); }); }); J.rig = J.stream = null; }

// The pan's handle: how far it is pushed in, 0 to 1 (k)
function oilPanBar(k) { const R = oilKit && oilKit.pan; if (!R || !R.bar || R.barK === k) return; R.barK = k; const x = -OIL_ROLL.pan.len / OIL_U + 0.43, y = (OIL_ROLL.pan.gy / OIL_U - 0.09) * (1 - 0.55 * k); R.bar.rotation.z = Math.atan2(y, x); R.bar.scale.x = Math.hypot(x, y) / R.barL; R.gy = (y + 0.09) * OIL_U; }
// Under a lift's runways and beams he goes bent over
const oilDuck = { k: 0, at: 0 };
// The four-post's runways, from its middle: inner and outer edge (0.48 and 0.99 m) and how far they go, their ramps at one end; its two beams from post to post; head: how far his head is
// before him bent, half: half its width
const OIL_RUNWAY = { in: 0.77, out: 1.58, back: -4.02, front: 5.78, beam: 3.94, post: 2.4, head: 1.08, half: 0.44, ahead: 0.9 };
function oilUnderLift(x, z, r) {
      const R = OIL_RUNWAY, d = WORKSHOP_MACHINES.lift4, f = d && d.at && Math.abs(d.at.ry || 0) > 1.6 ? -1 : 1, a = Math.abs(x), b = z * f;
      return (a > R.in - r && a < R.out + r && b > R.back - r && b < R.front + r) || (a < R.post + r && Math.abs(Math.abs(z) - R.beam) < 0.16 + r);
    }
function oilDuckWanted() {
      const J = oilJob; if (!J || !J.S || J.S.mode === 'floor' || !(wnTrip.liftH > 0.3) || !indoorTrip.active || !indoorTrip.pos) return 0;
      const spot = hallLiftSpot(J.S.mode), G = wnBuilt.hall.position, dx = indoorTrip.pos.x - G.x - spot.x, dz = indoorTrip.pos.z - G.z - spot.z, x = Math.abs(dx), z = Math.abs(dz);
      if (J.S.own && oilUnderIt()) return 0;   // (at his place under the tank it is high enough)
      if (J.S.mode !== 'lift4') return z < 5.5 && x > 0.55 && x < 2.3 ? 1 : 0;
      // (down before his head comes to it, up again when all of him is out from under it. He went down as he was under it already: 25 cm of runway in his head)
      const R = OIL_RUNWAY, P = indoorTrip.path, y = indoorTrip.rotY, over = oilDuck.k > 0.3 && oilUnderLift(dx + Math.sin(y) * R.head, dz + Math.cos(y) * R.head, 0.28);
      if (!P || !P.length) {   // (at work between them; come there bent, he turns to his work first: up at once, his head went up through the runway across from where he came in. A second and a half at most)
        if (x > R.in && oilUnderLift(dx, dz, 0)) return 1;
        if (!over) { oilDuck.at = 0; return 0; }
        const now = performance.now(); if (!oilDuck.at) oilDuck.at = now; return now - oilDuck.at < 1500 ? 1 : 0;
      }
      oilDuck.at = 0; if (over || oilUnderLift(dx, dz, 0.3)) return 1;
      // (along his way, as far as he needs to get down)
      let ax = dx, az = dz, left = R.ahead + R.half;
      for (const q of P) { const bx = q.x - G.x - spot.x, bz = q.z - G.z - spot.z, h = Math.hypot(bx - ax, bz - az), n = Math.ceil(Math.min(h, left) / 0.15); for (let i = 1; i <= n; i++) { const k = Math.min(1, i * 0.15 / h); if (oilUnderLift(ax + (bx - ax) * k, az + (bz - az) * k, 0)) return 1; } left -= h; if (left <= 0) break; ax = bx; az = bz; }
      return 0;
    }
// (all but standing until he is down: he set off right beside the lift, and was under the runway in 0.3 s)
function oilDuckPace() { return oilJob && oilDuck.k < 0.9 && oilDuckWanted() ? 0.1 : 1; }
if (typeof indoorPace === 'function') { const oilBasePace = indoorPace; indoorPace = function () { return oilBasePace.apply(this, arguments) * oilDuckPace(); }; }
if (typeof finishKeloPose === 'function') {
  const oilBasePose = finishKeloPose;
  finishKeloPose = function (t) {
    if (oilJob || oilDuck.k > 0) {
      const dt = Math.min(0.1, (typeof keloAnim !== 'undefined' && keloAnim.dt) || 1 / 60), want = oilDuckWanted(); oilDuck.k += Math.max(-dt / 0.4, Math.min(dt / 0.35, want - oilDuck.k));
      { const R = oilKit && oilKit.pan, was = R && R.barK || 0; if (R) oilPanBar(R === (oilJob && oilJob.rolling) && oilJob.S && oilJob.S.mode === 'lift4' ? smoothstep(oilDuck.k) : Math.max(0, was - dt / 0.4)); }
      if (oilDuck.k > 0 && keloBody) { const e = smoothstep(oilDuck.k), low = oilJob && oilJob.S && oilJob.S.mode === 'lift4', roll = low && oilJob.rolling; keloBody.rotation.x += (roll ? 1.2 : low ? 1.3 : 1) * e; if (keloHead) keloHead.rotation.x -= (roll ? 0.3 : low ? 0.25 : 0.55) * e; }   // (the runways are just over his shoulders: right down; with the pan before him not so far, its handle is there)
    }
    return oilBasePose(t);
  };
}

// --- The job -------------------------------------------------------------------------------------------------
// What was done of it, kept with the vehicle: drained, plug (back in), filter, emptied (the pan), air, poured (the oil taken from
// the stock), filled, all; pan: where it stands with the filters and the old oil (lv) on it. An old save counted the steps
// of the pit's three in v.hallWork.oil: 1 drained, 2 new filter and fresh oil in, 3 checked.
function oilDone(v, hyd = false) {
      if (hyd) {
        // (an old save counted the steps of the truck's: 1 drained, 2 new filter and seals, 3 filled)
        const n = v.hallWork && v.hallWork.hydraulics;
        if (!v.hydDone && n > 0) v.hydDone = { drained: 1, plug: 1, ...(n > 1 && { filter: 1, seals: 1 }), ...(n > 2 && { filled: 1 }) };
        if (v.hallWork) delete v.hallWork.hydraulics;
        return v.hydDone || (v.hydDone = {});
      }
      const w = v.hallWork && v.hallWork.oil;
      if (!v.oilDone && w > 0) v.oilDone = w > 1 ? { drained: 1, plug: 1, filter: 1, emptied: 1, air: 1, filled: 1 } : { drained: 1, plug: 1 };
      if (v.hallWork && 'oil' in v.hallWork) delete v.hallWork.oil;
      return v.oilDone || (v.oilDone = {});
    }
function oilMark(v, ...keys) { const d = oilJob && oilJob.v === v ? oilJob.done : oilDone(v); keys.forEach(k => { d[k] = 1; }); if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); }
// As he starts on a machine: its fittings on it, the pan with nothing left on it but the tools
async function oilBegin(v, hyd = false) {
      oilStillOff();
      await oilKitBuild(); oilStillOff();
      if (!oilKit || !vehicleMeshes[v.id]) return null;
      oilJob = { v, hyd, done: oilDone(v, hyd) };
      if (hyd) oilJob.done.air = 1;   // (no air filter in this one)
      if (hyd && !oilJob.done.drained) maintService(v).hydLevel = hydLevelOf(v);   // (as low as its glass shows)
      oilJob.S = oilSpec(v);
      if (!oilJob.S) { oilJob = null; return null; }
      oilRigMake();
      if (oilJob.done.drained) oilJob.stream.visible = false;
      return oilJob.S;
    }
function oilEnd() { if (!oilJob) return; oilRigGone(); oilJob = null; if (oilKit) { [oilKit.shelfFilter, oilKit.shelfAir, oilKit.ringNew].forEach(o => { o.visible = true; }); } }

// Nothing left to do from below (or at its side, by the pan)
const oilUnderDone = J => Boolean(J.done.filter && (!J.hyd || J.done.seals));
// The new filters from the shelf onto the pan's grate, and the pan to the machine
async function oilBringPan(ctx) {
      const K = oilKit, J = oilJob, S = J.S, H = OIL_HOME, D = J.done;
      // (gone on with: it stands beside the machine with all of it on)
      if (D.pan) { const h = oilHimAt(K.pan); await ctx.walk(h.x - 0.2, h.z + 0.3); return oilRoll(ctx, K.pan, oilEasePoses(K.pan, S.pan), S.mode === 'floor' ? 'Drain pan beside the drain valve' : 'Drain pan under the plug'); }
      const stock = [];
      if (!D.filter) stock.push([K.shelfFilter, K.filterNew, J.hyd ? 'The new return filter onto the pan' : 'The new oil filter onto the pan']);
      if (!D.air && oilJobParts().airFilter) stock.push([K.shelfAir, K.airNew, 'The new air filter with it']);
      oilFilterSize(S.heavy);
      for (const [from, to, title] of stock) {
        await ctx.walk(H.shelf.x + 0.85, from === K.shelfAir ? H.shelf.z + 0.5 : H.shelf.z + 0.12);
        ctx.say(title);
        if (!(await garageTake(from, from, ctx))) return false;
        // (clear of the pump's pipe over its near end, BUG-475)
        const air = from === K.shelfAir; await ctx.walk(H.pan.x + 0.95, H.pan.z + (air ? 0.4 : 0.8)); if (!air) await garageTurnTo(to.getWorldPosition(new THREE.Vector3()));
        await garageSetDown(to, air ? ctx : null);
      }
      if (!D.filter && !J.hyd) useWorkshopSupply('oilFilter', 1, 'Oil change');
      const R = K.pan, out = { x: H.pan.x + 3.1, z: 10.9, h: -Math.PI / 2 }, him = oilHimAt(R);
      await ctx.walk(him.x + 0.9, Math.min(him.z, 12));
      const go = oilEasePoses(R, out);
      if (!(await oilRoll(ctx, R, go, 'Rolling the drain pan to the machine', 'Wrench, filter wrench and the new filters on its grate.'))) return false;
      const way = oilWay(ctx, R, S.out);
      if (!way) return false;
      if (!(await oilRoll(ctx, R, way))) return false;
      D.pan = [R.x, R.z, R.h, S.heavy ? 1 : 0].map(q => +q.toFixed(3)); oilMark(J.v);
      return oilRoll(ctx, R, oilEasePoses(R, S.pan), S.mode === 'floor' ? 'Drain pan beside the drain valve' : 'Drain pan under the plug');
    }
async function oilToStand(ctx) {
      const S = oilJob.S, side = S.mode === 'floor';
      if (side) await ctx.walk(S.stand.x - 0.35, S.stand.z + 0.7); else { await ctx.walk(S.stand.x - 3, S.stand.z + 0.35); }
      await tripWalk([...(side ? [] : [ctx.world(S.stand.x - 0.6, S.stand.z + 0.3)]), ctx.world(S.stand.x, S.stand.z)], 1.6);
      await garageTurnTo(oilAhead(S, 0.55));
    }
const oilWorld = p => new THREE.Vector3(wnBuilt.hall.position.x + p.x, wnBuilt.hall.position.y + HALL_FLOOR_Y + (p.y || 0), wnBuilt.hall.position.z + p.z);
// Back to it when he has given way to something meanwhile (js/solid.js): a hand's width further off each time, he leaned in for the rest and his head was in the sump
async function oilBackTo(ctx, z = oilJob.S.stand.z) { const S = oilJob.S, G = wnBuilt.hall.position, k = indoorTrip.pos; if (Math.hypot(k.x - G.x - S.stand.x, k.z - G.z - z) > 0.08) await tripWalk([ctx.world(S.stand.x, z)], 1.6); }
const oilBolt = side => side ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);   // (the way a bolt goes in)
// The wrench on the plug: q turns done, in strokes of a third of a circle, the jaw off the hexagon on the way back
function oilWrenchAt(q, stroke, side, C, len, along) {
      const n = q * stroke, i = Math.floor(n), f = n - i, on = f < 0.6, e = on ? f / 0.6 : 1 - (f - 0.6) / 0.4, a = (along - (side ? 0.3 : 0) + (e - 0.5) * 0.7), F = new THREE.Vector3(Math.sin(indoorTrip.rotY), 0, Math.cos(indoorTrip.rotY)), X = side ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(F.z, 0, -F.x);
      // (from the hand to the bolt: ahead and in from his right, or along a side, its handle a little out from it)
      const d = side ? new THREE.Vector3(0.25, Math.sin(a) * 0.9, 0).addScaledVector(X, -Math.cos(a)).normalize() : F.clone().multiplyScalar(Math.cos(a)).addScaledVector(X, -Math.sin(a));
      const z = oilBolt(side), p = C.clone().addScaledVector(d, -len); if (!on) p.addScaledVector(z, -0.03 * Math.sin(Math.PI * (f - 0.6) / 0.4));
      return { p, q: oilAxes(d, z), i, turned: (i + (on ? f / 0.6 : 1)) / stroke };
    }
async function oilDrain(ctx) {
      const J = oilJob, S = J.S, v = J.v, s = maintService(v), side = S.mode === 'floor', C = oilWorld(S.plug), plug = J.plug, P0 = plug.position.clone(), hold = new THREE.Vector3(), to = () => oilAhead(S, 0.55);   // (under a lift turned a little off it, so that it is before the shoulder of the hand at work and not before his face)
      if (side) C.x -= 0.06;
      const lk = oilLevelKey();
      if (!J.done.drained && (!Number.isFinite(s[lk]) || s[lk] <= 0)) s[lk] = 0.6;
      const L0 = s[lk], out = (k, t) => { plug.position.copy(P0); plug.position[side ? 'x' : 'y'] -= 0.05 * k; plug.rotation[side ? 'x' : 'y'] = -(side ? 1 : 1) * t; };
      // (gone on with after a reload, the oil out already: the plug hangs by its first threads)
      const run = !J.done.drained;
      if (!run) out(1, 11);
      if (run) await oilWithTool(ctx, 'wrench', [0, 0.05, 0], to, async g => {
        ctx.say('Wrench on the drain plug', 'Lefty-loosey. The last turns by hand so it doesn\'t drop into the pan.');
        const at = q => oilWrenchAt(q, 6, side, C, 0.30 * OIL_U, 0.5);
        await oilEase(g, () => at(0), 1100);
        await oilStep(ctx, 'Wrench on the drain plug', 0.6, k => { const T = at(k * 0.999); oilSet(g, T.p, T.q); out(k * 0.4, T.turned * 5); });
      });
      // the plug out by hand, held while it runs
      const at = () => plug.getWorldPosition(hold), free = await oilReach(at);
      const st = J.stream, lip = side ? S.plug.x - 0.05 : S.plug.x, tilt = side ? 0.12 : 0;
      try {
        await garageTurnTo(to()); await oilHandsThere(null, () => hold);
        if (run) await wsAnimate(900, k => out(0.4 + 0.6 * k, 5 + k * 6));
        const a = plug.position.clone();
        if (run) await wsAnimate(700, k => { plug.position.copy(a); if (side) { plug.position.x -= 0.16 * k; plug.position.z -= 0.2 * k; } else { plug.position.x -= 0.24 * k; plug.position.z += 0.1 * k; plug.position.y -= 0.12 * k; } });
        const b = plug.position.clone();
        if (run) await oilStep(ctx, J.hyd ? `Hydraulic oil draining: ${S.litres} L` : `Old oil draining: ${S.litres} L`, 2 + S.litres / 15, k => {
          const lv = k * Math.min(1, S.litres / 40), y0 = (0.045 + 0.075 * lv) * OIL_U, w = k < 0.98 ? 1 - 0.65 * k : 0;
          st.visible = w > 0; st.scale.set(0.02 * w, S.plug.y - y0, 0.02 * w); st.position.set(lip - tilt, (S.plug.y + y0) / 2, S.plug.z - (side ? 0.32 * 0 : 0)); st.rotation.z = side ? -Math.atan2(tilt, S.plug.y) : 0;
          oilPanLevel(lv); J.done.lv = +lv.toFixed(3); s[lk] = L0 * (1 - k);
        }, `${J.hyd ? 'Dark and a bit cloudy' : 'Black and thin'}. ${S.litres} litres out of the ${plainItem(v.name).toLowerCase()}.`);
        st.visible = false; s[lk] = 0; if (run) oilMark(v, 'drained');
        await oilStep(ctx, 'New washer, drain plug back in', 0.3, k => { const e = Math.min(1, k * 2.5), f = Math.max(0, (k - 0.4) / 0.6), T = { x: P0.x, y: P0.y, z: P0.z }; T[side ? 'x' : 'y'] -= 0.05 * (1 - f); plug.position.lerpVectors(b, new THREE.Vector3(T.x, T.y, T.z), e * e * (3 - 2 * e)); plug.rotation[side ? 'x' : 'y'] = f * 9; }, 'New crush washer on the plug. Started by hand.');
        plug.position.copy(P0);
      } finally { free(); st.visible = false; }
      await oilWithTool(ctx, 'wrench', [0, 0.05, 0], to, async g => {
        const w = q => oilWrenchAt(1 - q, 2, side, C, 0.30 * OIL_U, 0.5);
        await oilEase(g, () => w(0), 1000);
        await oilStep(ctx, 'Snug, then a quarter turn', 0.2, k => { const T = w(k); oilSet(g, T.p, T.q); }, 'Not a gorilla turn.');
      });
      oilMark(v, 'plug');
    }
async function oilFilterSwap(ctx) {
      const J = oilJob, S = J.S, v = J.v, P = oilJobParts(), side = S.mode === 'floor', can = J.can, up = new THREE.Vector3(0, 1, 0), K = oilKit, hgt = 0.3 * can.scale.y, mid = new THREE.Vector3();
      const axis = () => { can.updateWorldMatrix(true, false); return can.localToWorld(mid.set(0, 0.18, 0)); };   // (its middle, a hand's height up it)
      const face = () => oilWorld(S.filter), to = () => oilAhead(S), a0 = side ? 0.6 : 0.55;   // (beside it the wrench's handle goes out to his right: straight toward him it was in his chest, BUG-468)
      await oilBackTo(ctx); await garageTurnTo(to());
      const spin = k => { can.quaternion.copy(J.can0.q).multiply(new THREE.Quaternion().setFromAxisAngle(up, k * 7)); can.position.copy(J.can0.p); can.position.y -= 0.03 * k; };
      await oilWithTool(ctx, 'filterWrench', [0, 0.29, 0], to, async g => {
        const at = q => { const n = q * 4, f = n % 1, e = f < 0.6 ? f / 0.6 : 1 - (f - 0.6) / 0.4, a = a0 + (e - 0.5) * 0.6, F = new THREE.Vector3(Math.sin(indoorTrip.rotY), 0, Math.cos(indoorTrip.rotY)), X = new THREE.Vector3(F.z, 0, -F.x), d = F.multiplyScalar(-Math.cos(a)).addScaledVector(X, Math.sin(a)); return { p: axis().clone().addScaledVector(d, -0.062 * OIL_U), q: oilAxes(d, up) }; };
        ctx.say('Filter wrench on the old filter', 'The band round it, a pull, and it lets go.');
        await oilEase(g, () => at(0), 1100);
        await oilStep(ctx, 'Filter wrench on the old filter', 0.5, k => { const T = at(k * 0.999); oilSet(g, T.p, T.q); spin(k * 0.5); });
      });
      // the old one off by hand and onto the grate; the new one from there up to its place
      const slotAt = n => () => { n.updateWorldMatrix(true, false); return { p: n.getWorldPosition(new THREE.Vector3()), q: n.getWorldQuaternion(new THREE.Quaternion()) }; };
      const hold = o => oilCanHold(o, 0.25, OIL_CAN_R);
      await oilBackTo(ctx); await garageTurnTo(to());   // (back round from the grate, where he laid the wrench)
      let get = hold(can), free = await oilReach(get);
      try {
        await oilHandsThere(null, get);
        await oilStep(ctx, 'The old filter off', 0.3, k => spin(0.5 + k * 0.5), `It drips, the pan catches it.`);
        await oilTurnWith(can, slotAt(K.filterOld)().p, [0, 0.2, 0]);
        await oilEase(can, slotAt(K.filterOld), 1500, 0);
        K.filterOld.visible = true; can.visible = false;
        await ctx.wait(200);
      } finally { free(); }
      const nw = K.filterNew;
      await oilBackTo(ctx);
      await oilLook(slotAt(nw)().p);
      get = hold(nw); free = await oilReach(get);
      try {
        await oilHandsThere(null, get, 2600);
        // (from here on it is the one on the machine, in the very same spot)
        const T = slotAt(nw)(); can.visible = true; oilSet(can, T.p, T.q); nw.visible = false; free();
        // (his other hand has nothing to do but the gasket: a fingertip round it)
        let smear = null; const tip = new THREE.Vector3(), ran = keloClock();
        get = hold(can); free = await oilReach(get, () => { if (!smear) return null; const a = ran() / 400; can.updateWorldMatrix(true, false); return can.localToWorld(tip.set(0.04 * Math.cos(a), -0.02, 0.04 * Math.sin(a))); });
        await oilTurnWith(can, to(), [0, 0.2, 0]);
        // (its gasket up and toward him)
        const front = () => { const k = indoorTrip.pos, Fx = Math.sin(indoorTrip.rotY), Fz = Math.cos(indoorTrip.rotY); return { p: new THREE.Vector3(k.x + Fx * 0.5 + Fz * 0.12, k.y + (side ? 1.2 : 1.52), k.z + Fz * 0.5 - Fx * 0.12), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-Fz, 0, Fx), Math.PI + 0.55) }; };
        await oilEase(can, front, 1200, 0);
        smear = true;
        await oilStep(ctx, `A smear of fresh oil on the new gasket (${P.oilFilter.replace(/^An? /, '')})`, 0.4, null, 'Fresh oil on the gasket so it seals and comes off next time.');
        smear = false;
        const m = J.rig, seat = () => ({ p: m.localToWorld(J.can0.p.clone().setY(J.can0.p.y - 0.03)), q: m.getWorldQuaternion(new THREE.Quaternion()).multiply(J.can0.q) });
        await oilEase(can, seat, 1100, 0);
        await oilStep(ctx, 'New filter on, hand-tight plus three quarters', 0.6, k => spin(1 - k), 'Hand tight, then three quarters of a turn. No wrench on a new filter.');
        spin(0);
      } finally { free(); }
      oilMark(v, 'filter');
    }
// Out from under it (or away from its side), so it can come down
async function oilPanOut(ctx) {
      const S = oilJob.S, R = oilKit.pan;
      if (S.mode !== 'floor') { await tripWalk([ctx.world(S.stand.x - 0.6, S.stand.z + 0.3), ctx.world(S.stand.x - 2.7, S.stand.z + 0.35)], 1.6); }
      const h = oilHimAt(R); await ctx.walk(h.x - 0.2, h.z + 0.3);
      return oilRoll(ctx, R, oilEasePoses(R, S.out), 'The drain pan out again');
    }
// To the waste drums: the oil pumped over, the old filters into their drum
const OIL_FILTER_STEP = { can: 0.83, air: 0.95 };   // (his feet clear of the pan, his arms long enough)
async function oilEmpty(ctx) {
      const K = oilKit, R = K.pan, H = OIL_HOME.pan, pump = K.pump, lv = R.level || 0;
      const near = { x: H.x + 3.1, z: 10.9 }, way = oilWay(ctx, R, near);
      if (!way || !(await oilRoll(ctx, R, way, 'Rolling the old oil to the waste drums')) || !(await oilRoll(ctx, R, oilEasePoses(R, H)))) return false;
      const b = new THREE.Vector3(), lever = () => { pump.lever.updateWorldMatrix(true, false); return pump.lever.localToWorld(b.set(0.4, 0.057, 0)); }, pipe = () => { pump.pipe.updateWorldMatrix(true, false); return pump.pipe.localToWorld(b.set(0.25, -0.32, 0.8)); };
      const D = OIL_HOME.drums[1], stand = { x: D.x + 1.1, z: D.z + 0.12 }, byPipe = { x: D.x + 0.98, z: D.z + 0.95 };
      await ctx.walk(byPipe.x, byPipe.z);
      if (lv > 0.01) {
        const pull = async (to, title) => { await ctx.walk(byPipe.x, byPipe.z); ctx.say(title); await ctx.wait(300); await garageTurnTo(pipe()); const free = await oilReach(pipe); try { await oilHandsThere(null, pipe); await wsAnimate(900, k => oilPipe(to ? k : 1 - k)); } finally { free(); } };
        await pull(1, 'The pump\'s pipe down into the pan');
        await ctx.walk(stand.x, stand.z); await garageTurnTo(lever());
        const free = await oilReach(lever);
        try { await oilHandsThere(null, lever); await oilStep(ctx, 'Pumping the old oil into the waste drum', 0.7, (k, t) => { pump.lever.rotation.z = -0.35 * Math.sin(t * 4); oilPanLevel(lv * (1 - k)); }, 'All of it goes to the recycler.'); } finally { free(); pump.lever.rotation.z = 0; }
        await pull(0, 'The pipe up again');
      }
      oilPanLevel(0);
      const F = OIL_HOME.drums[0], top = oilWorld({ x: F.x + 0.12, y: 0.876 * OIL_U + 0.02, z: F.z });
      for (const n of [K.filterOld, K.airOld]) {
        if (!n.visible) continue;
        // (from the pan's far corner: the pump's pipe hangs over its near end, and his head was 19 cm in it for 2 to 3 s, BUG-475. An arm's length from the filter: from
        // a corner fixed on the floor the one was 20 cm out of his reach and jumped into his hands, and to the other he knelt with his feet in the pan)
        const G = ctx.site.group.position, q = n.getWorldPosition(b), nx = q.x - G.x, nz = q.z - G.z, ax = H.x + (n === K.airOld ? 0.95 : 0.75) - nx, az = H.z + (n === K.airOld ? 0.35 : 0.54) - nz, l = (n === K.airOld ? OIL_FILTER_STEP.air : OIL_FILTER_STEP.can) / Math.hypot(ax, az);
        await ctx.walk(nx + ax * l, nz + az * l); ctx.say('Old filters into their drum');
        await garageTurnTo(n.getWorldPosition(b));
        if (!(await garageTake(n, n, null))) break;
        K.ringOld.visible = false;
        await ctx.walk(F.x + 0.95, F.z);
        const o = carriedObject; await garageDropIn(top, o, ctx);
      }
      delete oilJob.done.pan; delete oilJob.done.lv;
      oilMark(oilJob.v, 'emptied');
      return true;
    }
// Let go of over an open drum: it falls in
async function garageDropIn(at, o, ctx) {
      let lies = null;
      await garageStepTo(ctx, at, null);
      setCarriedObject(null, 0, { to: at, placed: q => { lies = q; } });
      await keloHandoffSettled();
      if (!lies) return;
      const y = lies.position.y, h = 0.6;
      await wsAnimate(260, k => { lies.position.y = y - h * k * k; });
      keloHandoffDispose(lies);
    }
// The air filter: the new one off the pan, the old one back onto it
async function oilAir(ctx, bay, stand) {
      const K = oilKit, v = oilJob.v, P = maintParts(v);
      if (!K.airNew.visible) { oilMark(v, 'air'); return; }
      const by = () => { const R = K.pan; return { x: R.x, z: R.z + 0.95 }; };
      const box = oilAirFilter(), room = wnBuilt.hall.userData.inside, B = bay();
      if (!B) return;
      // (the old element is in the air box, under its lid, till he has it out)
      box.scale.setScalar(OIL_U); box.position.set(B.x - wnBuilt.hall.position.x, B.y - wnBuilt.hall.position.y - 0.06, B.z - wnBuilt.hall.position.z); box.visible = false; room.add(box);
      try {
        await ctx.walk(stand.x, stand.z);
        await garageStep(ctx, bay, 'Air box open, the dusty old element out', 1800, k => { box.visible = k > 0.7; });
        if (!(await garageTake(box, box, ctx))) return;
        await ctx.walk(by().x, by().z); await garageSetDown(K.airOld, ctx);
        if (!(await garageTake(K.airNew, K.airNew, ctx))) return;
        await ctx.walk(stand.x, stand.z); await garageSetDown(box, ctx);
        await garageStep(ctx, bay, `New air filter element in (${P.airFilter.replace(/^An? /, '')})`, jobMinutesMs(1), k => { box.position.y -= box.visible ? 0.0004 : 0; if (k > 0.5) box.visible = false; }, 'A clean one in, the box\'s clips shut.');
        oilMark(v, 'air');
      } finally { if (box.parent) box.parent.remove(box); }
    }
// Fresh oil: the jug and its funnel from the shelf, poured at the filler; or the oil dolly beside it, its nozzle in the filler
// (bay(): the open engine bay, or the filler at the machine's side)
// (aslant, its foot past his left shoulder: tipped straight away from him it went into his head. Radians, and units to that side)
const OIL_ASLANT = { turn: 0.9, side: 0.2 };
async function oilJugFill(ctx, bay, stand) {
      const K = oilKit, J = oilJob, v = J.v, P = maintParts(v), s = maintService(v), S = J.S, sh = OIL_HOME.shelf, home = { p: K.jug.position.clone(), q: K.jug.quaternion.clone() };
      const say = P.oil.replace(/^An? [\d ]*L? ?(drum|pail|jug) of /i, '');
      await ctx.walk(sh.x + 0.85, sh.z + 0.12);
      ctx.say('The jug of fresh oil off the shelf');
      if (!(await garageTake(K.jug, K.jug, ctx))) return false;
      await ctx.walk(stand.x, stand.z);
      const B = bay(); if (!B) return false;
      const G = ctx.site.group.position, k0 = indoorTrip.pos, away = new THREE.Vector3(k0.x - B.x, 0, k0.z - B.z).normalize();
      // (set on the fender's edge, his hands round it, then up to the filler)
      const jug = K.jug; K.root.attach(jug); const f0 = Math.atan2(-away.x, -away.z), aside = new THREE.Vector3(-Math.cos(f0), 0, Math.sin(f0)).multiplyScalar(OIL_ASLANT.side);
      jug.position.set(B.x - G.x + away.x * 0.02 + aside.x * 1.5, B.y - G.y - HALL_FLOOR_Y, B.z - G.z + away.z * 0.02 + aside.z * 1.5); jug.rotation.set(0, f0 - Math.PI / 2 + OIL_ASLANT.turn, 0); jug.updateMatrixWorld(true);
      await garageSetDown(jug, ctx); jug.visible = true;
      await garageStepTo(ctx, B);
      // (the funnel's stem well down in the filler, its rim just over the hood's line: 9 cm higher, the jug over it was out of his reach, BUG-304)
      const fill = new THREE.Vector3(B.x - away.x * 0.08 + aside.x, B.y - (S.fill ? 0.16 : 0.3), B.z - away.z * 0.08 + aside.z), fu = K.funnel, w = new THREE.Vector3(), grip = () => { fu.updateWorldMatrix(true, false); return fu.localToWorld(w.set(0, 0.17, 0)); };
      await garageTurnTo(B); await ctx.wait(350);
      let free = await oilReach(grip, null, 0.3, true);
      try {
        await oilHandsThere(grip, null); scene.attach(fu);
        await oilEase(fu, () => ({ p: fill, q: new THREE.Quaternion() }), 1100, 0.04);
      } finally { free(); }
      const h1 = new THREE.Vector3(), h2 = new THREE.Vector3(), side = (v, y, z) => { jug.updateWorldMatrix(true, false); return jug.localToWorld(v.set(0, y, z)); }, right = () => side(h1, 0.2 - 0.12 * Math.max(0, h1.set(0, 1, 0).applyQuaternion(jug.quaternion).y), -0.055), left = () => side(h2, 0.1, 0.055);   // (a hand flat on each side of it, the right one up it as it tips: by its handle, on top as it tips, his hand stayed 40 cm short of it)
      const rest = { p: jug.getWorldPosition(new THREE.Vector3()), q: jug.getWorldQuaternion(new THREE.Quaternion()) }, st = J.stream, lead = new THREE.Vector3(Math.sin(f0 + OIL_ASLANT.turn), 0, Math.cos(f0 + OIL_ASLANT.turn));
      // (its cap over the funnel, tipped by a: the cap 5 cm out from its middle and 31 cm up, metres)
      const tip = a => { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(lead.z, 0, -lead.x), a).multiply(rest.q), cap = new THREE.Vector3(0.052, 0.32, 0).multiplyScalar(OIL_U).applyQuaternion(q), p = fill.clone().setY(fill.y + 0.22 * OIL_U + 0.04).sub(cap); return { p, q }; };
      free = await oilReach(right, left, 0.3);
      try {
        await oilHandsThere(left, right);
        await oilEase(jug, () => tip(1.2), 1300, 0.03);
        await oilStep(ctx, `Refilling: ${P.oilLitres} L of ${say}`, 1 + P.oilLitres / 10, k => {
          const T = tip(1.2 + 0.4 * k); oilSet(jug, T.p, T.q);
          const c = jug.localToWorld(w.set(0.052, 0.327, 0)), y1 = fill.y + 0.1; st.visible = k < 0.97; st.rotation.z = 0; st.scale.set(0.012, Math.max(0.02, c.y - y1), 0.012); st.position.set(c.x - G.x, (c.y + y1) / 2 - G.y - HALL_FLOOR_Y, c.z - G.z); s.oilLevel = k;
        }, `Funnel in the filler, ${P.oilLitres} litres in.`);
        st.visible = false; s.oilLevel = 1;
        await oilEase(jug, () => rest, 1200, 0.03);
      } finally { free(); st.visible = false; }
      free = await oilReach(grip, null, 0.3, true);
      try { await oilHandsThere(grip, null); await oilEase(fu, () => oilFunnelRest(jug), 1100, 0.04); jug.attach(fu); } finally { free(); }
      oilMark(v, 'filled');
      J.jugBack = async () => {
        // (a step back first: he stood against it, his folded arms 25 cm off the jug)
        const j = jug.getWorldPosition(new THREE.Vector3()), k = indoorTrip.pos, d = Math.hypot(k.x - j.x, k.z - j.z);
        if (d > 0.05 && d < 0.55) { indoorTrip.back = true; try { await tripWalk([{ x: j.x + (k.x - j.x) / d * 0.6, y: k.y, z: j.z + (k.z - j.z) / d * 0.6 }], 1.4); } finally { indoorTrip.back = false; } }
        if (!(await garageTake(jug, jug, ctx))) return;
        K.root.attach(jug); jug.position.copy(home.p); jug.quaternion.copy(home.q); jug.scale.setScalar(OIL_U); oilFunnelOnJug();
        await ctx.walk(sh.x + 0.85, sh.z + 0.12); await garageSetDown(jug, ctx);
      };
      return true;
    }
function oilFunnelRest(jug) { jug.updateWorldMatrix(true, false); return { p: jug.localToWorld(new THREE.Vector3(...OIL_FUNNEL)), q: jug.getWorldQuaternion(new THREE.Quaternion()) }; }
const OIL_DOLLY_BY = 1.08;   // (so far beside him, middle to middle: at 0.95 its lever's grip was in his belly as he leaned over to put the nozzle in)
async function oilDollyFill(ctx, bay, stand) {
      const K = oilKit, J = oilJob, v = J.v, P = oilJobParts(), s = maintService(v), lk = oilLevelKey(), home = J.hyd ? OIL_HOME.hyd : OIL_HOME.dolly, R = J.hyd ? K.hyd : K.dolly, at = stand.by || { x: Math.min(stand.x - 0.15, Number.isFinite(stand.dolly) ? stand.dolly : Infinity), z: stand.z + OIL_DOLLY_BY, h: -Math.PI / 2 }, near = { x: at.x + 1.2 * Math.sin(at.h), z: at.z + 1.2 * Math.cos(at.h), h: at.h };   // (by: js/trackservice.js hydPlaces)
      const him = oilHimAt(R); await ctx.walk(him.x, him.z);
      // (come from the side: turned toward the machine on the spot first, or it swung round faster than he walked)
      const way = oilWay(ctx, R, near), turned = way && Math.abs(oilTurn(way[way.length - 1].h, at.h)) > 0.9;
      if (!way || !(await oilRoll(ctx, R, way, J.hyd ? 'Rolling the hydraulic oil to the machine' : 'Rolling the oil dolly to the machine', 'Fresh oil by the drum: too much of it for a jug.')) || !(await oilRoll(ctx, R, [...(turned ? oilSpinPoses(R, at.h) : []), ...oilEasePoses(turned ? { x: near.x, z: near.z, h: at.h } : R, at)]))) return false;
      await ctx.walk(stand.x, stand.z);
      const B = bay(); if (!B) return false;
      await garageTurnTo(B);
      const N = R.nozzle, nz = N.g, w = new THREE.Vector3(), get = () => { nz.updateWorldMatrix(true, false); return nz.localToWorld(w.set(0, 0.08, 0)); }, away = new THREE.Vector3(indoorTrip.pos.x - B.x, 0, indoorTrip.pos.z - B.z).normalize();
      // (the neck of a hydraulic tank stands square on its sloping edge: in along it, the spout 5 cm deep)
      const mouth = J.hyd && hydAt(v, 'hydfill'), neck = mouth && new THREE.Vector3(away.x, 1, away.z).normalize();
      const inAt = () => mouth ? ({ p: mouth.clone().addScaledVector(neck, 0.08), q: oilAxes(neck, new THREE.Vector3(away.z, 0, -away.x)) }) : ({ p: new THREE.Vector3(B.x + away.x * 0.12, B.y + 0.1, B.z + away.z * 0.12), q: oilAxes(new THREE.Vector3(away.x, 0.8, away.z), new THREE.Vector3(away.z, 0, -away.x)) });
      const go = async (to, ms) => { await oilEase(nz, () => { oilHoseShape(R); return to(); }, ms, 0.05); oilHoseShape(R); };
      const handAt = async (get, fn) => { await oilLook(get()); const free = await oilReach(get); try { await oilHandsThere(null, get); await fn(); } finally { free(); } }, hand = fn => handAt(get, fn);
      const b = new THREE.Vector3(), lever = () => { R.lever.updateWorldMatrix(true, false); return R.lever.localToWorld(b.set(0, 0.047, -0.44)); };
      if (mouth) { ctx.say('The filler cap up'); await hydCap(ctx, v, true, handAt); }
      await hand(async () => { ctx.say('The nozzle into the filler'); await go(inAt, 1300); });
      await garageTurnTo(lever());
      const free = await oilReach(lever);
      try { await oilHandsThere(null, lever); await oilStep(ctx, `Refilling: ${P.oilLitres} L of ${P.oil.replace(/^An? [\d ]*L? ?(drum|pail|jug) of /i, '')}`, 1 + P.oilLitres / 10, (k, t) => { R.lever.rotation.x = -0.3 * Math.sin(t * 3.6); s[lk] = k; }, `${P.oilLitres} litres, stroke by stroke, the meter counting.`); } finally { free(); R.lever.rotation.x = 0; }
      s[lk] = 1; oilMark(v, 'filled');
      await hand(async () => { ctx.say('The nozzle back on the dolly'); const rest = () => { N.parent.updateWorldMatrix(true, false); return { p: N.parent.localToWorld(N.p.clone()), q: N.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(N.q) }; }; oilLook(rest().p); await go(rest, 1300); nz.position.copy(N.p); nz.quaternion.copy(N.q); oilHoseShape(R); });
      if (mouth) { await garageTurnTo(mouth); await hydCap(ctx, v, false, handAt); }
      J.dollyBack = async () => {
        const h = oilHimAt(R); await ctx.walk(h.x, h.z);
        const back = J.hyd ? { x: home.x, z: home.z + 1.3, h: 0 } : { x: home.x + 1.3, z: home.z, h: Math.PI / 2 };
        if (!(await oilRoll(ctx, R, oilEasePoses(R, near), 'The oil dolly back to its place'))) return;
        const w2 = oilWay(ctx, R, back); if (w2 && await oilRoll(ctx, R, w2)) await oilRoll(ctx, R, oilEasePoses(R, home));
      };
      return true;
    }
// Dipstick out, wiped, read; run it and look for leaks; the service counter
async function oilCheck(ctx, bay, stand) {
      const v = oilJob.v, s = maintService(v), P = maintParts(v), B = bay();
      if (!B) return;
      await ctx.walk(stand.x, stand.z); await garageStepTo(ctx, B); await garageTurnTo(B);
      const G = wnBuilt.hall.position, along = new THREE.Vector3(Math.cos(indoorTrip.rotY), 0, -Math.sin(indoorTrip.rotY)), d = oilGroup(wnBuilt.hall.userData.inside), at = new THREE.Vector3(B.x, B.y - 0.585 * OIL_U, B.z).addScaledVector(along, 0.2).sub(G);
      // (in its tube, only its ring above it)
      d.add(oilKit.M.dipstick); d.scale.setScalar(OIL_U); d.position.copy(at);
      // (drawn out toward him, leaning on the tube's mouth: straight up, its ring went 27 cm over his reach)
      const top = 0.575 * OIL_U, mouth = at.clone().setY(at.y + top - 0.03), back = new THREE.Vector3(-Math.sin(indoorTrip.rotY), 0, -Math.cos(indoorTrip.rotY)), Y = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(), draw = e => { ax.copy(Y).multiplyScalar(Math.cos(1.1 * e)).addScaledVector(back, Math.sin(1.1 * e)); d.quaternion.setFromUnitVectors(Y, ax); d.position.copy(mouth).addScaledVector(ax, 0.03 + 0.47 * e - top); };
      const w = new THREE.Vector3(), get = () => { d.updateWorldMatrix(true, false); return d.localToWorld(w.set(0, 0.575, 0)); };
      const free = await oilReach(get);
      try {
        await oilHandsThere(null, get);
        await oilStep(ctx, 'Dipstick: wipe, dip, read', 0.5, k => { const u = k < 0.3 ? k / 0.3 : k < 0.45 ? 1 : k < 0.6 ? 1 - (k - 0.45) / 0.15 : k < 0.75 ? (k - 0.6) / 0.15 : k < 0.88 ? 1 : 1 - (k - 0.88) / 0.12, e = u * u * (3 - 2 * u); draw(e); }, `Right between the marks: ${Math.round((s.oilLevel || 1) * 100)} %.`);
      } finally { free(); if (d.parent) d.parent.remove(d); }
      await garageStep(ctx, () => { const p = garageCarSide(1.1); return p; }, 'Start it, check for leaks', jobMinutesMs(1), null, 'Running for a minute: no drips at the plug or the filter. Shut down, level again: on the mark.');
      await garageStep(ctx, () => garageCarSide(1.2), 'Service counter reset', jobMinutesMs(0.4), null, `Oil service logged at ${Math.round((s.hours || 0) * 10) / 10} engine hours.`);
      s.oilChangedAtHours = s.hours || 0; if (!Number.isFinite(s.oilLevel) || s.oilLevel < 1) s.oilLevel = 1;
      maintNote('oil-change', { id: v.id, oilLevel: s.oilLevel, litres: P.oilLitres, filter: P.oilFilter });
    }
// The whole of it, the machine up already where it goes up (js/garage.js plan). H: { nose, hood, bay, hoodTo, down }
async function oilChange(ctx, H) {
      const J = oilJob, v = J.v, D = J.done, S = J.S;
      if (D.all) return true;
      if (!oilUnderDone(J)) {
        if (!(await oilBringPan(ctx))) return false;
        await oilToStand(ctx);
        if (!D.plug) await oilDrain(ctx);
        if (!indoorTrip.active) return false;
        if (!D.filter) await oilFilterSwap(ctx);
        if (J.hyd && indoorTrip.active) await hydSeals(ctx);
        if (!indoorTrip.active) return false;
        if (!(await oilPanOut(ctx))) return false;
      }
      // (on the floor with its tank on another side: nothing to let down here, and no hood)
      if (!(S.tank && S.mode === 'floor')) await ctx.walk(H.nose.x, H.nose.z);
      await H.down();
      oilRigGone();
      J.stream = mmCyl(oilKit.root, 0.02, 1, 'oil', 0, 0, 0); J.stream.visible = false;
      await H.hoodTo(1);
      if (!D.air) await oilAir(ctx, H.bay, H.nose);
      if ((oilKit.pan.level || 0) > 0 || Math.hypot(oilKit.pan.x - OIL_HOME.pan.x, oilKit.pan.z - OIL_HOME.pan.z) > 0.2) { if (!(await oilEmpty(ctx))) return false; }
      if (!indoorTrip.active) return false;
      if (!D.filled) { if (!J.hyd && !D.poured) { useWorkshopSupply('engineOil', 1, 'Oil change'); oilMark(v, 'poured'); } if (!(await (S.litres > OIL_JUG_L ? oilDollyFill : oilJugFill)(ctx, H.bay, S.tank || H.nose))) return false; }
      if (J.hyd) await hydCheck(ctx, S.look ? null : H.nose); else await oilCheck(ctx, H.bay, H.nose);
      const back = J.jugBack || J.dollyBack;
      if (back) await back();
      if (!S.tank) { await ctx.walk(H.nose.x, H.nose.z); await H.hoodTo(0); }
      oilMark(v, 'all');   // (kept till the job is booked, js/garage.js finish: a reload before that did all of it again)
      return true;
    }
