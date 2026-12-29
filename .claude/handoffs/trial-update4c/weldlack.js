// BUG-661 played: the weld on the gate hinge without wire and gas (XJ=<this> node all-jobs-xj.cjs --only '^x:weldlack')
const SRC = require('fs').readFileSync('/home/user/Kelo-bot-1/js/groundwork.js', 'utf8').match(/^function groundworkReady[\s\S]*?^    \}/m)[0].replace('function groundworkReady', 'function');
module.exports = { 'x:weldlack': { prep: 'farm', day: 185, run: `(async () => {
  groundworkReady = ${SRC}; missingForJob = (key, job = GROUND_JOBS[key]) => (job ? [...job.tools.filter(t => !hasItem(t.re)).map(t => ({ ...t, kind: 'tool' })), ...job.materials.filter(m => !hasItem(m.re)).map(m => ({ ...m, kind: 'material' }))] : []);   // (the prepared farm says yes to everything: the game's own again)
  const L = [], M = WELD_CONSUMABLES.mig.steel, X = farm2State(), all = farm2Chores, T = window.__clock, t0 = T.now, say = s => L.push(((T.now - t0) / 1000).toFixed(0) + ' s ' + s);
  state.jobKnowledge = state.jobKnowledge || {}; state.jobKnowledge.weld_mig = { at: Date.now() }; state.requestsToUser = []; state.mailbox = [];
  M.forEach(m => { let n; for (let i = 0; i < 20 && (n = hasItem(m.re)); i++) forgetItem(n); });
  for (let i = 0; i < 300 && !farmWeldPlace(); i++) await wait(200); farmShedLog().weld = -99; X.lacks = {}; X.retryAfter = {};
  farm2Chores = () => all().filter(c => c.key === 'shed:weld'); let tries = 0; const weld = farmShedWeld; farmShedWeld = async () => { tries++; return weld(); };
  const asked = () => state.requestsToUser.filter(r => M.some(m => m.re.test(r.requestedGear || ''))), t = { id: 'x', data: {}, status: 'active' }, wait_ = agendaWait; agendaWait = (...a) => (a[0] === 'x' ? null : wait_(...a));
  const turn = async () => { X.retryAfter = {}; const c = farm2NextChore(); return c ? farm2DoChore(t, c) : 'nothing to do'; };
  say('offered ' + farm2Chores().length + ', has ' + M.map(m => hasItem(m.re)).join('/')); say('first ' + JSON.stringify(await turn())); await free();
  const day = farmDayNow; let plus = 0; farmDayNow = () => day() + plus; for (let i = 0; i < 400; i++) { plus = i * 0.25; await turn(); } plus = 0;
  say('after 400 looks in 100 days: tries ' + tries + ', asked ' + asked().map(r => r.requestedGear).join(' + ') + ', card ' + JSON.stringify(farm2LackNotes()));
  renderFarm2Panel(); say('on the panel: ' + ((document.getElementById('farm2Panel') || {}).innerText || '').split('\\n').filter(q => /waiting for wire/.test(q)).join());
  const [a, b] = asked(); if (!b) return L.concat('not both asked').join(' || '); const send = r => { postMail({ kind: 'request', from: 'a friend', name: r.requestedGear, category: r.category, emoji: r.icon, note: '' }); r.fulfilled = true; r.userAnswer = r.requestedGear; };
  send(a); send(b); say('sent, still waits: ' + JSON.stringify(await turn()) + ' tries ' + tries);
  state.isPracticing = state.isBusy = false; await pickUpMail(); await free(600); for (let i = 0; i < 900 && !M.every(m => hasItem(m.re)); i++) { await wait(1000); if (i % 60 === 59 && state.mailbox.length && isFreeNow()) await pickUpMail(); }
  say('fetched ' + M.map(m => hasItem(m.re)).join('/')); await free(600); farmShedLog().weld = -99;
  const r = await turn(); say('weld ' + JSON.stringify(r) + ' tries ' + tries + ' lacks ' + JSON.stringify(X.lacks) + ' last ' + JSON.stringify(X.lastChore)); return L.join(' || '); })()`.replace('isFreeNow()', 'keloIsFree()') } };
