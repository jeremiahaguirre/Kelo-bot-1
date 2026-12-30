'use strict';
// LA days #5 (the day of seed 23): at the arcade, in the car dealer's lounge, on the pier's deck and in the park he said the same three things over and
// over for as long as he was there. Each once now, then he is quiet.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

it('LA: what he says while he fills his time is said once', () => {
  const state = {}, fn = Function('state', `${src('latrip.js').match(/function laSayOnce[^\n]*/)[0]}; return laSayOnce;`)(state), said = [];
  for (let k = 0; k < 12; k++) { fn(['a', 'b', 'c'], k); said.push(state.speechBubble); }
  assert.deepEqual(said.filter(Boolean), ['a', 'b', 'c']);
  assert.equal(said[11], '', 'the last words do not stay up over him');
});
it('LA: no time filler goes round and round its lines', () => {
  let fills = 0;
  for (const f of ['lacoast.js', 'ladowntown.js', 'lamotors.js', 'lapier.js']) {
    for (const m of src(f).matchAll(/laJobFill\([\s\S]{0,60}?async k => \{([\s\S]{0,300})/g)) { fills++; assert.doesNotMatch(m[1].split('laWait')[0], /speechBubble = \[[^\]]*\]\[k %/, f); }
  }
  assert.ok(fills >= 5, `${fills} fillers read`);
});
it('LA: the ride on the carousel lasts as long as the table of job times gives it, not nine seconds', () => {
  const ride = src('lacoast.js').match(/async function laRideCarousel[\s\S]*?\n    \}/)[0];
  assert.match(ride, /const t0 = Date\.now\(\);[\s\S]*moodTitle = 'Riding the carousel';[\s\S]*laJobFill\('la\.ride\.carousel', t0/);
  assert.ok(ride.indexOf("laJobFill('la.ride.carousel'") < ride.lastIndexOf('cr.wantStop = true'), 'and only then it stops to let him down');
  const min = Number(src('jobtimes.js').match(/'la\.ride\.carousel': ([\d.]+)/)[1]); assert.ok(min >= 2 && min <= 4, `${min} minutes`);
});
