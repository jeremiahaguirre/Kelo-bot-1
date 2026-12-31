'use strict';
// The state things are in (js/matterstate.js): hot metal cools back to its own look, indoors stays dry, cloth hangs from its edge.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run } = loadReal();

it('a hot thing glows, cools and is itself again; one taken away is let go', () => {
  const r = JSON.parse(run(`(() => { const own = new THREE.MeshStandardMaterial({ color: 0x888888 }), m = new THREE.Mesh(new THREE.BoxGeometry(), own); scene.add(m); hotThing(m, { heat: 1, secs: 2 });
    const a = [m.material !== own, m.material.emissive.r + m.material.emissive.g]; hotFrame(2); const b = [hotThings.get(m).heat, m.material.emissive.r + m.material.emissive.g]; hotFrame(8);
    const c = [hotThings.size, m.material === own]; hotThing(m, { heat: 1, secs: 9 }); scene.remove(m); hotFrame(0.01); return JSON.stringify([a, b, c, hotThings.size, m.material === own]); })()`));
  assert.ok(r[0][0] && r[0][1] > r[1][1] && r[1][1] > 0); assert.ok(Math.abs(r[1][0] - 0.5) < 1e-6);
  assert.deepEqual(r.slice(2), [[0, true], 0, true]);
});
it('no glow you could not see: metal below about 500 C is dark', () => { assert.equal(run('hotColour(0.17, new THREE.Color()).getHex()'), 0); });
it('his bed, the shop floors and the hangars are under a roof; the street and the roofs are not', () => {
  const dry = (x, y, z) => run(`matterDryBoxes().some(b => ${x} > b[0] && ${x} < b[1] && ${z} > b[2] && ${z} < b[3] && ${y} < b[4])`);
  const P = JSON.parse(run('JSON.stringify({ bed: TOWN_LOCATIONS.bed, W: WORKSHOP_SITE, N: NORTH_BUILDING, H: NORTH_HANGAR })'));
  assert.ok(dry(P.bed.x, 1.5, P.bed.z) && dry(P.W.x, 2, P.W.z) && dry(P.N.x, 22, P.N.z) && dry(P.H.x, 1, P.H.z));
  assert.ok(!dry(P.bed.x, 1.5, P.bed.z + 9) && !dry(P.W.x, 21, P.W.z) && !dry(0, 1, 9));
  assert.equal(run('MATTER_WET_OK'), true);
});
it('cloth keeps its held edge still', () => {
  const v = run(`(() => { const m = clothSway(new THREE.MeshStandardMaterial(), { edge: 'x', at: -0.45, len: 0.9, give: 0.1 }); const s = { uniforms: {}, vertexShader: '#include <begin_vertex>' }; m.onBeforeCompile(s); return s.vertexShader; })()`);
  assert.ok(/position\.x - -0\.4500/.test(v) && /kWave \* 0\.1000 \* kS/.test(v));
});
it('his porch, the awning, the canopy and the parasols keep it dry under them; the steps and the open street get wet', () => {
  const dry = (x, y, z) => run(`matterUnderRoof(${x}, ${y}, ${z})`);
  const P = JSON.parse(run('JSON.stringify({ H: HOUSE, C: TOWN_BUILDINGS.cafe, O: TOWN_BUILDINGS.post_office })')), S = P.C.scale;
  assert.ok(dry(P.H.x + 1.9, 1, P.H.z + P.H.d / 2 + 1.5)); assert.ok(!dry(P.H.x, 0.3, P.H.z + P.H.d / 2 + 2.1)); assert.ok(!dry(P.H.x, 5.6, P.H.z + P.H.d / 2 + 0.8));
  assert.ok(dry(P.C.x, 1, P.C.z + 1.7 * S) && dry(P.O.x, 1, P.O.z + 2 * S) && !dry(P.O.x + 1.4 * S, 1, P.O.z + 2 * S));
  assert.ok(dry(P.C.x - 1.3 * S, 1, P.C.z + 2.2 * S + 1.8) && !dry(P.C.x - 1.3 * S, 1, P.C.z + 2.2 * S + 2.4) && !dry(P.C.x - 1.3 * S, 4, P.C.z + 2.2 * S));
});
for (const id of ['east', 'west']) it(`farm buildings (${id}) keep it dry once their roof is on, measured from the built models`, () => {
  const r = JSON.parse(run(`(() => { const S = FARM_SITE_CANDIDATES.find(s => s.id === '${id}'); state.farm = Object.assign(state.farm || {}, { site: { ...S, y: 2.5 }, buildings: {} });
    const out = {}; MATTER_FARM_ROOFS.forEach(R => { const b = state.farm.buildings[R.key] = { stage: 'walls', prog: 1 }, c = farmBuildingRect(R.key), y = farmSiteY(), k = S.id === 'west' ? -1 : 1;
      const g = farmBuildingModel(R.key); g.position.set(c.x, y, c.z); if (k < 0) g.rotation.y = Math.PI; g.updateMatrixWorld(true);
      const up = new THREE.Raycaster(), roofed = (x, z) => { up.set(new THREE.Vector3(x, y + 1.2, z), new THREE.Vector3(0, 1, 0)); up.far = 60; return up.intersectObjects(g.userData.stages.roof.concat(g.userData.stages.fit), true).length > 0; };
      const mid = [c.x + k * (R.x0 + R.x1) / 2, c.z + k * (R.z0 + R.z1) / 2], before = matterUnderRoof(mid[0], y + 1.2, mid[1]); b.stage = 'done'; let wrong = 0, n = 0;
      for (const fx of [0.03, 0.27, 0.5, 0.73, 0.97]) for (const fz of [0.03, 0.27, 0.5, 0.73, 0.97]) { const x = c.x + k * (R.x0 + (R.x1 - R.x0) * fx), z = c.z + k * (R.z0 + (R.z1 - R.z0) * fz); n++; if (!matterUnderRoof(x, y + 1.2, z) || !roofed(x, z)) wrong++; }
      const box = new THREE.Box3(); g.userData.stages.roof.forEach(o => box.expandByObject(o));
      (out[R.key] = out[R.key] || []).push([before, wrong, matterUnderRoof(mid[0], box.max.y, mid[1]), matterUnderRoof(box.max.x + 3, y + 1, mid[1])]); b.stage = 'planned'; });
    state.farm.site = null; return JSON.stringify(out); })()`));
  assert.equal(Object.keys(r).length, 9);
  for (const [k, rows] of Object.entries(r)) for (const row of rows) assert.deepEqual(row, [false, 0, false, false], k);
});
it("a crane's hook swings as its trolley starts and stops, dies away and hangs straight; a load swings far less (BUG-93)", () => {
  const r = JSON.parse(run(`(() => { const go = load => { const rig = { pose: { x: 0, d: 2 }, load }, hook = new THREE.Group(), line = new THREE.Group(); hook.position.y = -2;
      craneSwayAdd(rig, { u: 1, at: (p, o) => { o[0] = p.x; o[1] = 0; }, drop: p => p.d, hook: () => hook, line: () => line }); let top = 0, step = 0, was = 0, back = 0;
      for (let i = 0; i < 1500; i++) { if (i > 5 && i < 95) rig.pose.x += 0.4 / 30; craneSwayFrame(1 / 30); const x = hook.position.x; top = Math.max(top, Math.abs(x)); back = Math.min(back, x); step = Math.max(step, Math.abs(x - was)); was = x; }
      craneSways.delete(rig); return { top, back, step, end: x0(hook), y: hook.position.y }; };
    function x0(h) { return Math.abs(h.position.x) + Math.abs(h.rotation.z); } return JSON.stringify([go(null), go({})]); })()`));
  assert.ok(r[0].back < -0.05 && r[0].top < 0.3, `lags behind the trolley by ${r[0].back}`); assert.ok(r[0].step < 0.03, `no jump: ${r[0].step}`);
  assert.equal(r[0].end, 0); assert.equal(r[0].y, -2); assert.ok(r[1].top < r[0].top * 0.35, 'a load is held'); assert.equal(r[1].end, 0);
});
it("LA's rooms, platforms, awnings and parasols are under a roof, its streets, beach and roofs are not", () => {
  const dry = (x, y, z) => run(`matterUnderRoof(${12000 + x}, ${y}, ${z})`);
  for (const [n, x, y, z] of [['Sunset Threads', -88, 1, -215], ['the penthouse', 222, 58.7, -95], ['the Sky Lounge', 140, 67, -85], ['casting', -80, 1, 5], ['stage 2', -40, 1, 130], ['the hall', 290, 1, 128], ['the footbridge', 260, 10, 112], ['a platform', 322 - 3, 3, 110], ['Pacific Motors', 150, 1, 226], ['bike rental', -224, 1, 149], ['a parasol', 207.5, 1, 151.3], ['the old carousel', -453, 2, -89]]) assert.ok(dry(x, y, z), n);
  for (const [n, x, y, z] of [['the avenue', 108, 1, 38], ['the beach', -330, 1, 150], ['the pier', -405, 2, -74], ['a stage roof', -40, 21, 130], ['the plaza', 180, 1, -40], ['the penthouse roof', 222, 66, -95]]) assert.ok(!dry(x, y, z), n);
  assert.match(require('node:fs').readFileSync('js/latrip.js', 'utf8'), new RegExp(`const LA_ORIGIN = \\{ x: ${run('MATTER_LA_X')}, z: 0 \\}`));
});
