'use strict';
// The menu says what is true and answers when it is pressed (menu check 2026-12-28, BUG-633 to 641)
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const {loadBundle} = require('./bundle-sandbox');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('a parts list with everything here waits for no answer, and is open again when something is used up', () => {
  const {ctx, run} = loadBundle();
  ctx.gotNow = 1;
  run(`rwLineGot = l => gotNow; state.requestsToUser = [{ id: 'a', category: 'joblist', icon: 'x', title: 'Farm list', question: 'q', listRev: 1,
    lines: [{ id: 'l1', name: 'Seed', qty: 1, sent: 0 }] }]`);
  assert.equal(run('requestListComplete(state.requestsToUser[0])'), true);
  assert.doesNotMatch(run('roadworkListCardHtml(state.requestsToUser[0])'), /rw-send-all|rw-send-sel|rw-decline/);
  ctx.gotNow = 0;
  run('requestListSeen.clear()');
  assert.equal(run('requestListComplete(state.requestsToUser[0])'), false);
  assert.match(run('roadworkListCardHtml(state.requestsToUser[0])'), /Send all \(1\)/);
  assert.equal(run("requestListComplete({ id: 'q', category: 'Open Question' })"), false, 'a question is still a question');
});

test('commits are kept by the day of his life, for 48 days', () => {
  const {run} = loadBundle();
  run('state.githubCommits = 0; state.githubDays = undefined; daysAlive = () => 10; githubCountCommit(); githubCountCommit(); daysAlive = () => 58; githubCountCommit()');
  assert.equal(run('state.githubCommits'), 3);
  assert.equal(run('JSON.stringify(state.githubDays)'), '{"58":1}');
});

test('a fixed light comes back after an hour was previewed', () => {
  const {ctx, run} = loadBundle();
  ctx.lit = [];
  run(`applyLightingPreset = i => { lit.push(i); return AMBIANCE_PRESETS[i]; }; tryRefreshWorld = () => {}; showToast = () => {}; renderAllUI = () => {};
    state.lightingMode = 'manual'; state.lightingIdx = 1; trySetHour(23)`);
  assert.equal(run('state.lightingMode'), 'auto');
  run('trySetHour(12); tryResetAll()');
  assert.equal(run('state.lightingMode + state.lightingIdx'), 'manual1');
  assert.deepEqual([...ctx.lit], [1]);
});

test('the roof key leaves the menu alone', () => {
  const {ctx, run} = loadBundle();
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'look.js'), 'utf8');
  const at = src.indexOf("window.addEventListener('keydown'"), body = src.slice(at, src.indexOf('\n});', at) + 4);
  let key, cycled = 0;
  ctx.window.addEventListener = (n, f) => { key = f; };
  ctx.hit = () => cycled++;
  run('lookRoofCycle = () => hit();' + body);
  ctx.document.querySelector = () => null;
  ctx.document.body.classList.contains = n => n === 'menu-open';
  key({ code: 'KeyT', target: { tagName: 'BUTTON' } });
  assert.equal(cycled, 0);
  ctx.document.body.classList.contains = () => false;
  key({ code: 'KeyT', target: { tagName: 'BUTTON' } });
  assert.equal(cycled, 1);
});

test('previews stand above the button that empties the world, and the sound button starts lit', () => {
  assert.ok(html.indexOf('id="tryItPanel"') < html.indexOf('data-disclosure="world-reset"'));
  assert.match(html, /id="btnSoundToggle" type="button" aria-pressed="true"/);
});
