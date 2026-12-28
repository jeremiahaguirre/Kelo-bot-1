// Kelo-bot-1 — js/snowgear.js
// Loaded after js/leathergloves.js. His snowshoes and his cross-country skis are things he puts on and takes off
// (BUG-210): owning them alone does nothing. At home they stand against the wall by his front door. When deep snow lies
// on his way he takes them, lays them down, steps on, bends and does up one binding, then the other. Before a door he
// undoes them and stands them against the wall beside it. In a pickup's bed they ride along, on a bike or over a long
// bare stretch they go across his back; at a vehicle with no room for them they stay standing where it was parked.
// What he carries he sets down first and takes up again after.
//
// state.snowGear = { snowshoes: { at, x, y, z, ry, veh }, skis: {...} }: at 'stand' (against a wall or stuck in the
// snow), 'ground', 'hands', 'feet', 'back', 'veh' or 'new' (just out of its parcel). A game from before has none: his stand
// by his own door.
const GEAR_U = 1.6;
const SNOW_GEAR = {
  snowshoes: { re: /snow ?shoes?/i, parts: ['shoe_L', 'shoe_R'], tail: 0.436 * GEAR_U, side: 0.21, hard: 0.02, deep: 0.02, pace: 0.8, bare: 12 },
  skis: { re: /\bskis?\b(?!.*(goggle|boot|jacket|wax|mask|helmet))/i, parts: ['ski_L', 'ski_R'], poles: ['pole_L', 'pole_R'], tail: 0.985 * GEAR_U, side: 0.13, hard: 0.058, deep: 0.04, pace: 1.15, bare: 3 }   // (bare: over this much bare ground he carries them to the snow)
};
const GEAR_HOME = { x: -1.0, out: 0.1, from: 0.18 };   // beside his own front door, on the porch (house-local); from: he takes them from this much nearer the door, the end of the porch is railed
const GEAR_STEP = 0.85;                            // from where he stands to the middle of the pair on the ground in front of him
const GEAR_NEAR_DOOR = 2.6, GEAR_BARE_FAR = 26, GEAR_WORTH = 6, GEAR_FETCH = 25, GEAR_SETTLED = 1000;   // u: how near a door he stops; bare ground worth taking them off for; deep snow worth putting them on for; as far as he goes for them; ms his way is to stay the same first (js/scene.js looks at the snow on it a bit at a time)
const gearParts = {};                               // kind -> [Object3D left, right, (poles)]
const gearRun = { on: false, mine: null, outer: null, rise: 0, key: '', move: null, shut: null, off: false, was: 0, low: false, step: '', way: '', wayAt: 0 };
const _gP = new THREE.Vector3(), _gQ = new THREE.Quaternion(), _gE = new THREE.Euler(), _gM = new THREE.Matrix4(), _gX = new THREE.Vector3(), _gY = new THREE.Vector3(), _gZ = new THREE.Vector3();

function snowGearBusy() { return gearRun.on; }
function gearOwned(kind) { return ownedItemNames().some(n => SNOW_GEAR[kind].re.test(n)); }
function gearIsItem(name) { return Object.values(SNOW_GEAR).some(G => G.re.test(String(name || ''))); }   // (never on a Storehouse shelf: js/storehouse.js)
function gearHomeSpot() {
      const x = HOUSE.x + GEAR_HOME.x, z = HOUSE.z + HOUSE.d / 2 + GEAR_HOME.out;
      return { x, y: HOUSE.floorY, z, ry: 0 };
    }
// Where each of his is. One he owns with no place yet stands by his own door (an older game), unless it has just come out
// of its parcel; one he no longer owns has no place.
function gearPlaces() {
      const S = state.snowGear && typeof state.snowGear === 'object' ? state.snowGear : (state.snowGear = {});
      for (const kind of Object.keys(SNOW_GEAR)) {
        const g = S[kind];
        if (!gearOwned(kind)) { if (g) delete S[kind]; continue; }
        const loose = (state.unstoredItems || []).findIndex(n => SNOW_GEAR[kind].re.test(n));
        if (loose >= 0) { state.unstoredItems.splice(loose, 1); if (!g) { S[kind] = { at: 'new' }; continue; } }
        const ok = g && (g.at === 'new' || g.at === 'feet' || g.at === 'back' || g.at === 'hands' || (g.at === 'veh' && (state.vehicles || []).some(v => v.id === g.veh)) || ((g.at === 'stand' || g.at === 'ground') && [g.x, g.y, g.z, g.ry].every(Number.isFinite)));
        if (!ok) S[kind] = { at: 'stand', ...gearHomeSpot() };
      }
      return S;
    }
function gearWorn() { const S = state.snowGear; return S ? (S.skis && S.skis.at === 'feet' ? 'skis' : S.snowshoes && S.snowshoes.at === 'feet' ? 'snowshoes' : null) : null; }
function gearCarried() { const S = state.snowGear; return S ? Object.keys(S).find(k => SNOW_GEAR[k] && (S[k].at === 'back' || S[k].at === 'hands')) || null : null; }
// He stands this much higher on them than on his soles (on hard ground; in snow they press in)
function snowGearRise() { return gearRun.rise; }

