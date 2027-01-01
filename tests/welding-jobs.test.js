'use strict';
// Welding jobs at the table (js/workshop.js runWeldJob, js/shopmaker.js makerWeldRun). Nothing pops in or out:
// - a late AI design: the cut parts were laid on the stock in front of him when it came back (kitReady from the
//   promise); now the design is waited for before he goes in, so the kit is on the stock when he arrives;
// - a piece welded before a reload was put straight into his hands when he set off; now it stands finished on
//   the table and he lifts it off there;
// - a shop job's product grew from 0.05 scale on the table and was removed at the end; now its real parts are
//   laid on the stock, welded on one by one (work = { piece, parts }) and he lifts the piece off the table.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

function setup(extra = []) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js'], { THREE });
  runInCtx(ctx, `function savePersistentBrainState() {} function renderAllUI() {} function showToast() {}`);
  for (const f of ['js/basements.js', 'js/storehouse.js', 'js/workshop.js', 'js/weldstudio.js', 'js/welding.js', 'js/weldlook.js', 'js/weldhood.js', ...extra]) loadScript(ctx, f);
  runInCtx(ctx, `
    var MUSEUM_DOOR = undefined;
    scene = new THREE.Scene();
    wsGroup = null;
    weldingReady = () => true;
    weldBringGearAhead = async () => true;
    var __realWeldWalkTo = weldWalkTo;
    weldWalkTo = async () => {};
    keloHandoffSettled = async () => {};
    spawnEmergent3DObjectInWorld = () => {};
    waitForArrival = async () => { state.botPos = { ...state.targetPos }; };
    getIslandGroundHeight = () => 0;
    getAnalyticalGroundHeight = () => 0;
    designCreationWithAI = undefined;
    var __carry = [];
    setCarriedObject = (o, ms, opts) => { __carry.push({ o, opts: opts || {} }); carriedObject = o || null; };
    buildCreationGroup = c => {
      const g = new THREE.Group();
      (c.parts || [{ sx: 0.5, sy: 0.5, sz: 0.5, y: 0.25 }]).forEach(p => { const m = new THREE.Mesh(new THREE.BoxGeometry(p.sx, p.sy, p.sz), new THREE.MeshStandardMaterial()); m.position.set(0, p.y, 0); g.add(m); });
      return g;
    };
  `);
  return ctx;
}
const PARTS = [{ sx: 0.9, sy: 0.25, sz: 0.9, y: 0.12 }, { sx: 0.25, sy: 1.4, sz: 0.25, y: 0.95 }, { sx: 0.35, sy: 0.35, sz: 0.35, y: 2.35 }];

describe('a welding job: the parts are on the table before he gets there, and stay real to the end', () => {
  it('a late AI design is waited for before he goes in: the kit (the AI\'s parts) is on the stock when he arrives', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      designCreationWithAI = () => new Promise(r => setTimeout(() => r(${JSON.stringify(PARTS)}), 300));
      var __atVisit = null;
      weldGoToTable = async () => { __atVisit = benchWorkpiece ? benchWorkpiece.userData.weldParts.length : 0; return false; };
    `);
    await runInCtx(ctx, `runWeldJob({ title: 'Heron', x: 1, z: 1 }, 'the meadow')`);
    assert.equal(runInCtx(ctx, '__atVisit'), 3);
  });

  it('at the table with no kit laid, nothing is made up in front of him: the weld does not start', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      var __welded = 0; weldTheJob = async () => { __welded++; return true; };
      weldGoToTable = async act => { clearBenchWorkpiece(); return (await act()) === true; };
    `);
    assert.equal(await runInCtx(ctx, `runWeldJob({ title: 'Heron', x: 1, z: 1 }, 'the meadow')`), 'waiting');
    assert.equal(runInCtx(ctx, '__welded'), 0);
    assert.equal(runInCtx(ctx, 'benchWorkpiece'), null);
  });

  it('a piece welded before a reload stands finished on the table; he goes there and lifts it off', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      var __seen = null;
      weldGoToTable = async act => {
        const p = benchWorkpiece;
        p.updateMatrixWorld(true);
        __seen = { parts: p.userData.weldParts.map(m => +m.position.y.toFixed(3)), onTable: p.parent === scene };
        const r = await act();
        __seen.from = __carry.length && __carry[0].opts.from === p;
        __seen.gone = p.parent === null;
        return r;
      };
    `);
    assert.equal(await runInCtx(ctx, `runWeldJob({ title: 'Owl', x: 1, z: 1, welded: true, parts: ${JSON.stringify(PARTS)} }, 'the meadow')`), true);
    const seen = JSON.parse(runInCtx(ctx, 'JSON.stringify(__seen)'));
    assert.deepEqual(seen.parts, [0.12, 0.95, 2.35]);   // assembled where they belong, not on the stock
    assert.equal(seen.onTable, true);
    assert.equal(seen.from, true);    // lifted from the table piece (js/kelo-handoff.js hides it as his hands close)
    assert.equal(seen.gone, true);
  });

  it('a finished piece of art made elsewhere (placedVerb) is not put on the welding table', async () => {
    const ctx = setup();
    runInCtx(ctx, `var __goes = 0; weldGoToTable = async () => { __goes++; return true; };`);
    assert.equal(await runInCtx(ctx, `runWeldJob({ title: 'Vase', x: 1, z: 1, welded: true, placedVerb: 'carried to his Museum' }, 'his Museum')`), true);
    assert.equal(runInCtx(ctx, '__goes'), 0);
  });
});

describe('a weld waits for the visit he is on', () => {
  it('still inside another building: the job starts when he is out, not before, and it is not a failed try', async () => {
    const ctx = setup();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      let started = null; indoorTrip.active = true;
      weldBringGearAhead = async () => { started = indoorTrip.active ? 'inside' : 'out'; return true; };
      weldGoToTable = async () => true;
      setTimeout(() => { indoorTrip.active = false; }, 600);
      const c = { title: 'Vase', x: 1, z: 1 };
      await runWeldJob(c, 'the meadow');
      return JSON.stringify({ started, tries: c.weldTries || 0 });
    })()`));
    assert.deepEqual(r, { started: 'out', tries: 0 });
  });
});

