'use strict';

// Where he gets off (js/vehicles.js vehOutSpot): never in something drawn beside the vehicle, like the yard's bollards, which are in no list of
// obstacles. And the e-scooter comes home from a practice ride wheeled in at its dock, not left standing across it (js/skills.js).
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
  return run;
}


describe('off a vehicle, beside what stands there', () => {
  const run = loadReal();
  const off = post => JSON.parse(run(`(() => { solid.pass = 2; keloFloorAt = () => 0; worldObstacles.length = 0; const own = new THREE.Group(); vehicleMeshes.t = own;
    const P = ${JSON.stringify(post)}; solidAround = () => P ? [{ o: new THREE.Group(), i: -1, round: P[2], x: P[0], z: P[1], b: [P[0] - P[2], 0, P[1] - P[2], P[0] + P[2], 1, P[1] + P[2]] }] : [];
    const v = { id: 't', name: 'A pickup truck', x: 0, z: 0, rotY: 0 }; return JSON.stringify([vehOutSpot(v, { x: 0, z: 0 }, { x: 0.4, z: -2.6 }), SOLID.R]); })()`));
  it('free there: the very place beside the door', () => { assert.deepEqual(off(null)[0], { x: 0.4, z: -2.6 }); });
  it('a post there: beside it, clear of it, on the same side and as far out', () => {
    for (const post of [[0.4, -2.6, 0.13], [0.3, -2.4, 0.13], [0.55, -2.8, 0.13]]) {
      const [q, R] = off(post);
      assert.ok(Math.hypot(q.x - post[0], q.z - post[1]) >= post[2] + R, `clear of the post: ${JSON.stringify(q)}`);
      assert.ok(q.z < -1.9, 'on the same side'); assert.ok(Math.hypot(q.x, q.z) >= Math.hypot(0.4, 2.6) - 0.16, 'not nearer to the truck'); assert.ok(Math.hypot(q.x, q.z) <= 3.2 + 1e-9, 'within his reach of it');
    }
  });
});

describe('the e-scooter at its dock', () => {
  const run = loadReal();
  it('home from a practice ride: ridden to behind the dock, wheeled in by hand, plugged in', async () => {
    const r = JSON.parse(await run(`(async () => { const did = []; renderVehicles3D = () => {}; scooterDockShow = () => {}; keloWalkUpTo = async () => true; scooterWheelIn = async () => { did.push('wheeled'); return true; };
      driveVehicle = async (v, to) => { did.push([to.x, to.z].map(q => +q.toFixed(2)).join()); v.x = to.x; v.z = to.z; return true; }; state.riding = null;
      const v = { id: 's', kind: 'scooter', name: 'Stand-up electric scooter', x: 60, z: 0, plugged: false, charge: 30 }; const ok = await scooterRideHome(v, 'home'); const b = scooterDockLine(3);
      return JSON.stringify({ did, ok, plugged: v.plugged, behind: [b.x, b.z].map(q => +q.toFixed(2)).join() }); })()`));
    assert.deepEqual(r.did, [r.behind, 'wheeled']); assert.equal(r.ok, true); assert.equal(r.plugged, true);
  });
  it('standing across the dock, as an older game left it: he takes it from where it stands', async () => {
    const r = await run(`(async () => { let went = 0; choreGo = async () => { went++; return true; }; choreStand = async () => { went++; return false; }; smFree = () => null; vehicleMeshes.s = new THREE.Group();
      const at = async rotY => { went = 0; await scooterRollOut({ id: 's', x: SCOOTER_DOCK.x, z: SCOOTER_DOCK.z, rotY }); return went > 0; }; state.botPos = { x: 0, z: 0 };
      return JSON.stringify([await at(SCOOTER_DOCK.rotY), await at(SCOOTER_DOCK.rotY + Math.PI / 2)]); })()`);
    assert.equal(r, '[true,false]');
  });
});

