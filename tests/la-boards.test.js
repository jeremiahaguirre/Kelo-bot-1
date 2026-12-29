// BUG-421, 451, 358, 449: what is joined over half of LA is solid, nobody there is pushed into what stands, and the electronics line: the view
// at his side, his arms off the controls before he takes a thing. The game's own functions with the real three.js shapes.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three'), JS = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const part = (src, from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return src.slice(i, j); };

function town() {
  const ctx = vm.createContext({ THREE: { ...THREE }, console, Math, performance: { now: () => 0 }, laGroundLocal: () => 0, LA_ORIGIN: { x: 12000, z: 0 }, LA_PERSON_R: 0.22, LA_CURB: 0.15 }); ctx.window = ctx;
  vm.runInContext(`var scene = new THREE.Scene(), keloGroup = new THREE.Group(), state = { botPos: { x: 0, z: 0 } }; function keloFloorAt() { return 0; } function keloEveryFrame() {} scene.add(keloGroup); keloGroup.position.set(12000, 0, 5);`, ctx);
  vm.runInContext(JS('rayfast.js') + '\n' + JS('solid.js') + '\n' + part(JS('lamap.js'), 'const LA_SOLID_TILE', 'function laWorldDispose(') + part(JS('lacrowd.js'), 'function laPushPerson(', '// Someone before or beside a car') + '\nObject.assign(this, { solid, solidScanFrame, solidStill, solidRoom, SOLID, laSolidPieces, laPushPerson });', ctx);
  const T = ctx.THREE, group = new T.Group(), rails = new T.Group(); group.name = 'la-world'; rails.name = 'la-pier'; group.position.x = 12000; group.add(rails); ctx.scene.add(group);
  // (rails joined into one shape 400 u long: a post at every 40 u, with a strip of paving and one rail right along it)
  const boxes = [new T.BoxGeometry(400, 0.1, 0.1).translate(0, 1, 0), new T.BoxGeometry(400, 0.1, 3).translate(0, 0.05, 0)];
  for (let x = -200; x <= 200; x += 40) boxes.push(new T.BoxGeometry(0.3, 1.2, 0.3).translate(x, 0.6, 0));
  const pos = boxes.flatMap(b => [...b.toNonIndexed().attributes.position.array]), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial()); rails.add(mesh);
  const W = { group }, go = () => { for (const s = ctx.laSolidPieces(W); !s.next().done;); ctx.scene.updateMatrixWorld(true); }, look = () => { ctx.scene.updateMatrixWorld(true); for (let i = 0; i < 2; i++) while (!ctx.solidScanFrame(1e9)); };
  const room = (x, z) => ctx.solidRoom(ctx.solidStill(12000 + x, z, 0, 0.6), 12000 + x, z, 0, 0.5).d;
  return { ctx, W, mesh, rails, go, look, room };
}
test('BUG-421: a shape wider than js/solid.js takes is solid by its pieces, all along it; the paving in it is not', () => {
  const w = town(); w.look();
  assert.equal(w.room(37, 0.2), 0.5, 'left out for its width without them');
  w.go(); w.look();
  assert.equal(w.W.solidWideCount, 1);
  for (let x = -198; x < 200; x += 6.5) assert.ok(Math.abs(w.room(x, 0.35) - (Math.abs(x % 40) < 0.3 ? 0.2 : 0.3)) < 0.01, `the rail at ${x}: ${w.room(x, 0.35)}`);
  assert.equal(w.room(37, 1.2), 0.5, 'beside it, over the paving');
});
test('BUG-421: the pieces are never drawn, belong to the part they are of, and each fits', () => {
  const w = town(); w.go();
  assert.ok(w.W.solidPieces.length > 4);
  for (const p of w.W.solidPieces) { assert.equal(p.visible, false); assert.equal(p.userData.solidKept, true); assert.equal(p.parent, w.rails); assert.equal(p.matrixAutoUpdate, false); const b = p.geometry.boundingBox; assert.ok(b.max.x - b.min.x <= 96 && b.max.z - b.min.z <= 96); }
  assert.match(JS('latrip.js'), /solidPieces \|\| \[\]\)\.forEach\(o => o\.layers\.disableAll\(\)\)/);
  w.rails.visible = false; w.look(); assert.equal(w.room(0, 0.35), 0.5, 'hidden with it');
});
test('BUG-451: somebody is pushed aside, but not into what stands there', () => {
  const w = town(); w.go(); w.look();
  const p = (x, z) => ({ pos: { x, z }, root: { position: { x, y: 0, z } } });
  let q = p(10, 0.5); assert.equal(w.ctx.laPushPerson(q, 0, -0.4), false); assert.equal(q.pos.z, 0.5); assert.equal(q.root.position.z, 0.5);
  q = p(10, 0.5); assert.equal(w.ctx.laPushPerson(q, 0, 0.4), true); assert.ok(Math.abs(q.pos.z - 0.9) < 1e-9 && Math.abs(q.root.position.z - 0.9) < 1e-9);
});

