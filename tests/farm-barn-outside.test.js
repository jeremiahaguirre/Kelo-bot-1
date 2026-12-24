// The big barn from outside (assets/models/farm/barn.glb, js/farminside.js): few triangles and surfaces in the picture, everything else drawn only with its inside
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm/barn.glb')), n = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + n)), src = fs.readFileSync(path.join(__dirname, '../js/farminside.js'), 'utf8');
const L = []; J.nodes.forEach(q => (q.children || []).forEach(c => { const m = J.nodes[c]; if (m.mesh !== undefined) J.meshes[m.mesh].primitives.forEach(p => L.push({ node: q.name, mat: J.materials[p.material].name, tris: J.accessors[p.indices].count / 3 })); }));
const sum = f => L.filter(f).reduce((a, q) => a + q.tris, 0), tag = q => (/~([ih])$/.exec(q.mat) || [])[1] || 'out';
test('what shows from outside is a small part of the barn', () => {
  assert.ok(sum(() => true) > 40000); assert.ok(sum(q => tag(q) === 'out' && q.mat !== 'own.shade') < 7000, String(sum(q => tag(q) === 'out'))); assert.ok(sum(q => tag(q) === 'h') < 2500);
  assert.equal(L.filter(q => /^frame__/.test(q.node) && tag(q) !== 'i').length, 0, 'the timber frame is inside');
});
test('few surfaces: the plain paint in one, and the roof, glass, ramp, gutters, shade', () => {
  assert.deepStrictEqual([...new Set(L.filter(q => tag(q) === 'out').map(q => q.mat.replace(/^paintedwood\..*/, 'paintedwood')))].sort(), ['concrete.sill', 'galvanised.galv', 'own.glass', 'own.roof', 'own.shade', 'paintedwood']);
});
test('its shadow is thrown by one plain shape', () => { const t = sum(q => q.mat === 'own.shade'); assert.ok(t > 200 && t < 1000, String(t)); });
test('the inside, and the herd in it, are drawn only for a camera in there or before an open door', () => {
  assert.match(src, /I\.drawn = inside \|\| \(out < FARM_IN\.seeOpen && \(\(D\.s > 0 && L\.z > 14\.9\) \|\| \(D\.n > 0 && L\.z < -14\.9\)\)\)/);
  assert.match(fs.readFileSync(path.join(__dirname, '../js/farm2view.js'), 'utf8'), /farmInHides\(s\)\) \{[^}]*return; \}/);
});
