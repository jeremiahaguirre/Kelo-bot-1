'use strict';
// The table of a day (scripts/day-table.mjs) counts LA too: back at a place within the hour, the same pastime there within three hours (BUG-769)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
test('LA: returns to a place within the hour and pastimes within three hours; the way past a place, a visit in pieces and film work are none', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'day-')), was = { idle: 0, work: 1, foot: 0, u: 0, ride: 0 };
  const cards = [[0, 'At Pacific Motors'], [60, 'Sitting in the lounge at Pacific Motors'], [300, 'In Pacific Motors'], [500, 'Leaving Pacific Motors'], [520, 'Walking to the Ferris wheel'], [900, 'On the Ferris wheel'], [1200, 'Walking to Pacific Motors'], [1500, 'At Pacific Motors'], [1520, 'Sitting in the lounge at Pacific Motors'],
    [1800, 'At the casting office'], [2000, 'At the casting office'], [2500, 'Walking to Café Solana'], [2600, 'Having a coffee at Café Solana'], [6200, 'On the Ferris wheel'], [6500, 'Sitting in Oceanfront Park'], [12000, 'On the Ferris wheel'], [12200, 'Walking home']];
  fs.writeFileSync(path.join(dir, 'log.txt'), cards.map(([t, c]) => `${t} DAY CARD ${JSON.stringify({ t, h: `t${t}`, c, free: 0, at: '0,0', place: 'Coastal Beach Gear & Souvenirs, Los Ange', was })}`).join('\n'));
  const line = execFileSync('node', [path.join(__dirname, '../scripts/day-table.mjs'), dir], { encoding: 'utf8' }).split('\n').find(l => l.startsWith('in LA')); fs.rmSync(dir, { recursive: true });
  assert.match(line, /back at a place within the hour 1: Pacific Motors t1500 \(17 min\);/); assert.match(line, /within 3 hours 2: dealer lounge t1520 \(20 min\); Ferris wheel t6200 \(83 min\)$/);
});
