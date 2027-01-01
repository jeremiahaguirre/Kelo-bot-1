// Kelo-bot-1 — js/additive.js
// Loaded after machines.js. One 3D printer of every kind in his Workshop (floor 1), each with its
// real process, materials, safety gear and post-processing:
//   FDM (his Prusa-style printer: the filament spools of js/printer.js), SLA, DLP, MSLA (resin, then
//   an IPA wash and a UV cure, in nitrile gloves), SLS (PA12 powder, depowdering, bead blasting),
//   DMLS/SLM (metal powder under argon, wire EDM or bandsaw off the build plate, heat treat, a
//   respirator), MJF (PA12 with fusing and detailing agents, cooling, unpacking), PolyJet
//   (photopolymer cartridges, waterjet support removal), binder jetting (powder and binder, curing,
//   sintering), DED (a robot arm laying wire under shielding gas, then machining), EBM (titanium
//   powder in a vacuum on a preheated bed, then powder recovery) and LOM (paper, glue and a knife,
//   then decubing). Each print visibly builds, layer by layer.

// --- Shared bits ---------------------------------------------------------------------------------
const wsPick = pick;

// The thing he asked for, named as what this machine makes ("An SLS-printed nylon hinge")
function madeName(prefix, material, make, fallback) {
      const what = String(make || '').replace(/^(an?|the|some|me)\s+/i, '').replace(/\b(on|with|using)\b.*$/i, '').trim();
      if (!what) return fallback;
      const clean = what.replace(new RegExp(`\\b${material}\\b`, 'i'), '').replace(/\s+/g, ' ').trim();
      const name = `${prefix} ${material} ${clean}`.replace(/\s+/g, ' ').trim();
      return (/^[aeiou]/i.test(name) || /^(FDM|SLA|SLS|MSLA|MJF|LOM|EBM)/.test(name) ? 'An ' : 'A ') + name.slice(0, 70);
    }

// A product sitting on a build plate (in the machine's own space), scaled to fit
// The machine drawn in metres stands at its real size: 1.6 units a metre (BUG-344: a unit a metre, 62 %). Its parts, its places and what a job
// lays on it are in its own metres
const WS_REAL = 1.6;
function wsReal(m) { m.scale.setScalar(WS_REAL); return m; }
function wsPartOn(model, name, size = 0.16, at = null) {
      const part = madePartModel(String(name).toLowerCase());
      const box = new THREE.Box3().setFromObject(part);
      const s = new THREE.Vector3();
      box.getSize(s);
      part.scale.setScalar(size / Math.max(0.01, s.x, s.y, s.z));
      const plate = (at || model.userData.plate || { y: 0.1 });
      part.position.set(plate.x || 0, plate.y || 0, plate.z || 0);
      return part;
    }

// The filament printer: where its gantry stands with the nozzle on the sheet; the print stands on the sheet, its height known (the nozzle
// went 9 cm through the bed, and the print stood over it)
const AM_NOZZLE = 0.194;
function amOnSheet(part) { part.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(part); part.userData.tall = b.max.y - b.min.y; part.position.y += part.position.y - b.min.y; return part; }
function wsGlowSet(mesh, k) {
      if (!mesh || !mesh.material) return;
      mesh.material.emissiveIntensity = (mesh.material.userData.glowMax || 2) * Math.max(0, Math.min(1, k));
    }

// The default powder-bed process: the recoater sweeps a fresh layer, the beam scans, the bed drops
// Scratch vectors for powderBedFrame (it runs every frame of a print)
const PB_TOP = new THREE.Vector3();
const PB_DIR = new THREE.Vector3();
const PB_UP = new THREE.Vector3(0, 1, 0);
function powderBedFrame(u, k, t, opts = {}) {
      const layers = opts.layers || 24;
      const f = k * layers, layer = Math.floor(f), lk = f - layer;
      const w = (u.winW || 0.5) * 0.4;
      if (u.recoater) u.recoater.position.x = lk < 0.3 ? -w + (lk / 0.3) * 2 * w : (lk < 0.35 ? w : -w);
      if (u.dot) {
        const s = Math.max(0, (lk - 0.35) / 0.65);
        const row = Math.floor(s * 6);
        u.dot.visible = lk > 0.35 && !opts.noBeam;
        u.dot.position.x = (row % 2 ? 1 - (s * 6 % 1) : s * 6 % 1) * w * 1.2 - w * 0.6;
        u.dot.position.z = -0.04 + row * 0.016;
        wsGlowSet(u.dot, 0.6 + Math.random() * 0.4);
      }
      if (u.dot && u.dot.parent && !opts.noBeam && !u.beam) {
        const geo = new THREE.CylinderGeometry(0.002, 0.009, 1, 6);
        const mat = u.dot.material.clone();
        mat.transparent = true;
        mat.opacity = 0.75;
        u.beam = new THREE.Mesh(geo, mat);
        u.dot.parent.add(u.beam);
      }
      if (u.beam) {
        u.beam.visible = Boolean(u.dot && u.dot.visible);
        if (u.beam.visible) {
          const top = PB_TOP.set(0, 0.22, 0);
          const bot = u.dot.position;
          const len = top.distanceTo(bot);
          u.beam.scale.set(1, len, 1);
          u.beam.position.copy(top).add(bot).multiplyScalar(0.5);
          u.beam.quaternion.setFromUnitVectors(PB_UP, PB_DIR.copy(top).sub(bot).normalize());
          wsGlowSet(u.beam, 0.7 + Math.random() * 0.3);
        }
      }
      if (u.bed) u.bed.position.y = -k * 0.03;
      if (u.window) wsGlowSet(u.window, opts.glow !== undefined ? opts.glow : 0.35 + (lk > 0.35 ? 0.4 : 0));
    }

function wsMachineIdle(u) {
      if (!u) return;
      if (u.dot) u.dot.visible = false;
      if (u.beam) u.beam.visible = false;
      if (u.window) wsGlowSet(u.window, 0);
      if (u.uv) wsGlowSet(u.uv, 0);
      if (u.tower) mmSetTower(u.tower, 'idle');
    }

// --- His hands on the work (shared with js/electronics.js) ----------------------------------------------
// Jeremiah: "his hands are empty ... you should be able to see his progress". The piece is carried to each
// machine in his hands (js/garage.js garageTake/garageSetDown and js/kelo-handoff.js: he reaches, his hands close
// on it, it is set down where the machine shows it), and a hand tool is picked up off its bench, used with its
// tip on the work and laid back where it was. The tools are real-size Blender models
// (tools/blender/workshop/bench_tools.py, assets/models/workshop/*.glb, CC0) in metres, drawn at 1.6 units a metre.
const WSH_U = 1.6;
const WSH_GLB = {};   // file -> { scene, failed, promise }
const WSH_SAYS_LINEAR = /^(metal-bench|metal-hand-tools|work-bench|weld-tools)$/;   // (their own code marks these colours as linear: js/metalbench.js, js/workbench.js, js/weldlook.js)
const WSH_X = new THREE.Vector3(1, 0, 0);
function wshGlb(file) {
      if (WSH_GLB[file]) return WSH_GLB[file];
      const rec = WSH_GLB[file] = { scene: null, failed: false, promise: null };
      if (typeof THREE.GLTFLoader !== 'function' || typeof document === 'undefined') { rec.failed = true; rec.promise = Promise.resolve(null); return rec; }
      rec.promise = new Promise(resolve => {
        try {
          new THREE.GLTFLoader().load('assets/models/workshop/' + file + '.glb', gltf => { rec.scene = WSH_SAYS_LINEAR.test(file) ? gltf.scene : keloModelColors(gltf.scene); resolve(rec.scene); },
            undefined, () => { rec.failed = true; resolve(null); });
        } catch (e) { rec.failed = true; resolve(null); }
      });
      return rec;
    }
// A tool from its loaded model (null until it has loaded): its own group in units, along +x from its butt;
// userData.grip / userData.tip are how far along it the hand holds it and its working end is (units)
function wshToolFrom(file) {
      const rec = wshGlb(file);
      if (!rec.scene) return null;
      const g = new THREE.Group(), c = rec.scene.clone(true);
      c.scale.setScalar(WSH_U);
      c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material = typeof woodGlbMat === 'function' ? woodGlbMat(o.material) : o.material; } });
      g.add(c);
      const at = n => { const o = rec.scene.getObjectByName(n); return o ? o.position.x * WSH_U : 0; };
      g.userData = { wshTool: file, grip: at('grip'), tip: at('tip_mark') };
      g.name = 'wsh-' + file;
      return g;
    }
// The tool lying at its place on a bench (host: the bench's model; rest: { tip: [x, y, z], dir: [x, y, z] } in its
// space). Laid there once it has loaded, and kept there: it is part of the bench, picked up and put back
function wshBenchTool(host, file, rest) {
      if (!host) return null;
      host.userData.wshTools = host.userData.wshTools || {};
      const have = host.userData.wshTools[file];
      if (have) return have.parent === host ? have : null;
      const lay = () => {
        if (host.userData.wshTools[file]) return host.userData.wshTools[file];
        const t = wshToolFrom(file);
        if (!t) return null;
        t.userData.rest = { tip: new THREE.Vector3(...rest.tip), dir: new THREE.Vector3(...rest.dir).normalize() };
        wshPoseTool(t, t.userData.rest.tip, t.userData.rest.dir);
        host.add(t);
        host.userData.wshTools[file] = t;
        return t;
      };
      const now = lay();
      if (!now) { const rec = wshGlb(file); if (rec.promise) rec.promise.then(() => { if (host.parent) lay(); }); }
      return now;
    }
// Its working end at tip, pointing along dir (both in its parent's space)
function wshPoseTool(tool, tip, dir) {
      const d = dir.clone().normalize();
      tool.quaternion.setFromUnitVectors(WSH_X, d);
      tool.position.copy(tip).addScaledVector(d, -tool.userData.tip);
    }
// Where his hand holds it, in the world
function wshGripWorld(tool, out = new THREE.Vector3()) {
      tool.updateMatrixWorld(true);
      return tool.localToWorld(out.set(tool.userData.grip, 0, 0));
    }
// A point in a model's own space, in the world
function wshWorld(model, x, y, z, out = new THREE.Vector3()) {
      model.updateMatrixWorld(true);
      return model.localToWorld(out.set(x, y, z));
    }
// His foot on a pedal (its middle in the pedal's own space 5 cm before it): returns the release (js/kelo-ik.js keloFootOn)
function wshFootOn(pedal) {
      if (typeof keloFootOn === 'undefined') return () => {};
      const p = new THREE.Vector3(), fn = () => { pedal.updateWorldMatrix(true, false); return pedal.localToWorld(p.set(0, 0.02, 0.05)); };
      keloFootOn.fn = fn;
      return () => { if (keloFootOn.fn === fn) keloFootOn.fn = null; };
    }
// Which side of a model he stands on (+1: its +z side, -1: its -z side): his front edge of a bench
function wshSide(model) {
      if (typeof keloGroup === 'undefined' || !keloGroup) return 1;
      model.updateMatrixWorld(true);
      return model.worldToLocal(keloGroup.position.clone()).z >= 0 ? 1 : -1;
    }

// His hands on points: fn() gives { l, r } world points (or one point for both), read every frame. Returns the
// release (his hands come off). held: they stay exactly on a thing that moves (a tool in his hand)
// (from the last target, his hands travel to the new one, never jump: a held target is followed exactly by
// js/kelo-ik.js, so a new one 74 cm from the last moved the hand there in one frame. Here they ease over the
// distance at about 0.75 m a second, then stay exactly on the new points)
const WSH_HAND_SPEED = 1.2;   // units a second (0.75 m/s), the average over the move
function wshHands(fn, held = true) {
      if (typeof setKeloReach !== 'function') return () => {};
      const K = typeof keloIK !== 'undefined' ? keloIK : null;
      const from = K ? { l: K.hasReachL && K.reachWL > 0.05 ? K.reachPosL.clone() : null, r: K.hasReachR && K.reachWR > 0.05 ? K.reachPosR.clone() : null } : null;
      const eased = from && (from.l || from.r) ? wshHandsEase(fn, from) : fn;
      setKeloReach(eased, 30 * 60000, { held });
      return () => { if (typeof clearKeloReach === 'function') clearKeloReach(eased); };
    }
function wshHandsEase(fn, from) {
      const ran = keloClock(), L = new THREE.Vector3(), R = new THREE.Vector3(), side = new THREE.Vector3();
      let ms = null, done = false;
      return () => {
        const p = fn();
        if (done || !p) return p;
        // (one point for both: each hand to its own side of it, as js/kelo-ik.js puts them, 9 cm each way)
        const both = p.isVector3;
        if (both && typeof keloBody !== 'undefined' && keloBody) { keloBody.updateMatrixWorld(true); side.setFromMatrixColumn(keloBody.matrixWorld, 0).multiplyScalar(0.09); }
        else side.set(0, 0, 0);
        const tl = both ? L.copy(p).sub(side) : p.l, tr = both ? R.copy(p).add(side) : p.r;
        if (ms === null) {
          const d = Math.max(from.l && tl ? from.l.distanceTo(tl) : 0, from.r && tr ? from.r.distanceTo(tr) : 0);
          ms = d / WSH_HAND_SPEED * 1000;
          if (ms < 60) { done = true; return p; }
        }
        const k = Math.min(1, ran() / ms);
        if (k >= 1) { done = true; return p; }
        const e = k * k * (3 - 2 * k);
        const ol = tl ? (from.l ? from.l.clone().lerp(tl, e) : tl.clone()) : null, or = tr ? (from.r ? from.r.clone().lerp(tr, e) : tr.clone()) : null;
        return { l: ol, r: or };
      };
    }
// A hand tool picked up off its bench, worked (work(k, t) -> { tip, dir } in the bench's space, his other hand on
// other(k, t) -> a world point or null) through a machineStep, and laid back in its place
async function wshUseTool(ctx, tool, { title, ms, work, other = null, speech = null, anim = null }) {
      if (!tool || !tool.userData.rest) {
        // (the tool's model is not loaded: his hands on the work itself)
        const free = other ? wshHands(() => other(0, 0), false) : () => {};
        try { await machineStep(ctx, title, ms, anim, speech); } finally { free(); }
        return;
      }
      const rest = tool.userData.rest, G = new THREE.Vector3();
      let k0 = 0, t0 = 0;
      const free = wshHands(() => { const r = wshGripWorld(tool, G); const l = other ? other(k0, t0) : null; return { l: l || null, r }; });
      const move = async (a, b, ms2) => ctx.animate(ms2, k => {
        const e = k * k * (3 - 2 * k);
        wshPoseTool(tool, a.tip.clone().lerp(b.tip, e).add(new THREE.Vector3(0, Math.sin(e * Math.PI) * 0.06, 0)), a.dir.clone().lerp(b.dir, e));
      });
      try {
        await ctx.wait(450);   // his hand goes to it where it lies
        const w0 = work(0, 0);
        await move(rest, w0, 650);
        await machineStep(ctx, title, ms, (k, t) => {
          k0 = k; t0 = t;
          const p = work(k, t);
          wshPoseTool(tool, p.tip, p.dir);
          if (anim) anim(k, t);
        }, speech);
        const w1 = work(k0, t0);
        await move(w1, rest, 650);
        await ctx.wait(250);
      } finally {
        wshPoseTool(tool, rest.tip, rest.dir);
        free();
      }
    }

// A piece into his hands from where it is shown (obj: hidden as his hands take it), and out of them into a
// place (obj: put there hidden, shown as he lets go). Without the hand-off code (js/kelo-handoff.js) the piece
// is just shown in its new place, as before.
function wshCanCarry() { return typeof garageTake === 'function' && typeof garageCanCarry === 'function' && garageCanCarry(); }
async function wshTake(obj) {
      if (!obj) return false;
      // (his hands already hold something else, a parcel or a gift: that stays in them, the piece stays where it is)
      if (typeof carriedObject !== 'undefined' && carriedObject && !wshHolding()) return false;
      if (!wshCanCarry()) { obj.visible = false; return false; }
      const ok = await garageTake(obj, obj);
      if (ok && typeof carriedObject !== 'undefined' && carriedObject) carriedObject.userData.wshPiece = true;
      return ok;
    }
async function wshPut(obj) {
      if (!obj) return;
      obj.visible = false;
      if (!wshCanCarry() || typeof carriedObject === 'undefined' || !carriedObject) { obj.visible = true; return; }
      await garageSetDown(obj);
    }
// Two points for his two hands, each to the hand on its side of him: given the wrong way round his arms crossed and
// stopped 36 cm short of a glove box's ports (BUG-155)
function wshPair(a, b) {
      if (typeof keloGroup === 'undefined' || !keloGroup) return { l: a, r: b };
      const y = keloGroup.rotation.y;
      return (b.x - a.x) * Math.cos(y) - (b.z - a.z) * Math.sin(y) >= 0 ? { l: a, r: b } : { l: b, r: a };
    }
// Right up to a deep machine's front (from the usual spot in front of it his arms end 35 cm short of the middle of one
// a metre deep, BUG-155). His next walk goes on from there
const WSH_CLOSE = 0.34;   // (units from its front to his middle)
async function wshStepIn(ctx, key) {
      const def = WORKSHOP_MACHINES[key];
      if (!def || !def.size || !ctx || !ctx.walk || def.building !== 'north' || typeof machineStand !== 'function') return;
      const s = machineStand(def), dx = s.x - def.at.x, dz = s.z - def.at.z, L = Math.hypot(dx, dz) || 1, d = def.size.d / 2 + WSH_CLOSE;
      if (d >= L) return;
      await ctx.walk(def.at.x + dx / L * d, def.at.z + dz / L * d);
      if (ctx.face) ctx.face(def.at.x, def.at.z);
    }
// Whether he has a piece of the job in his hands
function wshHolding() {
      return typeof carriedObject !== 'undefined' && Boolean(carriedObject && carriedObject.userData && carriedObject.userData.wshPiece);
    }
// A job stopped part way with its piece in his hands: set down on the floor in front of him, where it stays
async function wshLetGo() {
      if (typeof smtChinUp !== 'undefined') smtChinUp.on = false;
      if (!wshHolding() || typeof keloGroup === 'undefined') return false;
      const f = keloGroup.rotation.y, k = keloGroup.position;
      setCarriedObject(null, 0, { to: { x: k.x + Math.sin(f) * 0.45, y: k.y, z: k.z + Math.cos(f) * 0.45 } });
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      return true;
    }
// Whether this visit is over at this stop (an unattended cycle was just started: he leaves it running)
function wshLeaving() { return Boolean(typeof wsCycleRun !== 'undefined' && wsCycleRun && wsCycleRun.leave); }

// The print he is working on, wherever it is: on a printer's plate, in a station, or on the printer bench
function amFindPart(model) {
      let found = null;
      if (model) model.traverse(o => { if (!found && o.userData && o.userData.amPart) found = o; });
      return found;
    }
function amMark(part, name) { part.userData.amPart = true; part.userData.amName = name; return part; }

