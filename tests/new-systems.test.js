const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, loadScript, runInCtx, getState } = require('./harness');

const ROOT = path.resolve(__dirname, '..');

function loadAgentContext() {
  const ctx = createGameContext();
  loadScript(ctx, 'js/sitedata.js');
  loadScript(ctx, 'js/agent.js');
  return ctx;
}

describe('new-systems: autonomy watchdog, IK clamping, 3D roads & scrapbook', () => {
  it('agent.js: awardScrapbookStamp deduplicates and caps at 24 stamps', () => {
    const ctx = loadAgentContext();
    const state = getState(ctx);
    state.scrapbook = [];
    assert.equal(runInCtx(ctx, `awardScrapbookStamp('test_1', 'First Stamp', '🏅', 'Note')`), true);
    assert.equal(runInCtx(ctx, `awardScrapbookStamp('test_1', 'Duplicate Stamp', '🏅', 'Note')`), false);
    assert.equal(state.scrapbook.length, 1);

    for (let i = 2; i <= 30; i++) {
      runInCtx(ctx, `awardScrapbookStamp('stamp_${i}', 'Stamp ${i}', '✨', '')`);
    }
    assert.equal(state.scrapbook.length, 24);
  });

  it('agent.js: dropLookBeacon sets custom target within world bounds', () => {
    const ctx = loadAgentContext();
    const state = getState(ctx);
    // (free to go, and still on his way; busy: tests/audit-life.test.js BUG-53)
    runInCtx(ctx, `state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = state.isCollectingMail = false; state.riding = null; globalThis.renderAllUI = () => {}; globalThis.waitForArrival = () => new Promise(() => {});`);
    const ok = runInCtx(ctx, `dropLookBeacon(12.5, -8.5)`);
    assert.equal(ok, true);
    assert.equal(state.targetPos.x, 12.5);
    assert.equal(state.targetPos.z, -8.5);
    assert.equal(state.currentLocKey, 'custom');
  });

  it('agent.js: scheduleNextOrganicImpulse and runFamiliarRoutineTick are wired with watchdog and stay cap', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/agent.js'), 'utf8');
    assert.match(src, /_busyStuckSince/);
    assert.match(src, /Kelo-1 busy watchdog cleared stale lock flags/);
    assert.match(src, /_consecutiveStayTicks\s*<\s*1/);
    assert.match(src, /Promise\.race\(\[\s*generateLLMDecision/);
  });

  it('kelo-ik.js: keloApplyHeadAndTorsoIK clamps head look, turn bank, and forward lean', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/kelo-ik.js'), 'utf8');
    assert.match(src, /function keloApplyHeadAndTorsoIK\(/);
    assert.match(src, /Math\.max\(-0\.09,\s*Math\.min\(0\.09,\s*wantBank\)\)/);
    assert.match(src, /Math\.max\(-0\.48,\s*Math\.min\(0\.48,/);
    assert.match(src, /Math\.max\(-0\.22,\s*Math\.min\(0\.22,/);
  });

  it('roads.js: buildRoadSurfaces3D includes 3D gravel roads and town stone footpaths', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/roads.js'), 'utf8');
    // (one closed surface for every road on the ground, whatever it is made of; tests/roads-ground.test.js builds and measures them)
    assert.match(src, /const all = KELO_ROADS\.filter\(r => !r\.elevated && keloRoadActive\(r\)\)/);
    assert.match(src, /gravel: \['gravel', 0x[0-9a-f]+\]/); assert.match(src, /flags: \['flags', 0x[0-9a-f]+\]/);
  });
});
