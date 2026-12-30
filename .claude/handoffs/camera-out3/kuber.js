// (after la-check/lib.js) He calls a Kuber and rides to the bank
window._laWantActivity = 'city:bank'; await enter(); await until(() => /Walking to/.test(state.moodTitle), 60); await wait(2000); await say('call an Uber to get there faster'); await rode('bank'); await wait(5000); window.__over = true;
