// Kelo-bot-1 — js/weldcrane.js
// Loaded after forklift.js. The Welding Studio's pillar jib crane: a cut part over WELD_HAND_KG (js/workshop.js) is
// never carried by hand. It stands on the studio floor behind the welding table (WELD_STAGE), and the crane, Kelo
// working its radio remote, lifts it onto the build pallet (js/welding.js WELD_PALLET), where he guides it down with
// his hand on it. Model: assets/models/workshop/weld_jib.glb (tools/blender/workshop/weld_jib.py; sizes in metres
// from weld_jib.json: a light pillar jib of the ABUS LSX class, up to 500 kg and 270 degrees; what is estimated is
// marked there). The hoist's chain and the slings are the game's own, so they stretch and fit each part.
const WELD_CRANE = { x: 4.0, z: 0.35, ratedKg: 500, file: 'assets/models/workshop/weld_jib.glb',   // (studio-local)
  m: { pillar: 0.14, plate: 0.6, hookUnder: 0.39, plateT: 0.025, jib: 2.0, armBottom: 2.8, armDepth: 0.16, armFlange: 0.09, trolley: [0.35, 1.87], hoist: [0.42, 0.24, 0.22], remoteY: 1.1, remote: [0.05, 0.2, 0.08] } };
// Its travels: a, the arm's angle about the pillar (0 = east, counterclockwise from above; the lower stop keeps its tip
// 0.1 off the back wall), r, the trolley's radius (metres), d, the hook's drop (metres). Speeds est.: electric slewing
// 0.7 rpm, trolley 14 m/min, hoist 8 m/min (small electric chain hoists: 4 to 20 m/min).
const WELD_CRANE_LIM = { a: [138 * Math.PI / 180, 276 * Math.PI / 180], r: WELD_CRANE.m.trolley, d: [0, 2.3] };
const WELD_CRANE_PARK = { a: Math.PI, r: WELD_CRANE.m.trolley[0], d: 0 };
const WELD_CRANE_SPEED = { a: 0.7 * 2 * Math.PI / 60, r: 14 / 60, d: 8 / 60 };
const WELD_SLING_H = 0.35;   // from the hook down to the part's top, metres (est.)
// Where heavy cut parts stand on the floor: this x, their front edges at z (he slings them from in front)
const WELD_STAGE = { x: 2.35, front: -0.42, cart: 2.03, pillar: 3.5, near: -0.18 };   // (cart, pillar: the welder's cart's east side, the pillar's plate)
// Where a part of that size stands: { x, front }. One that fits between those two is clear of the cart (1.2 wide, it stood 0.33 in it), a
// little nearer to him, if the crane gets its hook over it there (its slewing stop); else at WELD_STAGE, on top of the others
function weldStageAt(sx, sz, top) {
      const S = WELD_STAGE, x = Math.max(S.x, S.cart + sx / 2);
      if (x > S.x && x + sx / 2 <= S.pillar && weldCrane) for (let front = S.front; front <= S.near + 1e-6; front += 0.03) if (weldCranePoseAt(weldLocal(x, top, front - sz / 2), WELD_SLING_H * 1.6)) return { x, front };
      return S;
    }
const weldCraneGlb = { scene: null, failed: false, promise: null };
let weldCrane = null;

// The room the pallet and the truck need is there once the Haas VS-1 has left this hall (it stands on that floor)
function weldPalletRoom() {
      if (typeof WORKSHOP_MACHINES === 'undefined' || typeof workshopMachinesOn !== 'function' || !WORKSHOP_MACHINES.haasvs1) return true;
      return !workshopMachinesOn(1).includes(WORKSHOP_MACHINES.haasvs1);
    }

