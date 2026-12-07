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
    'The farm smells like rain today'
  ];
  for (const m of remarks) assert.equal(c.parseChatActionRequest(m), null, m);

  const requests = [
    ['Please check the mail', /Post Office/],
    ['Kelo, tend your shop', /shop/],
    ['go water the plants in the garden', /garden/],
    ['Could you dig somewhere new', /Digging/],
    ['I want you to audition at the studio lot', /audition/i],
    ["let's go to LA", /LA/]
  ];
  for (const [m, label] of requests) {
    const r = c.parseChatActionRequest(m);
    assert.ok(r, m);
    assert.match(r.label, label, m);
  }
  // a question is answered, not acted on
  assert.equal(c.parseChatActionRequest('Can you check the mail?'), null);
});
