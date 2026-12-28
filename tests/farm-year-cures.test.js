'use strict';
// What a new farm's first year brought up: his legs at the table, the hauler's way past the parked tools, the straw pile's rows
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run, ctx } = loadReal(); ctx.queueMicrotask = () => {}; ctx.realSoon = f => setImmediate(f);

it('sitting at table, his legs stay on the chair from one bite to the next', () => {
  const r = JSON.parse(run(`(() => {
    const i = KELO_CLIP_IDX.lLegX, want = KELO_ACTS.eat.add.lLegX, out = {}; keloClip.cur = { A: KELO_ACTS.eat, phase: 'loop', clip: KELO_CLIPS.eatBite, t: 0.5, sp: 1 }; keloClip.prev = null;
    keloClipStartPhase(keloClip.cur, 'loop'); out.add = Boolean(keloClip.prev.add && keloClip.prev.add.some(([c, v]) => c === i && v === want));
    keloClip.cur = { A: KELO_ACTS.eat, phase: 'in', clip: KELO_CLIPS.sitDown, t: 1, sp: 1 }; keloClipStartPhase(keloClip.cur, 'loop'); out.fromStanding = keloClip.prev.add; keloClip.cur = keloClip.prev = null; return JSON.stringify(out); })()`));
  assert.deepEqual(r, { add: true, fromStanding: null });
});

for (const site of ['east', 'west']) it(`the livestock hauler's way touches no tool in its place (${site})`, () => {
  const near = JSON.parse(run(`(() => {
    const c = FARM_SITE_CANDIDATES.find(q => q.id === '${site}'); farmState().site = { ...c, y: 1 }; const L = farmHaulLegs(), q = { x: 0, z: 0 }, out = {};
    // (half their width across, and how far they reach behind their hitch, in metres: as they are drawn)
    const T = { disc: [3.8, 3.3], drill: [4.6, 6.1], rake: [3.3, 3.9], tedder: [2.6, 1.8] };
    for (const k in T) { const a = farmImplParkSpot(k), p = farmLocalOf(a.x, a.z); let d = 99; for (const P of [L.into, L.back, farmHaulOutPath(L)]) for (let s = 0, n = farmHaulLen(P); s <= n; s += 0.5) { farmHaulAt(P, s, q); const h = farmLocalOf(q.x, q.z), dx = Math.max(0, Math.abs(h.xm - p.xm) - T[k][0]), dz = Math.max(0, h.dm - p.dm, p.dm - T[k][1] - h.dm); d = Math.min(d, Math.hypot(dx, dz)); } out[k] = +d.toFixed(2); }
    return JSON.stringify(out); })()`));
  for (const k in near) assert.ok(near[k] > 1.3, `${k}: its middle line passes ${near[k]} m off`);
});

it('the straw pile in his way is as many rows long as it is', () => {
  const r = JSON.parse(run(`(() => { const o = []; for (const n of [0, 1, 16, 17, 64, 65, 500]) { farmState().stock.bedding = n * FARM_BALES.strawM3 + 0.01; o.push(farmStrawRows()); } return JSON.stringify(o); })()`));
  assert.deepEqual(r, [0, 1, 1, 2, 4, 5, 8]);
});

it('the grain buyer waits on Farm Road, the whole truck clear of where he stops outside the gate (BUG-631)', async () => {
  const r = JSON.parse(await run(`(async () => {
    const c = FARM_SITE_CANDIDATES.find(q => q.id === 'east'); farmState().site = { ...c, y: 1 }; farmBusy = null; const to = [], keep = [farmDrive, farmFuelUp, farmPark, farmMachineOf, farmTimedWork];
    farmMachineOf = () => ({ id: 't', name: 'truck' }); farmFuelUp = async () => true; farmPark = async () => true; farmTimedWork = async () => {}; farmDrive = async (v, q) => { to.push(q); return true; };
    farmDiary = () => {}; savePersistentBrainState = () => {}; farmSay = () => () => {};
    const ok = await farmHaulSale('wheat', 5, { loaded: true }), g = farmGateStop('out', true, true); [farmDrive, farmFuelUp, farmPark, farmMachineOf, farmTimedWork] = keep;
    return JSON.stringify({ ok, n: to.length, past: g.x - to[0].x, busy: farmBusy }); })()`));
  assert.equal(r.ok, true); assert.equal(r.busy, null); assert.equal(r.n, 1);
  assert.ok(r.past > 14.4, `only ${r.past} u beyond his stop outside the gate, the truck is 14.4 long`);
});

