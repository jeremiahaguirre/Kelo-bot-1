'use strict';

// The view "Inside" (js/insidecam.js; Jeremiah 2026-12-31: "For the helicopters and train allow for a another camera view inside with Kelo as well as
// the others", BUG-773): the table of cabins, the button that comes and goes with him, the way back to the view before, and what a save keeps.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

async function ctxInside() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
  const train = read('js/latrain.js'), line = n => train.match(new RegExp(`^const ${n} = .*$`, 'm'))[0];
  runInCtx(ctx, `
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.6, 0.2, 1000), hooks = [], saves = 0;
    var controls = { target: new THREE.Vector3(), maxPolarAngle: 1.4, minDistance: 4 };
    var keloGroup = new THREE.Group(), keloHead = new THREE.Group(); keloGroup.add(keloHead); scene.add(keloGroup);
    var heli = new THREE.Group(); heli.position.set(200, 12, -180); heli.rotation.set(0.1, 0.8, -0.15); scene.add(heli);
    var vehicleMeshes = { h1: heli }; state.vehicles = [{ id: 'h1', kind: 'air', name: 'A helicopter' }, { id: 'b1', kind: 'air', name: 'A hot air balloon' }]; vehicleMeshes.b1 = new THREE.Group();
    function cabdKind(v) { return v.kind !== 'air' ? v.kind : /balloon|glider/i.test(v.name) ? null : 'helicopter'; }
    var boarding = false; function keloCabBoarding() { return boarding; }
    function keloEveryFrame(f) { hooks.push(f); }
    var laFloor = new THREE.MeshBasicMaterial(); function laTrainMaterials() { return { floor: laFloor }; }
    var btn = { cls: new Set(['hidden']), classList: { toggle(c, on) { on ? btn.cls.add(c) : btn.cls.delete(c); } } };
    var document = { querySelectorAll: q => q.includes('inside') ? [btn] : [] };
    function exploreUpdateUI() {}
    ${['LA_CAR', 'LA_SEAT_H', 'LA_SEAT_Z', 'LA_BAYS'].map(line).join('\n')}
    var car = { group: new THREE.Group() }, laTrip = { train: null, cam: null, camAt: null, seat: null }, indoorTrip = { active: false, pos: { x: 0, y: 0, z: 0 } }; car.group.position.set(500, 3, -900); car.group.rotation.set(0, 1.1, 0.03); scene.add(car.group);
    // he sits at p in the frame g
    function sit(g, x, y, z) { g.updateMatrixWorld(true); const p = g.localToWorld(new THREE.Vector3(x, y, z)); keloGroup.position.copy(p); keloHead.position.set(0, 1.35, 0); keloGroup.updateMatrixWorld(true); return p; }
    function inHeli() { state.riding = 'h1'; sit(heli, 0.24, 0.85, 0.448); }
    function inTrain(seat, at) { indoorTrip.active = true; laTrip.train = { cars: [car] }; laTrip.seat = seat; laTrip.camAt = { car: 0, door: 10.4, side: 1, seat: seat || at }; laTrip.cam = 'ride'; const s = seat || at, p = sit(car.group, s.x, 2.2, s.z); indoorTrip.pos = { x: p.x, y: p.y, z: p.z }; }
    const SEAT = { x: 12.7, z: 1.06, dir: 1, side: 1, h: 0.69 };
  `);
  runInCtx(ctx, read('js/insidecam.js'));
  return ctx;
}

