'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

describe('upgrades: validateWorldUpgrade & upgradeSchemaCheck', () => {
  function setup() {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/upgrades.js']);
    // Stub offLimits if needed; default in tests can be controlled per test
    runInCtx(ctx, 'var offLimits = () => null;');
    return ctx;
  }

  it('accepts a valid upgrade JSON object and normalizes US "behaviors" to "behaviours"', () => {
    const ctx = setup();
    const res = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      name: 'Garden Lantern',
      kind: 'light',
      place: { near: 'lake' },
      parts: [{ shape: 'cylinder', name: 'post', x: 0, y: 0.6, z: 0, sx: 0.1, sy: 1.2, sz: 0.1, color: '#444444' }],
      lights: [{ x: 0, y: 1.3, z: 0, color: '#ffdd88', intensity: 1.5, range: 6, on: 'night' }],
      behaviors: [{ when: 'night', do: 'glow', target: 'post' }]
    })})`);
    assert.equal(res.ok, true);
    assert.equal(res.code.dsl, 1);
    assert.equal(res.code.behaviours.length, 1);
    assert.equal(res.code.behaviors, undefined);
  });

  it('rejects invalid JSON strings, non-objects, and oversized payloads', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `validateWorldUpgrade("{bad json")`).ok, false);
    assert.equal(runInCtx(ctx, `validateWorldUpgrade("[]")`).ok, false);
    assert.equal(runInCtx(ctx, `validateWorldUpgrade(null)`).ok, false);

    const huge = { dsl: 1, name: 'Huge', kind: 'decoration', about: 'a'.repeat(9500) };
    const hugeRes = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify(huge)})`);
    assert.equal(hugeRes.ok, false);
    assert.match(hugeRes.errors[0], /more than the limit/i);
  });

  it('rejects unknown fields, missing required fields, and script/markup injection', () => {
    const ctx = setup();
    const unknownField = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, name: 'Test', kind: 'decoration', evilHook: 'nope',
      parts: [{ shape: 'box' }]
    })})`);
    assert.equal(unknownField.ok, false);
    assert.ok(unknownField.errors.some(e => e.includes('unknown field')));

    const missingName = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, kind: 'decoration', parts: [{ shape: 'box' }]
    })})`);
    assert.equal(missingName.ok, false);
    assert.ok(missingName.errors.some(e => e.includes('upgrade.name: missing')));

    const xss = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, name: '<script>alert(1)</script>', kind: 'sign',
      sign: { text: 'Hello' }
    })})`);
    assert.equal(xss.ok, false);
    assert.ok(xss.errors.some(e => e.includes('markup or script')));
  });

  it('rejects empty upgrades with nothing to build or do', () => {
    const ctx = setup();
    const res = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, name: 'Empty Thing', kind: 'decoration', parts: []
    })})`);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some(e => e.includes('nothing to build or do')));
  });

  it('enforces behaviour target references, schedule every, and sound default', () => {
    const ctx = setup();
    const badTarget = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, name: 'Spinner', kind: 'decoration',
      parts: [{ shape: 'box', name: 'base' }],
      behaviours: [
        { when: 'near', do: 'spin', target: 'missingPart' },
        { when: 'near', do: 'spin', target: 5 },
        { when: 'schedule', do: 'glow', target: 'all' }
      ]
    })})`);
    assert.equal(badTarget.ok, false);
    assert.ok(badTarget.errors.some(e => e.includes('no part is named "missingPart"')));
    assert.ok(badTarget.errors.some(e => e.includes('there is no part 5')));
    assert.ok(badTarget.errors.some(e => e.includes('needs "every"')));

    const soundDefault = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, name: 'Chime', kind: 'chimes',
      parts: [{ shape: 'cylinder', name: 'tube' }],
      behaviours: [{ when: 'near', do: 'sound', target: 'tube' }]
    })})`);
    assert.equal(soundDefault.ok, true);
    assert.equal(soundDefault.code.behaviours[0].sound, 'chime');
  });

  it('enforces particle cap, offLimits placement, and MAX_WORLD_UPGRADES cap', () => {
    const ctx = setup();
    const tooManyParticles = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, name: 'Particle Storm', kind: 'fountain',
      effects: [
        { type: 'fountain', rate: 150 },
        { type: 'fireflies', count: 60 }
      ]
    })})`);
    assert.equal(tooManyParticles.ok, false);
    assert.ok(tooManyParticles.errors.some(e => e.includes('particles is more than the limit')));

    runInCtx(ctx, 'offLimits = (x, z) => (x === 0 && z === 0 ? "town" : null);');
    const inTown = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, name: 'Town Sign', kind: 'sign',
      place: { x: 0, z: 0 },
      sign: { text: 'Welcome' }
    })})`);
    assert.equal(inTown.ok, false);
    assert.ok(inTown.errors.some(e => e.includes('off limits')));

    const state = getState(ctx);
    state.worldUpgrades = Array.from({ length: 24 }, (_, i) => ({ id: `u${i}`, name: `Existing ${i}` }));
    const overCap = runInCtx(ctx, `validateWorldUpgrade(${JSON.stringify({
      dsl: 1, name: 'TwentyFifth', kind: 'sign',
      sign: { text: 'Too many' }
    })})`);
    assert.equal(overCap.ok, false);
    assert.ok(overCap.errors.some(e => e.includes('already has 24 upgrades')));
    state.worldUpgrades = [];
    const allTemplatesOk = runInCtx(ctx, `UPGRADE_TEMPLATES.every(t => validateWorldUpgrade(t.build()).ok)`);
    assert.equal(allTemplatesOk, true);
  });

  it('upgradeSchemaCheck checks integers, ranges, enums, and nested arrays directly', () => {
    const ctx = setup();
    const errors = runInCtx(ctx, `(() => {
      const errs = [];
      upgradeSchemaCheck({ a: 1.5, b: 'nope', c: [10] }, {
        type: 'object',
        required: ['a', 'd'],
        props: {
          a: { type: 'integer', min: 1, max: 5 },
          b: { type: 'string', enum: ['yes', 'no'] },
          c: { type: 'array', minItems: 2, items: { type: 'number', max: 5 } },
          d: { type: 'string' }
        }
      }, 'root', errs);
      return errs;
    })()`);
    assert.ok(errors.some(e => e.includes('root.a: should be integer')));
    assert.ok(errors.some(e => e.includes('root.b:')));
    assert.ok(errors.some(e => e.includes('root.c: needs at least 2 items')));
    assert.ok(errors.some(e => e.includes('root.c[0]: 10 is above 5')));
    assert.ok(errors.some(e => e.includes('root.d: missing')));
  });
});