it('a trip that comes to the gate again and again is given up at the fourth time (BUG-631)', async () => {
  const r = JSON.parse(await run(`(async () => {
    const st = realSoon, busy0 = farmGateRt.busy; let n = 0, times = 0; const old = setTimeout, see = typeof keloSeeingTo === 'function' ? keloSeeingTo : null; keloSeeingTo = () => farmGateRt.busy;
    setTimeout = f => { n++; const was = farmGateRt.busy; farmGateRt.busy = n % 4 < 2; if (!was && farmGateRt.busy) times++; if (n > 400) throw new Error('without end'); return st(f); };
    farmGateRt.busy = false; state.botPos = { ...state.botPos, x: 0, z: 0 }; let ok; try { ok = await farmGo({ x: 90, z: 0 }); } finally { setTimeout = old; farmGateRt.busy = busy0; if (see) keloSeeingTo = see; } return JSON.stringify({ ok, times }); })()`));
  assert.deepEqual(r, { ok: false, times: 4 });
});

it('straw is taken from the pile on the ground, however much lies in the loft (BUG-632)', () => {
  assert.equal(run(`(() => { const L = farmBaleSpots('straw', 200); return L.pop()[1] > 3 && L.filter(q => q[1] < 3).pop()[1] < 3; })()`), true);
  assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/farmbarnwork.js'), 'utf8'), /kind === 'straw' && !farmLoft\.on \? L\.filter\(q => q\[1\] < 3\)/);
});

it('a grain truck left in the yard by a trip that came to nothing is brought home, one in its place or at work is left alone', () => {
  const r = JSON.parse(run(`(() => {
    const keep = [farmMachineOf, farmVehicleBlock], c = FARM_SITE_CANDIDATES.find(q => q.id === 'east'); farmState().site = { ...c, y: 1 }; const t = { id: 't', name: 'A tandem-axle grain truck' }, s = parkingSlotsFor(vehicleTypeFor(t.name), t.name)[0], by = farmWorld(31.8, 15.5), F = farmState();
    farmMachineOf = () => t; farmVehicleBlock = () => null; const at = (x, z) => { t.x = x; t.z = z; return Boolean(farmTruckAstray()); }, o = { home: at(s[0], s[1]), stuck: at(by.x, by.z), town: at(40, 15) }; F.truckT = 3; o.loaded = at(by.x, by.z); F.truckT = 0; F.cartCarrier = 't'; o.cart = at(by.x, by.z); F.cartCarrier = null;
    [farmMachineOf, farmVehicleBlock] = keep; return JSON.stringify(o); })()`));
  assert.deepEqual(r, { home: false, stuck: true, town: false, loaded: false, cart: false });
});

it('feed that came on a supplies list sent only in part is asked for again when it runs out', () => {
  const r = JSON.parse(run(`(() => {
    const keep = [farm2RunsLow, farmDayNow, savePersistentBrainState, state.requestsToUser, showToast], o = {}; let d = 100;
    farm2RunsLow = () => []; farm2State().supOrders = {}; farmState().toHaul = {}; farmDayNow = () => d; savePersistentBrainState = () => {}; showToast = () => {}; state.requestsToUser = [];
    const line = (r, k) => { const l = r.lines.find(q => q.key === k); return l && [l.sent, l.got]; };
    const a = farm2SupplyOrder(['layerfeed', 'vetkit'], 'test'); a.lines.forEach(l => { if (l.key === 'layerfeed') l.sent = l.got = l.qty; });
    d = 200; const b = farm2SupplyOrder(['layerfeed'], 'test'); o.same = a === b; o.feed = line(b, 'layerfeed'); o.kit = line(b, 'vetkit'); o.n = b.lines.length;
    // on its way, not there yet: not asked for twice
    b.lines[0].sent = 1; d = 230; farm2SupplyOrder(['layerfeed'], 'test'); o.coming = line(b, 'layerfeed');
    // all of it there: a new list
    b.lines.forEach(l => { l.sent = l.got = l.qty; }); d = 260; const c = farm2SupplyOrder(['layerfeed'], 'test'); o.fresh = c !== b && line(c, 'layerfeed');
    [farm2RunsLow, farmDayNow, savePersistentBrainState, state.requestsToUser, showToast] = keep; return JSON.stringify(o); })()`));
  assert.deepEqual(r, { same: true, feed: [0, 0], kit: [0, 0], n: 2, coming: [1, 0], fresh: [0, 0] });
});