describe('a heavy welded piece is never lifted by hand', () => {
  // (four parts of about 13 kg; together over 25)
  const FOUR = [0.1, 0.3, 0.5, 0.7].map(y => ({ sx: 2.4, sy: 0.2, sz: 2.4, y }));
  it('over 25 kg with no pallet to be had: it is not started on the table, it waits, and he says why', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      var __w = 0; weldTheJob = async () => { __w++; return true; };
      weldGoToTable = async act => (await act()) === true;
      weldPalletReady = async () => 'I have no empty pallet left';
    `);
    const r = await runInCtx(ctx, `runWeldJob({ title: 'Anvil', x: 1, z: 1, parts: ${JSON.stringify(FOUR)} }, 'the meadow')`);
    assert.equal(r, 'waiting');
    assert.equal(runInCtx(ctx, '__w'), 0);
    assert.equal(runInCtx(ctx, `__carry.filter(c => c.o).length`), 0);
    assert.match(getState(ctx).speechBubble, /too heavy to lift by hand.*I have no empty pallet left/);
  });
  it('while the Haas stands where the pallet goes: the piece waits in his pending builds, nothing begun at later tries, said once', async () => {
    const ctx = setup(['js/items3d.js', 'js/machines.js', 'js/shopmaker.js', 'js/weldcrane.js']);
    runInCtx(ctx, `
      var __geared = 0, __said = [], __says = 0; weldBringGearAhead = async () => { __geared++; return true; };
      savePersistentBrainState = () => { if (/too heavy/.test(state.speechBubble)) __says++; };
      weldRig.built = true; weldRig.group = new THREE.Group(); weldRig.pallet = null;
      weldPalletRoom = () => false;
      var __c = { title: 'Anvil', x: 1, z: 1, parts: ${JSON.stringify(FOUR)} };
      state.pendingBuilds = [{ creation: __c, placeLabel: 'the meadow' }];
    `);
    assert.equal(await runInCtx(ctx, `runWeldJob(__c, 'the meadow')`), 'waiting');
    assert.match(getState(ctx).speechBubble, /about \d+ kg.*the Haas still stands where the pallet goes/);
    const geared = runInCtx(ctx, '__geared');
    // (three more tries, one of them after a reload: the saved build read back)
    runInCtx(ctx, `state.speechBubble = 'On with my day.';`);
    assert.equal(await runInCtx(ctx, `runWeldJob(__c, 'the meadow')`), 'waiting');
    runInCtx(ctx, `state.pendingBuilds = JSON.parse(JSON.stringify(state.pendingBuilds)); __c = state.pendingBuilds[0].creation;`);
    assert.equal(await runInCtx(ctx, `runWeldJob(__c, 'the meadow')`), 'waiting');
    assert.equal(getState(ctx).speechBubble, 'On with my day.');
    assert.equal(runInCtx(ctx, '__says'), 1);
    assert.equal(runInCtx(ctx, '__geared'), geared, 'nothing fetched for a piece that cannot be started');
    assert.equal(getState(ctx).isBuilding, false);
    assert.equal(getState(ctx).pendingBuilds.length, 1);
    assert.equal(runInCtx(ctx, `__c.weldTries || 0`), 0, 'waiting is not a failed try');
    // The Haas gone: the pallet stands there, and the same piece is built on it
    runInCtx(ctx, `
      weldPalletRoom = () => true; weldPalletReady = async () => true; weldPalletBlocked = () => null;
      var __w = 0; weldTheJob = async () => { __w++; return true; }; weldGoToTable = async act => (await act()) === true;`);
    await runInCtx(ctx, `runWeldJob(__c, 'the meadow')`);
    assert.equal(runInCtx(ctx, '__w'), 1);
  });
  it('a shop order for a heavy product waits the same way: listed as missing, never begun, said once; a light one is not held', () => {
    const ctx = setup(['js/items3d.js', 'js/machines.js', 'js/shopmaker.js', 'js/weldcrane.js']);
    const r = JSON.parse(runInCtx(ctx, `
      var hasItem = () => null, theForklift = () => null; weldRig.built = true; weldRig.group = new THREE.Group(); weldRig.pallet = null; weldPalletRoom = () => false;
      jobKnown = () => true; missingForJob = () => []; groundworkReady = () => true;
      buildItemModel3D = n => { const g = new THREE.Group(), s = /cabinet/.test(n) ? 1.2 : 0.2; g.add(new THREE.Mesh(new THREE.BoxGeometry(s, s, s))); return g; };
      const W = MAKER_OUTSIDE_SHOPS.weldstudio; W.plan = () => ({ key: 'weld_mig' }); const job = { product: 'A welded steel cabinet', make: 'cabinet' };
      const miss = W.missing(job), said = [];
      for (let i = 0; i < 3; i++) { state.speechBubble = ''; W.ask(job, miss, ''); said.push(state.speechBubble); }
      const light = W.missing({ product: 'A welded steel bracket', make: 'bracket' }).length;
      weldPalletRoom = () => true; weldRig.pallet = null; const none = W.missing(job).map(m => m.why);
      JSON.stringify({ kg: weldProductKg(job.product), miss: miss.map(m => m.ask), said, light, none })`));
    assert.ok(r.kg > 25, `${r.kg} kg`);
    assert.deepEqual(r.miss, ['an empty pallet at the Welding Studio']);
    assert.match(r.said[0], /too heavy to lift by hand.*the Haas still stands/);
    assert.deepEqual(r.said.slice(1), ['', '']);
    assert.equal(r.light, 0);
    assert.equal(r.none.length, 1, 'and with no forklift to bring one, still held');
  });
  it('welded on the table in an older save: lifted off by nobody; it stands on the pallet and the forklift takes it out', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      weldGoToTable = async act => (await act()) === true;
      weldPalletReady = async () => true; weldPalletBlocked = () => null;
      var __out = 0; weldPalletOut = async c => { __out++; return true; };
    `);
    const r = await runInCtx(ctx, `runWeldJob({ title: 'Anvil', x: 1, z: 1, welded: true, parts: ${JSON.stringify(FOUR)} }, 'the meadow')`);
    assert.equal(r, true);
    assert.equal(runInCtx(ctx, '__out'), 1);
    assert.equal(runInCtx(ctx, `__carry.filter(c => c.o).length`), 0);
  });
  it('a single part over what the crane lifts: the piece is not started, and he says why', async () => {
    const ctx = setup();
    const big = [{ sx: 4, sy: 0.3, sz: 4, y: 0.15 }, { sx: 4, sy: 0.3, sz: 4, y: 0.45 }];
    runInCtx(ctx, `var __w = 0; weldTheJob = async () => { __w++; return true; }; weldGoToTable = async act => (await act()) === true;
      weldPalletReady = async () => true;`);
    const r = await runInCtx(ctx, `runWeldJob({ title: 'Anvil', x: 1, z: 1, parts: ${JSON.stringify(big)} }, 'the meadow')`);
    assert.equal(r, 'waiting');
    assert.equal(runInCtx(ctx, '__w'), 0);
    assert.equal(runInCtx(ctx, `__carry.filter(c => c.o).length`), 0);
    assert.match(getState(ctx).speechBubble, /the crane can't take it/);
  });
});

