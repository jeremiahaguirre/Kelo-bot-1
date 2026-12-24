// Floor 1's fixed ways with the pallet truck, the skates and the tug keep clear of what stands on floor 1 (BUG-498: the robot cell was made
// its real size across them), and he has room beside a heavy machine as he pushes it along floor 2 by hand.
const { describe, it } = require('node:test'), assert = require('node:assert'), { loadReal } = require('./north-real');
const { run } = loadReal(); run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
const J = c => JSON.parse(run(`JSON.stringify(${c})`));
const boxes = f => J(`workshopMachinesOn(${f}).filter(d => d.at && d.size).map(d => { const t = Math.abs(Math.sin(d.at.ry || 0)) > 0.7, w = t ? d.size.d : d.size.w, h = t ? d.size.w : d.size.d; return [d.key, d.at.x - w / 2, d.at.x + w / 2, d.at.z - h / 2, d.at.z + h / 2]; })`);
// (the cell's gas bottles before it, the deck columns and the swarf bin, as drawn: .claude/handoffs/fix-line-delivery/floor1-map.json)
const DRAWN = [['the gas bottles', -1.95, -0.95, -4.6, -4], ['a deck column', -3.92, -3.68, -6.02, -5.73], ['a deck column', -3.92, -3.68, -2.52, -2.28], ['the swarf bin', 2.25, 2.95, -4.95, -4.25]];
const gap = (b, x, z) => Math.hypot(Math.max(b[1] - x, 0, x - b[2]), Math.max(b[3] - z, 0, z - b[4]));
const steps = w => w.slice(1).flatMap((b, i) => { const a = w[i], n = Math.max(1, Math.ceil(Math.max(Math.hypot(b.x - a.x, b.z - a.z) / 0.05, Math.abs(b.h - a.h) / 0.05))); return Array.from({ length: n + 1 }, (_, j) => ({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n, h: a.h + (b.h - a.h) * j / n })); });
describe("the board line's ways on floor 1", () => {
  const O = [...boxes(1), ...DRAWN], low = p => p.z < -1.9;
  it('the robot cell is one of the things there', () => assert.ok(O.some(o => o[0] === 'ded')));
  // from, to: along its own middle line, half: half its width; he: how far from its middle he is
  const clear = (name, way, from, to, half, he) => { for (const p of steps(way).filter(low)) { const s = Math.sin(p.h), c = Math.cos(p.h);
    for (const o of O) { for (let k = from; k <= to + 1e-9; k += (to - from) / 12) for (const e of [-half, 0, half]) assert.ok(gap(o, p.x + s * k + c * e, p.z + c * k - s * e) > 0.03, `${name} in ${o[0]} at ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
      assert.ok(gap(o, p.x + s * he, p.z + c * he) > 0.3, `${name}: he in ${o[0]} at ${p.x.toFixed(2)},${p.z.toFixed(2)}`); } } };
  for (const k of ['aoi', 'pcbmill', 'laser']) it(`the pallet truck out for the ${k}`, () => clear('the truck', J(`lineTruckWay('${k}')`), -1.77, 0.25, 0.416, -2.354));
  it('the pallet truck home, to where it starts from', () => { const b = J('lineBackWay()'), a = J("lineTruckWay('laser')")[0], e = b[b.length - 1]; clear('the truck', b, -1.77, 0.25, 0.416, -2.354); assert.deepEqual([e.x, e.z], [a.x, a.z]); });
  for (const n of ['l', 'r']) it(`the pair ${n} home`, () => clear('the pair', J(`hvyTurns([{ x: 5, z: -4.5, h: 0 }, ...hvyPairHome('${n}')])`), -0.978, 1.85, 0.264, 2.243));
  it('the tug out and home', () => { clear('the tug', J('hvyTugWay(HVY_HOME.tug, HVY_WAYS.tug, 0)').filter(p => p.z > -7), -0.736, 0.789, 0.394, 1.08);
    clear('the tug', J('hvyTugWay({ x: 5.6, z: -2.5, h: 0 }, [...HVY_WAYS.home.tug, ...HVY_WAYS.home.in, [HVY_HOME.tug.x, HVY_HOME.tug.z]], HVY_HOME.tug.h)'), -0.736, 0.789, 0.394, 1.08); });
});
describe('door 4 and the tug', () => {
  it('up while the tug stands in it behind any of the three, not for the tug at home or on the lane', () => {
    for (const k of ['reflow', 'pnp', 'paste']) { const t = J(`hvyTugAt('${k}', HVY_DOWN)`); assert.equal(run(`hvyInDoor(${t.x}, ${t.z}, true)`), true, k); if (t.z + 0.736 > -7.5 && t.z - 0.789 < -7.5) assert.equal(run(`hvyInDoor(${t.x}, ${t.z}, false)`), true, k); }
    assert.equal(run('hvyInDoor(HVY_HOME.tug.x, HVY_HOME.tug.z, true)'), false); assert.equal(run('hvyInDoor(0.5, -5.2, true)'), false); assert.equal(run('hvyInDoor(5.6, -5.6, true)'), false);
  });
});
describe('pushed along floor 2 by hand', () => {
  const O = boxes(2), order = J('LINE_ORDER');
  for (const key of ['reflow', 'pnp', 'paste']) it(`he has room beside the ${key}`, () => {
    const T = J(`HVY_TRIP.${key}`), n = J(`lineWay('${key}').length`) - 1, there = O.filter(b => !order.includes(b[0]) || order.indexOf(b[0]) < order.indexOf(key)); let s = T.leg;
    for (const p of T.by) { const to = Math.min(p[2], n); for (let i = 0; i <= 60; i++) { const h = J(`linePushSpot('${key}', lineAt('${key}', ${s + (to - s) * i / 60}), ['he', ...${JSON.stringify(p)}], HT.face * WSH_U)`); for (const b of there) assert.ok(gap(b, h.x, h.z) > 0.3, `${p[0]}: ${b[0]} at ${h.x.toFixed(2)},${h.z.toFixed(2)}`); } s = to; }
  });
});
