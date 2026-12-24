'use strict';
// How bright his welding may be (BUG-230). Jeremiah's video: the arc was a white ball over half the picture from his eyes and over his
// whole back in Follow. Here the real arc (js/weldlook.js) is lit and a small picture of it is worked out pixel by pixel: the plate it
// lights (its lamp's own values, softened as the shader does), the point and its glare as they are sized and coloured that frame, the
// hood's lens in front, tone mapped as the game does. Then the white pixels are counted: eyes and Follow, day and night, every level.
// (The same count on the game's own pictures: scripts/weld-look.cjs.)
const { test } = require('node:test'), assert = require('node:assert/strict'), { createGameContext, runInCtx } = require('./harness'), THREE = require('../node_modules/three');

function setup() {
  const ctx = createGameContext(['js/workshop.js', 'js/welding.js', 'js/weldlook.js', 'js/weldhood.js'], { THREE, MAP_LAYOUT: { weld: { x: 10, z: 5 } } });
  runInCtx(ctx, `
    var WELD_STUDIO = { x: 10, z: 5 }; var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    var weldStudio = { group: new THREE.Group(), gy: 0 }; var renderer = { toneMappingExposure: 0.6 }, postComposer = null, forgeArcLight = new THREE.PointLight(0xffffff, 0);
    weldGlowTexture = (a, b, c) => ({ isTexture: true, stops: [a, b, c].map(q => q.match(/[\\d.]+/g).map(Number)) });
    THREE.SpriteMaterial.prototype.setValues = function (v) { Object.assign(this, v, { color: new THREE.Color(1, 1, 1) }); };
    weldArcBody = () => {};
    // ACES as three does it, near enough on greys: what is over 0.93 on screen is white to the eye
    var aces = x => { x = x / 0.6; const a = x * (x + 0.0245786) - 0.000090537, b = x * (0.983729 * x + 0.4329510) + 0.238081; return Math.pow(Math.max(0, Math.min(1, a / b)), 1 / 2.2); };
    function picture({ kind, eye, fov, exposure, hdr, lens, bloom }) {
      renderer.toneMappingExposure = exposure; postComposer = hdr ? {} : null; weldLens.see = lens ? 0.2 : 1; const pool = new THREE.Vector3(10, 1.46, 5.6), tip = pool.clone(); tip.y += 0.006;
      camera.position.copy(pool).add(new THREE.Vector3(...eye)); camera.fov = fov; camera.lookAt(pool); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      let worst = { white: 0, wide: 0 };
      for (let f = 0; f < 40; f++) {
        weldArcShow(pool, tip, kind, new THREE.Vector3(1, 0, 0), 1 / 60); const A = weldArcLook, W = 192, H = 108, ray = new THREE.Raycaster(), L = forgeArcLight, P = new THREE.Vector3(), per = H / (2 * Math.tan(fov * Math.PI / 360));
        if (f % 13) { weldArcRest(1 / 60); continue; }
        const c = A.glow.position.clone().project(camera), cx = (c.x + 1) / 2 * W, cy = (1 - c.y) / 2 * H, d = camera.position.distanceTo(A.glow.position), rg = A.glow.scale.x / 2 / d * per, rc = A.core.scale.x / d * per, st = A.glow.material.map.stops, plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -pool.y);
        let white = 0, x0 = W, x1 = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          ray.setFromCamera({ x: (x + 0.5) / W * 2 - 1, y: 1 - (y + 0.5) / H * 2 }, camera); let v = 0;
          if (ray.ray.intersectPlane(plane, P)) { const r2 = P.distanceToSquared(L.position), cos = (L.position.y - P.y) / Math.sqrt(r2), E = L.intensity * cos / Math.max(Math.pow(r2, L.decay / 2), 0.01) * (WELD_ARC_OK ? r2 / (r2 + WELD_ARC.soft) : r2 / (r2 + WELD_ARC.soft)); v = 0.42 * E / Math.PI + 0.05; }   // (bright bare steel, its scatter: nothing near the arc is lighter)
          if (lens) v *= WELD_LENS.dark[1];
          const q = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), k = q / rg; let g = 0;
          if (k < 1) { const a = k < 0.25 ? st[0][3] + (st[1][3] - st[0][3]) * k / 0.25 : st[1][3] * (1 - (k - 0.25) / 0.75); g = a * (hdr ? Math.pow(A.glow.material.color.g, 2.2) : A.glow.material.color.g); }   // (its colour is an sRGB one; Low adds it to the finished picture)
          const core = q < Math.max(0.5, rc) ? Math.pow(A.core.material.color.g, 2.2) : 0, s = hdr ? aces((v + g + core) * exposure) : Math.min(1, aces(v * exposure) + g + core);
          if (s > 0.93) { white++; if (x < x0) x0 = x; if (x > x1) x1 = x; }
        }
        worst = { white: Math.max(worst.white, white / (W * H) * 100), wide: Math.max(worst.wide, white ? (x1 - x0 + 1) / H * 100 : 0) }; weldArcRest(1 / 60);
      }
      return worst;
    }`);
  return ctx;
}
const VIEWS = { 'his eyes': { eye: [0.1, 0.55, 0.5], fov: 58, lens: true }, Follow: { eye: [0.6, 1.9, 5.2], fov: 50 }, 'Explore, close': { eye: [0.5, 0.5, -0.7], fov: 50 }, 'right before the lens': { eye: [0.2, 0.25, 0.2], fov: 50 } };

