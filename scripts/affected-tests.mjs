#!/usr/bin/env node
// Runs only the tests that the changed code can affect (owner's rule, 2026-12-15).
//   node scripts/affected-tests.mjs [base]       run them (base defaults to origin/main)
//   node scripts/affected-tests.mjs --list [base] print them only
//   node scripts/affected-tests.mjs --list --files=js/look.js,js/agent.js   check a given set of files
// Changed files = committed changes since the merge base with `base`, plus staged, unstaged and untracked files.
// A test is picked when:
//   - the test file itself changed;
//   - it names a changed source file (e.g. 'look.js' or path.join(..., 'look.js'));
//   - it uses a top-level name (function/const/let/class) that a changed js/ game script declares (they share one global scope);
//   - it reads through the whole js folder (a guard over all scripts) and any js/ script changed;
//   - it reads through a whole other folder (scripts/, desktop/, tools/, tests/) and anything in that one changed: a script that set the graphics level by itself was
//     seen by no round, 2026-12-31;
//   - a changed js/ script puts a machine in the Workshop (registerWorkshopMachine) and it asks what stands there: a post moved in one file stood across the
//     pallet truck's way, which only tests/line-floor1 knew, 2026-12-29;
//   - it reads a whole folder of models and a model in that folder changed, or the script in tools/blender/ that makes it (BUG-555);
//   - it is tests/bundle-load.test.js or tests/guard-names.test.js and any js/ script or index.html changed (the whole bundle must still load, every name in it exist);
//   - tests/harness.js, tests/bundle-sandbox.js, package.json or package-lock.json changed (then every test runs).
// The full suite (`npm test`) still runs once before anything merges to main.
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const listOnly = args.includes('--list');
const base = args.find(a => !a.startsWith('--')) || 'origin/main';
const sh = cmd => { try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return ''; } };

const filesArg = args.find(a => a.startsWith('--files='));
const mergeBase = filesArg ? 'given' : sh(`git merge-base HEAD ${base}`).trim();
const changed = new Set((filesArg ? filesArg.slice(8).split(',') : [
  ...(mergeBase ? sh(`git diff --name-only ${mergeBase} HEAD`) : '').split('\n'),
  ...sh('git diff --name-only HEAD').split('\n'),
  ...sh('git ls-files --others --exclude-standard').split('\n')
]).map(s => s.trim()).filter(Boolean));

const tests = fs.readdirSync(path.join(ROOT, 'tests')).filter(f => f.endsWith('.test.js')).map(f => 'tests/' + f);
const runAll = ['tests/harness.js', 'tests/bundle-sandbox.js', 'package.json', 'package-lock.json'].some(f => changed.has(f));

const html = fs.existsSync(path.join(ROOT, 'index.html')) ? fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') : '';
// (written "./js/..." there: without the ./ none was ever found, and bundle-load and guard-names were never picked, 2026-12-28). The LA scripts are in js/laloader.js
const loader = fs.existsSync(path.join(ROOT, 'js/laloader.js')) ? fs.readFileSync(path.join(ROOT, 'js/laloader.js'), 'utf8') : '';
const bundleScripts = new Set([...html.matchAll(/<script[^>]+src="(?:\.\/)?(js\/[^"?]+\.js)/g), ...((/LA_FILES = \[([\s\S]*?)\]/.exec(loader) || [])[1] || '').matchAll(/'(?:\.\/)?(js\/[^']+)'/g)].map(m => m[1]));

