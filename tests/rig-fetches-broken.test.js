'use strict';
// BUG-757: a broken-down machine on tracks was fetched onto the deck with no place to let it down, and rig and machine stood on the road for good. js/lowloader.js
// llFetchSide, llPlaceFor, llFetchOut: the whole of it is looked at before he sets out
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const SET = `const L = { id: 'L', kind: 'lowloader', name: 'A heavy-haul tractor unit', x: -45, z: -140, rotY: 0 }, x = { id: 'x', kind: 'excavator', name: 'A KX308 excavator', x: 100, z: -22, rotY: 0, broken: { why: 'a flat battery', part: 'battery', x: 100, z: -22 } };
  state.vehicles = [L, x]; const mk = () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, userData: { llArtic: 0 } }); vehicleMeshes.L = mk(); vehicleMeshes.x = mk(); parkBody = () => ({ len: 12, cx: 0, half: 2 });
  maintTowSpot = () => ({ x: 70, z: -168, lane: true, name: 'the garage hall' }); maintTowFuel = async () => null; readyToOperate = () => true; lowloaderFor = () => L; llLookOver = async () => {}; articRoute = () => [1];
  const drives = [], notes = []; maintNote = (w, o) => { notes.push(w); }; driveVehicle = async (v, to, label, o) => { drives.push([v.id, Math.round(to.x), Math.round(to.z)]); return false; };`;