it('hen feed runs short: ordered a month ahead, said on the card and again while the list lies there; an old save asks at once', () => {
  const r = JSON.parse(run(`(() => {
    const keep = [farmDayNow, savePersistentBrainState, state.requestsToUser, showToast, farm2CattleDemand, state.chatLog, farmMillBatchT], o = {}; let d = 100; const said = [];
    farmDayNow = () => d; savePersistentBrainState = () => {}; showToast = t => said.push(t); state.requestsToUser = []; state.chatLog = []; farm2CattleDemand = () => ({ hay: 0, grain: 0, tmr: 0 }); farmMillBatchT = () => 0;
    const X = farm2State(), F = farmState(), n = X.flock.n; X.flock.n = 30; X.feeder = 0; X.supOrders = {}; delete X.feedAsked; F.bins = {}; F.toHaul = {}; const day = 30 * FARM_ANIMALS.hen.feedKg;
    F.stock.layerfeed = day * 40; farm2FeedWatch(d); o.early = state.requestsToUser.length;
    F.stock.layerfeed = day * 25.5; farm2FeedWatch(d); o.asked = farm2AskedLines('layerfeed').length; o.note = farm2FeedNotes(d)[0]; const s0 = state.chatLog.length;
    d = 103; farm2FeedWatch(d); o.soon = state.chatLog.length - s0; d = 106; farm2FeedWatch(d); o.again = state.chatLog.length - s0; d = 160; farm2FeedWatch(d); o.lists = farm2AskedLines('layerfeed').length;
    // on its way: no more asking
    farm2AskedLines('layerfeed')[0].sent = 1; o.sent = farm2FeedNotes(d).length;
    // an old save: the ration came long ago on a list still open, the order that added nothing was yesterday
    const l = farm2AskedLines('layerfeed')[0]; l.got = l.sent = 1; state.requestsToUser[0].lines.push({ ...farm2Line('vetkit', 1, ''), sent: 0, got: 0 }); X.supOrders = { 'mixed-sup-layerfeed': d - 1 };
    farm2FeedWatch(d); o.old = farm2AskedLines('layerfeed').length;
    X.flock.n = n; [farmDayNow, savePersistentBrainState, state.requestsToUser, showToast, farm2CattleDemand, state.chatLog, farmMillBatchT] = keep; return JSON.stringify(o); })()`));
  assert.deepEqual(r, { early: 0, asked: 1, note: 'The hens have feed for 25 more days. Please send the layer ration on my farm list.', soon: 0, again: 1, lists: 1, sent: 0, old: 1 });
});

it('milk bottles are ordered for two months at a time, and what else runs low goes on the same list', () => {
  const r = JSON.parse(run(`(() => {
    const keep = [farm2RunsLow, savePersistentBrainState, state.requestsToUser, showToast]; farm2RunsLow = () => ['bottles', 'mineral']; farm2State().supOrders = {}; farmState().toHaul = {}; savePersistentBrainState = () => {}; showToast = () => {}; state.requestsToUser = [];
    const q = farm2SupplyOrder(['bottles'], 'test').lines.map(l => l.qty * FARM_SUPPLIES[l.key].per), twice = farm2SupplyOrder(['bottles'], 'test');
    [farm2RunsLow, savePersistentBrainState, state.requestsToUser, showToast] = keep; return JSON.stringify([q, twice]); })()`));
  assert.deepEqual(r, [[1440, 200], null]);
});
