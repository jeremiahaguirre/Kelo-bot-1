'use strict';
// Records which repository files a test file reads, so each test can run only when those files change.
// Loaded into every test process with NODE_OPTIONS="--require <repo>/scripts/test-trace.cjs" and
// KELO_TEST_TRACE_DIR=<folder>. Writes one JSON file per test file: { test, reads: [...repo paths] }.
// Directory listings are recorded with a trailing "/" (any file added or removed there counts).
const fs = require('node:fs');
const path = require('node:path');

const OUT = process.env.KELO_TEST_TRACE_DIR;
const ROOT = path.resolve(__dirname, '..');
const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
const rel = p => path.relative(ROOT, p).split(path.sep).join('/');

if (OUT && entry.startsWith(path.join(ROOT, 'tests') + path.sep) && entry.endsWith('.test.js')) {
  const reads = new Set();
  const note = (p, isDir) => {
    try {
      if (typeof p !== 'string' && !(p instanceof URL) && !Buffer.isBuffer(p)) return;
      const abs = path.resolve(String(p instanceof URL ? p.pathname : p));
      const r = rel(abs);
      if (!r || r.startsWith('..') || /^(node_modules|\.git|_site|www|dist)(\/|$)/.test(r)) return;   // build output is not source
      reads.add(isDir ? r.replace(/\/?$/, '/') : r);
    } catch { /* never break a test */ }
  };
  const wrap = (obj, name, isDir) => {
    const orig = obj[name];
    if (typeof orig !== 'function') return;
    obj[name] = function (p, ...rest) { note(p, isDir); return orig.call(this, p, ...rest); };
  };
  for (const n of ['readFileSync', 'readFile', 'openSync', 'open', 'createReadStream']) wrap(fs, n, false);
  for (const n of ['readdirSync', 'readdir', 'opendirSync']) wrap(fs, n, true);
  for (const n of ['readFile', 'open']) wrap(fs.promises, n, false);
  wrap(fs.promises, 'readdir', true);
  // require() of repository files (CommonJS loader) and the test file itself
  const Module = require('node:module');
  const origLoad = Module._load;
  Module._load = function (request, parent, ...rest) {
    try { if (!Module.isBuiltin(request)) note(Module._resolveFilename(request, parent), false); } catch { /* missing */ }
    return origLoad.call(this, request, parent, ...rest);
  };
  note(entry, false);
  process.on('exit', () => {
    try {
      fs.mkdirSync(OUT, { recursive: true });
      const file = path.join(OUT, rel(entry).replace(/[\/]/g, '__') + '.' + process.pid + '.json');
      fs.writeFileSync(file, JSON.stringify({ test: rel(entry), reads: [...reads].sort() }));
    } catch { /* ignore */ }
  });
}
