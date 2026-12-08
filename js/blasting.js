// Kelo-bot-1 — js/blasting.js
// Loaded after earthworks.js. Blasting rock to open a way for a new road, and new road jobs that find a line:
//   - Dynamite is a road-works supply ("A case of 50 sticks of dynamite with blasting caps"), stored on his
//     shelves like the others and asked for at the Post Office when a road needs it.
//   - blastRock(at): the safe procedure. Never within BLAST_KEEP_BUILDINGS of a building or near a person or
//     a vehicle; he carries the charge from the Storehouse, kneels at the rock face, sets it, walks back
//     at least BLAST_SAFE_DIST along the way he came, calls the warning, blasts (a flash, a dust cloud,
//     flying rock), waits for the dust, walks back to look. The rock really goes: the ground is cut down
//     to the road's line across the blast (js/earthworks.js layer) and the broken rock lies beside it as
//     rubble; a 'blast' world edit keeps the record (saved; old saves have none).
//   - New road jobs (REVIEW #1: almost no line was ever found, trees blocked two in three): a line may now
//     pass trees, which the dozer fells and grubs in the clearing step (each one a saved 'chop'), and short
//     rocky stretches, which are blasted before the dozer clears. Never through buildings, town, water,
//     other roads or off-limits ground.

const BLAST_SAFE_DIST = 22;          // units (about 14 m), from the charge to where he waits
const BLAST_KEEP_BUILDINGS = 14;     // no charge closer than this to a building
const BLAST_ROCK_GRADE = 0.55;       // ground steeper than this on a road line is rock to blast
if (typeof RW_SUPPLIES !== 'undefined' && !RW_SUPPLIES.dynamite) {
  RW_SUPPLIES.dynamite = { label: 'dynamite', ask: 'A case of 50 sticks of dynamite with blasting caps', re: /dynamite|blasting caps/i, unit: 'sticks', per: 50,
    need: j => (j.blasts && j.blasts.length ? j.blasts.length * 12 : 0) };
}

// --- Is it safe to blast here? -------------------------------------------------------------------------
function blastSafeAt(p) {
      if (typeof worldObstacles !== 'undefined' && worldObstacles.some(o => o.building && obstacleProbe(o, p.x, p.z).d < BLAST_KEEP_BUILDINGS)) return 'too close to a building';
      if (typeof TOWN !== 'undefined' && p.x > TOWN.minX - 8 && p.x < TOWN.maxX + 8 && p.z > TOWN.minZ - 8 && p.z < TOWN.maxZ + 8) return 'too close to town';
      if ((state.vehicles || []).some(v => Math.hypot(v.x - p.x, v.z - p.z) < 10)) return 'a machine is parked too close';
      if (typeof ambPeople !== 'undefined' && ambPeople.some(q => q.route && Math.hypot(q.route[0][0] + (q.route[1][0] - q.route[0][0]) * q.u - p.x, q.route[0][1] + (q.route[1][1] - q.route[0][1]) * q.u - p.z) < BLAST_SAFE_DIST)) return 'someone is nearby';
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
let blastFx = null;
// The flash's light stays in the scene at 0 between blasts (adding and removing a light recompiles every lit
// material); it is moved to the blast and pulsed
let blastLight = null;
// A blast's dust hangs for BLAST_DUST_S seconds, drifting with the wind and settling slowly; the flying rock
// lands and then sinks into the rubble over the last seconds
const BLAST_DUST_S = 40, BLAST_WIND = 6;   // (units a second of drift at full wind)
function blastFxDispose() {
      const F = blastFx;
      if (!F) return;
      F.light.intensity = 0;
      scene.remove(F.root);
      const mats = new Set();
      F.root.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
      });
      mats.forEach(m => m.dispose());
      blastFx = null;
    }
