'use strict';
// Regression checks for the standards fixes on fix/std-critical (review of main after 5829d08).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');

describe('standards: saves, wallet, API keys, CSP', () => {
  it('declares lazily-created fields on state so reloads keep them', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    for (const k of ['buildQueue', 'consolidatedFacts', 'entityMemory', 'scrapbook', 'serviceParts', 'wallet']) {
      assert.ok(runInCtx(ctx, `Object.prototype.hasOwnProperty.call(state, ${JSON.stringify(k)})`), `state.${k} must be declared`);
    }
  });

  it('save export never includes API keys', () => {
    require('../js/longterm-data.js');
    const api = globalThis.keloLongTermApi;
    const data = { kelo1_gemini_api_key: 'g', kelo1_anthropic_api_key: 'a', kelo1_brain: '{}', kelo_bond_v1: '{}' };
    const keys = Object.keys(data);
    const storage = { length: keys.length, key: i => keys[i], getItem: k => data[k] };
    const dump = api.exportAllSaveData(storage);
    assert.deepEqual(Object.keys(dump.keys).sort(), ['kelo1_brain', 'kelo_bond_v1']);
  });

  it('side games work on a shadow and never replace the wallet object', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `state.wallet = { v: 2, balance: 250, ledger: [], seen: {}, migrated: 0 }; state.health = 40;`);
    const src = fs.readFileSync(path.join(ROOT, 'js/polish.js'), 'utf8');
    const helpers = src.slice(0, src.indexOf('(function initKeloPolish()'));
    runInCtx(ctx, helpers);
    const out = runInCtx(ctx, `(() => {
      const s = keloSideGameState();
      const before = s.wallet;
      s.wallet = before + 65; s.health = 55;
      keloSideGameSettle(s);
      return { before, type: typeof state.wallet, balance: state.wallet.balance, health: state.health, amount: keloWalletAmount() };
    })()`);
    assert.equal(out.before, 250);
    assert.equal(out.type, 'object');
    assert.equal(out.balance, 250);
    assert.equal(out.amount, 250);
    assert.equal(out.health, 55);
  });

  it('built CSP keeps cdn.jsdelivr.net for the Claude SDK import', () => {
    const src = fs.readFileSync(path.join(ROOT, 'scripts/build-site.mjs'), 'utf8');
    assert.match(src, /"script-src 'self' file: https:\/\/cdn\.jsdelivr\.net;"/);
    assert.match(fs.readFileSync(path.join(ROOT, 'js/agent.js'), 'utf8'), /https:\/\/cdn\.jsdelivr\.net\/npm\/@anthropic-ai\/sdk/);
  });
});
