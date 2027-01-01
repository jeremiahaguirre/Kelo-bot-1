// Kelo-bot-1 — js/cnc.js
// Loaded after additive.js. The CNC machines on floor 1 of his Workshop, each with what the real
// machine needs: tooling (end mills, V-bits, compression bits, face mills), stock (plywood, MDF,
// aluminium, steel, a big casting), workholding (clamps and a spoilboard, a vacuum table, a vise,
// fixtures), dust collection for the routers, flood coolant for the mills, safety glasses and ear
// defenders. Every job is the real sequence: he writes the CAM toolpaths (the G-code is saved),
// loads and holds the work down, homes the machine, zeroes the tool, then cuts, with dust or chips
// and coolant flying.
//   - Avid CNC PRO4896 and PRO60120: large modular routers for wood and plastics
//   - Sienci AltMill 4x8: a production router
//   - ShopSaber IS 510: a heavy welded-steel sheet router with a vacuum table
//   - Laguna SmartShop: an industrial router with a tool changer, for cabinets and signs
//   - Haas VS-1 and VS-3: big vertical machining centres
//   - Haas GM-2-5AX (key taurus): a 5-axis gantry mill for big castings

// --- Chips, dust and coolant ------------------------------------------------------------------------
// A small pool of particles per machine while it cuts (they fly, fall and fade)
// Scratch points for the spray callers (wsSpray copies the point it is given, so these are reused every frame)
const WS_SPRAY_A = new THREE.Vector3();
const WS_SPRAY_B = new THREE.Vector3();

// --- Job times (game minutes; the keys are fix/job-times js/jobtimes.js JOB_TIMES and JOB_UNATTENDED) ----
// (coordinator, 2026-12-21: CNC 10-30 min of machine time by itself, set-up about 3 min, unload about 2.)
const CNC_JOB_MIN = {
  haasCut: 10,        // JOB_TIMES['cnc.cut.part']: a Haas part, cut by itself
  routerCut: 30,      // JOB_TIMES['cnc.carve']: a router carve (by itself once js/machines.js WS_CYCLES lets it)
  gmCut: 30,          // the GM-2-5AX (key taurus): 30 min by the coordinator; no key of its own, as JOB_TIMES['cnc.carve']
  setup: 3,           // JOB_UNATTENDED['cnc.cut.part'][0]: loading, homing, zeroing, Cycle Start
  unload: 2           // JOB_UNATTENDED['cnc.cut.part'][1]: unloading, cleaning up, checking the part
};
// Real ms for game minutes (js/worldclock.js), and what is left of a share of the job since t0, at least min
function cncMinMs(min) { return typeof worldHoursMs === 'function' ? worldHoursMs(min / 60) : min * 30000; }
function cncFill(min, t0, least) { return Math.max(least, cncMinMs(min) - (Date.now() - t0)); }
function wsSpray(model, from, opts) {
      const u = model.userData;
      if (!u.spray) u.spray = [];
      // Real seconds since the last call: `rate` is per 60 fps frame, so the same number fly per second
      // at any frame rate
      const now = performance.now();
      const dt = u.sprayLastMs === undefined || now - u.sprayLastMs > 500 ? 1 / 60 : Math.min(0.1, (now - u.sprayLastMs) / 1000);
      u.sprayLastMs = now;
      u.sprayDue = Math.min(20, (u.sprayDue || 0) + (opts.rate || 2) * 60 * dt);
      const n = Math.floor(u.sprayDue);
      u.sprayDue -= n;
      // One material per colour per machine (callers pass a fresh opts object every frame), and particles
      // are reused from a pool: nothing is made or thrown away frame by frame
      let mat = opts.mat;
      if (!mat) {
        if (!u.sprayMats) u.sprayMats = new Map();
        const mk = `${opts.color}|${opts.metal ? 1 : 0}`;
        mat = u.sprayMats.get(mk);
        if (!mat) { mat = new THREE.MeshStandardMaterial({ color: opts.color, roughness: 0.4, metalness: opts.metal ? 0.8 : 0, transparent: true, opacity: 0.9, depthWrite: false }); u.sprayMats.set(mk, mat); }
      }
      if (!u.sprayFree) u.sprayFree = [];
      for (let i = 0; i < n && u.spray.length < (opts.max || 40); i++) {
        const p = u.sprayFree.pop() || new THREE.Mesh(MM_GEO.box, mat);
        p.material = mat;
        p.userData.sharedGeometry = true;
        p.scale.setScalar(opts.size || 0.015);
        p.position.copy(from);
        const a = Math.random() * Math.PI * 2, sp = (opts.speed || 1) * (0.5 + Math.random());
        if (!p.userData.v) p.userData.v = new THREE.Vector3();
        p.userData.v.set(Math.cos(a) * sp, (opts.up || 0.6) * Math.random() * sp, Math.sin(a) * sp);
        p.userData.life = 0;
        p.userData.maxLife = opts.life || 0.9;
        p.userData.gravity = opts.gravity === undefined ? 4 : opts.gravity;
        p.userData.floor = opts.floor || 0;
        model.add(p);
        u.spray.push(p);
      }
      let keep = 0;
      for (let i = 0; i < u.spray.length; i++) {
        const p = u.spray[i];
        p.userData.life += dt;
        p.userData.v.y -= p.userData.gravity * dt;
        p.position.addScaledVector(p.userData.v, dt);
        if (p.position.y < p.userData.floor) { p.position.y = p.userData.floor; p.userData.v.set(0, 0, 0); }
        p.rotation.x += 12 * dt;
        if (p.userData.life > p.userData.maxLife) { model.remove(p); u.sprayFree.push(p); continue; }
        u.spray[keep++] = p;
      }
      u.spray.length = keep;
    }

function wsClearSpray(model) {
      const u = model.userData;
      (u.spray || []).forEach(p => model.remove(p));
      u.spray = [];
      u.sprayFree = [];
      // (the cached materials go with the job; MM_GEO.box is shared and stays)
      if (u.sprayMats) { u.sprayMats.forEach(m => m.dispose()); u.sprayMats.clear(); }
    }

// A hold-down clamp: a stepped block outside the sheet, a slotted strap across onto the sheet edge,
// the stud through the T-track and its flange nut
// long: so much longer its strap (the big routers': from near the frame's side to the sheet)
function routerClamp(parent, x, y, z, side, long = 0) {
      const c = mmGroup(parent, x, y, z);
      [0, 1, 2].forEach(i => mmBox(c, 0.05 - i * 0.012, 0.016, 0.06, 'dark', side * (0.03 + i * 0.006), i * 0.016, 0));
      mmBox(c, 0.16 + long, 0.014, 0.035, 'steel', -side * (0.03 + long / 2), 0.048, 0);
      mmCyl(c, 0.008, 0.09, 'chrome', -side * 0.01, 0.05, 0);
      mmCyl(c, 0.016, 0.014, 'steel', -side * 0.01, 0.066, 0, { seg8: true });
      return c;
    }

// --- The routers ---------------------------------------------------------------------------------------
// Letters for a sign (strokes in a 0..1 box), so the cutter traces something real
const SIGN_STROKES = [
  // a border
  [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]],
  // K
  [[0.1, 0.2], [0.1, 0.8]], [[0.25, 0.8], [0.1, 0.5], [0.25, 0.2]],
  // E
  [[0.45, 0.2], [0.33, 0.2], [0.33, 0.8], [0.45, 0.8]], [[0.33, 0.5], [0.43, 0.5]],
  // L
  [[0.53, 0.2], [0.53, 0.8], [0.65, 0.8]],
  // O
  [[0.75, 0.2], [0.9, 0.2], [0.9, 0.8], [0.75, 0.8], [0.75, 0.2]]
];

function strokePoints(strokes, w, d) {
      const pts = [];
      strokes.forEach(st => {
        st.forEach((p, i) => pts.push({ x: (p[0] - 0.5) * w, z: (p[1] - 0.5) * d, down: i > 0 }));
      });
      return pts;
    }

// A pocket and outline for a bracket or panel (cut-outs)
const PART_STROKES = [
  [[0.1, 0.15], [0.9, 0.15], [0.9, 0.85], [0.1, 0.85], [0.1, 0.15]],
  [[0.3, 0.4], [0.7, 0.4], [0.7, 0.6], [0.3, 0.6], [0.3, 0.4]]
];

function cncProgram(def, name, pts) {
      const lines = ['%', `(${name.toUpperCase().slice(0, 40)})`, 'G21 G90 G17', 'G28 G91 Z0', 'G90 G54', def.mill ? 'T1 M6' : 'M6 T1', 'S18000 M3', def.mill ? 'M8' : '(DUST COLLECTOR ON)', 'G0 Z5.'];
      pts.slice(0, 40).forEach(p => {
        if (p.down) lines.push(`G1 X${(p.x * 100).toFixed(2)} Y${(-p.z * 100).toFixed(2)} F2400.`);
        else lines.push('G0 Z5.', `G0 X${(p.x * 100).toFixed(2)} Y${(-p.z * 100).toFixed(2)}`, 'G1 Z-3.2 F600.');
      });
      lines.push('G0 Z25.', 'M5', def.mill ? 'M9' : '', 'G28 G91 Z0', 'M30', '%');
      return lines.filter(Boolean).join('\n');
    }

// Write the toolpaths: the program is kept, so you can read what he wrote (state.workshop.programs)
async function writeCam(ctx, def, name, pts) {
      const prog = cncProgram(def, name, pts);
      const w = workshopState();
      w.programs[def.key] = { name, at: Date.now(), gcode: prog };
      await machineStep(ctx, `Writing CAM for ${wsWhat(name)}`, 2200, null, `Toolpaths done: ${prog.split('\n').length} lines of G-code. Feeds and speeds checked twice.`);
    }

// Move a router's head to a local (x, z) and height (0 = up)
function routerHead(u, x, z, plunge = 0) {
      u.gantry.position.x = Math.max(-u.travel.x, Math.min(u.travel.x, x));
      u.carriage.position.z = Math.max(-u.travel.z, Math.min(u.travel.z, z));
      u.zSlide.position.y = (u.zBase || 0) - plunge;
      if (u.hose) routerHoseBend(u);   // (the dust hose up to its port: js/routerhose.js)
    }

// The router job, by his hands (coordinator, 2026-12-21). Two stops: the set-up and the cut, then the unload.
// - The stock is a full 2440 x 1220 mm sheet (WORKSHOP_SUPPLIES plywood/mdf, 30-45 kg): the forklift brings it up to
//   the router's P/D on its pallet (js/machines.js wsLiftHeavySupplies). From the pallet onto the bed it goes by machine
//   (forkliftSheetToBed(pdKey, bedY), js/forklift.js, when that exists: the forks raise it level with the bed's loading
//   end and he slides it on); until then the sheet is shown on the bed as before (open item, see the handoff).
// - The clamps go by hand: four hold-down clamps parked on the frame's loading end; he takes each, walks round to its
//   place by the sheet's corner and sets it there. Vacuum tables need none.
// - The cut runs by itself once js/machines.js WS_CYCLES lets the router's cycle be alone (plan.collect is ready):
//   the sheet, clamps and grooves stay on the bed, and the gantry goes on tracing the path, also after a reload.
const ROUTER_SHEET = { l: 2.44, w: 1.22, t: 0.018 };
// The cut's toolpath on the sheet (frame metres) and the grooves for share k of it
// (the part's near end 5 cm in from the sheet's back edge, the one at the loading end, so he can reach it from
// there to lift it off; m: the router, whose sheet it is on, routerSheetX)
function routerPath(def, sign, m) {
      const box = routerPathBox(sign), x0 = routerPartX(m, sign);
      return strokePoints(sign ? SIGN_STROKES : PART_STROKES, box.l, box.w).map(p => ({ ...p, x: p.x + x0 }));
    }
// The bed's ends along x and the loading end's side (+1 / -1: where its P/D is), frame metres
function routerBed(m) {
      const u = m.userData, F = u.frame || m;
      if (u.bedBox) return u.bedBox;
      let x0 = -ROUTER_SHEET.l / 2, x1 = ROUTER_SHEET.l / 2, side = 1, front = 0;
      if (u.bed && u.bed.geometry) {
        F.updateWorldMatrix(true, true);
        const inv = new THREE.Matrix4().copy(F.matrixWorld).invert(), b = new THREE.Box3().setFromObject(u.bed).applyMatrix4(inv);
        x0 = b.min.x; x1 = b.max.x;
      }
      const key = u.machineKey, pd = key && typeof wsHeavyPD === 'function' ? wsHeavyPD(key) : null;
      if (pd && typeof northBuildingToWorld === 'function') {
        const w = northBuildingToWorld(pd.x, pd.z), v = F.worldToLocal(new THREE.Vector3(w.x, 0, w.z));
        side = v.x >= 0 ? 1 : -1;
        // (a P/D facing the bed's long side, 2026-12-21: front is the frame's z side toward it; the squaring datum
        // stays at the bed's +x end, side 1)
        if (Math.abs(v.z) > Math.abs(v.x)) { front = v.z >= 0 ? 1 : -1; side = 1; }
      }
      const box = { x0, x1, side, end: side > 0 ? x1 : x0, front };
      if (m.parent) u.bedBox = box;
      return box;
    }
// Where the sheet lies once squared up: its back edge flush with the bed's loading end (the datum), centred across
function routerSheetX(m) {
      if (!m) return 0;
      const b = routerBed(m);
      return b.end - b.side * ROUTER_SHEET.l / 2;
    }
// The toolpath's centre: the part's near end 5 cm in from the sheet's back edge
function routerPartX(m, sign) {
      if (!m) return 0;
      const b = routerBed(m), pc = routerPieces(sign, false).part;
      return routerSheetX(m) + b.side * (ROUTER_SHEET.l / 2 - 0.05 - pc.l / 2) - pc.x;
    }
function routerCutAt(m, def, sign, mdf, k, t) {
      const u = m.userData, F = u.frame || m, pts = u.cutPts || (u.cutPts = routerPath(def, sign, m));
      const total = pts.length - 1, f = Math.max(0, Math.min(1, k)) * total, i = Math.min(total - 1, Math.floor(f)), uu = f - i;
      const a = pts[i], b = pts[i + 1];
      routerHead(u, a.x + (b.x - a.x) * uu, a.z + (b.z - a.z) * uu, b.down ? 0.1 : 0.02);
      if (u.bit) u.bit.rotation.y = t * 60;
      u.grooves = u.grooves || [];
      // (one groove per cutting segment, each as long as the cutter has gone along it)
      for (let s = 0; s <= i && s < total; s++) {
        const p = pts[s], q = pts[s + 1];
        if (!q.down) continue;
        let g = u.grooves[s];
        if (!g) {
          const len = Math.hypot(q.x - p.x, q.z - p.z);
          g = u.grooves[s] = mmBox(F, len, 0.004, sign ? 0.012 : 0.008, 'black', (p.x + q.x) / 2, u.bedTop + ROUTER_SHEET.t + 0.0005, (p.z + q.z) / 2, { ry: -Math.atan2(q.z - p.z, q.x - p.x) });
          g.userData.full = len;
        }
        g.scale.x = Math.max(0.001, s < i || k >= 1 ? 1 : uu);
        if (s < i || k >= 1) routerChipsAt(m, s, mdf);
      }
      return b.down;
    }