test('BUG-230: the arc is a small white point in the picture, at every hour, level and process, also close to the lens', () => {
  // (its light jumps by chance: looked at with the dice at their highest, their lowest and in the middle, not as they happen to fall. Left to chance the plate
  // burnt out white at the top of a jump at night, and this said so 12 times in 100)
  for (const dice of [0.99999, 0.5, 0]) {
  const ctx = setup(), out = []; runInCtx(ctx, `Math.random = () => ${dice}`);
  for (const kind of ['tig', 'mig', 'stick']) for (const [view, v] of Object.entries(VIEWS)) for (const [hour, exposure] of [['day', 0.6], ['night', 1.1]]) for (const [level, hdr] of [['Low', false], ['Medium and High', true]]) {
    const r = runInCtx(ctx, `picture(${JSON.stringify({ kind, exposure, hdr, ...v })})`); out.push([kind, view, hour, level, r.white, r.wide]);
    assert.ok(r.white < (v.lens ? 1 : view === 'right before the lens' ? 6 : 2), `${kind}, ${view}, ${hour}, ${level}: ${r.white.toFixed(2)} % of the picture white`);
    // (through the lens nothing is burnt out; from outside bright steel right at the arc may be: a spot of some centimetres. The last view is 0.2 m from it)
    assert.ok(r.wide < (v.lens ? 9 : view === 'right before the lens' ? 42 : 17), `${kind}, ${view}, ${hour}, ${level}: white over ${r.wide.toFixed(1)} % of the height`);
  }
  assert.ok(out.some(o => o[4] > 0), 'and it is there: white somewhere');
  }
});

test('BUG-230: his light is stronger in the picture at night, as the hall round it is, TIG steady, the others jump to be seen (BUG-333) and never flash', () => {
  const ctx = setup();
  const r = JSON.parse(runInCtx(ctx, `JSON.stringify(['tig', 'mig', 'stick'].map(kind => [0.6, 1.1].map(ex => { renderer.toneMappingExposure = ex; const p = new THREE.Vector3(10, 1.46, 5.6), t = p.clone().setY(1.47), a = []; for (let i = 0; i < 400; i++) { weldArcShow(p, t, kind, null, 1 / 60); if (i > 30) a.push(forgeArcLight.intensity * ex); weldArcRest(1 / 60); } let jump = 0; for (let i = 1; i < a.length; i++) jump = Math.max(jump, Math.abs(a[i] - a[i - 1]) / a[i]); return { mean: a.reduce((x, y) => x + y) / a.length, swing: (Math.max(...a) - Math.min(...a)) / 2 / WELD_ARC.light, jump }; })))`));
  r.forEach(([day, night], i) => { const more = night.mean / day.mean; assert.ok(more > 1.05 && more < 1.6, `${more}`);   /* (the hall's lamps are 1.8 times as bright in the picture then) */ assert.ok(day.swing < (i ? 0.35 : 0.04), `swing ${day.swing}`); assert.ok(day.jump < 0.13, `from one frame to the next ${day.jump}`); });
});

