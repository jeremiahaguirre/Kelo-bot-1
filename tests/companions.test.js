'use strict';

// The pet and the robot friend (js/companions.js): water is only the lake, a treat needs a real bag
// from his supplies and uses one up, fetch only counts a ball that was really brought back, a Call
// never moves them, and roaming stays near Kelo-1.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function companionsCtx() {
  const ctx = createGameContext([], {
    SITE: { lake: { shoreZ: 7.5, bedZ: 9.2, waterY: -0.18 } },
    WATER_LEVEL: -0.18,
    WORLD_MIN_X: -60, WORLD_MAX_X: 60, WORLD_MIN_Z: -60,
    KELO_RADIUS: 0.55,
    // Town ground sits a little under the lake's level (-0.25); the lake bed drops south of the shore
    getAnalyticalGroundHeight: (x, z) => (z > 7.5 ? -0.18 - (z - 7.5) * 0.6 : -0.25),
    pointBlocked: () => false,
    segmentClear: () => true,
    featureOn: () => true,
    pick: a => a[0],
    renderAllUI: () => {},
    showToast: () => {},
    playEmote: () => true,
    keloDoing: () => {},
    savePersistentBrainState: () => {},
    wishDiary: () => {},
    TOWN_LOCATIONS: { bed: { x: -10, z: -16 }, post_office: { x: 10, z: -2 } },
    keloGroup: { position: { x: -9.5, y: 0, z: -4.6 }, rotation: { y: 0 } }
  });
  runInCtx(ctx, `
    var state = { botPos: { x: -9.5, z: -4.6 }, botRotY: 0, targetPos: { x: -9.5, z: -4.6 }, happiness: 50, calmLevel: 50,
      unlockedFeatures: { pet: { kind: 'dog', name: 'Biscuit' }, friend: { name: 'Pip' } }, isSleeping: false, isBusy: false,
      isBuilding: false, isPracticing: false, isWalking: false, hobbies: [], knownNeeds: {}, chatLog: [] };
    var waitForArrival = () => Promise.resolve();
  `);
  const fs = require('node:fs');
  const path = require('node:path');
  require('node:vm').runInContext(fs.readFileSync(path.resolve(__dirname, '..', 'js', 'companions.js'), 'utf8'), ctx, { filename: 'js/companions.js' });
  return ctx;
}

// A pet without meshes, enough for the movement and game logic
const FAKE_PET = (x, z) => `({
  kind: 'dog', species: PET_SPECIES.dog, pos: { x: ${x}, z: ${z} }, target: { x: ${x}, z: ${z} }, alertTarget: { x: 0, z: 0 },
  _goal: { x: 0, z: 0 }, _stepOpts: { accel: PET_SPECIES.dog.accel, turn: 5, keep: 1.4, arrive: 0.25 },
  mode: 'roam', clock: 0, followUntil: 0, modeUntil: 0, stuckTime: 0, heading: 0, speed: 0, carrying: false,
  body: { position: { y: 0 } }, ball: { position: { set() {} }, rotation: { x: 0 }, visible: false }
})`;

describe('js/companions.js: where the pet and the robot can go', () => {
  it('counts only the lake as water: Kelo\'s spawn and the fetch yard are dry ground', () => {
    const ctx = companionsCtx();
    // (the town is 0.07 under WATER_LEVEL here, as on the real map, and still dry)
    assert.equal(runInCtx(ctx, 'companionInWater(-9.5, -4.6)'), false);
    assert.equal(runInCtx(ctx, 'companionInWater(-13.2, -9.1)'), false);
    assert.equal(runInCtx(ctx, 'companionPosBlocked(-9.5, -4.6, null)'), false);
    assert.equal(runInCtx(ctx, 'companionPosBlocked(-13.2, -9.1, null)'), false);
    assert.equal(runInCtx(ctx, 'companionInWater(0, 10)'), true);
    assert.equal(runInCtx(ctx, 'companionPosBlocked(0, 10, null)'), true);
  });

  it('a pet starting at Kelo\'s spawn walks away from it (it used to freeze there)', () => {
    const ctx = companionsCtx();
    const moved = runInCtx(ctx, `
      const p = ${FAKE_PET(-9.5, -4.6)};
      let total = 0;
      for (let i = 0; i < 300; i++) { companionGameClock = i / 60; total += companionStep(p, { x: 0, z: -4.6 }, PET_SPECIES.dog.walk, 1 / 60, p._stepOpts); }
      total;
    `);
    assert.ok(moved > 5, `moved ${moved} units in 5 s`);
  });

  it('keeps its speed changes to a real acceleration (no snaps)', () => {
    const ctx = companionsCtx();
    const peak = runInCtx(ctx, `
      const p = ${FAKE_PET(-20, -4.6)};
      let last = 0, peak = 0;
      for (let i = 0; i < 240; i++) {
        companionGameClock = i / 60;
        companionStep(p, { x: 10, z: -4.6 }, PET_SPECIES.dog.gallop, 1 / 60, p._stepOpts);
        peak = Math.max(peak, Math.abs(p.speed - last) * 60);
        last = p.speed;
      }
      peak;
    `);
    // 6 m/s² is 9.6 units/s²; braking may be 1.5x that
    assert.ok(peak <= 9.6 * 1.5 + 0.01, `peak ${peak} u/s²`);
  });

  it('roams only within its home range round Kelo-1', () => {
    const ctx = companionsCtx();
    const worst = runInCtx(ctx, `
      const p = ${FAKE_PET(-9.5, -4.6)};
      let worst = 0;
      for (let i = 0; i < 200; i++) { companionPickRoamTarget(p); worst = Math.max(worst, Math.hypot(p.target.x + 9.5, p.target.z + 4.6)); }
      worst;
    `);
    assert.ok(worst <= 13.01, `farthest roam target ${worst} units from Kelo`);
  });
});

