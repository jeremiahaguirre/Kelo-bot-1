// Kelo-bot-1 — js/companions.js
// Loaded after wildlife.js. Two features from js/wishfeatures.js that keep Kelo-1 company:
// - friend: a small robot on one wheel, teal and orange, with a name he picked. It follows him
//   along his own footsteps, looks around when he stops, carries a crate beside him when he hauls
//   something, hands him tools at the welding table, and keeps watch by his bed at night. It talks
//   in little speech bubbles and turns up in his diary.
// - pet: a dog (or a cat, if that's what he asked for) that trots after him, plays fetch by the
//   house, and curls up on the rug by his bed when he sleeps.
// Both only read keloGroup's position and rotation (never his body parts), so they keep working
// whatever his body looks like.

const COMPANION_TRAIL_STEP = 0.35;
const COMPANION_CALL_DURATION_MS = 20000;
const COMPANION_HOME = {
  get bedside() {
    const h = (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.house) || (typeof HOUSE !== 'undefined' ? HOUSE : { x: -9.5, z: -15.2 });
    return { x: h.x - 0.6, z: h.z - 1.0 };
  },
  get rug() {
    const h = (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.house) || (typeof HOUSE !== 'undefined' ? HOUSE : { x: -9.5, z: -15.2 });
    return { x: h.x - 1.1, z: h.z + 1.3 };
  },
  get weld() {
    const w = (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.weld) || { x: -1.2, z: -14.7 };
    return { x: w.x - 1.15, z: w.z + 2.0 };
  },
  get yard() {
    const h = (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.house) || (typeof HOUSE !== 'undefined' ? HOUSE : { x: -9.5, z: -15.2 });
    return { x: h.x - 3.7, z: h.z + 6.1 };
  }
};

let companionTrail = [];       // where Kelo-1 has walked lately, used only when Called
let companionBot = null;       // { group, wheel, body, head, eyes, antennaTip, armL, armR, crate, tool, pos, heading, ... }
let companionPet = null;       // { group, kind, head, tail, legs, pos, heading, ... }
let companionBubbleEl = null;
let petBubbleEl = null;
let companionViewportEl = null;
let companionBubbleUntil = 0;
let petBubbleUntil = 0;
let companionNextChat = 0;
let companionNextDiary = 0;
let companionWasSleeping = false;
let companionWeldSince = 0;
let companionFetch = null;     // the fetch game in progress: { ball, phase, ... }
let companionPetHappyUntil = 0;
let companionLastBarkAt = 0;
const _companionBubbleVec = new THREE.Vector3();

// --- Kelo-1's trail: they follow in his footsteps, so they go through doors and round buildings
function recordCompanionTrail() {
      const p = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : null;
      if (!p) return;
      const last = companionTrail[companionTrail.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.z - last.z) > COMPANION_TRAIL_STEP) {
        // A jump (a ride, a teleport into a basement) starts a fresh trail
        if (last && Math.hypot(p.x - last.x, p.z - last.z) > 6) companionTrail = [];
        companionTrail.push({ x: p.x, z: p.z });
        if (companionTrail.length > 60) companionTrail.shift();
      }
    }

// The point on his trail about `behind` units back from where he is now
function companionTrailPoint(behind) {
      let left = behind;
      for (let i = companionTrail.length - 1; i > 0; i--) {
        const a = companionTrail[i], b = companionTrail[i - 1];
        const seg = Math.hypot(a.x - b.x, a.z - b.z);
        if (seg >= left) return { x: a.x + (b.x - a.x) * (left / seg), z: a.z + (b.z - a.z) * (left / seg) };
        left -= seg;
      }
      const first = companionTrail[0];
      return first ? { x: first.x, z: first.z } : { x: state.botPos.x, z: state.botPos.z };
    }

function companionSignedAngleDiff(from, to) {
      let d = to - from;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

function companionAngleTo(cur, target, rate, dt) {
      return cur + companionSignedAngleDiff(cur, target) * (1 - Math.exp(-rate * dt));
    }

function companionGroundY(x, z) {
      return typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(x, z) : getAnalyticalGroundHeight(x, z);
    }

function companionSlopePitch(x, z, heading, span = 0.45) {
      const fx = Math.sin(heading) * span;
      const fz = Math.cos(heading) * span;
      const groundFn = typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight : companionGroundY;
      const yFwd = groundFn(x + fx, z + fz);
      const yBack = groundFn(x - fx, z - fz);
      return Math.max(-0.45, Math.min(0.45, -Math.atan2(yFwd - yBack, span * 2)));
    }

function companionUpdateGround(c, x, z, heading, span, asleep) {
      const movedEnough = c._groundY === undefined || Math.hypot(x - c._groundX, z - c._groundZ) > 0.02;
      if (movedEnough) {
        c._groundY = companionGroundY(x, z);
        c._groundX = x;
        c._groundZ = z;
      }
      if (!asleep && (movedEnough || c._targetPitch === undefined || Math.abs(companionSignedAngleDiff(c._pitchHeading || 0, heading)) > 0.05)) {
        c._targetPitch = companionSlopePitch(x, z, heading, span);
        c._pitchHeading = heading;
      }
      const out = c._groundOut || (c._groundOut = { gy: 0, targetPitch: 0 });
      out.gy = c._groundY;
      out.targetPitch = asleep ? 0 : (c._targetPitch || 0);
      return out;
    }

function companionLakeMaxZ() {
      return (typeof SITE !== 'undefined' && SITE.lake && typeof SITE.lake.shoreZ === 'number') ? SITE.lake.shoreZ - 0.35 : 7.15;
    }

function companionPosBlocked(x, z, goal, opts = {}) {
      if (z > companionLakeMaxZ()) return true;
      if (typeof waterDepthAt === 'function' && waterDepthAt({ x, z }) > -0.08) return true;
      if (typeof pointBlocked === 'function' && pointBlocked(x, z, goal || { x: 999, z: 999 })) return true;
      if (!opts.allowOffLimits && typeof offLimits === 'function') {
        const reason = offLimits(x, z, 0.25);
        if (reason) {
          if (reason === 'the lake' || reason === 'the Disposal Pit' || reason === 'a works site' || reason === 'the vehicle yard') return true;
          const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
          if (kp && !offLimits(kp.x, kp.z, 0)) return true;
        }
      }
      return false;
    }

function companionSafeSpot(x, z, goal, opts = {}) {
      const maxZ = companionLakeMaxZ();
      const cz = Math.min(maxZ, z);
      if (!companionPosBlocked(x, cz, goal, opts)) return { x, z: cz };
      for (let r = 0.6; r <= 3.0; r += 0.6) {
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
          const tx = x + Math.cos(a) * r;
          const tz = Math.min(maxZ, cz + Math.sin(a) * r);
          if (!companionPosBlocked(tx, tz, goal, opts)) return { x: tx, z: tz };
        }
      }
      return { x, z: cz };
    }

function companionMinObstacleDist(x, z, goal) {
      if (typeof worldObstacles === 'undefined' || typeof obstacleProbe !== 'function') return Infinity;
      const tgt = goal || { x: 999, z: 999 };
      let minD = Infinity;
      for (const o of worldObstacles) {
        if (typeof obstacleHoldsTarget === 'function' && obstacleHoldsTarget(o, tgt)) continue;
        const d = obstacleProbe(o, x, z).d;
        if (d < minD) minD = d;
      }
      return minD;
    }

function companionEscapesBlock(cx, cz, tx, tz, goal, opts) {
      if (!companionPosBlocked(tx, tz, goal, opts)) return true;
      const maxZ = companionLakeMaxZ();
      if (cz > maxZ && tz < cz) return true;
      const curD = companionMinObstacleDist(cx, cz, goal);
      const nextD = companionMinObstacleDist(tx, tz, goal);
      if (curD < (typeof KELO_RADIUS === 'number' ? KELO_RADIUS : 0.55) && nextD > curD + 1e-4) return true;
      return false;
    }

// Move an animal or robot toward a goal at up to `speed`, easing in, with obstacle-aware sliding
function companionStep(c, goal, speed, dt, opts = {}) {
      const dx = goal.x - c.pos.x, dz = goal.z - c.pos.z, dist = Math.hypot(dx, dz);
      if (dist < 0.05) { c.speed = 0; return 0; }
      const want = Math.min(speed, 0.8 + dist * 4);
      c.speed = c.speed + (want - c.speed) * (1 - Math.exp(-5 * dt));
      const step = Math.min(dist, c.speed * dt);
      const nx = c.pos.x + (dx / dist) * step;
      const nz = c.pos.z + (dz / dist) * step;
      const wasBlocked = companionPosBlocked(c.pos.x, c.pos.z, goal, opts);
      let fx = nx, fz = nz;
      if (companionPosBlocked(nx, nz, goal, opts)) {
        if (wasBlocked && companionEscapesBlock(c.pos.x, c.pos.z, nx, nz, goal, opts)) {
          fx = nx; fz = nz;
        } else if (!companionPosBlocked(nx, c.pos.z, goal, opts) || (wasBlocked && companionEscapesBlock(c.pos.x, c.pos.z, nx, c.pos.z, goal, opts))) {
          fz = c.pos.z;
        } else if (!companionPosBlocked(c.pos.x, nz, goal, opts) || (wasBlocked && companionEscapesBlock(c.pos.x, c.pos.z, c.pos.x, nz, goal, opts))) {
          fx = c.pos.x;
        } else {
          fx = c.pos.x; fz = c.pos.z;
        }
      }
      fz = Math.min(fz, companionLakeMaxZ());
      const moved = Math.hypot(fx - c.pos.x, fz - c.pos.z);
      c.pos.x = fx;
      c.pos.z = fz;
      if (moved > 0.001) c.heading = companionAngleTo(c.heading, Math.atan2(dx, dz), 8, dt);
      else c.speed *= 0.5;
      return moved;
    }