describe('Inside: the table of cabins', () => {
  it('every point of the lens\'s line, near to far, is clear of walls, roof, seats and poles, and not in his head', async () => {
    const ctx = await ctxInside();
    const bad = runInCtx(ctx, `(() => { const bad = [], p = new THREE.Vector3(), h = new THREE.Vector3();
      const line = (c, at, head, tag) => { const S = c.spot(at); for (let z = -1; z <= 1.001; z += 0.05) { insideSpotAt(S, z, p); if (!insideClear(c, at, p)) bad.push([tag, 'wall', +z.toFixed(2), ...p.toArray()]); if (p.distanceTo(head) < INSIDE_HEAD) bad.push([tag, 'head', +z.toFixed(2), +p.distanceTo(head).toFixed(2)]); } };
      const [H, T] = [INSIDE_CABINS.find(c => c.id === 'helicopter'), INSIDE_CABINS.find(c => c.id === 'train')];
      line(H, {}, h.set(0.45, 2.52, 0.42), 'heli');
      for (const b of [-13.5, 13.5, -5.6, 0, 5.6]) for (const dir of [-1, 1]) for (const side of [-1, 1]) { const seat = { x: b - dir * 0.8, z: side * 1.06, dir, side }; line(T, { seat }, h.set(seat.x + dir * 0.1, 1.76 + 2.05, seat.z), 'seat ' + [seat.x, dir, side]); }
      return JSON.stringify(bad.slice(0, 8)); })()`);
    assert.equal(bad, '[]');
  });
  it('every line of the table has all that the view asks for, and the way out ends outside the cabin', async () => {
    const ctx = await ctxInside();
    runInCtx(ctx, `INSIDE_CABINS`).forEach(c => {
      for (const k of ['aboard', 'root', 'solids', 'spot', 'out']) assert.equal(typeof c[k], 'function', c.id + ' ' + k);
      assert.ok(c.id && c.name && c.box.length === 6 && c.fov > 40 && c.fov < 100 && c.glass.length, c.id);
      const way = c.out({ seat: { x: 12.7, z: 1.06, dir: 1, side: 1 }, door: 10.4, side: 1 }), e = way[way.length - 1], b = c.box;
      assert.ok(e[0] > b[1] + 0.35 || e[2] > b[5] + 0.35, c.id + ' ends outside');
    });
  });
});

