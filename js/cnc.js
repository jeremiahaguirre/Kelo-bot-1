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
//   - Waldrich Coburg Taurus: a giant gantry mill in its own high bay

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
function routerClamp(parent, x, y, z, side) {
      const c = mmGroup(parent, x, y, z);
      [0, 1, 2].forEach(i => mmBox(c, 0.05 - i * 0.012, 0.016, 0.06, 'dark', side * (0.03 + i * 0.006), i * 0.016, 0));
      mmBox(c, 0.16, 0.014, 0.035, 'steel', -side * 0.03, 0.048, 0);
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
function routerPath(def, sign) {
      return strokePoints(sign ? SIGN_STROKES : PART_STROKES, ROUTER_SHEET.l * 0.9, ROUTER_SHEET.w * 0.85);
    }
function routerCutAt(m, def, sign, mdf, k, t) {
      const u = m.userData, F = u.frame || m, pts = u.cutPts || (u.cutPts = routerPath(def, sign));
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
        g.scale.x = Math.max(0.001, s < i ? 1 : uu);
      }
      return b.down;
    }
function routerClear(m) {
      const u = m.userData, F = u.frame || m;
      (u.grooves || []).forEach(g => g && F.remove(g));
      u.grooves = [];
      if (u.sheet) { F.remove(u.sheet); u.sheet = null; }
      if (u.runLoop && u.runLoop !== true) clearTimeout(u.runLoop);
      u.runLoop = null;
    }
// The clamps' parking spots on the loading end of the frame, and their places by the sheet's corners (frame metres)
function routerClampPark(u, i) { return { x: u.w / 2 - 0.05, y: u.bedTop - 0.1 + 0.14, z: -0.45 + i * 0.3 }; }
function routerClampSpot(i) {
      const sx = i < 2 ? 1 : -1, sz = i % 2 ? 1 : -1;
      return { x: sx * (ROUTER_SHEET.l / 2 - 0.15), z: sz * (ROUTER_SHEET.w / 2 + 0.06), side: sz };
    }
function routerClampsBuilt(m) {
      const u = m.userData, F = u.frame || m;
      if (u.clamps || u.vacuum) return;
      u.clamps = [0, 1, 2, 3].map(i => { const p = routerClampPark(u, i); const c = routerClamp(F, p.x, p.y, p.z, 1); c.rotation.y = Math.PI / 2; c.userData.park = { ...p }; return c; });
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
        const k = rec && rec.alone && rec.durMs ? 1 - wsCycleLeft(rec) / rec.durMs : 1;
        routerCutAt(m, def, sign, mdf, k, performance.now() / 1000);
        if (k >= 1) routerHead(u, 0, 0, 0);
        u.runLoop = k < 1 ? setTimeout(tick, 150) : true;
      };
      u.runLoop = true;
      tick();
    }
function routerSheetShow(m, mdf) {
      const u = m.userData, F = u.frame || m;
      if (!u.sheet) u.sheet = mmBox(F, ROUTER_SHEET.l, ROUTER_SHEET.t, ROUTER_SHEET.w, mdf ? 'mdf' : 'ply', 0, u.bedTop, 0);
      u.sheet.visible = true;
      routerClampsBuilt(m);
      if (u.clamps && !u.vacuum) u.clamps.forEach((c, i) => { const sp = routerClampSpot(i); c.position.set(sp.x, u.bedTop + ROUTER_SHEET.t, sp.z); c.rotation.y = sp.side > 0 ? -Math.PI / 2 : Math.PI / 2; });
    }