// Walk to a post-processing station and run it: ctx stop for goIntoWorkshop. The part comes in his hands from the
// printer (or the station before) and is set down in the station, his hands stay on it (or the station's basket
// or turntable) while it is worked, and he takes it out again for the next station. A station left running by
// itself keeps the part inside until he comes back for it (plan.collect: amCollect).
// The glove ports of the closed stations (their own space, js/machinemodels.js): the depowdering glove box
// (mmGloveBox 0.9 x 0.8 x 0.6, ports 0.2 off centre), the blast cabinet, the MJF processing station
const AM_PORTS = {
  depowder: [[-0.2, 0.975, 0.31], [0.2, 0.975, 0.31]],
  beadblast: [[-0.18, 1.0, 0.33], [0.18, 1.0, 0.33]],
  mjfstation: [[-0.24, 0.72, 0.4], [0, 0.72, 0.4]],
  waterjet: [[-0.18, 0.775, 0.34], [0.18, 0.775, 0.34]]
};
// His arms in the long rubber gloves of a closed station, in through its ports: right up to it, his hands to the rings, the gloves that hung in from
// them on his hands, on in to the piece (left) and to the gun over it (right); a sleeve from each ring to the glove's cuff. (He stood 45 cm off,
// his bare fingertips at the rims, for as long as it took.) Returns { out(): his arms out again, the gloves hang there }, or null
const AM_ARMS = { near: 0.46, deep: 0.21, inMs: 1100, wrist: 0.2 };   // (near: his middle that far before the rings, units: at 0.34 his face was 7 to 13 cm in the window; wrist: the sleeve ends that far up his forearm, under the cuff)
async function amPortArms(ctx, m, key, part) {
      const u = (m.userData.inner || m).userData, ports = AM_PORTS[key], set = typeof workGloves !== 'undefined' ? workGloves.port : null;
      if (!u.gloves || !ports || !set || typeof keloGroup === 'undefined' || !keloGroup || !(await workGloveLoad(set))) return null;
      const def = WORKSHOP_MACHINES[key], ring = i => wshWorld(m, ...ports[i], new THREE.Vector3()), mid = ring(0).add(ring(1)).multiplyScalar(0.5);
      // (straight before the ports, as the machine stands and not as he does: back from the glove bin he was still turning)
      const out = wshWorld(m, ports[0][0], ports[0][1], ports[0][2] + 1, new THREE.Vector3()).sub(ring(0)).setY(0).normalize(), to = mid.clone().addScaledVector(out, AM_ARMS.near);
      const s = { at: 0, to: 0 }, rings = [0, 1].map(() => new THREE.Vector3()), goal = [0, 1].map(() => new THREE.Vector3()), c = new THREE.Vector3(), box = new THREE.Box3();
      let tt = 0;
      const points = () => {
        const y = keloGroup.rotation.y, ax = Math.cos(y), az = -Math.sin(y);
        rings.forEach((r, i) => wshWorld(m, ...ports[i], r));
        const pr = wshPair(rings[0], rings[1]); part.updateMatrixWorld(true); box.setFromObject(part).getCenter(c);
        goal[0].set(c.x - ax * 0.07, c.y + 0.03, c.z - az * 0.07); goal[1].set(c.x + ax * 0.07, c.y + 0.12, c.z + az * 0.07);
        // (as deep as his arms reach, working it to and fro)
        [pr.l, pr.r].forEach((r, i) => { const g = goal[i].sub(r); g.setLength(Math.min(g.length(), AM_ARMS.deep) + 0.02 * Math.sin(tt * (i ? 2.1 : 1.3))).add(r); g.x += ax * 0.03 * Math.sin(tt * (i ? 1.7 : 0.9)); g.z += az * 0.03 * Math.sin(tt * (i ? 1.7 : 0.9)); });
        const k = smoothstep(s.at);
        return { l: pr.l.lerp(goal[0], k), r: pr.r.lerp(goal[1], k) };
      };
      const free = wshHands(points), sleeves = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.145, 1, 18, 1, true), workGloveMat(set.W, 'cuff')); o.visible = false; o.castShadow = true; o.userData.solidPass = 'the sleeve round his arm'; scene.add(o); return o; });
      const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tool = u.nozzle || u.brush, gun = tool && tool.position.clone();   // (what he works it with: the gun, the lance, the MJF station's brush)
      let on = true;
      const frame = () => {
        if (!on) return; tt = performance.now() / 1000;
        // (the gun in his right hand, not swaying by itself before it)
        if (tool && s.at > 0.9) { weldPalmWorld(a, keloRightHand); tool.parent.worldToLocal(a); tool.position.copy(a); }
        const pr = wshPair(wshWorld(m, ...ports[0], new THREE.Vector3()), wshWorld(m, ...ports[1], new THREE.Vector3()));
        [[keloLeftHand, pr.l], [keloRightHand, pr.r]].forEach(([h, r], i) => {
          const o = sleeves[i], e = h.parent; a.set(h.position.x, h.position.y + AM_ARMS.wrist, h.position.z); e.localToWorld(a);
          b.copy(r).sub(a); const L = b.length(); o.visible = set.left.at === 'on' && L > 0.03; if (!o.visible) return;
          o.position.copy(a).addScaledVector(b, 0.5); o.quaternion.setFromUnitVectors(up, b.divideScalar(-L)); o.scale.set(1, L, 1);
        });
        requestAnimationFrame(frame);
      };
      const glide = async (to, ms) => { const from = s.at; await keloTween(ms, k => { s.at = from + (to - from) * k; }); };
      // (straight up to it: a way planned to a place this close ends at the nearest free one, half a metre off)
      const P0 = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos ? { ...indoorTrip.pos } : null;
      const go = async p => { try { await tripWalk([p]); } catch (e) { console.warn('up to the ports', e && e.message); } if (ctx.face) ctx.face(def.at.x, def.at.z); };
      if (P0) await go({ x: to.x, y: P0.y, z: to.z });
      await ctx.wait(500);
      u.gloves.visible = false; set.st = m; set.key = key; set.busy = true; ['left', 'right'].forEach(k => { Object.assign(set[k], { at: 'on', by: null, key: '' }); set[k].group.userData.solidPass = 'on his hands'; }); if (tool) tool.userData.solidPass = 'in his hand';   // (they pushed him back from it, 32 to 50 cm)
      if (typeof smtChinUp !== 'undefined') smtChinUp.on = true; frame(); await glide(1, AM_ARMS.inMs); await ctx.wait(700); if (typeof skinAway !== 'undefined') skinAway.still = true;
      return { out: async () => { if (typeof smtChinUp !== 'undefined') smtChinUp.on = false; if (typeof skinAway !== 'undefined') skinAway.still = false; if (gun) { tool.position.copy(gun); delete tool.userData.solidPass; } await glide(0, AM_ARMS.inMs); on = false; sleeves.forEach(o => { scene.remove(o); o.geometry.dispose(); }); set.busy = false; workGloveSettle(set); u.gloves.visible = true; free(); if (P0) await go(P0); } };
    }
function postStop(key, title, ms, anim, opts = {}) {
      return {
        key, opts, act: async ctx => {
          const m = ctx.model;
          const u = m ? m.userData : {};
          if (opts.consume) for (const [k, n] of Object.entries(opts.consume)) useWorkshopSupply(k, n, title);
          let part = null;
          const host = m && (m.userData.inner || m);
          const oven = (key === 'furnace' || key === 'waterjet') && host && host.userData.doorTurn ? host.userData : null, lid = key === 'waterjet';
          if (oven && opts.part) { ctx.say(lid ? 'Lifting the lid' : 'Opening the furnace'); await amDoor(ctx, oven, true); }
          if (opts.part) await wshStepIn(ctx, key);
          const hood = key === 'cure' && host && host.userData.lid ? host : null;   // (the cure's hood: off, the part on the turntable, on again)
          if (hood && opts.part) await amCover(ctx, hood, true, AM_COVER.cure);
          if (host && opts.part) {
            part = amFindPart(host);
            if (!part) {
              // (the piece in his hands, the cake or the build plate with the part on it, goes in as itself)
              const held = wshHolding() && carriedObject.userData.amName ? carriedObject : null;
              // (a finished piece left here by the last job went into his things then: this one takes its place)
              host.children.filter(c => c.userData && c.userData.amKept).forEach(c => host.remove(c));
              part = amMark(held ? amPieceLike(held, host) : wsPartOn(host, opts.part, opts.size || 0.14), opts.part);
              host.add(part);
              if (wshHolding()) { if (lid && typeof smtChinUp !== 'undefined') smtChinUp.on = true; await wshPut(part); if (lid && typeof smtChinUp !== 'undefined') smtChinUp.on = false; } else part.visible = true;   // (in under the waterjet's lid, his chin up from its edge)
            }
          }
          // (opts.clean: the station that takes the last powder or gel off it, or a hot one. The part is in: his gloves
          // come off here, before he starts it, and he takes it out clean with bare hands)
          if (oven && amDoorIsOpen(oven)) { ctx.say(lid ? 'Shutting the lid' : 'Shutting the furnace'); await amDoor(ctx, oven, false); await wshStepIn(ctx, key); }
          if (hood) await amCover(ctx, hood, false);
          if (opts.clean) await nitrileDone(ctx, key);
          // his hands on the part (or on the station) while it is worked; in a glove box, in its gloves at the ports,
          // working the part inside (the part itself is out of his reach behind the glass: 50-80 cm live)
          const P = new THREE.Vector3(), ports = m && AM_PORTS[key];
          let tt = 0;
          const arms = ports && part ? await amPortArms(ctx, m, key, part) : null;
          // (the cure's hood is shut on it: his hands on its base before it, they went through the hood to the part, and his head after them)
          // (held: a waiting or checking clip no longer folds his arms away from it)
          const free = arms ? () => {} : hood ? wshHands(() => wshPair(wshWorld(host, -0.13, 0.03, 0.16), wshWorld(host, 0.13, 0.03, 0.16))) : oven && oven.temp ? wshHands(() => ({ l: null, r: oven.temp.getWorldPosition(P) })) : ports ? wshHands(() => wshPair(wshWorld(m, ports[0][0] + Math.sin(tt * 2.1) * 0.015, ports[0][1], ports[0][2] - 0.02 - Math.abs(Math.sin(tt * 1.3)) * 0.02), wshWorld(m, ports[1][0] + Math.cos(tt * 1.7) * 0.015, ports[1][1], ports[1][2] - 0.02 - Math.abs(Math.cos(tt * 1.1)) * 0.02)))
            : part ? wshHands(() => { part.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(part).getCenter(P); const y = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.rotation.y : Math.PI, ax = Math.cos(y) * 0.06, az = -Math.sin(y) * 0.06; return { l: c.clone().add(new THREE.Vector3(-ax, 0.02, -az)), r: c.clone().add(new THREE.Vector3(ax, 0.02, az)) }; }) : () => {};
          const offFoot = u.pedal ? wshFootOn(u.pedal) : () => {};   // (the jet runs while his foot is on its switch)
          const cake = part && opts.decake ? part.getObjectByName('amCake') : null, full = cake && cake.scale.clone();
          try { await machineStep(ctx, title, ms, (k, t) => { tt = t; if (anim) anim(u, k, t, part); if (cake) { cake.visible = k < 0.95; cake.scale.copy(full).multiply(P.set(1 - k * 0.5, Math.max(0.01, 1 - k), 1 - k * 0.5)); } }, opts.speech); } finally { if (arms) await arms.out(); free(); offFoot(); if (u.pedal) u.pedal.rotation.x = 0; }
          if (cake && cake.parent) cake.parent.remove(cake);
          if (wshLeaving()) { await nitrileDone(ctx); return true; }   // (it runs by itself with the part inside: he comes back for it)
          // (cut off its build plate: the plate stays in the station, the part comes out alone)
          if (part && opts.offPlate) amOffPlate(part, host);
          // (the last station: the finished part stays where it is, shown)
          if (part && opts.keep) { part.userData.amPart = false; part.userData.amKept = true; if (opts.after) opts.after(u); machineSkill(key, 3); return true; }
          if (part && part.parent && key === 'furnace') await gloveFor(ctx, 'heat', key, 'Still hot: the long gloves on.');
          if (oven && part && part.parent) { await amDoor(ctx, oven, true); await wshStepIn(ctx, key); }
          if (hood && part && part.parent) await amCover(ctx, hood, true, AM_COVER.cure);
          if (part && part.parent) { if (!(await wshTake(part)) && part.parent) part.parent.remove(part); }
          if (hood) await amCover(ctx, hood, false);
          if (oven && amDoorIsOpen(oven)) await amDoor(ctx, oven, false);
          if (part && part.parent && !part.visible) part.parent.remove(part);
          if (opts.after) opts.after(u);
          machineSkill(key, 3);
          if (key === 'furnace') await amCoolDown(ctx);
          return true;
        }
      };
    }

// --- Out of the big printers in his hands --------------------------------------------------------------
// What comes out of a big printer when he collects it, in his hands: the part in its powder cake, or on its build
// plate (sizes in units, 1.6 a metre; all well under 25 kg, so by hand):
//   DMLS: EOS M 290 build plate 250 x 250 x 25 mm steel, about 12 kg with the part (est. from the maker's plate size)
//   EBM: Arcam Q10 start plate 150 x 150 x 10 mm stainless, about 2 kg, in its sintered cake
//   binder: the ExOne InnoventX job box, 160 x 65 x 65 mm of build, about 4 kg with the powder
//   SLS, MJF, PolyJet: the part itself (dug out of the cake or lifted off the tray); LOM: the block on its plate
const AM_OUT = {
  sls: { at: 'chamber', cake: { w: 0.26, h: 0.2, d: 0.2, mat: 'powder' } },
  dmls: { at: 'chamber', plate: { w: 0.4, t: 0.04, d: 0.4 } },
  ebm: { at: 'chamber', plate: { w: 0.24, t: 0.016, d: 0.24 }, cake: { w: 0.24, h: 0.14, d: 0.24, mat: 'tiPowder' } },
  binder: { at: 'chamber', box: { w: 0.3, h: 0.14, d: 0.14 } },
  mjf: { at: 'unit' },
  polyjet: { at: 'tray' },
  lom: { at: 'stack', plate: { w: 0.34, t: 0.01, d: 0.26 }, cake: { w: 0.3, h: 0.07, d: 0.22, mat: 'paper' } }
};
// The piece built as it comes out (its bottom at y 0): a plate or a box under the part, or the cake round it
function amPiece(key, name, size = 0.14) {
      const o = AM_OUT[key] || {}, g = new THREE.Group();
      let y = 0;
      if (o.plate) { const pl = mmBox(g, o.plate.w, o.plate.t, o.plate.d, 'steel', 0, 0, 0); pl.name = 'amPlate'; y = o.plate.t; }
      if (o.box) { mmBox(g, o.box.w, 0.01, o.box.d, 'steel', 0, 0, 0); [-1, 1].forEach(s => { mmBox(g, o.box.w, o.box.h, 0.01, 'steel', 0, 0, s * o.box.d / 2); mmBox(g, 0.01, o.box.h, o.box.d, 'steel', s * o.box.w / 2, 0, 0); }); y = 0.01; }
      const part = wsPartOn(g, name, Math.min(size, o.box ? o.box.d * 0.9 : size), { y });
      part.name = 'amPartMesh';
      g.add(part);
      if (o.cake) { const c = mmBox(g, o.cake.w, o.cake.h, o.cake.d, o.cake.mat, 0, y, 0); c.name = 'amCake'; }
      return g;
    }
// A copy of what he carries, to set into a station (at its plate), as itself
function amPieceLike(held, host) {
      const c = held.clone(true);
      c.userData = { amPart: true, amName: held.userData.amName };
      const p = host.userData.plate || { y: 0.1 };
      c.position.set(p.x || 0, p.y || 0, p.z || 0);
      c.rotation.set(0, 0, 0);
      // (at the size it has in his hands: the machine it goes into has a scale of its own)
      host.updateWorldMatrix(true, false); c.scale.divide(host.getWorldScale(new THREE.Vector3()));
      return c;
    }
// Cut off its build plate: the plate stays in the station where it lies (the last one there)
function amOffPlate(part, host) {
      const pl = part.getObjectByName('amPlate');
      if (!pl) return;
      host.children.filter(c => c.userData && c.userData.amOldPlate).forEach(c => host.remove(c));
      host.attach(pl);
      pl.userData.amOldPlate = true;
    }
const AM_TRAY_Z = 0.13;   // (the PolyJet prints it near the front edge of its tray, in his reach)
// --- The printers' doors (BUG-163) ----------------------------------------------------------------------
// He opens the chamber (or the PolyJet's lid) by its handle, from beside it, clear of its swing, and shuts it again when
// the build is out: with the piece in one arm, his other hand on the handle.
const AM_DOOR_OPEN = -1.8, AM_LID_OPEN = -0.4;   // (the lid's handle stays in his reach)
const amDoorIsOpen = u => Boolean(u && u.doorTurn && Math.abs(u.doorTurn.userData.at || 0) > 0.01);
function amDoorSet(u, a) {
      const { doorHinge: h, doorTurn: t, doorLeaf: leaf } = u;
      // (the machine is stretched to its real size, not the same each way: the leaf is stretched as it is built, then
      // turned, or it would change its length as it opens)
      const sc = h.parent.getWorldScale(new THREE.Vector3());
      h.scale.set(1 / sc.x, 1 / sc.y, 1 / sc.z); leaf.scale.copy(sc);
      if (u.doorGrip.up) t.rotation.x = a; else t.rotation.y = a;
      t.userData.at = a;
      [h, t, leaf].forEach(o => o.updateMatrix());
      h.updateMatrixWorld(true);
    }
// He goes along with the leaf, his hand on its handle, beside its free edge: how far it has swung comes from how far he has come, so his hand never
// leaves it. Opening, he lets go of it past AM_DOOR_PUSH and it swings on by itself; shutting, he brings it all the way. Past its edge by side, in front
// of its face by out (units), from the shut door to the open one. False: no room to walk round there (then as before, from where he stands).
const AM_DOOR_PUSH = -1.2, AM_DOOR_SPEED = 1.7, AM_DOOR_BESIDE = { side: [0.42, 0.44], out: [0.62, 0.1] };
function amDoorBeside(u, G, a) {
      const g = u.doorGrip, B = g.beside || AM_DOOR_BESIDE, k = Math.min(1, a / AM_DOOR_OPEN), was = u.doorTurn.userData.at || 0, L = (x, z) => G.worldToLocal(u.doorLeaf.localToWorld(new THREE.Vector3(x, g.y, z)));
      amDoorSet(u, a);
      const h = L(g.x, g.z), n = L(g.x, g.z + 1).sub(h).setY(0).normalize(), e = L(g.x + 1, g.z).sub(h).setY(0).normalize();
      amDoorSet(u, was);
      const side = B.side[0] + (B.side[1] - B.side[0]) * k, out = B.out[0] + (B.out[1] - B.out[0]) * k;
      return { x: h.x + e.x * side + n.x * out, z: h.z + e.z * side + n.z * out, a };
    }
async function amDoorAlong(ctx, u, from, to) {
      const G = amGroup(ctx), open = to !== 0;
      if (!G || !ctx.walk || typeof ctx.world !== 'function' || typeof tripWalk !== 'function' || typeof indoorTrip === 'undefined' || !indoorTrip.active || typeof keloGroup === 'undefined' || !keloGroup) return false;
      const N = 14, end = open ? AM_DOOR_PUSH : to, P = Array.from({ length: N + 1 }, (_, i) => amDoorBeside(u, G, from + (end - from) * i / N));
      const clear = (a, b) => { if (typeof routeInsideOrNull !== 'function' || !ctx.site) return true; try { const r = routeInsideOrNull(ctx.site, a, b); return Boolean(r && r.length === 1); } catch (e) { return false; } };
      for (let i = 0; i < N; i += 2) if (!clear(P[i], P[i + 2])) return false;
      const here = () => G.worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3())), grip = () => u.doorLeaf.localToWorld(new THREE.Vector3(u.doorGrip.x, u.doorGrip.y, u.doorGrip.z));
      if (!open) {
        // (round the free edge of the open leaf, which stands between him and its handle)
        const h = G.worldToLocal(u.doorHinge.getWorldPosition(new THREE.Vector3())), r = Math.hypot(P[0].x - h.x, P[0].z - h.z), m = amDoorBeside(u, G, from * 0.55), k = r / Math.hypot(m.x - h.x, m.z - h.z);
        await ctx.walk(h.x + (m.x - h.x) * k, h.z + (m.z - h.z) * k);
      }
      await ctx.walk(P[0].x, P[0].z);
      const k0 = here();
      if (Math.hypot(k0.x - P[0].x, k0.z - P[0].z) > 0.05) await amWalkLegs(ctx, [P[0]]);
      const f = G.worldToLocal(grip()), q0 = here(), want = Math.atan2(f.x - q0.x, f.z - q0.z);
      if (ctx.face) ctx.face(f.x, f.z);
      for (let i = 0; i < 90 && typeof keloNextFrame === 'function' && Math.cos(keloGroup.rotation.y - want) < 0.999; i++) await keloNextFrame();
      await ctx.wait(150);
      const obj = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.parent === keloGroup ? carriedObject : null, mine = open ? 'r' : 'l', other = open ? 'l' : 'r', K = new THREE.Vector3();
      let keep = null, at = 0, gone = false, on = false;
      if (obj && typeof keloPalmLocal === 'function') { keep = keloPalmLocal(other === 'l' ? keloLeftHand : keloRightHand, new THREE.Vector3()).clone(); obj.userData.armHold = { p: obj.position.clone(), q: obj.quaternion.clone() }; }
      const D = [0]; for (let i = 1; i <= N; i++) D[i] = D[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
      // (as far as he has come along his way round: never back)
      const follow = () => {
        if (!on) return;
        const q = here(); let best = Infinity, d = at;
        for (let i = 0; i < N; i++) {
          const vx = P[i + 1].x - P[i].x, vz = P[i + 1].z - P[i].z, l = D[i + 1] - D[i] || 1, s = Math.max(0, Math.min(1, ((q.x - P[i].x) * vx + (q.z - P[i].z) * vz) / (l * l))), e = Math.hypot(P[i].x + vx * s - q.x, P[i].z + vz * s - q.z);
          if (e < best) { best = e; d = D[i] + l * s; }
        }
        if (d > at) at = d;
        amDoorSet(u, from + (end - from) * at / D[N]);
      };
      const free = wshHands(() => { follow(); return { [mine]: gone ? null : grip(), [other]: keep ? keloGroup.localToWorld(K.copy(keep)) : null }; });
      const iv = setInterval(() => { const p = indoorTrip.path && indoorTrip.path[0]; if (!on || !p) return; const y = keloGroup.rotation.y; indoorTrip.back = (p.x - indoorTrip.pos.x) * Math.sin(y) + (p.z - indoorTrip.pos.z) * Math.cos(y) < 0; }, 50);
      try {
        await ctx.wait(550);
        on = true;
        indoorTrip.faceFn = () => { const q = grip(); return Math.atan2(q.x - indoorTrip.pos.x, q.z - indoorTrip.pos.z); };
        await tripWalk(P.slice(1).map(q => ctx.world(q.x, q.z)), AM_DOOR_SPEED);
        follow(); on = false;
        const a0 = u.doorTurn.userData.at || 0;
        if (open) { gone = true; await ctx.animate(900, k => amDoorSet(u, a0 + (to - a0) * k * (2 - k))); }
        else if (Math.abs(a0 - to) > 1e-4) await ctx.animate(250, k => amDoorSet(u, a0 + (to - a0) * k));
        amDoorSet(u, to);
      } finally { on = false; clearInterval(iv); indoorTrip.faceFn = null; indoorTrip.back = false; free(); if (obj) delete obj.userData.armHold; }
      await ctx.wait(300);
      return true;
    }
// A step back from a machine, his face to it (or up to there, when he comes from further off), and turned to it before he goes on
async function amStepBack(ctx, def, x, z) {
      const G = amGroup(ctx), trip = typeof indoorTrip !== 'undefined' && indoorTrip.active && G, c = trip ? ctx.world(def.at.x, def.at.z) : null, me = trip ? G.worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3())) : null;
      const near = trip && Math.hypot(me.x - x, me.z - z) < 0.6 && Math.hypot(x - def.at.x, z - def.at.z) > Math.hypot(me.x - def.at.x, me.z - def.at.z), look = () => Math.atan2(c.x - indoorTrip.pos.x, c.z - indoorTrip.pos.z), iv = near ? setInterval(() => { indoorTrip.back = true; }, 50) : 0;
      try { if (near) { indoorTrip.faceFn = look; indoorTrip.back = true; } await ctx.walk(x, z); } finally { if (near) { clearInterval(iv); indoorTrip.faceFn = null; indoorTrip.back = false; } }
      if (ctx.face) ctx.face(def.at.x, def.at.z);
      for (let i = 0; trip && i < 90 && typeof keloNextFrame === 'function' && Math.cos(keloGroup.rotation.y - look()) < 0.999; i++) await keloNextFrame();
    }