describe('Inside: the button and the view', () => {
  it('the button is there only while he sits aboard: not while he climbs in, not in the balloon, not on the platform', async () => {
    const ctx = await ctxInside(), shown = js => runInCtx(ctx, `${js}; hooks.forEach(f => f()); !btn.cls.has('hidden')`);
    assert.equal(shown('0'), false);
    assert.equal(shown('inHeli(); boarding = true'), false);
    assert.equal(shown('boarding = false'), true);
    assert.equal(shown("state.riding = 'b1'"), false);
    assert.equal(shown('state.riding = null'), false);
    assert.equal(shown('inTrain(SEAT)'), true);
    assert.equal(shown('{ const p = car.group.localToWorld(new THREE.Vector3(10.4, 1.76, 3.3)); indoorTrip.pos = { x: p.x, y: p.y, z: p.z }; }'), false);
  });
  it('the lens stands still in the cabin while it flies and leans, looks at him, and the horizon leans with it', async () => {
    const ctx = await ctxInside();
    const r = JSON.parse(runInCtx(ctx, `inHeli(); insideCamStart(); insideCamFrame(1 / 30); const P = []; let look = 0;
      for (let i = 0; i < 60; i++) { heli.position.x += 1.4; heli.rotation.z = -0.2 + 0.2 * Math.sin(i / 9); heli.rotation.y += 0.02; sit(heli, 0.24, 0.85, 0.448); insideCamFrame(1 / 30); P.push(heli.worldToLocal(camera.position.clone())); }
      const spread = Math.max(...P.map(p => p.distanceTo(P[0]))), up = new THREE.Vector3(0, 1, 0).applyQuaternion(heli.quaternion).distanceTo(camera.up);
      const h = insideHead(insideCam.cabin, heli, new THREE.Vector3()), d = heli.worldToLocal(controls.target.clone()).sub(P[59]).normalize(), a = h.sub(P[59]).normalize().angleTo(d);
      JSON.stringify([spread, up, a])`));
    assert.ok(r[0] < 1e-6 && r[1] < 1e-6, String(r)); assert.ok(r[2] < 0.6, 'he is in the picture: ' + r[2]);
  });
  it('turned as far as one likes and zoomed to both ends the lens stays where there is room', async () => {
    const ctx = await ctxInside();
    const n = runInCtx(ctx, `inTrain(SEAT); insideCamStart(); insideCamFrame(1 / 30); let out = 0; const c = new THREE.Vector3();
      for (let i = 0; i < 400; i++) { insideCamLook(37, i % 80 < 40 ? 20 : -20); insideCamZoom(i % 100 < 50 ? 1.4 : 0.7); insideCamFrame(1 / 30); car.group.worldToLocal(c.copy(camera.position)); if (!insideClear(insideCam.cabin, insideCam.at, c)) out++; } out`);
    assert.equal(n, 0);
  });
  it('he gets out: the lens goes out after him and the view before is back, with its lens as it was', async () => {
    for (const before of ['follow', 'explore']) {
      const ctx = await ctxInside();
      const r = JSON.parse(runInCtx(ctx, `state.cameraMode = '${before}'; inHeli(); insideCamStart(); for (let i = 0; i < 5; i++) insideCamFrame(1 / 30);
        const inn = state.cameraMode; state.riding = null; let most = 0, n = 0, was = camera.position.clone(); while (state.cameraMode === 'inside' && n++ < 400) { insideCamFrame(1 / 30); most = Math.max(most, was.distanceTo(camera.position)); was.copy(camera.position); }
        JSON.stringify([inn, state.cameraMode, n < 120, most, camera.fov, camera.near, camera.up.y, controls.minDistance, insideDry.half.value.x])`));
      assert.deepEqual([r[0], r[1], r[2]], ['inside', before, true]); assert.ok(r[3] < 0.3, 'no jump: ' + r[3]); assert.deepEqual(r.slice(4), [60, 0.2, 1, 4, 0]);
    }
  });
  it('he is drawn first, then the cabin, its floor last, before the land behind it; glass keeps its place, and all is put back', async () => {
    const ctx = await ctxInside();
    const r = JSON.parse(runInCtx(ctx, `const part = (g, m, o) => { const q = new THREE.Mesh(new THREE.BoxGeometry(), m); q.renderOrder = o; g.add(q); return q; }, B = THREE.MeshBasicMaterial;
      const P = [part(keloHead, new B(), 0), part(car.group, new B(), 3), part(car.group, laFloor, 0), part(car.group, new B({ transparent: true }), 5), part(scene, new B(), 0)], now = () => P.map(p => p.renderOrder);
      inTrain(SEAT); insideCamStart(); insideCamFrame(1 / 30); const a = now(); insideCamToggle(); JSON.stringify([a, now()])`));
    const [him, wall, floor, glass, land] = r[0];
    assert.ok(him < wall && wall < floor && floor < land, String(r[0])); assert.equal(glass, 5); assert.deepEqual(r[1], [0, 3, 0, 5, 0]);
  });
  it('the shell behind the lining is not drawn while the lens is in there, but throws its shadow still, and is drawn again once it goes out', async () => {
    const ctx = await ctxInside();
    const r = JSON.parse(runInCtx(ctx, `const M = laTrainMaterials(), paint = new THREE.MeshBasicMaterial(); laTrainMaterials = () => ({ ...M, body: paint }); const o = new THREE.Mesh(new THREE.BoxGeometry(), paint); car.group.add(o);
      const drawn = () => { const was = o.geometry.drawRange.count; o.onBeforeRender(); const n = o.geometry.drawRange.count; o.onAfterRender(); return [n > 0, o.geometry.drawRange.count === was]; };
      const a = drawn(); inTrain(SEAT); insideCamStart(); insideCamFrame(1 / 30); const b = drawn(); insideCam.leaving = { way: [], i: 0, t: 0 }; const c = drawn(); insideCam.leaving = null; insideCamToggle(); JSON.stringify([a, b, c, drawn(), o.visible])`));
    assert.deepEqual(r, [[true, true], [false, true], [true, true], [true, true], true]);
  });
  it('the helicopter: the panel slopes to him, and its dials show from every place of the lens over it', async () => {
    const ctx = await ctxInside(), src = read('tools/blender/vehicles/helicopter.py'), [, x, y, lean] = src.match(/with at\(([\d.]+), ([\d.]+), 0, rz=-([\d.]+)\), wall\(-\.0005, -\.010, 0, '-x'\)/).map(Number), a = lean * Math.PI / 180, U = 1.6;
    const S = runInCtx(ctx, `INSIDE_CABINS.find(c => c.id === 'helicopter').spot({})`), seen = p => { const d = [p[0] - x * U, p[1] - y * U, p[2]]; return (d[0] * -Math.cos(a) + d[1] * Math.sin(a)) / Math.hypot(...d); };
    for (const k of ['near', 'at', 'far']) assert.ok(seen(S[k]) > 0.3, k + ' ' + seen(S[k])); assert.ok(seen([0.55, 2.56, 0.42]) > 0.8, 'and he reads them ' + seen([0.55, 2.56, 0.42]));
    assert.deepEqual([...S.at], [1.42, 2.52, -0.42]);   // (the place Jeremiah said yes to)
  });
  it('the lining gives daylight back only while the lens is in there: then every material is as it was', async () => {
    const ctx = await ctxInside();
    const r = JSON.parse(runInCtx(ctx, `var hemiLight = { intensity: 0.5 }; const L = new THREE.MeshStandardMaterial({ name: 'paint_lining', color: 0xcccccc }), P = new THREE.MeshStandardMaterial({ name: 'alu', color: 0xcccccc }); for (const m of [L, L, P]) heli.add(new THREE.Mesh(new THREE.BoxGeometry(), m));
      const now = () => [L, P].map(m => +(m.emissive.r * m.emissiveIntensity).toFixed(4)), a = now(); inHeli(); insideCamStart(); insideCamFrame(1 / 30); const b = now(); hemiLight.intensity = 0; insideCamFrame(1 / 30); const c = now(); insideCamToggle(); JSON.stringify([a, b, c, now(), L.emissiveIntensity])`));
    assert.deepEqual([r[0], r[2], r[3], r[4]], [[0, 0], [0, 0], [0, 0], 1]); assert.ok(r[1][0] > 0.02 && r[1][1] === 0, String(r[1]));
  });
  it('the trip is broken off and he is somewhere else: the view before at once, not a lens left behind', async () => {
    const ctx = await ctxInside();
    const r = JSON.parse(runInCtx(ctx, `inTrain(SEAT); insideCamStart(); insideCamFrame(1 / 30); laTrip.train = laTrip.cam = laTrip.camAt = laTrip.seat = null; indoorTrip.active = false; indoorTrip.pos = { x: 0, y: 0, z: 0 }; keloGroup.position.set(0, 0, 0); keloGroup.updateMatrixWorld(true);
      const a = insideCamFrame(1 / 30); JSON.stringify([a, state.cameraMode, insideCam.on])`));
    assert.deepEqual(r, [false, 'follow', false]);
  });
  it('another seat in the same car: over there softly; the key again: back at once; not aboard: it does not start', async () => {
    const ctx = await ctxInside();
    const r = JSON.parse(runInCtx(ctx, `const no = insideCamStart(); inTrain(SEAT); insideCamStart(); insideCamFrame(1 / 30); const S2 = { x: -12.7, z: 1.06, dir: -1, side: 1, h: 0.69 }; inTrain(S2); let most = 0, was = car.group.worldToLocal(camera.position.clone());
      for (let i = 0; i < 200; i++) { insideCamFrame(1 / 30); const p = car.group.worldToLocal(camera.position.clone()); most = Math.max(most, p.distanceTo(was)); was = p; } const S = insideCam.cabin.spot(insideCam.at).at, off = was.distanceTo(new THREE.Vector3(...S)); insideCamToggle(); JSON.stringify([no, most, off, state.cameraMode, insideCam.on])`));
    assert.equal(r[0], false); assert.ok(r[1] < 0.4, String(r[1])); assert.ok(r[2] < 0.05, String(r[2])); assert.deepEqual(r.slice(3), ['follow', false]);
  });
});

