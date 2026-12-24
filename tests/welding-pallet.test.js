'use strict';
// A welded piece over 25 kg (js/workshop.js WELD_HAND_KG) is never lifted by hand: it is built on a wooden pallet on
// the Welding Studio's floor (js/welding.js WELD_PALLET, in front of the table's right end, where the Haas VS-1 stood), where the forklift's forks go
// under it along its runners, and the forklift takes it out with Kelo driving (js/workshop.js weldPalletOut). Before:
// it stayed on the table, "too heavy", and the build waited there for good.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
const { loadBundle } = require('./bundle-sandbox');
const THREE = require('../node_modules/three');

function setup() {
  const ctx = createGameContext(['js/workshop.js', 'js/welding.js', 'js/weldlook.js', 'js/weldhood.js'], { THREE, MAP_LAYOUT: { weld: { x: 10, z: 5 } } });
  runInCtx(ctx, `
    var WELD_STUDIO = { x: 10, z: 5 };
    var scene = new THREE.Scene();
    var studioGroup = new THREE.Group(); studioGroup.position.set(10, 0, 5); scene.add(studioGroup);
    var weldStudio = { group: studioGroup, gy: 0 };
    function getAnalyticalGroundHeight() { return 0; }
    var wsGroup = null;
    var FORKLIFT_SCALE = 1.5;
    // (forklift.js's pallet: 5 deck boards, 3 runners, then its load)
    function palletModel() {
      const g = new THREE.Group();
      for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.025, 0.14)); m.position.set(0, 0.14, -0.45 + i * 0.225); g.add(m); }
      [-0.5, 0, 0.5].forEach(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.0)); m.position.set(x, 0.06, 0); g.add(m); });
      const load = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 0.8)); load.position.y = 0.46; g.add(load);
      return g;
    }
    function buildCreationGroup(c) {
      const g = new THREE.Group();
      c.parts.forEach(p => { const m = new THREE.Mesh(new THREE.BoxGeometry(p.sx, p.sy, p.sz), new THREE.MeshStandardMaterial()); m.position.set(0, p.y, 0); g.add(m); });
      return g;
    }
    weldRig.group = new THREE.Group(); scene.add(weldRig.group);
    weldRig.pallet = weldPalletModel(); weldRig.group.add(weldRig.pallet);
  `);
  return ctx;
}
// (a base plate, a post and a box on it: about 27 kg welded up at the table scale, 44 cm across)
const HEAVY = [{ sx: 2.0, sy: 0.12, sz: 2.0, y: 0.06 }, { sx: 0.3, sy: 0.6, sz: 0.3, y: 0.42 }, { sx: 1.6, sy: 1.2, sz: 1.6, y: 0.7 }];
const LIGHT = [{ sx: 0.9, sy: 0.25, sz: 0.9, y: 0.12 }, { sx: 0.25, sy: 1.4, sz: 0.25, y: 0.95 }];

