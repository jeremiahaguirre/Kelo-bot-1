'use strict';
// js/vehicleparked.js: a parked vehicle's moving parts are drawn as one shape a material, the same corners at the same places; they are drawn by
// themselves again in the frame in which one of them moves, or he comes near. Clicks, boxes and every other camera see the parts all along.
const { it, before } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
let THREE, ctx;
before(async () => {
  THREE = await import('three'); const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles/tractor.glb')), g = await new Promise((ok, no) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, no));
  g.scene.updateMatrixWorld(true);
  ctx = createGameContext(['js/matrixfast.js', 'js/vehiclebudget.js', 'js/vehicleparked.js'], { THREE: { ...THREE } }); ctx.__g = g;
  await runInCtx(ctx, `(async () => {
    globalThis.__t = 0; performance.now = () => __t; globalThis.camera = new THREE.PerspectiveCamera(50, 1.8, .1, 1000); globalThis.chunkShadowPhase = false; globalThis.vehClimb = null;
    globalThis.keloGroup = new THREE.Group(); keloGroup.position.set(100, 0, 0); globalThis.state = { riding: null }; globalThis.vehicleMeshes = {};
    const by = await vehicleBudgetOpen(__g); vehicleBudgetClose(__g.scene, by); const m = new THREE.Group(), all = new THREE.Scene(); all.add(m); m.position.set(3, 0, 4); m.rotation.y = 0.7;
    const nodes = []; __g.scene.traverse(o => { if (!o.isMesh && o.children.some(c => c.isMesh)) nodes.push(o); });
    for (const n of nodes) { const h = new THREE.Group(); h.name = 'vglb:' + n.name; h.scale.setScalar(1.6); n.matrixWorld.decompose(h.position, h.quaternion, new THREE.Vector3()); h.position.multiplyScalar(1.6);
      n.children.filter(c => c.isMesh).forEach(c => { const q = c.clone(); q.userData.vglb = true; q.material = c.material.clone(); h.add(q); }); vehicleBudgetDress(n, h); m.add(h); if (n.name === 'door') globalThis.__door = h; }
    m.updateMatrixWorld(true); vehicleMeshes.a = m; globalThis.__m = m;
    globalThis.__run = ms => { for (let i = 0; i < ms / 50; i++) { __t += 50; keloParkedFrame(); all.updateMatrixWorld(); } };
    // what the game's camera is given: how many, and every corner of the near lists in the world, summed up
    globalThis.__seen = (layers, shadow) => { chunkShadowPhase = shadow; const v = new THREE.Vector3(), r = { n: 0, tris: 0, x: 0, y: 0, z: 0, xx: 0, one: 0 }; __m.updateMatrixWorld(true);
      __m.traverse(o => { if (!o.isMesh || !!o.keloShadow !== shadow || !o.layers.test(layers)) return; r.n++; if (o.userData.parkedOne) r.one++; const ix = o.keloShadow ? o.keloShadow.lists[0] : vehicleLists.get(o.geometry).near, P = o.geometry.attributes.position; r.tris += ix.count / 3;
        for (let i = 0; i < ix.count; i++) { v.fromBufferAttribute(P, ix.getX(i)).applyMatrix4(o.matrixWorld); r.x += v.x; r.y += v.y; r.z += v.z; r.xx += v.x * v.y; } }); chunkShadowPhase = false; return r; };
  })()`);
});
const get = src => JSON.parse(runInCtx(ctx, `JSON.stringify(${src})`)), near = (a, b, what) => { assert.equal(a.tris, b.tris, what); for (const k of ['x', 'y', 'z', 'xx']) assert.ok(Math.abs(a[k] - b[k]) / a.tris < 2e-3, `${what} ${k}: ${a[k]} / ${b[k]}`); };
it('parked and he away: far fewer draws, every triangle where it was; other cameras see the parts themselves', () => {
  const was = get('__seen(camera.layers, false)'); runInCtx(ctx, '__run(1000)'); assert.equal(get('__seen(camera.layers, false)').one, 0, 'not before it has stood still for a while');
  runInCtx(ctx, '__run(4000)'); const now = get('__seen(camera.layers, false)'), other = get('__seen(new THREE.Layers(), false)');
  assert.ok(now.one >= 4 && now.n <= was.n - 12, was.n + ' draws before, ' + now.n + ' now'); near(was, now, 'picture'); assert.equal(other.n, was.n); assert.equal(other.one, 0);
  const s = get('__seen(camera.layers, true)'); assert.ok(s.one === 1 && s.n >= 2);
  assert.equal(get('(() => { let n = 0; __m.traverse(o => { if (o.isMesh && !o.visible) n++; }); return n; })()'), 0, 'the parts stay visible: boxes and clicks count them');
});
it('its door turns: in that frame the parts are drawn by themselves; it stands again, and they are one again with the door where it is', () => {
  runInCtx(ctx, '__door.rotation.y += 0.8; __run(50)'); const open = get('__seen(camera.layers, false)'); assert.equal(open.one, 0);
  runInCtx(ctx, '__run(9000)'); const one = get('__seen(camera.layers, false)'); assert.ok(one.one >= 4); near(open, one, 'door open');
});
it('he comes near or rides it: by themselves; its paint changes: the same', () => {
  runInCtx(ctx, 'keloGroup.position.set(6, 0, 4); __run(50)'); assert.equal(get('__seen(camera.layers, false)').one, 0); runInCtx(ctx, '__run(9000)'); assert.equal(get('__seen(camera.layers, false)').one, 0);
  runInCtx(ctx, 'keloGroup.position.set(100, 0, 0); __run(9000)'); assert.ok(get('__seen(camera.layers, false)').one >= 4);
  runInCtx(ctx, "state.riding = 'a'; __run(50)"); assert.equal(get('__seen(camera.layers, false)').one, 0); runInCtx(ctx, 'state.riding = null; __run(9000)'); assert.ok(get('__seen(camera.layers, false)').one >= 4);
  runInCtx(ctx, '__door.children[0].material.emissiveIntensity = 3; __run(800)'); assert.equal(get('__seen(camera.layers, false)').one, 0);
});
it('parked, its parts are passed by in the walk through the places; one that turns is where it belongs in the same frame, and so are all when the vehicle is moved', () => {
  runInCtx(ctx, `__door.children[0].material.emissiveIntensity = 0; keloGroup.position.set(100, 0, 0); state.riding = null; __run(70000); globalThis.__all = __m.parent; globalThis.__x = () => { const e = __door.children[0].matrixWorld.elements; return [e[0], e[2], e[12], e[14]]; };
    globalThis.__fresh = () => { const was = __x(); __door.children[0].updateWorldMatrix(true, false); const now = __x(); return Math.max(...now.map((v, i) => Math.abs(v - was[i]))); };
    globalThis.__walk = () => { __run(50); __all.updateMatrixWorld(); }; for (let i = 0; i < 25; i++) __walk();`);
  assert.ok(get('__seen(camera.layers, false)').one >= 4); assert.ok(get('keloParked.get("a").still.length') >= 1);
  runInCtx(ctx, '__walk(); __door.rotation.y += 0.4; __walk()'); assert.ok(get('__fresh()') < 1e-9, 'the door in the frame it turned'); assert.equal(get('keloParked.get("a").still'), null);
  runInCtx(ctx, '__run(70000); for (let i = 0; i < 25; i++) __walk()'); assert.ok(get('keloParked.get("a").still.length') >= 1);
  for (let i = 0; i < 12; i++) { runInCtx(ctx, '__m.position.x += 1; __walk()'); assert.ok(get('__fresh()') < 1e-9, 'moved as a whole, step ' + i); }
});
it('a script moves a part after the every-frame functions are done: found before the picture all the same', () => {
  for (const move of ['__door.rotation.y += 0.3', '__door.position.y += 0.2', '__door.visible = false']) {
    runInCtx(ctx, "__door.visible = true; __run(70000)"); assert.ok(get('__seen(camera.layers, false)').one >= 4, move);
    runInCtx(ctx, `__t += 50; keloParkedFrame(); ${move}; __all.updateMatrixWorld();`); assert.equal(get('__seen(camera.layers, false)').one, 0, move); assert.ok(get('__fresh()') < 1e-9, move);
  }
});
it('hung on something else (towed, loaded, lifted) and carried along, it is where that takes it in every frame', () => {
  runInCtx(ctx, `__door.visible = true; __run(70000); globalThis.__deck = new THREE.Group(); __all.add(__deck); __deck.position.set(5, 1, 2); __deck.add(__m);`);
  for (let i = 0; i < 14; i++) { runInCtx(ctx, '__t += 50; keloParkedFrame(); __deck.position.y += 0.1; __deck.rotation.y += 0.02; __all.updateMatrixWorld();'); assert.ok(get('__fresh()') < 1e-9, 'step ' + i); }
});
it('what is drawn by itself while the rest is one shape (his seat, glass, a tyre) is looked at in every frame: moved by a script, it is there in the same one', () => {
  runInCtx(ctx, `__run(70000); for (let i = 0; i < 25; i++) __walk(); globalThis.__lone = []; const parts = new Set(keloParked.get('a').parts); __m.traverse(o => { if (o.isMesh && !o.keloShadow && !parts.has(o) && o.userData.vglb && !o.userData.parkedOne) __lone.push(o); });`);
  assert.ok(get('keloParked.get("a").on')); assert.ok(get('__lone.length') >= 3);
  assert.equal(get(`(() => { let bad = 0; for (const o of __lone) { o.position.x += 0.135; __t += 5; keloParkedFrame(); __all.updateMatrixWorld(); const was = [...o.matrixWorld.elements]; o.updateWorldMatrix(true, false); if (was.some((v, i) => Math.abs(v - o.matrixWorld.elements[i]) > 1e-9)) bad++; } return bad; })()`), 0);
});
it('what is hidden is passed by while it is hidden; moved meanwhile and shown, it is there in the same frame', () => {
  runInCtx(ctx, `globalThis.__h = new THREE.Mesh(__door.children[0].geometry, __door.children[0].material); __h.visible = false; __door.add(__h); __door.position.x += 0.01; __run(70000); for (let i = 0; i < 25; i++) __walk();`);
  assert.ok(get('keloParked.get("a").on')); assert.ok(get('keloParked.get("a").hid.includes(__h)'));
  runInCtx(ctx, `__h.position.set(1, 2, 3); __walk(); __h.visible = true; __t += 5; keloParkedFrame(); __all.updateMatrixWorld(); globalThis.__was = [...__h.matrixWorld.elements]; __h.updateWorldMatrix(true, false);`);
  assert.ok(get('Math.max(...__was.map((v, i) => Math.abs(v - __h.matrixWorld.elements[i])))') < 1e-9);
});
