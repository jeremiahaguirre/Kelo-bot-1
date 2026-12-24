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

it('the lamps of a vehicle file are dark until they are set, then lit, and only what is a lamp', () => {
  // every file's lamp corners have the colours the shader knows (look.py lamp_white, lamp_red, lamp_amber)
  const K = { white: [0.906, 0.878, 0.761], red: [0.576, 0.012, 0.012], amber: [0.914, 0.341, 0.004] }, has = f => {
    const b = fs.readFileSync(path.join(DIR, f)), j = json(f), bin = 28 + b.readUInt32LE(12), hit = new Set();
    for (const me of j.meshes) for (const p of me.primitives) { if (j.materials[p.material].name !== 'bits' || p.attributes.COLOR_0 === undefined) continue; const a = j.accessors[p.attributes.COLOR_0], v = j.bufferViews[a.bufferView], at = bin + (v.byteOffset || 0) + (a.byteOffset || 0); assert.equal(a.componentType, 5121); for (let i = 0; i < a.count; i++) { const o = at + i * (v.byteStride || 4), c = [0, 1, 2].map(k => b[o + k] / 255); for (const n in K) if (Math.hypot(...c.map((q, k) => q - K[n][k])) < 0.006) hit.add(n); } }
    return hit;
  };
  for (const f of ['pickup', 'dumptruck', 'mixer', 'graintruck', 'lowloader', 'tractor', 'tractor4wd', 'combine', 'compact', 'dozer', 'grader', 'excavator', 'roller', 'paver']) { const h = has(f + '.glb'); assert.ok(h.has('white') && (f === 'paver' || h.has('red') || h.has('amber')), `${f}: ${[...h]}`); }
  const r = run(`(() => { const g = new THREE.Group(), mk = (name, o = {}) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; const q = new THREE.Mesh(new THREE.BufferGeometry(), vglbMaterial(m)); q.userData.vglb = true; g.add(q); return q.material; };
    const bits = mk('bits', { vertexColors: true }), glow = mk('glow_white', { emissive: 0x737373 }), red = mk('lamp_red', { emissive: 0xff0000 }), seat = mk('seat', { emissive: 0x111111 }), sh = { uniforms: {}, vertexShader: '#include <common>\\n#include <begin_vertex>', fragmentShader: '#include <common>\\n#include <emissivemap_fragment>' }; bits.onBeforeCompile(sh);
    const look = () => [sh.uniforms.vglbLit.value, glow.emissiveIntensity, red.emissiveIntensity, seat.emissiveIntensity], out = [look()]; vglbLampsSet(g, true); out.push(look()); vglbLampsSet(g, false); out.push(look()); return { out, put: /vglbLit/.test(sh.fragmentShader) && /vVglbLamp =/.test(sh.vertexShader) }; })()`);
  assert.ok(r.put); assert.deepEqual([...r.out[0]], [0, 0, 0, 1]); assert.deepEqual([...r.out[2]], [0, 0, 0, 1]); assert.equal(r.out[1][0], 1); assert.ok(r.out[1][1] > 1 && r.out[1][2] > 0.5 && r.out[1][3] === 1, JSON.stringify(r.out[1]));
});

it('the moon in a cab\'s glass is a glint, no star; a puff of dust gives no light of its own by night', () => {
  const r = run(`(() => { const m = new THREE.MeshStandardMaterial({ transparent: true }); m.name = 'glass'; const sh = { fragmentShader: '#include <lights_fragment_end>' }; vglbMaterial(m).onBeforeCompile(sh); const was = skyDarkness, L = c => c.r + c.g + c.b, puff = d => { skyDarkness = () => d; _vehDustPool.forEach(p => { p.active = false; }); _vehEmitPuff(0, 0, 0, 0xbae6fd, 1, 1, 0, 0, 0); return L(_vehDustPool.find(p => p.active).mesh.material.color); };
    try { return { glass: sh.fragmentShader, day: puff(0), night: puff(1) }; } finally { skyDarkness = was; } })()`);
  assert.match(r.glass, /directSpecular = min/); assert.ok(r.night < r.day * 0.2, JSON.stringify([r.day, r.night]));
});