describe('js/companions.js: Call', () => {
  it('never moves them: they are told to come and travel over themselves', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      companionPet = ${FAKE_PET(40, -5)};
      callCompanions();
      ({ x: companionPet.pos.x, z: companionPet.pos.z, mode: companionPet.mode, until: companionPet.followUntil });
    `);
    assert.equal(r.x, 40);
    assert.equal(r.z, -5);
    assert.equal(r.mode, 'follow');
    assert.ok(r.until > 20, 'it has time to get there');
  });
});

describe('js/companions.js: treats come from his supplies', () => {
  it('with no treats he gives nothing and asks for a bag', async () => {
    const ctx = companionsCtx();
    const r = await runInCtx(ctx, `
      var asked = [];
      var ownedItemFor = () => null;
      var addItemRequest = (name) => { asked.push(name); return true; };
      companionPet = ${FAKE_PET(-8, -4.6)};
      dropPetTreat().then(ok => ({ ok, happiness: state.happiness, asked: asked.slice(), treat: companionTreat }));
    `);
    assert.equal(r.ok, false);
    assert.equal(r.happiness, 50);
    assert.deepEqual(Array.from(r.asked), ['A bag of dog treats']);
    assert.equal(r.treat, null);
  });

  it('a treat the pet never comes for goes back in the bag: he picks it up, the bag is untouched', async () => {
    const ctx = companionsCtx();
    runInCtx(ctx, `
      var used = [];
      var ownedItemFor = (purpose) => purpose === 'feed pet' ? 'A bag of dog treats' : null;
      var useUpItem = (name, n) => { used.push([name, n]); return { used: n, left: 9, ranOut: false }; };
      var crouches = 0;
      keloDoing = (a) => { if (a === 'inspect') crouches++; };
      var scene = new THREE.Group();
      COMPANION_TREAT_WAIT.ms = 600;
      companionPet = ${FAKE_PET(-8, -4.6)};
      var run = dropPetTreat();
    `);
    const ok = await runInCtx(ctx, 'run');
    const r = runInCtx(ctx, '({ used: used.length, crouches, treat: companionTreat, meshVisible: companionTreatMesh.mesh ? companionTreatMesh.mesh.visible : null, petMode: companionPet.mode, speech: state.speechBubble })');
    assert.equal(ok, false);
    assert.equal(r.used, 0, 'nothing taken off the bag');
    assert.equal(r.crouches, 2, 'he crouched to put it down and again to pick it up');
    assert.equal(r.treat, null);
    assert.equal(r.meshVisible, false, 'picked up, not left lying');
    assert.notEqual(r.petMode, 'wait', 'the pet is free again');
    assert.match(r.speech, /back in the bag/i);
  });

  it('with a bag he puts one treat down, the pet eats it, and the bag has one less', async () => {
    const ctx = companionsCtx();
    runInCtx(ctx, `
      var used = [];
      var ownedItemFor = (purpose) => purpose === 'feed pet' ? 'A bag of dog treats' : null;
      var useUpItem = (name, n) => { used.push([name, n]); return { used: n, left: 9, ranOut: false }; };
      var scene = new THREE.Group();
      companionPet = ${FAKE_PET(-8, -4.6)};
      var run = dropPetTreat();
    `);
    // The treat is put down; then (as updatePetAnimal does) the pet eats it
    for (let i = 0; i < 40 && runInCtx(ctx, "companionPet.mode") !== 'eat'; i++) await new Promise(r => setTimeout(r, 100));
    const placed = runInCtx(ctx, '({ x: companionTreat.x, z: companionTreat.z, mode: companionPet.mode, used: used.length })');
    assert.equal(placed.mode, 'eat');
    assert.equal(placed.used, 0, 'the bag is counted when it is eaten, not when it is put down');
    runInCtx(ctx, 'companionTreat.done = true; companionTreat = null;');
    const ok = await runInCtx(ctx, 'run');
    assert.equal(ok, true);
    const after = runInCtx(ctx, '({ happiness: state.happiness, used: JSON.stringify(used) })');
    assert.equal(after.happiness, 54);
    assert.equal(after.used, JSON.stringify([['A bag of dog treats', 1]]));
  });
});

describe('js/companions.js: fetch', () => {
  it('the ball flies to where he aimed, bounces and rolls to a stop', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      const b = { x: 0, y: -0.25 + 2.3, z: -4, vx: 0, vy: 0, vz: 0, roll: 0, state: 'flight' };
      companionThrowVelocity(b, { x: 8, z: -4 }, b);
      const p = ${FAKE_PET(-30, -30)};
      companionFetch = { phase: 'hold', cat: false, petGoal: { x: 0, z: 0 }, ball: b, chaseUntil: 0, bounces: 0 };
      let firstTouch = null;
      for (let i = 0; i < 60 * 8 && b.state !== 'rest'; i++) {
        const wasFlight = b.state === 'flight' && b.vy < 0;
        companionFetchFrame(p, 1 / 60, -0.25);
        if (firstTouch === null && wasFlight && b.vy >= 0) firstTouch = b.x;
      }
      ({ firstTouch, x: b.x, state: b.state, bounces: companionFetch.bounces });
    `);
    assert.ok(Math.abs(r.firstTouch - 8) < 0.4, `first touched down at x ${r.firstTouch}`);
    assert.equal(r.state, 'rest');
    assert.ok(r.x > 8, 'it rolled on past where it landed');
    assert.ok(r.bounces >= 1);
  });

  it('counts a fetch only when the pet really picks the ball up and brings it to his feet', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      const p = ${FAKE_PET(0, -30)};
      const F = companionFetch = { phase: 'chase', cat: false, petGoal: { x: 0, z: 0 }, ball: { x: 6, y: 0, z: -4, vx: 0, vy: 0, vz: 0, roll: 0, state: 'rest' }, chaseUntil: 25, bounces: 0 };
      // Far from the ball until the chase runs out: it gives up, nothing is carried
      for (let i = 0; i < 26 * 60; i++) { p.clock += 1 / 60; companionFetchFrame(p, 1 / 60, -0.25); }
      const gaveUp = { phase: F.phase, carrying: p.carrying, ballState: F.ball.state };
      // A new throw: its mouth at the ball picks it up
      F.phase = 'chase'; F.chaseUntil = p.clock + 25;
      p.pos.x = 6 - 0.72; p.pos.z = -4; p.heading = Math.PI / 2;
      companionFetchFrame(p, 1 / 60, -0.25);
      const picked = { phase: F.phase, carrying: p.carrying, ballState: F.ball.state };
      // Carried to its spot at his feet: dropped there (not before)
      companionFetchFrame(p, 1 / 60, -0.25);
      const stillCarrying = F.phase === 'carry';
      p.pos.x = F.petGoal.x; p.pos.z = F.petGoal.z; p.speed = 0;
      companionFetchFrame(p, 1 / 60, -0.25);
      ({ gaveUp, picked, stillCarrying, delivered: { phase: F.phase, carrying: p.carrying, ballState: F.ball.state } });
    `);
    assert.deepEqual({ ...r.gaveUp }, { phase: 'gaveup', carrying: false, ballState: 'rest' });
    assert.deepEqual({ ...r.picked }, { phase: 'carry', carrying: true, ballState: 'mouth' });
    assert.equal(r.stillCarrying, true, 'still carrying until it reaches him');
    assert.deepEqual({ ...r.delivered }, { phase: 'delivered', carrying: false, ballState: 'rest' });
  });
});

// A robot without real meshes, enough for updateCompanionBot
const FAKE_BOT = (x, z) => `(() => {
  const G = () => new THREE.Group();
  const tool = G(); tool.userData.kinds = [{ m: G(), name: 'the wrench' }, { m: G(), name: 'the hammer' }, { m: G(), name: 'a filler rod' }];
  const arm = () => ({ pivot: G(), hand: G() });
  return { group: G(), wheel: G(), body: G(), head: G(), eyes: [G(), G()], antennaTip: G(), armL: arm(), armR: arm(), crate: G(), tool,
    nightLight: { intensity: 0 }, glow: { emissiveIntensity: 1 },
    pos: { x: ${x}, z: ${z} }, target: { x: ${x}, z: ${z} }, _goal: { x: 0, z: 0 },
    _stepOpts: { accel: BOT_SPEC.accel, turn: BOT_SPEC.turn, keep: BOT_SPEC.keep, arrive: 0.3 }, _groundOut: { gy: 0, targetPitch: 0 },
    mode: 'follow', modeUntil: 0, followUntil: 1e9, clock: 0, nextAssistAt: 1e9, assistSite: null, stuckTime: 0, restStuck: 0, restHere: false,
    heading: 0, slopePitch: 0, speed: 0, roll: 0, toolIdx: 0, handOut: 0, wasHauling: false, asleepSecs: 0, watchSecs: 0, togetherSecs: 0, rememberAt: 1e9 };
})()`;

describe('js/companions.js: the robot only counts help it really gives beside him', () => {
  it('hands tools (and counts them) only at the welding table with him, not while rolling over', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      state.currentLocKey = 'weld';
      state.unlockedFeatures.friend.stats = {};
      keloGroup.position.x = -1.2; keloGroup.position.z = -14.0;
      Math.random = () => 0;
      companionBot = ${FAKE_BOT(28, -14)};
      let t = 1000;
      for (let i = 0; i < 60 * 8; i++) { t += 1 / 60; companionBot.pos.x = 28; companionBot.pos.z = -14; updateCompanionBot(t); }
      const far = { handed: state.unlockedFeatures.friend.stats.toolsHanded || 0, tool: companionBot.tool.visible };
      const w = companionHomeSpot('weld');
      companionBot.pos.x = w.x; companionBot.pos.z = w.z;
      for (let i = 0; i < 60 * 8; i++) { t += 1 / 60; updateCompanionBot(t); }
      ({ far, near: { handed: state.unlockedFeatures.friend.stats.toolsHanded || 0 } });
    `);
    assert.deepEqual({ ...r.far }, { handed: 0, tool: false });
    assert.ok(r.near.handed >= 1, `handed ${r.near.handed} at the table`);
  });

  it('carries a crate (and counts it) only when it is beside him', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      state.unlockedFeatures.friend.stats = {};
      state.isWalking = true;
      var carriedObject = { name: 'crate' };
      companionBot = ${FAKE_BOT(20, -4.6)};
      let t = 1000;
      for (let i = 0; i < 60; i++) { t += 1 / 60; companionBot.pos.x = 20; companionBot.pos.z = -4.6; updateCompanionBot(t); }
      const far = { crates: state.unlockedFeatures.friend.stats.cratesCarried || 0, crate: companionBot.crate.visible };
      companionBot.pos.x = -11.5; companionBot.pos.z = -4.6;
      for (let i = 0; i < 10; i++) { t += 1 / 60; updateCompanionBot(t); }
      ({ far, near: { crates: state.unlockedFeatures.friend.stats.cratesCarried || 0, crate: companionBot.crate.visible } });
    `);
    assert.deepEqual({ ...r.far }, { crates: 0, crate: false });
    assert.deepEqual({ ...r.near }, { crates: 1, crate: true });
  });
});

describe('js/companions.js: the fetch ball meets walls and water', () => {
  // One wall across the throw at x 4 (a box 0.4 wide, 6 long), probed like js/scene.js obstacleProbe
  const WALL = `
    var worldObstacles = [{ x: 4, z: -4, hw: 0.2, hd: 3 }];
    var __P = { d: 0, nx: 0, nz: 0 };
    var obstacleProbe = (o, x, z) => {
      const lx = x - o.x, lz = z - o.z, qx = Math.abs(lx) - o.hw, qz = Math.abs(lz) - o.hd;
      if (qx > 0 || qz > 0) { const ox = Math.max(qx, 0), oz = Math.max(qz, 0), l = Math.hypot(ox, oz); __P.d = l; __P.nx = ox / l * Math.sign(lx || 1); __P.nz = oz / l * Math.sign(lz || 1); }
      else if (qx > qz) { __P.d = qx; __P.nx = Math.sign(lx || 1); __P.nz = 0; } else { __P.d = qz; __P.nx = 0; __P.nz = Math.sign(lz || 1); }
      return __P;
    };`;

  it('bounces off a wall in flight instead of passing through it', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, WALL + `
      const b = { x: 0, y: -0.25 + 2.3, z: -4, vx: 0, vy: 0, vz: 0, roll: 0, state: 'flight' };
      companionThrowVelocity(b, { x: 10, z: -4 }, b);
      const p = ${FAKE_PET(-30, -30)};
      companionFetch = { phase: 'hold', cat: false, petGoal: { x: 0, z: 0 }, ball: b, chaseUntil: 0, bounces: 0, wallHits: 0 };
      let maxX = -Infinity;
      for (let i = 0; i < 60 * 10 && b.state !== 'rest'; i++) { companionFetchFrame(p, 1 / 60, -0.25); maxX = Math.max(maxX, b.x); }
      ({ maxX, x: b.x, state: b.state, wallHits: companionFetch.wallHits });
    `);
    assert.ok(r.wallHits >= 1, 'it hit the wall');
    assert.ok(r.maxX < 4 - 0.2, `never got past the wall's near face (max x ${r.maxX})`);
    assert.equal(r.state, 'rest');
    assert.ok(r.x < 3.8, `came to rest on the thrower's side (x ${r.x})`);
  });

  it("floats where it comes down in the lake (it doesn't bounce or roll on water)", () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      const b = { x: 0, y: -0.25 + 2.3, z: 2, vx: 0, vy: 0, vz: 0, roll: 0, state: 'flight' };
      companionThrowVelocity(b, { x: 0, z: 12 }, b);
      const p = ${FAKE_PET(-30, -30)};
      companionFetch = { phase: 'hold', cat: false, petGoal: { x: 0, z: 0 }, ball: b, chaseUntil: 0, bounces: 0, wallHits: 0 };
      for (let i = 0; i < 60 * 10 && b.state === 'flight'; i++) companionFetchFrame(p, 1 / 60, -0.25);
      const at = { z: b.z, y: b.y, state: b.state };
      for (let i = 0; i < 60; i++) companionFetchFrame(p, 1 / 60, -0.25);
      ({ at, after: { z: b.z, state: b.state }, bounces: companionFetch.bounces });
    `);
    assert.equal(r.at.state, 'float');
    assert.ok(r.at.y > -0.18 && r.at.y < -0.1, `on the surface (y ${r.at.y})`);
    assert.equal(r.after.z, r.at.z, 'it stays where it came down');
    assert.equal(r.bounces, 0);
  });

  it('a throw lands well back from the water: 9 units inside the lake edge', () => {
    const ctx = companionsCtx();
    const worst = runInCtx(ctx, `
      let worst = -Infinity;
      for (let n = 0; n < 3; n++) { const l = pickFetchLandingSpot({ x: -13.2, z: -9.1 }, n); if (l) worst = Math.max(worst, l.z); }
      worst;
    `);
    assert.ok(worst <= 7.15 - 9 + 1e-9, `landing z ${worst}`);
  });
});

describe('js/companions.js: the ball cannot slip between the house wall posts', () => {
  it('a slow frame (0.25 s step) aimed between two posts still bounces off the wall', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      // A house like js/house.js: 8.4 x 6.3, its walls kept as r 0.32 posts every 0.84 for walking
      var HOUSE = { x: 0, z: -10, w: 8.4, d: 6.3, doorW: 1.8 };
      var worldObstacles = [];
      for (let x = -4.2; x <= 4.21; x += 0.84) { worldObstacles.push({ x, z: -10 - 3.15, r: 0.32 }); }
      var __P = { d: 0, nx: 0, nz: 0 };
      var obstacleProbe = (o, x, z) => { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); __P.d = d - o.r; __P.nx = dx / (d || 1); __P.nz = dz / (d || 1); return __P; };
      // The gap between the posts at x 0 and 0.84 is 0.2 wide; the ball (0.107) fits through it
      const b = { x: 0.42, y: 1.2, z: -20, vx: 0, vy: 0, vz: 11, roll: 0, state: 'flight' };
      const p = ${FAKE_PET(-30, -30)};
      companionFetch = { phase: 'hold', cat: false, petGoal: { x: 0, z: 0 }, ball: b, chaseUntil: 0, bounces: 0, wallHits: 0 };
      let inside = 0, maxZ = -Infinity;
      for (let i = 0; i < 40; i++) {
        companionFetchFrame(p, 0.25, -0.25);
        maxZ = Math.max(maxZ, b.z);
        if (Math.abs(b.x) < 4.0 && Math.abs(b.z + 10) < 2.95) inside++;
      }
      ({ inside, maxZ, hits: companionFetch.wallHits, z: b.z });
    `);
    assert.equal(r.inside, 0, 'never inside the house');
    assert.ok(r.hits >= 1, 'it hit the wall');
    assert.ok(r.maxZ <= -13.15, `stayed outside the north wall (max z ${r.maxZ})`);
  });
});