function buildWeldCrane(parent) {
      const M = WELD_CRANE.m;
      const root = new THREE.Group();
      root.name = 'weldCrane';
      weldLocal(WELD_CRANE.x, 0, WELD_CRANE.z, root.position);
      root.scale.setScalar(1.6);
      parent.add(root);
      // (drawn stand-in at the model's sizes until it is in, and kept if it fails to load)
      const yellow = weldMat(0xf2bf26, 0.45, 0.3), dark = weldMat(0x2b2f33, 0.5, 0.6), grey = weldMat(0x4b5563, 0.5, 0.4), steel = weldMat(0x9aa3a8, 0.35, 0.7);
      const bx = (p, w, h, d, mat, x, y, z) => { const m = weldMesh(new THREE.BoxGeometry(w, h, d), mat, p, x, y, z); m.castShadow = true; return m; };
      const g = (p, name, x = 0, y = 0) => { const o = new THREE.Group(); o.name = name; o.position.set(x, y, 0); p.add(o); return o; };
      const base = g(root, 'base__pillar_solid');
      bx(base, M.plate, M.plateT, M.plate, dark, 0, M.plateT / 2, 0);
      bx(base, M.pillar, M.armBottom - 0.1 - M.plateT, M.pillar, yellow, 0, M.plateT + (M.armBottom - 0.1 - M.plateT) / 2, 0);
      const arm = g(root, 'jib_arm');
      bx(arm, M.jib, M.armDepth, M.armFlange, yellow, M.jib / 2, M.armBottom + M.armDepth / 2, 0);
      const trolley = g(arm, 'jib_trolley', M.trolley[0]);
      bx(trolley, M.hoist[0], M.hoist[1] * 0.72, M.hoist[2] * 0.8, grey, 0, M.armBottom - 0.07 - M.hoist[1] * 0.36, 0);
      const hook = g(trolley, 'jib_hook');
      bx(hook, 0.05, 0.14, 0.05, steel, 0, M.armBottom - M.hookUnder + 0.07, 0);
      const remote = g(root, 'jib_remote', -M.pillar / 2 - 0.045, M.remoteY);
      bx(remote, ...M.remote, yellow, 0, 0, 0);
      const chain = bx(trolley, 0.012, 1, 0.012, steel, 0, 0, 0);
      chain.name = 'jib_chain';
      const rig = weldCrane = { root, base, arm, trolley, hook, chain, remote, pose: { ...WELD_CRANE_PARK }, load: null, slings: null, glb: false, collider: { hw: M.plate / 2 * 1.6 } };
      // (its hook swings on the chain as the arm and the trolley start and stop: js/matterstate.js)
      if (typeof craneSwayAdd === 'function') craneSwayAdd(rig, { u: 1.6, yaw: p => p.a, hookY: M.armBottom - M.hookUnder, drop: p => p.d + M.hookUnder - 0.07 - M.hoist[1] * 0.72, hook: () => rig.hook, line: () => rig.chain,
        at: (p, out) => { out[0] = Math.cos(p.a) * p.r * 1.6; out[1] = -Math.sin(p.a) * p.r * 1.6; } });
      weldCraneApply(rig);
      const sc = weldCraneGlbLoad(s => weldCraneApplyGlb(rig, s));
      if (sc) weldCraneApplyGlb(rig, sc);
      return rig;
    }
function weldCraneGlbLoad(onReady) {
      const rec = weldCraneGlb;
      if (!rec.promise) {
        if (typeof THREE.GLTFLoader !== 'function') { rec.failed = true; rec.promise = Promise.resolve(null); }
        else {
          const shared = typeof realModelQueue !== 'undefined' && typeof startRealModelLoads === 'function' && typeof realModelLoadDone === 'function';
          rec.promise = new Promise(resolve => {
            const done = sc => { if (shared) realModelLoadDone(); resolve(sc); };
            const job = () => new THREE.GLTFLoader().load(WELD_CRANE.file, gltf => { rec.scene = keloModelColors(gltf.scene); done(rec.scene); }, undefined, () => { rec.failed = true; done(null); });
            if (shared) { realModelQueue.push(job); startRealModelLoads(); } else job();
          });
        }
      }
      if (onReady && !rec.scene && !rec.failed) rec.promise.then(sc => { if (sc) onReady(sc); });
      return rec.scene;
    }
// The model's named parts become the crane's (only while nothing hangs on it and he does not hold the remote); its
// pillar's footprint comes from its real bounds
function weldCraneApplyGlb(rig, sc) {
      if (!rig || rig.glb) return;
      if (rig.load || weldRig.held.some(h => h.obj === rig.remote)) { setTimeout(() => weldCraneApplyGlb(rig, sc), 1000); return; }
      const get = n => sc.getObjectByName(n), base = get('base__pillar_solid'), arm = get('jib_arm'), trolley = get('jib_trolley'), hook = get('jib_hook'), remote = get('jib_remote');
      if (!base || !arm || !trolley || !hook || !remote) return;
      [rig.base, rig.arm, rig.remote].forEach(o => { rig.root.remove(o); o.traverse(m => { if (m.geometry && m !== rig.chain) m.geometry.dispose(); }); });
      [base, arm, remote].forEach(o => { rig.root.add(o); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); });
      trolley.add(rig.chain);
      Object.assign(rig, { base, arm, trolley, hook, remote, glb: true });
      weldCraneApply(rig);
      rig.root.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(base);
      rig.collider = { hw: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 };
    }

