'use strict';
// LA days #5 (10:45 of the day of seed 23): a car of the Tilt swung past in front of him. Its cars came down to 0.9 u over the open deck, and he walks
// under it on his way back from the pier's end: whoever walks there has the cars over their head now.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'lacoast.js'), 'utf8');
it('LA: the cars of the Tilt stay over the heads of those who walk under it', () => {
  const part = src.slice(src.indexOf('// The tilting-arm ride'), src.indexOf('W.tiltRide = {'));
  const n = (re, t = part) => { const m = t.match(re); assert.ok(m, String(re)); return Number(m[1]); };
  const top = n(/tilt\.position\.set\(tc\.x, Y \+ ([\d.]+)/) + n(/tH = ([\d.]+)/), arm = n(/sg\.position\.x = sd \* ([\d.]+)/), swing = n(/a = Math\.sin\(t \* 0\.55\) \* ([\d.]+)/, src);
  const car = part.match(/laBox\(sg, 2\.4, ([\d.]+), 1\.8,[\s\S]*?0, -([\d.]+), 0\)/);
  const lowest = top - arm * Math.sin(swing) - Number(car[2]) - Number(car[1]) / 2;
  assert.ok(lowest > 3.4, `the lowest a car comes is ${lowest.toFixed(2)} u over the deck (people are up to 3.05 u tall, he 2.9)`);
});
