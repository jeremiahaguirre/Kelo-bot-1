'use strict';
// Asked by chat in LA without LA in the sentence: he answered that he did not know what "surfing" means and went on to his coffee.
// Every place and pastime LA has, said as Jeremiah would, there and on the train there; at home nothing changes
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const ASKS = [
  ['go swimming', 'beach', 'coast:beach'], ['go for a swim', 'beach', 'coast:beach'], ['swim in the ocean', 'beach', 'coast:beach'], ['take a dip in the sea', 'beach', 'coast:beach'],
  ['go surfing', 'pacificSurf', 'coast:pacificSurf'], ['catch some waves', 'pacificSurf', 'coast:pacificSurf'], ['rent a surfboard', 'pacificSurf', 'coast:pacificSurf'],
  ['go to the surf shop', 'pacificSurf', 'shop:pacificSurf'], ['buy a surfboard', 'pacificSurf', 'shop:pacificSurf'],
  ['get a pretzel', 'pierPretzels', 'coast:pierPretzels'], ['eat a pretzel on the pier', 'pierPretzels', 'coast:pierPretzels'], ['get a lemonade', 'pierLemonade', 'coast:pierLemonade'],
  ['look at the tackle shop', 'pierTackle', 'coast:pierTackle'], ['have an ice cream', 'iceCream', 'coast:iceCream'], ['go get some ice cream', 'iceCream', 'coast:iceCream'],
  ['go to the food trucks', 'parkTrucks', 'city:parkTrucks'], ['get a taco', 'parkTrucks', 'city:parkTrucks'], ['go to the food stalls', 'foodStalls', 'coast:foodStalls'], ['get something to eat', 'foodStalls', 'coast:foodStalls'], ['have lunch', 'foodStalls', 'coast:foodStalls'],
  ['ride a bike', 'bikeRental', 'coast:bikeRental'], ['rent a bike', 'bikeRental', 'coast:bikeRental'], ['go for a bike ride', 'bikeRental', 'coast:bikeRental'], ['buy a helmet', 'bikeRental', 'shop:bikeRental'],
  ['ride the ferris wheel', 'wheel', 'coast:wheel'], ['go on the wheel', 'wheel', 'coast:wheel'], ['ride the roller coaster', 'coaster', 'coast:coaster'], ['go on the rollercoaster', 'coaster', 'coast:coaster'], ['ride the carousel', 'carousel', 'coast:carousel'],
  ['go to the arcade', 'arcade', 'coast:arcade'], ['play some video games', 'arcade', 'coast:arcade'], ['go up to the observation deck', 'pierObs', 'pier:obs'], ['walk to the end of the pier', 'wheel', 'pier:end'], ['go to the pier', 'wheel', 'coast:wheel'],
  ['go to Sunset Threads', 'sunsetThreads', 'shop:sunsetThreads'], ['buy some clothes', 'sunsetThreads', 'shop:sunsetThreads'], ['go shopping', 'sunsetThreads', 'shop:sunsetThreads'], ['go to Bright Byte', 'brightByte', 'shop:brightByte'], ['visit Casa Luz', 'casaLuz', 'shop:casaLuz'],
  ['go to Star Lane Souvenirs', 'starLane', 'shop:starLane'], ['buy a souvenir', 'starLane', 'shop:starLane'], ['go to the beach shop', 'beachGear', 'shop:beachGear'],
  ['go to the car dealer', 'motors', 'motors:lounge'], ['go to Pacific Motors', 'motors', 'motors:lounge'], ['shop at Pacific Motors', 'motors', 'shop:motors'],
  ['see your star', 'keloStar', 'studio:star'], ['go to the walk of fame', 'keloStar', 'studio:star'], ['go to an audition', 'casting', 'studio:act'], ['act in a movie', 'casting', 'studio:act'], ['go to the casting office', 'casting', 'studio:act'],
  ['go to the studios', 'studioGate', null], ['look at the backlot', 'backlot', null], ['go to the sound stage', 'stage2', null], ['go to costume and make-up', 'costume', null],
  ['go to the penthouse', 'penthouse', 'downtown:penthouse'], ['buy the penthouse', 'penthouse', 'penthouse:buy'], ['go to the sky lounge', 'skyLounge', 'downtown:skyLounge'], ['work at the office', 'officeTower', 'city:officeTower'], ['do an office shift', 'officeTower', 'city:officeTower'],
  ['go to the bank', 'bank', 'city:bank'], ['get a coffee', 'cafe', 'city:cafe'], ['go to the cafe', 'cafe', 'city:cafe'], ['go to Café Solana', 'cafe', 'city:cafe'], ['go to the park', 'park', 'city:park'], ['sit in the park', 'park', 'city:park'],
  ['go to the beach', 'beach', null], ['go to the ocean', 'beach', null], ['go downtown', 'plaza', null], ['go to the station', 'station', null]
];
const PLACES = [...new Set(ASKS.map(a => a[1]))];
function game(phase) {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [], KELO_LEG_Y = 1, KELO_THIGH_R = 0.1, LA_GAIT = 'g'; function laOnReady() {}
    var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = { phase: '${phase}', busy: false }, state = { moodTitle: 'Walking', speechBubble: '', unlockedFeatures: { laExpansion: true }, vehicles: [], vocabulary: {}, chatLog: [], mailbox: [] };
    function laWait() { return Promise.resolve(); } function laTripPhase() { return laTrip.phase; } function renderAllUI() {} function savePersistentBrainState() {}`);
  ['js/latrain.js', 'js/lalife.js', 'js/conversation.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `var laWorld = ${phase === 'la' ? `{ places: Object.fromEntries(${JSON.stringify(PLACES)}.map(id => [id, { id, name: id }])) }` : 'null'}, went = null, homeward = 0; laErrand = (id, kuber, foot, word, act) => { went = [id, act]; return Promise.resolve(true); }; laTripReturn = () => { homeward++; };`);
  return ctx;
}
const ask = (ctx, m) => runInCtx(ctx, `(() => { went = null; const r = parseChatActionRequest(${JSON.stringify(m)}); if (!r) return null; if (chatLaAway()) r.run(); return { went, reply: r.reply, label: r.label, now: r.now }; })()`);
const WAYS = [m => m, m => m.toLowerCase(), m => m[0].toUpperCase() + m.slice(1) + '.', m => 'please ' + m, m => m + ' please', m => 'can you ' + m + '?', m => 'could you please ' + m, m => 'Kelo, ' + m, m => 'hey Kelo, ' + m + '!', m => 'I want you to ' + m, m => "let's " + m];

test('in LA and on the train there, all it has is found without LA in the sentence', () => {
  for (const phase of ['la', 'riding-out']) {
    const ctx = game(phase);
    for (const [m, id, act] of ASKS) for (const way of WAYS) {
      const r = ask(ctx, way(m)); assert.ok(r, `${phase}: ${way(m)}`);
      assert.deepEqual([...(r.went || [])], [id, act], `${phase}: ${way(m)}`); assert.equal(r.now, true);
      assert.match(r.reply, phase === 'la' ? /^On my way to / : /still coming in on the train/);
    }
  }
});
test('nothing LA has is missing from the list: every activity its builders add, every place', () => {
  const acts = new Set(ASKS.map(a => a[2])), all = [];
  const coast = src('lacoast.js').match(/\[\['wheel', 0\.8, laRideWheel\].*?\]\]/)[0], town = src('ladowntown.js').match(/\[\['cafe', 0\.9, laCoffee\].*?\]\]/)[0];
  for (const m of coast.matchAll(/\['(\w+)', /g)) all.push('coast:' + m[1]); for (const m of town.matchAll(/\['(\w+)', /g)) all.push('city:' + m[1]);
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'js')).filter(q => /^la/.test(q))) for (const m of src(f).matchAll(/(?:laAddActivity\(|key: )'((?:pier|downtown|motors|studio):\w+)'/g)) all.push(m[1]);
  assert.ok(all.length >= 22, String(all.length));
  for (const k of all) assert.ok(acts.has(k), k);
  for (const f of ['lacoast.js', 'ladowntown.js', 'lastudio.js', 'lamotors.js', 'lahollywood.js']) for (const m of src(f).matchAll(/laPlace\(W, '(\w+)'/g)) assert.ok(PLACES.includes(m[1]), m[1]);
});
test('go home: the train home, at once in LA, after the train there has come in', async () => {
  for (const m of ['go home', 'come home', 'please come back home', 'can you go home?', 'Kelo, go back home', 'take the train home', 'get home', "let's go home"]) {
    const ctx = game('la'), r = ask(ctx, m); assert.ok(r, m); assert.match(r.reply, /train home/, m); await new Promise(q => setTimeout(q, 0)); assert.equal(runInCtx(ctx, 'homeward'), 1, m);
  }
  const ctx = game('riding-out'), r = ask(ctx, 'go home'); assert.match(r.reply, /still on the train to LA/); assert.equal(runInCtx(ctx, 'homeward'), 0);
  runInCtx(ctx, `laTrip.phase = 'la'; laWorld = { places: {} };`); await new Promise(q => setTimeout(q, 700)); assert.equal(runInCtx(ctx, 'homeward'), 1, 'and he goes when he is there');
});
test('what is no request, or about home, is not taken for one', () => {
  const ctx = game('la');
  for (const m of ['The beach is lovely', 'I went to the bank today', "don't go to the beach", 'have fun at the pier', 'have you been to the pier', 'do you like the park?', 'go surfing tomorrow', 'I had a great coffee', 'see you at the station'])
    { const r = ask(ctx, m); assert.ok(!r || !r.went, m); }
  for (const m of ['check the mail', 'water the plants in the garden', 'read a book on the sofa', 'fill up the pickup truck', 'print me a wheel', 'dig at the beach']) { const r = ask(ctx, m); assert.ok(!r || !r.went, m); }
});
test('at home, and on the way to the train, everything stays as it was', () => {
  for (const phase of ['home', 'to-station']) {
    const ctx = game(phase);
    for (const [m] of ASKS) for (const way of WAYS) assert.equal(runInCtx(ctx, `chatLaAsk(${JSON.stringify(way(m))})`), null, `${phase}: ${way(m)}`);
    assert.equal(runInCtx(ctx, `chatLaAsk('go home')`), null);
  }
});
test('dark, a storm or a flat sea: he says so and does not go; a swim in the lake is the one at home', () => {
  const ctx = game('la'); runInCtx(ctx, `var why = ''; laSurferNo = () => why; goSwimming = () => true;`); assert.deepEqual([...ask(ctx, 'go swimming').went], ['beach', 'coast:beach']);
  runInCtx(ctx, `why = 'It’s too dark to surf.'`); let r = ask(ctx, 'go for a swim'); assert.equal(r.went, null); assert.match(r.reply, /too dark to swim/); assert.match(ask(ctx, 'go surfing').reply, /too dark to surf/);
  runInCtx(ctx, `why = 'The sea is flat today. No surfing.'`); r = ask(ctx, 'go for a swim'); assert.equal(r.went, null); assert.doesNotMatch(r.reply, /surfing/);
  assert.equal(runInCtx(ctx, `chatLaAsk('go for a swim in the lake')`), null);
});
test('a place he cannot get to yet is said so', () => {
  const ctx = game('la'); runInCtx(ctx, 'delete laWorld.places.keloStar'); const r = ask(ctx, 'see your star'); assert.equal(r.went, null); assert.match(r.reply, /no star/);
});
test('asked in LA, the bike there is meant and not the one at home', async () => {
  const ctx = game('la'); runInCtx(ctx, `var said = [], used = 0; parseUseRequest = () => { used++; return { candidate: {} }; }; answerUseRequest = () => { used += 10; }; sayToVisitor = t => said.push(t); talkRunTrackedAction = (l, f) => f();`);
  await runInCtx(ctx, `respondToVisitor('v', 'ride a bike')`);
  assert.deepEqual([...runInCtx(ctx, 'went')], ['bikeRental', 'coast:bikeRental']); assert.equal(runInCtx(ctx, 'used'), 0);
});
test('a shop that is shut: he says when it opens and goes then; after closing he says so and does not go', async () => {
  const rooms = src('lafronts.js').match(/const LA_FR_ROOMS = \{[\s\S]*?\n\};/)[0], open = src('lafronts.js').match(/const LA_WORK_HOURS = [\s\S]*?function laFrOpen\(.*\n/)[0];
  for (const phase of ['la', 'riding-out']) {
    const ctx = game(phase); runInCtx(ctx, `var hour = 9.1; function laFrHour() { return hour; } ${rooms}\n${open}`);
    let r = ask(ctx, 'go to bright byte please'); assert.equal(r.went, null, phase); assert.match(r.reply, /^Bright Byte doesn't open until 10\. I'll go/);
    runInCtx(ctx, `hour = 10; laTrip.phase = 'la'; laWorld = laWorld || { places: {} };`); await new Promise(q => setTimeout(q, 1200)); assert.deepEqual([...runInCtx(ctx, 'went')], ['brightByte', 'shop:brightByte'], phase);
    r = ask(ctx, 'go to bright byte'); assert.ok(r.went); assert.doesNotMatch(r.reply, /open/);
    runInCtx(ctx, 'hour = 21.5'); r = ask(ctx, 'go to the surf shop'); assert.equal(r.went, null); assert.match(r.reply, /^The surf shop is shut for today/); assert.ok(ask(ctx, 'get a pretzel').went);
    // every place with opening hours, a minute before it opens and a minute after it shuts
    const by = new Map(ASKS.filter(a => runInCtx(ctx, `Boolean(laHours('${a[1]}'))`)).map(a => [a[2], a])); assert.equal(new Set([...by.values()].map(a => a[1])).size, runInCtx(ctx, 'Object.keys({ ...LA_FR_ROOMS, ...LA_WORK_HOURS }).length'));
    for (const [m, id] of by.values()) {
      const [from, to] = runInCtx(ctx, `laHours('${id}')`); runInCtx(ctx, `hour = ${from} - 0.02`); r = ask(ctx, m); assert.equal(r.went, null, m); assert.match(r.reply, new RegExp(`doesn't open until ${from}\\.`), m);
      if (to < 24) { runInCtx(ctx, `hour = ${to} + 0.02`); r = ask(ctx, m); assert.equal(r.went, null, m); assert.match(r.reply, /shut for today/, m); }
      runInCtx(ctx, `hour = ${from} + 0.02; laLifeNow.whenOpen = null`); assert.ok(ask(ctx, m).went, m);
    }
    // his own choice goes by the same table: no casting, office or car dealer at night
    runInCtx(ctx, 'hour = 22'); for (const place of ['casting', 'officeTower', 'motors', 'arcade']) { const v = h => runInCtx(ctx, `hour = ${h}; laOpenNow({ key: 'x:${place}', place: '${place}' })`); assert.equal(v(place === 'arcade' ? 9.9 : 22), 0, place); assert.equal(v(12), 1, place); }
  }
});
test('two shops asked for before they open: the last one counts; gone home by then, nothing is left of it', async () => {
  const ctx = game('la'); runInCtx(ctx, `var open = false; function laFrHour() { return 8; } function laFrOpen() { return open; } function laHours() { return [10, 22]; }`);
  ask(ctx, 'go to bright byte'); ask(ctx, 'go to casa luz'); runInCtx(ctx, 'open = true'); await new Promise(q => setTimeout(q, 1200)); assert.equal(runInCtx(ctx, 'went')[0], 'casaLuz');
  runInCtx(ctx, 'open = false; went = null'); ask(ctx, 'go to bright byte'); runInCtx(ctx, `laTrip.phase = 'home'; open = true`); await new Promise(q => setTimeout(q, 1200)); assert.equal(runInCtx(ctx, 'went'), null);
});
