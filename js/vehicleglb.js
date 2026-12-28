// Kelo-bot-1 — js/vehicleglb.js
// Loaded after farmmodels.js (and every other vehicle model file). Blender models of the vehicles and
// machines (assets/models/vehicles/*.glb, made by tools/blender/vehicles/*.py; original work, CC0).
//
// The drawn three.js model stays the vehicle: its groups are what the game drives (wheels, steering,
// the excavator's house/boom/stick/bucket, the forklift's mast and carriage, the rollers' drums), and
// its userData (seat, hitch, door...) is where Kelo-1 sits and boards. A GLB only changes the look:
//   - each GLB node named after a moving part (wheel_FL, house, boom, drum_F...) sits on that part's
//     pivot with its rest rotation, in metres; its meshes are hung under the drawn part (scaled 1.6
//     units a metre), so they turn with it;
//   - the GLB node "body" holds everything that does not move, hung under the model's body;
//   - the drawn meshes those replace are hidden (kept, so measured boxes, hitches and footprints are
//     what they were), and drawn parts the GLB has no node for stay as they are (rams, beacons, loads).
// If a file is missing, fails to load, or its pivots do not match the drawn model's, nothing changes.
// Files load once, only when a vehicle that uses one is near the camera (or is built off-scene, like
// a counter miniature), through the same two-at-a-time queue as js/realmodels.js; copies share geometry.

const VGLB_DIR = 'assets/models/vehicles/';
const VGLB_U = 1.6;                 // world units a metre (HV_U, FARM_U, RW_UNITS_PER_M)
const VGLB_NEAR = 160;              // load a file once a vehicle that uses it is this close to the camera
const VGLB_PIVOT_TOLERANCE = 0.12;  // units: a GLB pivot further than this from the drawn one is a mismatch

// Which model builder gets which file (args are the builder's own arguments)
const VGLB_MODELS = [
  { fn: 'pickupTruckModel', file: 'pickup.glb' },
  { fn: 'farmTractorModel', file: 'tractor.glb', args: 'row-crop' },
  { fn: 'farm2CompactModel', file: 'compact.glb' },
  { fn: 'farmTractorModel', file: 'tractor4wd.glb', args: '4WD articulated (big = true): js/farmmodels.js TRACTOR4WD_DIM' },
  { fn: 'forkliftModel', file: 'forklift.glb' },
  { fn: 'excavatorModel', file: 'excavator.glb', args: 'js/heavymodels.js hvExcavatorModel' },
  { fn: 'dumpTruckModel', file: 'dumptruck.glb', args: 'js/heavymodels.js hvDumpTruckModel' },
  { fn: 'farmCombineModel', file: 'combine.glb', args: 'js/farmmodels.js COMBINE_DIM' },
  { fn: 'farmGrainTruckModel', file: 'graintruck.glb', args: 'js/farmmodels.js GRAIN_DIM' },
  { fn: 'rwRollerModel', file: 'roller.glb', args: 'single drum' },
  { fn: 'rwRollerModel', file: 'tandemroller.glb', args: 'tandem' },
  { fn: 'rwPaverModel', file: 'paver.glb', args: 'js/roadworks.js PAVER_DIM (Cat AP555)' },
  { fn: 'rwDozerModel', file: 'dozer.glb', args: 'js/heavymodels.js hvDozerModel, D6_DIM (Cat D6)' },
  { fn: 'rwGraderModel', file: 'grader.glb', args: 'js/heavymodels.js hvGraderModel, CAT140_DIM (Cat 140)' },
  { fn: 'mixerTruckModel', file: 'mixer.glb', args: 'js/plantmodels.js MIXER_DIM (Mack Granite GU813, McNeilus 10 yd drum)' },
  { fn: 'bicycleModel', file: 'bike.glb' },
  { fn: 'electricScooterModel', file: 'scooter.glb' },
  { fn: 'snowmobileModel', file: 'snowmobile.glb' },
  { fn: 'rowboatModel', file: 'rowboat.glb', args: 'js/gearmodels.js ROWBOAT_SCALE (Lowe V1260 length): the oars are the drawn oarL/oarR' },
  { fn: 'canoeBoatModel', file: 'canoe.glb', args: 'js/gearmodels.js CANOE_DIM (Old Town Discovery 158): the paddle is the drawn paddle' },
  { fn: 'kayakBoatModel', file: 'kayak.glb', args: 'js/gearmodels.js KAYAK_DIM (Wilderness Systems Pungo 120): the paddle is the drawn paddle' },
  { fn: 'helicopterModel', file: 'helicopter.glb' },
  { fn: 'hotAirBalloonModel', file: 'balloon.glb' },
  { fn: 'quarryCrusherModel', file: 'crusher.glb' },
  { fn: 'quarryScreenModel', file: 'screenplant.glb' },
  { fn: 'quarryRampModel', file: 'quarryramp.glb', args: 'js/quarryramp.js QUARRY_RAMP' },
  { fn: 'quarryDrillModel', file: 'rockdrill.glb', args: 'js/quarrydrill.js (how its feed, steels and hammer are set)' },
  { fn: 'lowloaderModel', file: 'lowloader.glb', args: 'the tractor with its cab, and the trailer with its telescopic well; wrapped in js/lowloader.js' },
  { fn: 'wreckerModel', file: 'wrecker.glb', args: 'wrapped in js/towtruck.js (its boom, wheel-lift and outriggers: wreckerBoomPose, js/maintenance.js maintLiftArm)' },
  { fn: 'planeTrailerModel', file: 'planetrailer.glb', args: 'js/planetrailer.js (its moving parts and how they are set)' },
  { fn: 'planeWingStandModel', file: 'wingstand.glb', args: 'js/planetrip.js' },
  { fn: 'planeStoolModel', file: 'stepstool.glb', args: 'js/planetrip.js' },
  { fn: 'BUILD_MODELS.ultralight', file: 'ultralight.glb', args: 'staged: one node per build piece' }
];

