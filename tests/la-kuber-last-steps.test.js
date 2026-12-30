'use strict';
// BUG-750: out of the Kuber he walked along the street's pavement to the spot nearest the casting office's door, 3.4 u from it with the studio's wall between, and straight at
// the wall. js/lalife.js laKuberWalkTo: by the pavement only where the last steps from it are free, else by the walking network, in at the gate
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/lalife.js'), 'utf8'), a = src.indexOf('function laPlainWay('), cut = src.slice(a, src.indexOf('// False means no ride was available', a));
// the pavement: z >= 24; the wall at z 22, x -100 to -20; the gate east of it
const walk = async (to, { wall = true, looked = 9 } = {}) => { const { run } = loadBundle(); return JSON.parse(await run(`(async () => { const G = globalThis; G.LA_ORIGIN = { x: 12000, z: 0 }; G.LA_CURB = 0.15; G.LA_GAIT = 5;
  ${cut}; solid.pass = ${looked}; const here = { x: -70, z: 25, y: 0.15 }, gate = { x: -14, z: 22, y: 0.15 }, door = { x: -80, z: 20.5, y: 0.1 }; let pts = null; const asked = [];
  G.laHere = () => here; G.laNavFrom = (W, x, z) => (asked.push([x, z]), x === here.x ? here : door); G.laNavNearest = () => ({ x: 0, z: 0, lost: true }); G.laNavPath = (W, a, b) => (b.lost ? null : [here, gate, door]); G.laWalkKind = (W, x, z) => (z >= 24 ? 1 : 0); G.laWalkRouteGen = function* (W, x, z, qx, qz) { return [{ x, z }, { x: qx, z: qz }]; }; G.laWalkRunAsync = async g => g.next().value; G.laWalkWayAsync = async (W, h, way) => way.slice(1).map(q => ({ ...q })); G.laWalkLocal = async p => { pts = p; }; G.laAtWalkPoint = () => true;
  const d = (x, z) => ${wall} ? Math.hypot(Math.max(0, -100 - (x - 12000), x - 12000 + 20), z - 22) : 9; solidStill = () => [{ o: {}, b: [] }]; solidDoor = () => false; solidWithin = () => false; solidRoom = (l, x, z, y, most) => ({ d: Math.min(most, d(x, z)) });
  const r = await laKuberWalkTo({ walkMap: {}, solidFrom: 1, streets: {} }, ${JSON.stringify(to)}); return JSON.stringify({ r, gate: pts.some(p => p.x === -14), asked, end: pts[pts.length - 1] }); })()`)); };
const DOOR = { x: -80, z: 20.5, y: 0.1 };
it('a wall between the pavement and the door: in at the gate', async () => { const r = await walk(DOOR); assert.equal(r.gate, true); assert.equal(r.end.z, 20.5); });
it('nothing between: straight there by the pavement, not past it to the network', async () => assert.equal((await walk(DOOR, { wall: false })).gate, false));
it('not looked over yet: by the network', async () => assert.equal((await walk(DOOR, { wall: false, looked: 0 })).gate, true));
it('to the kerb, on the pavement itself: straight there', async () => assert.equal((await walk({ x: -60, z: 26 }, { looked: 0 })).gate, false));
it('both ends of a walk are looked for from the pavement side: the kerb too, not the nearest point behind a wall', async () => assert.deepEqual((await walk(DOOR)).asked, [[-70, 25], [-80, 20.5]]));
// LA days #5 (13:00 of the day of seed 23): from Tower A's forecourt he came to the kerb by the network and went straight over the avenue to the Kuber on its other side
it('from a forecourt to a Kuber on the far kerb: by the crossing, never straight over the road', async () => {
  const { run } = loadBundle();
  const pts = JSON.parse(await run(`(async () => { const G = globalThis; G.LA_ORIGIN = { x: 12000, z: 0 }; G.LA_CURB = 0.15; G.LA_GAIT = 5; ${cut};
    const here = { x: 40, z: 0, y: 0.15 }, kerb = { x: 10, z: 0, y: 0.15 }, far = { x: -10, z: -2, y: 0.15 }; let pts = null; G.laHere = () => here; G.laNavFrom = (W, x) => (x === 40 ? here : kerb); G.laNavNearest = G.laNavFrom;
    G.laNavPath = (W, a, b) => (a === b ? [a] : [a, b]); G.laWalkKind = (W, x, z) => (Math.abs(x) > 6 && Math.abs(x) < 13 ? 1 : 0); G.laWalkRouteGen = (W, ax, az, bx, bz) => ({ ax, az, bx, bz });
    G.laWalkRunAsync = async g => [{ x: g.ax, z: g.az }, { x: 10, z: -70 }, { x: -10, z: -70 }, { x: g.bx, z: g.bz }]; G.laWalkWayAsync = async (W, h, way) => way.slice(); G.laWalkLocal = async p => { pts = p; }; G.laAtWalkPoint = () => true;
    await laKuberWalkTo({ walkMap: {}, streets: {}, nav: { nodes: [here, kerb] } }, far); return JSON.stringify(pts); })()`));
  const over = pts.slice(1).filter((p, i) => Math.sign(p.x) !== Math.sign(pts[i].x)); assert.deepEqual(over.map(p => p.z), [-70], JSON.stringify(pts)); assert.equal(pts[pts.length - 1].x, -10);
});
