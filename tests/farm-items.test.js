'use strict';
// What he asks for on the farm looks like what it is: an implement is the machine that stands on his farm (it was a grey
// orb, a cordless drill or a fruit basket), bulk bedding and compost are heaps of their volume, not a lump and a bag.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

it('every farm implement is shown as itself; bulk loads as a heap of 10 m³', () => {
  const { run } = loadReal();
  const r = run(`Object.keys(FARM_IMPLEMENTS).map(k => { const m = buildItemModel3D(FARM_IMPLEMENTS[k].ask, { label: false }); return [k, m.userData.farmImplement || null, Boolean(m.userData.realModelFile)]; })`);
  assert.ok(r.length >= 20);
  for (const [k, shown, file] of r) { assert.equal(shown, k); assert.equal(file, false, k); }
  for (const n of ['Wood-shaving bedding (bulk, 10 m³)', 'Screened compost, 10 m³ load']) {
    const s = run(`(() => { const m = buildItemModel3D(${JSON.stringify(n)}, { label: false }); return new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).toArray(); })()`);
    const v = Math.PI / 3 * (s[0] / 2) * (s[2] / 2) * s[1];
    assert.ok(v > 8.5 && v < 11.5, `${n}: ${v.toFixed(1)} m³`);
  }
});

it('the straw he asks for comes as small square bales, 10 m³ of them', () => {
  const { run } = loadReal();
  const r = run(`(() => { const m = buildItemModel3D(FARM_SUPPLIES.bedding.ask, { label: false }); let n = 0; m.traverse(o => { if (o.isMesh) n++; }); return { ask: FARM_SUPPLIES.bedding.ask, size: new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).toArray(), n }; })()`);
  assert.match(r.ask, /^Straw bales/);
  const v = r.size[0] * r.size[1] * r.size[2]; assert.ok(v > 9.5 && v < 14, r.size.map(q => q.toFixed(2)).join(' x ') + ' m, ' + v.toFixed(1) + ' m³');
});
