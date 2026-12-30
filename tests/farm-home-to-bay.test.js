'use strict';
// After a practice the grain truck stood 66 degrees askew before its bay, there "near enough", and shut the mill's place to the feed mixer: the cows got no feed.
// js/farmland.js farmBayTurn, js/vehicles.js returnVehicleHome, js/skills.js: home to the bay facing as it stands there
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const SET = `state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0] }; const V = (kind, name) => ({ id: 'q', kind, name, x: 440, z: -57, rotY: 1 }), bay = farmBay('graintruck'), G = V('graintruck', 'A tandem-axle grain truck with a 20 ft box and roll tarp');`;
const ask = body => { const { run } = loadBundle(); return Promise.resolve(run(`(async () => { ${SET} ${body} })()`)).then(r => JSON.parse(JSON.stringify(r))); };
describe('home to its bay on the farm', () => {
  it('a farm tractor and the grain truck have a way to face there; nowhere else, and no other machine', async () => {
    const r = await ask(`const at = { x: bay[0], z: bay[1] }, t = farmBay('farmtractor'); return [farmBayTurn(G, at), farmBayTurn(V('farmtractor'), { x: t[0], z: t[1] }), farmBayTurn(G, { x: bay[0] + 3, z: bay[1] }), farmBayTurn(V('pickup'), at), farmBayTurn(G, null)];`);
    assert.deepEqual(r, [0, 0, null, null, null]);
  });
  it('brought home by himself it is told that way', async () => {
    const r = await ask(`let got = null; homeBayFor = () => ({ x: bay[0], z: bay[1], rotY: bay[2] }); keloIsFree = () => true; readyToOperate = () => true; canDriveWay = async () => true; renderVehicles3D = () => {}; tripLoadOf = () => null; driveVehicle = async (v, to, l, o) => { got = o; return false; };
      vehicleTypeFor = () => ({ kind: 'graintruck', mode: 'land' }); state.riding = null; await returnVehicleHome(G); return got;`);
    assert.deepEqual(r, { rotY: 0 });
  });
  it('into the bay by the farm\'s own way in, the truck too; a drive elsewhere of the truck stays the valley\'s', async () => {
    const r = await ask(`const calls = []; farmInSite = () => true; farmBayIn = async (v, b) => { calls.push(['in', b[2]]); return true; }; farmDrive = async () => { calls.push(['drive']); return true; }; farmToolOn = () => false; state.riding = 'q'; state.botPos = { x: 440, z: -57 };
      await farmYardLeg(G, { x: bay[0], z: bay[1] }, 0); await farmYardLeg(G, { x: 400, z: -100 }, 0); await farmYardLeg(G, { x: bay[0], z: bay[1] }); return calls;`);
    assert.deepEqual(r, [['in', 0]]);
  });
});