// --- Where each part is drawn ---------------------------------------------------------------------------------------
// (toe up, deck towards `ry`, leaning back a little)
const _gUp = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 - 0.09, 0, 0)), _gTurn = new THREE.Quaternion();
const _gYax = new THREE.Vector3(0, 1, 0), _gPiv = new THREE.Vector3();
function gearUpright(P, Q, x, y, z, ry, side, G) {
      P.set(x + Math.cos(ry) * side, y + G.tail, z - Math.sin(ry) * side);
      _gTurn.setFromAxisAngle(_gYax, ry + Math.PI);
      // (toe up means -z turned up: turned half round so the deck, his side of it, looks out from the wall)
      return Q.copy(_gTurn).multiply(_gUp);
    }
function gearPose(kind, at, i, P, Q) {
      const G = SNOW_GEAR[kind], g = state.snowGear[kind], s = i ? -1 : 1, ry = keloGroup.rotation.y, K = keloGroup.position;
      if (at === 'stand') return gearUpright(P, Q, g.x, g.y, g.z, g.ry, s * G.side, G);
      if (at === 'ground') {
        P.set(g.x + Math.cos(g.ry) * s * G.side, g.y + G.hard, g.z - Math.sin(g.ry) * s * G.side);
        return Q.setFromAxisAngle(_gYax, g.ry);
      }
      if (at === 'feet') {
        // under the sole of his boot, flat on the ground he stands on: the heel lifts, the shoe trails (a binding at the toe)
        const F = i ? keloLeftFoot : keloRightFoot;          // (keloLeftFoot hangs at his own -x)
        F.getWorldPosition(P);
        const floor = (Number.isFinite(state.botAltitudeY) ? state.botAltitudeY : K.y) + gearRun.rise;
        const up = Math.max(0, P.y - floor - KELO_IK.ankle);
        P.y = floor + up;
        P.x += Math.sin(ry) * 0.05; P.z += Math.cos(ry) * 0.05;
        const f = keloFloorAt(P.x + Math.sin(ry) * 0.4, P.z + Math.cos(ry) * 0.4), b = keloFloorAt(P.x - Math.sin(ry) * 0.4, P.z - Math.cos(ry) * 0.4);
        return Q.setFromEuler(_gE.set(-Math.atan2(f - b, 0.8) + Math.min(0.35, up * 0.9), ry, 0, 'YXZ'));
      }
      if (at === 'veh') {
        const m = vehicleMeshes[g.veh], o = g.on || { x: 0, y: 1, z: 0 };
        if (!m) return null;
        m.updateMatrixWorld(true);
        m.localToWorld(P.set(o.x, o.y + G.hard, o.z + s * G.side));
        m.getWorldQuaternion(Q);
        // (an older game has them on the low-loader's deck: they turn with its trailer, not with the truck in front of it)
        const T = m.userData.trailer;
        if (T && T.rotation.y && o.x < T.position.x) { _gTurn.setFromAxisAngle(_gX.set(0, 1, 0).applyQuaternion(Q), T.rotation.y); T.getWorldPosition(_gPiv); P.sub(_gPiv).applyQuaternion(_gTurn).add(_gPiv); Q.premultiply(_gTurn); }
        return Q.multiply(_gTurn.setFromAxisAngle(_gYax, Math.PI / 2));
      }
      // in his hands in front of him, or slung across his back
      const back = at === 'back', x = back ? s * 0.09 : s * 0.24, y = back ? 1.75 + (kind === 'skis' ? 0.35 : 0) : kind === 'skis' ? 1.7 : 1.15, z = back ? -0.42 : 0.6;
      _gX.set(x, y, z).applyQuaternion(keloGroup.quaternion).add(K); P.copy(_gX);
      _gTurn.setFromEuler(_gE.set(-Math.PI / 2, 0, back ? (kind === 'skis' ? 0.5 : 0) : 0, 'ZXY'));
      return Q.copy(keloGroup.quaternion).multiply(_gTurn);
    }
// A pole: from his fist down and back to the ground behind him, or beside the skis
function gearPolePose(at, i, P, Q) {
      const ry = keloGroup.rotation.y, L = 1.425 * GEAR_U;
      if (at !== 'feet') { gearPose('skis', at, i, P, Q); if (at === 'ground') P.y += 0.05; else P.addScaledVector(_gX.set(0, 1, 0).applyQuaternion(Q), 0.07); return Q.multiply(_gTurn.setFromEuler(_gE.set(Math.PI / 2, 0, 0))); }
      (i ? keloLeftHand : keloRightHand).getWorldPosition(P);
      const drop = Math.max(0.2, P.y - keloFloorAt(P.x - Math.sin(ry) * 1.2, P.z - Math.cos(ry) * 1.2));
      return Q.setFromEuler(_gE.set(Math.acos(Math.min(1, drop / L)), ry, 0, 'YXZ'));
    }
