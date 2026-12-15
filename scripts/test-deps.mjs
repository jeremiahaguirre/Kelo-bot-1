// Which repository files each test file depends on (shared by select-tests.mjs and test-map.mjs).
// A test depends on: the files it read during its last traced run (tests/test-map.json, made by
// scripts/test-map.mjs with scripts/test-trace.cjs), plus the repository paths written in its source
// (a safety net for reads the trace missed, such as a test that stopped early).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MAP_FILE = 'tests/test-map.json';

// A change to any of these runs every test: the test tooling itself, the installed packages
// (three.js and the rest come from package-lock.json) and the workflow that runs the tests.
export const FULL_RUN_FILES = [
  'package.json',
  'package-lock.json',
  '.github/workflows/tests.yml',
  'scripts/test-deps.mjs',
  'scripts/test-trace.cjs',
  'scripts/test-map.mjs',
  'scripts/select-tests.mjs',
  MAP_FILE
];

export function listTests() {
  return fs.readdirSync(path.join(ROOT, 'tests'))
    .filter(f => f.endsWith('.test.js'))
    .map(f => 'tests/' + f)
    .sort();
}

export function loadMap() {
  const p = path.join(ROOT, MAP_FILE);
  if (!fs.existsSync(p)) return { tests: {} };
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

const TOP = 'js|desktop|scripts|assets|css|brain|tools|docs|android|ios|resources|tests';
const LITERAL = new RegExp(String.raw`['"\`]\.?\/?((?:${TOP})\/[^'"\`$\s]*|index\.html|shop\.html|privacy\.html|package\.json|capacitor\.config\.json|content-manifest\.json)['"\`]`, 'g');
const JOINED = /path\.(?:join|resolve)\(([^)]*)\)/g;

// Repository paths named in a test's source. A path that ends in "/" is a folder: any change under it counts.
export function staticReads(test) {
  const src = fs.readFileSync(path.join(ROOT, test), 'utf8');
  const out = new Set();
  const add = p => {
    p = p.replace(/^\.\//, '');
    if (fs.existsSync(path.join(ROOT, p))) {
      out.add(fs.statSync(path.join(ROOT, p)).isDirectory() ? p.replace(/\/?$/, '/') : p);
    }
  };
  for (const m of src.matchAll(LITERAL)) add(m[1]);
  // path.join(__dirname, '..', 'js', 'scene.js') and path.join(ROOT, 'js', 'x.js')
  // (only when every other argument is a quoted string: a built name is left to the trace)
  for (const m of src.matchAll(JOINED)) {
    const args = m[1].split(',').map(a => a.trim()).filter(a => a && a !== '__dirname' && a !== 'ROOT');
    if (!args.length || !args.every(a => /^(['"])[^'"]*\1$/.test(a))) continue;
    const parts = args.map(a => a.slice(1, -1)).filter(s => s !== '..' && s !== '.');
    if (parts.length) add(parts.join('/'));
  }
  // Built names such as `js/${f}.js` for f in ['lamap', 'lacity']: every quoted word that names a js file
  if (/js\/\$\{/.test(src)) {
    for (const m of src.matchAll(/'([A-Za-z0-9_-]+)'/g)) add('js/' + m[1] + '.js');
  }
  for (const m of src.matchAll(/require\('(\.\/[^']+)'\)/g)) {
    const r = path.posix.normalize('tests/' + m[1].slice(2));
    add(r.endsWith('.js') ? r : r + '.js');
  }
  return [...out].sort();
}

// Dependencies a trace cannot see. site-smoke checks the built site (_site/), so it depends on
// everything the site build reads; the workflow runs npm run build:site before it.
export const EXTRA_DEPS = {
  'tests/site-smoke.test.js': ['index.html', 'shop.html', 'privacy.html', 'js/', 'css/', 'assets/', 'brain/', 'scripts/build-site.mjs', 'scripts/build-lib.mjs', 'scripts/sw-template.js', 'scripts/shims/']
};

export function depsFor(test, map = loadMap()) {
  return new Set([test, ...(map.tests[test] || []), ...staticReads(test), ...(EXTRA_DEPS[test] || [])]);
}

export function touches(deps, file) {
  for (const d of deps) {
    if (d === file) return true;
    if (d.endsWith('/') && file.startsWith(d)) return true;
  }
  return false;
}

// Tests the bundle sandbox or the harness pull in reach these files too; a change to a required helper
// (tests/harness.js, tests/bundle-sandbox.js) is in the deps of every test that requires it.
export function selectTests(changed, map = loadMap()) {
  const tests = listTests();
  const full = changed.filter(f => FULL_RUN_FILES.includes(f));
  if (full.length) return { all: true, tests, reasons: Object.fromEntries(tests.map(t => [t, full])) };
  const reasons = {};
  for (const t of tests) {
    const deps = depsFor(t, map);
    const hit = changed.filter(f => touches(deps, f));
    if (!map.tests[t]) hit.push('(new test, not in the map yet)');
    if (hit.length) reasons[t] = hit;
  }
  return { all: false, tests: Object.keys(reasons), reasons };
}
