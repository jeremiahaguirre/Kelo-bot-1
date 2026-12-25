// His work by hand in the big barn (js/farmbarnwork.js): what he reaches, the loft, the ladder and the bales, on numbers of the models he works at
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { loadReal } = require('./north-real');
const go = src => { const { run } = loadReal(); return JSON.parse(run(`JSON.stringify((() => { state.farm = farmDefaultState(); const F = farmState(), X = farm2State(); { const c = FARM_SITE_CANDIDATES.find(q => q.id === 'east'); F.site = { ...c, y: 1 }; } for (const k of ['barn', 'stalls']) F.buildings[k] = { stage: 'done', prog: 1 }; ${src} })())`)); };
it('the tools, the trolley with its fork and the forkfuls are things of their own in the barn\'s inside', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm/barn_in.glb')), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), names = j.nodes.map(n => n.name);
  for (const n of ['fork', 'scraper', 'straw', 'hay', 'trolley', 'hayfork', 'rope']) assert.ok(names.includes('tool__' + n), n);
  for (const s of j.scenes[0].extras.solids) assert.ok(s[2] * s[3] < 1.2, 'nothing in there is one box over half the barn: ' + s);   // (the hay rope was, and shut him out of the feed alley)
});
it('both hands come to every tool as he swings it, the front one within a lean of 15 cm', () => {
  const r = go(`const out = {}; for (const n in FARM_POSE) { const P = FARM_POSE[n], T = FARM_TOOLS[/^push/.test(n) ? 'scraper' : 'fork'], d = P.t.map((v, i) => v - P.r[i]), L = Math.hypot(...d), f = P.r.map((v, i) => v + d[i] / L * (T.grip[0] - T.grip[1]) * FARM_U), S = [KELO_SHOULDER.x, KELO_SHOULDER.y], far = p => Math.min(...[-1, 1].map(k => Math.hypot(p[0] - k * S[0], p[1] - S[1], p[2])));
    out[n] = [far(P.r), far(f)].map(v => v - (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM)); } return out;`);
  for (const n in r) for (const v of r[n]) assert.ok(v < 0.24, n + ' ' + v);
});
it('up on the ladder and off it onto the deck, step by step, and the loft is his floor only while he is up there', () => {
  const r = go(`farmBuildingMeshes.barn = { position: new THREE.Vector3(0, 1, 0), quaternion: new THREE.Quaternion(), userData: { glb: true } }; const V = new THREE.Vector3(), y = []; for (let p = 0; p <= 13; p++) { farmLadderAt(p, V); y.push((V.y - 1.25) / FARM_U); }
    const q = farmInAt('barn', 5, 3), a = farmLoftFloor(q.x, q.z); farmLoft.on = true; const b = (farmLoftFloor(q.x, q.z) - 1.25) / FARM_U, m = farmInAt('barn', 0, 3), c = farmLoftFloor(m.x, m.z); farmLoft.on = false; delete farmBuildingMeshes.barn; return { y, a, b, c };`);
  for (let i = 1; i < 14; i++) assert.ok(r.y[i] - r.y[i - 1] >= -1e-9 && r.y[i] - r.y[i - 1] < 0.32, r.y.join()); assert.ok(Math.abs(r.y[13] - 3.3) < 1e-6); assert.equal(r.a, null); assert.ok(Math.abs(r.b - 3.3) < 1e-6); assert.equal(r.c, null);
});
it('no pile is higher than he reaches, and what hangs on the fork is not up there yet', () => {
  const r = go(`X.hay.square = 30; X.hay.lift = 8; return { n: farmBaleStock().hay, top: Math.max(...['hay', 'straw'].flatMap(k => FARM_BALES[k].map(s => (s.ny - 0.5) * 0.355))), reach: (KELO_SHOULDER.y + KELO_UPPER_ARM + KELO_FOREARM) / FARM_U };`);
  assert.equal(r.n, 22); assert.ok(r.top < r.reach, r.top + ' ' + r.reach);
});
it('one close to calving goes to the calving pen, the others to their stalls', () => {
  const r = go(`X.herd = ['a1', 'a2'].map((id, i) => ({ id, kind: 'dairy', inPen: i === 1 })); const s = X.herd.map(a => farmBarnSlot({ ref: a })); return s.map(q => [q.side, Boolean(q.pen)]);`);
  assert.deepEqual(r, [[-1, false], [-1, true]]);
});