const ask = body => { const { run } = loadBundle(); return Promise.resolve(run(`(async () => { ${SET} ${body} })()`)).then(r => JSON.parse(JSON.stringify(r))); };
describe('a broken-down machine on tracks', () => {
  it('no way to it and out again with it on: he does not set out, and says so', async () => {
    const r = await ask(`llRunOpen = () => true; llGetsTo = async () => true; llPlaceFor = async () => null; llLoadPlace = async () => null; const r = await lowloaderRecover(x, 'battery'); return [r, drives, state.speechBubble, x.broken.towRetryAt > Date.now(), notes.includes('lowloader-no-way'), state.moodTitle];`);
    assert.equal(r[0], 'tow-failed'); assert.deepEqual(r[1], []); assert.match(r[2], /can't fetch the .*excavator yet/); assert.equal(r[3], true); assert.equal(r[4], true); assert.doesNotMatch(String(r[5]), /Working out/);
  });
  it('loaded from the side with an open run the rig gets on from, never from the other', async () => {
    const r = await ask(`llRunOpen = (l, v, q) => !q.back; llGetsTo = async () => true; llPlaceFor = async () => ({ d: { x: 1, z: 1 }, w: { x: 0, z: 0 }, h: 0 }); await lowloaderRecover(x, 'battery'); return drives;`);
    assert.equal(r.length, 1); assert.equal(r[0][0], 'L'); assert.ok(r[0][1] > 100, `the rig goes on east of it: ${r[0]}`);
  });
  const OUT = `llRunOpen = (l, v, q) => Math.abs(q.spot.z + 60) < 1; llGetsTo = async () => true; llPlaceFor = async () => ({ d: { x: 1, z: 1 }, w: { x: 0, z: 0 }, h: 0 }); llLoadPlace = async () => ({ x: 90, z: -60, rotY: 0, move: true });
    driveVehicle = async (v, to, label, o) => { drives.push([v.id, Math.round(to.x), Math.round(to.z), maintCrawlOk(v, to)]); if (v.id === 'x') { v.x = to.x; v.z = to.z; v.rotY = o.rotY; return true; } return false; };`;
  it('only its battery flat: on the booster pack it goes out to where the rig can load it, and nowhere else', async () => {
    const r = await ask(`${OUT} await lowloaderRecover(x, 'battery'); return [drives, maintCrawlOk(x, { x: 90, z: -60 }), 'boost' in x.broken];`);
    assert.deepEqual(r[0][0], ['x', 90, -60, true]); assert.equal(r[0][1][0], 'L'); assert.equal(r[0].length, 2); assert.equal(r[1], false); assert.equal(r[2], false);
  });
  it('broken in another way it is not driven', async () => {
    const r = await ask(`${OUT} x.broken.part = 'hydraulics'; const r = await lowloaderRecover(x, 'hydraulics'); return [r, drives];`);
    assert.deepEqual(r, ['tow-failed', []]);
  });
});
describe('where it is let down', () => {
  const PLACE = `llUnloadPoses = (l, at) => [{ d: { x: at.x, z: at.z }, w: { x: at.x - 24, z: at.z }, h: 0 }]; llDropsSteps = function* () { return [{ x: 90, z: -150, r: 20 }, { x: 10, z: -168, r: 60 }]; }; llTracksOn = async () => true; llRouteTo = async (l, f, t) => [t]; articLookAlong = async () => true; llHighWith = () => 3; articRoom = () => () => 2;
    const asked = [], here = { x: 134, z: -22, h: 1.57, straight: true }, K = { heads: [0], drops: true, turns: true, reach: 30 };`;
  it('at the hall itself with a turn rather than far off without one; never farther off than the machine may go on by itself', async () => {
    const r = await ask(`${PLACE} llWayOut = async () => true; articWayJob = function* (l, A, f, to) { asked.push([Math.round(to.x), Boolean(to.shunt)]); return to.shunt && to.x < 60 ? [1] : []; };
      const a = await llPlaceFor(L, x, K, { x: 70, z: -162 }, 0, here), n = asked.length; articWayJob = function* (l, A, f, to) { asked.push([Math.round(to.x)]); return []; }; const b = await llPlaceFor(L, x, K, { x: 70, z: -162 }, 0, here); return [a.d.x, a.how, b, asked.some(q => q[0] === -14)];`);
    assert.deepEqual(r, [70, 'turns', null, false]);
  });
  // BUG-786: home from the quarry the first place was 263 u off, was not looked at, and had no way in
  const FAR = `${PLACE} here.x = 400; K.turns = false; delete K.reach; llWayOut = async () => true; const looks = [];`;
  it('far off too only where it gets in; with no way to any of them the first, as before', async () => {
    const r = await ask(`${FAR} articWayJob = function* (l, A, f, to, r, room, B, n) { if (to.near) return [1]; looks.push(n); return to.x < 0 ? [1] : []; };
      const a = await llPlaceFor(L, x, K, { x: 70, z: -162 }, 0, here), most = Math.max(...looks); articWayJob = function* (l, A, f, to) { return to.near ? [1] : []; }; const b = await llPlaceFor(L, x, K, { x: 70, z: -162 }, 0, here); return [a.d.x, most <= 12000, b.d.x];`);
    assert.deepEqual(r, [10, true, 70]);
  });
  it('no way on from where it stands to anywhere near there: one look, not one a place; then the first it gets out of again', async () => {
    const r = await ask(`${FAR} here.x = 250; let n = 0; llWayOut = async (l, d) => d.x < 60; articWayJob = function* (l, A, f, to) { n++; return []; }; const a = await llPlaceFor(L, x, K, { x: 70, z: -162 }, 0, here); return [a.d.x, n];`);
    assert.deepEqual(r, [10, 1]);
  });
  it('far off he does not look for ever: past his time the first', async () => {
    const r = await ask(`${FAR} let n = 0; LL_FAR_PLACE.ms = -1; articWayJob = function* (l, A, f, to) { if (to.near) return [1]; n++; return []; }; const a = await llPlaceFor(L, x, K, { x: 70, z: -162 }, 0, here); return [a.d.x, n];`);
    assert.deepEqual(r, [70, 0]);
  });
  it('with LA the row in the north yard has its own places, the nearest first, each with its heading; without LA, and elsewhere, none', async () => {
    const r = await ask(`const at = { x: 80.65, z: -164 }, names = l => l.map(q => [q.x, q.z]); laExpansionOn = () => true; const a = llDropsKnown(at), far = llDropsKnown({ x: 80, z: 40 }), h = llHeadsAt(a[0], [Math.PI, 0]); laExpansionOn = () => false; const b = llDropsKnown(at);
      return [names(a), a.every((q, i) => Number.isFinite(q.h) && (!i || q.r >= a[i - 1].r)), h, names(far).some(q => q[1] < -120), names(b).some(q => q[1] < -120)];`);
    assert.deepEqual(r, [[[45, -148], [-30, -128]], true, [0, Math.PI], false, false]);
  });
  it('not where the rig does not get out again', async () => {
    const r = await ask(`${PLACE} llWayOut = async (l, d) => d.x === 90; articWayJob = function* () { return [1]; }; return (await llPlaceFor(L, x, K, { x: 70, z: -162 }, 0, here)).d.x;`);
    assert.equal(r, 90);
  });
  it('on the deck and nowhere to let it down any more: off the road with it, to the rig\'s own place', async () => {
    const r = await ask(`L.load = 'x'; L.x = 100; x.broken.onLowloader = 'L'; x.broken.tied = true; homeBayFor = () => ({ x: -45, z: -140, rotY: 0 }); llPlaceFor = async () => null; llUnloadPoses = () => []; const r = await lowloaderRecover(x, 'battery'); return [r, drives, L.load];`);
    assert.deepEqual(r, ['tow-failed', [['L', -45, -140]], 'x']);
  });
});
describe('what is taken away for good', () => {
  it('is out of the way at once', () => {
    const { run } = loadBundle();
    const r = run(`(() => { const o = { id: 1 }, rec = { o, b: [0, 0, 0, 1, 1, 1] }; solidCells(rec, k => solid.grid.set(k, new Set([rec]))); solid.recs.set(o, { list: [rec] }); const was = solid.grid.size; solidGone(o); let left = 0; for (const s of solid.grid.values()) if (s.has(rec)) left++; return JSON.stringify([was > 0, solid.recs.has(o), left]); })()`);
    assert.deepEqual(JSON.parse(r), [true, false, 0]);
  });
});
