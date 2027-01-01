// Kelo-bot-1 — js/woodshop.js
// Loaded after glassstudio.js. Floor 3 of his Workshop, east side: a woodworking shop. A table saw with
// riving knife and blade guard, jointer, thickness planer, bandsaw, drill press, router table, mitre
// saw, lathe, spindle and belt sanders, a dust collector with ducts and blast gates, benches with
// vises, a clamp rack, hand tools, a lumber rack (rough lumber, plywood, hardwoods, with a moisture
// meter) and a finishing corner with a spray booth and a drying rack.
// Projects go the real way: check the moisture, mill the rough lumber (joint, plane, rip, crosscut),
// cut the joinery, glue up and clamp, sand, then finish. Bowls are turned on the lathe. Push sticks,
// ear defenders and safety glasses, dust collector on; lumber, glue, sandpaper and finish are used up.
// Once the Workshop exists this is where his woodworking happens; the outdoor bench (js/workbench.js,
// WORK_BENCH) stays for his quick welded and hand builds.

// --- Models ----------------------------------------------------------------------------------------
function tableSawModel() {
      const g = new THREE.Group();
      mmRBox(g, 0.55, 0.76, 0.55, 'yellow', 0, 0.04, 0, { r: 0.02 });
      mmBox(g, 0.6, 0.04, 0.6, 'dark', 0, 0, 0);
      mmRBox(g, 0.2, 0.3, 0.06, 'yellow', 0.3, 0.2, 0.0, { r: 0.02 });
      mmCyl(g, 0.06, 0.08, 'plasticDark', 0, 0.12, -0.3, { axis: 'z' });
      mmRBox(g, 1.0, 0.06, 0.75, 'castIron', 0, 0.8, 0, { r: 0.008 });
      [-0.25, 0.25].forEach(x => mmBox(g, 0.02, 0.003, 0.75, 'black', x, 0.86, 0));
      mmBox(g, 0.06, 0.003, 0.25, 'plasticDark', 0, 0.86, 0.02);
      mmRBox(g, 1.0, 0.04, 0.9, 'alu', 0, 0.82, -0.75, { r: 0.01 });
      [-0.45, 0.45].forEach(x => mmBox(g, 0.04, 0.8, 0.04, 'dark', x, 0, -0.75));
      mmBox(g, 0.06, 0.08, 0.75, 'dark', 0.32, 0.86, 0);
      mmBox(g, 0.12, 0.1, 0.08, 'dark', 0.32, 0.84, 0.4);
      mmBox(g, 1.2, 0.05, 0.05, 'chrome', 0, 0.78, 0.4);
      mmBox(g, 1.2, 0.03, 0.03, 'chrome', 0, 0.8, -0.38);
      [[0, 0.5, 0.28], [0.28, 0.5, 0]].forEach(([x, y, z], i) => {
        const hw = mmGroup(g, x, y, z);
        hw.rotation.y = i ? Math.PI / 2 : 0;
        mmCyl(hw, 0.08, 0.02, 'castIron', 0, 0, 0.04, { axis: 'z' });
        mmCyl(hw, 0.012, 0.06, 'plasticDark', 0.05, 0, 0.07, { axis: 'z' });
      });
      const bladePivot = mmGroup(g, 0, 0.82, 0);
      bladePivot.rotation.z = Math.PI / 2;
      const blade = mmCyl(bladePivot, 0.13, 0.008, 'chrome', 0, 0, 0);
      for (let i = 0; i < 8; i++) mmBox(blade, 0.01, 0.2, 0.12, 'steel', 0, 0, 0, { rx: i * Math.PI / 8 });
      mmBox(g, 0.006, 0.14, 0.08, 'red', 0, 0.86, -0.13);
      const guard = mmBox(g, 0.08, 0.1, 0.3, 'glass', 0, 0.9, -0.05);
      mmBox(g, 0.09, 0.012, 0.31, 'plasticDark', 0, 1.0, -0.05);
      mmRBox(g, 0.12, 0.08, 0.04, 'red', 0.3, 0.72, 0.34, { r: 0.012 });
      mmBox(g, 0.1, 0.04, 0.02, 'lampGreen', 0.3, 0.68, 0.36);
      mmCable(g, [[0.3, 0.2, -0.28], [0.25, 0.08, -0.35], [0.1, 0.01, -0.5]], 0.008);
      return mmFinish(g, 'tablesaw', { blade, guard, plate: { y: 0.84 }, w: 1.0, d: 1.6 });
    }

function jointerModel() {
      const g = new THREE.Group();
      mmRBox(g, 0.5, 0.66, 0.35, 'grey', 0, 0.04, 0, { r: 0.02 });
      mmBox(g, 0.55, 0.04, 0.4, 'dark', 0, 0, 0);
      mmRBox(g, 0.62, 0.05, 0.3, 'castIron', -0.36, 0.72, 0, { r: 0.008 });
      mmRBox(g, 0.62, 0.05, 0.3, 'castIron', 0.36, 0.72, 0, { r: 0.008 });
      mmRBox(g, 1.0, 0.18, 0.03, 'castIron', 0.1, 0.77, -0.14, { r: 0.008 });
      const headPivot = mmGroup(g, 0, 0.74, 0);
      headPivot.rotation.x = Math.PI / 2;
      const head = mmCyl(headPivot, 0.05, 0.28, 'chrome', 0, 0, 0);
      mmRBox(g, 0.12, 0.03, 0.2, 'red', 0.0, 0.78, 0.05, { r: 0.012 });
      [-0.3, 0.3].forEach(x => { mmCyl(g, 0.05, 0.02, 'castIron', x, 0.55, 0.18, { axis: 'z' }); mmCyl(g, 0.01, 0.05, 'plasticDark', x + 0.03, 0.55, 0.2, { axis: 'z' }); });
      mmRBox(g, 0.1, 0.06, 0.03, 'plasticDark', 0.18, 0.5, 0.18, { r: 0.008 });
      mmCyl(g, 0.05, 0.08, 'plasticDark', 0, 0.3, -0.2, { axis: 'z' });
      return mmFinish(g, 'jointer', { head, plate: { y: 0.77 }, w: 1.4, d: 0.4 });
    }

function planerModel() {
      const g = new THREE.Group();
      mmRBox(g, 0.6, 0.6, 0.5, 'dark', 0, 0, 0, { r: 0.02 });
      mmFeet(g, 0.6, 0.5, { casters: true, inset: 0.06 });
      mmRBox(g, 0.55, 0.35, 0.5, 'grey', 0, 0.75, 0, { r: 0.03 });
      [-1, 1].forEach(s => mmCyl(g, 0.03, 0.4, 'chrome', s * 0.25, 0.85, 0.2));
      mmRBox(g, 0.5, 0.03, 1.0, 'castIron', 0, 0.68, 0, { r: 0.008 });
      mmCyl(g, 0.08, 0.03, 'red', 0.32, 0.95, 0, { axis: 'x' });
      mmCyl(g, 0.012, 0.06, 'plasticDark', 0.34, 1.0, 0.05, { axis: 'x' });
      mmCyl(g, 0.06, 0.1, 'plasticDark', 0, 1.13, -0.15);
      mmRBox(g, 0.1, 0.06, 0.03, 'plasticDark', -0.2, 1.0, 0.255, { r: 0.008 });
      const rollerPivot = mmGroup(g, 0, 0.72, 0);
      rollerPivot.rotation.z = Math.PI / 2;
      const roller = mmCyl(rollerPivot, 0.04, 0.48, 'chrome', 0, 0, 0);
      return mmFinish(g, 'planer', { roller, plate: { y: 0.72 }, w: 0.6, d: 1.0 });
    }

function woodBandsawModel() {
      const g = new THREE.Group();
      mmRBox(g, 0.4, 0.5, 0.4, 'dark', 0, 0, 0, { r: 0.02 });
      mmRBox(g, 0.12, 1.4, 0.12, 'blue', -0.15, 0.5, 0, { r: 0.02 });
      mmRBox(g, 0.4, 0.12, 0.12, 'blue', 0, 1.8, 0, { r: 0.02 });
      const wheels = [1.7, 0.6].map(y => {
        const wg = mmGroup(g, 0.02, y, 0);
        mmCyl(wg, 0.2, 0.06, 'blue', 0, 0, 0, { axis: 'z' });
        mmCyl(wg, 0.18, 0.05, 'dark', 0, 0, -0.02, { axis: 'z' });
        mmCyl(wg, 0.03, 0.02, 'plasticDark', 0.06, 0.1, 0.04, { axis: 'z' });
        return wg;
      });
      mmRBox(g, 0.45, 0.03, 0.45, 'castIron', 0.05, 1.0, 0, { r: 0.006 });
      mmBox(g, 0.12, 0.08, 0.1, 'castIron', 0.05, 0.92, 0);
      mmBox(g, 0.02, 0.4, 0.02, 'chrome', 0.12, 1.2, 0.03);
      mmBox(g, 0.05, 0.04, 0.05, 'dark', 0.12, 1.18, 0.03);
      mmBox(g, 0.4, 0.02, 0.02, 'chrome', 0.05, 1.0, 0.24);
      mmCyl(g, 0.05, 0.08, 'plasticDark', -0.15, 0.4, -0.2, { axis: 'z' });
      mmRBox(g, 0.08, 0.06, 0.03, 'plasticDark', -0.15, 1.05, 0.08, { r: 0.008 });
      const blade = mmBox(g, 0.004, 1.1, 0.01, 'chrome', 0.12, 0.6, 0.02);
      return mmFinish(g, 'woodbandsaw', { blade, wheels, w: 0.5, d: 0.5 });
    }

function drillPressModel() {
      const g = new THREE.Group();
      mmRBox(g, 0.35, 0.05, 0.45, 'castIron', 0, 0, 0, { r: 0.012 });
      mmCyl(g, 0.04, 1.6, 'steel', 0, 0.8, -0.12);
      mmCyl(g, 0.06, 0.06, 'castIron', 0, 0.06, -0.12);
      mmRBox(g, 0.3, 0.03, 0.3, 'castIron', 0, 0.85, 0.05, { r: 0.008 });
      mmBox(g, 0.1, 0.1, 0.18, 'castIron', 0, 0.76, -0.06);
      mmCyl(g, 0.01, 0.12, 'chrome', 0.1, 0.78, -0.08, { axis: 'x' });
      const head = mmGroup(g, 0, 1.45, 0);
      mmRBox(head, 0.22, 0.25, 0.4, 'green', 0, 0, 0, { r: 0.04 });
      mmRBox(head, 0.24, 0.1, 0.44, 'green', 0, 0.25, -0.02, { r: 0.04 });
      mmCyl(head, 0.08, 0.2, 'green', 0, 0.12, -0.3);
      mmCyl(head, 0.04, 0.06, 'steel', 0, -0.06, 0.08);
      [0, 2.09, 4.19].forEach(a => mmRod(head, [0.12, 0.1, 0.05], [0.12 + Math.cos(a) * 0.01, 0.1 + Math.sin(a) * 0.14, 0.05 + Math.cos(a) * 0.12], 0.008, 'chrome'));
      mmBox(head, 0.06, 0.04, 0.02, 'red', -0.06, 0.15, 0.2);
      const chuck = mmCyl(head, 0.03, 0.12, 'chrome', 0, -0.18, 0.08);
      return mmFinish(g, 'drillpress', { head, chuck, plate: { y: 0.88 }, w: 0.4, d: 0.5 });
    }

function routerTableModel() {
      const g = new THREE.Group();
      [-0.4, 0.4].forEach(x => [-0.22, 0.22].forEach(z => mmBox(g, 0.05, 0.85, 0.05, 'anthracite', x, 0, z)));
      [-1, 1].forEach(s => mmBox(g, 0.8, 0.05, 0.03, 'anthracite', 0, 0.2, s * 0.22));
      mmBox(g, 0.75, 0.02, 0.45, 'mdf', 0, 0.2, 0);
      mmRBox(g, 1.0, 0.05, 0.6, 'mdf', 0, 0.85, 0, { r: 0.008 });
      mmRBox(g, 0.3, 0.008, 0.24, 'alu', 0, 0.9, 0.02, { r: 0.006 });
      mmBox(g, 0.9, 0.12, 0.06, 'alu', 0, 0.9, -0.15);
      mmBox(g, 0.12, 0.08, 0.08, 'plasticDark', 0, 0.94, -0.2);
      mmBox(g, 0.9, 0.004, 0.02, 'castIron', 0, 0.9, 0.18);
      mmCyl(g, 0.07, 0.2, 'plasticDark', 0, 0.7, 0.02);
      mmRBox(g, 0.12, 0.08, 0.04, 'red', 0.4, 0.75, 0.25, { r: 0.012 });
      const bit = mmCyl(g, 0.02, 0.04, 'chrome', 0, 0.9, 0.0);
      return mmFinish(g, 'routertable', { bit, plate: { y: 0.9 }, w: 1.0, d: 0.6 });
    }

function mitreSawModel() {
      const g = new THREE.Group();
      mmRBox(g, 1.8, 0.05, 0.35, 'anthracite', 0, 0.75, 0, { r: 0.01 });
      [-0.8, 0.8].forEach(x => { mmBox(g, 0.06, 0.75, 0.3, 'anthracite', x, 0, 0); mmCyl(g, 0.03, 0.3, 'chrome', x, 0.86, 0, { axis: 'z' }); mmBox(g, 0.04, 0.08, 0.04, 'dark', x, 0.8, 0); });
      mmRBox(g, 0.5, 0.06, 0.35, 'castIron', 0, 0.8, 0, { r: 0.01 });
      mmCyl(g, 0.16, 0.03, 'castIron', 0, 0.84, 0.05);
      mmBox(g, 0.5, 0.08, 0.02, 'alu', 0, 0.86, -0.08);
      [-1, 1].forEach(s => mmCyl(g, 0.012, 0.35, 'chrome', s * 0.06, 0.95, -0.2, { axis: 'z' }));
      const arm = mmGroup(g, 0, 0.9, -0.15);
      mmRBox(arm, 0.09, 0.09, 0.35, 'teal', 0, 0.2, 0.15, { r: 0.02 });
      mmRBox(arm, 0.1, 0.12, 0.12, 'dark', -0.06, 0.24, 0.12, { r: 0.02 });
      mmBox(arm, 0.04, 0.14, 0.04, 'plasticDark', 0, 0.3, 0.32);
      mmCyl(arm, 0.15, 0.02, 'teal', 0.05, 0.12, 0.25, { axis: 'x' });
      const blade = mmCyl(arm, 0.14, 0.01, 'chrome', 0.05, 0.12, 0.25, { axis: 'x' });
      arm.rotation.x = -0.4;
      return mmFinish(g, 'mitresaw', { arm, blade, plate: { y: 0.82 }, w: 1.8, d: 0.4 });
    }

// (the drawn lathe: only shown if the Blender model can't be loaded)
function woodLatheDrawnModel() {
      const g = new THREE.Group();
      [-0.6, 0.6].forEach(x => { mmRBox(g, 0.12, 0.75, 0.3, 'castIron', x, 0, 0, { r: 0.015 }); mmBox(g, 0.16, 0.02, 0.34, 'dark', x, 0, 0); });
      mmBox(g, 1.1, 0.04, 0.2, 'castIron', 0, 0.25, 0);
      mmRBox(g, 1.5, 0.1, 0.2, 'castIron', 0, 0.75, 0, { r: 0.012 });
      mmBox(g, 1.4, 0.004, 0.03, 'black', 0, 0.85, 0);
      const work = mmGroup(g, -0.1, 1.05, 0);
      mmCyl(work, 0.15, 0.22, 'wood', 0, 0, 0, { axis: 'x' });
      mmRBox(g, 0.3, 0.3, 0.25, 'grey', -0.6, 0.85, 0, { r: 0.03 });
      mmCyl(g, 0.1, 0.25, 'dark', -0.6, 1.1, -0.15, { axis: 'x' });
      mmCyl(g, 0.04, 0.02, 'plasticDark', -0.55, 1.0, 0.13, { axis: 'z' });
      mmCyl(g, 0.05, 0.1, 'castIron', -0.4, 1.05, 0, { axis: 'x' });
      mmCyl(g, 0.08, 0.04, 'steel', -0.33, 1.05, 0, { axis: 'x' });
      mmRBox(g, 0.18, 0.22, 0.2, 'grey', 0.55, 0.85, 0, { r: 0.02 });
      mmCyl(g, 0.025, 0.12, 'chrome', 0.42, 1.05, 0, { axis: 'x' });
      mmCyl(g, 0.07, 0.02, 'castIron', 0.66, 1.0, 0, { axis: 'x' });
      mmBox(g, 0.1, 0.06, 0.25, 'castIron', 0.1, 0.85, 0.05);
      mmBox(g, 0.03, 0.12, 0.03, 'steel', 0.1, 0.9, 0.18);
      mmBox(g, 0.05, 0.05, 0.4, 'steel', 0.1, 1.0, 0.18);
      const gouge = mmBox(g, 0.4, 0.03, 0.03, 'steel', 0.05, 1.05, 0.33, { ry: 0.6 });
      return mmFinish(g, 'woodlathe', { work, gouge, plate: { y: 1.05 }, w: 1.5, d: 0.4 });
    }

// --- The real lathe, gouge and bowl (Blender: tools/blender/workshop/, assets/models/workshop/, CC0) --------
// wood-lathe.glb is a 20-inch bowl lathe the size of a Powermatic 3520C (spindle 1.032 m above the floor,
// 1.765 m long), in metres; bowl-gouge.glb a 5/8 in bowl gouge (0.65 m). The bowl on the chuck has the turning
// stages as morph targets (trued, shaped, hollowed): workshopState().lathe.stage (0 rough blank .. 3 hollowed, 4 oiled)
// says how far it is, so the bowl comes out of the blank as he cuts and a reload shows the same bowl.
const WOOD_U = 1.6;   // units a metre
const WOOD_GLB = {};  // file -> { scene, failed, promise }
function woodGlb(file) {
      if (WOOD_GLB[file]) return WOOD_GLB[file];
      const rec = WOOD_GLB[file] = { scene: null, failed: false, promise: null };
      if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function' || typeof document === 'undefined') { rec.failed = true; rec.promise = Promise.resolve(null); return rec; }
      rec.promise = new Promise(resolve => {
        try {
          new THREE.GLTFLoader().load('assets/models/workshop/' + file, gltf => { rec.scene = keloModelColors(gltf.scene); resolve(rec.scene); },
            undefined, () => { rec.failed = true; resolve(null); });
        } catch (e) { rec.failed = true; resolve(null); }
      });
      return rec;
    }