const vglbFiles = new Map();     // file -> { scene, failed, promise, waiting: [] }
const vglbPending = [];          // { wrap, file, resolve, since }
let vglbLoader = null;
let vglbTimer = null;

// A GLB node that is one of the model's moving parts (or a marker), by its name
function vglbRole(name) {
      if (/^wheel_/.test(name)) return 'wheel';
      if (/^drum_/.test(name)) return 'drum';
      if (/^steer_/.test(name)) return 'steer';
      if (name === 'steeringWheel') return 'steeringWheel';
      if (name === 'body') return 'body';
      if (name === 'seat' || name === 'hitch' || /^mark_/.test(name)) return 'marker';
      if (/^ctl_/.test(name)) return 'control';   // a cab control only the GLB has (pedal, lever): hung on the body on its own pivot
      return 'part';
    }

function vglbLoadFile(file) {
      let rec = vglbFiles.get(file);
      if (rec) return rec.promise;
      rec = { scene: null, failed: false, promise: null };
      vglbFiles.set(file, rec);
      if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      if (!vglbLoader) vglbLoader = new THREE.GLTFLoader();
      const shared = typeof realModelQueue !== 'undefined' && typeof startRealModelLoads === 'function' && typeof realModelLoadDone === 'function';
      rec.promise = new Promise(resolve => {
        const done = scene => { if (shared) realModelLoadDone(); resolve(scene); };
        const job = () => vglbLoader.load(VGLB_DIR + file, async gltf => {
          gltf.scene.updateMatrixWorld(true);
          // (its plainer lists for further off and its shadow's shape: js/vehiclebudget.js. A file whose lists cannot be read is drawn whole)
          const lists = typeof vehicleBudgetOpen === 'function' ? await vehicleBudgetOpen(gltf).catch(() => null) : null;
          if (typeof vehicleSurfaceFile === 'function') vehicleSurfaceFile(gltf.scene, file);
          if (lists && lists.size) vehicleBudgetClose(gltf.scene, lists);
          const ready = warm => { rec.warm = warm; rec.scene = gltf.scene; done(rec.scene); };
          // (its shaders first, the drawn model stands there meanwhile: swapped in cold, a pickup held the game up 145 ms.
          // rec.warm keeps them for the next one)
          if (typeof shaderWarmModel === 'function') shaderWarmModel(gltf.scene, vglbMaterial).then(ready, () => ready(null));
          else ready(null);
        }, undefined, () => {
          // A missing or blocked file just means the drawn model stays
          rec.failed = true;
          done(null);
        });
        if (shared) { realModelQueue.push(job); startRealModelLoads(); } else job();
      });
      return rec.promise;
    }

// The GLB's part nodes (Blender Empties come in as plain Object3Ds; meshes are named <part>_<material>):
// [{ node, role, name, pos (units, in the GLB root frame) }]
function vglbPartNodes(root) {
      const out = [];
      root.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      root.traverse(o => {
        if (o === root || o.type !== 'Object3D' || !o.name) return;
        const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), p = new THREE.Vector3(), rot = new THREE.Quaternion();
        m.decompose(p, rot, new THREE.Vector3());
        p.multiplyScalar(VGLB_U);
        // the moving part it rides on (a control or anchor in the excavator's house): its name and where it is in
        // that part's own frame (units at full size, and its rotation there)
        let on = o.parent;
        while (on && on !== root && vglbRole(on.name) !== 'part') on = on.parent;
        if (on === root || (on && !on.name)) on = null;
        let local = null;
        if (on) {
          const lm = new THREE.Matrix4().copy(on.matrixWorld).invert().multiply(o.matrixWorld), lp = new THREE.Vector3(), lq = new THREE.Quaternion();
          lm.decompose(lp, lq, new THREE.Vector3());
          local = { pos: lp.multiplyScalar(VGLB_U), rot: lq };
        }
        out.push({ node: o, role: vglbRole(o.name), name: o.name, pos: p, rot, on: on ? on.name : null, local });
      });
      return out;
    }

// The drawn model's own parts: what each GLB role can hang on
function vglbDrawnParts(wrap) {
      const ud = wrap.userData, P = { wheel: [], drum: [], steer: [], steeringWheel: [], named: {}, keep: new Set() };
      Object.keys(ud).forEach(k => {
        const v = ud[k];
        if (k === 'mini') return;
        if (v && v.isObject3D) { P.named[k] = v; P.keep.add(v); }
        else if (Array.isArray(v)) v.forEach(o => { if (o && o.isObject3D) P.keep.add(o); });
      });
      if (Array.isArray(ud.drums)) P.drum = ud.drums.filter(o => o && o.isObject3D);
      // the drawn steering wheels as built (js/cabs.js may since have put its own wheel within his reach and
      // retired the drawn one: the GLB's still hangs on it, so it is hidden with it)
      if (Array.isArray(ud.vglbSteeringWheels)) P.steeringWheel = ud.vglbSteeringWheels.filter(o => o && o.isObject3D);
      wrap.traverse(o => {
        if (o.userData.wheelRadius && !P.drum.includes(o)) { P.wheel.push(o); P.keep.add(o); }
        if (o.userData.steer) { P.steer.push(o); P.keep.add(o); }
        if (o.userData.steeringWheel && !(ud.vglbSteeringWheels || []).includes(o)) { P.steeringWheel.push(o); P.keep.add(o); }
        // hydraulic rams (js/heavykit.js hvRam) re-aim every frame: never hidden
        if (typeof hvRamsOf !== 'undefined' && hvRamsOf.get(o)) hvRamsOf.get(o).forEach(r => P.keep.add(r.g));
      });
      return P;
    }

