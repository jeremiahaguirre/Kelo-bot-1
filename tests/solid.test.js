// js/solid.js: what is drawn is solid. The real three.js shapes, the game's own file, one frame after another: whoever
// moves him, he never comes nearer to a drawn face than his body is thick, and his way indoors goes round what is drawn.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');
const JS = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
function world(extra = '') {
  let now = 0;
  const ctx = vm.createContext({ THREE: { ...THREE }, console, Math, performance: { now: () => now }, document: { hidden: false }, setTimeout, clearTimeout, Date: class extends Date { static now() { return now; } } });
  ctx.window = ctx;
  vm.runInContext(`var scene = new THREE.Scene(), keloGroup = new THREE.Group(), state = { botPos: { x: 0, z: 0 }, targetPos: { x: 0, z: 0 }, speechBubble: '' }, worldObstacles = [], obstacleVersion = 0, keloSim = { walking: true };
    scene.add(keloGroup); function keloFloorAt() { return 0; } function keloEveryFrame() {} function obstacleProbe(o, x, z) { return { d: Math.hypot(x - o.x, z - o.z) - o.r }; }
    var MUSEUM_HATCH_LOCAL = { x: 0, z: 0 }, keloAnim = { yaw: NaN }, dampTo = a => a, keloDrillToolGroup = null, keloWeldTorchGroup = null;`, ctx);
  vm.runInContext(JS('rayfast.js') + '\n' + JS('basements.js') + '\n' + JS('solid.js') + '\n' + extra + '\nthis.solid = solid; this.SOLID = SOLID; this.solidFrame = solidFrame; this.solidScanFrame = solidScanFrame; this.indoorTrip = indoorTrip; this.tripWalk = tripWalk; this.updateIndoorTrip = updateIndoorTrip; this.solidYardFrame = solidYardFrame; this.solidPlanFrame = solidPlanFrame; this.routeInsideOrNull = routeInsideOrNull;', ctx);
  const add = (w, h, d, x, z, y = h / 2) => { const m = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(w, h, d), new ctx.THREE.MeshStandardMaterial()); m.position.set(x, y, z); ctx.scene.add(m); return m; };
  const look = () => { ctx.scene.updateMatrixWorld(true); for (let i = 0; i < 2; i++) while (!ctx.solidScanFrame(1e9)); };
  // a script that puts him at (x, z) this frame, as so many do
  const put = (x, z) => { now += 16; ctx.state.botPos = { x, z }; ctx.keloGroup.position.set(x, 0, z); ctx.solidFrame(); return { x: ctx.keloGroup.position.x, z: ctx.keloGroup.position.z }; };
  return { ctx, add, look, put, tick: ms => { now += ms; } };
}
const gap = (p, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));