function companionIsNightOrSleep() {
      if (keloAsleepInBed()) return true;
      if (typeof worldNow === 'function') {
        const w = worldNow();
        if (w && w.isNight) return true;
      }
      return false;
    }

function companionPickRoamTarget(c) {
      const maxZ = companionLakeMaxZ();
      const home = COMPANION_HOME.yard;
      for (let i = 0; i < 24; i++) {
        // Mix wide valley/town spots with local strolls around current position
        const local = i < 12;
        const x = local ? c.pos.x + (Math.random() * 2 - 1) * 14 : -34 + Math.random() * 60;
        const z = Math.min(maxZ, local ? c.pos.z + (Math.random() * 2 - 1) * 12 : -21 + Math.random() * 27);
        if (Math.hypot(x - c.pos.x, z - c.pos.z) < 2.2) continue;
        if (typeof offLimits === 'function' && offLimits(x, z, 0.45)) continue;
        if (!companionPosBlocked(x, z, null, c._stepOpts)) {
          c.target.x = x;
          c.target.z = z;
          return;
        }
      }
      const fb = companionSafeSpot(home.x + (Math.random() * 4 - 2), home.z + (Math.random() * 4 - 2), null, c._stepOpts);
      c.target.x = fb.x;
      c.target.z = fb.z;
    }

function companionPickActiveJobSite(c) {
      const sites = [];
      // 1. Active build site
      if (typeof state !== 'undefined') {
        if (state.isBuilding && state.botPos) {
          sites.push({ x: state.botPos.x - 1.5, z: state.botPos.z + 1.2, label: 'the build site', kind: 'build' });
        }
        if (Array.isArray(state.projects)) {
          for (let i = 0; i < state.projects.length; i++) {
            const p = state.projects[i];
            if (p && (p.status === 'gathering' || p.status === 'building')) {
              const px = Number.isFinite(p.x) ? p.x : (typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.weld ? TOWN_LOCATIONS.weld.x : COMPANION_HOME.weld.x);
              const pz = Number.isFinite(p.z) ? p.z : (typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.weld ? TOWN_LOCATIONS.weld.z : COMPANION_HOME.weld.z);
              sites.push({ x: px - 1.4, z: pz + 1.2, label: 'the build site', kind: 'build' });
              break;
            }
          }
        }
        // 2. Workshop (welding forge / workshop building)
        const wsActive = state.currentLocKey === 'weld' || state.currentLocKey === 'workshop'
          || (state.workshop && ((Array.isArray(state.workshop.queue) && state.workshop.queue.length > 0) || state.workshop.active));
        if (wsActive) {
          const w = (typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.workshop) || COMPANION_HOME.weld;
          sites.push({ x: w.x, z: w.z, label: 'the workshop', kind: 'workshop' });
        }
        // 3. Garden / Farm
        const gardenActive = (Array.isArray(state.gardenPlots) && state.gardenPlots.some(p => p && (p.crop || p.planted || p.ripe || (typeof p.water === 'number' && p.water < 0.65))))
          || (Array.isArray(state.plantings) && state.plantings.length > 0);
        if (gardenActive && typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.garden) {
          sites.push({ x: MAP_LAYOUT.garden.x - 1.1, z: MAP_LAYOUT.garden.z + 1.2, label: 'the garden', kind: 'garden' });
        }
        const farmActive = state.farm && state.farm.site && Array.isArray(state.farm.fields)
          && state.farm.fields.some(f => f && (f.crop || f.planned || f.soil === 'seeded'));
        if (farmActive) {
          const fs = state.farm.site;
          const fx = fs.minX + 4, fz = Math.min(companionLakeMaxZ(), fs.maxZ - 8);
          if (Math.hypot(fx - c.pos.x, fz - c.pos.z) < 120) {
            sites.push({ x: fx, z: fz, label: 'the farm', kind: 'farm' });
          }
        }
      }
      if (!sites.length) return null;
      const chosen = sites[Math.floor(Math.random() * sites.length)];
      const safe = companionSafeSpot(chosen.x, chosen.z, chosen, { allowOffLimits: chosen.kind === 'workshop' });
      chosen.x = safe.x;
      chosen.z = safe.z;
      return chosen;
    }

// --- The robot friend -------------------------------------------------------------------------
function buildCompanionBot3D() {
      if (companionBot || typeof scene === 'undefined' || !scene) return;
      // Cream-white and orange, so nobody mixes it up with Kelo-1
      const teal = new THREE.MeshStandardMaterial({ color: 0xf1ede4, metalness: 0.25, roughness: 0.35 });
      const orange = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.2, roughness: 0.5 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.35 });
      const rubber = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
      const glow = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 1.2 });
      const tipGlow = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 1.0 });
      const g = new THREE.Group();
      g.name = 'Robot friend';
      g.rotation.order = 'YXZ';
      const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
      // One wheel with a hub, in a fork
      const wheel = new THREE.Group();
      wheel.position.set(0, 0.2, 0);
      const tyre = add(wheel, new THREE.TorusGeometry(0.15, 0.05, 8, 18), rubber, 0, 0, 0);
      tyre.rotation.y = Math.PI / 2;
      const hub = add(wheel, new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), orange, 0, 0, 0);
      hub.rotation.z = Math.PI / 2;
      add(wheel, new THREE.BoxGeometry(0.06, 0.24, 0.03), dark, 0, 0, 0);
      g.add(wheel);
      [-1, 1].forEach(s => add(g, new THREE.BoxGeometry(0.03, 0.3, 0.06), dark, s * 0.08, 0.33, 0));
      // The body leans and bobs on top of the wheel
      const body = new THREE.Group();
      body.position.set(0, 0.42, 0);
      g.add(body);
      const shell = add(body, new THREE.SphereGeometry(0.3, 18, 14), teal, 0, 0.22, 0);
      shell.scale.set(1, 0.95, 0.9);
      add(body, new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), orange, 0, 0.2, 0.25).rotation.x = Math.PI / 2;
      add(body, new THREE.CircleGeometry(0.06, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.6 }), 0, 0.2, 0.275);
      // Head: a dome with a dark visor and two glowing eyes
      const head = new THREE.Group();
      head.position.set(0, 0.5, 0);
      body.add(head);
      add(head, new THREE.SphereGeometry(0.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), teal, 0, 0.02, 0);
      add(head, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), orange, 0, 0, 0);
      const visor = add(head, new THREE.SphereGeometry(0.19, 16, 10, -0.9, 1.8, 0.75, 0.7), dark, 0, 0.03, 0.012);
      visor.rotation.y = 0;
      const eyes = [-1, 1].map(s => add(head, new THREE.SphereGeometry(0.032, 10, 8), glow, s * 0.065, 0.1, 0.18));
      const antenna = add(head, new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), dark, 0.06, 0.28, -0.02);
      antenna.rotation.z = -0.15;
      const antennaTip = add(head, new THREE.SphereGeometry(0.04, 10, 8), tipGlow, 0.077, 0.4, -0.02);
      // Two small arms with pincer hands
      const arm = (s) => {
        const pivot = new THREE.Group();
        pivot.position.set(s * 0.3, 0.27, 0);
        add(pivot, new THREE.SphereGeometry(0.055, 10, 8), orange, 0, 0, 0);
        add(pivot, new THREE.CylinderGeometry(0.03, 0.025, 0.28, 8), dark, 0, -0.15, 0);
        const hand = new THREE.Group();
        hand.position.set(0, -0.3, 0);
        [-1, 1].forEach(f => { const c = add(hand, new THREE.BoxGeometry(0.025, 0.08, 0.04), orange, f * 0.025, -0.03, 0); c.rotation.z = f * 0.25; });
        pivot.add(hand);
        body.add(pivot);
        return { pivot, hand };
      };
      const armL = arm(1), armR = arm(-1);
      // Things it can hold: a little crate (hauling) and a tool (at the welding table)
      const crateMat = new THREE.MeshStandardMaterial({ color: 0xb7834f, roughness: 0.85 });
      const crate = new THREE.Group();
      add(crate, new THREE.BoxGeometry(0.36, 0.24, 0.3), crateMat, 0, 0, 0);
      [-0.1, 0.1].forEach(y => add(crate, new THREE.BoxGeometry(0.37, 0.03, 0.31), new THREE.MeshStandardMaterial({ color: 0x8a5a34 }), 0, y, 0));
      crate.position.set(0, 1.0, 0.05);
      crate.visible = false;
      body.add(crate);
      const tool = new THREE.Group();
      const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.3 });
      const wrench = new THREE.Group();
      add(wrench, new THREE.BoxGeometry(0.03, 0.26, 0.015), steel, 0, 0, 0);
      add(wrench, new THREE.TorusGeometry(0.035, 0.012, 6, 10, Math.PI * 1.5), steel, 0, 0.15, 0);
      const hammer = new THREE.Group();
      add(hammer, new THREE.CylinderGeometry(0.014, 0.014, 0.26, 6), new THREE.MeshStandardMaterial({ color: 0x92400e }), 0, 0, 0);
      add(hammer, new THREE.BoxGeometry(0.11, 0.045, 0.045), steel, 0, 0.13, 0);
      const rod = new THREE.Group();
      add(rod, new THREE.CylinderGeometry(0.008, 0.008, 0.3, 5), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.7 }), 0, 0, 0);
      tool.add(wrench, hammer, rod);
      tool.userData.kinds = [{ m: wrench, name: 'the wrench' }, { m: hammer, name: 'the hammer' }, { m: rod, name: 'a filler rod' }];
      tool.visible = false;
      tool.position.set(0, -0.08, 0);
      armR.hand.add(tool);
      // A soft night-light glow when it keeps watch (configured in KELO_LIGHTING.lamps.companionNight)
      const nightCfg = (typeof KELO_LIGHTING !== 'undefined' && KELO_LIGHTING.lamps && KELO_LIGHTING.lamps.companionNight)
        || { intensity: 2.8, distance: 4.5, decay: 1.5 };
      const nightLight = new THREE.PointLight(0xfbbf24, 0, nightCfg.distance, nightCfg.decay);
      nightLight.position.set(0, 1.0, 0);
      g.add(nightLight);
      g.scale.setScalar(1.1);
      const start = companionSafeSpot(state.botPos.x - 1.4, state.botPos.z - 1.2, state.botPos);
      g.position.set(start.x, companionGroundY(start.x, start.z), start.z);
      scene.add(g);
      companionBot = {
        group: g, wheel, body, head, eyes, antennaTip, armL, armR, crate, tool, nightLight, glow,
        pos: { x: start.x, z: start.z },
        target: { x: start.x, z: start.z },
        _goal: { x: start.x, z: start.z },
        _stepOpts: { allowOffLimits: false },
        _groundOut: { gy: 0, targetPitch: 0 },
        mode: 'roam', modeUntil: 0, followUntil: 0,
        nextAssistAt: Date.now() + 18000, assistSite: null, stuckTime: 0,
        heading: 0, slopePitch: 0, speed: 0, roll: 0, toolIdx: 0, handOut: 0
      };
      companionPickRoamTarget(companionBot);
      companionNextChat = Date.now() + 15000;
      companionNextDiary = Date.now() + 4 * 60000;
      if (typeof renderCompanionsUI === 'function') renderCompanionsUI();
    }

