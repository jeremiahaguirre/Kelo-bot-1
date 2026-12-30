// Cold drinks are mixed in the jug on the table beside the stove; planks lie on the bench; the tow chain is a chain (Hands #10)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const glb = f => { const b = fs.readFileSync(path.join(root, 'assets/models/items', f)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
const cut = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, head); return src.slice(i, src.indexOf('\n    }\n', i) + 6); };
const size = (j, name) => { const n = j.nodes.find(q => q.name === name), m = n && j.meshes[n.mesh], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; assert.ok(m, name); m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; a.min.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], a.max[i]); }); }); return { at: n.translation || [0, 0, 0], lo, hi }; };
test('the table beside the stove: real size, the jug, its juice and the spoon where the game looks for them', () => {
  const j = glb('prep-table.glb'), t = size(j, 'table'), jug = size(j, 'jug'), juice = size(j, 'juice'), spoon = size(j, 'spoon'), src = read('js/pastimes.js');
  const P = new Function('return ' + /const PREP_TABLE = (\{.*\});/.exec(src)[1])();
  assert.ok(Math.abs(t.hi[0] - t.lo[0] - 0.6) < 0.01 && Math.abs(t.hi[1] - 0.816) < 0.01);
  P.jug.forEach((v, i) => assert.ok(Math.abs(v - jug.at[i]) < 0.002, 'jug ' + i)); assert.ok(Math.abs(P.rim - jug.at[1] - jug.hi[1]) < 0.005 && Math.abs(P.file.metres - P.rim) < 0.005);
  assert.ok(juice.lo[1] > -0.001 && P.inside + (juice.hi[1] * P.full) < P.rim - 0.05, 'the juice stays in the jug');
  assert.ok(Math.abs(P.handle[0] - jug.at[0] - jug.lo[0]) < 0.02, 'his left hand on its handle'); assert.ok(spoon.hi[1] > 0.29, 'the spoon is as long as he holds it');
  assert.match(src, /g\.name = 'Prep table'; g\.scale\.setScalar\(1\.6\)/);
});
test('lemonade goes into the jug, coffee and soup onto the hob', () => {
  const re = /const jug = o\.drink && !(\/.*?\/)\.test\(o\.dish\)/.exec(read('js/shopmaker.js')); assert.ok(re); const hot = new Function('return ' + re[1])();
  for (const d of ['lemonade', 'orange juice', 'berry smoothie', 'milkshake', 'cider']) assert.ok(!hot.test(d), d);
  for (const d of ['coffee', 'cup of tea', 'hot chocolate', 'latte', 'cocoa']) assert.ok(hot.test(d), d);
});
test('planks are laid along the bench, a box is set down as it is', () => {
  const src = read('js/projects.js'), hand = read('js/kelo-handoff.js'), run = (u, long) => new Function('carriedObject', 'keloHandoffMeasure', 'keloLongKind', cut(src, 'function projectStackLong()') + 'return projectStackLong();')({ scale: { y: 1 }, userData: u }, o => o.userData, () => long);
  assert.equal(run({ hoH: 3.8, hoW: 0.5 }, null), 3.8); assert.equal(run({ hoH: 0.3, hoW: 3.8 }, {}), 3.8); assert.equal(run({ hoH: 0.4, hoW: 0.6 }, null), 0);
  assert.match(hand, /if \(opts\.flat\) return h > 1\.3 \* u\.hoW;/); assert.match(hand, /opts\.to && !opts\.flat && typeof keloLongUpright/);
});
test('a stack that lies gets thinner where it lies, one that stands gets lower', () => {
  const less = new Function('THREE', cut(read('js/projects.js'), 'function projectStackLess(') + 'return projectStackLess;')(THREE);
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3, 0.2), new THREE.MeshBasicMaterial()); g.add(m); g.rotation.x = Math.PI / 2; g.position.y = 1.5; g.updateMatrixWorld(true); g.userData = { projLaid: true, projFoot: 1.4 }; less(g, 0.5);
  const b = new THREE.Box3().setFromObject(g); assert.ok(Math.abs(b.min.y - 1.4) < 1e-6 && Math.abs(b.max.y - b.min.y - 0.1) < 1e-6 && b.max.z - b.min.z > 2.9);
});
test('the tow chain is a chain, in his hands and hooked on', () => {
  const j = glb('tow-chain.glb'), c = size(j, 'chain'), k = size(j, 'coil'); assert.ok(Math.abs(c.hi[1] - c.lo[1] - 1.895) < 0.01); assert.ok(k.hi[0] - k.lo[0] < 0.4 && k.hi[1] - k.lo[1] < 0.4);
  assert.match(read('js/maintenance.js'), /maintChainPart\('coil'\)[\s\S]*maintChainPart\('chain'\)/);
});
test('a full crate set down where the emptied one still stood is full again', () => assert.match(read('js/cratepad.js'), /else if \(want\) \{\s*poCrateGroup\.userData\.emptied = false;/));
test('a bag of lemons is not a basket of apples', () => { assert.match(read('js/itemmodels.js'), /\/lemon\|lime\/\.test\(lower\) \? 'citrus'/); assert.match(read('js/everydaymodels.js'), /kind === 'citrus' \|\| kind === 'pear' \|\| kind === 'root'/); });
test('walking with something between his palms: the targets are taken from where he is in this very frame, in his own frame', () => {
  const src = read('js/kelo-handoff.js').match(/const keloKeepPoint = .*\n/)[0] + cut(read('js/kelo-handoff.js'), 'function keloHandoffReach()'), mk = (on, w) => { const g = new THREE.Group(), l = new THREE.Vector3(9, 9, 9), r = new THREE.Vector3(9, 9, 9), R = { l, r, w }; g.position.set(5, 0, 0);
    const H = { keep: { on, l: new THREE.Vector3(-0.2, 1, 0.4), r: new THREE.Vector3(0.2, 1, 0.4) } }; new Function('keloHand', '_hoReach', '_hoL', '_hoR', 'keloGroup', src + 'return keloHandoffReach();')(H, R, l, r, g); return l; };
  assert.ok(mk(true, 1).distanceTo(new THREE.Vector3(4.8, 1, 0.4)) < 1e-9); assert.equal(mk(false, 1).x, 9); assert.match(read('js/kelo-ik.js'), /mode === 'handoff' && state\.isWalking/);
});
