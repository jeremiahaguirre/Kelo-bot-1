'use strict';
// The town lampposts and the promenade's lights clear the buildings (Jeremiah, 2026-12-15: lamps went
// through the NetNode, Bean & Byte and Post Office fronts, and a very bright light shone at the NetNode and
// Post Office doors). Measured from the Blender models' own bounds: every mesh of each building model
// (fronts, awnings, canopies, steps, flagpole) at its place in the world, and the cafe's patio umbrellas.
// Also: the turquoise RC drone that circled over the roofs is gone.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'assets', 'models', 'buildings');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const U = 1.6; // world units a metre

function readGlb(file) {
  const buf = fs.readFileSync(path.join(DIR, file));
  assert.strictEqual(buf.readUInt32LE(0), 0x46546c67, 'glTF magic');
  return JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
}
// 4x4 column-major helpers (enough for node TRS)
function trs(n) {
  if (n.matrix) return n.matrix.slice();
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1];
}
function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
// World boxes [x0, y0, z0, x1, y1, z1] of every mesh primitive in `file`, its origin at (ox, oy, oz)
function meshBoxes(file, ox, oy, oz) {
  const g = readGlb(file), out = [];
  const visit = (ni, parent) => {
    const n = g.nodes[ni], m = mul(parent, trs(n));
    if (n.mesh !== undefined) g.meshes[n.mesh].primitives.forEach(p => {
      const a = g.accessors[p.attributes.POSITION];
      const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        const v = [i & 1 ? a.max[0] : a.min[0], i & 2 ? a.max[1] : a.min[1], i & 4 ? a.max[2] : a.min[2]];
        const w = [0, 1, 2].map(r => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]);
        for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], w[k]); b[k + 3] = Math.max(b[k + 3], w[k]); }
      }
      out.push({ file, node: n.name, box: [ox + b[0] * U, oy + b[1] * U, oz + b[2] * U, ox + b[3] * U, oy + b[4] * U, oz + b[5] * U] });
    });
    (n.children || []).forEach(c => visit(c, m));
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  (g.scenes[g.scene || 0].nodes).forEach(ni => visit(ni, I));
  return out;
}
const gap2D = (a, b) => Math.hypot(Math.max(0, a[0] - b[3], b[0] - a[3]), Math.max(0, a[2] - b[5], b[2] - a[5]));
const gap3D = (p, b) => Math.hypot(Math.max(0, b[0] - p[0], p[0] - b[3]), Math.max(0, b[1] - p[1], p[1] - b[4]), Math.max(0, b[2] - p[2], p[2] - b[5]));