describe('a Welding Studio shop job (makerWeldRun): its real parts are welded together and lifted off', () => {
  it('passes work = { piece, parts } to weldTheJob at real size, and he lifts the product off the table', async () => {
    const ctx = setup(['js/items3d.js', 'js/machines.js', 'js/shopmaker.js']);
    const state = getState(ctx);
    runInCtx(ctx, `
      var __work = null, __scaleAtWeld = null;
      weldTheJob = async (c, onP, work) => { __work = work; __scaleAtWeld = work && work.piece.scale.x; return true; };
      weldGoToTable = async act => (await act()) === true;
      addMadeThing = () => 'x';
      putAwayItems = async () => true;
    `);
    const r = await runInCtx(ctx, `makerWeldRun({ make: 'steel bracket' })`);
    assert.equal(r, true);
    const w = JSON.parse(runInCtx(ctx, `JSON.stringify({ has: Boolean(__work && __work.piece && __work.parts), n: __work.parts.length, kids: __work.piece.children.length, scale: __scaleAtWeld, life: lifeSize(buildItemModel3D('A welded steel bracket', { label: false }), 1.4).scale.x })`));
    assert.equal(w.has, true);
    assert.ok(w.n >= 1 && w.n === w.kids, `parts ${w.n} of ${w.kids}`);
    assert.ok(Math.abs(w.scale - w.life) < 1e-9, `welded at its real size: ${w.scale} vs ${w.life}`);
    const lift = JSON.parse(runInCtx(ctx, `JSON.stringify({ from: Boolean(__carry[0] && __carry[0].opts.from === __work.piece), onTable: Boolean(__work.piece.parent) })`));
    assert.equal(lift.from, true);
    assert.equal(lift.onTable, false);
    assert.equal(state.isBuilding, false);
  });
});

