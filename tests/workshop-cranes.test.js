'use strict';

// Jeremiah (2026-12-15): "the heavy-lift cranes in the workshop should have controls and only move when Kelo is
// using them. Also the crane slide bars slide out past the walls". Measured on the real built buildings (three.js,
// the whole game bundle): the 10 t crane over the Taurus, the hangar's 20 t and the big hangar's 20 t.
//   - none moves while other work goes on (a build, any workshop job, a maker job) or without its remote in his hands;
//   - at every end stop of every travel (bridge along its runways, trolley along the bridge, hook up and down) the
//     crane stays on its rails and inside the inner walls, below what is above it, the hook above the floor;
//   - the GM-2-5AX job (key 'taurus', now in the north building) moves no crane; a lift with the 10 t crane: he
//     walks to the remote and takes it, the hook lifts the load and sets it down where it goes, the crane parks, he
//     puts the remote back in its holder, and the crane stays still after.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.join(__dirname, '..');

// The main bundle in a node vm with the real three.js (the buildings are measured, not stand-ins)
function loadReal() {
  const THREE = require('three');
  const noop = () => {};
  const ctx2d = new Proxy({}, { get: (t, p) => p in t ? t[p] : (p === 'measureText' ? () => ({ width: 10 })
    : /ImageData$/.test(p) ? (w = 1, h = 1) => ({ data: new Uint8ClampedArray(4 * Math.max(1, w | 0) * Math.max(1, h | 0)) })
      : /Gradient$|Pattern$/.test(p) ? () => ({ addColorStop() {} }) : () => {}), set: (t, p, v) => { t[p] = v; return true; } });
  const el = () => ({ style: {}, width: 64, height: 64, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, addEventListener: noop,
    removeEventListener: noop, appendChild: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => ctx2d, setAttribute: noop,
    getAttribute: () => null, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  let now = 0;
  const ctx = { addEventListener: noop, removeEventListener: noop, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    document: { getElementById: el, querySelector: () => null, querySelectorAll: () => [], createElement: el, createElementNS: el, addEventListener: noop,
      removeEventListener: noop, head: el(), body: el(), documentElement: el() },
    navigator: { userAgent: 'node' }, location: { href: 'http://localhost/', search: '', hash: '', origin: 'http://localhost', pathname: '/' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => now }, requestAnimationFrame: noop, cancelAnimationFrame: noop, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop }), ResizeObserver: class { observe() {} }, IntersectionObserver: class { observe() {} },
    URL, URLSearchParams, fetch: () => Promise.resolve({ ok: false }), Image: class {}, Audio: class {}, WebGLRenderingContext: class {},
    THREE, console: { log: noop, warn: noop, error: noop }, Math, Date, JSON, Array, Object, Number, String, Boolean, Map, Set,
    Uint8Array, Uint16Array, Uint32Array, Float32Array, Int32Array, Uint8ClampedArray, Promise, Error, TypeError, RegExp };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  ctx.__setNow = v => { now = v; };
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\s+src="(\.\/js\/(?!vendor\/)[^"]+\.js)"/g)].map(m => m[1]);
  vm.createContext(ctx);
  vm.runInContext(scripts.map(r => fs.readFileSync(path.join(ROOT, r), 'utf8')).join('\n;\n'), ctx, { filename: 'kelo.bundle.js' });
  const run = c => vm.runInContext(c, ctx);
  run(`scene = new THREE.Scene(); buildWorkshop3D(); buildWorkshopHangar3D(); buildNorthHangar3D();
    globalThis.__cranes = () => [['10T', wsGroup], ['hangar20T', wsHangar], ['north20T', wnBuilt.hangar]].map(([id, g]) => ({ id, g, crane: g.userData.crane }));`);
  return { ctx, run };
}