describe('a heavy welded piece is built on a floor pallet', () => {
  it('the build pallet stands empty on the floor at its spot, real size (1.2 x 1.04 m at the forklift scale)', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      scene.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(weldRig.pallet), s = b.getSize(new THREE.Vector3());
      JSON.stringify({ n: weldRig.pallet.children[0].children.length, x: (b.min.x + b.max.x) / 2 - 10, z: (b.min.z + b.max.z) / 2 - 5, bottom: b.min.y, top: b.max.y, w: s.x, d: s.z, free: weldPalletFree() })`));
    assert.equal(r.n, 8, 'deck boards and runners only, no load');
    assert.ok(Math.abs(r.x - 3.3) < 1e-6 && Math.abs(r.z - 2.45) < 1e-6, `at ${r.x}, ${r.z}`);
    assert.ok(Math.abs(r.bottom) < 1e-6, `on the floor: ${r.bottom}`);
    assert.ok(Math.abs(r.w - 1.56) < 1e-6 && Math.abs(r.d - 1.8) < 1e-6, `${r.w} x ${r.d}`);
    assert.ok(Math.abs(r.top - runInCtx(ctx, 'weldPalletTop()')) < 1e-6, `deck top ${r.top}`);
    assert.equal(r.free, true);
  });

  it('over 25 kg: the piece is set up on the pallet deck, its parts still cut on the stock on the table', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      showBenchWorkpiece({ title: 'Heavy', parts: ${JSON.stringify(HEAVY)} });
      scene.updateMatrixWorld(true);
      const p = benchWorkpiece, box = new THREE.Box3();
      const parts = p.userData.weldParts.map(m => { box.setFromObject(m); return { x: (box.min.x + box.max.x) / 2 - 10, z: (box.min.z + box.max.z) / 2 - 5, bottom: box.min.y }; });
      // (where the piece will stand once built: every part at its home)
      const homes = p.userData.weldParts.map(m => { const q = m.position.clone(); m.position.copy(m.userData.home.p); m.updateWorldMatrix(true, false); box.setFromObject(m); m.position.copy(q); return { minZ: box.min.z - 5, maxZ: box.max.z - 5, minX: box.min.x - 10, maxX: box.max.x - 10, bottom: box.min.y }; });
      JSON.stringify({ onPallet: p.userData.onPallet === true, parent: p.parent === weldRig.pallet, kg: weldPieceKg(p), parts, homes, free: weldPalletFree() })`));
    assert.ok(r.kg > 25, `${r.kg} kg`);
    assert.equal(r.onPallet, true);
    assert.equal(r.parent, true, 'a child of the pallet: it goes where the pallet goes');
    assert.equal(r.free, false);
    r.parts.forEach(a => {
      assert.ok(a.bottom >= 1.44 - 1e-6, `cut parts on the table: ${a.bottom}`);
      assert.ok(Math.abs(a.z - 0.3) < 0.01, `on the stock: ${a.z}`);
    });
    const top = runInCtx(ctx, 'weldPalletTop()');
    assert.ok(Math.abs(Math.min(...r.homes.map(h => h.bottom)) - top) < 1e-3, `stands on the deck: ${r.homes.map(h => h.bottom)}`);
    r.homes.forEach(h => {
      assert.ok(h.maxZ <= 2.45 + 0.93 - 0.1 + 1e-6 && h.minZ >= 2.45 - 0.93 - 1e-6, `on the deck front to back: ${h.minZ}..${h.maxZ}`);
      assert.ok(h.minX >= 3.3 - 0.8 - 1e-6 && h.maxX <= 3.3 + 0.8 + 1e-6, `on the deck side to side: ${h.minX}..${h.maxX}`);
    });
  });

  it('25 kg or under: on the table as before, the pallet left empty', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      showBenchWorkpiece({ title: 'Light', parts: ${JSON.stringify(LIGHT)} });
      JSON.stringify({ kg: weldPieceKg(benchWorkpiece), onPallet: Boolean(benchWorkpiece.userData.onPallet), free: weldPalletFree() })`));
    assert.ok(r.kg <= 25, `${r.kg} kg`);
    assert.equal(r.onPallet, false);
    assert.equal(r.free, true);
  });

  it('where he works on it: the piece in front of him within his arm, squatting, and his spot off the pallet', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      showBenchWorkpiece({ title: 'Heavy', parts: ${JSON.stringify(HEAVY)} });
      scene.updateMatrixWorld(true);
      const w = benchWorkpiece.getWorldPosition(new THREE.Vector3());
      JSON.stringify({ spot: WELD_SPOTS.pallet, piece: { x: w.x - 10, z: w.z - 5 } })`));
    // (his spot is in front of the deck's front edge, not on it, and the piece is before his right shoulder)
    assert.ok(r.spot.z > 2.45 + 0.96, `stands off the pallet: z ${r.spot.z}`);
    assert.ok(Math.abs(r.spot.x - r.piece.x - 0.22) < 0.05, `piece before his right shoulder: ${r.spot.x} vs ${r.piece.x}`);
    assert.ok(r.spot.z - r.piece.z < 0.75, `piece ${(r.spot.z - r.piece.z).toFixed(2)} u in front of him`);
  });

  it('the forklift waits for the errand he is on, instead of being refused in the middle of it', async () => {
    const ctx = setup();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      showBenchWorkpiece({ title: 'Heavy', parts: ${JSON.stringify(HEAVY)} });
      benchWorkpiece.userData.title = 'Heavy';
      var WORKSHOP_SITE = { x: 0, z: 0 }, vehicleMeshes = {}; globalThis.WORKSHOP_SITE = WORKSHOP_SITE; globalThis.vehicleMeshes = vehicleMeshes;
      let busyAt = null; globalThis.state = globalThis.state || {};
      theForklift = () => ({ id: 'fl' }); forkliftPalletPickPlan = async () => ({}); projectForkliftCarryTo = async () => true;
      forkliftCarryBuildParts = async () => { busyAt = state.isBusy; return false; };
      state.isBusy = true; setTimeout(() => { state.isBusy = false; }, 400);
      const why = await weldPalletOut({ title: 'Heavy' }, 'Heavy');
      return JSON.stringify({ busyAt, why });
    })()`));
    assert.equal(r.busyAt, false);
    assert.match(r.why, /could not take it/);
  });

  it('pallets he was sent are used up once: they stand in the hall and are gone from everything he owns', async () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/weldcrane.js'), 'utf8');
    const cut = n => { const a = src.search(new RegExp('^(async )?(function|const) ' + n + '\\b', 'm')), b = src.indexOf('\n    }', a); return src.slice(a, src[src.indexOf(n, a) + n.length] === ' ' ? src.indexOf(';\n', a) + 1 : b + 6); };
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      ${['WELD_SPARES', 'WELD_PALLET_ITEM', 'weldPalletReady', 'weldPalletBlocked'].map(cut).join('\n')}
      globalThis.state = globalThis.state || {}; let spares = [], asked = 0;
      var weldPalletFree = () => false, weldPalletRoom = () => true, weldSpareRoom = () => true, weldSparesNow = () => spares, theForklift = () => ({}), addItemRequest = () => { asked++; };
      var hasItem = re => [...state.toolInventory, ...state.belongings.map(b => b.name)].find(n => re.test(n)) || null, forkliftCarryBuildParts = async () => false;
      var weldPalletsDraw = () => { spares = [new THREE.Group()]; };
      weldRig.built = true; weldRig.pallet = null; Object.assign(state, { toolInventory: [], unstoredItems: [], belongings: [], requestsToUser: [], weldSetup: { pallets: 0, palletGone: true, hoses: {}, kept: [] } });
      const first = await weldPalletReady();
      state.belongings.push({ name: WELD_PALLET_ITEM.ask, category: 'material' }); state.unstoredItems.push(WELD_PALLET_ITEM.ask);
      await weldPalletReady(); const left = state.belongings.length + state.unstoredItems.length, pallets = state.weldSetup.pallets; spares = [];
      return { first, asked, left, pallets, again: weldPalletBlocked() };
    })()`);
    assert.deepEqual({ ...r }, { first: 'I have no empty pallet left', asked: 1, left: 0, pallets: 2, again: 'I have no empty pallet left' });
  });

  it('forklifted out, it is drawn on its pallet at the size and turn it had (not a full-size copy)', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `
      var emergentCreationsGroup = new THREE.Group();
      // (scene.js: the creation drawn at its world size where it stands)
      spawnEmergent3DObjectInWorld = function (c) { const g = buildCreationGroup(c); g.position.set(c.x, 0, c.z); emergentCreationsGroup.add(g); };
      // (workshop.js wraps it; loaded again so the wrap sees this one)
      ${require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'workshop.js'), 'utf8').split('// A sculpture forklifted out on its pallet')[1].replace(/^.*\n/, '')}
      spawnEmergent3DObjectInWorld({ title: 'Heavy', x: 40, z: 6, parts: ${JSON.stringify(HEAVY)}, pallet: { ry: 1.2, dx: 0, dy: weldPalletTop(), dz: 0.4, pieceRy: 3.14, scale: 0.35 } });
      const g = emergentCreationsGroup.children[0];
      g.updateMatrixWorld(true);
      const pal = g.children.find(o => o.name === 'weldPallet'), inner = g.children.find(o => o !== pal);
      const pb = new THREE.Box3().setFromObject(pal);
      JSON.stringify({ n: g.children.length, scale: inner.scale.x, ry: pal.rotation.y, palBottom: pb.min.y, palTop: pb.max.y, innerY: inner.position.y })`));
    assert.equal(r.n, 2);
    assert.equal(r.scale, 0.35);
    assert.equal(r.ry, 1.2);
    assert.ok(Math.abs(r.palBottom) < 1e-6, `pallet on the ground: ${r.palBottom}`);
    assert.ok(Math.abs(r.innerY - r.palTop) < 1e-3, `piece on the deck: ${r.innerY} vs ${r.palTop}`);
  });
});