describe('upgrades: materials come through the Post Office before anything is built', () => {
  function setup() {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/upgrades.js']);
    runInCtx(ctx, 'var offLimits = () => null; var __freeJobs = []; doWhenFree = (fn, o) => { __freeJobs.push(o && o.key); };');
    runInCtx(ctx, 'var plainItem = typeof plainItem === "function" ? plainItem : (s => s);');
    const state = getState(ctx);
    state.belongings = []; state.toolInventory = []; state.toys = [];
    state.upgradePlans = [{
      id: 'upl-test', at: Date.now(), by: 'brain', template: null,
      code: { dsl: 1, name: 'Test Lamp', kind: 'light', place: { near: 'lake' } },
      mats: [{ ask: 'A solar LED lamp kit', re: 'solar (led )?lamp|led lamp kit' }]
    }];
    return ctx;
  }

  it('a plan whose materials have not arrived is not built and not scheduled', async () => {
    const ctx = setup();
    assert.equal(await runInCtx(ctx, `buildPlannedUpgrade('upl-test')`), 'needs-materials');
    assert.equal(runInCtx(ctx, 'upgradePlansTick()'), false);
    assert.equal(runInCtx(ctx, '__freeJobs.length'), 0);
    assert.equal(getState(ctx).upgradePlans.length, 1);
  });

  it('once the material is owned the plan is scheduled to be built', () => {
    const ctx = setup();
    getState(ctx).belongings.push({ name: 'A solar LED lamp kit', category: 'material' });
    assert.equal(runInCtx(ctx, 'upgradePlansTick()'), true);
    assert.deepEqual(Array.from(runInCtx(ctx, '__freeJobs')), ['upgrade-build:upl-test']);
  });

  it('a plan whose asks went unanswered for two days is dropped', () => {
    const ctx = setup();
    const pl = getState(ctx).upgradePlans[0];
    pl.at = pl.askedAt = Date.now() - 49 * 3600000;
    pl.asked = ['A solar LED lamp kit'];
    assert.equal(runInCtx(ctx, 'upgradePlansTick()'), false);
    assert.equal(getState(ctx).upgradePlans.length, 0);
  });

  it('a plan still waiting to ask (Requests inbox full) is not dropped after two days', () => {
    const ctx = setup();
    const state = getState(ctx);
    const pl = state.upgradePlans[0];
    pl.at = pl.askedAt = Date.now() - 49 * 3600000;
    pl.asked = [];
    state.requestsToUser = Array.from({ length: 6 }, (_, i) => ({ id: 'r' + i, requestedGear: 'Thing ' + i, fulfilled: false }));
    runInCtx(ctx, 'upgradePlansTick()');
    assert.equal(state.upgradePlans.length, 1);
  });

  it("an older save's plan asks only for what never reached the Requests list", () => {
    const ctx = setup();
    runInCtx(ctx, 'var plainItem = typeof plainItem === "function" ? plainItem : (s => s);');
    const state = getState(ctx);
    const pl = state.upgradePlans[0];
    delete pl.asked;
    pl.at = Date.now() - 10 * 3600000;
    pl.mats.push({ ask: 'A cast stone fountain basin', re: 'fountain basin' });
    // The lamp kit was asked for and turned down; the basin ask was dropped by the old addItemRequest
    state.requestsToUser = [{ id: 'r-old', requestedGear: 'A solar LED lamp kit', fulfilled: true, declined: true }];
    runInCtx(ctx, 'upgradePlansTick()');
    assert.deepEqual(Array.from(pl.asked), ['A solar LED lamp kit', 'A cast stone fountain basin']);
    assert.equal(state.requestsToUser.filter(r => r.requestedGear === 'A solar LED lamp kit').length, 1);
    assert.equal(state.requestsToUser.filter(r => r.requestedGear === 'A cast stone fountain basin').length, 1);
  });

  it('an ask held back (too many open requests) is sent later, once, and only then counts as asked', () => {
    const ctx = setup();
    runInCtx(ctx, 'var plainItem = typeof plainItem === "function" ? plainItem : (s => s);');
    const state = getState(ctx);
    state.upgradePlans[0].asked = [];
    state.requestsToUser = Array.from({ length: 6 }, (_, i) => ({ id: 'r' + i, requestedGear: 'Thing ' + i, fulfilled: false }));
    runInCtx(ctx, 'upgradePlansTick()');
    assert.deepEqual(Array.from(state.upgradePlans[0].asked), []);
    state.requestsToUser = [];
    runInCtx(ctx, 'upgradePlansTick(); upgradePlansTick();');
    assert.deepEqual(Array.from(state.upgradePlans[0].asked), ['A solar LED lamp kit']);
    assert.equal(state.requestsToUser.filter(r => r.requestedGear === 'A solar LED lamp kit').length, 1);
  });
});