function routerClear(m) {
      const u = m.userData, F = u.frame || m;
      (u.grooves || []).forEach(g => g && F.remove(g));
      u.grooves = [];
      routerChipsClear(m);
      (u.pieces || []).forEach(o => o && o.parent && o.parent.remove(o));
      u.pieces = null;
      if (u.sheet) { F.remove(u.sheet); u.sheet = null; }
      if (u.runLoop && u.runLoop !== true) clearTimeout(u.runLoop);
      u.runLoop = null;
    }
// The clamps' parking spots on the loading end of the frame, and their places by the sheet's corners (frame metres)
// (long ones lie two and two on each other: 0 and 1 on top)
function routerClampPark(u, i) { if (u.clampLong > 0.1) return { x: u.w / 2 - 0.05, y: u.bedTop + 0.04 + (i < 2 ? 0.075 : 0), z: i % 2 ? 0.115 : -0.445 }; return { x: u.w / 2 - 0.05, y: u.bedTop - 0.1 + 0.14, z: -0.45 + i * 0.3 }; }
function routerClampSpot(i, x0 = 0, m = null) {
      const sx = i < 2 ? 1 : -1, sz = i % 2 ? 1 : -1;
      return { x: x0 + sx * (ROUTER_SHEET.l / 2 - 0.15), z: sz * (ROUTER_SHEET.w / 2 + 0.06 + (m ? routerClampLong(m) : 0)), side: sz };
    }
// How far out its frame comes on that side (frame metres, its drawn rail; the plain one's: its frame), and how much further out than the sheet's edge the clamps' blocks
// stand on the bed: near enough to that side for his arm. By the sheet he would have to lie over the rail, which is as high as his chest: it was 15 cm in it
function routerSideZ(m, side) {
      const u = m.userData, F = u.frame || m;
      if (!u.sideZ) {
        F.updateWorldMatrix(true, true);
        const inv = new THREE.Matrix4().copy(F.matrixWorld).invert(), b = new THREE.Box3(); let lo = -u.d / 2, hi = u.d / 2, drawn = false;
        m.updateWorldMatrix(true, true); m.traverse(o => { if (!o.isMesh || !/^body__/.test(o.name)) return; b.setFromObject(o).applyMatrix4(inv); if (b.max.y < 0.8 || b.min.y > 1) return; drawn = true; lo = Math.min(lo, b.min.z); hi = Math.max(hi, b.max.z); });
        if (!drawn) return side * u.d / 2;
        u.sideZ = { lo, hi };
      }
      return side > 0 ? u.sideZ.hi : u.sideZ.lo;
    }
const ROUTER_SLIDE_IN = 0.26;   // (how far in from the frame's side his hands still are as he pushes the sheet, metres)
const ROUTER_CLAMP_IN = 0.24, ROUTER_CLAMP_STAND = 0.17;   // (the block in from the frame's side, his middle out from it, metres)
function routerClampLong(m) {
      const u = m.userData; if (u.clampLong !== undefined) return u.clampLong;
      if (!routerSideZ(m, 1) || !u.sideZ) return 0;
      const F = u.frame || m, bed = u.bed ? new THREE.Box3().setFromObject(u.bed).applyMatrix4(new THREE.Matrix4().copy(F.matrixWorld).invert()) : null, half = bed ? Math.min(bed.max.z, -bed.min.z) - 0.04 : Infinity;
      return u.clampLong = Math.max(0, Math.min(half, Math.min(u.sideZ.hi, -u.sideZ.lo) - ROUTER_CLAMP_IN) - ROUTER_SHEET.w / 2 - 0.06);
    }
function routerClampsBuilt(m) {
      const u = m.userData, F = u.frame || m;
      if (u.clamps || u.vacuum) return;
      const long = routerClampLong(m);
      u.clamps = [0, 1, 2, 3].map(i => { const p = routerClampPark(u, i); const c = routerClamp(F, p.x, p.y, p.z, 1, long); c.rotation.y = Math.PI / 2; c.userData.park = { ...p }; return c; });
    }
// A point of the router's frame (metres) in the building's own frame (what ctx.walk takes)
function routerToLocal(def, m, x, z) {
      const F = m.userData.frame || m, p = F.localToWorld(new THREE.Vector3(x, 0, z));
      m.parent && m.parent.updateMatrixWorld(true);
      const q = m.parent ? m.parent.worldToLocal(p) : p;
      return { x: q.x, z: q.z };
    }
// While the cut runs by itself (also after a reload): the sheet, clamps and grooves on the bed and the gantry tracing
// the path as far along as the cycle is
function routerRunning(m, def, rec, sign, mdf) {
      const u = m.userData;
      if (u.runLoop) return;
      routerSheetShow(m, mdf);
      const tick = () => {
        if (!u.runLoop) return;
        // (a hands-on cut from an older save, where routers were not left alone: as far as it had got, held there)
        const k = rec && rec.durMs ? (rec.alone ? 1 - wsCycleLeft(rec) / rec.durMs : Math.min(1, (rec.doneMs || 0) / rec.durMs)) : 1;
        routerCutAt(m, def, sign, mdf, k, performance.now() / 1000);
        if (k >= 1) routerPark(u);
        u.runLoop = k < 1 && rec && rec.alone ? setTimeout(tick, 150) : true;
      };
      u.runLoop = true;
      tick();
    }
function routerSheetShow(m, mdf, clamped = true) {
      const u = m.userData, F = u.frame || m;
      if (!u.sheet) u.sheet = mmBox(F, ROUTER_SHEET.l, ROUTER_SHEET.t, ROUTER_SHEET.w, mdf ? 'mdf' : 'ply', routerSheetX(m), u.bedTop, 0);
      u.sheet.visible = true;
      routerClampsBuilt(m);
      if (clamped && u.clamps && !u.vacuum) u.clamps.forEach((c, i) => { const sp = routerClampSpot(i, routerSheetX(m), m); c.position.set(sp.x, u.bedTop + ROUTER_SHEET.t, sp.z); c.rotation.y = sp.side > 0 ? -Math.PI / 2 : Math.PI / 2; });
    }

// What the cut leaves (coordinator, 2026-12-21: he comes back, vacuums, and lifts the parts and the skeleton
// off): the part (the outline of the toolpath's first stroke) and the skeleton (the sheet round it), each by
// its weight under the 25 kg he carries by hand. 18 mm sheet: Baltic birch about 700 kg/m3, MDF about 750.
const ROUTER_SHEET_KG_M2 = { ply: 0.018 * 700, mdf: 0.018 * 750 };
// (a sign's panel is 0.75 x 0.7 of the toolpath's box, so the panel and the skeleton both stay under 25 kg)
const ROUTER_SIGN_BOX = { l: 0.75, w: 0.7 };
function routerPathBox(sign) {
      return { l: ROUTER_SHEET.l * 0.9 * (sign ? ROUTER_SIGN_BOX.l : 1), w: ROUTER_SHEET.w * 0.85 * (sign ? ROUTER_SIGN_BOX.w : 1) };
    }
// The part's outline (frame metres, centred on the bed) and the weights of the part and the skeleton
function routerPieces(sign, mdf) {
      const box = routerPathBox(sign), st = (sign ? SIGN_STROKES : PART_STROKES)[0];
      const xs = st.map(p => (p[0] - 0.5) * box.l), zs = st.map(p => (p[1] - 0.5) * box.w);
      const part = { l: Math.max(...xs) - Math.min(...xs), w: Math.max(...zs) - Math.min(...zs), x: (Math.max(...xs) + Math.min(...xs)) / 2, z: (Math.max(...zs) + Math.min(...zs)) / 2 };
      // (a part's second stroke is a pocket, not cut through: the part is weighed whole)
      const kg = ROUTER_SHEET_KG_M2[mdf ? 'mdf' : 'ply'];
      const partA = part.l * part.w, sheetA = ROUTER_SHEET.l * ROUTER_SHEET.w;
      return { part, partKg: partA * kg, skeletonKg: (sheetA - partA) * kg, sheetKg: sheetA * kg };
    }
// The chips the cut leaves along its grooves (made as each groove is finished, so nothing appears at once)
function routerChipsAt(m, s, mdf) {
      const u = m.userData, F = u.frame || m, pts = u.cutPts, p = pts && pts[s], q = pts && pts[s + 1];
      if (!p || !q || !q.down) return;
      u.chips = u.chips || [];
      if (u.chips[s]) return;
      const n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 0.25));
      u.chips[s] = [];
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, c = mmBox(F, 0.07, 0.004, 0.05, mdf ? 'mdf' : 'ply', p.x + (q.x - p.x) * k + 0.03 * Math.sin(i * 7 + s), u.bedTop + ROUTER_SHEET.t, p.z + (q.z - p.z) * k + 0.03 * Math.cos(i * 5 + s), { ry: i * 1.3 });
        u.chips[s].push(c);
      }
    }
function routerChipsClear(m, near = null, r = 0) {
      const u = m.userData, F = u.frame || m;
      (u.chips || []).forEach((list, s) => {
        if (!list) return;
        u.chips[s] = list.filter(c => {
          if (near && Math.hypot(c.position.x - near.x, c.position.z - near.z) > r) return true;
          F.remove(c);
          return false;
        });
      });
      if (!near) u.chips = [];
    }
// The sheet as the forklift run left it on the bed (js/forklift.js forkliftSheetToBed onBed): the forklift's own
// sheet mesh (real 2440 x 1220 x 18 mm, drawn on the pallet from the delivery on) is kept and becomes the router's
// sheet where it lies, so nothing changes size or pops in. u.sheetLoad: set while it waits to be squared up
// (pushed to routerSheetX).
function routerSheetFromForklift(m, sheet) {
      const u = m.userData, F = u.frame || m;
      if (!sheet || !sheet.isMesh) return false;
      F.updateMatrixWorld(true);
      if (u.sheet && u.sheet !== sheet && u.sheet.parent) u.sheet.parent.remove(u.sheet);
      F.attach(sheet);
      // (flat on the bed: the pallet's deck comes within about 5 mm of it)
      if (Math.abs(sheet.position.y - u.bedTop - ROUTER_SHEET.t / 2) < 0.012) sheet.position.y = u.bedTop + ROUTER_SHEET.t / 2;
      sheet.userData.routerSheet = true;
      u.sheet = sheet;
      u.sheetLoad = routerBed(m).side;
      return true;
    }

// A sheet on a router's bed that is not cut yet is in the save (workshopState().bedSheets[key]: { mdf, x, z } in the
// frame's metres), so a job stopped or reloaded between the forklift run and the cut goes on with that sheet where it
// lies. Without it the job counted the sheet as upstairs, cleared the bed and sent the forklift to a pallet with nothing
// on it: the sheet started about 2 m off him (BUG-137)
function routerBedNote(key, m, mdf) {
      const w = typeof workshopState === 'function' ? workshopState() : null, p = m && m.userData.sheet && m.userData.sheet.position;
      if (!w) return;
      if (!w.bedSheets || typeof w.bedSheets !== 'object') w.bedSheets = {};
      if (p) w.bedSheets[key] = { mdf: Boolean(mdf), x: +p.x.toFixed(3), z: +p.z.toFixed(3) };
      else delete w.bedSheets[key];
    }
function routerBedNoted(key) {
      const w = typeof workshopState === 'function' ? workshopState() : null, r = w && w.bedSheets && w.bedSheets[key];
      return r && Number.isFinite(r.x) && Number.isFinite(r.z) ? r : null;
    }
function routerBedUsed(key) { const w = typeof workshopState === 'function' ? workshopState() : null; if (w && w.bedSheets) delete w.bedSheets[key]; }
// Its sheet drawn on the bed again (the model built after a reload, or rebuilt)
function routerBedRestore(key, m) {
      const r = routerBedNoted(key), u = m && m.userData;
      if (!r || !u) return false;
      if (!u.sheet) u.sheet = mmBox(u.frame || m, ROUTER_SHEET.l, ROUTER_SHEET.t, ROUTER_SHEET.w, r.mdf ? 'mdf' : 'ply', r.x, u.bedTop, r.z);
      u.sheetLoad = routerBed(m).side;
      return true;
    }
// Is a sheet that counts as upstairs really at this router: on its bed, or on the pallet at its P/D?
function routerSheetHere(key, mdf) {
      const b = routerBedNoted(key), pd = typeof wsHeavyPD === 'function' ? wsHeavyPD(key) : null;
      if (b && Boolean(b.mdf) === Boolean(mdf)) return true;
      if (!pd || typeof northBuildingToWorld !== 'function') return true;
      const w = northBuildingToWorld(pd.x, pd.z), near = o => Math.hypot(o.x - w.x, o.z - w.z) < 1.0, mat = mdf ? /mdf/i : /plywood/i;
      if ((workshopState().pallets || []).some(r => r && (r.floor || 1) === pd.floor && near(r) && (r.sheet ? mat.test(r.sheet.material) : mat.test(String(r.what || '')) && !/empty/i.test(r.what)))) return true;
      return typeof scene !== 'undefined' && scene && Array.isArray(scene.children) && scene.children.some(o => o && o.userData && o.userData.isPallet && near(o.position) && o.children.some(c => c.userData && c.userData.sheet && mat.test(c.userData.sheet.material)));
    }

// A hand target that starts where his hands are and eases onto fn's points (both hands, or l / r): over
// ROUTER_REACH_MS, or longer when a hand has far to go, so no hand moves faster than ROUTER_HAND_MPS (about 2.5 cm
// a frame at 60 fps)
const ROUTER_REACH_MS = 650, ROUTER_HAND_MPS = 1.5;
function routerEasedReach(fn) {
      const hand = h => (h && h.localToWorld ? h.localToWorld(new THREE.Vector3(0, typeof KELO_PALM === 'number' ? -KELO_PALM : 0, 0)) : null);
      const from = { l: hand(typeof keloLeftHand !== 'undefined' ? keloLeftHand : null), r: hand(typeof keloRightHand !== 'undefined' ? keloRightHand : null) };
      const ran = keloClock(), out = { l: new THREE.Vector3(), r: new THREE.Vector3() };
      let ms = 0;
      const reach = () => {
        const p = fn();
        if (!p || p.isVector3) return p;
        if (!ms) ms = Math.max(ROUTER_REACH_MS, ...['l', 'r'].map(s => (p[s] && from[s] ? 1.5 * from[s].distanceTo(p[s]) / 1.6 / ROUTER_HAND_MPS * 1000 : 0)));
        const k = Math.min(1, ran() / ms);
        if (k >= 1) return p;
        const e = k * k * (3 - 2 * k), res = {};
        ['l', 'r'].forEach(s => { res[s] = p[s] && from[s] ? out[s].lerpVectors(from[s], p[s], e) : p[s] || null; });
        return res;
      };
      reach.goal = fn;   // (where the hands are going, for routerHandsOn)
      return reach;
    }