// The Blender materials drawn with the Workshop's own finishes (js/machinemodels.js: weathered paint, cast
// iron, brushed steel, wood grain), so the lathe looks like the machines round it in every light
const WOOD_GLB_MATS = { cast_iron: 'castIron', lathe_paint: 'grey', steel: 'satinSteel', machined_iron: 'millIron', black_plastic: 'black', stop_red: 'red', brass: 'brass', hss: 'steel', flute_dark: 'dark', ash_handle: 'wood', bench_maple: 'bench', mdf_top: 'mdf', sanding_belt: 'paper', rack_navy: 'navy', booth_white: 'offWhite', booth_filter: 'powder', duct_steel: 'alu' };
const woodOwnMats = {};
function woodGlbMat(m) {
      const name = m && m.name;
      if (WOOD_GLB_MATS[name] && typeof mmMat === 'function') return mmMat(WOOD_GLB_MATS[name]);
      if (name === 'cherry') {
        // cherry: the wood finish in cherry's colour; a second one with the oil's sheen for the finished bowl
        if (!woodOwnMats.cherry) {
          const base = typeof mmMat === 'function' ? mmMat('wood') : null;
          woodOwnMats.cherry = base ? base.clone() : new THREE.MeshStandardMaterial({ roughness: 0.62 });
          woodOwnMats.cherry.color.setHex(0xa8603c);
          woodOwnMats.cherry.userData.keepMap = true;
          woodOwnMats.oiled = woodOwnMats.cherry.clone();
          woodOwnMats.oiled.color.setHex(0x8f4527);
          woodOwnMats.oiled.roughness = 0.28;
          woodOwnMats.oiled.userData.keepMap = true;
        }
        return woodOwnMats.cherry;
      }
      return m;
    }
// A copy of a loaded model with its own geometry (a model dropped with the floor disposes its geometry)
function woodGlbClone(src) {
      const c = src.clone(true);
      // (the loader's userData.name off: with it the joiner, js/machinemodels.js mmJoin, takes every piece for a working part and
      // leaves it on its own: 57 draws for the lumber rack, and as many again for its shadow)
      c.traverse(o => { delete o.userData.name; if (o.isMesh) { o.geometry = o.geometry.clone(); o.material = woodGlbMat(o.material); } });
      c.userData.wholeParts = true;
      return c;
    }
// Its size in units from the model's own bounds (the walk circles round the lathe come from this, js/workshopbuilding.js machineCircles)
function woodGlbSize(src) {
      src.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(src, true), s = b.getSize(new THREE.Vector3());   // (precise: the bowl's morph targets would pad it)
      return { w: +(s.x * WOOD_U).toFixed(3), h: +(s.y * WOOD_U).toFixed(3), d: +(s.z * WOOD_U).toFixed(3) };
    }

// The bowl's stage: 0 rough blank, 1 trued round, 2 outside shaped, 3 hollowed, 4 sanded and oiled
function woodLatheState() {
      const w = typeof workshopState === 'function' ? workshopState().lathe : null;   // (saved with the Workshop's state)
      return w && typeof w === 'object' && Number.isFinite(w.stage) ? w : null;
    }
function woodBowlShow(bowl, stage) {
      if (!bowl || !bowl.morphTargetInfluences) return;
      const inf = bowl.morphTargetInfluences, s = Math.max(0, Math.min(3, stage));
      inf[0] = s <= 1 ? s : Math.max(0, 2 - s);
      inf[1] = s <= 1 ? 0 : s <= 2 ? s - 1 : 3 - s;
      inf[2] = s <= 2 ? 0 : s - 2;
      const st = woodLatheState();
      bowl.visible = Boolean(st && st.mounted !== false);   // (old saves have no .mounted: their bowl is in the chuck)
      if (woodOwnMats.cherry) bowl.material = stage >= 3.5 ? woodOwnMats.oiled : woodOwnMats.cherry;
    }
// Where the bowl's surface is now, on the turner's side, at profile point i (fractional): lathe metres
const WOOD_BOWL_STEPS = 48;   // (the revolve's steps round; tools/blender/workshop/wood_lathe.py)
const _wbA = new THREE.Vector3(), _wbB = new THREE.Vector3();
function woodBowlPoint(bowl, i, out) {
      const g = bowl.geometry, pos = g.attributes.position, mt = g.morphAttributes.position || [], inf = bowl.morphTargetInfluences || [];
      const rows = pos.count / WOOD_BOWL_STEPS, at = Math.max(0, Math.min(rows - 1.001, i));
      const read = (row, v) => {
        const k = row * WOOD_BOWL_STEPS + WOOD_BOWL_STEPS / 4;   // (a quarter round: the side facing him)
        v.fromBufferAttribute(pos, k);
        for (let j = 0; j < mt.length; j++) if (inf[j]) { v.x += mt[j].getX(k) * inf[j]; v.y += mt[j].getY(k) * inf[j]; v.z += mt[j].getZ(k) * inf[j]; }
        return v;
      };
      const r0 = Math.floor(at);
      read(r0, _wbA); read(r0 + 1, _wbB);
      return out.lerpVectors(_wbA, _wbB, at - r0);
    }

// The finished bowl as a thing he carries: this bowl's own shape (its stage baked in), mouth up, at real size
function woodBowlToCarry(bowl, product, upright = true) {
      const src = bowl.geometry, geo = src.clone(), P = geo.attributes.position, mt = src.morphAttributes.position || [], inf = bowl.morphTargetInfluences || [];
      for (let i = 0; i < P.count; i++) {
        let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        for (let j = 0; j < mt.length; j++) if (inf[j]) { x += mt[j].getX(i) * inf[j]; y += mt[j].getY(i) * inf[j]; z += mt[j].getZ(i) * inf[j]; }
        P.setXYZ(i, x, y, z);
      }
      geo.morphAttributes = {};
      geo.applyMatrix4(bowl.matrix);   // (the bowl's own place on the spindle, in the lathe's metres)
      if (upright) geo.rotateZ(Math.PI / 2);   // its axis (along the bed) upright: the foot down, the mouth up (else as in the chuck)
      geo.computeBoundingBox();
      const b = geo.boundingBox;
      geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
      geo.computeVertexNormals();
      const g = new THREE.Group();
      g.name = product;
      g.add(new THREE.Mesh(geo, bowl.material));
      g.scale.setScalar(WOOD_U);   // (already life size: setCarriedObject leaves it)
      return g;
    }

function woodLatheModel() {
      const rec = woodGlb('wood-lathe.glb');
      if (!rec.scene) return woodLatheDrawnModel();
      const g = new THREE.Group();
      const m = woodGlbClone(rec.scene);
      m.scale.setScalar(WOOD_U);
      g.add(m);
      const spindle = m.getObjectByName('spindle'), bowl = m.getObjectByName('bowl'), rest = m.getObjectByName('mark_rest');
      // the point he is cutting (Eyes view looks at it: js/eyecam.js machineFocusFn reads userData.part)
      const cut = new THREE.Object3D();
      cut.name = 'cut_point';
      cut.position.set(-0.30, 1.032, 0.10);
      m.add(cut);
      const st = woodLatheState();
      if (bowl) woodBowlShow(bowl, st ? st.stage : 0);
      const made = mmFinish(g, 'woodlathe', { glb: m, work: spindle, spindle, bowl, rest, part: cut, cut, plate: { y: 1.032 * WOOD_U }, w: 1.765 * WOOD_U, d: 0.62 * WOOD_U });
      // (its gouge lies on the bed from the first moment, not only when he goes for it)
      const gouge = woodGlb('bowl-gouge.glb'); if (gouge.promise) gouge.promise.then(() => woodLatheGouge(made)).catch(() => {}); woodLatheGouge(made);
      return made;
    }

// The gouge in his hands: it lies on the bed when he isn't using it; he picks it up (his hands go to its
// grips, then it comes with them), lays it on the tool rest and cuts with the tip on the bowl's surface.
// Everything here is in the lathe's own metres (the model's child m).
const WOOD_GOUGE = { len: 0.65, gripL: 0.41, gripR: 0.20, restY: 1.032 - 0.045, restZ: 0.15 };   // (restY: the rest's top)
// On the bed's front way, right of the banjo, tip toward the tailstock: facing the lathe his right hand is on the
// headstock side, so it takes the handle's end and his left the ferrule (measured live: his shoulders at -x/+x)
const WOOD_GOUGE_PARK = { x: -0.20, y: 0.905 + 0.017, z: 0.07, dir: [1, 0, 0] };
// Where he stands (lathe metres) to take the gouge off the bed or lay it back, and to put the blank in the chuck
// and take the bowl out: a step in from where he turns (0.70 m out), so they are within his arms' reach
const WOOD_GOUGE_PICK = { x: 0.10, z: 0.40 }, WOOD_CHUCK_SPOT = { x: -0.30, z: 0.40 };
const _wgD = new THREE.Vector3(), _wgUp = new THREE.Vector3(0, 1, 0), _wgY = new THREE.Vector3(), _wgZ = new THREE.Vector3(), _wgM = new THREE.Matrix4(),
  _wgP = new THREE.Vector3(), _wgT = new THREE.Vector3(), _wgQ = new THREE.Quaternion(), _wgQ2 = new THREE.Quaternion(), _wgV = new THREE.Vector3();
function woodGougePose(gouge, butt, dir) {
      _wgD.copy(dir).normalize();
      _wgY.copy(_wgUp).addScaledVector(_wgD, -_wgUp.dot(_wgD)).normalize();
      _wgZ.crossVectors(_wgD, _wgY);
      _wgM.makeBasis(_wgD, _wgY, _wgZ);
      gouge.position.copy(butt);
      gouge.quaternion.setFromRotationMatrix(_wgM);
    }
// The tool on the rest with its tip at T (lathe metres): pivoting where it crosses the rest
function woodGougeCut(gouge, T, restX) {
      _wgP.set(Math.max(-0.44, Math.min(-0.16, restX)), WOOD_GOUGE.restY + 0.008, WOOD_GOUGE.restZ);   // (the bar lies on it)
      _wgV.subVectors(T, _wgP);
      woodGougePose(gouge, _wgT.copy(T).addScaledVector(_wgV.normalize(), -WOOD_GOUGE.len), _wgV);
    }
function woodGougeParked(gouge) {
      woodGougePose(gouge, _wgP.set(WOOD_GOUGE_PARK.x, WOOD_GOUGE_PARK.y, WOOD_GOUGE_PARK.z), _wgV.fromArray(WOOD_GOUGE_PARK.dir));
    }
function woodLatheGouge(model) {
      const u = model && model.userData;
      if (!u || !u.glb) return null;
      if (u.gouge && u.gouge.parent) return u.gouge;
      const rec = woodGlb('bowl-gouge.glb');
      if (!rec.scene) return null;
      const t = woodGlbClone(rec.scene);
      t.name = 'bowl_gouge';
      t.userData.heldTool = 'bowl gouge';
      t.userData.grips = { l: t.getObjectByName('grip_l'), r: t.getObjectByName('grip_r') };
      woodGougeParked(t);
      u.glb.add(t);
      u.gouge = t;
      return t;
    }
// The turning, as a turner does it (the woodturning job's stop at the lathe): the blank out of the supplies he set
// down and into the chuck, the gouge off the bed and onto the rest, the blank trued round, the outside shaped and the
// inside hollowed (the hands-on cycle, js/machines.js: its saved progress is the bowl's stage), the gouge back on
// the bed, sanded and oiled while it spins, then the bowl lifted off the chuck to go home with him. A bowl left
// half done (a reload) is carried on, not started again from a new blank.
const _wgC = new THREE.Vector3(), _wgS = new THREE.Vector3();
async function woodTurnBowl(ctx, product) {
      const model = ctx.model, u = model.userData;
      const turning = () => keloAction('drillBench');   // leaning on it, both hands holding the tool steady
      const sanding = () => keloAction('sand');
      const c = Object.assign({}, ctx, { work: () => { indoorTrip.pose = turning; } });
      let st = woodLatheState();
      if (!st || st.product !== product || st.stage >= 4) {
        useWorkshopSupply('bowlBlank', 1, 'Turning');
        st = workshopState().lathe = { stage: 0, product, mounted: false };
        savePersistentBrainState();
      }
      const show = () => { if (u.bowl) woodBowlShow(u.bowl, st.stage); };
      const spin = (t, w) => { if (u.work) u.work.rotation.x = t * w; };
      const chips = () => sawdust(model, new THREE.Vector3(-0.30 * (u.glb ? WOOD_U : 1), 1.032 * (u.glb ? WOOD_U : 1), 0.12), 0xb45309);
      const def = woodLatheDef;
      const to = (lx, lz) => ({ x: def.at.x + lx * WOOD_U, z: def.at.z + lz * WOOD_U });   // (the lathe stands square, ry 0)
      const stepTo = async spot => { const p = to(spot.x, spot.z); await ctx.walk(p.x, p.z); ctx.face(p.x, def.at.z); await woodTurnedRound(ctx); };
      const toStand = async () => { await ctx.walk(def.stand.x, def.stand.z); ctx.face(def.stand.x, def.at.z); await woodTurnedRound(ctx); };
      show();
      // the blank: out of the supplies he set down, into the chuck's jaws
      if (st.mounted === false && u.bowl && u.glb) {
        await woodMountBlank(ctx, u, st, stepTo);
        show();
      }
      st.mounted = true;
      const shield = typeof faceGearOn === 'function' && await faceGearOn(ctx, 'shield', 'woodlathe', 'Blanks can come apart. Nothing spins before this is on.');
      if (shield) await faceGearDown(true, ctx, 'Face shield down', 'Slow speed to start.');
      const gouge = woodLatheGouge(model);
      const grips = gouge ? woodGripReach(gouge) : null;
      let tt = 0, ttAt = 0, onRest = false;
      // (the cut's time run on to this moment: his IK places it before it reads the grips, js/woodshop.js woodGripReach)
      const place = g => { const rx = woodCutAt(u, st.stage, tt + (ttAt ? Math.min(0.1, (performance.now() - ttAt) / 1000) : 0), _wgC); woodGougeCut(g, _wgC, rx); };
      try {
        if (gouge) await woodGougeTake(ctx, u, gouge, grips, stepTo, toStand, place);
        else await toStand();
        onRest = Boolean(gouge);
        indoorTrip.pose = turning;
        const cutting = (from, to) => (k, t) => {
          tt = t; ttAt = performance.now();
          spin(t, 35);
          st.stage = Math.max(st.stage, from + (to - from) * Math.max(0, Math.min(1, k)));
          show();
          if (gouge) { place(gouge); if (grips) setKeloReach(grips, 600000, { held: true }); }
          chips();
        };
        if (st.stage < 1) await machineStep(c, 'Truing the blank round', 2400, cutting(0, 1));
        if (st.stage < 3) await machineStep(c, 'Turning the bowl with the gouge', 4000, cutting(1, 3), 'Bevel rubbing, long curls of cherry flying off.');
        // the gouge back on the bed (also when he leaves a hands-on cycle half done: he never walks off with it)
        if (gouge) { await woodGougeReturn(ctx, u, gouge, grips, stepTo); onRest = false; }
        // (an unattended cycle never comes here; a hands-on one returns once it is all done)
        if (wsCycleRun && wsCycleRun.leave) { if (shield) await faceGearOff(ctx); return true; }
        // sanding and oiling: both hands on the spinning bowl's outside
        await stepTo(WOOD_CHUCK_SPOT);
        useWorkshopSupply('sandpaper', 1, 'Turning');
        useWorkshopSupply('woodFinish', 1, 'Turning');
        const onBowl = () => {
          if (!u.bowl) return null;
          woodBowlPoint(u.bowl, 13, _wgS); u.bowl.localToWorld(_wgS);
          return { l: _wgL.copy(_wgS).add(_wgV.set(0, 0.05, 0)), r: _wgR.copy(_wgS).add(_wgV.set(0, -0.04, 0.02)) };
        };
        setKeloReach(onBowl, 600000);
        const s = Object.assign({}, ctx, { work: () => { indoorTrip.pose = sanding; } });
        await machineStep(s, 'Sanding and oiling it while it spins', 2400, (k, t) => { spin(t, 20); st.stage = Math.max(st.stage, 3 + Math.max(0, Math.min(1, k))); show(); });
        clearKeloReach(onBowl);
        // the spindle stopped: the shield back on its hook, then he lifts the bowl out of the jaws and takes it with him
        if (shield) { indoorTrip.pose = null; await faceGearOff(ctx); await stepTo(WOOD_CHUCK_SPOT); }
        ctx.say('Taking the bowl off the chuck');
        indoorTrip.pose = null;
        if (u.bowl && u.bowl.morphTargetInfluences && typeof setCarriedObject === 'function') {
          const done = woodBowlToCarry(u.bowl, product);
          done.userData.jobPiece = true;   // (it goes home in his hands, js/realplaces.js)
          setCarriedObject(done, 0, { from: u.bowl });
          await ctx.wait(1800);
        }
        workshopState().lathe = null;
        return true;
      } finally {
        // (cut short: the gouge stays where it was left, on the rest; the next job takes it from there. Nothing
        // moves it without his hands)
        keloHeldTool.obj = null;
        if (gouge) woodGougeFollow(gouge, null);
        if (grips) clearKeloReach(grips);
        if (gouge && onRest) u.gougeOn = 'rest';
        indoorTrip.pose = null;
      }
    }

