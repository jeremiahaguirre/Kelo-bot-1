// Kelo-bot-1 — js/blasting.js
// Loaded after earthworks.js. Blasting rock to open a way for a new road, and new road jobs that find a line:
//   - Dynamite is a road-works supply ("A case of 50 sticks of dynamite with blasting caps"), stored on his
//     shelves like the others and asked for at the Post Office when a road needs it.
//   - blastRock(at): the safe procedure. Never within BLAST_KEEP_BUILDINGS of a building or town, or with a
//     person near; machines are driven out past BLAST_MACHINE_DIST first. He carries the charge from the
//     Storehouse, kneels at the rock face, sets it, walks back to a firing point as far as BLAST_SAFE_DIST
//     (never closer than BLAST_MIN_SAFE; the way he came when he can), calls the warning, blasts (a flash, a dust cloud,
//     flying rock), waits for the dust, walks back to look. The rock really goes: the ground is cut down
//     to the road's line across the blast (js/earthworks.js layer) and the broken rock lies beside it as
//     rubble; a 'blast' world edit keeps the record (saved; old saves have none).
//   - New road jobs (REVIEW #1: almost no line was ever found, trees blocked two in three): a line may now
//     pass trees, which the dozer fells and grubs in the clearing step (each one a saved 'chop'), and short
//     rocky stretches, which are blasted before the dozer clears. Never through buildings, town, water,
//     other roads or off-limits ground.

// Distances, in world units (the home map is 1.6 units a metre, SITE.unitsPerMetre). Real surface blasting
// clears people from a blast area of at least a few hundred metres and the blaster fires from well back; the
// whole valley here is only about 90 x 110 m, so these are as far as the map allows:
// - He retreats as far as he can reach up to 150 m (BLAST_SAFE_DIST, 240 units), trying the way he came first
//   and then every other direction, stepping down to the nearest he will accept, 60 m (BLAST_MIN_SAFE, 96
//   units). Anywhere he cannot get 60 m back is not blasted. Nobody may be inside the distance he fires from.
// - Machines are driven out to at least 50 m (BLAST_MACHINE_DIST, 80 units) before the charge goes in; one he
//   cannot move (broken down, a boat, a helicopter) stops the blast.
// - No charge within 50 m of a building (BLAST_KEEP_BUILDINGS, 80 units), or of town.
// The quarry face (measured: the office 82 units and the magazine 88 units from the first face, the face moving
// away from them as the quarry grows) and road lines out in the foothills stay usable; a road line near
// buildings or town is refused when the line is planned (blastRouteCheck).
const BLAST_SAFE_DIST = 240;          // 150 m: as far back as he goes, when the ground lets him
const BLAST_MIN_SAFE = 96;            // 60 m: never fired from closer than this
const BLAST_MACHINE_DIST = 80;        // 50 m: machines moved at least this far from the charge
const BLAST_KEEP_BUILDINGS = 80;      // 50 m: no charge closer than this to a building or to town
const BLAST_KEEP_PLANT = 32;          // 20 m: no charge closer than this to the quarry's crusher and screens
// What counts as a building for BLAST_KEEP_BUILDINGS: anything people go into or that holds explosives. The town
// buildings and the Storehouse and museum (`building`), the Workshop, garage hall and hangar (`workshop`), the
// concrete and asphalt plants (`plant`), his home (HOUSE, js/house.js), and the quarry's office and explosives
// magazine. The Machine Park is a parking yard, not a building: the machines on it are moved out of the blast
// first, or the blast is refused (BLAST_MACHINE_DIST). The quarry's crusher and screens are plant made to stand
// at the face, as at a real quarry: the shot is designed to throw the rock forward off the face, not back at
// them, so they keep only BLAST_KEEP_PLANT (the crusher is 26 m from the first face).
function blastBuildingObstacle(o) {
      return !!(o && (o.building || o.workshop || o.plant || (o.quarry && (o.part === 'office' || o.part === 'explosives magazine'))));
    }
const BLAST_RETREAT_STEPS = [240, 200, 160, 128, 96];
const BLAST_NO_TARGET = { x: 1e6, z: 1e6 };   // (pointBlocked ignores an obstacle that holds its target: none here)
const BLAST_ROCK_GRADE = 0.55;       // ground steeper than this on a road line is rock to blast
if (typeof RW_SUPPLIES !== 'undefined' && !RW_SUPPLIES.dynamite) {
  RW_SUPPLIES.dynamite = { label: 'dynamite', ask: 'A case of 50 sticks of dynamite with blasting caps', re: /dynamite|blasting caps/i, unit: 'sticks', per: 50,
    need: j => (j.blasts && j.blasts.length ? j.blasts.length * 12 : 0) };
}

// --- Is it safe to blast here? -------------------------------------------------------------------------
function blastSafeAt(p) {
      if (typeof worldObstacles !== 'undefined' && worldObstacles.some(o => blastBuildingObstacle(o) && obstacleProbe(o, p.x, p.z).d < BLAST_KEEP_BUILDINGS)) return 'too close to a building';
      if (typeof HOUSE !== 'undefined' && Math.max(0, Math.hypot(HOUSE.x - p.x, HOUSE.z - p.z) - Math.hypot(HOUSE.w, HOUSE.d) / 2) < BLAST_KEEP_BUILDINGS) return 'too close to my home';
      if (typeof worldObstacles !== 'undefined' && worldObstacles.some(o => o.quarry && (o.part === 'crusher' || o.part === 'screens') && obstacleProbe(o, p.x, p.z).d < BLAST_KEEP_PLANT)) return 'too close to the crusher and screens';
      const K = BLAST_KEEP_BUILDINGS;
      if (typeof TOWN !== 'undefined' && p.x > TOWN.minX - K && p.x < TOWN.maxX + K && p.z > TOWN.minZ - K && p.z < TOWN.maxZ + K) return 'too close to town';
      // (machines he can drive out of the way are moved before the charge goes in: blastClearMachines)
      const stuck = (state.vehicles || []).find(v => Math.hypot(v.x - p.x, v.z - p.z) < BLAST_MACHINE_DIST && !blastCanMove(v));
      if (stuck) return `the ${typeof plainItem === 'function' ? plainItem(stuck.name).toLowerCase() : stuck.name} is too close and cannot be moved`;
      if (blastPeopleWithin(p, BLAST_MIN_SAFE)) return 'someone is nearby';
      return null;
    }
