'use strict';
// A guard like `typeof goToBed === 'function'` around a name that exists nowhere is never true: the
// feature behind it silently does nothing (BUG-39, the cause of BUG-16, 19 to 22, 31, 32 and 37).
// This reads every game script, works out what each guarded name refers to, and fails on a name that
// is not in scope there, not a top-level name of any script the game loads, not put on window, and
// not something the browser provides.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');

const ROOT = path.resolve(__dirname, '..');

// Known dead guards in files other machines own, each with its bug number. Take a line out when that
// bug is fixed: the test also fails on an entry that is no longer needed.
const KNOWN = {
  worldHour: 'BUG-20 (js/vehicles.js)',
  playSfx: 'BUG-31 (js/lashops.js)',
  wsCycleStartedNote: 'BUG-37 (js/machines.js)',
  isToolItem: 'BUG-37 (js/shopkeeping.js)',
  scatterApplyLevel: 'BUG-37 (js/look.js)',
  renderLaStore: 'BUG-37 (js/laloader.js)',
  hasAIKey: 'found by this test 2026-12-21, no number yet: the function is hasLLMKey (js/agent.js, js/memory.js)',
  setWeather: 'found by this test 2026-12-21, no number yet: no function starts the rain (js/wishfeatures.js rainHook)',
  // not bugs: these functions come with other branches
  addWalkSurface: 'js/workshopbuilding.js, js/workshopnorth.js',
  rowboatOarPose: 'js/vehicles.js'
};

// What the browser and the two scripts in <head> provide
const BROWSER = new Set(('AbortController AbortSignal DOMParser ResizeObserver SpeechSynthesisUtterance THREE '
  + 'cancelAnimationFrame console createImageBitmap document globalThis localStorage navigator performance '
  + 'requestAnimationFrame requestIdleCallback setInterval tailwind undefined window').split(' '));
const NODE_ONLY = new Set(['module']);   // `typeof module`: the same file also loads in Node (tests, build)
const WINDOW = new Set(['window', 'globalThis', 'self']);

function patternNames(p, out = []) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach(q => patternNames(q.type === 'RestElement' ? q.argument : q.value, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach(q => patternNames(q, out));
  else if (p.type === 'AssignmentPattern') patternNames(p.left, out);
  else if (p.type === 'RestElement') patternNames(p.argument, out);
  return out;
}
const isNode = v => v && typeof v === 'object' && typeof v.type === 'string';
const children = n => Object.values(n).flatMap(v => Array.isArray(v) ? v.filter(isNode) : isNode(v) ? [v] : []);
const isFn = n => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);