function weldCraneClamp(p) {
      const c = (v, r) => Math.min(r[1], Math.max(r[0], v)), L = WELD_CRANE_LIM;
      return { a: c(p.a, L.a), r: c(p.r, L.r), d: c(p.d, L.d) };
    }
function weldCraneApply(rig) {
      const p = rig.pose = weldCraneClamp(rig.pose), M = WELD_CRANE.m;
      rig.arm.rotation.y = p.a;
      rig.trolley.position.x = p.r;
      rig.hook.position.y = -p.d;
      // (the chain from under the hoist to the hook block)
      const top = M.armBottom - 0.07 - M.hoist[1] * 0.72, bottom = M.armBottom - M.hookUnder + 0.14 - p.d, len = Math.max(0.01, top - bottom);
      rig.chain.scale.y = len;
      rig.chain.position.y = bottom + len / 2;   // (x and z: its swing, js/matterstate.js craneSwayFrame)
      // (what hangs on it keeps its turn in the world as the arm slews: he holds it square with the tag line)
      if (rig.load) rig.load.holder.rotation.y = -p.a;
    }
// The pose that puts the hook's bowl over a world point, `up` units above it (null: out of its reach)
function weldCranePoseAt(world, up = 0) {
      const o = weldLocal(WELD_CRANE.x, 0, WELD_CRANE.z), M = WELD_CRANE.m;
      let a = Math.atan2(-(world.z - o.z), world.x - o.x);
      if (a < 0) a += 2 * Math.PI;
      const p = { a, r: Math.hypot(world.x - o.x, world.z - o.z) / 1.6, d: M.armBottom - M.hookUnder - (world.y + up - o.y) / 1.6 };
      const q = weldCraneClamp(p);
      return Math.abs(p.a - q.a) < 1e-3 && Math.abs(p.r - q.r) < 0.01 && Math.abs(p.d - q.d) < 0.01 ? q : null;
    }
// Travel to `to` (any of a, r, d), each motion at its own speed. Nothing moves unless he has the remote in his hand.
async function weldCraneMove(to) {
      const rig = weldCrane;
      if (!rig || !weldRig.held.some(h => h.obj === rig.remote)) return false;
      const end = weldCraneClamp({ ...rig.pose, ...to });
      let t = performance.now();
      const G = typeof lsArmGate === 'function' && typeof weldStudio !== 'undefined' && weldStudio ? lsArmGate(rig, weldStudio.gy) : null;
      for (;;) {
        const now = performance.now(), dt = Math.min(0.1, (now - t) / 1000), was = { ...rig.pose };
        t = now;
        let left = false;
        if (G) G.before();
        for (const k of ['a', 'r', 'd']) {
          const gap = end[k] - rig.pose[k], step = WELD_CRANE_SPEED[k] * dt;
          if (Math.abs(gap) > step) { rig.pose[k] += Math.sign(gap) * step; left = true; } else rig.pose[k] = end[k];
        }
        weldCraneApply(rig);
        if (G && G.blocked()) { rig.pose = was; weldCraneApply(rig); left = true; }   // (something in its way: it stands, js/liftsolid.js)
        if (!left) return true;
        if (!weldRig.active) return false;
        await keloNextFrame();
      }
    }

// The part's four sling points (world): its outermost corners toward each side, on its own surface, high on it
function weldSlingPoints(part) {
      part.updateWorldMatrix(true, true);
      const dirs = [[-1, -1], [1, -1], [1, 1], [-1, 1]], best = dirs.map(() => ({ s: -Infinity, p: new THREE.Vector3() })), v = new THREE.Vector3();
      part.traverse(o => {
        const P = o.isMesh && o.geometry && o.geometry.attributes.position;
        if (!P) return;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
          dirs.forEach(([x, z], k) => { const s = v.x * x + v.z * z + v.y * 1.5; if (s > best[k].s) { best[k].s = s; best[k].p.copy(v); } });
        }
      });
      return best.map(b => b.p);
    }