function blastPeopleWithin(p, R) {
      return typeof ambPeople !== 'undefined' && ambPeople.some(q => q.route && Math.hypot(q.route[0][0] + (q.route[1][0] - q.route[0][0]) * q.u - p.x, q.route[0][1] + (q.route[1][1] - q.route[0][1]) * q.u - p.z) < R);
    }
// A machine he can drive clear: on land, not broken down
function blastCanMove(v) {
      const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
      return !!type && type.mode === 'land' && !v.broken && typeof driveVehicle === 'function';
    }
// Where he can stand to fire: dry, open ground he can get to, as far as he can up to BLAST_SAFE_DIST; the way
// he came first, then the other directions nearest to it
function blastStandOk(x, z) {
      if (z > 9.2) return false;                                            // the lake
      const H = getAnalyticalGroundHeight;
      if (H(x, z) < (typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18) + 0.1) return false;
      if (Math.abs(H(x + 1, z) - H(x - 1, z)) + Math.abs(H(x, z + 1) - H(x, z - 1)) > 2.4) return false;   // too steep to stand
      if (typeof pointBlocked === 'function' && pointBlocked(x, z, BLAST_NO_TARGET)) return false;
      return true;
    }
function blastRetreatSpot(at, from) {
      const back = Math.atan2(from.z - at.z, from.x - at.x);
      const dirs = [];
      for (let i = 0; i < 24; i++) { const off = Math.ceil(i / 2) * (Math.PI / 12) * (i % 2 ? 1 : -1); dirs.push(back + off); }
      for (const d of BLAST_RETREAT_STEPS) {
        for (const a of dirs) {
          const x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d;
          if (blastStandOk(x, z) && !blastPeopleWithin(at, d)) return { x, z, d };
        }
      }
      return null;
    }
// Every machine near the charge is driven out past BLAST_MACHINE_DIST, straight away from it. False if one
// could not be moved far enough.
async function blastClearMachines(at, waitAt = null) {
      for (const v of (state.vehicles || []).slice()) {
        if (Math.hypot(v.x - at.x, v.z - at.z) >= BLAST_MACHINE_DIST) continue;
        if (!blastCanMove(v)) return v;
        const a = Math.atan2(v.z - at.z, v.x - at.x) || 0;
        // (waitAt: where the job's own machines wait, js/quarry.js; there on its own tracks)
        let to = waitAt ? waitAt(v) : null;
        const own = to ? { ownPower: true } : {};
        for (let k = 0; k < 12 && !to; k++) {
          const b = a + Math.ceil(k / 2) * (Math.PI / 6) * (k % 2 ? 1 : -1), x = at.x + Math.cos(b) * (BLAST_MACHINE_DIST + 8), z = at.z + Math.sin(b) * (BLAST_MACHINE_DIST + 8);
          if (blastStandOk(x, z)) to = { x, z };
        }
        if (!to) return v;
        state.speechBubble = `Moving the ${typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name} back out of the blast area first.`;
        if (typeof renderAllUI === 'function') renderAllUI();
        await driveVehicle(v, to, 'Moving a machine clear of the blast', own);
        if (Math.hypot(v.x - at.x, v.z - at.z) < BLAST_MACHINE_DIST) return v;
      }
      return null;
    }

// --- The charge he carries and sets, and the blast itself ---------------------------------------------
function blastChargeModel() {
      const g = new THREE.Group();
      const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
      for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10), red); c.position.set((i % 3 - 1) * 0.072, 0.16, (Math.floor(i / 3) - 0.5) * 0.072); g.add(c); }
      const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 })); tape.position.y = 0.17; g.add(tape);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.7 })); cap.position.set(0, 0.35, 0); g.add(cap);
      g.userData.blastCharge = true;
      return g;
    }
// The version of the blasting rules a road job's shots were planned under (2: the distances from buildings, the
// crusher and the firing point of the blasting standard); an older plan is planned again
const BLAST_RULES_V = 2;
let blastFx = null;
// A blast's dust hangs for BLAST_DUST_S seconds, drifting with the wind and settling slowly; the flying rock
// lands and then sinks into the rubble over the last seconds
const BLAST_DUST_S = 24, BLAST_WIND = 6;   // (units a second of drift at full wind)
// (the flash's light, the fire, the dust and the rocks are made once and used again for every blast: thrown away each
// time, their shaders were made again at the next one, BUG-146. The count of lights is held by js/shaderwarm.js)
let blastKit = null;
function blastFxEnd() {
      if (!blastFx) return;
      scene.remove(blastFx.root);
      blastFx = null;
    }
// charges left set in a drill hole when he could not get back to take them out (LOW-7): taken out next time he is there
const blastLeftCharges = [];
function blastFxKit() {
      const low = Boolean(hvLow());
      if (blastKit && blastKit.low === low) return blastKit;
      blastFxEnd();
      if (blastKit) blastKit.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      const root = new THREE.Group(); root.userData.fx = 'blast'; root.userData.solidPass = 'dust and splinters in the air';
      // the flash
      const light = new THREE.PointLight(0xffb347, 60, 40, 2); light.position.y = 1.5; root.add(light);
      const fire = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffd18a, transparent: true, opacity: 0.9, depthWrite: false }));
      fire.position.y = 1; root.add(fire);
      // dust: a handful of soft spheres that grow and fade
      const dustMat = new THREE.MeshStandardMaterial({ color: 0x9c8b74, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false });
      const dustGeo = new THREE.SphereGeometry(1, 10, 8), puffs = [];
      for (let i = 0; i < (low ? 8 : 18); i++) { const m = new THREE.Mesh(dustGeo, i === 0 ? dustMat : dustMat.clone()); m.userData.v = new THREE.Vector3(); root.add(m); puffs.push(m); }
      // flying rock
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b6259, roughness: 0.95, flatShading: true }), rocks = [];
      for (let i = 0; i < (low ? 10 : 26); i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + Math.random() * 0.22, 0), rockMat); m.userData.v = new THREE.Vector3(); root.add(m); rocks.push(m); }
      return blastKit = { low, root, light, fire, puffs, rocks };
    }
