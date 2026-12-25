// The beehives by the orchard stand out of the way of the tractor with the sprayer behind it (BUG-582): in the 5 m it turns in at the ends of the rows
// they left it no way into the next alley, and the orchard was never sprayed. They stand clear of the rows and of the vegetable plots as well.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

test('the hives stand clear of the headlands, the last alley and the first plot', () => {
  const data = read('farmdata.js'), world = read('nextgen-world.js');
  const layout = vm.runInNewContext(data.slice(data.indexOf('const FARM2_LAYOUT = {'), data.indexOf('const FARM2_STOCKING')) + '; FARM2_LAYOUT');
  const body = world.slice(world.indexOf('  function placeHives() {')), src = body.slice(0, body.indexOf('\n  }') + 4);
  let at = null; const obstacles = [];
  const ctx = { FARM2_LAYOUT: layout, state: { farm: { mixed: { orchard: { planted: { apple: 3 } } } } }, farmWorld: (xm, dm) => { at = { xm, dm }; return { x: xm * 1.6, z: -dm * 1.6 }; },
    getIslandGroundHeight: () => 0, addObstacle: o => obstacles.push(o), hives: { position: { set() {} } } };
  assert.equal(vm.runInNewContext(src + '; placeHives()', ctx), true);
  const O = layout.orchard, r = obstacles[0].r / 1.6, half = 1.2;   // (m: half the width of the tractor with the sprayer, and a little)
  assert.ok(at.xm - r > O.x0 + 6 && at.xm + r < O.x1 - 6, 'not in the turning ground at the ends of the rows: ' + at.xm);
  const lastAlley = O.d1 - 3, firstPlot = Math.min(...layout.plots.map(p => p.d0));
  assert.ok(at.dm - r > lastAlley + half + 1, 'clear of the last alley: ' + at.dm);
  assert.ok(at.dm + r < firstPlot, 'and of the first plot');
  ctx.state.farm.mixed.orchard.planted = {};
  assert.equal(vm.runInNewContext(src + '; placeHives()', ctx), false, 'none before the orchard is planted');
});