async function amDoor(ctx, u, open) {
      if (!u || !u.doorTurn || amDoorIsOpen(u) === open) return;
      const g = u.doorGrip, G = amGroup(ctx), to = open ? (g.up ? g.open || AM_LID_OPEN : AM_DOOR_OPEN) : 0, from = u.doorTurn.userData.at || 0;
      if (!g.up && await amDoorAlong(ctx, u, from, to)) return;
      const off = g.up && g.back && ctx.def && ctx.walk ? ctx.def : null;   // (a hood that swings out in front of him: he steps back as it comes up, and in again as it goes down; his head was in its pane)
      const away = off && { x: off.at.x + Math.sin(off.at.ry || 0) * g.back, z: off.at.z + Math.cos(off.at.ry || 0) * g.back }, home = off && machineStand(off);
      if (off) await amStepBack(ctx, off, (open ? home : away).x, (open ? home : away).z);
      else if (g.up && ctx.def) await wshStepIn(ctx, ctx.def.key);   // (a deep lid: from the usual spot its handle left his hand after 3 degrees)
      const P = new THREE.Vector3(), grip = () => u.doorLeaf.localToWorld(P.set(g.x, g.y, g.z));
      if (G && ctx.walk && typeof keloGroup !== 'undefined' && keloGroup && !g.up) {
        // (beside the shut handle, on the side away from the hinges: the leaf swings away from him, his hand goes with it)
        amDoorSet(u, 0);
        const h0 = G.worldToLocal(grip().clone()), h = h0.clone(), n = G.worldToLocal(u.doorLeaf.localToWorld(new THREE.Vector3(g.x, g.y, g.z + 1))).sub(h0).setY(0).normalize();
        const k = G.worldToLocal(u.doorLeaf.localToWorld(new THREE.Vector3(g.x + 1, g.y, g.z))).sub(h0).setY(0).normalize();
        amDoorSet(u, from);
        if (!open) h.copy(G.worldToLocal(grip().clone()));   // (shutting it: by the handle where it is now, past the leaf's free edge)
        const me = G.worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3()));
        for (const [side, out] of open ? [[0.42, 0.62], [0.3, 0.75], [0.2, 0.9]] : [[0.4, 0.42], [0.55, 0.2], [0.7, 0]]) {
          const q = { x: h.x + k.x * side + n.x * out, z: h.z + k.z * side + n.z * out };
          let ok = true;
          try { ok = typeof routeInsideOrNull !== 'function' || !ctx.site || Boolean(await (typeof wsRouteInside === 'function' ? wsRouteInside : routeInsideOrNull)(ctx.site, { x: me.x, z: me.z }, q)); } catch (e) { ok = false; }
          if (!ok) continue;
          await ctx.walk(q.x, q.z);
          break;
        }
        const f = G.worldToLocal(grip().clone()), q0 = G.worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3()));
        if (ctx.face) ctx.face(f.x, f.z);
        // (turned to it before he reaches: reaching as he turned, his hands changed over on their way)
        const want = Math.atan2(f.x - q0.x, f.z - q0.z);
        for (let i = 0; i < 90 && typeof keloNextFrame === 'function' && Math.cos(keloGroup.rotation.y - want) < 0.999; i++) await keloNextFrame();
        await ctx.wait(150);
      }
      // the piece stays in the crook of one arm, that hand on it where it holds it
      const obj = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.parent === keloGroup ? carriedObject : null;
      const mine = open ? 'r' : 'l', other = open ? 'l' : 'r';   // (the hand on the side the handle swings to; what fits one fist is in the other)
      let keep = null;
      if (obj && typeof keloPalmLocal === 'function') {
        keep = keloPalmLocal(other === 'l' ? keloLeftHand : keloRightHand, new THREE.Vector3()).clone();
        obj.userData.armHold = { p: obj.position.clone(), q: obj.quaternion.clone() };
      }
      const K = new THREE.Vector3();
      // (out of his arm's reach he lets it go, and it swings the rest of the way by itself)
      const S = new THREE.Vector3(), arm = typeof KELO_UPPER_ARM === 'number' ? KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM + 0.12 : Infinity;
      let gone = false, moving = false;
      const free = wshHands(() => {
        const q = grip();
        if (moving && !gone && arm < Infinity) gone = keloGroup.localToWorld(S.set(open ? KELO_SHOULDER.x : -KELO_SHOULDER.x, KELO_SHOULDER.y, 0)).distanceTo(q) > arm * keloGroup.scale.x;
        return { [mine]: gone ? null : q, [other]: keep ? keloGroup.localToWorld(K.copy(keep)) : null };
      });
      const chin = g.up && !off && typeof smtChinUp !== 'undefined';   // (his face back from a lid's edge as it goes by)
      try {
        if (chin) smtChinUp.on = true;
        await ctx.wait(550);
        moving = true;
        let step = null;
        const go = () => { if (off && !step) step = amStepBack(ctx, off, (open ? away : home).x, (open ? away : home).z); };
        if (!open) go();
        await ctx.animate(off ? 1600 : g.up ? 900 : 1500, e => { const k = e * e * (3 - 2 * e); amDoorSet(u, from + (to - from) * k); if (k > 0.26) go(); });   // (its foot has come up toward his arm before he gives way)
        go();
        amDoorSet(u, to);
        if (step) await step;
      } finally { free(); if (chin) smtChinUp.on = false; }
      await ctx.wait(300);
      if (obj) delete obj.userData.armHold;
      if (off) await wshToStand(ctx, off.key);
    }
// Where it comes out of the printer, in the printer's space
function amOutAt(key, u, inner = null) {
      const o = AM_OUT[key] || {};
      if (o.at === 'chamber' && u.chamber) return u.chamber.position.clone();
      if (o.at === 'unit' && u.unit) { u.unit.updateWorldMatrix(true, false); const at = u.unit.localToWorld(new THREE.Vector3(0, 0.67, 0)), own = inner || u.unit.parent; own.updateWorldMatrix(true, false); return own.worldToLocal(at); }   // (where the unit stands now, left in the aisle too: its place in the building taken for one in the printer, the part came from 18 m away)
      if (o.at === 'tray' && u.tray) return u.tray.position.clone().add(new THREE.Vector3(0, 0.012, AM_TRAY_Z));
      const p = u.plate || { y: 0.5 };
      return new THREE.Vector3(p.x || 0, p.y || 0.5, p.z || 0);
    }
// What clings to a part as it comes out of the big printers: loose powder, or uncured resin and gel. He lifts it out in
// nitrile gloves and keeps them on until it is in the station that cleans it (postStop opts.clean).
const AM_DIRTY = {
  sls: 'It is packed in loose nylon powder: gloves on.', mjf: 'It is packed in loose nylon powder: gloves on.',
  dmls: 'Metal powder all over it: gloves on.', binder: 'Metal powder all over it: gloves on.', ebm: 'Titanium powder all over it: gloves on.',
  polyjet: 'Sticky with gel and uncured resin: gloves on.'
};
// Out of the furnace, or the DED cell, in his heat gloves: onto the firebrick by the glove stand until bare hands can take it
async function amCoolDown(ctx) {
      if (typeof gloveTray !== 'function' || !workGloveWorn()) return;
      if (!(await gloveTray(ctx, { title: 'Letting it cool on the firebrick', speech: 'A minute on the brick before I touch it with bare hands.', ms: 2500, hot: 0.45 })) && !wshHolding()) await gloveDone(ctx);
    }
// Collecting what a station did by itself (the wire EDM, the furnace), with the job's own part in it: in nitrile gloves out
// of the wet tank, in heat gloves out of the furnace. (It was collected as out of the printer: a new part taken from 12 m away)
async function amStationCollect(ctx, title, name, size) {
      const key = ctx.def.key, m = ctx.model, host = m.userData.inner || m, hot = key === 'furnace', rec = wsCycleRun && wsCycleRun.rec, stop = rec && (wsCycleRun.plan && wsCycleRun.plan.stops || [])[rec.stopIdx || 0], opts = stop && stop.opts || {};
      await gloveFor(ctx, hot ? 'heat' : 'nitrile', key, hot ? 'Still hot inside: the long gloves on.' : 'Wet from the tank, and the metal dust sticks: gloves on.');
      ctx.say(hot ? 'Taking the part out of the furnace' : key === 'edm' ? 'Taking the part and the plate out of the tank' : title);
      let part = amFindPart(host);
      if (!part) { part = amMark(wsPartOn(host, name, opts.size || size), name); host.add(part); }   // (after a reload)
      if (opts.offPlate) amOffPlate(part, host);
      if (hot && host.userData.doorTurn) await amDoor(ctx, host.userData, true);
      await wshStepIn(ctx, key);
      await ctx.wait(300);
      await wshTake(part); if (part.parent) part.parent.remove(part);
      if (opts.after) opts.after(m.userData);
      machineSkill(key, 3);
      if (hot && amDoorIsOpen(host.userData)) await amDoor(ctx, host.userData, false);
      if (hot) await amCoolDown(ctx);
    }
// Collecting a big printer's build (js/machines.js wsCollectCycle, plan.collect): the machine idled, the build unit
// rolled out by its handle (MJF), then the piece lifted out into his hands. size: the part's size
async function amBigCollect(ctx, title, key, name, size = 0.14) {
      const m = ctx.model;
      if (!m) return;
      if (ctx.def && ctx.def.key !== key) return amStationCollect(ctx, title, name, size);
      const inner = m.userData.inner || m, u = inner.userData;
      if (AM_DIRTY[key]) await nitrileFor(ctx, key, AM_DIRTY[key]);
      ctx.say(title);
      if (u.tower) mmSetTower(u.tower, 'idle');
      if (u.window) wsGlowSet(u.window, 0);
      let parked = false;
      if (key === 'mjf' && u.unit) {
        // (out of its bay by its handle, he walks backward with it until it is clear of the printer)
        const G = amGroup(ctx), z0 = u.unit.position.z, outZ = z0 + 0.72;
        if (G && ctx.walk && typeof keloGroup !== 'undefined' && keloGroup) {
          u.unit.updateMatrixWorld(true);
          const out = G.worldToLocal(u.unit.parent.localToWorld(new THREE.Vector3(u.unit.position.x, 0, outZ)));
          amAttachUpright(G, u.unit);
          await amSlideUnit(ctx, u.unit, out, 'pull', amUnitSize(ctx, u.unit).hd, false);
          if (ctx.face) ctx.face(u.unit.position.x, u.unit.position.z);
        } else {
          const handle = new THREE.Vector3(), free = wshHands(() => { u.unit.updateMatrixWorld(true); return u.unit.localToWorld(handle.set(0, 0.55, 0.245)); });
          try { await ctx.wait(400); await ctx.animate(2200, k => { u.unit.position.z = z0 + (outZ - z0) * k * k * (3 - 2 * k); }); } finally { free(); }
        }
        // the build unit pushed on its casters to the processing station, where it is unpacked (HP's way)
        parked = await amUnitToStation(ctx, u.unit);
      }
      const piece = amMark(amPiece(key, name, size), name);
      if (parked) {
        // (out of the unit's top, where it stands by the station; parked turned in the gap, out of its end toward him,
        // 0.08 in from that end as drawn: its middle would be past his reach from the aisle)
        const G = amGroup(ctx), pk = u.unit.userData.amPark;
        G.add(piece);
        let lx = 0;
        if (pk && !pk.across) { u.unit.updateMatrixWorld(true); const e = u.unit.localToWorld(new THREE.Vector3(1, 0, 0)).sub(u.unit.localToWorld(new THREE.Vector3(0, 0, 0))); const ed = G.worldToLocal(e.add(G.getWorldPosition(new THREE.Vector3()))); lx = (ed.x * pk.d.x + ed.z * pk.d.z > 0 ? -1 : 1) * 0.17; }
        piece.position.copy(G.worldToLocal(u.unit.localToWorld(new THREE.Vector3(lx, 0.67, 0))));
      } else {
        piece.position.copy(amOutAt(key, u, inner));
        inner.add(piece);
        // (the print lying on the tray is this very part: it goes as he comes to take it, not while he puts his gloves on)
        const lay = u.tray && u.tray.getObjectByName('amTrayDone'); if (lay) lay.parent.remove(lay);
      }
      if (key !== 'mjf' && u.doorTurn) { ctx.say(u.doorGrip.up ? 'Lifting the lid' : 'Opening the chamber door'); await amDoor(ctx, u, true); }
      ctx.say(key === 'mjf' ? 'Digging the part out of the build unit' : key === 'polyjet' ? 'Taking the part off the tray' : 'Lifting it out');
      if (key !== 'mjf') await wshStepIn(ctx, key);
      // (it comes up out of the powder in the unit, not onto it from nowhere)
      if (key === 'mjf') { const y1 = piece.position.y, y0 = y1 - 0.45 * (parked ? 1.6 : 0.6); piece.userData.popOk = 'dug up out of its powder'; await ctx.animate(900, k => { piece.position.y = y0 + (y1 - y0) * k * k * (3 - 2 * k); }); }
      await ctx.wait(400);
      if (typeof smtChinUp !== 'undefined') smtChinUp.on = true;   // (in through a door or under a lid)
      await wshTake(piece);
      if (typeof smtChinUp !== 'undefined') smtChinUp.on = false;
      if (piece.parent) piece.parent.remove(piece);
      if (amDoorIsOpen(u)) { ctx.say(u.doorGrip.up ? 'Shutting the lid' : 'Shutting the chamber door'); await amDoor(ctx, u, false); ctx.say('Taking it to the next station'); }
      if (key === 'mjf' && u.unit && !parked && u.unit.parent === inner) {
        const z1 = u.unit.position.z;
        await ctx.animate(1600, k => { u.unit.position.z = z1 + (MJF_BAY_Z - z1) * k * k * (3 - 2 * k); });
      }
    }
// Moving the MJF build unit on its casters (the unit with its cake is far over 25 kg: never lifted, only rolled).
// The way is planned for the unit as well as for him (js/basements.js routeInsideWith, with the room its footprint
// needs round every machine), and the unit rolls along the very line he walked: tow, it trails a fixed length behind
// him on his own track (his right hand on its handle, its handle toward him), so it never cuts a corner he went
// round; push, it rolls that length ahead of him along the planned line (both hands on its back). To (lx, lz)
// Workshop-local, his face toward (fx, fz). False (the unit left where it is) when no way is wide enough for it.
async function amPushUnit(ctx, unit, lx, lz, fx, fz, mode = 'tow', opts = {}) {
      const G = amGroup(ctx);
      if (!ctx.walk || !G || typeof keloGroup === 'undefined') return false;
      const K = new THREE.Vector3(), U = new THREE.Vector3();
      const kelo = () => { G.worldToLocal(keloGroup.getWorldPosition(K)); return { x: K.x, z: K.z }; };
      G.worldToLocal(unit.getWorldPosition(U));
      const k0 = kelo(), u0 = { x: U.x, z: U.z }, gap = Math.hypot(k0.x - u0.x, k0.z - u0.z);
      // (pushed, the unit's own way from where it stands to its length past his end spot, toward where he faces;
      // he walks that same way behind it)
      const fl = Math.hypot(fx - lx, fz - lz) || 1, uEnd = { x: lx + (fx - lx) / fl * gap, z: lz + (fz - lz) / fl * gap };
      // (opts.onward, towed: the unit is to end at (lx, lz), so he walks on past it by its length, straight on, or
      // else to either side, where that is clear)
      let leg1 = mode === 'tow' ? amUnitRoute(ctx, unit, k0, { x: lx, z: lz }) : amUnitRoute(ctx, unit, u0, uEnd);
      // (towed off the other way from where it points: first he walks round it at its length while it turns on its
      // casters, in steps of 20 degrees, then sets off; turned on the spot it would come straight at him)
      let turn = [];
      if (leg1 && mode === 'tow' && gap > 0.05) {
        const f0 = Math.atan2(k0.x - u0.x, k0.z - u0.z), f1 = Math.atan2(leg1[0].x - k0.x, leg1[0].z - k0.z), da = Math.atan2(Math.sin(f1 - f0), Math.cos(f1 - f0));
        if (Math.abs(da) > Math.PI / 4) {
          const n = Math.ceil(Math.abs(da) / (Math.PI / 9));
          for (let i = 1; i <= n; i++) { const f = f0 + da * i / n; turn.push({ x: u0.x + Math.sin(f) * gap, z: u0.z + Math.cos(f) * gap }); }
          const ok = turn.every((q, i) => { const r = amUnitRoute(ctx, unit, i ? turn[i - 1] : k0, q); return r && r.length === 1; });
          const again = ok ? amUnitRoute(ctx, unit, turn[turn.length - 1], { x: lx, z: lz }) : null;
          if (again) leg1 = [...turn, ...again]; else turn = [];
        }
      }
      let leg2 = [];
      if (leg1 && mode === 'tow' && opts.onward) {
        const prev = leg1.length > 1 ? leg1[leg1.length - 2] : k0, dl = Math.hypot(lx - prev.x, lz - prev.z) || 1, dx = (lx - prev.x) / dl, dz = (lz - prev.z) / dl;
        const D0 = Math.max(0.5, gap);
        for (const [cx, cz] of [[dx, dz], [-dz, dx], [dz, -dx]]) {
          const r = amUnitRoute(ctx, unit, { x: lx, z: lz }, { x: lx + cx * D0, z: lz + cz * D0 });
          if (r && r.length === 1) { leg2 = r; break; }
        }
      }
      const legs = leg1 ? [...leg1, ...leg2] : null;
      if (!legs) { ctx.say('No way wide enough for the build unit', "There isn't room to get the build unit through. I'll unpack it here."); return false; }
      if (unit.parent !== G) amAttachUpright(G, unit);
      unit.visible = true;
      const H = new THREE.Vector3(), B = new THREE.Vector3();
      // (the unit is moved in each frame's own hand pass too, after his step and before the frame is drawn: on the timer
      // alone it showed a frame behind him, and pushed he walks toward it)
      let follow = null, rolling = true;
      const free = wshHands(() => {
        if (follow && rolling) follow();
        unit.updateMatrixWorld(true);
        return mode === 'tow' ? wshPair(unit.localToWorld(H.set(-0.1, 0.55, 0.245)), unit.localToWorld(B.set(0.1, 0.55, 0.245)))
          : { l: unit.localToWorld(H.set(-0.15, 0.5, -0.24)), r: unit.localToWorld(B.set(0.15, 0.5, -0.24)) };
      });
      // tow: his track, starting at the unit (it rolls where he walked); push: its planned way, him on it behind it
      const D = Math.max(0.5, gap);   // (its length from him: as it starts, so it never jumps)
      const track = mode === 'tow' ? [u0, k0] : [k0, u0, ...legs];
      let walked = 0, last = k0, sAt = 0;
      let mine = legs;
      if (mode !== 'tow') {
        // (his own legs: the unit's way, ending its length short of its end)
        const total = track.reduce((t, q, i) => i ? t + Math.hypot(q.x - track[i - 1].x, q.z - track[i - 1].z) : 0, 0);
        mine = []; let at = 0;
        for (let i = 1; i < track.length; i++) { at += Math.hypot(track[i].x - track[i - 1].x, track[i].z - track[i - 1].z); if (at < total - gap - 0.01) mine.push(track[i]); }
        mine.push(amAlong(track, Math.max(0, total - gap)));
      }
      follow = () => {
        const k = kelo(), step = Math.hypot(k.x - last.x, k.z - last.z);
        if (step > 0.002) { walked += step; last = k; if (mode === 'tow') track.push(k); }
        let p;
        if (mode === 'tow') {
          // (at a turn the straight line to him is shorter than the track: it waits there, never closer than 0.9 of
          // its length, and never rolls back)
          let s = Math.max(0, gap + walked - D);
          p = amAlong(track, s);
          while (s > sAt && Math.hypot(k.x - p.x, k.z - p.z) < D * 0.9) { s = Math.max(sAt, s - 0.01); p = amAlong(track, s); }
          sAt = s;
        }
        else p = amAlong(track, walked + gap);
        unit.position.x = p.x;
        unit.position.z = p.z;
        // its handle side (+z) toward him when towed, its back toward him when pushed
        const want = Math.atan2(k.x - p.x, k.z - p.z) + (mode === 'tow' ? 0 : Math.PI);
        // (turned by its handle: square to his hand, as it rolls)
        if (Math.hypot(k.x - p.x, k.z - p.z) > 0.05) unit.rotation.y = want;
      };
      const iv = setInterval(follow, 16), faced = mode === 'tow' ? amFacing(unit) : () => {};
      try {
        await ctx.wait(400);
        await amWalkLegs(ctx, mine);
        if (ctx.face) ctx.face(fx, fz);
        // (it comes to rest square to him: the last of its turn, eased out)
        clearInterval(iv);
        follow(); rolling = false;
        const r0 = unit.rotation.y, k = kelo(), want = Math.atan2(k.x - unit.position.x, k.z - unit.position.z) + (mode === 'tow' ? 0 : Math.PI);
        const dr = Math.atan2(Math.sin(want - r0), Math.cos(want - r0));
        await ctx.animate(600, e => { unit.rotation.y = r0 + dr * e * e * (3 - 2 * e); });
      } finally { clearInterval(iv); faced(); free(); }
      return true;
    }