function gearFrame() {
      const S = state.snowGear, now = performance.now(), dt = Math.min(0.1, (now - (gearRun.was || now)) / 1000);
      gearRun.was = now;
      // (his stance is his own meanwhile: a discovery on the way stood him up with his hands on the bindings)
      if (gearRun.on) { state.microPose = gearRun.low ? 'strap_low' : 'normal'; gearHold(); }   // (and nobody walks him off: the way to the station slid him along on his haunches)
      if (!S || !keloGroup) return;
      const worn = gearWorn(), G = SNOW_GEAR[worn], want = G && !gearRun.off ? (inDeepSnow(state.botPos) ? G.deep : G.hard) : 0;
      gearRun.rise += Math.max(-0.25 * dt, Math.min(0.25 * dt, want - gearRun.rise));
      for (const kind of Object.keys(SNOW_GEAR)) {
        const list = gearParts[kind], g = S[kind];
        if (!list) continue;
        const far = g && (g.at === 'stand' || g.at === 'ground') && g.still;
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          o.visible = Boolean(g) && g.at !== 'new';
          // (on a vehicle or on him they go along: nothing that stands in a vehicle's way. The low-loader was held fast by his own skis on its deck, BUG-545)
          o.userData.vsVehicle = Boolean(g) && /^(veh|back|feet|hands)$/.test(g.at);
          if (!o.visible || (far && !gearRun.on)) continue;
          const M = gearRun.move, pole = i >= 2, mv = M && M.kind === kind ? M : null;
          const at = mv ? mv.to : g.at;
          const q = pole ? gearPolePose(at, i % 2, _gP, _gQ) : gearPose(kind, at, i, _gP, _gQ);
          if (!q) { o.visible = false; continue; }
          if (mv) { const e = mv.e; o.position.lerpVectors(mv.p[i], _gP, e); o.quaternion.slerpQuaternions(mv.q[i], _gQ, e); }
          else { o.position.copy(_gP); o.quaternion.copy(_gQ); }
          o.updateMatrixWorld(true);
        }
        if (g) g.still = !gearRun.on;
      }
    }

// --- He does it: each move takes its time, his hands on the thing all the while -----------------------------------------
async function gearMove(kind, to, ms) {
      const list = gearParts[kind], M = { kind, to, e: 0, p: list.map(o => o.position.clone()), q: list.map(o => o.quaternion.clone()) };
      gearRun.move = M;
      await keloTween(ms, k => { M.e = smoothstep(k); });
      state.snowGear[kind].at = to;
      gearRun.move = null;
    }
const gearGrip = { l: new THREE.Vector3(), r: new THREE.Vector3() }, _gA = new THREE.Vector3();
// Where along a shoe or a ski his hand takes it: the place nearest to where his hands are, in front of his chest, or on
// the ground before his feet when he is down there
function gearGripOn(o, out) {
      const ry = keloGroup.rotation.y, K = keloGroup.position, half = o.userData.gearHalf;
      const x = K.x + Math.sin(ry) * 0.62, y = K.y + (gearRun.low ? 0.1 : 1.4), z = K.z + Math.cos(ry) * 0.62;
      _gA.set(0, 0, 1).applyQuaternion(o.quaternion);
      const along = (x - o.position.x) * _gA.x + (y - o.position.y) * _gA.y + (z - o.position.z) * _gA.z;
      return out.copy(o.position).addScaledVector(_gA, Math.max(-half, Math.min(half, along)));
    }
function gearReach() {
      const kind = gearRun.kind, one = gearRun.one, list = gearParts[kind];
      if (one == null) { gearGripOn(list[1], gearGrip.l); gearGripOn(list[0], gearGrip.r); return gearGrip; }
      // (one binding, a hand on either side of it, by the toe of his boot)
      const ry = keloGroup.rotation.y, c = Math.cos(ry), s = Math.sin(ry), a = list[one].position;
      gearGrip.l.set(a.x + s * 0.12 - c * 0.08, a.y + 0.08, a.z + c * 0.12 + s * 0.08); gearGrip.r.set(a.x + s * 0.12 + c * 0.08, a.y + 0.08, a.z + c * 0.12 - s * 0.08);
      return gearGrip;
    }
function gearHandsOn(kind, one = null) {
      gearRun.kind = kind; gearRun.one = one;
      if (keloReach.fn !== gearReach) setKeloReach(gearReach, 120000, { held: true });
    }
function gearHandsOff() { clearKeloReach(gearReach); }
// Down on his haunches, and up again
async function gearDown() { gearRun.low = true; state.microPose = 'strap_low'; await sleep(550); }
// His walk belongs to him while he sees to them: whoever sent him somewhere waits, and gets his way back after
function gearHold() {
      if (state.targetPos !== gearRun.mine) { gearRun.outer = state.targetPos; state.targetPos = gearRun.mine; }
    }
async function gearWalk(x, z, face = null, tol = 0.2, ms = 45000) {
      gearRun.mine = state.targetPos = { x, z };
      let still = 0, lx = NaN, lz = NaN;
      for (const t0 = Date.now(); Date.now() - t0 < ms && still < 18;) {
        gearHold();
        if (Math.hypot(state.botPos.x - x, state.botPos.z - z) < tol) break;
        still = !keloClipHolds() && Math.hypot(lx - state.botPos.x, lz - state.botPos.z) < 0.005 ? still + 1 : 0; lx = state.botPos.x; lz = state.botPos.z;
        await sleep(50);
      }
      const there = Math.hypot(state.botPos.x - x, state.botPos.z - z) < tol + 0.35;
      gearRun.mine = state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      if (there && face !== null) await gearFace(face);
      return there;
    }
async function gearFace(face) {
      state.botRotY = face; keloMotion.heading = face;
      for (let i = 0; i < 40 && Math.abs(keloMotionWrap(keloGroup.rotation.y - face)) > 0.08; i++) await sleep(50);
    }
