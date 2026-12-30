'use strict';
// BUG-708: what he lets go of on the way he stops for and sets down; his own things lie there until he fetches them, and nothing shrinks away in
// his hands but where there is no ground to set it on (and that is counted).
const test = require('node:test'), assert = require('node:assert'), { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, setTimeout, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
const run = c => runInCtx(ctx, c);
run(`var carriedObject = null, carriedUntil = 0, scene = new THREE.Scene(), keloGroup = new THREE.Group(), keloLeftHand = new THREE.Group(), keloRightHand = new THREE.Group(), perfEvery = () => {}, sleep = async () => {};
  var smoothstep = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, keloPalmLocal = (h, o) => o.set(0, 1, 0.3), pushToolKey = () => null, storeCopiesToPutBack = () => [];
  scene.add(keloGroup);`);
loadScript(ctx, 'js/jobtools.js'); loadScript(ctx, 'js/kelo-handoff.js');
run(`function thing(n) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial())); g.userData.itemName = n; keloGroup.add(g); return g; }
  function letGo(n, opts) { keloHand.down = keloHand.up = null; keloHand.stows.length = 0; jobLaid.length = 0; keloHand.ghosts.length = 0; const o = thing(n); keloHandoffSwap(o, null, opts || null); const down = Boolean(keloHand.down), gone = keloHand.stows.length; if (down) keloHandoffFinishDown(keloHand.down, true); return JSON.stringify({ down, gone, lies: jobLaid.map(l => l.name), shrunk: keloHand.shrunk || 0 }); }
  state.unstoredItems = ['A hand saw']; state.riding = null; state.isSleeping = false; state.microPose = 'normal'; state.currentLocKey = 'custom'; var indoorTrip = { active: false, path: null, pose: null };`);
const letGo = (n, o) => JSON.parse(run(`letGo(${JSON.stringify(n)}, ${JSON.stringify(o || null)})`));

test('on the way he sets it down, and his own thing lies there until he fetches it', () => {
  run('state.isWalking = true;');
  assert.deepEqual(letGo('A hand saw'), { down: true, gone: 0, lies: ['A hand saw'], shrunk: 0 });
  assert.deepEqual(letGo('a sheet of paper'), { down: true, gone: 0, lies: [], shrunk: 0 });
});
test('eaten or pocketed it goes; riding there is nowhere to set it down, and that is counted', () => {
  assert.deepEqual(letGo('A hand saw', { stow: true }), { down: false, gone: 1, lies: [], shrunk: 0 });
  run('state.isWalking = false; state.riding = { type: "bike" };');
  assert.deepEqual(letGo('A hand saw'), { down: false, gone: 1, lies: [], shrunk: 1 });
  run('state.riding = null;');
});
test('indoors on his way through a room it is as before', () => {
  run('state.isWalking = true; indoorTrip.active = true; indoorTrip.path = [{}];');
  assert.equal(letGo('A hand saw').down, false);
  run('indoorTrip.active = false; indoorTrip.path = null; state.isWalking = false;');
});
test('a letter in his hand goes into his pocket before he fetches what lies there; his own thing stays in his hands', () => {
  run(`state.unstoredItems = ['A hand saw', 'A desk lamp']; jobLaid.length = 0; { const o = thing('A hand saw'); scene.attach(o); jobLaid.push({ name: 'A hand saw', obj: o }); } var said = []; setCarriedObject = (o, ms, opts) => { said.push([o, opts && opts.stow]); carriedObject = o; };`);
  const go = held => JSON.parse(run(`said.length = 0; carriedObject = ${held ? `thing(${JSON.stringify(held)})` : 'null'}; JSON.stringify([jobPocketFor(state.unstoredItems), carriedObject ? carriedObject.userData.itemName : null, said])`));
  assert.deepEqual(go('Letter'), [true, null, [[null, true]]]);
  assert.deepEqual(go('A desk lamp'), [false, 'A desk lamp', []]); assert.deepEqual(go(null), [false, null, []]);
  run('jobLaid.length = 0;'); assert.deepEqual(go('Letter'), [false, 'Letter', []]);
  // (asked where he goes for the things, before what lies there is looked at)
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/storehouse.js'), 'utf8'), at = src.indexOf('jobPocketFor(items)'); assert.ok(at > 0 && at < src.indexOf('const left = !made'));
});