// Where a drawn node is, in units, in the frame of the model at full size (the miniature's own frame)
function vglbPosIn(mini, o) {
      mini.updateMatrixWorld(true);
      const p = new THREE.Vector3();
      o.getWorldPosition(p);
      return mini.worldToLocal(p);
    }
function vglbScaleIn(mini, o) {
      const a = new THREE.Vector3(), b = new THREE.Vector3();
      o.getWorldScale(a); mini.getWorldScale(b);
      return a.x / (b.x || 1);
    }

// Match every GLB part node to a drawn part; null if any pivot is missing or out of place
function vglbPlan(wrap, glbRoot) {
      const mini = wrap.userData.mini, body = mini && mini.children[0];
      if (!mini || !body) return null;
      const D = vglbDrawnParts(wrap), plan = [], used = new Set();
      // parts with a rest pose of their own (the rowboat's oars are built shipped inside the hull: js/gearmodels.js
      // rowboatOarPose; the grader's moldboard, which js/grading.js lifts to carry) are matched at rest, then put back
      const moved = Object.values(D.named).filter(o => o.userData && o.userData.restPos).map(o => ({ o, p: o.position.clone(), q: o.quaternion.clone() }));
      moved.forEach(({ o }) => { o.position.copy(o.userData.builtPos || o.userData.restPos); if (o.userData.restQuat) o.quaternion.copy(o.userData.restQuat); else o.quaternion.identity(); });
      try { return vglbPlanParts(glbRoot, D, plan, used, mini, body); }
      finally { moved.forEach(({ o, p, q }) => { o.position.copy(p); o.quaternion.copy(q); }); mini.updateMatrixWorld(true); }
    }
function vglbPlanParts(glbRoot, D, plan, used, mini, body) {
      for (const g of vglbPartNodes(glbRoot)) {
        if (g.role === 'marker') continue;
        let target = null;
        if (g.role === 'body') target = body;
        else if (g.role === 'control') target = (g.on && D.named[g.on]) || body;   // on the house if it is in the house
        else if (g.role === 'part') target = D.named[g.name] || null;
        else {
          let best = Infinity;
          D[g.role].forEach(o => {
            if (used.has(o)) return;
            const d = vglbPosIn(mini, o).distanceTo(g.pos);
            if (d < best) { best = d; target = o; }
          });
        }
        if (!target) { vglbWarn(g.name + ': no drawn part to hang on'); return null; }
        if (g.role !== 'body' && g.role !== 'control') {
          const d = vglbPosIn(mini, target).distanceTo(g.pos);
          if (d > VGLB_PIVOT_TOLERANCE) { vglbWarn(g.name + ': pivot is ' + d.toFixed(3) + ' units from the drawn one'); return null; }
        }
        used.add(target);
        plan.push({ g, target });
      }
      return plan.length ? { plan, D, mini, body } : null;
    }

function vglbWarn(msg) {
      if (typeof console !== 'undefined') console.warn('[vehicleglb] ' + msg);
    }

