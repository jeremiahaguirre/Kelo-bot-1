// BUG-292: stopped an arm's length beside its place, with no bay that asks for a heading, a car is there: it does not plan loops round to it.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'driving.js'), 'utf8');
const beside = (over = {}) => {
  const i = src.indexOf('const DRV_BESIDE'), cut = src.slice(i, src.indexOf('\n    }', i) + 6);
  const box = vm.createContext({ Math, manPoseGoal: null, drvState: {}, currentPath: [{}], state: { targetPos: { x: 72, z: -100 } }, p: { x: 72.35, z: -100.64 }, me: {}, ...over });
  return vm.runInContext(cut + '; drvBeside(p, me)', box);
};
test('0.7 u beside it: there', () => assert.equal(beside(), true));
test('not from further off, on the way, at a bay with a heading, or for a crawler or a rig, which turn or line up', () => {
  for (const o of [{ p: { x: 74, z: -100 } }, { currentPath: [{}, {}] }, { manPoseGoal: { x: 72, z: -100, rotY: 0 } }, { me: { tracked: true } }, { me: { artic: {} } }, { drvState: { turnSpot: {} } }]) assert.equal(beside(o), false, JSON.stringify(o));
});
