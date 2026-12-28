'use strict';
// What of the machine shed is drawn, and what stands outside it is not while the lens is in there (js/farmsheds.js farmShedSight, js/roomsight.js): the panes the game looks through are the model's,
// a shut door hides, an open one shows; its sheets are farm green, whole over both doors, its chaff in the floor's own draw
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three'), at = p => path.join(__dirname, '..', p), src = fs.readFileSync(at('js/farmsheds.js'), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const S = new Function(cut('const FARM_SHED =', 'const farmShed =') + 'return FARM_SHED;')(), U = 1.6, G = {};
for (const n of ['shed', 'shed_in']) { const f = fs.readFileSync(at('assets/models/farm/' + n + '.glb')), L = f.readUInt32LE(12); G[n] = { q: JSON.parse(f.slice(20, 20 + L).toString()), bin: f.slice(28 + L) }; }
// Every triangle of a node's meshes in one material, as [min, max]
function tris(n, node, mat) {
  const { q, bin } = G[n], out = [], T = { 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  const read = (i, k, m) => { const a = q.accessors[i], v = q.bufferViews[a.bufferView], [f, b] = T[a.componentType], w = a.type === 'VEC3' ? 3 : 1, e = bin[f]((v.byteOffset || 0) + (a.byteOffset || 0) + k * (v.byteStride || b * w) + m * b); return a.normalized ? e / 32767 : e; };
  for (const o of q.nodes.filter(o => o.children && node.test(o.name))) for (const c of o.children.map(k => q.nodes[k])) for (const p of q.meshes[c.mesh].primitives) {
    if (!mat.test(q.materials[p.material].name)) continue; const s = c.scale || [1, 1, 1], t = c.translation || [0, 0, 0];
    for (let i = 0; i < q.accessors[p.indices].count; i += 3) { const b = [[99, 99, 99], [-99, -99, -99]]; for (let k = 0; k < 3; k++) { const v = read(p.indices, i + k, 0); for (let a = 0; a < 3; a++) { const e = read(p.attributes.POSITION, v, a) * s[a] + t[a]; b[0][a] = Math.min(b[0][a], e); b[1][a] = Math.max(b[1][a], e); } } out.push(b); }
  } return out;
}
test('every window has its panes, where the game looks through them', () => {
  const g = tris('shed', /^walls__e_windows/, /^own\.glass$/), up = S.floor / U; assert.ok(g.length, 'glass in the walls');
  for (const [side, c, w] of S.sight.windows) {
    const k = side === 'b' ? 0 : 2, wall = side === 'b' ? [2, -S.hd] : [0, side === 'e' ? S.hw : -S.hw], mine = g.filter(b => Math.abs(b[0][wall[0]] - wall[1]) < 0.1 && b[0][k] > c - w && b[1][k] < c + w);
    assert.ok(mine.length, side + c); const lo = Math.min(...mine.map(b => b[0][k])), hi = Math.max(...mine.map(b => b[1][k])), y0 = Math.min(...mine.map(b => b[0][1])) - up, y1 = Math.max(...mine.map(b => b[1][1])) - up;
    assert.ok(Math.abs(lo - (c - w / 2)) < 0.05 && Math.abs(hi - (c + w / 2)) < 0.05 && Math.abs(y0 - S.sight.pane[0]) < 0.06 && Math.abs(y1 - S.sight.pane[1]) < 0.06, `${side} ${c}: ${[lo, hi, y0, y1]}`);
  }
  assert.equal(g.filter(b => S.sight.windows.some(([side, c, w]) => { const k = side === 'b' ? 0 : 2; return b[0][k] > c - w && b[1][k] < c + w; })).length, g.length, 'and no other glass in the walls');
  for (const x of S.doors) { const [w, lo, hi] = S.sight.strip, d = tris('shed', /^door__[we]2/, /^own\.glass$/).filter(b => Math.abs(b[0][0] - x) < 4); assert.ok(d.length && d.every(b => b[0][0] > x - w / 2 && b[1][0] < x + w / 2 && b[0][1] - up > lo && b[1][1] - up < hi), 'the panes of the door at ' + x); }
});
test('from the yard: green sheet over both doors too, the leaf of the man door, no backs of sheets behind the lining', () => {
  for (const x of S.doors) { const b = tris('shed', /^walls__c_front/, /^own\.sheet$/).filter(b => b[0][1] > 4.9 && b[0][0] < x - 2 && b[1][0] > x + 2); assert.ok(b.length >= 2, 'over the door at ' + x); }
  assert.ok(tris('shed', /^door__man/, /^paint\.door$/).length, 'the man door'); assert.equal(tris('shed', /^(walls|roof)__/, /^own\.(sheet|roof)~i$/).length, 0);
  const c = G.shed.q.materials.find(m => m.name === 'own.sheet').pbrMetallicRoughness.baseColorFactor; assert.ok(c[1] > 0.45 && c[1] > c[0] * 1.2 && c[1] > c[2] * 1.15, 'a green that is not black in the shade: ' + c);
});
test('the chaff is in the dirt\'s own draw, no things of their own', () => {
  assert.ok(!G.shed_in.q.nodes.some(o => /chaff/.test(o.name))); assert.ok(fs.existsSync(at('assets/textures/farm/straw_tile.webp'))); assert.match(cut('function farmShedDirt()', 'function farmShedLook'), /shedStraw/);
});
// The room itself, the shed turned either way
const ctx = vm.createContext({ THREE, window: {}, fcamFades: new Map(), fcamMeshes: new Map(), console, Math, FARM_U: U, farmGroup: null });
vm.runInContext(fs.readFileSync(at('js/roomsight.js'), 'utf8') + ';' + cut('const FARM_SHED =', 'const farmShed =') + `const farmShed = { man: 0, roll: [0, 0] }; let flip = 1; const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 900), farmBuildingMeshes = { shed: Object.assign(new THREE.Group(), { userData: { glb: true, panes: {}, still: {} } }) };
  farmBuildingMeshes.shed.position.set(300, 5, -90); const farmState = () => ({ buildings: { shed: { stage: 'done' } } }), farmInFlip = () => flip, farmShedAt = (x, z) => ({ x: 300 + flip * x * FARM_U, z: -90 + flip * z * FARM_U }), farmInLocal = (k, p, o) => { o.x = (p.x - 300) / FARM_U * flip; o.z = (p.z + 90) / FARM_U * flip; return o; };
  function farmShedMade() { return farmBuildingMeshes.shed; } ` + cut('function farmShedSight()', '// In and out by the man door') + `
  function look(f, eye, to) { flip = f; sight.rooms = null; const v = (p, o) => { const q = farmShedAt(p[0], p[2]); return o.set(q.x, 5 + FARM_SHED.floor + p[1] * FARM_U, q.z); }, t = new THREE.Vector3(); v(eye, camera.position); camera.lookAt(v(to, t)); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
    const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); sightFrame(camera, F, 1e6); return { on: sight.on, room: sight.room && sight.room.key, sees: p => { v(p, t); return sightBall(t.x, t.y, t.z, 0.2); } }; }`, ctx);
const look = (f, eye, to) => { ctx.q = [f, eye, to]; return vm.runInContext('look(...q)', ctx); }, doors = (man, w, e) => vm.runInContext(`farmShed.man = ${man}; farmShed.roll = [${w}, ${e}];`, ctx);
test('in the hall, turned either way: seen through a pane, not through the wall; a door hides until it is open', () => {
  for (const f of [1, -1]) {
    doors(0, 0, 0); let r = look(f, [2, 1.7, 3], [2, 2.5, -8]); assert.ok(r.on && r.room === 'shed', 'the lens in the hall');
    assert.ok(r.sees([2.1, 4.2, -21]), 'through the back window'); assert.ok(!r.sees([2.1, 1, -21]), 'below it'); assert.ok(!r.sees([-3, 4.2, -21]), 'beside it'); assert.ok(r.sees([4, 1, -7]), 'what stands in the hall');
    r = look(f, [-7.5, 1.7, -4], [-7.5, 1.7, 8]); assert.ok(!r.sees([-7.5, 0.8, 30]), 'the west door is shut'); assert.ok(r.sees([-7.5, 4.55, 30]), 'but it has panes'); doors(0, 0.02, 0); assert.ok(look(f, [-7.5, 1.7, -4], [-7.5, 1.7, 8]).sees([-7.5, 0.8, 30]), 'and goes up');
    doors(0, 0, 0); r = look(f, [2.1, 1.7, -4], [2.1, 1.2, 8]); assert.ok(!r.sees([2.1, 0.2, 20])); doors(0.3, 0, 0); assert.ok(look(f, [2.1, 1.7, -4], [2.1, 1.2, 8]).sees([2.1, 0.2, 20]), 'the man door ajar');
  }
});
test('in the yard and over the roof nothing is left out', () => { doors(0, 0, 0); assert.ok(!look(1, [2, 2, 14], [2, 2, 0]).on); assert.ok(!look(1, [2, 7.55, 5], [2, 2, 0]).on, 'over the slope'); });
test('smoke and snow are asked too: a flat picture behind the wall is not drawn', () => {
  doors(0, 0, 0); look(1, [2, 1.7, 3], [2, 2.5, -8]); vm.runInContext('F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); puff = new THREE.Sprite();', ctx);
  const at = p => { ctx.p = p; return vm.runInContext('puff.position.set(farmShedAt(p[0], p[2]).x, 5 + p[1] * FARM_U, farmShedAt(p[0], p[2]).z); puff.updateMatrixWorld(true); F.intersectsSprite(puff)', ctx); }; assert.ok(!at([-4, 3.5, -30])); assert.ok(at([2.1, 5, -30]));
});
test('its doors are drawn once: shut they are one thing, and the show of its stages does not bring the sections back', () => {
  assert.match(src, /!parts && g\.userData\.doors\.w0\.visible/); assert.match(src, /farmInShow\(o, !inside\)/);
});
test('one step short of his place he takes the step, though the walk there was given up', async () => {
  let walks = 0; const c = vm.createContext({ Math, state: { botPos: { x: 0.74, z: 0 }, botRotY: 0 }, keloGroup: { rotation: { y: 1 } }, farmShedFree: async () => {}, farm2StandAt: async () => { walks++; c.state.botPos = { x: 0.5, z: 0 }; return false; }, farmStepIn: async q => { c.state.botPos = { x: q.x, z: q.z }; return true; }, farmUntil: async () => true });
  c.farmFaceTo = async f => { c.state.botRotY = f; };   // (js/farmbarnwork.js, tests/farm-hay-broken-off.test.js)
  vm.runInContext(cut('async function farmShedStand(q)', 'async function farmShedSweep') + '; stand = farmShedStand;', c); assert.equal(await c.stand({ x: 0, z: 0, face: 1 }), true); assert.equal(walks, 0); assert.equal(c.state.botPos.x, 0);
  c.state.botPos = { x: 9, z: 0 }; assert.equal(await c.stand({ x: 0, z: 0, face: 1 }), true, 'from further off he walks, then steps'); assert.equal(walks, 1);
});
