'use strict';
// LA shops with real goods (js/lahollywood.js laGarmentStock): each shop builder is run in the harness (its
// drawing helpers stubbed), and its stock is measured: every thing he can buy is on show as a real-size model,
// in his reach where he takes it, standing on what holds it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, loadScript, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..'), U = 1.6;
const body = fs.readFileSync(path.join(ROOT, 'js/kelo-body.js'), 'utf8');
const num = re => Number(body.match(re)[1]);
const REACH = num(/KELO_SHOULDER = (?:KELO_ADULT \? \{[^}]*\} : )?\{ x: [\d.]+, y: ([\d.]+) \}/) + num(/KELO_UPPER_ARM = (?:KELO_ADULT \? [\d.]+ : )?([\d.]+)/) + num(/KELO_FOREARM = (?:KELO_ADULT \? [\d.]+ : )?([\d.]+)/);
const LA_CURB = 0.15;

// a model file's size (metres, x y z)
function glbSize(file) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/items', file)), len = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + len).toString());
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; a.min.forEach((v, i) => { mn[i] = Math.min(mn[i], v); }); a.max.forEach((v, i) => { mx[i] = Math.max(mx[i], v); }); }));
  return { min: mn, max: mx, size: mx.map((v, i) => v - mn[i]) };
}

// a model's size with its nodes placed (models with named moving parts keep each part's pivot as its node origin)
function glbSizeNodes(file) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/items', file)), len = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + len).toString());
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], names = [];
  const nodes = {};
  j.nodes.forEach(n => { nodes[n.name] = { t: n.translation || [0, 0, 0], mesh: n.mesh }; if (n.mesh === undefined) return; names.push(n.name); const t = n.translation || [0, 0, 0];
    j.meshes[n.mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; a.min.forEach((v, i) => { mn[i] = Math.min(mn[i], v + t[i]); }); a.max.forEach((v, i) => { mx[i] = Math.max(mx[i], v + t[i]); }); }); });
  return { min: mn, max: mx, size: mx.map((v, i) => v - mn[i]), names, nodes, j };
}
// one node's mesh bounds in the model's frame
function nodeBox(G, name) {
  const n = G.nodes[name], t = n.t, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  G.j.meshes[n.mesh].primitives.forEach(p => { const a = G.j.accessors[p.attributes.POSITION]; a.min.forEach((v, i) => { mn[i] = Math.min(mn[i], v + t[i]); }); a.max.forEach((v, i) => { mx[i] = Math.max(mx[i], v + t[i]); }); });
  return { min: mn, max: mx };
}

// build a shop: its drawing helpers that need a browser are stubbed, its models never load (slots only)
function buildShop(call) {
  const ctx = createGameContext([]);
  runInCtx(ctx, `
    (() => { const ce = document.createElement.bind(document); document.createElement = t => { if (t !== 'canvas') return ce(t);
      const c2 = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'createImageData' || k === 'getImageData' ? (w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }) : k === 'measureText' ? () => ({ width: 10 }) : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
      return { width: 0, height: 0, style: {}, getContext: () => c2 }; }; })();
    var state = {}, LA_BUILDERS = [], LA_K = 0.416, LA_LAYER = 5;
    function laSheet(px, py) { return { x: (px - 1000) * LA_K, z: (py - 746) * LA_K }; }
    function laOnReady() {}
    THREE.Color.prototype.multiplyScalar = THREE.Color.prototype.setHex = function () { return this; };
    THREE.Object3D.prototype.rotateX = THREE.Object3D.prototype.translate = function () { return this; };
    if (!THREE.MeshStandardMaterial.prototype.addEventListener) THREE.MeshStandardMaterial.prototype.addEventListener = function () {};
    var deepStub = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'isObject3D' ? false : deepStub(), apply: () => deepStub(), construct: () => new THREE.Group() });
  `);
  for (const f of ['js/latrain.js', 'js/lacity.js', 'js/lashops.js', 'js/lahollywood.js', 'js/lafronts.js', 'js/lacoast.js']) loadScript(ctx, f);
  runInCtx(ctx, `laMergeStatic = () => {}; laSignBack = m => m; laGarmentGlb = () => new Promise(() => {}); laProductMat = () => new THREE.MeshStandardMaterial({ color: 0xffffff }); laProducts = () => {}; laFrSign = laFrAwningPrint = laFrTiles = () => new THREE.Group(); laFrNeonWords = laFrDone = laFrDoorBulbs = laFrGooseneck = laFrAwningEnds = () => {}; laHwArchSign = () => new THREE.Group(); laHwTileRows = () => {};
    THREE.Shape = THREE.Path = function () { const o = { holes: [] }; ['moveTo', 'lineTo', 'closePath', 'splineThru', 'quadraticCurveTo', 'bezierCurveTo', 'absarc', 'arc', 'absellipse', 'ellipse'].forEach(k => { o[k] = () => o; }); return o; };
    (() => { const MSM = THREE.MeshStandardMaterial; THREE.MeshStandardMaterial = function (p) { const o = new MSM(p); o.map = { repeat: { set() {} } }; return o; }; THREE.MeshStandardMaterial.prototype = MSM.prototype; })();`);
  for (let i = 0; i < 40; i++) {
    try { return JSON.parse(runInCtx(ctx, `JSON.stringify((() => { const W = { group: new THREE.Group(), ticks: [], roofs: [], shops: {} }; const s = ${call}; return { browse: s.browse, catalog: s.catalog, counter: s.counter, slots: s.stock ? s.stock.slots : [], rack: s.rackStock ? s.rackStock.slots : [] }; })())`)); }
    catch (e) { const m = /^(\w+) is not defined/.exec(e.message); if (!m) throw e; runInCtx(ctx, `var ${m[1]} = deepStub();`); }
  }
  throw new Error('could not build');
}

