const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/conversation.js in its own context, with the activity functions it checks for stubbed
function loadConversation() {
  const ctx = {
    console,
    state: { mailbox: [{ id: 1 }], unlockedFeatures: { laExpansion: true } },
    pickUpMail: () => true, putAwayItems: () => true, tendShop: () => true, workshopOnMyOwn: () => true,
    farm2StartGoal: () => true, digAt: () => true, chooseDigSpot: () => ({ x: 0, z: 0 }), laTripStart: () => true,
    laUnlocked: () => true, laTripPhase: () => 'home', keloExploreToDiscover: () => true, eatSomething: () => true
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'conversation.js'), 'utf8'), ctx);
  return ctx;
}

test('chat: only requests start activities; remarks get answered', () => {
  const c = loadConversation();
  const remarks = [
    'I watched a great film last night.',
    'Your garden looks lovely.',
    'Thanks for the letters.',
    'film the sunset for me',
    'My sister is acting in a play.',
    'I had a great time at the pier.',
    'The farm smells like rain today',
    // negations and remarks the review found acted on
    'Do not dig',
    'You should never dig there',
    "Let's not go to LA",
    "Don't go to LA, please",
    'Have fun at the pier',
    'Have a great time in Hollywood',
    'have you been to the pier',
    'do you like the garden',
    'will you ever explore',
    'the post office is closed today, please stay home',
    'Garden looks lovely today'
  ];
  for (const m of remarks) assert.equal(c.parseChatActionRequest(m), null, m);

  const requests = [
    ['Please check the mail', /Post Office/],
    ['Kelo, tend your shop', /shop/],
    ['go water the plants in the garden', /garden/],
    ['Could you dig somewhere new', /Digging/],
    ['I want you to audition at the studio lot', /audition/i],
    ["let's go to LA", /LA/],
    ['I need you to check the mail', /Post Office/],
    ['Mind checking the mail', /Post Office/],
    ['Time for a trip to LA', /LA/],
    ['hey Kelo, please dig somewhere new', /Digging/]
  ];
  for (const [m, label] of requests) {
    const r = c.parseChatActionRequest(m);
    assert.ok(r, m);
    assert.match(r.label, label, m);
  }
  // a question is answered, not acted on, unless it politely asks him to do something
  for (const q of ['do you like the garden?', 'can you believe it?', 'will you ever dig?', 'could you not dig?', 'have you been to LA?', 'would you like a snack?'])
    assert.equal(c.parseChatActionRequest(q), null, q);
  for (const [q, label] of [['Can you check the mail?', /Post Office/], ['can you dig?', /Digging/], ['Kelo, could you please tend your shop?', /shop/], ['would you farm the field?', /farm/]]) {
    const r = c.parseChatActionRequest(q);
    assert.ok(r, q);
    assert.match(r.label, label, q);
  }
});

test('chat: farm, garden and have a snack are requests again; their remarks are not', () => {
  const c = loadConversation();
  for (const [m, label] of [['farm the field', /farm/], ['Garden for a bit', /garden/], ['have a snack', /eat/], ['Kelo, have some lunch', /eat/], ['please garden today', /garden/]]) {
    const r = c.parseChatActionRequest(m);
    assert.ok(r, m);
    assert.match(r.label, label, m);
  }
  for (const m of ['Have fun at the pier', 'Garden looks lovely today', 'farm is huge', "don't farm the field", 'never have a snack before dinner'])
    assert.equal(c.parseChatActionRequest(m), null, m);
});

test('chat: remarks after farm/garden, time to come, invitations and things already done are not acted on', () => {
  const c = loadConversation();
  for (const m of ['Garden now looks lovely', 'Farm this year was great', 'farm for a living is tough', 'garden today is so green',
    'Will you go to LA someday?', 'have breakfast with me tomorrow', 'Could you dig tomorrow?', 'go to LA later', 'have lunch with me',
    'I already did check the mail', 'one day go to LA'])
    assert.equal(c.parseChatActionRequest(m), null, m);
  // still requests
  for (const [m, label] of [['garden now', /garden/], ['farm this field', /farm/], ['farm for a bit', /farm/], ['garden for an hour please', /garden/]]) {
    const r = c.parseChatActionRequest(m);
    assert.ok(r, m);
    assert.match(r.label, label, m);
  }
  // in LA, lunch at the pier is lunch
  c.laTripPhase = () => 'la';
  const r = c.parseChatActionRequest('have lunch at the pier');
  assert.ok(r);
  assert.match(r.label, /eat/);
});

test('chat: the pier means LA only when LA is named or he is there (home has a ferry pier)', () => {
  const c = loadConversation();
  assert.equal(c.parseChatActionRequest('go to the pier'), null);
  assert.equal(c.parseChatActionRequest('could you walk out on the pier'), null);
  const la = c.parseChatActionRequest('go to the pier in LA');
  assert.ok(la);
  assert.match(la.label, /train to LA/);
  c.laTripPhase = () => 'la';
  const there = c.parseChatActionRequest('go to the pier');
  assert.ok(there);
  assert.match(there.label, /pier/);
});

test('chat: a chip is done when the action ran (digAt found/dug), blocked on a reason string', async () => {
  const c = loadConversation();
  const statuses = [];
  c.talkAddAction = (label) => ({ label });
  c.talkSetStatus = (chip, st, note) => statuses.push([st, note || '']);
  c.keloIsFree = () => true;
  for (const r of ['dug', 'found', true, undefined, 'busy', 'needs-shovel', 'waiting', 'rejected', false]) {
    c.talkRunTrackedAction('x', () => r, 'v');
  }
  await new Promise(res => setTimeout(res, 20));
  const final = statuses.filter(x => x[0] !== 'doing').map(x => x[0]);
  assert.deepEqual(final, ['done', 'done', 'done', 'done', 'blocked', 'blocked', 'blocked', 'blocked', 'blocked']);
  assert.match(statuses.filter(x => x[0] === 'blocked')[0][1], /busy/);
});

test('chat: something to do in his penthouse is an ask, a question about it or a remark is not', async () => {
  const c = loadConversation(); let wish = null; c.penthouseOwned = () => true; c.laPhWish = t => (wish = t); c.window = {}; c.laTripStart = why => (c.trip = why, true);
  for (const m of ['Play the piano in your penthouse!', 'Kelo, can you watch a film in the penthouse?', 'please go up to your helipad', 'You should read a book in the penthouse library']) { const a = c.parseChatActionRequest(m); assert.ok(a && /penthouse/.test(a.reply), m); }
  for (const m of ['Is there a piano in your penthouse?', 'I like the piano in your penthouse', "Don't play the piano in the penthouse", 'The view from the helipad is great', 'play the piano']) { const a = c.parseChatActionRequest(m); assert.ok(!a || !/up in my penthouse/.test(a.reply), m); }
  assert.equal(await c.parseChatActionRequest('play the piano in your penthouse').run(), true); assert.match(wish, /piano/); assert.equal(c.window._laWantActivity, 'downtown:penthouse');
  c.penthouseOwned = () => false; assert.match(c.parseChatActionRequest('play the piano in your penthouse').reply, /isn't mine yet/);
});
