'use strict';
// BUG-118: a movement anyone sees is timed by js/scene.js keloClock / keloTween (a slow frame counts for at most a tenth
// of a second), never by performance.now() or Date.now(): by the plain clock he, or the thing, skips ahead after a hitch.
// This finds them by search: a share of a movement worked out as (now - its start) / its length. Job lengths, world time
// and what is measured rather than moved stay on their own clocks: named here, each with why.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'js');

const ALLOWED = [
  ['longterm-world.js', 'meteorStartAt', 'a shooting star: this share is its glow, it moves by the frame'],
  ['machines.js', '0.02 * (performance.now() - t0) / 2500', 'the first 2% of a long run by itself, over 2.5 s'],
  ['printer.js', '(performance.now() - start) / ms', 'how far the print has got: a job length'],
  ['printer.js', 'r.startAt', 'how far the print has got: a job length'],
  ['shopmaker.js', '(Date.now() - t0) / stepMs', 'concrete filling a form over world hours: a job length'],
  ['machines.js', 'const tt = (performance.now() - t0) / 1000', 'a step held for a picture (window.__wsHold)'],
  ['shopvisit.js', 'a.t0', 'the progress bar on a status card'],
  ['quarrymachines.js', '(now - t0) / T', 'on the driving clock (driveGameMs), which has its own limit per frame'],
  ['forklift.js', '(now - t[i])', 'now is the time along the drive, from wsAnimate'],
  ['glassstudio.js', 'it.turnAt', 'a frame length, at most a tenth of a second'],
  ['weldcrane.js', '(now - t) / 1000', 'a frame length, at most a tenth of a second'],
  ['scene.js', 'this.oldTime', 'the scene clock: his walk, the driving and his pose each limit what a frame counts for'],
  ['followcam.js', 'W.at', 'how fast the camera goes since its last look: a measurement'],
  ['farm2view.js', 't.doneAt', 'world days'],
  ['chores.js', 'WORLD_DAY_MS', 'world days'],
  ['solarwork.js', 'WORLD_DAY_MS', 'world days'],
  ['plants.js', '', 'the age of a batch, world time'],
  ['plantcare.js', 'PC_STEP_MS', 'growth, world time'],
  ['woodshop.js', 'ttAt', 'at most a tenth of a second already'],
  ['lashops.js', 'laShellAt', 'a frame length, at most a tenth of a second'],
  ['seasons.js', '(now - was) / 1000', 'a frame length, at most a tenth of a second'],
  ['workshopbuilding.js', 'wsLiftGateT', 'a frame length, at most a tenth of a second'],
  ['followcam.js', 'was.at', 'how long since the seat was last seen: a measurement'],
  ['soundwatch.js', 'sndSeen.trainAt', 'the speed of the train: a measurement'],
  // still by the plain clock, for the machines that have these files open: take a line out when it is cured
  ['benchtools.js', 'performance.now()', 'FOR ITS OWNER (Workshop: tools in his hand)'],
  ['woodtools.js', 'performance.now()', 'FOR ITS OWNER (Workshop: tools in his hand)'],
  ['pushtools.js', 't0', 'FOR ITS OWNER (Workshop: tools in his hand)'],
  ['weldgloves.js', 'performance.now()', 'FOR ITS OWNER (Gloves)'],
  ['welding.js', 'Date.now()', 'FOR ITS OWNER (Gloves: the welding table)'],
  ['heavygoods.js', 'performance.now()', 'FOR ITS OWNER (Item models: pallet and hand truck)']
];
const NOW = String.raw`(?:performance\.now\(\)|Date\.now\(\)|now\(\)|\bnow\b)`;
// (now - start) / length, and what is worked out in seconds since a start
const SHARE = new RegExp(String.raw`\(\s*${NOW}\s*-\s*[\w.$\[\]]+\s*\)\s*/\s*(?!60000\b|3600000\b|3600\b)[\w(]`);
const FRAME = /last|prev|SprayLast/i;   // (a frame's own length, limited where it is used)
function plainClockMoves(code) {
  return code.split('\n').map((l, i) => [i + 1, l.replace(/\/\/.*$/, '')]).filter(([, l]) => {
    const m = l.match(new RegExp(SHARE.source, 'g'));
    return m && m.some(x => !FRAME.test(x));
  });
}

test('the search finds a movement timed by the plain clock, and not one on keloClock', () => {
  const bad = ['const k = Math.min(1, (performance.now() - t0) / ms);', 'k = smoothstep(Math.min(1, (Date.now() - start) / 300));',
    'const u = (now - M.t0) / M.ms;', 'const s = (performance.now() - t0) / 1000;'];
  for (const l of bad) assert.equal(plainClockMoves(l).length, 1, l);
  for (const l of ['const k = Math.min(1, ran() / ms);', 'const dt = Math.min(0.1, (now - lastT) / 1000);', 'const m = (Date.now() - at) / 60000;']) assert.equal(plainClockMoves(l).length, 0, l);
});

test('no movement in the game is timed by the plain clock', () => {
  const found = [], used = new Set();
  for (const f of fs.readdirSync(DIR).filter(n => n.endsWith('.js')).sort()) {
    for (const [n, l] of plainClockMoves(fs.readFileSync(path.join(DIR, f), 'utf8'))) {
      const a = ALLOWED.findIndex(([file, bit]) => file === f && l.includes(bit));
      if (a >= 0) used.add(a); else found.push(`js/${f}:${n}  ${l.trim().slice(0, 140)}`);
    }
  }
  assert.deepEqual(found, [], 'time these with keloClock() or keloTween() (js/scene.js), or name them above with why not');
  assert.deepEqual(ALLOWED.filter((_, i) => !used.has(i)).map(a => a.slice(0, 2).join(': ')), [], 'these are gone from the code: take them off the list');
});
