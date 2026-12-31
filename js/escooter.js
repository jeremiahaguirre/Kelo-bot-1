// Kelo-bot-1 — js/escooter.js
// Loaded after forklift.js. Gives Kelo-1 a rechargeable stand-up electric scooter
// parked at an outdoor weatherproof charging dock at the vehicle yard.

// (out of town, just north of the vehicle yard: SITE.scooterDock, js/sitedata.js)
const SCOOTER_DOCK = SITE.scooterDock;
const SCOOTER_PLUG_UNDER = 50;   // (% of its battery: under that it goes on the cable when he brings it home)
const SCOOTER_NAME = 'Stand-up electric scooter';

function scooterDockSlots() {
      return [[SCOOTER_DOCK.x, SCOOTER_DOCK.z, SCOOTER_DOCK.rotY]];
    }

function findScooter() {
      return (state.vehicles || []).find(v => v.kind === 'scooter' || /\b(e-?scooter|electric scooter|scooter)\b/i.test(v.name || '')) || null;
    }

function scooterCharge(v) {
      if (!v) return 0;
      if (typeof v.charge !== 'number' || !isFinite(v.charge)) v.charge = 100;
      return Math.max(0, Math.min(100, v.charge));
    }

let scooterDockGroup = null;
function buildScooterDock3D() {
      if (scooterDockGroup || typeof scene === 'undefined' || !scene) return scooterDockGroup;
      const g = new THREE.Group();
      const y0 = typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(SCOOTER_DOCK.x, SCOOTER_DOCK.z) : 0;
      g.position.set(SCOOTER_DOCK.x, y0, SCOOTER_DOCK.z);

      const conc = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9, metalness: 0.05 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 });
      const alu = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.82 });
      const rubber = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.94, metalness: 0.04 });
      const stripe = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45, metalness: 0.15 });
      const barMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.0, roughness: 0.25 });
      const ledMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2, roughness: 0.2 });

      // Concrete charging pad & perimeter safety stripe
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.045, 1.95), conc);
      pad.position.set(0, 0.022, -0.2);   // (from its back wheel to behind the post; the scooter is 1.55 long, js/vehicles.js, and its front wheel stood in the post)
      pad.receiveShadow = true;
      g.add(pad);

      const border = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.048, 1.86), stripe);
      border.position.set(0, 0.024, -0.2);
      g.add(border);
      const innerPad = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.05, 1.78), conc);
      innerPad.position.set(0, 0.025, -0.2);
      innerPad.receiveShadow = true;
      g.add(innerPad);

      // Front wheel chock cradle
      const chockL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.26), dark);
      chockL.position.set(-0.08, 0.14, -0.6);
      const chockR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.26), dark);
      chockR.position.set(0.08, 0.14, -0.6);
      g.add(chockL, chockR);

      // Pedestal post behind chock (at world SCOOTER_DOCK.postX, postZ)
      const postZ = SCOOTER_DOCK.postZ - SCOOTER_DOCK.z;
      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.3), dark);
      basePlate.position.set(0, 0.06, postZ);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.12, 0.18), alu);
      post.position.set(0, 0.62, postZ);
      post.castShadow = true;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.26), dark);
      hood.position.set(0, 1.18, postZ + 0.02);
      hood.castShadow = true;
      g.add(basePlate, post, hood);

      // Mains conduit into the ground toward the house
      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.55, 8), dark);
      conduit.position.set(-0.14, 0.28, postZ - 0.04);
      g.add(conduit);

      // Vertical LED charge level bar & status beacon on front of pedestal
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.025), barMat);
      bar.position.set(0, 0.72, postZ + 0.095);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), ledMat);
      beacon.position.set(0, 1.05, postZ + 0.1);
      g.add(bar, beacon);

      // One charging cable from the post, its plug in the holder on the post or in the port at the foot of the stem, on the side he comes from (BUG-246:
      // it is his hand that takes it from the one to the other, scooterCableTo)
      const holder = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.08), dark);
      holder.position.set(-0.125, 0.62, postZ + 0.03);
      const cable = new THREE.Mesh(new THREE.BufferGeometry(), rubber);
      const plug = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.05), stripe);
      g.add(holder, cable, plug);
      g.userData = { bar, beacon, cable, plug, postZ, k: null, moving: false };
      scene.add(g);
      scooterDockGroup = g;

      if (typeof worldObstacles !== 'undefined') {
        worldObstacles.push({ x: SCOOTER_DOCK.postX, z: SCOOTER_DOCK.postZ, r: 0.35, building: true });
      }
      scooterDockShow(findScooter());
      return g;
    }

