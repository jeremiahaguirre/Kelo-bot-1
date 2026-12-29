'use strict';
// Jeremiah's own LA list of 15 December, played again (.claude/handoffs/la-check.md): what was wrong there and is cured
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const J = (ctx, src) => JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${src} })())`));
const kubers = () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [], KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1;
    var indoorTrip = { pos: { x: 12000, y: 0.15, z: 0 } }, laTrip = { phase: 'la' }; function laOnReady() {}`);
  for (const f of ['latrain', 'lalife']) loadScript(ctx, `js/${f}.js`);
  // (the streets as built, js/lacity.js; the map ends at x 416 and z 310.8)
  runInCtx(ctx, `var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }], vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }], crossings = [];
    hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z }))); var W = { streets: { hs, vs, crossings }, bounds: { minX: 11500, maxX: 12416, minZ: -400, maxZ: 310.8 } };`);
  return ctx;
};
const PLACES = [[-297, -27], [-365, -17], [-291, 147], [-243, 77], [-243, 149], [95, -197], [275, 129], [111, 157], [-88, -197], [223, -77], [-41, -51]];

describe('a Kuber comes to him and goes on again, wherever he is in LA', () => {
  it('from every part of town to every other there is a ride: not from a dead end, where it cannot turn (the pier, the beach)', () => {
    const r = J(kubers(), `const P = ${JSON.stringify(PLACES)}.map(([x, z]) => laKuberStreetSpot(W, { x, z }, true)), flip = q => ({ ...q, dx: -q.dx, dz: -q.dz }), none = [];
      for (const p of P) for (const e of P) if (p !== e && ![[p, e], [p, flip(e)], [flip(p), e], [flip(p), flip(e)]].some(([a, b]) => laKuberRoute(W, a, b) && laKuberFar(W, a, true) && laKuberFar(W, b, false))) none.push([p.x, p.z, e.x, e.z]);
      return { none, west: Math.min(...P.map(p => p.x)) };`);
    assert.deepEqual(r.none, []); assert.ok(r.west >= -156, 'no stop in the dead ends by the beach');
  });
  it('it stops where no palm or lamp stands before its door, and stays clear of the crossings', () => {
    const r = J(kubers(), `const p = laKuberStreetSpot(W, { x: 275, z: 100 }, true), side = LA_ROAD_HALF + 1.4, palm = { x: p.x - p.dz * side, z: p.z + p.dx * side }; W.palmSpots = [palm];
      const q = laKuberSpotClear(W, p); return { was: laKuberSpotFree(W, p), is: laKuberSpotFree(W, q), moved: Math.hypot(q.x - p.x, q.z - p.z), cross: Math.min(...crossings.filter(c => c.x === q.x).map(c => Math.abs(c.z - q.z))) };`);
    assert.equal(r.was, false); assert.equal(r.is, true); assert.ok(r.moved > 0 && r.moved < 8, r.moved); assert.ok(r.cross >= 26);
  });
});

