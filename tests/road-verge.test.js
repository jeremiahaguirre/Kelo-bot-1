const { it } = require('node:test');
const assert = require('node:assert');
const { loadReal } = require('./north-real');
const { run } = loadReal();
const json = c => JSON.parse(run(`JSON.stringify(${c})`));
const ROAD = `{ id: 'r', type: 'road', pro: true, surface: 'asphalt', stage: null, prog: 1, x: 80.5, z: -28.2, toX: 90.1, toZ: -54.7, width: 5.6, ditches: true, culvert: { d: 0.5 }, headwalls: true, marked: true }`;

it('a finished road has gravel shoulders, sunken ditches and its culvert end, all flat on the ground', () => {
  const r = json(`(() => { const e = ${ROAD}, L = Math.hypot(e.toX - e.x, e.toZ - e.z), ux = (e.toX - e.x) / L, uz = (e.toZ - e.z) / L; return proRoadMesh(e).children.map(o => { const p = o.geometry.attributes.position, q = [Infinity, -Infinity, Infinity, -Infinity, 0]; let far = -Infinity, bad = 0;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i) - getIslandGroundHeight(x, z), w = Math.abs((x - e.x) * uz - (z - e.z) * ux); if (!Number.isFinite(y)) bad++; q[0] = Math.min(q[0], y); q[1] = Math.max(q[1], y); q[2] = Math.min(q[2], w); q[3] = Math.max(q[3], w); far = Math.max(far, (x - e.x) * ux + (z - e.z) * uz - L); }
    const n = o.geometry.attributes.normal; let down = 0; for (let i = 0; i < n.count; i++) if (n.getY(i) <= 0) down++;
    return { name: o.name, lo: q[0], hi: q[1], near: q[2], out: q[3], far, bad, down }; }); })()`);
  const of = n => r.filter(o => o.name === n);
  assert.ok(r.every(o => /^road /.test(o.name)), r.map(o => o.name).join());   // (nothing standing in the ground for a machine to go through)
  // (the headwalls are straight blocks standing in the soil: only their top is near the ground)
  for (const o of r) assert.ok(!o.bad && (o.name === 'road culvert top' ? o.hi < 0.2 : !o.down && o.lo > -0.16 && o.hi < 0.1), JSON.stringify(o));
  assert.equal(of('road ditch').length, 1); assert.ok(of('road ditch')[0].lo < -0.13 && of('road ditch')[0].near > 2.8 + 0.3);
  assert.ok(of('road shoulder').length >= 1 && of('road shoulder')[0].out > 2.8 + 0.5 && of('road culvert top').length === 1);
  // (the asphalt and its lines end where the road ends)
  for (const o of [...of('road bed'), ...of('road lines').slice(1)]) assert.ok(Math.abs(o.far) < 1e-3, `${o.name} ${o.far}`);
});

it('the base is laid as wide as the shoulders, and the ground lies under the ditch', () => {
  assert.ok(run(`['loose', 'raked', 'basecompact'].every(k => RW_STAGE_LOOK[k].wide === RW_SHOULDER * 2)`));
  assert.ok(run(`(() => { const e = { ...${ROAD}, id: 'r2' }; proRoadMesh(e); return [...roadUnderIds].some(k => k.startsWith('ditch:r2:')); })()`));
});

it('his snowshoes are left out of reach of the machines on his road', () => {
  assert.ok(run(`(() => { state.worldEdits.push({ ...${ROAD}, id: 'r3', surface: 'works', stage: 'graded' }); const L = Math.hypot(9.6, 26.5), at = o => gearOnRoadWorks(85.3 + 26.5 / L * o, -41.45 + 9.6 / L * o); return at(7.7) && at(10.8) && !at(11.6); })()`));
});