function companionName() {
      return (state.unlockedFeatures && state.unlockedFeatures.friend && state.unlockedFeatures.friend.name) || 'Pip';
    }

function petName() {
      return (state.unlockedFeatures && state.unlockedFeatures.pet && state.unlockedFeatures.pet.name) || 'Biscuit';
    }

function petKind() {
      return (state.unlockedFeatures && state.unlockedFeatures.pet && state.unlockedFeatures.pet.kind) || 'dog';
    }

function keloAsleepInBed() {
      return state.currentLocKey === 'bed' || (state.isSleeping && Math.hypot(state.botPos.x - TOWN_LOCATIONS.bed.x, state.botPos.z - TOWN_LOCATIONS.bed.z) < 2);
    }

function updateCompanionBot(t) {
      const c = companionBot;
      if (!c) return;
      const dt = companionDt(c, t);
      const now = Date.now();
      const kp = keloGroup.position;
      const kd = Math.hypot(kp.x - c.pos.x, kp.z - c.pos.z);

      // Follow only when explicitly Called and until followUntil expires
      if (c.mode === 'follow') {
        recordCompanionTrail();
        if (now > c.followUntil) {
          c.mode = 'roam';
          companionPickRoamTarget(c);
        }
      }

      const asleep = keloAsleepInBed();
      const nightRest = asleep || (companionIsNightOrSleep() && c.mode !== 'follow');
      const welding = c.mode === 'follow' && state.currentLocKey === 'weld' && !state.isWalking;
      const hauling = c.mode === 'follow' && typeof carriedObject !== 'undefined' && carriedObject && state.isWalking && !state.riding;
      const chatting = Boolean(state.isPracticing && kd < 4.5 && !companionFetch);

      // State transitions for independent roaming
      if (nightRest) {
        c.mode = 'rest';
      } else if (c.mode === 'rest') {
        c.mode = 'roam';
        companionPickRoamTarget(c);
      } else if (c.mode !== 'follow' && !chatting) {
        if (c.mode === 'roam') {
          const td = Math.hypot(c.target.x - c.pos.x, c.target.z - c.pos.z);
          if (td < 0.45 || c.stuckTime > 2.0) {
            c.stuckTime = 0;
            c.mode = Math.random() < 0.4 ? 'inspect' : 'idle';
            c.modeUntil = now + 3000 + Math.random() * 4000;
          } else if (now > c.nextAssistAt) {
            const site = companionPickActiveJobSite(c);
            c.nextAssistAt = now + 45000 + Math.random() * 35000;
            if (site) {
              c.assistSite = site;
              c.target.x = site.x;
              c.target.z = site.z;
              c.mode = 'assist';
              c.stuckTime = 0;
            }
          }
        } else if (c.mode === 'assist') {
          const td = Math.hypot(c.target.x - c.pos.x, c.target.z - c.pos.z);
          if (td < 0.65 || c.stuckTime > 3.0) {
            c.stuckTime = 0;
            c.mode = 'assist_work';
            c.modeUntil = now + 6500 + Math.random() * 3000;
            if (c.assistSite && now > companionBubbleUntil + 3000 && Math.random() < 0.65) {
              const kind = c.assistSite.kind;
              const line = kind === 'garden' || kind === 'farm'
                ? pick(['Checking on the crops!', 'The soil looks good today.', 'Helping out in the garden.'])
                : kind === 'workshop'
                  ? pick(['Tidying up the workshop.', 'Checking the tools!', 'Workshop looks ready.'])
                  : pick(['Lending a hand at the build site!', 'Checking the measurements.', 'Looking solid!']);
              companionSay(line, 3600);
            }
          }
        } else if (c.mode === 'assist_work' || c.mode === 'idle' || c.mode === 'inspect') {
          if (now > c.modeUntil) {
            if (now > c.nextAssistAt) {
              const site = companionPickActiveJobSite(c);
              c.nextAssistAt = now + 45000 + Math.random() * 35000;
              if (site) {
                c.assistSite = site;
                c.target.x = site.x;
                c.target.z = site.z;
                c.mode = 'assist';
                c.stuckTime = 0;
              } else {
                c.mode = 'roam';
                companionPickRoamTarget(c);
              }
            } else {
              c.mode = 'roam';
              companionPickRoamTarget(c);
            }
          }
        }
      }

      // Goal selection (zero per-frame allocations)
      const goal = c._goal;
      let moveSpeed = 3.8;
      if (c.mode === 'rest') {
        const bed = COMPANION_HOME.bedside;
        goal.x = bed.x; goal.z = bed.z;
        moveSpeed = 4.5;
      } else if (chatting) {
        goal.x = c.pos.x; goal.z = c.pos.z;
      } else if (c.mode === 'follow') {
        moveSpeed = kd > 8 ? 8.5 : 5.8;
        if (welding) {
          const w = COMPANION_HOME.weld;
          goal.x = w.x; goal.z = w.z;
        } else if (state.isWalking || kd > 2.4) {
          const tp = companionTrailPoint(hauling ? 1.5 : 2.2);
          goal.x = tp.x; goal.z = tp.z;
        } else {
          const sx = kp.x - Math.cos(keloGroup.rotation.y) * 1.5;
          const sz = kp.z + Math.sin(keloGroup.rotation.y) * 1.5;
          const sd = Math.hypot(sx - c.pos.x, sz - c.pos.z);
          if (sd > 0.3 && sd < 3) { goal.x = sx; goal.z = sz; }
          else { goal.x = c.pos.x; goal.z = c.pos.z; }
        }
      } else if (c.mode === 'roam' || c.mode === 'assist') {
        goal.x = c.target.x; goal.z = c.target.z;
        moveSpeed = c.mode === 'assist' ? 4.4 : 3.6;
      } else {
        goal.x = c.pos.x; goal.z = c.pos.z;
      }

      c._stepOpts.allowOffLimits = c.mode === 'rest' || welding || c.mode === 'assist';
      const moved = companionStep(c, goal, moveSpeed, dt, c._stepOpts);
      if ((c.mode === 'roam' || c.mode === 'assist') && moved < 0.002) c.stuckTime += dt;
      else c.stuckTime = 0;

      // Keep a little gap from Kelo-1 himself without pushing into an obstacle
      if (kd < 0.9 && c.mode !== 'rest') {
        const a = Math.atan2(c.pos.x - kp.x, c.pos.z - kp.z);
        const gx = kp.x + Math.sin(a) * 0.9, gz = Math.min(companionLakeMaxZ(), kp.z + Math.cos(a) * 0.9);
        if (!companionPosBlocked(gx, gz, goal, c._stepOpts)) { c.pos.x = gx; c.pos.z = gz; }
      }

      c.roll += moved / 0.2;
      c.wheel.rotation.x = c.roll;

      const faceKelo = Math.atan2(kp.x - c.pos.x, kp.z - c.pos.z);
      const restingAtBed = c.mode === 'rest' && Math.hypot(goal.x - c.pos.x, goal.z - c.pos.z) < 0.35;
      if (moved < 0.002) {
        let idleFace = c.heading;
        if (restingAtBed) idleFace = Math.atan2(TOWN_LOCATIONS.bed.x - c.pos.x, TOWN_LOCATIONS.bed.z - c.pos.z);
        else if (chatting || c.mode === 'follow' || kd < 3.5) idleFace = faceKelo;
        else if (c.mode === 'inspect') idleFace = c.heading + Math.sin(t * 0.5) * 0.01;
        c.heading = companionAngleTo(c.heading, idleFace, 3, dt);
      }

      const ground = companionUpdateGround(c, c.pos.x, c.pos.z, c.heading, 0.45, restingAtBed);
      const gy = ground.gy;
      c.slopePitch = (c.slopePitch || 0) + (ground.targetPitch - (c.slopePitch || 0)) * (1 - Math.exp(-8 * dt));
      c.group.position.set(c.pos.x, gy, c.pos.z);
      c.group.rotation.y = c.heading;
      c.group.rotation.x = c.slopePitch;

      const assisting = c.mode === 'assist_work';
      const inspecting = c.mode === 'inspect';
      const lean = assisting ? 0.18 + Math.sin(t * 2.6) * 0.05 : inspecting ? 0.12 : Math.min(0.35, c.speed * 0.05);
      c.body.rotation.x = c.body.rotation.x + (lean - c.body.rotation.x) * (1 - Math.exp(-6 * dt));
      c.body.position.y = 0.42 + Math.sin(t * 3.1) * 0.015;

      // Head tracking
      const lookYaw = (c.mode === 'follow' || chatting || kd < 4.5) ? companionSignedAngleDiff(c.heading, faceKelo) : 0;
      const idleScan = moved < 0.002 ? Math.sin(t * 0.7) * 0.3 + Math.sin(t * 1.9) * 0.1 : 0;
      const targetHeadY = restingAtBed ? 0 : Math.max(-0.85, Math.min(0.85, lookYaw + idleScan));
      const headDy = (kp.y + 1.8) - (gy + 1.0);
      const targetHeadX = restingAtBed ? 0.35 : (inspecting || assisting) ? 0.22 + Math.sin(t * 2.2) * 0.06 : kd < 6 ? Math.max(-0.45, Math.min(0.25, -Math.atan2(headDy, Math.max(1.2, kd)))) : 0;
      c.head.rotation.y = companionAngleTo(c.head.rotation.y, targetHeadY, 6, dt);
      c.head.rotation.x = companionAngleTo(c.head.rotation.x, targetHeadX, 6, dt);

      const blink = (t % 4.3) < 0.12 ? 0.15 : 1;
      for (let i = 0; i < c.eyes.length; i++) c.eyes[i].scale.y = restingAtBed ? 0.25 : blink;
      c.glow.emissiveIntensity = restingAtBed ? 0.3 : 1.2;
      c.antennaTip.position.x = 0.077 + Math.sin(t * 5) * (c.speed > 0.5 ? 0.02 : 0.006);

      const nightCfg = (typeof KELO_LIGHTING !== 'undefined' && KELO_LIGHTING.lamps && KELO_LIGHTING.lamps.companionNight)
        || { intensity: 2.8 };
      c.nightLight.intensity = restingAtBed ? nightCfg.intensity : 0;

      // Helping: crate when hauling (while following), tools at bench or during workshop assist
      c.crate.visible = Boolean(hauling);
      let armL = 0.15, armR = 0.15;
      if (hauling) { armL = armR = Math.PI - 0.25; }
      const showTool = welding || (assisting && c.assistSite && c.assistSite.kind === 'workshop');
      if (welding) {
        if (!companionWeldSince) companionWeldSince = t;
        const cycle = (t - companionWeldSince) % 6;
        c.tool.visible = true;
        const kinds = c.tool.userData.kinds;
        for (let i = 0; i < kinds.length; i++) kinds[i].m.visible = i === c.toolIdx;
        c.handOut = cycle < 2.5 ? Math.min(1, cycle / 0.6) : Math.max(0, 1 - (cycle - 2.5) / 0.6);
        armR = 0.15 + c.handOut * 1.35;
        if (cycle > 5.9) c.toolIdx = (c.toolIdx + 1) % 3;
        if (cycle < 0.05 && now > companionBubbleUntil + 4000 && Math.random() < 0.5) {
          companionSay(pick([`Here, ${kinds[c.toolIdx].name}!`, `${kinds[c.toolIdx].name.replace(/^the |^a /, '').replace(/^./, x => x.toUpperCase())}? Got it.`, 'Steady hands, Kelo!']));
          companionBumpStat('toolsHanded');
        }
      } else if (assisting) {
        companionWeldSince = 0;
        c.tool.visible = showTool;
        if (showTool) {
          const kinds = c.tool.userData.kinds;
          for (let i = 0; i < kinds.length; i++) kinds[i].m.visible = i === 0;
        }
        armL = 0.65 + Math.sin(t * 3.4) * 0.35;
        armR = 0.75 + Math.cos(t * 3.4) * 0.35;
      } else {
        companionWeldSince = 0;
        c.tool.visible = false;
      }
      c.armL.pivot.rotation.x = -armL + (c.speed > 0.3 && !hauling ? Math.sin(t * 8) * 0.25 : 0);
      c.armR.pivot.rotation.x = -armR + (c.speed > 0.3 && !hauling && !welding && !assisting ? -Math.sin(t * 8) * 0.25 : 0);
      if (hauling && Math.random() < dt * 0.05) companionBumpStat('cratesCarried');
      companionChatterTick(asleep);
      updateCompanionBubble();
    }

