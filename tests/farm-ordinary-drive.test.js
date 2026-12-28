'use strict';
// An ordinary drive of a farm tractor (js/vehicles.js driveVehicle): through the farm's gate with its tool's own length and width (BUG-610), inside the farm by
// the farm's own way, and another way where the first search gets no further (BUG-611); a tool wider than the gate stays (BUG-612). And the Machine Park's
// excavator beside the line on which the long trucks back into the garage hall (BUG-609).
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const FARM = `state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 }; Object.assign(state.farm.land, { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 });`;
const box = (z, hw, x = 0, hl = 2) => ({ x, z, ux: 1, uz: 0, hl, hw, bits: 1 });

it('with the plough on, the middle of its whole width goes down the middle of the gate, and it stops with the plough clear of the posts', () => {
  const r = JSON.parse(loadBundle().run(`(() => { ${FARM} const B = ${JSON.stringify([box(0, 1.99), box(3.73, 0.48, -11.16, 0.28)])}; B.size = { len: 15.63, half: 4.21, cx: -3.62 }; vsPlanBoxes = () => B; vsPoseHits = () => 0; vsLookAt = () => {};
    const me = { v: { id: 't' }, kind: 'farmtractor', len: 7.87, half: 1.99, cx: 0.26, turnR: 4.88 }; drvRiding = () => me; state.riding = 't'; const G = farmGatePoint(); state.botPos = { x: G.x - 17, z: G.z - 3 }; state.botRotY = 1.59;
    const w = farmGateWay(me.v, 'in'), e = w[w.length - 1]; return JSON.stringify({ body: farmGateBody(me.v, me), e: { x: e.x - G.x, z: e.z - G.z } }); })()`));
  assert.ok(Math.abs(r.body.side - 1.11) < 0.02 && Math.abs(r.body.tail - 11.43) < 0.02, JSON.stringify(r));
  assert.ok(Math.abs(r.e.z + r.body.side) < 0.02, 'its right side reaches further, so it drives left of the middle: ' + JSON.stringify(r));
  assert.ok(r.e.x - r.body.tail > 2.9, 'its tail is through: ' + JSON.stringify(r));
});
it('a tool wider than the gate does not leave the farm, and he says why; the plough does, and with nothing on he goes', () => {
  const r = JSON.parse(loadBundle().run(`(() => { ${FARM} let W = 4.16, L = 10; vsPlanBoxes = () => Object.assign([{ x: 0, z: 0, ux: 1, uz: 0, hl: 2, hw: W, bits: 1 }], { size: { len: L, half: W, cx: -1 } }); renderAllUI = () => {}; farmToolOn = id => (state.farm.hitch && state.farm.hitch.vid === id) || state.farm.headerOn ? {} : null;
    const v = { id: 't', x: 360, z: -60 }, out = { x: 100, z: -22 }, r = {}; state.speechBubble = ''; state.farm.hitch = { vid: 't', impl: 'tedder' };
    r.tedder = farmTooWide(v, out); r.said = state.speechBubble; r.inside = farmTooWide(v, { x: 380, z: -70 }); r.back = farmTooWide({ ...v, x: 100, z: -22 }, { x: 360, z: -60 }); W = 3.1; r.plough = farmTooWide(v, out); L = 33; r.sprayer = farmTooWide(v, out); r.long = state.speechBubble; L = 10; W = 4.16; state.farm.hitch = null; r.bare = farmTooWide(v, out); state.farm.headerOn = true; r.header = farmTooWide(v, out); r.saidToo = state.speechBubble; return JSON.stringify(r); })()`));
  assert.deepEqual([r.tedder, r.inside, r.back, r.plough, r.bare], [true, false, false, false, false]);
  assert.match(r.said, /wider than the farm's gate/); assert.ok(r.sprayer && /too long to turn out of the farm's gate/.test(r.long), r.long); assert.ok(r.header && /header is wider/.test(r.saidToo), r.saidToo);
});
it('where a search gets no further the place is shut and another way looked for; what helped is kept, and with none the whole search runs as before', async () => {
  const r = JSON.parse(await loadBundle().run(`(async () => { ${FARM} state.vehicles = [{ id: 't', kind: 'farmcompact', x: 330, z: -22 }]; state.riding = 't'; const asks = []; let opens = 1;
    farmToolRouteBy = async (me, to, near, face, shut, stall) => { asks.push([shut.length, stall]); farmToolRoute.why = { seen: stall, at: { x: 340 - 30 * shut.length, z: -91 } }; return shut.length >= opens ? ['way'] : false; };
    const a = await farmToolRoute({}, { x: 339, z: -162 }, 1), first = asks.splice(0), b = await farmToolRoute({}, { x: 339, z: -162 }, 1), again = asks.splice(0);
    farmRouteShut.key = ''; opens = 99; const c = await farmToolRoute({}, { x: 339, z: -162 }, 1); return JSON.stringify({ a, first, b, again, c, none: asks, kept: farmRouteShut.at.length, most: FARM_ROUTE.most, stall: FARM_ROUTE.stall }); })()`));
  assert.deepEqual([r.a, r.first, r.b, r.again], [['way'], [[0, r.stall], [1, r.stall]], ['way'], [[1, r.stall]]]);
  assert.equal(r.c, false); assert.deepEqual(r.none[r.none.length - 1], [0, r.most]); assert.equal(r.kept, 0);
});
it('the excavator in the Machine Park leaves the long trucks their line into the garage hall', () => {
  const r = JSON.parse(loadBundle().run(`JSON.stringify({ x: MACHINE_PARK_OWN.excavator, bay: garageHallBays().find(b => b.key === 'g2').x, ex: PARK_ROOM.excavator[1] / 2, long: Math.max(PARK_ROOM.mixer[1], 5.16) / 2 })`));
  assert.ok(r.bay - r.long - (r.x + r.ex) > 0.3, JSON.stringify(r));   // (at 81.4 it was -0.2, and there was no way in)
});
it('a vehicle part whose shape nobody has measured yet is measured when its shadow is asked for, no error (BUG-619)', () => {
  const r = JSON.parse(loadBundle().run(`(() => { let n = 0; const g = { boundingSphere: null, computeBoundingSphere() { n++; this.boundingSphere = { radius: 2 }; } }, o = { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, geometry: g };
    return JSON.stringify([vehicleShadowNear(o), vehicleShadowNear(o), n <= 1]); })()`));
  assert.deepEqual(r, [true, true, true]);
});
