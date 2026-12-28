'use strict';
// js/roaddrain.js: the drain under a road he builds: dug, the pipe rolled in, headwalls poured, shovelled shut; nothing drives over it meanwhile
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const play = body => { const { run } = loadBundle(); return run(`(async () => { ${body} })()`).then(r => JSON.parse(JSON.stringify(r))); };
const ROAD = `const e = { id: 'r1', type: 'road', pro: true, stage: 'graded', x: 0, z: 0, toX: 30, toZ: 0, width: 5.6, ditches: true, culvert: { d: 0.5, open: true, k: 1 } }; state.worldEdits = [e]; worldObstacles.length = 0;`;
const WORK = `${ROAD} const did = [], ex = { id: 'ex', name: 'A KX308 excavator', x: 0, z: 0, rotY: 0 }, mixer = { id: 'mx', name: 'A concrete mixer truck', x: 0, z: 0 }, used = [];
  const t = { id: 't', title: 'Road', step: 3, status: 'active', data: { editId: 'r1', width: 5.6, ditched: true, lengthM: 18, areaM2: 60 } }; state.agenda = [t]; rwEdit = () => e; rwGearOwned = k => (k === 'excavator' ? EX : null); findVehicle = () => mixer;
  rwSay = () => {}; rwRender = () => {}; savePersistentBrainState = () => {}; rwNeeds = () => ({ culvert: 1 }); rwUse = (k, a) => used.push(k + a); hasItem = () => true; useReadyMixFor = () => used.push('mix'); gainSkill = () => {}; setCarriedObject = () => {}; earthWait = async () => {}; rwClearLine = async () => {};
  driveVehicle = async (v, to, label, o) => { did.push(v.id); if (v.id === 'ex' && NOROOM) return false; Object.assign(v, { x: to.x, z: to.z, rotY: (o && o.rotY) || 0 }); return true; }; keloAtVehicle = () => true; vehClimbIn = async () => {}; vehClimbOut = async () => {}; excavatorRest = async () => true; tripReverse = async () => true;
  walkToJobSpot = async p => { did.push('walk'); state.botPos = { ...p }; return true; }; rwDrainSpade = () => {}; rwPipePush = async (q, T, to) => { did.push('pipe' + to); q.culvert.pipe = to; return true; }; rwDrainMove = async (q, key, to) => { did.push(key + to); q.culvert[key] = to; return true; }; rwDrainBucket = async (x, q, T, i) => { did.push('bucket'); q.culvert.dug = i + 1; return true; };`;
