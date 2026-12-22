'use strict';
// Several supplies for one machine job ride on the shop trolley (js/loadingbays.js trolleySupplies, BUG-104): one after the other out
// of the Storehouse into the tote on its deck, pushed to the Workshop's front door, the tote then in his arms; nothing out of nowhere.
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox.js');
const { ctx, run } = loadBundle();
ctx.THREE = require('three');
ctx.setTimeout = setTimeout;
const json = s => JSON.parse(run(`JSON.stringify(${s})`));

run(`var log = [], fail = '', where = '';
  scene = new THREE.Scene(); renderAllUI = () => {}; savePersistentBrainState = () => {}; doWhenFree = (fn, o) => { log.push('later ' + o.key); return true; };
  { const g = new THREE.Group(); g.scale.setScalar(1.6); scene.add(g); trolleys.east = { group: g, obstacles: [], pushing: false, loaded: false, tool: TROLLEY_TOOL }; trolleyPark(trolleyYard()); }
  keloGroup = new THREE.Group(); scene.add(keloGroup); keloFloorAt = () => 0; requestAnimationFrame = () => 0; keloIsFree = () => true;
  function thing(n, w, h) { const o = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w)); m.position.y = h / 2; o.add(m); o.userData = { itemName: n, ownSize: true }; return o; }
  buildItemModel3D = n => (/tote/.test(n) ? thing(n, 0.73, 0.25) : /long/.test(n) ? thing(n, 2, 0.1) : thing(n, 0.2, 0.2)); lifeSize = o => o;
  carriedObject = null; setCarriedObject = (o, ms, opts) => { const was = carriedObject; carriedObject = o || null;
    if (was && !o) { scene.add(was); if (opts && opts.to) { was.position.copy(opts.to); opts.placed(was); } else if (!trolleyToteStays(was)) log.push('set down ' + was.userData.itemName); }
    if (o) log.push('in his arms: ' + o.userData.itemName + (opts && (opts.from || opts.lies && o.parent) ? '' : ' OUT OF NOWHERE')); };
  keloHandoffSettled = async () => {};
  fetchFromStorehouse = async n => { if (n === fail) return null; carriedObject = thing(n, /long/.test(n) ? 2 : 0.2, 0.15); log.push('fetched ' + n); return { name: n }; };
  choreStand = async (x, z) => { state.botPos = { x, z }; keloGroup.position.set(x, 0, z); return true; };
  trolleyTake = async bay => { log.push('takes the trolley'); trolleys[bay.id].pushing = true; trolleyClear(trolleys[bay.id]); return true; };
  trolleyBackToBay = async bay => { log.push('trolley home'); trolleys[bay.id].pushing = false; trolleyHome(bay); return true; };
  goIntoWorkshop = async plan => { log.push('goes in to ' + plan.stops[0].key); indoorTrip.active = true; const D = state.trolleyTote.down; indoorTrip.pos = { x: D.x, y: D.y, z: D.z + 0.5 }; const r = [await plan.stops[0].act()]; indoorTrip.active = false; return r; };
  garageBendTo = async () => async () => {};
  trolleyPushTo = async P => { const g = trolleys.east.group; g.position.set(P.x, 0, P.z); g.rotation.y = P.ry; log.push('pushes it, ' + (trolleys.east.tote.children.length - 1) + ' in the tote'); return true; };
  toteOnShelf();`);
const TOTE = 'A tote of workshop supplies';
const go = async names => { run('log = []; carriedObject = null'); const got = await run(`trolleySupplies(${JSON.stringify(names)})`); return { got: [...got], log: json('log') }; };
const totes = () => run('(() => { let n = 0; scene.traverse(o => { if (o.userData.box) n++; }); return n; })()');

test('three things: the tote off its shelf onto the trolley, each into it, pushed there, then in his arms with all of them', async () => {
  assert.equal(run('trolleyFree()'), true);
  const { got, log } = await go(['screws', 'a long rod', 'glue']);
  assert.deepEqual(got, ['screws', 'a long rod', 'glue']);
  assert.deepEqual(log, [`in his arms: ${TOTE}`, 'fetched screws', 'fetched a long rod', 'fetched glue', 'takes the trolley', 'pushes it, 3 in the tote', 'later trolley-home']);
  assert.equal(await run(`trolleyCarryIn(['glue'])`), true);
  assert.equal(run('carriedObject.children.length'), 4);
  assert.equal(run('state.trolleyTote.held'), true);
  const P = json('trolleyAtWorkshop()'), at = json('state.trolleyAt.east');
  assert.ok(Math.hypot(P.x - at.x, P.z - at.z) < 1e-6, 'it stands at the Workshop, and the save knows');
  assert.ok(run('trolleys.east.obstacles.length') > 0, 'and is in the way there like anything else');
  assert.equal(totes(), 1);
});

