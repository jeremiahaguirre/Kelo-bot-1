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

run(`var log = [], fail = '';
  scene = new THREE.Scene(); renderAllUI = () => {}; savePersistentBrainState = () => {}; doWhenFree = (fn, o) => { log.push('later ' + o.key); return true; };
  { const g = new THREE.Group(); g.scale.setScalar(1.6); scene.add(g); trolleys.east = { group: g, obstacles: [], pushing: false, loaded: false, tool: TROLLEY_TOOL }; trolleyPark(trolleyYard()); }
  function thing(n, w, h) { const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, w))); o.userData = { itemName: n, ownSize: true }; return o; }
  buildItemModel3D = n => (/tote/.test(n) ? thing(n, 0.73, 0.5) : /long/.test(n) ? thing(n, 2, 0.1) : thing(n, 0.2, 0.2)); lifeSize = o => o;
  carriedObject = null; setCarriedObject = (o, ms, opts) => { const was = carriedObject; carriedObject = o || null; if (was && opts && opts.to) { scene.add(was); was.position.copy(opts.to); opts.placed(was); } if (o) log.push('in his arms: ' + o.userData.itemName + (opts && opts.from ? '' : ' OUT OF NOWHERE')); };
  keloHandoffSettled = async () => {};
  fetchFromStorehouse = async n => { if (n === fail) return null; carriedObject = thing(n, /long/.test(n) ? 2 : 0.2, 0.15); log.push('fetched ' + n); return { name: n }; };
  choreStand = async (x, z) => { state.botPos = { x, z }; return true; };
  trolleyTake = async bay => { log.push('takes the trolley'); trolleys[bay.id].pushing = true; trolleyClear(trolleys[bay.id]); return true; };
  trolleyPushTo = async P => { const g = trolleys.east.group; g.position.set(P.x, 0, P.z); g.rotation.y = P.ry; log.push('pushes it, ' + (trolleys.east.tote.children.length - 1) + ' in the tote'); return true; };`);
const go = async names => { run('log = []; carriedObject = null'); const got = await run(`trolleySupplies(${JSON.stringify(names)})`); return { got: [...got], log: json('log') }; };

test('three things: each into the tote, pushed there, the tote in his arms with all of them, the trolley waits to be taken back', async () => {
  assert.equal(run('trolleyFree()'), true);
  const { got, log } = await go(['screws', 'a long rod', 'glue']);
  assert.deepEqual(got, ['screws', 'a long rod', 'glue']);
  assert.deepEqual(log, ['fetched screws', 'fetched a long rod', 'fetched glue', 'takes the trolley', 'pushes it, 3 in the tote', 'in his arms: A tote of workshop supplies', 'later trolley-home']);
  assert.equal(run('carriedObject.children.length'), 4);
  const P = json('trolleyAtWorkshop()'), at = json('state.trolleyAt.east');
  assert.ok(Math.hypot(P.x - at.x, P.z - at.z) < 1e-6, 'it stands at the Workshop, and the save knows');
  assert.equal(run('trolleyFree()'), false, 'not for the next job until it is back');
  assert.ok(run('trolleys.east.obstacles.length') > 0, 'and is in the way there like anything else');
});

test('what does not fit in the tote lies on top of it, the next one on top of that', async () => {
  const y = json(`(() => { const t = trolleys.east; const g = trolleyToteOn(t); const S = s => trolleyToteSpot(t, new THREE.Vector3(...s)).y; const top = new THREE.Box3().setFromObject(g).max.y, r = [S([0.2, 0.2, 0.2]), S([2, 0.1, 0.2]), S([2, 0.1, 0.2])].map(v => v - top); t.group.remove(g); t.tote = null; return r; })()`);
  assert.ok(y[0] < 0); assert.ok(Math.abs(y[1] - 0.05) < 1e-6 && Math.abs(y[2] - 0.15) < 1e-6, y.join());
});

test('one of them can not be had: no trip, what he has he carries himself; the trolley is free again', async () => {
  run('state.trolleyAt = {}; trolleyPark(trolleyYard()); fail = "glue"');
  const { got, log } = await go(['screws', 'glue']);
  assert.deepEqual(got, ['screws']);
  assert.ok(!log.some(l => /pushes/.test(l)) && log.some(l => /tote of/.test(l)) && !log.some(l => /NOWHERE/.test(l)), log.join(' | '));
  assert.equal(run('trolleyFree()'), true);
});

test('where it stands at the Workshop: off the road, beside the front door, not before it or a gate', () => {
  const r = json(`(() => { const P = trolleyAtWorkshop(), S = WORKSHOP_SITE, R = KELO_ROADS.find(q => q.id === 'workshop_road'); return { x: P.x - S.x, z0: P.z - 0.48 - (S.z + S.d / 2), edge: R.pts[2][1] - R.w / 2 - (P.z + 0.48), D: WS_DOORS }; })()`);
  assert.ok(r.z0 > 0.3, `clear of the wall ${r.z0}`); assert.ok(r.edge > -0.05, `clear of the road ${r.edge}`);
  for (const k in r.D) assert.ok(Math.abs(r.x - r.D[k].x) > 0.96 + r.D[k].w / 2 - 0.4, k);
});