// He faces the unit he pulls and walks backward with it, as with the hoist (js/garagehall.js): looking ahead his arm reached
// back to it and stayed 25 cm short of its handle
function amFacing(unit) {
      if (typeof indoorTrip === 'undefined' || !indoorTrip.active) return () => {};
      const w = new THREE.Vector3(), f = () => { unit.getWorldPosition(w); return Math.atan2(w.x - keloGroup.position.x, w.z - keloGroup.position.z); };
      indoorTrip.faceFn = f; indoorTrip.back = true;
      return () => { if (indoorTrip.faceFn === f) { indoorTrip.faceFn = null; indoorTrip.back = false; } };
    }
// The point at arc length s along a line of points (clamped to its ends)
function amAlong(pts, s) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.z - a.z);
        if (s <= L || i === pts.length - 1) { const k = L > 1e-9 ? Math.max(0, Math.min(1, s / L)) : 1; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; }
        s -= L;
      }
      return { x: pts[0].x, z: pts[0].z };
    }
// His legs from a to b inside the Workshop, with room round every machine for the unit as well as for him: the
// unit's half diagonal and a little more (it turns at a corner), never less than his own body room. Straight when
// there is no planner (a test); null when no way is wide enough.
function amUnitRoute(ctx, unit, a, b) {
      const site = ctx.site || null;
      if (typeof routeInsideWith !== 'function') return [b];
      if (!site || typeof site.obstacles !== 'function') return [b];
      const need = Math.max(0.42, amUnitSize(ctx, unit).half + 0.08);
      for (const room of [0.55, need]) { if (room < need) continue; const r = routeInsideWith(site, a, b, room); if (r) return r; }
      return null;
    }
// The unit's footprint in the building's own units (the printer model is drawn to its real size in the north
// building, so the unit with it: 1.15 x 0.7 there, 0.5 x 0.45 as modelled): half width (its x), half depth (its z, the
// handle side), half diagonal; L his towing length (its handle in reach, his body clear of it), R the radius he
// walks round it at
function amUnitSize(ctx, unit) {
      const bx = new THREE.Box3();
      // (its parts' own matrices brought up to date first: before it is first drawn they can be stale)
      unit.updateMatrixWorld(true);
      unit.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const g = o.geometry.boundingBox.clone(); o.updateMatrix(); for (let q = o; q && q !== unit; q = q.parent) g.applyMatrix4(q.matrix); bx.union(g); } });
      const G = amGroup(ctx), sc = unit.getWorldScale(new THREE.Vector3()), gs = G ? G.getWorldScale(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1);
      const hw = bx.isEmpty() ? 0.25 : (bx.max.x - bx.min.x) / 2 * sc.x / gs.x, hd = bx.isEmpty() ? 0.225 : (bx.max.z - bx.min.z) / 2 * sc.z / gs.z;
      const half = Math.hypot(hw, hd);
      return { hw, hd, half, L: hd + 0.45, R: half + 0.42 };
    }
// His legs walked as given, straight from point to point (planned with room for the unit: a walk planned again
// for him alone could cut through it); each leg by his own walk where there is no scripted walk (a test)
async function amWalkLegs(ctx, pts) {
      if (!pts.length) return;
      if (typeof tripWalk === 'function' && typeof ctx.world === 'function') { await tripWalk(pts.map(q => ctx.world(q.x, q.z))); return; }
      for (const q of pts) await ctx.walk(q.x, q.z);
    }
// The building the job is in (its ctx.site: the Workshop, or the north building for the big printers): his walks
// and its stands are in that group's own coordinates
function amGroup(ctx) {
      if (ctx && ctx.site && ctx.site.group) return ctx.site.group;
      return typeof wsGroup !== 'undefined' ? wsGroup : null;
    }
// Moved under another parent where it is, kept upright: only its turn about y (attach alone can give a half turn as
// x and z flips, and turning its y then tipped it over)
function amAttachUpright(parent, obj) {
      parent.attach(obj);
      const f = new THREE.Vector3(0, 0, 1).applyQuaternion(obj.quaternion);
      obj.rotation.set(0, Math.atan2(f.x, f.z), 0);
    }
// From where he stands, 'back' away from a machine (Workshop-local unit vector)
function amAway(def) {
      const s = machineStand(def), dx = s.x - def.at.x, dz = s.z - def.at.z, L = Math.hypot(dx, dz) || 1;
      return { s, x: dx / L, z: dz / L };
    }
// To the processing station, towed: it ends standing beside the station's end. Where only its short side fits the gap
// there (the north building: 0.83 units between the station and its neighbours, the unit 1.16 x 0.70), it is parked
// turned, as an operator would: towed to a spot out in front of the gap, turned there on its casters by its handle
// until its long side points into the gap, then pushed sideways into it from its end. True once it is out of the
// printer (where it ends up is where it is unpacked)
async function amUnitToStation(ctx, unit) {
      if (!ctx.walk || typeof WORKSHOP_MACHINES === 'undefined' || typeof machineStand !== 'function') return false;
      const def = WORKSHOP_MACHINES.mjfstation;
      if (!def) return false;
      ctx.say('Pulling the build unit over to the processing station');
      const S = amUnitSize(ctx, unit), spot = amStationSpot(ctx, def, S, WORKSHOP_MACHINES.mjf && WORKSHOP_MACHINES.mjf.at);
      const a = def.at.ry || 0, ez = { x: Math.sin(a), z: Math.cos(a) };
      if (spot.turned) {
        if (!await amPushUnit(ctx, unit, spot.stage.x, spot.stage.z, spot.stage.x, spot.stage.z, 'tow', { onward: true })) return false;
        ctx.say('Turning the build unit on its casters');
        let ok = await amTurnUnit(ctx, unit, spot.ry, spot.ry + Math.PI);
        const c = { x: unit.position.x, z: unit.position.z }, d = { x: -ez.x, z: -ez.z };
        // (round it to its end on the aisle side, both hands on that end)
        if (ok) { ctx.say('Going round to its end'); ok = await amWalkRound(ctx, c, { x: c.x - d.x * (S.hw + AM_SIDE_GAP), z: c.z - d.z * (S.hw + AM_SIDE_GAP) }, S.R, false); }
        if (ok) {
          ctx.say('Pushing the build unit sideways into the gap beside the station');
          if (ctx.face) ctx.face(c.x, c.z);
          ok = await amSlideUnit(ctx, unit, spot, 'push', S.hw);
        }
        if (ok) {
          unit.userData.amPark = { stage: spot.stage, d };
          amParked = { building: def.building || null, floor: def.floor || 1, x: unit.position.x, z: unit.position.z, ry: unit.rotation.y, hw: S.hw, hd: S.hd };
          if (ctx.face) ctx.face(unit.position.x, unit.position.z);
        }
        return true;
      }
      // (its long side across the gap: towed to in front of it, turned there until its handle points out to the aisle,
      // lined up and rolled straight in. The gap is hardly wider than the unit: its outline is what is kept clear)
      const front = spot.stage || { x: spot.x, z: spot.z };
      let ok = await amPushUnit(ctx, unit, front.x, front.z, front.x, front.z, 'tow', { onward: true });
      if (ok && !spot.aisle) {
        ctx.say('Turning the build unit on its casters');
        const c = unit.position;
        if (await amTurnUnit(ctx, unit, spot.ry) && await amWalkRound(ctx, { x: c.x, z: c.z }, { x: c.x + ez.x * (S.hd + AM_SIDE_GAP), z: c.z + ez.z * (S.hd + AM_SIDE_GAP) }, S.R, false)) {
          ctx.say('Pushing the build unit in beside the station');
          if (ctx.face) ctx.face(c.x, c.z);
          if (await amSlideUnit(ctx, unit, spot, 'push', S.hd, true, { x: -ez.x, z: -ez.z })) {
            unit.userData.amPark = { stage: { x: spot.x + ez.x * spot.way, z: spot.z + ez.z * spot.way }, d: { x: -ez.x, z: -ez.z }, across: true };
            amParked = { building: def.building || null, floor: def.floor || 1, x: unit.position.x, z: unit.position.z, ry: unit.rotation.y, hw: S.hw, hd: S.hd };
          }
        }
      }
      // (he turns to it, to unpack it)
      const cu = unit.position;
      if (ok && ctx.face) ctx.face(cu.x, cu.z);
      return ok;
    }
// His middle from the end of the unit he pushes or pulls sideways (units): his hands flat on that end, arms bent
const AM_SIDE_GAP = 0.38;
// The least room left between the unit and anything else as it is turned or pushed into its place (units: 3 cm)
const AM_ROOM = 0.048;
// The parked unit, while it stands by the processing station (building coordinates; null while it is in the printer or
// on its way): its outline for the walks planned in the building and the forklift's planner (amSiteExtras,
// amFloorExtras). Not saved: a reloaded game has it back in its bay
let amParked = null;
// A rectangle (building coordinates): middle, turn about y (three.js: its own x along (cos ry, -sin ry)), half sizes
function amRectOf(x, z, ry, hw, hd) { return { x, z, ux: { x: Math.cos(ry), z: -Math.sin(ry) }, uz: { x: Math.sin(ry), z: Math.cos(ry) }, hw, hd }; }
function amRectCorners(R) {
      return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => ({ x: R.x + R.ux.x * R.hw * i + R.uz.x * R.hd * j, z: R.z + R.ux.z * R.hw * i + R.uz.z * R.hd * j }));
    }
// A point's distance from a rectangle (0 inside it)
function amRectDist(R, p) {
      const dx = p.x - R.x, dz = p.z - R.z, a = dx * R.ux.x + dz * R.ux.z, b = dx * R.uz.x + dz * R.uz.z;
      return Math.hypot(Math.max(0, Math.abs(a) - R.hw), Math.max(0, Math.abs(b) - R.hd));
    }
// The room between two rectangles (0 when they touch or overlap)
function amRectGap(A, B) {
      // (overlap: no axis of either separates them)
      const sep = [A.ux, A.uz, B.ux, B.uz].some(n => {
        const pa = amRectCorners(A).map(q => q.x * n.x + q.z * n.z), pb = amRectCorners(B).map(q => q.x * n.x + q.z * n.z);
        return Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa);
      });
      if (!sep) return 0;
      return Math.min(...amRectCorners(A).map(q => amRectDist(B, q)), ...amRectCorners(B).map(q => amRectDist(A, q)));
    }
// What the unit must keep clear of where the station stands (building coordinates): the machines on that floor of that
// building by their real footprints (the printer and the station too), the posts and columns by their circles, and in
// the north building the jib crane's pillar plate
function amFloorThings(ctx, def) {
      const rects = typeof WORKSHOP_MACHINES === 'object' ? Object.values(WORKSHOP_MACHINES).filter(o => o.at && o.size && (o.building || null) === (def.building || null) && (o.floor || 1) === (def.floor || 1))
        .map(o => Object.assign(amRectOf(o.at.x, o.at.z, o.at.ry || 0, o.size.w / 2, o.size.d / 2), { key: o.key || null, def: o })) : [];
      if (def.building === 'north' && (def.floor || 1) === 1 && typeof NORTH_JIB !== 'undefined') { const h = NORTH_JIB.m.plate / 2 * 1.6; rects.push(Object.assign(amRectOf(NORTH_JIB.x, NORTH_JIB.z, 0, h, h), { key: 'jib' })); }
      const posts = ctx.site && typeof ctx.site.obstacles === 'function' ? ctx.site.obstacles().filter(c => c.r <= 0.4) : [];
      return { rects, posts };
    }
// The room round the unit's outline R among those things (units), and the least of it to each one by name
function amRoomAt(things, R, skip = null) {
      let min = Infinity;
      for (const o of things.rects) if (o !== skip) min = Math.min(min, amRectGap(R, o));
      for (const c of things.posts) min = Math.min(min, amRectDist(R, c) - c.r);
      return min;
    }
// Where the unit stands by the processing station (building coordinates): beside one end of it, the end nearer `near`
// first. Its long side across the gap there when that fits (just behind the station's front); else turned, its short
// side across the gap and its long side running back from the row's front line, in the middle of the gap, with the
// spot out in front where it is turned (stage) and the room left to the station and to the other side (side: units);
// else out in the aisle in front of the station's end (aisle)
function amStationSpot(ctx, def, S = { hw: 0.25, hd: 0.225, half: 0.34 }, near = null) {
      const a = def.at.ry || 0, ex = { x: Math.cos(a), z: -Math.sin(a) }, ez = { x: Math.sin(a), z: Math.cos(a) };
      const w = (def.size && def.size.w) || 1, d = (def.size && def.size.d) || 0.75;
      const things = amFloorThings(ctx, def), self = things.rects.find(o => o.def === def) || null;
      const ends = [1, -1].sort((p, q) => near ? Math.hypot(def.at.x + ex.x * p * w / 2 - near.x, def.at.z + ex.z * p * w / 2 - near.z) - Math.hypot(def.at.x + ex.x * q * w / 2 - near.x, def.at.z + ex.z * q * w / 2 - near.z) : 0);
      const at = (t, b) => ({ x: def.at.x + ex.x * t + ez.x * b, z: def.at.z + ex.z * t + ez.z * b });
      // (its long side across the gap)
      for (const sd of [1, -1]) {
        const p = at(sd * (w / 2 + S.hw + 0.05), d / 2 - S.hd);
        if (amRoomAt(things, amRectOf(p.x, p.z, a, S.hw, S.hd), self) < AM_ROOM) continue;
        // (rolled straight in from where it is turned, out in front: clear all the way, every 2 cm)
        const way = S.hd + S.half + 0.85;
        let room = Infinity;
        for (let s = 0; s <= way; s += 0.0125) room = Math.min(room, amRoomAt(things, amRectOf(p.x + ez.x * s, p.z + ez.z * s, a, S.hw, S.hd)));
        if (room >= AM_ROOM - 1e-6) return { x: p.x, z: p.z, ry: a, way, stage: { x: p.x + ez.x * way, z: p.z + ez.z * way } };
      }
      // (turned: its own x along the row's depth; the middle of the room there, found along the end)
      const ry = Math.atan2(-ez.z, ez.x), back = d / 2 - S.hw - 0.02;
      for (const sd of ends) {
        let best = -Infinity, bt = null;
        for (let t = w / 2 + S.hd; t <= w / 2 + S.hd + 1.0; t += 0.005) {
          const p = at(sd * t, back), R = amRectOf(p.x, p.z, ry, S.hw, S.hd), room = amRoomAt(things, R);
          if (room > best + 1e-6) { best = room; bt = t; } else if (room < best - 1e-6 && best >= AM_ROOM) break;
          if (best >= 0.1) break;
        }
        if (bt === null || best < AM_ROOM) continue;
        const p = at(sd * bt, back), stage = at(sd * bt, d / 2 + S.half + 0.85), R = amRectOf(p.x, p.z, ry, S.hw, S.hd);
        // (the way in from the stage, its outline every 2 cm)
        const L = Math.hypot(stage.x - p.x, stage.z - p.z);
        let way = Infinity;
        for (let s = 0; s <= L; s += 0.0125) way = Math.min(way, amRoomAt(things, amRectOf(p.x + ez.x * s, p.z + ez.z * s, ry, S.hw, S.hd)));
        if (way < AM_ROOM - 1e-6) continue;
        let side = Infinity;
        for (const o of things.rects) if (o !== self) side = Math.min(side, amRectGap(R, o));
        return { x: p.x, z: p.z, ry, turned: true, stage, room: { station: self ? amRectGap(R, self) : null, side } };
      }
      // (no room at either end: in front of its right end, out in the aisle)
      return { x: def.at.x + ex.x * (w / 2 - S.hw) + ez.x * (d / 2 + S.hd + 0.2), z: def.at.z + ex.z * (w / 2 - S.hw) + ez.z * (d / 2 + S.hd + 0.2), aisle: true };
    }
// Turned on its casters where it stands, by its handle (he walks round it holding the handle, it swings to him), to
// the nearer of the turns given; false (left as it is) when its corners would come within AM_ROOM of anything as it
// swings, or his own way round would cross a machine
async function amTurnUnit(ctx, unit, ...rys) {
      const G = amGroup(ctx);
      if (!G || typeof keloGroup === 'undefined') return false;
      const c = { x: unit.position.x, z: unit.position.z }, K = G.worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3()));
      const D = Math.max(0.5, Math.hypot(K.x - c.x, K.z - c.z)), a0 = Math.atan2(K.x - c.x, K.z - c.z), r0 = unit.rotation.y;
      const wrap = v => Math.atan2(Math.sin(v), Math.cos(v));
      const ry = rys.reduce((p, q) => Math.abs(wrap(q - r0)) < Math.abs(wrap(p - r0)) ? q : p), da = wrap(ry - r0);
      const S = amUnitSize(ctx, unit), def = WORKSHOP_MACHINES.mjfstation, things = def ? amFloorThings(ctx, def) : { rects: [], posts: [] };
      const n = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 12))), pts = [];
      for (let i = 1; i <= n; i++) { const f = a0 + da * i / n; pts.push({ x: c.x + Math.sin(f) * D, z: c.z + Math.cos(f) * D }); }
      for (let i = 0; i <= 60; i++) if (amRoomAt(things, amRectOf(c.x, c.z, r0 + da * i / 60, S.hw, S.hd)) < AM_ROOM) return false;
      if (pts.some(q => things.rects.some(o => amRectDist(o, q) < 0.2))) return false;
      const H = new THREE.Vector3(), B = new THREE.Vector3();
      // (its handle toward him: the turn follows him round, never past the turn wanted; in each frame's hand pass too)
      let turning = true;
      const follow = () => {
        if (!turning) return;
        const k = G.worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3()));
        if (Math.hypot(k.x - c.x, k.z - c.z) < 0.05) return;
        const f = wrap(Math.atan2(k.x - c.x, k.z - c.z) - a0), e = da ? Math.max(0, Math.min(1, f / da)) : 1;
        unit.rotation.y = r0 + da * e;
      };
      const free = wshHands(() => { follow(); unit.updateMatrixWorld(true); return wshPair(unit.localToWorld(H.set(-0.1, 0.55, 0.245)), unit.localToWorld(B.set(0.1, 0.55, 0.245))); });
      const iv = setInterval(follow, 16), faced = amFacing(unit);   // (looking where he walks his hands did not reach its handle)
      try {
        await ctx.wait(300);
        await amWalkLegs(ctx, pts);
        clearInterval(iv);
        follow(); turning = false;
        const r1 = unit.rotation.y, dr = wrap(ry - r1);
        await ctx.animate(400, e => { unit.rotation.y = r1 + dr * e * e * (3 - 2 * e); });
        unit.rotation.y = ry;
      } finally { clearInterval(iv); faced(); free(); }
      return true;
    }
// Pushed (or pulled) sideways on its casters in a straight line to `to` (building coordinates), its turn kept: he
// walks behind its end (ext: its half length that way), both hands flat on that end (pushed), or ahead of it with his
// hand back on it (pulled). False when its outline would come within AM_ROOM of anything on the way. dir (a unit vector):
// the way it is to go in; what it stands off that line is steered out over the first AM_LINE_UP of the way
const AM_LINE_UP = 0.7;
async function amSlideUnit(ctx, unit, to, mode = 'push', ext = 0.5, room = true, dir = null) {
      const G = amGroup(ctx);
      if (!G || typeof keloGroup === 'undefined') return false;
      const c0 = { x: unit.position.x, z: unit.position.z }, L = dir ? (to.x - c0.x) * dir.x + (to.z - c0.z) * dir.z : Math.hypot(to.x - c0.x, to.z - c0.z);
      if (L < 0.01) return true;
      const d = dir || { x: (to.x - c0.x) / L, z: (to.z - c0.z) / L }, off0 = { x: to.x - c0.x - d.x * L, z: to.z - c0.z - d.z * L };
      const pathAt = s => { const k = Math.min(1, s / AM_LINE_UP), e = dir ? k * k * (3 - 2 * k) : 0; return { x: c0.x + d.x * s + off0.x * e, z: c0.z + d.z * s + off0.z * e }; };
      const sg = mode === 'pull' ? 1 : -1, off = ext + AM_SIDE_GAP;
      const def = WORKSHOP_MACHINES.mjfstation, S = amUnitSize(ctx, unit), ry = unit.rotation.y;
      if (def && room) { const things = amFloorThings(ctx, def); for (let s = 0; s <= L + 1e-9; s += 0.0125) { const q = pathAt(s); if (amRoomAt(things, amRectOf(q.x, q.z, ry, S.hw, S.hd)) < AM_ROOM - 1e-6) return false; } }
      const start = { x: c0.x + d.x * sg * off, z: c0.z + d.z * sg * off }, end = { x: to.x + d.x * sg * off, z: to.z + d.z * sg * off };
      const kelo = () => G.worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3()));
      const k0 = kelo();
      // (to its end: a step straight there when he is by it, else his own way there)
      const away = Math.hypot(k0.x - start.x, k0.z - start.z);
      if (away > 0.6 && ctx.walk) await ctx.walk(start.x, start.z);
      if (away > 0.05) await amWalkLegs(ctx, [start]);
      if (ctx.face) ctx.face(c0.x, c0.z);
      const H = new THREE.Vector3(), B = new THREE.Vector3(), sx = -d.z, sz = d.x;
      const hands = () => {
        // (the end toward him, at his hands' height on it)
        const y = unit.position.y + 0.5 * unit.scale.y, fx = unit.position.x + d.x * sg * ext, fz = unit.position.z + d.z * sg * ext;
        return wshPair(G.localToWorld(H.set(fx + sx * 0.18, y, fz + sz * 0.18)), G.localToWorld(B.set(fx - sx * 0.18, y, fz - sz * 0.18)));
      };
      // (it rolls as far along as he has come: never back, never past its spot; moved in each frame's hand pass, after
      // his step and before the frame is drawn, and on a timer)
      let at = 0;
      const follow = () => {
        const k = kelo(), s = Math.max(at, Math.min(L, (k.x - start.x) * d.x + (k.z - start.z) * d.z));
        at = s; const q = pathAt(s); unit.position.x = q.x; unit.position.z = q.z;
      };
      const free = wshHands(() => { follow(); return hands(); });
      const iv = setInterval(follow, 16), faced = mode === 'pull' ? amFacing(unit) : () => {};
      try {
        await ctx.wait(300);
        await amWalkLegs(ctx, [end]);
        clearInterval(iv);
        follow(); at = L;
        unit.position.x = to.x; unit.position.z = to.z;
      } finally { clearInterval(iv); faced(); free(); }
      return true;
    }
