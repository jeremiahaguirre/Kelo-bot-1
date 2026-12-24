'use strict';
// What the vehicles are made of (js/vehiclesurfaces.js): every material of every Blender vehicle is known, and tyres are
// recognised by their shape with the right size round.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'assets/models/vehicles');
const { run, ctx } = loadReal();
const json = f => { const b = fs.readFileSync(path.join(DIR, f)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))); };
// kept as the model draws them: they shine, glow or show something
const OWN = /^(bits|glass|windshield|lamp_\w+|glow_\w+|chrome|screen|gauges?|gauge_face|reflector\w*|gauges|hole|red_line|drawn|plug_red|lock_red|pto_yellow|switch_yellow|scv_\d)$/;

it('every vehicle material has a real surface, or is one that keeps its own look', () => {
  const left = [];
  for (const f of fs.readdirSync(DIR)) for (const m of json(f).materials) { const key = run(`vehicleSurfaceOf(${JSON.stringify(m.name)})`); if (key) assert.ok(run(`Boolean(SURFACES[${JSON.stringify(key)}])`), key); else if (!OWN.test(m.name)) left.push(f + ':' + m.name); }
  assert.deepEqual(left, []);
  for (const [n, k] of [['tyre', 'rubber'], ['seat', 'vinyl'], ['seat_cloth', 'canvas'], ['paint_blue', 'paint'], ['steel', 'steel'], ['alu', 'aluminium'], ['glass', null]]) assert.equal(run(`vehicleSurfaceOf('${n}')`), k);
});
it('a tyre knows its axle and its size; a plate is not one', () => {
  const t = JSON.parse(run(`(() => { const T = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 40)); vehicleTyreShape(T, 'pickup.glb'); const B = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 0.5)); vehicleTyreShape(B, 'x.glb'); return JSON.stringify([T.userData.tyre, B.userData.tyre || null, T.geometry.attributes.keloTyre.getX(5)]); })()`));
  assert.equal(t[0].axle, 2); assert.ok(Math.abs(t[0].R - 0.4) < 0.005 && Math.abs(t[2] - t[0].R) < 1e-6); assert.equal(t[1], null);
});
it('the hub of a loaded tyre stays where it was: only its shader knows it is flat', () => {
  const sh = run(`(() => { const m = new THREE.MeshStandardMaterial(); vehicleTyreMaterial(m, { axle: 2, R: 0.4, give: 0.05 }); const s = { uniforms: {}, vertexShader: '#include <common>\\nvoid main(){\\n#include <begin_vertex>\\n}' }; m.onBeforeCompile(s); return JSON.stringify([s.uniforms.keloTyreGive.value, s.vertexShader.includes('attribute vec2 keloTyre'), s.vertexShader.includes('kOver'), m.customProgramCacheKey()]); })()`);
  assert.deepEqual(JSON.parse(sh), [0.05, true, true, 'keloTyre2']);
});
it('the rim of a drawn wheel shows its face to the outside, its dish on the side of its nuts (BUG-255: there was a hole in every wheel)', () => {
  const [z, out] = JSON.parse(run(`(() => { const g = hvRimGeos(0.55, 0.32)[0], P = g.attributes.position, I = g.index, v = [0, 1, 2].map(() => new THREE.Vector3()); let z = 0, far = 0; for (let i = 0; i < P.count; i++) if (Math.abs(P.getZ(i)) > Math.abs(far) && Math.hypot(P.getX(i), P.getY(i)) < 0.1) far = P.getZ(i);
    for (let i = 0; i < I.count; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(P, I.getX(i + k))); z += v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).z; } return JSON.stringify([z, far]); })()`));
  assert.ok(z > 0, `the faces look ${z > 0 ? 'out' : 'in'}`); assert.ok(out > 0, `the hub stands ${out} m out`);
  // the barrel round it is seen from inside: its faces look to the axle
  const inward = JSON.parse(run(`(() => { const g = hvRimGeos(0.55, 0.32)[1], P = g.attributes.position, I = g.index, v = [0, 1, 2].map(() => new THREE.Vector3()); let s = 0; for (let i = 0; i < I.count; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(P, I.getX(i + k))); const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])), c = v[0].clone().add(v[1]).add(v[2]); s += n.x * c.x + n.y * c.y; } return s; })()`));
  assert.ok(inward < 0, 'the barrel faces the axle');
});

it('cab glass is clear: the sun does not light a pale tint up into milk before him, in any vehicle file', () => {
  let n = 0;
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.glb'))) for (const m of json(f).materials.filter(m => m.name === 'glass')) {
    const [r, g, b, a] = m.pbrMetallicRoughness.baseColorFactor; n++;
    const c = run(`(() => { const m = new THREE.MeshStandardMaterial({ transparent: true, opacity: ${a}, metalness: 0 }); m.name = 'glass'; m.color.setRGB(${r}, ${g}, ${b}); const c = vglbMaterial(m); return { haze: c.opacity * (1 - c.metalness) * Math.max(c.color.r, c.color.g, c.color.b), shine: c.metalness, through: 1 - c.opacity, clear: c.transparent }; })()`);
    assert.ok(c.clear && c.haze < 0.04 && c.through >= 0.8 && c.shine > 0.3, `${f}: ${JSON.stringify(c)}`);   // (before: a haze of 0.17)
  }
  assert.ok(n >= 12, `${n} files with cab glass`);
});