function blastEffect(p) {
      blastFxDispose();   // (a blast still settling when the next goes off)
      const y = getAnalyticalGroundHeight(p.x, p.z);
      const root = new THREE.Group(); root.position.set(p.x, y, p.z);
      root.userData.fx = 'blast';
      // the flash
      if (!blastLight) { blastLight = new THREE.PointLight(0xffb347, 0, 40, 2); blastLight.userData.fx = 'blast light'; scene.add(blastLight); }
      const light = blastLight; light.position.set(p.x, y + 1.5, p.z);
      const fire = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffd18a, transparent: true, opacity: 0.9, depthWrite: false }));
      fire.position.y = 1; root.add(fire);
      // dust: a handful of soft spheres that grow and fade
      const dustMat = new THREE.MeshStandardMaterial({ color: 0x9c8b74, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false });
      const puffs = [];
      for (let i = 0; i < (hvLow() ? 8 : 18); i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), i === 0 ? dustMat : dustMat.clone());
        const a = Math.random() * Math.PI * 2, r = Math.random() * 2;
        m.position.set(Math.cos(a) * r, 0.6 + Math.random(), Math.sin(a) * r);
        m.userData.v = new THREE.Vector3(Math.cos(a) * (1 + Math.random() * 2), 2 + Math.random() * 3, Math.sin(a) * (1 + Math.random() * 2));
        root.add(m); puffs.push(m);
      }
      // flying rock
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b6259, roughness: 0.95, flatShading: true });
      const rocks = [];
      for (let i = 0; i < (hvLow() ? 10 : 26); i++) {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + Math.random() * 0.22, 0), rockMat);
        m.position.set((Math.random() - 0.5) * 2, 0.8, (Math.random() - 0.5) * 2);
        const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 7;
        m.userData.v = new THREE.Vector3(Math.cos(a) * s, 6 + Math.random() * 8, Math.sin(a) * s);
        root.add(m); rocks.push(m);
      }
      scene.add(root);
      blastFx = { root, light, fire, puffs, rocks, t: 0 };
    }
