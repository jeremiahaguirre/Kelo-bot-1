// Kelo-bot-1 — js/snowgear.js
// Loaded after js/leathergloves.js. His snowshoes and his cross-country skis are things he puts on and takes off
// (BUG-210): owning them alone does nothing. At home they stand against the wall by his front door. When deep snow lies
// on his way he takes them, lays them down, steps on, bends and does up one binding, then the other. Before a door he
// undoes them and stands them against the wall beside it; at a vehicle they go along on it; on a bike, or over a long
// bare stretch, across his back.
//
// state.snowGear = { snowshoes: { at, x, y, z, ry, veh }, skis: {...} }: at 'stand' (against a wall or stuck in the
// snow), 'ground', 'hands', 'feet', 'back', 'veh' or 'new' (just out of its parcel). A game from before has none: his stand
// by his own door.
const GEAR_U = 1.6;
const SNOW_GEAR = {
  snowshoes: { re: /snow ?shoes?/i, parts: ['shoe_L', 'shoe_R'], tail: 0.436 * GEAR_U, side: 0.21, hard: 0.02, deep: 0.02, pace: 0.8 },
  skis: { re: /\bskis?\b(?!.*(goggle|boot|jacket|wax|mask|helmet))/i, parts: ['ski_L', 'ski_R'], poles: ['pole_L', 'pole_R'], tail: 0.985 * GEAR_U, side: 0.13, hard: 0.058, deep: 0.04, pace: 1.15 }
};
const GEAR_HOME = { x: -1.62, out: 0.1 };          // beside his own front door, on the porch (house-local)
const GEAR_NEAR_DOOR = 2.6, GEAR_BARE_FAR = 26, GEAR_WORTH = 6;   // u: how near a door he stops; bare ground worth taking them off for; deep snow worth putting them on for
const gearParts = {};                               // kind -> [Object3D left, right, (poles)]
const gearRun = { on: false, mine: null, outer: null, rise: 0, key: '', move: null, shut: null, off: false, was: 0 };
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
const _gYax = new THREE.Vector3(0, 1, 0);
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
        m.localToWorld(P.set(o.x, o.y + (o.flat ? 0.03 : s * G.side), o.z + (o.flat ? s * G.side : 0)));
        m.getWorldQuaternion(Q);
        _gTurn.setFromEuler(_gE.set(o.flat ? 0 : o.z < 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0)); Q.multiply(_gTurn);
        return Q.multiply(_gTurn.setFromAxisAngle(_gYax, Math.PI / 2));
      }
      // in his hands in front of him, or slung across his back
      const back = at === 'back', x = back ? s * 0.09 : s * 0.24, y = back ? 1.75 + (kind === 'skis' ? 0.35 : 0) : 1.35 + (kind === 'skis' ? 0.25 : 0), z = back ? -0.42 : 0.62;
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
const gearGrip = { l: new THREE.Vector3(), r: new THREE.Vector3() };
function gearHandsOn(kind, one = null) {
      const list = gearParts[kind];
      setKeloReach(() => {
        const a = list[one == null ? 1 : one].position, b = list[one == null ? 0 : one].position;
        gearGrip.l.copy(a); gearGrip.r.copy(b);
        if (one != null) { const ry = keloGroup.rotation.y; gearGrip.l.x -= Math.cos(ry) * 0.08; gearGrip.l.z += Math.sin(ry) * 0.08; gearGrip.r.x += Math.cos(ry) * 0.08; gearGrip.r.z -= Math.sin(ry) * 0.08; gearGrip.l.y += 0.1; gearGrip.r.y += 0.1; }
        return gearGrip;
      }, 60000);
      keloReach.walk = true;
    }
function gearHandsOff() { clearKeloReach(); keloReach.walk = false; }
// His walk belongs to him while he sees to them: whoever sent him somewhere waits, and gets his way back after
function gearHold() {
      if (state.targetPos !== gearRun.mine) { gearRun.outer = state.targetPos; state.targetPos = gearRun.mine; }
    }