function scooterDockShow(v) {
      if (!scooterDockGroup || !scooterDockGroup.userData) return;
      const u = scooterDockGroup.userData;
      const sc = v || findScooter();
      const ch = sc ? scooterCharge(sc) : 100;
      const c = Math.max(0.04, ch / 100);
      const plugged = Boolean(sc && sc.plugged && (!state.riding || state.riding !== sc.id));
      if (u.bar) {
        u.bar.scale.y = c;
        u.bar.material.emissive.setHSL(0.33 * (ch / 100), 0.9, 0.45);
        u.bar.material.emissiveIntensity = plugged ? (ch < 100 ? 1.25 : 0.85) : 0.35;
      }
      if (u.beacon) {
        u.beacon.material.emissive.setHex(ch < 25 ? 0xf59e0b : 0x22c55e);
        u.beacon.material.emissiveIntensity = plugged ? 1.3 : 0.3;
      }
      if (u.plug && !u.moving && u.k !== (plugged ? 1 : 0)) scooterCableAt(plugged ? 1 : 0);
    }
// The plug on its way from the holder on the post (0) to the scooter's port (1), the cable hanging from the post to it
function scooterPlugAt(k) {
      const z = scooterDockGroup.userData.postZ, a = [-0.185, 0.62, z + 0.03], b = [-0.08, 0.41, -0.48], out = Math.sin(Math.PI * k);
      return new THREE.Vector3(a[0] + (b[0] - a[0]) * k - 0.16 * out, a[1] + (b[1] - a[1]) * k + 0.05 * out, a[2] + (b[2] - a[2]) * k);
    }
function scooterCableAt(k) {
      const u = scooterDockGroup.userData, P = scooterPlugAt(k), A = new THREE.Vector3(-0.1, 0.9, u.postZ + 0.06), T = P.clone().add(new THREE.Vector3(-0.05, -0.01, 0)), d = A.distanceTo(T), sag = Math.max(0, 1.25 - d) * 0.45;
      const at = (t, down) => { const q = A.clone().lerp(T, t); q.x -= 0.05 * Math.sin(Math.PI * t); q.y = Math.max(0.075, q.y - down); return q; };
      u.k = k;
      u.plug.position.copy(P);
      u.cable.geometry.dispose();
      u.cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, at(0.25, sag * 0.8), at(0.5, sag), at(0.75, sag * 0.8), T]), 22, 0.016, 6, false);
    }