function routerPlan(def, job) {
      const key = def.key;
      const sign = /sign|letter|name|plaque|carv/i.test(job.make || '') || (!job.make && def.signs);
      const mdf = /\bmdf\b|cabinet door/i.test(job.make || '') || def.stock === 'mdf';
      const name = job.make ? madeName(def.prefix, mdf ? 'MDF' : 'plywood', job.make, def.products[0]) : (sign ? def.products[0] : wsPick(def.products));
      let reach = null;
      const hands = fn => { if (reach && typeof clearKeloReach === 'function') clearKeloReach(reach); reach = fn; if (fn && typeof setKeloReach === 'function') setKeloReach(fn, 600000, { held: true }); };
      const free = () => hands(null);
      const turned = ctx => (typeof woodTurnedRound === 'function' ? woodTurnedRound(ctx) : true);
      // each clamp, from its place to its spot (on) or back (off), by his hands: he walks round to it, turns to it and
      // only then reaches (no hand target on the walk)
      const clampsByHand = async (ctx, m, on) => {
        const u = m.userData, F = u.frame || m;
        routerClampsBuilt(m);
        if (!u.clamps) return;
        const W = new THREE.Vector3();
        for (let i = 0; i < 4; i++) {
          const c = u.clamps[i], sp = routerClampSpot(i), park = c.userData.park;
          const go = async (x, z, side) => {
            // (beside the router, a hand's width out from its frame at that point, facing in)
            const at = routerToLocal(def, m, x, side * (u.d / 2 + 0.22)), to = routerToLocal(def, m, x, 0);
            await ctx.walk(at.x, at.z);
            ctx.face(to.x, to.z);
            await turned(ctx);
          };
          // (at the loading end, square to the clamp's parking spot)
          const atPark = async pk => { const p = routerToLocal(def, m, pk.x + 0.3, pk.z), q = routerToLocal(def, m, 0, pk.z); await ctx.walk(p.x, p.z); ctx.face(q.x, q.z); await turned(ctx); };
          const from = on ? park : { x: sp.x, z: sp.z }, dest = on ? { x: sp.x, z: sp.z, side: sp.side } : { ...park, side: 1 };
          // to it, take it
          if (on) await atPark(park);
          else await go(from.x, from.z, sp.side);
          hands(() => ({ r: c.getWorldPosition(W), l: null }));
          lean(c);
          await ctx.wait(500);
          free();
          const carry = c.clone(true);
          const took = typeof garageTake === 'function' ? await garageTake(carry, c) : false;
          if (!took) c.visible = false;
          // to its place, set it down there
          if (on) await go(dest.x, dest.z, dest.side);
          else await atPark(park);
          if (on) { c.position.set(dest.x, u.bedTop + ROUTER_SHEET.t, dest.z); c.rotation.y = dest.side > 0 ? -Math.PI / 2 : Math.PI / 2; }
          else { c.position.set(park.x, park.y, park.z); c.rotation.y = Math.PI / 2; }
          c.visible = false;
          if (took && typeof garageSetDown === 'function') await garageSetDown(c); else c.visible = true;
          hands(() => ({ r: c.getWorldPosition(W), l: null }));
          lean(c);
          await machineStep(C(ctx), on ? 'Clamping the sheet to the spoilboard' : 'Undoing a hold-down clamp', 700, null);
          free();
          if (typeof indoorTrip !== 'undefined') indoorTrip.pose = null;
        }
        F.updateMatrixWorld(true);
      };
      const C = ctx => Object.assign({}, ctx, { work: () => {} });
      // leaning over the bed from the hips toward a clamp, as far as it is (as the Haas job leans in at its doors)
      const lean = o => {
        if (typeof indoorTrip === 'undefined' || typeof keloGroup === 'undefined') return;
        const p = o.getWorldPosition(new THREE.Vector3()), k = keloGroup.position;
        const h = Math.max(0.3, p.y - k.y), out = Math.hypot(p.x - k.x, p.z - k.z);
        indoorTrip.pose = () => { if (typeof reachPose === 'function') reachPose(h, out); };
      };
      let collected = false;
      const stopCut = m => {
        const u = m.userData;
        if (u.runLoop && u.runLoop !== true) clearTimeout(u.runLoop);
        u.runLoop = null;
        routerSheetShow(m, mdf);
        routerCutAt(m, def, sign, mdf, 1, 0);
        routerHead(u, 0, 0, 0);
        wsClearSpray(u.frame || m);
      };
      return {
        title: `Routing ${wsWhat(name)}`, product: name,
        speech: `Safety glasses and ear defenders on. Router day!`,
        stops: [{
          key, act: async ctx => {
            const m = ctx.model, u = m.userData, F = u.frame || m, t0 = Date.now();   // (F: the router's own frame, metres)
            routerClear(m);
            u.cutPts = routerPath(def, sign);
            await writeCam(ctx, def, name, u.cutPts);
            // the full sheet onto the bed: by the forklift from its pallet at the P/D, slid on by him
            const pd = typeof wsHeavyPD === 'function' ? wsHeavyPD(key) : null;
            if (pd && typeof forkliftSheetToBed === 'function') {
              if (!(await forkliftSheetToBed(pd.key, u.bedTop, { ctx, model: m, frame: F, sheet: ROUTER_SHEET }))) return false;
            }
            routerSheetShow(m, mdf);
            useWorkshopSupply(mdf ? 'mdf' : 'plywood', 1, `${def.short} job`);
            if (def.vacuum) await machineStep(ctx, 'Sheet on the vacuum table, pump on', 1600, null, 'The vacuum pump pulls it down flat. No clamps in the way.');
            else {
              // (shown back on their parking spots first: he moves them one at a time)
              u.clamps && u.clamps.forEach(c => { const p = c.userData.park; c.position.set(p.x, p.y, p.z); c.rotation.y = Math.PI / 2; });
              await clampsByHand(ctx, m, true);
            }
            const bit = sign ? 'vbit' : 'compBit';
            const stand = machineStand(def);
            await ctx.walk(stand.x, stand.z);
            // (the set-up comes to CNC_JOB_MIN.setup: homing takes what is left of it, less the bit, the zero and the
            // dust collector after it, about 3 s)
            await machineStep(ctx, 'Homing the machine', Math.max(1800, cncFill(CNC_JOB_MIN.setup, t0, 0) - 3000), k => routerHead(u, -u.travel.x * Math.sin(k * Math.PI), -u.travel.z * Math.sin(k * Math.PI), 0), 'Homing: every axis finds its switch.');
            await machineStep(ctx, `Fitting the ${sign ? 'V-bit' : 'compression bit'} and zeroing on the touch plate`, 1800, k => routerHead(u, u.cutPts[0].x, u.cutPts[0].z, 0.12 * Math.sin(k * Math.PI)));
            useWorkshopSupply(bit, 1, 'Router job');
            useWorkshopSupply('spoilboard', 1, 'Router job');
            await machineStep(ctx, 'Switching the dust collector on', 900, null, 'Dust collector on, hose on the dust shoe.');
            await machineStep(ctx, `Routing ${wsWhat(name)}`, 9000, (k, t) => {
              if (routerCutAt(m, def, sign, mdf, k, t)) wsSpray(F, WS_SPRAY_A.set(u.gantry.position.x + 0.2, u.bedTop + 0.06, u.carriage.position.z), { color: mdf ? 0xa47f55 : 0xe8cfa0, rate: 2, speed: 0.5, up: 1.2, size: 0.012, gravity: 2.5, floor: u.bedTop + 0.04, life: 0.7 });
            });
            wsClearSpray(F);
            // (left cutting by itself: it goes on while he is away; he comes back for it)
            if (wsCycleRun && wsCycleRun.leave) { routerRunning(m, def, wsCycleRun.rec || { alone: false }, sign, mdf); return true; }
            routerHead(u, 0, 0, 0);
            return true;
          }
        }, {
          // collected (or cut while he stayed): spindle off, unclamped, the part sanded and lifted off
          key, act: async ctx => {
            const m = ctx.model, u = m.userData, t0 = Date.now();
            if (!collected) stopCut(m);
            if (!def.vacuum) await clampsByHand(ctx, m, false);
            const stand = machineStand(def);
            await ctx.walk(stand.x, stand.z);
            // (the unload comes to CNC_JOB_MIN.unload: the sanding takes what is left of it)
            await machineStep(ctx, def.vacuum ? 'Vacuum off, sanding the edges' : 'Sanding the edges', cncFill(CNC_JOB_MIN.unload, t0, 1600), null, sign ? 'Clean letters. A little sanding and it is a real sign.' : 'Tabs cut, edges sanded smooth.');
            routerClear(m);
            return true;
          }
        }],
        // (collecting it: the cut stopped, the dust collector off; js/machines.js wsCollectCycle, then the unload stop)
        collect: async (ctx, title) => {
          stopCut(ctx.model);
          collected = true;
          await machineStep(ctx, title, 1200, null, 'Spindle stopped, dust collector off.');
        },
        cleanup: async () => { free(); },
        finish: () => { addMadeThing(name, def.short, { emoji: '🪵' }); machineSkill(key, 6); }
      };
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
          const rec = haasCycleRec(spec.key), job = (rec && rec.job) || {};
          if (!rec) return;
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
      Object.assign(g.userData, inner.userData, { frame: inner, machineModel: spec.name || key, realU: U, vacuum: Boolean(spec.vacuum) });
      return g;
    }
