'use strict';
// The farm on flat meadow (Jeremiah, 2026-12-23: "The whole farm should be on flat meadow", BUG-265): his survey takes the
// east meadows and refuses the mountain, the ground inside the fence is dead level, the lane climbs from the plants' pad
// without a step and no steeper than 1 in 7.5, and a farm saved there at the old level 2.9 stands on the same flat ground.
// Measured on the game's own ground (the whole bundle in node).
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const LAND = 'cleared: 1, graded: 1, drained: 0, fenced: 1, lane: 1, stones: 1';
const farm = (id, y, land = LAND) => `state.farm = farmDefaultState(); { const c = FARM_SITE_CANDIDATES.find(s => s.id === '${id}'); state.farm.site = null; state.farm.site = { ...c, y: ${y === null ? 'farmSurveySite(c).y' : y} }; Object.assign(state.farm.land, { ${land} }); }`;

it('the survey takes the meadows and refuses the mountain, for its climb', () => {
  const r = J('state.farm = farmDefaultState(); return FARM_SITE_CANDIDATES.map(farmSurveySite);');
  const east = r.find(s => s.id === 'east'), west = r.find(s => s.id === 'west');
  assert.deepEqual(east.problems, []);
  assert.ok(east.y > 0.5 && east.y < 2, `the meadows' own level: ${east.y}`);
  assert.ok(west.problems.some(p => /climb/.test(p)), `the mountain: ${west.problems}`);
});

for (const [name, y] of [['a new farm', null], ['a farm saved at the old level', 2.9]]) it(`${name}: dead level inside the fence, a lane without a step`, () => {
  const r = J(`${farm('east', y)} const S = farmSite(), G = getAnalyticalGroundHeight; let a = 1e9, b = -1e9, steep = 0;
    for (let x = S.minX; x <= S.maxX; x += 5) for (let z = S.minZ; z <= S.maxZ; z += 5) { const h = G(x, z); a = Math.min(a, h); b = Math.max(b, h); }
    for (let z = -28; z <= -18; z += 2) for (let x = 296; x < 326; x += 0.5) steep = Math.max(steep, Math.abs(G(x + 0.5, z) - G(x, z)) / 0.5);
    return { a, b, steep, foot: G(303, -23), level: farmSiteY() };`);
  assert.ok(r.b - r.a < 0.001, `${((r.b - r.a) / 1.6 * 100).toFixed(1)} cm of difference inside the fence`);
  assert.ok(Math.abs(r.a - r.level) < 0.001, `at the farm's level (${r.a}, ${r.level})`);
  assert.ok(Math.abs(r.foot - 0.05) < 0.02, `the plants' pad stays where it is (${r.foot})`);
  assert.ok(r.steep < 1 / 7.5, `the lane's steepest is 1 in ${(1 / r.steep).toFixed(1)}`);
});

it('a vehicle he left on the meadow is taken home before the land is worked; the machine that works it is not', () => {
  const r = J(`${farm('east', null, 'cleared: 0, graded: 0, drained: 0, fenced: 0, lane: 0, stones: 0')}
    state.belongings.push({ name: 'A pickup truck', category: 'vehicle' }, { name: 'A crawler bulldozer with a six-way blade', category: 'vehicle' });
    const at = (name, x, z) => { registerVehicle(name); const v = state.vehicles.find(q => q.name === name); v.x = x; v.z = z; return v; };
    const dozer = at('A crawler bulldozer with a six-way blade', 420, -100), a = farmStrayVehicle(), p = at('A pickup truck', 400, -60), b = farmStrayVehicle(); p.x = 40; const c = farmStrayVehicle();
    return { a: a && a.name, b: b && b.name, c: c && c.name, dozer: rwGearOwned('dozer') === dozer };`);
  assert.deepEqual(r, { a: null, b: 'A pickup truck', c: null, dozer: true });
});