// He steps round to face the way he was turned (js/animations.js eases his body round, a step at a time, over a
// second or two): his hands go out only once he faces it, or they reached across him from the side
async function woodTurnedRound(ctx, ms = 5000) {
      if (typeof keloAnim === 'undefined' || typeof indoorTrip === 'undefined') return true;
      // (facing it and done turning, three checks running: a step-round can still swing him off and back after
      // he first faces it)
      let still = 0;
      for (let i = 0; i * 80 < ms; i++) {
        const y = keloAnim.yaw, T = keloAnim.turn;
        if (y === null || !Number.isFinite(y)) return true;
        const on = Math.abs(Math.atan2(Math.sin(indoorTrip.rotY - y), Math.cos(indoorTrip.rotY - y))) < 0.08 && (!T || T.end) && Math.abs(keloAnim.yawVel || 0) < 0.2;
        still = on ? still + 1 : 0;
        if (still >= 3) return true;
        await ctx.wait(80);
      }
      return false;
    }
// Both his hands on their targets (within 4 cm), or ms gone by: then the thing moves with them
async function woodHandsOn(ctx, reach, ms = 3000) {
      for (let i = 0; i * 80 < ms; i++) {
        const p = reach();
        if (p && typeof keloLeftHand !== 'undefined' && keloLeftHand && keloRightHand) {
          if (keloPalmOff(keloLeftHand, p.l) < 0.04 * WOOD_U && keloPalmOff(keloRightHand, p.r) < 0.04 * WOOD_U) return true;
        }
        await ctx.wait(80);
      }
      return false;
    }
// Each frame until stopped (the frames go on in a hidden tab by timer)
function woodEachFrame(fn) {
      let on = true;
      const step = () => {
        if (!on) return;
        try { fn(); } catch (e) { console.warn(e); }
        if (typeof document === 'undefined' || document.hidden || typeof requestAnimationFrame !== 'function') setTimeout(step, 50); else requestAnimationFrame(step);
      };
      step();
      return () => { on = false; };
    }
// The gouge carried in both hands across the front of him: his right hand on the handle under his right shoulder,
// the tool pointing to his left and a little forward, both grips within his reach (his arm is 0.44 m: the right
// grip 0.34 m from his right shoulder, the left one about 0.39 m from his left)
const _wcF = new THREE.Vector3(), _wcR = new THREE.Vector3(), _wcB = new THREE.Vector3(), _wcD = new THREE.Vector3(), _wcM = new THREE.Matrix4();
function woodGougeCarry(gouge, u) {
      const f = keloGroup.rotation.y, U = WOOD_U;
      _wcF.set(Math.sin(f), 0, Math.cos(f)); _wcR.set(_wcF.z, 0, -_wcF.x);   // (his right, as his right arm hangs)
      keloRightArm.getWorldPosition(_wcB);
      // the right grip
      _wcB.addScaledVector(_wcF, 0.18 * U).addScaledVector(_wcR, -0.05 * U);
      _wcB.y -= 0.28 * U;
      // pointing to his left, a little forward and up
      _wcD.copy(_wcR).multiplyScalar(-0.95).addScaledVector(_wcF, 0.30);
      _wcD.y += 0.10;
      _wcD.normalize();
      _wcB.addScaledVector(_wcD, -WOOD_GOUGE.gripR * U);   // (back to the butt)
      u.glb.updateMatrixWorld(true);
      u.glb.worldToLocal(_wcB);
      _wcD.transformDirection(_wcM.copy(u.glb.matrixWorld).invert());
      woodGougePose(gouge, _wcB, _wcD);
    }
// Off the bed (or the rest, where an interrupted job left it), carried to where he turns and laid on the rest
async function woodGougeTake(ctx, u, gouge, grips, stepTo, toStand, place) {
      ctx.say('Picking up the bowl gouge');
      indoorTrip.pose = null;
      if (u.gougeOn !== 'rest') await stepTo(WOOD_GOUGE_PICK);
      else await toStand();
      setKeloReach(grips, 600000, { held: true });
      // (his hands on its grips before it moves: still short of them, he steps in toward it, up to twice)
      for (let i = 0; i < 3 && !(await woodHandsOn(ctx, grips)); i++) {
        const g = grips(); if (!g || i === 2) break;
        const mx = (g.l.x + g.r.x) / 2, mz = (g.l.z + g.r.z) / 2, dx = mx - keloGroup.position.x, dz = mz - keloGroup.position.z, d = Math.hypot(dx, dz);
        if (d < 0.25 * WOOD_U) break;
        const k = Math.min(0.15 * WOOD_U, d - 0.25 * WOOD_U) / d;
        // (the floor ends at the lathe: no further then, he takes it from where he stands)
        try { await ctx.walk(keloGroup.position.x + dx * k, keloGroup.position.z + dz * k); } catch (e) { if (!e || !e.solid) throw e; break; }
        ctx.face(mx, mz); await woodTurnedRound(ctx);
      }
      keloHeldTool.obj = gouge;
      if (u.gougeOn !== 'rest') {
        await woodGougeMove(ctx, gouge, 700, g => woodGougeCarry(g, u));
        woodGougeFollow(gouge, () => woodGougeCarry(gouge, u));
        const stop = woodEachFrame(() => woodGougePoseNow(gouge, true));
        try { await toStand(); } finally { stop(); }
      }
      u.gougeOn = 'hands';
      indoorTrip.pose = () => keloAction('drillBench');
      await woodGougeMove(ctx, gouge, 900, place);
    }
// From the rest back to its place on the bed: carried there, laid down, his hands off it
async function woodGougeReturn(ctx, u, gouge, grips, stepTo) {
      indoorTrip.pose = null;
      await woodGougeMove(ctx, gouge, 700, g => woodGougeCarry(g, u));
      woodGougeFollow(gouge, () => woodGougeCarry(gouge, u));
      const stop = woodEachFrame(() => woodGougePoseNow(gouge, true));
      try { await stepTo(WOOD_GOUGE_PICK); } finally { stop(); }
      await woodGougeMove(ctx, gouge, 800, woodGougeParked);
      u.gougeOn = 'bed';
      woodGougeFollow(gouge, null);
      await ctx.wait(250);
      keloHeldTool.obj = null;
      clearKeloReach(grips);
    }
// The blank: picked up out of the supplies he just set down (or off the floor in front of him), carried to the
// chuck and set in its jaws (the drawn blank on the spindle takes over at the moment it is in)
async function woodMountBlank(ctx, u, st, stepTo) {
      ctx.say('Putting the blank in the chuck');
      indoorTrip.pose = null;
      if (typeof setCarriedObject !== 'function' || typeof keloHandoffSettled !== 'function') { st.mounted = true; return; }
      await keloHandoffSettled();
      // (the one he brought, out of the tote he set down; else one off the lumber rack, where it stood on edge)
      const mine = await placeTakeBrought(ctx, /bowl blank/i), from = mine ? null : await woodBlankOffRack(ctx);
      const inf = u.bowl.morphTargetInfluences;
      const keep = inf ? inf.slice() : null;
      if (inf) inf.fill(0);
      const blank = mine ? null : woodBowlToCarry(u.bowl, 'A cherry bowl blank', false);
      if (inf && keep) keep.forEach((v, i) => { inf[i] = v; });
      if (blank) setCarriedObject(blank, 0, from ? { from } : null);
      await keloHandoffSettled();
      await stepTo(WOOD_CHUCK_SPOT);
      u.glb.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(u.bowl);   // (the blank's own shape: the morphs are not in it)
      const at = { x: (box.min.x + box.max.x) / 2, y: box.min.y, z: (box.min.z + box.max.z) / 2 };
      // (at the frame his hands open the drawn blank on the spindle takes its place; if the put-down can't run, it is
      // in the chuck once he has let go all the same)
      const swap = obj => { if (obj) keloHandoffDispose(obj); st.mounted = true; woodBowlShow(u.bowl, st.stage); };
      setCarriedObject(null, 0, { to: at, placed: swap });
      await keloHandoffSettled();
      if (!st.mounted) swap(null);
      await keloHandoffSettled();
      savePersistentBrainState();
    }

// Walk to the lumber rack in front of a blank still on it and face it: that blank (an Object3D), or null
// Where he stands to take a thing off the rack: in front of its middle, on the rack's own stand line (shop-local)
function woodRackSpot(rack, def, o) {
      rack.updateMatrixWorld(true);
      const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      const lx = rack.worldToLocal(c).x, a = def.at.ry || 0, dx = def.stand.x - def.at.x, dz = def.stand.z - def.at.z;
      const out = dx * Math.sin(a) + dz * Math.cos(a), at = d => ({ x: def.at.x + lx * Math.cos(a) + d * Math.sin(a), z: def.at.z - lx * Math.sin(a) + d * Math.cos(a) });
      return { stand: at(out), face: at(0) };
    }
async function woodToRack(ctx, rack, def, o) {
      const q = woodRackSpot(rack, def, o);
      await ctx.walk(q.stand.x, q.stand.z);
      ctx.face(q.face.x, q.face.z);
      await woodTurnedRound(ctx);
    }
async function woodBlankOffRack(ctx) {
      const rack = typeof workshopModel === 'function' ? workshopModel('lumberrack') : null, def = WORKSHOP_MACHINES.lumberrack;
      const b = rack && def && (rack.userData.blanks || []).find(o => o.visible && o.parent);
      if (!b) return null;
      await woodToRack(ctx, rack, def, b);
      return b;
    }

// --- Milling a board at real size (jointer, planer, table saw, mitre saw: tools/blender/workshop/wood_milling.py) ---
// Jeremiah: "his hands are empty ... you should be able to see his progress". He takes a rough board off the lumber
// rack, carries it to each machine, sets it on the table, squares it up and feeds it through with his hands on it
// (on the table saw his right hand on a push stick), and the board's stage (wood-board.glb's morph targets: jointed,
// planed, ripped, crosscut) follows the pass. workshopState().woodshop = { stage } is saved.
const WOOD_MILL = {
  jointer: { file: 'jointer.glb', spin: 'cutterhead', axis: 'z', to: 1 },
  // (its rollers draw the board through: held from a to b of the way in, taken again at the other end, he goes round the head, clear metres in front of it)
  planer: { file: 'planer.glb', spin: 'feed_roller', axis: 'z', to: 2, through: { a: 0.36, b: 0.64, clear: 0.70 } },
  tablesaw: { file: 'table-saw.glb', spin: 'blade', axis: 'x', to: 3, along: true, push: true },
  mitresaw: { file: 'mitre-saw.glb', spin: 'blade', axis: 'x', to: 4, chop: true },
  // (the joinery: the board keeps the stage the mitre saw left it at)
  routertable: { file: 'wood-routertable.glb', spin: 'bit', axis: 'y', to: 4 },
  woodbandsaw: { file: 'wood-bandsaw.glb', spin: 'wheel_top', axis: 'x', to: 4 },
  drillpress: { file: 'wood-drillpress.glb', spin: 'bit', axis: 'y', to: 4, chop: true, plunge: 0.055 },
  sanders: { file: 'wood-sanders.glb', spin: 'spindle', axis: 'y', to: 4, sand: true }
};
// The rest of the shop's models (tools/blender/workshop/wood_shop.py), with the parts the jobs move or take by name
const WOOD_FIT = {
  woodbench: { file: 'wood-bench.glb', parts: { workMark: 'mark_work' } },
  assemblytable: { file: 'wood-assemblytable.glb', parts: { workMark: 'mark_work' } },
  clamprack: { file: 'wood-clamprack.glb', parts: {} },
  lumberrack: { file: 'wood-lumberrack.glb', parts: { meter: 'meter' }, lists: { roughBoards: 'rough_board_', blanks: 'blank_', bundles: 'bundle_' } },
  spraybooth: { file: 'wood-spraybooth.glb', parts: { stand: 'stand', workMark: 'mark_work', gun: 'gun' } },
  dryingrack: { file: 'wood-dryingrack.glb', parts: { workMark: 'mark_work' } },
  wooddust: { file: 'wood-dust.glb', parts: {} }
};
function woodFitModel(key, drawn) {
      return () => {
        const F = WOOD_FIT[key], rec = woodGlb(F.file);
        if (!rec.scene) return drawn();
        const g = new THREE.Group(), m = woodGlbClone(rec.scene), u = { glb: m }, size = woodGlbSize(rec.scene);
        m.scale.setScalar(WOOD_U);
        g.add(m);
        Object.entries(F.parts).forEach(([k, n]) => { const o = m.getObjectByName(n); if (o) u[k] = o; });
        Object.entries(F.lists || {}).forEach(([k, pre]) => { u[k] = [0, 1, 2].map(i => m.getObjectByName(pre + i)).filter(Boolean); });
        return mmFinish(g, key, { ...u, w: size.w, d: size.d });
      };
    }
// A milling machine: the Blender model once loaded (else the drawn one, built by `drawn`)
function woodMillModel(key, drawn) {
      return () => {
        const rec = woodGlb(WOOD_MILL[key].file);
        if (!rec.scene) return drawn();
        const g = new THREE.Group(), m = woodGlbClone(rec.scene);
        m.scale.setScalar(WOOD_U);
        g.add(m);
        const n = k => m.getObjectByName(k), spin = n(WOOD_MILL[key].spin);
        const size = woodGlbSize(rec.scene);
        // (the table saw's push stick lies right of its fence, there from the start, until he takes it up)
        const push = WOOD_MILL[key].push ? woodPushStickMake() : null;
        if (push) { m.add(push); woodPushHome(push); }
        return mmFinish(g, key, { glb: m, work: spin, spin, arm: n('arm') || null, feedA: n('mark_feed_a'), feedB: n('mark_feed_b'), part: n('mark_feed_a'), push, w: size.w, d: size.d });
      };
    }
// The mitre saw's arm: as he takes the handle he lifts it off its rest, lets the board through under it, pulls it down through the board
// (the disc's lowest point 2 cm under the table's top, in its slot) and up again, then it is let down to where it rests
const WOOD_MITRE_ARM = [[0.16, 0], [0.26, -0.28], [0.36, -0.28], [0.6, 0.175], [0.66, 0.175], [0.82, -0.28], [0.95, 0]];
function woodMitreArm(k) {
      const A = WOOD_MITRE_ARM; let i = 0; while (i < A.length && k > A[i][0]) i++;
      if (!i || i === A.length) return A[i ? i - 1 : 0][1];
      const [k0, a] = A[i - 1], [k1, b] = A[i], e = smoothstep((k - k0) / (k1 - k0)); return a + (b - a) * e;
    }
// The machine's moving part turning (and the mitre saw's arm, or the drill press' quill coming down at k 0.35-0.85), for the Blender and the drawn model alike
function woodMillSpin(u, key, t, k = 0) {
      if (u.glb) {
        const ax = WOOD_MILL[key].axis;
        if (u.spin) u.spin.rotation[ax] = t * 40;
        const down = Math.sin(Math.PI * Math.max(0, Math.min(1, (k - 0.35) / 0.5)));
        if (u.arm && WOOD_MILL[key].plunge) { if (u.armY === undefined) u.armY = u.arm.position.y; u.arm.position.y = u.armY - WOOD_MILL[key].plunge * down; }
        else if (u.arm) u.arm.rotation.x = woodMitreArm(k);
        return;
      }
      if (key === 'jointer' && u.head) u.head.rotation.y = t * 40;
      if (key === 'planer' && u.roller) u.roller.rotation.y = t * 30;
      if (key === 'tablesaw' && u.blade) u.blade.rotation.y = t * 60;
      if (key === 'mitresaw') { if (u.arm) u.arm.rotation.x = -0.4 + Math.sin(k * Math.PI) * 0.5; if (u.blade) u.blade.rotation.x = t * 60; }
    }
function woodMillState() {
      const w = workshopState();
      // (an old save has none; a damaged one a stage that is not a number 0-4: the board starts rough)
      if (!w.woodshop || typeof w.woodshop !== 'object') w.woodshop = { stage: 0 };
      const s = w.woodshop.stage;
      if (typeof s !== 'number' || !Number.isFinite(s)) w.woodshop.stage = 0;
      else w.woodshop.stage = Math.max(0, Math.min(4, s));
      return w.woodshop;
    }
// The board, a copy of wood-board.glb: { board, mesh } or null before it loads
function woodBoardMake() {
      const rec = woodGlb('wood-board.glb');
      if (!rec.scene) return null;
      const src = woodGlbClone(rec.scene), mesh = src.getObjectByName('board');
      if (!mesh) return null;
      const board = new THREE.Group();
      board.name = 'A maple board';
      mesh.geometry = mesh.geometry.clone();   // (its own box, woodBoardStage)
      board.add(mesh); mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1);
      const d = woodBoardDims(0); mesh.position.set(-d.L / 2, 0, -d.W / 2);   // (its own origin: the middle of its underside)
      board.scale.setScalar(WOOD_U);
      return { board, mesh };
    }
// The push stick (wood-board.glb's push_stick, in a model's glb metres), or null before the file loads
function woodPushStickMake() {
      const rec = woodGlb('wood-board.glb');
      if (!rec.scene) return null;
      const src = woodGlbClone(rec.scene), ps = src.getObjectByName('push_stick');
      if (!ps) return null;
      const push = new THREE.Group(); push.name = 'push stick'; push.userData.heldTool = 'push stick';
      push.add(ps); ps.position.set(0, 0, 0); ps.rotation.set(0, 0, 0); ps.scale.set(1, 1, 1);
      push.userData.grip = ps.getObjectByName('grip_push');
      return push;
    }
// Where it lies on the saw: right of the fence, pointing away from him, its heel and handle toward him, by the hand that
// pushes with it. (On the left wing the one arm took it up and the other pushed: they crossed under his chin, BUG-492)
const WOOD_PUSH_HOME = { x: 0.25, z: 0.13 }, WOOD_PUSH_OVER = 0.12;   // (lifted that far over the fence, metres)
function woodPushHome(push, out) {
      const p = out || push.position;
      p.set(WOOD_PUSH_HOME.x, 34 * WOOD_IN, WOOD_PUSH_HOME.z);
      if (!out) push.rotation.set(0, Math.PI / 2, 0);
      return p;
    }