async function gearWalk(x, z, face = null, tol = 0.2, ms = 45000) {
      gearRun.mine = state.targetPos = { x, z };
      let still = 0, lx = NaN, lz = NaN;
      for (const t0 = Date.now(); Date.now() - t0 < ms && still < 60;) {
        gearHold();
        if (Math.hypot(state.botPos.x - x, state.botPos.z - z) < tol) break;
        still = Math.hypot(lx - state.botPos.x, lz - state.botPos.z) < 0.005 ? still + 1 : 0; lx = state.botPos.x; lz = state.botPos.z;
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
async function gearUp() { await sleep(120); for (let i = 0; i < 50 && keloClipHolds(); i++) await sleep(50); }
async function gearDoing(title, fn) {
      if (gearRun.on) return false;
      const was = { t: state.moodTitle, p: state.microPose };
      gearRun.on = true; gearRun.outer = state.targetPos;
      gearRun.mine = state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      state.moodTitle = title;
      let ok = false;
      try { ok = await fn(); } catch (e) { console.warn('snow gear', e); } finally {
        gearHandsOff();
        gearRun.move = null; gearRun.off = false;
        state.microPose = was.p === 'strap_low' ? 'normal' : was.p;
        if (state.moodTitle === title) state.moodTitle = was.t;
        if (state.targetPos === gearRun.mine && gearRun.outer) state.targetPos = gearRun.outer;
        gearRun.on = false; gearRun.outer = gearRun.mine = null; gearRun.key = '';
        savePersistentBrainState();
      }
      return ok;
    }
// Both his hands free?
function gearHandsFree() { return !(typeof carriedObject !== 'undefined' && carriedObject) && !(typeof keloReach !== 'undefined' && keloReach.fn) && !(typeof pushHeld !== 'undefined' && pushHeld); }
function gearFrontSpot(g, far = 0.8) { return { x: g.x + Math.sin(g.ry) * far, z: g.z + Math.cos(g.ry) * far }; }
// Take them from where they are, into his hands
async function gearTake(kind) {
      const g = state.snowGear[kind];
      if (g.at === 'stand') { const s = gearFrontSpot(g); if (!(await gearWalk(s.x, s.z, g.ry + Math.PI))) return false; }
      else if (g.at === 'veh') {
        const o = gearParts[kind][0].position, a = Math.atan2(o.x - state.botPos.x, o.z - state.botPos.z);
        if (Math.hypot(o.x - state.botPos.x, o.z - state.botPos.z) > 1.1 && !(await gearWalk(o.x - Math.sin(a) * 0.8, o.z - Math.cos(a) * 0.8, a, 0.3))) return false;
        await gearFace(a);
      }
      gearHandsOn(kind);
      await sleep(450);
      await gearMove(kind, 'hands', 800);
      return true;
    }
async function gearOn(kind, face) {
      return gearDoing(kind === 'skis' ? 'Putting on his skis' : 'Putting on his snowshoes', async () => {
        const g = state.snowGear[kind];
        if (!(await gearTake(kind))) return false;
        // laid down in front of him where there is room to step on to them, the way he is going if he can
        const room = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.5, -2.5, Math.PI].find(a => {
          const x = state.botPos.x + Math.sin(face + a) * 0.75, z = state.botPos.z + Math.cos(face + a) * 0.75;
          return obstacleClearAt(x, z, KELO_RADIUS + 0.12) && Math.abs(keloFloorAt(x, z) - keloFloorAt(state.botPos.x, state.botPos.z)) < 0.15;   // (not on to the porch or a step)
        });
        face += room || 0;
        await gearFace(face);
        const p = { x: state.botPos.x + Math.sin(face) * 0.75, z: state.botPos.z + Math.cos(face) * 0.75 };
        Object.assign(g, { x: p.x, z: p.z, y: keloFloorAt(p.x, p.z), ry: face });
        state.microPose = 'strap_low';
        await gearMove(kind, 'ground', 900);
        gearHandsOff();
        state.microPose = 'normal';
        await gearUp();
        await gearWalk(p.x, p.z, face, 0.17, 6000);
        state.microPose = 'strap_low';
        for (const i of [0, 1]) {
          gearHandsOn(kind, i);
          await sleep(500);
          await sleep(900);
        }
        state.microPose = 'normal';
        gearHandsOff();
        await gearUp();
        await gearMove(kind, 'feet', 250);
        return true;
      });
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
          state.microPose = 'strap_low';
          await sleep(500);
          for (const i of [0, 1]) { gearHandsOn(kind, i); await sleep(1000); }
          state.microPose = 'normal'; gearHandsOff();
          await gearUp();
          // a step off them, round, and up into his hands
          const b = { x: g.x + Math.sin(ry) * 0.95, z: g.z + Math.cos(ry) * 0.95 }, c = obstacleClearAt(b.x, b.z, KELO_RADIUS) ? b : { x: g.x - Math.sin(ry) * 0.95, z: g.z - Math.cos(ry) * 0.95 };
          if (!(await gearWalk(c.x, c.z, Math.atan2(g.x - c.x, g.z - c.z), 0.25, 6000))) { /* (from where he is, then) */ }
          await gearFace(Math.atan2(g.x - state.botPos.x, g.z - state.botPos.z));
          state.microPose = 'strap_low';
          gearHandsOn(kind);
          await sleep(500);
          state.microPose = 'normal';
          await gearMove(kind, 'hands', 800);
        } else if (g.at === 'back' && to !== 'back') { gearHandsOn(kind); await sleep(300); await gearMove(kind, 'hands', 800); }
        if (to === 'back') { await gearMove(kind, 'back', 900); gearHandsOff(); return true; }
        if (to === 'veh') {
          g.veh = v.id; g.on = gearVehSpot(kind, v);
          if (!g.on) { delete g.veh; delete g.on; await gearMove(kind, 'back', 900); return true; }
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
function gearWallSpot(p) {
      if (Math.abs(p.x - HOUSE.x) < 3.5 && Math.abs(p.z - (HOUSE.z + HOUSE.d / 2)) < 3.5 || snowGearInHouse(p)) return { ...gearHomeSpot(), home: true };
      let best = null;
      for (const o of worldObstacles) {
        if (o.hw === undefined || Math.max(o.hw, o.hd) < 1 || obstacleProbe(o, p.x, p.z).d > 3.2) continue;
        const a = o.rotY || o.rot || 0, c = Math.cos(a), s = Math.sin(a);
        for (const [nx, nz, half, wide] of [[1, 0, o.hw, o.hd], [-1, 0, o.hw, o.hd], [0, 1, o.hd, o.hw], [0, -1, o.hd, o.hw]]) {
          for (let k = -wide + 0.4; k <= wide - 0.4; k += 0.4) {
            const lx = nx * (half + 0.09) + (nx ? 0 : k), lz = nz * (half + 0.09) + (nz ? 0 : k), x = o.x + lx * c + lz * s, z = o.z - lx * s + lz * c;
            const d = Math.hypot(x - p.x, z - p.z);
            if (d < 1.35 || d > 4.5 || (best && d >= best.d)) continue;
            const ry = Math.atan2(nx * c + nz * s, -nx * s + nz * c), f = gearFrontSpot({ x, z, ry });
            if (obstacleClearAt(f.x, f.z, KELO_RADIUS) && !snowUnderRoof(f)) best = { x, z, ry, d };
          }
        }
      }
      return best;
    }
function snowGearInHouse(p) { return Math.abs(p.x - HOUSE.x) < HOUSE.w / 2 && Math.abs(p.z - HOUSE.z) < HOUSE.d / 2; }
// On a vehicle: along its side behind his door, or in a pickup's bed. null: across his back (a bike, a scooter, a snowmobile)
function gearVehSpot(kind, v) {
      const m = vehicleMeshes[v.id];
      if (!m || /bike|bicycle|scooter|snowmobile|motorcycle/i.test(`${v.kind} ${v.name}`)) return null;
      m.updateMatrixWorld(true);
      const seat = m.userData.seat || { x: 0, z: 0 }, side = m.worldToLocal(_gP.set(state.botPos.x, 1, state.botPos.z)).z < 0 ? -1 : 1, ray = new THREE.Raycaster(), y0 = m.position.y;
      for (const x of [seat.x - 1.6, seat.x - 1.1, seat.x - 2.2, seat.x]) for (const h of [1.5, 1.2, 1.8]) {
        const from = m.localToWorld(new THREE.Vector3(x, 0, side * 5)), to = m.localToWorld(new THREE.Vector3(x, 0, 0));
        from.y = to.y = y0 + h;
        ray.set(from, to.sub(from).normalize()); ray.far = 5;
        const hit = ray.intersectObject(m, true).find(q => keloIkShown(q.object));
        if (hit) { const q = m.worldToLocal(hit.point.clone()); return { x: q.x, y: q.y, z: q.z + side * 0.05 }; }
      }
      return null;
    }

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
function gearDoorAhead() {
      const h = keloMotion.heading, p = state.botPos, goal = walkGoalFor(state.targetPos), left = Math.hypot(goal.x - p.x, goal.z - p.z);
      const on = d => ({ x: p.x + Math.sin(h) * d, z: p.z + Math.cos(h) * d }), at = on(1.1);
      if (gearRoof(at) && (gearRoof(goal) || gearRoof(on(4.5)))) return at;
      if (left > GEAR_NEAR_DOOR) return null;
      for (const [dx, dz] of [[0, 0], [1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8]]) if (gearRoof({ x: goal.x + dx, z: goal.z + dz })) return goal;
      return null;
    }
function gearVehicleAhead() {
      const t = state.targetPos;
      if (Math.hypot(t.x - state.botPos.x, t.z - state.botPos.z) > GEAR_NEAR_DOOR) return null;
      return (state.vehicles || []).find(v => Math.hypot(v.x - t.x, v.z - t.z) < 6 && (b => Math.hypot(b.x - t.x, b.z - t.z) < 0.6)(boardingSpot(v))) || null;
    }
function gearWatch() {
      if (gearRun.on || !state.snowGear || state.riding || !state.isWalking || state.isSkating || (typeof indoorTrip !== 'undefined' && indoorTrip.active) || !Object.keys(gearParts).length) return;
      const S = state.snowGear, worn = gearWorn(), slung = gearCarried(), has = worn || slung;
      if (has && gearHandsFree()) {
        const v = gearVehicleAhead();
        if (v) { if (worn || gearVehSpot(has, v)) gearOff(has, 'veh', null, v); return; }
        const door = gearDoorAhead();
        if (door) { gearRun.shut = `${state.targetPos.x},${state.targetPos.z}`; gearOff(has, 'stand', gearWallSpot(door)); return; }
      }
      const key = `${currentPathKey}|${has}`;
      if (key === gearRun.key || !currentPath.length) return;
      gearRun.key = key;
      if (!gearHandsFree()) return;
      const A = gearAhead();
      if (worn) { if (A.bare > GEAR_BARE_FAR) gearOff(worn, 'back'); return; }
      if (A.deep < GEAR_WORTH || gearRun.shut === `${state.targetPos.x},${state.targetPos.z}`) return;
      gearRun.shut = null;
      const face = keloMotion.heading;
      if (slung) { gearOn(slung, face); return; }
      let pick = null;
      for (const kind of Object.keys(S)) {
        const g = S[kind], at = !gearParts[kind] ? null : g.at === 'veh' ? (state.vehicles || []).find(v => v.id === g.veh) : g.at === 'stand' || g.at === 'ground' ? g : null;
        if (!at) continue;
        // worth it when fetching them and walking on them takes less than wading there (a third of his pace), putting on and off counted
        const goal = state.targetPos, there = Math.hypot(at.x - state.botPos.x, at.z - state.botPos.z) * 1.4, on = Math.hypot(goal.x - at.x, goal.z - at.z) * 1.2;
        const cost = there + on / Math.min(1, SNOW_GEAR[kind].pace) + 14, wade = A.deep / 0.28 + A.len - A.deep;
        if (kind === 'skis' && A.deep < A.len * 0.7) continue;                // (skis are for snow nearly all the way)
        if (cost < wade && (!pick || cost < pick.cost)) pick = { kind, cost };
      }
      if (pick) gearOn(pick.kind, face);
    }

// Something took him off his feet with them still on (a trip that starts where he stands): off first, where he is
async function snowGearOffFirst() {
      for (let i = 0; i < 400 && gearRun.on; i++) await sleep(50);
      const has = gearWorn() || gearCarried();
      if (has && !(typeof indoorTrip !== 'undefined' && indoorTrip.active)) await gearOff(has, 'stand', gearWallSpot(state.botPos));
    }

function buildSnowGear() {
      buildingModelFile('../items/snow-gear.glb').then(t => {
        if (!t) return;
        for (const [kind, G] of Object.entries(SNOW_GEAR)) {
          gearParts[kind] = [...G.parts, ...(G.poles || [])].map(n => {
            const o = t.getObjectByName(n).clone();
            o.name = 'snowGear-' + n; o.scale.setScalar(GEAR_U); o.visible = false;
            o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
            if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(o);
            scene.add(o);
            return o;
          });
        }
        // (loaded in the middle of it: what lay on the ground or was in his hands goes on his back)
        const S = gearPlaces();
        for (const k of Object.keys(S)) if (S[k].at === 'hands') S[k].at = 'back';
      });
      keloEveryFrame(gearFrame);
      perfEvery(100, gearWatch);
      perfEvery(2000, () => {
        if (gearRun.on) return;
        const S = gearPlaces(), kind = Object.keys(S).find(k => S[k].at === 'new');
        // just unpacked: he carries them home to the wall by his door
        if (kind && gearParts[kind] && keloIsFree() && gearHandsFree() && !state.riding && !(typeof indoorTrip !== 'undefined' && indoorTrip.active)) { S[kind].at = 'hands'; gearRun.key = ''; doWhenFree(gearBringHome, { key: 'snow-gear' }); }
      });
    }
async function gearBringHome() {
      const kind = gearCarried();
      if (kind) await gearOff(kind, 'stand', { ...gearHomeSpot(), home: true });
    }
if (typeof window !== 'undefined') window.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { buildSnowGear(); } catch (e) { console.warn('snow gear init', e); } }, 1000));