describe('js/companions.js: one haul is one crate', () => {
  it('counts each thing he hauls once, and the crate does not flicker at the edge of 4 units', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      state.unlockedFeatures.friend.stats = {};
      var carriedObject = { name: 'a box of nails' };
      companionBot = ${FAKE_BOT(-11.5, -4.6)};
      let t = 1000, flips = 0, last = null;
      // Back and forth across 4 units from him, and he stops and starts walking, all in one haul
      for (let i = 0; i < 600; i++) {
        t += 1 / 60;
        state.isWalking = (i % 90) < 60;
        companionBot.pos.x = -9.5 - (3.6 + 0.8 * Math.sin(i / 20)); companionBot.pos.z = -4.6;
        updateCompanionBot(t);
        if (last !== null && companionBot.crate.visible !== last) flips++;
        last = companionBot.crate.visible;
      }
      const one = state.unlockedFeatures.friend.stats.cratesCarried || 0;
      carriedObject = { name: 'a bag of gravel' };
      for (let i = 0; i < 30; i++) { t += 1 / 60; companionBot.pos.x = -12; updateCompanionBot(t); }
      ({ one, flips, two: state.unlockedFeatures.friend.stats.cratesCarried || 0 });
    `);
    assert.equal(r.one, 1, 'one haul, one crate');
    assert.equal(r.flips, 0, 'the crate stayed out the whole haul');
    assert.equal(r.two, 2, 'the next thing he hauls counts again');
  });
});

describe('js/companions.js: a treat he cannot get back to', () => {
  it('stays lying where it is (and is out of the bag) when his walk to it fails', async () => {
    const ctx = companionsCtx();
    runInCtx(ctx, `
      var used = [];
      var ownedItemFor = (purpose) => purpose === 'feed pet' ? 'A bag of dog treats' : null;
      var useUpItem = (name, n) => { used.push([name, n]); return { used: n, left: 9, ranOut: false }; };
      var crouches = 0;
      keloDoing = (a) => { if (a === 'inspect') crouches++; };
      var scene = new THREE.Group();
      COMPANION_TREAT_WAIT.ms = 600;
      // His walk gets nowhere (blocked): he stays where he is
      waitForArrival = () => Promise.resolve();
      companionPet = ${FAKE_PET(-8, -4.6)};
      var run = dropPetTreat();
    `);
    // Once it is down, it ends up somewhere he can't reach from where he stands
    for (let i = 0; i < 40 && !runInCtx(ctx, 'Boolean(companionTreat)'); i++) await new Promise(r => setTimeout(r, 50));
    runInCtx(ctx, 'var T0 = companionTreat; T0.x += 5;');
    const ok = await runInCtx(ctx, 'run');
    const r = runInCtx(ctx, '({ used: used.length, crouches, visible: T0.mesh.visible, lost: T0.lost === true, speech: state.speechBubble })');
    assert.equal(ok, false);
    assert.equal(r.crouches, 1, 'he crouched to put it down, not to pick it up');
    assert.equal(r.visible, true, 'it is still lying there, in sight');
    assert.equal(r.lost, true);
    assert.equal(r.used, 1, 'out of the bag, so the bag counts one less');
    assert.match(r.speech, /still lying there/);

    // The next treat gets its own biscuit: the one in the grass stays where it is
    runInCtx(ctx, `companionPet.mode = 'roam'; companionPet.pos.x = state.botPos.x + 1.5; var run2 = dropPetTreat();`);
    for (let i = 0; i < 40 && !runInCtx(ctx, 'Boolean(companionTreat)'); i++) await new Promise(res => setTimeout(res, 50));
    const two = runInCtx(ctx, '({ newMesh: companionTreat.mesh !== T0.mesh, lostStill: T0.mesh.visible, lostCount: companionLostTreats.length })');
    assert.deepEqual({ ...two }, { newMesh: true, lostStill: true, lostCount: 1 });
    runInCtx(ctx, 'companionTreat.done = true; companionTreat.mesh.visible = false; companionTreat = null;');
    await runInCtx(ctx, 'run2');

    // Later, roaming near it, the pet sniffs it out and goes to eat it
    const found = runInCtx(ctx, `
      companionPet.mode = 'roam'; companionPet.nextSniffAt = 0; companionPet.pos.x = T0.x + 4; companionPet.pos.z = T0.z;
      const got = companionPetSniffsTreat(companionPet, 100);
      ({ got, eating: companionPet.mode, same: companionPet.lostTarget === T0 && companionTreat === null });
    `);
    assert.deepEqual({ ...found }, { got: true, eating: 'eat', same: true });
  });
});

describe('js/companions.js: the ball bounces off the house wall and never rests inside a wall post', () => {
  // The house as js/house.js builds it: posts r 0.32 every 0.84 along the walls (a door gap in front)
  const HOUSE_SETUP = `
    var HOUSE = { x: 0, z: -10, w: 8.4, d: 6.3, doorW: 1.8, doorH: 3.1, obstacles: [] };
    for (let x = -4.2; x <= 4.21; x += 0.84) {
      HOUSE.obstacles.push({ x, z: -10 - 3.15, r: 0.32 });
      if (Math.abs(x) > 0.9 + 0.5) HOUSE.obstacles.push({ x, z: -10 + 3.15, r: 0.32 });
    }
    for (let z = -3.15 + 0.9; z < 3.15 - 0.1; z += 0.9) HOUSE.obstacles.push({ x: -4.2, z: -10 + z, r: 0.32 }, { x: 4.2, z: -10 + z, r: 0.32 });
    var worldObstacles = HOUSE.obstacles.slice();
    var __P = { d: 0, nx: 0, nz: 0 };
    var obstacleProbe = (o, x, z) => { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); __P.d = d - o.r; __P.nx = dx / (d || 1); __P.nz = dz / (d || 1); return __P; };
    var minPostGap = (b) => Math.min(...HOUSE.obstacles.map(o => Math.hypot(b.x - o.x, b.z - o.z) - o.r));
  `;
  const run = (from, v) => `
    const b = { x: ${from[0]}, y: 0.5, z: ${from[1]}, vx: ${v[0]}, vy: 0, vz: ${v[1]}, roll: 0, state: 'roll' };
    const p = ${FAKE_PET(-30, -30)};
    companionFetch = { phase: 'hold', cat: false, petGoal: { x: 0, z: 0 }, ball: b, chaseUntil: 0, bounces: 0, wallHits: 0 };
    let worstGap = Infinity, flipped = false, startSign = Math.sign(b.vz), frames = 0;
    for (; frames < 4 * 20 && b.state !== 'rest'; frames++) {
      companionFetchFrame(p, 0.25, -0.25);   // 4 fps
      worstGap = Math.min(worstGap, minPostGap(b));
      if (Math.sign(b.vz) === -startSign && Math.abs(b.vz) > 0.01) flipped = true;
    }
    ({ worstGap, flipped, hits: companionFetch.wallHits, x: b.x, z: b.z, state: b.state, frames });
  `;

  it('from outside, rolling fast at the back wall', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, HOUSE_SETUP + run([0.42, -16], [0, 9]));
    assert.ok(r.hits >= 1, 'it hit the wall');
    assert.equal(r.flipped, true, 'it bounced back');
    assert.ok(r.worstGap >= -1e-9, `never inside a post (closest ${r.worstGap})`);
    assert.ok(r.z < -13.15, `ended outside the back wall (z ${r.z})`);
    assert.equal(r.state, 'rest');
  });

  it('from inside, rolling fast at the back wall', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, HOUSE_SETUP + run([1.2, -8], [0, -9]));
    assert.ok(r.hits >= 1, 'it hit the wall');
    assert.equal(r.flipped, true, 'it bounced back');
    assert.ok(r.worstGap >= -1e-9, `never inside a post (closest ${r.worstGap})`);
    assert.ok(r.z > -13.15 && r.z < -6.85, `ended inside the house (z ${r.z})`);
  });
});

describe('js/companions.js: a tool in his hands is not a haul', () => {
  it('with a hand tool at the bench (standing, then walking) the robot shows and counts no crate', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      state.unlockedFeatures.friend.stats = {};
      state.toolInventory = ['A claw hammer'];
      // holdAssemblyTool puts the step's tool in his hands (js/assembly.js)
      var carriedObject = { userData: { itemName: 'A claw hammer' } };
      companionBot = ${FAKE_BOT(-11, -4.6)};
      let t = 1000, shown = 0;
      state.isWalking = false;
      for (let i = 0; i < 120; i++) { t += 1 / 60; companionBot.pos.x = -11; updateCompanionBot(t); if (companionBot.crate.visible) shown++; }
      state.isWalking = true;
      for (let i = 0; i < 120; i++) { t += 1 / 60; companionBot.pos.x = -11; updateCompanionBot(t); if (companionBot.crate.visible) shown++; }
      const tool = { crates: state.unlockedFeatures.friend.stats.cratesCarried || 0, shown };
      // A load (not a tool), standing still: still no crate until he sets off walking with it
      carriedObject = { userData: { itemName: 'A bag of gravel' } };
      state.isWalking = false;
      for (let i = 0; i < 60; i++) { t += 1 / 60; companionBot.pos.x = -11; updateCompanionBot(t); }
      const standing = { crates: state.unlockedFeatures.friend.stats.cratesCarried || 0, shown: companionBot.crate.visible };
      state.isWalking = true;
      for (let i = 0; i < 10; i++) { t += 1 / 60; companionBot.pos.x = -11; updateCompanionBot(t); }
      ({ tool, standing, walking: { crates: state.unlockedFeatures.friend.stats.cratesCarried || 0, shown: companionBot.crate.visible } });
    `);
    assert.deepEqual({ ...r.tool }, { crates: 0, shown: 0 });
    assert.deepEqual({ ...r.standing }, { crates: 0, shown: false });
    assert.deepEqual({ ...r.walking }, { crates: 1, shown: true });
  });
});