// The part on the hook: it hangs from a holder at the hook, where it stood, with a chain sling leg to each point
function weldCraneHang(part) {
      const rig = weldCrane, M = WELD_CRANE.m, holder = new THREE.Group();
      holder.position.y = M.armBottom - M.hookUnder;
      rig.hook.add(holder);
      const rec = rig.load = { part, holder, home: part.parent };
      weldCraneApply(rig);
      holder.updateWorldMatrix(true, false);
      const steel = weldMat(0x6b7280, 0.4, 0.8), up = new THREE.Vector3(0, 1, 0);
      weldSlingPoints(part).forEach(w => {
        const p = holder.worldToLocal(w.clone()), len = p.length();
        const leg = weldMesh(new THREE.CylinderGeometry(0.006, 0.006, len, 6), steel, holder, p.x / 2, p.y / 2, p.z / 2);
        leg.quaternion.setFromUnitVectors(up, p.clone().normalize());
        weldMesh(new THREE.BoxGeometry(0.03, 0.045, 0.03), steel, holder, p.x, p.y, p.z);   // (its shackle on the part)
        leg.name = 'sling';
      });
      holder.attach(part);
      return rec;
    }
// Down on what it stands on: the part is back where it belongs, the slings come off with the hook
function weldCraneUnhook() {
      const rig = weldCrane, L = rig && rig.load;
      if (!L) return;
      L.home.attach(L.part);
      rig.load = null;
      rig.hook.remove(L.holder);
      L.holder.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }

const WELD_CRANE_SPOTS = {
  remote: { x: 3.24, z: -0.05, face: Math.PI / 2, key: 'crane' },   // (facing the pillar, the holder before his left hand)
  stage: { x: 2.52, z: 0.14, face: Math.PI, key: 'stage' },      // (in front of the heavy parts on the floor)
  clear: { x: 1.75, z: 2.05, face: Math.PI, key: 'clear' }       // (between welder and pallet, clear of the load on the hook)
};
function weldCraneRemoteAt(out = new THREE.Vector3()) {
      const M = WELD_CRANE.m;
      return weldLocal(WELD_CRANE.x - (M.pillar / 2 + 0.045) * 1.6, M.remoteY * 1.6, WELD_CRANE.z, out);
    }
// His hand on the front of a part, at a height he can reach
function weldPartFront(part, out = new THREE.Vector3()) {
      const b = new THREE.Box3().setFromObject(part), x = Math.max(b.min.x, Math.min(b.max.x, (b.min.x + b.max.x) / 2 - 0.12));
      const y = Math.max(b.min.y + 0.02, Math.min(b.max.y - 0.03, weldLocal(0, 1.15, 0).y));
      return out.set(x, y, b.max.z + 0.03);
    }

