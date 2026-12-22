'use strict';
// The wheeled tools of the road jobs (js/pushtools.js, BUG-103) and the shop trolley (js/loadingbays.js, BUG-104): real size, his
// hands on their grips, never in his arms, never on a Storehouse shelf. Measured from the shipped models and the whole game bundle.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox.js');
const ROOT = path.resolve(__dirname, '..'), U = 1.6;
const { run } = loadBundle();
const json = s => JSON.parse(run(`JSON.stringify(${s})`));
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function glb(file) {
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/buildings', file));
  const j = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  const bounds = names => {
    const min = [9e9, 9e9, 9e9], max = [-9e9, -9e9, -9e9];
    const walk = (i, on) => {
      const n = j.nodes[i], here = on || names.includes(n.name);
      if (here && n.mesh !== undefined) j.meshes[n.mesh].primitives.forEach(p => {
        const a = j.accessors[p.attributes.POSITION], t = n.translation || [0, 0, 0];
        for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a.min[k] + t[k]); max[k] = Math.max(max[k], a.max[k] + t[k]); }
      });
      (n.children || []).forEach(c => walk(c, here));
    };
    j.scenes[0].nodes.forEach(i => walk(i, false));
    return { min, max, size: [0, 1, 2].map(k => max[k] - min[k]) };
  };
  return bounds;
}
const within = (a, b, pc, what) => assert.ok(Math.abs(a / b - 1) <= pc, `${what}: ${a.toFixed(3)} against ${b}`);

test('real sizes: wheelbarrow, plate compactor, walk-behind roller, all standing on the ground', () => {
  const b = glb('push-barrow.glb'), c = glb('push-compactor.glb'), r = glb('push-roller.glb');
  const B = b(['body', 'wheel']);
  within(B.size[2], 1.492, 0.05, 'wheelbarrow length'); within(B.size[0], 0.648, 0.05, 'width'); within(B.max[1], 0.686, 0.05, 'height');
  within(b(['wheel']).size[1], 0.406, 0.05, '16 in wheel');
  within(c(['body', 'wheel']).size[0], 0.50, 0.05, 'plate width');
  const R = r(['body', 'drum_rear', 'drum_front']);
  within(R.size[2], 2.2, 0.05, 'roller length'); within(R.size[0], 0.762, 0.05, 'width'); within(R.max[1], 0.96, 0.05, 'height');
  within(r(['drum_front']).size[1], 0.4, 0.05, 'drum');
  for (const [n, a] of [['barrow', B], ['compactor', c(['body', 'wheel'])], ['roller', R]]) assert.ok(Math.abs(a.min[1]) < 0.012, n + ' on the ground: ' + a.min[1]);
});

test('real sizes: wheelie bin (240 L) and hand truck (Harper 50T60)', () => {
  const B = glb('push-bin.glb')(['body', 'wheel']), H = glb('push-handtruck.glb')(['body', 'wheel']);
  within(B.max[1], 1.07, 0.05, 'bin height'); within(B.size[0], 0.58, 0.05, 'width'); within(B.size[2], 0.74, 0.05, 'depth');
  within(H.max[1], 1.27, 0.05, 'hand truck height'); within(H.size[0], 0.508, 0.05, 'width');
  within(glb('push-handtruck.glb')(['wheel']).size[1], 0.254, 0.05, '10 in wheels');
  for (const b of [B, H]) assert.ok(Math.abs(b.min[1]) < 0.012, 'on the ground: ' + b.min[1]);
});

test('his hands\' places are on each model\'s own grips', () => {
  for (const [key, T] of Object.entries(json('PUSH_TOOLS'))) {
    const j = glb(T.file)(['body']);
    assert.ok(j.min[2] <= 0 && j.min[2] > -0.08, key + ': the grips are at its origin');
    assert.ok(T.grip[0] < -j.min[0] + 0.01 && T.grip[1] < j.max[1] + 0.01, key);
  }
});

test('which names are pushed, and that they are on no Storehouse shelf', () => {
  const key = n => run(`pushToolKey(${JSON.stringify(n)})`);
  assert.equal(key('A wheelbarrow'), 'barrow');
  assert.equal(key('A plate compactor'), 'compactor');
  assert.equal(key('A walk-behind road roller'), 'roller');
  for (const n of ['A single-drum vibratory soil compactor', 'A tandem roller', 'A hand tamper', 'A toy wheelbarrow', 'A paint roller', 'A sturdy shovel', '']) assert.equal(key(n), null, n);
  run(`state.belongings.push({ name: 'A wheelbarrow', at: 1 }, { name: 'A sturdy shovel', at: 1 })`);
  const shelf = json('storeShelfOwned().map(i => i.name)');
  assert.ok(shelf.includes('A sturdy shovel') && !shelf.includes('A wheelbarrow'));
});

test('the barrow: handles up empties it, at his hands\' height it rolls with its legs off the ground', () => {
  const T = json('PUSH_TOOLS.barrow'), at = th => json(`pushGripAt(PUSH_TOOLS.barrow, ${th})`);
  assert.ok(Math.abs(at(0)[0] - T.grip[1] * U) < 1e-6 && Math.abs(at(0)[1] + T.axle[1] * U) < 1e-6);
  const y = T.grip[1] - T.axle[0], carry = Math.asin((T.carry - T.axle[0]) / Math.hypot(y, T.axle[1])) - Math.atan2(y, T.axle[1]);
  const legs = Math.sin(carry) * (T.axle[1] - T.other) - T.axle[0] * (Math.cos(carry) - 1) * -1;
  assert.ok(legs > 0.04, 'legs up ' + legs);
  // emptied: the grips still within his arms (shoulder 1.66 units up, arm 0.71), the tray's front wall past level
  const [gy] = at(run('PUSH_TIP'));
  assert.ok(Math.hypot(gy - 1.66, T.hold, T.grip[0] * U - 0.33) < 0.71, 'grips at ' + gy);
});

