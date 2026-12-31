'use strict';
// Things in hands, as they are held (Items and hands #4): the milled board's box is its own size at every stage; a thing off a rail that is
// turned across the shop is measured square to him; a crew member's palms are on the slate's two edges; what Kelo carries stays on one arm while
// the other pays.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
// (a top-level function of a game script, on its own)
const grab = (src, name) => { const m = new RegExp(`^(async )?function ${name}\\(`, 'm').exec(src); assert.ok(m, name); return src.slice(m.index, src.indexOf('\n    }\n', m.index) + 7); };

test('the maple board: its box is the board as it is, not every stage of it in one', () => {
  const src = read('woodshop.js');
  const { woodBoardStage, woodBoardDims } = new Function('THREE', `const WOOD_IN = 0.0254;\n${grab(src, 'woodBoardDims')}${grab(src, 'woodBoardStage')}return { woodBoardStage, woodBoardDims };`)(THREE);
  // (the box, and one stage that takes a foot off its length: three.js counts the stage into its box both ways)
  const g = new THREE.BoxGeometry(0.9144, 0.0254, 0.1524).translate(0.4572, 0.0127, 0.0762), p = g.attributes.position;
  g.morphTargetsRelative = true;
  g.morphAttributes.position = [0, 1, 2, 3].map(i => new THREE.Float32BufferAttribute(Array.from({ length: p.count * 3 }, (_, k) => (i === 3 && k % 3 === 0 && p.getX((k - k % 3) / 3) > 0.5 ? -0.3048 : 0)), 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); mesh.updateMorphTargets();
  const long = () => new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3());
  assert.ok(long().x > 1.1, 'three.js makes it longer than it is');
  for (const st of [0, 1, 2, 3, 4]) { woodBoardStage({ mesh }, st); const s = long(), d = woodBoardDims(st); assert.ok(Math.abs(s.x - d.L) < 1e-6 && Math.abs(s.y - d.T) < 1e-6 && Math.abs(s.z - d.W) < 1e-6, `stage ${st}: ${s.toArray()}`); }
});

test('a tee off a rail across the shop is measured square to him, however it hung', () => {
  const scene = new THREE.Scene(), keloGroup = new THREE.Group(); scene.add(keloGroup); keloGroup.rotation.y = 0.7;
  let seen = null;
  const H = new Function('THREE', 'scene', 'keloGroup', 'state', 'smoothstep', 'keloPalmLocal', 'keloLeftHand', 'keloRightHand', 'keloCarrySize', `${read('kelo-handoff.js')}\n; return { keloHandoffUp };`)(
    THREE, scene, keloGroup, { botAltitudeY: 0 }, x => x, (h, o) => o, {}, {}, o => { o.updateMatrixWorld(true); seen = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); return seen; });
  const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.06, 0.08))); o.rotation.y = Math.PI / 2;
  H.keloHandoffUp(o, { from: { x: 0, y: 1, z: 0.8 } });
  assert.ok(Math.abs(seen.x - 0.96) < 1e-6 && Math.abs(seen.z - 0.08) < 1e-6, `measured ${seen.toArray()}`);
});

test('the slate in a crew member\'s hands: a palm on each edge after every step of his walk', () => {
  const src = read('lastudio.js');
  const laPersonHolds = new Function('THREE', `const LA_PALM = 0.15;\n${grab(src, 'laPersonHolds')}return laPersonHolds;`)(THREE);
  const root = new THREE.Group(), bones = {}, add = (n, parent, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); parent.add(b); bones[n] = b; return b; };
  root.position.set(5, 0, -3); root.rotation.y = 2.1;
  const chest = add('chest', root, 0, 2.2, 0);
  for (const [k, sd] of [['L', 1], ['R', -1]]) add('hand' + k, add('forearm' + k, add('upperarm' + k, chest, sd * 0.32, 0.1, 0), 0, -0.46, 0), 0, -0.4, 0);
  const world = new THREE.Group(); world.add(root);
  const slate = new THREE.Group(); slate.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.04)));
  const f = new THREE.Vector3(0, 0, 0.52).applyAxisAngle(new THREE.Vector3(0, 1, 0), 2.1); slate.position.set(5 + f.x, 1.55, -3 + f.z); slate.rotation.y = 2.1; world.add(slate);
  let t = 0;
  const P = { root, mixer: { update: dt => { t += dt; for (const k of ['L', 'R']) { bones['upperarm' + k].quaternion.setFromEuler(new THREE.Euler(0.6 * Math.sin(t * 6 + (k === 'L' ? 0 : 3)), 0, 0)); bones['forearm' + k].quaternion.setFromEuler(new THREE.Euler(-0.3, 0, 0)); } } } };
  laPersonHolds(P, slate);
  for (let i = 0; i < 40; i++) {
    P.mixer.update(1 / 30); world.updateMatrixWorld(true);
    for (const k of ['L', 'R']) {
      const e = bones['forearm' + k].getWorldPosition(new THREE.Vector3()), h = bones['hand' + k].getWorldPosition(new THREE.Vector3()), palm = h.clone().add(h.clone().sub(e).normalize().multiplyScalar(0.15)), l = slate.worldToLocal(palm);
      assert.ok(Math.abs(Math.abs(l.x) - 0.225) < 0.02 && Math.sign(l.x) === (k === 'L' ? 1 : -1) && Math.abs(l.z) < 0.03 && Math.abs(l.y) < 0.2, `${k} at ${l.toArray().map(v => v.toFixed(3))}`);
    }
  }
});