// Leaning in from the hips toward pt() (world, read every frame), only as far as his arms need, his hips off the
// frame: the arms are left to the hand targets (reachPose would throw both straight out at once, 8-9 cm a frame live)
const ROUTER_LEAN = 0.5;
function routerLeanFor(h, out) {
      const torso = KELO_SHOULDER.y - KELO_HIP_Y, arm = (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.88;
      let a = 0;
      for (; a < ROUTER_LEAN; a += 0.02) {
        if (Math.hypot(out - torso * Math.sin(a), KELO_HIP_Y + torso * Math.cos(a) - h) <= arm) break;
      }
      return a;
    }
function routerLean(pt) {
      if (typeof indoorTrip === 'undefined' || typeof keloGroup === 'undefined') return;
      indoorTrip.pose = () => {
        const p = pt(), k = keloGroup.position;
        if (!p || typeof keloBody === 'undefined' || typeof KELO_SHOULDER === 'undefined') return;
        const a = routerLeanFor(p.y - k.y, Math.hypot(p.x - k.x, p.z - k.z));
        keloBody.rotation.x = a;
        keloHead.rotation.x = 0.2 - a * 0.4;
      };
    }
// He waits until his palms are on what the hold is about (within 2.5 cm), at most ms: only then does the thing move,
// or he let go of it
async function routerHandsOn(ctx, reach, ms = 2600) {
      if (!reach || typeof keloLeftHand === 'undefined' || typeof KELO_PALM !== 'number') { await ctx.wait(700); return false; }
      const off = keloPalmOff;
      for (let i = 0; i * 60 < ms; i++) {
        const p = reach.goal ? reach.goal() : reach();
        if (p && off(keloLeftHand, p.l) < 0.04 && off(keloRightHand, p.r) < 0.04) return true;
        await ctx.wait(60);
      }
      return false;
    }
// The gantry's resting place, at the bed's far end from the loading end, off the sheet and out of his way when he
// leans in over the bed
function routerParkX(u) { return -Math.min(u.travel.x, u.w / 2 - 0.18); }
function routerPark(u) { routerHead(u, routerParkX(u), 0, 0); }
// What hangs on the frame's loading end for the unload: the cordless vacuum (a 95 cm tube) and a sanding block
const ROUTER_WAND = 0.95;
// (the frame's outer end at the loading side, frame metres: across its middle, |z| < 0.4 m, from knee to chest
// height: the end rail, not the pendant on its corner)
function routerFaceX(m) {
      const u = m.userData, F = u.frame || m;
      // (a router at its real size: its shelf's outer edge. By its shapes' bounds the AltMill's screen counted, and its tools hung 17 cm off it)
      if (u.faceX === undefined && u.realU) u.faceX = routerBed(m).side * u.w / 2;
      if (u.faceX === undefined) {
        F.updateWorldMatrix(true, true);
        const inv = new THREE.Matrix4().copy(F.matrixWorld).invert(), s = routerBed(m).side;
        let x = routerBed(m).end;
        F.traverse(o => {
          if (!o.isMesh || o === u.sheet || o.userData.routerTool) return;
          const b = new THREE.Box3().setFromObject(o).applyMatrix4(inv);
          if (b.max.z > -0.4 && b.min.z < 0.4 && b.max.y > 0.3 && b.min.y < 1.3) x = s > 0 ? Math.max(x, b.max.x) : Math.min(x, b.min.x);
        });
        u.faceX = x;
      }
      return u.faceX;
    }
function routerTools(m) {
      const u = m.userData, F = u.frame || m;
      if (u.wand) return u;
      const s = routerBed(m).side, face = routerFaceX(m), hang = (g, name, x, y, z) => {
        g.userData.heldTool = name;
        g.userData.park = { x, y, z };
        g.position.set(x, y, z);
        g.traverse(o => { o.userData.routerTool = true; });
        F.add(g);
        return g;
      };
      const w = new THREE.Group();
      mmCyl(w, 0.019, ROUTER_WAND, 'plasticDark', 0, 0, ROUTER_WAND / 2, { axis: 'z' });
      mmBox(w, 0.11, 0.018, 0.035, 'plasticDark', 0, -0.012, ROUTER_WAND);
      // (on two hooks under the shelf at the frame's loading end, tools/blender/workshop/machines/routerlib.py tool_shelf; clear of the sheet and what
      // is lifted off it)
      u.wand = hang(w, 'vacuum wand', face + s * 0.055, u.bedTop - 0.02, -ROUTER_WAND / 2);
      if (typeof routerWandDress === 'function') routerWandDress(u);   // (js/routerhose.js: the cordless one, its motor and bin behind his hand)
      const b = new THREE.Group();
      mmBox(b, 0.07, 0.028, 0.12, 'wood', 0, 0, 0);
      mmBox(b, 0.071, 0.003, 0.121, 'copper', 0, -0.0015, 0);   // (the abrasive paper round its face)
      // (on the shelf, between the parked clamps)
      u.sander = hang(b, 'sanding block', face - s * 0.05, u.bedTop + 0.0415, 0);
      return u;
    }

function routerPlan(def, job) {
      const key = def.key;
      const sign = /sign|letter|name|plaque|carv/i.test(job.make || '') || (!job.make && def.signs);
      const mdf = /\bmdf\b|cabinet door/i.test(job.make || '') || def.stock === 'mdf';
      const name = job.make ? madeName(def.prefix, mdf ? 'MDF' : 'plywood', job.make, def.products[0]) : (sign ? def.products[0] : wsPick(def.products));
      let reach = null;
      const hands = fn => {
        if (reach && typeof clearKeloReach === 'function') clearKeloReach(reach);
        // (a new hold: the target goes from where each hand is onto it over ROUTER_REACH_MS, so no hand is left behind)
        reach = fn ? routerEasedReach(fn) : null;
        if (reach && typeof setKeloReach === 'function') setKeloReach(reach, 600000, { held: true });
      };
      const free = () => hands(null);
      const on = ctx => routerHandsOn(ctx, reach);   // (his palms on it before it moves or he lets go)
      const turned = ctx => (typeof woodTurnedRound === 'function' ? woodTurnedRound(ctx) : true);
      // each clamp, from its place to its spot (on) or back (off), by his hands: he walks round to it, turns to it and
      // only then reaches (no hand target on the walk)
      const clampsByHand = async (ctx, m, put) => {
        const u = m.userData, F = u.frame || m;
        routerClampsBuilt(m);
        if (!u.clamps) return;
        const W = new THREE.Vector3();
        for (const i of put ? [0, 1, 2, 3] : [3, 2, 1, 0]) {   // (the lower ones back first)
          const c = u.clamps[i], sp = routerClampSpot(i, routerSheetX(m), m), park = c.userData.park;
          const go = async (x, z, side) => {
            // (beside the router, a hand's width out from its frame at that point, facing in)
            // (the shoulder of the hand that takes it in line with it, and close up: his arm goes over the rail, he all but upright, routerClampLong)
            const x1 = x + side * 0.18, at = routerToLocal(def, m, x1, routerSideZ(m, side) + side * ROUTER_CLAMP_STAND), to = routerToLocal(def, m, x1, 0);
            await ctx.walk(at.x, at.z);
            ctx.face(to.x, to.z);
            await turned(ctx);
          };
          // (at the loading end, square to the clamp's parking spot)
          const atPark = async pk => { const p = routerToLocal(def, m, pk.x + 0.3, pk.z), q = routerToLocal(def, m, 0, pk.z); await ctx.walk(p.x, p.z); ctx.face(q.x, q.z); await turned(ctx); };
          const from = put ? park : { x: sp.x, z: sp.z }, dest = put ? { x: sp.x, z: sp.z, side: sp.side } : { ...park, side: 1 };
          // to it, take it
          if (put) await atPark(park);
          else await go(from.x, from.z, sp.side);
          hands(() => ({ r: c.getWorldPosition(W), l: null }));
          lean(c);
          await on(ctx);
          free(); still();
          const carry = c.clone(true);
          const took = typeof garageTake === 'function' ? await garageTake(carry, c) : false;
          if (!took) c.visible = false;
          // to its place, set it down there
          if (put) await go(dest.x, dest.z, dest.side);
          else await atPark(park);
          if (put) { c.position.set(dest.x, u.bedTop + ROUTER_SHEET.t, dest.z); c.rotation.y = dest.side > 0 ? -Math.PI / 2 : Math.PI / 2; }
          else { c.position.set(park.x, park.y, park.z); c.rotation.y = Math.PI / 2; }
          c.visible = false;
          if (took && typeof garageSetDown === 'function') await garageSetDown(c); else c.visible = true;
          hands(() => ({ r: c.getWorldPosition(W), l: null }));
          lean(c);
          await on(ctx);
          await machineStep(C(ctx), put ? 'Clamping the sheet to the spoilboard' : 'Undoing a hold-down clamp', 700, null);
          free(); still();
        }
        F.updateMatrixWorld(true);
      };
      const C = ctx => Object.assign({}, ctx, { work: () => {} });
      // leaning over the bed from the hips toward a clamp, as far as it is (as the Haas job leans in at its doors)
      const lean = o => { const p = new THREE.Vector3(); routerLean(() => o.getWorldPosition(p)); };
      // --- the loading end, the sheet squared up, the chips vacuumed, the part and the skeleton lifted off ---
      const V = () => new THREE.Vector3();
      // he walks to the loading end (his middle 0.22 m off the frame's end, at z across it) and turns to the bed
      const atEnd = async (ctx, m, z, off = 0.22) => {
        const s = routerBed(m).side, x = routerFaceX(m) + s * off;
        const at = routerToLocal(def, m, x, z), to = routerToLocal(def, m, x - s * 2, z);
        await ctx.walk(at.x, at.z);
        ctx.face(to.x, to.z);
        await turned(ctx);
      };
      // beside the frame's long side (side +1 / -1 across it), at x along it, facing in
      const beside = async (ctx, m, x, side, off = m.userData.d / 2 + 0.22) => {
        const at = routerToLocal(def, m, x, side * off), to = routerToLocal(def, m, x, 0);
        await ctx.walk(at.x, at.z);
        ctx.face(to.x, to.z);
        await turned(ctx);
      };
      const leanTo = routerLean;
      const still = () => { if (typeof indoorTrip !== 'undefined') indoorTrip.pose = null; };
      // which side across the bed his left arm (keloLeftArm) is on when he faces it from the loading end (+z or -z of the
      // frame). The body's own x: keloLeftArm hangs at -x, which is on the right of the way he faces (+z); with the two
      // taken the other way round his arms crossed and stopped 17-27 cm short (live, 2026-12-21)
      const leftZ = m => -routerBed(m).side;
      // both hands on an edge across x = ex(), 0.2 m either side of z = ez() (frame)
      const edgeHands = (m, ex, ez, y, apart = 0.2) => {
        const F = m.userData.frame || m, L = V(), R = V(), lz = leftZ(m) * apart;
        return () => ({ l: F.localToWorld(L.set(ex(), y, ez() + lz)), r: F.localToWorld(R.set(ex(), y, ez() - lz)) });
      };
      // The sheet from where the forklift run left it to the datum: he stands at the loading end, his hands on its back
      // edge, and pushes it along the bed until that edge is flush with the bed's end
      const squareSheet = async (ctx, m) => {
        const u = m.userData, s = routerBed(m).side, x1 = routerSheetX(m);
        let x0 = u.sheet.position.x;
        u.sheetLoad = null;
        const y = u.bedTop + ROUTER_SHEET.t;
        // Loaded across the long side (the P/D beside it, routerBed front): first in from that side, his hands on the
        // near long edge, in strokes of 15 cm until it is centred across the bed, each stroke taking it along the bed too:
        // up to 2 cm short of the datum (from the loading end its edge is out of his reach before that)
        const fr = routerBed(m).front;
        if (fr && Math.abs(u.sheet.position.z) >= 0.003) {
          const za0 = u.sheet.position.z, xs = x1 - s * 0.02, nz0 = Math.abs(xs - x0);
          const near = () => u.sheet.position.z + fr * ROUTER_SHEET.w / 2;
          // (as far across as his arms go over the rail; the rest of it from the loading end, below: pushed all the way from here he lay with his chest in the rail)
          const rail = fr * routerSideZ(m, fr), zEnd = Math.sign(za0) * Math.min(Math.abs(za0), u.sideZ ? Math.max(0, rail - ROUTER_SLIDE_IN - ROUTER_SHEET.w / 2) : 0), nz = Math.max(1, Math.ceil(Math.max(Math.abs(za0 - zEnd), nz0) / 0.15));
          for (let i = 0; i < nz; i++) {
            const za = za0 + (zEnd - za0) * i / nz, zb = za0 + (zEnd - za0) * (i + 1) / nz, xa = x0 + (xs - x0) * i / nz, xb = x0 + (xs - x0) * (i + 1) / nz;
            await beside(ctx, m, u.sheet.position.x, fr, Math.max(u.d / 2 + 0.22, rail + ROUTER_CLAMP_STAND));
            const L = V(), R = V(), F = u.frame || m;
            // (keloLeftArm's side: +x as he faces in from +z, -x from -z, as leftZ)
            const grip = () => ({ l: F.localToWorld(L.set(u.sheet.position.x + fr * 0.2, y, near())), r: F.localToWorld(R.set(u.sheet.position.x - fr * 0.2, y, near())) });
            hands(grip);
            leanTo(() => { const g = grip(); return g.l.clone().add(g.r).multiplyScalar(0.5); });
            await on(ctx);
            await machineStep(C(ctx), 'Sliding the sheet across onto the bed', 1100, k => {
              const e = k * k * (3 - 2 * k);
              u.sheet.position.z = za + (zb - za) * e;
              u.sheet.position.x = xa + (xb - xa) * e;
            }, i === nz - 1 && !zEnd ? 'Across the bed, square to the rails.' : null);
            free(); still();
          }
          u.sheet.position.z = zEnd;
          x0 = u.sheet.position.x;
        }
        const z0 = u.sheet.position.z;
        if (Math.hypot(x1 - x0, z0) < 0.003) return;
        const edge = () => u.sheet.position.x + s * ROUTER_SHEET.l / 2;
        // In strokes of at most 15 cm: his middle 0.3 m off the back edge (never nearer the frame than 0.22 m), his hands
        // on it, a push; then his hands off, a step after it, and the next push. The sheet moves only with his hands on it.
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(z0)) / 0.15));
        for (let i = 0; i < n; i++) {
          const xa = x0 + (x1 - x0) * i / n, xb = x0 + (x1 - x0) * (i + 1) / n, za = z0 * (1 - i / n), zb = z0 * (1 - (i + 1) / n);
          await atEnd(ctx, m, za, Math.max(0.22, s * (edge() - routerFaceX(m)) + 0.3));
          const grip = edgeHands(m, edge, () => u.sheet.position.z, y);
          hands(grip);
          leanTo(() => { const g = grip(); return g.l.clone().add(g.r).multiplyScalar(0.5); });
          await on(ctx);
          await machineStep(C(ctx), 'Squaring the sheet up against the end of the bed', 1100, k => {
            const e = k * k * (3 - 2 * k);
            u.sheet.position.x = xa + (xb - xa) * e;
            u.sheet.position.z = za + (zb - za) * e;
          }, i === n - 1 ? 'Back edge flush with the end of the bed, square to the rails.' : null);
          free(); still();
        }
        u.sheet.position.set(x1, u.sheet.position.y, 0);
        free(); still();
      };
      // the shop vacuum's wand (cordless): hung on the frame's loading end (routerTools)
      const wandOf = m => routerTools(m).wand;
      const wandPark = (m, w) => { const F = m.userData.frame || m, p = w.userData.park; F.attach(w); w.position.set(p.x, p.y, p.z); w.rotation.set(0, 0, 0); };
      // The wand held for its nozzle at n (frame), he facing the bed across it (side: the side he stands on): keloRightHand
      // in front of its own shoulder, nearer him for the near rows (the tube slides back past that side of him),
      // the left just ahead of it, the tube on from there down to the nozzle. w.userData.grip: how far along the tube
      const wandPose = (m, w, n, side) => {
        const u = m.userData, F = u.frame || m, k = F.worldToLocal(keloGroup.position.clone()), top = u.bedTop + ROUTER_SHEET.t;
        const nf = Math.abs(n.z - k.z), nr = (k.x - n.x) * side;
        const gr = Math.max(0.09, Math.min(0.24, 0.16 + 0.2 * nr)), gf = Math.max(0.15, Math.min(0.37, 0.15 + (nf - 0.55) * 0.36));
        const g = new THREE.Vector3(k.x - gr * side, top + 0.17, k.z - gf * side), to = new THREE.Vector3(n.x, top + 0.01, n.z);
        const len = g.distanceTo(to), grip = Math.max(0.02, ROUTER_WAND - len);
        w.userData.grip = grip;
        w.position.copy(g).addScaledVector(to.clone().sub(g).normalize(), -grip);
        w.lookAt(F.localToWorld(to));
      };
      const wandHands = w => { const L = V(), R = V(); return () => ({ r: w.localToWorld(R.set(0, 0, w.userData.grip)), l: w.localToWorld(L.set(0, 0, w.userData.grip + 0.09)) }); };
      // He takes the wand off its hook, and at each place beside the bed sweeps it over the sheet's near half,
      // the chips going as the nozzle passes over them; then it goes back on its hook
      const vacuumBed = async (ctx, m) => {
        const u = m.userData, F = u.frame || m;
        if (!u.chips || !u.chips.some(l => l && l.length)) return;
        const w = wandOf(m), sx = routerSheetX(m);
        const hook = async () => {
          await atEnd(ctx, m, w.userData.park.z + 0.1);
          const R = V(), at = () => w.localToWorld(R.set(0, 0, 0.1));
          hands(() => ({ r: at(), l: null }));
          leanTo(at);
          await on(ctx);
          free(); still();
        };
        await hook();
        if (typeof keloRightHand !== 'undefined' && keloRightHand) keloRightHand.attach(w);
        ctx.say('Vacuuming the chips', 'The cordless vacuum off its hooks: every chip off the sheet before anything is lifted.');
        for (const side of [1, -1]) {
          for (const xi of [-0.8, 0, 0.8]) {
            await beside(ctx, m, sx + xi, side);
            F.attach(w);
            const k0 = F.worldToLocal(keloGroup.position.clone());
            // (rows from the sheet's near side edge inward, as far as the wand reaches, there and back along x)
            const rows = [];
            for (let z = side * (ROUTER_SHEET.w / 2 - 0.04); side * z > -0.1 && Math.abs(k0.z - z) < 1.18; z -= side * 0.14) rows.push(z);
            const n = { x: sx + xi - 0.38, z: rows[0] || 0 };
            wandPose(m, w, n, side);
            hands(wandHands(w));
            leanTo(() => w.localToWorld(V().set(0, 0, w.userData.grip + 0.06)));
            await on(ctx);
            await machineStep(C(ctx), 'Vacuuming the chips off the sheet', 700 * Math.max(1, rows.length), k => {
              const f = k * rows.length, i = Math.min(rows.length - 1, Math.floor(f)), uu = f - i;
              n.x = sx + xi + (i % 2 ? 0.38 - 0.76 * uu : -0.38 + 0.76 * uu);
              n.z = rows[i] + (rows[i + 1] !== undefined && uu > 0.85 ? (rows[i + 1] - rows[i]) * (uu - 0.85) / 0.15 : 0);
              wandPose(m, w, n, side);
              routerChipsClear(m, n, 0.09);
            });
            free(); still();
            if (typeof keloRightHand !== 'undefined' && keloRightHand) keloRightHand.attach(w);
          }
        }
        routerChipsClear(m);
        await atEnd(ctx, m, w.userData.park.z + 0.1);
        F.attach(w);
        wandPark(m, w);
        await hook();
      };
      // The pallet standing at the router's P/D (the forklift run set it back there), or null
      const palletAt = m => {
        const pd = typeof wsHeavyPD === 'function' ? wsHeavyPD(key) : null;
        if (!pd || typeof northBuildingToWorld !== 'function' || typeof scene === 'undefined') return null;
        const w = northBuildingToWorld(pd.x, pd.z);
        return { pd, w, pallet: scene.children.find(o => o && o.userData && o.userData.isPallet && Math.hypot(o.position.x - w.x, o.position.z - w.z) < 0.6) || null };
      };
      // The cut sheet as its pieces: the part (with its grooves) and the skeleton round it (four strips)
      const splitSheet = m => {
        const u = m.userData, F = u.frame || m, pc = routerPieces(sign, mdf), x0 = routerPartX(m, sign), sx = routerSheetX(m);
        const mat = mdf ? 'mdf' : 'ply', y = u.bedTop, t = ROUTER_SHEET.t, L = ROUTER_SHEET.l / 2, W = ROUTER_SHEET.w / 2;
        const px0 = x0 + pc.part.x - pc.part.l / 2, px1 = x0 + pc.part.x + pc.part.l / 2, pz0 = pc.part.z - pc.part.w / 2, pz1 = pc.part.z + pc.part.w / 2;
        const part = mmBox(F, pc.part.l, t, pc.part.w, mat, (px0 + px1) / 2, y, (pz0 + pz1) / 2);
        (u.grooves || []).forEach(g => g && part.attach(g));
        u.grooves = [];
        const skel = new THREE.Group();
        F.add(skel);
        const strip = (a, b, c, d) => { if (b - a > 1e-3 && d - c > 1e-3) mmBox(skel, b - a, t, d - c, mat, (a + b) / 2, y, (c + d) / 2); };
        strip(sx - L, px0, -W, W); strip(px1, sx + L, -W, W); strip(px0, px1, -W, pz0); strip(px0, px1, pz1, W);
        if (u.sheet) { F.remove(u.sheet); u.sheet = null; }
        u.pieces = [part, skel];
        return { part, skel, px0, px1, kg: pc };
      };
      // One piece lifted off at the loading end (his hands on its near edge) and set on the pallet at the P/D
      // (onto the floor there when there is none), stacked at height `up` (metres) on its deck
      const liftOff = async (ctx, m, piece, nearX, what, kg, up) => {
        const u = m.userData, F = u.frame || m, y = u.bedTop + ROUTER_SHEET.t;
        await atEnd(ctx, m, 0);
        const grip = edgeHands(m, nearX, () => 0, y);
        hands(grip);
        leanTo(() => { const g = grip(); return g.l.clone().add(g.r).multiplyScalar(0.5); });
        await on(ctx);
        await machineStep(C(ctx), `Lifting the ${what} off the bed`, 900, null, `The ${what}: about ${Math.round(kg)} kg, one lift.`);
        // (he keeps leaning over the edge and his hands stay on it until the piece is in them: let go of first, they were
        // 54-80 cm off it as it left the bed)
        const g0 = grip(), held = { l: g0.l.clone(), r: g0.r.clone() }, at0 = held.l.clone().add(held.r).multiplyScalar(0.5);
        let up1 = false;
        hands(() => { up1 = up1 || Boolean(typeof keloHand !== 'undefined' && keloHand.up && keloHand.up.attached); return up1 ? null : held; });
        leanTo(() => at0);
        const took = typeof garageTake === 'function' ? await garageTake(piece.clone(true), piece, null, { turned: true, bent: true }) : false;
        free();
        still();
        if (!took) piece.visible = false;
        // (onto the pallet's deck at the P/D: he stands beside it, its middle in front of him)
        const at = palletAt(m), pal = at && at.pallet;
        const deck = pal ? pal.localToWorld(V().set(0, typeof FL_PALLET_DECK === 'number' ? FL_PALLET_DECK : 0.15, 0)) : at ? V().set(at.w.x, keloGroup.position.y, at.w.z) : null;
        if (deck) {
          const dl = F.worldToLocal(deck.clone()), s = routerBed(m).side;
          const st = routerToLocal(def, m, dl.x, dl.z + 0.9), to = routerToLocal(def, m, dl.x, dl.z);
          await ctx.walk(st.x, st.z);
          ctx.face(to.x, to.z);
          await turned(ctx);
          // (where it lies: its middle over the deck's, the same way round as on the bed, `up` above the deck)
          const wq = piece.getWorldQuaternion(new THREE.Quaternion());
          const c = new THREE.Box3().setFromObject(piece).getCenter(V()), p0 = piece.getWorldPosition(V());
          const off = p0.sub(c);
          (pal || scene).attach(piece);
          piece.position.copy((pal || scene).worldToLocal(deck.clone().add(off).add(V().set(0, (up + ROUTER_SHEET.t / 2) * 1.6, 0))));
          piece.quaternion.copy(wq);
          if (pal) piece.quaternion.premultiply(pal.getWorldQuaternion(new THREE.Quaternion()).invert());
          void s;
        }
        piece.visible = false;
        if (took && typeof garageSetDown === 'function') await garageSetDown(piece); else piece.visible = true;
        return Boolean(deck);
      };
      const piecesOff = async (ctx, m) => {
        const u = m.userData, s = routerBed(m).side, sx = routerSheetX(m);
        if (!u.sheet) return;
        const p = splitSheet(m);
        const what = String(wsWhat(name)).replace(/^(an?|the)\s+/i, '');
        ctx.say('Lifting the parts off', `The ${what} first, then the skeleton round it: each onto the pallet at the P/D.`);
        const a = await liftOff(ctx, m, p.part, () => (s > 0 ? p.px1 : p.px0) - s * 0.015, what, p.kg.partKg, 0);
        const b = await liftOff(ctx, m, p.skel, () => sx + s * (ROUTER_SHEET.l / 2 - 0.025), 'skeleton', p.kg.skeletonKg, ROUTER_SHEET.t);
        // (on the pallet now, they go with it; set down where they were, they go when the router is cleared)
        u.pieces = [a ? null : p.part, b ? null : p.skel].filter(Boolean);
        u.onPallet = [a && p.part, b && p.skel].filter(Boolean);
      };
      // At the control pendant on the frame's loading end: his hands on its key shelf (keys(k): how far each is off it, a
      // key press at a time), for the toolpaths, homing and starting the cut
      const atPendant = async (ctx, m) => {
        const F = m.userData.frame || m, p = m.userData.pendant;
        const pt = (x, y, z, v) => p.localToWorld(v.set(x, y, z));
        const a = F.worldToLocal(pt(0, 0, 0.42, V())), b = F.worldToLocal(pt(0, 0, 0, V()));
        const at = routerToLocal(def, m, a.x, a.z), to = routerToLocal(def, m, b.x, b.z);
        await ctx.walk(at.x, at.z);
        ctx.face(to.x, to.z);
        await turned(ctx);
        const L = V(), R = V(), ran = keloClock(), tap = q => 0.012 * Math.max(0, Math.sin(ran() / 1000 * 6 + q));
        // (on the keys; the AltMill has none: one hand holds its touch screen by the edge, the other taps it)
        if (key === 'altmill') hands(() => ({ l: pt(0.13, 1.06, 0.06, L), r: pt(-0.02, 1.07, 0.12 - tap(0), R) }));
        else hands(() => ({ l: pt(0.08, 0.935 + tap(0), 0.08, L), r: pt(-0.08, 0.935 + tap(Math.PI), 0.08, R) }));
        await on(ctx);
      };
      // the sanding block along the part's near edge (rub back and forth), his left hand holding the part down beside it
      const sandEdge = async (ctx, m, ms, say) => {
        const u = m.userData, F = u.frame || m, b = routerTools(m).sander, pk = b.userData.park, s = routerBed(m).side;
        const pc = routerPieces(sign, mdf).part, top = u.bedTop + ROUTER_SHEET.t, x = routerPartX(m, sign) + pc.x + s * pc.l / 2, half = Math.max(0.05, Math.min(0.2, pc.w / 2 - 0.08));
        const R = V(), L = V(), at = () => b.getWorldPosition(R);
        const take = async () => { hands(() => ({ r: at(), l: null })); leanTo(at); await on(ctx); };
        await atEnd(ctx, m, 0);
        await take();
        const z0 = pk.z, right = -leftZ(m);
        // (lifted from its place over to the edge, his hand on it)
        const go = async (a, c) => ctx.animate(900, k => { const e = k * k * (3 - 2 * k); b.position.set(a.x + (c.x - a.x) * e, a.y + (c.y - a.y) * e + 0.05 * Math.sin(Math.PI * k), a.z + (c.z - a.z) * e); });
        const start = { x: x - s * 0.03, y: top, z: pc.z + right * half * 0.5 };
        await go({ x: pk.x, y: pk.y, z: z0 }, start);
        hands(() => ({ r: at(), l: F.localToWorld(L.set(x - s * 0.05, top + 0.01, pc.z - right * half)) }));
        await on(ctx);
        await machineStep(C(ctx), 'Sanding the edges', ms, k => { b.position.z = start.z + right * half * 0.5 * Math.sin(k * ms / 1000 * 4) * Math.min(1, 8 * k, 8 * (1 - k)); }, say);
        hands(() => ({ r: at(), l: null }));
        await go({ ...start }, { x: pk.x, y: pk.y, z: z0 });
        free(); still();
      };
      let collected = false;
      const stopCut = m => {
        const u = m.userData;
        if (u.runLoop && u.runLoop !== true) clearTimeout(u.runLoop);
        u.runLoop = null;
        routerSheetShow(m, mdf);
        routerCutAt(m, def, sign, mdf, 1, 0);
        wsClearSpray(u.frame || m);
      };
      // the gantry run back to its resting place, off the sheet
      const parkHead = (ctx, m, title) => {
        const u = m.userData, a = { x: u.gantry.position.x, z: u.carriage.position.z }, x1 = routerParkX(u);
        return machineStep(C(ctx), title || 'Sending the gantry to the back', 1800, k => { const e = k * k * (3 - 2 * k); routerHead(u, a.x + (x1 - a.x) * e, a.z * (1 - e), 0); }, 'Spindle stopped, dust collector off.');
      };
      const plan = {
        title: `Routing ${wsWhat(name)}`, product: name,
        speech: `Clamps, bits, a flat sheet. Router day!`,
        stops: [{
          key, act: async ctx => {
            const m = ctx.model, u = m.userData, F = u.frame || m, t0 = Date.now();   // (F: the router's own frame, metres)
            // (the sheet is on the bed already when the forklift run brought it (visit, below): kept)
            const onBed = u.sheet && u.sheetLoad;
            if (!onBed) routerClear(m);
            u.cutPts = routerPath(def, sign, m);
            routerTools(m);
            await atPendant(ctx, m);
            await writeCam(C(ctx), def, name, u.cutPts);
            free();
            // the sheet squared up: pushed by its back edge along the bed until it is centred on it
            if (onBed) { await squareSheet(ctx, m); if (routerBedNoted(key)) routerBedNote(key, m, mdf); }
            routerSheetShow(m, mdf, false);
            useWorkshopSupply(mdf ? 'mdf' : 'plywood', 1, `${def.short} job`);
            routerBedUsed(key);
            if (def.vacuum) await machineStep(ctx, 'Sheet on the vacuum table, pump on', 1600, null, 'The vacuum pump pulls it down flat. No clamps in the way.');
            else {
              // (shown back on their parking spots first: he moves them one at a time)
              u.clamps && u.clamps.forEach(c => { const p = c.userData.park; c.position.set(p.x, p.y, p.z); c.rotation.y = Math.PI / 2; });
              await clampsByHand(ctx, m, true);
            }
            const bit = sign ? 'vbit' : 'compBit';
            // (where the bit is fitted: as near his side of the bed as the spindle goes, 0.3 m in from the frame's edge, and
            // where it is zeroed: over the sheet's near edge)
            const bitSide = routerBed(m).front || 1, bitX = routerSheetX(m) + 0.3, bitZ = Math.min(u.travel.z, u.d / 2 - 0.3), zeroZ = Math.min(u.travel.z, ROUTER_SHEET.w / 2 - 0.04);
            // (the set-up comes to CNC_JOB_MIN.setup: homing takes what is left of it, less the bit, the zero and the
            // dust collector after it, about 12 s)
            await atPendant(ctx, m);
            await machineStep(C(ctx), 'Homing the machine', Math.max(2400, cncFill(CNC_JOB_MIN.setup, t0, 0) - 12000), k => {
              // (off its resting place to the far corner's switches, then the spindle brought to him)
              const e = Math.min(1, k * 2), g = Math.max(0, k * 2 - 1), px = routerParkX(u), q = g * g * (3 - 2 * g);
              routerHead(u, px - 0.06 * Math.sin(Math.PI * e) + (bitX - px) * q, u.travel.z * Math.sin(Math.PI * e) * -bitSide + bitSide * bitZ * q, 0);
            }, 'Homing: every axis finds its switch.');
            free();
            // the bit in its collet, by hand, at the bed's near side; then from the pendant down onto the touch plate
            const col = V(), collet = () => u.bit.localToWorld(col.set(0, 0.05, 0));
            await beside(ctx, m, bitX + 0.26, bitSide);
            hands(() => ({ r: collet(), l: null }));
            leanTo(collet);
            await on(ctx);
            await machineStep(C(ctx), `Fitting the ${sign ? 'V-bit' : 'compression bit'}`, 1500, null);
            free(); still();
            await atPendant(ctx, m);
            await machineStep(C(ctx), 'Zeroing the bit on the touch plate', 1800, k => {
              const e = Math.min(1, k * 2), g = e * e * (3 - 2 * e);
              routerHead(u, bitX, bitSide * (bitZ + (zeroZ - bitZ) * g), 0.075 * Math.max(0, Math.sin((k * 2 - 1) * Math.PI)));
            });
            await machineStep(C(ctx), 'Switching the dust collector on', 900, null, 'Dust collector on, hose on the dust shoe.');
            const h0 = { x: u.gantry.position.x, z: u.carriage.position.z };
            await machineStep(C(ctx), 'Starting the cut', 1800, k => { const e = k * k * (3 - 2 * k), c = u.cutPts[0]; routerHead(u, h0.x + (c.x - h0.x) * e, h0.z + (c.z - h0.z) * e, 0); });
            await machineStep(C(ctx), `Routing ${wsWhat(name)}`, 9000, (k, t) => {
              if (routerCutAt(m, def, sign, mdf, k, t)) wsSpray(F, WS_SPRAY_A.set(u.gantry.position.x + 0.2, u.bedTop + 0.06, u.carriage.position.z), { color: mdf ? 0xa47f55 : 0xe8cfa0, rate: 2, speed: 0.5, up: 1.2, size: 0.012, gravity: 2.5, floor: u.bedTop + 0.04, life: 0.7 });
            });
            wsClearSpray(F);
            free();
            // (left cutting by itself: it goes on while he is away; he comes back for it)
            if (wsCycleRun && wsCycleRun.leave) { routerRunning(m, def, wsCycleRun.rec || { alone: false }, sign, mdf); return true; }
            routerPark(u);
            return true;
          }
        }, {
          // collected (or cut while he stayed): spindle off, unclamped, the part sanded and lifted off
          key, act: async ctx => {
            const m = ctx.model, u = m.userData, t0 = Date.now();
            routerTools(m);
            if (!collected) { stopCut(m); await parkHead(ctx, m); }
            if (!def.vacuum) await clampsByHand(ctx, m, false);
            else await machineStep(C(ctx), 'Vacuum table off', 900, null);
            // the chips off the sheet with the shop vacuum's wand, then the part and the skeleton lifted off
            await vacuumBed(ctx, m);
            // (the unload comes to CNC_JOB_MIN.unload: the sanding takes what is left of it, the lifting off after it)
            await sandEdge(ctx, m, Math.max(1600, cncFill(CNC_JOB_MIN.unload, t0, 1600) - 12000), sign ? 'Clean letters. A little sanding and it is a real sign.' : 'Tabs cut, edges sanded smooth.');
            await piecesOff(ctx, m);
            routerClear(m);
            return true;
          }
        }],
        // (collecting it: the cut stopped, the dust collector off; js/machines.js wsCollectCycle, then the unload stop)
        collect: async (ctx, title) => {
          stopCut(ctx.model);
          collected = true;
          await atPendant(ctx, ctx.model);
          await parkHead(ctx, ctx.model, title);
          free();
        },
        cleanup: async () => { free(); still(); },
        finish: () => { addMadeThing(name, def.short, { emoji: '🪵' }); machineSkill(key, 6); }
      };
      // The full sheet onto the bed by the forklift (js/forklift.js forkliftSheetToBed: from its pallet at the P/D,
      // raised level with the bed, slid across by him), once the stock is up at the P/D: js/machines.js runMachineJob
      // awaits plan.afterLift after the supply delivery and before the job's trip (a trip can't start inside another).
      // false: the job does not start. The heavy part goes onto the pallet at the P/D at the end, as for any job.
      const pd = typeof wsHeavyPD === 'function' ? wsHeavyPD(key) : null;
      if (pd && typeof forkliftSheetToBed === 'function') {
        // (after a reload: the sheet this job has used lies on the bed, js/machines.js runMachineJob)
        plan.goOn = spent => {
          const m = spent.has(mdf ? 'mdf' : 'plywood') && typeof workshopModel === 'function' ? workshopModel(key) : null, w = workshopState();
          if (!m) return false;
          if (!routerBedNoted(key)) { if (!w.bedSheets || typeof w.bedSheets !== 'object') w.bedSheets = {}; w.bedSheets[key] = { mdf: Boolean(mdf), x: 0, z: 0 }; }
          return routerBedRestore(key, m);
        };
        plan.afterLift = async () => {
          const m = typeof workshopModel === 'function' ? workshopModel(key) : null;
          if (!m) return false;
          const u = m.userData, was = routerBedNoted(key);
          // (left on the bed by a job that was stopped before the cut: there already, no forklift)
          if (was && was.mdf === mdf && routerBedRestore(key, m)) return true;
          routerClear(m);
          routerBedUsed(key);
          u.sheetLoad = null;
          const sup = typeof WORKSHOP_SUPPLIES !== 'undefined' && WORKSHOP_SUPPLIES[mdf ? 'mdf' : 'plywood'];
          const sheet = (sup && sup.sheet) || { material: mdf ? 'mdf' : 'plywood' };
          const ok = await forkliftSheetToBed(pd.key, u.bedTop, { what: mdf ? 'MDF sheet' : 'plywood sheet', sheet, onBed: s => { const on = routerSheetFromForklift(m, s); if (on) { routerBedNote(key, m, mdf); if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); } return on; } });
          if (!ok || !u.sheetLoad) {
            if (typeof state !== 'undefined') state.speechBubble = `The ${mdf ? 'MDF' : 'plywood'} sheet is still on its pallet at P/D ${pd.key}: the forklift could not load it onto the ${def.short}. The job waits.`;
            return false;
          }
          return true;
        };
      }
      return plan;
    }