describe('Pacific Surf Co.: real boards, wetsuits, tees and wax', () => {
  const S = buildShop('laBeachSurf(W, 0, 0, 21, 24)');
  const sz = { surfboard: glbSize('surfboard.glb'), boogie: glbSize('boogie-board.glb'), wax: glbSize('surf-wax.glb'), wetsuit: glbSize('hanger-wetsuit.glb'), tee: glbSize('hanger-tee.glb') };

  it('the models are real size', () => {
    assert.ok(Math.abs(sz.surfboard.size[0] - 2.74) < 0.01, `9 ft longboard ${sz.surfboard.size[0]}`);
    assert.ok(Math.abs(sz.boogie.size[0] - 1.23) < 0.01 && Math.abs(sz.boogie.size[2] - 0.55) < 0.01, 'a 1.05 m bodyboard (1.23 m with its leash), 0.55 m wide');
    assert.ok(Math.abs(sz.wax.size[0] - 0.09) < 0.005, 'a 90 mm bar of wax');
    assert.ok(Math.abs(-sz.wetsuit.min[1] - 1.384) < 0.005, 'a youth fullsuit hangs 1.38 m below its hook');
  });

  it('everything he can buy here is on show as the real thing, where he reaches for it', () => {
    S.catalog.forEach(it => {
      const spot = S.browse.find(b => b.items.includes(it.id));
      assert.ok(spot, `${it.id}: a display he goes to`);
      const mine = S.slots.filter(s => s.id === it.id);
      assert.ok(mine.length > 0, `${it.id}: on show`);
      const near = Math.min(...mine.map(s => Math.hypot(s.x - spot.reach.x, s.z - spot.reach.z)));
      assert.ok(near < 1.2, `${it.id}: the nearest one ${near.toFixed(2)} from where he reaches`);
      assert.ok(spot.reach.y < REACH, `${it.id}: reach ${spot.reach.y} under his ${REACH}`);
      assert.ok(Math.hypot(spot.x - spot.reach.x, spot.z - spot.reach.z) < 2.6, `${it.id}: within an arm and a lean of where he stands`);
    });
  });

  it('boards stand on their tails on the plinth and the rental rack; the hanging things clear the floor', () => {
    const floor = 0, plinthTop = 0.2, rackTop = LA_CURB + 0.05 + 0.25;
    assert.equal(S.slots.filter(s => s.kind === 'surfboard').length, 7, 'four on the plinth, three to rent');
    assert.ok(S.slots.some(s => s.kind === 'wetsuit'), 'wetsuits on their rail');
    S.slots.filter(s => s.kind === 'surfboard' || s.kind === 'boogie').forEach(s => {
      // stood on end (rz 90 degrees): the model's x runs up, its tail (min x) at the bottom
      assert.ok(Math.abs(s.rz - Math.PI / 2) < 1e-9);
      const bottom = s.y + sz[s.kind].min[0] * U, base = s.rack === 'rental' ? rackTop : plinthTop;
      assert.ok(Math.abs(bottom - base) < 0.03, `${s.id} at x ${s.x}: tail ${bottom.toFixed(3)} on ${base}`);
    });
    // side by side on the plinth without touching (width across, 0.57 m)
    const plinth = S.slots.filter(s => s.rack === 'plinth').map(s => ({ x: s.x, w: sz[s.kind].size[2] * U })).sort((a, b) => a.x - b.x);
    for (let i = 1; i < plinth.length; i++) assert.ok(plinth[i].x - plinth[i - 1].x > (plinth[i].w + plinth[i - 1].w) / 2, 'boards apart');
    S.slots.filter(s => s.kind === 'wetsuit' || s.kind === 'tee').forEach(s => assert.ok(s.y + sz[s.kind].min[1] * U > floor + 0.2, `${s.kind} hem above the floor`));
  });
});

