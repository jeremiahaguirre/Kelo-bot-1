'use strict';
// js/shaderwarm.js: more lamps on than ever before. Every lit shader counts the lamps, so all of them were made anew in
// the frame the extra ones came on (1.3 s, his first print). Now the shaders for more are made first, over frames; the
// extra lamps wait for them and the lamps that were on stay on. A lamp at zero takes no place.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('../node_modules/three');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'shaderwarm.js'), 'utf8');

function game() {
  const timers = [], ctx = vm.createContext({ THREE, console, document: { hidden: false }, timers });
  vm.runInContext(`
    var window = globalThis, t = 0, performance = { now: () => (t += 0.01) }, setTimeout = f => { timers.push(f); };
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), postComposer = null, keloShaderWarmup = { frame: 1 };
    var compiledFor = [], made = new Map();
    var renderer = { info: { programs: [] }, properties: { get: () => ({}) }, getRenderTarget: () => null, setRenderTarget() {},
      compile(g, cam, target) { let n = 0; target.traverseVisible(o => { if (o.isPointLight && o.layers.test(cam.layers)) n++; }); g.children.forEach(o => { compiledFor.push(n); const k = o.material.uuid + n; if (!made.has(k)) { made.set(k, 1); this.info.programs.push({ isReady: () => true, getUniforms() {} }); } }); } };
    var lamp = i => { const l = new THREE.PointLight(0xffffff, i); scene.add(l); return l; };
    var drawn = () => { let n = 0; scene.traverseVisible(o => { if (o.isPointLight && o.layers.test(camera.layers)) n++; }); return n; };
    var alight = L => L.filter(l => l.layers.test(camera.layers)).length;
    for (let i = 0; i < 40; i++) scene.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()));
  `, ctx);
  vm.runInContext(src, ctx);
  return { run: c => vm.runInContext(c, ctx), timers };
}

