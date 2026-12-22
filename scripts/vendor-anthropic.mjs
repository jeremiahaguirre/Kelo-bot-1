// Builds js/vendor/anthropic/anthropic-sdk.js: the official Anthropic SDK as ONE classic script that sets
// window.KeloAnthropicSDK (js/agent.js loads it the first time he thinks with Claude), and LICENSES.txt with
// the licence of every package in it. The version is the one in package.json (devDependencies).
//
// Usage: npm install && npm run vendor:anthropic
//
// A classic script and not a module: pages opened from file:// (the Windows app, a plain copy) can't count on
// loading local modules. The output is committed: the site, the Windows app and the phone apps load it as a file.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'js', 'vendor', 'anthropic');
const NAME = '@anthropic-ai/sdk';
const readPkg = dir => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
const want = readPkg(ROOT).devDependencies[NAME], have = readPkg(join(ROOT, 'node_modules', NAME)).version;
if (want !== have) throw new Error(`package.json wants ${NAME} ${want} but ${have} is installed: run npm install`);

const res = await build({
  stdin: { contents: `export { default as Anthropic } from '${NAME}';`, resolveDir: ROOT },
  bundle: true, format: 'iife', globalName: 'KeloAnthropicSDK', platform: 'browser', target: 'es2022',
  minify: true, legalComments: 'none', write: false, metafile: true, absWorkingDir: ROOT,
  banner: { js: `/* ${NAME} ${have} (licences: LICENSES.txt). Built by scripts/vendor-anthropic.mjs. Do not edit. */` }
});
const code = res.outputFiles[0].text;
if (/\beval\s*\(|new Function\s*\(|\bimport\s*\(/.test(code.replace("import('node:buffer').File", '')))   // (that one is text in an error message)
  throw new Error('the bundle uses eval, new Function or import(), which the CSP forbids');

const used = [...new Set(Object.keys(res.metafile.inputs).map(f => (f.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//) || [])[1]).filter(Boolean))].sort();
const licences = used.map(dir => {
  const pkg = readPkg(join(ROOT, dir)), file = readdirSync(join(ROOT, dir)).find(f => /^licen[cs]e/i.test(f));
  if (!file) throw new Error(`${dir} has no licence file`);
  return `${pkg.name} ${pkg.version} (${pkg.license})\n\n${readFileSync(join(ROOT, dir, file), 'utf8').trim()}\n`;
});
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'anthropic-sdk.js'), code);
writeFileSync(join(OUT, 'LICENSES.txt'), licences.join(`\n${'-'.repeat(78)}\n\n`));
console.log(`[vendor:anthropic] ${relative(ROOT, OUT)}: ${NAME} ${have}, ${(code.length / 1024).toFixed(0)} KB, packages: ${used.map(d => d.replace(/^.*node_modules\//, '')).join(', ')}`);
