'use strict';
// The late steps of the long garage and machine jobs: the shop press is pumped by its lever, the board lies on the bench and not on the plane that stands on it, he is bent down before the
// four-post's runways are over him, and the lids of the laser cutter and the circuit board mill open further than his hands take them
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle(), J = s => JSON.parse(run(`JSON.stringify((() => { ${s} })())`));
it('the press: its lever is a part of its own, its grip at a height he reaches; the ram comes down stroke by stroke and up again', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/workshop/garage-press.glb')), g = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), lever = g.nodes.find(n => n.name === 'lever');
  assert.ok(lever && lever.children.length, 'no lever');
  const r = J(`const P = PRESS_PUMP, L = []; for (let t = 0; t < P.stroke * P.down; t += 0.02) L.push(garagePressAt(t)); return { grip: P.grip, travel: P.travel, L, end: garagePressAt(P.stroke * P.down + P.up - 0.001), shoulder: KELO_SHOULDER.y / 1.6 };`);
  const top = lever.translation[1] + r.grip[1]; assert.ok(top > 0.9 && top < r.shoulder + 0.15, 'the grip ' + top + ' m up');
  for (let i = 1; i < r.L.length; i++) assert.ok(r.L[i].ram <= r.L[i - 1].ram + 1e-9, 'the ram goes up under the pump');
  assert.ok(Math.abs(r.L[r.L.length - 1].ram + r.travel) < 1e-6, 'not home'); assert.ok(Math.abs(r.end.ram) < 1e-3, 'not up again');
  let turns = 0; for (let i = 2; i < r.L.length; i++) if (r.L[i - 1].lever > r.L[i].lever && r.L[i - 1].lever >= r.L[i - 2].lever && r.L[i - 1].lever > 0.2) turns++; assert.equal(turns, 9);
});
it('the board on the bench: at the place meant for it, whatever stands on the bench', () => {
  const r = J(`const at = []; setCarriedObject = (o, h, q) => at.push(q.to); const m = new THREE.Group(), mark = new THREE.Object3D(); mark.position.set(0.1, 0.9, 0.02); m.add(mark);
    const plane = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.13, 0.06), new THREE.MeshBasicMaterial()); plane.position.set(-0.4, 0.965, 0.17); m.add(plane); m.userData.workMark = mark; m.updateMatrixWorld(true);
    const board = new THREE.Group(); carriedObject = board; woodBoardLayDown({ B: { board } }, { model: m }); return at[0];`);
  assert.ok(Math.abs(r.y - 0.9) < 1e-6, 'laid at ' + r.y);
});
it('under the four-post: down before his head is at the runway, up between them at work and when he goes away from it', () => {
  const r = J(`wnBuilt.hall = { position: { x: 0, y: 0, z: 0 }, userData: {} }; hallLiftSpot = () => ({ x: 0, z: 0 }); wnTrip.liftH = 1.8; oilJob = { S: { mode: 'lift4' } }; Object.assign(indoorTrip, { active: true, rotY: Math.PI });
    const ask = (x, to, z = 0) => { indoorTrip.pos = { x, y: 0, z }; indoorTrip.path = to === null ? null : [{ x: to, z }]; return oilDuckWanted(); };
    return { far: ask(4, 0), near: ask(-2.4, 0), away: ask(-2.4, -5), by: ask(-2.4, -2.4), under: ask(1.2, 0), work: ask(-0.4, null), down: (wnTrip.liftH = 0, ask(1.2, 0)) };`);
  assert.deepEqual(r, { far: 0, near: 1, away: 0, by: 0, under: 1, work: 0, down: 0 });
});
it('a lid opens further than his hands take it, and is shut all the way', async () => {
  const r = JSON.parse(await run(`(async () => { const K = []; wshHands = () => () => {}; await smtOpen({ model: { userData: { lid: {} } }, wait: async () => {}, animate: async (ms, f) => { f(0); f(1); } }, k => K.push(k), 0, 1); indoorTrip.active = true; keloBody = keloBody || new THREE.Group(); keloHead = keloHead || new THREE.Group();
    const up = []; await smtOpen({ model: { userData: { lid: {} } }, wait: async () => {}, animate: async (ms, f) => { f(0); f(1); } }, k => up.push(k), 0, 1); const shut = []; await smtOpen({ model: { userData: { lid: {} } }, wait: async () => {}, animate: async (ms, f) => { f(0); f(1); } }, k => shut.push(k), 1, 0);
    return JSON.stringify({ up, shut, far: SMT_LID_FAR, chin: smtChinUp.on }); })()`));
  assert.equal(r.up[r.up.length - 1], r.far); assert.ok(r.far > 1); assert.equal(r.shut[0], r.far); assert.equal(r.shut[r.shut.length - 1], 0); assert.equal(r.chin, false);
});
