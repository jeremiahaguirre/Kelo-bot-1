'use strict';
// A sheet onto a CNC router's bed (js/forklift.js forkliftSheetToBed, forkliftSheetBedPlan, flSlideSheet): the
// forklift comes up in the 20 t lift, takes the pallet at the router's P/D on floor 4, raises its deck level with
// the bed (0.88 m), creeps up until the pallet's far edge is 5 cm off the loading end, waits while he slides the
// sheet across by hand from the side of the forks, backs the empty pallet to the P/D, sets it down and goes home.
// Every pose is clear of the floor's obstacles; his walk beside the forks is on the deck and clear; his hands stay
// within his reach of where he walks; the sheet ends fully on the bed.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('Forklift: a sheet onto a CNC router bed', () => {
  const { ctx, run } = loadBundle();
  ctx.setTimeout = setTimeout;

  it('plans each router P/D: lift, level with the bed, creep to 5 cm, slide, back, set down, home', async () => {
    await run(`(async () => {
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const S = WORKSHOP_SITE, B = NORTH_BUILDING, park = FORKLIFT_CHARGER.park;
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      const v = { id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY };
      const out = [];
      // (from the charger to the lift and home again is the same drive for every P/D, and nearly all the work: a leg
      // with the same ends, load and obstacles as one already planned gives that one's result, BUG-100)
      const siteHit = flSiteHit, planLeg = forkliftLeg, legs = new Map();
      flSiteHit = (base, world, loaded) => Object.assign(siteHit(base, world, loaded), { same: JSON.stringify([base, world.list, loaded]) });
      forkliftLeg = async (site, from, to, circles, loaded, hit) => {
        if (!hit || !hit.same || circles.length) return planLeg(site, from, to, circles, loaded, hit);
        const k = JSON.stringify([from, to, loaded]) + hit.same;
        if (!legs.has(k)) legs.set(k, await planLeg(site, from, to, circles, loaded, hit));
        return legs.get(k);
      };
      // (the sheet across the forks, the default since option A, at a P/D facing the bed's long side (glass+CNC's
      // layout); lengthwise at one facing the bed's end (the older layout): the test runs on either)
      for (const pd of northBuildingPD().filter(q => /^[RW]/.test(q.key))) {
        const md = WORKSHOP_MACHINES[pd.machine], turned = Math.abs(Math.sin(md.at.ry || 0)) > 0.7;
        const alongForks = turned ? md.size.d : md.size.w, longSide = alongForks <= Math.min(md.size.w, md.size.d) + 1e-9;
        const sheet = longSide ? {} : { across: false };
        const plan = await forkliftSheetBedPlan(null, v, pd.key, 0.88, 'plywood sheet stock', sheet);
        if (plan.fail) { out.push({ key: pd.key, fail: plan.fail }); continue; }
        const def = WORKSHOP_MACHINES[pd.machine], f = flFwd(plan.bed.pose.ry), c = flLoadAt(plan.bed.pose);
        const face = B.x + def.at.x + def.size.d / 2;
        const gap = (S.x + c.x - FL_SIZE.loadHalf.x) - face;
        const obst = northFloorObstacles(pd.floor), others = obst.filter(o => o.flWhat !== plan.bed.machine);
        const prep = flWorldPrep(others), on = northFloorOn(pd.floor);
        const hits = [];
        plan.legs.filter(l => l.poses && l.y !== undefined).forEach(l => l.poses.forEach((q, i) => { const h = forkliftWorldHit(q, prep, l.loaded, on); if (h && i) hits.push(l.say + ': ' + h); }));
        // his walk and his hands (at the start and the end of each push), and the truck's side
        const w = flSheetPush(plan.bed.pose, plan.bed.side, sheet), sd = flSide(plan.bed.pose.ry);
        const reachM = [];
        w.stages.forEach(st => [[st.from, st.k0], [st.to, st.k1]].forEach(([p, k]) => st.grip(k).forEach(h => reachM.push(Math.hypot(h.x - p.x, h.z - p.z) / 1.6))));
        const pts = [w.off, ...w.stages.flatMap(st => [st.from, st.to])];
        const walkClear = pts.every(p => on(p.x, p.z) && obst.every(o => obstacleProbe(o, p.x, p.z).d > (o.flWhat === plan.bed.machine ? 0.2 : 0.3)));
        const toTruck = Math.min(...w.stages.map(st => Math.abs((st.from.x - S.x - plan.bed.pose.x) * sd.x + (st.from.z - S.z - plan.bed.pose.z) * sd.z))) - FL_SIZE.halfW;
        // the sheet's back edge after the push: at the bed's loading end, past the pallet's far edge
        const backAfter = flSheetSpec(sheet).back0 + w.len, palletFar = FL_SIZE.load + FL_SIZE.loadHalf.x;
        // the two pushes add up to the whole push, the second takes over where the first stopped
        const joined = Math.abs(w.stages[0].k1 - w.stages[1].k0) < 1e-9 && w.stages[0].k0 === 0 && Math.abs(w.stages[1].k1 - w.len) < 1e-9;
        out.push({ key: pd.key, kinds: plan.legs.map(l => l.kind + (l.loaded ? '+' : '')), gap, deck: plan.legs.find(l => l.kind === 'mast' && l.deckY).deckY - plan.floorY,
          hits, reachM, walkClear, toTruck, joined, onBed: backAfter - palletFar, lower: plan.legs.find(l => l.kind === 'lower').what });
      }
      flSiteHit = siteHit; forkliftLeg = planLeg;
      globalThis.__sheet = JSON.stringify(out); globalThis.__legs = legs.size;
    })()`);
    const out = JSON.parse(ctx.__sheet);
    console.log('# SHEET TO BED', JSON.stringify(out.map(o => ({ key: o.key, fail: o.fail, gap: o.gap && +o.gap.toFixed(3), reach: o.reachM && o.reachM.map(v => +v.toFixed(2)), toTruck: o.toTruck && +o.toTruck.toFixed(2) }))));
    assert.equal(out.length, 5, 'W1, R1-R4');
    assert.equal(ctx.__legs, 2, 'to the lift and home, planned once each');
    out.forEach(o => {
      assert.ok(!o.fail, `P/D ${o.key}: ${o.fail}`);
      assert.deepEqual(o.kinds, ['ride', 'drive', 'ride', 'drive', 'lift', 'mast', 'drive+', 'slide', 'back+', 'mast', 'lower', 'back', 'drive', 'ride', 'drive'], o.key);
      assert.ok(Math.abs(o.gap - 0.08) < 1e-6, `P/D ${o.key}: pallet ${o.gap} u off the loading end`);
      assert.ok(Math.abs(o.deck - 0.88 * 1.6) < 1e-9, 'deck level with the bed');
      assert.deepEqual(o.hits, [], o.key);
      assert.ok(o.walkClear, `P/D ${o.key}: his walk beside the forks is on the deck and clear`);
      assert.ok(o.toTruck > 0.15, `P/D ${o.key}: ${o.toTruck} u off the truck's side`);
      o.reachM.forEach(r => assert.ok(r < 0.4, `P/D ${o.key}: a hand ${r.toFixed(2)} m from his middle`));
      assert.ok(o.joined, 'the second push takes over where the first stopped');
      assert.ok(Math.abs(o.onBed - 0.08) < 1e-9, `P/D ${o.key}: the sheet's back edge ${o.onBed} u past the pallet's far edge`);
      assert.equal(o.lower, 'an empty pallet');
    });
  });

  it('the run legs: the mast leg and the slide leg are driven by forkliftRunPlan; the sheet moves only with him', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'forklift.js'), 'utf8');
    assert.match(src, /leg\.kind === 'mast'/);
    assert.match(src, /leg\.kind === 'slide'\) \{\s*await flSlideSheet\(/);
    const body = src.slice(src.indexOf('async function flSlideSheet'), src.indexOf('// He takes a pallet to a P/D point'));
    assert.match(body, /k = Math\.max\(k, Math\.min\(st\.k1, st\.k0 \+ \(p\.x - st\.from\.x\) \* f\.x/, 'the sheet follows his walk along the push');
    assert.match(body, /setKeloReach\(hands, 600000, \{ held: true \}\)/, 'his hands stay on its back edge while he walks it across (a plain reach is let go of as he walks: 67 cm off, BUG-87)');
    assert.match(body, /liftSeatMove\(truck, off, false\);[\s\S]*setKeloReach\(hands[\s\S]*liftSeatMove\(truck, null, true\);\s*\}/, 'he gets down first and is up on the seat again before it backs off (he was in the seat in one frame, BUG-749)');
  });
});