// Its shaders ready before it goes off (called as he sets out with the charge)
function blastFxReady() {
      const K = blastFxKit();
      if (!blastFx && typeof shaderWarmModel === 'function') shaderWarmModel(K.root).catch(() => {});
    }
function blastEffect(p) {
      blastFxEnd();   // (a blast still settling when the next goes off)
      const { root, light, fire, puffs, rocks } = blastFxKit();
      root.position.set(p.x, getAnalyticalGroundHeight(p.x, p.z), p.z);
      light.intensity = 60;
      fire.scale.setScalar(1); fire.material.opacity = 0.9; fire.visible = true;
      for (const m of puffs) {
        const a = Math.random() * Math.PI * 2, r = Math.random() * 2;
        m.position.set(Math.cos(a) * r, 0.6 + Math.random(), Math.sin(a) * r);
        m.userData.v.set(Math.cos(a) * (1 + Math.random() * 2), 2 + Math.random() * 3, Math.sin(a) * (1 + Math.random() * 2));
        m.scale.setScalar(1); m.material.opacity = 0.75;
      }
      for (const m of rocks) {
        m.position.set((Math.random() - 0.5) * 2, 0.8, (Math.random() - 0.5) * 2);
        const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 7;
        m.userData.v.set(Math.cos(a) * s, 6 + Math.random() * 8, Math.sin(a) * s);
        m.userData.landed = undefined;
      }
      scene.add(root);
      blastFx = { root, light, fire, puffs, rocks, t: 0 };
      blastShakeStart(p);
    }
// The ground thump: the picture trembles for under a second, less the further away the camera is and not at all
// past BLAST_SHAKE_FAR. Only the picture is shifted (the lens's view offset, right before it is drawn): the camera
// itself never moves, so Follow, Explore and the walls it keeps off know nothing of it. Off with reduced motion.
const BLAST_SHAKE_S = 0.9, BLAST_SHAKE_FAR = 200, BLAST_SHAKE_MAX = 0.012;   // (the most: 1.2% of the picture's height)
const blastShake = { t: -1, amp: 0 };
function blastShakeStart(p) {
      if (typeof camera === 'undefined' || !camera || !camera.isPerspectiveCamera) return;
      if (typeof window !== 'undefined' && window.keloReducedMotion) return;
      const near = Math.max(0, 1 - Math.hypot(camera.position.x - p.x, camera.position.z - p.z) / BLAST_SHAKE_FAR);
      if (near > 0) { blastShake.t = 0; blastShake.amp = BLAST_SHAKE_MAX * near; }
    }
// How far the picture is off at time t: { x, y } shares of its height (starts and ends at 0)
const blastShakeOut = { x: 0, y: 0 };
function blastShakeAt(t, amp) {
      const k = Math.max(0, 1 - t / BLAST_SHAKE_S), a = amp * k * k;
      blastShakeOut.x = 0.6 * a * Math.sin(t * 61);
      blastShakeOut.y = a * Math.sin(t * 47);
      return blastShakeOut;
    }
function blastShakeFrame(dt) {
      if (blastShake.t < 0) return;
      blastShake.t += dt;
      if (blastShake.t >= BLAST_SHAKE_S) { blastShake.t = -1; camera.clearViewOffset(); return; }
      const s = blastShakeAt(blastShake.t, blastShake.amp), h = 1000, w = h * camera.aspect;
      camera.setViewOffset(w, h, s.x * h, s.y * h, w, h);
    }
