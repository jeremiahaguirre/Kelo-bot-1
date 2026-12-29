'use strict';
// The card says what he does now: the way while he is on it, the step's words once he stands there; and nothing in quotes when he says nothing.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), scene = read('scene.js');
test('a step 120 units off: "Going to" on the way, its own words from there on; a text set meanwhile stands', () => {
  const state = { botPos: { x: 120, z: 0 }, moodTitle: 'x', speechBubble: 'y' }, c = vm.createContext({ state, Math, Object, Date, renderAllUI() {}, keloEveryFrame() {} });
  vm.runInContext(scene.slice(scene.indexOf('const keloStep = {'), scene.indexOf('keloEveryFrame(keloStepFrame)')) + ';globalThis.at = keloStepAt; globalThis.go = keloStepFrame;', c);
  c.at('Unplugging the e-scooter', 'the e-scooter', { x: 0, z: 0 }, 'Off the charger.'); assert.equal(state.moodTitle, 'Going to the e-scooter'); state.botPos.x = 30; c.go(); assert.equal(state.moodTitle, 'Going to the e-scooter'); assert.equal(state.speechBubble, 'y');
  state.botPos.x = 3; c.go(); assert.equal(state.moodTitle, 'Unplugging the e-scooter'); assert.equal(state.speechBubble, 'Off the charger.');
  state.botPos.x = 50; c.at('A', 'b', { x: 0, z: 0 }); state.moodTitle = 'Talking'; c.go(); state.botPos.x = 0; c.go(); assert.equal(state.moodTitle, 'Talking');
  c.at('Here already', 'b', { x: 1, z: 0 }); assert.equal(state.moodTitle, 'Here already');
});
test('no empty quotes on the card, and no helmet he does not wear', () => {
  const line = read('main.js').split('\n').find(l => /const said = /.test(l)), words = s => vm.runInNewContext(line + '\n;words', { state: { speechBubble: s }, stripCoords: t => String(t) });
  assert.equal(words(''), ''); assert.equal(words(undefined), ''); assert.equal(words('Hi.'), '"Hi."');
  { const L = read('additive.js').split('\n').filter(l => /Helmet down/.test(l)); assert.ok(L.every(l => /^\s*if \(hood\) \{/.test(l)), 'said only once faceGearOn has put it on him'); assert.match(read('additive.js'), /const hood = typeof faceGearOn === 'function' && await faceGearOn\(ctx, 'hood'/); } assert.ok(!/speechBubble = ''/.test(read('lasurfer.js')));
});

// The whole game's own code from here on
const { loadBundle } = require('./bundle-sandbox');
const run = loadBundle().run; run('renderAllUI = () => {}; savePersistentBrainState = () => {}; 0');
const own = body => JSON.parse(run(`(() => { const keep = { ...state }, d = Date.now; try { ${body} } finally { Date.now = d; Object.assign(state, keep); keloStep.way = ''; keloAsides.length = 0; } })()`));
test('on his way to the farm the gate is opened, or he stops in the snow: "Going to the farm" goes on after it, and ends as he packs', () => {
  const r = own(`const out = [], c = () => out.push(state.moodTitle); state.botPos = { x: 100, y: 0, z: 0 }; state.speechBubble = '';
    keloStepAt('Packing: eggs', 'the farm', { x: 0, z: 0 }); c(); const back = farmSay('Opening the gate', 'g', 'Chain off.'); keloStepFrame(); c(); back(); keloStepFrame(); c(); state.botPos.x = 1; keloStepFrame(); c(); return JSON.stringify(out);`);
  assert.deepEqual(r, ['Going to the farm', 'Opening the gate', 'Going to the farm', 'Packing: eggs']);
});
test('the gate opened while he stops in the snow: whichever ends first, his way is on the card after both', () => {
  const r = own(`const out = []; for (const first of [0, 1]) { state.moodTitle = 'Going to the farm'; const a = farmSay('Opening the gate'), b = farmSay('Wading through snow again'); if (first) { b(); a(); } else { a(); b(); } out.push(state.moodTitle); } return JSON.stringify(out);`);
  assert.deepEqual(r, ['Going to the farm', 'Going to the farm']);
});
test('to NetNode: he goes there first, and what he says he does there comes as he is there', () => {
  const r = own(`const L = TOWN_LOCATIONS.cyber; Object.assign(state, { isBusy: false, isBuilding: false, isPracticing: false, isCollectingMail: false, botPos: { x: L.x + 200, y: 0, z: L.z } }); directKeloToActivity('cyber', 'Logged on at the NetNode cafe to look up "bees".', 'x');
    const a = [state.moodTitle, state.speechBubble]; state.botPos.x = L.x + 1; keloStepFrame(); const b = [state.moodTitle, state.speechBubble];
    state.botPos.x = L.x + 200; state.moodTitle = 'Looking up bees photos'; keloToNetNode(); const c = state.moodTitle; state.botPos.x = L.x; keloStepFrame(); return JSON.stringify({ a, b, c, d: state.moodTitle });`);
  assert.equal(r.a[0], 'Going to NetNode'); assert.doesNotMatch(r.a[1], /Logged on/); assert.match(r.b[1], /^Logged on/); assert.equal(r.c, 'Going to NetNode'); assert.equal(r.d, 'Looking up bees photos');
});
test('every look-up at NetNode says the way first', () => {
  const bad = []; for (const f of fs.readdirSync(path.join(__dirname, '../js')).filter(f => f.endsWith('.js'))) { const L = read(f).split('\n'); L.forEach((l, i) => { if (/state\.targetPos = .*(cafe|cyber)\.x/.test(l) && L.slice(Math.max(0, i - 6), i).some(q => /currentLocKey = 'cyber'/.test(q)) && !L.slice(i, i + 18).some(q => /walkThere\(|keloToNetNode\(/.test(q))) bad.push(f + ':' + (i + 1)); }); }
  assert.deepEqual(bad, []);
});
test('snow he knows is said every 20 minutes at most; a stray thought not while he works', () => {
  assert.match(read('seasons.js'), /state\.knowsSnow \? SNOW_AGAIN_MS : 90000/); assert.equal(run('SNOW_AGAIN_MS'), 1200000);
  assert.match(read('nextgen-ui.js'), /!state\.speechBubble && \(typeof keloIsFree !== 'function' \|\| keloIsFree\(\)\)\) state\.speechBubble = note/);
});