let blastLastNow = 0;
function blastFrame(now) {
      const dt = blastLastNow ? Math.min(0.1, (now - blastLastNow) / 1000) : 1 / 60;
      blastLastNow = now;
      const F = blastFx;
      if (!F) return;
      F.t += dt;
      F.light.intensity = Math.max(0, 60 * (1 - F.t / 0.5));
      F.fire.scale.setScalar(1 + F.t * 9); F.fire.material.opacity = Math.max(0, 0.9 - F.t * 2.2); F.fire.visible = F.fire.material.opacity > 0.01;
      // dust: the burst slows by drag (the same per second at any frame rate), then drifts with the wind,
      // spreads, and settles back slowly as it thins out
      const drag = Math.exp(-2.4 * dt), w = typeof windShown !== 'undefined' && windShown ? windShown : { s: 0, angle: 0 };
      const wx = Math.cos(w.angle || 0) * (w.s || 0) * BLAST_WIND, wz = Math.sin(w.angle || 0) * (w.s || 0) * BLAST_WIND;
      const fade = Math.min(1, F.t / 3) * Math.max(0, 1 - F.t / BLAST_DUST_S);
      for (let i = 0; i < F.puffs.length; i++) {
        const m = F.puffs[i], v = m.userData.v;
        v.multiplyScalar(drag);
        v.y -= 0.05 * dt;   // (settling)
        m.position.x += (v.x + wx * Math.min(1, F.t / 4)) * dt;
        m.position.y = Math.max(0.5, m.position.y + v.y * dt);
        m.position.z += (v.z + wz * Math.min(1, F.t / 4)) * dt;
        m.scale.setScalar(1 + Math.min(F.t, 12) * 0.9);
        m.material.opacity = 0.75 * (1 - 0.7 * fade) * Math.max(0, 1 - F.t / BLAST_DUST_S);
      }
      const sink = Math.max(0, F.t - (BLAST_DUST_S - 6)) / 6;
      F.rocks.forEach(m => {
        if (m.userData.landed) { m.position.y = m.userData.landed - sink * 0.6; return; }
        if (m.position.y < -0.2 + 0.1 && m.userData.v.y < 0) return;   // landed
        m.userData.v.y -= 9.81 * 1.6 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 6; m.rotation.z += dt * 5;
        const gy = getAnalyticalGroundHeight(F.root.position.x + m.position.x, F.root.position.z + m.position.z) - F.root.position.y;
        if (m.position.y < gy + 0.1) { m.position.y = gy + 0.1; m.userData.v.set(0, 0, 0); m.userData.landed = m.position.y; }
      });
      if (F.t > BLAST_DUST_S) blastFxDispose();
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(blastFrame);

// --- The procedure -----------------------------------------------------------------------------------
// at: { x, z } the rock face; level: the height to cut down to (default: the ground round it); r: how wide
function blastWait(ms) { return new Promise(r => setTimeout(r, ms)); }
async function blastRock(at, opts = {}) {
      const why = blastSafeAt(at);
      if (why) { state.speechBubble = `I won't blast there: ${why}.`; if (typeof renderAllUI === 'function') renderAllUI(); return { ok: false, why }; }
      const r = opts.r || 4.5;
      // opts.forQuarry: a quarry shift's shot. Its charge comes out of the quarry's own explosives box
      // (quarryConsumeExplosive, js/quarry.js), never out of the dynamite sent for the road works.
      const forQuarry = Boolean(opts.forQuarry);
      // 1. the charge from the Storehouse, carried in both hands
      state.moodEmoji = '🧨'; state.moodTitle = forQuarry ? 'Firing the quarry face' : 'Blasting rock for the road';
      state.speechBubble = 'One charge from the magazine. Carried steady, caps kept apart.';
      if (typeof renderAllUI === 'function') renderAllUI();
      const charge = blastChargeModel();
      if (typeof setCarriedObject === 'function') setCarriedObject(charge, 0, { twoHands: true });
      // 2. to the rock face; kneel and set it
      const from = { x: state.botPos.x, z: state.botPos.z };
      state.targetPos = { x: at.x, z: at.z };
      await waitForArrival(90000);
      state.speechBubble = 'Charge in the drill hole, cap in, wire run out.';
      state.microPose = 'kneel';
      if (typeof renderAllUI === 'function') renderAllUI();
      await blastWait(2200);
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      const set = blastChargeModel();
      set.position.set(at.x, getAnalyticalGroundHeight(at.x, at.z), at.z);
      scene.add(set);
      state.microPose = 'normal';
      // 3. back the way he came, at least the safe distance, and the warning
      const dx = from.x - at.x, dz = from.z - at.z, L = Math.hypot(dx, dz) || 1;
      const safe = { x: at.x + dx / L * BLAST_SAFE_DIST, z: at.z + dz / L * BLAST_SAFE_DIST };
      state.speechBubble = 'Walking back to the safe line. Nobody past the flags.';
      state.targetPos = safe;
      await waitForArrival(90000);
      const away = Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z);
      if (away < BLAST_SAFE_DIST * 0.8) { scene.remove(set); state.speechBubble = 'I could not get far enough back, so I took the charge out again.'; return { ok: false, why: 'not far enough back' }; }
      state.speechBubble = 'Fire in the hole! Fire in the hole! Fire in the hole!';
      if (typeof renderAllUI === 'function') renderAllUI();
      await blastWait(1800);
      // (a shotfirer fires after the warning, not during it: he waits for his own voice to finish, and for the
      // world sound to come back up from the duck under it, js/pastimes.js keloAudioApply, so the boom is heard
      // at full level; at most 10 s)
      for (let k = 0; k < 50 && typeof keloVoice !== 'undefined' && (keloVoice.speaking || keloVoice.pending); k++) await blastWait(200);
      await blastWait(500);
      // 4. the blast: the rock goes
      scene.remove(set);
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
        await blastWait(250);
      }
      // the broken rock lies beside the cut, away from where the road goes
      const side = opts.side || { x: -dz / L, z: dx / L };
      earthPile(at.x + side.x * (r + 2.5), at.z + side.z * (r + 2.5), vol * 0.6, 2.6);
      earthFlush(true);
      const e = { id: typeof newEditId === 'function' ? newEditId('blast') : 'blast-' + Date.now(), type: 'blast', blast: true, x: Math.round(at.x * 10) / 10, z: Math.round(at.z * 10) / 10, r, level: Math.round(level * 100) / 100, m3: Math.round(vol / Math.pow(1.6, 3)), at: Date.now() };
      state.worldEdits.push(e);
      if (!forQuarry && typeof rwState === 'function' && typeof rwStock === 'function') { const S = rwState(); S.stock.dynamite = Math.max(0, rwStock('dynamite') - 12); }
      await blastWait(3500);
      // 5. back to look at the cut
      state.speechBubble = forQuarry ? `All clear. About ${e.m3} m³ of shot rock is down off the face.` : `All clear. About ${e.m3} m³ of rock is gone and the way is open.`;
      state.targetPos = { x: at.x + dx / L * (r + 2), z: at.z + dz / L * (r + 2) };
      await waitForArrival(60000);
      if (typeof addDiaryEntry === 'function') try {
        addDiaryEntry(forQuarry
          ? `I fired the quarry face: the charge set in the drill holes, everyone clear, ${BLAST_SAFE_DIST >= 22 ? 'fourteen metres' : 'well'} back, then about ${e.m3} m³ of shot rock down for the excavator to load.`
          : `I blasted rock to open a way for the road: one charge set in the face, everyone clear, ${BLAST_SAFE_DIST >= 22 ? 'fourteen metres' : 'well'} back, then about ${e.m3} m³ of rock gone. The dozer can clear the rubble now.`);
      } catch (err) {}
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return { ok: true, edit: e };
    }

