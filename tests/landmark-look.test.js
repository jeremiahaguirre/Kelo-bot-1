'use strict';
// The boathouse and the footbridge (js/longterm-world.js), measured on the real bundle with the real three.js:
// four build stages in order, each joined into a few meshes, the roof over the walls, real-size boards, doors in
// casings, a post under the stair handrails, and the town kit's shared materials left alone when 'fast' frees them.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const U = 1.6;
const HOOKS = `keloFrameHooks.map(h => h.fn).filter(f => /ensureBuilt\\(\\)/.test(String(f)))`;
let ctx, run;
const build = level => {
  run(`graphicsLevel = '${level}'; scene.visible = true;`);
  run(`__lt = ${HOOKS}; __lt.forEach(f => f(1000));`);
};
before(() => {
  ({ ctx, run } = loadReal());
  build('high');
  run(`__root = name => scene.children.find(o => o.children && o.children.some(c => c.name === name));
    __box = o => { scene.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); return { min: b.min.toArray(), max: b.max.toArray() }; };
    __meshes = o => { let n = 0; o.traverse(c => { if (c.isMesh) n++; }); return n; };`);
});

describe('boathouse and footbridge', () => {
  it('keep their four build stages, in build order', () => {
    assert.equal(run(`__root('piles').children.map(c => c.name).join()`), 'piles,deck,walls,roof and doors');
    assert.equal(run(`__root('east tower').children.map(c => c.name).join()`), 'east tower,west tower,span,railings');
  });
  it('are drawn in a few meshes a stage, not one a board', () => {
    assert.ok(run(`__meshes(__root('piles'))`) <= 14, `boathouse ${run(`__meshes(__root('piles'))`)}`);
    assert.ok(run(`__meshes(__root('east tower'))`) <= 8, `footbridge ${run(`__meshes(__root('east tower'))`)}`);
  });
  it('the roof covers the 4 x 6 m walls with 0.3 m eaves and sits on their 3.5 m tops', () => {
    const w = run(`(() => { let m = null; __root('piles').children[2].traverse(o => { if (o.isMesh && o.material.userData.finish === 'siding') m = o; }); return __box(m); })()`), r = run(`(() => { const t = __root('piles').children[3]; let m = null; t.traverse(o => { if (o.isMesh && o.material.userData.finish === 'metalroof') m = o; }); return __box(m); })()`);
    [0, 2].forEach(k => { assert.ok(Math.abs((w.min[k] - r.min[k]) / U - 0.3) < 0.08 && Math.abs((r.max[k] - w.max[k]) / U - 0.3) < 0.08, `axis ${k}: ${w.min[k] - r.min[k]}`); });
    assert.ok(Math.abs(r.min[1] - w.max[1]) < 0.02, `roof ${r.min[1]} on walls ${w.max[1]}`);
  });
  it('siding boards are 150 mm and the roof seams run down the slopes', () => {
    const tile = run(`(() => { let g = null; __root('piles').children[2].traverse(o => { if (o.isMesh && o.material.userData.finish === 'siding') g = o.geometry; });
      const p = g.attributes.position, uv = g.attributes.uv; let a = 0; for (let i = 1; i < p.count; i++) if (Math.abs(p.getY(i) - p.getY(0)) > 5) { a = i; break; }
      return Math.abs((p.getY(a) - p.getY(0)) / (uv.getY(a) - uv.getY(0))); })()`);
    assert.ok(Math.abs(tile / 8 / U - 0.15) < 0.0075, `board ${tile / 8 / U} m`);
    // along an eave the texture runs across the seams; up a slope it doesn't
    const bad = run(`(() => { let g = null; __root('piles').children[3].traverse(o => { if (o.isMesh && o.material.userData.finish === 'metalroof') g = o.geometry; });
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; let bad = 0;
      const C = LOOK.cc0.metalroof, tile = C.metres * 1.6 * C.repeat; // the roof photo at the size it was taken (1.12 m)
      for (let i = 0; i < p.count; i++) { if (n.getY(i) < 0.3) continue; const e = Math.abs(n.getX(i)) >= Math.abs(n.getZ(i)) ? p.getZ(i) : p.getX(i); if (Math.abs(uv.getX(i) - e / tile) > 1e-3) bad++; }
      return bad; })()`);
    assert.equal(bad, 0);
  });
  it('plumb posts carry each stair handrail, no more than 1.6 m apart along the flight', () => {
    const r = loadReal(`mergeStaticMeshes = () => 0;`);   // (unjoined, so each post can be measured)
    r.run(`graphicsLevel = 'high'; ${HOOKS}.forEach(f => f(1000));`);
    const gaps = r.run(`(() => { const fb = scene.children.find(o => o.children.some(c => c.name === 'east tower')); fb.rotation.y = 0; fb.updateMatrixWorld(true);
      const posts = []; fb.children[0].traverse(o => { if (!o.isMesh || !o.parent.rotation.x) return; const b = new THREE.Box3().setFromObject(o, true), s = b.getSize(new THREE.Vector3());
        if (s.x < 0.1 && s.z < 0.1 && s.y > 1.7) posts.push([Math.round(b.min.x * 100), (b.min.z + b.max.z) / 2]); });
      const out = []; [...new Set(posts.map(p => p[0]))].forEach(x => { const z = posts.filter(p => p[0] === x).map(p => p[1]).sort((a, b) => a - b); out.push(z.length); for (let i = 1; i < z.length; i++) out.push(z[i] - z[i - 1]); });
      return out; })()`);
    assert.ok(gaps.length > 6, `posts found: ${gaps}`);
    const n = [...gaps].filter(g => Number.isInteger(g));
    assert.equal(n.length, 2);   // two rails
    assert.ok([...gaps].filter(g => !Number.isInteger(g)).every(g => g / U <= 1.6), String(gaps));
  });
  it("'fast' frees the landmarks without touching the town kit's materials", () => {
    const freed = (() => {
      const r = loadReal();
      r.run(`graphicsLevel = 'fast'; __freed = 0; Object.values(bldKit()).forEach(m => m.addEventListener('dispose', () => { __freed++; }));
        ${HOOKS}.forEach(f => f(1000));`);
      return [r.run('__freed'), r.run('window.keloLandmarkSites().length')];
    })();
    assert.deepEqual([...freed], [0, 6]);
  });
});