// Swap the look of one drawn model for the GLB (plan from vglbPlan)
function vglbApply(wrap, file, glbRoot) {
      const P = vglbPlan(wrap, glbRoot);
      if (!P) return false;
      const targets = new Set(P.plan.map(p => p.target));
      const hide = [];
      // the drawn meshes each target owns: its subtree, stopping at other parts and kept nodes
      // (the body's start at the model's top: js/machinemodels.js machineMergeStatic joins the static
      // meshes into meshes hung on the model itself, outside the body)
      const own = (o, root) => {
        if (o !== root && o !== P.body && (targets.has(o) || P.D.keep.has(o))) return;
        if (o.isMesh && !o.userData.vglb) hide.push(o);
        o.children.forEach(c => own(c, root));
      };
      P.plan.forEach(({ target }) => { if (target === P.body) own(wrap, wrap); else own(target, target); });
      // hang the GLB meshes on the drawn parts
      P.plan.forEach(({ g, target }) => {
        const holder = new THREE.Group();
        holder.name = 'vglb:' + g.name;
        holder.userData.vglb = true;
        holder.scale.setScalar(VGLB_U / (vglbScaleIn(P.mini, target) || 1));
        if (g.role === 'control') {
          // on its own pivot (units in the body's frame) with its rest rotation, so the game can turn it about that pivot
          const onPart = target !== P.body && g.local;
          holder.position.copy(onPart ? g.local.pos : g.pos).multiplyScalar(1 / (vglbScaleIn(P.mini, target) || 1));
          holder.quaternion.copy(onPart ? g.local.rot : g.rot);
          holder.userData.restQuaternion = holder.quaternion.clone();
          (wrap.userData.controls || (wrap.userData.controls = {}))[g.name.slice(4)] = holder;
        }
        g.node.children.forEach(c => {
          if (!c.isMesh && c.type !== 'Group') return;                // a nested part or marker
          const copy = c.clone(true);
          copy.traverse(o => {
            o.userData.vglb = true;
            if (!o.isMesh) return;
            o.castShadow = !(o.material && o.material.name === 'bits');   // (signs, knobs and lamps lie on what throws the shadow)
            o.receiveShadow = true;
            o.userData.realModel = true;       // applyMaterialLook leaves it alone
            o.userData.sharedGeometry = true;  // every copy shares it
            o.material = Array.isArray(o.material) ? o.material.map(m => vglbMaterial(m)) : vglbMaterial(o.material, o);
          });
          holder.add(copy);
        });
        if (typeof vehicleBudgetDress === 'function') vehicleBudgetDress(g.node, holder);
        target.add(holder);
      });
      // (a drawn part that is itself a mesh, like the forklift's wheels, carries the GLB meshes as its
      // children, so it is not hidden: it is drawn with nothing instead)
      hide.forEach(o => {
        o.userData.vglbHidden = true;
        if (o.children.length) { o.userData.vglbMaterial = o.material; o.material = vglbNothing(); }
        else o.visible = false;
      });
      // the cab's anchor points (mark_* nodes: seat H-point, hand grips, pedal pads, eye point, steps), in units in
      // the model's own full-size frame, for Kelo's hands, feet and eyes
      // (at rest; one on a moving part also has anchorOn[name] = { part, pos }: the part's name and the point in that
      // part's own frame, units at full size, so it can follow the part as it moves)
      vglbPartNodes(glbRoot).forEach(g => {
        if (!/^mark_/.test(g.name)) return;
        (wrap.userData.anchors || (wrap.userData.anchors = {}))[g.name.slice(5)] = g.pos.clone();
        // (and which way it faces, in the same frame: the rowboat's H-point is turned to the stern, js/kelo-cab.js)
        (wrap.userData.anchorRot || (wrap.userData.anchorRot = {}))[g.name.slice(5)] = g.rot.clone();
        if (g.on && g.local) (wrap.userData.anchorOn || (wrap.userData.anchorOn = {}))[g.name.slice(5)] = { part: g.on, pos: g.local.pos.clone() };
      });
      wrap.userData.glbModel = file;
      if (wrap.userData.cabFile) vglbCabTakes(wrap);
      vglbRemeasure(wrap);
      if (typeof vehicleGrainWatch === 'function') vehicleGrainWatch(wrap);   // (js/vehiclesurfaces.js)
      return true;
    }

// A cab drawn in code with his marks in it (cabDrawn), and a file with a whole cab of its own (cabFile, js/towtruck.js): the file's marks, wheel and levers
// count from now on, also on the vehicle's mesh, which got the drawn ones when it was built (js/vehicles.js buildVehicleMesh). Else he drives with his
// hands on a wheel that is not there, and js/cabs.js puts its own dash into the file's. Not while he climbs in or out: his way goes by the old marks
function vglbCabTakes(wrap) {
      delete wrap.userData.cabDrawn;
      const m = wrap.parent; if (!m || !m.userData || m.userData.anchors !== wrap.userData.anchors) return;
      if ((typeof vehClimb !== 'undefined' && vehClimb) || (typeof keloCabBoarding === 'function' && keloCabBoarding())) { setTimeout(() => { if (wrap.parent === m) vglbCabTakes(wrap); }, 500); return; }
      const { controls, anchorRot, anchorOn, glbModel } = wrap.userData; Object.assign(m.userData, { controls, anchorRot, anchorOn, glbModel });
      delete m.userData.cabDrawn; delete m.userData.keloCab;
    }
// Driving, parking and hauling measure a vehicle's visible meshes once and keep the result (js/driving.js
// drvSize, js/machinepark.js parkBody, js/trips.js tripCargoBox): measure again now its look has changed
function vglbRemeasure(wrap) {
      if (typeof vehicleMeshes === 'undefined') return;
      for (const id in vehicleMeshes) {
        const m = vehicleMeshes[id];
        if (!m || (m !== wrap && !m.children.includes(wrap))) continue;
        if (typeof drvDims !== 'undefined') delete drvDims[id];
        if (typeof invalidateParkBody === 'function') invalidateParkBody(id);
        if (typeof parkObsKey !== 'undefined') parkObsKey = '';
        delete m.userData.tripBox;
      }
    }

let vglbNothingMat = null;
function vglbNothing() {
      if (!vglbNothingMat) vglbNothingMat = new THREE.MeshBasicMaterial({ visible: false });
      return vglbNothingMat;
    }

