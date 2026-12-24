'use strict';
// BUG-228: the floor he stands on in the Workshop is solid. Drawn at 98 %, the lit sign hanging under it showed faintly through
// (seen live: 3937 faintly changed pixels of 153600 when the floor below was hidden, 0 since).
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

it('the deck under his feet lets nothing through; the ones above are not drawn', () => {
  const { run } = loadBundle();
  for (const [floor, two, three] of [[1, false, false], [2, true, false], [3, true, true]]) {
    const r = JSON.parse(run(`(() => { const deck = () => ({ visible: true, material: { opacity: 0.95 } }); wsDeckMeshes.length = wsDeck3Meshes.length = 0; wsDeckMeshes.push(deck()); wsDeck3Meshes.push(deck());
      wsSetDecksFor(${floor}); return JSON.stringify([wsDeckMeshes[0], wsDeck3Meshes[0]].map(m => [m.visible, m.material.opacity])); })()`));
    assert.deepEqual(r.map(d => d[0]), [two, three], `floor ${floor}`);
    r.forEach(([shown, opacity]) => { if (shown) assert.equal(opacity, 1); });
  }
});