test('a scripted move into a wall stops at it, and goes along it', () => {
  const w = world(); w.add(4, 3, 0.1, 0, 2); w.look(); w.put(-1, 0);
  let p, least = 9;
  for (let i = 1; i <= 60; i++) { p = w.put(w.ctx.state.botPos.x + 0.02, w.ctx.state.botPos.z + 0.06); least = Math.min(least, gap(p, -2, 2, 1.95, 2.05)); }
  assert.ok(least >= w.ctx.SOLID.R - 0.002, `came to ${least}`);
  assert.ok(p.x > 0, 'he slid along it, not stood');
  assert.deepStrictEqual({ x: w.ctx.state.botPos.x, z: w.ctx.state.botPos.z }, p, 'his place in the state is where he is drawn');
});
test('one long frame does not carry him through a thin wall', () => {
  const w = world(); w.add(4, 3, 0.05, 0, 0.7); w.look(); w.put(0, 0);
  assert.ok(w.put(0, 1.4).z < 0.7 - 0.2);
});
test('what is low, high over him, soft or marked as passed does not stop him', () => {
  const w = world(); w.add(2, 0.3, 0.4, 0, 0.6); w.add(2, 0.3, 0.4, 0, 0.6, 2.4); w.add(2, 1, 0.4, 0, 0.6).name = 'tall grass'; w.add(2, 1, 0.4, 0, 0.6).material.userData.solidPass = 'reeds bend aside';
  w.look(); w.put(0, 0); for (let i = 1; i <= 20; i++) w.put(0, i * 0.06);
  assert.ok(Math.abs(w.ctx.keloGroup.position.z - 1.2) < 1e-6);
});
// BUG-334: the soft dark patch drawn round his house (js/scatter.js) lies flat 0.67 over the ground beside it. Taken for a thing it kept him off his own wall
test('what is painted on a surface is not a thing: a soft shadow, a mark, a pool of light', () => {
  const w = world(), T = w.ctx.THREE, flat = m => { const o = new T.Mesh(new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), m); o.position.set(0, 0.7, 1); w.ctx.scene.add(o); };
  flat(new T.MeshBasicMaterial({ blending: T.MultiplyBlending, transparent: true, depthWrite: false })); flat(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true }));
  w.look(); w.put(0, -2); let p; for (let i = 1; i <= 60; i++) p = w.put(0, -2 + i * 0.05);
  assert.ok(Math.abs(p.z - 1) < 1e-6, `held at ${p.z}`);
});
// (on Medium and High only: they were a wall at the water's edge, and a ball in the way at a running plant)
test('the foam at the shore, the morning mist and the dust over a plant are nothing to walk into', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'realism.js'), 'utf8');
  assert.equal((JS('farmmodels.js').match(/userData\.mist = true; \w+\.userData\.solidPass = '/g) || []).length, 2, 'the field sprayer and the spreader');
  assert.match(src, /foamA\.userData\.solidPass = foamB\.userData\.solidPass = '/); assert.match(src, /m\.userData\.solidPass = 'morning mist'/); assert.match(src, /hazeGroup\.userData = \{[^}]*solidPass: '/);
  const w = world(), T = w.ctx.THREE, g = new T.Group(); g.userData.solidPass = 'dust in the air'; const ball = new T.Mesh(new T.SphereGeometry(2.8, 8, 6), new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); ball.position.set(0, 3, 3); g.add(ball); w.ctx.scene.add(g);
  w.look(); w.put(0, -2); let p; for (let i = 1; i <= 100; i++) p = w.put(0, -2 + i * 0.05);
  assert.ok(Math.abs(p.z - 3) < 1e-6, `held at ${p.z}`);
});
test('mist, smoke and dust are walked through by what they are made of, a pane of glass is not', () => {
  const walk = (geo, mat) => { const w = world(), T = w.ctx.THREE, o = new T.Mesh(geo(T), mat(T)); o.position.set(0, 1, 1); w.ctx.scene.add(o); w.look(); w.put(0, -2); let p; for (let i = 1; i <= 60; i++) p = w.put(0, -2 + i * 0.05); return p; }, held = p => Math.abs(p.z - 1) > 0.2 || Math.abs(p.x) > 0.2;   // (asked to stand where it is)
  const air = { transparent: true, opacity: 0.4, depthWrite: false };
  assert.ok(!held(walk(T => new T.BoxGeometry(3, 2, 0.1), T => new T.MeshBasicMaterial(air))), 'an unlit veil');
  assert.ok(!held(walk(T => new T.SphereGeometry(0.8, 8, 6), T => new T.MeshStandardMaterial(air))), 'a ball of dust');
  assert.ok(held(walk(T => new T.BoxGeometry(3, 2, 0.1), T => new T.MeshStandardMaterial(air))), 'glass holds him');
  assert.ok(held(walk(T => new T.SphereGeometry(0.8, 8, 6), T => new T.MeshStandardMaterial({}))), 'a solid ball turns him');
});
test('a spot to work at that its thing keeps him off moves straight back from it, and no further than 0.6', () => {
  const w = world(`this.spot = solidStandSpot;`); w.add(3, 2, 1, 0, 1); w.look();   // (its front at z 0.5)
  assert.deepStrictEqual({ ...w.ctx.spot(0, 0, 0) }, { x: 0, z: 0 }, 'a free spot stays');
  const p = w.ctx.spot(0, 0.4, 0); assert.ok(Math.abs(p.x) < 0.01 && p.z <= 0.5 - w.ctx.SOLID.R && p.z > 0, JSON.stringify(p));
  assert.equal(w.ctx.spot(0, 1, 0), null, 'nowhere near: said so');
});
test('an old save in which he stands inside something: he walks out, not deeper in', () => {
  const w = world(); w.add(1, 2, 1, 0, 0); w.look(); w.put(0.4, 0);
  const at = w.ctx.keloGroup.position.x; w.put(at - 0.06, 0); assert.ok(w.ctx.keloGroup.position.x >= at - 0.061);
  for (let i = 0; i < 70; i++) w.put(w.ctx.state.botPos.x + 0.06, 0);
  assert.ok(w.ctx.keloGroup.position.x > 0.5 + w.ctx.SOLID.R);
  // (out again, it is solid to him)
  for (let i = 0; i < 70; i++) w.put(w.ctx.state.botPos.x - 0.06, 0); assert.ok(w.ctx.keloGroup.position.x >= 0.5 + w.ctx.SOLID.R - 0.002);
});
// One long mesh with an open strip in it (the coping of the rail bridge's ramps) had him inside it on open ground: he stopped 2 u short of the pickup's door
test('beside a long open wall he is not inside it: he gets to what he walks up to there, and the wall stays one to him; in a closed thing he is', () => {
  const w = world(), T = w.ctx.THREE, g = new T.BufferGeometry();
  // (two upright sheets across his line to +x, one of them only below his middle, and one lid: 1 face that way, none back or up)
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
  g.setAttribute('position', new T.Float32BufferAttribute([...quad([6, 0, -9], [6, 0, 9], [6, 3, 9], [6, 3, -9]), ...quad([-6, 0, -9], [-6, 0, 9], [-6, 0.2, 9], [-6, 0.2, -9])], 3));
  const m = new T.Mesh(g, new T.MeshStandardMaterial()); w.ctx.scene.add(m); w.add(4, 3, 4, 20, 20, 1.5); w.look();
  const run = src => vm.runInContext(src, w.ctx);
  const inside = (x, z) => run(`solidWithin(solidNear(${x} - 0.3, 0.3, ${z} - 0.3, ${x} + 0.3, 2, ${z} + 0.3, []), ${x}, ${z}, 0)`);
  assert.equal(run('solidNear(-0.3, 0.3, -0.3, 0.3, 2, 0.3, []).length'), 1);   // (its box is round him)
  for (const [x, z] of [[0, 0], [3, 2], [-4, -5]]) assert.equal(inside(x, z), false, `open ground at ${x},${z}`);
  assert.equal(inside(20, 20), true); assert.equal(inside(19, 21.5), true);
  w.put(1, 0); assert.equal(run('solidArrival({ x: 0, z: 0 })'), 0);
  run('solidPutIn(0, 0, 0)'); assert.equal(run('solid.inOf'), null);
});
test('a thing that was moved is solid where it stands now', () => {
  const w = world(), m = w.add(1, 2, 1, 5, 5); w.look(); m.position.set(0, 1, 1.2); w.ctx.scene.updateMatrixWorld(true); w.look();
  w.ctx.solid.frames += 100; w.put(0, 0); for (let i = 1; i <= 30; i++) w.put(0, Math.min(1.2, w.ctx.state.botPos.z + 0.06));
  assert.ok(w.ctx.keloGroup.position.z <= 0.7 - w.ctx.SOLID.R + 0.002);
});
test('outdoors what is drawn and in no list goes into the list his way is planned by', () => {
  const w = world(); w.add(0.4, 1.4, 2, 3, 0); w.look(); w.ctx.solid.frames = 1000; w.ctx.keloGroup.position.set(0, 0, 0);
  w.ctx.performance.now = () => Date.now(); w.tick(5000);
  for (let i = 0; i < 400; i++) w.ctx.solidYardFrame();
  const l = w.ctx.worldObstacles; assert.ok(l.length > 4); assert.ok(l.every(o => o.drawn && Math.abs(o.x - 3) < 0.4 && Math.abs(o.z) < 1.2));
});
function hall(w) {   // a room 8 by 8 with spots a unit apart and nothing known to stand in it
  const nodes = []; for (let x = -3.5; x <= 3.5; x++) for (let z = -3.5; z <= 3.5; z++) nodes.push({ x, z });
  const g = new w.ctx.THREE.Group(); w.ctx.scene.add(g);
  const site = { key: 'hall', group: g, nodes, obstacles: () => [] };
  Object.assign(w.ctx.indoorTrip, { active: true, site, pos: { x: 0, y: 0, z: -3 }, lastT: 0, path: null }); w.ctx.keloGroup.position.set(0, 0, -3); w.ctx.state.botPos = { x: 0, z: -3 };
  return site;
}
async function walk(w, secs) {
  let t = 0;
  for (let i = 0; i < secs * 60; i++) { t += 1 / 60; w.tick(1000 / 60); w.ctx.updateIndoorTrip(t); w.ctx.solidFrame(); w.ctx.solidPlanFrame(); await null; }
}
test('an old save in which he stands in a heap: his planner does not count that heap until he is out, and nothing else is forgotten', () => {
  const w = world(); w.add(4, 3, 4, 3, 0); w.add(1, 3, 1, 9, 0); w.look();
  const at = x => { w.ctx.state.botPos.x = x; w.ctx.keloGroup.position.x = x; w.ctx.solidFrame(); }, plan = () => { w.tick(5000); for (let i = 0; i < 400; i++) w.ctx.solidYardFrame(); return w.ctx.worldObstacles.filter(o => o.drawn); };
  at(3); let l = plan(); assert.ok(!l.some(o => o.x < 6), 'the heap he stands in is a wall to his planner'); assert.ok(l.some(o => o.x > 8), 'the other thing is forgotten');
  for (let x = 3; x > 0.3; x -= 0.05) at(x);
  l = plan(); assert.ok(l.some(o => o.x < 6), 'out of it, it is a wall again');
});
test('in one part of a big machine: only that part is let go of by his planner, as by his body; the rest of it he goes round', () => {
  const w = world(), g = new w.ctx.THREE.Group(); w.ctx.scene.add(g); for (let i = 0; i < 14; i++) g.add(w.add(0.6, 2, 0.6, 3 + i, 0)); w.look();
  w.ctx.state.botPos.x = 5; w.ctx.keloGroup.position.x = 5; w.ctx.solidFrame(); w.tick(5000); for (let i = 0; i < 400; i++) w.ctx.solidYardFrame();
  const l = w.ctx.worldObstacles.filter(o => o.drawn); assert.ok(!l.some(o => Math.abs(o.x - 5) < 0.4), 'the part he stands in'); assert.ok(l.some(o => Math.abs(o.x - 7) < 0.4), 'the rest of it is forgotten');
});
test('his bed: beside it is there, an open spot is not reached from afar', () => {
  const w = world('this.solidArrival = solidArrival;'); w.add(2, 1, 2, 0, 3); w.look(); w.tick(3000);
  const near = w.ctx.solidArrival({ x: 0, z: 2.6 }); w.tick(500); const r = w.ctx.solidArrival({ x: 0, z: 2.6 });
  assert.ok(near < r - 0.5, 'not an arm early while he still gets nearer: ' + near); assert.ok(r > 0.9 && r < 1.8, String(r));
  assert.strictEqual(w.ctx.solidArrival({ x: 0, z: 1 }), 0);
});
test('on a trip he gets onto the seat he sits down on (BUG-259), and is held off it when he only stands and works', () => {
  for (const [act, on] of [['sit', true], ['eat', true], ['sitGround', true], ['inspect', false]]) {
    const w = world('var keloClip = { req: null };'); w.add(0.5, 0.9, 0.5, 0, 0.8); w.look(); w.put(0, 0);
    Object.assign(w.ctx.indoorTrip, { active: true, pos: { x: 0, y: 0, z: 0 }, pose: () => {}, path: null, seated: false });
    w.ctx.keloClip.req = act; w.ctx.indoorTrip.pos.z = 0.8;
    const p = w.put(0, 0.8);
    assert.strictEqual(Math.abs(p.z - 0.8) < 1e-6, on, `${act}: at ${p.z}`);
  }
});
test('indoors his way goes round a drawn thing nobody listed', async () => {
  const w = world(); w.add(3, 1.5, 0.6, 0, 0); w.look(); w.ctx.solid.frames = 1000; const site = hall(w);
  await walk(w, 1);
  const way = w.ctx.routeInsideOrNull(site, { x: 0, z: -3 }, { x: 0, z: 3 });
  assert.ok(way.length > 1 && way.some(p => Math.abs(p.x) > 1.6), JSON.stringify(way));
});
test('a straight walk meets a thing: he finds the way round it and arrives', async () => {
  const w = world(); w.add(3, 1.5, 0.6, 0, 0); w.look(); w.ctx.solid.frames = 1000; hall(w);
  let there = null; w.ctx.tripWalk([{ x: 0, y: 0, z: 3 }]).then(() => { there = true; }, () => { there = false; });
  await walk(w, 20);
  assert.strictEqual(there, true); assert.ok(Math.hypot(w.ctx.indoorTrip.pos.x, w.ctx.indoorTrip.pos.z - 3) < 0.05);
});
test('between a bench and a bin: he backs out and goes round', async () => {
  const w = world(); w.add(3.2, 1.4, 0.8, 1.95, 0); w.add(0.8, 1.6, 0.8, -0.75, 0); w.look(); w.ctx.solid.frames = 1000; hall(w); w.ctx.indoorTrip.site = null;
  let there = null; w.ctx.tripWalk([{ x: 0, y: 0, z: 9 }]).then(() => { there = true; }, () => { there = false; });
  await walk(w, 14);
  assert.strictEqual(there, true);
});
test('no way at all: he stays on his side, says so, and the walk fails instead of ending there', async () => {
  const w = world(); w.add(12, 3, 0.2, 0, 0); w.look(); w.ctx.solid.frames = 1000; hall(w);
  let there = null; w.ctx.tripWalk([{ x: 0, y: 0, z: 3 }]).then(() => { there = true; }, () => { there = false; });
  await walk(w, 150);
  assert.strictEqual(there, false); assert.ok(w.ctx.indoorTrip.pos.z < -0.35); assert.match(w.ctx.state.speechBubble, /in the way/);
});

test('his scooter left in the line of a walk: a step aside and past it', async () => {
  const w = world(); w.add(0.4, 1.4, 1.2, 0.1, 0); w.look(); w.ctx.solid.frames = 1000; hall(w); w.ctx.indoorTrip.site = null;
  let there = null; w.ctx.tripWalk([{ x: 0, y: 0.1, z: 3 }]).then(() => { there = true; }, () => { there = false; });
  await walk(w, 8);
  assert.strictEqual(there, true);
});

// Files that put him somewhere themselves (state.botPos = ...). All of them go through the one check in the frame loop. A new
// one: does it have to? Walk him there (state.targetPos, tripWalk) instead. If it must, add it here with its reason.
// (workshopbuilding.js, the fifth: workshopAfterLoad, a save from inside starts at the building's door, before the first frame)
// (scene.js: 2 of its 10 are the step along the shore at the edge of the ice, iceShoreStep, as long as a step of his)
// (liftsolid.js: lsCartFrame, right after that check, takes a step of his back when what he pushes would go into something)
// (planehaul.js, planetrip.js: his steps along the trailer's deck and ramp and round a wing, eased, and the pickup he backs)
// (escooter.js: a step of 30 cm at its dock, to where the bar and the cable are within his reach, scooterStepTo)
// (sitemigrate.js: both while a save loads, before anything is drawn: the old map's, and with the farm that comes down to the meadow)
// (kelo-clips.js: out of his bed his feet come down beside it, less than a step from where he stood when he got in, keloBedPose)
// (plants.js: up to the panel, the last step of at most 25 cm that his walk leaves, eased, with his turn, plantAtPanel)
// (assembly.js: the last step to the airplane's tail, at most 40 cm, eased, planeStepIn: he was put there in one frame before)
// (fuelhose.js: the last step to a vehicle's filler and the same step back, under 0.8 m, eased, only where solidStandSpot has room for him, fuelStep: his walk ends that far off a machine)
// (farmbarnwork.js: off the barn's ladder at the spot his feet have climbed to; a step of 20 to 45 cm to or from a bale or the headlocks, eased, farmStepBack; the last half step on to where he works, at a step's pace, farmStepIn; and to the ladder's foot when a job breaks off while he is up in the loft)
// (farmmilk.js: sideways along the filling bench with the crate in his hands, at most 1.3 m, eased, at 0.55 m/s, only where the way is clear, farmMilkCarry: walking he would turn from the bench)
// (bikehand.js: round the bike's front wheel with the bike in his hands, 1.2 u/s at most, only where bikeWayFree found room for him and it: by his walk, that takes wide bends, he was not beside it)
// (farmpick.js: off the orchard ladder at the spot his feet have climbed down to, farmPickClimb)
// (hobbyplay.js, startSkating: onto the skateboard, the ride itself at 2.5 u/s at most along a stretch hobbyPavedRun found free, and the step of 0.8 u off it, eased: a board that rolls is not a walk)
const WRITERS = { 'hobbyplay.js': 3, 'farmpick.js': 1, 'bikehand.js': 2, 'farmmilk.js': 1, 'farmbarnwork.js': 5, 'assembly.js': 3, 'fuelhose.js': 2, 'basements.js': 3, 'benchtools.js': 1, 'blasting.js': 1, 'escooter.js': 2, 'farm.js': 2, 'farmland.js': 1, 'forklift.js': 3, 'garage.js': 1, 'garagehall.js': 2, 'grading.js': 1, 'interiors.js': 2, 'kelo-clips.js': 2, 'latrip.js': 3, 'liftsolid.js': 2, 'lowloader.js': 2, 'motion.js': 2, 'planehaul.js': 2, 'planetrip.js': 2, 'plants.js': 1, 'projects.js': 1, 'scene.js': 10, 'shopmaker.js': 1, 'sitemigrate.js': 2, 'town.js': 2, 'trips.js': 1, 'vehicles.js': 5, 'welding.js': 3, 'workshopbuilding.js': 5, 'workshopnorth.js': 7 };
test('no new file moves him by itself', () => {
  const now = {};
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'js')).filter(n => n.endsWith('.js') && n !== 'solid.js')) { const n = (JS(f).match(/state\.botPos(\.[xz])? [-+]?= /g) || []).length; if (n) now[f] = n; }
  for (const f in now) assert.ok(now[f] <= (WRITERS[f] || 0), `${f} writes his place ${now[f]} times, ${WRITERS[f] || 0} known`);
});
test('the check runs once a frame, after his place is known and before he is drawn', () => {
  const s = JS('scene.js'), at = s.indexOf('solidFrame()'); assert.ok(at > s.indexOf('updateIndoorTrip(t)') && at < s.indexOf('finishKeloPose(t)'));
});
test('grass tufts and wild flowers, which have no name, are not in his way; a wall beside them is', () => {
  for (const fx of ['grass', 'flowers', 'splitting']) {
    const w = world(), m = w.add(2, 1, 0.4, 0, 2); m.userData.fx = fx; w.look(); w.put(0, 0);
    let p; for (let i = 0; i < 80; i++) p = w.put(0, w.ctx.state.botPos.z + 0.05);
    if (fx === 'splitting') assert.ok(p.z < 1.51, `through a solid thing: ${p.z}`); else assert.ok(p.z > 3.9, `held up by ${fx}: ${p.z}`);
  }
});
test('walking along a wall with room beside him he eases away from it; in a narrow passage he stays in the middle', () => {
  const w = world(); w.add(20, 2, 0.1, 0, 0.36); w.look(); w.ctx.keloSim = w.ctx.keloSim || {}; w.ctx.keloSim.walking = true;
  let p = w.put(-3, 0), most = 0;
  for (let i = 0; i < 60; i++) { const z = w.ctx.state.botPos.z, x = w.ctx.state.botPos.x; p = w.put(x + 0.06, z); most = Math.max(most, Math.abs(p.z - z)); }
  assert.ok(0.31 - p.z >= w.ctx.SOLID.EASE - 0.01, `still ${0.31 - p.z} from it`); assert.ok(most <= 0.0151 + 1e-6, `a hop of ${most}`);
  const n = world(); n.add(20, 2, 0.1, 0, 0.39); n.add(20, 2, 0.1, 0, -0.39); n.look(); n.ctx.keloSim = n.ctx.keloSim || {}; n.ctx.keloSim.walking = true; n.put(-3, 0);
  for (let i = 0; i < 80; i++) p = n.put(n.ctx.state.botPos.x + 0.06, n.ctx.state.botPos.z);
  assert.ok(p.x > 1.7 && Math.abs(p.z) < 0.02, `${p.x}, ${p.z}`);
});
test('a pickup he has just parked goes into the list his way is planned by; a machine with its own box does not go in twice', () => {
  for (const boxed of [false, true]) {
    const w = world('this.vehicleMeshes = typeof vehicleMeshes === "undefined" ? {} : vehicleMeshes;'), m = w.add(6, 1.6, 2, 3, 0); w.ctx.vehicleMeshes = { p: m }; w.look();
    w.ctx.keloGroup.position.set(-2, 0, 0); w.ctx.state.botPos = { x: -2, z: 0 }; w.ctx.performance.now = () => Date.now(); w.tick(5000);
    m.position.x = 4; w.look(); w.ctx.solid.frames += 12;   // (it stood still 12 frames ago)
    if (boxed) w.ctx.worldObstacles.push({ x: 4, z: 0, r: 1, parkedMachine: 'p' });
    w.ctx.state.riding = 'p'; w.ctx.solidYardFrame(); w.ctx.state.riding = null;
    for (let i = 0; i < 400; i++) w.ctx.solidYardFrame();
    const n = w.ctx.worldObstacles.filter(o => o.drawn).length; if (boxed) assert.strictEqual(n, 0); else assert.ok(n > 10, `${n} circles`);
  }
});
test('the e-scooter he wheels is no thing in his way where it stood: not when the look round began before he took hold of it either', () => {
  const w = world('this.vehicleMeshes = typeof vehicleMeshes === "undefined" ? {} : vehicleMeshes; var inHand = null; function scooterInHand() { return inHand; } this.hold = m => { inHand = m; };'), m = w.add(1.4, 1.2, 0.4, 3, 0); w.ctx.vehicleMeshes = { s: m }; w.look();
  w.ctx.keloGroup.position.set(0, 0, 0); w.ctx.state.botPos = { x: 0, z: 0 }; w.ctx.performance.now = () => Date.now(); w.tick(5000); w.ctx.solid.frames += 12;
  const drawn = n => { for (let i = 0; i < n; i++) w.ctx.solidYardFrame(); return w.ctx.worldObstacles.filter(o => o.drawn).length; };
  assert.ok(drawn(400) > 2, 'it stands there');
  w.ctx.hold(m); assert.strictEqual(drawn(400), 0, 'in his hands: gone at once, not 4 s later');
  w.ctx.hold(null); assert.ok(drawn(400) > 2, 'set down');
});
test('what stops him outdoors is known to his planner at once, however lately it came there', () => {
  const w = world(), m = w.add(3, 2, 0.4, 0, 9); w.look(); w.put(0, 0); m.position.z = 1.4; w.look(); w.ctx.solid.frames += 60;
  const list = () => { for (let i = 0; i < 300; i++) w.ctx.solidYardFrame(); return w.ctx.worldObstacles.filter(o => o.drawn && o.z < 3).length; };
  assert.strictEqual(list(), 0, 'moved a second ago: not yet in the list');
  for (let i = 0; i < 40; i++) w.put(0, w.ctx.state.botPos.z + 0.05); assert.ok(w.ctx.state.botPos.z < 1.0);
  assert.ok(list() > 4);
});
test('a door that stands open across his way is known to his planner while it holds him, and forgotten after; one that moves is not', () => {
  const w = world(), leaf = w.add(3, 2, 0.1, 0, 1.4); leaf.userData.solidDoor = true; w.look(); w.put(0, 0); w.ctx.solid.frames += 100;
  const list = () => { for (let i = 0; i < 300; i++) w.ctx.solidYardFrame(); return w.ctx.worldObstacles.filter(o => o.drawn && o.z < 3).length; };
  const press = n => { for (let i = 0; i < n; i++) w.put(0, w.ctx.state.botPos.z + 0.05); };
  assert.strictEqual(list(), 0); press(25); assert.strictEqual(list(), 0, 'touched only now');
  press(60); assert.ok(list() > 4, 'it holds him');
  w.tick(7000); w.put(0, 0); assert.strictEqual(list(), 0, 'forgotten');
});
test('beside something at the height of his hands that arm gives way, the other does not; low or far off neither; turning on the spot both', () => {
  const arms = (h, z, speed) => { const w = world('this.solidArmRoom = solidArmRoom;'); w.add(20, h, 0.4, 0, z); w.look(); w.put(0, 0); w.ctx.keloGroup.rotation.y = Math.PI / 2; w.ctx.solidArmRoom(speed); const r = w.ctx.solidArmRoom(speed); return [r.l, r.r]; };
  const past = arms(1.4, 0.56, 1.8), one = Math.max(...past), other = Math.min(...past);   // (he walks along +x, its face 0.36 from his middle)
  assert.strictEqual(one, 1); assert.strictEqual(other, 0);
  assert.deepStrictEqual(arms(0.6, 0.56, 1.8), [0, 0], 'knee-high'); assert.deepStrictEqual(arms(1.4, 1.2, 1.8), [0, 0], 'far off');
  assert.ok(Math.min(...arms(1.4, 0.56, 0)) > 0.9, 'turning');
});
test('a deck over low ground is no wall to his planner, a post on it is, and so is its side from below', () => {
  const plan = post => {
    const w = world('keloFloorAt = (x, z) => (Math.abs(x) <= 4 && z >= 1 && z <= 2.9 ? 0.2 : z > 1 ? -1.5 : 0);');
    w.add(8, 0.15, 1.9, 0, 1.95, 0.125); if (post) w.add(0.4, 1, 0.4, 1, 2.2, 0.7); w.look(); w.put(0, -1);
    for (let i = 0; i < 400; i++) w.ctx.solidYardFrame();
    return w.ctx.worldObstacles.filter(o => o.drawn);
  };
  const on = l => l.filter(o => Math.abs(o.x) < 3.8 && o.z > 1.1 && o.z < 2.8);
  assert.strictEqual(on(plan(false)).length, 0, 'the deck he walks on');
  const l = on(plan(true)); assert.ok(l.length > 0 && l.every(o => Math.hypot(o.x - 1, o.z - 2.2) < 0.6), JSON.stringify(l));
});