describe('Coastal Beach Gear: every thing he can buy stands there as the real thing', () => {
  const S = buildShop('laBeachGear(W, 0, 0, 22, 28)');
  const file = { ball: 'beach-ball', bucket: 'sand-bucket', towel: 'beach-towel', cooler: 'cooler', umbrella: 'rolled-beach-umbrella', shades: 'mirror-sunglasses', cap: 'ball-cap', visor: 'sun-visor' };
  const sz = {}; for (const k in file) sz[k] = glbSize(file[k] + '.glb');
  // a slot's box in the shop's frame
  const box = s => { const c = Math.abs(Math.cos(s.ry)), n = Math.abs(Math.sin(s.ry)), z = sz[s.kind], w = (z.size[0] * c + z.size[2] * n) * U / 2, d = (z.size[0] * n + z.size[2] * c) * U / 2, mx = (z.min[0] + z.max[0]) / 2 * U, mz = (z.min[2] + z.max[2]) / 2 * U, x = s.x + mx * Math.cos(s.ry) + mz * Math.sin(s.ry), zz = s.z - mx * Math.sin(s.ry) + mz * Math.cos(s.ry); return { s, x0: x - w, x1: x + w, y0: s.y + z.min[1] * U, y1: s.y + z.max[1] * U, z0: zz - d, z1: zz + d }; };

  it('each has a shelf he goes to, in his reach', () => {
    assert.equal(S.catalog.length, 8);
    S.catalog.forEach(it => {
      const spot = S.browse.find(b => b.items.includes(it.id)), mine = S.slots.filter(s => s.id === it.id);
      assert.ok(spot && mine.length > 2, `${it.id}: on show`);
      assert.ok(Math.min(...mine.map(s => Math.hypot(s.x - spot.reach.x, s.z - spot.reach.z))) < 0.2, `${it.id}: one right where he reaches`);
      assert.ok(spot.reach.y < REACH, `${it.id}: ${spot.reach.y} under ${REACH}`);
      assert.ok(Math.hypot(spot.x - spot.reach.x, spot.z - spot.reach.z) < 1.7, `${it.id}: an arm and a lean from him`);
    });
  });
  it('nothing stands in anything else, hangs over a lip or floats', () => {
    const b = S.slots.filter(s => sz[s.kind]).map(box), e = 0.006, tops = [0.32, 1.12, 1.92, 0.06];
    for (let i = 0; i < b.length; i++) {
      const p = b[i];
      if (p.s.rack === 'shelf') { const dx = Math.sign(p.s.x) * 4; assert.ok(Math.min(Math.abs(p.x0 - dx), Math.abs(p.x1 - dx)) > 0.039 && Math.max(Math.abs(p.x0 - dx), Math.abs(p.x1 - dx)) < 0.95, `${p.s.id}: on its shelf ${(p.x0 - dx).toFixed(2)} to ${(p.x1 - dx).toFixed(2)}`); assert.ok(p.z1 < -7.8 && p.z0 > -17.2, `${p.s.id}: between the gondola's ends`); }
      assert.ok(tops.some(t => Math.abs(p.y0 - t) < 0.02) || (p.s.kind === 'towel' && tops.some(t => Math.abs(p.y0 - t - 0.222) < 0.02)), `${p.s.id}: ${p.y0.toFixed(3)} stands on something`);
      for (let j = 0; j < i; j++) { const q = b[j]; if (p.s.kind === 'towel' && q.s.kind === 'towel') { assert.ok(Math.hypot(p.s.x - q.s.x, p.s.y - q.s.y) > 0.25 || Math.abs(p.s.z - q.s.z) > 1.24, 'towels side by side'); continue; }
        assert.ok(p.x1 - e < q.x0 || q.x1 - e < p.x0 || p.y1 - e < q.y0 || q.y1 - e < p.y0 || p.z1 - e < q.z0 || q.z1 - e < p.z0, `${p.s.id} at ${p.s.x.toFixed(2)},${p.s.z.toFixed(2)} stands in ${q.s.id} at ${q.s.x.toFixed(2)},${q.s.z.toFixed(2)}`); }
    }
  });
});

