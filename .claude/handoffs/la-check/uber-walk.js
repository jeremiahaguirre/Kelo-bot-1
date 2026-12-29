// his own list, 1a: in the middle of a walk to the bank "call an Uber"
window._laWantActivity = 'city:bank'; await enter(); await until(() => /Walking to/.test(state.moodTitle), 60); await wait(4000);
await say('call an Uber to get there faster'); await rode('bank'); await wait(25000); window.__over = true; return laLifeNow.at;
