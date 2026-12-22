'use strict';
// The Hollywood shop fronts (js/lahollywood.js): full-lot shops whose wings are a row of department fronts beside the
// real-size A-101 centre bay; and mirrored ornaments, which must not be merged inside out (js/latrain.js).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const U = 1.6;

const ctx = createGameContext([]);
ctx.T3 = require('three');
runInCtx(ctx, `THREE = T3; var LA_BUILDERS = [], LA_K = 0.416, LA_LAYER = 5; function laOnReady() {}`);
loadScript(ctx, 'js/latrain.js');
loadScript(ctx, 'js/lahollywood.js');
loadScript(ctx, 'js/lafronts.js');
runInCtx(ctx, `var signs = []; laFrSign = (W, text, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial()); m.name = 'sign ' + text; signs.push(m); return m; };`);

describe('Hollywood wings: a row of department fronts', () => {
  const r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => {
    const mat = () => new THREE.MeshStandardMaterial(), front = new THREE.Group(), wins = [];
    for (let i = 0; i < 6; i++) wins.push({ kind: 'win', c: -(laM(7.6) + i * laM(4.6)), w: laM(4.0) });
    const xin = laM(5.35), xout = laM(33), awn = [mat(), mat()];
    const bays = laHwBays({}, front, wins, xin, xout, -1, { from: 3.75, tops: [7.4, 8.2, 7.0], walls: [mat(), mat(), mat()], trim: mat(), names: ['A', 'B', 'C'], signBg: '', signFg: '', awn });
    const b = new THREE.Box3(), box = o => { b.setFromObject(o); return { x0: b.min.x, x1: b.max.x, y0: b.min.y, y1: b.max.y, z1: b.max.z }; };
    front.updateMatrixWorld(true);
    return { bays, xin, xout, wins, awnings: front.children.filter(o => awn.includes(o.material)).map(box), signs: signs.map(s => ({ n: s.name, ...box(s) })) };
  })())`));
  it('side by side from the centre bay to the lot\'s end, no gap and no overlap, two windows each', () => {
    assert.equal(r.bays.length, 3);
    assert.ok(Math.abs(r.bays[0].lo - r.xin) < 1e-6 && Math.abs(r.bays[2].hi - r.xout) < 1e-6);
    r.bays.slice(1).forEach((b, i) => assert.ok(Math.abs(b.lo - r.bays[i].hi) < 1e-6));
    r.bays.forEach(b => assert.equal(r.wins.filter(w => Math.abs(w.c) > b.lo && Math.abs(w.c) < b.hi).length, 2));
  });
  it('each its own height, its sign inside its own front and above the windows', () => {
    assert.equal(new Set(r.bays.map(b => b.top)).size, 3);
    r.signs.forEach((s, i) => { const b = r.bays[i]; assert.ok(-s.x1 >= b.lo && -s.x0 <= b.hi, s.n); assert.ok(s.y0 > 3.75 * U && s.y1 < b.top, s.n); });
  });
  it('the awnings hang clear over the sidewalk: 2.4 m or more up, no more than 1.3 m out', () => {
    assert.ok(r.awnings.length >= 6);
    r.awnings.forEach(a => { assert.ok(a.y0 >= 2.4 * U, `an awning ${(a.y0 / U).toFixed(2)} m up`); assert.ok(a.z1 <= 1.3 * U, `${(a.z1 / U).toFixed(2)} m out`); });
  });
});

describe('merging mirrored things', () => {
  it('a thing with a negative scale keeps its outside out', () => {
    const inward = runInCtx(ctx, `(() => {
      const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial();
      for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 3), mat); m.position.x = s * 4; m.scale.x = s; g.add(m); }
      laMergeStatic(g);
      const P = g.children[0].geometry.attributes.position, N = g.children[0].geometry.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
      let bad = 0;
      for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); n.fromBufferAttribute(N, i); if (b.cross(c).dot(n) <= 0) bad++; }
      return bad;
    })()`);
    assert.equal(inward, 0, `${inward} triangles face inward`);
  });
});

describe('joining over several frames', () => {
  it('stays in place when the city it stands in is worked out between two steps', () => {
    const far = runInCtx(ctx, `(() => {
      const city = new THREE.Group(), g = new THREE.Group(), box = m => { for (const x of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); o.position.x = x; g.add(o); } };
      city.position.x = 12000; g.position.x = 40; city.add(g); for (let i = 0; i < 3; i++) box(new THREE.MeshStandardMaterial({ color: i + 1 }));
      const it = laMergeStaticSteps(g); it.next(); it.next(); city.updateMatrixWorld(true); while (!it.next().done);
      return Math.max(...g.children.map(o => { o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.center.length(); }));
    })()`);
    assert.ok(far < 1e-3, `${far} units off`);
  });
});

describe('what the fronts are made of and lit by (js/lafronts.js)', () => {
  const q = code => JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${code} })())`));
  it('neon letters: every letter of both signs, the asked height, the tubes inside their channels', () => {
    const r = q(`const g = new THREE.Group(), ch = new THREE.MeshStandardMaterial(), tu = new THREE.MeshStandardMaterial(), out = [];
      for (const [t, cap, gap] of [['BRIGHT BYTE', laM(1.6), 0.26], ['*STAR LANE*', laM(0.75), 0.3]]) {
        const p = new THREE.Group(), w = laFrNeonWords(p, t, 0, 10, 0.2, cap, ch, tu, { stroke: laM(0.2), gap }), b = m => { const x = new THREE.Box3(); p.children.filter(c => c.material === m).forEach(c => x.expandByObject(c)); return x; };
        const c = b(ch), u = b(tu); let nan = 0; p.children.forEach(k => k.geometry.attributes.position.array.forEach(v => { if (!Number.isFinite(v)) nan++; }));
        out.push({ t, w, cap, nan, missing: [...t].filter(k => k !== ' ' && !LA_FR_LETTERS[k]), c: [c.min, c.max], u: [u.min, u.max] });
      }
      return out;`);
    for (const s of r) {
      assert.deepEqual(s.missing, []); assert.equal(s.nan, 0);
      const h = s.c[1].y - s.c[0].y; assert.ok(h > s.cap && h <= s.cap + 2 * 0.2 * U + 1e-6, `${s.t}: ${h / U} m high`);
      assert.ok(s.u[0].x > s.c[0].x && s.u[1].x < s.c[1].x && s.u[0].y > s.c[0].y && s.u[1].y < s.c[1].y, `${s.t}: a tube outside its channel`);
      assert.ok(s.c[0].z >= 0.2 - 1e-6, 'nothing behind the board it stands on');
    }
    assert.ok(r[0].w < 18 * U && r[1].w < 8.2 * U, `the words fit their boards: ${r.map(s => s.w / U)}`);
  });
  it('letters face the street (none is seen inside out)', () => {
    const bad = q(`let bad = 0; const v = [0, 1, 2].map(() => new THREE.Vector3());
      const prof = [[1, 0], [1, 2], [-1, 2], [-1, 0]], g = laFrSweep([[0, 0], [0, 10], [8, 10]], prof, false, false), P = g.attributes.position;
      for (let i = 0; i < P.count; i += 3) { v.forEach((o, k) => o.fromBufferAttribute(P, i + k)); if (v.every(o => Math.abs(o.z - 2) < 1e-6) && v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).z <= 0) bad++; }
      return bad;`);
    assert.equal(bad, 0);
  });
  it('a shop\'s lamp light is one mesh, gone by day, and a dark wall stays darker than a pale one', () => {
    const r = q(`const W = {}, f = new THREE.Group();
      laFrPoolTexture = () => new THREE.Texture();
      laFrPool(f, { x: 0, y: 0, z: 0, w: 1, h: 1, wall: 0x222222 }); laFrPool(f, { x: 3, y: 0, z: 0, w: 1, h: 1, wall: 0xf0f0f0 });
      laFrAwningLight(f, 10, { top: 6, out: 2, drop: 3, z: 0 }, 0xefe3c8, 4, 2);
      const m = laFrPoolsDone(W, f), n = W.nightMats[0], c = m.geometry.attributes.color, at = v => { n.mat[n.prop] = n.on * v + n.day * (1 - v); return [m.material.visible, m.material.opacity]; };
      return { kids: f.children.length, day: at(0), night: at(1), dark: c.getX(0), pale: c.getX(4), idx: Math.max(...m.geometry.index.array), n: c.count, additive: m.material.blending === THREE.AdditiveBlending && !m.material.fog };`);
    assert.equal(r.kids, 1); assert.deepEqual(r.day, [false, 0]); assert.deepEqual(r.night, [true, 1]);
    assert.ok(r.dark < r.pale * 0.1); assert.equal(r.idx, r.n - 1); assert.ok(r.additive);
  });
  it('a front\'s window panes are one mesh a kind of glass, each pane where it was', () => {
    const r = q(`const f = new THREE.Group(), glass = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.46, depthWrite: false }), wall = new THREE.MeshStandardMaterial();
      const win = [-20, -10, 10, 20].map(x => ({ x0: x - 3, x1: x + 3, y0: 1, y1: 6, glass: true }));
      laFrontWall(f, 60, 10, win, wall, 0.3, glass); win.forEach(w => laArchHead(f, (w.x0 + w.x1) / 2, 6, 3, wall, glass));
      const area = () => { let a = 0; f.updateMatrixWorld(true); const v = [0, 1, 2].map(() => new THREE.Vector3()); f.traverse(m => { if (!m.isMesh || m.material !== glass) return; const P = m.geometry.attributes.position, I = m.geometry.index; for (let i = 0; i < (I ? I.count : P.count); i += 3) { v.forEach((o, k) => o.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); a += v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length() / 2; } }); return a; };
      const n = () => { let k = 0; f.traverse(m => { if (m.isMesh && m.material === glass) k++; }); return k; };
      const a0 = area(), n0 = n(), g = laFrJoinGlass(f), b = new THREE.Box3().setFromObject(g);
      return { a0, a1: area(), n0, n1: n(), b: [b.min.x, b.max.x, b.min.y, b.max.y] };`);
    assert.equal(r.n0, 8); assert.equal(r.n1, 1); assert.ok(Math.abs(r.a0 - r.a1) < 1e-3); assert.ok(Math.abs(r.b[0] + 23) < 1e-6 && Math.abs(r.b[1] - 23) < 1e-6 && r.b[2] === 1 && Math.abs(r.b[3] - 9) < 1e-6);
  });
  it('gooseneck lamps: real size, over head height, out over the board', () => {
    const r = q(`const W = { nightMats: [] }, f = new THREE.Group(); laPolNightMat = () => new THREE.MeshStandardMaterial();
      laFrGooseneck(W, f, 0, laM(5), 0, new THREE.MeshStandardMaterial(), null); const b = new THREE.Box3().setFromObject(f); return [b.min, b.max];`);
    const [a, b] = r; assert.ok(Math.abs((b.x - a.x) / U - 0.3) < 0.015, `shade ${(b.x - a.x) / U} m`); assert.ok(b.z / U < 0.75 && a.y / U > 4.9 && a.z >= -0.03);
  });
});