// The parked unit for the walks planned in the building (northBuildingSite's obstacles): its outline as walking circles
// on that floor (building coordinates, the room he keeps round a machine), none while it is not parked
function amSiteExtras(floor) {
      const P = amParked;
      if (!P || P.building !== 'north' || (floor || 1) !== P.floor || typeof machineCircles !== 'function') return [];
      return machineCircles({ at: { x: P.x, z: P.z, ry: P.ry }, size: { w: 2 * P.hw, d: 2 * P.hd } });
    }
// And for the forklift's planner on that floor (northFloorObstacles: world units, a box by its real outline)
function amFloorExtras(floor) {
      const P = amParked;
      if (!P || P.building !== 'north' || (floor || 1) !== P.floor || typeof NORTH_BUILDING === 'undefined') return [];
      const across = Math.abs(Math.sin(P.ry)) > 0.7;
      return [{ x: NORTH_BUILDING.x + P.x, z: NORTH_BUILDING.z + P.z, hw: across ? P.hd : P.hw, hd: across ? P.hw : P.hd, rot: 0, flWhat: 'the MJF build unit' }];
    }
// Back into its bay in the printer for the next build (from beside the station, where the last build was unpacked):
// towed to a few steps in front of the printer, he goes round behind it, pushes it up to the printer and rolls it
// into its bay
async function amUnitHome(ctx, printer, unit) {
      const G = amGroup(ctx);
      if (!unit || unit.parent === printer || !G || !ctx.walk) return;
      const def = WORKSHOP_MACHINES.mjf, A = amAway(def);
      unit.updateMatrixWorld(true);
      const c = G.worldToLocal(unit.localToWorld(new THREE.Vector3(0, 0, 0))), S = amUnitSize(ctx, unit);
      const to = { x: A.s.x + A.x * (S.L + 0.5) + A.z * (S.half + 0.4), z: A.s.z + A.z * (S.L + 0.5) - A.x * (S.half + 0.4) };
      // (he takes its handle on the side it is going: the unit swings round on its casters to him there. He goes
      // round it to that side, never through it)
      const dl = Math.hypot(to.x - c.x, to.z - c.z) || 1, pk = unit.userData.amPark || null;
      let dx = (to.x - c.x) / dl, dz = (to.z - c.z) / dl;
      ctx.say('Taking the empty build unit back to the printer');
      if (pk) {
        // (parked in the gap: pulled out by its handle, or parked turned sideways by its end, to where it was turned)
        delete unit.userData.amPark;
        amParked = null;
        ctx.say(pk.across ? 'Pulling the build unit out by its handle' : 'Pulling the build unit out of the gap by its end');
        if (await amSlideUnit(ctx, unit, pk.stage, 'pull', pk.across ? S.hd : S.hw)) {
          c.set(unit.position.x, c.y, unit.position.z);
          ctx.say('Taking the empty build unit back to the printer');
          dx = Math.sin(unit.rotation.y); dz = Math.cos(unit.rotation.y);
        }
      }
      const h = { x: c.x + dx * S.L, z: c.z + dz * S.L };
      await amWalkRound(ctx, c, h, S.R);
      if (ctx.face) ctx.face(c.x, c.z);
      // towed to the printer's side of the room, then round behind it and pushed up to its bay
      if (!await amPushUnit(ctx, unit, to.x, to.z, def.at.x, def.at.z)) return false;
      // (turned by its handle until that points away from the printer, then pushed over in front of its bay and in)
      const ry = def.at.ry || 0, inner0 = printer.userData.inner || printer, bay = G.worldToLocal(inner0.localToWorld(new THREE.Vector3(0, 0, MJF_BAY_Z)));
      if (await amTurnUnit(ctx, unit, ry)) {
        const p = unit.position, dist = (p.x - bay.x) * A.x + (p.z - bay.z) * A.z, line = { x: bay.x + A.x * dist, z: bay.z + A.z * dist };
        const sl = Math.hypot(line.x - p.x, line.z - p.z), ux = (line.x - p.x) / (sl || 1), uz = (line.z - p.z) / (sl || 1);
        let ok = true;
        if (sl > 0.02) {
          await amWalkRound(ctx, { x: p.x, z: p.z }, { x: p.x - ux * (S.hw + AM_SIDE_GAP), z: p.z - uz * (S.hw + AM_SIDE_GAP) }, S.R);
          ok = await amSlideUnit(ctx, unit, line, 'push', S.hw, false);
        }
        if (ok) {
          await amWalkRound(ctx, { x: p.x, z: p.z }, { x: p.x + A.x * (S.hd + AM_SIDE_GAP), z: p.z + A.z * (S.hd + AM_SIDE_GAP) }, S.R);
          ctx.say('Pushing the build unit into its bay');
          if (await amSlideUnit(ctx, unit, bay, 'push', S.hd, false)) {
            amAttachUpright(inner0, unit);
            unit.position.set(0, 0, MJF_BAY_Z); unit.rotation.set(0, 0, 0);
            return;
          }
        }
      }
      // (round it, not through it, to behind it)
      const u0 = unit.position.clone();
      await amWalkRound(ctx, u0, { x: u0.x + A.x * S.L, z: u0.z + A.z * S.L }, S.R);
      if (ctx.face) ctx.face(def.at.x, def.at.z);
      if (!await amPushUnit(ctx, unit, A.s.x, A.s.z, def.at.x, def.at.z, 'push')) return false;
      // rolled into its bay
      amAttachUpright(printer, unit);
      const p0 = unit.position.clone(), r0 = unit.rotation.y, H = new THREE.Vector3(), B = new THREE.Vector3();
      const dr = Math.atan2(Math.sin(-r0), Math.cos(-r0));
      const free = wshHands(() => { unit.updateMatrixWorld(true); return { l: unit.localToWorld(H.set(-0.15, 0.5, 0.24)), r: unit.localToWorld(B.set(0.15, 0.5, 0.24)) }; });
      try {
        await ctx.animate(1600, k => {
          const e = k * k * (3 - 2 * k);
          unit.position.set(p0.x * (1 - e), p0.y * (1 - e), p0.z + (MJF_BAY_Z - p0.z) * e);
          unit.rotation.y = r0 + dr * e;
        });
      } finally { free(); }
      unit.position.set(0, 0, MJF_BAY_Z); unit.rotation.set(0, 0, 0);
    }

// Round the unit standing at c (building coordinates) to the spot h by it: out to R from its middle, round it in
// steps of at most 30 degrees (no step cuts in closer than 0.97 R), then in to h. The shorter way unless that
// passes through a machine; walked straight, as planned (his own walk planned again could cut through the unit)
async function amWalkRound(ctx, c, h, R = 0.75, orWalk = true) {
      const K = amGroup(ctx).worldToLocal(keloGroup.getWorldPosition(new THREE.Vector3()));
      if (Math.hypot(K.x - h.x, K.z - h.z) < 0.05) return true;
      const a0 = Math.atan2(K.x - c.x, K.z - c.z), a1 = Math.atan2(h.x - c.x, h.z - c.z);
      const short = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), long = short - Math.sign(short || 1) * 2 * Math.PI;
      const circles = ctx.site && typeof ctx.site.obstacles === 'function' && typeof indoorSegmentClear === 'function'
        ? ctx.site.obstacles().map(q => ({ x: q.x, z: q.z, r: q.r - 0.2 })).filter(q => q.r > 0 && Math.hypot(K.x - q.x, K.z - q.z) > q.r && Math.hypot(h.x - q.x, h.z - q.z) > q.r) : null;
      for (const da of [short, long]) {
        const n = Math.ceil(Math.abs(da) / (Math.PI / 6)), pts = [];
        for (let i = 0; i <= n; i++) { const a = a0 + da * i / n; pts.push({ x: c.x + Math.sin(a) * R, z: c.z + Math.cos(a) * R }); }
        pts.push({ x: h.x, z: h.z });
        if (circles && ![K, ...pts].every((q, i, all) => !i || indoorSegmentClear(all[i - 1], q, circles))) continue;
        await amWalkLegs(ctx, pts);
        return true;
      }
      // (no clear way round: his own walk, or false, left to the caller)
      if (!orWalk) return false;
      await ctx.walk(h.x, h.z);
      return true;
    }

// --- The desktop prints in his hands ------------------------------------------------------------------
const AM_DESK = ['fdm', 'sla', 'dlp', 'msla', 'wash', 'cure'];
const AM_RESIN = ['sla', 'dlp', 'msla'];
// To where he stands at a machine
async function wshToStand(ctx, key) {
      const def = WORKSHOP_MACHINES[key];
      if (!def || !ctx.walk || typeof machineStand !== 'function') return;
      const s = machineStand(def);
      await ctx.walk(s.x, s.z);
      if (ctx.face) ctx.face(def.at.x, def.at.z);
    }
// A resin printer's cover (and the cure's hood) turned back on its hinge along its rear foot, a radians: its front goes up and
// away from him (lifted straight up it hung in the air with his face in it, 16 cm)
const AM_COVER = { open: -1.25, hand: -0.35, cure: -1.75 };   // (cure: right over, he leans in under it with the part; as far as his hands take it; the rest of the way it swings by itself)
const _amCv = new THREE.Vector3(), _amCq = new THREE.Quaternion();
function amCoverTurn(lid, a) {
      const u = lid.userData;
      if (!u.hinge) {
        lid.updateWorldMatrix(true, true);
        const inv = new THREE.Matrix4().copy(lid.matrixWorld).invert(), box = new THREE.Box3(), b = new THREE.Box3();
        lid.traverse(o => { if (o.isMesh && o.name !== 'far') { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
        u.hinge = new THREE.Vector3(0, box.min.y, box.min.z).multiply(lid.scale); u.home = lid.position.clone(); u.turn = 0;
      }
      u.turn = a;
      _amCq.setFromAxisAngle(_amCv.set(1, 0, 0), a); lid.quaternion.copy(_amCq);
      lid.position.copy(u.home).add(u.hinge).sub(_amCv.copy(u.hinge).applyQuaternion(_amCq));
      lid.updateMatrixWorld(true);
    }
async function amCover(ctx, inner, up, open = AM_COVER.open) {
      const lid = inner.userData.lid;
      if (!lid) return;
      const from = lid.userData.turn || 0, to = up ? open : 0;
      if (Math.abs(from - to) < 1e-4) return;
      const G = lid.userData.grip || [0.19, 0.2, 0.1];
      const free = wshHands(() => ((lid.userData.turn || 0) < AM_COVER.hand ? null : { l: wshWorld(lid, -G[0], G[1], G[2]), r: wshWorld(lid, G[0], G[1], G[2]) }));
      const chin = on => { if (typeof smtChinUp !== 'undefined') smtChinUp.on = on; };   // (his face back from its edge)
      chin(true);
      try { await ctx.wait(350); await ctx.animate(900, k => { amCoverTurn(lid, from + (to - from) * k * k * (3 - 2 * k)); }); } finally { free(); chin(false); }
    }
// The print off its plate into his hands: the FDM part scraped off the steel sheet with the scraper from the
// printer bench, a resin part's cover lifted, the platform up and the part lifted off it
async function amOffThePlate(ctx, model, title) {
      const inner = model.userData.inner || model, u = inner.userData;
      const part = amFindPart(model);
      if (!part) return false;
      ctx.say(title);
      if (u.bed) {
        if (u.gantry && u.head) { const y0 = u.gantry.position.y, x0 = u.head.position.x, z0 = u.bed.position.z; await ctx.animate(700, k => { u.gantry.position.y = y0 + (Math.max(y0, 0.32) - y0) * k; u.head.position.x = x0 + (0.12 - x0) * k; u.bed.position.z = z0 * (1 - k); }); }   // (the head up and aside, the bed in the middle)
        const bench = typeof wsModels !== 'undefined' && wsModels.printbench;
        const scraper = bench && bench.userData.wshTools && bench.userData.wshTools['print-scraper'];
        const front = new THREE.Vector3();
        await wshUseTool(ctx, scraper, {
          title, ms: 1600,
          work: (k, t) => {
            part.updateMatrixWorld(true);
            const b = new THREE.Box3().setFromObject(part);
            front.set((b.min.x + b.max.x) / 2 + Math.sin(t * 6) * 0.02, b.min.y + 0.004, b.max.z + 0.02 - Math.min(1, k * 2) * 0.025);
            return { tip: bench.worldToLocal(front.clone()), dir: bench.worldToLocal(front.clone().add(new THREE.Vector3(0, -0.25, -1))).sub(bench.worldToLocal(front.clone())) };
          },
          other: () => { const b = new THREE.Box3().setFromObject(part); return new THREE.Vector3(b.min.x - 0.01, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2); }
        });
      } else if (u.platform) {
        await amCover(ctx, inner, true);
        const y0 = u.platform.position.y;
        await ctx.animate(900, k => { u.platform.position.y = y0 + (0.42 - y0) * k; });
        await ctx.wait(600);   // (it drips back into the tank)
      }
      const ok = await wshTake(part);
      if (part.parent) part.parent.remove(part);
      if (u.platform) { await amCover(ctx, inner, false); u.platform.position.y = 0.26; }
      if (ok) ctx.say(u.platform ? 'Carrying the wet print to the wash' : 'Carrying the print to the bench');   // (the card said he was still taking it off while he walked)
      return ok;
    }
// Collecting a print or a station left running (js/machines.js wsCollectCycle, plan.collect)
async function amCollect(ctx, title, rec) {
      const m = ctx.model;
      if (!m) return;
      const key = rec && rec.stopKey;
      if (key === 'wash' || key === 'cure') {
        ctx.say(title);
        const part = amFindPart(m), u = (m.userData.inner || m).userData;
        if (key === 'wash') await nitrileFor(ctx, key, 'It is still sticky with resin: gloves on.');
        if (u.basket) { const y0 = u.basket.position.y; await ctx.animate(800, k => { u.basket.position.y = y0 + (0.36 - y0) * k; if (part) part.position.y = u.basket.position.y + 0.01; }); }
        if (key === 'cure') await amCover(ctx, m.userData.inner || m, true, AM_COVER.cure);
        if (part) { await wshTake(part); if (part.parent) part.parent.remove(part); }
        if (key === 'cure') await amCover(ctx, m.userData.inner || m, false);
        if (wshHolding()) ctx.say(key === 'wash' ? 'Carrying the washed print to the cure' : 'Carrying the cured print to the bench');
        return;
      }
      if (AM_RESIN.includes(key)) await nitrileFor(ctx, key, 'Wet resin on it: gloves on first.');
      await amOffThePlate(ctx, m, title);
    }
// A print that failed while he was away: off the bed in his hands and away (one stuck to the tank's film, out of
// sight in the vat, goes out with the resin he filters)
async function amClearFailed(ctx) {
      const part = amFindPart(ctx.model);
      if (!part) return;
      const wet = part.visible && ctx.def && AM_RESIN.includes(ctx.def.key);
      if (wet) await nitrileFor(ctx, ctx.def.key, 'Wet resin on it: gloves on first.');
      if (part.visible) await wshTake(part);
      if (part.parent) part.parent.remove(part);
      await wshLetGo();
      if (wet) await nitrileDone(ctx);
    }
// The print from wherever it is into his hands (he walks to it), when it is not there already
async function amFetch(ctx) {
      if (wshHolding()) return true;
      for (const key of AM_DESK) {
        const m = typeof wsModels !== 'undefined' && wsModels[key];
        const part = amFindPart(m);
        if (!part) continue;
        if (key === 'wash' || AM_RESIN.includes(key)) await nitrileFor(ctx, key, 'Wet resin on it: gloves on first.');
        await wshToStand(ctx, key);
        if (key === 'wash' || key === 'cure') { const I = m.userData.inner || m; if (key === 'cure') await amCover(ctx, I, true, AM_COVER.cure); const ok = await wshTake(part); if (part.parent) part.parent.remove(part); if (key === 'cure') await amCover(ctx, I, false); return ok; }
        return amOffThePlate(ctx, m, 'Taking the print off the plate');
      }
      return false;
    }
// The last stop: the print set down on the printer bench, and (a resin print) its supports clipped off with the
// flush cutters, his other hand holding it. It stays there, finished.
function amBenchStop({ clip = false, size = 0.14 } = {}) {
      return {
        key: 'printbench', act: async ctx => {
          const bench = ctx.model;
          if (!wshHolding()) { await amFetch(ctx); await wshToStand(ctx, 'printbench'); }
          const name = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.amName;
          if (!name) return true;
          // (as it came: the same piece he carries)
          const piece = amMark(amPieceLike(carriedObject, bench), name);
          piece.position.set(...DESK_WORK);
          bench.add(piece);
          placeProduct(piece);
          ctx.say('Setting it down on the bench');
          await wshPut(piece);
          await nitrileDone(ctx, 'printbench');
          if (clip) {
            const cutter = bench.userData.wshTools && bench.userData.wshTools['flush-cutter'];
            const top = new THREE.Vector3();
            await wshUseTool(ctx, cutter, {
              title: 'Clipping off the supports', ms: 1800, speech: 'Snip the supports, sand the nubs. Done.',
              work: (k, t) => {
                piece.updateMatrixWorld(true);
                const b = new THREE.Box3().setFromObject(piece), a = k * Math.PI * 2;
                top.set((b.min.x + b.max.x) / 2 + Math.cos(a) * 0.03, b.min.y + 0.01 + Math.abs(Math.sin(t * 4)) * 0.01, (b.min.z + b.max.z) / 2 + Math.sin(a) * 0.03);
                return { tip: bench.worldToLocal(top.clone()), dir: new THREE.Vector3(-0.5, -0.6, -0.6) };
              },
              other: () => { const b = new THREE.Box3().setFromObject(piece); return new THREE.Vector3(b.min.x, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2); }
            });
          }
          piece.userData.amPart = false;   // (finished: not the next job's print)
          return true;
        }
      };
    }
// A desktop print or a station left running by itself, shown as far as it has got (also after a reload, when the
// printers are built again without it). Read once a second.
function amCycleShow() {
      if (typeof wsModels === 'undefined' || typeof workshopState !== 'function') return;
      for (const rec of (workshopState().cycles || [])) {
        const at = rec.stopKey;
        if (!rec.alone || !AM_DESK.includes(at)) continue;
        const m = wsModels[at];
        if (!m || (typeof wsCycleLive !== 'undefined' && wsCycleLive.has(rec.id) && wsCycleRun && !wsCycleRun.leave)) continue;
        const inner = m.userData.inner || m, u = inner.userData, name = rec.product || '';
        // (a print that goes wrong while he is away stops growing where it did)
        const k = Math.min(rec.fail ? 0.45 : 1, rec.durMs ? Math.max(0, Math.min(1, 1 - wsCycleLeft(rec) / rec.durMs)) : 1);
        let part = amFindPart(m);
        if (!part && name) {
          if (u.bed) { part = amMark(amOnSheet(wsPartOn(inner, name, 0.14, { y: 0.0072 })), name); u.bed.add(part); }
          else if (u.platform) { part = amMark(wsPartOn(inner, name, 0.1, { y: -0.012 }), name); part.rotation.x = Math.PI; u.platform.add(part); }
          else { part = amMark(wsPartOn(inner, name, 0.09), name); inner.add(part); }
          part.userData.full = part.scale.y;
        }
        if (!part || !part.userData.full || at === 'wash' || at === 'cure') continue;
        part.scale.y = Math.max(0.01, k) * part.userData.full;
        if (u.platform) u.platform.position.y = 0.215 + k * 0.16;
        if (u.bed && u.gantry) u.gantry.position.y = AM_NOZZLE + Math.max(k > 0.99 ? 0.1 : 0, k * (part.userData.tall || 0.1));
      }
    }
if (typeof setInterval === 'function') { const t = setInterval(() => { try { amCycleShow(); } catch (e) {} }, 1000); if (t && typeof t.unref === 'function') t.unref(); }

// The common post-processing anims
const POST_ANIMS = {
  wash: (u, k, t, part) => { if (u.basket) { u.basket.position.y = 0.2 + Math.abs(Math.sin(t * 2)) * 0.16 * (1 - k) + (k > 0.9 ? 0.16 : 0); } if (part) part.position.y = u.basket ? u.basket.position.y + 0.01 : 0.3; },
  cure: (u, k, t, part) => { if (u.table) u.table.rotation.y = t * 1.5; if (part) part.rotation.y = t * 1.5; wsGlowSet(u.glow, k < 0.97 ? 0.8 + Math.sin(t * 20) * 0.1 : 0); },
  depowder: (u, k, t, part) => { if (u.nozzle) { u.nozzle.rotation.y = Math.sin(t * 4) * 0.8; u.nozzle.position.x = Math.sin(t * 2.3) * 0.15; } wsPuff(u, 0xeeeeee, t); },
  blast: (u, k, t, part) => { if (u.nozzle) { u.nozzle.rotation.y = Math.sin(t * 5) * 0.9; u.nozzle.position.x = Math.sin(t * 2.7) * 0.18; } if (part) part.rotation.y = t; wsPuff(u, 0xd6d3d1, t); },
  edm: (u, k, t, part) => { if (u.head) u.head.position.x = (u.headX || 0) - 0.18 + k * 0.36; if (u.spark) { u.spark.visible = Math.random() > 0.2; wsGlowSet(u.spark, Math.random()); } },
  bandsaw: (u, k, t) => { if (u.arm) u.arm.rotation.z = 0.25 * (1 - k); /* (the bow comes down through the stock: it rose out of the bed) */ if (u.blade) u.blade.position.x = 0.4 + Math.sin(t * 40) * 0.01; },
  furnace: (u, k) => { wsGlowSet(u.inside, k < 0.85 ? Math.min(1, k * 2) : (1 - k) * 6); },
  waterjet: (u, k, t, part) => { if (u.nozzle) { u.nozzle.rotation.z = Math.sin(t * 6) * 0.6; u.nozzle.position.x = Math.sin(t * 2) * 0.15; } if (part) part.rotation.y = t * 0.8; if (u.pedal) u.pedal.rotation.x = 0.06 * smoothstep((t - 0.3) / 0.3); if (t > 0.6) wsPuff(u, 0x93c5fd, t); },
  unpack: (u, k, t) => { if (u.brush) { u.brush.position.x = Math.sin(t * 5) * 0.15; u.brush.rotation.z = Math.sin(t * 9) * 0.4; } wsPuff(u, 0xf5f5f4, t); }
};

// Little puffs of powder, grit or water inside a station (a few small spheres that rise and fade)
function wsPuff(u, color, t) {
      if (!u || !u.puffs) {
        if (!u) return;
        u.puffs = [];
      }
      const root = u.nozzle || u.brush;
      if (!root || !root.parent) return;
      // Real seconds since the last call (t is in seconds): same puffs per second at any frame rate
      const dt = u.puffLastT === undefined || t - u.puffLastT > 0.5 || t < u.puffLastT ? 1 / 60 : t - u.puffLastT;
      u.puffLastT = t;
      if (u.puffs.length < 10 && Math.random() < 1 - Math.pow(0.5, dt * 60)) {
        const p = mmSphere(root.parent, 0.02 + Math.random() * 0.02, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false }), root.position.x, root.position.y - 0.15, root.position.z);
        p.userData.born = t; p.userData.popOk = 'a puff of powder or water at a station';
        u.puffs.push(p);
      }
      u.puffs = u.puffs.filter(p => {
        const age = t - p.userData.born;
        p.position.y += 0.24 * dt;
        p.position.x += (Math.random() - 0.5) * 0.01 * Math.sqrt(dt * 60);
        p.material.opacity = Math.max(0, 0.7 - age * 0.9);
        if (age > 0.8) { if (p.parent) p.parent.remove(p); p.material.dispose(); return false; }
        return true;
      });
    }

// The finished part (or failure) of a print. fail: chance of a classic failure while learning.
function printerFinish(key, name, fromLabel) {
      return () => {
        addMadeThing(name, fromLabel, { emoji: '🖨️' });
        machineSkill(key, 6);
        state.moodEmoji = '🎉';
        state.moodTitle = `Printed ${wsWhat(name)}`.slice(0, 80);
      };
    }

function printFailChance(key) {
      return Math.max(0.03, 0.22 - machineLevel(key) * 0.03);
    }
// Does this print fail? He leaves it running, so a failure goes on its cycle's record (js/machines.js) with what
// he will find, and he finds it when he comes back for it.
function printFails(key, title, speech) {
      const fail = Math.random() < printFailChance(key);
      if (fail && wsCycleRun) wsCycleRun.fail = { title, speech };
      return fail;
    }
function printLeft() { return Boolean(wsCycleRun && wsCycleRun.leave); }
const PRINT_FAILS = {
  fdm: ['The print came off the bed!', 'It lifted at the corner and knocked loose. Glue stick and a cleaner bed next time.'],
  resin: ['The print stuck to the tank film', 'It peeled off the platform and stayed in the vat. I\'ll filter the resin and check the platform level.']
};

// --- The printers ------------------------------------------------------------------------------------
// Positions are local to the Workshop (x across, z toward the front doors), floor 1.
// The desktop printers' bench along the lift's rail, its front to the aisle: 3.72 x 0.62 m, 0.8 m high (BUG-344). From its north end the six
// machines in one row (their middles along it, z, their widths and depths), then the free end where he sets a print down and clips it: that end is the
// 'printbench', its spot in the middle of it.
const DESK = { x: 3.2, z0: -1.55, z1: 4.4, d: 0.992, top: 1.28, work: 3.62 };
const DESK_ROW = [[-1.11, 0.76, 0.72], [-0.305, 0.63, 0.63], [0.44, 0.64, 0.63], [1.185, 0.64, 0.63], [1.86, 0.49, 0.52], [2.475, 0.52, 0.54]];
const DESK_WORK = [0, DESK.top, 0.1];   // (where the print lies, in the bench's space: +z its front)
// (he stands close to the bench's front edge, 0.26 units off it; closer stands inside the walk circles round it, tests/workshop-access.test.js)
const DESK_STAND = DESK.d / 2 + 0.34;   // (at 0.26 his chest was up to 5 cm in the DLP printer as he filled its tank)
const DESK_STAND_TALL = DESK_STAND + 0.12;   // (before a resin printer or the cure: their covers are as high as his face, 10 cm of them in it)
// (each to the bench's front edge, where he reaches it)
function deskSpot(i) { return { x: DESK.x - DESK.d / 2 + 0.02 + DESK_ROW[i][2] / 2, z: DESK_ROW[i][0] }; }
// (a machine on it, in its own metres)
function deskMachine(m) { m.position.y = DESK.top / WS_REAL; const g = new THREE.Group(); g.add(m); g.userData = { ...m.userData, inner: m }; return wsReal(g); }
// The bench as drawn: the shop's workbench at its length and height, from its working end
function deskBenchModel() {
      const L = (DESK.z1 - DESK.z0) / WS_REAL, g = new THREE.Group(), b = workBenchModel(L, DESK.d / WS_REAL);
      b.scale.set(WS_REAL, DESK.top / 0.98, WS_REAL); b.position.x = (DESK.z0 + DESK.z1) / 2 - DESK.work;
      g.add(b); g.userData = { ...b.userData, top: DESK.top };
      return g;
    }

registerWorkshopMachine({
  key: 'printbench', name: 'Desktop printer bench', kind: 'post', floor: 1, at: { x: DESK.x, z: DESK.work, ry: -Math.PI / 2 }, size: { w: 1.5, h: 2.45, d: DESK.d }, color: 0x8a6a45, stand: { x: DESK.x - DESK_STAND, z: DESK.work },
  // (bench space, units, +z its front, +x along it to its free south end.) The print scraper lies in front of the FDM printer, the flush cutters
  // by the free end, where he clips the supports off a resin print (Blender models, picked up and put back)
  model: () => {
    const g = deskBenchModel();
    g.userData.machineKey = 'printbench';
    wshBenchTool(g, 'print-scraper', { tip: [DESK_ROW[0][0] - DESK.work + 0.25, DESK.top + 0.009, 0.43], dir: [1, 0, 0] });
    wshBenchTool(g, 'flush-cutter', { tip: [-0.35, DESK.top + 0.006, 0.36], dir: [1, 0, 0.2] });
    return g;
  }
});

function deskPrinterDef(key, name, short, modelFn, i, extra) {
      const at = deskSpot(i);
      return registerWorkshopMachine({
        key, name, short, kind: 'printer', floor: 1, at: { x: at.x, z: at.z, ry: -Math.PI / 2 }, size: { w: DESK_ROW[i][1], h: 1.1, d: DESK_ROW[i][2] }, color: 0xf26b1d,
        stand: { x: DESK.x - (AM_RESIN.includes(key) ? DESK_STAND_TALL : DESK_STAND), z: at.z }, model: () => deskMachine(modelFn()),
        ...extra
      });
    }

// FDM: his own printer's spools (js/printer.js), a Prusa-style machine on the bench
deskPrinterDef('fdm', 'Prusa FDM printer', 'FDM printer', fdmPrinterModel, 0, {
  emoji: '🧵', skill: 'FDM printing', learnAs: 'fdm', teaches: ['printbench'],
  wiki: ['Fused filament fabrication'], learned: 'FDM melts plastic filament in a hot nozzle and lays it down one thin line at a time; the bed must be level and clean, and supports hold up overhangs.',
  needs: ['filament'], words: [/\bfdm\b|fff|prusa|filament printer/i],
  products: ['An FDM-printed PETG bracket', 'An FDM-printed cable clip set', 'An FDM-printed go-kart dash mount'],
  makes: [/bracket|clip|mount|enclosure|case|knob/],
  plan(job) {
    const name = madeName('FDM-printed', 'PETG', job.make, wsPick(this.products));
    const key = this.key;
    let fail = false;
    return {
      title: `Printing ${wsWhat(name)} on the FDM printer`, product: name,
      stops: [{
        key, act: async ctx => {
          const inner = ctx.model.userData.inner, u = inner.userData;
          const W = (o, x, y, z) => wshWorld(o, x, y, z);
          // his right hand on the knob of the screen, his left on the bed while he levels it
          let free = wshHands(() => ({ l: W(u.bed, 0, 0.02, 0.14), r: W(inner, 0.215, 0.1, 0.225) }), false);
          try { await machineStep(ctx, 'Slicing the model and levelling the bed', 1800, null, 'Slice, level, heat up. PLA at 215, the bed at 60.'); } finally { free(); }
          const fil = useWorkshopSupply('filament', 40, 'FDM print');
          if (!fil) return false;
          // the filament fed off the spool into the extruder by hand
          free = wshHands(() => ({ l: W(inner, 0.02, 0.44, 0.02), r: W(u.head, 0, 0.03, 0.035) }), false);
          try { await machineStep(ctx, 'Loading the filament', 1600, (k) => { if (u.spool) u.spool.rotation.x = -k * 1.5; }, 'Feed it in until it comes out of the nozzle.'); } finally { free(); }
          const part = amMark(amOnSheet(wsPartOn(inner, name, 0.14, { y: 0.0072 })), name);
          part.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(fil.color || '#f97316'); } });
          u.bed.add(part);
          part.userData.full = part.scale.y;
          part.scale.y *= 0.01;
          const full = part.userData.full;
          fail = printFails(key, ...PRINT_FAILS.fdm);
          await machineStep(ctx, `Printing ${wsWhat(name)}`, 7000, (k, t) => {
            const kk = fail ? Math.min(k, 0.45) : k;
            u.head.position.x = Math.sin(t * 7) * u.travel.x;
            u.bed.position.z = Math.sin(t * 5.3) * u.travel.z;
            { const y = AM_NOZZLE + kk * (part.userData.tall || 0.1), d = Math.min(1, k * 25); u.gantry.position.y += (y - u.gantry.position.y) * d; }
            if (u.spool) u.spool.rotation.x = t * 1.5;
            part.scale.y = Math.max(0.01, kk) * full;
            if (fail && k > 0.45) part.rotation.z = (k - 0.45) * 1.2;
          });
          if (fail && !printLeft()) {
            ctx.say(...PRINT_FAILS.fdm);
            await ctx.wait(1800);
            // (the failed print lifted off and taken off the bed)
            if (!wshLeaving()) { await wshTake(part); if (part.parent) part.parent.remove(part); await wshLetGo(); }
            return false;
          }
          if (wshLeaving()) return true;   // (it prints on by itself: the part grows on the bed until he comes back)
          await amOffThePlate(ctx, ctx.model, 'Flexing it off the steel sheet');
          return true;
        }
      }, amBenchStop()],
      collect: (ctx, title, rec) => amCollect(ctx, title, rec),
      cleanup: wshLetGo,
      finish: printerFinish(key, name, 'FDM printer'),
      failed: () => { machineSkill(key, 3); if (typeof printerState === 'function') printerState().lessons.adhesion = true; state.speechBubble = 'The FDM print failed. I learned something about bed adhesion.'; }
    };
  }
});