describe('a shop product drawn from many small pieces', () => {
  it('is welded from its real sections, at most 8; the small ones come on them, and nothing moves or goes missing', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      const mk = () => { const g = new THREE.Group(), add = (s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshStandardMaterial()); m.position.set(...p); g.add(m); };
        add([0.4, 0.03, 0.2], [0, 0.015, 0]); add([0.03, 0.4, 0.2], [-0.18, 0.2, 0]);
        for (let i = 0; i < 30; i++) add([0.02, 0.02, 0.02], i % 2 ? [-0.1 + i * 0.008, 0.04, 0.05] : [-0.15, 0.1 + i * 0.008, 0.05]);
        return g; };
      const spots = g => { g.updateWorldMatrix(true, true); const out = []; g.traverse(o => { if (o.isMesh) { const q = g.worldToLocal(o.getWorldPosition(new THREE.Vector3())); out.push(q.toArray().map(v => v.toFixed(4)).join()); } }); return out.sort(); };
      const before = spots(mk()), p = weldPieceOnTable(mk(), null, true);
      JSON.stringify({ n: p.userData.weldParts.length, same: JSON.stringify(before) === JSON.stringify(spots(p)), meshes: before.length })`));
    assert.equal(r.n, 2);
    assert.equal(r.meshes, 32);
    assert.equal(r.same, true);
  });
});

describe('a shop job is made of its real model', () => {
  it('a model still loading is waited for before the parts are laid out, so nothing is swapped under him', async () => {
    const ctx = setup(['js/items3d.js', 'js/machines.js', 'js/shopmaker.js', 'js/weldcrane.js']);
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      let wrap = null, swapped = false;
      buildItemModel3D = () => { const g = new THREE.Group(); g.userData.realSize = true; const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial()); m.name = swapped ? 'real' : 'drawn'; g.add(m); return g; };
      realModelsPending = () => (swapped ? null : new Promise(r => setTimeout(() => { swapped = true; r(); }, 50)));
      let names = null;
      weldTheJob = async (c, onP, work) => { names = work.parts.map(m => m.name); return true; };
      weldGoToTable = async act => (await act()) === true;
      addMadeThing = () => 'x'; putAwayItems = async () => true;
      await makerWeldRun({ make: 'steel bracket' });
      return JSON.stringify({ names });
    })()`));
    assert.deepEqual(r.names, ['real']);
  });
});

describe('at the table he turns on the spot, and what he holds turns with him', () => {
  it('a turn to face the table takes time (no swing round in one frame)', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      keloGroup = new THREE.Group(); keloGroup.rotation.y = 0;
      var __faces = [];
      keloNextFrame = () => new Promise(r => setTimeout(() => { __faces.push(weldRig.face); r(); }, 16));
    `);
    const t0 = Date.now();
    await runInCtx(ctx, `weldTurnTo(Math.PI / 2)`);
    const ms = Date.now() - t0, faces = JSON.parse(runInCtx(ctx, 'JSON.stringify(__faces)'));
    assert.ok(ms >= (Math.PI / 2) / 4 * 1000 - 20, `${ms} ms`);
    let maxStep = 0;
    for (let i = 1; i < faces.length; i++) maxStep = Math.max(maxStep, Math.abs(faces[i] - faces[i - 1]));
    assert.ok(faces.length > 5 && maxStep < 0.2, `${faces.length} frames, biggest step ${maxStep}`);
    assert.equal(runInCtx(ctx, 'weldRig.face'), Math.PI / 2);
  });

  it('a hand holding something is brought to where he carries it, in front of his right side, through poses his arm can hold, as he turns and walks', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      keloRightArm = new THREE.Group(); keloRightArm.position.set(0.38, 1.63, 0); keloGroup.add(keloRightArm);
      keloRightElbow = new THREE.Group(); keloRightElbow.position.set(0, -0.36, 0); keloRightArm.add(keloRightElbow);
      keloRightHand = new THREE.Group(); keloRightHand.position.set(0, -0.32, 0); keloRightHand.userData.side = 1; keloRightElbow.add(keloRightHand);
      KELO_PALM = 0.055;
      keloAnim = { dt: 1 / 60 };
      poseKeloAtWorkBench = () => {};
      if (typeof keloWeldTorchGroup === 'undefined') globalThis.keloWeldTorchGroup = null;
      if (typeof keloDrillToolGroup === 'undefined') globalThis.keloDrillToolGroup = null;
      weldRig.active = true; keloBody = new THREE.Group();
      weldRig.held = [{ obj: new THREE.Object3D(), side: 'right', off: new THREE.Vector3() }];
      const palm = () => { keloGroup.updateMatrixWorld(true); return keloGroup.worldToLocal(weldPalmWorld(new THREE.Vector3(), keloRightHand)); };
      // (his arm out to the stock when he took it; then he turns right round and walks off)
      weldRig.ik.right = [-1.4, 0.1, -0.15];
      keloRightArm.rotation.set(-1.4, 0, 0.1); keloRightElbow.rotation.set(-0.15, 0, 0);
      weldRig.hand.right = weldPalmWorld(new THREE.Vector3(), keloRightHand);
      let last = palm(), step = 0, minZ = 9, maxY = 0;
      for (let f = 0; f < 120; f++) {
        state.isWalking = f >= 20;
        if (f < 20) { keloGroup.rotation.y += Math.PI / 20; weldArmEase('right', 1 / 60); }
        else { keloGroup.position.z -= 0.04; poseKeloForWelding(f / 60); }
        const l = palm();
        step = Math.max(step, l.distanceTo(last)); minZ = Math.min(minZ, l.z); maxY = Math.max(maxY, l.y); last = l;
      }
      JSON.stringify({ step, minZ, maxY, end: last.toArray(), hand: weldRig.hand.right.distanceTo(weldPalmWorld(new THREE.Vector3(), keloRightHand)), first: palm().y })`));
    assert.ok(r.step < 1.3 / 60 * 2, `his palm moves ${r.step} units in one frame`);
    assert.ok(r.minZ > 0.3, `never at or behind his shoulder: ${r.minZ}`);
    assert.ok(r.maxY < 1.7, `never up over his shoulder: ${r.maxY}`);
    assert.ok(Math.hypot(r.end[0] - 0.3, r.end[1] - 1.2, r.end[2] - 0.5) < 0.12, `carried at ${r.end}`);
    assert.ok(r.hand < 1e-6, `the next reach starts from his palm: ${r.hand}`);
  });
});

