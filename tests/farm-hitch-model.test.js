// The three-point hitch and the plough (BUG-770), measured in the files themselves: the pins where every tool has them, the width the plough works, nothing in the ground as it stands
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => { const b = fs.readFileSync(path.join(ROOT, 'assets/models', f)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
const node = (g, n) => { const o = g.nodes.find(q => q.name === n); assert.ok(o, n + ' is in the file'); return o; };
const js = fs.readFileSync(path.join(ROOT, 'js/farmhitch.js'), 'utf8');
const close = (a, b, e, why) => assert.ok(Math.abs(a - b) <= e, `${why}: ${a} for ${b}`);
test('the plough has its pins at the category 3 places the game reaches for', () => {
  const g = read('farm/plough.glb'), L = node(g, 'pin_L').translation, R = node(g, 'pin_R').translation, T = node(g, 'pin_top').translation, P = js.match(/FARM_PINS = \{ y: ([\d.]+), z: ([\d.]+), mast: ([\d.]+)/).slice(1).map(Number);
  close(R[2] - L[2], 0.965, 0.002, 'lower pins apart'); close(L[1], P[0], 0.001, 'their height'); close(R[2], P[1], 0.001, 'their place'); close((T ? T[1] : 0) - L[1], P[2], 0.001, 'the mast');
  for (const n of ['stand', 'arm_wheel', 'wheel_land', 'cyl_barrel', 'cyl_rod', 'roll', 'arm_in', 'beam', 'rod_in', 'cyl_in', 'cyl_in_rod', 'coulter_R', 'coulter_L']) node(g, n);
});
// (the compact one never carries the plough: its small tools go up 15 cm, its short links reach no further)
test('each tractor has the four links, and the lower ones reach their pins from the parked tool to the carried one', () => {
  for (const [f, k, hook, most] of [['tractor4wd', 'farmbigtractor', -4.08, 0.3], ['tractor', 'farmtractor', -2.72, 0.3], ['compact', 'farmcompact', -1.65, 0.15]]) {
    const g = read('vehicles/' + f + '.glb'), p = node(g, 'ctl_link_low').translation, long = +js.match(new RegExp(k + ': \\{ long: ([\\d.]+)'))[1]; for (const n of ['lift', 'rod', 'top']) node(g, 'ctl_link_' + n);
    for (const up of [-0.22, 0, most]) { const d = Math.hypot(p[0] - hook, p[1] - 0.62 - up) / long; assert.ok(d > 0.88 && d < 1.12, `${f} at ${up} m: ${d.toFixed(3)} of its length`); }
  }
});
// The reversible plough: the game rolls it about the places it has in the file, and lifted for it the big tractors' links still reach
test('the plough rolls over about its own shaft, arm and beam, high enough for the links', () => {
  const g = read('farm/plough.glb'), K = eval('(' + js.match(/FARM_ROLLS = \{ plough: (\{.*?\]) \} \};/)[1] + '})'), E = node(g, 'beam').translation, C = node(g, 'cyl_rod').translation, B = node(g, 'cyl_barrel').translation, over = +js.match(/over: ([\d.]+)/)[1];
  close(Math.hypot(E[0], E[2]), K.arm, 0.002, 'the arm'); close(Math.atan2(E[2], -E[0]), K.at, 0.002, 'where it points at work'); close(-C[2], K.crank, 0.001, 'the crank'); close(B[1] - C[1], K.high, 0.001, 'the roll cylinder over it');
  for (const [f, k, hook] of [['tractor4wd', 'farmbigtractor', -4.08], ['tractor', 'farmtractor', -2.72]]) { const p = node(read('vehicles/' + f + '.glb'), 'ctl_link_low').translation, long = +js.match(new RegExp(k + ': \\{ long: ([\\d.]+)'))[1]; assert.ok(Math.hypot(p[0] - hook, p[1] - 0.62 - over) / long < 1.125, f); }
});
// A strip turns where each bottom is, the last one furthest back, whichever way he drives
test('a strip is worked at the bottoms, the furrow by the last one first', () => {
  const soil = fs.readFileSync(path.join(ROOT, 'js/farmsoil.js'), 'utf8'), passed = new Function('FARM_RAISE', 'FARM_U', soil.slice(soil.indexOf('const FARM_FURROW_BACK'), soil.indexOf('function farmTailFrame')) + 'return farmPloughPassed;')({ plough: { front: -1.15 } }, 1.6);
  for (const dir of [1, -1]) { const T = { at: 100, dir }; assert.equal(passed(T, 50, 100 - dir * 0.5, 50), true); assert.equal(passed(T, 50, 100 + dir * 0.5, 50), false); assert.equal(passed(T, 50, 100 - dir * 5, 46), false, 'not yet at the last one'); assert.equal(passed(T, 50, 100 - dir * 6, 46), true); }
});
// Bare, a tractor is no longer than it was: its links fold up and the couplings end where the drawbar does (planned longer it turned wider, and the tedder's field took 110 s more)
test('the row-crop: towed tools at the drawbar, the plough at its links, nothing of its back beyond the drawbar', () => {
  const g = read('vehicles/tractor.glb'), farm = fs.readFileSync(path.join(ROOT, 'js/farm.js'), 'utf8'), k = farm.indexOf('function farmHook('), hook = new Function('FARM_RAISE', farm.slice(k, farm.indexOf('\n', k)) + ' return farmHook;')({ plough: {} }), vm = { userData: { front: 'f', hitch: 'h', drawbar: 'd' } };
  assert.deepEqual(['plough', 'baler', 'header'].map(q => hook(vm, q)), ['h', 'd', 'f']); assert.equal(hook({ userData: { hitch: 'h' } }, 'baler'), 'h'); assert.equal(hook(null, 'plough'), null);
  const L = js.match(/farmtractor: \{ long: ([\d.]+).*?idle: ([\d.]+), tuck: (-?[\d.]+)/).slice(1).map(Number), low = node(g, 'ctl_link_low').translation, top = node(g, 'ctl_link_top').translation;
  assert.ok(low[0] - L[0] * Math.cos(L[1]) - 0.055 > -2.31); assert.ok(top[0] - Math.hypot(0.74, 0.15) * Math.cos(L[2]) - 0.04 > -2.31);
  const body = g.nodes.find(q => q.name === 'body'); assert.ok(body);
});