// SLA / DLP / MSLA: resin in a vat, the platform peels each cured layer up out of it, then wash and cure
function resinPlan(def, job, prefix, products, label) {
      const key = def.key;
      const name = madeName(prefix, 'resin', job.make, wsPick(products));
      let ok = true;
      return {
        title: `Printing ${wsWhat(name)} on the ${label}`, product: name,
        speech: 'Gloves on first. Resin is nasty on skin.',
        stops: [
          {
            key, act: async ctx => {
              const u = ctx.model.userData.inner.userData;
              useWorkshopSupply('gloves', 1, 'Resin printing');
              await nitrileFor(ctx, key, 'Resin is nasty on skin: nitrile gloves first.');
              // the cover up, his hands at the tank while he fills it, the cover shut again
              const inner = ctx.model.userData.inner;
              await amCover(ctx, inner, true);
              const free = wshHands(() => ({ l: wshWorld(inner, -0.11, 0.24, 0.14), r: wshWorld(inner, 0.11, 0.24, 0.14) }));
              try { await machineStep(ctx, 'Shaking the resin, filling the tank', 2000, () => {}, 'Shake the resin well, fill the tank to the line.'); } finally { free(); }
              await amCover(ctx, inner, false);
              useWorkshopSupply('resin', 1, `${label} print`);
              const part = amMark(wsPartOn(ctx.model.userData.inner, name, 0.1, { y: -0.012 }), name);
              part.rotation.x = Math.PI;
              u.platform.add(part);
              const full = part.scale.x;
              part.userData.full = full;
              part.scale.y = 0.01;
              ok = !printFails(key, ...PRINT_FAILS.resin);
              await machineStep(ctx, `Printing ${wsWhat(name)} layer by layer`, 8000, (k, t) => {
                const layers = 26, f = k * layers, lk = f - Math.floor(f);
                const reach = ok ? k : Math.min(k, 0.5);
                u.platform.position.y = 0.215 + reach * 0.16 + (lk < 0.5 ? lk * 0.03 : (1 - lk) * 0.03);
                wsGlowSet(u.uv, lk > 0.6 ? 1 : 0);
                part.scale.y = Math.max(0.01, reach) * full;
                if (!ok && k > 0.5) part.visible = false; // it stayed stuck to the film in the vat
              });
              wsGlowSet(u.uv, 0);
              if (wshLeaving()) { await nitrileDone(ctx); return true; }   // (it prints on by itself: the part grows on the platform until he comes back)
              if (!ok) {
                ctx.say(...PRINT_FAILS.resin);
                await ctx.wait(1500);
                u.platform.remove(part);
                return false;
              }
              await amOffThePlate(ctx, ctx.model, 'Lifting the platform off and draining it');
              return true;
            }
          },
          postStop('wash', 'Washing the print in IPA', 4500, POST_ANIMS.wash, { part: name, size: 0.09, consume: { ipa: 1 }, speech: 'Ten minutes swishing in isopropyl alcohol to get the sticky resin off.' }),
          postStop('cure', 'UV curing it on the turntable', 4500, POST_ANIMS.cure, { part: name, size: 0.09, speech: 'Then UV light and a little heat, so it is fully hard.' }),
          amBenchStop({ clip: true, size: 0.09 })
        ],
        collect: (ctx, title, rec) => amCollect(ctx, title, rec),
        cleanup: wshLetGo,
        finish: printerFinish(key, name, label),
        failed: () => { machineSkill(key, 3); }
      };
    }

deskPrinterDef('sla', 'Formlabs Form 3 (SLA)', 'SLA printer', slaPrinterModel, 1, {
  emoji: '🧪', skill: 'SLA printing', teaches: ['wash', 'cure', 'printbench'],
  wiki: ['Stereolithography'], learned: 'SLA cures liquid photopolymer resin with a UV laser, one layer at a time on an upside-down platform. The prints must be washed in isopropyl alcohol and UV-cured, and resin needs gloves.',
  needs: ['resin', 'ipa', 'gloves'], words: [/\bsla\b|stereolith|form ?3|formlabs|resin printer/i],
  products: ['An SLA-printed resin miniature figure', 'An SLA-printed resin gear', 'An SLA-printed resin jewellery master'], makes: [/miniature|figure|jewel|master|lens/],
  plan(job) { return resinPlan(this, job, 'SLA-printed', this.products, 'SLA printer'); }
});

deskPrinterDef('dlp', 'Anycubic DLP printer', 'DLP printer', dlpPrinterModel, 2, {
  emoji: '🧪', skill: 'DLP printing', teaches: ['wash', 'cure', 'printbench'],
  wiki: ['Digital Light Processing'], learned: 'DLP projects a whole layer of UV light at once with a projector chip, so it is fast. Like SLA it needs resin, gloves, an IPA wash and a UV cure.',
  needs: ['resin', 'ipa', 'gloves'], words: [/\bdlp\b|digital light/i],
  products: ['A DLP-printed resin ring', 'A DLP-printed resin micro gear'], makes: [/ring|micro/],
  plan(job) { return resinPlan(this, job, 'DLP-printed', this.products, 'DLP printer'); }
});

deskPrinterDef('msla', 'Elegoo Saturn (MSLA/LCD)', 'MSLA printer', msslaPrinterModel, 3, {
  emoji: '🧪', skill: 'MSLA printing', teaches: ['wash', 'cure', 'printbench'],
  wiki: ['Stereolithography'], learned: 'MSLA (masked SLA) shines UV LEDs through an LCD screen that masks each layer\'s shape. Same resin rules: gloves, an IPA wash and a UV cure.',
  needs: ['resin', 'ipa', 'gloves'], words: [/\bmsla\b|\blcd printer|saturn|elegoo|masked/i],
  products: ['An MSLA-printed tabletop miniature', 'An MSLA-printed resin enclosure'], makes: [/tabletop|terrain/],
  plan(job) { return resinPlan(this, job, 'MSLA-printed', this.products, 'MSLA printer'); }
});

registerWorkshopMachine({
  key: 'wash', name: 'Form Wash (IPA)', short: 'wash station', kind: 'post', floor: 1, at: { x: deskSpot(4).x, z: deskSpot(4).z, ry: -Math.PI / 2 }, size: { w: DESK_ROW[4][1], h: 1.17, d: DESK_ROW[4][2] },
  stand: { x: DESK.x - DESK_STAND, z: deskSpot(4).z }, learnAs: 'wash', skill: 'Washing resin prints',
  model: () => deskMachine(washStationModel())
});
registerWorkshopMachine({
  key: 'cure', name: 'Form Cure (UV)', short: 'cure station', kind: 'post', floor: 1, at: { x: deskSpot(5).x, z: deskSpot(5).z, ry: -Math.PI / 2 }, size: { w: DESK_ROW[5][1], h: 0.7, d: DESK_ROW[5][2] },
  stand: { x: DESK.x - DESK_STAND_TALL, z: deskSpot(5).z }, learnAs: 'cure', skill: 'UV curing',
  model: () => deskMachine(cureStationModel())
});

// SLS: a nylon powder bed fused by a laser, cooled, then depowdered and bead blasted
registerWorkshopMachine({
  // In the north building's zone A (js/workshopnorth.js), facing the main aisle at P/D A4, at its real
  // size: 1.32 x 1.067 x 2.204 m (EOS datasheet; Appendix A of the layout plan), 1.6 units to the metre
  key: 'sls', name: 'EOS Formiga P 110 (SLS)', short: 'SLS printer', kind: 'printer', building: 'north', floor: 1, at: { x: -2.2, z: 3.4, ry: Math.PI / 2 }, size: { w: 2.11, h: 3.53, d: 1.71 }, color: 0xeef0f2,
  emoji: '🟫', skill: 'SLS printing', teaches: ['depowder', 'beadblast'], model: slsPrinterModel,
  wiki: ['Selective laser sintering'], learned: 'SLS spreads thin layers of nylon PA12 powder and a laser sinters each slice; the loose powder holds the part up, so it needs no supports. Afterwards it cools, is dug out and depowdered, then bead blasted smooth. Fine powder means a respirator.',
  // (the powder comes on a pallet; what is made of it weighs a pound or two and goes down in his hands. He said it was too heavy for the stair and went off empty-handed)
  heavyMade: () => false,
  needs: ['pa12', 'respirator', 'blastMedia', 'gloves'], words: [/\bsls\b|selective laser sinter|formiga/i],
  products: ['An SLS-printed nylon hinge', 'An SLS-printed nylon drone arm', 'An SLS-printed nylon go-kart duct'], makes: [/hinge|duct|drone arm|clip/],
  plan(job) {
    const key = this.key, name = madeName('SLS-printed', 'nylon', job.make, wsPick(this.products));
    return {
      title: `Printing ${wsWhat(name)} on the SLS printer`, product: name, speech: 'Nylon powder is as fine as flour. Slowly, so none of it flies.',
      stops: [
        {
          key, act: async ctx => {
            const u = ctx.model.userData;
            await amDoor(ctx, u, false);   // (left open when he was called away)
            await nitrileFor(ctx, key, 'Fine powder: gloves on.');
            await machineStep(ctx, 'Loading PA12 powder', 2200, null, 'Fresh powder mixed with recycled, into the hopper.');
            await nitrileDone(ctx, key);
            useWorkshopSupply('pa12', 1, 'SLS build');
            useWorkshopSupply('gloves', 1, 'Nylon powder');
            mmSetTower(u.tower, 'run');
            await machineStep(ctx, 'Preheating the powder bed', 1600, k => wsGlowSet(u.window, k * 0.5));
            await machineStep(ctx, `Sintering ${wsWhat(name)} layer by layer`, 8000, (k, t) => powderBedFrame(u, k, t));
            await machineStep(ctx, 'Letting the build cake cool down slowly', 2200, k => wsGlowSet(u.window, 0.5 * (1 - k)));
            wsMachineIdle(u);
            return true;
          }
        },
        postStop('depowder', 'Digging out and depowdering the part', 3500, POST_ANIMS.depowder, { part: name, size: 0.14, decake: true }),
        // (finished in the bead blaster's cabinet, in the north building where it was made: out of it into his hands, and home with him)
        postStop('beadblast', 'Bead blasting it smooth', 3500, POST_ANIMS.blast, { part: name, size: 0.14, consume: { blastMedia: 1 }, clean: true })
      ],
      collect: (ctx, title) => amBigCollect(ctx, title, key, name, 0.14),
      cleanup: wshLetGo,
      finish: printerFinish(key, name, 'SLS printer')
    };
  }
});