describe('his drawn hand is where the welding pose sends it', () => {
  it('after the frame\'s easing moves his arm and body, the arm is solved again on the body as drawn', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      keloBody = new THREE.Group(); keloGroup.add(keloBody);
      keloRightArm = new THREE.Group(); keloRightArm.position.set(-0.33, 1.66, 0); keloBody.add(keloRightArm);
      keloRightElbow = new THREE.Group(); keloRightElbow.position.set(0, -0.36, 0); keloRightArm.add(keloRightElbow);
      keloRightHand = new THREE.Group(); keloRightHand.position.set(0, -0.32, 0); keloRightHand.userData.side = 1; keloRightElbow.add(keloRightHand);
      KELO_PALM = 0.055;
      keloAnim = { dt: 1 / 60, base: {}, vel: {} };
      keloGroup.updateMatrixWorld(true);
      // (a point his arm can reach: where his palm is with the arm forward and the elbow bent)
      keloRightArm.rotation.set(-1.0, 0, 0.1); keloRightElbow.rotation.set(-0.5, 0, 0); keloGroup.updateMatrixWorld(true);
      const want = weldPalmWorld(new THREE.Vector3(), keloRightHand);
      keloRightArm.rotation.set(0, 0, 0); keloRightElbow.rotation.set(0, 0, 0); keloGroup.updateMatrixWorld(true);
      weldRig.hand.right = want.clone(); weldRig.hand.right.userData = 'palm';
      weldSolveArm('right', weldRig.hand.right, weldRightPalm);
      const solved = weldPalmWorld(new THREE.Vector3(), keloRightHand).distanceTo(want);
      // the frame's easing: the arm a little behind, a relaxed elbow, the body leaning in less
      keloRightArm.rotation.x += 0.25; keloRightElbow.rotation.x -= 0.16; keloBody.rotation.x = 0.12;
      keloGroup.updateMatrixWorld(true);
      const eased = weldPalmWorld(new THREE.Vector3(), keloRightHand).distanceTo(want);
      weldArmsAsDrawn();
      keloGroup.updateMatrixWorld(true);
      ({ solved, eased, drawn: weldPalmWorld(new THREE.Vector3(), keloRightHand).distanceTo(want), base: keloAnim.base.rArmX, armX: keloRightArm.rotation.x })`);
    assert.ok(r.solved < 0.02, `solved ${r.solved}`);
    assert.ok(r.eased > 0.08, `the easing moved it ${r.eased}`);
    assert.ok(r.drawn < 0.02, `drawn ${r.drawn}`);
    assert.equal(r.base, r.armX);   // the spring carries on from where the arm is
  });
});

describe('his hands between two steps at the welding table (BUG-181)', () => {
  const RIG = `
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      keloBody = new THREE.Group(); keloGroup.add(keloBody);
      keloRightArm = new THREE.Group(); keloRightArm.position.set(-0.33, 1.66, 0); keloBody.add(keloRightArm);
      keloRightElbow = new THREE.Group(); keloRightElbow.position.set(0, -0.36, 0); keloRightArm.add(keloRightElbow);
      keloRightHand = new THREE.Group(); keloRightHand.position.set(0, -0.32, 0); keloRightHand.userData.side = 1; keloRightElbow.add(keloRightHand);
      KELO_PALM = 0.055; keloAnim = { dt: 1 / 30, base: {}, vel: {} };
      const palm = () => { keloGroup.updateMatrixWorld(true); return weldPalmWorld(new THREE.Vector3(), keloRightHand); };
      const pose = (x, z, e) => { keloRightArm.rotation.set(x, 0, z); keloRightElbow.rotation.set(e, 0, 0); };`;
  it('a reach sets off from where his hand was drawn, his body still low, not from the resting arm', () => {
    const r = runInCtx(setup(), `${RIG}
      pose(-1.2, 0.1, -0.9); keloBody.rotation.x = 0.5; keloGroup.position.y = -0.4;
      weldArmsAsDrawn(1 / 30, false); const was = palm();
      // the next frame's pose begins with him upright and his arm down
      pose(0, 0, 0); keloBody.rotation.x = 0; keloGroup.position.y = 0;
      const want = was.clone().add(new THREE.Vector3(0.1, 0.5, 0.1));
      weldMoveHand('right', want, weldRightPalm);
      keloBody.rotation.x = 0.5; keloGroup.position.y = -0.4; pose(0, 0, 0);
      const bare = palm().distanceTo(was);
      weldArmsAsDrawn(1 / 30, true);
      ({ bare, moved: palm().distanceTo(was) })`);
    assert.ok(r.bare > 0.5, `the resting arm is ${r.bare} away`);
    assert.ok(r.moved < 0.03, `his hand moved ${r.moved} units in the first frame`);
  });
  it('an arm the rig lets go of goes over to standing or walking joint by joint, and gets there', () => {
    const r = runInCtx(setup(), `${RIG}
      weldRig.ik.right = [-2.4, -0.5, -0.7]; pose(-2.4, -0.5, -0.7); weldRig.hand.right = palm(); weldRig.hand.right.userData = 'palm';
      weldArmsAsDrawn(1 / 30, true); let was = palm(), step = 0, n = 0;
      weldRig.hand.right = null; weldRig.ik.right = null;
      for (; n < 90 && weldLetGoOf.right.on; n++) { pose(0, 0.1, -0.16); weldArmsAsDrawn(1 / 30, false); const p = palm(); step = Math.max(step, p.distanceTo(was)); was = p; }
      pose(0, 0.1, -0.16); ({ step, n, end: palm().distanceTo(was) })`);
    assert.ok(r.step < 0.2, `his hand moves ${r.step} units in a frame of 1/30 s`);
    assert.ok(r.n > 10 && r.n < 60, `over in ${r.n} frames`);
    assert.ok(r.end < 1e-6, `and ends in the pose: ${r.end}`);
  });
});

describe('a piece on the table is no taller than he can reach the top of', () => {
  it('a tall design is welded smaller (top 0.62 units over the table); a short one at 0.35 of its size', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `
      showBenchWorkpiece({ title: 'Tower', parts: ${JSON.stringify(PARTS)} });
      const tall = benchWorkpiece.scale.x;
      const tallH = new THREE.Box3().setFromObject(buildCreationGroup({ parts: ${JSON.stringify(PARTS)} })).getSize(new THREE.Vector3()).y * tall;
      showBenchWorkpiece({ title: 'Stub', parts: [{ sx: 0.5, sy: 0.5, sz: 0.5, y: 0.25 }] });
      ({ tall, tallH, short: benchWorkpiece.scale.x })`);
    assert.ok(Math.abs(r.tallH - 0.62) < 1e-6, `${r.tallH}`);
    assert.ok(r.tall < 0.35);
    assert.equal(r.short, 0.35);
  });
});

describe('a part carried to the piece goes along in his hand', () => {
  it('walking faster than his hand moves, the carrying hand stays in front of his chest (not trailing behind)', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      keloBody = new THREE.Group(); keloGroup.add(keloBody);
      keloRightArm = new THREE.Group(); keloRightArm.position.set(-0.33, 1.66, 0); keloBody.add(keloRightArm);
      keloRightElbow = new THREE.Group(); keloRightElbow.position.set(0, -0.36, 0); keloRightArm.add(keloRightElbow);
      keloRightHand = new THREE.Group(); keloRightHand.position.set(0, -0.32, 0); keloRightHand.userData.side = 1; keloRightElbow.add(keloRightHand);
      KELO_PALM = 0.055;
      if (typeof keloWeldTorchGroup === 'undefined') var keloWeldTorchGroup = null;
      if (typeof keloDrillToolGroup === 'undefined') var keloDrillToolGroup = null;
      poseKeloAtWorkBench = () => {};
      keloAnim = { dt: 1 / 60 };
      weldRig.active = true; state.isWalking = true;
      const part = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1)); scene.add(part);
      keloGroup.updateMatrixWorld(true);
      part.position.copy(weldPalmWorld(new THREE.Vector3(), keloRightHand));
      weldGrab(part, 'right');
      // he walks 1.5 units along -x at 2.4 units a second (faster than his hand's 1.3), facing where he goes
      keloGroup.rotation.y = -Math.PI / 2;
      const local = () => { keloGroup.updateMatrixWorld(true); return keloGroup.worldToLocal(weldPalmWorld(new THREE.Vector3(), keloRightHand)); };
      // (first in step on the spot: where his arm holds it in front of him)
      for (let f = 0; f < 60; f++) poseKeloForWelding(f / 60);
      const steady = local();
      let worst = 0;
      for (let f = 0; f < 38; f++) {
        keloGroup.position.x -= 2.4 / 60;
        poseKeloForWelding(f / 60);
        worst = Math.max(worst, local().distanceTo(steady));
      }
      ({ worst })`);
    assert.ok(r.worst < 0.03, `the carrying hand fell ${r.worst} units behind where he holds it`);
  });
});