// Each copy gets its own materials (so fading or tinting one vehicle leaves the rest alone), set up like
// js/realmodels.js does: glTF colours are linear, and polished metal needs something to reflect
// Cab glass: next to no colour of its own, the sky's shine on it. Sunlight on a pale tint lay over the whole pane like milk, and he was not to be
// seen behind it (the recovery truck, 2026-12-24)
// The lamps of the vehicle files: dark while a vehicle stands, lit while he drives it in the dark (js/vehicles.js vehicleRideFrame calls vglbLampsSet).
// Most of them are corners of the one mesh `bits`, known by the lamp colours of tools/blender/vehicles/look.py; the forklift's and the recovery
// truck's are materials of their own. White shines only ahead: a reversing lamp stays dark
const VGLB_LAMPS = { white: 1.5, red: 0.85, amber: 0.6 }, VGLB_LAMP_MAT = /^(?:lamp|glow)_(white|red|amber)$/;
const vglbLampOn = new WeakMap();   // a `bits` material -> its uniform { value: 0 or 1 }
function vglbLampShader(m) {
      const on = { value: 0 }; vglbLampOn.set(m, on);
      m.onBeforeCompile = sh => {
        sh.uniforms.vglbLit = on;
        // (the colours as the files hold them, linear: lamp_white, lamp_red, lamp_amber; a red knob or sign is 0.011 away)
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVglbLamp;').replace('#include <begin_vertex>', `#include <begin_vertex>
vVglbLamp = distance(color.rgb, vec3(0.906, 0.878, 0.761)) < 0.006 && normal.x > -0.3 ? vec3(1.0, 0.92, 0.72) * ${VGLB_LAMPS.white.toFixed(2)} : distance(color.rgb, vec3(0.576, 0.012, 0.012)) < 0.006 ? vec3(1.0, 0.03, 0.02) * ${VGLB_LAMPS.red.toFixed(2)} : distance(color.rgb, vec3(0.914, 0.341, 0.004)) < 0.006 ? vec3(1.0, 0.36, 0.01) * ${VGLB_LAMPS.amber.toFixed(2)} : vec3(0.0);`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVglbLamp;\nuniform float vglbLit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vVglbLamp * vglbLit;');
      };
      m.customProgramCacheKey = () => 'vglbLamps';
    }
function vglbLampsSet(root, lit) {
      root.traverse(o => {
        if (!o.isMesh || !o.userData.vglb) return;
        for (const m of [].concat(o.material)) {
          const on = vglbLampOn.get(m), k = VGLB_LAMP_MAT.exec(m.name || '');
          if (on) on.value = lit ? 1 : 0;
          else if (k && m.emissive) m.emissiveIntensity = lit ? VGLB_LAMPS[k[1]] / Math.max(0.05, m.emissive.r, m.emissive.g, m.emissive.b) : 0;
        }
      });
    }
const VGLB_GLASS = { color: 0x9fb6c0, opacity: 0.15, metalness: 0.7, roughness: 0.05, glint: 1.6 };
// (the moon or a lamp in the pane is a glint, never a star over the whole cab: the grain truck's windscreen at night)
function vglbGlassShader(sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(${VGLB_GLASS.glint.toFixed(1)}));`);
    }
function vglbMaterial(m, mesh = null) {
      const c = m.clone();
      if (c.name === 'glass') { c.color.setHex(VGLB_GLASS.color); c.opacity = VGLB_GLASS.opacity; c.metalness = VGLB_GLASS.metalness; c.roughness = VGLB_GLASS.roughness; c.onBeforeCompile = vglbGlassShader; c.customProgramCacheKey = () => 'vglbGlass'; }
      if (c.transparent) c.forceSinglePass = true;   // (a thin pane seen from both sides: once is enough, not its back and then its front)
      if (c.name === 'bits' && c.vertexColors) vglbLampShader(c);
      if (VGLB_LAMP_MAT.test(c.name) && c.emissive) c.emissiveIntensity = 0;
      if (typeof matchRendererEncoding === 'function') matchRendererEncoding(c);
      if (c.metalness > 0.3 && !c.envMap && typeof materialReflections === 'function') {
        c.envMap = materialReflections();
        c.envMapIntensity = 1;
      }
      if (typeof vehicleSurfaceDress === 'function') vehicleSurfaceDress(c, mesh); // (what it is made of: js/vehiclesurfaces.js)
      return c;
    }

// Is this object in the world, and how far is it from the camera?
function vglbDistance(o) {
      let top = o;
      while (top.parent) top = top.parent;
      if (typeof scene === 'undefined' || top !== scene) return -1; // off-scene (a miniature, a thumbnail)
      if (typeof camera === 'undefined' || !camera) return 0;
      // one of Kelo-1's own vehicles (js/vehicles.js vehicleMeshes): at once, wherever it is parked (he may board it
      // any time, and his cab needs its anchors: js/kelo-cab.js)
      if (typeof vehicleMeshes !== 'undefined') for (const id in vehicleMeshes) { const m = vehicleMeshes[id]; if (m && (m === o || m.children.includes(o))) return 0; }
      const p = new THREE.Vector3();
      o.getWorldPosition(p);
      // near the camera or near Kelo-1 (the vehicle he walks to and rides needs its cab anchors even while
      // the camera looks elsewhere)
      const kelo = typeof keloGroup !== 'undefined' && keloGroup && keloGroup.position ? p.distanceTo(keloGroup.position) : Infinity;
      return Math.min(p.distanceTo(camera.position), kelo);
    }