// Up off his knee again (js/kelo-clips.js)
async function gearUp() { gearRun.low = false; state.microPose = 'normal'; await sleep(120); for (let i = 0; i < 50 && keloClipHolds(); i++) await sleep(50); }
async function gearDoing(title, fn) {
      if (gearRun.on) return false;
      const was = { t: state.moodTitle, p: state.microPose, k: state.currentLocKey, to: state.targetPos };
      gearRun.on = true; gearRun.outer = state.targetPos;
      gearRun.mine = state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      state.currentLocKey = 'custom';                       // (standing, the place he was in last turned him its own way: his hands were 56 cm off them)
      state.moodTitle = title;
      let ok = false, load = null;
      try { load = await gearLoadDown(); if (load !== false) ok = await fn(); if (load) await gearLoadUp(load); } catch (e) { console.warn('snow gear', e); } finally {
        gearHandsOff();
        gearRun.move = null; gearRun.off = gearRun.low = false;
        state.microPose = was.p === 'strap_low' ? 'normal' : was.p;
        if (state.moodTitle === title) state.moodTitle = was.t;
        if (state.currentLocKey === 'custom' && gearRun.outer === was.to) state.currentLocKey = was.k;
        if (state.targetPos === gearRun.mine && gearRun.outer) state.targetPos = gearRun.outer;
        gearRun.on = false; gearRun.outer = gearRun.mine = null; gearRun.key = '';
        savePersistentBrainState();
      }
      return ok;
    }
// What he carries goes down on the ground beside him while he sees to them, and up into his arms again after
async function gearLoadDown() {
      const o = typeof carriedObject !== 'undefined' && carriedObject;
      if (!o) return null;
      const left = carriedUntil ? carriedUntil - Date.now() : 0;
      let laid = null;
      for (let i = 0; i < 60 && !keloHandoffCan(); i++) await sleep(50);
      if (!keloHandoffCan()) return false;                                  // (not here: he keeps it, and does without)
      setCarriedObject(null, 0, { placed: q => { laid = q; } });
      for (let i = 0; i < 60 && !laid; i++) await sleep(50);
      return laid ? { o: laid, left } : false;
    }
async function gearLoadUp(load) {
      const o = load.o, at = o.userData.hoStand, yaw = o.userData.hoYaw || 0;
      gearHandsOff();
      if (!o.parent || (typeof carriedObject !== 'undefined' && carriedObject)) return;
      if (at) await gearWalk(at.x, at.z, yaw, 0.2, 20000);
      setCarriedObject(o, load.left > 0 ? load.left + 4000 : 0, { lies: true });
      await keloHandoffSettled();
    }
// Both his hands free, or only holding something he can set down?
function gearHandsFree() { return !(typeof keloHandoffBusy === 'function' && keloHandoffBusy()) && !(typeof keloReach !== 'undefined' && keloReach.fn) && !(typeof pushHeld !== 'undefined' && pushHeld); }
function gearFrontSpot(g, far = 0.8) {
      if (far === 0.8 && Math.hypot(g.x - HOUSE.x - GEAR_HOME.x, g.z - gearHomeSpot().z) < 0.05) return { x: g.x + GEAR_HOME.from, z: g.z + far };
      return { x: g.x + Math.sin(g.ry) * far, z: g.z + Math.cos(g.ry) * far };
    }
// Take them from where they are, into his hands
async function gearTake(kind) {
      const g = state.snowGear[kind];
      if (g.at === 'stand') { const s = gearFrontSpot(g); if (!(await gearWalk(s.x, s.z, g.ry + Math.PI))) return false; }
      else if (g.at === 'veh') {
        const o = gearParts[kind][0].position, a = Math.atan2(o.x - state.botPos.x, o.z - state.botPos.z);
        if (Math.hypot(o.x - state.botPos.x, o.z - state.botPos.z) > 1.1 && !(await gearWalk(o.x - Math.sin(a) * 0.8, o.z - Math.cos(a) * 0.8, a, 0.3))) return false;
        await gearFace(a);
      }
      else if (g.at === 'ground') {
        const s = gearFrontSpot(g, GEAR_STEP);
        if (!(await gearWalk(s.x, s.z, g.ry + Math.PI, 0.25))) return false;
        await gearLift(kind);
        return true;
      }
      if (g.at === 'hands') return true;
      gearHandsOn(kind);
      await sleep(500);
      await gearMove(kind, 'hands', 800);
      return true;
    }
// Up off the ground in front of him
async function gearLift(kind) {
      await gearDown();
      gearHandsOn(kind);
      await sleep(450);
      gearRun.low = false; state.microPose = 'normal';
      await gearMove(kind, 'hands', 650);
      await gearUp();
    }
// (sling: the snow begins further on, so across his back first)
async function gearOn(kind, face, sling = false) {
      return gearDoing(sling ? 'Taking them along to the snow' : kind === 'skis' ? 'Putting on his skis' : 'Putting on his snowshoes', async () => {
        const g = state.snowGear[kind];
        if (g.at === 'back') { gearHandsOn(kind); await sleep(300); await gearMove(kind, 'hands', 800); }
        else if (!(await gearTake(kind))) return false;
        if (sling) { await gearMove(kind, 'back', 900); gearHandsOff(); return true; }
        // laid down in front of him where there is room to step on to them, the way he is going if he can
        const room = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.5, -2.5, Math.PI].find(a => {
          const x = state.botPos.x + Math.sin(face + a) * GEAR_STEP, z = state.botPos.z + Math.cos(face + a) * GEAR_STEP;
          return obstacleClearAt(x, z, KELO_RADIUS + 0.12) && Math.abs(keloFloorAt(x, z) - keloFloorAt(state.botPos.x, state.botPos.z)) < 0.15;   // (not on to the porch or a step)
        });
        face += room || 0;
        gearHandsOn(kind);
        await gearFace(face);
        const p = { x: state.botPos.x + Math.sin(face) * GEAR_STEP, z: state.botPos.z + Math.cos(face) * GEAR_STEP };
        Object.assign(g, { x: p.x, z: p.z, y: keloFloorAt(p.x, p.z), ry: face });
        gearRun.low = true; state.microPose = 'strap_low';
        await gearMove(kind, 'ground', 900);
        gearHandsOff();
        await gearUp();
        await gearWalk(p.x, p.z, face, 0.18, 6000);
        await gearBindings(kind);
        await gearMove(kind, 'feet', 250);
        return true;
      });
    }
