// 1a: on the pier, "take an Uber to the bank"
await enter(false); await near('pierObs'); window._laWantActivity = 'pier:obs'; laLife(); await until(() => laLifeNow.inAct && laLifeNow.arrivedInAct, 100); await wait(3000); await say('Kelo, take an Uber to the bank'); await rode('bank', 400); await wait(1500); window.__over = true; return laLifeNow.at;