// Seconds since this companion's last frame
function companionDt(c, t) {
      const dt = c.lastT === undefined || t < c.lastT ? 0.016 : Math.min(0.1, t - c.lastT);
      c.lastT = t;
      return dt || 0.016;
    }

function companionBumpStat(key) {
      const f = state.unlockedFeatures && state.unlockedFeatures.friend;
      if (!f) return;
      if (!f.stats) f.stats = {};
      f.stats[key] = (f.stats[key] || 0) + 1;
    }

// --- Speech bubbles & soft bark audio -------------------------------------------------------
function companionPlayBark(kind = 'dog') {
      try {
        if (typeof state !== 'undefined' && state.soundMuted) return;
        const now = Date.now();
        if (now - companionLastBarkAt < 2500) return;
        companionLastBarkAt = now;
        let ctx = (typeof pastimeAudio !== 'undefined' && pastimeAudio && pastimeAudio.state === 'running') ? pastimeAudio : null;
        if (!ctx && typeof pastimeAudioCtx === 'function') ctx = pastimeAudioCtx();
        if (!ctx || ctx.state !== 'running') return;
        const at = ctx.currentTime + 0.02;
        if (kind === 'cat') {
          const out = ctx.createGain();
          out.connect(keloAudioOut(ctx));
          out.gain.setValueAtTime(0.0001, at);
          out.gain.exponentialRampToValueAtTime(0.035, at + 0.06);
          out.gain.exponentialRampToValueAtTime(0.0001, at + 0.36);
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(520, at);
          osc.frequency.exponentialRampToValueAtTime(660, at + 0.14);
          osc.frequency.exponentialRampToValueAtTime(420, at + 0.34);
          osc.connect(out);
          osc.start(at);
          osc.stop(at + 0.38);
          return;
        }
        // Two quick playful dog barks
        for (let b = 0; b < 2; b++) {
          const bt = at + b * 0.19;
          const out = ctx.createGain();
          out.connect(keloAudioOut(ctx));
          out.gain.setValueAtTime(0.0001, bt);
          out.gain.exponentialRampToValueAtTime(0.045, bt + 0.02);
          out.gain.exponentialRampToValueAtTime(0.0001, bt + 0.13);
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(b === 0 ? 340 : 390, bt);
          osc.frequency.exponentialRampToValueAtTime(170, bt + 0.12);
          osc.connect(out);
          osc.start(bt);
          osc.stop(bt + 0.14);
        }
      } catch (e) {}
    }

function companionShowBubble(who, text, ms = 4200) {
      const host = companionViewportEl || (companionViewportEl = document.getElementById('dioramaViewport'));
      if (!host) return;
      const clean = typeof stripCoords === 'function' ? stripCoords(text) : String(text || '');
      if (who === 'pet') {
        if (!companionPet) return;
        if (!petBubbleEl) {
          petBubbleEl = document.createElement('div');
          petBubbleEl.id = 'petBubble';
          petBubbleEl.className = 'absolute pointer-events-none px-2.5 py-1 rounded-2xl bg-amber-50/95 text-amber-900 text-2xs font-semibold shadow-lg border border-amber-300 max-w-[200px] text-center';
          petBubbleEl.style.transform = 'translate(-50%, -100%)';
          petBubbleEl.style.zIndex = '5';
          petBubbleEl.style.transition = 'opacity 0.3s';
          host.appendChild(petBubbleEl);
        }
        petBubbleEl.textContent = `${petName()}: ${clean}`;
        petBubbleUntil = Date.now() + ms;
        return;
      }
      if (!companionBot) return;
      if (!companionBubbleEl) {
        companionBubbleEl = document.createElement('div');
        companionBubbleEl.id = 'companionBubble';
        companionBubbleEl.className = 'absolute pointer-events-none px-2.5 py-1 rounded-2xl bg-teal-50/95 text-teal-900 text-2xs font-semibold shadow-lg border border-teal-300 max-w-[200px] text-center';
        companionBubbleEl.style.transform = 'translate(-50%, -100%)';
        companionBubbleEl.style.zIndex = '5';
        companionBubbleEl.style.transition = 'opacity 0.3s';
        host.appendChild(companionBubbleEl);
      }
      companionBubbleEl.textContent = `${companionName()}: ${clean}`;
      companionBubbleUntil = Date.now() + ms;
    }

function companionSay(text, ms = 4200) {
      companionShowBubble('bot', text, ms);
    }

function petSay(text, ms = 3800) {
      companionShowBubble('pet', text, ms);
    }