// Where every moving part of every crane is (world), to the millimetre
const SNAP = `JSON.stringify(__cranes().map(({ crane }) => { const out = []; crane.updateMatrixWorld(true);
  crane.traverse(o => { if (o.isMesh) { const p = o.getWorldPosition(new THREE.Vector3()); out.push([p.x, p.y, p.z].map(v => Math.round(v * 1000))); } }); return out; }))`;

describe('workshop cranes: still unless Kelo works them with the remote', () => {
  it('no crane moves while he builds, runs a workshop or maker job, or with no remote in his hands', async () => {
    const { ctx, run } = loadReal();
    const before = run(SNAP);
    run(`state.isBuilding = true; workshopJobRunning = { key: 'taurus', at: 0 }; makerJob = { id: 'x' };`);
    for (const t of [1000, 2500, 4000, 9000, 15000, 30000]) {
      ctx.__setNow(t);
      run(`wsFrameHooks.forEach(h => h.fn());`);
    }
    assert.equal(run(SNAP), before, 'the cranes stayed exactly where they were');
    const r = JSON.parse(await run(`(async () => {
      const out = {};
      wsAnimate = async (ms, fn) => { for (let k = 0; k <= 1; k += 0.25) fn(k, k * ms / 1000); };
      for (const id of ['10T', 'hangar20T', 'north20T']) { const rig = wsCraneRigs[id]; out[id] = rig ? await wsCraneMove(rig, { b: rig.lim.b[1], t: rig.lim.t[1], d: rig.lim.d[1] }) : 'no rig'; }
      return JSON.stringify(out);
    })()`));
    assert.deepEqual(r, { '10T': false, hangar20T: false, north20T: false }, 'a move with no remote in his hands is refused');
    assert.equal(run(SNAP), before, 'and nothing moved');
  });
});

