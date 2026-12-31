// (after boxwatch.js and la-check/lib.js) He rides in a Kuber to the bank
window._laWantActivity = 'city:bank'; await enter(); await until(() => /Walking to/.test(state.moodTitle), 60); await wait(2000); await say('call an Uber to get there faster');
await until(() => laTrip.kuber && laLifeNow.kuberRiding, 100); await rode('bank'); await wait(3000); window.__over = true;