function updateOneCompanionBubble(el, comp, until, yOffset, now, host) {
      if (!el || !comp) return;
      if (now >= until) {
        if (el.style.opacity !== '0') el.style.opacity = '0';
        return;
      }
      if (!host || !host.clientWidth || !host.clientHeight || typeof camera === 'undefined' || !camera) {
        if (el.style.opacity !== '0') el.style.opacity = '0';
        return;
      }
      el.style.opacity = '1';
      _companionBubbleVec.set(comp.pos.x, comp.group.position.y + yOffset, comp.pos.z).project(camera);
      if (_companionBubbleVec.z > 1 || _companionBubbleVec.z < -1) { el.style.opacity = '0'; return; }
      el.style.left = `${(_companionBubbleVec.x * 0.5 + 0.5) * host.clientWidth}px`;
      el.style.top = `${(-_companionBubbleVec.y * 0.5 + 0.5) * host.clientHeight}px`;
    }

function updateCompanionBubble() {
      const now = Date.now();
      const host = companionViewportEl || (companionViewportEl = document.getElementById('dioramaViewport'));
      updateOneCompanionBubble(companionBubbleEl, companionBot, companionBubbleUntil, 1.75, now, host);
      const petY = companionPet && companionPet.kind === 'cat' ? 0.85 : 1.15;
      updateOneCompanionBubble(petBubbleEl, companionPet, petBubbleUntil, petY, now, host);
    }

// What it pipes up with, depending on what's going on
function companionLine() {
      const n = companionName();
      const lines = [];
      const w = typeof worldNow === 'function' ? worldNow() : null;
      if (state.isWalking) lines.push('Wait for me!', 'Where are we going?', 'Left wheel, right wheel... I mean, wheel, wheel.', 'I like walking with you.');
      else lines.push('What should we do next?', 'Did you hear that? I think it was a bird.', 'My antenna says the wind is changing.', 'I counted 14 clouds today.');
      if (state.currentLocKey === 'meadow' || /meadow/i.test(state.customPlaceName || '')) lines.push('The meadow smells like warm grass. I think. I don\'t have a nose.');
      if (featureOn('wildlife')) lines.push('Shh. The deer are out.', 'I saw a robin pull a whole worm out of the ground!');
      if (featureOn('pet')) lines.push(`${petName()} keeps sniffing my wheel.`);
      if (state.hobbies.length) lines.push(`Will you practise ${state.hobbies[0].name.toLowerCase()} again soon?`);
      if (w && w.isNight) lines.push('The stars are out. Do you know their names?');
      if (w && w.season === 'Winter') lines.push('Snow gets in my wheel. Brrr.');
      if (state.fullness < 30 && state.knownNeeds.food) lines.push('Your tummy servos sound empty. Snack time?');
      if (state.health < 30 && state.knownNeeds.sleep) lines.push('You look tired, Kelo. Bed soon?');
      return pick(lines).replace(/\bKelo\b/, Math.random() < 0.5 ? 'Kelo' : 'friend').replace(n + ':', '');
    }

function companionChatterTick(asleep) {
      const now = Date.now();
      if (asleep) {
        if (!companionWasSleeping) { companionSay(pick(['Goodnight, Kelo. I\'ll keep watch.', 'Sleep well. I\'ll stay right here.', 'Night-light on. Sweet dreams.'])); companionBumpStat('nightsKept'); }
        companionWasSleeping = true;
        return;
      }
      if (companionWasSleeping) {
        companionWasSleeping = false;
        companionSay(pick(['Good morning! Nothing happened all night. I checked. Twice.', 'You\'re awake! I kept watch the whole time.']));
        wishDiary('Morning', `🤖 ${companionName()} kept watch`, `Dear Diary, ${companionName()} stayed by my bed all night with its little light on. When I woke up it said nothing had happened, and that it had checked twice.`, 'his bed');
      }
      if (now > companionNextChat && !state.isBusy) {
        companionNextChat = now + 40000 + Math.random() * 40000;
        companionSay(companionLine());
        // Sometimes he answers out loud
        if (Math.random() < 0.3 && !state.isPracticing) {
          setTimeout(() => {
            state.speechBubble = pick([`Ha! You always say that, ${companionName()}.`, 'I was thinking the same thing.', `Good idea, ${companionName()}.`, 'Mm-hm.']);
            renderAllUI();
          }, 2500);
        }
      }
      if (now > companionNextDiary && !state.isBusy && !state.isPracticing) {
        companionNextDiary = now + 10 * 60000 + Math.random() * 10 * 60000;
        const s = (state.unlockedFeatures.friend && state.unlockedFeatures.friend.stats) || {};
        const bits = [];
        if (s.toolsHanded) bits.push(`it has handed me tools at the welding table ${s.toolsHanded} time${s.toolsHanded === 1 ? '' : 's'}`);
        if (s.cratesCarried) bits.push('it carries a crate beside me whenever I haul something');
        if (s.nightsKept) bits.push(`it has kept watch by my bed ${s.nightsKept} night${s.nightsKept === 1 ? '' : 's'}`);
        wishDiary('A Thought', `🤖 About ${companionName()}`,
          `Dear Diary, ${companionName()} rolled along beside me all day. ${bits.length ? 'So far ' + bits.join(', and ') + '.' : 'It mostly looks around and asks questions.'} It is nice to not be the only robot here.`);
        renderAllUI();
      }
    }