registerWorkshopMachine({
  key: 'depowder', name: 'Depowdering station', short: 'depowder station', kind: 'post', floor: 1, at: { x: 3.45, z: -6.75, ry: 0 }, size: { w: 0.9, h: 1.3, d: 0.6 },
  learnAs: 'depowder', skill: 'Depowdering', model: depowderStationModel
});
registerWorkshopMachine({
  key: 'beadblast', name: 'Bead blast cabinet', short: 'bead blaster', kind: 'post', floor: 1, at: { x: 2.0, z: -6.75, ry: 0 }, size: { w: 0.9, h: 1.4, d: 0.6 },
  learnAs: 'beadblast', skill: 'Bead blasting', model: beadBlastModel
});

// DMLS/SLM: metal powder under argon, a fibre laser; then off the plate by wire EDM (or the bandsaw) and heat treated
registerWorkshopMachine({
  key: 'dmls', name: 'EOS M 290 (DMLS/SLM)', short: 'DMLS printer', kind: 'printer', floor: 1, at: { x: -2.65, z: 4.35, ry: 0 }, size: { w: 2.3, h: 1.8, d: 1.0 }, color: 0xd2d5d9,
  emoji: '🔩', skill: 'Metal 3D printing (DMLS)', teaches: ['edm', 'bandsaw', 'furnace'], model: dmlsPrinterModel,
  stand: { x: -2.75, z: 4.8 },
  wiki: ['Selective laser melting', 'Electrical discharge machining'], learned: 'DMLS/SLM melts metal powder with a fibre laser in a chamber flooded with argon so it can\'t oxidise. The part is welded to a steel build plate: it comes off by wire EDM or bandsaw, then gets a stress-relief heat treatment. Metal powder needs a respirator and gloves.',
  needs: ['steelPowder', 'argonHP', 'respirator', 'gloves', 'heatGloves', 'edmWire'], words: [/\bdmls\b|\bslm\b|metal (3d )?print|laser melt|m ?290/i],
  products: ['A DMLS-printed stainless steel bracket', 'A DMLS-printed stainless rocket nozzle', 'A DMLS-printed stainless manifold'], makes: [/nozzle|manifold|metal bracket/],
  plan(job) {
    const key = this.key, name = madeName('DMLS-printed', 'stainless', job.make, wsPick(this.products));
    return {
      title: `Printing ${wsWhat(name)} in steel`, product: name, speech: 'Metal powder: gloves for that, and the chamber gets filled with argon first.',
      stops: [
        {
          key, act: async ctx => {
            const u = ctx.model.userData;
            await amDoor(ctx, u, false);   // (left open when he was called away)
            useWorkshopSupply('gloves', 1, 'Metal powder');
            await nitrileFor(ctx, key, 'Metal powder: gloves on.');
            await machineStep(ctx, 'Loading 316L powder', 2200, null, 'The powder goes in through the glove ports.');
            await nitrileDone(ctx, key);
            useWorkshopSupply('steelPowder', 1, 'DMLS build');
            useWorkshopSupply('argonHP', 1, 'Argon purge');
            mmSetTower(u.tower, 'wait');
            await machineStep(ctx, 'Purging the chamber with argon', 3000, (k, t) => { if (u.gauge) u.gauge.rotation.z = -k * 2.4; }, 'Oxygen falling... under 0.1 percent. Good.');
            mmSetTower(u.tower, 'run');
            await machineStep(ctx, `Laser-melting ${wsWhat(name)}`, 9000, (k, t) => powderBedFrame(u, k, t, { layers: 30, glow: 0.8 }));
            wsMachineIdle(u);
            return true;
          }
        },
        postStop('edm', 'Wire EDM cutting it off the build plate', 4000, POST_ANIMS.edm, { part: name, size: 0.16, consume: { edmWire: 1 }, offPlate: true, speech: 'A brass wire and a lot of tiny sparks, under water.' }),
        postStop('furnace', 'Stress-relief heat treatment', 4000, POST_ANIMS.furnace, { part: name, size: 0.16, clean: true, speech: 'Two hours at 650 degrees takes the stress out of the metal.' }),
        amBenchStop({ size: 0.16 })
      ],
      collect: (ctx, title) => amBigCollect(ctx, title, key, name, 0.16),
      cleanup: wshLetGo,
      finish: printerFinish(key, name, 'DMLS printer')
    };
  }
});

registerWorkshopMachine({
  key: 'edm', name: 'Sodick wire EDM', short: 'wire EDM', kind: 'post', floor: 1, at: { x: -3.0, z: -6.75, ry: 0 }, size: { w: 1.0, h: 1.8, d: 0.85 },
  learnAs: 'edm', skill: 'Wire EDM', model: wireEdmModel
});
registerWorkshopMachine({
  key: 'bandsaw', name: 'Horizontal bandsaw', short: 'bandsaw', kind: 'post', floor: 1, at: { x: -2.9, z: -6.97, ry: 0 }, size: { w: 1.51, h: 1.52, d: 0.72 }, stand: { x: -2.6, z: -6.3 },
  learnAs: 'bandsaw', skill: 'Bandsaw cutting', model: () => wsReal(bandsawModel())
});
registerWorkshopMachine({
  key: 'furnace', name: 'Sintering / heat-treat furnace', short: 'furnace', kind: 'post', floor: 1, at: { x: -1.45, z: 6.7, ry: Math.PI }, size: { w: 0.95, h: 1.3, d: 0.85 }, stand: { x: -1.45, z: 5.7 },
  learnAs: 'furnace', skill: 'Heat treating and sintering', model: () => heatFurnaceModel()
});

// MJF: PA12 with fusing and detailing agents, infrared fusing; it cools in the build unit, then unpacking
registerWorkshopMachine({
  key: 'mjf', name: 'HP Jet Fusion 5200 (MJF)', short: 'MJF printer', kind: 'printer', floor: 1, at: { x: -3.0, z: 6.7, ry: Math.PI }, size: { w: 1.5, h: 1.5, d: 0.8 }, color: 0xeef0f2,
  emoji: '🟫', skill: 'MJF printing', teaches: ['mjfstation', 'beadblast'], model: mjfPrinterModel, stand: { x: -3.0, z: 5.6 },
  wiki: ['Multi Jet Fusion'], learned: 'Multi Jet Fusion spreads PA12 powder, jets a fusing agent where the part goes and a detailing agent round its edges, then an infrared lamp fuses the layer. The build unit cools for hours before unpacking at the processing station, then bead blasting.',
  needs: ['pa12', 'fusingAgent', 'detailingAgent', 'respirator', 'blastMedia', 'gloves'], words: [/\bmjf\b|multi ?jet fusion|jet fusion|\bhp\b.*print/i],
  products: ['An MJF-printed nylon go-kart pedal', 'An MJF-printed nylon gear set', 'An MJF-printed nylon lattice insole'], makes: [/pedal|gear set|insole|kart/],
  plan(job) {
    const key = this.key, name = madeName('MJF-printed', 'nylon', job.make, wsPick(this.products));
    return {
      title: `Printing ${wsWhat(name)} on the MJF printer`, product: name,
      stops: [
        {
          key, act: async ctx => {
            const u = ctx.model.userData;
            await amUnitHome(ctx, ctx.model, u.unit);
            await nitrileFor(ctx, key, 'Fine powder: gloves on.');
            await machineStep(ctx, 'Loading powder, checking the agents', 2000);
            await nitrileDone(ctx, key);
            useWorkshopSupply('pa12', 1, 'MJF build');
            useWorkshopSupply('gloves', 1, 'Nylon powder');
            useWorkshopSupply('fusingAgent', 1, 'MJF build');
            useWorkshopSupply('detailingAgent', 1, 'MJF build');
            mmSetTower(u.tower, 'run');
            await machineStep(ctx, `Fusing ${wsWhat(name)}`, 8000, (k, t) => {
              const sweep = Math.sin(t * 2.2);
              u.recoater.position.x = sweep * 0.24;
              u.dot.position.x = -sweep * 0.24;
              wsGlowSet(u.dot, 0.9);
              wsGlowSet(u.window, 0.55 + Math.abs(sweep) * 0.3);
              u.bed.position.y = -k * 0.03;
            });
            wsMachineIdle(u);
            await machineStep(ctx, 'Letting the build unit cool in its bay', 2500, null, 'It has to cool slowly or the parts warp.');
            return true;
          }
        },
        postStop('mjfstation', 'Brushing and sieving the powder off at the processing station', 3500, POST_ANIMS.unpack, { part: name, size: 0.14 }),
        postStop('beadblast', 'Bead blasting it clean', 3000, POST_ANIMS.blast, { part: name, size: 0.14, consume: { blastMedia: 1 }, clean: true }),
        amBenchStop({ size: 0.14 })
      ],
      collect: (ctx, title) => amBigCollect(ctx, title, key, name, 0.14),
      cleanup: wshLetGo,
      finish: printerFinish(key, name, 'MJF printer')
    };
  }
});
registerWorkshopMachine({
  key: 'mjfstation', name: 'HP processing station', short: 'MJF processing station', kind: 'post', floor: 1, at: { x: -0.95, z: 1.95, ry: 0 }, size: { w: 1.0, h: 1.6, d: 0.75 },
  learnAs: 'mjfstation', skill: 'MJF unpacking', model: mjfStationModel
});

// PolyJet: jetted photopolymer droplets cured by UV, with gel support that a waterjet washes off
registerWorkshopMachine({
  key: 'polyjet', name: 'Stratasys J850 (PolyJet)', short: 'PolyJet printer', kind: 'printer', floor: 1, at: { x: 3.2, z: 2.3, ry: 0 }, size: { w: 1.35, h: 1.4, d: 0.9 }, color: 0xeef0f2,
  emoji: '🌈', skill: 'PolyJet printing', teaches: ['waterjet'], model: polyjetPrinterModel, stand: { x: 3.2, z: 3.15 },
  wiki: ['Material jetting'], learned: 'PolyJet material jetting sprays tiny drops of photopolymer like an inkjet and cures each layer with UV lamps, in many colours at once. Gel support fills the gaps and is blasted off with a waterjet afterwards.',
  needs: ['polyjetCart', 'supportCart', 'gloves'], words: [/polyjet|material jetting|stratasys|j850/i],
  products: ['A PolyJet-printed multi-colour prototype', 'A PolyJet-printed clear enclosure'], makes: [/prototype|clear/],
  plan(job) {
    const key = this.key, name = madeName('PolyJet-printed', 'photopolymer', job.make, wsPick(this.products));
    return {
      title: `Printing ${wsWhat(name)} on the PolyJet printer`, product: name,
      stops: [
        {
          key, act: async ctx => {
            const u = ctx.model.userData;
            await amDoor(ctx, u, false);   // (left open when he was called away)
            useWorkshopSupply('gloves', 1, 'PolyJet');
            await nitrileFor(ctx, key, 'Uncured resin in the cartridges: gloves on.');
            await machineStep(ctx, 'Changing the resin cartridges', 1800);
            await nitrileDone(ctx, key);
            useWorkshopSupply('polyjetCart', 1, 'PolyJet build');
            useWorkshopSupply('supportCart', 1, 'PolyJet support');
            const part = wsPartOn(ctx.model, name, 0.22, { y: 0.012, z: AM_TRAY_Z });
            part.name = 'amTrayPart';
            u.tray.add(part);
            const full = part.scale.x;
            part.scale.y = 0.01;
            mmSetTower(u.tower, 'run');
            await machineStep(ctx, `Jetting ${wsWhat(name)}`, 8000, (k, t) => {
              u.block.position.x = Math.sin(t * 2.6) * 0.38;
              wsGlowSet(u.lamp, 0.7 + Math.random() * 0.3);
              u.tray.position.y = 1.06 - k * 0.02;
              part.scale.y = Math.max(0.01, k) * full;
            });
            if (wshLeaving()) return true;   // (it prints on by itself, the part growing on the tray)
            wsGlowSet(u.lamp, 0);
            mmSetTower(u.tower, 'idle');
            u.tray.remove(part);
            return true;
          }
        },
        postStop('waterjet', 'Waterjetting the gel support away', 4000, POST_ANIMS.waterjet, { part: name, size: 0.16, clean: true }),
        amBenchStop({ size: 0.16 })
      ],
      collect: async (ctx, title) => {
        const u = ctx.model && ctx.model.userData;
        if (u && u.tray) { const old = u.tray.getObjectByName('amTrayPart'); if (old) old.name = 'amTrayDone'; wsGlowSet(u.lamp, 0); }
        await amBigCollect(ctx, title, key, name, 0.22);
      },
      cleanup: wshLetGo,
      finish: printerFinish(key, name, 'PolyJet printer')
    };
  }
});
registerWorkshopMachine({
  key: 'waterjet', name: 'Support-removal waterjet', short: 'waterjet', kind: 'post', floor: 1, at: { x: -1.45, z: 6.76, ry: Math.PI }, size: { w: 1.31, h: 1.78, d: 1.02 }, stand: { x: -1.45, z: 5.85 },
  learnAs: 'waterjet', skill: 'Support removal', model: () => wsReal(waterjetBoothModel())
});

// Binder jetting: powder glued by a jetted binder, cured, depowdered as a fragile "green" part, sintered
registerWorkshopMachine({
  key: 'binder', name: 'ExOne InnoventX (binder jetting)', short: 'binder jet printer', kind: 'printer', floor: 1, at: { x: 1.9, z: 5.45, ry: Math.PI }, size: { w: 1.1, h: 1.5, d: 0.85 }, color: 0xb8bec6,
  emoji: '⚙️', skill: 'Binder jetting', teaches: ['furnace', 'depowder'], model: binderJetModel, stand: { x: 1.9, z: 4.75 },
  wiki: ['Binder jetting', 'Sintering'], learned: 'Binder jetting glues metal powder layer by layer with a liquid binder from an inkjet head, no laser. The "green" part is cured, gently depowdered, then sintered in a furnace near melting point, where it shrinks about a fifth into solid metal.',
  needs: ['bjPowder', 'binder', 'respirator', 'gloves', 'heatGloves'], words: [/binder.?jet|exone|innovent/i],
  products: ['A binder-jetted stainless impeller', 'A binder-jetted stainless gear'], makes: [/impeller|gear/],
  plan(job) {
    const key = this.key, name = madeName('binder-jetted', 'stainless', job.make, wsPick(this.products));
    return {
      title: `Binder jetting ${wsWhat(name)}`, product: name,
      stops: [
        {
          key, act: async ctx => {
            const u = ctx.model.userData;
            await amDoor(ctx, u, false);   // (left open when he was called away)
            await nitrileFor(ctx, key, 'Metal powder: gloves on.');
            await machineStep(ctx, 'Filling the powder hopper', 2000, null, 'Steady, no dust in the air.');
            await nitrileDone(ctx, key);
            useWorkshopSupply('gloves', 1, 'Metal powder');
            useWorkshopSupply('bjPowder', 1, 'Binder jet build');
            useWorkshopSupply('binder', 1, 'Binder jet build');
            mmSetTower(u.tower, 'run');
            await machineStep(ctx, `Binder jetting ${wsWhat(name)}`, 7000, (k, t) => powderBedFrame(u, k, t, { noBeam: true, glow: 0.25 }));
            await machineStep(ctx, 'Curing the bed (green part)', 2200, k => wsGlowSet(u.window, 0.6 * Math.sin(k * Math.PI)));
            wsMachineIdle(u);
            return true;
          }
        },
        postStop('depowder', 'Carefully depowdering the fragile green part', 3000, POST_ANIMS.depowder, { part: name, size: 0.16, offPlate: true }),
        postStop('furnace', 'Sintering it in the furnace (it shrinks about 20%)', 5000, POST_ANIMS.furnace, { part: name, size: 0.13, clean: true }),
        amBenchStop({ size: 0.13 })
      ],
      collect: (ctx, title) => amBigCollect(ctx, title, key, name, 0.16),
      cleanup: wshLetGo,
      finish: printerFinish(key, name, 'binder jet printer')
    };
  }
});

// The welding robot's part grows on a base plate (metres, in the cell's space), k: how much of it is there
const DED_PLATE = { w: 0.16, t: 0.012 }, DED_TALL = 0.09;
function dedGrow(part, k) {
      const b = part.getObjectByName('dedBody');
      if (!b) return;
      const h = Math.max(0.001, DED_TALL * k); b.scale.y = h; b.position.y = DED_PLATE.t + h / 2;
    }
// Off its base plate at the metal band saw: the bow up by its end handle, the part laid in the vice with the plate just past the blade, the vice
// shut, the switch; the bow comes down through it by its own weight; up again, the part out, the plate left in the vice
const SAW_UP = 0.52, SAW_WHEEL = { x: 1.3, z: 0.2 };
async function dedSawOff(ctx, name) {
      const m = typeof workshopModel === 'function' ? workshopModel('bandsaw') : null, u = m && m.userData;
      if (!u || !u.arm || !wshHolding() || !ctx.walk) return;
      const P = new THREE.Vector3(), Q = new THREE.Vector3(), handle = () => { u.arm.updateWorldMatrix(true, false); return u.arm.localToWorld(P.set(0.86, 0.10, 0.02)); };
      ctx.say('Taking it to the band saw', 'The base plate comes off now.');
      await wshToStand(ctx, 'bandsaw');
      m.children.filter(c => c.userData && c.userData.amOldPlate).forEach(c => m.remove(c));   // (the last one went into the scrap)
      const part = amMark(amPieceLike(carriedObject, m), name);
      part.position.set(0.0635, 0.73, 0.05 + 0.002 + DED_PLATE.t); part.rotation.set(-Math.PI / 2, 0, 0);
      ctx.say('Opening the saw'); await sawBowOneHand(ctx, u, handle, SAW_UP);
      m.add(part);
      ctx.say('Clamping it in the vice'); await wshPut(part);
      // (round to its right end for the vice's hand wheel, bent to it: from the front it is an arm too far)
      const D = WORKSHOP_MACHINES.bandsaw, bend = async (x, y, z) => (typeof garageBendTo === 'function' ? await garageBendTo(wshWorld(m, x, y, z).clone()) : null);
      await ctx.walk(D.at.x + SAW_WHEEL.x, D.at.z + SAW_WHEEL.z);
      { const w = amGroup(ctx) ? amGroup(ctx).worldToLocal(wshWorld(m, 0.47, 0.69, -0.05)) : D.at; if (ctx.face) ctx.face(w.x, w.z); }
      let up = await bend(0.47, 0.69, -0.05);
      const wheel = wshHands(() => ({ l: null, r: wshWorld(m, 0.475, 0.69 + 0.05 * Math.sin(ctx.sawT || 0), -0.05 + 0.05 * Math.cos(ctx.sawT || 0), Q) }));
      try { await ctx.wait(900); await ctx.animate(1500, k => { ctx.sawT = k * Math.PI * 4; }); } finally { wheel(); if (up) await up(); }
      await wshToStand(ctx, 'bandsaw');
      up = await bend(0.29, 0.55, 0.2);
      useWorkshopSupply('bandsawBlade', 1, 'Sawing the DED part off its base plate');
      const at = wshHands(() => ({ l: null, r: wshWorld(m, 0.29, 0.55, 0.2, Q) }));
      try { await machineStep(ctx, 'Sawing it off its base plate', 6000, (k, t) => { u.arm.rotation.z = SAW_UP * (1 - k); if (u.blade) u.blade.position.x = 0.4 + Math.sin(t * 40) * 0.01; }, 'Slow and steady, the saw does the work.'); } finally { at(); if (up) await up(); }
      if (u.blade) u.blade.position.x = 0.4;
      machineSkill('bandsaw', 3);
      await sawBowOneHand(ctx, u, handle, SAW_UP);
      amOffPlate(part, m);
      ctx.say('Taking the part out of the vice');
      await wshTake(part); if (part.parent) part.parent.remove(part);
      await sawBowOneHand(ctx, u, handle, 0);
    }
// (the bow moved with one hand, the part in the crook of the other arm, as at a printer's door: amDoor)
async function sawBowOneHand(ctx, u, handle, to) {
      const obj = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.parent === keloGroup ? carriedObject : null, K = new THREE.Vector3();
      let keep = null;
      if (obj && typeof keloPalmLocal === 'function') { keep = keloPalmLocal(keloLeftHand, new THREE.Vector3()).clone(); obj.userData.armHold = { p: obj.position.clone(), q: obj.quaternion.clone() }; }
      const a0 = u.arm.rotation.z, free = wshHands(() => ({ r: handle(), l: keep ? keloGroup.localToWorld(K.copy(keep)) : null }));
      try { await ctx.wait(700); await ctx.animate(1100, k => { u.arm.rotation.z = a0 + (to - a0) * k * k * (3 - 2 * k); }); } finally { free(); if (obj) delete obj.userData.armHold; }
      await ctx.wait(200);
    }

