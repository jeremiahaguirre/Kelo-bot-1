'use strict';
// The bike lifted round on its front wheel (js/bikehand.js): its front wheel stays where it is, he goes round at its side, the side he
// pushes it away from, and a way with something in it is not taken
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js', 'js/bikehand.js']);
const run = s => JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${s} })())`));
const WAYS = shut => `pointBlocked = (x, z) => { ${shut} }; drvBadGround = () => false; bikeAxles = () => ({ front: 0.85, rear: -0.85 }); state.botPos = { x: 1, z: 2 };
  const v = { x: 0, z: 0, rotY: 0.4 }, W = bikeWays(v, { rotation: { y: 0.4 } }, H).find(q => bikeWayFree(v, q));`;
describe('the bike turned round by hand', () => {
  it('turns on its front wheel to the way it is to go, he at its side', () => {
    const r = run(`const H = 0.4 + Math.PI / 2 + 2.5; ${WAYS('return false;')}
      const out = []; for (let k = 0; k <= 10; k++) { const r = W.r0 - W.s * W.turn * k / 10, q = bikePose(W.P, W.A, r, W.s); out.push([Math.hypot(q.x + Math.cos(r) * 0.85 - W.P.x, q.z - Math.sin(r) * 0.85 - W.P.z), Math.hypot(q.he.x - W.P.x, q.he.z - W.P.z)]); }
      const a = bikePose(W.P, W.A, W.r0, W.s), b = bikePose(W.P, W.A, W.r0 - W.s * 0.05, W.s);
      return { out, end: bikeWrap(W.r0 - W.s * W.turn + Math.PI / 2 - H), along: Math.cos(Math.atan2(b.he.x - a.he.x, b.he.z - a.he.z) - a.face) };`);
    assert.ok(r.out.every(q => q[0] < 1e-9), 'the front wheel stays');
    assert.ok(r.out.every(q => Math.abs(q[1] - r.out[0][1]) < 1e-9), 'he goes round it');
    assert.ok(Math.abs(r.end) < 1e-6, 'it stands the way it is to go');
    assert.ok(r.along > 0.99, 'he walks the way he faces');
  });
  it('takes another way round where he could not go, or none', () => {
    const free = run(`const H = 0.4 + Math.PI / 2 + 2.5; ${WAYS('return false;')} return bikePose(W.P, W.A, W.r0 - W.s * W.turn, W.s).he;`);
    const other = run(`const H = 0.4 + Math.PI / 2 + 2.5; ${WAYS(`return Math.hypot(x - ${free.x}, z - ${free.z}) < 0.15;`)}
      return W ? { near: Math.min(...Array.from({ length: 41 }, (_, k) => { const p = bikePose(W.P, W.A, W.r0 - W.s * W.turn * k / 40, W.s).he; return Math.hypot(p.x - ${free.x}, p.z - ${free.z}); })), off: Math.abs(bikeWrap(W.r0 - W.s * W.turn + Math.PI / 2 - H)) } : null;`);
    assert.ok(other && other.near > 0.12 && other.off <= 0.61, JSON.stringify(other));
    assert.equal(run(`const H = 3; ${WAYS('return true;')} return { none: !W };`).none, true);
  });
  it('he does not rock it to and fro three times and more: such a plan counts as none', () => {
    assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'manoeuvre.js'), 'utf8'), /me\.kind === 'bike' && legs >= MAN_BIKE_LEGS\) \{ drvNote\('manoeuvre-failed'/);
  });
});
