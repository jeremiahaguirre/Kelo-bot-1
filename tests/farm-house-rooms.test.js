'use strict';
// The farmhouse's rooms as they are sent to the graphics card (js/farmhouse.js): never a room in sight left out, the rooms' file in the game's order, and all of it in his way whatever the camera sees
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/farmhouse.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i); assert.ok(i >= 0 && k > i, a); return src.slice(i, k); };
const { FARM_HOUSE, farmHouseSee, farmHouseSend } = new Function(cut('const FARM_HOUSE =', 'const farmHouse =') + 'const farmHouse = { seen: -1 }, farmInShow = (o, on) => { o.visible = on; };' + cut('function farmHouseSee(', '// Only those are sent') + cut('function farmHouseSend(', 'function farmHouseRoom(') + 'return { FARM_HOUSE, farmHouseSee, farmHouseSend };')();
const R = FARM_HOUSE.rooms, G = FARM_HOUSE.gaps;
test('no room that a look through the openings meets is left out', () => {
  let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), missed = [];
  for (let i = 0; i < R.length; i++) for (let k = 0; k < 60; k++) {
    const x = R[i][1] + 0.05 + rnd() * (R[i][2] - R[i][1] - 0.1), z = R[i][3] + 0.05 + rnd() * (R[i][4] - R[i][3] - 0.1), seen = farmHouseSee(x, z, i);
    for (let a = 0; a < 720; a++) {
      const c = Math.cos(a / 360 * Math.PI), n = Math.sin(a / 360 * Math.PI); let room = i, from = -1, last = 0;
      for (let d = 0; d < 6; d++) {
        let best = null; G.forEach((g, j) => { if (j === from || (g[0] !== room && g[1] !== room)) return; const dx = g[4] - g[2], dz = g[5] - g[3], den = c * dz - n * dx; if (Math.abs(den) < 1e-9) return; const u = ((g[2] - x) * dz - (g[3] - z) * dx) / den, v = ((g[2] - x) * n - (g[3] - z) * c) / den; if (u > last && v >= 0 && v <= 1 && (!best || u < best.u)) best = { u, j, next: g[0] === room ? g[1] : g[0] }; });
        if (!best) break; room = best.next; from = best.j; last = best.u; if (!(seen & (1 << room))) missed.push(`${R[i][0]} ${x.toFixed(2)},${z.toFixed(2)} does not send ${R[room][0]}`);
      }
    }
  }
  assert.deepEqual([...new Set(missed)], []);
});
test('from the bathroom the bedroom is not sent', () => { const i = R.findIndex(r => r[0] === 'bathroom'), k = R.findIndex(r => r[0] === 'bedroom'); assert.equal(farmHouseSee(-5, -3, i) & (1 << k), 0); });
test('the stretch goes from the first room in sight to the last, and a surface with nothing in it is not drawn', () => {
  const mesh = rooms => ({ userData: { rooms }, geometry: { range: null, setDrawRange(a, b) { this.range = [a, b]; } }, visible: true }), a = mesh([0, 3, 9, 9, 12, 12, 30, 60]), b = mesh([0, 0, 0, 0, 0, 0, 0, 6]);
  farmHouseSend({ children: [a, b] }, 0b0001010); assert.deepEqual(a.geometry.range, [3, 9]); assert.equal(b.visible, false); assert.deepEqual(b.geometry.range, [0, 0]);
});
test('every piece of the rooms\' file lies in the room its name says (the thickness of a wall aside)', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm/farmhouse_in.glb')), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), off = []; let n = 0;
  j.nodes.forEach(q => { const k = /^(?:walls|fit)__.*~(\d)$/.exec(q.name || ''); if (/^(walls|fit)__/.test(q.name) && !/_/.test(q.name.slice(-1)) && q.children && !k) off.push(q.name + ' has no room'); if (!k) return;
    for (const c of q.children || []) { const m = j.nodes[c]; for (const p of j.meshes[m.mesh].primitives) { const a = j.accessors[p.attributes.POSITION], at = (e, i) => e[i] / 32767 * m.scale[i] + m.translation[i], r = R[k[1]], w = r[0] === 'kitchen' ? [-6.5, -1.6, -5, 5] : r.slice(1, 5); n++; if (at(a.min, 0) < w[0] - 0.3 || at(a.max, 0) > w[1] + 0.3 || at(a.min, 2) < w[2] - 0.3 || at(a.max, 2) > w[3] + 0.3) off.push(`${q.name} in ${r[0]}: x ${at(a.min, 0).toFixed(2)} to ${at(a.max, 0).toFixed(2)}, z ${at(a.min, 2).toFixed(2)} to ${at(a.max, 2).toFixed(2)}`); } } });
  assert.ok(n > 200, String(n)); assert.deepEqual(off, []);
});
test('his body meets the whole of a shape that says so (js/solid.js), the camera only what is drawn', () => {
  assert.match(fs.readFileSync(path.join(__dirname, '../js/solid.js'), 'utf8'), /range = r\.geo\.userData\.solidWhole \? SOLID_WHOLE : r\.geo\.drawRange/); assert.match(src, /geo\.userData\.solidWhole = true; if \(fit\) geo\.userData\.surfaceUV = fit;/);
});
test('at night only the windows of the room he is in are lit, none while he sleeps; every ground floor pane has its room', () => {
  const fns = new Function(cut('const FARM_HOUSE =', 'const farmHouse =') + 'const farmHouse = { lit: { image: { data: new Uint8Array(32) } }, litRoom: -2 };' + cut('function farmHousePaneRoom(', '// Every colour of a surface') + 'function farmHouseRoom(x, z) { return FARM_HOUSE.rooms.find(r => x >= r[1] && x < r[2] && z >= r[3] && z < r[4]) || null; } return { farmHousePaneRoom, farmHouseLit, farmHouse };')();
  assert.equal(fns.farmHousePaneRoom(-6.5, 1.5, 2), 1); assert.equal(fns.farmHousePaneRoom(4, 1.5, 5.02), 5); assert.equal(fns.farmHousePaneRoom(4, 4.2, 5.02), 7);
  fns.farmHouseLit(1); assert.deepEqual([...fns.farmHouse.lit.image.data].filter((v, i) => i % 4 === 0), [0, 255, 0, 0, 0, 0, 0, 0]); fns.farmHouseLit(-1); assert.ok(fns.farmHouse.lit.image.data.every(v => v === 0));
  assert.match(src, /farmHouseLit\(heIn && !state\.isSleeping \? /);
});
