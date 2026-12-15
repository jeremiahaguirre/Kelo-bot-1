#!/usr/bin/env node
// Builds tests/test-map.json: for each test file, the repository files it reads when it runs.
// The test picker (scripts/select-tests.mjs) runs a test only when one of those files changes.
//   node scripts/test-map.mjs                      # run every test with the tracer, rewrite the map (npm ci first)
//   node scripts/test-map.mjs tests/farm2.test.js  # run some tests, update only their entries
//   node scripts/test-map.mjs --check <traceDir>   # after a traced run: fail if a test read a file its entry lacks
//   node scripts/test-map.mjs --check <traceDir> --write   # same, and add what was missing to the map
// Run it again after you change what a test loads; CI fails with the exact command when the map is behind.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, MAP_FILE, listTests, loadMap, depsFor, touches } from './test-deps.mjs';

const TRACER = path.join(ROOT, 'scripts', 'test-trace.cjs');
const args = process.argv.slice(2);

function readTraces(dir) {
  const byTest = {};
  if (!fs.existsSync(dir)) return byTest;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    (byTest[j.test] ??= new Set());
    for (const r of j.reads) if (r !== j.test) byTest[j.test].add(r);
  }
  return byTest;
}

function writeMap(map) {
  const tests = {};
  for (const t of Object.keys(map.tests).sort()) if (fs.existsSync(path.join(ROOT, t))) tests[t] = [...new Set(map.tests[t])].sort();
  const out = {
    about: 'Files each test reads when it runs (made by scripts/test-map.mjs). scripts/select-tests.mjs runs a test only when one of them changes. A path ending in / is a folder the test lists.',
    tests
  };
  fs.writeFileSync(path.join(ROOT, MAP_FILE), JSON.stringify(out, null, 1) + '\n');
}

if (args[0] === '--check') {
  const dir = args[1];
  const map = loadMap();
  const traces = readTraces(dir);
  const missing = {};
  for (const [t, reads] of Object.entries(traces)) {
    const deps = depsFor(t, map);
    const lack = [...reads].filter(r => !touches(deps, r) && !(r.endsWith('/') && deps.has(r)));
    if (lack.length) missing[t] = lack;
  }
  const newTests = Object.keys(traces).filter(t => !map.tests[t]);
  if (args.includes('--write') && newTests.length) {
    for (const t of newTests) map.tests[t] = [...traces[t]];
    writeMap(map);
    console.log(`Added ${newTests.length} test file(s) that were not in ${MAP_FILE}.`);
  }
  if (!Object.keys(missing).length) {
    console.log(`Test map is up to date for the ${Object.keys(traces).length} test file(s) that ran.`);
    process.exit(0);
  }
  console.log('These tests read files that tests/test-map.json does not list, so a change to those files would skip them:');
  for (const [t, lack] of Object.entries(missing)) console.log(`  ${t}: ${lack.join(', ')}`);
  if (args.includes('--write')) {
    for (const [t, lack] of Object.entries(missing)) map.tests[t] = [...(map.tests[t] || []), ...lack];
    writeMap(map);
    console.log(`Added them to ${MAP_FILE}.`);
  } else {
    console.log(`Fix: run  node scripts/test-map.mjs ${Object.keys(missing).join(' ')}  and commit ${MAP_FILE}.`);
  }
  process.exit(1);
}

// Run each chosen test file in its own process with the tracer, a few at a time.
const chosen = args.length ? args : listTests();
const traceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-trace-'));
const jobs = Math.max(1, Math.min(chosen.length, (os.availableParallelism?.() || os.cpus().length)));
const status = {};
let next = 0;
await Promise.all(Array.from({ length: jobs }, async () => {
  while (next < chosen.length) {
    const t = chosen[next++];
    status[t] = await new Promise(res => {
      const p = spawn(process.execPath, ['--test', t], {
        cwd: ROOT, stdio: 'ignore',
        env: { ...process.env, KELO_TEST_TRACE_DIR: traceDir, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --require ${JSON.stringify(TRACER)}`.trim() }
      });
      p.on('exit', code => res(code));
    });
    process.stdout.write(`${status[t] === 0 ? 'ok  ' : 'FAIL'} ${t}\n`);
  }
}));

const traces = readTraces(traceDir);
const map = loadMap();
const failed = [];
for (const t of chosen) {
  const reads = [...(traces[t] || [])];
  if (status[t] === 0) map.tests[t] = reads;
  else { failed.push(t); map.tests[t] = [...(map.tests[t] || []), ...reads]; }   // a failed run may stop early: keep the old entry too
}
if (!args.length) for (const t of Object.keys(map.tests)) if (!chosen.includes(t)) delete map.tests[t];
writeMap(map);
fs.rmSync(traceDir, { recursive: true, force: true });
console.log(`Wrote ${MAP_FILE} for ${chosen.length} test file(s).`);
if (failed.length) {
  console.log(`These failed, so their entries may be short (old entries kept): ${failed.join(', ')}`);
  process.exit(1);
}