// He kneels between the post and the scooter, takes the plug and puts it in (or takes it out and hangs it up). False when he cannot get there
async function scooterCableTo(sc, on) {
      const g = scooterDockGroup, u = g && g.userData, D = SCOOTER_DOCK, to = on ? 1 : 0;
      if (!u || !u.plug || u.k === to || u.moving || typeof choreStand !== 'function' || typeof keloTween !== 'function' || !keloGroup) return true;
      const hold = () => ({ l: null, r: g.localToWorld(u.plug.position.clone()) }), far = keloSkinBuilt && keloSkinDef(keloSkinBuilt.skin).kneelBack || 0, P = { x: D.x - 0.76, z: D.z - 0.9 };   // (by the post, before the handlebar, on one knee with his back upright: from beside it his face was up to 14 cm in the bar, whatever he wore, BUG-506)
      u.moving = true;
      try {
        // (from the other side round its tail: straight across he was held up between the scooter and the post)
        if (typeof choreGo === 'function' && state.botPos.x > D.x - 0.45) { await choreGo(D.x + 0.1, D.z + 1.6, 0.45, 60000); await choreGo(D.x - 1, D.z + 0.7, 0.45, 60000); }
        if (!(await walkThere(P, 'the charging cable')) || !(await choreStand(P.x, P.z, 0.8, 0.12))) return false;
        // (his walk stops up to 30 cm short of it by the post: a last small step, so that both ends of the cable are within his reach)
        await scooterStepTo({ x: P.x - far, z: P.z });   // (the Dragon's long snout: a little farther from the bar)
        if (typeof keloDoing === 'function') keloDoing('kneelLow');
        await new Promise(r => setTimeout(r, 1000));
        setKeloReach(hold, 60000);
        await new Promise(r => setTimeout(r, 700));
        await keloTween(1300, k => scooterCableAt(on ? k * k * (3 - 2 * k) : 1 - k * k * (3 - 2 * k)));
        scooterCableAt(to);
        sc.plugged = Boolean(on);
        u.moving = false;
        scooterDockShow(sc);
        await new Promise(r => setTimeout(r, 250));
        return true;
      } finally { clearKeloReach(hold); if (typeof keloDoing === 'function') keloDoing(null); await new Promise(r => setTimeout(r, 700)); u.moving = false; }
    }

// A ride is only taken with charge for it and for the way back to the dock afterwards (burnFuel uses
// SCOOTER_CHARGE_PER_UNIT a unit; roads wind, so straight-line distances get a third more)
function scooterRangeOk(v, target) {
      if (!v || !target) return false;
      const there = Math.hypot(target.x - v.x, target.z - v.z), back = Math.hypot(SCOOTER_DOCK.x - target.x, SCOOTER_DOCK.z - target.z);
      return scooterCharge(v) >= (there + back) * 1.33 * SCOOTER_CHARGE_PER_UNIT;
    }