describe('Surfside Bike & Skate: real cruisers to rent, skateboards and helmets to buy', () => {
  const S = buildShop('laBeachBikes(W, 0, 0, 22, 28)');
  const sk = glbSize('skateboard.glb'), hel = glbSize('bike-helmet.glb'), cr = glbSizeNodes('beach-cruiser.glb');
  const Wd = 22, wallFace = -Wd / 2 + 0.7 + 0.125, FL = LA_CURB + 0.05;

  it('the models are real size', () => {
    assert.ok(Math.abs(sk.size[0] - 0.80) < 0.005 && Math.abs(sk.size[2] - 0.203) < 0.005, `31.5 x 8 in deck: ${sk.size.map(v => v.toFixed(3))}`);
    assert.ok(Math.abs(sk.min[1]) < 0.002, 'the skateboard stands on its wheels');
    assert.ok(hel.size[0] > 0.24 && hel.size[0] < 0.31 && Math.abs(hel.size[2] - 0.21) < 0.01 && Math.abs(hel.size[1] - 0.15) < 0.01, `youth helmet ${hel.size.map(v => v.toFixed(3))}`);
    assert.ok(Math.abs(hel.min[1]) < 0.002, 'the helmet sits on its rim');
    assert.ok(Math.abs(cr.size[0] - 1.67) < 0.02, `24 in cruiser about 1.67 m long: ${cr.size[0].toFixed(3)}`);
    assert.ok(Math.abs(cr.min[1]) < 0.002, 'the cruiser stands on its tyres');
    assert.ok(cr.size[1] > 0.95 && cr.size[1] < 1.05, `grips about 0.98 m up: ${cr.size[1].toFixed(3)}`);
    ['FrontWheel', 'RearWheel', 'Steer', 'Crank', 'SeatPost', 'Frame'].forEach(n => assert.ok(cr.names.includes(n), `moving part ${n} is its own node`));
  });

  it('its drive: a flat chainwheel with teeth, on the right with the sprocket and the chain round both, inside the guard; no more triangles than the home bicycle', () => {
    const tri = f => { const b = require('fs').readFileSync(require('path').join(__dirname, '../assets/models', f)), J = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))); return J.nodes.reduce((a, q) => a + (q.mesh === undefined ? 0 : J.meshes[q.mesh].primitives.reduce((c, p) => c + J.accessors[p.indices].count / 3, 0)), 0); };
    assert.ok(tri('items/beach-cruiser.glb') <= tri('vehicles/bike.glb'), `${tri('items/beach-cruiser.glb')} triangles`);
    const ch = nodeBox(cr, 'Chain'), bb = cr.nodes.Crank.t, hub = cr.nodes.RearWheel.t, r = 44 * 0.0127 / 2 / Math.PI, q = 22 * 0.0127 / 2 / Math.PI;
    assert.ok(ch.min[2] > 0.035 && ch.max[2] < 0.056, 'the chain runs on the right, inside the guard'); assert.ok(Math.abs(ch.max[0] - bb[0] - r) < 0.008 && Math.abs(hub[0] - q - ch.min[0]) < 0.008, 'round the chainwheel and the sprocket');
    assert.ok(Math.abs(nodeBox(cr, 'Crank').min[1] - (bb[1] - r - 0.0045)) < 0.003, 'the teeth are what is lowest on it as it stands'); assert.ok(nodeBox(cr, 'Frame').max[2] < 0.075, 'nothing of the frame sticks out where the pedals go round');
  });

  it('the saddle is on a seat post that slides in the seat tube (0.67-0.86 m, est.), exported at 0.80 m', () => {
    // its pivot is the seat tube's top, 0.56 m up on the line from the bottom bracket (65.9 degrees)
    const sp = cr.nodes.SeatPost.t, bb = cr.nodes.Crank.t;
    assert.ok(Math.abs(sp[1] - 0.56) < 0.002, `seat tube top ${sp[1].toFixed(3)} m`);
    const ang = Math.atan2(sp[1] - bb[1], bb[0] - sp[0]) * 180 / Math.PI;
    assert.ok(Math.abs(ang - 65.9) < 0.3, `seat tube angle ${ang.toFixed(1)} deg`);
    const box = nodeBox(cr, 'SeatPost');
    assert.ok(Math.abs(box.max[1] - 0.80) < 0.005, `saddle top as exported ${box.max[1].toFixed(3)} m`);
    assert.ok(Math.abs((box.min[0] + box.max[0]) / 2 - -0.25) < 0.03, `the saddle's middle 0.25 m behind the bike's: ${((box.min[0] + box.max[0]) / 2).toFixed(3)}`);
    // the post: inserted 0.12 m at 0.80, so at its lowest (0.67 m) the saddle's bottom (0.06 m pad) still clears the collar
    assert.ok(box.min[1] < sp[1] - 0.1, `the post runs down inside the tube: ${box.min[1].toFixed(3)}`);
    assert.ok(0.67 - 0.06 > sp[1] + 0.03, 'at 0.67 m the saddle sits clear of the 0.03 m collar');
    // (the frame's highest point is its head tube, under the grips)
    const fr = nodeBox(cr, 'Frame');
    assert.ok(fr.max[1] < 0.95, `frame top ${fr.max[1].toFixed(3)} (head tube)`);
  });

  it('everything he can buy here is on show as the real thing, where he reaches for it', () => {
    S.catalog.forEach(it => {
      const spot = S.browse.find(b => b.items.includes(it.id));
      assert.ok(spot, `${it.id}: a display he goes to`);
      const mine = S.slots.filter(s => s.id === it.id);
      assert.ok(mine.length > 0, `${it.id}: on show`);
      const near = Math.min(...mine.map(s => Math.hypot(s.x - spot.reach.x, s.z - spot.reach.z)));
      assert.ok(near < 1.2, `${it.id}: the nearest one ${near.toFixed(2)} from where he reaches`);
      assert.ok(spot.reach.y < REACH, `${it.id}: reach ${spot.reach.y} under his ${REACH}`);
      assert.ok(Math.hypot(spot.x - spot.reach.x, spot.z - spot.reach.z) < 2.6, `${it.id}: within an arm and a lean of where he stands`);
    });
  });

  it('boards lean on the wall without going into it, helmets sit on the shelf, bikes stand on the ground apart', () => {
    S.slots.filter(s => s.kind === 'skate').forEach(s => {
      assert.ok(Math.abs(s.rz - Math.PI / 2) < 1e-9, 'stood on end');
      assert.ok(s.x - sk.max[1] * U >= wallFace - 0.005, `deck ${(s.x - sk.max[1] * U).toFixed(3)} not into the wall at ${wallFace}`);
      assert.ok(s.y + sk.min[0] * U > FL + 0.3, 'its tail clear of the floor');
    });
    const shelfTop = FL + 0.9 * U;
    S.slots.filter(s => s.kind === 'helmet').forEach(s => assert.ok(Math.abs(s.y - shelfTop) < 1e-6, 'on the shelf top'));
    const bikes = S.rack.filter(s => s.kind === 'cruiser');
    assert.equal(bikes.length, 4, 'four cruisers to rent');
    bikes.forEach(s => assert.equal(s.y + cr.min[1] * U, 0, 'tyres on the ground'));
    const xs = bikes.map(s => s.x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] > cr.size[2] * U, `bars ${(cr.size[2] * U).toFixed(2)} apart: gap ${(xs[i] - xs[i - 1]).toFixed(2)}`);
  });
});