// Its origin moved to the middle of its underside at this stage (a crosscut board's middle is 6 in further left),
// without moving it
function woodBoardRecentre(B, stage) {
      const d = woodBoardDims(stage), o = B.mesh.position, n = new THREE.Vector3(-d.L / 2, 0, -d.W / 2);
      B.board.position.sub(n.clone().sub(o).multiply(B.board.scale).applyQuaternion(B.board.quaternion));
      o.copy(n);
    }
function woodBoardStage(B, stage) {
      const inf = B.mesh.morphTargetInfluences;
      if (!inf) return;
      for (let i = 0; i < inf.length; i++) inf[i] = Math.max(0, Math.min(1, stage - i)) - Math.max(0, Math.min(1, stage - i - 1));
      // (its box is the board's as it is now: three.js counts every stage of it into one, 1.52 m for a 0.91 m board, and his hands were placed by that)
      const d = woodBoardDims(stage), g = B.mesh.geometry;
      (g.boundingBox = g.boundingBox || new THREE.Box3()).min.set(0, 0, 0); g.boundingBox.max.set(d.L, d.T, d.W);
    }
const WOOD_IN = 0.0254;
function woodBoardDims(stage) {
      const at = [[36, 6, 1], [36, 5.92, 0.94], [36, 5.92, 0.75], [36, 3.5, 0.75], [24, 3.5, 0.75]][Math.max(0, Math.min(4, Math.round(stage)))];
      return { L: at[0] * WOOD_IN, W: at[1] * WOOD_IN, T: at[2] * WOOD_IN };
    }
// Off the rack: he walks to the rough boards, the top one leaves the rack as his hands take it
// The top board of the stack the forklift brought up, or a loose one behind it
function woodRackTop(rack) {
      const u = rack.userData, shown = l => (l || []).filter(o => o.visible && o.parent), b = shown(u.bundles).pop();
      if (b) { const tops = b.children.filter(c => c.isMesh && c.visible); if (tops.length) return tops[tops.length - 1]; }
      return shown(u.roughBoards).pop() || null;
    }
// Has the shop a stack of rough lumber up here (js/machines.js wsUpstairs)? The rack shows it, unless it is still on its
// pallet at the P/D
function woodStackUp() {
      if (typeof wsUpstairs !== 'function' || typeof supplyOwned !== 'function') return false;
      const n = supplyOwned('roughLumber');
      return Boolean(n && Number(wsUpstairs()[String(n).toLowerCase()]) > 0);
    }
function woodRackShow(rack = null) {
      const m = rack || (typeof wnModels !== 'undefined' && wnModels.lumberrack), u = m && m.userData;
      if (!u || !u.bundles) return;
      const on = woodStackUp() && !woodLumberPallet();
      u.bundles.forEach(b => { b.visible = on; b.traverse(o => { if (o !== b) o.visible = true; }); });
      (u.roughBoards || []).forEach(o => { o.visible = true; });
    }
// The pallet of rough lumber the forklift set down at the rack's P/D: { obj, layers } (its load, bottom to top), or null
function woodLumberPallet() {
      if (typeof scene === 'undefined' || !scene || typeof northBuildingPD !== 'function' || typeof wnBuilt === 'undefined' || !wnBuilt.north) return null;
      const pd = northBuildingPD().find(q => q.machine === 'lumberrack'), at = pd && northBuildingToWorld(pd.x, pd.z);
      if (!at) return null;
      const y = wnBuilt.north.position.y + NORTH_BUILDING.floors[2];
      for (const o of [typeof forkliftPartsPallet !== 'undefined' ? forkliftPartsPallet : null, ...scene.children]) {
        if (!o || o.parent !== scene || !o.children || o.children.length < 9 || Math.hypot(o.position.x - at.x, o.position.z - at.z) > 1.2 || Math.abs(o.position.y - y) > 1) continue;
        const layers = o.children.slice(8).filter(c => c.isMesh && c.visible);
        if (layers.length && (o === forkliftPartsPallet || (o.userData && o.userData.isPallet))) return { obj: o, layers };
      }
      return null;
    }
// Fresh lumber: off the pallet onto the rack in bundles of four boards (10 kg), by hand
async function woodUnloadLumber(ctx) {
      const rack = ctx.model, u = rack.userData, def = WORKSHOP_MACHINES.lumberrack, P = woodLumberPallet();
      if (!P || !u.bundles || u.bundles.length < 3 || typeof setCarriedObject !== 'function') return false;
      u.bundles.forEach(b => { b.visible = false; });
      ctx.say('Putting the new lumber on the rack', 'Four boards at a time, off the pallet and onto the rack.');
      const G = ctx.site.group.position, n = P.layers.length;
      // (beside the pallet, on its north side: a long arm's reach from its middle, js/forklift.js palletModel 1.2 x 1.0 m)
      const px = P.obj.position.x - G.x, pz = P.obj.position.z - G.z, side = { x: px + 0.35, z: pz - 1.0 * WOOD_U / 2 - 0.42 };
      for (let i = 0; i < 3; i++) {
        await ctx.walk(side.x, side.z);
        ctx.face(side.x, pz);
        await woodTurnedRound(ctx);
        const c = u.bundles[i].clone(true), g = new THREE.Group();
        c.visible = true; c.position.set(0, 0, 0);
        c.traverse(o => { if (o.isMesh) o.geometry = o.geometry.clone(); });
        g.add(c); g.scale.setScalar(WOOD_U); g.userData.realSize = true;
        // (the layers left on the pallet go down as he takes them: the last bundle takes what is left)
        const take = P.layers.slice(Math.ceil(n * (2 - i) / 3)).filter(o => o.visible);
        const top = take.length ? take[take.length - 1] : P.layers[0], b = new THREE.Box3().setFromObject(top);
        const from = { x: P.obj.position.x + 0.35, y: b.min.y, z: b.min.z + 0.12 };
        await woodBend(from, null, () => { setCarriedObject(g, 0, { from }); take.forEach(o => { o.visible = false; }); });
        await woodToRack(ctx, rack, def, u.bundles[i]);
        const to = u.bundles[i].getWorldPosition(new THREE.Vector3());
        setCarriedObject(null, 0, { to: { x: to.x, y: to.y, z: to.z }, placed: o => { if (typeof keloHandoffDispose === 'function') keloHandoffDispose(o); else if (o.parent) o.parent.remove(o); u.bundles[i].visible = true; } });
        await keloHandoffSettled();
        u.bundles[i].visible = true;
      }
      return true;
    }
async function woodBoardOffRack(ctx, B) {
      const rack = typeof workshopModel === 'function' ? workshopModel('lumberrack') : null, def = WORKSHOP_MACHINES.lumberrack;
      const top = rack && def ? woodRackTop(rack) : null;
      const down = () => { if (typeof skinAway !== 'undefined') skinAway.fold = performance.now() + 6000; };   // (horns, a crest down while he is by it)
      down(); if (top) await woodToRack(ctx, rack, def, top);
      woodBoardStage(B, woodMillState().stage);
      woodBoardRecentre(B, woodMillState().stage);
      // (it lies at his elbows with a shelf of lumber over it: he leans to it no more than his arms need. Bent as for a thing on a table his head was 7 to 20 cm in the boards, BUG-493)
      const T = typeof indoorTrip !== 'undefined' ? indoorTrip : null, at = top && new THREE.Box3().setFromObject(top).getCenter(new THREE.Vector3()), lean = at && T && !T.pose && typeof routerLean === 'function';
      if (lean) { routerLean(() => at); down(); await ctx.wait(350); }
      const pose = lean ? T.pose : null;
      try { setCarriedObject(B.board, 0, top ? { from: top } : null); await keloHandoffSettled(); } finally { if (pose && T.pose === pose) T.pose = null; }
    }
// The board's pose on a machine (in the machine model's frame, glb metres): its fence edge's middle at mark a..b (e 0-1)
function woodBoardOn(u, key, e, stage, out) {
      const a = u.feedA.position, b = u.feedB.position, d = woodBoardDims(stage), M = WOOD_MILL[key];
      out.p.lerpVectors(a, b, e);
      // (its middle: its width runs away from the fence, toward him on the jointer, the planer and the mitre saw, to
      // the left of the fence on the table saw, where its length runs along the pass, its +x end toward him)
      if (M.along) { out.yaw = -Math.PI / 2; out.p.x -= d.W / 2; }
      else { out.yaw = 0; out.p.z += d.W / 2; }
      return out;
    }
// His hands on the board (world points): two on its top near each end
// (each takes the board where it is nearest his own shoulder, 0.3 m apart or more: a small Kelo's hands are not
// held out to its ends; regrip() between pushes, while he stands still, so they never slide along it)
function woodBoardHands(B, stage) {
      const d = woodBoardDims(stage), l = new THREE.Vector3(-d.L * 0.22, d.T, 0), r = new THREE.Vector3(d.L * 0.28, d.T, 0);
      B.board.updateMatrixWorld(true);
      const S = new THREE.Vector3();
      const at = side => { B.board.updateMatrixWorld(true); return B.board.worldToLocal(woodShoulder(side, S)).x; };
      const fn = () => {
        if (!B.board.parent) return null;
        // (by the edge nearest him, not over its middle: he leans that much less)
        B.board.updateMatrixWorld(true);
        l.z = r.z = typeof keloGroup !== 'undefined' && keloGroup ? Math.max(-1, Math.min(1, B.board.worldToLocal(S.copy(keloGroup.position)).z / 0.2)) * d.W * 0.3 : 0;
        const L = B.board.localToWorld(l.clone());
        // (each hand on the end on its own side: his right is +x in his own frame)
        const R = B.board.localToWorld(r.clone());
        return keloGroup.worldToLocal(L.clone()).x > keloGroup.worldToLocal(R.clone()).x ? { l: R, r: L } : { l: L, r: R };
      };
      fn.regrip = () => {
        if (!B.board.parent) return;
        let a = at(-1), b = at(1);
        const lo = -d.L / 2 + 0.05, hi = d.L / 2 - 0.05;
        if (Math.abs(a - b) < 0.3) { const c = (a + b) / 2, sg = a <= b ? 1 : -1; a = c - sg * 0.15; b = c + sg * 0.15; }
        const sh = Math.max(0, lo - Math.min(a, b)) - Math.max(0, Math.max(a, b) - hi);
        l.x = a + sh; r.x = b + sh;
      };
      return fn;
    }
// At the mitre saw he stands left of the blade: one hand holds the board on the fence, near its front edge, by the cut on the part that stays there (cut, 0 to 1), the other is on
// the saw's handle from when it goes up until it is down again (hold, set by the pass: 0 on the board, 1 on the handle, eased between)
const WOOD_MITRE_GRIP = [0, 0.156, 0.40];   // (the handle, in the arm's own frame, metres)
function woodMitreHands(B, u, stage) {
      const both = woodBoardHands(B, stage), keep = woodBoardDims(4).L / 2 - 0.05, d = woodBoardDims(stage), l = new THREE.Vector3(), r = new THREE.Vector3(), h = new THREE.Vector3(), g = u.arm && u.glb;
      const fn = () => {
        const p = both(); if (!p || !g) return p;
        // (the hand on the saw's side takes the handle)
        const hx = u.glb.worldToLocal(h.copy(p.l)).x > u.glb.worldToLocal(h.copy(p.r)).x, on = hx ? p.l : p.r, by = hx ? p.r : p.l;
        B.board.worldToLocal(l.copy(by)); l.x += (Math.max(-keep, Math.min(keep, l.x)) - l.x) * fn.cut; l.y = d.T; B.board.localToWorld(l);
        u.arm.updateWorldMatrix(true, false); u.arm.localToWorld(h.fromArray(WOOD_MITRE_GRIP)); r.copy(on).lerp(h, fn.hold);
        return hx ? { l: r, r: l } : { l, r };
      };
      fn.hold = fn.cut = 0; fn.regrip = both.regrip;
      fn.at = k => { fn.hold = smoothstep(k / 0.16) * (1 - smoothstep((k - 0.95) / 0.05)); fn.cut = Math.max(fn.cut, smoothstep((k - 0.1) / 0.3)); };
      return fn;
    }
// Ripping on the table saw (he stands left of the board's line, beside its back end): his right hand on the back end
// (on the push stick's grip once he has taken it up), his left flat on the board's left half, holding it to the fence,
// no nearer the blade than the table's front edge; once the board has gone on past, flat on the table there
// (the push stick taken up once the board's back end is this far in front of the blade: its handle, 0.2 m back from
// the heel, then in front of his shoulders, not behind them, where no hand goes). With it he stands that much further
// back (WOOD_RIP_BACK, as far as his arms let him): its handle comes up toward him and was in his chin, 12 cm in the Lightning Bot's (BUG-492)
const WOOD_RIP_STICK = 0.22, WOOD_RIP_SIDE = -0.23, WOOD_RIP_NEAR = 0.52, WOOD_RIP_BACK = 0.24, WOOD_RIP_LEFT = 0.34, _wrA = new THREE.Vector3(), _wrB = new THREE.Vector3();
// His shoulder (side -1 left, 1 right: +x in his own frame), in the shop (without his body built: the small Kelo's,
// js/kelo-body.js KELO_SHOULDER), and his arm's reach (shoulder to palm, as js/kelo-ik.js stretches it)
function woodShoulder(side, out) {
      const arm = side < 0 ? (typeof keloLeftArm !== 'undefined' ? keloLeftArm : null) : (typeof keloRightArm !== 'undefined' ? keloRightArm : null);
      if (arm && arm.parent) return arm.getWorldPosition(out);
      return keloGroup.localToWorld(out.set(side * 0.33, 1.66, 0));
    }