describe('his arm is not left stuck against its limits', () => {
  it('an arm raised right over his head (both shoulder angles at their limits) still comes down to a point in front of him', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      keloBody = new THREE.Group(); keloGroup.add(keloBody);
      keloRightArm = new THREE.Group(); keloRightArm.position.set(0.33, 1.66, 0); keloBody.add(keloRightArm);
      keloRightElbow = new THREE.Group(); keloRightElbow.position.set(0, -0.36, 0); keloRightArm.add(keloRightElbow);
      keloRightHand = new THREE.Group(); keloRightHand.position.set(0, -0.32, 0); keloRightHand.userData.side = 1; keloRightElbow.add(keloRightHand);
      KELO_PALM = 0.055;
      // (a point his arm reaches: the palm with the arm forward and down, the elbow bent)
      keloRightArm.rotation.set(-0.7, 0, 0.1); keloRightElbow.rotation.set(-0.6, 0, 0); keloGroup.updateMatrixWorld(true);
      const want = weldPalmWorld(new THREE.Vector3(), keloRightHand);
      weldRig.ik.right = [-1.1, 0.1, -0.5];
      const free = weldSolveArm('right', want, weldRightPalm);
      weldRig.ik.right = [-3, -0.5, -0.5];
      const stuck = weldSolveArm('right', want, weldRightPalm);
      JSON.stringify({ free, stuck })`));
    assert.ok(r.free < 0.03, `${r.free}`);
    assert.ok(r.stuck < 0.03, `from the raised arm: ${r.stuck} units off`);
  });
});

describe('he stops the way he walked, then turns to the work', () => {
  it('in the Workshop, arriving at a spot he is not swung round in one frame to the way he faced at the last one', async () => {
    const ctx = setup();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      keloBody = new THREE.Group(); keloGroup.add(keloBody);
      if (typeof keloWeldTorchGroup === 'undefined') globalThis.keloWeldTorchGroup = null;
      if (typeof keloDrillToolGroup === 'undefined') globalThis.keloDrillToolGroup = null;
      poseKeloAtWorkBench = () => {};
      globalThis.KELO_JOINTS = []; globalThis.KELO_HIP_Y = 1; globalThis.KELO_REST_GRIP = 0.2;
      keloRightHand = new THREE.Group(); keloLeftHand = new THREE.Group();
      keloAnim = { dt: 1 / 60 };
      keloNextFrame = () => new Promise(res => setTimeout(res, 5));
      weldRig.active = true; weldRig.pose = null; state.isWalking = false;
      // (he faced the stock pile, PI; the walk to the piece heads him along -x)
      weldRig.face = Math.PI; keloGroup.rotation.y = Math.PI;
      indoorTrip.active = true; indoorTrip.pos = { x: 0, y: 0, z: 0 }; indoorTrip.site = null; indoorTrip.rotY = Math.PI;
      let firstStop = null;
      tripWalk = async pts => {
        indoorTrip.rotY = -Math.PI / 2; state.botRotY = -Math.PI / 2;
        keloGroup.rotation.set(0, -Math.PI / 2, 0);
        // (the first frame standing, before he turns to the work)
        poseKeloForWelding(0);
        firstStop = keloGroup.rotation.y;
      };
      await __realWeldWalkTo('fit');
      return JSON.stringify({ firstStop, end: keloGroup.rotation.y, face: weldRig.face });
    })()`));
    assert.ok(Math.abs(r.firstStop + Math.PI / 2) < 1e-6, `swung to ${r.firstStop} the frame he stopped`);
    assert.ok(Math.abs(r.face - Math.PI) < 1e-6, `then turned to the work: ${r.face}`);
  });
});

