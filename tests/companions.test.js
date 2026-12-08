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
    assert.equal(placed.used, 1, 'one treat taken out of the bag');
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