function woodArmReach() {
      return typeof KELO_UPPER_ARM !== 'undefined' ? (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.965 : (0.36 + 0.32 + 0.055) * 0.965;
    }
// The same two holds, a hand whose place is out of his arm's reach off it until the board has come round to it
function woodHandsNear(fn) {
      const far = woodArmReach() * 0.92, a = new THREE.Vector3(), b = new THREE.Vector3();
      return () => {
        const p = fn();
        if (!p) return null;
        // (each point goes to the arm on its own side, js/kelo-ik.js keloReachSides: near enough to either shoulder)
        const near = q => q && Math.min(q.distanceTo(woodShoulder(-1, a)), q.distanceTo(woodShoulder(1, b))) <= far;
        const o = { ...p, l: near(p.l) ? p.l : null, r: near(p.r) ? p.r : null };
        return o.l || o.r ? o : null;
      };
    }
function woodRipHands(B, m, stage, rip) {
      const d = woodBoardDims(stage), r = new THREE.Vector3(), l = new THREE.Vector3(), e = new THREE.Vector3();
      return () => {
        if (B.board.parent !== m) return null;
        B.board.updateMatrix();
        e.set(d.L / 2, 0, 0).applyMatrix4(B.board.matrix);
        l.set(d.L / 2 - 0.20, d.T, d.W / 2 - 0.01).applyMatrix4(B.board.matrix);
        if (l.z < WOOD_RIP_LEFT) { l.z = WOOD_RIP_LEFT; if (e.z < WOOD_RIP_LEFT + 0.02) l.y = 34 * WOOD_IN; }
        m.localToWorld(l);
        if (rip.push && rip.push.parent && rip.push.userData.grip) rip.push.userData.grip.getWorldPosition(r);
        else B.board.localToWorld(r.set(d.L / 2 - 0.04, d.T, 0));
        // (whichever way round keeps both hands nearer their shoulders: both points are on the board's side of him;
        // the hand across on the board only where it reaches, leaning in as he can: else it stays at his side and
        // the push is one-handed, as on a narrow rip)
        const sl = woodShoulder(-1, _wrA), sr = woodShoulder(1, _wrB), far = woodArmReach() * 1.12;
        const o = Math.max(l.distanceTo(sl), r.distanceTo(sr)) <= Math.max(r.distanceTo(sl), l.distanceTo(sr)) ? { l, r } : { l: r, r: l };
        if (o.l === l && l.distanceTo(sl) > far) o.l = null;
        if (o.r === l && l.distanceTo(sr) > far) o.r = null;
        // (a fist round the push stick's grip, the other hand flat on the board)
        if (rip.push && rip.push.parent) { o[o.l === r ? 'gl' : 'gr'] = 0.8; if (o.l === l || o.r === l) o[o.l === l ? 'gl' : 'gr'] = 0.1; }
        return o;
      };
    }
// One machine: set the board down on its table, square it to the fence, feed it through (its stage rising as it
// passes the cutter), turn it back to him and pick it up
async function woodMillPass(ctx, key, title, ms, speech) {
      const u = ctx.model.userData, M = WOOD_MILL[key], st = woodMillState();
      const B = ctx.board;
      if (!B || !u.glb || !u.feedA || !u.feedB || carriedObject !== B.board) {
        await machineStep(ctx, title, ms, (k, t) => woodMillSpin(u, key, t, k), speech);
        st.stage = Math.max(st.stage, M.to);
        return;
      }
      const m = u.glb, pose = { p: new THREE.Vector3(), yaw: 0 }, from = st.stage;
      const def = WORKSHOP_MACHINES[key], ry = def && def.at ? def.at.ry || 0 : 0;
      const fa = u.feedA.position, fb = u.feedB.position;
      // (a point of the machine's own frame, glb metres, in the shop; and he walks there, square to the machine)
      const mf = (x, z) => ({ x: def.at.x + (x * Math.cos(ry) + z * Math.sin(ry)) * WOOD_U, z: def.at.z + (-x * Math.sin(ry) + z * Math.cos(ry)) * WOOD_U });
      const goTo = async (x, z, fx = 0, fz = -1, turned = true) => { const p = mf(x, z), q = mf(x + fx, z + fz); await ctx.walk(p.x, p.z); ctx.face(q.x, q.z); if (turned) await woodTurnedRound(ctx); };
      // fed along it (the table saw): he stands left of the board's line, level with its back end, and walks on
      // with it as it goes, until he is at the saw's front rail
      const trailZ = e => fa.z + (fb.z - fa.z) * e + woodBoardDims(from).L / 2;
      const bodyZ = e => Math.max(WOOD_RIP_NEAR, trailZ(e) - 0.10);
      if (M.along && def && def.at) await goTo(WOOD_RIP_SIDE, bodyZ(0));
      else if (def && def.stand) { ctx.face(def.stand.x - Math.sin(ry) * WOOD_U, def.stand.z - Math.cos(ry) * WOOD_U); await woodTurnedRound(ctx); }
      // set down on the table at the start of the pass
      woodBoardOn(u, key, 0, from, pose);
      const ctr = m.localToWorld(new THREE.Vector3().copy(pose.p));
      setCarriedObject(null, 0, { to: { x: ctr.x, y: ctr.y, z: ctr.z }, placed: o => { m.attach(o); } });
      await keloHandoffSettled();
      if (B.board.parent !== m) m.attach(B.board);
      // (a board is the same end for end: it goes on the way he holds it. It was swung half a turn as it was squared up, one end 12 cm through his trunk)
      if (B.board.quaternion.angleTo(new THREE.Quaternion().setFromAxisAngle(_wmY, pose.yaw)) > Math.PI * 0.75) B.board.quaternion.multiply(woodHalfTurn());
      const rip = { push: null };
      const grips = M.along ? woodRipHands(B, m, from, rip) : key === 'mitresaw' ? woodMitreHands(B, u, from) : woodBoardHands(B, from);
      // (at the sander the board goes to and fro past his reach at its ends, 23.5 cm short: his hands slide along it, BUG-166)
      const hands = M.sand ? Object.assign(() => { grips.regrip(); return grips(); }, { regrip: grips.regrip }) : grips;
      if (hands.regrip) hands.regrip();
      // (as it swings round to the fence one end can be out of his reach for a moment: 24-34 cm short at the mitre saw)
      const square = M.along ? hands : woodHandsNear(hands);
      setKeloReach(square, ms + 20000, { held: true });
      // squared up on the fence (his hands on it)
      const p0 = B.board.position.clone(), q0 = B.board.quaternion.clone(), q1 = new THREE.Quaternion();
      const place = (e, stage) => { woodBoardOn(u, key, e, stage, pose); q1.setFromAxisAngle(_wmY, pose.yaw); };
      await ctx.animate(700, k => { const e = k * k * (3 - 2 * k); place(0, from); B.board.position.lerpVectors(p0, pose.p, e); B.board.quaternion.slerpQuaternions(q0, q1, e); });
      if (hands.regrip) hands.regrip();
      if (square !== hands) { clearKeloReach(square); setKeloReach(hands, ms + 20000, { held: true }); }
      // the pass, in a few pushes: between them he steps along with the board (his hands stay on it), so it is never
      // fed further than his arms reach from where he stands
      // (16 cm a push at most: the planer's 1.43 m in six was 24 cm each, his right hand 23 cm behind at the end of one)
      const segs = M.through ? 3 : M.chop || M.sand ? 1 : Math.max(6, Math.ceil(fa.distanceTo(fb) / 0.165));
      // (square to the machine, facing its -z, not its middle: he stands off to one side of it)
      const cur = def && def.stand ? { x: def.stand.x, z: def.stand.z } : null, look = { x: -Math.sin(ry) * WOOD_U, z: -Math.cos(ry) * WOOD_U };
      const P = M.push && u.push ? u.push : null;
      for (let i = 0; i < segs; i++) {
        const T = M.through, k0 = T ? [0, T.a, T.b][i] : i / segs, k1 = T ? [T.a, T.b, 1][i] : (i + 1) / segs;
        const run = (kk, t) => {
          const k = k0 + (k1 - k0) * kk;
          woodMillSpin(u, key, t, k); if (hands.at) hands.at(k);
          const e = M.chop ? Math.min(1, k / 0.3) : M.sand ? 0.5 - 0.5 * Math.cos(t * 1.1) : k;
          place(e, from);
          B.board.position.copy(pose.p); B.board.quaternion.copy(q1);
          if (rip.push) woodPushOn(B, from, rip.push);
          // (the stage changes as the cutter has gone over the board: the mitre saw's at the arm's lowest)
          const done = M.chop ? (k >= 0.6 ? 1 : 0) : Math.max(0, Math.min(1, (k - 0.15) / 0.7));
          st.stage = Math.max(st.stage, from + (M.to - from) * done);
          woodBoardStage(B, st.stage);
          if (typeof sawdust === 'function' && k > 0.1 && k < 0.9) sawdust(ctx.model, new THREE.Vector3(0, (pose.p.y + 0.02) * WOOD_U, 0));
          if (T && i === 1) return;   // (the rollers have it: his hands are off it)
          if (T) hands.regrip();      // (it goes on under his hands)
          setKeloReach(hands, 60000, { held: true });
        };
        if (T && i === 1 && def && def.stand) {
          clearKeloReach(hands);
          const sx = def.stand.x - def.at.x, sz = def.stand.z - def.at.z, x = (sx * Math.cos(ry) - sz * Math.sin(ry)) / WOOD_U, z = (sx * Math.sin(ry) + sz * Math.cos(ry)) / WOOD_U;
          await Promise.all([ctx.animate(Math.max(ms * (k1 - k0), 3400), run), (async () => { await goTo(x * 0.85, T.clear, 0, -1, false); await goTo(-x * 0.85, T.clear, 0, -1, false); await goTo(-x, z); })()]);
          continue;
        }
        if (i === 0) await machineStep(ctx, title, ms * (k1 - k0), run, speech);
        else await ctx.animate(ms * (k1 - k0), run);
        if (i === segs - 1 || !cur || T) continue;
        if (M.along && def.at) {
          // (on along with the board, to the front rail; the last of the cut with the push stick from beside the fence, its heel
          // on the board's end: his hand never nearer the blade than the stick's handle)
          const stick = P && (rip.push || trailZ(k1) <= WOOD_RIP_STICK);
          await goTo(WOOD_RIP_SIDE, bodyZ(k1) + (stick ? Math.max(0, Math.min(WOOD_RIP_BACK, woodArmReach() / WOOD_U - 0.45)) : 0), 0, -1, false);
          if (stick && !rip.push) {
            rip.push = P;
            // (he leans in after the stick, as far as its handle goes, until it is back by the fence: upright he was 25 cm short)
            if (typeof routerLean === 'function' && P.userData.grip) { const at = new THREE.Vector3(); routerLean(() => P.userData.grip.getWorldPosition(at)); }
            await ctx.wait(450);
            if (typeof keloHeldTool !== 'undefined') keloHeldTool.obj = P;
            const s0 = P.position.clone(), r0 = P.quaternion.clone();
            await ctx.animate(600, k => { const e = k * k * (3 - 2 * k); woodPushOn(B, from, P); P.position.lerpVectors(s0, P.position, e); P.position.y += Math.sin(Math.PI * e) * WOOD_PUSH_OVER; P.quaternion.slerpQuaternions(r0, P.quaternion, e); });
          }
          continue;
        }
        // (a step the way the board went, in the shop's frame)
        const dx = (fb.x - fa.x) / segs * WOOD_U, dz = (fb.z - fa.z) / segs * WOOD_U;
        cur.x += dx * Math.cos(ry) + dz * Math.sin(ry); cur.z += -dx * Math.sin(ry) + dz * Math.cos(ry);
        await ctx.walk(cur.x, cur.z);
        ctx.face(cur.x + look.x, cur.z + look.z);
        if (hands.regrip) hands.regrip();
      }
      st.stage = Math.max(st.stage, M.to);
      woodBoardStage(B, st.stage);
      savePersistentBrainState();
      if (rip.push) {
        // (the push stick laid back by the fence, his hand on it)
        const s0 = rip.push.position.clone(), r0 = rip.push.quaternion.clone(), s1 = woodPushHome(rip.push, new THREE.Vector3()), r1 = new THREE.Quaternion().setFromAxisAngle(_wmY, Math.PI / 2);
        await ctx.animate(600, k => { const e = k * k * (3 - 2 * k); rip.push.position.lerpVectors(s0, s1, e); rip.push.position.y += Math.sin(Math.PI * e) * WOOD_PUSH_OVER; rip.push.quaternion.slerpQuaternions(r0, r1, e); });
        if (typeof keloHeldTool !== 'undefined' && keloHeldTool.obj === rip.push) keloHeldTool.obj = null;
        rip.push = null;
        if (typeof indoorTrip !== 'undefined') indoorTrip.pose = null;
      }
      woodBoardRecentre(B, st.stage);
      if (M.along && def.at) {
        // (cut through, the board is on past the blade: his hands off it, he walks round the saw's left wing to the
        // back of it and stands beside the board, facing it, its length across his body)
        clearKeloReach(hands);
        const bp = B.board.position, sx = bp.x - 0.40;
        await goTo(-0.85, WOOD_RIP_NEAR, 0, -1, false);
        await goTo(-0.85, bp.z, 1, 0, false);
        await goTo(sx, bp.z, 1, 0);
      }
      // turned square to him (across his body, as he carries it) about its middle, and picked up
      const qa = B.board.quaternion.clone();
      const qb = ctx.model.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(keloGroup.getWorldQuaternion(new THREE.Quaternion()));
      // (across his body either way round: the nearer of the two, not turned end for end)
      const qb2 = qb.clone().multiply(woodHalfTurn());
      if (qa.angleTo(qb2) < qa.angleTo(qb)) qb.copy(qb2);
      // (drawn toward him as it turns, to 0.3 m in front of him, his hands either side of its middle: held by its
      // ends as it turned, one end swung out of his reach)
      const pa = B.board.position.clone(), pb = m.worldToLocal(keloGroup.localToWorld(new THREE.Vector3(0, 0, 0.3 * WOOD_U)));
      pb.y = pa.y;
      // (his hands where the board is nearest each shoulder: as it turned, held out by its middle, one end swung away)
      const mid = woodBoardHands(B, st.stage);
      mid.regrip();
      // (a hand whose place is out of his arm's reach stays off it until the board has come round: 34 cm short behind the saw)
      const midNear = woodHandsNear(mid);
      setKeloReach(midNear, 20000, { held: true });
      await ctx.animate(1000, k => { const e = k * k * (3 - 2 * k); B.board.quaternion.slerpQuaternions(qa, qb, e); B.board.position.lerpVectors(pa, pb, e); });
      clearKeloReach(midNear);
      clearKeloReach(hands);
      B.board.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(B.board);
      scene.attach(B.board);
      setCarriedObject(B.board, 0, { from: { x: (bb.min.x + bb.max.x) / 2, y: bb.min.y, z: (bb.min.z + bb.max.z) / 2 } });
      await keloHandoffSettled();
    }
const _wmY = new THREE.Vector3(0, 1, 0);
// A milling stop of a woodshop job (shared: { B } across the job's stops). Without a board in his hands yet (a
// project's milling, js/projects.js) he takes one off the rack first and comes back to the machine.
async function woodMillStop(ctx, shared, key, title, ms, speech) {
      if (!shared.B) {
        shared.B = woodBoardMake();
        if (shared.B) {
          if (!shared.again) woodMillState().stage = 0;   // (after a reload his board lies on the rack as far milled as it was)
          await woodBoardOffRack(ctx, shared.B);
          const def = WORKSHOP_MACHINES[key];
          if (def && def.stand) { await ctx.walk(def.stand.x, def.stand.z); ctx.face(def.at.x, def.at.z); await woodTurnedRound(ctx); }
        }
      }
      ctx.board = shared.B;
      await woodMillPass(ctx, key, title, ms, speech);
      machineSkill(key, 2);
      return true;
    }
// Done milling: the board laid on the bench (the glue-up's parts)
function woodBoardLayDown(shared, ctx) {
      const B = shared.B;
      if (!B || typeof carriedObject === 'undefined' || carriedObject !== B.board) return;
      // (on its top, at the place meant for it: the highest thing of the whole bench is the plane that stands on it, and the board hung 12 cm in the air)
      const m = ctx.model, mark = m.userData.workMark, box = mark ? null : new THREE.Box3().setFromObject(m);
      setCarriedObject(null, 0, { to: mark ? mark.getWorldPosition(new THREE.Vector3()) : { x: (box.min.x + box.max.x) / 2, y: box.max.y, z: (box.min.z + box.max.z) / 2 } });
    }
// The push stick's heel on the board's end nearest him, its sole on the board, pointing along the pass
function woodPushOn(B, stage, P) {
      const d = woodBoardDims(stage);
      P.position.set(d.L / 2, d.T, 0).applyQuaternion(B.board.quaternion).add(B.board.position);
      P.quaternion.copy(B.board.quaternion).multiply(woodHalfTurn());
    }
// (a half turn about y, made when first needed)
let _wmFlipQ = null;
function woodHalfTurn() { return _wmFlipQ || (_wmFlipQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)); }

// What he is holding right now (for js/eyecam.js and the live check): the tool, while his hands are on it
const keloHeldTool = { obj: null };
const _wgL = new THREE.Vector3(), _wgR = new THREE.Vector3();
// (the tool is put where it is this frame first, woodGougePoseNow, so his hands go to this frame's grips: placed
// after his arm IK ran, by its own frame callback, the hands reached for last frame's and trailed a carried gouge
// by up to 55 cm live while he walked)
function woodGripReach(gouge) {
      const g = gouge.userData.grips;
      return () => { woodGougePoseNow(gouge); return gouge.parent && g.l && g.r ? { l: g.l.getWorldPosition(_wgL), r: g.r.getWorldPosition(_wgR) } : null; };
    }
// The tool's pose for this moment (fn, set while it moves; null once it lies still), run once a frame: by his IK
// as it reads the grips, or by the move's own frame callback if the IK did not ask for them
function woodGougeFollow(gouge, fn) { gouge.userData.poseFn = fn || null; gouge.userData.poseAt = -1; }
function woodGougePoseNow(gouge, late) {
      const d = gouge.userData, now = performance.now();
      if (!d.poseFn || (late && now - d.poseAt < 30)) return;
      d.poseAt = now;
      try { d.poseFn(); } catch (e) { console.warn(e); }
    }
// Ease the tool from where it is to where fn puts it, over ms (his hands are on it the whole time)
// (out: on the way that much further off him and up, for a long thing that turns over as it comes)
async function woodGougeMove(ctx, gouge, ms, place, out = 0) {
      const p0 = gouge.position.clone(), q0 = gouge.quaternion.clone(), ran = keloClock();
      woodGougeFollow(gouge, () => {
        const k = Math.min(1, ran() / ms), e = k * k * (3 - 2 * k);
        place(gouge);
        _wgT.copy(gouge.position); _wgQ2.copy(gouge.quaternion);
        gouge.position.lerpVectors(p0, _wgT, e);
        gouge.quaternion.slerpQuaternions(q0, _wgQ2, e);
        if (out) { const a = keloGroup.rotation.y, w = out * Math.sin(Math.PI * e); gouge.position.x += Math.sin(a) * w; gouge.position.z += Math.cos(a) * w; gouge.position.y += w * 0.6; }
      });
      await ctx.animate(ms, () => woodGougePoseNow(gouge, true));
      woodGougeFollow(gouge, () => place(gouge));
      woodGougePoseNow(gouge);
    }
// The cut: the tip rides the bowl's surface where this stage cuts it, sweeping along it (a pull cut out
// from the foot to the rim, or in from the rim to the centre when hollowing). The rest is moved along with it.
// Profile rows (wood_lathe.py): 0 axis, 1-4 the foot's face, 5-6 its side, 7-18 the outside, 19-31 the front/inside.
function woodCutAt(u, stage, t, T) {
      const hollow = stage >= 2;
      const sweep = 0.5 - 0.5 * Math.cos(t * 0.9);
      const row = hollow ? 19 + sweep * 11.5 : 7 + sweep * 11;
      woodBowlPoint(u.bowl, row, T);
      u.bowl.localToWorld(T); u.glb.worldToLocal(T);
      // (the bowl turns about the spindle's axis: only its distance from the axis and its place along it count)
      const r = Math.hypot(T.y - 1.032, T.z);
      T.set(T.x, 1.032, r);
      if (u.cut) u.cut.position.copy(T);
      // (where it crosses the rest: to his right of the tip, so the tool lies at an angle and its handle comes
      // back past his right hip, as a turner holds it; straight in, it would push into his middle)
      return hollow ? T.x - 0.12 : T.x - 0.10;
    }


function sandersModel() {
      const g = new THREE.Group();
      // Oscillating spindle sander (left) and the belt/disc sander (right) on their stands
      mmRBox(g, 0.5, 0.85, 0.45, 'grey', -0.35, 0, 0, { r: 0.02 });
      mmRBox(g, 0.5, 0.03, 0.45, 'castIron', -0.35, 0.85, 0, { r: 0.006 });
      const spindle = mmCyl(g, 0.04, 0.2, 'paper', -0.35, 0.95, 0);
      mmCyl(g, 0.06, 0.01, 'steel', -0.35, 0.88, 0);
      mmRBox(g, 0.55, 0.85, 0.45, 'grey', 0.35, 0, 0, { r: 0.02 });
      mmRBox(g, 0.5, 0.1, 0.22, 'dark', 0.35, 0.83, -0.05, { r: 0.02 });
      const belt = mmBox(g, 0.5, 0.06, 0.18, 'paper', 0.35, 0.88, 0);
      [0.12, 0.58].forEach(x => mmCyl(g, 0.035, 0.2, 'dark', x, 0.91, 0, { axis: 'z' }));
      mmCyl(g, 0.18, 0.03, 'paper', 0.62, 0.9, 0.0, { axis: 'x' });
      mmBox(g, 0.12, 0.02, 0.25, 'castIron', 0.68, 0.8, 0);
      [-0.35, 0.35].forEach(x => { mmCyl(g, 0.05, 0.08, 'plasticDark', x, 0.5, -0.24, { axis: 'z' }); mmRBox(g, 0.1, 0.06, 0.03, 'red', x + 0.15, 0.7, 0.23, { r: 0.008 }); });
      return mmFinish(g, 'sanders', { spindle, belt, w: 1.2, d: 0.45 });
    }