describe('Bright Byte: the real devices on its demo tables', () => {
  const S = buildShop('laRunAll(laBuildBrightByte(W, laLot("brightByte")))');
  const files = { drone: 'camera-drone.glb', phones: 'headphones.glb', watch: 'smartwatch.glb', console: 'game-console.glb', speaker: 'bluetooth-speaker.glb' };
  const sz = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, glbSize(f)]));

  it('the models are real size', () => {
    const L = k => Math.max(...sz[k].size);
    assert.ok(L('drone') > 0.18 && L('drone') < 0.25, 'a pocket camera drone about 0.2 m across');
    assert.ok(L('phones') > 0.16 && L('phones') < 0.22, 'over-ear headphones about 0.19 m');
    assert.ok(L('watch') > 0.2 && L('watch') < 0.27 && sz.watch.size[0] < 0.05, 'a 42 mm watch on its strap laid out');
    assert.ok(L('console') > 0.14 && L('console') < 0.18, 'a handheld console about 0.16 m wide');
    assert.ok(L('speaker') > 0.17 && L('speaker') < 0.22, 'a little speaker about 0.2 m long');
  });

  it('everything he can buy here is on show as the real thing, where he reaches for it', () => {
    S.catalog.forEach(it => {
      const spot = S.browse.find(b => b.items.includes(it.id));
      assert.ok(spot, `${it.id}: a display he goes to`);
      const mine = S.slots.filter(s => s.id === it.id);
      assert.ok(mine.length > 0, `${it.id}: on show`);
      const near = Math.min(...mine.map(s => Math.hypot(s.x - spot.reach.x, s.z - spot.reach.z)));
      assert.ok(near < 1.2, `${it.id}: the nearest one ${near.toFixed(2)} from where he reaches`);
      assert.ok(spot.reach.y < REACH, `${it.id}: reach ${spot.reach.y} under his ${REACH}`);
      assert.ok(Math.hypot(spot.x - spot.reach.x, spot.z - spot.reach.z) < 2.6, `${it.id}: within an arm and a lean of where he stands`);
    });
  });

  it('the devices sit on the table tops, apart', () => {
    const top = 0.925 * U;
    assert.ok(S.slots.length >= 30, `${S.slots.length} devices on the tables`);
    S.slots.forEach(s => assert.ok(Math.abs(s.y + sz[s.kind].min[1] * U - top) < 0.02, `${s.kind} on the top`));
    const byTable = {};
    S.slots.forEach(s => { const k = `${s.z.toFixed(2)}`; (byTable[k] = byTable[k] || []).push(s); });
    Object.values(byTable).forEach(list => { list.sort((a, b) => a.x - b.x); for (let i = 1; i < list.length; i++) if (Math.abs(list[i].x - list[i - 1].x) < 2 * U) assert.ok(list[i].x - list[i - 1].x > 0.3 * U, 'apart on the table'); });
  });
});

