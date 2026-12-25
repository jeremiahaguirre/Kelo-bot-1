'use strict';
// Farm join #3: the squeeze by the dryer, buildings nobody is near, and his hands while he cooks
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const farm = `state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east'), y: 1.3 };`;
it('a way as narrow as the tractor is taken only where the way round is far longer', async () => {
  // two rooms side by side: through the squeeze (three squares of it) 8 squares, round it 24. At 5 a square the guide led through (js/farmshunt.js farmGuide)
  const r = JSON.parse(await loadBundle().run(`(async () => { state.riding = 'v'; const C = 9, R = 12, wall = [], wide = new Uint8Array(C * R); for (let r = 0; r < 10; r++) wall.push(r * C + 4); const gap = 4; wide[gap] = 2; for (const i of wall) if (i !== gap) wide[i] = 3;
    const to = async tight => { FARM_ROUTE.tight = tight; farmDriveWay = () => ({ G: { cols: C, rows: R, cell: 1, blocked: new Uint8Array(C * R) }, D: { wide }, goal: 8, cost: j => (wide[j] < 2 ? 1 : 0), crop: () => false, at: () => 0, mid: () => null }); return (await farmGuide({}, {})).far[0]; }, now = FARM_ROUTE.tight; const got = [await to(5), await to(now)]; return JSON.stringify({ now, got }); })()`));
  assert.ok(r.now >= 12, 'tight ' + r.now); assert.ok(r.got[0] < 13, 'through it ' + r.got[0]); assert.ok(r.got[1] > 18, 'round it ' + r.got[1]);
});
it('a building he and the camera are far from is looked after in every sixth picture, one with something moving or somebody by it in every one', () => {
  const r = JSON.parse(loadBundle().run(`(() => { ${farm} state.riding = null; const b = farmBuildingRect('coop'), n = (d, moving, eye = d) => { const C = { t: 1 }; state.botPos = { x: b.x + b.hw + d, z: b.z }; camera = { position: { x: b.x + b.hw + eye, y: 3, z: b.z } }; let k = 0; for (let i = 0; i < 60; i++) if (!farmFar('coop', C, moving)) k++; return k; };
    return JSON.stringify([n(60, false), n(60, true), n(2, false), n(60, false, 4), farmFar('coop', {}, false)]); })()`));
  assert.deepEqual(r, [10, 60, 60, 60, false]);
});
it('the floor of each farm building is found from that building alone', () => {
  const r = JSON.parse(loadBundle().run(`(() => { ${farm} state.farm.buildings.farmhouse = { stage: 'done' }; const asked = []; farmFloorOf = (k => (key, x, z) => { asked.push(key); return key === k ? 7 : null; })('hayshed'); const h = farmBuildingRect('hayshed'), at = farmPorchFloorAt(h.x, h.z), far = farmPorchFloorAt(farmSite().minX + 1, farmSite().maxZ - 1); return JSON.stringify({ at, far, asked }); })()`));
  assert.equal(r.at, 7); assert.equal(r.far, null); assert.ok(r.asked.length <= 2 && r.asked.includes('hayshed'), r.asked.join());
});
it('at his stove one hand is on the pan and one on the spoon, all the while, and the spoon is put away after', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/pastimes.js'), 'utf8'), house = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/farmhouselife.js'), 'utf8');
  const stir = src.slice(src.indexOf('function stoveStir()'), src.indexOf('async function cookAMeal')); assert.match(stir, /held: true/); assert.match(stir, /l: .*r: /); assert.match(stir, /spoon\.visible = false/);
  assert.match(src, /if \(u\.cooking\) stoveStirEnd\(\)/); assert.match(house, /setKeloReach\(stir, 10 \* 60000, \{ held: true \}\)/); assert.match(house, /setKeloReach\(hold, 10 \* 60000, \{ held: true \}\)/);
});