function woodBenchModel() {
      const g = workBenchModel(2.0, 0.8, 'wood');
      // Leg vise and end vise with their screws, bench dogs, and the hand tools on the wall
      [-0.85, 0.85].forEach(x => { mmRBox(g, 0.2, 0.12, 0.12, 'wood', x, 0.86, 0.4, { r: 0.015 }); mmCyl(g, 0.012, 0.3, 'chrome', x, 0.92, 0.5, { axis: 'x' }); mmCyl(g, 0.03, 0.03, 'wood', x + 0.15, 0.92, 0.5, { axis: 'x' }); });
      for (let i = 0; i < 6; i++) mmBox(g, 0.02, 0.02, 0.02, 'steel', -0.6 + i * 0.24, 0.985, 0.25);
      [0, 1, 2, 3].forEach(i => { mmBox(g, 0.02, 0.12, 0.02, 'wood', -0.6 + i * 0.08, 1.26, -0.37); mmBox(g, 0.012, 0.08, 0.004, 'steel', -0.6 + i * 0.08, 1.18, -0.37); });
      mmRBox(g, 0.22, 0.06, 0.06, 'blue', 0.1, 1.2, -0.37, { r: 0.012 });
      mmBox(g, 0.4, 0.15, 0.01, 'chrome', 0.55, 1.3, -0.37);
      mmBox(g, 0.12, 0.04, 0.02, 'wood', 0.32, 1.33, -0.37);
      mmRBox(g, 0.12, 0.08, 0.08, 'wood', 0.3, 0.99, 0.1, { r: 0.012 });
      mmBox(g, 0.02, 0.2, 0.02, 'wood', 0.3, 0.99, 0.18, { rx: 1.4 });
      return mmFinish(g, 'woodbench', { top: 0.98, plate: { y: 0.98 }, w: 2.0, d: 0.8 });
    }

function clampRackModel() {
      const g = new THREE.Group();
      mmRBox(g, 1.6, 0.06, 0.15, 'wood', 0, 1.6, 0, { r: 0.01 });
      mmBox(g, 1.6, 0.4, 0.02, 'wood', 0, 1.3, -0.07);
      for (let i = 0; i < 9; i++) {
        const x = -0.7 + i * 0.175;
        mmBox(g, 0.03, 1.1, 0.012, 'steel', x, 0.5, 0.06);
        mmRBox(g, 0.06, 0.12, 0.1, i % 2 ? 'yellow' : 'red', x, 1.45, 0.08, { r: 0.01 });
        mmRBox(g, 0.06, 0.12, 0.1, i % 2 ? 'yellow' : 'red', x, 0.5 + (i % 3) * 0.2, 0.08, { r: 0.01 });
        mmBox(g, 0.08, 0.04, 0.02, 'plasticDark', x, 0.48 + (i % 3) * 0.2, 0.14);
      }
      return mmFinish(g, 'clamprack', { w: 1.6, d: 0.2 });
    }

function lumberRackModel() {
      const g = new THREE.Group();
      [-1.0, 0, 1.0].forEach(x => {
        mmRBox(g, 0.1, 2.2, 0.1, 'navy', x, 0, -0.25, { r: 0.012 });
        mmBox(g, 0.2, 0.01, 0.2, 'dark', x, 0, -0.25);
        [0.4, 0.95, 1.5, 2.05].forEach(y => mmBox(g, 0.06, 0.06, 0.55, 'navy', x, y, 0.0));
      });
      // rough lumber, plywood sheets, hardwoods (maple, walnut, cherry), each as a few boards
      [['wood', 0.45], ['ply', 1.0], ['bench', 1.55], ['mdf', 2.1]].forEach(([m, y], r) => {
        for (let b = 0; b < 3; b++) mmBox(g, 2.3 - b * 0.1 - r * 0.05, 0.04, 0.14, m, (b - 1) * 0.04, y + (b % 2) * 0.04, -0.15 + b * 0.15);
      });
      const meter = mmRBox(g, 0.08, 0.14, 0.04, 'yellow', 1.15, 1.2, 0.2, { r: 0.012 });
      mmBox(g, 0.05, 0.03, 0.004, mmMat('screen'), 1.15, 1.29, 0.222);
      // cherry bowl blanks (8 x 3 in, as on the lathe), stood on edge on the plywood at waist height: the lathe job
      // takes one from here when no supplies are set down beside him (js/woodshop.js woodMountBlank)
      const R = 0.1016 * WOOD_U, T = 0.0762 * WOOD_U;
      const blanks = [0.45, 0.62, 0.79].map(x => mmCyl(g, R, T, 'bench', x, 1.08 + R, 0.1, { axis: 'x' }));
      // rough 4/4 x 6 x 36 in maple boards stacked on the rough lumber (wood-board.glb's rough stage): the woodshop
      // job takes the top one (js/woodshop.js woodBoardOffRack)
      const roughBoards = [0, 1, 2].map(i => mmBox(g, 36 * 0.0254 * WOOD_U, 0.0254 * WOOD_U, 6 * 0.0254 * WOOD_U, 'wood', -0.55, 0.53 + i * 0.0254 * WOOD_U, 0.05));
      return mmFinish(g, 'lumberrack', { meter, blanks, roughBoards, w: 2.4, d: 0.6 });
    }

function sprayBoothModel() {
      const g = new THREE.Group();
      mmBox(g, 2.0, 2.0, 0.05, 'offWhite', 0, 0, -0.55);
      [-1, 1].forEach(x => mmRBox(g, 0.05, 2.0, 1.1, 'offWhite', x, 0, 0, { r: 0.01 }));
      mmRBox(g, 2.0, 0.05, 1.1, 'offWhite', 0, 2.0, 0, { r: 0.01 });
      mmBox(g, 1.6, 1.4, 0.03, 'powder', 0, 0.3, -0.52);
      for (let i = 0; i < 4; i++) mmBox(g, 0.01, 1.4, 0.035, 'lightGrey', -0.6 + i * 0.4, 0.3, -0.52);
      [-0.5, 0.5].forEach(x => mmBox(g, 0.6, 0.02, 0.15, mmMat('lampAmber'), x, 1.97, 0.0));
      mmCyl(g, 0.2, 0.8, 'alu', 0, 2.4, -0.4);
      mmCyl(g, 0.24, 0.1, 'anthracite', 0, 2.1, -0.4);
      const stand = mmGroup(g, 0, 0, 0.0);
      mmCyl(stand, 0.18, 0.05, 'dark', 0, 0.7, 0);
      mmCyl(stand, 0.03, 0.7, 'dark', 0, 0.35, 0);
      mmCyl(g, 0.15, 0.02, 'dark', 0, 0.01, 0);
      mmBox(g, 0.12, 0.2, 0.06, 'plasticDark', 0.9, 1.3, 0.5);
      mmCable(g, [[0.9, 1.2, 0.5], [0.7, 0.8, 0.4], [0.5, 0.75, 0.35]], 0.008, 'rubber');
      return mmFinish(g, 'spraybooth', { stand, plate: { y: 0.75 }, w: 2.0, d: 1.2 });
    }

function dryingRackModel() {
      const g = new THREE.Group();
      [-0.35, 0.35].forEach(x => { mmBox(g, 0.04, 1.6, 0.04, 'dark', x, 0, 0); mmBox(g, 0.08, 0.02, 0.4, 'dark', x, 0, 0); });
      [0.3, 0.7, 1.1, 1.5].forEach(y => {
        mmBox(g, 0.7, 0.02, 0.4, 'steel', 0, y, 0);
        for (let i = 0; i < 3; i++) mmBox(g, 0.004, 0.04, 0.4, 'chrome', -0.2 + i * 0.2, y + 0.02, 0);
      });
      mmBox(g, 0.25, 0.02, 0.18, 'wood', -0.1, 0.74, 0);
      return mmFinish(g, 'dryingrack', { w: 0.8, d: 0.45 });
    }

function woodDustModel() {
      const g = dustCollectorModel();
      // ducts up to the ceiling and along to the machines, with blast gates
      mmRod(g, [0, 1.4, 0], [0, 3.4, 0], 0.08, 'alu');
      mmRod(g, [0, 3.4, 0], [-3.6, 3.4, 0], 0.07, 'alu');
      mmRod(g, [0, 3.4, 0], [0, 3.4, -3.0], 0.07, 'alu');
      [[-1.2, 0], [-2.4, 0], [0, -1.5]].forEach(([x, z]) => mmBox(g, 0.16, 0.12, 0.16, 'yellow', x, 3.34, z));
      return g;
    }

// --- Supplies -----------------------------------------------------------------------------------
// (kg: est., rough maple 700 kg/m3: a stack is a dozen 4/4 x 6 x 36 in boards, 2.5 kg each; a cherry blank 8 x 3 in at
// 580 kg/m3. Over 25 kg goes up by the forklift, js/machines.js wsHeavySupply)
Object.assign(WORKSHOP_SUPPLIES, {
  roughLumber: { ask: 'A stack of rough-sawn maple lumber', re: /rough-sawn|lumber|walnut boards|cherry boards/i, kind: 'stock', kg: 30, label: 'rough lumber (maple, walnut, cherry)', uses: ['build'] },
  woodGlue: { ask: 'A bottle of wood glue', re: /wood glue|glue/i, kind: 'consumable', label: 'wood glue', uses: ['build'] },
  sandpaper: { ask: 'A pack of sandpaper (80 to 220 grit)', re: /sandpaper|sanding discs/i, kind: 'consumable', per: 6, unit: 'projects', label: 'sandpaper', uses: ['build'] },
  woodFinish: { ask: 'A can of wipe-on polyurethane', re: /polyurethane|danish oil|lacquer/i, kind: 'consumable', per: 3, unit: 'projects', label: 'finish (poly, oil or lacquer)', uses: ['build'] },
  pushSticks: { ask: 'A set of push sticks and a push block', re: /push sticks?|push block/i, kind: 'safety', label: 'push sticks for the table saw', uses: ['cut'] },
  bowlBlank: { ask: 'A cherry bowl blank', re: /bowl blank/i, kind: 'stock', kg: 1.5, per: 1, unit: 'bowl', label: 'a bowl blank for the lathe', uses: ['build'] },
  gouges: { ask: 'A set of turning gouges', re: /turning gouges?|bowl gouge/i, kind: 'tooling', label: 'turning gouges', uses: ['cut'] },
  faceShield: { ask: 'A full face shield', re: /face shield/i, kind: 'safety', label: 'a face shield for turning', uses: ['wear'] }
});
if (typeof ITEM_KINDS !== 'undefined') {
  ITEM_KINDS.unshift(
    { kind: 'woodwork', label: 'a piece of furniture or woodwork he made', re: /handmade (maple|walnut|cherry|oak) |dovetailed .*box|turned .*bowl/i, uses: ['display', 'build'] },
    { kind: 'ws sandpaper', label: 'sandpaper', re: /sandpaper|sanding discs/i, uses: ['build'], per: 6, unit: 'projects' },
    { kind: 'ws woodFinish', label: 'a wood finish', re: /polyurethane|danish oil|lacquer/i, uses: ['build'], per: 3, unit: 'projects' },
    { kind: 'ws pushSticks', label: 'push sticks for the table saw', re: /push sticks?|push block/i, uses: ['cut'] },
    { kind: 'ws bowlBlank', label: 'a bowl blank for the lathe', re: /bowl blank/i, uses: ['build'], per: 1, unit: 'bowl' },
    { kind: 'ws gouges', label: 'turning gouges', re: /turning gouges?|bowl gouge/i, uses: ['cut'] },
    { kind: 'ws faceShield', label: 'a face shield', re: /face shield/i, uses: ['wear'] }
  );
}

// --- The shop ------------------------------------------------------------------------------------
// The woodshop has floor 3 of the north building to itself (Jeremiah's floor plan, 2026-12-21), with the AltMill: local
// units there (x east, z south, 1.6 a metre). Every machine at its real size (tools/blender/workshop/wood_shop.py,
// wood_milling.py), with the room its work needs: an 8 ft board goes in and out of each one that feeds stock.
//   lift -> lumber rack (east of the main aisle, its P/D beside it) -> jointer -> planer -> table saw, 2.4 m clear in
//   front of it and behind -> mitre saw on the west wall -> band saw, router table, drill press -> the bench, walked
//   round, the clamps on the wall behind him -> edge sander -> the finishing corner (spray booth, drying rack) south-west.
// at: x, z, ry; size (units: the model's own); st: where he stands, metres in the machine's own frame (mark_stand)
const WOOD_FLOOR = {
  lumberrack: { at: [10.52, -9.4, -Math.PI / 2], size: [3.904, 3.52, 1.2], st: [-0.70, 0.52] },
  jointer: { at: [-1.6, -3.2, 0], size: [1.864, 1.463, 0.736], st: [0.50, 0.32] },
  planer: { at: [-5.6, -0.2, 0], size: [1.888, 1.862, 0.92], st: [0.70, 0.34] },
  tablesaw: { at: [-2.8, 6.4, 0], size: [1.792, 1.622, 1.232], st: [-0.14, 0.56] },
  mitresaw: { at: [-12.0, 4.2, Math.PI / 2], size: [1.92, 2.055, 0.792], st: [-0.32, 0.36] },
  woodbandsaw: { at: [-11.9, 12.5, Math.PI / 2], size: [1.219, 3.16, 1.456], st: [-0.24, 0.50] },
  routertable: { at: [12.0, 8.4, -Math.PI / 2], size: [1.463, 1.624, 0.975], st: [0.30, 0.445] },
  drillpress: { at: [12.0, 14.0, -Math.PI / 2], size: [0.773, 2.642, 1.146], st: [0, 0.36] },
  woodlathe: { at: [10.2, -3.6, 0], size: [2.824, 1.822, 0.992], st: [-0.48, 0.70] },
  sanders: { at: [11.9, 2.6, -Math.PI / 2], size: [2.065, 1.788, 1.123], st: [0, 0.45] },
  woodbench: { at: [-2.8, 14.6, 0], size: [3.049, 1.441, 1.138], st: [0.10, 0.50] },   // (BUG-806: js/woodtools.js WOOD_TOOL_STAND)
  assemblytable: { at: [-7.2, 12.9, 0], size: [1.92, 0.56, 0.8], st: [0, 0.52] },   // (st: he bends his knees at a table this low: at 0.45 his thighs were 7 cm in its edge)
  clamprack: { at: [-2.8, 19.4, Math.PI], size: [2.56, 2.08, 0.352], st: [0, 0.45] },
  spraybooth: { at: [-10.6, 18.4, Math.PI], size: [3.84, 3.84, 2.4], st: [0, 0.90] },
  dryingrack: { at: [-6.6, 19.0, Math.PI], size: [1.44, 2.56, 0.88], st: [0, 0.45] },
  wooddust: { at: [10.7, -15.6, 0], size: [1.88, 3.536, 1.219], st: [0, 0.60] }
};
// A point of a machine's own frame (metres) on the floor (local units)
function woodAt(def, x, z) {
      const a = def.at.ry || 0, X = x * WOOD_U, Z = z * WOOD_U;
      return { x: def.at.x + X * Math.cos(a) + Z * Math.sin(a), z: def.at.z - X * Math.sin(a) + Z * Math.cos(a) };
    }
function w3(def) {
      const F = WOOD_FLOOR[def.key], out = { floor: 3, building: 'north', zone: 'B', kind: 'wood', learnAs: 'wood', ...def };
      if (F) {
        out.at = { x: F.at[0], z: F.at[1], ry: F.at[2] };
        out.size = { w: F.size[0], h: F.size[1], d: F.size[2] };
        out.stand = woodAt(out, ...F.st);
      }
      return registerWorkshopMachine(out);
    }

// (side and pdOff: a P/D beside the aisle, js/workshopbuilding.js northBuildingPD, set along the rack so that the pallet
// stands off the end he takes boards from)
w3({ key: 'lumberrack', name: 'Lumber rack (rough lumber, hardwoods)', short: 'lumber rack', side: 'east', pdOff: 1.3, model: woodFitModel('lumberrack', lumberRackModel), onBuilt: m => woodRackShow(m) });
w3({ key: 'jointer', name: 'Jointer', short: 'jointer', skill: 'Jointing', model: woodMillModel('jointer', jointerModel) });
w3({ key: 'planer', name: 'Thickness planer', short: 'planer', skill: 'Planing', model: woodMillModel('planer', planerModel) });
w3({ key: 'woodbandsaw', name: 'Bandsaw', short: 'bandsaw', skill: 'Bandsawing', model: woodMillModel('woodbandsaw', woodBandsawModel) });
w3({ key: 'drillpress', name: 'Drill press', short: 'drill press', skill: 'Drilling', model: woodMillModel('drillpress', drillPressModel) });
w3({ key: 'routertable', name: 'Router table', short: 'router table', skill: 'Router table joinery', model: woodMillModel('routertable', routerTableModel) });
w3({ key: 'mitresaw', name: 'Mitre saw', short: 'mitre saw', skill: 'Crosscutting', model: woodMillModel('mitresaw', mitreSawModel) });
w3({ key: 'tablesaw', name: 'Table saw (riving knife, blade guard)', short: 'table saw', skill: 'Table saw', model: woodMillModel('tablesaw', tableSawModel) });
w3({ key: 'wooddust', name: 'Dust collection (ducts and blast gates)', short: 'dust collection', model: woodFitModel('wooddust', woodDustModel) });
// The lathe at its real size (wood-lathe.glb's bounds; replaced by the loaded model's own bounds below). He stands
// square to it, a little to the right of the tool rest (0.48 m left of the lathe's middle), 0.70 m from the
// spindle's axis: his hands reach the gouge on the rest (Kelo's arm is 0.46 m) and its handle clears him.
// A milling machine's model came: its size and where he stands at it from the model (mark_stand), rebuilt unless he is at it
function woodMillLoaded(key, scene) {
      const def = WORKSHOP_MACHINES[key];
      if (!scene || !def) return;
      def.size = woodGlbSize(scene);
      const st = scene.getObjectByName('mark_stand');
      if (st) def.stand = woodAt(def, st.position.x, st.position.z);
      const busy = typeof workshopTrip !== 'undefined' && workshopTrip.stop && workshopTrip.stop.key === key;
      if (!busy && typeof northMachineReload === 'function') northMachineReload(key);
    }