// --- New road jobs find a line ---------------------------------------------------------------------------
// A line is fine if it is clear of buildings, town, water, other roads and off-limits ground; trees on it are
// felled by the dozer; short rocky stretches (up to BLAST_MAX_ROCK units in all) are blasted first.
const BLAST_MAX_ROCK = 9;
function blastRouteCheck(x, z, toX, toZ, w) {
      const len = Math.hypot(toX - x, toZ - z);
      if (len < 8) return null;
      const dx = (toX - x) / len, dz = (toZ - z) / len, trees = new Set();
      const treeObs = new Map();
      if (typeof valleyTrees !== 'undefined') valleyTrees.forEach(t => { if (!t.removed && t.obstacle) treeObs.set(t.obstacle, t); });
      let rock = 0;
      const blasts = [];
      for (let d = 0; d <= len; d += 1.2) {
        let rocky = false;
        for (const o of [-w / 2 - 0.8, 0, w / 2 + 0.8]) {
          const px = x + dx * d + dz * o, pz = z + dz * d - dx * o;
          if (offLimits(px, pz, 0.5)) return null;
          if (typeof worldObstacles !== 'undefined') for (const ob of worldObstacles) {
            if (obstacleProbe(ob, px, pz).d >= KELO_RADIUS + 0.18) continue;
            const t = treeObs.get(ob);
            if (t && !t.hosting) { trees.add(t); continue; }                // (never the tree with his treehouse)
            return null;                                                   // something that is not a tree
          }
          const H = getAnalyticalGroundHeight, g = (Math.abs(H(px + 1, pz) - H(px - 1, pz)) + Math.abs(H(px, pz + 1) - H(px, pz - 1))) / 2;
          if (g > BLAST_ROCK_GRADE * 2) return null;                        // a real cliff: no
          if (g > BLAST_ROCK_GRADE) rocky = true;
        }
        if (rocky) {
          rock += 1.2;
          const p = { x: x + dx * d, z: z + dz * d };
          if (!blasts.length || Math.hypot(p.x - blasts[blasts.length - 1].x, p.z - blasts[blasts.length - 1].z) > 6) blasts.push({ x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 });
        }
      }
      if (rock > BLAST_MAX_ROCK) return null;
      if (blasts.some(b => blastSafeAt(b))) return null;
      const near = (state.worldEdits || []).some(e => e.type === 'road' && typeof segDist === 'function' && [0, 0.5, 1].some(f => segDist(x + (toX - x) * f, z + (toZ - z) * f, e) < (e.width || 1.5) / 2 + w / 2 + 1));
      if (near) return null;
      return { trees: [...trees].map(t => ({ id: t.id, x: t.x, z: t.z })), blasts };
    }