routerDef({
  key: 'avid4896', name: 'Avid CNC PRO4896', short: 'Avid PRO4896', at: { x: ROUTER_LEFT_X, z: -4.3, ry: 0 }, size: { w: 2.5, h: 1.5, d: 1.6 }, color: 0x22272e,
  stand: { x: -0.45, z: -4.3 }, skill: 'Running the Avid PRO4896', prefix: 'Avid-routed', signs: true,
  model: () => routerModelReal('avid4896', { name: 'avid4896', w: 2.5, d: 1.6, frame: 'black', gantryMat: 'dark', accent: 'steel' }),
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
      // Close the doors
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
        u.head.position.z = 0.05 + a.z + (b.z - a.z) * uu;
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
      u.head.position.set(0, u.headY, 0.05);
      // Open the doors again
      await ctx.animate(900, k => u.doors.forEach((d, i) => { const s = i ? 1 : -1; d.position.x = d.userData.closedX + s * (w / 4) * 0.85 * k; }));
      stock.visible = false;
      stock.scale.y = 1;
      // (he blows the chips off the table and squeegees the coolant back into the tank)
      if (u.chips) u.chips.visible = false;
    }

// --- The Haas job, by his hands ---------------------------------------------------------------------
// (Jeremiah, 2026-12-21: "his hands are empty ... you should be able to see his progress".) The billet comes off the
// wing's bar-stock rack in his hands, goes into the vise and is clamped by its crank; he closes the doors by their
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

// The bar-stock rack's billets (one aluminium, one steel per Haas), on its upper bars at the front (the wing frame)
const HAAS_RACK_SLOTS = { haasvs1: [-0.62, -0.38], haasvs3: [0.38, 0.62] };
function haasRackBillet(key, steel) {
      if (typeof wsGroup === 'undefined' || !wsGroup || typeof WS_WING === 'undefined') return null;
      wsGroup.userData.haasBillets = wsGroup.userData.haasBillets || {};
      const id = key + (steel ? ':steel' : ':alu');
      let b = wsGroup.userData.haasBillets[id];
      if (b && b.parent === wsGroup && !(b.userData.real === false && haasGlb() && haasGlb().scene)) return b;
      if (b && b.parent) b.parent.remove(b);
      const br = WS_WING.spots.barRack, slots = HAAS_RACK_SLOTS[key] || [0, 0.2];
      b = haasPiece('billet', steel);
      b.position.set(br.x + slots[steel ? 1 : 0], wsFloorY(1) + 1.455, br.z + 0.13);
      wsGroup.add(b);
      wsGroup.userData.haasBillets[id] = b;
      return b;
    }
// Lay out what the Haas works with when it is built: the part in the vise (hidden, or as far along as a saved cycle
// is, with the doors shut over it), the deburring tool and the calipers on the table's front edge
function haasBuilt(m, key) {
      const u = m.userData;
      if (!u.vise || !u.table) return;
      const steel = false;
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
          u.head.position.set(hv.x, u.headY - 0.08, 0.05 + hv.z);
          u.tool.rotation.y += 0.6;
        } else { u.head.position.set(0, u.headY, 0.05); mmSetTower(u.tower, 'idle'); }
        u.runLoop = k < 1 ? setTimeout(tick, 120) : true;
      };
      u.runLoop = true;
      tick();
    }
