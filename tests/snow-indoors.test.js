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
  // (not the ones with a road, a bay or an apron behind them)
  assert.deepEqual(r.open.filter(k => !/^(workshop|north|garageHall)/.test(k)), []);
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

// BUG-187: he sank 28 to 33 cm into the VS-3 bay's floor and into every road, yard and apron: they are drawn bare in winter
test('no snow to sink into in the bay behind the north building, nor on concrete, the yard and the roads outside the streets', () => {
  const r = J(`const N = NORTH_BUILDING, Y = N.bay, D = N.doors.bay, bad = [], ask = (k, x, z) => { const p = { x, z }; if (inSnow(p) || snowSink(p) || snowWalkFactor(p) !== 1) bad.push([k, x, z]); };
    for (let x = Y.x0 + 0.1; x < Y.x1; x += 0.7) for (let z = Y.z0 + 0.1; z < Y.z1; z += 0.7) ask('bay', N.x + x, N.z + z);
    for (let z = Y.z1 - 1.5; z < Y.z1 + 1.5; z += 0.1) ask('bay door', N.x + D.x, N.z + z);       // (its threshold)
    for (let z = N.z + N.d / 2 - 1; z < N.z + N.d / 2; z += 0.1) ask('south door', N.x + N.doors.south.x, z);
    const A = N.dockApron, F = FUEL_DEPOT, V = VEHICLE_YARD, G = GARAGE_HALL, H = NORTH_HANGAR;
    ask('dock apron', (A.minX + A.maxX) / 2, (A.minZ + A.maxZ) / 2); ask('depot', F.pumps.diesel.x, F.pumps.diesel.z - 2);
    ask('yard', (V.minX + V.maxX) / 2, (V.minZ + V.maxZ) / 2); ask('helipad', SITE.helipad.x, SITE.helipad.z);
    ask('hall apron', G.x, G.z + G.d / 2 + 3); ask('hangar apron', H.x, H.z - H.d / 2 - 3);
    ask('crate pad', SITE.poCratePad.x, SITE.poCratePad.z); ask('storehouse door', STOREHOUSE.x, STOREHOUSE.z + STOREHOUSE.d / 2 + 0.7);
    const L = WORKSHOP_LAND; ask('workshop apron', (L.apron.minX + L.apron.maxX) / 2, -3); ask('forklift road', 40, -30);
    const was = roadSurfaceTopAt; roadSurfaceTopAt = (x, z) => (x === 5 && z === -60 ? 1 : null);
    const road = [inSnow({ x: 5, z: -60 }), inSnow({ x: 6, z: -60 })]; roadSurfaceTopAt = was;
    return { bad, road };`);
  assert.deepEqual(r, { bad: [], road: [false, true] });
});

test('a street has 6 cm of snow on it: slower, but his feet are on the road and he is not stuck; the open ground is deep', () => {
  const r = J(`const s = { x: 0, z: MAIN_STREET.z }, g = { x: 6, z: -60 }; return [snowOnStreet(s.x, s.z), snowSink(s), snowWalkFactor(s), inDeepSnow(s), snowSink(g), snowWalkFactor(g)];`);
  assert.deepEqual(r, [true, 0, 0.8, false, 0.45, 0.28]);
});

test('past the home map (the quarry, the plants, the farm) his feet go into the drawn snow and print it, and no walk there is slower or longer', () => {
  const r = J(`const was = SEASON_SNOW.value; SEASON_SNOW.value = 1; const find = (x0, x1, z0, z1) => { for (let x = x0; x < x1; x += 3) for (let z = z0; z < z1; z += 3) if (snowFar({ x, z })) return { x, z }; return null; };
    const west = find(-200, -130, -140, -20), east = find(150, 260, -140, -20), at = p => p && [snowDepthFor(p), snowWalkFactor(p), inSnow(p), inDeepSnow(p), snowLies(p), groundKindAt(p.x, p.z)];
    const out = { west: at(west), east: at(east), home: snowFar({ x: 6, z: -60 }), lake: snowFar({ x: 200, z: 35 }), la: snowFar({ x: 11721, z: 0 }) };
    const road = roadSurfaceTopAt; roadSurfaceTopAt = () => 1; out.road = snowFar(west); roadSurfaceTopAt = road; SEASON_SNOW.value = 0; out.summer = snowFar(west); SEASON_SNOW.value = was; return out;`);
  assert.deepEqual(r, { west: [0.45, 1, false, false, false, 'snow'], east: [0.45, 1, false, false, false, 'snow'], home: false, lake: false, la: false, road: false, summer: false });
});

test('it snows into no part of the north building, its bay too (BUG-207)', () => {
  const r = J(`const N = NORTH_BUILDING, Y = N.bay, B = matterDryBoxes(), bad = [];
    for (let x = Y.x0 + 0.5; x < Y.x1; x += 1) for (let z = Y.z0 + 0.5; z < Y.z1; z += 1) { const X = N.x + x, Z = N.z + z; if (!B.some(b => X > b[0] && X < b[1] && Z > b[2] && Z < b[3] && 6 < b[4])) bad.push([x, z]); }
    return bad;`);
  assert.deepEqual(r, []);
});

test('on an ordinary walk he stands on the floor of the halls, not on the ground under it (BUG-209)', () => {
  const r = J(`const N = NORTH_BUILDING, H = NORTH_HANGAR, G = GARAGE_HALL, f = (x, z) => hallFloorAt(x, z);
    return [f(H.x, H.z), f(G.x, G.z), f(N.x, N.z), f(N.x + 4, N.z - 28), f(H.x, H.z - H.d / 2 - 1), f(0, 0)];`);
  assert.deepEqual(r, [0.17, 0.17, 0.17, 0.17, null, null].map(v => v === null ? null : r[0]));
  assert.ok(Math.abs(r[0] - 0.17) < 1e-9);
});