if (typeof rwRouteOk === 'function') {
  const blastBaseRouteOk = rwRouteOk;
  rwRouteOk = function (x, z, toX, toZ, w = RW_LANE_UNITS) {
      if (blastBaseRouteOk(x, z, toX, toZ, w)) { blastLastCheck = { trees: [], blasts: [] }; return true; }
      const c = blastRouteCheck(x, z, toX, toZ, w);
      blastLastCheck = c;
      return !!c;
    };
}
let blastLastCheck = null;
// He climbs into the dozer's cab, it leans into the trunk and the tree goes over away from it (along the road
// line, dx/dz); then with the blade down it grubs out the roots and shoves the fallen tree off the side of the
// cut (sx/sz: towards the nearer edge, `off` units), where it settles into the brush pile before it is gone.
// He climbs out again beside the cab.
async function blastFellTree(tr, dozer, dx, dz, sx = 0, sz = 0, off = 0) {
      const g = tr.group, m = vehicleMeshes[dozer.id];
      const x0 = dozer.x, z0 = dozer.z, push = 0.7, shove = 1.2;
      const tween = typeof keloTween === 'function' ? keloTween : async (ms, fn) => fn(1);
      const inCab = !state.riding;
      // it turns on its tracks to face the trunk first (the model's nose is +x: rotation.y = atan2(-dz, dx))
      const rFrom = Number.isFinite(dozer.rotY) ? dozer.rotY : 0, rTo = Math.atan2(-dz, dx);
      const rTurn = ((rTo - rFrom + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      const face = k => {
        const r = rFrom + rTurn * Math.min(1, k * 3);
        if (inCab) state.botRotY = r + Math.PI / 2; else if (m) m.rotation.y = r;
      };
      if (inCab) {
        state.riding = dozer.id;
        state.ridingMode = 'land';
        state.botPos = { x: x0, z: z0 };
        state.targetPos = { x: x0, z: z0 };
        state.botRotY = rFrom + Math.PI / 2;
      }
      // (riding, the dozer goes where he is: js/vehicles.js updateVehicles)
      const at = (x, z) => {
        if (inCab) { state.botPos = { x, z }; state.targetPos = { x, z }; }
        else if (m) { m.position.x = x; m.position.z = z; }
      };
      try {
        await tween(2400, k => {
          const p = Math.max(0, Math.min(1, (k - 0.33) * 2.2)) * push, a = Math.max(0, (k - 0.33) / 0.67) ** 2 * Math.PI / 2;
          face(k);
          at(x0 + dx * p, z0 + dz * p);
          if (g) { g.rotation.z = -a * dx; g.rotation.x = a * dz; }
        });
        state.speechBubble = 'Timber! Blade down, roots out, and off to the side with it.';
        const gx = g && g.position ? g.position.x : 0, gz = g && g.position ? g.position.z : 0, gy = g && g.position ? g.position.y : 0;
        await tween(1500, k => {
          const e = k * k * (3 - 2 * k);
          at(x0 + dx * (push + shove * e), z0 + dz * (push + shove * e));
          if (g && g.position) { g.position.x = gx + sx * off * e; g.position.z = gz + sz * off * e; g.position.y = gy - 1.5 * Math.max(0, k - 0.5) * 2; }
        });
        await new Promise(r => setTimeout(r, 400));
      } finally {
        const x = Math.round((x0 + dx * (push + shove)) * 100) / 100, z = Math.round((z0 + dz * (push + shove)) * 100) / 100;
        dozer.x = x; dozer.z = z; dozer.rotY = Math.round((rFrom + rTurn) * 1000) / 1000;
        if (inCab) {
          state.riding = null; state.ridingSpeed = 1; state.ridingMode = null;
          if (typeof renderVehicles3D === 'function') renderVehicles3D();
          state.botPos = typeof boardingSpot === 'function' ? boardingSpot(dozer) : { x: x - dz * 2, z: z + dx * 2 };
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
        if (!J.blastsChecked) {
          // (a job made before this file: look at its line now)
          const c = blastRouteCheck(e.x, e.z, e.toX, e.toZ, J.width || RW_LANE_UNITS);
          J.blasts = J.blasts || (c ? c.blasts : []);
          J.blastsChecked = true;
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
          let dir = 0;
          for (const d of [1, -1]) {
            const at = { x: tr.x - dx * d * back, z: tr.z - dz * d * back };
            await driveVehicle(dozer, at, 'Bringing the dozer up to a tree on the road line');
            if (Math.hypot(dozer.x - at.x, dozer.z - at.z) <= 3) { dir = d; break; }
            if (dozer.broken) break;
          }
          if (!dir) {
            // the dozer can't get to it (blocked, too steep, or it broke down on the way): felled by hand with
            // the axe instead, so the road does not wait on one tree; without an axe he asks for one
            state.speechBubble = `I can't get the ${dozerName} up to the tree at ${tr.x.toFixed(0)}, ${tr.z.toFixed(0)} on the road line. I'll take it down by hand.`;
            if (typeof chopTree !== 'function') return false;
            const busy = state.isPracticing;
            state.isPracticing = false;
            let r;
            try { r = await chopTree(tr.x, tr.z, 'It stood on the line of the new road, where the dozer could not reach it.', 'Building a road'); }
            finally { state.isPracticing = busy; }
            if (r !== true || !tr.removed) return false;
            continue;
          }
          rwSay(t, `${t.title}: felling a tree on the line`, 'Blade up high against the trunk, push... and over it goes. Then blade down to rip the roots out.');
          // shoved off the cut towards the nearer edge, just clear of it
          const o = across(tr), side = o >= 0 ? 1 : -1;
          await blastFellTree(tr, dozer, dx * dir, dz * dir, dz * side, -dx * side, Math.max(0, half + 1.5 - Math.abs(o)));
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