const woodLatheDef = w3({ key: 'woodlathe', name: 'Wood lathe', short: 'lathe', skill: 'Wood turning', model: woodLatheModel });
// The models load with the page; the walk circles round the lathe follow the loaded model's bounds
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const r = woodGlb('wood-lathe.glb');
  woodGlb('bowl-gouge.glb');
  woodGlb('wood-board.glb');
  // the milling machines: their walk circles and where he stands come from the loaded models
  [WOOD_MILL, WOOD_FIT].forEach(T => Object.keys(T).forEach(key => woodGlb(T[key].file).promise.then(scene => woodMillLoaded(key, scene))));
  r.promise.then(scene => woodMillLoaded('woodlathe', scene));
}
w3({ key: 'sanders', name: 'Oscillating edge sander', short: 'edge sander', skill: 'Sanding', model: woodMillModel('sanders', sandersModel) });
w3({ key: 'woodbench', name: 'Woodworking bench with vises', short: 'woodworking bench', skill: 'Joinery and glue-ups', model: woodFitModel('woodbench', woodBenchModel), onBuilt: m => { if (typeof woodToolsOut === 'function') woodToolsOut(m, WOOD_TOOL_HOME); } });
w3({ key: 'assemblytable', name: 'Low assembly table', short: 'assembly table', model: woodFitModel('assemblytable', () => { const g = new THREE.Group(); mmBox(g, 1.2, 0.35, 0.5, 'mdf', 0, 0, 0); return mmFinish(g, 'assemblytable', { w: 1.2, d: 0.5 }); }), onBuilt: m => { if (typeof woodToolsOut === 'function') woodToolsOut(m, { clamp1: WOOD_CLAMP_HOME[0], clamp2: WOOD_CLAMP_HOME[1] }); } });
w3({ key: 'clamprack', name: 'Clamp rack', short: 'clamp rack', model: woodFitModel('clamprack', clampRackModel) });
w3({ key: 'spraybooth', name: 'Finishing spray booth', short: 'spray booth', skill: 'Finishing', model: woodFitModel('spraybooth', sprayBoothModel) });
w3({ key: 'dryingrack', name: 'Drying rack', short: 'drying rack', model: woodFitModel('dryingrack', dryingRackModel) });

// --- Job times (Jeremiah, 2026-12-21: realistic but short; the coordinator's JOB_TIMES keys in fix/job-times
// js/jobtimes.js, named at each value). Game minutes, turned into real time by the world clock (worldHoursMs, js/
// worldclock.js: one game minute is 30 real seconds). The time is filled with visible work steps, his hands on the
// piece (woodWorkFill): never one frozen wait with a bar.
const WOOD_FURNITURE_MIN = { small: 60, heavy: 150 };   // JOB_TIMES woodshop.furniture.small / woodshop.furniture.heavy: the whole job, the sanding (WS_CYCLES.woodshop) in it
const WOOD_FURNITURE_HEAVY = /\b(dining table|workbench|garden bench|bench|cabinet|bookcase|dresser|wardrobe|desk|bed|chest of drawers|armoire|sideboard)\b/i;
const WOOD_MILL_PARTS_MIN = 15;                         // JOB_TIMES woodshop.mill.parts: a build's parts through the five milling stops
const WOOD_FILL_STEP_MS = 40000;                        // one work step of the filling, real ms (1 min 20 s of game time)
let woodFillSpeed = 1;                                  // (tests run the filling faster)
function woodGameMs(min) { return typeof worldHoursMs === 'function' ? worldHoursMs(min / 60) : min * 30000; }
function woodFurnitureMin(name) { return WOOD_FURNITURE_HEAVY.test(String(name || '')) ? WOOD_FURNITURE_MIN.heavy : WOOD_FURNITURE_MIN.small; }
// The work steps that fill it, in turn: [title, what he says the first time, how his hands move]
const WOOD_FILL_STEPS = [
  ['Measuring and marking the next part', 'Tape on the end, mark at the line, square across.', 'measure'],
  ['Planing the edge straight', 'Weight on the knob to start, on the tote to finish.', 'plane'],
  ['Sawing to the line', 'Just on the waste side of the line.', 'saw'],
  ['Paring the joint with a chisel', 'Thin shavings, bevel down, to the line.', 'pare'],
  ['Sanding the edges', 'With the grain, edges eased.', 'sand'],
  ['Dry-fitting it', 'Snug, no gaps. No glue yet.', 'fit']
];
// ms of real time (at woodFillSpeed) in work steps at this stop, on target (the board on the bench, or the bench's
// top). The number of steps.
async function woodWorkFill(ctx, ms, target, steps = WOOD_FILL_STEPS) {
      if (!(ms > 0)) return 0;
      const t0 = Date.now(), spent = () => (Date.now() - t0) * woodFillSpeed;
      let n = 0;
      while (spent() < ms - 500 && n < 400) {
        const [title, speech, kind] = steps[n % steps.length];
        const step = typeof woodToolWork === 'function' && WOOD_TOOL_FOR[kind] ? woodToolWork : null, say = n < steps.length ? speech : null, time = Math.max(1500, Math.min(WOOD_FILL_STEP_MS, ms - spent()));
        // (with the tool for it, off the bench and back; without one, a drawn bench, his hands alone)
        if (!step) await woodStandBefore(ctx, target);
        if (!step || !(await step(ctx, title, say, kind, time, target))) await woodHandsWork(ctx, title, say, kind, Math.max(1500, Math.min(WOOD_FILL_STEP_MS, ms - spent())), target);
        n++;
      }
      return n;
    }
// Bare-handed work on a board on the bench: he stands before the board's middle, not where he last laid a tool back (his left hand was 32 cm short)
async function woodStandBefore(ctx, target) {
      const F = ctx.model && ctx.model.userData.glb;
      if (!F || !ctx.def || !target || target === ctx.model || !target.parent || typeof woodAt !== 'function') return;
      const c = F.worldToLocal(new THREE.Box3().setFromObject(target).getCenter(new THREE.Vector3())), at = woodAt(ctx.def, c.x, WOOD_FLOOR.woodbench.st[1]), to = woodAt(ctx.def, c.x, 0);
      if (!Number.isFinite(at.x)) return;
      await ctx.walk(at.x, at.z); ctx.face(to.x, to.z); await woodTurnedRound(ctx);
    }
// One step: his hands on the nearest part of the target's top, along its length (its longer side, to his right
// as he faces it), moving as the work does
async function woodHandsWork(ctx, title, speech, kind, ms, target, also = null) {
      ctx.say(title, speech);
      const box = new THREE.Box3(), c = new THREE.Vector3(), reach = { l: new THREE.Vector3(), r: new THREE.Vector3() };
      let k = 0, tt = 0;
      const fn = () => {
        if (!target) return null;
        box.setFromObject(target);
        if (box.isEmpty()) return null;
        const me = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : box.getCenter(c);
        const ry = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.rotation.y : 0;
        // (the point of its top nearest him, 0.1 in from the edge)
        // (along it far enough in from its ends for both hands)
        const wx = box.max.x - box.min.x, wz = box.max.z - box.min.z, ix = wx >= wz ? Math.min(0.28, wx * 0.45) : Math.min(0.1, wx * 0.5), iz = wx >= wz ? Math.min(0.1, wz * 0.5) : Math.min(0.28, wz * 0.45);
        const px = Math.max(box.min.x + ix, Math.min(box.max.x - ix, me.x)), pz = Math.max(box.min.z + iz, Math.min(box.max.z - iz, me.z)), y = Math.min(box.max.y + 0.02, me.y + 1.5);   // (a tall piece on the bench: its side, no higher than his shoulders)
        let ax = box.max.x - box.min.x >= box.max.z - box.min.z ? 1 : 0, az = 1 - ax;
        if (ax * -Math.cos(ry) + az * Math.sin(ry) < 0) { ax = -ax; az = -az; }   // (along his right)
        const fx = px - me.x, fz = pz - me.z, fl = Math.hypot(fx, fz) || 1;
        const at = (q, u, w = 0, dy = 0) => q.set(px + ax * u + fx / fl * w, y + dy, pz + az * u + fz / fl * w);
        const wave = f => Math.sin(tt * Math.PI * 2 * f);
        if (kind === 'measure') { at(reach.l, -0.25); at(reach.r, -0.25 + 0.5 * (0.5 - 0.5 * Math.cos(k * Math.PI * 6))); }
        else if (kind === 'saw') { at(reach.l, -0.22); at(reach.r, 0.12, 0.16 * wave(1.4), 0.04); }
        else if (kind === 'pare') { at(reach.l, -0.04, 0.06 * Math.abs(wave(0.8)), 0.06); at(reach.r, 0.04, 0.06 * Math.abs(wave(0.8)), 0.1); }
        else if (kind === 'sand') { const u = 0.28 * wave(0.5); at(reach.l, u - 0.08); at(reach.r, u + 0.08); }
        else { at(reach.l, -0.2, 0, -0.01 * Math.abs(wave(2))); at(reach.r, 0.2, 0, -0.01 * Math.abs(wave(2))); }
        return reach;
      };
      if (typeof setKeloReach === 'function') setKeloReach(fn, ms + 2000);
      try { await ctx.animate(ms / woodFillSpeed, (kk, t) => { k = kk; tt = Number.isFinite(t) ? t * woodFillSpeed : kk * ms / 1000; if (also) also(kk); }); }
      finally { if (typeof clearKeloReach === 'function') clearKeloReach(fn); }
    }
// The piece itself, from the glue-up on: the furniture's own model at its real size, on the bench
function woodPieceMake(ctx, name) {
      if (typeof buildItemModel3D !== 'function' || !ctx.model.userData.workMark) return null;
      const o = buildItemModel3D(name, { label: false });
      if (!o) return null;
      if (typeof ITEM_LIFE_SCALE !== 'undefined' && o.userData.realSize) o.scale.setScalar(ITEM_LIFE_SCALE);
      else if (typeof lifeSize === 'function') lifeSize(o);
      const at = ctx.model.userData.workMark.getWorldPosition(new THREE.Vector3());
      scene.add(o);
      o.rotation.y = Math.round(keloGroup.rotation.y / (Math.PI / 2)) * (Math.PI / 2);   // (square on the table, whichever way he is still turning)
      o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o);
      o.position.set(at.x, at.y - b.min.y, at.z);
      o.updateMatrixWorld(true);
      return o;
    }
// The glue-up: part after part from the cut boards to its place, his hands on it. The boards on the bench get used up
async function woodGlueUp(ctx, shared, name, ms) {
      const piece = woodPieceMake(ctx, name), board = shared.B && shared.B.board && shared.B.board.parent ? shared.B.board : null;
      if (!piece) return null;
      const parts = [], from = new THREE.Vector3(), c = new THREE.Vector3();
      piece.traverse(o => { if (o.isMesh) parts.push(o); });
      (board || ctx.model.userData.workMark).getWorldPosition(from);
      const S = parts.map(o => { new THREE.Box3().setFromObject(o).getCenter(c); const p1 = o.position.clone(), s1 = o.scale.clone(), y = c.y; const p0 = o.parent.worldToLocal(from.clone()).sub(o.parent.worldToLocal(c.clone())).add(p1); o.visible = false; return { o, p0, p1, s1, y }; }).sort((a, b) => a.y - b.y);
      const len = board ? board.scale.x : 1, n = S.length;
      await woodHandsWork(ctx, 'Glue-up: glue on, clamps on, square checked', 'Even squeeze-out all along the joint. Clamps on, check it square.', 'fit', ms, piece, k => {
        S.forEach((q, i) => {
          const e0 = Math.max(0, Math.min(1, k * (n + 0.5) - i)), e = e0 * e0 * (3 - 2 * e0);
          q.o.visible = e > 0;
          q.o.position.lerpVectors(q.p0, q.p1, e);
          q.o.scale.copy(q.s1).multiplyScalar(0.25 + 0.75 * e);
        });
        if (board) { const left = Math.max(0.02, 1 - k * 1.1); board.scale.x = len * left; board.visible = k < 0.9; }
      });
      S.forEach(q => { q.o.visible = true; q.o.position.copy(q.p1); q.o.scale.copy(q.s1); });
      if (board) { board.parent.remove(board); board.traverse(o => { if (o.geometry) o.geometry.dispose(); }); shared.B = null; }
      return piece;
    }
// He bends to what is low before his hands go to it or let it go (js/garage.js garageBendTo), and stands up after
async function woodBend(at, size, fn) {
      const up = typeof garageBendTo === 'function' ? await garageBendTo(at, size) : null;
      // (a wide thing, a table's base: his hands go to its two sides, further off than its middle, so he folds further over it, BUG-166)
      const pose = up && typeof indoorTrip !== 'undefined' ? indoorTrip.pose : null, o = at && at.isObject3D ? at : size;
      if (pose && o && o.isObject3D) {
        const b = new THREE.Box3().setFromObject(o), w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2, k = indoorTrip.pos, c = at.isObject3D ? b.getCenter(new THREE.Vector3()) : at;
        const far = Math.hypot(Math.hypot(c.x - k.x, c.z - k.z), Math.min(w, 0.6)), more = Math.max(0, Math.min(0.32, (far - 0.8) * 1.2));
        if (more > 0.02) { indoorTrip.pose = t => { pose(t); keloBody.rotation.x += more; if (up.most) keloBody.rotation.x = Math.min(keloBody.rotation.x, up.most()); }; await tripPause(300); }
      }
      try { await fn(); await keloHandoffSettled(); } finally { if (up) await up(); }
    }
// Up into his hands from where it stands, and down onto a machine's work mark (its parent there: on(o))
async function woodPieceUp(piece, ctx = null) {
      if (!piece || typeof setCarriedObject !== 'function') return;
      // (a step up to it first: the glued-up table was taken from 1.39 u away, 28.6 cm past his hands, BUG-166)
      if (ctx && typeof garageStepTo === 'function') await garageStepTo(ctx, piece);
      const b = new THREE.Box3().setFromObject(piece);
      scene.attach(piece);
      piece.userData.jobPiece = true;
      await woodBend(piece, null, () => setCarriedObject(piece, 0, { from: { x: (b.min.x + b.max.x) / 2, y: b.min.y, z: (b.min.z + b.max.z) / 2 } }));
    }
async function woodPieceDown(ctx, piece, on = null) {
      const at = ctx.model.userData.workMark && ctx.model.userData.workMark.getWorldPosition(new THREE.Vector3());
      if (!piece || !at || typeof carriedObject === 'undefined' || carriedObject !== piece) return false;
      // (the drying rack: what is low goes on its middle shelf, at his chest, what is taller on the lowest one, near its edge: bent in under the middle shelf his head was 11 cm in it)
      if (ctx.def && ctx.def.key === 'dryingrack' && ctx.model.userData.glb) { const b = new THREE.Box3().setFromObject(piece), h = (b.max.y - b.min.y) / WOOD_U; ctx.model.userData.glb.localToWorld(h < 0.4 ? at.set(0, 1.133, 0.07) : at.set(0, 0.389, 0.12)); }
      await woodBend({ x: at.x, y: at.y, z: at.z }, piece, () => setCarriedObject(null, 0, { to: { x: at.x, y: at.y, z: at.z }, placed: o => { if (on) on.attach(o); } }));
      return true;
    }
// Three coats in the booth: the gun off its hook in his right hand, to and fro over the piece as its table turns, then
// the gun back on the hook
async function woodSpray(ctx, title, ms, speech) {
      const u = ctx.model.userData, gun = u.gun, def = WORKSHOP_MACHINES.spraybooth;
      if (!gun || !u.glb || !u.stand) { await machineStep(ctx, title, ms, (k, t) => { if (u.stand) u.stand.rotation.y = t; }, speech); return; }
      const home = gun.position.clone(), l = new THREE.Vector3(), r = new THREE.Vector3(), stand = def.stand;
      const hook = woodAt(def, home.x, home.z + 0.36), aim = woodAt(def, home.x, home.z - 1);
      let holding = false;
      const grip = () => { gun.getWorldPosition(r); return { l: null, r }; };
      const inHand = () => { keloGroup.updateMatrixWorld(true); u.glb.worldToLocal(gun.position.copy(keloGroup.localToWorld(l.set(0.36, 1.18, 0.42)))); };   // (at his right side as he walks)
      const walkWith = async (x, z, fx, fz) => {
        const stop = woodEachFrame(inHand);
        try { await ctx.walk(x, z); ctx.face(fx, fz); await woodTurnedRound(ctx); } finally { stop(); }
      };
      const ease = async (to, t) => { const a = gun.position.clone(); await ctx.animate(t, k => { const e = k * k * (3 - 2 * k); gun.position.copy(to()).sub(a).multiplyScalar(e).add(a); }); };
      const side = () => u.glb.worldToLocal(keloGroup.localToWorld(new THREE.Vector3(0.36, 1.18, 0.42)));
      indoorTrip.pose = null;
      await ctx.walk(hook.x, hook.z); ctx.face(aim.x, aim.z); await woodTurnedRound(ctx);
      setKeloReach(grip, 600000, { held: true });
      try {
        await woodHandsOn(ctx, () => { const g = grip(); return { l: null, r: g.r }; });
        holding = true;
        await ease(side, 600);
        await walkWith(stand.x, stand.z, def.at.x, def.at.z);
        const pose = t => { gun.position.set(0.13 + 0.13 * Math.sin(t * 1.7), 0.92 + 0.12 * Math.sin(t * 0.45), 0.74); return gun.position; };
        const p0 = pose(0).clone(); gun.position.copy(side());
        await ease(() => p0, 500);
        await machineStep(Object.assign({}, ctx, { work: () => { indoorTrip.pose = null; } }), title, ms, (k, t) => { pose(t); u.stand.rotation.y = t * 0.9; if (typeof wsSpray === 'function' && k < 0.96) wsSpray(ctx.model, new THREE.Vector3(gun.position.x, gun.position.y + 0.03, 0.60).multiplyScalar(WOOD_U), { color: 0xf3ead8, rate: 2, speed: 0.4, up: 0, size: 0.01, gravity: 0.4, floor: 0.02, life: 0.5, max: 30 }); }, speech);
        await ease(side, 500);
        await walkWith(hook.x, hook.z, aim.x, aim.z);
        await ease(() => home, 600);
        holding = false;
        await ctx.wait(250);
      } finally {
        clearKeloReach(grip);
        if (holding) gun.position.copy(home);
        gun.position.copy(home);
        indoorTrip.pose = null;
      }
    }
