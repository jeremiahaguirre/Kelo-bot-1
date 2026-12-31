// The three-point hitch and the plough (BUG-770), measured in the files themselves: the pins where every tool has them, the width the plough works, nothing in the ground as it stands
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => { const b = fs.readFileSync(path.join(ROOT, 'assets/models', f)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
const node = (g, n) => { const o = g.nodes.find(q => q.name === n); assert.ok(o, n + ' is in the file'); return o; };
const js = fs.readFileSync(path.join(ROOT, 'js/farmhitch.js'), 'utf8');
const close = (a, b, e, why) => assert.ok(Math.abs(a - b) <= e, `${why}: ${a} for ${b}`);
test('the plough has its pins at the category 3 places the game reaches for', () => {
  const g = read('farm/plough.glb'), L = node(g, 'pin_L').translation, R = node(g, 'pin_R').translation, T = node(g, 'pin_top').translation, P = js.match(/FARM_PINS = \{ y: ([\d.]+), z: ([\d.]+), mast: ([\d.]+)/).slice(1).map(Number);
  close(R[2] - L[2], 0.965, 0.002, 'lower pins apart'); close(L[1], P[0], 0.001, 'their height'); close(R[2], P[1], 0.001, 'their place'); close((T ? T[1] : 0) - L[1], P[2], 0.001, 'the mast');
  for (const n of ['stand', 'arm_wheel', 'wheel_land', 'cyl_barrel', 'cyl_rod']) node(g, n);
});
// (the compact one never carries the plough: its small tools go up 15 cm, its short links reach no further)
test('each tractor has the four links, and the lower ones reach their pins from the parked tool to the carried one', () => {
  for (const [f, k, hook, most] of [['tractor4wd', 'farmbigtractor', -4.08, 0.3], ['tractor', 'farmtractor', -2.3, 0.3], ['compact', 'farmcompact', -1.65, 0.15]]) {
    const g = read('vehicles/' + f + '.glb'), p = node(g, 'ctl_link_low').translation, long = +js.match(new RegExp(k + ': \\{ long: ([\\d.]+)'))[1]; for (const n of ['lift', 'rod', 'top']) node(g, 'ctl_link_' + n);
    for (const up of [-0.22, 0, most]) { const d = Math.hypot(p[0] - hook, p[1] - 0.62 - up) / long; assert.ok(d > 0.88 && d < 1.12, `${f} at ${up} m: ${d.toFixed(3)} of its length`); }
  }
});
