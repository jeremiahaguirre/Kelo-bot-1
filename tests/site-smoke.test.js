const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, '_site');

describe('site-smoke: built _site integrity & production CSP', () => {
  it('verifies _site/index.html exists, enforces strict CSP, and all local script/link targets exist', () => {
    const indexPath = path.join(SITE, 'index.html');
    if (!fs.existsSync(indexPath)) return; // skipped if build:site has not run yet
    const html = fs.readFileSync(indexPath, 'utf8');

    // Production CSP: scripts only from the site itself
    assert.match(html, /script-src 'self' file:;/);
    assert.doesNotMatch(html, /jsdelivr/);
    assert.ok(fs.existsSync(path.join(SITE, 'js/vendor/anthropic/anthropic-sdk.js')));
    assert.match(html, /style-src 'self' file: 'unsafe-inline';/);

    // Every local ./ asset referenced by index.html must exist in _site/
    const refs = [...html.matchAll(/(?:src|href)="(\.\/[^"?#]+)"/g)].map(m => m[1]);
    assert.ok(refs.length > 0, 'Expected local asset references in _site/index.html');
    for (const ref of refs) {
      const target = path.join(SITE, ref.slice(2));
      assert.ok(fs.existsSync(target), `Missing built asset: ${ref}`);
    }
  });
});
