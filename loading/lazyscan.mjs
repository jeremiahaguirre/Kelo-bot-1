// For each game script in index.html: what runs when it loads (beyond declarations), and which of its
// top-level names other scripts use without a typeof guard. A file is a lazy-chunk candidate when it
// runs nothing at load except plain value initialisers, and every outside use of its names is guarded
// or inside a function that only runs on demand (that last part needs a human look).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const ROOT = process.argv[2];
const require = createRequire(join(ROOT, 'package.json'));
const acorn = require('acorn');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="\.\/(js\/[^"]+\.js)"><\/script>/g)].map(m => m[1]).filter(f => !f.includes('vendor'));
const info = new Map();
for (const f of files) {
  const code = readFileSync(join(ROOT, f), 'utf8');
  let ast; try { ast = acorn.parse(code, { ecmaVersion: 2022, sourceType: 'script' }); } catch (e) { info.set(f, { err: e.message }); continue; }
  const names = new Set(), effects = [];
  for (const st of ast.body) {
    if (st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') { names.add(st.id.name); continue; }
    if (st.type === 'VariableDeclaration') {
      for (const d of st.declarations) {
        if (d.id.type === 'Identifier') names.add(d.id.name);
        const init = d.init;
        // plain values: literals, objects/arrays of literals, arrow/function expressions, new Map/Set
        const src = init ? code.slice(init.start, init.end) : '';
        const plain = !init || /^(Literal|ArrowFunctionExpression|FunctionExpression|TemplateLiteral)$/.test(init.type)
          || ((init.type === 'ObjectExpression' || init.type === 'ArrayExpression') && !/\(/.test(src.replace(/=>|function\s*\(/g, '')))
          || (init.type === 'NewExpression' && /^(Map|Set|WeakMap|WeakSet|Array)$/.test(init.callee.name || ''));
        if (!plain) effects.push(`init ${d.id.name || '?'}: ${src.slice(0, 70).replace(/\s+/g, ' ')}`);
      }
      continue;
    }
    if (st.type === 'EmptyStatement') continue;
    effects.push(`${st.type}: ${code.slice(st.start, Math.min(st.end, st.start + 90)).replace(/\s+/g, ' ')}`);
  }
  info.set(f, { code, names, effects, size: code.length });
}
// outside uses (rough: word match; guarded = "typeof NAME" appears on the same line)
const out = [];
for (const [f, I] of info) {
  if (I.err) { out.push({ f, err: I.err }); continue; }
  const uses = [];
  for (const nm of I.names) {
    if (nm.length < 4) continue;
    const re = new RegExp(`\\b${nm.replace(/\$/g, '\\$')}\\b`);
    for (const [g, J] of info) {
      if (g === f || J.err) continue;
      const lines = J.code.split('\n');
      let n = 0, unguarded = 0;
      lines.forEach(l => { if (re.test(l)) { n++; if (!new RegExp(`typeof\\s+${nm.replace(/\$/g, '\\$')}\\b`).test(l)) unguarded++; } });
      if (unguarded) uses.push(`${nm}<-${g.replace('js/', '')}(${unguarded})`);
    }
  }
  out.push({ f, kB: Math.round(I.size / 1024), effects: I.effects.length, effectList: I.effects.slice(0, 4), unguardedUses: uses.length, uses: uses.slice(0, 6) });
}
console.log(JSON.stringify(out));