// the shared checks for a shop whose goods sit on tables and shelves
function sitsApart(S, sz, label) {
  // each sits on a top: nothing else of its run overlaps it
  for (let i = 0; i < S.slots.length; i++) for (let j = i + 1; j < S.slots.length; j++) {
    const a = S.slots[i], b = S.slots[j];
    if (Math.abs(a.y - b.y) > 0.05) continue;
    const ra = Math.max(sz[a.kind].size[0], sz[a.kind].size[2]) / 2 * U, rb = Math.max(sz[b.kind].size[0], sz[b.kind].size[2]) / 2 * U;
    if (a.kind === 'rug' || b.kind === 'rug') continue;
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > Math.max(ra, rb) * 1.2, `${label}: ${a.kind} and ${b.kind} apart (${a.x.toFixed(2)},${a.z.toFixed(2)})`);
  }
}
function inReach(S) {
  S.catalog.forEach(it => {
    const spot = S.browse.find(b => b.items.includes(it.id));
    assert.ok(spot, `${it.id}: a display he goes to`);
    const mine = S.slots.filter(s => s.id === it.id);
    assert.ok(mine.length > 0, `${it.id}: on show`);
    const near = Math.min(...mine.map(s => Math.hypot(s.x - spot.reach.x, s.z - spot.reach.z)));
    assert.ok(near < 1.2, `${it.id}: the nearest one ${near.toFixed(2)} from where he reaches`);
    assert.ok(spot.reach.y < REACH, `${it.id}: reach ${spot.reach.y} under his ${REACH}`);
    assert.ok(Math.hypot(spot.x - spot.reach.x, spot.z - spot.reach.z) < 2.6, `${it.id}: within an arm and a lean of where he stands`);
  });
}