// Where the game puts each building model: the town shops at TOWN_BUILDINGS (js/agent.js), the house, the
// Storehouse and the museum at SITE.layout (js/sitedata.js); none is turned, each 1.6 units a metre.
const agent = read('js/agent.js');
const TB = {};
for (const k of ['cafe', 'cyber', 'post_office']) {
  const m = agent.match(new RegExp(`\\n  ${k}: \\{ x: (-?[\\d.]+), z: (-?[\\d.]+)`));
  assert.ok(m, `TOWN_BUILDINGS.${k}`);
  TB[k] = { x: +m[1], z: +m[2] };
}
const ctx = {}; vm.createContext(ctx);
vm.runInContext(read('js/sitedata.js') + '\nthis.SITE = SITE;', ctx);
const L = ctx.SITE.layout;
const SITES = [
  ['cafe.glb', TB.cafe], ['netnode.glb', TB.cyber], ['post-office.glb', TB.post_office],
  ['house.glb', L.house], ['storehouse.glb', L.storehouse], ['museum.glb', L.museum]
];
const scene = read('js/scene.js');
// The cafe's patio sets (buildCafe3D): x cx - 1.3 S and cx + 1.6 S, z cz + 2.2 S
assert.ok(/\[cx - 1\.3 \* S, cx \+ 1\.6 \* S\]\.forEach\(\(ux, ui\) => \{\n\s+const uz = cz \+ 2\.2 \* S/.test(scene), 'patio set spots as measured');
const S = 2.4;
const BOXES = [].concat(
  ...SITES.map(([f, p]) => meshBoxes(f, p.x, 0, p.z)),
  meshBoxes('cafe-patio-set.glb', TB.cafe.x - 1.3 * S, 0, TB.cafe.z + 2.2 * S),
  meshBoxes('cafe-patio-set.glb', TB.cafe.x + 1.6 * S, 0, TB.cafe.z + 2.2 * S)
);
const lampSrc = scene.match(/\[(\[-?[\d.]+, -?[\d.]+\](?:, \[-?[\d.]+, -?[\d.]+\])*)\]\.forEach\(\(\[lx, lz\], li\)/);
assert.ok(lampSrc, 'the lamppost spots in js/scene.js');
const LAMPS = JSON.parse('[' + lampSrc[1] + ']');
const LAMP = meshBoxes('town-lamppost.glb', 0, 0, 0).reduce((b, m) => [0, 1, 2, 3, 4, 5].map(i => (i < 3 ? Math.min : Math.max)(b[i], m.box[i])), [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);

test('the building models measured are where the game shows them (live: NetNode front z 4.65-7.19)', () => {
  const nn = BOXES.filter(b => b.file === 'netnode.glb' && /^front/.test(b.node));
  const zMax = Math.max(...nn.map(b => b.box[5]));
  assert.ok(Math.abs(zMax - 7.19) < 0.02, `NetNode front reaches z ${zMax.toFixed(2)}`);
  assert.ok(LAMP[4] > 7 && LAMP[4] < 7.6, `the lamppost is ${(LAMP[4] / U).toFixed(2)} m tall`);
});

test('every lamppost (post, globe and base) clears every building model, awning, canopy and patio umbrella', () => {
  assert.strictEqual(LAMPS.length, 7);
  const bad = [];
  LAMPS.forEach(([x, z]) => {
    const lb = [x + LAMP[0], LAMP[1], z + LAMP[2], x + LAMP[3], LAMP[4], z + LAMP[5]];
    let near = Infinity, what = '';
    BOXES.forEach(b => { const g = gap2D(lb, b.box); if (g < near) { near = g; what = `${b.file} ${b.node}`; } });
    if (near < 0.3) bad.push(`(${x}, ${z}) ${near.toFixed(2)} from ${what}`);
  });
  assert.deepStrictEqual(bad, [], 'lampposts closer than 0.3 units to a building model');
});

test('the promenade posts keep off Garden Lane and NetNode Lane, and on the promenade\'s landward edge', () => {
  const lanes = [[-13.4, 1.6], [4.65, 2.0]];
  LAMPS.filter(([, z]) => z > 0).forEach(([x, z]) => {
    lanes.forEach(([lx, w]) => assert.ok(Math.abs(x - lx) - w / 2 - LAMP[3] > 0.3, `(${x}, ${z}) clear of the lane at x ${lx}`));
    // Shore Promenade: z 6.5, 2.4 wide (z 5.3 to 7.7); the posts stand at or just off its north edge
    assert.ok(z >= 4.4 && z <= 5.4, `(${x}, ${z}) on the landward edge`);
  });
});

test('no street lamp stands on the promenade, and the promenade\'s lights are in the lampposts\' globes, clear of the shops', () => {
  const roads = read('js/roads.js');
  const set = roads.match(/const VALLEY_LIGHT_ROADS = new Set\(\[([^\]]*)\]\)/);
  assert.ok(set && !/shore_promenade/.test(set[1]), 'the Shore Promenade has no street lamps (they stood in the shop fronts)');
  const lighting = read('js/lighting.js');
  const m = lighting.match(/townLamp: \{ intensity: ([\d.]+), distance: ([\d.]+), decay: ([\d.]+), height: ([\d.]+) \}/);
  assert.ok(m, 'KELO_LIGHTING.lamps.townLamp');
  const [I, dist, decay, h] = m.slice(1).map(Number);
  // the light is in the globe (the light node light_town_lamp, 4.08 m up)
  const node = readGlb('town-lamppost.glb').nodes.find(n => n.name === 'light_town_lamp');
  assert.ok(Math.abs(node.translation[1] * U - h) < 0.02, `light ${h} units up, the globe's middle ${(node.translation[1] * U).toFixed(2)}`);
  // As bright on the path under it as a street lamp (16 cd at 3.6 units), within 10%, decay 2 (physical)
  const street = 16 / (3.6 * 3.6), here = I / (h * h);
  assert.ok(decay === 2 && Math.abs(here / street - 1) < 0.1, `${here.toFixed(2)} vs ${street.toFixed(2)} on the ground below`);
  assert.ok(dist > h && dist < 2 * h, `reach ${dist}`);
  assert.ok(/valleyStreetLightsAddLamps\(lampSpots\.filter\(sp => sp\.z > 0\)/.test(scene), 'the promenade posts take the pooled lights');
  // Each light at least 2.5 units (1.5 m) from every building mesh, so no wall or glass by it is blown out
  LAMPS.filter(([, z]) => z > 0).forEach(([x, z]) => {
    const p = [x, h, z];
    const near = Math.min(...BOXES.map(b => gap3D(p, b.box)));
    assert.ok(near >= 2.5, `light at (${x}, ${z}) is ${near.toFixed(2)} units from a building`);
  });
});

test('the turquoise RC drone no longer circles over the town', () => {
  const ng = read('js/nextgen-world.js');
  assert.ok(!/rcDrone/.test(ng) && !/0x38bdf8, metalness: 0\.6/.test(ng), 'no drone mesh or flight loop');
  assert.ok(/droneFlights: 0/.test(read('js/nextgen-data.js')), 'its save counter stays (old saves load)');
});