function routerDef(spec) {
      const workholding = spec.vacuum ? ['vacuumPump', 'spoilboard'] : ['clamps', 'spoilboard'];
      return registerWorkshopMachine({
        kind: 'cnc', floor: 1, emoji: '🪚', teaches: ['dust'],
        wiki: spec.wiki || ['CNC router'],
        learned: spec.learned || 'A CNC router moves a fast spindle over a sheet on a gantry. You draw the part, write toolpaths in CAM (G-code), hold the sheet down, home the machine and zero the bit, and run the dust collector while it cuts.',
        needsFor: job => {
          const sign = /sign|letter|name|plaque|carv/i.test(job.make || '') || (!job.make && spec.signs);
          const mdf = /\bmdf\b|cabinet door/i.test(job.make || '') || spec.stock === 'mdf';
          return [mdf ? 'mdf' : 'plywood', sign ? 'vbit' : 'compBit', ...workholding, 'dustHose', 'safetyGlasses', 'earDefenders'];
        },
        plan(job) { return routerPlan(this, job); },
        // (a cut left running by itself, after a reload: the sheet on the bed and the gantry going on with it)
        onBuilt(m) {
          // (or a hands-on cut half done in a save from an older build: the sheet stays on the bed for him to finish)
          const w = typeof workshopState === 'function' ? workshopState() : null;
          const rec = haasCycleRec(spec.key) || (w && Array.isArray(w.cycles) ? w.cycles.find(c => c && c.key === spec.key && !c.alone) : null) || null, job = (rec && rec.job) || {};
          // (the gantry at its resting place, the wand and the sanding block in theirs, from the start)
          routerPark(m.userData);
          routerTools(m);
          if (!rec) { routerBedRestore(spec.key, m); return; }
          const sign = /sign|letter|name|plaque|carv/i.test(job.make || '') || (!job.make && spec.signs);
          const mdf = /\bmdf\b|cabinet door/i.test(job.make || '') || spec.stock === 'mdf';
          routerRunning(m, this, rec, sign, mdf);
        },
        ...spec
      });
    }