// Heavy furniture (over 25 kg) goes to its pallet in two loads, its top and its base, each light enough for his hands
// (sanded and finished on the bench it was built on). What he set on the pallet is the forklift's from then on
async function woodPieceToPallet(ctx, shared, piece) {
      const pd = typeof wsHeavyPD === 'function' ? wsHeavyPD('woodshop') : null;
      if (!pd || !piece) return;
      const G = ctx.site.group.position, y = G.y + NORTH_BUILDING.floors[2] + 0.1525 * (typeof FORKLIFT_SCALE === 'number' ? FORKLIFT_SCALE : 1.6);
      const all = [], c = new THREE.Vector3();
      piece.traverse(o => { if (o.isMesh) all.push({ o, y: new THREE.Box3().setFromObject(o).getCenter(c).y }); });
      const mid = all.reduce((t, q) => t + q.y, 0) / Math.max(1, all.length);
      const back = { x: ctx.def.stand.x, z: ctx.def.stand.z }, spot = { x: pd.x - 0.2, z: pd.z - 1.3 };
      let h = 0;
      for (const top of [true, false]) {
        const list = all.filter(q => (q.y > mid) === top);
        if (!list.length) continue;
        const g = new THREE.Group();
        g.position.copy(piece.position); scene.add(g); g.updateMatrixWorld(true);
        list.forEach(q => g.attach(q.o));
        g.userData.realSize = true;
        ctx.say(top ? 'Taking the top to the pallet' : 'Taking the base to the pallet', top ? 'Too heavy in one piece: the top first, then the base.' : null);
        await ctx.walk(back.x, back.z); ctx.face(ctx.def.at.x, ctx.def.at.z); await woodTurnedRound(ctx);
        await woodPieceUp(g, ctx);
        await ctx.walk(spot.x, spot.z); ctx.face(spot.x, pd.z); await woodTurnedRound(ctx);
        const b = new THREE.Box3().setFromObject(g);
        const to = { x: G.x + pd.x, y: y + h, z: G.z + pd.z };
        await woodBend(to, g, () => setCarriedObject(null, 0, { to }));
        h += b.max.y - b.min.y;
        (shared.onPallet = shared.onPallet || []).push(g);
      }
      if (piece.parent) piece.parent.remove(piece);
    }

// What he works on at the bench: the board he laid there, or the bench's top
function woodBenchTarget(shared, ctx) {
      const B = shared && shared.B, b = B && B.board;
      return b && b.parent && (typeof carriedObject === 'undefined' || carriedObject !== b) ? b : ctx.model || null;
    }

const WOOD_PROJECTS = {
  table: { name: 'A handmade maple side table', joinery: 'mortise and tenon', words: /table|furniture|stool|chair/ },
  box: { name: 'A dovetailed walnut box', joinery: 'dovetails', words: /box|chest/ },
  shelf: { name: 'A handmade cherry wall shelf', joinery: 'dados', words: /shelf|shelves|bookcase/ }
};

function sawdust(model, at, color = 0xe8cfa0) {
      if (typeof wsSpray === 'function') wsSpray(model, at, { color, rate: 3, speed: 0.6, up: 1.0, size: 0.012, gravity: 2.5, floor: 0.02, life: 0.8, max: 40 });
    }

registerWorkshopMachine({
  key: 'woodshop', name: 'Woodworking shop (furniture and boxes)', short: 'woodshop', kind: 'wood', floor: 3, building: 'north', pdAt: 'lumberrack',
  // (over 25 kg: down by the forklift; a box, a shelf or a side table he carries)
  heavyMade: job => WOOD_FURNITURE_HEAVY.test(String(job && (job.product || job.make) || '')), learnAs: 'wood', emoji: '🪵', skill: 'Woodworking',
  teaches: ['jointer', 'planer', 'tablesaw', 'mitresaw', 'routertable', 'woodbandsaw', 'drillpress', 'sanders', 'woodbench', 'spraybooth'],
  wiki: ['Woodworking', 'Table saw', 'Woodworking joints'],
  learned: 'Furniture starts with lumber dry enough (6-8% moisture), milled square: joint one face and edge, plane to thickness, rip to width on the table saw with a push stick, crosscut to length. Then the joinery (dovetails, mortise and tenon, dados), a glue-up with clamps, sanding through the grits and a finish. Riving knife and guard on, ear and eye protection, and the dust collector running.',
  needs: ['roughLumber', 'woodGlue', 'sandpaper', 'woodFinish', 'pushSticks', 'earDefenders', 'safetyGlasses'],
  words: [/woodwork|wood ?shop|table saw|furniture|dovetail|side table|wooden box|shelf/i],
  products: Object.values(WOOD_PROJECTS).map(p => p.name), makes: [/table|box|shelf|furniture/],
  plan(job) {
    const key = this.key;
    const pk = Object.keys(WOOD_PROJECTS).find(k => WOOD_PROJECTS[k].words.test(job.make || '')) || wsPick(Object.keys(WOOD_PROJECTS));
    // A named order (js/shopmaker.js: a stool from an article, a visitor's ask) keeps its own name
    // (a big piece asked for by its kind is that piece, not the side table: he made "a side table", too heavy for the stair)
    const big = !job.product && WOOD_FURNITURE_HEAVY.exec(String(job.make || ''));
    const pr = job.product ? { ...WOOD_PROJECTS[pk], name: job.product } : big ? { ...WOOD_PROJECTS[pk], name: `A handmade maple ${big[1].toLowerCase()}` } : WOOD_PROJECTS[pk];
    // The step animations run every frame: take each supply once per job, not once per frame
    const used = new Set();
    const useOnce = (supply, n, why) => { if (used.has(supply)) return; used.add(supply); useWorkshopSupply(supply, n, why); };
    // (the board he mills, carried from stop to stop)
    const shared = { B: null, piece: null }, heavy = this.heavyMade({ product: pr.name, make: job.make });
    const mill = (k, title, ms, speech) => ({ floor: 3, key: k, act: async ctx => woodMillStop(ctx, shared, k, title, ms, speech) });
    return {
      // (after a reload, js/machines.js wsStopsFrom: the glued-up piece he had in his hands is put together again)
      goOn: () => { shared.again = true; return false; }, goFrom: i => (i > 8 ? 8 : i),
      title: `Making ${wsWhat(pr.name)} in the woodshop`, product: pr.name, speech: 'Good boards and sharp blades. Measure twice, cut once.',
      stops: [
        { floor: 3, key: 'lumberrack', act: async ctx => {
          shared.t0 = Date.now();
          woodMillState().stage = 0;
          await woodUnloadLumber(ctx);
          shared.B = woodBoardMake();
          if (shared.B) await woodBoardOffRack(ctx, shared.B);
          await machineStep(ctx, 'Picking boards and checking the moisture (7%)', 2200, () => { useOnce('roughLumber', 1, 'Woodworking'); }, 'Seven percent moisture. Dry enough to work.');
          machineSkill('lumberrack', 2);
          return true;
        } },
        mill('jointer', 'Jointing a face and an edge flat', 2600, 'One flat face, one square edge.'),
        mill('planer', 'Planing to thickness', 2400, 'Planed to three quarters of an inch.'),
        mill('tablesaw', 'Ripping to width on the table saw', 3000, 'Push stick in hand, riving knife on, blade guard down.'),
        mill('mitresaw', 'Crosscutting to length on the mitre saw', 2000, null),
        mill(pk === 'shelf' ? 'routertable' : pk === 'box' ? 'woodbandsaw' : 'drillpress', `Cutting the joinery: ${pr.joinery}`, 3000, `${pr.joinery[0].toUpperCase() + pr.joinery.slice(1)}, cut and test-fitted.`),
        // (sanded before the glue-up, while each face can still lie flat on the belt)
        { floor: 3, key: 'sanders', act: async ctx => { useOnce('sandpaper', 1, 'Sanding'); return woodMillStop(ctx, shared, 'sanders', 'Sanding through 80, 120, 180 and 220 grit', 2600, null); } },
        // (at the bench the rest of the job's time is filled with the work itself, measured, sawn, pared, sanded and
        // dry-fitted, before the glue-up: the whole job WOOD_FURNITURE_MIN, less the sanding cycle and the finish)
        { floor: 3, key: 'woodbench', act: async ctx => {
          woodBoardLayDown(shared, ctx);
          const left = woodGameMs(woodFurnitureMin(pr.name)) - woodGameMs(WS_CYCLES.woodshop.hours * 60) - (Date.now() - (shared.t0 || Date.now())) * woodFillSpeed - 2800;
          await woodWorkFill(ctx, left, woodBenchTarget(shared, ctx));
          // (the cut parts over to the low assembly table)
          if (shared.B && shared.B.board.parent && carriedObject !== shared.B.board) await woodPieceUp(shared.B.board, ctx);
          machineSkill('woodbench', 2);
          return true;
        } },
        { floor: 3, key: 'assemblytable', act: async ctx => {
          if (shared.B && carriedObject === shared.B.board) await woodPieceDown(ctx, shared.B.board);
          useOnce('woodGlue', 1, 'Glue-up');
          shared.piece = await woodGlueUp(ctx, shared, pr.name, 6000);
          if (shared.piece && typeof woodClampUp === 'function') {
            // (the clamps by hand, from the table's end; off again once the glue has grabbed)
            try {
              if (await woodClampUp(ctx, shared.piece, true)) {
                await woodHandsWork(ctx, 'Checking it for square', 'Corner to corner, both the same.', 'measure', 4000, shared.piece);
                await woodClampUp(ctx, shared.piece, false);
              }
            } finally { woodClampsHome(ctx); }
          }
          if (!shared.piece) await machineStep(ctx, 'Glue-up: glue on, clamps on, square checked', 3000, null, 'Even squeeze-out all along the joint. Clamps on, check it square.');
          machineSkill('woodbench', 2);
          if (heavy) {
            useOnce('woodFinish', 1, 'Finish');
            await woodHandsWork(ctx, 'Wiping on the finish', 'Three thin coats, a light sand between them.', 'sand', 6000, shared.piece || ctx.model);
            machineSkill('spraybooth', 1);
            await woodPieceToPallet(ctx, shared, shared.piece);
          } else {
            // (from the table's front: at its end the clamps stand between him and it)
            await ctx.walk(ctx.def.stand.x, ctx.def.stand.z); ctx.face(ctx.def.at.x, ctx.def.at.z); await woodTurnedRound(ctx); ctx.say('Taking the piece off the table'); await woodPieceUp(shared.piece, ctx);
          }
          return true;
        } },
        ...(heavy ? [] : [
          { floor: 3, key: 'spraybooth', act: async ctx => {
            useOnce('woodFinish', 1, 'Finish');
            await woodPieceDown(ctx, shared.piece, ctx.model.userData.stand);
            await woodSpray(ctx, 'Finishing it in the spray booth', 9000, 'Three thin coats, a light sand between them.');
            const F = WORKSHOP_MACHINES.spraybooth;
            await ctx.walk(F.stand.x, F.stand.z); ctx.face(F.at.x, F.at.z); await woodTurnedRound(ctx);
            await woodPieceUp(shared.piece, ctx);
            machineSkill('spraybooth', 2);
            return true;
          } },
          // (on the drying rack until it is dry to the touch, then it goes down with him)
          { floor: 3, key: 'dryingrack', act: async ctx => {
            if (await woodPieceDown(ctx, shared.piece)) {
              await woodHandsWork(ctx, 'Drying: dry to the touch?', 'Still a little tacky. A minute more by the fan.', 'fit', 5000, shared.piece);
              await woodPieceUp(shared.piece, ctx);
            }
            return true;
          } }
        ])
      ],
      finish: () => {
        (shared.onPallet || []).forEach(o => { if (o.parent) o.parent.remove(o); });   // (the forklift takes it from here, drawn on its pallet)
        addMadeThing(pr.name, 'woodshop', { emoji: '🪵' }); machineSkill(key, 8); woodRackShow();
      }
    };
  }
});

registerWorkshopMachine({
  key: 'woodturning', name: 'Wood lathe (turned bowls)', short: 'wood lathe', kind: 'wood', floor: 3, building: 'north', learnAs: 'woodturning', emoji: '🥣', skill: 'Wood turning',
  teaches: ['woodlathe'],
  wiki: ['Woodturning'], learned: 'A bowl blank is mounted on the lathe, trued round, the outside shaped with a bowl gouge with the bevel rubbing, then reversed to hollow the inside, sanded while it spins and finished. A face shield, because blanks can come apart.',
  needs: ['bowlBlank', 'gouges', 'faceShield', 'sandpaper', 'woodFinish'],
  words: [/lathe|turn(ed)? (a |me a )?bowl|woodturning/i],
  products: ['A turned cherry bowl'], makes: [/bowl/],
  plan(job) {
    const key = this.key;
    return {
      title: `Turning ${job.product ? wsWhat(job.product) : 'a cherry bowl'} on the lathe`, product: job.product || 'A turned cherry bowl', speech: 'Slow speed to start.',
      stops: [{
        // (resumable: after a reload he comes back to this same stop, js/machines.js wsCollectCycle)
        floor: 3, key: 'woodlathe', resumable: true, act: async ctx => woodTurnBowl(ctx, job.product || 'A turned cherry bowl')
      }],
      finish: () => { addMadeThing(job.product || 'A turned cherry bowl', 'wood lathe', { emoji: '🥣' }); machineSkill(key, 8); }
    };
  }
});

// --- Project builds go through the woodshop (js/projects.js) ---------------------------------------
// Once the Workshop is up, a wooden project's parts are milled and cut here first (jointer, planer,
// table saw, mitre saw, joinery at the bench), then js/projects.js assembles and places it as before.
// Welded builds still go to the weld studio. Nothing in projects.js is duplicated.
const WOODSHOP_PROJECT_STEPS = [
  ['jointer', 'Jointing the boards for the', 1800],
  ['planer', 'Planing them to thickness for the', 1800],
  ['tablesaw', 'Ripping the parts on the table saw for the', 2200],
  ['mitresaw', 'Crosscutting the parts for the', 1600],
  ['woodbench', 'Cutting the joints and dry-fitting the', 2200]
];

// The project brings its own lumber; the machines still need their safety gear, and he must know the shop
const WOODSHOP_MILLING_NEEDS = ['pushSticks', 'earDefenders', 'safetyGlasses'];
function woodshopMillingReady() {
      const def = WORKSHOP_MACHINES.woodshop;
      if (!def || !machineKnown('woodshop')) return false;
      const missing = WOODSHOP_MILLING_NEEDS.filter(k => !supplyOwned(k));
      if (missing.length) { requestSupplies(def, missing, 'Milling the parts for a build'); return false; }
      return true;
    }

async function millProjectInWoodshop(plan) {
      if (typeof goIntoWorkshop !== 'function' || typeof wsGroup === 'undefined' || !wsGroup || plan.welded) return false;
      if (!woodshopMillingReady()) return false;
      const what = String(plan.name || 'project').toLowerCase();
      const shared = { B: null };
      // (each stop its share of WOOD_MILL_PARTS_MIN: board after board through the machine, then the joints cut and
      // dry-fitted at the bench, his hands on the work all the time)
      const share = woodGameMs(WOOD_MILL_PARTS_MIN) / WOODSHOP_PROJECT_STEPS.length;
      const stops = WOODSHOP_PROJECT_STEPS.map(([key, title, ms]) => ({
        floor: 3, key, act: async ctx => {
          const t0 = Date.now(), spent = () => (Date.now() - t0) * woodFillSpeed;
          if (WOOD_MILL[key]) {
            let n = 0, last = 0;
            do {
              const s0 = Date.now();
              n++;
              await woodMillStop(ctx, shared, key, n > 1 ? `${title} ${what}: board ${n}` : `${title} ${what}`, ms, n === 1 && key === 'tablesaw' ? 'Push stick, riving knife, guard down.' : null);
              last = (Date.now() - s0) * woodFillSpeed;
            } while (spent() + last * 0.5 < share && n < 40);
            return true;
          }
          woodBoardLayDown(shared, ctx);
          await woodWorkFill(ctx, share - spent() - ms, woodBenchTarget(shared, ctx));
          await machineStep(ctx, `${title} ${what}`, ms, null, null);
          machineSkill(key, 2);
          return true;
        }
      }));
      state.moodEmoji = '🪵';
      state.moodTitle = `Milling the parts for the ${what} in the woodshop`.slice(0, 80);
      renderAllUI();
      const r = await goIntoWorkshop({ stops });
      if (r) machineSkill('woodshop', 3);
      return Boolean(r);
    }

if (typeof buildProject === 'function') {
  const baseBuildProject = buildProject;
  buildProject = async function (id, originLabel) {
    const p = state.projects && state.projects.find(q => q.id === id && q.status === 'gathering');
    const plan = p && typeof planFor === 'function' ? planFor(p.key) : null;
    // (a big project's stage is milled only when it is a lumber stage: not concrete, steel, glass or paint)
    const wood = plan && (!plan.mega || plan.materials.some(m => m.lumber));
    if (plan && wood && !plan.welded && !p.milledInWoodshop && !(state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping)
      && typeof missingFor === 'function' && !missingFor(plan).materials.length && !missingFor(plan).tools.length) {
      state.isPracticing = true;
      try { p.milledInWoodshop = await millProjectInWoodshop(plan); } finally { state.isPracticing = false; }
    }
    return baseBuildProject(id, originLabel);
  };
}
