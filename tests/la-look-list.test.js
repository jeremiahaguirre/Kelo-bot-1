// LA's look list: every palm planting gets the Blender palm, the lobby fig's real size, the deck boards' real size, the
// station hall's furniture off the ways he walks, and tiled textures at real size on a mesh that is joined to nothing.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, k = src.indexOf('{', src.indexOf(')', i)); for (let j = k; ; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) return src.slice(i, j + 1); } };

describe('LA look list', () => {
  it('both palm plantings (the streets and the ones asked for later) take the Blender palm', () => {
    const mesh = (fx) => ({ isInstancedMesh: true, userData: fx ? { fx } : {}, geometry: 'drawn', computeBoundingSphere() {} });
    const F = 'palm fronds (GPU sway)', kids = [mesh(), mesh(F), { userData: {} }, mesh(), mesh(F)];
    const c = { laWorld: { group: { children: kids } }, natureWhenLoaded: (k, f) => f({}), naturePalmGeometries: () => ({ trunk: 'T', crown: 'C' }), perfInstanceBounds() {} };
    vm.runInNewContext(fn(rd('naturemodels.js'), 'natureLaPalms') + ';natureLaPalms();', c);
    assert.deepEqual([0, 1, 3, 4].map(i => kids[i].geometry), ['T', 'C', 'T', 'C']);
  });
  it('fig.glb is 1.8 m tall and stands on y = 0', () => {
    const b = fs.readFileSync(path.join(ROOT, 'assets/models/nature/fig.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    let lo = 1e9, hi = -1e9; const names = j.nodes.map(n => n.name);
    j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; lo = Math.min(lo, a.min[1]); hi = Math.max(hi, a.max[1]); }));
    ['fig_leaves', 'fig_stems', 'fig_pot', 'fig_soil'].forEach(n => assert.ok(names.includes(n), n));
    assert.ok(Math.abs(lo) < 0.005 && Math.abs(hi - 1.8) < 0.09, `${lo}..${hi}`);
  });
  it('the hall: chairs, bins, plants and the pillar stand inside it, clear of the ways through', () => {
    const st = rd('lastation.js'), c = { LA_U: 1.6 }; vm.runInNewContext(st.match(/const LA_STATION_HALL = \{[\s\S]*?\n\};/)[0] + st.match(/function laHallHalf.*/)[0] + fn(rd('lamap.js'), 'laHallPlan') + ';this.half = laHallHalf; this.f = laHallPlan;', c);
    const R = { x0: 294.528, x1: 325.312, z0: 105.664, z1: 156.864 }; R.cx = (R.x0 + R.x1) / 2; R.cz = (R.z0 + R.z1) / 2;
    const P = c.f(R), all = [...P.seats, ...P.bins, ...P.plants, P.pillar];
    assert.equal(P.seats.length, 48);
    // (door to door along cz, and to cz + 2 from the plaza: a metre clear of the furthest line)
    all.forEach(q => assert.ok(Math.abs(q.x - (R.x0 + 15.3)) < c.half(q.z - R.cz) - 0.8, `through the bent glass: ${JSON.stringify(q)}`));
    all.forEach(q => { assert.ok(q.x > R.x0 + 0.6 && q.x < R.x1 - 0.6 && q.z < R.z1 - 0.6, JSON.stringify(q)); assert.ok(q.z > R.cz + 2 + 1.6 || q.z < R.cz - 2.1 - 1.6, `in the way: ${q.z - R.cz}`); });
    P.bins.forEach(b => P.seats.forEach(s => assert.ok(Math.hypot(b.x - s.x, b.z - s.z) > 0.7, 'a bin in a chair')));
  });
  it('the deck: 140 mm boards with 6 mm gaps, the picture 2.24 m square', () => {
    const m = rd('lamap.js').match(/const LA_DECK = (\{[^}]+\})/), D = vm.runInNewContext('(' + m[1] + ')');
    assert.ok(Math.abs(D.boards * D.board - 2.24) < 1e-9 && D.gap >= 0.003 && D.gap <= 0.01);
  });
  it('a tiled material on a single mesh is laid out at real size too', () => {
    const THREE = require('three'), c = { THREE }, s = rd('latrain.js');
    vm.runInNewContext(fn(s, 'laTileUVs') + fn(s, 'laTileOne') + ';this.f = laTileOne;', c);
    const o = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 40), new THREE.MeshStandardMaterial()); o.material.userData.laTile = 4; o.updateMatrixWorld(true);
    c.f(o, new THREE.Matrix4());
    const uv = o.geometry.attributes.uv; let lo = 1e9, hi = -1e9; for (let i = 0; i < uv.count; i++) { lo = Math.min(lo, uv.getY(i)); hi = Math.max(hi, uv.getY(i)); }
    assert.ok(Math.abs(hi - lo - 10) < 1e-6, `${hi - lo} repeats over 40 units`);
  });
  it('the arcade: his hands go to the stick and the buttons where the model has them, the left hand to the left one', () => {
    const A = vm.runInNewContext('(' + rd('lacoast.js').match(/const LA_ARCADE = (\{[^}]+\})/)[1] + ')');
    const b = fs.readFileSync(path.join(ROOT, 'assets/models/items/arcade-cabinet.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    const node = n => j.nodes.find(q => q.name === n), box = n => { const lo = [9, 9, 9], hi = [-9, -9, -9]; j.meshes[node(n).mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i]); hi[i] = Math.max(hi[i], a.max[i]); } }); return { lo, hi }; };
    A.stick.forEach((v, i) => assert.ok(Math.abs(v - node('Stick').translation[i]) < 0.005, 'stick ' + i));
    const B = box('Buttons'); assert.ok(A.button[0] > B.lo[0] && A.button[0] + 0.13 < B.hi[0] && A.button[2] < B.hi[2] && Math.abs(A.button[1] - B.hi[1]) < 0.03, JSON.stringify(B));
    assert.ok(A.stick[0] < A.button[0], 'he faces -z: his left is -x');
    const C = box('Cabinet'); assert.ok(Math.abs(C.hi[1] - 1.8) < 0.09 && Math.abs(C.hi[0] - C.lo[0] - 0.7) < 0.035, 'real size'); assert.ok(A.stand > C.hi[2] + 0.2, 'he stands clear of the panel');
  });
});
