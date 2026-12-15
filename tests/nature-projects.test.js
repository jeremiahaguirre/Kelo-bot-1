'use strict';
// Trees and wood in Kelo's projects (js/projects.js, js/assembly.js) since the trees went to real size and a felled
// tree gives firewood by its real volume (js/naturemodels.js, js/landscape.js).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const PROJ = fs.readFileSync(path.join(ROOT, 'js', 'projects.js'), 'utf8');
const ASM = fs.readFileSync(path.join(ROOT, 'js', 'assembly.js'), 'utf8');

function hostTreeCtx(trees) {
  const ctx = { Math, valleyTrees: trees, refits: 0, natureRefit() { ctx.refits++; } };
  vm.createContext(ctx);
  vm.runInContext(PROJ.match(/const TREEHOUSE_TREE_SCALE = [^;]+;/)[0] + PROJ.match(/function hostTree\(p\) \{[\s\S]*?\n    \}/)[0] + ';this.hostTree = hostTree;', ctx);
  return ctx;
}
const tree = (id, s) => ({ id, group: { scale: { x: s, y: s, z: s, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } } });

function allocCtx(owned) {
  const ctx = { Math, state: { buildProjects: [] }, ownedItemNames: () => owned.slice(), usableFor: () => true, itemKindOf: () => null, BUILD_TOOLS: { saw: { re: /\bsaw\b/i } } };
  vm.createContext(ctx);
  vm.runInContext(PROJ.match(/const FIREWOOD_RE = [^\n]+\n/)[0] + PROJ.match(/const SPLIT_FIREWOOD_RE = [^\n]+\n/)[0] + PROJ.match(/function allocateMaterials\(plan\) \{[\s\S]*?\n    \}/)[0] + ';this.alloc = allocateMaterials;', ctx);
  return ctx;
}
const plan = { materials: [{ re: /lumber/i, lumber: true, ask: 'A stack of lumber' }] };

describe('trees and wood in projects', () => {
  it('a treehouse tree at real size keeps its size (never shrunk to the old giant scale), and its bounds follow', () => {
    const ctx = hostTreeCtx([tree('t-real', 4), tree('t-old', 1)]);
    ctx.hostTree({ id: 'p1', treeId: 't-real' });
    assert.ok(ctx.valleyTrees[0].group.scale.x === 4 && ctx.valleyTrees[0].group.scale.y >= 4, 'not narrowed to 2.8: stays 4x across (no shorter)');
    ctx.hostTree({ id: 'p2', treeId: 't-old' });
    assert.ok(ctx.valleyTrees[1].group.scale.x === 2.8 && ctx.valleyTrees[1].group.scale.y === 4.2, 'a drawn-size tree still grows into the old giant');
    assert.equal(ctx.refits, 2, 'birds\' crown and chunk bounds refreshed each time');
  });
  it('must not: split firewood (stove wood from a felled tree) stands in for lumber; old firewood logs still do', () => {
    const a = allocCtx(['Split firewood', 'Split firewood', 'A hand saw']).alloc(plan);
    assert.equal(a[0].item, null, 'no board stock from split firewood');
    const b = allocCtx(['Firewood logs', 'A hand saw']).alloc(plan);
    assert.equal(b[0].item, 'Firewood logs');
    assert.equal(b[0].fromLogs, true);
  });
  it('must not: the assembly builds take split firewood as lumber stock either', () => {
    assert.match(ASM, /if \(!ASSEMBLY_LUMBER_STOCK_RE\.test\(n\) \|\| \/split firewood\/i\.test\(n\)\) return false;/);
  });
});