test('set down at the machine it stands there, in the save too; he comes for it and it rides home, onto its shelf: one tote all along (BUG-240)', async () => {
  run(`indoorTrip.active = true; indoorTrip.pos = { x: 60, y: 0, z: -20 }; state.workshop = null; wsSetDownSupplies(['screws', 'a long rod', 'glue'], { key: 'sla', floor: 1, act: () => 1 }); indoorTrip.active = false;`);
  assert.equal(run('carriedObject'), null);
  assert.equal(run('keptInWorkshop("glue")'), 1);
  const T = json('state.trolleyTote');
  assert.deepEqual([T.names, T.held, T.down.stop], [[], false, { key: 'sla', floor: 1 }]);
  assert.equal(totes(), 1);
  run('log = []; toteClear(toteAt.down, true)');
  assert.equal(run('toteAt.down.children.length'), 1, 'what was left at the machine is out of it');
  // (read again from the save in between)
  run('scene.remove(toteAt.down); toteAt.down = null; trolleyToteRestore()');
  assert.equal(totes(), 1);
  assert.equal(await run('trolleyBringHome()'), true);
  assert.equal(await run('trolleyUnpack()'), true);
  const log = json('log');
  assert.ok(!log.some(l => /NOWHERE|set down/.test(l)), log.join(' | '));
  assert.ok(log.indexOf('goes in to sla') < log.indexOf('trolley home'));
  assert.equal(run('state.trolleyTote'), null);
  assert.equal(totes(), 1);
  assert.ok(run('toteAt.shelf.position.distanceTo(toteShelfSpot())') < 1e-6);
});

test('he needs his hands on the way: the tote stands where he let go of it, with what is in it, and is fetched from there', async () => {
  await go(['screws', 'glue']); await run(`trolleyCarryIn(['glue'])`);
  run('state.botPos = { x: 40, z: 2 }; keloGroup.position.set(40, 0, 2); setCarriedObject(null)');
  assert.deepEqual(json('trolleyToteNames()'), ['screws', 'glue']);
  assert.equal(json('state.trolleyTote').down.stop, null);
  run('log = []');
  const home = await run('trolleyBringHome()');
  assert.equal(home, true, json('log').join(' | ') + ' ' + run('JSON.stringify([state.trolleyTote, state.isBusy, state.isPracticing, state.isSleeping, state.riding, Boolean(toteAt.down), Boolean(carriedObject)])'));
  assert.equal(run('trolleys.east.tote.children.length'), 3);
  assert.equal(await run('trolleyTakeOut("glue")'), true);
  assert.equal(run('carriedObject.userData.itemName'), 'glue');
  assert.deepEqual(json('state.trolleyTote.names'), ['screws']);
  run(`state.trolleyTote = null; trolleys.east.group.remove(trolleys.east.tote); trolleys.east.tote = null; carriedObject = null; toteOnShelf(); state.workshop = null`);
});

test('what does not fit in the tote lies on top of it, the next one on top of that', async () => {
  const y = json(`(() => { const t = trolleys.east, g = trolleyToteOn(t), S = s => trolleyToteSpot(t, new THREE.Vector3(...s)).y; const top = new THREE.Box3().setFromObject(g).max.y, r = [S([0.2, 0.2, 0.2]), S([2, 0.1, 0.2]), S([2, 0.1, 0.2])].map(v => v - top); t.group.remove(g); t.tote = null; state.trolleyTote = null; return r; })()`);
  assert.ok(y[0] < -0.2); assert.ok(Math.abs(y[1]) < 1e-6 && Math.abs(y[2] - 0.1) < 1e-6, y.join());
});

test('one of them can not be had: no trip; what is in the tote waits there for this job or to be taken in again, never out of nowhere', async () => {
  run('state.trolleyAt = {}; trolleyPark(trolleyYard()); fail = "glue"');
  const { got, log } = await go(['screws', 'glue']);
  assert.deepEqual(got, ['screws']);
  assert.ok(!log.some(l => /pushes|NOWHERE/.test(l)), log.join(' | '));
  run('fail = ""');
  const again = await go(['screws', 'glue']);
  assert.deepEqual(again.got, ['screws', 'glue']);
  assert.ok(!again.log.includes('fetched screws') && again.log.includes('pushes it, 2 in the tote'), again.log.join(' | '));
});