const ROUTER_LEFT_X = -2.15, ROUTER_RIGHT_X = 2.6;
// The routers at real size (coordinator, 2026-12-21). cncRouterModel draws in metres; each router is built for
// its real footprint (WORKSHOP_MACHINES[key].size, units, from js/workshopnorth.js NORTH_ROWS) and drawn at
// 1.6 units a metre, the same in every direction: its long side (the gantry's travel, x of the model) along the
// footprint's long side, the bed 0.88 m up (4x8 routers: about 0.85-0.9 m), the frame the footprint's size (the
// control cabinet under the table at the far end from the aisle, the pendant on the frame at the loading end). Nothing is stretched: the frame inside (userData.frame, metres) is what the jobs work in.
const ROUTER_U = 1.6, ROUTER_BED_M = 0.88;
function routerModelReal(key, spec) {
      const def = WORKSHOP_MACHINES[key], U = ROUTER_U;
      const size = def && def.size ? def.size : { w: spec.w * U, d: spec.d * U };
      const alongZ = size.d > size.w, L = Math.max(size.w, size.d) / U, S = Math.min(size.w, size.d) / U;
      const opts = { ...spec, legH: ROUTER_BED_M - 0.1, cabinetEnd: -1, compact: true };
      // (what sticks out past the frame, the cabinet, the pendant and the cable trough, is the same at any size)
      const box = new THREE.Box3(), v = new THREE.Vector3();
      const probe = cncRouterModel({ ...opts, w: 2.5, d: 1.6 });
      probe.updateMatrixWorld(true);
      box.setFromObject(probe).getSize(v);
      // (and its height: the gantry stands as tall as the published height, from 1.5 m up; a lower figure is the
      // machine without its stand, js/workshopnorth.js NORTH_ROWS: the AltMill's 0.975 m, drawn on a stand)
      const H = size.h / U, plate0 = spec.heavy ? 0.75 : 0.66;
      if (def && def.size && H >= 1.5) opts.plateH = Math.max(0.5, Math.min(1.3, plate0 + H - v.y));
      const inner = cncRouterModel({ ...opts, w: L - (v.x - 2.5), d: S - (v.z - 1.6) });
      inner.updateMatrixWorld(true);
      box.setFromObject(inner);
      const c = box.getCenter(new THREE.Vector3());
      inner.scale.setScalar(U);
      inner.rotation.y = alongZ ? -Math.PI / 2 : 0;
      // (centred on the footprint: the frame's own origin stays where the gantry's travel is centred)
      c.y = 0;
      inner.position.copy(c.multiplyScalar(-U).applyAxisAngle(new THREE.Vector3(0, 1, 0), inner.rotation.y));
      const g = new THREE.Group();
      g.add(inner);
      g.name = spec.name || key;
      // (its height as drawn, so the building's fit-to-footprint leaves the scale at 1.6 every way)
      if (def && def.size) def.size.h = Math.round((box.max.y - box.min.y) * U * 1000) / 1000;
      // (a published work area, metres: the gantry's travels are that, not the frame's whole bed)
      if (spec.work && inner.userData.travel) Object.assign(inner.userData.travel, { x: spec.work.x / 2, z: spec.work.z / 2 });
      Object.assign(g.userData, inner.userData, { frame: inner, machineModel: spec.name || key, realU: U, vacuum: Boolean(spec.vacuum) });
      return g;
    }
