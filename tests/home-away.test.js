'use strict';
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/homeaway.js: in LA the home world sits out the drawings, and the scene is whole again after each of them
it('only what is on the LA layer is drawn there, new things at once, and the scene keeps its list', async () => {
  const THREE = await import('three'), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), hooks = [];
  let during = null, act = null;
  const renderer = { render(sc) { during = sc.children.slice(); if (act) { act(sc); act = null; } } };
  const ctx = { THREE, scene, camera, renderer, window: {}, LA_LAYER: 5, laTrip: {}, keloEveryFrame: f => hooks.push(f), WeakMap, Math };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'homeaway.js'), 'utf8'), ctx);
  hooks.forEach(f => f());
  const home = Array.from({ length: 30 }, () => { const g = new THREE.Group(); g.add(new THREE.Mesh()); scene.add(g); return g; }), la = new THREE.Group(), deep = new THREE.Mesh();
  const answers = new THREE.Group(); answers.layers = new (class extends THREE.Layers {})();
  la.add(new THREE.Group().add(deep)); deep.layers.enable(5); scene.add(la, answers);
  const whole = scene.children.slice(), draw = () => { renderer.render(scene, camera); return during; }, ids = l => l.map(o => o.id).join();
  assert.equal(draw().length, 32);                                  // at home: everything
  camera.layers.set(5);
  assert.equal(ids(draw()), ids([la, answers])); assert.equal(ids(scene.children), ids(whole));
  home[7].children[0].layers.enable(5);                              // a thing of home put on LA's layer: in the next picture
  assert.equal(ids(draw()), ids([home[7], la, answers]));
  home[3].position.x = 9; for (let i = 0; i < 12; i++) draw();         // (moved at home meanwhile: brought up to date)
  assert.equal(home[3].children[0].matrixWorld.elements[12], 9);
  // the sun's aim hangs in the scene by itself, on home's layer: it stays with every picture, or the sun of LA lies on the horizon all day
  const sun = new THREE.DirectionalLight(); sun.layers.enable(5); scene.add(sun, sun.target); ctx.sunLight = sun; renderer.render(scene, camera);
  sun.target.position.set(12190, 0, 112); assert.ok(draw().includes(sun) && draw().includes(sun.target));
  scene.remove(sun, sun.target); ctx.sunLight = null;
  // the effects' own little scenes between two pictures: the home world is not looked through anew for that
  let looks = 0; const look = ctx.homeAwayNeeded; ctx.homeAwayNeeded = o => { looks++; return look(o); };
  const effects = new THREE.Scene(), flat = new THREE.OrthographicCamera(), both = () => { renderer.render(effects, flat); return draw(); };
  both(); looks = 0; for (let i = 0; i < 10; i++) both();
  assert.ok(looks <= 10 * 6, `${looks} looks in ten pictures`);          // (33 parts of 2 or 3 things: all of them would be 700)
  // three.js's own counting layer, while it draws, is nothing put on LA's layer; a thing of home is, also then
  const count = new THREE.Layers(), counts = () => { act = () => { for (let i = 0; i < 3; i++) { count.disableAll(); count.enable(5); } }; return both(); };
  counts(); counts(); looks = 0; for (let i = 0; i < 10; i++) counts();
  assert.ok(looks <= 10 * 6, `${looks} looks in ten pictures with shaders counted up`);
  act = () => home[14].children[0].layers.enable(5); both(); assert.ok(both().includes(home[14]));
  // a layer made after the chunks' own goes by its mask
  ctx.KeloChunkLayers = class extends THREE.Layers {}; home[15].children[0].layers = new (class extends ctx.KeloChunkLayers {})(); home[15].add(new THREE.Group()); assert.ok(!both().includes(home[15]));
  home[15].children[0].layers.enable(5); assert.ok(both().includes(home[15]));
  // so do a vehicle's shadow shape and what a parked vehicle is drawn as
  for (const [i, n] of [[16, 'KeloVehicleShadowLayers'], [17, 'KeloParkedLayers'], [18, 'KeloParkedOneLayers']]) {
    ctx[n] = class extends THREE.Layers {}; home[i].children[0].layers = new ctx[n](); home[i].add(new THREE.Group()); assert.ok(!both().includes(home[i]), n);
    home[i].children[0].layers.enable(5); assert.ok(both().includes(home[i]), n + ' on the layer of LA');
  }
  // hung into a part of home, on LA's layer since long before: in the next picture; and taken by attach
  const ready = new THREE.Mesh(), ready2 = new THREE.Mesh(), lamp = new THREE.PointLight(); ready.layers.enable(5); ready2.layers.enable(5); both(); both();
  home[11].children[0].add(ready); assert.ok(both().includes(home[11]));
  home[12].attach(ready2); assert.ok(both().includes(home[12]));
  home[13].add(lamp); both(); lamp.layers.enableAll(); assert.ok(both().includes(home[13]));
  const late = new THREE.Mesh(); act = sc => { sc.add(late); sc.remove(home[7]); };
  draw(); assert.ok(scene.children.includes(late)); assert.ok(!scene.children.includes(home[7])); assert.equal(scene.children.length, 32);
  ctx.laTrip.building = true; assert.equal(draw().length, 32); ctx.laTrip.building = false;   // the tunnel's own drawings
  camera.layers.set(0); assert.equal(draw().length, 32);
});