// Top-level names a source file declares (column-0 declarations only, so locals are ignored).
function declaredNames(file) {
  let src = '';
  try { src = fs.readFileSync(path.join(ROOT, file), 'utf8'); } catch (e) { return []; }
  const names = new Set();
  for (const m of src.matchAll(/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  return [...names].filter(n => n.length > 3);
}

const srcChanged = [...changed].filter(f => /\.(js|mjs|cjs)$/.test(f) && !f.startsWith('tests/'));
// Only js/ game scripts share one global scope, so only their names can reach a test without the test naming the file.
const namesByFile = new Map(srcChanged.filter(f => f.startsWith('js/')).map(f => [f, declaredNames(f)]));
const anyJsChange = srcChanged.some(f => f.startsWith('js/'));
const anyBundleChange = srcChanged.some(f => bundleScripts.has(f)) || changed.has('index.html');

const putsMachine = srcChanged.some(f => f.startsWith('js/') && fs.existsSync(path.join(ROOT, f)) && /registerWorkshopMachine\(/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));

// A model's Blender script counts as the model it makes; a script that makes none of its own (vkit.py, look.py) as its whole folder.
const models = new Set(), modelDirs = new Set();
for (const f of changed) {
  const m = /^tools\/blender\/(.+)\.py$/.exec(f), made = m && `assets/models/${m[1]}.glb`;
  if (made && fs.existsSync(path.join(ROOT, made))) models.add(made);
  if (/^assets\/models\/.+\.glb$/.test(f) || made) modelDirs.add(path.dirname(made || f).split('/').pop());
}

const picked = new Map();
for (const t of tests) {
  if (runAll) { picked.set(t, 'harness/deps changed'); continue; }
  if (changed.has(t)) { picked.set(t, 'test changed'); continue; }
  if (/^tests\/(bundle-load|guard-names)\.test\.js$/.test(t) && (anyBundleChange || anyJsChange)) { picked.set(t, 'bundle changed'); continue; }
  const text = fs.readFileSync(path.join(ROOT, t), 'utf8');
  if (anyJsChange && /readdirSync\(/.test(text) && /['"`]js['"`]/.test(text)) { picked.set(t, 'reads all of js/'); continue; }
  const folder = /readdirSync\(/.test(text) && ['scripts', 'desktop', 'tools', 'tests'].find(d => [...changed].some(c => c.startsWith(d + '/')) && new RegExp(`['"\`/]${d}['"\`/]`).test(text));
  if (folder) { picked.set(t, `reads all of ${folder}/`); continue; }
  if (putsMachine && /workshopMachinesOn|WORKSHOP_MACHINES|machineStand/.test(text)) { picked.set(t, 'what stands in the Workshop'); continue; }
  const ids = new Set(text.match(/[A-Za-z_$][\w$]*/g) || []);
  const whole = /readdirSync\(/.test(text) && /\.glb/.test(text) && [...modelDirs].find(d => new RegExp(`['"\`/]${d}['"\`/]`).test(text));
  if (whole) { picked.set(t, `reads all of ${whole}/`); continue; }
  for (const f of new Set([...changed, ...models])) {
    const baseName = path.basename(f), dir = path.dirname(f);
    // The path itself, or path.join(..., 'dir', 'name') style: the name plus its folder in quotes (root files need only the name).
    const namesFile = text.includes(f) || (text.includes(baseName) && (dir === '.' || new RegExp(`['"\`]${dir.split('/').pop()}['"\`/]`).test(text)));
    if (/\.(js|mjs|cjs|html|json|glb|css)$/.test(baseName) && namesFile) { picked.set(t, `names ${f}`); break; }
    const hit = (namesByFile.get(f) || []).find(n => ids.has(n));
    if (hit) { picked.set(t, `uses ${hit} from ${f}`); break; }
  }
}

console.log(`changed: ${changed.size} file(s) vs ${base}${mergeBase ? '' : ' (no merge base found)'}; tests picked: ${picked.size}/${tests.length}`);
for (const [t, why] of picked) console.log(`  ${t}  <- ${why}`);
if (listOnly || picked.size === 0) process.exit(0);
const r = spawnSync(process.execPath, ['--test', '--test-reporter=dot', ...picked.keys()], { cwd: ROOT, stdio: 'inherit' });
console.log(r.status === 0 ? `affected tests: ${picked.size} file(s) passed` : 'affected tests: FAILED');
process.exit(r.status == null ? 1 : r.status);
