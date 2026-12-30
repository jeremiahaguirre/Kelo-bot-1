'use strict';
// BUG-164: shapes go to the graphics card a few a frame before they are seen, and the shadows' shaders are made with the
// rest (js/shaderwarm.js shaderWarmShapeSend, shaderWarmDepth).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

function game() {
  const ctx = createGameContext([]);
  ctx.T3 = require('three');
  runInCtx(ctx, `
    THREE = T3; var hooks = []; function keloEveryFrame(f) { hooks.push(f); }
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), postComposer = null, keloShaderWarmup = { frame: 1 }, sends = [], made = [];
    document.hidden = false;
    var renderer = { info: { programs: [], autoReset: true, render: { frame: 0 } }, shadowMap: { enabled: true }, target: 'screen', properties: { get: () => ({ currentProgram: {} }) },
      getRenderTarget() { return this.target; }, setRenderTarget(t) { this.target = t; },
      // (as three.js: it listens for the end of a shape it has sent; nothing of it may be drawn here)
      render(sc) { sends.push(sc.children.map(m => { m.geometry.addEventListener('dispose', () => {}); return { id: m.geometry.uuid, count: m.geometry.drawRange.count }; })); if (this.breaks) throw new Error('lost'); },
      compile(g, cam, sc) { g.children.forEach(o => made.push({ type: o.material.type, side: o.material.side, map: o.material.map, fog: sc.fog, target: this.target, skinned: o.isSkinnedMesh === true, instanced: o.isInstancedMesh === true })); } };
    var box = () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  `);
  loadScript(ctx, 'js/picturestandins.js'); loadScript(ctx, 'js/shaderwarm.js');
  return c => runInCtx(ctx, c);
}

describe('shapes are sent ahead of being seen', () => {
  it('a few a frame, each once, none of it drawn, and everything as it was afterwards', () => {
    const run = game();
    run(`var all = Array.from({ length: 50 }, () => { const m = box(); scene.add(m); return m; }), same = new THREE.Mesh(all[0].geometry, all[0].material); scene.add(same);
      all[3].geometry.setDrawRange(6, 12); [...all, same].forEach(o => shaderWarmShapeOf(o)); var frames = 0, most = 0;
      while (true) { const n = sends.flat().length, done = shaderWarmShapeSend(1000, 16); frames++; most = Math.max(most, sends.flat().length - n); if (done) break; }`);
    assert.equal(run('sends.flat().length'), 50, 'a shape two things share goes once');
    assert.equal(run('new Set(sends.flat().map(s => s.id)).size'), 50);
    assert.ok(run('most') <= 16 && run('frames') >= 4);
    assert.ok(run('sends.flat().every(s => s.count === 0)'), 'nothing is drawn');
    assert.deepEqual([run('all[3].geometry.drawRange.count'), run('all[3].geometry.drawRange.start'), run('all[0].geometry.drawRange.count')], [12, 6, Infinity]);
    assert.deepEqual([run('renderer.target'), run('renderer.info.autoReset'), run('shaderWarmShapes.scene.children.length')], ['screen', true, 0]);
    run('sends.length = 0; all.forEach(o => shaderWarmShapeOf(o)); shaderWarmShapeSend(1000, 99);');
    assert.equal(run('sends.length'), 0, 'what is there already is not sent again');
  });
  it('a big one takes the frame for itself', () => {
    const run = game();
    run(`for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 150, 150), box().material); scene.add(m); shaderWarmShapeOf(m); } shaderWarmShapeSend(1000, 16, 1 << 19);`);
    assert.equal(run('sends.flat().length'), 1);
  });
  it('not what is gone meanwhile, nor what a joined shape stands in for; the train before it comes is asked for by name', () => {
    const run = game();
    run(`var gone = box(), twin = box(), joined = box(), other = box(), train = box(), swapped = box(); scene.add(gone, twin, joined, other, swapped);
      twin.layers.twin = {}; joined.layers.picturePart = { on: true };
      [gone, twin, joined, other, swapped].forEach(o => shaderWarmShapeOf(o)); shaderWarmShapeOf(train, true); scene.remove(gone); swapped.geometry = new THREE.BoxGeometry(2, 2, 2); shaderWarmShapeSend(1000, 99);`);
    assert.deepEqual(run('JSON.stringify(sends.flat().map(s => s.id))'), run('JSON.stringify([other.geometry.uuid, train.geometry.uuid])'));
  });
  it('a world thrown away leaves nothing waiting, and a failure leaves the shapes whole', () => {
    const run = game();
    run(`var W = new THREE.Group(), a = box(), b = box(); W.add(a); scene.add(W, b); shaderWarmShapeOf(a); shaderWarmShapeOf(b); scene.remove(W); shaderWarmForget(W);`);
    assert.equal(run('shaderWarmShapes.queue.length'), 1);
    run('renderer.breaks = true; var done = shaderWarmShapeSend(1000, 99);');
    assert.deepEqual([run('done'), run('b.geometry.drawRange.count'), run('renderer.target'), run('renderer.info.autoReset')], [true, Infinity, 'screen', true]);
  });
  it('while he plays: what is near the lens and shown, not what is far or hidden', () => {
    const run = game();
    run(`var near = box(), hid = box(), far = box(), long = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 1), box().material), room = new THREE.Group();
      room.visible = false; hid.position.x = 2; room.add(hid); far.position.x = 400; long.position.x = 60; scene.add(near, room, far, long); scene.updateMatrixWorld(true);
      shaderWarmWalk(1e6); shaderWarmShapeSend(1000, 99);`);
    assert.deepEqual(run('JSON.stringify(sends.flat().map(s => s.id).sort())'), run('JSON.stringify([near.geometry.uuid, long.geometry.uuid].sort())'));
  });
});

