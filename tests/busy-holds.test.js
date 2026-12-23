'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, runInCtx, getState } = require('./harness');

// The busy watchdog (js/agent.js scheduleNextOrganicImpulse) and what holds its flags (js/holds.js, BUG-252): he fished for a minute,
// was taken for stuck, walked off, and caught his fish twelve minutes later at the internet cafe.
const DIR = path.join(__dirname, '..', 'js');
const FLAG = /(?:state\.(?:isBusy|isPracticing|isBuilding|isCollectingMail) = |\b(?:isBusy|isPracticing|isBuilding|isCollectingMail): )true/;
function setters() {
  const out = [];
  for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.js') && !/^la/.test(f))) {
    let fn = null;
    for (const l of fs.readFileSync(path.join(DIR, f), 'utf8').split('\n')) {
      const m = /^(async )?function\*? (\w+)|^\s{0,2}(\w+) = (async )?function/.exec(l);
      if (m) fn = { name: m[2] || m[3], async: Boolean(m[1] || m[4]) };
      if (!/^\s*\/\//.test(l) && FLAG.test(l)) out.push({ f, ...(fn || { name: '(top level)' }) });
    }
  }
  return out;
}
const list = () => runInCtx(createGameContext(['js/sitedata.js', 'js/agent.js', 'js/holds.js']), 'JSON.stringify(KELO_ACTIVITIES)');

describe('what sets a busy flag holds it while it runs', () => {
  it('every activity that sets one is on the list (a new one goes into js/holds.js)', () => {
    const L = JSON.parse(list()), missing = setters().filter(s => !(L[s.f] || '').split(' ').includes(s.name)).map(s => `${s.f} ${s.name}`);
    assert.deepEqual([...new Set(missing)], []);
    assert.ok(setters().length > 120);
  });
  it('every name on the list is a function there, and one that only starts another names that one too', () => {
    const L = JSON.parse(list()), src = f => fs.readFileSync(path.join(DIR, f), 'utf8');
    for (const [f, names] of Object.entries(L)) {
      for (const n of names.split(' ')) assert.match(src(f), new RegExp(`(^|\\n)\\s*(async )?function ${n}\\b|\\n\\s*${n} = async function`), `${f} ${n}`);
      assert.match(src(f), new RegExp(names.split(' ').map(n => `async function ${n}\\b|${n} = async function`).join('|')), f);
    }
  });
  it('it is the last script of the main bundle: every wrapper of an activity is in place before it', () => {
    const all = [...fs.readFileSync(path.join(DIR, '..', 'index.html'), 'utf8').matchAll(/<script src="\.\/js\/([\w-]+\.js)"/g)].map(m => m[1]);
    assert.equal(all[all.length - 1], 'holds.js');
  });
});

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
  let now = 1e12; const due = [];
  ctx.clock = { now: () => now };
  runInCtx(ctx, `
    Date.now = () => clock.now(); renderAllUI = () => {}; runAutonomousLifeTick = () => {}; hasQueuedFreeJob = () => true; console.warn = () => {};
    keloIsFree = () => !(state.isBusy || state.isPracticing || state.isBuilding);
    var T = []; setTimeout = (f, ms) => { T.push({ f, at: clock.now() + ms }); return T.length; }; clearTimeout = () => {};
    state.unopenedNotesQueue = []; state.botPos = { x: 0, z: 0 }; state.isWalking = false; state.isSleeping = false; state.riding = null; state.moodTitle = 'Fishing'; caught = 0;
    fish = keloHeldRun('fish', async ms => { state.isPracticing = true; try { if (!(await keloStay(ms))) return false; caught++; return true; } finally { state.isPracticing = false; } });
    hung = keloHeldRun('hung', async () => { state.isPracticing = true; await new Promise(() => {}); });
    scheduleNextOrganicImpulse();
  `);
  const go = async s => { const end = now + s * 1000; while (now < end) { now += 250; const q = runInCtx(ctx, 'T'); for (let i = q.length - 1; i >= 0; i--) if (q[i].at <= now) due.push(q.splice(i, 1)[0]); while (due.length) due.pop().f(); await null; await new Promise(r => setImmediate(r)); } };
  return { state: getState(ctx), run: c => runInCtx(ctx, c), go };
}
describe('the busy watchdog', () => {
  it('leaves him at what he is doing, however long he stands there', async () => {
    const g = setup(); g.run('void fish(180000)');
    await g.go(170); assert.equal(g.state.isPracticing, true); assert.equal(g.run('caught'), 0);
    await g.go(15); assert.equal(g.run('caught'), 1); assert.equal(g.state.isPracticing, false);
  });
  it('still clears a flag that nothing holds, after 45 s', async () => {
    const g = setup(); g.state.isPracticing = true;
    await g.go(40); assert.equal(g.state.isPracticing, true);
    await g.go(60); assert.equal(g.state.isPracticing, false);
  });
  it('one that hangs for good is let go after a quarter of an hour in which nothing changed', async () => {
    const g = setup(); g.run('void hung()');
    await g.go(840); assert.equal(g.state.isPracticing, true);
    await g.go(180); assert.equal(g.state.isPracticing, false);
  });
  it('broken off, by whatever: no catch later from somewhere else', async () => {
    for (const off of ['state.botPos = { x: 30, z: 0 }', 'state.isPracticing = false']) {
      const g = setup(); g.run('void fish(180000)');
      await g.go(60); g.run(off); await g.go(200);
      assert.equal(g.run('caught'), 0, off);
    }
  });
});