// Down to them, one binding and then the other, and up
async function gearBindings(kind) {
      await gearDown();
      for (const i of [0, 1]) { gearHandsOn(kind, i); await sleep(850); }
      gearHandsOff();
      await gearUp();
    }
// Off his feet: to stand by the wall at `spot`, on to the vehicle `v`, or across his back
async function gearOff(kind, to, spot, v) {
      return gearDoing(kind === 'skis' ? 'Taking off his skis' : 'Taking off his snowshoes', async () => {
        const g = state.snowGear[kind];
        if (g.at === 'feet') {
          const ry = keloGroup.rotation.y;
          Object.assign(g, { x: state.botPos.x, z: state.botPos.z, y: keloFloorAt(state.botPos.x, state.botPos.z), ry, at: 'ground' });
          gearRun.off = true;
          await gearMove(kind, 'ground', 250);
          await gearBindings(kind);
          // a step off them, round, and up into his hands
          // (on the same level: up on his porch he could not reach them on the ground below)
          const level = a => { const q = { x: g.x + Math.sin(ry + a) * GEAR_STEP, z: g.z + Math.cos(ry + a) * GEAR_STEP }; return obstacleClearAt(q.x, q.z, KELO_RADIUS) && Math.abs(keloFloorAt(q.x, q.z) - g.y) < 0.15 ? q : null; };
          const c = level(0) || level(Math.PI) || level(Math.PI / 2) || level(-Math.PI / 2) || gearFrontSpot(g, -GEAR_STEP);
          await gearWalk(c.x, c.z, Math.atan2(g.x - c.x, g.z - c.z), 0.2, 6000);
          await gearFace(Math.atan2(g.x - state.botPos.x, g.z - state.botPos.z));
          await gearLift(kind);
        } else if (g.at === 'back' && to !== 'back') { gearHandsOn(kind); await sleep(300); await gearMove(kind, 'hands', 800); }
        if (to === 'back') { await gearMove(kind, 'back', 900); gearHandsOff(); return true; }
        if (to === 'veh') {
          g.veh = v.id; g.on = gearVehBed(kind, v);
          const o = vehicleMeshes[v.id].localToWorld(new THREE.Vector3(g.on.x, g.on.y, g.on.z)), a = Math.atan2(o.x - state.botPos.x, o.z - state.botPos.z), d = Math.hypot(o.x - state.botPos.x, o.z - state.botPos.z);
          if (d > 1.1) await gearWalk(o.x - Math.sin(a) * 0.9, o.z - Math.cos(a) * 0.9, a, 0.3, 8000); else await gearFace(a);
          await gearMove(kind, 'veh', 900);
          return true;
        }
        const s = spot || { x: state.botPos.x, z: state.botPos.z, ry: keloGroup.rotation.y + Math.PI, y: 0 }, f = gearFrontSpot(s);
        if (spot && !(await gearWalk(f.x, f.z, s.ry + Math.PI, 0.25))) { s.x = state.botPos.x - Math.sin(s.ry) * 0.8; s.z = state.botPos.z - Math.cos(s.ry) * 0.8; }
        Object.assign(g, { x: s.x, z: s.z, ry: s.ry, y: s.home ? HOUSE.floorY : keloFloorAt(s.x, s.z) });
        await gearMove(kind, 'stand', 900);
        return true;
      });
    }

// --- Where they go ----------------------------------------------------------------------------------------------------
// Against the wall beside the door he is at: the face of the building nearest to it, clear of the doorway itself
// Clear of every vehicle, and of the way the one he is about to drive, `mine`, sets off: all round a machine that turns about on its tracks, before and
// behind one on wheels. (Stood up beside the jaw crusher they held it as it turned to the low-loader, and the quarry was never set up.)
function gearClearOfVehicles(x, z, mine) {
      if (typeof drvSize !== 'function' || typeof vehicleMeshes === 'undefined') return true;
      return !(state.vehicles || []).some(o => {
        const m = vehicleMeshes[o.id]; if (!m || !m.isObject3D || Math.hypot(o.x - x, o.z - z) > 24) return false;
        const d = drvSize(o, m), a = m.rotation.y, dx = x - m.position.x, dz = z - m.position.z, lx = dx * Math.cos(a) - dz * Math.sin(a) - d.cx, lz = dx * Math.sin(a) + dz * Math.cos(a);
        const own = mine && o.id === mine.id;
        if (own && (d.tracked || GEAR_TURNS.has(o.kind))) return Math.hypot(Math.abs(d.cx) + d.len / 2, d.half) + 0.7 > Math.hypot(dx, dz);
        return Math.abs(lx) < d.len / 2 + (own ? 8 : 0.5) && Math.abs(lz) < d.half + (own ? 1.2 : 0.5);
      });
    }