describe('the shaders the shadows are drawn with are made ahead', () => {
  it('one for each way of casting, once for a lamp count, as three.js draws shadows', () => {
    const run = game();
    run(`scene.fog = new THREE.Fog(1); var cut = box(); cut.material.map = new THREE.Texture(); cut.material.alphaTest = 0.5; cut.material.side = THREE.DoubleSide;
      var many = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), box().material, 3), none = box(), list = [box(), box(), cut, many, none];
      list.forEach(o => { o.castShadow = o !== none; }); shaderWarmDepth(list, camera); shaderWarmDepth(list, camera);`);
    assert.equal(run('made.length'), 3);
    assert.ok(run(`made.every(m => m.type === 'MeshDepthMaterial' && m.fog === null && m.target !== 'screen')`));
    assert.deepEqual(run('JSON.stringify(made.map(m => m.side))'), run('JSON.stringify([THREE.BackSide, THREE.DoubleSide, THREE.BackSide])'));
    assert.ok(run('made[1].map === cut.material.map && made[2].instanced'));
    assert.ok(run('[...shaderWarmDepths.materials.values()].every(m => m.map === null)'), 'no picture of a world is kept by them');
    assert.equal(run('renderer.target'), 'screen');
    run('steadyLights.want.point = 4; shaderWarmDepth(list, camera);');
    assert.equal(run('made.length'), 6, 'more lamps: all of them again');
  });
});

