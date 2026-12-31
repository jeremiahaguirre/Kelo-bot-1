'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

// Stop on the first action at the destination. A declined route must never
// reach it, while a successful trip must still start the activity.
async function checkArrival(id, arrived) {
  const hit = new Error('destination action');
  const action = () => { throw hit; };
  const visits = [];
  laGoTo = async target => { visits.push(target); return arrived; };
  walletCanAfford = laPenthouseOwned = () => true;
  laWalkLocal = laShowRoomOf = laFacePier = laBeachEdge = laTowerSays = laDiscoverHere = action;
  laShopToLocal = () => ({ x: 0, z: 0 });
  laGarmentSlotFor = () => ({});   // (a bike on the rental rack, js/lashops.js)
  const W = {
    wheel: { c: { x: 0, z: 0 } }, arcade: {}, stalls: [{ price: 5 }],
    pierStalls: { pierPretzels: {}, pierLemonade: {}, pierTackle: {} },
    shops: { iceCream: { catalog: [{ price: 4 }] }, bikeRental: { rackStock: { ready: true } } },
    places: { [id]: { name: id, door: { z: 1 } } },
    penthouse: { lift: { lamp: {} } }, skyLift: { lamp: {} }, skyLounge: { m: { binos: [], seats: [] } },
    cafe: { counter: {}, order: {} }, bank: { atm: {} }, park: { pc: {}, lot: {} }
  };
  const run = {
    wheel: laRideWheel, arcade: laPlayArcade, foodStalls: laSnack, pierPretzels: laPierPretzels,
    pierLemonade: laPierLemonade, pierTackle: laPierTackle, iceCream: laEatIceCream,
    bikeRental: laRentBike, beach: laGoSurfing, penthouse: laVisitPenthouse,
    skyLounge: laVisitSkyLounge, cafe: laCoffee, bank: laAtm, park: laParkVisit,
    landmark: LA_ACTIVITIES.find(a => a.key === 'stroll').run
  }[id];
  try { await run(W); }
  catch (e) {
    if (e !== hit) throw e;
    return [visits.join(','), true];
  }
  return [visits.join(','), false];
}

for (const id of ['wheel','arcade','foodStalls','pierPretzels','pierLemonade','pierTackle',
  'iceCream','bikeRental','beach','penthouse','skyLounge','cafe','bank','park','landmark']) {
  test('requires successful arrival before starting ' + id, async () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `
      var state = {}, LA_BUILDERS = [], LA_CURB = 0.15, laTrip = {}, indoorTrip = {};
      function laOnReady() {}
      function laSheet(x,z) { return { x, z }; }
      function laShopToLocal() {}
      function laPenthouseOwned() {}
      function laShowRoomOf() {}
      function walletCanAfford() {}
      function laSurferNo() { return ''; }   // (js/lasurfer.js: a sea to go out on)
      async function laPhStands() { return true; }   // (js/lapenthouserooms.js: its rooms are built)
    `);
    for (const file of ['lalife','lacoast','ladowntown']) loadScript(ctx, 'js/' + file + '.js');
    for (const ok of [true, false]) {
      const result = await runInCtx(ctx, `(${checkArrival})('${id}', ${ok})`);
      assert.deepEqual(Array.from(result), [id, ok]);
    }
  });
}

test('shared shop activity starts shopping only at the door', async () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, 'var LA_ACTIVITIES = [], LA_BUILDERS = []; function laOnReady() {}');
  loadScript(ctx, 'js/lashops.js');
  const result = await runInCtx(ctx, `(async () => {
    const visits = [];
    laShopActivity('motors');
    const shop = LA_ACTIVITIES.find(a => a.key === 'shop:motors');
    laShopVisit = async id => visits.push(id);
    laGoTo = async () => false;
    await shop.run({});
    const blocked = visits.length;
    laGoTo = async () => true;
    await shop.run({});
    return [blocked, ...visits];
  })()`);
  assert.deepEqual(Array.from(result), [0, 'motors']);
});
