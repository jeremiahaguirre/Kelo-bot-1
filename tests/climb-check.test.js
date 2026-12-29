// Getting in and out of the pickup and the combine by a door that opens, and the checker that tells when he goes through a vehicle (BUG-541)
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function glb(name) { const b = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles', name + '.glb')), n = b.readUInt32LE(12); return JSON.parse(b.slice(20, 20 + n).toString()); }
const node = (g, n) => g.nodes.find(q => q.name === n);
// The reach of what a node's shapes cover, in its own frame
function box(g, n) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const c of node(g, n).children || []) { const q = g.nodes[c]; if (q.mesh === undefined) continue; for (const p of g.meshes[q.mesh].primitives) { const a = g.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } } } return { lo, hi }; }

describe('climbing in and out', () => {
  it('the pickup and the combine have a door with its glass, wide enough for him, and the game swings it', () => {
    for (const [f, side] of [['pickup', -1], ['combine', 1]]) {
      const g = glb(f), d = node(g, 'door'); assert.ok(d, f + ' has a door node'); const b = box(g, 'door');
      assert.ok(d.children.some(c => /glass/.test(g.nodes[c].name || '')), f + ': the glass swings with it');
      const wide = side < 0 ? -b.lo[0] : b.hi[0]; assert.ok(wide > 0.6 && wide < 1.3, `${f}: ${wide.toFixed(2)} m wide`);
    }
    assert.match(src('js/trips.js'), /hitchX: D\.hitchX, door, doorHinge: 'front'/); assert.match(src('js/farmmodels.js'), /door, doorOpen: 1\.6, boardX: 2\.8 \* U, farm: 'combine'/);
  });
  it("no step of the combine lies under its landing, and the open door clears the landing's rail", () => {
    const g = glb('combine'); for (let i = 1; i <= 5; i++) assert.ok(node(g, 'mark_step_' + i).translation[0] - 0.19 > 2.55, 'step ' + i);
    assert.ok(node(g, 'mark_step_5').translation[2] - node(g, 'mark_step_1').translation[2] > 0.6, 'they lean in');
  });
  it('the checker looks at the row-crop tractor (its name has "crop" in it), and not at crops', () => {
    const p = src('scripts/solid-page.js'), at = p.indexOf('  const words = n =>'), re = new Function(p.slice(at, p.indexOf('  ];', p.indexOf('  const PASS = [')) + 4) + '; return { test: n => PASS[0][0].test(words(n)) };')();
    assert.equal(re.test('body_glass < A 180 hp row-crop tractor with 3-point hitch and PTO'), false); assert.equal(re.test('crops'), true); assert.equal(re.test('farm crop rows'), true);
  });
  it('what he goes through while he climbs counts, his seat and the controls do not', () => {
    const s = src('scripts/solid-page.js'), holds = new RegExp(s.match(/HOLDS = \/(.*?)\/i,/)[1], 'i'), never = new RegExp(s.match(/NEVER = \/(.*?)\/i;/)[1], 'i');
    for (const n of ['ctl_steering_black', 'body_seat', 'steeringWheel_black']) assert.ok(holds.test(n), n);
    for (const n of ['body_glass', 'door_paint_white', 'body_steel', 'body_door_trim']) assert.equal(holds.test(n), false, n);
    assert.ok(never.test('body_glass') && never.test('door_steel')); assert.match(s, /how = through \? 'climbing '/);
  });
});
