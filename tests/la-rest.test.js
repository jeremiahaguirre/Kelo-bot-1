'use strict';
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/homeaway.js laRestList: a part of LA out of the picture and out of the sun's box sits out the drawing. What three.js would draw, and where everything it draws
// stands, is the same with it and without it, whatever moves, comes, goes or is looked at meanwhile (1500 random frames)
it('LA drawn part by part: the same things at the same places as all of LA gone through', async () => {
  const THREE = await import('three'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1.6, 0.1, 900), hooks = [];
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lists = {}, fr = (c, m = new THREE.Matrix4()) => new THREE.Frustum().setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth);
  let visited = 0;
  const seen = (sc, c, places = () => sc.updateMatrixWorld()) => {   // (as WebGLRenderer.render: places first, then the picture and the shadows by what each camera meets)
    places(); c.updateMatrixWorld(); sun.shadow.updateMatrices(sun); const eye = fr(c), low = fr(sun.shadow.camera), out = []; visited = 0;
    const go = o => { visited++; if (!o.visible) return; if (o.isLight) out.push('light ' + o.id); if (o.isMesh) { const a = !o.frustumCulled || eye.intersectsObject(o), b = !o.frustumCulled || low.intersectsObject(o); if (a || b) out.push(`${o.id} ${a} ${b} ${o.matrixWorld.elements.map(v => v.toFixed(6))}`); } o.children.forEach(go); };
    go(sc); return out.sort().join('\n');
  };
  let now = '';
  const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.layers.enable(5); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  const renderer = { shadowMap: { enabled: true }, render(sc, c) { now = seen(sc, c); } };
  const G = new THREE.Group(), him = { x: 0, y: 0, z: 0 }; G.position.x = 12000; scene.add(G, sun, sun.target);
  const ctx = { THREE, scene, camera: cam, renderer, window: {}, console, LA_LAYER: 5, laTrip: {}, laWorld: { group: G }, sunLight: sun, keloGroup: { position: him }, indoorTrip: { active: false }, keloEveryFrame: f => hooks.push(f), WeakMap, Math };
  ctx.window = ctx; vm.createContext(ctx);   // (one and the same, as in the browser)
  for (const f of ['matrixfast.js', 'homeaway.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
  const own = { up: THREE.Object3D.prototype.updateMatrixWorld };
  cam.layers.set(5); const geo = new THREE.BoxGeometry(2, 3, 2), bone = new THREE.BoxGeometry(0.4, 1.7, 0.4);
  const mesh = g => { const m = new THREE.Mesh(g); m.layers.enable(5); return m; }, put = (o, x, z) => (o.position.set(x, 0, z), o);
  const shops = Array.from({ length: 24 }, (_, i) => { const g = put(new THREE.Group(), rnd() * 400 - 200, rnd() * 400 - 200); g.name = 'la-shop-' + i; for (let k = 0; k < 9; k++) g.add(put(mesh(geo), rnd() * 16 - 8, rnd() * 16 - 8)); return g; });
  const people = Array.from({ length: 12 }, () => { const g = put(new THREE.Group(), rnd() * 300 - 150, rnd() * 300 - 150), arm = mesh(bone); const s = mesh(bone); s.isSkinnedMesh = true; g.add(s, arm); return g; });
  const lit = put(new THREE.Group(), 150, 150); lit.name = 'la-shop-stage2'; lit.add(mesh(geo), new THREE.PointLight());
  const other = put(new THREE.Group(), -150, 90); other.name = 'la-traffic'; other.add(mesh(geo));
  // (a film crew and its set in one group: somebody in it, and walls 20 u off)
  const crew = put(new THREE.Group(), 60, -60), actor = mesh(bone); crew.name = 'la-backlot-shoot'; actor.isSkinnedMesh = true; crew.add(actor, put(mesh(geo), 20, 6), put(mesh(geo), -18, 9));
  G.add(...shops, ...people, lit, other, crew); hooks.forEach(f => f());
  let some = 0, whole = 0, a = 0;
  for (let f = 0; f < 1500; f++) {
    a += rnd() < 0.02 ? rnd() * 6 : 0.01;
    him.x = 12000 + Math.cos(f / 300) * 100; him.z = Math.sin(f / 200) * 100;
    cam.position.set(him.x - Math.cos(a) * 9, 5, him.z - Math.sin(a) * 9); cam.lookAt(him.x, 1.5, him.z);
    sun.position.set(him.x + 40, 90, him.z + 20); sun.target.position.set(him.x, 0, him.z);
    people.forEach((p, i) => { p.position.x += Math.cos(i) * 0.03; p.position.z += Math.sin(i) * 0.03; p.children[1].rotation.x = Math.sin(f / 9 + i); });
    const s = shops[(rnd() * shops.length) | 0];
    if (rnd() < 0.3) s.children[(rnd() * s.children.length) | 0].rotation.y += 0.3;                    // (a door)
    if (rnd() < 0.05) s.add(put(mesh(geo), rnd() * 60 - 30, rnd() * 60 - 30));                          // (something put down, far outside of it too)
    if (rnd() < 0.05 && s.children.length > 3) s.remove(s.children[0]);
    if (rnd() < 0.02) { const p = people[(rnd() * people.length) | 0]; if (p.parent === G) G.remove(p); else G.add(p); }
    if (rnd() < 0.01) { const p = people[3]; (p.parent === G ? shops[2] : G).add(p); }                       // (somebody taken along by something else)
    const kids = G.children; ctx.window.KELO_LA_REST_OFF = false; renderer.render(scene, cam); const w = now, n = visited; assert.equal(G.children, kids);
    // (the truth, worked out beside it without touching what the game keeps: every place from its parent's, all of LA gone through)
    const had = new Map(), beside = o => { had.set(o, o.matrixWorld); const m = new THREE.Matrix4().compose(o.position, o.quaternion, o.scale); o.matrixWorld = o.parent ? m.premultiply(o.parent.matrixWorld) : m; o.children.forEach(beside); };
    const all = seen(scene, cam, () => beside(scene)); had.forEach((m, o) => { o.matrixWorld = m; }); if (f > 400) { some += n; whole += visited; }
    assert.equal(w, all, 'frame ' + f);
  }
  assert.ok(some < whole * 0.8, `gone through: ${some} of ${whole}`); assert.ok(vm.runInContext('laRest.out.size', ctx) > 5);
  // switched off, or home again: nothing is left standing still
  ctx.window.KELO_LA_REST_OFF = true; renderer.render(scene, cam); assert.equal(vm.runInContext('laRest.out.size', ctx), 0);
  THREE.Object3D.prototype.updateMatrixWorld = own.up;
});
