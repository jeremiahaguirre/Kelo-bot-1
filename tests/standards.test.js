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
    for (const k of ['buildQueue', 'consolidatedFacts', 'entityMemory', 'scrapbook', 'serviceParts', 'wallet', 'makerCastings', 'foodOrders']) {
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

  it('side games work on a shadow; earnings and spending reach the wallet as ledger entries', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `state.wallet = { v: 2, balance: 250, ledger: [], seen: {}, migrated: 0 }; state.health = 40;`);
    const src = fs.readFileSync(path.join(ROOT, 'js/polish.js'), 'utf8');
    const helpers = src.slice(0, src.indexOf('(function initKeloPolish()'));
    runInCtx(ctx, helpers);
    const out = runInCtx(ctx, `(() => {
      const s = keloSideGameState();
      const before = s.wallet;
      s.wallet = before + 65; s.health = 55;
      keloSideGameSettle(s, 'Shipped crafts to LA (+$65)');
      const afterEarn = state.wallet.balance;
      const s2 = keloSideGameState();
      s2.wallet -= 40;
      keloSideGameSettle(s2, 'Tool upgrade');
      return { before, type: typeof state.wallet, afterEarn, balance: state.wallet.balance, health: state.health,
        ledger: JSON.stringify(state.wallet.ledger.map(e => [e.amount, e.source, e.note])) };
    })()`);
    assert.equal(out.before, 250);
    assert.equal(out.type, 'object');
    assert.equal(out.afterEarn, 315);
    assert.equal(out.balance, 275);
    assert.equal(out.health, 55);
    assert.deepEqual(JSON.parse(out.ledger), [[-40, 'life', 'Tool upgrade'], [65, 'life', 'Shipped crafts to LA (+$65)']]);
  });

  it('the Claude SDK ships with the game: the pinned version, its licences, no CDN in the page or its CSP', () => {
    const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
    const want = JSON.parse(read('package.json')).devDependencies['@anthropic-ai/sdk'];
    assert.ok(read('js/vendor/anthropic/anthropic-sdk.js').startsWith(`/* @anthropic-ai/sdk ${want} `), 'run npm run vendor:anthropic');
    assert.match(read('js/vendor/anthropic/LICENSES.txt'), new RegExp(`@anthropic-ai/sdk ${want.replace(/\./g, '\\.')} `));
    for (const f of ['js/agent.js', 'index.html', 'scripts/build-site.mjs', 'scripts/build-web.mjs']) assert.doesNotMatch(read(f), /jsdelivr/, f);
  });
});
