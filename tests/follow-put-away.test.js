'use strict';
// Leaving the cafe the lens stayed on its door's sill for 3 s, he 13 u off: the plain shell of the house, put away behind its Blender front but once faded there, was still
// solid to it (js/followcam.js fcamSolid)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
it('what was faded is solid to the lens only while it is drawn', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), fades = new Map(), ctx = vm.createContext({ fcamFades: fades, exploreArmShownSolid: () => false });
  const at = src.indexOf('function fcamSolid('); vm.runInContext(src.slice(at, src.indexOf('function fcamCabPane(', at)) + '\nfunction fcamCabPane() { return false; } this.solid = fcamSolid;', ctx);
  const shell = { visible: true, parent: null }, wall = { visible: true, parent: shell };
  assert.equal(ctx.solid(wall), false); fades.set(wall, {}); assert.equal(ctx.solid(wall), true, 'faded here it is see-through, but still a wall');
  shell.visible = false; assert.equal(ctx.solid(wall), false, 'its house is put away: nothing stands there');
});