describe('js/companions.js: lost treats are the pet\'s own target, and it can give up on one', () => {
  const SETUP = `
    var scene = new THREE.Group();
    companionPet = ${FAKE_PET(0, -4.6)};
    var L = { x: 4, z: -4.6, mesh: new THREE.Mesh(), lost: true, eatenFor: 0, done: false };
    L.mesh.visible = true;
    companionLostTreats.push(L);
  `;

  it('called away (a Call) while going for a lost treat: the treat stays on the ground and is not taken over', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, SETUP + `
      const got = companionPetSniffsTreat(companionPet, 10);
      const before = { target: companionPet.lostTarget === L, shared: companionTreat };
      featureOn = k => k === 'pet';
      callCompanions();                       // the pet switches to follow
      companionPetLostTreatTick(companionPet, 10.5);
      const fresh = companionTreatMesh();     // what the next treat he puts down will use
      ({ got, before, after: { target: companionPet.lostTarget, shared: companionTreat, listed: companionLostTreats.includes(L), visible: L.mesh.visible, ownMesh: fresh !== L.mesh },
         again: (companionPet.mode = 'roam', companionPet.nextSniffAt = 0, companionPetSniffsTreat(companionPet, 40)) });
    `);
    assert.equal(r.got, true);
    assert.deepEqual({ ...r.before }, { target: true, shared: null });
    assert.deepEqual({ ...r.after }, { target: null, shared: null, listed: true, visible: true, ownMesh: true });
    assert.equal(r.again, true, 'it can go for it again later');
  });

  it('a lost treat it cannot reach: it gives up after 20 s (or 6 s stuck), the treat stays, and it skips it for 2 minutes', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, SETUP + `
      companionPetSniffsTreat(companionPet, 10);
      companionPetLostTreatTick(companionPet, 31);   // past the 20 s it gets
      const timedOut = { mode: companionPet.mode, target: companionPet.lostTarget, listed: companionLostTreats.includes(L), skipUntil: L.skipUntil };
      companionPet.nextSniffAt = 0;
      const soon = companionPetSniffsTreat(companionPet, 40);
      companionPet.nextSniffAt = 0;
      const later = companionPetSniffsTreat(companionPet, 160);
      // stuck for 6 s before the 20 are up
      companionPet.stuckTime = 7;
      companionPetLostTreatTick(companionPet, 162);
      ({ timedOut, soon, later, stuck: { mode: companionPet.mode, target: companionPet.lostTarget, skipUntil: L.skipUntil } });
    `);
    assert.deepEqual({ ...r.timedOut }, { mode: 'roam', target: null, listed: true, skipUntil: 151 });
    assert.equal(r.soon, false, 'skipped for now');
    assert.equal(r.later, true, 'tried again after 2 minutes');
    assert.deepEqual({ ...r.stuck }, { mode: 'roam', target: null, skipUntil: 282 });
  });
});