routerDef({
  key: 'avid4896', name: 'Avid CNC PRO4896', short: 'Avid PRO4896', at: { x: ROUTER_LEFT_X, z: -4.3, ry: 0 }, size: { w: 2.5, h: 1.5, d: 1.6 }, color: 0x22272e,
  stand: { x: -0.45, z: -4.3 }, skill: 'Running the Avid PRO4896', prefix: 'Avid-routed', signs: true,
  model: () => routerModelReal('avid4896', { name: 'avid4896', w: 2.5, d: 1.6, frame: 'black', gantryMat: 'dark', accent: 'steel', work: { x: 2.438, z: 1.219 } }),   // (work area 48 x 96 in, avidcnc.com)
  wiki: ['CNC router', 'Computer-aided manufacturing'], words: [/avid|pro ?4896|4896/i],
  products: ['An Avid-routed plywood sign', 'An Avid-routed plywood go-kart seat back'], makes: [/sign|seat back|plaque/]
});
routerDef({
  key: 'avid60120', name: 'Avid CNC PRO60120', short: 'Avid PRO60120', at: { x: ROUTER_RIGHT_X, z: -4.3, ry: Math.PI }, size: { w: 2.9, h: 1.5, d: 1.85 }, color: 0x22272e,
  stand: { x: 0.75, z: -4.3 }, skill: 'Running the Avid PRO60120', prefix: 'Avid-routed',
  model: () => routerModelReal('avid60120', { name: 'avid60120', w: 2.9, d: 1.85, frame: 'black', gantryMat: 'dark', accent: 'steel' }),
  wiki: ['CNC router'], words: [/60120|avid pro ?60|big avid/i],
  products: ['An Avid-routed plywood workbench top', 'An Avid-routed plywood kayak rack'], makes: [/workbench|kayak|table top/]
});
routerDef({
  key: 'altmill', name: 'Sienci AltMill 4x8', short: 'AltMill', at: { x: ROUTER_LEFT_X, z: -1.9, ry: 0 }, size: { w: 2.5, h: 1.5, d: 1.6 }, color: 0x2fb04a,
  stand: { x: -0.45, z: -1.9 }, skill: 'Running the AltMill', prefix: 'AltMill-routed', stock: 'mdf',
  model: () => routerModelReal('altmill', { name: 'altmill', w: 2.5, d: 1.6, frame: 'alu', gantryMat: 'blackAnod', accent: 'anthracite' }),
  wiki: ['CNC router'], words: [/altmill|sienci/i],
  products: ['An AltMill-routed MDF cabinet door', 'An AltMill-routed MDF speaker baffle'], makes: [/cabinet door|baffle|door/]
});
routerDef({
  key: 'shopsaber', name: 'ShopSaber IS 510', short: 'ShopSaber', at: { x: ROUTER_RIGHT_X, z: -1.9, ry: Math.PI }, size: { w: 2.7, h: 1.6, d: 1.7 }, color: 0x334155,
  stand: { x: 0.75, z: -1.9 }, skill: 'Running the ShopSaber', prefix: 'ShopSaber-routed', vacuum: true,
  model: () => routerModelReal('shopsaber', { name: 'shopsaber', w: 2.7, d: 1.7, frame: 'anthracite', gantryMat: 'lightGrey', accent: 'steel', heavy: true, vacuum: true }),
  wiki: ['CNC router', 'Vacuum table'], words: [/shopsaber|shop saber|is ?510/i],
  learned: 'The ShopSaber IS 510 is a heavy welded-steel router for full 5x10 sheets. A vacuum table holds the sheet flat through a spoilboard, a compression bit leaves clean top and bottom edges, and the dust collector clears the chips.',
  products: ['A ShopSaber-routed plywood shelving set', 'A ShopSaber-routed plywood go-kart floor pan'], makes: [/shel(f|ving)|floor pan/]
});
routerDef({
  key: 'laguna', name: 'Laguna SmartShop', short: 'Laguna SmartShop', at: { x: ROUTER_LEFT_X, z: 0.45, ry: 0 }, size: { w: 2.6, h: 1.6, d: 1.7 }, color: 0xeef0f2,
  stand: { x: -0.45, z: 0.45 }, skill: 'Running the Laguna SmartShop', prefix: 'Laguna-routed', vacuum: true,
  model: () => routerModelReal('laguna', { name: 'laguna', w: 2.6, d: 1.7, frame: 'lightGrey', gantryMat: 'anthracite', accent: 'steel', heavy: true, atc: true, vacuum: true }),
  wiki: ['CNC router', 'Automatic tool changer'], words: [/laguna|smartshop|smart shop/i],
  learned: 'The Laguna SmartShop is an industrial router for cabinets and signs: an automatic tool changer swaps bits between operations, a vacuum table holds the sheets, and a dust collector keeps the shop clean.',
  products: ['A Laguna-routed plywood cabinet carcass', 'A Laguna-routed plywood shop sign'], makes: [/cabinet|carcass|shop sign/]
});
registerWorkshopMachine({
  key: 'dust', name: 'Dust collector', short: 'dust collector', kind: 'post', floor: 1, at: { x: 0.3, z: -6.85, ry: 0 }, size: { w: 0.55, h: 1.5, d: 0.8 },
  learnAs: 'dust', skill: 'Dust collection', model: dustCollectorModel
});

// --- Haas vertical machining centres ----------------------------------------------------------------
// The spindle traces the part over the vise, coolant floods the cut and chips fly; doors shut first.
async function haasCycle(ctx, u, title, ms, name) {
      const m = ctx.model;
      const w = u.w - 0.6;
      // Close the doors (he out of their way first: they shut through his head, 12 cm)
      if (ctx.walk && ctx.def && ctx.def.at) { const r = ctx.def.at.ry || 0, f = u.d / 2 + 0.12 + HAAS_CLEAR; await ctx.walk(ctx.def.at.x + Math.sin(r) * f, ctx.def.at.z + Math.cos(r) * f); ctx.face(ctx.def.at.x, ctx.def.at.z); }
      await ctx.animate(900, k => u.doors.forEach((d, i) => { const s = i ? 1 : -1; d.position.x = d.userData.closedX + s * (w / 4) * 0.85 * (1 - k); }));
      mmSetTower(u.tower, 'run');
      if (u.workLight === undefined) {
        u.workLight = null;
        m.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0xf8fafc) u.workLight = o; });
      }
      if (u.workLight) u.workLight.material.emissiveIntensity = 1.6;
      const stockMat = mmMat(/steel/i.test(name) ? 'steel' : 'alu');
      const stock = u.vise.userData.stock || (u.vise.userData.stock = mmBox(u.vise, 0.24, 0.12, 0.12, stockMat, 0, 0.12, 0));
      stock.material = stockMat;
      stock.visible = true;
      const pts = strokePoints(PART_STROKES, 0.26, 0.12);
      if (u.streams) u.streams.visible = true;
      if (u.chips) { u.chips.visible = true; u.chips.scale.set(0.2, 1, 0.2); }
      await machineStep(ctx, title, ms, (k, t) => {
        if (u.chips) u.chips.scale.set(0.2 + 0.8 * k, 1, 0.2 + 0.8 * k);
        if (u.streams) u.streams.children.forEach((c, i) => { c.material.opacity = 0.45 + 0.15 * Math.sin(t * 20 + i); });
        const f = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), uu = f - i;
        const a = pts[i], b = pts[i + 1];
        u.head.position.x = a.x + (b.x - a.x) * uu;
        u.head.position.z = u.workZ + a.z + (b.z - a.z) * uu;
        u.head.position.y = u.headY - 0.08 - k * 0.02;
        u.tool.rotation.y = t * 50;
        stock.scale.y = 1 - k * 0.35;
        stock.position.y = 0.12 - 0.12 * k * 0.175;
        const tip = WS_SPRAY_A.set(u.head.position.x, u.head.position.y - 0.27, u.head.position.z);
        wsSpray(m, tip, { color: /steel/i.test(name) ? 0x6b7280 : 0xd1d5db, metal: true, rate: 2, speed: 0.8, up: 0.8, size: 0.01, floor: u.plate.y - 0.15, life: 0.6, max: 30 });
        u.coolant = u.coolant || { color: 0x60a5fa };
        if (!u.coolMat) u.coolMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65, depthWrite: false });
        wsSpray(m, WS_SPRAY_B.set(0, 0.12, 0.04).add(tip), { mat: u.coolMat, rate: 3, speed: 0.4, up: 0.1, size: 0.02, gravity: 6, floor: u.plate.y - 0.15, life: 0.45, max: 70 });
      });
      wsClearSpray(m);
      if (u.streams) u.streams.visible = false;
      if (u.workLight) u.workLight.material.emissiveIntensity = 0.2;
      mmSetTower(u.tower, 'idle');
      u.head.position.set(0, u.headY, u.workZ);
      // Open the doors again
      await ctx.animate(900, k => u.doors.forEach((d, i) => { const s = i ? 1 : -1; d.position.x = d.userData.closedX + s * (w / 4) * 0.85 * k; }));
      stock.visible = false;
      stock.scale.y = 1;
      // (he blows the chips off the table and squeegees the coolant back into the tank)
      if (u.chips) u.chips.visible = false;
    }

// --- The Haas job, by his hands ---------------------------------------------------------------------
// (Jeremiah, 2026-12-21: "his hands are empty ... you should be able to see his progress".) The billet comes off the
// rack beside the machine in his hands, goes into the vise and is clamped by its crank; he closes the doors by their
// handles and presses Cycle Start; the part takes shape in stages (faced, pocketed, drilled) as the spindle passes,
// also while he is away and it runs by itself; then he opens the doors, unclamps it, sets it on the table, breaks
// the edges with a deburring tool, measures it with calipers and lifts it out.
// Real-size models: tools/blender/workshop/haas_part.py -> assets/models/workshop/haas-part.glb (a 150 x 75 x 75 mm
// billet with its cut stages, a deburring tool, 150 mm calipers).
const HAAS_U = 1.6;   // units a metre
const HAAS_BILLET = { l: 0.15, w: 0.075, h: 0.075 };
function haasGlb() { return typeof woodGlb === 'function' ? woodGlb('haas-part.glb') : null; }
// A model from the file (units), or the same drawn plainly if it hasn't loaded
function haasPiece(name, steel = false) {
      const rec = haasGlb(), src = rec && rec.scene ? rec.scene.getObjectByName('haas_' + name) : null;
      let inner;
      if (src && typeof woodGlbClone === 'function') { inner = woodGlbClone(src); inner.position.set(0, 0, 0); inner.quaternion.identity(); inner.scale.setScalar(1); }
      else inner = haasPieceFallback(name);
      const g = new THREE.Group();
      g.name = 'haas_' + name;
      inner.scale.setScalar(HAAS_U);
      g.add(inner);
      if (name === 'billet') haasSteel(g, steel, inner);
      const mark = n => inner.getObjectByName(`${name}_${n}`) || inner;
      g.userData = { haasPiece: name, real: Boolean(src), inner, grip: mark('grip'), tip: mark('tip'), len: name === 'calipers' ? 0.235 * HAAS_U : 0.17 * HAAS_U };
      return g;
    }
function haasPieceFallback(name) {
      const g = new THREE.Group(), B = HAAS_BILLET;
      const box = (n, sx, sy, sz, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshStandardMaterial({ color: c, metalness: 0.8, roughness: 0.4 })); m.name = n; m.position.set(x, y, z); g.add(m); return m; };
      const mk = (n, x, y, z) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); g.add(o); };
      if (name === 'billet') {
        box('billet_body', B.l, B.h, B.w, 0, B.h / 2, 0, 0xc8ccd2);
        box('billet_face', B.l - 0.002, 0.001, B.w - 0.002, 0, B.h + 0.0005, 0, 0xe6e8ec);
        box('billet_pocket', 0.1, 0.02, 0.04, 0, B.h - 0.0095, 0, 0x4b4f55);
        ['a', 'b'].forEach((s, i) => { const h = box('billet_hole_' + s, 0.01, B.h + 0.001, 0.01, i ? 0.06 : -0.06, (B.h + 0.001) / 2, 0, 0x4b4f55); h.geometry.translate(0, 0, 0); });
        ['a', 'b'].forEach((s, i) => box('billet_chamfer_' + s, 0.0016, 0.0016, B.w, (i ? 1 : -1) * (B.l / 2 - 0.0008), B.h - 0.0008, 0, 0xe6e8ec));
      } else if (name === 'deburr') { box('deburr_handle', 0.12, 0.015, 0.015, 0.06, 0, 0, 0x16161a); box('deburr_blade', 0.05, 0.003, 0.003, 0.145, 0, 0, 0xb8bcc4); mk('deburr_grip', 0.06, 0, 0); mk('deburr_tip', 0.17, 0.004, 0); }
      else { box('calipers_beam', 0.235, 0.016, 0.0035, 0.1175, 0, 0, 0xb8bcc4); box('calipers_fixed_jaw', 0.012, 0.04, 0.0035, 0.03, -0.028, 0, 0xb8bcc4); box('calipers_moving_jaw', 0.012, 0.04, 0.0035, 0.05, -0.028, 0, 0xb8bcc4); mk('calipers_grip', 0.07, 0, 0); mk('calipers_tip', 0.04, -0.045, 0); }
      return g;
    }
// Steel or aluminium: the billet's body in its own colour (1018 darker grey)
function haasSteel(part, steel, inner = part.userData.inner) {
      const b = inner && inner.getObjectByName('billet_body');
      if (!b || !b.material) return;
      if (!b.userData.alu) { b.material = b.material.clone(); b.userData.alu = b.material.color.getHex(); }
      b.material.color.setHex(steel ? 0x8a8f96 : b.userData.alu);
    }
// The billet's cut stages (0..1 each), each part of it growing as the cutter passes: face (along it from one end),
// pocket (along it), the two holes (down from the top, one after the other), chamfer (the edges, by hand)
function haasPartShow(part, st) {
      const n = part.userData.inner, B = HAAS_BILLET, get = k => n.getObjectByName('billet_' + k);
      const c = v => Math.max(0, Math.min(1, v || 0));
      const face = get('face'), pocket = get('pocket');
      if (face) { const f = c(st.face); face.visible = f > 0.001; face.scale.x = Math.max(0.001, f); face.position.x = -(B.l / 2) * (1 - f); }
      if (pocket) { const p = c(st.pocket); pocket.visible = p > 0.001; pocket.scale.x = Math.max(0.001, p); pocket.position.x = -0.05 * (1 - p); }
      ['a', 'b'].forEach((s, i) => {
        const h = get('hole_' + s); if (!h) return;
        const k = c(st.holes * 2 - i);
        h.visible = k > 0.001; h.scale.y = Math.max(0.001, k); h.position.y = (B.h + 0.001) * (1 - k);
      });
      ['a', 'b'].forEach((s, i) => { const ch = get('chamfer_' + s); if (ch) ch.visible = c(st.chamfer * 2 - i) > 0.5; });
      part.userData.stage = { face: c(st.face), pocket: c(st.pocket), holes: c(st.holes), chamfer: c(st.chamfer) };
    }
// The cut's stages from the cycle's share done (facing, then the pocket, then the holes)
function haasStageAt(k) {
      return { face: k / 0.3, pocket: (k - 0.3) / 0.45, holes: (k - 0.75) / 0.25, chamfer: 0 };
    }
// Where the spindle is over the part at share k (vise frame): along the face, round the pocket, over each hole
function haasHeadAt(k, out) {
      const B = HAAS_BILLET, U = HAAS_U;
      if (k < 0.3) { const f = k / 0.3, pass = Math.floor(f * 3), pk = f * 3 - pass; out.set((-B.l / 2 + (pass % 2 ? 1 - pk : pk) * B.l) * U, B.h * U, (-0.02 + pass * 0.02) * U); }
      else if (k < 0.75) { const f = (k - 0.3) / 0.45, a = f * Math.PI * 6; out.set((-0.05 + f * 0.1) * U, (B.h - 0.02 * Math.min(1, f * 3)) * U, Math.sin(a) * 0.015 * U); }
      else { const f = (k - 0.75) / 0.25; out.set((f < 0.5 ? -0.06 : 0.06) * U, (B.h - B.h * ((f * 2) % 1)) * U, 0); }
      return out;
    }