const follow = JS('followcam.js'), sideOf = (at, open, walking = false) => {
  const ctx = vm.createContext({ THREE: require('../node_modules/three'), Math, state: { isWalking: walking }, keloGroup: { rotation: { y: 0 } }, elAtWork: () => ctx.at, at, fcamView: { base: 4, zoom: 1, basePitch: 0.3, s: {}, box: null }, fcamCast: (o, d) => open(d), fcamBoxRoom: () => 9, FCAM_BOX_KEEP: 0.6, fcamAtWork: () => false });
  vm.runInContext(part(follow, 'const FCAM_WORK_SIDE', '// Where the view belongs on foot') + '; this.go = fcamWorkSide;', ctx); return ctx;
};
test('BUG-358: at the electronics line the view stands at his side, the one with room, and keeps to it; walking it is behind him', () => {
  assert.ok(sideOf('aoi', () => 9).go() > 1);
  const c = sideOf('aoi', d => (d.x < 0 ? 1 : 9)); const s = c.go(); assert.ok(s < -1, 'a wall on the one side: the other'); c.fcamCast = d => 9; assert.equal(c.go(), s, 'and to that one while he stands there');
  c.at = null; assert.equal(c.go(), 0); assert.equal(sideOf('aoi', () => 9, true).go(), 0); assert.equal(sideOf(null, () => 9).go(), 0);
});
test('BUG-358: he is at work only where he stands before a machine of the line, on floor 2, not on his way', () => {
  const ctx = vm.createContext({ Math, Map, indoorTrip: { active: true, path: null }, workshopTrip: { floor: 2 }, state: { isPracticing: true }, wsGroup: { position: { x: 100, z: 0 } }, keloGroup: { position: { x: 100, z: 1.5 }, rotation: { y: Math.PI } }, wsModels: { aoi: {}, paste: {} }, WORKSHOP_MACHINES: { aoi: { at: { x: 0, z: 0 } }, paste: { at: { x: 5, z: 0 } } }, machineStand: d => ({ x: d.at.x, z: d.at.z + 1.5 }) });
  vm.runInContext("const EL_BOARD_PLACES = ['paste', 'aoi'];" + part(JS('electronics.js'), 'const EL_WORK_AT', '// A spot round a machine') + '; this.go = elAtWork;', ctx);
  assert.equal(ctx.go(), 'aoi'); ctx.keloGroup.rotation.y = 0; assert.equal(ctx.go(), null, 'his back to it'); ctx.keloGroup.rotation.y = Math.PI;
  ctx.indoorTrip.path = []; assert.equal(ctx.go(), null); ctx.indoorTrip.path = null; ctx.workshopTrip.floor = 1; assert.equal(ctx.go(), null); ctx.workshopTrip.floor = 2; ctx.keloGroup.position.x = 103; assert.equal(ctx.go(), null);
});
test('BUG-449: he leaves the controls before he takes a thing at the line, everywhere in it', async () => {
  const src = JS('electronics.js'), order = [], ctx = vm.createContext({ wshTake: async o => { order.push('take ' + o); return true; } });
  vm.runInContext(part(src, 'async function elTake(', '// The board into his hands') + '; this.go = elTake;', ctx);
  assert.equal(await ctx.go({ idle: () => order.push('idle') }, 'board'), true); assert.deepEqual(order, ['idle', 'take board']); assert.equal(await ctx.go(null, 'x'), true);
  assert.equal(src.split('wshTake(').length - 1, 1, 'only elTake calls wshTake');
});

test('BUG-451: a car straight on sees somebody on the crossing as far ahead as it needs to stop at its usual braking; beside its lane they do not hold it', () => {
  const src = JS('latraffic.js'), ctx = vm.createContext({ Math, LA_CURB: 0.15, laOnRoad: () => true, laPathAt: () => ({ x: 1e9, z: 1e9 }), laDriveTmpG: {} });
  vm.runInContext(part(src, 'function laDriveLimit(', 'function laDriveAhead(') + part(src, 'function laDriveInWay(', '\n') + '\n' + part(src, 'function laDrivePerson(', '// The driver, each frame') + '; this.go = laDrivePerson;', ctx);
  const drive = (z, vz = 0) => { let v = 17, x = 0, hard = 0; for (let i = 0; i < 900 && v > 0.01; i++) { const d = { len: 7.68, s: x, v, aReq: 0, vCap: 20.8, stopS: 1e9, why: '', spec: { brake: 4.8, brakeHard: 9.6 }, route: { zones: [], path: { len: 1e9 } } }; ctx.go(d, 60, z, { x, z: 0 }, 1, 0, 0.15, 0, vz); if (v > 2) hard = Math.max(hard, d.aReq); v = d.aReq >= 4.8 * 0.95 ? Math.max(0, v - Math.min(d.aReq, 9.6) / 30) : Math.min(v, Math.max(d.vCap, v - 4.8 / 30)); x += v / 30; if (x > 80) return null; } return { gap: 60 - x - 7.68 / 2, hard }; };
  const r = drive(0.5); assert.ok(r && r.gap > 1 && r.gap < 3, JSON.stringify(r)); assert.ok(r.hard < 7, 'no hard braking: ' + r.hard);
  assert.equal(drive(8), null, 'on the far side of the road, standing: it drives on');
});