test('BUG-230: TIG throws no sparks; the others throw thin short streaks that fall and bounce, none over 6 cm', () => {
  const ctx = setup();
  const r = JSON.parse(runInCtx(ctx, `(() => { const s = weldSparksMake(scene), P = s.geometry.attributes.position; let most = 0, low = 9, up = 0, n = 0;
    for (let i = 0; i < 240; i++) { weldSparksThrow(s, WELD_ARC.mig.sparks, 1 / 60, p => { p.x = p.z = 0; p.y = 1.45; p.vx = 1.5; p.vy = 1; p.vz = 0; p.max = 0.9; }); const was = s.userData.p.map(p => p.vy); n = Math.max(n, weldSparksFrame(s, 1 / 60, () => 1.44));
      const c = s.geometry.drawRange.count; for (let k = 0; k < c; k += 2) { most = Math.max(most, Math.hypot(P.getX(k) - P.getX(k + 1), P.getY(k) - P.getY(k + 1), P.getZ(k) - P.getZ(k + 1))); low = Math.min(low, P.getY(k)); } up += s.userData.p.filter((p, j) => was[j] < -0.2 && p.vy > 0.02).length; }
    return JSON.stringify({ line: Boolean(s.isLineSegments), most: most / 1.6 * 100, low, up, n, tig: [WELD_ARC.tig.sparks, WELD_ARC.tig.spatter, WELD_ARC.tig.smoke] }); })()`));
  assert.ok(r.line, 'lines, not round points'); assert.ok(r.most < 5.8, `${r.most} cm`); assert.ok(r.low >= 1.4399); assert.ok(r.up > 5, 'they bounce'); assert.ok(r.n > 10); assert.deepEqual(r.tig, [0, 0, 0]);
});

test('BUG-230: a box on a post is welded where the two meet, not along the box edge in the air', () => {
  const ctx = setup();
  const r = JSON.parse(runInCtx(ctx, `(() => { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 24)), box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.24)); post.position.y = 0.1; box.position.y = 0.25;
    const b = new THREE.Box3().setFromObject(box), s = weldFootSeam(box, b, [post]), own = weldFootSeam(box, b), a = [0, 0.5, 1].map(u => s(u).toArray()); return JSON.stringify({ a, over: s.over, own: own(0.5).z, plain: own.over }); })()`));
  assert.ok(r.over); assert.ok(!r.plain); r.a.forEach(p => { assert.ok(Math.hypot(p[0], p[2]) < 0.07 && Math.hypot(p[0], p[2]) > 0.05, String(p)); }); assert.ok(r.own > 0.12);
});