test('a save from before the shelf: the tote on the trolley where it stood, with what was in it; in his arms; or, with none, on its shelf', async () => {
  run(`carriedObject = null; trolleys.east.group.remove(trolleys.east.tote); trolleys.east.tote = null; state.trolleyAt = { east: { x: 30, z: 1, ry: 0.3 } }; trolleyPark(trolleyYard());
    state.belongings = ['screws', 'glue', 'tape'].map(name => ({ name, at: 1 })); state.unstoredItems = []; invalidateStoreCache(); syncStoreCopies().forEach(c => { if (c.name !== 'tape') c.out = true; });
    state.trolleyTote = { names: ['screws', 'glue', 'tape', 'gone'], held: false }; trolleyToteRestore();`);
  await new Promise(r => setTimeout(r, 30));
  assert.deepEqual(json('trolleyToteNames()'), ['screws', 'glue']);
  assert.equal(run('trolleys.east.tote.children.length'), 3);
  assert.ok(Math.abs(run('trolleys.east.group.position.x') - 30) < 1e-6);
  assert.deepEqual(json('storeCopiesToPutBack()'), []);
  run('trolleys.east.tote = null; state.trolleyTote.held = true;');
  assert.deepEqual(json('storeCopiesToPutBack().map(c => c.name)').sort(), ['glue', 'screws'], 'neither on the trolley nor in his arms: they go back as before');
  assert.equal(run('trolleyToteAtLoad()'), true);
  assert.deepEqual(json('storeCopiesToPutBack()'), []);
  run('carriedObject = null; state.trolleyTote = null; toteAt.shelf = null; state.belongings = []; state.trolleyAt = {}; trolleyPark(trolleyYard()); trolleyToteRestore()');
  assert.ok(run('Boolean(toteAt.shelf)'));
});

test('its shelf is the real model, on the board, off the roads and clear of the trolley', () => {
  const fs = require('node:fs'), d = fs.readFileSync(require('node:path').join(__dirname, '../assets/models/buildings/tote-shelf.glb')), j = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)));
  let board = 0, w = 0;
  j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; if (j.materials[p.material].name === 'shelf_board') { board = a.max[1]; w = a.max[0] - a.min[0]; } }));
  assert.ok(Math.abs(board - run('TOTE_SHELF_Y')) < 0.002 && Math.abs(w - 0.8) < 0.002, `${board} ${w}`);
  const S = json('SITE.toteShelf'), T = json('trolleyYard().trolley'), b = json(`BUILDING_FOOTPRINTS['tote-shelf.glb'][0]`);
  assert.ok((T.x - 0.96 - 0.95) - (S.x - b[0] * 1.6) > 0.6, 'he still gets behind the trolley\'s handle');
});

test('where he pushes it goes with the save', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/loadingbays.js'), 'utf8'), f = src.slice(src.indexOf('function trolleyFollow('), src.indexOf('function trolleyRollHome('));
  assert.ok(/state\.trolleyAt\[t\.id\]/.test(f));
});

test('where it stands at the Workshop: off the road, beside the front door, not before it or a gate', () => {
  const r = json(`(() => { const P = trolleyAtWorkshop(), S = WORKSHOP_SITE, R = KELO_ROADS.find(q => q.id === 'workshop_road'); return { x: P.x - S.x, z0: P.z - 0.48 - (S.z + S.d / 2), edge: R.pts[2][1] - R.w / 2 - (P.z + 0.48), D: WS_DOORS }; })()`);
  assert.ok(r.z0 > 0.3, `clear of the wall ${r.z0}`); assert.ok(r.edge > -0.05, `clear of the road ${r.edge}`);
  for (const k in r.D) assert.ok(Math.abs(r.x - r.D[k].x) > 0.96 + r.D[k].w / 2 - 0.4, k);
});

test('read again with the trolley at the Workshop door: the site clearing its scenery leaves his own things alone', () => {
  run(`{ const own = new THREE.Group(), bush = new THREE.Group(); for (const g of [own, bush]) { g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))); g.position.set(WORKSHOP_SITE.x, getAnalyticalGroundHeight(WORKSHOP_SITE.x, WORKSHOP_SITE.z), WORKSHOP_SITE.z); scene.add(g); }
    own.name = 'own'; bush.name = 'bush'; chunkDynamic.add(own); wsClearSceneryInside(); }`);
  assert.equal(run('Boolean(scene.getObjectByName("own"))'), true);
  assert.equal(run('Boolean(scene.getObjectByName("bush"))'), false);
  assert.match(run('buildLoadingBays3D.toString() + toteMake.toString()'), /chunkDynamic\.add\(tg\)[\s\S]*chunkDynamic\.add\(tote\)/);
});