describe('steady lamps while playing', () => {
  it('the count stays as it is until every shader for more lamps is there, then the extra lamps come on', async () => {
    const g = game();
    g.run('var first = [lamp(5), lamp(5), lamp(5)]; steadyLightsFrame(camera);');
    assert.equal(g.run('drawn()'), 4, 'three and one spare');
    g.run('var more = [lamp(5), lamp(5), lamp(5)]; steadyLightsFrame(camera, true);');
    assert.deepEqual([g.run('drawn()'), g.run('alight(first)'), g.run('alight(more)')], [4, 3, 1]);
    let frames = 0;
    while (g.run('steadyLights.goal !== null') && frames < 500) {
      assert.equal(g.run('steadyLightsFrame(camera, true), drawn()'), 4, 'every picture meanwhile has the old count');
      assert.equal(g.run('alight(first)'), 3);
      g.timers.splice(0).forEach(f => f()); await new Promise(r => setImmediate(r)); frames++;
    }
    assert.ok(frames > 3 && frames < 500, 'over frames: ' + frames);
    assert.ok(g.run('compiledFor.every(n => n === 7)'), 'made for the larger count'); assert.equal(g.run('made.size'), 40);
    g.run('steadyLightsFrame(camera, true);');
    assert.deepEqual([g.run('drawn()'), g.run('alight(first) + alight(more)'), g.run('steadyLights.held.size')], [7, 6, 0]);
  });
  it('lamps at zero need no more room, and one that is turned up takes the place of one at zero', () => {
    const g = game();
    g.run('var a = [lamp(5), lamp(5), lamp(5)]; steadyLightsFrame(camera); var z = [lamp(0), lamp(0), lamp(0)]; steadyLightsFrame(camera, true);');
    assert.deepEqual([g.run('drawn()'), g.run('alight(a)'), g.run('steadyLights.goal')], [4, 3, null]);
    g.run('z[2].intensity = 4; steadyLightsFrame(camera, true);');
    assert.deepEqual([g.run('drawn()'), g.run('alight([z[2]])'), g.run('alight(a)'), g.run('steadyLights.goal')], [4, 1, 3, null]);
  });
  it('behind the black (not in play) the count grows at once, as before; what is not drawn yet is then made for it', async () => {
    const g = game();
    g.run('lamp(1); steadyLightsFrame(camera); lamp(1); lamp(1); lamp(1); steadyLightsFrame(camera);');
    assert.equal(g.run('steadyLights.want.point'), 5); assert.equal(g.run('steadyLights.held.size'), 0);
    const h = game();
    h.run('lamp(1); steadyLightsFrame(camera); steadyLightsFrame(camera, true); lamp(1); lamp(1); steadyLightsFrame(camera); compiledFor.length = 0; steadyLightsFrame(camera, true);');
    for (let i = 0; i < 500 && h.run('steadyLights.goal !== null'); i++) { h.timers.splice(0).forEach(f => f()); await new Promise(r => setImmediate(r)); }
    assert.ok(h.run('compiledFor.length === 40 && compiledFor.every(n => n === 4)'), h.run('compiledFor.length + ": " + compiledFor[0]'));
    assert.equal(h.run('steadyLightsFrame(camera, true), steadyLights.goal'), null, 'once');
    const la = game(); // LA drawn for the first time in the tunnel's dark
    la.run('lamp(1); steadyLightsFrame(camera); var laTrip = { building: false, warming: true }; var in_ = [lamp(1), lamp(1), lamp(1)]; steadyLightsFrame(camera, true);');
    assert.deepEqual([la.run('steadyLights.want.point'), la.run('alight(in_)')], [5, 3]);
  });
  it('BUG-646: behind the black a world that has its count grows for lamps that shine, not for those at zero', () => {
    const g = game();
    g.run('var on = [lamp(5), lamp(5)], off = [lamp(0), lamp(0), lamp(0)]; steadyLightsFrame(camera);');
    assert.equal(g.run('steadyLights.want.point'), 6, 'counted for the first time: all of them, and one spare');
    g.run('var train = [lamp(3), lamp(3)]; steadyLightsFrame(camera);');
    assert.deepEqual([g.run('steadyLights.want.point'), g.run('drawn()'), g.run('alight(on) + alight(train)')], [6, 6, 4], 'one at zero waits, all that shine are on');
    g.run('off.forEach(l => { l.intensity = 2; }); steadyLightsFrame(camera);');
    assert.deepEqual([g.run('steadyLights.want.point'), g.run('alight(on) + alight(train) + alight(off)')], [8, 7], 'at night they need the room');
    const h = game(); h.run('shaderWarmFirst.hold = true; lamp(1); steadyLightsFrame(camera); lamp(0); lamp(0); lamp(0); steadyLightsFrame(camera);');
    assert.equal(h.run('steadyLights.want.point'), 5, 'before the first picture as ever');
  });
  it('BUG-164: in the tunnel nothing is prepared beside the trip, not for no lamps and not for the count without the train\'s', () => {
    for (const dark of [true, false]) {
      const g = game();
      g.run(`lamp(1); steadyLightsFrame(camera); shaderWarmFrame(1e4); compiledFor.length = 0; var laTrip = { building: false, warming: false, dark: ${dark} };
        for (let i = 0; i < 3; i++) scene.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()));
        for (let i = 0; i < 20; i++) shaderWarmFrame(2e4 + i * 1e3);
        var laCam = new THREE.PerspectiveCamera(); laCam.layers.set(5); lamp(1).layers.set(5); steadyLightsFrame(laCam, true); lamp(1).layers.set(5); lamp(1).layers.set(5); steadyLightsFrame(laCam, true);`);
      assert.equal(g.run('compiledFor.length > 0'), !dark, 'the everyday preparing');
      assert.equal(g.run('steadyLights.goal === null'), dark, 'the count grows at once in the dark, over frames in the light');
      if (dark) assert.ok(g.run('steadyLights.want.point') >= 3);
    }
  });
  it('home and Los Angeles each have their own count, and the stand-ins fill both', () => {
    const g = game();
    g.run('var a = [lamp(1), lamp(1), lamp(1)]; steadyLightsFrame(camera); var laCam = new THREE.PerspectiveCamera(); laCam.layers.set(5);');
    g.run('var b = lamp(1); b.layers.set(5); steadyLightsFrame(laCam);');
    const seen = c => g.run('{ let n = 0; scene.traverseVisible(o => { if (o.isPointLight && o.layers.test(' + c + '.layers)) n++; }); n; }');
    assert.equal(seen('laCam'), 2, 'one and a spare');
    g.run('b.visible = false; steadyLightsFrame(laCam, true);'); assert.equal(seen('laCam'), 2, 'its lamp off: still two');
    g.run('steadyLightsFrame(camera, true);'); assert.equal(seen('camera'), 4);
    assert.equal(g.run('steadyLights.goal'), null);
  });
});
