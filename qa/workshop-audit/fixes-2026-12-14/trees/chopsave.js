// Old save that chopped a tree now left out in front of the Workshop (tree-o7 at 38.1, 1.5) and one kept tree
// (tree-1 at -28.8, 5.9): saved, reloaded; the kept one stays chopped, nothing errors.
const { open } = require('./lib.js');
(async () => { const { browser, page, errors } = await open({ w: 600, h: 400 }); await page.waitForTimeout(18000);
  await page.evaluate(() => { state.worldEdits = state.worldEdits || []; state.worldEdits.push({ type: 'chop', treeId: 'tree-o7', x: 38.1, z: 1.5, at: Date.now() }, { type: 'chop', treeId: 'tree-1', x: -28.8, z: 5.9, at: Date.now() }); savePersistentBrainState(); });
  await page.reload({ waitUntil: 'load', timeout: 120000 }); await page.waitForTimeout(22000);
  console.log(await page.evaluate(() => JSON.stringify({ edits: (state.worldEdits || []).filter(e => e.type === 'chop').length, t1: valleyTrees.filter(t => t.id === 'tree-1').map(t => t.removed), o7: valleyTrees.filter(t => t.id === 'tree-o7').length, live: valleyTrees.filter(t => !t.removed).length })), 'page errors', errors.length, JSON.stringify(errors.slice(0, 2)));
  await browser.close(); })();