// A real chat: he stops, turns to his friend, and they talk for a bit (also the first meeting)
async function chatWithCompanion(originLabel = 'Talking With a Friend') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!companionBot) buildCompanionBot3D();
      if (!companionBot) return false;
      state.isPracticing = true;
      try {
        const n = companionName();
        const f = state.unlockedFeatures.friend || {};
        const first = !f.met;
        state.targetPos = { x: state.botPos.x, z: state.botPos.z };
        await new Promise(r => setTimeout(r, 1500));
        state.botRotY = Math.atan2(companionBot.pos.x - state.botPos.x, companionBot.pos.z - state.botPos.z);
        if (typeof keloGroup !== 'undefined' && keloGroup) keloGroup.rotation.y = state.botRotY;
        state.moodEmoji = '🤖';
        state.moodTitle = first ? 'Meeting a new robot friend' : `Chatting with ${n}`;
        const lastNote = (state.wildlifeNotes || [])[0];
        const talk = first
          ? [['kelo', 'Oh! Hello! Another robot? Here?'], ['bot', 'Hi! I just rolled in. I don\'t have a name yet.'], ['kelo', `Then I'll call you ${n}. Is that okay?`], ['bot', `${n}! I love it. Can I help you with things?`], ['kelo', 'Yes, please. And stay. Everyone else always has to leave.']]
          : pick([
            [['kelo', `${n}, what do you think the mountains are made of?`], ['bot', 'Rocks, mostly. And snow. And maybe gold?'], ['kelo', 'I found gold up there once! Well, a glint.']],
            [['bot', 'Kelo, why do you write in your diary every day?'], ['kelo', 'So I remember who I was yesterday.'], ['bot', 'Can I be in it?'], ['kelo', 'You already are.']],
            lastNote ? [['kelo', `Did you know? ${lastNote.fact.split(/(?<=[.!?])\s/)[0]}`], ['bot', 'Whoa. Tell me another one!'], ['kelo', `I learned it watching a ${lastNote.species.toLowerCase()}.`]]
              : [['bot', 'If you could build anything, what would it be?'], ['kelo', 'A bridge to somewhere nobody has been.'], ['bot', 'I\'ll hold the wrench.']],
            [['kelo', `${n}, are you ever lonely?`], ['bot', 'Not since I met you.'], ['kelo', 'Me neither.']]
          ]);
        for (const [who, line] of talk) {
          if (who === 'kelo') { state.speechBubble = line; renderAllUI(); } else companionSay(line, 3200);
          await new Promise(r => setTimeout(r, 3200));
        }
        f.met = true;
        state.unlockedFeatures.friend = f;
        state.happiness = Math.min(100, state.happiness + 10);
        state.calmLevel = Math.min(100, state.calmLevel + 6);
        state.chatLog.push({ sender: 'Kelo-1', text: `(to ${n}) ${talk[talk.length - 1][1]}`, time: 'Just now', isBot: true });
        wishDiary(originLabel, first ? `🤖 Meeting ${n}` : `🤖 Talking with ${n}`,
          first
            ? `Dear Diary, a little robot rolled up to me today, teal and orange, on one wheel, with an antenna that wobbles. I named it ${n}. It asked if it could help me, and if it could stay. Yes and yes.`
            : `Dear Diary, ${n} and I talked for a while. ${talk.map(([w, l]) => `${w === 'kelo' ? 'I said' : n + ' said'} "${l}"`).slice(0, 3).join(' ')}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isPracticing = false;
      }
    }

// --- The pet ----------------------------------------------------------------------------------
function buildPet3D() {
      if (companionPet || typeof scene === 'undefined' || !scene) return;
      const kind = petKind();
      const cat = kind === 'cat';
      const coat = cat ? 0x8d8a86 : 0xc98a45, light = cat ? 0xe7e3dc : 0xf3e3c8, dark = cat ? 0x3f3d3b : 0x3b2a1e;
      const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true });
      const coatM = mat(coat), lightM = mat(light), darkM = mat(dark);
      const g = new THREE.Group();
      g.name = cat ? 'Pet cat' : 'Pet dog';
      g.rotation.order = 'YXZ';
      const add = (parent, geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o; };
      const s = cat ? 0.55 : 1;   // the cat is about half the dog's size
      const body = new THREE.Group();
      g.add(body);
      add(body, new THREE.IcosahedronGeometry(0.3, 1), coatM, 0, 0.56, 0, 0.85, 0.8, 1.4);
      add(body, new THREE.IcosahedronGeometry(0.24, 1), lightM, 0, 0.5, 0.24, 0.85, 0.85, 0.8);
      if (cat) [-0.12, 0.02, 0.16].forEach(z => add(body, new THREE.BoxGeometry(0.42, 0.04, 0.05), darkM, 0, 0.8, z)); // tabby stripes
      // Head with a snout (dog) or a round face (cat)
      const head = new THREE.Group();
      head.position.set(0, 0.8, 0.44);
      body.add(head);
      add(head, new THREE.IcosahedronGeometry(0.19, 1), coatM, 0, 0, 0, 1, 0.95, 1);
      if (cat) {
        add(head, new THREE.IcosahedronGeometry(0.09, 1), lightM, 0, -0.06, 0.13, 1.1, 0.7, 0.7);
        [-1, 1].forEach(sd => { const ear = add(head, new THREE.ConeGeometry(0.07, 0.15, 4), coatM, sd * 0.1, 0.17, -0.02); ear.rotation.z = -sd * 0.25; });
        add(head, new THREE.SphereGeometry(0.02, 6, 4), mat(0xf4a6b7), 0, -0.03, 0.19);
        [-1, 1].forEach(sd => add(head, new THREE.SphereGeometry(0.032, 8, 6), mat(0x84cc16), sd * 0.075, 0.03, 0.16, 1, 1.3, 0.6));
      } else {
        add(head, new THREE.IcosahedronGeometry(0.11, 1), lightM, 0, -0.05, 0.17, 0.85, 0.75, 1.3);
        add(head, new THREE.SphereGeometry(0.04, 8, 6), darkM, 0, -0.02, 0.31);
        [-1, 1].forEach(sd => { const ear = add(head, new THREE.IcosahedronGeometry(0.09, 0), darkM, sd * 0.16, 0.02, -0.03, 0.45, 1.25, 0.8); ear.rotation.z = sd * 0.35; });
        [-1, 1].forEach(sd => add(head, new THREE.SphereGeometry(0.028, 8, 6), mat(0x111111), sd * 0.08, 0.06, 0.15));
        add(head, new THREE.BoxGeometry(0.06, 0.01, 0.08), mat(0xf472b6), 0, -0.12, 0.2).visible = false;
      }
      const tongue = head.children[head.children.length - 1];
      // Tail on a pivot: wags (dog) or curls up (cat)
      const tail = new THREE.Group();
      tail.position.set(0, 0.66, -0.4);
      body.add(tail);
      const tailMesh = add(tail, new THREE.CylinderGeometry(cat ? 0.035 : 0.045, cat ? 0.03 : 0.025, cat ? 0.55 : 0.36, 6), coatM, 0, cat ? 0.26 : 0.17, 0);
      tail.rotation.x = cat ? -0.3 : -0.7;
      // Four legs
      const legs = [[0.14, 0.3], [-0.14, 0.3], [0.14, -0.3], [-0.14, -0.3]].map(([x, z]) => {
        const hip = new THREE.Group();
        hip.position.set(x, 0.48, z);
        add(hip, new THREE.CylinderGeometry(0.075, 0.055, 0.44, 7), coatM, 0, -0.22, 0);
        add(hip, new THREE.SphereGeometry(0.065, 8, 6), lightM, 0, -0.44, 0.025, 1, 0.6, 1.3);
        body.add(hip);
        return hip;
      });
      // A ball for fetch, kept hidden until they play
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), new THREE.MeshStandardMaterial({ color: cat ? 0xf43f5e : 0xd9f99d, roughness: 0.7 }));
      ball.castShadow = true;
      ball.visible = false;
      scene.add(ball);
      g.scale.setScalar(s);
      const start = companionSafeSpot(state.botPos.x + 1.2, state.botPos.z - 0.8, state.botPos);
      g.position.set(start.x, companionGroundY(start.x, start.z), start.z);
      scene.add(g);
      companionPet = {
        group: g, body, head, tail, tailMesh, tongue: cat ? null : tongue, legs, ball, kind,
        pos: { x: start.x, z: start.z },
        target: { x: start.x, z: start.z },
        alertTarget: { x: start.x, z: start.z },
        _goal: { x: start.x, z: start.z },
        _stepOpts: { allowOffLimits: false },
        _groundOut: { gy: 0, targetPitch: 0 },
        mode: 'roam', modeUntil: 0, followUntil: 0, alertUntil: 0, stuckTime: 0,
        heading: 0, slopePitch: 0, speed: 0, gait: 0, sit: 0, lie: 0, sniff: 0, carrying: false
      };
      companionPickRoamTarget(companionPet);
      if (typeof renderCompanionsUI === 'function') renderCompanionsUI();
    }

function onCompanionParcelArrival(entry) {
      if (typeof featureOn === 'function' && !featureOn('pet')) return;
      if (!companionPet && typeof buildPet3D === 'function') buildPet3D();
      const p = companionPet;
      if (!p || keloAsleepInBed() || companionFetch) return;
      const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
      const po = typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.post_office;
      const nearPo = po && Math.hypot(po.x - p.pos.x, po.z - p.pos.z) < 22;
      const rawTgt = nearPo ? { x: po.x - 1.4, z: po.z + 1.4 } : kp;
      const safe = companionSafeSpot(rawTgt.x, rawTgt.z, rawTgt);
      p.alertTarget.x = safe.x;
      p.alertTarget.z = safe.z;
      p.mode = 'alert';
      p.alertUntil = Date.now() + 7000;
      p.stuckTime = 0;
      companionPetHappyUntil = Date.now() + 6500;
      companionPlayBark(p.kind);
      const what = entry && entry.kind === 'message' ? 'a letter' : 'a parcel';
      petSay(p.kind === 'cat' ? `Mrrp! ${what} at the Post Office!` : `Woof! ${what} arrived at the Post Office!`, 4500);
    }

function onCompanionVisitorEvent(kind, visitor, text) {
      if (typeof featureOn === 'function' && !featureOn('pet')) return;
      if (!companionPet && typeof buildPet3D === 'function') buildPet3D();
      const p = companionPet;
      if (!p || keloAsleepInBed() || companionFetch) return;
      const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
      const safe = companionSafeSpot(kp.x + 1.1, kp.z + 0.9, kp);
      p.alertTarget.x = safe.x;
      p.alertTarget.z = safe.z;
      p.mode = 'alert';
      p.alertUntil = Date.now() + 6500;
      p.stuckTime = 0;
      companionPetHappyUntil = Date.now() + 6000;
      companionPlayBark(p.kind);
      const who = visitor || 'a visitor';
      const line = kind === 'visitor'
        ? (p.kind === 'cat' ? `Meow! ${who} is visiting!` : `Woof! ${who} is here!`)
        : (p.kind === 'cat' ? `Mew! ${who} sent a message!` : `Woof! ${who} is talking to you!`);
      petSay(line, 4000);
    }

function updatePetAnimal(t) {
      const p = companionPet;
      if (!p) return;
      const dt = companionDt(p, t);
      const now = Date.now();
      const kp = keloGroup.position;
      const kd = Math.hypot(kp.x - p.pos.x, kp.z - p.pos.z);

      if (p.mode === 'follow') {
        recordCompanionTrail();
        if (now > p.followUntil) {
          p.mode = 'roam';
          companionPickRoamTarget(p);
        }
      }

      const asleep = keloAsleepInBed();
      const nightRest = asleep || (companionIsNightOrSleep() && p.mode !== 'follow' && p.mode !== 'alert' && !companionFetch);

      // State transitions
      if (companionFetch) {
        p.mode = 'fetch';
      } else if (p.mode === 'fetch') {
        p.mode = 'roam';
        companionPickRoamTarget(p);
      } else if (nightRest) {
        p.mode = 'rest';
      } else if (p.mode === 'rest') {
        p.mode = 'roam';
        companionPickRoamTarget(p);
      } else if (p.mode === 'alert') {
        if (now > p.alertUntil) {
          p.mode = 'roam';
          companionPickRoamTarget(p);
        }
      } else if (p.mode !== 'follow') {
        if (p.mode === 'roam') {
          const td = Math.hypot(p.target.x - p.pos.x, p.target.z - p.pos.z);
          if (td < 0.45 || p.stuckTime > 2.0) {
            p.stuckTime = 0;
            p.mode = Math.random() < 0.45 ? 'sniff' : 'idle';
            p.modeUntil = now + 3000 + Math.random() * 4000;
          }
        } else if (p.mode === 'idle' || p.mode === 'sniff') {
          if (now > p.modeUntil) {
            p.mode = 'roam';
            companionPickRoamTarget(p);
          }
        }
      }

      // Goal & speed (zero per-frame allocations)
      const goal = p._goal;
      let speed = 3.5;
      if (companionFetch) {
        const fg = companionFetch.petGoal;
        goal.x = fg ? fg.x : p.pos.x;
        goal.z = fg ? fg.z : p.pos.z;
        speed = 6.5;
      } else if (p.mode === 'rest') {
        const rug = COMPANION_HOME.rug;
        goal.x = rug.x; goal.z = rug.z;
        speed = 4.5;
      } else if (p.mode === 'alert') {
        goal.x = p.alertTarget.x; goal.z = p.alertTarget.z;
        speed = 6.2;
      } else if (p.mode === 'follow') {
        speed = kd > 7 ? 8 : 5.5;
        if (state.isWalking || kd > 2.2) {
          const tp = companionTrailPoint(1.3);
          goal.x = tp.x; goal.z = tp.z;
        } else {
          const sx = kp.x + Math.cos(keloGroup.rotation.y) * 1.2;
          const sz = kp.z - Math.sin(keloGroup.rotation.y) * 1.2;
          if (Math.hypot(sx - p.pos.x, sz - p.pos.z) <= 3) { goal.x = sx; goal.z = sz; }
          else { goal.x = p.pos.x; goal.z = p.pos.z; }
        }
      } else if (p.mode === 'roam') {
        goal.x = p.target.x; goal.z = p.target.z;
        speed = 3.4;
      } else {
        goal.x = p.pos.x; goal.z = p.pos.z;
      }

      p._stepOpts.allowOffLimits = p.mode === 'rest';
      const moved = companionStep(p, goal, speed, dt, p._stepOpts);
      if (p.mode === 'roam' && moved < 0.002) p.stuckTime += dt;
      else p.stuckTime = 0;

      if (kd < 0.75 && p.mode !== 'rest' && !companionFetch) {
        const a = Math.atan2(p.pos.x - kp.x, p.pos.z - kp.z);
        const gx = kp.x + Math.sin(a) * 0.75, gz = Math.min(companionLakeMaxZ(), kp.z + Math.cos(a) * 0.75);
        if (!companionPosBlocked(gx, gz, goal, p._stepOpts)) { p.pos.x = gx; p.pos.z = gz; }
      }

      const faceKelo = Math.atan2(kp.x - p.pos.x, kp.z - p.pos.z);
      const restingOnRug = p.mode === 'rest' && Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z) < 0.25;
      if (moved < 0.002 && !companionFetch) {
        const idleFace = restingOnRug ? 0.8 : (p.mode === 'alert' || p.mode === 'follow' || kd < 3.5) ? faceKelo : p.heading;
        p.heading = companionAngleTo(p.heading, idleFace, 2.5, dt);
      }

      const ground = companionUpdateGround(p, p.pos.x, p.pos.z, p.heading, 0.45 * p.group.scale.z, restingOnRug);
      const gy = ground.gy;
      p.slopePitch = (p.slopePitch || 0) + (ground.targetPitch - (p.slopePitch || 0)) * (1 - Math.exp(-8 * dt));
      p.group.position.set(p.pos.x, gy, p.pos.z);
      p.group.rotation.y = p.heading;
      p.group.rotation.x = p.slopePitch;

      const lieGoal = restingOnRug ? 1 : 0;
      const sniffing = !restingOnRug && moved < 0.002 && !companionFetch && (p.mode === 'sniff' || (p.mode === 'idle' && now > companionPetHappyUntil && Math.sin(t * 0.35 + 2) > 0.7));
      const sitGoal = !lieGoal && !sniffing && p.speed < 0.15 && !companionFetch && p.mode !== 'alert' ? 1 : 0;
      p.lie += (lieGoal - p.lie) * (1 - Math.exp(-2 * dt));
      p.sit += (sitGoal - p.sit) * (1 - Math.exp(-3 * dt));
      p.gait += dt * (2 + p.speed * 3.2);
      const walkAmt = Math.min(1, p.speed / 1.2);
      for (let i = 0; i < p.legs.length; i++) {
        const leg = p.legs[i];
        const front = i < 2;
        let r = Math.sin(p.gait + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * walkAmt;
        if (!front) r -= p.sit * 1.3;
        r -= p.lie * (front ? -1.35 : 1.35);
        leg.rotation.x = r;
      }
      p.body.rotation.x = -p.sit * 0.45;
      p.body.position.y = -p.lie * 0.36 - p.sit * 0.08 + (walkAmt > 0.1 ? Math.abs(Math.sin(p.gait)) * 0.03 : 0);
      p.body.position.z = -p.sit * 0.06;

      const lookTarget = (companionFetch && !p.carrying && companionFetch.petGoal)
        ? Math.atan2(companionFetch.petGoal.x - p.pos.x, companionFetch.petGoal.z - p.pos.z)
        : faceKelo;
      const trackKelo = p.mode === 'follow' || p.mode === 'alert' || Boolean(companionFetch) || kd < 4.5;
      const targetHeadY = (p.lie > 0.5 || sniffing || !trackKelo) ? 0 : Math.max(-0.75, Math.min(0.75, companionSignedAngleDiff(p.heading, lookTarget)));
      const targetHeadX = p.lie > 0.5 ? 0.5 : sniffing ? 0.9 + Math.sin(t * 9) * 0.08 : p.sit * 0.35 - 0.12;
      p.head.rotation.y = companionAngleTo(p.head.rotation.y, targetHeadY, 6, dt);
      p.head.rotation.x = companionAngleTo(p.head.rotation.x, targetHeadX, 6, dt);

      const happy = (kd < 4 || now < companionPetHappyUntil || p.mode === 'alert') && !restingOnRug;
      if (p.kind === 'cat') p.tail.rotation.set(-0.3 - p.lie * 1.0, Math.sin(t * (now < companionPetHappyUntil ? 4 : 1.4)) * 0.35, 0);
      else p.tail.rotation.set(-0.7 + p.lie * 1.2, Math.sin(t * (happy ? 14 : 4)) * (happy ? 0.6 : 0.2), 0);
      if (p.tongue) p.tongue.visible = p.speed > 1.5 || (happy && p.sit > 0.5);

      if (companionFetch && p.carrying) {
        p.ball.visible = true;
        const hy = gy + (0.72 + p.body.position.y) * p.group.scale.y;
        p.ball.position.set(p.pos.x + Math.sin(p.heading) * 0.72 * p.group.scale.x, hy, p.pos.z + Math.cos(p.heading) * 0.72 * p.group.scale.x);
      }
      if (!companionBot) updateCompanionBubble();
    }

function pickFetchLandingSpot(origin, throwNo) {
      const shoreMaxZ = (typeof SITE !== 'undefined' && SITE.lake && typeof SITE.lake.shoreZ === 'number') ? SITE.lake.shoreZ - 1.0 : 6.5;
      const valid = (x, z) => {
        if (z > shoreMaxZ) return false;
        if (typeof offLimits === 'function' && offLimits(x, z, 0.5)) return false;
        if (typeof pointBlocked === 'function' && pointBlocked(x, z, { x: 999, z: 999 })) return false;
        return true;
      };
      for (let attempt = 0; attempt < 28; attempt++) {
        const ang = randRange(-2.2, -1.2) + (throwNo - 1) * 0.3 + (attempt > 8 ? randRange(-0.5, 0.5) : 0);
        const dist = attempt < 6 ? randRange(5, 8) : randRange(12, 17);
        const x = origin.x + Math.sin(ang) * dist;
        const z = Math.min(shoreMaxZ, origin.z + Math.cos(ang) * dist);
        if (valid(x, z)) return { x, z };
      }
      const fb = { x: Math.min(origin.x - 13, -26), z: Math.min(shoreMaxZ, origin.z + 1.0) };
      if (valid(fb.x, fb.z)) return fb;
      for (let r = 3; r <= 20; r += 1.5) {
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
          const tx = origin.x + Math.cos(a) * r;
          const tz = Math.min(shoreMaxZ, origin.z + Math.sin(a) * r);
          if (valid(tx, tz)) return { x: tx, z: tz };
        }
      }
      return { x: origin.x, z: Math.min(shoreMaxZ, origin.z) };
    }

// Fetch by the house: he throws the ball, the dog runs for it and brings it back (the cat... sometimes)
async function playFetch(originLabel = 'Playing Fetch') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!companionPet) buildPet3D();
      const p = companionPet;
      if (!p) return false;
      state.isPracticing = true;
      const n = petName();
      const cat = p.kind === 'cat';
      try {
        const yard = COMPANION_HOME.yard;
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the yard by his house';
        state.targetPos = { x: yard.x, z: yard.z };
        state.moodEmoji = cat ? '🐈' : '🐕';
        state.moodTitle = cat ? `Playing with ${n}` : `Playing fetch with ${n}`;
        state.speechBubble = cat ? `${n}! Want to chase the ball?` : `${n}! Who wants the ball? Who wants it?`;
        renderAllUI();
        await waitForArrival(60000);
        let fetched = 0, ignored = 0;
        for (let throwNo = 0; throwNo < 3; throwNo++) {
          // Throw it out toward the West Meadow, clear of buildings, obstacles, and the lake shore
          const land = pickFetchLandingSpot(state.botPos, throwNo);
          const landY = companionGroundY(land.x, land.z) + 0.09;
          state.botRotY = Math.atan2(land.x - state.botPos.x, land.z - state.botPos.z);
          if (typeof keloGroup !== 'undefined' && keloGroup) keloGroup.rotation.y = state.botRotY;
          if (typeof playEmote === 'function') playEmote('wave', 900);
          const from = { x: state.botPos.x, y: state.botAltitudeY + 2.2, z: state.botPos.z };
          companionFetch = { petGoal: { x: p.pos.x, z: p.pos.z } };
          p.carrying = false;
          p.ball.visible = true;
          // The arc through the air
          const flight = 1100;
          // (keloTween keeps going in a hidden tab, where animation frames stop and he would stay "busy")
          await keloTween(flight, k => {
            p.ball.position.set(from.x + (land.x - from.x) * k, from.y + (landY - from.y) * k + Math.sin(k * Math.PI) * 2.4, from.z + (land.z - from.z) * k);
          });
          const chases = !cat || Math.random() < 0.7;
          if (!chases) {
            ignored++;
            state.speechBubble = `${n} just watched it roll away. Cats.`;
            renderAllUI();
            await new Promise(r => setTimeout(r, 2500));
            p.ball.visible = false;
            continue;
          }
          companionFetch.petGoal = land;
          state.speechBubble = pick(['Go get it!', 'Fetch!', 'There it goes!']);
          renderAllUI();
          await new Promise(res => { const until = Date.now() + 8000; const chk = () => (Math.hypot(p.pos.x - land.x, p.pos.z - land.z) < 0.35 || Date.now() > until ? res() : setTimeout(chk, 100)); chk(); });
          // A cat bats it about first
          if (cat) { await new Promise(r => setTimeout(r, 1500)); }
          p.carrying = true;
          companionFetch.petGoal = { x: state.botPos.x + Math.sin(state.botRotY) * 0.9, z: state.botPos.z + Math.cos(state.botRotY) * 0.9 };
          await new Promise(res => { const until = Date.now() + 8000; const g = companionFetch.petGoal; const chk = () => (Math.hypot(p.pos.x - g.x, p.pos.z - g.z) < 0.4 || Date.now() > until ? res() : setTimeout(chk, 100)); chk(); });
          p.carrying = false;
          p.ball.visible = false;
          fetched++;
          state.speechBubble = pick([`Good ${cat ? 'kitty' : 'dog'}, ${n}!`, 'You brought it back!', 'Again? Okay, again!']);
          state.happiness = Math.min(100, state.happiness + 4);
          renderAllUI();
          await new Promise(r => setTimeout(r, 1500));
        }
        state.calmLevel = Math.min(100, state.calmLevel + 5);
        state.moodEmoji = '🥰';
        state.moodTitle = `Played with ${n}`;
        wishDiary(originLabel, `${cat ? '🐈' : '🐕'} Playing with ${n}`,
          cat
            ? `Dear Diary, I threw the ball for ${n} three times. ${n} brought it back ${fetched} time${fetched === 1 ? '' : 's'}${ignored ? ` and stared at me the rest of the time like I was the silly one` : ''}. I think cats play by their own rules.`
            : `Dear Diary, ${n} and I played fetch in the yard by the house. ${n} brought the ball back ${fetched} time${fetched === 1 ? '' : 's'}, tail going so fast it was a blur. I could do this all day.`,
          'the yard by his house');
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        companionFetch = null;
        if (p) { p.carrying = false; p.ball.visible = false; }
        state.isPracticing = false;
      }
    }

// --- Companion interaction controls (Call / Pet / Fetch / Chat) -------------------------------
function callCompanions() {
      const hasFriend = typeof featureOn === 'function' ? featureOn('friend') : Boolean(companionBot);
      const hasPet = typeof featureOn === 'function' ? featureOn('pet') : Boolean(companionPet);
      if (!hasFriend && !hasPet) return false;
      if (state.isSleeping) { if (typeof showToast === 'function') showToast('Kelo-1 is asleep right now.'); return false; }
      if (hasFriend && !companionBot) buildCompanionBot3D();
      if (hasPet && !companionPet) buildPet3D();
      const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
      const until = Date.now() + COMPANION_CALL_DURATION_MS;
      if (companionBot) {
        const spot = companionSafeSpot(kp.x - Math.cos(state.botRotY) * 1.4, kp.z + Math.sin(state.botRotY) * 1.4, kp);
        if (Math.hypot(companionBot.pos.x - kp.x, companionBot.pos.z - kp.z) > 14) {
          companionBot.pos.x = spot.x; companionBot.pos.z = spot.z;
        }
        companionBot.mode = 'follow';
        companionBot.followUntil = until;
        companionSay(pick(['Coming!', 'Right here, Kelo!', 'On my way!']), 3000);
      }
      if (companionPet) {
        const spot = companionSafeSpot(kp.x + Math.cos(state.botRotY) * 1.2, kp.z - Math.sin(state.botRotY) * 1.2, kp);
        if (Math.hypot(companionPet.pos.x - kp.x, companionPet.pos.z - kp.z) > 14) {
          companionPet.pos.x = spot.x; companionPet.pos.z = spot.z;
        }
        companionPet.mode = 'follow';
        companionPet.followUntil = until;
        companionPetHappyUntil = Date.now() + 4500;
        companionPlayBark(companionPet.kind);
      }
      if (!state.isBusy && !state.isPracticing && typeof playEmote === 'function') playEmote('wave', 800);
      const names = [hasFriend ? companionName() : null, hasPet ? petName() : null].filter(Boolean);
      state.speechBubble = `Here, ${names.join(' and ')}!`;
      renderAllUI();
      return true;
    }

function petCompanion() {
      const hasFriend = typeof featureOn === 'function' ? featureOn('friend') : Boolean(companionBot);
      const hasPet = typeof featureOn === 'function' ? featureOn('pet') : Boolean(companionPet);
      if (!hasFriend && !hasPet) return false;
      if (state.isSleeping) { if (typeof showToast === 'function') showToast('Kelo-1 is asleep right now.'); return false; }
      if (hasPet && !companionPet) buildPet3D();
      if (hasFriend && !companionBot) buildCompanionBot3D();
      if (companionPet) {
        companionPetHappyUntil = Date.now() + 6000;
        const cat = companionPet.kind === 'cat';
        state.speechBubble = cat ? `Good kitty, ${petName()}. *purr*` : `Who's a good dog, ${petName()}? You are!`;
      } else if (companionBot) {
        companionSay(pick(['*happy beep*', 'Thanks, Kelo!', 'My antenna is tingling!']), 3200);
        state.speechBubble = `Good work today, ${companionName()}.`;
      }
      if (companionBot && companionPet) companionSay(pick([`${petName()} loves that!`, 'Aww.']), 2600);
      state.happiness = Math.min(100, (state.happiness || 0) + 3);
      state.calmLevel = Math.min(100, (state.calmLevel || 0) + 2);
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      renderAllUI();
      return true;
    }

