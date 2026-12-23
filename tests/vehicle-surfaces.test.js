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
const OWN = /^(bits|glass|windshield|lamp_\w+|chrome|screen|gauges?|gauge_face|reflector\w*|gauges|wicker\w*|hole|red_line|drawn|plug_red|lock_red|pto_yellow|switch_yellow|scv_\d)$/;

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