describe('what he is asked in the Talk tab', () => {
  it('"Uber to the pier" is an ask; a remark about Ubers is not', () => {
    const ctx = createGameContext([]); runInCtx(ctx, 'var state = {};'); loadScript(ctx, 'js/conversation.js'); runInCtx(ctx, `laUnlocked = () => true; laKuberAsk = () => ({ reply: 'yes', run: () => true });`);
    const ask = s => runInCtx(ctx, `Boolean(chatKuberAsk(${JSON.stringify(s)}))`);
    for (const s of ['Uber to the pier', 'call an Uber', 'Kelo, an Uber to the bank please', 'uber', 'go there by Uber', 'you could get there faster with an uber']) assert.equal(ask(s), true, s);
    for (const s of ['Uber is expensive', "don't take an uber", 'ubers are funny', 'my uncle drives for uber']) assert.equal(ask(s), false, s);
  });
  it('asked to run there he goes on foot; asked while a Kuber is on its way he says so; busy, he says at what', async () => {
    const ctx = kubers();
    const r = J(ctx, `laWorld = { places: { bank: { id: 'bank', name: 'the bank', door: { x: 0, z: 0 } }, cafe: { id: 'cafe', name: 'Café Solana', door: { x: 9, z: 0 } } } }; state = { moodTitle: 'On the observation deck' }; laGait = { hurry: false };
      laLifeNow.running = true; laRunAsk('run to the bank').run(); const e = laLifeNow.errand; laLifeNow.inAct = laLifeNow.arrivedInAct = true; laLifeNow.errand = null; const busy = laKuberAsk('call an uber to the bank').reply;
      laLifeNow.kuberRiding = true; laLifeNow.kuberTo = 'bank'; return { foot: e.foot, kuber: e.kuber, hurry: laGait.hurry, busy, same: laKuberAsk('call an uber').reply, other: laKuberAsk('uber to the cafe').reply };`);
    assert.deepEqual([r.foot, r.kuber, r.hurry], [true, false, true]); assert.match(r.busy, /^I'm on the observation deck\. I'll finish up here/);
    assert.equal(r.same, 'My Kuber to the bank is already on its way!'); assert.match(r.other, /already on its way\. I'll call another one to Café Solana/);
  });
});

it('sent to the pier he calls it the pier; in a car to the bank he was walking to, he still does there what he went for', async () => {
  const ctx = kubers();
  const r = JSON.parse(await runInCtx(ctx, `(async () => { state = { moodTitle: '' }; laGait = { hurry: false }; laWait = async () => {}; LA_ACTIVITIES.length = 0; const did = [];
    laWorld = { places: { bank: { id: 'bank', name: 'the bank', door: {} }, pierObs: { id: 'pierObs', name: 'the observation deck', door: {} } } }; laGoTo = async id => { laLifeNow.at = id; laLifeNow.arrivedInAct = true; return true; };
    LA_ACTIVITIES.push({ key: 'x', place: 'bank', weight: () => 1, run: async () => { did.push('x'); } }, { key: 'atm', place: 'bank', weight: () => 1, run: async W => { await laGoTo('bank'); did.push('atm'); } });
    laLifeNow.meant = 'atm'; laLifeNow.running = true; laErrand('bank', true); await laErrandRunOne(); const key = laLifeNow.did[0];
    const reply = laKuberAsk('uber to the pier').reply; laErrand('pierObs', true, false, laSay('uber to the pier', 'pierObs')); await laErrandRunOne(); return JSON.stringify({ did, key, reply, card: laPlaceSaid(laWorld, 'pierObs'), bubble: state.speechBubble, deck: laSay('the observation deck on the pier', 'pierObs') }); })()`));
  assert.deepEqual([r.did, r.key, r.card, r.deck], [['atm'], 'atm', 'the pier', null]); assert.match(r.reply, /to the pier right now/); assert.match(r.bubble, /at the pier!/);
});

it('along a long pavement he keeps to his own side of it and drifts: another line each time, never off it', () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {}'); for (const f of ['latrain', 'latrip', 'lamap', 'lacity']) loadScript(ctx, `js/${f}.js`);
  const r = J(ctx, `const nx = 100, nz = 4, g = new Uint8Array(nx * nz).fill(1), lat = new Uint8Array(nx * nz).map((_, i) => ((i / nx) | 0) * 85), M = { x0: 0, z0: 0, cell: 1.6, nx, nz, g, lat }; g[2 * nx + 40] = 0;
    let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, a = { x: 4, z: 0.8, y: LA_CURB, kind: 1 }, b = { x: 150, z: 0.8, y: LA_CURB, kind: 1 }, ways = [0.1, 0.5, 0.9].map(l => laWalkOwnLine(M, [a, b], l, rnd));
    return ways.map(w => ({ n: w.length, z: w.slice(1, -1).reduce((t, p) => t + p.z, 0) / (w.length - 2), end: w[w.length - 1].x, clear: w.every((p, i) => !i || laWalkClear(M, w[i - 1].x, w[i - 1].z, p.x, p.z, 1)) }));`);
  assert.ok(r.every(w => w.clear && w.n > 5 && w.end === 150)); assert.ok(r[1].z - r[0].z > 0.8 && r[2].z - r[1].z > 0.8, JSON.stringify(r));
});

