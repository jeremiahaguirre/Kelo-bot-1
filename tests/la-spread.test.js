'use strict';
// LA's palms and brush by distance (js/laland.js laSpread): near ones whole, far ones plain, none in the picture lost, and the shadow picture
// gets every one whose shadow can fall in it.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, runInCtx } = require('./harness');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'laland.js'), 'utf8');

function world() {
  const ctx = createGameContext([]); ctx.T3 = require('three');
  runInCtx(ctx, `THREE = T3; var camera = new THREE.PerspectiveCamera(), sunLight = new THREE.DirectionalLight(); sunLight.shadow.camera.right = 46;`);
  runInCtx(ctx, src.match(/class LaUndrawn [\s\S]*?const LA_SPREAD = [\s\S]*?\n {4}\}\n/)[0]);
  return c => runInCtx(ctx, c);
}
it('every plant in the picture once, near or far, none behind the lens; the solid ones stay whole for whoever walks into them', () => {
  const run = world();
  run(`
    var W = { group: new THREE.Group(), ticks: [] }, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 20, 1), new THREE.MeshStandardMaterial(), 400), m = new THREE.Matrix4();
    for (let i = 0; i < 400; i++) im.setMatrixAt(i, m.makeTranslation((i % 20) * 30 - 300, 0, Math.floor(i / 20) * 30 - 300));
    im.castShadow = true; im.userData.farGeo = new THREE.PlaneGeometry(1, 20); W.group.add(im);
    var at = (x, z) => { camera.position.set(x, 5, z); sunLight.target.position.set(x, 0, z); sunLight.position.set(x + 140, 50, z); W.spreads.forEach(f => f()); };
    var show = laSpread(W, W.group, im, { near: 100, seen: 350, keep: true });
    var spots = k => Array.from({ length: show[k].count }, (_, i) => { show[k].getMatrixAt(i, m); return [m.elements[12], m.elements[14]]; });`);
  for (const [x, z, turn] of [[0, 0, 0], [0, 0, 0.2], [0, 0, 2.4], [140, -80, -1.2], [-290, 200, -0.8]]) {   // (turned alone, at the same place, it is looked at anew)
    run(`camera.rotation.set(0, ${turn}, 0); at(${x}, ${z})`);
    const near = JSON.parse(run('JSON.stringify(spots(0))')), far = JSON.parse(run('JSON.stringify(spots(1))')), d = p => Math.hypot(p[0] - x, p[1] - z);
    assert.ok(near.length && near.every(p => d(p) < 100) && far.every(p => d(p) >= 100 && d(p) < 350));
    const drawn = [...near, ...far].map(String), all = Array.from({ length: 400 }, (_, i) => [(i % 20) * 30 - 300, Math.floor(i / 20) * 30 - 300]).filter(p => d(p) < 350), want = all.length;
    assert.equal(new Set(drawn).size, drawn.length, 'none twice');
    // (50 degrees high, as wide as high: 25 to each side; a third more is kept beside it)
    const seen = all.filter(p => { const a = Math.atan2(-(p[0] - x), -(p[1] - z)) - turn; return d(p) < 40 || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.6; }); assert.ok(seen.length > 20);
    seen.forEach(p => assert.ok(drawn.includes(String(p)), p + ' is in the picture'));
    // the sun stands low in the east: whatever lies within 46 north or south of the middle can throw its shadow in
    const lanes = [run('show[0].userData.lane'), run('show[1].userData.lane')], cast = [...near.slice(0, lanes[0]), ...far.slice(0, lanes[1])].map(String);
    all.filter(p => Math.abs(p[1] - z) < 46 && Math.abs(p[0] - x) < 60).forEach(p => assert.ok(cast.includes(String(p)), p + ' casts'));
    assert.ok(cast.length < want, 'not all of them');
    [...near, ...far].filter(p => d(p) > 40 && !cast.includes(String(p))).forEach(p => { const a = Math.atan2(-(p[0] - x), -(p[1] - z)) - turn; assert.ok(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.3, p + ' is behind the lens'); });
  }
  assert.equal(run('im.count'), 400);
  assert.equal(run('im.onBeforeRender(); im.count'), 0, 'it is not drawn');
  assert.equal(run('im.onAfterRender(); im.count'), 400);
  assert.equal(run('var c = show[0].count; show[0].onBeforeShadow(); var s = show[0].count; show[0].onAfterShadow(); s === show[0].userData.lane && show[0].count === c'), true);
  assert.equal(run('show[1].geometry === im.userData.farGeo && show[0].geometry === im.geometry'), true);
});
