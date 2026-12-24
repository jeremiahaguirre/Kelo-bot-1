'use strict';
// From the yard to the feed mixer the tractor lines up with the lane beside the machine shed first (js/farm2year.js farm2ToToolRow)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', 'js', 'farm2year.js'), 'utf8'), at = s.indexOf('async function farm2ToToolRow('), body = s.slice(at, s.indexOf('async function farm2FeedCattle('));
const go = async (dm, xm, okay = true) => {
  const went = [], state = { riding: 'v', botPos: { x: xm, z: dm } }, v = { id: 'v' };
  const f = new Function('farmBoard', 'drvRiding', 'farmLocalOf', 'farmWorld', 'farmRoundPath', 'farmFollow', 'farmDrive', 'state', body + 'return farm2ToToolRow;')(
    async () => true, () => ({ v }), (x, z) => ({ xm: x, dm: z }), (x, z) => ({ x, z }), () => (okay ? [1] : false), async (_, q) => { went.push([q.x, q.z]); return true; }, async (_, q) => { went.push([q.x, q.z]); return true; }, state);
  await f(v); return went;
};
it('out of the yard: lined up with the lane, through it, along the row', async () => assert.deepEqual(await go(50, 8), [[6.6, 61], [6.8, 73], [12, 80.8], [30, 80.8]]));
it('already behind the shed, or no way to line up: nothing extra', async () => { assert.deepEqual(await go(80, 30), []); assert.deepEqual(await go(50, 40), []); assert.deepEqual(await go(50, 8, false), []); });
it('feeding the cattle uses it before he hitches the mixer', () => assert.match(s, /await farm2ToToolRow\(tractor\);\s*if \(!\(await farmHitch\(tractor, 'mixer'\)\)\)/));
