'use strict';
// Into LA and home again without a freeze (js/latrip.js laSceneEnterFrames, laFirstDraw, laHomeFirstDraw), the till's
// sound (BUG-31) and the names that existed nowhere (BUG-31, BUG-37).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

// the trip with a stand-in city of 40 blocks, 5 ms of work each, and frames that only come when they are asked for
function trip() {
  const ctx = createGameContext([]);
  ctx.T3 = require('three');
  runInCtx(ctx, `
    THREE = T3; var LA_BUILDERS = [], state = {}, SITE = {}; function laOnReady() {}
    var indoorTrip = { active: false, pos: { x: 0, y: 0, z: 0 } };
    var frames = 0, onFrame = null;
    function keloNextFrame() { return new Promise(r => setTimeout(() => { frames++; if (onFrame) onFrame(frames); r(); }, 0)); }
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), keloGroup = new THREE.Group(); scene.add(camera, keloGroup);
  `);
  loadScript(ctx, 'js/latrain.js');
  loadScript(ctx, 'js/latrip.js');
  runInCtx(ctx, require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/shaderwarm.js'), 'utf8').match(/function shaderWarmProxy\(obj\) \{[\s\S]*?\n {4}\}/)[0]);   // (its stand-ins)
  runInCtx(ctx, `
    var disposed = 0, W0 = null, seenHalf = false;
    laTransitionFlash = () => {}; laLowShadows = () => false; laSetBounds = () => {};
    function* laBuildWorldSteps() {
      const W = W0 = { group: new THREE.Group(), floors: new THREE.Group(), ticks: [], parts: 0 };
      yield W;
      for (let i = 0; i < 40; i++) {
        const t = performance.now(); while (performance.now() - t < 5);
        W.group.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial())); W.parts++;
        yield;
      }
      return W;
    }
    function* laWorldDisposeSteps(W) { for (const c of W.group.children.slice()) { W.group.remove(c); yield; } disposed++; }
    function laWorldDispose(W) { laRunAll(laWorldDisposeSteps(W)); if (W.group.parent) W.group.parent.remove(W.group); }
    document.hidden = false;
  `);
  return ctx;
}
// a renderer that counts: what each frame draws, and the programs asked for
const RENDERER = `
  var asked = [], renderer = { info: { programs: [], render: { frame: 0 } }, properties: { get: () => ({}) }, target: null,
    getRenderTarget() { return this.target; }, setRenderTarget(t) { this.target = t; }, initTexture() {},
    compile(g, cam) { g.children.forEach(o => { asked.push({ mask: cam.layers.mask, uuid: o.material.uuid }); this.info.programs.push({ isReady: () => true, getUniforms() { this.used = true; } }); }); } };
  // (js/shaderwarm.js: a shader is taken into use; the pictures go ahead of the drawing; it asks for nothing itself meanwhile)
  var shaderWarm = { away: 0 }, shaderWarmPictures = { queue: [] }, shaderWarmArrived = [], shaderWarmTexturesOf = () => {}, shaderWarmSend = () => { shaderWarmPictures.queue.length = 0; };
  var shaderWarmLink = () => { renderer.info.programs.forEach(p => { if (!p.used) p.getUniforms(); }); return true; };
`;

describe('LA is built over many frames, and seen only when it is whole', () => {
  it('200 ms of building takes several frames, none with more than a slice of it', async () => {
    const ctx = trip();
    const r = await runInCtx(ctx, `(async () => {
      let early = 0; onFrame = () => { if (laWorld && laWorld.parts < 40) early++; if (scene.children.includes(W0 && W0.group) && W0.parts < 40) early++; };
      const W = await laSceneEnterFrames();
      return { frames, early, whole: W === laWorld && W.parts === 40 && scene.children.includes(W.group), inLA: laTrip.inLA, slice: laTrip.sliceMs, building: laTrip.building };
    })()`);
    assert.ok(r.frames >= 6, `built in ${r.frames} frames`);
    assert.ok(r.slice < 50, `the longest slice took ${r.slice} ms`);
    assert.equal(r.early, 0, 'a half-built city was in the scene');
    assert.ok(r.whole && r.inLA && !r.building);
  });
  it('called off half way: thrown away, nothing of it left in the scene', async () => {
    const ctx = trip();
    const r = await runInCtx(ctx, `(async () => {
      onFrame = n => { if (n === 3) laTrip.abort = true; };
      let err = ''; try { await laSceneEnterFrames(); } catch (e) { err = e.message; }
      return { err, disposed, world: laWorld, inScene: scene.children.includes(W0.group), parts: W0.parts, building: laTrip.building, shut: laModelGate.shut };
    })()`);
    assert.equal(r.err, 'aborted');
    assert.ok(r.parts < 40, 'it stopped building');
    assert.deepEqual([r.disposed, r.world, r.inScene, r.building, r.shut], [1, null, false, false, false]);
  });
  it('a model that loads meanwhile waits until the city is whole', async () => {
    const ctx = trip();
    const r = await runInCtx(ctx, `(async () => {
      let at = null;
      onFrame = n => { if (n === 1) laAfterBuild(Promise.resolve('glb')).then(() => { at = { parts: W0.parts, live: laWorld === W0 }; }); };
      await laSceneEnterFrames(); await keloNextFrame();
      return at;
    })()`);
    assert.deepEqual({ ...r }, { parts: 40, live: true });
  });
  it('the viewer cannot start a second city while one is being built', async () => {
    const ctx = trip();
    assert.equal(runInCtx(ctx, `laUnlocked = () => true; laTrip.building = true; laViewWorld('la')`), false);
  });
});

describe('the first drawing of each world happens behind the black, a little a frame', () => {
  it('everything is on the LA layer at the end, with its culling as it was, also when it is called off', async () => {
    for (const off of [false, true]) {
      const ctx = trip();
      const r = await runInCtx(ctx, `${RENDERER} (async () => {
        const g = new THREE.Group(); scene.add(g);
        for (let i = 0; i < 500; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); m.layers.enable(LA_LAYER); m.frustumCulled = i % 5 !== 0; g.add(m); }
        camera.layers.set(LA_LAYER);
        let most = 0, was = 0;
        onFrame = n => { renderer.info.render.frame++; const on = g.children.filter(o => o.layers.isEnabled(LA_LAYER)).length; most = Math.max(most, on - was); was = on; if (${off} && on > 100) laTrip.abort = true; };
        try { await laFirstDraw(); } catch (e) {}
        return { on: g.children.filter(o => o.layers.isEnabled(LA_LAYER)).length, culled: g.children.filter((o, i) => o.frustumCulled === (i % 5 !== 0)).length, most, asked: new Set(asked.map(a => a.uuid)).size, wrongLayer: asked.filter(a => a.mask !== (1 << LA_LAYER)).length, used: renderer.info.programs.every(p => p.used), warming: laTrip.warming };
      })()`);
      assert.deepEqual([r.on, r.culled, r.warming], [500, 500, false]);
      assert.ok(r.most < 500, `all ${r.most} in one frame`);
      if (!off) { assert.equal(r.asked, 500, 'every material was prepared'); assert.equal(r.wrongLayer, 0); assert.ok(r.used); }
    }
  });
  it('BUG-164: from the last stone of LA to its first drawing the camera draws nothing and it counts as the dark, called off or not', async () => {
    for (const off of [false, true]) {
      const ctx = trip();
      const r = await runInCtx(ctx, `${RENDERER} (async () => {
        var solid = globalThis.solid = { pass: 0 }; globalThis.solidScanFrame = () => { solid.pass += 0.25; };
        const L = 1 << LA_LAYER; let between = 0, light = 0, seen = 0, late = null;
        onFrame = n => {
          renderer.info.render.frame++;
          if (laTrip.inLA && !laTrip.warming) { between++; if (!laTrip.dark) light++; }
          const ready = asked.filter(a => a.mask === L).length >= 41;   // (the city's 40 and the one that came late)
          if (laTrip.inLA && !ready && camera.layers.mask === L) seen++;
          if (laTrip.warming && !late && asked.length > 5) { late = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); late.layers.enable(LA_LAYER); laWorld.group.add(late); if (${off}) laTrip.abort = true; }
        };
        const W = await laSceneEnterFrames(), at = [laTrip.dark, camera.layers.mask];
        try { await laFirstDraw(); } catch (e) {}
        return { at, between, light, seen, late: Boolean(late) && asked.some(a => a.uuid === late.material.uuid), dark: laTrip.dark, mask: camera.layers.mask, on: late.layers.isEnabled(LA_LAYER) };
      })()`);
      assert.deepEqual([...r.at], [true, 32]);
      assert.ok(r.between > 2, 'the frames the index of solid things takes: ' + r.between);
      assert.deepEqual([r.light, r.seen, r.dark, r.mask, r.on], [0, 0, false, 32, true]);
      if (!off) assert.ok(r.late, 'what came in meanwhile is prepared too');
    }
  });
  it('home: what is hidden just now but was drawn before is prepared too', async () => {
    const ctx = trip();
    const r = await runInCtx(ctx, `${RENDERER} (async () => {
      const made = new Set(); renderer.properties.get = m => (made.has(m) ? { currentProgram: {} } : {});
      const put = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); scene.add(m); return m; }, on = put(), hidden = put(), never = put();
      made.add(on.material).add(hidden.material); hidden.visible = never.visible = false;
      await laHomeFirstDraw();
      return [on, hidden, never].map(o => asked.some(a => a.uuid === o.material.uuid));
    })()`);
    assert.deepEqual([...r], [true, true, false]);
  });
  it('home: prepared for home\'s camera while it draws nothing, then seen again, also when it is called off', async () => {
    for (const off of [false, true]) {
      const ctx = trip();
      const r = await runInCtx(ctx, `${RENDERER} (async () => {
        for (let i = 0; i < 100; i++) scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
        let seen = 0; onFrame = n => { if (camera.layers.isEnabled(0)) seen++; if (${off}) laTrip.abort = true; };
        try { await laHomeFirstDraw(); } catch (e) {}
        return { away: shaderWarm.away, mask: camera.layers.mask, seen, asked: asked.length, wrong: asked.filter(a => a.mask !== 1).length };
      })()`);
      assert.equal(r.away, 0, 'js/shaderwarm.js works again');
      assert.equal(r.mask, 1, 'the camera is back on home');
      assert.equal(r.seen, 0, 'home was drawn before it was ready');
      assert.equal(r.wrong, 0);
      if (!off) assert.equal(r.asked, 100);
    }
  });
  it('home is not drawn while LA is built (a lamp that waited its turn made all its shaders anew, 450 ms), and is seen again when called off', async () => {
    for (const off of [false, true]) {
      const ctx = trip();
      const r = await runInCtx(ctx, `${RENDERER} (async () => {
        let home = 0; onFrame = n => { if (laTrip.building && camera.layers.isEnabled(0)) home++; if (${off} && n === 3) laTrip.abort = true; };
        try { await laSceneEnterFrames(); } catch (e) {}
        return { home, mask: camera.layers.mask };
      })()`);
      assert.equal(r.home, 0);
      assert.equal(r.mask, off ? 1 : 32);
    }
  });
  it('leaving LA does not count its lamps as home\'s', async () => {
    const ctx = trip();
    const r = await runInCtx(ctx, `${RENDERER} (async () => {
      const W = await laSceneEnterFrames(), counted = []; laHoldLights = () => { counted.push(scene.children.includes(W.group) + ':' + camera.layers.mask); };
      await laSceneExitFrames();
      return counted.filter(c => c.startsWith('true')).length;
    })()`);
    assert.equal(r, 0);
  });
  it('an aborted trip never leaves the camera blank', () => {
    const ctx = trip();
    assert.equal(runInCtx(ctx, `laFade = () => {}; laUnpackBag = () => {}; laUnlocked = () => false; laSetPhase = () => {}; camera.layers.set(LA_HOLD_LAYER); laTripAbortHome(true); camera.layers.mask`), 1);
  });
});

describe('LA dressing: the walls\' feet', () => {
  it('walks the city a fixed number of times, however many buildings it has', () => {
    const ctx = createGameContext([]);
    ctx.T3 = require('three');
    const fn = src('lamap.js').match(/function laGroundWeathering\(W\) \{[\s\S]*?\n    \}/)[0];
    const r = runInCtx(ctx, `THREE = T3; ${fn}
      (() => { const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial(); mat.userData.lookWeather = 'plaster'; const shared = new THREE.BoxGeometry(1, 2, 1);
        for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(i < 2 ? shared : new THREE.BoxGeometry(1, 2, 1), mat); m.position.y = 1; g.add(m); }
        let walks = 0; const t = g.traverse; g.traverse = function (f) { walks++; return t.call(this, f); };
        laGroundWeathering({ group: g });
        return { walks, feet: g.children.every(m => Math.abs(m.position.y) < 1e-6 && Math.abs(m.geometry.attributes.position.getY(3)) < 1e-6) }; })()`);
    assert.ok(r.walks <= 2, `${r.walks} walks for 60 buildings`);
    assert.ok(r.feet, 'each box stands on its foot, a shared one moved once');
  });
});

describe('BUG-31 / BUG-37: LA calls only what exists', () => {
  const till = muted => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var notes = 0; const P = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
      var audio = { currentTime: 0, destination: {}, createOscillator: () => ({ frequency: P, connect() {}, start() { notes++; }, stop() {} }), createGain: () => ({ gain: P, connect() {}, disconnect() {} }) };
      function pastimeAudioCtx() { return ${muted} ? null : audio; }
      ${src('lashops.js').match(/function laTillSound\(\) \{[\s\S]*?\n    \}/)[0]}`);
    return runInCtx(ctx, `[laTillSound(), notes]`);
  };
  it('the till sounds when he pays, and is silent when the game is muted', () => {
    assert.deepEqual([...till(false)], [true, 4]);
    assert.deepEqual([...till(true)], [false, 0]);
  });
  it('every sale in an LA shop rings it', () => {
    const all = src('lashops.js') + src('lacoast.js');
    const sales = all.match(/walletSpend\([^\n]*'la-shop'\)\) \{\n\s*(.*)/g);
    assert.equal(sales.length, 3);
    sales.forEach(s => assert.match(s, /laTillSound\(\);/));
  });
  it('playSfx and renderLaStore exist nowhere, so nothing asks for them', () => {
    fs.readdirSync(path.join(__dirname, '..', 'js')).filter(f => /^la.*\.js$/.test(f)).forEach(f => assert.doesNotMatch(src(f), /\bplaySfx\b|\brenderLaStore\b/, f));
  });
});
