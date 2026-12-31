// Where he cannot get to a pin he drives his own vehicle aside first, else he waits and puts the job off: never a pin by itself (BUG-770)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { loadBundle } = require('./bundle-sandbox');
const run = (setup, patient) => loadBundle().run(`(async () => { let T = 0; const log = []; Date.now = () => T; keloTween = async ms => { T += ms; }; fuelStepOff = async () => {}; farmSay = t => { log.push(t); };
  state.vehicles = [{ id: 't', kind: 'farmtractor', x: 0, z: 0 }, { id: 'p', kind: 'pickup', x: 3, z: 3, rotY: 0 }]; vehicleMeshes.t = {}; vehicleMeshes.p = {}; farmImplMeshes.plough = { position: { x: -4, z: 0 } }; farmImplParked = () => []; let tries = 0;
  const H = { vid: 't', key: 'plough', step: 'Pinning the right arm', missed: [] }; ${setup}
  const ok = await farmHandGo(H, { x: 3, z: 1.5 }, go, ${patient}); return JSON.stringify({ ok, tries, T, log, missed: H.missed, aside: H.aside || 0, x: state.vehicles[1].x }); })()`).then(JSON.parse);
test('his pickup by the pin: driven aside, then he goes there', async () => {
  const r = await run(`smMakeWay = async near => { state.vehicles[1].x = 40; return !near().length; }; const go = async () => { tries++; return true; };`, false);
  assert.deepEqual([r.ok, r.tries, r.aside, r.x, r.missed.length], [true, 1, 1, 40, 0]);
});
test('nothing of his in the way and no way there: he waits, tries again and puts it off', async () => {
  const r = await run(`state.vehicles.pop(); state.vehicles.push({ id: 'q', kind: 'pickup', x: 90, z: 90 }); smMakeWay = async () => false; const go = async () => { tries++; return false; };`, false);
  assert.equal(r.ok, false); assert.equal(r.tries, 9); assert.deepEqual(r.missed, ['Pinning the right arm']); assert.ok(r.T < 400000);
});
test('undoing it he waits as long as it takes', async () => {
  const r = await run(`state.vehicles.pop(); smMakeWay = async () => false; state.vehicles.push({ id: 'q', kind: 'pickup', x: 90, z: 90 }); const go = async () => ++tries > 60;`, true); assert.deepEqual([r.ok, r.tries], [true, 61]);
});
test('no pin, link, hose or stand moves but in his hand', () => {
  const js = fs.readFileSync(path.join(__dirname, '../js/farmhitch.js'), 'utf8'), f = js.slice(js.indexOf('async function farmByHand'), js.indexOf('let farmHandLast'));
  for (const w of f.match(/H\.J(\.\w+|\[s\]) = /g)) assert.ok(f.split(w)[0].endsWith('=> { '), w); assert.ok(!/missed|if \(!ok\)/.test(f.slice(f.indexOf('const move'), f.indexOf('const to'))));
});
