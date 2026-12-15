#!/usr/bin/env node
// Picks the test files a change affects, so only those run.
//   node scripts/select-tests.mjs --base origin/main     # files changed on this branch since it left main
//   node scripts/select-tests.mjs --files js/farm.js js/look.js
//   node scripts/select-tests.mjs --base origin/main --run   # and run them (npm ci first)
//   node scripts/select-tests.mjs --base origin/main --include-worktree --run   # also count uncommitted changes
//   node scripts/select-tests.mjs --all                # every test
// Prints one test file per line (nothing when no test is affected). --why also prints what touched each.
// A change to the test tooling, package.json or package-lock.json selects every test (FULL_RUN_FILES).
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { ROOT, selectTests, loadMap } from './test-deps.mjs';

const args = process.argv.slice(2);
const flag = n => args.includes(n);
const value = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };

let changed;
if (flag('--all')) {
  changed = ['package.json'];   // a full-run file: every test
} else if (flag('--files')) {
  changed = args.slice(args.indexOf('--files') + 1).filter(a => !a.startsWith('--'));
} else {
  const base = value('--base') || 'origin/main';
  const head = value('--head') || 'HEAD';
  // Three dots: only what this branch changed since it left base. No renames: old and new path both count.
  changed = execFileSync('git', ['diff', '--name-only', '--no-renames', `${base}...${head}`], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter(Boolean);
  if (flag('--include-worktree')) {
    changed.push(...execFileSync('git', ['diff', '--name-only', '--no-renames', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean));
    changed.push(...execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean));
  }
}
changed = [...new Set(changed.map(f => f.replace(/\\/g, '/')))];

const pick = selectTests(changed, loadMap());
const summary = value('--summary');
if (summary) {
  const lines = [`### Tests picked: ${pick.tests.length}${pick.all ? ' (all)' : ''}`, '', `Changed files: ${changed.length}`, ''];
  for (const t of pick.tests) lines.push(`- \`${t}\`: ${pick.reasons[t].slice(0, 4).join(', ')}${pick.reasons[t].length > 4 ? ', ...' : ''}`);
  if (!pick.tests.length) lines.push('No test reads any changed file, so no test needs to run.');
  fs.appendFileSync(summary, lines.join('\n') + '\n');
}
if (flag('--why')) {
  for (const t of pick.tests) console.log(`${t}  <-  ${pick.reasons[t].join(', ')}`);
} else if (!flag('--run')) {
  for (const t of pick.tests) console.log(t);
}
if (flag('--run')) {
  if (!pick.tests.length) { console.log('No test is affected by these changes.'); process.exit(0); }
  console.log(`Running ${pick.tests.length} test file(s)${pick.all ? ' (all)' : ''}.`);
  const r = spawnSync(process.execPath, ['--test', ...pick.tests], { cwd: ROOT, stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