describe('Casa Luz: real vases, lanterns, planters, throws and rugs', () => {
  const S = buildShop('laRunAll(laBuildCasaLuz(W, laLot("casaLuz")))');
  const files = { vase: 'ceramic-vase.glb', lantern: 'lantern.glb', planter: 'terracotta-planter.glb', throw: 'throw-blanket.glb', rug: 'rug.glb' };
  const sz = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, glbSize(f)]));

  it('the models are real size', () => {
    assert.ok(Math.abs(sz.vase.size[1] - 0.26) < 0.01 && Math.abs(sz.vase.size[0] - 0.164) < 0.01, 'a 10 in painted vase, 0.26 m tall, 0.16 m across');
    assert.ok(Math.abs(sz.lantern.size[1] - 0.3) < 0.01, 'a 0.3 m lantern');
    assert.ok(Math.abs(sz.rug.size[0] - 1.58) < 0.02 && Math.abs(sz.rug.size[2] - 0.9) < 0.02, 'a 3 x 5 ft rug');
  });

  it('everything he can buy here is on show as the real thing, where he reaches for it', () => inReach(S));

  it('each sits on its table top, shelf or plinth, apart', () => {
    const tops = { table: 0.825 * U, shelf: null, plinth: 0.45 * U };
    assert.ok(S.slots.length >= 50, `${S.slots.length} things on show`);
    S.slots.forEach(s => { if (s.rack === 'table') assert.ok(Math.abs(s.y + sz[s.kind].min[1] * U - tops.table) < 0.02, `${s.kind} on the table`); });
    S.slots.filter(s => s.kind === 'rug').forEach((s, i) => assert.ok(Math.abs(s.y - tops.plinth - i * 0.012 * U) < 0.01, 'the rugs stacked on the plinth'));
    S.slots.filter(s => s.kind === 'throw').forEach(s => assert.ok([0, 1, 2, 3].some(r => Math.abs(s.y - (0.32 + r * 0.35) * U) < 0.01), 'a throw on a shelf board'));
    sitsApart(S, sz, 'Casa Luz');
  });
});

describe('Star Lane Souvenirs: real globes, magnets, mugs, clapperboards, postcards and tees', () => {
  const S = buildShop('laRunAll(laBuildStarLane(W, laLot("starLane")))');
  const files = { globe: 'snow-globe.glb', magnet: 'star-magnet.glb', mug: 'mug.glb', clapper: 'clapperboard.glb', postcards: 'postcards.glb', tee: 'hanger-tee.glb' };
  const sz = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, glbSize(f)]));

  it('everything he can buy here is on show as the real thing, where he reaches for it', () => inReach(S));

  it('souvenirs sit on the shelf boards, apart; the tees hang off the floor, flat to the wall', () => {
    const sits = S.slots.filter(s => s.kind !== 'tee'), tees = S.slots.filter(s => s.kind === 'tee');
    assert.ok(sits.length >= 90 && tees.length >= 80, `${sits.length} souvenirs, ${tees.length} tees`);
    sits.forEach(s => assert.ok([0, 1, 2].some(r => Math.abs(s.y + sz[s.kind].min[1] * U - (0.45 + r * 0.4) * U) < 0.01), `${s.kind} on a shelf board`));
    sitsApart({ slots: sits }, sz, 'Star Lane');
    tees.forEach(s => { assert.ok(s.y - sz.tee.size[1] * U > 0.3 * U, 'a tee clears the floor'); assert.ok(Math.abs(Math.abs(s.ry) - Math.PI / 2) < 1e-6, 'flat to the wall'); });
  });
});