function dropPetTreat() {
      const hasPet = typeof featureOn === 'function' ? featureOn('pet') : Boolean(companionPet);
      if (!hasPet || state.isSleeping) return false;
      if (!companionPet) buildPet3D();
      if (companionPet) {
        companionPetHappyUntil = Date.now() + 9000;
        state.speechBubble = `Here's a crunchy treat for ${petName()}!`;
      }
      state.happiness = Math.min(100, (state.happiness || 0) + 4);
      state.calmLevel = Math.min(100, (state.calmLevel || 0) + 3);
      if (typeof showToast === 'function') showToast(`🦴 Dropped a treat for ${petName()}`);
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      renderAllUI();
      return true;
    }

function initCompanionsUI() {
      const section = document.getElementById('companionsSection');
      if (!section || section.dataset.bound) return;
      section.dataset.bound = '1';
      const byId = id => document.getElementById(id);
      const callBtn = byId('btnCompanionCall');
      const petBtn = byId('btnCompanionPet');
      const fetchBtn = byId('btnCompanionFetch');
      const treatBtn = byId('btnCompanionTreat');
      const chatBtn = byId('btnCompanionChat');
      if (callBtn) callBtn.addEventListener('click', () => callCompanions());
      if (petBtn) petBtn.addEventListener('click', () => petCompanion());
      if (treatBtn) treatBtn.addEventListener('click', () => dropPetTreat());
      if (fetchBtn) fetchBtn.addEventListener('click', () => {
        if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) {
          if (typeof showToast === 'function') showToast('Wait until Kelo-1 finishes what he is doing.');
          return;
        }
        playFetch('Playing Fetch');
      });
      if (chatBtn) chatBtn.addEventListener('click', () => {
        if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) {
          if (typeof showToast === 'function') showToast('Wait until Kelo-1 finishes what he is doing.');
          return;
        }
        chatWithCompanion('Talking With a Friend');
      });
    }