// The sheet's mesh with the real three.js (the shared sandbox's three.js is a stand-in without geometry)
function real() {
  if (real.c) return real.c;
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('three');
  const ROOT = path.join(__dirname, '..'), noop = () => {};
  const ctx2d = new Proxy({}, { get: (t, p) => p in t ? t[p] : (p === 'measureText' ? () => ({ width: 10 })
    : /ImageData$/.test(p) ? (w = 1, h = 1) => ({ data: new Uint8ClampedArray(4 * Math.max(1, w | 0) * Math.max(1, h | 0)) })
      : /Gradient$|Pattern$/.test(p) ? () => ({ addColorStop() {} }) : () => {}), set: (t, p, v) => { t[p] = v; return true; } });
  const el = () => ({ style: {}, width: 64, height: 64, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, addEventListener: noop,
    removeEventListener: noop, appendChild: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => ctx2d, setAttribute: noop,
    getAttribute: () => null, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const ctx = { addEventListener: noop, removeEventListener: noop, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    document: { getElementById: el, querySelector: () => null, querySelectorAll: () => [], createElement: el, createElementNS: el, addEventListener: noop,
      removeEventListener: noop, head: el(), body: el(), documentElement: el() },
    navigator: { userAgent: 'node' }, location: { href: 'http://localhost/', search: '', hash: '', origin: 'http://localhost', pathname: '/' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => 0 }, requestAnimationFrame: noop, cancelAnimationFrame: noop, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop }), ResizeObserver: class { observe() {} }, IntersectionObserver: class { observe() {} },
    URL, URLSearchParams, fetch: () => Promise.resolve({ ok: false }), Image: class {}, Audio: class {}, WebGLRenderingContext: class {},
    THREE, console: { log: noop, warn: noop, error: noop }, Math, Date, JSON, Array, Object, Number, String, Boolean, Map, Set,
    Uint8Array, Uint16Array, Uint32Array, Float32Array, Int32Array, Uint8ClampedArray, Promise, Error, TypeError, RegExp };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\s+src="(\.\/js\/(?!vendor\/)[^"]+\.js)"/g)].map(m => m[1]);
  vm.createContext(ctx);
  vm.runInContext(scripts.map(r => fs.readFileSync(path.join(ROOT, r), 'utf8')).join('\n;\n'), ctx, { filename: 'kelo.bundle.js' });
  return (real.c = { ctx, run: c => vm.runInContext(c, ctx) });
}