describe('Inside: beside the other views', () => {
  it('a save keeps the view before (Follow or Explore), never "inside": it opens on followCam alone', async () => {
    const src = read('js/insidecam.js'); assert.ok(!/followCam\s*=/.test(src), 'the saved view is not touched');
    assert.match(read('js/explore.js'), /if \(typeof state\.followCam === 'boolean'\) state\.cameraMode = state\.followCam \? 'follow' : 'explore';/);
  });
  it('one button in the row with the others, hidden until he is aboard, a key of its own, and the script is loaded', () => {
    const html = read('index.html'), row = html.slice(html.indexOf('aria-label="Camera mode"'), html.indexOf('hud-divider'));
    assert.deepEqual([...row.matchAll(/data-explore-mode="(\w+)"/g)].map(m => m[1]), ['follow', 'explore', 'eyes', 'inside']);
    assert.match(row, /data-explore-mode="inside"[^>]*class="explore-mode-btn hidden"/); assert.ok(html.indexOf('src="./js/insidecam.js"') > html.indexOf('src="./js/followrig.js"'));
    assert.match(read('js/explore.js'), /e\.code === 'KeyI'/);
  });
  it('rain and snow know the cabin (js/matterstate.js)', () => { assert.match(read('js/matterstate.js'), /cabinDry\( vKeloFall \)/); });
});
