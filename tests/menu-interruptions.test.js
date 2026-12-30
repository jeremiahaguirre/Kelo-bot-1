'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loadBundle} = require('./bundle-sandbox');

function atOffice() {
  const {ctx, run} = loadBundle();
  Object.assign(ctx, {
    renderAllUI(){}, showToast(){}, savePersistentBrainState(){},
    setCarriedObject: undefined, onCompanionParcelArrival: undefined,
    putAwayItems: undefined, lookUpItemUse: undefined, lookUpItemModel: undefined,
    maybeStartHobbyFromItem: undefined
  });
  run(`state.mailbox = []; state.lettersReceived = 0;
    state.isBusy = state.isBuilding = state.isPracticing = state.isCollectingMail = false;
    state.botPos = {...TOWN_LOCATIONS.post_office}`);
  return {ctx,run};
}

test('an opening failure retains the parcel for retry, an hour of his day later', async () => {
  const {ctx,run} = atOffice();
  run("postMail({kind:'message',note:'first'}); postMail({kind:'message',note:'second'})");
  ctx.openParcel = async () => { throw Error('interrupted'); };
  assert.equal(await run('pickUpMail()'),false);
  assert.equal(run('state.mailbox.length'),2);
  assert.equal(run('state.lettersReceived'),0);
  assert.equal(run('state.isCollectingMail'),false);
  assert.equal(await run('pickUpMail()'),false);   // (they rest: no walk for what would not open just now)
  run('mailRests.clear()');
  const notes = [];
  ctx.openParcel = async parcel => { notes.push(parcel.note); };
  assert.equal(await run('pickUpMail()'),true);
  assert.deepEqual(notes,['first','second']);
  assert.equal(run('state.lettersReceived'),2);
});

test('a failed photo opening preserves the full image until retry', async () => {
  const {ctx,run} = atOffice();
  run("postMail({kind:'photo',image:'original',thumbs:['small']}); state.mailbox[0].thumbs=null");
  assert.equal(await run('pickUpMail()'),false);
  assert.equal(run('parcelImages.get(state.mailbox[0].id)'),'original');
  run("state.mailbox[0].thumbs=['small']; mailRests.clear()");
  ctx.decideNextAction = async () => { throw Error('reaction failed'); };
  await run('pickUpMail()');
  assert.equal(run('parcelImages.size'),0);
  assert.equal(run('state.mailbox.length'),0);
  assert.equal(run("state.photoAlbum.filter(p=>p.thumb==='small').length"),1);
});

test('grant is recorded before an asynchronous reaction can fail or a save can replay it', async () => {
  const {ctx,run} = atOffice();
  run("postMail({kind:'gift',name:'Test marble',category:'toy'})");
  let snapshot;
  ctx.decideNextAction = async () => {
    snapshot = run('JSON.stringify([state.mailbox.length,state.lettersReceived])');
    throw Error('reaction interrupted');
  };
  await run('pickUpMail()');
  assert.equal(snapshot,'[0,1]');
  assert.equal(await run('pickUpMail()'),false);
  assert.equal(run("state.toys.filter(t=>t.name==='Test marble').length"),1);
});

test('leaving Life cancels dictation and ignores late callbacks even after reopening', () => {
  const {ctx,run} = loadBundle();
  const mic = new EventTarget(), input = new EventTarget(), events = new EventTarget();
  const host = ctx.document.createElement('div');
  input.value = 'keep'; input.focus = () => {};
  ctx.document.getElementById = id => ({nextGenHost:host,btnNgMic:mic,chatInput:input})[id] || null;
  ctx.document.addEventListener = events.addEventListener.bind(events);
  ctx.document.removeEventListener = events.removeEventListener.bind(events);
  let opens = 0, aborts = 0, late;
  ctx.Event = Event;
  ctx.openKeloMenu = () => opens++;
  ctx.showToast = () => {};
  ctx.SpeechRecognition = class {
    start() { late = this.onresult; }
    abort() { aborts++; }
  };
  run(require('node:fs').readFileSync(require.resolve('../js/nextgen-ui.js'),'utf8'));
  for (const type of ['kelo-menu-closed','kelo-menu-shown','visibilitychange']) {
    mic.dispatchEvent(new Event('click'));
    ctx.document.hidden = type === 'visibilitychange';
    events.dispatchEvent(Object.assign(new Event(type), {detail:{tab:'world'}}));
    ctx.document.hidden = false;
    late({results:[[{transcript:'late'}]]});
    assert.equal(input.value,'keep');
    assert.equal(mic.disabled,false);
  }
  assert.equal(aborts,3);
  assert.equal(opens,0);
});