let blastLastNow = 0;
function blastFrame(now) {
      const dt = blastLastNow ? Math.min(0.1, (now - blastLastNow) / 1000) : 1 / 60;
      blastLastNow = now;
      blastShakeFrame(dt);
      const F = blastFx;
      if (!F) return;
      F.t += dt;
      F.light.intensity = Math.max(0, 60 * (1 - F.t / 0.5));
      F.fire.scale.setScalar(1 + F.t * 9); F.fire.material.opacity = Math.max(0, 0.9 - F.t * 2.2); F.fire.visible = F.fire.material.opacity > 0.01;
      // dust: the burst slows by drag (the same per second at any frame rate), then drifts with the wind,
      // spreads, and settles back slowly as it thins out
      const drag = Math.exp(-2.4 * dt), w = typeof windShown !== 'undefined' && windShown ? windShown : null, ws = w ? (w.s || 0) * BLAST_WIND : 0;
      const wx = w ? Math.cos(w.angle || 0) * ws : 0, wz = w ? Math.sin(w.angle || 0) * ws : 0, blow = Math.min(1, F.t / 4);
      const fade = Math.min(1, F.t / 3) * Math.max(0, 1 - F.t / BLAST_DUST_S);
      for (let i = 0; i < F.puffs.length; i++) {
        const m = F.puffs[i], v = m.userData.v;
        v.multiplyScalar(drag);
        v.y -= 0.05 * dt;   // (settling)
        m.position.x += (v.x + wx * blow) * dt;
        m.position.y = Math.max(0.5, m.position.y + v.y * dt);
        m.position.z += (v.z + wz * blow) * dt;
        m.scale.setScalar(1 + Math.min(F.t, 10) * 0.8);
        m.material.opacity = 0.75 * (1 - 0.7 * fade) * Math.max(0, 1 - F.t / BLAST_DUST_S);
      }
      const sink = Math.max(0, F.t - (BLAST_DUST_S - 6)) / 6;
      F.rocks.forEach(m => {
        if (m.userData.landed !== undefined) { if (sink) m.position.y = m.userData.landed - sink * 0.6; return; }
        m.userData.v.y -= 22 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 6; m.rotation.z += dt * 5;
        const gy = getAnalyticalGroundHeight(F.root.position.x + m.position.x, F.root.position.z + m.position.z) - F.root.position.y;
        if (m.position.y < gy + 0.1) { m.position.y = gy + 0.1; m.userData.landed = m.position.y; }
      });
      if (F.t > BLAST_DUST_S) blastFxEnd();
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(blastFrame);

// --- The procedure -----------------------------------------------------------------------------------
// at: { x, z } the rock face; level: the height to cut down to (default: the ground round it); r: how wide
function blastWait(ms) { return new Promise(r => setTimeout(r, ms)); }
const BLAST_SET_AHEAD = 0.8;   // units before him: where he sets the charge down
// The valley's own ground there too (js/scene.js siteValleyMeshes): only the home ground was redrawn, and what he blew out of the quarry's face stood there still
function blastValleyRedraw(at, r) { if (typeof siteRefreshValley === 'function') siteRefreshValley({ minX: at.x - r - 4, maxX: at.x + r + 4, minZ: at.z - r - 4, maxZ: at.z + r + 4 }); }
async function blastRock(at, opts = {}) {
      const why = blastSafeAt(at);
      if (why) { state.speechBubble = `I won't blast there: ${why}.`; if (typeof renderAllUI === 'function') renderAllUI(); return { ok: false, why }; }
      const r = opts.r || 4.5;
      // opts.forQuarry: a quarry shift's shot. Its charge comes out of the quarry's own explosives box
      // (quarryConsumeExplosive, js/quarry.js), never out of the dynamite sent for the road works.
      const forQuarry = Boolean(opts.forQuarry);
      // 0. where he will fire from, and every machine moved out of the way before any charge comes out
      const retreat = blastRetreatSpot(at, { x: state.botPos.x, z: state.botPos.z });
      if (!retreat) { state.speechBubble = `I won't blast there: I can't get ${Math.round(BLAST_MIN_SAFE / 1.6)} m back from it.`; if (typeof renderAllUI === 'function') renderAllUI(); return { ok: false, why: 'no safe place to fire from' }; }
      const stuckMachine = await blastClearMachines(at, opts.waitAt);
      if (stuckMachine) { const n = typeof plainItem === 'function' ? plainItem(stuckMachine.name).toLowerCase() : stuckMachine.name; state.speechBubble = `I won't blast yet: I couldn't move the ${n} far enough back.`; if (typeof renderAllUI === 'function') renderAllUI(); return { ok: false, why: 'a machine is too close' }; }
      // 1. the charge from the Storehouse, carried in both hands
      state.moodEmoji = '🧨'; state.moodTitle = forQuarry ? 'Firing the quarry face' : 'Blasting rock for the road';
      state.speechBubble = 'One charge from the magazine. Carried steady, caps kept apart.';
      if (typeof renderAllUI === 'function') renderAllUI();
      const charge = blastChargeModel();
      blastFxReady();
      if (typeof setCarriedObject === 'function') setCarriedObject(charge, 0, { twoHands: true });
      // 2. to the rock face; kneel and set it
      const from = { x: state.botPos.x, z: state.botPos.z };
      // (opts.charge: a row of drilled holes, charged one by one, js/quarrydrill.js; opts.setAt: where the last of them is)
      const setAt = opts.setAt || at, row = opts.charge ? await opts.charge(charge) : null;
      if (!opts.charge) {
        state.targetPos = { x: at.x, z: at.z };
        if (typeof waitForDriveArrival === 'function') await waitForDriveArrival(600000, 40000); else await waitForArrival(240000);
      }
      // (the charge goes in only where he really is: a face he could not reach gets none)
      if (opts.charge ? !row : Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z) > 2) {
        // (he carries it back the way he came and only then puts it down: it never just vanishes)
        state.speechBubble = "I couldn't get to the rock face, so I'm carrying the charge back to the magazine.";
        if (typeof renderAllUI === 'function') renderAllUI();
        state.targetPos = { x: from.x, z: from.z }; await waitForArrival(240000);
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        if (Math.hypot(state.botPos.x - from.x, state.botPos.z - from.z) <= 2) state.speechBubble = 'Charge back in the magazine box, lid shut.';
        else state.speechBubble = 'Charge put down safe, caps apart. I will take it back to the magazine.';
        if (typeof renderAllUI === 'function') renderAllUI();
        return { ok: false, why: 'could not reach the face' };
      }
      // (a charge he once had to leave in this hole comes out first: he uses the new one)
      for (let i = blastLeftCharges.length - 1; i >= 0; i--) {
        const c = blastLeftCharges[i];
        if (Math.hypot(c.at.x - setAt.x, c.at.z - setAt.z) <= 3) { scene.remove(c.mesh); blastLeftCharges.splice(i, 1); }
      }
      state.speechBubble = 'Charge in the drill hole, cap in, wire run out.';
      if (!row && typeof keloDoing === 'function') keloDoing('kneelOver');   // (a clip there is, js/kelo-clips.js: 'kneel' as a pose played nothing, BUG-596)
      if (typeof renderAllUI === 'function') renderAllUI();
      // (out of his hands and down on the ground before him as he kneels: held on to, his chest went into it, and it was set where he stood)
      const set = row || blastChargeModel(), h = state.botRotY || 0, px = state.botPos.x + Math.sin(h) * BLAST_SET_AHEAD, pz = state.botPos.z + Math.cos(h) * BLAST_SET_AHEAD, py = getAnalyticalGroundHeight(px, pz);
      if (!row) {
        const hand = charge.parent && charge.getWorldPosition ? charge.getWorldPosition(new THREE.Vector3()) : null;
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        scene.add(set);
        for (let k = hand ? 0 : 1; ; k = Math.min(1, k + 0.05)) {
          const e = k * k * (3 - 2 * k);
          if (hand) set.position.set(hand.x + (px - hand.x) * Math.min(1, e * 1.6), hand.y + (py - hand.y) * e, hand.z + (pz - hand.z) * Math.min(1, e * 1.6)); else set.position.set(px, py, pz);
          if (k >= 1) break;
          await blastWait(45);
        }
      }
      await blastWait(1300);
      if (!row && typeof keloDoing === 'function') keloDoing(null);
      state.microPose = 'normal';
      // 3. back to where he fires from (the way he came when the ground allows), and the warning
      const dx = from.x - at.x, dz = from.z - at.z, L = Math.hypot(dx, dz) || 1;
      state.speechBubble = `Walking back ${Math.round(retreat.d / 1.6)} metres to the firing point. Nobody past the flags.`;
      state.targetPos = { x: retreat.x, z: retreat.z };
      if (typeof waitForDriveArrival === 'function') await waitForDriveArrival(600000, 40000); else await waitForArrival(240000);
      const away = Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z);
      if (away < Math.max(BLAST_MIN_SAFE, retreat.d * 0.85) || blastPeopleWithin(at, away)) {
        // (he walks back to the charge and takes it out again)
        state.speechBubble = 'I could not get far enough back, so I am taking the charge out again.';
        state.targetPos = { x: setAt.x, z: setAt.z }; await waitForArrival(240000);
        if (Math.hypot(state.botPos.x - setAt.x, state.botPos.z - setAt.z) > 2) {
          // he never got back to it: it stays in the hole (still there, flagged) until he can
          blastLeftCharges.push({ at: { x: setAt.x, z: setAt.z }, mesh: set });
          state.speechBubble = "I can't get back to the charge, so it stays in the hole, flagged, until I can take it out.";
          if (typeof renderAllUI === 'function') renderAllUI();
          return { ok: false, why: 'charge left in the hole' };
        }
        scene.remove(set);
        return { ok: false, why: 'not far enough back' };
      }
      state.speechBubble = 'Fire in the hole! Fire in the hole! Fire in the hole!';
      if (typeof renderAllUI === 'function') renderAllUI();
      await blastWait(1800);
      // (a shotfirer fires after the warning, not during it: he waits for his own voice to finish, and for the world
      // sound to come back up from the duck under it, js/pastimes.js keloAudioApply; at most 10 s)
      for (let k = 0; k < 50 && typeof keloVoice !== 'undefined' && (keloVoice.speaking || keloVoice.pending); k++) await blastWait(200);
      if (typeof keloVoice !== 'undefined') await blastWait(500);
      // 4. the blast: the rock goes
      scene.remove(set);
      if (typeof opts.onFire === 'function') opts.onFire();   // (the holes are gone with the rock)
      blastEffect(at);
      const ground = getAnalyticalGroundHeight(at.x, at.z);
      const level = Number.isFinite(opts.level) ? opts.level : Math.min(ground, ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => getAnalyticalGroundHeight(at.x + Math.cos(k * Math.PI / 4) * r * 1.6, at.z + Math.sin(k * Math.PI / 4) * r * 1.6)));
      let vol = 0;
      for (let i = 0; i < 6; i++) {
        // lower everything above the line within the blast, a little at a time so the dust hides it
        const g0x = Math.floor((at.x - r) / EARTH_CELL), g1x = Math.floor((at.x + r) / EARTH_CELL), g0z = Math.floor((at.z - r) / EARTH_CELL), g1z = Math.floor((at.z + r) / EARTH_CELL);
        for (let gz = g0z; gz <= g1z; gz++) for (let gx = g0x; gx <= g1x; gx++) {
          const cx = (gx + 0.5) * EARTH_CELL, cz = (gz + 0.5) * EARTH_CELL, d = Math.hypot(cx - at.x, cz - at.z);
          if (d > r) continue;
          const want = level + Math.max(0, d - r * 0.6) * 0.35;      // a bowl that meets the ground at the edge
          const h = getAnalyticalGroundHeight(cx, cz);
          if (h > want + 0.02) { const cut = (h - want) / (6 - i); earthSet(gx, gz, earthCell(gx, gz) - cut); vol += cut * EARTH_CELL * EARTH_CELL; }
        }
        earthVersion++; earthDirty(at.x, at.z, r + 1); earthFlush(true);
        if (i % 3 === 2) blastValleyRedraw(at, r);
        await blastWait(250);
      }
      // the broken rock lies beside the cut, away from where the road goes
      const side = opts.side || { x: -dz / L, z: dx / L };
      if (!forQuarry) earthPile(at.x + side.x * (r + 2.5), at.z + side.z * (r + 2.5), vol * 0.6, 2.6);
      earthFlush(true);
      const e = { id: typeof newEditId === 'function' ? newEditId('blast') : 'blast-' + Date.now(), type: 'blast', blast: true, x: Math.round(at.x * 10) / 10, z: Math.round(at.z * 10) / 10, r, level: Math.round(level * 100) / 100, m3: Math.round(vol / Math.pow(1.6, 3)), at: Date.now() };
      state.worldEdits.push(e);
      if (!forQuarry && typeof rwState === 'function' && typeof rwStock === 'function') { const S = rwState(); S.stock.dynamite = Math.max(0, rwStock('dynamite') - 12); }
      await blastWait(3500);
      // 5. back to look at the cut
      state.speechBubble = forQuarry ? `All clear. About ${e.m3} m³ of shot rock is down off the face.` : `All clear. About ${e.m3} m³ of rock is gone and the way is open.`;
      state.targetPos = opts.back ? { x: opts.back.x, z: opts.back.z } : { x: at.x + dx / L * (r + 2), z: at.z + dz / L * (r + 2) };   // (opts.back: at a quarry from its floor, where the shot rock lies)
      await waitForArrival(60000);
      if (typeof addDiaryEntry === 'function') try {
        addDiaryEntry(forQuarry
          ? `I fired the quarry face: the charge set in the drill holes, everyone clear, ${Math.round(Math.hypot(retreat.x - at.x, retreat.z - at.z) / 1.6)} metres back, then about ${e.m3} m³ of shot rock down for the excavator to load.`
          : `I blasted rock to open a way for the road: one charge set in the face, everyone clear, ${Math.round(Math.hypot(retreat.x - at.x, retreat.z - at.z) / 1.6)} metres back, then about ${e.m3} m³ of rock gone. The dozer can clear the rubble now.`,
        { location: forQuarry ? 'The Stone Quarry' : 'The road works', title: forQuarry ? 'Fired the quarry face' : 'Blasted the rock', emoji: '🧨' });
      } catch (err) {}
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return { ok: true, edit: e };
    }