function hoistedVars(n, out) {
  for (const c of children(n)) {
    if (c.type === 'VariableDeclaration' && c.kind === 'var') c.declarations.forEach(d => patternNames(d.id).forEach(x => out.add(x)));
    if (!isFn(c)) hoistedVars(c, out);
  }
  return out;
}
function blockNames(stmts, out) {
  for (const s of stmts) {
    if (s.type === 'VariableDeclaration') s.declarations.forEach(d => patternNames(d.id).forEach(x => out.add(x)));
    else if ((s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') && s.id) out.add(s.id.name);
  }
  return out;
}
// The names a node brings into scope for what is inside it
function scopeOf(n) {
  if (isFn(n)) {
    const s = new Set(['arguments']);
    if (n.id) s.add(n.id.name);
    n.params.forEach(p => patternNames(p).forEach(x => s.add(x)));
    return hoistedVars(n, s);
  }
  if (n.type === 'BlockStatement' || n.type === 'StaticBlock') return blockNames(n.body, new Set());
  if (n.type === 'SwitchStatement') return blockNames(n.cases.flatMap(c => c.consequent), new Set());
  if (n.type === 'ForStatement') return n.init ? blockNames([n.init], new Set()) : null;
  if (n.type === 'ForInStatement' || n.type === 'ForOfStatement') return blockNames([n.left], new Set());
  if (n.type === 'CatchClause') return new Set(patternNames(n.param));
  if (n.type === 'ClassExpression' && n.id) return new Set([n.id.name]);
  return null;
}

// sources: { file: code }. Returns [{ name, at }] for every guard on a name that exists nowhere.
function deadGuards(sources) {
  const globals = new Set(), guards = [];
  for (const [file, code] of Object.entries(sources)) {
    const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
    hoistedVars(ast, globals);
    blockNames(ast.body, globals);
    const visit = (n, scopes) => {
      const own = scopeOf(n);
      if (own) scopes = [...scopes, own];
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && WINDOW.has(n.left.object.name)) {
        globals.add(n.left.computed ? n.left.property.value : n.left.property.name);
      }
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'Object'
        && n.arguments[0] && WINDOW.has(n.arguments[0].name)) {
        if (n.callee.property.name === 'defineProperty') globals.add(n.arguments[1].value);
        if (n.callee.property.name === 'assign') n.arguments.slice(1).forEach(o => (o.properties || []).forEach(p => p.key && globals.add(p.key.name || p.key.value)));
      }
      if (n.type === 'UnaryExpression' && n.operator === 'typeof') {
        const a = n.argument, at = `${file}:${n.loc.start.line}`;
        if (a.type === 'Identifier' && !scopes.some(s => s.has(a.name))) guards.push({ name: a.name, at });
        else if (a.type === 'MemberExpression' && !a.computed && WINDOW.has(a.object.name)) guards.push({ name: a.property.name, at });
      }
      children(n).forEach(c => visit(c, scopes));
    };
    visit(ast, []);
  }
  return guards.filter(g => !globals.has(g.name) && !BROWSER.has(g.name) && !NODE_ONLY.has(g.name));
}

// Only the scripts the game really loads: a name in a file no page loads does not exist in the game
function loadedScripts() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const loader = fs.readFileSync(path.join(ROOT, 'js/laloader.js'), 'utf8');
  const files = [...html.matchAll(/<script\b[^>]*\bsrc="\.\/(js\/[^"/]+\.js)"/g)].map(m => m[1]);
  const la = [...loader.match(/LA_FILES = \[([\s\S]*?)\]/)[1].matchAll(/'\.\/(js\/[^']+)'/g)].map(m => m[1]);
  assert.ok(files.length > 100 && la.length > 10, `found ${files.length} + ${la.length} scripts`);
  return Object.fromEntries([...new Set([...files, ...la])].map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
}

test('the check finds a guard on a missing name, and only that', () => {
  const names = src => deadGuards(src).map(g => `${g.name}@${g.at}`);
  assert.deepEqual(names({ 'a.js': "if (typeof goToBed === 'function') goToBed();" }), ['goToBed@a.js:1']);
  assert.deepEqual(names({ 'a.js': "if (typeof window.gone === 'function') window.gone();" }), ['gone@a.js:1']);
  // the same name as a local in some other function does not count
  assert.deepEqual(names({ 'a.js': 'function f() { const obstacles = []; }\nfunction g() { return typeof obstacles; }' }), ['obstacles@a.js:2']);
  assert.deepEqual(names({ 'a.js': '{ let x = 1; }\nfunction g() { { const x = 2; } return typeof x; }' }), ['x@a.js:2']);
  // real ones: another script's top-level name, window.x = ..., a parameter, a var further down, the browser
  assert.deepEqual(names({
    'a.js': 'typeof later; typeof onWin; function f(p, { q } = {}) { typeof p; typeof q; typeof v; var v; } typeof document;',
    'b.js': 'const later = 1; (() => { window.onWin = 1; })();'
  }), []);
});

test('no typeof guard names something that exists nowhere in the game', () => {
  const dead = deadGuards(loadedScripts());
  const fresh = dead.filter(g => !KNOWN[g.name]);
  assert.deepEqual(fresh.map(g => `${g.name} (${g.at})`), [], 'these guards are never true, so what is behind them never runs');
});

test('the list of known dead guards holds nothing already fixed', () => {
  const dead = new Set(deadGuards(loadedScripts()).map(g => g.name));
  assert.deepEqual(Object.keys(KNOWN).filter(n => !dead.has(n)), [], 'take these out of KNOWN');
});