describe('js/companions.js: a lost treat reached just in time is eaten to the end', () => {
  it('reached at 19 s of its 20, it chews through the 20 s mark, eats it, and it is gone (no give-up)', () => {
    const ctx = companionsCtx();
    const r = runInCtx(ctx, `
      var scene = new THREE.Group();
      const G = () => new THREE.Group();
      // A pet with the parts updatePetAnimal moves
      companionPet = Object.assign(${FAKE_PET(0, -4.6)}, {
        group: G(), body: G(), head: G(), tail: G(), legs: [G(), G(), G(), G()], tongue: null,
        gait: 0, gaitName: 'walk', legOff: [0.25, 0.75, 0, 0.5], sit: 0, lie: 0, eat: 0, restStuck: 0, restHere: false, rememberAt: 1e9
      });
      const L = { x: 4, z: -4.6, mesh: new THREE.Mesh(), lost: true, eatenFor: 0, done: false };
      L.mesh.visible = true;
      companionLostTreats.push(L);
      companionPet.clock = 0;
      companionPetSniffsTreat(companionPet, 0);              // 20 s to get to it
      // It gets there at 19 s: nose over the treat
      companionPet.clock = 19;
      companionPet.pos.x = L.x - 0.72; companionPet.pos.z = L.z; companionPet.heading = Math.PI / 2;
      let t = 5000, gaveUp = false;
      for (let i = 0; i < 60 * 4 && !L.done; i++) {
        t += 1 / 60;
        updatePetAnimal(t);
        if (L.skipUntil) gaveUp = true;
      }
      ({ clock: +companionPet.clock.toFixed(2), done: L.done, eatenFor: +L.eatenFor.toFixed(2), visible: L.mesh.visible, listed: companionLostTreats.includes(L), target: companionPet.lostTarget, gaveUp });
    `);
    assert.ok(r.clock > 20, `it ate past the 20 s mark (clock ${r.clock})`);
    assert.equal(r.gaveUp, false, 'it did not give up mid-chew');
    assert.equal(r.done, true, 'eaten');
    assert.ok(r.eatenFor >= 2.5, `chewed for ${r.eatenFor} s`);
    assert.equal(r.visible, false);
    assert.equal(r.listed, false, 'gone from the ground');
    assert.equal(r.target, null);
  });
});