function vglbTick() {
      for (let i = vglbPending.length - 1; i >= 0; i--) {
        const job = vglbPending[i];
        const rec = vglbFiles.get(job.file);
        if (rec && rec.failed) { vglbPending.splice(i, 1); job.resolve(false); continue; }
        if (rec && rec.scene) {
          vglbPending.splice(i, 1);
          let ok = false;
          try { ok = (job.apply || vglbApply)(job.wrap, job.file, rec.scene); } catch (e) { vglbWarn(job.file + ': ' + e.message); }
          job.resolve(ok);
          continue;
        }
        const d = vglbDistance(job.wrap);
        if (rec) continue; // loading
        if (d < 0 ? Date.now() - job.since > 300 : d < VGLB_NEAR) vglbLoadFile(job.file).then(() => vglbTick());
        else if (d < 0 && !job.wrap.parent && Date.now() - job.since > 60000) { vglbPending.splice(i, 1); job.resolve(false); } // thrown away
      }
      if (!vglbPending.length && vglbTimer) { clearInterval(vglbTimer); vglbTimer = null; }
    }

// Ask for a drawn model to get its GLB look once the file is loaded
// (apply: how to swap it in; a staged build's is deferred, so the builder's caller finishes setting it up first)
function vglbRequest(wrap, file, apply = null) {
      if (!wrap || !wrap.userData || (!apply && !wrap.userData.mini) || typeof THREE === 'undefined') return wrap;
      if (!apply && !wrap.userData.vglbSteeringWheels) {
        const sw = [];
        wrap.traverse(o => { if (o.userData && o.userData.steeringWheel) sw.push(o); });
        wrap.userData.vglbSteeringWheels = sw;
      }
      const rec = vglbFiles.get(file);
      if (rec && rec.failed) return wrap;
      if (rec && rec.scene && !apply) {
        try { vglbApply(wrap, file, rec.scene); } catch (e) { vglbWarn(file + ': ' + e.message); }
        return wrap;
      }
      let resolve;
      const p = new Promise(r => { resolve = r; });
      // thumbnails wait for it (js/realmodels.js realModelsPending), but never for long
      wrap.userData.realModelPending = Promise.race([p, new Promise(r => setTimeout(r, 8000))]).then(() => { wrap.userData.realModelPending = null; });
      vglbPending.push({ wrap, file, resolve, since: Date.now(), apply });
      if (!vglbTimer && typeof setInterval === 'function') vglbTimer = setInterval(vglbTick, 500);
      return wrap;
    }

// --- Staged builds (the airplane Kelo-1 builds, js/buildmodels.js) --------------------------------------
// The build model lists its pieces per sub-assembly in the order they go on (root.userData.parts), and the build
// shows the first so many of each. Its GLB has one node per piece, <sub>_<n>, modelled in the model's own frame:
// each hangs on its drawn piece (so it shows exactly when that piece does), and the drawn piece keeps its material
// but draws nothing. GLB meshes whose material is named 'drawn' use the drawn piece's own material, so the build's
// paint stages (bare steel to primer, fabric white to silver to yellow) still show. Every sub-assembly must have
// exactly as many nodes as pieces, each near its piece, or nothing changes.
function vglbApplyStaged(root, file, glbRoot) {
      const parts = root.userData && root.userData.parts;
      if (!parts) return false;
      // (a wing that is off is put on for the measuring, then goes back to where it was; a propeller he left upright is level for it, as it was
      // built: after a reload the drawn blades were hung on the turned one, and stood level for good)
      const prop = root.userData.prop, turned = prop ? prop.rotation.x : 0; if (prop) prop.rotation.x = Math.PI / 2;
      const off = Object.values(root.userData.wings || {}).map(g => ({ g, on: g.parent, p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), f: g.userData.fold || 0 }));
      off.forEach(({ g, f }) => { root.add(g); g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(1); if (f) ultralightFoldStruts(g, 0); });
      try { const ok = vglbHangStaged(root, file, glbRoot, parts); if (ok && root.userData.whole) vglbJoinWhole(root); return ok; }
      finally { if (prop) prop.rotation.x = turned; off.forEach(({ g, on, p, q, s, f }) => { if (on) on.add(g); g.position.copy(p); g.quaternion.copy(q); g.scale.copy(s); if (f) ultralightFoldStruts(g, f); }); }
    }