it('set aside to board a machine, his snowshoes stay off on the way back to it, and only then', () => {
  assert.deepEqual(json(`(() => { const v = { id: 'gv', name: 'A dump truck', kind: 'truck', x: 200, z: 0 }; state.vehicles.push(v); state.riding = null; const out = [], at = (x, tx) => { gearRun.aboard = 'gv'; state.botPos = { x, z: 0 }; state.targetPos = { x: tx, z: 0 }; out.push(gearBoarding(), gearRun.aboard); };
    at(212, 203); at(212, 260); at(260, 203); state.riding = 'gv'; at(203, 203); state.riding = null; state.vehicles.pop(); at(212, 203); return out; })()`), [true, 'gv', false, null, false, null, false, null, false, null]);
});

it('a headwall is a straight block at one height, wherever the ground beside the road was dug', () => {
  const r = json(`(() => { const e = { ...${ROAD}, id: 'r9', x: 0, z: 0, toX: 30, toZ: 0 }, G = getIslandGroundHeight; getIslandGroundHeight = (x, z) => 2 + 0.3 * Math.sin(x * 2.3) + 0.05 * z;
    try { const p = rwCulvertGeo(e, 5.6).attributes.position, out = { '-1': { t: [], back: [] }, 1: { t: [], back: [] } }; let lowest = Infinity;
      for (let i = 0; i < p.count; i++) { const s = p.getZ(i) < 0 ? -1 : 1, o = Math.abs(p.getZ(i)) - 2.8, y = p.getY(i); lowest = Math.min(lowest, y); if (i % (p.count / 2) < 4) out[s].t.push(y); }
      const g = s => Math.max(...[-0.8, -0.4, 0, 0.4, 0.8].map(u => getIslandGroundHeight(15 + u, s * (2.8 + RW_HEADWALL.back))));
      return [-1, 1].map(s => [Math.max(...out[s].t) - Math.min(...out[s].t), Math.max(...out[s].t) - g(s), out[s].t.length]).concat([[lowest]]); } finally { getIslandGroundHeight = G; } })()`);
  for (const [d, over, n] of r.slice(0, 2)) { assert.ok(n >= 4); assert.ok(d < 1e-6, 'bent by ' + d); assert.ok(over >= 0 && over < 0.1, 'over ' + over); }
  assert.ok(r[2][0] < 1.6);
});

it('the drawn ground stays under the bed as it is drawn, and again once the ground there was dug (it stood through it as patches of grass)', () => {
  const r = json(`(() => { const e = { ...${ROAD}, id: 'r10', surface: 'works', stage: 'graded' }, n = () => [...roadUnderIds].filter(k => k.startsWith('bed:r10:')).length, out = []; proRoadMesh(e); out.push(n()); proRoadMesh(e); out.push(n());
    const G = getIslandGroundHeight; getIslandGroundHeight = (x, z) => G(x, z) - 0.2 * Math.max(0, Math.sin(x * 3)); try { proRoadMesh(e); out.push(n()); } finally { getIslandGroundHeight = G; } return out; })()`);
  assert.deepEqual(r, [1, 1, 2]);
});

it('a road he builds is laid anew on the ground once it was dug there and is still, one far off is not', () => {
  const r = json(`(() => { const a = { ...${ROAD}, id: 'g1' }, b = { ...${ROAD}, id: 'g2', x: 280, toX: 290 }, drawn = [], R = rwRender, P = performance.now; let now = 5e6; state.worldEdits = [a, b]; editMeshes.g1 = editMeshes.g2 = { }; rwRender = e => drawn.push(e.id); performance.now = () => now; const out = [];
    try { rwMovedFrame(); rwGroundMoved(88, -41, 3); now += 500; rwMovedFrame(); out.push(drawn.length); rwGroundMoved(88, -41, 3); now += 700; rwMovedFrame(); out.push(drawn.length); now += 400; rwMovedFrame(); rwMovedFrame(); out.push(drawn.join()); } finally { rwRender = R; performance.now = P; delete editMeshes.g1; delete editMeshes.g2; state.worldEdits = []; } return out; })()`);
  assert.deepEqual(r, [0, 0, 'g1']);
});