it('the first meeting waits till the little robot is about: from across the valley it never came and he stood a minute meeting nobody', async () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'companions.js'), 'utf8');
  const a = src.indexOf('const COMPANION_MEET_U'), b = src.indexOf("        const n = companionName();", a), vm = require('node:vm');
  const c = vm.createContext({ Math, state: { botPos: { x: 10, z: -170 }, unlockedFeatures: { friend: {} } }, companionBot: { pos: { x: 0, z: 0 } } });
  vm.runInContext(src.slice(a, b) + ' return "begins"; } finally { state.isPracticing = false; } }', c);
  assert.equal(await vm.runInContext('chatWithCompanion()', c), false);
  assert.equal(vm.runInContext('state.isPracticing', c), undefined);
  assert.equal(await vm.runInContext('state.botPos = { x: 10, z: -20 }; chatWithCompanion()', c), 'begins');
  assert.equal(await vm.runInContext('state.botPos = { x: 10, z: -170 }; state.unlockedFeatures.friend.met = true; chatWithCompanion()', c), 'begins', 'a friend he knows he walks over to');
  assert.match(src, /if \(chatBtn\)[\s\S]{0,260}if \(companionTooFarToMeet\(\)\) \{ callCompanions\(\); return; \}/, 'the button calls it over instead of doing nothing');
});

it('the friend\'s night light stands clear over its own head, or its white shell is one blaze beside the bed', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'companions.js'), 'utf8'), at = src.match(/nightLight\.position\.set\(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/);
  const headTop = 0.42 + 0.5 + 0.22, tip = 0.42 + 0.5 + 0.4; assert.ok(+at[2] > tip + 0.2 && +at[2] - headTop > 0.4, at[0]);
});