// DED: a robot arm with a wire-fed deposition head lays down weld beads under argon; then machined on the Haas
registerWorkshopMachine({
  key: 'ded', name: 'DED robot cell', short: 'DED cell', kind: 'printer', floor: 1, at: { x: -2.03, z: -2.36, ry: Math.PI / 2 }, size: { w: 3.28, h: 3.04, d: 3.14 }, color: 0xf4b400,
  emoji: '🤖', skill: 'Directed energy deposition', model: () => wsReal(dedCellModel()), stand: { x: 0.16, z: -3.3 },
  wiki: ['Directed energy deposition'], learned: 'Directed energy deposition feeds metal wire (or powder) into a melt pool made by an arc or laser on a robot arm, under shielding gas, building big near-net shapes bead by bead. The rough part is then machined to size.',
  needs: ['dedWire', 'shieldGas', 'weldHelmet', 'heatGloves', 'cutGloves', 'endMills', 'coolant'], words: [/\bded\b|directed energy|robot arm|wire arc|waam/i],
  products: ['A DED-built stainless turbine blade', 'A DED-built stainless flange'], makes: [/turbine|flange|blade/],
  plan(job) {
    const key = this.key, name = madeName('DED-built', 'stainless', job.make, wsPick(this.products));
    // the part: a stainless flange blank, 125 mm across and 90 mm tall as deposited (about 8.5 kg: by hand), its bottom
    // on its base plate (160 x 160 x 12 mm), clamped on the turntable; the band saw takes it off that (dedSawOff)
    const blank = model => {
      const part = amMark(new THREE.Group(), name), p = model.userData.plate;
      const b = mmBox(part, DED_PLATE.w, DED_PLATE.t, DED_PLATE.w, 'steel', 0, 0, 0); b.name = 'amPlate';
      mmCyl(part, 0.1 / WS_REAL, DED_TALL, 'steel', 0, DED_PLATE.t + DED_TALL / 2, 0).name = 'dedBody';
      part.position.set(p.x, p.y, p.z);
      model.add(part);
      return part;
    };
    const offTable = async (ctx, part) => {
      const u = ctx.model.userData;
      // the deposited part off the turntable into his hands, carried to the Haas: he steps into the cell
      // through its light curtain (the robot parked) to the positioner's front, as it is too far to reach
      // from outside (118 cm live from the cell's side)
      await gloveFor(ctx, 'heat', null, 'The part is still hot from the arc: the long gloves on.');
      const G = amGroup(ctx);
      if (ctx.walk && G) {
        const at = wshWorld(ctx.model, u.plate.x, 0, u.plate.z + 0.48), f = wshWorld(ctx.model, u.plate.x, 0, u.plate.z);
        await ctx.walk(at.x - G.position.x, at.z - G.position.z);
        if (ctx.face) ctx.face(f.x - G.position.x, f.z - G.position.z);
      }
      ctx.say('Lifting the part off the turntable');
      await wshTake(part);
      if (part.parent) part.parent.remove(part);
      await amCoolDown(ctx);
      await dedSawOff(ctx, name);
    };
    return {
      title: `Building ${wsWhat(name)} with the DED robot`, product: name, speech: 'I set it going and watch the first bead. The arm does the rest.',
      stops: [
        {
          key, act: async ctx => {
            const u = ctx.model.userData;
            useWorkshopSupply('dedWire', 1, 'DED build');
            useWorkshopSupply('shieldGas', 1, 'DED shielding gas');
            const old = amFindPart(ctx.model); if (old && old.parent) old.parent.remove(old);
            const part = blank(ctx.model);
            dedGrow(part, 0);
            const hood = typeof faceGearOn === 'function' && await faceGearOn(ctx, 'hood', key, 'My helmet first. That arc is as bright as the sun.');
            if (hood) { faceGear.dark = true; await faceGearDown(true, ctx, 'Watching the first bead', 'Helmet down. That arc is bright.'); }
            ctx.watchMs = 12000;   // (he sees the first bead go down well before he leaves it)
            mmSetTower(u.tower, 'run');
            await machineStep(ctx, `Depositing ${wsWhat(name)} bead by bead`, 9000, (k, t) => {
              const a = t * 2.4;
              u.turret.rotation.y = -0.9 + Math.sin(a) * 0.18;
              u.shoulder.rotation.z = -0.55 + Math.cos(a) * 0.06 - k * 0.15;
              u.elbow.rotation.z = -0.35 - Math.sin(a) * 0.08 + k * 0.1;
              u.wrist.rotation.z = 0.9;
              u.table.rotation.y = t * 1.2;
              part.rotation.y = t * 1.2;
              dedGrow(part, k);
              u.tip.visible = Math.random() > 0.1;
              wsGlowSet(u.tip, 0.7 + Math.random() * 0.3);
            });
            ctx.watchMs = 0;
            if (hood) await faceGearOff(ctx, wshLeaving() ? null : key);
            if (wshLeaving()) return true;   // (it goes on by itself: he comes back for the part, collect below)
            wsGlowSet(u.tip, 0);
            mmSetTower(u.tower, 'idle');
            part.rotation.y = 0;
            await offTable(ctx, part);
            return true;
          }
        },
        {
          key: 'haasvs1', act: async ctx => {
            const u = ctx.model.userData;
            useWorkshopSupply('coolant', 1, 'Machining the DED part');
            useWorkshopSupply('endMills', 1, 'Machining the DED part');
            // the part he carried clamped in the vise as the cycle's stock (the Haas's own stock block put back after)
            const held = wshHolding() ? carriedObject : null;
            const prev = u.vise.userData.stock;
            let part = null;
            if (held) {
              part = amMark(amPieceLike(held, u.vise), name);
              part.position.set(0, 0.12, 0);
              u.vise.add(part);
              ctx.say('Clamping the part in the vise');
              await wshStepIn(ctx, 'haasvs1');
              await wshPut(part);
              if (prev) prev.visible = false;
              u.vise.userData.stock = part;
            }
            try {
              await haasCycle(ctx, u, `Machining the DED part to size`, 5000, name);
            } finally {
              if (part) {
                u.vise.userData.stock = prev;
                part.visible = true;
                part.scale.y = 0.65;   // (faced and turned to size: what the cycle took off)
              }
            }
            machineSkill('haasvs1', 3);
            // and out of the vise into his hands, to the printer bench
            if (part) {
              await gloveFor(ctx, 'cut', 'haasvs1', 'Fresh off the end mill, every edge is sharp: cut gloves on.');
              ctx.say('Taking the machined part out of the vise'); await wshStepIn(ctx, 'haasvs1'); await wshTake(part); if (part.parent) part.parent.remove(part);
              if (workGloveWorn()) await gloveTray(ctx, { title: 'Breaking the sharp edges with a file', speech: 'A few strokes on every edge, then I can hold it bare-handed.', ms: 3500 });
            }
            return true;
          }
        },
        amBenchStop({ size: 0.14 })
      ],
      cleanup: wshLetGo,
      collect: async ctx => {
        const u = ctx.model.userData;
        const part = amFindPart(ctx.model) || blank(ctx.model);   // (made again after a reload)
        dedGrow(part, 1); part.rotation.y = 0;
        wsGlowSet(u.tip, 0); u.tip.visible = false; mmSetTower(u.tower, 'idle');
        await offTable(ctx, part);
      },
      finish: printerFinish(key, name, 'DED cell')
    };
  }
});

// EBM: titanium powder melted by an electron beam in a vacuum, the bed preheated; powder recovered afterwards
registerWorkshopMachine({
  key: 'ebm', name: 'Arcam Q10 (EBM)', short: 'EBM printer', kind: 'printer', floor: 1, at: { x: 1.6, z: 2.3, ry: 0 }, size: { w: 1.6, h: 2.4, d: 0.95 }, color: 0x22272e,
  emoji: '⚡', skill: 'Electron beam melting', teaches: ['depowder'], model: ebmPrinterModel, stand: { x: 1.4, z: 3.25 },
  wiki: ['Electron-beam additive manufacturing'], learned: 'EBM melts titanium powder with an electron beam, so the chamber must be pumped down to a vacuum, and the whole bed is preheated to about 700 degrees. Afterwards the sintered powder cake is blasted off in the powder recovery system and reused.',
  needs: ['tiPowder', 'respirator', 'gloves'], words: [/\bebm\b|electron beam|arcam/i],
  products: ['An EBM-printed titanium lattice bracket', 'An EBM-printed titanium implant cup'], makes: [/titanium|implant|lattice/],
  plan(job) {
    const key = this.key, name = madeName('EBM-printed', 'titanium', job.make, wsPick(this.products));
    return {
      title: `Printing ${wsWhat(name)} in titanium`, product: name,
      stops: [
        {
          key, act: async ctx => {
            const u = ctx.model.userData;
            await amDoor(ctx, u, false);   // (left open when he was called away)
            useWorkshopSupply('gloves', 1, 'Titanium powder');
            await nitrileFor(ctx, key, 'Titanium powder: gloves on.');
            await machineStep(ctx, 'Loading the titanium powder', 2000, null, 'It can catch fire as dust, so slowly.');
            await nitrileDone(ctx, key);
            useWorkshopSupply('tiPowder', 1, 'EBM build');
            mmSetTower(u.tower, 'wait');
            await machineStep(ctx, 'Pumping the chamber down to a vacuum', 3000, k => { if (u.vac) u.vac.rotation.z = -k * 2.6; }, 'An electron beam only works in a vacuum.');
            await machineStep(ctx, 'Preheating the powder bed', 2000, k => wsGlowSet(u.window, k * 0.8));
            mmSetTower(u.tower, 'run');
            await machineStep(ctx, `EBM melting ${wsWhat(name)}`, 8000, (k, t) => powderBedFrame(u, k, t, { layers: 36, glow: 0.95 }));
            await machineStep(ctx, 'Cooling down under helium', 1800, k => wsGlowSet(u.window, 0.9 * (1 - k)));
            wsMachineIdle(u);
            return true;
          }
        },
        postStop('depowder', 'Blasting the powder cake off and recovering the powder', 3500, POST_ANIMS.depowder, { part: name, size: 0.15, decake: true, offPlate: true, clean: true }),
        amBenchStop({ size: 0.15 })
      ],
      collect: (ctx, title) => amBigCollect(ctx, title, key, name, 0.15),
      cleanup: wshLetGo,
      finish: printerFinish(key, name, 'EBM printer')
    };
  }
});

// LOM: sheets of paper glued and cut with a knife, one by one; the waste is cut into cubes and broken away
registerWorkshopMachine({
  key: 'lom', name: 'Mcor LOM printer', short: 'LOM printer', kind: 'printer', floor: 1, at: { x: -1.76, z: 3.95, ry: Math.PI / 2 }, size: { w: 1.51, h: 1.9, d: 1.06 }, color: 0xeef0f2,
  emoji: '📄', skill: 'LOM printing', teaches: ['printbench'], stand: { x: -0.82, z: 3.95 },
  model: () => { const g = new THREE.Group(); mmBox(g, 0.9, 0.6, 0.65, 'dark', 0, 0, 0); const m = lomPrinterModel(); m.position.y = 0.6; g.add(m); g.userData = { ...m.userData, inner: m }; return wsReal(g); },
  wiki: ['Laminated object manufacturing'], learned: 'Laminated object manufacturing glues sheet after sheet of paper (or laminate) and cuts each outline with a knife or laser. The waste around the part is cross-hatched into cubes that are broken away afterwards: decubing.',
  needs: ['lomPaper', 'lomGlue', 'lomBlade'], words: [/\blom\b|laminated object|mcor|paper printer/i],
  products: ['A LOM-built paper architectural model', 'A LOM-built laminated mold pattern'], makes: [/architectural|pattern|paper/],
  plan(job) {
    const key = this.key, name = madeName('LOM-built', 'paper', job.make, wsPick(this.products));
    return {
      title: `Laminating ${wsWhat(name)}`, product: name,
      stops: [
        {
          key, act: async ctx => {
            const u = ctx.model.userData.inner.userData;
            useWorkshopSupply('lomPaper', 1, 'LOM build');
            useWorkshopSupply('lomGlue', 1, 'LOM build');
            useWorkshopSupply('lomBlade', 1, 'LOM build');
            // the lid up, the paper's end laid over the bed with both hands, the lid down, and the green button
            if (u.doorTurn) {
              ctx.say('Lifting the lid');
              await amDoor(ctx, u, true);
              const L = new THREE.Vector3(), R2 = new THREE.Vector3(), z0 = u.sheet.position.x, free = wshHands(() => { u.sheet.updateMatrixWorld(true); return wshPair(u.sheet.localToWorld(L.set(-0.3, 1, 0.42)), u.sheet.localToWorld(R2.set(0.3, 1, 0.42))); });
              try { await machineStep(ctx, 'Laying the paper over the bed', 2200, k => { u.sheet.position.x = z0 - 0.1 * (1 - k); u.roll.rotation.y = k; }); } finally { u.sheet.position.x = z0; free(); }
              ctx.say('Shutting the lid');
              await amDoor(ctx, u, false);
              const on = wshHands(() => ({ l: null, r: wshWorld(ctx.model.userData.inner, 0.13, 0.075, 0.262, L) }));
              try { await ctx.wait(1100); } finally { on(); }
            }
            const block = mmBox(u.stack, 0.3, 1, 0.22, 'paper', 0, 0, 0);
            block.userData.lomBlock = true;
            block.scale.y = 0.001;
            await machineStep(ctx, `Gluing and cutting sheet after sheet`, 8000, (k, t) => {
              const f = k * 20, lk = f - Math.floor(f);
              u.roll.rotation.y = t * 2;   // (round its own axle, laid along z: by x it tumbled end over end)
              u.sheet.visible = lk < 0.3;
              u.gantry.position.x = Math.sin(lk * Math.PI * 2) * 0.12;
              u.knife.position.z = Math.cos(lk * Math.PI * 2) * 0.1;
              block.scale.y = Math.max(0.001, k * 0.14);
              u.sheet.position.y = 0.33 + k * 0.14;
            });
            if (wshLeaving()) return true;   // (it laminates on by itself)
            u.stack.remove(block);
            u.sheet.position.y = 0.33;
            u.sheet.visible = true;
            return true;
          }
        },
        {
          // the block set down on the printer bench, the waste cubes broken away with his hands on it
          key: 'printbench', act: async ctx => {
            const bench = ctx.model;
            let piece = null;
            if (wshHolding() && carriedObject.userData.amName) {
              piece = amMark(amPieceLike(carriedObject, bench), name);
              piece.position.set(...DESK_WORK);
              bench.add(piece);
              placeProduct(piece);
              ctx.say('Setting the block down on the bench');
              await wshPut(piece);
            }
            const cake = piece && piece.getObjectByName('amCake'), C = new THREE.Vector3(), full = cake && cake.scale.clone();   // (its own size: set to 1 it was a metre of paper)
            const free = piece ? wshHands(() => { const c = new THREE.Box3().setFromObject(piece).getCenter(C); return { l: c.clone().add(new THREE.Vector3(-0.08, 0.03, 0)), r: c.clone().add(new THREE.Vector3(0.08, 0.03, 0)) }; }, false) : () => {};
            try {
              await machineStep(ctx, 'Decubing: breaking away the waste cubes', 3000, k => { if (cake) { cake.visible = k < 0.95; cake.scale.copy(full).multiply(C.set(1 - k * 0.4, Math.max(0.01, 1 - k), 1 - k * 0.4)); } }, 'Snap, snap... the part is in here somewhere.');
            } finally { free(); }
            if (cake && cake.parent) cake.parent.remove(cake);
            if (piece) piece.userData.amPart = false;   // (finished: not the next job's print)
            return true;
          }
        }
      ],
      collect: async (ctx, title) => {
        const u = ctx.model && ctx.model.userData.inner && ctx.model.userData.inner.userData;
        if (u && u.stack) { u.stack.children.slice().forEach(c => { if (c.userData.lomBlock) u.stack.remove(c); }); u.sheet.position.y = 0.33; u.sheet.visible = true; }
        await amBigCollect(ctx, title, key, name, 0.16);
      },
      cleanup: wshLetGo,
      finish: printerFinish(key, name, 'LOM printer')
    };
  }
});

// --- His own 3D printer (js/printer.js) lives in the Workshop ----------------------------------------
// Once the Workshop is there, the printer he was given stands on its own bench in the bench bay by the
// desktop printers (not by the outdoor Welding Studio), and he walks in through the door to use it.
const PRINTER_BAY = { x: 2.5, z: 6.6, standZ: 5.3 };
if (typeof PRINTER_SPOT !== 'undefined' && typeof PRINTER_STAND !== 'undefined') {
  const spot = workshopToWorld(PRINTER_BAY.x, PRINTER_BAY.z, 1), stand = workshopToWorld(PRINTER_BAY.x, PRINTER_BAY.standZ, 1);
  PRINTER_SPOT.x = spot.x; PRINTER_SPOT.z = spot.z;
  PRINTER_STAND.x = stand.x; PRINTER_STAND.z = stand.z;
}

if (typeof buildPrinterStation3D === 'function') {
  const basePrinterStation = buildPrinterStation3D;
  buildPrinterStation3D = function (bare) {
    basePrinterStation(bare);
    // Standing on the Workshop floor, facing the aisle he works from
    if (printerGroup && !printerGroup.userData.inWorkshop) {
      printerGroup.userData.inWorkshop = true;
      printerGroup.position.y = WORKSHOP_PAD_Y + WS_F1;
      printerGroup.rotation.y = Math.PI;
    }
  };
}

// (its bench stands there before he comes in with it: put there while nobody is near)
if (typeof perfEvery === 'function') perfEvery(5000, () => {
  if (!printerName() || printerState().setUp || typeof camera === 'undefined' || !camera || typeof keloGroup === 'undefined' || !keloGroup) return;
  // (called away before it was set up, or the page was closed: he goes on with it)
  if (!setUpPrinter.at || Date.now() - setUpPrinter.at > 90000) { doWhenFree(() => setUpPrinter('Setting Up the 3D Printer'), { key: 'printer-setup' }); setUpPrinter.at = Date.now(); }
  if (!printerGroup && [camera, keloGroup].every(o => Math.hypot(o.position.x - PRINTER_SPOT.x, o.position.z - PRINTER_SPOT.z) > 22)) buildPrinterStation3D(true);
});

let printerBenchCtx = null;   // (the stop's, while he is at the bench)
// Run one of printer.js's own errands (setting it up, a print) inside the Workshop
async function printerErrandInWorkshop(base, args, after) {
      if (typeof goIntoWorkshop !== 'function' || workshopTrip.active || typeof wsGroup === 'undefined' || !wsGroup) return base(...args);
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return Promise.resolve(false);
      let result = false, inside = false;
      // (at work from the first step there: something else had taken him on the way, with the printer in his arms)
      state.isPracticing = true;
      return goIntoWorkshop({
        stops: [{
          stand: { x: PRINTER_BAY.x, z: PRINTER_BAY.standZ },
          act: async ctx => {
            ctx.face(PRINTER_BAY.x, PRINTER_BAY.z);
            printerBenchCtx = ctx; inside = true;
            state.isPracticing = false;   // (the errand marks him itself)
            const run = base(...args);
            if (after) after('start');
            try { result = await run; } finally { printerBenchCtx = null; }
            if (after) after('end', result);
            return result !== false;
          }
        }]
      }).finally(() => { if (!inside) state.isPracticing = false; }).then(() => result);
    }

if (typeof setUpPrinter === 'function') {
  const baseSetUpPrinter = setUpPrinter;
  setUpPrinter = async function (originLabel) {
    if (!printerName() || printerState().setUp || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
    // (in his arms already, or from where he laid it down, or off its shelf: never a new one at the bench)
    if (!printerInArms() && typeof holdJobTool === 'function') {
      state.isPracticing = true;
      state.moodTitle = 'Fetching the 3D printer for its bench'; state.moodEmoji = '🖨️';
      if (typeof renderAllUI === 'function') renderAllUI();
      try {
        if (!(await holdJobTool(PRINTER_RE, 'normal')) || !printerInArms()) {
          // (it lies where he cannot get to it: after the third try, and with nobody near it, it is taken for one off its shelf)
          const l = jobLaidFind(printerName());
          if (l && (l.missed = (l.missed || 0) + 1) >= 3 && [camera, keloGroup].every(o => Math.hypot(o.position.x - l.obj.position.x, o.position.z - l.obj.position.z) > 22)) { jobLaid.splice(jobLaid.indexOf(l), 1); keloHandoffDispose(l.obj); delete printerState().laid; invalidateStoreCache(); }
          return false;
        }
      } finally { state.isPracticing = false; }
      printerKeep(printerName());
    }
    // (in his arms only while this runs: given up, it is set down by hand and he comes back for it, BUG-699)
    const his = carriedObject; if (his) his.userData.underWay = true;
    if (typeof interiorVisitNow !== 'undefined' && interiorVisitNow) { state.isPracticing = true; try { await interiorVisitOver(); } finally { state.isPracticing = false; } }
    state.moodTitle = 'Carrying his new 3D printer to the Workshop';
    state.speechBubble = 'A 3D printer! It gets its own bench in my Workshop.';
    if (typeof renderAllUI === 'function') renderAllUI();
    const done = await printerErrandInWorkshop(baseSetUpPrinter, [originLabel], (phase) => {
      if (phase === 'start') {
        state.customPlaceName = 'the printer bench in his Workshop';
        state.speechBubble = 'A 3D printer! It goes on its own bench in my Workshop, right by the other printers.';
      } else {
        const d = state.diaryEntries[0];
        if (d && /Welding Studio/.test(d.text || '')) {
          d.text = d.text.replace('on its own bench beside the Welding Studio', 'on its own bench in my Workshop, next to the other printers');
          d.location = "his Workshop";
        }
      }
    });
    if (his) his.userData.underWay = false;
    if (jobKept()) { await jobKeptDown(); setUpPrinter.at = Date.now(); }
    return done;
  };
}

if (typeof printSomething === 'function') {
  const basePrintSomething = printSomething;
  printSomething = function (idea, originLabel) {
    return printerErrandInWorkshop(basePrintSomething, [idea, originLabel], (phase) => {
      if (phase === 'start') state.customPlaceName = 'his 3D printer in the Workshop';
    });
  };
}

if (typeof collectPrint === 'function') {
  const baseCollectPrint = collectPrint;
  collectPrint = function (originLabel) {
    return printerErrandInWorkshop(baseCollectPrint, [originLabel], (phase) => {
      if (phase === 'start') state.customPlaceName = 'his 3D printer in the Workshop';
    });
  };
}

if (typeof printerSummaryForAI === 'function') {
  const basePrinterSummary = printerSummaryForAI;
  printerSummaryForAI = function () {
    return basePrinterSummary().replace('set up by the Welding Studio', 'set up in your Workshop');
  };
}