// --- New road jobs find a line ---------------------------------------------------------------------------
// A line is fine if it is clear of buildings, town, water, other roads and off-limits ground; trees on it are
// felled by the dozer; short rocky stretches (up to BLAST_MAX_ROCK units in all) are blasted first.
const BLAST_MAX_ROCK = 9;
// (ignoreEditId: the road job's own line, already staked out as an edit, is not 'another road')
// (ends: a road not begun yet, that far past both its ends too, where nothing may stand, no tree and no rock: js/roadworks.js RW_END_ROOM)
function blastRouteCheck(x, z, toX, toZ, w, ignoreEditId = null, ends = 0) {
      const len = Math.hypot(toX - x, toZ - z);
      if (len < 8) return null;
      const dx = (toX - x) / len, dz = (toZ - z) / len, trees = new Set();
      const treeObs = new Map();
      if (typeof valleyTrees !== 'undefined') valleyTrees.forEach(t => { if (!t.removed && t.obstacle) treeObs.set(t.obstacle, t); });
      let rock = 0;
      const blasts = [];
      for (let d = -ends; d <= len + ends; d += 1.2) {
        const past = d < 0 || d > len;
        let rocky = false;
        for (const o of [-w / 2 - 0.8, 0, w / 2 + 0.8]) {
          const px = x + dx * d + dz * o, pz = z + dz * d - dx * o;
          if (offLimits(px, pz, 0.5)) return null;
          if (typeof worldObstacles !== 'undefined') for (const ob of worldObstacles) {
            // (only what stands there for good: the small circles round things drawn near him (js/solid.js) were his own survey stakes, and
            // the job then waited for ever at its clearing step; a parked machine of his drives off, BUG-572)
            if (ob.drawn || ob.parkedMachine) continue;
            if (obstacleProbe(ob, px, pz).d >= KELO_RADIUS + 0.18) continue;
            const t = treeObs.get(ob);
            if (t && !t.hosting && !past) { trees.add(t); continue; }                // (never the tree with his treehouse)
            return null;                                                   // something that is not a tree
          }
          const H = getAnalyticalGroundHeight, g = (Math.abs(H(px + 1, pz) - H(px - 1, pz)) + Math.abs(H(px, pz + 1) - H(px, pz - 1))) / 2;
          if (g > BLAST_ROCK_GRADE * 2) return null;                        // a real cliff: no
          if (g > BLAST_ROCK_GRADE) { if (past) return null; rocky = true; }
        }
        if (rocky) {
          rock += 1.2;
          const p = { x: x + dx * d, z: z + dz * d };
          if (!blasts.length || Math.hypot(p.x - blasts[blasts.length - 1].x, p.z - blasts[blasts.length - 1].z) > 6) blasts.push({ x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 });
        }
      }
      if (rock > BLAST_MAX_ROCK) return null;
      // (every blast on it must be one he could fire: clear of buildings and town, and a firing point he can reach)
      if (blasts.some(b => blastSafeAt(b) || !blastRetreatSpot(b, { x, z }))) return null;
      const near = (state.worldEdits || []).some(e => e.type === 'road' && e.id !== ignoreEditId && typeof segDist === 'function' && [0, 0.5, 1].some(f => segDist(x + (toX - x) * f, z + (toZ - z) * f, e) < (e.width || 1.5) / 2 + w / 2 + 1));
      if (near) return null;
      return { trees: [...trees].map(t => ({ id: t.id, x: t.x, z: t.z })), blasts };
    }