// The saw-cut billets (one aluminium, one steel) on the top shelf of the rack at the machine's left front
// (js/machinemodels.js haasVsModel userData.rack)
const HAAS_RACK_TOP = 1.29, HAAS_RACK_SLOTS = [-0.2, 0.2];
function haasRackBillet(m, steel) {
      const u = m && m.userData, id = steel ? 'steel' : 'alu';
      if (!u || !u.rack) return null;
      u.billets = u.billets || {};
      let b = u.billets[id];
      if (b && !(b.userData.real === false && haasGlb() && haasGlb().scene)) return b;
      if (b && b.parent) b.parent.remove(b);
      b = haasPiece('billet', steel);
      b.position.set(HAAS_RACK_SLOTS[steel ? 1 : 0], HAAS_RACK_TOP, 0.12);
      u.rack.add(b);
      u.billets[id] = b;
      return b;
    }
// Lay out what the Haas works with when it is built: the part in the vise (hidden, or as far along as a saved cycle
// is, with the doors shut over it), the deburring tool and the calipers on the table's front edge
function haasBuilt(m, key) {
      const u = m.userData;
      if (!u.vise || !u.table) return;
      const steel = false;
      haasRackBillet(m, false); haasRackBillet(m, true);
      u.part = haasPiece('billet', steel);
      u.part.position.set(0, 0.12, 0);
      u.part.visible = false;
      u.vise.add(u.part);
      haasPartShow(u.part, {});
      u.tablePart = haasPiece('billet', steel);
      u.tablePart.position.set(0.2, 0, 0.2);   // (in front of the vise, the table's front edge)
      u.tablePart.visible = false;
      u.table.add(u.tablePart);
      u.deburr = haasPiece('deburr');
      u.deburr.position.set(-0.4, 0.012, 0.26);
      u.table.add(u.deburr);
      u.calipers = haasPiece('calipers');
      u.calipers.position.set(-0.4, 0.003, 0.14);
      u.calipers.rotation.x = -Math.PI / 2;
      u.table.add(u.calipers);
      u.home = { deburr: u.deburr.position.clone(), calipers: u.calipers.position.clone(), calipersQ: u.calipers.quaternion.clone(), deburrQ: u.deburr.quaternion.clone() };
      const rec = haasCycleRec(key);
      if (rec) haasRunning(m, key, rec);
    }
function haasCycleRec(key) {
      const w = typeof workshopState === 'function' ? workshopState() : null;
      return w && Array.isArray(w.cycles) ? w.cycles.find(c => c && c.key === key && c.alone) || null : null;
    }
// While the cycle runs by itself (also after a reload): the doors shut, the part in the vise as far along as the
// cycle is, the spindle over it and the tower light on; stopped when he collects it
function haasRunning(m, key, rec) {
      const u = m.userData;
      if (u.runLoop) return;
      u.doors.forEach(d => { d.position.x = d.userData.closedX; });
      if (u.part) { u.part.visible = true; }
      mmSetTower(u.tower, 'run');
      const hv = new THREE.Vector3();
      const tick = () => {
        if (!u.runLoop) return;
        const k = rec.alone && rec.durMs ? 1 - wsCycleLeft(rec) / rec.durMs : 1;
        if (u.part) haasPartShow(u.part, haasStageAt(k));
        if (k < 1) {
          haasHeadAt(k, hv);
          u.head.position.set(hv.x, u.headY - 0.08, u.workZ + hv.z);
          u.tool.rotation.y += 0.6;
        } else { u.head.position.set(0, u.headY, u.workZ); mmSetTower(u.tower, 'idle'); }
        u.runLoop = k < 1 ? setTimeout(tick, 120) : true;
      };
      u.runLoop = true;
      tick();
    }
function haasStopRunning(u) {
      if (u.runLoop && u.runLoop !== true) clearTimeout(u.runLoop);
      u.runLoop = null;
    }

// How far off the doors he stands to slide them (u)
const HAAS_CLEAR = 0.5;
// The spindle up and out of his way while he works at the vise (as on the real machine, run up before anybody reaches in: it
// hung 80 cm over the table, in his head), down again as it homes. By itself, over ms
const HAAS_HEAD_UP = 1.1;
function haasHeadLift(u, up, ms = 1400) {
      if (u.liftStop) { u.liftStop(); u.liftStop = null; }
      const y0 = u.head.position.y, y1 = u.headY + (up ? HAAS_HEAD_UP : 0);
      if (typeof woodEachFrame !== 'function') { u.head.position.y = y1; return; }
      const ran = keloClock();
      u.liftStop = woodEachFrame(() => { const k = Math.min(1, ran() / ms); u.head.position.y = y0 + (y1 - y0) * k * k * (3 - 2 * k); if (k >= 1 && u.liftStop) { u.liftStop(); u.liftStop = null; } });
    }

function haasDef(spec) {
      return registerWorkshopMachine({
        kind: 'cnc', floor: 1, emoji: '⚙️', mill: true,
        wiki: ['Machining center', 'Milling (machining)'],
        learned: 'A vertical machining centre holds the stock in a vise, swaps tools from its carousel and mills the part from G-code written in CAM. You home it, touch off each tool and set the work offset, close the doors and run flood coolant to carry the heat and chips away.',
        needsFor: job => [/steel/i.test(job.make || '') ? 'steelStock' : 'aluStock', 'endMills', 'faceMill', 'vise', 'coolant', 'safetyGlasses'],
        onBuilt: m => haasBuilt(m, spec.key),
        plan(job) {
          const key = this.key, def = this;
          const name = job.make ? madeName(`${spec.brand}-machined`, /steel/i.test(job.make) ? 'steel' : 'aluminium', job.make, this.products[0]) : wsPick(this.products);
          const steel = /steel/i.test(job.make || name);
          const what = wsWhat(name).replace(/^[A-Za-z]+-machined /, '');
          const W = () => new THREE.Vector3();
          let reach = null;
          // his hands on points given each frame (a crank, a pair of door handles, a button, the part's edge)
          const hands = fn => {
        if (reach && typeof clearKeloReach === 'function') clearKeloReach(reach);
        // (a new hold: the target goes from where each hand is onto it over ROUTER_REACH_MS, so no hand is left behind)
        reach = fn ? routerEasedReach(fn) : null;
        if (reach && typeof setKeloReach === 'function') setKeloReach(reach, 600000, { held: true });
      };
          const chin = on => { if (typeof smtChinUp !== 'undefined') smtChinUp.on = on; };
          const free = () => { hands(null); chin(false); };
          // leaning in through the door from the hips to a point well inside the machine (world), as far as it is
          const leanIn = p => {
            const k = keloGroup.position, h = Math.max(0.3, p.y - (typeof wsFloorY === 'function' ? wsFloorY(1) : 0)), out = Math.hypot(p.x - k.x, p.z - k.z);
            indoorTrip.pose = () => { if (typeof reachPose === 'function') reachPose(h, out); };
            chin(true);   // (his face over the work, not in it)
          };
          // at the open doors, square to the machine (side: along the front, toward the vise's crank on its right).
          // Between the middle, where he stands close in the opening, and either side he goes straight out first and along
          // the front clear of the doors: the short way took his head through the leaf beside him
          let doorAt = null;
          const atDoor = async (ctx, side = 0, back = 0) => {
            const u = ctx.model.userData, a = def.at.ry || 0, f = u.d / 2 + 0.12 + back, spot = (s, g) => [def.at.x + Math.sin(a) * g + Math.cos(a) * s, def.at.z + Math.cos(a) * g - Math.sin(a) * s];
            const [x, z] = spot(side, f), clear = u.d / 2 + 0.12 + HAAS_CLEAR, from = doorAt;
            chin(false); indoorTrip.pose = null;
            if (from !== null && Math.abs(from.side - side) > 0.4) { if (from.back < 0.3) await ctx.walk(...spot(from.side, clear)); if (back < 0.3) await ctx.walk(...spot(side, clear)); }
            doorAt = { side, back };
            return ctx.walk(x, z).then(() => { ctx.face(x - Math.sin(a), z - Math.cos(a)); return typeof woodTurnedRound === 'function' ? woodTurnedRound(ctx) : true; });
          };
          const C = ctx => Object.assign({}, ctx, { work: () => {} });
          // the doors (a real machine's doorway is wider than his reach): one at a time, both his hands on its tall
          // handle, stepping sideways with it as it slides. Left where he let go of the last one
          const doors = async (ctx, u, shut) => {
            const w = u.w - 0.6, a = def.at.ry || 0;
            for (const i of [0, 1]) {
              const d = u.doors[i], s = i ? 1 : -1, x0 = d.position.x, to = shut ? d.userData.closedX : d.userData.closedX + s * (w / 4) * 0.85, hx = -s * (w / 4 - 0.12);
              if (Math.abs(to - x0) < 1e-3) continue;
              await atDoor(ctx, x0 + hx, HAAS_CLEAR);   // (his arms nearly straight, his face clear of the leaf: at 0.38, leaning, it went 16 cm through it)
              const l = W(), r = W(), grip = () => { d.localToWorld(l.set(hx, 0.62, 0.08)); d.localToWorld(r.set(hx, 0.86, 0.08)); return { l, r }; };
              hands(grip);
              indoorTrip.pose = () => { keloBody.rotation.x = 0; }; chin(true);   // (upright)
              await ctx.wait(600);
              const p0 = indoorTrip.pos ? { x: indoorTrip.pos.x, z: indoorTrip.pos.z } : null;
              await ctx.animate(1500, k => {
                const e = k * k * (3 - 2 * k), dx = (to - x0) * e;
                d.position.x = x0 + dx;
                if (p0) { indoorTrip.pos.x = p0.x + Math.cos(a) * dx; indoorTrip.pos.z = p0.z - Math.sin(a) * dx; }
              });
              await ctx.wait(200);
              free();
            }
          };
          const crank = (u, turning) => { const p = W(); return () => {
            const t = keloPoseTime() * (turning ? 3 : 0);
            u.vise.localToWorld(p.set(0.27, 0.06 + Math.sin(t) * 0.03, Math.cos(t) * 0.03));
            return { r: p, l: null };
          }; };
          // (the green Cycle Start button, bottom left of the pendant)
          const pendantButton = m => { const p = W(), u = m.userData; return () => ({ r: u.startBtn.getWorldPosition(p), l: null }); };
          // in front of a part of the machine (its own frame): walked to and faced square to the front, side along it
          const inFront = async (ctx, part, side = 0, out = 0) => {
            const m = ctx.model, u = m.userData, a = def.at.ry || 0;
            chin(false); doorAt = null;
            m.updateWorldMatrix(true, true);
            const p = m.worldToLocal(part.getWorldPosition(W())), lx = p.x + side, f = Math.max(u.d / 2, p.z) + 0.3;
            const x = def.at.x + Math.cos(a) * lx + Math.sin(a) * f, z = def.at.z - Math.sin(a) * lx + Math.cos(a) * f;
            // (out: from another part of the front, that much further from it on the way: close along it a step put his shin 5 cm into the machine)
            if (out) await ctx.walk(x + Math.sin(a) * out, z + Math.cos(a) * out);
            await ctx.walk(x, z);
            ctx.face(x - Math.sin(a), z - Math.cos(a));
            if (typeof woodTurnedRound === 'function') await woodTurnedRound(ctx);
          };
          // a hand tool from where it lies to the work (k 0..0.2), held there, and back (0.85..1): eased, never jumping
          const easeTool = (u, tool, home, homeQ, k, at, dir) => {
            placeTool(u, tool, at, dir);
            const e = k < 0.2 ? k / 0.2 : k > 0.85 ? (1 - k) / 0.15 : 1, f = e * e * (3 - 2 * e);
            tool.position.lerpVectors(home, tool.position.clone(), f);
            tool.quaternion.copy(homeQ.clone().slerp(tool.quaternion.clone(), f));
            tool.updateWorldMatrix(false, true);
          };
          // a hand tool in his hand: its tip at `at` (world), lying along dir (world)
          const placeTool = (u, tool, at, dir) => {
            if (tool.parent !== u.table) return;
            u.table.updateWorldMatrix(true, false);
            const p = u.table.worldToLocal(at.clone());
            const dl = dir.clone().transformDirection(new THREE.Matrix4().copy(u.table.matrixWorld).invert());
            tool.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dl);
            tool.position.set(0, 0, 0);
            tool.updateWorldMatrix(false, true);
            const tipL = u.table.worldToLocal(tool.userData.tip.getWorldPosition(W()));
            tool.position.copy(p.sub(tipL));
            tool.updateWorldMatrix(false, true);
          };
          // the cut done: the spindle up, the doors opened by hand, the chips blown off the part
          let opened = false;
          const openUp = async (ctx, title) => {
            const m = ctx.model, u = m.userData;
            if (!u.part) haasBuilt(m, key);
            haasStopRunning(u);
            haasPartShow(u.part, haasStageAt(1));
            u.part.visible = true;
            mmSetTower(u.tower, 'idle');
            u.head.position.set(0, u.headY, u.workZ);
            haasHeadLift(u, true);
            await doors(ctx, u, false);
            await atDoor(ctx);
            leanIn(u.vise.getWorldPosition(W()));
            if (u.chips) u.chips.visible = true;
            hands(() => ({ r: u.part.localToWorld(W().set(0, 0.2, 0.15)), l: null }));
            await machineStep(C(ctx), title, 1200, null, 'Air gun, chips off the part and the vise.');
            if (u.chips) u.chips.visible = false;
            free();
            opened = true;
          };
          return {
            title: `Machining ${what} on the ${this.short}`, product: name, speech: 'Let\'s make chips.',
            stops: [{
              key, act: async ctx => {
                const m = ctx.model, u = m.userData, t0 = Date.now();
                if (!u.part) haasBuilt(m, key);
                // at the pendant beside the doors, both hands on its keys
                await inFront(ctx, u.startBtn, 0.18);
                const keys = u.startBtn.parent && u.startBtn.parent.isGroup && u.startBtn.parent !== m ? u.startBtn.parent : u.startBtn;
                hands(() => { const t = keloPoseTime(); return { l: keys.localToWorld(W().set(-0.12, -0.1 + Math.sin(t * 5) * 0.012, 0.08)), r: keys.localToWorld(W().set(0.12, -0.1 + Math.sin(t * 5 + 2) * 0.012, 0.08)) }; });
                try { await writeCam(C(ctx), this, name, strokePoints(PART_STROKES, 0.26, 0.12)); } finally { free(); }
                haasHeadLift(u, true, 2500);
                // the saw-cut billet (2.3 kg in aluminium, 6.6 kg in steel) off the rack beside the machine, in his hands
                const billet = haasRackBillet(m, steel);
                if (billet) billet.visible = true;
                ctx.say(`Fetching a ${steel ? '1018 steel' : '6061 aluminium'} billet from the rack beside the machine`);
                if (billet) { await inFront(ctx, billet, 0, 0.4); leanIn(billet.getWorldPosition(W())); }
                const carry = haasPiece('billet', steel);
                const took = billet && typeof garageTake === 'function' ? await garageTake(carry, billet) : false;
                await atDoor(ctx);
                // into the vise between its jaws, then the crank wound tight
                haasSteel(u.part, steel);
                haasPartShow(u.part, {});
                leanIn(u.vise.getWorldPosition(W()));
                if (took && typeof garageSetDown === 'function') await garageSetDown(u.part);
                else u.part.visible = true;
                await atDoor(ctx, 0.25);
                hands(crank(u, true));
                leanIn(crank(u, false)().r);
                await machineStep(C(ctx), 'Clamping the stock in the vise', 1500, null, 'Parallels under it, vise snug, tapped down with a dead blow.');
                free();
                await atDoor(ctx);
                useWorkshopSupply(steel ? 'steelStock' : 'aluStock', 1, `${this.short} job`);
                // (the set-up comes to CNC_JOB_MIN.setup: homing and probing take what is left of it, less the tool change,
                // the doors, the way round them and Cycle Start after it, about 15 s)
                if (u.liftStop) { u.liftStop(); u.liftStop = null; }
                const up0 = u.head.position.y - u.headY, home = Math.max(2000, cncFill(CNC_JOB_MIN.setup, t0, 0) - 15000), down = Math.min(1, 1800 / home);
                await machineStep(ctx, 'Homing, tool lengths, work offset', home, k => { const q = Math.min(1, k / down); u.head.position.y = u.headY + up0 * (1 - q * q * (3 - 2 * q)) - Math.sin(k * Math.PI) * 0.15; }, 'G54 set from the probe. Tool lengths measured.');
                await machineStep(ctx, 'Tool change: face mill in', 2200, (k, t) => {
                  if (u.carousel) u.carousel.rotation.y = k * Math.PI * 0.67;
                  if (u.atcArm) u.atcArm.rotation.y = Math.sin(k * Math.PI) * 1.4;
                  u.head.position.y = u.headY + Math.sin(k * Math.PI) * 0.1;
                }, 'T2 M6: the arm swaps the face mill in. T1, the end mill, goes back in the carousel after.');
                useWorkshopSupply('faceMill', 1, 'Facing');
                useWorkshopSupply('endMills', 1, 'Milling');
                useWorkshopSupply('coolant', 1, 'Flood coolant');
                // the doors shut by their handles, Cycle Start pressed on the pendant
                await doors(ctx, u, true);
                await inFront(ctx, u.startBtn);
                hands(pendantButton(m));
                indoorTrip.pose = null;
                await machineStep(C(ctx), 'Pressing Cycle Start', 900, null, 'Cycle Start. Hand near the feed hold for the first cut.');
                free();
                await haasCut(ctx, u, 'Cutting with flood coolant', 9000, name);
                // (left running by itself: it goes on cutting while he is away; he comes back for it)
                if (wsCycleRun && wsCycleRun.leave) { haasRunning(m, key, wsCycleRun.rec || { alone: false }); return true; }
                return true;
              }
            }, {
              // collected (or cut while he stayed): doors open, unclamped, deburred, measured, lifted out
              key, act: async ctx => {
                const m = ctx.model, u = m.userData, t0 = Date.now();
                if (!opened) await openUp(ctx, 'Blowing the chips off');
                await atDoor(ctx, 0.25);
                hands(crank(u, true));
                leanIn(crank(u, false)().r);
                await machineStep(C(ctx), 'Unclamping the vise', 1000, null);
                free();
                await atDoor(ctx);
                leanIn(u.table.getWorldPosition(W()));
                // out of the vise onto the table beside it
                const st = u.part.userData.stage;
                haasPartShow(u.tablePart, st);
                haasSteel(u.tablePart, steel);
                const copy = haasPiece('billet', steel); haasPartShow(copy, st);
                if (typeof garageTake === 'function' && await garageTake(copy, u.part)) await garageSetDown(u.tablePart);
                else { u.part.visible = false; u.tablePart.visible = true; }
                // the edges broken with the deburring tool, his left hand steadying the part
                const tip = W(), dir = W();
                hands(() => ({ r: u.deburr.userData.grip.getWorldPosition(W()), l: u.tablePart.localToWorld(W().set(-0.12, 0.13, 0.08)) }));
                await machineStep(C(ctx), 'Deburring the edges', 1800, k => {
                  const e = Math.min(1, k * 1.2);
                  u.tablePart.localToWorld(tip.set(-0.12 + e * 0.24, 0.12, 0.06));
                  dir.set(0.3, -0.4, -1).normalize().transformDirection(u.table.matrixWorld);
                  easeTool(u, u.deburr, u.home.deburr, u.home.deburrQ, k, tip, dir.multiplyScalar(-1));
                  haasPartShow(u.tablePart, { ...st, chamfer: k });
                }, 'Every edge broken. No sharp corners.');
                u.deburr.position.copy(u.home.deburr); u.deburr.quaternion.copy(u.home.deburrQ);
                // measured with the calipers across the part, both hands on them
                hands(() => ({ r: u.calipers.userData.grip.getWorldPosition(W()), l: u.calipers.localToWorld(W().set(0.2 * HAAS_U, 0, 0)) }));
                // (the unload comes to CNC_JOB_MIN.unload: measuring takes what is left of it)
                await machineStep(C(ctx), 'Measuring it with the calipers', cncFill(CNC_JOB_MIN.unload, t0, 1600), k => {
                  u.tablePart.localToWorld(tip.set(0, 0.13, 0));
                  dir.set(0, 0, -1).transformDirection(u.table.matrixWorld);
                  easeTool(u, u.calipers, u.home.calipers, u.home.calipersQ, k, tip, dir);
                }, 'Within two hundredths of a millimetre. Nice.');
                u.calipers.position.copy(u.home.calipers); u.calipers.quaternion.copy(u.home.calipersQ);
                free();
                // lifted out in his hands
                const done = haasPiece('billet', steel); haasPartShow(done, { ...st, chamfer: 1 });
                if (typeof garageTake === 'function') await garageTake(done, u.tablePart);
                else u.tablePart.visible = false;
                indoorTrip.pose = null;
                return true;
              }
            }],
            // (collecting it: he opens it up himself, js/machines.js wsCollectCycle, then the stop after the cut goes on)
            collect: async (ctx, title) => { await openUp(ctx, title); },
            cleanup: async () => { free(); },
            finish: () => { addMadeThing(name, this.short, { emoji: '⚙️' }); machineSkill(key, 6); }
          };
        },
        ...spec
      });
    }