test('a failed read stays queued, then succeeds without a second delivery', async () => {
  const {ctx,run} = atOffice();
  ctx.readVisitorNote = async () => { throw Error('reader interrupted'); };
  run("postMail({kind:'message',note:'try later'})");
  assert.equal(await run('pickUpMail()'),true);
  assert.equal(run('state.unopenedNotesQueue.length'),1);
  assert.equal(run('state.readNoteIds.length'),0);
  ctx.readVisitorNote = async () => {};
  await run('processNextUnopenedVisitorNote()');
  assert.equal(run('state.unopenedNotesQueue.length'),0);
  assert.equal(run('state.readNoteIds.length'),1);
  assert.equal(run('state.lettersReceived'),1);
});

test('a kit cannot credit the same stock twice if its closing animation fails', async () => {
  const {ctx,run} = atOffice();
  ctx.setTimeout = () => { throw Error('animation interrupted'); };
  run(`state.requestsToUser.push({id:'road',lines:[{id:'line',key:'markpaint',qty:1,supply:true}]});
    postMail({kind:'jobkit',name:'Paint'}).jobKit = {reqId:'road',lines:[['line',1]]}`);
  const before = run("rwStock('markpaint')");
  assert.equal(await run('pickUpMail()'),true);
  assert.equal(await run('pickUpMail()'),false);
  assert.equal(run("rwStock('markpaint')"),before+12);
  assert.equal(run('state.lettersReceived'),1);
});

test('an incomplete kit definition does not consume a good line on each retry', async () => {
  const {ctx,run} = atOffice();
  ctx.setTimeout = fn => fn();
  run(`state.requestsToUser.push({id:'road',lines:[{id:'line',key:'markpaint',qty:1,supply:true}]});
    postMail({kind:'jobkit',name:'Paint'}).jobKit = {reqId:'road',lines:[['line',1],['unknown',1]]}`);
  const before = run("rwStock('markpaint')");
  assert.equal(await run('pickUpMail()'),false);
  assert.equal(run('state.mailbox.length'),1);
  assert.equal(run("rwStock('markpaint')"),before);
});

test('a full reading queue does not evict an unread letter to accept new mail', async () => {
  const {run} = atOffice();
  run(`state.unopenedNotesQueue = Array.from({length:NOTES_QUEUE_MAX},(_,i)=>({id:String(i),text:'waiting'}));
    postMail({kind:'message',note:'new'})`);
  assert.equal(await run('pickUpMail()'),false);
  assert.equal(run('state.mailbox.length'),1);
  assert.equal(run('state.unopenedNotesQueue[0].id'),'0');
});

test('bad road kits do not block a later valid parcel', async () => {
  const {ctx,run} = atOffice();
  ctx.setTimeout = fn => fn();
  ctx.decideNextAction = async () => {};
  run(`postMail({kind:'jobkit',name:'Unknown'}).jobKit={reqId:'missing',lines:[['gone',1]]};
    postMail({kind:'gift',name:'Test marble',category:'toy'})`);
  assert.equal(await run('pickUpMail()'),true);
  assert.equal(run('state.mailbox.length'),1);
  assert.equal(run('state.mailbox[0].name'),'Unknown');
  assert.equal(run('state.lettersReceived'),1);
});