if (typeof rwRouteOk === 'function') {
  const blastBaseRouteOk = rwRouteOk;
  rwRouteOk = function (x, z, toX, toZ, w = RW_LANE_UNITS, ends = typeof RW_END_ROOM === 'number' ? RW_END_ROOM : 0) {
      if (blastBaseRouteOk(x, z, toX, toZ, w, ends)) { blastLastCheck = { trees: [], blasts: [] }; return true; }
      let c = blastRouteCheck(x, z, toX, toZ, w, null, ends);
      if (c && typeof rwLineSteep === 'function' && rwLineSteep(x, z, toX, toZ, w, c.blasts)) c = null;   // (steeper than his machines drive, and no rock that is blasted)
      blastLastCheck = c;
      return !!c;
    };
}
let blastLastCheck = null;
// A tree the dozer can't push over: felled with the axe
async function blastByHand(tr) {
      if (typeof chopTree !== 'function') return false;
      const busy = state.isPracticing;
      state.isPracticing = false;
      let r;
      try { r = await chopTree(tr.x, tr.z, 'It stood on the line of the new road, where the dozer could not reach it.', 'Building a road'); }
      finally { state.isPracticing = busy; }
      return r === true && Boolean(tr.removed);
    }
// He climbs into the dozer's cab, it leans into the trunk and the tree goes over away from it (along the road
// line, dx/dz); then with the blade down it grubs out the roots and shoves the fallen tree off the side of the
// cut (sx/sz: towards the nearer edge, `off` units), where it settles into the brush pile before it is gone.
// He climbs out again beside the cab.
async function blastFellTree(tr, dozer, dx, dz, sx = 0, sz = 0, off = 0) {
      const g = tr.group, m = vehicleMeshes[dozer.id];
      const x0 = dozer.x, z0 = dozer.z, push = 0.7;
      const inCab = !state.riding;
      // (into the cab from beside it only: he walks up first, or the tree waits)
      if (inCab && typeof keloWalkUpTo === 'function' && !(await keloWalkUpTo(dozer))) return keloCantReach(dozer);
      // it turns on its tracks to face the trunk first (the model's nose is +x: rotation.y = atan2(-dz, dx))
      const rFrom = Number.isFinite(dozer.rotY) ? dozer.rotY : 0;
      let rTurn = 0, shove = 1.2;
      const aim = t => { const c = Math.cos(t), s = Math.sin(t); [dx, dz] = [line[0] * c - line[1] * s, line[0] * s + line[1] * c]; rTurn = ((Math.atan2(-dz, dx) - rFrom + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; };
      const line = [dx, dz];
      aim(0);
      // (js/scriptmoves.js: the tree is what it pushes, everything else is in its way. With another trunk close beside, the blade takes the tree
      // a little off its middle, or shoves it less far. No room at all: he gets down again)
      const pose = (k, p) => ({ x: x0 + dx * p, z: z0 + dz * p, rotY: rFrom + rTurn * Math.min(1, k * 3) });
      if (g && typeof smLetGo === 'function') { g.userData.vsVehicle = true; smLetGo(tr.x, tr.z, 3); }
      if (typeof smFree === 'function') {
        let held = null;
        search: for (shove of [1.2, 0.6, 0.1]) for (const t of [0, 0.06, -0.06, 0.12, -0.12, 0.18, -0.18, 0.24, -0.24]) {
          aim(t);
          const hit = smFree(dozer, [pose(1, 0), pose(1, push + shove)], ['kelo']);
          held = held || hit;
          if (!hit) { held = null; break search; }
        }
        if (held) { drvNote('tree-held', { tree: [+tr.x.toFixed(1), +tr.z.toFixed(1)], by: held.name, at: held.at && held.at.map(n => +n.toFixed(1)), deep: +held.depth.toFixed(2) }); if (g) { delete g.userData.vsVehicle; smLetGo(tr.x, tr.z, 3); } return 'held'; }
      }
      // (the tree goes over about its foot and is pushed on by the blade: never a part of it in the dozer)
      const ahead = typeof smAhead === 'function' ? smAhead(dozer, g) : null, q0 = g && g.quaternion ? g.quaternion.clone() : null, p0 = g && g.position ? g.position.clone() : null;
      const over = q0 ? new THREE.Quaternion() : null, axis = q0 ? new THREE.Vector3(dz, 0, -dx) : null;
      let on = 0;
      const fell = (a, side, down) => {
        if (!g || !p0) return;
        if (q0) g.quaternion.copy(over.setFromAxisAngle(axis, a)).multiply(q0);
        g.position.set(p0.x + dx * on + sx * side, p0.y - down, p0.z + dz * on + sz * side);
        const more = ahead ? ahead({ x: x0 + dx * far, z: z0 + dz * far }, dx, dz) : 0;
        if (more > 0) { on += more; g.position.x += dx * more; g.position.z += dz * more; }
      };
      let gone = 0, far = 0;   // gone: it has turned to the trunk; far: how far it has pushed
      // the script's clock waits for what is in the way; one that never goes leaves the dozer where it is, the tree falls all the same
      const drive = async (ms, p, fn) => {
        const tween = typeof keloTween === 'function' ? keloTween : async (t, f) => f(1);
        if (typeof smPlay !== 'function') { await tween(ms, k => fn(k, k)); return true; }
        let k0 = 0;
        if (await smPlay(dozer, ms, k => pose(gone ? 1 : k, p(k)), k => { k0 = k; fn(k, k); })) return true;
        await tween(ms * (1 - k0), k => fn(k0 + (1 - k0) * k, k0));
        return false;
      };
      const face = k => {
        const r = rFrom + rTurn * Math.min(1, k * 3);
        if (inCab) state.botRotY = r + Math.PI / 2; else if (m) m.rotation.y = r;
      };
      if (inCab) {
        state.riding = dozer.id;
        state.ridingMode = 'land';
        state.botRotY = rFrom + Math.PI / 2;
        await vehClimbIn(dozer);   // (along the climb-in, js/vehicles.js)
        state.targetPos = { x: x0, z: z0 };
      }
      // (riding, the dozer goes where he is: js/vehicles.js updateVehicles)
      const at = (x, z) => {
        if (inCab) { state.botPos = { x, z }; state.targetPos = { x, z }; }
        else if (m) { m.position.x = x; m.position.z = z; }
      };
      try {
        const lean = k => Math.max(0, Math.min(1, (k - 0.33) * 2.2)) * push;
        const free = await drive(2400, lean, (k, own) => {
          const a = Math.max(0, (k - 0.33) / 0.67) ** 2 * Math.PI / 2;
          face(own); gone = 0;
          at(x0 + dx * lean(own), z0 + dz * lean(own)); far = lean(own);
          fell(a, 0, 0);
        });
        state.speechBubble = 'Timber! Blade down, roots out, and off to the side with it.';
        const ease = k => k * k * (3 - 2 * k);
        gone = 1;
        await drive(1500, k => (free ? push + shove * ease(k) : far), (k, own) => {
          const e = ease(k);
          if (free) { far = push + shove * ease(own); at(x0 + dx * far, z0 + dz * far); }
          fell(Math.PI / 2, off * e, 1.5 * Math.max(0, k - 0.5) * 2);
        });
        await new Promise(r => setTimeout(r, 400));
      } finally {
        const x = Math.round((x0 + dx * far) * 100) / 100, z = Math.round((z0 + dz * far) * 100) / 100;
        dozer.x = x; dozer.z = z; dozer.rotY = Math.round((rFrom + rTurn) * 1000) / 1000;
        if (g && g.userData) delete g.userData.vsVehicle;
        if (inCab) {
          state.riding = null; state.ridingSpeed = 1; state.ridingMode = null;
          if (typeof renderVehicles3D === 'function') renderVehicles3D();
          await vehClimbOut(dozer);
          state.targetPos = { ...state.botPos };
        }
      }
    }
// Remember what the chosen line needs (trees to fell, rock to blast) on the job
if (typeof rwPickRoute === 'function') {
  const blastBasePick = rwPickRoute;
  rwPickRoute = function (near) {
      const r = blastBasePick(near);
      if (r && blastLastCheck) { r.trees = blastLastCheck.trees; r.blasts = blastLastCheck.blasts; }
      return r;
    };
}
// The clearing step: blast first if the line needs it, fell the trees on the line, then the dozer strips it
if (typeof RW_STEP_RUN !== 'undefined' && RW_STEP_RUN.clear) {
  const blastBaseClear = RW_STEP_RUN.clear;
  RW_STEP_RUN.clear = async function (t) {
      const J = t.data, e = typeof rwEdit === 'function' ? rwEdit(t) : null;
      if (e && !J.runway) {
        if (!J.blastsChecked || J.blastsRules !== BLAST_RULES_V) {
          // (a job made before this file, or planned under older blasting rules: its line is looked at again now;
          // shots already fired stay done, the ones still to fire are planned under today's rules)
          const c = blastRouteCheck(e.x, e.z, e.toX, e.toZ, J.width || RW_LANE_UNITS, e.id);
          // (if the line can't be checked right now, someone or something in the way, nothing is cleared yet and
          // nothing is stamped: it is checked again next time, never cleared and built over unchecked rock)
          if (!c) {
            state.speechBubble = 'I can\'t check the rock on the road line safely right now: something is in the way. I\'ll look again before the dozer goes in.';
            return false;
          }
          const done = (J.blasts || []).filter(b => b.done);
          J.blasts = done.concat(c.blasts.filter(nb => !done.some(ob => Math.hypot(ob.x - nb.x, ob.z - nb.z) < 4)));
          J.blastsChecked = true;
          J.blastsRules = BLAST_RULES_V;
        }
        for (const b of (J.blasts || [])) {
          if (b.done) continue;
          if (rwStock('dynamite') < 12) { state.speechBubble = 'I need dynamite for the rock on this line before the dozer can go through.'; return false; }
          const res = await blastRock(b, { r: 4.5 });
          if (!res.ok) return false;
          b.done = true;
        }
        // trees on the line, in order along it: he drives the dozer up to each one, pushes it over with the blade,
        // grubs the roots out and shoves it off the cut, then it is gone (kept as a chop, so it stays gone).
        // Nothing is felled without the dozer there; without one the step waits (rwPass below says so too)
        const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len, half = (J.width || RW_LANE_UNITS) / 2 + 1.2;
        const [r0, r1] = typeof rwSecRange === 'function' ? rwSecRange(t) : [0, 1];
        const along = tr => (tr.x - e.x) * dx + (tr.z - e.z) * dz, across = tr => (tr.x - e.x) * dz - (tr.z - e.z) * dx;
        const onLine = (typeof valleyTrees !== 'undefined' ? valleyTrees : []).filter(tr => {
          const s = along(tr), o = Math.abs(across(tr));
          return !tr.removed && !tr.hosting && s >= r0 * len - 1 && s <= r1 * len + 1 && o <= half;
        }).sort((a, b) => along(a) - along(b));
        const dozer = onLine.length && typeof rwGearOwned === 'function' ? rwGearOwned('dozer') : null;
        if (onLine.length && !dozer) return blastBaseClear(t);
        const dozerName = dozer ? String(dozer.name).replace(/^(an?|the)\s+/i, '').replace(/ with .*$/, '') : '';
        for (const tr of onLine) {
          if (dozer.broken) { state.speechBubble = `The ${dozerName} has broken down, so the trees on the road line wait until it's repaired.`; return false; }
          const m = vehicleMeshes[dozer.id], b = m && typeof parkBody === 'function' ? parkBody(dozer, m) : null;
          const back = b ? b.len / 2 + b.cx + 0.9 : 4.0;   // its blade just short of the trunk
          // from the road's start side (it falls along the line), or else from the far side (it falls back)
          // (it arrives facing the trunk; no room to push from there: the other side)
          rwSay(t, `${t.title}: felling a tree on the line`, 'Blade up high against the trunk, push... and over it goes. Then blade down to rip the roots out.');
          // shoved off the cut towards the nearer edge, just clear of it
          const o = across(tr), side = o >= 0 ? 1 : -1;
          let dir = 0, held = false;
          for (const d of [1, -1]) {
            const at = { x: tr.x - dx * d * back, z: tr.z - dz * d * back };
            await driveVehicle(dozer, at, 'Bringing the dozer up to a tree on the road line', { rotY: Math.atan2(-dz * d, dx * d) });
            if (Math.hypot(dozer.x - at.x, dozer.z - at.z) <= 3) {
              const felled = await blastFellTree(tr, dozer, dx * d, dz * d, dz * side, -dx * side, Math.max(0, half + 1.5 - Math.abs(o)));
              // (he could not get into the dozer: the tree stays standing and the step tries again later)
              if (felled === false) return 'unreachable';
              if (felled !== 'held') { dir = d; break; }
              held = true;
            }
            if (dozer.broken) break;
          }
          if (!dir) {
            // the dozer can't get to it (blocked, too steep, or it broke down on the way): felled by hand with
            // the axe instead, so the road does not wait on one tree; without an axe he asks for one
            state.speechBubble = held ? `There's no room for the ${dozerName} to push that tree over. I'll take it down by hand.` : `I can't get the ${dozerName} up to the tree at ${tr.x.toFixed(0)}, ${tr.z.toFixed(0)} on the road line. I'll take it down by hand.`;
            if (!(await blastByHand(tr))) return false;
            continue;
          }
          removeValleyTree(tr.id, tr.x, tr.z);
          const chop = { id: typeof newEditId === 'function' ? newEditId('chop') : 'chop-' + Date.now(), type: 'chop', treeId: tr.id, x: tr.x, z: tr.z, at: Date.now(), why: 'pushed over and grubbed out by the dozer for the new road' };
          state.worldEdits.push(chop);
          if (typeof renderEdit === 'function') renderEdit(chop);
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        }
      }
      return blastBaseClear(t);
    };
}
