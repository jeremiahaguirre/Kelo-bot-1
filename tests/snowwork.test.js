'use strict';
// Clearing the snow (js/snowwork.js; Jeremiah, 2026-12-21): the shovel at its real size, a way for the blower that
// is on cleared ground and off the buildings, snow that comes back, and a state that survives a reload.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox.js');

const ROOT = path.resolve(__dirname, '..');
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));

test('the shovel is an 18 in one, its grip where the code puts his hands', () => {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/buildings/chore-snowshovel.glb'));
  const g = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  const a = g.meshes.flatMap(m => m.primitives.map(p => g.accessors[p.attributes.POSITION]));
  const max = k => Math.max(...a.map(q => q.max[k])), min = k => Math.min(...a.map(q => q.min[k]));
  assert.ok(Math.abs(max(0) - min(0) - 0.457) < 0.005, 'width');
  assert.ok(Math.abs(max(1) - run('SNOW_SHOVEL.len') / 1.6 - 0.015) < 0.005, 'the grip is at the top');
});

test('the blower\'s way is on streets, paths or the ground drawn for it, and clear of every building', () => {
  const r = J(`const bad = []; const W = SNOW_WAY.concat([[CHORE_BAY.blower, -12.9]]);
    for (let i = 1; i < W.length; i++) for (let k = 0; k <= 20; k++) {
      const x = W[i-1][0] + (W[i][0] - W[i-1][0]) * k / 20, z = W[i-1][1] + (W[i][1] - W[i-1][1]) * k / 20;
      if (!snowKind(x, z)) bad.push([x, z]);
    } return bad;`);
  assert.deepEqual(r, []);
});

test('cleared cells are saved and read back, hold no snow, and are snowed over after some days', () => {
  const r = J(`const was = currentSeason; currentSeason = () => 'Winter';
    try {
      snowBits = new Uint8Array(Math.ceil(SNOW_GRID.nx * SNOW_GRID.nz / 8));
      const c = snowCell(0, -7.4); snowBits[c >> 3] |= 1 << (c & 7);
      snowStore(); snowBits = null; snowLoad();
      const a = [snowClearedAt({ x: 0, z: -7.4 }), snowClearedAt({ x: 3, z: -7.4 }), snowGone()];
      choreState().snow.at -= (SNOW_BACK_DAYS + 0.1) * WORLD_DAY_MS; a.push(snowGone());
      a.push(snowClearedAt({ x: HOUSE.x, z: HOUSE.z }));
      return a;
    } finally { currentSeason = was; }`);
  assert.deepEqual(r, [true, false, false, true, true]);
});

test('a broken save clears nothing and breaks nothing', () => {
  assert.equal(J(`choreState().snow = { at: 'x', bits: '%%%' }; snowLoad(); return snowBits.some(b => b);`), false);
});

test('no snow, no work: he says so; without a tool he asks through the Post Office', async () => {
  assert.equal(J(`const was = currentSeason; currentSeason = () => 'Summer'; try { return snowBlocked(); } finally { currentSeason = was; }`), 'no snow');
  assert.equal(J(`const was = currentSeason; currentSeason = () => 'Winter'; try { return snowBlocked(); } finally { currentSeason = was; }`), 'no snow blower');
});
