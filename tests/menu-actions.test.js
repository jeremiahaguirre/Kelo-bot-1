'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('in-game GitHub enables Push only when a repository exists', () => {
  const { ctx, run } = loadBundle();
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, ctx.document.createElement('div'));
    return elements.get(id);
  };
  ctx.document.getElementById = get;
  get('githubContribGrid').children = [];
  run('state.githubRepos = []; renderGitHubTab()');
  assert.equal(get('btnForceCoding').disabled, true);
  assert.equal(get('githubEmpty').hidden, false);

  run('state.githubRepos.push({ name: "orchard", lang: "Go", stars: 0, desc: "a garden", updated: "today", commitMsg: "start" }); renderGitHubTab()');
  assert.equal(get('btnForceCoding').disabled, false);
  assert.equal(get('githubEmpty').hidden, true);
  assert.match(get('githubReposList').innerHTML, /<button [^>]*data-repo-idx="0"/);

  run('state.githubRepos = []; renderGitHubTab()');
  assert.equal(get('btnForceCoding').disabled, true);
  assert.equal(get('githubReposList').innerHTML, '');
});