test('BUG-230: torch, gun and tongs are real size, held round the handle, with their working end marked', () => {
  const b = require('node:fs').readFileSync(require('node:path').join(__dirname, '../assets/models/workshop/weld-tools.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), at = {}, box = {};
  const walk = (i, t, top) => { const N = j.nodes[i], p = t.map((v, k) => v + (N.translation || [0, 0, 0])[k]); at[N.name] = p; assert.ok(!N.rotation && !N.scale, N.name); if (N.mesh !== undefined) { const B = box[top] || (box[top] = { lo: [9, 9, 9], hi: [-9, -9, -9] }); j.meshes[N.mesh].primitives.forEach(q => { const a = j.accessors[q.attributes.POSITION]; for (let k = 0; k < 3; k++) { B.lo[k] = Math.min(B.lo[k], a.min[k] + p[k]); B.hi[k] = Math.max(B.hi[k], a.max[k] + p[k]); } }); } (N.children || []).forEach(c => walk(c, p, top)); };
  j.scenes[0].nodes.forEach(n => walk(n, [0, 0, 0], j.nodes[n].name));
  const len = n => box[n].hi.map((v, k) => v - box[n].lo[k]);
  assert.ok(Math.abs(len('tig_torch')[0] - 0.025) < 0.003, 'the torch is as thick as a thumb'); assert.ok(len('tig_torch')[2] > 0.18 && len('tig_torch')[2] < 0.26);
  assert.ok(Math.abs(len('mig_gun')[0] - 0.033) < 0.004); assert.ok(len('mig_gun')[2] > 0.28 && len('mig_gun')[2] < 0.36); assert.ok(Math.abs(len('filler_rod')[0] - 0.6) < 0.001); assert.ok(Math.abs(len('filler_rod')[1] - 0.0024) < 0.0003);
  ['tig_torch', 'mig_gun', 'stick_holder'].forEach(n => {
    ['tip', 'axis', 'back'].forEach(m => assert.ok(at[n + '_' + m], n + '_' + m)); const t = at[n + '_tip'], a = at[n + '_axis'], B = box[n];
    assert.ok(t[1] - B.lo[1] < 0.003, n + ': nothing reaches below its tip'); assert.ok(Math.abs(Math.hypot(a[1] - t[1], a[2] - t[2]) - 0.1) < 0.002, n + ': the axis is 10 cm up the electrode');
    assert.ok(B.lo[2] < -0.05 && B.hi[2] > 0.03 && B.lo[1] < 0 && B.hi[1] > 0, n + ': his fist, at the origin, is round the handle');
  });
});

test('BUG-230: the bead does not run out on a piece of many parts, and a weld blob is no part to weld on', () => {
  const ctx = setup();
  const r = JSON.parse(runInCtx(ctx, `(() => { weldRig.seam = (u, out) => out.set(u * 0.36, 1.46, 0); const n = weldRippleCount(), g = new THREE.Group(); [0.1, 0.3, 0.2].forEach((y, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial()); m.position.y = y; m.userData = i === 2 ? { weldBead: true } : {}; g.add(m); }); getAnalyticalGroundHeight = () => 0; weldPieceOnTable(g, 1); return JSON.stringify({ n, parts: g.userData.weldParts.length, left: g.children.length, max: WELD_BEAD.max, step: WELD_BEAD.step / 1.6 * 1000 }); })()`));
  assert.ok(r.n * 8 < r.max, `${r.n} ripples a seam, room for ${r.max}`); assert.ok(r.step > 2 && r.step < 3.2, 'a dime every 2 to 3 mm'); assert.deepEqual([r.parts, r.left], [2, 2]);
});

test('his hand turns to the rod one way round: never from one side to the other between two frames (live the rod leapt 45 cm)', () => {
  const ctx = setup();
  const worst = runInCtx(ctx, `(() => { const rest = new THREE.Quaternion(), to = new THREE.Quaternion(), out = new THREE.Quaternion(), mem = new THREE.Quaternion(0, 0, 0, 0), was = new THREE.Quaternion(), ax = new THREE.Vector3(0.2, 1, 0.1).normalize(); let most = 0;
    for (let i = 0; i <= 200; i++) { to.setFromAxisAngle(ax, 2.7 + 0.9 * i / 200); weldTurnBy(out, rest, to, i / 200, mem); if (i) most = Math.max(most, was.angleTo(out)); was.copy(out); } return JSON.stringify([most, was.angleTo(to)]); })()`);
  const [most, end] = JSON.parse(worst); assert.ok(most < 0.05, `at most ${most.toFixed(2)} radians a frame`); assert.ok(end < 1e-3, 'and it gets there');
});

test('round a curved seam the torch goes along only in part, so his arm reaches the whole of it (live 12 cm off the pool)', () => {
  const ctx = setup();
  const turned = runInCtx(ctx, `(() => { keloGroup = new THREE.Group(); keloGroup.position.set(10, 0, 6.06); const at = (u, o) => o.set(10 + 0.28 * Math.sin((u - 0.5) * 2.4), 1.5, 5.3 + 0.28 * Math.cos((u - 0.5) * 2.4));
    weldRig.seam = at; const a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(); weldSeamDir(0.05, a, o); weldSeamDir(0.95, b, o); const seam = a.angleTo(b);
    weldTool.node = { userData: { up: new THREE.Vector3(0, 1, 0) } }; weldTorchAim(0.05, 'mig'); const q = weldAim.torch.clone(); weldTorchAim(0.95, 'mig'); weldTool.node = null; weldRig.seam = null; return JSON.stringify([seam, q.angleTo(weldAim.torch)]); })()`);
  const [seam, torch] = JSON.parse(turned); assert.ok(seam > 1.8, `the seam turns ${seam.toFixed(2)}`); assert.ok(torch < seam * 0.35, `the torch ${torch.toFixed(2)} of ${seam.toFixed(2)}`);
});

test('his wrists go with his forearms: a hand closed round torch or rod is never folded back into its own cuff', () => {
  const ctx = setup(), out = JSON.parse(runInCtx(ctx, `(() => { const r = [];
    for (const [fore, bar] of [[[0.12, -0.72, 0.68], [-0.42, -0.36, -0.83]], [[-0.07, -0.53, 0.84], [0.72, 0.3, -0.63]], [[0.03, -0.63, 0.77], [-0.78, -0.36, -0.51]]]) for (const side of ['left', 'right']) {
      const F = new THREE.Vector3(...fore).normalize(), Z = new THREE.Vector3(...bar).normalize(); weldAim.drawn[side].copy(F); weldAim.fore[side].set(0, 0, 0);
      const q = weldHandRound(side, Z, new THREE.Quaternion()), Y = new THREE.Vector3(0, 1, 0).applyQuaternion(q), H = new THREE.Vector3(0, 0, 1).applyQuaternion(q); r.push([Y.angleTo(F) * 57.3, H.angleTo(Z) * 57.3]); }
    return JSON.stringify(r); })()`));
  out.forEach(([wrist, slant]) => { assert.ok(wrist < 35, `wrist bent ${wrist.toFixed(0)} degrees`); assert.ok(slant < 25, `the bar ${slant.toFixed(0)} degrees aslant in his fist`); });
});

test('a part to be painted is bare steel while he welds it, and gets its own finish last, without a jump', () => {
  const ctx = setup(), r = JSON.parse(runInCtx(ctx, `(() => { const m = new THREE.MeshStandardMaterial({ color: 0x38bdf8 }); m.userData.finish = 'painted'; const s = new THREE.MeshStandardMaterial({ color: 0x94a3b8 }); s.userData.finish = 'steel';
    const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(), m), b = new THREE.Mesh(new THREE.BoxGeometry(), s); g.add(a, b); weldStockLook(g); const grey = a.material.color.getHSL({}).s, same = b.material === s; let most = 0, was = a.material.color.clone();
    for (let i = 1; i <= 60; i++) { weldPaintTo(a, i / 60); const c = a.material.color; most = Math.max(most, Math.abs(c.r - was.r), Math.abs(c.g - was.g), Math.abs(c.b - was.b)); was = c.clone(); }
    return JSON.stringify({ grey, same, most, done: a.material === m, left: weldPainted(g).length }); })()`));
  assert.ok(r.grey < 0.12, `saturation ${r.grey}`); assert.ok(r.same); assert.ok(r.most < 0.03, `a step of ${r.most}`); assert.ok(r.done); assert.equal(r.left, 0);
});

test('the heat colours lie along a curved bead without gaps or doubles', () => {
  const ctx = setup(), r = JSON.parse(runInCtx(ctx, `(() => { const R = [], rad = 0.3; for (let i = 0; i < 40; i++) { const t = i * WELD_BEAD.step / rad; R.push({ p: new THREE.Vector3(Math.sin(t) * rad, 0, Math.cos(t) * rad), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t), frame: null }); }
    const end = (i, sx, z) => { const g = weldTintGap(R, i, 1), b = weldTintBend(R, i, 1); return new THREE.Vector3(sx * 0.5 * g * (1 + b * z), 0, z * 0.056).applyQuaternion(R[i].q).add(R[i].p); }; let worst = 0; for (let i = 3; i < 36; i++) for (const z of [-0.5, 0, 0.5]) worst = Math.max(worst, end(i, 1, z).distanceTo(end(i + 1, -1, z))); return JSON.stringify(worst / 1.6 * 1000); })()`));
  assert.ok(r < 0.1, `${r} mm between two strips`);
});

test("the torch's lead: its ends where they are plugged in and held, round and whole, and it slides from one way to another", () => {
  const ctx = setup(), r = JSON.parse(runInCtx(ctx, `(() => { let now = 0; performance.now = () => now; const c = { radius: 0.016, mesh: new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()) }, V = (...a) => new THREE.Vector3(...a), A = V(0, 0, 0), B = V(2, 0.5, 0), way = z => new THREE.CatmullRomCurve3([A, V(0.5, 0.2, z), V(1.5, 0.2, z), B], false, 'centripetal');
    weldLeadEase(c, way(0), A, B); const g = c.mesh.geometry, P = g.attributes.position, out = { most: 0, ends: 0, thick: 0 }; let was = c.pts.map(p => p.clone());
    for (let f = 0; f < 90; f++) { now += 16.7; weldLeadEase(c, way(1), A, B); c.pts.forEach((p, i) => { out.most = Math.max(out.most, p.distanceTo(was[i])); was[i].copy(p); }); out.ends = Math.max(out.ends, c.pts[0].distanceTo(A), c.pts[40].distanceTo(B)); }
    for (let i = 0; i <= 40; i++) for (let j = 0; j < 9; j++) out.thick = Math.max(out.thick, Math.abs(V().fromBufferAttribute(P, i * 9 + j).distanceTo(c.pts[i]) - 0.016)); out.there = Math.max(...c.pts.map(p => p.z)); out.moving = c.moving; out.same = c.mesh.geometry === g; return JSON.stringify(out); })()`));
  assert.ok(r.most < 0.12, `${r.most} in a frame`); assert.ok(r.ends < 1e-6); assert.ok(r.thick < 1e-6); assert.ok(r.there > 0.95); assert.ok(!r.moving); assert.ok(r.same);
});

test('a bead lies between two parts, never on the table: also for one that stands beside the others', () => {
  const ctx = setup(), r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => {
    const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial()); m.position.set(x, y + h / 2, z); m.updateMatrixWorld(true); return m; };
    const a = box(0.5, 0.2, 0.5, 0, 1.44, 0), on = box(0.2, 0.3, 0.2, 0, 1.64, 0), beside = box(0.3, 0.5, 0.3, 0.38, 1.44, 0), y = m => [0, 0.5, 1].map(u => weldFootSeam(m, new THREE.Box3().setFromObject(m), [a])(u).toArray());
    return { on: y(on), beside: y(beside) };
  })())`));
  for (const p of r.on) { assert.ok(Math.abs(p[1] - 1.64) < 1e-6); assert.ok(p[2] > 0.09 && p[2] < 0.12, 'at the foot of the upper one'); }
  for (const p of r.beside) { assert.ok(Math.abs(p[1] - 1.64) < 1e-6, 'along the edge of the one it touches, not the table'); assert.ok(p[0] > 0.2 && p[0] < 0.28, 'where the two meet: ' + p[0]); }
  assert.match(require('fs').readFileSync(require('path').join(__dirname, '../js/welding.js'), 'utf8'), /if \(i === 0 && n > 1\) \{[^}]*continue; \}/, 'the first part gets no bead: it only stands on the table');
});
test('his free hand lies palm down, fingers away from him, thumb toward the work', () => {
  const ctx = setup(), r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => { const q = weldHandFlat(new THREE.Quaternion()), v = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q).toArray(); return { back: v(-1, 0, 0), fingers: v(0, -1, 0), thumb: v(0, 0, 1) }; })())`));
  assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify([WELD_FLAT.high, WELD_FLAT.grip])')), [0.024, 0.15], 'on the table, not over it (measured live: change these only with a new measurement)');
  assert.ok(r.back[1] > 0.99); assert.ok(r.fingers[2] < -0.9 && Math.abs(r.fingers[1]) < 1e-6); assert.ok(r.thumb[0] < -0.9);
});
test('the shadow of his body in the arc light: what is worked out for each bar says where a direction meets it', () => {
  const ctx = setup(), r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => {
    // the same sums as the shader's, against the nearest two points of ray and bar found by trying them all
    const q = new THREE.Vector3(1, 1.5, -2); weldArcU.set([q.x, q.y, q.z, 1]); let seed = 5, worst = 0, hit = 0; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, V = k => new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(k), U = o => new THREE.Vector3(weldArcU[o * 4], weldArcU[o * 4 + 1], weldArcU[o * 4 + 2]);
    for (let n = 0; n < 60; n++) {
      const mid = V(1).setLength(0.8 + R()), v = V(1).setLength(0.5), a = mid.clone().sub(v).add(q), b = mid.clone().add(v).add(q), i = n % WELD_BARS; weldArcBar(i, a, b, 0.1);
      const d = mid.clone().addScaledVector(v, 2 * R() - 1).add(V(0.25)).normalize(), far = 4, x = d.dot(U(5 + i * 4)), y = d.dot(U(6 + i * 4)), c = U(3 + i * 4).addScaledVector(U(4 + i * 4), Math.max(0, Math.min(1, y / Math.max(x + y, 1e-4)))); c.addScaledVector(d, -Math.max(0, Math.min(far, c.dot(d))));
      let best = 9; for (let k = 0; k <= 400; k++) { const p = a.clone().sub(q).lerp(b.clone().sub(q), k / 400), t = Math.max(0, Math.min(far, p.dot(d))); best = Math.min(best, p.addScaledVector(d, -t).length()); }
      worst = Math.max(worst, Math.abs(c.length() - best)); if (best < 0.1) hit++;
    }
    return { n: WELD_ARC_N, len: weldArcU.length, bars: WELD_BARS, worst, hit, thick: weldArcU[(3) * 4 + 3] };
  })())`));
  assert.ok(r.hit > 15 && r.hit < 60, String(r.hit)); assert.ok(r.worst < 0.03, 'off by ' + r.worst); assert.ok(Math.abs(r.thick - 100) < 1e-3);
  assert.equal(r.len, r.n * 4); assert.equal(r.n, 3 + r.bars * 4);
});
test('one coarse shadow in place of the rounded parts, and plain parts joined into one with their own colours', () => {
  const ctx = setup(), r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => {
    const g = new THREE.Group(), add = (c, rough, metal, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24).translate(0, y, 0), new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal })); m.material.color.setRGB((c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255); m.castShadow = true; g.add(m); return m; };
    const list = [add(0x204060, 0.4, 0, 0), add(0xc0a020, 0.7, 0.9, 0.2)], tris = list.reduce((a, m) => a + m.geometry.index.count / 3, 0), j = weldJoinPlain(g, 'test'); weldShadowOf(g, 'test', 0.03);
    const s = g.children.find(o => o.name === 'weldShadow'), uv = j.geometry.attributes.uv, at = i => Math.floor(uv.getX(i) * weldPalette.n), C = weldPalette.map.image.data, R = weldPalette.rm.image.data, last = uv.count - 1, px = (A, i) => [...A.slice(i * 4, i * 4 + 3)];
    return { tris, joined: j.geometry.index.count / 3, shadow: s.geometry.index.count / 3, kids: g.children.length, casts: [j.castShadow, s.castShadow, j.userData.noShadow], a: [px(C, at(0)), px(R, at(0))], b: [px(C, at(last)), px(R, at(last))] };
  })())`));
  assert.equal(r.joined, r.tris); assert.ok(r.shadow < r.tris / 4 && r.shadow > 40, String(r.shadow)); assert.equal(r.kids, 2); assert.deepEqual(r.casts, [false, true, true]);
  assert.deepEqual(r.a, [[0x20, 0x40, 0x60], [255, 102, 0]]); assert.deepEqual(r.b, [[0xc0, 0xa0, 0x20], [255, 179, 230]]);
});
test('the arc light in the shaders: KELO_ARC is asked for before it is compared (WebGL does not compile it otherwise), and only what is within reach has it', () => {
  const ctx = setup(), r = JSON.parse(runInCtx(ctx, `JSON.stringify(['lights_pars_begin', 'lights_fragment_begin', 'lights_fragment_end'].map(k => THREE.ShaderChunk[k]))`));
  // (the preprocessor's own way through it: with and without the define)
  const run = (src, D) => { const st = [true], out = []; for (const l of src.split('\n')) { const t = l.trim(), m = /^#\s*(if|ifdef|ifndef|elif|else|endif)\b(.*)/.exec(t), on = st.every(Boolean); if (!m) { if (on) out.push(l); continue; } if (m[1] === 'endif') { st.pop(); continue; } if (m[1] === 'else') { const w = st.pop(); st.push(!w); continue; }
    if (/KELO_ARC/.test(l)) { const guarded = /defined\( KELO_ARC \)/.test(l); if (!guarded && on) assert.ok('KELO_ARC' in D, 'compared though not defined: ' + l); st.push(guarded ? 'KELO_ARC' in D : D.KELO_ARC > 1); } else st.push(true); } return out.join('\n'); };
  r.forEach((src, i) => { if (!/keloArc/.test(src)) return assert.ok(typeof src === 'string'); assert.ok(!/keloArc/.test(run(src, {})), 'nothing of it without the define: ' + i); assert.ok(run(src, { KELO_ARC: 2 }).length > run(src, { KELO_ARC: 1 }).length - 1); });
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/weldlook.js'), 'utf8'); (src.match(/#if[^\n]*KELO_ARC > 1/g) || []).forEach(l => assert.ok(l === '#if KELO_ARC > 1', l));
});