// The cut itself: coolant and chips, the spindle over the part and the part's stages following it (doors already
// shut by his hands; the run light on). A started unattended cycle carries on by itself (haasRunning).
async function haasCut(ctx, u, title, ms, name) {
      const m = ctx.model;
      mmSetTower(u.tower, 'run');
      if (u.workLight === undefined) {
        u.workLight = null;
        m.traverse(o => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() === 0xf8fafc) u.workLight = o; });
      }
      if (u.workLight) u.workLight.material.emissiveIntensity = 1.6;
      if (u.streams) u.streams.visible = true;
      const hv = new THREE.Vector3();
      try {
        await machineStep(ctx, title, ms, (k, t) => {
          haasHeadAt(k, hv);
          u.head.position.set(hv.x, u.headY - 0.08, u.workZ + hv.z);
          u.tool.rotation.y = t * 50;
          if (u.part) haasPartShow(u.part, haasStageAt(k));
          const tip = WS_SPRAY_A.set(u.head.position.x, u.head.position.y - 0.27, u.head.position.z);
          wsSpray(m, tip, { color: /steel/i.test(name) ? 0x6b7280 : 0xd1d5db, metal: true, rate: 2, speed: 0.8, up: 0.8, size: 0.01, floor: u.plate.y - 0.15, life: 0.6, max: 30 });
          if (!u.coolMat) u.coolMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65, depthWrite: false });
          wsSpray(m, WS_SPRAY_B.set(0, 0.12, 0.04).add(tip), { mat: u.coolMat, rate: 3, speed: 0.4, up: 0.1, size: 0.02, gravity: 6, floor: u.plate.y - 0.15, life: 0.45, max: 70 });
        });
      } finally {
        wsClearSpray(m);
        if (u.streams) u.streams.visible = false;
        if (u.workLight) u.workLight.material.emissiveIntensity = 0.2;
      }
      if (!(wsCycleRun && wsCycleRun.leave)) { mmSetTower(u.tower, 'idle'); u.head.position.set(0, u.headY, u.workZ); }
    }

haasDef({
  key: 'haasvs1', name: 'Haas VS-1', short: 'Haas VS-1', brand: 'Haas', building: 'north', at: { x: 0, z: 0, ry: 0 }, size: { ...HAAS_VS.haasvs1.size }, color: 0xd2d5d9,
  skill: 'Machining on the Haas VS-1', model: () => haasVsModel('haasvs1'), words: [/vs-?1\b|haas(?!.*vs-?3)/i],
  products: ['A Haas-machined aluminium bracket', 'A Haas-machined aluminium go-kart pedal', 'A Haas-machined steel go-kart spindle'], makes: [/bracket|pedal|spindle|hub|kart/]
});
haasDef({
  key: 'haasvs3', name: 'Haas VS-3', short: 'Haas VS-3', brand: 'Haas', building: 'north', at: { x: 0, z: 0, ry: 0 }, size: { ...HAAS_VS.haasvs3.size }, color: 0xd2d5d9,
  skill: 'Machining on the Haas VS-3', model: () => haasVsModel('haasvs3'), words: [/vs-?3\b/i],
  products: ['A Haas-machined aluminium mold plate', 'A Haas-machined aluminium drone frame plate'], makes: [/mold|frame plate|plate/]
});

// --- Haas GM-2-5AX gantry mill -----------------------------------------------------------------------
// (its key is the one it was first saved under, 'taurus': old saves keep its skill and jobs; where it stands and what it is: js/workshopnorth.js)
registerWorkshopMachine({
  key: 'taurus', name: 'Haas GM-2-5AX', short: 'GM-2-5AX gantry mill', kind: 'cnc', floor: 1, at: { x: -5.9, z: -2.3, ry: 0 }, size: { w: 3.6, h: 4.6, d: 7.8 }, color: 0x6b7f93,
  emoji: '🏗️', skill: 'Gantry milling on the GM-2-5AX', stand: { x: -5.0, z: 1.95 }, mill: true,
  model: () => taurusModel(),
  standOff: 0.17,   // (between it and the casting on its skid at P/D A1 there are 0.95 units: he stands in the middle of that)
  wiki: ['Milling (machining)', 'Gantry crane'], words: [/taurus|waldrich|coburg|gantry mill/i],
  learned: 'A travelling-gantry milling machine is for huge parts: ship propellers, turbine housings, aircraft spars. The work is fixtured on a long table, the bridge moves over it, and big face mills take heavy cuts under flood coolant.',
  needs: ['bigCasting', 'faceMill', 'fixturePlate', 'coolant', 'earDefenders', 'safetyGlasses'],
  products: ['A gantry-milled bronze ship propeller', 'A gantry-milled aluminium wing spar'], makes: [/propeller|spar|turbine housing/],
  plan(job) {
    const key = this.key;
    const name = /spar|wing/i.test(job.make || '') ? this.products[1] : this.products[0];
    if (typeof gmFormFor === 'function') gmFormFor(name);
    return {
      title: `Machining ${wsWhat(name)} on the gantry mill`, product: name, speech: 'The big one. The casting goes on the table first.',
      stops: [{
        key, act: async ctx => {
          const u = ctx.model.userData, m = ctx.model;
          await writeCam(ctx, this, name, strokePoints(PART_STROKES, 1.0, 2.6));
          // (the casting comes off its skid at P/D A1 onto the table with the pillar jib, which he works by its remote,
          // js/workshopnorth.js northJibClampCasting; the Workshop's 10 t crane is never moved from here)
          if (typeof northJibClampCasting === 'function' && !(await northJibClampCasting(ctx, u, m))) return false;
          await machineStep(ctx, 'Clamping the casting on the fixtures', 2400, null, 'Onto the fixture plates, bolted down.');
          useWorkshopSupply('bigCasting', 1, 'GM-2-5AX job');
          useWorkshopSupply('faceMill', 1, 'GM-2-5AX job');
          useWorkshopSupply('coolant', 1, 'GM-2-5AX job');
          // (from where it stands parked: out over the casting, a touch of the probe on two blades, and up again)
          const C = u.cut, xs = C.x0 + C.off, xe = C.x1 + C.off, up = C.y, ease = q => q * q * (3 - 2 * q), g0 = u.gantry.position.x + C.off, A = xs + 0.42, B = xe - 0.42;
          const top = x => C.top - C.h + gmTopAt(u.work.children[0], (x - (xs + xe) / 2) / 1.6, -0.36) * 1.6 + 0.02;
          await machineStep(ctx, 'Homing the gantry, probing the casting', 5000, k => {
            const go = (a, b) => ease(Math.min(1, Math.max(0, (k - a) / (b - a)))), at = g0 + (A - g0) * go(0, 0.25) + (B - A) * go(0.42, 0.58);
            const dip = Math.sin(Math.PI * go(0.25, 0.42)) + Math.sin(Math.PI * go(0.58, 0.75));
            gmToolAt(u, at, up + (top(at) - up) * dip, C.z - 0.36 * 1.6 * (go(0, 0.25) - go(0.75, 1)));
          });
          mmSetTower(u.tower, 'run');
          const from = u.gantry.position.x + C.off;
          await machineStep(ctx, `Milling ${wsWhat(name)}`, 10000, (k, t) => gmMillAt(m, k, t, from));
          // (it goes on by itself while he is away: js/gmcasting.js gmTick)
          if (typeof wsCycleRun !== 'undefined' && wsCycleRun && wsCycleRun.leave) return true;
          wsClearSpray(m);
          mmSetTower(u.tower, 'idle');
          await machineStep(ctx, 'Measuring it with the laser tracker', 1500, null, 'Every face within a tenth of a millimetre.');
          return true;
        }
      }],
      finish: () => { addMadeThing(name, 'GM-2-5AX gantry mill', { emoji: '🏗️' }); machineSkill(key, 8); }
    };
  }
});

// The machine times in the cycle table (js/machines.js WS_CYCLES): only the hours of these machines' cycles
(function cncJobTimes() {
  if (typeof WS_CYCLES === 'undefined') return;
  const set = (k, min) => { if (WS_CYCLES[k]) WS_CYCLES[k].hours = min / 60; };
  set('haasvs1', CNC_JOB_MIN.haasCut); set('haasvs3', CNC_JOB_MIN.haasCut); set('taurus', CNC_JOB_MIN.gmCut);
  ['avid4896', 'avid60120', 'altmill', 'shopsaber', 'laguna'].forEach(k => set(k, CNC_JOB_MIN.routerCut));
})();