test('a full reading queue still lets Kelo collect an unrelated gift', async () => {
  const {ctx,run} = atOffice();
  ctx.decideNextAction = async () => {};
  run(`state.unopenedNotesQueue = Array.from({length:NOTES_QUEUE_MAX},(_,i)=>({id:String(i),text:'waiting'}));
    postMail({kind:'message',note:'later'});
    postMail({kind:'gift',name:'Test marble',category:'toy'})`);
  assert.equal(await run('pickUpMail()'),true);
  assert.equal(run('state.mailbox.length'),1);
  assert.equal(run('state.mailbox[0].note'),'later');
  assert.equal(run("state.toys.filter(t=>t.name==='Test marble').length"),1);
  assert.equal(run('state.lettersReceived'),1);
});

test('a slow walk continues while approaching the office, but a diversion stops pickup', async () => {
  for (const diverted of [false,true]) {
    const {ctx,run} = atOffice();
    run("state.botPos.x += 28; postMail({kind:'message',note:'waiting'})");
    let waits = 0;
    ctx.waitForArrival = async () => {
      if (++waits === 1) {
        run('state.botPos.x -= 21');
        if (diverted) run('state.targetPos = {...TOWN_LOCATIONS.cafe}');
      } else run('state.botPos = {...TOWN_LOCATIONS.post_office}');
    };
    ctx.openParcel = async () => {};
    assert.equal(await run('pickUpMail()'), !diverted);
    assert.equal(waits, diverted ? 1 : 2);
    assert.equal(run('state.mailbox.length'), diverted ? 1 : 0);
    assert.equal(run('state.isCollectingMail'), false);
  }
});

test('mailbox readiness takes precedence over the outdoor pin during an indoor visit', async () => {
  const {ctx,run} = atOffice();
  ctx.waitForArrival = async () => {};
  ctx.openParcel = async () => {};
  run("postMail({kind:'message',note:'inside'}); interiorVisitNow = {key:'post_office',readyAt:0,leaving:false}");
  assert.equal(await run('pickUpMail()'),false);
  run('state.botPos.x += 1.2; interiorVisitNow.readyAt = Date.now()');
  assert.equal(await run('pickUpMail()'),true);
  assert.equal(run('state.lettersReceived'),1);
  assert.equal(run('state.mailbox.length'),0);
});

test('photo delivery survives a failed reaction, album reload and a stale mailbox snapshot', async () => {
  const {ctx,run} = atOffice();
  const disk = new Map();
  ctx.localStorage.getItem = k => disk.get(k) ?? null;
  ctx.localStorage.setItem = (k,v) => disk.set(k,v);
  run("postMail({kind:'photo',thumbs:['data:image/jpeg;base64,QQ==','data:image/jpeg;base64,Qg==']})");
  const saved = run('JSON.stringify(state.mailbox)');
  ctx.decideNextAction = async () => { throw Error('reaction failed'); };
  assert.equal(await run('pickUpMail()'),true);
  run('loadPhotoAlbum()');
  assert.equal(run('state.photoAlbum.length'),2);
  run('state.mailbox = '+saved+'; state.lettersReceived = 0');
  assert.equal(await run('pickUpMail()'),true);
  assert.equal(run('state.photoAlbum.length'),2);
  assert.equal(run('state.lettersReceived'),1);
});

test('insufficient album space keeps the entire photo parcel available for retry', async () => {
  const {ctx,run} = atOffice();
  ctx.localStorage.setItem = (k,v) => {
    if (k === 'kelo1_photo_album_v3' && JSON.parse(v).length > 1) throw Error('full');
  };
  ctx.decideNextAction = async () => {};
  run("postMail({kind:'photo',thumbs:['data:image/jpeg;base64,QQ==','data:image/jpeg;base64,Qg=='],image:'full'})");
  assert.equal(await run('pickUpMail()'),false);
  assert.equal(run('state.photoAlbum.length'),0);
  assert.equal(run('state.mailbox.length'),1);
  assert.equal(run('parcelImages.get(state.mailbox[0].id)'),'full');
  assert.equal(run('state.lettersReceived'),0);
});