const GEAR_TURNS = new Set(['crusher', 'screenplant']);
// On a road he is building, or beside it where his machines pass and turn: never left there (the grader drove over them, and the soil roller, that swings
// wide for its second pass, over a pair 7.7 units from the road's line)
const GEAR_ROAD_ROOM = 8.2;
function gearOnRoadWorks(x, z) { return (state.worldEdits || []).some(e => e.type === 'road' && e.pro && e.stage && segDist(x, z, e) < (e.width || 0) / 2 + GEAR_ROAD_ROOM); }
function gearWallSpot(p, mine = null) {
      if (Math.abs(p.x - HOUSE.x) < 3.5 && Math.abs(p.z - (HOUSE.z + HOUSE.d / 2)) < 3.5 || snowGearInHouse(p)) return { ...gearHomeSpot(), home: true };
      let best = null;
      for (const o of worldObstacles) {
        if (o.hw === undefined || Math.max(o.hw, o.hd) < 1 || obstacleProbe(o, p.x, p.z).d > 3.2) continue;
        const a = o.rotY || o.rot || 0, c = Math.cos(a), s = Math.sin(a);
        for (const [nx, nz, half, wide] of [[1, 0, o.hw, o.hd], [-1, 0, o.hw, o.hd], [0, 1, o.hd, o.hw], [0, -1, o.hd, o.hw]]) {
          for (let k = -wide + 0.4; k <= wide - 0.4; k += 0.4) {
            const lx = nx * (half + 0.09) + (nx ? 0 : k), lz = nz * (half + 0.09) + (nz ? 0 : k), x = o.x + lx * c + lz * s, z = o.z - lx * s + lz * c;
            const d = Math.hypot(x - p.x, z - p.z);
            if (d < 1.35 || d > 4.5 || (best && d >= best.d) || !gearClearOfVehicles(x, z, mine) || gearOnRoadWorks(x, z)) continue;
            const ry = Math.atan2(nx * c + nz * s, -nx * s + nz * c), f = gearFrontSpot({ x, z, ry });
            if (obstacleClearAt(f.x, f.z, KELO_RADIUS) && !snowUnderRoof(f)) best = { x, z, ry, d };
          }
        }
      }
      // (no wall near: upright in the snow or the ground beside his way, not in it)
      const y = keloFloorAt(p.x, p.z);
      for (let k = 0; !best && k < (mine ? 104 : 16); k++) {
        const a = k * Math.PI / 4, r = k < 8 ? 1.8 : k < 16 ? 2.6 : 2 + Math.floor(k / 8) * 1.2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, f = gearFrontSpot({ x, z, ry: a + Math.PI });
        if (gearClearOfVehicles(x, z, mine) && !gearOnRoadWorks(x, z) && [[x, z], [f.x, f.z]].every(q => obstacleClearAt(q[0], q[1], KELO_RADIUS) && Math.abs(keloFloorAt(q[0], q[1]) - y) < 0.2)) best = { x, z, ry: a + Math.PI };
      }
      return best;
    }
function snowGearInHouse(p) { return Math.abs(p.x - HOUSE.x) < HOUSE.w / 2 && Math.abs(p.z - HOUSE.z) < HOUSE.d / 2; }
// Flat in an open bed he can reach into from beside it (a pickup's): the top of it, level and open as far as they are
// long. null: no room for them on this one.
function gearVehBed(kind, v) {
      const m = vehicleMeshes[v.id], G = SNOW_GEAR[kind];
      if (!m) return null;
      m.updateMatrixWorld(true);
      const box = new THREE.Box3(), inv = m.matrixWorld.clone().invert(), ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
      box.setFromObject(m).applyMatrix4(inv);
      const top = (x, z) => {
        const p = m.localToWorld(new THREE.Vector3(x, 0, z)); p.y = m.position.y + 6;
        ray.set(p, down);
        const h = ray.intersectObject(m, true).find(q => keloIkShown(q.object));
        // (not on a trailer's deck: that swings round behind the truck, and machines are driven up on it)
        for (let q = h && m.userData.trailer && h.object; q; q = q.parent) if (q === m.userData.trailer) return null;
        return h ? m.worldToLocal(h.point).y : null;   // (its own height: it may stand on a slope)
      };
      const side = m.worldToLocal(_gP.set(state.botPos.x, 0, state.botPos.z)).z < 0 ? -1 : 1, half = G.tail * 0.95;
      for (let x = box.min.x + half + 0.15; x <= box.max.x - half; x += 0.3) for (const z of [0.55, 0.3]) {
        const ys = [];
        for (const f of [-1, -0.5, 0, 0.5, 1]) for (const w of [-1, 1]) ys.push(top(x + f * half, side * z + w * G.side));
        if (ys.some(y => y === null)) continue;
        const lo = Math.min(...ys), hi = Math.max(...ys);
        if (hi - lo < 0.06 && lo > 0.7 && lo < 1.9) return { x, y: hi, z: side * z };
      }
      return null;
    }
function gearVehAstride(v) { const t = vehicleTypeFor(v.name); return /^(bike|scooter|snowmobile)$/.test(t.kind) || /motorcycle|bicycle/i.test(v.name); }
// Beside a vehicle he is about to get into (js/vehicles.js keloWalkUpTo, js/trips.js tripBoard): into its bed, across his
// back on a bike, a scooter or the snowmobile, or else they stay standing here, where he comes back to. True when he had
// them with him: he has walked about and is to come up to it again.
async function snowGearAboard(v) {
      for (let i = 0; i < 600 && gearRun.on; i++) await sleep(50);
      const has = gearWorn() || gearCarried();
      if (!has || state.riding || gearIndoors()) return false;
      if (gearVehAstride(v)) return gearWorn() ? gearOff(has, 'back') : false;
      // (off for good until he sits in it: set aside 11 units off, clear of his road works, he put them on again for the way back to it, over and over)
      gearRun.aboard = v.id;
      return gearVehBed(has, v) ? gearOff(has, 'veh', null, v) : gearOff(has, 'stand', gearWallSpot(state.botPos, v));
    }