test('what he carries in both hands stays as he held it while his right hand pays', async () => {
  const src = read('lashops.js'), keloGroup = new THREE.Group(), box = new THREE.Group(); keloGroup.add(box); box.position.set(0.1, 1.3, 0.5);
  let reach = null; const waited = [];
  const mk = o => new Function('THREE', 'keloGroup', 'carriedObject', 'indoorTrip', 'laWait', 'keloPalmLocal', 'keloLeftHand', 'keloRightHand', 'setKeloReach', 'clearKeloReach', `${grab(src, 'laReachCarrying')}return laReachCarrying;`)(
    THREE, keloGroup, o, { rotY: 0 }, async () => { if (reach) waited.push(reach().r.clone()); }, (h, out) => out.set(h.x, 1.3, 0.5), { x: -0.27 }, { x: 0.27 }, f => { reach = f; }, f => { if (reach === f) reach = null; });
  const till = new THREE.Vector3(1, 1.3, 0.2), done = await mk(box)(till);
  assert.ok(box.userData.armHold && box.userData.armHold.p.distanceTo(box.position) < 1e-9, 'on his left arm');
  assert.ok(reach().r === till && Math.abs(reach().l.x + 0.27) < 1e-9);
  await done();
  assert.ok(!box.userData.armHold && !reach, 'both hands on it again'); assert.ok(waited.some(r => r.distanceTo(new THREE.Vector3(0.27, 1.3, 0.5)) < 1e-9), 'his right hand first back to where it had it');
  // (a small thing in his right fist goes with it)
  box.userData.inFist = true; const d2 = await mk(box)(till); assert.ok(!box.userData.armHold && reach().l === null); await d2();
});

test('the ice auger: an old save that has been out on the ice, or fishing, has it with that gear, once; a new game asks for it', () => {
  const src = read('weather.js'), mk = state => {
    const asked = [], own = () => state.toolInventory;
    const f = new Function('state', 'ownedItemNames', 'addItemRequest', `const ICE_AUGER_NAME = 'A hand ice auger', ICE_AUGER_RE = /\\bice auger\\b/i;\n${/^function iceAuger\(\).*$/m.exec(src)[0]}\n${grab(src, 'iceAugerAsk')}${grab(src, 'iceAugerOldSave')}return { iceAugerOldSave, iceAugerAsk };`)(state, own, n => asked.push(n));
    return { ...f, asked, state };
  };
  const game = (o, tools = []) => mk({ toolInventory: tools, unstoredItems: [], ...o });
  for (const g of [game({ knowsIceRule: true }), game({}, ['A fishing rod'])]) { assert.equal(g.iceAugerOldSave(), true); assert.equal(g.iceAugerOldSave(), false); assert.equal(g.state.toolInventory.filter(n => /ice auger/.test(n)).length, 1); g.iceAugerAsk(); assert.equal(g.asked.length, 0); }
  const n = game({}); assert.equal(n.iceAugerOldSave(), false); n.state.knowsIceRule = true; assert.equal(n.iceAugerOldSave(), false); n.iceAugerAsk(); assert.deepEqual(n.asked, ['A hand ice auger']);
});

test('what is over a metre goes home as a parcel, and waits in LA while the Post Office is full', () => {
  const big = new Function('LA_GARMENT_SIZE', `${/^function laTooBig\(.*$/m.exec(read('lashops.js'))[0]}\nreturn laTooBig;`)({ surfboard: { w: 0.56, h: 0.23, d: 2.74 }, cap: { w: 0.255, h: 0.14, d: 0.181 }, watch: { w: 0.2, h: 0.01 } });
  assert.deepEqual(['surfboard', 'cap', 'watch', 'none'].map(big), [true, false, false, false]);
  const L = { bag: [{ name: 'Longboard', kind: 'thing', shop: 'Surf', parcel: true }, { name: 'Cap', kind: 'wear' }] }, mail = [], home = []; let room = false;
  const un = new Function('laState', 'postMail', 'laDeliverPurchase', 'state', `${grab(read('latrip.js'), 'laUnpackBag')}return laUnpackBag;`)(() => L, m => room && mail.push(m), it => home.push(it.name), {});
  un(); assert.deepEqual([L.bag.map(b => b.name), home, mail.length], [['Longboard'], ['Cap'], 0]);
  room = true; un(); assert.deepEqual([L.bag.length, home, mail[0].name, mail[0].full, mail[0].kind, mail[0].bought, mail[0].from], [0, ['Cap'], 'Longboard', true, 'request', true, 'Surf']);
});