function vglbHangStaged(root, file, glbRoot, parts) {
      glbRoot.updateMatrixWorld(true);
      root.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const plan = [], box = new THREE.Box3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3();
      for (const [sub, list] of Object.entries(parts)) {
        if (glbRoot.getObjectByName(`${sub}_${list.length}`)) { vglbWarn(`${file}: more ${sub} pieces than drawn`); return false; }
        for (let i = 0; i < list.length; i++) {
          const node = glbRoot.getObjectByName(`${sub}_${i}`), piece = list[i];
          if (!node) { vglbWarn(`${file}: no ${sub}_${i}`); return false; }
          // the piece's centre (in the model's frame) and the node's must agree
          box.makeEmpty(); piece.traverse(o => { if (o.isMesh) box.expandByObject(o); });
          if (box.isEmpty()) continue;
          box.getCenter(c1).applyMatrix4(inv);
          // (a wing's pins and their pull handles have no drawn piece: not measured)
          const pins = node.children.filter(c => /^ctl_pin_/.test(c.name)); pins.forEach(c => node.remove(c));
          box.setFromObject(node).getCenter(c2);
          pins.forEach(c => node.add(c));
          if (c1.distanceTo(c2) > 0.05) { vglbWarn(`${file}: ${sub}_${i} is ${c1.distanceTo(c2).toFixed(3)} m from its drawn piece`); return false; }
          plan.push({ node, piece });
        }
      }
      const holders = new Map();   // GLB piece node -> its holder (the GLB scene is shared: nothing is stored on it)
      plan.forEach(({ node, piece }) => {
        const holder = new THREE.Group();
        holder.name = 'vglb:' + node.name;
        holder.userData.vglb = true;
        holder.matrixAutoUpdate = false;
        holder.matrix.copy(piece.matrix).invert();           // the node is in the model's frame, the piece in its own
        holder.matrix.decompose(holder.position, holder.quaternion, holder.scale);   // (what works a place out from these, js/vehiclesolid.js vsRel, took the airplane for twice its size)
        const own = piece.isMesh ? piece.material : null;
        // the drawn piece (and any meshes inside it) keeps its place, geometry (the paint step reads its type) and
        // material, but draws nothing (each piece's geometry is its own)
        piece.traverse(o => { if (o.isMesh && !o.userData.vglb) { o.geometry.setDrawRange(0, 0); o.userData.vglbHidden = true; } });
        node.children.forEach(c => {
          if (!c.isMesh && c.type !== 'Group') return;
          const copy = c.clone(true);
          copy.traverse(o => {
            o.userData.vglb = true;
            if (!o.isMesh) return;
            o.castShadow = true; o.receiveShadow = true;
            o.userData.realModel = true; o.userData.sharedGeometry = true; o.userData.sharedMat = /^drawn/.test(o.material.name || '');
            o.material = o.userData.sharedMat && own ? own : vglbMaterial(o.material, o);
          });
          holder.add(copy);
        });
        piece.add(holder);
        holders.set(node, holder);
      });
      // the cockpit's controls and anchors, as vglbApply: a ctl_* node inside a piece's node turns on its own pivot
      // (in the holder, whose frame is the model's), so it shows when that piece does; mark_* anchors in units
      vglbPartNodes(glbRoot).forEach(g => {
        if (/^mark_/.test(g.name)) {
          (root.userData.anchors || (root.userData.anchors = {}))[g.name.slice(5)] = g.pos.clone();
          return;
        }
        if (g.role !== 'control') return;
        let on = g.node.parent;
        while (on && on !== glbRoot && !holders.has(on)) on = on.parent;
        if (!on || on === glbRoot) { vglbWarn(`${file}: ${g.name} is not inside a build piece`); return; }
        const holder = new THREE.Group();
        holder.name = 'vglb:' + g.name;
        holder.userData.vglb = true;
        holder.position.copy(g.pos).multiplyScalar(1 / VGLB_U);
        holder.quaternion.copy(g.rot);
        holder.userData.restQuaternion = holder.quaternion.clone();
        g.node.children.forEach(c => {
          if (!c.isMesh && c.type !== 'Group') return;
          const copy = c.clone(true);
          copy.traverse(o => {
            o.userData.vglb = true;
            if (!o.isMesh) return;
            o.castShadow = true; o.receiveShadow = true;
            o.userData.realModel = true; o.userData.sharedGeometry = true;
            o.material = vglbMaterial(o.material, o);
          });
          holder.add(copy);
        });
        holders.get(on).add(holder);
        (root.userData.controls || (root.userData.controls = {}))[g.name.slice(4)] = holder;
      });
      root.userData.glbModel = file;
      return true;
    }
// A finished build needs its pieces no longer: what does not move against its neighbours is one mesh a material (the airplane was 230 draws).
// What turns or comes off keeps its own: a wheel, the propeller, a control or pin, a wing, a strut that folds
let vglbClearGlass = null;   // (a new airplane's windows: clear, not the tinted, dusty glass of a road machine's cab, js/heavykit.js: behind that he was hard to see)
function vglbClear(m) { return Boolean(m && m.transparent && m.opacity < 0.6); }   // (clear glass lets the sun in: with the shadow of a solid sheet he sat in the dark)
function vglbJoinWhole(root) {
      const own = new Set([...Object.values(root.userData.wings || {}), root.userData.prop].filter(Boolean)), sets = new Map(), inv = new THREE.Matrix4();
      Object.values(root.userData.wings || {}).forEach(g => (g.userData.struts || []).forEach(o => own.add(o)));
      root.updateMatrixWorld(true);
      root.traverse(o => {
        if (!o.isMesh || !o.userData.vglb || !o.geometry.index) return;
        if (o.material.name === 'hv-glass') o.material = vglbClearGlass || (vglbClearGlass = Object.assign(new THREE.MeshStandardMaterial({ color: 0xeaf4f8, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 1.2, side: THREE.DoubleSide }), { name: 'clear-glass' }));
        if (vglbClear(o.material)) { o.castShadow = false; o.userData.castLocked = true; }
        let on = o.parent;
        while (on !== root && !own.has(on) && !on.userData.wheelRadius && !on.name.startsWith('vglb:ctl_')) on = on.parent;
        const m = o.material, key = [on.uuid, o.userData.sharedMat ? 'drawn' + m.transparent + m.opacity + m.side : m.name, m.color.getHex()].join();
        if (!sets.has(key)) sets.set(key, { on, list: [] });
        sets.get(key).list.push(o);
      });
      for (const { on, list } of sets.values()) {
        if (list.length < 2) continue;
        let n = 0, k = 0; list.forEach(o => { n += o.geometry.attributes.position.count; k += o.geometry.index.count; });
        const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new (n > 65535 ? Uint32Array : Uint16Array)(k), v = new THREE.Vector3(), nm = new THREE.Matrix3();
        inv.copy(on.matrixWorld).invert(); n = k = 0;
        list.forEach(o => {
          const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
          for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (n + i) * 3);
            v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(N, (n + i) * 3);
          }
          for (let i = 0; i < g.index.count; i++) I[k + i] = g.index.getX(i) + n;
          n += p.count; k += g.index.count;
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
        const one = new THREE.Mesh(g, list[0].material);
        one.name = list[0].name; one.receiveShadow = true; one.castShadow = !vglbClear(list[0].material);
        Object.assign(one.userData, { vglb: true, ...(one.castShadow ? {} : { castLocked: true }), realModel: true, sharedMat: list[0].userData.sharedMat });
        list.forEach(o => o.parent.remove(o));
        on.add(one);
      }
      // (a piece with nothing left of its own to show is out of the drawing altogether)
      Object.values(root.userData.parts).forEach(list => list.forEach(o => { let live = false; o.traverse(c => { if (c.isMesh && !c.userData.vglbHidden) live = true; }); if (!live) o.visible = false; }));
    }
