'use strict';
// js/farmland.js farmBuildFence and js/solid.js with the real three.js: the farm's wire stands somewhere, all round, not only its posts. It is one mesh
// of 320 x 350 u, and js/solid.js leaves out what is wider than 160 u and has no userData.solidWide: the tractor went through it (BUG-405)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three'), JS = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

it('a thing is found where the wire is drawn on every side of the farm, half way between two posts, and none in the field', () => {
  const src = JS('farmland.js'), from = src.indexOf('function farmBuildFence() {'), body = src.slice(from, src.indexOf('\n    }\n', from) + 7);
  const S = { minX: 320, maxX: 640, minZ: -356, maxZ: -6 }, ctx = vm.createContext({ THREE: { ...THREE }, console, Math, performance: { now: () => 0 }, document: { hidden: false }, setTimeout, clearTimeout, S });
  ctx.window = ctx;
  vm.runInContext(`var scene = new THREE.Scene(), keloGroup = new THREE.Group(), state = { botPos: { x: 0, z: 0 }, targetPos: { x: 0, z: 0 }, farm: { land: { fenced: 0.9999 } } }, worldObstacles = [], obstacleVersion = 0, keloSim = {}; scene.add(keloGroup);
    function keloFloorAt() { return 0; } function keloEveryFrame() {} function obstacleProbe() { return { d: 9 }; } var MUSEUM_HATCH_LOCAL = { x: 0, z: 0 }, keloAnim = {}, dampTo = a => a, keloDrillToolGroup = null, keloWeldTorchGroup = null;
    var farmGroup = new THREE.Group(), farmFenceGroup = null, FARM_U = 1.6, FARM_FENCE_POST_LEN = 2.3, FARM_FENCE_POST_MID = 1.05, FARM_FENCE_WIRE_H = [0.35, 0.85, 1.35, 1.9]; scene.add(farmGroup);
    function getAnalyticalGroundHeight() { return 0; } function farmInstancedBounds(m) { m.computeBoundingSphere(); } function farmGateLeafObstacle() {} function farmSite() { return S; }
    function farmFenceRun() { return [[S.minX, S.maxZ, S.maxX, S.maxZ], [S.maxX, S.maxZ, S.maxX, S.minZ], [S.maxX, S.minZ, S.minX, S.minZ], [S.minX, S.minZ, S.minX, S.maxZ]]; }`, ctx);
  vm.runInContext(JS('rayfast.js') + '\n' + JS('basements.js') + '\n' + JS('solid.js') + '\n' + body + `
    farmBuildFence(); scene.updateMatrixWorld(true); for (let i = 0; i < 2; i++) while (!solidScanFrame(1e9));
    this.faces = (x, z) => { let n = 0; for (const r of solid.grid.get(Math.floor(x / SOLID.CELL) * 100003 + Math.floor(z / SOLID.CELL)) || []) solidTriangles(r, x - 0.3, 0, z - 0.3, x + 0.3, 3, z + 0.3, () => { n++; }); return n; };`, ctx);
  // (posts stand every 8 u: 4 u off one there is only wire)
  for (const [x, z] of [[320, -60], [640, -180], [484, -6], [484, -356]]) assert.ok(ctx.faces(x, z) > 0, `no wire found at ${x}, ${z}`);
  assert.equal(ctx.faces(484, -180), 0);
});