describe('Forklift: the real-size sheet on the pallet (opts.sheet)', () => {
  it('the deck comes out level with the bed once the mast stands upright, however the forks were tilted when it was worked out', () => {
    const r = JSON.parse(real().run(`(() => {
      const m = new THREE.Group(), mast = new THREE.Group(), car = new THREE.Group(), pal = new THREE.Group(), was = vehicleMeshes.flT;
      m.add(mast); mast.add(car); car.add(pal); pal.position.x = FL_SIZE.load; pal.scale.setScalar(FORKLIFT_SCALE); m.position.y = 13.65;
      m.userData = { mast, carriage: car }; vehicleMeshes.flT = m;
      const v = { id: 'flT' }, y = 13.65 + 0.88 * 1.6; forkliftMast(v, 0.25, 0.08);
      const h = flMastForDeck(v, pal, y, 0), left = [car.position.y, mast.rotation.z];
      forkliftMast(v, h, 0); m.updateMatrixWorld(true);
      const deck = pal.localToWorld(new THREE.Vector3(0, FL_PALLET_DECK, 0)).y;
      if (was) vehicleMeshes.flT = was; else delete vehicleMeshes.flT;
      return JSON.stringify({ off: deck - y, left });
    })()`));
    assert.ok(Math.abs(r.off) < 1e-6, `the deck is ${r.off} units off the bed`);
    assert.deepEqual(r.left, [0.25, 0.08], 'working it out moves nothing');
  });

  it('the sheet is real size (plywood 2440 x 1220 x 18 mm at 1.6 u/m by default, its length across the forks, option A), drawn on the pallet from the start, his hands on its edges', () => {
    const r = JSON.parse(real().run(`(() => {
      const spec = flSheetSpec(), k = FORKLIFT_SCALE;
      const pal = palletModel('plywood sheet stock', { sheet: {} });
      const sh = pal.children[8], g = sh.geometry.parameters;
      // a custom sheet: 1220 x 610 x 6 mm aluminium
      const small = flSheetSpec({ w: 1.22, d: 0.61, t: 0.006, material: 'aluminium' });
      // the delivered pallet with the old small box: it gets the sheet once; a second call leaves it as it is
      const old = palletModel('sheet stock'), boxW = old.children[8].geometry.parameters.width;
      const swapped = flPalletSheet(old, spec), again = flPalletSheet(old, spec), kept = old.children[8];
      // his grip points against the sheet's edges (pose at the origin, heading 0)
      const pose = { x: 0, z: 0, ry: 0 }, S = WORKSHOP_SITE, f = flFwd(0), sd = flSide(0);
      const loc = p => ({ u: (p.x - S.x) * f.x + (p.z - S.z) * f.z, l: (p.x - S.x) * sd.x + (p.z - S.z) * sd.z });
      const w = flSheetPush(pose, 1, spec);
      const g1 = w.stages[0].grip(0).map(loc), g2 = w.stages[1].grip(w.stages[1].k0).map(loc);
      const walk = w.stages.flatMap(st => [st.from, st.to]).map(loc);
      return JSON.stringify({ L: g.width * k, T: g.height * k, W: g.depth * k, back: sh.position.x * k - spec.halfL + FL_SIZE.load,
        bottom: sh.position.y - g.height / 2, deck: FL_PALLET_DECK, n: pal.children.length, ud: sh.userData.sheet,
        small: [small.halfL * 2, small.halfW * 2, small.tU, small.material], boxW, swapped, again, kept: old.children.length === 9 && kept.geometry.parameters.width * k,
        g1, g2, walk, spec: { back0: spec.back0, halfW: spec.halfW, bodyFront: FL_SIZE.bodyFront }, k1: w.stages[0].k1 });
    })()`));
    const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} vs ${b}`);
    near(r.L, 1.22 * 1.6, '1220 along the forks'); near(r.W, 2.44 * 1.6, '2440 across them'); near(r.T, 0.018 * 1.6, 'thickness');
    near(r.bottom, r.deck, 'lying on the deck');
    near(r.back, r.spec.back0, 'back edge where the push starts');
    assert.ok(r.spec.back0 > r.spec.bodyFront, 'its back edge is ahead of the fork face (not through the mast)');
    assert.equal(r.n, 9, 'one mesh: the pallet\'s ninth child, the one handed to onBed');
    assert.deepEqual(r.ud, { w: 2.44, d: 1.22, t: 0.018, material: 'plywood', across: true });
    r.small.slice(0, 3).forEach((v, i) => near(v, [0.61, 1.22, 0.006][i] * 1.6, 'custom sheet (across the forks by default)'));
    assert.equal(r.small[3], 'aluminium');
    assert.ok(r.boxW < 1.2, 'the old pallet carried the small box');
    assert.equal(r.swapped, true); assert.equal(r.again, false, 'a pallet already carrying the sheet keeps the same mesh');
    near(r.kept, 1.22 * 1.6, 'swapped to the real sheet');
    // first push: both hands on its side edge; second push: both on its back edge, by the corner, inside the sheet
    r.g1.forEach(h => near(h.l, r.spec.halfW, 'first push: hand on the side edge'));
    r.g2.forEach(h => { near(h.u, r.spec.back0 + r.k1, 'second push: hand on the back edge'); assert.ok(h.l > 0 && h.l < r.spec.halfW, 'within the edge'); });
    // he walks outside the sheet, never through it
    r.walk.forEach(p => assert.ok(p.l >= r.spec.halfW + 0.3 - 1e-9, `walk ${p.l} u off the forks' middle`));
  });

  it('a delivery carries the sheet: the loaded footprint takes in its overhang, the set-down sheet is avoided on the way back', () => {
    const r = JSON.parse(real().run(`(() => {
      const q = { x: 0, z: 0, ry: 0 }, S = WORKSHOP_SITE, f = flFwd(0);
      // an obstacle 0.6 u off the pallet's side, by its middle: clear of the pallet, under the sheet (across the forks)
      const sd = flSide(0), u = FL_SIZE.load, l = FL_SIZE.loadHalf.z + 0.6, o = { x: S.x + f.x * u + sd.x * l, z: S.z + f.z * u + sd.z * l, r: 0.1 };
      const hit = () => Boolean(forkliftPoseHit(q, [{ x: o.x - S.x, z: o.z - S.z, r: o.r }], true));
      const before = hit();
      const restore = flUseSheet({});
      const during = hit(), left = flSheetLeft(q), front = flLoadFront();
      const inLeft = left.length === 1 && obstacleProbe(left[0], o.x, o.z).d < 0;
      restore();
      return JSON.stringify({ F: FL_SIZE, before, during, after: hit(), extraAfter: FL_LOAD_EXTRA, front, inLeft, noLeft: flSheetLeft(q).length });
    })()`));
    assert.equal(r.before, false, 'the pallet alone clears it');
    assert.equal(r.during, true, 'with the sheet on, the overhang hits it');
    assert.equal(r.after, false); assert.equal(r.extraAfter, null, 'restored after the run');
    assert.ok(Math.abs(r.front - (Math.max(r.F.load - 0.976, r.F.bodyFront + 0.05) + 1.952)) < 1e-9, 'loaded front at the sheet\'s front edge');
    assert.equal(r.inLeft, true, 'the sheet left on the set-down pallet is an obstacle where it lies');
    assert.equal(r.noLeft, 0);
  });

  it('router plywood goes up with its sheet (WORKSHOP_SUPPLIES.plywood.sheet), drawn on the waiting pallet as he loads it', async () => {
    const R = real();
    R.ctx.setTimeout = setTimeout;
    await R.run(`(async () => {
      state.belongings.push({ name: 'A 4x8 sheet of Baltic birch plywood', category: 'item' });
      if (typeof invalidateOwnedCache === 'function') invalidateOwnedCache();
      const calls = [], keep = forkliftSupplyDelivery;
      forkliftSupplyDelivery = async (pd, what, setDown, opts) => { calls.push({ pd, what, opts }); return true; };
      await wsLiftHeavySupplies('avid4896', WORKSHOP_MACHINES.avid4896, { make: 'a plywood sign' }, []);
      forkliftSupplyDelivery = keep;
      globalThis.__deliv = JSON.stringify(calls);
    })()`);
    const calls = JSON.parse(R.ctx.__deliv);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].opts, { sheet: { w: 2.44, d: 1.22, t: 0.018, material: 'plywood', across: true } });
  });

  it('after a reload a P/D pallet with its sheet is drawn again at load (an old save\'s record without .sheet gets the real one); empty pallets are not', () => {
    const r = JSON.parse(real().run(`(() => {
      scene = new THREE.Scene();
      const B = NORTH_BUILDING, pd = northBuildingPD().find(q => q.key === 'R4'), pw = northBuildingToWorld(pd.x, pd.z);
      const pd2 = northBuildingPD().find(q => q.key === 'R3'), pw2 = northBuildingToWorld(pd2.x, pd2.z);
      state.workshop = state.workshop || {};
      state.workshop.pallets = [
        { what: 'plywood sheet stock', x: pw.x, z: pw.z, ry: Math.PI, at: 1, floor: 4 },
        { what: 'an empty pallet', x: pw2.x, z: pw2.z, ry: 0, at: 2, floor: 4 }];
      const n1 = flRestoreSheetPallets({ position: { y: WORKSHOP_PAD_Y } });
      const n2 = flRestoreSheetPallets({ position: { y: WORKSHOP_PAD_Y } });
      const pal = scene.children.find(o => o.userData.isPallet), sh = pal.children[8];
      return JSON.stringify({ n1, n2, y: pal.position.y - WORKSHOP_PAD_Y - B.floors[3], ud: sh.userData.sheet, L: sh.geometry.parameters.width * FORKLIFT_SCALE, ry: pal.rotation.y,
        wrapped: String(northRestoreSkids).includes('flRestoreSheetPallets') });
    })()`));
    assert.equal(r.n1, 1, 'the plywood pallet, not the empty one');
    assert.equal(r.n2, 0, 'not twice');
    assert.ok(Math.abs(r.y) < 1e-9, 'on floor 4');
    assert.deepEqual(r.ud, { w: 2.44, d: 1.22, t: 0.018, material: 'plywood', across: true });
    assert.ok(Math.abs(r.L - 1.952) < 1e-9, '1220 along the forks');
    assert.ok(Math.abs(r.ry - Math.PI) < 1e-9);
    assert.equal(r.wrapped, true, 'run when the north building is built (northRestoreSkids)');
  });
});
