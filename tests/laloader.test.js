'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/laloader.js with a fake page: each script "loads" by defining what its real file would, and one file
// (lacity.js) fails the first time. A retry must load the files still missing (and nothing twice), and
// the loader must not count LA as ready while one is missing, even though lastore.js and latrip.js are in.
function makeLoader() {
  const loads = {};
  let failCity = true;
  const ctx = {
    console, setTimeout, Promise, Error, Set,
    window: { addEventListener() {} },
    document: {
      readyState: 'complete',
      querySelector: () => null,
      getElementById: () => null,
      addEventListener() {},
      createElement: () => ({}),
      body: {
        appendChild(s) {
          const name = String(s.src).split('/').pop();
          setTimeout(() => {
            if (name === 'lacity.js' && failCity) { failCity = false; s.onerror(); return; }
            loads[name] = (loads[name] || 0) + 1;
            if (name === 'lastore.js') ctx.renderLaStorePanel = () => {};
            if (name === 'latrip.js') ctx.laState = () => ({});
            if (name === 'laclip.js') ctx.laClipOpen = () => {};
            s.onload();
          }, 0);
        }
      }
    }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'laloader.js'), 'utf8') + '\nthis.ensureLaLoaded = ensureLaLoaded; this.getErr = () => laLoadError;', ctx);
  return { ctx, loads };
}

describe('laloader: a failed file is retried, LA is never "ready" half-loaded', () => {
  it('fails on lacity.js, says why, and a retry loads only what is missing', async () => {
    const { ctx, loads } = makeLoader();
    await assert.rejects(() => ctx.ensureLaLoaded());
    assert.match(String(ctx.getErr()), /lacity\.js/);
    assert.equal(typeof ctx.laState, 'function');      // lastore.js and latrip.js are in...
    assert.equal(loads['laclip.js'], undefined);       // ...but the files after lacity.js are not
    await ctx.ensureLaLoaded();                         // the retry
    assert.equal(ctx.getErr(), null);
    assert.equal(loads['lacity.js'], 1);
    assert.equal(loads['laclip.js'], 1);
    assert.equal(loads['lalook.js'], 1, 'the last file loads once');
    assert.equal(loads['lastore.js'], 1, 'a file that loaded is not run twice');
    assert.equal(loads['latrip.js'], 1);
  });
});