describe('the shops lit from inside (js/lafronts.js laFrRooms, BUG-218)', () => {
  const make = hour => JSON.parse(runInCtx(ctx, `JSON.stringify((() => {
    globalThis.LA_ORIGIN = { x: 1000, z: 50 }; globalThis.LA_CURB = 0.15; globalThis.SKY_STATE = { hour: ${hour} }; globalThis.laTrip = { room: null };
    const lampM = new THREE.MeshStandardMaterial({ emissive: 0xffffff }); globalThis.laShopLampMat = () => lampM;
    const g = new THREE.Group(), roof = new THREE.Group(), inner = new THREE.Group(), W = { group: new THREE.Group(), ticks: [] }; g.name = 'la-shop-sunsetThreads'; inner.userData.laInterior = true;
    const shared = new THREE.MeshStandardMaterial(), own = new THREE.MeshStandardMaterial(), glass = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.3 }), box = (p, m, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), m); o.position.y = y; p.add(o); return o; };
    const out = box(g, shared, 1), a = box(inner, shared, 1), b = box(inner, own, 1), c = box(inner, glass, 1), top = box(roof, shared, 9), ceil = box(roof, shared, 7.9), lamp = box(roof, lampM, 7.9);
    g.add(inner, roof); W.group.add(g); W.roofs = [{ roof, group: g, Wd: 80, D: 40, shellH: 8, lining: [] }]; W.group.updateMatrixWorld(true);
    laFrPool(g, { kind: 'floor', room: 'sunsetThreads', x: 0, y: 0.2, z: 0, w: 4, d: 5, power: 1 }); const pool = laFrPoolsDone(W, g);
    laRunAll(laFrRooms(W));
    const lit = o => laFrRoomOf.has(o.material), col = () => pool.geometry.attributes.color.array[0], U = laFrRoomU('sunsetThreads'), r0 = { on: U.kRoomOn.value.x, night: U.kRoomOn.value.y, col: col(), lamp: lamp.material.emissiveIntensity };
    const sh = { uniforms: {}, fragmentShader: '#include <common>\\n#include <lights_fragment_maps>' }; own.onBeforeCompile(sh);
    shared.roughness = 0.31; shared.needsUpdate = true;
    SKY_STATE.hour = 23; const steps = []; for (let i = 1; i <= 60; i++) { W.ticks.forEach(f => f(i / 10)); steps.push(U.kRoomOn.value.x); }
    laTrip.room = { id: 'sunsetThreads' }; for (let i = 61; i <= 120; i++) W.ticks.forEach(f => f(i / 10));
    const flat = Array.from(pool.geometry.attributes.position.array).filter((v, i) => i % 3 === 1);
    return { r0, lit: [out, a, b, c, top, ceil].map(lit), sameOut: out.material === shared, copyFollows: a.material.roughness, sh: sh.fragmentShader.includes('irradiance += kRoomLight') && Boolean(sh.uniforms.kRoomAt), most: Math.max(...steps.map((v, i) => Math.abs(v - (i ? steps[i - 1] : r0.on)))), shut: steps[59], served: U.kRoomOn.value.x, flat };
  })())`));
  it('open: the things in the room and its ceiling are lit; the street side, the roof and the glass are not', () => {
    const r = make(21);
    assert.deepEqual(r.lit, [false, true, true, false, false, true]);
    assert.ok(r.sameOut && r.sh); assert.equal(r.copyFollows, 0.31);
    assert.equal(r.r0.on, 1); assert.ok(r.r0.col > 0.05); assert.ok(new Set(r.flat).size === 1);
  });
  it('shut: a dim night light, no light on the pavement; it changes over seconds; whoever goes in is served by light', () => {
    const r = make(3), o = make(21);
    assert.equal(r.r0.on, 0); assert.ok(r.r0.night > 0 && r.r0.night < 1); assert.equal(r.r0.col, 0); assert.ok(r.r0.lamp < 0.1);
    assert.ok(o.most <= 0.11, `a step of ${o.most}`); assert.equal(o.shut, 0); assert.equal(o.served, 1);
  });
  it('every shop with hours opens and shuts once a day', () => {
    const n = JSON.parse(runInCtx(ctx, `JSON.stringify(Object.keys(LA_FR_ROOMS).map(id => { let c = 0; for (let h = 0; h < 24; h++) if (laFrOpen(id, h) !== laFrOpen(id, (h + 23) % 24)) c++; return c; }))`));
    assert.ok(n.length >= 9); n.forEach(c => assert.equal(c, 2));
  });
});