// Rolled the last metre onto its stand at the dock (from his side, or where he got off it), then the cable in. False when something is in the way
async function scooterRollOn(sc) {
      const D = SCOOTER_DOCK, fwd = [Math.cos(D.rotY), -Math.sin(D.rotY)];
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[sc.id] : null;
      // (straight there if that is free, or else back in line with it first)
      const roll = to => {
        const from = { x: sc.x, z: sc.z, r: Number.isFinite(sc.rotY) ? sc.rotY : D.rotY }, turn = ((D.rotY - from.r + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        const at = k => { const e = k * k * (3 - 2 * k); return { x: from.x + (to.x - from.x) * e, z: from.z + (to.z - from.z) * e, rotY: from.r + turn * e }; };
        const set = k => {
          Object.assign(sc, at(k));
          if (m) { m.position.set(sc.x, typeof vehicleGroundY === 'function' ? vehicleGroundY(sc) : m.position.y, sc.z); m.rotation.y = sc.rotY; }
        };
        return { at, set };
      };
      const straight = roll(D), blocked = typeof smFree === 'function' && smFree(sc, [0.2, 0.4, 0.6, 0.8, 1].map(straight.at), ['kelo']);
      for (const to of blocked ? [{ x: D.x - fwd[0], z: D.z - fwd[1] }, D] : [D]) {
        const { at, set } = roll(to);
        if (typeof smPlay === 'function') { if (!(await smPlay(sc, 900, at, set, ['kelo']))) return false; }
        else if (typeof keloTween === 'function') await keloTween(900, set); else set(1);
      }
      sc.x = D.x; sc.z = D.z; sc.rotY = D.rotY;
      return true;
    }
// Wheeled in at his right hand: first to behind the dock, in line with it, then straight in (from the side its front wheel swung into the post)
function scooterDockLine(back) { const D = SCOOTER_DOCK; return { x: D.x - Math.cos(D.rotY) * back, z: D.z + Math.sin(D.rotY) * back }; }
// He takes hold of it: turns so that it is at his right hand and draws it up to his side, and only then walks (it came round to his side as he
// set out across it, his shin in its deck)
async function scooterTakeHold(sc) {
      scooterPushing = sc; scooterTook = { x: sc.x, z: sc.z, r: Number.isFinite(sc.rotY) ? sc.rotY : 0, ran: keloClock() };
      if (typeof keloTween !== 'function') return;
      const b = { ...state.botPos }, r = state.botRotY || 0, to = Math.atan2(sc.x - b.x, sc.z - b.z) + Math.atan2(0.5, 0.35), turn = Math.atan2(Math.sin(to - r), Math.cos(to - r));
      await keloTween(900, q => {
        const k = Math.min(1, q * 1.6), e = k * k * (3 - 2 * k);
        state.targetPos = { ...state.botPos };
        state.botRotY = r + turn * e; if (typeof keloMotion !== 'undefined' && keloMotion) keloMotion.heading = state.botRotY;
      });
    }
// Its model while he wheels it, or null: js/solid.js, for it is no thing that stands about then
function scooterInHand() { const sc = scooterPushing || (scooterBacking && scooterBacking.sc); return sc && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[sc.id] || null : null; }
// Come to the dock slanting, or to one side: he straightens up with it, at his side as it is, to stand at p in line with the dock. Rolled on
// from the slant its wheel met the post, it went back first, and its bar 12.5 cm into him where he stood
async function scooterStraighten(p) {
      const face = SCOOTER_DOCK.rotY + Math.PI / 2, b = state.botPos, r = state.botRotY || 0, turn = Math.atan2(Math.sin(face - r), Math.cos(face - r));
      if (typeof keloTween !== 'function' || (Math.abs(turn) < 0.2 && Math.abs((p.x - b.x) * Math.cos(face) - (p.z - b.z) * Math.sin(face)) < 0.12)) return;
      await Promise.all([scooterStepTo(p), keloTween(450 + 700 * Math.abs(turn), q => {
        const k = q * q * (3 - 2 * q);
        state.botRotY = r + turn * k; if (typeof keloMotion !== 'undefined' && keloMotion) keloMotion.heading = state.botRotY;
      })]);
    }
async function scooterWheelIn(sc) {
      const D = SCOOTER_DOCK, beside = back => { const p = scooterDockLine(0.35 + back); return { x: p.x - Math.sin(D.rotY) * 0.5, z: p.z - Math.cos(D.rotY) * 0.5 }; };
      try {
        await scooterTakeHold(sc);
        if (typeof renderAllUI === 'function') renderAllUI();
        for (const back of [2.6, 0]) { state.targetPos = beside(back); await waitForArrival(240000); }
        if (Math.hypot(state.botPos.x - D.x, state.botPos.z - D.z) > 2.6) return false;
        await scooterStraighten(beside(0));
      } finally { scooterPushing = null; }
      return scooterRollOn(sc);
    }
// Stuck by a wall or a corner, no room to turn (at the corner of the building by (45, 1) he got on and off it for good, BUG-499): he is off it
// already, takes it by the bar and wheels it to open ground a few steps away. True once it stands there
async function scooterWheelFree(sc) {
      const open = p => (typeof vsDrawnNear !== 'function' || !vsDrawnNear(p.x, p.z, 1.6)) && (typeof obstacleClearAt !== 'function' || obstacleClearAt(p.x, p.z, 1.6)) && !(typeof drvBadGround === 'function' && drvBadGround(p.x, p.z));
      if (state.riding || scooterPushing || Math.hypot(state.botPos.x - sc.x, state.botPos.z - sc.z) > 3) return false;
      const spots = [], hx = state.botPos.x, hz = state.botPos.z;
      for (const r of [3, 5, 7]) for (let a = 0; a < 16; a++) { const p = { x: sc.x + Math.cos(a * Math.PI / 8) * r, z: sc.z + Math.sin(a * Math.PI / 8) * r }; if (open(p)) spots.push({ ...p, d: Math.hypot(p.x - hx, p.z - hz) + r }); }
      const to = spots.sort((p, q) => p.d - q.d)[0], from = { x: sc.x, z: sc.z };
      if (!to) return false;
      state.moodTitle = 'Wheeling the e-scooter out by hand';
      state.speechBubble = 'No room to turn here. I\'ll wheel it out by hand.';
      if (typeof renderAllUI === 'function') renderAllUI();
      try { await scooterTakeHold(sc); state.targetPos = { x: to.x, z: to.z }; await waitForArrival(20000); } finally { scooterPushing = null; }
      return Math.hypot(sc.x - from.x, sc.z - from.z) > 1.5;
    }
// Off its dock again: wheeled back beside him, his hand on the bar, till its nose is clear of the post. (Ridden straight off it, the last check
// held it at the post's side, its wheel 3 cm from it: it never left the dock)
let scooterBacking = null;
// (a step of 30 cm or so to p; js/solid.js looks at where he is every frame, as on any other)
async function scooterStepTo(p) {
      const b = { ...state.botPos };
      if (Math.hypot(p.x - b.x, p.z - b.z) > 0.6) return;
      await keloTween(450, q => { state.botPos.x = b.x + (p.x - b.x) * q; state.botPos.z = b.z + (p.z - b.z) * q; state.targetPos = { ...state.botPos }; });
    }
async function scooterRollOut(sc) {
      const D = SCOOTER_DOCK, m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[sc.id] : null, far = 2.6;
      if (!m || typeof choreStand !== 'function' || Math.hypot(sc.x - D.x, sc.z - D.z) > 0.4) return true;
      // (standing across the dock, as an older game may have left it: nothing of it is by the post, and there is no way between the two)
      if (Number.isFinite(sc.rotY) && Math.cos(sc.rotY - D.rotY) < 0.94) return true;
      const bx = -Math.cos(D.rotY), bz = Math.sin(D.rotY), at = q => ({ x: sc.x + bx * q, z: sc.z + bz * q, rotY: Number.isFinite(sc.rotY) ? sc.rotY : D.rotY });
      if (typeof smFree === 'function' && smFree(sc, [0.3, 0.8, 1.4, 2, far].map(at), ['kelo'])) return true;
      // (beside the bar, on the side he boards it from)
      const P = { x: sc.x - bx * 0.5 - Math.sin(D.rotY) * 0.62, z: sc.z - bz * 0.5 - Math.cos(D.rotY) * 0.62 };
      // (by way of its tail, clear of the charging post: straight to the bar from the far side a leg went through the post and its cable)
      if (typeof choreGo === 'function' && Math.hypot(state.botPos.x - P.x, state.botPos.z - P.z) > 0.6) await choreGo(P.x + bx * 1.3, P.z + bz * 1.3, 0.45, 60000);
      // (turned the way he walks before he takes hold: turning with the bar in his hand, it was up to 49 cm off it for half a second, BUG-383)
      if (!(await choreStand(P.x, P.z, Math.atan2(bx, bz), 0.35))) return true;
      // (his walk stops up to 30 cm off it: a last small step, so that the bar is within his reach as he turns, 23 cm off before)
      if (typeof keloTween === 'function') await scooterStepTo(P);   // (`far` is how far it rolls here, not the snout's room at the cable: with that he never took the step)
      const from = { x: sc.x, z: sc.z }, k = { ...state.botPos }, grips = [m.userData.gripL, m.userData.gripR].filter(Boolean), v = new THREE.Vector3(), w = new THREE.Vector3();
      state.moodTitle = 'Wheeling the e-scooter off its dock';
      if (typeof renderAllUI === 'function') renderAllUI();
      let left = false;
      const hold = () => { const h = keloGroup.position, p = grips.map(g => g.getWorldPosition(new THREE.Vector3())).sort((a, b) => v.copy(a).distanceTo(h) - w.copy(b).distanceTo(h))[0]; if (!p) return null;
        // (the hand on that side of him: as he turned to walk, his right one was held across his chest, 30 cm short)
        const x = keloGroup.worldToLocal(v.copy(p)).x; if (Math.abs(x) > 0.12) left = x < 0;
        return left ? { l: p, r: null } : { l: null, r: p }; };
      if (grips.length) { choreReach(hold); await new Promise(r => setTimeout(r, 800)); }
      scooterBacking = { sc, m, from, k, bx, bz, far, got: 0 };
      try {
        state.targetPos = { x: k.x + bx * far, z: k.z + bz * far };
        await waitForArrival(12000);
      } finally { scooterBacking = null; if (grips.length) choreLetGo(); }
      return Math.hypot(sc.x - D.x, sc.z - D.z) > 1;   // (held up on the way: it stands where it got to, and he rides from there)
    }
// (as far back as he has walked, in line with the dock)
function scooterBackFrame() {
      const B = scooterBacking;
      if (!B) return;
      B.got = Math.max(B.got, Math.min(B.far, (state.botPos.x - B.k.x) * B.bx + (state.botPos.z - B.k.z) * B.bz));
      B.sc.x = B.from.x + B.bx * B.got; B.sc.z = B.from.z + B.bz * B.got;
      B.m.position.set(B.sc.x, typeof vehicleGroundY === 'function' ? vehicleGroundY(B.sc) : B.m.position.y, B.sc.z);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(scooterBackFrame);
// Flat away from the dock: he walks to it and wheels it home beside him (motor off, it rolls), then plugs it in
let scooterTook = null;   // where it stood when he took hold of it: from there to his side in a moment, not at once
let scooterPushing = null, scooterPushTriedAt = 0;
async function scooterPushHome(sc) {
      if (!sc || scooterPushing || state.riding) return false;
      if (typeof keloIsFree === 'function' && !keloIsFree()) return false;
      if (Math.hypot(sc.x - SCOOTER_DOCK.x, sc.z - SCOOTER_DOCK.z) < 0.2) { sc.plugged = true; scooterDockShow(sc); return true; }
      scooterPushTriedAt = Date.now();
      state.isBusy = true;
      try {
        state.moodEmoji = '🛴';
        state.moodTitle = 'Walking to the flat e-scooter';
        state.targetPos = typeof boardingSpot === 'function' ? boardingSpot(sc) : { x: sc.x, z: sc.z };
        if (typeof renderAllUI === 'function') renderAllUI();
        await waitForArrival(90000);
        if (Math.hypot(state.botPos.x - sc.x, state.botPos.z - sc.z) > 2.6) return false;
        state.speechBubble = 'Battery\'s flat. I\'ll wheel it home to the dock: it rolls fine with the motor off.';
        state.moodTitle = 'Wheeling the e-scooter home to its dock';
        if (!(await scooterWheelIn(sc))) return false;
        state.moodTitle = 'Plugging the e-scooter in';
        if (!(await scooterCableTo(sc, true))) return false;
      } finally {
        scooterPushing = null;
        state.isBusy = false;
      }
      sc.plugged = true;
      state.speechBubble = 'On the dock and plugged in. It\'ll charge up while I do something else.';
      scooterDockShow(sc);
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
// (while he wheels it, it rolls at his right hand, facing the way he walks)
function scooterPushFrame() {
      const sc = scooterPushing, m = sc && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[sc.id] : null;
      if (!m) return;
      const r = state.botRotY, fx = Math.sin(r), fz = Math.cos(r);
      sc.x = state.botPos.x + fx * 0.35 - fz * 0.5;
      sc.z = state.botPos.z + fz * 0.35 + fx * 0.5;
      sc.rotY = r - Math.PI / 2;
      const T = scooterTook, u = T ? Math.min(1, Math.max(0, T.ran() / 900)) : 1;
      if (u < 1) {
        const k = u * u * (3 - 2 * u);
        sc.x = T.x + (sc.x - T.x) * k; sc.z = T.z + (sc.z - T.z) * k;
        sc.rotY = T.r + Math.atan2(Math.sin(sc.rotY - T.r), Math.cos(sc.rotY - T.r)) * k;
      } else scooterTook = null;
      m.position.set(sc.x, typeof vehicleGroundY === 'function' ? vehicleGroundY(sc) : m.position.y, sc.z);
      m.rotation.y = sc.rotY;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(scooterPushFrame);

function scooterChargeTick() {
      const sc = findScooter();
      if (!sc) return;
      // flat and left away from the dock (an older save, or a ride that ran it down): wheeled home when he is free
      if (!sc.plugged && state.riding !== sc.id && scooterCharge(sc) <= 0 && !scooterPushing && Date.now() - scooterPushTriedAt > 5 * 60000
        && typeof doWhenFree === 'function' && Math.hypot(sc.x - SCOOTER_DOCK.x, sc.z - SCOOTER_DOCK.z) >= 2.2) {
        scooterPushTriedAt = Date.now();
        doWhenFree(() => scooterPushHome(sc), { key: 'scooter-push-home' });
      }
      if (sc.plugged && state.riding !== sc.id) {
        const cur = scooterCharge(sc);
        if (cur < 100) {
          sc.charge = Math.min(100, Math.round((cur + 2) * 10) / 10);
          if (typeof savePersistentBrainState === 'function' && sc.charge === 100) savePersistentBrainState();
        }
      }
      scooterDockShow(sc);
    }

async function scooterToDock(v, label = 'Returning e-scooter to house dock') {
      const sc = v || findScooter();
      if (!sc) return false;
      if (typeof returnVehicleHome === 'function') {
        const ok = await returnVehicleHome(sc);
        if (ok) {
          if (scooterCharge(sc) < SCOOTER_PLUG_UNDER) sc.plugged = true;
          scooterDockShow(sc);
          return true;
        }
      }
      return false;
    }

function scooterBelonging(name = SCOOTER_NAME) { return { name, category: 'vehicle', emoji: '🛴', from: 'his dock' }; }
function ensureKeloScooter() {
      if (typeof state === 'undefined' || !state) return null;
      let sc = findScooter();
      // Saves from before: its entry was bare text without a name (and putAwayItems threw such an entry out)
      if (sc && Array.isArray(state.belongings)) {
        state.belongings = state.belongings.filter(b => b !== SCOOTER_NAME);
        if (typeof ownedItemNames === 'function' && !ownedItemNames().includes(sc.name)) state.belongings.push(scooterBelonging(sc.name));
      }
      if (!sc && typeof registerVehicle === 'function') {
        if (typeof ownedItemNames === 'function' && !ownedItemNames().some(n => /\b(e-?scooter|electric scooter|scooter)\b/i.test(n))) {
          if (Array.isArray(state.belongings)) state.belongings.push(scooterBelonging());
        }
        sc = registerVehicle(SCOOTER_NAME);
      }
      if (sc) {
        if (typeof sc.charge !== 'number') sc.charge = 100;
        if (sc.plugged === undefined && Math.hypot((sc.x || 0) - SCOOTER_DOCK.x, (sc.z || 0) - SCOOTER_DOCK.z) < 2.2) {
          sc.plugged = true;
        }
        if (state.knowHow) state.knowHow.scooter = true;
      }
      return sc;
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try {
      ensureKeloScooter();
      buildScooterDock3D();
    } catch (e) { console.warn('escooter init', e); }
    if (typeof perfEvery === 'function') perfEvery(4000, scooterChargeTick);
    else setInterval(scooterChargeTick, 4000);
  }, 900));
}