describe('BUG-221: a world thrown away is let go of', () => {
  it('its lamps are not remembered, and its things no longer wait to be fitted; home\'s are', () => {
    const run = game();
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'surfaces.js'), 'utf8');
    run(`var surfaceFitQueue = [], surfaceFitList = []; ${src.match(/function surfaceFitForget\(\.\.\.roots\) \{[\s\S]*?\n    \}/)[0]}
      var W = new THREE.Group(), home = new THREE.Group(), lamp = new THREE.PointLight(), held = new THREE.PointLight(), own = new THREE.PointLight(), a = box(), b = box();
      W.add(lamp, held, a); home.add(own, b); scene.add(W, home);
      [lamp, own].forEach(l => steadyLights.lit.add(l)); steadyLightsHold(held, true);
      surfaceFitQueue.push([W, true], [home, true]); surfaceFitList.push([a, true], [b, false]);
      scene.remove(W); shaderWarmForget(W);`);
    assert.deepEqual([run('steadyLights.lit.size'), run('steadyLights.lit.has(own)'), run('steadyLights.held.size')], [1, true, 0]);
    assert.deepEqual([run('surfaceFitQueue.length === 1 && surfaceFitQueue[0][0] === home'), run('surfaceFitList.length === 1 && surfaceFitList[0][0] === b')], [true, true]);
    run('var late = new THREE.PointLight(); W.add(late); var knew = steadyLights.known.includes(late); shaderWarmWalk(1e6);');
    assert.deepEqual([run('knew'), run('steadyLights.known.includes(late)')], [true, false], 'one that comes too late neither');
    assert.ok(!run('steadyLights.known.includes(lamp)') && run('steadyLights.known.includes(own)'));
  });
  it('nor by the lens: what it last met there, and the rooms it looked into', () => {
    const read = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', f), 'utf8'), { createGameContext: make, runInCtx: go } = require('./harness');
    const ctx = make([]);
    go(ctx, `function fcamCast() {} var fcamOpened = new Map(), sight = {}, fcamWarmLine = []; ${read('followcam.js').match(/function fcamForget\(\.\.\.roots\) \{[\s\S]*?\n\}/)[0]} ${read('roomsight.js').match(/function sightForget\(\.\.\.groups\) \{[\s\S]*?\n\}/)[0]}
      var city = {}, wall = { parent: city }, own = { parent: {} }, home = {}; fcamWarmLine.push({ o: wall }, { o: own });
      fcamCast.hit = own; fcamOpened.set(own, 1); fcamOpened.set(wall, 1); fcamForget(city); var kept = fcamCast.hit === own; fcamCast.hit = wall; fcamForget(city);
      Object.assign(sight, { la: { group: city }, rooms: [1], open: [1], on: true }); sightForget(home); var still = sight.rooms !== null; sightForget(city);`);
    assert.deepEqual([go(ctx, 'kept'), go(ctx, 'fcamCast.hit'), go(ctx, 'fcamOpened.size'), go(ctx, 'fcamOpened.has(own)'), go(ctx, 'fcamWarmLine.length === 1 && fcamWarmLine[0].o === own')], [true, null, 1, true, true]);
    assert.deepEqual([go(ctx, 'still'), go(ctx, 'sight.la'), go(ctx, 'sight.rooms'), go(ctx, 'sight.open.length'), go(ctx, 'sight.on')], [true, null, null, 0, false]);
  });
});

describe('the round for shaders looks once at what is finished (js/shaderwarm.js shaderWarmWalk)', () => {
  it('a new, a changed and a thrown-away material are found, a finished one costs one look', () => {
    const run = game();
    run(`var P = new Map(), asked = 0; renderer.properties.get = o => { asked++; let p = P.get(o); if (!p) P.set(o, p = {}); return p; };
      var a = box(), b = box(); a.layers.chunk = b.layers.chunk = 1; scene.add(a, b); var ready = m => P.set(m, { currentProgram: {}, uniforms: {} });
      var t = 1e6, walk = () => { shaderWarm.queue.length = 0; shaderWarm.queued = new WeakSet(); t += 1e4; do shaderWarmWalk(t); while (shaderWarm.stack.length); return shaderWarm.queue.length; };`);
    assert.equal(run('walk()'), 2, 'both are new');
    run('ready(a.material); ready(b.material); walk(); asked = 0;');
    assert.deepEqual([run('walk()'), run('asked')], [0, 0], 'finished: nothing asked of the renderer');
    run('a.material = new THREE.MeshStandardMaterial();'); assert.equal(run('walk()'), 1, 'another material');
    run('ready(a.material); walk(); a.material.needsUpdate = true; P.delete(a.material);'); assert.equal(run('walk()'), 1, 'the same one changed');
    run('ready(a.material); walk(); a.material.dispose(); P.delete(a.material);'); assert.equal(run('walk()'), 1, 'thrown away and used again');
  });
});
