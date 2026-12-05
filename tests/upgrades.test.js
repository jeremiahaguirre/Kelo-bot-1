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