test('striper and sprayer cart: real size, on the ground, wheeled like the others', () => {
  const s = glb('push-striper.glb'), p = glb('push-sprayer.glb'), S = s(['body', 'wheel', 'wheel_front']), P = p(['body', 'wheel', 'wheel_front']);
  within(S.size[2], 1.684, 0.05, 'striper length'); within(S.size[0], 0.660, 0.05, 'width'); within(S.max[1], 1.03, 0.05, 'height');
  assert.ok(P.max[1] > 0.88 + 0.2 && P.size[0] > 0.585, 'a 205 L drum stands on the cart');
  for (const b of [S, P]) assert.ok(Math.abs(b.min[1]) < 0.012, 'on the ground: ' + b.min[1]);
  const T = json('PUSH_TOOLS'), W = { barrow: 'push-barrow.glb', compactor: 'push-compactor.glb', roller: 'push-roller.glb', striper: 'push-striper.glb', sprayer: 'push-sprayer.glb', bin: 'push-bin.glb', handtruck: 'push-handtruck.glb' };
  for (const k in W) { const b = glb(W[k])(['body', 'wheel', 'wheel_front', 'drum_rear', 'drum_front']); within(b.size[0], T[k].wide, 0.05, k + ' as wide as its route is planned for'); assert.ok(b.max[2] <= T[k].long + 0.01, k + ' no longer than planned: ' + b.max[2]); }
  assert.equal(run(`pushToolKey('A walk-behind line striper (airless)')`), 'striper');
  assert.equal(run(`pushToolKey('An asphalt distributor (emulsion sprayer cart)')`), 'sprayer');
  assert.match(src('js/roadworks.js'), /await holdJobTool\(RW_GEAR\[gearKey\]\.re, pose\)/);
});

test('new ones wait on dry ground, him behind them too, and none stands in another', () => {
  for (const places of ['PUSH_HOME', 'PUSH_POST']) {
    const H = json(places), T = json('PUSH_TOOLS'), pts = {};
    assert.deepEqual(Object.keys(H).sort(), Object.keys(T).sort());
    for (const k in H) {
      pts[k] = [];
      for (let d = -1.5; d <= T[k].long * U; d += 0.1) for (const e of [-1, 0, 1]) {
        const x = H[k].x + Math.sin(H[k].ry) * d + Math.cos(H[k].ry) * e * T[k].wide / 2 * U, z = H[k].z + Math.cos(H[k].ry) * d - Math.sin(H[k].ry) * e * T[k].wide / 2 * U;
        // (at home they stand on the paved yard between the Storehouse and the Workshop)
        if (places === 'PUSH_POST') assert.ok(run(`getIslandGroundHeight(${x}, ${z})`) > -0.05, `${places} ${k}: water or shore at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        if (d >= 0) pts[k].push([x, z]);
      }
    }
    for (const a in pts) for (const b in pts) if (a < b) assert.ok(Math.min(...pts[a].map(p => Math.min(...pts[b].map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))) > 0.08, `${places}: ${a} and ${b}`);
  }
});

test('nothing wheeled goes into his arms, and the jobs wait until he has it', () => {
  assert.match(src('js/items3d.js'), /keptOnItsWheels\(object3d\.userData\.itemName\)\) object3d = null/);
  for (const f of ['js/groundwork.js', 'js/landscape.js']) assert.match(src(f), /await holdJobTool\(st\.tool, st\.pose\)/, f);
  assert.ok(!/setCarriedObject\(buildItemModel3D\(how === 'barrow'/.test(src('js/projects.js')));
});

test('the shop trolley: both hands on its handle from before it moves until it is parked', () => {
  const s = src('js/loadingbays.js'), at = p => { const i = s.indexOf(p); assert.ok(i > 0, p); return i; };
  assert.ok(at('choreReach(() => trolleyGrips(t))') < at('t.pushing = pushed = true'));
  assert.ok(s.indexOf('choreLetGo()', at('await trolleyRollHome(bay)')) > 0);
  const G = json(`(() => { const t = { group: new THREE.Group() }; t.group.position.set(3, 1, 5); t.group.rotation.y = 0.7; const g = trolleyGrips(t), f = [Math.cos(0.7), -Math.sin(0.7)]; const m = [(g.l.x + g.r.x) / 2 - 3, (g.l.z + g.r.z) / 2 - 5]; return { along: m[0] * f[0] + m[1] * f[1], y: g.l.y - 1, apart: Math.hypot(g.l.x - g.r.x, g.l.z - g.r.z), left: (g.l.x - g.r.x) * f[1] - (g.l.z - g.r.z) * f[0] }; })()`);
  assert.ok(Math.abs(G.along + 0.6 * U) < 1e-3 && Math.abs(G.y - 0.9 * U) < 1e-3 && Math.abs(G.apart - 0.4 * U) < 1e-3);
  assert.ok(G.left < 0, 'arms not crossed: ' + G.left);
});