describe('down on to a seat in LA: the clip carries him there', () => {
  it('his place is the seat at once, and he is drawn from where he stood to it, no more than 20 cm a frame', () => {
    const run = loadReal();
    const r = JSON.parse(run(`(() => { const D = KELO_CLIPS.sitDown, C = keloClip, out = []; keloGroup = new THREE.Group(); C.last = new THREE.Vector3(0, 0, 0); C.lastRot = { x: 0, y: 0, z: 0 }; C.root.cap = true; C.root.siteX = C.root.siteZ = 0;
      const vals = new Float64Array(KELO_CLIP_CHANNELS.length), mask = new Uint8Array(KELO_CLIP_CHANNELS.length);
      for (let t = 0; t <= D.d; t += 1 / 30) { mask.fill(0); keloClipSample(D, t, false, vals, mask); C.ch = { root: vals[KELO_CLIP_CHANNELS.indexOf('root')] }; keloGroup.position.set(1.5, -0.1, 0); keloGroup.rotation.set(0, 0, 0); keloClipRoot(1 / 30); out.push(keloGroup.position.x); }
      return JSON.stringify(out); })()`));
    assert.ok(Math.abs(r[0]) < 0.02, `he starts where he stood: ${r[0]}`); assert.ok(Math.abs(r[r.length - 1] - 1.5) < 0.02, `and ends on the seat: ${r[r.length - 1]}`);
    for (let i = 1; i < r.length; i++) assert.ok(Math.abs(r[i] - r[i - 1]) < 0.32, `${(Math.abs(r[i] - r[i - 1]) / 1.6 * 100).toFixed(0)} cm in a frame`);
  });
});

describe('a vehicle just made beside him', () => {
  it('is in the list of what is solid within a second, one far off is left to the round', () => {
    const run = loadReal();
    const r = JSON.parse(run(`(() => { scene = new THREE.Scene(); keloGroup = new THREE.Group(); solid.pass = 3; for (const k in vehicleMeshes) delete vehicleMeshes[k];
      const make = x => { const g = new THREE.Group(); for (let i = 0; i < 60; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 0.2), new THREE.MeshBasicMaterial()); o.position.set(i * 0.05, 0.8, 0); g.add(o); } g.position.x = x; scene.add(g); return g; };
      const near = vehicleMeshes.a = make(4), far = vehicleMeshes.b = make(90); for (let i = 0; i < 30; i++) solidNewFrame();
      const n = g => g.children.filter(o => solid.recs.has(o)).length, was = [n(near), n(far), solidNear(3.9, 0.4, -0.5, 7, 1.6, 0.5).length]; near.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial())); for (let i = 0; i < 4; i++) solidNewFrame();
      return JSON.stringify([...was, n(near)]); })()`));
    assert.deepEqual(r, [60, 0, 60, 61]);
  });
});

describe('clear of his own machine', () => {
  it('BUG-684: a parked machine is as wide to him as it stands: the blade past its tracks is a box too, the ground beside the tracks behind it stays free', () => {
    const run = loadReal(); const r = JSON.parse(run(`(() => { const g = new THREE.Group(), box = (w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial()); o.position.set(x, y, z); g.add(o); };
      box(6, 2, 3, 0, 1, 0); box(0.4, 1.4, 6, 3.4, 0.7, 0); box(0.3, 0.3, 6, 0, 3.2, 0); vehicleMeshes.d = g; g.position.set(50, 0, 40); g.rotation.y = 0.7;
      const v = { id: 'd', kind: 'dozer', name: 'A bulldozer', x: 50, z: 40, rotY: 0.7 }; state.vehicles = [v]; state.riding = null; invalidateParkBody(); parkObsKey = ''; drvSize = () => ({ half: 1.5, foot: 1.5 }); parkObstaclesFrame();
      const P = worldObstacles.filter(o => o.parkedMachine === 'd'), at = (x, z) => { const X = 50 + Math.cos(0.7) * x + Math.sin(0.7) * z, Z = 40 - Math.sin(0.7) * x + Math.cos(0.7) * z; return Math.min(...P.map(o => obstacleProbe(o, X, Z).d)); };
      return JSON.stringify({ n: P.length, blade: at(3.4, 2.8), other: at(3.4, -2.8), side: at(0, 2.6), body: at(0, 0) }); })()`));
    assert.ok(r.blade < 0 && r.other < 0, `both ends of the blade: ${JSON.stringify(r)}`); assert.ok(r.body < 0); assert.ok(r.side > 0.9, 'the bar over his head shuts nothing'); assert.ok(r.n <= 4, `${r.n} boxes`);
  });
  it('BUG-684: pushed off his place beside the door by what stands there, he is not set down in his own machine; its door leaf does not count', () => {
    const run = loadReal(), go = (own, leaf, post) => JSON.parse(run(`(() => { solid.pass = 2; keloFloorAt = () => 0; worldObstacles.length = 0; const m = new THREE.Group(), b = new THREE.Group(), d = new THREE.Group(); m.add(b, d); m.userData.door = d; vehicleMeshes.t = m;
      const L = [${own ? '{ o: b, r: 0.5, x: 1.3, z: -2.5 },' : ''} ${leaf ? '{ o: d, r: 0.3, x: 0.4, z: -2.6 },' : ''} ${post ? '{ o: new THREE.Group(), r: 0.13, x: 0.4, z: -2.6 }' : ''}]; solidAround = () => L.map(p => ({ o: p.o, i: -1, round: p.r, x: p.x, z: p.z, b: [p.x - p.r, 0, p.z - p.r, p.x + p.r, 1, p.z + p.r] }));
      const q = vehOutSpot({ id: 't', name: 'A pickup truck', x: 0, z: 0, rotY: 0 }, { x: 0, z: 0 }, { x: 0.4, z: -2.6 }); return JSON.stringify({ q, own: Math.hypot(q.x - 1.3, q.z + 2.5) - 0.5, post: Math.hypot(q.x - 0.4, q.z + 2.6) - 0.13 }); })()`));
    assert.deepEqual(go(false, true, false).q, { x: 0.4, z: -2.6 }); const a = go(true, false, true); assert.ok(a.own >= 0.3 && a.post >= 0.3, JSON.stringify(a));
  });
});