// Before anything he does not do on them (a way indoors that starts where he stands, his skates, the train): off, by the
// wall here, and back to where he was. True when he had them with him.
async function snowGearOffFirst() {
      for (let i = 0; i < 600 && gearRun.on; i++) await sleep(50);
      const has = gearWorn() || gearCarried(), p = { x: state.botPos.x, z: state.botPos.z };
      if (!has || state.riding || gearIndoors()) return false;
      await gearOff(has, 'stand', gearWallSpot(p));
      state.targetPos = p;
      if ((await waitForArrival(20000)) === false) console.warn('snow gear: not back where he was');   // (whoever sent him looks where he stands)
      return true;
    }
function gearIndoors() { return typeof indoorTrip !== 'undefined' && indoorTrip.active; }

// --- When: watched as he walks -------------------------------------------------------------------------------------------
// How much deep snow, bare ground and way in all lies ahead on the path he is on
function gearAhead() {
      const A = { deep: 0, bare: 0, len: 0 };
      let x = state.botPos.x, z = state.botPos.z;
      for (const w of currentPath) {
        const d = Math.hypot(w.x - x, w.z - z), n = Math.max(1, Math.ceil(d));
        for (let i = 0; i < n && A.len < 260; i++) {
          const p = { x: x + (w.x - x) * (i + 0.5) / n, z: z + (w.z - z) * (i + 0.5) / n };
          if (inDeepSnow(p)) A.deep += d / n; else if (!A.deep && !inSnow(p)) A.bare += d / n;
          A.len += d / n;
        }
        x = w.x; z = w.z;
      }
      return A;
    }
// (the yard shelter is a roof on posts, open at both ends: he walks through)
function gearRoof(p) { return snowUnderRoof(p) && !(Math.abs(p.x - CHORE_SHELTER.x) < 1.6 && Math.abs(p.z - CHORE_SHELTER.z) < 1.7); }
// The place `d` u further along his way (not the way he faces: turned to his own door as he did them up, he took them off again)
function gearAlong(d) {
      let x = state.botPos.x, z = state.botPos.z;
      for (const w of currentPath) {
        const l = Math.hypot(w.x - x, w.z - z);
        if (l >= d && l > 0) return { x: x + (w.x - x) * d / l, z: z + (w.z - z) * d / l };
        d -= l; x = w.x; z = w.z;
      }
      return { x, z };
    }
function gearDoorAhead() {
      const p = state.botPos, goal = walkGoalFor(state.targetPos), left = Math.hypot(goal.x - p.x, goal.z - p.z), at = gearAlong(1.1);
      if (gearRoof(at) && (gearRoof(goal) || (!gearRoof(p) && gearRoof(gearAlong(4.5))))) return at;
      if (left > GEAR_NEAR_DOOR) return null;
      // (to a vehicle parked by a wall: they go along with him, snowGearAboard)
      if ((state.vehicles || []).some(v => Math.hypot(v.x - goal.x, v.z - goal.z) < 6 && (b => Math.hypot(b.x - goal.x, b.z - goal.z) < 0.6)(boardingSpot(v)))) return null;
      for (const [dx, dz] of [[0, 0], [1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8]]) if (gearRoof({ x: goal.x + dx, z: goal.z + dz })) return goal;
      return null;
    }
// On his way to the vehicle he has just taken them off for
function gearBoarding() {
      const v = gearRun.aboard && (state.vehicles || []).find(q => q.id === gearRun.aboard);
      if (v && !state.riding && Math.hypot(v.x - state.targetPos.x, v.z - state.targetPos.z) < 12 && Math.hypot(v.x - state.botPos.x, v.z - state.botPos.z) < 30) return true;
      gearRun.aboard = null;
      return false;
    }
