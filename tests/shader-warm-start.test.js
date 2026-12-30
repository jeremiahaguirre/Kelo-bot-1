'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/shaderwarm.js before the first picture: every material is asked for the moment the world stands, the game runs a few frames
// with nothing drawn, what has come since is prepared with the lamps as they are then, the finished shaders are taken up in slices, and only then is the world drawn
const src = ['picturestandins.js', 'shaderwarm.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
function make({ slow = 0, noAsync = false } = {}) {
  const timers = [], hooks = [], log = [];
  const ctx = vm.createContext({ timers, hooks, log, console, document: { hidden: false }, slow, noAsync });
  vm.runInContext(`
    var window = globalThis, t = 1000, performance = { now: () => t };
    function setTimeout(f, ms) { timers.push({ f, at: t + ms }); }
    function keloEveryFrame(f) { hooks.push(f); }
    class Group { constructor() { this.children = []; this.userData = {}; } add(o) { this.children.push(o); o.parent = this; } }
    class PointLight extends Group { constructor() { super(); this.isPointLight = true; this.layers = { test: () => true, enableAll() {} }; this.position = { set() {} }; } }
    var THREE = { Group, PointLight, SpotLight: PointLight }, scene = Object.assign(new Group(), { onBeforeRender() {}, traverse() {}, traverseVisible() {} }), camera = { layers: {} };
    var postComposer = null, keloShaderWarmup = { t0: 1000, ms: null, frame: null };
    var linked = [], programs = Array.from({ length: 6 }, (_, i) => ({ isReady: () => i !== 5 || t >= 1400, getUniforms() { t += 7; linked.push(i); } }));
    var renderer = { info: { programs, render: { frame: 4 } }, properties: { get: () => ({}) }, target: null, getRenderTarget() { return this.target; }, setRenderTarget(x) { this.target = x; }, compile() {} };
    if (!noAsync) renderer.compileAsync = () => Promise.resolve();
    var asked = 0; renderer.compile = () => { if (!asked++) log.push('prepared'); };
    function renderWorld() { log.push('drawn'); }
  `, ctx);
  vm.runInContext(src, ctx);
  // (the promise in the start, run by hand: prepared, then slices)
  vm.runInContext('function frame(ms) { t += ms; hooks.forEach(f => f(t)); renderWorld(); }', ctx);
  return { run: c => vm.runInContext(c, ctx), log, timers };
}
const settle = () => new Promise(r => setImmediate(r));

describe('shaders are ready before the first picture', () => {
  it('draws nothing until they are, then draws; the shaders are taken up in slices', async () => {
    const g = make();
    g.run('SHADER_WARM.START_MS = 12; shaderWarmHold();');
    assert.deepEqual(g.log, ['prepared'], 'asked for at once, not when the frames run evenly');
    g.run('frame(500); frame(16);'); await settle();
    assert.equal(g.run('linked.length'), 0, 'the first uneven frames only run the game'); assert.deepEqual(g.log, ['prepared']);
    g.run('frame(16);');
    await settle();
    const first = g.run('linked.length');
    assert.ok(first >= 1 && first < 5, 'a slice, not all at once: ' + first);
    for (let i = 0; i < 300 && !g.log.includes('drawn'); i++) { g.run('{ const x = timers.shift(); if (x.at > t + 1000) timers.push(x); else x.f(); t += 1; }'); await settle(); if (g.run('!shaderWarmFirst.hold')) g.run('frame(16)'); }
    assert.equal(g.run('linked.length'), 6); assert.ok(g.run('t') >= 1400, 'one still being made by the driver is waited for');
    assert.deepEqual([...g.log].slice(0, 2), ['prepared', 'drawn']);
    assert.equal(g.run('keloShaderWarmup.frame'), 4); assert.ok(g.run('keloShaderWarmup.ms') > 0);
  });
  it('the skin he wears is there at the first picture: it is waited for with the other models, while their pictures and shaders go on', async () => {
    const g = make(); g.run('SHADER_WARM.START_MS = 12; let skin = 2500; function keloSkinWaiting() { return t < skin; } shaderWarmHold(); for (let i = 0; i < 6; i++) frame(16);');
    assert.equal(g.run('shaderWarmFirst.frames'), -1, 'the lamps and the buildings settle meanwhile');
    for (let i = 0; i < 3000 && g.run('shaderWarmFirst.hold'); i++) { g.run('{ const x = timers.shift(); if (x.at > t + 1000) timers.push(x); else x.f(); t += 1; }'); await settle(); if (g.run('t') < 2400 && g.run('linked.length') > 0) g.taken = true; }
    g.run('frame(16)'); assert.ok(g.log.includes('drawn')); assert.ok(g.run('t') >= 2500, 'not before he is dressed: ' + g.run('t')); assert.ok(g.taken, 'shaders taken up while his file is on its way');
  });
  it('the lens has taken its place behind him before the first picture; another view, a flight or his own view is left alone', () => {
    const cam = `var state = { cameraMode: 'follow' }, exploreCam = { ready: true, driving: true, fly: null, lastMs: 1 }, x = 9, dts = [], lookRoof = { at: 5 };
      camera.position = { x, clone() { return { x: this.x, distanceTo: o => Math.abs(o.x - was.x), copy(o) { this.x = o.x; } }; } }; camera.updateMatrixWorld = () => {};
      var was = null, clone = camera.position.clone; camera.position.clone = function () { return was = clone.call(this); };
      function exploreCameraUpdate() { dts.push(t - exploreCam.lastMs); exploreCam.lastMs = t; camera.position.x *= 0.7; log.push('lens'); return true; }`;
    const g = make(); g.run(cam + 'shaderWarmHold(); shaderWarmRelease(); renderWorld();');
    assert.ok(g.run('camera.position.x') < 0.01, 'there: ' + g.run('camera.position.x'));
    assert.ok(g.run('dts.every(d => d === SHADER_WARM.LENS.STEP_MS)') && g.run('dts.length') < g.run('SHADER_WARM.LENS.STEPS'), 'in even steps, and no more than it takes');
    assert.equal(g.log.lastIndexOf('lens') < g.log.indexOf('drawn'), true); assert.equal(g.run('lookRoof.at'), 0, 'the roofs are asked anew');
    for (const other of ["state.cameraMode = 'explore'", 'exploreCam.fly = {}', 'exploreCam.ready = false']) { const h = make(); h.run(cam + other + '; shaderWarmHold(); shaderWarmRelease();'); assert.equal(h.log.includes('lens'), false, other); }
    // (far from town a flight to him has begun: it is over at once, and the lens begins above him)
    const f = make(); f.run(cam + `THREE.Vector3 = function () {}; exploreCam.cur = { target: 70 }; exploreCam.fly = { follow: true, ms: 900, ran: () => 0 }; var controls = { target: { copy(v) { this.at = v; } } };
      function exploreOffset() { return 5; } camera.position.copy = v => ({ add: o => { camera.position.x = 0; log.push('put ' + (v + o)); } });
      const step = exploreCameraUpdate; exploreCameraUpdate = () => { if (exploreCam.fly && exploreCam.fly.ran() >= exploreCam.fly.ms) exploreCam.fly = null; return step(); }; shaderWarmHold(); shaderWarmRelease();`);
    assert.equal(f.log.filter(l => l === 'put 75').length, 1); assert.equal(f.run('controls.target.at'), 70); assert.equal(f.run('exploreCam.fly'), null);
    // (a trip has the lens: its own frame does not touch the view's clock)
    const k = make(); k.run(cam + "exploreCameraUpdate = () => { log.push('lens'); return true; }; shaderWarmHold(); shaderWarmRelease();"); assert.equal(k.log.filter(l => l === 'lens').length, 1);
    assert.equal(k.run('keloShaderWarmup.frame'), 4);
  });
  it('counts from the start with the lamps this home had last time, and keeps what it has now for the next start', () => {
    const src = `var store = {}, localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } };
      renderer.compile = () => { if (!asked++) log.push('lamps ' + steadyLights.want.point); };`;
    const start = 'shaderWarmHold(); for (let i = 0; i < 5; i++) frame(16);';
    const g = make(); g.run(src + start); assert.deepEqual(g.log, ['lamps 15'], 'a first visit: a new game has 14 and one to spare');
    const h = make(); h.run(src + `store.kelo1_start_lamps = '{"point":22,"spot":0}';` + start); assert.deepEqual(h.log, ['lamps 22']);
    for (const bad of ['{', '{"point":-1,"spot":0}', '{"point":9999,"spot":0}', 'null', '7']) { const k = make(); k.run(src + `store.kelo1_start_lamps = ${JSON.stringify(bad)};` + start); assert.deepEqual(k.log, ['lamps 15'], bad); }
    // (at the release: the lamps there are, one to spare; the stand-ins are not counted)
    g.run(`steadyLightsCounted = () => true; steadyLights.known = Array.from({ length: 9 }, () => new PointLight()); shaderWarmRelease();`);
    assert.equal(g.run('store.kelo1_start_lamps'), '{"point":10,"spot":0}');
  });
  it('sends the pictures that are there while the frames settle, the others once the shaders are taken up', async () => {
    const g = make();
    g.run(`var P = new Map(), of = o => { if (!P.has(o)) P.set(o, {}); return P.get(o); }; renderer.properties.get = of;
      renderer.initTexture = x => { log.push(x.n); of(x).__version = x.version; };
      var mat = (n, image) => ({ version: 0, map: { isTexture: true, n, version: 1, image } }), here = mat('here', {}), late = mat('late', null), all = [here, late];
      scene.traverseVisible = f => all.forEach(material => f({ material })); scene.traverse = () => {};
      getUniforms = 0; programs.forEach(p => { p.isReady = () => true; p.getUniforms = () => { log.push('shader'); }; });
      renderer.compile = () => { if (!asked++) log.push('asked'); all.forEach(m => { of(m).uniforms = {}; }); };
      shaderWarmHold(); for (let i = 0; i < 3; i++) frame(16); late.map.image = {};`);
    for (let i = 0; i < 4; i++) await settle();
    assert.deepEqual([...g.log].filter((x, i, l) => x !== l[i - 1]), ['asked', 'here', 'shader', 'late']);
  });
  it('prepares each material once for each kind of object, and counts the lamps anew right before the first picture', () => {
    const g = make();
    g.run(`var handed = [], m1 = { n: 1 }, m2 = { n: 2 }, geo = { attributes: { normal: {} }, morphAttributes: {} }, red = { attributes: { normal: {}, color: { itemSize: 3 } }, morphAttributes: {} };
      var things = [[m1, geo], [m1, geo], [m1, red], [m2, geo], [[m1, m2], geo], [m1, geo, true]].map(([material, geometry, many]) => ({ material, geometry, isMesh: true, isInstancedMesh: many }));
      scene.traverseVisible = f => things.forEach(o => f(o)); renderer.compile = (grp, cam, of) => { handed.push([grp.children.length, of === scene]); };
      shaderWarmHold(); var first = handed[0][0]; shaderWarmRelease();`);
    assert.equal(g.run('first'), 4, 'the same material: plain, with colours, many at once; and the other one');
    assert.deepEqual([...g.run('handed.at(-1)')], [0, true], 'nothing to make, only the lamps of the real scene looked at');
    assert.equal(g.run('shaderWarmFirst.hold'), false);
  });
  it('a frame nobody sees runs four times a second, and every frame once the world is shown', () => {
    const g = make();
    g.run('shaderWarmHold(); var ran = 0; for (let i = 0; i < 60; i++) { t += 16; if (!shaderWarmSkipFrame()) ran++; }');
    assert.ok(g.run('ran') >= 3 && g.run('ran') <= 5, String(g.run('ran')));
    g.run('shaderWarmRelease(); ran = 0; for (let i = 0; i < 10; i++) { t += 16; if (!shaderWarmSkipFrame()) ran++; }'); assert.equal(g.run('ran'), 10);
  });
  it('never holds the world back more than 6 s when nothing comes, nor where shaders cannot be prepared', () => {
    const g = make();
    g.run('programs.forEach(p => { p.isReady = () => false; }); shaderWarmHold(); for (let i = 0; i < 9; i++) frame(16);');
    assert.deepEqual(g.log, ['prepared']);
    assert.equal(g.timers[0].at, 7000); g.timers[0].f(); g.run('frame(16)');
    assert.deepEqual(g.log, ['prepared', 'drawn']);
    const h = make({ noAsync: true }); h.run('shaderWarmHold(); renderWorld();'); assert.deepEqual(h.log, ['drawn']);
    const k = make(); k.run('KELO_SHADER_WARM_OFF = true; shaderWarmHold(); renderWorld();'); assert.deepEqual(k.log, ['drawn']);
  });
  it('past 6 s it only finishes the shaders the picture draws with, 10 s at most', () => {
    const g = make(); g.run('programs.forEach(p => { p.isReady = () => false; }); shaderWarmHold(); shaderWarmFirst.linking = true; t = 7000; shaderWarmLimit();');
    assert.equal(g.run('shaderWarmFirst.hold'), true, 'the driver is still at them'); assert.equal(g.timers.at(-1).at, 7050, 'looked at again soon');
    g.run('t = 10990; shaderWarmLimit();'); assert.equal(g.run('shaderWarmFirst.hold'), true);
    g.run('t = 11000; shaderWarmLimit();'); assert.equal(g.run('shaderWarmFirst.hold'), false);
  });
  it('a shader is held on to from the moment it is made: thrown away while the driver is at it, all the others wait', () => {
    const g = make(); g.run('programs.forEach(p => { p.usedTimes = 1; p.isReady = () => false; }); shaderWarmHold();');
    assert.deepEqual(JSON.parse(g.run('JSON.stringify(programs.map(p => p.usedTimes))')), [2, 2, 2, 2, 2, 2], 'at once, none of them finished');
    g.run('programs.push({ usedTimes: 1, isReady: () => false }); for (let i = 0; i < 3; i++) shaderWarmLink(4);');
    assert.deepEqual(JSON.parse(g.run('JSON.stringify(programs.map(p => p.usedTimes))')), [2, 2, 2, 2, 2, 2, 2], 'a later one too, and each once');
    g.run('t += SHADER_WARM.KEEP_MS + 1; shaderWarmLetGo(t);'); assert.ok(g.run('programs.every(p => p.usedTimes === 1)'), 'let go after a while');
  });
  it('the first picture asks only for what it shows; the rest comes after it, the next when the driver has the last', () => {
    const g = make();
    g.run(`class Vec { constructor(x = 0) { this.x = x; } copy(v) { this.x = v.x; return this; } }
      Object.assign(THREE, { Vector3: Vec, Sphere: class { copy(b) { this.x = b.x; return this; } applyMatrix4(m) { this.x += m; return this; } distanceToPoint(p) { return Math.abs(this.x - p.x); } },
        Frustum: class { setFromProjectionMatrix() {} intersectsSphere(b) { return b.x > 0; } } });
      Object.assign(camera, { layers: { mask: 1 }, position: new Vec(0), projectionMatrix: { clone: () => ({ elements: [], multiply() {} }) }, updateMatrixWorld() {} }); scene.updateMatrixWorld = () => {};
      const thing = (n, x, mask = 1, more) => ({ n, layers: { mask }, frustumCulled: true, geometry: { boundingSphere: { x: 0 } }, matrixWorld: x, ...more });
      var all = [thing('near', -5), thing('ahead', 80), thing('behind', -80), thing('another layer', 80, 2), thing('everywhere', -80, 1, { frustumCulled: false })], seen = () => (shaderWarmLookOut(), all.filter(shaderWarmInFirst).map(o => o.n).join());
      shaderWarmFirst.hold = true;`);
    assert.equal(g.run('seen()'), 'near,everywhere', 'before the lens has its place');
    assert.equal(g.run('shaderWarmFirst.lens = 5; seen()'), 'near,ahead,everywhere');
    g.run(`shaderWarmFirst.hold = false; shaderWarmFirst.rest = true; shaderWarm.asking = true; shaderWarm.calm = false; var built = 0; shaderWarmBuild = () => { built++; }; shaderWarmWalk = () => {}; shaderWarmLink = () => driver; steadyLightsFrame = () => {}; var driver = false;`);
    g.run('shaderWarmFrame(t)'); assert.equal(g.run('built'), 0, 'the driver is still at some');
    g.run('driver = true; shaderWarmFrame(t); shaderWarmFrame(t);'); assert.equal(g.run('built'), 1); assert.equal(g.run('shaderWarm.perFrame'), g.run('SHADER_WARM.PER_FRAME'));
    g.run('driver = false; shaderWarm.calm = true; shaderWarmFrame(t); shaderWarmFrame(t);'); assert.equal(g.run('shaderWarmFirst.rest'), false, 'all of it is there: as ever'); assert.equal(g.run('built'), 3);
  });
  it('the reflections are made once before the first picture, for the light it has; a photo without weight at that hour changes nothing', () => {
    const real = fs.readFileSync(path.join(__dirname, '..', 'js', 'realism.js'), 'utf8'), cut = (a, b) => real.slice(real.indexOf(a), real.indexOf(b));
    const c = vm.createContext({});
    vm.runInContext(`var made = [], pmremGenerator = {}, skyEnvScene = 'sky', envScene = 'photos', envTarget = null, skyEnvTarget = null, seaMaterial = null, scene = {}, skyMesh = {}, snow = 0, KELO_LIGHTING = { envGains: [] },
      envSphere = { material: { uniforms: { dayMap: {}, duskMap: {}, nightMap: {}, weights: { value: { set() {} } }, gains: { value: { fromArray() {} } } } } }, envPhotoTextures = { day: null, dusk: null, night: null }, envBlankPhoto = {},
      SKY_STATE = { day: 0, dusk: 0, night: 1, sinElev: -0.3, overcast: 0, envKey: '', skyKey: '' }, shaderWarmFirst = { hold: false };
      function envDrawInto(kept, from) { made.push(from); return kept || { texture: {} }; } function applyTimeOfDay() { SKY_STATE.overcast = snow; updateEnvironment(); }
      ${cut('function envPhotosReady', 'const envBlankPhoto')} ${cut('const envHidden', '// How overcast it looks')}`, c);
    const made = code => { vm.runInContext('made = []; ' + code, c); return vm.runInContext('made.join()', c); };
    assert.equal(made('updateEnvironment();'), 'sky,sky');
    assert.equal(made('shaderWarmFirst.hold = true; envPhotoTextures.night = {}; updateEnvironment(); snow = 0.4; applyTimeOfDay();'), '', 'nobody sees it yet');
    assert.equal(made('envSettle();'), 'sky,photos'); assert.equal(made('envSettle(); envPhotoTextures.day = {}; envPhotoTextures.dusk = {}; envSettle();'), '', 'night: neither has any weight');
    assert.equal(made('shaderWarmFirst.hold = false; updateEnvironment();'), ''); assert.equal(made('SKY_STATE.dusk = 0.5; updateEnvironment();'), 'sky,photos', 'in play as ever');
  });
  it('a new shader during play is taken up as soon as the driver has it, within the frame budget', () => {
    const g = make();
    g.run('t = 2000; var all = shaderWarmLink(4);');
    assert.equal(g.run('all'), false); assert.equal(g.run('linked.length'), 1);
    g.run('while (!shaderWarmLink(4)) t += 16;'); assert.equal(g.run('linked.length'), 6);
  });
  it('without the parallel compile extension a new shader is left alone until the driver has passed a fence', () => {
    const g = make();
    // (three.js says "ready" at once there; asking for the uniforms then is what stands still)
    g.run(`var passed = false, fences = 0, asked = 0, gl = { SIGNALED: 1, fenceSync() { fences++; return {}; }, flush() {}, deleteSync() {}, getSyncParameter() { asked++; return passed ? 1 : 0; } };
      renderer.getContext = () => gl; renderer.extensions = { has: () => false }; t = 2000; var a = shaderWarmLink(4), b = shaderWarmLink(4);`);
    assert.deepEqual([g.run('a'), g.run('b'), g.run('linked.length')], [false, false, 0], 'nothing is waited for');
    assert.equal(g.run('fences'), 1, 'one fence for all of them');
    g.run('passed = true; for (let i = 0; i < 20; i++) shaderWarmLink(4);'); assert.equal(g.run('linked.length'), 6);
    const h = make(); h.run('var fences = 0; renderer.getContext = () => ({ fenceSync() { fences++; } }); renderer.extensions = { has: () => true }; t = 2000; shaderWarmLink(4);');
    assert.equal(h.run('fences'), 0, 'with it, the driver says so itself'); assert.equal(h.run('linked.length'), 1);
  });
  it('pictures are sent ahead of being seen, a few ms a frame, each once, and one still loading when it is there', () => {
    const g = make();
    g.run(`t = 2000; var sent = [], P = new Map(), of = o => { if (!P.has(o)) P.set(o, {}); return P.get(o); };
      renderer.properties.get = of; renderer.initTexture = x => { sent.push(x.n); t += 2; of(x).__version = x.version; };
      var T = (n, more) => ({ isTexture: true, n, version: 1, image: {}, ...more });
      var photo = T('photo'), late = T('late', { version: 0, image: null }), mats = Array.from({ length: 5 }, (_, i) => ({ version: 0, map: T('m' + i), normalMap: photo }));
      mats[0].roughnessMap = late; mats[1].envMap = T('env');
      mats.forEach(m => { of(m).currentProgram = {}; of(m).uniforms = { uPhoto: { value: photo }, sky: { value: T('target', { isRenderTargetTexture: true }) }, n: { value: 3 } }; });
      of(mats[4]).uniforms.uExtra = { value: T('extra') };
      var hidden = new Group(); hidden.visible = false; mats.forEach(m => { const o = new Group(); o.isMesh = true; o.material = m; hidden.add(o); }); scene.add(hidden); renderer.info.programs.length = 0;`);
    const per = [];
    for (let i = 0; i < 12; i++) { const n = g.run('sent.length'); g.run('t += 600; shaderWarmFrame(t);'); per.push(g.run('sent.length') - n); }
    assert.deepEqual([...g.run('sent')].sort(), ['extra', 'm0', 'm1', 'm2', 'm3', 'm4', 'photo']);
    assert.ok(Math.max(...per) <= 2, 'a few a frame: ' + per);
    g.run('late.version = 1; late.image = {}; t += 600; shaderWarmFrame(t); t += 600; shaderWarmFrame(t);');
    assert.equal(g.run('sent.length'), 8); assert.equal(g.run('sent[7]'), 'late');
  });
  it('a wall about to turn see-through has its shader made first, and looks the same meanwhile', () => {
    const g = make();
    g.run(`keloShaderWarmup.frame = 4; var made = []; renderer.compile = grp => grp.children.forEach(o => [].concat(o.material).forEach(m => made.push(m.n + m.transparent)));
      var wall = { n: 'wall', transparent: false }, glass = { n: 'glass', transparent: true };
      shaderWarmSeeThrough([{ material: wall }, { material: [wall, glass] }, { material: glass }, null]);`);
    assert.deepEqual([...g.run('made')], ['walltrue']); assert.equal(g.run('wall.transparent'), false); assert.equal(g.run('glass.needsUpdate'), undefined);
  });
  it('a vehicle far off: its ten plain shaders are asked for one at a time, and between two frames it looks as it did', async () => {
    const g = make();
    g.run(`keloShaderWarmup.frame = 4; programs.length = 0; var per = [], made = 0, plain = []; renderer.compile = grp => grp.children.forEach(o => { made++; plain.push(o.material.plain); programs.push({ isReady: () => true, getUniforms() {} }); });
      var car = Array.from({ length: 10 }, () => ({ material: { plain: false } })), over = false; setTimeout = f => { per.push(made); made = 0; per.shown = per.shown || car.some(o => o.material.plain); Promise.resolve().then(f); };
      shaderWarmTurned(car, m => !m.plain, m => { m.plain = true; }, m => { m.plain = false; }).then(() => { over = true; });`);
    for (let i = 0; i < 60 && !g.run('over'); i++) await settle();
    assert.ok(g.run('over')); assert.equal(g.run('plain.length'), 10); assert.ok(g.run('plain.every(Boolean)')); assert.ok(Math.max(...g.run('per')) <= 1, 'a frame: ' + g.run('per')); assert.ok(!g.run('per.shown'));
  });
  it('a loaded model has its shaders and pictures before it is swapped in: one new shader a frame, and they are kept', async () => {
    const g = make();
    g.run(`keloShaderWarmup.frame = 4; var P = new Map(), of = o => { if (!P.has(o)) P.set(o, {}); return P.get(o); }, per = [], now = 0, target = [];
      programs.length = 0; renderer.properties.get = of; renderer.initTexture = x => { of(x).__version = x.version; };
      postComposer = { readBuffer: 'post' };
      renderer.compile = grp => { target.push(renderer.target); grp.children.forEach(o => [].concat(o.material).forEach(m => { const q = of(m); if (q.currentProgram) return; let p = programs.find(x => x.key === m.key); if (!p) { p = { key: m.key, isReady: () => true, getUniforms() {} }; programs.push(p); now++; } q.currentProgram = p; q.uniforms = {}; })); };
      setTimeout = f => { per.push(now); now = 0; shaderWarmSend(3); Promise.resolve().then(f); };
      var root = { traverse(f) { this.kids.forEach(f); }, kids: Array.from({ length: 9 }, (_, i) => ({ isMesh: true, material: { key: 'raw' + i % 5, map: { isTexture: true, version: 1, image: {} } } })) }, result = null;
      shaderWarmModel(root, m => ({ ...m, version: 0, key: m.key.replace('raw', 'own') })).then(k => { result = k; });`);
    for (let i = 0; i < 40 && !g.run('result'); i++) await settle();
    assert.equal(g.run('result.length'), 9);
    assert.deepEqual([...g.run('programs.map(p => p.key).sort()')], ['own0', 'own1', 'own2', 'own3', 'own4']);
    assert.ok(Math.max(...g.run('per')) <= 1, 'new shaders a frame: ' + g.run('per'));
    assert.ok(g.run('target.every(t => t === "post")'), 'for the picture the world is drawn into'); assert.equal(g.run('renderer.target'), null);
    assert.ok(g.run('result.every(m => P.get(m.map).__version === 1)'), 'pictures sent');
    // before the first picture, or with it switched off, it holds nothing up
    const h = make(); h.run('var n = null; shaderWarmModel({ traverse() { throw 1; } }).then(k => { n = k.length; });'); await settle(); assert.equal(h.run('n'), 0);
  });
  it('nothing in the game compiles the whole scene while playing', () => {
    // js/basements.js did, for the wrong picture: 91 shaders and 1.1 s as he set off for the elevator
    const dir = path.join(__dirname, '..', 'js');
    const bad = fs.readdirSync(dir).filter(f => f.endsWith('.js') && /renderer\.compile\(\s*scene\s*,/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
    assert.deepEqual(bad, []);
  });
  it('pictures of something thrown away (LA) are not sent any more; the ones still in the scene are found again', () => {
    const g = make();
    g.run(`t = 2000; var sent = [], P = new Map(), of = o => { if (!P.has(o)) P.set(o, {}); return P.get(o); }; programs.length = 0;
      renderer.properties.get = of; renderer.initTexture = x => { sent.push(x.n); t += 5; of(x).__version = x.version; };
      var put = n => { const o = new Group(); o.isMesh = true; o.material = { version: 0, map: { isTexture: true, n, version: 1, image: {} } }; Object.assign(of(o.material), { currentProgram: {}, uniforms: {} }); scene.add(o); return o; };
      var home = put('home'), home2 = put('home2'), la = ['la1', 'la2', 'la3'].map(put); shaderWarmFrame(t);`);
    assert.equal(g.run('sent.length'), 1);
    g.run('scene.children = [home, home2]; la.forEach(o => { o.parent = null; }); shaderWarmForget(...la); for (let i = 0; i < 6; i++) { t += 600; shaderWarmFrame(t); }');
    assert.ok(g.run("['home', 'home2'].every(n => sent.includes(n))"), String(g.run('sent')));
    assert.ok(g.run('sent.filter(n => /^la/.test(n)).length') <= 1, 'nothing of it after it was thrown away: ' + g.run('sent'));
  });
});