describe('the forklift can take the pallet out, and bring the next one', () => {
  // (as it will be once both Haas mills stand in the north building; and the wing's back wall taken as solid: the
  // forklift's floor list has the road behind the hangar running on over the wing's wall, js/forklift.js flOnFloor)
  const start = `
      setTimeout = f => Promise.resolve().then(f);
      WORKSHOP_MACHINES.haasvs1.building = 'north'; WORKSHOP_MACHINES.haasvs3.building = 'north';
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const site = workshopSite(), S = WORKSHOP_SITE, park = FORKLIFT_CHARGER.park, wb = wsWingBounds();
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      state.vehicles = [{ id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY }];
      const loc = p => ({ x: WELD_STUDIO.x - S.x + p.x, z: WELD_STUDIO.z - S.z + p.z });
      // (every pose's corners, load and margin aside: south of the wing's back wall while it is east of the hangar)
      const wallHit = (q, loaded) => { const f = flFwd(q.ry), sd = flSide(q.ry); return [FL_SIZE.back, loaded ? FL_SIZE.load + FL_SIZE.loadHalf.z : FL_SIZE.forkTip].some(u => [-0.9, 0.9].some(v => { const x = q.x + f.x * u + sd.x * v, z = q.z + f.z * u + sd.z * v; return x > wb.x0 && x < wb.x1 && z < wb.z0; })); };
      const hitsOf = (plan, base) => { const hits = []; plan.legs.filter(l => l.poses).forEach(l => l.poses.forEach((q, i) => {
        const h = wallHit(q, l.loaded) ? 'through the back wall' : l.outside ? flSiteHit(base, flWorldPrep(flWorldObstacles(state.vehicles[0])), l.loaded)(q) : forkliftPoseHit(q, base, l.loaded);
        if (h && i) hits.push(l.say + ': ' + h); })); return hits; };`;
  it('plans a clear run to the build pallet, forks along its runners, and out of the hangar door loaded, never through a wall', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${start}
      const spot = loc(WELD_PALLET);
      const plan = await forkliftPalletPickPlan(site, state.vehicles[0], spot, { ry: [Math.PI / 2], obstacles: weldForkTight });
      if (plan.fail) return JSON.stringify({ fail: plan.fail });
      const base = weldForkTight(wsObstacles(1)).filter(c => Math.hypot(c.x - spot.x, c.z - spot.z) > FL_SIZE.loadHalf.x * 0.9 || c.wall);
      return JSON.stringify({ kinds: plan.legs.map(l => l.kind + (l.loaded ? '+' : '')), hits: hitsOf(plan, base), stage: [plan.stage.x - spot.x, plan.stage.z - spot.z],
        inside: spot.z - 0.78 > wb.z0, pillar: base.some(c => Math.hypot(c.x - loc(WELD_CRANE).x, c.z - loc(WELD_CRANE).z) < 0.3) });
    })()`));
    assert.ok(!r.fail, r.fail);
    assert.deepEqual(r.kinds, ['drive', 'lift', 'back+', 'drive+']);
    assert.deepEqual(r.hits, []);
    assert.equal(r.inside, true, 'the pallet stands inside the hall');
    assert.equal(r.pillar, true, "the crane's pillar is one of its obstacles");
    assert.ok(r.stage.every(v => Math.abs(v) < 0.05), `forks under the pallet: off by ${r.stage}`);
  });
  it('1.2 m stay clear beside it to the welder, and the crane reaches wherever a heavy part stands on it (BUG-200)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${start}
      const R = WS_WING.spots.rack, P = loc(WELD_PALLET), H = WELD_PALLET_HALF, st = loc({ x: 0, z: 0 });
      const plasma = wsObstacles(1).filter(c => c.x > P.x && Math.abs(c.z - P.z) < H.z + c.r && !c.wall && c.x < P.x + 4).map(c => c.x - c.r), reach = [];
      for (const x of [-0.55, 0, 0.55]) for (const z of [-0.6, 0, 0.6]) reach.push(Boolean(weldCranePoseAt(weldLocal(WELD_PALLET.x + x, 1.2, WELD_PALLET.z + z), 0.5)));
      return JSON.stringify({ way: (P.x - H.x - (R.x + R.w / 2)) / 1.6, other: Math.min(...plasma) - P.x - H.x, reach, model: [H.x * 2 / FORKLIFT_SCALE - FL_PALLET.w, H.z * 2 / FORKLIFT_SCALE - FL_PALLET.l] }); })()`));
    assert.ok(r.way >= 1.2, `${r.way.toFixed(2)} m`); assert.ok(r.other > 0.45, `${r.other} u to the plasma table's side`);
    assert.ok(r.reach.every(Boolean), `crane reach ${r.reach}`); assert.ok(r.model.every(v => Math.abs(v) < 0.001), String(r.model));
  });
  for (const k of [0, 1]) it(`brings spare pallet ${k + 1} from its spot in the hall to exactly the build spot and goes home, all clear`, async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${start}
      const g = weldRig.group = {}, mk = at => { const q = loc(at); return { position: { x: S.x + q.x, y: weldLocal(0, 0, 0).y + at.h, z: S.z + q.z }, parent: g }; };
      weldRig.spares = WELD_SPARES.map(mk);
      const plan = await weldPalletBringPlan(site, state.vehicles[0], weldRig.spares[${k}]);
      if (plan.fail) return JSON.stringify({ fail: plan.fail });
      const at = loc(WELD_PALLET), src = loc(WELD_SPARES[${k}]);
      return JSON.stringify({ kinds: plan.legs.map(l => l.kind + (l.loaded ? '+' : '')), hits: hitsOf(plan, weldForkTight(weldForkObstacles())), drop: [plan.drop.x - at.x, plan.drop.z - at.z], stage: [plan.stage.x - src.x, plan.stage.z - src.z], ry: plan.legs.find(l => /^To the Welding/.test(l.say || '')).poses.at(-1).ry });
    })()`));
    assert.ok(!r.fail, r.fail);
    assert.deepEqual(r.kinds, ['drive', 'lift', 'back+', 'drive+', 'lower', 'back', 'drive']);
    assert.deepEqual(r.hits, []);
    assert.ok(r.drop.every(v => Math.abs(v) < 0.01), `set down off by ${r.drop}`);
    assert.ok(r.stage.every(v => Math.abs(v) < 0.2), `forks under the spare: off by ${r.stage}`);
    assert.ok(Math.abs(Math.sin(r.ry) - 1) < 1e-6 && Math.abs(Math.cos(r.ry)) < 1e-6, `set down heading 90 degrees, as the pallet is turned: ${r.ry}`);
  });
});
