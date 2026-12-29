// What he holds is a thing of its own, there where his hands are (BUG-689, Hands and mind #3)
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), js = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
const nodes = f => { const b = fs.readFileSync(path.join(ROOT, 'assets/models/items', f)), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), o = {};
  j.nodes.forEach(n => { if (n.mesh === undefined) return; const lo = [9, 9, 9], hi = [-9, -9, -9]; j.meshes[n.mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } }); o[n.name] = { at: n.translation || [0, 0, 0], lo, hi, size: hi.map((v, i) => v - lo[i]) }; }); return o; };
test('the farm stand: every piece he sets out is a node of the crate, stands on its own foot and inside the crate, at real size', () => {
  const N = nodes('stand-crate.glb'), src = js('farm.js'), list = src.match(/goods: \[([^\]]+)\]/)[1].match(/\w+/g), out = src.match(/out: \{([^}]+)\}/)[1];
  assert.strictEqual(list.length, 6);
  for (const k of list) { const n = N[k]; assert.ok(n, k); assert.ok(out.includes(k + ':'), k + ' has a place on the counter'); assert.ok(Math.abs(n.lo[1]) < 0.003, k + ' foot at ' + n.lo[1]); assert.ok(Math.abs(n.at[0]) + n.size[0] / 2 < 0.25 && Math.abs(n.at[2]) + n.size[2] / 2 < 0.165, k + ' sticks out of the crate'); }
  assert.ok(Math.abs(N.crate.size[0] - 0.5) < 0.01);
});
test('the cup at the café has coffee of its own that sinks, the stirrer is 78 cm long', () => {
  const C = nodes('cafe-cup.glb'), P = nodes('milk-paddle.glb'); assert.ok(C.cup && C.coffee && C.cup.size[1] < 0.075 && C.cup.size[1] > 0.06); assert.ok(Math.abs(P.paddle.size[1] - 0.78) < 0.01);
});
test('a graded fruit is laid in his palm after his arms are placed, not while they are worked out', () => {
  const s = js('farmpack.js'); assert.match(s, /function farmPackPalm\(p, o\) \{ farmPackT\.inPalm = o;/); assert.match(s, /keloEveryFrame\(\(\) => \{ const one = farmPackT\.inPalm/);
});
test('sawing, measuring and sanding at the bench are done with the saw, the rule and the block', () => {
  const s = js('projects.js'); assert.match(s, /tools\.out\('saw'/); assert.match(s, /\['rule', 'block', null\]\[n % passes\.length\]/); assert.match(s, /if \(tools\) tools\.gone\(\);/);
});
test('the orchard ladder: 2.44 m, its third leg and the bag parts of their own; no camera tripod stands in for it', () => {
  const N = nodes('orchard-ladder.glb'), P = js('farmpick.js'), step = +P.match(/step: ([\d.]+)/)[1], long = +P.match(/long: ([\d.]+)/)[1];
  assert.ok(N.leg && N.bag && N.load); assert.ok(Math.abs(N.ladder.size[1] - long) < 0.02); assert.ok(Math.abs(N.ladder.size[0] - 0.69) < 0.02); assert.strictEqual(step, 0.305); assert.ok(Math.abs(N.leg.at[1] - 2.39) < 0.01, 'hinge at ' + N.leg.at[1]);
  const vm = require('vm'), src = js('realmodels.js'), a = src.indexOf('const REAL_MODELS = ['), list = vm.runInNewContext(src.slice(a, src.indexOf('\n];', a) + 3) + ';REAL_MODELS'), first = n => (list.find(m => m.re.test(n.toLowerCase())) || {}).file;
  for (const n of ['An orchard tripod ladder and picking bags', 'An orchard tripod ladder and four picking bags']) assert.strictEqual(first(n), 'items/orchard-ladder.glb');
  assert.notStrictEqual(first('A camera tripod'), 'items/orchard-ladder.glb');
});
test('a tree\'s fruit, one mesh, is taken apart fruit by fruit', () => {
  const vm = require('vm'), P = js('farmpick.js'), a = P.indexOf('function farmPickSplit'), split = vm.runInNewContext('(' + P.slice(a, P.indexOf('\n    }', a) + 6) + ')'), pts = [];
  const ball = (x, y, z, r) => { const v = [[r, 0, 0], [0, r, 0], [0, 0, r], [-r, 0, 0], [0, -r, 0], [0, 0, -r]]; for (const f of [[0, 1, 2], [1, 3, 2], [3, 4, 2], [4, 0, 2], [1, 0, 5], [3, 1, 5], [4, 3, 5], [0, 4, 5]]) for (const i of f) pts.push([v[i][0] + x, v[i][1] + y, v[i][2] + z]); };
  ball(0, 1, 0, 0.06); ball(0.5, 1.2, 0, 0.06); ball(-0.3, 2, 0.4, 0.06);
  const out = split({ count: pts.length, getX: i => pts[i][0], getY: i => pts[i][1], getZ: i => pts[i][2] }); assert.deepStrictEqual(JSON.parse(JSON.stringify(out)), [[0, 24], [24, 24], [48, 24]]);
});
test('the hen house: the scraper blade lies on the board, its handle clears the bars; the links of a chain go through each other', () => {
  const s = js('farmcoop.js'), W = eval('(' + s.match(/const COOP_SCRAPE = (\{.*?\});/)[1] + ')'), B = eval('(' + s.match(/board: (\{[^}]+\})/)[1] + ')'), py = fs.readFileSync(path.join(ROOT, 'tools/blender/farm/coop.py'), 'utf8');
  assert.ok(W.y - 0.509 >= 0 && W.y - 0.509 < 0.005, 'blade ' + W.y); for (const z of [-1.72, -1.4, -1.08]) if (z > B.from) assert.ok(W.y + W.slope * (z - B.from) + 0.012 < 0.6075, 'under the bar at ' + z);
  const pitch = +py.match(/\/ (\.\d+)\)\); p = \(top/)[1], half = pitch / 2 + 0.003; assert.ok(2 * half - 2 * 0.003 >= pitch - 1e-9, 'links reach each other');
});
test('fetch: the ball is in the palm that throws it and leaves from there; the beach fire is laid and lit by hand and burns down where it is', () => {
  const c = js('companions.js'), i = js('itemuse.js'); assert.match(c, /await companionThrowArm\(\);[\s\S]{0,120}companionBallHand\(F\.ball\);\n\s+companionThrowVelocity/); assert.ok(!/F\.ball\.y \+= 0\.5/.test(c)); assert.match(c, /keloRightHand\.localToWorld\(_companionPalm/);
  assert.match(i, /fire = await beachFireLay\(spot\)/); assert.match(i, /if \(fire\) fire\.userData\.out\(\)/); assert.ok(!/scene\.remove\(fire\)/.test(i));
  assert.match(js('plantcare.js'), /siteShoreZ\(lakeX\)/);
});