// A heavy part from its stand on the floor to its place in the piece on the pallet, by the crane. home: where its
// origin goes (world). True when it stands there; false when the crane is not there or cannot take it.
async function weldCraneBringPart(part, home, what, kg, spot = { ...WELD_SPOTS.pallet, key: 'pallet' }) {
      const rig = weldCrane;
      if (!rig || !(kg <= WELD_CRANE.ratedKg)) return false;
      const box = new THREE.Box3().setFromObject(part), at = part.getWorldPosition(new THREE.Vector3());
      const top = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2), off = top.clone().sub(at);
      const H = WELD_SLING_H * 1.6, over = weldCranePoseAt(top, H), down = weldCranePoseAt(home.clone().add(off), H);
      if (!over || !down) { console.warn('weld crane: out of reach', what, top.toArray().map(q => q.toFixed(2)).join(' '), 'to', home.toArray().map(q => q.toFixed(2)).join(' ')); return false; }
      const P = WELD_CRANE_SPOTS, look = { kind: 'crane' };
      let hung = false;
      // The remote out of its holder, in his left hand
      await weldWalkTo(P.remote);
      weldSay('Taking the crane remote', `${what} is about ${Math.round(kg)} kg. That one goes on the crane.`);
      await weldReach(v => weldCraneRemoteAt(v), 600, { side: 'left' });
      const hr = weldGrab(rig.remote, 'left');
      try {
        await weldWalkTo(P.stage);
        weldRig.pose = look;
        weldSay('Crane: hook over the part', 'Hook over the middle of it, then down.');
        if (!(await weldCraneMove({ a: over.a, r: over.r })) || !(await weldCraneMove({ d: over.d }))) return false;
        weldSay('Slinging the part', 'Four sling legs, a shackle on each corner, latch shut.');
        await weldReach(v => weldPartFront(part, v), 1800);
        weldCraneHang(part);
        hung = true;
        weldRig.pose = look;
        weldSay('Crane: lifting it clear', 'Taking the weight. Up, nice and slow.');
        // (clear of the welder's cart, and of what is on the pallet already: its bottom 1.15 units up)
        const clear = Math.max(0, over.d - Math.max(0, weldLocal(0, 1.15, 0).y - box.min.y) / 1.6);
        if (!(await weldCraneMove({ d: clear }))) return false;
        // Round to the pallet's front first: nothing swings over him. By the welder's side, away from what hangs there (left to itself the way finder
        // took him round behind the pillar, under the load: it brushed his head, BUG-319)
        await weldWalkTo(P.clear); await weldWalkTo(spot);
        weldRig.pose = look;
        weldSay('Crane: over to the pallet', 'Trolley in, round, and out over the pallet.');
        const inner = Math.min(Math.max(1.2, Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 0.3) / 1.6, over.r, down.r);
        if (!(await weldCraneMove({ r: inner })) || !(await weldCraneMove({ a: down.a })) || !(await weldCraneMove({ r: down.r }))) return false;
        // Down into its place, his hand on it all the way
        weldSay('Crane: down into its place', 'Down... easy... a hand on it to keep it square.');
        const guide = weldReach(v => weldPartFront(part, v), 1e6, { keep: true });
        await weldWait(700);
        const landed = await weldCraneMove({ d: down.d });
        if (weldRig.pose && weldRig.pose.kind === 'reach') weldRig.pose = null;
        guide.catch(() => {});
        if (!landed) return false;
        weldSay('Slings off', 'Down and square. Slings off.');
        await weldReach(v => weldPartFront(part, v), 1200);
        weldCraneUnhook();
        hung = false;
        part.position.copy(part.parent.worldToLocal(home.clone()));   // (its own place to the last hair: under 1 cm)
        weldRig.pose = look;
        weldRig.staged = (weldRig.staged || []).filter(o => o !== part);
        await weldCraneMove({ d: 0 });
        return true;
      } finally {
        // (cut short, the visit over, with it on the hook: it is the piece's again, and the caller clears the bench)
        if (hung) weldCraneUnhook();
        await weldCraneRemoteBack(hr);
      }
    }
async function weldCraneRemoteBack(hr) {
      const rig = weldCrane;
      if (weldRig.active) {
        await weldWalkTo(WELD_CRANE_SPOTS.remote);
        weldSay('Parking the crane', 'Hook up, arm home, remote back in its holder.');
        weldRig.pose = { kind: 'crane' };
        await weldCraneMove({ d: 0, r: WELD_CRANE_PARK.r });
        await weldCraneMove(WELD_CRANE_PARK);
        await weldSetDown(hr, weldCraneRemoteAt(), 600);
      }
      weldLetGo(rig.remote);
      rig.remote.position.copy(rig.remote.parent.worldToLocal(weldCraneRemoteAt()));
    }

// The pallet and heavy parts standing on the studio floor, and the build pallet, for Kelo's own walk inside the
// Workshop (boxes covered with circles, as the stations'; the forklift's planner knows the pallet it goes for)
function weldFloorCircles() {
      const out = [], S = typeof WORKSHOP_SITE !== 'undefined' ? WORKSHOP_SITE : null;
      if (!S || typeof weldRig === 'undefined' || !weldRig.built) return out;
      const things = [];
      if (weldRig.pallet && weldRig.pallet.parent === weldRig.group) things.push(weldRig.pallet);
      (weldRig.staged || []).forEach(o => { if (o.parent && !(weldCrane && weldCrane.load && weldCrane.load.part === o)) things.push(o); });
      things.forEach(o => {
        const b = new THREE.Box3().setFromObject(o);
        if (b.isEmpty()) return;
        const w = b.max.x - b.min.x, d = b.max.z - b.min.z, nx = Math.max(1, Math.ceil(w / 0.45)), nz = Math.max(1, Math.ceil(d / 0.45)), cw = w / nx, cd = d / nz, r = Math.hypot(cw, cd) / 2;
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) out.push({ x: b.min.x + cw * (i + 0.5) - S.x, z: b.min.z + cd * (j + 0.5) - S.z, r, station: 'weld' });
      });
      return out;
    }
