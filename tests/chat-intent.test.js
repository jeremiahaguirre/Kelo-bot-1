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
  // a question is answered, not acted on
  assert.equal(c.parseChatActionRequest('Can you check the mail?'), null);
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
