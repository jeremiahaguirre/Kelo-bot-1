'use strict';
// BUG-180: the pallet a forklift run starts with appeared in parking bay 1 out of nothing, and the last one vanished. Now there
// is one stack of empties under the wing's racking (js/emptypallets.js), shared with the Welding Studio: the top one is
// taken, loaded in bay 1, and comes back empty. Counted here: at every step there are as many pallets as at the start.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const SETUP = `setTimeout = f => { Promise.resolve().then(f); return 0; }; renderAllUI = () => {}; savePersistentBrainState = () => {}; keloNextFrame = async () => {};
  var PD1 = 'A1', PD2 = 'E3', U = 1.6, S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park, FM = forkliftModel(), FV = { id: 'fl', name: 'An electric forklift', charge: 95 }, counts = new Set(), hits = [], jumps = [], asked = [];
  FM.userData.mini.scale.setScalar(1); scene.add(FM); vehicleMeshes.fl = FM; readyToOperate = () => true; showToast = () => {}; addItemRequest = a => { asked.push(a); return true; }; flSeen = () => false;
  var all = () => { const l = []; scene.traverse(o => { if (o.userData && o.userData.isPallet) l.push(o); }); return l; };
  var was = new Map(), look = () => { scene.updateMatrixWorld(true); const l = all(); counts.add(l.length); };
  var land = () => { scene.updateMatrixWorld(true); return all().map(o => o.getWorldPosition(new THREE.Vector3())); };
  forkliftAnim = async (ms, fn) => { for (let i = 1; i <= 12; i++) { fn(i / 12); look(); } };
  forkliftDrivePoses = async (v, poses, o, y) => { const e = poses[poses.length - 1]; FM.position.set(S.x + e.x, Number.isFinite(y) ? y : FM.position.y, S.z + e.z); FM.rotation.set(0, e.ry, 0); FM.updateMatrixWorld(true); look(); };
  wnCabTo = async (f, onY) => { if (onY) onY(WORKSHOP_PAD_Y + NORTH_BUILDING.floors[f - 1]); }; wsHoldVehicle = wsSeatKelo = () => {};
  goIntoWorkshop = async o => { for (const s of o.stops) if ((await s.act({ site: workshopSite(), say: () => {} })) === false) return [false]; return [true]; };
  const run0 = forkliftRunPlan; forkliftRunPlan = async (...a) => { const r = await run0(...a); FM.position.set(C.x, wsGroup.position.y + WS_F1, C.z); FM.rotation.set(0, C.rotY, 0); forkliftMast(FV, 0, 0); return r; };
  var fresh = (n, gone = true) => { state.vehicles = [FV]; FV.charge = 95; delete FV.flCrate; state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = forkliftBusy = false; asked.length = 0; Object.assign(flFetch.shop, { fails: 0, rests: 0, until: 0, why: '' }); counts.clear();
    all().forEach(o => o.parent && o.parent.remove(o)); flOwnDrawn.clear(); forkliftPartsPallet = null; forkliftPlacedPallets.length = 0; flRackPallets.fill(null); state.workshop = { rack: [null, null], pallets: [] };
    if (weldRig.group) scene.remove(weldRig.group); weldRig.group = new THREE.Group(); scene.add(weldRig.group); weldRig.pallet = null; weldRig.spares = [];
    state.weldSetup = { ...(n === undefined ? {} : { pallets: n }), palletGone: gone, hoses: {}, kept: [] }; weldRig.built = true; weldPalletsDraw(); FM.position.set(C.x, wsGroup.position.y + WS_F1, C.z); FM.rotation.set(0, C.rotY, 0); forkliftMast(FV, 0, 0); FM.updateMatrixWorld(true); };
  var stackY = () => weldSparesNow().map(o => o.getWorldPosition(new THREE.Vector3()).y - weldLocal(0, 0, 0).y).sort((a, b) => a - b).map(y => +y.toFixed(3));
  var bay = () => { const o = flOwnInBay(), T = flBayStage(); return o && { off: Math.hypot(o.position.x - S.x - T.x, o.position.z - S.z - T.z), y: o.position.y - wsGroup.position.y - WS_F1, ry: Math.abs(Math.sin(o.rotation.y - T.ry)), what: o.userData.rec.what, load: o.children.length - 8 }; };`;

describe('one stack of empty pallets for the forklift and the welding (BUG-180)', () => {
  let run;
  before(() => { run = loadReal().run; run(SETUP); });
  const J = async c => JSON.parse(await run(`(async () => { ${c} })()`));

  it('a new game has five on the stack, an old save the ones it counted; each stands on the one below', async () => {
    const r = await J(`fresh(); const a = stackY(); fresh(2); const b = stackY(); fresh(0); return JSON.stringify({ a, b, c: stackY().length });`);
    assert.deepEqual([r.a.length, r.b.length, r.c], [5, 2, 0]);
    r.a.forEach((y, i) => assert.ok(Math.abs(y - i * 0.143 * 1.6) < 0.002, `layer ${i} at ${y}`));
  });

  it('he takes the top one to bay 1 and it stands exactly where the run picks it up; a load goes on it, it goes, and comes back empty for the next', async () => {
    const r = await J(`fresh(5); look(); const out = { n0: all().length }; out.ready = await forkliftEmptyReady('machine parts', PD1); out.stack = stackY(); out.bay = bay(); const o = flOwnInBay();
      out.ok = await forkliftSupplyDelivery(PD1, 'machine parts', () => {}); const pd = northBuildingPD().find(q => q.key === PD1), w = northBuildingToWorld(pd.x, pd.z);
      out.there = flOwnAt(w.x, w.z) === o && o.userData.rec.pd === PD1 && o.children.length > 8; out.usedYet = flOwnUsedUp(o);
      workshopState().log.unshift({ key: pd.machine, at: Date.now() + 5, ok: true }); out.used = flOwnUsedUp(o);
      out.again = await forkliftEmptyReady('machine parts', PD1); out.same = flOwnInBay() === o; out.bay2 = bay(); out.stack2 = stackY().length; out.counts = [...counts]; out.recs = flOwnRecs().length; return JSON.stringify(out);`);
    assert.ok(r.ready && r.ok && r.again, JSON.stringify(r));
    assert.equal(r.stack.length, 4); assert.ok(r.bay.off < 0.01 && Math.abs(r.bay.y) < 0.002 && r.bay.ry < 0.01 && r.bay.load === 0, JSON.stringify(r.bay));
    assert.deepEqual([r.there, r.usedYet, r.used], [true, false, true]);
    assert.ok(r.same && r.bay2.load === 0 && r.bay2.what === 'an empty pallet' && r.stack2 === 4, JSON.stringify(r));
    assert.deepEqual(r.counts, [r.n0], 'never one more, never one less');
    assert.equal(r.recs, 1);
  });

  it('back onto the stack: on top, square on the one below, the count with it', async () => {
    const r = await J(`fresh(3); await forkliftEmptyReady('machine parts'); counts.clear(); look(); const n0 = all().length, o = flOwnInBay(); let at = null; const put = flStackPut; flStackPut = q => { const p = q.getWorldPosition(new THREE.Vector3()), K = flStackSpot(); at = [p.x - S.x - K.x, p.z - S.z - K.z, p.y - weldLocal(0, 0, 0).y]; put(q); };
      const ok = await flEmptyRun((site, v) => flEmptyPlan(site, v, o, true), 'x'); flStackPut = put; look(); return JSON.stringify({ ok, at, stack: stackY(), n0, counts: [...counts], recs: flOwnRecs().length, saved: state.weldSetup.pallets });`);
    assert.equal(r.ok, true);
    assert.ok(Math.hypot(r.at[0], r.at[1]) < 0.02 && Math.abs(r.at[2] - 2 * 0.22875) < 0.002, `set down off by ${r.at}`);
    assert.deepEqual([r.stack.length, r.saved, r.recs], [3, 3, 0]); assert.deepEqual(r.counts, [r.n0]);
  });

  it('both users one after the other: the parts runs leave one for the welding, bring one back when only that is left, and ask when none is out', async () => {
    const r = await J(`fresh(2); const n0 = all().length, out = {}; out.a = await forkliftEmptyReady('machine parts', PD1); await forkliftSupplyDelivery(PD1, 'machine parts', () => {}); out.left = stackY().length;
      out.none = await forkliftEmptyReady('machine parts', PD2); out.asked = asked.length; const pd = northBuildingPD().find(q => q.key === PD1); workshopState().log.unshift({ key: pd.machine, at: Date.now() + 5, ok: true }); out.back = await forkliftEmptyReady('machine parts', PD2); out.left2 = stackY().length;
      out.weld = await weldPalletReady(); out.left3 = stackY().length; out.build = Boolean(weldRig.pallet); look(); out.n = all().length; return JSON.stringify({ ...out, n0 });`);
    assert.deepEqual([r.a, r.left, r.none, r.asked], [true, 1, false, 1], JSON.stringify(r));
    assert.deepEqual([r.back, r.left2], [true, 1]);
    assert.deepEqual([r.weld, r.left3, r.build], [true, 0, true]);
    assert.equal(r.n, r.n0);
  });

  it('a reload: those that are out stand where they stood, with what was on them, once', async () => {
    const r = await J(`fresh(4); await forkliftEmptyReady('machine parts', PD1); await forkliftSupplyDelivery(PD1, 'machine parts', () => {}); await forkliftEmptyReady('nylon', PD2); const pos = () => flOwnPallets().map(o => [o.position.x, o.position.y, o.position.z, o.children.length].map(v => +v.toFixed(3)).join()).sort(), a = pos(), n = all().length;
      const saved = JSON.parse(JSON.stringify(state.workshop.ownPallets)); flOwnPallets().forEach(o => scene.remove(o)); flOwnDrawn.clear(); forkliftPartsPallet = null; state.workshop.ownPallets = saved; const k = flOwnRestore(), again = flOwnRestore();
      return JSON.stringify({ a, b: pos(), n, m: all().length, k, again, ready: await forkliftEmptyReady('nylon', PD2), stack: stackY().length });`);
    assert.deepEqual(r.b, r.a); assert.deepEqual([r.n, r.k, r.again], [r.m, 2, 0]); assert.deepEqual([r.ready, r.stack], [true, 2]);
  });

  it('the parts for a heavy piece of a build go on a pallet from the stack too', async () => {
    const r = await J(`fresh(5); const n0 = all().length, b = workshopAssemblyBay(1), p = { id: 'b1', bom: { name: 'Plane', subs: [{ forked: true, stepsDone: 1, steps: [1, 2] }] }, site: { x: b.x, z: b.z, inWorkshop: true, bay: 1 } }; state.buildProjects = [p];
      const ok = await forkliftCarryBuildParts(p, { name: 'Engine' }), o = flOwnPallets()[0]; const busy = flOwnUsedUp(o); p.bom.subs[0].stepsDone = 2; const used = flOwnUsedUp(o), again = await forkliftCarryBuildParts(p, { name: 'Wing' }); return JSON.stringify({ ok, n0, counts: [...counts], stack: stackY().length, busy, used, again, why: workshopTrip.forkliftPlan && workshopTrip.forkliftPlan.fail });`);
    assert.deepEqual([r.ok, r.again], [true, true], JSON.stringify(r)); assert.deepEqual([r.busy, r.used], [false, true]);
    assert.deepEqual(r.counts, [r.n0]);
  });

  it('a finished part brought down makes room before the next run, and stays his', async () => {
    const r = await J(`fresh(5); await forkliftEmptyReady('machine parts', PD1); await forkliftSupplyDelivery(PD1, 'machine parts', () => {}); const n0 = all().length, d = await forkliftNorthPartDown(PD1, 'steel frame'), part = flOwnInBay().userData.rec.part; const ok = await forkliftEmptyReady('nylon', PD2);
      return JSON.stringify({ d, part, ok, bay: bay(), store: state.workshop.pallets.filter(q => q.store).map(q => q.what), counts: [...counts], n0, n: all().length });`);
    assert.deepEqual([r.d, r.part, r.ok], [true, true, true], JSON.stringify(r)); assert.equal(r.bay.what, 'an empty pallet'); assert.deepEqual(r.store, ['steel frame']); assert.equal(r.n, r.n0); assert.deepEqual(r.counts, [r.n0]);
  });

  it('goods that stand in their crate go in that crate: off the racking, to the P/D, no pallet beside it and none off the stack', async () => {
    const r = await J(`fresh(5); const T = WORKSHOP_SUPPLIES.tiPowder.ask, what = poCrateLabel(T); state.belongings = [{ name: T, category: 'material' }]; state.workshop.kept = { [T.toLowerCase()]: 1 }; state.workshop.rack = [{ what, name: T, crate: true, at: 5 }, null]; flRackDraw(); look(); const n0 = all().length, c = flRackPallets[0];
      state.isPracticing = true; const ready = await forkliftEmptyReady(what, PD1), busy = state.isPracticing, inHangar = forkliftPlacedPallets[0] === c; state.isPracticing = false;
      const ok = await forkliftSupplyDelivery(PD1, what, null), pd = northBuildingPD().find(q => q.key === PD1), w = northBuildingToWorld(pd.x, pd.z), p = c.getWorldPosition(new THREE.Vector3());
      return JSON.stringify({ ready, busy, inHangar, ok, off: Math.hypot(p.x - w.x, p.z - w.z), stack: stackY().length, n0, counts: [...counts], recs: state.workshop.pallets.map(q => [q.what === what, q.crate, q.name === T, Boolean(q.store)]), rack: state.workshop.rack, obst: flStoredObstacles().length, src: flSourceNow, why: workshopTrip.forkliftPlan && workshopTrip.forkliftPlan.fail });`);
    assert.deepEqual([r.ready, r.busy, r.inHangar, r.ok], [true, true, true, true], JSON.stringify(r)); assert.ok(r.off < 0.4, `at the P/D: ${r.off}`);
    assert.equal(r.stack, 5); assert.deepEqual(r.counts, [r.n0]); assert.deepEqual(r.recs, [[true, true, true, false]]); assert.deepEqual([r.rack, r.obst, r.src], [[null, null], 0, null]);
  });

  it('with the stack low he brings a used one back by himself, all the way onto the stack; one still in use stays', async () => {
    const r = await J(`fresh(2); await forkliftEmptyReady('machine parts', PD1); await forkliftSupplyDelivery(PD1, 'machine parts', () => {}); const n0 = all().length, early = await flEmptyBack(), pd = northBuildingPD().find(q => q.key === PD1); workshopState().log.unshift({ key: pd.machine, at: Date.now() + 5, ok: true });
      const ok = await flEmptyBack(), more = flBackNext(); look(); return JSON.stringify({ early, ok, more, stack: stackY(), out: flOwnRecs().length, n0, n: all().length, busy: state.isPracticing });`);
    assert.deepEqual([r.early, r.ok, r.more, r.out, r.busy], [false, true, null, 0, false], JSON.stringify(r)); assert.equal(r.stack.length, 2); assert.equal(r.n, r.n0);
  });

  it('three tries for an empty one that fail: no pallet is made up, the card says so, and he tries again later', async () => {
    const r = await J(`fresh(3); const n0 = all().length, real = flEmptyPlan, out = { got: [], text: [] }; let tries = 0; flEmptyPlan = async () => { tries++; return { fail: 'parking bay 1 is not clear' }; };
      for (let i = 0; i < 5; i++) { out.got.push(await forkliftEmptyReady('machine parts', PD1)); out.text.push(flFetchText()); } out.tries = tries; out.holds = Boolean(flFetchHolds('shop')); out.n = all().length; out.fetch = await (async () => { const f = forkliftSupplyDelivery; forkliftSupplyDelivery = async () => { out.ran = true; return true; }; try { return await forkliftCarryBuildParts({ id: 'b', bom: { name: 'Plane', subs: [] }, site: {} }, { name: 'Engine' }); } finally { forkliftSupplyDelivery = f; } })();
      flFetch.shop.until = 0; flEmptyPlan = real; out.later = await forkliftEmptyReady('machine parts', PD1); out.after = flFetchText(); flFetch.shop.rests = 2; flFetch.shop.fails = 1; out.hand = flFetchHolds('shop'); return JSON.stringify({ ...out, n0 });`);
    assert.deepEqual(r.got, [false, false, false, false, false]); assert.equal(r.tries, 3, 'then he leaves it for a while');
    assert.match(r.text[0], /^an empty pallet for the forklift \(parking bay 1 is not clear; he tries again\)$/); assert.match(r.text[2], /tried 3 times, again in about 5 minutes/);
    assert.deepEqual([r.n, r.fetch, r.holds], [r.n0, false, true]); assert.equal(r.later, true); assert.equal(r.after, null);
    assert.equal(r.hand, null, 'a build does not wait for ever: after two rests its parts go by hand');
  });
});
