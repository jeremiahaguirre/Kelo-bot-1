'use strict';
// BUG-97: in winter there was "snow" on the floor inside every building but the Workshop: he walked at 0.28 speed in his
// own house, 28 cm deep in the floor, and could get "Stuck in deep snow!" (js/seasons.js inSnow).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
run("currentSeason = () => 'Winter'; state.toolInventory = []; state.riding = null;");
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));

test('no snow on the floor of any building: normal pace, nothing to sink into', () => {
  const r = J(`const T = TOWN_BUILDINGS, B = { house: HOUSE, storehouse: STOREHOUSE, museum: MUSEUM, cafe: T.cafe, netnode: T.cyber, post_office: T.post_office,
      workshop: WORKSHOP_SITE, workshopHangar: WORKSHOP_HANGAR, north: NORTH_BUILDING, northHangar: NORTH_HANGAR, garageHall: GARAGE_HALL };
    const bad = [], open = [];
    for (const k in B) {
      const b = B[k];
      for (const fx of [-0.46, -0.2, 0, 0.2, 0.46]) for (const fz of [-0.46, 0, 0.46]) {
        const p = { x: b.x + b.w * fx, z: b.z + b.d * fz };
        if (inSnow(p) || snowWalkFactor(p) !== 1 || snowSink(p) !== 0) bad.push([k, fx, fz]);
      }
      if (!inSnow({ x: b.x, z: b.z - b.d / 2 - 1.5 })) open.push(k);
    }
    return { bad, open };`);
  assert.deepEqual(r.bad, []);
  // (and outside, behind it, the snow lies as before)
  assert.deepEqual(r.open.filter(k => !/^workshop/.test(k)), []);
});

test('his porch is dry, the street in front of it is not', () => {
  assert.deepEqual(J('return [inSnow({ x: HOUSE.x, z: HOUSE.z + HOUSE.d / 2 + 1 }), inSnow({ x: HOUSE.x, z: HOUSE.z + HOUSE.d / 2 + 3 })];'), [false, true]);
});

test('a farm building keeps the snow out from the day its roof is on', () => {
  const r = J(`const U = FARM_U, out = [], was = state.farm; const B = FARM_BUILDINGS.barn;
    for (const id of ['east', 'west']) {
      const site = { id, minX: 100, maxX: 100 + 125 * U, minZ: -200, maxZ: -200 + 100 * U };
      const p = { x: id === 'west' ? site.maxX - B.at[0] * U : site.minX + B.at[0] * U, z: site.maxZ - B.at[1] * U };
      for (const b of [{ stage: 'walls', prog: 1 }, { stage: 'roof', prog: 0.5 }, { stage: 'roof', prog: 1 }, { stage: 'done' }]) { state.farm = { site, land: {}, buildings: { barn: b } }; out.push(snowUnderRoof(p)); }
    }
    state.farm = was; return out;`);
  assert.deepEqual(r, [false, false, true, true, false, false, true, true]);
});

test('js/matterstate.js, when it is there, is asked too; a snowmobile in a hall still counts as on snowy ground', () => {
  const r = J(`const p = { x: HOUSE.x, z: HOUSE.z - HOUSE.d / 2 - 1.5 }, a = inSnow(p), had = typeof matterUnderRoof === 'function' ? matterUnderRoof : null;
    matterUnderRoof = () => true; const b = inSnow(p); matterUnderRoof = had;
    return [a, b, snowLies({ x: GARAGE_HALL.x, z: GARAGE_HALL.z })];`);
  assert.deepEqual(r, [true, false, true]);
});
