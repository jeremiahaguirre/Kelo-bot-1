'use strict';
// LOOK-5, js/signlamps.js: the lamps at the signs outside
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { ctx, run } = loadBundle();
const ask = code => { run(`globalThis.__o = JSON.stringify((() => { ${code} })())`); return JSON.parse(ctx.__o); };
const box = f => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/buildings', f)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), lo = [9, 9, 9], hi = [-9, -9, -9];
  j.nodes.forEach(n => { if (n.mesh === undefined) return; const t = n.translation || [0, 0, 0]; j.meshes[n.mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i] + t[i]); hi[i] = Math.max(hi[i], a.max[i] + t[i]); } }); });
  return { lo, hi, mats: j.materials.map(m => m.name) };
};
test('the lamps have their real sizes, and a glass that lights', () => {
  const n = box('sign-gooseneck.glb'), f = box('sign-flood.glb'), b = box('sign-bar.glb');
  assert.ok(Math.abs(n.hi[0] - n.lo[0] - 0.356) < 0.003, 'a 14 in shade'); assert.ok(n.hi[2] > 0.44 && n.hi[2] < 0.56 && Math.abs(n.lo[2]) < 0.002, `its reach ${n.hi[2]} m, from the wall`);
  assert.ok(Math.abs(f.hi[0] - f.lo[0] - 0.36) < 0.003 && f.lo[1] < -0.05 && f.hi[1] < 0.35, 'the flood lamp on its foot, the foot in the ground');
  assert.ok(Math.abs(b.hi[0] - b.lo[0] - 1) < 0.001 && b.hi[2] < 0.35);
  [n, f, b].forEach(q => assert.ok(q.mats.includes('sign_lamp_lens')));
});
test('every sign in the table is a sign the game makes, and none of the lamps is a light of the engine', () => {
  const src = fs.readdirSync(path.join(__dirname, '../js')).filter(f => f.endsWith('.js') && f !== 'signlamps.js').map(f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8')).join('\n');
  for (const t of ["KELO-1'S WORKSHOP", 'KELO-1 WORKSHOP  •  NORTH YARD', 'NORTH BUILDING  •  FABRICATION', 'HANGAR & ASSEMBLY', 'HANGAR 2  •  ASSEMBLY & PARKING', 'GARAGE HALL', 'BEAN & BYTE CAFE', 'NETNODE // CYBER', 'POST OFFICE · HUB', 'STOREHOUSE · AS/RS', 'KELO-1 MUSEUM OF ART & IDEAS', 'KELO-1 CONCRETE & ASPHALT', 'WASHOUT', 'KELO-1 READY-MIX', 'KELO-1 STONE QUARRY'])
    assert.ok(src.includes(t) && run(`Boolean(signLampOf(${JSON.stringify(t)}))`), t);
  assert.equal(run(`signLampOf('00.0 t')`), null);
  assert.ok(!/new THREE\.\w*Light\(/.test(fs.readFileSync(path.join(__dirname, '../js/signlamps.js'), 'utf8')));
});
test('goosenecks hang over the board on its wall, a flood lamp stands before the board on the ground, in even rows', () => {
  const r = ask(`const s = (w, h, make) => ({ w, h, make }); return { neck: signLampPlan(s(7.2, 0.95, { thick: 0.02, arms: [] }), 1, SIGN_LAMPS[0]), shop: signLampPlan(s(2.8, 0.42, { thick: 0.02, arms: [[0, 0.03]] }), 2.4, SIGN_LAMPS[6]), flood: signLampPlan(s(6, 1.1, { thick: 0.05 }), 1, SIGN_LAMPS[7], -3.8) };`);
  assert.deepEqual(r.neck.xs.map(x => +x.toFixed(3)), [-2.4, 0, 2.4]); assert.ok(r.neck.foot.y > 0.475 && r.neck.lamp.y > 0.475 && Math.abs(r.neck.foot.z + 0.02) < 1e-9);
  assert.ok(Math.abs(r.shop.w - 6.72) < 1e-9 && Math.abs(r.shop.back - 0.12) < 1e-9 && r.shop.n === 0);
  assert.equal(r.flood.foot.y, -3.8); assert.ok(r.flood.lamp.z > 1 && r.flood.lamp.y < -3); assert.deepEqual(r.flood.xs, [-1.5, 1.5]);
});
test("the plants' flood lamps stand clear of the truck loop and of every road", () => {
  const r = ask(`const P = SITE.plants, W = P.weighbridge, X = P.washout; return [[P.gate.x - 3, P.gate.z + 9], [P.gate.x + 12, P.gate.z + 7], [W.x + W.l / 2 + 4, W.z + 6], [X.x - 2, X.z + 6]].map(([x, z]) => [1.9, 1.6, 1.3, 1.0].find(o => [-1.5, 1.5].every(d => signLampClear(x + d, z + 0.17 + o))) || 0);`);
  r.forEach((o, i) => assert.ok(o >= 1, `sign ${i}: ${o}`));
});
test('the lamps are one draw a material and the light on boards and walls one for four sheets, not one a kind and part; the mirror behind the whole front wall is not drawn', () => {
  const s = fs.readFileSync(path.join(__dirname, '../js/signlamps.js'), 'utf8'), h = fs.readFileSync(path.join(__dirname, '../js/house.js'), 'utf8');
  assert.ok(!/InstancedMesh/.test(s) && /by\.forEach\(\(B, n\) =>/.test(s) && /i \+= 4/.test(s));
  const THREE = require('three'), places = new Function('THREE', 'SIGN_LAMP', s.slice(s.indexOf('function signLampPlaces('), s.indexOf('function signLampsBake(')) + 'return signLampPlaces;')(THREE, { u: 1.6 });
  const S = (kind, plan) => ({ ry: 0.3, frame: new THREE.Matrix4().makeRotationY(0.3).setPosition(5, 2, 1), spec: { kind }, plan }), foot = { y: 0.5, z: 0 };
  const r = [places(S('bar', { w: 4, foot }), 'arm').length, places(S('bar', { w: 4, foot }), 'bar').length, places(S('neck', { w: 7, foot, xs: [-2, 0, 2] }), 'lamp').length];
  assert.deepEqual(r, [2, 1, 3]);
  assert.match(h, /H\.frame\.visible = !\(camera\.position\.z > H\.at\.z \+ 1 && [^;]*houseFrontWall\.mat\.opacity > 0\.995\)/);
  // (nor are they drawn while no sign with lamps is in the lens)
  const lens = new Function('THREE', 'signLamps', 'camera', s.slice(s.indexOf('const signLens ='), s.indexOf('function signLampsFrame(')) + 'return signLampsInLens();'), cam = new THREE.PerspectiveCamera(50, 1.6, 0.1, 900); cam.updateMatrixWorld();
  const list = z => ({ list: [{ on: true, at: new THREE.Vector3(0, 0, z), plan: { w: 4 } }] });
  assert.equal(lens(THREE, list(-40), cam), true); assert.equal(lens(THREE, list(60), cam), false);
});