test('BUG-333: hood all the way down, torch there and his eyes on the seam before the arc, also at a slow picture rate; the arc is out a while before it goes up', async () => {
  const ctx = setup();
  for (const [fps, name] of [[30, 'quick'], [4, 'slow']]) {
    const r = JSON.parse(await runInCtx(ctx, `(async () => { let clock = 0, now = 0; const dt = 1 / ${fps}; performance = { now: () => now };
      const frame = () => { now += dt * 1000; const d = Math.min(0.1, dt); weldRig.clock += d; const want = weldRig.hoodDown ? 0 : WELD_HOOD.up; weldRig.hoodAngle += (want - weldRig.hoodAngle) * (1 - Math.exp(-(weldRig.hoodDown ? 18 : 8) * d)); };
      let due = 0, n = 0; setTimeout = (f, ms) => { if (++n > 2000) throw new Error('waits for ever ' + [now, due, weldRig.clock, weldRig.hoodAngle]); due = Math.max(due, now) + ms; while (now < due) frame(); f(); };
      globalThis.state = globalThis.state || {}; weldSetupState = () => ({ hoodAt: 'head' }); weldRig.hoodDown = false; weldRig.hoodAngle = WELD_HOOD.up; await weldHoodDown(); const at = weldRig.hoodAngle, c = weldRig.clock; await weldDrawn(0.9); return JSON.stringify({ at, held: weldRig.clock - c }); })()`));
    assert.ok(r.at > -0.04, `${name}: the hood stands at ${r.at} when the arc may start`); assert.ok(r.held >= 0.89, `${name}: ${r.held} s`);
  }
});

test('BUG-333: the arc is no part of a square of the map (js/chunks.js), so it is drawn from its first frame, wherever it burns', () => {
  const ctx = setup(), own = runInCtx(ctx, 'weldArcParts().group.frustumCulled'), chunks = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/chunks.js'), 'utf8');
  assert.equal(own, false); assert.match(chunks, /function chunkIsDynamic\(o\) \{\s+if \([^\n]*o\.frustumCulled === false\) return true;/);
});