test('out of a vehicle that towed one: the trailer behind it is listed where it stands now, not where it was a moment ago', () => {
  const w = world('var vehicleMeshes = {}; this.vehicleMeshes = vehicleMeshes; this.solidNear = solidNear;'), tow = w.add(5, 2, 3, 0, 0), trailer = w.add(3, 2, 12, 0, 14);
  Object.assign(w.ctx.vehicleMeshes, { tow, trailer }); w.look(); w.ctx.state.riding = 'tow'; w.put(0, 0);
  trailer.position.x = 6; w.ctx.scene.updateMatrixWorld(true); w.ctx.solidScanFrame = () => false;   // (a slow machine: the round over everything has not come to it)
  const at = x => w.ctx.solidNear(x - 0.5, 0.4, 13, x + 0.5, 1.6, 15, []).length;
  w.ctx.state.riding = null; w.put(3.5, 0);
  assert.equal(at(-1), 0, 'gone from where it was'); assert.equal(at(6), 1, 'there where it is');
});
test('the edge of a floor more than a step high is known to his planner, that of a low one is not (the porch\'s upper step, the weighbridge)', () => {
  const edge = high => {
    const w = world(`keloFloorAt = (x, z) => (Math.abs(x) <= 1 && z >= 2 && z <= 4 ? ${high} : 0);`);
    w.add(2, high, 2, 0, 3); w.look(); w.put(0, -1); for (let i = 0; i < 400; i++) w.ctx.solidYardFrame();
    return w.ctx.worldObstacles.filter(o => o.drawn);
  };
  const l = edge(0.52), by = (x, z) => l.some(o => Math.hypot(o.x - x, o.z - z) < 0.3);
  for (const p of [[-1, 3], [1, 3], [0, 2], [0, 4]]) assert.ok(by(...p), 'known at ' + p);
  assert.ok(!by(0, 3), 'its middle is free'); assert.strictEqual(edge(0.28).length, 0, 'a low one he steps up on to');
  // (a crack between two pieces of it is no edge)
  const w = world('keloFloorAt = (x, z) => (Math.abs(x) <= 6 && z >= -6 && z <= 6 && Math.abs(z - 1.1) > 0.1 ? 3 : 0);'); w.add(12, 3, 7, 0, -2.5); w.add(12, 3, 4.8, 0, 3.6); w.look(); w.put(0, -1); for (let i = 0; i < 400; i++) w.ctx.solidYardFrame();
  assert.strictEqual(w.ctx.worldObstacles.filter(o => o.drawn && Math.abs(o.x) < 4 && Math.abs(o.z - 1.1) < 1).length, 0, 'the crack');
});
test('a staff door\'s leaf is known to his planner where it will stand open, shut as it is; the doorway beside it is free', () => {
  const w = world(`var WS_DOOR = { swing: 1.5 }, host = new THREE.Group(), leaf = new THREE.Group(); scene.add(host); host.add(leaf); leaf.position.set(-0.75, 0, 2); leaf.userData.wsOut = 1;
    var WS_DOOR_LIST = [{ kind: 'man', part: leaf }, { kind: 'roll', part: leaf }]; function wsDoorLeafLocal() { return { max: { x: 1.42 } }; }`);
  w.add(0.2, 1, 0.2, 9, 9); w.look(); w.put(0, -1); for (let i = 0; i < 400; i++) w.ctx.solidYardFrame();
  const l = w.ctx.worldObstacles.filter(o => o.drawn && Math.abs(o.x) < 3);
  assert.ok(l.length >= 5 && l.every(o => o.x < -0.6 && o.z > 2.3), JSON.stringify(l)); assert.ok(Math.max(...l.map(o => o.z)) > 3.35, 'to its very end');
});