if (typeof workshopSite === 'function') {
  const weldBaseSite = workshopSite;
  workshopSite = function () {
    const s = weldBaseSite();
    if (s) { const o = s.obstacles; s.obstacles = () => (workshopTrip.floor === 1 ? [...o(), ...weldFloorCircles()] : o()); }
    return s;
  };
}

// --- The next build pallet: a heavy piece leaves on the one it was built on ------------------------------------------
// Spare empty pallets stand stacked on the floor under the pallet racking's beams (WELD_SPARES, from the bottom up, state.weldSetup.pallets of them), and the forklift, Kelo
// driving, brings one to the build spot. When the last is used he asks Jeremiah for more (WELD_PALLET_ITEM): those are
// there the next time he comes to the studio, as his other welding gear is.
// (the plasma table took their old spots. Studio-local: in under WS_WING.spots.rack; h: a pallet's height, 0.1525 x 1.5)
// One stack for the whole Workshop: the forklift's parts runs take the top one too and bring it back (js/forklift.js
// forkliftEmptyReady), leaving one for the welding. A new game has five there, an old save the ones it counted
const WELD_SPARES = Array.from({ length: 8 }, (_, i) => ({ x: -2.5, z: 2.9, h: i * 0.22875 }));
const WELD_SPARES_FIRST = 5;
// What is in the truck's way on this run: the racking's walk circles fill the bay the forks go into, so its two uprights
// stand in for them
function weldForkObstacles() {
      const R = WS_WING.spots.rack;
      return [...wsObstacles(1).filter(c => !(Math.abs(c.z - R.z) < 1e-6 && Math.abs(c.x - R.x) < R.w / 2)),
        ...[-1, 1].flatMap(s => [-0.45, 0, 0.45].map(dz => ({ x: R.x + s * R.w / 2, z: R.z + dz, r: 0.12, what: 'the pallet racking' })))];
    }
// Beside the build pallet the plasma table's compressor stands 1 cm nearer than the 31 cm he plans with: that much less there
function weldForkTight(list) {
      const S = WORKSHOP_SITE, x = WELD_STUDIO.x - S.x + WELD_PALLET.x, z = WELD_STUDIO.z - S.z + WELD_PALLET.z;
      return list.map(c => (Math.hypot(c.x - x, c.z - z) < 2.4 && c.x > x ? { ...c, r: c.r - 0.03 } : c));
    }
// The run (legs as js/forklift.js forkliftPartsPlan's, for forkliftRunPlan): from the charger to the spare, off with it,
// to the build spot, down, back out, home
async function weldPalletBringPlan(site, v, pallet) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      const loc = p => ({ x: WELD_STUDIO.x - S.x + p.x, z: WELD_STUDIO.z - S.z + p.z });
      const src = { x: pallet.position.x - S.x, z: pallet.position.z - S.z }, ry = Math.PI / 2;
      wsContentsCache.t = -1e9;
      const base = weldForkTight(weldForkObstacles());
      // (one higher up the stack stands on another: the run raises the forks to it 2 units short, js/forklift.js flEntryH)
      const pick = flPoseForLoad(src, ry), drop = flPoseForLoad(loc(WELD_PALLET), ry), at = flLoadAt(drop);
      const toPick = await forkliftLeg(site, start, pick, base, false);
      if (toPick.fail) return { fail: `to the spare pallet: ${toPick.fail}` };
      const out1 = forkliftBackOut(pick, 2.0, base, true);
      if (out1.fail) return { fail: `backing out with the pallet: ${out1.fail}` };
      const toDrop = await forkliftLeg(site, out1.poses[out1.poses.length - 1], drop, base, true);
      if (toDrop.fail) return { fail: `to the welding studio: ${toDrop.fail}` };
      const out2 = forkliftBackOut(drop, 2.25, base, false);   // (the fork tips 0.6 clear of the set-down pallet, room to turn; the wing's front wall is behind)
      if (out2.fail) return { fail: `backing off the pallet: ${out2.fail}` };
      const home = await forkliftLeg(site, out2.poses[out2.poses.length - 1], start, [...base, ...[-0.38, 0, 0.38].map(dz => ({ x: at.x, z: at.z + dz, r: 0.58, contents: true }))], false);
      if (home.fail) return { fail: `back to the charger: ${home.fail}` };
      return { start, here, stage: flLoadAt(pick), from: 'the wing\'s pallet racking', drop: at, place: 'his Workshop', pallet, legs: [
        { kind: 'drive', poses: [here, ...flEaseTo(toPick.poses, { x: src.x - flLoadAt(pick).x, z: 0 })], loaded: false, say: 'To the spare pallets' },
        { kind: 'lift' },
        { kind: 'back', poses: out1.poses, loaded: true, say: 'Backing out with the empty pallet' },
        { kind: 'drive', poses: toDrop.poses, loaded: true, say: 'To the Welding Studio with the empty pallet' },
        { kind: 'lower', what: 'an empty pallet', say: 'Setting the empty pallet down in the Welding Studio' },
        { kind: 'back', poses: out2.poses, loaded: false, say: 'Backing away from the pallet' },
        { kind: 'drive', poses: home.poses, loaded: false, say: 'Back to the charger' }
      ],
      diaryText: () => 'Dear Diary, the last heavy piece left the Welding Studio on its pallet, so I fetched an empty one with the forklift and set it down in front of the crane for the next.',
      doneSay: (pl, tv) => ['Forklift: an empty pallet at the Welding Studio', `An empty pallet stands ready under the crane. Forklift back on charge at ${Math.round(tv.charge)}%.`] };
    }