// A staged build model asks for its GLB (after the build code has finished setting it up)
function vglbRequestStaged(root, file) {
      if (!root || !root.userData || !root.userData.parts) return root;
      return vglbRequest(root, file, vglbApplyStaged);
    }

// Wrap a model builder so what it builds asks for its GLB
function vglbWrapBuilder(build, pick) {
      const wrapped = function (...args) {
        const model = build.apply(this, args);
        try {
          const file = pick(args);
          if (file) vglbRequest(model, file);
        } catch (e) { vglbWarn(e.message); }
        return model;
      };
      wrapped.vglbOriginal = build;
      return wrapped;
    }

if (typeof pickupTruckModel === 'function') pickupTruckModel = vglbWrapBuilder(pickupTruckModel, () => 'pickup.glb');
if (typeof farm2CompactModel === 'function') farm2CompactModel = vglbWrapBuilder(farm2CompactModel, () => 'compact.glb');
if (typeof farmTractorModel === 'function') farmTractorModel = vglbWrapBuilder(farmTractorModel, args => (args[0] ? 'tractor4wd.glb' : 'tractor.glb'));
if (typeof excavatorModel === 'function') excavatorModel = vglbWrapBuilder(excavatorModel, () => 'excavator.glb');
if (typeof dumpTruckModel === 'function') dumpTruckModel = vglbWrapBuilder(dumpTruckModel, () => 'dumptruck.glb');
if (typeof farmCombineModel === 'function') farmCombineModel = vglbWrapBuilder(farmCombineModel, () => 'combine.glb');
if (typeof farmGrainTruckModel === 'function') farmGrainTruckModel = vglbWrapBuilder(farmGrainTruckModel, () => 'graintruck.glb');
if (typeof rwRollerModel === 'function') rwRollerModel = vglbWrapBuilder(rwRollerModel, args => (args[0] ? 'tandemroller.glb' : 'roller.glb'));
if (typeof rwPaverModel === 'function') rwPaverModel = vglbWrapBuilder(rwPaverModel, () => 'paver.glb');
if (typeof rwDozerModel === 'function') rwDozerModel = vglbWrapBuilder(rwDozerModel, () => 'dozer.glb');
if (typeof rwGraderModel === 'function') rwGraderModel = vglbWrapBuilder(rwGraderModel, () => 'grader.glb');
if (typeof mixerTruckModel === 'function') mixerTruckModel = vglbWrapBuilder(mixerTruckModel, () => 'mixer.glb');
if (typeof bicycleModel === 'function') bicycleModel = vglbWrapBuilder(bicycleModel, () => 'bike.glb');
if (typeof electricScooterModel === 'function') electricScooterModel = vglbWrapBuilder(electricScooterModel, () => 'scooter.glb');
if (typeof snowmobileModel === 'function') snowmobileModel = vglbWrapBuilder(snowmobileModel, () => 'snowmobile.glb');
if (typeof rowboatModel === 'function') rowboatModel = vglbWrapBuilder(rowboatModel, () => 'rowboat.glb');
if (typeof canoeBoatModel === 'function') canoeBoatModel = vglbWrapBuilder(canoeBoatModel, () => 'canoe.glb');
if (typeof kayakBoatModel === 'function') kayakBoatModel = vglbWrapBuilder(kayakBoatModel, () => 'kayak.glb');
if (typeof helicopterModel === 'function') helicopterModel = vglbWrapBuilder(helicopterModel, () => 'helicopter.glb');
if (typeof hotAirBalloonModel === 'function') hotAirBalloonModel = vglbWrapBuilder(hotAirBalloonModel, () => 'balloon.glb');
if (typeof BUILD_MODELS !== 'undefined' && typeof BUILD_MODELS.ultralight === 'function') {
  const ulBuild = BUILD_MODELS.ultralight;
  BUILD_MODELS.ultralight = function () { return vglbRequestStaged(ulBuild.apply(this, arguments), 'ultralight.glb'); };
  BUILD_MODELS.ultralight.vglbOriginal = ulBuild;
}
if (typeof quarryCrusherModel === 'function') quarryCrusherModel = vglbWrapBuilder(quarryCrusherModel, () => 'crusher.glb');
if (typeof quarryScreenModel === 'function') quarryScreenModel = vglbWrapBuilder(quarryScreenModel, () => 'screenplant.glb');
if (typeof forkliftModel === 'function') forkliftModel = vglbWrapBuilder(forkliftModel, () => 'forklift.glb');