function gearWatch() {
      if (gearRun.aboard && !gearRun.on && gearBoarding()) return;
      if (gearRun.on || !state.snowGear || state.riding || !state.isWalking || state.isSkating || gearIndoors() || !Object.keys(gearParts).length) return;
      if (currentPathKey !== gearRun.way) { gearRun.way = currentPathKey; gearRun.wayAt = performance.now(); }
      if ((typeof interiorVisitNow !== 'undefined' && interiorVisitNow) || snowGearInHouse(state.botPos)) return;   // (he comes out first)
      const S = state.snowGear, worn = gearWorn(), slung = gearCarried(), has = worn || slung;
      if (has && gearHandsFree()) {
        const door = gearDoorAhead();
        if (door) { gearRun.shut = `${state.targetPos.x},${state.targetPos.z}`; gearOff(has, 'stand', gearWallSpot(door)); return; }
      }
      // (across his back to the edge of the snow, where he puts them on)
      const key = `${currentPathKey}|${has}|${slung ? Math.round(state.botPos.x) + ',' + Math.round(state.botPos.z) : ''}`;
      if (key === gearRun.key || !currentPath.length || (!has && performance.now() - gearRun.wayAt < GEAR_SETTLED)) return;
      gearRun.key = key;
      if (!gearHandsFree()) return;
      const A = gearAhead();
      if (worn) { if (A.bare > GEAR_BARE_FAR) gearOff(worn, 'back'); return; }
      if (A.deep < GEAR_WORTH || gearRun.shut === `${state.targetPos.x},${state.targetPos.z}`) return;
      gearRun.shut = null;
      const face = keloMotion.heading;
      if (slung) { if (A.bare < 2.5) gearOn(slung, face); return; }
      let pick = null;
      for (const kind of Object.keys(S)) {
        const g = S[kind], at = !gearParts[kind] ? null : g.at === 'veh' ? (state.vehicles || []).find(v => v.id === g.veh) : g.at === 'stand' || g.at === 'ground' ? g : null;
        if (!at) continue;
        // worth it when fetching them and walking on them takes less than wading there (a third of his pace), putting on and off counted
        const goal = state.targetPos, there = Math.hypot(at.x - state.botPos.x, at.z - state.botPos.z) * 1.4, on = Math.hypot(goal.x - at.x, goal.z - at.z) * 1.2;
        if (there > GEAR_FETCH * 1.4) continue;                                  // (not all the way back for them)
        const cost = there + on / Math.min(1, SNOW_GEAR[kind].pace) + 14, wade = A.deep / 0.28 + A.len - A.deep;
        if (cost < wade && (!pick || cost < pick.cost)) pick = { kind, cost };
      }
      if (!pick) return;
      const to = `${state.targetPos.x},${state.targetPos.z}`;
      gearOn(pick.kind, face, A.bare > SNOW_GEAR[pick.kind].bare).then(ok => { if (!ok) gearRun.shut = to; });   // (could not get to them: on without, this walk)
    }

function buildSnowGear() {
      buildingModelFile('../items/snow-gear.glb').then(t => {
        if (!t) return;
        for (const [kind, G] of Object.entries(SNOW_GEAR)) {
          gearParts[kind] = [...G.parts, ...(G.poles || [])].map(n => {
            const o = t.getObjectByName(n).clone();
            o.name = 'snowGear-' + n; o.traverse(q => { q.userData.pushedOver = true; });   // (his own gear is nothing that stops what he drives: the low-loader stood held by the snowshoes on his feet, BUG-572)
            o.scale.setScalar(GEAR_U); o.userData.gearHalf = G.tail * 0.8; o.visible = false;
            o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
            if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(o);
            scene.add(o);
            return o;
          });
        }
        // (loaded in the middle of it: what was in his hands goes on his back; loaded indoors: by his door)
        const S = gearPlaces();
        for (const k of Object.keys(S)) {
          if (S[k].at === 'hands') S[k].at = 'back';
          if ((S[k].at === 'back' || S[k].at === 'feet') && !state.riding && snowGearInHouse(state.botPos)) S[k] = { at: 'stand', ...gearHomeSpot() };
        }
      });
      keloEveryFrame(gearFrame);
      perfEvery(100, gearWatch);
      perfEvery(2000, () => {
        if (gearRun.on) return;
        const S = gearPlaces();
        if (!keloIsFree() || !gearHandsFree() || state.riding || gearIndoors()) return;
        // just unpacked, he carries them home to the wall by his door; and once the snow is gone, a pair left elsewhere too
        const kind = Object.keys(S).find(k => gearParts[k] && (S[k].at === 'new' || (currentSeason() !== 'Winter' && !gearAtHome(S[k]))));
        if (kind) doWhenFree(gearBringHome, { key: 'snow-gear' });
      });
    }
function gearAtHome(g) { const h = gearHomeSpot(); return g.at === 'stand' && Math.hypot(g.x - h.x, g.z - h.z) < 0.6; }
async function gearBringHome() {
      const S = gearPlaces(), kind = Object.keys(S).find(k => gearParts[k] && (S[k].at === 'new' || !gearAtHome(S[k])));
      if (!kind || !keloIsFree() || state.riding || gearIndoors() || gearRun.on) return;
      const g = S[kind], v = g.at === 'veh' && state.vehicles.find(q => q.id === g.veh), p = v || g;
      state.isBusy = true;
      try {
        // (out of the parcel: up from the ground in front of him, as he takes up anything he unpacks)
        if (g.at === 'new') {
          const ry = keloGroup.rotation.y, q = { x: state.botPos.x + Math.sin(ry) * GEAR_STEP, z: state.botPos.z + Math.cos(ry) * GEAR_STEP };
          Object.assign(g, { ...q, y: keloFloorAt(q.x, q.z), ry: ry + Math.PI, at: 'ground', still: false });
        } else if (Number.isFinite(p.x) && Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z) > 6) {
          state.targetPos = { x: p.x + Math.sin(g.ry || 0) * 2, z: p.z + Math.cos(g.ry || 0) * 2 };
          if ((await waitForArrival(120000)) === false) return;
        }
        if (g.at === 'stand' || g.at === 'ground' || g.at === 'veh') await gearDoing('Taking them home', async () => {
          if (!(await gearTake(kind))) return false;
          await gearMove(kind, 'back', 900);
          return true;
        });
        if (g.at !== 'back' && g.at !== 'feet') return;
        const f = gearFrontSpot(gearHomeSpot());
        state.targetPos = f;
        if (await waitForArrival(120000) && g.at !== 'stand') await gearOff(kind, 'stand', { ...gearHomeSpot(), home: true });
      } finally { state.isBusy = false; }
    }
if (typeof window !== 'undefined') window.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { buildSnowGear(); } catch (e) { console.warn('snow gear init', e); } }, 1000));