it('on a day of big waves he goes to find the surf shop he knows nothing of; on another day only what he has found; once surfed, seldom again that day', () => {
  const ctx = kubers(), fs = require('node:fs'), src = fs.readFileSync(require('node:path').join(__dirname, '../js/lacoast.js'), 'utf8'), cut = src.slice(src.indexOf('const laSurfBig ='), src.indexOf('const LA_COAST_CAN'));
  const r = J(ctx, `var LA_SURF = { day: [1.45, 2.8] }, sea = 1.5, known = {}, day = 3, st = {}; laSurferNo = () => ''; laSurfDay = () => sea; worldNow = () => ({ day }); windNow = () => null; rainShown = 0; laState = () => st; keloHasDiscovered = (k, id) => Boolean(known[id]);
    ${cut}
    LA_ACTIVITIES.length = 0; laAddActivity('surf', 'pacificSurf', () => laSurfWish(), () => {}, laSurfBig); laAddActivity('act', 'casting', 1.6, () => {}); LA_ACTIVITIES.push({ key: 'stroll', weight: () => 2.2, run() {} });
    const W = { places: { pacificSurf: {}, casting: {} } }, count = () => { const n = {}; for (let i = 0; i < 600; i++) { const k = laPickActivity(W).key; n[k] = (n[k] || 0) + 1; } return n; };
    const flat = count(); sea = 2.7; const big = count(); st.surfDay = 3; const after = laSurfWish(); day = 4; const next = laSurfWish(); sea = 1.5; known.pacificSurf = 1; const found = count(); return { flat, big, after, next, found };`);
  assert.deepEqual(r.flat, { stroll: 600 }); assert.ok(r.big.surf > 330 && r.big.surf < 450 && !r.big.act, JSON.stringify(r.big)); assert.deepEqual([r.after, r.next], [0.2, 4]); assert.ok(r.found.surf > 60 && r.found.surf < 190, JSON.stringify(r.found));
});

it('a place looked at half way up stays so after the flight and comes down to the ground as the view is panned away', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/explore.js'), 'utf8'), a = src.indexOf('function exploreHighAt'), f = src.slice(a, src.indexOf('\n    }', a) + 6);
  const at = new Function('exploreCam', `${f}; return exploreHighAt;`), h = at({ high: { x: 10, y: 34, z: 5 } });
  assert.equal(h(10, 5, 0.5), 34); assert.ok(h(20, 5, 0.5) < 18 && h(20, 5, 0.5) > 16); assert.equal(h(31, 5, 0.5), 0.5); assert.equal(at({ high: null })(10, 5, 0.5), 0.5);
});

it('what he drinks and spoons gets less in its own cup; what he holds to eat gets smaller; the card says it', async () => {
  const ctx = createGameContext([]); runInCtx(ctx, 'function laOnReady() {} var indoorTrip = {}, LA_BUILDERS = [];'); for (const f of ['latrain', 'latrip', 'lalife']) loadScript(ctx, `js/${f}.js`);
  const r = JSON.parse(await runInCtx(ctx, `(async () => { state = { moodTitle: 'At the stand' }; laJobLeft = () => 0; laWait = async () => {}; keloAction = () => {}; const out = {}, sips = []; let scale = 1;
    setCarriedObject = o => { carriedObject = o; }; carriedObject = { userData: { sip: k => sips.push(k) }, scale: { x: 1, setScalar: v => { scale = v; } } };
    await laEatIt('Fresh lemonade', { drink: true }); out.sips = [sips.length, sips[0], sips[7]]; out.kept = scale; out.empty = carriedObject === null; out.card = state.moodTitle;
    carriedObject = { userData: {}, scale: { x: 1, setScalar: v => { scale = v; } } }; await laEatIt('pretzel'); out.eaten = scale; laWorld = { places: { carousel: { name: 'the carousel' } } }; laLeaving(laWorld, 'carousel'); out.off = state.moodTitle; return JSON.stringify(out); })()`));
  assert.deepEqual(r.sips, [8, 0.125, 1]); assert.equal(r.kept, 1); assert.ok(r.empty && Math.abs(r.eaten - 0.4) < 1e-9); assert.deepEqual([r.card, r.off], ['At the stand', 'Leaving the carousel']);
});