describe('workshop cranes: every travel stays on its rails, inside the walls, below the roof', () => {
  it('at every end stop of bridge, trolley and hook, for all three cranes', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`(() => {
      const H = WORKSHOP_HANGAR, N = NORTH_HANGAR;
      // inner walls (building-local x, z), the underside of what is above the crane, the floor
      const room = {
        '10T': { x: [-WS_IN.x, -3.95], z: [-WS_IN.z, 2.2], top: WS_F3 - 0.3, floor: WS_F1 },        // the high bay, up to the stair landings
        hangar20T: { x: [-H.w / 2 + 0.15, H.w / 2 - 0.15], z: [-H.d / 2 + 0.15, H.d / 2 - 0.15], top: H.h - 0.57, floor: 0.12 },   // lights just under the trusses
        north20T: { x: [-N.w / 2 + 0.15, N.w / 2 - 0.15], z: [-N.d / 2 + 0.15, N.d / 2 - 0.15], top: N.h - 0.67, floor: 0.12 }
      };
      const bad = [], seen = [];
      const local = (rig, obj) => {   // its box in the building's own frame
        const b = new THREE.Box3(), w = new THREE.Box3();
        obj.updateMatrixWorld(true);
        obj.traverse(o => { if (!o.isMesh || !o.visible) return; w.setFromObject(o);
          for (const x of [w.min.x, w.max.x]) for (const y of [w.min.y, w.max.y]) for (const z of [w.min.z, w.max.z]) b.expandByPoint(rig.parent.worldToLocal(new THREE.Vector3(x, y, z))); });
        return b;
      };
      for (const id of ['10T', 'hangar20T', 'north20T']) {
        const rig = wsCraneRigs[id], R = room[id];
        if (!rig) { bad.push(id + ': no end stops (no rig)'); continue; }
        const span = rig.run === 'x' ? 'z' : 'x';
        rig.runways.forEach(rw => {
          if (rw.a0 < R[rig.run][0] || rw.a1 > R[rig.run][1]) bad.push(id + ': runway ends outside the walls ' + rw.a0 + '..' + rw.a1);
          if (rw.c < R[span][0] || rw.c > R[span][1]) bad.push(id + ': runway outside the walls at ' + rw.c);
        });
        const railLo = Math.max(...rig.runways.map(rw => rw.a0)), railHi = Math.min(...rig.runways.map(rw => rw.a1));
        for (const b of rig.lim.b) for (const t of rig.lim.t) for (const d of rig.lim.d) {
          rig.pose = { b, t, d }; wsCraneApply(rig);
          const all = local(rig, rig.bridge), trolley = local(rig, rig.trolley), block = local(rig, rig.block);
          const girders = new THREE.Box3();
          rig.bridge.children.forEach(c => { if (c.isMesh && c.scale[span] > 2) girders.union(local(rig, c)); });
          const tag = id + ' b' + b.toFixed(2) + ' t' + t.toFixed(2) + ' d' + d.toFixed(2);
          ['x', 'z'].forEach(a => { if (all.min[a] < R[a][0] - 1e-6 || all.max[a] > R[a][1] + 1e-6) bad.push(tag + ': ' + a + ' ' + all.min[a].toFixed(3) + '..' + all.max[a].toFixed(3) + ' outside ' + R[a]); });
          const bridgeOnly = local(rig, rig.bridge); // (along the run the bridge, trolley and hook share one footprint)
          if (bridgeOnly.min[rig.run] < railLo - 1e-6 || bridgeOnly.max[rig.run] > railHi + 1e-6) bad.push(tag + ': off the end of its runways');
          if (all.max.y > R.top) bad.push(tag + ': top ' + all.max.y.toFixed(3) + ' above ' + R.top);
          if (block.min.y < R.floor) bad.push(tag + ': hook below the floor ' + block.min.y.toFixed(3));
          if (trolley.min[span] < girders.min[span] - 1e-6 || trolley.max[span] > girders.max[span] + 1e-6) bad.push(tag + ': trolley off its girders');
          seen.push(tag);
        }
        rig.pose = { ...rig.park }; wsCraneApply(rig);
        // past every end stop: held at it
        const p = wsCraneClamp(rig, { b: 1e3, t: -1e3, d: 1e3 });
        if (p.b !== rig.lim.b[1] || p.t !== rig.lim.t[0] || p.d !== rig.lim.d[1]) bad.push(id + ': travel not held at its end stops');
      }
      return JSON.stringify({ bad, n: seen.length });
    })()`));
    assert.deepEqual(r.bad, [], r.bad.join('\n'));
    assert.equal(r.n, 24, 'eight end-stop corners for each of three cranes');
  });
});

