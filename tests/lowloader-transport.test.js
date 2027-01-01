'use strict';
// A working tracked machine moved between sites goes on the low-loader (js/lowloader.js lowloaderTransport): he
// drives the rig to it, rides it up the ramps, chains it, hauls it, rides it down at the new site and drives the
// last metres on its tracks. Its own record (v.llHaul), never v.broken. The 3D and the walking are stubbed, as in
// tests/maintenance.test.js's recovery sequence.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, loadScript, ROOT } = require('./harness');

const GARAGE_SRC = fs.readFileSync(path.join(ROOT, 'js/garage.js'), 'utf8');
const garageSlice = (from, to) => { const a = GARAGE_SRC.indexOf(from), b = GARAGE_SRC.indexOf(to, a); assert.ok(a >= 0 && b > a); return GARAGE_SRC.slice(a, b); };

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js', 'js/knowhow.js']);
  runInCtx(ctx, garageSlice('const GARAGE_PARTS', 'function gh('));
  runInCtx(ctx, garageSlice('// The garage itself', 'function garageConditionHtml'));
  runInCtx(ctx, garageSlice('function garageServiceFor', '// --- The garage job'));
  runInCtx(ctx, `
    VEHICLE_TYPES.unshift({ kind: 'dozer', re: /dozer/i, mode: 'land', speed: 1.2, scale: 1, seatY: 1 });
    VEHICLE_TYPES.unshift({ kind: 'excavator', re: /excavator/i, mode: 'land', speed: 0.8, scale: 1, seatY: 1 });
    state.vehicles = []; state.requestsToUser = []; state.serviceParts = {}; state.speechBubble = ''; state.riding = null; state.knowHow = {};
    function plainItem(n) { return String(n || '').replace(/^(an?|the|some|my)\\s+/i, ''); }
    function renderAllUI() {} function renderVehicles3D() {} function showToast() {}
    var saves = 0; function savePersistentBrainState() { saves++; }
    function garageHallWanted(v) { return ['dozer', 'excavator'].includes(v.kind); }
    function garageHallBays() { return [{ key: 'g1', front: { x: 80, z: -100 } }]; }
    var DRV_TRACKED = new Set(['dozer', 'excavator', 'paver']);
    // every drive (the rig's, and the machine's own last metres): where to, and on whose power
    var drives = [], order = [];
    driveVehicle = async function (v, target, label, opts) {
      drives.push({ id: v.id, x: target.x, z: target.z, own: Boolean(opts && opts.ownPower), from: [v.x, v.z] });
      if (v.kind === 'lowloader') order.push(/back to its place/.test(label) ? 'rig home' : 'rig to ' + (v.load ? 'site' : 'machine'));
      else order.push('own tracks');
      v.x = target.x - (v.kind === 'lowloader' && v.load && typeof shortBy === 'number' ? shortBy : 0); v.z = target.z; if (opts && Number.isFinite(opts.rotY)) v.rotY = opts.rotY;
      return true;
    };
    async function runMachineJob() { return true; }
  `);
  loadScript(ctx, 'js/towtruck.js');
  loadScript(ctx, 'js/maintenance.js');
  loadScript(ctx, 'js/lowloader.js');
  runInCtx(ctx, `
    readyToOperate = (n, v) => !(v && v.broken);
    globalThis.HV_U = 1.6;
    var mk = () => ({ position: { x: 0, y: 0, z: 0, copy() {} }, rotation: { y: 0, z: 0, set() {} }, userData: { boom: { rotation: { z: 0.75 } }, stick: { rotation: { z: -1.5 } }, bucket: { rotation: { z: 0.3 } }, chains: { visible: false }, trailer: { updateMatrixWorld() {} } }, updateMatrixWorld() {} });
    Object.assign(vehicleMeshes, { L: mk(), x: mk() });
    parkBody = () => ({ len: 7, cx: 0, half: 1.5 });
    maintTowFuel = async () => null;
    obstacleClearAt = () => true;
    boardingSpot = v => ({ x: v.x + 2, z: v.z });
    waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; };
    waitForDriveArrival = (...a) => waitForArrival(...a);
    // (the rig has a forward route to wherever it is sent)
    // (points 8 units apart, as the real one: never shorter than the straight line, which llLoadPlace's search relies on)
    articRoute = (v, A, from, goal) => Array.from({ length: Math.ceil(Math.hypot(goal.x - from.x, goal.z - from.z) / 8) + 1 }, () => ({ x: 0, z: 0 }));
    articRouteSlow = async (...a) => articRoute(...a);
    lowloaderRampsTo = async (ll, dir) => { order.push('ramps ' + dir); };
    // up or down the ramps: who is in its cab, and whether it is on the winch
    lowloaderMove = async (ll, cargo, pts, speed, rotY, winch) => { order.push('move ' + (state.riding === cargo.id ? 'riding' : 'empty') + (winch ? ' winch' : '')); const e = pts[pts.length - 1]; cargo.x = e.x; cargo.z = e.z; };
    // (the ramps' foot, their top and the deck, along the rig; it comes off 5 units past the foot)
    lowloaderRampPath = ll => [{ x: ll.x - 22, z: ll.z, y: 0 }, { x: ll.x - 18, z: ll.z, y: 1 }, { x: ll.x - 8, z: ll.z, y: 1 }];
    lowloaderGroundEnd = ll => ({ x: ll.x - 27, z: ll.z, y: 0 });
    tripReverse = async (v, to) => { order.push('reverse'); v.x = to.x; v.z = to.z; };
    vehicleTypeFor = name => /low-?loader/i.test(name) ? { kind: 'lowloader', speed: 1.5, articulated: LL_ARTIC } : { kind: 'excavator', speed: 0.8 };
    setTimeout = (f) => { f(); return 0; };
    state.botPos = { x: 30, z: -80 }; state.targetPos = { ...state.botPos };
  `);
  const add = v => runInCtx(ctx, `state.vehicles.push(${JSON.stringify(v)})`);
  add({ id: 'L', name: 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer', kind: 'lowloader', x: 40, z: -86, rotY: 0 });
  add({ id: 'x', name: 'A KX308 excavator', kind: 'excavator', x: 50, z: -160, rotY: 0, fuel: 100 });
  return ctx;
}

describe('low-loader transport: a working tracked machine between sites', () => {
  it('a drive farther than LL_TRANSPORT_MIN: the rig fetches it, he rides it up and down, chained for the haul, the last metres on its tracks', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `driveVehicle(state.vehicles[1], { x: 250, z: -160 }, 'Driving the excavator to strip the topsoil').then(res => ({ res, order: order.slice(), drives: drives.slice(), x: state.vehicles[1], L: state.vehicles[0], notes: maintLog.map(n => n.what), riding: state.riding }))`);
    assert.equal(r.res, true, JSON.stringify(r));
    const o = [...r.order];
    // the rig to it, backed up, ramps down, ridden up, chained (ramps up), hauled, ramps down, ridden down, ramps up, then its own tracks
    assert.deepEqual(o, ['rig to machine', 'reverse', 'ramps down', 'move riding', 'ramps up', 'rig to site', 'ramps down', 'move riding', 'ramps up', 'own tracks', 'rig home'], JSON.stringify(o));
    const own = [...r.drives].filter(d => d.id === 'x');
    assert.equal(own.length, 1, 'one drive of the machine itself');
    assert.equal(own[0].own, true);
    assert.ok(Math.hypot(own[0].x - own[0].from[0], own[0].z - own[0].from[1]) < 60, 'only the last metres on its tracks: ' + JSON.stringify(own[0]));
    assert.equal(r.x.broken, undefined, 'never marked broken');
    assert.equal(r.x.llHaul, undefined, 'its record goes once it is there');
    assert.equal(r.L.load, null, 'the rig is empty again');
    assert.ok([...r.notes].includes('lowloader-tied') && [...r.notes].includes('lowloader-moved'), JSON.stringify(r.notes));
    assert.equal(r.riding, null);
  });
  it('a machine where the rig cannot pull up straight (a park bay): out on its own tracks to an open place first, then loaded there', async () => {
    const ctx = setup();
    // (only ground 30 units or more from where it stands is open)
    runInCtx(ctx, `openGroundAt = (x, z) => Math.hypot(x - 50, z + 160) >= 30;`);
    const r = await runInCtx(ctx, `driveVehicle(state.vehicles[1], { x: 250, z: -40 }, 'x').then(res => ({ res, order: order.slice(), drives: drives.filter(d => d.id === 'x'), notes: maintLog.map(n => n.what) }))`);
    assert.equal(r.res, true, JSON.stringify(r));
    assert.deepEqual([...r.order].slice(0, 3), ['own tracks', 'rig to machine', 'reverse'], JSON.stringify(r.order));
    const out = r.drives[0];
    assert.equal(out.own, true);
    assert.ok(Math.hypot(out.x - 50, out.z + 160) >= 30 && Math.hypot(out.x - 50, out.z + 160) <= 72, JSON.stringify(out));
    assert.ok([...r.notes].includes('lowloader-load-place'));
  });
  // (the excavator with LA: its loading place was 156 of 255 u away, it crawled the whole way instead of being hauled the rest)
  it('a loading place a little past half the way is still used; most of the way there on its tracks, it goes on by itself', async () => {
    const go = async f => { const ctx = setup(); return [...await runInCtx(ctx, `(() => { const v = state.vehicles[1], D = 250 - v.x; llLoadPlace = async () => ({ x: v.x + D * ${f}, z: v.z, rotY: 0, move: true });
      return driveVehicle(v, { x: 250, z: v.z }, 'x').then(() => order.slice()); })()`)]; };
    assert.ok((await go(0.612)).includes('rig to machine')); assert.deepEqual(await go(0.75), ['own tracks']);
  });
  // (it stayed where it was until 2026-12-25: a road of his was then staked and never built, BUG-572)
  it('never out to a place to be hauled a stone\'s throw from there: on its own tracks then (rail bridge, 2026-12-29)', async () => {
    const go = async least => { const ctx = setup(); runInCtx(ctx, `llLoadPlace = async (v, ll, to) => ({ x: to.x - ${least}, z: to.z, rotY: 0, back: false, move: true, cost: 1 });`); return [...(await runInCtx(ctx, `driveVehicle(state.vehicles[1], { x: 250, z: -160 }, 'x').then(() => order.slice())`))]; };
    assert.deepEqual(await go(68), ['own tracks']); assert.ok((await go(90)).includes('rig to machine'));
  });
  it('stopped short where the machine would stand in something: not let down there', async () => {
    const ctx = setup(); runInCtx(ctx, `var shortBy = 30; drvPlanFor = async () => [{ x: 1, z: 1 }]; llStandsFree = () => false;`);
    const r = await runInCtx(ctx, `driveVehicle(state.vehicles[1], { x: 250, z: -40 }, 'x').then(res => ({ res, load: state.vehicles[0].load, notes: maintLog.map(n => n.what) }))`);
    assert.equal(r.res, false); assert.ok(r.load, 'still on the deck'); assert.ok(![...r.notes].includes('lowloader-drop-here'));
  });
  it('BUG-821: on the deck from another time and it can come down where the rig stands: the place by the site is looked for LL_DECK_MS at the most, and the card says so; where it cannot, as long as it takes', async () => {
    const play = more => { const ctx = setup(); return runInCtx(ctx, `drvCell = () => 0; var asked = []; llPlaceFor = async (l, v, K) => { asked.push([K.most || 0, state.moodTitle]); return null; }; state.vehicles[0].load = 'x'; Object.assign(state.vehicles[1], { x: 40, z: -86, llHaul: { to: { x: 250, z: -40 }, onLowloader: 'L', tied: true } });
      llUnloadPoses = () => []; llStandsFree = () => ${more}; driveVehicle(state.vehicles[1], { x: 250, z: -40 }, 'x').then(() => ({ asked: asked.slice(), most: LL_DECK_MS }))`); };
    const r = await play('true'); assert.equal(r.asked.length, 1); assert.equal(r.asked[0][0], r.most); assert.match(r.asked[0][1], /^Looking for a place to let the /);
    const q = await play('false'); assert.equal(q.asked[0][0], 0); assert.doesNotMatch(String(q.asked[0][1]), /^Looking for a place/);
  });
  it('BUG-818: on the deck and no way out of where the rig stands: let down right there, never driven first; no way on from there, or no room for it, and it stays on the deck', async () => {
    const play = more => { const ctx = setup(); return runInCtx(ctx, `state.vehicles[0].load = 'x'; Object.assign(state.vehicles[1], { x: 40, z: -86, llHaul: { to: { x: 250, z: -40 }, onLowloader: 'L', tied: true } });
      llUnloadPoses = () => []; llStandsFree = () => true; ${more}; driveVehicle(state.vehicles[1], { x: 250, z: -40 }, 'x').then(res => ({ res, order: order.slice(), on: Boolean(state.vehicles[1].llHaul && state.vehicles[1].llHaul.onLowloader), notes: maintLog.map(n => n.what) }))`); };
    const r = await play(''), o = [...r.order]; assert.equal(r.on, false, JSON.stringify(r)); assert.ok([...r.notes].includes('lowloader-down-here')); assert.ok(!o.includes('rig to site'), o.join()); assert.ok(o.includes('own tracks'), o.join());
    for (const no of ['llTracksOn = async () => false', 'llStandsFree = () => false', 'llUnderHall = () => true']) { const q = await play(no); assert.equal(q.res, false, no); assert.equal(q.on, true, no); assert.ok(![...q.order].some(w => /^move/.test(w)), no); }
  });
  it('no open place near it at all: not loaded, it goes on its own tracks', async () => {
    const ctx = setup();
    runInCtx(ctx, `openGroundAt = () => false;`);
    const r = await runInCtx(ctx, `driveVehicle(state.vehicles[1], { x: 250, z: -40 }, 'x').then(res => ({ res, order: order.slice(), rec: state.vehicles[1].llHaul, notes: maintLog.map(n => n.what) }))`);
    assert.notEqual(r.res, false);
    assert.deepEqual([...r.order], ['own tracks']);
    assert.equal(r.rec, undefined);
    assert.ok([...r.notes].includes('lowloader-no-load-place'));
  });
  // (the paver went up on the rig first, and the place to let it down was looked for then: none by a road beside the Workshop, and it stayed on the deck for good, BUG-807)
  const site = async (setUp, more = '') => { const ctx = setup(); runInCtx(ctx, `drvCell = () => 0; llLoadPlace = async v => ({ x: v.x, z: v.z, rotY: 0, back: false, cost: 0 }); articInSlices = async j => articAtOnce(j); llWayOn = async () => true; drvPlanFor = async () => [{ x: 1, z: 1 }]; llStandsFree = () => true; llUnderHall = () => false; ${setUp}`);
    return runInCtx(ctx, `driveVehicle(state.vehicles[1], { x: 250, z: -160 }, 'x').then(res => ({ res, order: order.slice(), rec: state.vehicles[1].llHaul, load: state.vehicles[0].load, notes: maintLog.map(n => n.what) ${more} }))`); };
  it('no place by the new site to let it down: known before it is loaded, and it goes there on its own tracks (BUG-807)', async () => {
    const r = await site('llPlaceFor = async () => null;'), o = [...r.order];
    assert.equal(r.res, true, JSON.stringify(r)); assert.ok(!o.some(q => /ramps|move|reverse|site/.test(q)), 'never loaded: ' + o); assert.ok(o.includes('own tracks'), String(o)); assert.equal(r.rec, undefined); assert.ok(!r.load); assert.ok([...r.notes].includes('lowloader-no-place-ahead'));
  });
  it('a place found ahead: hauled there as ever, and that place is the first asked for again', async () => {
    const r = await site('var asked = []; llPlaceFor = async (ll, v, K) => { asked.push(K.place ? K.place.d.x : null); return { d: { x: 260, z: -160 }, w: { x: 230, z: -160 }, h: 0 }; };', ', asked: asked.slice()'), o = [...r.order];
    assert.equal(r.res, true, JSON.stringify(r)); assert.ok(o.includes('rig to site') && o.filter(q => q === 'move riding').length === 2, String(o)); assert.deepEqual([...r.asked], [null, 260]);
  });
  it('on the deck already and no place any more: down where the rig stands, and on by itself; not where it would stand in something', async () => {
    const on = "const v = state.vehicles[1], L = state.vehicles[0]; v.llHaul = { to: { x: 250, z: -160 }, job: 'x', onLowloader: 'L', tied: true }; L.load = 'x'; llPlaceFor = async () => null; llUnloadPoses = () => [];";
    const r = await site(on), o = [...r.order]; assert.equal(r.res, true, JSON.stringify(r)); assert.ok(!o.includes('rig to site') && o.includes('ramps down') && o.includes('own tracks'), String(o)); assert.ok(!r.load); assert.ok([...r.notes].includes('lowloader-down-here'));
    const s = await site(on + ' llStandsFree = () => false;'); assert.equal(s.res, false); assert.ok(s.load, 'still on the deck'); assert.ok([...s.notes].includes('lowloader-no-room'));
  });
  it('a short move on the same site, and a practice lap (ownPower), stay on its own tracks', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => { const v = state.vehicles[1]; await driveVehicle(v, { x: 80, z: -150 }, 'along the ditch'); await driveVehicle(v, { x: 300, z: -150 }, 'Practising', { ownPower: true }); return order.slice(); })()`);
    assert.deepEqual([...r], ['own tracks', 'own tracks']);
  });
  it('a wheeled machine is never put on the rig', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.vehicles.push({ id: 'p', name: 'A pickup truck', kind: 'pickup', x: 0, z: 0 })`);
    const r = await runInCtx(ctx, `driveVehicle(state.vehicles[2], { x: 300, z: 0 }, 'x').then(() => order.slice())`);
    assert.deepEqual([...r], ['own tracks']);
  });
  it('no low-loader: it is not driven there on its tracks; he asks for one and it stays put', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.vehicles.splice(0, 1); addItemRequest = (gear) => { state.requestsToUser.push({ requestedGear: gear, fulfilled: false }); };`);
    const r = await runInCtx(ctx, `driveVehicle(state.vehicles[0], { x: 250, z: -40 }, 'x').then(res => ({ res, order: order.slice(), x: [state.vehicles[0].x, state.vehicles[0].z], asked: state.requestsToUser.map(q => q.requestedGear), rec: state.vehicles[0].llHaul }))`);
    assert.equal(r.res, false);
    assert.deepEqual([...r.order], []);
    assert.deepEqual([...r.x], [50, -160]);
    assert.equal(r.asked.length, 1);
    assert.match(r.asked[0], /low-loader/);
    assert.equal(r.rec, undefined);
  });
  it('a reload part way: up the ramps puts it back where it stood; chained on the deck carries on with the haul', async () => {
    const ctx = setup();
    runInCtx(ctx, `Object.assign(state.vehicles[1], { x: 47, z: -95, llHaul: { to: { x: 250, z: -40 }, loadingOnto: 'L', loadFrom: { x: 50, z: -160, rotY: 0.3 } } }); llResumeLoads();`);
    const back = runInCtx(ctx, `({ at: [state.vehicles[1].x, state.vehicles[1].z, state.vehicles[1].rotY], rec: Object.keys(state.vehicles[1].llHaul).sort() })`);
    assert.deepEqual(JSON.parse(JSON.stringify(back)), { at: [50, -160, 0.3], rec: ['to'] });
    const ctx2 = setup();
    runInCtx(ctx2, `state.vehicles[0].load = 'x'; Object.assign(state.vehicles[1], { x: 40, z: -86, llHaul: { to: { x: 250, z: -40 }, onLowloader: 'L', tied: true } });`);
    const r = await runInCtx(ctx2, `driveVehicle(state.vehicles[1], { x: 250, z: -40 }, 'x').then(res => ({ res, order: order.slice(), rec: state.vehicles[1].llHaul }))`);
    assert.equal(r.res, true);
    assert.deepEqual([...r.order], ['rig to site', 'ramps down', 'move riding', 'ramps up', 'own tracks', 'rig home'], 'not loaded or chained again');
    assert.equal(r.rec, undefined);
  });
  it('a haul that stops short where the machine can go on by itself: let down there, and on its own tracks to the site (BUG-572)', async () => {
    const ctx = setup();
    runInCtx(ctx, `var shortBy = 30; drvPlanFor = async () => [{ x: 1, z: 1 }];`);
    const r = await runInCtx(ctx, `driveVehicle(state.vehicles[1], { x: 250, z: -40 }, 'x').then(res => ({ res, order: order.slice(), rec: state.vehicles[1].llHaul, load: state.vehicles[0].load, notes: maintLog.map(n => n.what) }))`);
    assert.notEqual(r.res, false);
    assert.equal(r.load || null, null, 'off the deck');
    assert.equal(r.rec, undefined);
    assert.ok([...r.notes].includes('lowloader-drop-here'));
    assert.ok([...r.order].lastIndexOf('own tracks') > [...r.order].indexOf('rig to site'), [...r.order].join());
  });
  it('a haul that stops short where it can not: still chained on the deck with its record, nothing unloaded; the machine is not driven', async () => {
    const ctx = setup();
    runInCtx(ctx, `var shortBy = 30; drvPlanFor = async () => null;`);
    const r = await runInCtx(ctx, `driveVehicle(state.vehicles[1], { x: 250, z: -40 }, 'x').then(res => ({ res, order: order.slice(), rec: { ...state.vehicles[1].llHaul }, load: state.vehicles[0].load, broken: state.vehicles[1].broken }))`);
    assert.equal(r.res, false);
    assert.equal(r.load, 'x', 'still on the deck');
    assert.equal(r.rec.onLowloader, 'L');
    assert.equal(r.rec.tied, true);
    assert.equal(r.broken, undefined);
    assert.deepEqual([...r.order].slice(-2), ['ramps up', 'rig to site'], 'nothing unloaded short of the site, and no drive on its tracks');
  });
  it('loaded for the road: the rig is placed to set off toward the destination, not away from it (no loaded turn-round)', async () => {
    const ctx = setup();
    // the excavator at (50,-160) facing east (+x); the destination far west, then far east
    const r = await runInCtx(ctx, `(async () => {
      const v = state.vehicles[1], ll = state.vehicles[0];
      const face = p => p.back ? p.rotY + Math.PI : p.rotY;
      const west = await llLoadPlace(v, ll, { x: -226, z: -226 }), east = await llLoadPlace(v, ll, { x: 300, z: -160 });
      return { west: Math.cos(face(west)), east: Math.cos(face(east)), wt: llTurnCost(face(west), v, { x: -226, z: -226 }) };
    })()`);
    assert.ok(r.west < -0.6, 'the rig faces west for a haul west: ' + JSON.stringify(r));
    assert.ok(r.east > 0.6, 'and east for a haul east: ' + JSON.stringify(r));
    assert.ok(r.wt < 0.25 * 240, JSON.stringify(r));
  });
  it('a run-in never on the runway or its taxiway (a drive target there is moved off, which turned the rig aside at its via)', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const v = state.vehicles[1], ll = state.vehicles[0];
      onRunwayReserve = (x, z) => x < 20; runwayJobActive = false;
      const p = await llLoadPlace(v, ll, { x: -226, z: -226 });
      if (!p) return { none: true };
      const face = p.back ? p.rotY + Math.PI : p.rotY, fx = Math.cos(face), fz = -Math.sin(face);
      const rampFoot = (LL_DECK_REAR - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U, cm = vehicleMeshes[v.id], vb = parkBody(v, cm);
      const ahead = (p.back ? -(vb.cx - vb.len / 2) : vb.cx + vb.len / 2) + 1.5 * HV_U - rampFoot;
      const via = { x: p.x + fx * ahead + fx * 6, z: p.z + fz * ahead + fz * 6 };
      const end = { x: via.x + fx * LL_RUN_IN, z: via.z + fz * LL_RUN_IN };
      return { minX: Math.min(via.x, end.x), p };
    })()`);
    assert.ok(r.none || r.minX >= 20, 'the run-in stays off the reserve: ' + JSON.stringify(r));
  });
  // The run-in is open to the tractor's nose past its end, not only to its origin: live, the screen's run-in ended 6 u
  // short of a wall, the nose clipped it and the rig gave up 3 u off its line ('no-room-for-the-rig')
  it('a run-in is open past its end to the tractor\'s nose', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const v = state.vehicles[1], ll = state.vehicles[0], out = [];
      for (const wall of [-20, -12, -6, 0, 6]) {
        onRunwayReserve = (x, z) => x < wall; runwayJobActive = false;
        const p = await llLoadPlace(v, ll, { x: -226, z: -226 });
        if (!p) { out.push({ wall, none: true }); continue; }
        const face = p.back ? p.rotY + Math.PI : p.rotY, fx = Math.cos(face), fz = -Math.sin(face);
        const rampFoot = (LL_DECK_REAR - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U, vb = parkBody(v, vehicleMeshes[v.id]);
        const ahead = (p.back ? -(vb.cx - vb.len / 2) : vb.cx + vb.len / 2) + 1.5 * HV_U - rampFoot;
        const end = { x: p.x + fx * (ahead + 6 + LL_RUN_IN), z: p.z + fz * (ahead + 6 + LL_RUN_IN) };
        const nose = { x: end.x + fx * 3.8 * 1.6, z: end.z + fz * 3.8 * 1.6 };
        out.push({ wall, noseX: nose.x, endX: end.x });
      }
      return out;
    })()`);
    for (const e of r) assert.ok(e.none || e.noseX >= e.wall, 'the nose clear of the wall: ' + JSON.stringify(r));
  });
  it('a run-in never ends farther off the route grid than the loaded leg can plan from', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const v = state.vehicles[1], ll = state.vehicles[0];
      onRunwayReserve = (x, z) => x < 100 || z < -175 || z > -145; runwayJobActive = false;
      pathOffGrid = p => p.x > 88; pathGridEdge = p => ({ x: Math.min(p.x, 88), z: p.z }); DRV_EXIT_LEAD = 40;
      const p = await llLoadPlace(v, ll, { x: -226, z: -226 });
      if (!p) return { none: true };
      const face = p.back ? p.rotY + Math.PI : p.rotY, fx = Math.cos(face), fz = -Math.sin(face);
      const rampFoot = (LL_DECK_REAR - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U, vb = parkBody(v, vehicleMeshes[v.id]);
      const ahead = (p.back ? -(vb.cx - vb.len / 2) : vb.cx + vb.len / 2) + 1.5 * HV_U - rampFoot;
      const endX = p.x + fx * (ahead + 6 + LL_RUN_IN);
      return { endX, p };
    })()`);
    assert.ok(r.none || r.endX <= 88 + 40, 'the run-in ends within reach of the grid: ' + JSON.stringify(r));
  });
  it('a machine that ends up facing the other way at its load place goes up the other end first: the rig where the search put it', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const v = state.vehicles[1], ll = state.vehicles[0];
      v.x = 50; v.z = -160; v.rotY = 0;
      llLoadPlace = async () => ({ x: 60, z: -160, rotY: Math.PI, back: false, move: true });
      const base = driveVehicle;
      driveVehicle = async function (w, target, label, opts) { const res = await base(w, target, label, opts); if (w === v && opts && opts.ownPower && !w.load) w.rotY = 0; return res; };
      await driveVehicle(v, { x: -226, z: -226 }, 'x');
      const rig = drives.find(d => d.id === ll.id);
      return { rigX: rig && rig.x, order: order.slice(0, 3) };
    })()`);
    assert.ok(r.rigX < 60, 'the rig drives in on the west side, where the place was planned: ' + JSON.stringify(r));
  });
  // A machine a little off its load place's heading after its turn there: the rig's run-in along the heading that was
  // checked, not the way it stands (live: the screen 0.15 rad off, the 80 u run-in drifted 6 u into the workshop's corner)
  it('a machine a little off its load place heading: the run-in along the checked heading', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const v = state.vehicles[1], ll = state.vehicles[0];
      llLoadPlace = async () => ({ x: 60, z: -160, rotY: Math.PI, back: false, move: true });
      const base = driveVehicle;
      driveVehicle = async function (w, target, label, opts) { const res = await base(w, target, label, opts); if (w === v && opts && opts.ownPower && !w.load) w.rotY = Math.PI + 0.15; return res; };
      await driveVehicle(v, { x: -226, z: -226 }, 'x');
      const st = maintLog.find(n => n.what === 'lowloader-start');
      return { st };
    })()`);
    const d = r.st.d || r.st;
    assert.ok(Math.abs(d.fwd[1] - (-160)) < 0.05 && Math.abs(d.spot[1] - (-160)) < 0.05, 'the run-in along z -160: ' + JSON.stringify(r));
  });
  // Old and new saves: a rig saved loaded (on a through road in the north yard), and the machine chained on it, are not
  // reparked at load: live, both came back jumped, the rig to its bay and the screen plant to a yard slot
  it('a loaded rig and the machine on its deck stay where they were saved (no repark at load)', async () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const ll = state.vehicles[0], v = state.vehicles[1];
      Object.assign(ll, { x: 68.5, z: -103.9, rotY: 1.57, load: v.id }); Object.assign(v, { x: 68.7, z: -86.2, llHaul: { onLowloader: ll.id, tied: true } });
      keloRoadAt = () => ({ through: true }); if (typeof STOREHOUSE === 'undefined') globalThis.STOREHOUSE = { x: 9999, z: 9999 };
      reparkOldVehicles();
      const loaded = [ll.x, ll.z, v.x, v.z];
      ll.load = null; delete v.llHaul;
      reparkOldVehicles();
      return JSON.stringify({ loaded, empty: [ll.x, ll.z] });
    })()`));
    assert.deepEqual(r.loaded, [68.5, -103.9, 68.7, -86.2], JSON.stringify(r));
    assert.ok(r.empty[0] !== 68.5 || r.empty[1] !== -103.9, 'an empty rig on the road is still parked: ' + JSON.stringify(r));
  });
  // Something else stopping him on the way (the quarry's snow, js/seasons.js getStuckInSnow, set his target to where he
  // stood 243 ms into the walk to the ramp lever, live): he sets off for the spot again and gets there
  it('a walk to a working spot stopped by something else is taken up again', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      state.botPos = { x: 0, z: 0 }; let n = 0;
      waitForDriveArrival = async () => { n++; if (n === 1) { state.botPos = { x: 1, z: 0 }; state.targetPos = { ...state.botPos }; return true; } state.botPos = { ...state.targetPos }; return true; };
      const ok = await llGo({ x: 30, z: 0 });
      return { ok, at: state.botPos, n };
    })()`);
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.ok(Math.abs(r.at.x - 30) < 1e-6 && r.n === 2, JSON.stringify(r));
  });
  it('a plant longer than the well: the telescope is pulled out first (the tractor forward, the rear where it was backed to), and closed after', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const ll = state.vehicles[0], v = state.vehicles[1];
      const need = L => { parkBody = () => ({ len: L * 1.6, cx: 0, half: 1.5 }); return llExtNeed(v, null); };
      const n = { ex: need(7), crusher: need(15.2), screen: need(18.7), big: need(20) };
      parkBody = () => ({ len: 7, cx: 0, half: 1.5 });
      ll.x = 0; ll.z = 0; ll.rotY = 0; state.botPos = { x: 0, z: 0 };
      vehClimbIn = async () => {}; vehClimbOut = async () => {}; keloNextFrame = async () => {}; keloClock = () => { const t = performance.now(); return () => performance.now() - t; };
      const rear0 = ll.x + llDeckRear(ll) * 1.6;
      const ok = await llTelescope(ll, 6.2, null);
      const out = { ok, ext: llExt(ll), x: ll.x, rearMoved: Math.abs(ll.x + llDeckRear(ll) * 1.6 - rear0), slides: llExtSlides(llExt(ll)), turnR: LL_ARTIC.sized(ll).turnR / LL_ARTIC.turnR, len: (LL_ARTIC.sized(ll).len - LL_ARTIC.len) / 1.6 };
      await llTelescope(ll, 0, null);
      return { n, out, back: { ext: llExt(ll), x: ll.x, saved: 'llExt' in ll } };
    })()`);
    assert.deepEqual({ ...r.n }, { ex: 0, crusher: 6.5, screen: 10, big: null }, JSON.stringify(r.n));
    assert.equal(r.out.ok, true);
    assert.equal(r.out.ext, 6.2);
    assert.ok(Math.abs(r.out.x - 6.2 * 1.6) < 0.01, 'the tractor pulled forward 6.2 m: ' + r.out.x);
    assert.ok(r.out.rearMoved < 0.01, 'the rear stays where it stood: ' + r.out.rearMoved);
    assert.ok(r.out.slides[0] === 5 && Math.abs(r.out.slides[1] - 1.2) < 1e-9, 'the first stage out first: ' + r.out.slides);
    assert.ok(r.out.turnR > 1.3 && r.out.len > 6.19 && r.out.len < 6.21, JSON.stringify(r.out));
    assert.ok(r.back.ext === 0 && Math.abs(r.back.x) < 0.01 && !r.back.saved, JSON.stringify(r.back));
  });
  // Off the machine on the deck after the ride up: down beside the deck at the rig's working distance, on the door's
  // side, never at its door spot (on the deck: 0.6 u inside the rig's parked footprint, live, and the next step pushed
  // him 0.65-0.8 u out of it in a frame)
  it('climbs off a machine on the deck to beside the deck, on its door side, clear of the rig', async () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const ll = state.vehicles[0], x = state.vehicles[1];
      Object.assign(ll, { x: 0, z: 0, rotY: 0 }); vehicleMeshes.x.position.x = -10; vehicleMeshes.x.position.z = 0;
      boardingSpot = () => ({ x: -10, z: -3 });
      const a = llDeckSideSpot(ll, x);
      boardingSpot = () => ({ x: -10, z: 3 });
      const b = llDeckSideSpot(ll, x);
      return JSON.stringify({ a, b, off: llSideOff(ll) });
    })()`));
    assert.ok(Math.abs(r.a.x + 10) < 1e-6 && Math.abs(r.a.z + r.off) < 1e-6, JSON.stringify(r));
    assert.ok(Math.abs(r.b.x + 10) < 1e-6 && Math.abs(r.b.z - r.off) < 1e-6, JSON.stringify(r));
    assert.ok(r.off > 3, 'out past the deck: ' + r.off);
  });
});