it('his penthouse has a night in it: slept in the first time, when tired or at night, and a sleep cut off goes on', () => {
  const s = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/ladowntown.js'), 'utf8'), a = s.indexOf('function laPenthouseTired()'), f = s.slice(a, s.indexOf('\n', a));
  const tired = (la, health, hour) => new Function('laState', 'worldNow', 'state', f + ' return laPenthouseTired();')(() => la, () => ({ hour }), { health });
  assert.equal(tired({}, 100, 12), true); assert.equal(tired({ sleptAt: 1 }, 100, 12), false); assert.equal(tired({ sleptAt: 1 }, 40, 12), true); assert.equal(tired({ sleptAt: 1 }, 100, 22), true);
  assert.equal(tired({ sleptAt: 1, sit: { key: 'la.penthouse.rest', doneMs: 5 } }, 100, 12), true);
  const sleep = s.slice(s.indexOf('async function laPenthouseSleep('), s.indexOf('// A visit to his penthouse'));
  assert.match(sleep, /finally \{[^}]*indoorTrip\.inBed = false; indoorTrip\.lean = 0; laTrip\.shot = null; state\.isSleeping = false/);   // (however it ends he is up, and the lens his again)
});

describe('hatches and food trucks (2026-12-29)', () => {
  const fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..');
  // the file's triangles, metres, x across, y up, z to the counter
  const tris = file => { const b = fs.readFileSync(path.join(root, 'assets/models/la-stands', file)), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = [];
    const read = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0), w = { SCALAR: 1, VEC3: 3 }[a.type]; return { a, get: (k, c) => (a.componentType === 5126 ? bin.readFloatLE(o + (v.byteStride || w * 4) * k + 4 * c) : a.componentType === 5125 ? bin.readUInt32LE(o + 4 * k) : bin.readUInt16LE(o + 2 * k)) }; };
    J.meshes.forEach(m => m.primitives.forEach(p => { const P = read(p.attributes.POSITION), I = read(p.indices); for (let k = 0; k < I.a.count; k += 3) out.push([0, 1, 2].map(q => { const i = I.get(k + q); return [P.get(i, 0), P.get(i, 1), P.get(i, 2)]; })); })); return out; };
  // does the straight line from before it, along -z at (x, y), meet anything between the two depths
  const meets = (T, x, y, z0, z1) => T.some(([a, b, c]) => { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) return false; const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u < 0 || v < 0 || u + v > 1) return false; const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); return z < z0 && z > z1; });
  for (const [file, D] of [['pier-stand.glb', 2.8125], ['tackle-stand.glb', 2.8125], ['food-stall.glb', 3.125]]) it(`${file}: its hatch is open, somebody fits behind it, the counter is at 0.92 m`, () => {
    const T = tris(file), zf = D / 2;
    for (const x of [-0.7, -0.2, 0.31, 0.9]) for (const y of [1.15, 1.4, 1.7]) assert.equal(meets(T, x, y, zf + 0.5, 0.1), false, `shut at ${x} ${y}`);
    assert.equal(meets(T, 0.31, 0.5, zf + 0.5, zf - 0.1), true);   // (under the counter it is closed)
    const top = Math.max(...T.flat().filter(p => p[1] < 0.96 && p[2] > zf + 0.2).map(p => p[1])); assert.ok(Math.abs(top - 0.9425) < 0.01, String(top));
  });
  const TABLE = (() => { const s = fs.readFileSync(path.join(root, 'js/lacoast.js'), 'utf8'); return new Function('LA_U', s.match(/const LA_TABLE = .*/)[0] + ' return LA_TABLE;')(1.6); })();
  const inBox = (T, lo, hi) => T.some(t => [0, 1, 2].every(c => Math.max(...t.map(p => p[c])) > lo[c] && Math.min(...t.map(p => p[c])) < hi[c]));
  it('the tables are as big as real ones, the game knows their size, and there is room for his legs under them', () => {
    const P = tris('picnic-table.glb'), C = tris('cafe-table.glb'), top = T => Math.max(...T.flat().map(p => p[1])), low = T => Math.min(...T.flat().map(p => p[1]));
    assert.ok(Math.abs(top(P) - 0.762) < 0.003 && Math.abs(top(C) - 0.75) < 0.003); assert.ok(Math.abs(low(P)) < 0.004 && Math.abs(low(C)) < 0.004, 'they stand on the ground');
    assert.ok(Math.abs(TABLE.picnic.top / 1.6 - top(P)) < 0.003 && Math.abs(TABLE.cafe.top / 1.6 - top(C)) < 0.003);
    const bench = P.flat().filter(p => p[1] < 0.6 && p[2] > 0.52 && Math.abs(p[0]) > 0.8); assert.ok(Math.abs(Math.max(...bench.map(p => p[1])) - TABLE.picnic.bench / 1.6) < 0.003); assert.ok(Math.max(...bench.map(p => p[2])) > TABLE.picnic.at / 1.6 && Math.min(...bench.map(p => p[2])) < TABLE.picnic.at / 1.6, 'he sits on its boards');
    const x = TABLE.picnic.along / 1.6; assert.equal(inBox(P, [x - 0.12, 0.02, 0.25], [x + 0.2, 0.66, 0.46]), false, 'nothing where his legs are'); assert.ok(x + 0.3 > TABLE.picnic.end / 1.6, 'near enough to the end to swing them round it');
    const a = TABLE.cafe.at / 1.6; assert.equal(inBox(C, [-0.2, 0.06, a - 0.36], [0.2, 0.68, a]), false);
  });
  it('at a table his hands are over its top all the while, bites and all, and nothing of it is left on when he is up', async () => {
    const ctx = createGameContext([]); runInCtx(ctx, `var LA_CURB = 0.15, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1, LA_BUILDERS = [], reachNow = null, clockMs = 0, indoorTrip = { pos: { x: 1, y: 0.15, z: 2 } }, LA_TABLE = ${JSON.stringify(TABLE)}; function laOnReady() {} function keloAction() { return true; }`);
    for (const f of ['latrain', 'latrip']) loadScript(ctx, `js/${f}.js`);
    const r = JSON.parse(await runInCtx(ctx, `(async () => { laTrip.phase = 'la'; laTrip.abort = false; keloClock = () => () => clockMs; setKeloReach = f => { reachNow = f; }; clearKeloReach = () => { reachNow = null; };
      THREE.Vector3.prototype.lerp = function (v, k) { this.x += (v.x - this.x) * k; this.y += (v.y - this.y) * k; this.z += (v.z - this.z) * k; return this; };
      keloGroup = new THREE.Group(); const row = { userData: {} }, low = [], q = laChairAt({ x: 5, y: 0.21, z: 7, row }, 0), look = () => { keloGroup.position.set(indoorTrip.pos.x, indoorTrip.pos.y, indoorTrip.pos.z); keloGroup.rotation.y = indoorTrip.rotY; const h = reachNow(); low.push(h.l.y - q.top, h.r.y - q.top); };
      keloMouth = { getWorldPosition: v => v.set(q.x, q.top + 0.3, q.z + 0.25) }; laTween = async (ms, f) => { for (let i = 0; i <= 10; i++) { f(i / 10); look(); } };
      const S = await laTableSeat(q), kept = row.userData.fcamKeep, yaw = indoorTrip.rotY; S.eat(true); let up = 0; for (let i = 0; i < 60; i++) { clockMs += 100; look(); up = Math.max(up, reachNow().r.y - q.top); } S.eat(false); await S.up();
      return JSON.stringify({ low: Math.min(...low), up, kept, yaw, after: [row.userData.fcamKeep, reachNow === null], at: [indoorTrip.pos.x, indoorTrip.pos.z] }); })()`));
    assert.ok(r.low > 0.05, String(r.low)); assert.ok(r.up > 0.19, 'and up to his mouth'); assert.equal(r.kept, true); assert.equal(r.yaw, 0); assert.deepEqual(r.after, [false, true]); assert.deepEqual(r.at, [1, 2]);
  });
  it('a truck sells what he can pay for, and nothing is wanted there without the money', () => {
    const s = fs.readFileSync(path.join(root, 'js/ladowntown.js'), 'utf8'), food = new Function(s.match(/const LA_TRUCK_FOOD = .*/)[0] + ' return LA_TRUCK_FOOD;')(), can = m => new Function('walletCanAfford', s.match(/const laTruckCan = .*/)[0] + ' return laTruckCan();')(n => m >= n);
    assert.equal(food.length, 3); assert.equal(Math.min(...food.map(f => f.price)), 8); assert.equal(can(8), true); assert.equal(can(7), false);
    const lic = fs.readFileSync(path.join(root, 'assets/LICENSES.md'), 'utf8'); for (const f of ['pier-stand', 'tackle-stand', 'food-stall', 'picnic-table', 'cafe-table']) assert.match(lic, new RegExp(f));
  });
});