describe('workshop cranes: a lift works the crane only with the remote in his hands', () => {
  it('the GM-2-5AX job (the old Taurus key, now in the north building) moves no crane', async () => {
    const { ctx, run } = loadReal();
    const before = run(SNAP);
    const r = JSON.parse(await run(`(async () => {
      const log = [];
      machineStep = async (c, title, ms, anim) => { log.push(title); if (anim) for (let k = 0; k <= 1; k += 0.25) anim(k, k); return true; };
      writeCam = async () => {}; useWorkshopSupply = () => {};
      northJibClampCasting = async () => { log.push("the jib (tests/north-jib-clamp.test.js)"); return true; };
      const def = WORKSHOP_MACHINES.taurus, model = taurusModel(7.4);
      const ok = await def.plan({ make: 'a ship propeller' }).stops[0].act({ model, say() {}, world: () => ({ x: 0, y: 0, z: 0 }) });
      return JSON.stringify({ ok, building: def.building, log });
    })()`));
    assert.equal(r.ok, true);
    assert.equal(r.building, 'north', 'the machine stands in the north building (no overhead crane there)');
    assert.ok(!r.log.some(t => /cran/i.test(t)), 'no crane step: ' + r.log.join(' | '));
    ctx.__setNow(5000); run(`wsFrameHooks.forEach(h => h.fn());`);
    assert.equal(run(SNAP), before, 'no crane moved');
  });

  it('10 t: he walks to the remote, takes it, the hook lifts a load from the bay floor to another spot, parks, puts it back; still after', async () => {
    const { ctx, run } = loadReal();
    const r = JSON.parse(await run(`(async () => {
      const rig = wsCraneRigs['10T'], log = [], frames = [];
      wsAnimate = async (ms, fn) => { for (let i = 0; i <= 20; i++) { fn(i / 20, i / 20 * ms / 1000); frames.push(rig.operator); } };
      tripFace = () => {};
      setCarriedObject = (o, ms, opts) => { log.push(['carry', o ? o.name : null]); carriedObject = o; if (!o && opts && opts.placed) opts.placed(new THREE.Group()); };
      keloHandoffSettled = async () => {};
      const site = { group: wsGroup }, back = { x: -5.0, z: 1.0 };
      indoorTrip.pos = siteToWorld(site, back.x, back.z, WS_F1);
      const c = { say: () => {}, idle: () => {}, face: () => {}, walk: async (x, z) => { log.push(['walk', +x.toFixed(2), +z.toFixed(2)]); indoorTrip.pos = siteToWorld(site, x, z, WS_F1); } };
      const load = new THREE.Group(); load.name = 'testLoad';
      load.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.6)));
      const from = siteToWorld(site, -5.9, -4.0, WS_F1), to = siteToWorld(site, -5.2, 0.8, WS_F1);
      load.position.set(from.x, from.y, from.z); scene.add(load);
      const attach = rig.block.attach.bind(rig.block);
      rig.block.attach = o => { log.push(['hooked', rig.block.getWorldPosition(new THREE.Vector3()).toArray()]); return attach(o); };
      const ok = await wsCraneLift(c, rig, { load, loadH: 0.3, to, onLanded: l => scene.attach(l) });
      const end = load.getWorldPosition(new THREE.Vector3()).toArray();
      return JSON.stringify({ ok, log, frames, from, to, end, op: rig.operator, pose: rig.pose, park: rig.park, parked: rig.remote.parked.visible, stand: rig.remote.stand });
    })()`));
    assert.equal(r.ok, true);
    const walks = r.log.filter(e => e[0] === 'walk');
    assert.deepEqual(walks[0].slice(1), [r.stand.x, r.stand.z], 'first he walks to the remote');
    assert.deepEqual(walks[walks.length - 1].slice(1), [-5, 1], 'and at the end back where he was');
    assert.deepEqual(r.log.filter(e => e[0] === 'carry').map(e => e[1]), ['craneRemoteInHand:10T', null], 'he takes the remote and puts it back');
    const iTake = r.log.findIndex(e => e[0] === 'carry' && e[1]), iBack = r.log.findIndex(e => e[0] === 'carry' && !e[1]), iHook = r.log.findIndex(e => e[0] === 'hooked');
    assert.ok(iTake < iHook && iHook < iBack, 'the hook takes the load only while he holds the remote');
    assert.ok(r.frames.length > 0 && r.frames.every(op => op === 'kelo'), 'every frame of crane travel was with the remote in his hands');
    const h = r.log[iHook][1];
    assert.ok(Math.hypot(h[0] - r.from.x, h[2] - r.from.z) < 0.01, 'hook straight over the load');
    ['x', 'y', 'z'].forEach((a, i) => assert.ok(Math.abs(r.end[i] - r.to[a]) < 0.01, `set down where it was to go (${a}): ${r.end[i]} vs ${r.to[a]}`));
    assert.equal(r.op, null, 'nobody is working it after');
    assert.deepEqual(r.pose, r.park, 'parked');
    assert.equal(r.parked, true, 'the remote is back in its holder');
    const before = run(SNAP);
    run(`state.isBuilding = true; workshopJobRunning = { key: 'taurus', at: 0 };`);
    for (const t of [5000, 12000, 20000]) { ctx.__setNow(t); run(`wsFrameHooks.forEach(h => h.fn());`); }
    assert.equal(run(SNAP), before, 'still after he put the remote back');
  });
});