function haasStopRunning(u) {
      if (u.runLoop && u.runLoop !== true) clearTimeout(u.runLoop);
      u.runLoop = null;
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
          const hands = fn => { if (reach && typeof clearKeloReach === 'function') clearKeloReach(reach); reach = fn; if (fn && typeof setKeloReach === 'function') setKeloReach(fn, 600000, { held: true }); };
          const free = () => hands(null);
          // leaning in through the door from the hips to a point well inside the machine (world), as far as it is
          const leanIn = p => {
            const k = keloGroup.position, h = Math.max(0.3, p.y - (typeof wsFloorY === 'function' ? wsFloorY(1) : 0)), out = Math.hypot(p.x - k.x, p.z - k.z);
            indoorTrip.pose = () => { if (typeof reachPose === 'function') reachPose(h, out); };
          };
          // at the open doors, square to the machine (side: along the front, toward the vise's crank on its right)
          const atDoor = (ctx, side = 0) => {
            const u = ctx.model.userData, a = def.at.ry || 0, f = u.d / 2 + 0.12;
            const x = def.at.x + Math.sin(a) * f + Math.cos(a) * side, z = def.at.z + Math.cos(a) * f - Math.sin(a) * side;
            return ctx.walk(x, z).then(() => { ctx.face(x - Math.sin(a), z - Math.cos(a)); return typeof woodTurnedRound === 'function' ? woodTurnedRound(ctx) : true; });
          };
          const C = ctx => Object.assign({}, ctx, { work: () => {} });
          const doorHandles = u => { const l = W(), r = W(); return () => {
            const w = u.w - 0.6;
            u.doors[0].localToWorld(l.set(w / 4 - 0.12, 0.6, 0.07)); u.doors[1].localToWorld(r.set(-(w / 4 - 0.12), 0.6, 0.07));
            // (a door slid out past his reach is let go of: the other hand finishes)
            const k = keloGroup.position, far = p => Math.hypot(p.x - k.x, p.z - k.z) > 0.62;
            return { l: far(l) ? null : l, r: far(r) && !far(l) ? null : r };
          }; };
          const doors = async (ctx, u, shut) => {
            const w = u.w - 0.6, x0 = u.doors.map(d => d.position.x);
            hands(doorHandles(u));
            leanIn(doorHandles(u)().r);
            await ctx.wait(600);
            await ctx.animate(1100, k => { const e = k * k * (3 - 2 * k); u.doors.forEach((d, i) => { const s = i ? 1 : -1, to = shut ? d.userData.closedX : d.userData.closedX + s * (w / 4) * 0.85; d.position.x = x0[i] + (to - x0[i]) * e; }); });
            await ctx.wait(200);
            free();
          };
          const crank = (u, turning) => { const p = W(); return () => {
            const t = performance.now() / 1000 * (turning ? 3 : 0);
            u.vise.localToWorld(p.set(0.27, 0.06 + Math.sin(t) * 0.03, Math.cos(t) * 0.03));
            return { r: p, l: null };
          }; };
          const pendantButton = m => { const p = W(), u = m.userData; return () => {
            const w = u.w - 0.6, d = u.d, a = -0.35;
            // (the green Cycle Start button, bottom left of the pendant on its swing arm)
            const bx = -0.12, by = -0.2, bz = 0.06;
            p.set(w / 2 + 0.12 + bx * Math.cos(a) + bz * Math.sin(a), 1.25 + by, d / 2 - 0.1 - bx * Math.sin(a) + bz * Math.cos(a));
            return { r: m.localToWorld(p), l: null };
          }; };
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
            u.head.position.set(0, u.headY, 0.05);
            await atDoor(ctx);
            await doors(ctx, u, false);
            leanIn(u.vise.getWorldPosition(W()));
            if (u.chips) u.chips.visible = true;
            hands(() => ({ r: u.part.localToWorld(W().set(0, 0.2, 0.15)), l: null }));
            await machineStep(C(ctx), title, 1200, null, 'Air gun, chips off the part and the vise.');
            if (u.chips) u.chips.visible = false;
            free();
            opened = true;
          };
          return {
            title: `Machining ${what} on the ${this.short}`, product: name, speech: 'Safety glasses on. Let\'s make chips.',
            stops: [{
              key, act: async ctx => {
                const m = ctx.model, u = m.userData, t0 = Date.now();
                if (!u.part) haasBuilt(m, key);
                await writeCam(ctx, this, name, strokePoints(PART_STROKES, 0.26, 0.12));
                // the billet off the bar-stock rack, carried over in his hands
                const billet = haasRackBillet(key, steel), br = WS_WING.spots.barRack;
                if (billet) billet.visible = true;
                ctx.say(`Fetching a ${steel ? '1018 steel' : '6061 aluminium'} billet from the bar-stock rack`);
                await ctx.walk(billet ? billet.position.x : br.x, br.z + 0.95);
                ctx.face(billet ? billet.position.x : br.x, br.z);
                if (typeof woodTurnedRound === 'function') await woodTurnedRound(ctx);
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
                // the doors and Cycle Start after it, about 6 s)
                await machineStep(ctx, 'Homing, tool lengths, work offset', Math.max(2000, cncFill(CNC_JOB_MIN.setup, t0, 0) - 6000), k => { u.head.position.y = u.headY - Math.sin(k * Math.PI) * 0.15; }, 'G54 set from the probe. Tool lengths measured.');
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
                await ctx.walk(def.at.x + (u.w - 0.6) / 2 + 0.35, def.at.z + u.d / 2 + 0.35);
                ctx.face(def.at.x + (u.w - 0.6) / 2 + 0.12, def.at.z + u.d / 2 - 0.1);
                if (typeof woodTurnedRound === 'function') await woodTurnedRound(ctx);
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
          u.head.position.set(hv.x, u.headY - 0.08, 0.05 + hv.z);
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
      if (!(wsCycleRun && wsCycleRun.leave)) { mmSetTower(u.tower, 'idle'); u.head.position.set(0, u.headY, 0.05); }
    }

haasDef({
  key: 'haasvs1', name: 'Haas VS-1', short: 'Haas VS-1', brand: 'Haas', at: { x: -0.2, z: -14.45, ry: 0 }, size: { w: 2.5, h: 2.2, d: 1.55 }, color: 0xd2d5d9,
  stand: { x: 0.35, z: -12.85 }, skill: 'Machining on the Haas VS-1', model: () => haasVmcModel(false), words: [/vs-?1\b|haas(?!.*vs-?3)/i],
  products: ['A Haas-machined aluminium bracket', 'A Haas-machined aluminium go-kart pedal', 'A Haas-machined steel go-kart spindle'], makes: [/bracket|pedal|spindle|hub|kart/]
});
haasDef({
  key: 'haasvs3', name: 'Haas VS-3', short: 'Haas VS-3', brand: 'Haas', at: { x: 3.5, z: -14.35, ry: 0 }, size: { w: 3.0, h: 2.4, d: 1.75 }, color: 0xd2d5d9,
  stand: { x: 4.1, z: -12.7 }, skill: 'Machining on the Haas VS-3', model: () => haasVmcModel(true), words: [/vs-?3\b/i],
  products: ['A Haas-machined aluminium mold plate', 'A Haas-machined aluminium drone frame plate'], makes: [/mold|frame plate|plate/]
});

// --- Waldrich Coburg Taurus gantry mill -------------------------------------------------------------
registerWorkshopMachine({
  key: 'taurus', name: 'Waldrich Coburg Taurus', short: 'Taurus gantry mill', kind: 'cnc', floor: 1, at: { x: -5.9, z: -2.3, ry: 0 }, size: { w: 3.6, h: 4.6, d: 7.8 }, color: 0x6b7f93,
  emoji: '🏗️', skill: 'Gantry milling on the Taurus', stand: { x: -5.0, z: 1.95 }, mill: true,
  model: () => taurusModel(7.4),
  wiki: ['Milling (machining)', 'Gantry crane'], words: [/taurus|waldrich|coburg|gantry mill/i],
  learned: 'The Waldrich Coburg Taurus is a travelling-gantry milling machine for huge parts: ship propellers, turbine housings, aircraft spars. The work is fixtured on a long floor table, the bridge moves over it, and big face mills take heavy cuts under flood coolant.',
  needs: ['bigCasting', 'faceMill', 'fixturePlate', 'coolant', 'earDefenders', 'safetyGlasses'],
  products: ['A Taurus-machined bronze ship propeller', 'A Taurus-machined aluminium wing spar'], makes: [/propeller|spar|turbine housing/],
  plan(job) {
    const key = this.key;
    const name = /spar|wing/i.test(job.make || '') ? this.products[1] : this.products[0];
    return {
      title: `Machining ${wsWhat(name)} on the Taurus`, product: name, speech: 'The big one. The casting goes on the fixtures first.',
      stops: [{
        key, act: async ctx => {
          const u = ctx.model.userData, m = ctx.model;
          await writeCam(ctx, this, name, strokePoints(PART_STROKES, 1.0, 2.6));
          // (this key is the Haas GM-2-5AX in the north building now: the casting comes off its skid at P/D A1 onto
          // the table with the pillar jib, which he works by its remote, js/workshopnorth.js northJibClampCasting;
          // the Workshop's 10 t crane is never moved from here)
          if (typeof northJibClampCasting === 'function' && !(await northJibClampCasting(ctx, u, m))) return false;
          await machineStep(ctx, 'Clamping the casting on the fixtures', 2400, null, 'Onto the fixture plates, bolted down.');
          useWorkshopSupply('bigCasting', 1, 'Taurus job');
          useWorkshopSupply('faceMill', 1, 'Taurus job');
          useWorkshopSupply('coolant', 1, 'Taurus job');
          await machineStep(ctx, 'Homing the gantry, probing the casting', 2000, k => { u.gantry.position.z = -u.len / 2 + 1.2 + Math.sin(k * Math.PI) * 1.0; });
          mmSetTower(u.tower, 'run');
          const work = u.work;
          await machineStep(ctx, `Milling ${wsWhat(name)}`, 10000, (k, t) => {
            const pass = Math.floor(k * 6), pk = k * 6 - pass;
            u.gantry.position.z = -1.4 + (pass % 2 ? 1 - pk : pk) * 3.2;
            u.slide.position.x = -0.45 + pass * 0.18;
            u.ram.position.y = -0.2 - 0.15;
            u.cutter.rotation.y = t * 25;
            work.children[0].scale.y = 1 - k * 0.25;
            const tip = WS_SPRAY_A.set(u.slide.position.x, 0.98, u.gantry.position.z + 0.5);
            wsSpray(m, tip, { color: 0xc9a227, metal: true, rate: 3, speed: 1.2, up: 1, size: 0.035, floor: 0.6, life: 0.8, max: 40 });
            if (!u.coolMat) u.coolMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6, depthWrite: false });
            wsSpray(m, WS_SPRAY_B.set(0, 0.4, 0).add(tip), { mat: u.coolMat, rate: 3, speed: 0.6, up: 0.1, size: 0.04, gravity: 6, floor: 0.65, life: 0.4, max: 80 });
          });
          wsClearSpray(m);
          mmSetTower(u.tower, 'idle');
          u.ram.position.y = -0.2;
          work.children[0].scale.y = 1;
          await machineStep(ctx, 'Measuring it with the laser tracker', 1500, null, 'Every blade within a tenth of a millimetre.');
          return true;
        }
      }],
      finish: () => { addMadeThing(name, 'Taurus gantry mill', { emoji: '🏗️' }); machineSkill(key, 8); }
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