describe('a reach starts from his hand as drawn', () => {
  it('the point his hand eases from is where his palm was drawn last frame, not one his arm was never at', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      keloBody = new THREE.Group(); keloGroup.add(keloBody);
      keloRightArm = new THREE.Group(); keloRightArm.position.set(0.33, 1.66, 0); keloBody.add(keloRightArm);
      keloRightElbow = new THREE.Group(); keloRightElbow.position.set(0, -0.36, 0); keloRightArm.add(keloRightElbow);
      keloRightHand = new THREE.Group(); keloRightHand.position.set(0, -0.32, 0); keloRightHand.userData.side = 1; keloRightElbow.add(keloRightHand);
      keloLeftHand = new THREE.Group(); keloLeftArm = new THREE.Group(); keloLeftElbow = new THREE.Group(); keloHead = new THREE.Group();
      KELO_PALM = 0.055;
      if (typeof keloWeldTorchGroup === 'undefined') globalThis.keloWeldTorchGroup = null;
      if (typeof keloDrillToolGroup === 'undefined') globalThis.keloDrillToolGroup = null;
      globalThis.KELO_JOINTS = []; globalThis.KELO_HIP_Y = 0; globalThis.KELO_REST_GRIP = 0.2;
      poseKeloAtWorkBench = () => {};
      keloSquat = () => {};
      keloAnim = { dt: 1 / 60 };
      weldRig.active = true; state.isWalking = false; state.botPos = { x: 0, z: 0 }; state.botAltitudeY = 0; weldRig.face = 0;
      // (the hand drawn in front of him; the point it last eased to left behind his back)
      keloRightArm.rotation.set(-0.7, 0, 0.1); keloRightElbow.rotation.set(-0.6, 0, 0); keloGroup.updateMatrixWorld(true);
      const palm = weldPalmWorld(new THREE.Vector3(), keloRightHand);
      weldRig.drawnPalm = { right: palm.clone(), left: new THREE.Vector3(), t: performance.now() };
      weldRig.hand.right = new THREE.Vector3(0.6, 1.5, -0.5); weldRig.hand.right.userData = 'palm';
      weldRig.ik.right = [-0.7, 0.1, -0.6];
      weldRig.pose = { kind: 'reach', target: v => v.set(0.3, 1.3, 0.6), side: 'right', there: false };
      poseKeloForWelding(0);
      JSON.stringify({ from: weldRig.hand.right.distanceTo(palm), err: weldRig.pose.err })`));
    assert.ok(r.from < 0.03, `the reach eased from ${r.from} units off his drawn palm`);
  });
  it('a palm drawn before he turned and leaned in to the work starts the reach where it is in his torso\'s frame (turned and leaned with him)', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      keloGroup = new THREE.Group(); scene.add(keloGroup);
      keloBody = new THREE.Group(); keloGroup.add(keloBody);
      keloRightArm = new THREE.Group(); keloRightArm.position.set(0.33, 1.66, 0); keloBody.add(keloRightArm);
      keloRightElbow = new THREE.Group(); keloRightElbow.position.set(0, -0.36, 0); keloRightArm.add(keloRightElbow);
      keloRightHand = new THREE.Group(); keloRightHand.position.set(0, -0.32, 0); keloRightHand.userData.side = 1; keloRightElbow.add(keloRightHand);
      keloLeftHand = new THREE.Group(); keloLeftArm = new THREE.Group(); keloLeftElbow = new THREE.Group(); keloHead = new THREE.Group();
      KELO_PALM = 0.055;
      if (typeof keloWeldTorchGroup === 'undefined') globalThis.keloWeldTorchGroup = null;
      if (typeof keloDrillToolGroup === 'undefined') globalThis.keloDrillToolGroup = null;
      globalThis.KELO_JOINTS = []; globalThis.KELO_HIP_Y = 0; globalThis.KELO_REST_GRIP = 0.2;
      poseKeloAtWorkBench = () => {};
      keloSquat = () => {};
      keloAnim = { dt: 1 / 60 };
      weldRig.active = true; state.isWalking = false; state.botPos = { x: 0, z: 0 }; state.botAltitudeY = 0;
      // (drawn carrying in front of his right side while he walked facing +z)
      keloGroup.rotation.set(0, 0, 0);
      keloRightArm.rotation.set(-0.9, 0, 0.1); keloRightElbow.rotation.set(-0.8, 0, 0); keloGroup.updateMatrixWorld(true);
      weldRig.hand.right = weldPalmWorld(new THREE.Vector3(), keloRightHand); weldRig.hand.right.userData = 'palm';
      weldRig.ik.right = [-0.9, 0.1, -0.8];
      weldRig.drawnPalm = null;
      weldArmsAsDrawn();
      const local = keloBody.worldToLocal(weldPalmWorld(new THREE.Vector3(), keloRightHand));
      // (then he stops, turns to face the table, -z, and leans in)
      weldRig.face = Math.PI; weldRig.lean = 0.3;
      weldRig.pose = { kind: 'reach', target: v => v.set(-0.3, 1.3, -0.6), side: 'right', there: false };
      poseKeloForWelding(0);
      keloGroup.updateMatrixWorld(true);
      const want = keloBody.localToWorld(local.clone());
      JSON.stringify({ off: weldRig.hand.right.distanceTo(want), lean: keloBody.rotation.x })`));
    assert.ok(r.lean > 0.05, `he leans in: ${r.lean}`);
    assert.ok(r.off < 0.03, `the reach eased from ${r.off} units off where his hand is in his own frame`);
  });
});