describe('a parked vehicle never shuts him in', () => {
  const run = loadReal();
  // (a yard of walls as rounds: shut on three sides, the vehicle, 6 by 3, stands across the fourth or beside it)
  const SET = `solid.pass = 2; keloFloorAt = () => 0; state.riding = null; const m = new THREE.Group(), o = new THREE.Mesh(new THREE.BoxGeometry(6, 2, 3), new THREE.MeshStandardMaterial()); o.position.y = 1; m.add(o); vehicleMeshes.t = m; const v = { id: 't', kind: 'pickup', name: 'A pickup truck', x: 0, z: 0, rotY: 0 };
    const L = []; const post = (x, z) => L.push({ o: new THREE.Group(), i: -1, round: 0.15, x, z, b: [x - 0.15, 0, z - 0.15, x + 0.15, 2, z + 0.15] }); for (let i = -10; i <= 10; i++) post(i * 0.25, -4); for (let z = -4; z <= -1.4; z += 0.25) { post(-2.5, z); post(2.5, z); }
    solidAround = (x, z, y, r) => L.filter(q => Math.abs(q.x - x) < r + 0.2 && Math.abs(q.z - z) < r + 0.2); solidWithin = () => false; solidDoor = () => false;`;
  it('where he would stand there is a way on, or there is none: a wall behind him and the vehicle before him', () => {
    assert.deepEqual(JSON.parse(run(`(() => { ${SET} const p = { x: 0, z: -2.7 }; return JSON.stringify([wayOpenFrom(p, v, v), wayOpenFrom(p, v, { x: 0, z: 9, rotY: 0 }), wayOpenFrom({ x: 0, z: 3 }, v, v)]); })()`)), [false, true, true]);
  });
  it('about to get out there he rolls on first, to a place with a way on from it; with one he stays', async () => {
    const r = JSON.parse(await run(`(async () => { ${SET} const asked = [], real = [wayOpenFrom, boardingSpot, boardingSpotInside]; const go = async open => { asked.length = 0; wayOpenFrom = (p, w, q) => { asked.push(q.x); return open || Math.abs(q.x) > 2; }; boardingSpot = w => ({ x: w.x, z: w.z - 2.7 }); boardingSpotInside = () => false; vehFramesRunning = () => true; ownSideOf = () => 0; manHardGrid = () => ({ near: null, need: 0 }); drvTerrain = () => []; drvOtherVehicles = () => []; manFootprint = () => []; manPoseHits = () => 0; worldObstacles = []; drvSize = () => ({ len: 6, half: 1.5, cx: 0 }); vsTogether = () => [];
        tripReverse = async (w, to, s, own, way) => { const q = way.at(1); state.botPos = { x: q.x, z: q.z }; return true; }; state.riding = 't'; state.botPos = { x: 0, z: 0 }; state.botRotY = Math.PI / 2; const did = await ownSideRoll(v); return [did, +state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)]; };
      const out = [await go(false), await go(true)]; [wayOpenFrom, boardingSpot, boardingSpotInside] = real; state.riding = null; return JSON.stringify(out); })()`));
    assert.equal(r[0][0], true); assert.ok(Math.abs(r[0][1]) > 2 && Math.abs(r[0][1]) < 3, JSON.stringify(r)); assert.equal(r[0][2], 0); assert.deepEqual(r[1], [false, 0, 0]);
  });
  it('its nose hard against another machine, a third close along its side: it rolls away from the first and past the third, never nearer to either', async () => {
    const r = JSON.parse(await run(`(async () => { ${SET} const real = [wayOpenFrom, boardingSpot, boardingSpotInside, tripReverse]; boardingSpot = w => ({ x: w.x, z: w.z - 2.7 }); boardingSpotInside = () => false; vehFramesRunning = () => true; ownSideOf = () => 0; manHardGrid = () => ({ near: null, need: 0 }); drvTerrain = () => []; worldObstacles = []; drvSize = () => ({ v, len: 6, half: 1.5, cx: 0 }); vsTogether = () => [];
        const nose = { x: 4.05, z: 0, a: 0, hl: 1, hw: 4, v: {} }, side = { x: -4, z: 3.55, a: 0, hl: 6, hw: 2, v: {} }, tail = { x: -5.05, z: 0, a: 0, hl: 1, hw: 4, v: {} };
        tripReverse = async (w, to, s, own, way) => { const q = way.at(1); state.botPos = { x: q.x, z: q.z }; return true; }; wayOpenFrom = (p, w, q) => Math.abs(q.x) > 2;
        const go = async list => { drvOtherVehicles = () => list; state.riding = 't'; state.botPos = { x: 0, z: 0 }; state.botRotY = Math.PI / 2; const did = await ownSideRoll(v, q => Math.abs(q.x) > 2); return [did, +state.botPos.x.toFixed(1)]; };
        const out = [await go([nose, side]), await go([nose, side, tail])]; [wayOpenFrom, boardingSpot, boardingSpotInside, tripReverse] = real; state.riding = null; return JSON.stringify(out); })()`));
    assert.deepEqual(r, [[true, -2.4], [false, 0]]);
  });
  it('the gap he opens has room for the planner when there is a place for that, else one he can squeeze through', async () => {
    const r = JSON.parse(await run(`(async () => { ${SET} const real = [wayOpenFrom, boardingSpot, boardingSpotInside]; boardingSpot = w => ({ x: w.x, z: w.z - 2.7 }); boardingSpotInside = () => false; const go = async widest => { const at = []; wayOpenFrom = (p, w, q, room) => q.x >= (room > 0.1 ? widest : 0.4); const did = await wayRoll(async (w, fits) => { for (let x = 0.4; x <= 6; x += 0.4) if (fits({ x, z: 0, rotY: 0 })) { at.push(+x.toFixed(1)); return true; } return false; }, v, v); return [did, at[0]]; };
      const out = [await go(1.5), await go(99)]; [wayOpenFrom, boardingSpot, boardingSpotInside] = real; return JSON.stringify(out); })()`));
    assert.deepEqual(r, [[true, 1.6], [true, 0.4]]);
  });
  it('shut in he takes the one he can move, once from where it stands; not with his hands full, not a trailer, not a broken one', () => {
    const r = JSON.parse(run(`(() => { ${SET} const took = []; wayMoveGo = v => { took.push(v.id); return Promise.resolve(); }; state.botPos = { x: 0, z: -2.7 }; vehDriveRunning = null; post(-2.5, -1.6); const go = (w, hands) => { wayMover = null; state.vehicles = [{ ...v, ...w }]; carriedObject = hands || null; return wayMoveOut({ x: 9, z: 9 }); };
      const walled = () => { const n = L.length; for (let i = -10; i <= 10; i++) post(i * 0.25, -1.4); const r = go({}); L.length = n; return r; };   // (held by walls: with it gone he would be no better off)
      return JSON.stringify({ r: [go({}, {}), go({ kind: 'trailer' }), go({ broken: { at: 1 } }), walled(), go({}), go({}), go({ x: 0.5 })], took }); })()`));
    assert.deepEqual(r, { r: [false, false, false, false, true, false, true], took: ['t', 't'] });
  });
});