function weldSparesNow() { return (weldRig.spares || []).filter(o => o.parent && o.parent === weldRig.group); }

// The pallets standing in the studio as his saved setup has them: the build pallet (unless the last heavy piece left
// on it: palletGone) and the spare ones. Drawn with the studio, before he is there.
const WELD_PALLET_ITEM = { re: /wooden (freight |shipping )?pallets?\b/i, ask: 'Two wooden pallets (1.2 x 1.0 m)', why: 'to build heavy welded pieces on, so the forklift can take them out' };
function weldPalletsDraw() {
      const s = weldSetupState(), g = weldRig.group;
      if (!Number.isFinite(s.pallets)) s.pallets = WELD_SPARES_FIRST;
      if (!weldPalletRoom()) return;
      if (!s.palletGone && !weldRig.pallet) { weldRig.pallet = weldPalletModel(); if (weldRig.pallet) g.add(weldRig.pallet); }
      weldRig.spares = weldSparesNow();
      if (!weldSpareRoom()) return;
      for (const at of WELD_SPARES) {
        if (weldRig.spares.length >= s.pallets) break;
        const w = weldLocal(at.x, at.h, at.z);
        if (weldRig.spares.some(o => Math.hypot(o.position.x - w.x, o.position.z - w.z) < 0.5 && Math.abs(o.position.y - w.y) < 0.1)) continue;
        const p = weldPalletModel(at);
        if (p) { p.position.y = w.y; g.add(p); weldRig.spares.push(p); }
      }
    }
// (the spare pallets' floor is where the Haas VS-3 stood)
function weldSpareRoom() {
      return typeof WORKSHOP_MACHINES === 'undefined' || typeof workshopMachinesOn !== 'function' || !WORKSHOP_MACHINES.haasvs3 || !workshopMachinesOn(1).includes(WORKSHOP_MACHINES.haasvs3);
    }
// Why a heavy piece cannot be started now (said in a sentence that ends "..., and <this>"), or null when an empty
// pallet stands at the build spot or he can have one brought. Asked before anything is begun, so what waits holds
// nothing else up.
function weldPalletBlocked() {
      if (weldPalletFree()) return null;
      if (!weldRig.built || !weldRig.group) return 'the Welding Studio is not set up yet';
      if (!weldPalletRoom()) return 'the Haas still stands where the pallet goes';
      if (weldRig.pallet) return 'the last heavy piece still stands on it';
      if (typeof theForklift !== 'function' || !theForklift()) return 'I have no forklift to bring an empty one';
      if (weldSparesNow().length || (typeof hasItem === 'function' && hasItem(WELD_PALLET_ITEM.re) && weldSpareRoom())) return null;
      return weldSpareRoom() ? 'I have no empty pallet left' : 'there is no room for the spare pallets yet';
    }
// A product's real model in before its parts are cut and laid out (up to 20 s; then the drawn one is used): one loading
// later took the place of the parts he was working on, and the crane reached for a part that was gone, live
async function weldModelReady(name) {
      if (typeof realModelsPending !== 'function') return;
      const wait = realModelsPending(buildItemModel3D(name, { label: false }));
      if (wait) await Promise.race([wait, weldWait(20000)]);
    }