describe('the gas for a weld (BUG-803)', () => {
  const ask = body => { const ctx = setup(); runInCtx(ctx, 'var ITEM_MODEL_RULES = [], hasItem = re => ownedItemNames().find(n => re.test(n)) || null;'); loadScript(ctx, 'js/groundwork.js'); runInCtx(ctx, `var __kept = {}; keptInWorkshop = n => __kept[n] || 0; state.weldSetup = null;`); return JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${body} })())`)); };
  const HP = 'A cylinder of high-purity argon', OWN = 'A 100% argon shielding gas cylinder';
  it("the metal printer's argon, set down at its machine, is not his welding gas: it is missing, and one of his own is not", () => {
    const r = ask(`const gas = WELD_CONSUMABLES.mig.aluminium.find(m => m.role === 'gas'), plan = { consumables: [gas] }, miss = () => missingForJob('x', { tools: [], materials: [gas] }).map(m => m.ask);
      state.toolInventory = ['${HP}']; __kept['${HP}'] = 1; const at = [weldGear(plan).gas.name, miss()]; state.toolInventory.push('${OWN}'); return [at, [weldGear(plan).gas.name, miss()]];`);
    assert.deepEqual(r, [[null, [OWN]], [OWN, []]]);
  });
  it('a second copy the machine does not hold, and the one on the welder, do count', () => {
    const r = ask(`const gas = WELD_CONSUMABLES.mig.aluminium.find(m => m.role === 'gas'); __kept['${HP}'] = 1; state.toolInventory = ['${HP}', '${HP}']; const two = gas.has(); state.toolInventory = ['${HP}']; state.weldSetup = { cylinder: '${HP}' }; return [two, gas.has()];`);
    assert.deepEqual(r, [HP, HP]);
  });
});