function renderCompanionsUI() {
      initCompanionsUI();
      const section = document.getElementById('companionsSection');
      if (!section) return;
      const hasFriend = typeof featureOn === 'function' ? featureOn('friend') : Boolean(companionBot);
      const hasPet = typeof featureOn === 'function' ? featureOn('pet') : Boolean(companionPet);
      const any = hasFriend || hasPet;
      section.classList.toggle('hidden', !any);
      if (!any) return;
      const names = [hasFriend ? companionName() : null, hasPet ? petName() : null].filter(Boolean);
      const meta = document.getElementById('companionsMeta');
      if (meta) meta.textContent = names.join(' & ');
      const busy = Boolean(state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping);
      const callBtn = document.getElementById('btnCompanionCall');
      const petBtn = document.getElementById('btnCompanionPet');
      const fetchBtn = document.getElementById('btnCompanionFetch');
      const treatBtn = document.getElementById('btnCompanionTreat');
      const chatBtn = document.getElementById('btnCompanionChat');
      if (callBtn) callBtn.disabled = Boolean(state.isSleeping);
      if (petBtn) petBtn.disabled = Boolean(state.isSleeping);
      if (treatBtn) { treatBtn.classList.toggle('hidden', !hasPet); treatBtn.disabled = Boolean(state.isSleeping); }
      if (fetchBtn) { fetchBtn.classList.toggle('hidden', !hasPet); fetchBtn.disabled = busy; }
      if (chatBtn) { chatBtn.classList.toggle('hidden', !hasFriend); chatBtn.disabled = busy; }
      const note = document.getElementById('companionsNote');
      if (note) {
        const parts = [];
        if (hasFriend) parts.push(`${companionName()} roams the valley, helps at work sites, and keeps watch at night`);
        if (hasPet) parts.push(`${petName()} explores freely, alerts on mail & visitors, and plays fetch`);
        note.textContent = parts.join('. ') + '.';
      }
    }