const RUN = `const out = []; for (let i = 0; i < 9; i++) { const r = await RW_STEP_RUN.drain(t); out.push(r); if (r !== false) break; } return [out, did.filter(q => q !== 'walk'), used, e.culvert, e.headwalls, t.data.headwalls];`;
describe('the drain under his road', () => {
  it('dug by the excavator, the pipe in, forms, both walls, shut: in that order, the pipe and the concrete used once', async () => {
    const [out, did, used, c, h, jh] = await play(`const EX = { id: 'ex', name: 'A KX308 excavator', x: 0, z: 0, rotY: 0 }, NOROOM = false; ${WORK.replace("ex = { id: 'ex', name: 'A KX308 excavator', x: 0, z: 0, rotY: 0 }, ", '')} ${RUN}`);
    assert.deepEqual(out, [false, false, false, true]);
    assert.deepEqual(did, ['ex', ...Array(6).fill('bucket'), 'pipe0.45', 'pipe1', 'mx', 'wall1', 'wall2', 'fill1', 'fill2', 'fill3']);
    assert.deepEqual(used, ['culvert1', 'mix']); assert.deepEqual(c, { d: 0.5 }); assert.ok(h && jh);
  });
  it('no room for the excavator: he digs it with the shovel, and it is not left', async () => {
    const [out, did] = await play(`const EX = { id: 'ex', name: 'A KX308 excavator', x: 0, z: 0, rotY: 0 }, NOROOM = true; ${WORK.replace("ex = { id: 'ex', name: 'A KX308 excavator', x: 0, z: 0, rotY: 0 }, ", '')} ${RUN}`);
    assert.equal(out[out.length - 1], true); assert.ok(!did.includes('bucket')); assert.deepEqual(did.slice(1, 7), ['dug1', 'dug2', 'dug3', 'dug4', 'dug5', 'dug6']);
  });
  it('while it is open the trench, the spoil and the pipe are in the way, and put back when the list is made anew; shut, nothing is', async () => {
    const r = await play(`${ROAD} const n = () => { rwDrainLook = -1e9; rwDrainFrame(); return worldObstacles.filter(o => o.roadDrain).length; }, out = [n()]; e.culvert.dug = 6; out.push(n()); worldObstacles = []; out.push(n()); e.culvert.pipe = 1; out.push(n());
      const mid = worldObstacles.some(o => obstacleProbe(o, 15, 0).d <= 0), past = worldObstacles.some(o => obstacleProbe(o, 22, 0).d < 3); e.culvert = { d: 0.5 }; out.push(n()); return [out, mid, past];`);
    assert.deepEqual(r, [[1, 3, 3, 2, 0], true, false]);
  });
  it('the pipe lies along the road, clear of the ditches, is swung round beside the trench and ends in it', async () => {
    const r = await play(`const at = p => { const q = rwPipeAt(5.6, 1, p); return [+q.x.toFixed(2), +q.yaw.toFixed(2)]; }, m = rwPipeAt(5.6, -1, 0); return [at(0), at(RW_PIPE_TURN), at(1), m.x < 0, rwPipeAt(5.6, 1, 0).x - 3.45 > RW_DRAIN.wide / 2];`);
    assert.deepEqual(r, [[4.55, 1.57], [2.1, 0], [0, 0], true, true]);
  });
  it('a culvert from an older save lies under the ground already: no trench, nothing in the way', async () => {
    const r = await play(`${ROAD} e.culvert = { d: 0.5 }; rwDrainLook = -1e9; rwDrainFrame(); return [rwDrainOpen(e), rwDrainOpen({}), worldObstacles.length];`);
    assert.deepEqual(r, [false, false, 0]);
  });
  it('his palms lie on the pipe, either side of him, while he swings it and rolls it, and let go when it is over the edge', async () => {
    const r = await play(`const T = { W: 5.6, half: 3.55, y: 2, at: (x, z) => ({ x, z }) }; const out = []; getIslandGroundHeight = () => 1.925;
      for (const k of [1, -1]) for (let p = 0; p <= 1; p += 0.05) { const h = rwPipePalms(T, k, p), P = rwPipeAt(5.6, k, p); if (!h) { out.push([p, null]); continue; } const y = 1.925 + 0.02 + RW_DRAIN.r;
        const off = q => { const dx = q.x - P.x, dz = q.z, a = dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw); return Math.abs(Math.hypot(a, q.y - y) - RW_DRAIN.r); }; const him = P.he;
        out.push([p, Math.max(off(h.l), off(h.r)), Math.hypot(h.l.x - h.r.x, h.l.z - h.r.z), Math.max(...[h.l, h.r].map(q => Math.hypot(q.x - him.x, q.z - him.z)))]); }
      return out;`);
    const on = r.filter(q => q[1] !== null); assert.ok(on.length > 28);
    for (const [p, off, apart, far] of on) { assert.ok(off < 0.02, p + ' off ' + off); assert.ok(Math.abs(apart - 0.6) < 1e-6); assert.ok(far < 1.3, p + ' far ' + far); }
    assert.equal(r.find(q => q[0] > 0.9)[1], null); assert.ok(r.filter(q => q[0] < 0.8).every(q => q[1] !== null));
  });
  it('he comes no further with it: the pipe waits for him, and in the end it is out of reach', async () => {
    const r = await play(`${ROAD} e.culvert = { d: 0.5, open: true, k: 1, dug: 6, pipe: 0 }; let now = 1e6; Date.now = () => now; keloNextFrame = async () => { now += 50; }; earthWait = async () => {}; rwDrains.clear();
      const T = rwDrainAt(e); state.botPos = T.at(0, 30); const a = await rwPipePush(e, T, 1, 1000), stood = e.culvert.pipe; rwDrainLook = -1e9; rwDrainFrame(); const kept = worldObstacles.filter(o => o.roadDrain).length; let free = 0; keloNextFrame = async () => { now += 50; free = Math.max(free, worldObstacles.filter(o => o.roadDrain).length); }; await rwPipePush(e, T, 1, 1000); return [kept, free, a, stood, keloReach.fn === null, keloReach.walk, keloClip.hint];`);
    assert.deepEqual(r, [3, 2, 'unreachable', 0, true, false, null]);
  });
});
