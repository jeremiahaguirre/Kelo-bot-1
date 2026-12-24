// The steps he takes inside a cab, between the top step and the seat, and the doorways they need (BUG-541)
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function glb(name) { const b = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles', name + '.glb')), n = b.readUInt32LE(12); return JSON.parse(b.slice(20, 20 + n).toString()); }
const node = (g, n) => g.nodes.find(q => q.name === n);
function box(g, n) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const c of node(g, n).children || []) { const q = g.nodes[c]; if (q.mesh === undefined) continue; for (const p of g.meshes[q.mesh].primitives) { const a = g.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } } } return { lo, hi }; }
const cab = src('js/kelo-cab.js'), take = re => { const m = cab.match(re); assert.ok(m, String(re)); return m[0]; };
const T = new Function('smoothstep', take(/const KELO_CAB_IN = \{[\s\S]*?\n\};/) + take(/function keloCabInsideKeys[\s\S]*?\n    \}/) + take(/function keloCabInsideTurn[^\n]*/) + 'return { KELO_CAB_IN, keloCabInsideKeys, keloCabInsideTurn };')(k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); });

const PLANTS = ['crusher', 'screenplant'];   // (no seat: he works from their platform on his feet)
describe('steps inside a cab', () => {
  it('the key times run from 0 to 1, one for each point, in and out', () => {
    for (const out of [false, true]) for (const [n, m] of [[1, 2], [2, 2], [3, 1]]) {
      const k = T.keloCabInsideKeys(n, m, out); assert.equal(k.length, n + m + 2); assert.equal(k[0], 0); assert.ok(Math.abs(k[k.length - 1] - 1) < 1e-9);
      for (let i = 1; i < k.length; i++) assert.ok(k[i] > k[i - 1]);
    }
  });
  it('he turns from the cab side to the seat without going back or jumping', () => {
    const ks = T.keloCabInsideKeys(2, 2, false), ts = [0, 0, 0, 0.2, 0.85, 1]; let was = 0;
    for (let u = 0; u <= 1.0001; u += 0.01) { const t = T.keloCabInsideTurn(ts, ks, Math.min(1, u)); assert.ok(t >= was - 1e-9 && t - was < 0.08, `${u.toFixed(2)}: ${t}`); was = t; }
    assert.ok(Math.abs(was - 1) < 1e-6);
  });
  it('each step inside stands on that cab\'s floor, nearer the seat than the last', () => {
    for (const f in T.KELO_CAB_IN) { if (PLANTS.includes(f)) continue; const g = glb(f), at = n => { const q = node(g, n), p = [...q.translation]; const up = g.nodes.find(o => (o.children || []).includes(g.nodes.indexOf(q))); if (up && up.name === 'house') up.translation.forEach((v, i) => { p[i] += v; }); return p; };
      const h = at('mark_hpoint'), fl = at('mark_floor_heel')[1]; let far = 1e9;
      for (const p of T.KELO_CAB_IN[f]) { assert.ok(Math.abs(p.foot[1] - fl) < 0.02, `${f}: floor ${fl}, foot ${p.foot[1]}`); const d = Math.abs(p.hip[2] - h[2]); assert.ok(d < far, f); far = d; }
    }
  });
  it('the crusher and the screening plant: a ladder on the left up to the service platform, and a stand at its control levers', () => {
    for (const f of PLANTS) { const g = glb(f), m = n => { const q = node(g, 'mark_' + n); assert.ok(q, f + ': ' + n); return q.translation; }, st = m('stand'), n = f === 'crusher' ? 3 : 4, P = T.KELO_CAB_IN[f];
      let was = 0; for (let i = 1; i <= n; i++) { const t = m('step_' + i); assert.ok(t[1] - was <= 0.4 && t[1] - was > 0.25, `${f}: tread ${i} at ${t[1]}`); assert.ok(t[2] < st[2] - 0.25, 'outside the platform'); assert.ok(Math.abs(t[0] - P[0].foot[0]) < 0.02, 'under where he steps off'); was = t[1]; }
      assert.ok(st[1] - was <= 0.42, 'the last one up');
      let far = 1e9; for (const p of P) { assert.ok(Math.abs(p.foot[1] - st[1]) < 0.001, f + ': on the platform'); const d = Math.hypot(p.hip[0] - st[0], p.hip[2] - st[2]); assert.ok(d < far); far = d; }
      for (const s of ['L', 'R']) { const q = m('grip_' + s); assert.ok(q[0] - st[0] > 0.2 && q[0] - st[0] < 0.45 && q[1] - st[1] > 0.9 && q[1] - st[1] < 1.15, `${f}: lever ${s} ${q}`); } }
    assert.match(src('js/kelo-cab.js'), /C\.basket = stand && g && C\.steps\.length && !KELO_CAB_IN\[drawn\]/);   // (the balloon's rim is not theirs)
  });
  it('the compact tractor: its filler is on the saddle tanks, out where he can stand beside it with the hose', () => {
    assert.match(src('js/fuelhose.js'), /farmcompact: \[\[0\.43, 0\.9, 1\], \[0\.43, 0\.9, -1\]\]/);
    assert.match(src('tools/blender/vehicles/compact.py'), /box\(\.36, \.50, \.72, 1\.02, \.24, \.48, D/);
  });
  it('the row-crop tractor: a doorway half a metre wide in front of the mudguard, its door on the back edge with its glass', () => {
    const g = glb('tractor'), d = node(g, 'door'), b = box(g, 'door'), rear = node(g, 'wheel_RL');
    assert.ok(b.hi[0] >= 0.49, 'wide: ' + b.hi[0]); assert.ok(b.lo[0] > -0.03, 'hinged at the back'); assert.ok(d.children.some(c => /glass/.test(g.nodes[c].name || '')));
    // (open, the door stands across at its hinge: ahead of the tyre and the mudguard round it, 1.02 m, at the height of its lower edge)
    const y = b.lo[1] - rear.translation[1], guard = rear.translation[0] + Math.sqrt(1.02 ** 2 - y ** 2); assert.ok(d.translation[0] - 0.03 > guard - 0.02, `${d.translation[0]} ${guard}`);
    assert.match(src('js/farmmodels.js'), /fronts, door, doorOpen: 1\.6, boardX: -0\.2 \* U, farm: 'tractor'/);
  });
  it('the excavator is entered beside its doorway, not through the windscreen; the paver\'s steps lie outside its deck', () => {
    const e = glb('excavator'), d = node(e, 'door').translation[0], s = node(e, 'mark_step_1').translation[0]; assert.ok(s > d + 0.3 && s < d + 1.2, `step at ${s}`);
    const p = glb('paver'); assert.ok(Math.abs(node(p, 'mark_step_2').translation[2]) > 1.3);
  });
  it('the compact tractor has a model of its own: an open platform ahead of the rear tyre, reached from its side by one step', () => {
    const g = glb('compact'), s = node(g, 'mark_step_1').translation, w = node(g, 'wheel_RL').translation; assert.ok(s[0] - w[0] > 0.62 + 0.2, 'clear of the tyre'); assert.ok(Math.abs(s[2]) > 0.6);
    for (const n of ['steeringWheel', 'mark_hpoint', 'mark_floor_heel', 'mark_grab_L', 'mark_pedal_clutch', 'mark_pedal_throttle', 'hitch', 'wheel_FL', 'wheel_FR', 'wheel_RR']) assert.ok(node(g, n), n);
    assert.match(src('js/vehicleglb.js'), /fn: 'farm2CompactModel', file: 'compact\.glb'/);
  });
  it('the paver\'s column and the excavator\'s left arm rest fold out of his way: his trunk passes clear of the column and his legs of the travel levers', () => {
    const F = new Function(take(/const KELO_CAB_FOLD = \{[\s\S]*?\n\};/) + 'return KELO_CAB_FOLD;')(), rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    // (the rim's nearest point to him, the wheel in its own y-z plane, 0.178 m: tilted round its foot)
    const p = glb('paver'), w = node(p, 'ctl_steering'), a0 = 2 * Math.atan2(w.rotation[2], w.rotation[3]), foot = rot(...F.paver.at, a0), near = t => { const c = rot(-foot[0], -foot[1], t), r = rot(0, 0.178, a0 + t); return w.translation[0] + foot[0] + c[0] - Math.abs(r[0]); };
    const front = T.KELO_CAB_IN.paver[1].hip[0] + 0.18 / 1.6; assert.ok(near(0) < front, 'upright it is in his way: ' + near(0)); assert.ok(near(F.paver.turn) > front + 0.05, `folded ${near(F.paver.turn)}, his front ${front}`);
    const e = glb('excavator'), c = node(e, 'ctl_console_L'), j = e.nodes.indexOf(node(e, 'ctl_joy_L')), lv = node(e, 'ctl_travel_L').translation[0]; assert.ok(c && c.children.includes(j), 'the joystick goes with the arm rest');
    for (const q of T.KELO_CAB_IN.excavator) assert.ok(lv - 0.085 - (q.hip[0] + 0.18 / 1.6) > 0.03, 'clear of the levers');
  });
});