// How heavy a shop job's product comes out (kg, the weight rule of js/workshop.js), and why it has to wait, or null
const weldProductKgs = new Map();
function weldProductKg(name) {
      const had = weldProductKgs.get(name);
      if (had && Date.now() - had.t < 10 * 60 * 1000) return had.kg;
      let kg = 0, loading = false;
      try {
        const m = lifeSize(buildItemModel3D(name, { label: false }), 1.4), parts = m.children.filter(o => !(o.userData && o.userData.isLabel));
        loading = Boolean(typeof realModelsPending === 'function' && realModelsPending(m));
        kg = weldKitKg(m, parts).reduce((a, k) => a + (Number(k) || 0), 0);
      } catch (e) { console.warn('weld product weight', e); }
      if (!loading) weldProductKgs.set(name, { kg, t: Date.now() });   // (the drawn stand-in's weight is not kept)
      return kg;
    }
function weldProductHeld(name) { return name && weldProductKg(name) > WELD_HAND_KG ? weldPalletBlocked() : null; }

// An empty pallet at the build spot: true, or why not (as weldPalletBlocked). None there: the forklift brings a spare
// one; no spare left: he asks Jeremiah for more.
async function weldPalletReady() {
      if (weldPalletFree()) return true;
      const why = weldPalletBlocked(), s = weldSetupState();
      if (why && why !== 'I have no empty pallet left') return why;
      if (!weldSparesNow().length) {
        if (why) {
          if (typeof addItemRequest === 'function' && !(state.unstoredItems || []).some(n => WELD_PALLET_ITEM.re.test(String(n))) && !(state.requestsToUser || []).some(r => !r.fulfilled && !r.declined && WELD_PALLET_ITEM.re.test(r.requestedGear || '')) && !(state.mailbox || []).some(p => WELD_PALLET_ITEM.re.test(p.name || '')))
            addItemRequest(WELD_PALLET_ITEM.ask, 'material', `For a heavy welded piece I need ${WELD_PALLET_ITEM.ask.replace(/^T/, 't')} ${WELD_PALLET_ITEM.why}.`, 'Welding');
          return why;
        }
        // (his now: they stand at their spots in the hall, put there while he is away from it, as his welding gear is)
        ['toolInventory', 'unstoredItems'].forEach(k => { const i = (state[k] || []).findIndex(n => WELD_PALLET_ITEM.re.test(String(n))); if (i >= 0) state[k].splice(i, 1); });
        // (sent as material they are among his belongings: left there, he had pallets for ever)
        { const i = (state.belongings || []).findIndex(b => b && WELD_PALLET_ITEM.re.test(String(b.name))); if (i >= 0) state.belongings.splice(i, 1); }
        s.pallets = Math.min(WELD_SPARES.length, (Number(s.pallets) || 0) + 2);
        weldPalletsDraw();
      }
      const p = weldSparesNow().sort((a, b) => b.position.y - a.position.y)[0];   // (the top one)
      if (!p || typeof forkliftCarryBuildParts !== 'function') return 'there is no empty pallet';
      const ok = await forkliftCarryBuildParts(null, { name: 'empty pallet' }, (site, v) => weldPalletBringPlan(site, v, p),
        { what: 'empty pallet', title: 'Fetching an empty pallet for the welding', failSay: 'It has to wait.' });
      p.updateWorldMatrix(true, false);
      const at = p.getWorldPosition(new THREE.Vector3()), want = weldLocal(WELD_PALLET.x, 0, WELD_PALLET.z);
      if (!ok || Math.hypot(at.x - want.x, at.z - want.z) > 0.3) return 'the forklift could not bring an empty one';
      // (it is the studio's build pallet now; the run's own note of a pallet left standing goes: this one is known here)
      weldRig.group.attach(p);
      weldRig.pallet = p;
      weldRig.spares = weldSparesNow().filter(o => o !== p);
      s.pallets = Math.max(0, s.pallets - 1);
      s.palletGone = false;
      const list = state.workshop && state.workshop.pallets, i = Array.isArray(list) ? list.findIndex(r => r && r.what === 'an empty pallet' && Math.hypot(r.x - at.x, r.z - at.z) < 0.3) : -1;
      if (i >= 0) list.splice(i, 1);
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
